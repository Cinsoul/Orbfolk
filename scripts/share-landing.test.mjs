import test from 'node:test';
import assert from 'node:assert/strict';
import {sharedWorldLandingPlot,publicWorkAt,publicWorkLink} from '../src/landmark-route.js';

const url='https://example.org/Orbfolk/?world=resident';
const gallery={plot:0,exhibit:{title:'Gallery',url:'https://example.com/gallery',description:''}};
const resident={id:'resident',world:{pinnedPlot:0,buildings:[gallery,{plot:2}]}};

test('plain share links land on the explicit reviewed landmark, including plot zero',()=>{
 assert.equal(sharedWorldLandingPlot(url,[resident]),0);
 assert.equal(sharedWorldLandingPlot(url,[{...resident,world:{...resident.world,pinnedPlot:2}}]),2);
});

test('landing falls back without a valid public pin or on the founder world',()=>{
 for(const pinnedPlot of [undefined,1,'0']){
   assert.equal(sharedWorldLandingPlot(url,[{...resident,world:{...resident.world,pinnedPlot}}]),null);
 }
 assert.equal(sharedWorldLandingPlot(url,[{...resident,world:{pinnedPlot:0}}]),null);
 assert.equal(sharedWorldLandingPlot(url,[]),null);
 assert.equal(sharedWorldLandingPlot(url+'&world=resident',[resident]),null);
 assert.equal(sharedWorldLandingPlot(url.replace('resident','xindi'),[resident]),null);
});

test('explicit work, place and note links do not inherit the default landing',()=>{
 const work=publicWorkLink(url,resident,[resident],'plot-0');
 assert.ok(work);
 assert.equal(publicWorkAt(work,[resident]).plot,0);
 for(const href of [work,url+'&work=missing',url+'&place=bayes',url+'&place=',url+'#note=example']){
   assert.equal(sharedWorldLandingPlot(href,[resident]),null);
 }
});
