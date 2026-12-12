import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parsePlanetPack,communityWorld,publishedPack,packSubmissionTarget} from '../src/registry.mjs';
import {publicCharacter} from '../src/world-zones.js';
import {publicWorldLink} from '../src/world-directory.js';
const sample=readFileSync(new URL('../community/examples/diy-planet.json',import.meta.url),'utf8');
test('DIY pack uses standard public cards, display names and stable plot positions',()=>{
 const old=parsePlanetPack(sample,'quiet-harbor.json');
 assert.deepEqual(communityWorld(old).marks.map(m=>m.building.plot),[0,3]);
 const edit=JSON.parse(sample);edit.world.name='Outer Harbor';edit.world.buildings[0].plot=2;
 const updated=parsePlanetPack(JSON.stringify(edit),'quiet-harbor.json');
 assert.deepEqual(communityWorld(updated).marks.map(m=>m.building.plot),[2,3]);
 assert.equal(publicWorldLink('https://example.test/Orbfolk/',old,[old]),publicWorldLink('https://example.test/Orbfolk/',updated,[updated]));
});
test('DIY configs are bounded data with no code, remote assets, unknown keys or collisions',()=>{
 const invalid=[
  p=>p.world.buildings[0].plot=3,
  p=>p.world.buildings[0].floors=9,
  p=>p.world.buildings[0].asset='https://example.test/a.glb',
  p=>p.world.buildings[0].name='<a>',
  p=>p.world.style.shader='shader',
  p=>p.world.buildings[1].plot=-1
 ];
 invalid.forEach(change=>{const pack=JSON.parse(sample);change(pack);assert.throws(()=>parsePlanetPack(JSON.stringify(pack)));});
 assert.throws(()=>parsePlanetPack(sample,'other-id.json'),/filename/);
 assert.throws(()=>parsePlanetPack(sample+'界'.repeat(1500)),/4 KiB/);
});
test('public export never selects private notes, archived buildings or unselected plots',()=>{
 const p=parsePlanetPack(sample);
 const w=communityWorld(p);
 w.marks[0].details='private note';w.marks[0].author='private owner';
 w.marks[1].archived=true;
 assert.equal(publicCharacter(w,p.id).world.buildings,undefined);
 const exported=publicCharacter(w,p.id,{buildingIds:w.marks.map(m=>m.id)});
 assert.deepEqual(exported.world.buildings,[p.world.buildings[0]]);
 assert.doesNotMatch(JSON.stringify(exported),/private note|private owner|Signal tower/);
 assert.doesNotThrow(()=>parsePlanetPack(JSON.stringify(exported)));
});

test('loads only an exact public ID and binds the edit to its GitHub filename',()=>{
 const current=parsePlanetPack(sample);
 assert.equal(publishedPack('@QUIET-HARBOR',[current]).id,current.id);
 for(const value of ['quiet','xindi','quiet-harbor/..','Quiet Harbor'])assert.equal(publishedPack(value,[current]),null);
 assert.deepEqual(packSubmissionTarget({...current,world:{...current.world,name:'New Harbor'}},current.id,[current]),
   {path:'community/characters/quiet-harbor.json',existing:true});
 assert.throws(()=>packSubmissionTarget({...current,id:'another-world'},current.id,[current]),/Keep the original ID/);
 assert.deepEqual(packSubmissionTarget({...current,id:'another-world'},null,[current]),{path:'community/characters/another-world.json',existing:false});
});
