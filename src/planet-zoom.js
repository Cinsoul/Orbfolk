export const PLANET_ZOOM_MIN=.36;
export const PLANET_ZOOM_MAX=2.6;
export const DEFAULT_PLANET_ZOOM=Object.freeze({scale:1,x:0,y:0});
// The wide opening composition starts close. Touch and other worlds keep
// their original camera, and the full-globe overview remains a zoom step.
export const DESKTOP_PARTICLE_HOME=Object.freeze({scale:2.38,x:0,y:0});
export function planetHomeZoom(wideParticle=false){
 return wideParticle?DESKTOP_PARTICLE_HOME:DEFAULT_PLANET_ZOOM;
}
const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));

// Reserve room for the glints, buildings and actors above the surface.
// Apply on every draw (including keyboard reset, resize and visit animations).
export function topSafePlanetCenter(cy,r,height){
 if(!(height>0))return cy;
 const margin=Math.max(6,height*.028);
 const detail=clamp((r/height-.25)/.16,0,1);
 const min=r*(1.06+.075*detail)+margin;
 return Math.max(cy,min);
}

// Wide desktop views frame a round globe in the available space, rather than
// scaling the old narrow image. Only the bottom can leave the view up close.
function wideRadius(scale,width,height){
 const edge=Math.max(15,width*.017);
 const overview=Math.min(width*.45,height*.45);
 const close=Math.max(overview,(width-2*edge)/2.14);
 return scale<=1?overview*scale:overview+(close-overview)*clamp((scale-1)/1.38,0,1);
}
function wideOrigin(base,height){return {x:base.c,y:height*.51};}
function wideCenter(x,y,r,w,h,scale){
 const inset=r*1.07+Math.max(15,w*.017);
 const cx=clamp(x,Math.min(inset,w/2),Math.max(w-inset,w/2));
 const headroom=topSafePlanetCenter(y,r,h);
 const cy=scale<=1?Math.min(headroom,h-r-3):headroom;
 return {cx,cy};
}

// Relative to scene width so resizing keeps the same camera framing.
export function zoomedPlanetFrame(base,view,size,{orbitHeight=0,wide=false}={}){
 if(view===DEFAULT_PLANET_ZOOM&&!orbitHeight)return base;
 const {scale,x,y}=view,dx=x*size,dy=y*size;
 const framed=wide&&orbitHeight>0;
 const origin=framed?wideOrigin(base,orbitHeight):{x:base.c,y:base.cy};
 const r=framed?wideRadius(scale,size,orbitHeight):base.r*scale;
 const {cx:c,cy}=framed?wideCenter(origin.x+dx,origin.y+dy,r,size,orbitHeight,scale)
  :{cx:origin.x+dx,cy:topSafePlanetCenter(origin.y+dy,r,orbitHeight)};
 const projectionScale=framed?r/base.r:scale;
 return {c,cy,r,lowerGlobe:orbitHeight?1:clamp((1-scale)*2.35,0,1),
  project(...point){
   const [px,py,depth]=base.project(...point);
   return [c+(px-base.c)*projectionScale,cy+(py-base.cy)*projectionScale,depth];
  },
  ridgeY(px){return cy-Math.sqrt(Math.max(0,r*r-(px-c)**2));}
 };
}

export function setPlanetZoom(view,base,width,height,requested,anchor,destination=anchor,{fullOrbit=false,wide=false}={}){
 if(![width,height,base.c,base.cy,base.r,view.scale,view.x,view.y,requested,
      anchor?.x,anchor?.y,destination?.x,destination?.y].every(Number.isFinite)||width<=0||height<=0||base.r<=0||view.scale<=0)return view;
 const scale=clamp(requested,PLANET_ZOOM_MIN,PLANET_ZOOM_MAX);
 const framed=fullOrbit&&wide;
 const {c,cy,r}=zoomedPlanetFrame(base,view,width,{orbitHeight:fullOrbit?height:0,wide:framed});
 const nr=framed?wideRadius(scale,width,height):base.r*scale;
 const ratio=nr/r;
 const cx=destination.x+(c-anchor.x)*ratio,sy=destination.y+(cy-anchor.y)*ratio;
 if(framed){
  const origin=wideOrigin(base,height);
  const safe=wideCenter(cx,sy,nr,width,height,scale);
  return {scale,x:(safe.cx-origin.x)/width,y:(safe.cy-origin.y)/width};
 }
 const pad=height*.04;
 // Ease the frame toward a full globe as we approach minimum zoom, rather
 // than snapping its center when it first becomes small enough to fit.
 const t=clamp((.76-scale)/(.76-PLANET_ZOOM_MIN),0,1),fit=t*t*(3-2*t);
 const axis=(center,length)=>{
  const keep=Math.min(nr*.32,length*.28);
  const loose=clamp(center,keep-nr,length-keep+nr);
  const margin=Math.min(nr+pad,length/2);
  const framed=clamp(loose,margin,length-margin);
  return loose+(framed-loose)*fit;
 };
 return {scale,x:(axis(cx,width)-base.c)/width,y:(topSafePlanetCenter(axis(sy,height),nr,fullOrbit?height:0)-base.cy)/width};
}

export function wheelZoomFactor(delta,mode,page,trackpadPinch=false){
 if(!Number.isFinite(delta))return 1;
 const px=delta*(mode===1?16:mode===2?(page||400):1);
 return Math.exp(-clamp(px,-115,115)*(trackpadPinch?.0042:.0019));
}
export function pinchGeometry(a,b){
 return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,distance:Math.hypot(a.x-b.x,a.y-b.y)};
}
export function inPlanetViewport(x,y,width,height,pad=0){
 return Number.isFinite(x)&&Number.isFinite(y)&&x>=pad&&x<=width-pad&&y>=pad&&y<=height-pad;
}
