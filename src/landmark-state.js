import {BUILDING_COLOURS,BUILDING_STYLES,EMBEDDED_LANDMARKS,landmarkGroundPoint,landmarkArrival,workshopPoint,workshopGroundHeight,TAU as FULL_TURN} from './planet-construction.js';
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
 }
 ctx.restore();
 return {left:originX,top:deckY-width*(view.building?.floors??2)*.125};
}

// Lightweight solid meshes. The wide campus canopy and tall recessed
// workshop doorway are silhouettes, rather than decoration on one shared box.
export const landmarkExterior={
 bayes:[
  [-4.04,.25,-1.76,8.08,2.82,3.44,'#885d49'],
  [-4.18,2.98,-1.88,8.36,.24,3.67,'#ae9d84'],
  [-4.20,1.70,-1.82,8.4,.23,3.64,'#b6a48b'],
  ...[2.02,2.31,2.60,2.88].flatMap((y,row)=>Array.from({length:8},(_,i)=>
    [-3.95+i*.92+(row%2)*.28,y,1.684,.69,.13,.032,row%2?'#986952':'#a2775e'])),
  [-3.92,.53,1.689,7.84,1.10,.054,'#414747'],
  ...[-3.64,-2.75,-.32,.64,1.60,2.56,3.48].map(x=>[x,.64,1.75,.64,.80,.035,'#768785']),
  [-2.25,.25,1.75,1.66,1.38,.085,'#45352d'],
  [-1.98,.26,1.842,1.12,1.23,.028,'#7e8378'],
  [-1.48,.25,1.871,.08,1.24,.025,'#c6b291'],
  [-2.36,1.58,1.70,1.88,.15,.36,'#b6a488'],
 ],
 essec:[
  // A continuous lower glazing volume, set back behind the solid canopy.
  // The panels and mullions are divisions of the wall, not free-standing plates.
  [-4.32,.24,-1.64,8.64,1.29,2.92,'#46565a'],
  [-4.38,1.53,-1.64,8.76,.88,2.98,'#b9b9b0'],
  [-4.46,2.34,-1.72,8.92,.22,3.10,'#d6d7cf'],
  ...[-3.96,-2.70,-1.44,1.28,2.54,3.80].map(x=>[x,.53,1.281,.55,.76,.019,'#65787b']),
  [-.96,.25,1.28,1.92,1.20,.045,'#899c99'],
  [-.05,.25,1.327,.10,1.20,.024,'#37444b'],
  ...[-4.07,-1.54,1.45,3.97].map(x=>[x,.24,1.91,.15,1.32,.16,'#e5e3d8']),
  [-4.62,1.53,1.11,9.24,.22,1.12,'#eeeee1'],
  [-4.62,1.47,2.189,9.24,.06,.045,'#bfc0b6'],
 ],
 arthera:[
  // Deep left bay and low right annex; the entry is physically recessed
  // between them rather than drawn on a solid front wall.
  [-3.62,.24,-1.92,2.04,2.79,3.68,'#48484a'],
  [.30,.24,-1.76,3.19,2.22,3.56,'#484e51'],
  [-1.58,.24,-1.92,1.88,2.65,3.18,'#36393b'],
  [-3.74,3.01,-2.05,2.27,.20,3.92,'#797671'],
  [-3.66,3.21,-1.95,1.93,.11,3.62,'#8f8a81'],
  [.18,2.43,-1.87,3.43,.20,3.84,'#787c7c'],
  [-1.66,2.72,-2.01,2.03,.19,3.64,'#8e8780'],
  // Shadow reveal, jambs and an inset glazed door.
  [-1.56,.24,1.263,1.84,2.03,.024,'#242222'],
  [-1.53,.24,1.286,.16,2.01,.09,'#8e7358'],
  [.10,.24,1.286,.16,2.01,.09,'#8e7358'],
  [-1.37,.27,1.294,1.47,1.78,.035,'#62472f'],
  [-1.27,.61,1.33,.59,1.32,.026,'#d6a064'],
  [-.58,.61,1.33,.59,1.32,.026,'#ecbd83'],
  [-1.66,2.26,1.55,2.04,.16,.62,'#9a7956'],
  [-1.29,2.23,1.91,1.30,.03,.13,'#f3cb8e'],
  [-1.48,.241,1.32,1.68,.035,.75,'#aa8968'],
  // Fenestration sits flush to each distinct building mass.
  [-3.42,.83,1.759,1.57,1.02,.041,'#292e30'],
  ...[-3.33,-2.81,-2.29].map(x=>[x,.94,1.802,.40,.78,.028,'#95816b']),
  [.62,.83,1.799,2.51,.79,.045,'#303638'],
  ...[.72,1.54,2.36].map(x=>[x,.96,1.847,.66,.48,.026,'#bb946a']),
  [3.49,.92,-1.20,.029,.72,2.12,'#33393a'],
  ...[-1.09,-.43,.23].map(z=>[3.52,1.02,z,.018,.49,.49,'#838079']),
  [-3.36,1.16,-1.951,1.49,.78,.036,'#625e54'],
  [1.04,.96,-1.79,1.78,.60,.031,'#62665f'],

 ],
};
const solidFaces=[[0,3,2,1],[4,5,6,7],[0,4,7,3],[1,2,6,5],[0,1,5,4],[3,7,6,2]];
const fillShade=(c,k)=>'#'+c.slice(1).match(/../g).map(x=>Math.round(parseInt(x,16)*k).toString(16).padStart(2,'0')).join('');
const circle=(radius,angle,y)=>[radius*Math.cos(angle),y,radius*Math.sin(angle)];
function ringPart(r1,r2,a,b,bottom,top,colour){
 [a,b]=[b,a]; // Keep the same outward winding as rectangular solids.
 return {colour,points:[circle(r1,a,bottom),circle(r1,b,bottom),circle(r1,b,top),circle(r1,a,top),
  circle(r2,a,bottom),circle(r2,b,bottom),circle(r2,b,top),circle(r2,a,top)]};
}
function solidPart([x,y,z,w,h,d,colour]){
 return {colour,points:[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]]
  .map(([u,v,q])=>[x+w*u,y+h*v,z+d*q])};
}
const RADIAL_STEPS=20;
function plazaParts(spec){
 const parts=[], gap=Math.PI/2, slot=FULL_TURN/RADIAL_STEPS;
 for(let i=0;i<RADIAL_STEPS;i++){
  const a=gap+i*slot,b=a+slot;
  // The ground stays walkable and unroofed. A wide interruption in the
  // outer bench ring reveals the threshold instead of implying a closed room.
  parts.push(ringPart(.012,spec.radius,a,b,-.034,.135,i%2?'#636962':'#717c75'));
  if(i===0||i===RADIAL_STEPS-1)continue;
  parts.push(ringPart(2.66,3.26,a+.037,b-.037,.135,.51,'#9aa69e'));
  if(i%4===2)parts.push(ringPart(2.80,3.12,a+.071,b-.071,.51,.89,'#d1d9cf'));
 }
 const extra=[
  [-.83,-.034,2.86,1.66,.119,.63,'#aab3a8'],
  [-1.02,-.032,3.40,2.04,.074,.25,'#8b968a'],
  [-.66,.135,-.67,1.32,.14,1.34,'#a4afa3'],
  [-.49,.28,-.47,.98,.29,.94,'#454e4a']
 ];
 return parts.concat(extra.map(solidPart));
}
// Segmented solid retaining walls have a flat upper edge and an embedded
// lower edge. A small overlap hides the seam without bending the building.
function workshopTerrace(x0,x1,z0,z1,top,colour,segments=1){
 const parts=[];
 for(let i=0;i<segments;i++)for(let j=0;j<segments;j++){
  const x=x0+(x1-x0)*i/segments, x2=x0+(x1-x0)*(i+1)/segments;
  const z=z0+(z1-z0)*j/segments, z2=z0+(z1-z0)*(j+1)/segments;
  const part=solidPart([x,0,z,x2-x,top,z2-z,colour]);
  part.points=part.points.map(([a,y,b])=>[a,y===0?workshopGroundHeight(a,b)-.032:y,b]);
  // Face 1 is the front wall, face 3 is the right wall, face 5 is the deck.
  part.faces=[5,...(j===0?[0]:[]),...(j===segments-1?[1]:[]),...(i===0?[2]:[]),...(i===segments-1?[3]:[])];
  parts.push(part);
 }
 return parts;
}
function workshopParts(spec){
 const stairs=spec.steps.flatMap((end,i)=>{
  const start=i?spec.steps[i-1]:spec.depth,w=1.22+i*.22;
  return workshopTerrace(spec.door.x-w,spec.door.x+w,start,end,[.170,.084,.010][i],
    ['#94816c','#877565','#74675b'][i],2);
 });
 const apron=workshopTerrace(spec.door.x-1.66,spec.door.x+1.66,spec.steps.at(-1),spec.arrival+.24,-.04,'#5e564b',2);
 return [
  ...workshopTerrace(-spec.width,spec.width,spec.back,spec.depth,.24,spec.colour,4),
  ...apron,...stairs,...landmarkExterior.arthera.map(solidPart)
 ];
}
export function landmarkParts(id){
 const spec=EMBEDDED_LANDMARKS[id];
 if(!spec)return [];
 if(spec.radius)return plazaParts(spec);
 if(id==='arthera')return workshopParts(spec);
 const back=spec.back??-1.96;
 const input=[[-spec.width,-.04,back,spec.width*2,.28,spec.depth-back,spec.colour]];
 let start=spec.depth;
 spec.steps.forEach((end,i)=>{
  const w=(id==='bayes'?1.11:1.38)+i*.24;
  input.push([spec.door.x-w,-.032,start,w*2,[.215,.141,.074][i],end-start,spec.colour]);
  start=end;
 });
 return input.concat(landmarkExterior[id]).map(solidPart);
}
const exteriorParts=Object.fromEntries(Object.keys(EMBEDDED_LANDMARKS).map(id=>[id,landmarkParts(id)]));
export function projectLandmark(id,project){
 const surfaces=[];
 for(const part of exteriorParts[id]??[]){
  const points=part.points.map(project);
  for(const i of part.faces??solidFaces.keys()){
   const face=solidFaces[i];
   const poly=face.map(j=>points[j]),[a,b,c]=poly;
   if((b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0])>=0)continue;
   surfaces.push({poly,colour:fillShade(part.colour,[.62,1,.74,.82,.58,1][i]),depth:poly.reduce((sum,p)=>sum+p[2],0)/4});
  }
 }
 return surfaces.sort((a,b)=>a.depth-b.depth);
}
export function sphericalLandmarkGeometry(globe,site,id){
 const spec=EMBEDDED_LANDMARKS[id];
 if(!spec)return null;
 const rigid=id==='arthera';
 const coord=(x,y,z)=>rigid?workshopPoint(site,x,y,z):landmarkGroundPoint(site,x,y,z);
 const P=(x,y,z)=>globe.project(...coord(x,y,z));
 const root=P(0,0,0),surfaces=projectLandmark(id,([x,y,z])=>P(x,y,z));
 const hit=P(spec.door.x,spec.door.y,spec.door.z),outline=surfaces.flatMap(f=>f.poly);
 const bounds={left:Math.min(...outline.map(p=>p[0])),right:Math.max(...outline.map(p=>p[0])),top:Math.min(...outline.map(p=>p[1])),bottom:Math.max(...outline.map(p=>p[1]))};
 const support=spec.radius?[[0,0,-spec.radius],[-spec.radius,0,0],[spec.radius,0,0],[0,0,spec.radius]]:
  [[-spec.width,0,spec.back??-1.96],[spec.width,0,spec.back??-1.96],[-spec.width,0,spec.depth],[spec.width,0,spec.depth]];
 return {surfaces,bounds,hit:{left:hit[0],top:hit[1]},root,contact:[
  ...support.map(([x,y,z])=>coord(x,rigid?workshopGroundHeight(x,z):y,z)),landmarkArrival(id)
 ]};
}
export function paintSphericalLandmark(ctx,{surfaces}){
 for(const {poly,colour} of surfaces){
  ctx.beginPath();poly.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));
  ctx.closePath();ctx.fillStyle=colour;ctx.fill();
  ctx.lineWidth=.34;ctx.strokeStyle=colour;ctx.stroke();
 }
}

// Landscape points use the building's local tangent frame. Their roots stay
// on the sphere, leaving the steps and the actual entrance unobstructed.
export function entrancePlanting(id){
 const site=EMBEDDED_LANDMARKS[id];
 if(id==='bayes')return [-1,1].flatMap(side=>site.steps.flatMap((outer,i)=>{
  const inner=i?site.steps[i-1]:site.depth,w=1.11+i*.24;
  return [0,1].map(j=>({x:site.door.x+side*(w+.39+j*.56),z:inner+(outer-inner)*(.28+j*.35),h:.43+i*.12+j*.11,kind:'grass'}));
 }));
 if(id==='arthera')return [{x:site.door.x-2.46,z:site.depth+.43,h:1.66,kind:'flower'}];
 return [];
}
export function landmarkGarden(globe,site,id,publicWork){
 const project=(x,y,z)=>globe.project(...(id==='arthera'?workshopPoint(site,x,workshopGroundHeight(x,z)+y,z):landmarkGroundPoint(site,x,y,z)));
 const strokes=[];let flower=null;
 for(const p of entrancePlanting(id)){
  if(p.kind==='flower'&&!publicWork)continue;
  const {x,z,h,kind}=p,root=project(x,0,z);
  if(root[2]<.045)continue;
  const leaf=(points,colour)=>strokes.push({points:points.map(([a,b,c])=>project(x+a,b,z+c)),colour});
  if(kind==='flower'){
   leaf([[-.60,.06,-.40],[.60,.06,-.40],[.60,.06,.40],[-.60,.06,.40]],'#84786a');
   leaf([[-.60,0,.40],[.60,0,.40],[.60,.06,.40],[-.60,.06,.40]],'#514b42');
  }
  leaf([[-.18,0,0],[.15,0,0],[.33,h*.78,.10],[.12,h*.55,.08]],'#626e50');
  leaf([[.08,0,0],[-.23,0,0],[-.53,h*.69,-.20],[-.36,h*.58,-.14]],'#869077');
  leaf([[-.08,0,0],[.11,0,0],[.06,h,-.07],[-.09,h*.82,0]],'#9aa38b');
  if(kind==='flower'){
   const point=project(x,h,z);
   flower={x:point[0],y:point[1],depth:point[2],root,work:publicWork};
  }
 }
 return {strokes,flower};
}
export function paintLandmarkGarden(ctx,{strokes,flower},scale){
 for(const {points,colour} of strokes){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
  ctx.fillStyle=colour;ctx.fill();
 }
 if(flower){
  const d=Math.max(1.55,scale*.53);
  for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1]]){
   ctx.fillStyle='#ddd9bb';ctx.fillRect(flower.x+dx*d-d*.48,flower.y+dy*d-d*.48,d*.96,d*.96);
  }
  ctx.fillStyle='#8d703f';ctx.fillRect(flower.x-d*.40,flower.y-d*.40,d*.8,d*.8);
 }
}

// Split two 44 px hit boxes away from each other, while keeping each
// visible feature inside its own target. The mesh does not move.
export function adjacentGardenTargets(flower,door){
 if(!flower||!door)return null;
 const first={x:door.left,y:door.top},second={x:flower.x,y:flower.y};
 const dx=second.x-first.x,dy=second.y-first.y;
 const axis=Math.abs(dx)>=Math.abs(dy)?'x':'y',delta=second[axis]-first[axis];
 if(Math.abs(delta)<9)return null;
 const shift=Math.max(0,(44.5-Math.abs(delta))/2)*Math.sign(delta);
 first[axis]-=shift;second[axis]+=shift;
 return {door:first,flower:second};
}

// Keep the actual doorway inside its target, but don't put that target over
// the character's center or the neighboring flower's activation point.
export function workshopDoorTarget(door,preferred,avatar,flower,fits){
 if(!door)return null;
 const covers=(a,b)=>b&&Math.abs(a.x-b.x)<22&&Math.abs(a.y-b.y)<22;
 if(!avatar||!covers(preferred,avatar)&&!covers(avatar,preferred))return preferred;
 let best=null,cost=Infinity;
 for(let dy=-20;dy<=20;dy+=2)for(let dx=-20;dx<=20;dx+=2){
  const p={x:door.x+dx,y:door.y+dy};
  if(!fits(p)||covers(p,avatar)||covers(p,flower))continue;
  const next=Math.hypot(dx,dy);
  if(next<cost){best=p;cost=next;}
 }
 return best;
}
