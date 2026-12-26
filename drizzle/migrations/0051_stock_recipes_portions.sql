ALTER TABLE public.stock_recipes ADD COLUMN variant_kinds public.variant_kind[];
ALTER TABLE public.stock_recipes DROP CONSTRAINT stock_recipes_check;
ALTER TABLE public.stock_recipes ADD CONSTRAINT stock_recipes_target_check CHECK (
  num_nonnulls(menu_item_id, option_name) <= 1
  AND (num_nonnulls(menu_item_id, option_name) = 1 OR variant_kinds IS NOT NULL));
CREATE UNIQUE INDEX stock_recipes_kind_idx ON public.stock_recipes (restaurant_id, product_id)
  WHERE menu_item_id IS NULL AND option_name IS NULL;
COMMENT ON COLUMN public.stock_recipes.variant_kinds IS 'Formules concernées (NULL = toutes). Sans plat ni option : règle valable pour tout plat vendu dans ces formules (ex. portion de frites).';

UPDATE public.stock_products SET unit = 'tranche', updated_at = now() WHERE name = 'Cheddar en tranches' AND unit = 'à préciser';
UPDATE public.stock_products SET unit = 'kg', updated_at = now() WHERE name = 'Poulet blanc' AND unit = 'à préciser';

INSERT INTO public.stock_recipes (restaurant_id, menu_item_id, product_id, qty, variant_kinds)
SELECT m.restaurant_id, m.id, p.id, r.qty, r.kinds::public.variant_kind[]
FROM (VALUES
  ('Hamburger','Viande hachée bœuf',0.060,NULL),
  ('Classique','Viande hachée bœuf',0.060,NULL),('Classique','Cheddar en tranches',1,NULL),
  ('Big Mac','Viande hachée bœuf',0.120,NULL),('Big Mac','Cheddar en tranches',1,NULL),
  ('Spicy Chicken Burger','Poulet blanc',0.100,NULL),
  ('Shawarma viande','Viande hachée bœuf',0.065,NULL),
  ('Shawarma poulet','Poulet blanc',0.065,NULL),
  ('Frites nature','Frites',0.140,NULL),
  ('Frites garnies','Frites',0.140,NULL),('Frites garnies','Viande hachée bœuf',0.060,NULL),('Frites garnies','Mozzarella',0.030,NULL),
  ('KFC Classic','Poulet blanc',0.100,NULL),('KFC Classic','Frites',0.140,'{single}'),
  ('KFC XL','Poulet blanc',0.200,NULL),('KFC XL','Frites',0.140,'{single}'),
  ('Beef Melt','Viande hachée bœuf',0.060,NULL),('Beef Melt','Mozzarella',0.040,NULL),
  ('Chicken Melt','Poulet blanc',0.060,NULL),('Chicken Melt','Mozzarella',0.040,NULL),
  ('Double Melt','Viande hachée bœuf',0.120,NULL),('Double Melt','Mozzarella',0.040,NULL),
  ('Panini au jambon','Mozzarella',0.040,NULL)
) AS r(item, product, qty, kinds)
JOIN public.menu_items m ON m.name = r.item
JOIN public.categories c ON c.id = m.category_id AND c.is_active
JOIN public.stock_products p ON p.name = r.product AND p.restaurant_id = m.restaurant_id
ON CONFLICT DO NOTHING;

-- Une portion de frites pour tout plat vendu en formule « + Frites » ou combo.
INSERT INTO public.stock_recipes (restaurant_id, product_id, qty, variant_kinds)
SELECT p.restaurant_id, p.id, 0.140, '{fries,combo}'::public.variant_kind[]
FROM public.stock_products p WHERE p.name = 'Frites' AND p.category = 'Pains & pâtes'
ON CONFLICT DO NOTHING;

CREATE OR REPLACE FUNCTION private.stock_sync_order(p_order_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o public.orders; r record; m public.stock_movements; p public.stock_products;
  v_take numeric; v_day date;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND THEN RETURN; END IF;
  IF o.status IN ('in_kitchen','ready','on_the_way','delivered') THEN
    v_day := (COALESCE(o.accepted_at, now()) AT TIME ZONE 'Africa/Porto-Novo')::date;
    FOR r IN
      SELECT x.product_id, sum(x.q) AS q FROM (
        SELECT sr.product_id, sr.qty * oi.quantity AS q
        FROM public.order_items oi
        LEFT JOIN public.item_variants v ON v.id = oi.variant_id
        JOIN public.stock_recipes sr ON sr.restaurant_id = o.restaurant_id AND sr.option_name IS NULL
          AND (sr.menu_item_id = oi.menu_item_id OR sr.menu_item_id IS NULL)
          AND (sr.variant_kinds IS NULL OR v.kind = ANY (sr.variant_kinds))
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

-- Rattrapage unique des portions pour les ventes acceptées depuis l'inventaire du 23/12/2026.
DO $$
DECLARE r record;
BEGIN
  FOR r IN SELECT id FROM public.orders
           WHERE status IN ('in_kitchen','ready','on_the_way','delivered')
             AND (created_at AT TIME ZONE 'Africa/Porto-Novo')::date >= DATE '2026-12-23'
           ORDER BY created_at
  LOOP
    PERFORM private.stock_sync_order(r.id);
  END LOOP;
END $$;