// A local handoff, not an account connection, published profile, or agent runner.
export const RELEASE_TASK_KEY='orbfolk-release-task-v1';
export const RELEASE_TOOLS=Object.freeze({any:'A teammate or any tool',aria:'Aria Code (local)',chatgpt:'ChatGPT',claude:'Claude',gemini:'Gemini',grok:'Grok'});
export const ARIA_RELEASE_EXAMPLE=Object.freeze({
 title:'Aria Code: demo the verified browser workflow',
 source:'https://github.com/artheras/aria-code/pull/542',
 goal:'Show one real browser interaction, explain what the checks verify, and draft a short launch post. Distinguish tested behavior from anything not yet released.',
 tool:'any',
});
const plain=(value,limit)=>{
 if(typeof value!=='string')throw Error('Use plain text for the task.');
 const text=value.replace(/\r\n?/g,'\n').trim();
 if(!text||text.length>limit||/[\u0000-\u0008\u000b-\u001f\u007f\u202a-\u202e\u2066-\u2069]/u.test(text))throw Error('Use plain text within the field limits.');
 return text;
};
function https(raw){
 if(typeof raw!=='string'||raw.length>400||/[\\\x00-\x20\x7f]/u.test(raw.trim()))throw Error('Paste a clean HTTPS link.');
 let url;try{url=new URL(raw.trim());}catch{throw Error('Paste a valid HTTPS link.');}
 const host=url.hostname;
 if(url.protocol!=='https:'||url.username||url.password||url.port||url.hash||!host.includes('.')||
   !/^[a-z0-9.-]+$/i.test(host)||/^\d+(?:\.\d+){3}$/.test(host)||/\.(local|internal|localhost|test|invalid|example|onion)$/i.test(host)||
   url.pathname==='/'||url.pathname.includes('%')||url.pathname.includes('//'))throw Error('Paste a shareable HTTPS link to a specific item, without credentials.');
 return url;
}
export function sourcePull(raw){
 const url=https(raw);
 if(url.hostname!=='github.com'||url.search||!/^\/[A-Za-z0-9][A-Za-z0-9-]{0,38}\/[A-Za-z0-9_.-]{1,100}\/pull\/[1-9]\d{0,9}\/?$/.test(url.pathname))
   throw Error('Use the plain URL of a public GitHub pull request.');
 return 'https://github.com'+url.pathname.replace(/\/$/,'');
}
export function resultLink(raw){
 const url=https(raw);
 if(url.search){
   const keys=[...url.searchParams.keys()];
   if(!['youtube.com','www.youtube.com','m.youtube.com'].includes(url.hostname)||url.pathname!=='/watch'||keys.length!==1||keys[0]!=='v'||
      !/^[\w-]{11}$/.test(url.searchParams.get('v')??''))throw Error('Use a clean share link without tracking or access tokens.');
 }
 return url.href;
}
export function makeReleaseTask({title,source,goal,tool}){
 if(!Object.hasOwn(RELEASE_TOOLS,tool??''))throw Error('Choose who should receive the task.');
 return Object.freeze({version:1,title:plain(title,100),source:sourcePull(source),goal:plain(goal,450),tool,state:'brief',result:null});
}
export function readReleaseTask(raw){
 if(typeof raw!=='string'||raw.length>4200)return null;
 try{
   const data=JSON.parse(raw);
   if(data?.version!==1||Object.keys(data).length!==7||!['brief','review','approved'].includes(data.state))return null;
   const task=makeReleaseTask(data);
   if(data.state==='brief')return data.result===null?task:null;
   const review=attachReleaseResult(task,data.result);
   return data.state==='approved'?approveReleaseTask(review):review;
 }catch{return null;}
}
export function attachReleaseResult(task,raw){
 if(!task||!['brief','review','approved'].includes(task.state))throw Error('Save the task before adding a result.');
 return Object.freeze({...task,result:resultLink(raw),state:'review'});
}
export function approveReleaseTask(task){
 if(task?.state!=='review'||!task.result)throw Error('Add and review a result link before approving.');
 return Object.freeze({...task,state:'approved'});
}
export function returnReleaseTask(task){
 if(task?.state!=='review')throw Error('Review a result before returning it.');
 return Object.freeze({...task,result:null,state:'brief'});
}
export function releaseTaskBrief(task){
 const base=makeReleaseTask(task);
 return [
  'ORBFOLK · RELEASE TASK',base.title,'','GOAL',base.goal,'','PUBLIC REFERENCE (user supplied, not verified by Orbfolk)',base.source,'',
  'HANDOFF TO',RELEASE_TOOLS[base.tool],'',
  'DELIVER','One shareable preview link and a short launch draft. Cite the source and label unverified claims.',
  'CHECK BEFORE HANDOFF','Show recorded product behavior, distinguish it from proposed or generated material, and link to tests where relevant.',
  'Do not publish, contact anyone, request credentials, or assume this brief grants repository or account access.',
 ].join('\n');
}
export function approvedReleaseHandoff(task){
 if(task?.state!=='approved')throw Error('Review and approve the result before copying a handoff.');
 return [task.title,'Result: '+resultLink(task.result),'Source: '+sourcePull(task.source),'Approved locally for manual handoff. This does not send, publish, or verify the result.'].join('\n');
}
