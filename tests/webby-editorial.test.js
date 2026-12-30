const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path');
const {JSDOM}=require('jsdom');
const root=path.join(__dirname,'..');
const read=p=>fs.readFileSync(path.join(root,p),'utf8');
const filename='field-notes-webby-accountability-without-erasure.html';
test('Webby editorial uses the owner-requested standard official embed with a visible caption',()=>{
 const dom=new JSDOM(read(filename)),doc=dom.window.document;
 const frame=doc.querySelector('figure iframe');
 assert.equal(doc.querySelectorAll('iframe').length,1);
 assert.equal(frame.getAttribute('src'),'https://www.youtube-nocookie.com/embed/eW9xH3feKEo');
 assert.ok(frame.title);assert.doesNotMatch(frame.src,/autoplay/);
 assert.equal(frame.loading||frame.getAttribute('loading'),'lazy');
 assert.equal(doc.getElementById('load-artist-video'),null);
 assert.equal(doc.getElementById('artist-video-template'),null);
 const caption=frame.closest('figure').querySelector('figcaption');
 assert.ok(caption.querySelector('a[href="https://www.youtube.com/watch?v=eW9xH3feKEo"]'));
 assert.match(caption.textContent,/JP On Da Track/);
 assert.match(caption.textContent,/YouTube may receive connection data/);
 dom.window.close();
});
test('Webby field note has traceable evidence, editorial index, RSS, and one stylesheet',()=>{
 const doc=new JSDOM(read(filename)).window.document;
 assert.equal(doc.querySelectorAll('link[rel=stylesheet]').length,1);
 for(const id of ['legal-standing','audience','what-webby-said','our-position','editorial-accountability','method'])assert.ok(doc.getElementById(id));
 for(const f of ['field-notes.html','search.html','sitemap.xml','feed.xml'])assert.ok(read(f).includes(filename));
 assert.match(doc.body.textContent,/57 distinct records from 28 accounts/);
});
