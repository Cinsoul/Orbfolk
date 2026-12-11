import {routeSpec,ROUTE_SPEEDS} from './explorer-route.js';
import {PLOTS,buildingSpec} from './planet-construction.js';
export const PROPOSAL_LIMIT=12000;
const type='particle-worlds-building-placement';
const tokenShape=/^[a-f0-9-]{16,70}$/;
const placed=w=>w.marks.filter(m=>m.building&&!m.archived);
function signature(w){
 return JSON.stringify([placed(w).map(m=>[m.id,buildingSpec(m.building)]),routeSpec(w.route,w.marks)]);
}
function records(w){
 return placed(w).map((m,i)=>({handle:'building-'+(i+1),mark:m}));
}
export function makeWorkspace(world,token){
 if(!tokenShape.test(token))throw Error('Could not create a workspace receipt.');
 const buildings=records(world).map(({handle,mark})=>({handle,...buildingSpec(mark.building)}));
 if(!buildings.length)throw Error('Place a building before preparing a proposal.');
 return {
  receipt:{token,worldId:world.id,signature:signature(world)},
  data:{version:1,kind:'particle-worlds-creative-workspace',buildings,
   plots:PLOTS.map((p,plot)=>({plot,longitude:p.longitude,latitude:p.latitude})),
   routeSpeeds:Object.keys(ROUTE_SPEEDS),routeArrivals:['stop','wave'],
   instructions:'Return only the proposal object. For moves use known handles and zero-based plot numbers, with no overlapping final positions. Optionally add a route object with handle and speed; speed must be slow, steady or quick. You may include arrival set to stop or wave. For a route-only proposal leave moves empty. The file never runs code or applies changes.',
   proposal:{version:1,kind:type,token,moves:[]}}
 };
}
function exact(o,keys){
 return o!==null&&typeof o==='object'&&!Array.isArray(o)&&Object.keys(o).length===keys.length&&keys.every(k=>Object.hasOwn(o,k));
}
export function planMoves(world,receipt,raw){
 if(!receipt||receipt.worldId!==world.id||receipt.signature!==signature(world))throw Error('The layout changed or this is a different world. Export a fresh workspace.');
 const hasRoute=raw!==null&&typeof raw==='object'&&Object.hasOwn(raw,'route');
 if(!exact(raw,hasRoute?['version','kind','token','moves','route']:['version','kind','token','moves'])
   ||raw.version!==1||raw.kind!==type||raw.token!==receipt.token
   ||!Array.isArray(raw.moves)||raw.moves.length>PLOTS.length||(!raw.moves.length&&!hasRoute))
   throw Error('This is not a matching creative proposal. Export a fresh workspace if needed.');
 const lookup=new Map(records(world).map(({handle,mark})=>[handle,mark]));
 const changed=new Map(),seen=new Set(),diff=[];
 for(const move of raw.moves){
   if(!exact(move,['handle','plot'])||!lookup.has(move.handle)||seen.has(move.handle)
     ||!Number.isInteger(move.plot)||!PLOTS[move.plot])throw Error('Use each known building once and an existing plot.');
   seen.add(move.handle);
   const mark=lookup.get(move.handle);
   if(mark.building.plot===move.plot)continue;
   changed.set(mark.id,move.plot);
   diff.push({name:mark.text,from:mark.building.plot,to:move.plot,id:mark.id});
 }
 const previous=placed(world).map(m=>({id:m.id,plot:m.building.plot}));
 const marks=world.marks.map(m=>changed.has(m.id)?{...m,building:{...m.building,plot:changed.get(m.id)}}:m);
 const next={...world,marks};
 if(new Set(placed(next).map(m=>m.building.plot)).size!==placed(next).length)
   throw Error('Two buildings would occupy the same plot. Nothing was changed.');
 const beforeRoute=routeSpec(world.route,world.marks);
 let walk=null;
 if(hasRoute){
   const withArrival=raw.route&&Object.hasOwn(raw.route,'arrival');
   if(!exact(raw.route,withArrival?['handle','speed','arrival']:['handle','speed'])||!lookup.has(raw.route.handle))throw Error('Use a known building for the route.');
   const id=lookup.get(raw.route.handle).id,target=marks.find(m=>m.id===id);
   const after=routeSpec({target:id,speed:raw.route.speed,arrival:raw.route.arrival},marks);
   if(!after)throw Error('Use an available building and a supported walking pace.');
   const beforeMark=beforeRoute?world.marks.find(m=>m.id===beforeRoute.target):null;
   next.route=after;
   if(JSON.stringify(beforeRoute)!==JSON.stringify(after)||changed.has(id))
    walk={from:beforeMark?{name:beforeMark.text,speed:beforeRoute.speed,plot:beforeMark.building.plot,...(beforeRoute.arrival?{arrival:beforeRoute.arrival}:{})}:null,
     to:{name:target.text,speed:after.speed,plot:target.building.plot,...(after.arrival?{arrival:after.arrival}:{})},spec:after};
 }
 if(!diff.length&&!walk)throw Error('This proposal does not change a building or route.');
 return {diff,walk,next,undo:{worldId:world.id,signature:signature(next),previous,route:beforeRoute}};
}
export function undoMoves(world,undo){
 if(!undo||undo.worldId!==world.id||undo.signature!==signature(world))throw Error('The layout or walking route changed after this proposal. Undo is no longer available.');
 const plots=new Map(undo.previous.map(({id,plot})=>[id,plot]));
 return {...world,route:undo.route??undefined,marks:world.marks.map(m=>plots.has(m.id)?{...m,building:{...m.building,plot:plots.get(m.id)}}:m)};
}
