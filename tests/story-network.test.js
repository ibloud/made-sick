'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {JSDOM}=require('jsdom');
const network=require('../story-network.js');
const html=fs.readFileSync(path.join(__dirname,'../story-finder.html'),'utf8');
const did='did:plc:abcdefghijklmnopqrstuvwx';
const cid='bafyreiaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa';
const post=(rkey,opts={})=>({uri:'at://'+did+'/app.bsky.feed.post/'+rkey,cid,author:{did,handle:'source.example'},record:{$type:'app.bsky.feed.post',text:'A public post',createdAt:'2026-12-29T12:30:00Z'},replyCount:0,...opts});
const response=(data,status=200)=>new Response(JSON.stringify(data),{status,headers:{'content-type':'application/json'}});
const fixture=fetcher=>{const dom=new JSDOM(html,{url:'https://made-sick.org/story-finder.html',runScripts:'outside-only'});const doc=dom.window.document;const api=network.bind(doc,fetcher);return {dom,doc,api}};
test('network reader sends bounded credential-free requests to only the tested public index',async()=>{
 const inputs={q:'"artist name"',url:'https://example.org/story?one=2',from:'2026-12-29',to:'2026-12-30',author:'@source.example',sort:'top'};
 let called=false;
 const result=await network.page(inputs,'cursor+opaque',async(raw,options)=>{
  called=true;const u=new URL(raw);
  assert.equal(u.origin+u.pathname,network.endpoint);
  assert.equal(u.searchParams.get('q'),inputs.q);assert.equal(u.searchParams.get('url'),inputs.url);
  assert.equal(u.searchParams.get('author'),'source.example');assert.equal(u.searchParams.get('sort'),'top');
  assert.equal(u.searchParams.get('since'),'2026-12-29T00:00:00.000Z');assert.equal(u.searchParams.get('until'),'2026-12-31T00:00:00.000Z');
  assert.equal(u.searchParams.get('cursor'),'cursor+opaque');assert.equal(u.searchParams.get('limit'),'50');
  assert.equal(options.credentials,'omit');assert.equal(options.redirect,'error');assert.equal(options.referrerPolicy,'no-referrer');
  assert.deepEqual(options.headers,{Accept:'application/json'});assert.ok(options.signal instanceof AbortSignal);
  return response({posts:[post('abc')],hitsTotal:2,cursor:'another'});
 });
 assert.equal(called,true);assert.equal(result.items.length,1);assert.equal(result.indexCount,2);assert.equal(result.cursor,'another');
 assert.equal(result.items[0].uri,post('abc').uri);assert.ok(result.items[0].retrievedAt);
});
test('URL-only and long valid article link requests remain URL-only; malformed filters never fetch',async()=>{
 const article='https://example.org/news?title='+'x'.repeat(650);
 const f=network.filters({url:article});
 assert.equal(f.q,'');assert.equal(f.url,article);
 await network.page(f,null,async(raw)=>{const u=new URL(raw);assert.equal(u.searchParams.get('q'),article);assert.equal(u.searchParams.get('url'),article);return response({posts:[]})});
 for(const bad of [{},{q:'x'.repeat(401)},{url:'http://example.org/'},{url:'https://u:p@example.org/news'},{url:'https://example.org:8443/news'},{url:'not a URL'},{q:'topic',author:'https://evil.example'}, {q:'topic',author:'x-.example'}, {q:'topic',author:'did:plc:short'}, {q:'topic',from:'2026-02-30'}, {q:'topic',from:'2026-12-30',to:'2026-12-29'}]){
  await assert.rejects(network.page(bad,null,()=>assert.fail('invalid request fetched')));
 }
});
test('hidden/blocked/unavailable/malformed posts fail closed and dates and author are checked locally',async()=>{
 const hidden=['!no-unauthenticated','!hide','!takedown'].flatMap(val=>[post('a',{labels:[{val}]}),post('b',{author:{did,handle:'source.example',labels:[{val}]}})]);
 const malformed=[post('bad',{uri:'https://example.org/'}),post('..'),post('bad',{cid:'bad'}),post('bad',{author:{did:'did:plc:zzzzzzzzzzzzzzzzzzzzzzzz',handle:'source.example'}}),post('bad',{record:{text:'untyped',createdAt:'2026-12-29T00:00:00Z'}})];
 const hiddenPosts=[...hidden,...malformed,post('blocked',{blocked:true}),post('notfound',{notFound:true}),post('blocking',{author:{did,handle:'source.example',viewer:{blocking:'record'}}})];
 const otherDate=post('old',{record:{$type:'app.bsky.feed.post',text:'older',createdAt:'2026-12-28T23:59:59Z'}});
 const otherAuthor=post('wrong',{author:{did,handle:'other.example'}});
 const publicPost=post('valid');
 const result=await network.page({q:'topic',author:'source.example',from:'2026-12-29',to:'2026-12-29'},null,async()=>response({posts:[publicPost,...hiddenPosts,otherDate,otherAuthor],hitsTotal:80}));
 assert.equal(result.items.length,1);assert.equal(result.items[0].uri,publicPost.uri);assert.equal(result.indexCount,80);assert.equal(result.returned,hiddenPosts.length+3);
});
test('reject malformed, repeated and oversized responses rather than silently complete',async()=>{
 for(const data of [{feed:[]},{posts:[],cursor:7},{posts:[],cursor:''},{posts:[],cursor:'same'},{posts:Array(51).fill(post('abc'))}]){
  await assert.rejects(network.page({q:'topic'},'same',async()=>response(data)),/Invalid/);
 }
 await assert.rejects(network.page({q:'topic'},null,async()=>response({posts:[],big:'x'.repeat(3_000_000)})),/exceeds 3 MB/);
 await assert.rejects(network.page({q:'topic'},null,async()=>response({},403)),error=>error.status===403);
 await assert.rejects(network.page({q:'topic'},null,async()=>response({},429)),error=>error.status===429);
});
test('network UI inserts all untrusted text literally, preserves checked reference-only export, and opens conversation only on explicit click',async()=>{
 const raw=post('abc',{record:{$type:'app.bsky.feed.post',text:'<img onerror="alert(1)"> <script>alert(2)</script>',createdAt:'2026-12-29T12:00:00Z'}});
 const {dom,doc,api}=fixture(async()=>response({posts:[raw],hitsTotal:1}));
 try{
  doc.getElementById('network-query').value='test';await api.run(true);
  assert.equal(doc.querySelectorAll('#network-results article').length,1);
  assert.equal(doc.querySelector('#network-results img'),null);assert.equal(doc.querySelector('#network-results script'),null);assert.match(doc.querySelector('#network-results p').textContent,/<img/);
  assert.equal(doc.querySelector('#network-results a').href,'https://bsky.app/profile/'+encodeURIComponent(did)+'/post/abc');
  const check=doc.querySelector('#network-results input');check.click();assert.equal(api.state.selected.size,1);assert.equal(doc.getElementById('network-export').disabled,false);
  const payload=network.referenceExport(api.state.items.map(item=>({...item,unsafe:'discarded'})));
  assert.equal(payload.schema,'made-sick.network-references/v1');assert.ok(payload.posts[0].uri);assert.ok(payload.posts[0].cid);assert.ok(payload.posts[0].retrievedAt);
  assert.equal('text' in payload.posts[0],false);assert.equal('unsafe' in payload.posts[0],false);assert.equal(JSON.stringify(payload).includes('alert'),false);
  doc.querySelector('#network-results button').click();assert.equal(doc.getElementById('post-link').value,api.state.items[0].url);
  assert.equal(doc.activeElement,doc.getElementById('post-link'));assert.equal(doc.getElementById('thread-results').childElementCount,0);
  assert.equal(doc.querySelectorAll('#results article').length,0);
  doc.getElementById('network-clear').click();assert.equal(doc.querySelectorAll('#network-results article').length,0);assert.equal(doc.getElementById('network-query').value,'');assert.equal(doc.getElementById('network-export').disabled,true);
 }finally{dom.window.close()}
});
test('pagination retains results and cursor on cancellation, denial and rate-limit, rejects stale filters and deduplicates on retry',async()=>{
 let calls=0,started;
 const pending=new Promise(resolve=>started=resolve);
 const {dom,doc,api}=fixture(async(raw,{signal})=>{
  const u=new URL(raw);
  calls++;
  if(calls===1)return response({posts:[post('one')],hitsTotal:10,cursor:'next'});
  assert.equal(u.searchParams.get('cursor'),'next');assert.equal(u.searchParams.get('q'),'first');
  if(calls===2){started();return new Promise((_,reject)=>signal.addEventListener('abort',()=>reject(Object.assign(new Error('aborted'),{name:'AbortError'})),{once:true}))}
  if(calls===3)return response({},403);
  if(calls===4)return response({},429);
  return response({posts:[post('one'),post('two')],hitsTotal:10,cursor:'after'});
 });
 try{
  doc.getElementById('network-query').value='first';await api.run(true);
  assert.equal(api.state.cursor,'next');assert.equal(api.state.items.length,1);
  doc.querySelector('#network-results input').click();
  const loading=api.run(false);await pending;doc.getElementById('network-stop').click();await loading;
  assert.equal(api.state.cursor,'next');assert.equal(api.state.items.length,1);assert.equal(api.state.selected.size,1);assert.match(doc.getElementById('network-status').textContent,/Search stopped/);
  await api.run(false);assert.match(doc.getElementById('network-status').textContent,/Public provider access unavailable/);
  await api.run(false);assert.match(doc.getElementById('network-status').textContent,/rate limit/);
  doc.getElementById('network-query').value='other';
  doc.getElementById('network-query').dispatchEvent(new dom.window.Event('input'));assert.equal(doc.getElementById('network-more').disabled,true);
  await api.run(false);assert.equal(calls,4);
  doc.getElementById('network-query').value='first';doc.getElementById('network-query').dispatchEvent(new dom.window.Event('input'));
  await api.run(false);assert.equal(api.state.items.length,2);assert.equal(api.state.selected.size,1);assert.equal(api.state.cursor,'after');
  assert.match(doc.getElementById('network-status').textContent,/Historical coverage is incomplete/);
 }finally{dom.window.close()}
});
test('five page cap; recurrent cursor is fail-closed and does not mutate retained result set',async()=>{
 let calls=0;
 const {dom,doc,api}=fixture(async()=>{calls++;return response({posts:[post(String(calls))],cursor:String(calls),hitsTotal:999})});
 try{
  doc.getElementById('network-query').value='topic';await api.run(true);
  for(let i=1;i<8;i++)await api.run(false);
  assert.equal(calls,5);assert.equal(api.state.items.length,5);assert.equal(doc.getElementById('network-more').disabled,true);
  assert.match(doc.getElementById('network-status').textContent,/Session limit reached/);
 }finally{dom.window.close()}
});
test('five separate modes and single shared stylesheet; live panel script is actually loaded',()=>{
 const {window}=new JSDOM(html);
 try{const doc=window.document;
  const nav=doc.querySelector('nav[aria-label="Story Finder modes"]');
  assert.deepEqual([...nav.querySelectorAll('a')].map(a=>a.hash),['#network-search','#finder','#thread-title','#jetstream','#human-perspectives']);
  assert.equal(doc.querySelectorAll('link[rel="stylesheet"]').length,1);
  assert.ok(doc.querySelector('script[src^="story-network.js"]'));
  assert.ok(doc.querySelector('script[src^="story-jetstream-ui.js"]'));
  assert.equal(doc.querySelector('script[src="navigation.js"]').textContent.trim(),'');
  assert.notEqual(doc.querySelector('#jetstream').closest('[aria-labelledby="thread-title"]'),doc.querySelector('[aria-labelledby="thread-title"]'));
 }finally{window.close()}
});

test('existing live mode scripts parse and explicitly start/stop a simulated WebSocket',async()=>{
 const dom=new JSDOM(html,{url:'https://made-sick.org/story-finder.html',runScripts:'outside-only'});
 const w=dom.window,doc=w.document;let socket;
 try{
  w.WebSocket=class {constructor(url){this.url=url;socket=this;}close(){this.closed=true;}};
  w.$=id=>doc.getElementById(id);
  w.eval(fs.readFileSync(path.join(__dirname,'../story-jetstream.js'),'utf8'));
  w.eval(fs.readFileSync(path.join(__dirname,'../story-jetstream-ui.js'),'utf8'));
  assert.equal(socket,undefined);
  doc.getElementById('jetstream-query').value='public';
  doc.getElementById('jetstream-start').click();
  assert.ok(socket);assert.match(socket.url,/collections=app.bsky.feed.post/);
  socket.onopen();
  socket.onmessage({data:JSON.stringify({kind:'commit',did,commit:{operation:'create',collection:'app.bsky.feed.post',rkey:'one',cid,record:post('one').record}})});
  assert.equal(doc.querySelectorAll('#jetstream-results article').length,1);
  assert.match(doc.getElementById('jetstream-status').textContent,/1 matches/);
  doc.getElementById('jetstream-stop').click();assert.equal(socket.closed,true);
  assert.match(doc.getElementById('jetstream-status').textContent,/stopped/i);
  assert.equal(doc.querySelectorAll('#network-results article').length,0);
 }finally{w.close()}
});
