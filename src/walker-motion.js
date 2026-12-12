export const DEFAULT_EXPLORER_SCALE=.8;
const TAU=2*Math.PI;
// Feet stay put between liftoff and contact. Arms follow the opposite leg.
export function surfaceStride(time, xAt, size, {rate=2.35,hold=.58,lift=.018,staticPose=false}={}){
 if(staticPose)return {front:{x:xAt(time)+size*.004,lift:0,pitch:0},back:{x:xAt(time)-size*.004,lift:0,pitch:0},arm:0};
 function foot(offset){
  const at=time*rate+offset,base=Math.floor(at),part=at-base;
  const contact=(base-offset+hold*.48)/rate;
  const free=Math.max(0,(part-hold)/(1-hold));
  const blend=free*free*(3-2*free);
  const a=xAt(contact),b=xAt(contact+1/rate);
  const rollIn=Math.max(0,1-part/.10), rollOut=Math.max(0,1-Math.abs(part-hold)/.14);
  return {x:a+(b-a)*blend,lift:Math.sin(free*Math.PI)*size*lift,pitch:1.5*rollIn-1.3*rollOut};
 }
 return {front:foot(0),back:foot(.5),arm:Math.sin(time*rate*TAU)*32};
}
export function publicWalker(started,mode){return mode==='seed'?(started?'host':'default'):'community';}

export function explorerProfileEnabled(started,mode){
 return Boolean(started)&&publicWalker(started,mode)!=='default';
}

export const HOST_WALK=Object.freeze({rate:1.78,hold:.65,lift:.0066});
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
// A two-link leg keeps both bone lengths fixed while the surface sets the foot target.
export function hostLeg(hip,target,thigh=12.5,shin=13.5){
 const dx=target.x-hip.x,dy=target.y-hip.y,raw=Math.hypot(dx,dy);
 const d=clamp(raw,Math.abs(thigh-shin)+.001,thigh+shin-.001);
 const ux=raw>.001?dx/raw:0,uy=raw>.001?dy/raw:1;
 const reach=(thigh*thigh-shin*shin+d*d)/(2*d);
 const bend=Math.sqrt(Math.max(0,thigh*thigh-reach*reach));
 return {
  hip,knee:{x:hip.x+ux*reach+uy*bend,y:hip.y+uy*reach-ux*bend},
  ankle:{x:hip.x+ux*d,y:hip.y+uy*d}
 };
}

// Snap the rendered contours to the same small pixel grid as the face artwork.
function pixelBand(a,b,w){
 const dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy)||1,nx=-dy/len*w*.5,ny=dx/len*w*.5;
 return 'M'+[a.x+nx,a.y+ny,b.x+nx,b.y+ny,b.x-nx,b.y-ny,a.x-nx,a.y-ny]
   .map(Math.round).reduce((s,v,i)=>s+(i?i%2?' ':'L':'')+v,'')+'Z';
}
export function hostLegArt(hip,target,pitch=0){
 const {knee,ankle}=hostLeg(hip,target);
 const p=Math.round(ankle.x),y=Math.round(ankle.y)+2,tip=Math.round(y-pitch);
 const foot='M'+(p-2)+' '+(y-3)+'H'+(p+2)+'L'+(p+6)+' '+(tip-1)+'V'+tip+'L'+(p-2)+' '+y+'Z';
 const sole='M'+(p-2)+' '+y+'L'+(p+6)+' '+tip+'v1L'+(p-2)+' '+(y+1)+'Z';
 return {leg:pixelBand(hip,knee,7)+pixelBand(knee,ankle,6),foot,sole};
}
export function hostArmArt(shoulder,swing,back=false){
 const a=(back?-swing:swing)*Math.PI/180,fore=a-.24;
 const elbow={x:shoulder.x+Math.sin(a)*7.5,y:shoulder.y+Math.cos(a)*7.5};
 const hand={x:elbow.x+Math.sin(fore)*6,y:elbow.y+Math.cos(fore)*6};
 const x=Math.round(hand.x),y=Math.round(hand.y);
 return {sleeve:pixelBand(shoulder,elbow,6),forearm:pixelBand(elbow,hand,4)+'M'+(x-1)+' '+(y-1)+'h3v3h-3z'};
}

export function hostHeading(walkingAngle){
 const v=Math.cos(walkingAngle),turning=Math.abs(v)<.135;
 return {facing:turning?1:v<0?-1:1,view:turning?'front':'side'};
}

// A camera-aligned great circle viewed as a downward arc on the welcome globe.
// The hidden part accelerates behind the crop; the visible part never reverses.
const WELCOME_VISIBLE=6.4,WELCOME_HIDDEN=1.17,WELCOME_OFFSET=.76;
const WELCOME_START=.26,WELCOME_END=1.60,WELCOME_RATE=1.80,WELCOME_HOLD=.62;
export const WELCOME_WALK_PERIOD=WELCOME_VISIBLE+WELCOME_HIDDEN;
const phaseWrap=(t,len)=>((t%len)+len)%len;
const ease=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q);};
export function welcomeDescentPoint(seconds){
 const age=phaseWrap(seconds+WELCOME_OFFSET,WELCOME_WALK_PERIOD);
 const a=age<WELCOME_VISIBLE?
   WELCOME_START+(WELCOME_END-WELCOME_START)*age/WELCOME_VISIBLE:
   WELCOME_END+(WELCOME_START+TAU-WELCOME_END)*(age-WELCOME_VISIBLE)/WELCOME_HIDDEN;
 const h=Math.sin(.28),v=Math.cos(.28),across=.52,front=Math.sqrt(1-across*across);
 const c=Math.cos(a),s=Math.sin(a);
 return {x:-h*c+v*across*s,y:-v*c-h*across*s,z:front*s,
   alpha:age<WELCOME_VISIBLE?ease(0,.32,age)*(1-ease(5.60,WELCOME_VISIBLE,age)):0};
}

export function welcomeDescentPose(seconds,globe,still=false){
 const t=still?0:seconds,scale=DEFAULT_EXPLORER_SCALE,unit=500/(globe.c*2);
 const render=p=>({x:(globe.c+globe.r*p.x)*unit,y:(globe.cy+globe.r*p.y)*unit});
 const point=welcomeDescentPoint(t),base=render(point);
 const bob=still?0:.45*Math.cos(t*WELCOME_RATE*TAU*2);
 const hip={x:0,y:-12.3+bob},shoulder={x:2.65,y:-22.1+bob};
 function leg(offset,side){
  const phase=t*WELCOME_RATE+offset,whole=Math.floor(phase),part=phase-whole;
  const contact=(whole-offset+WELCOME_HOLD*.5)/WELCOME_RATE;
  const swing=still?0:clamp((part-WELCOME_HOLD)/(1-WELCOME_HOLD),0,1);
  const easeSwing=ease(0,1,swing);
  const a=still?base:render(welcomeDescentPoint(contact));
  const b=swing>0?render(welcomeDescentPoint(contact+1/WELCOME_RATE)):a;
  const local={x:(a.x+(b.x-a.x)*easeSwing-base.x)/scale+side*1.45,
    y:(a.y+(b.y-a.y)*easeSwing-base.y)/scale-Math.sin(swing*Math.PI)*2.35};
  const anchor={x:hip.x+side*.75,y:hip.y};
  const {knee}=hostLeg(anchor,local,8.25,8.15);
  return {anchor,knee,ankle:local,ground:{x:base.x+local.x*scale,y:base.y+local.y*scale},swing};
 }
 const rhythm=still?0:Math.sin(t*WELCOME_RATE*TAU);
 function arm(side){
   const a={x:shoulder.x-side*.55,y:shoulder.y+.65};
   const d=side*rhythm;
   return [a,{x:a.x+d*3.45-side*.8,y:a.y+4.8},{x:a.x+d*5.05+1.15,y:a.y+8.5-Math.abs(d)*1.05}];
 }
 return {...base,alpha:point.alpha,hip,shoulder,head:{x:4.25,y:-28.1+bob},
   front:leg(0,1),back:leg(.5,-1),arm:arm(1),rearArm:arm(-1)};
}
