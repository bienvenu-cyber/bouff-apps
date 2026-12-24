'use client';
// BOUFF — Dépense (hors produits du stock, qui passent par « Achat »), pour aujourd'hui ou un jour passé.
import { useState } from 'react';
import { bouffDb } from '@/lib/bouff-data/supabase';
import { entryDayError, EXPENSE_TYPES, parseAmount } from '@/lib/bouff-data/stock-rules';
import { Btn, Card, Choice, Ctx, DayField, errText, F, Field, frDay, inputCls } from './shared';

const PAID = ['Payé avec la caisse', 'Payé par la direction'] as const;

export default function Expense({ ctx, done }: { ctx: Ctx; done: () => void }) {
  const [cat, setCat] = useState<(typeof EXPENSE_TYPES)[number] | ''>('');
  const [amount, setAmount] = useState('');
  const [paid, setPaid] = useState<(typeof PAID)[number] | ''>('');
  const [desc, setDesc] = useState('');
  const [busy, setBusy] = useState(false);
  const [day, setDay] = useState(ctx.today);

  async function save() {
    const dayErr = entryDayError(day, ctx.today);
    if (dayErr) return ctx.notify(dayErr, false);
    if (!cat) return ctx.notify('Choisis le type de dépense.', false);
    const a = parseAmount(amount);
    if (!a) return ctx.notify('Indique le montant en francs (chiffres seulement).', false);
    if (!paid) return ctx.notify('Indique qui a payé.', false);
    if (cat === 'Autre' && !desc.trim()) return ctx.notify('Précise la dépense dans la description.', false);
    setBusy(true);
    const { error } = await bouffDb().rpc('expense_save', {
      p_restaurant_id: ctx.restaurantId, p_category: cat, p_amount: a,
      p_paid_from: paid === PAID[0] ? 'caisse' : 'direction', p_description: desc.trim() || null, p_day: day,
    });
    setBusy(false);
    if (error) return ctx.notify(errText(error), false);
    ctx.notify(`Dépense enregistrée : ${cat} · ${F(a)} · ${frDay(day)}.`);
    setCat(''); setAmount(''); setPaid(''); setDesc('');
    await ctx.reload();
    done();
  }

  return (
    <Card title="Nouvelle dépense">
      <p className="text-xs opacity-70">Tout ce qui sort comme argent, sauf les produits du stock (viande, pain, boissons…) : pour eux, utilise « Achat », la dépense se crée toute seule. Garde le reçu papier.</p>
      <DayField value={day} today={ctx.today} onChange={setDay} />
      <Field label="Type"><Choice options={EXPENSE_TYPES} value={cat} onChange={setCat} /></Field>
      <Field label="Montant (F)"><input inputMode="numeric" value={amount} onChange={(e) => setAmount(e.target.value)} className={inputCls} placeholder="ex. 7500" /></Field>
      <Field label="Paiement"><Choice options={PAID} value={paid} onChange={setPaid} /></Field>
      <Field label="Description (facultatif)"><input value={desc} onChange={(e) => setDesc(e.target.value)} className={inputCls} placeholder="ex. Recharge gaz 12 kg" /></Field>
      <div className="flex justify-end"><Btn primary disabled={busy} onClick={save}>{busy ? 'Enregistrement…' : 'Enregistrer la dépense'}</Btn></div>
    </Card>
  );
}
