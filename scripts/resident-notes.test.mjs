import test from 'node:test';
import assert from 'node:assert/strict';
import {FIRST_WORLD} from '../src/world-directory.js';
import {makeVisitorNote,readVisitorNote,visitorStops} from '../src/resident-notes.js';

const peer={id:'mina-studio',name:'Mina',world:{name:'Mina Studio'}};
const peers=[peer];
const url='https://demo.invalid/Orbfolk/?world=xindi&place=arthera#private';
const sample={from:'mina-studio',to:'xindi',place:'arthera',note:'  Thanks for sharing your story!  '};
const read=(packet,target=FIRST_WORLD)=>readVisitorNote(JSON.stringify(packet),target,peers,url);
test('an explicit visitor note carries only a landmark, public IDs and the written text',()=>{
 const packet=makeVisitorNote({...sample,profile:{bio:'private'}},peers);
 assert.deepEqual(Object.keys(packet),['kind','version','from','to','place','note']);
 const screen=read(packet);
 assert.equal(screen.sender,'Mina');
 assert.equal(screen.place,'Arthera Workshop');
 assert.equal(screen.note,'Thanks for sharing your story!');
 assert.equal(screen.returnUrl,'https://demo.invalid/Orbfolk/?world=mina-studio');
});
test('unpublished visitors can leave a guest note without a fabricated world or return link',()=>{
 const packet=makeVisitorNote({to:'xindi',place:'doorstep',note:'Hello!'},peers);
 const screen=read(packet);
 assert.equal(screen.sender,'Guest');assert.equal(screen.returnUrl,null);
 assert.deepEqual(visitorStops(peer),[{id:'doorstep',title:'World entrance'}]);
});
test('recipient and landmark must match the public directory',()=>{
 const packet=makeVisitorNote(sample,peers);
 assert.throws(()=>read(packet,peer),/different world/);
 assert.throws(()=>makeVisitorNote({...sample,to:'mina-studio',from:'xindi'},peers),/landmark/);
 assert.throws(()=>makeVisitorNote({...sample,from:'xindi'},peers),/different published/);
 assert.throws(()=>makeVisitorNote({...sample,from:'unknown-person'},peers),/published/);
});
test('only bounded plain text and the declared schema are accepted',()=>{
 const packet=makeVisitorNote(sample,peers);
 assert.throws(()=>read({...packet,returnUrl:'https://demo.invalid/'}),/not an Orbfolk/);
 assert.throws(()=>readVisitorNote('{',FIRST_WORLD,peers,url),/complete/);
 assert.throws(()=>readVisitorNote('x'.repeat(4097),FIRST_WORLD,peers,url),/valid note/);
 assert.throws(()=>makeVisitorNote({...sample,note:'x'.repeat(281)},peers),/280/);
 assert.throws(()=>makeVisitorNote({...sample,note:'a\u202Eb'},peers),/plain-text/);
 assert.equal(read(makeVisitorNote({...sample,note:'<b>text only</b>'},peers)).note,'<b>text only</b>');
});
