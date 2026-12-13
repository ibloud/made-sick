"""Render cards from Made-Sick's single public resource contract."""
import json, pathlib, re, html, sys
root = pathlib.Path(__file__).resolve().parents[1]
data = json.loads((root / 'directory-resources.json').read_text())
e = html.escape
cards = {}
for r in data['resources']:
    for field in ['url', 'evidenceUrl']:
        if not r[field].startswith('https://'):
            raise ValueError('HTTPS resource required')
    anchor = f'<span id="{e(r["legacyAnchor"])}"></span>' if r.get('legacyAnchor') else ''
    extra = ''.join(f'<a href="{e(x["url"])}" rel="noreferrer">{e(x["label"])} ↗</a>' for x in r.get('additionalLinks', []))
    detail_links = ''.join(f'<a href="{e(x["url"])}" rel="noreferrer">{e(x["label"])} ↗</a>' for x in r.get('detailLinks', []))
    evidence = f'<a href="{e(r["evidenceUrl"])}" rel="noreferrer">Source evidence ↗</a>' if r['evidenceUrl'] != r['url'] else ''
    audience = f'<p>{e(r["audience"])}</p>\n' if r.get('audience') else ''
    practice = f'<p>{e(r["practicalAction"])}</p>\n' if r.get('practicalAction') else ''
    role = r['jurisdiction'] or 'Independent community resource'
    cards[r['id']] = f'''<article class="directory-card" id="resource-{e(r['id'])}">
<div class="card-top"><span class="status status-reference">Public resource</span></div>
<h3>{anchor}{e(r['name'])}</h3>
<p class="role">{e(role)}</p>
<p>{e(r['description'])}</p>
<p class="notice">{e(r['relationship'])}</p>
<details><summary>Source, scope &amp; checks</summary>
{audience}{practice}<p>{e(r['verification'])}</p>
<p>Record type: {e(r['recordType'])} · Accessibility: {e(r['accessibility'])}</p>
<p>Source review: {e(r['reviewedOn'] or 'Date unverified')} · Fees: {e(r['fees'])} · Availability: {e(r['availability'])}</p>
{evidence}{detail_links}</details>
<div class="card-actions">
<a href="{e(r['url'])}" rel="noreferrer">{e(r.get('actionLabel', 'Open resource'))} ↗</a>
{extra}
<a href="https://pixie-project-companion-production.up.railway.app/?resource={e(r['id'])}#find-help">Prepare an enquiry with PIXIE ↗</a>
</div>
</article>'''
groups = [["creative-education","Creative freedom & education",["hip-hop-public-health","culture-not-evidence","art-not-evidence","artists-at-risk-connection"]],["safety-wellbeing","Safety & wellbeing",["right-to-be","national-domestic-violence-hotline","cyber-civil-rights-initiative","music-minds-matter"]],["local-community","Community & dialogue",["braver-angels","hip-hop-caucus","juxtaposition-arts","sabathani-community-unite","braver-angels-minnesota"]]]
community_ids = {r['id'] for r in data['resources'] if 'community action' in r.get('tags', [])}
grouped_ids = [rid for _, _, ids in groups for rid in ids]
if len(grouped_ids) != len(set(grouped_ids)) or set(grouped_ids) != community_ids:
    raise ValueError('Community resource categories must cover every tagged resource exactly once')
def heading(card, level):
    return card.replace('<h3>', f'<h{level}>', 1).replace('</h3>', f'</h{level}>', 1)
parts = ["<section id=\"community-action\" class=\"resource-section\" aria-labelledby=\"community-action-title\">\n<h3 id=\"community-action-title\">Play It Forward · From discussion to action</h3>\n<p>Choose a practical next step after a song, reaction or story. Learn, volunteer, share a resource or encourage a creator. Disagreement is welcome; harassment, threats and private disclosures are not. No donation, sign-up or personal disclosure is required.</p>\n<nav class=\"hero-actions resource-jump-links\" aria-label=\"Resource categories\">\n<a class=\"button button-small\" href=\"#creative-education\">Creative freedom</a>\n<a class=\"button button-small\" href=\"#safety-wellbeing\">Safety &amp; wellbeing</a>\n<a class=\"button button-small\" href=\"#local-community\">Community &amp; dialogue</a>\n<a class=\"button button-small\" href=\"#other-resources\">Other tools &amp; help</a>\n</nav>\n<p class=\"directory-note\">For individual or urgent needs, contact the appropriate provider directly. Do not include sensitive information in public comments or general project enquiries.</p>"]
for ident, title, ids in groups:
    content = '\n'.join(heading(cards[rid], 5) for rid in ids)
    parts.append(f'<section class="resource-category" id="{ident}" aria-labelledby="{ident}-title">\n<h4 id="{ident}-title">{e(title)}</h4>\n<div class="cards">\n{content}\n</div>\n</section>')
parts.append('</section>')
remaining = '\n'.join(heading(card, 4) for rid, card in cards.items() if rid not in community_ids)
parts.append('<section class="resource-section" id="other-resources" aria-labelledby="other-resources-title">\n<h3 id="other-resources-title">Other tools, communities &amp; professional help</h3>\n<div class="cards">\n' + remaining + '\n</div>\n</section>')
block = '<!-- BEGIN GENERATED RESOURCES -->\n' + '\n'.join(parts) + '\n<!-- END GENERATED RESOURCES -->'
p = root / 'directory.html'
old = p.read_text()
new = re.sub(r'<!-- BEGIN GENERATED RESOURCES -->.*?<!-- END GENERATED RESOURCES -->', lambda _: block, old, flags=re.S)
if '--check' in sys.argv:
    if old != new:
        raise SystemExit('Run python3 scripts/build-resources.py')
else:
    p.write_text(new)
