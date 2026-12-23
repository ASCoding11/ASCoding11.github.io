// WWII: Ironwing's Locker (js/locker.js), in a real browser. It serves the repo itself, so nothing else has to be running:
//   NODE_PATH=/opt/node22/lib/node_modules node e63334287a3deaa3/ironwing/tests/locker.mjs        (SHOTS=<folder> keeps pictures)
// Slow on a machine without a graphics card: allow it ten minutes, or name one part or more and run them side by side:
//   gate, looks, fair, stand-in, save, drops, screens (or one of them: 1366, 390, 844)
import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..'), GAME = '/e63334287a3deaa3/ironwing/', SHOTS = process.env.SHOTS || '';
const read = f => fs.readFileSync(path.join(ROOT, f), 'utf8');
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.jpg': 'image/jpeg', '.png': 'image/png', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.wasm': 'application/wasm' };
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(r); });
await new Promise(r => srv.listen(0, '127.0.0.1', r)); const BASE = 'http://localhost:' + srv.address().port;
const ONLY = process.argv.slice(2), part = k => !ONLY.length || ONLY.includes(String(k));
let n = 0; const ok = (name, c, more) => { assert.ok(c, name + (more === undefined ? '' : ': ' + JSON.stringify(more))); n++; console.log('ok', name); };

// ---- the files agree
const box = { window: {} }; vm.runInNewContext(read('e63334287a3deaa3/shop/catalog/ironwing.js'), box); const cat = box.window.BACKROOM_CATALOG[0];
const slug = s => s.toLowerCase().replace(/['’]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const sold = {}; for (const [slot, , list] of cat.slots) for (const part of list.split('|')) for (const name of part.replace(/^\s*\w:/, '').split(',')) sold['iw-' + slot + '-' + slug(name)] = [slot, name.trim()];
const pub = /const LOCKER_PUBLIC = (true|false);/.exec(read('e63334287a3deaa3/ironwing/js/core.js'));
ok('LOCKER_PUBLIC and the catalogue\'s live agree', pub && (pub[1] === 'true') === (cat.live === true), { public: pub && pub[1], live: cat.live });
ok('every slot has a price row and every price row a slot', Object.keys(cat.prices).sort().join() === cat.slots.map(s => s[0]).sort().join());

const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
async function open(q, o = {}) {
  const c = await browser.newContext({ viewport: { width: o.w || 640, height: o.h || 400 }, hasTouch: !!o.touch, isMobile: !!o.touch, serviceWorkers: 'block' });
  await c.route(u => u.hostname !== 'localhost', r => r.abort());
  await c.route('**/shop/catalog/ironwing.js', r => r.fulfill({ contentType: 'text/javascript', body: read('e63334287a3deaa3/shop/catalog/ironwing.js').replace("game: 'ironwing',", "game: 'ironwing', live: " + !!o.live + ',') }));      // (open for business only in here)
  await c.addInitScript(l => { if (!localStorage.getItem('ironwing:terms')) for (const k in l) localStorage.setItem(k, l[k]); }, Object.assign({ 'ironwing:preview': '1', 'ironwing:terms': '1' }, o.ls));
  if (o.shop) await c.addInitScript(() => { window.__gameshopOpen = true; });      // as if payments were open (../../gameshop.js)
  const p = await c.newPage(), asked = [], errs = []; p.setDefaultTimeout(240000); p.on('request', r => asked.push(r.url())); p.on('pageerror', e => errs.push(String(e)));
  p.on('console', m => { if (/THREE\.|shader|GL_|INVALID/i.test(m.text()) && m.type() !== 'log' && !/GL_CLOSE_PATH_NV/.test(m.text())) errs.push(m.text().slice(0, 600)); });
  await p.goto(BASE + GAME + '?' + q, { waitUntil: 'commit' });
  await p.waitForFunction(() => window.IW && IW.booted && (!IW.lockerOn() || IW.locker)); return { c, p, asked, errs };
}
// the screen drawn once, kept in the page under a name; and how many pixels of two of them differ
const KIT = () => { const K = window.K = { shots: {} }, W = IW.world;
  K.draw = () => { W.frame(0, W.camera.position); W.draw(0); const v = document.getElementById('view'), c = document.createElement('canvas'); c.width = v.width; c.height = v.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(v, 0, 0); return g.getImageData(0, 0, c.width, c.height).data; };
  K.diff = (a, b) => { let k = 0; for (let i = 0; i < a.length; i += 4) if (Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > 24) k++; return k; };
  // the locker's own view of a slot, on one aircraft, wearing one look
  K.view = (id, slot, kind) => { document.querySelector('[data-k=' + kind + ']').classList.contains('sel') || document.querySelector('[data-k=' + kind + ']').click(); if (!document.querySelector('#lkTabs [data-t=' + slot + ']').matches('[aria-selected=true]')) document.querySelector('#lkTabs [data-t=' + slot + ']').click();
    IW.S.motion = true; IW.locker.settle(); IW.locker.tryOn(id, slot); IW.locker.trail.clear(); if (slot === 'smoke') for (let i = 0; i < 40; i++) IW.locker.stage(0.03); IW.locker.stage(0); return K.draw(); }; };
const QT = 'test&q=0&nocine&unlock';

try {
  if (part('gate')) { // ---- nobody but a captain sees a trace of it
    const { c, p, asked, errs } = await open('q=0&nocine', { ls: { 'ironwing:locker': '{"v":1,"wear":{"camo":"kalder-gold"}}' } });
    const r = await p.evaluate(() => ({ on: IW.lockerOn(), locker: !!IW.locker, btn: !!document.getElementById('mLocker'), any: /locker/i.test(document.body.innerText), css: !!document.getElementById('lkCss') }));
    if (pub[1] === 'false') ok('a player who is not a captain sees nothing', !r.on && !r.locker && !r.btn && !r.any && !r.css, r);
    if (pub[1] === 'false') ok('and fetches nothing', !asked.some(u => /js\/locker\.js|cosmetics\.js|wallet\.js|shop\//.test(u)));
    ok('the default aircraft draws with no errors', !errs.length, errs); await c.close();
    const q = await open('q=0&nocine'); ok('and no storage key is made', await q.p.evaluate(() => localStorage.getItem('ironwing:locker')) === null); await q.c.close();
  }
  if (part('looks')) { // ---- every look
    const { c, p, errs } = await open(QT + '&locker=1'); await p.evaluate(() => __IW__.pauseLoop(true)); await p.evaluate(KIT);
    const list = await p.evaluate(() => IW.locker.LOOKS.map(l => ({ id: l.id, slot: l.slot, name: l.name, earn: !!l.earn, how: l.earn && l.earn.how, say: l.say })));
    const S = list.filter(l => !l.earn), E = list.filter(l => l.earn);
    ok('the Locker sells exactly what the catalogue lists', S.map(l => l.id).sort().join() === Object.keys(sold).sort().join() && S.every(l => sold[l.id][0] === l.slot && sold[l.id][1] === l.name));
    ok('ids are unique, and every look says what it is', new Set(list.map(l => l.id)).size === list.length && list.every(l => l.say) && E.every(l => l.how && !/^iw-/.test(l.id)));
    ok('about a quarter are earned (' + E.length + ' of ' + list.length + ')', E.length / list.length >= 0.22 && E.length / list.length <= 0.33);
    await p.click('#mLocker'); await p.evaluate(() => IW.locker.loadShop());
    for (const kind of ['fighter', 'jet']) for (const slot of ['camo', 'decal', 'badge', 'smoke']) {
      const ids = list.filter(l => l.slot === slot).map(l => l.id), min = { camo: 2500, decal: 350, badge: 350, smoke: 200 }[slot];
      const r = await p.evaluate(([ids, slot, kind]) => { const base = K.view('', slot, kind), again = K.view('', slot, kind), o = { still: K.diff(base, again) }; const all = []; for (const id of ids) { const d = K.view(id, slot, kind); o[id] = K.diff(base, d); all.forEach(([i, e]) => { const k = K.diff(d, e); if (!(o.near < k)) { o.near = k; o.pair = i + ' / ' + id; } }); all.push([id, d]); } return o; }, [ids, slot, kind]);
      ok(`${kind}: every ${slot} changes the aircraft (least ${Math.min(...ids.map(i => r[i]))} pixels; the two most alike differ by ${r.near}, ${r.pair})`, r.still < 60 && ids.every(i => r[i] > min) && r.near > min * 0.15, r);
    }
    const mem = await p.evaluate(() => { const i = () => IW.world.renderer.info, round = () => { for (const l of IW.locker.LOOKS) { IW.locker.tryOn(l.id); IW.locker.stage(0); K.draw(); } for (const k of ['jet', 'fighter']) document.querySelector('[data-k=' + k + ']').click(); }; round(); round(); const a = [i().memory.textures, i().memory.geometries, i().programs.length]; round(); round(); round(); return [a, [i().memory.textures, i().memory.geometries, i().programs.length]]; });
    ok('changing looks and aircraft keeps no more on the graphics card', mem[0].join() === mem[1].join(), mem);
    // storage
    const bad = await p.evaluate(() => [null, 5, 'x', [], {}, { v: 2, wear: { camo: 'kalder-gold' } }, { v: 1 }, { v: 1, wear: 'camo' }, { v: 1, wear: { camo: 7, decal: 'nope', badge: '__proto__', smoke: 'kalder-gold', hat: 'kalder-gold' } }].map(o => Object.keys(IW.locker.clean(o)).length));
    ok('unknown and malformed saved looks are ignored', bad.every(k => k === 0), bad);
    ok('a good one is kept', await p.evaluate(() => JSON.stringify(IW.locker.clean({ v: 1, wear: { camo: 'kalder-gold', smoke: 'nope' } })) === '{"camo":"kalder-gold"}'));
    // earning
    const earn = await p.evaluate(() => { const L = IW.missions.list.map(d => d.id), E = l => IW.locker.LOOKS.filter(x => x.earn && IW.locker.earned(x.id)).map(x => x.id).sort().join(), set = m => { IW.save.missions = m; return E(); }, all = (medal, diff) => Object.fromEntries(L.map(i => [i, { done: true, medal, best: 1, diff }])), keep = IW.save.missions, o = {};
      o.none = set({}); o.reef = set({ reefraid: { done: true, medal: 'bronze', diff: 0 } }); o.failed = set({ reefraid: { done: false }, school: { medal: null } }); o.owl = set({ blackwater: { done: true, medal: 'silver', diff: 1 } }); o.owlNo = set({ blackwater: { done: true, medal: 'bronze', diff: 1 } }); o.three = set({ school: { done: true, medal: 'gold', diff: 0 }, atoll: { done: true, medal: 'gold', diff: 0 }, thunderhead: { done: true, medal: 'gold', diff: 0 } });
      const v5 = {}; L.slice(0, 5).forEach(i => { v5[i] = { done: true, medal: 'bronze', diff: 2 }; }); o.v5 = set(v5); o.v4 = set(Object.fromEntries(Object.entries(v5).slice(0, 4))); o.bronze = set(all('bronze', 0)); o.silver = set(all('silver', 1)); o.vet = set(all('bronze', 2)); o.gold = set(all('gold', 2)); o.nine = set((() => { const a = all('gold', 1); a[L[9]].medal = 'silver'; return a; })()); const days = (n, lost) => ({ days: Object.assign(Object.fromEntries(Array.from({ length: n }, (_, i) => ['2026-12-' + (10 + i), { won: 1, score: { 0: 900 } }])), Object.fromEntries(Array.from({ length: lost }, (_, i) => ['2027-01-' + (10 + i), {}]))) }); IW.save.daily = days(10, 0); o.ten = set({}); IW.save.daily = days(9, 6); o.nineDays = set({}); const l = IW.locker.LOOKS.find(l => l.id === 'veterans-patchwork').earn; o.of = l.got() + ' ' + l.n(); delete IW.save.daily; IW.save.missions = keep; return o; });
    const is = (k, s) => ok('earned: ' + k, earn[k] === s.split(' ').filter(Boolean).sort().join(), earn[k]);
    is('none', ''); is('reef', 'reef-dazzle'); is('failed', ''); is('owl', 'night-owl'); is('owlNo', ''); is('three', 'paper-dart triple-gold storm-line'); is('v5', 'veterans-patchwork'); is('v4', ''); is('ten', 'veterans-patchwork'); is('nineDays', ''); ok('ten daily sorties brought home earn the same look, and a day lost does not count', earn.of === '9 10', earn.of); is('bronze', 'kalder-light reef-dazzle'); is('silver', 'kalder-light reef-dazzle night-owl kalder-laurel');
    is('vet', 'kalder-light reef-dazzle veterans-patchwork northern-lights'); is('nine', 'paper-dart triple-gold storm-line kalder-light reef-dazzle night-owl kalder-laurel'); is('gold', E.map(l => l.id).join(' '));
    // shut: a captain wears it free
    const shut = await p.evaluate(() => { document.querySelector('#lkTabs [data-t=camo]').click(); document.querySelector('[data-id=iw-camo-sand-tan]').click(); return document.getElementById('lkAct').innerText; });
    ok('shut: "Not on sale yet", and a captain may wear it', /Not on sale yet/.test(shut) && /WEAR/i.test(shut) && !/buy/i.test(shut), shut);
    await p.click('#lkAct .btn.cta'); ok('it is worn', await p.evaluate(() => IW.locker.on.camo) === 'iw-camo-sand-tan');
    ok('under ?test nothing is written', await p.evaluate(() => localStorage.getItem('ironwing:locker')) === null);
    await p.evaluate(() => { document.querySelector('[data-id=iw-camo-coral-reef]').click(); }); await p.keyboard.press('Escape');
    ok('Escape closes it, and what was only tried on is gone', await p.evaluate(() => IW.menus.cur === 'title' && IW.locker.on.camo === 'iw-camo-sand-tan' && IW.world.camera.fov === IW.TUNING.cam.fov));
    // the line on the results
    const note = await p.evaluate(() => { const o = {}, t = () => { const e = document.getElementById('lkNote'); return e ? e.innerText : null; }, S = IW.save, keep = S.missions; sessionStorage.removeItem('ironwing:lockernote');
      const go = (id, before, after) => { S.missions = before; IW.emit('screen', 'loading'); S.missions = after; IW.mission.def = IW.missions.byId[id]; IW.emit('screen', 'results'); return t(); };
      o.school = go('school', {}, { school: { done: true, medal: 'gold', diff: 0 } }); o.reef = go('reefraid', { school: { done: true } }, { school: { done: true }, reefraid: { done: true, medal: 'bronze', diff: 0 } }); IW.emit('screen', 'campaign'); o.gone = t(); o.twice = go('blackwater', {}, { blackwater: { done: true, medal: 'gold', diff: 0 } }); IW.emit('screen', 'failed'); o.failed = t(); IW.mission.def = null; S.missions = keep; return o; });
    ok('the results line: not after a first Flight School, once a session, names what was earned', note.school === null && /Reef Dazzle/.test(note.reef) && note.gone === null && note.twice === null && note.failed === null, note);

    // ---- in the air, from the chase camera: paint, badges and trails all show; damage puts the trails out; a lost wing keeps its paint
    const air = await p.evaluate(async () => { await __IW__.start('dawnstrike'); __IW__.pauseLoop(true); __IW__.god(true); __IW__.teleport(0, 800, 0, 0, 0, 1, 130); for (let i = 0; i < 40; i++) { __IW__.step(2); IW.player.frame(1, 1 / 30); IW.camera.frame(1 / 30); }
      const o = {}, look = id => { IW.locker.tryOn(id || '', 'camo'); if (id && IW.locker.LOOKS.find(l => l.id === id).slot === 'smoke') { IW.locker.trail.clear(); const P = IW.player, keep = P.render.clone(), v = P.vel.clone(); for (let i = 40; i >= 0; i--) { P.render.copy(keep).addScaledVector(v, -i / 40); IW.locker.frame(1 / 40); } P.render.copy(keep); } else IW.locker.frame(0); return K.draw(); };
      const base = look(); for (const l of IW.locker.LOOKS) if (l.slot !== 'decal') o[l.id] = K.diff(base, look(l.id)); o.none = K.diff(base, look());
      IW.locker.tryOn('iw-smoke-sky-blue'); IW.player.hp = 50; IW.locker.trail.clear(); for (let i = 0; i < 20; i++) IW.locker.frame(1 / 30); o.hurt = Array.from(IW.locker.trail.mesh.geometry.attributes.aDat.array).filter((v, i) => i % 4 === 3 && v > 0).length; IW.player.hp = 100;
      IW.locker.tryOn('iw-camo-coral-reef'); IW.art.breakup(IW.player.model, 1); IW.locker.apply(); let hooked = 0, plain = 0; const see = m => { if (!m.isMesh || !m.material) return; if (m.userData.iwPlain) hooked++; else if (/^tex_fighter/.test(m.material.name || '')) plain++; }; IW.world.scene.traverse(m => { let q = m, mine = false; while (q) { if (q === IW.player.model.root) mine = true; q = q.parent; } if (mine) see(m); }); K.draw(); o.wreck = [hooked, plain]; IW.app.toMenu(); return o; });
    const low = Object.entries(air).filter(([k, v]) => !['none', 'hurt', 'wreck'].includes(k) && v < (/smoke|line|lights/.test(k) ? 120 : 60));
    ok('in flight every camouflage, badge and trail shows from the chase camera', !low.length && air.none < 40, air); ok('no trail once the aircraft is damaged', air.hurt === 0, air.hurt); ok('a broken wing keeps its paint', air.wreck[0] > 0 && air.wreck[1] === 0, air.wreck);
    ok('no page or shader errors', !errs.length, errs); await c.close();
  }
  if (part('fair')) { // ---- the same flight with and without, each in a fresh page: nothing but looks
    const go = async w => { const { c, p } = await open(QT + '&locker=1'); await p.evaluate(() => { __IW__.pauseLoop(true); return IW.locker.loadShop(); });
      const r = await p.evaluate(async w => { const P = IW.player; let k = 7; Math.random = () => { k = (k * 16807) % 2147483647; return k / 2147483647; }; await __IW__.start('dawnstrike'); IW.time = 0; for (const i of w) IW.locker.wearNow(i);
        k = 7; __IW__.teleport(0, 800, 0, 0, 0, 1, 130); __IW__.aim(0.3, 0.1, 1); __IW__.press('fire', true); const o = [];
        for (let i = 0; i < 16; i++) { __IW__.step(30); IW.locker.frame(0.25); o.push([__IW__.snapshot(), P.pos.toArray(), P.vel.toArray(), IW.units.planes.map(e => [e.pos.toArray(), e.hp, e.radius])]); } o.push([P.radius, P.hp, P.maxHp, P.model.root.scale.x, P.model.tipX]);
        return [JSON.stringify(o), JSON.stringify(IW.locker.on), k]; }, w); await c.close(); return r; };
    const a = await go([]), b = await go([]), d = await go(['iw-camo-midnight-silver', 'iw-decal-shark-grin', 'iw-badge-sea-serpent', 'iw-smoke-golden-streamer']);
    ok('the plain flight repeats exactly', a[0] === b[0] && a[1] === '{}'); ok('and is the same number for number with everything on', a[0] === d[0] && a[2] === d[2] && /shark/.test(d[1]), d[1]);
  }
  if (part('stand-in')) { // ---- the code-built stand-in wears them too
    const { c, p, errs } = await open(QT + '&locker=1&standin'); await p.evaluate(() => __IW__.pauseLoop(true)); await p.evaluate(KIT); await p.click('#mLocker');
    const r = await p.evaluate(() => { const o = {}; for (const [id, s] of [['iw-camo-coral-reef', 'camo'], ['iw-decal-cartoon-fox', 'decal'], ['iw-badge-anchor-crest', 'badge']]) o[s] = K.diff(K.view('', s, 'fighter'), K.view(id, s, 'fighter')); return o; });
    ok('the stand-in aircraft wears paint, nose art and badge', Object.values(r).every(v => v > 700) && !errs.length, [r, errs]); await c.close();
  }
  if (part('save')) { // ---- a broken key at start-up; and one that is worn comes back
    const a = await open('q=0&nocine&locker=1', { ls: { 'ironwing:locker': '{"v":1,"wear":{"camo":' } }); ok('a broken saved look starts as the plain aircraft', await a.p.evaluate(() => JSON.stringify(IW.locker.on)) === '{}' && !a.errs.length); await a.c.close();
    const b = await open('q=0&nocine&locker=1', { ls: { 'ironwing:locker': '{"v":1,"wear":{"camo":"iw-camo-sand-tan","badge":"triple-gold"}}' } }); await b.p.waitForFunction(() => IW.locker.on.camo);
    ok('worn looks come back', await b.p.evaluate(() => JSON.stringify(IW.locker.on)) === '{"camo":"iw-camo-sand-tan","badge":"triple-gold"}');
    const kept = await b.p.evaluate(() => { IW.locker.wearNow('night-owl'); return [localStorage.getItem('ironwing:locker'), localStorage.getItem('ironwing:save')]; }); ok('and are kept as { v: 1, wear }', kept[0] === '{"v":1,"wear":{"camo":"iw-camo-sand-tan","badge":"triple-gold","decal":"night-owl"}}', kept); await b.c.close();
  }
  if (part('drops')) { // ---- drops (the catalogue is live only in this browser, with the browser-only test wallet)
    const { c, p, errs } = await open(QT + '&locker=1&cosmetics=1', { live: true, shop: true, w: 1000, h: 600 }); await p.evaluate(() => __IW__.pauseLoop(true)); await p.click('#mLocker'); await p.evaluate(() => IW.locker.loadShop());
    ok('the shop is open here', await p.evaluate(() => IW.locker.shopOpen && !BackRoomWallet.unlimited()));
    const act = () => p.evaluate(() => document.getElementById('lkAct').innerText.replace(/\s+/g, ' ')), id = 'iw-camo-sand-tan'; await p.click(`[data-id=${id}]`); let t = await act();
    ok('a look not won says its chance, its drop and what a drop costs', /\d% chance in .+ emeralds? .*to open/i.test(t) && !/\bbuy\b/i.test(t), t); ok('trying it on shows it but does not keep it', await p.evaluate(i => IW.locker.on.camo === i && !IW.locker.wear.camo && !IW.locker.may(i) && IW.locker.wearNow(i) === false, id));
    if (SHOTS) await p.screenshot({ path: SHOTS + '/drop.png' });
    await p.click('#lkShop'); await p.waitForSelector('#gameShop iframe'); ok('its button opens this game’s shop, and nothing is sold here', await p.evaluate(() => { const f = document.querySelector('#gameShop iframe').src; GameShop.close(); return /shop\/\?in=ironwing/.test(f) && !IW.locker.wear.camo; }));
    await p.route('https://ascoding11.com/api/owned*', r => r.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ players: { winner1: [id] } }) }));
    await p.evaluate(() => window.__captains.as('winner1')); await p.waitForFunction(i => GameShop.can(i), id, { timeout: 10000 });
    await p.evaluate(i => document.dispatchEvent(new CustomEvent('gameshop:wear', { detail: { id: i }, cancelable: true })), id); ok('a look just won is put on from the shop', await p.evaluate(i => IW.locker.wear.camo === i, id)); t = await act(); ok('it can be taken off', /take off/i.test(t), t);
    ok('no errors in the shop part', !errs.length, errs); await c.close();
  }
  for (const [w, h, touch] of [[1366, 768, 0], [390, 844, 1], [844, 390, 1]]) if (part('screens') || part(w)) { // ---- three screens
    const { c, p, errs } = await open(QT + '&locker=1', { w, h, touch }); await p.evaluate(() => { __IW__.pauseLoop(true); IW.S.motion = true; }); if (SHOTS) await p.screenshot({ path: `${SHOTS}/title-${w}.png` });
    const m = await p.evaluate(() => { const b = document.getElementById('mLocker'); b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return [r.top >= 0 && r.bottom <= innerHeight + 1 && r.right <= innerWidth, document.documentElement.scrollWidth <= innerWidth]; }); ok(`${w}x${h}: the title has the button in reach`, m.every(Boolean), m);
    ok(`${w}x${h}: and still shows its whole menu`, await p.evaluate(() => { document.getElementById('title').scrollTop = 0; return [...document.querySelectorAll('#title .mi')].every(e => { const r = e.getBoundingClientRect(); return !r.height || r.top >= 0 && r.bottom <= innerHeight; }); }));
    await p.click('#mLocker'); await p.evaluate(() => IW.locker.loadShop());
    for (const slot of ['camo', 'decal', 'badge', 'smoke']) {
      const bad = await p.evaluate(slot => { document.querySelector('#lkTabs [data-t=' + slot + ']').click(); const L = [...document.querySelectorAll('#lkList .lk')], out = [];
        const R = e => e.getBoundingClientRect(), pan = R(document.getElementById('lkPanel')), say = (e, w) => out.push(w + ' ' + (e.id || e.innerText || e.className));
        for (const t of [L[1], L[L.length - 1]]) { t.click(); const lst = document.getElementById('lkList');
          for (const e of document.querySelectorAll('#lkPanel button:not(.lk), #lkAct p, #lkAct h3, #lkKind button, #lkHint')) { const r = R(e); if (r.left < 0 || r.top < 0 || r.right > innerWidth + 0.5 || r.bottom > innerHeight + 0.5) say(e, 'off the screen'); if (e.closest('#lkPanel') && (r.bottom > pan.bottom || r.right > pan.right)) say(e, 'out of the panel'); if (e.scrollWidth > e.clientWidth + 1 && e.clientWidth) say(e, 'cut off'); if (!e.closest('#lkPanel') && !(r.right <= pan.left || r.left >= pan.right || r.bottom <= pan.top || r.top >= pan.bottom)) say(e, 'under the panel'); }
          if (R(lst).height < 120) out.push('list too short ' + R(lst).height); if (R(lst).bottom > R(document.getElementById('lkAct')).top + 1) out.push('list over the text'); }
        for (const t of L) for (const e of t.querySelectorAll('b,small')) if (e.scrollWidth > e.clientWidth + 1) say(e, 'cut off'); return out; }, slot);
      ok(`${w}x${h}: ${slot} fits`, !bad.length, bad);
      if (SHOTS) { await p.evaluate(() => { IW.locker.settle(); IW.locker.trail.clear(); for (let i = 0; i < 40; i++) IW.locker.stage(0.03); }); await p.evaluate(() => { __IW__.pauseLoop(false); }); await p.waitForTimeout(1500); await p.screenshot({ path: `${SHOTS}/locker-${w}-${slot}.png` }); await p.evaluate(() => { __IW__.pauseLoop(true); }); }
    }
    if (touch) { await p.tap('#lkBack'); ok(`${w}x${h}: Back by touch`, await p.evaluate(() => IW.menus.cur === 'title')); } else { await p.focus('#lkStage'); await p.keyboard.press('ArrowRight'); await p.keyboard.press('Tab'); ok('the keyboard reaches the buttons and shows where it is', await p.evaluate(() => document.activeElement.matches('button') && getComputedStyle(document.activeElement).outlineStyle !== 'none')); }
    ok(`${w}x${h}: no errors`, !errs.length, errs); await c.close();
  }
  console.log(n + ' checks passed');
} finally { await browser.close(); srv.close(); }
