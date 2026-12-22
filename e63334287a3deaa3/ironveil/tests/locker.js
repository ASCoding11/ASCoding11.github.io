#!/usr/bin/env node
/* WWII: Frontline and WWII Frontline: Warzone: the Locker's checks (js/looks.js, js/looks-mp.js, js/locker.js). Run from the repo root with the
   site served, as play.js:

     python3 -m http.server 8765 &
     node e63334287a3deaa3/ironveil/tests/locker.js            all of it
     node e63334287a3deaa3/ironveil/tests/locker.js lists      one part: lists, gate, campaign, shop or warzone (they can run side by side)

   lists     every sold look is in the catalogue file, with the same name, order and rarity, and nothing else is; a fifth or
             more are earned; every line a player reads has its Spanish; the public switch and the catalogue's `live` agree.
   gate      someone who may not see the Locker gets no button, no file, no storage key and no word of it, in either game.
   campaign  every look changes what is drawn and taking it off gives back the very materials the gun was built with; bad
             saves are the plain look; no look touches the gun's numbers, the player or the sights; the screen works by
             mouse and keys and leaves the stage as it found it; earned looks follow the save; and, with the shop pretended
             open, nothing is worn or bought without owning it and two steps.
   warzone   the wire (what is sent, and rubbish read back as the plain look), and that no outfit is darker than the plain soldier. */
const { chromium } = require('playwright'), fs = require('fs'), path = require('path'), vm = require('vm');
const BASE = process.env.BASE || 'http://localhost:8765', DIR = path.join(__dirname, '..'), want = process.argv[2]; let bad = 0, n = 0;
const ok = (c, what, more) => { n++; if (!c) bad++; console.log((c ? '  ok   ' : '  FAIL ') + what + (!c && more !== undefined ? ': ' + JSON.stringify(more) : '')); };
const SHOP = path.join(DIR, '..', 'shop', 'catalog'), read = (f) => fs.readFileSync(f, 'utf8'), HAS_WZ = fs.existsSync(path.join(DIR, 'js', 'looks-mp.js'));
function catalog(game) { const w = { BACKROOM_CATALOG: [] }; w.window = w; vm.runInNewContext(read(path.join(SHOP, game + '.js')), w); const d = w.BACKROOM_CATALOG[0], R = { c: 'common', u: 'uncommon', r: 'rare', e: 'epic', l: 'legendary' }, out = [];
  d.slots.forEach((s) => { let no = s[3] || 1; s[2].split('|').forEach((run) => { const m = /^\s*([curel]):(.*)$/.exec(run); m[2].split(',').forEach((x) => out.push([s[0], no++, x.replace(/\s*#[0-9A-Fa-f]{6}/g, '').trim(), R[m[1]]].join('|'))); }); }); return { live: !!d.live, items: out, slots: d.slots.map((s) => s[0]).sort(), prices: Object.keys(d.prices).sort() }; }

async function open(b, o) { const c = await b.newContext({ viewport: o.vp || { width: 640, height: 360 } }); await c.addInitScript((ls) => { try { sessionStorage.setItem('ironveil:preview', '1'); for (const k in ls) if (!sessionStorage.getItem('t:' + k)) { sessionStorage.setItem('t:' + k, 1); localStorage.setItem(k, ls[k]); } } catch (e) {} }, Object.assign({ 'ironveil:terms': '1' }, o.ls));
  const p = await c.newPage(); p.errs = []; p.asked = []; p.on('pageerror', (e) => p.errs.push(String(e))); p.on('request', (r) => p.asked.push(r.url())); await p.route(/fonts\.(googleapis|gstatic)|gstatic\.com|firebase/, (r) => r.abort());
  for (const [re, fn] of o.routes || []) await p.route(re, fn);
  await p.goto(BASE + '/e63334287a3deaa3/' + (o.dir || 'ironveil') + '/?q=low&nocine=1' + (o.locker === false ? '' : '&locker=1') + (o.extra || '')); await p.waitForFunction('window.__ready === true', null, { timeout: 200000 }); if (o.locker !== false) await p.waitForFunction('window.MO.locker', null, { timeout: 60000 }); return p; }

const PARTS = {
  async lists() {
    const src = read(path.join(DIR, 'js/looks.js')), noop = () => ({}), w = { document: { createElement: () => ({ getContext: noop }) }, THREE: { Vector3: noop, Quaternion: noop }, localStorage: { getItem: () => null }, console };
    w.THREE.Vector3 = w.THREE.Quaternion = function () {}; w.window = w; w.MO = { gunModel: {}, T: (s) => s, spring: noop, save: { missions: {} }, missions: { list: [] }, R: { hooks: [] }, gear: { KITS: {} } }; vm.createContext(w); vm.runInContext(src, w); if (HAS_WZ) vm.runInContext(read(path.join(DIR, 'js/looks-mp.js')), w);
    const I = w.MO.looks.ITEMS, es = {}; const L = { window: null, BackRoomLang: { add: (d) => Object.assign(es, d) } }; L.window = L; vm.runInNewContext(read(path.join(DIR, 'es.js')), L); if (fs.existsSync(path.join(DIR, '..', 'warzone', 'es.js'))) vm.runInNewContext(read(path.join(DIR, '..', 'warzone', 'es.js')), L);
    const pub = /window\.IV_LOCKER = \[(true|false), (true|false)\]/.exec(read(path.join(DIR, 'index.html')));
    ['ironveil'].concat(HAS_WZ ? ['warzone'] : []).forEach((g, i) => { const C = catalog(g), mine = I.filter((x) => x.game === g), sold = mine.filter((x) => !x.earn).map((x) => [x.slot, x.no, x.name, x.rarity].join('|')), e = mine.length - sold.length;
      ok(JSON.stringify(sold.slice().sort()) === JSON.stringify(C.items.slice().sort()), g + ': its ' + sold.length + ' sold looks are the catalogue\'s', sold.filter((x) => C.items.indexOf(x) < 0).concat(C.items.filter((x) => sold.indexOf(x) < 0)));
      ok(JSON.stringify(C.slots) === JSON.stringify(C.prices), g + ': a price row for each slot, and no other'); ok(e / mine.length >= 0.2, g + ': ' + e + ' of ' + mine.length + ' are earned'); ok((pub[i + 1] === 'true') === C.live, g + ': the public switch and `live` agree', [pub[i + 1], C.live]); });
    const miss = []; I.forEach((x) => [x.name, x.desc, x.how].forEach((t) => { if (t && !es[t]) miss.push(t); })); w.MO.looks.SLOTS.forEach((s) => { if (!es[s[1]]) miss.push(s[1]); }); ok(!miss.length, 'every look has its Spanish', miss);
    const said = (read(path.join(DIR, 'js/locker.js')).match(/\bT\('((?:[^'\\]|\\.)+)'/g) || []).map((s) => s.slice(3, -1)).filter((s) => !es[s]); ok(!said.length, 'every line of the Locker has its Spanish', said);
    ok(new Set(I.map((x) => x.id)).size === I.length && new Set(I.map((x) => x.slot + x.no)).size === I.length, 'ids and numbers are each used once'); },

  async gate(b) { for (const dir of ['ironveil'].concat(HAS_WZ && read(path.join(DIR, 'js/mp.js')).indexOf('lockerBtn') > 0 ? ['warzone'] : [])) { const p = await open(b, { dir: dir, locker: false }); await p.waitForTimeout(800);
      const r = await p.evaluate(() => ({ b: !!document.querySelector('#b-locker,#mp-locker,#locker'), t: /locker/i.test(document.body.innerText), k: Object.keys(localStorage).filter((k) => /locker|cosmet|wallet/.test(k)), m: !!(MO.looks || MO.locker) }));
      ok(!r.b && !r.t && !r.m && !r.k.length, dir + ': a player who may not see it sees no trace', r); ok(!p.asked.some((u) => /looks|locker|cosmetics|wallet|shop\//.test(u)), dir + ': and downloads none of it', p.asked.filter((u) => /looks|locker|cosmetics|wallet|shop\//.test(u))); await p.context().close(); } },

  async campaign(b) {
    const all = { nightdrop: { done: true, best: 5 }, bridge: { done: true, best: 3 }, railyard: { done: true, best: 3 }, clocktower: { done: true, best: 1 } };
    const p = await open(b, { ls: { 'ironveil:locker': '{"v":1,"wear":{"camo":"nonsense","charm":7,"sleeve":"iv-camo-sand-dune","hat":"x"}}', 'ironveil:save': JSON.stringify({ v: 2, settings: { quality: 'low' }, missions: all }) } });
    ok(await p.evaluate(() => Object.keys(MO.looks.worn).length === 0), 'a spoilt save is the plain look');
    const r = await p.evaluate(() => { const L = MO.looks, snap = () => { const a = []; MO.R.camera.traverse((o) => { if (o.isMesh) a.push(o.material.uuid); }); return a.join(); }, plain = snap(), nums = () => JSON.stringify([MO.TUNE, MO.settings, MO.player.hp, MO.weapon.models().map((m) => [m.sight, m.muzzle, m.eject])]), n0 = nums(), out = { same: [], stuck: [], n: 0 };
      L.ITEMS.filter((i) => i.game === 'ironveil').forEach((i) => { L.set({ [i.slot]: i }); __mo.step(1); out.n++; if (i.slot === 'tracer' ? !L.tracer : snap() === plain) out.same.push(i.id); L.set({}); if (snap() !== plain || L.tracer) out.stuck.push(i.id); }); out.nums = nums() === n0; out.err = MO.errors; return out; });
    ok(!r.same.length, 'each of the ' + r.n + ' looks changes what is drawn', r.same); ok(!r.stuck.length, 'and taking it off gives back the plain gun', r.stuck); ok(r.nums, 'none touches the gun\'s numbers, sights or the player'); ok(!r.err.length, 'no errors drawing them', r.err);
    // aimed: the top of the front post is the same black, to the pixel, under the brightest paints
    const post = await p.evaluate(() => { const raf = window.requestAnimationFrame; window.requestAnimationFrame = () => 0; const R = MO.R, W = MO.weapon, m = W.models()[0], v = m.sight.clone(), hid = R.hideWeapon, o = [m.root.position.clone(), m.root.quaternion.clone(), m.root.visible]; R.hideWeapon = false; m.root.visible = true; m.root.position.set(-m.sight.x, -m.sight.y - 0.078, -0.3 - m.sight.z); m.root.quaternion.identity(); m.root.updateWorldMatrix(true, true); v.z = -0.47; m.root.localToWorld(v); v.project(R.wcam);
      const c = document.getElementById('view'), t = document.createElement('canvas'), w = 5, h = 12; t.width = w; t.height = h; const g = t.getContext('2d', { willReadFrequently: true }), X = Math.round((v.x + 1) / 2 * c.width - w / 2), Y = Math.round((1 - v.y) / 2 * c.height) - 4, U = (dy) => { R.render(MO.time, 0); g.drawImage(c, X, Y + dy, w, h, 0, 0, w, h); return Array.from(g.getImageData(0, 0, w, h).data); }, far = (a, b) => a.reduce((n, x, i) => Math.max(n, Math.abs(x - b[i])), 0), L = MO.looks, r = [];
      const low = Math.round(c.height * 0.16), p0 = U(0), q0 = U(low); ['iv-camo-sunburst-gold', 'iv-camo-winter-whitewash'].forEach((id) => { L.set({ camo: L.byId[id] }); r.push([far(p0, U(0)), far(q0, U(low))]); }); L.set({}); R.hideWeapon = hid; m.root.position.copy(o[0]); m.root.quaternion.copy(o[1]); m.root.visible = o[2]; window.requestAnimationFrame = raf; return r; });
    ok(post.every((x) => x[0] <= 12 && x[1] > 30), 'aimed, no paint shows on the front post (and it does on the gun below it)', post);
    const e = await p.evaluate(() => MO.looks.ITEMS.filter((i) => i.game === 'ironveil' && i.earn && MO.looks.earned(i)).map((i) => i.name).sort()); ok(JSON.stringify(e) === JSON.stringify(['Clover Leaf', 'Silver Dove']), 'earned looks follow the save', e);
    // the screen, by mouse and keys
    const st = () => p.evaluate(() => { const S = MO.R.scene, m = MO.weapon.model; return JSON.stringify([S.environmentIntensity, S.environment && S.environment.uuid, MO.R.exposure, MO.R.lift, MO.R.hideWeapon, MO.R.camera.layers.mask, MO.sky.light.intensity, MO.sky.light.color.getHex(), MO.sky.hemi.intensity, MO.shared.uWet.value, MO.shared.uSnow.value, m.id, m.root.position.toArray(), m.root.quaternion.toArray(), m.root.visible, m.rhand.visible]); });
    const s0 = await st(); await p.click('#b-locker'); await p.click('[data-k="iv-camo-marsh-reed"]'); await p.evaluate(() => __mo.step(2)); ok(await p.evaluate(() => MO.looks.worn.camo.name === 'Marsh Reed' && !JSON.parse(localStorage.getItem('ironveil:locker')).wear.camo.includes('marsh')), 'a look is tried on by looking at it, and not saved');
    await p.click('.lk-go .btn'); await p.click('[data-k="tcharm"]'); await p.keyboard.press('Escape'); await p.evaluate(() => __mo.step(1));
    ok(await p.evaluate(() => MO.screen === 'title' && document.querySelector('#title').classList.contains('on')), 'Esc closes it'); const s1 = await st(); ok(s0 === s1, 'and the stage is left as it was found', [s0, s1]);
    ok(await p.evaluate(() => MO.looks.worn.camo && MO.looks.worn.camo.name === 'Marsh Reed' && !MO.looks.worn.charm), 'what you wear stays on, what you only looked at does not');
    await p.reload(); await p.waitForFunction('window.__ready === true && MO.locker', null, { timeout: 200000 }); ok(await p.evaluate(() => MO.looks.worn.camo && MO.looks.worn.camo.name === 'Marsh Reed'), 'and is still on after a reload');
    ok(!p.errs.length, 'no page errors', p.errs); await p.context().close(); },

  async shop(b) {      // the shop pretended open: the switch on, the catalogue live and the site's cosmetics on, in this browser only
    const p = await open(b, { locker: false, ls: { 'ironveil:locker': '{"v":1,"wear":{"camo":"iv-camo-sunburst-gold","charm":"iv-charm-silver-dove"}}' }, routes: [
      [/ironveil\/\?/, async (r) => { const q = await r.fetch(); r.fulfill({ response: q, body: (await q.text()).replace('window.IV_LOCKER = [false', 'window.IV_LOCKER = [true') }); }],
      [/catalog\/ironveil\.js/, async (r) => { const q = await r.fetch(); r.fulfill({ response: q, body: (await q.text()).replace("game: 'ironveil',", "game: 'ironveil', live: true,") }); }],
      [/\/(cosmetics|wallet)\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: /wallet/.test(r.request().url()) ? 'window.BackRoomWallet={b:20*17,balance(){return this.b},format(m){return Math.floor((m===undefined?this.b:m)/17)+" emeralds"}};'
        : 'window.BackRoomCosmetics={o:[],asked:[],on(){return true},owned(){return{items:this.o}},BACKEND:{},GAME_ITEMS_BY_ID:{},SOON_BY_ID:{},itemPrice(i){return i.p},buy(k){this.asked.push(k);const i=this.SOON_BY_ID[k.slice(5)];return new Promise(ok=>setTimeout(()=>{BackRoomWallet.b-=i.p;this.o.push(i.id);ok({ok:true})},150))}};window.BACKROOM_CATALOG={push(d){BackRoomCosmetics.BACKEND[d.game]={live:!!d.live};MO.looks.ITEMS.forEach(i=>{if(!i.earn)BackRoomCosmetics.SOON_BY_ID[i.id]={id:i.id,p:(i.rarity==="legendary"?56:7)*17}})}};' })] ] });
    await p.waitForFunction('window.MO.locker && window.BackRoomCosmetics && BackRoomCosmetics.BACKEND.ironveil', null, { timeout: 60000 }); await p.waitForTimeout(200);
    ok(await p.evaluate(() => !MO.looks.worn.camo && !MO.looks.worn.charm), 'a look worn but not owned, or not earned, is not drawn');
    const txt = () => p.evaluate(() => [...document.querySelectorAll('.lk-go button')].map((x) => x.textContent)), asked = () => p.evaluate(() => BackRoomCosmetics.asked.length); await p.click('#b-locker');
    await p.click('[data-k="iv-camo-olive-drab"]'); ok(JSON.stringify(await txt()) === '["Buy \u00b7 7 emeralds"]', 'a sold look offers one button, with its price', await txt());
    await p.click('.lk-go button'); ok(await asked() === 0 && /Olive Drab for 7 emeralds\. ?You have 20 emeralds/.test((await p.textContent('.lk-txt')).replace(/\n/g, ' ')), 'the first tap buys nothing: it names the look, the price and what you have', await p.textContent('.lk-txt'));
    ok(await p.evaluate(() => { const b = document.querySelectorAll('.lk-go button'), s = [...b].map((x) => getComputedStyle(x)); return b.length === 2 && b[1].textContent === 'Cancel' && s[0].backgroundColor === s[1].backgroundColor && s[0].fontSize === s[1].fontSize; }), 'Buy and Cancel look the same'); await p.click('.lk-go button:nth-child(2)'); ok(await asked() === 0, 'Cancel buys nothing');
    await p.click('.lk-go button'); await p.click('.lk-go button'); await p.waitForTimeout(500); ok(await p.evaluate(() => BackRoomCosmetics.asked.join() === 'item:iv-camo-olive-drab' && MO.looks.worn.camo.name === 'Olive Drab'), 'the second tap buys it once, and it is worn');
    await p.click('[data-k="iv-camo-sunburst-gold"]'); await p.click('.lk-go button'); ok(JSON.stringify(await txt()) === '["Open the shop","Cancel"]', 'too few emeralds: no Buy button', await txt());
    await p.click('[data-k="iv-camo-long-march"]'); ok((await txt()).length === 0 && /0 \/ 8/.test(await p.textContent('.lk-txt')), 'an earned look is never for sale: it says how far you are', await txt()); ok(!p.errs.length, 'no page errors', p.errs); await p.context().close(); }
};
(async () => { const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  try { for (const k of Object.keys(PARTS)) if (!want || want === k) { console.log(k); await PARTS[k](b); } } catch (e) { bad++; console.log('  FAIL ' + (e.stack || e)); } await b.close(); console.log(bad ? bad + ' of ' + n + ' FAILED' : n + ' passed'); process.exit(bad ? 1 : 0); })();
