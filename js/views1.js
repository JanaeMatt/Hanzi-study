/* Screens: home, characters, character detail, words, topics. Each returns { html, after }. */
const V = HZ.views;
const range = (n, size) => Array.from({ length: Math.ceil(n / size) }, (_, i) => [i * size, Math.min(n, (i + 1) * size)]);
HZ.f = HZ.f || { crange: 0, cq: '', cstat: 'all', wrange: 0, wq: '', whide: false };

/* ---------- home ---------- */
V.home = () => {
  const D = HZ.D, learned = Object.keys(HZ.S.learned).length, saved = Object.keys(HZ.S.saved).length, due = HZ.due().length;
  const next = D.chars.filter(c => !HZ.S.learned[c.t]).slice(0, 6);
  const topicLinks = D.topics.slice(0, 6).map(t => `<a class="chip" href="#/topic/${t.id}">${esc(t.name)}</a>`).join('');
  return {
    html: `<h1>Hanzi Study</h1><p class="muted">Traditional characters first, with simplified forms noted. Frequency lists, stroke order, audio, stories and practice in one place.</p>
    <div class="stats" style="margin:16px 0">
      <div class="card stat"><b>${learned}<small class="muted"> / ${D.chars.length}</small></b><span>characters learned</span><div class="bar" style="margin-top:8px"><i style="width:${learned / D.chars.length * 100}%"></i></div></div>
      <div class="card stat"><b>${saved}</b><span>words saved</span></div>
      <div class="card stat"><b>${due}</b><span>due for review</span></div>
      <div class="card stat"><b>${HZ.streak()}</b><span>day streak</span></div></div>
    <a class="card" href="#/study" style="display:block;text-decoration:none;color:inherit;margin-bottom:12px;border-color:var(--brand)"><b>Today's study</b> <span class="muted">${(() => { const s = HZ.S.study && HZ.S.study.date === new Date().toISOString().slice(0, 10) ? HZ.S.study : null; return s ? Object.values(s.done).filter(Boolean).length + ' of 5 steps done' : '5 short steps: learn, review, read, write, use'; })()} →</span></a>
    <div class="row" style="margin-bottom:8px">
      <a class="btn primary" href="#/practice">${due ? `Review ${due} due word${due > 1 ? 's' : ''}` : 'Practice'}</a>
      <a class="btn" href="#/tool">Break down a sentence</a><a class="btn" href="#/stories">Read a story</a></div>
    <h2>Next characters to learn</h2>
    <div class="tiles">${next.map(c => `<a class="tile" href="#/char/${encodeURIComponent(c.t)}"><span class="han">${c.t}</span><small class="py">${esc(c.p[0])}</small><small>#${c.r}</small></a>`).join('') || '<p class="muted">You have marked all characters as learned.</p>'}</div>
    <h2>Word lists by topic</h2><div class="chips">${topicLinks}<a class="chip" href="#/topics">All topics →</a></div>
    <h2>Character map</h2><p class="muted small">The 1000 most common characters, in order. Filled squares are ones you marked as learned.</p>
    <div class="map" role="list">${D.chars.map(c => `<a role="listitem" class="${HZ.S.learned[c.t] ? 'done' : ''}" href="#/char/${encodeURIComponent(c.t)}" title="#${c.r} ${esc(c.p[0])} ${esc(c.m)}">${c.t}</a>`).join('')}</div>
    <h2>Settings and backup</h2>
    <div class="card"><div class="chips" style="margin-top:0">
      <button class="chip" data-act="set" data-k="simp" aria-pressed="${HZ.S.set.simp}">Show simplified forms</button>
      <button class="chip" data-act="set" data-k="slow" aria-pressed="${HZ.S.set.slow}">Slow audio</button>
      <button class="chip" data-act="theme" aria-pressed="false">Switch light/dark</button></div>
      <p class="muted small">Your progress is saved in this browser only. Download a backup to move it to another device.</p>
      <div class="row"><button class="btn sm" data-act="export">Download backup</button>
      <label class="btn sm">Restore backup<input type="file" id="imp" accept="application/json" hidden></label></div></div>
    <h2>Credits</h2><p class="muted small">Word list: Wiktionary Mandarin frequency list 1-1000 (CC BY-SA). Character list: your top-1000 characters list. Dictionary and character origins: CC-CEDICT (CC BY-SA) via the chinese-lexicon package and Dong Chinese. Stroke order: AnimCJK (Arphic Public License), derived from Arphic fonts and Make Me a Hanzi. Example sentences, topic lists and stories were written for this app and should be checked by a fluent speaker.</p>`,
    after() { $('#imp')?.addEventListener('change', HZ.importBackup); }
  };
};

/* ---------- characters ---------- */
HZ.charTiles = () => {
  const f = HZ.f, D = HZ.D, [a, b] = range(D.chars.length, 100)[f.crange] || [0, 100], q = f.cq.trim().toLowerCase();
  let list = q ? D.chars : D.chars.slice(a, b);
  if (q) list = list.filter(c => c.t.includes(q) || c.s.includes(q) || c.p.join(' ').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().includes(q.normalize('NFD').replace(/[̀-ͯ]/g, '')) || c.m.toLowerCase().includes(q));
  if (f.cstat === 'todo') list = list.filter(c => !HZ.S.learned[c.t]); if (f.cstat === 'done') list = list.filter(c => HZ.S.learned[c.t]);
  return list.slice(0, 300).map(c => `<a class="tile ${HZ.S.learned[c.t] ? 'done' : ''}" href="#/char/${encodeURIComponent(c.t)}"><span class="han">${c.t}</span><small class="py">${esc(c.p[0])}</small><small>${esc(c.m.slice(0, 14))}</small></a>`).join('') || '<p class="muted">No characters match.</p>';
};
V.chars = () => {
  const f = HZ.f, D = HZ.D;
  return {
    html: `<h1>Characters</h1><p class="muted">The 1000 most common characters (from your top-1000 list), shown in traditional form.</p>
    <input type="search" id="cq" placeholder="Search a character, pinyin or English" value="${esc(f.cq)}" aria-label="Search characters">
    <div class="chips" id="cr">${range(D.chars.length, 100).map(([a, b], i) => `<button class="chip" data-act="crange" data-i="${i}" aria-pressed="${f.crange === i}">${a + 1}–${b}</button>`).join('')}</div>
    <div class="chips">${[['all', 'All'], ['todo', 'Not learned'], ['done', 'Learned']].map(([k, l]) => `<button class="chip" data-act="cstat" data-k="${k}" aria-pressed="${f.cstat === k}">${l}</button>`).join('')}</div>
    <div class="tiles" id="ctiles">${HZ.charTiles()}</div>`,
    after() { $('#cq').addEventListener('input', e => { f.cq = e.target.value; $('#ctiles').innerHTML = HZ.charTiles(); }); }
  };
};

/* ---------- one character ---------- */
HZ.exIndex = null;
HZ.sentencesWith = ch => {
  if (!HZ.exIndex) {
    HZ.exIndex = [];
    Object.values(HZ.D.examples).forEach(l => l.forEach(e => HZ.exIndex.push(e)));
    HZ.D.topics.forEach(t => t.phrases.forEach(p => HZ.exIndex.push({ t: p.t, en: p.en, k: p.k })));
    HZ.D.stories.forEach(s => s.lines.forEach(l => HZ.exIndex.push({ t: l.t, en: l.en, k: l.k })));
  }
  const seen = new Set(); return HZ.exIndex.filter(e => e.t.includes(ch) && !seen.has(e.t) && seen.add(e.t)).slice(0, 4);
};
V.char = ch => {
  const D = HZ.D, c = D.cmap[ch];
  if (!c) return { html: `<h1>${esc(ch)}</h1><p class="muted">This character is not in the app's lists yet.</p><a class="btn" href="#/chars">Back</a>` };
  const i = D.chars.indexOf(c), prev = i > 0 ? D.chars[i - 1] : null, next = i >= 0 ? D.chars[i + 1] : null;
  const words = D.words.concat(D.twords).filter(w => w.t.includes(ch) && w.t !== ch).slice(0, 10), ex = HZ.sentencesWith(ch), learned = !!HZ.S.learned[ch];
  const hl = t => esc(t).split(esc(ch)).join(`<span class="hit">${esc(ch)}</span>`);
  return {
    html: `<p class="small"><a href="#/chars">← Characters</a></p>
    <div class="char-head"><div><div id="sb"></div><p class="muted small" style="text-align:center;margin:6px 0">Tap the box to watch it written</p></div>
    <div><div class="row"><span class="big-han">${c.t}</span>${c.s && HZ.S.set.simp ? `<span class="badge s">Simplified: ${esc(c.s)}</span>` : c.s ? '' : '<span class="badge">Simplified: same</span>'}${c.r ? `<span class="badge">#${c.r}</span>` : ""}${c.rad ? `<span class="badge">radical ${esc(c.rad)}</span>` : ""}${c.h ? `<span class="badge">HSK ${c.h}</span>` : ''}</div>
      <p style="font-size:1.4rem;margin:.2rem 0"><span class="py">${esc(c.p.join(', '))}</span> <button class="btn icon sm" data-act="say" data-t="${esc(c.t)}" aria-label="Hear it">▶</button></p>
      <p>${esc(c.m)}</p><p class="muted small">${c.n ? c.n + ' strokes' : 'Stroke data not available for this character'}</p>
      <div class="row"><button class="btn ${learned ? '' : 'primary'}" data-act="learn" data-c="${esc(ch)}">${learned ? '✓ Marked as learned' : 'Mark as learned'}</button>
      <button class="btn" data-act="toggle-save" data-w="${esc(ch)}" aria-pressed="${!!HZ.S.saved[ch]}">${HZ.S.saved[ch] ? '✓ In review' : '+ Add to review'}</button></div></div></div>
    ${c.et ? `<h2>Memory note</h2><div class="note">${esc(c.et.n)}</div><p class="muted small">Origin notes from the Dong Chinese character data.</p>` : ''}
    <h2>Stroke order</h2><div class="strip" id="strip"></div>
    <h2>Practice</h2><p class="muted small">Trace the grey characters, then write from memory.</p><div class="card" style="background:#fff;padding:10px"><div class="wgrid" id="pgrid"></div></div>
    ${words.length ? `<h2>Common words with ${c.t}</h2><div class="list">${words.map(w => HZ.wordRow(w)).join('')}</div>` : ''}
    ${ex.length ? `<h2>In sentences</h2>${ex.map(e => `<div class="ex"><div class="z">${hl(e.t)} <button class="btn icon sm" data-act="say" data-t="${esc(e.t)}" aria-label="Hear sentence">▶</button></div><div class="muted small">${esc(e.k.map(k => k[1] || '').filter(Boolean).join(' '))}</div><div class="muted">${esc(e.en)}</div></div>`).join('')}` : ''}
    <div class="row" style="justify-content:space-between;margin-top:24px">${prev ? `<a class="btn" href="#/char/${encodeURIComponent(prev.t)}">← ${prev.t}</a>` : '<span></span>'}${next ? `<a class="btn" href="#/char/${encodeURIComponent(next.t)}">${next.t} →</a>` : ''}</div>`,
    async after() {
      const d = await HZ.strokes(ch); if (!d) { $('#sb').innerHTML = `<div class="sbox card big-han" style="display:grid;place-items:center">${ch}</div>`; $('#strip').innerHTML = '<p class="muted">No stroke data for this character.</p>'; return; }
      $('#sb').innerHTML = HZ.strokeBox(d); $('#sb svg')._d = d; $('#strip').innerHTML = HZ.strokeStrip(d);
      const fade = [1, .55, .55, .55, .3, .3, .3, .16, .16, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
      $('#pgrid').innerHTML = fade.map(o => `<div class="wcell">${o ? HZ.glyph(d, o) : ''}</div>`).join('');
      HZ.animate($('#sb svg'), d);
    }
  };
};

/* ---------- words ---------- */
HZ.wordList = () => {
  const f = HZ.f, D = HZ.D, [a, b] = range(D.words.length, 100)[f.wrange] || [0, 100], q = f.wq.trim().toLowerCase();
  const strip = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  let list = q ? D.words.filter(w => w.t.includes(q) || w.s.includes(q) || strip(w.p).includes(strip(q)) || w.m.toLowerCase().includes(q)) : D.words.slice(a, b);
  return list.slice(0, 200).map(w => HZ.wordRow(w, { hide: f.whide })).join('') || '<p class="muted">No words match.</p>';
};
V.words = () => {
  const f = HZ.f, D = HZ.D;
  return {
    html: `<h1>Frequency list</h1><p class="muted">${D.words.length} most common words from the Wiktionary Mandarin frequency list. Tap a word for details, ▶ to hear it, + to save it for review.</p>
    <input type="search" id="wq" placeholder="Search traditional, simplified, pinyin or English" value="${esc(f.wq)}" aria-label="Search words">
    <div class="chips">${range(D.words.length, 100).map(([a, b], i) => `<button class="chip" data-act="wrange" data-i="${i}" aria-pressed="${f.wrange === i}">${a + 1}–${b}</button>`).join('')}</div>
    <div class="chips"><button class="chip" data-act="whide" aria-pressed="${f.whide}">Hide meanings (test yourself, tap to reveal)</button><button class="chip" data-act="saveall" >Save this page for review</button></div>
    <div class="list" id="wlist">${HZ.wordList()}</div>`,
    after() { $('#wq').addEventListener('input', e => { f.wq = e.target.value; $('#wlist').innerHTML = HZ.wordList(); }); $('#wlist').addEventListener('click', e => { const m = e.target.closest('.mhide'); if (m) { e.stopPropagation(); m.classList.remove('mhide'); } }, true); }
  };
};

/* ---------- topics ---------- */
HZ.phraseRow = p => {
  const saved = !!HZ.S.saved[p.t];
  return `<div class="ex"><div class="z">${HZ.tokens(p.k)}</div><div class="muted">${esc(p.en)}</div>
    <div class="row" style="margin-top:6px;gap:6px"><button class="btn icon sm" data-act="say" data-t="${esc(p.t)}" aria-label="Hear phrase">▶</button><button class="btn icon sm" data-act="toggle-save" data-w="${esc(p.t)}" aria-pressed="${saved}" aria-label="Save phrase for review">${saved ? '✓' : '+'}</button><span class="py small">${esc(p.p)}</span></div></div>`;
};
V.topics = () => {
  const groups = []; HZ.D.topics.forEach(t => { let g = groups.find(x => x.n === t.group); if (!g) groups.push(g = { n: t.group, l: [] }); g.l.push(t); });
  return {
    html: `<h1>Topics</h1><p class="muted">${HZ.D.topics.length} topics with words and everyday phrases. Meanings come from the same dictionary data as the rest of the app; the phrases were written for this app.</p>
  ${groups.map(g => `<h2>${esc(g.n)}</h2><div class="grid">${g.l.map(t => { const n = t.words.filter(w => HZ.S.saved[w.t]).length + t.phrases.filter(p => HZ.S.saved[p.t]).length; return `<a class="card" style="text-decoration:none;color:inherit" href="#/topic/${t.id}"><div class="han" style="font-size:1.5rem">${esc(t.zh)}</div><b>${esc(t.name)}</b><p class="muted small">${t.words.length} words · ${t.phrases.length} phrases${n ? ` · ${n} saved` : ''}</p></a>`; }).join('')}</div>`).join('')}`
  };
};
V.topic = id => {
  const t = HZ.D.topics.find(x => x.id === id); if (!t) return { html: '<p>Topic not found.</p>' };
  const chars = []; const seen = new Set();
  t.words.forEach(w => [...w.t].forEach(c => { if (isHan(c) && !seen.has(c)) { seen.add(c); chars.push(c); } }));
  return { html: `<p class="small"><a href="#/topics">← Topics</a></p><h1>${esc(t.name)} <span class="han muted" style="font-weight:400">${esc(t.zh)}</span></h1>
    <div class="row"><button class="btn" data-act="savetopic" data-id="${t.id}">+ Save all ${t.words.length} words</button>${t.phrases.length ? `<button class="btn" data-act="savephrases" data-id="${t.id}">+ Save all ${t.phrases.length} phrases</button>` : ''}<button class="btn" data-act="playtopic" data-id="${t.id}">▶ Hear all words</button>
    <a class="btn" href="#/worksheet" data-act="topicsheet" data-id="${t.id}">Practice sheet</a></div>
    <h2>Words (${t.words.length})</h2><div class="list">${t.words.map(w => HZ.wordRow(w)).join('')}</div>
    ${t.phrases.length ? `<h2>Phrases (${t.phrases.length})</h2><p class="muted small">Tap any word inside a phrase for its meaning.</p>${t.phrases.map(HZ.phraseRow).join('')}` : ''}
    <h2>Characters in this topic (${chars.length})</h2><div class="chips">${chars.map(c => HZ.D.cmap[c] ? `<a class="chip han" href="#/char/${encodeURIComponent(c)}" style="font-size:1.2rem">${c}</a>` : `<span class="chip han" style="font-size:1.2rem">${c}</span>`).join('')}</div>` };
};
