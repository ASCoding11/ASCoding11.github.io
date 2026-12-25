// Shared lists (leaderboards, Aisles, schools, class boards): one broken record is skipped, and everyone else still shows.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src, fn, line, clamp } = require('./lib.js');
const ODD = { toString: 1, valueOf: 1 };   // an object where a number or a name belongs
const snap = o => ({ forEach(f) { for (const k in o) f({ key: k, val: () => o[k] }); } });

test('Leaderboards: a record that can not be read is skipped', () => {
  const take = new Function('parse', 'MAX_NODES', 'window', 'let got,people,everyone,lastLoad;const collapse=o=>got=o,pushTops=()=>{},seasonCheck=()=>{},document={dispatchEvent(){}},CustomEvent=function(){};' + fn('leaderboard.js', 'function take(') + ';return (v,t)=>{take(v,t);return got}')(
    (uid, v) => { if (v.bad) throw new TypeError('broken'); return v.old ? null : { uid, name: v.n }; }, 3000, {});
  const out = take({ a: { n: 'Ann' }, b: { bad: 1 }, c: { old: 1 }, d: { n: 'Dee' } }, 1);
  assert.deepEqual(out.map(p => p.uid), ['a', 'd']);
});

test('Leaderboards: with thousands of players, the last one in the list still counts', () => {
  const max = new Function(line('leaderboard.js', 'var TOP = 25, MAX_NODES') + ';return MAX_NODES')();
  const take = new Function('parse', 'MAX_NODES', 'window', 'let got,people,everyone,lastLoad;const collapse=o=>got=o,pushTops=()=>{},seasonCheck=()=>{},document={dispatchEvent(){}},CustomEvent=function(){};' + fn('leaderboard.js', 'function take(') + ';return (v,t)=>{take(v,t);return got}')(uid => ({ uid }), max, {});
  const all = {}; for (let i = 0; i < 10000; i++) all['a' + i] = {}; all.zLast = {};
  const out = take(all, 1);
  assert.equal(out.length, 10001); assert.equal(out[out.length - 1].uid, 'zLast');
});

test('Leaderboards: a word every object knows is not a game', () => {
  const by = new Function('GAMES', line('leaderboard.js', 'var BY = Object.create(null)') + ';return BY')([{ key: 'coil', k: 'coil', id: 'coil', stats: [] }]);
  for (const k of ['constructor', 'toString']) assert.equal(by[k], undefined);
});

test('Aisles: the same for a leader', () => {
  const nodes = new Function('isObj', 'okUid', 'parseNode', fn('aisles.js', 'function parseAll(') + ';return parseAll')(v => !!v && typeof v === 'object', () => true, v => v)({ a: { ld: 'constructor' } });
  assert.deepEqual(Object.keys(nodes), ['a']); assert.equal(nodes.constructor, undefined);
});

test('Fastest climbing and Hot right now: only real numbers and real games count', () => {
  const climb = new Function('raw', 'window', 'nyDay', 'cleanName', fn('climb.js', 'function compute(') + ';return compute')(
    { a: { d: 'D', t: 20, n: 'A' }, b: { d: 'D', t: ODD, n: 'B' } }, { BackRoomAisles: { ready: true, list: () => [] } }, () => 'D', String);
  assert.doesNotThrow(climb);
  const hot = new Function('raw', 'now', 'GAMES', 'FRESH', fn('hot.js', 'function counts(') + ';return counts')(
    { a: { g: 'coil', ts: 95 }, b: { g: 'constructor', ts: 95 }, c: { g: 'coil', ts: 96 } }, () => 100, { coil: ['coil'] }, 50);
  assert.deepEqual(hot(), { coil: 2 });
});

test('Schools: a name that is not text is left out, the rest still count', () => {
  const f = src('school.js'), i = f.indexOf('var v = snap.val() || {}, out = {}, k = Object.keys(v), n = 0;'), j = f.indexOf('ybNodes = out;', i);
  const read = new Function('snap', 'ID_RE', 'handRow', 'filt', 'strip', f.slice(i, j) + ';return out');
  const out = read({ val: () => ({ playerA: { s: 'ror-1', sn: 'Uni', sp: 'NY', ts: 5 }, playerB: { s: 'ror-2', sn: ODD, sp: ODD, ts: ODD } }) }, /^ror-/, () => null, x => x, x => String(x));
  assert.deepEqual(out, { playerA: { s: 'ror-1', sn: 'Uni', sp: 'NY', ts: 5 }, playerB: { s: 'ror-2', sn: '', sp: '', ts: 0 } });
});

test('Shell Crackers, Quizstream and Rampline: one odd row, the others still show', () => {
  const shell = new Function('s', 'cleanName', 'clamp', line('shell-crackers/index.html', 'const rows=[];s.forEach(') + ';return rows');
  assert.deepEqual(shell(snap({ a: { n: 'A', r: 1200, g: 3 }, z: { r: ODD, g: 1 }, b: { n: 'B', r: 1100, g: 2 } }), String, clamp).map(r => [r.n, r.r, r.g]), [['A', 1200, 3], ['B', 1100, 2]]);
  const el = { value: 'day' }, n = Date.now();
  new Function('boardVal', '$', 'now', 'uid', 'window', 'tidy', 'esc', 'CARS', fn('quizstream/index.html', 'function drawBoard(') + ';drawBoard()')(
    { me: { n: 'Ann', ok: 3, no: 1, ts: n, lv: 0, rc: 2, bp: 1 }, z: { n: ODD, ok: ODD, ts: n }, b: { n: 'Bo', ok: 2, ts: n } }, () => el, Date.now, 'me', {}, (x, k) => String(x || '').slice(0, k), x => x, ['Kart']);
  assert.equal((el.innerHTML.match(/<tr/g) || []).length, 2);
  assert.match(el.innerHTML, /<tr class="me"><td>1<\/td><td>Ann \(you\)<\/td><td class="ok">3<\/td><td>1<\/td><td>75%<\/td><td>Kart<\/td><td>2<\/td><td>P1<\/td>/);
  const s = src('rampline/index.html'), i = s.indexOf('    snap.forEach(c=>{const v=c.val();'), j = s.indexOf('});', s.indexOf('list.push({uid:c.key', i)) + 3;
  const ramp = new Function('snap', 'nf', 'clamp', 'lkOf', 'const list=[];' + s.slice(i, j) + ';return list');
  assert.deepEqual(ramp.call({ uid: 'a' }, snap({ a: { n: 'A', t: 30000, k: 1, p: 2 }, z: { t: ODD }, b: { n: 'B', t: 31000 } }), x => String(x || ''), clamp, () => null).map(r => [r.n, r.t, r.k, r.p, r.me]), [['A', 30000, 1, 2, true], ['B', 31000, 0, 0, false]]);
});
