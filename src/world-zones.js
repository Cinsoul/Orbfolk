import {exhibitSpec} from './exhibit.js';
import {buildingSpec} from './planet-construction.js';
export const ZONES=['Milestones','Creations','Shared','Archive'];
export const CAPACITY=60,SURFACE_LIMIT=3,PAGE_SIZE=5;
export const shapes=['beacon','keepsake','constellation'];
export const appearanceOptions=Object.freeze({
 hair:Object.freeze(['none','crop','wave','bun']),
 glasses:Object.freeze(['none','round','square']),
 skin:Object.freeze(['porcelain','warm','brown','deep'])
});
export const silhouetteOptions=Object.freeze(['scout','voxel','relay']);
export function appearance(a){
 const look=Object.fromEntries(Object.entries(appearanceOptions).map(([key,choices])=>[key,choices.includes(a?.[key])?a[key]:choices[0]]));
 if(silhouetteOptions.includes(a?.silhouette))look.silhouette=a.silhouette;
 return look;
}
export function visibleItems(marks,zone){
 return marks.filter(m=>zone===3?m.archived:!m.archived&&(zone===0?m.kind==='milestone':zone===1?m.kind==='creation':m.kind==='shared')).reverse();
}
export function surfaceItems(marks,zone){
 return zone===3?[]:visibleItems(marks,zone).slice(0,SURFACE_LIMIT);
}
export function pageItems(marks,zone,requested){
 const items=visibleItems(marks,zone),pages=Math.max(1,Math.ceil(items.length/PAGE_SIZE));
 const page=Math.max(0,Math.min(pages-1,Number.isInteger(requested)?requested:0));
 return {count:items.length,pages,page,items:items.slice(page*PAGE_SIZE,(page+1)*PAGE_SIZE)};
}
export function shareAvatar(a,opt={}){
 return {name:a.name,outfit:a.outfit,appearance:appearance(a.appearance),bio:opt.bio?a.bio:'',links:opt.links?a.links.map(({type,url})=>({type,url})):[]};
}
export function publicCharacter(w,id,opt={}){
 const selected=new Set(Array.isArray(opt.linkTypes)?opt.linkTypes:[]);
 const selectedBuildings=new Set(Array.isArray(opt.buildingIds)?opt.buildingIds:[]);
 const selectedExhibits=new Set(Array.isArray(opt.exhibitIds)?opt.exhibitIds:[]);
 const chosen=w.marks?.filter(m=>!m.archived&&m.building&&selectedBuildings.has(m.id))??[];
 const pin=chosen.find(m=>m.id===opt.pinnedBuildingId)?.building.plot;
 const buildings=chosen.map(m=>{
    const exhibit=selectedExhibits.has(m.id)?exhibitSpec(m.exhibit):null;
    return {name:m.text,...buildingSpec(m.building),...(exhibit?{exhibit}:{})};
  });
 const {name,bio,links,outfit,appearance:look}=shareAvatar(w.avatar,{bio:opt.bio===true,links:true});
 return {version:1,id,name,bio,links:links.filter(link=>selected.has(link.type)),outfit,appearance:look,world:{name:w.name,palette:w.theme,rule:w.rule,...(w.style?{style:structuredClone(w.style)}:{}),...(buildings.length?{buildings}:{}),...(pin===undefined?{}:{pinnedPlot:pin})}};
}
