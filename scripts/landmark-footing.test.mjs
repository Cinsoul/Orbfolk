import assert from 'node:assert/strict';
import {test} from 'node:test';
import {defineLandmarkFooting,footingGroundHeight,landmarkFootingParts} from '../src/landmark-footing.js';
import {landmarkTangentPoint} from '../src/planet-construction.js';

const gallery={
 width:2.4,back:-1.65,depth:1.60,deck:.21,door:{x:.5,y:1.1,z:1.56},
 steps:[{end:2.10,half:.88,top:.13,color:'#a19991'},{end:2.73,half:1.05,top:.055,color:'#8c8580'}],
 apron:{end:4.55,half:1.32,top:-.02,color:'#716963',deckColor:'#999087'},
 arrival:4.1,obstacle:{offset:-.012,radius:.095}
};

test('the same footing builds an unrelated gallery with an offset door and two treads',()=>{
 const plan=defineLandmarkFooting(gallery),mesh=landmarkFootingParts(plan);
 assert.equal(mesh.length,28);
 const top=(p)=>p.points.slice(2,4).concat(p.points.slice(6));
 assert.ok(mesh.slice(0,16).every(part=>top(part).every(([,y])=>y===plan.deck)));
 assert.deepEqual([...new Set(mesh.slice(20).flatMap(part=>top(part).map(([,y])=>y)))],[.13,.055]);
 for(const site of [{longitude:1.2,latitude:1.1,heading:.3},{longitude:4.3,latitude:.8,heading:-1.9}]){
  for(const part of mesh)for(const i of [0,1,4,5])
   assert.ok(Math.hypot(...landmarkTangentPoint(site,...part.points[i]))<1);
  const {door:{x},arrival:z}=plan;
  assert.ok(Math.abs(Math.hypot(...landmarkTangentPoint(site,x,footingGroundHeight(x,z),z))-1)<1e-12);
 }
});

test('a footing rejects steps, entrances and collision regions that would break the approach',()=>{
 assert.throws(()=>defineLandmarkFooting({...gallery,arrival:2.3}),/on the apron/);
 assert.throws(()=>defineLandmarkFooting({...gallery,steps:[{...gallery.steps[0],top:.25}]}),/descend/);
 assert.throws(()=>defineLandmarkFooting({...gallery,steps:[{...gallery.steps[0],end:1.5}]}),/descend/);
 assert.throws(()=>defineLandmarkFooting({...gallery,door:{...gallery.door,x:2.5}}),/doorway/);
 assert.throws(()=>defineLandmarkFooting({...gallery,obstacle:{offset:-.012,radius:.04}}),/cover the deck/);
 assert.throws(()=>defineLandmarkFooting({...gallery,obstacle:{offset:-.012,radius:.20}}),/not the arrival/);
});
