import {test} from 'node:test';
import {strict as a} from 'node:assert';
import {readWorkshopSource} from '../src/workshop-source.js';
import {workshopHandoff} from '../src/workshop-handoff.js';
const one='1'.repeat(40), two='2'.repeat(40), repo={full_name:'Cinsoul/Orbfolk'};
const pr={state:'open',draft:true,number:14,title:'Real work',base:{repo},head:{sha:one,repo}};
const validate={id:7,name:'validate',status:'completed',conclusion:'success',head_sha:one};
function api({first=pr,last=pr,runs=[validate],total=runs.length,states=[],limit=false}={}){
 let hits=0;
 return async(url,options)=>{
  a.equal(options.credentials,'omit');a.equal(options.redirect,'error');a.equal(new URL(url).hostname,'api.github.com');
  const response=url.endsWith('/pulls/14')?(hits++===0?first:last):
   url.includes('/check-runs?')?{total_count:total,check_runs:runs}:{sha:one,total_count:states.length,statuses:states};
  return {status:limit?429:200,ok:!limit,json:async()=>response};
 };
}
test('Verified source binds exact commit, draft status, passing checks and review link',async()=>{
 const item=await readWorkshopSource(api());
 a.equal(item.sha,one);a.equal(item.count,1);a.equal(item.source,'GitHub PR #14 · Draft');a.match(item.url,new RegExp(one+'$'));
 const h=workshopHandoff();a.equal(h.beginReal(item),true);h.progress('review');a.equal(h.exhibit(),false);
 a.equal(h.decide(true),false);
 h.attachDelivery(JSON.stringify({version:1,kind:'orbfolk-frame-delivery',pull:14,sha:one,title:'Particle walk',
   shots:['Open Particle','Walk to the ridge','Read the profile'],post:'Explore the Particle planet.'}));
 a.equal(h.decide(true),true);a.equal(h.exhibit(),true);a.equal(h.phase,'exhibit');
 h.invalidate();a.equal(h.phase,'stale');a.equal(h.exhibit(),false);a.equal(h.beginReal(item),false);
});
test('Reject changed head between reads and old approved revision at use time',async()=>{
 const changed={...pr,head:{sha:two,repo}};
 await a.rejects(readWorkshopSource(api({last:changed})),{code:'changed'});
 await a.rejects(readWorkshopSource(api({first:changed}),undefined,one),{code:'changed'});
});
test('Reject missing, incomplete, failed, foreign or mismatched evidence',async()=>{
 for(const opts of [
  {runs:[]},{total:110},{runs:[{...validate,conclusion:'failure'}]},
  {runs:[{...validate,head_sha:two}]},{states:[{state:'pending'}]},
 ])await a.rejects(readWorkshopSource(api(opts)),{code:'checks'});
 await a.rejects(readWorkshopSource(api({first:{...pr,head:{sha:one,repo:{full_name:'Elsewhere/Orbfolk'}}}})),{code:'invalid'});
 await a.rejects(readWorkshopSource(api({limit:true})),{code:'unavailable'});
});

test('an entered pull request number is used only on the fixed repository API',async()=>{
 let seen=0;
 const item=await readWorkshopSource(async url=>{
  a.equal(new URL(url).hostname,'api.github.com');
  if(url.endsWith('/pulls/17')){seen++;return {ok:true,json:async()=>({...pr,number:17})};}
  return {ok:true,json:async()=>url.includes('/check-runs?')?{total_count:1,check_runs:[validate]}:{sha:one,total_count:0,statuses:[]}};
 },undefined,undefined,17);
 a.equal(seen,2);a.equal(item.number,17);
 await a.rejects(readWorkshopSource(async()=>{throw Error('No request expected');},undefined,undefined,'17'),{code:'invalid'});
});
