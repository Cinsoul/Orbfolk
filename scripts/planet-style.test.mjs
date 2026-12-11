import test from 'node:test';
import assert from 'node:assert/strict';
import D from '../src/world-data.js';
import {planetStyle,planetPresets,auroraStyle,importPlanetStyle,styleBrief} from '../src/planet-style.js';
import {planetFrame,makeSurface,paintStyle} from '../src/particle-surface.js';
import {publicCharacter,visitSnapshot} from '../src/world-zones.js';
import {checkCharacter} from '../src/registry.mjs';
const base={id:'world-0000001',name:'First world',theme:'tide',rule:'orbit',avatar:{name:'Example',bio:'Private biography'},marks:[
 {id:'building-0001',worldId:'world-0000001',kind:'creation',text:'Workshop',building:{style:'studio',colour:'natural',floors:1,plot:1,heading:0}}
]};
test('AI style accepts known numbers and colors only, not code, links or extra fields',()=>{
 const parsed=importPlanetStyle(JSON.stringify(auroraStyle));
 assert.deepEqual(parsed,auroraStyle);
 for(const patch of [{brightness:4},{size:'1'},{seed:-1},{colors:['url(https://example.com)']},{code:'while(true){}'},{version:2},{shape:'mesh'}]){
  assert.throws(()=>importPlanetStyle(JSON.stringify({...auroraStyle,...patch})));
 }
 assert.throws(()=>importPlanetStyle(' '.repeat(4097)),/4 KB/);
 assert.throws(()=>importPlanetStyle('{"__proto__":{"x":1}}'),/style template/);
 assert.throws(()=>importPlanetStyle('not json'),/valid JSON/);
 assert.doesNotMatch(styleBrief(parsed),/Private biography|Workshop|world-0000001/);
});
test('style changes preserve the building and avatar; old drafts still load',()=>{
 const ordinary=D.world(base);
 assert.ok(!Object.hasOwn(ordinary,'style'));
 const applied=D.world({...base,style:auroraStyle,previousStyle:null});
 assert.deepEqual(applied.style,auroraStyle);
 assert.deepEqual(applied.marks,ordinary.marks);
 assert.deepEqual(applied.avatar,ordinary.avatar);
 const undone=D.world({...applied,style:applied.previousStyle,previousStyle:applied.style});
 assert.deepEqual(undone.previousStyle,auroraStyle);
 assert.ok(!Object.hasOwn(undone,'style'));
});
test('visit and reviewed public export preserve appearance, never its private history',()=>{
 const owned=D.world({...base,style:auroraStyle,previousStyle:planetPresets.tide});
 const visit=visitSnapshot(owned);
 const pub=checkCharacter(publicCharacter(owned,'example-world'));
 assert.deepEqual(pub.world.style,auroraStyle);
 assert.deepEqual(D.file({version:1,kind:'visit',world:{...visit,previousStyle:owned.previousStyle}}).world,visit);
 assert.ok(!Object.hasOwn(visit,'previousStyle'));
 assert.ok(!Object.hasOwn(pub.world,'previousStyle'));
 assert.equal(pub.bio,'');
 assert.throws(()=>checkCharacter({...pub,world:{...pub.world,style:{...auroraStyle,script:'x'}}}),/style template/);
});
test('rendered marks are stable at the same phase and distinct across style presets',()=>{
 function draws(style){
  const calls=[];
  const ctx={beginPath(){},moveTo(){},arc(...args){calls.push([args[0],args[1],args[2]]);},fill(){calls.push(this.fillStyle,this.globalAlpha);}};
  paintStyle(ctx,makeSurface(1200,style.seed),planetFrame(320,.5,.376,true),style,{phase:.5});
  assert.equal(ctx.globalAlpha,1);
  return calls;
 }
 for(const style of [...Object.values(planetPresets),auroraStyle]){
  const settled=planetStyle(style);
  assert.ok(draws(settled).length>20);
  assert.deepEqual(draws(settled),draws(settled));
 }
 assert.notDeepEqual(draws(planetPresets.quiet),draws(planetPresets.ember));
});
