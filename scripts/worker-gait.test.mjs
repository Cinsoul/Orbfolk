import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planSurfaceWalk,surfaceAtDistance,sampleSurfaceWalk} from '../src/surface-walk.js';
import {workerGait,workerMesh,workerProjection} from '../src/worker-gait.js';
import {planetFrame} from '../src/particle-surface.js';
const plan=planSurfaceWalk([0,1,0],[0,Math.cos(.59),Math.sin(.59)],[0,0,1]);
const delta=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]));
function atPhase(phase){const distance=.059*phase;return workerGait({...surfaceAtDistance(plan,distance),distance,moving:true},plan,1);}
test('the support boot stays on the same surface point while the other lifts',()=>{
 const a=atPhase(4.3),b=atPhase(4.42);
 assert.equal(a.feet[0].lift,0);assert.equal(b.feet[0].lift,0);
 assert.ok(delta(a.feet[0].sole,b.feet[0].sole)<1e-9);
 assert.ok(a.feet[1].lift>0);assert.ok(b.feet[1].lift>0);
 for(const {sole} of [...a.feet,...b.feet])assert.ok(Math.abs(Math.hypot(...sole)-1)<1e-9);
});
test('a turn uses a planted foot before the second foot steps around',()=>{
 const turn=planSurfaceWalk([0,1,0],[0,Math.cos(.6),Math.sin(.6)],[0,0,-1]);
 for(const t of [.17,.37]){
  const now=turn.pivot*t;
  const g=workerGait(sampleSurfaceWalk(turn,now),turn,now);
  const initial=workerGait(sampleSurfaceWalk(turn,0),turn,0);
  const support=turn.delta<0?0:1;
  assert.ok(delta(g.feet[support].sole,initial.feet[support].sole)<1e-9);
  assert.ok(g.feet[1-support].lift>0);
 }
});
test('ending a path and reduced motion both give a grounded resting stance',()=>{
 const pose=sampleSurfaceWalk(plan,plan.duration);
 const end=workerGait(pose,plan,plan.duration);
 const still=workerGait(pose,plan,plan.duration,{still:true,working:true});
 assert.deepEqual(end,still);
 assert.equal(end.rhythm,0);assert.ok(end.feet.every(f=>f.lift===0));
 assert.ok(workerGait(pose,null,0,{working:true}).atWork>0);
});
test('workers have role-specific geometry and show a different outline when viewed from another angle',()=>{
 const globe=planetFrame(500,0,.376), pose=sampleSurfaceWalk(plan,plan.duration);
 const p=workerProjection(globe,pose), reverse=workerProjection(globe,{...pose,forward:pose.forward.map(x=>-x)});
 const gait=workerGait(pose,null,0), fit=workerMesh(p.project,gait), frame=workerMesh(p.project,gait,'frame');
 assert.ok(fit.every((f,i)=>!i||f.depth>=fit[i-1].depth));
 assert.ok(fit.length>25&&frame.length>25);assert.notEqual(fit.length,frame.length);
 assert.notDeepEqual(fit,workerMesh(reverse.project,gait));
 for(const f of [...fit,...frame])assert.doesNotMatch(f.points,/NaN|Infinity/);
});
