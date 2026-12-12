import { describe, expect, it } from 'vitest';
import { counterVariants } from './counter-catalog';
import type { BouffItem } from './catalog';
const item: BouffItem = { id:'classic', categoryId:'smash', title:'Classique', description:null, image:null, isOutOfStock:false, isFeatured:false, availableWeekday:null, optionGroups:[], variations:[
  { id:'solo',title:'Seul',kind:'solo',price:2500,isDefault:true,isOutOfStock:false },
  { id:'fries',title:'+ Frites',kind:'fries',price:3500,isDefault:false,isOutOfStock:false },
  { id:'combo',title:'Combo',kind:'combo',price:3800,isDefault:false,isOutOfStock:false },
  { id:'retired',title:'Ancien',kind:'combo',price:3500,isDefault:false,isOutOfStock:true },
] };
describe('rubriques caisse', () => {
  it('Nos combos ne propose que le combo actif à 3800 F', () => expect(counterVariants(item,'combo').map(v=>[v.id,v.price])).toEqual([['combo',3800]]));
  it('la rubrique du plat ne mélange pas les combos', () => expect(counterVariants(item).map(v=>v.id)).toEqual(['solo','fries']));
  it('KFC sans combo est absent de Nos combos', () => expect(counterVariants({...item,variations:[{...item.variations[0],id:'kfc',title:'Avec frites',kind:'single',price:3000,isDefault:true,isOutOfStock:false}]},'combo')).toEqual([]));
});