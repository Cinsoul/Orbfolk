import {defineLandmarkFooting,footingGroundHeight,LANDMARK_UNIT as SITE_UNIT} from './landmark-footing.js';
export const TAU=2*Math.PI;
export const STARTER_BUILDINGS={
 bayes:{longitude:2.08,latitude:.92,heading:-.73},
 essec:{longitude:3.42,latitude:.71,heading:.16},
 arthera:{longitude:.62,latitude:.86,heading:-.22},
 'particle-lab':{longitude:4.84,latitude:.83,heading:.11}
};
export const PLOTS=Array.from({length:8},(_,slot)=>({
 longitude:Math.PI/2+slot*TAU/8,latitude:slot%2?.76:.96
}));
export const BUILDING_STYLES={
 studio:{wall:'#4b453e',glass:'#e1b57d',roof:'#95836c'},
 campus:{wall:'#afa897',glass:'#526874',roof:'#e4dfd4'},
 gallery:{wall:'#77736d',glass:'#c6d2cc',roof:'#bdb9b0'},
 tower:{wall:'#3e4752',glass:'#91bfd2',roof:'#829caf'}
};
export const BUILDING_COLOURS={natural:null,sand:'#a47756',moss:'#567361',ice:'#668998'};
export function buildingSpec(input){
 if(!input||!Object.hasOwn(BUILDING_STYLES,input.style)||!Object.hasOwn(BUILDING_COLOURS,input.colour)
  ||!Number.isInteger(input.floors)||input.floors<1||input.floors>4
  ||!Number.isInteger(input.plot)||!PLOTS[input.plot]
  ||!Number.isInteger(input.heading)||input.heading<-2||input.heading>2)return null;
 return {style:input.style,colour:input.colour,floors:input.floors,plot:input.plot,heading:input.heading};
}
export function occupant(marks,plot,ignore){
 return marks.find(m=>!m.archived&&m.id!==ignore&&m.building?.plot===plot);
}
export function worldPoint(p){
 const radius=Math.sin(p.latitude);
 return [radius*Math.cos(p.longitude),-Math.cos(p.latitude),radius*Math.sin(p.longitude)];
}
export function projectedSite(site,project,size,turn,{fullOrbit=false}={}){
 const [x,y,depth]=project(...worldPoint(site));
 if(![x,y,depth].every(Number.isFinite)||depth<.18||(!fullOrbit&&(x<size*.13||x>size*.87||y>size*.47)))return null;
 const facing=Math.sin(site.longitude-turn+site.heading);
 return {x,y,depth,mirror:Math.cos(site.longitude-turn+site.heading)<0,faceWidth:.55+.45*Math.abs(facing)};
}
export function customSite(spec){
 return {...PLOTS[spec.plot],heading:spec.heading*.48};
}

// Polar map uses the same authored coordinates as the interactive planet.
export const PLOT_MAP_POINTS=PLOTS.map(plot=>{
 const [x,,z]=worldPoint(plot);
 return {x:.5+.49*x,y:.5-.49*z};
});
export function snapPlot(x,y,marks,editingId){
 if(!Number.isFinite(x)||!Number.isFinite(y)||Math.hypot(x-.5,y-.5)>.5)
   return {plot:null,occupied:false};
 let plot=null,best=.104;
 for(const [i,p] of PLOT_MAP_POINTS.entries()){
   const d=Math.hypot(x-p.x,y-p.y);
   if(d<best){best=d;plot=i;}
 }
 return {plot,occupied:plot!==null&&Boolean(occupant(marks,plot,editingId))};
}

// The same local coordinates describe the deck, the visible doorway and the
// arrival point. X is across the facade, Y is out from the sphere, Z is forward.
const add=(a,b)=>a.map((x,i)=>x+b[i]);
const mul=(a,n)=>a.map(x=>x*n);
export const EMBEDDED_LANDMARKS={
 bayes:defineLandmarkFooting({
  width:4.55,back:-2.02,depth:2.03,deck:.285,door:{x:-.72,z:1.74,y:1.31},
  steps:[
   {end:2.65,half:1.58,top:.205,color:'#ae9480'},
   {end:3.27,half:1.93,top:.128,color:'#937b6b'},
   {end:3.94,half:2.23,top:.044,color:'#806d60'}
  ],
  apron:{end:5.65,half:1.56,top:-.032,color:'#4d423c',deckColor:'#796359',pavers:{span:4,depth:3,colors:['#88745e','#9b846a','#806e5b','#927a62']}},
  arrival:5.34,obstacle:{offset:-.011,radius:.146}
 }),
 'particle-lab':{
  radius:4.12,door:{x:0,z:0,y:.14},arrival:5.46,
  obstacle:{offset:0,radius:.113}
 },
 essec:defineLandmarkFooting({
  width:4.82,back:-1.86,depth:2.52,deck:.24,door:{x:.24,z:1.07,y:1.04},
  steps:[
   {end:3.14,half:2.08,top:.147,color:'#d0cab9'},
   {end:3.81,half:2.35,top:.055,color:'#bcb6a6'}
  ],
  apron:{end:6.17,half:1.7,top:-.032,color:'#777d71',deckColor:'#adae9e',pavers:{span:2,depth:3,colors:['#a4aaa0','#9ba398','#b3b7ab']}},
  arrival:5.92,obstacle:{offset:-.014,radius:.159}
 }),
 arthera:defineLandmarkFooting({
  width:3.88,depth:2.10,back:-2.25,deck:.24,door:{x:-.64,z:1.30,y:1.10},
  steps:[
   {end:2.52,half:1.22,top:.170,color:'#94816c'},
   {end:2.95,half:1.44,top:.084,color:'#877565'},
   {end:3.41,half:1.66,top:.010,color:'#74675b'}
  ],
  apron:{end:4.34+.24,half:1.66,top:-.04,color:'#5e564b',deckColor:'#75685b'},
  arrival:4.34,obstacle:{offset:-.015,radius:.132}
 })
};
function landmarkAxes(site){
 const {longitude:l,latitude:t,heading:h}=site;
 const n=worldPoint(site),east=[-Math.sin(l),0,Math.cos(l)],south=[Math.cos(t)*Math.cos(l),Math.sin(t),Math.cos(t)*Math.sin(l)];
 const across=add(mul(east,Math.cos(h)),mul(south,Math.sin(h)));
 const front=add(mul(east,-Math.sin(h)),mul(south,Math.cos(h)));
 return {n,across,front};
}
export function landmarkGroundPoint(site,x,y,z){
 const {n,across,front}=landmarkAxes(site);
 const foot=add(n,mul(add(mul(across,x),mul(front,z)),SITE_UNIT));
 return mul(foot,(1+y*SITE_UNIT)/Math.hypot(...foot));
}
// A rigid model frame keeps floor and roof parallel.
export function landmarkTangentPoint(site,x,y,z){
 const {n,across,front}=landmarkAxes(site);
 return add(mul(n,1+y*SITE_UNIT),mul(add(mul(across,x),mul(front,z)),SITE_UNIT));
}
export function landmarkArrival(id){
 const model=EMBEDDED_LANDMARKS[id],site=STARTER_BUILDINGS[id];
 if(!model||!site)return null;
 const {door:{x},arrival:z}=model;
 return model.obstacle?landmarkTangentPoint(site,x,footingGroundHeight(x,z),z):landmarkGroundPoint(site,x,0,z);
}
