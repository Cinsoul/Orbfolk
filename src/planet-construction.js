export const TAU=2*Math.PI;
export const STARTER_BUILDINGS={
 bayes:{longitude:2.08,latitude:.92,heading:-.73},
 essec:{longitude:2.65,latitude:.71,heading:.76},
 arthera:{longitude:6.67,latitude:.96,heading:.18},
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
