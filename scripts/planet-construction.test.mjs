import {test} from 'node:test';
import assert from 'node:assert/strict';
import {STARTER_BUILDINGS,PLOTS,buildingSpec,worldPoint,projectedSite,customSite,occupant} from '../src/planet-construction.js';
import {publicCharacter} from '../src/world-zones.js';
import D from '../src/world-data.js';

const spec={style:'tower',colour:'ice',floors:3,plot:5,heading:-1};
const id='local-world-123',world={id,name:'Small planet',theme:'snow',rule:'orbit',avatar:{name:'Test',links:[]},marks:[]};
const mark={id:'local-building-123',worldId:id,text:'Studio',author:'Test',kind:'creation',shape:'beacon',building:spec};
test('plots identify independent stable positions and exclude occupied active buildings',()=>{
 assert.equal(new Set(PLOTS.map(p=>p.longitude)).size,8);
 assert.deepEqual(customSite(spec),{...PLOTS[5],heading:-.48});
 assert.equal(occupant([mark],5),mark);
 assert.equal(occupant([mark],5,mark.id),undefined);
 assert.equal(occupant([{...mark,archived:true}],5),undefined);
 assert.throws(()=>D.world({...world,marks:[mark,{...mark,id:'local-building-456'}]}),/same plot/);
});
test('owner-authored building data persists and public export opts into each building',()=>{
 const w=D.world({...world,marks:[mark]});
 assert.deepEqual(w.marks[0].building,spec);
 assert.ok(!Object.hasOwn(publicCharacter(w,'test-id'),'marks'));
 assert.equal(publicCharacter(w,'test-id').world.buildings,undefined);
 assert.equal(publicCharacter(w,'test-id',{buildingIds:[mark.id]}).world.buildings[0].plot,spec.plot);
 assert.throws(()=>D.file({version:1,kind:'landmark',piece:mark}),/world owner/);
 for(const invalid of [{...spec,plot:99},{...spec,floors:12},{...spec,style:'<script>'},{...spec,heading:'0'}])assert.equal(buildingSpec(invalid),null);
});
test('starter buildings rotate at different positions and are hidden on the far side',()=>{
 const project=turn=>(x,y,z)=>[250+180*(x*Math.cos(turn)+z*Math.sin(turn)),250+180*y,z*Math.cos(turn)-x*Math.sin(turn)];
 const records=Object.values(STARTER_BUILDINGS);
 assert.equal(records.length,4);
 assert.equal(new Set(records.map(p=>p.heading)).size,records.length);
 assert.equal(new Set(records.map(p=>p.longitude)).size,records.length);
 for(const p of records){
   assert.ok(Math.abs(Math.hypot(...worldPoint(p))-1)<1e-10);
   const turn=p.longitude-Math.PI/2;
   assert.ok(projectedSite(p,project(turn),500,turn));
   assert.equal(projectedSite(p,project(turn+Math.PI),500,turn+Math.PI),null);
 }
});

test('map preview snaps to geometric plots without rerouting occupied targets',async()=>{
 const {PLOT_MAP_POINTS,snapPlot}=await import('../src/planet-construction.js');
 for(const [i,p] of PLOT_MAP_POINTS.entries())assert.deepEqual(snapPlot(p.x+.008,p.y,[]),{plot:i,occupied:false});
 const {x,y}=PLOT_MAP_POINTS[5];
 assert.deepEqual(snapPlot(x,y,[mark]),{plot:5,occupied:true});
 assert.deepEqual(snapPlot(x,y,[mark],mark.id),{plot:5,occupied:false});
 assert.deepEqual(snapPlot(x,y,[{...mark,archived:true}]),{plot:5,occupied:false});
 assert.deepEqual(snapPlot(.5,.5,[]),{plot:null,occupied:false});
 assert.deepEqual(snapPlot(-.01,.5,[]),{plot:null,occupied:false});
 assert.deepEqual(snapPlot(NaN,0,[]),{plot:null,occupied:false});
});

test('only a selected, non-archived public building can be pinned',async()=>{
 const {checkCharacter,communityWorld}=await import('../src/registry.mjs');
 const sample=D.world({...world,marks:[{...mark,building:{...spec,plot:0}}]});
 const opts={buildingIds:[mark.id],pinnedBuildingId:mark.id};
 const submitted=publicCharacter(sample,'test-id',opts);
 assert.equal(checkCharacter(submitted).world.pinnedPlot,0);
 assert.equal(communityWorld(checkCharacter(submitted)).marks[0].building.plot,0);
 assert.equal(Object.hasOwn(publicCharacter(sample,'test-id',{...opts,buildingIds:[]}).world,'pinnedPlot'),false);
 assert.equal(Object.hasOwn(publicCharacter({...sample,marks:sample.marks.map(m=>({...m,archived:true}))},'test-id',opts).world,'pinnedPlot'),false);
 for(const bad of [5,null,'0',0.2])assert.throws(()=>checkCharacter({...submitted,world:{...submitted.world,pinnedPlot:bad}}),/pinned landmark/);
 assert.throws(()=>checkCharacter({...submitted,world:{name:sample.name,palette:sample.theme,rule:sample.rule,pinnedPlot:0}}),/pinned landmark/);
});
