"use client";

import { useCallback, useEffect, useState } from "react";
import { counterLogin, listCashiers, type CounterCashier } from "@/lib/bouff-data/counter";

export function Centered({ children }: { children: React.ReactNode }) {
  return <div className="flex min-h-screen items-center justify-center p-6 text-center text-bouff-text-muted">{children}</div>;
}

/* ---------------- Connexion ---------------- */

export function Login({ onDone, title = "Service", prompt = "Qui prend les commandes ?" }: { onDone: (s: { token: string; name: string }) => void; title?: string; prompt?: string }) {
  const [cashiers, setCashiers] = useState<CounterCashier[] | null>(null);
  const [selected, setSelected] = useState<CounterCashier | null>(null);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    listCashiers().then(setCashiers).catch((e) => setError(e.message));
  }, []);

  const submit = useCallback(
    async (code: string) => {
      if (!selected) return;
      setBusy(true);
      setError(null);
      try {
        const res = await counterLogin(selected.id, code);
        if (res.ok && res.token) onDone({ token: res.token, name: res.name ?? selected.name });
        else {
          setPin("");
          setError(
            res.remaining
              ? `Code incorrect. Encore ${res.remaining} essai${res.remaining > 1 ? "s" : ""}.`
              : "Code incorrect.",
          );
        }
      } catch (e) {
        setPin("");
        setError((e as Error).message);
      } finally {
        setBusy(false);
      }
    },
    [selected, onDone],
  );

  useEffect(() => {
    if (pin.length === 6 && !busy) void submit(pin);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin]);

  const press = (d: string) => {
    if (busy) return;
    setPin((prev) => {
      if (prev.length >= 6) return prev;
      return prev + d;
    });
  };

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-8 p-6">
      <div className="text-center">
        <p className="font-bouff-display text-5xl tracking-wide text-bouff-primary">BOUFF</p>
        <p className="mt-1 text-lg text-bouff-text-muted">{title}</p>
      </div>

      {!selected ? (
        <div className="w-full max-w-2xl">
          <p className="mb-4 text-center text-xl">{prompt}</p>
          {cashiers === null && !error && <p className="text-center text-bouff-text-muted">Chargement…</p>}
          {cashiers?.length === 0 && (
            <p className="text-center text-bouff-text-muted">
              Aucune hôtesse n&apos;est encore créée. Ajoute-les dans l&apos;admin, rubrique « Hôtesses ».
            </p>
          )}
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            {cashiers?.map((c) => (
              <button
                key={c.id}
                onClick={() => {
                  setSelected(c);
                  setPin("");
                  setError(null);
                }}
                className="rounded-bouff-lg border border-bouff-line bg-bouff-surface p-6 text-2xl font-semibold transition hover:border-bouff-primary active:scale-95"
              >
                {c.name}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="flex w-full max-w-sm flex-col items-center gap-6">
          <p className="text-xl">
            Bonjour <span className="font-semibold text-bouff-primary">{selected.name}</span>, entre ton code
          </p>
          <div className="flex gap-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <span
                key={i}
                aria-hidden="true"
                className={`h-5 w-5 shrink-0 rounded-full border-2 border-bouff-primary transition-colors ${i < pin.length ? "bg-bouff-primary" : "bg-transparent"}`}
              />
            ))}
          </div>
          <div className="grid w-full grid-cols-3 gap-3">
            {["1", "2", "3", "4", "5", "6", "7", "8", "9"].map((d) => (
              <Key key={d} onClick={() => press(d)}>{d}</Key>
            ))}
            <Key onClick={() => setPin((p) => p.slice(0, -1))}>⌫</Key>
            <Key onClick={() => press("0")}>0</Key>
            <Key onClick={() => { setSelected(null); setPin(""); setError(null); }}>↩</Key>
          </div>
        </div>
      )}
      {error && <p className="max-w-md text-center text-bouff-danger">{error}</p>}
    </div>
  );
}

function Key({ children, onClick }: { children: React.ReactNode; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="h-20 rounded-bouff-md bg-bouff-surface-raised text-3xl font-semibold active:scale-95 active:bg-bouff-primary active:text-bouff-on-primary"
    >
      {children}
    </button>
  );
}

