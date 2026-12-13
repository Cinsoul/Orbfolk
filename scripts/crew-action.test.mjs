import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crewAction,crewMember,crewTask} from '../src/crew-action.js';
import {surfaceCrew} from '../src/surface-crew.js';
test('worker card exposes only the next role-specific action',()=>{
 const item={sha:'a'.repeat(40)},delivery={title:'A draft'};
 assert.equal(crewAction('rivet',{phase:'idle'},'roaming'),'assign');
 assert.equal(crewAction('rivet',{phase:'idle'},'heading'),'progress');
 assert.equal(crewAction('rivet',{phase:'review',item},'roaming'),'source');
 assert.equal(crewAction('rivet',{phase:'stale',item},'roaming'),'recheck');
 for(const [state,action] of [[{},'waiting'],[{item},'import'],[{phase:'review',item,delivery},'approve'],[{phase:'accepted',item,delivery},'showcase'],[{phase:'exhibit',item,delivery},'result']])
  assert.equal(crewAction('frame',state,'roaming'),action);
});
test('custom names, responsibilities, uniforms, task and visible destinations are validated',()=>{
 assert.deepEqual(crewMember({name:' Echo ',role:'Curator',uniform:'moss'}),{name:'Echo',role:'Curator',uniform:'moss'});
 assert.equal(crewMember({name:'<Echo>',role:'Curator',uniform:'moss'}),null);
 assert.equal(crewMember({name:'Echo',role:'',uniform:'moss'}),null);
 const options=[{id:'gallery',label:'Gallery'}];
 assert.deepEqual(crewTask('Set out demo','gallery',options),{title:'Set out demo',placeId:'gallery',place:'Gallery'});
 assert.equal(crewTask('Set out demo','removed-plot',options),null);
});
test('custom workers only move in the selected world and can reach their own destination',()=>{
 const crew=surfaceCrew(),worker=crew.add('echo',{name:'Echo',role:'Curator',uniform:'moss',worldId:'world-1'},0);
 let calls=0;assert.ok(crew.assign('echo',{point:[0,-1,0],label:'Gallery'},()=>calls++));
 crew.advance(100,true,w=>w.worldId==='other');assert.equal(calls,0);
 crew.advance(100,true,w=>w.worldId==='world-1');assert.equal(calls,1);
 assert.equal(worker.state,'working');assert.equal(crew.finish('echo'),true);assert.equal(worker.state,'roaming');
});
