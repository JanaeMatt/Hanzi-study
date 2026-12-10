/* Daily study routine: five short steps, saved per day in this browser. */
const RADM = { '人': 'person', '口': 'mouth', '女': 'woman', '子': 'child', '心': 'heart', '手': 'hand', '日': 'sun / day', '月': 'moon / flesh', '水': 'water', '火': 'fire', '木': 'tree / wood', '土': 'earth', '金': 'metal', '言': 'speech', '足': 'foot', '目': 'eye', '耳': 'ear', '門': 'door', '食': 'food', '馬': 'horse', '魚': 'fish', '鳥': 'bird', '糸': 'silk / thread', '車': 'vehicle', '雨': 'rain', '刀': 'knife', '力': 'strength', '山': 'mountain', '田': 'field', '禾': 'grain', '竹': 'bamboo', '衣': 'clothing', '示': 'spirit / altar', '宀': 'roof', '辵': 'walk', '彳': 'step', '广': 'building', '广': 'building', '大': 'big', '小': 'small', '一': 'one', '貝': 'shell / money', '艸': 'grass / plants', '厂': 'cliff', '攴': 'tap', '广': 'building', '疒': 'sickness', '穴': 'cave', '石': 'stone', '田': 'field', '黑': 'black', '頁': 'head / page', '行': 'go', '羊': 'sheep', '牛': 'cow', '犬': 'dog', '肉': 'meat', '玉': 'jade', '米': 'rice', '广': 'building', '又': 'again / hand', '寸': 'inch / hand', '工': 'work', '冂': 'border', '八': 'eight / split', '十': 'ten', '厶': 'private', '己': 'self', '干': 'dry', '弓': 'bow', '方': 'direction', '欠': 'lack / yawn', '止': 'stop', '歹': 'death', '毛': 'fur', '气': 'air', '爻': 'cross', '片': 'slice', '牙': 'tooth', '父': 'father', '用': 'use', '立': 'stand', '白': 'white', '皮': 'skin', '皿': 'dish', '矢': 'arrow', '示': 'spirit', '聿': 'brush', '舟': 'boat', '色': 'colour', '虫': 'insect', '見': 'see', '角': 'horn', '豆': 'bean', '走': 'run', '身': 'body', '里': 'village', '長': 'long', '隹': 'bird', '非': 'wrong', '面': 'face', '音': 'sound', '風': 'wind', '飛': 'fly', '首': 'head', '骨': 'bone', '高': 'tall', '鬼': 'ghost', '麥': 'wheat', '鼻': 'nose', '齒': 'tooth', '龍': 'dragon', '亠': 'lid', '冫': 'ice', '凵': 'open box', '勹': 'wrap', '卩': 'seal', '囗': 'enclosure', '夂': 'go slowly', '夕': 'evening', '尢': 'lame', '尸': 'corpse / body', '巾': 'cloth', '幺': 'tiny', '廴': 'long stride', '戈': 'spear', '戶': 'door', '斤': 'axe', '无': 'not', '曰': 'say', '殳': 'weapon', '比': 'compare', '氏': 'clan', '瓦': 'tile', '甘': 'sweet', '生': 'life', '疋': 'cloth', '癶': 'footsteps', '网': 'net', '老': 'old', '而': 'and', '耒': 'plough', '臣': 'minister', '至': 'arrive', '舌': 'tongue', '艮': 'stopping', '虍': 'tiger', '血': 'blood', '西': 'west', '谷': 'valley', '豕': 'pig', '赤': 'red', '辛': 'bitter', '酉': 'wine', '釆': 'distinguish', '隶': 'slave', '青': 'blue / green', '革': 'leather', '韋': 'leather', '韭': 'leek', '香': 'fragrant', '鹿': 'deer', '麻': 'hemp', '黃': 'yellow', '鼓': 'drum', '鼠': 'rat' };
const radName = r => RADM[r] ? `${r} (${RADM[r]})` : r;
const today = () => new Date().toISOString().slice(0, 10);
const STEPS = [['learn', '1', 'Learn new characters'], ['review', '2', 'Review with spaced repetition'], ['read', '3', 'Read or watch something'], ['write', '4', 'Write a few characters'], ['use', '5', 'Use the words in a sentence']];

HZ.study = () => {
  const S = HZ.S, t = today();
  if (!S.study || S.study.date !== t) S.study = { date: t, n: (S.study && S.study.n) || 5, skip: 0, picks: null, done: {}, mine: [] };
  if (!S.journal) S.journal = [];
  const st = S.study;
  if (!st.picks) { st.picks = HZ.pickChars(st.n, st.skip); HZ.save(); }
  return st;
};
/* choose n unlearned characters, preferring ones that share a radical */
HZ.pickChars = (n, skip) => {
  const pool = HZ.D.chars.filter(c => !HZ.S.learned[c.t]).slice(skip * n, skip * n + 60);
  const by = {}; pool.forEach((c, i) => { (by[c.rad || '?'] = by[c.rad || '?'] || []).push(c); });
  const groups = Object.entries(by).filter(([r, l]) => r !== '?' && l.length >= 2).sort((a, b) => b[1].length - a[1].length || pool.indexOf(a[1][0]) - pool.indexOf(b[1][0]));
  const out = [];
  for (const [, l] of groups) { for (const c of l) { if (out.length < n && !out.includes(c)) out.push(c); } if (out.length >= n) break; }
  for (const c of pool) { if (out.length >= n) break; if (!out.includes(c)) out.push(c); }
  return out.map(c => c.t);
};
HZ.studyWords = ch => HZ.D.words.concat(HZ.D.twords).filter(w => w.t.includes(ch) && w.t !== ch && [...w.t].length <= 3).slice(0, 2);

V.study = () => {
  const D = HZ.D, S = HZ.S, st = HZ.study(), picks = st.picks.map(c => D.cmap[c]).filter(Boolean);
  const due = HZ.due().length, rev = S.rev && S.rev.d === today() ? S.rev.n : 0, total = Object.keys(S.saved).length;
  const done = k => !!st.done[k], nDone = STEPS.filter(s => done(s[0])).length;
  const radSet = [...new Set(picks.map(c => c.rad).filter(Boolean))];
  const chk = k => `<button class="chip" data-act="sdone" data-k="${k}" aria-pressed="${done(k)}">${done(k) ? '✓ Done' : 'Mark done'}</button>`;
  const head = (k, n, title, sub) => `<div class="row" style="justify-content:space-between;align-items:flex-start"><div><h2 style="margin-top:0"><span class="badge">${n}</span> ${title}</h2><p class="muted small" style="margin:0">${sub}</p></div>${chk(k)}</div>`;
  const words = picks.flatMap(c => HZ.studyWords(c.t));
  const stories = D.stories.map(s => ({ s, hits: picks.filter(c => s.lines.some(l => l.t.includes(c.t))).length })).sort((a, b) => b.hits - a.hits);
  const chars = picks.map(c => c.t).join('');
  const jr = S.journal.slice(-4).reverse();
  return {
    html: `<h1>Today's study</h1><p class="muted">A 20–30 minute routine. Do the steps in any order; your progress resets each day.</p>
    <div class="card" style="margin-bottom:8px"><div class="row" style="justify-content:space-between"><b>${nDone} of 5 steps done</b><span class="muted small">${HZ.streak()} day streak</span></div><div class="bar" style="margin-top:8px"><i style="width:${nDone * 20}%"></i></div></div>

    <div class="card" id="s-learn">${head('learn', 1, 'Learn new characters', 'About 5 minutes. Characters that share a part are grouped together, which makes them easier to remember.')}
      <div class="row" style="margin:10px 0"><span class="small muted">How many today?</span>${[5, 6, 7, 8, 9, 10].map(n => `<button class="chip" data-act="sn" data-n="${n}" aria-pressed="${st.n === n}">${n}</button>`).join('')}<button class="chip" data-act="sshuffle">Different set</button></div>
      ${radSet.length ? `<p class="small">Radicals in this set: ${radSet.map(r => `<span class="badge han">${esc(radName(r))}</span>`).join(' ')}</p>` : ''}
      <div class="list">${picks.map(c => { const ws = HZ.studyWords(c.t); return `<div class="item" style="grid-template-columns:auto minmax(0,1fr) auto"><a class="han" style="font-size:2.2rem;text-decoration:none;color:inherit" href="#/char/${encodeURIComponent(c.t)}">${c.t}</a>
        <div><span class="py">${esc(c.p.join(', '))}</span> ${c.s && S.set.simp ? `<span class="badge s">simp. ${esc(c.s)}</span>` : ''} ${S.learned[c.t] ? '<span class="badge">✓ learned</span>' : ''}<br><span class="small">${esc(c.m)}</span>
        ${ws.length ? `<br><span class="muted small">${ws.map(w => `<span class="tok" role="button" tabindex="0" data-act="word" data-w="${esc(w.t)}">${esc(w.t)}</span> ${esc(w.p)} · ${esc((w.g || '').split(';')[0])}`).join('<br>')}</span>` : ''}</div>
        <button class="btn icon sm" data-act="say" data-t="${esc(c.t)}" aria-label="Hear ${esc(c.t)}">▶</button></div>`; }).join('')}</div>
      <div class="row" style="margin-top:10px"><button class="btn primary" data-act="slearn">Mark these as learned</button><button class="btn" data-act="saddwords">Add characters and example words to review (${picks.length + words.length})</button></div></div>

    <div class="card" id="s-review" style="margin-top:12px">${head('review', 2, 'Review with spaced repetition', '10–20 minutes. Cards come back when you are about to forget them.')}
      <p style="margin:10px 0">${total ? `<b>${due}</b> due now · ${total} saved · reviewed today: <b>${rev}</b>` : 'You have not saved anything for review yet. Step 1 can add today’s characters and words.'}</p>
      <a class="btn ${due ? 'primary' : ''}" href="#/practice">${due ? 'Start review' : 'Open practice'}</a></div>

    <div class="card" id="s-read" style="margin-top:12px">${head('read', 3, 'Read or watch something', '5–10 minutes. Spot the characters you just learned.')}
      <p class="small" style="margin:10px 0">Read one of the stories below (they are ordered by how many of today’s characters they contain), or watch a short clip with Chinese subtitles and look for ${esc(chars)}.</p>
      <div class="row">${stories.map(x => `<a class="btn sm" href="#/story/${x.s.id}">${esc(x.s.title)}${x.hits ? ` · ${x.hits} of today's` : ''}${S.fin[x.s.id] ? ' ✓' : ''}</a>`).join('')}</div></div>

    <div class="card" id="s-write" style="margin-top:12px">${head('write', 4, 'Write a few characters', '5 minutes. Write each one once or twice to feel the structure.')}
      <p class="small" style="margin:10px 0">Make a printable tracing sheet of today’s characters, or watch the stroke order and copy it onto paper.</p>
      <div class="row"><a class="btn primary" href="#/worksheet" data-act="sheettoday">Make a sheet of today's characters</a>${picks.slice(0, 3).map(c => `<a class="btn sm han" href="#/char/${encodeURIComponent(c.t)}">${c.t} strokes</a>`).join('')}</div></div>

    <div class="card" id="s-use" style="margin-top:12px">${head('use', 5, 'Use the words in a sentence', '2 minutes. Even a simple sentence counts.')}
      <p class="small" style="margin:10px 0">Write one sentence using today’s characters or words (${esc(chars)}). You can type simplified or traditional; it will be converted.</p>
      <textarea id="sj" placeholder="我今天學了……" style="min-height:60px"></textarea>
      <div class="row" style="margin-top:8px"><button class="btn primary" data-act="ssent">Check and save</button><a class="btn" href="#/tool">Open sentence tool</a></div><div id="sjout"></div>
      ${jr.length ? `<h3 class="small muted">Your recent sentences</h3>${jr.map(j => `<div class="ex"><div class="z">${esc(j.t)}</div><span class="muted small">${esc(j.d)}</span></div>`).join('')}` : ''}</div>`,
    after() { }
  };
};
HZ.studyAct = (a, el) => {
  const S = HZ.S, d = el.dataset, st = HZ.study();
  switch (a) {
    case 'sdone': st.done[d.k] = !st.done[d.k]; HZ.save(); HZ.rerender(); return true;
    case 'sn': st.n = +d.n; st.skip = 0; st.picks = HZ.pickChars(st.n, 0); HZ.save(); HZ.rerender(); return true;
    case 'sshuffle': st.skip++; st.picks = HZ.pickChars(st.n, st.skip); if (!st.picks.length) { st.skip = 0; st.picks = HZ.pickChars(st.n, 0); } HZ.save(); HZ.rerender(); return true;
    case 'slearn': st.picks.forEach(c => S.learned[c] = 1); st.done.learn = true; HZ.touchDay(); HZ.save(); HZ.toast('Marked as learned'); HZ.rerender(); return true;
    case 'saddwords': { let n = 0; st.picks.forEach(c => { if (!S.saved[c] && HZ.saveWord(c, 'study')) n++; HZ.studyWords(c).forEach(w => { if (!S.saved[w.t] && HZ.saveWord(w.t, 'study')) n++; }); }); st.done.learn = true; HZ.save(); HZ.toast(`Added ${n} to review`); HZ.rerender(); return true; }
    case 'sheettoday': HZ.W.src = 'text'; HZ.W.text = st.picks.join(''); HZ.W.mode = 'chars'; HZ.W.made = true; st.done.write = true; HZ.save(); return true;
    case 'ssent': {
      const v = $('#sj').value.trim(); if (!v) { HZ.toast('Type a sentence first'); return true; }
      const tr = HZ.toTrad(v).text, toks = HZ.tokenize(tr), used = [...new Set(st.picks.filter(c => tr.includes(c)))];
      S.journal.push({ t: tr, d: today() }); S.journal = S.journal.slice(-60); st.done.use = true; HZ.touchDay(); HZ.save();
      $('#sjout').innerHTML = `<div class="note" style="margin-top:10px"><div class="z han" style="font-size:1.3rem">${HZ.tokens(toks)}</div><p class="small" style="margin:6px 0 0">${used.length ? `Nice, you used ${used.join(' ')} from today's set.` : 'Saved. This one has none of today’s characters, so try again with one of them if you can.'}</p><button class="btn sm" data-act="say" data-t="${esc(tr)}">▶ Hear it</button></div>`;
      return true;
    }
  }
  return false;
};
const prevAct = HZ.act;
HZ.act = (a, el, e) => { if (!HZ.studyAct(a, el)) prevAct(a, el, e); };
