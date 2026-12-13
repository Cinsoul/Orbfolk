import {readReleaseSource,releaseEvidenceText,RELEASE_EVIDENCE_MAX_AGE_MS,ReleaseSourceProblem} from './release-task-source.js';
import {ARIA_RELEASE_EXAMPLE,RELEASE_TASK_KEY,RELEASE_TOOLS,approveReleaseTask,approvedReleaseHandoff,
 attachReleaseResult,makeReleaseTask,readReleaseTask,releaseTaskBrief,returnReleaseTask} from './release-task.js';

export function mountReleaseTask(dialog,{open,close}){
 const find=name=>dialog.querySelector('[data-release-'+name+']');
 const brief=find('brief'),resultForm=find('result'),status=find('status'),resultField=resultForm.elements.namedItem('result');
 const fallback=find('select');
 for(const [value,label] of Object.entries(RELEASE_TOOLS)){
   const option=document.createElement('option');option.value=value;option.textContent=label;brief.elements.namedItem('tool').append(option);
 }
 let task=null,initialRead=false,editing=true;
 let evidence=null,request=null,checkError='',expiry=null;
 const liveEvidence=()=>task?releaseEvidenceText(task.source,evidence):'';
 function evidenceView(){
   const current=liveEvidence();
   const badge=find('ci-badge'),line=find('ci-status'),revision=find('ci-revision');
   const labels={passing:'Reported checks passed',pending:'Pending',attention:'Needs attention',no_checks:'No checks reported'};
   badge.textContent=request?'Checking':checkError?'Not verified':current?labels[evidence.state]:evidence?'Snapshot expired':'Not checked';
   if(request)line.textContent='Reading this PR and its reported checks.';
   else if(checkError)line.textContent=checkError;
   else if(current)line.textContent=evidence.count+' reported checks · '+evidence.sha.slice(0,7)+' · '+new Date(evidence.checkedAt).toLocaleTimeString()+'. Snapshot, not a release or deploy check.';
   else line.textContent=evidence?'This snapshot has expired. Check GitHub again to use it.':'';
   find('ci-check').disabled=Boolean(request);
   revision.hidden=!current;
   if(current)revision.href=evidence.source+'/commits/'+evidence.sha;
   else revision.removeAttribute('href');
 }
 function cancelCheck(clear=false){
   request?.abort();request=null;
   if(clear){evidence=null;checkError='';clearTimeout(expiry);expiry=null;}
 }
 find('ci-check').onclick=async()=>{
   if(!task||editing||request)return;
   const source=task.source,controller=new AbortController();
   cancelCheck(true);
   request=controller;evidenceView();
   const limit=setTimeout(()=>controller.abort(),15000);
   try{
     const receipt=await readReleaseSource(source,{signal:controller.signal});
     if(request!==controller||!dialog.open||editing||task?.source!==source)return;
     evidence=receipt;expiry=setTimeout(evidenceView,RELEASE_EVIDENCE_MAX_AGE_MS+50);
   }catch(error){
     if(request!==controller||!dialog.open||editing||task?.source!==source)return;
     checkError=controller.signal.aborted?'GitHub took too long. Check again.':
        error instanceof ReleaseSourceProblem?error.message:'GitHub status is unavailable. Check again.';
   }finally{
     clearTimeout(limit);
     if(request===controller){request=null;evidenceView();}
   }
 };
 dialog.addEventListener('close',()=>{cancelCheck(false);clearTimeout(expiry);expiry=null;});
 function fillBrief(values={}){
   for(const key of ['title','source','goal','tool'])brief.elements.namedItem(key).value=values[key]??(key==='tool'?'any':'');
 }
 function show(message=''){
   brief.hidden=!editing;find('working').hidden=editing||!task;find('cancel').hidden=!task;
   find('select-area').hidden=true;fallback.value='';
   if(task){
     find('title').textContent=task.title;find('goal').textContent=task.goal;find('source').href=task.source;
     find('stage').textContent={brief:'TASK READY · COPY TO YOUR TOOL',review:'RESULT READY · REVIEW IT',approved:'APPROVED FOR MANUAL HANDOFF'}[task.state];
     resultForm.hidden=task.state==='approved';resultField.value=task.result??'';
     find('review').hidden=!task.result;
     const result=find('result-link');
     if(task.result)result.href=task.result;else result.removeAttribute('href');
     find('review-note').textContent=task.state==='approved'?'Approved here. Not sent or published.':'Open the result, check it against the task, then decide.';
     find('review-decisions').hidden=task.state!=='review';find('copy-approved').hidden=task.state!=='approved';
     find('copy').hidden=task.state==='approved';
   }
   status.textContent=message;evidenceView();
 }
 function save(next,label){
   if(task?.source!==next.source)cancelCheck(true);
   task=next;editing=false;
   try{localStorage.setItem(RELEASE_TASK_KEY,JSON.stringify(next));show(label+' Saved on this device.');}
   catch{show(label+' Storage is unavailable. Changes are kept only until you leave this page.');}
 }
 async function copy(text,message){
   try{
     await navigator.clipboard.writeText(text);
     if(dialog.open)status.textContent=message;
   }catch{
     if(!dialog.open)return;
     fallback.value=text;find('select-area').hidden=false;fallback.focus();fallback.select();
     status.textContent='Copy the selected text. Nothing was sent.';
   }
 }
 for(const entry of document.querySelectorAll('[data-open-release-task]'))entry.addEventListener('click',()=>{
   let message='';
   if(!initialRead){
     initialRead=true;
     try{
       const raw=localStorage.getItem(RELEASE_TASK_KEY);task=readReleaseTask(raw);
       if(raw&&!task)message='Could not read the previous task. Nothing was overwritten.';
     }catch{message='Device storage is unavailable.';}
   }
   editing=!task;fillBrief(task??{});show(message);open(dialog);findHeading();
   if(liveEvidence())expiry=setTimeout(evidenceView,Math.max(0,evidence.checkedAt+RELEASE_EVIDENCE_MAX_AGE_MS-Date.now())+50);
 });
 function findHeading(){dialog.querySelector('h2')?.focus({preventScroll:true});}
 find('close').onclick=()=>close(dialog);
 find('example').onclick=()=>{fillBrief(ARIA_RELEASE_EXAMPLE);status.textContent='Example loaded. Check it and save when ready.';};
 find('edit').onclick=()=>{cancelCheck(false);editing=true;fillBrief(task);show('Saving changes clears the previous result and approval.');brief.elements.namedItem('title').focus();};
 find('cancel').onclick=()=>{editing=false;show();find('edit').focus();};
 brief.onsubmit=event=>{
   event.preventDefault();
   try{save(makeReleaseTask(Object.fromEntries(new FormData(brief))),'Task ready.');find('copy').focus();}
   catch(error){status.textContent=error.message;}
 };
 const withEvidence=text=>{
   const detail=liveEvidence();return detail?text.trimEnd()+'\n\n'+detail:text;
 };
 find('copy').onclick=()=>{if(task)copy(withEvidence(releaseTaskBrief(task)),'Task copied. Paste it into the tool or send it to your teammate yourself.');};
 resultForm.onsubmit=event=>{
   event.preventDefault();
   try{save(attachReleaseResult(task,resultField.value),'Result ready for review.');find('result-link').focus();}
   catch(error){status.textContent=error.message;}
 };
 find('approve').onclick=()=>{
   try{save(approveReleaseTask(task),'Approved for manual handoff.');find('copy-approved').focus();}
   catch(error){status.textContent=error.message;}
 };
 find('return').onclick=()=>{
   try{save(returnReleaseTask(task),'Result cleared for revision. No message was sent.');resultField.focus();}
   catch(error){status.textContent=error.message;}
 };
 find('copy-approved').onclick=()=>{if(task?.state==='approved')copy(withEvidence(approvedReleaseHandoff(task)),'Approved handoff copied. Nothing was sent or published.');};
}
