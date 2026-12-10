/* Core helpers: data loading, saved progress, speech, stroke drawing, popups. */
const HZ = { D: {}, views: {} };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const NS = 'http://www.w3.org/2000/svg';
const isHan = c => /[一-鿿]/.test(c);

/* ---------- saved progress (this browser only) ---------- */
const KEY = 'hanzi-study-v1';
const blank = () => ({ learned: {}, saved: {}, fin: {}, days: [], set: { simp: true, py: true, slow: false } });
HZ.S = (() => { try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { return blank(); } })();
HZ.save = () => { try { localStorage.setItem(KEY, JSON.stringify(HZ.S)); } catch { } };
HZ.touchDay = () => { const d = new Date().toISOString().slice(0, 10); if (!HZ.S.days.includes(d)) { HZ.S.days.push(d); HZ.save(); } };
HZ.streak = () => {
  const set = new Set(HZ.S.days); let n = 0; const d = new Date();
  if (!set.has(d.toISOString().slice(0, 10))) d.setDate(d.getDate() - 1);
  while (set.has(d.toISOString().slice(0, 10))) { n++; d.setDate(d.getDate() - 1); }
  return n;
};
HZ.toast = msg => { const t = $('#toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(HZ._tt); HZ._tt = setTimeout(() => t.classList.remove('on'), 1800); };

/* ---------- data ---------- */
HZ.load = async () => {
  const names = ['words', 'chars', 'chars_extra', 'topics', 'examples', 'stories', 'dict', 'strokemap'];
  const res = await Promise.all(names.map(n => fetch(`data/${n}.json`).then(r => { if (!r.ok) throw new Error(n); return r.json(); })));
  names.forEach((n, i) => HZ.D[n] = res[i]);
  const D = HZ.D;
  D.cmap = {}; D.chars.forEach(c => D.cmap[c.t] = c); D.chars_extra.forEach(c => { if (!D.cmap[c.t]) D.cmap[c.t] = c; });
  D.pmap = {}; D.twords = []; const seenT = new Set();
  D.topics.forEach(t => { t.phrases.forEach(p => D.pmap[p.t] = p); t.words.forEach(w => { if (!seenT.has(w.t)) { seenT.add(w.t); D.twords.push(w); } }); });
  D.wmap = {}; D.words.forEach(w => { if (!D.wmap[w.t]) D.wmap[w.t] = w; });
  // simplified -> traditional lookup for the sentence tool
  D.s2t = {}; D.maxS = 1;
  for (const [t, v] of Object.entries(D.dict)) { if (v[0] && !D.s2t[v[0]]) { D.s2t[v[0]] = t; D.maxS = Math.max(D.maxS, [...v[0]].length); } }
  D.chars.concat(D.chars_extra).forEach(c => { if (c.s && !D.s2t[c.s]) D.s2t[c.s] = c.t; });
  D.maxT = 1; Object.keys(D.dict).forEach(k => { D.maxT = Math.max(D.maxT, [...k].length); });
};

/* turn any typed text into traditional text + word tokens: [text, pinyin, gloss, simp] */
HZ.toTrad = text => {
  const D = HZ.D, cs = [...text]; let out = '', i = 0, changed = false;
  while (i < cs.length) {
    let n = Math.min(D.maxS, cs.length - i), hit = null;
    for (; n >= 1; n--) { const w = cs.slice(i, i + n).join(''); if (D.s2t[w] && !(D.dict[w] && n === 1 && !D.dict[w][0])) { hit = D.s2t[w]; break; } if (D.dict[w]) { hit = w; break; } }
    if (hit) { if (hit !== cs.slice(i, i + n).join('')) changed = true; out += hit; i += n; } else { out += cs[i]; i++; }
  }
  return { text: out, changed };
};
HZ.tokenize = text => {
  const D = HZ.D, cs = [...text], out = []; let i = 0;
  while (i < cs.length) {
    if (!isHan(cs[i])) { let j = i; while (j < cs.length && !isHan(cs[j])) j++; out.push([cs.slice(i, j).join('')]); i = j; continue; }
    let n = Math.min(6, cs.length - i); while (n > 1 && !D.dict[cs.slice(i, i + n).join('')]) n--;
    const w = cs.slice(i, i + n).join(''), v = D.dict[w] || (D.cmap[w] && [D.cmap[w].s, D.cmap[w].p[0], D.cmap[w].m]) || ['', '', ''];
    out.push([w, v[1], v[2], v[0]]); i += n;
  }
  return out;
};
HZ.info = w => { const d = HZ.D.wmap[w], c = HZ.D.cmap[w], v = HZ.D.dict[w], ph = HZ.D.pmap[w]; return ph && !d && !v ? { t: w, s: '', p: ph.p, g: ph.en, m: ph.en, phrase: true } : d ? { t: w, s: d.s, p: d.p, g: d.g, m: d.m, r: d.r } : c ? { t: w, s: c.s, p: c.p[0], g: c.m, m: c.m } : v ? { t: w, s: v[0], p: v[1], g: v[2], m: v[2] } : { t: w, s: '', p: '', g: '', m: '' }; };

/* ---------- speech ---------- */
HZ.voice = () => { const v = speechSynthesis.getVoices(), f = r => v.find(x => r.test(x.lang.replace('_', '-'))); return f(/^(zh|cmn)-(Hant-)?TW/i) || f(/^(zh|cmn)(-Han[st])?(-CN)?$/i) || f(/^zh/i); };
HZ.say = (text, slow) => {
  if (!('speechSynthesis' in window)) { HZ.toast('This browser cannot play speech.'); return; }
  const u = new SpeechSynthesisUtterance(text), v = HZ.voice();
  u.lang = v ? v.lang : 'zh-TW'; if (v) u.voice = v;
  u.rate = (slow ?? HZ.S.set.slow) ? .55 : .9;
  u.onerror = e => { if (!/interrupted|canceled/.test(e.error)) HZ.toast('No sound? Add a Chinese (Taiwan) voice in your device speech settings.'); };
  if (!v && speechSynthesis.getVoices().length) HZ.toast('No Chinese voice found. Add one in your device speech settings.');
  speechSynthesis.cancel(); speechSynthesis.speak(u);
};
if ('speechSynthesis' in window) speechSynthesis.getVoices();

/* ---------- stroke order ---------- */
HZ.shards = {};
HZ.strokes = async ch => {
  const sh = HZ.D.strokemap[ch]; if (sh === undefined) return null;
  if (!HZ.shards[sh]) HZ.shards[sh] = fetch(`data/strokes/s${sh}.json`).then(r => r.json());
  const d = (await HZ.shards[sh])[ch]; return d || null;
};
const FLIP = 'translate(0 900) scale(1 -1)';
const guide = '<path class="gl" d="M512 0V1024M0 512H1024M0 0L1024 1024M1024 0L0 1024" opacity=".5"/>';
/* a static box showing strokes 1..upto, the current one highlighted */
HZ.strokeStrip = (d, opts = {}) => d.s.map((_, i) => {
  const paths = d.s.map((p, j) => `<path d="${p}" fill="${j < i ? 'var(--ink)' : j === i ? 'var(--stroke)' : 'var(--ghost)'}"/>`).join('');
  const [x, y] = d.m[i][0];
  return `<figure><svg viewBox="0 0 1024 1024" aria-hidden="true"><g class="gl0">${guide.replace('class="gl"', 'stroke="var(--line)" stroke-width="8" fill="none"')}</g><g transform="${FLIP}">${paths}<circle cx="${x}" cy="${y}" r="46" fill="var(--stroke)" stroke="var(--surface)" stroke-width="14"/></g></svg>${i + 1}</figure>`;
}).join('');
HZ.strokeBox = (d, cls = 'sbox') => `<svg class="${cls}" viewBox="0 0 1024 1024" role="button" tabindex="0" aria-label="Play stroke order animation" data-act="anim"><path class="gl" d="M512 0V1024M0 512H1024" /><g transform="${FLIP}">${d.s.map(p => `<path d="${p}" fill="var(--ink)"/>`).join('')}</g></svg>`;
let clipN = 0;
HZ.animate = async (svg, d) => {
  const g = $('g', svg), me = svg._run = (svg._run || 0) + 1;
  g.innerHTML = d.s.map(p => `<path d="${p}" fill="var(--ghost)"/>`).join('');
  const layer = document.createElementNS(NS, 'g'); g.appendChild(layer);
  for (let i = 0; i < d.s.length; i++) {
    if (svg._run !== me) return;
    const id = 'c' + (clipN++), cp = document.createElementNS(NS, 'clipPath'); cp.id = id;
    cp.innerHTML = `<path d="${d.s[i]}"/>`; layer.appendChild(cp);
    const l = document.createElementNS(NS, 'path');
    l.setAttribute('d', 'M' + d.m[i].map(p => p.join(' ')).join(' L')); l.setAttribute('fill', 'none'); l.setAttribute('stroke', 'var(--ink)');
    l.setAttribute('stroke-width', 160); l.setAttribute('stroke-linecap', 'round'); l.setAttribute('stroke-linejoin', 'round'); l.setAttribute('clip-path', `url(#${id})`);
    layer.appendChild(l); const len = l.getTotalLength(); l.style.strokeDasharray = `${len} ${len + 200}`;
    const dur = matchMedia('(prefers-reduced-motion: reduce)').matches ? 1 : 250 + len * .7;
    await l.animate([{ strokeDashoffset: len + 90 }, { strokeDashoffset: 0 }], { duration: dur, fill: 'both' }).finished;
    await new Promise(r => setTimeout(r, 180));
  }
};
/* small filled glyph from stroke data, used on worksheets */
HZ.glyph = (d, opacity = 1, color = '#14202a') => `<svg viewBox="0 0 1024 1024" aria-hidden="true"><g transform="${FLIP}" fill="${color}" opacity="${opacity}">${d.s.map(p => `<path d="${p}"/>`).join('')}</g></svg>`;

/* ---------- saved words & spaced review ---------- */
HZ.saveWord = (w, src) => {
  const i = HZ.info(w); if (!i.p && !i.g) return false;
  if (!HZ.S.saved[w]) HZ.S.saved[w] = { t: w, s: i.s, p: i.p, g: i.g, due: Date.now(), iv: 0, ease: 2.5, n: 0, src: src || '' };
  HZ.save(); return true;
};
HZ.unsave = w => { delete HZ.S.saved[w]; HZ.save(); };
HZ.due = () => Object.values(HZ.S.saved).filter(c => c.due <= Date.now());
HZ.grade = (w, g) => { // 0 again, 1 good, 2 easy
  const c = HZ.S.saved[w]; if (!c) return;
  c.n++;
  if (g === 0) { c.iv = 0; c.ease = Math.max(1.3, c.ease - .2); c.due = Date.now() + 10 * 60e3; }
  else { c.iv = c.iv ? c.iv * c.ease * (g === 2 ? 1.4 : 1) : (g === 2 ? 3 : 1); c.due = Date.now() + c.iv * 864e5; if (g === 2) c.ease += .1; }
  const td = new Date().toISOString().slice(0, 10); if (!HZ.S.rev || HZ.S.rev.d !== td) HZ.S.rev = { d: td, n: 0 }; HZ.S.rev.n++;
  HZ.touchDay(); HZ.save();
};

/* ---------- popup for a tapped word ---------- */
HZ.openWord = w => {
  const i = HZ.info(w), saved = !!HZ.S.saved[w], ex = HZ.D.examples[w] || [];
  const chars = [...w].filter(isHan).map(c => HZ.D.cmap[c] ? `<a class="btn sm" href="#/char/${encodeURIComponent(c)}">${c} stroke order</a>` : '').join(' ');
  $('#sheet').innerHTML = `<div class="panel"><div class="row" style="justify-content:space-between;align-items:flex-start">
    <div><div class="big-han" style="${[...w].length > 5 ? 'font-size:1.8rem;line-height:1.3' : ''}">${esc(w)}</div>${i.s && HZ.S.set.simp ? `<span class="badge s">Simplified: ${esc(i.s)}</span>` : ''}</div>
    <button class="btn icon" data-act="close" aria-label="Close">✕</button></div>
    <p><span class="py" style="font-size:1.3rem">${esc(i.p)}</span> ${i.r ? `<span class="badge">#${i.r}</span>` : ''}</p>
    <p>${esc(i.m || i.g || 'No meaning found')}</p>
    ${ex.slice(0, 2).map(e => `<div class="ex"><div class="z">${esc(e.t)}</div><div class="muted small">${esc(e.k.map(k => k[1] || '').filter(Boolean).join(' '))}</div><div class="muted small">${esc(e.en)}</div></div>`).join('')}
    <div class="row" style="margin-top:12px"><button class="btn primary" data-act="say" data-t="${esc(w)}">▶ Hear</button>
    <button class="btn" data-act="toggle-save" data-w="${esc(w)}">${saved ? '✓ Saved for review' : '+ Save for review'}</button>${chars}</div></div>`;
  $('#sheet').hidden = false;
};
HZ.closeSheet = () => { $('#sheet').hidden = true; };

/* a sentence made of tappable word tokens */
HZ.tokens = (k, opts = {}) => k.map(t => t.length === 1 ? esc(t[0]) : `<span class="tok${HZ.S.saved[t[0]] ? ' saved' : ''}" role="button" tabindex="0" data-act="word" data-w="${esc(t[0])}">${opts.ruby === false ? esc(t[0]) : `<ruby>${esc(t[0])}<rt>${esc(t[1] || '')}</rt></ruby>`}</span>`).join('');

/* one row in a word list */
HZ.wordRow = (w, opts = {}) => {
  const saved = !!HZ.S.saved[w.t];
  return `<div class="item clickable" data-act="word" data-w="${esc(w.t)}" tabindex="0" role="button">
    <div class="rk">${w.r || ''}</div>
    <div><span class="w">${esc(w.t)}</span>${w.s && HZ.S.set.simp ? `<small>simp. ${esc(w.s)}</small>` : ''} <span class="py">${esc(w.p)}</span></div>
    <div class="acts"><button class="btn icon sm" data-act="say" data-t="${esc(w.t)}" aria-label="Hear ${esc(w.t)}">▶</button><button class="btn icon sm" data-act="toggle-save" data-w="${esc(w.t)}" aria-pressed="${saved}" aria-label="Save ${esc(w.t)} for review">${saved ? '✓' : '+'}</button></div>
    <div class="m ${opts.hide ? 'mhide' : ''}">${esc(w.g || w.m)}</div></div>`;
};

/* one click handler for the whole page */
document.addEventListener('click', e => {
  const el = e.target.closest('[data-act]'); if (!el) { if (e.target === $('#sheet')) HZ.closeSheet(); return; }
  const a = el.dataset.act;
  if (el.tagName !== 'A') e.stopPropagation?.();
  if (a === 'close') HZ.closeSheet();
  else if (a === 'say') { e.stopPropagation(); HZ.say(el.dataset.t); }
  else if (a === 'word') HZ.openWord(el.dataset.w);
  else if (a === 'toggle-save') {
    e.stopPropagation(); const w = el.dataset.w;
    if (HZ.S.saved[w]) { HZ.unsave(w); HZ.toast('Removed from review'); } else if (HZ.saveWord(w)) HZ.toast('Saved for review'); else HZ.toast('No dictionary entry for that word');
    if (!$('#sheet').hidden) HZ.openWord(w); else HZ.rerender?.();
  }
  else if (a === 'anim') { const d = el._d; if (d) HZ.animate(el, d); }
  else HZ.act?.(a, el, e);
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') HZ.closeSheet();
  if ((e.key === 'Enter' || e.key === ' ') && e.target.matches?.('[role=button][data-act]')) { e.preventDefault(); e.target.click(); }
});
