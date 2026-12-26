'use client';
// BOUFF — Résumé : ventes, dépenses et stock sur un jour, une semaine ou un mois. Les chiffres viennent de la base (stock_period).
import { useCallback, useEffect, useState } from 'react';
import { bouffDb } from '@/lib/bouff-data/supabase';
import { PeriodKind, periodRange } from '@/lib/bouff-data/stock-rules';
import { Btn, Card, Ctx, errText, F, frDay, Period, Q } from './shared';

export type Tab = 'summary' | 'expense' | 'purchase' | 'stock' | 'count' | 'history';
const KINDS: { id: PeriodKind; label: string }[] = [
  { id: 'jour', label: 'Jour' },
  { id: 'semaine', label: 'Semaine' },
  { id: 'mois', label: 'Mois' },
];

export default function Summary({ ctx, go }: { ctx: Ctx; go: (t: Tab) => void }) {
  const [kind, setKind] = useState<PeriodKind>('semaine');
  const [offset, setOffset] = useState(0);
  const [data, setData] = useState<Period | null>(null);
  const range = periodRange(kind, ctx.today, offset);

  const load = useCallback(async () => {
    setData(null);
    const { data: d, error } = await bouffDb().rpc('stock_period', { p_restaurant_id: ctx.restaurantId, p_from: range.from, p_to: range.to });
    if (error) return ctx.notify(errText(error), false);
    setData(d as Period);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ctx.restaurantId, range.from, range.to, ctx.products]);

  useEffect(() => { void load(); }, [load]);

  const left = data ? data.sales - data.expenses : 0;
  const maxCat = Math.max(1, ...(data?.by_category ?? []).map((c) => c.total));
  const sinceCount = data?.last_count_day
    ? Math.round((new Date(`${data.today}T00:00:00Z`).getTime() - new Date(`${data.last_count_day}T00:00:00Z`).getTime()) / 86400000)
    : null;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {KINDS.map((k) => (
          <button key={k.id} type="button" onClick={() => { setKind(k.id); setOffset(0); }}
            className={`px-3 py-2 rounded text-sm border ${kind === k.id ? 'bg-black text-white border-black dark:bg-white dark:text-black' : 'dark:border-gray-600'}`}>
            {k.label}
          </button>
        ))}
        <span className="flex items-center gap-2 ml-auto">
          <Btn small onClick={() => setOffset((o) => o - 1)}>◀ Avant</Btn>
          <b className="text-sm">{range.label}</b>
          <Btn small disabled={offset >= 0} onClick={() => setOffset((o) => Math.min(0, o + 1))}>Après ▶</Btn>
        </span>
      </div>

      <div className="flex flex-wrap gap-2">
        <Btn primary onClick={() => go('expense')}>+ Dépense</Btn>
        <Btn primary onClick={() => go('purchase')}>+ Achat de marchandises</Btn>
        <Btn onClick={() => go('count')}>Faire l’inventaire</Btn>
      </div>

      {!data ? <p className="text-sm opacity-60">Chargement…</p> : (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
            {[
              { t: 'Ventes encaissées', v: F(data.sales), sub: `${data.orders} commande(s)` },
              { t: 'Dépenses', v: F(data.expenses), sub: `${data.expenses_count} saisie(s) · caisse ${F(data.expenses_caisse)} · direction ${F(data.expenses_direction)}` },
              { t: 'Reste', v: F(left), sub: 'ventes − dépenses', bad: left < 0 },
              { t: 'Achats de marchandises', v: F(data.purchases), sub: 'déjà comptés dans les dépenses s’ils sont payés' },
              { t: 'Sorti du stock', v: F(data.used), sub: data.counts ? `ventes acceptées + ${data.counts} inventaire(s)` : 'ventes acceptées, pas d’inventaire sur la période' },
              { t: 'Pertes', v: F(data.losses), sub: `${data.losses_count} saisie(s)`, bad: data.losses > 0 },
            ].map((k) => (
              <div key={k.t} className="border rounded-lg p-3 dark:border-gray-700">
                <p className="text-xs opacity-70">{k.t}</p>
                <p className={`text-lg font-bold ${k.bad ? 'text-red-600 dark:text-red-400' : ''}`}>{k.v}</p>
                <p className="text-xs opacity-60">{k.sub}</p>
              </div>
            ))}
          </div>

          <Card title="Dépenses par type">
            {data.by_category.length === 0 ? <p className="text-sm opacity-60">Aucune dépense saisie sur cette période.</p> : (
              <ul className="space-y-2">
                {data.by_category.map((c) => (
                  <li key={c.category} className="text-sm">
                    <div className="flex justify-between gap-2"><span>{c.category} <span className="opacity-60">· {c.n}</span></span><b className="tabular-nums">{F(c.total)}</b></div>
                    <div className="h-1.5 rounded bg-gray-200 dark:bg-gray-700"><div className="h-1.5 rounded bg-orange-500" style={{ width: `${Math.round((c.total / maxCat) * 100)}%` }} /></div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {kind !== 'jour' && (
            <Card title="Jour par jour">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left opacity-70"><th>Jour</th><th className="text-right">Ventes</th><th className="text-right">Dépenses</th><th className="text-right">Reste</th></tr></thead>
                  <tbody>
                    {data.by_day.map((d) => (
                      <tr key={d.day} className="border-t dark:border-gray-800">
                        <td className="py-1">{frDay(d.day)}</td>
                        <td className="text-right tabular-nums">{F(d.sales)}</td>
                        <td className="text-right tabular-nums">{d.expenses ? F(d.expenses) : '—'}</td>
                        <td className={`text-right tabular-nums font-medium ${d.sales - d.expenses < 0 ? 'text-red-600 dark:text-red-400' : ''}`}>{F(d.sales - d.expenses)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          <Card title="Stock">
            <p className="text-sm">
              {sinceCount === null ? 'Aucun inventaire enregistré : fais-en un premier pour que le stock soit juste.'
                : sinceCount === 0 ? 'Dernier inventaire : aujourd’hui.'
                : `Dernier inventaire : il y a ${sinceCount} jour(s).${sinceCount > 7 ? ' Il est temps d’en refaire un.' : ''}`}
            </p>
            {data.low_stock.length === 0 ? (
              <p className="text-sm opacity-60">Aucun produit sous son minimum.</p>
            ) : (
              <ul className="space-y-1">
                {data.low_stock.map((p) => (
                  <li key={p.id} className="flex justify-between text-sm">
                    <span className="font-medium text-red-600 dark:text-red-400">{p.name}</span>
                    <span>reste {Q(p.qty)} {p.unit} · minimum {Q(p.min_qty)}</span>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
