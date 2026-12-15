ALTER TABLE public.orders ADD COLUMN IF NOT EXISTS closure_id uuid REFERENCES public.cashier_closures(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS orders_counter_unclosed_idx ON public.orders (restaurant_id, created_at) WHERE source = 'counter' AND closure_id IS NULL;

CREATE OR REPLACE FUNCTION private.till_floor(p_restaurant_id uuid)
 RETURNS timestamptz LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public'
AS $$
  -- Première clôture : seulement la journée en cours (coupure à 4 h, heure du Bénin). Ensuite : tout ce qui n'est pas encore clôturé.
  SELECT CASE WHEN EXISTS (SELECT 1 FROM public.cashier_closures WHERE restaurant_id = p_restaurant_id)
    THEN '-infinity'::timestamptz
    ELSE (date_trunc('day', (now() - interval '4 hours') AT TIME ZONE 'Africa/Porto-Novo') + interval '4 hours') AT TIME ZONE 'Africa/Porto-Novo' END;
$$;

CREATE OR REPLACE FUNCTION public.counter_till_summary(p_token text)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c public.cashiers; v_floor timestamptz; r jsonb;
BEGIN
  c := private.counter_cashier(p_token);
  v_floor := private.till_floor(c.restaurant_id);
  SELECT jsonb_build_object(
    'period_start', COALESCE(min(created_at), now()),
    'orders_count', count(*) FILTER (WHERE status IN ('in_kitchen','ready','delivered')),
    'sales_fcfa', COALESCE(sum(total_fcfa) FILTER (WHERE status IN ('in_kitchen','ready','delivered')), 0),
    'cancelled_count', count(*) FILTER (WHERE status = 'cancelled'),
    'pending_count', count(*) FILTER (WHERE status = 'received')
  ) INTO r
  FROM public.orders
  WHERE restaurant_id = c.restaurant_id AND source = 'counter' AND closure_id IS NULL AND created_at >= v_floor;
  RETURN r;
END $function$;

CREATE OR REPLACE FUNCTION public.counter_till_close(p_token text, p_cash_counted integer, p_momo integer, p_note text DEFAULT NULL)
 RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public'
AS $function$
DECLARE c public.cashiers; v_floor timestamptz; v_id uuid; v_n integer; v_x integer; v_sales integer; v_start timestamptz; v_gap integer;
BEGIN
  c := private.counter_cashier(p_token);
  IF p_cash_counted IS NULL OR p_cash_counted < 0 THEN RAISE EXCEPTION 'Espèces comptées : montant invalide.'; END IF;
  IF p_momo IS NULL OR p_momo < 0 THEN RAISE EXCEPTION 'MoMo reçu : montant invalide.'; END IF;
  v_floor := private.till_floor(c.restaurant_id);
  PERFORM 1 FROM public.orders
    WHERE restaurant_id = c.restaurant_id AND source = 'counter' AND closure_id IS NULL AND created_at >= v_floor
      AND status IN ('in_kitchen','ready','delivered','cancelled') FOR UPDATE;
  SELECT count(*) FILTER (WHERE status <> 'cancelled'), count(*) FILTER (WHERE status = 'cancelled'),
         COALESCE(sum(total_fcfa) FILTER (WHERE status <> 'cancelled'), 0), COALESCE(min(created_at), now())
    INTO v_n, v_x, v_sales, v_start
    FROM public.orders
   WHERE restaurant_id = c.restaurant_id AND source = 'counter' AND closure_id IS NULL AND created_at >= v_floor
     AND status IN ('in_kitchen','ready','delivered','cancelled');
  v_gap := p_cash_counted + p_momo - v_sales;
  INSERT INTO public.cashier_closures (restaurant_id, cashier_id, period_start, orders_count, cancelled_count,
    cash_expected_fcfa, momo_total_fcfa, cash_counted_fcfa, gap_fcfa, note)
  VALUES (c.restaurant_id, c.id, v_start, v_n, v_x, v_sales - p_momo, p_momo, p_cash_counted, v_gap, NULLIF(btrim(p_note), ''))
  RETURNING id INTO v_id;
  UPDATE public.orders SET closure_id = v_id,
         paid_at = CASE WHEN status <> 'cancelled' THEN COALESCE(paid_at, now()) ELSE paid_at END
   WHERE restaurant_id = c.restaurant_id AND source = 'counter' AND closure_id IS NULL AND created_at >= v_floor
     AND status IN ('in_kitchen','ready','delivered','cancelled');
  RETURN jsonb_build_object('orders_count', v_n, 'cancelled_count', v_x, 'sales_fcfa', v_sales,
    'cash_counted_fcfa', p_cash_counted, 'momo_fcfa', p_momo, 'gap_fcfa', v_gap, 'cashier_name', c.full_name);
END $function$;

REVOKE ALL ON FUNCTION private.till_floor(uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.counter_till_summary(text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.counter_till_close(text, integer, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.counter_till_summary(text) TO anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.counter_till_close(text, integer, integer, text) TO anon, authenticated, service_role;
DROP FUNCTION IF EXISTS public.counter_unpaid_orders(text);