'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { JSDOM } = require('jsdom');
const root = path.resolve(__dirname, '..');
const read = name => fs.readFileSync(path.join(root, name), 'utf8');
const document = name => new JSDOM(read(name)).window.document;

test('editorial reading pathway is separate from participant enrollment and generated resources', () => {
  const doc = document('directory.html');
  const shelf = doc.getElementById('editorial-reading');
  assert.ok(shelf);
  assert.equal(shelf.querySelectorAll('.profile-card, .directory-card, form, iframe, script').length, 0);
  assert.equal(shelf.querySelectorAll('article').length, 3);
  assert.equal(shelf.querySelector('a[href="journalism.html"]').textContent.trim(), 'Read the contributor program & editorial standards');
  assert.ok(shelf.querySelector('a[href="journalism.html#source-safety"]'));
  assert.match(shelf.textContent, /not independently verified reporting/);
  assert.match(shelf.textContent, /not permission to republish/);
  assert.ok(doc.querySelector('a[href="#editorial-reading"]'));
  assert.ok(shelf.querySelector('a[href="story-finder.html"]'));
  assert.ok(shelf.querySelector('a[href="field-notes-accessible-creative-filing.html"]'));
  for (const link of shelf.querySelectorAll('a[href^="https:"]')) {
    assert.ok(link.rel.includes('noreferrer'));
    assert.equal(new URL(link.href).hostname, 'made-sick.pckt.blog');
  }
});

test('home keeps three historical cards while making owned journalism discoverable', () => {
  const doc = document('index.html');
  const stories = doc.getElementById('stories');
  assert.equal(stories.querySelectorAll('.story-card').length, 3);
  assert.ok(stories.querySelector('a[href="field-notes.html"]'));
  assert.ok(stories.querySelector('a[href="directory.html#editorial-reading"]'));
});

test('site search surfaces the new field note and journalism workflow by ordinary terms', () => {
  const win = new JSDOM(read('search.html'), {
    url: 'https://made-sick.org/search.html', runScripts: 'outside-only'
  }).window;
  win.matchMedia = () => ({matches: false, addEventListener() {}});
  win.eval(read('navigation.js'));
  try {
    const input = win.document.getElementById('site-query');
    const search = terms => {
      input.value = terms;
      input.dispatchEvent(new win.Event('input', {bubbles: true}));
      return [...win.document.querySelectorAll('#search-results li:not([hidden]) a')].map(a => a.getAttribute('href'));
    };
    assert.ok(search('Siri filing').includes('field-notes-accessible-creative-filing.html'));
    assert.ok(search('From Overwhelmed to Organized').includes('field-notes-accessible-creative-filing.html'));
    assert.ok(search('hip hop journalism').includes('directory.html#editorial-cultural-media'));
    assert.ok(search('journalism source safety').includes('journalism.html'));
    assert.ok(search('story finder consent').includes('directory.html#editorial-public-archives'));
    assert.equal(search('no-such-synthetic-result').length, 0);
    assert.match(win.document.getElementById('search-count').textContent, /No matches/);
  } finally { win.close(); }
});
