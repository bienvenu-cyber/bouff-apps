CREATE OR REPLACE FUNCTION private.stock_on_order_status() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$ BEGIN
IF NEW.status='delivered' AND NEW.auto_closed_at IS NOT NULL AND OLD.status IN ('ready','on_the_way') THEN RETURN NULL; END IF;
IF NEW.status IS DISTINCT FROM OLD.status THEN BEGIN PERFORM private.stock_sync_order(NEW.id); EXCEPTION WHEN OTHERS THEN RAISE WARNING 'stock_sync_order % : %',NEW.order_number,SQLERRM; END; END IF;
RETURN NULL; END $$;