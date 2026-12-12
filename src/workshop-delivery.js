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
