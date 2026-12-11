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
 return {x:100*x/size,y:200*(y+size*.006)/size,slope,ground:{x,y,probe,slope}};
}
export function rememberSurface({turn,tilt,phase,spinning,resumeAt}){
 return {turn,tilt,phase,spinning,resumeAt};
}
export function returnToSurface(snapshot,now){
 return {...snapshot,resumeAt:snapshot.spinning?Math.max(snapshot.resumeAt,now+650):snapshot.resumeAt};
}

// First create a continuous retaining surface. The lower edge is the measured
// render contour; the upper edge is the straight base the building stands on.
export function terrainFoundation(anchor,size,ridge){
 const {x,y,slope}=anchor.ground;
 const width=Math.min(size*.14,83);
 const half=width/2,stepCount=12;
 const tangent=Math.tan(slope*Math.PI/180);
 const samples=Array.from({length:stepCount+1},(_,i)=>{
  const dx=half*(2*i/stepCount-1),px=x+dx;
  return {x:px,y:ridge(px),ideal:y+tangent*dx};
 });
 if(!samples.every(p=>Number.isFinite(p.y)))return null;
 const clearance=Math.max(2,size*.006);
 const lift=Math.max(0,...samples.map(p=>p.ideal-p.y))+clearance;
 const baseline=dx=>y+tangent*dx-lift;
 return {width,originX:x,baseline,
  deck:samples.map(p=>[p.x,baseline(p.x-x)]),
  contact:samples.map(p=>[p.x,p.y]),
  overlap:Math.max(.7,size*.0018)};
}

export function drawCampusOnTerrain(ctx,foundation){
 const {width,originX,baseline,deck,contact,overlap}=foundation;
 const unit=width/88;
 const pos=(u,dy)=>{
  const dx=u*unit;
  return [originX+dx,baseline(dx)+dy*unit];
 };
 function poly(points,fill,stroke=null){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=Math.max(.65,unit*.9);ctx.stroke();}
 }
 const wall=points=>points.map(([u,v])=>pos(u,v));
 ctx.save();
 // The whole bottom follows the contour and intentionally overlaps it a little
 // so canvased strokes cannot leave an antialiased black seam.
 poly([...deck,...contact.slice().reverse().map(([x,y])=>[x,y+overlap])],'#544639');
 ctx.beginPath();contact.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineWidth=Math.max(.8,unit);ctx.strokeStyle='#a89477';ctx.stroke();
 poly(wall([[-43,0],[26,0],[44,-9],[-25,-9]]),'#7e6851');
 // Drysdale's long brick and concrete front; the ground-storey glazing is a separate strip.
 poly(wall([[-34,-2],[23,-2],[23,-32],[-34,-32]]),'#8e6049','#5d4335');
 poly(wall([[23,-2],[39,-10],[39,-40],[23,-32]]),'#624939','#4d3d32');
 poly(wall([[-34,-32],[23,-32],[39,-40],[-18,-40]]),'#b69c79','#8d745c');
 poly(wall([[-34,-17],[23,-17],[39,-25],[39,-28],[23,-20],[-34,-20]]),'#c2ad8f');
 poly(wall([[-31,-15],[20,-15],[20,-4],[-31,-4]]),'#58706b');
 for(let i=0;i<5;i++){
   const x=-28+i*9;
   poly(wall([[x,-15],[x+1.5,-15],[x+1.5,-4],[x,-4]]),'#d3b790');
 }
 ctx.restore();
 return {left:originX,top:baseline(0)-width*.25};
}
