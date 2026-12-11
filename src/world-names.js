// Stable world IDs and human-facing display names are separate namespaces.
export function worldNameKey(name) {
 return typeof name==='string'?name.normalize('NFKC')
   .replace(/[\u200B-\u200D\u2060\uFEFF]/gu,'')
   .trim().replace(/\s+/gu,' ').toLowerCase():'';
}
export function worldNameConflict(displayName,records,excludeId=null){
 const key=worldNameKey(displayName);
 if(!key)return null;
 return records.find(record=>record.id!==excludeId&&worldNameKey(record.world.name)===key)??null;
}
