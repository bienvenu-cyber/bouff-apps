import {counterOrderReceipt,readCounterSession} from './counter';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY } from './config';

let client: SupabaseClient | null = null;
export function kitchenDb() {
  if (!client) client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
    auth: { storage: typeof window === 'undefined' ? undefined : window.localStorage, storageKey:'bouff-kitchen-web', persistSession:typeof window !== 'undefined', autoRefreshToken:true, detectSessionInUrl:false },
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
// Temporary open kitchen (no sign-in): security-definer RPCs, no customer identity.
export async function kitchenOrders(_restaurantId:string,status:KitchenStatus,page:number,source:string) {
  const {data,error}=await kitchenDb().rpc('kitchen_open_orders',{p_status:status,p_source:source,p_page:page});
  if(error) throw new Error('Commandes non actualisées. Vérifiez la connexion.');
  const r=(data ?? {}) as {orders?:KitchenOrder[];count?:number};
  return {orders:r.orders ?? [],count:Number(r.count ?? 0)};
}
export function nextKitchenStatus(status:KitchenStatus): 'in_kitchen'|'ready'|null {
  return status==='received' ? 'in_kitchen' : status==='in_kitchen' ? 'ready' : null;
}
export async function prepareKitchenOrder(order:KitchenOrder,minutes:number) {
  if(!nextKitchenStatus(order.status)) throw new Error('La remise au client se fait par l’hôtesse.');
  const {error}=await kitchenDb().rpc('kitchen_open_advance',{p_order_id:order.id,p_minutes:minutes});
  if(error) throw new Error(error.message);
}
export async function refuseKitchenOrder(order:KitchenOrder,reason:string) {
  if(reason.trim().length<3) throw new Error('Indique la raison du refus.');
  if(order.status!=='received') throw new Error('Commande déjà acceptée : elle ne peut plus être refusée.');
  const {error}=await kitchenDb().rpc('kitchen_open_refuse',{p_order_id:order.id,p_reason:reason||null});
  if(error) throw new Error(error.message);
}
// Le numéro du client n'est lu que si un caissier est identifié sur ce poste (code personnel) ;
// sans code, le ticket sort sans identité client.
export async function kitchenReceipt(orderId:string) {
  const s=readCounterSession();
  if(s){try{return await counterOrderReceipt(s.token,orderId)}catch{/* commande appli ou session expirée : ticket sans client */}}
  const {data,error}=await kitchenDb().rpc('kitchen_open_receipt',{p_order_id:orderId});
  if(error||!data) throw new Error('Ticket non imprimé. Vérifiez la connexion.');
  return data as unknown as import('./receipt').Receipt;
}

// Journées de caisse pas encore clôturées (sans montant) : sert au bandeau d'alerte de l'écran Caisse.
export interface TillStatus { today:string; today_count:number; late:{day:string;orders_count:number}[] }
export async function kitchenTillStatus(): Promise<TillStatus> {
  const {data,error}=await kitchenDb().rpc('kitchen_open_till_status');
  if(error) throw new Error(error.message);
  const r=(data ?? {}) as Partial<TillStatus>;
  return {today:String(r.today ?? ''),today_count:Number(r.today_count ?? 0),late:r.late ?? []};
}

// Signalements clients « commande non reçue » encore ouverts (aucune identité client).
export interface KitchenIssue {
  id:string; order_number:string; order_type:string; status:string; issue_at:string; issue_text:string|null;
  created_at:string; ready_at:string|null; picked_up_at:string|null; auto_closed_at:string|null;
  total_fcfa:number; payment_method:string; items:string[];
}
export async function kitchenIssues(): Promise<KitchenIssue[]> {
  const {data,error}=await kitchenDb().rpc('kitchen_open_issues');
  if(error) throw new Error(error.message);
  return (data ?? []) as KitchenIssue[];
}
export async function kitchenIssueSeen(orderId:string) {
  const {error}=await kitchenDb().rpc('kitchen_open_issue_seen',{p_order_id:orderId});
  if(error) throw new Error('Signalement non enregistré. Vérifiez la connexion.');
}
