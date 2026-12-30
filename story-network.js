/* Story Finder historical network lookup. Read-only, explicit request, no persistence. */
(function(root){
'use strict';
const endpoint='https://api.bsky.app/xrpc/app.bsky.feed.searchPosts';
const maxPages=5, pageSize=50, maxBytes=3000000;
const notice='References only; an indexed match is not verification, permission to republish, or proof of comprehensive coverage.';
function dateValue(s){
 if(!s)return '';
 if(!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s))||new Date(s).toISOString().slice(0,10)!==s)throw Error('Enter a valid date.');
 return s;
}
function validAuthor(author){
 const domain=author.startsWith('did:web:')?author.slice(8):author;
 return /^did:plc:[a-z2-7]{24}$/.test(author)||(/^[a-z0-9.-]+$/.test(domain)&&domain.length<=253&&domain.split('.').length>=2&&domain.split('.').every(part=>/^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?$/.test(part))&&/^[a-z][a-z0-9-]*$/.test(domain.split('.').at(-1)));
}
function filters(values){
 const q=String(values.q||'').trim(),rawUrl=String(values.url||'').trim(),author=String(values.author||'').trim().replace(/^@/,'').toLowerCase();
 if(q.length>400||rawUrl.length>2048||author.length>253)throw Error('Search fields are too long.');
 let url='';
 if(rawUrl){let u;try{u=new URL(rawUrl)}catch{throw Error('Enter a full HTTPS article URL.')}if(u.protocol!=='https:'||u.username||u.password||u.port||!u.hostname.includes('.')||u.hostname==='localhost')throw Error('Enter a public HTTPS article URL without credentials or a custom port.');url=u.href;}
 if(!q&&!url)throw Error('Enter search words or an article URL.');
 if(author&&!validAuthor(author))throw Error('Enter a public handle or supported DID.');
 const from=dateValue(values.from),to=dateValue(values.to);
 if(from&&to&&from>to)throw Error('From date must not be after the through date.');
 const sort=values.sort==='top'?'top':'latest';
 return {q,url,author,from,to,sort};
}
function postReference(post){
 if(!post||typeof post!=='object')return null;
 const {uri,cid,author,record}=post;
 const m=/^at:\/\/(did:(?:plc:[a-z2-7]{24}|web:[a-z0-9.-]+))\/app\.bsky\.feed\.post\/([a-zA-Z0-9._~:-]{1,512})$/.exec(uri||'');
 if(!m||['.','..'].includes(m[2])||!validAuthor(m[1])||author?.did!==m[1]||typeof author.handle!=='string'||author.handle.length>253||typeof cid!=='string'||!/^b[a-z2-7]{20,}$/.test(cid)||record?.$type!=='app.bsky.feed.post'||typeof record.text!=='string'||!Number.isFinite(Date.parse(record.createdAt)))return null;
 const hidden=new Set(['!no-unauthenticated','!hide','!takedown']);
 if([...(Array.isArray(author.labels)?author.labels:[]),...(Array.isArray(post.labels)?post.labels:[])].some(label=>label&&!label.neg&&hidden.has(label.val)))return null;
 if(post.blocked||post.notFound||post.viewer?.blocking||post.viewer?.blockedBy||author.blocked||author.viewer?.blocking||author.viewer?.blockedBy)return null;
 return {uri,cid,authorDid:author.did,authorHandle:author.handle,createdAt:record.createdAt,url:'https://bsky.app/profile/'+encodeURIComponent(author.did)+'/post/'+encodeURIComponent(m[2]),text:record.text,reply:Boolean(record.reply),replyCount:Number.isSafeInteger(post.replyCount)&&post.replyCount>=0?post.replyCount:null};
}
async function boundedJson(response){
 if(!response.ok)throw Object.assign(Error('Public network search HTTP '+response.status+'.'),{status:response.status,retryAfter:response.headers?.get('retry-after')||null});
 if(response.body?.getReader){
  const reader=response.body.getReader(),decoder=new TextDecoder();let size=0,raw='';
  try{while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>maxBytes)throw Error('Search response exceeds 3 MB.');raw+=decoder.decode(value,{stream:true})}raw+=decoder.decode();}
  finally{await reader.cancel().catch(()=>{});reader.releaseLock()}
  return JSON.parse(raw);
 }
 const raw=await response.text();if(raw.length>maxBytes)throw Error('Search response exceeds 3 MB.');return JSON.parse(raw);
}
async function page(input,cursor=null,fetcher=fetch,signal){
 const f=filters(input);
 if(cursor!==null&&(typeof cursor!=='string'||!cursor||cursor.length>2000))throw Error('Invalid continuation cursor.');
 const params=new URLSearchParams({q:f.q||f.url,sort:f.sort,limit:String(pageSize)});
 if(f.url)params.set('url',f.url);if(f.author)params.set('author',f.author);
 if(f.from)params.set('since',f.from+'T00:00:00.000Z');
 if(f.to){const date=new Date(f.to+'T00:00:00.000Z');date.setUTCDate(date.getUTCDate()+1);params.set('until',date.toISOString());}
 if(cursor)params.set('cursor',cursor);
 const controller=new AbortController();
 const abort=()=>controller.abort();if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});
 let timedOut=false;
 const timer=setTimeout(()=>{timedOut=true;controller.abort();},15000);
 let data;
 try{
  if(controller.signal.aborted)throw Object.assign(Error('Search stopped.'),{name:'AbortError'});
  const response=await fetcher(endpoint+'?'+params,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',headers:{Accept:'application/json'},signal:controller.signal});
  data=await boundedJson(response);
  if(controller.signal.aborted)throw Object.assign(Error('Search stopped.'),{name:'AbortError'});
 }catch(error){if(timedOut)throw Object.assign(Error('Public search timed out.'),{name:'TimeoutError'});throw error;}
 finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}

 if(!Array.isArray(data.posts)||data.posts.length>pageSize)throw Error('Invalid public search response.');
 const next=data.cursor??null;
 if(next!==null&&(typeof next!=='string'||!next||next.length>2000||next===cursor))throw Error('Invalid or repeated continuation cursor.');
 const retrievedAt=new Date().toISOString();
 const items=data.posts.map(postReference).filter(Boolean).filter(item=>{
  if(f.author&&f.author!==item.authorDid&&f.author!==item.authorHandle.toLowerCase())return false;
  const d=new Date(item.createdAt).toISOString().slice(0,10);
  return (!f.from||d>=f.from)&&(!f.to||d<=f.to);
 }).map(item=>({...item,retrievedAt}));
 return {items,cursor:next,indexCount:Number.isSafeInteger(data.hitsTotal)&&data.hitsTotal>=0?data.hitsTotal:null,returned:data.posts.length,source:endpoint,retrievedAt};
}
function referenceExport(items){
 return {schema:'made-sick.network-references/v1',source:endpoint,exportedAt:new Date().toISOString(),notice,posts:items.map(({uri,cid,authorDid,authorHandle,createdAt,url,retrievedAt})=>({uri,cid,authorDid,authorHandle,createdAt,url,retrievedAt}))};
}
function bind(doc,fetcher=root.fetch.bind(root)){
 const $=id=>doc.getElementById(id),form=$('network-form');if(!form)return;
 const out=$('network-results'),status=$('network-status'),more=$('network-more'),load=$('network-load'),stop=$('network-stop'),clear=$('network-clear'),exp=$('network-export');
 const state={items:[],selected:new Set(),cursor:null,cursors:new Set(),pages:0,query:null,controller:null,loading:false,indexCount:null};
 const input=()=>({q:$('network-query').value,url:$('network-url').value,author:$('network-author').value,from:$('network-from').value,to:$('network-to').value,sort:$('network-sort').value});
 const fields=['network-query','network-url','network-author','network-from','network-to','network-sort'];
 function changed(){try{return JSON.stringify(filters(input()))!==JSON.stringify(state.query)}catch{return true}}
 function updateButtons(){for(const id of fields)$(id).disabled=state.loading;load.disabled=state.loading;stop.disabled=!state.loading;clear.disabled=state.loading;more.disabled=state.loading||!state.cursor||state.pages>=maxPages||changed();exp.disabled=!state.selected.size}
 function reset(){state.items=[];state.selected.clear();state.cursor=null;state.cursors.clear();state.pages=0;state.indexCount=null;state.query=null;out.replaceChildren();updateButtons()}
 function render(){
  out.replaceChildren();
  if(!state.items.length){const p=doc.createElement('p');p.className='empty';p.textContent='No visible matches in retrieved pages. Try another phrase or date range.';out.append(p);}
  state.items.forEach(item=>{
   const art=doc.createElement('article');art.className='post';
   const header=doc.createElement('div');header.className='post-top';
   const label=doc.createElement('label'),box=doc.createElement('input');box.type='checkbox';box.setAttribute('aria-label','Preserve source reference from '+item.authorHandle+' on '+new Date(item.createdAt).toLocaleString());box.checked=state.selected.has(item.uri);box.addEventListener('change',()=>{if(box.checked)state.selected.add(item.uri);else state.selected.delete(item.uri);updateButtons()});label.append(box,' Select reference');
   const date=doc.createElement('time');date.dateTime=item.createdAt;date.textContent=new Date(item.createdAt).toLocaleString();header.append(label,date);
   const author=doc.createElement('strong');author.textContent='@'+item.authorHandle;
   const body=doc.createElement('p');body.textContent=item.text||'[No post text]';
   const links=doc.createElement('div');links.className='post-links';
   const link=doc.createElement('a');link.href=item.url;link.target='_blank';link.rel='noreferrer';link.textContent='Open original ↗';
   const discussion=doc.createElement('button');discussion.type='button';discussion.className='secondary';discussion.setAttribute('aria-label','Inspect conversation from '+item.authorHandle);discussion.textContent='Thread'+(item.replyCount===null?'':' · '+item.replyCount+' '+(item.replyCount===1?'reply':'replies'));
   discussion.addEventListener('click',()=>{const field=$('post-link');field.value=item.url;field.focus();});
   links.append(link,discussion);art.append(header,author,body,links);out.append(art);
  });updateButtons();
 }
 function summary(){
  return state.items.length+' visible unique results · '+state.pages+' retrieved page'+(state.pages===1?'':'s')+
   (state.indexCount===null?'':' · provider reports '+state.indexCount+' indexed candidates')+'. '+
   (state.pages>=maxPages?'Session limit reached. Refine your dates or query.':state.cursor?'More provider results may be available.':'No continuation returned.')+' Historical coverage is incomplete; unavailable or deleted posts are not counted.';
 }
 async function run(fresh){
  if(state.loading)return;
  try{if(fresh){const checked=filters(input());reset();state.query=checked;}else if(!state.cursor||state.pages>=maxPages||changed())return;}
  catch(e){status.textContent=e.message;return;}
  state.loading=true;state.controller=new AbortController();updateButtons();status.textContent='Searching the public index…';
  try{
   const result=await page(state.query,state.cursor,fetcher,state.controller.signal);
   if(result.cursor&&state.cursors.has(result.cursor))throw Error('Repeated continuation cursor.');
   const known=new Set(state.items.map(i=>i.uri));for(const item of result.items)if(!known.has(item.uri)){state.items.push(item);known.add(item.uri)}
   state.cursor=result.cursor;if(state.cursor)state.cursors.add(state.cursor);state.pages++;state.indexCount=result.indexCount;
   render();status.textContent=summary();
  }catch(e){
   status.textContent=(e.name==='AbortError'?'Search stopped.':e.status===429?'Provider rate limit reached. Wait before trying again.':e.status===403||e.status===401?'Public provider access unavailable. No login or alternate private retrieval attempted.':e.name==='TimeoutError'?'Public search timed out.':e.message)+' Previously retrieved results are retained. Historical coverage is incomplete.';
  }finally{state.loading=false;state.controller=null;updateButtons()}
 }
 fields.forEach(id=>$(id).addEventListener('input',()=>{updateButtons();if(state.query&&!state.loading)status.textContent=changed()?'Filters changed. Select Search network to start a new result set. Previous results remain visible.':summary();}));
 form.addEventListener('submit',e=>{e.preventDefault();run(true)});
 more.addEventListener('click',()=>run(false));stop.addEventListener('click',()=>state.controller?.abort());
 clear.addEventListener('click',()=>{reset();form.reset();status.textContent='Network search cleared from this tab.'});
 exp.addEventListener('click',()=>{const payload=referenceExport(state.items.filter(i=>state.selected.has(i.uri)));const blob=new root.Blob([JSON.stringify(payload,null,2)],{type:'application/json'}),url=root.URL.createObjectURL(blob),a=doc.createElement('a');a.href=url;a.download='made-sick-network-references.json';a.click();root.setTimeout(()=>root.URL.revokeObjectURL(url),1000);status.textContent=payload.posts.length+' source references exported. '+notice;});
 return {state,run};
}
const api={endpoint,filters,postReference,page,referenceExport,bind,maxPages,pageSize};
if(typeof module!=='undefined'&&module.exports)module.exports=api;
else{root.STORY_NETWORK=Object.freeze(api);bind(root.document);}
})(globalThis);
