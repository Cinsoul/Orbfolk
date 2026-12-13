import {CHAPTER_LANDMARKS,LANDMARKS,routeStop} from '../src/landmark-route.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campusAnchor, rememberSurface, returnToSurface, terrainFoundation, drawCampusOnTerrain, sphericalLandmarkGeometry} from '../src/landmark-state.js';
test('campus follows the surface ridge and disappears behind it',()=>{
 const anchor=campusAnchor(0,500,x=>125+x*.02);
 assert.ok(Math.abs(anchor.ground.x-139)<.0001);
 assert.equal(anchor.ground.y,125+anchor.ground.x*.02);
 assert.equal(campusAnchor(Math.PI,500,()=>32),null);
 assert.equal(campusAnchor(0,0,()=>32),null);
 const loop=campusAnchor(-2*Math.PI,500,x=>125+x*.02);
 assert.ok(Math.abs(loop.ground.x-anchor.ground.x)<.0001);
});
test('return restores position and honors a previously paused planet',()=>{
 const state={turn:1.4,tilt:.8,phase:2.1,spinning:false,resumeAt:0};
 assert.deepEqual(returnToSurface(rememberSurface(state),1000),state);
 const resumed=returnToSurface(rememberSurface({...state,spinning:true}),1000);
 assert.equal(resumed.turn,state.turn);
 assert.equal(resumed.tilt,state.tilt);
 assert.equal(resumed.phase,state.phase);
 assert.equal(resumed.resumeAt,1650);
});

test('the level deck stays above the entire footprint on either side of the planet',()=>{
 const size=500;
 for(const angle of [-.9,0,.9]){
  for(const slope of [-.68,.68]){
   const ridge=x=>200+slope*x+.003*(x-139)**2;
   const anchor=campusAnchor(angle,size,ridge), f=terrainFoundation(anchor,size,ridge);
   assert.equal(f.contact.length,13);
   assert.ok(f.contact.every(([x,y])=>y===ridge(x)&&f.deckY<y));
   assert.deepEqual(f.deck.map(([,y])=>y),[f.deckY,f.deckY]);
   assert.ok(f.contact[0][0]<f.originX&&f.contact.at(-1)[0]>f.originX);
  }
 }
 const anchor=campusAnchor(0,size,()=>100);
 assert.equal(terrainFoundation(anchor,size,x=>x===anchor.ground.x?100:NaN),null);
});

test('painted walls stay square and only the retaining skirt touches the curved ridge',()=>{
 for(const style of ['campus','studio','gallery','tower']) for(const width of [320,500,760]){
  const ridge=x=>width*.25-.6*x+.003*(x-width*.278)**2;
  const f=terrainFoundation(campusAnchor(0,width,ridge),width,ridge);
  const fills=[];
  let path=[];
  const ctx={
   beginPath(){path=[];},moveTo(...p){path.push(p);},lineTo(...p){path.push(p);},
   closePath(){},fill(){fills.push(path);},stroke(){},save(){},restore(){},
  };
  drawCampusOnTerrain(ctx,f,'custom',{building:{style,colour:'natural',floors:2}});
  const [skirt,,front,side,roof]=fills;
  assert.deepEqual(skirt.slice(2).reverse(),f.contact.map(([x,y])=>[x,y+f.overlap]));
  assert.equal(front[0][1],f.deckY);
  assert.equal(front[0][1],front[1][1]); // level footing
  assert.equal(front[2][1],front[3][1]); // level roofline
  assert.equal(front[0][0],front[3][0]); // plumb left wall
  assert.equal(front[1][0],front[2][0]); // plumb right wall
  assert.equal(side[1][0],side[2][0]); // plumb rear edge
  assert.equal(roof[2][1],roof[3][1]); // preserve depth without tilted facade
 }
});

test('one founder chapter controls both the guide and the physical stop',()=>{
 const unit=Math.PI/2;
 assert.deepEqual(CHAPTER_LANDMARKS,['bayes','essec','particle-lab','arthera']);
 for(let index=-4;index<8;index++){
   const id=CHAPTER_LANDMARKS[(index+4)%4];
   const stop=routeStop('seed',(index+.18)*unit,unit);
   assert.equal(stop?.id??null,id);
   if(id)assert.ok(Math.abs(stop.offset)<=.5);
 }
});

test('founder buildings never appear in owned, imported or reviewed worlds',()=>{
 for(const mode of ['own','visitor','community'])for(let stage=0;stage<4;stage++)
  assert.equal(routeStop(mode,stage+.5,1),null);
 assert.equal(routeStop('seed',NaN,1),null);
 assert.equal(routeStop('seed',0,0),null);
 assert.equal(LANDMARKS.essec.inside,null);
 assert.equal(LANDMARKS.arthera.inside,'Workshop');
});

test('All four decks and entry landings sit on the curved sphere',async()=>{
 const {STARTER_BUILDINGS,EMBEDDED_LANDMARKS,landmarkArrival,landmarkGroundPoint,landmarkTangentPoint}=await import('../src/planet-construction.js');
 const {planetFrame}=await import('../src/particle-surface.js');
 for(const size of [320,390,1024]){
  for(const [id,shape] of Object.entries(EMBEDDED_LANDMARKS)){
   const site=STARTER_BUILDINGS[id],turn=site.longitude-Math.PI/2;
   const g=planetFrame(size,turn,.376,false,true);
   const model=sphericalLandmarkGeometry(g,site,id);
   for(const p of model.contact)assert.ok(Math.abs(Math.hypot(...p)-1)<1e-12);
   assert.deepEqual(model.contact.at(-1),landmarkArrival(id));
   const [x,y]=g.project(...(id==='arthera'?landmarkTangentPoint:landmarkGroundPoint)(site,shape.door.x,shape.door.y,shape.door.z));
   assert.deepEqual(model.hit,{left:x,top:y});
   assert.ok(x>=model.bounds.left&&x<=model.bounds.right&&y>=model.bounds.top&&y<=model.bounds.bottom);
   const angle=planetFrame(size,turn+.43,.376,false,true);
   assert.notDeepEqual(model.hit,sphericalLandmarkGeometry(angle,site,id).hit);
   assert.ok(model.surfaces.length>22);
   for(let i=1;i<model.surfaces.length;i++)assert.ok(model.surfaces[i-1].depth<=model.surfaces[i].depth);
  }
 }
});

test('Orbfolk is a low open ring with two clear threshold edges, not another roof',async()=>{
 const {landmarkParts,projectLandmark}=await import('../src/landmark-state.js');
 const parts=landmarkParts('particle-lab');
 assert.ok(parts.every(p=>p.points.every(([,y])=>y<1)));
 const boundary=parts.filter(p=>p.points.some(([x,y,z])=>y>.42&&Math.hypot(x,z)>2.6));
 assert.ok(boundary.length>15);
 for(const part of boundary)for(const [x,,z] of part.points){
  assert.ok(Math.hypot(x,z)>2.6);
  assert.ok(z<2.2||Math.abs(x)>.88);
 }
 const top=projectLandmark('particle-lab',([x,y,z])=>[x,z,y]);
 assert.ok(top.some(f=>f.colour==='#9aa69e'));
});

test('ESSEC glazing details stay behind the canopy and close to the shared wall plane',async()=>{
 const {landmarkExterior}=await import('../src/landmark-state.js');
 const essec=landmarkExterior.essec,wall=essec[0],edge=wall[2]+wall[5];
 for(const pane of essec.filter(b=>['#65787b','#899c99','#37444b'].includes(b[6]))){
  assert.ok(pane[2]>=edge-1e-9&&pane[2]+pane[5]<edge+.08);
  assert.ok(pane[1]+pane[4]<=wall[1]+wall[4]);
 }
});

test('Bayes planting is grounded on both sides and never occupies the step width',async()=>{
 const {entrancePlanting,landmarkGarden}=await import('../src/landmark-state.js');
 const {STARTER_BUILDINGS,EMBEDDED_LANDMARKS,landmarkGroundPoint}=await import('../src/planet-construction.js');
 const {planetFrame}=await import('../src/particle-surface.js');
 const site=EMBEDDED_LANDMARKS.bayes,plants=entrancePlanting('bayes');
 assert.equal(plants.length,12);
 for(const {x,z} of plants){
  const i=site.steps.findIndex(end=>z<=end);
  assert.ok(i>=0&&z>=site.depth);
  assert.ok(Math.abs(x-site.door.x)>1.11+i*.24);
  assert.ok(Math.abs(Math.hypot(...landmarkGroundPoint(STARTER_BUILDINGS.bayes,x,0,z))-1)<1e-12);
 }
 const globe=planetFrame(500,STARTER_BUILDINGS.bayes.longitude-Math.PI/2,.376,false,true);
 assert.equal(landmarkGarden(globe,STARTER_BUILDINGS.bayes,'bayes',null).strokes.length,36);
});

test('only an explicitly published work gets a flower',async()=>{
 const {landmarkGarden}=await import('../src/landmark-state.js');
 const {STARTER_BUILDINGS}=await import('../src/planet-construction.js');
 const {planetFrame}=await import('../src/particle-surface.js');
 const {publishedWork}=await import('../src/resident-notes.js');
 const {FIRST_WORLD}=await import('../src/world-directory.js');
 const site=STARTER_BUILDINGS.arthera;
 const globe=planetFrame(500,site.longitude-Math.PI/2,.376,false,true);
 assert.equal(landmarkGarden(globe,site,'arthera',publishedWork(FIRST_WORLD,'draft')).flower,null);
 const flower=landmarkGarden(globe,site,'arthera',publishedWork(FIRST_WORLD,'aria-code')).flower;
 assert.equal(flower.work.exhibit.url,'https://github.com/artheras/aria-code');
});

test('workshop planter stays beside the stair and both controls keep their visual center clickable',async()=>{
 const {entrancePlanting,adjacentGardenTargets}=await import('../src/landmark-state.js');
 const {EMBEDDED_LANDMARKS}=await import('../src/planet-construction.js');
 const {door,depth}=EMBEDDED_LANDMARKS.arthera;
 const [plant]=entrancePlanting('arthera');
 assert.ok(Math.abs(plant.x-door.x)<3.1&&plant.z-depth<.75);
 for(const flower of [{x:117,y:103},{x:99,y:89},{x:88,y:105}]){
  const result=adjacentGardenTargets(flower,{left:100,top:100});
  assert.ok(result);
  const {door,flower:f}=result;
  assert.ok(Math.max(Math.abs(door.x-f.x),Math.abs(door.y-f.y))>44);
  assert.ok(Math.max(Math.abs(100-door.x),Math.abs(100-door.y))<22);
  assert.ok(Math.max(Math.abs(flower.x-f.x),Math.abs(flower.y-f.y))<22);
 }
 assert.equal(adjacentGardenTargets({x:101,y:101},{left:100,top:100}),null);
});

test('workshop walls are plumb and the retaining edge penetrates the sphere',async()=>{
 const {landmarkParts,landmarkExterior}=await import('../src/landmark-state.js');
 const {STARTER_BUILDINGS,landmarkTangentPoint,worldPoint}=await import('../src/planet-construction.js');
 const site=STARTER_BUILDINGS.arthera;
 const axis=worldPoint(site);
 const mesh=landmarkParts('arthera');
 const foundation=mesh.slice(0,16);
 for(const {points} of foundation){
  for(const i of [0,1,4,5])assert.ok(Math.hypot(...landmarkTangentPoint(site,...points[i]))<1);
  for(const i of [2,3,6,7])assert.equal(points[i][1],.24);
 }
 const [x,y,z,,h]=landmarkExterior.arthera[0];
 const base=landmarkTangentPoint(site,x,y,z),top=landmarkTangentPoint(site,x,y+h,z);
 const height=Math.hypot(...top.map((v,i)=>v-base[i]));
 top.forEach((v,i)=>assert.ok(Math.abs((v-base[i])/height-axis[i])<1e-12));
});

test('worker and resident share the reachable workshop landing',async()=>{
 const {STARTER_BUILDINGS,landmarkArrival,landmarkTangentPoint,EMBEDDED_LANDMARKS}=await import('../src/planet-construction.js');
 const {footingGroundHeight}=await import('../src/landmark-footing.js');
 const {founderFootprints,insideFootprint,routeAroundBuildings}=await import('../src/surface-navigation.js');
 const {CREW_STATIONS}=await import('../src/surface-crew.js');
 const lots=founderFootprints(),site=STARTER_BUILDINGS.arthera,spec=EMBEDDED_LANDMARKS.arthera;
 const goal=landmarkArrival('arthera'),start=landmarkTangentPoint(site,spec.door.x,footingGroundHeight(spec.door.x,6),6);
 assert.deepEqual(goal,CREW_STATIONS.arthera.point);
 assert.deepEqual(goal,lots.find(lot=>lot.id==='arthera').door);
 assert.equal(insideFootprint(goal,lots),false);
 assert.deepEqual(routeAroundBuildings(start,goal,lots),[goal]);
 assert.ok(spec.depth<spec.steps[0].end&&spec.steps.every(({end},i)=>end<(spec.steps[i+1]?.end??spec.arrival)));
});

test('workshop touch target keeps the doorway tappable beside the resident and flower',async()=>{
 const {workshopDoorTarget}=await import('../src/landmark-state.js');
 const door={x:193,y:58},shifted={x:175,y:58},avatar={x:172,y:59},flower={x:220,y:60};
 const target=workshopDoorTarget(door,shifted,avatar,flower,p=>p.y>=22&&p.x>=22);
 assert.ok(Math.abs(target.x-door.x)<22&&Math.abs(target.y-door.y)<22);
 for(const other of [avatar,flower])assert.ok(Math.max(Math.abs(target.x-other.x),Math.abs(target.y-other.y))>=22);
 assert.equal(workshopDoorTarget(door,shifted,null,flower,()=>true),shifted);
});
