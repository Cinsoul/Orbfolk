import {CHAPTER_LANDMARKS,LANDMARKS,routeStop} from '../src/landmark-route.js';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campusAnchor, rememberSurface, returnToSurface, terrainFoundation, drawCampusOnTerrain, workshopGuideAnchor} from '../src/landmark-state.js';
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
 for(const id of Object.keys(LANDMARKS)) for(const width of [320,500,760]){
  const ridge=x=>width*.25-.6*x+.003*(x-width*.278)**2;
  const f=terrainFoundation(campusAnchor(0,width,ridge),width,ridge);
  const fills=[];
  let path=[];
  const ctx={
   beginPath(){path=[];},moveTo(...p){path.push(p);},lineTo(...p){path.push(p);},
   closePath(){},fill(){fills.push(path);},stroke(){},save(){},restore(){},
  };
  drawCampusOnTerrain(ctx,f,id);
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

test('the workshop guide tracks the visible foundation and does not leave the touch-safe arc',()=>{
 const f={originX:160,deckY:119,width:42};
 const a=workshopGuideAnchor(f,320), mirrored=workshopGuideAnchor(f,320,true);
 assert.equal(a.x,209);assert.equal(a.y,101);
 assert.equal(mirrored.x,111);
 assert.equal(workshopGuideAnchor({...f,originX:285},320).x,236);
 assert.equal(workshopGuideAnchor(null,320),null);
 assert.equal(workshopGuideAnchor({...f,deckY:32},320).y,24);
 assert.equal(workshopGuideAnchor({...f,deckY:12},320),null);
 assert.equal(workshopGuideAnchor({...f,width:Infinity},320),null);
});
