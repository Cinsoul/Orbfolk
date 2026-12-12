import {exhibitSpec} from './exhibit.js';
import {planetStyle} from './planet-style.js';
import {routeSpec} from './explorer-route.js';
import {buildingSpec} from './planet-construction.js';
import { appearance, CAPACITY, shapes } from './world-zones.js';
const WorldData=(()=>{
 const themes={snow:[255,255,255],ember:[255,180,128],tide:[145,217,251]},rules=['orbit','attract','drift'],outfits=['sand','moss','lilac'];
 const links={X:['x.com','twitter.com'],Instagram:['instagram.com','www.instagram.com'],YouTube:['youtube.com','www.youtube.com'],GitHub:['github.com'],LinkedIn:['linkedin.com','www.linkedin.com']};
 const str=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
 const valid=s=>typeof s==='string'&&/^[a-zA-Z0-9-]{12,70}$/.test(s);
 const id=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('-');
 function social(type,value){try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&Object.hasOwn(links,type)&&links[type].includes(u.hostname)&&u.pathname!=='/')return u.origin+u.pathname;}catch{}return '';}
 function avatar(a){a=a&&typeof a==='object'?a:{};const list=Array.isArray(a.links)?a.links.slice(0,12):[];return {name:str(a.name,44)||'Explorer',bio:str(a.bio,150),outfit:outfits.includes(a.outfit)?a.outfit:'sand',appearance:appearance(a.appearance),links:Object.keys(links).map(type=>({type,url:social(type,list.find(x=>x?.type===type)?.url)})).filter(x=>x.url)};}
 function piece(x){if(!x||!valid(x.id)||!valid(x.worldId)||!str(x.text,96))throw Error('This landmark is not valid.');const building=x.building===undefined?null:buildingSpec(x.building);
 if(x.building!==undefined&&(!building||x.kind!=='creation'))throw Error('This building design or plot is not supported.');
 const exhibit=building?exhibitSpec(x.exhibit):null;
 return {...(building?{building}:{}),...(exhibit?{exhibit}:{}),id:x.id,worldId:x.worldId,text:str(x.text,96),author:str(x.author,44)||'Explorer',kind:['milestone','creation'].includes(x.kind)?x.kind:'shared',
 details:str(x.details,220),shape:shapes.includes(x.shape)?x.shape:'beacon',archived:x.archived===true};}
 function world(w){if(!w||!valid(w.id)||!str(w.name,46))throw Error('This world file is not valid.');const marks=Array.isArray(w.marks)?w.marks.slice(0,CAPACITY+1).map(piece):[];if(marks.length>CAPACITY)throw Error('This draft can hold up to '+CAPACITY+' items.');if(marks.some(m=>m.worldId!==w.id)||new Set(marks.map(m=>m.id)).size!==marks.length)throw Error('This world contains inconsistent landmarks.');const plots=marks.filter(m=>m.building&&!m.archived).map(m=>m.building.plot);
 if(new Set(plots).size!==plots.length)throw Error('Two buildings occupy the same plot.');
 const route=routeSpec(w.route,marks);
 const style=w.style==null?null:planetStyle(w.style);
 const previous=Object.hasOwn(w,'previousStyle')?{previousStyle:w.previousStyle==null?null:planetStyle(w.previousStyle)}:{};
 return {...previous,...(style?{style}:{}),...(route?{route}:{}),id:w.id,name:str(w.name,46),theme:Object.hasOwn(themes,w.theme)?w.theme:'snow',rule:rules.includes(w.rule)?w.rule:'orbit',avatar:avatar(w.avatar),marks};}
 function file(x){if(!x||x.version!==1)throw Error('This is not a supported Particle Worlds file.');if(x.kind==='visit'){const snapshot=world(x.world);delete snapshot.previousStyle;return {kind:x.kind,world:snapshot};}if(x.kind==='landmark'){const p=piece(x.piece);if(p.building)throw Error('Building designs must be placed by the world owner.');return {kind:x.kind,piece:p};}throw Error('Choose a world visit or landmark file.');}
 function accept(w,p){w=world(w);p=piece(p);if(p.building)throw Error('Building designs must be placed by the world owner.');if(w.id!==p.worldId)throw Error('That landmark belongs to a different world.');if(w.marks.some(m=>m.id===p.id))throw Error('This landmark is already in your world.');if(w.marks.length>=CAPACITY)throw Error('This draft can hold up to '+CAPACITY+' items.');return {...w,marks:[...w.marks,{...p,kind:'shared',archived:false}]};}
 return {themes,rules,outfits,links,str,id,social,world,file,accept};
})();
export default WorldData;
