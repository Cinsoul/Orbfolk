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
export function projectedSite(site,project,size,turn){
 const [x,y,depth]=project(...worldPoint(site));
 if(![x,y,depth].every(Number.isFinite)||depth<.18||x<size*.13||x>size*.87||y>size*.47)return null;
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
 bayes:{width:4.42,depth:1.9,back:-1.83,door:{x:-1.42,z:1.88,y:.85},arrival:3.30,steps:[2.30,2.71,3.17],colour:'#80654f'},
 'particle-lab':{radius:3.35,door:{x:0,z:3.08,y:.28},arrival:3.66,colour:'#6b7877'},
 essec:{width:4.76,depth:2.13,door:{x:0,z:2.13,y:.76},arrival:3.12,steps:[2.4,2.82,3.14],colour:'#9b998e'},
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
