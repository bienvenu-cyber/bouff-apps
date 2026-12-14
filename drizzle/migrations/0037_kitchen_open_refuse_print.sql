CREATE OR REPLACE FUNCTION public.kitchen_open_refuse(p_order_id uuid, p_reason text DEFAULT NULL, p_slug text DEFAULT 'bouff')
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v public.orders;
BEGIN
  SELECT o.* INTO v FROM public.orders o JOIN public.restaurants r ON r.id=o.restaurant_id
   WHERE o.id=p_order_id AND r.slug=p_slug FOR UPDATE OF o;
  IF v.id IS NULL THEN RAISE EXCEPTION 'Commande introuvable.'; END IF;
  IF v.status<>'received' THEN RAISE EXCEPTION 'Commande déjà acceptée : elle ne peut plus être refusée.'; END IF;
  IF v.paid_at IS NOT NULL THEN RAISE EXCEPTION 'Commande déjà payée : voir avec la caisse.'; END IF;
  UPDATE public.orders SET status='cancelled', cancelled_at=now(),
    cancel_reason=left('Refusée par la cuisine'||COALESCE(NULLIF(' : '||btrim(p_reason),' : '),''),200) WHERE id=v.id;
  RETURN 'cancelled';
END $$;
CREATE OR REPLACE FUNCTION public.kitchen_open_receipt(p_order_id uuid, p_slug text DEFAULT 'bouff')
RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM public.orders o JOIN public.restaurants r ON r.id=o.restaurant_id
     WHERE o.id=p_order_id AND r.slug=p_slug AND o.created_at > now()-interval '2 days') THEN
    RAISE EXCEPTION 'Commande introuvable.';
  END IF;
  RETURN private.order_receipt_json(p_order_id) - 'customer_name' - 'customer_phone' - 'delivery_address';
END $$;
REVOKE ALL ON FUNCTION public.kitchen_open_refuse(uuid,text,text), public.kitchen_open_receipt(uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.kitchen_open_refuse(uuid,text,text), public.kitchen_open_receipt(uuid,text) TO anon, authenticated;