ALTER TABLE public.orders
  ADD COLUMN IF NOT EXISTS customer_issue_at timestamptz,
  ADD COLUMN IF NOT EXISTS customer_issue_text text,
  ADD COLUMN IF NOT EXISTS customer_issue_seen_at timestamptz;
CREATE INDEX IF NOT EXISTS orders_customer_issue_open ON public.orders(customer_issue_at)
  WHERE customer_issue_at IS NOT NULL AND customer_issue_seen_at IS NULL;

-- Une commande en ligne acceptée est prête au plus tard 25 minutes après l'acceptation
-- (ou à l'heure programmée si elle est plus tardive).
CREATE OR REPLACE FUNCTION private.auto_ready_due(p_source text, p_status text, p_accepted timestamptz, p_scheduled timestamptz, p_now timestamptz)
RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$
  SELECT COALESCE(p_source <> 'counter' AND p_status = 'in_kitchen'
    AND GREATEST(p_accepted + interval '25 minutes', COALESCE(p_scheduled, p_accepted)) <= p_now, false) $$;
REVOKE ALL ON FUNCTION private.auto_ready_due(text,text,timestamptz,timestamptz,timestamptz) FROM PUBLIC, anon, authenticated;

CREATE OR REPLACE FUNCTION public.auto_ready_tick() RETURNS integer
LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n integer; BEGIN
  WITH changed AS (
    UPDATE public.orders o SET status = 'ready', ready_at = now()
     WHERE o.status = 'in_kitchen' AND o.source <> 'counter'
       AND private.auto_ready_due(o.source, o.status::text, o.accepted_at, o.scheduled_for, now())
    RETURNING id)
  SELECT count(*) INTO n FROM changed;
  RETURN n;
END $$;
REVOKE ALL ON FUNCTION public.auto_ready_tick() FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.auto_ready_tick() TO service_role;

DO $$ DECLARE d text; BEGIN
  d := pg_get_functiondef('public.ops_tick()'::regprocedure);
  IF position('PERFORM public.auto_ready_tick();' in d) = 0 THEN
    IF position('PERFORM public.external_delivery_tick();' in d) = 0 THEN RAISE EXCEPTION 'Existing operations hook not found'; END IF;
    d := replace(d, 'PERFORM public.external_delivery_tick();', 'PERFORM public.auto_ready_tick();' || chr(10) || '  PERFORM public.external_delivery_tick();');
    EXECUTE d;
  END IF;
  d := pg_get_functiondef('public.wake_delivery_watch()'::regprocedure);
  IF position($s$NEW.source<>'counter' AND NEW.status='in_kitchen'$s$ in d) = 0 THEN
    IF position($s$(NEW.order_type='takeaway' AND NEW.status='ready'))$s$ in d) = 0 THEN RAISE EXCEPTION 'Wake hook not found'; END IF;
    d := replace(d, $s$(NEW.order_type='takeaway' AND NEW.status='ready'))$s$, $s$(NEW.order_type='takeaway' AND NEW.status='ready') OR (NEW.source<>'counter' AND NEW.status='in_kitchen'))$s$);
    EXECUTE d;
  END IF;
  d := pg_get_functiondef('public.track_order(text,text)'::regprocedure);
  IF position($s$'customer_issue_at'$s$ in d) = 0 THEN
    IF position($s$'auto_closed_at', o.auto_closed_at,$s$ in d) = 0 THEN RAISE EXCEPTION 'Tracking hook not found'; END IF;
    d := replace(d, $s$'auto_closed_at', o.auto_closed_at,$s$, $s$'auto_closed_at', o.auto_closed_at, 'customer_issue_at', o.customer_issue_at,$s$);
    EXECUTE d;
  END IF;
END $$;

-- Le client confirme qu'il a reçu sa commande (compte connecté ou téléphone de la commande).
CREATE OR REPLACE FUNCTION public.confirm_my_order_received(p_order_number text, p_phone text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v public.orders;
BEGIN
  SELECT * INTO v FROM public.orders WHERE upper(order_number) = upper(btrim(p_order_number)) FOR UPDATE;
  IF v.id IS NULL OR v.source = 'counter' OR NOT (
    (auth.uid() IS NOT NULL AND v.customer_id = auth.uid()) OR
    (p_phone IS NOT NULL AND length(regexp_replace(p_phone, '\D', '', 'g')) >= 8
      AND regexp_replace(v.customer_phone, '\D', '', 'g') = regexp_replace(p_phone, '\D', '', 'g'))
  ) THEN
    RAISE EXCEPTION 'Commande introuvable.';
  END IF;
  IF v.status IN ('ready','on_the_way') THEN
    UPDATE public.orders SET status = 'delivered', delivered_at = now(), auto_closed_at = NULL,
           customer_issue_seen_at = CASE WHEN customer_issue_at IS NOT NULL THEN COALESCE(customer_issue_seen_at, now()) END
     WHERE id = v.id RETURNING * INTO v;
  ELSIF v.status = 'delivered' THEN
    UPDATE public.orders SET delivered_at = COALESCE(delivered_at, now()),
           customer_issue_seen_at = CASE WHEN customer_issue_at IS NOT NULL THEN COALESCE(customer_issue_seen_at, now()) END
     WHERE id = v.id RETURNING * INTO v;
  ELSE
    RAISE EXCEPTION 'Ta commande n''est pas encore prête.';
  END IF;
  RETURN jsonb_build_object('order_number', v.order_number, 'status', v.status, 'delivered_at', v.delivered_at);
END $$;
REVOKE ALL ON FUNCTION public.confirm_my_order_received(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.confirm_my_order_received(text,text) TO anon, authenticated, service_role;

-- Le client signale qu'il n'a pas reçu sa commande : une seule fois, visible à la Caisse.
CREATE OR REPLACE FUNCTION public.report_my_order_issue(p_order_number text, p_phone text DEFAULT NULL, p_text text DEFAULT NULL)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE v public.orders;
BEGIN
  SELECT * INTO v FROM public.orders WHERE upper(order_number) = upper(btrim(p_order_number)) FOR UPDATE;
  IF v.id IS NULL OR v.source = 'counter' OR NOT (
    (auth.uid() IS NOT NULL AND v.customer_id = auth.uid()) OR
    (p_phone IS NOT NULL AND length(regexp_replace(p_phone, '\D', '', 'g')) >= 8
      AND regexp_replace(v.customer_phone, '\D', '', 'g') = regexp_replace(p_phone, '\D', '', 'g'))
  ) THEN
    RAISE EXCEPTION 'Commande introuvable.';
  END IF;
  IF v.status NOT IN ('ready','on_the_way','delivered') THEN
    RAISE EXCEPTION 'Ta commande est encore en préparation.';
  END IF;
  IF v.delivered_at IS NOT NULL THEN
    RAISE EXCEPTION 'La réception de cette commande est déjà confirmée. Appelle BOUFF en cas de souci.';
  END IF;
  IF COALESCE(v.ready_at, v.created_at) < now() - interval '24 hours' THEN
    RAISE EXCEPTION 'Délai dépassé. Appelle BOUFF.';
  END IF;
  IF v.customer_issue_at IS NULL THEN
    UPDATE public.orders SET customer_issue_at = now(), customer_issue_seen_at = NULL,
           customer_issue_text = left(COALESCE(NULLIF(btrim(COALESCE(p_text,'')), ''), 'Commande non reçue'), 200)
     WHERE id = v.id RETURNING * INTO v;
    BEGIN
      PERFORM public.push_users(public.staff_ids(v.restaurant_id, ARRAY['kitchen','restaurant_admin','super_admin']::app_role[]),
        'Client : commande non reçue', 'Le client de la commande ' || v.order_number || ' dit ne pas l''avoir reçue.',
        jsonb_build_object('type', 'admin_alert', 'orderId', v.id));
    EXCEPTION WHEN OTHERS THEN RAISE WARNING 'report_my_order_issue push: %', SQLERRM;
    END;
  END IF;
  RETURN jsonb_build_object('order_number', v.order_number, 'customer_issue_at', v.customer_issue_at);
END $$;
REVOKE ALL ON FUNCTION public.report_my_order_issue(text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.report_my_order_issue(text,text,text) TO anon, authenticated, service_role;

-- Caisse : signalements clients encore ouverts (aucune identité client).
CREATE OR REPLACE FUNCTION public.kitchen_open_issues(p_slug text DEFAULT 'bouff')
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT COALESCE(jsonb_agg(jsonb_build_object(
    'id', o.id, 'order_number', o.order_number, 'order_type', o.order_type, 'status', o.status,
    'issue_at', o.customer_issue_at, 'issue_text', o.customer_issue_text,
    'created_at', o.created_at, 'ready_at', o.ready_at, 'picked_up_at', o.picked_up_at, 'auto_closed_at', o.auto_closed_at,
    'total_fcfa', o.total_fcfa, 'payment_method', o.payment_method,
    'items', COALESCE((SELECT jsonb_agg(i.quantity || ' × ' || i.item_name ORDER BY i.id) FROM public.order_items i WHERE i.order_id = o.id), '[]'::jsonb)
  ) ORDER BY o.customer_issue_at), '[]'::jsonb)
  FROM public.orders o JOIN public.restaurants r ON r.id = o.restaurant_id
  WHERE r.slug = p_slug AND r.is_active AND o.customer_issue_at IS NOT NULL AND o.customer_issue_seen_at IS NULL
    AND o.customer_issue_at > now() - interval '2 days' $$;
REVOKE ALL ON FUNCTION public.kitchen_open_issues(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.kitchen_open_issues(text) TO anon, authenticated, service_role;

CREATE OR REPLACE FUNCTION public.kitchen_open_issue_seen(p_order_id uuid, p_slug text DEFAULT 'bouff')
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
DECLARE n integer; BEGIN
  UPDATE public.orders o SET customer_issue_seen_at = now()
   FROM public.restaurants r
   WHERE r.id = o.restaurant_id AND r.slug = p_slug AND o.id = p_order_id
     AND o.customer_issue_at IS NOT NULL AND o.customer_issue_seen_at IS NULL;
  GET DIAGNOSTICS n = ROW_COUNT;
  RETURN n > 0;
END $$;
REVOKE ALL ON FUNCTION public.kitchen_open_issue_seen(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.kitchen_open_issue_seen(uuid,text) TO anon, authenticated, service_role;