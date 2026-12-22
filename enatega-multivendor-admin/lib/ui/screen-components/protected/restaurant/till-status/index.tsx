'use client';
// BOUFF — Suivi des clôtures de caisse : journées encore ouvertes et dernière clôture (calculé par la base).
import { useContext, useEffect, useState } from 'react';
import { RestaurantLayoutContext } from '@/lib/context/restaurant/layout-restaurant.context';
import { bouffDb } from '@/lib/bouff-data/supabase';

type OpenDay = { day: string; orders_count: number; cancelled_count: number; sales_fcfa: number };
type Status = {
  today: string;
  open_days: OpenDay[];
  last_closure: { day: string; at: string; cashier: string | null; gap: number; sales: number } | null;
};

const F = (n: number) => `${Number(n ?? 0).toLocaleString('fr-FR')} F`;
const dayLabel = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('fr-FR', { timeZone: 'UTC', weekday: 'long', day: '2-digit', month: '2-digit' });

export default function TillStatus() {
  const { restaurantLayoutContextData } = useContext(RestaurantLayoutContext);
  const restaurantId = restaurantLayoutContextData?.restaurantId || '';
  const [status, setStatus] = useState<Status | null>(null);

  useEffect(() => {
    if (!restaurantId) return;
    let stopped = false;
    const load = () =>
      bouffDb()
        .rpc('admin_till_status', { p_restaurant_id: restaurantId })
        .then(({ data, error }) => {
          if (!stopped && !error) setStatus(data as Status);
        });
    load();
    const timer = setInterval(load, 300000);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [restaurantId]);

  if (!status) return null;
  const late = status.open_days.filter((d) => d.day < status.today);
  const today = status.open_days.find((d) => d.day === status.today);
  const last = status.last_closure;

  return (
    <section
      aria-label="Clôture de caisse"
      className={`m-4 rounded-lg border p-4 text-gray-900 dark:text-gray-100 ${late.length ? 'border-red-500 bg-red-50 dark:bg-red-950' : 'border-gray-200 dark:border-gray-700'}`}
    >
      <h2 className="text-lg font-bold">Clôture de caisse</h2>
      {late.length > 0 ? (
        <>
          <p className="mt-1 font-semibold text-red-600 dark:text-red-400">
            ✖ {late.length} journée{late.length > 1 ? 's' : ''} non clôturée{late.length > 1 ? 's' : ''}
          </p>
          <ul className="mt-2 space-y-1 text-sm">
            {late.map((d) => (
              <li key={d.day} className="flex flex-wrap justify-between gap-2">
                <span className="capitalize">{dayLabel(d.day)}</span>
                <span>
                  {d.orders_count} commande{d.orders_count > 1 ? 's' : ''} · {F(d.sales_fcfa)}
                  {d.cancelled_count > 0 ? ` · ${d.cancelled_count} annulée${d.cancelled_count > 1 ? 's' : ''}` : ''}
                </span>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="mt-1 font-semibold text-green-700 dark:text-green-400">✔ Toutes les journées précédentes sont clôturées</p>
      )}
      <p className="mt-2 text-sm">
        Aujourd’hui : {today ? `${today.orders_count} commande${today.orders_count > 1 ? 's' : ''} · ${F(today.sales_fcfa)} à clôturer ce soir` : 'rien à clôturer pour le moment'}
      </p>
      {last && (
        <p className="mt-1 text-sm opacity-70">
          Dernière clôture : journée du {dayLabel(last.day)}, par {last.cashier ?? '—'}, {F(last.sales)} ·{' '}
          <span className={last.gap < 0 ? 'font-semibold text-red-600 dark:text-red-400' : ''}>
            {last.gap === 0 ? 'caisse juste' : last.gap < 0 ? `il manque ${F(-last.gap)}` : `surplus de ${F(last.gap)}`}
          </span>
        </p>
      )}
    </section>
  );
}
