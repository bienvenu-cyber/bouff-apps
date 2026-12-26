ALTER TABLE public.stock_recipes ADD COLUMN variant_quantities jsonb;
COMMENT ON COLUMN public.stock_recipes.variant_quantities IS 'Quantités dans l’unité du produit par nom de formule enregistré sur le ticket ; NULL conserve la quantité uniforme. Un nom absent de la carte ne consomme pas cette recette.';
CREATE OR REPLACE FUNCTION private.stock_sync_order(p_order_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE o public.orders; r record; m public.stock_movements; p public.stock_products; v_take numeric; v_day date;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN RETURN; END IF;
  IF o.status IN ('in_kitchen','ready','on_the_way','delivered') THEN
    v_day := (COALESCE(o.accepted_at, now()) AT TIME ZONE 'Africa/Porto-Novo')::date;
    FOR r IN
      SELECT x.product_id, sum(x.q) AS q FROM (
        SELECT sr.product_id, COALESCE((sr.variant_quantities ->> oi.variant_name)::numeric, sr.qty) * oi.quantity AS q
        FROM public.order_items oi
        LEFT JOIN public.item_variants v ON v.id = oi.variant_id
        JOIN public.stock_recipes sr ON sr.restaurant_id = o.restaurant_id AND sr.option_name IS NULL
          AND (sr.menu_item_id = oi.menu_item_id OR sr.menu_item_id IS NULL)
          AND (sr.variant_kinds IS NULL OR v.kind = ANY (sr.variant_kinds))
          AND (sr.variant_quantities IS NULL OR sr.variant_quantities ? oi.variant_name)
        WHERE oi.order_id = o.id
        UNION ALL
        SELECT sr.product_id, sr.qty * oi.quantity
        FROM public.order_items oi
        JOIN public.order_item_options oio ON oio.order_item_id = oi.id
        JOIN public.stock_recipes sr ON sr.option_name = oio.name AND sr.restaurant_id = o.restaurant_id
        WHERE oi.order_id = o.id
      ) x
      WHERE NOT EXISTS (SELECT 1 FROM public.stock_movements sm
                        WHERE sm.order_id = o.id AND sm.product_id = x.product_id AND sm.kind = 'vente' AND sm.cancelled_at IS NULL)
      GROUP BY x.product_id ORDER BY x.product_id
    LOOP
      SELECT * INTO p FROM public.stock_products WHERE id = r.product_id FOR UPDATE;
      CONTINUE WHEN NOT FOUND OR NOT p.is_active;
      v_take := LEAST(p.qty, r.q);
      UPDATE public.stock_products SET qty = qty - v_take, updated_at = now() WHERE id = p.id RETURNING * INTO p;
      INSERT INTO public.stock_movements (restaurant_id, product_id, kind, qty_delta, qty_after, value_fcfa, reason, note, order_id, author_name, local_day)
      VALUES (o.restaurant_id, p.id, 'vente', -v_take, p.qty, round(v_take * COALESCE(p.unit_cost_fcfa, 0))::integer,
        'Commande ' || o.order_number,
        CASE WHEN v_take < r.q THEN 'Stock insuffisant : ' || trim(to_char(r.q, 'FM999990.###'), '.') || ' vendu(s), stock à zéro' END,
        o.id, 'Vente automatique', v_day);
    END LOOP;
  ELSIF o.status = 'cancelled' THEN
    FOR m IN SELECT * FROM public.stock_movements
             WHERE order_id = o.id AND kind = 'vente' AND cancelled_at IS NULL ORDER BY product_id FOR UPDATE
    LOOP
      UPDATE public.stock_products SET qty = qty - m.qty_delta, updated_at = now() WHERE id = m.product_id RETURNING * INTO p;
      UPDATE public.stock_movements SET cancelled_at = now() WHERE id = m.id;
      INSERT INTO public.stock_movements (restaurant_id, product_id, kind, qty_delta, qty_after, value_fcfa, reason, cancels_id, order_id, author_name, local_day)
      VALUES (m.restaurant_id, m.product_id, 'annulation', -m.qty_delta, p.qty, m.value_fcfa,
        'Commande ' || o.order_number || ' annulée', m.id, o.id, 'Vente automatique', private.bj_today());
    END LOOP;
  END IF;
END $$;
REVOKE ALL ON FUNCTION private.stock_sync_order(uuid) FROM PUBLIC;