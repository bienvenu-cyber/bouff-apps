CREATE OR REPLACE FUNCTION private.order_receipt_json(p_order_id uuid)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'public'
AS $function$
  SELECT jsonb_build_object(
    'order_id', o.id,
    'order_number', o.order_number,
    'status', o.status,
    'source', o.source,
    'order_type', o.order_type,
    'created_at', o.created_at,
    'paid_at', o.paid_at,
    'delivered_at', o.delivered_at,
    'edited_at', o.edited_at,
    'dine_in', o.dine_in,
    'table_label', o.table_label,
    'payment_method', o.payment_method,
    'customer_name', o.customer_name,
    'customer_phone', CASE WHEN o.customer_phone ~ '[1-9]' THEN o.customer_phone END,
    'delivery_address', CASE WHEN o.order_type = 'delivery' THEN o.delivery_address END,
    'items_total_fcfa', o.items_total_fcfa,
    'discount_fcfa', COALESCE(o.discount_fcfa, 0),
    'delivery_fee_fcfa', COALESCE(o.delivery_fee_fcfa, 0),
    'free_delivery_used', COALESCE(o.free_delivery_used, false),
    'wallet_used_fcfa', COALESCE(o.wallet_used_fcfa, 0),
    'tip_fcfa', COALESCE(o.tip_fcfa, 0),
    'total_fcfa', o.total_fcfa,
    'cash_received_fcfa', CASE WHEN o.payment_method = 'cash' THEN o.cash_received_fcfa END,
    'change_fcfa', CASE WHEN o.payment_method = 'cash' AND o.cash_received_fcfa IS NOT NULL THEN GREATEST(o.cash_received_fcfa - o.total_fcfa, 0) END,
    'cashier_name', (SELECT k.full_name FROM public.cashiers k WHERE k.id = o.cashier_id),
    'restaurant', jsonb_build_object('name', r.name, 'address', r.address, 'phone', r.phone, 'city', r.city),
    'items', private.order_lines_json(o.id)
  )
  FROM public.orders o JOIN public.restaurants r ON r.id = o.restaurant_id
  WHERE o.id = p_order_id;
$function$;