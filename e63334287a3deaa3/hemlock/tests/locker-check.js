/*
 * Checks Hunger Trials' Locker (../locker.js) in a real browser: node + Playwright, nothing real reached.
 *   python3 -m http.server 8962        (from the repo root, in another terminal)
 *   node e63334287a3deaa3/hemlock/tests/locker-check.js [looks|contrast|page|buy|play|wire|room|same|cost ...]     (no name: all of them)
 * PORT or BASE choose the address; SHOTS a folder to put pictures in. Ends with 1 if anything failed.
 *
 *   looks      every look draws, and draws differently from plain and from the others; gear stays by the body, a pack
 *              inside the plain pack's room, a bow the plain bow's size; hit shapes and moving parts are the same
 *   contrast   the hiding game's fairness: how far each outfit's colours are (CIE Lab, delta E) from the arena's own
 *              bushes, grass, bark, rock and water as the game draws them, by day and by night, against the free looks
 *   page       nobody else sees a trace; captains' Locker at three sizes and in Spanish
 *   buy        once on sale: a player who is no captain tries on, sees the odds, opens the shop, wears what they won
 *   play       earned looks unlock exactly when they say; the winner's move stops when they move
 *   wire       the look's line with what is worn at its end: there and back, an old one, junk, and read by a page from before
 *   room       two players and an onlooker in one room (?net=local); a database that turns the line down
 *   same       with the Locker off: what is sent and every pixel drawn are those of the same game without its scripts
 *   cost       twelve dressed players against twelve plain ones, on Fast: draw calls and triangles
 */
'use strict';
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), git = require('child_process').execFileSync;
const BASE = process.env.BASE || 'http://localhost:' + (process.env.PORT || 8962), GAME = BASE + '/e63334287a3deaa3/hemlock/', DIR = path.join(__dirname, '..') + '/', SHOTS = process.env.SHOTS || '';
const BEFORE = 'd4c48f62';          // (the last commit of the game without the Locker, for `wire`)
let passed = 0, failed = 0;
const ok = (v, what) => { if (v) passed++; else { failed++; console.log('  FAILED  ' + what); } };
const errors = [];
let browser = null;
const old = f => git('git', ['show', BEFORE + ':e63334287a3deaa3/hemlock/' + f], { cwd: DIR, maxBuffer: 1 << 26 }).toString();
async function context(o) {
  o = o || {};
  const c = await browser.newContext(Object.assign({ viewport: { width: 900, height: 600 } }, o.ctx));
  c.asked = [];
  c.on('request', r => c.asked.push(r.url()));
  await c.route(u => u.origin !== new URL(BASE).origin, r => r.abort());
  if (o.live) await c.addInitScript(() => { window.__gameshopOpen = true; });   // as if payments were open (../../gameshop.js)
  // (a stand-in for a database that turns lines down: only in this test's copy of net.js. refuse: a test of the node)
  if (o.refuse) await c.route('**/hemlock/js/net.js', r => {
    const was = fs.readFileSync(DIR + 'js/net.js', 'utf8'), a = '    async join(room, node, cb) {\n      this.cb = cb;';
    if (was.split(a).length !== 2) throw new Error('net.js: the place for the refusing database has moved');
    r.fulfill({ contentType: 'text/javascript', body: was.replace(a, () => "    async join(room, node, cb) {\n      (window.__joins = window.__joins || []).push(node.lk || ''); if ((" + o.refuse + ")(node)) throw new Error('The database refused the room (test).');\n      this.cb = cb;") });
  });
  // (today's game without the Locker: its two scripts left out of the page. Not the files from before it, or every later
  // change to how the forest or the animals look would fail this)
  if (o.before) await c.route(u => /\/hemlock\/(index\.html)?$/.test(u.pathname), r => {
    const was = fs.readFileSync(DIR + 'index.html', 'utf8'), now = was.replace(/<script src="(\/e63334287a3deaa3\/lockerkit|locker)\.js"><\/script>\n?/g, '');
    if (was.split('<script').length - now.split('<script').length !== 2) throw new Error('index.html: the Locker\'s two scripts have moved');
    r.fulfill({ contentType: 'text/html', body: now });
  });
  if (o.live) await c.route('**/shop/catalog/hemlock.js', r => r.fulfill({ contentType: 'text/javascript', body: fs.readFileSync(DIR + '../shop/catalog/hemlock.js', 'utf8').replace("game: 'hemlock',", "game: 'hemlock', live: true,") }));
  if (o.init) await c.addInitScript(o.init);
  return c;
}
async function open(c, q) {
  const p = await c.newPage();
  p.on('pageerror', e => errors.push(e.message));
  p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource|ERR_/.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await p.goto(GAME + '?test' + (q || '')); await p.waitForFunction('window.__HK__ && HK.UI.screen', null, { timeout: 120000 });
  return p;
}
const shot = async (p, name) => { if (SHOTS) { fs.mkdirSync(SHOTS, { recursive: true }); await p.screenshot({ path: SHOTS + '/' + name + '.png' }); } };

const PART = {};
// ------------------------------------------------------------------------------------------------------------ looks
PART.looks = async () => {
  const c = await context(), p = await open(c, '&locker=1');
  const r = await p.evaluate(() => {
    const L = HK.Locker, kit = L.kit, st = kit.cfg.stage, out = { items: {}, n: {}, bad: [] };
    HK.settings.look = HK.lookOf({ s: 77, h: 1, c: 2, k: 3, b: 0, o: 0, f: 0, y: 0, e: 1, m: 0, w: 0, n: 0 });
    const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true }); R.setClearColor(0, 0);
    const W = 150, H = 200; R.setSize(W, H, false); st.setup(R);
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d', { willReadFrequently: true });
    const none = { outfit: 0, pack: 0, bow: 0, victory: 0 };
    const rnd = Math.random, pic = (slot, no) => { let s = 1; Math.random = () => (s = s * 16807 % 2147483647) / 2147483647; const q = pic1(slot, no); Math.random = rnd; return q; };
    const pic1 = (slot, no) => { st.show(Object.assign({}, none, { [slot]: no }), slot); let all = []; for (const y of slot === 'outfit' ? [0.3, 3.4] : [0.45]) { st.draw(R, slot, y, W / H, true); g.clearRect(0, 0, W, H); g.drawImage(R.domElement, 0, 0); all.push(...g.getImageData(0, 0, W, H).data); } return all; };
    // (the empty ground is no part of the picture, whether it is clear or, behind a bow, light: the colour of the bottom left corner)
    const diff = (a, b) => { let n = 0, m = 0; const q = (H - 1) * W * 4, bare = d => i => d[i + 3] < 40 || (d[q + 3] > 200 && Math.abs(d[i] - d[q]) + Math.abs(d[i + 1] - d[q + 1]) + Math.abs(d[i + 2] - d[q + 2]) < 8), A = bare(a), B = bare(b); for (let i = 0; i < a.length; i += 4) { if (A(i) && B(i)) continue; m++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; } return n / m; };
    for (const slot in kit.items) {
      const l = kit.items[slot], pics = [['plain', pic(slot, 0)]];
      const again = diff(pic(slot, 0), pics[0][1]); if (again > 0.04) out.bad.push(slot + ' plain draws differently twice: ' + again.toFixed(3));
      for (const it of l) {
        const q = pic(slot, it.no); let least = 1, who = '';
        for (const [n, o] of pics) { const d = diff(q, o); if (d < least) { least = d; who = n; } }
        pics.push([it.name, q]); out.items[slot + ' ' + it.name] = [+least.toFixed(3), who, it.rarity, !!it.earn, it.desc.length];
      }
      out.n[slot] = [l.filter(i => !i.earn).length, l.filter(i => i.earn).length];
    }
    // nor like anything free: each outfit against the free clothes, scarf or hood and headwear in every combination
    const LK = { s: 77, h: 1, c: 2, k: 3, b: 0, o: 0, f: 0, y: 0, e: 1, m: 0, w: 0, n: 0 }, as = o => { st.free(); HK.settings.look = HK.lookOf(Object.assign({}, LK, o)); st.setup(R); };
    const free = []; for (let o = 0; o < 3; o++) for (let n = 0; n < 3; n++) for (let w = 0; w < 4; w++) { as({ o, n, w }); free.push(pic('outfit', 0)); }
    as({}); out.free = {}; for (const it of kit.items.outfit) { const q = pic('outfit', it.no); out.free[it.name] = +Math.min(...free.map(f => diff(q, f))).toFixed(3); }
    // and every free choice still shows on someone wearing one (but clothes, which it covers, and headwear under a hat);
    // seen from close by, the head and shoulders, before and behind
    const bust = no => { const r0 = R.render; R.render = (s, c) => { c.fov = 7.5; c.updateProjectionMatrix(); const P = st.peek().who.pos; c.lookAt(P.x, P.y + 1.5, P.z); r0.call(R, s, c); }; const q = pic('outfit', no); R.render = r0; return q; };
    out.shows = {}; out.hats = []; out.moved = { y: 1 };
    const none1 = {}; for (const [k, v] of [['', 0], ['h', 0], ['h', 4], ['c', 4], ['k', 5], ['b', 2], ['m', 3], ['f', 2], ['y', 1], ['n', 1], ['n', 2], ['w', 1], ['w', 2], ['w', 3]]) {
      as(k ? { [k]: v } : {});
      for (const it of [{ no: 0, name: '' }].concat(kit.items.outfit)) { const q = bust(it.no), id = it.no; if (!k) { none1[id] = q; continue; } if (!id) { out.shows['0' + k + v] = +diff(q, none1[0]).toFixed(3); continue; } const hat = L.parts.O[id].look.wear && !L.parts.O[id].band; if (hat && out.hats.indexOf(it.name) < 0) out.hats.push(it.name); if (!(hat && k === 'w')) (out.shows[k + v] = out.shows[k + v] || {})[it.name] = +diff(q, none1[id]).toFixed(3); }
    }
    as({});
    st.free(); R.dispose();
    // the wire: every look goes there and back; anything else is plain
    const plain = JSON.stringify(none);
    for (const slot in kit.items) for (const it of kit.items[slot]) { const k = Object.assign({}, none, { [slot]: it.no }); if (JSON.stringify(kit.parse(kit.wireOf(k))) !== JSON.stringify(k)) out.bad.push('wire ' + slot + it.no); }
    out.longest = kit.wireOf({ outfit: 63, pack: 62, bow: 62, victory: 61 }).length;
    for (const j of [undefined, null, 5, {}, '', 'o99', 'z3', 'o1;p2', 'O1', 'o1 ', '<b>', 'o-1', 'o0001', 'o1'.repeat(30)]) if (JSON.stringify(kit.parse(j)) !== plain) out.bad.push('junk is not plain: ' + j);
    // gear against the body: over four builds, how far any of it is from the plain body's own surface
    const scene = new THREE.Scene(), far = {}, tris = {};
    const near = (P, geo) => {
      const cell = 0.06, map = new Map(), B0 = geo.attributes.position, I = geo.index.array, V = i => new THREE.Vector3(B0.getX(i), B0.getY(i), B0.getZ(i)), fl = v => Math.floor(v / cell);
      for (let i = 0; i < I.length; i += 3) { const t = new THREE.Triangle(V(I[i]), V(I[i + 1]), V(I[i + 2])), b = new THREE.Box3().setFromPoints([t.a, t.b, t.c]); for (let x = fl(b.min.x); x <= fl(b.max.x); x++) for (let y = fl(b.min.y); y <= fl(b.max.y); y++) for (let z = fl(b.min.z); z <= fl(b.max.z); z++) { const k = x + ',' + y + ',' + z; (map.get(k) || map.set(k, []).get(k)).push(t); } }
      const w = [0, 0], v = new THREE.Vector3(), q = new THREE.Vector3(), done = new Set();
      for (let i = 0; i < P.count; i += 2) { v.set(P.getX(i), P.getY(i), P.getZ(i)); const id = Math.round(v.x * 200) + ',' + Math.round(v.y * 200) + ',' + Math.round(v.z * 200); if (done.has(id)) continue; done.add(id);
        const h = v.y > 1.45 ? 1 : 0; let d = 0.2; for (let r = 0; r < 3 && d > r * cell - cell * 0.5 && d > w[h]; r++) for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) { if (Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) !== r) continue; const l = map.get((fl(v.x) + x) + ',' + (fl(v.y) + y) + ',' + (fl(v.z) + z)); if (l) for (const t of l) { t.closestPointToPoint(v, q); d = Math.min(d, q.distanceTo(v)); } }
        if (d > w[h]) w[h] = d; }
      return w; };
    const looks = [[77, 0, 0], [5, 1, 1], [901, 2, 1], [44, 0, 0]].map(([s, o, y], i) => HK.lookOf({ s, h: i, c: -1, k: -1, b: -1, o, f: -1, y, e: -1, m: 0, w: 0, n: 0 }));
    for (const [i, lk] of looks.entries()) {
      const ch = new HK.Char('t' + i, { name: '', color: HK.Match.COLORS[i], look: lk }); ch.reset(0, 0, 0, 0);
      ch.worn = none; const a = L.body(scene, ch), a1 = a.mk(1); const caps = JSON.stringify(ch.caps || 0);
      for (const it of kit.items.outfit) {
        ch.worn = Object.assign({}, none, { outfit: it.no }); const b = L.body(scene, ch), b1 = b.mk(1);
        const n0 = a1.geometry.attributes.position.count, P = b1.geometry.attributes.position;
        for (const nme in b1.geometry.attributes) { const A = b1.geometry.attributes[nme]; if (A.count !== P.count) out.bad.push(it.name + ': ' + nme + ' is short'); for (let j = 0; j < A.array.length; j++) if (!(Math.abs(A.array[j]) < 1e5)) { out.bad.push(it.name + ': bad number in ' + nme); break; } }
        const lo = L.parts.O[it.no].look, own = lo.wear ? HK.Body.make(scene, Object.assign({}, ch.look, { wear: lo.wear })) : null, o1 = own && own.mk(1), w = near(P, (o1 || a1).geometry); if (own) { o1.geometry.dispose(); HK.Body.drop(own); } const f = far[it.name] || (far[it.name] = [0, 0]); f[0] = Math.max(f[0], w[0]); f[1] = Math.max(f[1], w[1]);
        const t = tris[it.name] || (tris[it.name] = [0, 0]); t[0] = Math.max(t[0], b1.geometry.index.count / a1.geometry.index.count); t[1] = Math.max(t[1], b.lo.geometry.index.count / 3);
        if (JSON.stringify(ch.caps || 0) !== caps) out.bad.push(it.name + ' changes the hit shapes');
        b1.geometry.dispose(); HK.Body.drop(b);
      }
      // the plain pack's room: its three balls (rig.js), from the chest bone
      if (!i) for (const it of kit.items.pack) {
        ch.worn = Object.assign({}, none, { pack: it.no }); const b = L.body(scene, ch), k = b.mk(1, 'pack'), pk0 = a.mk(1, 'pack'), P = k.geometry.attributes.position, bx = new THREE.Box3();
        for (let j = pk0.geometry.attributes.position.count; j < P.count; j++) bx.expandByPoint(new THREE.Vector3(P.getX(j), P.getY(j), P.getZ(j)));
        const r = [bx.min.x, bx.max.x, bx.min.y, bx.max.y, bx.min.z, bx.max.z].map(v => +v.toFixed(3)); (out.pack = out.pack || {})[it.name] = r;
        if (r[0] < -0.165 || r[1] > 0.165 || r[2] < 1.05 || r[3] > 1.495 || r[4] < -0.34 || r[5] > -0.09) out.bad.push(it.name + ' is bigger than the plain pack: ' + r);
        k.geometry.dispose(); pk0.geometry.dispose(); HK.Body.drop(b);
      }
      a1.geometry.dispose(); HK.Body.drop(a);
    }
    for (const it of kit.items.bow) { const m = L.parts.bowMesh(it.no); m.geometry.computeBoundingBox(); const b = m.geometry.boundingBox; if (b.max.y > 0.7 || b.min.y < -0.7 || b.max.x > 0.05 || b.min.x < -0.05 || b.max.z > 0.12 || b.min.z < -0.19) out.bad.push(it.name + ' is not the plain bow’s size ' + JSON.stringify(b)); m.geometry.dispose(); m.dispose(); }
    out.far = far; out.tris = tris;
    return out;
  });
  for (const b of r.bad) ok(false, b);
  console.log('  bows, how different from the nearest: ' + Object.keys(r.items).filter(k => k.startsWith('bow')).map(k => k.slice(4) + ' ' + r.items[k][0]).join(', '));
  for (const k in r.items) { const [d, who, , , desc] = r.items[k]; ok(d > (k.startsWith('bow') ? 0.4 : 0.1), k + ' is hardly different from ' + who + ' (' + d + ')'); ok(desc > 20, k + ' has no description'); }
  for (const k in r.free) ok(r.free[k] > 0.15, k + ' is hardly different from something free (' + r.free[k] + ')');
  for (const k in r.shows) if (k[0] !== '0') for (const n in r.shows[k]) ok(r.shows[k][n] > 0.35 * r.shows['0' + k], n + ' hides the free choice ' + k + ' (' + r.shows[k][n] + ', without it ' + r.shows['0' + k] + ')');
  ok(r.hats.length === 4, 'outfits with a hat of their own: ' + r.hats.join(', '));
  console.log('  least difference from the 36 free ways to dress: ' + Object.entries(r.free).map(q => q.join(' ')).join(', '));
  console.log('  how much of each free choice still shows on an outfit, at least: ' + Object.keys(r.shows).filter(k => k[0] !== '0').map(k => k + ' ' + Math.min(...Object.values(r.shows[k])) + '/' + r.shows['0' + k]).join(', '));
  for (const k in r.far) { ok(r.far[k][0] < 0.04, k + ': gear ' + (r.far[k][0] * 100).toFixed(1) + ' cm off the body'); ok(r.far[k][1] < 0.07, k + ': ' + (r.far[k][1] * 100).toFixed(1) + ' cm off the neck or head'); ok(r.tris[k][0] < 4 && r.tris[k][1] < 13000, k + ' is heavy: ' + r.tris[k]); }
  ok(r.longest <= 16, 'the wire is short');
  console.log('  looks (priced, earned): ' + JSON.stringify(r.n));
  console.log('  least difference from any other: ' + Object.entries(r.items).map(([k, v]) => k + ' ' + v[0]).join(', '));
  console.log('  farthest off the body / head (cm), times the plain body’s triangles near, triangles far: ' + Object.keys(r.far).map(k => k + ' ' + r.far[k].map(v => (v * 100).toFixed(1)).join('/') + ' x' + r.tris[k][0].toFixed(1) + ' ' + r.tris[k][1]).join(', '));
  await c.close();
};
// --------------------------------------------------------------------------------------------------------- contrast
PART.contrast = async () => {
  const c = await context({ ctx: { viewport: { width: 420, height: 300 } } }), p = await open(c, '&locker=1&bots=1&seed=11'); await p.evaluate(() => HK.Game.startSolo('T'));
  const r = await p.evaluate(async () => {
    const K = window.__HK__, M = HK.Match, W = HK.World, me = M.me, L = HK.Locker, out = { rows: {}, surf: {}, area: {} };
    if (window.AutoRes) AutoRes.off();          // (every picture at the same size)
    K.manual(true); document.querySelectorAll('.lk-note').forEach(e => e.remove());
    let T = 200; M.time = () => T; performance.now = () => 100000;          // (no wind: only the person changes)
    let seed = 1; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    M.zone = null; const keep = M.chars.slice(); M.chars.length = 0; M.animals.length = 0; HK.Items.clear();
    const src = HK.Game.renderer.domElement, w = src.width, h = src.height, cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d', { willReadFrequently: true });
    const grab = () => { K.draw(); g.drawImage(src, 0, 0); return g.getImageData(0, 0, w, h).data; };
    const lin = v => (v /= 255) <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4), f = t => t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
    const lab = (r, g, b) => { r = lin(r); g = lin(g); b = lin(b); const X = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047), Y = f(0.2126 * r + 0.7152 * g + 0.0722 * b), Z = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
    const mean = (d, x0, x1, y0, y1) => { const s = [0, 0, 0]; let n = 0; for (let y = Math.floor(y0 * h); y < y1 * h; y++) for (let x = Math.floor(x0 * w); x < x1 * w; x++) { const i = (y * w + x) * 4, q = lab(d[i], d[i + 1], d[i + 2]); s[0] += q[0]; s[1] += q[1]; s[2] += q[2]; n++; } return s.map(v => v / n); };
    const avg = l => [0, 1, 2].map(k => l.reduce((a, v) => a + v[k], 0) / l.length);
    const m0 = W.marks[0], cx = m0.x, cz = m0.z, byD = l => l.slice().sort((a, b) => Math.hypot(a.x - cx, a.z - cz) - Math.hypot(b.x - cx, b.z - cz));
    const y = (x, z) => W.h(x, z);
    const views = {
      bush: byD(W.bushes).slice(0, 4).map(b => [b.x, y(b.x, b.z) + 0.7, b.z, 2.2, 0.12]),
      grass: [0, 1, 2, 3].map(i => [cx + Math.cos(i * 1.6) * 14, 0, cz + Math.sin(i * 1.6) * 14]).map(q => [q[0], y(q[0], q[2]) + 0.1, q[2], 3.5, 0.2]),
      bark: byD(W.trees.filter(t => (t.r || t.tr || 0.3) > 0.1)).slice(0, 4).map(t => [t.x, y(t.x, t.z) + 1.2, t.z, 2, 0.02]),
      rock: byD(W.rocks.filter(q => (q.s || q.r || 1) > 0.9)).slice(0, 4).map(q => [q.x, (q.y == null ? y(q.x, q.z) : q.y) + 0.4 * (q.s || q.r || 1), q.z, 2.6 + (q.s || q.r || 1), 0.03]),
      water: W.ponds.slice(0, 8).map(q => [q.x, W.WATER_Y, q.z, 5, 0.2])
    };
    // the free looks: every contender colour, two ways of dressing each, as the game would make them up
    const base = []; for (let i = 0; i < 12; i++) for (const s of [101 + i * 7, 5003 + i * 13]) base.push({ col: M.COLORS[i], look: { s, h: -1, c: -1, k: -1, b: -1, o: -1, f: -1, y: -1, e: -1, m: 0, w: 0, n: -1 }, i });
    // somebody standing in the open, seen from 6 m
    const px = cx + 3, pz = cz + 3, py = y(px, pz);
    const person = (b, outfit) => { seed = 7; const ch = new HK.Char('p', { name: '', color: b.col, look: HK.lookOf(b.look) }); ch.reset(px, py, pz, 0.5); ch.worn = { outfit, pack: 0, bow: 0, victory: 0 }; for (let i = 0; i < 20; i++) ch.animate(1 / 30); return ch; };
    let bare = null;
    // (what the page still builds bit by bit after the match starts, done first, or the ground changes under the pictures)
    for (let i = 0; i < 40; i++) { K.draw(); await new Promise(k => setTimeout(k, 100)); }
    // (the page must get a breath between pictures, or it keeps every one of them in memory; and now and then it is told to clear up)
    let breaths = 0; const breath = () => new Promise(k => setTimeout(() => { if (window.gc && ++breaths % 6 === 0) gc(); k(); }, 0));
    const each = async (l, fn) => { const o = []; for (let i = 0; i < l.length; i++) { o.push(fn(l[i], i)); await breath(); } return o; };
    const pixels = ch => { M.chars.push(ch); const d = grab(); M.chars.length = 0; if (ch.body) { HK.Body.drop(ch.body); ch.body = null; } const l = []; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - bare[i]) + Math.abs(d[i + 1] - bare[i + 1]) + Math.abs(d[i + 2] - bare[i + 2]) > 14 && (i / 4 / w | 0) < h * 0.93) l.push(lab(d[i], d[i + 1], d[i + 2])); return l; };
    const items = L.kit.items.outfit;
    for (const [when, t] of [['day', 200], ['night', 510]]) {
      T = t; const S = {};
      for (const k in views) S[k] = avg(views[k].map(([x, yy, z, d, half]) => { const a = Math.atan2(cx - x, cz - z); K.free([x + Math.sin(a) * d, yy + d * (k === 'grass' || k === 'water' ? 0.7 : 0.15), z + Math.cos(a) * d, x, yy, z, 30]); return mean(grab(), 0.5 - half, 0.5 + half, 0.42, 0.58); }));
      out.surf[when] = Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v.map(Math.round)]));
      K.free([px + 3.2, py + 1.5, pz + 5.1, px, py + 0.95, pz, 24]); grab(); bare = new Uint8ClampedArray(grab());
      const score = l => Object.fromEntries(Object.entries(S).map(([k, s]) => [k, l.reduce((a, v) => a + Math.hypot(v[0] - s[0], v[1] - s[1], v[2] - s[2]), 0) / l.length]));
      const least = q => Math.min(...Object.values(q)), free = (await each(base, b => { const l = pixels(person(b, 0)), q = score(l); return { b, q, n: l.length }; })).sort((a, b) => least(a.q) - least(b.q));
      const row = out.rows[when] = { free: {}, freeLeast: least(free[0].q), freeMid: least(free[12].q), n: free[0].n, items: {} };
      for (const k in S) row.free[k] = Math.min(...free.map(v => v.q[k]));
      // each outfit on the two contenders who were hardest to see in their own clothes
      for (const it of items) { const two = await each([free[0], free[1]], v => { const l = pixels(person(v.b, it.no)); return { q: score(l), n: l.length / v.n }; }); row.items[it.name] = { q: Object.fromEntries(Object.keys(S).map(k => [k, Math.min(two[0].q[k], two[1].q[k])])), n: Math.min(two[0].n, two[1].n), n1: Math.max(two[0].n, two[1].n) }; }
      // each pack from behind and each bow in the hand, by their own pixels alone (with it less without it), close by and as
      // they are drawn far off: they must stand out at least as much as the free look that stands out least, seen the
      // same way (the same rule as for the outfits)
      row.gear = {};
      for (const kind of ['pack', 'bow']) {
        const hold = (b, no, what) => { seed = 7; const ch = new HK.Char('p', { name: '', color: b.col, look: HK.lookOf(b.look) }); ch.reset(px, py, pz, kind === 'pack' ? 0.5 + Math.PI : 0.5 - 0.9); ch.worn = { outfit: 0, pack: kind === 'pack' ? no : 0, bow: kind === 'bow' ? no : 0, victory: 0 }; ch.hasPack = kind === 'pack' && what; if (ch.hasPack) ch.pack = [null, null, null, null, null, null]; if (kind === 'bow') { ch.belt = [{ type: 'bow', n: 1 }, null, null, null]; ch.sel = 0; ch.refreshItem(); } for (let i = 0; i < 20; i++) ch.animate(1 / 30); return ch; };
        const shot = (b, no, what) => { const ch = hold(b, no, what), bow0 = L.bow, draw0 = HK.Items.drawAt; if (kind === 'bow' && !what) { L.bow = () => false; HK.Items.drawAt = function (k) { if (k !== 'bow') draw0.apply(this, arguments); }; } M.chars.push(ch); const d = new Uint8ClampedArray(grab()); M.chars.length = 0; HK.Body.drop(ch.body); ch.body = null; L.bow = bow0; HK.Items.drawAt = draw0; return d; };
        const own = (a, z) => { const l = []; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - z[i]) + Math.abs(a[i + 1] - z[i + 1]) + Math.abs(a[i + 2] - z[i + 2]) > 14 && (i / 4 / w | 0) < h * 0.93) l.push(lab(a[i], a[i + 1], a[i + 2])); return l; };
        K.free([px + 3.2, py + 1.5, pz + 5.1, px, py + 1.15, pz, kind === 'pack' ? 9 : 14]); grab(); const none = new Uint8ClampedArray(grab()), hd = HK.Body.hiDist, fb = L.parts.FAR.bow;
        const least24 = {}; { const all = await each(free, v => score(own(shot(v.b, 0, false), none))); for (const s in S) least24[s] = Math.min(...all.map(q => q[s])); }
        for (const far of [false, true]) {
          HK.Body.hiDist = far ? 0 : 30; L.parts.FAR.bow = () => far ? 0 : 1e3;
          const two = [free[0].b, free[1].b], off = await each(two, b => shot(b, 0, false));
          const plain = await each(two, (b, i) => { const d = shot(b, 0, true), l = own(d, off[i]); return { q: score(l), n: l.length, whole: own(d, none).length }; }), key = kind + (far ? ' far off' : '');
          const G = row.gear[key] = { free: least24, plain: Object.fromEntries(Object.keys(S).map(s => [s, Math.min(plain[0].q[s], plain[1].q[s])])), n: plain[0].n, items: {} };
          for (const it of L.kit.items[kind]) { const q = await each(two, (b, i) => { const d = shot(b, it.no, true), l = own(d, off[i]); l.whole = own(d, none).length; return { q: score(l), n: kind === 'pack' ? l.whole / plain[i].whole : l.length / plain[i].n }; }); G.items[it.name] = { q: Object.fromEntries(Object.keys(S).map(s => [s, Math.min(q[0].q[s], q[1].q[s])])), n: Math.min(q[0].n, q[1].n) }; }
        }
        HK.Body.hiDist = hd; L.parts.FAR.bow = fb;
      }
    }
    return out;
  });
  for (const when in r.rows) {
    const R = r.rows[when], F = o => Object.entries(o).map(([k, v]) => k + ' ' + v.toFixed(0)).join('  ');
    console.log('  ' + when + ', the arena (Lab): ' + JSON.stringify(r.surf[when]));
    console.log('    ' + 'free looks, the least of 24'.padEnd(30) + F(R.free) + '   (hardest to see of them all: ' + R.freeLeast.toFixed(0) + ', a middling one: ' + R.freeMid.toFixed(0) + ')');
    ok(R.n > 300, 'the person is in the picture (' + R.n + ' pixels)');
    for (const k in R.items) {
      const { q, n, n1 } = R.items[k]; console.log('    ' + k.padEnd(30) + F(q));
      for (const s in q) ok(q[s] >= R.free[s], k + ' against ' + s + ' by ' + when + ': ' + q[s].toFixed(1) + ', the free looks at least ' + R.free[s].toFixed(1));
      ok(n > 0.93, k + ' is smaller to see: ' + n.toFixed(2)); ok(n1 < 1.2, k + ' is much bigger to see: ' + n1.toFixed(2));
    }
    for (const kind in R.gear) {
      const g = R.gear[kind]; ok(g.n > 200, 'the plain ' + kind + ' is in the picture (' + g.n + ' pixels)');
      console.log('    ' + (kind + ': free looks, the least').padEnd(34) + F(g.free) + '   the plain one: ' + F(g.plain));
      for (const k in g.items) { const { q, n } = g.items[k]; console.log('    ' + ('  ' + k).padEnd(34) + F(q)); for (const s in q) ok(q[s] >= g.free[s], kind + ' ' + k + ' against ' + s + ' by ' + when + ': ' + q[s].toFixed(1) + ', the free looks at least ' + g.free[s].toFixed(1) + ', the plain one ' + g.plain[s].toFixed(1)); ok(n > (kind[0] === 'p' ? 0.93 : 0.85), kind + ' ' + k + ' is smaller to see than the plain one: ' + n.toFixed(2)); }
    }
  }
  await c.close();
};
// ------------------------------------------------------------------------------------------------------------- page
PART.page = async () => {
  // nobody but captains: no button, nothing fetched, nothing drawn, whatever is saved
  let c = await context({ init: "localStorage.setItem('hemlock:locker', JSON.stringify({v:1,w:'o12p6b5v5',e:['o63'],c:{},n:[]}))" }), p = await open(c, '&bots=1');
  let r = await p.evaluate(() => { const L = HK.Locker; HK.Game.startSolo('T'); const m = HK.Match.me; return { btn: !!document.getElementById('btnLocker'), txt: /Locker/.test(document.body.innerText), wire: L.wire(), worn: JSON.stringify(m.worn), on: L.kit.on(), scr: !!document.getElementById('locker') }; });
  ok(!r.btn && !r.txt && !r.scr && !r.on, 'a player sees no Locker'); ok(r.wire === '' && !/[1-9]/.test(r.worn), 'a player wears and sends nothing');
  ok(!c.asked.some(u => /cosmetics\.js|wallet\.js/.test(u)), 'nothing of the shop is fetched for a player');
  await c.close();
  // a captain (the test switch), at the three sizes it is judged at and on a small phone sideways
  for (const [w, h, touch] of [[1366, 768, false], [390, 844, true], [844, 390, true], [568, 320, true]]) {
    c = await context({ ctx: { viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch } }); p = await open(c, '&locker=1');
    const at = w + 'x' + h; await shot(p, 'menu-' + at);
    const b = await p.locator('#btnLocker').boundingBox(); ok(b && b.height >= 40 && b.x >= 0 && b.x + b.width <= w, at + ': the button is there');
    await p.locator('#btnLocker').scrollIntoViewIfNeeded(); await p.click('#btnLocker');
    for (const slot of ['outfit', 'pack', 'bow', 'victory']) {
      await p.click('.lk-tabs button[data-slot=' + slot + ']'); if (SHOTS || (w === 1366 && slot === 'bow')) await p.waitForFunction('!__lockers.hemlock.busyThumbs()', null, { timeout: 90000 });          // (slow without a graphics card)
      await p.evaluate(s => { const k = __lockers.hemlock; k.pick(s, k.items[s][k.items[s].length > 6 ? 6 : 4].no); }, slot); await p.waitForTimeout(slot === 'victory' ? 1500 : 500);
      const o = await p.evaluate(() => { const R = document.querySelector('.lk'), vw = innerWidth, vh = innerHeight, bad = [], box = e => e.getBoundingClientRect();
        for (const b of R.querySelectorAll('button')) { const q = box(b); if (!q.width) continue; if (q.height < 40 || q.width < 40) bad.push('small ' + b.textContent); if (q.left < -1 || q.right > vw + 1) bad.push('off the side ' + b.textContent); }
        const s = box(R.querySelector('.lk-stage')), i = box(R.querySelector('.lk-info')), g = box(R.querySelector('.lk-grid')), hit = (a, b) => a.left < b.right - 1 && b.left < a.right - 1 && a.top < b.bottom - 1 && b.top < a.bottom - 1;
        if (hit(s, i) || hit(s, g) || hit(i, g)) bad.push('overlap'); if (g.bottom > vh + 1 || i.bottom > vh + 1) bad.push('off the bottom'); if (s.height < (vh < 340 ? 60 : 90)) bad.push('the preview is ' + s.height); if (R.scrollWidth > vw + 1) bad.push('sideways scroll'); return bad; });
      ok(!o.length, at + ' ' + slot + ': ' + o.join(', ')); await shot(p, 'locker-' + at + '-' + slot);
    }
    if (w === 1366) {
      ok(await p.evaluate(() => HK.Game.noDraw === true), 'the forest waits while the Locker is open');
      await p.click('#lockerDone'); ok(await p.evaluate(() => !HK.Game.noDraw && !document.querySelector('.lk:not([hidden])')), 'Done closes it and the forest is back');
      ok(/^o\d+p\d+b\d+v\d+$/.test(await p.evaluate(() => HK.Locker.wire())), 'what was picked is worn');
      ok(await p.evaluate(() => { const L = HK.Body.list; __HK__.draw(); return L.every(b => !b.pkOwn); }), 'Your look’s own picture stays plain');
    }
    await c.close();
  }
  // a slow computer, where autores.js draws at half the size: the small pictures still fill their tiles, no two bows
  // look alike in theirs, and the big picture isn't set up again every frame
  c = await context({ ctx: { viewport: { width: 1366, height: 768 } }, init: "localStorage.setItem('autores:/e63334287a3deaa3/hemlock/', '0.5')" }); p = await open(c, '&locker=1'); await p.evaluate(() => __lockers.hemlock.open());
  for (const slot of ['bow', 'pack']) {
    await p.click('.lk-tabs button[data-slot=' + slot + ']'); await p.waitForFunction('!__lockers.hemlock.busyThumbs()', null, { timeout: 90000 }); await p.waitForTimeout(300);
    const t = await p.evaluate(async () => {
      const pics = [...document.querySelectorAll('.lk-grid canvas')].map(c => c.getContext('2d').getImageData(0, 0, c.width, c.height).data), n = 160 * 160 * 4;
      const low = pics.map(d => { let k = 0; for (let i = n * 0.8; i < n; i += 4) if (d[i + 3] > 200) k++; return k / (160 * 32); });
      let near = 1e9; for (let a = 0; a < pics.length; a++) for (let b = 0; b < a; b++) { let k = 0; for (let i = 0; i < n; i += 4) if (Math.abs(pics[a][i] - pics[b][i]) + Math.abs(pics[a][i + 1] - pics[b][i + 1]) + Math.abs(pics[a][i + 2] - pics[b][i + 2]) > 90) k++; near = Math.min(near, k); }
      // the colour of each as a whole, its ground left out (the bottom left corner)
      const q = n - 160 * 4, own = pics.map(d => { const m = [0, 0, 0]; let k = 0; for (let i = 0; i < n; i += 4) { if (d[i + 3] < 40 || (d[q + 3] > 200 && Math.abs(d[i] - d[q]) + Math.abs(d[i + 1] - d[q + 1]) + Math.abs(d[i + 2] - d[q + 2]) < 60)) continue; k++; for (let j = 0; j < 3; j++) m[j] += d[i + j]; } return m.map(v => v / k); });
      let hue = 1e9, two = ''; const nm = [...document.querySelectorAll('.lk-grid .lk-t span')].map(e => e.textContent); for (let a = 0; a < own.length; a++) for (let b = 0; b < a; b++) { const v = Math.hypot(...own[a].map((x, j) => x - own[b][j])); if (v < hue) { hue = Math.round(v); two = nm[b] + ' and ' + nm[a]; } }
      const cv = document.querySelector('.lk-stage canvas'); let sets = 0; const o = new MutationObserver(l => { sets += l.length; }); o.observe(cv, { attributes: true, attributeFilter: ['width', 'height'] }); await new Promise(r => setTimeout(r, 1500)); o.disconnect();
      return { low: Math.min(...low), near, hue, two, sets, scale: AutoRes.scale };
    });
    console.log('  ' + slot + ' tiles ' + JSON.stringify(t)); ok(t.scale < 1, 'the resolution is down'); ok(t.low > 0.25, slot + ': a small picture leaves the bottom of its tile empty (' + t.low + ')'); if (slot === 'bow') ok(t.hue > 15, t.two + ' are the same colour in their small pictures (' + t.hue + ')'); ok(t.near > 300, slot + ': two small pictures look alike (' + t.near + ')'); ok(t.sets <= 2, slot + ': the big picture was set up again ' + t.sets + ' times in 1.5 s');
  }
  await c.close();
  // Spanish: every word
  c = await context({ init: "localStorage.setItem('backroom:lang', 'es')" }); p = await open(c, '&locker=1');
  r = await p.evaluate(() => { const L = BackRoomLang, k = HK.Locker.kit, miss = []; const t = s => { if (!s) miss.push('empty'); else if (L.t(s) === s) miss.push(s); }; if (L.set && L.lang !== 'es') L.set('es');
    for (const s of k.cfg.slots) { t(s.label); t(s.plain); t(s.plainDesc); } for (const s in k.items) for (const i of k.items[s]) { t(i.name); t(i.desc); if (i.earn) t(i.how); } t('Locker'); return { miss, l: L.lang || (L.get && L.get()) }; });
  ok(!r.miss.length, 'not in Spanish (' + r.l + '): ' + r.miss.join(' | '));
  await p.click('#btnLocker'); await p.waitForTimeout(600); ok(/Vestuario/.test(await p.innerText('.lk')), 'the Locker opens in Spanish'); await shot(p, 'locker-es'); await c.close();
};
// -------------------------------------------------------------------------------------------------------------- buy
PART.buy = async () => {
  // once on sale: a player who is not a captain
  let c, p;
  c = await context({ live: true }); p = await open(c, '&cosmetics=1'); await p.waitForFunction('window.BackRoomWallet && document.getElementById("btnLocker")', null, { timeout: 20000 });
  const wire = () => p.evaluate(() => HK.Locker.wire());
  await p.click('#btnLocker'); await p.click('.lk-t[data-no="9"]'); await p.waitForTimeout(300);
  ok(await wire() === '', 'trying on does not wear'); ok(/Trying on/.test(await p.innerText('.lk-tag')), 'it says so'); await shot(p, 'buy-1');
  const say = (await p.innerText('.lk-info')).replace(/\s+/g, ' '); ok(/\d% chance in .+ emeralds? .*to open/.test(say), 'it says the chance, the drop and what a drop costs', say);
  await p.click('#lockerShop'); await p.waitForSelector('#gameShop iframe'); ok(await p.evaluate(() => { const s = document.querySelector('#gameShop iframe').src; GameShop.close(); return /shop\/\?in=hemlock/.test(s); }) && await wire() === '', 'the button opens this game’s shop, and nothing is sold here');
  const id = await p.evaluate(() => BackRoomCosmetics.gameItems('hemlock', 'outfit').find(i => i.no === 9).id);
  await p.route('https://ascoding11.com/api/owned*', r => r.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ players: { winner1: [id] } }) }));
  await p.evaluate(() => window.__captains.as('winner1')); await p.waitForFunction(id => GameShop.can(id), id, { timeout: 10000 });
  await p.evaluate(id => document.dispatchEvent(new CustomEvent('gameshop:wear', { detail: { id }, cancelable: true })), id); ok(await wire() === 'o9', 'a look just won is put on from the shop', await wire());
  await p.click('.lk-t[data-no="63"]'); await p.waitForTimeout(200); ok(await wire() === 'o9' && /To earn it: Win 25/.test(await p.innerText('.lk-info')) && !(await p.locator('#lockerShop').count()), 'an earned look is in no drop, and says how to earn it');
  await c.close();
};
// ------------------------------------------------------------------------------------------------------------- play
PART.play = async () => {
  const c = await context({ live: true }), p = await open(c, '&cosmetics=1&bots=5&seed=5'); await p.waitForFunction('HK.Locker.kit.on()', null, { timeout: 20000 });
  // whole matches, ended through the game's own code: n of them, each with this tally
  const r = await p.evaluate(() => {
    const K = window.__HK__, M = HK.Match, kit = HK.Locker.kit, out = [], says = {}; K.manual(true); K.nodraw(true);
    const wipe = () => { const s = kit.state(); localStorage.setItem('hemlock:locker', JSON.stringify({ v: 1, w: '', e: [], c: {}, n: [] })); kit.count('x', 0); };
    const got = () => kit.state().e.slice().sort().join(' '), old = HK.params.get.bind(HK.params); let bots = '5'; HK.params.get = k => k === 'bots' ? bots : old(k);
    const match = (win, m, kills, n) => { bots = String((n || 6) - 1); HK.Game.startSolo('T'); M.phase = 'play'; Object.assign(M.mine, m || {}); M.me.kills = kills || 0; const me = M.me; if (win) M.finish(me.id); else { me.hp = 0; HK.emit('died', 'x', 3); M.finish(M.chars[1].id); } };
    const until = (tag, most, f) => { wipe(); let i = 0; while (i < most + 3 && got().split(' ').indexOf(tag) < 0) { i++; f(i); } out.push([tag, most, i]); };
    until('o61', 40, () => match(false));
    until('o62', 100, () => match(false, { parries: 1 }));
    until('o63', 25, () => match(true));
    until('p61', 80, () => match(false, { ate: 1 }));
    until('p62', 60, () => match(false, { dist: 1000 }));
    until('b61', 60, () => match(false, {}, 1));
    until('b62', 8, () => match(true, {}, 4));
    until('v61', 5, () => match(true));
    // and not from what doesn't count
    wipe(); for (let i = 0; i < 26; i++) match(true, {}, 3, 5); says.small = got(); wipe(); for (let i = 0; i < 9; i++) match(true, {}, 3); says.three = got();
    wipe(); for (let i = 0; i < 45; i++) { HK.Game.startSolo('T'); M.phase = 'play'; HK.Game.toMenu(); } says.left = got() + (kit.counter('played') || '');
    wipe(); HK.Game.startSolo('T'); M.phase = 'play'; HK.emit('combat', 'parry'); HK.emit('combat', 'block'); HK.emit('ate'); HK.emit('died', 'x', 2); HK.emit('matchEnd', M.chars[1], false); says.tally = [kit.counter('parries'), kit.counter('ate'), kit.counter('played')].join();
    says.of = Object.values(kit.items).flat().filter(i => i.earn).map(i => [kit.wireOf({ outfit: 0, pack: 0, bow: 0, victory: 0, [i.slot]: i.no }), i.of]);
    return { out, says };
  });
  for (const [tag, most, i] of r.out) ok(i === most, tag + ' unlocked after ' + i + ', not ' + most);
  for (const [tag, of] of r.says.of) ok(r.out.some(o => o[0] === tag && o[1] === of), tag + ' is checked at ' + of);
  ok(!/o63|v61|b62/.test(r.says.small), 'five contenders do not count as six (' + r.says.small + ')'); ok(!/b62/.test(r.says.three), 'three felled are not four'); ok(r.says.left === '', 'leaving a match does not count (' + r.says.left + ')'); ok(r.says.tally === '1,1,1', 'the game’s own events count once (' + r.says.tally + ')');
  await c.close();
  // the winner's moves, in the game: each shows, the hit shapes are the plain move's joints' own, and moving ends it at once
  const c2 = await context(), p2 = await open(c2, '&locker=1&bots=1&seed=5');
  const v = await p2.evaluate(() => {
    const K = window.__HK__, M = HK.Match, kit = HK.Locker.kit, res = {}; K.manual(true); K.nodraw(true);
    for (const no of [0].concat(kit.items.victory.map(i => i.no))) {
      kit.wear('victory', no); HK.Game.startSolo('T'); const me = M.me; M.phase = 'play'; for (const q of M.chars) q.frozen = false; K.step(30); const p0 = me.pos.clone();
      M.finish(me.id); const pts = []; let up = 0; for (let i = 0; i < 90; i++) { K.step(1); up = Math.max(up, me.winUp); if (i === 60) { pts.push(...me.J.haR.toArray(), ...me.J.haL.toArray(), ...me.J.head.toArray()); } }
      const rest = pts.map((x, i) => x - [p0.x, p0.y, p0.z][i % 3]), moved = me.pos.distanceTo(p0);
      me.winS = 9; let n = 0; K.key('KeyW', true); while (n < 40 && me.winUp > 0.05) { K.step(1); n++; } K.key('KeyW', false);
      res[no] = { up, rest, moved, n };
    }
    // a spear's shaft behind the hand stays out of the body, all through each move
    const V = () => new THREE.Vector3(), g0 = V(), g1 = V(); res.butt = {};
    for (const no of [0].concat(kit.items.victory.map(i => i.no))) {
      kit.wear('victory', no); HK.Game.startSolo('T'); const me = M.me; M.phase = 'play'; for (const q of M.chars) q.frozen = false; me.belt = [{ type: 'spear', n: 1 }, null, null, null]; me.sel = 0; me.refreshItem(); K.step(60); M.finish(me.id); let least = 9;
      for (let i = 0; i < 200; i++) { K.step(1); if (me.item !== 'spear' || me.winUp < 0.97) continue; g0.copy(me.wp.pos).addScaledVector(me.wp.dir, -0.12); g1.copy(me.wp.pos).addScaledVector(me.wp.dir, -0.74); least = Math.min(least, Math.sqrt(HK.segSegDist2(g0, g1, me.J.hips, me.J.head))); }
      res.butt[no] = +least.toFixed(3);
    }
    // in a fight nothing of it shows: only a winner at the end gets the move
    kit.wear('victory', 5); HK.Game.startSolo('T'); M.phase = 'play'; let any = 0; for (let i = 0; i < 60; i++) { K.step(1); any = Math.max(any, M.me.winUp || 0); } res.play = any;
    return res;
  });
  ok(v.play === 0, 'no move during play');
  for (const no in v.butt) ok(v.butt[no] > 0.13 && v.butt[no] < 9, 'victory ' + no + ': the spear’s butt is ' + v.butt[no] + ' m from the middle of the body'); console.log('  the spear’s butt, from the middle of the body (m): ' + JSON.stringify(v.butt)); delete v.butt;
  for (const no in v) if (no !== 'play') { const a = v[no], d = Math.max(...a.rest.map((x, i) => Math.abs(x - v[0].rest[i]))); ok(a.up > 0.9 && a.moved < 0.05, 'victory ' + no + ' shows and stays put (' + a.up + ', ' + a.moved + ')'); ok(a.n <= v[0].n + 1 && a.n < 40, 'victory ' + no + ' stops as fast as the plain one (' + a.n + ' steps, ' + v[0].n + ')'); if (+no) ok(d > 0.15, 'victory ' + no + ' looks like the plain one'); }
  console.log('  the moves stop after (steps of a 60th): ' + Object.keys(v).filter(k => k !== 'play').map(k => k + ': ' + v[k].n).join(', '));
  await c2.close();
};
// ------------------------------------------------------------------------------------------------------------- wire
PART.wire = async () => {
  const c = await context(), p = await open(c, '&locker=1');
  // a page from before the Locker: its own HK.lookOf, taken from its core.js
  const src = old('js/core.js'), a = src.indexOf('  HK.lookOf = function (v) {'), z = src.indexOf('\n  };\n', a);
  ok(a > 0 && z > a && !/gear/.test(src), 'the old lookOf was found');
  const r = await p.evaluate(([oldLookOf]) => {
    const was = new Function('HK', oldLookOf + '\nreturn HK.lookOf;')({}), kit = HK.Locker.kit, bad = [], J = JSON.stringify, say = (v, w) => { if (!v) bad.push(w); };
    const looks = [{ s: 123456789, h: 9, c: 9, k: 7, b: 3, o: 2, f: 5, y: 1, e: 6, m: 3, w: 3, n: 2 }, Object.assign({ s: 7 }, HK.LOOK_ANY), { s: 999999999, h: -1, c: 0, k: 3, b: -1, o: 0, f: -1, y: 0, e: -1, m: 0, w: 0, n: -1 }].map(HK.lookOf);
    const gears = ['', 'o1', 'p6', 'b5', 'v5', 'o63v61', 'o11p5b4v5', 'o63p62b62v61']; let longest = 0;
    for (const l of looks) for (const g of gears) {
      const s = HK.lookStr(Object.assign({}, l, g ? { gear: g } : {})), q = HK.lookOf(s); longest = Math.max(longest, s.length);
      say(s === HK.lookStr(l) + (g ? ',' + g : ''), 'the line: ' + s); say((q.gear || '') === g && J(Object.assign({}, q, { gear: undefined })) === J(l), 'there and back: ' + s); say(HK.lookStr(q) === s, 'and there again: ' + s);
      say(J(was(s)) === J(l), 'a page from before reads ' + s + ' as ' + J(was(s)));
    }
    // an old line is read as it always was, and nobody has anything on
    for (const s of ['5,1,2,3,0,1', '77,1,2,3,0,1,4,1,2,3,1,2', '7,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1', '42,,,,,,,,,,,', 'abc,1', '', '1e3,2.4,x,3']) { const q = HK.lookOf(s); say(J(q) === J(was(s)) && !(q && 'gear' in q), 'an old line: ' + s); }
    // junk at the end: plain, and the look before it still counts
    const L0 = '77,1,2,3,0,1,4,1,2,3,1,2', junk = ['o0', 'o011', 'o111', 'O1', 'o1 ', ' o1', 'o1;p2', 'p1o1', 'o1o2', 'z3', '__proto__', 'constructor', 'o-1', 'o1.5', '1e3', '<img src=x onerror=alert(1)>', '"><b>', 'o1p1b1v1x', 'o١', 'NaN', 'o1p1b1v1'.repeat(9), 'o' + '1'.repeat(500)];
    for (const g of junk) { const q = HK.lookOf(L0 + ',' + g); say(q && !('gear' in q) && J(q) === J(was(L0)), 'junk: ' + g.slice(0, 40)); }
    for (const s of [L0 + ',o1,p2', L0 + ',o1,' + 'x'.repeat(90)]) say(HK.lookOf(s).gear === 'o1', 'what a later page may add after it is left alone');
    say(HK.lookOf(L0 + ',' + ','.repeat(1e6) + 'o1').gear === undefined, 'a line a million long');
    // not a line at all: an object from the network can't carry it, nor can a saved look
    for (const v of [{ s: 1, gear: 'o1' }, { s: 1, gear: { toString: () => 'o1' } }, JSON.parse('{"s":1,"__proto__":{"gear":"o1"}}'), [1, 2], 5, true, null]) say(!(HK.lookOf(v) || {}).gear, 'not a line: ' + J(v));
    // numbers of the right shape that nobody sells are plain, and nothing has got into the prototypes
    const worn = g => { const c = {}; HK.Locker.dress(c, { look: HK.lookOf(L0 + ',' + g) }); return kit.wireOf(c.worn); };
    say(worn('o13p7b6v6') === '' && worn('o99') === '' && worn('o11p99b4v5') === 'o11b4v5' && worn('o11p5b4v5') === 'o11p5b4v5', 'only looks there are'); say(({}).gear === undefined && ({}).worn === undefined, 'the prototypes');
    { const c = {}; HK.Locker.dress(c, { bot: true, look: HK.lookOf(L0 + ',o1') }); say(kit.wireOf(c.worn) === '', 'a bot is plain'); }
    // what is worn never gets into the settings
    kit.wear('outfit', 3); HK.saveSettings(); const saved = localStorage.getItem('hemlock:settings'); say(!/gear|o3/.test(saved) && JSON.parse(localStorage.getItem('hemlock:locker')).w === 'o3', 'kept in the Locker’s own place: ' + saved);
    return { bad, longest };
  }, [src.slice(a, z + 5)]);
  for (const b of r.bad) ok(false, b); ok(!r.bad.length, 'the line'); ok(r.longest <= 60, 'the longest line is ' + r.longest); console.log('  the longest line: ' + r.longest + ' characters');
  await c.close();
  // settings saved before the Locker, with a look and without one, load
  for (const look of ['"look":{"s":5,"h":1,"c":2,"k":3,"b":0,"o":1},', '']) {
    const c1 = await context({ init: "if (!localStorage.getItem('hemlock:settings')) localStorage.setItem('hemlock:settings', '{\"v\":1,\"name\":\"Ada\"," + look.replace(/"/g, '\\"') + "\"sens\":1.5}')" }), q = await open(c1, '');
    ok(await q.evaluate(l => HK.settings.sens === 1.5 && HK.settings.name === 'Ada' && (l ? HK.settings.look.s === 5 && HK.settings.look.h === 1 && HK.settings.look.n === -1 : HK.settings.look.s >= 0) && !('gear' in HK.settings.look), !!look), 'old settings load' + (look ? ' with their look' : '')); await c1.close();
  }
};
// ------------------------------------------------------------------------------------------------------------- room
PART.room = async () => {
  const c = await context({ ctx: { viewport: { width: 420, height: 300 } } }), pages = [];
  for (const [n, q, w] of [['Ada', '&locker=1', 'o11p5b4v5'], ['Bo', '&locker=1', 'o6'], ['Cy', '', '']]) {
    const p = await open(c, '&net=local' + q); pages.push(p);
    await p.evaluate(([n, w]) => { __HK__.nodraw(true); const k = HK.Locker.kit; if (w) { const s = k.parse(w); for (const i in s) k.wear(i, s[i]); } HK.Game.joinRoom(n, 'lk1'); }, [n, w]); await p.waitForFunction('HK.UI.screen === "lobby"');
  }
  // (one browser's tabs share its storage: what each wears is what it joined with)
  for (const p of pages) await p.waitForFunction('HK.Net.others.size === 2', null, { timeout: 15000 });
  await pages[0].evaluate(() => HK.Game.startOnline(false)); for (const p of pages) await p.waitForFunction('HK.Match.chars.length === 3', null, { timeout: 15000 });
  const see = await Promise.all(pages.map(p => p.evaluate(() => Object.fromEntries(HK.Match.chars.map(c => [c.name, HK.Locker.kit.wireOf(c.worn)])))));
  ok(JSON.stringify(see[0]) === JSON.stringify({ Ada: 'o11p5b4v5', Bo: 'o6', Cy: '' }), 'Ada sees ' + JSON.stringify(see[0])); ok(JSON.stringify(see[1]) === JSON.stringify(see[0]), 'Bo sees the same ' + JSON.stringify(see[1])); ok(JSON.stringify(see[2]) === JSON.stringify(see[0]), 'Cy, no captain, sees them too ' + JSON.stringify(see[2]));
  ok(await pages[2].evaluate(() => !HK.Locker.kit.on() && !document.getElementById('btnLocker') && !document.querySelector('.lk,.lk-note')), 'and nothing else of the Locker');
  // what each sent: one field, and Cy's just as before
  const lines = await pages[0].evaluate(() => [...HK.Net.others.values()].map(o => [o.n, o.lk, HK.lookStr(o.lk)])); ok(lines.find(l => l[0] === 'Cy')[2].split(',').length === 12 && lines.find(l => l[0] === 'Bo')[2].endsWith(',o6'), 'the lines ' + JSON.stringify(lines.map(l => l[2])));
  for (const [i, who] of [[1, 'Bo'], [2, 'Cy']]) {
    const drawn = await pages[i].evaluate(() => { const K = __HK__, M = HK.Match, a = M.chars.find(c => c.name === 'Ada'); K.manual(true); K.nodraw(false); a.item = 'bow'; a.hasPack = true; const f = [Math.sin(a.yaw), Math.cos(a.yaw)]; K.free([a.pos.x + f[0] * 2.6, a.pos.y + 1.4, a.pos.z + f[1] * 2.6, a.pos.x, a.pos.y + 1, a.pos.z, 45]); K.draw(); K.draw(); return { own: !!(a.body && a.body.pkOwn), bow: HK.Game.scene.children.some(o => o.isInstancedMesh && o.count === 1 && o.visible && o.instanceMatrix.count === 24) }; });
    ok(drawn.own && drawn.bow, who + ' draws Ada’s outfit, pack and bow ' + JSON.stringify(drawn)); await shot(pages[i], 'room-ada-' + who);
  }
  await c.close();
  // the database turning the line down: first what is worn goes, then the look; anything else is still an error
  for (const [name, refuse, joins, end, joined, w] of [['the longer line', "n => (n.lk || '').split(',').length > 12", 2, 12, true, 3], ['any look', 'n => !!n.lk', 3, 1, true, 3], ['any look, nothing worn', 'n => !!n.lk', 2, 1, true, 0], ['everything', 'n => true', 3, 1, false, 3], ['nothing', 'n => false', 1, 13, true, 3]]) {
    const c1 = await context({ refuse }), p = await open(c1, '&net=local&locker=1');
    const r = await p.evaluate(async w => { __HK__.nodraw(true); HK.Locker.kit.wear('outfit', w); let e = ''; try { await HK.Net.join('Ada', 'lk2'); } catch (x) { e = x.message; } const s = HK.UI.screen; let me = null; if (!e) { for (let i = 0; i < 200 && !HK.Net.isHost; i++) await new Promise(k => setTimeout(k, 50)); HK.Game.startOnline(true); me = HK.Locker.kit.wireOf(HK.Match.me.worn); } return { j: window.__joins, e, s, me }; }, w);
    ok(r.j.length === joins && r.j[joins - 1].split(',').length === end && (r.s === 'lobby') === joined && !!r.e === !joined, 'refusing ' + name + ': ' + JSON.stringify(r)); if (joined) ok(r.me === (end === 13 ? 'o3' : ''), 'you see yourself as the others do (' + name + ': ' + r.me + ')'); await c1.close();
  }
};
// ------------------------------------------------------------------------------------------------------------- same
// (the menu behind the start turns with the clock, and AutoRes goes by how quick the frames come: on a busy machine both left
// something different behind for the pictures. So the clock stands still from the first script on, and `same` moves it itself)
const STILL = "performance.now = () => 100000; { const raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = f => raf(() => f(100000)); } ";
PART.same = async () => {
  // the same match, clock and dice on the game without the Locker and on this one with it off: every pixel, and what is sent
  const res = [];
  for (const before of [true, false]) {
    const c = await context({ before, ctx: { viewport: { width: 480, height: 320 } }, init: STILL + "localStorage.setItem('hemlock:settings', JSON.stringify({ v: 1, name: 'Ada', quality: 'low', look: { s: 77, h: 1, c: 2, k: 3, b: 0, o: 1, f: 2, y: 1, e: 1, m: 1, w: 2, n: 1 } }));" + (before ? '' : "localStorage.setItem('hemlock:locker', JSON.stringify({v:1,w:'o12p6b5v5',e:['o63'],c:{},n:[]}));") }), p = await open(c, '&bots=11&seed=11&net=local');
    res.push(await p.evaluate(async before => {
      const K = window.__HK__, M = HK.Match, out = { shots: [], sent: '', locker: !!HK.Locker, off: before || !HK.Locker.kit.on() };
      K.manual(true); K.nodraw(true); let seed = 1, now = 100000; Math.random = () => (seed = seed * 16807 % 2147483647) / 2147483647; performance.now = () => now;
      const src = HK.Game.renderer.domElement, cv = document.createElement('canvas'); cv.width = src.width; cv.height = src.height; const g = cv.getContext('2d', { willReadFrequently: true });
      const pic = f => { K.nodraw(false); K.free(f); K.draw(); g.drawImage(src, 0, 0); const d = g.getImageData(0, 0, cv.width, cv.height).data; let h = 2166136261, sum = 0; for (let i = 0; i < d.length; i++) { h = Math.imul(h ^ d[i], 16777619); sum += d[i]; } K.nodraw(true); return (h >>> 0) + ':' + sum; };
      let T = 50; M.time = () => T; HK.Game.startSolo('T'); seed = 5; for (const a of M.chars) { a.frozen = false; } M.phase = 'play';
      M.chars.forEach((a, i) => { a.hasPack = i % 2 === 0; a.pack = a.hasPack ? [null, null, null, null, null, null] : null; a.belt = [{ type: ['bow', 'sword', 'spear', 'axe'][i % 4], n: 1 }, { type: 'bow', n: 1 }, null, null]; a.arrowsN = i % 3 ? 5 : 0; a.refreshItem(); });
      for (let i = 0; i < 40; i++) { K.step(1); T += 1 / 60; now += 1000 / 60; }
      { const q = M.chars[0].pos; for (let i = 0; i < 4; i++) pic([q.x + 30, q.y + 9, q.z + 30, q.x, q.y, q.z, 40]); }      // (a few pictures thrown away: the first ones finish what the menu's frames, few or many, had begun)
      for (const a of M.chars) { const f = [Math.sin(a.yaw), Math.cos(a.yaw)], q = a.pos; for (const [d, s] of [[2.5, 1], [2.5, -1], [16, 1]]) out.shots.push(pic([q.x + f[0] * d * s, q.y + 1.5, q.z + f[1] * d * s, q.x, q.y + 1, q.z, 40])); }
      M.finish(M.me.id); for (let i = 0; i < 70; i++) { K.step(1); T += 1 / 60; now += 1000 / 60; } { const a = M.me, q = a.pos; out.shots.push(pic([q.x + 2, q.y + 1.5, q.z + 2, q.x, q.y + 1, q.z, 40])); out.up = a.winUp; }
      HK.Game.toMenu(); localStorage.removeItem('hemlock:goals');      // (the win above earns a title, which has a place of its own at the end of the line: phone-check.js titles)
      await HK.Net.join('Ada', 'sm1');
      out.sent = await new Promise(ok => { const b = new BroadcastChannel('hemlock-hk-sm1'); b.onmessage = e => { if (e.data.t === 'set') { b.close(); ok(e.data.v); } }; b.postMessage({ t: 'hello', uid: 'x' }); });
      delete out.sent.ts; delete out.sent.j; return out;
    }, before)); await c.close();
  }
  const [a, b] = res; ok(!a.locker && b.locker && b.off, 'the game without the Locker, and with it off'); ok(a.up > 0.9 && b.up === a.up, 'the winner’s move ' + a.up + ' ' + b.up);
  ok(new Set(a.shots).size > 30, 'the pictures are of different things (' + new Set(a.shots).size + ')'); const n = a.shots.filter((s, i) => s !== b.shots[i]).length; ok(!n, n + ' of ' + a.shots.length + ' pictures differ');
  ok(JSON.stringify(a.sent) === JSON.stringify(b.sent) && b.sent.lk === '77,1,2,3,0,1,2,1,1,1,2,1', 'sent before ' + JSON.stringify(a.sent) + ', now ' + JSON.stringify(b.sent)); console.log('  ' + a.shots.length + ' pictures, ' + n + ' differ; sent: ' + JSON.stringify(b.sent));
};
// ------------------------------------------------------------------------------------------------------------- cost
PART.cost = async () => {
  const c = await context({ init: "localStorage.setItem('hemlock:settings', JSON.stringify({ v: 1, name: 'Ada', quality: 'low' }))" }), p = await open(c, '&locker=1&bots=11&seed=11');
  const r = await p.evaluate(() => {
    const K = window.__HK__, M = HK.Match, kit = HK.Locker.kit, R = HK.Game.renderer, out = {}; K.manual(true); K.nodraw(true); let now = 1e5; performance.now = () => now; let T = 50; M.time = () => T;
    HK.Game.startSolo('T'); M.phase = 'play'; const a0 = M.chars[0], O = kit.items.outfit, P = kit.items.pack, Bw = kit.items.bow, at = HK.World.marks[0];
    // twelve in a crowd in front of the camera, a pack and a bow each, others' weapons with bots' own clothes
    M.chars.forEach((a, i) => { a.reset(at.x + (i % 4 - 1.5) * 0.9, at.y, at.z - Math.floor(i / 4) * 1.1, 0); a.hasPack = true; a.pack = [null, null, null, null, null, null]; a.belt = [{ type: 'bow', n: 1 }, null, null, null]; a.arrowsN = 5; a.refreshItem(); for (let k = 0; k < 20; k++) a.animate(1 / 30); });
    const see = (name, d, dress) => {
      M.chars.forEach((a, i) => { if (a.body) { HK.Body.drop(a.body); a.body = null; } a.worn = dress ? { outfit: O[i % O.length].no, pack: P[i % P.length].no, bow: Bw[i % Bw.length].no, victory: 0 } : { outfit: 0, pack: 0, bow: 0, victory: 0 }; });
      K.nodraw(false); K.free([at.x, at.y + 2, at.z + d, at.x, at.y + 1, at.z - 1, d > 20 ? 14 : 50]); for (let k = 0; k < 3; k++) K.draw(); const q = R.info.render; out[name] = [q.calls, q.triangles]; K.nodraw(true);
    };
    for (const d of [5, 30]) { see('plain ' + d + ' m', d, false); see('dressed ' + d + ' m', d, true); }
    out.q = HK.settings.quality; return out;
  });
  console.log('  twelve in view on Fast [draw calls, triangles]: ' + JSON.stringify(r));
  for (const [d, most] of [[5, 1.25], [30, 1.1]]) { const a = r['plain ' + d + ' m'], b = r['dressed ' + d + ' m']; ok(b[0] <= a[0] + 6, 'at ' + d + ' m: ' + (b[0] - a[0]) + ' more draw calls'); ok(b[1] <= a[1] * most, 'at ' + d + ' m: ' + (b[1] / a[1]).toFixed(3) + ' times the triangles, at most ' + most); }
  // each outfit's body against the plain one of the same person, over sixteen ways to look: the detailed one on Fast and on
  // the other settings, and the far one (the same on all of them); and going to Fast in a match makes them again
  const m = await p.evaluate(() => {
    const L = HK.Locker, G = HK.Game, M = HK.Match, scene = new THREE.Scene(), n = g => g.index.count / 3, out = {}, was = HK.settings.quality;
    const looks = Array.from({ length: 16 }, (_, i) => HK.lookOf({ s: 77 + i * 31, h: i % 5, c: -1, k: -1, b: -1, o: i % 3, f: -1, y: i >> 1 & 1, e: -1, m: 0, w: i % 4, n: i % 3 }));
    for (const q of ['low', 'medium']) { HK.settings.quality = q; G.applyQuality();
      looks.forEach((look, i) => { const c = new HK.Char('t', { name: '', color: M.COLORS[i % 12], look }), of = no => { c.worn = { outfit: no, pack: 0, bow: 0, victory: 0 }; const b = L.body(scene, c), r = [n(b.mk(1).geometry), n(b.lo.geometry)]; HK.Body.drop(b); return r; }, a = of(0);
        for (const it of L.kit.items.outfit) { const b = of(it.no), o = out[it.name] || (out[it.name] = {}); for (const [k, v, u] of [[q, b[0], a[0]], ['far', b[1], a[1]]]) { const e = o[k] || (o[k] = [0, 0, 0, 0]); e[0] = Math.max(e[0], v / u); e[1] += v / 16; e[2] += u / 16; } } }); }
    G.startSolo('T'); const me = M.me, K = window.__HK__; me.worn = { outfit: 9, pack: 1, bow: 0, victory: 0 }; me.hasPack = true; if (me.body) { HK.Body.drop(me.body); me.body = null; }
    K.nodraw(false); const see = () => { K.free([me.pos.x, me.pos.y + 1.5, me.pos.z + 4, me.pos.x, me.pos.y + 1, me.pos.z, 50]); K.draw(); return [n(me.body.hi.geometry), n(me.body.pk.geometry)]; };
    const a = see(); HK.settings.quality = 'low'; G.applyQuality(); const b = see(); HK.settings.quality = was; G.applyQuality(); K.nodraw(true); return { out, a, b };
  });
  console.log('  each outfit’s body, times the plain one at most [and triangles, plain → dressed, the mean of 16 looks]:');
  for (const k in m.out) { const o = m.out[k], s = q => o[q][0].toFixed(2) + ' [' + Math.round(o[q][2] / (q === 'far' ? 2 : 1)) + ' → ' + Math.round(o[q][1] / (q === 'far' ? 2 : 1)) + ']'; console.log('    ' + k.padEnd(18) + 'Fast ' + s('low') + '   others ' + s('medium') + '   far off ' + s('far'));
    ok(o.low[0] <= 1.5, k + ' on Fast: ' + o.low[0].toFixed(3) + ' times the plain body'); ok(o.medium[0] <= 2, k + ' on the higher settings: ' + o.medium[0].toFixed(3) + ' times the plain body'); ok(o.far[0] <= 1.5, k + ' far off: ' + o.far[0].toFixed(3) + ' times the plain body'); }
  ok(m.b[0] < m.a[0] && m.b[1] < m.a[1], 'going to Fast in a match does not make gear lighter: ' + m.a + ' then ' + m.b);
  await c.close();
};

(async () => {
  const want = process.argv.slice(2).filter(a => PART[a]), t0 = Date.now();
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--in-process-gpu', '--enable-webgl', '--ignore-gpu-blocklist', '--js-flags=--expose-gc'] });
  for (const k of want.length ? want : Object.keys(PART)) { const a = passed, b = failed, t = Date.now(); console.log(k); try { await PART[k](); } catch (e) { ok(false, k + ' stopped: ' + (e.stack || e).toString().slice(0, 900)); for (const c of browser.contexts()) await c.close().catch(() => {}); } console.log('  ' + (passed - a) + ' passed, ' + (failed - b) + ' failed, ' + Math.round((Date.now() - t) / 1000) + ' s'); }
  ok(!errors.length, 'errors on the page: ' + [...new Set(errors)].slice(0, 5).join(' | '));
  await browser.close();
  console.log((failed ? 'FAILED: ' : 'all passed: ') + passed + ' passed, ' + failed + ' failed, ' + Math.round((Date.now() - t0) / 1000) + ' s'); process.exit(failed ? 1 : 0);
})();
