import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

// Renderer for the approved two-worker voxel study. Bundled locally with Three.js.
export async function mountWorkerStage(stage, payload, signal, select){
 const bin=Uint8Array.from(atob(payload),c=>c.charCodeAt(0)).buffer;
 const {scene,cameras,animations}=await new GLTFLoader().parseAsync(bin,'');
 if(signal.aborted)throw new DOMException('Aborted','AbortError');
 if(!cameras[0]||!animations.length)throw Error('Incomplete asset');
 const camera=cameras[0], renderer=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'low-power'});
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.01;
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.8));
 renderer.domElement.setAttribute('aria-hidden','true');
 scene.background=new T.Color('#191a1d');
 scene.add(new T.HemisphereLight('#eff1f4','#756350',1.4));
 function lit(color,intensity,p){const l=new T.DirectionalLight(color,intensity);l.position.set(...p);scene.add(l)}
 lit('#fff1e5',1.68,[-3,4,5]);lit('#e2e8ff',.77,[4,4,-4]);lit('#dde4ef',.58,[3,3,5]);
 const artifact=scene.getObjectByName('Shared work artifact')||scene.getObjectByName('Shared_work_artifact');
 const energy=new T.PointLight('#65e6ff',0,1.9);scene.add(energy);
 const opal=[];
 scene.traverse(o=>{if(o.isMesh)for(const m of [o.material].flat())if(m?.name.includes('water opal')&&!opal.includes(m)){opal.push(m);m.emissive=new T.Color('#50dfff');}});
 const desktop=matchMedia('(min-width: 768px)');
 const workers=[];
 const patch=new T.PlaneGeometry(1,1);
 const gradient=document.createElement('canvas');gradient.width=gradient.height=64;
 const ctx=gradient.getContext('2d'), g=ctx.createRadialGradient(32,32,6,32,32,30);
 g.addColorStop(0,'rgba(0,0,0,.7)');g.addColorStop(.5,'rgba(0,0,0,.27)');g.addColorStop(1,'rgba(0,0,0,0)');
 ctx.fillStyle=g;ctx.fillRect(0,0,64,64);
 const halo=document.createElement('canvas');halo.width=halo.height=64;
 const haloCtx=halo.getContext('2d'), hg=haloCtx.createRadialGradient(32,32,3,32,32,32);
 hg.addColorStop(0,'rgba(104,221,243,.43)');hg.addColorStop(.42,'rgba(86,191,214,.18)');hg.addColorStop(1,'rgba(47,171,226,0)');
 haloCtx.fillStyle=hg;haloCtx.fillRect(0,0,64,64);
 const haloMat=new T.SpriteMaterial({map:new T.CanvasTexture(halo),transparent:true,depthWrite:false,blending:T.AdditiveBlending,opacity:0});
 const haloSprite=new T.Sprite(haloMat);haloSprite.scale.set(.69,.69,1);scene.add(haloSprite);
 const map=new T.CanvasTexture(gradient);
 const groundMat=new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4});
 function root(s){let m;scene.traverse(o=>{if(o.name.endsWith(s)&&!o.isMesh)m=o});return m}
 const groups={rivet:root('Rivet'),frame:root('Frame')};
 for(const group of Object.values(groups)){
   if(!group)continue;
   const point=group.getWorldPosition(new T.Vector3()); const m=new T.Mesh(patch,groundMat);
   m.rotation.x=-Math.PI/2;m.position.set(point.x,0.004,point.z);scene.add(m);
   workers.push({group,shadow:m,baseScale:group.scale.clone(),baseY:group.position.y,anchor:new T.Vector3(point.x,0,point.z)});
 }
 const stand=new T.Group();
 const plinthMat=new T.MeshStandardMaterial({color:'#38434c',roughness:.78});
 const rimMat=new T.MeshStandardMaterial({color:'#435a65',roughness:.68});
 for(const [y,geo,mat] of [[.059,new T.BoxGeometry(.40,.11,.32),plinthMat],[.136,new T.BoxGeometry(.46,.05,.37),rimMat]]){
   const m=new T.Mesh(geo,mat);m.position.y=y;stand.add(m);
 }
 stand.position.set(.37,.0,.86);stand.visible=false;scene.add(stand);
 const bench=new T.Group();
 const benchMat=new T.MeshStandardMaterial({color:'#534a42',roughness:.85});
 for(const [x,y,geo] of [[0,.12,new T.BoxGeometry(.53,.06,.33)],[-.18,.054,new T.BoxGeometry(.075,.11,.25)],[.18,.054,new T.BoxGeometry(.075,.11,.25)]]){
   const m=new T.Mesh(geo,benchMat);m.position.set(x,y,0);bench.add(m);
 }
 bench.position.set(-.29,0,.68);bench.visible=false;scene.add(bench);
 let activeDisposition=null;
 const mixer=new T.AnimationMixer(scene);
 const duration=Math.max(...animations.map(a=>a.duration));
 const actions=[];for(const anim of animations){const a=mixer.clipAction(anim);a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true;a.play();a.paused=true;actions.push(a);}
 const v=new T.Vector3();let pos=0;
 function draw(t){
   activeDisposition=null;stand.visible=bench.visible=false;
   pose(t);
 }
 function pose(t,paint=true){
   pos=t;
   for(const a of actions)a.time=t;
   mixer.update(0);
   const level=T.MathUtils.smoothstep(t,.12,.92);
   if(artifact){artifact.getWorldPosition(v);energy.position.copy(v).add(new T.Vector3(0,.05,.15));}
   haloSprite.position.copy(v).add(new T.Vector3(0,0,-.13));haloMat.opacity=level*.62;energy.intensity=level*.34;
   for(const m of opal)m.emissiveIntensity=.07+level*1.3;
   if(paint)renderer.render(scene,camera);
 }
 function disposition(kind,progress){
   activeDisposition={kind,progress};
   pose(duration,false);
   if(!artifact)return;
   const p=T.MathUtils.smoothstep(progress,0,1);
   stand.visible=kind==='exhibit';bench.visible=kind==='bench';
   const target=kind==='exhibit'?new T.Vector3(.37,.300,.86):new T.Vector3(-.29,.293,.68);
   const worker=kind==='exhibit'?'Frame':'Rivet';
   const pivot=Array.from(groups[kind==='exhibit'?'frame':'rivet']?.children??[]).find(o=>o.name.startsWith(worker)&&o.name.replaceAll('_',' ').includes('neck pivot'));
   if(pivot){pivot.rotateX(.12*p);pivot.rotateY(.11*p*(kind==='exhibit'?-1:1));}
   artifact.position.lerp(target,p);
   artifact.position.y+=.16*Math.sin(p*Math.PI);
   artifact.getWorldPosition(v);
   energy.position.copy(v).add(new T.Vector3(0,.05,.15));
   haloSprite.position.copy(v).add(new T.Vector3(0,0,-.13));
   if(kind==='bench'){
    energy.intensity*=1-p;
    haloMat.opacity*=1-p;
    for(const m of opal)m.emissiveIntensity=.07+(1-p)*1.3;
   }
   renderer.render(scene,camera);
 }
 stage.prepend(renderer.domElement);
 function size(){const w=stage.clientWidth,h=stage.clientHeight;if(!w||!h)return;
   const scale=desktop.matches ? .76 : 1;
   for(const {group,shadow,baseScale,baseY} of workers){
     group.scale.copy(baseScale).multiplyScalar(scale);
     group.position.y=baseY*scale; // uniform scale about the floor, not the mesh center
     shadow.scale.set(.81*scale,.61*scale,1);
   }
   const ratio=w/h, view=Math.max(1.49,ratio*.99);
   camera.left=-view;camera.right=view;camera.top=view/ratio;camera.bottom=-view/ratio;camera.updateProjectionMatrix();
   renderer.setSize(w,h,false);if(activeDisposition)disposition(activeDisposition.kind,activeDisposition.progress);else draw(pos);
 }
 const observer=new ResizeObserver(size);observer.observe(stage);
 desktop.addEventListener('change',size);
 size();
 const cursor=new T.Vector2(),ray=new T.Raycaster();
 renderer.domElement.addEventListener('click',e=>{
   const rect=renderer.domElement.getBoundingClientRect();
   cursor.set((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2);ray.setFromCamera(cursor,camera);
   const origin=ray.ray.origin.clone();
   const scale=desktop.matches ? .76 : 1;
   let nearest=Infinity,selected;
   for(const {group,anchor} of workers){
     // Map the original hit ray into the smaller render geometry. Keep the
     // previous click silhouette as a forgiving target without extra meshes.
     ray.ray.origin.copy(origin).sub(anchor).multiplyScalar(scale).add(anchor);
     const hit=ray.intersectObject(group,true)[0];
     if(hit&&hit.distance<nearest){nearest=hit.distance;selected=group;}
   }
   if(selected)for(const [id,group] of Object.entries(groups))if(selected===group){select(id);return;}
 });
 return {draw,disposition,duration,dispose(){
  observer.disconnect();desktop.removeEventListener('change',size);renderer.domElement.remove();
  const geometries=new Set(),materials=new Set();
  scene.traverse(obj=>{
   if(obj.geometry)geometries.add(obj.geometry);
   if(obj.material)for(const mat of [obj.material].flat())materials.add(mat);
  });
  for(const mat of materials)mat.dispose();
  for(const geo of geometries)geo.dispose();
  map.dispose();haloMat.map.dispose();renderer.dispose();renderer.forceContextLoss();
 }};
}
