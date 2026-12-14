import {test} from 'node:test';
import assert from 'node:assert/strict';
import {dragOrbit,planetFrame,wrapOrbitAngle,surfaceDot,makeSurface} from '../src/particle-surface.js';
import {DEFAULT_PLANET_ZOOM as home,PLANET_ZOOM_MIN as min,PLANET_ZOOM_MAX as max,zoomedPlanetFrame,setPlanetZoom} from '../src/planet-zoom.js';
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
