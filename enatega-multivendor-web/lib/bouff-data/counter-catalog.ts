import type { BouffItem } from './catalog';

// Each till section offers only the formulas it represents.
export function counterVariants(item: BouffItem, section?: string) {
  return item.variations.filter(v => !v.isOutOfStock &&
    (section === 'combo' ? v.kind === 'combo' : v.kind !== 'combo'));
}