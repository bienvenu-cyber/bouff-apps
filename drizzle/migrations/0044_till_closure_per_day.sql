CREATE OR REPLACE FUNCTION private.till_day(p_at timestamptz) RETURNS date LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $$ SELECT ((p_at AT TIME ZONE 'Africa/Porto-Novo') - interval '4 hours')::date $$;

CREATE OR REPLACE FUNCTION private.till_day_start(p_day date) RETURNS timestamptz LANGUAGE sql IMMUTABLE SET search_path TO 'public'
AS $$ SELECT (p_day::timestamp + interval '4 hours') AT TIME ZONE 'Africa/Porto-Novo' $$;

-- Journées du comptoir qui ont des ventes acceptées ou annulées pas encore clôturées.
CREATE OR REPLACE FUNCTION private.till_open_days(p_restaurant_id uuid)
RETURNS TABLE(day date, orders_count integer, cancelled_count integer, sales_fcfa integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT private.till_day(o.created_at),
         (count(*) FILTER (WHERE o.status <> 'cancelled'))::int,
         (count(*) FILTER (WHERE o.status = 'cancelled'))::int,
         COALESCE(sum(o.total_fcfa) FILTER (WHERE o.status <> 'cancelled'), 0)::int
  FROM public.orders o
  WHERE o.restaurant_id = p_restaurant_id AND o.source = 'counter' AND o.closure_id IS NULL
    AND o.created_at >= private.till_floor(p_restaurant_id)
    AND o.status IN ('in_kitchen','ready','delivered','cancelled')
  GROUP BY 1
$$;

-- Journée à clôturer : la plus ancienne encore ouverte, sinon aujourd'hui.
CREATE OR REPLACE FUNCTION private.till_open_day(p_restaurant_id uuid) RETURNS date
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT COALESCE((SELECT min(day) FROM private.till_open_days(p_restaurant_id)), private.till_day(now()))
$$;

CREATE OR REPLACE FUNCTION private.till_orders(p_restaurant_id uuid) RETURNS SETOF orders
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  SELECT o.* FROM public.orders o
  WHERE o.restaurant_id = p_restaurant_id AND o.source = 'counter' AND o.closure_id IS NULL
    AND o.created_at >= private.till_floor(p_restaurant_id)
    AND o.status IN ('received','in_kitchen','ready','delivered','cancelled')
    AND private.till_day(o.created_at) = private.till_open_day(p_restaurant_id)
$$;

REVOKE ALL ON FUNCTION private.till_day(timestamptz), private.till_day_start(date), private.till_open_days(uuid), private.till_open_day(uuid) FROM PUBLIC;

CREATE OR REPLACE FUNCTION public.counter_till_summary(p_token text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE c public.cashiers; r jsonb; v_day date;
BEGIN
  c := private.counter_cashier(p_token);
  v_day := private.till_open_day(c.restaurant_id);
  SELECT jsonb_build_object(
    'period_start', private.till_day_start(v_day),
    'day', v_day,
    'is_today', v_day = private.till_day(now()),
    'later_days', (SELECT count(*) FROM private.till_open_days(c.restaurant_id) d WHERE d.day > v_day),
    'orders_count', count(*) FILTER (WHERE status IN ('in_kitchen','ready','delivered')),
    'sales_fcfa', coalesce(sum(total_fcfa) FILTER (WHERE status IN ('in_kitchen','ready','delivered')),0),
    'cancelled_count', count(*) FILTER (WHERE status='cancelled'),
    'pending_count', count(*) FILTER (WHERE status='received'))
  INTO r FROM private.till_orders(c.restaurant_id);
  RETURN r;
END $$;

CREATE OR REPLACE FUNCTION public.counter_till_close(p_token text, p_cash_counted integer, p_momo integer, p_note text DEFAULT NULL::text) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE c public.cashiers; v_floor timestamptz; v_day date; v_start timestamptz; v_id uuid; v_ids uuid[]; v_n integer; v_x integer; v_sales integer; v_gap integer; v_closed timestamptz;
BEGIN
  c := private.counter_cashier(p_token);
  IF p_cash_counted IS NULL OR p_cash_counted<0 THEN RAISE EXCEPTION 'Espèces comptées : montant invalide.'; END IF;
  IF p_momo IS NULL OR p_momo<0 THEN RAISE EXCEPTION 'MoMo reçu : montant invalide.'; END IF;
  PERFORM pg_advisory_xact_lock(hashtextextended('bouff-till:'||c.restaurant_id::text,0));
  v_floor := private.till_floor(c.restaurant_id);
  v_day := private.till_open_day(c.restaurant_id);
  v_start := private.till_day_start(v_day);
  SELECT array_agg(id ORDER BY id) INTO v_ids FROM private.till_orders(c.restaurant_id) WHERE status<>'received';
  PERFORM 1 FROM public.orders WHERE id=ANY(v_ids) ORDER BY id FOR UPDATE;
  SELECT count(*) FILTER (WHERE status IN ('in_kitchen','ready','delivered')), count(*) FILTER (WHERE status='cancelled'), coalesce(sum(total_fcfa) FILTER (WHERE status IN ('in_kitchen','ready','delivered')),0)
    INTO v_n,v_x,v_sales FROM public.orders WHERE id=ANY(v_ids) AND closure_id IS NULL;
  IF v_n+v_x=0 THEN RAISE EXCEPTION 'Aucune vente ni annulation à clôturer.'; END IF;
  v_gap := p_cash_counted+p_momo-v_sales;
  INSERT INTO public.cashier_closures(restaurant_id,cashier_id,period_start,opening_cutoff,orders_count,cancelled_count,cash_expected_fcfa,momo_total_fcfa,cash_counted_fcfa,gap_fcfa,note)
    VALUES(c.restaurant_id,c.id,v_start,v_floor,v_n,v_x,v_sales-p_momo,p_momo,p_cash_counted,v_gap,nullif(btrim(p_note),'')) RETURNING id,closed_at INTO v_id,v_closed;
  UPDATE public.orders SET closure_id=v_id, paid_at=CASE WHEN status<>'cancelled' THEN coalesce(paid_at,now()) ELSE paid_at END WHERE id=ANY(v_ids) AND closure_id IS NULL;
  RETURN jsonb_build_object('closure_id',v_id,'period_start',v_start,'day',v_day,'closed_at',v_closed,'orders_count',v_n,'cancelled_count',v_x,'sales_fcfa',v_sales,'cash_counted_fcfa',p_cash_counted,'momo_fcfa',p_momo,'gap_fcfa',v_gap,'cashier_name',c.full_name,'note',nullif(btrim(p_note),''),
    'remaining_days',(SELECT count(*) FROM private.till_open_days(c.restaurant_id)));
END $$;

-- Écran Caisse ouvert : journées non clôturées, sans montant ni client.
CREATE OR REPLACE FUNCTION public.kitchen_open_till_status(p_slug text DEFAULT 'bouff') RETURNS jsonb
LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH r AS (SELECT id FROM public.restaurants WHERE slug = p_slug AND is_active),
       d AS (SELECT x.day, x.orders_count FROM r, private.till_open_days(r.id) x)
  SELECT jsonb_build_object(
    'today', private.till_day(now()),
    'today_count', COALESCE((SELECT orders_count FROM d WHERE day = private.till_day(now())), 0),
    'late', COALESCE((SELECT jsonb_agg(jsonb_build_object('day', day, 'orders_count', orders_count) ORDER BY day) FROM d WHERE day < private.till_day(now())), '[]'::jsonb))
$$;
REVOKE ALL ON FUNCTION public.kitchen_open_till_status(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.kitchen_open_till_status(text) TO anon, authenticated;

-- Administration : suivi des clôtures.
CREATE OR REPLACE FUNCTION public.admin_till_status(p_restaurant_id uuid) RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT private.manages_restaurant(auth.uid(), p_restaurant_id) THEN RAISE EXCEPTION 'Action non autorisée.'; END IF;
  RETURN jsonb_build_object(
    'today', private.till_day(now()),
    'open_days', COALESCE((SELECT jsonb_agg(jsonb_build_object('day', d.day, 'orders_count', d.orders_count, 'cancelled_count', d.cancelled_count, 'sales_fcfa', d.sales_fcfa) ORDER BY d.day) FROM private.till_open_days(p_restaurant_id) d), '[]'::jsonb),
    'last_closure', (SELECT jsonb_build_object('day', private.till_day(cl.period_start), 'at', cl.closed_at, 'cashier', c.full_name, 'gap', cl.gap_fcfa, 'sales', cl.cash_expected_fcfa + cl.momo_total_fcfa)
       FROM public.cashier_closures cl LEFT JOIN public.cashiers c ON c.id = cl.cashier_id
       WHERE cl.restaurant_id = p_restaurant_id ORDER BY cl.period_start DESC, cl.closed_at DESC LIMIT 1));
END $$;
REVOKE ALL ON FUNCTION public.admin_till_status(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_till_status(uuid) TO authenticated;