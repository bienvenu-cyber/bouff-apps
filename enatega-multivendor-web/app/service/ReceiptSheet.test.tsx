import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, render } from '@testing-library/react';
import ReceiptSheet from './ReceiptSheet';
import type { Receipt } from '@/lib/bouff-data/receipt';

const receipt: Receipt = {
  order_number: 'TEST-PRINT', status: 'in_kitchen', created_at: '2026-12-17T12:00:00Z',
  paid_at: null, dine_in: true, payment_method: 'cash', customer_name: null,
  items_total_fcfa: 2500, discount_fcfa: 0, total_fcfa: 2500, cashier_name: null,
  restaurant: { name: 'BOUFF', address: null, phone: null, city: null },
  items: [{ name: 'Smash Classique', variant: null, quantity: 1, unit_price_fcfa: 2500, line_total_fcfa: 2500, options: [] }],
};
afterEach(() => { cleanup(); document.getElementById('bouff-receipt-root')?.remove(); vi.restoreAllMocks(); vi.unstubAllGlobals(); });
describe('Impression prête', () => {
  it('attend les trois tickets montés avant de lancer une seule impression', async () => {
    const frames: FrameRequestCallback[] = [];
    vi.stubGlobal('requestAnimationFrame', (fn: FrameRequestCallback) => { frames.push(fn); return frames.length; });
    vi.stubGlobal('cancelAnimationFrame', vi.fn());
    const print = vi.spyOn(window, 'print').mockImplementation(() => {
      const root = document.getElementById('bouff-receipt-root');
      expect(root?.parentElement).toBe(document.body);
      expect(root?.querySelectorAll('.bouff-receipt')).toHaveLength(3);
      expect(root?.textContent?.match(/TEST-PRINT/g)).toHaveLength(3);
    });
    render(<ReceiptSheet receipts={[receipt]} extras={{}} copies={['Cuisine', 'Client', 'Caisse']} />);
    await act(async () => { await Promise.resolve(); });
    expect(print).not.toHaveBeenCalled();
    act(() => { frames.shift()?.(0); });
    expect(print).not.toHaveBeenCalled();
    act(() => { frames.shift()?.(0); });
    expect(print).toHaveBeenCalledTimes(1);
  });
  it('ne lance jamais une impression avec une liste vide', async () => {
    const print = vi.spyOn(window, 'print').mockImplementation(() => {});
    render(<ReceiptSheet receipts={[]} extras={{}} />);
    await act(async () => { await Promise.resolve(); });
    expect(print).not.toHaveBeenCalled();
  });
});describe('Numéro du client', () => {
  it("imprime le numéro du client sur chaque ticket quand il est connu", async () => {
    vi.stubGlobal('requestAnimationFrame', () => 1); vi.stubGlobal('cancelAnimationFrame', vi.fn());
    render(<ReceiptSheet receipts={[{ ...receipt, customer_phone: '0197687619' }]} extras={{}} copies={['Cuisine', 'Client', 'Caisse']} />);
    await act(async () => { await Promise.resolve(); });
    expect(document.getElementById('bouff-receipt-root')?.textContent?.match(/Tél\. client0197687619/g)).toHaveLength(3);
  });
  it("n'affiche aucune ligne de numéro quand il est absent", async () => {
    vi.stubGlobal('requestAnimationFrame', () => 1); vi.stubGlobal('cancelAnimationFrame', vi.fn());
    render(<ReceiptSheet receipts={[receipt]} extras={{}} />);
    await act(async () => { await Promise.resolve(); });
    expect(document.getElementById('bouff-receipt-root')?.textContent).not.toContain('Tél. client');
  });
});
