// Leave 54 units above the ridge on the 500-unit character viewBox.
export const WELCOME_RIDGE_HEADROOM=54;
const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export function makeSurface(count,seed=0) {
 return Array.from({length:count},(_,i)=>{
   const z=1-2*(i+.5)/count, radius=Math.sqrt(1-z*z), a=i*GOLDEN_ANGLE+seed*GOLDEN_ANGLE;
   return [radius*Math.cos(a),radius*Math.sin(a),z,((i*281+seed*17)%997)/997];
 });
}

const BASE_WORLD_RADIUS=.398;
export const PERSONAL_WORLD_SCALE=1.15;
const smooth=x=>x*x*(3-2*x);
export function corridorLensStrength(turn,landmarkLongitude,manual){
 if(!manual||!Number.isFinite(turn)||!Number.isFinite(landmarkLongitude))return 0;
 const peek=landmarkLongitude-Math.PI/2+.40;
 const delta=turn-peek;
 const distance=Math.abs(Math.atan2(Math.sin(delta),Math.cos(delta)));
 return smooth(clamp(1-distance/.65,0,1));
}
export function advanceCorridorLens(current,target,seconds,reduceMotion=false){
 if(reduceMotion||Math.abs(target-current)<.002)return target;
 return current+(target-current)*(1-Math.exp(-10*clamp(seconds,0,.12)));
}
export function planetFrame(size,turn,tilt,intro=false,wide=false,corridorLens=0,fullOrbit=false){
 const c=size/2;
 const close=wide&&!intro?clamp(corridorLens,0,1):0;
 const radius=intro?(.5-WELCOME_RIDGE_HEADROOM/500):BASE_WORLD_RADIUS*(wide?PERSONAL_WORLD_SCALE*(1+.20*close):1);
 // Keeping center growth equal to radius growth anchors the half-sphere's
 // upper silhouette instead of shifting the planet upwards when we zoom.
 const r=size*radius,cy=intro||!wide?c:c+(radius-BASE_WORLD_RADIUS)*size;
 turn+=.11*close;
 tilt=fullOrbit?tilt-.24*close:clamp(tilt-.24*close,-1.12,1.12);
 const a=turn,b=tilt;
 const cs=Math.cos(a), ss=Math.sin(a), ct=Math.cos(b), st=Math.sin(b);
 return {
   c, cy, r,
   project(x,y,z) {
     const X=x*cs+z*ss, Z=z*cs-x*ss, Y=y*ct-Z*st;
     return [c+r*X,cy+r*Y,Z*ct+y*st];
   },
   ridgeY(x) { return cy-Math.sqrt(Math.max(0,r*r-(x-c)**2)); }
 };
}

export function surfaceDot(point, frame, rule='orbit', target=frame.c, i=0) {
 let [x,y,depth]=frame.project(point[0],point[1],point[2]);
 const {c,cy,r}=frame;
 if(depth<0 || (y>cy&&!frame.lowerGlobe))return null;
 const weight=point[3], height=clamp((y-(cy-r))/r,0,1);
 const falloff=y>cy
   ?frame.lowerGlobe*.39*(1-clamp((y-cy)/r,0,1)*.28)
   :Math.max((frame.lowerGlobe??0)*.39,1-height*height*(3-2*height));
 // Keep the material anchored to the sphere; custom rules move only selected grains.
 if(rule==='drift' && i%13===0 && depth>.18) {
   const k=1+.045*weight*height;
   x=c+(x-c)*k; y=cy+(y-cy)*k;
 } else if(rule==='attract' && i%5===0 && depth>.18) {
   x+=(target-x)*.16*height;
   y=clamp(y-.018*frame.r*height,frame.ridgeY(x),cy);
 }
 const grain=.5+.5*Math.cos((point[0]*13-point[1]*9+point[2]*8));
 const light=clamp(.13+.70*(1-depth)**1.25+.11*grain**4,0,1)*falloff;
 return {x,y,bucket:Math.min(11,Math.floor(light*12)),weight};
}

export function paintStyle(ctx,points,frame,style,{phase=0,rule='orbit',target=frame.c,bins}={}) {
 const {c,cy,r}=frame;
 const scale=Math.max(.72,Math.min(1.4,r/268));
 const colors=style.colors, stride=12;
 const batches=bins??Array.from({length:36},()=>[]);
 for(const bin of batches)bin.length=0;
 for(let i=0;i<points.length;i++){
   const p=points[i];
   if(p[3]>style.density)continue;
   const dot=surfaceDot(p,frame,rule,target,i);
   if(!dot || dot.bucket===0)continue;
   const b=(dot.y-cy)/r, a=(dot.x-c)/r;
   const flow=b+.23*Math.sin(a*3.7+phase*.48+p[2]);
   const stripe=.5+.5*Math.sin(flow*17+phase*.55);
   const grain=style.shape==='grain'?.74+.44*Math.cos(a*4+phase*.9+p[3]*6)**2:1;
   const alpha=(dot.bucket/11)*grain*style.brightness*((1-style.banding)+style.banding*(.24+.85*stripe**2));
   const shade=Math.round(clamp(alpha,0,1)*11);
   if(!shade)continue;
   const ci=colors.length===1?0:Math.min(colors.length-1,Math.max(0,Math.floor((flow+1.14)*colors.length/1.22)));
   const flare=style.spread>0&&i%7===0?style.spread*p[3]:0;
   const d=(.48+p[3]*.93)*style.size*scale;
   batches[stride*ci+shade].push(c+(dot.x-c)*(1+flare),cy+(dot.y-cy)*(1+flare),d);
 }
 for(let ci=0;ci<colors.length;ci++)for(let shade=1;shade<stride;shade++){
   const bin=batches[stride*ci+shade];
   if(!bin.length)continue;
   ctx.beginPath();
   for(let i=0;i<bin.length;i+=3){const d=bin[i+2];ctx.moveTo(bin[i]+d,bin[i+1]);ctx.arc(bin[i],bin[i+1],d,0,Math.PI*2);}
   ctx.globalAlpha=shade/11;ctx.fillStyle=colors[ci];ctx.fill();
 }
 ctx.globalAlpha=1;
}

// Keep authored world positions fixed while changing only the camera.
export const wrapOrbitAngle=value=>Math.atan2(Math.sin(value),Math.cos(value));
export const clampOrbitTilt=value=>clamp(value,-1.12,1.12);
export function dragOrbit(anchor,dx,dy,{fullOrbit=false}={}){
 if(![anchor?.turn,anchor?.tilt,dx,dy].every(Number.isFinite))return null;
 if(Math.hypot(dx,dy)<7&&!anchor.moved)return null;
 const turn=anchor.turn-dx*.013,tilt=anchor.tilt+dy*.010;
 return fullOrbit?{turn:wrapOrbitAngle(turn),tilt:wrapOrbitAngle(tilt)}:{turn,tilt:clampOrbitTilt(tilt)};
}
