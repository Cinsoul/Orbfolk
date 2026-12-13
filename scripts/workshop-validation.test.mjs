import {test} from 'node:test';
import A from 'node:assert/strict';
import {validationBrief,parseValidation,validateWorkshopImage,validationExhibit} from '../src/workshop-validation.js';
import {createHash} from 'node:crypto';
const item={sha:'a'.repeat(40),number:33,count:2,title:'Planet view'};
const picture=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jZ1sAAAAASUVORK5CYII=','base64');
const digest=createHash('sha256').update(picture).digest('hex');
const valid={...validationBrief(item).returnShape,tests:{passed:154,failed:0},browser:{environment:'Chromium touch',observation:'The view stays after release.'},pngSha256:digest};
test('local brief exposes a public revision and rejects stale or incomplete validation results',()=>{
 const brief=validationBrief(item);
 A.equal(brief.tool,'aria');
 A.deepEqual(brief.permissions,{repositoryWrite:false,accountAccess:false,publish:false});
 A.equal(parseValidation(JSON.stringify(valid),item).tests.passed,154);
 A.throws(()=>parseValidation(JSON.stringify(valid),{...item,sha:'b'.repeat(40)}),/different PR or commit/);
 A.throws(()=>parseValidation(JSON.stringify({...valid,account:'private'}),item),/return shape/);
 A.throws(()=>parseValidation(JSON.stringify({...valid,tests:{passed:0,failed:0}}),item),/real test totals/);
});
test('only the original local PNG bytes match a receipt',async()=>{
 const original=new Blob([picture]);
 A.equal((await validateWorkshopImage(original,digest)).type,'image/png');
 const altered=Buffer.from(picture);altered[20]^=1;
 await A.rejects(validateWorkshopImage(new Blob([altered]),digest),/checksum/);
 await A.rejects(validateWorkshopImage(new Blob([Buffer.alloc(40)]),digest),/PNG screenshot/);
});
test('exhibit allows only exact, passing evidence and projects only visitor-safe fields',()=>{
 const result=parseValidation(JSON.stringify(valid),item);
 const card=validationExhibit(item,result,item);
 A.deepEqual(card,{title:'Planet view',revision:'aaaaaaa',passingChecks:2,localPassed:154,
  url:'https://github.com/Cinsoul/Orbfolk/pull/33/commits/'+item.sha});
 A.equal(validationExhibit(item,result,{...item,sha:'b'.repeat(40)}),null);
 A.equal(validationExhibit(item,result,{...item,number:34}),null);
 A.equal(validationExhibit(item,result,{...item,count:0}),null);
 A.equal(validationExhibit(item,{...result,tests:{passed:154,failed:1}},item),null);
});
