const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const times=(a,s)=>a.map(x=>x*s);
const plus=(a,b)=>a.map((x,i)=>x+b[i]);
const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const normal=a=>times(a,1/(Math.hypot(...a)||1));
const plane=(a,n)=>plus(a,times(n,-dot(a,n)));
const smooth=t=>t*t*(3-2*t);
const axes=[[1,0,0],[0,1,0],[0,0,1]];
const cameraLinear=(g,v)=>{
 const p=g.project(...v);return [(p[0]-g.c)/g.r,(p[1]-g.cy)/g.r,p[2]];
};
const toWorld=(g,v)=>axes.map(axis=>dot(cameraLinear(g,axis),v));

// Invert the view ray onto the front hemisphere. The reachable band stays above
// the equator so the avatar remains readable instead of being viewed overhead.
export function pickSurface(g,x,y){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!g.r)return null;
 const u=(x-g.c)/g.r,v=(y-g.cy)/g.r;
 if(v>0||u*u+v*v>=1)return null;
 const high=Math.min(v,-.58), r2=u*u+high*high;
 if(r2>=1)return null;
 return normal(toWorld(g,[u,high,Math.sqrt(1-r2)]));
}

export function ridgeContact(g,x){
 const u=clamp((x-g.c)/g.r,-.99,.99),d=.025;
 const v=-Math.sqrt(Math.max(0,1-u*u-d*d));
 return normal(toWorld(g,[u,v,d]));
}
export function ridgeForward(g,n,yaw){
 return normal(plane(toWorld(g,[Math.sin(yaw),0,Math.cos(yaw)]),n));
}

export function planSurfaceWalk(start,goal,heading){
 const n=normal(start),end=normal(goal),angle=Math.acos(clamp(dot(n,end),-1,1));
 if(angle<.025||angle>Math.PI-.002)return null;
 const f=normal(plane(end,n));
 const h0=normal(plane(heading,n));
 const h=Math.hypot(...h0)<.1?f:h0;
 const delta=Math.atan2(dot(cross(h,f),n),dot(h,f));
 const pivot=Math.abs(delta)<.08?0:.18+.14*Math.abs(delta)/Math.PI;
 const walking=Math.max(.32,angle/.24);
 return {n,f,h,delta,pivot,angle,goal:end,walking,duration:pivot+walking};
}
export function distanceOnWalk(plan,time){
 const q=clamp((time-plan.pivot)/plan.walking,0,1),edge=.17;
 // Ease into and out of a constant-speed middle section.
 const d=q<edge?q*q/(2*edge):q>1-edge?1-edge-(1-q)*(1-q)/(2*edge):q-edge/2;
 return plan.angle*d/(1-edge);
}
export function sampleSurfaceWalk(plan,time){
 if(time<plan.pivot){
  const a=plan.delta*smooth(clamp(time/plan.pivot,0,1));
  return {point:plan.n,forward:plus(times(plan.h,Math.cos(a)),times(cross(plan.n,plan.h),Math.sin(a))),distance:0,moving:false,done:false};
 }
 const distance=distanceOnWalk(plan,time),c=Math.cos(distance),s=Math.sin(distance);
 return {
  point:normal(plus(times(plan.n,c),times(plan.f,s))),
  forward:normal(plus(times(plan.n,-s),times(plan.f,c))),
  distance,moving:time<plan.duration,done:time>=plan.duration
 };
}

export function projectSurfacePose(g,sample){
 const [x,y,depth]=g.project(...sample.point);
 // Shader coordinates are right, depth-away, and up (screen Y is reversed).
 const camera=v=>{const [a,b,c]=cameraLinear(g,v);return [a,-c,-b];};
 const up=normal(camera(sample.point)),back=normal(times(camera(sample.forward),-1));
 const right=normal(cross(back,up));
 return {x,y,depth,up,back,basis:[...right,...back,...up]};
}
