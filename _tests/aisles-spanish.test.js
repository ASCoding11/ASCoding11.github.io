// The Aisles screens in Spanish: every line aisles.js shows a player has Spanish, every colour and emblem has a Spanish
// name, and the lists saved Aisles point into keep their order.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src } = require('./lib.js');
const A = src('aisles.js');
const cut = (from, to) => { const i = A.indexOf(from), j = A.indexOf(to, i); assert.ok(i >= 0 && j > i, from); return A.slice(i, j); };

// The words the file adds, run on their own.
function words() {
  const d = {}, w = { BackRoomLang: { add: x => Object.assign(d, x), get: () => 'es' } };
  new Function('window', 'document', 'drawDlg', cut('  (function es(n) {', '  function inEs()'))(w, { addEventListener() {} }, () => {});
  return d;
}
const slots = t => [...t.matchAll(/\{\w+\}/g)].map(m => m[0]).sort();
const lists = () => new Function(cut('  var COLS = [', '  var MOTTO_MAX') + '; return { COLS: COLS, EMB: EMB };')();

test('every translation keeps its {names} and is not left in English', () => {
  const d = words();
  assert.ok(Object.keys(d).length > 150);
  for (const [k, v] of Object.entries(d)) { assert.deepEqual(slots(v), slots(k), k); if (!/^\{n\} Aisle/.test(k)) assert.notEqual(v, k); }
});

test('every sentence and button in the file has Spanish', () => {
  const d = words(), keys = Object.keys(d), shared = ['lang.js', 'leaderboard.js', 'party.js', 'es.js'].map(src).join('\n');
  const code = A.slice(A.indexOf('// ---------------- Small helpers')).replace(/^\s*\/\/.*$/gm, '');
  const missing = [];
  // Whole messages: new Error('…'), say('…'), toast('…') and the words on buttons and headings.
  for (const m of code.matchAll(/(?:new Error\(|\bsay\(|\bhead\(|\bel\('(?:p|h3|h4|b|button|label|span)', (?:'[^']*'|null), )'((?:[^'\\]|\\.)+)'(\s*\+)?/g)) {
    const s = m[1].replace(/\\'/g, "'").trim();
    if (!/[A-Za-z]{3}/.test(s) || /^(Aisles?|Elo)$/.test(s)) continue;
    if (/^Every Aisle, from rooms\/xj-all/.test(s)) continue; // the admin page's table stays in English
    const has = m[2] ? keys.some(k => k.startsWith(s) || k.includes(s)) : d[s] || shared.includes("'" + s + "'");
    if (!has) missing.push(s);
  }
  assert.deepEqual([...new Set(missing)], []);
});

test('colours and emblems have a Spanish name and keep their order', () => {
  const { COLS, EMB } = lists();
  assert.equal(COLS.map(c => c[2]).join(), 'Navy,Forest,Red,Orange,Gold,Teal,Purple,Magenta,Sky,Olive,Slate,Black');
  assert.equal(EMB.map(e => e[1]).join(), 'None,Plane,Star,Bolt,Crown,Heart,Sun,Moon,Snowflake,Anchor,Knight,Clover,Spark,Diamond,Umbrella,Note');
  COLS.forEach(c => assert.equal(c.length, 4)); EMB.forEach(e => assert.equal(e.length, 3));
  assert.ok(COLS.every(c => c[3]) && EMB.every(e => e[2]));
});
