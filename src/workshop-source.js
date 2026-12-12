// One explicitly enabled, read-only public source; never accepts URLs from forms.
const REPO='Cinsoul/Orbfolk', NUMBER=14;
const API='https://api.github.com/repos/'+REPO;
const GITHUB='https://github.com/'+REPO;
const shaPattern=/^[0-9a-f]{40}$/;
export const sourcePull=GITHUB+'/pull/'+NUMBER;

export class SourceProblem extends Error{
 constructor(message,code='unavailable'){super(message);this.code=code;}
}
function revision(pr,number){
 if(pr?.number!==number || pr.base?.repo?.full_name!==REPO || pr.head?.repo?.full_name!==REPO ||
    (pr.state!=='open'&&!pr.merged) || !shaPattern.test(pr.head?.sha??''))
  throw new SourceProblem('This pull request is no longer available for handoff.','invalid');
 return pr.head.sha;
}
function checkRevision(checks,status,sha){
 if(!Array.isArray(checks?.check_runs)||!Array.isArray(status?.statuses)||
    !Number.isInteger(checks.total_count)||!Number.isInteger(status.total_count)||
    checks.total_count!==checks.check_runs.length||status.total_count!==status.statuses.length||
    status.sha!==sha)throw new SourceProblem('Could not verify the complete check list.','checks');
 const runs=new Map();
 for(const c of checks.check_runs){
  if(c.head_sha!==sha||!Number.isSafeInteger(c.id)||typeof c.name!=='string')
   throw new SourceProblem('A check does not match this revision.','checks');
  const key=(c.app?.id??'')+'/'+c.name;
  if(!runs.has(key)||runs.get(key).id<c.id)runs.set(key,c);
 }
 const recent=[...runs.values()];
 if(!recent.some(c=>c.name==='validate')||recent.some(c=>c.status!=='completed'||c.conclusion!=='success')||
    status.statuses.some(c=>c.state!=='success'))
  throw new SourceProblem('Checks are missing, pending, or not passing. No handoff yet.','checks');
 return recent.length+status.statuses.length;
}

export async function readWorkshopSource(fetcher=globalThis.fetch, signal, expected, number=NUMBER){
 if(!Number.isSafeInteger(number)||number<1||number>9999999)throw new SourceProblem('Enter a valid PR number in Cinsoul/Orbfolk.','invalid');
 const get=async path=>{
  const response=await fetcher(API+path,{
   signal,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',
   headers:{Accept:'application/vnd.github+json'},
  });
  if(response.status===403||response.status===429)throw new SourceProblem('GitHub rate limited this check. Try again later.');
  if(!response.ok)throw new SourceProblem('GitHub did not return the public source. Try again.');
  return response.json();
 };
 const prPath='/pulls/'+number, pr=await get(prPath), sha=revision(pr,number);
 if(expected&&sha!==expected)throw new SourceProblem('The source changed. The previous review no longer applies.','changed');
 const [checks,status]=await Promise.all([
  get('/commits/'+sha+'/check-runs?per_page=100&filter=latest'),
  get('/commits/'+sha+'/status?per_page=100'),
 ]);
 const confirmed=await get(prPath);
 if(revision(confirmed,number)!==sha)throw new SourceProblem('The source changed while it was being checked.','changed');
 const count=checkRevision(checks,status,sha);
 return Object.freeze({
  id:REPO+'#'+number+'@'+sha,sha,number,
  title:typeof confirmed.title==='string'?(confirmed.title.trim().slice(0,140)||'Particle explorer'):'Particle explorer',
  source:'GitHub PR #'+number+(confirmed.draft?' · Draft':''),
  revision:sha.slice(0,7),
  url:GITHUB+'/pull/'+number+'/commits/'+sha,
  count,
 });
}
