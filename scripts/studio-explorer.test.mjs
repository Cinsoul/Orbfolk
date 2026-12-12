import test from 'node:test';
import assert from 'node:assert/strict';
import {explorerParts,explorerFaces} from '../src/studio-explorer.js';

test('the world-studio explorer has two anchored boots and real depth',()=>{
 const model=explorerParts();
 const boots=model.filter(part=>part.y===0);
 assert.equal(boots.length,2);
 assert(boots.every(p=>p.d>p.w));
 assert(boots[0].x<0&&boots[1].x>0);
 assert.deepEqual(model,explorerParts({outfit:'not-an-outfit',skin:'not-a-skin'}));
});
test('quarter angle exposes a shaded side and editing traits changes actual geometry',()=>{
 const front=explorerFaces({},0),threeQuarter=explorerFaces({},.48);
 assert.equal(threeQuarter.length,front.length+explorerParts().length);
 assert(threeQuarter.every((f,i)=>!i||f.depth>=threeQuarter[i-1].depth));
 assert(explorerParts({hair:'bun',glasses:'round'}).length>explorerParts().length);
 assert.notDeepEqual(explorerFaces({outfit:'moss',skin:'deep'}),threeQuarter);
});
