/*
 * Wet Paint: tests for the locker (js/locker.js, js/looks.js, ../shop/catalog/wet-paint.js). In a real browser, with the
 * museum stepped by hand, so it does not depend on how fast the computer draws.
 *
 *   python3 -m http.server 8123                                        (from the repo root)
 *   NODE_PATH=$(npm root -g) node e63334287a3deaa3/wet-paint/tests/locker.js [part ...]
 *
 * Parts (all of them if none is named; each is independent, so they can run side by side):
 *   gate     nobody but a captain sees, loads or saves anything of it
 *   data     every item has its drawing, its Spanish and its price; a quarter are earned; no two look the same
 *   fair     no look changes a time, a speed, what is noticed or how plainly a run shows
 *   earn     progress is counted from finished jobs, once each, and old or broken saves load
 *   museum   each look is really drawn in the museum, and cleaned up again
 *   shop     (switches flipped in flight, nothing on disk) the odds, the way to the shop, and only what is won can be worn
 *   layout   nothing runs off or overlaps, at five sizes in both languages; the job cards stay readable
 */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const BASE = process.env.BASE || 'http://localhost:8123', URL0 = BASE + '/e63334287a3deaa3/wet-paint/';
let bad = 0, n = 0; const ok = (c, m, x) => { n++; if (!c) { bad++; console.log('  FAIL ' + m, x === undefined ? '' : JSON.stringify(x)); } };
async function open(o = {}) {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const ctx = await b.newContext({ viewport: { width: o.w || 480, height: o.h || 320 }, hasTouch: !!o.touch, isMobile: !!o.touch, serviceWorkers: 'block', reducedMotion: o.calm ? 'reduce' : 'no-preference' }), p = await ctx.newPage(); { const wait = p.waitForFunction.bind(p); p.waitForFunction = (f, a, w) => wait(f, a, Object.assign({ polling: 100 }, w)); } p.errors = []; p.urls = [];      // (it looks on a timer: `hand` stops the frames it would wait for)
  p.on('pageerror', e => p.errors.push(e.message)); p.on('console', m => { if (m.type() === 'error') p.errors.push(m.text()); }); p.on('request', r => p.urls.push(r.url()));
  await ctx.addInitScript(o => { if (!sessionStorage.getItem('seeded')) { sessionStorage.setItem('seeded', '1'); for (const k in o.save) localStorage.setItem(k, o.save[k]); } if (o.shop) window.__gameshopOpen = true; if (o.hand) { window.__raf = window.requestAnimationFrame.bind(window); window.requestAnimationFrame = () => 0; } if (o.seed) { let s = o.seed; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; } }, { save: Object.assign({ 'lang:v1': o.lang || 'en' }, o.save), hand: !!o.hand, shop: !!o.shop, seed: o.seed || 0 });
  for (const [glob, fn] of o.patch || []) await ctx.route(glob, async r => { const res = await r.fetch(); r.fulfill({ response: res, body: fn(await res.text()) }); });
  await p.goto(URL0 + (o.page || '') + (o.off ? '' : '?locker=1'), { waitUntil: 'load' }); if (!o.page) await p.waitForFunction(() => window.WP && WP.museum); if (!o.page) await p.evaluate(() => { WP.twist.only = 'none'; }); if (!o.page) await p.evaluate(() => Promise.all(Object.keys(WP.PAINTINGS).map(id => new Promise(r => WP.ART.when(id, r))))); if (!o.off) await p.waitForFunction(() => WP.locker && document.getElementById('lkOpen')); p.done = () => b.close(); return p;
}
const T = {};
T.gate = async () => {
  const p = await open({ off: true, hand: true }); await p.waitForTimeout(1500);
  ok(!p.urls.some(u => /cosmetics\.js|wallet\.js|locker/.test(u)), 'nothing of the locker is fetched', p.urls.filter(u => /locker|cosm|shop/.test(u)));
  ok(await p.evaluate(() => !WP.locker && !document.querySelector('[id^=lk],#locker') && !/locker|casillero/i.test(document.body.innerText)), 'no trace on the page');
  await p.evaluate(() => { const J = WP.museum.job; J.start(); J.wanted.forEach(w => { w.step = 3; }); const o = J.OUT[0]; WP.museum.put(o.x, o.z); for (let i = 0; i < 60; i++) J.step(1 / 20); });
  ok(await p.evaluate(() => WP.museum.job.state === 'away' && !document.getElementById('jobCard').hidden), 'the game plays without it');
  ok(await p.evaluate(() => !Object.keys(localStorage).some(k => /looks|career/.test(k))), 'nothing saved', await p.evaluate(() => Object.keys(localStorage))); ok(!p.errors.length, 'no errors', p.errors); await p.done();
  const cat = fs.readFileSync(path.join(__dirname, '../../shop/catalog/wet-paint.js'), 'utf8');
  ok(!/live\s*:/.test(cat), 'the shop is shut on disk');
};
T.data = async () => {
  const p = await open({ hand: true }), d = await p.evaluate(() => { const L = WP.locker.test, C = BackRoomCosmetics; return { back: C.DUP_REFUND, live: C.gameItems('wet-paint').length, items: L.ITEMS.map(it => ({ id: it.id, slot: it.slot, key: it.key, earned: !!it.earned, name: it.name, rarity: it.rarity, price: it.shop ? C.itemPrice(it.shop) : 0, drawn: it.slot === 'paint' ? !!L.PAINT[it.key] : it.slot === 'getaway' ? !!L.GETAWAY[it.key] : it.slot === 'guard' ? WP.GUARDWEAR.some(o => o.id === L.OUTFIT[it.key] && o.name.toLowerCase() === it.name.toLowerCase() && o.later) : true, es: it.slot === 'guard' || !!L.ES[it.key] })), extra: [Object.keys(L.PAINT).length, Object.keys(L.GETAWAY).length, Object.keys(L.OUTFIT).length], goal: L.EARNED[4].goal, fit: WP.museum.job.fit.length }; });
  const by = s => d.items.filter(i => i.slot === s), css = fs.readFileSync(path.join(__dirname, '../locker.css'), 'utf8');
  ok(d.live === 0, 'nothing is on sale'); ok(d.items.length === 29, '29 looks', d.items.length); ok(new Set(d.items.map(i => i.id)).size === 29, 'no id twice');
  const e = d.items.filter(i => i.earned).length / d.items.length; ok(e >= 0.2 && e <= 0.3, 'about a quarter are earned', e);
  d.items.forEach(i => { ok(i.drawn, i.id + ' is drawn'); ok(i.es, i.id + ' has Spanish'); ok(i.earned || d.back > 0 && i.price > d.back, i.id + ' costs more than a duplicate pays back', [i.price, d.back]); if (i.slot === 'card') ok(css.includes('.lk-' + i.key + '{'), i.id + ' has its paper'); });
  ok(d.extra[0] === by('paint').length && d.extra[1] === by('getaway').length && d.extra[2] === by('guard').length, 'no drawing without an item', d.extra); ok(d.goal === d.fit, 'Grand Finale asks for the real number of pictures', [d.goal, d.fit]);
  const same = await p.evaluate(() => { const L = WP.locker.test, out = {}; L.open(); ['guard', 'paint', 'getaway'].forEach(s => { L.go(s); const a = [...document.querySelectorAll('.lkTile canvas')].map(c => c.toDataURL()); out[s] = [a.length, new Set(a).size]; }); return out; });
  for (const s in same) ok(same[s][0] === same[s][1] && same[s][0] === by(s).length + 1, s + ': every tile looks different', same[s]);
  ok(!p.errors.length, 'no errors', p.errors); await p.done();
};
T.fair = async () => {
  const p = await open({ hand: true, seed: 4242 }), r = await p.evaluate(() => {
    // the same fake drying under a guard's nose, in every paint: what is seen, and when. Then how plainly its runs show
    const M = WP.museum, J = M.job, L = WP.locker.test, rnd = Math.random, run = id => {
      L.wear('paint', L.ITEMS.find(i => i.id === id) || null); let s = 9; Math.random = () => (s = (s * 16807) % 2147483647) / 2147483647; J.list(); J.wanted[0].p = J.fit.find(q => q.id === 'ermine'); J.wanted[0].id = 'ermine'; J.start(); const w = J.wanted[0], p = w.p, g = J.guards[0].p; w.copy = WP.easel.copy('ermine'); WP.easel.auto(w.copy, 0.8, 0); w.step = 2;
      M.put(p.x + p.nx * 0.9, p.z + p.nz * 0.9); M.crowd.people.forEach(q => { if (!q.guard) { q.walk = true; } }); J.guards.forEach(h => { h.p.x = -99; }); s = 9; M.keys.act = true; for (let i = 0; i < 90 && w.step < 3; i++) J.step(1 / 20); M.keys.act = false; const f = w.fake, shape = JSON.stringify(f.runs.map(q => [q.x, q.y, q.w, q.len, q.wait]));
      g.x = p.x + p.nx * 1.3; g.z = p.z + p.nz * 1.3; g.yaw = Math.atan2(-p.nx, -p.nz); M.put(22.5, 35.1); f.age = f.holds - 1; let at = 0; for (let i = 0; i < 1200 && !f.noticed; i++) { g.x = p.x + p.nx * 1.3; g.z = p.z + p.nz * 1.3; g.yaw = Math.atan2(-p.nx, -p.nz); J.step(1 / 20); at = f.age; }
      Math.random = rnd; return { shape: shape.length + ':' + shape.slice(0, 80), at: +at.toFixed(2), noticed: f.noticed };
    }, out = {}; run(null); out.plain = run(null); L.ITEMS.filter(i => i.slot === 'paint').forEach(i => { out[i.key] = run(i.id); }); L.wear('paint', null); return out;
  });
  ok(r.plain.noticed, 'the guard notices the plain one', r.plain); for (const k in r) ok(JSON.stringify(r[k]) === JSON.stringify(r.plain), k + ': same runs, noticed at the same moment', [r[k], r.plain]);
  const see = await p.evaluate(() => {                                   // average colour distance between a run and the wall or picture it crosses, over every stealable picture
    const L = WP.locker.test, J = WP.museum.job, hex = h => { const m = /^#(..)(..)(..)$/.exec(h); return m ? m.slice(1).map(x => parseInt(x, 16)) : h.match(/\d+/g).map(Number); }, dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]), out = {}, seen = {};
    const cases = J.fit.map(p => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(p.sheet.canvas, p.pl.x, p.pl.y, p.pl.pw, p.pl.ph, 0, 0, 32, 32); const d = g.getImageData(0, 0, 32, 32).data, px = (x, y) => { const i = (Math.floor(y * 32) * 32 + Math.floor(x * 32)) * 4; return [d[i], d[i + 1], d[i + 2]]; }, r = WP.ART.rng(3); const R = []; for (let i = 0; i < 15; i++) R.push({ x: (i + 0.2 + r() * 0.6) / 15, y: 0.12 + r() * 0.72 }); return { R, px, wall: hex(WP.MAP.PAL[WP.MAP.room[p.room].wall]) }; });
    const score = key => { let s = 0, n = 0, low = 1e9; cases.forEach(c => { let q = 0; const R = c.R.map(q => { const v = c.px(q.x, q.y); return { x: q.x, y: q.y, col: 'rgb(' + v.join(',') + ')' }; }); if (key) L.dip(R, key); R.forEach(u => { let cols = [hex(u.col)]; const P = L.PAINT[key]; if (P && P.tile) { const d = P.tile.getContext('2d').getImageData(0, 0, 32, 32).data; cols = []; for (let y = 1; y < 32; y += 3) { const i = (y * 32 + 8) * 4; cols.push([d[i], d[i + 1], d[i + 2]]); } } cols.forEach(v => { const e = (dist(v, c.wall) + dist(v, c.px(u.x, Math.min(0.96, u.y + 0.2)))) / 2; s += e; q += e / cols.length; n++; }); }); low = Math.min(low, q / 15); }); return [Math.round(s / n), Math.round(low)]; };
    out.plain = score(null); Object.keys(L.PAINT).forEach(k => { out[k] = score(k); }); return out;
  });
  console.log('  how plainly a run shows (average, worst picture):', JSON.stringify(see)); for (const k in see) ok(see[k][0] >= see.plain[0] && see[k][1] >= see.plain[1], k + ' shows at least as plainly as the plain runs', [see[k], see.plain]);
  const guards = await p.evaluate(() => { const M = WP.museum, L = WP.locker.test, J = M.job, out = {}; let n = 0; Array(9).fill(null).concat(L.ITEMS.filter(i => i.slot === 'guard'), null).forEach(it => { L.wear('guard', it); const g = J.guards[0].p; M.crowd.time(30); J.list(); J.start(); for (let i = 0; i < 100; i++) { M.crowd.step(1 / 20, { x: 0, z: 0 }, 0); J.step(1 / 20); } const at = M.crowd.people.filter(p => p.guard).map(p => [p.x.toFixed(3), p.z.toFixed(3), p.yaw.toFixed(3)]).join(); if (it || !out.plain || n < 9) out[it ? it.key : 'plain'] = at; else out['plain again'] = at; n++; }); L.wear('guard', null); return out; });
  for (const k in guards) ok(guards[k] === guards.plain, k + ': the guards walk the same rounds', [guards[k], guards.plain]);
  ok(!p.errors.length, 'no errors', p.errors); await p.done();
};
T.earn = async () => {
  const p = await open({ hand: true, save: { 'wetpaint:best': '92.4' } });          // a time from before copies were painted: it must not count
  // (the browser draws once between rounds: without that it keeps every drawing on a canvas for later, twice as much each round, until it runs out of memory)
  const job = async (n, o = {}) => { await p.evaluate(() => new Promise(r => window.__raf(() => window.__raf(r)))); return p.evaluate(([n, o]) => {
    const M = WP.museum, J = M.job, say = () => ({ c: WP.locker.test.career(), card: J.card, title: document.getElementById('cardT').textContent, won: document.getElementById('lkWon').hidden ? '' : document.getElementById('lkWon').textContent });
    J.list(); document.getElementById(o.guard ? 'sideGuard' : 'sideThief').click(); if (o.guard) document.querySelectorAll('#levels button')[o.level].click();
    if (o.ids) J.wanted = J.fit.slice(o.ids[0], o.ids[1]).map(p => ({ p, id: p.id, step: 0, copy: null, fake: null, prog: 0, drawn: 0 })); J.start();
    if (o.guard) {
      for (let k = J.rogues().list.length; k--;) {
        const r = M.crowd.people.find(q => !q.guard && J.rogues().of(q)); M.crowd.people.forEach(q => { if (q !== r && Math.hypot(q.x - r.x, q.z - r.z) < 4) q.x -= 40; });
        for (let i = 0; i < 120 && J.state === 'on' && J.rogues().of(r); i++) { M.put(r.x, r.z + 0.7, Math.PI); M.face(Math.PI, 0.17); M.keys.act = true; J.step(1 / 20); } M.keys.act = false;
      }
      for (let i = 0; i < 80 && !J.card; i++) J.step(1 / 20); return say();
    }
    J.wanted.forEach((w, i) => { if (i < n) w.step = 3; }); J.time = o.time || 400; J.shook = o.shook || 0; M.put(J.OUT[0].x, J.OUT[0].z); J.guards.forEach(g => { g.p.x = -99; });
    for (let i = 0; i < 120 && !J.card; i++) { M.keys.act = n < 3; J.step(1 / 20); } M.keys.act = false; return say();
  }, [n, o]); };
  let r = await job(3); ok(r.card && r.c.all === 1 && r.c.clean === 1 && r.c.works.length === 3 && !r.won, 'a full, clean round counts once', r);
  r = await job(2); ok(r.card && r.c.all === 1 && r.c.clean === 1 && r.c.works.length >= 4, 'leaving with two counts the two pictures only', r); r = await job(3, { shook: 2 }); ok(r.c.shook === 1 && r.c.all === 2, 'two chases in one round count as one', r);
  for (let i = 0; i < 2; i++) r = await job(3); ok(!r.won && r.c.all === 4, 'nothing before the fifth', r); r = await job(3); ok(/Forger/.test(r.won), 'Forger\u2019s Green on the fifth', r); r = await job(3); ok(!r.won, 'said once', r.won);
  r = await job(3, { time: 170 }); ok(/Midnight Oil/.test(r.won), 'Midnight Oil under 3:00', r.won); r = await job(3, { time: 160 }); ok(!/Midnight/.test(r.won), 'said once', r.won);
  let finale = 0; const every = await p.evaluate(() => WP.museum.job.fit.length); for (let i = 0; i < 15; i++) { const from = Math.min(i * 3, every - 3); r = await job(3, { ids: [from, from + 3] }); if (/Grand Finale/.test(r.won)) { finale++; ok(r.c.works.length === every, 'not before the last picture', r.c.works.length); } }       // the random rounds above may have had the last three already
  ok(r.c.works.length === every && finale === 1, 'every picture earns Grand Finale, once', [r.c.works.length, finale]);
  const was = r.c.all; r = await job(0, { guard: true, level: 0 }); ok(r.title === 'Case closed' && r.c.cases === 0 && r.c.all === was, 'the lesson with one thief is won, but is no case with both caught', r); r = await job(0, { guard: true, level: 1 }); ok(r.title === 'Case closed' && r.c.cases === 1 && r.c.all === was, 'catching both as the guard counts a case, and nothing else', r); await p.evaluate(() => { WP.museum.job.list(); document.getElementById('sideThief').click(); });
  const before = (await p.evaluate(() => localStorage.getItem('wetpaint:career'))); await p.evaluate(() => { const J = WP.museum.job; J.list(); J.start(); J.wanted[0].step = 3; J.wander(); J.list(); }); ok(before === await p.evaluate(() => localStorage.getItem('wetpaint:career')), 'giving up counts nothing'); ok(!p.errors.length, 'no errors', p.errors); await p.done();
  for (const s of ['{', '[]', 'null', '{"v":1,"all":-4,"cases":"x","works":["nope","nope"]}', '{"v":9,"all":50}']) { const q = await open({ hand: true, save: { 'wetpaint:career': s, 'wetpaint:looks': s, 'wetpaint:guard': 'wizard', 'wetpaint:best': '-3', 'wetpaint:side': 'cat' } }), c = await q.evaluate(() => [WP.locker.test.career(), ['guard', 'paint', 'getaway', 'card'].map(WP.locker.test.worn)]); ok(!q.errors.length && c[0].all === 0 && c[0].cases === 0 && !c[0].works.length && c[1].every(x => !x), 'a broken save loads: ' + s, [c, q.errors]); await q.done(); }
  const o = await open({ hand: true, save: { 'wetpaint:guard': 'soldier' } }); ok(await o.evaluate(() => WP.locker.test.worn('guard').key === 'field-kit' && WP.locker.test.dressed === 'soldier'), 'an outfit picked on the cast page before is still worn'); await o.done();
};
T.museum = async () => {
  const p = await open({ hand: true }), r = await p.evaluate(async () => {
    const M = WP.museum, J = M.job, L = WP.locker.test, get = k => L.ITEMS.find(i => i.key === k), out = { away: {}, paint: {}, guard: {} }, px = () => { M.render(); const c = document.createElement('canvas'); c.width = 240; c.height = 160; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(M.renderer.domElement, 0, 0, 240, 160); return g.getImageData(0, 0, 240, 160).data; }, diff = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]) > 40) n++; return n; };
    for (const it of [null].concat(L.ITEMS.filter(i => i.slot === 'getaway'))) { L.wear('getaway', it); J.list(); M.put(22.5, 34); M.frame(0.01); const a = px(); WP.locker.away(M.scene, M.pos); WP.locker.step(0.6); const on = !!L.showing, d = diff(a, px()); WP.locker.step(1); out.away[it ? it.key : 'none'] = [on, d, !!L.showing, diff(a, px())]; }
    L.wear('getaway', null); const mem = () => { const i = M.info(); return [i.geometries, i.textures]; }, m0 = mem(); L.wear('getaway', get('golden-frames')); for (let i = 0; i < 12; i++) { WP.locker.away(M.scene, M.pos); WP.locker.step(0.3); M.render(); WP.locker.step(2); } out.mem = [m0, mem()];
    const P = J.fit[0]; for (const it of [null].concat(L.ITEMS.filter(i => i.slot === 'paint'))) { L.wear('paint', it); J.list(); J.wanted[0].p = P; J.wanted[0].id = P.id; J.start(); const w = J.wanted[0]; w.copy = WP.easel.copy(P.id); WP.easel.auto(w.copy, 1, 0); w.step = 2; M.put(P.x + P.nx * 1.4, P.z + P.nz * 1.4, Math.atan2(-P.nx, -P.nz)); M.crowd.people.forEach(q => { q.walk = true; });          // nobody is looking at it
      M.keys.act = true; for (let i = 0; i < 90 && w.step < 3; i++) J.step(1 / 20); M.keys.act = false; if (!w.fake) { out.paint[it ? it.key : 'none'] = 'no fake'; continue; } w.fake.wet(0.99); const c = w.fake.out.getContext('2d').getImageData(0, 0, w.fake.w, w.fake.h).data; let h = 0; for (let i = 0; i < c.length; i += 16) h = (h * 31 + c[i] + c[i + 1] * 3 + c[i + 2] * 7) | 0; out.paint[it ? it.key : 'none'] = [h, w.fake.runs.filter(q => q.ink).length, w.fake.pool.children.length]; }
    L.wear('paint', null); J.list(); for (const it of L.ITEMS.filter(i => i.slot === 'guard')) { L.wear('guard', it); while (M.crowd.ready()); M.crowd.draw(0.05, M.camera, true); const g = M.crowd.people.filter(q => q.guard); out.guard[it.key] = g.every(q => q.fig && q.fig.def.wear === L.OUTFIT[it.key]); } out.bodies = M.scene.children.filter(o => M.crowd.people.some(q => q.fig && q.fig.root === o)).length <= M.crowd.people.length;
    L.wear('guard', null); out.saved = [localStorage.getItem('wetpaint:guard'), localStorage.getItem('wetpaint:looks')]; L.wear('card', get('blueprint')); out.card = [document.querySelector('#jobCard .paper').className, getComputedStyle(document.getElementById('cardT')).color]; return out;
  });
  for (const k in r.away) if (k === 'none') ok(!r.away[k][0] && r.away[k][1] < 20, 'no getaway, nothing drawn', r.away[k]); else ok(r.away[k][0] && r.away[k][1] > 60 && !r.away[k][2] && r.away[k][3] < 20, k + ' is drawn, then gone', r.away[k]);
  ok(r.mem[1][0] <= r.mem[0][0] + 1 && r.mem[1][1] <= r.mem[0][1] + 1, 'twelve getaways leave nothing behind', r.mem); const h = Object.values(r.paint).map(v => v[0]); ok(new Set(h).size === h.length && h.length === 12, 'every paint colours the fake differently', r.paint);
  for (const k in r.guard) ok(r.guard[k], k + ' is on every guard'); ok(r.bodies, 'no guard left behind'); ok(r.saved[0] === 'uniform', 'taking it off is saved', r.saved); ok(/lk-blueprint/.test(r.card[0]) && r.card[1] === 'rgb(238, 245, 255)', 'the job card changes paper', r.card); 
  const side = await p.evaluate(() => {                                    // the guard's side: the player is dressed like the others, and the computer thieves' fakes stay plain
    const M = WP.museum, J = M.job, L = WP.locker.test, get = k => L.ITEMS.find(i => i.key === k), out = {}; L.wear('paint', get('candy-stripe')); J.list(); document.getElementById('sideGuard').click(); J.start(); out.plain = M.me.def.wear;
    const w = J.wanted[0]; w.copy = WP.easel.copy(w.id); WP.easel.auto(w.copy, 0.9, 0); const f = J.hang(w); out.dyed = f.runs.filter(q => q.ink).length; J.list(); L.wear('guard', get('captain-frame')); J.start(); out.hero = M.me.def.wear;
    J.list(); document.getElementById('sideThief').click(); J.start(); const v = J.wanted[0]; v.copy = WP.easel.copy(v.id); WP.easel.auto(v.copy, 0.9, 0); out.mine = J.hang(v).runs.filter(q => q.ink).length; out.role = M.me.def.role; L.wear('paint', null); L.wear('guard', null); J.list(); return out;
  });
  ok(side.plain === 'uniform' && side.hero === 'hero', 'the player wears the guards\u2019 outfit on their side, and changes with it', side); ok(side.dyed === 0 && side.mine === 15, 'your own fakes run in the paint, the computer thieves\u2019 never do', side);
  ok(!p.errors.length, 'no errors', p.errors); await p.done();
  const q = await open({ hand: true, calm: true }), s = await q.evaluate(() => { const L = WP.locker.test, M = WP.museum; L.wear('getaway', L.ITEMS.find(i => i.key === 'confetti-pop')); WP.locker.away(M.scene, M.pos); const at = () => Array.from(L.showing.m.instanceMatrix.array).map(x => x.toFixed(4)).join(); WP.locker.step(0.1); const a = at(); WP.locker.step(0.8); return a === at(); }); ok(s, 'with reduced motion the pieces hang still'); await q.done();
};
// the shop opened in flight: nothing on disk changes, and no money or server is involved (cosmetics.js's own local test wallet)
const OPEN = [['**/shop/catalog/wet-paint.js', s => s.replace("game: 'wet-paint',", "game: 'wet-paint', live: true,")]];
T.shop = async () => {
  const p0 = await open({ off: true, hand: true, patch: OPEN }); await p0.waitForFunction(() => WP.locker);
  ok(await p0.evaluate(() => document.getElementById('lkOpen').hidden), 'a new player is not shown it before their first getaway'); ok(await p0.evaluate(() => { WP.locker.done({ side: 'thief', ok: true, all: true, clean: true, shook: 0, time: 999, ids: ['ermine'] }); return WP.locker.test.career().all === 1 && document.getElementById('lkOpen').hidden && document.getElementById('lkWon').hidden; }), 'payments off: progress counts, but there is still no trace'); ok(await p0.evaluate(() => { const L = WP.locker.test; return !L.ITEMS.some(i => L.owns(i)) && !L.wear('guard', L.ITEMS[0]) && !L.worn('guard'); }), 'payments off: nothing is owned, nothing can be worn'); await p0.done();
  const seen = []; for (const save of [{}, { 'wetpaint:best-guard': '90.0' }]) { const q = await open({ off: true, hand: true, shop: true, patch: OPEN, save }); await q.goto(URL0 + '?cosmetics=1', { waitUntil: 'load' }); await q.waitForFunction(() => WP.locker); await q.waitForTimeout(500); seen.push(await q.evaluate(() => [!document.getElementById('lkOpen').hidden, !!WP.lockerFree()])); await q.done(); }
  ok(!seen[0][1] && !seen[0][0] && seen[1][0], 'on sale: the locker shows after a first win as the guard, the lesson with one thief too', seen);
  const c = await open({ off: true, hand: true, page: 'cast.html', patch: OPEN }); await c.waitForSelector('.tagn b'); ok(await c.evaluate(() => document.querySelectorAll('.tagn.guard').length) === 1, 'the cast page then dresses guards in the uniform only', await c.evaluate(() => document.querySelectorAll('.tagn.guard').length)); await c.done();
  const p = await open({ off: true, shop: true, w: 1100, h: 760, patch: OPEN.concat([['**/e63334287a3deaa3/cosmetics.js', s => s]]), save: { 'wetpaint:career': '{"v":1,"cases":1}' } }); await p.goto(URL0 + '?cosmetics=1', { waitUntil: 'load' }); await p.waitForFunction(() => window.WP && WP.locker && window.BackRoomWallet);
  ok(await p.evaluate(() => BackRoomCosmetics.on() && !BackRoomCosmetics.server() && BackRoomCosmetics.gameItems('wet-paint').length === 22), 'the test shop is on, with 22 items', await p.evaluate(() => [BackRoomCosmetics.on(), BackRoomCosmetics.server(), BackRoomCosmetics.gameItems('wet-paint').length]));
  const txt = () => p.evaluate(() => document.querySelector('.lkInfo').innerText), worn = () => p.evaluate(() => { const w = WP.locker.test.worn('paint'); return w && w.key; });
  await p.click('#lkOpen'); await p.click('.lkTabs [data-slot=paint]'); await p.click('[data-id=wp-paint-cobalt-blue]'); ok(/\d% chance in .+, .*emeralds to open/.test(await txt()), 'it says the chance, the drop and what a drop costs', await txt()); ok(!/Wear it|Buy/.test(await txt()), 'not wearable before it is won, and nothing is sold here');
  await p.click('.lkAct .go'); await p.waitForSelector('#gameShop iframe'); ok(await p.evaluate(() => { const f = document.querySelector('#gameShop iframe').src; GameShop.close(); return /shop\/\?in=wet-paint/.test(f); }) && !(await worn()), 'its button opens this game’s shop');
  // won: the test wallet has it a moment after the shop's "Wear it", as the real one may
  await p.evaluate(() => { document.dispatchEvent(new CustomEvent('gameshop:wear', { detail: { id: 'wp-paint-cobalt-blue' }, cancelable: true })); const o = BackRoomCosmetics.owned, e = BackRoomCosmetics.equip, q = BackRoomCosmetics.gameEquipped; let on = false;
    BackRoomCosmetics.owned = () => { const r = o(); return Object.assign({}, r, { items: r.items.concat('wp-paint-cobalt-blue') }); }; BackRoomCosmetics.equip = id => id === 'wp-paint-cobalt-blue' ? on = true : e(id); BackRoomCosmetics.gameEquipped = g => Object.assign({}, q(g), on ? { paint: { id: 'wp-paint-cobalt-blue' } } : {}); });
  await p.waitForFunction(() => { const w = WP.locker.test.worn('paint'); return w && w.key === 'cobalt-blue'; }, null, { timeout: 8000 }).catch(() => {}); ok(await worn() === 'cobalt-blue' && /Take it off/.test(await txt()), 'a look just won is put on from the shop', [await worn(), await txt()]);
  await p.click('.lkTabs [data-slot=paint]'); await p.click('[data-id=wp-paint-old-master]'); ok(!/chance in|Wear it|Open the shop/.test(await txt()) && /0 of 25/.test(await txt()), 'an earned look is in no drop and has no button', await txt());
  ok(await p.evaluate(() => { localStorage.setItem('wetpaint:career', JSON.stringify({ v: 1, all: 25 })); const L = WP.locker.test, it = L.ITEMS.find(i => i.key === 'old-master'); return L.wear('paint', it) && L.worn('paint') === it ; }), 'earned, it goes on over the one that was won');
  ok(await p.evaluate(() => { localStorage.setItem('wetpaint:looks', JSON.stringify({ v: 1, getaway: 'wp-getaway-golden-frames', card: 'wp-paint-old-master' })); return !WP.locker.test.worn('getaway') && !WP.locker.test.worn('card'); }), 'a save edited by hand wears nothing'); ok(!p.errors.length, 'no errors', p.errors); await p.done();
};
T.layout = async () => {
  await Promise.all(['en', 'es'].map(async lang => {
    const p = await open({ lang, w: 1366, h: 768 }); await p.waitForSelector('#lkOpen:not([hidden])');
    for (const [w, h] of [[1366, 768], [1920, 1080], [390, 844], [844, 390], [320, 568]]) {
      await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(150); const tag = lang + ' ' + w + 'x' + h;
      const without = await p.evaluate(() => { const b = document.getElementById('lkOpen'), c = document.getElementById('jobCard'); b.style.display = 'none'; const w = c.scrollWidth; b.style.display = ''; return Math.max(w, innerWidth); });       // the card itself is a little too wide on a narrow phone; the locker's button must not add to it
      const over = sel => p.evaluate(([sel, wide]) => { const R = document.querySelector(sel), out = [], els = [...R.querySelectorAll('button,h1,h2,h3,p,b,a')].filter(e => e.offsetParent && e.getClientRects().length && !e.closest('.lkMini')); if (R.scrollWidth > wide + 1) out.push('sideways ' + R.scrollWidth); els.forEach(e => { const r = e.getBoundingClientRect(); if (r.left < -1 || r.right > wide + 1) out.push('off: ' + e.textContent.slice(0, 30)); if (e.tagName === 'BUTTON' && e.scrollWidth > e.clientWidth + 1) out.push('cut: ' + e.textContent.slice(0, 30)); }); const B = els.filter(e => e.tagName === 'BUTTON'); B.forEach((a, i) => B.slice(i + 1).forEach(b => { const x = a.getBoundingClientRect(), y = b.getBoundingClientRect(); if (Math.min(x.right, y.right) - Math.max(x.left, y.left) > 1 && Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top) > 1) out.push('overlap: ' + a.textContent.slice(0, 20) + ' / ' + b.textContent.slice(0, 20)); })); return out; }, [sel, sel === '#jobCard' ? without : w]);
      ok(!(await over('#jobCard')).length, tag + ' the job card', await over('#jobCard')); await p.evaluate(() => WP.locker.test.open());
      for (const s of ['guard', 'paint', 'getaway', 'card']) { await p.evaluate(s => { WP.locker.test.go(s); const t = document.querySelectorAll('.lkTile'); t[t.length - 1].click(); }, s); const o = await over('#locker'); ok(!o.length, tag + ' ' + s, o); if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + tag.replace(' ', '-') + '-' + s + '.png' }); }
      const small = await p.evaluate(() => [...document.querySelectorAll('.lkTabs button,.lkAct button,.lkX')].filter(b => b.getBoundingClientRect().height < 43.5).length); ok(!small, tag + ' buttons are big enough to tap', small); await p.keyboard.press('Escape'); ok(await p.evaluate(() => document.getElementById('locker').hidden && !document.getElementById('jobCard').inert && document.activeElement.id === 'lkOpen'), tag + ' Escape shuts it');
    }
    if (lang === 'en') {                                                   // the words on every paper, against the darkest and lightest it gets
      await p.setViewportSize({ width: 1000, height: 800 }); const c = await p.evaluate(() => {
        const L = WP.locker.test, lum = v => { v = v.slice(0, 3).map(x => { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }, rgb = s => s.match(/[\d.]+/g).map(Number), out = {}, card = document.getElementById('jobCard');
        L.ITEMS.filter(i => i.slot === 'card').forEach(it => { L.wear('card', it); const paper = document.querySelector('#jobCard .paper'), bg = getComputedStyle(paper), cols = (bg.backgroundImage.match(/rgb\([^)]*\)/g) || []).concat(/, 0\)$/.test(bg.backgroundColor) ? [] : bg.backgroundColor).map(rgb); let low = 99; ['list thief', 'end thief', 'end bad thief'].forEach(k => { card.className = k; ['#cardT', '#cardS', '#browse', '#cardPics b', '#cardPics span', '.sum dt', '.sum em', '.how b', '.how span', '.rule', '.keys', '#looks'].forEach(q => { const e = card.querySelector(q); if (!e) return; const f = rgb(getComputedStyle(e).color); cols.forEach(b => { const x = lum(f), y = lum(b), r = (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); if (r < low) low = r; }); }); }); document.querySelectorAll('#jobCard .lng-opts button[aria-checked=false]').forEach(e => { const x = lum(rgb(getComputedStyle(e).color)), t = getComputedStyle(e).backgroundColor, y = lum(rgb(/, 0\)$/.test(t) ? getComputedStyle(e.parentNode).backgroundColor : t)); low = Math.min(low, (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)); }); document.querySelectorAll('#sides button').forEach(e => { const on = e.getAttribute('aria-pressed') === 'true', x = lum(rgb(getComputedStyle(e).color)), y = lum(rgb(getComputedStyle(on ? e : e.parentNode).backgroundColor)); low = Math.min(low, (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)); }); out[it.key] = +low.toFixed(1); }); card.className = 'list thief'; L.wear('card', null); return out; });
      console.log('  lowest text contrast on each paper:', JSON.stringify(c)); for (const k in c) ok(c[k] >= 4.5, k + ' is readable', c[k]);
    }
    ok(!p.errors.length, 'no errors', p.errors); await p.done();
  }));
};
(async () => {
  const parts = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(T); for (const k of parts) { const a = n, f = bad, t = Date.now(); console.log(k); try { await T[k](); } catch (e) { bad++; console.log('  FAIL ' + k + ' stopped: ' + (e.stack || e).slice(0, 600)); } console.log('  ' + (n - a - (bad - f)) + ' of ' + (n - a) + ' passed, ' + Math.round((Date.now() - t) / 1000) + ' s'); }
  console.log(bad ? bad + ' FAILED' : 'all ' + n + ' passed'); process.exit(bad ? 1 : 0);
})();
