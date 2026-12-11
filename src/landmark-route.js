export const LANDMARKS={
 bayes:{label:'Bayes',title:'Bayes Business School',meta:'2022 · London',role:'Business with Finance · Began undergraduate studies in 2022',mark:'bayes-2021.svg',markAlt:'Bayes Business School historical mark',inside:'Study space',description:'The Drysdale Building at Northampton Square is the reference for this stop. The study space is a simplified model, not a scan or a record of the rooms I used.',links:[['Undergraduate campus','https://www.bayes.citystgeorges.ac.uk/about/find-us'],['Architect’s reference','https://www.lts-architects.co.uk/project/drysdale-building/']]},
 essec:{label:'ESSEC',title:'ESSEC Business School',meta:'2024 · France',role:'Global BBA · Exchange studies',mark:'essec.svg',markAlt:'ESSEC Business School mark',inside:null,description:'The white canopy, dark window frames and glass doors are inspired by the older Cergy entrance. This is an architectural reference, not a recreation of a specific room or a claim about where I studied.',links:[['ESSEC’s 2022 entrance reference','https://essec.edu/fr/actualites/journees-portes-ouvertes-2022-venez-vivre-lexperience-essec-le-29-janvier/']]},
 arthera:{label:'Arthera',title:'Arthera Workshop',meta:'December 2025 · Founding chapter',role:'From building software to naming the project',mark:'arthera.svg',markAlt:'Arthera mark',inside:'Workshop',description:'I began learning to code and building software in May. In December I named the project Arthera and left university to focus on it. This workshop is imagined; it is not an office address or a real interior.',links:[['Arthera official website','https://arthera.xyz/']]},
 'particle-lab':{label:'Orbfolk',title:'Orbfolk',meta:'Orbfolk · Project journal',role:'From a walkable profile to a place people can build',mark:'o-worlds.svg',markAlt:'Orbfolk open-orbit mark',inside:'Exhibition',description:'I started with a white particle planet and a little walker. Then I began asking what would happen if everyone could build a world of their own.',links:[['Orbfolk source','https://github.com/Cinsoul/Orbfolk']]}
};

export const CHAPTER_LANDMARKS=['bayes','essec','particle-lab','arthera'];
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
