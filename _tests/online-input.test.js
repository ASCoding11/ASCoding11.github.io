// What a page does with what another player's page sent: wrong types, huge numbers and markup must come out harmless.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src, fn, line, clamp } = require('./lib.js');
const BAD = '<img src=x onerror=1>', POISON = { toString: 1, valueOf: 1 };

test('Showdown: a real table passes unchanged, markup in one does not', () => {
  const clean = new Function('clamp', 'MAXS', fn('showdown/index.html', 'function cleanTable(') + ';return cleanTable')(clamp, 6);
  const seat = { u: 'a'.repeat(28), n: 'Ann', av: 3, s: 1980, b: 20, t: 20, f: 0, a: 0, i: 1, o: 0, bot: 0, l: 'call', sh: '', w: 0, y: 2000, h: 'AhKd', c: '', cr: 1, g: 0 };
  const table = { v: 4, id: 12, ph: 'flop', st: 1, set: { seats: 6, sb: 10, bb: 20, stack: 2000, timer: 30, bots: 1, diff: 2 }, btn: 0, sb: 1, bb: 2, bd: '2c3d4h', pot: 60, cb: 20, mr: 20, turn: 0,
    dl: 1.7e12, q: 9, msg: '', ro: 0, seats: [seat, null, null, null, null, null], log: ['Hand #12'], win: null, pots: null, bk: { x: [2000, 1] } };
  assert.deepEqual(clean(JSON.parse(JSON.stringify(table))), table);
  const bad = clean(Object.assign(JSON.parse(JSON.stringify(table)), { id: BAD, pot: POISON, set: { ...table.set, sb: BAD }, turn: BAD }));
  for (const v of [bad.id, bad.pot, bad.turn, ...Object.values(bad.set)]) assert.equal(typeof v, 'number');
  assert.equal(clean(null), null); assert.equal(clean({ seats: 1 }), null);
  const many = clean({ ...table, bk: Object.fromEntries(Array.from({ length: 260 }, (_, i) => ['p' + i, [i, 1]])) }).bk; assert.deepEqual(many.p259, [259, 1]);   // a long evening: whoever left last keeps their chips
});

test('Bunkfall: scores are numbers, and a round can not ask for thousands of bots', () => {
  const clean = new Function('clamp', 'cleanName', line('bunkfall/index.html', 'const cleanScores =') + ';return cleanScores')(clamp, s => String(s || ''));
  assert.deepEqual(clean([['Bob', 1, BAD, 2, '3'], 'x']), [['Bob', 1, 0, 2, 3]]);
  let got = null;
  const on = new Function('Net', 'G', 'clamp', 'startRound', 'let lastRound;' + fn('bunkfall/index.html', 'function onRound(') + ';return onRound')(
    { hostId: () => 'h', uid: 'me', now: () => 5 }, { R: null, mode: 'lobby' }, clamp, r => { got = r; });
  on({ ph: 'play', id: 'r1', as: { me: 9, you: 1 }, act: [0, 1, 7], bots: Array.from({ length: 5000 }, (_, i) => ({ id: 'b' + i, t: 50, n: 'Z' })) });
  assert.equal(got.bots.length, 8); assert.ok(got.bots.every(b => b.t === 3)); assert.deepEqual(got.as, { me: 3, you: 1 }); assert.deepEqual(got.act, [0, 1]);
});

test('Trivium: contest numbers are numbers and a name is text', () => {
  const f = 'trivium/index.html', rows = new Function('q', line(f, 'const num = v =>') + fn(f, 'function readPlayer(') + fn(f, 'function named(') + ';return named(q.docs.map(readPlayer))')({ docs: [{ id: 'a', data: () => ({ name: POISON, id: 'z' }) }, { id: 'b', data: () => ({ name: 'Bo' }) }] });
  assert.deepEqual(rows.map(p => [p.id, p.name]), [['a', 'Player'], ['b', 'Bo']]);
  const s = src('trivium/index.html');
  for (const raw of ["((r.counts || [])[i] || 0)", 'b: r.of || 0', 'right: s.right || 0']) assert.ok(!s.includes(raw), raw);
});

test('Rumble Karts: a broken round record is ignored, a far-off end is pulled in', () => {
  const ROUND_MS = 180000, now = 1e12;
  const o = new Function('ROUND_MS', 'MODES', 'return {now(){return ' + now + '},' + fn('rumble-karts/index.html', 'cleanRound(v) {') + '}')(ROUND_MS, { classic: 1, zone: 1 });
  for (const v of [null, {}, { id: BAD, ends: now }, { id: 1, ends: 'x' }, { id: NaN, ends: now }, { id: -1, ends: now }]) assert.equal(o.cleanRound(v), null);
  const real = { id: 7, ends: now + 60000, st: now - 120000, m: 'zone', w: undefined };
  assert.deepEqual(o.cleanRound(real), real);
  const far = o.cleanRound({ id: 7, ends: now * 9, st: 1, m: 'constructor' });
  assert.ok(far.ends <= now + ROUND_MS + 5000 && far.st >= now - 5000 && far.m === 'classic');
  const f = fn('rumble-karts/index.html', 'function frame(');
  assert.ok(f.indexOf('requestAnimationFrame(frame)') < 200, 'the next frame is asked for first');
});

test('Rumble Karts: a round that claims to end far in the future does not hold the room up', () => {
  const f = 'rumble-karts/index.html', ROUND_MS = 180000, now = 1e12, run = stored => {
    let out = 'waits'; const net = new Function('ROUND_MS', 'INTER_MS', 'MODES', 'karts', 'S', 'return {now(){return ' + now + '},' + fn(f, 'cleanRound(v) {') + ',' + fn(f, 'bumpRound() {') + '}')(ROUND_MS, 12000, { classic: 1 }, new Map(), { selMode: 'classic' });
    net.refs = { round: { transaction(g) { const r = g(stored); if (r) out = r.id; return Promise.resolve(); } } }; net.bumpRound(); return out; };
  assert.equal(run({ id: 7, ends: 9e15 }), 8); assert.equal(run({ id: 7, ends: now + 60000 }), 'waits'); assert.equal(run({ id: 7, ends: now - 60000 }), 8); assert.equal(run(null), 1);
});

test('the relay client keeps a write out of JavaScript\'s own objects', () => {
  const s = src('netrelay.js'), a = s.indexOf('  var isObj') > 0 ? s.indexOf('  var isObj') : s.indexOf('  function split('), b = s.indexOf('  function copy(v)');
  const t = new Function(s.slice(Math.min(a, s.indexOf('  function split(')), b) + ';return {applyOp,clean}')();
  const tree = t.applyOp({ players: { u: { x: 1 } } }, { o: 'u', p: 'players/u', v: { '__proto__/zz': 1, y: 2 } }, 5);
  assert.equal({}.zz, undefined); assert.deepEqual(tree, { players: { u: { x: 1, y: 2 } } });
  t.applyOp(tree, { o: 'r', p: 'players/u/__proto__/hasOwnProperty' }, 5);
  assert.equal(typeof {}.hasOwnProperty, 'function');
  assert.equal(t.clean(JSON.parse('{"__proto__":{"zz":1}}')), null);
  assert.deepEqual(t.clean({ round: 1, constructor: 1 }), { round: 1, constructor: 1 });   // other odd names are plain data, as on the server, so a compare-and-set still matches
});

test('Full Paddock builds elements from their own settings only', () => {
  assert.ok(!line('paddock/js/menus.js', "const h = (tag, a, ...kids)").includes(' in a || {}'));
});

test('Spire: only a climb this browser finished pays, at its own time', () => {
  const f = 'spire/index.html', from = src(f).indexOf('  const i=rs.fin.findIndex(f=>f[0]===Net.uid);'), to = src(f).indexOf('  if(G.host)renderHostBox();', from);
  const mem = {}, profile = { towers: 0, best: { tower: 312.4 } }; let coins = 0;
  const G = { awarded: -1 }, store = { get: (k, d) => k in mem ? mem[k] : d, set: (k, v) => { mem[k] = v; } };
  const pay = new Function('rs', 'Net', 'G', 'store', 'profile', 'addCoins', 'addXp', 'ordinal', 'r2', 'saveProfile', src(f).slice(from, to));
  const run = rs => pay(rs, { uid: 'me', room: 'tw-1' }, G, store, profile, c => { coins += c; }, () => {}, () => 'st', x => Math.round(x * 100) / 100, () => {});
  for (let id = 1; id < 50; id++) run({ id, seed: 7, n: 8, fin: [['me', 10, 'Me']] });
  assert.deepEqual([coins, profile.towers, profile.best.tower], [0, 0, 312.4]);
  store.set('fin', 'tw-1:7:60:41230'); G.awarded = -1; run({ id: 60, seed: 7, n: 8, fin: [['me', 10, 'Me']] });
  assert.deepEqual([coins, profile.towers, profile.best.tower], [40, 1, 41.23]);
  run({ id: 60, seed: 7, n: 8, fin: [['me', 10, 'Me']] }); assert.equal(coins, 40);
});

test('Blockstorm: the number of bots has a limit', () => {
  const w = new Function('netActive', 'NET', 'partyRoom', 'profile', 'clamp', 'MAX_PLAYERS', fn('blockstorm/index.html', 'function wantedBots(') + ';return wantedBots');
  const mk = nb => w(() => true, { rs: { bl: 1, nb } }, () => false, { settings: { bots: 9 } }, clamp, 12)(1);
  assert.equal(mk(1e6), 11); assert.equal(mk(9), 8); assert.equal(mk(undefined), 8); assert.equal(mk(-5), 0);
});

test('Kartwheel and Slipstream: a track that does not exist becomes one that does', () => {
  for (const g of ['kartwheel', 'slipstream']) {
    const l = line(g + '/index.html', 'const fresh=cur=>');
    const fresh = new Function('now', 'pub', 'TRACKS', 'prefs', 'LAPS', 'PUBLIC_LOBBY_MS', 'QUIZ_ON', 'QUIZ_TRACK', 'clamp', l + ';return fresh')(1, true, [1, 2, 3], {}, 3, 9, false, 0, clamp);
    assert.equal(fresh({ id: 1, tr: 99 }).tr, 2); assert.equal(fresh({ id: 1, tr: -4 }).tr, 0); assert.equal(fresh({ id: 1, tr: 1 }).tr, 1);
  }
});

test('one bad row can not empty a shared list', () => {
  const snap = o => ({ forEach(f) { for (const k in o) f({ key: k, val: () => o[k] }); } });
  const shell = new Function('s', 'cleanName', 'clamp', line('shell-crackers/index.html', 'const rows=[];s.forEach(') + ';return rows');
  assert.equal(shell(snap({ a: { n: 'A', r: 1200, g: 3 }, z: { r: POISON, g: 1 }, b: { n: 'B', r: 1100, g: 2 } }), String, clamp).length, 2);
  const el = { value: 'day' }, n = Date.now();
  new Function('boardVal', '$', 'now', 'uid', 'window', 'tidy', 'esc', 'CARS', fn('quizstream/index.html', 'function drawBoard(') + ';drawBoard()')(
    { a: { n: 'A', ok: 3, ts: n, u: 'me' }, z: { n: POISON, ok: POISON, ts: n }, b: { n: 'B', ok: 2, ts: n } }, () => el, Date.now, 'me', {}, (x, k) => String(x || '').slice(0, k), x => x, ['c']);
  assert.equal((el.innerHTML.match(/<tr/g) || []).length, 2); assert.ok(!el.innerHTML.includes('(you)'));
  const s = src('rampline/index.html'), i = s.indexOf('    snap.forEach(c=>{const v=c.val();'), j = s.indexOf('});', s.indexOf('list.push({uid:c.key', i)) + 3;
  const ramp = new Function('snap', 'nf', 'clamp', 'lkOf', 'const list=[];' + s.slice(i, j) + ';return list');
  assert.equal(ramp.call({ uid: 'me' }, snap({ a: { n: 'A', t: 30000 }, z: { t: POISON }, b: { n: 'B', t: 31000 } }), x => String(x || ''), clamp, () => null).length, 2);
});

test('Rampline: your own copy of a track stays yours', () => {
  const l = line('rampline/index.html', 'const old=byKey.get(k),at=').trim();
  const who = (uid, rows) => { const byKey = new Map(); for (const [key, at] of rows) new Function('byKey', 'k', 'e', 'c', 'for(const _ of [0]){' + l + '\nbyKey.set(k,{uid:c.key,at,mine:own})}').call({ uid }, byKey, 'k', { at }, { key }); return byKey.get('k').uid; };
  assert.equal(who('real', [['real', 500], ['thief', 1]]), 'real'); assert.equal(who('real', [['thief', 1], ['real', 500]]), 'real');
  assert.equal(who('someone', [['real', 500], ['late', 900]]), 'real');
});

test('save codes: a volume in a pasted code is a number', () => {
  for (const g of ['motherlode', 'gearhead']) {
    const s = src(g + '/js/core.js'), i = s.indexOf("if (o.set && typeof o.set === 'object') S.set"), j = s.indexOf('\n', s.indexOf("['sfx', 'music']", i));
    assert.ok(i > 0 && j > i, g);
    new Function('o', 'S', s.slice(i, j))({}, g === 'motherlode' ? { set: {} } : {});   // a save without settings still loads (Motherlode always starts with some)
    const S = {}; new Function('o', 'S', s.slice(i, j))({ set: { sfx: '0.5">' + BAD, music: 0.3, q: 1 } }, S);
    assert.deepEqual(S.set, { sfx: 0, music: 0.3, q: 1 });
  }
});

test('Boxed: the host\'s game record is read as numbers, and a normal one is unchanged', () => {
  const B = '/boxed/index.html', clean = new Function('CBYID', 'TBYID', line(B, 'const num0 = v =>') + line(B, 'const nums = o =>') + line(B, 'const own = (o, k)') + fn(B, 'function cleanState(s)') + ';return cleanState')({ amc: 1 }, { 1: 1 });
  const good = () => ({ round: 2, total: 5, current: { c: 'amc', tier: 1, n: 7, k: 'q1' }, scores: { a: { pts: 100, right: 1, firsts: 1, streak: 1, name: 'Ann' } }, reveal: { gains: { a: 100 }, counts: { B: 2 }, of: 2, firstBonus: 50, fastest: { id: 'a', ms: 900 } } });
  assert.deepEqual(clean(good()), good());
  const bad = clean({ round: '<b>', total: {}, current: { c: 'amc', tier: 1, n: '<b>', k: 'q1' }, scores: { a: { pts: '<b>', right: '<b>', firsts: '<b>', name: { toString: 1 } } }, reveal: { gains: { a: '<b>' }, counts: { B: '<b>' }, of: '<b>', firstBonus: '<b>', fastest: { ms: '<b>' } } });
  assert.ok(!JSON.stringify(bad).includes('<b>')); assert.equal(bad.current, null); assert.equal(bad.scores.a.name, '');
});

test('Boxed and Trivium: an answer\'s time only counts when the server set it', () => {
  for (const f of ['/boxed/index.html', 'trivium/index.html']) assert.match(line(f, 'const ta = '), /a\.t && a\.t\.toMillis \? ms\(a\.t\) : 0;/);
});

test('Dark Splash: the host can not hand out coins or lose the items you packed', () => {
  const f = 'hush-pools/index.html', clock = { t: 0 }; let me = null;
  const G = { V: { df: 1 }, W: { rooms: Array(9) }, online: true, inAt: 0, paid: 0, banked: { n: 0 }, packed: null };
  const P = new Function('G', 'clamp', 'performance', 'myRec', 'const TUNING = { coinsRoom: 10, coinsEscape: 50 }, DIFFS = [{ coin: .5 }, { coin: 1 }, { coin: 1.6 }];' + ['const roomCoins =', 'const escapeCoins =', 'const runCoins =', 'const packFor ='].map(w => line(f, w)).join('\n') + fn(f, 'function packLeft(') + fn(f, 'function coinsDue(') + ';return{packFor,packLeft,coinsDue}')(G, clamp, { now: () => clock.t }, () => me);
  // a real run: ten a hall as they come, then the way out; the same number twice pays once
  let got = 0; for (const c of [10, 20, 20, 80, 140]) got += P.coinsDue(c); assert.equal(got, 140);
  assert.equal(P.coinsDue(100000), 0);
  // run after run in the same minute: one whole Hard run at most, and what is over waits for the next minute
  for (let i = 0; i < 50; i++) { G.banked = { n: 0 }; got += P.coinsDue(100000); } assert.equal(got, 224);
  clock.t = 60000; got += P.coinsDue(140); assert.ok(got > 224 && got <= 448);
  // Hard, then Easy: paid in full
  Object.assign(G, { V: { df: 2 }, paid: 0, banked: { n: 0 } }); assert.equal(P.coinsDue(224), 224); G.V = { df: 0 }; G.banked = { n: 0 }; assert.equal(P.coinsDue(70), 70);
  // on your own there is no clock
  Object.assign(G, { online: false, inAt: 60000, V: { df: 1 } }); for (let i = 0; i < 3; i++) { G.banked = { n: 0 }; assert.equal(P.coinsDue(140), 140); }

  G.packed = P.packFor(7, [6, 3, 2, 1, 0]); const left = inv => { me = inv && { inv }; return P.packLeft().slice(1); };
  assert.deepEqual(left([6, 3, 2, 1, 0]), [3, 2, 1, 0]); assert.deepEqual(left([0, 0, 0, 0, 0]), [3, 2, 1, 0]); assert.deepEqual(left(null), [3, 2, 1, 0]);
  G.packed.used[1] = 2; assert.deepEqual(left([6, 1, 2, 1, 0]), [1, 2, 1, 0]); assert.deepEqual(left([6, 2, 2, 1, 0]), [2, 2, 1, 0]);   // one of the two throws was refused
  assert.deepEqual(left([6, 999, 999, 999, 999]), [3, 2, 1, 0]); G.packed.used[3] = 5; assert.deepEqual(left([0, 0, 0, 0, 0]), [1, 2, 0, 0]);
});

test('Sketchy: a word another player sends goes through the filter before anyone sees it', () => {
  const f = 'sketchy/index.html', s = src(f), a = s.indexOf('const Censor=(function(){'), censor = s.slice(a, s.indexOf('\n})();', a) + 6), rude = 'fuvg'.replace(/./g, c => String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97));
  const G = { room: 'sk-a' }, Net = { uid: 'me', nodes: new Map() };
  const P = new Function('G', 'Net', censor + ';' + ['function obf(', 'function deobf(', 'function turnWord('].map(h => fn(f, h)).join(';') + ';' + line(f, 'const sentWord=') + line(f, 'const pickOf=') + ';return{obf,pickOf,turnWord,Censor}')(G, Net);
  const rs = { ph: 'draw', dr: 'bo', tn: 4, aw: '', wr: '' }, sends = (w, tn = 4) => Net.nodes.set('bo', { wp: tn + '|' + P.obf(w, tn) });
  for (const w of ['zebra', 'ice cream', 'crème brûlée', 't-rex']) { sends(w); assert.equal(P.turnWord(rs), w); assert.ok(P.pickOf(Net.nodes.get('bo'), 4)); }
  sends(rude); G.wordMemo = null; assert.equal(P.turnWord(rs), ''); assert.equal(P.pickOf(Net.nodes.get('bo'), 4), '');   // so the host picks one for them
  assert.equal(P.turnWord({ ...rs, aw: P.obf('zebra', 4) }), 'zebra'); assert.equal(P.turnWord({ ...rs, aw: P.obf(rude, 4) }), '');
  sends('zebra', 3); assert.equal(P.turnWord(rs), '');   // last turn's word
  assert.match(s, /wr:Censor\.clean\(/); assert.match(s, /:!!pickOf\(n,rs\.tn\);/);
  const topics = new Function('window', src('sketchy/words.js') + ';return window.SKETCHY_TOPICS')({}), all = topics.flatMap(t => t.w); assert.ok(all.length > 500); assert.deepEqual(all.filter(w => P.Censor.bad(w)), []);
});
