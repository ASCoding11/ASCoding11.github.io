/*
 * Checks Hunger Trials' Locker (../locker.js) in a real browser: node + Playwright, nothing real reached.
 *   python3 -m http.server 8972        (from the repo root, in another terminal)
 *   node e63334287a3deaa3/hemlock/tests/locker-check.js [looks|contrast|page|play|room ...]     (no name: all of them)
 * PORT or BASE choose the address; SHOTS a folder to put pictures in. Ends with 1 if anything failed.
 *
 *   looks      every look draws, and draws differently from plain and from the others; gear stays by the body, a pack
 *              inside the plain pack's room, a bow the plain bow's size; hit shapes and moving parts are the same
 *   contrast   the hiding game's fairness: how far each outfit's colours are (CIE Lab, delta E) from the arena's own
 *              bushes, grass, bark, rock and water as the game draws them, by day and by night, against the free looks
 *   page       nobody else sees a trace; captains' Locker at three sizes and in Spanish
 *   buy        once on sale: a player who is no captain tries on, says not now, buys
 *   play       earned looks unlock exactly when they say; the winner's move stops when they move
 *   room       two players and an onlooker in one room (?net=local); a database that turns the new field down
 */
'use strict';
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), hook = require('./locker-hookup.js');
const BASE = process.env.BASE || 'http://localhost:' + (process.env.PORT || 8972), GAME = BASE + '/e63334287a3deaa3/hemlock/', DIR = path.join(__dirname, '..') + '/', SHOTS = process.env.SHOTS || '';
let passed = 0, failed = 0;
const ok = (v, what) => { if (v) passed++; else { failed++; console.log('  FAILED  ' + what); } };
const errors = [];
let browser = null;
async function context(o) {
  o = o || {};
  const c = await browser.newContext(Object.assign({ viewport: { width: 900, height: 600 } }, o.ctx));
  c.asked = [];
  c.on('request', r => c.asked.push(r.url()));
  await c.route(u => u.origin !== new URL(BASE).origin, r => r.abort());
  await c.route(u => /\/hemlock\/(index\.html|js\/\w+\.js)?$/.test(u.pathname), r => {
    const f = new URL(r.request().url()).pathname.split('/hemlock/')[1] || 'index.html';
    let t = hook.patch(f, fs.readFileSync(DIR + f, 'utf8'));
    // (a stand-in for a database that turns fields down: only in this test's copy)
    if (f === 'js/net.js' && o.refuse) t = t.replace("    async join(room, node, cb) {\n      this.cb = cb;", "    async join(room, node, cb) {\n      (window.__joins = window.__joins || []).push(Object.keys(node)); if (" + JSON.stringify(o.refuse) + ".some(k => k in node)) throw new Error('The database refused the room (test).');\n      this.cb = cb;");
    r.fulfill({ body: t, contentType: /js$/.test(f) ? 'text/javascript' : 'text/html' });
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
    const diff = (a, b) => { let n = 0, m = 0; for (let i = 0; i < a.length; i += 4) { if (a[i + 3] < 40 && b[i + 3] < 40) continue; m++; if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 60) n++; } return n / m; };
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
  for (const k in r.items) { const [d, who, , , desc] = r.items[k]; ok(d > (k.startsWith('bow') ? 0.06 : 0.1), k + ' is hardly different from ' + who + ' (' + d + ')'); ok(desc > 20, k + ' has no description'); }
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
  const r = await p.evaluate(() => {
    const K = window.__HK__, M = HK.Match, W = HK.World, me = M.me, L = HK.Locker, out = { rows: {}, surf: {}, area: {} };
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
    const pixels = ch => { M.chars.push(ch); const d = grab(); M.chars.length = 0; if (ch.body) { HK.Body.drop(ch.body); ch.body = null; } const l = []; for (let i = 0; i < d.length; i += 4) if (Math.abs(d[i] - bare[i]) + Math.abs(d[i + 1] - bare[i + 1]) + Math.abs(d[i + 2] - bare[i + 2]) > 14 && (i / 4 / w | 0) < h * 0.93) l.push(lab(d[i], d[i + 1], d[i + 2])); return l; };
    const items = L.kit.items.outfit;
    for (const [when, t] of [['day', 200], ['night', 510]]) {
      T = t; const S = {};
      for (const k in views) S[k] = avg(views[k].map(([x, yy, z, d, half]) => { const a = Math.atan2(cx - x, cz - z); K.free([x + Math.sin(a) * d, yy + d * (k === 'grass' || k === 'water' ? 0.7 : 0.15), z + Math.cos(a) * d, x, yy, z, 30]); return mean(grab(), 0.5 - half, 0.5 + half, 0.42, 0.58); }));
      out.surf[when] = Object.fromEntries(Object.entries(S).map(([k, v]) => [k, v.map(Math.round)]));
      K.free([px + 3.2, py + 1.5, pz + 5.1, px, py + 0.95, pz, 24]); grab(); bare = new Uint8ClampedArray(grab());
      const score = l => Object.fromEntries(Object.entries(S).map(([k, s]) => [k, l.reduce((a, v) => a + Math.hypot(v[0] - s[0], v[1] - s[1], v[2] - s[2]), 0) / l.length]));
      const least = q => Math.min(...Object.values(q)), free = base.map(b => { const l = pixels(person(b, 0)), q = score(l); return { b, q, n: l.length }; }).sort((a, b) => least(a.q) - least(b.q));
      const row = out.rows[when] = { free: {}, freeLeast: least(free[0].q), freeMid: least(free[12].q), n: free[0].n, items: {} };
      for (const k in S) row.free[k] = Math.min(...free.map(v => v.q[k]));
      // each outfit on the two contenders who were hardest to see in their own clothes
      for (const it of items) { const two = [free[0], free[1]].map(v => { const l = pixels(person(v.b, it.no)); return { q: score(l), n: l.length / v.n }; }); row.items[it.name] = { q: Object.fromEntries(Object.keys(S).map(k => [k, Math.min(two[0].q[k], two[1].q[k])])), n: Math.min(two[0].n, two[1].n), n1: Math.max(two[0].n, two[1].n) }; }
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
  await p.evaluate(() => { while (BackRoomWallet.balance() < 6000) if (BackRoomWallet.earn(200, 'test') === false) throw new Error('the wallet would not take the test money'); });
  await p.click('#btnLocker'); const bal = () => p.evaluate(() => BackRoomWallet.balance()), had = await bal();
  await p.click('.lk-t[data-no="9"]'); await p.waitForTimeout(300);
  ok(await p.evaluate(() => HK.Locker.wire()) === '', 'trying on does not wear'); ok(/Trying on/.test(await p.innerText('.lk-tag')), 'it says so'); await shot(p, 'buy-1');
  await p.click('#lockerBuy'); ok(await p.isVisible('#lockerYes') && await bal() === had, 'the price asks first'); await shot(p, 'buy-2');
  await p.click('#lockerNo'); ok(await bal() === had && await p.evaluate(() => HK.Locker.wire()) === '', '"Not now" costs nothing');
  await p.click('#lockerBuy'); await p.waitForFunction('!document.getElementById("lockerYes").disabled'); await p.click('#lockerYes'); await p.waitForFunction('HK.Locker.wire() === "o9"', null, { timeout: 8000 }).catch(() => {});
  ok(await p.evaluate(() => HK.Locker.wire()) === 'o9' && await bal() < had, 'buying takes the price and wears it');
  await p.click('.lk-t[data-no="63"]'); await p.waitForTimeout(200); ok(await p.evaluate(() => HK.Locker.wire()) === 'o9' && /To earn it: Win 25/.test(await p.innerText('.lk-info')) && !(await p.locator('#lockerBuy').count()), 'an earned look can’t be bought, and says how');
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
    // in a fight nothing of it shows: only a winner at the end gets the move
    kit.wear('victory', 5); HK.Game.startSolo('T'); M.phase = 'play'; let any = 0; for (let i = 0; i < 60; i++) { K.step(1); any = Math.max(any, M.me.winUp || 0); } res.play = any;
    return res;
  });
  ok(v.play === 0, 'no move during play');
  for (const no in v) if (no !== 'play') { const a = v[no], d = Math.max(...a.rest.map((x, i) => Math.abs(x - v[0].rest[i]))); ok(a.up > 0.9 && a.moved < 0.05, 'victory ' + no + ' shows and stays put (' + a.up + ', ' + a.moved + ')'); ok(a.n <= v[0].n + 1 && a.n < 40, 'victory ' + no + ' stops as fast as the plain one (' + a.n + ' steps, ' + v[0].n + ')'); if (+no) ok(d > 0.15, 'victory ' + no + ' looks like the plain one'); }
  console.log('  the moves stop after (steps of a 60th): ' + Object.keys(v).filter(k => k !== 'play').map(k => k + ': ' + v[k].n).join(', '));
  await c2.close();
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
  ok(JSON.stringify(see[0]) === JSON.stringify({ Ada: 'o11p5b4v5', Bo: 'o6', Cy: '' }), 'Ada sees ' + JSON.stringify(see[0])); ok(JSON.stringify(see[1]) === JSON.stringify(see[0]), 'Bo sees the same ' + JSON.stringify(see[1])); ok(Object.values(see[2]).every(v => !v), 'Cy, no captain, sees everyone plain ' + JSON.stringify(see[2]));
  const drawn = await pages[1].evaluate(() => { const K = __HK__, M = HK.Match, a = M.chars.find(c => c.name === 'Ada'); K.manual(true); K.nodraw(false); a.item = 'bow'; a.hasPack = true; const f = [Math.sin(a.yaw), Math.cos(a.yaw)]; K.free([a.pos.x + f[0] * 2.6, a.pos.y + 1.4, a.pos.z + f[1] * 2.6, a.pos.x, a.pos.y + 1, a.pos.z, 45]); K.draw(); K.draw(); return { own: !!(a.body && a.body.pkOwn), bow: HK.Game.scene.children.some(o => o.isInstancedMesh && o.count === 1 && o.geometry === (window.__b = o.geometry) && o.visible && o.instanceMatrix.count === 24) }; });
  ok(drawn.own && drawn.bow, 'Bo draws Ada’s outfit, pack and bow ' + JSON.stringify(drawn)); await shot(pages[1], 'room-ada');
  await c.close();
  // the database turning fields down: the new one goes first, then the look; anything else is still an error
  for (const [refuse, joins, joined] of [[['lw'], 2, true], [['lw', 'lk'], 3, true], [['n'], 3, false], [[], 1, true]]) {
    const c1 = await context({ refuse }), p = await open(c1, '&net=local&locker=1');
    const r = await p.evaluate(async () => { __HK__.nodraw(true); HK.Locker.kit.wear('outfit', 3); let e = ''; try { await HK.Net.join('Ada', 'lk2'); } catch (x) { e = x.message; } return { j: window.__joins, e, lw: HK.Net.lw, s: HK.UI.screen }; });
    ok(r.j.length === joins && (r.s === 'lobby') === joined && !!r.e === !joined, 'refusing ' + refuse + ': ' + JSON.stringify(r)); ok(r.lw === (refuse.length ? '' : 'o3'), 'you see yourself as the others do'); await c1.close();
  }
};

(async () => {
  const want = process.argv.slice(2).filter(a => PART[a]), t0 = Date.now();
  browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const k of want.length ? want : Object.keys(PART)) { const a = passed, b = failed, t = Date.now(); console.log(k); try { await PART[k](); } catch (e) { ok(false, k + ' stopped: ' + (e.stack || e).toString().slice(0, 900)); for (const c of browser.contexts()) await c.close().catch(() => {}); } console.log('  ' + (passed - a) + ' passed, ' + (failed - b) + ' failed, ' + Math.round((Date.now() - t) / 1000) + ' s'); }
  ok(!errors.length, 'errors on the page: ' + [...new Set(errors)].slice(0, 5).join(' | '));
  await browser.close();
  console.log((failed ? 'FAILED: ' : 'all passed: ') + passed + ' passed, ' + failed + ' failed, ' + Math.round((Date.now() - t0) / 1000) + ' s'); process.exit(failed ? 1 : 0);
})();
