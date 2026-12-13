// Only the Particle founder world requests this optional WebGL layer.
// The project's original SVG explorer stays available if WebGL or the asset fails.
const DIM=192, SPAN=3.2, CENTER=1.13, CELL=.027, HIP=.696, KNEE=.465, ANKLE=.245;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x));

export function decodeParticleMesh(bytes){
 const dv=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
 if(bytes.length<12||dv.getUint32(0)!==0x50565832||bytes[4]!==7||!bytes[5]||bytes[5]>42)throw Error('Invalid Particle model');
 const parts=[], colors=bytes.subarray(8,8+bytes[5]*3);
 let at=8+colors.length;
 for(let p=0;p<7;p++){
  const count=dv.getUint32(at,true);at+=4;
  if(count<1||count>12000||at+6*count>bytes.length)throw Error('Invalid Particle mesh section');
  const vertex=new Float32Array(count*4*9),index=new Uint16Array(count*6);
  for(let f=0;f<count;f++,at+=6){
   const v=[dv.getInt8(at),dv.getInt8(at+1),dv.getInt8(at+2)], w=bytes[at+3],h=bytes[at+4],style=bytes[at+5];
   const dir=style%6, mat=(style-dir)/6,a=dir>>1,b=(a+1)%3,c=(a+2)%3;
   if(!w||!h||mat>=bytes[5])throw Error('Invalid Particle mesh face');
   const n=[0,0,0];n[a]=dir%2?1:-1;
   const uv=n[a]>0?[[0,0],[w,0],[w,h],[0,h]]:[[0,0],[0,h],[w,h],[w,0]];
   for(let i=0;i<4;i++){
    const q=v.slice();q[b]+=uv[i][0];q[c]+=uv[i][1];
    vertex.set([...q.map(k=>k*CELL),...n,...colors.subarray(mat*3,mat*3+3)].map((k,j)=>j<6?k:k/255),(f*4+i)*9);
   }
   const j=f*4;index.set([j,j+1,j+2,j,j+2,j+3],f*6);
  }
  parts.push({vertex,index});
 }
 if(at!==bytes.length)throw Error('Unexpected Particle model suffix');
 return parts;
}

// Sagittal two-link solve. Like the world, the mesh uses Z up and -Y forward.
export function particleLeg(forward,lift){
 const reachA=HIP-KNEE,reachB=KNEE-ANKLE;
 const dy=-clamp(forward,-.26,.26), dz=ANKLE+clamp(lift,0,.18)-HIP;
 const distance=Math.hypot(dy,dz),d=Math.min(distance,reachA+reachB);
 const uy=dy/distance,uz=dz/distance;
 const along=(reachA**2-reachB**2+d*d)/(2*d), bend=Math.sqrt(Math.max(0,reachA**2-along**2));
 const ky=uy*along+uz*bend,kz=uz*along-uy*bend;
 const ay=uy*d,az=uz*d;
 return {thigh:[Math.atan2(ky,-kz),HIP,0,0],
   shin:[Math.atan2(ay-ky,-(az-kz)),KNEE,ky,kz+reachA],
   shoe:[0,0,ay,az+reachA+reachB]};
}

export function particleYaw(direction,still=false){
 return still?.28:1.23*Math.tanh(3.5*direction);
}

function compile(gl,type,source){
 const shader=gl.createShader(type);
 gl.shaderSource(shader,source);gl.compileShader(shader);
 if(!gl.getShaderParameter(shader,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(shader)||'Particle shader unavailable');
 return shader;
}
function prepare(canvas,sections){
 const gl=canvas.getContext('webgl',{alpha:true,antialias:true,premultipliedAlpha:false,preserveDrawingBuffer:true});
 if(!gl)throw Error('WebGL unavailable');
 const program=gl.createProgram();
 const vert=compile(gl,gl.VERTEX_SHADER,`
  attribute vec3 position, normal, color;
  uniform vec4 primary, secondary;
  uniform vec2 yaw;
  uniform mat3 basis;
  uniform float onSurface;
  uniform float leg;
  varying vec3 lit;
  vec3 aroundX(vec3 q,float a){
   float c=cos(a),s=sin(a);return vec3(q.x,c*q.y-s*q.z,s*q.y+c*q.z);
  }
  vec3 pose(vec3 p,vec4 r){
   return aroundX(p-vec3(0.,0.,r.y),r.x)+vec3(0.,r.z,r.y+r.w);
  }
  vec3 rotateZ(vec3 p){
   return vec3(yaw.x*p.x-yaw.y*p.y,yaw.y*p.x+yaw.x*p.y,p.z);
  }
  void main(){
   float blend=leg*(1.-smoothstep(.39,.54,position.z));
   vec3 local=mix(pose(position,primary),pose(position,secondary),blend);
   vec3 localNormal=mix(aroundX(normal,primary.x),aroundX(normal,secondary.x),blend);
   vec3 p=mix(rotateZ(local),basis*local,onSurface);
   vec3 n=normalize(mix(rotateZ(localNormal),basis*localNormal,onSurface));
   float top=max(0.,dot(n,vec3(-.36,-.51,.78)));
   float rim=max(0.,dot(n,vec3(.32,.86,.4)));
   vec3 lin=color*(.53+top*.60+rim*.31);
   lit=pow(clamp(lin,vec3(0.),vec3(1.)),vec3(.47));
   float vertical=mix(p.z*.995+p.y*.10,p.z,onSurface);
   float depth=mix(p.y*.995-p.z*.10,p.y,onSurface);
   gl_Position=vec4(p.x*.625,(vertical-${CENTER.toFixed(2)})*.625,depth*.36,1.);
  }`);
 const frag=compile(gl,gl.FRAGMENT_SHADER,`
  precision mediump float;
  varying vec3 lit;
  void main(){gl_FragColor=vec4(lit,1.);}
 `);
 gl.attachShader(program,vert);gl.attachShader(program,frag);gl.linkProgram(program);
 gl.deleteShader(vert);gl.deleteShader(frag);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program)||'Particle shader link failed');
 gl.useProgram(program);
 const pos=gl.getAttribLocation(program,'position'),normal=gl.getAttribLocation(program,'normal'),color=gl.getAttribLocation(program,'color');
 const u=Object.fromEntries(['primary','secondary','yaw','leg','basis','onSurface'].map(n=>[n,gl.getUniformLocation(program,n)]));
 [pos,normal,color].forEach(a=>gl.enableVertexAttribArray(a));
 gl.enable(gl.DEPTH_TEST);
 gl.enable(gl.CULL_FACE);gl.frontFace(gl.CCW);
 gl.clearColor(0,0,0,0);gl.viewport(0,0,DIM,DIM);
 const parts=sections.map(({vertex,index})=>{
  const points=gl.createBuffer(),indices=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,points);gl.bufferData(gl.ARRAY_BUFFER,vertex,gl.STATIC_DRAW);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,index,gl.STATIC_DRAW);
  return {points,indices,count:index.length};
 });
 const neutral=[0,0,0,0];
 let last=null;
 const identity=[1,0,0,0,1,0,0,0,1];
 return (ctx,{x,y,heading,stepA,stepB,swing=0,staticPose=false,metric=1,basis=null,terrainSupport=false})=>{
  if(gl.isContextLost())return false;
  const angle=particleYaw(heading,staticPose);
  const a=staticPose&&!terrainSupport?particleLeg(0,0):particleLeg(...stepA), b=staticPose&&!terrainSupport?particleLeg(0,0):particleLeg(...stepB);
  const arm=staticPose?0:swing;
  const pose=[neutral,[arm,1.18,0,0],[-arm,1.18,0,0],a.thigh,b.thigh,a.shoe,b.shoe];
  const state=[angle,arm,stepA[0],stepA[1],stepB[0],stepB[1],staticPose,terrainSupport,Boolean(basis),...(basis??identity)];
  if(!last||state.some((v,i)=>v!==last[i])){
   last=state;
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform2f(u.yaw,Math.cos(angle),Math.sin(angle));
   gl.uniform1f(u.onSurface,Number(Boolean(basis)));gl.uniformMatrix3fv(u.basis,false,basis??identity);
   for(let p=0;p<parts.length;p++){
    const {points,indices,count}=parts[p],leg=p===3||p===4;
    gl.bindBuffer(gl.ARRAY_BUFFER,points);
    gl.vertexAttribPointer(pos,3,gl.FLOAT,false,36,0);
    gl.vertexAttribPointer(normal,3,gl.FLOAT,false,36,12);
    gl.vertexAttribPointer(color,3,gl.FLOAT,false,36,24);
    gl.uniform4fv(u.primary,pose[p]);gl.uniform4fv(u.secondary,p===3?a.shin:p===4?b.shin:neutral);
    gl.uniform1f(u.leg,Number(leg));
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,indices);gl.drawElements(gl.TRIANGLES,count,gl.UNSIGNED_SHORT,0);
   }
  }
  const side=SPAN*20.7/metric;
  ctx.drawImage(canvas,x-side/2,y-side*(.5+CENTER/SPAN),side,side);
  return true;
 };
}

export async function createParticleAvatar(url,changed){
 if(typeof DecompressionStream==='undefined')throw Error('Particle mesh decoding unavailable');
 // Same-origin module loading leaves Orbfolk's connect-src 'none' policy intact.
 const {default:packed}=await import(url);
 const bytes=Uint8Array.from(atob(packed),c=>c.charCodeAt(0));
 const stream=new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'));
 const data=await new Response(stream).arrayBuffer();
 const sections=decodeParticleMesh(new Uint8Array(data));
 const canvas=document.createElement('canvas');canvas.width=canvas.height=DIM;
 let paint=prepare(canvas,sections);
 canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();paint=null;changed?.();});
 canvas.addEventListener('webglcontextrestored',()=>{
  try{paint=prepare(canvas,sections);}catch{paint=null;}
  changed?.();
 });
 return {paint:(ctx,pose)=>paint?.(ctx,pose)??false};
}
