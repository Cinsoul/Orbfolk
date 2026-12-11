export const STARTERS=Object.freeze({
 scout:Object.freeze({name:'White explorer',detail:'Soft hood, springy cuffs, and a crossbody bag that reads from the back.'}),
 voxel:Object.freeze({name:'Voxel resident',detail:'A stepped hairline, separate layers of clothing, and a square back pocket.'}),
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

function mount(){
 const dialog=document.querySelector('#avatar-library');
 if(!dialog)return;
 const main=dialog.querySelector('#starter-view'), tiny=dialog.querySelector('#starter-small');
 const primary=main.getContext('2d'), small=tiny.getContext('2d');
 if(!primary||!small)return;
 const steps=dialog.querySelector('#starter-angle');
 const statuses=dialog.querySelector('#starter-status');
 const name=dialog.querySelector('#starter-name'), detail=dialog.querySelector('#starter-detail');
 const cache=new Map();
 let selection='scout',opener=null,generation=0;
 function load(id){
  if(cache.has(id))return cache.get(id);
  const pending=new Promise((resolve,reject)=>{
   const img=new Image();
   img.onload=()=>{
    if(img.naturalWidth!==VIEW_W*4||img.naturalHeight!==VIEW_H*3){reject(Error('Wrong turntable dimensions'));return;}
    resolve(img);
   };
   img.onerror=()=>reject(Error('Could not load the turntable'));
   img.src=new URL('./avatar-library/'+id+'.webp',import.meta.url).href;
  });
  cache.set(id,pending);pending.catch(()=>cache.delete(id));
  return pending;
 }
 const directions=['Front','Front right','Right three-quarter','Right side','Rear right','Rear right','Back','Rear left','Rear left','Left side','Left three-quarter','Front left'];
 async function paint(){
  const seq=++generation, id=selection, {index,x,y,degrees}=viewCell(Number(steps.value));
  steps.setAttribute('aria-valuetext',directions[index]+' · '+degrees+'°');
  dialog.querySelector('#starter-angle-value').textContent=degrees+'°';
  dialog.querySelectorAll('[data-angle]').forEach(btn=>btn.setAttribute('aria-pressed',String(Number(btn.dataset.angle)===index)));
  try{
   const page=await load(id);if(seq!==generation||!dialog.open)return;
   primary.clearRect(0,0,VIEW_W,VIEW_H);
   primary.drawImage(page,x,y,VIEW_W,VIEW_H,0,0,VIEW_W,VIEW_H);
   small.clearRect(0,0,VIEW_W,VIEW_H);
   small.drawImage(page,x,y,VIEW_W,VIEW_H,0,0,VIEW_W,VIEW_H);
   main.setAttribute('aria-label',STARTERS[id].name+' · '+directions[index]);
   statuses.textContent='';
   dialog.dataset.starter=id;dialog.dataset.angle=String(degrees);
  }catch{
   if(seq!==generation||!dialog.open)return;
   primary.clearRect(0,0,VIEW_W,VIEW_H);small.clearRect(0,0,VIEW_W,VIEW_H);
   statuses.textContent='Preview unavailable. Switch to another starter or try again.';
   delete dialog.dataset.starter;
  }
 }
 function select(id){
  if(!Object.hasOwn(STARTERS,id))return;
  if(selection!==id||!dialog.dataset.starter){
   primary.clearRect(0,0,VIEW_W,VIEW_H);small.clearRect(0,0,VIEW_W,VIEW_H);
   delete dialog.dataset.starter;
   statuses.textContent='Loading model views…';
  }
  selection=id;
  name.textContent=STARTERS[id].name;detail.textContent=STARTERS[id].detail;
  dialog.querySelectorAll('[data-starter-choice]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.starterChoice===id)));
  void paint();
 }
 dialog.querySelectorAll('[data-starter-choice]').forEach(btn=>btn.addEventListener('click',()=>select(btn.dataset.starterChoice)));
 dialog.querySelectorAll('[data-angle]').forEach(btn=>btn.addEventListener('click',()=>{steps.value=btn.dataset.angle;void paint();}));
 steps.addEventListener('input',()=>void paint());
 document.querySelectorAll('[data-open-avatar-library]').forEach(btn=>btn.addEventListener('click',()=>{
  opener=btn.closest('#world-more')?.querySelector('summary')??btn;
  if(!dialog.open)dialog.showModal();
  select(selection);dialog.querySelector('h2').focus({preventScroll:true});
 }));
 dialog.addEventListener('close',()=>{generation++;opener?.focus({preventScroll:true});});
}
if(typeof document!=='undefined')mount();
