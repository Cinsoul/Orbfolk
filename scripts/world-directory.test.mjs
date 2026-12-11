import {test} from 'node:test';
import assert from 'node:assert/strict';
import {directoryPage,FIRST_WORLD} from '../src/world-directory.js';
const rows=Array.from({length:14},(_,i)=>({id:'member-'+i,name:i===3?'王小宇':'Explorer '+i,bio:'HiddenFromSearch',world:{name:i===3?'Tide 星湾':'Distant '+i,palette:'tide',rule:i%2?'attract':'drift'}}));
test('no fabricated worlds when no community profiles have been reviewed',()=>{
 assert.deepEqual(directoryPage([]).items,[FIRST_WORLD]);
 assert.equal(directoryPage([],{flow:'drift'}).total,0);
});
test('matches public names in multiple scripts and does not index bios',()=>{
 assert.equal(directoryPage(rows,{query:'  ＴＩＤＥ 小宇 '}).items[0].id,'member-3');
 assert.equal(directoryPage(rows,{query:'HiddenFromSearch'}).total,0);
 assert.equal(directoryPage(rows,{query:'   '}).total,15);
});
test('filtering and pagination keep bounded, stable and non-overlapping pages',()=>{
 const a=directoryPage(rows),b=directoryPage(rows,{page:1}),c=directoryPage(rows,{page:99});
 assert.deepEqual([a.items.length,b.items.length,c.items.length,c.current],[6,6,3,2]);
 assert.equal(new Set([...a.items,...b.items,...c.items].map(i=>i.id)).size,15);
 assert.equal(directoryPage(rows,{flow:'attract',page:99}).current,1);
 assert.equal(directoryPage(rows,{query:'missing',page:99}).current,0);
});
