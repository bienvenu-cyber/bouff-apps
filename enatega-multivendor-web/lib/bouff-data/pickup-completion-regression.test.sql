-- All order changes are rolled back by the nested test transaction.
DO $$
DECLARE o public.orders; result public.orders; before_money jsonb; stock_before jsonb; stock_after jsonb;
BEGIN
  IF private.pickup_completion_due('takeaway','ready','2026-12-27 10:00Z','2026-12-27 11:59:59Z') THEN RAISE EXCEPTION 'Must wait two full hours'; END IF;
  IF NOT private.pickup_completion_due('takeaway','ready','2026-12-27 10:00Z','2026-12-27 12:00Z') THEN RAISE EXCEPTION 'Must finish at two hours'; END IF;
  IF private.pickup_completion_due('delivery','ready','2026-12-27 10:00Z','2026-12-27 13:00Z') THEN RAISE EXCEPTION 'Delivery excluded'; END IF;
  IF private.pickup_completion_due('takeaway','in_kitchen','2026-12-27 10:00Z','2026-12-27 13:00Z') THEN RAISE EXCEPTION 'Preparation excluded'; END IF;
  IF private.pickup_completion_due('takeaway','cancelled','2026-12-27 10:00Z','2026-12-27 13:00Z') OR private.pickup_completion_due('takeaway','ready',NULL,now()) THEN RAISE EXCEPTION 'Cancelled and missing ready time excluded'; END IF;
  BEGIN
    SELECT * INTO STRICT o FROM public.orders WHERE restaurant_id IN (SELECT id FROM restaurants WHERE slug='bouff') AND source='counter' AND order_type='takeaway' AND accepted_at IS NOT NULL AND status IN ('ready','delivered') ORDER BY created_at LIMIT 1;
    before_money:=jsonb_build_array(o.paid_at,o.closure_id,o.total_fcfa);
    UPDATE public.orders SET status='ready',ready_at=now()-interval '119 minutes',auto_closed_at=NULL,delivered_at=NULL WHERE id=o.id;
    SELECT jsonb_agg(jsonb_build_array(id,qty) ORDER BY id) INTO stock_before FROM public.stock_products;
    PERFORM public.pickup_completion_tick();
    SELECT * INTO result FROM public.orders WHERE id=o.id;
    IF result.status<>'ready' THEN RAISE EXCEPTION 'Recent ready order must stay open'; END IF;
    UPDATE public.orders SET ready_at=now()-interval '2 hours' WHERE id=o.id;
    PERFORM public.pickup_completion_tick();
    SELECT * INTO result FROM public.orders WHERE id=o.id;
    IF result.status<>'delivered' OR result.auto_closed_at IS NULL OR result.delivered_at IS NOT NULL THEN RAISE EXCEPTION 'Automatic end must not confirm handover'; END IF;
    IF jsonb_build_array(result.paid_at,result.closure_id,result.total_fcfa) IS DISTINCT FROM before_money THEN RAISE EXCEPTION 'Money and closure must stay unchanged'; END IF;
    PERFORM public.pickup_completion_tick();
    IF (SELECT auto_closed_at FROM orders WHERE id=o.id) IS DISTINCT FROM result.auto_closed_at THEN RAISE EXCEPTION 'Idempotent completion'; END IF;
    SELECT jsonb_agg(jsonb_build_array(id,qty) ORDER BY id) INTO stock_after FROM public.stock_products;
    IF stock_before IS DISTINCT FROM stock_after THEN RAISE EXCEPTION 'No stock changes'; END IF;
    RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='Tests passed; roll back order changes';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN RAISE NOTICE 'Pickup completion tests passed; all order changes rolled back'; END;
END $$;
