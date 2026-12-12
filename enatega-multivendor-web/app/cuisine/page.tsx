"use client";
import {useCallback,useEffect,useRef,useState} from 'react';
import Button from '@/lib/ui/useable-components/button';
import {kitchenAccess,kitchenDb,kitchenOrders,prepareKitchenOrder,type KitchenOrder,type KitchenStatus} from '@/lib/bouff-data/kitchen';

const labels:Record<KitchenStatus,string>={received:'À préparer',in_kitchen:'En préparation',ready:'Prêtes'};
const actionClass='rounded-bouff-md border border-bouff-line px-4 py-3 font-semibold';
export default function KitchenPage(){
  const [access,setAccess]=useState<Awaited<ReturnType<typeof kitchenAccess>>>(null);
  const [checked,setChecked]=useState(false);
  const [error,setError]=useState('');
  const [email,setEmail]=useState('');
  const [password,setPassword]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{let alive=true; void kitchenAccess().then(a=>{if(alive)setAccess(a)}).catch(e=>{if(alive)setError(e.message)}).finally(()=>{if(alive)setChecked(true)});return()=>{alive=false}},[]);
  async function login(e:React.FormEvent){
    e.preventDefault();setBusy(true);setError('');
    try{
      const {error}=await kitchenDb().auth.signInWithPassword({email:email.trim(),password});
      if(error)throw new Error('Adresse e-mail ou mot de passe incorrect.');
      const a=await kitchenAccess();
      if(!a?.restaurants.length)throw new Error('Aucun restaurant accessible pour ce compte.');
      setAccess(a);setPassword('');
    }catch(e){await kitchenDb().auth.signOut();setError((e as Error).message)}finally{setBusy(false)}
  }
  if(!checked)return <div className="p-8 text-center">Chargement…</div>;
  if(!access)return <main className="flex min-h-screen items-center justify-center p-6"><form onSubmit={login} className="w-full max-w-sm space-y-5">
    <h1 className="text-center font-bouff-display text-5xl text-bouff-primary">BOUFF</h1><h2 className="text-center text-xl">Cuisine</h2>
    <label className="block">E-mail<input required type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} className="mt-2 w-full rounded-bouff-md border border-bouff-line bg-bouff-surface p-3"/></label>
    <label className="block">Mot de passe<input required type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} className="mt-2 w-full rounded-bouff-md border border-bouff-line bg-bouff-surface p-3"/></label>
    {error&&<p role="alert" className="text-bouff-danger">{error}</p>}
    <Button type="submit" label="Se connecter" loading={busy} className="w-full justify-center rounded-bouff-md bg-bouff-primary p-4 text-bouff-on-primary"/>
  </form></main>;
  return <Board restaurants={access.restaurants} logout={async()=>{await kitchenDb().auth.signOut();setAccess(null);setError('')}}/>;
}

function Board({restaurants,logout}:{restaurants:{id:string;name:string}[];logout:()=>Promise<void>}){
  const [restaurant,setRestaurant]=useState(restaurants[0]?.id ?? '');
  const [status,setStatus]=useState<KitchenStatus>('received');
  const [source,setSource]=useState('all');
  const [page,setPage]=useState(0);
  const [rows,setRows]=useState<KitchenOrder[]>([]);
  const [count,setCount]=useState(0);
  const [error,setError]=useState('');
  const [updated,setUpdated]=useState('');
  const [loading,setLoading]=useState(false);
  const [busy,setBusy]=useState<string|null>(null);
  const [minutes,setMinutes]=useState(15);
  const [sound,setSound]=useState(false);
  const audio=useRef<AudioContext|null>(null);
  const seen=useRef<Set<string>|null>(null);
  const inflight=useRef(false);
  const generation=useRef(0);
  const failures=useRef(0);
  const ring=useCallback(()=>{
    const ctx=audio.current;if(!ctx||!sound)return;
    const osc=ctx.createOscillator(),gain=ctx.createGain();osc.connect(gain);gain.connect(ctx.destination);osc.frequency.value=880;gain.gain.value=.12;osc.start();osc.stop(ctx.currentTime+.35);
  },[sound]);
  const refresh=useCallback(async()=>{
    if(!restaurant||inflight.current)return;
    const revision=generation.current;inflight.current=true;setLoading(true);
    try{
      const result=await kitchenOrders(restaurant,status,page,source);
      if(revision!==generation.current)return;
      if(status==='received'){
        if(seen.current&&result.orders.some(o=>!seen.current?.has(o.id)))ring();
        seen.current=new Set(result.orders.map(o=>o.id));
      }
      setRows(result.orders);setCount(result.count);setError('');failures.current=0;
      setUpdated(new Date().toLocaleTimeString('fr-FR',{timeZone:'Africa/Porto-Novo',hour:'2-digit',minute:'2-digit',second:'2-digit'}));
    }catch(e){if(revision===generation.current){setError((e as Error).message);failures.current+=1}}finally{inflight.current=false;setLoading(false)}
  },[restaurant,status,page,source,ring]);
  useEffect(()=>{
    generation.current+=1;seen.current=null;
    let stopped=false;let timer:ReturnType<typeof setTimeout>;let debounce:ReturnType<typeof setTimeout>;
    async function poll(){if(stopped)return;if(!document.hidden)await refresh();if(!stopped)timer=setTimeout(poll,Math.min(60000,10000*2**Math.min(failures.current,3)))}
    void poll();
    const wake=()=>{if(!document.hidden)void refresh()};
    document.addEventListener('visibilitychange',wake);window.addEventListener('online',wake);
    const channel=kitchenDb().channel(`kitchen-${restaurant}-${crypto.randomUUID()}`)
      .on('postgres_changes',{event:'INSERT',schema:'public',table:'orders',filter:`restaurant_id=eq.${restaurant}`},()=>{clearTimeout(debounce);debounce=setTimeout(wake,350)})
      .on('postgres_changes',{event:'UPDATE',schema:'public',table:'orders',filter:`restaurant_id=eq.${restaurant}`},()=>{clearTimeout(debounce);debounce=setTimeout(wake,350)})
      .subscribe(s=>{if(s==='SUBSCRIBED')wake()});
    return()=>{stopped=true;generation.current+=1;clearTimeout(timer);clearTimeout(debounce);document.removeEventListener('visibilitychange',wake);window.removeEventListener('online',wake);void kitchenDb().removeChannel(channel)};
  },[restaurant,refresh]);
  useEffect(()=>()=>{void audio.current?.close()},[]);
  async function advance(order:KitchenOrder){
    if(busy)return;setBusy(order.id);setError('');
    try{await prepareKitchenOrder(order,minutes);await refresh()}catch(e){setError((e as Error).message);await refresh()}finally{setBusy(null)}
  }
  return <main className="min-h-screen">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-bouff-line bg-bouff-surface px-5 py-4">
      <h1 className="flex items-center gap-3 text-xl"><span className="font-bouff-display text-3xl text-bouff-primary">BOUFF</span> Cuisine</h1>
      <div className="flex flex-wrap gap-2"><Button label={sound?'Son activé':'Activer le son'} onClick={async()=>{if(!audio.current)audio.current=new AudioContext();await audio.current.resume();setSound(!sound)}} className={actionClass}/><Button label="Actualiser" loading={loading} onClick={()=>void refresh()} className={actionClass}/><Button label="Déconnexion" onClick={()=>void logout()} className={actionClass}/></div>
    </header>
    <section className="space-y-4 border-b border-bouff-line px-5 py-4">
      <div className="flex flex-wrap items-end gap-4">
        <label>Restaurant<select aria-label="Restaurant" value={restaurant} onChange={e=>{setRestaurant(e.target.value);setPage(0);setRows([])}} className="ml-2 rounded-bouff-md border border-bouff-line bg-bouff-surface p-2">{restaurants.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
        <label>Origine<select aria-label="Origine" value={source} onChange={e=>{setSource(e.target.value);setPage(0);setRows([])}} className="ml-2 rounded-bouff-md border border-bouff-line bg-bouff-surface p-2"><option value="all">Toutes les commandes</option><option value="counter">Caisse uniquement</option></select></label>
        <label>Délai de préparation<select aria-label="Délai de préparation" value={minutes} onChange={e=>setMinutes(Number(e.target.value))} className="ml-2 rounded-bouff-md border border-bouff-line bg-bouff-surface p-2">{[5,10,15,20,30,45,60].map(n=><option key={n} value={n}>{n} min</option>)}</select></label>
        <p className="text-sm text-bouff-text-muted">{updated?`Actualisé à ${updated}`:'Chargement…'}</p>
      </div>
      <nav className="flex flex-wrap gap-2" aria-label="Étapes cuisine">{(Object.keys(labels) as KitchenStatus[]).map(s=><Button key={s} label={labels[s]} onClick={()=>{setStatus(s);setPage(0);setRows([])}} className={`${actionClass} ${status===s?'bg-bouff-primary text-bouff-on-primary':'bg-bouff-surface'}`}/>)}</nav>
    </section>
    {error&&<p role="alert" className="m-5 border border-bouff-danger p-4 text-bouff-danger">{error}</p>}
    <div className="px-5 pt-4 text-bouff-text-muted">{count} commande{count>1?'s':''} · {labels[status]}</div>
    <section className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
      {!rows.length&&!loading&&!error&&<p className="py-12 text-bouff-text-muted">Aucune commande {status==='received'?'en attente':status==='in_kitchen'?'en préparation':'prête'}.</p>}
      {rows.map(order=><article key={order.id} className="flex min-w-0 flex-col rounded-bouff-md border border-bouff-line bg-bouff-surface p-5">
        <div className="flex items-center justify-between gap-2"><h2 className="text-2xl font-bold text-bouff-primary">{order.order_number}</h2><time className="text-bouff-text-muted">{new Date(order.created_at).toLocaleTimeString('fr-FR',{timeZone:'Africa/Porto-Novo',hour:'2-digit',minute:'2-digit'})}</time></div>
        <p className="my-3 text-sm">{order.source==='counter'?'Caisse':'En ligne'} · {order.dine_in?'Sur place':order.order_type==='delivery'?'Livraison':'À emporter'}{order.table_label?` · Table ${order.table_label}`:''}</p>
        <ul className="flex-1 space-y-3 border-t border-bouff-line py-4">{order.order_items.map(item=><li key={item.id} className="break-words"><p className="text-lg font-semibold">{item.quantity} × {item.item_name}</p>{item.variant_name&&<p>{item.variant_name}</p>}{item.order_item_options.map(o=><p key={o.id} className="text-bouff-text-muted">{o.name}</p>)}{item.note&&<p className="text-bouff-primary">{item.note}</p>}</li>)}</ul>
        {order.note&&<p className="mb-4 break-words border-l-2 border-bouff-primary pl-3">{order.note}</p>}
        {status!=='ready'?<Button label={status==='received'?'Accepter et préparer':'Marquer prête'} loading={busy===order.id} disabled={busy!==null} onClick={()=>void advance(order)} className="w-full justify-center rounded-bouff-md bg-bouff-primary p-4 text-bouff-on-primary"/>:<p className="border-t border-bouff-line pt-3 text-bouff-text-muted">En attente de remise au client</p>}
      </article>)}
    </section>
    {count>50&&<footer className="flex items-center justify-center gap-4 p-5"><Button label="Précédent" disabled={!page} onClick={()=>{setPage(page-1);setRows([])}} className={actionClass}/><span>{page+1} / {Math.ceil(count/50)}</span><Button label="Suivant" disabled={(page+1)*50>=count} onClick={()=>{setPage(page+1);setRows([])}} className={actionClass}/></footer>}
  </main>;
}