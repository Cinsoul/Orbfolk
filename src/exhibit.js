export const ARTHERA_WEBSITE=Object.freeze({
 title:'Arthera',
 description:'Open-source, local-first AI for coding, quantitative analysis, and operations.',
 url:'https://arthera.xyz/'
});

export const FEATURED_EXHIBIT=Object.freeze({
 title:'Aria Code',
 description:'Explore the source for Arthera’s local-first coding assistant.',
 url:'https://github.com/artheras/aria-code'
});

export const ARIA_CODE_DEMO = 'https://raw.githubusercontent.com/artheras/aria-code/efbaa980945c2f6550a9ea79310e3e6f94b2016d/docs/assets/demo-coding.gif';

// Only ordinary GitHub-hosted raster files. Never embed arbitrary sites or SVG.
export function screenshotUrl(value){
 if(typeof value!=='string'||value.length>240||
    !/^https:\/\/(?:github\.com|raw\.githubusercontent\.com)\/[\w./-]+$/u.test(value))return '';
 const url=new URL(value),parts=url.pathname.slice(1).split('/');
 if(value!==url.href||parts.some(part=>!part||part==='.'||part==='..')||
    !/\.(?:png|jpe?g|webp)$/i.test(parts.at(-1)))return '';
 if(url.hostname==='github.com'&&parts[2]==='blob')parts.splice(2,1);
 else if(url.hostname!=='raw.githubusercontent.com')return '';
 if(parts.length<4)return '';
 const raw='https://raw.githubusercontent.com/'+parts.join('/');
 return raw.length<=240?raw:'';
}

export function githubRepository(value){
 try{
   const url=new URL(value);
   if(url.origin!=='https://github.com'||url.username||url.password)return null;
   const match=/^\/([a-z0-9](?:[a-z0-9-]{0,38}))\/([a-z0-9_.-]{1,100})\/?$/iu.exec(url.pathname);
   if(!match||match[2]==='.'||match[2]==='..')return null;
   return (match[1]+'/'+match[2]).toLowerCase();
 }catch{return null;}
}

export function createStarLookup(fetcher=globalThis.fetch, now=Date.now){
 const cache=new Map();
 return url=>{
   const repo=githubRepository(url);
   if(!repo)return Promise.resolve(null);
   const saved=cache.get(repo);
   if(saved&&saved.expires>now())return saved.result;
   if(cache.size>=50)cache.delete(cache.keys().next().value);
   const row={expires:Infinity,result:null};
   row.result=Promise.resolve().then(()=>fetcher('https://api.github.com/repos/'+repo,{
     headers:{Accept:'application/vnd.github+json'},credentials:'omit',referrerPolicy:'no-referrer',
     redirect:'error',signal:AbortSignal.timeout(5000)
   })).then(res=>res.ok?res.json():null).then(data=>{
     const count=data?.stargazers_count;
     return data?.private===false&&data.full_name?.toLowerCase()===repo&&Number.isSafeInteger(count)&&count>=0?count:null;
   }).catch(()=>null).then(count=>{
     row.expires=now()+(count===null?45000:300000);
     return count;
   });
   cache.set(repo,row);
   return row.result;
 };
}
const fetchStars=createStarLookup();

const plain=(str,limit)=>str===str.trim()&&str.length<=limit&&!/[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(str);
function publicHttps(value){
 if(typeof value!=='string'||!value.startsWith('https://')||!plain(value,240)||/[\\\s]/u.test(value))return null;
 try{
   const u=new URL(value);
   return u.hostname.includes('.')&&!u.hostname.endsWith('.')&&!u.username&&!u.password&&!u.port&&u.href.length<=240?u.href:null;
 }catch{return null;}
}

export function exhibitSpec(value){
 const fields=['title','description','url'],optional=['demoUrl','previewImage'];
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!fields.includes(key)&&!optional.includes(key))||
   !fields.every(key=>Object.hasOwn(value,key)&&typeof value[key]==='string'))return null;
 const {title,description}=value;
 if(!title||!plain(title,64)||!plain(description,140))return null;
 const url=publicHttps(value.url);
 if(!url)return null;
 const demo=Object.hasOwn(value,'demoUrl')?publicHttps(value.demoUrl):null;
 const preview=Object.hasOwn(value,'previewImage')?screenshotUrl(value.previewImage):'';
 if(Object.hasOwn(value,'demoUrl')&&!demo||Object.hasOwn(value,'previewImage')&&!preview)return null;
 return {title,description,url,...(demo&&demo!==url?{demoUrl:demo}:{}),...(preview?{previewImage:preview}:{})};
}

// Owner card edits display content, never geometry, archive state or publication.
export function landmarkCopy(story,work){
 const details=typeof story==='string'?story.trim().slice(0,220):'';
 const fields=Object.fromEntries(['title','url','description','demoUrl','previewImage'].flatMap(key=>{
  const value=typeof work?.[key]==='string'?work[key].trim():'';
  return value?[[key,value]]:[];
 }));
 if(!Object.keys(fields).length)return {details,exhibit:null};
 const exhibit=exhibitSpec({description:'',title:'',url:'',...fields});
 if(!exhibit){
   if(fields.demoUrl&&!publicHttps(fields.demoUrl))throw Error('Use a public HTTPS link for the demo.');
   throw Error('Add a work title and an HTTPS link. Any preview image must be a public PNG, JPEG or WebP on GitHub.');
 }
 return {details,exhibit};
}

export function youtubeVideoId(value){
 try{
   const url=new URL(value);
   if(url.protocol!=='https:'||url.username||url.password||url.port)return null;
   const hosts=['youtube.com','www.youtube.com','m.youtube.com'];
   const id=url.hostname==='youtu.be' ? /^\/([^/]+)\/?$/.exec(url.pathname)?.[1]
     : hosts.includes(url.hostname) ? (url.pathname==='/watch'?url.searchParams.get('v'):
       /^\/(?:shorts|embed|live)\/([^/]+)\/?$/.exec(url.pathname)?.[1]) : null;
   return /^[A-Za-z0-9_-]{11}$/.test(id??'')?id:null;
 }catch{return null;}
}

export function exhibitSource(url){
 const {hostname:host,pathname}=new URL(url);
 if(['x.com','www.x.com','twitter.com','www.twitter.com'].includes(host)&&/^\/[\w]{1,15}\/status\/\d+\/?$/.test(pathname))return {kind:'X post',host,action:'View post on X'};
 if(host==='github.com')return {kind:'GitHub project',host,action:'View on GitHub'};
 if(['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(host))return {kind:'YouTube demo',host,action:'Watch on YouTube'};
 return {kind:'Website',host,action:'Open website'};
}

// Use the link itself for a sensible label; the quick flow does not fetch titles.
export function firstWorkExhibit(rawLink,rawTitle=''){
 const url=publicHttps(typeof rawLink==='string'?rawLink.trim():'');
 if(!url)throw Error('Enter a public HTTPS link to your work.');
 const parsed=new URL(url);
 const privateKey=/^(?:token|access[_-]?token|api[_-]?key|password|signature|auth|sig|code|x-amz-.+)$/i;
 if([...parsed.searchParams.keys()].some(key=>privateKey.test(key)))
   throw Error('This URL looks private. Paste the public share link instead.');
 const repo=githubRepository(url);
 const suggested=repo?parsed.pathname.split('/')[2].replace(/[-_]+/g,' '):
   youtubeVideoId(url)?'YouTube video':parsed.hostname.replace(/^www\./i,'');
 const title=(typeof rawTitle==='string'?rawTitle.trim():'')||suggested.trim().slice(0,64).trim()||'My first work';
 const exhibit=exhibitSpec({title,description:'',url});
 if(!exhibit)throw Error('Enter a plain title of up to 64 characters.');
 return exhibit;
}

const iconPaths={
 globe:'M14.5 8a6.5 6.5 0 1 1-13 0 6.5 6.5 0 0 1 13 0ZM1.5 8h13M8 1.5c1.5 1.8 2.2 4 2.2 6.5S9.5 12.7 8 14.5M8 1.5C6.5 3.3 5.8 5.5 5.8 8s.7 4.7 2.2 6.5',
 external:'M4 12 12 4M5 4h7v7',
 play:'m6 3 7 5-7 5Z',
 star:'m8 1.5 2 4 4.5.65-3.25 3.16.77 4.46L8 11.66l-4.02 2.11.77-4.46L1.5 6.15 6 5.5 8 1.5Z'
};
function icon(type){
 const ns='http://www.w3.org/2000/svg',svg=document.createElementNS(ns,'svg'),path=document.createElementNS(ns,'path');
 for(const [k,v] of Object.entries({viewBox:'0 0 16 16','aria-hidden':'true',focusable:'false'}))svg.setAttribute(k,v);
 for(const [k,v] of Object.entries({d:iconPaths[type],fill:type==='play'?'currentColor':'none',stroke:'currentColor','stroke-width':'1.25','stroke-linecap':'round','stroke-linejoin':'round'}))path.setAttribute(k,v);
 svg.append(path);return svg;
}
let nextCard=0;

export function paintExhibit(container,exhibit,{image='',caption='',showAction=false,loadMetadata=true,sourceLabel=''}={}){
 container.replaceChildren();
 if(!exhibit)return;
 const primary=exhibit.demoUrl??exhibit.url;
 const {kind,host,action:sourceAction}=exhibitSource(primary),action=exhibit.demoUrl?'Watch demo':sourceAction;
 const video=youtubeVideoId(primary),demo=Boolean(exhibit.demoUrl||video);
 const custom=image||screenshotUrl(exhibit.previewImage);
 const cover=video?'https://i.ytimg.com/vi/'+video+'/mqdefault.jpg':'';
 const preview=loadMetadata?(custom||cover):'';
 const link=document.createElement('a');link.className='exhibit-link';
 link.href=primary;link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';
 link.setAttribute('aria-label',action+': '+exhibit.title+' (opens in a new tab)');
 const mark=document.createElement('span');mark.className='exhibit-mark';mark.setAttribute('aria-hidden','true');
 if(host==='github.com'&&!demo){
   const github=document.createElement('img');github.src=new URL('./github-mark.svg',import.meta.url).href;
   github.alt='';github.width=19;github.height=19;mark.append(github);
 }else mark.append(icon(demo?'play':'globe'));
 mark.hidden=Boolean(preview);
 if(preview){
   const visual=document.createElement('span'),img=document.createElement('img');visual.className='exhibit-screenshot';
   img.alt=custom?(caption||exhibit.title+' interface screenshot'):exhibit.title+' video thumbnail';
   img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
   if(caption)img.title=caption;
   img.addEventListener('error',()=>{
     if(cover&&img.src!==cover){img.alt=exhibit.title+' video thumbnail';img.removeAttribute('title');img.src=cover;return;}
     visual.remove();mark.hidden=false;
   });
   visual.append(img);
   if(demo){
     const play=document.createElement('span');play.className='exhibit-play';play.append(icon('play'));visual.append(play);
   }
   link.append(visual);img.src=preview;
 }
 const row=document.createElement('span'),body=document.createElement('span'),title=document.createElement('strong'),meta=document.createElement('span');
 const outward=document.createElement('span'),source=document.createElement('span');
 row.className='exhibit-summary';body.className='exhibit-copy';title.className='exhibit-title';
 outward.className='exhibit-outward';
 if(showAction&&!exhibit.demoUrl){outward.classList.add('exhibit-outward-labeled');outward.textContent=action;}
 outward.append(icon('external'));
 meta.className='exhibit-meta';meta.id='exhibit-source-'+(++nextCard);source.className='exhibit-host';
 link.setAttribute('aria-describedby',meta.id);
 title.textContent=exhibit.title;
 const platform=host==='github.com'?'GitHub':kind==='YouTube demo'?'YouTube':kind==='X post'?'X':host;
 source.textContent=sourceLabel||(exhibit.demoUrl?action+' · '+platform:platform);meta.append(source);
 const repository=githubRepository(exhibit.url);
 if(repository&&loadMetadata&&!exhibit.demoUrl){
   const stars=document.createElement('span');stars.className='exhibit-stars';stars.hidden=true;meta.append(stars);
   fetchStars(exhibit.url).then(count=>{
     if(count===null)return;
     const number=new Intl.NumberFormat().format(count);
     const visible=document.createElement('span');visible.setAttribute('aria-hidden','true');visible.textContent=number;
     const assistive=document.createElement('span');assistive.className='exhibit-assistive';
     assistive.textContent=number+' GitHub '+(count===1?'star':'stars');
     stars.append(icon('star'),visible,assistive);
     stars.hidden=false;
   });
 }
 body.append(title,meta);
 if(exhibit.description){
   const copy=document.createElement('span');copy.className='exhibit-description';
   copy.id=meta.id+'-description';copy.textContent=exhibit.description;body.append(copy);
   link.setAttribute('aria-describedby',meta.id+' '+copy.id);
 }
 row.append(mark,body,outward);link.append(row);container.append(link);
 if(exhibit.demoUrl){
   const sourceLink=document.createElement('a');
   sourceLink.className='exhibit-demo-source';sourceLink.href=exhibit.url;
   sourceLink.target='_blank';sourceLink.rel='noopener noreferrer';sourceLink.referrerPolicy='no-referrer';
   sourceLink.textContent=repository?'GitHub source':'Open project';
   sourceLink.setAttribute('aria-label',sourceLink.textContent+': '+exhibit.title+' (opens in a new tab)');
   container.append(sourceLink);
 }

}
