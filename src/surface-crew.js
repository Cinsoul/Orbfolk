import {worldPoint,landmarkArrival} from './planet-construction.js';
import {workerGait,workerMesh,workerProjection} from './worker-gait.js';
import {planSurfaceWalk,sampleSurfaceWalk,projectSurfacePose} from './surface-walk.js';

const point=(longitude,latitude)=>worldPoint({longitude,latitude});
const paths={
 rivet:[[1.03,1.18],[1.74,1.30],[.46,1.02],[-.12,1.15],[.34,1.30]],
 frame:[[2.22,1.23],[2.67,1.10],[1.49,1.36],[2.00,1.02],[2.36,1.35]],
};
export const CREW_STATIONS={
 arthera:{label:'Arthera Workshop',point:landmarkArrival('arthera')},
 showcase:{label:'Orbfolk Showcase',point:landmarkArrival('particle-lab')},
};

export function surfaceCrew(){
 const make=(id,path)=>{
   const points=path.map(p=>point(...p)),heading=planSurfaceWalk(points[0],points[1],[1,0,0]).f;
   return {id,path:points,next:1,wait:id==='rivet'?.35:1.2,plan:null,elapsed:0,workTime:0,
     job:null,state:'roaming',pose:{point:points[0],forward:heading,distance:0,moving:false}};
 };
 const workers=Object.entries(paths).map(([id,path])=>make(id,path));
 function place(w,goal){
   w.plan=planSurfaceWalk(w.pose.point,goal,w.pose.forward);w.elapsed=0;
 }
 function arrive(w){
   if(w.plan)w.pose=sampleSurfaceWalk(w.plan,w.plan.duration);
   w.plan=null;w.pose={...w.pose,moving:false};w.wait=.9;
   if(w.state==='heading'){
     w.state='working';w.workTime=0;const job=w.job;job.arrive();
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
       if(w.state==='working'){if(!reduced)w.workTime+=dt;continue;}
       if(reduced){if(w.state==='heading')arrive(w);else w.pose={...w.pose,moving:false};continue;}
       if(!w.plan){
         w.wait-=dt;if(w.wait>0)continue;
         place(w,w.path[w.next]);w.next=(w.next+1)%w.path.length;
         if(!w.plan){w.wait=.3;continue;}
       }
       const step=w.job?Math.min(dt,jobDt)*Math.max(1.3,w.plan.duration/6):dt*.85;
       w.elapsed=Math.min(w.plan.duration,w.elapsed+step);
       w.pose=sampleSurfaceWalk(w.plan,w.elapsed);
       if(w.pose.done)arrive(w);
     }
   },
 };
}

export function mountSurfaceCrew(viewport,onSelect){
 const crew=surfaceCrew();
 function mount(w){
   const el=document.createElement('button');el.type='button';el.hidden=true;
   el.className='surface-worker';el.dataset.surfaceWorker=w.id;
   el.setAttribute('aria-label',w.name?w.name+', '+w.role:w.id==='rivet'?'Rivet, engineering worker':'Frame, showcase worker');
   if(w.uniform)el.dataset.uniform=w.uniform;
   const art=document.createElementNS('http://www.w3.org/2000/svg','svg');
   art.setAttribute('viewBox','0 0 48 48');art.setAttribute('aria-hidden','true');
   el.append(art);viewport.append(el);
   el.onclick=()=>onSelect(w.id);
   w.el=el;w.art=art;
 }
 crew.workers.forEach(mount);
 function draw(globe,size,visible,still=false,floorRadius=()=>1){
   const height=viewport.clientHeight;
   for(const w of crew.workers){
     const shown=visible(w),rootRadius=shown?floorRadius(w.pose.point):1;
     const q=shown?projectSurfacePose(globe,w.pose,rootRadius):null;
     w.el.hidden=!q||q.depth<.026||q.y>height*.96;
     if(w.el.hidden)continue;
     w.el.style.left=(100*q.x/size)+'%';w.el.style.top=(100*q.y/height)+'%';
     const style=w.id==='frame'||w.uniform==='blue'?'frame':w.uniform==='moss'?'moss':'rivet';
     const {scale,project}=workerProjection(globe,w.pose,rootRadius);
     const gait=workerGait(w.pose,w.plan,w.state==='working'?w.workTime:w.elapsed,
       {still,working:w.state==='working',frame:style==='frame',floorRadius,rootRadius});
     w.art.style.width=(48*scale)+'px';
     w.art.innerHTML=workerMesh(project,gait,style).map(face=>
       '<polygon fill="'+face.fill+'" points="'+face.points+'"/>').join('');
     w.el.dataset.state=w.state;
   }
 }
 return {...crew,draw,add(id,member,index){const w=crew.add(id,member,index);if(w)mount(w);return w;}};
}
