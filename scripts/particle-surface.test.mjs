import test from 'node:test';
import assert from 'node:assert/strict';
import {makeSurface,planetFrame,surfaceDot} from '../src/particle-surface.js';
import {projectedSite,STARTER_BUILDINGS} from '../src/planet-construction.js';

test('rotating samples stay on the same sphere as the planted walker and foundations',()=>{
 for(const intro of [false,true])for(const size of [320,1100]){
  const g=planetFrame(size,1.2,-.5,intro);
  for(const point of makeSurface(128)){
   const [x,y,z]=g.project(...point);
   assert.ok(Math.abs(((x-g.c)/g.r)**2+((y-g.c)/g.r)**2+z*z-1)<1e-12);
   if(y<g.c)assert.ok(y>=g.ridgeY(x)-1e-10);
  }
  for(const offset of [-.43,0,.43]){
   const x=g.c+offset*g.r,y=g.ridgeY(x);
   assert.ok(Math.abs(Math.hypot(x-g.c,y-g.c)-g.r)<1e-10);
  }
 }
});

test('rim is brighter than the belly and back or lower points are not painted',()=>{
 const g=planetFrame(500,0,0,true);
 assert.equal(surfaceDot([0,-.2,-.9,0],g),null);
 assert.equal(surfaceDot([0,.2,.9,0],g),null);
 assert.ok(surfaceDot([0,-1,0,0],g).bucket>surfaceDot([0,-.1,.995,0],g).bucket);
 assert.equal(surfaceDot([0,0,1,0],g).bucket,0);
});

test('founder destinations still become visible as the surface turns',()=>{
 for(const site of Object.values(STARTER_BUILDINGS)){
  assert.ok(Array.from({length:48},(_,i)=>i*Math.PI/24).some(turn=>{
   const g=planetFrame(640,turn,.376);
   return projectedSite(site,g.project,640,turn);
  }));
 }
});

test('wide personal sphere is 15% larger without moving the crown into character headroom',()=>{
 for(const size of [320,382,1040]){
  const regular=planetFrame(size,.2,.376),wide=planetFrame(size,.2,.376,false,true);
  assert.ok(Math.abs(wide.r/regular.r-1.15)<1e-10);
  assert.ok(Math.abs(wide.ridgeY(wide.c)-regular.ridgeY(regular.c))<1e-9);
  assert.ok(wide.cy>regular.cy);
  assert.ok(Math.abs(planetFrame(size,0,.376,true,true).r-planetFrame(size,0,.376,true).r)<1e-10);
  for(const p of makeSurface(1200)){const d=surfaceDot(p,wide);if(d)assert.ok(d.y<=wide.cy);}
 }
});

test('view-only drag has independent azimuth and bounded tilt with no roll',async()=>{
 const {dragOrbit}=await import('../src/particle-surface.js');
 const view={turn:1,tilt:.4};
 assert.equal(dragOrbit(view,3,3),null);
 assert.deepEqual(dragOrbit(view,100,0),{turn:1-1.3,tilt:.4});
 assert.deepEqual(dragOrbit(view,0,900),{turn:1,tilt:1.12});
 assert.deepEqual(dragOrbit(view,0,-900),{turn:1,tilt:-1.12});
 assert.deepEqual(dragOrbit({...view,moved:true},0,0),view);
 assert.equal(dragOrbit(view,NaN,0),null);
});


test('the corridor lens is local, gesture-only, and keeps a single spherical camera',async()=>{
 const {corridorLensStrength,advanceCorridorLens}=await import('../src/particle-surface.js');
 const longitude=STARTER_BUILDINGS.essec.longitude,t=longitude-Math.PI/2+.40;
 assert.equal(corridorLensStrength(t,longitude,false),0);
 assert.equal(corridorLensStrength(t,longitude,true),1);
 assert.ok(corridorLensStrength(t+Math.PI*2,longitude,true)>.999);
 assert.equal(corridorLensStrength(t+.8,longitude,true),0);
 assert.equal(advanceCorridorLens(0,1,.03,true),1);
 assert.ok(advanceCorridorLens(0,1,.03)<advanceCorridorLens(0,1,.09));
 const a=planetFrame(390,t,.376,false,true,0),b=planetFrame(390,t,.376,false,true,1);
 assert.ok(b.r/a.r>1.19&&b.r/a.r<1.21);
 assert.ok(Math.abs(a.cy-a.r-(b.cy-b.r))<1e-10);
 for(const v of makeSurface(90)){
  const [x,y,z]=b.project(...v);
  assert.ok(Math.abs(((x-b.c)/b.r)**2+((y-b.cy)/b.r)**2+z*z-1)<1e-10);
 }
 const view=planetFrame(390,t,.376,true,false,1);
 assert.deepEqual(view.project(1,0,0),planetFrame(390,t,.376,true,false).project(1,0,0));
});
