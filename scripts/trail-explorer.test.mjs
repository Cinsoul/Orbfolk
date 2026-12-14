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
  assert.ok(Math.abs(length(s.hip,s.knee)-11)<1e-7);
  assert.ok(Math.abs(length(s.knee,s.ankle)-11.5)<1e-7);
 }
 const contact={x:24,y:75};
 assert.notEqual(hostLegArt(hip,contact,-1).sole,hostLegArt(hip,contact,1).sole);
 assert.ok(HOST_WALK.lift<.01&&HOST_WALK.hold>.6);
});

test('host turns front-on before mirroring the entire figure',async()=>{
 const {hostHeading}=await import('../src/walker-motion.js');
 assert.equal(hostHeading(Math.PI/2-.2).facing,1);
 assert.deepEqual(hostHeading(Math.PI/2),{facing:1,view:'front',side:0});
 assert.equal(hostHeading(Math.PI/2+.2).facing,-1);
});

test('host stands with distinct feet at a turn and after arriving, and swings opposite the forward leg',async()=>{
 const {hostPose,hostOrientation}=await import('../src/walker-motion.js');
 const x=t=>250+t*24,y=x=>65+(x-250)**2/2500;
 for(const heading of [hostOrientation(0),hostOrientation(1),hostOrientation(-1)]){
  for(const time of [0,.21,.5]){
   const pose=hostPose(time,x,y,500,heading,{still:true});
   assert.equal(pose.swing,0);
   assert.deepEqual(pose.legs.map(l=>l.ankle.x),[23,33]);
   assert.ok(pose.legs.every(l=>l.pitch===0));
  }
 }
 const h=hostOrientation(1);
 const offsets=[];
 for(let i=0;i<120;i++){
  const {legs,swing}=hostPose(i/60,x,y,500,h);
  const delta=legs[0].ankle.x-legs[1].ankle.x+7;
  assert.ok(delta*swing>=-1e-9&&Math.abs(swing)<=16);
  offsets.push(swing);
 }
 assert.ok(Math.min(...offsets)<-6&&Math.max(...offsets)>6);
});

test('a host support foot holds its world coordinate until liftoff in either direction',async()=>{
 const {hostPose,hostOrientation}=await import('../src/walker-motion.js');
 for(const direction of [-1,1]){
  const x=t=>250+t*24*direction;
  const toWorld=(t,l)=>x(t)+(l.ankle.x-28)*direction*.6;
  const a=hostPose(.04,x,()=>65,500,hostOrientation(direction));
  const b=hostPose(.19,x,()=>65,500,hostOrientation(direction));
  assert.ok(Math.abs(toWorld(.04,a.legs[1])-toWorld(.19,b.legs[1]))<1e-9);
  assert.equal(a.legs[1].ankle.y,75);
  assert.equal(b.legs[1].ankle.y,75);
 }
});

test('host shoes roll around the contact edge and the body loads after heel strike',async()=>{
 const {hostSole,hostFootRoll,hostPose,hostOrientation,HOST_WALK}=await import('../src/walker-motion.js');
 assert.deepEqual(hostSole(77,hostFootRoll(0)),{heel:77,tip:75});
 assert.deepEqual(hostSole(77,hostFootRoll(.28)),{heel:77,tip:77});
 assert.deepEqual(hostSole(77,hostFootRoll(HOST_WALK.hold)),{heel:75,tip:77});
 assert.ok(Math.abs(hostFootRoll(.999)-hostFootRoll(0))<.001);
 const pose=phase=>hostPose(phase/HOST_WALK.rate,t=>250+t*24,()=>65,500,hostOrientation(1));
 assert.ok(pose(.06).bob>pose(.31).bob);
 assert.equal(pose(.06).legs[0].hip.y,pose(.06).legs[1].hip.y);
});

test('front and three-quarter artwork use the same one-pixel lip tone',async()=>{
 for(const view of ['front','three-quarter']){
  const svg=await readFile(new URL('../src/assets/founder/xindi-'+view+'.svg',import.meta.url),'utf8');
  assert.match(svg,/<path fill="#9d695d" d="M\d+ \d+h[45]v1H\d+z"\/>/);
  assert.doesNotMatch(svg,/#944e51/);
 }
});

test('pelvis follows the supporting step without pulling the ankles off their contact tracks',async()=>{
 const {hostPose,hostOrientation,hostLeg}=await import('../src/walker-motion.js');
 for(const direction of [-1,1]){
  const heading=hostOrientation(direction),x=t=>250+t*39*direction,ridge=x=>65+(x-250)**2/1300;
  let lo=Infinity,hi=-Infinity;
  for(let i=0;i<120;i++){
   const pose=hostPose(i/120,x,ridge,500,heading);
   lo=Math.min(lo,pose.shift);hi=Math.max(hi,pose.shift);
   for(const {hip,ankle} of pose.legs){
    const solved=hostLeg(hip,ankle).ankle;
    assert.ok(Math.hypot(solved.x-ankle.x,solved.y-ankle.y)<1e-8);
   }
   assert.ok(pose.lean>0&&pose.lean<4);
  }
  assert.ok(lo<-.35&&hi>.35);
  const still=hostPose(.1,x,ridge,500,heading,{still:true});
  assert.deepEqual([still.shift,still.lean,still.swing],[0,0,0]);
 }
});

test('both turn directions keep an outside foot planted until the other steps and takes weight',async()=>{
 const {hostTurn,hostLeg,HOST_TURN_HALF_ANGLE,turnHeadMix}=await import('../src/walker-motion.js');
 const pace=.31,ridge=x=>65+(x-250)**2/1700,xAt=t=>250+92*Math.sin(t*pace);
 for(const center of [Math.PI/2,3*Math.PI/2]){
  const at=t=>center+(2*t-1)*HOST_TURN_HALF_ANGLE;
  const pose=t=>hostTurn(at(t)/pace,at(t),pace,xAt,ridge,500);
  assert.equal(pose(-.01),null);assert.equal(pose(1.01),null);
  const a=pose(.26),b=pose(.5),c=pose(.73);
  assert.equal(a.facing,Math.sign(Math.sin(center)));
  const world=(p,l)=>xAt(at(p.t)/pace)+(l.ankle.x-28)*.6*p.facing;
  assert.ok(Math.abs(world(a,a.legs[1])-world(b,b.legs[1]))<1e-8);
  assert.ok(Math.abs(world(b,b.legs[1])-world(c,c.legs[1]))<1e-8);
  assert.ok(b.legs[0].ankle.y<a.legs[0].ankle.y-1.5);
  assert.ok((world(a,a.legs[0])-world(c,c.legs[0]))*a.facing>2);
  assert.ok(pose(.47).headYaw<0 && pose(.47).feetYaw>0);
  assert.ok(pose(.82).shift<pose(.27).shift);
  for(let i=1;i<80;i++)for(const l of pose(i/80).legs){
   const v=hostLeg(l.hip,l.ankle).ankle;assert.ok(Math.hypot(v.x-l.ankle.x,v.y-l.ankle.y)<1e-8);
  }
 }
 assert.deepEqual(turnHeadMix(0),{front:1,side:0,flip:false});
 assert.deepEqual(turnHeadMix(-1),{front:0,side:1,flip:true});
});

test('shrug and chest rotation leave the waist anchored and carry both sleeves with the shirt',async()=>{
 const {hostBodyRig,hostPose,hostOrientation}=await import('../src/walker-motion.js');
 const x=t=>250+t*20;
 const pose=hostPose(.39,x,()=>65,500,hostOrientation(1));
 const a=hostBodyRig({...pose,swing:-14},1),b=hostBodyRig({...pose,swing:14},1);
 assert.equal(a.waist.x,28+pose.shift);assert.equal(a.waist.y,pose.legs[0].hip.y);
 assert.deepEqual(a.waist,b.waist);
 assert.ok(a.near.y<a.rear.y&&b.rear.y<b.near.y);
 assert.ok(a.neck.x!==b.neck.x);assert.notEqual(a.shirt,b.shirt);
 const still=hostBodyRig({shift:0,bob:0,lean:0,swing:0},0);
 assert.equal(still.rear.y,still.near.y);
 assert.ok(still.near.x-still.rear.x>b.near.x-b.rear.x);
});

test('the welcome walker follows the visible outer arc and wraps only while hidden',async()=>{
 const {welcomeRimPoint:at,WELCOME_WALK_PERIOD:period}=await import('../src/walker-motion.js');
 let last=null,left=false,top=false,right=false,visible=0;
 for(let t=-2.18;t<period-2.18;t+=.02){
  const p=at(t);
  assert.ok(Math.abs(Math.hypot(p.x,p.y,p.z)-1)<1e-10);
  assert.ok(Math.hypot(p.x,p.y)>.999);
  if(p.alpha>.03){
   assert.ok(p.y<0);
   if(last)assert.ok(p.x>last.x);
   left||=p.x<-.7;top||=p.y<-.998;right||=p.x>.7;
   last=p;visible++;
  }
 }
 assert.ok(visible>380&&left&&top&&right);
 assert.equal(at(period-2.16).alpha,0);
 assert.ok(at(period-2.14).alpha<.01);
 assert.deepEqual(at(0),at(period));
});

test('a stance foot stays on the rim even while the body rotates over it',async()=>{
 const {welcomeRimPose:pose}=await import('../src/walker-motion.js');
 const {planetFrame}=await import('../src/particle-surface.js');
 const g=planetFrame(390,0,.376,true),a=pose(.03,g),b=pose(.2,g);
 assert.ok(b.x>a.x);assert.ok(b.rotation>a.rotation);
 assert.equal(a.front.swing,0);assert.equal(b.front.swing,0);
 assert.deepEqual(a.front.ground,b.front.ground);
 assert.notDeepEqual(a.arm,b.arm);
 assert.notDeepEqual(a.front.knee,b.front.knee);
 assert.deepEqual(pose(.1,g,true),pose(8,g,true));
});

test('the welcome walker advances at 80% of the original rim pace',async()=>{
 const {welcomeRimPoint:point,welcomeRimPose:pose,WELCOME_WALK_PERIOD:period}=await import('../src/walker-motion.js');
 const {planetFrame}=await import('../src/particle-surface.js');
 for(const width of [390,1440]){
  const g=planetFrame(width,0,.376,true);
  const start=pose(0,g);
  const before=(point(2).angle-point(0).angle)*180/Math.PI;
  assert.ok(Math.abs((pose(2,g).rotation-start.rotation)/before-.8)<1e-10);
  const loop=pose(period/.8,g);
  assert.ok(Math.abs(start.x-loop.x)<1e-9);
  assert.ok(Math.abs(start.rotation-loop.rotation)<1e-9);
 }
});

test('Particle never exposes legacy avatar art or an invisible avatar hit target',async()=>{
 const read=path=>readFile(new URL('../'+path,import.meta.url),'utf8');
 const [html,main]=await Promise.all([read('index.html'),read('src/main.js')]);
 assert.match(html,/<g id="host-explorer" hidden><\/g>/);
 assert.doesNotMatch(main,/xindi-(?:front|three-quarter)|host-artwork|svg-fallback|host\.toggleAttribute/);
 assert.match(main,/hit\.hidden=[^;]+hostMode&&!painted3D/);
 assert.match(main,/if\(hostMode\)preloadParticleAvatar\(\)/);
 assert.match(main,/requestIdleCallback\(warm/);
});
