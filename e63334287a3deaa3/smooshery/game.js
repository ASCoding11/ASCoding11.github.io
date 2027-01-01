/* Smooshery: the table, the shelf, the wanted card, the book and the save. things.js has the recipes, art.js the pictures, fx.js the clay and sounds. */
(() => {
'use strict';
const $ = id => document.getElementById(id), { items, by, recipes, key, GROUPS, START, mix } = SMOOSH, FX = SmooshFX, SND = SmooshSound;
const TEST = !!navigator.webdriver, ALL = items.length, MAX_TABLE = 40, HINTS = 5, HINT_MS = 60000, MILES = [25, 50, 100, 150], KEY = 'smooshery:v1';
const L = window.BackRoomLang, T = (en, v) => L ? L.t(en, v) : en.replace(/\{(\w+)\}/g, (m, k) => v && k in v ? v[k] : m);
const num = Object.fromEntries(items.map((it, i) => [it.id, i])), store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} } };
const el = (tag, cls, text) => { const q = document.createElement(tag); if (cls) q.className = cls; if (text != null) q.textContent = text; return q; };

/* ---------- what is saved ---------- */
let S, found, made, bad;
const pairNo = k => { const [a, b] = k.split('+'); return (num[a] * 1000 + num[b]).toString(36); };
const noPair = s => { const n = parseInt(s, 36), a = items[Math.floor(n / 1000)], b = items[n % 1000]; return a && b ? key(a.id, b.id) : null; };
function fresh() { return { found: [...START], hints: 3, hintMs: 0, want: null, coach: 0, sort: 'new', table: [] }; }
function load() {
  S = fresh(); made = new Set(); bad = new Set();
  try {
    const d = JSON.parse(store.get(KEY) || 'null');
    if (d && Array.isArray(d.f)) {
      S.found = [...new Set([...START, ...d.f.map(n => items[n] && items[n].id).filter(Boolean)])];
      const kn = new Set(S.found), ok = k => k && k.split('+').every(i => kn.has(i));
      String(d.m || '').split('.').map(noPair).forEach(k => { if (ok(k) && recipes[k]) made.add(k); });
      String(d.b || '').split('.').map(noPair).forEach(k => { if (ok(k) && !recipes[k]) bad.add(k); });       // a pair that failed before but works now is open again
      if (Number.isFinite(d.h)) S.hints = Math.max(0, Math.min(HINTS, Math.floor(d.h)));
      if (Number.isFinite(d.t)) S.hintMs = Math.max(0, Math.min(HINT_MS, d.t));
      if (d.w && items[d.w[0]] && !kn.has(items[d.w[0]].id)) S.want = { id: items[d.w[0]].id, step: Math.max(0, Math.min(3, d.w[1] | 0)), way: d.w[2] | 0 };
      S.coach = d.c === undefined ? 9 : d.c | 0; S.sort = d.s === 'az' ? 'az' : 'new';
      S.table = (Array.isArray(d.o) ? d.o : []).slice(0, MAX_TABLE).filter(o => Array.isArray(o) && items[o[0]] && kn.has(items[o[0]].id) && Number.isFinite(o[1]) && Number.isFinite(o[2])).map(o => ({ id: items[o[0]].id, fx: o[1], fy: o[2] }));
    }
  } catch (e) {}
  found = new Set(S.found);
}
let saveT = 0;
function save() { clearTimeout(saveT); saveT = setTimeout(saveNow, 250); }
function saveNow() {
  clearTimeout(saveT); saveT = 0;
  const w = S.want;
  store.set(KEY, JSON.stringify({ f: S.found.map(i => num[i]), m: [...made].map(pairNo).join('.'), b: [...bad].slice(-4000).map(pairNo).join('.'), h: S.hints, t: Math.round(S.hintMs), w: w ? [num[w.id], w.step, w.way] : null, c: S.coach, s: S.sort, o: things.map(t => [num[t.id], +t.fx.toFixed(3), +t.fy.toFixed(3)]) }));
}

/* ---------- pictures, painted a few at a time so scrolling never waits ---------- */
const queue = []; let painting = 0;
function paintLater(q, id, px, dark) { q._p = [id, px, dark]; queue.push(q); if (!painting) painting = requestAnimationFrame(paintSome); }
function paintSome() { const t = performance.now(); while (queue.length && performance.now() - t < 9) { const q = queue.shift(); if (q._p) { const p = q._p; q._p = null; CLAY.paint(q, ...p); } } painting = queue.length ? requestAnimationFrame(paintSome) : 0; }
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { seen.unobserve(e.target); paintLater(e.target, e.target._want[0], e.target._want[1], e.target._want[2]); } }), { rootMargin: '160px' });
const pic = (id, px, dark, now) => { const q = el('canvas'); if (now) CLAY.paint(q, id, px, dark); else { q._want = [id, px, dark]; seen.observe(q); } return q; };
const tint = id => CLAY.tint(id);

/* ---------- where things are ---------- */
const layer = $('layer'), table = $('table'), shelf = $('shelf'), grid = $('grid'), tip = $('tip');
let R = { left: 0, top: 0, width: 1, height: 1 }, SZ = 86, things = [], sel = null, drag = null;
const clampX = x => Math.max(SZ * .5 + 2, Math.min(R.width - SZ * .5 - 2, x)), clampY = y => Math.max(SZ * .5 + 2, Math.min(R.height - SZ * .5 - 20, y));
const at = t => { t.el.style.transform = `translate(${R.left + t.x}px,${R.top + t.y}px)`; };
function setPos(t, x, y, go) { t.x = clampX(x); t.y = clampY(y); t.fx = t.x / R.width; t.fy = t.y / R.height; t.el.classList.toggle('go', !!go); at(t); if (go) { clearTimeout(t.goT); t.goT = setTimeout(() => t.el.classList.remove('go'), 240); } }
function measure() {
  const r = table.getBoundingClientRect(); R = { left: r.left, top: r.top, width: r.width, height: r.height }; SZ = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--sz')) || 86;
  FX.resize(); things.forEach(t => { t.x = clampX(t.fx * R.width); t.y = clampY(t.fy * R.height); at(t); });
  if (handOn) placeHand();
}
function addThing(id, x, y, cls) {
  if (things.length >= MAX_TABLE) { const old = things.find(t => t !== sel && !(drag && drag.thing === t)); if (old) drop(old); }
  const e = el('div', 'thing ' + (cls || '')), in1 = el('div'), t = { id, el: e };
  e.tabIndex = 0; e.setAttribute('role', 'button'); in1.append(pic(id, SZ, null, true), el('span', '', by[id].name)); e.append(in1); e._t = t;
  layer.insertBefore(e, tip); things.push(t); setPos(t, x, y); if (cls === 'in') setTimeout(() => e.classList.remove('in'), 300);
  showEmpty(); return t;
}
function drop(t, quick) {        // off the table, for whatever reason
  things = things.filter(q => q !== t); if (sel === t) select(null);
  if (quick) t.el.remove(); else { t.el.classList.add('bye'); setTimeout(() => t.el.remove(), 190); }
  showEmpty(); save();
}
function showEmpty() { $('empty').hidden = things.length > 0 || S.coach < 2; $('clearBtn').disabled = !things.length; }
function freeSpot() {            // the open place nearest the middle
  const top = $('say').hidden ? 0 : 50, cw = SZ * 1.25, ch = SZ * 1.4, cx = R.width / 2, cy = (R.height + top) / 2, out = []; let far = null, farD = -1;
  for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) {
    const x = cx + (i + (j & 1 ? .5 : 0)) * cw, y = cy + j * ch; if (x < SZ * .6 || x > R.width - SZ * .6 || y < top + SZ * .6 || y > R.height - SZ * .75) continue;
    const d = Math.min(1e9, ...things.map(t => Math.hypot(t.x - x, t.y - y))); if (d > farD + .5) { farD = d; far = [x, y]; }
    if (d > SZ * 1.15) out.push([Math.hypot(x - cx, (y - cy) * 1.2), x, y]);
  }
  out.sort((a, b) => a[0] - b[0]); return out.length ? out[0].slice(1) : far || [cx, cy];
}

/* ---------- picking, and what was tried with what ---------- */
function select(t) {
  if (sel) { sel.el.classList.remove('sel'); sel.el.removeAttribute('aria-pressed'); }
  sel = t; if (t) { t.el.classList.add('sel'); t.el.setAttribute('aria-pressed', 'true'); markTried(t.id); } else if (!drag) markTried(null);
}
function markTried(id) {
  document.body.classList.toggle('pick', !!id);
  const was = q => id && (bad.has(key(id, q)) || made.has(key(id, q)));
  things.forEach(t => t.el.classList.toggle('tried', !!was(t.id))); tiles.forEach((b, q) => b.classList.toggle('tried', !!was(q)));
}

/* ---------- the smoosh ---------- */
let wave = 0;
function combine(a, b, sample) {     // a goes onto b. sample: a only came from the shelf to be tried, so it goes back if nothing happens
  const k = key(a.id, b.id), id = mix(a.id, b.id); select(null);
  if (!id) {
    bad.add(k); let dx = a.x - b.x, dy = a.y - b.y, d = Math.hypot(dx, dy); if (d < 4) { dx = a.x < R.width / 2 ? 1 : -1; dy = .2; d = Math.hypot(dx, dy); }
    SND.thud(); if (navigator.vibrate && drag === null) try { navigator.vibrate(12); } catch (e) {}
    FX.crumbs((a.x + b.x) / 2, (a.y + b.y) / 2, [tint(a.id)[0], tint(b.id)[0]], 5, SZ * .5, .7);
    if (sample) drop(a); else { const far = SZ * 1.28; let x = b.x + dx / d * far, y = b.y + dy / d * far; if (Math.abs(clampX(x) - b.x) < SZ * .8 && Math.abs(clampY(y) - b.y) < SZ * .8) { x = b.x + (b.x > R.width / 2 ? -far : far); y = b.y; } setPos(a, x, y, true); shake(a); }
    shake(b); say(null); save(); return null;
  }
  const isNew = !found.has(id), first = !made.has(k), ms = isNew ? 620 : first ? 480 : 340, x = b.x, y = b.y, A = { x: a.x, y: a.y }, B = { x: b.x, y: b.y }, ca = tint(a.id), cb = tint(b.id), n = ++wave;
  made.add(k); drop(a, true); drop(b, true); const t = addThing(id, x, y, 'wait'); t.el.inert = true;
  let wanted = false; if (isNew) { S.found.push(id); found.add(id); if (S.want && S.want.id === id) { wanted = true; S.hints = Math.min(HINTS, S.hints + 1); } }
  if (S.coach < 2) { S.coach = 2; } else if (S.coach === 2) S.coach = 9;
  stopCoach(); save(); SND.squish(ms);
  FX.lumps(A, B, ca, cb, SZ * .5, ms, () => {
    t.el.inert = false; t.el.classList.remove('wait'); t.el.classList.add('born'); setTimeout(() => t.el.classList.remove('born'), 500);
    const c = tint(id); FX.crumbs(t.x, t.y, [c[0], c[1], ca[0], cb[0]], isNew ? 18 : 8, SZ * .5, isNew ? 1.15 : .9); SND.pop(n % 5);
    if (isNew) { FX.rays(t.x, t.y, SZ * .62, '#f6e7c8'); SND.chime(); discovered(id, wanted); } else tick();
  });
  return t;
}
function shake(t) { t.el.classList.remove('no'); void t.el.offsetWidth; t.el.classList.add('no'); setTimeout(() => t.el.classList.remove('no'), 380); }
let newsT = 0, newsId = null;
function discovered(id, wanted) {
  stats('max', 'found', found.size); refresh(id);
  const box = $('news'), n = found.size; newsId = id; CLAY.paint(box.querySelector('canvas'), id, 60);
  box.querySelector('small').textContent = wanted ? 'You made it! +1 hint' : 'New!'; box.querySelector('b').textContent = by[id].name; box.querySelector('p').textContent = by[id].about;
  const at = things.find(t => t.id === id); box.classList.toggle('up', !!at && at.y > R.height * .5 && $('say').hidden);   // never over the new thing
  box.hidden = true; void box.offsetWidth; box.hidden = false; clearTimeout(newsT); newsT = setTimeout(() => { box.hidden = true; }, 5200);
  if (S.coach === 2) coach2();
  if (n === ALL) setTimeout(finale, 1100); else if (MILES.includes(n)) setTimeout(() => mile(n), 500);
}
let mileT = 0;
function mile(n) { const m = $('mile'); m.querySelector('b').textContent = T('{n} things!', { n }); m.querySelector('span').textContent = T('{n} still to find', { n: ALL - found.size }); m.hidden = false; burst(3); SND.big(); clearTimeout(mileT); mileT = setTimeout(() => { m.hidden = true; }, 2600); }
function burst(n) { const c = ['#f0705a', '#f2b134', '#f6e7c8', '#8fd0c4', '#b79be0']; for (let i = 0; i < n; i++) setTimeout(() => FX.crumbs(R.width * (.2 + .6 * (n > 1 ? i / (n - 1) : .5)), R.height * .3, c, 22, SZ * .7, 1.5), i * 130); }
function finale() { $('allText').textContent = T('All {n} things, squashed into shape by you. Nothing is left to find.', { n: ALL }); $('allPics').replaceChildren(...['water', 'fire', 'dirt', 'wind', ...S.found.slice(-10)].map(i => { const q = pic(i, 56, null, true); q.style.cssText = 'width:56px;height:56px'; return q; })); open('all'); burst(4); SND.big(); }
const stats = (how, k, v) => { try { window.BackRoomStats && BackRoomStats[how](k, v); } catch (e) {} };

/* ---------- the shelf ---------- */
const tiles = new Map(); let group = 'all', query = '', fresh1 = new Set();
const live = new Map();          // id -> can it still make something new?
function refreshLive() { items.forEach(it => { if (found.has(it.id)) live.set(it.id, it.uses.some(u => !found.has(u[2]))); }); }
function tile(id) {
  let b = tiles.get(id); if (b) return b;
  b = el('button', 'tile'); b.type = 'button'; b._id = id; b.append(pic(id, 72), el('span', '', by[id].name)); tiles.set(id, b); return b;
}
const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
function refresh(newId) {
  if (newId) { fresh1.add(newId); if (query && newId) { query = ''; $('q').value = ''; } }
  refreshLive();
  let ids = S.sort === 'az' ? [...S.found].sort((a, b) => T(by[a].name).localeCompare(T(by[b].name))) : [...S.found].reverse();
  const q = plain(query.trim()); if (q) { const hit = i => { const a = plain(T(by[i].name)), b = plain(by[i].name); return a.startsWith(q) || b.startsWith(q) ? 0 : a.includes(q) || b.includes(q) ? 1 : 2; }; ids = ids.filter(i => hit(i) < 2).sort((a, b) => hit(a) - hit(b)); }
  else { if (group !== 'all') ids = ids.filter(i => by[i].group === group); ids = [...ids.filter(i => live.get(i)), ...ids.filter(i => !live.get(i))]; }
  ids.forEach(i => { const b = tile(i); b.classList.toggle('done', !live.get(i)); b.classList.toggle('fresh', fresh1.has(i)); });
  const none = el('p', '', q ? 'Nothing on the shelf by that name.' : 'Nothing here yet.'); none.id = 'none';
  grid.replaceChildren(...(ids.length ? ids.map(tile) : [none])); if (newId || q) { grid.scrollTop = 0; grid.scrollLeft = 0; }
  $('count').textContent = found.size + '/' + ALL; $('sortBtn').textContent = S.sort === 'az' ? 'A to Z' : 'Newest';
  document.body.classList.toggle('many', found.size > 14); chips(); pickWant(); if (sel) markTried(sel.id);
}
function chips() {
  const have = new Set(S.found.map(i => by[i].group)), list = [['all', 'All'], ...GROUPS.filter(g => have.has(g[0]))], box = $('chips');
  if (box.childElementCount !== list.length) box.replaceChildren(...list.map(([g, n]) => { const b = el('button', 'chip', n); b.type = 'button'; b.dataset.g = g; b.onclick = () => { group = g; query = ''; $('q').value = ''; refresh(); grid.scrollTop = grid.scrollLeft = 0; b.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }; return b; }));
  [...box.children].forEach(b => b.setAttribute('aria-pressed', String(b.dataset.g === group)));
}

/* ---------- the wanted card and its hints ---------- */
const waysNow = id => by[id].ways.filter(w => found.has(w[0]) && found.has(w[1]));
function pickWant() {
  if (S.want && found.has(S.want.id)) { const was = S.want.id; S.want = null; choose(was); } else if (!S.want) choose(); tick();
}
function choose() {
  const pool = items.filter(it => !found.has(it.id) && waysNow(it.id).length); if (!pool.length) { S.want = null; return; }
  if (S.found.length === START.length) { S.want = { id: mix('water', 'fire'), step: 0, way: 0 }; return; }
  const w = pool.map(it => 1 + Math.min(4, it.uses.filter(u => !found.has(u[2])).length)); let r = Math.random() * w.reduce((a, b) => a + b, 0), i = 0; while ((r -= w[i]) > 0 && i < w.length - 1) i++;    // things that lead somewhere come up more
  S.want = { id: pool[i].id, step: 0, way: 0 };
}
let drawn = '';
function tick() {
  const w = S.want, btn = $('hintBtn'); $('card').hidden = !w; btn.hidden = !w; if (!w) return;
  const it = by[w.id], name = T(it.name); let text, ways = it.ways, way = ways[w.way] && ways[w.way].every(i => found.has(i)) ? ways[w.way] : waysNow(w.id)[0];
  if (w.step === 0) text = T('{kind}, {n} letters', { kind: T(GROUPS.find(g => g[0] === it.group)[1]), n: name.replace(/[^\p{L}]/gu, '').length });
  else if (w.step === 1) text = name; else text = name + ' = ' + T(by[way[0]].name) + ' + ' + (w.step === 2 ? '?' : T(by[way[1]].name));
  if ($('wantText').textContent !== text) $('wantText').textContent = text;
  const d = w.id + (w.step > 0); if (d !== drawn) { drawn = d; CLAY.paint($('wantPic'), w.id, 48, w.step ? null : '#4a6a68'); }
  const left = Math.ceil((HINT_MS - S.hintMs) / 1000), n = S.hints ? String(S.hints) : left + 's'; if ($('hintN').textContent !== n) $('hintN').textContent = n;
  btn.disabled = !S.hints || w.step > 2;
}
function hint() {
  const w = S.want; if (!w || !S.hints || w.step > 2) return; S.hints--; w.step++;
  if (w.step === 2) w.way = Math.max(0, by[w.id].ways.indexOf(waysNow(w.id)[0]));
  SND.hint(); const c = $('card'); if (c.animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) c.animate([{ transform: 'scale(1)' }, { transform: 'scale(1.05)' }, { transform: 'scale(1)' }], 240); tick(); save();
}
let clock = performance.now();   // time away never counts
setInterval(() => { const now = performance.now(), dt = Math.max(0, Math.min(2000, now - clock)); clock = now; if (document.hidden || S.hints >= HINTS) { if (S.hints >= HINTS) S.hintMs = 0; return; } S.hintMs += dt; if (S.hintMs >= HINT_MS) { S.hintMs = 0; S.hints++; save(); } tick(); }, 1000);

/* ---------- fingers, mouse and keys on things ---------- */
const inShelf = (x, y) => { const r = shelf.getBoundingClientRect(); return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom; };
let lastTap = { t: 0, thing: null };
function down(e) {
  if (e.button > 0 || drag) return; SND.wake();
  const th = e.target.closest && e.target.closest('.thing'), ti = e.target.closest && e.target.closest('.tile');
  if (th && th._t) { const t = th._t; drag = { kind: 'table', thing: t, id: t.id, px: e.pointerId, sx: e.clientX, sy: e.clientY, ox: R.left + t.x - e.clientX, oy: R.top + t.y - e.clientY, touch: e.pointerType !== 'mouse', on: false }; try { th.setPointerCapture(e.pointerId); } catch (x) {} }
  else if (ti) drag = { kind: 'shelf', thing: null, id: ti._id, tile: ti, px: e.pointerId, sx: e.clientX, sy: e.clientY, ox: 0, oy: 0, touch: e.pointerType !== 'mouse', on: false };
}
function lift(e) {
  const d = drag; d.on = true; d.t0 = performance.now(); document.body.classList.add('carry');
  if (d.kind === 'shelf') { d.thing = addThing(d.id, 0, 0); d.fromShelf = true; }
  if (sel) select(null); d.thing.el.classList.add('held'); d.thing.el.classList.remove('go', 'born', 'in'); markTried(d.id); SND.pick();
}
function move(e) {
  const d = drag; if (!d || e.pointerId !== d.px) return;
  const mx = e.clientX - d.sx, my = e.clientY - d.sy;
  if (!d.on) {
    if (Math.hypot(mx, my) < (d.touch ? 9 : 5)) return;
    if (d.kind === 'shelf' && d.touch) { const side = grid.scrollWidth > grid.clientWidth + 2 && getComputedStyle(grid).overflowX !== 'hidden'; if (side ? Math.abs(mx) > Math.abs(my) : Math.abs(my) > Math.abs(mx)) return; }   // that was the shelf being scrolled
    lift(e);
  }
  e.preventDefault();
  d.x = e.clientX; d.y = e.clientY; if (!d.raf) d.raf = requestAnimationFrame(follow);
}
function follow() {
  const d = drag; if (!d || !d.on) return; d.raf = 0;
  const q = Math.min(1, (performance.now() - d.t0) / 110), up = d.touch ? SZ * .78 * q : 0, x = d.x + d.ox * (d.touch ? 1 - q : 1), y = d.y + d.oy * (d.touch ? 1 - q : 1) - up, t = d.thing;      // a finger never hides what it holds
  t.x = x - R.left; t.y = y - R.top; t.el.style.transform = `translate(${x}px,${y}px)`;
  const home = inShelf(d.x, d.y); let best = null, bd = SZ * .74; if (!home) things.forEach(o => { if (o === t || o.el.classList.contains('wait')) return; let k = Math.hypot(o.x - t.x, o.y - t.y); if (d.touch) k = Math.min(k, 8 + Math.hypot(o.x - d.x + R.left, o.y - d.y + R.top)); if (k < bd) { bd = k; best = o; } });
  if (best !== d.near) { if (d.near) d.near.el.classList.remove('near'); d.near = best; if (best) best.el.classList.add('near'); }
  let msg = ''; if (best) { const k = key(t.id, best.id); msg = made.has(k) ? T(by[mix(t.id, best.id)].name) : bad.has(k) ? T('Already tried') : ''; } else if (home && !d.fromShelf) msg = T('Put away');
  tip.hidden = !msg; if (msg) { tip.textContent = msg; tip.style.transform = `translate(-50%,-50%) translate(${Math.max(70, Math.min(innerWidth - 70, x))}px,${y - SZ * .78}px)`; }
  if (q < 1) d.raf = requestAnimationFrame(follow);
}
function endDrag() { const d = drag; drag = null; if (d.raf) cancelAnimationFrame(d.raf); document.body.classList.remove('carry'); tip.hidden = true; if (d.near) d.near.el.classList.remove('near'); if (d.thing) d.thing.el.classList.remove('held'); markTried(sel ? sel.id : null); return d; }
function up(e) {
  const d0 = drag; if (!d0 || e.pointerId !== d0.px) return;
  if (d0.on) { d0.x = e.clientX; d0.y = e.clientY; d0.t0 = -1e9; if (d0.raf) cancelAnimationFrame(d0.raf); follow(); }
  const near = d0.near, d = endDrag();
  if (!d.on) { if (d.kind === 'table') tapThing(d.thing); else if (e.target.closest && (e.target.closest('.tile') === d.tile)) tapTile(d.id); return; }
  const t = d.thing; if (d.fromShelf) seenTile(d.id);
  if (inShelf(d.x, d.y)) { drop(t); SND.put(); return; }
  if (near) { combine(t, near); return; }
  setPos(t, t.x, t.y, true); if (things.indexOf(t) >= 0) { things.splice(things.indexOf(t), 1); things.push(t); } SND.put(); showEmpty(); save();
}
function cancel(e) { if (!drag || (e && e.pointerId !== drag.px)) return; const d = endDrag(); if (d.on) { if (d.fromShelf) drop(d.thing); else setPos(d.thing, d.thing.x, d.thing.y, true); } }
function seenTile(id) { if (fresh1.delete(id)) { const b = tiles.get(id); if (b) b.classList.remove('fresh'); } }
function tapThing(t) {
  const now = performance.now(), twice = lastTap.thing === t && now - lastTap.t < 340; lastTap = { t: now, thing: twice ? null : t };
  if (twice) { select(null); const c = addThing(t.id, t.x, t.y, 'in'), [x, y] = nearSpot(t); setPos(c, x, y, true); SND.pop(2); save(); return; }
  if (sel && sel !== t) { const s = sel; select(null); combine(s, t); return; }
  if (sel === t) { select(null); return; }
  select(t); SND.pick();
}
function nearSpot(t) { const g = SZ * 1.22; for (const [x, y] of [[g, 0], [-g, 0], [0, g * 1.1], [0, -g * 1.1], [g, g], [-g, g], [g, -g], [-g, -g]]) { const a = t.x + x, b = t.y + y; if (Math.abs(clampX(a) - a) < 1 && Math.abs(clampY(b) - b) < 1 && things.every(o => o === t || Math.hypot(o.x - a, o.y - b) > SZ * .95)) return [a, b]; } return freeSpot(); }
function tapTile(id) {
  seenTile(id);
  if (sel) { const s = sel, from = nearSpot(s), t = addThing(id, from[0], from[1], 'in'); combine(t, s, true); if (things.includes(s)) select(s); return; }
  const [x, y] = freeSpot(), t = addThing(id, x, y, 'in'); SND.put(); select(t); showEmpty(); save();
}
document.addEventListener('pointerdown', down); document.addEventListener('pointermove', move, { passive: false }); document.addEventListener('pointerup', up); document.addEventListener('pointercancel', cancel);
addEventListener('blur', () => cancel());
document.addEventListener('dragstart', e => e.preventDefault()); document.addEventListener('contextmenu', e => { if (e.target.closest('.thing,.tile,#table')) e.preventDefault(); });
table.addEventListener('pointerdown', e => { if (!e.target.closest('#news')) select(null); });
grid.addEventListener('click', e => { const b = e.target.closest('.tile'); if (b && e.detail === 0) tapTile(b._id); });      // Enter or Space on a shelf thing
layer.addEventListener('keydown', e => { const t = e.target._t; if (!t) return; if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); tapThing(t); } else if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); drop(t); SND.put(); } });

/* ---------- the first minute ---------- */
let handOn = false, sayT = 0;
function say(en, ms) { const q = $('say'); clearTimeout(sayT); q.hidden = !en; if (en) { q.textContent = en; if (ms) sayT = setTimeout(() => { q.hidden = true; }, ms); } }
function placeHand() { const a = things.find(t => t.id === 'fire'), b = things.find(t => t.id === 'water'), h = $('hand'); if (!a || !b) { stopCoach(); return; } [['--ax', a.x + R.left], ['--ay', a.y + R.top + 8], ['--bx', b.x + R.left], ['--by', b.y + R.top + 8]].forEach(([k, v]) => h.style.setProperty(k, v + 'px')); }
function coach1() {
  const g = Math.min(R.width * .24, 150), y = R.height * .54; addThing('water', R.width / 2 - g, y, 'in'); addThing('fire', R.width / 2 + g, y, 'in');
  const h = $('hand'); if (!h._drawn) { h._drawn = 1; const q = CLAY.custom(152, ({ P, l, r, e }) => { P('tan', r(52, 76, 50, 36, 14), l([[32, 14], [34, 66]], 17), l([[50, 52], [50, 70]], 16), l([[64, 56], [63, 72]], 15), l([[76, 62], [74, 76]], 13), l([[20, 62], [38, 78]], 15)); P('white', r(54, 96, 46, 12, 4)); }); h.width = h.height = 152; h.getContext('2d').drawImage(q, 0, 0); }
  say('Drag Fire onto Water.'); handOn = true; h.hidden = false; placeHand();
}
function stopCoach() { handOn = false; $('hand').hidden = true; if (S.coach >= 2) say(null); document.body.classList.remove('nudge'); }
function coach2() { say('Now tap two things on the shelf, or drag them over.', 14000); document.body.classList.add('nudge'); setTimeout(() => document.body.classList.remove('nudge'), 6000); }

/* ---------- windows ---------- */
const stack = [];
function open(id) { cancel(); const m = $(id); if (stack.some(s => s.m === m)) return; stack.push({ m, back: document.activeElement }); document.body.append(m); m.hidden = false; const f = m.querySelector('[data-close],button'); if (f) f.focus({ preventScroll: true }); }
function close() { const s = stack.pop(); if (!s) return; s.m.hidden = true; if (s.back && s.back.isConnected && s.back !== document.body) s.back.focus({ preventScroll: true }); }
document.addEventListener('click', e => { if (e.target.closest('[data-close]') || (stack.length && e.target === stack[stack.length - 1].m && e.target.id !== 'wipe')) close(); });
document.addEventListener('keydown', e => { if (e.key !== 'Tab' || !stack.length) return; const f = [...stack[stack.length - 1].m.querySelectorAll('button,a[href],input,select')].filter(q => q.offsetParent && !q.disabled); if (!f.length) return; const i = f.indexOf(document.activeElement); if (e.shiftKey ? i <= 0 : i === f.length - 1 || i < 0) { e.preventDefault(); f[e.shiftKey ? f.length - 1 : 0].focus(); } });
function bookTile(it) {
  const has = found.has(it.id), b = el(has ? 'button' : 'div', 'bt' + (has ? live.get(it.id) ? '' : ' done' : ' q')); if (!has) { b.textContent = '?'; return b; }
  b.type = 'button'; b.append(pic(it.id, 60), el('span', '', it.name)); b.onclick = () => showOne(it.id); return b;
}
function showBook() {
  refreshLive(); $('bookN').textContent = T('{a} of {b}', { a: found.size, b: ALL });
  $('bookIn').replaceChildren(...GROUPS.flatMap(([g, n]) => { const l = items.filter(i => i.group === g), h = el('h3'), c = el('small', '', l.filter(i => found.has(i.id)).length + '/' + l.length), r = el('div', 'shelfrow'); h.append(el('span', '', n), c); r.append(...l.map(bookTile)); return [h, r]; }));
  open('book'); $('bookIn').scrollTop = 0;
}
function pairRow(a, b, res) { const r = el('span', 'pair'), put = i => { const q = pic(i, 34, null, true); r.append(q, el('span', '', by[i].name)); }; put(a); r.append(el('i', '', '+')); put(b); if (res) { r.append(el('i', '', '=')); put(res); } return r; }
function showOne(id) {
  const it = by[id], box = $('oneIn'), out = [], big = el('div', 'big'), known = it.ways.filter(w => made.has(key(w[0], w[1]))), left = it.ways.length - known.length, makes = it.uses.filter(u => made.has(key(u[0], u[1])) && u[2] !== id), more = it.uses.filter(u => !found.has(u[2])).length;
  $('oneName').textContent = it.name; big.append(pic(id, 112, null, true), el('p', '', it.about)); out.push(big);
  const sec = (title, rows, note) => { out.push(el('h4', '', title)); if (rows.length) { const r = el('div', 'rows'); r.append(...rows); out.push(r); } if (note) { const p = el('p', '', note); if (rows.length) p.style.marginTop = '8px'; out.push(p); } };
  if (START.includes(id)) sec('Made from', known.map(w => pairRow(w[0], w[1])), 'You start with this one.');
  else sec('Made from', known.map(w => pairRow(w[0], w[1])), left ? left === 1 ? '1 more way to find.' : T('{n} more ways to find.', { n: left }) : 'You found every way.');
  sec('Makes', makes.map(u => pairRow(u[0], u[1], u[2])), more ? makes.length ? 'And something you have not found yet.' : 'Something you have not found yet.' : 'Nothing new left to make with it.');
  const acts = el('div', 'acts'), b = el('button', 'btn primary', 'Put it on the table'); b.type = 'button'; b.onclick = () => { while (stack.length) close(); select(null); tapTile(id); }; acts.append(b); out.push(acts);
  box.replaceChildren(...out); open('one'); box.scrollTop = 0;
}

/* ---------- buttons, keys, sound, language ---------- */
function setSound(v) { SND.on = v; store.set('smooshery:mute', v ? '0' : '1'); $('soundRow').setAttribute('aria-checked', String(v)); if (v) SND.pick(); }
function clearTable() { if (!things.length) return; [...things].forEach(t => drop(t)); SND.put(); }
const KB = Keybinds.create({ game: 'smooshery', actions: [{ id: 'hint', label: 'Hint', keys: ['KeyH'] }, { id: 'book', label: 'The book', keys: ['KeyB'] }, { id: 'find', label: 'Search the shelf', keys: ['Slash'] }, { id: 'clear', label: 'Clear the table', keys: ['KeyC'] }, { id: 'mute', label: 'Sound on / off', keys: ['KeyM'] }, { id: 'menu', label: 'Menu, how to play', keys: ['Escape'], fixed: true }], classes: { button: 'btn', primary: 'btn primary' } });
addEventListener('keydown', e => {
  if (KB.busy() || e.ctrlKey || e.metaKey || e.altKey) return;
  const typing = e.target === $('q');
  if (e.code === 'Escape') { if (stack.length) close(); else if (typing && $('q').value) { $('q').value = query = ''; refresh(); } else if (typing) $('q').blur(); else if (sel) select(null); else open('menu'); e.preventDefault(); return; }
  if (typing || e.repeat) return;
  if (KB.is('mute', e.code)) { setSound(!SND.on); return; }
  if (KB.is('book', e.code)) { e.preventDefault(); if (stack.length) { if (stack[0].m.id === 'book') while (stack.length) close(); } else showBook(); return; }
  if (stack.length) return;
  if (KB.is('hint', e.code)) hint(); else if (KB.is('clear', e.code)) clearTable(); else if (KB.is('find', e.code)) { e.preventDefault(); $('q').focus(); $('q').select(); }
});
$('q').addEventListener('input', e => { query = e.target.value; refresh(); });
$('q').addEventListener('keydown', e => { if (e.key !== 'Enter') return; e.preventDefault(); const b = grid.querySelector('.tile'); if (b && query.trim()) { tapTile(b._id); $('q').select(); } });
$('sortBtn').onclick = () => { S.sort = S.sort === 'az' ? 'new' : 'az'; refresh(); grid.scrollTop = grid.scrollLeft = 0; save(); };
$('hintBtn').onclick = hint; $('clearBtn').onclick = clearTable; $('bookBtn').onclick = showBook; $('menuBtn').onclick = () => open('menu'); $('keysRow').onclick = () => KB.open(); $('wipeRow').onclick = () => open('wipe');
$('soundRow').onclick = () => setSound(!SND.on); $('news').onclick = () => { $('news').hidden = true; if (newsId) showOne(newsId); };
$('wipeYes').onclick = () => { while (stack.length) close(); FX.clear(); [...things].forEach(t => drop(t, true)); S = fresh(); made = new Set(); bad = new Set(); found = new Set(S.found); fresh1.clear(); group = 'all'; query = ''; $('q').value = ''; $('news').hidden = true; refresh(); coach1(); showEmpty(); saveNow(); };
document.addEventListener('backroom:lang', () => { refresh(); drawLogo(); });
document.addEventListener('visibilitychange', () => { if (document.hidden) { cancel(); FX.clear(); saveNow(); } else clock = performance.now(); });
addEventListener('pagehide', () => { if (saveT) saveNow(); });
let sizeT = 0; const resized = () => { cancelAnimationFrame(sizeT); sizeT = requestAnimationFrame(measure); }; addEventListener('resize', resized); new ResizeObserver(resized).observe(table);

function drawLogo() {            // the name in clay, its two o's being smooshed
  const h = $('logo'), face = '400 92px "Bagel Fat One"'; if (!document.fonts || !document.fonts.load) return;
  document.fonts.load(face, 'Smoshery').then(f => { if (!f.length || h.querySelector('canvas')) return; const cols = ['cream', 'cream', 'coral', 'amber', 'cream', 'cream', 'cream', 'cream', 'cream'];
    h.replaceChildren(...[...'Smooshery'].map((ch, i) => { const q = CLAY.custom(128, ({ P, shape }) => P(cols[i], shape(g => { g.font = face; g.textAlign = 'center'; g.fillText(ch, 50, 78); }, 17))); q.setAttribute('aria-hidden', 'true'); g1.font = face; q.style.setProperty('--w', (g1.measureText(ch).width / 92).toFixed(3)); return q; }));
  }).catch(() => {});
}
const g1 = document.createElement('canvas').getContext('2d');

/* ---------- start ---------- */
try { if (window.top !== window) document.body.classList.add('framed'); } catch (e) { document.body.classList.add('framed'); }
load(); SND.on = store.get('smooshery:mute') !== '1'; $('soundRow').setAttribute('aria-checked', String(SND.on)); measure();
document.querySelectorAll('canvas[data-pic]').forEach(q => { q._want = [q.dataset.pic, +q.dataset.w]; seen.observe(q); });
S.table.forEach(o => addThing(o.id, o.fx * R.width, o.fy * R.height)); S.table = [];
refresh(); drawLogo(); if (S.coach === 0) { [...things].forEach(t => drop(t, true)); coach1(); } showEmpty(); saveNow();
if (TEST) window.__smoosh = { get S() { return S; }, get found() { return found; }, get made() { return made; }, get bad() { return bad; }, get things() { return things; }, get sel() { return sel; }, combine, addThing, drop, refresh, hint, tick, saveNow, showOne, showBook, discovered, learn(ids) { ids.forEach(i => { if (!found.has(i)) { found.add(i); S.found.push(i); } }); S.coach = 9; stopCoach(); refresh(); save(); } };
})();
