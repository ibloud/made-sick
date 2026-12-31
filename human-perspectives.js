(function (root) {
  'use strict';
  const kinds = ['unclassified','firsthand','expert-opinion','reported','primary-record','other'];
  const authorship = ['unknown','human-claimed','machine-disclosed','mixed'];
  const reviews = ['not-reviewed','source-read','corroboration-needed','comparison-complete','disputed','unavailable'];
  const plain = (s, max) => {
    const value = String(s ?? '').trim();
    if (value.length > max) throw new Error('A field exceeds the allowed length.');
    return value;
  };
  function publicLink(value, optional = false) {
    const raw = plain(value, 2048);
    if (!raw && optional) return null;
    let url;
    try { url = new URL(raw); } catch { throw new Error('Enter a valid public HTTPS link.'); }
    if (url.protocol !== 'https:' || url.username || url.password || !url.hostname.includes('.') ||
      /^\d+(?:\.\d+){3}$/.test(url.hostname) || /(?:^|\.)(?:localhost|local|internal|test|invalid)$/.test(url.hostname) ||
      [...url.searchParams.keys()].some(k => /token|secret|password|signature|credential|auth|api[_-]?key/i.test(k))) {
      throw new Error('Use an ordinary public HTTPS permalink without credentials or access tokens.');
    }
    return url.href;
  }
  function date(value) {
    if (!value) return null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || !Number.isFinite(Date.parse(value)) || new Date(value).toISOString().slice(0,10) !== value) {
      throw new Error('Enter a valid date or leave it blank.');
    }
    return value;
  }
  const choice = (value, valid, fallback) => {
    if (!value) return fallback;
    if (!valid.includes(value)) throw new Error('Choose one of the listed classifications.');
    return value;
  };
  function card(input, timestamp = new Date().toISOString()) {
    const url = publicLink(input.url);
    const title = plain(input.title, 200);
    if (!title) throw new Error('Give the source a short identifying title.');
    const evidenceUrl = publicLink(input.evidenceUrl, true);
    if (evidenceUrl === url) throw new Error('Use a separate supporting source rather than the original link.');
    const review = choice(input.review, reviews, 'not-reviewed');
    const readDate = date(input.readDate);
    if (['source-read','comparison-complete'].includes(review) && !readDate) throw new Error('Record when you read the original source.');
    if (review === 'comparison-complete' && !evidenceUrl) throw new Error('Add the separate reference you compared.');
    return {url,title,author:plain(input.author,160)||null,publishedDate:date(input.publishedDate),readDate,
      kind:choice(input.kind,kinds,'unclassified'),authorship:choice(input.authorship,authorship,'unknown'),
      review,evidenceUrl,note:plain(input.note,500)||null,createdAt:timestamp,updatedAt:timestamp};
  }
  function packet(cards, timestamp = new Date().toISOString()) {
    return {schema:'made-sick.human-perspectives/v1',exportedAt:timestamp,
      assessment:'visitor-entered; no automatic source, identity, authorship or credential verification',references:cards.map(c=>({...c}))};
  }
  function bind(doc) {
    const by = id => doc.getElementById(id);
    const form = by('perspectives-form');
    if (!form) return;
    const status=by('perspectives-status'),results=by('perspectives-results'),add=by('perspectives-add'),exportButton=by('perspectives-export');
    const fields={url:'perspective-url',title:'perspective-title',author:'perspective-author',publishedDate:'perspective-date',readDate:'perspective-read',
      kind:'perspective-kind',authorship:'perspective-authorship',review:'perspective-review',evidenceUrl:'perspective-evidence',note:'perspective-note'};
    const cards=new Map();
    const label=(field,value) => [...by(fields[field]).options].find(o=>o.value===value)?.textContent || value;
    let editing=null;
    function resetForm() {form.reset();editing=null;add.textContent='Add card';}
    function node(tag,value) {const e=doc.createElement(tag);e.textContent=value;return e;}
    function link(url,value) {const a=node('a',value);a.href=url;a.target='_blank';a.rel='noopener noreferrer';return a;}
    function action(value,fn,title){const b=node('button',value);b.type='button';b.className='secondary';b.setAttribute('aria-label',value+' '+title);b.addEventListener('click',fn);return b;}
    function render() {
      results.replaceChildren();
      if(!cards.size) {const p=node('p','Add a public link to begin.');p.className='empty';results.append(p);}
      for(const c of cards.values()) {
        const article=node('article','');article.className='post';
        const top=node('strong',c.title);
        const meta=node('p',[c.author||'Byline unknown',c.publishedDate||'Publication date unknown',c.readDate?'Read '+c.readDate:'Read date not recorded'].join(' · '));
        const detail=node('p',[label('kind',c.kind),label('authorship',c.authorship),label('review',c.review)].join(' · '));
        const links=node('div','');links.className='post-links';links.append(link(c.url,'Original source'));
        if(c.evidenceUrl)links.append(link(c.evidenceUrl,'Comparison source'));
        const controls=node('div','');controls.className='actions';
        controls.append(action('Edit',()=>{editing=c.url;for(const [key,id] of Object.entries(fields))by(id).value=c[key]??'';add.textContent='Save card';by(fields.url).focus();status.textContent='Editing '+c.title+'.';},c.title),
          action('Remove',()=>{cards.delete(c.url);if(editing===c.url)resetForm();render();status.textContent='Reference removed. '+cards.size+' remaining.';by(fields.url).focus();},c.title));
        article.append(top,meta,detail);if(c.note)article.append(node('p','Research note: '+c.note));article.append(links,controls);results.append(article);
      }
      exportButton.disabled=!cards.size;
    }
    form.addEventListener('submit',event=>{
      event.preventDefault();
      try{
        const draft=card(Object.fromEntries(Object.entries(fields).map(([key,id])=>[key,by(id).value])));
        if(cards.has(draft.url)&&editing!==draft.url)throw new Error('This source is already saved; choose Edit on its card.');
        if(cards.size>=100&&!editing)throw new Error('This tab holds up to 100 cards. Export or remove cards first.');
        if(editing){draft.createdAt=cards.get(editing).createdAt;cards.delete(editing);}
        cards.set(draft.url,draft);resetForm();render();status.textContent=cards.size+' reference'+(cards.size===1?'':'s')+' ready for review.';by(fields.url).focus();
      }catch(error){status.textContent=error.message;}
    });
    by('perspectives-clear').addEventListener('click',()=>{cards.clear();resetForm();render();status.textContent='Cards and form cleared. Previously exported files remain.';by(fields.url).focus();});
    exportButton.addEventListener('click',()=>{
      if(!cards.size)return;
      const data=packet([...cards.values()]);
      const url=root.URL.createObjectURL(new root.Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      const a=doc.createElement('a');a.href=url;a.download='made-sick-human-perspectives-'+data.exportedAt.slice(0,10)+'.json';a.click();
      root.setTimeout(()=>root.URL.revokeObjectURL(url),1000);
      status.textContent=cards.size+' reference'+(cards.size===1?'':'s')+' exported to your device. Nothing was uploaded.';
    });
    render();
  }
  if(typeof module==='object'&&module.exports)module.exports={publicLink,card,packet};
  else if(root.document)bind(root.document);
})(typeof window==='object'?window:globalThis);
