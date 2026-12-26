-- Run through the privileged Cloud SQL tool. All calls are rolled back.
-- Uses recorded BOUFF sales, without creating or changing a customer order.
DO $$
DECLARE
  r record;
  before_state jsonb;
  after_state jsonb;
BEGIN
  BEGIN
    IF (SELECT count(*) FROM public.stock_recipes sr JOIN public.menu_items m ON m.id=sr.menu_item_id
        WHERE m.restaurant_id='708b3d29-80e6-4509-a2e3-432c799308f2'
          AND m.name IN ('Jus d''ananas','Bissap')
          AND (sr.variant_quantities->>'Verre')::numeric=0.25
          AND (sr.variant_quantities->>'Bidon 1,5 L')::numeric=1) <> 2
    THEN RAISE EXCEPTION 'Drink portion rule: 4 glasses = one 1.5 L container'; END IF;

    IF NOT EXISTS (SELECT 1 FROM public.stock_recipes sr JOIN public.menu_items m ON m.id=sr.menu_item_id
                   WHERE m.restaurant_id='708b3d29-80e6-4509-a2e3-432c799308f2'
                     AND m.name='Eau minérale' AND sr.qty=1 AND sr.variant_quantities IS NULL)
    THEN RAISE EXCEPTION 'Water rule: one sale = one bottle'; END IF;

    IF EXISTS (
      SELECT 1 FROM (VALUES ('Ananas (bidons)',10::numeric),('Bissap (bidons)',6::numeric),('Eau minérale',12::numeric)) initial(name,qty)
      JOIN public.stock_products p ON p.name=initial.name AND p.restaurant_id='708b3d29-80e6-4509-a2e3-432c799308f2'
      WHERE p.qty <> initial.qty + COALESCE((SELECT sum(sm.qty_delta) FROM public.stock_movements sm
                                           WHERE sm.product_id=p.id AND sm.kind IN ('vente','annulation')),0))
    THEN RAISE EXCEPTION 'Opening stock minus recorded sales does not match remaining stock'; END IF;

    SELECT jsonb_agg(to_jsonb(p) ORDER BY p.id) INTO before_state FROM public.stock_products p;
    FOR r IN SELECT DISTINCT o.id FROM public.orders o JOIN public.order_items oi ON oi.order_id=o.id
             WHERE o.restaurant_id='708b3d29-80e6-4509-a2e3-432c799308f2'
               AND oi.item_name IN ('Jus d''ananas','Bissap','Eau minérale')
    LOOP PERFORM private.stock_sync_order(r.id); END LOOP;
    SELECT jsonb_agg(to_jsonb(p) ORDER BY p.id) INTO after_state FROM public.stock_products p;
    IF before_state IS DISTINCT FROM after_state
    THEN RAISE EXCEPTION 'Repeated sync or previously cancelled orders changed stock'; END IF;

    IF EXISTS (SELECT 1 FROM public.stock_movements sm JOIN public.orders o ON o.id=sm.order_id
               JOIN public.stock_products p ON p.id=sm.product_id
               WHERE o.status='cancelled' AND sm.kind='vente' AND sm.cancelled_at IS NULL
                 AND p.name IN ('Ananas (bidons)','Bissap (bidons)','Eau minérale'))
    THEN RAISE EXCEPTION 'Cancelled drinks must have no active stock deduction'; END IF;

    RAISE EXCEPTION USING ERRCODE='ZX001', MESSAGE='All drink stock regression checks passed; rollback';
  EXCEPTION WHEN SQLSTATE 'ZX001' THEN
    RAISE NOTICE 'Drink stock regression checks passed. All sync calls rolled back.';
  END;
END $$;