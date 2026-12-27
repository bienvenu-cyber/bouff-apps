-- All order changes are rolled back by the nested test transaction.
DO $$
DECLARE o public.orders; c public.orders; r public.orders; first_issue timestamptz; failed boolean;
BEGIN
  IF private.auto_ready_due('online','in_kitchen','2026-12-27 10:00Z',NULL,'2026-12-27 10:24:59Z') THEN RAISE EXCEPTION 'Must wait 25 full minutes'; END IF;
  IF NOT private.auto_ready_due('online','in_kitchen','2026-12-27 10:00Z',NULL,'2026-12-27 10:25Z') THEN RAISE EXCEPTION 'Must be ready at 25 minutes'; END IF;
  IF private.auto_ready_due('counter','in_kitchen','2026-12-27 10:00Z',NULL,'2026-12-27 12:00Z') THEN RAISE EXCEPTION 'Counter orders excluded'; END IF;
  IF private.auto_ready_due('online','received','2026-12-27 10:00Z',NULL,'2026-12-27 12:00Z') OR private.auto_ready_due('online','in_kitchen',NULL,NULL,now()) THEN RAISE EXCEPTION 'Unaccepted orders excluded'; END IF;
  IF private.auto_ready_due('online','in_kitchen','2026-12-27 10:00Z','2026-12-27 13:00Z','2026-12-27 12:59Z') THEN RAISE EXCEPTION 'Scheduled orders wait for their time'; END IF;
  BEGIN
    SELECT * INTO STRICT o FROM public.orders WHERE source<>'counter' AND order_type='delivery' AND status<>'cancelled' ORDER BY created_at DESC LIMIT 1;
    SELECT * INTO STRICT c FROM public.orders WHERE source='counter' AND status='delivered' ORDER BY created_at DESC LIMIT 1;
    UPDATE public.orders SET status='in_kitchen',accepted_at=now()-interval '3 hours',ready_at=NULL WHERE id=c.id;
    UPDATE public.orders SET status='in_kitchen',accepted_at=now()-interval '24 minutes',scheduled_for=NULL,ready_at=NULL,picked_up_at=NULL,delivered_at=NULL,auto_closed_at=NULL,customer_issue_at=NULL WHERE id=o.id;
    PERFORM public.auto_ready_tick();
    IF (SELECT status FROM orders WHERE id=o.id)<>'in_kitchen' THEN RAISE EXCEPTION 'Recent order must stay in preparation'; END IF;
    UPDATE public.orders SET accepted_at=now()-interval '25 minutes' WHERE id=o.id;
    PERFORM public.auto_ready_tick();
    SELECT * INTO r FROM orders WHERE id=o.id;
    IF r.status<>'ready' OR r.ready_at IS NULL THEN RAISE EXCEPTION 'Online order must be ready after 25 minutes'; END IF;
    IF (SELECT status FROM orders WHERE id=c.id)<>'in_kitchen' THEN RAISE EXCEPTION 'Counter order must not move'; END IF;

    failed:=false; BEGIN PERFORM public.confirm_my_order_received(o.order_number,'00000000'); EXCEPTION WHEN OTHERS THEN failed:=true; END;
    IF NOT failed THEN RAISE EXCEPTION 'Wrong phone must be refused'; END IF;

    -- Automatic end, then the customer says it never arrived (once).
    UPDATE public.orders SET status='delivered',auto_closed_at=now(),delivered_at=NULL WHERE id=o.id;
    PERFORM public.report_my_order_issue(o.order_number,o.customer_phone,NULL);
    SELECT * INTO r FROM orders WHERE id=o.id; first_issue:=r.customer_issue_at;
    IF first_issue IS NULL OR r.customer_issue_text<>'Commande non reçue' THEN RAISE EXCEPTION 'Issue must be recorded'; END IF;
    IF NOT EXISTS (SELECT 1 FROM jsonb_array_elements(public.kitchen_open_issues()) e WHERE e->>'order_number'=o.order_number) THEN RAISE EXCEPTION 'Till must see the issue'; END IF;
    IF public.kitchen_open_issues()::text LIKE '%'||o.customer_phone||'%' THEN RAISE EXCEPTION 'No customer identity at the till'; END IF;
    PERFORM public.report_my_order_issue(o.order_number,o.customer_phone,'encore');
    IF (SELECT customer_issue_text FROM orders WHERE id=o.id)<>'Commande non reçue' THEN RAISE EXCEPTION 'Only one report per order'; END IF;
    IF NOT public.kitchen_open_issue_seen(o.id) OR public.kitchen_open_issue_seen(o.id) THEN RAISE EXCEPTION 'Seen once'; END IF;
    IF EXISTS (SELECT 1 FROM jsonb_array_elements(public.kitchen_open_issues()) e WHERE e->>'order_number'=o.order_number) THEN RAISE EXCEPTION 'Seen issue must leave the till'; END IF;

    -- The customer confirms: real handover time, then no more report.
    PERFORM public.confirm_my_order_received(o.order_number,o.customer_phone);
    SELECT * INTO r FROM orders WHERE id=o.id;
    IF r.status<>'delivered' OR r.delivered_at IS NULL THEN RAISE EXCEPTION 'Confirmation must record the handover'; END IF;
    failed:=false; BEGIN PERFORM public.report_my_order_issue(o.order_number,o.customer_phone,NULL); EXCEPTION WHEN OTHERS THEN failed:=true; END;
    IF NOT failed THEN RAISE EXCEPTION 'No report after confirmation'; END IF;

    UPDATE public.orders SET status='on_the_way',delivered_at=NULL,auto_closed_at=NULL WHERE id=o.id;
    PERFORM public.confirm_my_order_received(o.order_number,o.customer_phone);
    SELECT * INTO r FROM orders WHERE id=o.id;
    IF r.status<>'delivered' OR r.delivered_at IS NULL OR r.auto_closed_at IS NOT NULL OR r.paid_at IS DISTINCT FROM o.paid_at THEN RAISE EXCEPTION 'Confirmation on the way must finish without attesting payment'; END IF;
    RAISE EXCEPTION USING ERRCODE='ZX001',MESSAGE='Tests passed; roll back order changes';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN RAISE NOTICE 'Auto-ready tests passed; all order changes rolled back'; END;
END $$;
