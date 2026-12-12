import test from 'node:test';
import assert from 'node:assert/strict';
import {exhibitSpec,exhibitSource,FEATURED_EXHIBIT} from '../src/exhibit.js';
import WorldData from '../src/world-data.js';
import {visitSnapshot,publicCharacter} from '../src/world-zones.js';
import {checkCharacter,communityWorld,parsePlanetPack} from '../src/registry.mjs';

test('featured works distinguish source and validate plain-text, bounded HTTPS links',()=>{
 assert.deepEqual(exhibitSpec(FEATURED_EXHIBIT),FEATURED_EXHIBIT);
 assert.equal(exhibitSource(FEATURED_EXHIBIT.url).kind,'GitHub project');
 assert.equal(exhibitSource('https://youtu.be/example').kind,'YouTube demo');
 assert.equal(exhibitSource('https://youtube.com.example.org/').kind,'Website');
 for(const url of ['','http://example.org','javascript:void(0)','//example.org','https://user:pw@example.org/','https://example.org:8000/','https://localhost','https://example.org/a b']){
   assert.equal(exhibitSpec({...FEATURED_EXHIBIT,url}),null);
 }
 assert.equal(exhibitSpec({...FEATURED_EXHIBIT,title:'<h1>'}),null);
 assert.equal(exhibitSpec({...FEATURED_EXHIBIT,description:'a'.repeat(141)}),null);
 assert.equal(exhibitSpec({...FEATURED_EXHIBIT,privateNotes:'remove'}),null);
});
const wid='abcdefghijkl', mid='mnopqrstuvwx', building={style:'gallery',colour:'sand',plot:0,floors:2,heading:0};
const w=WorldData.world({id:wid,name:'Example World',avatar:{name:'Builder'},marks:[{
 id:mid,worldId:wid,text:'Gallery',details:'Private building story',kind:'creation',building,exhibit:FEATURED_EXHIBIT
}]});
test('only work explicitly attached to a selected public building is exported',()=>{
 assert.deepEqual(w.marks[0].exhibit,FEATURED_EXHIBIT);
 assert.equal(publicCharacter(w,'example',{exhibitIds:[mid]}).world.buildings,undefined);
 assert.equal(publicCharacter(w,'example',{buildingIds:[mid]}).world.buildings[0].exhibit,undefined);
 assert.equal(visitSnapshot(w,{items:[mid]}).marks[0].exhibit,undefined);
 const pack=publicCharacter(w,'example',{buildingIds:[mid],exhibitIds:[mid]});
 assert.doesNotMatch(JSON.stringify(pack),/Private building story/);
 const checked=parsePlanetPack(JSON.stringify(pack),'example.json');
 assert.deepEqual(communityWorld(checked).marks[0].exhibit,FEATURED_EXHIBIT);
 pack.world.buildings[0].exhibit.url='javascript:void(0)';
 assert.throws(()=>checkCharacter(pack),/valid HTTPS/);
});
