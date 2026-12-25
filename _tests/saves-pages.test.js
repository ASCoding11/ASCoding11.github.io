// Saves that live in one page: Shell Crackers' rating, favourites, Docket's plan and Prompted's essays.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src, fn, line, clamp } = require('./lib.js');
const mem = o => ({ o, getItem: k => (k in o ? o[k] : null), setItem(k, v) { o[k] = String(v); }, removeItem(k) { delete o[k]; } });

// ---- Shell Crackers
const SC = 'shell-crackers/index.html', scCode = () => { const s = src(SC); return s.slice(s.indexOf('const RATING_START='), s.indexOf('// Opponents this match')).replace('let rank=', 'var rank='); };
async function shell({ local, account, uid, anon, failFirst, match }) {
  const m = { rank: local && JSON.stringify(local) }, db = { v: account }, later = []; let fails = failFirst ? 1 : 0;
  const play = new Function('store', 'renderRank', 'myName', 'myColor', 'clamp', 'withTimeout', 'setTimeout', 'firebase', 'Net',
    scCode() + ';return { sync: syncRank, match() { rank.r += 12; rank.g++; saveRank(); }, get: () => rank }')(
    { get: (k, d) => m[k] ?? d, set: (k, v) => { m[k] = v; } }, () => {}, 'x', '#fff', clamp, p => (fails-- > 0 ? Promise.reject(new Error('timeout')) : p), f => later.push(f),
    { auth: () => ({ currentUser: { isAnonymous: !!anon } }) }, { ready: true, uid, now: () => 1, db: { ref: () => ({ once: () => Promise.resolve({ val: () => db.v }), set: v => { db.v = v; return Promise.resolve(); } }) } });
  await play.sync(); if (match) play.match(); await 0; while (later.length) await later.shift()(); await new Promise(r => setImmediate(r));
  return { r: Math.round(play.get().r), g: play.get().g, account: db.v && [db.v.r, db.v.g] };
}
const A = 'GGGGGG', acc = { r: 1700, g: 150, wn: 70, pk: 1720 };
test('Shell Crackers: a rating that could not be read is not overwritten', async () => {
  assert.deepEqual((await shell({ account: acc, uid: A, failFirst: 1, match: 1 })).account, [1700, 150]);
  assert.deepEqual((await shell({ local: { uid: A, ...acc }, account: acc, uid: A, failFirst: 1, match: 1 })).account, [1712, 151]);   // the match still counts
});
test('Shell Crackers: a guest keeps their rating at sign-in, another account\'s is not copied', async () => {
  assert.deepEqual((await shell({ local: { uid: 'anon11', an: 1, r: 1600, g: 200, wn: 90, pk: 1620 }, account: { r: 1010, g: 2, wn: 1, pk: 1010 }, uid: A })).account, [1600, 200]);
  assert.deepEqual((await shell({ local: { uid: 'anon11', r: 1600, g: 20, wn: 9, pk: 1620 }, account: null, uid: A })).account, [1600, 20]);
  const b = await shell({ local: { uid: 'AAAAAA', an: 0, ...acc }, account: null, uid: 'BBBBBB' }); assert.deepEqual([b.r, b.account], [1000, null]);
  assert.deepEqual((await shell({ account: acc, uid: A, match: 1 })).account, [1712, 151]);   // the everyday case
});

// ---- favourites
test('Favourites: a damaged list is kept aside before the next star', () => {
  const ls = mem({ 'br:favs': '["coil","turf"' }), read = new Function('localStorage', 'KEY', 'ID_RE', fn('favorites.js', 'function read(') + ';return read')(ls, 'br:favs', /^[a-z0-9-]{1,48}$/);
  assert.deepEqual(read(), []); assert.equal(ls.o['br:favs:unread'], '["coil","turf"');
  ls.o['br:favs'] = '["coil"]'; assert.deepEqual(read(), ['coil']);
});

// ---- Docket
const D = '/docket/index.html';
const docket = ls => new Function('localStorage', 'KEY', 'toast', 'download', 'setTimeout', 'defaults', fn(D, 'function badKey(') + ';' + fn(D, 'function txt(') + ';' + fn(D, 'function tidy(') + ';' + fn(D, 'function load(') + ';return { load, tidy }')(
  ls, 'docket:v1', () => {}, () => {}, () => {}, () => ({ v: 1, tasks: [], events: [], calendars: [], activities: [], courses: {}, calib: {}, settings: { days: Array.from({ length: 7 }, () => ({})) } }));
test('Docket: one odd task never costs the rest of the plan', () => {
  const task = (id, x) => ({ id, title: 'Read ' + id, course: 'Math', due: 5, desc: 'd', ...x });
  const plan = { v: 1, tasks: [task('a'), task('b', { title: { toString: 1, valueOf: 1 }, course: 'constructor', desc: { x: 1 } }), task('c')], courses: {}, settings: {} };
  const out = docket(mem({ 'docket:v1': JSON.stringify(plan) })).load();
  assert.deepEqual(out.tasks.map(t => [t.id, t.title, t.course, t.desc]), [['a', 'Read a', 'Math', 'd'], ['b', 'Untitled', '', ''], ['c', 'Read c', 'Math', 'd']]);
});
test('Docket: a plan that can not be read is kept aside', () => {
  const ls = mem({ 'docket:v1': '{"v":1,"tasks":[{"id":"a"' }); assert.deepEqual(docket(ls).load().tasks, []); assert.equal(ls.o['docket:v1:unread'], '{"v":1,"tasks":[{"id":"a"');
});

// ---- Prompted: two tabs writing the same essay
const P = '/prompted/index.html';
function tab(ls) {
  const el = () => new Proxy({}, { get: () => '', set: () => true });
  return new Function('localStorage', 'KEY', 'MAX_VERSIONS', 'toast', 'download', 'setTimeout', '$', 'updateCount', 'renderVersions', 'tidy', 'defaults', 'cur', 'saveWarned', 'uid',
    line(P, 'let fixed = [];') + '\n' + line(P, 'let seen = null;') + '\n' + line(P, "let rev = '', from") + '\n' + ['read(', 'aside(', 'load('].map(f => fn(P, 'function ' + f)).join(';') + ';let S = load();' + ['save(', 'takeIn(', 'weave('].map(f => fn(P, 'function ' + f)).join(';') +
    ';return { open(i) { cur = S.essays[i || 0]; }, shut() { save(); cur = null; }, type(t) { cur.text = t; }, save, hear() { const n = localStorage.getItem(KEY); if (n !== seen && takeIn(n)) save(); }, get: i => S.essays[i || 0], S: () => S }')(
    ls, 'prompted:v1', 30, () => {}, () => {}, () => {}, el, () => {}, () => {}, x => (x && x.v === 1 ? x : null), () => ({ v: 1, schools: [], essays: [] }), null, false, () => 'r' + ++made);
}
let made = 0;
const work = (...texts) => JSON.stringify({ v: 1, schools: [{ id: 's', name: 'S' }], essays: texts.map((text, i) => ({ id: 'e' + i, schoolId: 's', text, notes: '', versions: [] })) });
test('Prompted: when two tabs write at the same moment, both texts are kept', () => {
  const ls = mem({ 'prompted:v1': JSON.stringify({ v: 1, schools: [{ id: 's' }], essays: [{ id: 'e', schoolId: 's', text: 'Start.', versions: [] }] }) });
  const a = tab(ls), b = tab(ls); a.open(); b.open(); a.type('Start. Words from the first tab.'); b.type('Start. Other words, second tab.');
  a.save(); b.save(); a.hear();
  const e = JSON.parse(ls.o['prompted:v1']).essays[0]; assert.equal(e.text, 'Start. Other words, second tab.');
  assert.deepEqual(e.versions.map(v => v.text), ['Start. Words from the first tab.']); assert.equal(a.get().text, e.text);
  b.type('Start. Other words, second tab. More.'); b.save(); assert.equal(JSON.parse(ls.o['prompted:v1']).essays[0].versions.length, 1);   // no pile of copies in ordinary typing
});
test('Prompted: two saves in the same instant, neither seeing the other, keep both texts', () => {
  const was = work('Start.'), ls = mem({ 'prompted:v1': was }), a = tab(ls), b = tab(ls); a.open(); b.open(); a.type('First tab.'); b.type('Second tab.');
  a.save(); ls.o['prompted:v1'] = was; b.save(); a.hear();   // b wrote over a's save without seeing it
  b.hear(); for (const t of [a, b]) { const e = t.get(); assert.deepEqual([e.text, ...e.versions.map(v => v.text)].sort(), ['First tab.', 'Second tab.']); }
});
test('Prompted: closing an essay in a tab that missed the news does not put the old draft back', () => {
  const ls = mem({ 'prompted:v1': work('Old draft.') }), a = tab(ls), b = tab(ls); a.open(); b.open();
  b.type('A whole new draft.'); b.get().notes = 'Ask Ms. Lee'; b.save(); a.shut();
  const e = JSON.parse(ls.o['prompted:v1']).essays[0]; assert.deepEqual([e.text, e.notes], ['A whole new draft.', 'Ask Ms. Lee']);
});
test('Prompted: what each tab adds or removes survives the other tab saving', () => {
  const ls = mem({ 'prompted:v1': work('One.', 'Two.', 'Three.') }), a = tab(ls), b = tab(ls); a.open(0);
  b.S().schools.push({ id: 't', name: 'T' }); b.S().essays.push({ id: 'new', schoolId: 't', text: 'New one.', versions: [] }); b.S().essays.splice(1, 1); b.save();
  a.type('One, longer.'); a.save();
  const o = JSON.parse(ls.o['prompted:v1']); assert.deepEqual(o.essays.map(e => e.text), ['One, longer.', 'Three.', 'New one.']); assert.deepEqual(o.schools.map(s => s.id), ['s', 't']);
  b.hear(); b.S().essays = b.S().essays.filter(e => e.id !== 'e0'); b.S().schools = []; b.save(); a.type('One, longer still.'); a.save();   // deleted there while it was open and being written here
  const p = JSON.parse(ls.o['prompted:v1']); assert.ok(p.essays.some(e => e.text === 'One, longer still.')); assert.ok(p.schools.some(s => s.id === 's'));
});
test('Prompted: a tab that still has everything never saves a nearly empty plan over a damaged one', () => {
  const ls = mem({ 'prompted:v1': work('One.', 'Two.', 'Three.') }), a = tab(ls); a.open(0); ls.o['prompted:v1'] = '{"v":1,"essays":[{"id"'; a.type('One more.'); a.save();
  assert.deepEqual(JSON.parse(ls.o['prompted:v1']).essays.map(e => e.text), ['One more.', 'Two.', 'Three.']); assert.equal(ls.o['prompted:v1:unread'], '{"v":1,"essays":[{"id"');
});
test('Prompted: erase everything also erases a copy that could not be read', () => assert.match(src(P), /case 'erase':[\s\S]{0,260}removeItem\(KEY \+ ':unread'\)/));

test('Quarry: a world that can not be read stays closed and untouched, and a list that can not be read is kept', () => {
  const page = src('quarry/index.html'), a = page.indexOf('const store={'), cut = page.slice(a, page.indexOf('\n};', a) + 3), mem = new Map();
  const localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => { mem.set(k, String(v)); }, removeItem: k => { mem.delete(k); } };
  const store = new Function('localStorage', cut + ';return store')(localStorage), good = '{"e":{},"p":[1,2,3,0,0],"hp":20}';
  mem.set('quarry:w:ok', good); assert.equal(store.broken('w:ok'), false); assert.equal(store.broken('w:new'), false);   // a new world has nothing saved yet
  for (const v of [good.slice(0, 20), '', '[]', '7', '"x"', 'null']) { mem.set('quarry:w:bad', v); assert.equal(store.broken('w:bad'), true, v); assert.equal(mem.get('quarry:w:bad'), v); }
  mem.set('quarry:worlds', '[{"id":"a"'); assert.deepEqual(store.get('worlds', []), []); store.set('worlds', [{ id: 'b' }]);
  assert.equal(mem.get('quarry:worlds:bak'), '[{"id":"a"'); assert.deepEqual(store.get('worlds', []), [{ id: 'b' }]);
  mem.set('quarry:worlds', '[{'); store.get('worlds', []); assert.equal(mem.get('quarry:worlds:bak'), '[{"id":"a"');   // the first copy is the one worth having
  const blocked = new Function('localStorage', cut + ';return store')({ getItem() { throw new Error('SecurityError'); }, setItem() { throw new Error('SecurityError'); } });
  assert.equal(blocked.broken('w:ok'), false); assert.deepEqual(blocked.get('worlds', []), []);   // storage is off: a new world still opens
  // the check comes before anything of the world is opened
  const start = page.slice(page.indexOf('function startLocal(w){')); assert.ok(start.indexOf("store.broken('w:'+w.id)") > 0 && start.indexOf("store.broken('w:'+w.id)") < start.indexOf('beginWorld('));
});
