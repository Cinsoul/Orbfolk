import {STARTER_BUILDINGS,worldPoint} from './planet-construction.js';
import {planSurfaceWalk,sampleSurfaceWalk,projectSurfacePose} from './surface-walk.js';

const point=(longitude,latitude)=>worldPoint({longitude,latitude});
const paths={
 rivet:[[1.03,1.18],[1.74,1.30],[.46,1.02],[-.12,1.15],[.34,1.30]],
 frame:[[2.22,1.23],[2.67,1.10],[1.49,1.36],[2.00,1.02],[2.36,1.35]],
};
export const CREW_STATIONS={
 arthera:{label:'Arthera Workshop',point:point(STARTER_BUILDINGS.arthera.longitude+.27,STARTER_BUILDINGS.arthera.latitude+.25)},
 showcase:{label:'Orbfolk Showcase',point:point(STARTER_BUILDINGS['particle-lab'].longitude+.35,STARTER_BUILDINGS['particle-lab'].latitude+.30)},
};

export function surfaceCrew(){
 const make=(id,path)=>({id,path:path.map(p=>point(...p)),next:1,wait:id==='rivet'?.35:1.2,
  plan:null,elapsed:0,job:null,state:'roaming',pose:{point:point(...path[0]),forward:[1,0,0],distance:0,moving:false}});
 const workers=Object.entries(paths).map(([id,path])=>make(id,path));
 function place(w,goal){
   w.plan=planSurfaceWalk(w.pose.point,goal,w.pose.forward);w.elapsed=0;
 }
 function arrive(w){
   if(w.plan)w.pose=sampleSurfaceWalk(w.plan,w.plan.duration);
   w.plan=null;w.pose={...w.pose,moving:false};w.wait=.9;
   if(w.state==='heading'){
     w.state='working';const job=w.job;job.arrive();
   }
 }
 return {
   workers,
   add(id,member,index){
     if(workers.some(w=>w.id===id))return null;
     const points=Object.values(paths)[index%2].map(([lon,lat])=>[lon+(index>1?.23:0),lat-(index>1?.12:0)]);
     const worker={...make(id,points),...member};workers.push(worker);return worker;
   },
   assign(id,station,arriveAt,reduced=false){
     const w=workers.find(w=>w.id===id),target=w?.worldId&&station?.point?.length===3&&station.point.every(Number.isFinite)?station:
       Object.hasOwn(CREW_STATIONS,station)?CREW_STATIONS[station]:null;
     if(!w||!target||w.job||typeof arriveAt!=='function')return false;
     w.job={station,arrive:arriveAt};w.state='heading';place(w,target.point);
     if(reduced||!w.plan)arrive(w);
     return true;
   },
   finish(id){
     const w=workers.find(w=>w.id===id);
     if(!w?.job)return false;
     w.job=null;w.plan=null;w.pose={...w.pose,moving:false};w.state='roaming';w.wait=1.4;return true;
   },
   clear(show=()=>true){for(const w of workers){if(!show(w))continue;w.job=null;w.plan=null;w.pose={...w.pose,moving:false};w.state='roaming';w.wait=.7;}},
   advance(dt,reduced=false,show=()=>true,jobDt=dt){
     for(const w of workers){
       if(!show(w))continue;
       if(w.state==='working')continue;
       if(reduced){if(w.state==='heading')arrive(w);else w.pose={...w.pose,moving:false};continue;}
       if(!w.plan){
         w.wait-=dt;if(w.wait>0)continue;
         place(w,w.path[w.next]);w.next=(w.next+1)%w.path.length;
         if(!w.plan){w.wait=.3;continue;}
       }
       const step=w.job?jobDt*Math.max(1.8,w.plan.duration/4.5):dt*.85;
       w.elapsed=Math.min(w.plan.duration,w.elapsed+step);
       w.pose=sampleSurfaceWalk(w.plan,w.elapsed);
       if(w.pose.done)arrive(w);
     }
   },
 };
}

const shape='<svg viewBox="0 0 30 39" aria-hidden="true"><path d="M6 11V5h4V2h12v3h3v7H4v-1Z" class="worker-cap"/><path d="M7 12h17v11H7z" fill="#d5b799"/><path d="M10 15h2v2h-2zm8 0h2v2h-2z" fill="#241c18"/><path d="M6 22h18v10H6z" class="worker-suit"/><path d="M10 22v9h10v-9h-3v4h-4v-4z" class="worker-bib"/><path class="worker-arm a" d="M3 22h4v10H3z"/><path class="worker-arm b" d="M23 22h4v10h-4z"/><path class="worker-leg a" d="M7 31h6v8H6v-2h1z"/><path class="worker-leg b" d="M17 31h6v6h1v2h-7z"/><path d="M21 6h3v3h-3z" fill="#fff" opacity=".5"/></svg>';

export function mountSurfaceCrew(viewport,onSelect){
 const crew=surfaceCrew();
 function mount(w){
   const el=document.createElement('button');el.type='button';el.hidden=true;
   el.className='surface-worker';el.dataset.surfaceWorker=w.id;
   el.setAttribute('aria-label',w.name?w.name+', '+w.role:w.id==='rivet'?'Rivet, engineering worker':'Frame, showcase worker');
   if(w.uniform)el.dataset.uniform=w.uniform;
   const art=document.createElement('span');art.innerHTML=shape;el.append(art);viewport.append(el);
   el.onclick=()=>onSelect(w.id);
   w.el=el;w.art=art;
 }
 crew.workers.forEach(mount);
 function draw(globe,size,visible){
   for(const w of crew.workers){
     const q=visible(w)?projectSurfacePose(globe,w.pose):null;
     w.el.hidden=!q||q.depth<.026||q.y>size*.48;
     if(w.el.hidden)continue;
     w.el.style.left=(100*q.x/size)+'%';w.el.style.top=(200*q.y/size)+'%';
     // Material follows the projected surface normal, not the viewport.
     const slope=Math.max(-32,Math.min(32,Math.atan2(q.up[0],q.up[2])*180/Math.PI));
     const facing=q.back[0]>.04?-1:1;
     w.art.style.transform='rotate('+slope+'deg) scaleX('+facing+')';
     const stride=w.pose.moving?Math.sin(w.pose.distance*105):0;
     w.art.style.setProperty('--left-step',(stride*17)+'deg');w.art.style.setProperty('--right-step',(-stride*17)+'deg');
     w.el.dataset.state=w.state;
   }
 }
 return {...crew,draw,add(id,member,index){const w=crew.add(id,member,index);if(w)mount(w);return w;}};
}
