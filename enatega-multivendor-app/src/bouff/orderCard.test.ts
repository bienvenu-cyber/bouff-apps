import { expect, test } from 'vitest';
import { orderCardState, orderStepTimes, orderStepIndex, receiptActions } from './orderCard';

const now = Date.parse('2026-12-27T12:00:00Z');

test('à emporter prête : étape « prête à retirer », jamais une étape de livraison', () => {
  const s = orderCardState({ status: 'ASSIGNED', isPickup: true, now });
  expect(s.key).toBe('ready_pickup');
  expect([s.step, s.total]).toEqual([3, 3]);
  expect(orderStepIndex('ASSIGNED', true)).toBe(2);
});

test('en préparation : le temps restant diminue avec l’heure, puis passe en retard', () => {
  const eta = { readyAt: '2026-12-27T12:10:00Z' };
  expect(orderCardState({ status: 'ACCEPTED', eta, now }).minutesLeft).toBe(10);
  expect(orderCardState({ status: 'ACCEPTED', eta, now: now + 4 * 60000 }).minutesLeft).toBe(6);
  expect(orderCardState({ status: 'ACCEPTED', eta, now: now + 11 * 60000 }).key).toBe('preparing_late');
});

test('livraison : prête puis en route avec la fenêtre d’arrivée', () => {
  expect(orderCardState({ status: 'ASSIGNED', now }).key).toBe('ready_delivery');
  const s = orderCardState({
    status: 'ON_ROUTE',
    eta: { windowStartAt: '2026-12-27T12:10:00Z', windowEndAt: '2026-12-27T12:25:00Z' },
    now,
  });
  expect(s.key).toBe('on_the_way');
  expect([s.step, s.total]).toEqual([4, 4]);
  expect(s.to! - s.from!).toBe(15 * 60000);
});

test('annulée ou paiement en attente : aucune étape remplie', () => {
  expect(orderCardState({ status: 'CANCELLEDBYREST', now }).step).toBe(0);
  expect(orderCardState({ status: 'AWAITING_PAYMENT', now }).key).toBe('awaiting_payment');
  expect(orderStepIndex('AWAITING_PAYMENT', false)).toBe(-1);
});

test('fin automatique : ne jamais présenter la remise comme confirmée', () => {
  expect(orderCardState({ status: 'DELIVERED', isPickup: true, autoClosedAt: '2026-12-27T12:00:00Z', now }).key).toBe('done_estimated');
  expect(orderCardState({ status: 'DELIVERED', isPickup: true, now }).key).toBe('done_pickup');
  expect(orderCardState({ status: 'DELIVERED', autoClosedAt: '2026-12-27T12:00:00Z', now }).key).toBe('done_estimated');
});

test('donne l’heure réelle des étapes franchies, jamais des étapes à venir', () => {
  const order = { orderStatus: 'ASSIGNED', createdAt: '2026-12-27T12:00:00Z', acceptedAt: '2026-12-27T12:02:00Z', preparationTime: '2026-12-27T12:20:00Z', deliveredAt: '2026-12-27T13:00:00Z' };
  const times = orderStepTimes(order, true);
  expect(Object.keys(times)).toEqual(['PENDING', 'ACCEPTED', 'ASSIGNED']);
  expect(times.ASSIGNED).toBe(new Date('2026-12-27T12:20:00Z').getTime());
  expect(orderStepTimes({ orderStatus: 'CANCELLED', createdAt: '2026-12-27T12:00:00Z' }, false)).toEqual({});
  expect(orderStepTimes({ orderStatus: 'ON_ROUTE', createdAt: '2026-12-27T12:00:00Z', pickedAt: 'pas une date' }, false)).toEqual({ PENDING: new Date('2026-12-27T12:00:00Z').getTime() });
});

test('réception : le client confirme dès « prête », et la fin automatique confirmée devient une vraie livraison', () => {
  expect(receiptActions({ status: 'ACCEPTED' })).toEqual({ canConfirm: false, canReport: false, reported: false });
  expect(receiptActions({ status: 'ASSIGNED' })).toEqual({ canConfirm: true, canReport: false, reported: false });
  expect(receiptActions({ status: 'ON_ROUTE' })).toEqual({ canConfirm: true, canReport: true, reported: false });
  const closed = { status: 'DELIVERED', autoClosedAt: '2026-12-27T12:00:00Z' };
  expect(receiptActions(closed)).toEqual({ canConfirm: true, canReport: true, reported: false });
  expect(receiptActions({ ...closed, deliveredAt: '2026-12-27T12:05:00Z' })).toEqual({ canConfirm: false, canReport: false, reported: false });
  expect(orderCardState({ ...closed, deliveredAt: '2026-12-27T12:05:00Z', now }).key).toBe('done_delivery');
});

test('« pas reçue » : une seule fois, jamais pour une commande à emporter', () => {
  const closed = { status: 'DELIVERED', autoClosedAt: '2026-12-27T12:00:00Z' };
  expect(receiptActions({ ...closed, issueAt: '2026-12-27T12:10:00Z' })).toEqual({ canConfirm: true, canReport: false, reported: true });
  expect(receiptActions({ ...closed, isPickup: true }).canReport).toBe(false);
  expect(receiptActions({ status: 'DELIVERED' })).toEqual({ canConfirm: false, canReport: false, reported: false });
});

import { orderStatusLabel } from './orderCard';

test("l'historique affiche un état lisible, jamais le code brut ni le livreur", () => {
  expect(orderStatusLabel('PENDING')).toBe('Envoyée');
  expect(orderStatusLabel('ASSIGNED')).toBe('Prête');
  expect(orderStatusLabel('ON_ROUTE')).toBe('En route');
  expect(orderStatusLabel('COMPLETED')).toBe('Terminée');
  expect(orderStatusLabel('CANCELLEDBYREST')).toBe('Annulée');
  expect(orderStatusLabel(undefined)).toBe('Envoyée');
  expect(orderStatusLabel('DELIVERED', 'en')).toBe('Completed');
});
