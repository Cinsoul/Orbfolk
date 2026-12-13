import {sourcePull} from './release-task.js';

const shaPattern=/^[a-f0-9]{40}$/;
const ciStates=new Set(['passing','pending','attention','no_checks']);
const publicApi='https://api.github.com/repos/';
export const RELEASE_EVIDENCE_MAX_AGE_MS=5*60*1000;
export class ReleaseSourceProblem extends Error{
 constructor(message,code='unavailable'){super(message);this.code=code;}
}
function checkedRevision(pr,repo,number){
 if(pr?.number!==number||typeof pr.base?.repo?.full_name!=='string'||
   pr.base.repo.full_name.toLowerCase()!==repo||pr.base.repo.private!==false||
   !['open','closed'].includes(pr.state)||!shaPattern.test(pr.head?.sha??''))
  throw new ReleaseSourceProblem('This public pull request could not be verified.','invalid');
 return pr.head.sha;
}
function completeList(data,key,pagination){
 const list=data?.[key];
 if(!Array.isArray(list)||!Number.isSafeInteger(data.total_count)||data.total_count!==list.length||list.length>100||
   /rel="?next"?/i.test(pagination??''))
  throw new ReleaseSourceProblem('GitHub did not return the complete check list.','incomplete');
 return list;
}
function checkHealth(runs,combined,sha){
 const checks=completeList(runs.data,'check_runs',runs.link);
 const statuses=completeList(combined.data,'statuses',combined.link);
 if(combined.data.sha!==sha||!['success','pending','failure','error'].includes(combined.data.state)||
   checks.some(c=>c?.head_sha!==sha||!Number.isSafeInteger(c.id)||typeof c.name!=='string'||
    !['queued','in_progress','completed','waiting','pending','requested'].includes(c.status))||
   statuses.some(s=>!['success','pending','failure','error'].includes(s?.state)))
  throw new ReleaseSourceProblem('Some CI results did not match this commit.','incomplete');
 const count=checks.length+statuses.length;
 if(!count)return {state:'no_checks',count};
 // Do not dedupe jobs across workflow suites or treat skipped/neutral/no data as green.
 if(checks.some(c=>c.status==='completed'&&c.conclusion!=='success')||
    statuses.some(s=>s.state==='failure'||s.state==='error')||
    ['failure','error'].includes(combined.data.state))return {state:'attention',count};
 if(checks.some(c=>c.status!=='completed')||statuses.some(s=>s.state==='pending')||
    (statuses.length&&combined.data.state!=='success'))return {state:'pending',count};
 return {state:'passing',count};
}
export async function readReleaseSource(source,{fetcher=globalThis.fetch,signal,now=Date.now}={}){
 const canonical=sourcePull(source);
 const [,owner,project,,numberText]=new URL(canonical).pathname.split('/');
 const number=Number(numberText);
 const repo=(owner+'/'+project).toLowerCase();
 const get=async path=>{
  const response=await fetcher(publicApi+repo+path,{
   signal,method:'GET',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',
   headers:{Accept:'application/vnd.github+json'},
  });
  if(response.status===403||response.status===429)
   throw new ReleaseSourceProblem('GitHub rate limited this check. Try again later.','rate_limited');
  if(!response.ok)throw new ReleaseSourceProblem('GitHub did not return this public source.','unavailable');
  return {data:await response.json(),link:response.headers?.get('link')??''};
 };
 const prPath='/pulls/'+number;
 const sha=checkedRevision((await get(prPath)).data,repo,number);
 const [runs,status]=await Promise.all([get('/commits/'+sha+'/check-runs?per_page=100&filter=latest'),get('/commits/'+sha+'/status?per_page=100')]);
 const current=checkedRevision((await get(prPath)).data,repo,number);
 if(current!==sha)throw new ReleaseSourceProblem('The PR changed while it was being checked. Check again.','changed');
 return Object.freeze({source:canonical,sha,checkedAt:now(),...checkHealth(runs,status,sha)});
}
export function releaseEvidenceText(source,receipt,now=Date.now()){
 if(!receipt||receipt.source!==source||!shaPattern.test(receipt.sha??'')||!ciStates.has(receipt.state)||
    !Number.isSafeInteger(receipt.count)||receipt.count<0||!Number.isFinite(receipt.checkedAt)||
    now<receipt.checkedAt||now-receipt.checkedAt>RELEASE_EVIDENCE_MAX_AGE_MS||
    (receipt.state==='passing'&&!receipt.count))return '';
 const labels={passing:'all reported checks passed',pending:'checks pending',attention:'checks need attention',no_checks:'no checks reported'};
 return 'GITHUB CI SNAPSHOT · '+labels[receipt.state]+'\nHead commit: '+receipt.sha+'\nReported checks: '+receipt.count+
  '\nChecked at: '+new Date(receipt.checkedAt).toISOString()+'\nSnapshot only. This does not verify release, deployment, or creative claims.';
}
