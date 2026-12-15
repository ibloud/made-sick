'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
const files = fs.readdirSync(root).filter(file => file.endsWith('.html'));
const canonical = new JSDOM(fs.readFileSync(path.join(root, 'index.html'), 'utf8')).window.document.querySelector('.grouped-header').outerHTML;
test('every site page uses the shared theme and canonical working navigation', () => {
  for (const file of files) {
    const doc = new JSDOM(fs.readFileSync(path.join(root, file), 'utf8')).window.document;
    const sheets = [...doc.querySelectorAll('link[rel="stylesheet"]')];
    assert.ok(doc.body.classList.contains('made-sick-site'), `${file}: missing theme scope`);
    assert.equal(sheets.length, 1, `${file}: exactly one stylesheet`);
    assert.match(sheets[0].getAttribute('href'), /^styles\.css\?/, `${file}: shared stylesheet`);
    assert.equal(doc.querySelectorAll('style, [style]').length, 0, `${file}: no embedded CSS`);
    assert.equal(doc.querySelector('.grouped-header')?.outerHTML, canonical, `${file}: navigation drift`);
    assert.equal(doc.querySelectorAll('script[src="navigation.js"]').length, 1, `${file}: navigation must initialize once`);
  }
});
test('lead paragraphs use the full container through the loaded CSS cascade', () => {
  for (const file of files) {
    const dom = new JSDOM(fs.readFileSync(path.join(root, file), 'utf8'));
    const doc = dom.window.document;
    for (const link of doc.querySelectorAll('link[rel="stylesheet"]')) {
      const sheet = path.join(root, link.getAttribute('href').split('?')[0]);
      const style = doc.createElement('style');
      style.textContent = fs.readFileSync(sheet, 'utf8');
      link.replaceWith(style);
    }
    for (const paragraph of doc.querySelectorAll('main p.lede')) {
      assert.equal(dom.window.getComputedStyle(paragraph).maxWidth, 'none', `${file}: lead paragraph width cap`);
    }
    dom.window.close();
  }
});

test('shared cascade preserves focus and uses one stylesheet cache version', () => {
  const css = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.doesNotMatch(css, /outline:\s*none\s*!important/);
  assert.doesNotMatch(css, /#2659ad/i);
  const versions = new Set(files.map(file => new JSDOM(fs.readFileSync(path.join(root,file),'utf8')).window.document.querySelector('link[rel="stylesheet"]').getAttribute('href')));
  assert.equal(versions.size, 1, 'all pages must use the same authoritative stylesheet version');
});
