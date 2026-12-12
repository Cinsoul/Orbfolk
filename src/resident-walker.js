const NS='http://www.w3.org/2000/svg';
const path=points=>points.map(([x,y],i)=>(i?'L':'M')+x.toFixed(2)+' '+y.toFixed(2)).join(' ');
const put=(el,attrs)=>{for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v);};
export function residentWalker(root){
 const make=(tag,attrs)=>{
  const el=document.createElementNS(NS,tag);
  put(el,attrs);root.append(el);return el;
 };
 const limb=width=>make('path',{fill:'none','stroke-linejoin':'round','stroke-linecap':'round','stroke-width':width});
 const legs=[limb(3.2),limb(3.2)], shoes=[limb(2.05),limb(2.05)], arms=[limb(2.5),limb(2.5)];
 const chest=limb(7.2), body=make('path',{'stroke-linejoin':'round','stroke-width':'.55'});
 const bag=limb(5.5);
 const face=make('g',{});
 function feature(tag,attrs){const el=make(tag,attrs);face.append(el);return el;}
 const head=feature('circle',{r:5.05,stroke:'#241c20','stroke-width':'.55'});
 const hair=feature('path',{fill:'#34241e'});
 const nose=feature('path',{fill:'none','stroke-width':'1','stroke-linecap':'round'});
 const eyewear=feature('path',{fill:'none',stroke:'#252324','stroke-width':'.85'});
 const hairs={
  none:'',crop:'M-5 0Q-6-6 0-5.2Q5.6-5.4 5 0Q1-3.6-2-2.7L-5 0Z',
  wave:'M-5 1Q-7-4 0-5.5Q7-6 5-.7Q3-3.8 1-3.35L-2-.9Z',
  bun:'M-5 1Q-6-4-1-5Q-3-9 1-9Q5-8 3-5Q6-4 5 1Q1-3-5 1Z'
 };
 const glasses={round:'M-3.75 .4a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M.65 .4a1.55 1.55 0 1 0 3.1 0a1.55 1.55 0 1 0-3.1 0M-.65 .4H.65',
  square:'M-4-1h3.25v2.7H-4zM.75-1H4v2.7H.75zM-.75 .35H.75'};
 return (pose,look,skin,colors)=>{
  const {legs:l,arms:a,head:h,tow,forwardDepth:d}=pose, parts=[];
  const depth=points=>points.reduce((sum,p)=>sum+p[2],0)/points.length;
  for(let i=0;i<2;i++){
   put(legs[i],{d:path(l[i].slice(0,3)),stroke:i?colors[1]:colors[2]});
   put(shoes[i],{d:path(l[i].slice(2)),stroke:'#e9e2d7'});
   put(arms[i],{d:path(a[i]),stroke:skin});
   parts.push([legs[i],depth(l[i].slice(0,3))],[shoes[i],depth(l[i].slice(2))],[arms[i],depth(a[i])]);
  }
  const [first,second]=[pose.shoulders,pose.hips].map(p=>p[0].map((v,i)=>(v+p[1][i])/2));
  put(chest,{d:path([first,second]),stroke:colors[1]});
  put(body,{d:path(pose.torso)+'Z',fill:colors[1],stroke:colors[2]});
  put(bag,{d:path(pose.bag),stroke:colors[2],opacity:d>.32?0:1});
  const angle=Math.atan2(tow[0]-h[0],h[1]-tow[1])*180/Math.PI;
  put(face,{transform:'translate('+h[0].toFixed(2)+' '+h[1].toFixed(2)+') rotate('+angle.toFixed(2)+')'});
  put(head,{fill:skin});
  put(hair,{d:d<-.38&&look.hair!=='none'?'M-5.06 0Q-6-5.3 0-5.15Q5.8-5.3 5.05 .5L4 2H-4Z '+(look.hair==='bun'?'M-2.4-5a2.7 2.5 0 1 1 5.4 0Z':''):hairs[look.hair]??''});
  put(eyewear,{d:glasses[look.glasses]??'',opacity:Math.min(1,Math.max(0,(d+.08)*2.2))});
  put(nose,{d:path([h,pose.nose]),stroke:skin,opacity:d>-.23?.8:0});
  parts.push([chest,depth(pose.torso)-.0001],[body,depth(pose.torso)],[bag,depth(pose.bag)],[face,h[2]]);
  const order=parts.sort((p,q)=>p[1]-q[1]).map(p=>p[0]);
  if(order.some((el,i)=>root.children[i]!==el))root.append(...order);
 };
}
