import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import {File} from 'node:buffer';
import {identifyReviewClip,parseVisualReview,visualReviewBrief} from '../src/workshop-visual.js';
import {workspaceTaskBrief} from '../src/workshop-delivery.js';
const item={number:27,sha:'a'.repeat(40),count:4,token:'private'};
const clip={sha256:'c'.repeat(64),durationMs:11367,name:'private-name.mp4'};
test('Gemini can take the separate video-assets role without treating generated video as evidence',()=>{
 const b=workspaceTaskBrief(item,'assets','gemini');
 assert.equal(b.mode,'manual');
 assert.equal(b.permissions.publish,false);
 assert.match(b.task,/Clearly label generated footage/);
 assert.match(b.task,/Do not recreate product UI/);
 assert.equal(b.returnShape,undefined);
});
test('visual review exports only public revision and bounded clip metadata',()=>{
 const b=visualReviewBrief(item,clip);
 assert.equal(b.clip.sha256,clip.sha256);
 assert.equal(b.returnShape.sha,item.sha);
 assert.equal(b.returnShape.clipSha256,clip.sha256);
 assert.ok(!JSON.stringify(b).includes('private'));
 assert.throws(()=>visualReviewBrief({...item,count:0},clip),/public revision/);
});
test('review cannot attach to a different revision or re-edited clip',()=>{
 const raw=JSON.stringify(visualReviewBrief(item,clip).returnShape);
 assert.equal(parseVisualReview(raw,item,clip)[0].endMs,1000);
 assert.throws(()=>parseVisualReview(raw,{...item,sha:'b'.repeat(40)},clip),/different/);
 assert.throws(()=>parseVisualReview(raw,item,{...clip,sha256:'e'.repeat(64)}),/different/);
});
test('timestamps and advisory verdicts are validated; output cannot approve itself',()=>{
 const b=visualReviewBrief(item,clip).returnShape;
 const note=b.notes[0];
 for(const change of [{endMs:12000},{startMs:1000},{startMs:.5},{verdict:'approved'},{observation:'<div>'}]){
  assert.throws(()=>parseVisualReview(JSON.stringify({...b,notes:[{...note,...change}]}),item,clip));
 }
 assert.throws(()=>parseVisualReview(JSON.stringify({...b,approved:true}),item,clip),/format/);
 const sorted=parseVisualReview(JSON.stringify({...b,notes:[{...note,startMs:3000,endMs:5000},note]}),item,clip);
 assert.deepEqual(sorted.map(n=>n.startMs),[0,3000]);
});
test('clip SHA comes from local bytes, not the filename or provider',async()=>{
 const file=new File(['sample clip'],'private-name.mp4',{type:'video/mp4'});
 const clip=await identifyReviewClip(file,async()=>2000,webcrypto.subtle);
 assert.deepEqual(clip,{sha256:createHash('sha256').update('sample clip').digest('hex'),durationMs:2000});
 await assert.rejects(identifyReviewClip(new File(['x'],'x.txt',{type:'text/plain'}),async()=>1,webcrypto.subtle),/MP4/);
});
