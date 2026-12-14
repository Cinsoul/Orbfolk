import {FIRST_WORLD,publicWorldAt,publicWorldLink} from './world-directory.js';
import {exhibitSpec} from './exhibit.js';

export const LANDMARKS={
 bayes:{label:'Bayes',title:'Bayes Business School',meta:'2022 · London',role:'Business with Finance · Began undergraduate studies in 2022',mark:'bayes-2021.svg',markAlt:'Bayes Business School historical mark',inside:'Study space',description:'The Drysdale Building at Northampton Square is the reference for this stop. The study space is a simplified model, not a scan or a record of the rooms I used.',links:[['Undergraduate campus','https://www.bayes.citystgeorges.ac.uk/about/find-us'],['Architect’s reference','https://www.lts-architects.co.uk/project/drysdale-building/']]},
 essec:{label:'ESSEC',title:'ESSEC Business School',meta:'2024 · France',role:'Global BBA · Exchange studies',mark:'essec.svg',markAlt:'ESSEC Business School mark',inside:null,description:'The white canopy, dark window frames and glass doors are inspired by the older Cergy entrance. This is an architectural reference, not a recreation of a specific room or a claim about where I studied.',links:[['ESSEC’s 2022 entrance reference','https://essec.edu/fr/actualites/journees-portes-ouvertes-2022-venez-vivre-lexperience-essec-le-29-janvier/']]},
 arthera:{label:'Arthera',title:'Arthera Workshop',meta:'December 2025 · Founding chapter',role:'From building software to naming the project',mark:'arthera.svg',markAlt:'Arthera mark',inside:'Workshop',description:'I began learning to code and building software in May. In December I named the project Arthera and left university to focus on it. This workshop is imagined; it is not an office address or a real interior.',links:[['Arthera official website','https://arthera.xyz/']]},
 'particle-lab':{label:'Orbfolk',title:'Orbfolk',meta:'Orbfolk · Project journal',role:'From a walkable profile to a place people can build',mark:'o-worlds.svg',markAlt:'Orbfolk open-orbit mark',inside:'Plaza',description:'Orbfolk began with a white particle planet and a little walker. This open plaza is now the way to visit other public worlds.',links:[['Orbfolk source','https://github.com/Cinsoul/Orbfolk']]}
};

export const CHAPTER_LANDMARKS=['bayes','essec','particle-lab','arthera'];

// Story order is chronological, independently of the geographic orbit order.
export const FOUNDER_CHAPTERS={
 bayes:{date:'2022',datetime:'2022',title:'Bayes',summary:'I began studying Business with Finance in London.'},
 essec:{date:'2024',datetime:'2024',title:'ESSEC',summary:'I joined the Global BBA programme on exchange in France.'},
 arthera:{date:'May–Dec 2025',datetime:null,title:'Arthera Workshop',summary:'I started building software. By December, the project had a name.'},
 'particle-lab':{date:'Now',datetime:null,title:'Orbfolk',summary:'A personal world became a place others could build with me.'}
};

export function featuredFounderChapter(painted,center,width,previous){
 if(!(width>0)||!Number.isFinite(center))return null;
 const visible=painted.filter(({id,view})=>Object.hasOwn(FOUNDER_CHAPTERS,id)&&Number.isFinite(view?.x));
 const closest=visible.reduce((best,next)=>!best||Math.abs(next.view.x-center)<Math.abs(best.view.x-center)?next:best,null);
 if(!closest)return null;
 const prior=visible.find(({id})=>id===previous);
 return prior&&Math.abs(prior.view.x-center)-Math.abs(closest.view.x-center)<width*.055?prior.id:closest.id;
}

export function routeStop(mode,turn,unit){
 if(mode!=='seed'||!Number.isFinite(turn)||!Number.isFinite(unit)||unit<=0)return null;
 const slot=((Math.floor(turn/unit)%4)+4)%4;
 const id=CHAPTER_LANDMARKS[slot];
 return id?{id,offset:turn/unit-Math.floor(turn/unit)-.5}:null;
}

// Only the public founder's explicitly supported stops can be opened by URL.
export function publicLandmarkAt(href){
 const url=new URL(href),world=url.searchParams.getAll('world'),places=url.searchParams.getAll('place');
 if(world.length!==1||world[0]!=='xindi'||places.length!==1)return null;
 const id=places[0]==='orbfolk'?'particle-lab':places[0];
 return Object.hasOwn(LANDMARKS,id)?id:null;
}

export function publicLandmarkLink(href,id){
 if(!Object.hasOwn(LANDMARKS,id))return null;
 const url=new URL(href);url.search='';url.hash='';
 url.searchParams.set('world','xindi');url.searchParams.set('place',id==='particle-lab'?'orbfolk':id);
 return url.toString();
}

// A public route matches a reviewed work, never a local object or a URL from the query.
const founderWorkKeys=new Set(['aria-code','arthera-site']);
function publicWorkTag(exhibit){
 const work=exhibitSpec(exhibit);
 if(!work)return null;
 // Version-neutral link fingerprint; the public destination is still read from the catalog.
 let hash=0xcbf29ce484222325n;
 for(const c of work.url)hash=BigInt.asUintN(64,(hash^BigInt(c.codePointAt(0)))*0x100000001b3n);
 return hash.toString(16).padStart(16,'0');
}

export function publicWorkLink(href,world,reviewed,key){
 const base=publicWorldLink(href,world,reviewed);
 if(!base)return null;
 if(world===FIRST_WORLD){
   if(!founderWorkKeys.has(key))return null;
   const url=new URL(publicLandmarkLink(base,'arthera'));
   url.searchParams.set('work',key);
   return url.toString();
 }
 if(typeof key!=='string'||!/^plot-[0-7]$/.test(key))return null;
 const plot=Number(key.slice(5)),tag=publicWorkTag(world.world?.buildings?.find(b=>b.plot===plot)?.exhibit);
 if(!tag)return null;
 const url=new URL(base);url.searchParams.set('work',key+'-'+tag);
 return url.toString();
}

export function publicWorkAt(href,reviewed){
 const url=new URL(href), keys=url.searchParams.getAll('work');
 if(!keys.length)return undefined;
 const world=publicWorldAt(href,reviewed);
 if(!world||keys.length!==1)return null;
 const [key]=keys;
 if(world===FIRST_WORLD){
   return publicLandmarkAt(href)==='arthera'&&founderWorkKeys.has(key)?{world,key,place:'arthera'}:null;
 }
 if(url.searchParams.has('place'))return null;
 const parsed=/^plot-([0-7])-([a-f0-9]{16})$/.exec(key);
 if(!parsed)return null;
 const matches=(world.world?.buildings??[]).filter(b=>publicWorkTag(b.exhibit)===parsed[2]);
 // If a work has moved, follow it only when exactly one review-listed building matches.
 const building=matches.find(b=>b.plot===Number(parsed[1]))??(matches.length===1?matches[0]:null);
 return building?{world,key:'plot-'+building.plot,plot:building.plot}:null;
}

// Plain share links get a default landing. Deep links and incoming notes own their entry.
export function sharedWorldLandingPlot(href,reviewed){
 const url=new URL(href);
 if(url.hash||url.searchParams.has('place')||url.searchParams.has('work'))return null;
 const record=publicWorldAt(href,reviewed);
 if(!record||record===FIRST_WORLD)return null;
 const plot=record.world?.pinnedPlot;
 return Number.isInteger(plot)&&record.world.buildings?.some(b=>b.plot===plot)?plot:null;
}

export function workshopBrief(href,topic,proposal){
 const topics={demo:'Demo feedback',integration:'Integration idea',other:'Other collaboration'};
 if(!Object.hasOwn(topics,topic)||typeof proposal!=='string'||!proposal.trim()||proposal.trim().length>600)return null;
 return [
  'Collaboration draft · Arthera Workshop',
  'Topic: '+topics[topic],
  'Workshop: '+publicLandmarkLink(href,'arthera'),
  '',
  proposal.trim()
 ].join('\n');
}


// The plaque stays beside its ground anchor, clear of the model and actors.
export function founderPlaquePosition(anchor,size,width,obstacles,height=size/2,labelHeight=20){
 if(!anchor||!(size>0)||!(width>0))return null;
 const {x,y}=anchor,h=labelHeight,margin=5;
 const clamp=(n,a,b)=>Math.min(b,Math.max(a,n));
 const candidates=[[x+8,y+3],[x-width-8,y+3],[x-width/2,y+10],[x+12,y+21],[x-width-12,y+21],
   [x-width/2,y+29],[x,y+27],[x-width,y+27],[x-width/2,y+39],[x-width,y+39],[x,y+39]];
 // Desktop's taller clickable label may need room beyond the first row
 // of candidates when the full globe is small and actors cluster there.
 if(labelHeight>20)for(const offset of [36,50])candidates.push(
   [x+offset,y+5],[x-width-offset,y+5],[x+offset,y-25],[x-width-offset,y-25],
   [x-width/2,y+offset],[x-width/2,y-h-offset]
 );
 const fits=(left,top)=>obstacles.every(({left:l,top:t,right:r,bottom:b})=>left+width+3<=l||left>=r+3||top+h+3<=t||top>=b+3);
 for(const [xx,yy] of candidates){
  const left=clamp(xx,margin,size-width-margin),top=clamp(yy,margin,height-h-margin);
  if(Math.abs(clamp(x,left,left+width)-x)<=(labelHeight>20?54:38)&&fits(left,top))return {left,top,
   joinX:clamp(x,left,left+width),joinY:clamp(y,top,top+h)};
 }
 return null;
}
