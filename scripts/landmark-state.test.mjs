import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campusAnchor, rememberSurface, returnToSurface, terrainFoundation, drawCampusOnTerrain} from '../src/landmark-state.js';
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
 for(const width of [320,500,760]){
  const ridge=x=>width*.25-.6*x+.003*(x-width*.278)**2;
  const f=terrainFoundation(campusAnchor(0,width,ridge),width,ridge);
  const fills=[];
  let path=[];
  const ctx={
   beginPath(){path=[];},moveTo(...p){path.push(p);},lineTo(...p){path.push(p);},
   closePath(){},fill(){fills.push(path);},stroke(){},save(){},restore(){},
  };
  drawCampusOnTerrain(ctx,f);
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
