{
const $ = id => document.getElementById(id), LS = { get: k => { try { return JSON.parse(localStorage.getItem('hw:' + k)); } catch { return null; } }, set: (k, v) => { try { localStorage.setItem('hw:' + k, JSON.stringify(v)); return true; } catch { return false; } } };
const ALL = [...'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,!?\'"-:;()&@$%+=/*#'];
const PROMPT = {
  sheet: 'a b c d e f g h i j k l m\nn o p q r s t u v w x y z\nA B C D E F G H I J K L M\nN O P Q R S T U V W X Y Z\n0 1 2 3 4 5 6 7 8 9\n. , ! ? \' " - : ; ( ) & @',
  lines: 'the quick brown fox jumps\nover the lazy dog while\nsix big wizards quietly\nmix hazy plum jam',
  own: ''
};
const INKS = { Blue: '#1b3fa0', Black: '#1c1c22', Red: '#c0212b', Green: '#1d6b45', Purple: '#5a2d91', Pencil: '#6b6b70' };
const SIZES = { letter: [816, 1056, 84], a4: [794, 1123, 84], note: [480, 640, 40] };
const START = 'Dear you,\n\nThis page is typed, not written. Click anywhere on it and start typing. Once you add a photo of your own handwriting, every word here turns into yours.\n\nTry a letter, a birthday card or a shopping list:\n- oat milk\n- 6 eggs\n- something nice for Sunday';
const phone = innerWidth < 600;
let hand = LS.get('hand') || {};
let doc = { text: START, page: phone ? 'note' : 'letter', paper: 'lined', ink: 'Blue', size: 46, gap: 60, line: 95, wob: 35, ...(LS.get('doc') || {}) };
const esc = s => s.replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
let tt; const toast = m => { $('toast').textContent = m; $('toast').hidden = false; clearTimeout(tt); tt = setTimeout(() => $('toast').hidden = true, 3500); };

// ---------- letters ----------
const same = { '’': "'", '‘': "'", '“': '"', '”': '"', '–': '-', '—': '-', '…': '.' };
const flip = c => c === c.toLowerCase() ? c.toUpperCase() : c.toLowerCase();
let nib = 55; // how thick the drawn symbols are, set by refresh() to match the letters
function find(c) { // the student's own character, then one made from their letters (marks.js), then the nearest letter
  c = c.normalize('NFC'); if (hand[c]?.length) return { list: hand[c], own: true, exact: true };
  return Marks.make(c, plain, nib) || plain(c);
}
function plain(c) { // own letter first, then its other case, then the sample
  c = same[c] || c; const base = [...c.normalize('NFD')][0];
  for (const k of [c, base, flip(base)]) if (hand[k]?.length) return { list: hand[k], own: true, exact: k === c };
  for (const k of [c, base]) if (SAMPLE[k]) return { list: SAMPLE[k], own: false };
  return null;
}
const paths = new WeakMap(), pathOf = g => { let p = paths.get(g); if (!p) paths.set(g, p = Vision.path(g)); return p; };
// Tails that swing left under the line (g, j, y) should not push the letter away from its neighbour
const tails = new WeakMap(), tail = g => { let v = tails.get(g); if (v === undefined) { v = 1e9; for (const c of g.c) for (let i = 0; i < c.length; i += 2) if (c[i + 1] <= -40) v = Math.min(v, c[i]); v = v > 1e8 ? 0 : Math.min(v, 260, g.w * .6); tails.set(g, v); } return v; };
const cut = window.Intl?.Segmenter && new Intl.Segmenter(undefined, { granularity: 'grapheme' }); // an accent or a joined emoji stays one character
const split = s => /^[\x20-\x7e]*$/.test(s) || !cut ? [...s] : [...cut.segment(s)].map(p => p.segment), UNSEEN = /^[\p{Cf}\p{Cc}\p{M}]+$/u;
const hash = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ h >>> 13) >>> 0; };
const svg = (g, cls = '') => `<svg viewBox="${-Math.max(0, 620 - g.w) / 2 - 90} -880 ${Math.max(620, g.w) + 180} 1420" class="${cls}" aria-hidden="true"><path fill="currentColor" d="${Vision.outline(g)}"/></svg>`;
function lineSvg(rows, em = 1100) { // rows of text as one drawing
  let W = 0; const out = rows.map((t, r) => { let x = 0, s = ''; for (const c of t) { if (c === ' ') { x += 260; continue; } const f = find(c); if (!f) continue; const g = f.list[0]; s += `<path transform="translate(${x - tail(g)} ${r * em + 800})" d="${Vision.outline(g)}"/>`; x += g.w - tail(g) + 60; } W = Math.max(W, x); return s; }).join('');
  return `<svg viewBox="-20 0 ${W + 40} ${rows.length * em + 130}" fill="currentColor" aria-hidden="true">${out}</svg>`;
}

// ---------- layout ----------
let L = { items: [], lines: [], pages: 1 };
// A table row or a numbered point: a tab after some text, or after nothing when only figures follow (a row of totals).
const isRow = p => p.includes('\t') && (p.trimStart().includes('\t') || /^\t[^\p{L}]*$/u.test(p));
// Where each column starts, for rows that follow one another: just past the widest cell before it. A row's last cell isn't
// counted, since it can run on underneath itself where there's room to. Null when the columns don't fit across the page.
function columns(rows, sp, max) {
  const grid = rows.map(toks => {
    const w = [0]; let last = 0, long = 0;
    for (const t of toks) if (t.ps) { w[w.length - 1] += t.w; long = Math.max(last === w.length - 1 ? long : 0, t.w); last = w.length - 1; } else for (const c of t.tok) c === '\t' ? w.push(0) : w[w.length - 1] += sp;
    return { w, last, long };
  });
  for (const tab of [4, 2]) {
    const at = [0];
    for (let k = 0, n = Math.max(...grid.map(r => r.last)); k < n; k++) at.push(at[k] + Math.max(...grid.map(r => r.last > k ? r.w[k] : 0)) + tab * sp);
    if (grid.every(r => at[r.last] + r.w[r.last] <= max || max - at[r.last] > Math.max(max * .22, r.long))) return at;
  }
  return null;
}
function layout() {
  const [W, H, M] = SIZES[doc.page], s = doc.size / 1000, pitch = Math.max(14, doc.size * doc.line / 100), gap = doc.gap, max = W - M * (doc.paper === 'legal' ? 2.3 : 2), left = doc.paper === 'legal' ? M * 1.3 : M;
  const per = Math.max(1, Math.floor((H - M * 1.7) / pitch)), items = [], lines = [], seen = {}, miss = new Set(), none = new Set(); let used = false, last = {};
  // First each word's letters and width, then where they go: a table needs its widest cells before its first row is placed.
  const sp = (270 + gap * .5) * s, paras = doc.text.split('\n'), words = paras.map(para => (para.match(/\s+|\S+/g) || []).map(tok => {
      if (/\s/.test(tok[0])) return { tok };
      const nth = seen[tok] = (seen[tok] || 0) + 1, chars = split(tok), ps = [];
      for (let k = 0; k < chars.length;) {
        let n = 1, f = null;
        for (let m = Math.min(4, chars.length - k); m > 1; m--) { const j = chars.slice(k, k + m).join(''); if (hand[j]?.length) { n = m; f = { list: hand[j], own: true, exact: true }; break; } }
        const c = chars.slice(k, k + n).join(''); if (!f && UNSEEN.test(c)) { ps.push({ g: null, h: 0, n: c.length, w: 0 }); k += n; continue; }
        f ||= find(c); if (!f) none.add(c); else if (n === 1 && !(f.own && f.exact)) miss.add(f.need || same[c] || c);
        if (f?.own) used = true;
        const h = hash(tok + nth + '/' + k); let g = null;
        if (f) { let v = h % f.list.length; if (f.list.length > 1 && last[c] === v) v = (v + 1) % f.list.length; last[c] = v; g = f.list[v]; }
        ps.push({ g, h, n: c.length, w: ((g ? g.w - tail(g) : 200) + gap) * s }); k += n;
      }
      return { tok, ps, w: ps.reduce((a, p) => a + p.w, 0) };
  }));
  const cols = [];
  for (let a = 0, b; a < paras.length; a = b) {
    for (b = a; b < paras.length && isRow(paras[b]); b++);
    if (b - a > 1) { const at = columns(words.slice(a, b), sp, max); while (a < b) cols[a++] = at; } else b = a + 1;
  }
  // `from` is where a run-on line starts: the margin, or the column its cell is in
  let ln, x, i = 0, from = 0;
  const open = i => { const n = lines.length; ln = { page: Math.floor(n / per), y: M + pitch * (n % per + 1), at: [[i, left + from]] }; lines.push(ln); x = from; };
  open(0);
  words.forEach((toks, k) => {
    let col = 0; from = 0; if (i) open(i);
    for (const { tok, ps, w } of toks) {
      if (!ps) { for (const c of tok) { i += c.length; if (c === '\t' && cols[k]?.[++col] >= x) x = from = cols[k][col]; else x += (c === '\t' ? 4 : 1) * sp; ln.at.push([i, left + Math.min(x, max)]); } continue; }
      if (x > from && x + w - gap * s > max) open(i);
      for (const p of ps) {
        if (x > from && x + p.w - gap * s > max) open(i);
        if (p.g) { const q = doc.wob / 100, r = k => ((p.h >>> k) % 256) / 128 - 1; items.push({ g: p.g, page: ln.page, x: left + x - tail(p.g) * s, y: ln.y + r(0) * q * doc.size * .05, s: s * (1 + r(8) * q * .07), a: r(16) * q * .07 }); }
        i += p.n; x += p.w; ln.at.push([i, left + x]);
      }
    }
    i++;
  });
  const by = Array.from({ length: ln.page + 1 }, () => []); for (const t of items) by[t.page].push(t);
  L = { items, by, lines, pages: ln.page + 1, W, H, M, pitch, per, miss: [...miss].filter(c => c.trim()), none: [...none], used };
}
function sheet(x, pg, bg = true) { // draws one page in page units
  const { W, H, M, pitch, per } = L, P = doc.paper;
  if (bg) {
    x.fillStyle = P === 'legal' ? '#fdf3a7' : '#fffefa'; x.fillRect(0, 0, W, H);
    x.strokeStyle = P === 'legal' ? '#8fb3c9' : '#b9cfe8'; x.fillStyle = '#b3b8c4'; x.lineWidth = 1; x.beginPath();
    if (P === 'lined' || P === 'legal') for (let n = 1; n <= per; n++) { const y = M + pitch * n + doc.size * .04; x.moveTo(0, y); x.lineTo(W, y); }
    const g = pitch / 2, oy = (M + doc.size * .04) % g;
    if (P === 'grid') { for (let y = oy; y < H; y += g) { x.moveTo(0, y); x.lineTo(W, y); } for (let X = g; X < W; X += g) { x.moveTo(X, 0); x.lineTo(X, H); } }
    if (P === 'dots') for (let y = oy; y < H; y += g) for (let X = g; X < W; X += g) x.fillRect(X - 1, y - 1, 2, 2);
    x.stroke();
    if (P === 'legal') { x.strokeStyle = '#d9696b'; x.beginPath(); x.moveTo(M, 0); x.lineTo(M, H); x.moveTo(M + 4, 0); x.lineTo(M + 4, H); x.stroke(); }
  }
  x.fillStyle = INKS[doc.ink] || INKS.Blue;
  for (const t of L.by[pg]) { x.save(); x.translate(t.x, t.y); x.rotate(t.a); x.scale(t.s, t.s); x.fill(pathOf(t.g)); x.restore(); }
}
const text = $('text'), pagesEl = $('pages');
function draw() {
  layout();
  let ps = [...pagesEl.querySelectorAll('.page')];
  while (ps.length < L.pages) { const d = document.createElement('div'); d.className = 'page'; d.innerHTML = '<canvas></canvas><div></div>'; pagesEl.append(d); ps.push(d); }
  while (ps.length > L.pages) ps.pop().remove();
  const k = Math.min(3, Math.max(1, (pagesEl.clientWidth || 800) / L.W * (devicePixelRatio || 1)));
  setup = [doc.page, doc.paper, doc.ink, doc.size, doc.line, k].join();
  paint(); caret(); banner(); clearTimeout(later); later = setTimeout(rest, 300);
}
// A page is painted again only when something on it changed: the pages in view at once, the others when typing pauses.
let setup = '', later = 0; const done = new WeakMap();
const fresh = (p, i) => { const d = done.get(p), n = L.by[i]; return d && d.setup === setup && d.n.length === n.length && d.n.every((o, j) => { const t = n[j]; return o === t || o.g === t.g && o.x === t.x && o.y === t.y && o.s === t.s && o.a === t.a; }); };
function paint(max = 0) { // max: paint this many pages wherever they are
  if (!L || !pagesEl.clientWidth) return 0;
  const k = +setup.split(',').pop(); let left = 0;
  [...pagesEl.querySelectorAll('.page')].forEach((p, i) => {
    if (!L.by[i] || fresh(p, i)) return;
    const r = p.getBoundingClientRect(); if ((r.bottom < -400 || r.top > innerHeight + 400) && max-- <= 0) { left++; return; }
    const c = p.firstChild, w = Math.round(L.W * k), h = Math.round(L.H * k); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const x = c.getContext('2d'); x.setTransform(k, 0, 0, k, 0, 0); sheet(x, i); done.set(p, { setup, n: L.by[i] });
  });
  return left;
}
function rest() { if (paint(1)) later = setTimeout(rest, 20); }
let rolling = 0; addEventListener('scroll', () => { rolling ||= requestAnimationFrame(() => { rolling = 0; paint(); }); }, { passive: true });
addEventListener('beforeprint', () => paint(1e9));
const lineOf = i => { let n = 0; L.lines.forEach((l, k) => { if (l.at[0][0] <= i) n = k; }); return n; };
const xOf = (l, i) => { let x = l.at[0][1]; for (const [j, X] of l.at) if (j <= i) x = X; return x; };
function caret(show) {
  const a = text.selectionStart, b = text.selectionEnd, pct = (v, t) => (v / t * 100) + '%';
  const ps = [...pagesEl.querySelectorAll('.page')]; ps.forEach(p => p.lastChild.textContent = '');
  const put = (cls, l, x, w) => { const d = document.createElement('div'); d.className = cls; d.style.left = pct(x, L.W); d.style.top = pct(l.y - doc.size * .72, L.H); d.style.height = pct(doc.size * .98, L.H); if (w) d.style.width = pct(w, L.W); ps[l.page]?.lastChild.append(d); return d; };
  if (a !== b) L.lines.forEach((l, k) => { const s = l.at[0][0], e = l.at[l.at.length - 1][0]; if (e < a || s > b) return; const x0 = xOf(l, Math.max(a, s)), x1 = xOf(l, Math.min(b, e)); put('sel', l, x0, Math.max(4, x1 - x0)); });
  const l = L.lines[lineOf(text.selectionDirection === 'backward' ? a : b)]; if (!l) return;
  const d = put('caret', l, xOf(l, text.selectionDirection === 'backward' ? a : b));
  if (!pagesEl.classList.contains('plain')) { const r = d.getBoundingClientRect(), q = pagesEl.getBoundingClientRect(); text.style.left = Math.min(r.left - q.left, q.width - 4) + 'px'; text.style.top = r.top - q.top + 'px'; if (show && (r.top < 10 || r.bottom > (window.visualViewport?.height || innerHeight) - 20)) d.scrollIntoView({ block: 'center' }); }
}
function hit(e) {
  let p = e.target.closest?.('.page'); const ps = [...pagesEl.querySelectorAll('.page')];
  if (!p) p = ps.reduce((a, q) => { const r = q.getBoundingClientRect(), d = Math.max(r.top - e.clientY, e.clientY - r.bottom, 0); return d < a[1] ? [q, d] : a; }, [ps[0], 1e9])[0];
  const r = p.getBoundingClientRect(), k = L.W / r.width, X = (e.clientX - r.left) * k, Y = (e.clientY - r.top) * k, pg = ps.indexOf(p);
  const ls = L.lines.filter(l => l.page === pg); if (!ls.length) return 0;
  const l = ls.reduce((a, q) => Math.abs(q.y - doc.size * .25 - Y) < Math.abs(a.y - doc.size * .25 - Y) ? q : a);
  return l.at.reduce((a, q) => Math.abs(q[1] - X) < Math.abs(a[1] - X) ? q : a)[0];
}
let from = null;
pagesEl.addEventListener('mousedown', e => { if (e.target === text || e.button) return; e.preventDefault(); const i = hit(e); from = e.shiftKey ? text.selectionStart : i; text.focus({ preventScroll: true }); text.setSelectionRange(Math.min(from, i), Math.max(from, i)); caret(); });
addEventListener('mousemove', e => { if (from === null || !(e.buttons & 1)) { from = null; return; } const i = hit(e); text.setSelectionRange(Math.min(from, i), Math.max(from, i), i < from ? 'backward' : 'forward'); caret(); });
addEventListener('mouseup', () => from = null);
pagesEl.addEventListener('dblclick', e => { if (e.target === text) return; const i = hit(e), t = doc.text; let a = i, b = i; while (a && /\S/.test(t[a - 1])) a--; while (b < t.length && /\S/.test(t[b])) b++; text.setSelectionRange(a, b); caret(); });
let goal = null;
text.addEventListener('keydown', e => {
  if (pagesEl.classList.contains('plain') || e.isComposing) return;
  const k = e.key; if (!/^(ArrowUp|ArrowDown|Home|End)$/.test(k) || e.ctrlKey || e.metaKey || e.altKey) { goal = null; return; }
  e.preventDefault(); const back = text.selectionDirection === 'backward', head = back ? text.selectionStart : text.selectionEnd, tail = back ? text.selectionEnd : text.selectionStart, n = lineOf(head), l = L.lines[n]; let i;
  if (k === 'Home') i = l.at[0][0]; else if (k === 'End') { i = l.at[l.at.length - 1][0]; if (L.lines[n + 1]?.at[0][0] === i) i--; }
  else { goal ??= xOf(l, head); const t = L.lines[n + (k === 'ArrowUp' ? -1 : 1)]; i = !t ? (k === 'ArrowUp' ? 0 : doc.text.length) : t.at.reduce((a, q) => Math.abs(q[1] - goal) < Math.abs(a[1] - goal) ? q : a)[0]; }
  e.shiftKey ? text.setSelectionRange(Math.min(i, tail), Math.max(i, tail), i < tail ? 'backward' : 'forward') : text.setSelectionRange(i, i); caret(true);
});
document.addEventListener('selectionchange', () => { if (document.activeElement === text) caret(); });
text.addEventListener('input', () => { doc.text = text.value; draw(); caret(true); keepDoc(); });
$('plain').onclick = () => { const on = pagesEl.classList.toggle('plain'); $('plain').setAttribute('aria-pressed', on); if (on) text.style.cssText = ''; caret(); text.focus(); };

function banner() {
  const n = ALL.filter(c => hand[c]?.length).length, m = L.miss.filter(c => ALL.includes(c)), b = $('banner');
  const some = l => l.slice(0, 14).join(' ') + (l.length > 14 ? ' and more' : ''), gap = L.none.length ? `Left blank, because there is no handwriting for: ${some(L.none)}` : '';
  const say = n ? m.length ? `Not in your handwriting yet: ${some(m)}` : '' : 'This is sample handwriting. Add a photo to use your own.';
  b.hidden = !say && !gap; $('add1').hidden = !say; $('add1').textContent = n ? 'Add them' : 'Add mine';
  $('bannertext').textContent = [say, gap].filter(Boolean).join(say && !say.endsWith('.') ? '. ' : ' ');
}
$('inks').innerHTML = Object.entries(INKS).map(([n, c]) => `<button data-ink="${n}" aria-label="${n} ink" title="${n}" style="background:${c}"></button>`).join('');
function controls() { for (const k of ['page', 'paper', 'size', 'gap', 'line', 'wob']) $(k).value = doc[k]; document.querySelectorAll('[data-ink]').forEach(b => b.setAttribute('aria-pressed', b.dataset.ink === doc.ink)); if (text.value !== doc.text) text.value = doc.text; }
for (const k of ['page', 'paper', 'size', 'gap', 'line', 'wob']) $(k).addEventListener('input', e => { doc[k] = e.target.type === 'range' ? +e.target.value : e.target.value; draw(); keepDoc(); });
$('inks').onclick = e => { const b = e.target.closest('[data-ink]'); if (b) { doc.ink = b.dataset.ink; controls(); draw(); keepDoc(); } };

// ---------- saving, in this browser only ----------
const keepDoc = () => LS.set('doc', doc), keepHand = () => { if (!LS.set('hand', hand)) toast('This browser is not keeping your letters. Save a copy of them below.'); };

// ---------- save to a file ----------
function save(filename, data, said = 'Saved') {
  const a = document.createElement('a'); a.href = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])); a.download = filename; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); toast(said);
}
const name = () => (doc.text.trim().split('\n')[0].replace(/[^\w ]/g, '').trim().slice(0, 40) || 'handwriting');
$('s-png').onclick = () => { const c = Vision.mk(L.W * 2.5, L.H * 2.5), x = c.getContext('2d'), pg = L.lines[lineOf(text.selectionEnd)].page; x.scale(2.5, 2.5); sheet(x, pg); c.toBlob(b => save(name() + (L.pages > 1 ? ' page ' + (pg + 1) : '') + '.png', b, L.pages > 1 ? `Saved page ${pg + 1} of ${L.pages}. Save as PDF keeps them all.` : 'Saved')); };
function pdf() {
  const n = v => +v.toFixed(3), objs = [], add = s => objs.push(s), stream = (dict, s) => add(`<<${dict}/Length ${s.length}>>\nstream\n${s}\nendstream`);
  const { W, H, M, pitch, per } = L, col = h => [1, 3, 5].map(i => n(parseInt(h.slice(i, i + 2), 16) / 255)).join(' '), P = doc.paper;
  add('<</Type/Catalog/Pages 2 0 R>>'); add('');
  const ids = new Map();
  for (const t of L.items) if (!ids.has(t.g)) {
    let s = '';
    for (const c of t.g.c) {
      const m = c.length / 2, X = i => c[(i % m) * 2], Y = i => c[(i % m) * 2 + 1]; let px = (X(0) + X(1)) / 2, py = (Y(0) + Y(1)) / 2; s += `${n(px)} ${n(py)} m\n`;
      for (let i = 1; i <= m; i++) { const qx = X(i), qy = Y(i), ex = (qx + X(i + 1)) / 2, ey = (qy + Y(i + 1)) / 2; s += [px + (qx - px) * 2 / 3, py + (qy - py) * 2 / 3, ex + (qx - ex) * 2 / 3, ey + (qy - ey) * 2 / 3, ex, ey].map(v => Math.round(v)).join(' ') + ' c\n'; px = ex; py = ey; }
      s += 'h\n';
    }
    ids.set(t.g, stream('/Type/XObject/Subtype/Form/BBox[-500 -3000 9000 3000]', s + 'f'));
  }
  const res = add(`<</XObject<<${[...ids.values()].map(i => `/G${i} ${i} 0 R`).join('')}>>>>`), kids = [];
  for (let pg = 0; pg < L.pages; pg++) {
    let s = `.75 0 0 -.75 0 ${H * .75} cm\n${col(P === 'legal' ? '#fdf3a7' : '#fffefa')} rg 0 0 ${W} ${H} re f\n${col(P === 'legal' ? '#8fb3c9' : '#b9cfe8')} RG 1 w\n`;
    const ln = (a, b, c, d) => s += `${n(a)} ${n(b)} m ${n(c)} ${n(d)} l S\n`, g = pitch / 2, oy = (M + doc.size * .04) % g;
    if (P === 'lined' || P === 'legal') for (let k = 1; k <= per; k++) ln(0, M + pitch * k + doc.size * .04, W, M + pitch * k + doc.size * .04);
    if (P === 'grid') { for (let y = oy; y < H; y += g) ln(0, y, W, y); for (let x = g; x < W; x += g) ln(x, 0, x, H); }
    if (P === 'dots') { s += col('#b3b8c4') + ' rg\n'; for (let y = oy; y < H; y += g) for (let x = g; x < W; x += g) s += `${n(x - 1)} ${n(y - 1)} 2 2 re f\n`; }
    if (P === 'legal') { s += col('#d9696b') + ' RG\n'; ln(M, 0, M, H); ln(M + 4, 0, M + 4, H); }
    s += col(INKS[doc.ink] || INKS.Blue) + ' rg\n';
    for (const t of L.by[pg]) { const c = Math.cos(t.a) * t.s, q = Math.sin(t.a) * t.s; s += `q ${c.toFixed(5)} ${q.toFixed(5)} ${(-q).toFixed(5)} ${c.toFixed(5)} ${n(t.x)} ${n(t.y)} cm /G${ids.get(t.g)} Do Q\n`; }
    const body = stream('', s); kids.push(add(`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${W * .75} ${H * .75}]/Resources ${res} 0 R/Contents ${body} 0 R>>`));
  }
  objs[1] = `<</Type/Pages/Count ${kids.length}/Kids[${kids.map(k => k + ' 0 R').join(' ')}]>>`;
  let out = '%PDF-1.4\n'; const off = objs.map((o, i) => { const p = out.length; out += `${i + 1} 0 obj\n${o}\nendobj\n`; return p; }), x = out.length;
  out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n${off.map(o => String(o).padStart(10, '0') + ' 00000 n \n').join('')}trailer\n<</Size ${objs.length + 1}/Root 1 0 R>>\nstartxref\n${x}\n%%EOF`;
  return out;
}
$('s-pdf').onclick = () => save(name() + '.pdf', new Blob([pdf()], { type: 'application/pdf' }));
const lib = () => window.opentype ? Promise.resolve() : new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'opentype.min.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
function font() {
  const mkp = g => { const p = new opentype.Path(); for (const c of g.c) { const m = c.length / 2, X = i => c[(i % m) * 2] + 35 - tail(g), Y = i => -c[(i % m) * 2 + 1]; p.moveTo((X(0) + X(1)) / 2, (Y(0) + Y(1)) / 2); for (let i = 1; i <= m; i++) p.quadraticCurveTo(X(i), Y(i), (X(i) + X(i + 1)) / 2, (Y(i) + Y(i + 1)) / 2); p.close(); } return p; };
  const gl = [new opentype.Glyph({ name: '.notdef', unicode: 0, advanceWidth: 400, path: new opentype.Path() }), new opentype.Glyph({ name: 'space', unicode: 32, advanceWidth: 300, path: new opentype.Path() })];
  const all = {}; for (const k of Marks.FONT) { const f = Marks.make(k, plain, nib); if (f?.own && f.exact) all[k] = f.list[0]; } // accents and joins made from their letters
  for (const k in hand) if ([...k].length === 1 && hand[k].length) all[k] = hand[k][0];
  Object.keys(all).sort((a, b) => a.codePointAt(0) - b.codePointAt(0)).forEach(k => { const g = all[k], u = k.codePointAt(0), G = new opentype.Glyph({ name: 'uni' + u.toString(16).toUpperCase().padStart(4, '0'), unicode: u, advanceWidth: g.w - tail(g) + 70, path: mkp(g) }); const curly = { "'": [0x2019, 0x2018], '"': [0x201d, 0x201c] }[k]; if (curly) curly.forEach(c => G.addUnicode(c)); gl.push(G); });
  return new opentype.Font({ familyName: 'My Handwriting', styleName: 'Regular', unitsPerEm: 1000, ascender: 850, descender: -350, glyphs: gl }).toArrayBuffer();
}
$('s-font').onclick = async () => { if (!Object.keys(hand).length) { show('letters'); return toast('Add your handwriting first, then save it as a font.'); } try { await lib(); save('My Handwriting.otf', font()); } catch (e) { console.error(e); toast('The font could not be made.'); } };

// ---------- my letters ----------
function refresh() {
  const mine = ALL.slice(0, 26).filter(c => hand[c]?.length).slice(0, 12), wide = (mine.length ? mine.map(c => hand[c][0]) : [...'aeinorst'].map(c => SAMPLE[c][0])).map(Marks.pen).sort((a, b) => a - b);
  nib = wide[wide.length >> 1];
  $('title').innerHTML = lineSvg(['Type in your handwriting'], 1150);
  const own = ALL.filter(c => hand[c]?.length), more = Object.keys(hand).filter(k => hand[k].length && !ALL.includes(k));
  $('have').textContent = own.length ? `You have ${own.length} of ${ALL.length} characters` : 'No letters yet';
  $('havemsg').textContent = own.length ? 'Tap one to remove a bad version or draw a new one. The number is how many versions you have.' : 'Add a photo above, or tap a letter to draw it.';
  $('clear').hidden = $('out').hidden = !own.length && !more.length;
  $('grid').innerHTML = [...ALL, ...more].map(c => { const v = hand[c]; return `<button data-c="${esc(c)}" class="${v?.length ? '' : 'no'}" aria-label="${esc(c)}, ${v?.length || 0} versions"><i>${esc(c)}</i>${v?.length > 1 ? `<b>${v.length}</b>` : ''}${svg((v?.length ? v : SAMPLE[c])[0])}</button>`; }).join('');
  draw();
}
let cur = null;
$('grid').onclick = e => { const b = e.target.closest('[data-c]'); if (b) { cur = b.dataset.c; dialog(); $('dlg').showModal(); } };
const pad = $('pad'), px = pad.getContext('2d', { willReadFrequently: true }), BASE = 190, UU = .22; let strokes = [];
function dialog() { $('dt').textContent = `Your “${cur}”`; $('vars').innerHTML = (hand[cur] || []).map((g, i) => `<button data-i="${i}" aria-label="Remove version ${i + 1}">${svg(g)}<span>Remove</span></button>`).join(''); strokes = []; padDraw(); $('padok').hidden = $('pad').hidden = [...cur].length > 1; }
function ink(x) { x.lineWidth = 10; x.lineCap = x.lineJoin = 'round'; for (const s of strokes) { x.beginPath(); x.moveTo(...s[0]); if (s.length === 1) x.lineTo(s[0][0] + .1, s[0][1]); for (let i = 1; i < s.length; i++) x.quadraticCurveTo(...s[i - 1], (s[i - 1][0] + s[i][0]) / 2, (s[i - 1][1] + s[i][1]) / 2); x.lineTo(...s[s.length - 1]); x.stroke(); } }
function padDraw() { px.clearRect(0, 0, 400, 260); px.lineWidth = 1.5; px.strokeStyle = '#8aa9d6'; px.beginPath(); px.moveTo(0, BASE); px.lineTo(400, BASE); px.stroke(); px.setLineDash([6, 6]); px.beginPath(); px.moveTo(0, BASE - 450 * UU); px.lineTo(400, BASE - 450 * UU); px.stroke(); px.setLineDash([]); px.strokeStyle = '#1b3fa0'; ink(px); }
const pp = e => { const r = pad.getBoundingClientRect(); return [(e.clientX - r.left) * 400 / r.width, (e.clientY - r.top) * 260 / r.height]; };
pad.onpointerdown = e => { pad.setPointerCapture(e.pointerId); strokes.push([pp(e)]); padDraw(); };
pad.onpointermove = e => { if (pad.hasPointerCapture(e.pointerId)) { strokes[strokes.length - 1].push(pp(e)); padDraw(); } };
$('padno').onclick = () => { strokes = []; padDraw(); };
const push1 = (c, g) => { (hand[c] ||= []).unshift(g); hand[c].length = Math.min(8, hand[c].length); };
$('padok').onclick = () => {
  if (!strokes.length) return toast('Draw the letter first.');
  const c = Vision.mk(400, 260), x = c.getContext('2d'); ink(x); const d = x.getImageData(0, 0, 400, 260).data, v = new Float32Array(104000); for (let i = 0; i < v.length; i++) v[i] = d[i * 4 + 3] / 255;
  push1(cur, Vision.shape(Vision.trace(v, 400, 260, .5), BASE, UU)); keepHand(); refresh(); dialog();
};
$('vars').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { hand[cur].splice(+b.dataset.i, 1); if (!hand[cur].length) delete hand[cur]; keepHand(); refresh(); dialog(); } };
$('dx').onclick = () => $('dlg').close();
$('clear').onclick = () => $('sure').showModal(); $('no').onclick = () => $('sure').close();
$('yes').onclick = () => { hand = {}; keepHand(); refresh(); $('sure').close(); };

// Moving letters to another device: a small file out, the same file in
$('out').onclick = () => save('my-letters.json', JSON.stringify({ app: 'handwriting', v: 1, hand }));
const good = g => g && Number.isFinite(g.w) && Array.isArray(g.c) && g.c.length && g.c.every(c => Array.isArray(c) && c.length > 5 && c.length % 2 === 0 && c.every(Number.isFinite));
$('in').onchange = async e => {
  const f = e.target.files[0]; e.target.value = ''; if (!f) return;
  try {
    const d = JSON.parse(await f.text()); if (d?.app !== 'handwriting' || typeof d.hand !== 'object' || !d.hand) throw 0; let n = 0;
    for (const [k, v] of Object.entries(d.hand)) { const a = Array.isArray(v) ? v.filter(good).slice(0, 8).map(g => ({ w: g.w, c: g.c })) : []; if (a.length && [...k].length <= 4) { hand[k] = a; n++; } }
    if (!n) throw 0; keepHand(); refresh(); toast(`Loaded ${n} letters`);
  } catch { toast('That is not a letters file saved from this page.'); }
};

function show(v) { for (const k of ['write', 'letters']) { $('v-' + k).hidden = k !== v; $('t-' + k).setAttribute('aria-selected', k === v); } if (v === 'write') draw(); scrollTo(0, 0); }
$('t-write').onclick = () => show('write'); $('t-letters').onclick = $('add1').onclick = () => { show('letters'); reader().catch(() => {}); };

// ---------- photo ----------
let R = null, refs = null, kind = 'sheet', undo = [], said = ''; // said: what the reader made of the photo, until someone has checked it
function eg() {
  $('eg').innerHTML = kind === 'own' ? lineSvg(['milk, bread, eggs', 'call Priya at 6', 'library books!']) + '<p>The words are read for you, and you can fix any mistakes. A few lines at a time works better than a full page.</p>' : lineSvg(PROMPT[kind].split('\n')) + `<p>Copy these rows onto paper with a dark pen, in your normal writing${kind === 'sheet' ? ', with a clear gap between letters' : ''}. Then photograph it, with the whole sheet or just the writing in the picture.</p>`;
}
$('kinds').onchange = e => { kind = e.target.value; eg(); if (kind === 'own') words(); };
$('file').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) load(f); };
const over = e => { if ([...(e.dataTransfer?.types || [])].includes('Files')) { e.preventDefault(); $('eg').classList.add('drop'); } };
addEventListener('dragover', over); addEventListener('dragleave', () => $('eg').classList.remove('drop'));
addEventListener('drop', e => {
  $('eg').classList.remove('drop'); const f = e.dataTransfer?.files[0]; if (!f) return; e.preventDefault();
  if (/^text\/(plain|markdown)$/.test(f.type) || /\.(txt|md)$/i.test(f.name)) return addFile(f);
  if (/\.(docx?|pdf|rtf|odt|pages)$/i.test(f.name)) return toast('That file can’t be opened here. Copy the words in it and paste them in.');
  show('letters'); load(f);
});
// A dropped text file goes in where the cursor is, as if it had been pasted, so undo takes it out again.
async function addFile(f) {
  if (f.size > 3e5) return toast('That file is too long. Paste in the part you want.');
  const b = new Uint8Array(await f.arrayBuffer()), read = (k, o) => new TextDecoder(k, o).decode(b); let t;
  try { t = b[0] === 255 && b[1] === 254 ? read('utf-16le') : read('utf-8', { fatal: true }); } catch { t = read('windows-1252'); }
  show('write'); text.focus(); document.execCommand('insertText', false, t.replace(/\r\n?/g, '\n'));
}
addEventListener('paste', e => { const f = [...(e.clipboardData?.files || [])].find(q => q.type.startsWith('image/')); if (f && !$('v-letters').hidden) { e.preventDefault(); load(f); } });
// The letter reader is only fetched when it is needed. Going to the Letters tab starts it, so it is there by the time a photo is.
let coming = null;
const script = f => new Promise((ok, no) => { const s = document.createElement('script'); s.src = f; s.onload = ok; s.onerror = () => { s.remove(); no('reader'); }; document.head.append(s); });
const reader = () => coming ||= script('reader-data.js').then(() => script('reader.js')).catch(e => { coming = null; throw e; });
// The word reader is bigger, and only for writing whose words we don't know. Without it the letter reader still has a go.
let more = null;
const words = () => more ||= reader().then(() => script('words-data.js')).then(() => script('words.js')).catch(() => { more = null; });
async function load(f) {
  $('err').textContent = ''; const u = URL.createObjectURL(f), im = new Image();
  try {
    await new Promise((ok, no) => { im.onload = ok; im.onerror = no; im.src = u; });
    const k = Math.min(1, 3600 / Math.max(im.naturalWidth, im.naturalHeight)), c = Vision.mk(Math.round(im.naturalWidth * k), Math.round(im.naturalHeight * k));
    c.getContext('2d', { willReadFrequently: true }).drawImage(im, 0, 0, c.width, c.height);
    $('says').value = PROMPT[kind]; said = ''; $('pick').value = 100; await reader(); if (kind === 'own') await words(); begin(c, { fresh: true });
  } catch (e) { console.warn(e); $('err').textContent = e === 'reader' ? 'The letter reader did not load. Check your internet connection and try again.' : 'That picture could not be opened. Try a JPEG or PNG, or take a screenshot of it.'; }
  URL.revokeObjectURL(u);
}
// Read it as words. If it is nearly all letters on their own, it is a letter sheet after all, so read each mark by itself.
function guess() {
  const g = Vision.guess(R.I, R.P, false), w = g.text.split(/\s+/); return w.length > 5 && w.join('').length < w.length * 1.7 ? Vision.guess(R.I, R.P, true) : g;
}
function begin(cv, opt = {}) {
  toast('Finding your letters'); setTimeout(async () => {
    refs ||= Vision.refs(SAMPLE);
    R = Vision.read(cv, { pick: $('pick').value / 100, ...opt }); $('ruled').checked = R.lines; R.sel = 0; undo = [];
    const t = $('says').value.trim(), own = !t || t === said; if (!own) R.P.boxes = Vision.align(R.I, R.P, t);
    // Nothing to go by, or the photo says something other than the page asked for: read it
    R.own = own || (opt.fresh && !fits()); if (R.own) { const r = R; toast('Reading your words'); await words(); await new Promise(k => setTimeout(k, 30)); if (R !== r) return; const g = guess(); R.P.boxes = g.boxes; $('says').value = said = g.text; }
    $('start').hidden = $('mine').hidden = true; $('review').hidden = false; $('toast').hidden = true;
    R.sel = Math.max(0, R.P.boxes.findIndex(doubt)); view(); offer(); if (!opt.stay) scrollTo(0, 0);
    if (!R.P.boxes.length) toast('No writing found. Try a clearer photo, or change Ink pickup.');
  }, 30);
}
const doubt = b => !b.ch || b.e > (R.own ? 1 : SURE) || [...b.ch].length > 1, SURE = 1.6; // e is 0 when certain; over SURE (stricter while nobody has checked the words) a letter is shown in red and not saved
const fits = () => { const B = R.P.boxes.filter(b => b.n > R.P.U * R.P.U * .03), n = B.filter(b => !doubt(b)).length; return !B.length || n > B.length * .6; };
function view() {
  const c = $('photo'), { cv, P, sel } = R; c.width = cv.width; c.height = cv.height; const x = c.getContext('2d'); x.drawImage(cv, 0, 0);
  const k = cv.width / (c.clientWidth || cv.width), fs = Math.max((c.clientWidth < 500 ? 9 : 13) * k, P.U * .4); x.font = `600 ${fs}px Lexend,sans-serif`; x.textBaseline = 'bottom';
  const one = (b, on) => {
    const col = !b.ch ? '#777' : doubt(b) ? '#d2210f' : '#1546b8', g = on ? 4 * k : 2, box = [b.x0 - g, b.y0 - g, b.x1 - b.x0 + g * 2, b.y1 - b.y0 + g * 2];
    if (on) { x.fillStyle = '#ffd40044'; x.fillRect(...box); x.strokeStyle = '#1d1400'; x.lineWidth = 8 * k; x.strokeRect(...box); x.strokeStyle = '#ffd400'; x.lineWidth = 4.5 * k; x.strokeRect(...box); }
    else { x.strokeStyle = col; x.lineWidth = 1.3 * k; x.strokeRect(...box); }
    if (b.ch) { const X = box[0], Y = box[1] - (on ? 4 * k : 0), w = x.measureText(b.ch).width + 6 * k; x.fillStyle = col; x.fillRect(X, Y - fs * 1.05, w, fs * 1.05); x.fillStyle = '#fff'; x.fillText(b.ch, X + 3 * k, Y); }
  };
  P.boxes.forEach((b, i) => i !== sel && one(b)); if (P.boxes[sel]) one(P.boxes[sel], true); // the letter being asked about goes on top
  if (R.drag) { const [a, b, d, e] = R.drag; x.strokeStyle = '#1546b8'; x.lineWidth = 3 * k; x.setLineDash([10 * k, 6 * k]); x.strokeRect(a, b, d - a, e - b); x.setLineDash([]); }
  const b = P.boxes[sel], z = $('zoom').getContext('2d'); z.fillStyle = '#fff'; z.fillRect(0, 0, 192, 192);
  if (b) { // the close-up: a box around the letter being asked about, and its neighbours faded
    const m = Math.max(b.x1 - b.x0, b.y1 - b.y0, P.U) * 1.7, q = 192 / m, X = (b.x0 + b.x1 - m) / 2, Y = (b.y0 + b.y1 - m) / 2, B = [(b.x0 - X) * q - 7, (b.y0 - Y) * q - 7, (b.x1 - b.x0) * q + 14, (b.y1 - b.y0) * q + 14];
    z.drawImage(cv, X, Y, m, m, 0, 0, 192, 192); z.fillStyle = '#ffffff99'; z.beginPath(); z.rect(0, 0, 192, 192); z.rect(...B); z.fill('evenodd');
    z.strokeStyle = '#1d1400'; z.lineWidth = 9; z.strokeRect(...B); z.strokeStyle = '#ffd400'; z.lineWidth = 5; z.strokeRect(...B);
  }
  if (document.activeElement !== $('ch') || $('ch').value !== (b?.ch || '')) $('ch').value = b?.ch || '';
  const n = P.boxes.filter(q => !doubt(q)).length, d = P.boxes.filter(q => q.ch && doubt(q)).length, un = P.boxes.length - n - d;
  $('count').textContent = n + d ? `${n} letter${n === 1 ? '' : 's'} recognised${d ? `. ${d} in red ${d === 1 ? 'is' : 'are'} not certain and won't be saved unless you fix ${d === 1 ? 'it' : 'them'}` : ''}${un ? `. ${un} grey mark${un === 1 ? '' : 's'} will be left out` : ''}.${R.own ? ' If the words below are wrong, correct them and press Match letters.' : ''}` : `${P.boxes.length} marks found. Say what the photo says and press Match letters, or tap a mark and type its letter.`;
  for (const i of ['prev', 'next', 'drop', 'join', 'cut']) $(i).disabled = !b; $('undo').disabled = !undo.length;
  $('keep').disabled = !n; $('keep').textContent = n ? `Save ${n} letters` : 'Save letters';
}
const keepUndo = lab => { undo.push({ own: R.own, said, says: $('says').value, b: R.P.boxes.map(q => ({ ...q })), sel: R.sel, lab: lab ? R.P.lab.slice() : null }); if (undo.length > 12) undo.shift(); };
$('undo').onclick = () => { const u = undo.pop(); if (u) { R.P.boxes = u.b; R.sel = u.sel; R.own = u.own; said = u.said; if (u.claude) $('says').value = u.says; if (u.lab) { R.P.lab = u.lab; R.P.ready = null; } view(); } };
const go = n => { const m = R.P.boxes.length; if (m) { R.sel = (R.sel + n + m) % m; view(); $('ch').select(); } };
$('prev').onclick = () => go(-1); $('next').onclick = () => go(1);
$('ch').onfocus = () => $('ch').select();
$('ch').oninput = e => { const b = R.P.boxes[R.sel]; if (!b || e.isComposing) return; const c = [...$('ch').value.trim()].pop() || ''; keepUndo(); b.ch = same[c] || c; b.e = 0; if (!c) b.e = 9; c ? go(1) : view(); };
$('ch').onkeydown = e => { if (e.key === 'Enter' || e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); } };
$('drop').onclick = () => { keepUndo(); R.P.boxes.splice(R.sel, 1); R.sel = Math.min(R.sel, Math.max(0, R.P.boxes.length - 1)); view(); };
$('join').onclick = () => { const B = R.P.boxes, b = B[R.sel], n = B[R.sel + 1]; if (!n || n.line !== b.line) return toast('There is nothing next to it to join.'); keepUndo(); B.splice(R.sel, 2, { ...Vision.join(b, n), e: 0 }); view(); };
$('cut').onclick = () => { const b = R.P.boxes[R.sel]; keepUndo(true); const s = Vision.split(R.I, R.P, b, .5); if (!s) { undo.pop(); return toast('This one is too small to split.'); } const c = [...b.ch]; s[0].ch = c[0] || ''; s[1].ch = c.slice(1).join(''); R.P.boxes.splice(R.sel, 1, ...s); view(); };
$('match').onclick = () => { if (!$('says').value.trim()) return toast('Type what the photo says first.'); keepUndo(true); R.P.boxes = Vision.align(R.I, R.P, $('says').value); R.own = false; said = ''; R.sel = Math.max(0, R.P.boxes.findIndex(doubt)); view(); };
// Read with Claude: the one thing here that sends a photo anywhere, and only when it is pressed. Not offered until the site's key is set, or for the letter sheets, whose words are known.
const API = (/^(www\.)?ascoding11\.com$|^localhost$/.test(location.hostname) ? '' : 'https://ascoding11.com') + '/api/handwriting';
let offered = null;
const offer = () => { const yes = on => { $('claude').hidden = $('cnote').hidden = !(on && R && (kind === 'own' || R.own)); }; yes(false); (offered ||= fetch(API).then(r => r.json()).then(d => d.on === true).catch(() => { offered = null; return false; })).then(yes); };
$('claude').onclick = async () => {
  const mine = R, b = $('claude'); if (b.disabled) return; b.disabled = true; b.textContent = 'Reading…';
  try {
    const k = Math.min(1, 1900 / Math.max(mine.cv.width, mine.cv.height)), c = Vision.mk(Math.round(mine.cv.width * k), Math.round(mine.cv.height * k)), x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(mine.cv, 0, 0, c.width, c.height);
    const r = await fetch(API, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ image: c.toDataURL('image/jpeg', .85).split(',')[1] }) }), d = await r.json();
    if (R !== mine) return; if (!d.text) return toast(d.error || 'Claude could not read this photo.');
    keepUndo(true); undo[undo.length - 1].claude = true; $('says').value = [...d.text].map(q => same[q] || q).join(''); R.P.boxes = Vision.align(R.I, R.P, $('says').value); R.own = false; said = ''; R.sel = Math.max(0, R.P.boxes.findIndex(doubt)); view(); toast('Claude has read it. Check the words, then save your letters.');
  } catch { if (R === mine) toast('Claude could not be reached. Check your internet connection.'); }
  finally { b.disabled = false; b.textContent = 'Read with Claude'; }
};
const ph = $('photo'), at = e => { const r = ph.getBoundingClientRect(); return [(e.clientX - r.left) * ph.width / r.width, (e.clientY - r.top) * ph.height / r.height]; };
let cropping = false; const setCrop = v => { cropping = v; ph.classList.toggle('crop', v); $('crop').setAttribute('aria-pressed', v); if (v) toast('Drag a box around the part to keep.'); };
$('crop').onclick = () => setCrop(!cropping);
ph.onpointerdown = e => { if (cropping) { ph.setPointerCapture(e.pointerId); const p = at(e); R.drag = [...p, ...p]; } };
ph.onpointermove = e => { if (cropping && R.drag) { const p = at(e); R.drag[2] = p[0]; R.drag[3] = p[1]; view(); } };
ph.onpointerup = () => { if (!cropping || !R.drag) return; const [a, b, c, d] = R.drag, x = Math.max(0, Math.min(a, c)), y = Math.max(0, Math.min(b, d)), w = Math.min(ph.width, Math.max(a, c)) - x, h = Math.min(ph.height, Math.max(b, d)) - y; R.drag = null; setCrop(false); if (w < 40 || h < 40) return view(); const o = Vision.mk(Math.round(w), Math.round(h)); o.getContext('2d', { willReadFrequently: true }).drawImage(R.cv, -Math.round(x), -Math.round(y)); begin(o, { straight: true }); };
ph.onclick = e => { if (cropping || !R) return; const [x, y] = at(e); let bi = -1, bd = R.P.U * 1.2; R.P.boxes.forEach((b, i) => { const d = Math.hypot(Math.max(b.x0 - x, 0, x - b.x1), Math.max(b.y0 - y, 0, y - b.y1)) + Math.hypot((b.x0 + b.x1) / 2 - x, (b.y0 + b.y1) / 2 - y) * .05; if (d < bd) { bd = d; bi = i; } }); if (bi >= 0) { R.sel = bi; view(); $('ch').focus({ preventScroll: innerWidth > 860 }); } };
$('turn').onclick = () => begin(Vision.rotate(R.cv, 90), { stay: true });
$('pick').onchange = () => begin(R.cv, { straight: true, lines: $('ruled').checked, stay: true });
$('ruled').onchange = () => begin(R.cv, { straight: true, lines: $('ruled').checked, stay: true });
const close = () => { R = null; $('review').hidden = true; $('start').hidden = $('mine').hidden = false; scrollTo(0, 0); };
$('cancel').onclick = close;
$('keep').onclick = () => {
  const B = R.P.boxes.filter(b => !doubt(b)), M = Vision.metrics(B, refs), ks = new Set(); let n = 0;
  for (const b of B) { const g = Vision.glyph(R.I, R.P, b, M); if (g?.c.length) { push1(b.ch, g); ks.add(b.ch); n++; } }
  keepHand(); refresh(); close(); show('write'); toast(`Saved ${n} letters. The page is in your handwriting now.`);
};
if (phone) $('set').open = false;
controls(); eg(); refresh();
let lw = innerWidth;
addEventListener('resize', () => { if (innerWidth !== lw) { lw = innerWidth; draw(); if (R) view(); } });
document.fonts?.ready.then(() => R && view());

}
