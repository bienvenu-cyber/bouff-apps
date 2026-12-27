import {test} from 'node:test';
import assert from 'node:assert/strict';
import {visibleMenu} from './qr-page.mjs';
test('Le menu QR exclut les catégories archivées, plats indisponibles et variantes retirées',()=>{
 const categories=[{id:'active',is_active:true},{id:'archive',is_active:false}];
 const items=[{id:'a',category_id:'active',is_available:true},{id:'b',category_id:'archive',is_available:true},{id:'c',category_id:'active',is_available:false},{id:'d',category_id:'active',is_available:true}];
 const variants=items.map(i=>({menu_item_id:i.id,is_available:i.id!=='d'}));
 assert.deepEqual(visibleMenu(items,categories,variants,0).map(i=>i.id),['a']);
});
test('Le menu QR respecte le jour béninois et garde les plats quotidiens',()=>{
 const items=[{id:'day',category_id:'active',is_available:true,available_weekday:1},{id:'daily',category_id:'active',is_available:true}];
 const variants=items.map(i=>({menu_item_id:i.id,is_available:true}));
 assert.deepEqual(visibleMenu(items,[{id:'active',is_active:true}],variants,0).map(i=>i.id),['daily']);
});
