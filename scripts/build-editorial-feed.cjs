// Only approved, same-domain editorial entries belong here; directory cards are not articles.
const fs = require('node:fs');
const root = require('node:path').join(__dirname, '..');
const entries = JSON.parse(fs.readFileSync(root + '/editorial-feed.json', 'utf8'));
const escape = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;');
const items = entries.map(entry => {
  const url = new URL(entry.path, 'https://made-sick.org/');
  if (url.origin !== 'https://made-sick.org' || !fs.existsSync(root + url.pathname)) throw Error('Feed entry must exist on Made Sick');
  if (!Number.isFinite(Date.parse(entry.published))) throw Error('Invalid publication date');
  return `<item><title>${escape(entry.title)}</title><link>${url.href}</link><guid isPermaLink="true">${url.href}</guid><pubDate>${new Date(entry.published).toUTCString()}</pubDate><description>${escape(entry.description)}</description><category>${escape(entry.category)}</category></item>`;
});
const output = `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>Made Sick · Editorial &amp; Studio Updates</title><link>https://made-sick.org/</link><description>Original Made Sick editorial resources and publication updates. Commentary, proposals and reporting are explicitly labeled; directory entries and third-party stories are not republished.</description><language>en-US</language><atom:link href="https://made-sick.org/feed.xml" rel="self" type="application/rss+xml"/>${items.join('\n')}</channel></rss>\n`;
if (process.argv.includes('--check')) {
  if (fs.readFileSync(root + '/feed.xml', 'utf8') !== output) throw Error('Run node scripts/build-editorial-feed.cjs');
} else fs.writeFileSync(root + '/feed.xml', output);
