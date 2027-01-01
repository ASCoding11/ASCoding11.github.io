// The party's Play together and Playing now's Join type the room into a game's own menu and press its button (GAMES in party.js).
// If a game's menu uses other names than its row says, everyone just ends up at the menu, so every row is checked against its page.
'use strict';
const test = require('node:test'), assert = require('node:assert');
const { src } = require('./lib.js');
const party = src('party.js'), at = party.indexOf('var GAMES = [');
// a game's page with its own scripts: some keep their code in files of their own, and some add those to the page later ('js/online.js' in a list)
const whole = d => { const html = src(d + '/index.html'); return [html, ...[...html.matchAll(/<script[^>]*\ssrc="(?!\.\.|https?:|\/)([^"?]+\.js)|'(js\/[\w-]+\.js)'/g)].map(m => src(d + '/' + (m[1] || m[2])))].join('\n'); };
const GAMES = new Function('return ' + party.slice(at + 12, party.indexOf('\n  ];', at) + 4))();

for (const g of GAMES) if (!g.solo) test(`${g.n}: the party can join its rooms`, () => {
  const page = whole(g.d), ids = g.ids || { name: 'name', room: 'room', join: 'joinRoom' };
  for (const k of ['name', 'room', 'join']) assert.match(page, new RegExp(`id="${ids[k]}"`), `${g.d} has no #${ids[k]} (${k})`);
  if (g.nk) { const pre = g.nk.replace(/[^:_-]+$/, ''); assert.ok(page.includes(g.nk) || page.includes(`'${pre}'`) && page.includes("'" + g.nk.slice(pre.length) + "'"), `${g.d} saves the name under another key than ${g.nk}`); }
  if (g.pre == null) assert.ok(page.includes(g.k + '-'), `${g.d} has no rooms called ${g.k}-…`);
  assert.ok(g.max >= 2, 'a room for one');
});
test('every party game with rooms is a different game', () => { const k = GAMES.map(g => g.k); assert.strictEqual(new Set(k).size, k.length); });
