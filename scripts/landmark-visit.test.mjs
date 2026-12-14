import {test} from 'node:test';
import assert from 'node:assert/strict';
import {landmarkVisitCamera,rememberLandmarkSurvey,approachLandmarkCamera,returnToSurface,sphericalLandmarkGeometry} from '../src/landmark-state.js';
import {STARTER_BUILDINGS} from '../src/planet-construction.js';
import {planetFrame} from '../src/particle-surface.js';
import {zoomedPlanetFrame} from '../src/planet-zoom.js';

test('framing uses the authored doorway across sizes and never takes the long way around',()=>{
 for(const width of [330,600,1040]) for(const [id,site] of Object.entries(STARTER_BUILDINGS)){
  const old=21.7, height=width/2;
  const camera=landmarkVisitCamera(id,width,height,old,7.8);
  assert.ok(Math.abs(camera.tilt-7.8)<=Math.PI);
  assert.ok(Math.abs(camera.turn-old)<=Math.PI);
  const frame=zoomedPlanetFrame(planetFrame(width,camera.turn,camera.tilt,false,true,0,true),camera.viewZoom,width,{orbitHeight:height});
  const {hit,bounds}=sphericalLandmarkGeometry(frame,site,id);
  assert.ok(Math.abs(hit.left-width*.47)<1e-7,id);
  assert.ok(hit.top>=height*.48-1e-7 && hit.top<height*.84,id);
  assert.ok(bounds.top>=0&&bounds.bottom<=height,id);
 }
 assert.equal(landmarkVisitCamera('constructor',400,200,0),null);
 assert.equal(landmarkVisitCamera('arthera',0,0,0),null);
});
test('snapshot restores manual zoom, corridor, direction, and time even after an interrupted visit',()=>{
 const state={turn:7.5,tilt:-.4,phase:.7,spinning:false,resumeAt:123,viewZoom:{scale:2.1,x:-.12,y:.26},manualSurvey:true,corridorLens:.64};
 const saved=rememberLandmarkSurvey(state),target=landmarkVisitCamera('arthera',500,250,state.turn);
 assert.equal(approachLandmarkCamera(saved,target,0),saved);
 assert.equal(approachLandmarkCamera(saved,target,1),target);
 const mid=approachLandmarkCamera(saved,target,.5);
 assert.equal(mid.viewZoom.scale,(state.viewZoom.scale+target.viewZoom.scale)/2);
 assert.deepEqual(returnToSurface(saved,1000),state);
});
