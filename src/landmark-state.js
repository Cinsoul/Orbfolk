const TAU=2*Math.PI;
export function campusAnchor(angle,size,ridge){
 if(!Number.isFinite(angle)||!(size>0))return null;
 const longitude=((angle+Math.PI)%TAU+TAU)%TAU-Math.PI;
 if(Math.abs(longitude)>.93)return null;
 const x=size*(.278+.070*Math.sin(longitude));
 const y=ridge(x), probe=Math.max(4,size*.030);
 const left=ridge(x-probe),right=ridge(x+probe);
 if(![y,left,right].every(Number.isFinite))return null;
 // The leading corner of the base sits into the contour, not above it.
 const slope=Math.max(-37,Math.min(37,Math.atan2(right-left,2*probe)*180/Math.PI));
 return {x:100*x/size,y:200*(y+size*.006)/size,slope,ground:{x,y,probe}};
}
export function rememberSurface({turn,tilt,phase,spinning,resumeAt}){
 return {turn,tilt,phase,spinning,resumeAt};
}
export function returnToSurface(snapshot,now){
 return {...snapshot,resumeAt:snapshot.spinning?Math.max(snapshot.resumeAt,now+650):snapshot.resumeAt};
}
