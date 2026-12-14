import {paintStudioExplorer} from './studio-explorer.js';
export const STARTERS=Object.freeze({
 scout:Object.freeze({name:'White explorer',detail:'Soft hood and a rounded pack you can see from the back.'}),
 voxel:Object.freeze({name:'Voxel resident',detail:'Stepped hair and a shorter backpack, with a squarer face.'}),
 relay:Object.freeze({name:'Geometric robot',detail:'A horizontal visor, wide boots, side hinges, and an inset rear service panel.'})
});
export const TURN_FRAMES=12;
export const VIEW_W=216;
export const VIEW_H=240;
export function viewCell(value){
 const n=Number.isFinite(value)?Math.round(value):0;
 const index=((n%TURN_FRAMES)+TURN_FRAMES)%TURN_FRAMES;
 return {index,x:index%4*VIEW_W,y:Math.floor(index/4)*VIEW_H,degrees:index*30};
}

export function avatarEntry(mode,narrow,hasLocalWorld){
 return mode==='own'&&narrow&&hasLocalWorld?'wardrobe':'profile';
}
export function mountAvatarLibrary({read,preview,commit,end}){
 const dialog=document.querySelector('#avatar-library');
 if(!dialog)return;
 const main=dialog.querySelector('#starter-view'),tiny=dialog.querySelector('#starter-small');
 const primary=main.getContext('2d'),small=tiny.getContext('2d');
 if(!primary||!small)return;
 const steps=dialog.querySelector('#starter-angle'),name=dialog.querySelector('#starter-name');
 const detail=dialog.querySelector('#starter-detail'),apply=dialog.querySelector('#starter-apply');
 const intro=dialog.querySelector('#starter-intro');
 const directions=['Front','Front right','Right three-quarter','Right side','Rear right','Rear right','Back','Rear left','Rear left','Left side','Left three-quarter','Front left'];
 let selection='scout',opener=null,editable=false,look={};
 function paint(){
  const {index,degrees}=viewCell(Number(steps.value));
  steps.setAttribute('aria-valuetext',directions[index]+' · '+degrees+'°');
  dialog.querySelector('#starter-angle-value').textContent=degrees+'°';
  for(const [ctx,scale] of [[primary,2.25],[small,.85]]){
   ctx.clearRect(0,0,VIEW_W,VIEW_H);ctx.save();
   ctx.translate(VIEW_W/2,scale>1?208:169);ctx.scale(scale,scale);
   paintStudioExplorer(ctx,0,0,{...look,silhouette:selection},degrees*Math.PI/180);
   ctx.restore();
  }
  main.setAttribute('aria-label',STARTERS[selection].name+' · '+directions[index]);
  dialog.dataset.starter=selection;dialog.dataset.angle=String(degrees);
 }
 function select(id,{live=true}={}){
  if(!Object.hasOwn(STARTERS,id))return;
  selection=id;name.textContent=STARTERS[id].name;detail.textContent=STARTERS[id].detail;
  dialog.querySelectorAll('[data-starter-choice]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.starterChoice===id)));
  paint();if(editable&&live)preview(id);
 }
 dialog.querySelectorAll('[data-starter-choice]').forEach(btn=>btn.addEventListener('click',()=>select(btn.dataset.starterChoice)));
 steps.addEventListener('input',paint);
 apply.onclick=()=>{if(editable&&commit(selection))dialog.close('applied');};
 function show(btn,{sheet=false}={}){
  if(dialog.open)return;
  opener=btn.closest('#world-more')?.querySelector('summary')??btn;
  const options=read(btn);editable=options.editable;look=options.look;
  apply.hidden=!editable;
  const mobile=sheet&&editable;
  dialog.toggleAttribute('data-wardrobe-sheet',mobile);
  dialog.querySelector('h2').textContent=mobile?'Change your look':'Find a silhouette';
  intro.textContent=mobile?'Try a shape. Save when it feels right.':editable?'Try a 3D shape on your planet. Save to keep it on this device.':'Turn the three starter models. This preview does not change your explorer.';
  steps.value='0';dialog.showModal();
  select(look.silhouette??'scout',{live:false});dialog.querySelector('h2').focus({preventScroll:true});
 }
 document.querySelectorAll('[data-open-avatar-library]').forEach(btn=>btn.addEventListener('click',()=>show(btn)));
 dialog.addEventListener('close',()=>{
  const saved=editable&&dialog.returnValue==='applied';
  dialog.returnValue='';editable=false;end(saved);
  if(!saved)opener?.focus({preventScroll:true});
 });
 return show;
}
