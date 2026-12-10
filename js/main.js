/* Router and navigation. */
const NAV = [
  ['', '家', 'Home'], ['study', '今', 'Study'], ['chars', '字', 'Characters'], ['words', '詞', 'Words'], ['topics', '題', 'Topics'],
  ['stories', '書', 'Stories'], ['practice', '練', 'Practice'], ['tool', '句', 'Sentences'], ['worksheet', '紙', 'Sheets'], ['guide', '音', 'Guide']
];
const TABS = [['', '家', 'Home'], ['study', '今', 'Study'], ['words', '詞', 'Words'], ['stories', '書', 'Stories'], ['practice', '練', 'Practice'], ['more', '多', 'More']];
const rootOf = parts => ({ char: 'chars', topic: 'topics', story: 'stories' }[parts[0]] || parts[0] || '');
function parse() {
  const parts = location.hash.replace(/^#\/?/, '').split('/').filter(Boolean).map(decodeURIComponent);
  return parts.length ? parts : [''];
}
function navHtml(items, cls) {
  const cur = rootOf(parse());
  return items.map(([h, i, l]) => `<a href="#/${h}" ${cur === h || (h === 'more' && ['chars', 'topics', 'tool', 'worksheet', 'guide'].includes(cur)) ? 'aria-current="page"' : ''}><span class="han-i">${i}</span><span>${l}</span></a>`).join('');
}
function render(keepScroll) {
  const parts = parse(), name = parts[0] || 'home', arg = parts[1];
  const fn = HZ.views[name] || HZ.views.home, y = scrollY;
  $('#side').innerHTML = `<div class="logo"><span class="han">字</span>Hanzi Study</div>` + navHtml(NAV);
  $('#tabs').innerHTML = navHtml(TABS);
  const v = fn(arg);
  $('#view').innerHTML = v.html;
  document.title = (name === 'home' ? '' : name[0].toUpperCase() + name.slice(1) + ' · ') + 'Hanzi Study';
  v.after && v.after();
  if (keepScroll) scrollTo(0, y); else { scrollTo(0, 0); }
}
HZ.rerender = () => render(true);
window.addEventListener('hashchange', () => { HZ.closeSheet(); render(false); });
(async () => {
  try {
    await HZ.load();
    HZ.touchDay();
    render(false);
  } catch (e) {
    $('#view').innerHTML = `<h1>Could not load the data</h1><p class="muted">The app reads its word lists from the <code>data</code> folder, which browsers only allow over a web address. Host the folder (see README.md), or run <code>python3 -m http.server</code> in this folder and open <code>http://localhost:8000</code>.</p><p class="small muted">${esc(e.message)}</p>`;
  }
})();
