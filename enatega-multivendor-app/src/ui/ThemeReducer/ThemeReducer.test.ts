import { expect, test, vi } from 'vitest';

const setItem = vi.fn();
vi.mock('@react-native-async-storage/async-storage', () => ({ default: { setItem } }));

test("le thème du téléphone n'est pas enregistré, le choix fait dans l'app l'est", async () => {
  const { default: ThemeReducer } = await import('./ThemeReducer');
  expect(ThemeReducer('Dark', { type: 'Pink', persist: false })).toBe('Pink');
  expect(setItem).not.toHaveBeenCalled();
  expect(ThemeReducer('Pink', { type: 'Dark' })).toBe('Dark');
  expect(setItem).toHaveBeenCalledWith('theme', 'Dark');
});
