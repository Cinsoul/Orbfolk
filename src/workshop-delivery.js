// Task/result exchange for a user-operated editor or AI. No uploads or execution.
export const MAX_DELIVERY_BYTES=8192;
export function workshopBriefFile(item){
 if(!item?.sha||!/^[0-9a-f]{40}$/.test(item.sha)||!Number.isSafeInteger(item.number)||item.number<1)throw Error('Check a public PR first.');
 return {version:1,kind:'orbfolk-frame-brief',source:{pull:item.number,sha:item.sha,verifiedChecks:item.count,url:item.url,title:item.title},
  task:'Draft three concrete shots and a short post. Use the linked revision as evidence. Do not invent results or publish anything.',
  returnShape:{version:1,kind:'orbfolk-frame-delivery',pull:item.number,sha:item.sha,title:'Demo title',
    shots:['First shot','Second shot','Third shot'],post:'Draft post'}};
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
