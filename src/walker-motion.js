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
  return {x:a+(b-a)*blend,lift:Math.sin(free*Math.PI)*size*lift,phase:part,pitch:1.5*rollIn-1.3*rollOut};
 }
 return {front:foot(0),back:foot(.5),arm:Math.sin(time*rate*TAU)*32};
}
export function publicWalker(started,mode){return mode==='seed'?(started?'host':'default'):'community';}

export function explorerProfileEnabled(started,mode){
 return Boolean(started)&&publicWalker(started,mode)!=='default';
}

export const HOST_WALK=Object.freeze({rate:1.78,hold:.65,lift:.0048});
const clamp=(x,lo,hi)=>Math.min(hi,Math.max(lo,x));
// A two-link leg keeps both bone lengths fixed while the surface sets the foot target.
export function hostLeg(hip,target,thigh=11,shin=11.5){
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
export function hostLegArt(hip,target,pitch=0,side=1){
 const {knee,ankle}=hostLeg(hip,target);
 // Foreshorten the forward knee bend as the character faces the camera.
 const centerX=hip.x+(ankle.x-hip.x)*.48;
 knee.x=centerX+(knee.x-centerX)*side;
 const p=Math.round(ankle.x),y=Math.round(ankle.y)+2;
 // Keep the heel down as the toe rises, and the toe down on push-off.
 const {heel,tip}=hostSole(y,pitch);
 const toe=p+3+Math.round(side*2),h=p-3;
 const foot='M'+h+' '+(heel-3)+'L'+(p+1)+' '+(Math.min(heel,tip)-2)+'L'+toe+' '+(tip-1)+'V'+tip+'L'+h+' '+heel+'Z';
 const sole='M'+h+' '+heel+'L'+toe+' '+tip+'v1L'+h+' '+(heel+1)+'Z';
 return {leg:pixelBand(hip,knee,7)+pixelBand(knee,ankle,6)+'M'+(Math.round(knee.x)-3)+' '+(Math.round(knee.y)-2)+'v4h6v-4z',foot,sole};
}
export function hostSole(y,pitch){
 return {heel:Math.round(y+Math.min(0,pitch)),tip:Math.round(y-Math.max(0,pitch))};
}
export function hostArmArt(shoulder,swing,back=false){
 const a=(back?-swing:swing)*Math.PI/180;
 const fore=a-(.11+.12*smooth(a/.25));
 const elbow={x:shoulder.x+Math.sin(a)*7.5,y:shoulder.y+Math.cos(a)*7.5};
 const hand={x:elbow.x+Math.sin(fore)*6,y:elbow.y+Math.cos(fore)*6};
 const x=Math.round(hand.x),y=Math.round(hand.y);
 return {sleeve:pixelBand(shoulder,elbow,6),forearm:pixelBand(elbow,hand,4)+'M'+(x-1)+' '+(y-1)+'v3h3v-3z'};
}

export function hostHeading(walkingAngle){
 const v=Math.cos(walkingAngle);
 return hostOrientation(v);
}

const smooth=x=>{const t=clamp(x,0,1);return t*t*(3-2*t);};
export function hostOrientation(velocity){
 const side=smooth((Math.abs(velocity)-.105)/.25);
 return {facing:side===0?1:velocity<0?-1:1,view:side===0?'front':'side',side};
}

// Resolve both foot tracks in the same local frame as the head and torso.
export function hostFootRoll(phase,hold=HOST_WALK.hold){
 if(phase<.14)return 1.6*(1-smooth(phase/.14));
 if(phase<hold-.16)return 0;
 if(phase<hold)return -2*smooth((phase-hold+.16)/.16);
 const t=(phase-hold)/(1-hold);
 return -2*(1-smooth(t/.49))+1.6*smooth((t-.42)/.58);
}

export function hostPose(time,xAt,ridgeY,size,heading,{still=false,effort=1,pace=1}={}){
 const x=xAt(time),y=ridgeY(x),metric=500/size/.6;
 const weight=still?0:heading.side*effort;
 const rate=HOST_WALK.rate*pace;
 const stride=surfaceStride(time,xAt,size,{...HOST_WALK,rate});
 // Transfer weight during the short interval when both feet touch down.
 const contactWeight=phase=>smooth(phase/.15)*smooth((HOST_WALK.hold-phase)/.15);
 const tracks=['back','front'].map((id,i)=>{
   const step=stride[id],sign=i?1:-1;
   const hipX=28+sign*(5-heading.side*1.5);
   const neutral=28+sign*5;
   const travel=clamp((step.x-x)*metric*heading.facing,-9,9);
   const ankleX=neutral+weight*(travel+hipX-neutral);
   const worldX=x+(ankleX-28)*heading.facing/metric;
   const ankleY=75+(ridgeY(worldX)-y-step.lift*weight)*metric;
   return {id,hipX,ankle:{x:ankleX,y:ankleY},pitch:hostFootRoll(step.phase)*weight,
     travel,contact:contactWeight(step.phase)};
 });
 const [rear,near]=tracks;
 const support=(rear.travel*rear.contact+near.travel*near.contact)/Math.max(.001,rear.contact+near.contact);
 const shift=clamp(support*.26,-1.25,1.25)*weight;
 const lean=(2.4+clamp(support*.29,-1.25,1.25))*weight;
 const cycle=time*rate;
 const desiredY=53.7+(.32+.63*Math.cos(2*TAU*(cycle-.045)))*weight;
 // Shorten the reach by lowering the pelvis, not by sliding a planted shoe.
 const reach=22.45;
 const yMin=Math.max(...tracks.map(t=>t.ankle.y-
   Math.sqrt(Math.max(0,reach*reach-(t.ankle.x-t.hipX-shift)**2))));
 const hipY=Math.max(desiredY,yMin);
 const legs=tracks.map(({id,hipX,ankle,pitch})=>({id,hip:{x:hipX+shift,y:hipY},ankle,pitch}));
 const swing=weight?clamp((rear.travel-near.travel)*2.5,-16,16)*weight:0;
 return {legs,swing,bob:hipY-53.7,shift,lean};
}

export const HOST_TURN_HALF_ANGLE=.19;
const lerp=(a,b,t)=>a+(b-a)*t;

export function turnHeadMix(yaw){
 const side=smooth((Math.abs(yaw)-.12)/.67);
 return {front:1-side,side,flip:yaw<0};
}

// Coordinate the turnaround in the *incoming* frame, not in the walking
// sprite's instantly mirrored frame. The planted ankle has a world coordinate.
export function hostTurn(time,angle,angularSpeed,xAt,ridgeY,size){
 const center=Math.PI/2+Math.round((angle-Math.PI/2)/Math.PI)*Math.PI;
 const delta=angle-center;
 if(Math.abs(delta)>=HOST_TURN_HALF_ANGLE)return null;
 const t=(delta/HOST_TURN_HALF_ANGLE+1)*.5;
 const facing=Math.sin(center)>0?1:-1;
 const weight=smooth(t/.19)*smooth((1-t)/.18);
 const bodyX=xAt(time),bodyY=ridgeY(bodyX),metric=500/size/.6;
 const turnX=xAt(time-delta/angularSpeed);
 const liftT=clamp((t-.27)/.44,0,1);
 const lift=smooth(liftT*2)*smooth((1-liftT)*2)*2.25;
 const step=smooth(liftT);
 const settle=smooth((t-.71)/.12);
 const shoulderYaw=1-2*smooth((t-.23)/.48);
 const hipYaw=1-2*smooth((t-.34)/.43);
 const headYaw=1-2*smooth((t-.19)/.46);
 const naturalHeading=hostHeading(angle);
 const natural=hostPose(time,xAt,ridgeY,size,naturalHeading);
 const same=naturalHeading.facing===facing;
 const mirror=x=>same?x:56-x;
 const turningShift=lerp(1.3,-1.7,settle);
 const shift=lerp(natural.shift*(same?1:-1),turningShift,weight);
 const lean=lerp(natural.lean*(same?1:-1),lerp(1.2,-1.8,smooth((t-.30)/.45)),weight);
 const legs=['back','front'].map((id,i)=>{
   const old=natural.legs[same?i:1-i];
   const spot=(i?4.8:lerp(-3.4,-7.2,step));
   const wx=turnX+spot*facing/metric;
   const ankle={
     x:lerp(mirror(old.ankle.x),28+(wx-bodyX)*metric*facing,weight),
     y:lerp(old.ankle.y,75+(ridgeY(wx)-bodyY)*metric-(i?0:lift),weight)
   };
   const hipX=lerp(mirror(old.hip.x),28+shift+(i?1:-1)*(4.8-1.3*Math.abs(hipYaw)),weight);
   return {id,hip:{x:hipX,y:0},ankle,pitch:lerp(old.pitch,i?0:1.2*smooth((t-.66)/.05)*(1-settle),weight)};
 });
 const desiredY=lerp(53.7+natural.bob,54.05+.48*Math.sin(Math.PI*step),weight);
 const reach=22.45;
 const hipY=Math.max(desiredY,...legs.map(l=>l.ankle.y-Math.sqrt(Math.max(0,reach*reach-(l.ankle.x-l.hip.x)**2))));
 for(const l of legs)l.hip.y=hipY;
 return {t,facing,legs,shift,bob:hipY-53.7,lean,
   headYaw:lerp(naturalHeading.view==='front'?0:same?1:-1,headYaw,weight),
   feetYaw:lerp(naturalHeading.side*(same?1:-1),hipYaw,weight),
   shoulderYaw:lerp(same?1:-1,shoulderYaw,weight),
   swing:lerp(natural.swing,lerp(4,-4,smooth((t-.31)/.43)),weight)};
}

const polygon=(...points)=>'M'+points.map(p=>[p.x.toFixed(2),p.y.toFixed(2)].join(' ')).join('L')+'Z';

// Shirt outline follows both the pelvis and the ribcage. Each sleeve starts
// at its actual shoulder and the neck carries the head with much less roll.
export function hostBodyRig(pose,yaw=1){
 const waist={x:28+pose.shift,y:53.7+pose.bob};
 const frontal=1-Math.abs(yaw);
 const twist=pose.swing/16;
 const tilt=clamp(pose.lean*.8+twist*3.4,-6,6);
 const chest={x:waist.x+tilt*.25-yaw*frontal*.55,y:waist.y-10.9+.22*frontal};
 const width=8.2+frontal*1.8;
 const slope=twist*.72-yaw*.6;
 const rear={x:chest.x-width,y:chest.y-slope};
 const near={x:chest.x+width,y:chest.y+slope};
 const neck={x:chest.x-.55*twist,y:chest.y-4.6};
 const left={x:waist.x-6.7,y:waist.y+.25*twist};
 const right={x:waist.x+6.7,y:waist.y-.25*twist};
 const side=(a,x,y)=>({x:a.x+x,y:a.y+y});
 const shoulderR=side(rear,-1,-1), shoulderN=side(near,1,-1);
 const armpitR=side(rear,1.7,5.5), armpitN=side(near,-1.7,5.5);
 return {rear,near,neck,waist,tilt,
   shirt:polygon(side(neck,-3,-.7),shoulderR,armpitR,left,side(right,0,.35),armpitN,shoulderN,side(neck,3,-.7)),
   shadow:polygon(shoulderR,side(rear,2.6,.1),side(armpitR,2.3,0),side(left,2.7,0),left,armpitR),
   collar:polygon(side(neck,-3,-1),side(neck,3,-1),side(neck,1.7,2),side(neck,0,2.8),side(neck,-2.3,1.3)),
   belt:polygon(side(left,-.35,-.1),side(right,.35,-.1),side(right,.35,3.2),side(left,-.35,3.2))};
}

// Follow the apparent outer limb of the sphere, not its face. The arc
// continues around the lower half outside the homepage crop.
const WELCOME_VISIBLE=8.7,WELCOME_HIDDEN=1.1,WELCOME_OFFSET=2.15;
const WELCOME_EDGE=1.32,WELCOME_RATE=2.14,WELCOME_HOLD=.62;
const LIMB_DEPTH=.024,LIMB_RADIUS=Math.sqrt(1-LIMB_DEPTH*LIMB_DEPTH);
export const WELCOME_WALK_PERIOD=WELCOME_VISIBLE+WELCOME_HIDDEN;
const phaseWrap=(t,len)=>((t%len)+len)%len;
const ease=(a,b,x)=>{const q=clamp((x-a)/(b-a),0,1);return q*q*(3-2*q);};
export function welcomeRimPoint(seconds){
 const age=phaseWrap(seconds+WELCOME_OFFSET,WELCOME_WALK_PERIOD);
 const a=age<WELCOME_VISIBLE?
   -WELCOME_EDGE+2*WELCOME_EDGE*age/WELCOME_VISIBLE:
   WELCOME_EDGE+(TAU-2*WELCOME_EDGE)*(age-WELCOME_VISIBLE)/WELCOME_HIDDEN;
 return {x:LIMB_RADIUS*Math.sin(a),y:-LIMB_RADIUS*Math.cos(a),z:LIMB_DEPTH,angle:a,
   alpha:age<WELCOME_VISIBLE?ease(0,.36,age)*(1-ease(WELCOME_VISIBLE-.42,WELCOME_VISIBLE,age)):0};
}

// Slow the whole welcome gait together so the feet stay planted as the walker advances.
const WELCOME_PACE=.8;
export function welcomeRimPose(seconds,globe,still=false){
 const t=still?0:seconds*WELCOME_PACE,scale=DEFAULT_EXPLORER_SCALE,unit=500/(globe.c*2);
 const render=p=>({x:(globe.c+globe.r*p.x)*unit,y:(globe.cy+globe.r*p.y)*unit});
 const point=welcomeRimPoint(still?1.95:t),base=render(point);
 const c=Math.cos(point.angle),s=Math.sin(point.angle);
 const bob=still?0:.42*Math.cos(t*WELCOME_RATE*TAU*2);
 const hip={x:0,y:-12.1+bob},shoulder={x:2.55,y:-22+bob};
 function footAt(time,side){
   let p=still?point:welcomeRimPoint(time);
   const delta=Math.atan2(Math.sin(p.angle-point.angle),Math.cos(p.angle-point.angle));
   if(Math.abs(delta)>.6)p=point; // Ignore the fast hidden phase when posing at the entry/exit.
   const q=render(p),stance=side*1.5*scale;
   return {x:q.x+stance*Math.cos(p.angle),y:q.y+stance*Math.sin(p.angle)};
 }
 function leg(offset,side){
  const phase=t*WELCOME_RATE+offset,whole=Math.floor(phase),part=phase-whole;
  const contact=(whole-offset+WELCOME_HOLD*.5)/WELCOME_RATE;
  const swing=still?0:clamp((part-WELCOME_HOLD)/(1-WELCOME_HOLD),0,1);
  const a=footAt(contact,side),b=swing>0?footAt(contact+1/WELCOME_RATE,side):a;
  const mix=ease(0,1,swing),lift=Math.sin(swing*Math.PI)*2.3;
  const ground={x:a.x+(b.x-a.x)*mix+s*lift*scale,y:a.y+(b.y-a.y)*mix-c*lift*scale};
  const xx=(ground.x-base.x)/scale,yy=(ground.y-base.y)/scale;
  const ankle={x:xx*c+yy*s,y:-xx*s+yy*c},anchor={x:side*.75,y:hip.y};
  const {knee}=hostLeg(anchor,ankle,8.2,8.2);
  return {anchor,knee,ankle,ground,swing};
 }
 const rhythm=still?0:Math.sin(t*WELCOME_RATE*TAU);
 function arm(side){
  const a={x:shoulder.x-side*.55,y:shoulder.y+.65},d=side*rhythm;
  return [a,{x:a.x+d*3.4-side*.8,y:a.y+4.9},{x:a.x+d*5.05+1.1,y:a.y+8.5-Math.abs(d)*1.05}];
 }
 return {...base,rotation:point.angle*180/Math.PI,alpha:point.alpha,hip,shoulder,head:{x:4.13,y:-28+bob},
  front:leg(0,1),back:leg(.5,-1),arm:arm(1),rearArm:arm(-1)};
}
