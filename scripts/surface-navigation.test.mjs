import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingFootprints,clearGroundSegment,doorOnGround,idleJourney,insideFootprint,makeResidentJourney,residentLeg,routeAroundBuildings} from '../src/surface-navigation.js';
import {sampleSurfaceWalk,pickSurface,ridgeForward} from '../src/surface-walk.js';
import {planetFrame} from '../src/particle-surface.js';
const mark=(id,plot,style='campus',heading=0)=>({id,building:{plot,style,heading}});
const turn=(a,b)=>a.map((v,i)=>v*Math.cos(.33)+b[i]*Math.sin(.33));
test('a clear route ends at the exact clicked point; blocked clicks do not move the explorer',()=>{
 const lots=buildingFootprints([mark('first',0),{...mark('archived',1),archived:true}]);
 assert.equal(lots.length,1);
 const [lot]=lots,a=turn(lot.center,lot.side),b=turn(lot.center,lot.front);
 assert.deepEqual(routeAroundBuildings(a,b,lots),[b]);
 assert.equal(routeAroundBuildings(a,lot.center,lots),null);
});
test('the whole route stays outside a building and reaches the exact far-side destination',()=>{
 const lots=buildingFootprints([mark('first',0),mark('second',1)]),[lot]=lots;
 const a=turn(lot.center,lot.side),b=turn(lot.center,lot.side.map(v=>-v));
 assert.equal(clearGroundSegment(a,b,lots),false);
 const journey=makeResidentJourney({point:a,forward:lot.front},b,lots);
 assert.ok(journey.legs.length>1);
 for(const {plan} of journey.legs){
  assert.ok(clearGroundSegment(plan.n,plan.goal,lots));
  for(let i=0;i<=30;i++)assert.equal(insideFootprint(sampleSurfaceWalk(plan,plan.duration*i/30).point,lots),false);
 }
 assert.ok(journey.goal.every((x,i)=>Math.abs(x-b[i])<1e-8));
 const last=residentLeg(journey,journey.duration);
 assert.equal(sampleSurfaceWalk(last.plan,last.elapsed+.000001).done,true);
});
test('every plot has an exterior entrance; changing heading turns the entrance',()=>{
 const marks=Array.from({length:8},(_,i)=>mark('b'+i,i,i%2?'tower':'gallery',i%5-2));
 const lots=buildingFootprints(marks);
 assert.ok(lots.every(l=>!insideFootprint(l.door,lots)));
 assert.notDeepEqual(buildingFootprints([mark('a',0,'campus',-1)])[0].door,buildingFootprints([mark('a',0,'campus',1)])[0].door);
});
test('a newly occupied starting point is escaped only toward the outside',()=>{
 const lots=buildingFootprints([mark('a',0)]),[lot]=lots;
 const a=lot.center,b=turn(a,lot.front);
 assert.ok(insideFootprint(a,lots));
 const route=routeAroundBuildings(a,b,lots);
 assert.ok(route?.length);
 assert.ok(route.every(p=>!insideFootprint(p,lots)));
});

test('idle movement stays nearby and inside the visible surface',()=>{
 const f=planetFrame(390,0,.376,false,true);
 const point=pickSurface(f,f.c,f.cy-f.r*.66,{guided:false});
 const start={point,forward:ridgeForward(f,point,.84)};
 const lots=buildingFootprints([mark('studio',1)]);
 const route=idleJourney(f,195,start,lots,()=>.3);
 assert.ok(route?.duration<2.3);
 assert.ok(route.legs.every(({plan})=>clearGroundSegment(plan.n,plan.goal,lots)));
 for(const {plan} of route.legs){
  for(let i=0;i<=20;i++){
   const at=sampleSurfaceWalk(plan,plan.duration*i/20).point;
   const [x,y,depth]=f.project(...at);
   assert.ok(x>0&&x<390&&y>0&&y<195&&depth>.10);
  }
 }
 assert.equal(idleJourney(f,6,start,lots),null);
});
test('the resident does not depart from a doorway on its own',()=>{
 const f=planetFrame(390,0,.376,false,true);
 const [lot]=buildingFootprints([mark('front',0)]);
 assert.equal(doorOnGround(lot.door,[lot]),lot);
 assert.equal(doorOnGround(lot.center,[lot]),null);
 assert.equal(idleJourney(f,195,{point:lot.door,forward:lot.front},[lot]),null);
});

test('idle exploration takes separate inward and outward walks rather than tracing one depth',()=>{
 for(const size of [320,390,1024]){
  const globe=planetFrame(size,0,.376,false,true), p=pickSurface(globe,globe.c-.1*globe.r,globe.cy-.81*globe.r,{guided:false});
  const start={point:p,forward:ridgeForward(globe,p,.84)};
  const inward=idleJourney(globe,size*.5,start,[],()=>.27,'in');
  assert.ok(inward);assert.equal(inward.depthMove,'in');
  const leg=residentLeg(inward,inward.duration),rest=sampleSurfaceWalk(leg.plan,leg.elapsed+1e-6);
  const outward=idleJourney(globe,size*.5,rest,[],()=>.61,'out');
  assert.ok(outward);assert.equal(outward.depthMove,'out');
  const depth=q=>globe.project(...q)[2];
  assert.ok(depth(inward.goal)-depth(p)>.055);
  assert.ok(depth(inward.goal)-depth(outward.goal)>.055);
 }
});

test('the founder also avoids actual authored lots and does not leave a landmark entrance on its own',async()=>{
 const {founderFootprints}=await import('../src/surface-navigation.js');
 const {landmarkArrival}=await import('../src/planet-construction.js');
 const lots=founderFootprints(),globe=planetFrame(390,0,.376,false,true);
 const door=landmarkArrival('arthera');
 assert.equal(doorOnGround(door,lots)?.id,'arthera');
 assert.equal(idleJourney(globe,195,{point:door,forward:ridgeForward(globe,door,.84)},lots,()=>.4),null);
 const point=pickSurface(globe,globe.c-.1*globe.r,globe.cy-.81*globe.r,{guided:false});
 const walk=idleJourney(globe,195,{point,forward:ridgeForward(globe,point,.84)},lots,()=>.4,'in');
 assert.ok(walk?.legs.length);
 assert.ok(walk.legs.every(({plan})=>clearGroundSegment(plan.n,plan.goal,lots)));
});
