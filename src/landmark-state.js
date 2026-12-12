import {BUILDING_COLOURS,BUILDING_STYLES,EMBEDDED_LANDMARKS,landmarkGroundPoint} from './planet-construction.js';
const TAU=2*Math.PI;
export function campusAnchor(angle,size,ridge){
 if(!Number.isFinite(angle)||!(size>0))return null;
 const longitude=((angle+Math.PI)%TAU+TAU)%TAU-Math.PI;
 if(Math.abs(longitude)>.93)return null;
 const x=size*(.278+.070*Math.sin(longitude));
 const y=ridge(x);
 if(!Number.isFinite(y))return null;
 return {ground:{x,y}};
}
export function rememberSurface({turn,tilt,phase,spinning,resumeAt}){
 return {turn,tilt,phase,spinning,resumeAt};
}
export function returnToSurface(snapshot,now){
 return {...snapshot,resumeAt:snapshot.spinning?Math.max(snapshot.resumeAt,now+650):snapshot.resumeAt};
}

// First create a continuous retaining surface. The lower edge is the measured
// render contour; the upper edge is the straight base the building stands on.
export function terrainFoundation(anchor,size,ridge,scale=1){
 const {x}=anchor.ground;
 const width=Math.min(size*.14,83)*scale;
 const half=width/2,stepCount=12;
 const contact=Array.from({length:stepCount+1},(_,i)=>{
  const px=x+half*(2*i/stepCount-1);
  return [px,ridge(px)];
 });
 if(!contact.every(([,y])=>Number.isFinite(y)))return null;
 const clearance=Math.max(2,size*.006);
 // Use the highest terrain point across the footprint for a level deck.
 // Only the retaining skirt follows the curve; never shear the building.
 const deckY=Math.min(...contact.map(([,y])=>y))-clearance;
 return {width,originX:x,deckY,
  deck:[[contact[0][0],deckY],[contact.at(-1)[0],deckY]],
  contact,overlap:Math.max(.7,size*.0018)};
}

export function drawCampusOnTerrain(ctx,foundation,id="bayes",view={}){
 const {width,originX,deckY,deck,contact,overlap}=foundation;
 const unit=width/88;
 const pos=(u,dy)=>{
  const dx=u*unit*(view.mirror?-1:1);
  return [originX+dx,deckY+dy*unit];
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
 if(view.building){
   const b=view.building,style=BUILDING_STYLES[b.style],wide=(b.style==='campus'||b.style==='gallery')?36:b.style==='tower'?23:31;
   const h=b.floors*8+6, left=-wide,right=wide-11,side=12;
   poly(wall([[left,0],[right,0],[right,-h],[left,-h]]),BUILDING_COLOURS[b.colour]??style.wall,'#232427');
   poly(wall([[right,0],[right+side,-7],[right+side,-h-7],[right,-h]]),'#434348');
   poly(wall([[left,-h],[right,-h],[right+side,-h-7],[left+side,-h-7]]),style.roof);
   if(b.style==='gallery'){
    poly(wall([[left+3,-1],[right-3,-1],[right-3,-9],[left+3,-9]]),'#242d2b');
    for(const x of [left+7,left+20,left+33,left+46]){
      poly(wall([[x,-2],[x+10,-2],[x+10,-8],[x,-8]]),style.glass);
      poly(wall([[x+3,-4],[x+7,-4],[x+7,-6],[x+3,-6]]),'#a77b58');
    }
    poly(wall([[left-2,-9],[right+2,-9],[right+2,-11],[left-2,-11]]),style.roof);
   }
   if(b.style==='campus'){
    poly(wall([[-12,0],[13,0],[13,-8],[-12,-8]]),'#3e4549');
    poly(wall([[-15,-8],[16,-8],[16,-10],[-15,-10]]),style.roof);
    for(const x of [-12,-2,8])poly(wall([[x,0],[x+2,0],[x+2,-9],[x,-9]]),'#d9d3c6');
   }
   if(b.style==='studio'){
    poly(wall([[-17,0],[14,0],[14,-8],[-17,-8]]),'#322c28');
    for(const y of [-6,-4,-2])poly(wall([[-15,y],[12,y],[12,y+1],[-15,y+1]]),style.glass);
   }
   for(let floor=['gallery','campus','studio'].includes(b.style)?1:0;floor<b.floors;floor++){
    const y=-4-floor*8;
    for(let i=0;i<4;i++){const x=left+4+i*(right-left-6)/4;
     poly(wall([[x,y],[x+5,y],[x+5,y-4],[x,y-4]]),style.glass);}
   }
   if(view.privateDoor){
    poly(wall([[-3,0],[3,0],[3,-7],[-3,-7]]),'#292724');
    poly(wall([[-1.4,0],[1.4,0],[1.4,-5],[-1.4,-5]]),'#f3d19b');
   }
  }else if(id==='particle-lab'){
   poly(wall([[-38,0],[30,0],[30,-17],[-38,-17]]),'#4c555a','#252b2d');
   poly(wall([[30,0],[42,-8],[42,-25],[30,-17]]),'#30393e');
   poly(wall([[-38,-17],[30,-17],[42,-25],[-26,-25]]),'#acbabd');
   poly(wall([[-31,-14],[23,-14],[23,-4],[-31,-4]]),'#718b8f');
   for(const u of [-29,-12,5,22])poly(wall([[u,-14],[u+1.5,-14],[u+1.5,-4],[u,-4]]),'#e0e5e2');
   poly(wall([[-11,-23],[12,-23],[12,-29],[-11,-29]]),'#d5dddc','#6b7c7c');
 }else{
 // Drysdale's long brick and concrete front; the ground-storey glazing is a separate strip.
 poly(wall([[-34,0],[23,0],[23,-32],[-34,-32]]),'#8e6049','#5d4335');
 poly(wall([[23,0],[39,-8],[39,-40],[23,-32]]),'#624939','#4d3d32');
 poly(wall([[-34,-32],[23,-32],[39,-40],[-18,-40]]),'#b69c79','#8d745c');
 poly(wall([[-34,-17],[23,-17],[39,-25],[39,-28],[23,-20],[-34,-20]]),'#c2ad8f');
 poly(wall([[-31,-15],[20,-15],[20,-4],[-31,-4]]),'#58706b');
 for(let i=0;i<5;i++){
   const x=-28+i*9;
   poly(wall([[x,-15],[x+1.5,-15],[x+1.5,-4],[x,-4]]),'#d3b790');
 }
 }
 ctx.restore();
 return {left:originX,top:deckY-width*(view.building?.floors??2)*.125};
}

// Lightweight solid meshes. The wide campus canopy and tall recessed
// workshop doorway are silhouettes, rather than decoration on one shared box.
export const landmarkExterior={
 essec:[
  [-4.38,.24,-1.64,8.76,2.24,2.84,'#b9b9b0'],
  [-4.46,2.34,-1.72,8.92,.22,3.02,'#d6d7cf'],
  [-4.30,.32,.97,8.60,1.36,.245,'#404c52'],
  ...[-3.95,-2.72,-1.49,1.4,2.63,3.86].map(x=>[x,.47,1.22,.98,.89,.09,'#65777b']),
  [-1.12,.24,1.24,2.24,1.40,.16,'#303c42'],
  [-.84,.35,1.41,1.68,1.18,.085,'#8c9d98'],
  [-.05,.35,1.50,.10,1.18,.045,'#37444b'],
  ...[-4.08,-1.54,1.45,3.98].map(x=>[x,.24,1.94,.14,1.34,.14,'#e5e3d8']),
  [-4.62,1.53,1.10,9.24,.23,1.12,'#eeeee1'],
  [-4.49,1.42,2.17,8.98,.11,.072,'#b5b4a7'],
 ],
 arthera:[
  [-3.52,.24,-1.55,2.02,2.70,3.45,'#41474b'],
  [.29,.24,-1.55,3.12,2.26,3.45,'#454b50'],
  [-1.52,.24,-1.55,1.83,2.81,2.96,'#30373c'],
  [-3.66,2.84,-1.71,2.18,.28,3.75,'#737779'],
  [.26,2.40,-1.72,3.30,.26,3.77,'#767c7c'],
  [-1.67,2.90,-1.72,2.06,.23,3.17,'#8c8c84'],
  [-1.54,.24,1.40,1.83,2.06,.19,'#d6a367'],
  [-1.38,.24,1.61,1.51,1.85,.16,'#694c38'],
  [-1.20,.24,1.78,1.14,1.68,.08,'#e8b778'],
  [-1.52,2.30,1.46,1.88,.13,.65,'#e5b984'],
  [1.0,.91,1.90,1.55,.59,.12,'#a58057'],
  [1.09,1.03,2.03,1.37,.30,.075,'#d6a46a'],
  [1.78,.90,2.12,.085,.60,.04,'#4b4037'],
 ],
};
const solidFaces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];
const fillShade=(c,k)=>'#'+c.slice(1).match(/../g).map(x=>Math.round(parseInt(x,16)*k).toString(16).padStart(2,'0')).join('');
export function sphericalLandmarkGeometry(globe,site,id){
 const spec=EMBEDDED_LANDMARKS[id];
 if(!spec)return null;
 const root=globe.project(...landmarkGroundPoint(site,0,0,0));
 const coord=(x,y,z)=>landmarkGroundPoint(site,x,y,z);
 const P=(x,y,z)=>globe.project(...coord(x,y,z));
 const surfaces=[];
 function block(x,y,z,w,h,d,colour){
  const points=[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]].map(([u,v,q])=>P(x+w*u,y+h*v,z+d*q));
  for(const [i,face] of solidFaces.entries()){
   const poly=face.map(j=>points[j]),[a,b,c]=poly;
   if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>=0)continue;
   surfaces.push({poly,colour:fillShade(colour,[.62,1,.74,.82,.58,1][i]),depth:poly.reduce((sum,p)=>sum+p[2],0)/4});
  }
 }
 // Slight overlap below radius one closes antialias gaps. The top of each
 // stair is radial, so the last riser meets the sphere instead of hovering.
 block(-spec.width,-.04,-1.96,spec.width*2,.28,spec.depth+1.96,spec.colour);
 let start=spec.depth;
 spec.steps.forEach((end,i)=>{
  const w=1.38+i*.24;
  block(spec.door.x-w,-.032,start,w*2,[.215,.141,.074][i],end-start,spec.colour);
  start=end;
 });
 landmarkExterior[id].forEach(args=>block(...args));
 surfaces.sort((a,b)=>a.depth-b.depth);
 const hit=P(spec.door.x,spec.door.y,spec.door.z);
 const outline=surfaces.flatMap(f=>f.poly);
 const bounds={left:Math.min(...outline.map(p=>p[0])),right:Math.max(...outline.map(p=>p[0])),top:Math.min(...outline.map(p=>p[1])),bottom:Math.max(...outline.map(p=>p[1]))};
 return {surfaces,bounds,hit:{left:hit[0],top:hit[1]},root,contact:[
  coord(-spec.width,0,-1.96),coord(spec.width,0,-1.96),coord(-spec.width,0,spec.depth),coord(spec.width,0,spec.depth),
  coord(spec.door.x,0,spec.arrival)
 ]};
}
export function paintSphericalLandmark(ctx,{surfaces}){
 for(const {poly,colour} of surfaces){
  ctx.beginPath();poly.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.fillStyle=colour;ctx.fill();
  // A matching hairline closes seams on subpixel mobile rendering.
  ctx.lineWidth=.34;ctx.strokeStyle=colour;ctx.stroke();
 }
}
