import {test} from 'node:test';
import assert from 'node:assert/strict';
import {planetFrame,makeSurface,surfaceDot} from '../src/particle-surface.js';
import {pickSurface} from '../src/surface-walk.js';
import {sphericalLandmarkGeometry} from '../src/landmark-state.js';
import {STARTER_BUILDINGS} from '../src/planet-construction.js';
import {DEFAULT_PLANET_ZOOM as home,PLANET_ZOOM_MIN as min,PLANET_ZOOM_MAX as max,zoomedPlanetFrame as apply,setPlanetZoom as zoom,wheelZoomFactor as wheel,pinchGeometry as pinch,inPlanetViewport} from '../src/planet-zoom.js';

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} != ${b}`);
const widths=[330,600,1040];
test('default camera retains the exact existing projection',()=>{
 const base=planetFrame(700,.4,.376,false,true,.2);
 assert.equal(apply(base,home,700),base);
});
test('pointer remains on the same surface point through zoom and the inverse pick',()=>{
 for(const w of widths){
  const base=planetFrame(w,.95,.37,false,true,.65);
  const p={x:w*.57,y:w*.27},ground=pickSurface(base,p.x,p.y,{guided:false});
  assert.ok(ground);
  const out=apply(base,zoom(home,base,w,w/2,1.7,p),w);
  const [x,y,depth]=out.project(...ground);
  close(x,p.x);close(y,p.y);assert.ok(depth>0);
  pickSurface(out,x,y,{guided:false}).forEach((n,i)=>close(n,ground[i]));
  close(Math.hypot(out.ridgeY(x)-out.cy,x-out.c),out.r);
 }
});
test('moving pinch midpoint tracks the original surface point',()=>{
 const w=480,base=planetFrame(w,0,.376,false,true);
 const a=pinch({x:180,y:125},{x:260,y:125}),b=pinch({x:159,y:127},{x:287,y:137});
 const n=pickSurface(base,a.x,a.y,{guided:false});assert.ok(n);
 const f=apply(base,zoom(home,base,w,w/2,b.distance/a.distance,a,b),w);
 const [x,y]=f.project(...n);close(x,b.x);close(y,b.y);
});
test('hard stops, full-globe fit including the close corridor, and invalid inputs',()=>{
 for(const w of widths){
  const base=planetFrame(w,.7,.37,false,true,1),p={x:w*.07,y:w*.06};
  const bound=zoom(home,base,w,w/2,0,p),far=apply(base,bound,w);
  assert.equal(bound.scale,min);assert.equal(zoom(home,base,w,w/2,100,p).scale,max);
  assert.ok(far.cy-far.r>=0&&far.cy+far.r<=w/2&&far.c-far.r>=0&&far.c+far.r<=w);
  assert.ok(makeSurface(200).some(([x,y,z,b],i)=>{const d=surfaceDot([x,y,z,b],far,'orbit',far.c,i);return d&&d.y>far.cy&&d.bucket>0;}));
  assert.ok(pickSurface(far,far.c,far.cy+far.r*.3,{guided:false}));
  assert.equal(zoom(home,base,w,w/2,NaN,p),home);
  assert.equal(zoom(home,base,0,w/2,2,p),home);
  assert.equal(inPlanetViewport(-1,0,w,w/2),false);
 }
});
test('landmark door and mesh scale around the same anchor instead of drifting',()=>{
 const w=760,site=STARTER_BUILDINGS.arthera,base=planetFrame(w,site.longitude-Math.PI/2,.376,false,true);
 const mesh=sphericalLandmarkGeometry(base,site,'arthera');assert.ok(mesh);
 const p={x:mesh.hit.left,y:mesh.hit.top};
 const next=sphericalLandmarkGeometry(apply(base,zoom(home,base,w,w/2,1.8,p),w),site,'arthera');
 assert.ok(next);close(next.hit.left,p.x);close(next.hit.top,p.y);
 close(next.bounds.right-next.bounds.left,(mesh.bounds.right-mesh.bounds.left)*1.8);
});
test('wheel direction, line and page events, and bounded trackpad pinch',()=>{
 close(wheel(1,1,350),wheel(16,0,350));
 close(wheel(1,2,350),wheel(115,0,350));
 assert.ok(wheel(-10,0,350,true)>wheel(-10,0,350,false));
 assert.ok(wheel(10,0,350)<1);assert.equal(wheel(Infinity,0,350),1);
});
