import {test} from 'node:test';
import assert from 'node:assert/strict';
import {advanceOrder,readOrder,extendsOrder,STAGES} from '../src/collaboration-order.js';
const brief={company:'Arthera (example)',title:'Orbfolk launch',audience:'Indie developers',deliverables:'One demo and one X launch draft',due:'2027-01-06',budget:'Not set',source:'https://github.com/Cinsoul/Orbfolk/pull/27'};
const proposal={team:'Independent promotion team',approach:'Edit the real browser capture and supply a short launch post.',portfolio:'https://youtu.be/lmfrN7r8mu8'};
const offer={confirmed:true,scope:'One real demo and a draft; no posting.',due:'2027-01-06'};
const delivery={summary:'First cut and launch draft ready for review',result:'https://github.com/Cinsoul/Orbfolk/pull/27'};
test('two sides can exchange six stages, each referencing the exact previous packet stage',async()=>{
 let packet=null;
 for(const patch of [brief,proposal,offer,{confirmed:true},delivery,{confirmed:true,outcome:'accepted',note:'Demo reviewed'}]){
  const received=await advanceOrder(packet,patch);
  assert.ok(extendsOrder(packet,received));
  assert.deepEqual(await readOrder(JSON.stringify(received)),received);
  packet=received;
 }
 assert.deepEqual(packet.records.map(r=>r.kind),STAGES);
 assert.equal(packet.records[5].parent,packet.records[4].fingerprint);
 await assert.rejects(advanceOrder(packet,{}),/final receipt/);
});
test('no delivery before the selected team confirms an exact scope',async()=>{
 const one=await advanceOrder(null,brief),two=await advanceOrder(one,proposal);
 await assert.rejects(advanceOrder(two,{...offer,confirmed:false}),/explicitly confirm/);
 const three=await advanceOrder(two,offer);
 await assert.rejects(advanceOrder(three,{confirmed:false}),/explicitly accept/);
 await assert.rejects(advanceOrder(three,delivery),/unexpected/);
 const changed=await advanceOrder(two,{...offer,scope:'Unrelated marketing' });
 assert.equal(extendsOrder(three,changed),false);
});
test('edits, skipped stages, and packets for a different collaboration cannot silently replace the preview',async()=>{
 const one=await advanceOrder(null,brief),two=await advanceOrder(one,proposal);
 const tampered=structuredClone(two);tampered.records[0].data.budget='Secret budget';
 await assert.rejects(readOrder(JSON.stringify(tampered)),/file has changed/);
 const skipped=structuredClone(two);skipped.records[1].kind='offer';
 await assert.rejects(readOrder(JSON.stringify(skipped)),/stage is missing/);
 const other=await advanceOrder(null,brief);
 assert.equal(extendsOrder(one,other),false);
 assert.equal(extendsOrder(two,one),false);
});
test('links reject unsafe values or incidental credentials, and imports reject extra fields',async()=>{
 const one=await advanceOrder(null,brief);
 for(const portfolio of ['javascript:alert(0)','https://x:y@example.com/', 'https://example.com/?token=secret','https://192.168.0.1/', 'https://demo.local/']){
  await assert.rejects(advanceOrder(one,{...proposal,portfolio}),/HTTPS|parameters/);
 }
 await assert.rejects(advanceOrder(null,{...brief,due:'2027-02-29'}),/valid date/);
 await assert.rejects(advanceOrder(null,{...brief,token:'private'}),/unexpected/);
 await assert.rejects(readOrder('x'.repeat(17000)),/16 KiB/);
});
