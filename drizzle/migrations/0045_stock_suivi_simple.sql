CREATE OR REPLACE FUNCTION private.stock_entry_day(p_day date) RETURNS date
LANGUAGE plpgsql STABLE SET search_path = public AS $$
DECLARE t date := private.bj_today();
BEGIN
  IF p_day IS NULL THEN RETURN t; END IF;
  IF p_day > t THEN RAISE EXCEPTION 'La date ne peut pas être dans le futur.'; END IF;
  IF p_day < t - 31 THEN RAISE EXCEPTION 'Date trop ancienne (31 jours maximum).'; END IF;
  RETURN p_day;
END $$;
REVOKE ALL ON FUNCTION private.stock_entry_day(date) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.expense_save(p_restaurant_id uuid, p_category text, p_amount integer, p_paid_from text,
  p_description text DEFAULT NULL, p_day date DEFAULT NULL)
RETURNS public.expenses
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e public.expenses; v_day date;
BEGIN
  IF NOT private.has_restaurant_role(auth.uid(), 'restaurant_admin', p_restaurant_id) THEN
    RAISE EXCEPTION 'Action non autorisée.';
  END IF;
  v_day := private.stock_entry_day(p_day);
  IF NULLIF(btrim(p_category), '') IS NULL THEN RAISE EXCEPTION 'Choisis le type de dépense.'; END IF;
  IF p_amount IS NULL OR p_amount <= 0 THEN RAISE EXCEPTION 'Montant invalide.'; END IF;
  IF p_amount > 5000000 THEN RAISE EXCEPTION 'Montant trop élevé : vérifie le chiffre.'; END IF;
  IF p_paid_from NOT IN ('caisse','direction') THEN RAISE EXCEPTION 'Indique qui a payé (caisse ou direction).'; END IF;
  INSERT INTO public.expenses (restaurant_id, local_day, category, amount_fcfa, paid_from, description, author_id, author_name)
  VALUES (p_restaurant_id, v_day, btrim(p_category), p_amount, p_paid_from, NULLIF(btrim(p_description), ''), auth.uid(), private.stock_author())
  RETURNING * INTO e;
  RETURN e;
END $$;

CREATE OR REPLACE FUNCTION public.stock_purchase(p_restaurant_id uuid, p_lines jsonb, p_supplier text DEFAULT NULL,
  p_paid_from text DEFAULT NULL, p_note text DEFAULT NULL, p_day date DEFAULT NULL)
RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  l jsonb; p public.stock_products; q numeric; t integer; v_day date;
  v_total integer := 0; v_n integer := 0; v_exp uuid; v_mid uuid; v_ids uuid[] := '{}';
  v_names text[] := '{}'; v_author text := private.stock_author();
  v_supplier text := NULLIF(btrim(p_supplier), '');
BEGIN
  PERFORM private.stock_guard(p_restaurant_id);
  v_day := private.stock_entry_day(p_day);
  IF p_paid_from IS NOT NULL AND p_paid_from NOT IN ('caisse','direction') THEN
    RAISE EXCEPTION 'Mode de paiement invalide.';
  END IF;
  IF p_paid_from IS NOT NULL AND NOT private.has_restaurant_role(auth.uid(), 'restaurant_admin', p_restaurant_id) THEN
    RAISE EXCEPTION 'Seule la gérance peut enregistrer un paiement.';
  END IF;
  IF p_lines IS NULL OR jsonb_typeof(p_lines) <> 'array' OR jsonb_array_length(p_lines) = 0 THEN
    RAISE EXCEPTION 'Ajoute au moins un produit.';
  END IF;
  FOR l IN SELECT value FROM jsonb_array_elements(p_lines) LOOP
    q := NULLIF(l->>'qty', '')::numeric;
    t := COALESCE(NULLIF(l->>'total_fcfa', '')::numeric::integer, 0);
    IF q IS NULL OR q <= 0 THEN RAISE EXCEPTION 'Quantité achetée invalide.'; END IF;
    IF t < 0 THEN RAISE EXCEPTION 'Montant invalide.'; END IF;
    SELECT * INTO p FROM public.stock_products
      WHERE id = NULLIF(l->>'product_id', '')::uuid AND restaurant_id = p_restaurant_id AND is_active FOR UPDATE;
    IF NOT FOUND THEN RAISE EXCEPTION 'Produit introuvable.'; END IF;
    UPDATE public.stock_products SET
      qty = qty + q,
      unit_cost_fcfa = CASE WHEN t > 0 THEN round(t / q)::integer ELSE unit_cost_fcfa END,
      supplier = COALESCE(v_supplier, supplier),
      updated_at = now()
    WHERE id = p.id RETURNING * INTO p;
    INSERT INTO public.stock_movements (restaurant_id, product_id, kind, qty_delta, qty_after, value_fcfa, supplier, note, author_id, author_name, local_day)
    VALUES (p_restaurant_id, p.id, 'reception', q, p.qty, t, v_supplier, NULLIF(btrim(p_note), ''), auth.uid(), v_author, v_day)
    RETURNING id INTO v_mid;
    v_ids := v_ids || v_mid;
    v_total := v_total + t;
    v_n := v_n + 1;
    v_names := v_names || p.name;
  END LOOP;
  IF p_paid_from IS NOT NULL AND v_total > 0 THEN
    INSERT INTO public.expenses (restaurant_id, local_day, category, amount_fcfa, paid_from, description, source, author_id, author_name)
    VALUES (p_restaurant_id, v_day, 'Achats marchandises', v_total, p_paid_from,
      left('Achat : ' || array_to_string(v_names, ', ') || COALESCE(' — ' || v_supplier, ''), 300),
      'reception', auth.uid(), v_author)
    RETURNING id INTO v_exp;
    UPDATE public.stock_movements SET expense_id = v_exp WHERE id = ANY (v_ids);
  END IF;
  RETURN jsonb_build_object('lines', v_n, 'total_fcfa', v_total, 'expense_id', v_exp);
END $$;

CREATE OR REPLACE FUNCTION public.stock_cancel_movement(p_movement_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE m public.stock_movements; p public.stock_products; e public.expenses;
BEGIN
  SELECT * INTO m FROM public.stock_movements WHERE id = p_movement_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Saisie introuvable.'; END IF;
  PERFORM private.stock_guard(m.restaurant_id);
  IF m.kind NOT IN ('reception','perte') THEN RAISE EXCEPTION 'Seuls les achats et les pertes peuvent être annulés.'; END IF;
  IF m.cancelled_at IS NOT NULL THEN RAISE EXCEPTION 'Cette saisie est déjà annulée.'; END IF;
  IF m.created_at < now() - interval '7 days' THEN
    RAISE EXCEPTION 'Saisie trop ancienne : corrige le stock avec un inventaire.';
  END IF;
  SELECT * INTO p FROM public.stock_products WHERE id = m.product_id FOR UPDATE;
  IF p.qty - m.qty_delta < 0 THEN
    RAISE EXCEPTION 'Impossible : le stock deviendrait négatif. Fais plutôt un inventaire.';
  END IF;
  UPDATE public.stock_products SET qty = qty - m.qty_delta, updated_at = now() WHERE id = p.id RETURNING * INTO p;
  UPDATE public.stock_movements SET cancelled_at = now() WHERE id = m.id;
  INSERT INTO public.stock_movements (restaurant_id, product_id, kind, qty_delta, qty_after, value_fcfa, reason, cancels_id, author_id, author_name, local_day)
  VALUES (m.restaurant_id, p.id, 'annulation', -m.qty_delta, p.qty, m.value_fcfa,
    CASE m.kind WHEN 'reception' THEN 'Annulation d''un achat' ELSE 'Annulation d''une perte' END,
    m.id, auth.uid(), private.stock_author(), m.local_day);
  IF m.expense_id IS NOT NULL AND m.value_fcfa > 0 THEN
    SELECT * INTO e FROM public.expenses WHERE id = m.expense_id AND cancelled_at IS NULL FOR UPDATE;
    IF FOUND THEN
      IF e.amount_fcfa - m.value_fcfa <= 0 THEN
        UPDATE public.expenses SET cancelled_at = now(), cancelled_by_name = private.stock_author() WHERE id = e.id;
      ELSE
        UPDATE public.expenses SET amount_fcfa = amount_fcfa - m.value_fcfa WHERE id = e.id;
      END IF;
    END IF;
  END IF;
END $$;

CREATE OR REPLACE FUNCTION public.expense_cancel(p_expense_id uuid)
RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE e public.expenses;
BEGIN
  SELECT * INTO e FROM public.expenses WHERE id = p_expense_id FOR UPDATE;
  IF NOT FOUND THEN RAISE EXCEPTION 'Dépense introuvable.'; END IF;
  IF NOT private.has_restaurant_role(auth.uid(), 'restaurant_admin', e.restaurant_id) THEN
    RAISE EXCEPTION 'Action non autorisée.';
  END IF;
  IF e.cancelled_at IS NOT NULL THEN RAISE EXCEPTION 'Dépense déjà annulée.'; END IF;
  IF e.source = 'reception' THEN
    RAISE EXCEPTION 'Cette dépense vient d''un achat : annule l''achat dans l''historique.';
  END IF;
  IF e.created_at < now() - interval '7 days' THEN RAISE EXCEPTION 'Dépense trop ancienne pour être annulée.'; END IF;
  UPDATE public.expenses SET cancelled_at = now(), cancelled_by_name = private.stock_author() WHERE id = e.id;
END $$;

CREATE OR REPLACE FUNCTION public.stock_period(p_restaurant_id uuid, p_from date, p_to date)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v jsonb;
BEGIN
  PERFORM private.stock_guard(p_restaurant_id);
  IF p_from IS NULL OR p_to IS NULL OR p_to < p_from THEN RAISE EXCEPTION 'Période invalide.'; END IF;
  IF p_to - p_from > 92 THEN RAISE EXCEPTION 'Période trop longue (3 mois maximum).'; END IF;
  WITH d AS (SELECT g::date AS day FROM generate_series(p_from::timestamp, LEAST(p_to, private.bj_today())::timestamp, interval '1 day') g),
  sl AS (
    SELECT d.day,
      COALESCE((x.k->>'sales')::numeric::integer, 0) AS sales,
      COALESCE((x.k->>'orders')::numeric::integer, 0) AS orders
    FROM d CROSS JOIN LATERAL (SELECT public.stats_compute(p_restaurant_id, d.day, d.day)->'kpis' AS k) x),
  ex AS (
    SELECT local_day AS day, category, paid_from, amount_fcfa FROM public.expenses
    WHERE restaurant_id = p_restaurant_id AND local_day BETWEEN p_from AND p_to AND cancelled_at IS NULL),
  exd AS (SELECT day, sum(amount_fcfa)::integer AS total FROM ex GROUP BY day),
  exc AS (SELECT category, sum(amount_fcfa)::integer AS total, count(*)::integer AS n FROM ex GROUP BY category),
  mv AS (
    SELECT kind, value_fcfa FROM public.stock_movements
    WHERE restaurant_id = p_restaurant_id AND local_day BETWEEN p_from AND p_to AND cancelled_at IS NULL)
  SELECT jsonb_build_object(
    'from', p_from, 'to', p_to,
    'sales', (SELECT COALESCE(sum(sales), 0)::integer FROM sl),
    'orders', (SELECT COALESCE(sum(orders), 0)::integer FROM sl),
    'expenses', (SELECT COALESCE(sum(amount_fcfa), 0)::integer FROM ex),
    'expenses_count', (SELECT count(*)::integer FROM ex),
    'expenses_caisse', (SELECT COALESCE(sum(amount_fcfa) FILTER (WHERE paid_from = 'caisse'), 0)::integer FROM ex),
    'expenses_direction', (SELECT COALESCE(sum(amount_fcfa) FILTER (WHERE paid_from = 'direction'), 0)::integer FROM ex),
    'by_category', (SELECT COALESCE(jsonb_agg(jsonb_build_object('category', category, 'total', total, 'n', n) ORDER BY total DESC), '[]'::jsonb) FROM exc),
    'by_day', (SELECT COALESCE(jsonb_agg(jsonb_build_object('day', sl.day, 'sales', sl.sales, 'orders', sl.orders, 'expenses', COALESCE(exd.total, 0)) ORDER BY sl.day), '[]'::jsonb)
               FROM sl LEFT JOIN exd ON exd.day = sl.day),
    'purchases', (SELECT COALESCE(sum(value_fcfa) FILTER (WHERE kind = 'reception'), 0)::integer FROM mv),
    'losses', (SELECT COALESCE(sum(value_fcfa) FILTER (WHERE kind = 'perte'), 0)::integer FROM mv),
    'losses_count', (SELECT count(*) FILTER (WHERE kind = 'perte')::integer FROM mv),
    'used', (SELECT COALESCE(-sum(value_fcfa) FILTER (WHERE kind = 'inventaire'), 0)::integer FROM mv),
    'counts', (SELECT count(*)::integer FROM public.stock_counts WHERE restaurant_id = p_restaurant_id AND local_day BETWEEN p_from AND p_to),
    'last_count_day', (SELECT max(local_day) FROM public.stock_counts WHERE restaurant_id = p_restaurant_id),
    'today', private.bj_today(),
    'low_stock', (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'qty', qty, 'min_qty', min_qty, 'unit', unit) ORDER BY sort_order), '[]'::jsonb)
                  FROM public.stock_products WHERE restaurant_id = p_restaurant_id AND is_active AND min_qty > 0 AND qty <= min_qty)
  ) INTO v;
  RETURN v;
END $$;

REVOKE ALL ON FUNCTION public.expense_save(uuid, text, integer, text, text, date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.stock_purchase(uuid, jsonb, text, text, text, date) FROM PUBLIC, anon;
REVOKE ALL ON FUNCTION public.stock_period(uuid, date, date) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.expense_save(uuid, text, integer, text, text, date) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.stock_purchase(uuid, jsonb, text, text, text, date) TO authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.stock_period(uuid, date, date) TO authenticated, service_role;