CREATE OR REPLACE FUNCTION public.table_place_order(
  p_first_name text,
  p_items jsonb,
  p_customer_phone text DEFAULT NULL,
  p_table_label text DEFAULT NULL,
  p_note text DEFAULT NULL,
  p_slug text DEFAULT 'bouff'
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE
  r public.restaurants;
  v jsonb;
  v_name text := btrim(regexp_replace(COALESCE(p_first_name, ''), '\s+', ' ', 'g'));
  v_digits text := regexp_replace(COALESCE(p_customer_phone, ''), '\D', '', 'g');
  v_table text;
  v_note text := NULLIF(left(btrim(COALESCE(p_note, '')), 200), '');
  v_customer uuid := auth.uid();
  v_waiting integer;
BEGIN
  IF length(v_name) < 2 OR length(v_name) > 30 THEN
    RAISE EXCEPTION 'Indique ton prénom (2 à 30 caractères).';
  END IF;
  IF v_digits <> '' AND length(v_digits) NOT BETWEEN 8 AND 13 THEN
    RAISE EXCEPTION 'Numéro invalide. Laisse la case vide si tu ne veux pas de points.';
  END IF;
  SELECT * INTO r FROM public.restaurants WHERE slug = p_slug AND is_active;
  IF NOT FOUND THEN RAISE EXCEPTION 'Restaurant indisponible.'; END IF;

  PERFORM pg_advisory_xact_lock(hashtext('table-orders:' || r.id::text));
  SELECT count(*) INTO v_waiting FROM public.orders o
   WHERE o.restaurant_id = r.id AND o.source = 'counter' AND o.cashier_id IS NULL
     AND o.status = 'received' AND o.created_at > now() - interval '2 hours';
  IF v_waiting >= 15 THEN
    RAISE EXCEPTION 'Beaucoup de commandes sont en attente. Appelle notre équipe pour commander.';
  END IF;

  v_table := private.counter_table(true, p_table_label);

  PERFORM set_config('bouff.counter', '1', true);
  v := public.place_order_base(r.id, v_name,
         CASE WHEN v_digits = '' THEN '00000000' ELSE btrim(p_customer_phone) END,
         'takeaway', p_items, NULL, NULL, 'cash',
         'SUR PLACE · QR · ' || v_name || COALESCE(' · Table ' || v_table, '') || COALESCE(' · ' || v_note, ''),
         NULL);
  PERFORM set_config('bouff.counter', '', true);

  IF v_customer IS NULL AND v_digits <> '' THEN
    SELECT p.id INTO v_customer FROM public.profiles p
     WHERE right(regexp_replace(COALESCE(p.phone, ''), '\D', '', 'g'), 8) = right(v_digits, 8)
     ORDER BY p.created_at LIMIT 1;
  END IF;

  UPDATE public.orders
     SET source = 'counter', dine_in = true, cashier_id = NULL, paid_at = NULL,
         customer_id = v_customer, table_label = v_table
   WHERE id = (v->>'order_id')::uuid;

  RETURN jsonb_build_object('order_id', v->>'order_id', 'order_number', v->>'order_number',
    'total_fcfa', (v->>'total_fcfa')::int, 'first_name', v_name, 'table_label', v_table,
    'points_linked', v_customer IS NOT NULL);
END $function$;

REVOKE ALL ON FUNCTION public.table_place_order(text, jsonb, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.table_place_order(text, jsonb, text, text, text, text) TO anon, authenticated, service_role;
COMMENT ON FUNCTION public.table_place_order(text, jsonb, text, text, text, text) IS 'Commande sur place passée par le client après le scan du QR : prénom obligatoire, téléphone facultatif (points), envoyée à la Caisse sans paiement.';