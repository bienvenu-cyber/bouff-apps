"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  checkCounterSession,
  clearCounterSession,
  counterLogout,
  counterOrderReceipt,
  counterOrderReceipts,
  counterSettleOrders,
  counterUnpaidOrders,
  isSessionError,
  readCounterSession,
  type CounterUnpaidOrder,
} from "@/lib/bouff-data/counter";
import type { Receipt } from "@/lib/bouff-data/receipt";
import { cashSuggestions, changeDue } from "@/lib/bouff-data/till";
import { Login } from "../service/Login";

const fcfa = (n: number) => `${n.toLocaleString("fr-FR").replace(/\u202f|\u00a0/g, " ")} F`;
const STATUS: Record<string, string> = { received: "En attente", in_kitchen: "En préparation", ready: "Prête", delivered: "Servie" };
type Bill = { ids: string[]; total: number; label: string };

// Encaissement après le repas : réservé à une personne identifiée par son code.
export default function Payments({ onPrint }: { onPrint: (receipts: Receipt[], copies?: string[]) => void }) {
  const [session, setSession] = useState<{ token: string; name: string } | null>(null);
  const [checked, setChecked] = useState(false);
  const [rows, setRows] = useState<CounterUnpaidOrder[] | null>(null);
  const [error, setError] = useState("");
  const [bill, setBill] = useState<Bill | null>(null);
  const [method, setMethod] = useState<"cash" | "mobile_money">("cash");
  const [received, setReceived] = useState("");
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<(Bill & { change: number | null }) | null>(null);
  const inflight = useRef(false);

  useEffect(() => {
    const s = readCounterSession();
    if (!s) return setChecked(true);
    checkCounterSession(s.token)
      .then((r) => setSession({ token: s.token, name: r.name }))
      .catch(() => clearCounterSession())
      .finally(() => setChecked(true));
  }, []);

  const expire = useCallback(() => {
    clearCounterSession();
    setSession(null);
    setBill(null);
  }, []);

  const load = useCallback(async () => {
    if (!session || inflight.current) return;
    inflight.current = true;
    try {
      setRows(await counterUnpaidOrders(session.token));
      setError("");
    } catch (e) {
      if (isSessionError(e)) expire();
      else setError("Liste non actualisée. Vérifiez la connexion.");
    } finally {
      inflight.current = false;
    }
  }, [session, expire]);

  useEffect(() => {
    if (!session) return;
    void load();
    const timer = setInterval(() => !document.hidden && void load(), 10000);
    return () => clearInterval(timer);
  }, [session, load]);

  const printBill = async (ids: string[]) => {
    if (!session) return;
    try {
      if (ids.length === 1) onPrint([await counterOrderReceipt(session.token, ids[0])], ["Client"]);
      else onPrint(await counterOrderReceipts(session.token, ids));
    } catch (e) {
      if (isSessionError(e)) expire();
      else setError(`Facture non imprimée : ${(e as Error).message}`);
    }
  };

  const settle = async () => {
    if (!session || !bill || busy) return;
    setBusy(true);
    setError("");
    try {
      const res = await counterSettleOrders(session.token, bill.ids, method, method === "cash" && received !== "" ? Number(received) : null);
      setDone({ ...bill, total: res.total_fcfa, change: res.change_fcfa });
      setBill(null);
      await printBill(bill.ids);
      await load();
    } catch (e) {
      if (isSessionError(e)) expire();
      else setError((e as Error).message);
      await load();
    } finally {
      setBusy(false);
    }
  };

  if (!checked) return <p className="p-10 text-center text-bouff-text-muted">Chargement…</p>;
  if (!session) return <Login onDone={setSession} title="Encaissement" prompt="Qui encaisse ?" />;

  const open = (b: Bill) => {
    setMethod("cash");
    setReceived("");
    setError("");
    setBill(b);
  };
  const tables = new Map<string, CounterUnpaidOrder[]>();
  for (const r of rows ?? []) if (r.table_label) tables.set(r.table_label, [...(tables.get(r.table_label) ?? []), r]);
  const short = method === "cash" && received !== "" && !!bill && Number(received) < bill.total;
  const change = bill && method === "cash" && received !== "" ? changeDue(bill.total, Number(received)) : null;

  return (
    <section className="p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <p className="text-bouff-text-muted">
          {rows ? `${rows.length} commande${rows.length > 1 ? "s" : ""} à encaisser · ${fcfa(rows.reduce((n, r) => n + r.total_fcfa, 0))}` : "Chargement…"}
        </p>
        <p>
          Encaissement : <span className="font-semibold text-bouff-primary">{session.name}</span>{" "}
          <button
            onClick={async () => {
              await counterLogout(session.token).catch(() => clearCounterSession());
              setSession(null);
            }}
            className="ml-2 rounded-bouff-md border border-bouff-line px-3 py-2"
          >
            Changer
          </button>
        </p>
      </div>
      {error && !bill && <p role="alert" className="mb-4 border border-bouff-danger p-4 text-bouff-danger">{error}</p>}
      {[...tables.entries()].filter(([, list]) => list.length > 1).map(([table, list]) => (
        <button
          key={table}
          onClick={() => open({ ids: list.map((r) => r.id), total: list.reduce((n, r) => n + r.total_fcfa, 0), label: `Table ${table}` })}
          className="mb-3 mr-3 rounded-bouff-md border-2 border-bouff-primary px-4 py-3 font-semibold text-bouff-primary"
        >
          Encaisser la table {table} · {list.length} commandes · {fcfa(list.reduce((n, r) => n + r.total_fcfa, 0))}
        </button>
      ))}
      {rows?.length === 0 && <p className="py-12 text-bouff-text-muted">Aucune commande à encaisser.</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {rows?.map((r) => (
          <article key={r.id} className="flex min-w-0 flex-col rounded-bouff-md border border-bouff-line bg-bouff-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-2xl font-bold text-bouff-primary">{r.order_number}</h2>
              <time className="text-bouff-text-muted">
                {new Date(r.created_at).toLocaleTimeString("fr-FR", { timeZone: "Africa/Porto-Novo", hour: "2-digit", minute: "2-digit" })}
              </time>
            </div>
            <p className="my-3 text-sm">
              {r.dine_in ? "Sur place" : "À emporter"}
              {r.table_label ? ` · Table ${r.table_label}` : ""} · {STATUS[r.status] ?? r.status}
            </p>
            <ul className="flex-1 space-y-1 border-t border-bouff-line py-3">
              {r.lines.map((l, i) => (
                <li key={i} className="break-words">
                  {l.quantity} × {l.name}
                  {l.variant ? ` (${l.variant})` : ""}
                </li>
              ))}
            </ul>
            <p className="mb-3 text-right font-bouff-display text-3xl">{fcfa(r.total_fcfa)}</p>
            <button
              onClick={() => open({ ids: [r.id], total: r.total_fcfa, label: r.order_number })}
              className="w-full rounded-bouff-md bg-bouff-primary p-4 font-semibold text-bouff-on-primary"
            >
              Encaisser {r.order_number}
            </button>
          </article>
        ))}
      </div>

      {bill && (
        <div role="dialog" aria-label="Encaisser" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-bouff-md border border-bouff-line bg-bouff-surface p-6">
            <p className="text-center text-xl">Encaisser · {bill.label}</p>
            <p className="my-4 text-center font-bouff-display text-6xl text-bouff-primary">{fcfa(bill.total)}</p>
            <div className="mb-4 grid grid-cols-2 gap-2">
              {(["cash", "mobile_money"] as const).map((m) => (
                <button
                  key={m}
                  onClick={() => setMethod(m)}
                  className={`rounded-bouff-md py-3 text-lg font-semibold ${method === m ? "bg-bouff-primary text-bouff-on-primary" : "bg-bouff-surface-raised"}`}
                >
                  {m === "cash" ? "Espèces" : "MoMo"}
                </button>
              ))}
            </div>
            {method === "mobile_money" && <p className="mb-4 text-center text-bouff-text-muted">Vérifie que le MoMo est bien reçu.</p>}
            {method === "cash" && (
              <div className="mb-5">
                <p className="mb-2 font-semibold">Montant reçu du client</p>
                <div className="mb-2 grid grid-cols-3 gap-2">
                  {cashSuggestions(bill.total).map((v) => (
                    <button
                      key={v}
                      onClick={() => setReceived(String(v))}
                      className={`rounded-bouff-md py-3 font-semibold ${received === String(v) ? "bg-bouff-primary text-bouff-on-primary" : "bg-bouff-surface-raised"}`}
                    >
                      {v === bill.total ? "Compte juste" : fcfa(v)}
                    </button>
                  ))}
                </div>
                <input
                  aria-label="Montant reçu"
                  value={received}
                  onChange={(e) => setReceived(e.target.value.replace(/\D/g, ""))}
                  inputMode="numeric"
                  placeholder="Autre montant (F)"
                  className="w-full rounded-bouff-md border border-bouff-line bg-bouff-background px-3 py-3 text-xl text-bouff-text"
                />
                {short && <p className="mt-2 text-bouff-danger">Il manque {fcfa(bill.total - Number(received))}</p>}
                {change !== null && (
                  <p className="mt-3 text-center text-2xl">
                    Monnaie à rendre : <span className="font-bouff-display text-4xl text-bouff-primary">{fcfa(change)}</span>
                  </p>
                )}
              </div>
            )}
            {error && <p role="alert" className="mb-3 text-bouff-danger">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <button onClick={() => setBill(null)} disabled={busy} className="rounded-bouff-md bg-bouff-surface-raised py-4 text-lg">
                Retour
              </button>
              <button
                onClick={() => void settle()}
                disabled={busy || short}
                className="rounded-bouff-md bg-bouff-primary py-4 text-lg font-bold text-bouff-on-primary disabled:opacity-50"
              >
                {busy ? "Envoi…" : method === "cash" ? "Argent reçu" : "MoMo reçu"}
              </button>
            </div>
          </div>
        </div>
      )}

      {done && (
        <div role="dialog" aria-label="Encaissé" className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4">
          <div className="w-full max-w-lg rounded-bouff-md border border-bouff-line bg-bouff-surface p-6">
            <p className="text-center text-xl text-bouff-text-muted">Encaissé · {done.label}</p>
            <p className="my-4 text-center font-bouff-display text-6xl text-bouff-success">{fcfa(done.total)}</p>
            {done.change !== null && done.change > 0 && (
              <p className="mb-4 text-center text-2xl">
                Rends <span className="font-bouff-display text-3xl text-bouff-primary">{fcfa(done.change)}</span>
              </p>
            )}
            <button onClick={() => void printBill(done.ids)} className="w-full rounded-bouff-md border border-bouff-line py-4 text-lg font-semibold">
              Réimprimer la facture client
            </button>
            <button onClick={() => setDone(null)} className="mt-4 w-full rounded-bouff-md bg-bouff-primary py-4 text-xl font-bold text-bouff-on-primary">
              Terminé
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
