// Règles de la caisse calculées sur la tablette (la base refait toujours les mêmes contrôles).

export interface EditSettlement {
  // collect : le client doit payer la différence ; refund : on lui rend la différence.
  kind: "collect" | "refund" | "none";
  amount: number;
}

// Différence à régler quand une commande déjà payée est modifiée.
export function editSettlement(oldTotal: number, newTotal: number): EditSettlement {
  const d = Math.round(newTotal) - Math.round(oldTotal);
  if (d > 0) return { kind: "collect", amount: d };
  if (d < 0) return { kind: "refund", amount: -d };
  return { kind: "none", amount: 0 };
}

// Numéro de table : facultatif, seulement sur place, 12 caractères maximum.
export function normalizeTable(dineIn: boolean, value: string) {
  const t = value.trim();
  if (!dineIn || !t) return null;
  return t.slice(0, 12);
}

// Seule une commande que la cuisine n'a pas encore acceptée peut être modifiée.
export function canEditCounterOrder(status: string) {
  return status === "received";
}

// Billets courants : compte juste + coupures supérieures au total.
export function cashSuggestions(total: number) {
  const out = [total];
  for (const step of [500, 1000, 2000, 5000, 10000]) {
    const v = Math.ceil(total / step) * step;
    if (v > total && !out.includes(v)) out.push(v);
  }
  return out.slice(0, 6);
}

// Écart de clôture : espèces comptées + MoMo reçu, comparés au total des ventes.
// Négatif : il manque de l'argent ; positif : surplus.
export function closureGap(sales: number, cashCounted: number, momo: number) {
  return Math.round(cashCounted) + Math.round(momo) - Math.round(sales);
}

// Rappel du soir : à partir de 21 h (heure du Bénin) et jusqu'à la fin de la journée de caisse (4 h).
export const CLOSURE_REMINDER_HOUR = 21;

export function beninHour(now: Date = new Date()) {
  return Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Africa/Porto-Novo", hour: "2-digit", hourCycle: "h23" }).format(now));
}

export interface TillAlert {
  // late : une journée précédente n'est pas clôturée (bandeau rouge permanent) ; evening : rappel de fin de journée.
  kind: "late" | "evening";
  days: Array<{ day: string; orders_count: number }>;
}

// Une journée oubliée passe toujours avant le rappel du soir.
export function tillAlert(status: { today_count: number; late: Array<{ day: string; orders_count: number }> }, hour: number): TillAlert | null {
  if (status.late.length > 0) return { kind: "late", days: status.late };
  if (status.today_count > 0 && (hour >= CLOSURE_REMINDER_HOUR || hour < 4)) return { kind: "evening", days: [] };
  return null;
}

// « 2026-12-21 » → « lundi 21/12 »
export function tillDayLabel(day: string) {
  const d = new Date(`${day}T12:00:00Z`);
  if (Number.isNaN(d.getTime())) return day;
  return d.toLocaleDateString("fr-FR", { timeZone: "UTC", weekday: "long", day: "2-digit", month: "2-digit" });
}
