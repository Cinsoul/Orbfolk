import {customSite,worldPoint} from './planet-construction.js';
import {planSurfaceWalk,sampleSurfaceWalk} from './surface-walk.js';

const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const scale=(a,k)=>a.map(x=>x*k);
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const unit=p=>scale(p,1/Math.hypot(...p));
const angle=(a,b)=>Math.acos(Math.min(1,Math.max(-1,dot(a,b))));
const tangent=(a,b)=>unit(add(b,scale(a,-dot(a,b))));
const offset=(a,d,r)=>unit(add(scale(a,Math.cos(r)),scale(d,Math.sin(r))));
const EPS=1e-7;
const RING_STEPS=16;

// A world-space footprint with enough clearance for the resident's shoulders.
export function buildingFootprints(marks){
 return (marks??[]).filter(m=>m.building&&!m.archived).map(({id,building})=>{
  const site=customSite(building),center=worldPoint(site);
  const a=site.longitude,b=site.latitude;
  const front=[Math.cos(b)*Math.cos(a),Math.sin(b),Math.cos(b)*Math.sin(a)];
  const side=[-Math.sin(a),0,Math.cos(a)];
  const facing=add(scale(front,Math.cos(site.heading)),scale(side,Math.sin(site.heading)));
  const radius=building.style==='tower'?.151:.174;
  return {id,center,radius,door:offset(center,facing,radius+.036),front,side};
 });
}
export function insideFootprint(point,obstacles){
 return obstacles.some(b=>dot(point,b.center)>Math.cos(b.radius)+EPS);
}
// Check the nearest point of the entire minor great-circle segment, not just
// the endpoints or a coarse sample. The capped route never jumps across a lot.
export function clearGroundSegment(a,b,obstacles){
 const length=angle(a,b);
 if(length>Math.PI-.002)return false;
 const axis=length>EPS?tangent(a,b):null;
 return obstacles.every(({center,radius})=>{
  const u=dot(a,center),v=axis?dot(axis,center):0;
  const where=Math.atan2(v,u);
  const at=where>0&&where<length?Math.hypot(u,v):Math.max(u,dot(b,center));
  return at<=Math.cos(radius)+EPS;
 });
}
export function routeAroundBuildings(start,goal,obstacles){
 if(insideFootprint(goal,obstacles))return null;
 if(clearGroundSegment(start,goal,obstacles))return [goal];
 // If a building was just placed around the character, allow only a
 // monotone first step out of that footprint rather than teleporting.
 const enclosing=obstacles.filter(b=>insideFootprint(start,[b]));
 const nodes=[start,goal];
 for(const b of obstacles){
  for(let i=0;i<RING_STEPS;i++){
   const t=2*Math.PI*i/RING_STEPS;
   const vector=add(scale(b.front,Math.cos(t)),scale(b.side,Math.sin(t)));
   const p=offset(b.center,vector,b.radius+.022);
   if(!insideFootprint(p,obstacles))nodes.push(p);
  }
 }
 const distances=nodes.map(()=>Infinity),prev=nodes.map(()=>-1), closed=new Set();
 distances[0]=0;
 while(closed.size<nodes.length){
  let u=-1;
  for(let i=0;i<nodes.length;i++)if(!closed.has(i)&&distances[i]<(distances[u]??Infinity))u=i;
  if(u<0)return null;
  if(u===1)break;
  closed.add(u);
  for(let v=1;v<nodes.length;v++){
   if(closed.has(v))continue;
   const weight=angle(nodes[u],nodes[v]),next=distances[u]+weight;
   if(next>=distances[v]||weight<=EPS)continue;
   const escape=u===0&&enclosing.length;
   if(escape){
    const forward=tangent(nodes[u],nodes[v]);
    if(enclosing.some(({center})=>dot(forward,center)>EPS))continue;
   }
   if(!clearGroundSegment(nodes[u],nodes[v],escape?obstacles.filter(b=>!enclosing.includes(b)):obstacles))continue;
   distances[v]=next;prev[v]=u;
  }
 }
 if(prev[1]<0)return null;
 const path=[];
 for(let u=1;u>0;u=prev[u])path.unshift(nodes[u]);
 return path;
}

export function makeResidentJourney(start,goal,obstacles){
 const waypoints=routeAroundBuildings(start.point,goal,obstacles);
 if(!waypoints)return null;
 const legs=[];
 let state=start,duration=0;
 for(const point of waypoints){
  const plan=planSurfaceWalk(state.point,point,state.forward,{minAngle:0,pace:.16});
  if(!plan)continue;
  legs.push({plan,start:duration});
  duration+=plan.duration;
  state=sampleSurfaceWalk(plan,plan.duration);
 }
 return {legs,duration,goal:state.point};
}
export function residentLeg(journey,elapsed){
 const leg=journey.legs.find(l=>elapsed<l.start+l.plan.duration)??journey.legs.at(-1);
 return leg?{plan:leg.plan,elapsed:elapsed-leg.start}:null;
}
