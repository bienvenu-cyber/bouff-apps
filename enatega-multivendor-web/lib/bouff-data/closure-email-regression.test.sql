-- Temporary cashier sessions are rolled back; no sale or closure is changed.
BEGIN;
DO $$
DECLARE cl public.cashier_closures; report jsonb; token text:=encode(extensions.gen_random_bytes(32),'hex');
BEGIN
 SELECT * INTO STRICT cl FROM public.cashier_closures ORDER BY closed_at DESC LIMIT 1;
 INSERT INTO public.cashier_sessions(token_hash,cashier_id,expires_at)
 VALUES(encode(extensions.digest(token,'sha256'),'hex'),cl.cashier_id,now()+interval '1 minute');
 report:=public.counter_closure_owner_report(token,cl.id);
 IF (report->>'sales_fcfa')::integer<>cl.cash_expected_fcfa+cl.momo_total_fcfa THEN RAISE EXCEPTION 'Wrong saved total'; END IF;
 IF jsonb_array_length(report->'orders')<>(SELECT count(*) FROM public.orders WHERE closure_id=cl.id) THEN RAISE EXCEPTION 'Missing closed orders'; END IF;
 IF report::text LIKE '%customer_phone%' OR report::text LIKE '%customer_name%' THEN RAISE EXCEPTION 'Customer identity leaked'; END IF;
 BEGIN
   PERFORM public.counter_closure_owner_report('invalid-session',cl.id);
   RAISE EXCEPTION 'Invalid session accepted';
 EXCEPTION WHEN OTHERS THEN
   IF SQLERRM='Invalid session accepted' THEN RAISE; END IF;
 END;
 BEGIN
   PERFORM public.counter_closure_owner_report(token,gen_random_uuid());
   RAISE EXCEPTION 'Missing closure accepted';
 EXCEPTION WHEN OTHERS THEN
   IF SQLERRM='Missing closure accepted' THEN RAISE; END IF;
 END;
END $$;
ROLLBACK;