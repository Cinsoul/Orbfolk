import {footingGroundHeight,landmarkFootingParts} from './landmark-footing.js';
import {STARTER_BUILDINGS,EMBEDDED_LANDMARKS,landmarkGroundPoint,landmarkTangentPoint,worldPoint} from './planet-construction.js';
import {landmarkParts} from './landmark-state.js';
import {founderFootprints,routeAroundBuildings} from './surface-navigation.js';

const dot=(a,b)=>a.reduce((sum,x,i)=>sum+x*b[i],0);
const unit=v=>v.map(x=>x/Math.hypot(...v));
const mix=(a,b,t)=>a.map((x,i)=>x+(b[i]-x)*t);
const cross=([x,y,z],[a,b,c])=>[y*c-z*b,z*a-x*c,x*b-y*a];
const arc=(a,b)=>Math.acos(Math.max(-1,Math.min(1,dot(a,b))));

// Both ends begin just inside the existing raised landing caps. The rest
// of the trail uses the same collision-aware great-circle route as a walker.
export const PARTICLE_TRAIL_START=landmarkGroundPoint(STARTER_BUILDINGS.arthera,-.64,0,4.49);
export const PARTICLE_TRAIL_END=landmarkGroundPoint(STARTER_BUILDINGS['particle-lab'],0,0,5.67);
const lots=founderFootprints();
const route=routeAroundBuildings(PARTICLE_TRAIL_START,PARTICLE_TRAIL_END,lots);
export const PARTICLE_TRAIL=route?[PARTICLE_TRAIL_START,...route]:[];

function buildTrail(line){
 const length=line.length-1;
 const points=line.slice(0,-1).flatMap((p,i)=>{
   const q=line[i+1],n=Math.max(2,Math.ceil(arc(p,q)/.035));
   return Array.from({length:n},(_,j)=>unit(mix(p,q,j/n)));
 });
 if(!length)return [];
 points.push(line.at(-1));
 return points.map((p,i)=>{
   const before=points[Math.max(0,i-1)],after=points[Math.min(points.length-1,i+1)];
   const side=unit(cross(p,after.map((x,j)=>x-before[j])));
   const clearance=Math.min(...lots.map(l=>arc(l.center,p)-l.radius));
   // Narrow next to a corner of a building, widen on open ground.
   const t=i/(points.length-1);
   const half=Math.max(.006,Math.min(.019+.006*Math.sin(11*t+.4)+.003*Math.cos(25*t),clearance*.63));
   return {p,side,half};
 });
}
const sections=buildTrail(PARTICLE_TRAIL);
const surface=({p,side,half},v,scale)=>unit(p.map((x,j)=>x+side[j]*v*half*scale));

// Route material becomes loose granules as it moves away from the
// entrances. Stable world-space samples keep the trail attached as it turns.
const noise=(n,salt)=>{const v=Math.sin((n+1)*12.9898+salt*78.233)*43758.5453;return v-Math.floor(v);};
const grainTone=[['#f0eee0','#d5dedc'],['#b5ae96','#abb4a2']];
function pathGrains(line,kind){
 const max=line.length-1;
 if(max<1)return [];
 const grains=[];
 for(let i=0;i<max;i++)for(let j=0;j<(kind===0?20:9);j++){
  const k=i*13+j,n=i+noise(k,1),t=n/max,sign=noise(k,2)<.5?-1:1;
  const spread=(.10+3.04*noise(k,3)**1.70)*(kind===0?1.12:1.18);
  const along=sign*spread+.19*Math.sin(t*37);
  const point=unit(mix(surface(line[i],along,1),surface(line[i+1],along,1),n-i));
  const fade=Math.max(.10,1-spread/4.15);
  grains.push({point,size:.34+.91*noise(k,4),strength:Math.min(.99,fade*(.49+.71*noise(k,5))),
    tone:t<.56?grainTone[kind][0]:grainTone[kind][1]});
 }
 return grains;
}
const clustered=(t,key,kind)=>{
 const end=Math.pow(Math.abs(2*t-1),2);
 const island=(.5+.5*Math.sin(t*(kind===0?23:29)+.78))**2;
 return noise(key,8)<Math.min(.97,end*.83+island*.66+(kind===0?.21:.17));
};

// Pavers share one solid bedding plane. Joints change the colour, not the
// height; no hole between stones and no painted lane down the middle.
const sectionMax=sections.length-1;
function pavingPoint(n,u){
 const i=Math.floor(n),q=sections[i],next=sections[Math.min(i+1,sectionMax)];
 const direction=unit(mix(surface(q,u,1.12,false),surface(next,u,1.12,false),n-i));
 const t=n/sectionMax;
 const taper=Math.min(1,t*13,(1-t)*13);
 const radius=1+.0024*taper*(1-.22*Math.abs(u)**6);
 return direction.map(x=>x*radius);
}
const pavingQuad=(start,end,a,b)=>[
 pavingPoint(start,a),pavingPoint(end,a),pavingPoint(end,b),pavingPoint(start,b)
];
const roadbed=sections.slice(0,-1).map((s,i)=>pavingQuad(i,i+1,-1,1));
const surfacesByColor=new Map();
function tile(quad,color){
 if(!surfacesByColor.has(color))surfacesByColor.set(color,[]);
 surfacesByColor.get(color).push(quad);
}
// Install the selected dust path. The walkable bed continues between
// the thresholds, but only the first and last sections show stone.
const STONE_THRESHOLD_FRACTION=.11;
for(let i=0;i<sectionMax;i++){
 const t=(i+.5)/sectionMax;
 if(t>STONE_THRESHOLD_FRACTION&&t<1-STONE_THRESHOLD_FRACTION)continue;
 tile([pavingPoint(i+.06,-.70),pavingPoint(i+.89,-.66),
  pavingPoint(i+.94,.74),pavingPoint(i+.22,.63)],i%2?'#838280':'#747774');
}
export const PARTICLE_PAVEMENT={
 bed:roadbed,
 layers:Array.from(surfacesByColor,([color,quads])=>({color,quads}))
};

// Sections begin inside the original landing edge and die into the sphere.
const forecourts=[
 {id:'arthera',x:-.64,top:EMBEDDED_LANDMARKS.arthera.apron.top,sections:[[3.48,1.45],[4.10,1.73],[4.65,1.94],[5.25,1.61],[5.89,1.10],[6.34,.64]],color:'rgba(101,91,76,.94)'},
 {id:'particle-lab',x:0,top:.062,sections:[[4.43,1.11],[5.12,1.34],[5.73,1.68],[6.17,1.40],[6.65,.89],[7.10,.63]],color:'rgba(111,121,108,.94)'}
];
export const PARTICLE_FORECOURTS=forecourts.map(({id,x,top,sections,color})=>{
 const site=STARTER_BUILDINGS[id],last=sections.length-1;
 const points=sections.map(([z,half],i)=>{
  const t=i/last;
  return [-1,-.65,-.30,0,.30,.65,1].map((side,j)=>{
   const u=x+side*half;
   const v=z+(i===0?0:Math.sin(i*2.13+j*.78)*.095*side**2);
   const ground=footingGroundHeight(u,v);
   const lift=Math.max(0,top-ground)*(1-t)**1.55;
   return landmarkTangentPoint(site,u,ground+lift,v);
  });
 });
 const quads=points.slice(0,-1).flatMap((left,i)=>left.slice(0,-1).map((v,j)=>[v,points[i+1][j],points[i+1][j+1],left[j+1]]));
 return {id,color,quads,contact:points.at(-1)};
});

// Independent campus courts. Both begin beneath the model's existing
// landing and settle into the same sphere instead of adding a plinth.
const campusCourtSpecs=[
 {id:'bayes',rows:[[3.69,1.36,0],[4.32,2.45,-.18],[4.99,3.08,-.24],[5.82,2.93,-.09],[6.63,2.61,.08],[7.36,1.97,.18],[7.96,1.30,.16]],
  core:['rgba(116,94,75,.90)','rgba(99,82,64,.86)','rgba(84,73,58,.74)'],
  stone:['#a1896c','#8d795f','#967d61','#87775f'],
  verge:['rgba(78,82,61,.66)','rgba(70,75,58,.51)','rgba(62,67,52,.27)']},
 {id:'essec',rows:[[3.57,1.57,0],[4.19,2.57,.34],[4.99,3.13,.71],[5.86,3.12,.83],[6.64,2.58,.56],[7.42,1.96,.18],[8.03,1.22,0]],
  core:['rgba(126,132,118,.92)','rgba(107,115,104,.85)','rgba(94,105,93,.74)'],
  stone:['#afb4a6','#a1a99d','#9da79a'],
  verge:['rgba(87,101,84,.65)','rgba(76,92,77,.48)','rgba(70,84,70,.25)']}
];

export const PARTICLE_CAMPUS_COURTS=campusCourtSpecs.map(({id,rows,core,verge,stone})=>{
 const site=STARTER_BUILDINGS[id],spec=EMBEDDED_LANDMARKS[id],n=rows.length-1;
 const cross=[-1,-.74,-.45,-.16,.16,.45,.74,1];
 const grid=rows.map(([z,half,shift],i)=>cross.map((q,j)=>{
  const x=spec.door.x+shift+q*half;
  const v=z+(i?Math.sin(i*2.17+j*.78)*.19*Math.abs(q):0);
  const ground=footingGroundHeight(x,v);
  const lift=Math.max(0,spec.apron.top-ground)*(1-i/n)**1.65*(i?1-q**4:1);
  return landmarkTangentPoint(site,x,ground+lift,v);
 }));
 const byColor=new Map();
 for(let i=0;i<n;i++)for(let j=0;j<cross.length-1;j++){
  const edge=j<2||j>=5;
  const grade=Math.min(2,Math.floor(i/2));
  const color=edge?verge[Math.max(grade,j===0||j===6?1:0)]:core[grade];
  if(!byColor.has(color))byColor.set(color,[]);
  byColor.get(color).push([grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]]);
 }
 // Paint the stones on the existing court sections, leaving recesses of
 // the same solid base as joints. Preserve the soft particle verge.
 const paving=new Map();
 for(let i=0;i<n-1;i++)for(let j=2;j<5;j++){
  const q=[grid[i][j],grid[i+1][j],grid[i+1][j+1],grid[i][j+1]];
  const at=(z,x)=>mix(mix(q[0],q[3],x),mix(q[1],q[2],x),z);
  const splits=id==='bayes'?[.04,j%2?.39:.54,j%2?.45:.60,.96]:[.035,.965];
  for(let k=0;k<splits.length-1;k+=2){
   const a=splits[k],b=splits[k+1],s=.05,e=.95;
   const color=stone[(i*7+j*3+k+Math.floor(i/2))%stone.length];
   if(!paving.has(color))paving.set(color,[]);
   paving.get(color).push([at(a,s),at(b,s),at(b,e),at(a,e)]);
  }
 }
 return {id,layers:Array.from(byColor,([color,quads])=>({color,quads})),
  paving:Array.from(paving,([color,quads])=>({color,quads})),seam:grid[0],contact:grid.at(-1)};
});
// Route landmarks share places without forcing the planet into a single
// ring road. Both links start/end within their existing approach terrain.
const pathAnchor=(id,x,z)=>landmarkGroundPoint(STARTER_BUILDINGS[id],x,0,z);
const campusBayes=pathAnchor('bayes',-.72,7.16),campusEssec=pathAnchor('essec',.75,7.06);
const workshopTurn=pathAnchor('arthera',-.64,5.35);
export const PARTICLE_STUDY_LINKS=[
 {id:'campus-walk',from:'bayes',to:'essec',level:'continuous',start:campusBayes,end:campusEssec},
 {id:'founder-turn',from:'essec',to:'arthera',level:'stepping-stones',start:campusEssec,end:workshopTurn}
].map(spec=>{
 const route=routeAroundBuildings(spec.start,spec.end,lots);
 const path=route?[spec.start,...route]:[],points=buildTrail(path);
 const max=points.length-1,bed=[],byColor=new Map();
 const addTile=(color,points)=>{
  if(!byColor.has(color))byColor.set(color,[]);
  byColor.get(color).push(points);
 };
 const at=(v,u,raise)=>{
  const i=Math.floor(v),a=points[i],b=points[Math.min(max,i+1)];
  const position=unit(mix(surface(a,u,.83,false),surface(b,u,.83,false),v-i));
  return position.map(x=>x*(1+raise));
 };
 const tile=(a,b,w,raise)=>[at(a,-w,raise),at(b,-w,raise),at(b,w,raise),at(a,w,raise)];
 if(max>0&&spec.level==='continuous'){
  const palette=['#827765','#887d6a','#8c8575','#8c8d82','#979989','#969e91'];
  for(let i=0;i<max;i++){
   const w=1,raise=.0018;
   bed.push(tile(i,i+1,w,raise));
   const paletteIndex=Math.min(palette.length-1,Math.floor(palette.length*(i+.5)/max));
   if(clustered((i+.5)/max,i+109,1)){
    const width=.63+.24*noise(i,10),ends=.06+.12*noise(i,11);
    addTile(palette[paletteIndex],tile(i+ends,i+.965,width,raise));
   }
  }

 }else if(max>0){
  const palette=['#837864','#968a73','#898472'];
  for(const [i,t] of [.084,.186,.298,.42,.537,.672,.781,.892].entries()){
   const c=t*max,span=i%2?.46:.65;
   const a=Math.max(0,c-span),b=Math.min(max,c+span),wide=i%3===1?.94:1.18;
   const pad=[at(a,-wide,.0025),at(c,-wide*1.18,.0025),at(b,-wide*.69,.0025),
    at(b,wide*.73,.0025),at(c,wide,.0025),at(a,wide*.75,.0025)];
   const left=[pad[0],pad[1],pad[4],pad[5]],right=[pad[1],pad[2],pad[3],pad[4]];
   bed.push(left,right);addTile(palette[i%3],left);addTile(palette[i%3],right);
  }
 }
 const layers=Array.from(byColor,([color,quads])=>({color,quads}));
 return {...spec,path,bed,layers,grains:spec.level==='continuous'?pathGrains(points,1):[]};
});
export const PARTICLE_PATH_GRAINS=[...pathGrains(sections,0),...PARTICLE_STUDY_LINKS.flatMap(c=>c.grains)];
const particleGroundLayers=[...PARTICLE_PAVEMENT.layers,...PARTICLE_STUDY_LINKS.flatMap(c=>c.layers),
 ...PARTICLE_FORECOURTS,...PARTICLE_CAMPUS_COURTS.flatMap(c=>[...c.layers,...c.paving])];

// Keep all shaded ground on the visible face of the sphere at the limb.
function clipDepth(poly){
 const cut=.038,out=[];
 for(let i=0;i<poly.length;i++){
   const a=poly[i],b=poly[(i+1)%poly.length];
   if(a[2]>=cut)out.push(a);
   if((a[2]>=cut)!==(b[2]>=cut))out.push(mix(a,b,(cut-a[2])/(b[2]-a[2])));
 }
 return out;
}
export function paintParticleTerrain(ctx,frame){
 for(const {color,quads} of particleGroundLayers){
   ctx.beginPath();
   for(const quad of quads){
    const poly=clipDepth(quad.map(p=>frame.project(...p)));
    if(poly.length<3)continue;
    poly.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
   }
   ctx.fillStyle=color;ctx.fill();
 }
 // Echo the parent globe's small points rather than adding another rim.
 const scale=Math.max(.74,Math.min(1.32,frame.r/260));
 const batches=new Map();
 for(const {point,size,strength,tone} of PARTICLE_PATH_GRAINS){
   const [x,y,d]=frame.project(...point);
   if(d<.040||(y>frame.cy&&!frame.lowerGlobe)||Math.hypot(x-frame.c,y-frame.cy)+size*scale>=frame.r)continue;
   const level=Math.max(0,Math.min(5,Math.round(strength*6*Math.min(1,(d-.04)*5))));
   if(!level)continue;
   const key=tone+Math.round(level*35).toString(16).padStart(2,'0');
   if(!batches.has(key))batches.set(key,[]);
   batches.get(key).push([x,y,size*scale]);
 }
 for(const [color,dots] of batches){
   ctx.beginPath();
   for(const [x,y,r] of dots){ctx.moveTo(x+r,y);ctx.arc(x,y,r,0,2*Math.PI);}
   ctx.fillStyle=color;ctx.fill();
 }
}


// Small stone insets at the edge of each landing, not separate tap targets.
const insets={bayes:[.64,4.67],essec:[1.51,4.92],arthera:[.76,3.88],'particle-lab':[-1.00,5.03]};
export function paintChapterInset(ctx,frame,id){
 if(!Object.hasOwn(insets,id))return;
 const [x,z]=insets[id],spec=EMBEDDED_LANDMARKS[id],site=STARTER_BUILDINGS[id];
 const top=(spec.apron?.top??.062)+.017;
 const corners=[[-.15,-.22],[.15,-.22],[.15,.22],[-.15,.22]].map(([dx,dz])=>
  frame.project(...landmarkTangentPoint(site,x+dx,top,z+dz)));
 if(corners.some(p=>p[2]<.04))return null;
 ctx.beginPath();corners.forEach(([px,py],i)=>i?ctx.lineTo(px,py):ctx.moveTo(px,py));ctx.closePath();
 ctx.fillStyle='#d6b988';ctx.fill();
 return {x:corners.reduce((a,p)=>a+p[0],0)/4,y:corners.reduce((a,p)=>a+p[1],0)/4};
}


// Contact uses the authored tops, not a second height map. Intersect a
// radial ray with the same triangles that define the landings and treads.
const sub=(a,b)=>a.map((x,i)=>x-b[i]);
function contactRegion(center,quads){
 const triangles=quads.flatMap(([a,b,c,d])=>[[a,b,c],[a,c,d]]).map(([a,b,c])=>{
  const normal=cross(sub(b,a),sub(c,a)),offset=dot(normal,a);
  const side=offset>=0?1:-1;
  return {normal,offset,side,edges:[cross(a,b),cross(b,c),cross(c,a)]};
 });
 const limit=Math.min(...quads.flatMap(q=>q.map(p=>dot(center,unit(p)))))-.00001;
 return {center,limit,triangles};
}
const contactPatches=[...PARTICLE_FORECOURTS,
 ...PARTICLE_CAMPUS_COURTS.map(({id,layers})=>({id,quads:layers.flatMap(l=>l.quads)}))];
const contactRegions=Object.entries(EMBEDDED_LANDMARKS).map(([id,spec])=>{
 const site=STARTER_BUILDINGS[id],paving=spec.radius
  ?landmarkParts(id).filter(p=>(!p.faces||p.faces.includes(5))&&p.points.every(([,y])=>y<=.068))
  :landmarkFootingParts(spec);
 if(id==='essec')paving.push(...landmarkParts(id).filter(p=>['#797e75','#92978a','#a7a89b'].includes(p.colour)));
 const quads=paving.map(p=>[3,7,6,2].map(i=>landmarkTangentPoint(site,...p.points[i])));
 quads.push(...contactPatches.find(p=>p.id===id)?.quads??[]);
 return contactRegion(worldPoint(site),quads);
});
for(let i=0;i<roadbed.length;i+=6){
 const patch=roadbed.slice(i,i+6);
 contactRegions.push(contactRegion(sections[i+Math.floor(patch.length/2)].p,patch));
}
for(const {bed} of PARTICLE_STUDY_LINKS)for(let i=0;i<bed.length;i+=6){
 const patch=bed.slice(i,i+6);
 contactRegions.push(contactRegion(unit(patch[Math.floor(patch.length/2)][0]),patch));
}
export function particleFloorRadius(direction){
 let hit=1;
 for(const {center,limit,triangles} of contactRegions){
   if(dot(center,direction)<limit)continue;
   for(const {normal,offset,side,edges} of triangles){
    if(edges.some(e=>side*dot(e,direction)<-1e-9))continue;
    const den=dot(normal,direction);
    if(Math.abs(den)<1e-10)continue;
    const depth=offset/den;
    if(depth>hit&&depth<1.04)hit=depth;
   }
 }
 return hit;
}
export function founderFootPlacement(sample,alongA,alongB,across,floorRadius=particleFloorRadius){
 const p=sample.point,side=unit(cross(p,sample.forward));
 const boot=(v,sign)=>unit(p.map((x,i)=>x+v*sample.forward[i]+sign*across*side[i]));
 const a=floorRadius(boot(alongA,-1)),b=floorRadius(boot(alongB,1)),radius=Math.min(floorRadius(p),a,b);
 return {radius,liftA:a-radius,liftB:b-radius};
}
