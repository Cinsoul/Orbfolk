import test from 'node:test';
import assert from 'node:assert/strict';
import {planetFrame} from '../src/particle-surface.js';
import {pickSurface,ridgeContact,ridgeForward,planSurfaceWalk,distanceOnWalk,sampleSurfaceWalk,projectSurfacePose,residentPose,surfaceAtDistance} from '../src/surface-walk.js';
const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
const near=(a,b)=>Math.abs(a-b)<1e-7;
test('screen pick round-trips through the rotated sphere without inventing a scale change',()=>{
 const frame=planetFrame(500,1.12,.68);
 const x=frame.c+frame.r*.15,y=frame.c-frame.r*.6;
 const point=pickSurface(frame,x,y);
 const trip=frame.project(...point);
 assert.ok(near(trip[0],x)&&near(trip[1],y));
 assert.ok(trip[2]>0&&near(Math.hypot(...point),1));
 assert.equal(pickSurface(frame,6,6),null);
 assert.equal(pickSurface(frame,250,270),null);
});
test('near and far travel have opposite depth heading while the character stays spherical',()=>{
 const frame=planetFrame(500,0,.376),x=frame.c;
 const a=pickSurface(frame,x,frame.c-frame.r*.94),b=pickSurface(frame,x,frame.c-frame.r*.47);
 const ridge=ridgeContact(frame,x),heading=ridgeForward(frame,ridge,.9);
 let forward=planSurfaceWalk(a,b,heading);
 let back=planSurfaceWalk(b,a,sampleSurfaceWalk(forward,forward.duration).forward);
 for(const [route,sign] of [[forward,1],[back,-1]]){
  const mid=sampleSurfaceWalk(route,route.pivot+route.walking/2);
  const pose=projectSurfacePose(frame,mid);
  assert.ok(sign*pose.back[1]>.30);
  for(const step of [0,.16,.5,.9,1].map(p=>route.duration*p)){
   const sample=sampleSurfaceWalk(route,step);
   assert.ok(near(Math.hypot(...sample.point),1)&&near(dot(sample.point,sample.forward),0));
  }
  assert.ok(near(distanceOnWalk(route,0),0));
  assert.ok(near(distanceOnWalk(route,route.duration),route.angle));
 }
});
test('turned camera changes the projection, not the planted surface point',()=>{
 const frame=planetFrame(500,0,.376);
 const n=pickSurface(frame,242,117),g=pickSurface(frame,260,85);
 const p=planSurfaceWalk(n,g,ridgeForward(frame,n,.75));
 const a=sampleSurfaceWalk(p,p.duration);
 const b=projectSurfacePose(planetFrame(500,1.04,.24),a);
 assert.ok(a.done&&near(dot(a.point,g),1));
 assert.notEqual(b.x,projectSurfacePose(frame,a).x);
 assert.ok(near(dot(b.up,b.back),0));
 assert.ok(b.basis.every(Number.isFinite));
});

test('lowered wide sphere keeps click inversion and ridge contact aligned',()=>{
 const f=planetFrame(390,1.3,.49,false,true), x=f.c+f.r*.22, y=f.cy-f.r*.69;
 const point=pickSurface(f,x,y);
 assert.ok(point);
 const [px,py,depth]=f.project(...point);
 assert.ok(Math.abs(px-x)<1e-8&&Math.abs(py-y)<1e-8&&depth>0);
 const ridge=ridgeContact(f,x),[rx,ry]=f.project(...ridge);
 assert.ok(Math.abs(rx-x)<1e-8);
 assert.ok(Math.abs(ry-f.ridgeY(x))<.2);
});

test('private walking honors near and far ground picks without the founder band',()=>{
 for(const width of [342,630]){
  const f=planetFrame(width,1.1,.54,false,true);
  for(const [dx,dy] of [[-.52,-.66],[.22,-.20],[.81,-.3]]){
   const x=f.c+f.r*dx,y=f.cy+f.r*dy;
   const point=pickSurface(f,x,y,{guided:false});
   const [px,py,d]=f.project(...point);
   assert.ok(near(px,x)&&near(py,y)&&d>0);
  }
  assert.equal(pickSurface(f,f.c+f.r*1.01,f.cy-f.r*.2,{guided:false}),null);
  assert.equal(pickSurface(f,f.c,f.cy+1,{guided:false}),null);
 }
});
test('re-targeting keeps both the current location and the current heading',()=>{
 const f=planetFrame(390,0,.376,false,true),pick=(u,v)=>pickSurface(f,f.c+f.r*u,f.cy+f.r*v,{guided:false});
 const start=pick(-.45,-.76), goal=pick(.36,-.26),other=pick(-.27,-.9);
 const first=planSurfaceWalk(start,goal,ridgeForward(f,start,.84));
 const current=sampleSurfaceWalk(first,first.pivot+first.walking*.43);
 const next=planSurfaceWalk(current.point,other,current.forward,{minAngle:0,pace:.16});
 const switched=sampleSurfaceWalk(next,0),landed=sampleSurfaceWalk(next,next.duration);
 assert.ok(near(dot(switched.point,current.point),1));
 assert.ok(near(dot(switched.forward,current.forward),1));
 assert.ok(near(dot(landed.point,other),1)&&landed.done);
 const tiny=pick(-.28,-.9);
 assert.ok(planSurfaceWalk(landed.point,tiny,landed.forward,{minAngle:0}));
});

test('resident stance feet stay on their last contact while shoulders move and turn',()=>{
 const f=planetFrame(500,0,.376,false,true),pick=(u,v)=>pickSurface(f,f.c+f.r*u,f.cy+f.r*v,{guided:false});
 const start=pick(0,-.87), goal=pick(.3,-.28);
 const route=planSurfaceWalk(start,goal,ridgeForward(f,start,.84));
 const sample=offset=>sampleSurfaceWalk(route,route.pivot+offset);
 const foot=surfaceAtDistance(route,route.angle*.2);
 const a=sample(route.walking*.2),b=sample(route.walking*.67);
 const p=residentPose(f,a,{feet:[foot,foot]}),q=residentPose(f,b,{feet:[foot,foot]});
 assert.deepEqual(p.legs[0][2],q.legs[0][2]);
 assert.notDeepEqual(p.shoulders,q.shoulders);
 const reverse=planSurfaceWalk(goal,start,b.forward),r=sampleSurfaceWalk(reverse,reverse.pivot+reverse.walking*.5);
 assert.ok(q.forwardDepth>0&&residentPose(f,r).forwardDepth<0);
});
