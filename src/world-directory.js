export const DIRECTORY_PAGE=6;
export const WORLD_FLOWS={orbit:'Orbit',attract:'Gather',drift:'Drift'};
export const FIRST_WORLD={
 id:':founder',name:'Xindi Wang',bio:'Follow the chapters from Bayes and ESSEC to the Arthera workshop.',
 world:{name:'The First World',palette:'snow',rule:'orbit'}
};
const keys=s=>String(s).trim().normalize('NFKC').toLowerCase().split(/\s+/).filter(Boolean);
export function directoryPage(reviewed,{query='',flow='',page=0}={}){
 const terms=keys(String(query).slice(0,120));
 const filtered=[FIRST_WORLD,...reviewed].filter(item=>{
  if(Object.hasOwn(WORLD_FLOWS,flow)&&item.world.rule!==flow)return false;
  // Search only explicitly public names, not bios, contact details or private files.
  const name=keys(item.name+' '+item.world.name).join(' ');
  return terms.every(t=>name.includes(t));
 });
 const pages=Math.max(1,Math.ceil(filtered.length/DIRECTORY_PAGE));
 const current=Number.isInteger(page)?Math.min(pages-1,Math.max(0,page)):0;
 return {items:filtered.slice(current*DIRECTORY_PAGE,(current+1)*DIRECTORY_PAGE),current,pages,total:filtered.length};
}
