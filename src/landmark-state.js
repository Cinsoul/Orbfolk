import {BUILDING_COLOURS,BUILDING_STYLES} from './planet-construction.js';
const TAU=2*Math.PI;
export function campusAnchor(angle,size,ridge){
 if(!Number.isFinite(angle)||!(size>0))return null;
 const longitude=((angle+Math.PI)%TAU+TAU)%TAU-Math.PI;
 if(Math.abs(longitude)>.93)return null;
 const x=size*(.278+.070*Math.sin(longitude));
 const y=ridge(x);
 if(!Number.isFinite(y))return null;
 return {ground:{x,y}};
}
export function rememberSurface({turn,tilt,phase,spinning,resumeAt}){
 return {turn,tilt,phase,spinning,resumeAt};
}
// Reuse the painted workshop deck, not a fixed screen position. Margin is
// half the touch target; a hidden or occluded workshop supplies no foundation.
export function workshopGuideAnchor(foundation,size,mirror=false){
 if(!foundation||!Number.isFinite(size)||size<160)return null;
 const {originX,deckY,width}=foundation;
 if(![originX,deckY,width].every(Number.isFinite)||width<=0)return null;
 const margin=24, side=mirror?-1:1, offset=Math.max(49,width*.62);
 const x=originX+side*offset;
 const y=Math.max(margin,deckY-Math.max(18,width*.36));
 const safeX=x>=margin&&x<=size-margin?x:originX-side*offset;
 if(safeX<margin||safeX>size-margin||deckY<margin*.65||y>size/2-margin)return null;
 return {x:safeX,y};
}
export function returnToSurface(snapshot,now){
 return {...snapshot,resumeAt:snapshot.spinning?Math.max(snapshot.resumeAt,now+650):snapshot.resumeAt};
}

// First create a continuous retaining surface. The lower edge is the measured
// render contour; the upper edge is the straight base the building stands on.
export function terrainFoundation(anchor,size,ridge,scale=1){
 const {x}=anchor.ground;
 const width=Math.min(size*.14,83)*scale;
 const half=width/2,stepCount=12;
 const contact=Array.from({length:stepCount+1},(_,i)=>{
  const px=x+half*(2*i/stepCount-1);
  return [px,ridge(px)];
 });
 if(!contact.every(([,y])=>Number.isFinite(y)))return null;
 const clearance=Math.max(2,size*.006);
 // Use the highest terrain point across the footprint for a level deck.
 // Only the retaining skirt follows the curve; never shear the building.
 const deckY=Math.min(...contact.map(([,y])=>y))-clearance;
 return {width,originX:x,deckY,
  deck:[[contact[0][0],deckY],[contact.at(-1)[0],deckY]],
  contact,overlap:Math.max(.7,size*.0018)};
}

export function drawCampusOnTerrain(ctx,foundation,id="bayes",view={}){
 const {width,originX,deckY,deck,contact,overlap}=foundation;
 const unit=width/88;
 const pos=(u,dy)=>{
  const dx=u*unit*(view.mirror?-1:1);
  return [originX+dx,deckY+dy*unit];
 };
 function poly(points,fill,stroke=null){
  ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath();
  ctx.fillStyle=fill;ctx.fill();
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=Math.max(.65,unit*.9);ctx.stroke();}
 }
 const wall=points=>points.map(([u,v])=>pos(u,v));
 ctx.save();
 // The whole bottom follows the contour and intentionally overlaps it a little
 // so canvased strokes cannot leave an antialiased black seam.
 poly([...deck,...contact.slice().reverse().map(([x,y])=>[x,y+overlap])],'#544639');
 ctx.beginPath();contact.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.lineWidth=Math.max(.8,unit);ctx.strokeStyle='#a89477';ctx.stroke();
 poly(wall([[-43,0],[26,0],[44,-9],[-25,-9]]),'#7e6851');
 if(view.building){
   const b=view.building,style=BUILDING_STYLES[b.style],wide=(b.style==='campus'||b.style==='gallery')?36:b.style==='tower'?23:31;
   const h=b.floors*8+6, left=-wide,right=wide-11,side=12;
   poly(wall([[left,0],[right,0],[right,-h],[left,-h]]),BUILDING_COLOURS[b.colour]??style.wall,'#232427');
   poly(wall([[right,0],[right+side,-7],[right+side,-h-7],[right,-h]]),'#434348');
   poly(wall([[left,-h],[right,-h],[right+side,-h-7],[left+side,-h-7]]),style.roof);
   if(b.style==='gallery'){
    poly(wall([[left+3,-1],[right-3,-1],[right-3,-9],[left+3,-9]]),'#242d2b');
    for(const x of [left+7,left+20,left+33,left+46]){
      poly(wall([[x,-2],[x+10,-2],[x+10,-8],[x,-8]]),style.glass);
      poly(wall([[x+3,-4],[x+7,-4],[x+7,-6],[x+3,-6]]),'#a77b58');
    }
    poly(wall([[left-2,-9],[right+2,-9],[right+2,-11],[left-2,-11]]),style.roof);
   }
   if(b.style==='campus'){
    poly(wall([[-12,0],[13,0],[13,-8],[-12,-8]]),'#3e4549');
    poly(wall([[-15,-8],[16,-8],[16,-10],[-15,-10]]),style.roof);
    for(const x of [-12,-2,8])poly(wall([[x,0],[x+2,0],[x+2,-9],[x,-9]]),'#d9d3c6');
   }
   if(b.style==='studio'){
    poly(wall([[-17,0],[14,0],[14,-8],[-17,-8]]),'#322c28');
    for(const y of [-6,-4,-2])poly(wall([[-15,y],[12,y],[12,y+1],[-15,y+1]]),style.glass);
   }
   for(let floor=['gallery','campus','studio'].includes(b.style)?1:0;floor<b.floors;floor++){
    const y=-4-floor*8;
    for(let i=0;i<4;i++){const x=left+4+i*(right-left-6)/4;
     poly(wall([[x,y],[x+5,y],[x+5,y-4],[x,y-4]]),style.glass);}
   }
   if(view.privateDoor){
    poly(wall([[-3,0],[3,0],[3,-7],[-3,-7]]),'#292724');
    poly(wall([[-1.4,0],[1.4,0],[1.4,-5],[-1.4,-5]]),'#f3d19b');
   }
  }else if(id==='particle-lab'){
   poly(wall([[-38,0],[30,0],[30,-17],[-38,-17]]),'#4c555a','#252b2d');
   poly(wall([[30,0],[42,-8],[42,-25],[30,-17]]),'#30393e');
   poly(wall([[-38,-17],[30,-17],[42,-25],[-26,-25]]),'#acbabd');
   poly(wall([[-31,-14],[23,-14],[23,-4],[-31,-4]]),'#718b8f');
   for(const u of [-29,-12,5,22])poly(wall([[u,-14],[u+1.5,-14],[u+1.5,-4],[u,-4]]),'#e0e5e2');
   poly(wall([[-11,-23],[12,-23],[12,-29],[-11,-29]]),'#d5dddc','#6b7c7c');
 }else if(id==='essec'){
   poly(wall([[-37,0],[31,0],[31,-29],[-37,-29]]),'#c7c4ba','#948f82');
   poly(wall([[31,0],[42,-6],[42,-35],[31,-29]]),'#7b817d');
   poly(wall([[-37,-29],[31,-29],[42,-35],[-26,-35]]),'#e5e0d4');
   poly(wall([[-35,-23],[29,-23],[29,-16],[-35,-16]]),'#44535b');
   poly(wall([[-35,-12],[29,-12],[29,0],[-35,0]]),'#344c53');
   for(let u=-33;u<30;u+=9)poly(wall([[u,-23],[u+1.2,-23],[u+1.2,0],[u,0]]),'#938e80');
   poly(wall([[-39,-16],[32,-16],[32,-12],[-39,-12]]),'#f0e9da');
 }else if(id==='arthera'){
   poly(wall([[-32,0],[29,0],[29,-24],[-32,-24]]),'#363c42','#171e24');
   poly(wall([[29,0],[42,-8],[42,-32],[29,-24]]),'#21262b');
   poly(wall([[-32,-24],[29,-24],[42,-32],[-19,-32]]),'#747779');
   poly(wall([[-27,-19],[24,-19],[24,-3],[-27,-3]]),'#8f6943');
   poly(wall([[-23,-15],[20,-15],[20,-5],[-23,-5]]),'#e4b579');
   for(const u of [-25,-10,5,21])poly(wall([[u,-19],[u+2,-19],[u+2,0],[u,0]]),'#272a2c');
   poly(wall([[-2,-5],[13,-5],[13,-8],[-2,-8]]),'#785839');
 }else{
 // Drysdale's long brick and concrete front; the ground-storey glazing is a separate strip.
 poly(wall([[-34,0],[23,0],[23,-32],[-34,-32]]),'#8e6049','#5d4335');
 poly(wall([[23,0],[39,-8],[39,-40],[23,-32]]),'#624939','#4d3d32');
 poly(wall([[-34,-32],[23,-32],[39,-40],[-18,-40]]),'#b69c79','#8d745c');
 poly(wall([[-34,-17],[23,-17],[39,-25],[39,-28],[23,-20],[-34,-20]]),'#c2ad8f');
 poly(wall([[-31,-15],[20,-15],[20,-4],[-31,-4]]),'#58706b');
 for(let i=0;i<5;i++){
   const x=-28+i*9;
   poly(wall([[x,-15],[x+1.5,-15],[x+1.5,-4],[x,-4]]),'#d3b790');
 }
 }
 ctx.restore();
 return {left:originX,top:deckY-width*(view.building?.floors??2)*.125};
}
