import test from 'node:test';
import assert from 'node:assert/strict';
import D from '../src/world-data.js';
import {appearance,visibleItems,surfaceItems,pageItems,visitSnapshot,publicCharacter} from '../src/world-zones.js';
import {checkCharacter} from '../src/registry.mjs';
const avatar={name:'Sample',bio:'Private bio',outfit:'moss',appearance:{hair:'bun',glasses:'round',skin:'deep'},links:[{type:'GitHub',url:'https://github.com/example'}],photo:'data:abc',embedding:[1]};
const base={id:'owner-world-1234',name:'Orbit',theme:'snow',rule:'orbit',avatar,marks:[]};
const items=n=>Array.from({length:n},(_,i)=>({id:'test-object-'+String(i).padStart(3,'0'),worldId:base.id,kind:'milestone',text:'Object '+i,author:'Sample',details:'Note '+i,shape:'keepsake'}));
test('60 objects: 3 on the surface, 5 per list page and bounded storage',()=>{
 const w=D.world({...base,marks:items(60)});
 assert.equal(visibleItems(w.marks,0).length,60);
 assert.deepEqual(surfaceItems(w.marks,0).map(x=>x.text),['Object 59','Object 58','Object 57']);
 const page=pageItems(w.marks,0,99);assert.equal(page.pages,12);assert.equal(page.items.length,5);assert.equal(page.items.at(-1).text,'Object 0');
 assert.throws(()=>D.world({...base,marks:items(61)}),/60/);
});
test('archive stays off surface and out of both exports',()=>{
 const w=D.world({...base,marks:items(2).map((m,i)=>({...m,archived:i===1}))});
 assert.equal(visibleItems(w.marks,3).length,1);assert.equal(surfaceItems(w.marks,3).length,0);
 assert.deepEqual(visitSnapshot(w,{items:w.marks.map(x=>x.id)}).marks.map(x=>x.text),['Object 0']);
 assert.ok(!Object.hasOwn(publicCharacter(w,'sample'),'marks'));
});
test('exports start minimized and private visit requires precise object opt-in',()=>{
 const w=D.world({...base,marks:items(2)});
 const visit=visitSnapshot(w),pub=checkCharacter(publicCharacter(w,'sample'));
 assert.deepEqual(visit.avatar.appearance,avatar.appearance);
 assert.deepEqual([visit.avatar.bio,visit.avatar.links,visit.marks,pub.bio,pub.links],['',[],[],'',[]]);
 const chosen=visitSnapshot(w,{bio:true,items:[w.marks[1].id]});
 assert.equal(chosen.avatar.bio,avatar.bio);assert.equal(chosen.marks[0].text,'Object 1');
 assert.doesNotMatch(JSON.stringify([chosen,pub]),/data:abc|embedding|photo/);
});
test('older avatars get defaults, invalid public traits fail',()=>{
 assert.deepEqual(D.world({...base,avatar:{name:'old'}}).avatar.appearance,appearance());
 assert.throws(()=>checkCharacter({...publicCharacter(D.world(base),'sample'),appearance:{hair:'url()',glasses:'none',skin:'deep'}}),/built-in/);
});
test('owner must accept friend objects into Shared',()=>{
 const w=D.world(base);
 const draft=D.file({version:1,kind:'landmark',piece:{...items(1)[0],archived:true}});
 const accepted=D.accept(w,draft.piece);
 assert.equal(w.marks.length,0);assert.equal(visibleItems(accepted.marks,2)[0].shape,'keepsake');assert.equal(visibleItems(accepted.marks,0).length,0);
 assert.throws(()=>D.accept(accepted,draft.piece),/already/);
 assert.throws(()=>D.accept(w,{...draft.piece,worldId:'someone-else-world'}),/different/);
});
