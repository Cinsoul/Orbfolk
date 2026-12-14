import {planetFrame,wrapOrbitAngle} from './particle-surface.js';
import {DEFAULT_PLANET_ZOOM,setPlanetZoom,zoomedPlanetFrame} from './planet-zoom.js';
import {footingGroundHeight,landmarkFootingParts} from './landmark-footing.js';
import {BUILDING_COLOURS,BUILDING_STYLES,EMBEDDED_LANDMARKS,STARTER_BUILDINGS,landmarkGroundPoint,landmarkArrival,landmarkTangentPoint,TAU as FULL_TURN} from './planet-construction.js';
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

// A visit uses a separate camera target; the caller retains the survey state.
export function landmarkVisitCamera(id,width,height,previousTurn,previousTilt=.376,{wide=false}={}){
 const site=Object.hasOwn(STARTER_BUILDINGS,id)?STARTER_BUILDINGS[id]:null;
 if(!site||!(width>0)||!(height>0)||![previousTurn,previousTilt].every(Number.isFinite))return null;
 const heading=site.longitude-Math.PI/2;
 const delta=Math.atan2(Math.sin(heading-previousTurn),Math.cos(heading-previousTurn));
 const turn=previousTurn+delta,tilt=previousTilt+wrapOrbitAngle(.376-previousTilt);
 const base=planetFrame(width,turn,tilt,false,true,0,true);
 const framed=wide?zoomedPlanetFrame(base,DEFAULT_PLANET_ZOOM,width,{orbitHeight:height,wide}):base;
 const mesh=sphericalLandmarkGeometry(framed,site,id);
 if(!mesh?.surfaces.length)return null;
 const target={x:width*.47,y:height*.48};
 const origin={x:mesh.hit.left,y:mesh.hit.top};
 return {turn,tilt,corridorLens:0,viewZoom:setPlanetZoom(DEFAULT_PLANET_ZOOM,base,width,height,1.23,origin,target,{fullOrbit:true,wide})};
}
// A new gallery enters the current survey by the shortest rotation.
export function workArrivalCamera(site,from){
 const heading=site.longitude-Math.PI/2;
 return {...from,turn:from.turn+wrapOrbitAngle(heading-from.turn),
   tilt:from.tilt+wrapOrbitAngle(.376-from.tilt),corridorLens:0};
}
export function rememberLandmarkSurvey(state){
 const {viewZoom,manualSurvey,corridorLens}=state;
 return {...rememberSurface(state),viewZoom,manualSurvey,corridorLens};
}
export function approachLandmarkCamera(from,to,progress){
 const t=Math.max(0,Math.min(1,progress));
 if(t===0)return from;
 if(t===1)return to;
 const u=t*t*(3-2*t),lerp=(a,b)=>a+(b-a)*u;
 const axis=key=>lerp(from.viewZoom[key],to.viewZoom[key]);
 return {turn:lerp(from.turn,to.turn),tilt:lerp(from.tilt,to.tilt),
  corridorLens:lerp(from.corridorLens,to.corridorLens),
  viewZoom:{scale:axis('scale'),x:axis('x'),y:axis('y')}};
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
  // A single stepped center bay takes priority over the side windows.
  [-1.87,2.12,.70,2.30,1.37,1.05,'#a56446'],
  [-1.69,3.48,.82,1.93,.34,.86,'#9f6146'],
  [-1.46,3.81,.85,1.48,.32,.81,'#ac6e51'],
  [-1.52,4.12,.79,1.60,.12,.98,'#d3b092'],
  [-1.71,3.79,.78,1.96,.10,.96,'#c5a083'],
  [-.97,2.61,1.76,.53,.63,.052,'#3a3934'],
  [-.91,2.67,1.817,.40,.48,.03,'#dd9a5b'],
  [-4.31,3.165,-1.98,2.67,.19,3.74,'#c0a289'],
  [.17,2.895,-1.89,4.17,.19,3.65,'#b99a81'],
  [-1.70,3.07,-1.96,1.93,.13,2.62,'#917861'],
  // Rear court elevation: brick pilasters, paired tall openings and stone
  // lintels follow the existing staggered wings. Keep the front arch unique.
  [-4.24,.285,-1.963,4.43,.178,.14,'#745548'],
  [.24,.285,-1.876,3.99,.178,.13,'#77594b'],
  ...[-3.83,-2.77,-1.30,.62,1.77,2.91].flatMap((x,i)=>{
    const z=i<3?-1.88:-1.79, hie=i===2?1.48:1.27;
    return [[x-.073,.82,z-.10,.79,hie+.20,.11,'#c59b7c',[0,2,3,5]],
      [x,.92,z-.121,.64,hie,.027,i===2?'#818e89':'#586c70',[0]],
      [x+.295,.92,z-.152,.05,hie,.039,'#8e7969',[0]],
      [x-.103,.759,z-.182,.86,.084,.188,'#bda489'],
      [x-.052,1.02+hie,z-.145,.76,.083,.154,'#d8b597']];
  }),
  ...[-4.15,-3.05,-1.73,-.52,.25,1.39,2.56,4.02].map((x,i)=>
    [x,.286,(i<4?-1.88:-1.79)-.108,.14,i<4?2.36:2.25,.13,'#ad7559']),
  [-1.47,.286,-2.014,1.41,.14,.31,'#a08b72'],
  ...[-1.35,-1.02,-.69,-.37].map((x,i)=>[x,.426,-1.981,.25,.12+(i%2)*.02,.22,'#697358']),
  [-4.25,.285,1.717,8.54,.25,.087,'#514742'],
  [-1.56,.285,.892,1.71,1.78,.054,'#272d30'],
  [-1.40,.32,.950,1.36,1.56,.042,'#b98155'],
  [-.755,.30,1.00,.078,1.61,.045,'#3b4140'],
  // Thick dark returns and a visible ceiling make the arch a small passage.
  [-1.65,.54,1.00,.14,1.31,.73,'#594138'],
  [.016,.54,1.00,.14,1.31,.73,'#5c4237'],
  [-1.52,1.846,1.02,1.55,.134,.69,'#80634e'],
  // Side wall structure: one deep window bay, not ornament on a blank box.
  [-4.26,.285,-1.86,.10,.28,3.52,'#4d413b'],
  [-4.24,.73,-1.32,.070,1.44,1.84,'#493a36'],
  [-4.32,.85,-1.21,.084,1.20,1.61,'#b78e72'],
  [-4.341,.99,-1.08,.033,.88,1.34,'#53666a'],
  [-4.39,.97,-.50,.062,.92,.083,'#504747'],
  [-4.36,.81,-1.27,.15,.09,1.75,'#b99376'],
  [-4.31,2.225,-1.52,.16,.11,2.39,'#9b715a'],
  [4.245,.285,-1.65,.089,.29,3.30,'#534640'],
  [4.263,.91,-1.04,.045,1.18,1.67,'#654b43'],
  [4.310,1.00,-.94,.046,.94,1.48,'#637274'],
  [4.364,1.00,-.22,.038,.94,.066,'#4d4c47'],
  // Piers, springers and a keystone rather than a surface-only arch decal.
  ...[-1.79,.11].map(x=>[x,.44,1.73,.24,1.36,.155,'#d4ae8c']),
  [-1.66,1.72,1.73,.28,.25,.14,'#dcba99'],
  [.0,1.72,1.73,.28,.25,.14,'#dcba99'],
  [-1.49,1.94,1.73,.34,.20,.14,'#e4c5a4'],
  [-.23,1.94,1.73,.34,.20,.14,'#e4c5a4'],
  [-1.22,2.07,1.73,1.05,.17,.14,'#e4c5a4'],
  [-.83,2.10,1.756,.22,.20,.135,'#f2d7b6'],
  [-1.66,.289,.98,1.88,.023,.93,'#c5a282'],
  // Repeated tall window bays distinguish Bayes from ESSEC's long glass band.
  ...[-3.86,-2.68,.6,1.82,3.04].flatMap(x=>[
    [x,.74,1.695,.82,1.05,.17,'#433a35'],
    [x+.09,.825,1.869,.64,.87,.026,'#556566'],
    [x+.384,.82,1.899,.042,.90,.021,'#465452'],
    [x-.05,.684,1.704,.94,.058,.21,'#b39479'],
    [x,2.03,1.697,.87,.57,.165,'#543f35'],
    [x+.09,2.11,1.868,.67,.39,.022,'#687778'],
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
  ...Array.from({length:10},(_,i)=>[-4.34+i*7.34/10,.24,-1.34,7.34/10,1.29,i>=4&&i<=7?2.10:2.68,'#344549',[0,1,...(i===0?[2]:[]),...(i===9?[3]:[])]]),
  // Rear elevation. The backing wall is set inward; the glazing sits
  // behind actual stone jambs rather than covering the whole rear face.
  [-4.34,.24,-1.672,7.34,.148,.382,'#b2b6a9'],
  [-4.34,1.365,-1.671,7.34,.143,.378,'#cfd2c4'],
  ...[-4.34,-3.13,-1.91,-.69,.53,1.75,2.864].map(x=>
   [x,.24,-1.666,.134,1.27,.345,'#c1c4b7']),
  ...[-4.19,-2.98,-1.76,-.54,.68,1.90].flatMap((x,i)=>[
   [x,.429,-1.423,i===5?.94:1.04,.812,.062,i%2?'#7d979d':'#6f8a93',[0]],
   [x,.815,-1.447,i===5?.94:1.04,.044,.031,'#566c73',[0]],
   [x+.083,1.14,-1.436,i===5?.76:.86,.027,.022,'#a2b2b5',[0]]
  ]),
  // The planted edge stops before the open corridor and rests on the deck.
  [-3.0,.24,-1.842,2.44,.091,.19,'#858d7b'],
  ...[-2.88,-2.41,-1.94,-1.46,-.96].map((x,i)=>
   [x,.331,-1.811,.27,i%2?.071:.095,.124,i%2?'#667658':'#788467']),
  // The middle four modules stop behind the front glass plane. Return walls
  // and a shadowed ceiling form a covered, open porch in front of the doors.
  [-1.45,.24,.75,.17,1.22,.69,'#4f5c5c'],
  [1.39,.24,.75,.16,1.22,.69,'#4f5c5c'],
  [-1.45,1.35,.75,2.99,.115,1.73,'#68716e',[4]],
  [-1.32,.24,.78,2.69,1.06,.073,'#242d30'],
  [-1.14,.30,.861,1.14,.83,.042,'#748e91'],
  [.064,.30,.861,1.08,.83,.042,'#809b9d'],
  [-.025,.29,.914,.082,.96,.070,'#293a3b'],

  [-4.40,1.57,-1.72,7.46,.12,3.02,'#899895'],
  [-4.39,1.69,-1.68,7.48,.095,2.94,'#b3bcb6'],
  [-4.72,1.48,-1.83,9.44,.205,4.40,'#efeee4'],
  [-4.73,1.45,2.526,9.46,.105,.069,'#fbf8ed'],
  [-4.61,1.46,1.55,9.22,.025,1.01,'#d0d0c8'],
  // Reflective blue-grey panes and slender charcoal mullions stay flush.
  ...[-4.11,-3.13,-2.15,1.54,2.25].flatMap((x,i)=>[
    [x,.43,1.448,.75,.90,.016,i%2?'#596f75':'#647f84'],
    [x+.06,1.225,1.467,.63,.038,.018,'#829393']
  ]),
  ...[-4.19,-3.22,-2.24,-1.34,1.42,2.19,3.01].map(x=>[x,.30,1.471,.045,1.18,.031,'#344044']),
  [-1.24,1.315,2.21,2.98,.105,.32,'#e0e9de'],
  // Side glazing runs around the white canopy, with grounded concrete piers.
  // West elevation: glazing sits behind a limestone colonnade, with
  // deep returns at both ends and a sill on the same deck as the entrance.
  [-4.381,.26,-1.44,.055,1.17,2.78,'#2f3f42',[2]],
  ...[-1.32,-.48,.36].flatMap((z,i)=>[
   [-4.411,.43,z,.035,.67,.70,i===1?'#78969c':'#627c83',[2]],
   [-4.418,1.043,z+.04,.018,.047,.61,'#9aaeb0',[2]]
  ]),
  [-4.63,.24,-1.47,.31,.128,2.78,'#b9b9aa'],
  [-4.65,.238,-1.48,.24,.084,2.80,'#9a9f91'],
  ...[-1.45,-.57,.27,1.17].map(z=>[-4.61,.24,z,.27,1.249,.16,'#d5d4c6']),
  [-4.63,1.35,-1.46,.26,.126,2.78,'#c8cbbf'],
  // Low corner return ends on the main entrance deck instead of a separate slab.
  [-4.66,.24,1.27,.37,.119,.51,'#bfc0b1'],
  // Right-hand cloister. The glazing is its inner wall, not the outer edge.
  [3.014,.29,-1.51,.057,1.10,2.79,'#253438'],
  ...[-1.35,-.54,.27].map((z,i)=>[3.079,.38,z,.030,.85,.70,i===1?'#8ba5a6':'#748c8e']),
  ...[-1.43,-.62,.19,1.00].map(z=>[3.104,.38,z,.038,.95,.059,'#4b6265']),
  [3.115,.29,-1.53,.067,.12,2.88,'#a8ad9f'],
  [3.11,1.378,-1.44,.085,.083,2.76,'#bfc8bb'],
  // Two separated columns support the outside without closing either end.
  ...[-1.42,1.93].map(z=>[4.25,.24,z,.168,1.235,.17,'#dadacf']),
  [3.108,.252,-1.63,1.43,.019,4.12,'#b9b6a6'],
  [3.21,.267,-1.58,.083,.013,4.01,'#d8ceba'],
  // Columns leave the central entry and two stairs clear.
  ...[-4.10,-2.64,2.96].map(x=>[x,.24,2.21,.13,1.24,.14,'#deded1']),
  [-1.27,.247,1.46,3.10,.031,.88,'#b7c3b7'],
  // Stone wraps the exposed low base and the columns end visibly on it.
  // This narrow sill is part of the deck, not a second floating platform.
  ...[[-4.79,-2.01],[2.42,4.81]].map(([lo,hi])=>
    [lo,.20,2.46,hi-lo,.07,.066,'#cfccbc',[1,5]]),
  [4.755,.20,-1.85,.065,.07,4.32,'#c3c1b4',[3,5]],
  ...[-1.42,1.93].map(z=>[4.18,.239,z-.071,.31,.115,.312,'#c9c7b8']),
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
  // One raised clerestory gives the workshop a high bay and a low wing.
  [-3.45,3.22,-1.36,1.57,.30,2.05,'#3c4547'],
  [-3.53,3.50,-1.45,1.74,.113,2.22,'#959087'],
  ...[-1.22,-.70,-.18].map(z=>[-3.474,3.27,z,.024,.151,.36,'#9a946e']),
  [-3.65,.24,-1.76,.121,.28,3.44,'#343638'],
  [-3.64,.94,-1.38,.09,1.21,2.34,'#242a2b'],
  ...[-1.25,-.54,.17].map(z=>[-3.696,1.06,z,.044,.92,.58,'#a07c56']),
  [-3.781,.91,-1.43,.177,.10,2.37,'#5c5b55'],
  [-1.53,.28,.89,.112,1.82,.50,'#514132'],
  [.115,.28,.89,.108,1.82,.50,'#514132'],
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
  // The high bay has a ribbed service shutter, not a second public door.
  [-3.44,.24,-2.020,1.60,1.91,.11,'#665e52',[0,2,3,5]],
  [-3.30,.36,-2.048,1.31,1.64,.050,'#293438',[0]],
  ...Array.from({length:7},(_,i)=>[-3.30,.44+i*.211,-2.082,1.31,.126,.054,i%2?'#747e78':'#879086',[0]]),
  ...[-3.44,-2.01].map(x=>[x,.24,-2.142,.106,1.80,.24,'#827967']),
  [-3.51,2.04,-2.146,1.78,.13,.224,'#b0916e'],
  [-3.46,.24,-2.244,1.68,.106,.301,'#a18b72'],
  // Lower annex: one warm workbench window, visually separate from the bay.
  [.71,1.02,-1.902,2.23,.81,.14,'#252b2b'],
  ...[.84,1.53,2.22].map((x,i)=>[x,1.15,-1.921,.56,.55,.038,i===1?'#bb935d':'#9d7f5b',[0]]),
  [.68,.951,-1.943,2.30,.103,.18,'#716b60'],
  [.70,1.827,-1.946,2.27,.096,.19,'#8c826c'],
  [-1.33,1.05,-1.968,1.35,.29,.052,'#4b5757'],
  ...[-1.28,-1.03,-.78,-.53,-.28].map(x=>[x,1.12,-1.999,.136,.151,.035,'#8b8f7e',[0]]),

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
  // A flush stone medallion at the meeting point; no obstacle in the middle.
  parts.push({...plazaFloor(ringPart(.008,.88,a,b,0,.068,i%9===0?'#a2a79a':'#8a9287')),faces:[5]});
  parts.push({...plazaFloor(ringPart(.88,1.44,a,b,0,.068,paving)),faces:[5]});
  parts.push({...plazaFloor(ringPart(1.44,1.73,a,b,0,.068,mark)),faces:[5]});
  parts.push({...plazaFloor(ringPart(1.73,spec.radius,a,b,0,.068,paving)),faces:[1,5]});
  // Keep a broad front opening and a second break through the rear seating.
  const inFront=i<=2||i>=RADIAL_STEPS-3, inRear=i>=15&&i<=20;
  if(!inFront&&!inRear){
   const pier=i%3===0, start=a+(pier?.10:.024),end=b-.024;
   parts.push(ringPart(3.22,3.88,start,end,.064,.25,'#777f76'));
   parts.push(ringPart(3.23,3.86,a+.023,b-.023,.239,.352,i%3===1?'#a4afa6':'#b2b8ad'));
   if(pier)parts.push(ringPart(3.59,3.88,a+.028,b-.027,.35,.49,'#c4c8ba'));
  }
 }
 const threshold=plazaFloor(solidPart([-1.27,0,3.77,2.54,.062,2.01,'#8f958b']));
 const inlay=[
  [-1.101,.069,3.04,.08,.017,2.52,'#bbc1b3'],[1.021,.069,3.04,.08,.017,2.52,'#bbc1b3'],
  [-1.04,.069,4.30,2.08,.018,.105,'#c6ccbf'],[-1.04,.067,4.54,2.08,.018,.074,'#aeb7aa'],
  [-1.063,.072,-1.373,.39,.032,.39,'#e5d3a9']
 ];
 const rearThreshold=plazaFloor(solidPart([-.95,0,-4.90,1.90,.054,1.15,'#8f958b']));
 return [...parts,threshold,rearThreshold,...inlay.map(solidPart)];
}
export const ESSEC_SIDE_APPROACH={start:4.82,end:6.58,back:-1.62,front:2.48};
function essecSideTerrace(deck){
 const {start,end,back,front}=ESSEC_SIDE_APPROACH;
 const cells=[];
 const thickness=.03;
 // Keep the top on the flat deck at the inside edge, then feather to the
 // sphere at the outer edge. The buried faces are not separate floating tiles.
 function at(x,z,top){
  const q=(x-start)/(end-start);
  // Chamfer both ends of the approach, leaving a wider step where people
  // would actually enter. The inner edge remains flush to the straight deck.
  const center=(back+front)/2;
  const taper=.40*q*((z-center)/((front-back)/2))**4;
  x-=taper;
  const insideZ=z;
  z=center+(z-center)*(1-.53*q);
  const ground=footingGroundHeight(x,z);
  if(!top)return [x,ground-thickness,z];
  const lift=(deck-footingGroundHeight(start,insideZ))*(1-q)**1.65;
  return [x,ground+lift,z];
 }
 for(let i=0;i<5;i++)for(let j=0;j<4;j++){
  const x=start+(end-start)*i/5,x2=start+(end-start)*(i+1)/5;
  const z=back+(front-back)*j/4,z2=back+(front-back)*(j+1)/4;
  cells.push({colour:i>2?'#797e75':i===2||j===0||j===3?'#92978a':'#a7a89b',
   faces:[5,...(j===0?[0]:[]),...(j===3?[1]:[]),...(i===4?[3]:[])],
   points:[at(x,z,false),at(x2,z,false),at(x2,z,true),at(x,z,true),
    at(x,z2,false),at(x2,z2,false),at(x2,z2,true),at(x,z2,true)]});
 }
 return cells;
}
export function landmarkParts(id){
 const spec=EMBEDDED_LANDMARKS[id];
 if(!spec)return [];
 if(spec.radius)return plazaParts(spec);
 if(spec.obstacle){
  // Split long canopy faces along their span to keep the white surface
  // above nearby glass in the depth-ordered canvas renderer.
  const solids=landmarkExterior[id].flatMap(part=>{
   if(id!=='essec'||part[3]<7||part[1]<1.4)return [solidPart(part)];
   const [x,y,z,w,h,d,colour]=part,n=12;
   return Array.from({length:n},(_,i)=>solidPart([x+i*w/n,y,z,w/n,h,d,colour,
    [0,1,4,5,...(i===0?[2]:[]),...(i===n-1?[3]:[])]]));
  });
  return landmarkFootingParts(spec).concat(id==='essec'?essecSideTerrace(spec.deck):[],solids);
 }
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
// Detail viewer projects local +Y upward (negative screen Y).
export function projectLandmark(id,project,frontWinding=-1){
 const surfaces=[];
 for(const part of exteriorParts[id]??[]){
  const points=part.points.map(project);
  for(const i of part.faces??solidFaces.keys()){
   const face=solidFaces[i];
   const poly=face.map(j=>points[j]),[a,b,c]=poly;
   // planetFrame keeps a right-handed (screen x, screen y, depth)
   // basis, with positive depth toward the viewer. Outward winding is
   // therefore positive on a visible face, including the tread tops.
   const area=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
   if(area*frontWinding<=1e-9)continue;
   surfaces.push({poly,colour:fillShade(i===5&&part.topColour?part.topColour:part.colour,[.62,1,.74,.82,.58,1][i]),depth:poly.reduce((sum,p)=>sum+p[2],0)/4});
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
 const root=P(0,0,0),surfaces=projectLandmark(id,([x,y,z])=>P(x,y,z),1);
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
