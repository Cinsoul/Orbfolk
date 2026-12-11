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
 assert.throws(()=>undoMoves(w,p.undo),/changed/);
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

test('route-only proposals are previewable without mutating the original; undo clears a new route',()=>{
 const p=planMoves(w,prepared.receipt,{...raw([]),route:{handle:'building-2',speed:'quick'}});
 assert.equal(w.route,undefined);
 assert.equal(p.diff.length,0);
 assert.deepEqual(p.walk.to,{name:'secret school',plot:1,speed:'quick'});
 assert.deepEqual(p.next.route,{target:w.marks[1].id,speed:'quick'});
 assert.equal(D.world(undoMoves(D.world(p.next),p.undo)).route,undefined);
 assert.throws(()=>planMoves(w,prepared.receipt,{...raw([]),route:{handle:'building-2',speed:'instant'}}),/supported walking pace/);
 assert.throws(()=>planMoves({...w,route:p.next.route},prepared.receipt,{...raw([]),route:{handle:'building-1',speed:'slow'}}),/layout changed/);
});
test('walking preview follows the proposed plot and undo restores the old target and pace',()=>{
 const current=D.world({...w,route:{target:w.marks[1].id,speed:'slow'}});
 const q=makeWorkspace(current,token);
 const p=planMoves(current,q.receipt,{...raw([a(4)]),route:{handle:'building-1',speed:'steady'}});
 assert.equal(p.walk.to.plot,4);
 assert.equal(p.walk.from.plot,1);
 assert.deepEqual(D.world(undoMoves(D.world(p.next),p.undo)).route,current.route);
});

test('a creative route can propose a bounded arrival gesture, including wave-only changes',()=>{
 const current=D.world({...w,route:{target:w.marks[0].id,speed:'quick'}});
 const receipt=makeWorkspace(current,token).receipt;
 const p=planMoves(current,receipt,{...raw([]),route:{handle:'building-1',speed:'quick',arrival:'wave'}});
 assert.equal(p.walk.to.arrival,'wave');
 assert.equal(D.world(p.next).route.arrival,'wave');
 assert.equal(D.world(undoMoves(D.world(p.next),p.undo)).route.arrival,undefined);
 assert.throws(()=>planMoves(current,receipt,{...raw([]),route:{handle:'building-1',speed:'quick',arrival:'unknown'}}));
});
