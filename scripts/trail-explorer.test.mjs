import {readFile} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
import {surfaceStride,publicWalker} from '../src/walker-motion.js';
test('the anonymous welcome explorer is isolated from the host artwork',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const art=html.slice(html.indexOf('<g id="trail-explorer"'),html.indexOf('<g id="host-explorer"'));
 assert.match(art,/id="trail-front"/);assert.match(art,/id="trail-back"/);
 assert.doesNotMatch(art,/Xindi|<image|data:|href=/i);
 assert.doesNotMatch(html,/xindi-three-quarter\.svg/);
 assert.equal(publicWalker(false,'seed'),'default');
 assert.equal(publicWalker(true,'seed'),'host');
 for(const mode of ['own','visitor','community'])assert.equal(publicWalker(true,mode),'community');
});
test('walking alternates planted and lifted feet, with opposed arm motion',()=>{
 const x=t=>t*60;
 const a=surfaceStride(.2,x,500,{rate:2}), b=surfaceStride(.25,x,500,{rate:2});
 assert.equal(a.front.x,b.front.x);assert.equal(a.front.lift,0);assert.ok(a.back.lift>0);
 const c=surfaceStride(.45,x,500,{rate:2});assert.equal(c.back.lift,0);assert.ok(c.front.lift>0);assert.ok(c.arm<0);
 const still=surfaceStride(.45,x,500,{staticPose:true});
 assert.deepEqual([still.arm,still.front.lift,still.back.lift],[0,0,0]);
});

test('the welcome ridge leaves space for the full character above the surface at each width',async()=>{
 const {planetFrame,WELCOME_RIDGE_HEADROOM}=await import('../src/particle-surface.js');
 for(const width of [320,375,760,1000]){
  const g=planetFrame(width,1.4,.376,true);
  // Keep the earlier 42-unit clearance budget so the smaller welcome figure never clips.
  assert.ok(g.ridgeY(g.c)*500/width-(42+.4)>=11);
  assert.ok(Math.abs(g.ridgeY(g.c)*500/width-WELCOME_RIDGE_HEADROOM)<1e-9);
  for(const fraction of [-.42,-.21,.21,.42])assert.ok(g.ridgeY(g.c+fraction*g.r)>=g.ridgeY(g.c));
 }
});

test('the smaller welcome silhouette uses a monochrome palette',async()=>{
 const {DEFAULT_EXPLORER_SCALE}=await import('../src/walker-motion.js');
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const art=html.slice(html.indexOf('<g id="trail-explorer"'),html.indexOf('<g id="host-explorer"'));
 assert.equal(DEFAULT_EXPLORER_SCALE,.8);
 const colors=[...art.matchAll(/#([a-f0-9]{2})([a-f0-9]{2})([a-f0-9]{2})/gi)];
 assert.ok(colors.length>3&&colors.every(([,r,g,b])=>r===g&&g===b));
 assert.match(art,/<g id="trail-figure" data-avatar="stick"/);
 assert.match(art,/<circle id="trail-head"/);
 assert.match(art,/<path id="trail-body" d="M0-22v11"/);
 assert.equal((art.match(/<circle\b/g)??[]).length,1);
 const host=html.slice(html.indexOf('<g id="host-explorer"'),html.indexOf('<g id="walker-position"'));
 assert.doesNotMatch(host,/data-avatar="stick"/);

});

test('the welcome character is inert but the featured explorer opens a profile after entry',async()=>{
 const {explorerProfileEnabled}=await import('../src/walker-motion.js');
 assert.equal(explorerProfileEnabled(false,'seed'),false);
 assert.equal(explorerProfileEnabled(true,'seed'),true);
 for(const m of ['own','community','visitor']){
  assert.equal(explorerProfileEnabled(true,m),true);
  assert.equal(explorerProfileEnabled(false,m),false);
 }
});

test('host leg segments retain length throughout the walking range, even beyond reach',async()=>{
 const {hostLeg,hostLegArt,HOST_WALK}=await import('../src/walker-motion.js');
 const hip={x:28,y:55},length=(a,b)=>Math.hypot(a.x-b.x,a.y-b.y);
 for(const p of [{x:30,y:75},{x:12,y:76},{x:41,y:71},{x:65,y:86},hip]){
  const s=hostLeg(hip,p);
  assert.ok(Math.abs(length(s.hip,s.knee)-12.5)<1e-7);
  assert.ok(Math.abs(length(s.knee,s.ankle)-13.5)<1e-7);
 }
 const contact={x:24,y:75};
 assert.notEqual(hostLegArt(hip,contact,-1).sole,hostLegArt(hip,contact,1).sole);
 assert.ok(HOST_WALK.lift<.01&&HOST_WALK.hold>.6);
});

test('host turns front-on before mirroring the entire figure',async()=>{
 const {hostHeading}=await import('../src/walker-motion.js');
 assert.deepEqual(hostHeading(Math.PI/2-.2),{facing:1,view:'side'});
 assert.deepEqual(hostHeading(Math.PI/2),{facing:1,view:'front'});
 assert.deepEqual(hostHeading(Math.PI/2+.2),{facing:-1,view:'side'});
});

test('the welcome loop descends in one direction and wraps only while hidden',async()=>{
 const {welcomeDescentPoint:at,WELCOME_WALK_PERIOD:period}=await import('../src/walker-motion.js');
 let last=null,visible=0;
 // This interval begins with a hidden lead-in and covers exactly one visible arc.
 for(let t=-.80;t<period-.80;t+=.02){
   const p=at(t);
   assert.ok(Math.abs(Math.hypot(p.x,p.y,p.z)-1)<1e-10);
   if(p.alpha>.02){
     assert.ok(p.z>0);
     if(last){assert.ok(p.y>last.y);assert.ok(p.x>last.x);}
     last=p;visible++;
   }
 }
 assert.ok(visible>240);
 const near=at(period-.77),after=at(period-.75);
 assert.ok(near.alpha<.02&&after.alpha<.02);
 assert.deepEqual(at(0),at(period));
});

test('the down-slope pose plants stance feet while the body moves and respects reduced motion',async()=>{
 const {welcomeDescentPose:pose}=await import('../src/walker-motion.js');
 const {planetFrame}=await import('../src/particle-surface.js');
 const g=planetFrame(390,0,.376,true),a=pose(.05,g),b=pose(.22,g);
 assert.ok(b.y>a.y);assert.ok(b.head.x>b.shoulder.x);
 assert.equal(a.front.swing,0);assert.equal(b.front.swing,0);
 assert.ok(Math.abs(a.front.ground.x-b.front.ground.x)<1e-9);
 assert.ok(Math.abs(a.front.ground.y-b.front.ground.y)<1e-9);
 assert.notDeepEqual(a.arm,b.arm);
 assert.deepEqual(pose(.1,g,true),pose(8,g,true));
});
