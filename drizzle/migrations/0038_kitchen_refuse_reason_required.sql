CREATE OR REPLACE FUNCTION public.kitchen_open_refuse(p_order_id uuid, p_reason text DEFAULT NULL, p_slug text DEFAULT 'bouff')
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v public.orders;
BEGIN
  IF length(btrim(COALESCE(p_reason,'')))<3 THEN RAISE EXCEPTION 'Indique la raison du refus.'; END IF;
  SELECT o.* INTO v FROM public.orders o JOIN public.restaurants r ON r.id=o.restaurant_id
   WHERE o.id=p_order_id AND r.slug=p_slug FOR UPDATE OF o;
  IF v.id IS NULL THEN RAISE EXCEPTION 'Commande introuvable.'; END IF;
  IF v.status<>'received' THEN RAISE EXCEPTION 'Commande déjà acceptée : elle ne peut plus être refusée.'; END IF;
  IF v.paid_at IS NOT NULL THEN RAISE EXCEPTION 'Commande déjà payée : voir avec la caisse.'; END IF;
  UPDATE public.orders SET status='cancelled', cancelled_at=now(),
    cancel_reason=left('Refusée par la cuisine : '||btrim(p_reason),200) WHERE id=v.id;
  RETURN 'cancelled';
END $$;