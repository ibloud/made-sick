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
    const fieldNotes = doc.querySelector('#primary-menu .nav-group:first-child a[href="stories.html"]');
    assert.equal(fieldNotes?.textContent, 'Stories & Field Notes', `${file}: unified editorial navigation`);
    assert.equal(doc.querySelectorAll('#primary-menu a[href="field-notes.html"], #primary-menu a[href="stories.html#field-notes"]').length,0, `${file}: no duplicate editorial menu destination`);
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

test('field note routes opt into native appearance and accessible editorial artwork only where supported', () => {
  for (const file of files) {
    const dom = new JSDOM(fs.readFileSync(path.join(root, file), 'utf8'));
    const doc = dom.window.document;
    const fieldNote = /^field-notes(?:-|\.)/.test(file);
    assert.equal(doc.documentElement.classList.contains('field-notes-document'), fieldNote);
    assert.equal(doc.body.classList.contains('page-field-notes'), fieldNote);
    if (fieldNote) assert.equal(doc.querySelector('meta[name="color-scheme"]')?.content, 'light dark');
    if (file === 'field-notes-accessible-creative-filing.html') {
      const art = doc.querySelector('.field-note-hero img');
      assert.ok(art?.alt && art.width && art.height && fs.existsSync(path.join(root, art.getAttribute('src'))));
      assert.ok(doc.querySelector('.field-note-layout > .field-note-contents'));
      assert.ok(doc.querySelector('.field-note-layout > .field-note-reading'));
      assert.ok(doc.querySelector('.field-note-reading #the-first-request-failed'));
    }
    dom.window.close();
  }
  const sheet = fs.readFileSync(path.join(root, 'styles.css'), 'utf8');
  assert.match(sheet, /@media\s*\(prefers-color-scheme:dark\)/);
  assert.match(sheet, /@media\s*\(prefers-contrast:more\)/);
  assert.match(sheet, /@media\s*\(forced-colors:active\)/);
});

test('editorial body and titles use the scoped reading scale without changing navigation', () => {
  const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
  assert.match(css,/\.made-sick-site\.page-journalism \.journalism-main\s*\{\s*font-size:\s*1\.25rem;\s*line-height:\s*1\.7;/);
  assert.match(css,/\.made-sick-site\.page-journalism \.journalism-main h1\s*\{\s*font-size:\s*clamp\(2rem, 3vw, 3rem\);/);
  assert.match(css,/@media \(max-width: 56rem\)/);
  assert.match(css,/\.made-sick-site \.grouped-header \.wordmark \{[^}]*flex-wrap: wrap/);
});

test('editorial discovery descriptions and resource disclosures reuse the readable scale', () => {
 const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
 assert.match(css,/\.made-sick-site :is\(\.story-copy,\.resource-section\)\s*\{\s*font-size:\s*1\.25rem;\s*line-height:\s*1\.7;/);
 assert.match(css,/\.made-sick-site \.resource-section \.directory-card \.notice\s*\{\s*font-size:\s*1\.25rem;\s*line-height:\s*1\.7;/);
});

test('editorial articles use a full-width reading track and expandable top contents', () => {
  const css=fs.readFileSync(path.join(root,'styles.css'),'utf8');
  assert.match(css,/\.page-journalism \.journalism-layout\s*\{[^}]*grid-template-columns:\s*minmax\(0,1fr\)/);
  assert.match(css,/\.made-sick-site\.page-field-notes \.field-note-layout\s*\{[^}]*grid-template-columns:\s*minmax\(0,1fr\)/);
  assert.match(css,/\.made-sick-site\.page-field-notes \.field-note-reading\s*\{[^}]*max-width:\s*none/);
  for (const file of files.filter(f=>f.startsWith('field-notes-'))) {
    const doc=new JSDOM(fs.readFileSync(path.join(root,file),'utf8')).window.document;
    const header=doc.querySelector('.field-note-hero');
    assert.ok(header?.querySelector(':scope > h1'), file+': headline gets the full page');
    assert.ok(header?.querySelector(':scope > .lede'), file+': lead gets the full page');
    const contents=doc.querySelector('.field-note-layout > .field-note-contents > details');
    assert.ok(contents?.querySelector('summary'),file+': native expandable contents above article');
    assert.equal(contents.open,false,file+': optional contents start collapsed');
    assert.ok(doc.querySelector('.field-note-layout > .field-note-reading'),file+': one reading column');
    for(const link of contents.querySelectorAll('a[href^="#"]')) assert.ok(doc.getElementById(link.hash.slice(1)),file+': missing target '+link.hash);
  }
});
