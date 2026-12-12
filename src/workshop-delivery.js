// Task/result exchange for a user-operated editor or AI. No uploads or execution.
export const MAX_DELIVERY_BYTES=8192;
export function workshopBriefFile(item){
 if(!item?.sha||!/^[0-9a-f]{40}$/.test(item.sha)||!Number.isSafeInteger(item.number)||item.number<1)throw Error('Check a public PR first.');
 return {version:1,kind:'orbfolk-frame-brief',source:{pull:item.number,sha:item.sha,verifiedChecks:item.count,url:item.url,title:item.title},
  task:'Draft three concrete shots and a short post. Use the linked revision as evidence. Do not invent results or publish anything.',
  returnShape:{version:1,kind:'orbfolk-frame-delivery',pull:item.number,sha:item.sha,title:'Demo title',
    shots:['First shot','Second shot','Third shot'],post:'Draft post'}};
}
export const TASK_ROLES=Object.freeze({
 engineering:'Engineering review',
 creative:'Demo and launch copy',
 research:'Market research',
 assets:'Video asset direction',
});
export const TASK_TOOLS=Object.freeze({
 any:'Any tool',
 chatgpt:'ChatGPT / Dot',
 grok:'Grok',
 gemini:'Gemini',
 claude:'Claude / Claude Code',
 aria:'Aria Code (local)',
});
const roleInstructions={
 engineering:'Review only this public revision. Return three things: what changed, how to reproduce the user flow, and what is still unverified. Tie observations to evidence. Do not modify the repository.',
 creative:'Draft three concrete shots and a short post. Separate evidence from proposed shots. Do not imply that footage was recorded, the project was deployed, or anything was posted.',
 assets:'Create an optional intro, transition or background plate and a cover concept. For each, return a generation prompt, target aspect ratio, duration and suggested cut point. Clearly label generated footage. Do not recreate product UI or use a generated shot as proof that an interaction works.',
 research:'Suggest two audiences and two relevant public outreach channels. Return source links, observation dates, unknowns, and one manual pilot idea. Do not message prospects or publish anything.',
};
const toolInstructions={
 any:'Open this brief in your chosen tool or share it with a teammate.',
 chatgpt:'Paste or attach this brief in your own ChatGPT or Dot conversation. It is not a connection to your account or previous chats.',
 gemini:'Use your own Gemini workspace. Generate only optional visual assets for asset direction; keep separately labeled, real product footage for all functional claims.',
 grok:'Paste or attach this brief in your own Grok conversation. For research, ask for directly linked public evidence; do not post to X.',
 claude:'Paste this brief in Claude, or pass it to Claude Code in a workspace you choose. Treat it as read-only review, not repository write access.',
 aria:'Open this brief in Aria Code with your chosen local model if available. Only grant the files needed for the task; this brief is not model configuration or execution permission.',
};

// The tool is a preference, not authority. Exports contain only the public
// receipt and the chosen task, regardless of optional account/session fields.
export function workspaceTaskBrief(item,role='creative',tool='any'){
 if(!Object.hasOwn(TASK_ROLES,role)||!Object.hasOwn(TASK_TOOLS,tool))throw Error('Choose a supported role and tool.');
 const {returnShape}=workshopBriefFile(item);
 if(!Number.isSafeInteger(item.count)||item.count<1)throw Error('The source needs passing checks.');
 const title=String(item.title??'').replace(/[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\s+/gu,' ').trim().slice(0,140)||'Orbfolk update';
 const source={pull:item.number,sha:item.sha,verifiedChecks:item.count,title,
  url:'https://github.com/Cinsoul/Orbfolk/pull/'+item.number+'/commits/'+item.sha};
 return {
  version:1,kind:'orbfolk-workshop-task',role,tool,mode:'manual',source,
  task:roleInstructions[role],handoff:toolInstructions[tool],
  permissions:{repositoryWrite:false,accountAccess:false,publish:false},
  ...(role==='creative'?{returnShape,returnTo:'Paste the JSON result into Frame for private review.'}:
   {returnTo:'Keep the notes for human review; this version does not import this role’s output.'}),
 };
}

function plain(v,limit){
 if(typeof v!=='string'||!v.trim()||v.trim().length>limit||/[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(v.trim()))
  throw Error('Use plain text within the limits for title, shots and post.');
 return v.trim();
}
export function parseWorkshopDelivery(raw,item){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>MAX_DELIVERY_BYTES)throw Error('Keep the result JSON to 8 KiB or less.');
 let d;try{d=JSON.parse(raw);}catch{throw Error('Paste valid result JSON.');}
 const keys=['version','kind','pull','sha','title','shots','post'];
 if(!d||typeof d!=='object'||Array.isArray(d)||Object.keys(d).length!==keys.length||!keys.every(k=>Object.hasOwn(d,k))||
   d.version!==1||d.kind!=='orbfolk-frame-delivery')throw Error('Use the return shape in the downloaded brief.');
 const {source}=workshopBriefFile(item);
 if(d.pull!==source.pull||d.sha!==source.sha)throw Error('This result belongs to a different PR or commit.');
 if(!Array.isArray(d.shots)||d.shots.length!==3)throw Error('Include exactly three shots.');
 return Object.freeze({...d,title:plain(d.title,100),shots:Object.freeze(d.shots.map(s=>plain(s,180))),post:plain(d.post,280)});
}

// A starter outline built solely from Rivet's public receipt. It does not
// claim that the demo was recorded or that anything shipped.
export function frameStarterDraft(item){
 const brief=workshopBriefFile(item);
 if(!Number.isSafeInteger(item.count)||item.count<1)throw Error('The source needs passing checks.');
 const clean=String(item.title??'').replace(/[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/gu,' ').replace(/\s+/gu,' ').trim();
 const clipped=limit=>Array.from(clean).reduce((out,c)=>out.length+c.length<=limit?out+c:out,'').trim()||'Orbfolk update';
 const headline=clipped(80);
 return parseWorkshopDelivery(JSON.stringify({
  ...brief.returnShape,title:headline+' · Demo outline',
  shots:[
   'Set the scene in the running build. Show the starting view for: '+clipped(100)+'.',
   'Perform the changed interaction once at normal speed. Hold on the visible result; do not imply a release.',
   'End on PR #'+item.number+' at '+item.sha.slice(0,7)+' and show its passing checks as evidence.'
  ],
  post:'Orbfolk development preview: '+clipped(110)+'. PR #'+item.number+' has passing checks at '+item.sha.slice(0,7)+'. Demo outline for review; not a release announcement.'
 }),item);
}

// Plain text makes this downloadable without rendering untrusted creative markup.
export function approvedReleaseText(handoff,receipt){
 const {phase,item,delivery}=handoff;
 if(!['accepted','exhibit'].includes(phase)||!item?.sha||!delivery)throw Error('Approve a real creative result before exporting.');
 const {source}=workshopBriefFile(receipt);
 if(source.pull!==item.number||source.sha!==item.sha)throw Error('The source changed. Approve a result for the new revision.');
 if(!Number.isSafeInteger(source.verifiedChecks)||source.verifiedChecks<1)throw Error('No verified checks for this revision.');
 const draft=parseWorkshopDelivery(JSON.stringify(delivery),receipt);
 const url='https://github.com/Cinsoul/Orbfolk/pull/'+source.pull+'/commits/'+source.sha;
 return [
  'ORBFOLK WORKSHOP — APPROVED FOR MANUAL REVIEW',draft.title,'',
  'SOURCE','Orbfolk PR #'+source.pull,url,'Commit: '+source.sha,'Passing checks at export: '+source.verifiedChecks,'',
  'DEMO SHOT LIST',...draft.shots.map((shot,i)=>(i+1)+'. '+shot),'',
  'POST DRAFT',draft.post,'',
  'Local approval only. This file does not publish, send or certify the creative claims. Review before sharing.'
 ].join('\n')+'\n';
}
