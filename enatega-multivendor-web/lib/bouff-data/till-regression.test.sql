-- Run with a privileged SQL test runner. The exception subtransaction rolls back every fixture.
DO $test$
DECLARE
  r uuid := gen_random_uuid(); k uuid := gen_random_uuid(); pending uuid := gen_random_uuid();
  s jsonb; first_floor timestamptz;
BEGIN
  BEGIN
    PERFORM set_config('bouff.counter','1',true);
    INSERT INTO public.restaurants(id,slug,name,opens_at,closes_at)
      VALUES(r,'till-test-'||r::text,'Till regression','00:00','23:59');
    INSERT INTO public.cashiers(id,restaurant_id,full_name,pin_hash) VALUES(k,r,'Test','unused');
    INSERT INTO public.cashier_sessions(token_hash,cashier_id,expires_at)
      VALUES(encode(extensions.digest('till-regression-token','sha256'),'hex'),k,now()+interval '10 minutes');
    INSERT INTO public.orders(id,restaurant_id,customer_name,customer_phone,status,source,total_fcfa,items_total_fcfa,created_at)
      VALUES(pending,r,'Test','','received','counter',1000,1000,now()-interval '10 minutes');
    INSERT INTO public.orders(restaurant_id,customer_name,customer_phone,status,source,total_fcfa,items_total_fcfa,created_at)
      VALUES(r,'Test','','delivered','counter',2000,2000,now()-interval '5 minutes'),
            (r,'Test','','cancelled','counter',500,500,now()-interval '4 minutes');
    s := public.counter_till_summary('till-regression-token');
    first_floor := (s->>'period_start')::timestamptz;
    IF (s->>'sales_fcfa')::int <> 2000 OR (s->>'orders_count')::int <> 1
       OR (s->>'pending_count')::int <> 1 OR (s->>'cancelled_count')::int <> 1
      THEN RAISE EXCEPTION 'Incorrect first summary: %',s; END IF;
    PERFORM public.counter_till_close_reviewed('till-regression-token',1500,500,2000,1,1,NULL);
    IF (SELECT closure_id IS NOT NULL FROM public.orders WHERE id=pending)
      THEN RAISE EXCEPTION 'Pending order included in first close'; END IF;
    UPDATE public.orders SET status='in_kitchen' WHERE id=pending;
    s := public.counter_till_summary('till-regression-token');
    IF (s->>'sales_fcfa')::int <> 1000 OR (s->>'period_start')::timestamptz <> first_floor
      THEN RAISE EXCEPTION 'Older pending order lost after acceptance'; END IF;
    BEGIN
      PERFORM public.counter_till_close_reviewed('till-regression-token',1000,0,2000,1,0,NULL);
      RAISE EXCEPTION 'Stale summary accepted';
    EXCEPTION WHEN raise_exception THEN
      IF SQLERRM NOT LIKE 'Les ventes ont changé%' THEN RAISE; END IF;
    END;
    PERFORM public.counter_till_close_reviewed('till-regression-token',1000,0,1000,1,0,NULL);
    s := public.counter_till_summary('till-regression-token');
    IF (s->>'orders_count')::int <> 0 THEN RAISE EXCEPTION 'Sale counted twice'; END IF;
    RAISE SQLSTATE 'ZX001';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN
    RAISE NOTICE 'PASS: accepted sales, cancellation exclusion, pending carryover, stale review, no double count; fixtures rolled back';
  END;
END $test$;
