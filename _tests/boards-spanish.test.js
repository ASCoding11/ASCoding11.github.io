// The Leaderboards in Spanish: every board's name, tab and unit has Spanish, the two award lines are written in it, and
// a page that only borrows leaderboard.js keeps its own Spanish for the two words that mean something else there.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict');
const { src, fn } = require('./lib.js');

// Run leaderboard.js with a stand-in page, up to where a page that borrows it stops, and keep the words it adds.
function load(borrowed, lang) {
  const words = {}, attrs = { hasAttribute: n => n === 'data-lib' && borrowed, getAttribute: () => null, src: '' };
  const w = { BackRoomLang: { add: d => Object.assign(words, d), get: () => lang || 'es', t: s => words[s] || s, set() {} } };
  const doc = { currentScript: attrs, addEventListener() {}, getElementById: () => null, querySelector: () => null, querySelectorAll: () => [], readyState: 'loading' };
  const f = new Function('window', 'document', 'BackRoomLang', 'navigator', 'localStorage', src('leaderboard.js'));
  try { f(w, doc, w.BackRoomLang, {}, { getItem: () => null, setItem() {} }); } catch (e) { if (borrowed) throw e; } // the full page needs a real document; the words are added first
  return { words, boards: w.BackRoomBoards };
}
// The words lang.js would match: an exact text, or a pattern with {names} in it that fits the whole text.
const esc = t => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const patterns = words => Object.keys(words).filter(k => k.includes('{')).map(k => new RegExp('^' + k.split(/\{\w+\}/).map(esc).join('(.+?)') + '$'));

// Names that stay as they are in both languages: tracks, characters, modes named like a title, and words Spanish shares.
const SAME = /^(\d+\. )?(Elo|Mega|Total|Economy|Escapes|Business Class.*|Birdies|Touchdowns|Blowfish Brawl.*|Gloomwardens|K\/D)$/;

test('every board has a Spanish name and tab', () => {
  const { words } = load(false), pats = patterns(words);
  const shared = src('lang.js') + src('es.js'); // the Back Room's own words
  const missing = [], text = src('leaderboard.js').slice(src('leaderboard.js').indexOf('  var GAMES = ['));
  const games = text.slice(0, text.indexOf('\n  ];'));
  // Rampline's tracks ("1. First Gear") and Asteroid Run's characters ("Longest Endless run · Pip") keep their names.
  const names = new Set([...games.matchAll(/ l: '(?:\d+\. |[^']* · )([^']+)'/g)].map(m => m[1]));
  for (const m of games.matchAll(/\b(l|chip): '((?:[^'\\]|\\.)*)'/g)) {
    const s = m[2].replace(/\\'/g, "'");
    if (!words[s] && !pats.some(p => p.test(s)) && !SAME.test(s) && !names.has(s.replace(/^\d+\. /, '')) && !shared.includes("'" + s + "':") && !shared.includes('"' + s + '":')) missing.push(s);
  }
  assert.deepEqual([...new Set(missing)], []);
});

test('the award lines are written in the player’s language', () => {
  const make = (name, es) => new Function('isEs', 'fmtN', 'ACE_MIN', 'CRACK_MIN', fn('leaderboard.js', 'function ' + name + '(') + '; return ' + name + ';')(() => es, n => String(n), 3, 25);
  const two = { n: 4, who: [{ n: 'Ann', uid: 'a' }, { n: 'Bo', uid: 'b' }] }, me = u => u === 'a';
  assert.match(make('aceLine', false)(two, me), /^Ann \(you\) and Bo, leading 4 tracks each\. It goes to/);
  assert.match(make('crackerLine', false)(null), /^unclaimed\. Nobody has 25 kills yet\. It goes to/);
  assert.match(make('aceLine', true)(two, me), /^Ann \(tú\) y Bo, leading 4 tracks each\./); // names here; lang.js does the sentence
  // Each English sentence has a Spanish pattern that fits all of it.
  const pats = patterns(load(true).words);
  for (const name of ['aceLine', 'crackerLine']) for (const a of [null, two, { n: 9, who: [two.who[1]] }])
    { const s = make(name, true)(a, me); assert.ok(pats.some(p => p.test(s)), s); }
});

test('a page that borrows the script keeps its own words for Classic and Finished', () => {
  assert.equal(load(true).words.Classic, undefined); assert.equal(load(true).words.Finished, undefined);
  assert.equal(load(false).words.Classic, 'Clásico'); assert.equal(load(false).words.Finished, 'Terminados');
});
