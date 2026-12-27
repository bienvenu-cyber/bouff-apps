CREATE OR REPLACE FUNCTION private.pickup_completion_due(p_type text,p_status text,p_ready timestamptz,p_now timestamptz) RETURNS boolean LANGUAGE sql IMMUTABLE SET search_path=public AS $$ SELECT COALESCE(p_type='takeaway' AND p_status='ready' AND p_ready <= p_now-interval '2 hours',false) $$;
REVOKE ALL ON FUNCTION private.pickup_completion_due(text,text,timestamptz,timestamptz) FROM PUBLIC,anon,authenticated;
CREATE INDEX IF NOT EXISTS orders_pickup_ready ON public.orders(ready_at) WHERE order_type='takeaway' AND status='ready';
CREATE OR REPLACE FUNCTION public.pickup_completion_tick() RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ DECLARE n integer; BEGIN
WITH changed AS (UPDATE public.orders o SET status='delivered',auto_closed_at=now(),delivered_at=NULL WHERE o.restaurant_id IN (SELECT id FROM public.restaurants WHERE slug='bouff') AND private.pickup_completion_due(o.order_type,o.status::text,o.ready_at,now()) RETURNING id) SELECT count(*) INTO n FROM changed;
RETURN n; END $$;
REVOKE ALL ON FUNCTION public.pickup_completion_tick() FROM PUBLIC,anon,authenticated;
GRANT EXECUTE ON FUNCTION public.pickup_completion_tick() TO service_role;
DO $$ DECLARE d text; BEGIN
 d:=pg_get_functiondef('public.ops_tick()'::regprocedure);
 IF position('PERFORM public.pickup_completion_tick();' in d)=0 THEN
 IF position('PERFORM public.external_delivery_tick();' in d)=0 THEN RAISE EXCEPTION 'Existing operations hook not found'; END IF;
 d:=replace(d,'PERFORM public.external_delivery_tick();','PERFORM public.external_delivery_tick();'||chr(10)||'  PERFORM public.pickup_completion_tick();'); EXECUTE d; END IF;
 d:=pg_get_functiondef('public.wake_delivery_watch()'::regprocedure);
 d:=replace(d,$s$NEW.delivery_mode='external' AND NEW.status IN ('ready','on_the_way')$s$,$s$((NEW.delivery_mode='external' AND NEW.status IN ('ready','on_the_way')) OR (NEW.order_type='takeaway' AND NEW.status='ready'))$s$); EXECUTE d;
 d:=pg_get_functiondef('public.notify_customer_in_app()'::regprocedure);
 IF position('IF v_body IS NULL THEN RETURN NEW; END IF;' in d)=0 THEN RAISE EXCEPTION 'Notification hook not found'; END IF;
 d:=replace(d,'IF v_body IS NULL THEN RETURN NEW; END IF;',$s$IF NEW.order_type='takeaway' AND NEW.status='delivered' AND NEW.auto_closed_at IS NOT NULL THEN v_body := 'Votre commande a été terminée automatiquement deux heures après sa préparation. La remise n’a pas été confirmée.'; END IF;
 IF v_body IS NULL THEN RETURN NEW; END IF;$s$); EXECUTE d;
 d:=pg_get_functiondef('public.enqueue_order_notifications()'::regprocedure);
 d:=replace(d,'IF v_counter THEN RETURN NEW; END IF;',$s$IF v_counter THEN RETURN NEW; END IF;
 IF NEW.order_type='takeaway' AND NEW.status='delivered' AND NEW.auto_closed_at IS NOT NULL THEN RETURN NEW; END IF;$s$); EXECUTE d;
END $$;