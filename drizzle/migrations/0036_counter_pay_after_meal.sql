CREATE OR REPLACE FUNCTION public.counter_place_order(p_token text, p_items jsonb, p_dine_in boolean, p_payment_method payment_method, p_customer_name text DEFAULT NULL::text, p_customer_phone text DEFAULT NULL::text, p_note text DEFAULT NULL::text, p_table_label text DEFAULT NULL::text, p_cash_received integer DEFAULT NULL::integer)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c public.cashiers; v jsonb; v_phone text; v_digits text; v_customer uuid; v_table text; v_total integer; v_received integer;
        v_later boolean := p_payment_method IS NULL;
BEGIN
  c := private.counter_cashier(p_token);
  IF NOT v_later AND p_payment_method NOT IN ('cash','mobile_money') THEN RAISE EXCEPTION 'Paiement : espèces ou MoMo uniquement.'; END IF;
  v_digits := regexp_replace(COALESCE(p_customer_phone,''), '\D', '', 'g');
  IF v_digits <> '' AND length(v_digits) < 8 THEN RAISE EXCEPTION 'Numéro du client invalide.'; END IF;
  v_phone := CASE WHEN v_digits = '' THEN '00000000' ELSE btrim(p_customer_phone) END;
  v_table := private.counter_table(p_dine_in, p_table_label);

  PERFORM set_config('bouff.counter', '1', true);
  v := public.place_order_base(c.restaurant_id, COALESCE(NULLIF(btrim(COALESCE(p_customer_name,'')), ''), 'Client comptoir'),
         v_phone, 'takeaway', p_items, NULL, NULL, COALESCE(p_payment_method, 'cash'), private.counter_note(p_dine_in, v_table, p_note, false), NULL);
  PERFORM set_config('bouff.counter', '', true);

  v_total := (v->>'total_fcfa')::int;
  IF NOT v_later AND p_payment_method = 'cash' AND p_cash_received IS NOT NULL THEN
    IF p_cash_received < v_total THEN
      RAISE EXCEPTION 'Montant reçu insuffisant : il manque % F.', v_total - p_cash_received;
    END IF;
    v_received := p_cash_received;
  END IF;

  IF v_digits <> '' THEN
    SELECT p.id INTO v_customer FROM public.profiles p
     WHERE right(regexp_replace(COALESCE(p.phone,''), '\D', '', 'g'), 8) = right(v_digits, 8)
     ORDER BY p.created_at LIMIT 1;
  END IF;

  UPDATE public.orders SET source = 'counter', dine_in = COALESCE(p_dine_in,false), cashier_id = c.id,
         paid_at = CASE WHEN v_later THEN NULL ELSE now() END, customer_id = v_customer, table_label = v_table, cash_received_fcfa = v_received
   WHERE id = (v->>'order_id')::uuid;

  RETURN v || jsonb_build_object('cashier', c.full_name, 'dine_in', COALESCE(p_dine_in,false), 'table_label', v_table,
                                 'paid', NOT v_later,
                                 'cash_received_fcfa', v_received,
                                 'change_fcfa', CASE WHEN v_received IS NULL THEN NULL ELSE v_received - v_total END,
                                 'points_linked', v_customer IS NOT NULL);
END $function$;

CREATE OR REPLACE FUNCTION public.counter_settle_orders(p_token text, p_order_ids uuid[], p_payment_method payment_method, p_cash_received integer DEFAULT NULL)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c public.cashiers; v_ids uuid[]; v_total integer; v_n integer; v_last uuid;
BEGIN
  c := private.counter_cashier(p_token);
  IF p_payment_method IS NULL OR p_payment_method NOT IN ('cash','mobile_money') THEN RAISE EXCEPTION 'Paiement : espèces ou MoMo uniquement.'; END IF;
  SELECT COALESCE(array_agg(DISTINCT x), '{}') INTO v_ids FROM unnest(COALESCE(p_order_ids,'{}')) x WHERE x IS NOT NULL;
  IF cardinality(v_ids) = 0 THEN RAISE EXCEPTION 'Choisis au moins une commande.'; END IF;
  IF cardinality(v_ids) > 20 THEN RAISE EXCEPTION 'Maximum 20 commandes à la fois.'; END IF;
  PERFORM 1 FROM public.orders WHERE id = ANY(v_ids) FOR UPDATE;
  SELECT count(*), COALESCE(sum(total_fcfa),0), (array_agg(id ORDER BY created_at DESC))[1] INTO v_n, v_total, v_last
    FROM public.orders WHERE id = ANY(v_ids) AND restaurant_id = c.restaurant_id AND source = 'counter'
     AND status <> 'cancelled' AND paid_at IS NULL;
  IF v_n <> cardinality(v_ids) THEN RAISE EXCEPTION 'Commande introuvable, annulée ou déjà encaissée.'; END IF;
  IF p_payment_method = 'cash' AND p_cash_received IS NOT NULL AND p_cash_received < v_total THEN
    RAISE EXCEPTION 'Montant reçu insuffisant : il manque % F.', v_total - p_cash_received;
  END IF;
  UPDATE public.orders SET payment_method = p_payment_method, paid_at = now(),
         cash_received_fcfa = CASE WHEN p_payment_method = 'cash' AND p_cash_received IS NOT NULL
                                   THEN total_fcfa + CASE WHEN id = v_last THEN p_cash_received - v_total ELSE 0 END END
   WHERE id = ANY(v_ids);
  RETURN jsonb_build_object('total_fcfa', v_total, 'orders', v_n,
    'change_fcfa', CASE WHEN p_payment_method = 'cash' AND p_cash_received IS NOT NULL THEN p_cash_received - v_total END);
END $function$;
REVOKE ALL ON FUNCTION public.counter_settle_orders(text, uuid[], payment_method, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.counter_settle_orders(text, uuid[], payment_method, integer) TO anon, authenticated;

CREATE OR REPLACE FUNCTION public.counter_complete_order(p_token text, p_order_id uuid)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c public.cashiers; o public.orders;
BEGIN
 c := private.counter_cashier(p_token);
 SELECT * INTO o FROM public.orders WHERE id=p_order_id AND restaurant_id=c.restaurant_id AND source='counter' AND order_type='takeaway' FOR UPDATE;
 IF o.id IS NULL THEN RAISE EXCEPTION 'Commande comptoir introuvable.'; END IF;
 IF o.status='delivered' THEN RETURN jsonb_build_object('order_id',o.id,'status',o.status); END IF;
 IF o.status <> 'ready' THEN RAISE EXCEPTION 'La cuisine doit confirmer que la commande est prête.'; END IF;
 UPDATE public.orders SET status='delivered', delivered_at=now() WHERE id=o.id;
 RETURN jsonb_build_object('order_id',o.id,'status','delivered');
END $function$;

CREATE OR REPLACE FUNCTION public.counter_day_summary(p_token text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c public.cashiers; v_start timestamptz; r jsonb;
BEGIN
  c := private.counter_cashier(p_token);
  v_start := private.counter_period_start(c.id);
  SELECT jsonb_build_object(
    'period_start', v_start,
    'orders_count', count(*) FILTER (WHERE status <> 'cancelled'),
    'cancelled_count', count(*) FILTER (WHERE status = 'cancelled'),
    'edited_count', count(*) FILTER (WHERE status <> 'cancelled' AND edited_at IS NOT NULL),
    'unpaid_count', count(*) FILTER (WHERE status <> 'cancelled' AND paid_at IS NULL),
    'unpaid_fcfa', COALESCE(sum(total_fcfa) FILTER (WHERE status <> 'cancelled' AND paid_at IS NULL), 0),
    'cash_fcfa', COALESCE(sum(total_fcfa) FILTER (WHERE status <> 'cancelled' AND paid_at IS NOT NULL AND payment_method = 'cash'), 0),
    'momo_fcfa', COALESCE(sum(total_fcfa) FILTER (WHERE status <> 'cancelled' AND paid_at IS NOT NULL AND payment_method = 'mobile_money'), 0),
    'cash_received_fcfa', COALESCE(sum(cash_received_fcfa) FILTER (WHERE status <> 'cancelled' AND paid_at IS NOT NULL AND payment_method = 'cash'), 0),
    'change_fcfa', COALESCE(sum(GREATEST(cash_received_fcfa - total_fcfa, 0)) FILTER (WHERE status <> 'cancelled' AND paid_at IS NOT NULL AND payment_method = 'cash' AND cash_received_fcfa IS NOT NULL), 0)
  ) INTO r
  FROM public.orders
  WHERE source = 'counter' AND cashier_id = c.id AND created_at >= v_start;
  RETURN r;
END $function$;

CREATE OR REPLACE FUNCTION public.counter_recent_orders(p_token text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c public.cashiers;
BEGIN
  c := private.counter_cashier(p_token);
  RETURN COALESCE((SELECT jsonb_agg(jsonb_build_object('id', o.id, 'order_number', o.order_number, 'status', o.status,
            'total_fcfa', o.total_fcfa, 'customer_name', o.customer_name,
            'customer_phone', CASE WHEN o.customer_phone = '00000000' THEN NULL ELSE o.customer_phone END,
            'dine_in', o.dine_in, 'table_label', o.table_label,
            'payment_method', o.payment_method, 'cash_received_fcfa', o.cash_received_fcfa, 'paid_at', o.paid_at,
            'created_at', o.created_at, 'edited_at', o.edited_at, 'cancel_reason', o.cancel_reason,
            'lines', private.order_lines_json(o.id)) ORDER BY o.created_at DESC)
    FROM (SELECT * FROM public.orders WHERE restaurant_id = c.restaurant_id AND source = 'counter'
            AND created_at > now() - interval '12 hours' ORDER BY created_at DESC LIMIT 30) o), '[]'::jsonb);
END $function$;

CREATE OR REPLACE FUNCTION public.counter_update_order(p_token text, p_order_id uuid, p_items jsonb, p_dine_in boolean, p_table_label text DEFAULT NULL::text, p_extra_received integer DEFAULT NULL::integer)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c public.cashiers; o public.orders; r public.restaurants; v_old jsonb; v_items integer; v_delta integer;
        v_received integer; v_table text; v_extra integer; v_paid boolean;
BEGIN
  c := private.counter_cashier(p_token);
  SELECT * INTO o FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND OR o.restaurant_id <> c.restaurant_id OR o.source <> 'counter' THEN RAISE EXCEPTION 'Commande introuvable'; END IF;
  IF o.created_at < now() - interval '12 hours' THEN RAISE EXCEPTION 'Commande trop ancienne pour être modifiée à la caisse'; END IF;
  IF o.status = 'cancelled' THEN RAISE EXCEPTION 'Commande annulée : impossible de la modifier'; END IF;
  IF o.status <> 'received' THEN
    RAISE EXCEPTION 'Commande déjà acceptée par la cuisine : impossible de la modifier. Fais une nouvelle commande pour l''ajout.';
  END IF;
  IF p_extra_received IS NOT NULL AND p_extra_received < 0 THEN RAISE EXCEPTION 'Montant reçu invalide'; END IF;
  v_paid := o.paid_at IS NOT NULL;

  v_table := private.counter_table(p_dine_in, p_table_label);
  v_old := private.order_lines_json(o.id);
  DELETE FROM public.order_items WHERE order_id = o.id;
  v_items := private.order_fill_items(o.id, o.restaurant_id, p_items);
  SELECT * INTO r FROM public.restaurants WHERE id = o.restaurant_id;
  IF v_items < COALESCE(r.min_order_fcfa, 0) THEN RAISE EXCEPTION 'Commande minimum : % F (hors livraison).', r.min_order_fcfa; END IF;

  v_delta := v_items - o.total_fcfa;
  v_received := o.cash_received_fcfa;
  IF v_paid AND o.payment_method = 'cash' AND v_delta > 0 THEN
    v_extra := COALESCE(p_extra_received, v_delta);
    IF v_extra < v_delta THEN RAISE EXCEPTION 'Complément insuffisant : il manque % F.', v_delta - v_extra; END IF;
    IF p_extra_received IS NOT NULL OR v_received IS NOT NULL THEN
      v_received := COALESCE(v_received, o.total_fcfa) + v_extra;
    END IF;
  END IF;

  UPDATE public.orders
     SET items_total_fcfa = v_items, total_fcfa = v_items, discount_fcfa = 0,
         commission_fcfa = round(v_items * r.commission_rate / 100.0),
         dine_in = COALESCE(p_dine_in, false), table_label = v_table,
         note = private.counter_note(p_dine_in, v_table, NULL, true),
         cash_received_fcfa = v_received, edited_at = now()
   WHERE id = o.id;

  INSERT INTO public.order_edits (order_id, restaurant_id, cashier_id, author_name, old_total_fcfa, new_total_fcfa,
                                  extra_received_fcfa, old_items, new_items)
  VALUES (o.id, o.restaurant_id, c.id, c.full_name, o.total_fcfa, v_items,
          CASE WHEN v_paid AND o.payment_method = 'cash' AND v_delta > 0 THEN v_extra END, v_old, private.order_lines_json(o.id));

  RETURN jsonb_build_object('order_id', o.id, 'order_number', o.order_number, 'payment_method', o.payment_method,
    'paid', v_paid,
    'old_total_fcfa', o.total_fcfa, 'total_fcfa', v_items, 'difference_fcfa', v_delta,
    'dine_in', COALESCE(p_dine_in, false), 'table_label', v_table,
    'cash_received_fcfa', v_received,
    'change_fcfa', CASE WHEN v_received IS NULL THEN NULL ELSE GREATEST(v_received - v_items, 0) END);
END $function$;