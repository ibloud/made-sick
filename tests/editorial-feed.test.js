const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {execFileSync} = require('node:child_process');
const {JSDOM} = require('jsdom');
const root = path.join(__dirname, '..');
test('editorial feed is generated, well-formed and domain bounded', () => {
  execFileSync(process.execPath, ['scripts/build-editorial-feed.cjs', '--check'], {cwd:root});
  const doc = new JSDOM(fs.readFileSync(path.join(root,'feed.xml'),'utf8'), {contentType:'text/xml'}).window.document;
  assert.equal(doc.querySelector('parsererror'),null);
  for(const item of doc.querySelectorAll('item')) assert.equal(new URL(item.querySelector('link').textContent).origin,'https://made-sick.org');
});
test('journalist invitation preserves consent and newsroom independence boundaries', () => {
  const html=fs.readFileSync(path.join(root,'journalism.html'),'utf8');
  assert.match(html,/not a CNN program/);
  assert.match(html,/written approval/);
  assert.match(html,/not currently funded/);
  assert.match(html,/No sponsor may buy/);
  assert.match(html,/ground\.news\/rating-system/);
  assert.match(html,/U\.S\. political context/);
  assert.match(html,/do not rate the bias of each individual article/);
  assert.match(html,/Global Charter/);
  assert.match(html,/UK and Ireland code/);
  assert.match(html,/id="source-safety"/);
  assert.match(html,/real-time locations/);
});

test('independent creator case study is an original discoverable field note, not an access fee', () => {
  const file='field-notes-ren-revenue-forecast.html';
  const doc=new JSDOM(fs.readFileSync(path.join(root,file),'utf8')).window.document;
  assert.equal(doc.querySelector('link[rel="canonical"]').href,'https://made-sick.org/'+file);
  assert.ok(doc.querySelector('.field-note-hero img').alt);
  assert.ok(fs.existsSync(path.join(root,doc.querySelector('.field-note-hero img').getAttribute('src'))));
  for(const link of doc.querySelectorAll('.field-note-contents a')) assert.ok(doc.querySelector(link.getAttribute('href')));
  assert.match(doc.querySelector('#participation').parentElement.textContent,/playtesting stay free/);
  assert.match(doc.body.textContent,/not an activated payment system/);
  assert.match(doc.body.textContent,/AI-assisted research and writing/);
  for(const pathname of ['field-notes.html','sitemap.xml','feed.xml']) assert.ok(fs.readFileSync(path.join(root,pathname),'utf8').includes(file),pathname);
});

test('Excellence editor review links are visible without announcing unpublished drafts', () => {
 const index=new JSDOM(fs.readFileSync(path.join(root,'field-notes.html'),'utf8')).window.document;
 const finder=new JSDOM(fs.readFileSync(path.join(root,'search.html'),'utf8')).window.document;
 for(const file of ['field-notes-excellence-after-the-lesson.html','field-notes-excellence-program-lessons.html']){
   const article=new JSDOM(fs.readFileSync(path.join(root,file),'utf8')).window.document;
   const entry=index.querySelector('main a[href="'+file+'"]');
   assert.ok(entry,file+': Field Notes breadcrumb missing');
   assert.ok(finder.querySelector('#search-results a[href="'+file+'"]'),file+': search route missing');
   const draft=article.querySelector('meta[name="robots"]')?.content.includes('noindex');
   if(draft){
     assert.match(entry.closest('article').textContent,/Draft/);
     assert.ok(index.querySelector('#editorial-review-drafts'));
     for(const xml of ['feed.xml','sitemap.xml']) assert.ok(!fs.readFileSync(path.join(root,xml),'utf8').includes(file),file+': draft in '+xml);
   }else{
     for(const xml of ['feed.xml','sitemap.xml']) assert.ok(fs.readFileSync(path.join(root,xml),'utf8').includes(file),file+': published article absent from '+xml);
   }
 }
});
