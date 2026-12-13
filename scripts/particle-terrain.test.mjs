import test from 'node:test';
import assert from 'node:assert/strict';
import {PARTICLE_TRAIL,PARTICLE_TRAIL_START,PARTICLE_TRAIL_END,PARTICLE_FORECOURTS,paintParticleTerrain} from '../src/particle-terrain.js';
import {founderFootprints,clearGroundSegment} from '../src/surface-navigation.js';
import {planetFrame} from '../src/particle-surface.js';

test('workshop-plaza terrain uses the existing walkable route and exact landing contacts',()=>{
 assert.deepEqual(PARTICLE_TRAIL.at(0),PARTICLE_TRAIL_START);
 assert.deepEqual(PARTICLE_TRAIL.at(-1),PARTICLE_TRAIL_END);
 assert.ok(PARTICLE_TRAIL.length>=2);
 const footprints=founderFootprints();
 for(const [i,p] of PARTICLE_TRAIL.entries()){
  assert.ok(Math.abs(Math.hypot(...p)-1)<1e-10);
  if(i)assert.ok(clearGroundSegment(PARTICLE_TRAIL[i-1],p,footprints));
 }
});

test('ground vertices stay on the globe and are not painted past the limb',()=>{
 const drawn=[];
 const frame=planetFrame(390,-1.98,.036,false,true);
 const projected=[];
 const ctx={beginPath(){},moveTo(x,y){drawn.push([x,y]);},lineTo(x,y){drawn.push([x,y]);},closePath(){},arc(){},fill(){}};
 paintParticleTerrain(ctx,{...frame,project(...p){assert.ok(Math.hypot(...p)>=1-1e-10&&Math.hypot(...p)<=1.015);projected.push(p);return frame.project(...p);}});
 assert.ok(drawn.length>100);
 assert.ok(drawn.every(([x,y])=>Math.hypot(x-frame.c,y-frame.cy)<=frame.r*1.015));
 assert.ok(projected.length>100);
 drawn.length=0;
 paintParticleTerrain(ctx,{project:()=>[0,0,-.2]});
 assert.equal(drawn.length,0);
});

test('forecourts touch the existing landings and converge exactly to the particle surface',()=>{
 assert.deepEqual(PARTICLE_FORECOURTS.map(c=>c.id),['arthera','particle-lab']);
 for(const {quads,contact} of PARTICLE_FORECOURTS){
  assert.ok(quads.length>=20);
  assert.ok(quads[0].some(p=>Math.hypot(...p)>1.001));
  for(const p of contact)assert.ok(Math.abs(Math.hypot(...p)-1)<1e-10);
 }
});

test('Bayes and ESSEC have independent campus courts that meet the sphere',async()=>{
 const {PARTICLE_CAMPUS_COURTS}=await import('../src/particle-terrain.js');
 const {STARTER_BUILDINGS,EMBEDDED_LANDMARKS,landmarkTangentPoint}=await import('../src/planet-construction.js');
 assert.deepEqual(PARTICLE_CAMPUS_COURTS.map(c=>c.id),['bayes','essec']);
 assert.notEqual(PARTICLE_CAMPUS_COURTS[0].layers[0].color,PARTICLE_CAMPUS_COURTS[1].layers[0].color);
 for(const {id,layers,seam,contact} of PARTICLE_CAMPUS_COURTS){
   const spec=EMBEDDED_LANDMARKS[id],site=STARTER_BUILDINGS[id];
   assert.ok(layers.length>=5&&layers.flatMap(l=>l.quads).length>=36);
   const capOut=landmarkTangentPoint(site,spec.door.x,spec.apron.top,spec.steps.at(-1).end);
   assert.ok(seam.some(p=>Math.hypot(...p.map((x,j)=>x-capOut[j]))<.016));
   assert.ok(contact.every(p=>Math.abs(Math.hypot(...p)-1)<1e-10));
 }
});

test('feet use the rendered treads, landing and outer grade instead of a flat sphere',async()=>{
 const {particleFloorRadius,founderFootPlacement}=await import('../src/particle-terrain.js');
 const {landmarkGroundPoint,landmarkTangentPoint,STARTER_BUILDINGS}=await import('../src/planet-construction.js');
 const {workerGait,WORKER_UNIT}=await import('../src/worker-gait.js');
 const site=STARTER_BUILDINGS.arthera, p=(x,z)=>landmarkGroundPoint(site,x,0,z);
 const tread=landmarkTangentPoint(site,-.62,.170,2.30),len=Math.hypot(...tread);
 assert.ok(Math.abs(particleFloorRadius(tread.map(x=>x/len))-len)<1e-8);
 const base=p(-.62,4.52);
 assert.ok(particleFloorRadius(base)>particleFloorRadius(p(-.62,5.88)));
 assert.equal(particleFloorRadius(p(-.62,7.4)),1);
 const plaza=STARTER_BUILDINGS['particle-lab'];
 assert.ok(particleFloorRadius(landmarkGroundPoint(plaza,0,0,4.4))>1);
 const sample={point:base,forward:[0,0,1],moving:false};
 const support=founderFootPlacement(sample,0,0,.015);
 assert.ok(support.radius>1&&support.liftA>=0&&support.liftB>=0);
 const r=particleFloorRadius(base),gait=workerGait(sample,null,0,{still:true,rootRadius:r,floorRadius:particleFloorRadius});
 for(const foot of gait.feet){
  const dot=foot.sole.reduce((a,x,i)=>a+x*base[i],0);
  assert.ok(Math.abs(foot.y-(dot*particleFloorRadius(foot.sole)-r)/WORKER_UNIT)<1e-10);
 }
});

test('the stone path stays continuous under its joints and tapers into both landings',async()=>{
 const {PARTICLE_PAVEMENT,particleFloorRadius}=await import('../src/particle-terrain.js');
 const {bed,layers}=PARTICLE_PAVEMENT;
 assert.ok(bed.length>20&&layers.length===2);
 for(let i=1;i<bed.length;i++){
  assert.deepEqual(bed[i-1][1],bed[i][0]);
  assert.deepEqual(bed[i-1][2],bed[i][3]);
 }
 for(const p of [bed[0][0],bed.at(-1)[1]])assert.ok(Math.abs(Math.hypot(...p)-1)<1e-10);
 // At the middle of the bed, a ray striking a joint still has a solid floor.
 for(let i=8;i<bed.length-8;i+=3){
   const a=bed[i][0],b=bed[i][3],v=a.map((x,j)=>(x+b[j])/2),r=Math.hypot(...v);
   assert.ok(particleFloorRadius(v.map(x=>x/r))>1.001);
 }
});

test('the campus paving uses distinct scales without moving the shared floor',async()=>{
 const {PARTICLE_CAMPUS_COURTS,particleFloorRadius}=await import('../src/particle-terrain.js');
 const {EMBEDDED_LANDMARKS}=await import('../src/planet-construction.js');
 const {landmarkFootingParts}=await import('../src/landmark-footing.js');
 const [bayes,essec]=PARTICLE_CAMPUS_COURTS;
 const stoneCount=c=>c.paving.reduce((n,p)=>n+p.quads.length,0);
 assert.equal(stoneCount(bayes),2*stoneCount(essec));
 for(const court of [bayes,essec]){
  const spec=EMBEDDED_LANDMARKS[court.id],row=landmarkFootingParts(spec).filter(p=>p.topColour);
  assert.equal(row.length,spec.apron.pavers.span*spec.apron.pavers.depth);
  assert.ok(new Set(row.map(p=>p.topColour)).size>=2);
  assert.ok(row.every(p=>[2,3,6,7].every(i=>p.points[i][1]===spec.apron.top)));
  for(const {quads} of court.paving)for(const q of quads){
   const center=q[0].map((_,i)=>q.reduce((n,p)=>n+p[i],0)/4),r=Math.hypot(...center);
   assert.ok(particleFloorRadius(center.map(x=>x/r))>=r-.001);
  }
 }
});

test('the campus link is continuous but the founding chapter has isolated stepping stones',async()=>{
 const {PARTICLE_STUDY_LINKS,particleFloorRadius}=await import('../src/particle-terrain.js');
 const [campus,transition]=PARTICLE_STUDY_LINKS,lots=founderFootprints();
 assert.deepEqual(PARTICLE_STUDY_LINKS.map(({from,to})=>[from,to]),[['bayes','essec'],['essec','arthera']]);
 for(const {path,start,end} of PARTICLE_STUDY_LINKS){
  assert.deepEqual(path[0],start);assert.deepEqual(path.at(-1),end);
  for(let i=1;i<path.length;i++)assert.ok(clearGroundSegment(path[i-1],path[i],lots));
 }
 assert.ok(campus.bed.length>20&&campus.layers.length>4);
 for(let i=1;i<campus.bed.length;i++)assert.deepEqual(campus.bed[i-1][1],campus.bed[i][0]);
 const midpoint=q=>{const p=q[0].map((_,i)=>q.reduce((v,a)=>v+a[i],0)/q.length),n=Math.hypot(...p);return p.map(x=>x/n);};
 assert.ok(particleFloorRadius(midpoint(campus.bed[10]))>1);
 assert.equal(transition.bed.length,16);
 assert.ok(transition.bed.every(q=>particleFloorRadius(midpoint(q))>=1));
 for(let i=2;i<transition.bed.length;i+=2){
  const a=transition.bed[i-1][2],b=transition.bed[i][0];
  assert.ok(Math.hypot(...a.map((x,j)=>x-b[j]))>.025);
 }
});


test('grain paths break up the visible edging without breaking the walkable bed',async()=>{
 const {PARTICLE_PATH_GRAINS,PARTICLE_PAVEMENT,PARTICLE_STUDY_LINKS}=await import('../src/particle-terrain.js');
 assert.ok(PARTICLE_PATH_GRAINS.length>500);
 assert.ok(PARTICLE_PATH_GRAINS.every(g=>Math.abs(Math.hypot(...g.point)-1)<1e-10&&g.strength<1));
 const [campus,transition]=PARTICLE_STUDY_LINKS;
 assert.ok(campus.layers.reduce((n,l)=>n+l.quads.length,0)<campus.bed.length*.88);
 assert.equal(transition.grains.length,0);
 const quads=PARTICLE_PAVEMENT.layers.flatMap(l=>l.quads);
 assert.ok(quads.length>3&&quads.length<PARTICLE_PAVEMENT.bed.length*.3);
 for(const q of quads)for(const p of q)
   assert.ok(Math.min(...[PARTICLE_TRAIL_START,PARTICLE_TRAIL_END].map(e=>Math.hypot(...p.map((x,j)=>x-e[j]))))<.28);
 assert.ok(PARTICLE_PATH_GRAINS.some(g=>g.tone==='#f0eee0'));
 assert.ok(PARTICLE_PATH_GRAINS.some(g=>g.tone==='#d5dedc'));
});
