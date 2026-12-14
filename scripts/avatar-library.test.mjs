import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {STARTERS,TURN_FRAMES,VIEW_W,VIEW_H,viewCell} from '../src/avatar-library.js';

test('turntable indexes all twelve directions, including the four orthographic contours',()=>{
 assert.deepEqual([0,3,6,9].map(n=>viewCell(n).degrees),[0,90,180,270]);
 assert.deepEqual(viewCell(12),viewCell(0));
 assert.equal(viewCell(-1).degrees,330);
 assert.equal(viewCell(NaN).index,0);
 const cells=Array.from({length:TURN_FRAMES},(_,i)=>viewCell(i));
 assert.equal(new Set(cells.map(c=>c.x+':'+c.y)).size,12);
 assert.ok(cells.every(c=>c.x<VIEW_W*4&&c.y<VIEW_H*3));
});
test('all starter renders are bundled atlas images, not remote network requests',async()=>{
 for(const model of Object.keys(STARTERS)){
  const image=await readFile(new URL('../src/assets/avatar-library/'+model+'.webp',import.meta.url));
  assert.equal(image.toString('ascii',0,4),'RIFF');
  assert.equal(image.toString('ascii',8,12),'WEBP');
  assert.ok(image.byteLength<85_000&&image.byteLength>2_000);
  assert.equal(image.toString('ascii',12,16),'VP8X');
  assert.equal(image.readUIntLE(24,3)+1,VIEW_W*4);
  assert.equal(image.readUIntLE(27,3)+1,VIEW_H*3);
 }
});

test('wearable starters use distinct geometry from the front, side and back',async()=>{
 const {explorerParts,explorerFaces}=await import('../src/studio-explorer.js');
 const ids=Object.keys(STARTERS);
 for(const yaw of [0,Math.PI/2,Math.PI]){
  assert.equal(new Set(ids.map(silhouette=>JSON.stringify(explorerFaces({silhouette},yaw)))).size,3);
 }
 for(const silhouette of ids){
  const parts=explorerParts({silhouette});
  assert.equal(parts.filter(p=>p.limb==='boot'&&p.y===0).length,2);
  assert.equal(parts.filter(p=>p.limb==='arm').length,4);
 }
});

test('silhouette is optional for existing worlds and validated for new public records',async()=>{
 const {checkCharacter}=await import('../src/registry.mjs'),{appearance,publicCharacter}=await import('../src/world-zones.js');
 const make=look=>publicCharacter({avatar:{name:'Tester',outfit:'moss',appearance:look,links:[]},name:'Garden',theme:'snow',rule:'orbit'},'world-test');
 assert.equal(Object.hasOwn(appearance({hair:'crop'}),'silhouette'),false);
 assert.equal(checkCharacter(make({silhouette:'relay'})).appearance.silhouette,'relay');
 const record=make({});record.appearance.silhouette='unknown';
 assert.throws(()=>checkCharacter(record),/built-in explorer silhouette/);
});

test('the avatar dialog needs only one control to turn the model',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const dialog=html.slice(html.indexOf('<dialog id="avatar-library"'),html.indexOf('<dialog id="resident-notes"'));
 assert.match(dialog,/<input id="starter-angle" type="range" min="0" max="11" step="1"/);
 assert.doesNotMatch(dialog,/data-angle=|Key angles/);
 assert.match(dialog,/id="starter-apply"/);
});

test('only a narrow-screen owner reaches the wardrobe directly from the character',async()=>{
 const {avatarEntry}=await import('../src/avatar-library.js');
 assert.equal(avatarEntry('own',true,true),'wardrobe');
 assert.equal(avatarEntry('own',false,true),'profile');
 assert.equal(avatarEntry('own',true,false),'profile');
 for(const mode of ['seed','community'])assert.equal(avatarEntry(mode,true,true),'profile');
});
