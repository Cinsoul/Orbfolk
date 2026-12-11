import WorldData from './world-data.js';
import community from './community.mjs';
import {checkCharacter} from './registry.mjs';
(() => {
 const canvas=document.getElementById('sphere'), canvasCtx=canvas.getContext('2d');
 const orbital=canvas.closest('.orbital');
 const viewport=canvas.closest('.planet');
 viewport.addEventListener('scroll',()=>{ if(viewport.scrollTop)viewport.scrollTop=0; });
 if(!canvasCtx)return;
 const by=id=>document.getElementById(id), ctx=canvasCtx;
 const faces=[
  {tag:'2022 · London',title:'Bayes Business School',copy:'I started studying Business with Finance.',rgb:[255,255,255]},
  {tag:'2024 · France',title:'ESSEC · Global BBA',copy:'I studied on the Global BBA programme during my exchange year.',rgb:[255,255,255]},
  {tag:'May 2025 · First steps in software',title:'Learning to code by building',copy:'I began making software of my own.',rgb:[255,255,255]},
  {tag:'December 2025 · A new direction',title:'I named the project Arthera.',copy:'I left university to focus on building it.',rgb:[255,255,255]}
 ];
 const seedFaces=faces.slice();
 const TAU=2*Math.PI, unit=TAU/faces.length, norm=i=>(i%faces.length+faces.length)%faces.length;
 let turn=0, tilt=.376, phase=0, displayed=-1, size=0, last=0, grab=null, frame=0, resumeAt=0;
 const clampTilt=value=>Math.max(-1.12,Math.min(1.12,value));
 const motion=matchMedia('(prefers-reduced-motion: reduce)');
 let spinning=!motion.matches;
 const N=82,L=47;
 const sin=[],cos=[];
 for(let i=0;i<=N;i++){sin[i]=Math.sin(i*TAU/N);cos[i]=Math.cos(i*TAU/N);}
 const pathBins=Array.from({length:24},()=>[]);
 let arcDots=Array.from({length:560},(_,i)=>[Math.acos(1-2*(i+.5)/560),i*2.39996322972865,((i*281)%997)/997]);
 function show(index,explicit=false){
   const f=faces[index];
   if(index!==displayed){
     displayed=index;
     by('tag').textContent=f.tag;by('headline').textContent=f.title;by('copy').textContent=f.copy;
     by('face').classList.remove('change'); void by('face').offsetWidth;
     if(!motion.matches)by('face').classList.add('change');
   }
   if(explicit)by('spoken').textContent=f.tag+'. '+f.title;
 }
 function colorValue(){
   const f=turn/unit, n=Math.floor(f), t=f-n, a=faces[norm(n)].rgb,b=faces[norm(n+1)].rgb;
   return a.map((x,i)=>Math.round(x+(b[i]-x)*t));
 }
 function draw(){
   if(!size)return;
   const c=size/2,r=size*(size<530?.407:.382);
   const angle=q=>.45*Math.sin(q*.52-.46);
   const onRidge=q=>c+r*.94*Math.sin(angle(q));
   const arc=angle(phase), walkerX=onRidge(phase);
   // Subtle, bounded tracking from the same projected walker position used below.
   const drift=motion.matches?0:Math.max(-12,Math.min(12,(walkerX-c)*.11));
   orbital.style.setProperty('--drift',drift.toFixed(2)+'px');
   const facing=Math.cos(phase*.52-.46)<0?-1:1;
   const hit=by('avatar-hit');
   hit.style.left=(100*walkerX/size).toFixed(2)+'%';

   const profile=new Float32Array(101).fill(Infinity);
   const gait=1.72, hold=.63;
   function foot(offset){
     const at=phase*gait+offset;
     const base=Math.floor(at), part=at-base;
     const contact=(base-offset+hold*.48)/gait;
     const free=Math.max(0,(part-hold)/(1-hold));
     const blend=free*free*(3-2*free);
     const a=onRidge(contact),b=onRidge(contact+1/gait);
     return {x:a+(b-a)*blend, lift:Math.sin(free*Math.PI)*size*.010};
   }
   const front=foot(0),back=foot(.5);
   const col=colorValue(), tint=col.join(',');
   ctx.clearRect(0,0,size,size);
   const fog=ctx.createRadialGradient(c,c,r*.22,c,c,r*1.37);
   fog.addColorStop(0,'rgba('+tint+',.085)');fog.addColorStop(.51,'rgba('+tint+',.075)');fog.addColorStop(.78,'rgba('+tint+',.025)');fog.addColorStop(1,'rgba('+tint+',0)');
   ctx.fillStyle=fog;ctx.fillRect(0,0,size,size);
   // The solid core is deliberately faint; depth is drawn by layered filaments.
   const core=ctx.createRadialGradient(c-r*.24,c-r*.34,r*.12,c,c,r);
   core.addColorStop(0,'rgba('+tint+',.16)');core.addColorStop(.62,'rgba('+tint+',.042)');core.addColorStop(1,'rgba('+tint+',0)');
   ctx.fillStyle=core;ctx.beginPath();ctx.arc(c,c,r,0,TAU);ctx.fill();
   const cs=Math.cos(turn),ss=Math.sin(turn), cTilt=Math.cos(tilt),sTilt=Math.sin(tilt);
   function proj(x,y,z){
     const X=x*cs+z*ss, Z=z*cs-x*ss, Y=y*cTilt-Z*sTilt, depth=Z*cTilt+y*sTilt;
     const p=1+depth*.085;
     return [c+r*p*(X*.94+Y*.20),c+r*p*(Y*.94-X*.20),depth];
   }
   for(const bin of pathBins)bin.length=0;
   for(let j=1;j<L;j++){
     const theta=Math.PI*j/L,st=Math.sin(theta),ct=Math.cos(theta);
     let p0;
     for(let i=0;i<=N;i++){
       const u=i*TAU/N;
       const wob=.13*Math.sin(3*u+theta*3.4+phase)*st+.052*Math.sin(7*u-theta*5+phase*.65)*st;
       const latitude=theta+wob, sr=Math.sin(latitude);
       const rad=1+.028*Math.sin(4*u+theta*6+phase)*st;
       const p=proj(sr*cos[i]*rad,Math.cos(latitude)*rad,sr*sin[i]*rad);
       const col=Math.round(p[0]*100/size);
       if(col>=0&&col<=100&&p[2]>-.43)profile[col]=Math.min(profile[col],p[1]);
       if(p0){
         const z=(p[2]+p0[2])/2;
         const shade=Math.max(0,Math.min(7,Math.floor((z+1.13)*3.68)));
         const vein=((j%11)<2?2:((j%5)<2?1:0));
         pathBins[shade+8*vein].push(p0[0],p0[1],p[0],p[1]);
       }
       p0=p;
     }
   }
   for(let k=0;k<24;k++){
     const bin=pathBins[k],shade=k%8,vein=k>>3;
     const rgba=col.map(v=>Math.min(255,Math.round(v+(255-v)*(vein===2?.56:.15))));
     ctx.beginPath();
     for(let i=0;i<bin.length;i+=4){ctx.moveTo(bin[i],bin[i+1]);ctx.lineTo(bin[i+2],bin[i+3]);}
     ctx.lineWidth=(vein===2?1.03:.61)*size/540;
     const a=(.026+Math.pow(shade/7,1.48)*.66)*(vein===2?1:.77);
     ctx.strokeStyle='rgba('+rgba.join(',')+','+a+')';ctx.stroke();
   }
   for(let i=0;i<arcDots.length;i++){
     const [theta,uu,w]=arcDots[i],u=uu+Math.sin(theta*4+phase)*.068;
     const rs=1+(active?.rule==='drift'?.33:.11)*w*w;
     const z=Math.sin(theta);
     const p=proj(rs*z*Math.cos(u),rs*Math.cos(theta),rs*z*Math.sin(u));
     if(p[2]<-.39)continue;
     const a=.09+Math.max(0,p[2])*.69;
     ctx.fillStyle='rgba('+col.map(v=>Math.round(v+(255-v)*.58)).join(',')+','+a+')';
     const d=(.42+w*.86)*size/540;
     const gather=active?.rule==='attract'&&i%4===0?.24:0;
     ctx.fillRect(p[0]+(walkerX-p[0])*gather,p[1]+(c-r*.93-p[1])*gather,d,d);
   }
   function ridgeY(x){
     const pos=Math.max(1,Math.min(99,x*100/size));
     const q=Math.floor(pos), f=pos-q;
     const at=i=>{
       const hits=[profile[i-1],profile[i],profile[i+1]].filter(Number.isFinite);
       return hits.length?Math.min(...hits):c-Math.sqrt(Math.max(0,r*r-(x-c)*(x-c)));
     };
     return at(q)*(1-f)+at(q+1)*f;
   }
   // A narrow rim derived from the projected geometry, not a separate orbit.
   ctx.beginPath();
   for(let i=0;i<=40;i++){
     const x=c-r*.85+(r*1.70)*i/40,y=ridgeY(x);
     if(i===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
   }
   const edge=ctx.createLinearGradient(c-r*.85,0,c+r*.85,0);
   edge.addColorStop(0,'rgba(255,255,255,0)');
   edge.addColorStop(.25,'rgba(255,255,255,.27)');
   edge.addColorStop(.53,'rgba(255,255,255,.61)');
   edge.addColorStop(.76,'rgba(255,255,255,.26)');
   edge.addColorStop(1,'rgba(255,255,255,0)');
   ctx.strokeStyle=edge;ctx.lineWidth=.72;ctx.stroke();
   if(active?.marks?.length){
     ctx.fillStyle='#fff1ce';
     for(let i=0;i<active.marks.length;i++){
       const h=.63+(i%4)*.12,u=i*2.4,st=Math.sin(h);
       const pt=proj(st*Math.cos(u),-Math.cos(h),st*Math.sin(u));
       if(pt[2]<-.05)continue;
       ctx.beginPath();ctx.arc(pt[0],pt[1],Math.max(2,size*.006),0,TAU);ctx.fill();
     }
   }
   const metric=500/size, bodyY=ridgeY(walkerX);
   hit.style.top=(200*(bodyY-size*.040)/size).toFixed(2)+'%';
   const stride=Math.sin(phase*gait*Math.PI*2);
   const bodyOffset=.75*Math.abs(stride);
   by("walker-position").setAttribute("transform",
     "translate("+(walkerX*metric).toFixed(2)+" "+(bodyY*metric-bodyOffset).toFixed(2)+") rotate("+(arc*180/Math.PI).toFixed(1)+")");
   by("walker-face").setAttribute("transform",facing<0?"scale(-1 1)":"scale(1 1)");
   for(const [id,hip,step] of [["stride-front",2,front],["stride-back",-2,back]]){
     const dx=(step.x-walkerX)*metric,dy=(ridgeY(step.x)-bodyY-step.lift)*metric+bodyOffset;
     const fx=(dx*Math.cos(arc)+dy*Math.sin(arc))*facing;
     const fy=-dx*Math.sin(arc)+dy*Math.cos(arc);
     const kx=(fx+hip)/2+2.1, ky=(fy-14)/2-.5;
     by(id).setAttribute("d",
       "M"+hip+" -14 Q"+(kx+2).toFixed(2)+" "+(ky-1.1).toFixed(2)+" "+kx.toFixed(2)+" "+ky.toFixed(2)+
       " L"+fx.toFixed(2)+" "+fy.toFixed(2)+" l2.6 -.3");
   }
   by("swing-arm").setAttribute("transform","rotate("+(-stride*15).toFixed(1)+" 4 -23)");
 }
 function resize(){
   size=canvas.clientWidth;
   if(!size)return;
   const d=Math.min(devicePixelRatio||1,1.8);
   canvas.width=Math.round(size*d);canvas.height=Math.round(size*d);
   ctx.setTransform(d,0,0,d,0,0);draw();
 }
 function tick(){
   const now=performance.now();
   const dt=last?Math.min(.1,Math.max(0,(now-last)/1000)):0;last=now;
   if(spinning&&!grab&&!document.hidden&&!profile.open&&!avatarHover&&document.activeElement!==by('avatar-hit')&&now>=resumeAt){
     const ramp=resumeAt?Math.min(1,(now-resumeAt)/480):1;
     const eased=ramp*ramp*(3-2*ramp);
     turn+=dt*unit/7.5*eased;phase+=dt*.68*eased;
   }
   show(norm(Math.floor(turn/unit)));
   if(!document.hidden)draw();
   if(spinning||grab)frame=setTimeout(tick,33);else frame=0;
 }
 function restart(){if(!frame&&(spinning||grab)){last=0;frame=setTimeout(tick,33);}}
 function pause(){spinning=false;}
 const gesture=by('gesture-line');
 let seen=false;
 try{
   seen=sessionStorage.getItem('planet-gesture-seen')==='1';
   if(!seen)sessionStorage.setItem('planet-gesture-seen','1');
 }catch{}
 function hideGesture(){
   gesture.classList.add('leaving');
   setTimeout(()=>{gesture.hidden=true;}, motion.matches?0:420);
 }
 if(!seen&&!motion.matches){gesture.hidden=false;setTimeout(hideGesture,3650);}
 function toggleMotion(){
   spinning=!spinning;
   resumeAt=0;
   by('spoken').textContent=spinning?'Planet spinning.':'Planet paused.';
   restart();
 }
 function step(direction){
   pause();
   turn=(Math.floor(turn/unit)+direction+.1)*unit;
   phase+=direction*.33;
   show(norm(Math.floor(turn/unit)),true);draw();
 }
 document.addEventListener("visibilitychange",()=>{last=0;});
 motion.addEventListener('change',()=>{if(motion.matches){pause();draw();}});
 canvas.addEventListener('keydown',e=>{
   if((e.code==='Space'||e.key==='Enter')&&!e.repeat){e.preventDefault();hideGesture();toggleMotion();return;}
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();step(e.key==='ArrowLeft'?-1:1);}
   if(e.key==='ArrowUp'||e.key==='ArrowDown'){e.preventDefault();tilt=clampTilt(tilt+(e.key==='ArrowUp'?-.13:.13));draw();}
 });
 canvas.addEventListener('pointerdown',e=>{
   if(!e.isPrimary||e.button!==0)return;
   hideGesture();
   grab={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};canvas.setPointerCapture(e.pointerId);restart();
 });
 canvas.addEventListener('pointermove',e=>{
   if(!grab||e.pointerId!==grab.id)return;
   const dx=e.clientX-grab.x,dy=e.clientY-grab.y;
   if(!grab.moved&&Math.hypot(dx,dy)<7)return;
   grab.moved=true;grab.x=e.clientX;grab.y=e.clientY;
   turn-=dx*.013;tilt=clampTilt(tilt+dy*.010);phase-=dx*.006;
 });
 function release(e){
   if(!grab||e.pointerId!==grab.id)return;
   const moved=grab.moved;grab=null;
   if(moved){resumeAt=performance.now()+1200;show(norm(Math.floor(turn/unit)),true);draw();}
   else if(e.type==="pointerup"){toggleMotion();}
   restart();
 }
 canvas.addEventListener('pointerup',release);
 canvas.addEventListener('pointercancel',release);
 canvas.addEventListener('lostpointercapture',release);
 const D=WorldData,key='particle-worlds-draft-v1';
 if(location.hostname.toLowerCase()==='cinsoul.github.io'&&location.pathname.startsWith('/particle-worlds/')){
  by('contribute-guide').href='https://github.com/Cinsoul/particle-worlds/blob/main/CONTRIBUTING.md';
 }

 const ruleCopy={orbit:'Particles circle the world.',attract:'Particles gather near the explorer.',drift:'Particles scatter into a drifting halo.'},ruleLabel={orbit:'Orbit',attract:'Gather',drift:'Drift'};
 let owned=null,active=null,mode='seed',pending=null,disk=true;
 const seedSocial=Array.from(document.querySelectorAll('.social-icons a')).map(a=>({type:a.getAttribute('aria-label'),url:a.href}));
 try{const raw=localStorage.getItem(key);if(raw)owned=D.world(JSON.parse(raw));}catch{disk=false;}
 const studio=by('studio'),fileDialog=by('file-dialog'),profile=by('profile'),markDialog=by('mark-dialog'),reviewDialog=by('review-dialog'),studioForm=by('studio-form');
 const notice=s=>by('world-status').textContent=s;
 function persist(w){owned=D.world(w);try{localStorage.setItem(key,JSON.stringify(owned));disk=true;}catch{disk=false;}}
 function optionsForWorld(w){
  const rgb=D.themes[w.theme],f=[
   {tag:mode==='community'?'Community world':mode==='visitor'?'Visiting a world':'Your private draft',title:w.name,copy:ruleCopy[w.rule],rgb},
   {tag:'Explorer',title:w.avatar.name,copy:w.avatar.bio||'Tap the explorer to see their profile.',rgb}
  ];
  if(w.marks.length)f.push(...w.marks.slice(0,2).map(m=>({tag:'Shared landmark · '+m.author,title:m.text,copy:'A landmark left by a visitor.',rgb})));
  else f.push({tag:'Room for a friend',title:'Leave the first landmark.',copy:'Share a visit file so a friend can leave a note.',rgb});
  while(f.length<4)f.push({tag:'Particle rule',title:ruleLabel[w.rule],copy:ruleCopy[w.rule],rgb});return f;
 }
 function render(m,w=null){
  mode=m;active=w;displayed=-1;turn=0;phase=0;tilt=.376;
  faces.splice(0,faces.length,...(active?optionsForWorld(active):seedFaces));
  by('world-name').textContent=active?active.name:'A world out of particles.';
  by('world-mode').textContent=m==='seed'?'THE FIRST WORLD · BY XINDI':m==='community'?'COMMUNITY WORLD · REVIEWED PROFILE':m==='own'?(disk?'LOCAL STUDIO · SAVED ON THIS DEVICE':'LOCAL STUDIO · NOT SAVED'):'VISITOR COPY · OFFLINE';
  by('studio-open').textContent=owned?(mode==='own'?'Edit my world':'Open my world'):'Create a world';
  by('seed-return').hidden=m==='seed';by('share-character').hidden=m!=='own';by('export-visit').hidden=m!=='own';by('review-open').hidden=m!=='own';by('leave-mark').hidden=m!=='visitor';by('local-obs').hidden=!active;
  const list=by('landmark-list');list.replaceChildren();
  for(const part of active?.marks??[]){
   const li=document.createElement('li'),head=document.createElement('strong'),note=document.createElement('span');
   head.textContent=part.text;note.textContent='By '+part.author;li.append(head,note);list.append(li);
  }
  if(active&&!active.marks.length){const e=document.createElement('li');e.textContent='No landmarks yet.';list.append(e);}
  by('avatar-hit').setAttribute('aria-label','Open '+(active?.avatar.name??'Xindi Wang')+'’s profile');
  const palette={sand:['#fff0ca','#f1cf9d','#a780b9'],moss:['#efebd4','#9de1ac','#497c65'],lilac:['#fff0e8','#c9bdff','#7957ad']};
  const c=palette[active?.avatar.outfit??'sand'],g=by('walker-face');
  g.querySelector('circle').setAttribute('fill',c[0]);g.querySelector(':scope > path').setAttribute('fill',c[1]);g.querySelector('rect').setAttribute('fill',c[2]);g.querySelector('#stride-front').setAttribute('stroke',c[1]);
  show(0);draw();restart();
 }
 const open=d=>{if(!d.open)d.showModal();},close=d=>{if(d.open)d.close();};
 for(const b of document.querySelectorAll('[data-close]'))b.onclick=()=>close(by(b.dataset.close));
 by('about-link').onclick=()=>{by('about').open=true;};
 by('studio-open').onclick=()=>{
  if(owned&&mode!=='own'){notice('');render('own',owned);return;}
  by('studio-title').textContent=owned?'Your world':'Create a world';
  by('world-input').value=owned?.name??'';by('theme-input').value=owned?.theme??'snow';by('rule-input').value=owned?.rule??'orbit';
  by('avatar-name').value=owned?.avatar.name??'';by('avatar-bio').value=owned?.avatar.bio??'';by('outfit-input').value=owned?.avatar.outfit??'sand';
  for(const input of studioForm.querySelectorAll('[data-social]'))input.value=owned?.avatar.links.find(x=>x.type===input.dataset.social)?.url??'';
  by('studio-error').textContent='';open(studio);
 };
 studioForm.onsubmit=e=>{e.preventDefault();try{
  const links=[];
  for(const input of studioForm.querySelectorAll('[data-social]')){
   if(!input.value.trim())continue;const url=D.social(input.dataset.social,input.value);if(!url)throw Error('Use an HTTPS profile address on '+input.dataset.social+'.');links.push({type:input.dataset.social,url});
  }
  persist({id:owned?.id??D.id(),name:by('world-input').value,theme:by('theme-input').value,rule:by('rule-input').value,marks:owned?.marks??[],
    avatar:{name:by('avatar-name').value,bio:by('avatar-bio').value,outfit:by('outfit-input').value,links}});
  close(studio);render('own',owned);notice(disk?'Draft saved on this device.':'Storage unavailable here. Export a copy before closing.');
 }catch(err){by('studio-error').textContent=err.message;}};
 function showProfile(){
  const a=active?.avatar??{name:'Xindi Wang',bio:'Founder of Arthera. I want to build a world out of particles.',links:seedSocial};
  by('profile-name').textContent=a.name;by('profile-bio').textContent=a.bio;
  const list=by('profile-social');list.replaceChildren();
  for(const item of a.links){
   const link=document.createElement('a');link.href=item.url;link.target='_blank';link.rel='noopener noreferrer';
   const icon=Array.from(document.querySelectorAll('.social-icons a')).find(x=>x.getAttribute('aria-label')===item.type)?.querySelector('img');
   if(icon){const clone=icon.cloneNode();clone.width=20;clone.height=20;link.append(clone);}
   link.append(document.createTextNode(item.type));list.append(link);
  }
  if(!a.links.length)list.textContent='No social links shared.';by('profile-about').hidden=Boolean(active);open(profile);
 }
 by('avatar-hit').onclick=showProfile;by('profile-open').onclick=showProfile;
 by('profile-about').onclick=()=>{close(profile);by('about').open=true;};
 by('seed-return').onclick=()=>{notice('');render('seed');};
 function writeFile(body,name){
  const u=URL.createObjectURL(new Blob([JSON.stringify({version:1,...body},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=u;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(u),5000);
 }
 by('export-visit').onclick=()=>{writeFile({kind:'visit',world:owned},'particle-world-visit.json');notice('Visit file downloaded. Share it yourself with someone you trust.');};
 function askFile(type){
  by('file-form').dataset.type=type;by('file-input').value='';by('file-error').textContent='';
  by('file-title').textContent=type==='visit'?'Visit a world':'Review a landmark';open(fileDialog);
 }
 by('visit-open').onclick=()=>askFile('visit');by('review-open').onclick=()=>askFile('landmark');
 by('file-form').onsubmit=async e=>{
  e.preventDefault();const picked=by('file-input').files[0],expected=e.currentTarget.dataset.type;if(!picked)return;
  try{
   if(picked.size>40000)throw Error('That file is too large for this prototype.');
   const data=D.file(JSON.parse(await picked.text()));if(!fileDialog.open||by('file-input').files[0]!==picked)return;
   if(data.kind!==expected)throw Error(expected==='visit'?'Choose a world visit file.':'Choose a contribution file.');
   if(expected==='visit'){close(fileDialog);render('visitor',data.world);notice('Visiting a copy. Your own world is unchanged.');}
   else {if(!owned)throw Error('Create a world first.');D.accept(owned,data.piece);pending=data.piece;close(fileDialog);
    by('review-copy').textContent=pending.text;by('review-author').textContent='From '+pending.author+' (name supplied by the visitor)';open(reviewDialog);}
  }catch(err){if(fileDialog.open)by('file-error').textContent=err instanceof SyntaxError?'This file is not valid JSON.':err.message;}
 };
 by('leave-mark').onclick=()=>{by('mark-form').reset();by('mark-error').textContent='';open(markDialog);};
 by('mark-form').onsubmit=e=>{
  e.preventDefault();if(mode!=='visitor')return;
  const text=D.str(by('mark-text').value,96),author=D.str(by('mark-name').value,44);
  if(!text||!author){by('mark-error').textContent='Add your name and a short landmark.';return;}
  writeFile({kind:'landmark',piece:{id:D.id(),worldId:active.id,text,author}},'particle-world-landmark.json');close(markDialog);notice('Landmark downloaded. Send the file back to the host for review.');
 };
 by('accept-mark').onclick=()=>{
  if(!pending||!owned)return;
  try{persist(D.accept(owned,pending));pending=null;close(reviewDialog);render('own',owned);notice(disk?'Landmark accepted and saved on this device.':'Landmark accepted. Export a copy to keep it.');}
  catch(err){by('review-author').textContent=err.message;}
 };
 reviewDialog.addEventListener('close',()=>{pending=null;});

 by('share-character').onclick=()=>{by('submission-id').value='';by('submission-error').textContent='';open(by('submission-dialog'));};
 by('submission-form').onsubmit=e=>{
  e.preventDefault();
  if(!owned||mode!=='own')return;
  try{
   const c=checkCharacter({version:1,id:by('submission-id').value.trim(),name:owned.avatar.name,bio:owned.avatar.bio,outfit:owned.avatar.outfit,world:{name:owned.name,palette:owned.theme,rule:owned.rule},links:owned.avatar.links});
   if(community.some(x=>x.id===c.id))throw Error('That ID is already in the directory. Choose a different ID for a new character.');
   writeFile(c,c.id+'.json');close(by('submission-dialog'));
   notice('Character downloaded. Add the file to community/characters and open a pull request.');
  }catch(err){by('submission-error').textContent=err.message;}
 };
 for(const c of community){
  const entry=document.createElement('article'), name=document.createElement('h3'), note=document.createElement('p'), visit=document.createElement('button'), label=document.createElement('p');
  entry.className='community-card';label.className='folio';label.textContent=c.world.name;
  name.textContent=c.name;note.className='soft';note.textContent=c.bio||'No bio shared.';
  visit.type='button';visit.className='secondary';visit.textContent='Visit '+c.name;
  visit.onclick=()=>{render('community',{id:'published-'+c.id,name:c.world.name,theme:c.world.palette,rule:c.world.rule,avatar:{name:c.name,bio:c.bio,outfit:c.outfit,links:c.links},marks:[]});notice('Visiting a reviewed community profile.');by('world-name').focus();};
  entry.append(label,name,note,visit);by('community-list').append(entry);
 }
 by('community-empty').hidden=community.length>0;
 if(owned)by('studio-open').textContent='Open my world';

 let avatarHover=false;
 by('avatar-hit').addEventListener('pointerenter',()=>{avatarHover=true;});
 by('avatar-hit').addEventListener('pointerleave',()=>{avatarHover=false;});
 by('avatar-hit').hidden=false;
 canvas.hidden=false;by('planet').classList.add('ready');
 show(0);resize();new ResizeObserver(resize).observe(canvas);restart();
})();
