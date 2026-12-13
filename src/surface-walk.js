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

// Invert the view ray onto the visible hemisphere. Particle can retain its
// original guided band; private explorers use the actual selected point.
export function pickSurface(g,x,y,{guided=true}={}){
 if(!Number.isFinite(x)||!Number.isFinite(y)||!g.r)return null;
 const u=(x-g.c)/g.r,v=(y-g.cy)/g.r;
 if((v>0&&!(g.lowerGlobe>.6))||u*u+v*v>=1)return null;
 const high=guided?Math.min(v,-.58):v, r2=u*u+high*high;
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

export function planSurfaceWalk(start,goal,heading,{minAngle=.025,pace=.24}={}){
 const n=normal(start),end=normal(goal),angle=Math.acos(clamp(dot(n,end),-1,1));
 if(angle<=Math.max(1e-7,minAngle)||angle>Math.PI-.002)return null;
 const f=normal(plane(end,n));
 const h0=normal(plane(heading,n));
 const h=Math.hypot(...h0)<.1?f:h0;
 const delta=Math.atan2(dot(cross(h,f),n),dot(h,f));
 const pivot=Math.abs(delta)<.08?0:.18+.14*Math.abs(delta)/Math.PI;
 const walking=Math.max(.32,angle/pace);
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
 const distance=distanceOnWalk(plan,time);
 return {...surfaceAtDistance(plan,distance),distance,moving:time<plan.duration,done:time>=plan.duration};
}

export function surfaceAtDistance(plan,distance){
 const c=Math.cos(distance),s=Math.sin(distance);
 return {
  point:normal(plus(times(plan.n,c),times(plan.f,s))),
  forward:normal(plus(times(plan.n,-s),times(plan.f,c)))
 };
}

export function projectSurfacePose(g,sample,radius=1){
 const [x,y,depth]=g.project(...times(sample.point,radius));
 // Shader coordinates are right, depth-away, and up (screen Y is reversed).
 const camera=v=>{const [a,b,c]=cameraLinear(g,v);return [a,-c,-b];};
 const up=normal(camera(sample.point)),back=normal(times(camera(sample.forward),-1));
 const right=normal(cross(back,up));
 return {x,y,depth,up,back,basis:[...right,...back,...up]};
}

// Build a small articulated pose in world coordinates. Feet in stance use a
// fixed point along the path, while the hips and shoulders follow its tangent.
export function residentPose(g,sample,{feet=[],arm=0,bob=0}={}){
 const size=g.c*2, unit=size/g.r/500;
 const {point:n,forward:f}=sample, right=normal(cross(n,f));
 const world=(x,y,z)=>plus(plus(plus(n,times(right,x*unit)),times(n,y*unit)),times(f,z*unit));
 const project=v=>g.project(...v).map((x,i)=>i===2?x:x*500/size);
 const joint=(x,y,z)=>project(world(x,y,z));
 const pair=(fn)=>[-1,1].map(fn);
 const hips=pair(sign=>joint(sign*2.45,13+bob,0));
 const shoulders=pair(sign=>joint(sign*4.3,23.3+bob,0));
 const arms=pair((sign,i)=>[shoulders[i],joint(sign*5.65,18.7+bob,sign*arm*.58),joint(sign*5.8,14.75+bob,sign*arm+1.3)]);
 const legs=pair((sign,i)=>{
  const foot=feet[i]??sample;
  const outward=normal(plus(foot.point,times(normal(cross(foot.point,foot.forward)),sign*2.45*unit)));
  const sole=times(outward,1+(foot.lift??0)*unit);
  const tip=times(normal(plus(outward,times(foot.forward,2.35*unit))),1+(foot.lift??0)*unit);
  return [hips[i],joint(sign*2.5,7.6+bob*.5,2+(foot.lift??0)*.54),project(sole),project(tip)];
 });
 const head=joint(0,31.15+bob,.35), tow=joint(0,34.7+bob,.35), nose=joint(0,30.5+bob,4.4);
 const u=project(n), forwardDepth=g.project(...f)[2];
 // Projection's depth component is linear; no screen mirroring on turns.
 return {ground:u,hips,shoulders,arms,legs,head,tow,nose,forwardDepth,
  torso:[joint(-4.1,24.4+bob,0),joint(4.1,24.4+bob,0),joint(3.03,13.3+bob,0),joint(-3.03,13.3+bob,0)],
  bag:[joint(0,20.3+bob,-3.35),joint(0,14.8+bob,-3.6)]};
}
