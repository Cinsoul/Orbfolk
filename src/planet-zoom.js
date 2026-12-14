export const PLANET_ZOOM_MIN=.36;
export const PLANET_ZOOM_MAX=2.6;
export const DEFAULT_PLANET_ZOOM=Object.freeze({scale:1,x:0,y:0});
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

// Relative to scene width so resizing keeps the same camera framing.
export function zoomedPlanetFrame(base,view,size,{orbitHeight=0}={}){
 if(view===DEFAULT_PLANET_ZOOM&&!orbitHeight)return base;
 const {scale,x,y}=view,dx=x*size,dy=y*size;
 const c=base.c+dx,r=base.r*scale,cy=topSafePlanetCenter(base.cy+dy,r,orbitHeight);
 return {c,cy,r,lowerGlobe:orbitHeight?1:clamp((1-scale)*2.35,0,1),
  project(...point){
   const [px,py,depth]=base.project(...point);
   return [c+(px-base.c)*scale,cy+(py-base.cy)*scale,depth];
  },
  ridgeY(px){return cy-Math.sqrt(Math.max(0,r*r-(px-c)**2));}
 };
}

export function setPlanetZoom(view,base,width,height,requested,anchor,destination=anchor,{fullOrbit=false}={}){
 if(![width,height,base.c,base.cy,base.r,view.scale,view.x,view.y,requested,
      anchor?.x,anchor?.y,destination?.x,destination?.y].every(Number.isFinite)||width<=0||height<=0||base.r<=0||view.scale<=0)return view;
 const scale=clamp(requested,PLANET_ZOOM_MIN,PLANET_ZOOM_MAX);
 const {c,cy,r}=zoomedPlanetFrame(base,view,width,{orbitHeight:fullOrbit?height:0}),ratio=scale/view.scale;
 const cx=destination.x+(c-anchor.x)*ratio,sy=destination.y+(cy-anchor.y)*ratio;
 const nr=r*ratio,pad=height*.04;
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
