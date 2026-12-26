CREATE OR REPLACE FUNCTION public.counter_closure_owner_report(p_token text,p_closure_id uuid) RETURNS jsonb LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=public AS $$
DECLARE c public.cashiers; cl public.cashier_closures;
BEGIN
 c:=private.counter_cashier(p_token);
 SELECT * INTO cl FROM public.cashier_closures WHERE id=p_closure_id AND restaurant_id=c.restaurant_id AND cashier_id=c.id;
 IF cl.id IS NULL THEN RAISE EXCEPTION 'Clôture introuvable.'; END IF;
 RETURN jsonb_build_object('closure_id',cl.id,'restaurant',(SELECT name FROM public.restaurants WHERE id=cl.restaurant_id),'day',private.till_day(cl.period_start),'closed_at',cl.closed_at,'cashier_name',c.full_name,'orders_count',cl.orders_count,'cancelled_count',cl.cancelled_count,'sales_fcfa',cl.cash_expected_fcfa+cl.momo_total_fcfa,'cash_counted_fcfa',cl.cash_counted_fcfa,'momo_fcfa',cl.momo_total_fcfa,'gap_fcfa',cl.gap_fcfa,'note',cl.note,'orders',COALESCE((SELECT jsonb_agg(jsonb_build_object('order_number',o.order_number,'created_at',o.created_at,'type',CASE WHEN o.dine_in THEN 'Sur place' WHEN o.order_type='delivery' THEN 'Livraison' ELSE 'À emporter' END,'table_label',o.table_label,'cancelled',o.status='cancelled','cancel_reason',o.cancel_reason,'total_fcfa',o.total_fcfa,'lines',COALESCE((SELECT jsonb_agg(jsonb_build_object('name',oi.item_name,'variant',oi.variant_name,'quantity',oi.quantity,'total_fcfa',oi.line_total_fcfa,'options',COALESCE((SELECT jsonb_agg(x.name ORDER BY x.created_at,x.id) FROM public.order_item_options x WHERE x.order_item_id=oi.id),'[]'::jsonb)) ORDER BY oi.created_at,oi.id) FROM public.order_items oi WHERE oi.order_id=o.id),'[]'::jsonb)) ORDER BY o.created_at,o.id) FROM public.orders o WHERE o.closure_id=cl.id AND o.restaurant_id=cl.restaurant_id),'[]'::jsonb));
END $$;
REVOKE ALL ON FUNCTION public.counter_closure_owner_report(text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.counter_closure_owner_report(text,uuid) TO anon,authenticated;
