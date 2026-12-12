import {validationBrief,parseValidation,validateWorkshopImage,validationExhibit} from './workshop-validation.js';
import {workspaceTaskBrief,approvedReleaseText,frameStarterDraft,TASK_ROLES,TASK_TOOLS} from './workshop-delivery.js';
import {durationFromLocalVideo,identifyReviewClip,parseVisualReview,visualReviewBrief} from './workshop-visual.js';
import {HANDOFF_LABELS, workerStatus, workshopHandoff} from './workshop-handoff.js';
import {readWorkshopSource, SourceProblem} from './workshop-source.js';

const roles={
 rivet:'Rivet prepares a traceable version of the prototype for handoff.',
 frame:'Frame prepares a local demo outline from the checked PR, then waits for your review.',
};

export function initWorkshopCrew(panel,{sendWorker=(_id,_station,_label,work,after)=>{Promise.resolve(work()).then(after);return true;},onChange=()=>{}}={}) {
 const by=id=>panel.querySelector('#crew-'+id);
 const role=by('role'),note=by('check'),evidence=by('evidence');
 const accept=by('approve'),revise=by('return'),reset=by('reset');
 const live=by('live'),exhibit=by('exhibit'),recheck=by('recheck');
 const release=by('release-export'),unapprove=by('unapprove');
 const revisionNote=by('revision-note');
 const route=by('route'),provenance=by('provenance'),deliverable=by('deliverable');
 const pr=by('pr-number'),creative=by('creative-return'),creativeText=by('creative-json'),creativeError=by('creative-status');
 const people=[...panel.querySelectorAll('[data-crew-worker]')];
 const handoff=workshopHandoff();
 let request=null,queued=false,timer=0;
 const validation=by('local-validation'),validationJson=by('validation-json'),validationImage=by('validation-image');
 const validationStatus=by('validation-status'),validationResult=by('validation-result');
 const stand=document.getElementById('validation-stand'),standButton=by('validation-stand');
 const standPart=id=>stand.querySelector('#validation-stand-'+id);
 let evidenceUrl='',validationSource='',validationAttempt=0,validating=false,localResult=null;
 function closeStand(){
  if(stand.open)stand.close();
  standPart('image').removeAttribute('src');standPart('source').removeAttribute('href');
  for(const id of ['work','ci','tests'])standPart(id).textContent='';
 }
 standPart('close').onclick=closeStand;
 stand.addEventListener('close',()=>{if(!stand.open&&!standButton.hidden&&!standButton.disabled)standButton.focus({preventScroll:true});});
 stand.addEventListener('cancel',e=>{e.preventDefault();closeStand();});
 standButton.onclick=()=>{if(!standButton.disabled&&localResult)verify('validation-stand',true);};
 function clearEvidence(clearForm=false){
  validationAttempt++;validating=false;localResult=null;closeStand();
  if(evidenceUrl)URL.revokeObjectURL(evidenceUrl);
  evidenceUrl='';validationResult.hidden=true;by('validation-preview').removeAttribute('src');
  validationStatus.textContent='';
  if(clearForm){validationSource='';validationJson.value='';validationImage.value='';}
 }
 function paintValidation(item,phase){
  const usable=Boolean(item?.sha)&&['review','accepted','exhibit'].includes(phase);
  if(validationSource&&(!usable||validationSource!==item?.sha))clearEvidence(true);
  validation.hidden=!usable;if(!usable)validation.open=false;
  by('validation-brief').disabled=by('validation-import').disabled=standButton.disabled=Boolean(request||queued||validating);
  standButton.hidden=!usable||!localResult||localResult.tests.failed!==0;
  by('validation-stand-hint').textContent=!localResult?'':localResult.tests.failed?
   'Fix the reported local failures before previewing this exhibit.':
   'Check the image for private information before approving. Approval opens a preview here, not a public exhibit.';
 }
 validationJson.oninput=validationImage.onchange=()=>{clearEvidence();paintValidation(handoff.item,handoff.phase);};
 by('validation-brief').onclick=()=>{
  if(validation.hidden||request||queued||validating)return;
  const brief=validationBrief(handoff.item);
  downloadWorkshop(JSON.stringify(brief,null,2),'orbfolk-validation-pr-'+brief.source.pull+'.json','application/json');
 };
 by('validation-import').onclick=async()=>{
  if(validation.hidden||request||queued||validating)return;
  clearEvidence();
  const item=handoff.item,attempt=validationAttempt;
  validationSource=item.sha;validating=true;paintValidation(item,handoff.phase);
  validationStatus.textContent='Checking the screenshot locally and rechecking the public revision…';
  const current=()=>attempt===validationAttempt&&item.sha===handoff.item?.sha;
  try{
   const result=parseValidation(validationJson.value,item);
   const image=await validateWorkshopImage(validationImage.files?.[0],result.pngSha256);
   const decoded=await createImageBitmap(image).catch(()=>{throw Error('This PNG could not be displayed. Choose the original browser screenshot.');});
   decoded.close();
   if(!current())return;
   if(!await verify('recheck',true)){
    if(current())validationStatus.textContent='Could not recheck the public revision. No local evidence was accepted.';
    return;
   }
   if(!current())return;
   evidenceUrl=URL.createObjectURL(image);
   by('validation-preview').src=evidenceUrl;
   by('validation-tests').textContent=result.tests.passed+' passed · '+result.tests.failed+' failed · '+item.revision;
   by('validation-observation').textContent=result.browser.environment+' · '+result.browser.observation;
   localResult=result;validationResult.hidden=false;
   validationStatus.textContent='Revision and screenshot checksum match. Observations are supplied by the local reviewer, not by GitHub CI.';
  }catch(e){if(current())validationStatus.textContent=e.message;}
  finally{if(current()){validating=false;paintValidation(handoff.item,handoff.phase);}}
 };
 const visual=by('visual-review'),clipInput=by('review-clip'),reviewBrief=by('review-brief'),reviewImport=by('review-import');
 const reviewText=by('review-json'),reviewStatus=by('review-status'),reviewList=by('review-notes');
 let clip=null,clipVersion=0,clipSource='',reviewing=false;
 function clearVisual(){
  clip=null;clipVersion++;clipSource='';reviewList.replaceChildren();reviewList.hidden=true;
  clipInput.value='';reviewText.value='';reviewStatus.textContent='';
 }
 function paintVisual(item,phase){
  const open=Boolean(item?.sha)&&['review','accepted','exhibit'].includes(phase);
  if(clipSource&&(!open||clipSource!==item?.sha))clearVisual();
  visual.hidden=!open;if(!open)visual.open=false;
  reviewBrief.disabled=reviewImport.disabled=!clip||Boolean(queued||request||reviewing);
 }
 clipInput.onchange=async()=>{
  const file=clipInput.files?.[0],expected=handoff.item?.sha;
  const version=++clipVersion;clip=null;clipSource=expected??'';
  reviewList.replaceChildren();reviewList.hidden=true;reviewText.value='';paint();
  if(!file||!expected){reviewStatus.textContent='';return;}
  reviewStatus.textContent='Reading clip metadata on this device…';
  try{
   const identified=await identifyReviewClip(file,durationFromLocalVideo);
   if(version!==clipVersion||expected!==handoff.item?.sha)return;
   clip=identified;
   reviewStatus.textContent=(clip.durationMs/1000).toFixed(2)+' seconds · clip fingerprint ready. No upload.';
  }catch(e){if(version===clipVersion)reviewStatus.textContent=e.message;}
  if(version===clipVersion)paint();
 };
 reviewBrief.onclick=()=>{
  if(reviewBrief.disabled)return;
  const brief=visualReviewBrief(handoff.item,clip);
  downloadWorkshop(JSON.stringify(brief,null,2),'orbfolk-visual-review-pr-'+brief.source.pull+'.json','application/json');
 };
 reviewImport.onclick=async()=>{
  if(reviewImport.disabled)return;
  const version=clipVersion,expected=handoff.item?.sha;
  let notes;
  try{notes=parseVisualReview(reviewText.value,handoff.item,clip);}
  catch(e){reviewStatus.textContent=e.message;return;}
  reviewing=true;paint();
  const valid=await verify('recheck',true);reviewing=false;
  if(version!==clipVersion||expected!==handoff.item?.sha||!valid){paint();return;}
  reviewList.replaceChildren(...notes.map(note=>{
   const li=document.createElement('li'),label=document.createElement('strong'),copy=document.createElement('p');
   label.textContent=(note.startMs/1000).toFixed(2)+'–'+(note.endMs/1000).toFixed(2)+' s · '+note.verdict;
   copy.textContent=note.observation+' Next edit: '+note.nextEdit;li.append(label,copy);return li;
  }));reviewList.hidden=false;reviewStatus.textContent='Editing notes only. No release was approved.';paint();
 };
 const select=id=>{
  if(!Object.hasOwn(roles,id))return;
  role.hidden=false;role.textContent=roles[id];
  for(const b of people)b.setAttribute('aria-pressed',String(b.dataset.crewWorker===id));
 };
 for(const b of people)b.onclick=()=>select(b.dataset.crewWorker);
 function setNote(message=''){note.textContent=message;note.hidden=!message;}
 function paint(){
  const {phase,item,delivery}=handoff;
  const [,status]=HANDOFF_LABELS[phase];
  const states=phase==='idle'&&!item&&!request?['On the planet','On the planet']:workerStatus(handoff,Boolean(request));
  ['rivet','frame'].forEach((id,i)=>{
    if(by(id+'-status').textContent!==states[i])by(id+'-status').textContent=states[i];
  });
  revisionNote.hidden=!item?.revisedBy;
  revisionNote.textContent=item?.revisedBy==='frame'?'Showcase revised · engineering sample v'+item.engineeringRevision+' unchanged.':
    item?.revisedBy==='rivet'?'Engineering sample v'+item.engineeringRevision+' · review the handoff again.':'';
  by('storyboard-opening').textContent=item?.revisedBy==='frame'?'Open Particle on a close-up of the explorer':'Choose a point on Particle';
  by('work-status').textContent=queued&&!request?'Worker is walking to the work site.':phase==='idle'&&!item&&!request?'No active work order. The crew is out on the planet.':
     phase==='returned'&&handoff.returnedTo==='frame'?'Returned to Frame for a showcase revision. Engineering evidence is unchanged.':
     phase==='returned'&&handoff.returnedTo==='rivet'?'Returned to Rivet for engineering changes. The current showcase is no longer ready for review.':
     phase==='review'&&item?.sha?(delivery?'Review the draft against the checked revision.':'Engineering checks passed. Frame can prepare a private demo outline.'):
     phase==='accepted'?'Approved for local preview. You still decide whether to open the display stand.':status;
  by('work-title').textContent=item?.title??'From prototype to Demo';
  by('item').hidden=!item;
  provenance.hidden=!item;
  deliverable.hidden=!['review','accepted','exhibit'].includes(phase)||Boolean(item?.sha);
  const actual=by('actual-delivery');
  actual.hidden=!delivery||!['review','accepted','exhibit'].includes(phase);
  by('actual-origin').textContent=handoff.origin==='starter'?'FRAME · LOCAL OUTLINE':'FRAME · IMPORTED DRAFT';
  by('actual-title').textContent=delivery?.title??'';
  by('actual-post').textContent=delivery?.post??'';
  const shots=by('actual-shots');shots.replaceChildren();
  for(const shot of delivery?.shots??[]){const li=document.createElement('li');li.textContent=shot;shots.append(li);}
  const canImport=Boolean(item?.sha)&&(phase==='review'||(phase==='returned'&&handoff.returnedTo==='frame'));
  creative.hidden=!canImport;by('creative-import').disabled=Boolean(request||queued);
  if(!canImport){creative.open=false;creativeText.value='';creativeError.textContent='';}
  if(phase!=='review'){route.hidden=true;revise.setAttribute('aria-expanded','false');}
  by('source').textContent=item?.source??'';
  by('revision').textContent=item?.revision??'';
  evidence.hidden=!item?.url;
  if(item?.url)evidence.href=item.url;else evidence.removeAttribute('href');
  live.hidden=!!item&&phase!=='stale'&&!(item.sha&&phase==='returned'&&handoff.returnedTo==='rivet');
  pr.disabled=!!request||Boolean(item);
  live.textContent=(phase==='stale'||phase==='returned')?'Check the latest revision':'Check GitHub PR';
  revise.hidden=phase!=='review'||Boolean(item?.sha&&!delivery);
  accept.hidden=revise.hidden;
  exhibit.hidden=phase!=='accepted';
  unapprove.hidden=!['accepted','exhibit'].includes(phase)||!item?.sha;
  release.hidden=unapprove.hidden||!delivery;
  recheck.hidden=!item?.sha||!['review','accepted','exhibit'].includes(phase);
  reset.hidden=!item;
  for(const b of [accept,revise,exhibit,recheck,release,unapprove,reset])b.disabled=Boolean(request||queued);
  live.disabled=Boolean(request||queued);
  paintVisual(item,phase);paintValidation(item,phase);onChange();
 }
 function resetWork(){
  provenance.open=false;request?.abort();request=null;queued=false;clearTimeout(timer);clearVisual();clearEvidence(true);handoff.reset();setNote();paint();
 }
 function dispatch(id,station,label,action){
  if(request||queued)return false;
  if(action==='load'&&!handoff.item&&!pr.reportValidity())return false;
  queued=true;paint();
  const sent=sendWorker(id,station,label,async()=>{
   try{return await verify(action,true);}finally{queued=false;paint();}
  },succeeded=>{
   if(action==='load'&&succeeded&&handoff.phase==='review'&&!handoff.delivery)sendDraft();
  },{follow:action!=='draft'});
  if(sent===false){queued=false;paint();return false;}
  return true;
 }
 function sendDraft(){
  return handoff.phase==='review'&&Boolean(handoff.item?.sha)&&!handoff.delivery
    &&dispatch('frame','showcase','Preparing a private demo outline','draft');
 }
 async function verify(action,fromPlanet=false){
  if(request||(!fromPlanet&&(!panel.open||queued))||(action==='approve'&&(handoff.phase!=='review'||!handoff.delivery)))return false;
  let success=false;
  const expected=action==='load'?undefined:handoff.item?.sha;
  const standAttempt=validationAttempt;
  const number=handoff.item?.number??(pr.validity.valid?Number(pr.value):NaN);
  if(action!=='load'&&!expected)return;
  const controller=new AbortController();request=controller;paint();
  setNote('Checking the public GitHub revision and its checks…');onChange();
  const timeout=setTimeout(()=>controller.abort('timeout'),10000);
  let focus;
  try{
   const receipt=await readWorkshopSource(globalThis.fetch,controller.signal,expected,number);
   if(request!==controller)return;
   setNote(receipt.count+' passing checks on '+receipt.revision+'.');
   if(action==='load'){
    if(handoff.phase==='returned'&&handoff.returnedTo==='rivet'){
     if(handoff.item.sha===receipt.sha){setNote('No new engineering revision yet. The draft was not approved.');return false;}
     handoff.reset();
    }
    if(handoff.phase==='stale')handoff.reset();
    if(!handoff.beginReal(receipt))return false;
    handoff.progress('review');paint();
   }else if(action==='draft'){
    if(handoff.phase!=='review'||handoff.delivery||handoff.item?.sha!==receipt.sha)return false;
    handoff.attachDelivery(JSON.stringify(frameStarterDraft(receipt)),'starter');
    setNote('Private outline ready. Review it before approving. Nothing was recorded or published.');
    paint();
   }else if(action==='validation-stand'){
    if(standAttempt!==validationAttempt||!panel.closest('dialog')?.open||!evidenceUrl)return false;
    const card=validationExhibit(handoff.item,localResult,receipt);
    if(!card)return false;
    standPart('work').textContent=card.title;
    standPart('ci').textContent=card.passingChecks+' passing checks · '+card.revision;
    standPart('source').href=card.url;
    standPart('tests').textContent=card.localPassed+' passed · 0 failed';
    standPart('image').src=evidenceUrl;
    if(!stand.open)stand.showModal();
    standPart('title').focus({preventScroll:true});
   }else if(action==='approve'&&handoff.decide(true)){paint();focus=exhibit;}
   else if(action==='exhibit'&&handoff.exhibit()){paint();focus=recheck;}
   else if(action==='export'){
    const value=approvedReleaseText(handoff,receipt);
    downloadWorkshop(value,'orbfolk-release-pr-'+receipt.number+'-'+receipt.revision+'.txt','text/plain;charset=utf-8');
    setNote('Approved draft downloaded. Nothing was published or sent.');
   }
   success=true;
   if(handoff.phase==='exhibit'){
    clearTimeout(timer);
    timer=setTimeout(()=>verify('recheck'),240000);
   }
  }catch(e){
   if(request!==controller)return;
   if(action!=='load'){
    clearTimeout(timer);handoff.invalidate();
   }
   setNote(e instanceof SourceProblem?e.message:'Could not verify GitHub now. No work was approved or shared.');
  }finally{
   clearTimeout(timeout);
   if(request===controller){request=null;paint();if(panel.open)focus?.focus({preventScroll:true});}
  }
  return success;
 }
 live.onclick=()=>dispatch('rivet','arthera','Checking public pull request','load');
 function downloadWorkshop(value,name,type){
   const url=URL.createObjectURL(new Blob([value],{type}));
   const link=document.createElement('a');link.href=url;link.download=name;
   document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
 }
 release.onclick=()=>{if(!release.hidden&&!request)verify('export');};
 unapprove.onclick=()=>{
  if(request||!handoff.reopenReview())return;
  clearTimeout(timer);
  setNote('Approval cleared. Review again before exporting or opening the stand.');
  paint();accept.focus({preventScroll:true});
 };
 function fillChoices(select,choices){
  select.replaceChildren();
  for(const [id,name] of Object.entries(choices)){const option=document.createElement('option');option.value=id;option.textContent=name;select.append(option);}
 }
 fillChoices(by('brief-role'),TASK_ROLES);by('brief-role').value='creative';
 fillChoices(by('brief-tool'),TASK_TOOLS);
 by('brief-download').onclick=()=>{
  if(creative.hidden||request)return;
  try{downloadBrief(by('brief-role').value,by('brief-tool').value);}
  catch(e){creativeError.textContent=e.message;}
 };
 function downloadBrief(role='creative',tool='any'){
  if(creative.hidden||request||queued)return false;
  const brief=workspaceTaskBrief(handoff.item,role,tool);
  downloadWorkshop(JSON.stringify(brief,null,2),'orbfolk-'+brief.role+'-pr-'+brief.source.pull+'.json','application/json');return true;
 }
 by('creative-import').onclick=()=>{
  if(creative.hidden||request)return;
  try{
   importDelivery(creativeText.value);
   creativeText.value='';creativeError.textContent='Result loaded. Review it before approving.';paint();
   by('actual-title').focus({preventScroll:true});
  }catch(e){creativeError.textContent=e.message;}
 };
 function importDelivery(raw){if(request||queued)throw Error('Wait for the current check to finish.');const result=handoff.attachDelivery(raw);paint();return result;}
 accept.onclick=()=>{
  if(handoff.item?.sha){if(handoff.delivery)return verify('approve');return;}
  if(handoff.decide(true)){paint();exhibit.focus({preventScroll:true});}
 };
 revise.onclick=()=>{
  route.hidden=!route.hidden;revise.setAttribute('aria-expanded',String(!route.hidden));
  if(!route.hidden)by('to-rivet').focus();
 };
 for(const who of ['rivet','frame'])by('to-'+who).onclick=()=>{
  if(!handoff.returnTo(who))return;
  select(who);paint();
  (who==='frame'&&!creative.hidden?creative.querySelector('summary'):reset).focus({preventScroll:true});
 };
 exhibit.onclick=()=>dispatch('frame','showcase','Verifying the approved showcase','exhibit');
 recheck.onclick=()=>verify('recheck');
 reset.onclick=()=>{resetWork();live.focus({preventScroll:true});};
 paint();
 return {close(){panel.open=false;},reset:resetWork,select,importDelivery,
  snapshot:()=>({phase:handoff.phase,item:handoff.item,delivery:handoff.delivery,origin:handoff.origin,returnedTo:handoff.returnedTo,busy:Boolean(request||queued),note:note.textContent}),
  assign(number){
   if(!handoff.item){
    if(!Number.isSafeInteger(number)||number<1||number>9999999)return false;
    pr.value=String(number);
   }else if(handoff.phase!=='stale'&&!(handoff.phase==='returned'&&handoff.returnedTo==='rivet'))return false;
   return dispatch('rivet','arthera','Checking public pull request','load');
  },
  sendDraft,
  approve(){return verify('approve',true);},
  showcase(){return handoff.phase==='accepted'&&dispatch('frame','showcase','Verifying the approved showcase','exhibit');},
  downloadBrief
 };
}
