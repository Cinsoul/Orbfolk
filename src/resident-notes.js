import {FIRST_WORLD, directoryWorldId, publicWorldLink} from './world-directory.js';
import {LANDMARKS} from './landmark-route.js';

export const NOTE_LIMIT=280;
export const PACKET_LIMIT=4096;
const noteKind='orbfolk.visitor-note';
const publicId=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const refused=/[\x00-\x09\x0b-\x1f\x7f\u200b-\u200f\u202a-\u202e\u2060\u2066-\u2069\ufeff]/u;
const fields=['kind','version','from','to','place','note'];
const known=(reviewed,id)=>[FIRST_WORLD,...reviewed].find(w=>directoryWorldId(w)===id)??null;

export function visitorStops(world){
 if(!world)return [];
 return [
  {id:'doorstep',title:'World entrance'},
  ...(world===FIRST_WORLD?Object.entries(LANDMARKS).map(([id,p])=>({id,title:p.title})):[])
 ];
}
export function makeVisitorNote({from='',to,place,note},reviewed){
 if(typeof from!=='string'||typeof to!=='string'||typeof place!=='string'||typeof note!=='string')throw Error('This note is missing required information.');
 if(!publicId.test(to)||to.length>32||(from&&(!publicId.test(from)||from.length>32)))throw Error('Use a public world ID.');
 const target=known(reviewed,to);
 if(!target)throw Error('This is not a published world.');
 if(from&&(!known(reviewed,from)||from===to))throw Error('Use a different published world ID, or leave the visitor ID blank.');
 if(!visitorStops(target).some(x=>x.id===place))throw Error('Choose a public landmark in the destination world.');
 const message=note.replace(/\r\n?/g,'\n').trim();
 if(!message||message.length>NOTE_LIMIT||refused.test(message))throw Error('Write a plain-text note of 1–280 characters.');
 return {kind:noteKind,version:1,from,to,place,note:message};
}
export function readVisitorNote(raw,world,reviewed,href){
 if(typeof raw!=='string'||raw.length>PACKET_LIMIT)throw Error('This is not a valid note packet.');
 let value;
 try{value=JSON.parse(raw);}catch{throw Error('Paste the complete visitor note packet.');}
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==fields.length||
 fields.some(k=>!Object.hasOwn(value,k))||value.kind!==noteKind||value.version!==1)throw Error('This is not an Orbfolk visitor note.');
 const packet=makeVisitorNote(value,reviewed);
 if(!world||packet.to!==directoryWorldId(world))throw Error('This note was addressed to a different world.');
 const sender=packet.from?known(reviewed,packet.from):null;
 return {
  note:packet.note,place:visitorStops(world).find(x=>x.id===packet.place).title,
  sender:sender?.name??'Guest',senderId:packet.from,senderWorld:sender?.world.name??'',
  returnUrl:sender?publicWorldLink(href,sender,reviewed):null
 };
}

export function mountResidentNotes({reviewed,getWorld,getPlace,href}){
 const by=id=>document.getElementById(id);
 const dlg=by('resident-notes'),compose=by('visitor-compose'),receive=by('visitor-receive');
 const generated=by('visitor-note-packet'),summary=by('visitor-note-preview');
 let world=null,opening=0,opener=null;
 const status=text=>{by('visitor-note-status').textContent=text;};
 function resetCompose(){
  generated.value='';by('visitor-note-copy').disabled=true;by('visitor-packet-box').hidden=true;by('visitor-note-manual').open=false;
 }
 function resetReceive(){
  summary.hidden=true;by('visitor-note-backlink').removeAttribute('href');by('visitor-receive-input').hidden=false;
 }
 function show(tab){
  compose.hidden=tab!=='write';receive.hidden=tab!=='read';
  dlg.querySelectorAll('[data-note-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.noteMode===tab)));
  status('');
 }
 dlg.querySelectorAll('[data-note-mode]').forEach(b=>b.addEventListener('click',()=>show(b.dataset.noteMode)));
 document.querySelectorAll('[data-open-visitor-notes]').forEach(b=>b.addEventListener('click',()=>{
  const selected=getWorld();
  if(!selected||dlg.open)return;
  opening++;opener=b.closest('#world-more')?.querySelector('summary')??b;world=selected;
  compose.reset();receive.reset();resetCompose();resetReceive();
  const stops=visitorStops(world),select=by('visitor-note-place');
  select.replaceChildren(...stops.map(item=>new Option(item.title,item.id)));
  const initial=b.dataset.openVisitorNotes==='landmark'?getPlace():'doorstep';
  if(stops.some(x=>x.id===initial))select.value=initial;
  by('visitor-notes-world').textContent=world.world.name+' · @'+directoryWorldId(world);
  show('write');dlg.showModal();by('resident-notes-title').focus({preventScroll:true});
 }));
 compose.addEventListener('input',()=>{resetCompose();status('');});
 compose.addEventListener('submit',e=>{
  e.preventDefault();if(!world)return;
  try{
   const packet=makeVisitorNote({from:by('visitor-note-from').value.trim().replace(/^@/,'').toLowerCase(),
    to:directoryWorldId(world),place:by('visitor-note-place').value,note:by('visitor-note-text').value},reviewed);
   generated.value=JSON.stringify(packet,null,2);
   by('visitor-packet-box').hidden=false;by('visitor-note-copy').disabled=false;
   status('Note prepared. Nothing was sent or saved.');by('visitor-note-copy').focus({preventScroll:true});
  }catch(err){status(err.message);}
 });
 by('visitor-note-copy').addEventListener('click',async()=>{
  if(!generated.value)return;
  const serial=opening,content=generated.value;
  const valid=()=>dlg.open&&opening===serial&&generated.value===content;
  try{
   await navigator.clipboard.writeText(content);if(valid())status('Copied. Share it only with the person you want to receive it.');
  }catch{if(valid()){by('visitor-note-manual').open=true;generated.focus();generated.select();status('Copy the selected note by hand. Nothing was sent.');}}
 });
 by('visitor-note-again').addEventListener('click',()=>{receive.reset();resetReceive();status('');by('visitor-note-import').focus();});
 receive.addEventListener('input',()=>{resetReceive();status('');});
 receive.addEventListener('submit',e=>{
  e.preventDefault();resetReceive();
  try{
   const value=readVisitorNote(by('visitor-note-import').value,world,reviewed,href());
   by('visitor-note-origin').textContent=value.sender+(value.senderId?' · @'+value.senderId:'');
   by('visitor-note-context').textContent=value.place+(value.senderWorld?' · From '+value.senderWorld:'');
   by('visitor-note-body').textContent=value.note;
   const link=by('visitor-note-backlink');
   link.hidden=!value.returnUrl;if(value.returnUrl)link.href=value.returnUrl;
   summary.hidden=false;by('visitor-receive-input').hidden=true;status('Temporary preview. Nothing was saved or published.');
   by('visitor-note-origin').focus({preventScroll:true});
  }catch(err){status(err.message);}
 });
 dlg.addEventListener('close',()=>{
  opening++;world=null;compose.reset();receive.reset();resetCompose();resetReceive();status('');
  by('visitor-note-origin').textContent='';by('visitor-note-context').textContent='';by('visitor-note-body').textContent='';
  opener?.focus({preventScroll:true});opener=null;
 });
}
