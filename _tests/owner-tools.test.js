// The owners' own tools (Motion Lab, the engine demo, the model viewers, the games' test and workshop pages) never open
// to players: each one has the lock, e63334287a3deaa3/tools-gate.js, as its first script. This fails when one has none,
// and when a page is hidden from search, or missing from sitemap.xml, with no lock and nobody has said that it may open.
'use strict';
const test = require('node:test'), assert = require('node:assert'), vm = require('vm'), fs = require('fs'), path = require('path');
const { src, fn, BR, ROOT } = require('./lib.js');
const LOCK = '<script src="/e63334287a3deaa3/tools-gate.js"></script>';
const B = 'e63334287a3deaa3/';

// Every page in the repo, as /its/path.html. Folders that start with . or _ are not published.
const pages = (function walk(dir) {
  return fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true }).flatMap(e => /^[._]|^node_modules$/.test(e.name) ? [] :
    e.isDirectory() ? walk(dir + e.name + '/') : /\.html$/.test(e.name) ? [dir + e.name] : []);
})('');
const text = p => fs.readFileSync(path.join(ROOT, p), 'utf8');

// What makes a page a tool: where it is. These two belong to motionkit/, which the games load and which is copied here whole.
const NOT_LOCKED_YET = [B + 'motionkit/starter.html', B + 'motionkit/tools/sheet.html'];
const tools = pages.filter(p => (/(^|\/)(tools|tests)\//.test(p) || p.startsWith(B + 'motion-lab/') || p.startsWith('lib/engine/')) && !NOT_LOCKED_YET.includes(p));

// Hidden, and open on purpose to someone with the address. A new name here is an owner's decision.
const OPEN = ['404.html', 'offline.html', 'terms/index.html',
  B + 'd06440218d1813a3/index.html',                  // the admin page, which asks for its own sign-in
  'analytics/analytics.html',                         // asks for its own sign-in
  B + 'd06440218d1813a3/codemap/index.html',          // sealed: it needs the admin password
  B + 'shop/index.html', B + 'hivefix/index.html', 'intro/index.html',
  B + 'warzone/index.html', 'warzone/index.html'];    // a game that opens from its own address (WZ_BY_ADDRESS), and the page that sends you to it
const OLD_GAMES = ['abyssal', 'back-four', 'crossbar', 'crosslet', 'deadline-day', 'flickerwood', 'fourcast', 'hail-mary', 'journeyman', 'kartwheel',
  'outline', 'overland', 'patchwork-tower', 'quarry', 'quartets', 'rumble-karts', 'scout-report', 'sleight', 'starhop', 'stat-duel', 'teamsheet',
  'tidewick', 'top-bins', 'unfurl', 'warmer'].map(g => B + g + '/index.html');   // archived or secret, and never locked

test('every owner tool has the lock, before any other script', () => {
  assert.ok(tools.length >= 16, 'only ' + tools.length + ' tool pages found');
  assert.ok(tools.includes(B + 'motion-lab/index.html'));
  for (const p of tools) {
    const s = text(p), first = s.search(/<script/i);
    assert.ok(first >= 0 && s.startsWith(LOCK, first), p + ' opens without the lock: put ' + LOCK + ' straight after its charset line');
    assert.ok(s.slice(0, first).replace(/<!--[\s\S]*?-->/g, '').search(/<(link|style|body|img|iframe)\b/i) < 0, p + ' loads something before the lock');
  }
});

test('no other hidden page opens without a lock', () => {
  const listed = new Set([...src('/sitemap.xml').matchAll(/<loc>\s*https?:\/\/[^/]+\/([^<]*?)\s*<\/loc>/g)].map(m => m[1]));
  assert.ok(listed.size > 100, 'sitemap.xml could not be read');
  const loose = pages.filter(p => {
    const s = text(p), u = p.replace(/index\.html$/, '');
    const hidden = /<meta name="robots" content="noindex/i.test(s) || ![u, u.replace(/\.html$/, '')].some(x => listed.has(x));
    const locked = /<script src="[^"]*(tools|tycoon)-gate\.js"/.test(s) || /_PREVIEW\s*=\s*true/.test(s);
    return hidden && !locked && !/http-equiv="refresh"/.test(s) && !p.startsWith('go/');   // go/ and the refresh pages only send you on
  }).filter(p => !OPEN.includes(p) && !OLD_GAMES.includes(p) && !NOT_LOCKED_YET.includes(p));
  assert.deepStrictEqual(loose, [], 'hidden, but open to anyone with the address');
});

// The lock itself, run with a stand-in page.
function open(where, held = {}, lang = 'en-US') {
  const store = o => ({ o, getItem: k => (k in o ? o[k] : null), setItem: (k, v) => { o[k] = String(v); } });
  const u = new URL(where), out = { wrote: '', reloads: 0 }, loaded = [];
  const w = { location: { protocol: u.protocol, hostname: u.hostname, reload: () => out.reloads++ }, navigator: { language: lang },
    sessionStorage: store({ ...held.session }), localStorage: store({ ...held.local }), Promise,
    document: { documentElement: {}, head: { appendChild: s => { out.script = s; } }, write: h => { out.wrote += h; }, querySelector: () => null,
      createElement: () => ({}), addEventListener: (k, f) => loaded.push(f) } };
  w.window = w;
  vm.runInNewContext(src('tools-gate.js'), w);
  loaded.forEach(f => f());
  return Object.assign(out, { w, locked: w.TOOL_LOCKED === true });
}
const LIVE = 'https://ascoding11.com/motion-lab';

test('it locks on the live site and nowhere we work', () => {
  for (const u of [LIVE, 'https://ascoding11.github.io/lib/engine/demo.html', 'http://localhost.example.com/', 'https://127.0.0.1.example.com/']) {
    const p = open(u);
    assert.ok(p.locked, u + ' opened');
    assert.match(p.wrote, /Not available yet/);
    assert.ok(p.wrote.endsWith('<plaintext hidden>'), 'the rest of the page still runs');
  }
  for (const u of ['http://localhost:8000/x', 'http://127.0.0.1:8123/x', 'file:///repo/x.html']) assert.ok(!open(u).locked && !open(u).wrote, u + ' is locked');
  assert.match(open(LIVE, {}, 'es-MX').wrote, /Todavía no está disponible/);
  assert.match(open(LIVE, { local: { 'lang:v1': 'en' } }, 'es-MX').wrote, /Not available yet/);
});

test('the flag from the admin page opens it, and so does a captain', async () => {
  assert.ok(!open(LIVE, { session: { 'tools:preview': '1' } }).locked);
  assert.ok(!open(LIVE, { local: { 'tools:preview': '1' } }).locked);
  const answer = async captain => {
    const p = open(LIVE);
    assert.match(p.script.src, /captains\.js$/);
    p.w.BackRoomCaptains = { ready: Promise.resolve(captain), onChange() {} };
    p.script.onload();
    await new Promise(r => setImmediate(r));
    return [p.reloads, p.w.sessionStorage.o['tools:preview']];
  };
  assert.deepStrictEqual(await answer(null), [0, undefined], 'a visitor got in');
  assert.deepStrictEqual(await answer({ name: 'x' }), [1, '1']);
  assert.match(fn('d06440218d1813a3/index.html', 'function loadMotion('), /tools:preview/, 'the admin page no longer opens Motion Lab');
});
