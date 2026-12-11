export const ROUTE_SPEEDS={slow:5.2,steady:3.8,quick:2.7};
export function routeSpec(raw,marks){
 if(!raw||typeof raw.target!=='string'||!Object.hasOwn(ROUTE_SPEEDS,raw.speed)
   ||(raw.arrival!==undefined&&!['stop','wave'].includes(raw.arrival))
   ||!marks.some(m=>m.id===raw.target&&m.building&&!m.archived))return null;
 return {target:raw.target,speed:raw.speed,...(raw.arrival==='wave'?{arrival:'wave'}:{})};
}
const unit=x=>Math.min(1,Math.max(0,x));
export function routeFrame(seconds,speed){
 const duration=ROUTE_SPEEDS[speed]??ROUTE_SPEEDS.steady;
 const progress=unit(seconds/duration),eased=progress*progress*(3-2*progress);
 return {progress,eased,done:progress>=1,seconds:progress*duration,duration};
}
// Map an arrival beside the facade to the same visible contour as the planter.
export function routeLane(buildingX,size,footprint){
 const half=footprint*.5, side=buildingX<size*.58?1:-1;
 const end=Math.max(size*.16,Math.min(size*.84,buildingX+side*(half+size*.027)));
 const start=Math.max(size*.13,Math.min(size*.87,end+side*size*.24));
 return {start,end,facing:side===1?-1:1};
}
export function routeX(lane,seconds,speed){
 return lane.start+(lane.end-lane.start)*routeFrame(seconds,speed).eased;
}

export function arrivalFrame(seconds,speed,arrival){
 const travel=routeFrame(seconds,speed);
 const duration=arrival==='wave'?1.2:0;
 const age=Math.max(0,Math.min(duration,seconds-travel.duration));
 if(!travel.done||!duration||age>=duration)return {...travel,complete:travel.done&&age>=duration,arm:0};
 const raise=Math.min(1,age/.19,(duration-age)/.23);
 return {...travel,complete:false,arm:raise*(112+18*Math.sin(age*23))};
}
