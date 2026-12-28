// The admin page's Code map (_docs/site/code-map.md): the script that makes it from the repo, the viewer that draws it,
// and the admin page that opens it. None of this fails just because the saved map is behind the code: that is what
//   node .claude/scripts/gen_code_map.mjs --check
// is for. These check that the three parts still fit each other.
'use strict';
const { test } = require('node:test'), assert = require('node:assert/strict'), fs = require('node:fs'), path = require('node:path');
const { fn, src, ROOT } = require('./lib.js');
const ADMIN = 'd06440218d1813a3/index.html', DIR = path.join(ROOT, 'e63334287a3deaa3/d06440218d1813a3/codemap');
const V = require(path.join(DIR, 'viewer.js'));
const gen = () => import(path.join(ROOT, '.claude/scripts/gen_code_map.mjs'));
let made; const map = async () => made || (made = (await gen()).buildMap());

test('the map can be made from the repo as it is, and holds together', async () => {
  const m = await map(), ids = new Set(m.files.map(f => f.id)), groups = new Set(m.groups.map(g => g.id));
  assert.equal(m.format, 'ascoding-code-map/1');
  assert.ok(m.files.length > 50 && m.links.length > 100 && m.places.length > 50, 'the map is much smaller than it was');
  assert.equal(ids.size, m.files.length, 'a file is on the map twice');
  for (const f of m.files) { assert.ok(fs.existsSync(path.join(ROOT, f.id)), f.id); assert.ok(groups.has(f.group), f.id + ' is in no listed group: ' + f.group); assert.ok(f.label && f.label.length < 40, f.id); }
  for (const l of m.links) assert.ok(ids.has(l.from) && ids.has(l.to) && l.from !== l.to && l.how, JSON.stringify(l));
  for (const p of m.places) { assert.ok(!ids.has(p.id), p.id + ' is drawn and listed'); for (const f of p.loads) assert.ok(ids.has(f), p.id + ' loads ' + f + ', which is not on the map'); }
  for (const s of m.tour) assert.ok(ids.has(s.file) && s.title && s.text && !/\{\w+\}/.test(s.title + s.text), JSON.stringify(s));
  // things everyone knows to be true of this site, so a change in how files are read shows up here
  const has = (a, b, how) => m.links.some(l => l.from === a && l.to === b && (!how || l.how === how));
  assert.ok(has('index.html', 'account/account.js', 'loads'), 'the home page loads account.js');
  assert.ok(has('functions/api/wallet/buy.js', 'functions/_wallet.js', 'imports'), 'the wallet functions import _wallet.js');
  assert.ok(has('e63334287a3deaa3/social.js', 'e63334287a3deaa3/adminkey.js'), 'social.js seals with adminkey.js');
  assert.ok(has('e63334287a3deaa3/wallet.js', 'functions/api/wallet/index.js', 'calls'), 'wallet.js calls the wallet function');
  assert.ok(m.places.filter(p => p.loads.includes('e63334287a3deaa3/stats.js')).length > 30, 'most games load stats.js');
  // the count of lines of code: the whole repo's, so far more than the files on the map hold, and no outside library in it
  assert.ok(Number.isInteger(m.code.lines) && m.code.lines > m.files.reduce((n, f) => n + f.lines, 0) && m.code.files > m.files.length + m.places.length / 2, JSON.stringify(m.code));
});

test('the script reads tags, lists and paths in code, and not the pieces of an address', async () => {
  const { refsIn, apiCallsIn, givesIn, readIndex, openingWords, codeOnly, countLines, buildMap } = await gen();
  assert.deepEqual(['', 'a', 'a\n', 'a\nb', 'a\nb\n', '\n\n'].map(s => countLines(Buffer.from(s))), [0, 1, 1, 2, 2, 2]);
  const made = { 'a.js': 'x\ny\n', 'b/c.html': '<p>\n</p>', 'lib/big.js': '1\n2\n3\n4\n', 'd.min.js': 'z\n', 'notes.md': 'words\n' };
  const small = buildMap({ files: Object.keys(made), read: f => made[f], bytes: f => Buffer.from(made[f]), config: { files: ['a.js'], groups: [{ id: 'site', name: 'Every page', about: '' }], code: ['**.js', '**.html'], notCode: ['lib/**', '**.min.js'] } });
  assert.deepEqual(small.code, { lines: 4, files: 2 }, 'outside libraries and files that are not code stay out of the count');
  const page = refsIn('a/index.html', '<link rel="stylesheet" href="/site.css?v=2"><link rel="icon" href="/i.png"><script src="../kit.js"></script><div data-looks="../lookfx.js locker.js"></div><a href="/about/">x</a>');
  assert.deepEqual(page.map(r => r.how + ' ' + r.ref), ['loads /site.css?v=2', 'loads ../kit.js', 'links to /about/', 'loads when needed ../lookfx.js', 'loads when needed locker.js']);
  const js = refsIn('a/x.js', "var BASE = '/a/'; s.src = BASE + 'late.js'; p === BASE + d + '/index.html'; location.replace('/a/'); import('./m.js'); fetch('/data/list.json')");
  assert.deepEqual(js.map(r => r.how + ' ' + r.ref).sort(), ['imports ./m.js', 'links to /a/', 'loads when needed /data/list.json', 'loads when needed late.js']);
  assert.deepEqual(refsIn('a/x.css', '@import url("/pages.css");').map(r => r.how + ' ' + r.ref), ['imports /pages.css']);
  assert.deepEqual(apiCallsIn("var API = '/api/'; call('wallet/buy'); fetch('/api/owned'); get(API + 'prices?log=1'); has.call(d, 'left'); say('Two words')").sort(), ['owned', 'prices', 'wallet/buy']);
  // an example in a comment is not code: a header that shows its own script tag, a note that names a server function
  const noted = codeOnly('a/x.js', "/*\n * Use: <script src=\"/a/kit.js\"></script>\n * Sold by /api/checkout.\n */\n  // Puffer Party (see party.js)\nvar u = 'https://x.test/y.js'; // kept\ns.src = '/a/real.js';");
  assert.equal(noted.split('\n').length, 7); assert.deepEqual(refsIn('a/x.js', noted).map(r => r.ref), ['https://x.test/y.js', '/a/real.js']); assert.deepEqual(apiCallsIn(noted), []);
  assert.deepEqual(refsIn('a/index.html', codeOnly('a/index.html', '<!-- <script src="/old.js"></script> --><script src="/new.js"></script>')).map(r => r.ref), ['/new.js']);
  assert.deepEqual(apiCallsIn("x = 'left/right'"), [], 'a path in a file that never talks to the server is not a call');
  assert.deepEqual(givesIn('window.Shop = {}; window.x = 1; if (window.Shop == null) {} window.Kit=function(){}'), ['Shop', 'Kit']);
  const ix = readIndex('## Games\n- [Slither Snake](_docs/games/coil.md) `e63334287a3deaa3/coil/`: a snake arena\n## Pages, shared scripts and tools\n- `e63334287a3deaa3/netrelay.js` [notes](_docs/site/netrelay.md): the game relay (with `colyseus.js`)\n');
  assert.equal(ix.names['e63334287a3deaa3/coil'], 'Slither Snake'); assert.equal(ix.kinds['e63334287a3deaa3/coil'], 'game');
  assert.equal(ix.notes['e63334287a3deaa3/netrelay.js'], '_docs/site/netrelay.md'); assert.deepEqual(ix.beside['e63334287a3deaa3/colyseus.js'], ['e63334287a3deaa3/netrelay.js']);
  assert.equal(openingWords('x.js', "/*\n * The shop inside every game.\n *\n * More.\n */\nvar a;"), 'The shop inside every game.');
  assert.equal(openingWords('x.js', "'use strict';\n// One line.\n// Two.\nvar a;"), 'One line. Two.');
});

test('what the script seals, the admin page opens', async () => {
  const { seal } = await gen(), keys = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveKey']);
  const pub = await crypto.subtle.exportKey('jwk', keys.publicKey), real = src('adminkey.js');
  const mine = real.replace(/"x": "[^"]+"/, '"x": "' + pub.x + '"').replace(/"y": "[^"]+"/, '"y": "' + pub.y + '"');   // a throwaway key in the real file's place
  assert.notEqual(mine, real);
  const thing = { format: 'ascoding-code-map/1', files: [{ id: 'a.js', own: 'A note with <script> and "quotes" – and é.' }] }, box = await seal(thing, mine);
  assert.match(box, /^1\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+\.[A-Za-z0-9+/=]+$/);
  const openBox = new Function('PRIV', 'unb64', 'return ' + fn(ADMIN, 'async function openBox'))(keys.privateKey, new Function('return ' + fn(ADMIN, 'function unb64'))());
  assert.deepEqual(await openBox(box), thing);
  await assert.rejects(openBox(await seal(thing, real)), 'a box sealed to the real key opens only with the real codes');
});

test('the saved map is one this script made, and --check can tell what changed', async () => {
  const { stampOf, compare, keyMark, boxMark, FORMAT } = await gen(), saved = JSON.parse(fs.readFileSync(path.join(DIR, 'stamp.json'), 'utf8')), box = fs.readFileSync(path.join(DIR, 'map.txt'), 'utf8');
  assert.equal(saved.format, FORMAT); assert.match(box.trim(), /^1\.[^.\s]+\.[^.\s]+\.[^.\s]+$/);
  assert.equal(Object.keys(saved.sums).length, saved.files);
  assert.equal(saved.box, boxMark(box), 'map.txt and stamp.json are not from the same run: run gen_code_map.mjs');
  assert.equal(saved.key, keyMark(src('adminkey.js')), 'the admin key changed after the map was sealed: run gen_code_map.mjs');
  assert.notEqual(keyMark(src('adminkey.js').replace(/"x": "./, '"x": "~')), saved.key);
  const copy = async () => JSON.parse(JSON.stringify(await map())), now = stampOf(await map()); assert.ok(compare(now, now).same);
  const longer = await copy(); longer.files[1].lines += 50; longer.made = '2030-01-01'; longer.commit = 'other';
  assert.ok(compare(now, stampOf(longer)).same, 'a file that only got longer, on another day, is not behind');
  const m2 = await copy(); m2.files[0].note += ' (changed)'; const gone = m2.files.pop().id; m2.links = m2.links.filter(l => l.from !== gone && l.to !== gone);
  const d = compare(now, stampOf(m2));
  assert.ok(!d.same && d.gone.includes(gone) && d.changed.includes(m2.files[0].id) && !d.added.length, JSON.stringify(d));
  const m3 = await copy(); m3.tour.pop(); assert.ok(compare(now, stampOf(m3)).rest);
});

test('the viewer puts every file on the board, at a phone\'s width and a computer\'s, with no two cards touching', async () => {
  const m = await map();
  for (const w of [320, 760, 1100, 1800]) {
    const L = V.layout(m, w), cards = Object.entries(L.cards);
    assert.equal(cards.length, m.files.length); assert.ok(L.w <= Math.max(w, V.CARD_W + 24 + V.EDGE), 'the board is wider than its room at ' + w + ': ' + L.w);
    assert.ok(Math.max(...L.blocks.map(b => b.x + b.w)) + V.EDGE <= L.w, 'no room at the right for a line that loops out of a column, at ' + w);
    for (const [id, c] of cards) {
      const b = L.blocks.find(x => x.id === m.files.find(f => f.id === id).group);
      assert.ok(c.x >= b.x && c.y >= b.y && c.x + c.w <= b.x + b.w && c.y + c.h <= b.y + b.h, id + ' is outside its group at ' + w);
    }
    for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) { const a = cards[i][1], b = cards[j][1]; assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, cards[i][0] + ' overlaps ' + cards[j][0] + ' at ' + w); }
    for (let i = 0; i < L.blocks.length; i++) for (let j = i + 1; j < L.blocks.length; j++) { const a = L.blocks[i], b = L.blocks[j]; assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, a.id + ' overlaps ' + b.id + ' at ' + w); }
    for (const l of m.links) assert.match(V.wire(L.cards[l.from], L.cards[l.to]), /^M[\d.]+ [\d.]+ C[\d. -]+$/);
  }
  for (const n of [0, 7, 157]) { const room = Math.floor((V.CARD_W - 20 - (n ? 8 + 7 * String(n).length : 0)) / 7.3); assert.ok(V.fit('x'.repeat(60), n).length <= room && V.fit('abc.js', n) === 'abc.js', 'a long name is cut to fit beside ' + n); }
});

test('the graph puts a file above the files it needs, keeps every card inside its group, and counts the lines between groups', async () => {
  const m = await map(), groupOf = Object.fromEntries(m.files.map(f => [f.id, f.group]));
  for (const shape of [1.6, 0.7]) {
    const L = V.flow(m, shape), cards = Object.entries(L.cards), block = Object.fromEntries(L.blocks.map(b => [b.id, b]));
    assert.equal(L.kind, 'flow'); assert.equal(cards.length, m.files.length);
    for (const [id, c] of cards) {
      const b = block[groupOf[id]];
      assert.ok(c.x >= b.x && c.y >= b.y && c.x + c.w <= b.x + b.w && c.y + c.h <= b.y + b.h, id + ' is outside its group');
    }
    for (let i = 0; i < cards.length; i++) for (let j = i + 1; j < cards.length; j++) {
      const a = cards[i][1], b = cards[j][1];
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, cards[i][0] + ' and ' + cards[j][0] + ' overlap');
    }
    for (let i = 0; i < L.blocks.length; i++) for (let j = i + 1; j < L.blocks.length; j++) {
      const a = L.blocks[i], b = L.blocks[j];
      assert.ok(a.x + a.w <= b.x || b.x + b.w <= a.x || a.y + a.h <= b.y || b.y + b.h <= a.y, a.id + ' and ' + b.id + ' overlap');
    }
    assert.ok(L.blocks.every(b => b.x >= 0 && b.y >= 0 && b.x + b.w <= L.w + 0.5 && b.y + b.h <= L.h + 0.5), 'a group is off the map');
    // every line is drawn once: inside its group as a line of its own, or counted on the arrow between two groups
    const inside = m.links.filter(l => groupOf[l.from] === groupOf[l.to]).length, across = L.bundles.reduce((n, b) => n + b.n, 0);
    assert.equal(L.edges.length, inside); assert.equal(inside + across, m.links.length);
    assert.ok(L.bundles.every(b => b.from !== b.to && block[b.from] && block[b.to]));
    const down = L.edges.filter(e => L.cards[e.to].y > L.cards[e.from].y).length;
    assert.ok(down >= L.edges.length * 0.75, 'only ' + down + ' of ' + L.edges.length + ' lines run downward');
  }
  assert.ok(V.flow(m, 0.7).w < V.flow(m, 1.6).w, 'an upright phone gets a narrower graph');
  // made-up cases: a chain, and two files that need each other
  assert.deepEqual(V.ranksOf(['a', 'b', 'c', 'd'], [['a', 'b'], ['b', 'c'], ['a', 'c']]), { a: 0, b: 1, c: 2, d: 0 });
  const loop = V.ranksOf(['x', 'y', 'z'], [['x', 'y'], ['y', 'x'], ['y', 'z']]);
  assert.equal(loop.x, 0); assert.equal(loop.y, 1); assert.equal(loop.z, 2);
  const S = V.flow(V.sample()), sc = S.cards;
  assert.ok(sc['kit/signin.js'].y > sc['kit/scores.js'].y, 'in the sample, scores.js sits above signin.js, which it needs');
  // an arrow between two groups runs from the edge of one to the edge of the other, and the arrow back is not on top of it
  const A = { id: 'a', x: 0, y: 0, w: 100, h: 50 }, B = { id: 'b', x: 0, y: 200, w: 100, h: 50 }, ab = V.bundle(A, B), ba = V.bundle(B, A);
  assert.match(ab.d, /^M[\d.-]+ 50 Q/); assert.match(ab.d, / 200$/); assert.notEqual(ab.x, ba.x);
  assert.match(V.link({ x: 0, y: 0, w: 10, h: 10 }, { x: 0, y: 50, w: 10, h: 10 }), /^M5 10 C.* 5 50$/);
});

test('the viewer finds a file by its name or its notes, and a game by its name', async () => {
  const m = await map();
  assert.equal(V.find(m, 'wallet').files[0], 'e63334287a3deaa3/wallet.js');
  const coil = m.places.find(p => p.id === 'e63334287a3deaa3/coil/index.html');   // whatever the game is called today
  assert.equal(V.find(m, coil.name).places[0], coil.id); assert.equal(V.find(m, coil.name.toUpperCase()).places[0], coil.id);
  const tiny = { files: [{ id: 'a/one.js', label: 'one.js', note: 'Scores and bests', own: '', gives: ['Kit'] }, { id: 'a/two.js', label: 'two.js', note: 'The shop', own: 'Sells hats.', gives: [] }], places: [] };
  assert.deepEqual(V.find(tiny, 'bests').files, ['a/one.js']); assert.deepEqual(V.find(tiny, 'hats shop').files, ['a/two.js']); assert.deepEqual(V.find(tiny, 'kit').files, ['a/one.js']); assert.deepEqual(V.find(tiny, 'one two').files, []);
  assert.deepEqual(V.find(m, 'no such thing at all'), { files: [], places: [] }); assert.deepEqual(V.find(m, '  '), { files: [], places: [] });
  const a = V.around(m, 'e63334287a3deaa3/adminkey.js'); assert.ok(a.neededBy.length >= 3 && a.needs.length === 0);
  const s = V.sample(), ids = new Set(s.files.map(f => f.id));
  for (const l of s.links) assert.ok(ids.has(l.from) && ids.has(l.to)); for (const t of s.tour) assert.ok(ids.has(t.file)); for (const p of s.places) for (const f of p.loads) assert.ok(ids.has(f));
});

test('the admin page says what the map shows, and says so when the saved map is an older kind', async () => {
  const mapLine = new Function('return ' + fn(ADMIN, 'function mapLine'))(), m = await map();
  assert.match(mapLine({ ...m, made: '2026-12-25', gaps: [], code: { lines: 1234567, files: 9 } }), new RegExp('^\u2713 Your own code map, complete\\. 1,234,567 lines of code written so far\\. The map: the ' + m.files.length + ' files the pages and games share, as they were on December 25, 2026\\.'));
  assert.match(mapLine({ ...m, made: '2026-12-25', gaps: [], code: undefined }), /^\u2713 Your own code map, complete\. The map: the /);   // a map saved before the count was added
  assert.match(mapLine({ ...m, gaps: ['a', 'b'] }), /^Your own code map, with 2 things to tidy \(its opening panel says what\)\. /); assert.match(mapLine({ ...m, gaps: ['a'] }), /with 1 thing to tidy/);   // no tick: the line stays plain, not green
  assert.match(src(ADMIN), /note\.style\.color=note\.textContent\.charAt\(0\)==='\\u2713'\?'var\(--up\)'/);
  assert.match(mapLine({ project: { analyzedAt: '2026-12-25' }, nodes: [] }), /older kind/); assert.match(mapLine(null), /older kind/);
  assert.match(src(ADMIN), /f\.src='codemap\/'/);
});

test('the map\'s page runs only its own two files, and the viewer never fetches or writes HTML', () => {
  const page = fs.readFileSync(path.join(DIR, 'index.html'), 'utf8'), csp = /Content-Security-Policy" content="([^"]+)"/.exec(page)[1], js = fs.readFileSync(path.join(DIR, 'viewer.js'), 'utf8');
  assert.match(csp, /default-src 'none'/); assert.match(csp, /script-src 'self'(;|$)/); assert.doesNotMatch(csp, /unsafe-inline|unsafe-eval|connect-src|\*/);
  assert.deepEqual([...page.matchAll(/<script\b[^>]*>/g)].map(x => x[0]), ['<script src="viewer.js?v=' + /viewer\.js\?v=(\w+)/.exec(page)[1] + '">']);
  assert.doesNotMatch(page, /\son\w+=|style="/); assert.match(page, /<span id="done" class="done" hidden><\/span>/);
  assert.match(fs.readFileSync(path.join(DIR, 'viewer.css'), 'utf8'), /--accent:#86efac/, 'the map is green: the colour of a finished thing');                                 // the policy would stop them anyway: nothing inline
  assert.doesNotMatch(js, /\bfetch\s*\(|XMLHttpRequest|WebSocket|EventSource|sendBeacon|\bimport\s*\(|innerHTML|outerHTML|insertAdjacentHTML|document\.write|\beval\s*\(|new Function/);
  for (const id of ['zin', 'zout', 'zfit', 'arr']) assert.match(page, new RegExp('<button[^>]* id="' + id + '"'), 'the map has no ' + id + ' button');   // zoom, fit, and back to columns
  assert.doesNotMatch(js, /setAttribute\('style'/, 'a style attribute is refused by the page\'s policy: use .style');
  assert.deepEqual(fs.readdirSync(DIR).sort(), ['index.html', 'map.txt', 'stamp.json', 'viewer.css', 'viewer.js']);
});
