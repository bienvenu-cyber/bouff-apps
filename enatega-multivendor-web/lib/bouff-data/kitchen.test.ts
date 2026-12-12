import {describe,it,expect} from 'vitest';
import {nextKitchenStatus} from './kitchen';
describe('préparation cuisine',()=>{
  it('accepte une commande reçue avant de la préparer',()=>expect(nextKitchenStatus('received')).toBe('in_kitchen'));
  it('marque la préparation prête',()=>expect(nextKitchenStatus('in_kitchen')).toBe('ready'));
  it('laisse la remise au client à la caisse',()=>expect(nextKitchenStatus('ready')).toBeNull());
});