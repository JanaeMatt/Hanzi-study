/* Screens: stories, practice, sentence tool, worksheets, guide, more. */
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
HZ.pool = () => { const p = []; Object.values(HZ.D.examples).forEach(l => l.forEach(e => p.push(e))); HZ.D.topics.forEach(t => t.phrases.forEach(x => p.push({ t: x.t, en: x.en, k: x.k }))); return p; };
const hanToks = k => k.filter(t => t.length > 1);

/* ---------- stories ---------- */
V.stories = () => ({
  html: `<h1>Stories</h1><p class="muted">Short stories and dialogues built from common words. Tap any word for its pinyin and meaning, and save it for review.</p>
  <div class="grid">${HZ.D.stories.map(s => {
    const ws = new Set(); s.lines.forEach(l => hanToks(l.k).forEach(t => ws.add(t[0])));
    const fresh = [...ws].filter(w => !HZ.S.saved[w]).length;
    return `<a class="card" style="text-decoration:none;color:inherit" href="#/story/${s.id}"><span class="badge">${esc(s.level)}</span>${HZ.S.fin[s.id] ? ' <span class="badge">✓ read</span>' : ''}<div class="han" style="font-size:1.5rem;margin-top:6px">${esc(s.zh)}</div><b>${esc(s.title)}</b><p class="muted small">${esc(s.desc)}</p><p class="small">${s.lines.length} lines · ${ws.size} words (${fresh} not saved yet)</p></a>`;
  }).join('')}</div>
  <p class="muted small" style="margin-top:16px">More stories can be added by editing <code>data/stories.json</code> (see the README).</p>`
});
HZ.storyOpts = HZ.storyOpts || { py: true, en: true };
V.story = id => {
  const s = HZ.D.stories.find(x => x.id === id); if (!s) return { html: '<p>Story not found.</p>' };
  const ws = new Map(); s.lines.forEach(l => hanToks(l.k).forEach(t => { if (!ws.has(t[0])) ws.set(t[0], t); }));
  const o = HZ.storyOpts;
  return {
    html: `<p class="small"><a href="#/stories">← Stories</a></p><h1>${esc(s.title)} <span class="han muted" style="font-weight:400">${esc(s.zh)}</span></h1><p class="muted">${esc(s.desc)}</p>
    <h2>Learn these words first</h2><div class="row" style="gap:8px">${[...ws.values()].map(t => `<div class="tcard"><span class="han" style="font-size:1.4rem">${esc(t[0])}</span><span class="py small">${esc(t[1])}</span><span class="muted small">${esc((t[2] || '').slice(0, 30))}</span><span class="row" style="gap:4px"><button class="btn icon sm" data-act="say" data-t="${esc(t[0])}" aria-label="Hear ${esc(t[0])}">▶</button><button class="btn icon sm" data-act="toggle-save" data-w="${esc(t[0])}" aria-pressed="${!!HZ.S.saved[t[0]]}" aria-label="Save ${esc(t[0])}">${HZ.S.saved[t[0]] ? '✓' : '+'}</button></span></div>`).join('')}</div>
    <div class="row" style="margin-top:10px"><button class="btn sm" data-act="savestory" data-id="${s.id}">+ Save all words</button></div>
    <h2>Read</h2><div class="chips"><button class="chip" data-act="sopt" data-k="py" aria-pressed="${o.py}">Pinyin</button><button class="chip" data-act="sopt" data-k="en" aria-pressed="${o.en}">English</button><button class="chip" data-act="playstory" data-id="${s.id}">▶ Hear all</button></div>
    <div id="story" class="${o.py ? '' : 'hidepy'}">${s.lines.map((l, i) => `<div class="line"><span class="sp han">${esc(l.sp || '')}</span><div class="z">${HZ.tokens(l.k)}</div><button class="btn icon sm" data-act="say" data-t="${esc(l.t)}" aria-label="Hear line ${i + 1}">▶</button><div class="en ${o.en ? '' : 'hide'}" data-act="reveal">${esc(l.en)}</div></div>`).join('')}</div>
    <div class="row" style="margin-top:16px"><button class="btn ${HZ.S.fin[s.id] ? '' : 'primary'}" data-act="finish" data-id="${s.id}">${HZ.S.fin[s.id] ? '✓ Finished' : 'Mark as finished'}</button></div>`
  };
};

/* ---------- practice ---------- */
const P = HZ.P = { tab: 'cards', card: null, shown: false };
V.practice = () => ({
  html: `<h1>Practice</h1><div class="chips">${[['cards', 'Flashcards'], ['blank', 'Fill in the blank'], ['build', 'Build the sentence']].map(([k, l]) => `<button class="chip" data-act="ptab" data-k="${k}" aria-pressed="${P.tab === k}">${l}</button>`).join('')}</div><div id="pbody"></div>`,
  after() { HZ.drawPractice(); }
});
HZ.drawPractice = () => {
  const el = $('#pbody'); if (!el) return;
  if (P.tab === 'cards') {
    const due = HZ.due(), total = Object.keys(HZ.S.saved).length;
    if (!P.card || !HZ.S.saved[P.card] || HZ.S.saved[P.card].due > Date.now()) P.card = due.length ? pick(due).t : null;
    if (!P.card) { el.innerHTML = `<div class="card"><b>${total ? 'Nothing due right now.' : 'No saved words yet.'}</b><p class="muted">${total ? 'Come back later, or try the sentence exercises.' : 'Save words with the + button in the frequency list, topics or stories.'}</p><div class="row"><a class="btn" href="#/words">Frequency list</a><a class="btn" href="#/topics">Topics</a><a class="btn" href="#/stories">Stories</a></div></div>`; return; }
    const c = HZ.S.saved[P.card], i = HZ.info(c.t);
    el.innerHTML = `<p class="muted small">${due.length} due · ${total} saved</p><div class="card fc" data-act="flip"><div class="big-han" style="${[...c.t].length > 5 ? 'font-size:1.8rem;line-height:1.3' : [...c.t].length > 3 ? 'font-size:3rem' : ''}">${esc(c.t)}</div>${P.shown ? `<div class="py" style="font-size:1.4rem">${esc(i.p || c.p)}</div><div>${esc(i.g || c.g)}</div>${(i.s || c.s) && HZ.S.set.simp ? `<span class="badge s">Simplified: ${esc(i.s || c.s)}</span>` : ''}` : '<p class="muted">Tap to reveal</p>'}
      <button class="btn sm" data-act="say" data-t="${esc(c.t)}">▶ Hear</button></div>
      ${P.shown ? `<div class="row" style="justify-content:center;margin-top:12px"><button class="btn" data-act="grade" data-g="0">Again</button><button class="btn primary" data-act="grade" data-g="1">Good</button><button class="btn" data-act="grade" data-g="2">Easy</button></div>` : ''}`;
  } else if (P.tab === 'blank') {
    if (!P.q) {
      const pool = HZ.pool();
      for (let tries = 0; tries < 30 && !P.q; tries++) {
        const e = pick(pool), cand = e.k.filter(t => t.length > 1 && [...t[0]].length <= 2 && HZ.D.wmap[t[0]]); if (!cand.length) continue;
        const ans = pick(cand), len = [...ans[0]].length;
        const dis = shuffle(HZ.D.words.filter(w => [...w.t].length === len && w.t !== ans[0] && w.r < 300)).slice(0, 3).map(w => w.t);
        P.q = { e, ans: ans[0], opts: shuffle([ans[0], ...dis]), done: false };
      }
    }
    const q = P.q, parts = q.e.k.map(t => t[0] === q.ans ? '<span class="blank">&nbsp;&nbsp;</span>' : esc(t[0])).join('');
    el.innerHTML = `<div class="card"><p class="muted small">Pick the word that completes the sentence.</p><div class="han" style="font-size:1.6rem;margin:10px 0">${q.done ? esc(q.e.t) : parts}</div><p class="muted">${esc(q.e.en)}</p>
      <div class="opts">${q.opts.map(o => `<button class="opt ${q.done ? (o === q.ans ? 'good' : o === q.pick ? 'bad' : '') : ''}" data-act="blankpick" data-o="${esc(o)}" ${q.done ? 'disabled' : ''}>${esc(o)}</button>`).join('')}</div>
      ${q.done ? `<p class="py">${esc(q.e.k.map(t => t[1] || '').filter(Boolean).join(' '))}</p><div class="row"><button class="btn sm" data-act="say" data-t="${esc(q.e.t)}">▶ Hear</button><button class="btn primary" data-act="pnext">Next</button></div>` : ''}</div>`;
  } else {
    if (!P.b) {
      const pool = HZ.pool(); HZ.D.stories.forEach(s => s.lines.forEach(l => pool.push({ t: l.t, en: l.en, k: l.k })));
      const ok = pool.filter(e => { const n = hanToks(e.k).length; return n >= 3 && n <= 7; }), e = pick(ok), toks = hanToks(e.k).map(t => t[0]);
      P.b = { e, toks, bank: shuffle(toks.map((t, i) => ({ t, i }))), ans: [], done: false };
    }
    const b = P.b;
    el.innerHTML = `<div class="card"><p class="muted small">Put the words in the right order.</p><p>${esc(b.e.en)}</p>
      <div class="answer" aria-label="Your sentence">${b.ans.map((a, n) => `<button class="pill" data-act="bremove" data-n="${n}">${esc(a.t)}</button>`).join('')}</div>
      <div class="bank">${b.bank.map(a => `<button class="pill ${b.ans.includes(a) ? 'used' : ''}" data-act="badd" data-i="${a.i}" ${b.ans.includes(a) ? 'disabled' : ''}>${esc(a.t)}</button>`).join('')}</div>
      ${b.done ? `<p><b>${b.right ? 'Correct!' : 'Not quite.'}</b></p><div class="han" style="font-size:1.4rem">${esc(b.e.t)}</div><p class="py">${esc(b.e.k.map(t => t[1] || '').filter(Boolean).join(' '))}</p>` : ''}
      <div class="row"><button class="btn primary" data-act="bcheck" ${b.ans.length !== b.toks.length || b.done ? 'disabled' : ''}>Check</button><button class="btn" data-act="say" data-t="${esc(b.e.t)}">▶ Hear</button><button class="btn" data-act="pnext">${b.done ? 'Next' : 'Skip'}</button></div></div>`;
  }
};

/* ---------- sentence tool ---------- */
HZ.toolText = HZ.toolText || '你喜歡跳舞嗎？\n喜歡，我很喜歡跳舞。\n我不是專業舞者，但是我喜歡跳著玩。';
V.tool = () => ({
  html: `<h1>Sentence breakdown</h1><p class="muted">Type or paste Chinese (traditional or simplified). You get traditional characters, a simplified note, pinyin, audio, word meanings and stroke order.</p>
  <textarea id="ttext" aria-label="Chinese text">${esc(HZ.toolText)}</textarea>
  <div class="row" style="margin:10px 0"><button class="btn primary" data-act="breakdown">Break it down</button></div><div id="tout"></div>`,
  after() { if (HZ.toolText) HZ.breakdown(); }
});
HZ.breakdown = () => {
  HZ.toolText = $('#ttext').value; const raw = HZ.toolText.trim(); if (!raw) { $('#tout').innerHTML = ''; return; }
  const { text, changed } = HZ.toTrad(raw), lines = text.split(/\n+/).filter(Boolean);
  const all = [];
  const html = lines.map(line => {
    const k = HZ.tokenize(line); all.push(...k);
    const py = k.map(t => t.length > 1 ? t[1] : t[0].replace(/[。]/g, '.').replace(/？/g, '?').replace(/，/g, ',').replace(/！/g, '!')).join(' ').replace(/\s+([,.?!])/g, '$1');
    const simp = k.map(t => t.length > 1 && t[3] ? t[3] : t[0]).join('');
    return `<div class="card" style="margin:10px 0"><div class="z han" style="font-size:1.8rem;line-height:2.1">${HZ.tokens(k)}</div><p class="py">${esc(py)}</p>${simp !== line && HZ.S.set.simp ? `<p class="muted small">Simplified: <span class="han">${esc(simp)}</span></p>` : ''}
    <div class="row"><button class="btn sm" data-act="say" data-t="${esc(line)}">▶ Hear</button><button class="btn sm" data-act="say-slow" data-t="${esc(line)}">▶ Slowly</button></div></div>`;
  }).join('');
  const words = []; const seen = new Set(); all.forEach(t => { if (t.length > 1 && !seen.has(t[0])) { seen.add(t[0]); words.push(t); } });
  const chars = []; const cs = new Set(); [...text].forEach(c => { if (isHan(c) && !cs.has(c)) { cs.add(c); chars.push(c); } });
  $('#tout').innerHTML = `${changed ? '<p class="note small">Your text was converted to traditional characters. Check the result, since some simplified characters have more than one traditional form.</p>' : ''}${html}
  <h2>Words</h2><div class="row" style="gap:8px;align-items:stretch">${words.map(t => `<div class="tcard"><span class="han" style="font-size:1.5rem">${esc(t[0])}</span>${t[3] && HZ.S.set.simp ? `<span class="muted small">simp. ${esc(t[3])}</span>` : ''}<span class="py">${esc(t[1])}</span><span class="muted small">${esc((t[2] || '').slice(0, 34))}</span><span class="row" style="gap:4px"><button class="btn icon sm" data-act="say" data-t="${esc(t[0])}" aria-label="Hear ${esc(t[0])}">▶</button><button class="btn icon sm" data-act="toggle-save" data-w="${esc(t[0])}" aria-pressed="${!!HZ.S.saved[t[0]]}" aria-label="Save ${esc(t[0])}">${HZ.S.saved[t[0]] ? '✓' : '+'}</button></span></div>`).join('')}</div>
  <h2>Stroke order for each character</h2><div id="tstrokes">${chars.slice(0, 40).map(c => `<div class="card" style="margin:10px 0" data-ch="${esc(c)}"><div class="row"><span class="big-han">${c}</span><span class="py">${esc(HZ.info(c).p)}</span><span class="muted">${esc(((HZ.D.cmap[c] && HZ.D.cmap[c].m) || HZ.info(c).g || '').slice(0, 40))}</span><a class="btn sm" href="#/char/${encodeURIComponent(c)}" ${HZ.D.cmap[c] ? '' : 'hidden'}>Details</a></div><div class="row" style="align-items:flex-start;margin-top:8px"><div class="sb"></div><div class="strip grow" style="min-width:240px"></div></div></div>`).join('')}</div>${chars.length > 40 ? '<p class="muted small">Showing the first 40 characters.</p>' : ''}`;
  $$('#tstrokes [data-ch]').forEach(async el => {
    const d = await HZ.strokes(el.dataset.ch); if (!d) { $('.sb', el).innerHTML = '<p class="muted small">No stroke data for this character.</p>'; return; }
    $('.sb', el).innerHTML = HZ.strokeBox(d, 'sbox'); $('.sb svg', el)._d = d; $('.strip', el).innerHTML = HZ.strokeStrip(d);
  });
};

/* ---------- worksheets ---------- */
HZ.W = HZ.W || { src: 'range', from: 1, to: 9, text: '你喜歡跳舞嗎我很喜歡專業舞者但是玩', topic: 'hobbies', mode: 'chars', strip: true, made: false };
V.worksheet = () => {
  const W = HZ.W;
  return {
    html: `<h1>Practice sheets</h1><p class="muted">Make a printable sheet in the style of your Traditional Chinese writing practice PDF: model character, stroke-order strip and tracing boxes. Use the print button, then choose “Save as PDF” if you want a file.</p>
    <div class="card noprint"><div class="cols">
      <label>Characters or words from<select id="wsrc"><option value="range">Frequency range (characters)</option><option value="text">Characters in my text</option><option value="topic">A topic list</option><option value="saved">My saved words</option></select></label>
      <label>Sheet type<select id="wmode"><option value="chars">Character practice (stroke order)</option><option value="words">Word practice (copy the words)</option></select></label></div>
      <div id="wopts" class="row" style="margin-top:10px"></div>
      <div class="row" style="margin-top:12px"><button class="btn primary" data-act="mksheet">Make sheet</button><button class="btn" data-act="printsheet">Print</button></div></div>
    <div id="wout"></div>`,
    after() { $('#wsrc').value = W.src; $('#wmode').value = W.mode; $('#wsrc').onchange = e => { W.src = e.target.value; HZ.wOpts(); }; $('#wmode').onchange = e => W.mode = e.target.value; HZ.wOpts(); if (W.made) HZ.makeSheet(); }
  };
};
HZ.wOpts = () => {
  const W = HZ.W, el = $('#wopts');
  el.innerHTML = W.src === 'range' ? `<label>From # <input type="number" id="wfrom" min="1" max="1000" value="${W.from}" style="width:90px"></label><label>to # <input type="number" id="wto" min="1" max="1000" value="${W.to}" style="width:90px"></label><span class="muted small">Up to 30 characters</span>`
    : W.src === 'text' ? `<textarea id="wtext" style="min-height:70px">${esc(W.text)}</textarea>`
      : W.src === 'topic' ? `<select id="wtopic">${HZ.D.topics.map(t => `<option value="${t.id}">${esc(t.name)}</option>`).join('')}</select>` : `<span class="muted small">${Object.keys(HZ.S.saved).length} saved words</span>`;
  if ($('#wtopic')) $('#wtopic').value = W.topic;
};
HZ.makeSheet = async () => {
  const W = HZ.W; W.made = true;
  if ($('#wfrom')) { W.from = +$('#wfrom').value || 1; W.to = +$('#wto').value || W.from; }
  if ($('#wtext')) W.text = $('#wtext').value; if ($('#wtopic')) W.topic = $('#wtopic').value;
  let words = [];
  if (W.src === 'range') words = HZ.D.chars.slice(Math.max(0, W.from - 1), Math.min(W.to, W.from + 29)).map(c => c.t);
  else if (W.src === 'text') { const seen = new Set(); [...HZ.toTrad(W.text).text].forEach(c => { if (isHan(c) && !seen.has(c)) { seen.add(c); words.push(c); } }); words = words.slice(0, 30); }
  else if (W.src === 'topic') words = HZ.D.topics.find(t => t.id === W.topic).words.map(w => w.t).slice(0, 30);
  else words = Object.keys(HZ.S.saved).slice(0, 30);
  const out = $('#wout'); if (!words.length) { out.innerHTML = '<p class="muted">Nothing to show yet. Choose a source first.</p>'; return; }
  const hdr = pg => `<div class="hd"><span>學習中文 · LEARN TRADITIONAL CHINESE</span><span>${pg}</span></div>`;
  const fade = [1, .55, .55, .55, .3, .3, .3, .16, .16, 0, 0, 0];
  let pages = [];
  if (W.mode === 'chars') {
    const chars = [...new Set(words.flatMap(w => [...w].filter(isHan)))].slice(0, 30);
    const blocks = [];
    for (const c of chars) {
      const d = await HZ.strokes(c), i = HZ.info(c), cc = HZ.D.cmap[c];
      const word = HZ.D.words.find(w => w.t.includes(c) && w.t.length > 1);
      blocks.push(`<div class="wblock"><div class="wtop"><div class="wbox">${d ? HZ.glyph(d) : `<div style="font-size:20mm;text-align:center;line-height:25mm">${c}</div>`}</div><div><div><b style="color:#c8402e;font-size:1.3rem">${esc(i.p)}</b> <span style="color:#5a6a76">${d ? d.s.length + ' strokes' : ''}</span></div><div><b>Meaning:</b> ${esc(((cc && cc.m) || i.g || '').slice(0, 70))}</div><div><b>Simplified:</b> ${i.s || (cc && cc.s) ? esc(i.s || cc.s) : 'same'}${word ? ` &nbsp; <b>In use:</b> ${esc(word.t)} ${esc(word.p)}` : ''}</div></div></div>
        ${d && W.strip ? `<div class="wstrip">${d.s.map((_, k) => `<svg viewBox="0 0 1024 1024"><g transform="${FLIP}">${d.s.map((p, j) => `<path d="${p}" fill="${j < k ? '#9aa6ae' : j === k ? '#c8402e' : 'none'}"/>`).join('')}</g></svg>`).join('')}</div>` : ''}
        <div class="wgrid">${Array.from({ length: 24 }, (_, n) => `<div class="wcell">${d && fade[n] ? HZ.glyph(d, fade[n]) : ''}</div>`).join('')}</div></div>`);
    }
    for (let i = 0; i < blocks.length; i += 3) pages.push(blocks.slice(i, i + 3).join(''));
  } else {
    const ws = words.map(w => ({ w, i: HZ.info(w) })), rows = ws.map(({ w, i }) => {
      const cells = []; const cs = [...w];
      cs.forEach(c => cells.push({ c, o: 1 })); cs.forEach(c => cells.push({ c, o: .3 })); cs.forEach(() => cells.push({})); cs.forEach(() => cells.push({}));
      return `<div class="wblock" style="display:grid;grid-template-columns:34mm 1fr;gap:6px;align-items:center"><div><b>${esc(w)}</b><div style="color:#c8402e">${esc(i.p)}</div><div style="font-size:.8rem;color:#5a6a76">${esc((i.g || '').slice(0, 40))}</div></div><div class="wgrid" style="grid-template-columns:repeat(${cells.length},1fr);max-width:${cells.length * 14}mm">${cells.map(x => `<div class="wcell"><span style="display:grid;place-items:center;height:100%;font-family:var(--han);font-size:min(9mm,5vw);color:#14202a;opacity:${x.o || 0}">${x.c || ''}</span></div>`).join('')}</div></div>`;
    });
    for (let i = 0; i < rows.length; i += 11) pages.push(rows.slice(i, i + 11).join(''));
  }
  out.innerHTML = pages.map((p, n) => `<section class="sheetpage">${hdr(`Page ${n + 1}`)}${p}</section>`).join('');
};

/* ---------- guide ---------- */
V.guide = () => ({
  html: `<h1>Pronunciation and writing guide</h1><p class="muted">Pinyin spells Mandarin with the Roman alphabet. Many letters sound different from English, so use the equivalents below and the ▶ buttons.</p>
  <h2>The four tones</h2><div class="card scroll-x"><table class="t"><tr><th>Tone</th><th>Mark</th><th>Shape</th><th>Feels like</th><th>Hear</th></tr>
  ${[['1st', 'ā', 'high and flat', 'hold one steady high note, like singing “ah”', '媽'], ['2nd', 'á', 'rising', 'like asking “huh?” or “what?”', '麻'], ['3rd', 'ǎ', 'dip (low)', 'a doubtful “uh-oh”: fall, then lift a little. Before another 3rd tone it becomes a 2nd.', '馬'], ['4th', 'à', 'falling', 'short and sharp, like an order: “No!”', '罵'], ['neutral', 'a', 'light and short', 'no mark, very quick and soft, like 的, 了, 們', '的']].map(r => `<tr><td>${r[0]}</td><td class="py" style="font-size:1.3rem">${r[1]}</td><td>${r[2]}</td><td>${r[3]}</td><td><button class="btn icon sm" data-act="say" data-t="${r[4]}" aria-label="Hear tone example">▶</button></td></tr>`).join('')}</table>
  <p class="muted small">Same sound, four meanings: mā 媽 (mother), má 麻 (hemp), mǎ 馬 (horse), mà 罵 (scold).</p></div>
  <div class="cols"><div><h2>Initials</h2><div class="card scroll-x"><table class="t">${[['b', 'p in spin (no puff of air)'], ['p', 'p in pie (with a puff)'], ['m / f / n / l', 'as in English'], ['d', 't in stop'], ['t', 't in top (puff)'], ['g', 'k in sky'], ['k', 'k in kite (puff)'], ['h', 'h in he, slightly raspy'], ['j', 'j in jeep (tongue flat, smiling)'], ['q', 'ch in cheese (tongue flat, smiling)'], ['x', 'sh in she (tongue flat, smiling)'], ['zh', 'j in judge (tongue curled back)'], ['ch', 'ch in church (tongue curled back)'], ['sh', 'sh in shirt (tongue curled back)'], ['r', 'between r in red and s in measure'], ['z', 'ds in kids'], ['c', 'ts in cats'], ['s', 's in sun'], ['y / w', 'as in yes / we']].map(r => `<tr><td class="py"><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join('')}</table></div></div>
  <div><h2>Finals</h2><div class="card scroll-x"><table class="t">${[['a', 'a in father'], ['o', 'aw in saw'], ['e', 'uh in duh'], ['i', 'ee in see (after zh, ch, sh, r, z, c, s: a buzzy sound)'], ['u', 'oo in moon'], ['ü', 'say “ee” with rounded lips'], ['ai', 'eye'], ['ei', 'ay in day'], ['ao', 'ow in now'], ['ou', 'oh in go'], ['an', 'ahn'], ['en', 'un in sun'], ['ang', 'ahng'], ['eng', 'ung in lung'], ['ong', 'oong'], ['ia / ie', 'yah / yeh'], ['iu', 'yoh'], ['ui', 'way'], ['uo', 'waw'], ['ian', 'yen'], ['in / ing', 'een / eeng'], ['üe', 'y + weh']].map(r => `<tr><td class="py"><b>${r[0]}</b></td><td>${r[1]}</td></tr>`).join('')}</table></div></div></div>
  <h2>Sound changes</h2><div class="card"><p>不 changes to <b>bú</b> before a 4th tone: 不是 bú shì.</p><p>一 changes to <b>yí</b> before a 4th tone (一個 yí ge) and <b>yì</b> before 1st, 2nd or 3rd tones (一年 yì nián).</p><p>Two 3rd tones in a row: the first becomes a 2nd. 你好 is said “ní hǎo”.</p>
  <p><button class="btn sm" data-act="say" data-t="你好">▶ 你好</button> <button class="btn sm" data-act="say" data-t="不是">▶ 不是</button> <button class="btn sm" data-act="say" data-t="一個">▶ 一個</button></p></div>
  <h2>Stroke order rules</h2><div class="card scroll-x"><table class="t">${[['三', '1. Top to bottom', 'Write higher strokes before lower ones.'], ['川', '2. Left to right', 'Write left parts before right parts.'], ['十', '3. Horizontal before vertical', 'When they cross, the horizontal comes first.'], ['人', '4. Left-falling before right-falling', 'The sweep to the lower left comes before the sweep to the lower right.'], ['小', '5. Middle before the two sides', 'Write the centre, then left, then right.'], ['月', '6. Outside before inside', 'Draw the enclosing frame before what is inside.'], ['日', '7. Close the box last', 'Left, top and right, inside, then the bottom closes it.'], ['中', '8. Centre line through last', 'A vertical or horizontal stroke through the whole character comes last.'], ['我', '9. Dots and small strokes last', 'Dots in the corner or on top are usually last unless at the top of the character.']].map(r => `<tr><td class="han" style="font-size:1.6rem">${r[0]}</td><td><b>${r[1]}</b><br><span class="muted">${r[2]}</span></td></tr>`).join('')}</table></div>
  <h2>Basic stroke types</h2><div class="card scroll-x"><table class="t">${[['一', '橫 héng', 'horizontal, left to right'], ['丨', '豎 shù', 'vertical, top to bottom'], ['丿', '撇 piě', 'left-falling'], ['乀', '捺 nà', 'right-falling'], ['丶', '點 diǎn', 'dot'], ['𠄌', '提 tí', 'rising flick'], ['乛', '折 zhé', 'turning stroke or corner'], ['亅', '鉤 gōu', 'hook at the end of a stroke']].map(r => `<tr><td class="han" style="font-size:1.6rem">${r[0]}</td><td class="han"><b>${r[1]}</b></td><td>${r[2]}</td></tr>`).join('')}</table></div>
  <p class="muted small">Based on the pronunciation and stroke-order pages of your Traditional Chinese writing practice PDF.</p>`
});

V.more = () => ({
  html: `<h1>More</h1><div class="list">${[['chars', 'Characters', 'The 1000 most common characters with stroke order'], ['topics', 'Topics', 'Word and phrase lists by topic'], ['tool', 'Sentence breakdown', 'Paste Chinese and get pinyin, audio and strokes'], ['worksheet', 'Practice sheets', 'Printable tracing sheets'], ['guide', 'Guide', 'Tones, sounds and stroke rules'], ['home', 'Settings and backup', 'On the home page']].map(([h, a, b]) => `<a class="item" style="grid-template-columns:minmax(0,1fr);text-decoration:none;color:inherit" href="#/${h}"><span><b>${a}</b><br><span class="muted small">${b}</span></span></a>`).join('')}</div>`
});

/* ---------- button actions ---------- */
HZ.importBackup = e => {
  const f = e.target.files[0]; if (!f) return; const r = new FileReader();
  r.onload = () => { try { HZ.S = Object.assign(blank(), JSON.parse(r.result)); HZ.save(); HZ.toast('Backup restored'); HZ.rerender(); } catch { HZ.toast('That file is not a valid backup'); } };
  r.readAsText(f);
};
HZ.act = (a, el) => {
  const S = HZ.S, d = el.dataset;
  switch (a) {
    case 'set': S.set[d.k] = !S.set[d.k]; HZ.save(); HZ.rerender(); break;
    case 'theme': { const r = document.documentElement, dark = r.dataset.theme ? r.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches; r.dataset.theme = dark ? 'light' : 'dark'; break; }
    case 'export': { const b = new Blob([JSON.stringify(S, null, 1)], { type: 'application/json' }), u = URL.createObjectURL(b), x = document.createElement('a'); x.href = u; x.download = 'hanzi-study-backup.json'; x.click(); setTimeout(() => URL.revokeObjectURL(u), 3000); break; }
    case 'crange': HZ.f.crange = +d.i; HZ.f.cq = ''; HZ.rerender(); break;
    case 'cstat': HZ.f.cstat = d.k; HZ.rerender(); break;
    case 'wrange': HZ.f.wrange = +d.i; HZ.f.wq = ''; HZ.rerender(); break;
    case 'whide': HZ.f.whide = !HZ.f.whide; HZ.rerender(); break;
    case 'saveall': { const [a1, b1] = range(HZ.D.words.length, 100)[HZ.f.wrange]; let n = 0; HZ.D.words.slice(a1, b1).forEach(w => { if (!S.saved[w.t] && HZ.saveWord(w.t, 'list')) n++; }); HZ.toast(`Saved ${n} words`); HZ.rerender(); break; }
    case 'savephrases': { let n = 0; HZ.D.topics.find(t => t.id === d.id).phrases.forEach(p => { if (!S.saved[p.t] && HZ.saveWord(p.t, 'topic')) n++; }); HZ.toast(`Saved ${n} phrases`); HZ.rerender(); break; }
    case 'topicsheet': { const t = HZ.D.topics.find(x => x.id === d.id); HZ.W.src = 'topic'; HZ.W.topic = t.id; HZ.W.made = true; break; }
    case 'savetopic': { let n = 0; HZ.D.topics.find(t => t.id === d.id).words.forEach(w => { if (!S.saved[w.t] && HZ.saveWord(w.t, 'topic')) n++; }); HZ.toast(`Saved ${n} words`); HZ.rerender(); break; }
    case 'playtopic': { const t = HZ.D.topics.find(x => x.id === d.id); HZ.say(t.words.map(w => w.t).join('，'), false); break; }
    case 'savestory': { let n = 0; HZ.D.stories.find(s => s.id === d.id).lines.forEach(l => hanToks(l.k).forEach(t => { if (!S.saved[t[0]] && HZ.saveWord(t[0], 'story')) n++; })); HZ.toast(`Saved ${n} words`); HZ.rerender(); break; }
    case 'playstory': HZ.say(HZ.D.stories.find(s => s.id === d.id).lines.map(l => l.t).join(' ')); break;
    case 'sopt': HZ.storyOpts[d.k] = !HZ.storyOpts[d.k]; HZ.rerender(); break;
    case 'reveal': el.classList.remove('hide'); break;
    case 'finish': S.fin[d.id] = !S.fin[d.id]; HZ.touchDay(); HZ.save(); HZ.rerender(); break;
    case 'learn': S.learned[d.c] ? delete S.learned[d.c] : S.learned[d.c] = 1; HZ.touchDay(); HZ.save(); HZ.rerender(); break;
    case 'say-slow': HZ.say(d.t, true); break;
    case 'ptab': P.tab = d.k; P.q = P.b = null; P.shown = false; HZ.rerender(); break;
    case 'flip': P.shown = true; HZ.drawPractice(); break;
    case 'grade': HZ.grade(P.card, +d.g); P.card = null; P.shown = false; HZ.drawPractice(); break;
    case 'blankpick': P.q.done = true; P.q.pick = d.o; HZ.touchDay(); HZ.drawPractice(); break;
    case 'pnext': P.q = P.b = null; HZ.drawPractice(); break;
    case 'badd': { const x = P.b.bank.find(b => b.i === +d.i); if (x && !P.b.ans.includes(x)) P.b.ans.push(x); HZ.drawPractice(); break; }
    case 'bremove': P.b.ans.splice(+d.n, 1); HZ.drawPractice(); break;
    case 'bcheck': P.b.done = true; P.b.right = P.b.ans.map(a => a.t).join('') === P.b.toks.join(''); HZ.touchDay(); HZ.drawPractice(); break;
    case 'breakdown': HZ.breakdown(); break;
    case 'mksheet': HZ.makeSheet(); break;
    case 'printsheet': window.print(); break;
  }
};
