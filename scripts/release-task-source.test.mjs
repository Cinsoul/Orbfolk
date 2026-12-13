import test from 'node:test';
import assert from 'node:assert/strict';
import {readReleaseSource,releaseEvidenceText,RELEASE_EVIDENCE_MAX_AGE_MS} from '../src/release-task-source.js';
const source='https://github.com/artheras/aria-code/pull/542';
const sha='a'.repeat(40),other='b'.repeat(40),now=Date.parse('2026-12-13T10:00Z');
const pr={number:542,state:'closed',base:{repo:{full_name:'Artheras/aria-code',private:false}},head:{sha}};
const good={id:13,name:'lint',head_sha:sha,status:'completed',conclusion:'success'};
function makeFixture({
  prs=[pr,pr],runList=[good],runCount=runList.length,statusList=[],combinedState='pending',statusSha=sha,link='',httpError=0,
}={}){
 const seen=[];let reads=0;
 const fetcher=async(url,request)=>{
   seen.push([url,request]);
   const response=(data,status=200,pagination='')=>({status,ok:status===200,headers:new Headers({link:pagination}),json:async()=>data});
   if(httpError)return response(null,httpError);
   if(url.endsWith('/pulls/542'))return response(prs[reads++]);
   if(url.includes('/check-runs?'))return response({total_count:runCount,check_runs:runList},200,link);
   if(url.includes('/status?'))return response({sha:statusSha,state:combinedState,total_count:statusList.length,statuses:statusList});
   throw Error('Unexpected URL');
 };
 return {seen,read:(input=source)=>readReleaseSource(input,{fetcher,now:()=>now})};
}
test('checks the current head twice and only uses anonymous read-only GitHub requests',async()=>{
 const f=makeFixture();
 const receipt=await f.read();
 assert.deepEqual(receipt,{source,sha,checkedAt:now,state:'passing',count:1});
 assert.deepEqual(f.seen.map(([url])=>new URL(url).pathname),[
   '/repos/artheras/aria-code/pulls/542','/repos/artheras/aria-code/commits/'+sha+'/check-runs','/repos/artheras/aria-code/commits/'+sha+'/status','/repos/artheras/aria-code/pulls/542',
 ]);
 for(const [url,opts] of f.seen){
   assert.equal(new URL(url).origin,'https://api.github.com');
   assert.equal(opts.method,'GET');assert.equal(opts.credentials,'omit');assert.equal(opts.redirect,'error');
   assert.equal(opts.referrerPolicy,'no-referrer');assert(!Object.hasOwn(opts.headers,'Authorization'));
 }
});
test('only green complete reports qualify; pending, skipped, neutral, failure and missing are distinct',async()=>{
 for(const [override,state] of [
  [{conclusion:'skipped'},'attention'],[{conclusion:'neutral'},'attention'],[{conclusion:'failure'},'attention'],[{status:'queued',conclusion:null},'pending'],
 ])assert.equal((await makeFixture({runList:[{...good,...override}]}).read()).state,state);
 assert.equal((await makeFixture({runList:[]}).read()).state,'no_checks');
 assert.equal((await makeFixture({statusList:[{state:'pending'}]}).read()).state,'pending');
 assert.equal((await makeFixture({statusList:[{state:'error'}],combinedState:'error'}).read()).state,'attention');
 assert.equal((await makeFixture({runList:[],statusList:[{state:'success'}],combinedState:'success'}).read()).state,'passing');
 const sameNameFailed={...good,id:14,conclusion:'failure'};
 assert.equal((await makeFixture({runList:[good,sameNameFailed]}).read()).state,'attention');
});
test('rejects different head, private repo, mismatched payloads, missing pages and rate limits',async()=>{
 const moved={...pr,head:{sha:other}};
 const privatePR={...pr,base:{repo:{full_name:'artheras/aria-code',private:true}}};
 for(const [opts,code] of [
  [{prs:[pr,moved]},'changed'],[{prs:[privatePR]},'invalid'],[{runCount:2},'incomplete'],
  [{runList:[{...good,head_sha:other}]},'incomplete'],[{statusSha:other},'incomplete'],
  [{link:'<next>; rel="next"'},'incomplete'],[{httpError:429},'rate_limited'],[{httpError:404},'unavailable'],
 ])await assert.rejects(makeFixture(opts).read(),error=>error.code===code);
 const blocked=makeFixture();
 await assert.rejects(blocked.read('https://github.com.evil.com/artheras/aria-code/pull/542'));
 assert.equal(blocked.seen.length,0);
});
test('only a recent same-source receipt is exported with explicit evidence limits',async()=>{
 const receipt=await makeFixture().read();
 const text=releaseEvidenceText(source,receipt,now+1000);
 assert.match(text,/all reported checks passed/);assert.match(text,/Snapshot only/);
 assert(text.includes(sha));
 assert.equal(releaseEvidenceText(source,receipt,now+RELEASE_EVIDENCE_MAX_AGE_MS+1),'');
 assert.equal(releaseEvidenceText(source.replace('542','543'),receipt,now),'');
 assert.equal(releaseEvidenceText(source,{...receipt,count:0},now),'');
});
