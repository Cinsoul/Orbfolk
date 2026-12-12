import test from 'node:test';
import assert from 'node:assert/strict';
import {buildingFootprints,clearGroundSegment,insideFootprint,makeResidentJourney,residentLeg,routeAroundBuildings} from '../src/surface-navigation.js';
import {sampleSurfaceWalk} from '../src/surface-walk.js';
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
