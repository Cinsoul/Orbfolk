import test from 'node:test';
import assert from 'node:assert/strict';
import {checkCharacter} from '../src/registry.mjs';
import {readFile} from 'node:fs/promises';
const sample=JSON.parse(await readFile(new URL('../community/examples/first-explorer.json',import.meta.url)));
test('checked-in example validates',()=>assert.deepEqual(checkCharacter(sample,'first-explorer.json'),sample));
test('filename and nonreserved slug required',()=>{
  assert.throws(()=>checkCharacter(sample,'wrong.json'),/filename/);
  assert.throws(()=>checkCharacter({...sample,id:'xindi'}),/unique/);
  assert.throws(()=>checkCharacter({...sample,id:'with/slash'}),/unique/);
});
test('rejects markup, unsupported fields and appearance',()=>{
  assert.throws(()=>checkCharacter({...sample,bio:'<img src=x>'}),/plain text/);
  assert.throws(()=>checkCharacter({...sample,script:'ignored?'}),/unsupported/);
  assert.throws(()=>checkCharacter({...sample,outfit:'user-html'}),/outfit/);
});
test('allows intended profile links; disallows impersonating hosts and credentials',()=>{
  const apply=url=>checkCharacter({...sample,links:[{type:'GitHub',url}]});
  assert.equal(apply('https://github.com/example').links[0].url,'https://github.com/example');
  for(const bad of ['https://github.com.example.com/user','https://user@github.com/example','http://github.com/example','https://github.com/%3Cscript%3E','javascript:alert(1)','https://github.com/example?a=1']){
    assert.throws(()=>apply(bad));
  }
});
