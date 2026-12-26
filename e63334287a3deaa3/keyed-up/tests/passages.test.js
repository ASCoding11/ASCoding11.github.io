// The passages: node --test e63334287a3deaa3/keyed-up/tests/*.test.js
'use strict';
const test = require('node:test'), assert = require('node:assert');
const KUText = require('../passages.js');
const BOUNDS = { short: [100, 150], medium: [200, 280], long: [380, 480] };

test('every sentence is plain ASCII with single spaces, and there are enough of each length', () => {
  const n = { short: 0, medium: 0, long: 0 };
  for (let i = 0; i < KUText.count; i++) {
    const t = KUText.get('s:' + i);
    assert.match(t, /^[ -~]+$/, 's:' + i);
    assert.ok(!/  |^ | $/.test(t), 'stray space in s:' + i);
    const len = Object.keys(BOUNDS).find((k) => t.length >= BOUNDS[k][0] && t.length <= BOUNDS[k][1]);
    assert.ok(len, 's:' + i + ' is ' + t.length + ' letters');
    n[len]++;
  }
  assert.ok(n.short >= 30 && n.medium >= 40 && n.long >= 20, JSON.stringify(n));
});
test('generated texts: the same id gives the same text, in bounds, no word twice in a row', () => {
  for (let seed = 0; seed < 300; seed++) for (const len of Object.keys(BOUNDS)) {
    for (const k of ['w', 'n']) {
      const id = k + ':' + seed + ':' + len, t = KUText.get(id);
      assert.strictEqual(t, KUText.get(id));
      assert.match(t, /^[ -~]+$/);
      assert.ok(t.length >= BOUNDS[len][0] && t.length <= BOUNDS[len][1], id + ' is ' + t.length);
    }
    const w = KUText.get('w:' + seed + ':' + len).split(' ');
    assert.ok(w.every((x, i) => x !== w[i - 1]), 'a word twice in a row');
  }
});
test('unknown ids give nothing', () => {
  for (const id of ['', 's:99999', 'x:1:short', 'w:1:huge', null, 7]) assert.strictEqual(KUText.get(id), '');
});
