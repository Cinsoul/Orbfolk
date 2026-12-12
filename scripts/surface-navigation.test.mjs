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
