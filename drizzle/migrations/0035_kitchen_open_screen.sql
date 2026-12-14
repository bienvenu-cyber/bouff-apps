-- Temporary open kitchen screen (no sign-in): data limited to kitchen fields, no customer identity.
CREATE OR REPLACE FUNCTION public.kitchen_open_orders(p_status order_status, p_source text DEFAULT 'all', p_page int DEFAULT 0, p_slug text DEFAULT 'bouff')
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path TO 'public' AS $$
  WITH r AS (SELECT id FROM public.restaurants WHERE slug = p_slug AND is_active),
  base AS (
    SELECT o.* FROM public.orders o JOIN r ON r.id = o.restaurant_id
    WHERE p_status IN ('received','in_kitchen','ready') AND o.status = p_status
      AND o.created_at > now() - interval '2 days'
      AND (p_source <> 'counter' OR o.source = 'counter')
  ),
  page AS (SELECT * FROM base ORDER BY created_at, id OFFSET GREATEST(p_page,0)*50 LIMIT 50)
  SELECT jsonb_build_object('count',(SELECT count(*) FROM base),'orders',COALESCE((SELECT jsonb_agg(jsonb_build_object(
    'id',p.id,'order_number',p.order_number,'status',p.status,'created_at',p.created_at,'source',p.source,
    'dine_in',p.dine_in,'order_type',p.order_type,'table_label',p.table_label,'note',p.note,'paid_at',p.paid_at,
    'order_items',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',i.id,'item_name',i.item_name,'variant_name',i.variant_name,'quantity',i.quantity,'note',i.note,
       'order_item_options',COALESCE((SELECT jsonb_agg(jsonb_build_object('id',x.id,'name',x.name)) FROM public.order_item_options x WHERE x.order_item_id=i.id),'[]'::jsonb)) ORDER BY i.id)
       FROM public.order_items i WHERE i.order_id=p.id),'[]'::jsonb)) ORDER BY p.created_at, p.id) FROM page p),'[]'::jsonb));
$$;
CREATE OR REPLACE FUNCTION public.kitchen_open_advance(p_order_id uuid, p_minutes int DEFAULT 15, p_slug text DEFAULT 'bouff')
RETURNS text LANGUAGE plpgsql SECURITY DEFINER SET search_path TO 'public' AS $$
DECLARE v public.orders;
BEGIN
  SELECT o.* INTO v FROM public.orders o JOIN public.restaurants r ON r.id=o.restaurant_id
   WHERE o.id=p_order_id AND r.slug=p_slug FOR UPDATE OF o;
  IF v.id IS NULL THEN RAISE EXCEPTION 'Commande introuvable.'; END IF;
  IF v.status='received' THEN
    UPDATE public.orders SET status='in_kitchen', accepted_at=now(),
      estimated_ready_at=now()+make_interval(mins=>LEAST(GREATEST(COALESCE(p_minutes,15),1),240)) WHERE id=v.id;
    RETURN 'in_kitchen';
  ELSIF v.status='in_kitchen' THEN
    UPDATE public.orders SET status='ready', ready_at=now() WHERE id=v.id;
    RETURN 'ready';
  END IF;
  RAISE EXCEPTION 'Commande déjà avancée.';
END $$;
REVOKE ALL ON FUNCTION public.kitchen_open_orders(order_status,text,int,text), public.kitchen_open_advance(uuid,int,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.kitchen_open_orders(order_status,text,int,text), public.kitchen_open_advance(uuid,int,text) TO anon, authenticated;
