const WorldData=(()=>{
 const themes={snow:[255,255,255],ember:[255,180,128],tide:[145,217,251]},rules=['orbit','attract','drift'],outfits=['sand','moss','lilac'];
 const links={X:['x.com','twitter.com'],Instagram:['instagram.com','www.instagram.com'],YouTube:['youtube.com','www.youtube.com'],GitHub:['github.com'],LinkedIn:['linkedin.com','www.linkedin.com']};
 const str=(s,n)=>typeof s==='string'?s.trim().slice(0,n):'';
 const valid=s=>typeof s==='string'&&/^[a-zA-Z0-9-]{12,70}$/.test(s);
 const id=()=>Array.from(crypto.getRandomValues(new Uint32Array(4)),x=>x.toString(16).padStart(8,'0')).join('-');
 function social(type,value){try{const u=new URL(value);if(u.protocol==='https:'&&!u.username&&!u.password&&!u.port&&Object.hasOwn(links,type)&&links[type].includes(u.hostname)&&u.pathname!=='/')return u.origin+u.pathname;}catch{}return '';}
 function avatar(a){a=a&&typeof a==='object'?a:{};const list=Array.isArray(a.links)?a.links.slice(0,12):[];return {name:str(a.name,44)||'Explorer',bio:str(a.bio,150),outfit:outfits.includes(a.outfit)?a.outfit:'sand',links:Object.keys(links).map(type=>({type,url:social(type,list.find(x=>x?.type===type)?.url)})).filter(x=>x.url)};}
 function piece(x){if(!x||!valid(x.id)||!valid(x.worldId)||!str(x.text,96))throw Error('This landmark is not valid.');return {id:x.id,worldId:x.worldId,text:str(x.text,96),author:str(x.author,44)||'Explorer'};}
 function world(w){if(!w||!valid(w.id)||!str(w.name,46))throw Error('This world file is not valid.');const marks=Array.isArray(w.marks)?w.marks.slice(0,12).map(piece):[];if(marks.some(m=>m.worldId!==w.id)||new Set(marks.map(m=>m.id)).size!==marks.length)throw Error('This world contains inconsistent landmarks.');return {id:w.id,name:str(w.name,46),theme:Object.hasOwn(themes,w.theme)?w.theme:'snow',rule:rules.includes(w.rule)?w.rule:'orbit',avatar:avatar(w.avatar),marks};}
 function file(x){if(!x||x.version!==1)throw Error('This is not a supported Particle Worlds file.');if(x.kind==='visit')return {kind:x.kind,world:world(x.world)};if(x.kind==='landmark')return {kind:x.kind,piece:piece(x.piece)};throw Error('Choose a world visit or landmark file.');}
 function accept(w,p){w=world(w);p=piece(p);if(w.id!==p.worldId)throw Error('That landmark belongs to a different world.');if(w.marks.some(m=>m.id===p.id))throw Error('This landmark is already in your world.');if(w.marks.length>=12)throw Error('This prototype holds up to 12 landmarks.');return {...w,marks:[...w.marks,p]};}
 return {themes,rules,outfits,links,str,id,social,world,file,accept};
})();
export default WorldData;
