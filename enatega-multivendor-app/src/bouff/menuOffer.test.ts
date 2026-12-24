import { expect, test, vi } from 'vitest';
import { ApolloLink } from '@apollo/client';
import { parse } from 'graphql';
const { item } = vi.hoisted(() => ({ item: { id: 'ham', title: 'Panini au jambon', categoryId: 'panini', description: 'Panini au jambon.', image: null, isOutOfStock: false, isFeatured: false, offerLabel: 'Offre limitée', variations: [{ id: 'ham-solo', title: 'Seul', kind: 'solo', price: 2000, regularPrice: 2000, isDefault: true, isOutOfStock: false }], optionGroups: [] } }));
vi.mock('./catalog', () => ({ loadMenu: async () => ({ items: [item], categories: [] }), findItem: () => item }));
vi.mock('./supabase', () => ({ bouffDb: () => ({}), currentUserId: async () => null }));
vi.mock('./storage', () => ({ bouffStorage: {} }));
vi.mock('./notifications', () => ({ subscribeGuestOrders: vi.fn() }));
vi.mock('../utils/session', () => ({ subscribeToSessionInvalidation: vi.fn() }));
vi.mock('./cart', () => ({}));
vi.mock('./auth', () => ({}));
vi.mock('./orders', () => ({}));
vi.mock('./engagement', () => ({ favoriteIds: async () => new Set() }));
vi.mock('react-native', () => ({ Platform: { OS: 'web' } }));
import { createBouffLink } from './link';

test('le panini jambon transmet son badge et le prix de 2 000 F sans fausse remise', async () => {
  const result: any = await new Promise((resolve, reject) => {
    ApolloLink.execute(createBouffLink(), { query: parse('query GetFoodDetails($foodId: ID!) { getFoodDetails(foodId: $foodId) { id title offerLabel variations { price discounted deal { id } } } }'), variables: { foodId: 'ham' } }).subscribe({ next: resolve, error: reject });
  });
  expect(result.data.getFoodDetails.offerLabel).toBe('Offre limitée');
  expect(result.data.getFoodDetails.variations[0].price).toBe(2000);
  expect(result.data.getFoodDetails.variations[0].discounted).toBeNull();
  expect(result.data.getFoodDetails.variations[0].deal).toBeNull();
});
