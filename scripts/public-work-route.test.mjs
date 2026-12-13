import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publicWorkAt,publicWorkLink} from '../src/landmark-route.js';
import {FIRST_WORLD} from '../src/world-directory.js';
const base='https://cinsoul.github.io/Orbfolk/';
const work={title:'Rain on concrete',description:'',url:'https://example.com/gallery'};
const record=(...buildings)=>({id:'silver-hour',world:{name:'Silver Hour',buildings}});
const building=(plot,exhibit=work)=>({plot,name:'Field Notes Gallery',exhibit});

test('founder work links only target explicit workshop exhibits',()=>{
 const link=publicWorkLink(base+'?draft=private#note',FIRST_WORLD,[],'aria-code');
 assert.equal(link,base+'?world=xindi&place=arthera&work=aria-code');
 assert.deepEqual(publicWorkAt(link,[]),{world:FIRST_WORLD,key:'aria-code',place:'arthera'});
 assert.equal(publicWorkAt(link.replace('arthera&','essec&'),[]),null);
 assert.equal(publicWorkAt(link+'&work=aria-code',[]),null);
 assert.equal(publicWorkAt(base+'?world=xindi&place=arthera',[]),undefined);
 assert.equal(publicWorkLink(base,FIRST_WORLD,[],'draft'),null);
});

test('community links require a reviewed work and contain no exhibit URL or local data',()=>{
 const world=record(building(5),building(2,null));
 const link=publicWorkLink(base+'?draft=private#local',world,[world],'plot-5');
 assert.match(link,/\?world=silver-hour&work=plot-5-[a-f0-9]{16}$/);
 assert.deepEqual(publicWorkAt(link,[world]),{world,key:'plot-5',plot:5});
 assert.equal(publicWorkAt(link,[]),null);
 assert.equal(publicWorkAt(link+'&place=arthera',[world]),null);
 assert.equal(publicWorkAt(link+'&world=xindi',[world]),null);
 assert.equal(publicWorkLink(base,world,[],'plot-5'),null);
 assert.equal(publicWorkLink(base,world,[world],'plot-2'),null);
 assert.equal(publicWorkAt(base+'?world=silver-hour&work=https%3A%2F%2Fexample.com',[world]),null);
});

test('a moved work can be found, but reused plots, removal and ambiguity never open a different work',()=>{
 const original=record(building(5));
 const link=publicWorkLink(base,original,[original],'plot-5');
 const other={...work,url:'https://example.com/new'};
 const moved=record(building(5,other),building(6,{...work,title:'Renamed gallery'}));
 assert.deepEqual(publicWorkAt(link,[moved]),{world:moved,key:'plot-6',plot:6});
 assert.equal(publicWorkAt(link,[record(building(5,other))]),null);
 assert.equal(publicWorkAt(link,[record(building(3),building(6))]),null);
 assert.equal(publicWorkAt(link,[record(building(5),building(6))])?.plot,5);
});
