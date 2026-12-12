import {workshopBriefFile,approvedReleaseText} from './workshop-delivery.js';
import {HANDOFF_LABELS, workerStatus, workshopHandoff} from './workshop-handoff.js';
import {readWorkshopSource, SourceProblem} from './workshop-source.js';

const roles={
 rivet:'Rivet prepares a traceable version of the prototype for handoff.',
 frame:'Frame checks the handoff and presents approved work in the private preview.',
};

export function initWorkshopCrew(panel) {
 const by=id=>panel.querySelector('#crew-'+id);
 const stage=by('stage'),poster=by('poster'),role=by('role'),note=by('check'),evidence=by('evidence');
 const receive=by('receive'),accept=by('approve'),revise=by('return'),reset=by('reset');
 const live=by('live'),exhibit=by('exhibit'),recheck=by('recheck');
 const release=by('release-export'),unapprove=by('unapprove');
 const resume=by('resume'),revisionNote=by('revision-note');
 const route=by('route'),provenance=by('provenance'),deliverable=by('deliverable');
 const pr=by('pr-number'),creative=by('creative-return'),creativeText=by('creative-json'),creativeError=by('creative-status');
 const people=[...panel.querySelectorAll('[data-crew-worker]')];
 const handoff=workshopHandoff();
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let attempt=null,request=null,player=null,raf=0,frameSequence=0,started=false,timer=0,ready=false;
 const select=id=>{
  if(!Object.hasOwn(roles,id))return;
  role.hidden=false;role.textContent=roles[id];
  for(const b of people)b.setAttribute('aria-pressed',String(b.dataset.crewWorker===id));
 };
 for(const b of people)b.onclick=()=>select(b.dataset.crewWorker);
 function setNote(message=''){note.textContent=message;note.hidden=!message;}
 function paint(){
  const {phase,item,delivery}=handoff;
  const [label,status]=HANDOFF_LABELS[phase];
  stage.dataset.phase=phase;
  const states=workerStatus(handoff,Boolean(request));
  ['rivet','frame'].forEach((id,i)=>{
    if(by(id+'-status').textContent!==states[i])by(id+'-status').textContent=states[i];
  });
  resume.hidden=phase!=='returned'||!item||Boolean(item.sha)||!handoff.returnedTo;
  revisionNote.hidden=!item?.revisedBy;
  revisionNote.textContent=item?.revisedBy==='frame'?'Showcase revised · engineering sample v'+item.engineeringRevision+' unchanged.':
    item?.revisedBy==='rivet'?'Engineering sample v'+item.engineeringRevision+' · review the handoff again.':'';
  by('storyboard-opening').textContent=item?.revisedBy==='frame'?'Open Particle on a close-up of the explorer':'Choose a point on Particle';
  by('phase').textContent=label;
  by('work-status').textContent=started&&phase==='idle'?'Work just arrived.':
     phase==='returned'&&handoff.returnedTo==='frame'?'Returned to Frame for a showcase revision. Engineering evidence is unchanged.':
     phase==='returned'&&handoff.returnedTo==='rivet'?'Returned to Rivet for engineering changes. The current showcase is no longer ready for review.':
     phase==='review'&&item?.sha?(delivery?'Review the imported draft against the checked revision.':'Engineering checks passed. Bring back a creative result before approving.'):
     phase==='accepted'?'Approved for local preview. You still decide whether to open the display stand.':status;
  by('work-title').textContent=item?.title??'From prototype to Demo';
  by('item').hidden=!item;
  provenance.hidden=!item;
  deliverable.hidden=!['review','accepted','exhibit'].includes(phase)||Boolean(item?.sha);
  const actual=by('actual-delivery');
  actual.hidden=!delivery||!['review','accepted','exhibit'].includes(phase);
  by('actual-title').textContent=delivery?.title??'';
  by('actual-post').textContent=delivery?.post??'';
  const shots=by('actual-shots');shots.replaceChildren();
  for(const shot of delivery?.shots??[]){const li=document.createElement('li');li.textContent=shot;shots.append(li);}
  const canImport=Boolean(item?.sha)&&(phase==='review'||(phase==='returned'&&handoff.returnedTo==='frame'));
  creative.hidden=!canImport;by('creative-import').disabled=Boolean(request);
  if(!canImport){creative.open=false;creativeText.value='';creativeError.textContent='';}
  if(phase!=='review'){route.hidden=true;revise.setAttribute('aria-expanded','false');}
  by('source').textContent=item?.source??'';
  by('revision').textContent=item?.revision??'';
  evidence.hidden=!item?.url;
  if(item?.url)evidence.href=item.url;else evidence.removeAttribute('href');
  receive.hidden=!!item;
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
  for(const b of [accept,revise,exhibit,recheck,release,unapprove])b.disabled=!!request;
  live.disabled=!!request||!ready;
 }
 function interrupt(){frameSequence++;cancelAnimationFrame(raf);started=false;}
 function resetWork(){
  provenance.open=false;
  request?.abort();request=null;clearTimeout(timer);interrupt();handoff.reset();setNote();player?.draw(0);paint();
 }
 function teardown(){
  panel.open=false;ready=false;attempt?.abort();attempt=null;
  resetWork();player?.dispose();player=null;
  stage.removeAttribute('data-renderer');poster.hidden=false;receive.disabled=true;
  role.textContent='Rivet checks the build. Frame prepares the showcase.';people.forEach(b=>b.setAttribute('aria-pressed','false'));
 }
 panel.addEventListener('toggle',async()=>{
  if(!panel.open){teardown();return;}
  if(attempt)return;
  const controller=new AbortController();attempt=controller;
  poster.querySelector('source').srcset ||= new URL('./workshop/crew-desktop.webp',import.meta.url).href;
  const image=poster.querySelector('img');
  if(!image.hasAttribute('src'))image.src=new URL('./workshop/crew.webp',import.meta.url).href;
  try{
   const [{mountWorkerStage},{default:model}]=await Promise.all([import('./worker-stage.js'),import('./workshop/crew-model.mjs')]);
   if(controller.signal.aborted)return;
   const mounted=await mountWorkerStage(stage,model,controller.signal,select);
   if(controller.signal.aborted){mounted.dispose();return;}
   player=mounted;poster.hidden=true;stage.dataset.renderer='webgl';
  }catch{
   if(controller.signal.aborted)return;
   stage.dataset.renderer='poster';
  }
  if(!controller.signal.aborted){ready=true;receive.disabled=false;paint();}
 });
 function motionTimeline(length,draw,after){
  const token=++frameSequence;let prev=performance.now(),elapsed=0;
  function animate(now){
   if(token!==frameSequence)return;
   elapsed+=Math.min(.23,Math.max(0,(now-prev)/1000));prev=now;
   const t=Math.min(length,elapsed);draw(t);
   if(t<length)raf=requestAnimationFrame(animate);else after?.();
  }
  raf=requestAnimationFrame(animate);
 }
 function arrival(){
  started=true;paint();
  if(!player||motion.matches){
   player?.draw(player.duration);handoff.progress('review');paint();(accept.hidden?creative.querySelector('summary'):accept).focus({preventScroll:true});return;
  }
  stage.tabIndex=-1;stage.focus({preventScroll:true});
  motionTimeline(player.duration,t=>{
   player.draw(t);
   const next=t>=player.duration?'review':t>=2.25?'confirm':t>=1.23?'turn':t>=.79?'eyes':null;
   if(next&&handoff.progress(next))paint();
  },()=>{if(document.activeElement===stage)(accept.hidden?creative.querySelector('summary'):accept).focus({preventScroll:true});});
 }
 function move(place){
  if(!player)return;
  if(motion.matches)player.disposition(place,1);
  else motionTimeline(.9,t=>player.disposition(place,t/.9));
 }
 receive.onclick=()=>{if(handoff.beginSample())arrival();};
 resume.onclick=()=>{if(handoff.resumeSample()){player?.draw(0);arrival();}};
 async function verify(action){
  if(request||!panel.open||!ready)return;
  const expected=action==='load'?undefined:handoff.item?.sha;
  const number=handoff.item?.number??(pr.validity.valid?Number(pr.value):NaN);
  if(action!=='load'&&!expected)return;
  const controller=new AbortController();request=controller;paint();
  setNote('Checking the public GitHub revision and its checks…');
  const timeout=setTimeout(()=>controller.abort('timeout'),10000);
  let focus;
  try{
   const receipt=await readWorkshopSource(globalThis.fetch,controller.signal,expected,number);
   if(request!==controller)return;
   setNote(receipt.count+' passing checks on '+receipt.revision+'.');
   if(action==='load'){
    if(handoff.phase==='returned'&&handoff.returnedTo==='rivet'){
     if(handoff.item.sha===receipt.sha){setNote('No new engineering revision yet. The draft was not approved.');return;}
     handoff.reset();
    }
    if(handoff.phase==='stale')handoff.reset();
    if(handoff.beginReal(receipt))arrival();
   }else if(action==='approve'&&handoff.decide(true)){paint();focus=exhibit;}
   else if(action==='exhibit'&&handoff.exhibit()){paint();move('exhibit');focus=recheck;}
   else if(action==='export'){
    const value=approvedReleaseText(handoff,receipt);
    downloadWorkshop(value,'orbfolk-release-pr-'+receipt.number+'-'+receipt.revision+'.txt','text/plain;charset=utf-8');
    setNote('Approved draft downloaded. Nothing was published or sent.');
   }
   if(handoff.phase==='exhibit'){
    clearTimeout(timer);
    timer=setTimeout(()=>verify('recheck'),240000);
   }
  }catch(e){
   if(request!==controller)return;
   if(action!=='load'){
    clearTimeout(timer);interrupt();handoff.invalidate();player?.draw(0);
   }
   setNote(e instanceof SourceProblem?e.message:'Could not verify GitHub now. No work was approved or shared.');
  }finally{
   clearTimeout(timeout);
   if(request===controller){request=null;paint();focus?.focus({preventScroll:true});}
  }
 }
 live.onclick=()=>verify('load');
 function downloadWorkshop(value,name,type){
   const url=URL.createObjectURL(new Blob([value],{type}));
   const link=document.createElement('a');link.href=url;link.download=name;
   document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);
 }
 release.onclick=()=>{if(!release.hidden&&!request)verify('export');};
 unapprove.onclick=()=>{
  if(request||!handoff.reopenReview())return;
  clearTimeout(timer);interrupt();player?.draw(player.duration);
  setNote('Approval cleared. Review again before exporting or opening the stand.');
  paint();accept.focus({preventScroll:true});
 };
 by('brief-download').onclick=()=>{
  if(creative.hidden||request)return;
  try{
   const brief=workshopBriefFile(handoff.item);
   downloadWorkshop(JSON.stringify(brief,null,2),'orbfolk-frame-pr-'+brief.source.pull+'.json','application/json');
  }catch(e){creativeError.textContent=e.message;}
 };
 by('creative-import').onclick=()=>{
  if(creative.hidden||request)return;
  try{
   handoff.attachDelivery(creativeText.value);
   creativeText.value='';creativeError.textContent='Result loaded. Review it before approving.';paint();
   by('actual-title').focus({preventScroll:true});
  }catch(e){creativeError.textContent=e.message;}
 };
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
  if(who==='rivet')move('bench');else player?.draw(player.duration);
  (who==='frame'&&!creative.hidden?creative.querySelector('summary'):resume.hidden?reset:resume).focus({preventScroll:true});
 };
 exhibit.onclick=()=>{
  if(handoff.item?.sha)return verify('exhibit');
  if(handoff.exhibit()){paint();move('exhibit');reset.focus({preventScroll:true});}
 };
 recheck.onclick=()=>verify('recheck');
 reset.onclick=()=>{resetWork();live.focus({preventScroll:true});};
 paint();
 return {close:teardown};
}
