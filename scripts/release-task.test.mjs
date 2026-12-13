import test from 'node:test';
import assert from 'node:assert/strict';
import {ARIA_RELEASE_EXAMPLE,makeReleaseTask,sourcePull,resultLink,readReleaseTask,releaseTaskBrief,
 attachReleaseResult,approveReleaseTask,approvedReleaseHandoff,returnReleaseTask} from '../src/release-task.js';

test('the Aria Code example exports a task, not service permissions or a fabricated result',()=>{
 const task=makeReleaseTask({...ARIA_RELEASE_EXAMPLE,apiKey:'do not export'});
 const text=releaseTaskBrief(task);
 assert.equal(task.state,'brief');assert.equal(task.result,null);
 assert.match(text,/artheras\/aria-code\/pull\/542/);assert.match(text,/not verified by Orbfolk/);
 assert.doesNotMatch(text,/do not export|apiKey/);
 assert.throws(()=>approvedReleaseHandoff(task));
});
test('source URLs accept another creator’s GitHub project and reject disguised or write endpoints',()=>{
 assert.equal(sourcePull('https://github.com/another-owner/project/pull/17/'),'https://github.com/another-owner/project/pull/17');
 for(const url of ['https://github.com/another-owner/project/pulls/17','https://github.com/another-owner/project/pull/17?token=abc','https://github.com.example.com/a/b/pull/17','https://a:secret@github.com/a/b/pull/17','https://github.com/a/b/pull/17/files'])
   assert.throws(()=>sourcePull(url),url);
});
test('result link makes no external claim and does not accept embedded credentials or redirect-only inputs',()=>{
 const allowed=['https://youtu.be/dQw4w9WgXcQ','https://www.youtube.com/watch?v=dQw4w9WgXcQ','https://x.com/example/status/17','https://example.com/project/demo'];
 for(const url of allowed)assert.equal(resultLink(url),url);
 for(const url of ['javascript:alert(1)','https://user:pass@example.com/demo','https://example.com/demo?token=secret','https://localhost.local/demo','https://127.0.0.1/demo','https://o.example.com/%2Fsecret','https://example.com/demo#key','https://www.youtube.com/watch?v=dQw4w9WgXcQ&v=other','https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ'])
   assert.throws(()=>resultLink(url),url);
});
test('approval requires an attached result, any replacement returns to review, and revision clears the result',()=>{
 const brief=makeReleaseTask(ARIA_RELEASE_EXAMPLE);
 assert.throws(()=>approveReleaseTask(brief));
 const review=attachReleaseResult(brief,'https://example.com/demo-one');
 assert.equal(review.state,'review');
 assert.throws(()=>approvedReleaseHandoff(review));
 const approved=approveReleaseTask(review);
 assert.match(approvedReleaseHandoff(approved),/does not send, publish, or verify/);
 const replacement=attachReleaseResult(approved,'https://example.com/demo-two');
 assert.equal(replacement.state,'review');assert.throws(()=>approvedReleaseHandoff(replacement));
 assert.deepEqual(returnReleaseTask(replacement),brief);
 assert.deepEqual(readReleaseTask(JSON.stringify(approved)),approved);
 assert.equal(readReleaseTask(JSON.stringify({...approved,result:null})),null);
 assert.equal(readReleaseTask(JSON.stringify({...approved,state:'published'})),null);
});
