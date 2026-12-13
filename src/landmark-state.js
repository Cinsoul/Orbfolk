import {footingGroundHeight,landmarkFootingParts} from './landmark-footing.js';
import {BUILDING_COLOURS,BUILDING_STYLES,EMBEDDED_LANDMARKS,landmarkGroundPoint,landmarkArrival,landmarkTangentPoint,TAU as FULL_TURN} from './planet-construction.js';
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
// The brick does not run behind the projecting window fronts. Masonry
// is split into bands and piers so oblique views retain clear apertures.
function brickFront(x,w,top,colour,bays){
 const out=[], last=x+w;
 const add=(left,right,bottom,ceiling)=>{
  if(right-left>.01)out.push([left,bottom,1.10,right-left,ceiling-bottom,.60,colour,
    [1,...(left===x?[2]:[]),...(right===last?[3]:[])]]);
 };
 for(const [lo,hi] of [[.285,.735],[1.80,2.02],[2.62,top]])add(x,last,lo,hi);
 for(const [lo,hi,width] of [[.735,1.80,.82],[2.02,2.62,.87]]){
  let left=x;
  for(const bay of bays){add(left,bay,lo,hi);left=bay+width;}
  add(left,last,lo,hi);
 }
 return out;
}
export const landmarkExterior={
 bayes:[
  // Separate volumes let the center door sit in a true recess. Cream stone
  // frames use small voxels so the curved crown reads in the particle world.
  [-4.21,.285,-1.88,2.53,2.88,2.98,'#8d5940',[0,1,2,3]],
  [.24,.285,-1.79,4.01,2.61,2.89,'#996148',[0,1,2,3]],
  [-1.68,.285,-1.88,1.92,2.63,2.53,'#67483d',[0,1,2,3]],
  ...brickFront(-4.21,2.53,3.165,'#8d5940',[-3.86,-2.68]),
  ...brickFront(.24,4.01,2.895,'#996148',[.6,1.82,3.04]),
  [-1.79,2.11,.76,2.14,1.01,.95,'#9c6448'],
  [-4.31,3.165,-1.98,2.67,.19,3.74,'#c0a289'],
  [.17,2.895,-1.89,4.17,.19,3.65,'#b99a81'],
  [-1.72,3.12,-1.96,1.99,.16,3.18,'#b99b85'],
  [-4.25,.285,1.717,8.54,.25,.087,'#514742'],
  [-1.56,.285,.892,1.71,1.78,.054,'#272d30'],
  [-1.40,.32,.950,1.36,1.56,.042,'#627272'],
  [-.755,.30,1.00,.078,1.61,.045,'#3b4140'],
  // Piers, springers and a keystone rather than a surface-only arch decal.
  ...[-1.76,.10].map(x=>[x,.54,1.73,.20,1.25,.14,'#c0a38b']),
  [-1.66,1.72,1.73,.28,.25,.14,'#c7aa8d'],
  [.0,1.72,1.73,.28,.25,.14,'#c7aa8d'],
  [-1.49,1.94,1.73,.34,.20,.14,'#d3b79a'],
  [-.23,1.94,1.73,.34,.20,.14,'#d3b79a'],
  [-1.22,2.07,1.73,1.05,.17,.14,'#d3b79a'],
  [-.83,2.10,1.756,.22,.20,.135,'#e2c7a6'],
  [-1.66,.289,.98,1.88,.023,.93,'#b59b80'],
  // Repeated tall window bays distinguish Bayes from ESSEC's long glass band.
  ...[-3.86,-2.68,.6,1.82,3.04].flatMap(x=>[
    [x,.74,1.695,.82,1.05,.17,'#433a35'],
    [x+.09,.825,1.869,.64,.87,.026,'#71827f'],
    [x+.384,.82,1.899,.042,.90,.021,'#465452'],
    [x-.05,.684,1.704,.94,.058,.21,'#b39479'],
    [x,2.03,1.697,.87,.57,.165,'#543f35'],
    [x+.09,2.11,1.868,.67,.39,.022,'#798683'],
    [x-.043,2.64,1.704,.96,.065,.18,'#b39479']
  ]),
  ...[.61,1.86,2.89].flatMap((y,i)=>[-4.07,-3.51,-2.29,.32,1.42,2.65,3.82].map(x=>
    [x+(i%2)*.10,y,1.71,.38,.084,.030,i%2?'#a46c51':'#b3795a'])),
 ],
 essec:[
  // The canopy is a thin, continuous slab, not the top of the glazing box.
  // A setback between the glass and the edge leaves a real covered forecourt.
  // Segment the backing so one wide rear surface cannot occlude nearby
  // glazing under the canvas depth sort as the planet rotates.
  ...Array.from({length:12},(_,i)=>[-4.34+i*8.68/12,.24,-1.62,8.68/12,1.29,2.96,'#344549',[0,1,...(i===0?[2]:[]),...(i===11?[3]:[])]]),
  [-4.40,1.53,-1.72,8.80,.49,3.02,'#a9afab'],
  [-4.39,2.02,-1.68,8.78,.105,2.94,'#c9cec7'],
  [-4.72,1.52,-1.83,9.44,.17,4.26,'#efeee4'],
  [-4.73,1.49,2.394,9.46,.05,.05,'#fbf8ed'],
  [-4.61,1.495,1.55,9.22,.025,.78,'#c8c7bd'],
  // Reflective blue-grey panes and slender charcoal mullions stay flush.
  ...[-4.11,-3.13,-2.15,1.54,2.52,3.50].flatMap((x,i)=>[
    [x,.43,1.448,.75,.90,.016,i%2?'#596f75':'#647f84'],
    [x+.06,1.225,1.467,.63,.038,.018,'#829393']
  ]),
  ...[-4.19,-3.22,-2.24,-1.34,1.42,2.40,3.38,4.25].map(x=>[x,.30,1.471,.045,1.18,.031,'#344044']),
  [-1.08,.24,1.448,2.61,1.27,.022,'#252f31'],
  [-.94,.28,1.478,1.05,1.11,.031,'#768b8b'],
  [.18,.28,1.478,1.13,1.11,.031,'#7c9291'],
  [.14,.24,1.512,.058,1.25,.026,'#344044'],
  [-.96,1.395,1.493,2.29,.055,.071,'#cacdc2'],
  // Columns leave the central entry and two stairs clear.
  ...[-4.10,-2.64,2.96,4.16].map(x=>[x,.24,2.13,.13,1.28,.14,'#e1e0d6']),
  [-1.14,.247,1.46,2.76,.022,.71,'#d1cabe'],
  // A restrained tree on the outer side marks the approach, not the doorway.
  [-4.40,.24,1.59,.93,.17,.64,'#777a6b'],
  [-4.00,.41,1.85,.11,.64,.10,'#6f6960'],
  [-4.22,.89,1.72,.55,.33,.43,'#697c69'],
  [-4.11,1.18,1.77,.40,.24,.32,'#84907b'],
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
function solidPart([x,y,z,w,h,d,colour,faces]){
 return {colour,faces,points:[[0,0,0],[1,0,0],[1,1,0],[0,1,0],[0,0,1],[1,0,1],[1,1,1],[0,1,1]]
  .map(([u,v,q])=>[x+w*u,y+h*v,z+d*q])};
}
const RADIAL_STEPS=36;
function plazaFloor(part){
 // Bury the floor edge in the sphere. The visible top is a single level.
 const points=part.points.map(([x,y,z],i)=>[x,i===0||i===1||i===4||i===5?footingGroundHeight(x,z)-.028:y,z]);
 return {...part,points};
}
function plazaParts(spec){
 const parts=[],front=Math.PI/2,slot=FULL_TURN/RADIAL_STEPS;
 for(let i=0;i<RADIAL_STEPS;i++){
  const a=front+i*slot,b=a+slot;
  const paving='#666b67',mark=i<10||i>13?'#d9dfd4':paving;
  // Put the orbit stripe in the same plane as the floor, not on top of it.
  parts.push({...plazaFloor(ringPart(.008,1.44,a,b,0,.068,paving)),faces:[5]});
  parts.push({...plazaFloor(ringPart(1.44,1.73,a,b,0,.068,mark)),faces:[5]});
  parts.push({...plazaFloor(ringPart(1.73,spec.radius,a,b,0,.068,paving)),faces:[1,5]});
  // Keep a broad front opening and a second break through the rear seating.
  const inFront=i<=2||i>=RADIAL_STEPS-3, inRear=i>=15&&i<=20;
  if(!inFront&&!inRear){
   parts.push(ringPart(3.23,3.88,a+.026,b-.026,.066,.35,i%2?'#a5aaa2':'#adb2a9'));
   if(i%3===0)parts.push(ringPart(3.59,3.91,a+.027,b-.027,.349,.51,'#c4c8ba'));
  }
 }
 const threshold=plazaFloor(solidPart([-1.27,0,3.77,2.54,.062,2.01,'#8f958b']));
 const inlay=[
  [-1.101,.069,3.04,.08,.017,2.52,'#bbc1b3'],[1.021,.069,3.04,.08,.017,2.52,'#bbc1b3'],
  [-1.04,.069,4.30,2.08,.018,.105,'#c6ccbf'],[-1.04,.067,4.54,2.08,.018,.074,'#aeb7aa'],
  [-1.063,.072,-1.373,.39,.032,.39,'#e5d3a9']
 ];
 return [...parts,threshold,...inlay.map(solidPart)];
}
export function landmarkParts(id){
 const spec=EMBEDDED_LANDMARKS[id];
 if(!spec)return [];
 if(spec.radius)return plazaParts(spec);
 if(spec.obstacle)return landmarkFootingParts(spec).concat(landmarkExterior[id].map(solidPart));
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
 const rigid=Boolean(spec.obstacle);
 const coord=(x,y,z)=>rigid?landmarkTangentPoint(site,x,y,z):landmarkGroundPoint(site,x,y,z);
 const P=(x,y,z)=>globe.project(...coord(x,y,z));
 const root=P(0,0,0),surfaces=projectLandmark(id,([x,y,z])=>P(x,y,z));
 const hit=P(spec.door.x,spec.door.y,spec.door.z),outline=surfaces.flatMap(f=>f.poly);
 const bounds={left:Math.min(...outline.map(p=>p[0])),right:Math.max(...outline.map(p=>p[0])),top:Math.min(...outline.map(p=>p[1])),bottom:Math.max(...outline.map(p=>p[1]))};
 const support=spec.radius?[[0,0,-spec.radius],[-spec.radius,0,0],[spec.radius,0,0],[0,0,spec.radius]]:
  [[-spec.width,0,spec.back??-1.96],[spec.width,0,spec.back??-1.96],[-spec.width,0,spec.depth],[spec.width,0,spec.depth]];
 return {surfaces,bounds,hit:{left:hit[0],top:hit[1]},root,contact:[
  ...support.map(([x,y,z])=>coord(x,rigid?footingGroundHeight(x,z):y,z)),landmarkArrival(id)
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
 if(id==='bayes')return [-1,1].flatMap(side=>site.steps.flatMap(({end:outer,half:w},i)=>{
  const inner=i?site.steps[i-1].end:site.depth;
  return [0,1].map(j=>({x:site.door.x+side*(w+.39+j*.56),z:inner+(outer-inner)*(.28+j*.35),h:.43+i*.12+j*.11,kind:'grass'}));
 }));
 if(id==='arthera')return [{x:site.door.x-2.46,z:site.depth+.43,h:1.66,kind:'flower'}];
 return [];
}
export function landmarkGarden(globe,site,id,publicWork){
 const project=(x,y,z)=>globe.project(...(EMBEDDED_LANDMARKS[id]?.obstacle?landmarkTangentPoint(site,x,footingGroundHeight(x,z)+y,z):landmarkGroundPoint(site,x,y,z)));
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


// Keep the bright threshold in the hit area without using a worker's
// or resident's visual center as the tap point.
export function campusDoorTarget(door,obstacles,fits,preferred=door){
 const blocked=(p,centerOnly)=>obstacles.some(({x,y,halfWidth=22,halfHeight=22})=>
  Math.abs(p.x-x)<(centerOnly?22:halfWidth)+.5&&Math.abs(p.y-y)<(centerOnly?22:halfHeight)+.5);
 if(fits(preferred)&&!blocked(preferred,false)&&Math.max(Math.abs(preferred.x-door.x),Math.abs(preferred.y-door.y))<22)return preferred;
 // First keep the center outside all hit boxes. When a big desktop avatar
 // fills the area, the raised door can use its edge but must not cover its center.
 for(const centerOnly of [false,true]){
  let best=null,cost=Infinity;
  for(let dy=-21;dy<=21;dy+=3)for(let dx=-21;dx<=21;dx+=3){
   const p={x:door.x+dx,y:door.y+dy}, d=(p.x-preferred.x)**2+(p.y-preferred.y)**2;
   if(d>=cost||!fits(p)||blocked(p,centerOnly))continue;
   best=p;cost=d;
  }
  if(best)return best;
 }
 return null;
}
