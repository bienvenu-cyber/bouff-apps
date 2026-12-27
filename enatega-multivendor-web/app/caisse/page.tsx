"use client";
import {useCallback,useEffect,useRef,useState} from 'react';
import Button from '@/lib/ui/useable-components/button';
import ReceiptSheet from '../service/ReceiptSheet';
import Closure from './Closure';
import type {Receipt} from '@/lib/bouff-data/receipt';
import {kitchenOrders,prepareKitchenOrder,refuseKitchenOrder,kitchenReceipt,kitchenTillStatus,kitchenIssues,kitchenIssueSeen,type KitchenOrder,type KitchenStatus,type TillStatus,type KitchenIssue} from '@/lib/bouff-data/kitchen';
import {beninMinutes,tillAlert,tillDayLabel} from '@/lib/bouff-data/till';

const labels:Record<KitchenStatus,string>={received:'À préparer',in_kitchen:'En préparation',ready:'Prêtes'};
const TICKETS=['Cuisine','Client','Caisse'];
const actionClass='rounded-bouff-md border border-bouff-line px-4 py-3 font-semibold';
// Poste du caissier (ancien écran /cuisine) : ouvert sans connexion, sauf l'encaissement (code personnel).
export default function CaissePage(){
  return <Board restaurants={[{id:'bouff',name:'BOUFF'}]}/>;
}

function Board({restaurants}:{restaurants:{id:string;name:string}[]}){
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
  const [printJob,setPrintJob]=useState<{receipts:Receipt[];copies?:string[];at:number}|null>(null);
  const [closing,setClosing]=useState(false);
  const [till,setTill]=useState<TillStatus|null>(null);
  const [clockMin,setClockMin]=useState(()=>beninMinutes());
  const [refusing,setRefusing]=useState<KitchenOrder|null>(null);
  const [reason,setReason]=useState('');
  const [issues,setIssues]=useState<KitchenIssue[]>([]);
  const [showIssues,setShowIssues]=useState(false);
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
    let stopped=false;let timer:ReturnType<typeof setTimeout>|undefined;
    async function poll(){if(stopped)return;if(!document.hidden)await refresh();if(!stopped)timer=setTimeout(poll,Math.min(60000,5000*2**Math.min(failures.current,3)))}
    void poll();
    const wake=()=>{if(!document.hidden)void refresh()};
    document.addEventListener('visibilitychange',wake);window.addEventListener('online',wake);
    return()=>{stopped=true;generation.current+=1;clearTimeout(timer);document.removeEventListener('visibilitychange',wake);window.removeEventListener('online',wake)};
  },[restaurant,refresh]);
  useEffect(()=>()=>{void audio.current?.close()},[]);
  // Alerte de clôture : relue à l'ouverture, toutes les 5 minutes et après chaque passage par la clôture.
  useEffect(()=>{
    if(closing)return;
    let stopped=false;
    const load=()=>{setClockMin(beninMinutes());kitchenTillStatus().then(s=>{if(!stopped)setTill(s)}).catch(()=>{})};
    load();const timer=setInterval(load,300000);
    return()=>{stopped=true;clearInterval(timer)};
  },[closing]);
  // Signalements clients « commande non reçue » : relus toutes les 30 secondes.
  useEffect(()=>{
    let stopped=false;
    const load=()=>{if(!document.hidden)kitchenIssues().then(list=>{if(!stopped)setIssues(list)}).catch(()=>{})};
    load();const timer=setInterval(load,30000);
    return()=>{stopped=true;clearInterval(timer)};
  },[]);
  async function issueSeen(issue:KitchenIssue){
    if(busy)return;setBusy(issue.id);setError('');
    try{await kitchenIssueSeen(issue.id);const left=issues.filter(i=>i.id!==issue.id);setIssues(left);if(!left.length)setShowIssues(false)}catch(e){setError((e as Error).message)}finally{setBusy(null)}
  }
  const hour=(value:string|null)=>value?new Date(value).toLocaleTimeString('fr-FR',{timeZone:'Africa/Porto-Novo',hour:'2-digit',minute:'2-digit'}):'—';
  const alert=till?tillAlert(till,clockMin):null;
  async function advance(order:KitchenOrder){
    if(busy)return;setBusy(order.id);setError('');
    try{
      await prepareKitchenOrder(order,minutes);
      // Commande acceptée : les 3 tickets (Cuisine, Client, Caisse) sortent tout de suite.
      if(order.status==='received'){try{setPrintJob({receipts:[await kitchenReceipt(order.id)],copies:TICKETS,at:Date.now()})}catch{setError('Commande acceptée, mais tickets non imprimés. Utilise « Réimprimer ».')}}
      await refresh();
    }catch(e){setError((e as Error).message);await refresh()}finally{setBusy(null)}
  }
  async function print(order:KitchenOrder){
    if(busy)return;setBusy(order.id);setError('');
    try{setPrintJob({receipts:[await kitchenReceipt(order.id)],copies:TICKETS,at:Date.now()})}catch(e){setError((e as Error).message)}finally{setBusy(null)}
  }
  async function refuse(){
    if(!refusing||busy)return;if(reason.trim().length<3){setError('Indique la raison du refus.');return}setBusy(refusing.id);setError('');
    try{await refuseKitchenOrder(refusing,reason.trim());setRefusing(null);setReason('');await refresh()}catch(e){setError((e as Error).message);await refresh()}finally{setBusy(null)}
  }
  return <main className="min-h-screen">
    <header className="flex flex-wrap items-center justify-between gap-3 border-b border-bouff-line bg-bouff-surface px-5 py-4">
      <h1 className="flex items-center gap-3 text-xl"><span className="font-bouff-display text-3xl text-bouff-primary">BOUFF</span> Caisse</h1>
      <div className="flex flex-wrap items-center gap-2">{issues.length>0&&<button type="button" aria-label={`${issues.length} signalement${issues.length>1?'s':''} client`} onClick={()=>setShowIssues(true)} className="flex h-12 w-12 animate-pulse items-center justify-center rounded-full bg-bouff-danger text-2xl font-bold italic text-white">i</button>}<a href="/service" className={actionClass}>Prise de commande</a><Button label="Clôturer la caisse" onClick={()=>setClosing(true)} className="rounded-bouff-md border border-bouff-primary px-4 py-3 font-semibold text-bouff-primary"/><Button label={sound?'Son activé':'Activer le son'} onClick={async()=>{if(!audio.current)audio.current=new AudioContext();await audio.current.resume();setSound(!sound)}} className={actionClass}/><Button label="Actualiser" loading={loading} onClick={()=>void refresh()} className={actionClass}/></div>
    </header>
    {alert&&<div role="alert" aria-label="Alerte de clôture" className={`flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-lg font-semibold ${alert.kind==='late'?'bg-bouff-danger text-white':'border-b border-bouff-primary text-bouff-primary'}`}>
      <p>{alert.kind==='late'?<>Caisse non clôturée : {alert.days.map(d=>`${tillDayLabel(d.day)} (${d.orders_count} commande${d.orders_count>1?'s':''})`).join(', ')}.</>:'Pense à clôturer la caisse avant de partir.'}</p>
      <Button label="Clôturer maintenant" onClick={()=>setClosing(true)} className={`rounded-bouff-md px-4 py-3 font-bold ${alert.kind==='late'?'bg-white text-bouff-danger':'bg-bouff-primary text-bouff-on-primary'}`}/>
    </div>}
    <section className="space-y-4 border-b border-bouff-line px-5 py-4">
      <div className="flex flex-wrap items-end gap-4">
        <label>Restaurant<select aria-label="Restaurant" value={restaurant} onChange={e=>{setRestaurant(e.target.value);setPage(0);setRows([])}} className="ml-2 rounded-bouff-md border border-bouff-line bg-bouff-surface p-2">{restaurants.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label>
        <label>Origine<select aria-label="Origine" value={source} onChange={e=>{setSource(e.target.value);setPage(0);setRows([])}} className="ml-2 rounded-bouff-md border border-bouff-line bg-bouff-surface p-2"><option value="all">Toutes les commandes</option><option value="counter">Service uniquement</option></select></label>
        <label>Délai de préparation<select aria-label="Délai de préparation" value={minutes} onChange={e=>setMinutes(Number(e.target.value))} className="ml-2 rounded-bouff-md border border-bouff-line bg-bouff-surface p-2">{[5,10,15,20,30,45,60].map(n=><option key={n} value={n}>{n} min</option>)}</select></label>
        <p className="text-sm text-bouff-text-muted">{updated?`Actualisé à ${updated}`:'Chargement…'}</p>
      </div>
      <nav className="flex flex-wrap gap-2" aria-label="Étapes">{(Object.keys(labels) as KitchenStatus[]).map(s=><Button key={s} label={labels[s]} onClick={()=>{setStatus(s);setPage(0);setRows([])}} className={`${actionClass} ${status===s?'bg-bouff-primary text-bouff-on-primary':'bg-bouff-surface'}`}/>)}</nav>
    </section>
    {error&&<p role="alert" className="m-5 border border-bouff-danger p-4 text-bouff-danger">{error}</p>}
    <div className="px-5 pt-4 text-bouff-text-muted">{count} commande{count>1?'s':''} · {labels[status]}</div>
    <section className="grid gap-4 p-5 sm:grid-cols-2 xl:grid-cols-3">
      {!rows.length&&!loading&&!error&&<p className="py-12 text-bouff-text-muted">Aucune commande {status==='received'?'en attente':status==='in_kitchen'?'en préparation':'prête'}.</p>}
      {rows.map(order=><article key={order.id} className="flex min-w-0 flex-col rounded-bouff-md border border-bouff-line bg-bouff-surface p-5">
        <div className="flex items-center justify-between gap-2"><h2 className="text-2xl font-bold text-bouff-primary">{order.order_number}</h2><time className="text-bouff-text-muted">{new Date(order.created_at).toLocaleTimeString('fr-FR',{timeZone:'Africa/Porto-Novo',hour:'2-digit',minute:'2-digit'})}</time></div>
        <p className="my-3 text-sm">{order.source==='counter'?'Service':'En ligne'} · {order.dine_in?'Sur place':order.order_type==='delivery'?'Livraison':'À emporter'}{order.table_label?` · Table ${order.table_label}`:''}</p>
        <ul className="flex-1 space-y-3 border-t border-bouff-line py-4">{order.order_items.map(item=><li key={item.id} className="break-words"><p className="text-lg font-semibold">{item.quantity} × {item.item_name}</p>{item.variant_name&&<p>{item.variant_name}</p>}{item.order_item_options.map(o=><p key={o.id} className="text-bouff-text-muted">{o.name}</p>)}{item.note&&<p className="text-bouff-primary">{item.note}</p>}</li>)}</ul>
        {order.note&&<p className="mb-4 break-words border-l-2 border-bouff-primary pl-3">{order.note}</p>}
        <Button label="Réimprimer les 3 tickets" loading={busy===order.id&&!refusing} disabled={busy!==null} onClick={()=>void print(order)} className={`mb-2 w-full justify-center ${actionClass}`}/>
        {status==='received'&&<Button label="Refuser" disabled={busy!==null} onClick={()=>{setReason('');setRefusing(order)}} className="mb-2 w-full justify-center rounded-bouff-md border border-bouff-danger p-3 font-semibold text-bouff-danger"/>}
        {status!=='ready'?<Button label={status==='received'?'Accepter et préparer':'Marquer prête'} loading={busy===order.id} disabled={busy!==null} onClick={()=>void advance(order)} className="w-full justify-center rounded-bouff-md bg-bouff-primary p-4 text-bouff-on-primary"/>:<p className="border-t border-bouff-line pt-3 text-bouff-text-muted">En attente de remise au client</p>}
      </article>)}
    </section>
    {refusing&&<div role="dialog" aria-label="Refuser la commande" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"><div className="w-full max-w-md rounded-bouff-md border border-bouff-line bg-bouff-surface p-5">
      <h2 className="text-xl font-bold">Refuser {refusing.order_number} ?</h2>
      <p className="mt-2 text-bouff-text-muted">La commande sera annulée. Préviens l’hôtesse.</p>
      <label className="mt-4 block">Raison du refus *<input aria-label="Raison du refus" required value={reason} maxLength={150} onChange={e=>setReason(e.target.value)} placeholder="Ex. produit épuisé" className="mt-1 w-full rounded-bouff-md border border-bouff-line bg-bouff-background p-3"/></label>
      <div className="mt-5 grid grid-cols-2 gap-3"><Button label="Retour" disabled={busy!==null} onClick={()=>setRefusing(null)} className={`justify-center ${actionClass}`}/><Button label="Confirmer le refus" loading={busy===refusing.id} disabled={busy!==null||reason.trim().length<3} onClick={()=>void refuse()} className="justify-center rounded-bouff-md bg-bouff-danger p-3 font-semibold text-white"/></div>
    </div></div>}
    {showIssues&&<div role="dialog" aria-label="Signalements clients" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4"><div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-bouff-md border border-bouff-line bg-bouff-surface p-5">
      <h2 className="text-xl font-bold">Commande non reçue</h2>
      <p className="mt-1 text-bouff-text-muted">Le client dit ne pas avoir reçu sa commande. Son numéro est dans l’administration.</p>
      <ul className="mt-4 space-y-4">{issues.map(issue=><li key={issue.id} className="rounded-bouff-md border border-bouff-line p-4">
        <div className="flex items-center justify-between gap-2"><p className="text-2xl font-bold text-bouff-primary">{issue.order_number}</p><p className="text-bouff-text-muted">Signalé à {hour(issue.issue_at)}</p></div>
        <p className="mt-2 text-sm">{issue.order_type==='delivery'?'Livraison':'À emporter'} · {issue.total_fcfa.toLocaleString('fr-FR')} F · {issue.payment_method==='cash'?'Espèces':'Mobile Money'}</p>
        <p className="mt-1 text-sm text-bouff-text-muted">Commandée {hour(issue.created_at)} · Prête {hour(issue.ready_at)} · Partie {hour(issue.picked_up_at)}</p>
        <p className="mt-2 break-words">{issue.items.join(', ')}</p>
        <Button label="C’est vu" loading={busy===issue.id} disabled={busy!==null} onClick={()=>void issueSeen(issue)} className="mt-3 w-full justify-center rounded-bouff-md bg-bouff-primary p-3 font-semibold text-bouff-on-primary"/>
      </li>)}</ul>
      <Button label="Fermer" onClick={()=>setShowIssues(false)} className={`mt-4 w-full justify-center ${actionClass}`}/>
    </div></div>}
    {closing&&<Closure onClose={()=>{setPrintJob(null);setClosing(false)}}/>}
    {printJob&&!closing&&<ReceiptSheet key={printJob.at} receipts={printJob.receipts} extras={{}} copies={printJob.copies}/>}
    {count>50&&<footer className="flex items-center justify-center gap-4 p-5"><Button label="Précédent" disabled={!page} onClick={()=>{setPage(page-1);setRows([])}} className={actionClass}/><span>{page+1} / {Math.ceil(count/50)}</span><Button label="Suivant" disabled={(page+1)*50>=count} onClick={()=>{setPage(page+1);setRows([])}} className={actionClass}/></footer>}
  </main>;
}