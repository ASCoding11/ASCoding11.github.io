// The Avis miles window in Spanish: every line avismiles.js shows a player has Spanish, with its numbers and dates kept.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src } = require('./lib.js');
const A = src('avismiles.js');
const from = A.indexOf('  (function es(n) {'), to = A.indexOf('})(0);', from);

function words() {
  const d = {}, w = { BackRoomLang: { add: x => Object.assign(d, x) } };
  new Function('window', A.slice(from, to + 6))(w);
  return d;
}
const slots = t => [...t.matchAll(/\{\w+\}/g)].map(m => m[0]).sort();

test('every translation keeps its {n} and {d} and is not left in English', () => {
  const d = words();
  assert.ok(from > 0 && Object.keys(d).length > 25);
  for (const [k, v] of Object.entries(d)) { assert.deepEqual(slots(v), slots(k), k); assert.notEqual(v, k); }
});

test('every line the window shows has Spanish', () => {
  const keys = Object.keys(words()), shared = src('lang.js'), missing = [];
  for (const m of A.slice(to).matchAll(/(?:textContent = |placeholder = |title = |el\('(?:h2|p|div|label|a|button)', '[^']*', |'aria-label', |\? |: )'([^']{4,})'/g)) {
    const s = m[1].trim();
    if (!/^[A-Z“¿e].*[a-z]/.test(s) || /^(avm|\/|rooms)/.test(s)) continue;
    if (!keys.some(k => k === s || k.startsWith(s) || k.includes(s)) && !shared.includes("'" + s + "'")) missing.push(s);
  }
  assert.deepEqual([...new Set(missing)], []);
});
