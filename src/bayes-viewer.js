// Original geometry based on Drysdale Building visuals; see the dialog's source links.
export function bayesViewer(canvas){
const ctx=canvas.getContext('2d');let yaw=-.51,inside=true,grab=null;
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
 (inside?bayesIn:bayes)();
 const projected=boxFaces.map(f=>({...f,q:f.p.map(p=>project(p,w,h))}));
 const dep=f=>f.q.reduce((n,p)=>n+p[2],0)/4;
 projected.sort((a,b)=>(a.layer??0)-(b.layer??0)||dep(a)-dep(b));
 for(const f of projected){
   ctx.beginPath();f.q.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=f.c;ctx.fill();ctx.lineWidth=.48;ctx.strokeStyle=f.edge;ctx.stroke();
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
return {show(view){inside=view==='study';draw();}};
}
