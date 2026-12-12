import {test} from 'node:test';
import assert from 'node:assert/strict';
import {selectedReleaseLink,readPublicRelease} from '../src/collaboration-release.js';
import {readOrder,advanceOrder} from '../src/collaboration-order.js';
const url='https://github.com/artheras/aria-code/releases/tag/v0.171.0';
const sample={html_url:url,name:'v0.171.0',tag_name:'v0.171.0',draft:false,prerelease:false,published_at:'2026-12-07T01:39:22Z',body:'Notes <b>visible</b>'};
const response=(value=sample,status=200)=>({ok:status>=200&&status<300,status,json:async()=>value});
test('lookup only calls the exact public GitHub release API using a credential-free GET',async()=>{
 const result=await readPublicRelease(url,{fetcher:async(path,options)=>{
  assert.equal(path,'https://api.github.com/repos/artheras/aria-code/releases/tags/v0.171.0');
  assert.equal(options.method,'GET');assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');
  assert.equal(Object.keys(options.headers).filter(k=>k.toLowerCase()==='authorization').length,0);
  return response();
 }});
 assert.equal(result.title,'aria-code v0.171.0');assert.equal(result.release.publishedDay,'2026-12-07');
 assert.ok(!/[<>]/.test(result.release.excerpt));assert.equal(result.url,url);
});
test('site, PR URL, latest alias, credentials, query and path guessing are refused before any request',async()=>{
 for(const value of ['https://fake.example/a/b/releases/tag/v1','https://github.com/a/b/pull/27',
  'https://github.com/a/b/releases/latest','https://user:pass@github.com/a/b/releases/tag/v1',
  'https://github.com/a/b/releases/tag/v1?token=secret','https://github.com/a/b/releases/tag/a%2F..%2Fb']){
  await assert.rejects(readPublicRelease(value,{fetcher:()=>assert.fail('network used')}));
 }
 assert.equal(selectedReleaseLink('https://github.com/a/b/releases/tag/channel%2Fnightly').tag,'channel/nightly');
});
test('unpublished, foreign or changed tags are never used; prereleases are marked',async()=>{
 for(const d of [{...sample,draft:true},{...sample,published_at:null},{...sample,html_url:'https://github.com/octo/other/releases/tag/v0.171.0'},{...sample,tag_name:'v0.172.0'}]){
  await assert.rejects(readPublicRelease(url,{fetcher:async()=>response(d)}),/selected published release/);
 }
 await assert.rejects(readPublicRelease(url,{fetcher:async()=>response({},429)}),/rate limited/);
 const pre=await readPublicRelease(url,{fetcher:async()=>response({...sample,prerelease:true})});
 assert.ok(pre.release.prerelease);
});
test('release data is optional and remains bound to the exact link in an exported work packet',async()=>{
 const brief={company:'Arthera',title:'Launch draft',audience:'Indie developers',deliverables:'Demo draft',due:'2027-01-06',budget:'Not set',source:url};
 const plain=await advanceOrder(null,brief);
 assert.equal(plain.records[0].data.release,undefined);
 const {release}=await readPublicRelease(url,{fetcher:async()=>response()});
 const linked=await advanceOrder(null,{...brief,release});
 assert.deepEqual(await readOrder(JSON.stringify(linked)),linked);
 await assert.rejects(advanceOrder(null,{...brief,release,source:'https://github.com/artheras/aria-code/releases/tag/v0.170.0'}),/match the linked tag/);
});
