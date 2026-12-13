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
   const [x,y]=g.project(...(shape.obstacle?landmarkTangentPoint:landmarkGroundPoint)(site,shape.door.x,shape.door.y,shape.door.z));
   assert.deepEqual(model.hit,{left:x,top:y});
   assert.ok(x>=model.bounds.left&&x<=model.bounds.right&&y>=model.bounds.top&&y<=model.bounds.bottom);
   const angle=planetFrame(size,turn+.43,.376,false,true);
   assert.notDeepEqual(model.hit,sphericalLandmarkGeometry(angle,site,id).hit);
   assert.ok(model.surfaces.length>22);
   for(let i=1;i<model.surfaces.length;i++)assert.ok(model.surfaces[i-1].depth<=model.surfaces[i].depth);
  }
 }
});

test('Orbfolk plaza keeps two openings, a buried circular floor, and a reachable threshold',async()=>{
 const {landmarkParts,projectLandmark}=await import('../src/landmark-state.js');
 const {STARTER_BUILDINGS,EMBEDDED_LANDMARKS,landmarkArrival,landmarkTangentPoint}=await import('../src/planet-construction.js');
 const {footingGroundHeight}=await import('../src/landmark-footing.js');
 const {founderFootprints,routeAroundBuildings}=await import('../src/surface-navigation.js');
 const parts=landmarkParts('particle-lab'),site=STARTER_BUILDINGS['particle-lab'],spec=EMBEDDED_LANDMARKS['particle-lab'];
 assert.ok(parts.every(p=>p.points.every(([,y])=>y<.6)));
 const benches=parts.filter(p=>p.points.some(([,y])=>y>.33));
 assert.ok(benches.length>20);
 for(const part of benches)for(const [x,,z] of part.points)
   assert.ok(Math.hypot(x,z)>3&&Math.abs(x)>1.24);
 for(const part of parts.filter(p=>p.colour==='#666b67'||p.colour==='#8f958b'))
   for(const i of [0,1,4,5])assert.ok(Math.hypot(...landmarkTangentPoint(site,...part.points[i]))<1);
 const exposed=projectLandmark('particle-lab',([x,y,z])=>[x,z,y]);
 assert.ok(exposed.some(f=>f.colour==='#d9dfd4'));
 const goal=landmarkArrival('particle-lab'), lots=founderFootprints(),z=spec.arrival+.55;
 assert.deepEqual(goal,lots.find(l=>l.id==='particle-lab').door);
 assert.deepEqual(routeAroundBuildings(landmarkTangentPoint(site,0,footingGroundHeight(0,z),z),goal,lots),[goal]);
});

test('ESSEC glazing details stay behind the canopy and close to the shared wall plane',async()=>{
 const {landmarkExterior}=await import('../src/landmark-state.js');
 const essec=landmarkExterior.essec,wall=essec[0],edge=wall[2]+wall[5];
 const panes=essec.filter(b=>['#596f75','#647f84'].includes(b[6]));
 const canopy=essec.find(b=>b[6]==='#efeee4');
 assert.equal(panes.length,5);
 assert.ok(canopy[3]>essec.filter(b=>b[6]===wall[6]).reduce((width,b)=>width+b[3],0));
 assert.ok(canopy[2]+canopy[5]-edge>.9);
 for(const pane of panes){
  assert.ok(pane[2]>=edge-1e-9&&pane[2]+pane[5]<edge+.19);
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
  const i=site.steps.findIndex(({end})=>z<=end);
  assert.ok(i>=0&&z>=site.depth);
  assert.ok(Math.abs(x-site.door.x)>site.steps[i].half);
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


test('ESSEC has a walkable approach and the canopy stays planar above the curved skirt',async()=>{
 const {STARTER_BUILDINGS,EMBEDDED_LANDMARKS,landmarkArrival,landmarkTangentPoint}=await import('../src/planet-construction.js');
 const {landmarkExterior,landmarkParts}=await import('../src/landmark-state.js');
 const {footingGroundHeight}=await import('../src/landmark-footing.js');
 const {founderFootprints,insideFootprint,routeAroundBuildings}=await import('../src/surface-navigation.js');
 const site=STARTER_BUILDINGS.essec,spec=EMBEDDED_LANDMARKS.essec,goal=landmarkArrival('essec');
 const lots=founderFootprints();
 assert.deepEqual(goal,lots.find(lot=>lot.id==='essec').door);
 assert.equal(insideFootprint(goal,lots),false);
 const x=spec.door.x,z=spec.apron.end+.25;
 assert.deepEqual(routeAroundBuildings(landmarkTangentPoint(site,x,footingGroundHeight(x,z),z),goal,lots),[goal]);
 assert.ok(spec.steps.every((t,i)=>t.end<(spec.steps[i+1]?.end??spec.arrival)));
 const canopy=landmarkExterior.essec.find(b=>b[6]==='#efeee4');
 const roof=landmarkParts('essec').find(p=>p.colour===canopy[6]);
 assert.deepEqual([...new Set(roof.points.map(([,y])=>y))],[canopy[1],canopy[1]+canopy[4]]);
 for(const p of landmarkParts('essec').slice(0,16))for(const i of [0,1,4,5])
   assert.ok(Math.hypot(...landmarkTangentPoint(site,...p.points[i]))<1);
});


test('Bayes keeps the deep door aligned with all three steps and the walkable forecourt',async()=>{
 const {STARTER_BUILDINGS,EMBEDDED_LANDMARKS,landmarkArrival,landmarkTangentPoint}=await import('../src/planet-construction.js');
 const {landmarkExterior,landmarkParts}=await import('../src/landmark-state.js');
 const {footingGroundHeight}=await import('../src/landmark-footing.js');
 const {founderFootprints,insideFootprint,routeAroundBuildings}=await import('../src/surface-navigation.js');
 const site=STARTER_BUILDINGS.bayes, spec=EMBEDDED_LANDMARKS.bayes, door=landmarkArrival('bayes');
 const lots=founderFootprints();
 assert.equal(spec.steps.length,3);
 assert.deepEqual(lots.find(lot=>lot.id==='bayes').door,door);
 assert.equal(insideFootprint(door,lots),false);
 const x=spec.door.x,z=spec.apron.end+.2;
 assert.deepEqual(routeAroundBuildings(landmarkTangentPoint(site,x,footingGroundHeight(x,z),z),door,lots),[door]);
 const [left,right,glass]=landmarkExterior.bayes;
 assert.ok(left[0]+left[3]<x&&right[0]>x);
 assert.ok(glass[2]+glass[5]<spec.door.z);
 for(const p of landmarkParts('bayes').slice(0,16))for(const i of [0,1,4,5])
  assert.ok(Math.hypot(...landmarkTangentPoint(site,...p.points[i]))<1);
});


test('a roaming worker beside a campus door does not take its tap point',async()=>{
 const {campusDoorTarget}=await import('../src/landmark-state.js');
 const door={x:160,y:73},worker={x:165,y:85},resident={x:183,y:53};
 const target=campusDoorTarget(door,[worker,resident],()=>true);
 assert.ok(target);
 assert.ok(Math.max(Math.abs(target.x-door.x),Math.abs(target.y-door.y))<22);
 for(const p of [worker,resident])assert.ok(Math.max(Math.abs(target.x-p.x),Math.abs(target.y-p.y))>=22);
});


test('a tall resident can leave a distinct campus tap on desktop even at the same landing',async()=>{
 const {campusDoorTarget}=await import('../src/landmark-state.js');
 const door={x:400,y:110},resident={x:398,y:116,halfWidth:40,halfHeight:54};
 const target=campusDoorTarget(door,[resident],()=>true);
 assert.ok(target);
 assert.ok(Math.max(Math.abs(target.x-resident.x),Math.abs(target.y-resident.y))>=22);
 assert.ok(Math.max(Math.abs(target.x-door.x),Math.abs(target.y-door.y))<22);
});


test('workshop door and bloom stay distinct near a roaming worker during rotation',async()=>{
 const {campusDoorTarget,adjacentGardenTargets}=await import('../src/landmark-state.js');
 const door={x:180,y:70},flower={x:213,y:71},worker={x:176,y:95};
 const placements=adjacentGardenTargets(flower,{left:door.x,top:door.y});
 const target=campusDoorTarget(door,[worker,placements.flower],()=>true,placements.door);
 assert.ok(target);
 for(const obstacle of [worker,placements.flower])
  assert.ok(Math.max(Math.abs(target.x-obstacle.x),Math.abs(target.y-obstacle.y))>=22.5);
 assert.ok(Math.max(Math.abs(target.x-door.x),Math.abs(target.y-door.y))<22);
});


test('ESSEC has a genuine portal and the workspace roof has more than one height',async()=>{
 const {landmarkExterior}=await import('../src/landmark-state.js');
 const specs=landmarkExterior.essec,canopy=specs.find(b=>b[6]==='#efeee4');
 const outerGlass=specs.filter(b=>['#596f75','#647f84'].includes(b[6]));
 const innerGlass=specs.filter(b=>['#748e91','#809b9d'].includes(b[6]));
 assert.equal(innerGlass.length,2);
 assert.ok(innerGlass.every(b=>b[2]+b[5]+.48<outerGlass[0][2]));
 assert.ok(outerGlass.every(b=>canopy[2]+canopy[5]>b[2]+b[5]));
 const shop=landmarkExterior.arthera;
 assert.ok(shop.some(b=>b[1]+b[4]>3.5));
 assert.ok(shop.some(b=>b[0]>0&&b[1]===2.43&&b[1]+b[4]<2.7));
});


test('ESSEC side corridor remains see-through and its terrace meets the ground beyond the footprint',async()=>{
 const {ESSEC_SIDE_APPROACH:a,landmarkExterior,landmarkParts}=await import('../src/landmark-state.js');
 const {STARTER_BUILDINGS,EMBEDDED_LANDMARKS,landmarkTangentPoint}=await import('../src/planet-construction.js');
 const {footingGroundHeight}=await import('../src/landmark-footing.js');
 const {founderFootprints,insideFootprint,routeAroundBuildings}=await import('../src/surface-navigation.js');
 const site=STARTER_BUILDINGS.essec,deck=EMBEDDED_LANDMARKS.essec.deck;
 // A sightline runs the full length through the roofed strip and between posts.
 for(const [x,y,,w,h] of landmarkExterior.essec)
  assert.ok(!(x<3.85&&x+w>3.85&&y<.87&&y+h>.87));
 const terrace=landmarkParts('essec').filter(p=>['#797e75','#92978a','#a7a89b'].includes(p.colour));
 assert.equal(terrace.length,20);
 const vertices=terrace.flatMap(p=>p.points);
 assert.ok(vertices.some(([x,y])=>x===a.start&&Math.abs(y-deck)<1e-12));
 const outer=terrace.slice(-4).flatMap(p=>[p.points[2],p.points[6]]);
 assert.ok(outer.some(([x])=>x<a.end-.3)&&outer.some(([x])=>Math.abs(x-a.end)<1e-10));
 assert.ok(Math.max(...outer.map(p=>p[2]))-Math.min(...outer.map(p=>p[2]))<(a.front-a.back)*.5);
 for(const [x,y,z] of outer)
  assert.ok(Math.abs(Math.hypot(...landmarkTangentPoint(site,x,y,z))-1)<1e-12);
 const west=landmarkExterior.essec.filter(([x,,, ,,,colour])=>x<-4.40&&['#627c83','#78969c'].includes(colour));
 const piers=landmarkExterior.essec.filter(([x,, ,,,,colour])=>x===-4.61&&colour==='#d5d4c6');
 assert.equal(west.length,3);assert.equal(piers.length,4);
 for(const [x,y] of piers){assert.equal(y,deck);assert.ok(west.every(([glass])=>x<glass));}
 const lots=founderFootprints(), z=.45;
 const toPoint=x=>landmarkTangentPoint(site,x,footingGroundHeight(x,z),z);
 const approach=toPoint(a.end);
 assert.equal(insideFootprint(approach,lots),false);
 assert.deepEqual(routeAroundBuildings(toPoint(a.end+.6),approach,lots),[approach]);
});

test('ESSEC base stays clear of the viewport fade throughout its close-up',async()=>{
 const {planetFrame,corridorLensStrength}=await import('../src/particle-surface.js');
 const {sphericalLandmarkGeometry}=await import('../src/landmark-state.js');
 const {STARTER_BUILDINGS}=await import('../src/planet-construction.js');
 const site=STARTER_BUILDINGS.essec;
 for(const width of [320,390,740])for(let p=-6;p<=6;p++){
  const turn=site.longitude-Math.PI/2+.40+p/10;
  const frame=planetFrame(width,turn,.376,false,true,corridorLensStrength(turn,site.longitude,true));
  const mesh=sphericalLandmarkGeometry(frame,site,'essec');
  assert.ok(mesh.bounds.top>0&&mesh.bounds.bottom<width*.466);
 }
});

test('spherical ESSEC paints the exposed treads and landing over the contact seam',async()=>{
 const {planetFrame,corridorLensStrength}=await import('../src/particle-surface.js');
 const {sphericalLandmarkGeometry}=await import('../src/landmark-state.js');
 const {STARTER_BUILDINGS,EMBEDDED_LANDMARKS,landmarkTangentPoint}=await import('../src/planet-construction.js');
 const site=STARTER_BUILDINGS.essec, model=EMBEDDED_LANDMARKS.essec;
 const contains=(poly,[x,y])=>poly.every(([px,py],i)=>{
  const [nx,ny]=poly[(i+1)%poly.length];
  return (nx-px)*(y-py)-(ny-py)*(x-px)>=-1e-8;
 });
 for(const size of [320,390,740])for(const a of [.18,.4,.62]){
  const turn=site.longitude-Math.PI/2+a;
  const frame=planetFrame(size,turn,.376,false,true,corridorLensStrength(turn,site.longitude,true));
  const mesh=sphericalLandmarkGeometry(frame,site,'essec');
  let from=model.depth;
  for(const layer of [...model.steps,model.apron]){
   for(const fraction of [.12,.43,.72,.91]){
    const sample=frame.project(...landmarkTangentPoint(site,model.door.x+.29,layer.top,from+(layer.end-from)*fraction));
    assert.ok(mesh.surfaces.some(face=>(layer.pavers?.colors??[layer.color]).includes(face.colour)&&contains(face.poly,sample)),
     'the top of each solid stair and its landing must render on the globe');
   }
   from=layer.end;
  }
 }
});

test('ESSEC rear has recessed glazing over a continuous rooted sill without blocking its side passage',async()=>{
 const {landmarkExterior,landmarkParts,projectLandmark}=await import('../src/landmark-state.js');
 const {EMBEDDED_LANDMARKS}=await import('../src/planet-construction.js');
 const spec=EMBEDDED_LANDMARKS.essec;
 const back=landmarkExterior.essec;
 const glass=back.filter(([,y,z,,,,colour])=>y===.429&&z===-1.423&&['#7d979d','#6f8a93'].includes(colour));
 const jambs=back.filter(([,y,z,,,,colour])=>y===spec.deck&&z===-1.666&&colour==='#c1c4b7');
 assert.equal(glass.length,6);assert.equal(jambs.length,7);
 assert.ok(glass.every(([x,y,z,w,h],i)=>x>=jambs[i][0]+jambs[i][3]&&x+w<=jambs[i+1][0]+1e-8&&
   y>spec.deck&&y+h<jambs[i][1]+jambs[i][4]&&z>jambs[i][2]));
 const sill=landmarkParts('essec').find(p=>p.colour==='#b2b6a9');
 assert.ok(sill.points.every(([x,y,z])=>Math.abs(x)<=spec.width&&y>=spec.deck&&z>=spec.back));
 const rear=projectLandmark('essec',([x,y,z])=>[-x,-y,-z]);
 assert.equal(rear.filter(f=>f.colour==='#4e5e61'||f.colour==='#45565b').length,6);
});

test('Bayes and Arthera use distinct rear elevations and retain their entrance footprints',async()=>{
 const {landmarkExterior,projectLandmark}=await import('../src/landmark-state.js');
 const {EMBEDDED_LANDMARKS,landmarkArrival}=await import('../src/planet-construction.js');
 const {founderFootprints,insideFootprint}=await import('../src/surface-navigation.js');
 const rear=([x,y,z])=>[-x,-y,-z];
 for(const [id,cladding] of [['bayes','#bda489'],['arthera','#879086']]){
  const spec=EMBEDDED_LANDMARKS[id],parts=landmarkExterior[id].filter(p=>p[6]===cladding);
  assert.ok(parts.length>=4&&parts.every(([x,y,z,w,h,d])=>x>=-spec.width&&x+w<=spec.width&&z+d<0&&y>=spec.deck));
  const color='#'+cladding.slice(1).match(/../g).map(c=>Math.round(parseInt(c,16)*.62).toString(16).padStart(2,'0')).join('');
  assert.ok(projectLandmark(id,rear).some(f=>f.colour===color));
  assert.equal(insideFootprint(landmarkArrival(id),founderFootprints()),false);
 }
});

test('Orbfolk medallion stays flush to the plaza and the rear approach stays open',async()=>{
 const {landmarkParts}=await import('../src/landmark-state.js');
 const {footingGroundHeight}=await import('../src/landmark-footing.js');
 const parts=landmarkParts('particle-lab');
 const medallion=parts.filter(p=>['#a2a79a','#8a9287'].includes(p.colour));
 assert.equal(medallion.length,36);
 for(const tile of medallion)for(const i of [2,3,6,7])assert.equal(tile.points[i][1],.068);
 const landings=parts.filter(p=>p.colour==='#8f958b');
 assert.equal(landings.length,2);
 for(const tile of landings)for(const i of [0,1,4,5]){
  const [x,y,z]=tile.points[i];assert.ok(y<footingGroundHeight(x,z));
 }
 assert.ok(parts.filter(p=>p.points.some(([,y])=>y>.33)).every(p=>p.points.every(([x])=>Math.abs(x)>1.24)));
});

test('founder chronology stays independent of orbit order and holds one stable visible chapter',async()=>{
 const {FOUNDER_CHAPTERS,featuredFounderChapter}=await import('../src/landmark-route.js');
 assert.deepEqual(Object.values(FOUNDER_CHAPTERS).map(c=>c.date),['2022','2024','May–Dec 2025','Now']);
 const b=(id,x)=>({id,view:{x}});
 const candidates=[b('bayes',160),b('essec',210)];
 assert.equal(featuredFounderChapter(candidates,200,400,null),'essec');
 assert.equal(featuredFounderChapter([b('bayes',171),b('essec',211)],195,390,'bayes'),'bayes');
 assert.equal(featuredFounderChapter([b('essec',211)],195,390,'bayes'),'essec');
 assert.equal(featuredFounderChapter([b('private-landmark',195)],195,390,'bayes'),null);
 assert.equal(featuredFounderChapter([],195,390,'arthera'),null);
});

test('an entrance plaque avoids the landmark, actors, and viewport edges',async()=>{
 const {founderPlaquePosition}=await import('../src/landmark-route.js');
 const anchor={x:216,y:72},model={left:148,right:219,top:43,bottom:91},actor={left:227,right:250,top:82,bottom:115};
 const p=founderPlaquePosition(anchor,390,86,[model,actor]);
 assert.ok(p&&p.top>91&&p.top+20<195);
 assert.ok(p.left>=5&&p.left+86<=385);
 assert.equal(founderPlaquePosition(anchor,390,86,[{left:0,right:390,top:0,bottom:195}]),null);
});
