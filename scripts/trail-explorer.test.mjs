import {readFile,readdir} from 'node:fs/promises';
import test from 'node:test';
import assert from 'node:assert/strict';
test('the anonymous trail explorer has no founder portrait or artwork dependency',async()=>{
 const html=await readFile(new URL('../index.html',import.meta.url),'utf8');
 const art=html.slice(html.indexOf('<g id="trail-explorer"'),html.indexOf('<g id="walker-position"'));
 assert.match(art,/id="trail-front"/);
 assert.match(art,/id="trail-back"/);
 assert.doesNotMatch(art,/Xindi|<image|data:|href=/i);
 assert.doesNotMatch(html,/founder-portrait|founder-wave-action|assets\/founder/);
 const assets=await readdir(new URL('../src/assets/',import.meta.url));
 assert.ok(!assets.includes('founder'));
});
