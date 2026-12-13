import {surfaceAtDistance} from './surface-walk.js';

const add=(a,b)=>a.map((x,i)=>x+b[i]), mul=(a,s)=>a.map(x=>x*s);
const sub=(a,b)=>add(a,mul(b,-1));
const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const unit=a=>mul(a,1/(Math.hypot(...a)||1));
const clamp=x=>Math.min(1,Math.max(0,x));
const smooth=x=>{const t=clamp(x);return t*t*(3-2*t);};
const mix=(a,b,t)=>a+(b-a)*t;
export const WORKER_UNIT=.0044;
const STANCE=.62, TAU=2*Math.PI, SOLE_X=3.35;
const rightFor=({point,forward})=>unit(cross(point,forward));
const boot=(pose,side)=>unit(add(pose.point,mul(rightFor(pose),side*SOLE_X*WORKER_UNIT)));

export function workerGait(pose,plan,time,{still=false,working=false,frame=false,floorRadius=()=>1,rootRadius=1}={}){
 const {point:n,forward:f}=pose,r=rightFor(pose);
 const local=v=>[dot(v,r),dot(v,n)-1,dot(v,f)].map(x=>x/WORKER_UNIT);
 const walking=!still&&plan&&pose.moving;
 const pivoting=!still&&plan&&time<plan.pivot;
 const cycles=walking?Math.max(1,Math.round(plan.angle/(frame?.050:.059))):0;
 const phase=walking?pose.distance/plan.angle*cycles:0;
 const envelope=walking?smooth(phase/.38)*smooth((cycles-phase)/.44):0;
 const turn=pivoting?clamp(time/plan.pivot):0;
 const pivotSide=plan?.delta<0?-1:1;
 function foot(side){
  let sole=boot(pose,side),lift=0;
  if(pivoting){
    const start=boot({point:plan.n,forward:plan.h},side);
    const finish=boot({point:plan.n,forward:plan.f},side);
    const shift=side===pivotSide?smooth((turn-.51)/.49):smooth(turn/.62);
    sole=unit(add(mul(start,1-shift),mul(finish,shift)));
    lift=Math.sin(Math.PI*shift)*(side===pivotSide?1.25:2.15);
  }else if(walking){
    const stride=plan.angle/cycles, offset=side===1?.5:0;
    const cycle=Math.floor(phase+offset),part=phase+offset-cycle;
    const anchor=(i)=>boot(surfaceAtDistance(plan,clamp((i-offset+.31)*stride/plan.angle)*plan.angle),side);
    const swing=smooth((part-STANCE)/(1-STANCE));
    sole=unit(add(mul(anchor(cycle),1-swing),mul(anchor(cycle+1),swing)));
    sole=unit(add(mul(boot(pose,side),1-envelope),mul(sole,envelope)));
    lift=Math.sin(Math.PI*swing)*(frame?2.55:2.15)*envelope;
  }
  const radius=floorRadius(sole);
  const p=local(mul(sole,radius));
  return {sole,lift,x:p[0],y:p[1]+lift-(rootRadius-1)/WORKER_UNIT,z:p[2]};
 }
 const rhythm=Math.sin(phase*TAU)*envelope;
 const bob=(.22-.55*Math.cos(phase*2*TAU))*envelope;
 const atWork=working&&!still?.42+.28*Math.sin(time*4.2):0;
 return {feet:[foot(-1),foot(1)],rhythm,bob,atWork};
}

const shades=(hex,k)=>'#'+hex.match(/.{2}/g).map(v=>Math.round(parseInt(v,16)*k).toString(16).padStart(2,'0')).join('');
const indices=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];
const light=[.62,1,.72,.87,.56,1];
const vertices=[[-1,-1,-1],[1,-1,-1],[1,1,-1],[-1,1,-1],[-1,-1,1],[1,-1,1],[1,1,1],[-1,1,1]];
const palette={
 rivet:['c98560','e1c4a2','44372e','d0ab83','b7c6cb'],
 frame:['e5e2d8','5f7eac','253b58','d0b295','9eb6d1'],
 moss:['a4b98b','757e52','343d2a','d0b295','bcc8ae'],
};

export function workerMesh(project,gait,style='rivet'){
 const frame=style==='frame', [cap,coat,bib,skin,tool]=palette[style]??palette.rivet;
 const out=[];
 function block(center,dim,color,axes=[[1,0,0],[0,1,0],[0,0,1]]){
  const points=vertices.map(v=>project(v.reduce((p,k,i)=>add(p,mul(axes[i],k*dim[i]/2)),center)));
  for(const [i,face] of indices.entries()){
   const p=face.map(j=>points[j]),a=sub(p[1],p[0]),b=sub(p[2],p[0]);
   if(a[0]*b[1]-a[1]*b[0]>=-1e-6)continue;
   out.push({depth:p.reduce((s,v)=>s+v[2],0)/4,fill:shades(color,light[i]),points:p.map(([x,y])=>x.toFixed(2)+','+y.toFixed(2)).join(' ')});
  }
 }
 function link(a,b,w,d,color){
  const y=unit(sub(b,a)),x=unit(cross(y,[0,0,1])),z=unit(cross(x,y));
  block(mul(add(a,b),.5),[w,Math.hypot(...sub(b,a))+.45,d],color,[x,y,z]);
 }
 const {feet,rhythm,bob,atWork}=gait;
 const rise=frame?0:.6;
 block([0,13+bob,0],[11,8.5,7],coat);
 block([0,12.8+bob,-.1],[12,2.15,7.7],bib);
 block([0,15.3+bob,3.72],[5.5,4.6,1],bib);
 block([0,19.8+bob,0],[10.2,7.4,8.1],skin);
 block([0,24+bob+rise,0],frame?[11.6,3.1,9.8]:[12.2,3.9,10.2],cap);
 block([0,22.72+bob,3.7],[frame?11:13,1.2,6.2],cap);
 if(frame){
  block([-5.8,22+bob,0],[1.15,4.3,3],bib);
  block([5.8,22+bob,0],[1.15,4.3,3],bib);
  block([0,24.7+bob,-.5],[7.1,1.9,4.9],bib);
 }else block([0,26+bob,-.6],[6,1.8,6],cap);
 for(const side of [-1,1])block([side*2.15,20.05+bob,4.08],[1.12,1.39,.41],'292326');
 for(const [i,side] of [-1,1].entries()){
  const {x,y,z}=feet[i];
  const hip=[side*3.35,9.5+bob,0],ankle=[x,y+1.28,z];
  const knee=[mix(hip[0],x,.48),mix(hip[1],ankle[1],.48),mix(0,z,.48)+.82];
  link(hip,knee,4,4,bib);link(knee,ankle,3.6,3.5,bib);
  block([x,y+.78,z+.68],[4.3,1.56,5],'302f2d');
  const swing=-side*rhythm*(frame?1.7:2.4);
  const hand=[side*7.25,9.25+bob+(side>0?atWork*3.8:0),.55+swing+(side>0?atWork*4.25:0)];
  const shoulder=[side*6,16.25+bob,0],elbow=[side*7,12.8+bob,swing*.43+.24];
  link(shoulder,elbow,3.15,3.75,coat);link(elbow,hand,2.75,2.9,coat);
  block(hand,[2.7,2.1,2.8],skin);
  if(side>0){
   const [a,b,c]=hand;
   if(frame){
    block([a+.7,b+.1,c+1.05],[3.25,3.2,4.7],bib);
    block([a+.7,b+.15,c+3.45],[1.8,1.65,.62],tool);
   }else{
    block([a+.48,b+.7,c+1.0],[1.25,4.6,1.2],tool);
    block([a+.48,b+2.6,c+1.0],[3,1.45,1.86],tool);
   }
  }
 }
 return out.sort((a,b)=>a.depth-b.depth);
}

export function workerProjection(globe,pose,radius=1){
 const r=rightFor(pose),{point:n,forward:f}=pose,root=mul(n,radius);
 const [x,y]=globe.project(...root),scale=globe.r*WORKER_UNIT;
 return {scale,project:([a,b,c])=>{
  const v=add(root,mul(add(add(mul(r,a),mul(n,b)),mul(f,c)),WORKER_UNIT));
  const [px,py,depth]=globe.project(...v);
  return [24+(px-x)/scale,36+(py-y)/scale,depth];
 }};
}
