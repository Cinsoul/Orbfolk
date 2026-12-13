import {workshopBriefFile,MAX_DELIVERY_BYTES} from './workshop-delivery.js';
const hash=(v,n)=>typeof v==='string'&&v.length===n&&/^[a-f0-9]+$/.test(v);
const plain=v=>typeof v==='string'&&v.trim().length>0&&v.trim().length<=240&&!/[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(v);
const keys=(v,k)=>v&&typeof v==='object'&&!Array.isArray(v)&&Object.keys(v).length===k.length&&k.every(key=>Object.hasOwn(v,key));
export const MAX_CLIP_BYTES=25*1024*1024;
const MAX_DURATION_MS=10*60*1000;
const verdicts=['visible','unclear','retake'];
function clipRef(clip){
 if(!hash(clip?.sha256,64)||!Number.isSafeInteger(clip?.durationMs)||clip.durationMs<1||clip.durationMs>MAX_DURATION_MS)
  throw Error('Choose the exact local video first (up to 10 minutes).');
 return {sha256:clip.sha256,durationMs:clip.durationMs};
}
export function visualReviewBrief(item,clip){
 const {source}=workshopBriefFile(item), video=clipRef(clip);
 if(!Number.isSafeInteger(item.count)||item.count<1)throw Error('Check a public revision first.');
 const ref={pull:source.pull,sha:source.sha,url:'https://github.com/Cinsoul/Orbfolk/pull/'+source.pull+'/commits/'+source.sha};
 return {
  version:1,kind:'orbfolk-visual-review-brief',source:ref,clip:video,mode:'manual',
  task:'Review only the accompanying original recording. For each important interaction, return a short time range, what is actually visible, and the next cut or retake if needed. Mark uncertain evidence unclear. Do not infer a live release or simulate missing evidence.',
  handoff:'Attach the exact video separately in your chosen tool, such as Gemini. Copy the identifiers unchanged; times must be integer milliseconds from the beginning of the clip. Orbfolk does not send the video. Use the response as editing advice, not release approval.',
  returnShape:{version:1,kind:'orbfolk-visual-review',pull:ref.pull,sha:ref.sha,clipSha256:video.sha256,
   notes:[{startMs:0,endMs:Math.min(1000,video.durationMs),verdict:'unclear',observation:'What is actually visible',nextEdit:'What to trim or rerecord'}]},
 };
}
export function parseVisualReview(raw,item,clip){
 const {clip:target,source}=visualReviewBrief(item,clip);
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_DELIVERY_BYTES)throw Error('Keep the review JSON to 8 KiB or less.');
 let value;try{value=JSON.parse(raw);}catch{throw Error('Paste valid review JSON.');}
 if(!keys(value,['version','kind','pull','sha','clipSha256','notes'])||value.version!==1||value.kind!=='orbfolk-visual-review')
  throw Error('Use the review format in the downloaded brief.');
 if(value.pull!==source.pull||value.sha!==source.sha||value.clipSha256!==target.sha256)
  throw Error('This review is for a different PR, revision or clip.');
 if(!Array.isArray(value.notes)||!value.notes.length||value.notes.length>8)throw Error('Include between one and eight review notes.');
 const notes=value.notes.map(note=>{
  if(!keys(note,['startMs','endMs','verdict','observation','nextEdit'])||
   !Number.isSafeInteger(note.startMs)||!Number.isSafeInteger(note.endMs)||note.startMs<0||note.endMs<=note.startMs||note.endMs>target.durationMs)
   throw Error('Each time range must be inside the clip.');
  if(!verdicts.includes(note.verdict)||!plain(note.observation)||!plain(note.nextEdit))
   throw Error('Use visible, unclear or retake and provide plain-text notes.');
  return Object.freeze({...note,observation:note.observation.trim(),nextEdit:note.nextEdit.trim()});
 });
 return Object.freeze(notes.sort((a,b)=>a.startMs-b.startMs));
}
export async function identifyReviewClip(file,readDuration,subtle=globalThis.crypto?.subtle){
 if(!file||file.size<1||file.size>MAX_CLIP_BYTES||!/^video\/(mp4|webm)$/.test(file.type))
  throw Error('Choose an MP4 or WebM file up to 25 MiB.');
 if(!subtle)throw Error('Open Orbfolk over HTTPS to verify a clip locally.');
 const [durationMs,digest]=await Promise.all([readDuration(file),file.arrayBuffer().then(bytes=>subtle.digest('SHA-256',bytes))]);
 return Object.freeze(clipRef({durationMs,sha256:Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('')}));
}
export function durationFromLocalVideo(file){
 const video=document.createElement('video'),url=URL.createObjectURL(file);
 return new Promise((resolve,reject)=>{
  const finish=(ms)=>{
   clearTimeout(timer);video.onloadedmetadata=null;video.onerror=null;
   URL.revokeObjectURL(url);video.removeAttribute('src');
   if(!Number.isSafeInteger(ms)||ms<1)reject(Error('Could not read this video duration.'));else resolve(ms);
  };
  const timer=setTimeout(()=>finish(NaN),8000);
  video.preload='metadata';video.onloadedmetadata=()=>finish(Math.round(video.duration*1000));
  video.onerror=()=>finish(NaN);video.src=url;
 });
}
