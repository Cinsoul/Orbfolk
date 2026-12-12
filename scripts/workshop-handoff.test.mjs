import {test} from 'node:test';
import assert from 'node:assert/strict';
import {workshopHandoff} from '../src/workshop-handoff.js';
test('one sample progresses through the two workers, then needs a person’s decision',()=>{
 const flow=workshopHandoff();
 assert.equal(flow.item,null);assert.equal(flow.decide(true),false);assert.equal(flow.progress('eyes'),false);
 assert.equal(flow.beginSample(),true);assert.equal(flow.beginSample(),false);
 assert.deepEqual(flow.item,{id:'particle-demo@1',title:'Particle workshop handoff',source:'Bundled example',revision:'Demo v1'});
 for(const phase of ['eyes','turn','confirm','review']) {assert.equal(flow.progress(phase),true);assert.equal(flow.phase,phase);}
 assert.equal(flow.progress('turn'),false);
 assert.equal(flow.decide(true),true);assert.equal(flow.phase,'accepted');
 assert.equal(flow.decide(false),false);assert.equal(flow.beginSample(),false);
});
test('reduced motion can skip expression; requesting revision does not accept or create another work item',()=>{
 const flow=workshopHandoff();flow.beginSample();
 assert.equal(flow.progress('review'),true);assert.equal(flow.decide(false),true);
 assert.equal(flow.phase,'returned');assert.equal(flow.beginSample(),false);
 flow.reset();assert.equal(flow.phase,'idle');assert.equal(flow.item,null);assert.equal(flow.beginSample(),true);
});
test('reset invalidates motion progress until another sample is explicitly started',()=>{
 const flow=workshopHandoff();flow.beginSample();flow.progress('eyes');flow.reset();
 assert.equal(flow.progress('review'),false);assert.equal(flow.decide(true),false);assert.equal(flow.item,null);
});

test('revision can be routed to either worker without inventing a new source',()=>{
 for(const worker of ['frame','rivet']){
  const h=workshopHandoff();assert.equal(h.returnTo(worker),false);
  assert.equal(h.beginSample(),true);h.progress('review');const source=h.item;
  assert.equal(h.returnTo('unknown'),false);
  assert.equal(h.returnTo(worker),true);assert.equal(h.returnedTo,worker);
  assert.equal(h.phase,'returned');assert.equal(h.item,source);assert.equal(h.exhibit(),false);
  h.reset();assert.equal(h.returnedTo,null);
 }
});
