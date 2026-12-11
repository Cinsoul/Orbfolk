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
 // Highest over the support foot, lowest just after the heel receives weight.
 const bob=(.55+.8*Math.cos(2*TAU*(time*rate-.06)))*weight;
 const legs=['back','front'].map((id,i)=>{
   const sign=i?1:-1,hipX=28+sign*(5-heading.side*1.5);
   const neutral=28+sign*5;
   const step=stride[id];
   const dx=(step.x-x)*metric*heading.facing;
   const ankleX=neutral+weight*(clamp(dx,-11,11)+hipX-neutral);
   const worldX=x+(ankleX-28)*heading.facing/metric;
   const ankleY=75+(ridgeY(worldX)-y-step.lift*weight)*metric;
   return {id,hip:{x:hipX,y:53.7+bob},ankle:{x:ankleX,y:ankleY},pitch:hostFootRoll(step.phase)*weight};
 });
 // A forward leg pulls the opposite shoulder forward, not its own.
 const swing=clamp((legs[0].ankle.x-legs[1].ankle.x+10-3*heading.side*weight)*2.4,-16,16);
 return {legs,swing,bob};
}
