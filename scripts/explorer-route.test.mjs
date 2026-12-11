import {test} from 'node:test';
import assert from 'node:assert/strict';
import {routeSpec,routeFrame,routeLane,routeX,ROUTE_SPEEDS,arrivalFrame} from '../src/explorer-route.js';
import {visitSnapshot,publicCharacter} from '../src/world-zones.js';
import D from '../src/world-data.js';
const id='local-route-world',building={id:'local-tower-001',worldId:id,text:'Tower',kind:'creation',shape:'beacon',building:{plot:0,style:'tower',colour:'ice',floors:3,heading:0}};
const route={target:building.id,speed:'quick'};
test('saved private routes survive reload and drop targets that are no longer on the surface',()=>{
 const world=D.world({id,name:'Test planet',route,marks:[building]});
 assert.deepEqual(D.world(world).route,route);
 assert.equal(D.world({...world,marks:[{...building,archived:true}]}).route,undefined);
 assert.equal(routeSpec({...route,speed:'unbounded'},[building]),null);
 assert.ok(!Object.hasOwn(visitSnapshot(world,{items:[building.id]}),'route'));
 assert.ok(!Object.hasOwn(publicCharacter(world,'test-id'),'route'));
});
test('walking eases monotonically, stops beside the footprint and never overshoots',()=>{
 for(const size of [320,500,760])for(const ratio of [.22,.47,.66]){
   const x=size*ratio,width=size*.1,lane=routeLane(x,size,width);
   assert.ok(Math.abs(lane.end-x)>width/2);
   for(const speed of Object.keys(ROUTE_SPEEDS)){
    const t=ROUTE_SPEEDS[speed],steps=[0,.25,.5,.75,1,2].map(p=>routeX(lane,t*p,speed));
    assert.equal(steps[0],lane.start);
    assert.ok(steps.slice(1).every((val,i)=>Math.abs(val-lane.end)<=Math.abs(steps[i]-lane.end)+1e-9));
    assert.ok(Math.abs(steps.at(-1)-lane.end)<1e-9);
    assert.equal(routeFrame(t,speed).done,true);
   }
 }
});

test('the wave runs only after arrival and settles without moving the route endpoint',()=>{
 const t=ROUTE_SPEEDS.quick;
 assert.deepEqual(routeSpec({...route,arrival:'wave'},[building]),{...route,arrival:'wave'});
 assert.equal(routeSpec({...route,arrival:'script'},[building]),null);
 assert.equal(arrivalFrame(t-.2,'quick','wave').arm,0);
 assert.equal(arrivalFrame(t,'quick','stop').complete,true);
 assert.equal(arrivalFrame(t+.4,'quick','wave').done,true);
 assert.equal(arrivalFrame(t+.4,'quick','wave').complete,false);
 assert.ok(arrivalFrame(t+.4,'quick','wave').arm>80);
 assert.deepEqual(arrivalFrame(Infinity,'quick','wave').complete,true);
 assert.equal(arrivalFrame(t+2,'quick','wave').arm,0);
});
