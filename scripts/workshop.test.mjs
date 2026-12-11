import assert from 'node:assert/strict';
import {test} from 'node:test';
import {publicLandmarkAt,publicLandmarkLink,workshopBrief} from '../src/landmark-route.js';
const base='https://example.test/Orbfolk/';
test('public landmark links use approved stops and remove unrelated URL data',()=>{
 const url=publicLandmarkLink(base+'?draft=private#local','arthera');
 assert.equal(url,base+'?world=xindi&place=arthera');
 assert.equal(publicLandmarkAt(url),'arthera');
 assert.equal(publicLandmarkAt(url+'&place=bayes'),null);
 assert.equal(publicLandmarkAt(url+'&world=xindi'),null);
 assert.equal(publicLandmarkAt(base+'?world=another&place=arthera'),null);
 assert.equal(publicLandmarkAt(base+'?world=xindi&place=constructor'),null);
 assert.equal(publicLandmarkLink(base,'draft'),null);
});
test('collaboration drafts contain only the canonical landmark and user-entered proposal',()=>{
 const draft=workshopBrief(base+'?draft=private','integration',' Test the CLI install. ');
 assert.match(draft,/Topic: Integration idea/);
 assert.match(draft,/world=xindi&place=arthera/);
 assert.match(draft,/\n\nTest the CLI install\.$/);
 assert.doesNotMatch(draft,/draft=private/);
 assert.equal(workshopBrief(base,'integration',' '),null);
 assert.equal(workshopBrief(base,'integration','x'.repeat(601)),null);
 assert.equal(workshopBrief(base,'unknown','Hi'),null);
});

test('Orbfolk has its own stop without renaming the founder URL or the Arthera Workshop',()=>{
 const lab=publicLandmarkLink(base,'particle-lab');
 assert.equal(lab,base+'?world=xindi&place=orbfolk');
 assert.equal(publicLandmarkAt(base+'?world=xindi&place=particle-lab'),'particle-lab');
 assert.equal(publicLandmarkAt(lab),'particle-lab');
 assert.equal(publicLandmarkAt(publicLandmarkLink(base,'arthera')),'arthera');
 assert.equal(publicLandmarkAt(base+'?world=xindi'),null);
});
