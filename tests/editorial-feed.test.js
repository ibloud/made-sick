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
