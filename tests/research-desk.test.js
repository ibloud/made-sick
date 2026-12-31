const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
const read = name => new JSDOM(fs.readFileSync(path.join(root, name), 'utf8')).window.document;
test('research desk is public and appears before contribution and membership', () => {
  const doc = read('journalism.html');
  const desk = doc.querySelector('#research-desk');
  assert.ok(desk);
  assert.ok(desk.compareDocumentPosition(doc.querySelector('#contribute')) & 4);
  assert.equal(desk.querySelectorAll('article').length, 5);
  assert.equal(desk.querySelectorAll('form,input,iframe,script').length, 0);
  for (const article of desk.querySelectorAll('article')) {
    for (const label of ['Known:', 'Open:', 'Evidence needed:', 'Next checkpoint:']) {
      assert.ok([...article.querySelectorAll('strong')].some(e => e.textContent === label));
    }
    assert.ok(article.querySelector('a[href]'));
  }
  for (const route of ['stories.html','join.html']) {
    assert.equal(read(route).querySelectorAll('a[href="journalism.html#research-desk"]').length, 1);
  }
  assert.ok(read('join.html').querySelector('#identity-form'));
});
test('research desk has two local credited visuals and links to public source desks', () => {
  const doc = read('journalism.html');
  const desk = doc.querySelector('#research-desk');
  const imgs = [...desk.querySelectorAll('figure img')];
  assert.equal(imgs.length, 2);
  for (const img of imgs) {
    assert.ok(img.alt.length > 20);
    assert.ok(img.getAttribute('width') && img.getAttribute('height'));
    assert.ok(img.closest('figure').querySelector('figcaption').textContent.includes('AI-assisted'));
    assert.ok(fs.statSync(path.join(root,img.getAttribute('src'))).size < 300000);
  }
  assert.equal(desk.querySelectorAll('a[href*="/starter-pack/"]').length,3);
  assert.equal(desk.querySelectorAll('a[href*="/lists/"]').length,2);
  assert.equal(doc.querySelectorAll('link[rel="stylesheet"]').length,1);
});
