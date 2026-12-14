import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dragOrbit,planetFrame,wrapOrbitAngle,surfaceDot,makeSurface} from '../src/particle-surface.js';
import {DEFAULT_PLANET_ZOOM as home,planetHomeZoom,PLANET_ZOOM_MIN as min,PLANET_ZOOM_MAX as max,zoomedPlanetFrame,setPlanetZoom} from '../src/planet-zoom.js';
import {STARTER_BUILDINGS,projectedSite} from '../src/planet-construction.js';
import {pickSurface} from '../src/surface-walk.js';
import {sphericalLandmarkGeometry} from '../src/landmark-state.js';

test('drag can circle both axes and passes the old vertical hard stop',()=>{
 const origin={turn:.33,tilt:.376,moved:true},tau=2*Math.PI;
 const middle=dragOrbit(origin,0,Math.PI/.010,{fullOrbit:true});
 assert.ok(Math.abs(Math.abs(wrapOrbitAngle(middle.tilt-origin.tilt))-Math.PI)<1e-9);
 const lap=dragOrbit(origin,-tau/.013,tau/.010,{fullOrbit:true});
 for(const key of ['turn','tilt'])assert.ok(Math.abs(lap[key]-origin[key])<1e-9);
 assert.equal(dragOrbit(origin,0,270).tilt,1.12);
 const p=[.17,-.95,.2];
 assert.ok(planetFrame(600,.33,origin.tilt,false,true,0,true).project(...p)[1]<300);
 assert.ok(planetFrame(600,.33,middle.tilt,false,true,0,true).project(...p)[1]>335);
});
test('zoom down then up, including pinch panning toward the top, never clips the rim',()=>{
 for(const width of [330,555,1040])for(const lens of [0,1]){
  const h=width/2,b=planetFrame(width,2.08,-2.15,false,true,lens,true);
  const p={x:width*.35,y:4};
  let view=home;
  for(const scale of [min,max,.64,1.9,1,min,max]){
   view=setPlanetZoom(view,b,width,h,scale,p,{...p,y:-38},{fullOrbit:true});
   const f=zoomedPlanetFrame(b,view,width,{orbitHeight:h});
   assert.ok(f.cy-f.r>=6,'upper rim');
   assert.ok(f.cy-f.r<h*.65,'visible arc');
   if(scale===min)assert.ok(f.cy+f.r<=h,'full overview');
  }
 }
});
test('turned-around visible landmark geometry clears the top, and lower surface is still pickable',()=>{
 const w=600,h=300;
 for(const yaw of [0,1.3,2.7,4.5])for(const pitch of [-2.5,-1.5,-.5,.5,1.5,2.5]){
  const b=planetFrame(w,yaw,pitch,false,true,0,true);
  const view=setPlanetZoom(home,b,w,h,max,{x:w/2,y:12},{x:w/2,y:-40},{fullOrbit:true});
  const frame=zoomedPlanetFrame(b,view,w,{orbitHeight:h});
  for(const [id,site] of Object.entries(STARTER_BUILDINGS)){
   if(!projectedSite(site,frame.project,w,yaw,{fullOrbit:true}))continue;
   const mesh=sphericalLandmarkGeometry(frame,site,id);
   if(mesh?.surfaces.length)assert.ok(mesh.bounds.top>=1,`${id} ${yaw} ${pitch} top ${mesh.bounds.top}`);
  }
  const far=zoomedPlanetFrame(b,setPlanetZoom(home,b,w,h,min,{x:w/2,y:h/2},undefined,{fullOrbit:true}),w,{orbitHeight:h});
  const p=pickSurface(far,far.c,far.cy+far.r*.34,{guided:false});
  assert.ok(p&&far.project(...p)[2]>0);
  assert.ok(makeSurface(170).some((p,i)=>{const d=surfaceDot(p,far,'orbit',far.c,i);return d&&d.y>far.cy&&d.bucket>0;}));
 }
});

test('portrait chapter plaque tracks its anchor below the old half-height cutoff',async()=>{
 const {founderPlaquePosition}=await import('../src/landmark-route.js');
 const anchor={x:110,y:222};
 const old=founderPlaquePosition(anchor,370,52,[]);
 const tall=founderPlaquePosition(anchor,370,52,[],277);
 assert.ok(old.top+20<anchor.y);
 assert.ok(tall.top>=anchor.y);
 assert.ok(tall.top+20<277);
});

test('desktop wide framing preserves both sides during zoom and keeps the whole default globe',()=>{
 for(const width of [936,1160,1416,1720])for(const lens of [0,1]){
  const height=width/2, options={orbitHeight:height,wide:true};
  const base=planetFrame(width,2.3,-1.24,false,true,lens,true);
  const overview=zoomedPlanetFrame(base,home,width,options);
  assert.ok(overview.cy-overview.r>0&&overview.cy+overview.r<height);
  let view=home;
  for(const scale of [min,max,1.2,.83,max,1]){
   view=setPlanetZoom(view,base,width,height,scale,{x:8,y:4},{x:width-8,y:-18},{fullOrbit:true,wide:true});
   const frame=zoomedPlanetFrame(base,view,width,options);
   assert.ok(frame.c-frame.r>=15&&frame.c+frame.r<=width-15,'side gutters');
   assert.ok(frame.cy-frame.r>6,'top gutter');
   if(scale<=1)assert.ok(frame.cy+frame.r<=height);
   const [x]=frame.project(Math.cos(2.3+.11*lens),0,Math.sin(2.3+.11*lens));
   assert.ok(Math.abs(x-frame.c-frame.r)<1e-7,'uniform sphere projection');
   if(scale===max)assert.ok(2*frame.r>=width*.87&&frame.cy+frame.r>height);
  }
 }
});

test('desktop chapter label keeps a short leader when near placements are blocked',async()=>{
 const {founderPlaquePosition}=await import('../src/landmark-route.js');
 const anchor={x:235,y:120},blockers=[{left:166,top:91,right:286,bottom:162}];
 const pos=founderPlaquePosition(anchor,520,76,blockers,240,30);
 assert.ok(pos);
 assert.ok(Math.hypot(pos.joinX-anchor.x,pos.joinY-anchor.y)<=56);
 assert.ok(pos.top+30<=88||pos.top>=165||pos.left>=289||pos.left+76<=163);
});

test('desktop Particle opens close while mobile keeps its original framing',()=>{
 const width=1416,height=680,opts={orbitHeight:height,wide:true};
 const base=planetFrame(width,0,.376,false,true,0,true);
 const close=planetHomeZoom(true);
 assert.equal(planetHomeZoom(false),home);
 assert.ok(close.scale>1&&close.scale<max);
 const near=zoomedPlanetFrame(base,close,width,opts);
 const overview=zoomedPlanetFrame(base,home,width,opts);
 assert.ok(near.r>overview.r*1.8);
 assert.ok(near.cy-near.r>0&&near.c-near.r>15&&near.c+near.r<width-15);
 assert.ok(near.cy+near.r>height&&overview.cy+overview.r<height);
});
