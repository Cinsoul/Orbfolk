import {founderWorldName} from './founder-world.js';
export const DIRECTORY_PAGE=6;
export const WORLD_FLOWS={orbit:'Orbit',attract:'Gather',drift:'Drift'};
export const FIRST_WORLD={
 id:':founder',name:'Xindi Wang',bio:'Walk from Bayes and ESSEC to the Arthera Workshop and Particle Lab.',
 world:{name:founderWorldName,palette:'snow',rule:'orbit'}
};
export const directoryWorldId=item=>item===FIRST_WORLD?'xindi':item.id;
const keys=s=>String(s).trim().normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
export function findPublicWorlds(reviewed,query,{page=0}={}){
 return directoryPage(reviewed,{query,page,rank:true});
}
export function directoryPage(reviewed,{query='',flow='',page=0,includeFounder=true,following=null,rank=false}={}){
 const raw=String(query).slice(0,120).normalize('NFKC').trim();
 const idOnly=raw.startsWith('@');
 const terms=keys(idOnly?raw.slice(1):raw);
 const phrase=terms.join(' ');
 const filtered=(includeFounder?[FIRST_WORLD,...reviewed]:reviewed).filter(item=>{
  if(following!==null&&!following.has(directoryWorldId(item)))return false;
  if(Object.hasOwn(WORLD_FLOWS,flow)&&item.world.rule!==flow)return false;
  // Search only explicitly public names, not bios, contact details or private files.
  const id=directoryWorldId(item);
  if(idOnly)return terms.length>0&&id.startsWith(phrase);
  const name=keys(item.name+' '+item.world.name+' '+id).join(' ');
  return terms.every(t=>name.includes(t));
 });
 if(rank&&phrase){
  const priority=item=>{
   const id=directoryWorldId(item), name=keys(item.world.name).join(' ');
   return id===phrase?0:name===phrase?1:id.startsWith(phrase)||name.startsWith(phrase)?2:3;
  };
  filtered.sort((a,b)=>priority(a)-priority(b));
 }
 const pages=Math.max(1,Math.ceil(filtered.length/DIRECTORY_PAGE));
 const current=Number.isInteger(page)?Math.min(pages-1,Math.max(0,page)):0;
 return {items:filtered.slice(current*DIRECTORY_PAGE,(current+1)*DIRECTORY_PAGE),current,pages,total:filtered.length};
}

const PUBLIC_ID=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export function publicWorldAt(href,reviewed){
 const ids=new URL(href).searchParams.getAll('world');
 if(!ids.length)return undefined; // ordinary home
 const [id]=ids;
 if(ids.length!==1||id.length<3||id.length>32||!PUBLIC_ID.test(id))return null;
 return id==='xindi'?FIRST_WORLD:reviewed.find(item=>item.id===id)??null;
}
export function publicWorldLink(href,world,reviewed){
 if(!world||(world!==FIRST_WORLD&&!reviewed.includes(world)))return null;
 const url=new URL(href);
 url.search='';url.hash='';
 url.searchParams.set('world',world===FIRST_WORLD?'xindi':world.id);
 return url.toString();
}

export function discoveryVisibility(count){
 return {empty:count===0, search:count>=3, flow:count>=6};
}

export function readWorldFollowing(raw,reviewed){
 try{
  const value=JSON.parse(raw),allowed=new Set([FIRST_WORLD,...reviewed].map(directoryWorldId));
  return new Set(Array.isArray(value)?value.slice(0,300).filter(x=>typeof x==='string'&&allowed.has(x)):[]);
 }catch{return new Set();}
}
