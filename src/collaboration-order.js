import {selectedReleaseLink} from './collaboration-release.js';
// Offline coordination, not identity verification, messaging or a contract.
export const MAX_ORDER_BYTES=16*1024;
export const STAGES=Object.freeze(['brief','proposal','offer','acceptance','delivery','receipt']);
export const STAGE_LABELS=Object.freeze({
 brief:'Brief',proposal:'Proposal',offer:'Company offer',acceptance:'Team acceptance',delivery:'Delivery',receipt:'Review receipt',
});
const keys=(v,names)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===names.length&&names.every(n=>Object.hasOwn(v,n));
const sha=v=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const uuid=v=>typeof v==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/.test(v);
const point=(v,limit)=>{
 if(typeof v!=='string'||!v.trim()||v.trim().length>limit||/[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(v.trim()))
  throw Error('Use short plain-text fields. Avoid private or account information.');
 return v.trim();
};
const date=v=>{
 if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(v))throw Error('Choose a date.');
 const t=new Date(v+'T00:00:00Z');
 if(!Number.isFinite(+t)||t.toISOString().slice(0,10)!==v)throw Error('Choose a valid date.');
 return v;
};
function publicLink(v,required=false){
 if(v===''&&!required)return '';
 let u;try{u=new URL(point(v,360));}catch{throw Error('Use a public HTTPS link.');}
 if(u.protocol!=='https:'||u.username||u.password||u.port||!u.hostname.includes('.')||
  /^(?:\[|\d+\.\d+\.\d+\.\d+$)|\.(?:local|internal|localhost|test|invalid)$/i.test(u.hostname))
  throw Error('Use a public HTTPS link, not a private address.');
 if(u.search){
  const video=['youtube.com','www.youtube.com','m.youtube.com'].includes(u.hostname)&&u.pathname==='/watch'&&
   u.searchParams.size===1&&/^[-_A-Za-z0-9]{11}$/.test(u.searchParams.get('v')??'');
  if(!video)throw Error('Remove query parameters from links, or use a standard YouTube watch URL.');
 }
 if(u.hash)throw Error('Remove the URL fragment before including the link.');
 return u.href;
}
function content(kind,data){
 const exact=(fields)=>{if(!keys(data,fields))throw Error('This stage contains unexpected or missing fields.');};
 if(kind==='brief'){
  const optional=Object.hasOwn(data??{},'release');
  exact(['company','title','audience','deliverables','due','budget','source',...(optional?['release']:[])]);
  const core={company:point(data.company,56),title:point(data.title,80),audience:point(data.audience,100),
   deliverables:point(data.deliverables,240),due:date(data.due),budget:point(data.budget,70),source:publicLink(data.source)};
  if(!optional)return core;
  const release=data.release,selected=selectedReleaseLink(core.source);
  if(!keys(release,['tag','publishedDay','prerelease','excerpt'])||release.tag!==selected.tag||typeof release.prerelease!=='boolean')
   throw Error('Release evidence must match the linked tag.');
  return {...core,source:selected.url,release:{tag:selected.tag,publishedDay:date(release.publishedDay),
   prerelease:release.prerelease,excerpt:release.excerpt===''?'':point(release.excerpt,220)}};

 }
 if(kind==='proposal'){
  exact(['team','approach','portfolio']);
  return {team:point(data.team,56),approach:point(data.approach,240),portfolio:publicLink(data.portfolio,true)};
 }
 if(kind==='offer'){
  exact(['confirmed','scope','due']);if(data.confirmed!==true)throw Error('The company must explicitly confirm the proposed scope.');
  return {confirmed:true,scope:point(data.scope,240),due:date(data.due)};
 }
 if(kind==='acceptance'){
  exact(['confirmed']);if(data.confirmed!==true)throw Error('The team must explicitly accept this offer.');
  return {confirmed:true};
 }
 if(kind==='delivery'){
  exact(['summary','result']);return {summary:point(data.summary,220),result:publicLink(data.result,true)};
 }
 if(kind==='receipt'){
  exact(['confirmed','outcome','note']);if(data.confirmed!==true)throw Error('The company must explicitly record the outcome.');
  if(!['accepted','changes-requested'].includes(data.outcome))throw Error('Choose accepted or changes requested.');
  return {confirmed:true,outcome:data.outcome,note:point(data.note,240)};
 }
 throw Error('Unknown collaboration stage.');
}
async function digest(id,entry){
 if(!globalThis.crypto?.subtle)throw Error('Open Orbfolk over HTTPS to check file fingerprints.');
 const bytes=new TextEncoder().encode(JSON.stringify([id,entry]));
 return Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),v=>v.toString(16).padStart(2,'0')).join('');
}
async function record(id,kind,data,parent){
 const core={kind,parent,data:content(kind,data)};
 return {...core,fingerprint:await digest(id,core)};
}
export async function readOrder(raw){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_ORDER_BYTES)throw Error('Choose a collaboration JSON file up to 16 KiB.');
 let v;try{v=JSON.parse(raw);}catch{throw Error('This is not valid collaboration JSON.');}
 if(!keys(v,['version','kind','id','records'])||v.version!==1||v.kind!=='orbfolk-collaboration'||!uuid(v.id)||
  !Array.isArray(v.records)||v.records.length<1||v.records.length>STAGES.length)throw Error('This is not an Orbfolk collaboration packet.');
 let previous=null;
 const records=[];
 for(const [i,raw] of v.records.entries()){
  const kind=STAGES[i];
  if(!keys(raw,['kind','parent','data','fingerprint'])||raw.kind!==kind||raw.parent!==previous||!sha(raw.fingerprint))
   throw Error('A stage is missing or belongs to a different stage.');
  const item=await record(v.id,kind,raw.data,previous);
  if(item.fingerprint!==raw.fingerprint)throw Error('The file has changed. Ask for the exact packet again.');
  records.push(item);previous=item.fingerprint;
 }
 return {version:1,kind:'orbfolk-collaboration',id:v.id,records};
}
export async function advanceOrder(order,data){
 const previous=order?await readOrder(JSON.stringify(order)):null;
 const kind=STAGES[previous?.records.length??0];
 if(!kind)throw Error('This exchange has a final receipt.');
 const id=previous?.id??crypto.randomUUID();
 return {version:1,kind:'orbfolk-collaboration',id,
  records:[...previous?.records??[],await record(id,kind,data,previous?.records.at(-1)?.fingerprint??null)]};
}
export function extendsOrder(current,next){
 return !current||(current.id===next.id&&next.records.length>=current.records.length&&
  current.records.every((stage,i)=>stage.fingerprint===next.records[i].fingerprint));
}
