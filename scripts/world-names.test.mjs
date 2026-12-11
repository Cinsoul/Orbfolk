import test from 'node:test';
import assert from 'node:assert/strict';
import {worldNameKey,worldNameConflict} from '../src/world-names.js';
import {FIRST_WORLD,publicWorldAt,publicWorldLink} from '../src/world-directory.js';
import D from '../src/world-data.js';
test('public name matching ignores case, width, repeated whitespace and basic invisible formatting',()=>{
 const a={id:'tide',world:{name:'Tide Bay'}};
 assert.equal(worldNameKey('  ＴＩＤＥ\u200b\u3000   baY '),'tide bay');
 assert.equal(worldNameConflict('ＴＩＤＥ  BAY',[a]),a);
 assert.equal(worldNameConflict('tide bay',[a],'tide'),null);
 assert.equal(worldNameConflict('tid',[a]),null);
 assert.equal(worldNameConflict('\u200b',[a]),null);
 assert.equal(worldNameConflict(FIRST_WORLD.world.name,[FIRST_WORLD]),FIRST_WORLD);
});
test('local rename preserves stable identity, profile, style and objects',()=>{
 const id='sample-world-0001';
 const a=D.world({id,name:'Old world',avatar:{name:'Ada'},marks:[{id:'sample-note-00001',worldId:id,text:'First day',kind:'milestone'}]});
 const b=D.world({...a,name:'Renamed world'});
 assert.deepEqual(b,{...a,name:'Renamed world'});
 const base='https://example.com/Orbfolk/';
 assert.equal(publicWorldLink(base,FIRST_WORLD,[]),base+'?world=xindi');
 assert.equal(publicWorldAt(base+'?world=xindi',[]),FIRST_WORLD);
});
