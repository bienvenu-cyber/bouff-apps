"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import type { TillClosure } from "@/lib/bouff-data/counter";
import { receiptDate, receiptFcfa } from "@/lib/bouff-data/receipt";
import { tillDayLabel } from "@/lib/bouff-data/till";

// Impression du résultat enregistré, jamais du montant encore saisi dans le formulaire.
export default function ClosureSheet({ result, onPrinted }: { result: TillClosure; onPrinted: () => void }) {
  const [root, setRoot] = useState<HTMLElement | null>(null);
  useEffect(() => {
    let el = document.getElementById("bouff-receipt-root");
    if (!el) {
      el = document.createElement("div"); el.id = "bouff-receipt-root"; document.body.appendChild(el);
    }
    setRoot(el);
  }, []);
  useEffect(() => {
    if (!root) return;
    let cancelled = false;
    let frame = 0;
    const done = () => onPrinted();
    window.addEventListener("afterprint", done);
    void (document.fonts?.ready ?? Promise.resolve()).then(() => {
      if (cancelled) return;
      frame = requestAnimationFrame(() => {
        frame = requestAnimationFrame(() => {
          if (!cancelled && root.isConnected && root.querySelector('.bouff-receipt')?.textContent?.trim()) window.print();
        });
      });
    });
    return () => { cancelled = true; cancelAnimationFrame(frame); window.removeEventListener("afterprint", done); };
  }, [root, onPrinted]);
  if (!root) return null;
  const rows = [
    ["Ventes", String(result.orders_count)], ["Annulées", String(result.cancelled_count)],
    ["Total des ventes", receiptFcfa(result.sales_fcfa)],
    ["Espèces comptées", receiptFcfa(result.cash_counted_fcfa)],
    ["MoMo reçu", receiptFcfa(result.momo_fcfa)], ["Écart", receiptFcfa(result.gap_fcfa)],
  ];
  return createPortal(<div className="bouff-receipt">
    <div className="r-center r-logo">BOUFF</div>
    <div className="r-center r-strong">CLÔTURE DE CAISSE</div>
    <hr className="r-rule" />
    <p>Caissier : {result.cashier_name}</p>
    <p>Journée : {tillDayLabel(result.day)}</p>
    <p>Clôturée : {receiptDate(result.closed_at)}</p>
    <p className="r-small">Réf. {result.closure_id}</p>
    <hr className="r-rule" />
    {rows.map(([label, value]) => <div key={label} className="r-row"><span>{label}</span><span>{value}</span></div>)}
    {result.note && <><hr className="r-rule" /><p>{result.note}</p></>}
    <hr className="r-rule" />
    <p className="r-small">Commandes non acceptées : reportées à une prochaine clôture après acceptation.</p>
  </div>, root);
}