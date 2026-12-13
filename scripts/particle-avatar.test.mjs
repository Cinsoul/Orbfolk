import {readFile} from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import {decodeParticleMesh,particleLeg,particleYaw} from '../src/particle-avatar.js';
import test from 'node:test';
import assert from 'node:assert/strict';

test('the founder asset is a compact seven-part 3D mesh, not rendered views',async()=>{
 const asset=await readFile(new URL('../src/assets/founder/particle.pvox',import.meta.url));
 assert.ok(asset.byteLength<25_000);
 const bytes=gunzipSync(asset);
 const parts=decodeParticleMesh(bytes);
 assert.equal(parts.length,7);
 for(const {vertex,index} of parts){
  for(const i of index)assert.ok(i<vertex.length/9);
  for(let j=0;j<vertex.length;j+=9)assert.equal(Math.hypot(...vertex.subarray(j+3,j+6)),1);
 }
 const head=parts[0].vertex;let lo=1,hi=-1,tallest=0;
 for(let i=0;i<head.length;i+=9){if(head[i+2]<1.36)continue;lo=Math.min(lo,head[i+1]);hi=Math.max(hi,head[i+1]);tallest=Math.max(tallest,head[i+2]);}
 assert.ok(hi-lo>1&&tallest>2.43);
 assert.throws(()=>decodeParticleMesh(bytes.subarray(0,bytes.length-6)),/Invalid/);
});

test('the founder turns the whole body smoothly rather than flipping parts',()=>{
 assert.equal(particleYaw(0),0);
 assert.equal(particleYaw(+.4),-particleYaw(-.4));
 assert.ok(Math.abs(particleYaw(.003)-particleYaw(-.003))<.03);
 assert.equal(particleYaw(.8,true),particleYaw(-.8,true));
});

test('the legs keep their segment lengths and the shoes stay level',()=>{
 for(const [forward,lift] of [[0,0],[-.24,.05],[.14,.15],[.8,0],[-.08,.18]]){
  const p=particleLeg(forward,lift);
  const ky=p.shin[2],kz=p.shin[3]-.231;
  const ay=p.shoe[2],az=p.shoe[3]-.451;
  assert.ok(Math.abs(Math.hypot(ky,kz)-.231)<1e-7);
  assert.ok(Math.abs(Math.hypot(ay-ky,az-kz)-.220)<1e-7);
  assert.equal(p.shoe[0],0);
  assert.ok(p.shoe[3]>=-1e-9);
 }
});

test('the founder profile has a lightweight, standalone portrait from the same model',async()=>{
 const portrait=await readFile(new URL('../src/assets/founder/particle-portrait.webp',import.meta.url));
 assert.equal(portrait.toString('ascii',0,4),'RIFF');
 assert.equal(portrait.toString('ascii',8,12),'WEBP');
 assert.ok(portrait.length>1_000&&portrait.length<28_000);
});

test('the founder GitHub entry uses a bundled original mark and the public Cinsoul profile',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const template=html.split('<template id="founder-social-assets">')[1].split('</template>')[0];
 assert.match(template,/<a href="https:\/\/github\.com\/Cinsoul" aria-label="GitHub"[^>]*><img src="\.\/assets\/github-mark\.svg"/);
 const icon=await readFile(new URL('../src/assets/github-mark.svg',import.meta.url),'utf8');
 assert.match(icon,/<svg[^>]*viewBox="0 0 24 24"><path fill="#fff"/);
 assert.doesNotMatch(icon,/<(?:rect|image|script)\b/);
});
