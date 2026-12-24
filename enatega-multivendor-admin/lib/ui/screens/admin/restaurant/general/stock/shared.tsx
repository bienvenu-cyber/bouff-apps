'use client';
// BOUFF — Stock & dépenses : éléments communs (types, boutons, champs, sélection de produit).
import { ReactNode } from 'react';
import { addDays, formatQty } from '@/lib/bouff-data/stock-rules';

export type Product = {
  id: string;
  name: string;
  category: string;
  unit: string;
  qty: number;
  min_qty: number;
  unit_cost_fcfa: number | null;
  supplier: string | null;
  count_daily: boolean;
  is_active: boolean;
  sort_order: number;
};

export type Period = {
  from: string;
  to: string;
  today: string;
  sales: number;
  orders: number;
  expenses: number;
  expenses_count: number;
  expenses_caisse: number;
  expenses_direction: number;
  by_category: { category: string; total: number; n: number }[];
  by_day: { day: string; sales: number; orders: number; expenses: number }[];
  purchases: number;
  losses: number;
  losses_count: number;
  used: number;
  counts: number;
  last_count_day: string | null;
  low_stock: { id: string; name: string; qty: number; min_qty: number; unit: string }[];
};

export type Ctx = {
  restaurantId: string;
  products: Product[];
  today: string;
  reload: () => Promise<void>;
  notify: (text: string, ok?: boolean) => void;
};

export const F = (n: number | string | null | undefined) => `${Math.round(Number(n ?? 0)).toLocaleString('fr-FR')} F`;
export const Q = formatQty;

export function errText(e: unknown): string {
  if (e && typeof e === 'object' && 'message' in e) return String((e as { message: unknown }).message);
  return 'Erreur inattendue. Réessaie.';
}

export function Card({ title, children, right }: { title?: string; children: ReactNode; right?: ReactNode }) {
  return (
    <div className="border rounded-lg p-4 dark:border-gray-700 space-y-3">
      {(title || right) && (
        <div className="flex items-center justify-between gap-2">
          {title && <h2 className="font-semibold">{title}</h2>}
          {right}
        </div>
      )}
      {children}
    </div>
  );
}

export function Btn({ children, onClick, primary, disabled, small, type = 'button' }: {
  children: ReactNode; onClick?: () => void; primary?: boolean; disabled?: boolean; small?: boolean; type?: 'button' | 'submit';
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      className={`${small ? 'px-2 py-1 text-xs' : 'px-4 py-2 text-sm'} rounded font-medium border disabled:opacity-50 ${
        primary ? 'bg-orange-500 border-orange-500 text-white hover:bg-orange-600' : 'dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-800'
      }`}
    >
      {children}
    </button>
  );
}

export function Choice<T extends string>({ options, value, onChange }: { options: readonly T[]; value: T | ''; onChange: (v: T) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => onChange(o)}
          className={`px-3 py-2 rounded text-sm border ${value === o ? 'bg-orange-500 border-orange-500 text-white' : 'dark:border-gray-600'}`}
        >
          {o}
        </button>
      ))}
    </div>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="block space-y-1">
      <span className="text-sm font-medium">{label}</span>
      {children}
      {hint && <span className="block text-xs opacity-60">{hint}</span>}
    </label>
  );
}

export const inputCls = 'w-full border rounded px-3 py-2 text-sm bg-transparent dark:border-gray-600';

export function ProductSelect({ products, value, onChange }: { products: Product[]; value: string; onChange: (id: string) => void }) {
  const cats = Array.from(new Set(products.map((p) => p.category)));
  return (
    <select value={value} onChange={(e) => onChange(e.target.value)} className={`${inputCls} dark:bg-gray-900`}>
      <option value="">Choisir un produit…</option>
      {cats.map((c) => (
        <optgroup key={c} label={c}>
          {products.filter((p) => p.category === c).map((p) => (
            <option key={p.id} value={p.id}>
              {p.name} — {Q(p.qty)} {p.unit}
            </option>
          ))}
        </optgroup>
      ))}
    </select>
  );
}

/** Date de la saisie : aujourd'hui par défaut, un jour passé si on rattrape le cahier. */
export function DayField({ value, today, onChange }: { value: string; today: string; onChange: (d: string) => void }) {
  return (
    <Field label="Date" hint={value === today ? 'Aujourd’hui. Change la date pour rattraper un jour passé.' : 'Saisie pour un jour passé.'}>
      <input type="date" value={value} max={today} min={addDays(today, -31)} onChange={(e) => e.target.value && onChange(e.target.value)}
        className={`${inputCls} max-w-xs dark:bg-gray-900`} />
    </Field>
  );
}

export const frDay = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('fr-FR', { weekday: 'short', day: '2-digit', month: '2-digit', timeZone: 'UTC' });
