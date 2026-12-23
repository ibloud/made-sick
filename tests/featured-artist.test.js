'use strict';
const test = require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs'); const path=require('node:path'); const {JSDOM}=require('jsdom');
const root=path.resolve(__dirname,'..');
const name='field-notes-call-me-karizma-gloom-rooms.html';
const read = p=>fs.readFileSync(path.join(root,p),'utf8');
const doc = s=>new JSDOM(read(s)).window.document;
test('featured artist separates community, paid support, terms, and consent',()=>{
 const article=doc(name);
 assert.equal(article.querySelectorAll('link[rel="stylesheet"]').length,1);
 assert.equal(article.querySelector('link[rel="canonical"]').href,'https://made-sick.org/'+name);
 for(const url of ['https://outnw.me/callmekarizma','https://gloomrooms.callmekarizma.com/','https://gloomyculture.com/songreview','https://gloomyculture.com/packages','https://gloomyculture.com/terms'])assert.ok(article.querySelector('a[href="'+url+'"]'));
 assert.match(article.body.textContent,/not verified production-specific channels/);
 assert.match(article.body.textContent,/not confirmed Loptr Lab partners/);
 assert.match(article.body.textContent,/No pay-to-play/);
 assert.match(article.body.textContent,/AI-assisted research and writing/);
 const player=article.querySelector('.field-note-art iframe');assert.equal(player.getAttribute('src'),'https://www.youtube-nocookie.com/embed/K3GQjjVlrF4');assert.ok(player.title);assert.ok(!player.getAttribute('src').includes('autoplay'));assert.ok(article.querySelector('a[href="https://www.youtube.com/watch?v=K3GQjjVlrF4"]'));assert.match(article.body.textContent,/Ivan Ev/);assert.ok(article.getElementById('press'));assert.ok(article.querySelector('a[href="https://50ways.loptrlab.com/concepts/charlie-growth-site.html"]'));
 const directory=doc('directory.html'); const card=directory.getElementById('resource-gloomy-culture-artist-development');
 assert.ok(card);assert.ok(card.querySelector('a[href="'+name+'"]'));
 for(const f of ['field-notes.html','search.html'])assert.ok(doc(f).querySelector('a[href="'+name+'"]'));
 assert.match(read('sitemap.xml'),new RegExp(name.replace('.','\\.')));
 assert.match(read('feed.xml'),new RegExp(name.replace('.','\\.')));
});

test('home rotates only second feature and retains the Venus Project in archive',()=>{const cards=[...doc('index.html').querySelectorAll('#stories .story-card')];assert.equal(cards.length,3);assert.match(cards[0].textContent,/People over profit/);assert.ok(cards[1].querySelector('a[href="'+name+'"]'));assert.match(cards[2].textContent,/Have You Noticed/);assert.ok(doc('stories.html').querySelector('a[href*="what-would-change-if-our-systems-made-room-for-us-v7sky0t"]'));assert.match(doc(name).body.textContent,/general lesson for independent creators/);});
