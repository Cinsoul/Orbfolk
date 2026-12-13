const clean=(v,max)=>typeof v==='string'&&v.trim().length<=max&&!/[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(v)?v.trim():'';
export const CREW_LIMIT=4;
export const CREW_UNIFORMS=['clay','blue','moss'];
export function crewMember({name,role,uniform}={}){
 const label=clean(name,28),duty=clean(role,60);
 return label&&duty&&CREW_UNIFORMS.includes(uniform)?{name:label,role:duty,uniform}:null;
}
export function crewTask(title,destination,places){
 const text=clean(title,100),place=places.find(p=>p.id===destination);
 return text&&place?{title:text,placeId:place.id,place:place.label}:null;
}

export function crewAction(id,{phase,returnedTo,item,delivery,busy},state){
 if(state==='heading'||state==='working'||busy)return 'progress';
 if(id==='rivet'){
   if(phase==='stale'||(phase==='returned'&&returnedTo==='rivet'))return 'recheck';
   return item?'source':'assign';
 }
 if(!item||phase==='stale'||(phase==='returned'&&returnedTo==='rivet'))return 'waiting';
 if(phase==='exhibit')return 'result';
 if(phase==='accepted')return 'showcase';
 if(delivery&&phase==='review')return 'approve';
 return 'import';
}
