import {test} from 'node:test';
import assert from 'node:assert/strict';
import {directoryPage,FIRST_WORLD} from '../src/world-directory.js';
const rows=Array.from({length:14},(_,i)=>({id:'member-'+i,name:i===3?'王小宇':'Explorer '+i,bio:'HiddenFromSearch',world:{name:i===3?'Tide 星湾':'Distant '+i,palette:'tide',rule:i%2?'attract':'drift'}}));
test('no fabricated worlds when no community profiles have been reviewed',()=>{
 assert.deepEqual(directoryPage([]).items,[FIRST_WORLD]);
 assert.equal(directoryPage([],{flow:'drift'}).total,0);
});
test('matches public names in multiple scripts and does not index bios',()=>{
 assert.equal(directoryPage(rows,{query:'  ＴＩＤＥ 小宇 '}).items[0].id,'member-3');
 assert.equal(directoryPage(rows,{query:'HiddenFromSearch'}).total,0);
 assert.equal(directoryPage(rows,{query:'   '}).total,15);
});
test('filtering and pagination keep bounded, stable and non-overlapping pages',()=>{
 const a=directoryPage(rows),b=directoryPage(rows,{page:1}),c=directoryPage(rows,{page:99});
 assert.deepEqual([a.items.length,b.items.length,c.items.length,c.current],[6,6,3,2]);
 assert.equal(new Set([...a.items,...b.items,...c.items].map(i=>i.id)).size,15);
 assert.equal(directoryPage(rows,{flow:'attract',page:99}).current,1);
 assert.equal(directoryPage(rows,{query:'missing',page:99}).current,0);
});

test('public links resolve only reviewed IDs and contain no private data',async()=>{
 const {publicWorldAt,publicWorldLink}=await import('../src/world-directory.js');
 const base='https://cinsoul.github.io/particle-worlds/';
 const world=rows[3];
 assert.equal(publicWorldLink(base+'?draft=secret#about',world,rows),base+'?world=member-3');
 assert.equal(publicWorldAt(base+'?world=member-3',rows),world);
 assert.equal(publicWorldAt(base+'?world=xindi',[]),FIRST_WORLD);
 assert.equal(publicWorldAt(base+'?world=member-3',[]),null);
 assert.equal(publicWorldAt(base+'?world=xindi&world=member-3',rows),null);
 assert.equal(publicWorldAt(base+'?world=javascript%3Aalert%281%29',rows),null);
 assert.equal(publicWorldAt(base,rows),undefined);
 assert.equal(publicWorldLink(base,{...world},rows),null);
 assert.equal(publicWorldLink(base,null,rows),null);
});

test('the compact community omits the already visible founder and only shows useful controls',async()=>{
 const {discoveryVisibility}=await import('../src/world-directory.js');
 assert.deepEqual(directoryPage([],{includeFounder:false}).items,[]);
 assert.equal(directoryPage(rows,{includeFounder:false}).total,14);
 assert.equal(directoryPage(rows,{includeFounder:false,query:'Xindi'}).total,0);
 assert.deepEqual(discoveryVisibility(0),{empty:true,search:false,flow:false});
 assert.deepEqual(discoveryVisibility(3),{empty:false,search:true,flow:false});
 assert.deepEqual(discoveryVisibility(6),{empty:false,search:true,flow:true});
});

test('searches public IDs and world names, and following never invents a connection',async()=>{
 const {readWorldFollowing}=await import('../src/world-directory.js');
 assert.deepEqual(directoryPage(rows,{query:'@xindi'}).items,[FIRST_WORLD]);
 assert.deepEqual(directoryPage(rows,{query:'member-3'}).items,[rows[3]]);
 assert.deepEqual(directoryPage(rows,{query:'Tide 星湾'}).items,[rows[3]]);
 const followed=readWorldFollowing('["member-3","unknown","member-3"]',rows);
 assert.deepEqual([...followed],['member-3']);
 assert.deepEqual(directoryPage(rows,{following:followed}).items,[rows[3]]);
 assert.equal(directoryPage(rows,{following:readWorldFollowing('{}',rows)}).total,0);
});

test('standalone finder ranks exact IDs first, supports ID mode, and ignores private fields',async()=>{
 const {findPublicWorlds}=await import('../src/world-directory.js');
 const decoy={...rows[0],name:'Member-3',bio:'Local Harbor',world:{...rows[0].world,name:'Member-3'}};
 assert.deepEqual(findPublicWorlds([decoy,...rows.slice(1)],'member-3').items.slice(0,2),[rows[3],decoy]);
 assert.deepEqual(findPublicWorlds([decoy,...rows.slice(1)],' ＠ＭＥＭＢＥＲ－３ ').items,[rows[3]]);
 assert.deepEqual(findPublicWorlds(rows,'@xindi').items,[FIRST_WORLD]);
 assert.equal(findPublicWorlds(rows,'@').total,0);
 assert.equal(findPublicWorlds([decoy],'Local Harbor').total,0);
 assert.deepEqual(findPublicWorlds(rows,'Tide 星湾').items,[rows[3]]);
 assert.equal(findPublicWorlds(rows,'distant',{page:1}).current,1);
});
