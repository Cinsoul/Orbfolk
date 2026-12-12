export const FEATURED_EXHIBIT=Object.freeze({
 title:'Aria Code',
 description:'Explore the source for Arthera’s local-first coding assistant.',
 url:'https://github.com/artheras/aria-code'
});

export function exhibitSpec(value){
 const fields=['title','description','url'];
 if(!value||typeof value!=='object'||Array.isArray(value)||Object.keys(value).length!==fields.length||
   !fields.every(key=>Object.hasOwn(value,key)&&typeof value[key]==='string'))return null;
 const {title,description,url}=value;
 const plain=(str,limit)=>str===str.trim()&&str.length<=limit&&!/[<>\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/u.test(str);
 if(!title||!plain(title,64)||!plain(description,140)||!url.startsWith('https://')||!plain(url,240)||/[\\\s]/u.test(url))return null;
 try{
   const parsed=new URL(url);
   if(!parsed.hostname.includes('.')||parsed.hostname.endsWith('.')||parsed.username||parsed.password||parsed.port||parsed.origin==='null'||parsed.href.length>240)return null;
   return {title,description,url:parsed.href};
 }catch{return null;}
}

export function exhibitSource(url){
 const host=new URL(url).hostname;
 if(host==='github.com')return {kind:'GitHub project',host,action:'View on GitHub'};
 if(['youtube.com','www.youtube.com','youtu.be'].includes(host))return {kind:'YouTube demo',host,action:'Watch on YouTube'};
 return {kind:'Website',host,action:'Open website'};
}

export function paintExhibit(container,exhibit){
 container.replaceChildren();
 if(!exhibit)return;
 const {kind,host,action}=exhibitSource(exhibit.url);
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
 container.append(source,title);
 if(exhibit.description)container.append(copy);
 container.append(link);
}
