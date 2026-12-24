'use client';
// BOUFF — Stock & dépenses : résumé par période, dépenses, achats, stock et inventaire ; tout est enregistré par la base (stock_*, expense_*).
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { RestaurantLayoutContext } from '@/lib/context/restaurant/layout-restaurant.context';
import { bouffDb } from '@/lib/bouff-data/supabase';
import { isLowStock } from '@/lib/bouff-data/stock-rules';
import { Btn, Ctx, errText, Product } from './shared';
import Summary, { Tab } from './summary';
import Reception from './reception';
import Loss from './loss';
import Expense from './expense';
import Count from './count';
import Products from './products';
import History from './history';

const TABS: { id: Tab; label: string }[] = [
  { id: 'summary', label: 'Résumé' },
  { id: 'expense', label: 'Dépense' },
  { id: 'purchase', label: 'Achat' },
  { id: 'stock', label: 'Stock' },
  { id: 'count', label: 'Inventaire' },
  { id: 'history', label: 'Historique' },
];

const bjToday = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Africa/Porto-Novo' });

export default function StockScreen() {
  const scrollRef = useRef<HTMLDivElement>(null);
  const { restaurantLayoutContextData } = useContext(RestaurantLayoutContext);
  const restaurantId = restaurantLayoutContextData?.restaurantId || '';
  const [tab, setTab] = useState<Tab>('summary');
  const [products, setProducts] = useState<Product[]>([]);
  const [showLoss, setShowLoss] = useState(false);
  const [msg, setMsg] = useState<{ text: string; ok: boolean } | null>(null);
  const today = bjToday();

  const notify = useCallback((text: string, ok = true) => {
    setMsg({ text, ok });
    scrollRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const reload = useCallback(async () => {
    if (!restaurantId) return;
    const p = await bouffDb().from('stock_products')
      .select('id, name, category, unit, qty, min_qty, unit_cost_fcfa, supplier, count_daily, is_active, sort_order')
      .eq('restaurant_id', restaurantId).order('sort_order').order('name');
    if (p.error) notify(errText(p.error), false);
    setProducts(((p.data as Product[]) ?? []).map((x) => ({ ...x, qty: Number(x.qty), min_qty: Number(x.min_qty) })));
  }, [restaurantId, notify]);

  useEffect(() => { void reload(); }, [reload]);

  useEffect(() => {
    if (!msg) return;
    const t = setTimeout(() => setMsg(null), 6000);
    return () => clearTimeout(t);
  }, [msg]);

  const ctx: Ctx = useMemo(() => ({ restaurantId, products, today, reload, notify }), [restaurantId, products, today, reload, notify]);
  const back = () => setTab('summary');
  const lowCount = products.filter(isLowStock).length;

  return (
    <div ref={scrollRef} className="h-full min-h-0 overflow-y-auto p-4 pb-8 space-y-4 text-gray-900 dark:text-gray-100 max-w-5xl">
      <div>
        <h1 className="text-2xl font-bold">Stock & dépenses</h1>
        <p className="text-sm opacity-70">Ce qui est dépensé, ce qui est acheté, ce qui reste en stock. Chaque saisie garde le nom et l’heure.</p>
      </div>

      <div className="flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button key={t.id} type="button" onClick={() => setTab(t.id)}
            className={`px-3 py-2 rounded text-sm border ${tab === t.id ? 'bg-orange-500 text-white border-orange-500' : 'dark:border-gray-600'}`}>
            {t.label}{t.id === 'stock' && lowCount > 0 ? ` (${lowCount} bas)` : ''}
          </button>
        ))}
      </div>

      {msg && (
        <div role="status" className={`rounded-lg p-3 text-sm font-medium ${msg.ok ? 'bg-green-100 text-green-900 dark:bg-green-900/40 dark:text-green-100' : 'bg-red-100 text-red-900 dark:bg-red-900/40 dark:text-red-100'}`}>
          {msg.text}
        </div>
      )}

      {!restaurantId && <p className="text-sm opacity-60">Chargement du restaurant…</p>}
      {restaurantId && tab === 'summary' && <Summary ctx={ctx} go={setTab} />}
      {restaurantId && tab === 'expense' && <Expense ctx={ctx} done={back} />}
      {restaurantId && tab === 'purchase' && <Reception ctx={ctx} done={back} />}
      {restaurantId && tab === 'stock' && (
        <>
          <div className="flex flex-wrap gap-2">
            <Btn onClick={() => setShowLoss((v) => !v)}>{showLoss ? 'Fermer la perte' : 'Déclarer une perte'}</Btn>
            <Btn onClick={() => setTab('count')}>Faire l’inventaire</Btn>
          </div>
          {showLoss && <Loss ctx={ctx} done={() => setShowLoss(false)} />}
          <Products ctx={ctx} canEdit />
        </>
      )}
      {restaurantId && tab === 'count' && <Count ctx={ctx} done={back} />}
      {restaurantId && tab === 'history' && <History ctx={ctx} today={today} />}
    </div>
  );
}
