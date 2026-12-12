import {readPublicRelease} from './collaboration-release.js';
import {advanceOrder,readOrder,extendsOrder,MAX_ORDER_BYTES,STAGES,STAGE_LABELS} from './collaboration-order.js';

const model={
 brief:{
  action:'Preview brief',
  fields:[['company','Company or project'],['title','Campaign title'],['audience','Audience'],['deliverables','What should the team deliver?','area'],
   ['due','Target date','date'],['budget','Budget range or “Not set”'],['source','Public project link (optional)','url',false]],
 },
 proposal:{
  action:'Preview proposal',
  fields:[['team','Team name'],['approach','Approach and estimate','area'],['portfolio','Public work example','url']],
 },
 offer:{
  action:'Record company offer',
  fields:[['scope','Agreed scope and terms','area'],['due','Hand-off date','date'],['confirmed','I represent the company and confirm this offer.','checkbox']],
 },
 acceptance:{action:'Record team acceptance',fields:[['confirmed','I represent the team and accept this exact offer.','checkbox']]},
 delivery:{action:'Preview delivery',fields:[['summary','What was delivered?','area'],['result','Public demo, draft or post link','url']]},
 receipt:{action:'Record review outcome',fields:[['outcome','Review outcome','outcome'],['note','Review notes or requested changes','area'],['confirmed','I represent the company and confirm this outcome.','checkbox']]},
};
const human={proposal:'Promotion team',offer:'Company',acceptance:'Promotion team',delivery:'Promotion team',receipt:'Company'};
const captions={company:'Company',title:'Campaign',audience:'Audience',deliverables:'Deliverables',due:'Date',budget:'Budget',source:'Project link',
 team:'Team',approach:'Approach and estimate',portfolio:'Work example',scope:'Scope',summary:'Deliverables',result:'Result link',outcome:'Outcome',note:'Review notes'};

export function mountCollaborationDesk(dialog,{open,close}){
 const by=id=>dialog.querySelector('#collab-'+id);
 const form=by('form'),fields=by('fields'),status=by('status'),importer=by('import'),download=by('download');
 let order=null,busy=false;
 const releasePanel=by('release-panel'),releaseURL=by('release-url'),lookUp=by('release-lookup'),apply=by('release-apply');
 const preview=by('release-preview'),lookupStatus=by('release-status');
 let sourcePreview=null,applied=null,lookup=null;
 function clearLookup(){
  lookup?.abort();lookup=null;sourcePreview=null;preview.hidden=true;lookUp.disabled=false;lookupStatus.textContent='';
 }
 releaseURL.oninput=()=>clearLookup();
 lookUp.onclick=async()=>{
  clearLookup();
  const controller=new AbortController();lookup=controller;lookUp.disabled=true;lookupStatus.textContent='Reading the selected public release…';
  let timedOut=false;
  const timer=setTimeout(()=>{timedOut=true;controller.abort();},8500);
  try{
   const info=await readPublicRelease(releaseURL.value,{signal:controller.signal});
   if(lookup!==controller||order)return;
   sourcePreview=info;
   by('release-title').textContent=info.title;
   by('release-date').textContent=info.release.tag+' · '+info.release.publishedDay+(info.release.prerelease?' · Pre-release':'');
   by('release-notes').textContent=info.release.excerpt||'No release notes were supplied.';
   const go=by('release-source');go.href=info.url;go.textContent='Open original GitHub release ↗';
   preview.hidden=false;lookupStatus.textContent='Preview only. No draft fields have changed.';
  }catch(e){
   if(lookup===controller)lookupStatus.textContent=timedOut?'GitHub did not respond. You can enter the link manually.':e.message;
  }finally{clearTimeout(timer);if(lookup===controller){lookup=null;lookUp.disabled=false;}}
 };
 apply.onclick=()=>{
  if(!sourcePreview||order||busy)return;
  const title=fields.querySelector('[name="title"]'),source=fields.querySelector('[name="source"]');
  if(!title||!source)return;
  // Never replace a title the company already wrote.
  if(!title.value.trim())title.value=sourcePreview.title;
  source.value=sourcePreview.url;applied=sourcePreview;
  lookupStatus.textContent='Release added to the draft. Enter the audience, deliverables, date and budget yourself.';
 };

 const message=s=>status.textContent=s;
 const node=(tag,text)=>{const e=document.createElement(tag);if(text)e.textContent=text;return e;};
 function field([key,text,type='text',required=true]){
  const label=node('label'),input=node(type==='area'?'textarea':type==='outcome'?'select':'input');
  input.name=key;input.required=required;input.setAttribute('aria-label',text);
  if(type==='checkbox')label.className='collab-confirm';
  if(type==='area'){input.rows=3;input.maxLength=240;}
  else if(type==='outcome'){
   const entries={'':'Choose one',accepted:'Accepted','changes-requested':'Changes requested'};
   for(const [value,title] of Object.entries(entries)){const opt=node('option',title);opt.value=value;input.append(opt);}
  }else{
   input.type=type;
   if(type==='text'||type==='url')input.maxLength=type==='url'?360:100;
   if(type==='url')input.placeholder='https://…';
  }
  if(type==='checkbox')label.append(input,node('span',text));else label.append(node('span',text),input);
  fields.append(label);
 }
 function paint(){
  const last=order?.records.at(-1),next=STAGES[order?.records.length??0];
  const title=by('state');title.textContent=last?STAGE_LABELS[last.kind]+' · in this file':'New collaboration brief';
  const desc=by('next');
  desc.textContent=next==='brief'?'Create a brief, or open a packet from a teammate.':next?
   'Next: '+human[next]+' prepares the '+STAGE_LABELS[next].toLowerCase()+'.':
   last.data.outcome==='accepted'?'This file records acceptance.':'This file records a request for changes. Agree on revisions outside this pilot.';
  const history=by('history');history.replaceChildren();history.hidden=!order;
  if(order)for(const stage of order.records){
   const detail=node('details'),sum=node('summary',STAGE_LABELS[stage.kind]),data=node('dl');
   detail.open=stage===last;detail.append(sum,data);
   for(const [key,value] of Object.entries(stage.data)){
    if(value===''||typeof value==='boolean')continue;
    if(key==='release'){
     data.append(node('dt','GitHub release'),node('dd',value.tag+' · '+value.publishedDay+(value.prerelease?' · Pre-release':'')));
     if(value.excerpt)data.append(node('dt','Release excerpt'),node('dd',value.excerpt));
     continue;
    }
    const dd=node('dd');
    if(['source','portfolio','result'].includes(key)){
     const a=node('a','Open '+captions[key].toLowerCase()+' ↗');a.href=value;a.title=value;a.target='_blank';a.rel='noopener noreferrer';dd.append(a);
    }else dd.textContent=key==='outcome'?(value==='accepted'?'Accepted':'Changes requested'):value;
    data.append(node('dt',captions[key]),dd);
   }
   history.append(detail);
  }
  releasePanel.hidden=next!=='brief';
  if(next!=='brief'){clearLookup();releasePanel.open=false;applied=null;}
  fields.replaceChildren();form.hidden=!next;
  if(next){for(const definition of model[next].fields)field(definition);by('submit').textContent=model[next].action;}
  by('clear').hidden=!order;download.hidden=!order;
  by('submit').disabled=download.disabled=importer.disabled=busy;
 }
 form.onsubmit=async e=>{
  e.preventDefault();if(busy)return;
  const patch={};for(const el of fields.elements)if(el.name)patch[el.name]=el.type==='checkbox'?el.checked:el.value;
  if(!order&&applied&&patch.source===applied.url)patch.release=applied.release;
  busy=true;by('submit').disabled=importer.disabled=download.disabled=true;
  try{
   const next=await advanceOrder(order,patch);
   order=next;busy=false;paint();message('Ready on this device. Download it to share manually. Nothing was sent.');by('state').focus();
  }catch(err){busy=false;by('submit').disabled=importer.disabled=download.disabled=false;message(err.message);}
 };
 importer.onchange=async()=>{
  const file=importer.files?.[0];importer.value='';if(!file||busy)return;
  busy=true;by('submit').disabled=importer.disabled=download.disabled=true;
  try{
   if(file.size>MAX_ORDER_BYTES)throw Error('Use a collaboration JSON file up to 16 KiB.');
   const incoming=await readOrder(await file.text());
   if(!extendsOrder(order,incoming))throw Error('This does not extend the open packet. Clear the preview to open another.');
   order=incoming;busy=false;paint();message('File preview only. Verify the sender outside Orbfolk.');by('state').focus();
  }catch(err){busy=false;by('submit').disabled=importer.disabled=download.disabled=false;message(err.message);}
 };
 download.onclick=()=>{
  if(busy||!order)return;
  const url=URL.createObjectURL(new Blob([JSON.stringify(order,null,2)+'\n'],{type:'application/json'}));
  const a=node('a');a.href=url;a.download='orbfolk-'+order.records.at(-1).kind+'-'+order.id.slice(0,8)+'.json';
  dialog.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),4000);
  message('Downloaded locally. Nothing was sent, paid or published.');
 };
 by('clear').onclick=()=>{if(busy)return;order=null;applied=null;releaseURL.value='';clearLookup();paint();message('Preview cleared. Downloaded files are unchanged.');by('state').focus();};
 dialog.addEventListener('close',()=>{applied=null;clearLookup();});
 by('close').onclick=()=>close(dialog);
 return {show(){paint();message('');open(dialog);by('state').focus();}};
}
