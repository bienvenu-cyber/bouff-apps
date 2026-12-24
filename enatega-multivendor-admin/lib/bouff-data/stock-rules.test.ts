import { describe, expect, it } from 'vitest';
import { countGap, entryDayError, isLowStock, lossError, parseAmount, parseQty, periodRange, usedSinceLast } from './stock-rules';

describe('Saisie des quantités', () => {
  it('accepte la virgule française', () => {
    expect(parseQty('1,5')).toBe(1.5);
    expect(parseQty('40')).toBe(40);
  });
  it('refuse le vide, le texte et le négatif', () => {
    expect(parseQty('')).toBeNull();
    expect(parseQty('abc')).toBeNull();
    expect(parseQty('-2')).toBeNull();
  });
  it('lit les montants avec espaces', () => {
    expect(parseAmount('12 500')).toBe(12500);
    expect(parseAmount('7500F')).toBe(7500);
    expect(parseAmount('1,5')).toBeNull();
  });
});

describe('Comptage', () => {
  it('il manque 0,5 kg de viande à 4 000 F/kg : écart de -2 000 F', () => {
    expect(countGap(4.5, 4, 4000)).toEqual({ gap: -0.5, value: -2000 });
  });
  it('sans prix d’achat, l’écart en francs est 0', () => {
    expect(countGap(10, 12, null)).toEqual({ gap: 2, value: 0 });
  });
});

describe('Stock bas', () => {
  it('alerte quand le stock atteint le minimum', () => {
    expect(isLowStock({ qty: 20, min_qty: 20 })).toBe(true);
    expect(isLowStock({ qty: 21, min_qty: 20 })).toBe(false);
  });
  it('pas d’alerte sans minimum fixé', () => {
    expect(isLowStock({ qty: 0, min_qty: 0 })).toBe(false);
  });
});

describe('Pertes', () => {
  it('refuse une perte plus grande que le stock', () => {
    expect(lossError(4.5, 100, 'kg', 'Viande')).toContain('Il ne reste que 4,5 kg');
    expect(lossError(4.5, 0.5, 'kg', 'Viande')).toBeNull();
  });
});

describe('Inventaire', () => {
  it('on avait 10 kg, on compte 6 kg à 4 000 F/kg : 4 kg sortis, 16 000 F', () => {
    expect(usedSinceLast(10, 6, 4000)).toEqual({ used: 4, value: 16000 });
  });
});

describe('Périodes du suivi', () => {
  it('la semaine va du lundi au dimanche', () => {
    expect(periodRange('semaine', '2026-12-24')).toMatchObject({ from: '2026-12-21', to: '2026-12-27' });
    expect(periodRange('semaine', '2026-12-27')).toMatchObject({ from: '2026-12-21', to: '2026-12-27' });
    expect(periodRange('semaine', '2026-12-24', -1)).toMatchObject({ from: '2026-12-14', to: '2026-12-20' });
  });
  it('le mois va du 1er au dernier jour', () => {
    expect(periodRange('mois', '2026-12-24')).toMatchObject({ from: '2026-12-01', to: '2026-12-31', label: 'Décembre 2026' });
    expect(periodRange('mois', '2026-12-24', 2)).toMatchObject({ from: '2027-02-01', to: '2027-02-28' });
  });
  it('le jour : aujourd’hui ou hier', () => {
    expect(periodRange('jour', '2026-12-01', -1)).toMatchObject({ from: '2026-11-30', to: '2026-11-30' });
  });
});

describe('Date d’une saisie', () => {
  it('aujourd’hui ou un jour passé, 31 jours au plus, jamais le futur', () => {
    expect(entryDayError('2026-12-24', '2026-12-24')).toBeNull();
    expect(entryDayError('2026-11-23', '2026-12-24')).toBeNull();
    expect(entryDayError('2026-11-22', '2026-12-24')).toContain('trop ancienne');
    expect(entryDayError('2026-12-25', '2026-12-24')).toContain('futur');
  });
});
