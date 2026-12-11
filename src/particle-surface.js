const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5));
const clamp = (n, min, max) => Math.max(min, Math.min(max, n));

export function makeSurface(count) {
 return Array.from({length:count},(_,i)=>{
   const z=1-2*(i+.5)/count, radius=Math.sqrt(1-z*z), a=i*GOLDEN_ANGLE;
   return [radius*Math.cos(a),radius*Math.sin(a),z,((i*281)%997)/997];
 });
}

export function planetFrame(size, turn, tilt, intro=false) {
 const c=size/2, r=size*(intro?.457:.398), a=turn, b=tilt;
 const cs=Math.cos(a), ss=Math.sin(a), ct=Math.cos(b), st=Math.sin(b);
 return {
   c, r,
   project(x,y,z) {
     const X=x*cs+z*ss, Z=z*cs-x*ss, Y=y*ct-Z*st;
     return [c+r*X,c+r*Y,Z*ct+y*st];
   },
   ridgeY(x) { return c-Math.sqrt(Math.max(0,r*r-(x-c)**2)); }
 };
}

export function surfaceDot(point, frame, rule='orbit', target=frame.c, i=0) {
 let [x,y,depth]=frame.project(point[0],point[1],point[2]);
 if(depth<0 || y>frame.c)return null;
 const weight=point[3], height=clamp((y-(frame.c-frame.r))/frame.r,0,1);
 const falloff=1-height*height*(3-2*height);
 // Keep the material anchored to the sphere; custom rules move only selected grains.
 if(rule==='drift' && i%13===0 && depth>.18) {
   const k=1+.045*weight*height;
   x=frame.c+(x-frame.c)*k; y=frame.c+(y-frame.c)*k;
 } else if(rule==='attract' && i%5===0 && depth>.18) {
   x+=(target-x)*.16*height;
   y=clamp(y-.018*frame.r*height,frame.ridgeY(x),frame.c);
 }
 const grain=.5+.5*Math.cos((point[0]*13-point[1]*9+point[2]*8));
 const light=clamp(.13+.70*(1-depth)**1.25+.11*grain**4,0,1)*falloff;
 return {x,y,bucket:Math.min(11,Math.floor(light*12)),weight};
}
