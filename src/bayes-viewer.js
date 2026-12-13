import {projectLandmark} from './landmark-state.js';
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

}
function project(p,w,h){
 const [x,y,z]=p,c=Math.cos(yaw),s=Math.sin(yaw), dep=z*c-x*s;
 const k=Math.min((w-46)/11.6,h/8.7);
 return [w/2+(x*c+z*s)*k,h*.635+(.46*dep-y*.93)*k,dep+y*.46/.93];
}
// Depth in the exterior view is per pixel, not averaged across a wall.
// This keeps thin inset glass and brick courses from popping through a roof
// or vanishing when a long wall and a small trim piece overlap in projection.
const exteriorLayer=document.createElement('canvas'), exteriorCtx=exteriorLayer.getContext('2d');
let exteriorImage=null, exteriorDepth=null;
function drawExterior(width,height,pix){
 const W=canvas.width,H=canvas.height;
 if(!exteriorImage||exteriorImage.width!==W||exteriorImage.height!==H){
  exteriorLayer.width=W;exteriorLayer.height=H;
  exteriorImage=exteriorCtx.createImageData(W,H);exteriorDepth=new Float32Array(W*H);
 }
 const bytes=exteriorImage.data;bytes.fill(0);exteriorDepth.fill(-Infinity);
 for(const {poly,colour} of projectLandmark(id,p=>project(p,width,height))){
  const colourValue=Number.parseInt(colour.slice(1),16);
  const points=poly.map(([x,y,z])=>[x*pix,y*pix,z]);
  for(const t of [1,2]){
   const [a,b,c]=[points[0],points[t],points[t+1]];
   const dx=b[0]-a[0],dy=b[1]-a[1],ex=c[0]-a[0],ey=c[1]-a[1],area=dx*ey-dy*ex;
   if(Math.abs(area)<.00001)continue;
   const minX=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])-.5)),maxX=Math.min(W-1,Math.floor(Math.max(a[0],b[0],c[0])-.5));
   const minY=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])-.5)),maxY=Math.min(H-1,Math.floor(Math.max(a[1],b[1],c[1])-.5));
   for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
    const qx=x+.5-a[0],qy=y+.5-a[1],u=(qx*ey-qy*ex)/area,v=(dx*qy-dy*qx)/area;
    if(u<-.00001||v<-.00001||u+v>1.00001)continue;
    const z=a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]),k=y*W+x;
    if(z<=exteriorDepth[k])continue;
    exteriorDepth[k]=z;
    const i=k*4;bytes[i]=colourValue>>16;bytes[i+1]=(colourValue>>8)&255;bytes[i+2]=colourValue&255;bytes[i+3]=255;
   }
  }
 }
 exteriorCtx.putImageData(exteriorImage,0,0);ctx.drawImage(exteriorLayer,0,0,width,height);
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
 const embedded=!inside||id==='essec'||id==='particle-lab';
 if(!embedded)(id==='arthera'?workshop:bayesIn)();
 const projected=boxFaces.map(f=>({...f,q:f.p.map(p=>project(p,w,h))}));
 const dep=f=>f.q.reduce((n,p)=>n+p[2],0)/4;
 projected.sort((a,b)=>(a.layer??0)-(b.layer??0)||dep(a)-dep(b));
 for(const f of projected){
   ctx.beginPath();f.q.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();ctx.fillStyle=f.c;ctx.fill();ctx.lineWidth=.48;ctx.strokeStyle=f.edge;ctx.stroke();
 }
 if(embedded&&exteriorCtx)drawExterior(w,h,pix);
 if(id==='particle-lab'&&inside){
   for(let i=0;i<380;i++){
     const y=1-2*(i+.5)/380,a=i*2.39996323,r=.76*Math.sqrt(1-y*y);
     const [px,py,pz]=project([r*Math.cos(a),1.13+.76*y,r*Math.sin(a)],w,h);
     ctx.fillStyle=pz>1?'#f3f7ef':'#9db3ad';ctx.globalAlpha=pz>1?.84:.35;
     ctx.fillRect(px,py,1.25,1.25);
   }
   ctx.globalAlpha=1;
 }
 // The scale figure belongs in the room. In exterior mode the foreground
 // overlay would falsely put it on the roof when viewed from behind.
 if(!inside||id==='essec')return;
 // One human-scale silhouette makes the building mass legible.
 const [x,y]=project([id==='particle-lab'?1.23:1.92,0,id==='particle-lab'?2.32:3.05],w,h),ss=Math.min(w/570,h/400);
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
