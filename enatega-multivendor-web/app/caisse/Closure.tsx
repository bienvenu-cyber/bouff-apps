"use client";

import { useEffect, useState } from "react";
import {
  checkCounterSession,
  clearCounterSession,
  counterTillClose,
  counterTillSummary,
  isSessionError,
  readCounterSession,
  type TillClosure,
  type TillSummary,
} from "@/lib/bouff-data/counter";
import { closureGap } from "@/lib/bouff-data/till";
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
    counterTillSummary(session.token).then(setSummary).catch(fail);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session]);

  const submit = async () => {
    if (!session || busy) return;
    setBusy(true);
    setError("");
    try {
      setResult(await counterTillClose(session.token, Number(cash), Number(momo || 0), note.trim()));
    } catch (e) {
      fail(e);
    } finally {
      setBusy(false);
    }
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
        <div className="mx-auto w-full max-w-lg px-5 pb-10">
          {result ? (
            <>
              <p className="mb-4 text-center text-2xl font-semibold">Caisse clôturée · {result.cashier_name}</p>
              <Row label="Ventes" value={String(result.orders_count)} />
              <Row label="Total des ventes" value={fcfa(result.sales_fcfa)} />
              <Row label="Espèces comptées" value={fcfa(result.cash_counted_fcfa)} />
              <Row label="MoMo reçu" value={fcfa(result.momo_fcfa)} />
              <p className={`my-5 text-center font-bouff-display text-4xl ${result.gap_fcfa === 0 ? "text-bouff-success" : "text-bouff-danger"}`}>
                {gapText(result.gap_fcfa)}
              </p>
              <button onClick={onClose} className="w-full rounded-bouff-md bg-bouff-primary py-4 text-xl font-bold text-bouff-on-primary">
                Terminer
              </button>
            </>
          ) : (
            <>
              <p className="mb-1 text-2xl font-semibold">Clôturer la caisse · {session.name}</p>
              {!summary && !error && <p className="text-bouff-text-muted">Chargement…</p>}
              {summary && (
                <>
                  <p className="mb-4 text-sm text-bouff-text-muted">
                    Depuis{" "}
                    {new Date(summary.period_start).toLocaleString("fr-FR", { timeZone: "Africa/Porto-Novo", weekday: "long", hour: "2-digit", minute: "2-digit" })}
                  </p>
                  <Row label="Ventes" value={String(summary.orders_count)} />
                  <Row label="Annulées" value={String(summary.cancelled_count)} />
                  <Row label="Total des ventes" value={fcfa(summary.sales_fcfa)} />
                  {summary.pending_count > 0 && (
                    <p className="mt-3 rounded-bouff-md border border-bouff-danger p-3 text-bouff-danger">
                      {summary.pending_count} commande{summary.pending_count > 1 ? "s" : ""} pas encore acceptée{summary.pending_count > 1 ? "s" : ""} : elle{summary.pending_count > 1 ? "s ne sont" : " n’est"} pas comptée{summary.pending_count > 1 ? "s" : ""}.
                    </p>
                  )}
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
                disabled={busy || !summary || cash === ""}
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
