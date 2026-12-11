import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makeWorkspace,planMoves,undoMoves} from '../src/creative-workspace.js';
import D from '../src/world-data.js';
const w={id:'private-world-123',name:'secret name',avatar:{name:'secret creator',bio:'secret bio',links:[]},theme:'snow',rule:'orbit',marks:[
 {id:'private-building-123',worldId:'private-world-123',text:'secret workshop',kind:'creation',shape:'beacon',author:'secret author',details:'secret details',building:{style:'studio',colour:'natural',floors:2,heading:0,plot:0}},
 {id:'private-building-456',worldId:'private-world-123',text:'secret school',kind:'creation',shape:'beacon',building:{style:'campus',colour:'ice',floors:3,heading:1,plot:1}}
]};
const token='12345678-abcd-efab-12345678';
const prepared=makeWorkspace(w,token);
const raw=moves=>({...prepared.data.proposal,moves});
const a=plot=>({handle:'building-1',plot}),b=plot=>({handle:'building-2',plot});
test('export includes anonymous geometry only and is separate from the private receipt',()=>{
 const out=JSON.stringify(prepared.data);
 assert.ok(!/secret|private|worldId|signature/.test(out));
 assert.equal(prepared.data.buildings[0].handle,'building-1');
 assert.equal(prepared.data.plots.length,8);
 assert.throws(()=>makeWorkspace({...w,marks:[]},token),/Place a building/);
});
test('plan changes nothing before apply, allows a safe swap, and restores prior positions',()=>{
 const p=planMoves(w,prepared.receipt,raw([a(1),b(0)]));
 assert.deepEqual(p.diff.map(x=>[x.from,x.to]),[[0,1],[1,0]]);
 assert.deepEqual(w.marks.map(m=>m.building.plot),[0,1]);
 const moved=D.world(p.next);
 assert.deepEqual(moved.marks.map(m=>m.building.plot),[1,0]);
 assert.deepEqual(undoMoves(moved,p.undo).marks.map(m=>m.building.plot),[0,1]);
 assert.throws(()=>undoMoves(w,p.undo),/layout changed/);
 assert.throws(()=>planMoves(moved,prepared.receipt,raw([a(3)])),/layout changed/);
});
test('rejects collisions, wrong worlds, extra fields, invalid plots and duplicate moves',()=>{
 assert.throws(()=>planMoves(w,prepared.receipt,raw([a(1)])),/same plot/);
 assert.throws(()=>planMoves({...w,id:'different-world'},prepared.receipt,raw([a(2)])),/different world/);
 for(const moves of [[a(12)],[a(2),a(3)],[{...a(2),script:'ignored?'}],[{handle:'other',plot:2}],[a(0)]])
  assert.throws(()=>planMoves(w,prepared.receipt,raw(moves)));
 assert.throws(()=>planMoves(w,prepared.receipt,{...raw([a(2)]),notes:'unverified'}));
 assert.throws(()=>planMoves(w,prepared.receipt,{...raw([a(2)]),token:'wrong'}));
});
