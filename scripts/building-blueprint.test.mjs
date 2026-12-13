import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BUILD_KITS,buildingBlueprint,parseBuildingBlueprint} from '../src/building-blueprint.js';
import {buildingSpec} from '../src/planet-construction.js';
const raw={version:1,kind:'orbfolk-building-blueprint',style:'gallery',colour:'ice',floors:2,heading:1};
test('presets and portable reusable design use the world’s placement validator',()=>{
 for(const {label,use,...style} of Object.values(BUILD_KITS))assert.ok(buildingSpec({...style,plot:6}));
 assert.deepEqual(parseBuildingBlueprint(JSON.stringify(raw)),raw);
 assert.deepEqual(buildingSpec({...buildingBlueprint(raw),plot:6}),{style:'gallery',colour:'ice',floors:2,heading:1,plot:6});
});
test('portable blueprint rejects private data, asset URLs and out-of-bounds choices',()=>{
 for(const extra of [{plot:0},{name:'Private'},{story:'Do not share'},{url:'https://example.test/x'},{floors:5},{heading:-3},{style:'external'}])
  assert.throws(()=>parseBuildingBlueprint(JSON.stringify({...raw,...extra})));
 assert.throws(()=>parseBuildingBlueprint('界'.repeat(400)),/1 KiB/);
});
