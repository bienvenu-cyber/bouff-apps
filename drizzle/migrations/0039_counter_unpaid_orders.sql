CREATE OR REPLACE FUNCTION public.counter_unpaid_orders(p_token text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
DECLARE c public.cashiers;
BEGIN
  c := private.counter_cashier(p_token);
  RETURN COALESCE((SELECT jsonb_agg(jsonb_build_object('id', o.id, 'order_number', o.order_number, 'status', o.status,
            'total_fcfa', o.total_fcfa, 'dine_in', o.dine_in, 'table_label', o.table_label,
            'created_at', o.created_at, 'lines', private.order_lines_json(o.id)) ORDER BY o.created_at)
    FROM (SELECT * FROM public.orders WHERE restaurant_id = c.restaurant_id AND source = 'counter'
            AND status <> 'cancelled' AND paid_at IS NULL
            AND created_at > now() - interval '3 days' ORDER BY created_at LIMIT 200) o), '[]'::jsonb);
END $function$;
REVOKE ALL ON FUNCTION public.counter_unpaid_orders(text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.counter_unpaid_orders(text) TO anon, authenticated, service_role;