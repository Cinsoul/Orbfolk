// Original geometry based on Drysdale Building visuals; see the dialog's source links.
export function bayesViewer(canvas){
const ctx=canvas.getContext('2d');let yaw=-.51,inside=true,grab=null,id="bayes";
const H=Math.PI, boxFaces=[];
function shade(hex,f){
 const rgb=hex.slice(1).match(/.{2}/g).map(s=>Math.min(255,Math.round(parseInt(s,16)*f)));
 return 'rgb('+rgb.join(',')+')';
}
function box(x,y,z,w,h,d,c,edge='#302721'){
 const P=(a,b,d)=>[x+a*w,y+b*h,z+d*d0],d0=d;
 const A=P(0,0,0),B=P(1,0,0),C=P(1,0,1),D=P(0,0,1),E=P(0,1,0),F=P(1,1,0),G=P(1,1,1),I=P(0,1,1);
 const sides=[
  [[E,F,G,I],1.16,true],[[D,C,G,I],.97,Math.cos(yaw)>=0],[[A,B,F,E],.72,Math.cos(yaw)<0],
  [[B,C,G,F],.72,Math.sin(yaw)<0],[[A,D,I,E],.64,Math.sin(yaw)>=0]
 ];
 for(const [p,l,v] of sides){if(v)boxFaces.push({p,c:shade(c,l),edge});}
}
function floor(){
 box(-5.35,-.33,-3.35,10.7,.33,6.7,'#42382b');box(-5.48,-.36,-3.48,10.96,.06,6.96,'#6a5741');
}
function bayesIn(){
 box(-4.25,0,-2.25,8.5,2.85,.19,'#794c3b');
 box(-4.25,0,-2.1,.20,2.2,3.65,'#68604c');
 box(-4.0,2.2,-2.07,7.95,.20,1.28,'#c0a683');
 for(let i=0;i<7;i++)box(-3.8+i*1.1,2.51,-2.08,.80,.20,.12,'#a59478');
 for(let i=0;i<5;i++)box(-3.7+i*1.4,1.02,-1.91,1.05,.82,.07,['#b48242','#948067','#9d5640','#877459','#b9a074'][i]);
 for(let r=0;r<2;r++)for(let i=0;i<4;i++){
  const x=-3.05+1.66*i,z=.65-1.4*r;
  box(x-.15,.72,z-.38,1.15,.10,.62,'#c1ad88');
  box(x,.06,z-.30,.09,.65,.12,'#5d5144'); box(x+.7,.06,z-.30,.09,.65,.12,'#5d5144');
  box(x+.15,.83,z-.25,.52,.40,.07,'#434848');box(x+.19,.88,z-.17,.44,.28,.02,'#78959b');
  box(x+.26,.39,z+.44,.38,.12,.38,'#d5c3a4');box(x+.26,.48,z+.72,.38,.33,.065,'#c2b39b');
 }
 box(-4.6,0,-.25,.2,1.9,2.30,'#8f8f85');box(-4.60,.86,-.18,.225,.08,2.2,'#edd0a1');
}
function bayes(){
 box(-4.4,0,-2.35,8.8,3.05,4.15,'#624437');
 const detailStart=boxFaces.length;
 box(-4.44,2.92,-2.36,8.88,.24,4.20,'#9d8b75');
 for(let a=0;a<8;a++){
  for(let i=0;i<11;i++)box(-4.35+(i+(a%2)*.35)*.77,1.97+a*.11,1.812,.59,.065,.014,a%3===0?'#a37357':'#865743','#785440');
 }
 box(-4.47,1.62,-2.44,8.94,.30,4.35,'#b2a28b');
 box(-4.49,.22,1.79,8.98,.23,.18,'#413a31');
 for(let i=0;i<7;i++){
  let x=-4.14+i*1.20;
  box(x,.48,1.808,1.13,1.08,.03,'#53615c','#392e26');
  box(x+.04,.54,1.85,1.04,.085,.02,'#d7ac76');
  box(x+.11,.59,1.848,.60,.22,.017,i%2?'#927a56':'#b2a682');
  box(x,.48,1.874,.067,1.12,.035,'#2d2924');
 }
 box(-4.35,1.47,1.86,8.7,.10,.04,'#3c3931');
 for(let i=0;i<3;i++)box(2.75+i*.38,.31,2.32,.32,.09,.54,'#49433d');
 for(const face of boxFaces.slice(detailStart))if(Math.min(...face.p.map(q=>q[2]))>1.78&&Math.cos(yaw)>0)face.layer=1;
}
function essec(){
 box(-4.65,0,-2.45,9.3,3.09,4.16,'#c4beb0');
 box(-4.66,2.78,-2.47,9.34,.34,4.21,'#d0c6b6');
 box(-4.68,1.46,-2.49,9.36,.32,4.30,'#ded6c8');
 const detailStart=boxFaces.length;
 box(-4.72,.08,1.71,9.44,1.35,.02,'#3a403d');
 for(let i=0;i<7;i++){
  let x=-4.44+i*1.28;
  box(x,1.81,1.724,1.20,.91,.05,'#404b54');
  box(x+.05,1.85,1.78,1.10,.40,.015,i%2?'#7c8c8f':'#576d76');
  box(x+.05,.22,1.735,1.12,1.15,.036,'#4a5351');
  box(x+.10,.29,1.775,1.02,.24,.02,'#857f63');
  box(x,1.77,1.79,.065,1,.02,'#252928');box(x,.10,1.783,.065,1.23,.038,'#272a28');
 }
 for(const x of [-2.44,2.28])box(x,0,1.91,.24,1.47,.26,'#b9ae98');
 box(-4.70,1.40,1.74,9.4,.16,.60,'#e2d6c0');
 box(-1.47,.04,2.00,2.94,.07,.69,'#635949');
 for(const x of [-1.27,0,1.27])box(x,.06,1.77,.049,1.23,.05,'#d0bba0');
 for(let i=0;i<8;i++)box(-4.18+i*1.17,3.08,1.23,.04,.18,.04,'#a69f87');
 box(-4.23,3.22,1.22,8.56,.036,.046,'#bcb39e');
 for(const face of boxFaces.slice(detailStart))if(Math.min(...face.p.map(q=>q[2]))>1.70&&Math.max(...face.p.map(q=>q[0]))-Math.min(...face.p.map(q=>q[0]))<8&&Math.cos(yaw)>0)face.layer=1;
}
function workshop(){
 box(-4.45,0,-2.3,8.9,3.05,.22,'#49392e');box(-4.45,0,-2.08,.25,3.0,3.36,'#514133');
 box(-4.13,.09,-2.0,8.24,.13,3.80,'#6b5140');
 box(-3.61,1.08,-1.2,5.82,.12,1.12,'#b48b60');
 for(const x of [-3.42,1.91]){box(x,.18,-1.05,.15,.89,.15,'#45382e');box(x,.18,-.26,.15,.89,.15,'#45382e');}
 box(-2.55,1.21,-1.03,1.35,.68,.13,'#272929');
 box(-2.50,1.27,-.887,1.25,.55,.021,'#515f54');
 for(let i=0;i<5;i++)box(-2.4,1.32+i*.09,-.862, .48+(i%3)*.12,.021,.008,'#b6b98a');
 box(-2.38,1.216,-.65,1.04,.04,.39,'#37352d');
 box(.84,1.20,-.70,.09,.78,.09,'#5a4a39');box(.59,1.87,-.82,.56,.12,.43,'#d2a566');
 box(-.76,1.22,-.43,.62,.056,.25,'#d1b38a');
 box(-.95,.49,.74,1.02,.13,.70,'#4d5550');box(-.95,.62,1.35,1.02,.75,.11,'#526159');
 for(const x of [-.89,-.08]) box(x,.14,.86,.085,.34,.08,'#4a4035');
 for(let i=0;i<5;i++)box(2.95,1.18,-1.9+i*.38,.69,.12,.29,'#887052');
 box(2.73,.14,-2.0,1.16,1.02,1.94,'#7d6046');box(2.73,1.15,-2,1.16,.10,1.94,'#a9835b');
 if(!inside){
   box(3.65,0,-2.08,.25,2.96,3.36,'#514133');box(-4.45,2.95,-2.4,8.35,.22,2.45,'#75634f');
 }
}
function particleLab(){
 box(-4.45,.02,-2.15,8.90,.16,4.12,'#738486');
 box(-4.45,.17,-2.15,8.90,1.85,.19,'#5d6d72');
 box(-4.45,.17,-1.96,.20,1.85,3.3,'#627176');
 box(4.25,.17,-1.96,.20,1.85,3.3,'#627176');
 if(!inside){
  box(-4.54,2.02,-2.25,9.08,.24,3.68,'#afbfbd');
  box(-1.20,2.24,-1.31,2.40,.44,1.15,'#94a6a6');
  for(const x of [-4.1,-2.3,-.84,.68,2.17,4.03])box(x,.2,1.37,.11,1.83,.11,'#aebfba');
 }else{
  box(-.87,.18,-.75,1.74,.62,1.46,'#768b8a');
  box(-.99,.80,-.87,1.98,.11,1.70,'#a5b3ab');
  for(const x of [-3.18,2.39]){
   box(x,.17,-1.47,.78,.90,.49,'#3a4547');box(x,1.07,-1.50,.78,.09,.52,'#c5d1cb');
  }
 }
}
function project(p,w,h){
 const [x,y,z]=p,c=Math.cos(yaw),s=Math.sin(yaw), dep=z*c-x*s;
 const k=Math.min((w-46)/11.6,h/8.7);
 return [w/2+(x*c+z*s)*k,h*.635+(.46*dep-y*.93)*k,dep+y*.58];
}
function draw(){
 if(!ctx)return;
 const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;
 const pix=Math.min(devicePixelRatio||1,2);
 canvas.width=Math.round(w*pix);canvas.height=Math.round(h*pix);ctx.scale(pix,pix);
 ctx.clearRect(0,0,w,h);
 const disk=ctx.createRadialGradient(w*.51,h*.69,1,w*.51,h*.69,w*.44);disk.addColorStop(0,'#b18b4d24');disk.addColorStop(1,'#0c0a0800');ctx.fillStyle=disk;ctx.fillRect(0,0,w,h);
 ctx.save();ctx.translate(w/2,h*.77);
 for(let i=0;i<7;i++){ctx.beginPath();ctx.ellipse(0,0,w*(.19+i*.037),h*(.060+i*.014),0,0,2*H);ctx.strokeStyle='rgba(219,181,124,'+(.15-i*.014)+')';ctx.setLineDash(i%2?[2,5]:[]);ctx.stroke();}
 ctx.restore();ctx.setLineDash([]);
 boxFaces.length=0;floor();
 if(id==='essec')essec();else if(id==='arthera')workshop();else if(id==='particle-lab')particleLab();else (inside?bayesIn:bayes)();
 const projected=boxFaces.map(f=>({...f,q:f.p.map(p=>project(p,w,h))}));
 const dep=f=>f.q.reduce((n,p)=>n+p[2],0)/4;
 projected.sort((a,b)=>(a.layer??0)-(b.layer??0)||dep(a)-dep(b));
 for(const f of projected){
   ctx.beginPath();f.q.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=f.c;ctx.fill();ctx.lineWidth=.48;ctx.strokeStyle=f.edge;ctx.stroke();
 }
 if(id==='particle-lab'&&inside){
   for(let i=0;i<380;i++){
     const y=1-2*(i+.5)/380,a=i*2.39996323,r=.76*Math.sqrt(1-y*y);
     const [px,py,pz]=project([r*Math.cos(a),1.88+.76*y,r*Math.sin(a)],w,h);
     ctx.fillStyle=pz>1?'#f3f7ef':'#9db3ad';ctx.globalAlpha=pz>1?.84:.35;
     ctx.fillRect(px,py,1.25,1.25);
   }
   ctx.globalAlpha=1;
 }
 // One human-scale silhouette makes the building mass legible.
 const [x,y]=project([1.92,0,3.05],w,h),ss=Math.min(w/570,h/400);
 ctx.save();ctx.translate(x,y);ctx.scale(ss,ss);ctx.fillStyle='#ebd4a9';ctx.beginPath();ctx.arc(0,-21,3.4,0,2*H);ctx.fill();
 ctx.strokeStyle='#ecce99';ctx.lineWidth=3;ctx.lineCap='round';ctx.beginPath();ctx.moveTo(0,-15);ctx.lineTo(-.4,-8);ctx.lineTo(-3,0);ctx.moveTo(-.4,-8);ctx.lineTo(3.5,0);ctx.stroke();ctx.restore();
}
let lastWidth=0,lastHeight=0;
const observer=new ResizeObserver(()=>{
 const width=canvas.clientWidth,height=canvas.clientHeight;
 if(width===lastWidth&&height===lastHeight)return;
 lastWidth=width;lastHeight=height;draw();
});
observer.observe(canvas);
canvas.addEventListener('pointerdown', e=>{
 if(e.button!==0||!e.isPrimary)return;
 grab={id:e.pointerId,x:e.clientX};canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
 if(grab?.id!==e.pointerId)return;
 yaw+=(e.clientX-grab.x)*.009;grab.x=e.clientX;draw();
});
for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{grab=null;});
canvas.addEventListener('keydown',e=>{
 if(!['ArrowLeft','ArrowRight'].includes(e.key))return;
 e.preventDefault();yaw+=e.key==='ArrowLeft'?-.15:.15;draw();
});
return {show(view,next){if(next!==id){yaw=-.51;id=next;}inside=view==='study';draw();}};
}
