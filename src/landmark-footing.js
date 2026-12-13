// Authored geometry, not a user-data or import format. All distances except the
// angular footprint use local model units. +Y is outward; +Z faces the visitor.
export const LANDMARK_UNIT=.027;
const OVERLAP=.032;
const MAX_EXTENT=12;
export function footingGroundHeight(x,z){
 const rho=Math.hypot(x,z)*LANDMARK_UNIT;
 return -rho*rho/(LANDMARK_UNIT*(1+Math.sqrt(1-rho*rho)));
}

const bounded=n=>Number.isFinite(n)&&Math.abs(n)<=MAX_EXTENT;
const color=s=>typeof s==='string'&&/^#[a-f0-9]{6}$/i.test(s);
export function defineLandmarkFooting({width,back,depth,deck,door,steps,apron,arrival,obstacle}){
 if(![width,back,depth,deck,door?.x,door?.y,door?.z,arrival].every(bounded)||
    width<=0||back>=0||depth<=0||deck<=0||Math.abs(door.x)>=width||door.y<=deck||
    door.z<back||door.z>depth||!Array.isArray(steps)||steps.length<1||steps.length>5)
  throw new RangeError('Invalid landmark deck or doorway.');
 const validLayer=layer=>[layer?.end,layer?.half,layer?.top].every(bounded)&&
   layer.half>0&&Math.abs(door.x)+layer.half<=MAX_EXTENT&&color(layer.color);
 if(!color(apron?.deckColor)||!validLayer(apron)||!Array.from(steps).every(validLayer))
  throw new RangeError('Invalid stair or apron dimensions.');
 if(apron.pavers&&(![apron.pavers.span,apron.pavers.depth].every(n=>Number.isInteger(n)&&n>=2&&n<=6)
  ||!Array.isArray(apron.pavers.colors)||apron.pavers.colors.length<2||!apron.pavers.colors.every(color)))
  throw new RangeError('Invalid apron pavers.');
 let end=depth,top=deck;
 for(const layer of [...steps,apron]){
  const x=Math.max(0,Math.abs(door.x)-layer.half);
  if(layer.end<=end||layer.top>=top||layer.top<=footingGroundHeight(x,end))
   throw new RangeError('Each tread must descend toward the landing and stay above the ground.');
  ({end,top}=layer);
 }
 if(arrival<=steps.at(-1).end||arrival>=apron.end)
  throw new RangeError('The arrival point must be on the apron.');
 const {offset,radius}=obstacle??{};
 if(!Number.isFinite(offset)||Math.abs(offset)>.5||!Number.isFinite(radius)||radius<=0||radius>.5)
  throw new RangeError('Invalid navigation footprint.');
 const distance=(x,z)=>Math.acos(Math.min(1,
  (1+footingGroundHeight(x,z)*LANDMARK_UNIT)*Math.cos(offset)+z*LANDMARK_UNIT*Math.sin(offset)));
 if([back,depth].some(z=>distance(width,z)>radius)||distance(door.x,arrival)<=radius)
  throw new RangeError('The footprint must cover the deck, but not the arrival point.');
 return {width,back,depth,deck,door,steps,apron,arrival,obstacle};
}

// Split retaining surfaces along the curved bottom, leaving the top planar.
// Only the outer edge walls get painted; the subdivision is not a grid facade.
function footingTiles(x0,x1,z0,z1,top,colour,segments,pavers){
 const parts=[];
 const span=pavers?.span??segments,depth=pavers?.depth??segments;
 for(let i=0;i<span;i++)for(let j=0;j<depth;j++){
  const x=x0+(x1-x0)*i/span,x2=x0+(x1-x0)*(i+1)/span;
  const z=z0+(z1-z0)*j/depth,z2=z0+(z1-z0)*(j+1)/depth;
  const bottom=(a,b)=>footingGroundHeight(a,b)-OVERLAP;
  const shades=pavers?.colors;
  parts.push({colour,topColour:shades?.[(i+j*3+Math.floor(j/2))%shades.length],
   points:[[x,bottom(x,z),z],[x2,bottom(x2,z),z],[x2,top,z],[x,top,z],
    [x,bottom(x,z2),z2],[x2,bottom(x2,z2),z2],[x2,top,z2],[x,top,z2]],
   faces:[5,...(j===0?[0]:[]),...(j===depth-1?[1]:[]),...(i===0?[2]:[]),...(i===span-1?[3]:[])]
  });
 }
 return parts;
}
export function landmarkFootingParts(spec){
 const {width,back,depth,deck,door:{x},steps,apron}=spec;
 const stair=steps.flatMap((t,i)=>footingTiles(x-t.half,x+t.half,i?steps[i-1].end:depth,t.end,t.top,t.color,2));
 return [...footingTiles(-width,width,back,depth,deck,apron.deckColor,4),
  ...footingTiles(x-apron.half,x+apron.half,steps.at(-1).end,apron.end,apron.top,apron.color,2,apron.pavers),...stair];
}
