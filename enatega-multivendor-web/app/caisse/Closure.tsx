"use client";

import { useEffect, useState } from "react";
import {
  checkCounterSession,
  clearCounterSession,
  counterTillClose,
  counterTillDetails,
  isSessionError,
  readCounterSession,
  type TillClosure,
  type TillSummary,
  type TillOrder,
} from "@/lib/bouff-data/counter";
import { closureGap, tillDayLabel } from "@/lib/bouff-data/till";
import ClosureSheet from "./ClosureSheet";
import { Login } from "../service/Login";

const fcfa = (n: number) => `${n.toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ")} F`;
const field = "w-full rounded-bouff-md border border-bouff-line bg-bouff-background px-3 py-3 text-2xl text-bouff-text";
const gapText = (gap: number) => (gap === 0 ? "Caisse juste" : gap < 0 ? `Il manque ${fcfa(-gap)}` : `Surplus de ${fcfa(gap)}`);

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between border-b border-bouff-line py-2 text-lg">
      <span className="text-bouff-text-muted">{label}</span>
      <span className="font-semibold">{value}</span>
    </div>
  );
}

// Clôture de caisse : réservée au caissier, identifié par son code personnel.
export default function Closure({ onClose }: { onClose: () => void }) {
  const [session, setSession] = useState<{ token: string; name: string } | null>(null);
  const [checked, setChecked] = useState(false);
  const [summary, setSummary] = useState<TillSummary | null>(null);
  const [orders, setOrders] = useState<TillOrder[]>([]);
  const [offset, setOffset] = useState(0);
  const [loading, setLoading] = useState(false);
  const [printing, setPrinting] = useState(false);
  const [cash, setCash] = useState("");
  const [momo, setMomo] = useState("");
  const [note, setNote] = useState("");
  const [result, setResult] = useState<TillClosure | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const s = readCounterSession();
    if (!s) return setChecked(true);
    checkCounterSession(s.token)
      .then((r) => setSession({ token: s.token, name: r.name }))
      .catch(() => clearCounterSession())
      .finally(() => setChecked(true));
  }, []);

  const fail = (e: unknown) => {
    if (isSessionError(e)) {
      clearCounterSession();
      setSession(null);
    } else setError((e as Error).message);
  };

  useEffect(() => {
    if (!session) return;
    setSummary(null);
    void refresh(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const refresh = async (nextOffset = offset) => {
    if (!session) return;
    setLoading(true); setError("");
    try {
      const data = await counterTillDetails(session.token, nextOffset);
      setSummary(data.summary); setOrders(data.orders); setOffset(nextOffset);
    } catch (e) { setSummary(null); setOrders([]); fail(e); } finally { setLoading(false); }
  };

  const submit = async () => {
    if (!session || !summary || busy || loading) return;
    setBusy(true);
    setError("");
    try {
      setResult(await counterTillClose(session.token, Number(cash), Number(momo || 0), note.trim(), summary));
    } catch (e) {
      fail(e);
      if (e instanceof Error && e.message.includes("Les ventes ont changé")) {
        setSummary(null);
      }
    } finally {
      setBusy(false);
    }
  };

  // Après une journée oubliée, on enchaîne sur la suivante avec un formulaire vide.
  const nextDay = () => {
    setResult(null); setPrinting(false); setCash(""); setMomo(""); setNote(""); setSummary(null); setOrders([]);
    void refresh(0);
  };

  const gap = summary && cash !== "" ? closureGap(summary.sales_fcfa, Number(cash), Number(momo || 0)) : null;

  return (
    <div role="dialog" aria-label="Clôture de caisse" className="fixed inset-0 z-50 overflow-y-auto bg-bouff-background">
      <div className="flex justify-end p-4">
        <button onClick={onClose} disabled={busy} className="rounded-bouff-md border border-bouff-line px-4 py-3 font-semibold">
          Fermer
        </button>
      </div>
      {!checked && <p className="p-10 text-center text-bouff-text-muted">Chargement…</p>}
      {checked && !session && <Login onDone={setSession} title="Clôture de caisse" prompt="Qui clôture la caisse ?" />}
      {session && (
        <div className="mx-auto w-full max-w-3xl px-5 pb-10">
          {result ? (
            <>
              <p className="mb-1 text-center text-2xl font-semibold">Caisse clôturée · {result.cashier_name}</p>
              <p className="mb-4 text-center text-bouff-text-muted">Journée du {tillDayLabel(result.day)}</p>
              <Row label="Ventes" value={String(result.orders_count)} />
              <Row label="Total des ventes" value={fcfa(result.sales_fcfa)} />
              <Row label="Espèces comptées" value={fcfa(result.cash_counted_fcfa)} />
              <Row label="MoMo reçu" value={fcfa(result.momo_fcfa)} />
              <p className={`my-5 text-center font-bouff-display text-4xl ${result.gap_fcfa === 0 ? "text-bouff-success" : "text-bouff-danger"}`}>
                {gapText(result.gap_fcfa)}
              </p>
              <button onClick={() => setPrinting(true)} className="mb-4 w-full rounded-bouff-md border border-bouff-primary py-4 text-lg font-bold text-bouff-primary">Imprimer la clôture</button>
              {printing && <ClosureSheet result={result} onPrinted={() => setPrinting(false)} />}
              {result.remaining_days > 0 ? (
                <>
                  <p role="alert" className="mb-3 rounded-bouff-md border border-bouff-danger p-3 text-bouff-danger">
                    Il reste {result.remaining_days} journée{result.remaining_days > 1 ? "s" : ""} à clôturer.
                  </p>
                  <button onClick={nextDay} className="mb-3 w-full rounded-bouff-md bg-bouff-primary py-4 text-xl font-bold text-bouff-on-primary">
                    Clôturer la journée suivante
                  </button>
                  <button onClick={onClose} className="w-full rounded-bouff-md border border-bouff-line py-4 text-lg font-semibold">
                    Plus tard
                  </button>
                </>
              ) : (
                <button onClick={onClose} className="w-full rounded-bouff-md bg-bouff-primary py-4 text-xl font-bold text-bouff-on-primary">
                  Terminer
                </button>
              )}
            </>
          ) : (
            <>
              <p className="mb-1 text-2xl font-semibold">Clôturer la caisse · {session.name}</p>
              <button disabled={loading || busy} onClick={() => void refresh(0)} className="my-3 rounded-bouff-md border border-bouff-line px-4 py-3 font-semibold">Actualiser le détail</button>
              {!summary && !error && <p className="text-bouff-text-muted">Chargement…</p>}
              {summary && (
                <>
                  <p className="mb-3 text-xl font-semibold">Journée du {tillDayLabel(summary.day)}</p>
                  {!summary.is_today && (
                    <p role="alert" className="mb-4 rounded-bouff-md border border-bouff-danger p-3 text-bouff-danger">
                      Cette journée n’a pas été clôturée. Compte uniquement l’argent de ce jour-là
                      {summary.later_days > 0 ? " : la journée suivante viendra juste après." : "."}
                    </p>
                  )}
                  <Row label="Ventes" value={String(summary.orders_count)} />
                  <Row label="Annulées" value={String(summary.cancelled_count)} />
                  <Row label="Total des ventes" value={fcfa(summary.sales_fcfa)} />
                  {summary.pending_count > 0 && (
                    <p className="mt-3 rounded-bouff-md border border-bouff-danger p-3 text-bouff-danger">
                      {summary.pending_count} commande{summary.pending_count > 1 ? "s" : ""} pas encore acceptée{summary.pending_count > 1 ? "s" : ""} : elle{summary.pending_count > 1 ? "s ne sont" : " n’est"} pas comptée{summary.pending_count > 1 ? "s" : ""}. Elle{summary.pending_count > 1 ? "s seront reportées" : " sera reportée"} après acceptation.
                    </p>
                  )}
                  <section aria-label="Détail des commandes" className="mt-5 space-y-3">
                    <h2 className="text-xl font-semibold">Détail des commandes</h2>
                    {orders.length === 0 && <p>Aucune commande dans cette période.</p>}
                    {orders.map((order) => <article key={order.id} className="rounded-bouff-md border border-bouff-line p-3">
                      <div className="flex flex-wrap justify-between gap-2"><h3 className="font-bold">{order.order_number}</h3><span>{fcfa(order.total_fcfa)}</span></div>
                      <p className="text-sm text-bouff-text-muted">{new Date(order.created_at).toLocaleString("fr-FR", { timeZone: "Africa/Porto-Novo", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })} · {order.dine_in ? "Sur place" : "À emporter"}{order.table_label ? ` · Table ${order.table_label}` : ""}</p>
                      <p className={order.status === "cancelled" || order.status === "received" ? "text-bouff-danger" : "text-bouff-success"}>{order.status === "cancelled" ? "Annulée · exclue du total" : order.status === "received" ? "En attente · non comptée" : order.status === "in_kitchen" ? "En préparation · comptée" : order.status === "ready" ? "Prête · comptée" : "Remise · comptée"}</p>
                      {order.cancel_reason && <p>Motif : {order.cancel_reason}</p>}
                      <ul className="mt-2 space-y-1">{order.lines.map((line, i) => <li key={i} className="break-words">{line.quantity} × {line.name}{line.variant ? ` · ${line.variant}` : ""} · {fcfa(line.total_fcfa)}{line.options.length > 0 && <p className="text-sm text-bouff-text-muted">{line.options.join(", ")}</p>}</li>)}</ul>
                    </article>)}
                    <div className="flex items-center justify-between gap-2">
                      <button disabled={loading || busy || offset === 0} onClick={() => void refresh(Math.max(0, offset - 50))} className="rounded-bouff-md border border-bouff-line px-3 py-3 disabled:opacity-40">Précédent</button>
                      <span>Page {Math.floor(offset / 50) + 1}</span>
                      <button disabled={loading || busy || offset + orders.length >= summary.orders_count + summary.cancelled_count + summary.pending_count} onClick={() => void refresh(offset + orders.length)} className="rounded-bouff-md border border-bouff-line px-3 py-3 disabled:opacity-40">Suivant</button>
                    </div>
                  </section>
                  <label className="mt-5 block font-semibold">
                    Espèces comptées (F)
                    <input aria-label="Espèces comptées" value={cash} onChange={(e) => setCash(e.target.value.replace(/\D/g, ""))} inputMode="numeric" className={`mt-1 ${field}`} />
                  </label>
                  <label className="mt-3 block font-semibold">
                    MoMo reçu (F)
                    <input aria-label="MoMo reçu" value={momo} onChange={(e) => setMomo(e.target.value.replace(/\D/g, ""))} inputMode="numeric" placeholder="0" className={`mt-1 ${field}`} />
                  </label>
                  {gap !== null && (
                    <p className={`mt-4 text-center font-bouff-display text-3xl ${gap === 0 ? "text-bouff-success" : "text-bouff-danger"}`}>{gapText(gap)}</p>
                  )}
                  <input
                    aria-label="Remarque"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    maxLength={200}
                    placeholder="Remarque (facultatif)"
                    className="mt-3 w-full rounded-bouff-md border border-bouff-line bg-bouff-background px-3 py-2 text-bouff-text"
                  />
                </>
              )}
              {error && <p role="alert" className="mt-3 text-bouff-danger">{error}</p>}
              <button
                onClick={() => void submit()}
                disabled={busy || loading || !summary || cash === "" || summary.orders_count + summary.cancelled_count === 0}
                className="mt-5 w-full rounded-bouff-md bg-bouff-primary py-4 text-lg font-bold text-bouff-on-primary disabled:opacity-40"
              >
                {busy ? "Envoi…" : "Clôturer"}
              </button>
            </>
          )}
        </div>
      )}
    </div>
  );
}
