import { expect, test, vi } from 'vitest';
import { ApolloLink } from '@apollo/client';
import { parse } from 'graphql';
const { item } = vi.hoisted(() => ({ item: { id: 'ham', title: 'Panini au jambon', categoryId: 'panini', description: 'Panini au jambon.', image: null, isOutOfStock: false, isFeatured: false, offerLabel: 'Offre limitée', variations: [{ id: 'ham-solo', title: 'Seul', kind: 'solo', price: 2000, regularPrice: 2000, isDefault: true, isOutOfStock: false }], optionGroups: [] } }));
vi.mock('./catalog', () => ({ loadMenu: async () => ({ items: [item], categories: [{ id: 'panini', name: 'Paninis', items: [item] }] }), findItem: () => item }));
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

// Execute the same registered document used by both category entry points.
import { GET_ALL_CATEGORIES_WITH_SUBCATEGORIES_DATA } from '../singlevendor/apollo/queries';
test('le détail des catégories reçoit les articles du catalogue, pas une réponse vide', async () => {
  const result: any = await new Promise((resolve, reject) => {
    ApolloLink.execute(createBouffLink(), { query: GET_ALL_CATEGORIES_WITH_SUBCATEGORIES_DATA }).subscribe({ next: resolve, error: reject });
  });
  const categories = result.data.getAllCategoriesWithSubCategoriesDataSeeAllSingleVendor;
  expect(categories).toHaveLength(1);
  expect(categories[0].categoryId).toBe('panini');
  expect(categories[0].items.map((product: any) => product.id)).toEqual(['ham']);
  expect(categories[0].items[0].variations[0].price).toBe(2000);
});
