// BOUFF — règles du cahier de stock affichées à l'écran.
// La base applique les mêmes règles (stock_* / expense_*) : l'écran ne sert qu'à prévenir plus tôt.

export const LOSS_REASONS = [
  'Brûlé / raté',
  'Périmé / abîmé',
  'Erreur de commande',
  'Tombé / cassé',
  'Repas équipe',
  'Autre',
] as const;

export const EXPENSE_TYPES = [
  'Marché (hors stock)',
  'Gaz',
  'Transport',
  'Salaires / primes',
  'Loyer',
  'Électricité / eau',
  'Réparation / matériel',
  'Communication',
  'Publicité',
  'Autre',
] as const;

/** « 1,5 » ou « 1.5 » → 1.5 ; vide, texte ou négatif → null. */
export function parseQty(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  const s = String(input).trim().replace(/\s/g, '').replace(',', '.');
  if (s === '' || !/^\d+(\.\d+)?$/.test(s)) return null;
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

/** Montant en francs entier : « 12 500 » → 12500. */
export function parseAmount(input: string | number | null | undefined): number | null {
  if (input === null || input === undefined) return null;
  const s = String(input).replace(/[\s.]/g, '').replace(/F$/i, '');
  if (s === '' || !/^\d+$/.test(s)) return null;
  return Number(s);
}

/** Écart de comptage : positif = plus que prévu, négatif = il manque. Valeur au dernier prix d'achat. */
export function countGap(expected: number, counted: number, unitCost: number | null | undefined) {
  const gap = Math.round((counted - expected) * 1000) / 1000;
  return { gap, value: Math.round(gap * (unitCost ?? 0)) };
}

export function isLowStock(p: { qty: number; min_qty: number; is_active?: boolean }) {
  return p.is_active !== false && Number(p.min_qty) > 0 && Number(p.qty) <= Number(p.min_qty);
}

/** Une perte ne peut pas dépasser ce qui est en stock. */
export function lossError(stock: number, qty: number | null, unit: string, name: string): string | null {
  if (qty === null || qty <= 0) return 'Indique la quantité perdue.';
  if (qty > stock) return `Il ne reste que ${formatQty(stock)} ${unit} de « ${name} » en stock. Vérifie la quantité ou fais un comptage.`;
  return null;
}

export function formatQty(n: number | string | null | undefined) {
  const v = Number(n ?? 0);
  return v.toLocaleString('fr-FR', { maximumFractionDigits: 3 });
}

/** Sorti du stock depuis le dernier inventaire : ce qu'on avait (dernier inventaire + achats − pertes) moins ce qu'on compte. */
export function usedSinceLast(known: number, counted: number, unitCost: number | null | undefined) {
  const used = Math.round((known - counted) * 1000) / 1000;
  return { used, value: Math.round(used * (unitCost ?? 0)) };
}

export type PeriodKind = 'jour' | 'semaine' | 'mois';
const iso = (d: Date) => d.toISOString().slice(0, 10);
const utc = (day: string) => new Date(`${day}T00:00:00Z`);
const dm = (day: string) => `${day.slice(8, 10)}/${day.slice(5, 7)}`;

/** Ajoute des jours à une date AAAA-MM-JJ. */
export function addDays(day: string, n: number) {
  const d = utc(day);
  d.setUTCDate(d.getUTCDate() + n);
  return iso(d);
}

/** Période qui contient « today » (date du Bénin), décalée de « offset » périodes. Semaine du lundi au dimanche. */
export function periodRange(kind: PeriodKind, today: string, offset = 0): { from: string; to: string; label: string } {
  if (kind === 'jour') {
    const day = addDays(today, offset);
    return { from: day, to: day, label: offset === 0 ? `Aujourd’hui (${dm(day)})` : offset === -1 ? `Hier (${dm(day)})` : `Le ${dm(day)}` };
  }
  if (kind === 'semaine') {
    const dow = (utc(today).getUTCDay() + 6) % 7;
    const from = addDays(today, -dow + offset * 7);
    const to = addDays(from, 6);
    return { from, to, label: `Semaine du ${dm(from)} au ${dm(to)}` };
  }
  const t = utc(today);
  const first = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + offset, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0));
  const name = first.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric', timeZone: 'UTC' });
  return { from: iso(first), to: iso(last), label: name.charAt(0).toUpperCase() + name.slice(1) };
}

/** Une saisie peut être datée d'aujourd'hui ou d'un jour passé, 31 jours au plus. */
export function entryDayError(day: string, today: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return 'Choisis la date.';
  if (day > today) return 'La date ne peut pas être dans le futur.';
  if (day < addDays(today, -31)) return 'Date trop ancienne (31 jours maximum).';
  return null;
}
