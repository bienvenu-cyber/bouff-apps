ALTER TABLE public.stock_movements DROP CONSTRAINT stock_movements_kind_check;
ALTER TABLE public.stock_movements ADD CONSTRAINT stock_movements_kind_check
  CHECK (kind IN ('reception','perte','inventaire','annulation','vente'));
ALTER TABLE public.stock_movements ADD COLUMN order_id uuid REFERENCES public.orders(id) ON DELETE SET NULL;
CREATE INDEX stock_movements_order_idx ON public.stock_movements (order_id) WHERE order_id IS NOT NULL;

CREATE TABLE public.stock_recipes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  restaurant_id uuid NOT NULL REFERENCES public.restaurants(id) ON DELETE CASCADE,
  menu_item_id uuid REFERENCES public.menu_items(id) ON DELETE CASCADE,
  option_name text,
  product_id uuid NOT NULL REFERENCES public.stock_products(id) ON DELETE CASCADE,
  qty numeric(12,3) NOT NULL CHECK (qty > 0),
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((menu_item_id IS NOT NULL) <> (option_name IS NOT NULL))
);
CREATE UNIQUE INDEX stock_recipes_item_idx ON public.stock_recipes (menu_item_id, product_id) WHERE menu_item_id IS NOT NULL;
CREATE UNIQUE INDEX stock_recipes_option_idx ON public.stock_recipes (restaurant_id, option_name, product_id) WHERE option_name IS NOT NULL;
CREATE INDEX stock_recipes_product_idx ON public.stock_recipes (product_id);
GRANT SELECT ON public.stock_recipes TO authenticated;
GRANT ALL ON public.stock_recipes TO service_role;
ALTER TABLE public.stock_recipes ENABLE ROW LEVEL SECURITY;
CREATE POLICY stock_recipes_read ON public.stock_recipes FOR SELECT TO authenticated
  USING (private.manages_restaurant(auth.uid(), restaurant_id));

INSERT INTO public.stock_recipes (restaurant_id, menu_item_id, product_id, qty)
SELECT m.restaurant_id, m.id, p.id, 1
FROM (VALUES
  ('Classique','Pains burger'),('Big Mac','Pains burger'),('Spicy Chicken Burger','Pains burger'),('Hamburger','Pains burger'),
  ('Beef Melt','Pain panini'),('Chicken Melt','Pain panini'),('Double Melt','Pain panini'),('Panini au jambon','Pain panini'),
  ('Shawarma viande','Pain shawarma'),('Shawarma poulet','Pain shawarma'),
  ('Bouff Original','Pain 200 g'),('BOUFF CHEEZ MELT','Pain 200 g'),('Croque-Monsieur','Pain 200 g'),
  ('Bouff Classic','Pain 200 g'),('Bouff Cheese','Pain 200 g'),('Bouff Matinale','Pain 200 g'),
  ('Coca-Cola','Coca-Cola'),('Fanta','Fanta'),('Sprite','Sprite')
) AS r(item, product)
JOIN public.menu_items m ON m.name = r.item
JOIN public.categories c ON c.id = m.category_id AND c.is_active
JOIN public.stock_products p ON p.name = r.product AND p.restaurant_id = m.restaurant_id;

INSERT INTO public.stock_recipes (restaurant_id, option_name, product_id, qty)
SELECT p.restaurant_id, p.name, p.id, 1 FROM public.stock_products p
WHERE p.name IN ('Coca-Cola','Fanta','Sprite') AND p.category = 'Boissons';

-- Sortie de stock d'une commande acceptée, retour si elle est annulée ensuite.
CREATE OR REPLACE FUNCTION private.stock_sync_order(p_order_id uuid) RETURNS void
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
DECLARE
  o public.orders; r record; m public.stock_movements; p public.stock_products;
  v_take numeric; v_has boolean; v_day date;
BEGIN
  SELECT * INTO o FROM public.orders WHERE id = p_order_id;
  IF NOT FOUND THEN RETURN; END IF;
  v_has := EXISTS (SELECT 1 FROM public.stock_movements WHERE order_id = o.id AND kind = 'vente' AND cancelled_at IS NULL);
  IF o.status IN ('in_kitchen','ready','on_the_way','delivered') AND NOT v_has THEN
    v_day := (COALESCE(o.accepted_at, now()) AT TIME ZONE 'Africa/Porto-Novo')::date;
    FOR r IN
      SELECT x.product_id, sum(x.q) AS q FROM (
        SELECT sr.product_id, sr.qty * oi.quantity AS q
        FROM public.order_items oi
        JOIN public.stock_recipes sr ON sr.menu_item_id = oi.menu_item_id AND sr.restaurant_id = o.restaurant_id
        WHERE oi.order_id = o.id
        UNION ALL
        SELECT sr.product_id, sr.qty * oi.quantity
        FROM public.order_items oi
        JOIN public.order_item_options oio ON oio.order_item_id = oi.id
        JOIN public.stock_recipes sr ON sr.option_name = oio.name AND sr.restaurant_id = o.restaurant_id
        WHERE oi.order_id = o.id
      ) x GROUP BY x.product_id ORDER BY x.product_id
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
  ELSIF o.status = 'cancelled' AND v_has THEN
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

CREATE OR REPLACE FUNCTION private.stock_on_order_status() RETURNS trigger
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public AS $$
BEGIN
  IF NEW.status IS DISTINCT FROM OLD.status THEN
    BEGIN
      PERFORM private.stock_sync_order(NEW.id);
    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'stock_sync_order % : %', NEW.order_number, SQLERRM;
    END;
  END IF;
  RETURN NULL;
END $$;
REVOKE ALL ON FUNCTION private.stock_on_order_status() FROM PUBLIC;

CREATE TRIGGER orders_stock_sales AFTER UPDATE OF status ON public.orders
  FOR EACH ROW EXECUTE FUNCTION private.stock_on_order_status();

CREATE OR REPLACE FUNCTION public.stock_period(p_restaurant_id uuid, p_from date, p_to date)
RETURNS jsonb
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path = public AS $$
DECLARE v jsonb;
BEGIN
  PERFORM private.stock_guard(p_restaurant_id);
  IF p_from IS NULL OR p_to IS NULL OR p_to < p_from THEN RAISE EXCEPTION 'Période invalide.'; END IF;
  IF p_to - p_from > 92 THEN RAISE EXCEPTION 'Période trop longue (3 mois maximum).'; END IF;
  WITH d AS (SELECT g::date AS day FROM generate_series(p_from::timestamp, LEAST(p_to, private.bj_today())::timestamp, interval '1 day') g),
  sl AS (
    SELECT d.day,
      COALESCE((x.k->>'sales')::numeric::integer, 0) AS sales,
      COALESCE((x.k->>'orders')::numeric::integer, 0) AS orders
    FROM d CROSS JOIN LATERAL (SELECT public.stats_compute(p_restaurant_id, d.day, d.day)->'kpis' AS k) x),
  ex AS (
    SELECT local_day AS day, category, paid_from, amount_fcfa FROM public.expenses
    WHERE restaurant_id = p_restaurant_id AND local_day BETWEEN p_from AND p_to AND cancelled_at IS NULL),
  exd AS (SELECT day, sum(amount_fcfa)::integer AS total FROM ex GROUP BY day),
  exc AS (SELECT category, sum(amount_fcfa)::integer AS total, count(*)::integer AS n FROM ex GROUP BY category),
  mv AS (
    SELECT kind, value_fcfa FROM public.stock_movements
    WHERE restaurant_id = p_restaurant_id AND local_day BETWEEN p_from AND p_to AND cancelled_at IS NULL)
  SELECT jsonb_build_object(
    'from', p_from, 'to', p_to,
    'sales', (SELECT COALESCE(sum(sales), 0)::integer FROM sl),
    'orders', (SELECT COALESCE(sum(orders), 0)::integer FROM sl),
    'expenses', (SELECT COALESCE(sum(amount_fcfa), 0)::integer FROM ex),
    'expenses_count', (SELECT count(*)::integer FROM ex),
    'expenses_caisse', (SELECT COALESCE(sum(amount_fcfa) FILTER (WHERE paid_from = 'caisse'), 0)::integer FROM ex),
    'expenses_direction', (SELECT COALESCE(sum(amount_fcfa) FILTER (WHERE paid_from = 'direction'), 0)::integer FROM ex),
    'by_category', (SELECT COALESCE(jsonb_agg(jsonb_build_object('category', category, 'total', total, 'n', n) ORDER BY total DESC), '[]'::jsonb) FROM exc),
    'by_day', (SELECT COALESCE(jsonb_agg(jsonb_build_object('day', sl.day, 'sales', sl.sales, 'orders', sl.orders, 'expenses', COALESCE(exd.total, 0)) ORDER BY sl.day), '[]'::jsonb)
               FROM sl LEFT JOIN exd ON exd.day = sl.day),
    'purchases', (SELECT COALESCE(sum(value_fcfa) FILTER (WHERE kind = 'reception'), 0)::integer FROM mv),
    'losses', (SELECT COALESCE(sum(value_fcfa) FILTER (WHERE kind = 'perte'), 0)::integer FROM mv),
    'losses_count', (SELECT count(*) FILTER (WHERE kind = 'perte')::integer FROM mv),
    'used', (SELECT (COALESCE(-sum(value_fcfa) FILTER (WHERE kind = 'inventaire'), 0) + COALESCE(sum(value_fcfa) FILTER (WHERE kind = 'vente'), 0))::integer FROM mv),
    'counts', (SELECT count(*)::integer FROM public.stock_counts WHERE restaurant_id = p_restaurant_id AND local_day BETWEEN p_from AND p_to),
    'last_count_day', (SELECT max(local_day) FROM public.stock_counts WHERE restaurant_id = p_restaurant_id),
    'today', private.bj_today(),
    'low_stock', (SELECT COALESCE(jsonb_agg(jsonb_build_object('id', id, 'name', name, 'qty', qty, 'min_qty', min_qty, 'unit', unit) ORDER BY sort_order), '[]'::jsonb)
                  FROM public.stock_products WHERE restaurant_id = p_restaurant_id AND is_active AND min_qty > 0 AND qty <= min_qty)
  ) INTO v;
  RETURN v;
END $$;

-- Ventes déjà acceptées depuis l'inventaire du 23/12/2026 : déduites une seule fois.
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