// Explicit one-shot lookup of one public GitHub release. No tokens, polling,
// arbitrary hosts, asset downloads, repository reads beyond the release, or writes.
export function selectedReleaseLink(raw){
 let u;try{u=new URL(String(raw).trim());}catch{}
 const path=u?.pathname.match(/^\/([A-Za-z0-9][A-Za-z0-9-]{0,38})\/([A-Za-z0-9_.-]{1,100})\/releases\/tag\/(.+)$/);
 if(!u||u.origin!=='https://github.com'||u.username||u.password||u.search||u.hash||!path)
  throw Error('Paste an exact public GitHub release link, ending in /releases/tag/…');
 let tag;try{tag=decodeURIComponent(path[3]);}catch{}
 if(!tag||tag.length>120||tag.split('/').some(part=>!/^[-_A-Za-z0-9+@][-_A-Za-z0-9.+@]*$/.test(part)||part.includes('..')))
  throw Error('Use a valid GitHub release tag link.');
 const [,owner,repo]=path;
 const slug=owner+'/'+repo;
 return {slug,tag,url:'https://github.com/'+slug+'/releases/tag/'+encodeURIComponent(tag)};
}
export function releaseExcerpt(value,limit){
 return Array.from(String(value??'').replace(/[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/gu,' ')
  .replace(/\s+/gu,' ').trim()).reduce((out,c)=>out.length+c.length<=limit?out+c:out,'').trim();
}
export async function readPublicRelease(raw,{signal,fetcher=globalThis.fetch}={}){
 const selected=selectedReleaseLink(raw);
 const response=await fetcher('https://api.github.com/repos/'+selected.slug+'/releases/tags/'+encodeURIComponent(selected.tag),{
  method:'GET',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',cache:'no-store',signal,
  headers:{Accept:'application/vnd.github+json'},
 });
 if(response.status===403||response.status===429)throw Error('GitHub rate limited this lookup. Try later or enter the link manually.');
 if(!response.ok)throw Error('That public release could not be opened. Draft and private releases are not available here.');
 const data=await response.json();
 let source;try{source=selectedReleaseLink(data.html_url);}catch{}
 const published=new Date(data?.published_at);
 if(!source||source.slug.toLowerCase()!==selected.slug.toLowerCase()||source.tag!==selected.tag||data.tag_name!==selected.tag||
  data.draft!==false||typeof data.prerelease!=='boolean'||typeof data.published_at!=='string'||!Number.isFinite(+published))
  throw Error('GitHub did not return the selected published release.');
 return Object.freeze({
  url:source.url,
  title:releaseExcerpt(data.name===source.tag?source.slug.split('/').at(-1)+' '+source.tag:data.name,80)||source.tag,
  release:Object.freeze({tag:source.tag,publishedDay:published.toISOString().slice(0,10),prerelease:data.prerelease,
   excerpt:releaseExcerpt(data.body,220)}),
 });
}
