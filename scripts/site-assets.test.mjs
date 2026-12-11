import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,readFile,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {publishAssetRevision} from './site-assets.mjs';
test('index, style, nested imports and runtime artwork ship under one content revision',async()=>{
 const root=await mkdtemp(join(tmpdir(),'orbfolk-version-'));
 try{
  const assets=join(root,'assets');
  await mkdir(join(assets,'founder'),{recursive:true});
  const add=(name,value)=>writeFile(join(assets,name),value);
  const page='<head><link href="./assets/world.css"></head><img src="./assets/o-worlds.svg"><script src="./assets/main.js"></script>';
  await Promise.all([add('main.js',"import './nested.mjs';"),add('nested.mjs','export default 4;'),add('world.css','body {color:white}'),add('founder/explorer.svg','<svg/>'),add('o-worlds.svg','<svg/>')]);
  const a=await publishAssetRevision(root,page);
  const index=await readFile(join(root,'index.html'),'utf8');
  assert.deepEqual([...index.matchAll(/releases\/([a-f0-9]{20})\//g)].map(m=>m[1]),[a,a,a]);
  assert.ok(index.includes('name="orbfolk-build" content="'+a+'"'));
  const r=join(root,'releases',a);
  assert.match(await readFile(join(r,'main.js'),'utf8'),/\.\/nested/);
  assert.equal(await readFile(join(r,'nested.mjs'),'utf8'),'export default 4;');
  assert.equal(await readFile(join(r,'founder/explorer.svg'),'utf8'),'<svg/>');
  assert.equal(await publishAssetRevision(root,page),a);
  await add('world.css','body {color:black}');
  assert.notEqual(await publishAssetRevision(root,page),a);
  assert.equal(await readFile(join(assets,'world.css'),'utf8'),'body {color:black}');
 }finally{await rm(root,{recursive:true,force:true});}
});
