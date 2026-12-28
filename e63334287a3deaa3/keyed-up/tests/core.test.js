// Keyed Up's rules in plain node: node --test e63334287a3deaa3/keyed-up/tests/*.test.js
'use strict';
const test = require('node:test'), assert = require('node:assert');
const KU = require('../core.js'), KUText = require('../passages.js');
const typeAll = (t, s) => { for (const c of KU.norm(s)) t.type(c); };

test('smart punctuation from phones and Macs counts as the plain key', () => {
  assert.strictEqual(KU.norm('\u2018a\u2019 \u201Cb\u201D c\u2014d\u2013e\u00A0f\u2026'), '\'a\' "b" c-d-e f...');
});
test('what changed in the text box: typing, deleting, a swapped word, iOS double space and double hyphen', () => {
  assert.deepStrictEqual(KU.inputDiff('ab', 'abc'), { back: 0, ins: 'c' });
  assert.deepStrictEqual(KU.inputDiff('abc', 'a'), { back: 2, ins: '' });
  assert.deepStrictEqual(KU.inputDiff('teh', 'the '), { back: 2, ins: 'he ' });
  assert.deepStrictEqual(KU.inputDiff('word ', 'word. '), { back: 0, ins: ' ' });
  assert.deepStrictEqual(KU.inputDiff('a-', 'a\u2014'), { back: 0, ins: '-' });
  assert.deepStrictEqual(KU.inputDiff('', 'whole'), { back: 0, ins: 'whole' });
});
test('accents count as the plain letter, and a letter swapped for its accented self is no change', () => {
  assert.strictEqual(KU.norm('\u00e9\u00d1\u00fc \u00abx\u00bb'), 'eNu "x"');
  assert.deepStrictEqual(KU.inputDiff('he', 'h\u00e9'), { back: 0, ins: '' });          // the Mac's held-key popup
  assert.deepStrictEqual(KU.inputDiff('mas', 'm\u00e1s '), { back: 0, ins: ' ' });      // a Spanish phone correcting the word on space
  assert.deepStrictEqual(KU.inputDiff('caf', 'caf\u00e9'), { back: 0, ins: 'e' });
});
test('a wrong letter blocks until backspaced, at most 6 stack up', () => {
  const t = new KU.Typer('the cat');
  assert.strictEqual(t.type('t'), 'ok');
  assert.strictEqual(t.type('x'), 'err');
  typeAll(t, 'heheheheh');
  assert.strictEqual(t.pos, 1);
  assert.strictEqual(t.wrong.length, 6);
  for (let i = 0; i < 6; i++) t.back();
  assert.strictEqual(t.wrong, '');
  typeAll(t, 'he cat');
  assert.ok(t.done);
  assert.deepStrictEqual(t.missed, { h: 1 });
  assert.strictEqual(t.right, 7);
  assert.strictEqual(t.all, 17);
  assert.strictEqual(t.type('z'), '');
});
test('backspace never goes back past the start of the word after a completed one', () => {
  const t = new KU.Typer('ab cd');
  typeAll(t, 'ab ');
  assert.strictEqual(t.back(), false);
  t.type('c'); assert.strictEqual(t.back(), true); assert.strictEqual(t.back(), false);
  assert.strictEqual(t.pos, 3);
});
test('a head start: typing begins at that letter, which counts as done but not typed', () => {
  const t = new KU.Typer('ab cd ef', 3);
  assert.strictEqual(t.pos, 3); assert.strictEqual(t.typed, 0); assert.strictEqual(t.back(), false);
  typeAll(t, 'cd ef'); assert.ok(t.done); assert.strictEqual(t.typed, 5);
});
test('words per minute and accuracy', () => {
  assert.strictEqual(KU.wpm(250, 60000), 50);
  assert.strictEqual(KU.wpm(0, 1000), 0);
  assert.strictEqual(KU.accuracy(9, 10), 90);
  assert.strictEqual(KU.accuracy(0, 0), 100);
});
test('a computer racer is a pure function of time, never goes backwards and finishes at about its speed', () => {
  for (const wpm of [20, 40, 95, 200]) for (let seed = 1; seed < 8; seed++) {
    const bot = { wpm, seed };
    let was = 0;
    for (let ms = 0; ms < 60000; ms += 50) { const c = KU.botChars(bot, ms, 5000); assert.ok(c >= was, 'went backwards'); assert.strictEqual(c, KU.botChars(bot, ms, 5000)); was = c; }
    const len = 400, ms = KU.botFinish(bot, len);
    assert.strictEqual(KU.botChars(bot, ms, len), len);
    assert.ok(KU.botChars(bot, ms - 2, len) < len);
    assert.ok(Math.abs(KU.wpm(len, ms) / wpm - 1) < 0.12, wpm + ' finished at ' + KU.wpm(len, ms));
  }
});
test('bots for a level; match me follows the recent average, 35 to start', () => {
  assert.strictEqual(KU.matchWpm([]), 35);
  assert.strictEqual(KU.matchWpm([1000, 60, 40]), 50);
  const b = KU.makeBots(5, 'medium', [], KU.rng(3));
  assert.strictEqual(b.length, 5);
  assert.strictEqual(new Set(b.map((x) => x.n)).size, 5);
  for (const x of b) assert.ok(x.wpm >= 28 && x.wpm <= 50, x.wpm);
});
test('ranking: finishers by time, then by progress', () => {
  const r = KU.rank([{ id: 'a', ms: 0, ch: 50 }, { id: 'b', ms: 9000, ch: 100 }, { id: 'c', ms: 0, ch: 80 }, { id: 'd', ms: 8000, ch: 100 }]);
  assert.deepStrictEqual(r.map((x) => x.id), ['d', 'b', 'c', 'a']);
  assert.strictEqual(KU.deadline(1000, 0), 601000);
  assert.strictEqual(KU.deadline(1000, 20000), 81000);
  assert.strictEqual(KU.deadline(1000, 590000), 601000);
});
test('progress strings are read strictly', () => {
  const t = new KU.Typer('abc'); typeAll(t, 'abc');
  assert.deepStrictEqual(KU.parseP(KU.makeP(4, t, 1234), 4, 3), { ch: 3, wrong: 0, ms: 1234, right: 3, all: 3 });
  assert.strictEqual(KU.parseP(KU.makeP(4, t, 1), 5, 3), null);
  for (const bad of [null, '', '4|a|0|0|0|0', '4|1|0|0|0', '4|-1|0|0|0|0', 'x'.repeat(100)]) assert.strictEqual(KU.parseP(bad, 4, 3), null);
  assert.strictEqual(KU.parseP('4|999|99|5|1|1', 4, 3).ch, 3);
});
test('the round state from another page: only known fields, checked and clamped', () => {
  assert.strictEqual(KU.cleanRS(null), null);
  assert.strictEqual(KU.cleanRS({ id: 1, ph: 'nope' }), null);
  assert.strictEqual(KU.cleanRS({ id: 1, ph: 'race', pl: [] }), null);
  const o = KU.cleanRS({ id: 2, ph: 'race', t0: 5, tx: 'w:12:long', evil: 1, set: { kind: 'zz', len: 'long', bots: 5 },
    pl: [{ id: 'u1', n: '<img onerror=x>Bob the very long name', c: 'red', s: 1e9, b: -4 }, { id: '__proto__' }, { id: 'u1' }, { id: 'b1', c: '#123456' }],
    bots: [{ id: 'b1', wpm: 9999, seed: -1 }, { id: 'b2' }], wins: { u1: 3.7, 'a b': 2 }, res: [{ id: 'zz', ms: 1 }, { id: 'u1', ms: -5, ch: 1e9, ac: 500, w: 'x' }] });
  assert.strictEqual(o.evil, undefined);
  assert.deepStrictEqual(o.set, { kind: 's', len: 'long', bots: 1, hc: 0 });
  assert.strictEqual(o.pl.length, 2);
  assert.ok(!/[<>]/.test(o.pl[0].n) && o.pl[0].n.length <= 14);
  assert.strictEqual(o.pl[0].c, KU.COLORS[0]);
  assert.strictEqual(o.pl[0].s, 2000);
  assert.strictEqual(o.pl[0].b, 0);
  assert.strictEqual(o.bots.length, 1);
  assert.strictEqual(o.bots[0].wpm, 220);
  assert.deepStrictEqual(o.wins, { u1: 3 });
  assert.deepStrictEqual(o.res, [{ id: 'u1', ms: 0, ch: 2000, ac: 100, w: 0 }]);
});
test('passage ids from passages.js pass the cleaner and give text', () => {
  for (const k of KU.KINDS) for (const l of KU.LENS) {
    const id = KUText.pick(k, l, [], KU.rng(5));
    assert.ok(KUText.get(id).length >= 90, id);
    assert.strictEqual(KU.cleanRS({ id: 1, ph: 'race', tx: id, pl: [{ id: 'a' }] }).tx, id);
    for (const c of KUText.get(id)) assert.ok(c >= ' ' && c <= '~', 'not plain ASCII: ' + c);
  }
});

// ---- the typing handicap ----
test('a handicap race at everyone\'s usual speed ends within a word of a tie', () => {
  for (const id of ['s:1', 's:40', 'w:9:long', 'n:4:medium']) {
    const text = KUText.get(id), bases = [80, 55, 30];
    const times = bases.map((b) => (text.length - KU.handicapStart(text, b, 80)) / (b * 5 / 60));
    const word = 9 / (30 * 5 / 60); // a long word at the slowest speed
    assert.ok(Math.max(...times) - Math.min(...times) <= word, id + ' ' + times);
  }
});
test('head starts: at a word, at least a quarter left to type, none for the fastest or without a handicap', () => {
  const text = KUText.get('w:2:long');
  for (const b of [5, 10, 30, 79]) {
    const s = KU.handicapStart(text, b, 80);
    assert.ok(s === 0 || text[s - 1] === ' ', 'not at a word: ' + s);
    assert.ok(text.length - s >= text.length * 0.25);
  }
  assert.strictEqual(KU.handicapStart(text, 80, 80), 0);
  assert.strictEqual(KU.handicapStart(text, 0, 80), 0);
  assert.strictEqual(KU.handicapStart(text, 40, 0), 0);
});
test('the baseline moves 40 % of the way up and 10 % of the way down, inside 5 to 200', () => {
  assert.strictEqual(KU.moveBase(50, 60), 54);
  assert.strictEqual(KU.moveBase(50, 40), 49);
  assert.strictEqual(KU.moveBase(199, 260), 200);
  assert.strictEqual(KU.moveBase(5, 0), 5);
  assert.strictEqual(KU.hcFromRecent([40, 50]), null);
  assert.deepStrictEqual(KU.hcFromRecent([40, 50, 60]), { v: 1, w: 53, s: 50, n: 30, t: 0, r: 0 });
  // speeds from numbers don't make somebody look slow at sentences
  assert.strictEqual(KU.hcFromRecent([30, 30, 30], ['n', 'n', 'n']).s, 50);
  assert.deepStrictEqual(KU.recentAs([60, 'x', 36], ['s', 's', 'n'], 'n'), [36, 36]);
  assert.strictEqual(KU.matchWpm(KU.recentAs([], [], 'n')), 35);
});
test('old or broken handicaps are ignored', () => {
  assert.deepStrictEqual(KU.parseHC('40.50.20'), { w: 40, s: 50, n: 20 });
  for (const bad of [undefined, '', '40.50', '40.50.20.1', '0.50.20', '999.50.20', 'a.b.c', 40]) assert.strictEqual(KU.parseHC(bad), null);
  assert.strictEqual(KU.cleanHCSave({ v: 2, w: 1, s: 1, n: 1 }), null);
  assert.strictEqual(KU.cleanHCSave({ v: 1, w: 40, s: 'x', n: 20 }), null);
  const ok = KU.cleanHCSave({ v: 1, w: 40, s: 50, n: 20, t: 1, r: 2, junk: 1 });
  assert.strictEqual(ok.junk, undefined);
  assert.strictEqual(KU.hcString(ok), '40.50.20');
  assert.strictEqual(KU.hcNumber(ok), 40);
});
test('slowest keys need three samples; the advice is one sentence', () => {
  assert.deepStrictEqual(KU.slowKeys({ a: [100, 200, 300], b: [900, 900], 7: [400, 500, 600], ' ': [999, 999, 999] }), [{ k: '7', ms: 500 }, { k: 'a', ms: 200 }]);
  assert.strictEqual(KU.advice(99, [], [{ k: '7', ms: 500 }])[1], '7');
  assert.ok(KU.advice(80, [], [])[0].startsWith('Slow down'));
});
test('ids that every object already has are refused', () => {
  for (const id of ['constructor', '__proto__', 'toString', 'hasOwnProperty']) assert.ok(!KU.idOk(id), id);
  assert.ok(KU.idOk('tester01AAAAAAAAAAAAAAAAAAAA') && KU.idOk('b1') && KU.idOk('me'));
});
test('a head start past the end of the text still leaves a letter to type', () => {
  const t = new KU.Typer('short', 5000);
  assert.strictEqual(t.start, 4); assert.ok(!t.done); assert.strictEqual(t.type('t'), 'word'); assert.ok(t.done);
  assert.strictEqual(new KU.Typer('', 3).start, 0);
});
test('the typing test: a part left out gives no handicap, a part done badly on purpose at least 40 % of the best', () => {
  const by = (w, s, n) => ({ w: { wpm: w, chars: w * 5 / 3 }, s: { wpm: s, chars: s * 5 / 3 }, n: { wpm: n, chars: n * 5 / 3 } });
  assert.deepStrictEqual(KU.hcFromTest(by(50, 60, 30)), { hc: { v: 1, w: 50, s: 60, n: 30, t: 0, r: 0 }, short: [] });
  assert.deepStrictEqual(KU.hcFromTest(by(60, 0, 0)), { hc: null, short: ['s', 'n'] });
  assert.deepStrictEqual(KU.hcFromTest(by(60, 60, 2.4)).short, ['n']);
  assert.deepStrictEqual(KU.hcFromTest(by(60, 60, 3)).hc, { v: 1, w: 60, s: 60, n: 24, t: 0, r: 0 });
});
test('only what was typed on this page is ever saved, whatever the host says', () => {
  const nothing = { w: 0, board: false, learn: 0 };
  assert.deepStrictEqual(KU.keep({ local: false, typed: 0, ms: 0, late: 0 }), nothing);          // the host: "you finished at 260"
  assert.deepStrictEqual(KU.keep({ local: false, typed: 120, ms: 20000, late: 0 }), nothing);    // finished only by the host's word
  assert.deepStrictEqual(KU.keep({ local: true, typed: 120, ms: 24000, late: 0 }), { w: 60, board: true, learn: 60 });
  assert.deepStrictEqual(KU.keep({ local: true, typed: 40, ms: 12000, late: 0 }), { w: 40, board: false, learn: 40 });   // after a head start
  assert.deepStrictEqual(KU.keep({ local: true, typed: 24, ms: 12000, late: 0 }), { w: 24, board: false, learn: 0 });
  assert.deepStrictEqual(KU.keep({ local: true, typed: 120, ms: 1000, late: 0 }), { w: 1440, board: false, learn: 0 });
  assert.deepStrictEqual(KU.keep({ local: false, typed: 150, ms: 0, late: 600000 }), { w: 0, board: false, learn: 3 }); // out of time
  assert.deepStrictEqual(KU.keep({ local: false, typed: 99, ms: 0, late: 600000 }), nothing);
});
