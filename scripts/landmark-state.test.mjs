import {test} from 'node:test';
import assert from 'node:assert/strict';
import {campusAnchor, rememberSurface, returnToSurface} from '../src/landmark-state.js';
test('campus follows the surface ridge and disappears behind it',()=>{
 const anchor=campusAnchor(0,500,x=>125+x*.02);
 assert.ok(Math.abs(anchor.x-27.8)<.0001);
 assert.ok(anchor.y>51&&anchor.y<53);
 assert.equal(campusAnchor(Math.PI,500,()=>32),null);
 assert.equal(campusAnchor(0,0,()=>32),null);
 const loop=campusAnchor(-2*Math.PI,500,x=>125+x*.02);
 assert.ok(Math.abs(loop.x-anchor.x)<.0001);
});
test('return restores position and honors a previously paused planet',()=>{
 const state={turn:1.4,tilt:.8,phase:2.1,spinning:false,resumeAt:0};
 assert.deepEqual(returnToSurface(rememberSurface(state),1000),state);
 const resumed=returnToSurface(rememberSurface({...state,spinning:true}),1000);
 assert.equal(resumed.turn,state.turn);
 assert.equal(resumed.tilt,state.tilt);
 assert.equal(resumed.phase,state.phase);
 assert.equal(resumed.resumeAt,1650);
});

test('campus bases tilt with the local terrain and inset from the contour',()=>{
 const size=500, ridge=x=>240-.52*x, a=campusAnchor(0,size,ridge);
 assert.ok(a.slope < -26 && a.slope > -29);
 assert.equal(a.ground.y,ridge(a.ground.x));
 assert.ok(a.y*size/200>a.ground.y);
 assert.equal(campusAnchor(0,size,x=>x===139?100:NaN), null);
});

test('the whole foundation follows a curved contour, not just its midpoint',async()=>{
 const {terrainFoundation,drawCampusOnTerrain}=await import('../src/landmark-state.js');
 const ridge=x=>200-.68*x+.003*(x-139)**2;
 const anchor=campusAnchor(0,500,ridge), f=terrainFoundation(anchor,500,ridge);
 assert.equal(f.contact.length,13);
 assert.ok(f.contact.every(([x,y],i)=>y===ridge(x)&&f.deck[i][1]<y));
 assert.ok(f.contact[0][0]<f.originX&&f.contact.at(-1)[0]>f.originX);
 const drawn=[];
 const ctx=new Proxy({}, {get(_t,k){if(k==='lineTo')return (...v)=>drawn.push(v);return ()=>{};}});
 drawCampusOnTerrain(ctx,f);
 assert.ok(f.contact.slice(1).every(([x,y])=>drawn.some(p=>p[0]===x&&p[1]===y)));
});
