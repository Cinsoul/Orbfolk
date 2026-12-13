import WorldData from './world-data.js';
import {FIRST_WORLD,directoryWorldId} from './world-directory.js';

export const BACKUP_LIMIT=256*1024;

export function localProfile({name,bio,links}={}){
 if(typeof bio==='string')bio=bio.replace(/[\r\n]+/g,' ');
 const fields=[['name',name,44],['bio',bio,150]];
 for(const [key,value,limit] of fields){
   if(typeof value!=='string'||value.trim().length>limit||/[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(value.trim())||(key==='name'&&!value.trim())){
     throw Error(key==='name'?'Enter a plain display name (up to 44 characters).':'Use a single line of plain text for your bio (up to 150 characters).');
   }
 }
 return {name:name.trim(),bio:bio.trim(),links:Object.keys(WorldData.links).map(type=>({
   type,url:WorldData.social(type,Array.isArray(links)?links.find(x=>x?.type===type)?.url:''),
 })).filter(link=>link.url)};
}

export function updateProfile(world,draft){
 return WorldData.world({...world,avatar:{...world.avatar,...localProfile(draft)}});
}

export function profileBackup(world){
 return {version:1,kind:'orbfolk-private-backup',world:WorldData.world(world)};
}

export function restoreProfileBackup(file){
 if(file?.version!==1||file.kind!=='orbfolk-private-backup'){
   throw Error('Choose a private Orbfolk backup, not a visit or public profile file.');
 }
 return WorldData.world(file.world);
}

// Browsing a world is not a claim of ownership. Only an exact ID explicitly
// entered in the recovery form can supply these editable, public text fields.
export function findPublicProfileDraft(value,reviewed,founderProfile){
 const id=String(value).trim().toLowerCase().replace(/^@/,'');
 if(id.length<3||id.length>32||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(id))return null;
 const entry=[FIRST_WORLD,...reviewed].find(item=>directoryWorldId(item)===id);
 if(!entry)return null;
 const {name,bio,links}=entry===FIRST_WORLD?founderProfile:entry;
 return {id,worldName:entry.world.name,profile:localProfile({name,bio:bio??'',links})};
}
