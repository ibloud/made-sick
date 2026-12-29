'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {JSDOM} = require('jsdom');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
test('homepage stays bounded while the directory retains all entries and source-owned resource cards', () => {
 const home = new JSDOM(read('index.html')).window.document;
 const directory = new JSDOM(read('directory.html')).window.document;
 const stories = new JSDOM(read('stories.html')).window.document;
 assert.equal(home.querySelectorAll('.profile-card').length, 3);
 assert.equal(home.querySelectorAll('.story-card').length, 3);
 assert.ok(directory.querySelectorAll('.profile-card').length > 3);
 assert.equal(directory.querySelectorAll('#resources article').length, JSON.parse(read('directory-resources.json')).resources.length);
 assert.equal(stories.querySelector('#resources'), null);
});
test('directory filters distinguish participants from public references', () => {
 const win = new JSDOM(read('directory.html'), {runScripts:'outside-only',url:'https://made-sick.org/directory.html'}).window;
 win.eval(read('app.js'));
 win.document.querySelector('[data-filter="participant"]').click();
 const visible = [...win.document.querySelectorAll('.profile-card:not(.hidden)')];
 assert.ok(visible.length > 0);
 assert.ok(visible.every(card => card.dataset.kind.split(/\s+/).includes('participant')));
 assert.equal(win.document.querySelectorAll('#resources article').length, JSON.parse(read('directory-resources.json')).resources.length);
 win.close();
});
test('directory prioritizes the canonical Companion and does not embed legacy PIXIE', () => {
 const d = new JSDOM(read('directory.html')).window.document;
 const section = d.getElementById('pixie-demo');
 assert.equal(d.querySelector('#resources').nextElementSibling, section);
 assert.equal(section.querySelector('h2').textContent, 'PIXIE · Project Companion');
 const companion = section.querySelector('a.button');
 assert.equal(companion.href, 'https://pixie-project-companion-production.up.railway.app/');
 assert.ok(companion.rel.includes('noreferrer'));
 const legacy = section.querySelector('details a');
 assert.equal(legacy.href, 'https://50ways.loptrlab.com/pixie/demo/index.html');
 assert.ok(legacy.closest('details'));
 assert.equal(section.querySelectorAll('iframe').length, 0);
 assert.equal(d.querySelector('script[src="directory-pixie.js"]'), null);
 assert.ok(d.querySelector('script[src="pixie-launcher.js"]'));
});

test('resource contract and visible cards stay aligned without enrolling professionals',()=>{
 const data=JSON.parse(read('directory-resources.json'));const doc=new JSDOM(read('directory.html')).window.document;
 assert.equal(data.schema,'made-sick-resources/v1');assert.equal(new Set(data.resources.map(r=>r.id)).size,data.resources.length);
 for(const r of data.resources){const card=doc.getElementById('resource-'+r.id);assert.ok(card);assert.ok(card.textContent.includes(r.name));assert.ok(card.textContent.includes(r.verification));assert.ok([...card.querySelectorAll('a')].some(a=>a.href===r.evidenceUrl));assert.match(r.relationship,/no partnership|Not a confirmed partner/i);assert.equal(new URL(r.url).protocol,'https:');}
 const law=data.resources.find(r=>r.id==='smb-music');assert.equal(law.location,'London');assert.match(law.verification,/require separate checks/);
});

test('community action opens its own grouped cards rather than an inline link wall',()=>{
 const d=new JSDOM(read('directory.html')).window.document;
 const data=JSON.parse(read('directory-resources.json')).resources;
 const action=d.querySelector('#community-action');
 assert.equal(action.querySelectorAll('article').length,data.filter(r=>r.tags.includes('community action')).length);
 assert.equal(action.querySelectorAll('nav a').length,4);
 assert.equal(action.querySelectorAll('.resource-category').length,3);
 assert.equal(action.querySelectorAll('p a[href^="#resource-"]').length,0);
 for(const a of action.querySelectorAll('nav a'))assert.ok(d.querySelector(a.getAttribute('href')));
 assert.equal(d.querySelector('#other-resources').querySelectorAll('article').length,data.filter(r=>!r.tags.includes('community action')).length);
 assert.equal(d.querySelectorAll('#community-action').length,1);
});

test('Dylan editorial card is discoverable without participant enrollment, embeds or affiliate links', () => {
 const win = new JSDOM(read('directory.html'), {runScripts:'outside-only',url:'https://made-sick.org/directory.html'}).window;
 const card = win.document.querySelector('#creator-dylan-hasselbaink');
 assert.ok(card);
 assert.equal(card.dataset.kind, 'reference');
 assert.match(card.textContent, /Editorial reference/);
 assert.match(card.textContent, /Not enrolled/);
 assert.match(card.textContent, /not a diagnosis or medical advice/);
 assert.match(card.textContent, /no partnership, affiliate link or endorsement/);
 assert.match(card.textContent, /shop is commercial/);
 assert.equal(card.querySelectorAll('iframe, img, form, script').length, 0);
 const urls = [...card.querySelectorAll('a')].map(link => link.href);
 assert.deepEqual(urls, ['https://www.youtube.com/watch?v=ZvhAm6iC1mQ','https://www.youtube.com/watch?v=Y1jtmqONf9c','https://dylanswigcloset.com/pages/tutorials','https://dylanswigcloset.com/']);
 assert.ok([...card.querySelectorAll('a')].every(link => link.rel.includes('noreferrer')));
 win.eval(read('app.js'));
 win.document.querySelector('[data-filter="reference"]').click();
 assert.equal(card.classList.contains('hidden'), false);
 win.document.querySelector('[data-filter="participant"]').click();
 assert.equal(card.classList.contains('hidden'), true);
 win.document.querySelector('[data-filter="ally"]').click();
 assert.equal(card.classList.contains('hidden'), true);
 win.document.querySelector('[data-filter="all"]').click();
 assert.equal(card.classList.contains('hidden'), false);
 win.close();
 const search = new JSDOM(read('search.html'), {runScripts:'outside-only',url:'https://made-sick.org/search.html'}).window;
 search.matchMedia = () => ({matches:false, addEventListener() {}});
 search.eval(read('navigation.js'));
 const input = search.document.getElementById('site-query');
 input.value = 'Dylan wig';
 input.dispatchEvent(new search.Event('input', {bubbles:true}));
 assert.ok(search.document.querySelector('#search-results li:not([hidden]) a[href="directory.html#creator-dylan-hasselbaink"]'));
 search.close();
});
