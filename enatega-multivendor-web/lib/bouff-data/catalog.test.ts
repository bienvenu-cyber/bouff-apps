import { beforeEach, describe, expect, it, vi } from 'vitest';

const { db, tables } = vi.hoisted(() => {
  const tables: Record<string, any[]> = {};
  const db = { from: (table: string) => {
    let rows = tables[table] ?? [];
    const query = {
      select: () => query,
      eq: (key: string, value: unknown) => { rows = rows.filter(row => row[key] === value); return query; },
      in: (key: string, values: unknown[]) => { rows = rows.filter(row => values.includes(row[key])); return query; },
      order: () => query,
      maybeSingle: async () => ({ data: rows[0] ?? null, error: null }),
      then: (resolve: (value: unknown) => unknown) => Promise.resolve({ data: rows, error: null }).then(resolve),
    };
    return query;
  }};
  return { db, tables };
});
vi.mock('./supabase', () => ({ bouffDb: () => db }));
import { loadMenu as webMenu } from './catalog';

beforeEach(() => {
  for (const key of Object.keys(tables)) delete tables[key];
  tables['restaurants'] = [{ id: 'restaurant', slug: 'bouff' }];
  tables['categories'] = [
    { id: 'smash', restaurant_id: 'restaurant', name: 'Smash Burger', is_active: true },
    { id: 'kfc', restaurant_id: 'restaurant', name: 'Poulet KFC', is_active: true },
    { id: 'archives', restaurant_id: 'restaurant', name: 'Archives', is_active: false },
    { id: 'escale', restaurant_id: 'restaurant', name: 'Escale BOUFF', is_active: false },
  ];
  tables['menu_items'] = [
    { id: 'classic', restaurant_id: 'restaurant', category_id: 'smash', name: 'Classique', is_available: true },
    { id: 'kfc-classic', restaurant_id: 'restaurant', category_id: 'kfc', name: 'KFC Classic', is_available: true },
    { id: 'kfc-xl', restaurant_id: 'restaurant', category_id: 'kfc', name: 'KFC XL', is_available: true },
    { id: 'bacon', restaurant_id: 'restaurant', category_id: 'archives', name: 'Bacon', is_available: false },
    { id: 'croque', restaurant_id: 'restaurant', category_id: 'escale', name: 'Croque-monsieur', is_available: false },
  ];
  tables['item_variants'] = [
    { id: 'solo', menu_item_id: 'classic', name: 'Seul', kind: 'solo', price_fcfa: 2500, is_available: true },
    { id: 'combo', menu_item_id: 'classic', name: 'Combo', kind: 'combo', price_fcfa: 3800, is_available: true },
    { id: 'kfc-solo', menu_item_id: 'kfc-classic', name: 'Avec frites', kind: 'single', price_fcfa: 3000, is_available: true },
    { id: 'kfc-old-combo', menu_item_id: 'kfc-classic', name: 'Combo', kind: 'combo', price_fcfa: 5000, is_available: false },
    { id: 'xl-solo', menu_item_id: 'kfc-xl', name: 'Avec frites', kind: 'single', price_fcfa: 5000, is_available: true },
  ];
});

for (const [name, load] of [['site et caisse', webMenu]] as const) {
  describe(name, () => {
    it('exclut les produits archivés et l’Escale inactive du catalogue global', async () => {
      const menu = await load(true);
      expect(menu.items.map(item => item.id)).toEqual(['classic', 'kfc-classic', 'kfc-xl']);
      expect(menu.categories.map(category => category.id)).toEqual(['smash', 'kfc']);
    });
    it('garde le combo Classique à 3 800 F dans la rubrique Smash', async () => {
      const menu = await load(true);
      expect(menu.categories.find(category => category.id === 'smash')?.items[0]?.variations.find(v => v.kind === 'combo')?.price).toBe(3800);
    });
    it('propose uniquement KFC Classic avec frites à 3 000 F, sans ancien combo', async () => {
      const menu = await load(true);
      expect(menu.items.find(item => item.id === 'kfc-classic')?.variations.map(v => [v.kind, v.price])).toEqual([['single', 3000]]);
    });
    it('propose uniquement KFC XL avec frites à 5 000 F', async () => {
      const menu = await load(true);
      expect(menu.items.find(item => item.id === 'kfc-xl')?.variations.map(v => [v.kind, v.price])).toEqual([['single', 5000]]);
    });
    it('garde une rupture temporaire dans sa rubrique, distincte des archives', async () => {
      const classic = tables['menu_items']?.find(item => item.id === 'classic');
      if (!classic) throw new Error('Missing fixture');
      classic.is_available = false;
      const menu = await load(true);
      expect(menu.categories.find(category => category.id === 'smash')?.items[0]?.isOutOfStock).toBe(true);
    });
  });
}
