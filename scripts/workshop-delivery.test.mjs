import {test} from 'node:test';
import assert from 'node:assert/strict';
import {workshopBriefFile,parseWorkshopDelivery,approvedReleaseText,frameStarterDraft,workspaceTaskBrief} from '../src/workshop-delivery.js';
import {workshopHandoff,workerStatus} from '../src/workshop-handoff.js';
import {buildingSpec} from '../src/planet-construction.js';
const source={sha:'a'.repeat(40),count:4,number:17,url:'https://github.com/Cinsoul/Orbfolk/pull/17',title:'Review the workflow'};
const good={...workshopBriefFile(source).returnShape,title:'Workshop in motion'};
test('ready results are text-only and bound to the checked PR revision',()=>{
 assert.deepEqual(parseWorkshopDelivery(JSON.stringify(good),source),good);
 for(const result of [{...good,pull:18},{...good,sha:'b'.repeat(40)},{...good,post:'<html>'},{...good,shots:['One']},{...good,extra:'script'}]){
  assert.throws(()=>parseWorkshopDelivery(JSON.stringify(result),source));
 }
 assert.throws(()=>parseWorkshopDelivery('界'.repeat(3000),source),/8 KiB/);
});
test('creative returns preserve evidence and stale receipts cannot be approved',()=>{
 const h=workshopHandoff();h.beginReal(source);h.progress('review');
 assert.deepEqual(workerStatus(h),['Checks passed','Waiting for result']);assert.equal(h.decide(true),false);
 h.attachDelivery(JSON.stringify(good));h.returnTo('frame');assert.equal(h.item,source);assert.equal(h.delivery,null);
 h.attachDelivery(JSON.stringify({...good,title:'Revised demo'}));assert.equal(h.phase,'review');assert.equal(h.delivery.title,'Revised demo');
 h.invalidate();assert.equal(h.delivery,null);assert.equal(h.decide(true),false);
});
test('gallery uses the same validated surface-plot geometry as existing buildings',()=>{
 const gallery={style:'gallery',colour:'moss',floors:1,plot:3,heading:0};
 assert.deepEqual(buildingSpec(gallery),gallery);
 assert.equal(buildingSpec({...gallery,plot:99}),null);
});

test('only a currently approved, same-revision result can be exported',()=>{
 const h=workshopHandoff();h.beginReal(source);h.progress('review');
 h.attachDelivery(JSON.stringify(good));assert.throws(()=>approvedReleaseText(h,source),/Approve/);
 h.decide(true);const payload=approvedReleaseText(h,source);
 assert.match(payload,new RegExp(source.sha));assert.match(payload,/Passing checks at export: 4/);
 assert.match(payload,/POST DRAFT/);
 assert.throws(()=>approvedReleaseText(h,{...source,sha:'b'.repeat(40)}),/source changed/);
 assert.equal(h.exhibit(),true);assert.equal(h.reopenReview(),true);assert.throws(()=>approvedReleaseText(h,source),/Approve/);
 const sample=workshopHandoff();sample.beginSample();sample.progress('review');sample.decide(true);
 assert.throws(()=>approvedReleaseText(sample,source),/Approve/);
});

test('Frame prepares a private text outline from only a checked public receipt',()=>{
 const draft=frameStarterDraft({...source,title:'<Demo>\n new walking controls 🪐'});
 assert.equal(draft.sha,source.sha);
 assert.equal(draft.pull,17);
 assert.match(draft.title,/new walking controls/);
 assert.equal(draft.shots.length,3);
 assert.match(draft.shots[2],/PR #17 at aaaaaaa/);
 assert.match(draft.post,/not a release announcement/);
 assert.throws(()=>frameStarterDraft({...source,count:0}),/passing/);
 assert.doesNotThrow(()=>frameStarterDraft({...source,title:'🪐'.repeat(100)}));
});
test('a local outline remains unapproved and disappears when source changes',()=>{
 const h=workshopHandoff();h.beginReal(source);h.progress('review');
 h.attachDelivery(JSON.stringify(frameStarterDraft(source)),'starter');
 assert.equal(h.origin,'starter');
 assert.throws(()=>approvedReleaseText(h,source),/Approve/);
 h.invalidate();assert.equal(h.delivery,null);assert.equal(h.origin,null);
 assert.equal(h.decide(true),false);
});

test('provider-neutral briefs include only public evidence and do not grant authority',()=>{
 const unsafe={...source,url:'https://private.example',token:'secret',email:'private@example.test',title:'Test <draft>'};
 const jobs=['any','chatgpt','grok','claude','aria'].map(tool=>workspaceTaskBrief(unsafe,'creative',tool));
 assert.equal(new Set(jobs.map(job=>job.handoff)).size,5);
 assert.ok(jobs.every(job=>job.mode==='manual'&&job.returnShape.sha===source.sha&&!Object.values(job.permissions).includes(true)));
 assert.ok(jobs.every(job=>!JSON.stringify(job).includes('private.example')&&!JSON.stringify(job).includes('secret')));
 assert.deepEqual(jobs[0].source,jobs[4].source);
 for(const role of ['engineering','research'])assert.equal(workspaceTaskBrief(source,role,'aria').returnShape,undefined);
 assert.throws(()=>workspaceTaskBrief(source,'creative','unknown'),/supported/);
});
