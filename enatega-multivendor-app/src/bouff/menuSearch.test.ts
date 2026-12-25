import { expect, test } from 'vitest';
import { deliveryArea, searchMenu } from './menuSearch';
const items = [
  { id: 'ham', title: 'Panini au jambon', categoryName: 'Paninis' },
  { id: 'beef', title: 'Kebab bœuf', categoryName: 'Kebabs' },
  { id: 'chicken', title: 'Spicy Chicken Burger', description: 'Poulet épicé' },
  { id: 'pizza', title: 'Pizza', categoryName: 'Pizzas' }
];
test('résultats dès la première lettre et retour du menu quand on efface', () => {
  expect(searchMenu(items, 'p').map(i => i.id)).toContain('pizza');
  expect(searchMenu(items, '')).toEqual(items);
});
test('tolère une lettre manquante et une inversion', () => {
  expect(searchMenu(items, 'panni')[0]?.id).toBe('ham');
  expect(searchMenu(items, 'pizaz')[0]?.id).toBe('pizza');
});
test('ignore accents et ligatures et trouve les ingrédients', () => {
  expect(searchMenu(items, 'kebab boeuf')[0]?.id).toBe('beef');
  expect(searchMenu(items, 'poulet epice')[0]?.id).toBe('chicken');
});
test('exige tous les mots et ne propose pas de faux résultat', () => {
  expect(searchMenu(items, 'panini jambon')[0]?.id).toBe('ham');
  expect(searchMenu(items, 'panini pizza')).toEqual([]);
  expect(searchMenu(items, 'ordinateur')).toEqual([]);
});
test('quartier réel ou invitation à choisir, jamais un quartier inventé', () => {
  expect(deliveryArea({ district: 'Tranza', deliveryAddress: 'Adresse complète' })).toBe('Tranza');
  expect(deliveryArea({ deliveryAddress: 'Tranza, Parakou' })).toBe('Tranza');
  expect(deliveryArea({ deliveryAddress: 'Current Location' })).toBe('Choisir mon quartier');
  expect(deliveryArea(null)).toBe('Choisir mon quartier');
  expect(deliveryArea({ deliveryAddress: 'Current Location', city: 'Parakou' })).toBe('Parakou');
  expect(deliveryArea({ deliveryAddress: 'Current Location', district: 'Banikanni', city: 'Parakou' })).toBe('Banikanni');
});