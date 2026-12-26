import { notifyOwner } from "@lovable.dev/email-js";
import { callRpc } from "./bouff-service";

export interface ClosureReport {
  closure_id: string; restaurant: string; day: string; closed_at: string;
  cashier_name: string; orders_count: number; cancelled_count: number;
  sales_fcfa: number; cash_counted_fcfa: number; momo_fcfa: number;
  gap_fcfa: number; note: string | null;
  orders: Array<{
    order_number: string; created_at: string; type: string; table_label: string | null;
    cancelled: boolean; cancel_reason: string | null; total_fcfa: number;
    lines: Array<{ name: string; variant: string | null; quantity: number; total_fcfa: number; options: string[] }>;
  }>;
}

const money = (n: number) => `${n.toLocaleString("fr-FR")} F`;
const time = (value: string) => new Date(value).toLocaleTimeString("fr-FR", { timeZone: "Africa/Porto-Novo", hour: "2-digit", minute: "2-digit" });

export function closureEmail(report: ClosureReport) {
  return {
    subject: `BOUFF — Clôture du ${report.day} — ${money(report.sales_fcfa)}`,
    text: [
      `${report.restaurant} — Clôture du ${report.day}`,
      `Validée à ${time(report.closed_at)} (Bénin) par ${report.cashier_name}`,
      `Commandes : ${report.orders_count} · Annulations : ${report.cancelled_count}`,
      `TOTAL CLÔTURE : ${money(report.sales_fcfa)}`,
      `Espèces comptées : ${money(report.cash_counted_fcfa)}`,
      `MoMo déclaré : ${money(report.momo_fcfa)}`,
      `Total déclaré : ${money(report.cash_counted_fcfa + report.momo_fcfa)}`,
      `Écart : ${money(report.gap_fcfa)} (${report.gap_fcfa === 0 ? "caisse juste" : report.gap_fcfa < 0 ? "manque" : "surplus"})`,
      ...(report.note ? [`Remarque : ${report.note}`] : []),
      "", "DÉTAIL DES COMMANDES",
      ...report.orders.flatMap(order => [
        `${order.order_number} · ${time(order.created_at)} · ${order.type}${order.table_label ? ` · Table ${order.table_label}` : ""} · ${money(order.total_fcfa)}${order.cancelled ? " — ANNULÉE (hors total)" : ""}`,
        ...order.lines.map(line => `  ${line.quantity} × ${line.name}${line.variant ? ` (${line.variant})` : ""}${line.options.length ? ` · ${line.options.join(", ")}` : ""} : ${money(line.total_fcfa)}`),
        ...(order.cancelled && order.cancel_reason ? [`  Motif : ${order.cancel_reason}`] : []),
        "",
      ]),
      "Montants enregistrés lors de la clôture. Le MoMo est déclaré par le caissier, sans vérification automatique du transfert.",
    ].join("\n"),
  };
}

export async function sendClosureEmail(token: string, closureId: string) {
  // Read as the cashier, never as a privileged service user. The browser supplies no totals or recipient.
  const report = await callRpc<ClosureReport>("counter_closure_owner_report", { p_token: token, p_closure_id: closureId });
  return notifyOwner(closureEmail(report), {
    apiKey: process.env["LOVABLE_API_KEY"],
    idempotencyKey: `bouff-closure-${report.closure_id}`,
  });
}