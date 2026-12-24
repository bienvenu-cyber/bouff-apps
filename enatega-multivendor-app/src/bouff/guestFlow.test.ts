import { expect, test, vi } from 'vitest';
vi.mock('./cart', () => ({ getCartLines: () => [{}] }));
vi.mock('./supabase', () => ({ bouffDb: () => ({}), currentUserId: async () => null }));
vi.mock('./catalog', () => ({ loadMenu: async () => ({ items: [] }) }));
vi.mock('./auth', () => ({ getGuest: () => null }));
vi.mock('./storage', () => {
  const m = new Map<string, string>();
  return { bouffStorage: { getItem: (k: string) => m.get(k) ?? null, setItem: (k: string, v: string) => void m.set(k, v), removeItem: (k: string) => void m.delete(k) } };
});
import { checkoutPending, requestCheckoutAfterLogin, routesAfterLogin } from './afterLogin';
import { favoriteIds, toggleFavorite } from './engagement';
import { canPickOption } from '../singlevendor/screens/ProductDetails/optionRules';

const home = { name: 'SVRoot' };

test('la connexion ne mène à la commande que si le client l’a demandée', () => {
  expect(routesAfterLogin(home)).toEqual([home]);
  requestCheckoutAfterLogin();
  expect(routesAfterLogin(home)).toEqual([home, { name: 'SingleVendorCheckout' }]);
  expect(routesAfterLogin(home)).toEqual([home]);
});

test('demande de commande : oubliée après 30 min ou si le panier est vide', () => {
  requestCheckoutAfterLogin();
  expect(checkoutPending(Date.now() + 31 * 60 * 1000, 2)).toBe(false);
  expect(checkoutPending(Date.now(), 0)).toBe(false);
  expect(checkoutPending(Date.now(), 2)).toBe(true);
});

test('favoris sans compte : gardés sur le téléphone', async () => {
  expect((await toggleFavorite('a')).isFavorite).toBe(true);
  expect([...(await favoriteIds())]).toEqual(['a']);
  expect((await toggleFavorite('a')).isFavorite).toBe(false);
  expect((await favoriteIds()).size).toBe(0);
});

test('sauces : 2 maximum', () => {
  const sauces = ['bouff', 'ketchup', 'piment', 'mayo'];
  expect(canPickOption(['bouff'], sauces, 2)).toBe(true);
  expect(canPickOption(['bouff', 'mayo', 'coca'], sauces, 2)).toBe(false);
  expect(canPickOption(['coca'], sauces, 2)).toBe(true);
});

test('e-mail : mêmes adresses acceptées à la connexion, à l’inscription et au mot de passe oublié', async () => {
  const { validEmail } = await import('../utils/regex');
  for (const ok of ['a@b.co', ' Prenom.Nom+bouff@exemple.africa ', 'x_y-z@mail.silkorp.com']) expect(validEmail(ok)).toBe(true);
  for (const bad of ['', 'a@b', 'a b@c.com', 'a@@b.com', 'a@b..com', '@b.com']) expect(validEmail(bad)).toBe(false);
});

test('demande de commande : gardée sur le téléphone, pas seulement en mémoire', async () => {
  const { bouffStorage } = await import('./storage');
  requestCheckoutAfterLogin();
  expect(Number(bouffStorage.getItem('bouff/checkout-after-login'))).toBeGreaterThan(0);
  expect(routesAfterLogin(home)).toHaveLength(2);
  expect(bouffStorage.getItem('bouff/checkout-after-login')).toBeNull();
});
