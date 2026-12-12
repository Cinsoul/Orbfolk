import {test} from 'node:test';
import assert from 'node:assert/strict';
import {surfaceCrew,CREW_STATIONS} from '../src/surface-crew.js';
import {planetFrame} from '../src/particle-surface.js';
import {projectSurfacePose} from '../src/surface-walk.js';

const advance=(crew,seconds)=>{for(let i=0;i<seconds*40;i++)crew.advance(.025);};
const near=(a,b)=>Math.hypot(...a.map((x,i)=>x-b[i]))<1e-8;
test('both crew members roam across actual sphere coordinates without inventing a job',()=>{
 const crew=surfaceCrew(),start=crew.workers.map(w=>w.pose.point.slice());
 advance(crew,2);
 for(const [i,w] of crew.workers.entries()){
  assert.equal(w.state,'roaming');assert.equal(w.job,null);
  assert.ok(!near(w.pose.point,start[i]));assert.ok(Math.abs(Math.hypot(...w.pose.point)-1)<1e-8);
  assert.notEqual(projectSurfacePose(planetFrame(390,0,.376),w.pose).x,projectSurfacePose(planetFrame(390,.5,.376),w.pose).x);
 }
});
test('Rivet walks to the workshop, starts once on arrival, and roams after completing the work',()=>{
 const crew=surfaceCrew(),rivet=crew.workers[0];let calls=0;
 assert.equal(crew.assign('rivet','arthera',()=>calls++),true);
 assert.equal(crew.assign('rivet','arthera',()=>calls++),false);
 assert.equal(rivet.state,'heading');advance(crew,.4);assert.equal(calls,0);
 advance(crew,8);assert.equal(calls,1);assert.equal(rivet.state,'working');
 assert.ok(near(rivet.pose.point,CREW_STATIONS.arthera.point));
 advance(crew,5);assert.equal(calls,1);assert.ok(near(rivet.pose.point,CREW_STATIONS.arthera.point));
 assert.equal(crew.finish('rivet'),true);advance(crew,3);assert.equal(rivet.state,'roaming');
 assert.ok(!near(rivet.pose.point,CREW_STATIONS.arthera.point));
});
test('reduced motion pauses idle workers and reaches an actual task without walking animation',()=>{
 const crew=surfaceCrew(),[rivet,frame]=crew.workers,initial=rivet.pose.point;
 let called=0;crew.advance(8,true);assert.equal(rivet.pose.point,initial);
 assert.equal(crew.assign('frame','showcase',()=>called++,true),true);
 assert.equal(called,1);assert.equal(frame.state,'working');assert.ok(near(frame.pose.point,CREW_STATIONS.showcase.point));
});
test('leaving Particle cancels an unstarted assignment',()=>{
 const crew=surfaceCrew();let called=0;crew.assign('rivet','arthera',()=>called++);
 crew.clear();advance(crew,8);assert.equal(called,0);
 assert.equal(crew.workers[0].state,'roaming');
});
