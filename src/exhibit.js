export const FEATURED_EXHIBIT=Object.freeze({
 title:'Aria Code',
 description:'Explore the source for Arthera’s local-first coding assistant.',
 url:'https://github.com/artheras/aria-code'
});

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

export function exhibitSpec(value){
 const fields=['title','description','url'];
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).some(key=>!fields.includes(key)&&key!=='previewImage')||
   !fields.every(key=>Object.hasOwn(value,key)&&typeof value[key]==='string'))return null;
 const {title,description,url}=value;
 const plain=(str,limit)=>str===str.trim()&&str.length<=limit&&!/[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(str);
 if(!title||!plain(title,64)||!plain(description,140)||!url.startsWith('https://')||!plain(url,240)||/[\\\s]/u.test(url))return null;
 try{
   const parsed=new URL(url);
   if(!parsed.hostname.includes('.')||parsed.hostname.endsWith('.')||parsed.username||parsed.password||parsed.port||parsed.origin==='null'||parsed.href.length>240)return null;
   const preview=Object.hasOwn(value,'previewImage')?screenshotUrl(value.previewImage):'';
   if(Object.hasOwn(value,'previewImage')&&!preview)return null;
   return {title,description,url:parsed.href,...(preview?{previewImage:preview}:{})};
 }catch{return null;}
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
 const host=new URL(url).hostname;
 if(host==='github.com')return {kind:'GitHub project',host,action:'View on GitHub'};
 if(['youtube.com','www.youtube.com','m.youtube.com','youtu.be'].includes(host))return {kind:'YouTube demo',host,action:'Watch on YouTube'};
 return {kind:'Website',host,action:'Open website'};
}

export function paintExhibit(container,exhibit,{image='',caption=''}={}){
 container.replaceChildren();
 if(!exhibit)return;
 const {kind,host,action}=exhibitSource(exhibit.url);
 const video=youtubeVideoId(exhibit.url), custom=image||screenshotUrl(exhibit.previewImage);
 const cover=video?'https://i.ytimg.com/vi/'+video+'/mqdefault.jpg':'';
 const preview=custom||cover;
 if(preview){
   const figure=document.createElement('figure'),img=document.createElement('img');
   figure.className='exhibit-screenshot';
   const setAlt=type=>{img.alt=exhibit.title+' '+type;};
   setAlt(custom?'interface screenshot':'video thumbnail');img.loading='lazy';img.decoding='async';img.referrerPolicy='no-referrer';
   const credit=document.createElement('figcaption');credit.textContent=caption||(custom?'Screenshot provided by the exhibitor':'YouTube thumbnail');
   img.addEventListener('error',()=>{
     if(cover&&img.src!==cover){setAlt('video thumbnail');credit.textContent='YouTube thumbnail';img.src=cover;return;}
     img.hidden=true;credit.textContent='Preview image unavailable';
   });
   figure.append(img,credit);container.append(figure);img.src=preview;
 }
 const source=document.createElement('p'),title=document.createElement('h3'),copy=document.createElement('p'),link=document.createElement('a');
 source.className='folio';source.textContent=kind+' · '+host;
 title.textContent=exhibit.title;
 copy.className='soft';copy.textContent=exhibit.description;
 link.className='secondary exhibit-link';link.textContent=action;link.href=exhibit.url;
 link.target='_blank';link.rel='noopener noreferrer';link.referrerPolicy='no-referrer';
 const ns='http://www.w3.org/2000/svg',arrow=document.createElementNS(ns,'svg'),stroke=document.createElementNS(ns,'path');
 for(const [k,v] of Object.entries({viewBox:'0 0 16 16',width:'14',height:'14','aria-hidden':'true'}))arrow.setAttribute(k,v);
 for(const [k,v] of Object.entries({d:'M4 12 12 4M5 4h7v7',fill:'none',stroke:'currentColor','stroke-width':'1.4','stroke-linecap':'round','stroke-linejoin':'round'}))stroke.setAttribute(k,v);
 arrow.append(stroke);link.append(arrow);
 const meta=document.createElement('div');meta.className='exhibit-meta';meta.append(source);
 if(githubRepository(exhibit.url)){
   const stars=document.createElement('span');stars.className='exhibit-stars';
   stars.textContent='Checking GitHub stars…';stars.setAttribute('role','status');
   meta.append(stars);
   fetchStars(exhibit.url).then(count=>{
     stars.textContent=count===null?'GitHub stars unavailable':new Intl.NumberFormat().format(count)+' GitHub '+(count===1?'star':'stars');
     if(count!==null){
       const star=document.createElementNS(ns,'svg'),outline=document.createElementNS(ns,'path');
       for(const [k,v] of Object.entries({viewBox:'0 0 16 16',width:'14',height:'14','aria-hidden':'true'}))star.setAttribute(k,v);
       for(const [k,v] of Object.entries({d:'m8 1.5 2 4 4.5.65-3.25 3.16.77 4.46L8 11.66l-4.02 2.11.77-4.46L1.5 6.15 6 5.5 8 1.5Z',fill:'none',stroke:'currentColor','stroke-linejoin':'round'}))outline.setAttribute(k,v);
       star.append(outline);stars.prepend(star);
     }
   });
 }
 container.append(meta,title);
 if(exhibit.description)container.append(copy);
 container.append(link);
}
