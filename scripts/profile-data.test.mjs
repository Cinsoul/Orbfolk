import {test} from 'node:test';
import assert from 'node:assert/strict';
import D from '../src/world-data.js';
import {localProfile,updateProfile,profileBackup,restoreProfileBackup,findPublicProfileDraft} from '../src/profile-data.js';
import {publicCharacter} from '../src/world-zones.js';
import {findPublicWorlds, FIRST_WORLD, publicWorldLink} from '../src/world-directory.js';

const make=()=>D.world({
 id:'local-world-a1',name:'Local Harbor',theme:'tide',rule:'drift',
 avatar:{name:'Explorer',appearance:{hair:'crop'},outfit:'moss'},
 marks:[{id:'archived-note-a1',worldId:'local-world-a1',text:'Private notes',kind:'milestone',archived:true}]
});

test('profile edits persist as an avatar-only change without touching world identity or objects',()=>{
 const before=make(), next=updateProfile(before,{name:' River ',bio:'First line\nSecond line',links:[{type:'X',url:'https://x.com/river?utm_source=track'}]});
 assert.deepEqual({...next,avatar:before.avatar},before);
 assert.deepEqual(next.avatar,{...before.avatar,name:'River',bio:'First line Second line',links:[{type:'X',url:'https://x.com/river'}]});
 assert.deepEqual(D.world(JSON.parse(JSON.stringify(next))),next);
 assert.equal(before.avatar.name,'Explorer');
 assert.throws(()=>updateProfile(before,{name:' ',bio:'',links:[]}),/display name/);
 assert.throws(()=>updateProfile(before,{name:'River',bio:'<b>',links:[]}),/plain text/);
});

test('backup includes archived content and identity, but cannot be mistaken for a public or visit export',()=>{
 const draft=updateProfile(make(),{name:'Local River',bio:'Private sample',links:[{type:'X',url:'https://x.com/river'}]});
 const backup=profileBackup(draft);
 assert.deepEqual(restoreProfileBackup(JSON.parse(JSON.stringify(backup))),draft);
 const visit={version:1,kind:'visit',world:draft};
 assert.throws(()=>restoreProfileBackup(visit),/private Orbfolk backup/);
 assert.throws(()=>D.file(backup),/landmark contribution/);
 assert.throws(()=>D.file(visit),/landmark contribution/);
 assert.throws(()=>restoreProfileBackup({...backup,world:{...draft,id:'x'}}),/not valid/);
 const publicCopy=publicCharacter(draft,'river');
 assert.deepEqual([publicCopy.bio,publicCopy.links],[ '', [] ]);
 assert.equal(Object.hasOwn(publicCopy,'marks'),false);
 assert.equal(findPublicWorlds([],'Local River').total,0);
 assert.match(publicWorldLink('https://example.test/Orbfolk/',FIRST_WORLD,[]),/\?world=xindi$/);
});

test('public card selectively exports allowed links and never falls back to all links',()=>{
 const draft=updateProfile(make(),{name:'River',bio:'Local biography',links:[{type:'X',url:'https://x.com/river'},{type:'GitHub',url:'https://github.com/river'}]});
 assert.deepEqual(publicCharacter(draft,'river',{links:true}).links,[]);
 const preview=publicCharacter(draft,'river',{linkTypes:['GitHub','bogus','GitHub'],bio:false});
 assert.deepEqual(preview.links,[{type:'GitHub',url:'https://github.com/river'}]);
 assert.equal(preview.bio,'');
 assert.equal(publicCharacter(draft,'river',{bio:true}).bio,'Local biography');
 assert.equal(draft.avatar.links.length,2);
});

test('a local profile can be created without granting a planet or public identity',()=>{
 const profile=localProfile({name:' River ',bio:'Quiet\ncorner',links:[{type:'GitHub',url:'https://github.com/river?x=1'},{type:'X',url:'https://example.com/river'}],world:{name:'Particle'},id:'xindi'});
 assert.deepEqual(profile,{name:'River',bio:'Quiet corner',links:[{type:'GitHub',url:'https://github.com/river'}]});
 assert.throws(()=>localProfile({name:' ',bio:''}),/display name/);
});

test('public recovery only matches an explicitly entered exact ID and returns editable fields',()=>{
 const founder={name:'Xindi Wang',bio:'Founder',links:[{type:'GitHub',url:'https://github.com/Cinsoul'}]};
 const reviewed=[{id:'river',name:'River',world:{name:'Shore'},route:[1],appearance:{hair:'crop'}}];
 assert.deepEqual(findPublicProfileDraft('@XINDI',reviewed,founder),
  {id:'xindi',worldName:FIRST_WORLD.world.name,profile:founder});
 assert.deepEqual(findPublicProfileDraft('river',reviewed,founder),
  {id:'river',worldName:'Shore',profile:{name:'River',bio:'',links:[]}});
 for(const id of ['','xin','Shore','https://cinsoul.github.io/Orbfolk/?world=xindi','xindi&place=orbfolk']){
  assert.equal(findPublicProfileDraft(id,reviewed,founder),null);
 }
});
