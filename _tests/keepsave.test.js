// The same game in two tabs: the one used last is the only one that saves, and an older one opens again from the newer save.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), vm = require('node:vm'), fs = require('node:fs'), path = require('node:path');
const { src } = require('./lib.js');
const CODE = src('keepsave.js');

// one browser: tabs share its storage. put: another page that has no guard, such as the Back Room bringing an account's saves in
function browser(first, o) {
  const str = v => (typeof v === 'string' ? v : JSON.stringify(v)), mem = new Map(Object.entries(first || {}).map(([k, v]) => [k, str(v)])); let now = 1000;
  return {
    raw: k => mem.get(k), get: k => (mem.has(k) ? JSON.parse(mem.get(k)) : null), put: (k, v) => mem.set(k, str(v)), keys: () => [...mem.keys()],
    tab(game, hidden, x = {}) {   // x: framed, slow (how long ago the page started when the guard comes in), session (what this very tab kept from its last page)
      const on = {}, me = { reloads: 0, session: x.session || new Map() }, listen = (n, f) => (on[n] = on[n] || []).push(f);
      class Storage {
        constructor(m, full) { this.m = m; this.full = full; }
        getItem(k) { return this.m.has(k) ? this.m.get(k) : null; } setItem(k, v) { if (this.full && !this.m.has(k)) throw new Error('full'); this.m.set(String(k), String(v)); } removeItem(k) { this.m.delete(k); }
        key(i) { return [...this.m.keys()][i] ?? null; } get length() { return this.m.size; }
      }
      const L = new Storage(mem, o && o.full), document = { visibilityState: hidden ? 'hidden' : 'visible', addEventListener: listen };
      const w = { Storage, localStorage: L, sessionStorage: new Storage(me.session), document, addEventListener: listen, location: { pathname: '/x/' + (game || 'halfsky') + '/', reload() { me.reloads++; } }, Date: { now: () => ++now }, performance: { now: () => x.slow || 0 } };
      w.window = w; w.top = x.framed ? {} : w; vm.runInNewContext(CODE, w); const fire = n => (on[n] || []).forEach(f => f({}));
      return Object.assign(me, { save: (k, v) => L.setItem(k, str(v)), drop: k => L.removeItem(k), touch: () => fire('pointerdown'), focus: () => fire('focus'), close: () => fire('pagehide'), show: v => { document.visibilityState = v ? 'visible' : 'hidden'; fire('visibilitychange'); } });
    }
  };
}
const K = 'halfsky:save';

test('one tab: every value goes in exactly as the game wrote it, and nothing ever opens again', () => {
  const B = browser({ [K]: { best: [90] } }), t = B.tab();
  for (const v of ['{"best":[95]}', '{"best":[0]}', 'not json', '']) { t.save(K, v); assert.equal(B.raw(K), v); t.touch(); t.show(false); t.save(K, v + ' '); t.show(true); t.focus(); assert.equal(B.raw(K), v + ' '); }
  t.drop(K); assert.equal(B.raw(K), undefined); t.focus(); t.save('some:thing', 'x'); assert.equal(B.raw('some:thing'), 'x'); assert.equal(t.reloads, 0);
});
test('an old tab that saves on a timer, clears its save or closes never touches what a newer tab earned', () => {
  const B = browser({ [K]: { best: [1] } }), old = B.tab(); old.show(false); const neu = B.tab(); neu.save(K, { best: [1, 2, 3] });
  old.save(K, { best: [1] }); old.drop(K); assert.deepEqual(B.get(K), { best: [1, 2, 3] }); assert.equal(neu.reloads, 0);
});
test('coming back to the old tab opens it again from the newer save, once, and until then it still can\'t save', () => {
  const B = browser({ [K]: { best: [1] } }), old = B.tab(); old.show(false); const neu = B.tab(); neu.save(K, { best: [9] }); neu.show(false);
  old.show(true); old.focus(); old.touch(); assert.equal(old.reloads, 1); old.save(K, { best: [1] }); assert.deepEqual(B.get(K), { best: [9] });
  const again = B.tab(); again.save(K, { best: [10] }); assert.deepEqual(B.get(K), { best: [10] }); neu.save(K, { best: [9] }); assert.deepEqual(B.get(K), { best: [10] });
});
test('coming back when the other tab saved nothing goes straight on, and this tab saves again', () => {
  const B = browser({ [K]: { best: [1] } }), old = B.tab(); old.show(false); const neu = B.tab(); neu.show(false);
  old.save(K, { best: [1, 5] }); assert.deepEqual(B.get(K), { best: [1] });   // a match that ends in the background
  old.show(true); assert.equal(old.reloads, 0); assert.deepEqual(B.get(K), { best: [1, 5] }); old.save(K, { best: [2] }); assert.deepEqual(B.get(K), { best: [2] });
  neu.show(true); assert.equal(neu.reloads, 1);
});
test('a slow page: what another tab saved while this one was still loading counts, but not what this very tab saved as it closed', () => {
  const B = browser({ [K]: { best: [1] } }), front = B.tab(); front.save(K, { best: [4] }); const slow = B.tab('halfsky', false, { slow: 50 }); assert.equal(slow.reloads, 1); slow.save(K, { best: [1] }); front.save(K, { best: [5] }); assert.deepEqual(B.get(K), { best: [4] });
  slow.close(); const again = B.tab('halfsky', false, { slow: 50, session: slow.session }); assert.equal(again.reloads, 0); again.save(K, { best: [6] });
  again.close(); assert.equal(B.tab('halfsky', false, { slow: 50, session: again.session }).reloads, 0);
  const D = browser({ [K]: { best: [1] } }), first = D.tab(); first.save(K, { best: [8] }); assert.equal(D.tab('halfsky', false, { slow: 50, session: new Map(first.session) }).reloads, 1);   // a duplicated tab
  assert.equal(B.tab('halfsky').reloads, 0);
});
test('two windows side by side: a tap in the other one is enough', () => {
  const B = browser({ [K]: { best: [1] } }), left = B.tab(), right = B.tab(); right.save(K, { best: [5] });
  left.touch(); assert.equal(left.reloads, 1); right.touch(); right.save(K, { best: [6] }); assert.deepEqual([right.reloads, B.get(K)], [0, { best: [6] }]);
});
test('a tab opened in the background waits for the player before it saves', () => {
  const B = browser({ [K]: { best: [1] } }), front = B.tab(), behind = B.tab('halfsky', true);
  behind.save(K, { best: [0] }); front.save(K, { best: [2] }); assert.deepEqual(B.get(K), { best: [2] }); behind.show(true); assert.equal(behind.reloads, 1);
  const C = browser({}), first = C.tab('halfsky', true); first.save(K, { best: [3] }); assert.deepEqual(C.get(K), { best: [3] });
});
test('an account\'s saves that come in from the Back Room stay, whatever the game left open does', () => {
  const B = browser({ [K]: { best: [1] } }), t = B.tab(); t.show(false); B.put(K, { best: [7, 7] }); t.save(K, { best: [1] }); assert.deepEqual(B.get(K), { best: [7, 7] });
  t.show(true); assert.equal(t.reloads, 1);
});
test('a game in the Back Room\'s page is never opened again by what that page stores, such as a party putting a name back, only by another tab', () => {
  const B = browser({ 'spire:name': 'Bob', 'spire:profile': { coins: 1 } }), t = B.tab('spire', false, { framed: true }); B.put('spire:name', 'Ann'); B.put('spire:profile', { coins: 5 }); t.focus(); t.touch(); assert.equal(t.reloads, 0);
  const u = B.tab('spire'); u.save('spire:profile', { coins: 9 }); t.focus(); assert.equal(t.reloads, 1);
  const C = browser({ 'spire:name': 'Bob' }), a = C.tab('spire'); C.put('spire:name', 'Ann'); a.focus(); assert.equal(a.reloads, 0);
});
test('Warzone and Ironveil share a save, so they count as one game', () => {
  const B = browser({ 'ironveil:save': { n: 1 } }), war = B.tab('warzone'), iron = B.tab('ironveil'); iron.save('ironveil:save', { n: 2 }); war.save('ironveil:save', { n: 1 }); assert.equal(B.get('ironveil:save').n, 2); war.focus(); assert.equal(war.reloads, 1);
});
test('another game, a page that isn\'t a game and the preview switch have nothing to do with it', () => {
  const B = browser({ 'g48:game': { s: 1 } }), g = B.tab('2048'), h = B.tab('halfsky'); g.save('g48:game', { s: 2 }); h.save(K, { best: [1] }); g.show(true); h.show(true); assert.deepEqual([g.reloads, h.reloads], [0, 0]);
  B.put('g48:preview', '1'); g.focus(); assert.equal(g.reloads, 0);
  const p = B.tab('some-page'); p.save('g48:game', { s: 3 }); assert.equal(B.get('g48:game').s, 3); assert.ok(!B.keys().some(k => /some-page/.test(k)));
});
test('full or blocked storage: every tab saves as it did before', () => {
  const B = browser({ [K]: { best: [1] } }, { full: true }), a = B.tab(), b = B.tab(); b.save(K, { best: [2] }); a.save(K, { best: [3] }); assert.deepEqual(B.get(K), { best: [3] });
  const w = { document: { addEventListener() {} }, addEventListener() {}, location: { pathname: '/x/halfsky/' } }; w.window = w; Object.defineProperty(w, 'localStorage', { get() { throw new Error('Access is denied'); } }); vm.runInNewContext(CODE, w);
});
test('every game in the list loads it, and really keeps its save under that name', () => {
  const at = path.join(__dirname, '..', 'e63334287a3deaa3'), w = { location: { pathname: '/x/halfsky/' }, document: { addEventListener() {} }, addEventListener() {}, Storage: class { getItem() { return null; } setItem() {} } }; w.window = w; w.localStorage = new w.Storage(); w.top = w; vm.runInNewContext(CODE, w);
  assert.match(src('stats.js'), /keepsave\.js/);
  for (const [g, name] of Object.entries(w.BackRoomKeep.games)) {
    if (g === 'warzone') continue;   // runs Ironveil's page
    const page = src(g + '/index.html'), js = [page].concat(['', 'js'].flatMap(d => { const p = path.join(at, g, d); return fs.existsSync(p) ? fs.readdirSync(p).filter(f => f.endsWith('.js')).map(f => fs.readFileSync(path.join(p, f), 'utf8')) : []; })).join('\n');
    assert.match(page, /(keepsave|stats)\.js/, g); if (g !== 'quizstream' && g !== 'ninefold') assert.ok(js.includes("'" + name) || js.includes('"' + name) || js.includes('`' + name), g + ' has no key that starts ' + name);
  }
});
test('Dark Splash: items packed for a run that never got to end go back on the shelf, once', () => {
  const page = src('hush-pools/index.html'), a = page.indexOf("let SAVE = cleanSave("), z = page.indexOf('\n', page.indexOf("json(store.get('hushpools:packed'))", a)), mem = { 'hushpools:packed': '[6,1,0,2,0]' };
  const open = () => { const w = { cleanSave: s => s || { own: { bottle: 1, flare: 2 } }, json: s => (s ? JSON.parse(s) : null), store: { get: k => mem[k], set: (k, v) => { mem[k] = v; } }, ITEMS: ['pebble', 'bottle', 'toy', 'flare', 'rope'], CARRY_MAX: 3, clamp: (v, lo, hi) => Math.min(hi, Math.max(lo, v)) }; vm.runInNewContext(page.slice(a, z).replace('let SAVE', 'var SAVE'), w); return JSON.stringify(w.SAVE.own); };
  assert.equal(open(), '{"bottle":2,"flare":3,"toy":0,"rope":0}'); assert.equal(open(), '{"bottle":2,"flare":3,"toy":0,"rope":0}');
  assert.match(page, /const left = packLeft\(\); if \(left\.join\(\) !== G\.packed\.now\) \{ G\.packed\.now = left\.join\(\); notePacked\(left\); \}/); assert.match(page, /if \(G\.packed\.g >= 0\) notePacked\(null\);/);
});
// the real editor code of Quizstream on a page made of plain objects; what is typed is [title, seconds, rows]
function quiz(mem) {
  const page = src('quizstream/index.html'), cut = (a, z) => { const i = page.indexOf(a), j = page.indexOf(z, i); assert.ok(i > 0 && j > i, a); return page.slice(i, j); }, els = {};
  const w = { ls: { get: (k, d) => (k in mem ? JSON.parse(mem[k]) : d), set: (k, v) => { mem[k] = JSON.stringify(v); } }, $: id => (els[id] = els[id] || { hidden: false }), tidy: s => String(s).trim(), esc: String, screen_: ['', 20, [], ''], MAX_Q: 99 };
  vm.runInNewContext([cut("let mine=ls.get('sets',[])", "$('sets').addEventListener").replace('let mine', 'var mine').replace('let shown', 'var shown'), cut('let editing=null', '\n').replace('let editing', 'var editing'), cut('function keepDraft(){', "$('qs').addEventListener"), cut('function holdTyped(){', "addEventListener('pagehide'"),
    'function typed(){return JSON.stringify(screen_)} function readEditor(){let bad=0;const q=[];for(const [t,...a] of screen_[2]){if(t&&a[0]&&a[1])q.push({q:t,a});else if(t||a[0])bad++}return {title:screen_[0],secs:screen_[1],q,bad}}',
    cut('function openEditor(s){', '// what is on screen').replace(/\$\('setTitle'\)\.value=String[\s\S]*?opened=d\?'':typed\(\);/, "screen_=[v.title||'',v.secs||20,rows.map(r=>[r.q,...r.a]),(d&&d.paste)||''];opened=d?'':typed();").replace(/\$\('share'\)[\s\S]*?view\('vEdit'\);/, '')].join('\n'), w);
  w.drawSets(); return { w, edit: i => w.openEditor(w.shown[i]), fresh: () => w.openEditor(null), type: (t, rows, paste) => { w.screen_ = [t, 20, rows, paste || '']; }, back: () => { if (w.keepDraft().bad) w.holdTyped(); else w.endDraft(w.editing.id); w.drawSets(); }, close: () => w.holdTyped() };
}
test('Quizstream: what was typed is kept when the page closes, half questions included, and Edit brings it back', () => {
  const A = ['One?', 'yes', 'no'], Z = ['Two?', 'yes', 'no'], HALF = ['Three?', ''], mem = {}, sets = () => JSON.parse(mem.sets || '[]').map(s => s.title + ':' + s.q.length), drafts = () => JSON.parse(mem.drafts || '[]').map(d => d.title + ':' + d.rows.length);
  let t = quiz(mem); t.fresh(); t.type('A', [A, HALF]); t.close(); assert.deepEqual([sets(), drafts()], [[], ['A:2']]);
  t = quiz(mem); t.edit(0); assert.equal(t.w.screen_[2].length, 2); t.back(); assert.deepEqual([sets(), drafts()], [['A:1'], ['A:2']]); t.edit(0); assert.equal(t.w.screen_[2].length, 2); t.type('A', [A, Z]); t.back(); assert.deepEqual([sets(), drafts()], [['A:2'], []]);
  t.edit(0); t.close(); assert.deepEqual(drafts(), []);   // only looked at
  t.edit(0); t.type('A', [A, Z], 'Pasted?\nYes\nNo'); t.close(); t = quiz(mem); t.edit(0); assert.equal(t.w.screen_[3], 'Pasted?\nYes\nNo'); t.type('A', [A, Z]); t.back(); assert.deepEqual(drafts(), []);
  for (const n of [1, 2]) { t.fresh(); t.type('', [HALF]); t.back(); } t = quiz(mem); assert.deepEqual(Array.from(t.w.shown, s => s.title + ':' + s.q.length), [':0', ':0', 'A:2']);   // untitled ones can all be found again
});

// a page whose storage has room for so many letters (or none at all: blocked), with its timers run by hand
function small(room, lang, first) {
  const mem = new Map(Object.entries(first || {})), shown = [], jobs = []; let left = room;
  class Storage {
    getItem(k) { return mem.has(k) ? mem.get(k) : null; } removeItem(k) { mem.delete(k); } key(i) { return [...mem.keys()][i] ?? null; } get length() { return mem.size; }
    setItem(k, v) { v = String(v); let n = v.length; for (const [a, b] of mem) if (a !== k) n += b.length; if (n > left) throw new Error('QuotaExceededError'); mem.set(k, v); }
  }
  const el = () => ({ style: {}, setAttribute() {}, remove() { shown.pop(); } }), L = new Storage();
  const w = { Storage, setTimeout: f => jobs.push(f), document: { visibilityState: 'visible', addEventListener() {}, createElement: el, body: { appendChild: e => shown.push(e.textContent) } }, addEventListener() {}, location: { pathname: '/x/spire/', reload() {} }, performance: { now: () => 0 }, BackRoomLang: lang };
  Object.defineProperty(w, 'localStorage', { get() { if (room < 0) throw new Error('SecurityError'); return L; } });
  w.window = w; w.top = w; vm.runInNewContext(CODE, w);
  return { mem, shown, save: (k, v) => { try { L.setItem(k, v); return true; } catch (e) { return false; } }, wait: () => jobs.splice(0).forEach(f => f()), more: n => { left = n; }, again: () => vm.runInNewContext(CODE, w) };
}
test('a save that does not go through is said once, and one that does never is', () => {
  const ok = small(500); for (let i = 0; i < 9; i++) assert.ok(ok.save('spire:save', 'x'.repeat(40 * i))); ok.wait(); assert.deepEqual(ok.shown, []);
  const p = small(200); assert.ok(p.save('spire:save', 'x'.repeat(50))); assert.equal(p.save('spire:save', 'x'.repeat(900)), false); assert.deepEqual(p.shown, []);   // the game is told, as before
  p.wait(); assert.equal(p.shown.length, 1); assert.match(p.shown[0], /isn't being saved: this browser's storage is full/); assert.equal(p.mem.get('spire:save'), 'x'.repeat(50));
  p.wait(); assert.deepEqual(p.shown, []); p.save('spire:save', 'x'.repeat(901)); p.wait(); assert.deepEqual(p.shown, []);   // gone after its time, and not said again
});
test('no note when the game makes room and tries again, or for extras it does without', () => {
  const p = small(200); p.save('spire:save', 'y'.repeat(900)); p.more(2000); assert.ok(p.save('spire:save', 'y'.repeat(900))); p.wait(); assert.deepEqual(p.shown, []);
  p.more(1000); for (const k of ['spire:ghost:3', 'paddock:ghosts', 'spire:save:bak', 'news:cache', 'lbs:tab', 'backroom:tab:spire']) assert.equal(p.save(k, 'z'.repeat(5000)), false); p.wait(); assert.deepEqual(p.shown, []);
});
test('what the site\'s own scripts store never sets the note off, whichever script it is', () => {
  const dir = path.join(__dirname, '..', 'e63334287a3deaa3'), keys = [];
  for (const f of fs.readdirSync(dir).filter(f => /\.js$/.test(f) && !/test|^news|^keepsave/.test(f))) for (const m of fs.readFileSync(path.join(dir, f), 'utf8').matchAll(/(?:\b[A-Z][A-Z_]+\s*=\s*|setItem\()'([a-z][\w-]*:[\w:-]*)'/g)) keys.push([f, m[1]]);
  assert.ok(keys.length > 25 && keys.some(k => k[1] === 'avatar:seen:v1') && keys.some(k => k[1] === 'gameshop:v1'), keys.length + ' keys found');
  for (const [f, k] of keys) { const p = small(100); assert.equal(p.save(k, 'x'.repeat(900)), false); p.wait(); assert.deepEqual(p.shown, [], f + ': ' + k); }
  for (const k of ['spire:profile', 'rampline:slots', 'g48:game', 'daily:ninefold', 'sd:pstats', 'mine:v1']) { const p = small(100); p.save(k, 'x'.repeat(900)); p.wait(); assert.equal(p.shown.length, 1, k); }   // a game's own save does
});
test('a game that saves something new every moment gets the note too, and one that gets through in between does not', () => {
  const p = small(200); const tick = v => p.save('spire:save', v + 'x'.repeat(900));
  tick(1); tick(2); tick(3); p.wait(); assert.equal(p.shown.length, 1);   // the look that the first failed save set off
  const q = small(200); q.save('spire:save', 'a'.repeat(900)); q.save('spire:save', 'short'); q.wait(); assert.deepEqual(q.shown, []); assert.equal(q.mem.get('spire:save'), 'short');
  // nearly full from the start: the guard finds no room for its own note, but the game's save still goes in at the same size
  const n = small(120, null, { 'spire:save': 'x'.repeat(100), fill: 'x'.repeat(20) }); assert.ok(n.save('spire:save', 'y'.repeat(100))); n.wait(); assert.deepEqual(n.shown, []);
});
test('blocked storage is said as the game opens, in the player\'s language, and only once', () => {
  const p = small(-1); assert.match(p.shown[0], /blocking storage/); p.again(); assert.equal(p.shown.length, 1);
  let es = {}; assert.match(small(-1, { add: o => { es = o; }, t: s => es[s] || s }).shown[0], /este navegador bloquea/);
});
