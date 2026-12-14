import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import test from 'node:test';
import {parsePlanetPack} from '../src/registry.mjs';
import {publicationStatus,WORLD_REVIEW_FORM} from '../src/world-publication.js';

const raw=readFileSync(new URL('../community/examples/first-explorer.json',import.meta.url),'utf8');
const candidate=parsePlanetPack(raw);

test('a local draft or prepared receipt cannot grant a public world link',()=>{
 assert.equal(publicationStatus(null,[candidate]).state,'draft');
 assert.equal(publicationStatus('not JSON',[candidate]).state,'draft');
 assert.equal(publicationStatus(raw,[]).state,'prepared');
 assert.equal(publicationStatus(raw,[{...candidate,name:'Another explorer'}]).state,'different');
 assert.equal(publicationStatus(raw,[{...candidate,id:'other-world'}]).state,'prepared');
});
test('a matching catalog entry offers only the reviewed record',()=>{
 assert.equal(publicationStatus(raw,[candidate]).live,candidate);
 assert.equal(publicationStatus(raw,[candidate]).state,'published');
 assert.equal(WORLD_REVIEW_FORM,'https://github.com/Cinsoul/Orbfolk/issues/new?template=world-review.yml');
});
