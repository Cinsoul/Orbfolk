import {workspaceTaskBrief} from './workshop-delivery.js';
const LIMIT=4096, MAX_PNG=4*1024*1024, HEX=/^[0-9a-f]{64}$/;
const keys=(value,fields)=>value&&typeof value==='object'&&!Array.isArray(value)&&
 Object.keys(value).length===fields.length&&fields.every(key=>Object.hasOwn(value,key));
const text=(value,max)=>typeof value==='string'&&value===value.trim()&&value.length>0&&value.length<=max&&
 !/[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(value);
export function validationBrief(item){
 const brief=workspaceTaskBrief(item,'engineering','aria'), {pull,sha}=brief.source;
 return {...brief,
  task:'Check out exactly this public Orbfolk revision in a temporary workspace. Run its tests and build, then drive its local preview in a browser. Record one real interaction with one PNG; do not upload, push, or publish.',
  returnTo:'In Workshop tasks → Local validation, choose the original PNG and paste the result JSON for private review.',
  returnShape:{kind:'orbfolk-local-validation',version:1,pull,sha,tests:{passed:0,failed:0},
    browser:{environment:'Browser and viewport',observation:'What the browser actually showed'},
    pngSha256:'SHA-256 of the original PNG bytes'},
 };
}
export function parseValidation(raw,item){
 if(typeof raw!=='string'||new TextEncoder().encode(raw).length>LIMIT)throw Error('Keep the validation JSON under 4 KiB.');
 let value;try{value=JSON.parse(raw);}catch{throw Error('Paste the complete validation JSON.');}
 if(!keys(value,['kind','version','pull','sha','tests','browser','pngSha256'])||value.kind!=='orbfolk-local-validation'||value.version!==1)
  throw Error('Use the local-validation return shape from the brief.');
 if(!item?.sha||value.sha!==item.sha||value.pull!==item.number)throw Error('This evidence is for a different PR or commit.');
 const {tests,browser,pngSha256}=value;
 if(!keys(tests,['passed','failed'])||![tests.passed,tests.failed].every(n=>Number.isInteger(n)&&n>=0&&n<=999999)||
  tests.passed+tests.failed===0||!keys(browser,['environment','observation'])||
  !text(browser.environment,84)||!text(browser.observation,320)||typeof pngSha256!=='string'||!HEX.test(pngSha256))
  throw Error('Include real test totals, a plain-text observation and the original PNG checksum.');
 return Object.freeze({...value,tests:Object.freeze(tests),browser:Object.freeze(browser)});
}
export async function validateWorkshopImage(file,want){
 if(!file||file.size<24||file.size>MAX_PNG)throw Error('Choose the original PNG, up to 4 MiB.');
 const buffer=await file.arrayBuffer();
 const header=new Uint8Array(buffer,0,8);
 if(![137,80,78,71,13,10,26,10].every((b,i)=>header[i]===b))throw Error('Choose the original PNG screenshot.');
 const digest=await crypto.subtle.digest('SHA-256',buffer);
 const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
 if(hash!==want)throw Error('This screenshot does not match the submitted checksum.');
 return new Blob([buffer],{type:'image/png'});
}

// Only public source metadata and numeric totals reach the visitor-style card.
// Imported notes, browser environment and file checksum are private review data.
export function validationExhibit(item,result,receipt){
 if(!item?.sha||result?.sha!==item.sha||result.pull!==item.number||
    receipt?.sha!==item.sha||receipt.number!==item.number||
    !Number.isSafeInteger(receipt.count)||receipt.count<1||
    result.tests?.failed!==0||!Number.isSafeInteger(result.tests.passed)||result.tests.passed<1)return null;
 return Object.freeze({title:receipt.title,revision:item.sha.slice(0,7),
  url:'https://github.com/Cinsoul/Orbfolk/pull/'+item.number+'/commits/'+item.sha,
  passingChecks:receipt.count,localPassed:result.tests.passed});
}
