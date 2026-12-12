import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config';

let client: SupabaseClient | null = null;
export function kitchenDb() {
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { storage: typeof window === 'undefined' ? undefined : window.sessionStorage, storageKey:'bouff-kitchen-web', persistSession:typeof window !== 'undefined', autoRefreshToken:true, detectSessionInUrl:false },
  });
  return client;
}
export type KitchenStatus = 'received' | 'in_kitchen' | 'ready';
export interface KitchenOrder {
  id:string; order_number:string; status:KitchenStatus; created_at:string; source:string;
  dine_in:boolean; order_type:string; table_label:string|null; note:string|null; paid_at:string|null;
  order_items:{ id:string; item_name:string; variant_name:string|null; quantity:number; note:string|null; order_item_options:{id:string;name:string}[] }[];
}
export async function kitchenAccess() {
  const db = kitchenDb();
  const {data:{user},error} = await db.auth.getUser();
  if(error || !user) return null;
  const {data:roles,error:roleError} = await db.from('user_roles').select('role,restaurant_id').eq('user_id',user.id).in('role',['kitchen','restaurant_admin','super_admin']);
  if(roleError) throw new Error('Impossible de vérifier votre accès cuisine.');
  const isSuper = roles?.some(r=>r.role==='super_admin');
  const ids = roles?.flatMap(r=>r.restaurant_id ? [r.restaurant_id as string] : []) ?? [];
  if(!isSuper && !ids.length) throw new Error('Ce compte n’a pas accès à une cuisine.');
  let query = db.from('restaurants').select('id,name').eq('is_active',true).order('name').limit(100);
  if(!isSuper) query = query.in('id',ids);
  const {data:restaurants,error:restError}=await query;
  if(restError) throw new Error('Impossible de charger les restaurants.');
  return {restaurants:restaurants as {id:string;name:string}[] ?? []};
}
export async function kitchenOrders(restaurantId:string,status:KitchenStatus,page:number,source:string) {
  let query = kitchenDb().from('orders').select('id,order_number,status,created_at,source,dine_in,order_type,table_label,note,paid_at,order_items(id,item_name,variant_name,quantity,note,order_item_options(id,name))',{count:'exact'})
    .eq('restaurant_id',restaurantId).eq('status',status);
  if(source==='counter') query=query.eq('source','counter');
  const {data,error,count}=await query.order('created_at',{ascending:true}).order('id').range(page*50,page*50+49);
  if(error) throw new Error('Commandes non actualisées. Vérifiez la connexion.');
  return {orders:(data ?? []) as unknown as KitchenOrder[],count:count ?? 0};
}
export function nextKitchenStatus(status:KitchenStatus): 'in_kitchen'|'ready'|null {
  return status==='received' ? 'in_kitchen' : status==='in_kitchen' ? 'ready' : null;
}
export async function prepareKitchenOrder(order:KitchenOrder,minutes:number) {
  const next=nextKitchenStatus(order.status);
  if(!next) throw new Error('La remise au client se fait à la caisse.');
  const {error}=await kitchenDb().rpc(next==='in_kitchen'?'accept_order':'advance_order_status',next==='in_kitchen' ? {p_order_id:order.id,p_minutes:minutes} : {p_order_id:order.id,p_status:'ready'});
  if(error) throw new Error(error.message);
}