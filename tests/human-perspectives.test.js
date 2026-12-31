'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {JSDOM}=require('jsdom');
const api=require('../human-perspectives.js');
const root=path.join(__dirname,'..');
const html=fs.readFileSync(path.join(root,'story-finder.html'),'utf8');
const code=fs.readFileSync(path.join(root,'human-perspectives.js'),'utf8');
test('source reference has unknown authorship and null unknown dates',()=>{
 const c=api.card({url:'https://example.org/source',title:'Original perspective'});
 assert.equal(c.authorship,'unknown');assert.equal(c.review,'not-reviewed');assert.equal(c.author,null);assert.equal(c.publishedDate,null);assert.equal(c.readDate,null);
 assert.equal(api.packet([c]).schema,'made-sick.human-perspectives/v1');
});
test('unsafe links, credentials, private host and access token are rejected',()=>{
 for(const url of ['javascript:alert(1)','http://example.org/','https://u:p@example.org/','https://127.0.0.1/','https://127.1/','https://host.local/','https://example.org/?access_token=secret','https://example.org/?X-Amz-Signature=x'])assert.throws(()=>api.publicLink(url));
});
test('comparison is distinct, evidence and date required, unknown dates remain blank',()=>{
 const input={url:'https://example.org/source',title:'Source',review:'comparison-complete',readDate:'2026-12-31'};
 assert.throws(()=>api.card(input));assert.throws(()=>api.card({...input,evidenceUrl:input.url}));
 assert.throws(()=>api.card({...input,evidenceUrl:'https://example.org/second',readDate:'2026-02-30'}));
 assert.equal(api.card({...input,evidenceUrl:'https://example.org/second'}).review,'comparison-complete');
});
test('manual form adds, edits, deduplicates, exports, removes and clears with no network or persistence',async()=>{
 const dom=new JSDOM(html,{url:'https://made-sick.org/story-finder.html',runScripts:'outside-only'}),w=dom.window,d=w.document;
 let exported,requests=0;
 w.fetch=()=>{requests++;throw Error('No fetch allowed')};w.WebSocket=()=>{requests++;throw Error('No socket allowed')};
 w.Blob=class{constructor(parts){exported=JSON.parse(parts.join(''));}};
 w.URL.createObjectURL=()=> 'blob:test';w.URL.revokeObjectURL=()=>{};w.HTMLAnchorElement.prototype.click=function(){};
 const $=id=>d.getElementById(id),submit=()=>$('perspectives-form').dispatchEvent(new w.Event('submit',{cancelable:true}));
 try{
  w.eval(code);assert.equal($('perspectives-export').disabled,true);
  $('perspective-url').value='https://example.org/original';$('perspective-title').value='<img src=x onerror=alert(1)>';submit();
  assert.equal(d.querySelectorAll('#perspectives-results article').length,1);assert.equal(d.querySelectorAll('#perspectives-results img').length,0);
  $('perspective-url').value='https://example.org/original';$('perspective-title').value='duplicate';submit();
  assert.match($('perspectives-status').textContent,/already saved/);
  d.querySelector('#perspectives-results button').click();$('perspective-note').value='My own research note';submit();
  assert.match($('perspectives-results').textContent,/My own research note/);
  $('perspectives-export').click();assert.equal(exported.references.length,1);assert.equal(exported.references[0].note,'My own research note');
  assert.equal(exported.references[0].authorship,'unknown');assert.equal(requests,0);assert.equal(w.localStorage.length,0);assert.equal(w.sessionStorage.length,0);
  d.querySelectorAll('#perspectives-results button')[1].click();assert.equal($('perspectives-export').disabled,true);
  $('perspective-title').value='draft';$('perspectives-clear').click();assert.equal($('perspective-title').value,'');
 }finally{w.close()}
});
