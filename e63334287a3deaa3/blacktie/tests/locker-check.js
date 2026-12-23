/*
 * Agent 00X's Locker, checked in a real browser: `node e63334287a3deaa3/blacktie/tests/locker-check.js` from the repo
 * root (it serves the folder itself; needs Playwright). Three parts run at the same time; name one to run it alone:
 *   gate   a visitor sees no trace of the Locker and wears nothing; saved strings that are wrong or unknown are plain;
 *          the earned looks are earned by exactly what they say; looks change no number the game plays by
 *   looks  every look draws something of its own, in the preview; nothing overflows on a computer or a phone
 *   shop   what a player would get if the shop were open (the catalogue answered with live: true, the test wallet)
 * SHOTS=<folder> keeps pictures of the screen.
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), G = '/e63334287a3deaa3/blacktie/', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.wasm': 'application/wasm' };
let bad = 0, good = 0, base = '';
const ok = (c, what, extra) => { if (c) good++; else { bad++; console.log('FAIL', what, extra === undefined ? '' : JSON.stringify(extra)); } };
const server = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); } if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
async function page(b, query, o = {}) {
  const c = await b.newContext({ viewport: { width: o.w || 640, height: o.h || 400 }, hasTouch: !!o.touch }), p = await c.newPage(); p.asked = [];
  p.on('pageerror', e => ok(false, 'page error', e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) ok(false, 'console error', m.text().slice(0, 400)); }); p.on('request', q => p.asked.push(q.url()));
  await p.route(u => !u.href.startsWith(base), r => r.abort());
  if (o.save) await c.addInitScript(s => { if (!localStorage.getItem('blacktie:locker')) localStorage.setItem('blacktie:locker', s); }, o.save);
  if (o.open) await c.addInitScript(() => { window.__gameshopOpen = true; });
  if (o.live) await p.route('**/shop/catalog/blacktie.js', async r => { const a = await r.fetch(), t = await a.text(); r.fulfill({ response: a, body: t.replace("bench: 'usd',", "bench: 'usd', live: true,") }); });
  await p.goto(base + G + '?test' + query); await p.waitForFunction('window.__ready', null, { timeout: 90000 }); await p.waitForTimeout(500); return p;
}
const PARTS = {
  async gate(b) {
    let p = await page(b, '', { save: JSON.stringify({ v: 1, w: 's10f7g7c6', e: ['s61'], c: {}, n: [], q: 0 }) });
    ok(await p.evaluate(() => !document.getElementById('btnLocker') && !document.querySelector('.lk') && !/locker/i.test(document.body.innerText)), 'a visitor sees no Locker');
    ok(await p.evaluate(() => RP.Locker.kit.wire()) === '', 'a visitor wears nothing, even with looks saved');
    ok(!p.asked.some(u => /cosmetics\.js|wallet\.js/.test(u)), 'a visitor fetches no shop code');
    ok(await p.evaluate(() => { RP.Locker.kit.won(document.querySelector('#results .card')); RP.Locker.kit.won(document.querySelector('#results .card')); RP.Locker.kit.won(document.querySelector('#results .card')); return !document.querySelector('.lk-note'); }), 'a visitor gets no note on the results screen');
    ok(await p.evaluate(() => { const a = RP.Chars.spawn('agent'), n = a.meshes.length; RP.Locker.person(a); return a.meshes.length === n && !a.meshes.some(m => m.userData.own); }), 'a visitor’s agent is untouched');
    await p.context().close();
    p = await page(b, '&locker=1');
    const w = await p.evaluate(() => { const K = RP.Locker.kit, f = s => K.wireOf(K.parse(s)); return [f('s3f2g1c4'), f('s99f2'), f('zz'), f('<b>'), f('s3'.repeat(40)), f(null), f({}), f('c61')]; });
    ok(JSON.stringify(w) === JSON.stringify(['s3f2g1c4', 'f2', '', '', '', '', '', 'c61']), 'unknown looks are plain', w);
    // numbers the game plays by
    const n = await p.evaluate(() => {
      const num = () => { const D = {}; for (const k in RP.Weapons.DEFS) D[k] = JSON.stringify(RP.Weapons.DEFS[k]); return JSON.stringify([D, Object.keys(RP.Vehicles.TYPES).map(k => JSON.stringify(RP.Vehicles.TYPES[k])), RP.Player.TUNE || 0]); };
      const run = () /* (bobT is a random phase) */ => { RP.Run.start('chase'); const P = RP.G.player, v = RP.Vehicles.list.filter(v => v.type === 'spider')[0]; return JSON.stringify([P.radius, P.height, P.health, P.hp, P.armour, P.pos.toArray(), v.hp, Object.keys(v).filter(k => typeof v[k] === 'number' && k !== 'bobT').map(k => [k, v[k]])]); };
      const K = RP.Locker.kit, a = [num(), run()]; K.wear('suit', 9); K.wear('finish', 7); K.wear('shades', 7); K.wear('car', 6); const b = [num(), run()]; return { same: a[0] === b[0] && a[1] === b[1], a: a[1], b: b[1], bow: !!RP.G.player.actor._ljBow, gl: !!RP.G.player.actor._ljGl, gun: RP.G.player.model && (() => { let y = false; RP.G.player.model.traverse(o => { if (o.material && o.material.name === 'finish') y = true; }); return y; })(), cars: RP.Vehicles.list.filter(v => v.type === 'spider').map(v => [!!v.traffic, v.g.children.some(o => o.material && o.material.name === 'spider-paint')]) };
    });
    ok(n.same, 'looks change no number', [n.a, n.b]); ok(n.bow && n.gl && n.gun, 'the agent in a mission wears the suit, sunglasses and finish', n);
    ok(n.cars.length && n.cars.every(c => c[0] !== c[1]), 'the waiting Spiders are painted, the traffic’s are not', n.cars);
    // earning, through the game's own finish line
    const e = await p.evaluate(() => {
      const K = RP.Locker.kit, L = RP.missions.list, has = t => K.state().e.indexOf(t) >= 0, host = document.createElement('div'), R = {};
      const fin = (id, o) => { o = o || {}; RP.settings.difficulty = o.diff || 'normal'; const m = { id, def: L[id], unseen: !!o.unseen }; RP.G.mission = m; RP.G.player.kills = o.kills || 0; RP.G.player.shots = o.shots || 0; RP.G.player.hits = o.hits || 0; RP.Run.stats.takedowns = o.td || 0; if (o.diff === 'hard') { RP.Locker.start(); RP.G.mission = m; } else RP.Locker.start(); if (o.eased) { RP.settings.difficulty = 'easy'; RP.emit('guardDown', {}, {}); RP.settings.difficulty = 'hard'; } RP.Locker.finished(o.won !== false, L[id], m, !o.mid, host); };
      fin('villa', { unseen: true, kills: 3, mid: true }); R.ghostNotFromCheckpoint = !has('s61'); fin('villa', { unseen: true, kills: 3, won: false }); R.ghostNotWhenLost = !has('s61'); fin('villa', { kills: 1, unseen: true }); R.ghost = has('s61'); R.cleanNotWithKills = !has('g62');
      fin('villa', { td: 1 }); R.cleanNotWithTakedowns = !has('g62'); fin('villa', {}); R.clean = has('g62');
      fin('piazza', { shots: 10, hits: 4 }); R.aimNotAt40 = !has('g61'); fin('piazza', { shots: 0, hits: 0 }); R.aimNotWithoutShots = !has('g61'); fin('piazza', { shots: 10, hits: 5 }); R.aim = has('g61');
      fin('chase'); fin('chase'); R.rallyNotYet = !has('c61'); fin('chase'); R.rally = has('c61');
      fin('villa', { diff: 'hard' }); fin('piazza', { diff: 'hard', shots: 1 }); fin('chase', { diff: 'hard', eased: true }); R.hardNotIfEased = !has('s62'); fin('chase', { diff: 'hard' }); R.hard = has('s62');
      R.flagNotYet = !has('c62'); fin('free'); R.flag = has('c62');
      const c0 = K.counter('guards'); for (let i = c0; i < 99; i++) RP.emit('guardDown', {}, {}); R.bronzeNotAt99 = !has('f61'); RP.emit('guardDown', {}, { takedown: true }); R.bronze = has('f61');
      for (let i = K.counter('takedowns'); i < 24; i++) RP.emit('guardDown', {}, { takedown: true }); R.quietNotAt24 = !has('f62'); RP.emit('guardDown', {}, { takedown: true }); R.quiet = has('f62'); return R;
    });
    Object.keys(e).forEach(k => ok(e[k], 'earning: ' + k));
    // turning it to Hard at a checkpoint doesn't make an easy run a hard one; Hard from the start stays Hard through a retry
    const h = await p.evaluate(() => { const t = window.__RP__, go = d => { RP.settings.difficulty = d; t.start('villa'); const P = RP.G.player; P.pos.set(-171, 20.4, 8); t.step(4); RP.settings.difficulty = 'hard'; t.start('villa', RP.Run.cp); return RP.Locker.eased(); }; return [go('normal'), go('hard'), RP.Run.cp]; });
    ok(h[0] === true && h[1] === false && h[2] === 1, 'Hard counts only from the start', h);
    ok(await p.evaluate(() => { const K = RP.Locker.kit, L = window.BackRoomLang, miss = []; Object.keys(K.items).forEach(s => K.items[s].forEach(i => { if (!i.name || !i.desc || !i.rarity) miss.push(i.name); })); return miss.length ? miss : true; }) === true, 'every look has a name, a rarity and a description');
  },
  async looks(b) {
    let p = await page(b, '&locker=1', { w: 1366, h: 768 });
    const r = await p.evaluate(() => {
      const K = RP.Locker.kit, S = K.cfg.stage, R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); R.setClearColor(0x808080); R.setSize(200, 200); S.setup(R);
      const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true }); g.canvas.width = g.canvas.height = 200; const out = {};
      K.cfg.slots.forEach(s => { const pics = [0].concat(K.items[s.id].map(i => i.no)).map(no => { const k = { suit: 0, finish: 0, shades: 0, car: 0 }; k[s.id] = no; S.show(k, s.id); S.draw(R, s.id, 0.45, 1, true); g.drawImage(R.domElement, 0, 0); return [no, g.getImageData(0, 0, 200, 200).data]; });
        out[s.id] = pics.map(a => { let least = 1e9, who = -1; pics.forEach(c => { if (c === a) return; let n = 0; for (let i = 0; i < a[1].length; i += 4) if (Math.abs(a[1][i] - c[1][i]) + Math.abs(a[1][i + 1] - c[1][i + 1]) + Math.abs(a[1][i + 2] - c[1][i + 2]) > 30) n++; if (n < least) { least = n; who = c[0]; } }); return [a[0], least, who]; }); });
      S.free(); R.dispose(); return out;
    });
    for (const s in r) r[s].forEach(x => ok(x[1] > 90, s + ' ' + x[0] + ' looks different from ' + x[2], x[1]));
    // the tie is where locker.js thinks it is: a thin strip down the middle of the chest
    const t = await p.evaluate(() => { const a = RP.Chars.spawn('agent'), g = a.meshes[0].geometry, P = g.attributes.position, V = g.attributes.uv, b = RP.Locker.REGIONS.tie; let n = 0, wide = 0, lo = 9, hi = 0; for (let i = 0; i < P.count; i++) if (V.getX(i) > b[0] && V.getX(i) < b[2] && V.getY(i) > b[1] && P.getY(i) > 0.9) { n++; wide = Math.max(wide, Math.abs(P.getX(i))); lo = Math.min(lo, P.getY(i)); hi = Math.max(hi, P.getY(i)); } return { n, wide, lo, hi }; });
    ok(t.n > 10 && t.wide < 0.09 && t.hi > 1.4 && t.lo > 1, 'the tie is where the suits expect it', t);
    for (const [w, h] of [[1366, 768], [390, 844], [844, 390]]) {
      await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => { RP.showScreen('title'); }); await p.waitForTimeout(200);
      if (process.env.SHOTS) await p.screenshot({ path: `${process.env.SHOTS}/menu-${w}.png` });
      const m = await p.evaluate(() => { const b = document.getElementById('btnLocker').getBoundingClientRect(), o = [...document.querySelectorAll('#title .menu button')].filter(x => x.offsetParent && x.id !== 'btnLocker').map(x => x.getBoundingClientRect()); return { in: b.left >= 0 && b.right <= innerWidth && b.top >= 0 && b.bottom <= innerHeight, hit: o.some(r => r.left < b.right && b.left < r.right && r.top < b.bottom && b.top < r.bottom), last: Math.max(...o.map(r => r.bottom)) <= innerHeight }; });
      ok(m.in && !m.hit && m.last, `${w}x${h}: the Locker button fits the menu`, m);
      await p.evaluate(() => document.getElementById('btnLocker').click()); await p.waitForTimeout(300);
      ok(await p.evaluate(() => RP.Locker.kit.isOpen() && document.querySelectorAll('.screen:not([hidden])').length === 1), `${w}x${h}: opens, alone`);
      for (const s of ['suit', 'car']) {
        await p.evaluate(s => RP.Locker.kit.pick(s, 3), s); await p.waitForTimeout(150);
        if (process.env.SHOTS) { await p.waitForFunction(() => !RP.Locker.kit.busyThumbs(), null, { timeout: 40000 }).catch(() => {}); await p.screenshot({ path: `${process.env.SHOTS}/locker-${s}-${w}.png` }); }
        const o = await p.evaluate(() => { const c = document.querySelector('.lk-card'), out = [...c.querySelectorAll('button')].filter(b => !b.closest('.lk-grid')).filter(b => { const r = b.getBoundingClientRect(); return r.left < 0 || r.right > innerWidth || r.top < 0 || r.bottom > innerHeight || r.height < 36; }).map(b => b.textContent), i = document.querySelector('.lk-info'), g = document.querySelector('.lk-grid').getBoundingClientRect(); return { out, wide: document.documentElement.scrollWidth > innerWidth, clip: i.scrollHeight > i.clientHeight + 2, tiles: g.height }; });
        ok(!o.out.length && !o.wide && !o.clip && o.tiles > 120, `${w}x${h} ${s}: everything fits`, o);
      }
      await p.keyboard.press('Escape'); await p.waitForTimeout(150);
      ok(await p.evaluate(() => !RP.Locker.kit.isOpen() && !document.getElementById('title').hidden), `${w}x${h}: Escape goes back to the title`);
    }
  },
  async shop(b) {
    const p = await page(b, '&cosmetics=1', { w: 1000, h: 640, live: true, open: true }), info = () => p.evaluate(() => document.querySelector('.lk-info').innerText.replace(/\s+/g, ' '));
    await p.waitForFunction(() => document.getElementById('btnLocker'), null, { timeout: 20000 });
    ok(await p.evaluate(() => { RP.Locker.kit.wear('suit', 3); return RP.Locker.kit.wire() === '' && !RP.Locker.kit.owns(RP.Locker.kit.items.suit[2]); }), 'a look that isn’t owned can’t be worn');
    await p.evaluate(() => { document.getElementById('btnLocker').click(); RP.Locker.kit.pick('suit', 3); });
    ok(/\d% chance in .+ emeralds? .*to open/.test(await info()), 'a look not won says its chance, its drop and what a drop costs', await info());
    ok(await p.evaluate(() => { document.getElementById('lockerShop').click(); const o = GameShop.isOpen(), f = document.querySelector('#gameShop iframe').src; GameShop.close(); return o && /shop\/\?in=blacktie/.test(f) && RP.Locker.kit.wire() === ''; }), 'its button opens this game’s shop, and nothing is sold here');
    // won: the shop's "Wear it" puts it on
    const id = await p.evaluate(() => RP.Locker.kit.items.suit[2].id);
    await p.route('https://ascoding11.com/api/owned*', r => r.fulfill({ contentType: 'application/json', headers: { 'Access-Control-Allow-Origin': '*' }, body: JSON.stringify({ players: { winner1: [id] } }) }));
    await p.evaluate(() => window.__captains.as('winner1')); await p.waitForFunction(id => GameShop.can(id), id, { timeout: 10000 });
    await p.evaluate(id => document.dispatchEvent(new CustomEvent('gameshop:wear', { detail: { id }, cancelable: true })), id);
    ok(await p.evaluate(() => RP.Locker.kit.wire()) === 's3', 'a look just won is put on from the shop', await p.evaluate(() => RP.Locker.kit.wire()));
    // the button can be pressed on short windows too, upright and sideways (nothing lies over it)
    for (const [w, h] of [[640, 360], [568, 320], [640, 420], [390, 640], [360, 470]]) {
      await p.setViewportSize({ width: w, height: h }); await p.evaluate(() => RP.Locker.kit.pick('suit', 9)); await p.waitForTimeout(150);
      ok(await p.evaluate(() => { const b = document.getElementById('lockerShop'); b.scrollIntoView({ block: 'nearest' }); const r = b.getBoundingClientRect(); return b.contains(document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2)); }), `${w}x${h}: the way to the shop can be pressed`);
    }
    await p.setViewportSize({ width: 1000, height: 640 });
    await p.evaluate(() => RP.Locker.kit.pick('car', 61)); ok(/To earn it/.test(await p.evaluate(() => document.querySelector('.lk-info').innerText)) && !(await p.$('#lockerShop')), 'an earned look is in no drop');
    ok(await p.evaluate(() => { RP.Locker.kit.wear('car', 61); return RP.Locker.kit.wire() === 's3'; }), 'an unearned look can’t be worn');
    await p.reload(); await p.waitForFunction('window.__ready && window.__captains', null, { timeout: 90000 }); await p.evaluate(() => window.__captains.as('winner1')); await p.waitForFunction(() => RP.Locker.kit.wire() === 's3', null, { timeout: 15000 }).catch(() => {});
    ok(await p.evaluate(() => RP.Locker.kit.wire()) === 's3', 'still worn after a reload');
    // the six for extra goals and medals: in no drop, told how, given when earned, kept and worn after a reload
    const SIX = [['suit', 63], ['suit', 64], ['finish', 63], ['shades', 63], ['car', 63], ['car', 64]], six = () => p.evaluate(l => { const K = RP.Locker.kit; if (!K.isOpen()) document.getElementById('btnLocker').click(); return l.map(([s, n]) => { K.pick(s, n); const it = K.items[s].find(i => i && i.no === n), C = window.BackRoomCosmetics; return { owns: K.owns(it), told: document.querySelector('.lk-info').innerText.includes('To earn it: ' + it.how), shop: !!document.getElementById('lockerShop'), odds: !!(C && C.odds && C.odds(it.id)), name: it.name }; }); }, SIX);
    const LISTS = ['e63334287a3deaa3/shop/catalog/blacktie.js', 'functions/_catalog.js'].map(f => fs.readFileSync(path.join(ROOT, f), 'utf8')).join();
    let q = await six(); ok(q.every(x => !x.owns && x.told && !x.shop && !x.odds && !LISTS.includes(x.name)), 'the six: how to earn them, and no way to win them', q);
    await p.evaluate(() => localStorage.setItem('blacktie:save', JSON.stringify({ v: 1, done: { 'job-sprint': { done: true, best: 30 }, 'job-high': { done: true, best: 50 }, 'job-launch': { done: true, best: 55 } }, goals: Object.fromEntries(Object.entries(RP.Goals.list).map(([k, l]) => [k, l.map(g => g.id)])) })));
    const back = async () => { await p.reload({ timeout: 120000 }); await p.waitForFunction('window.__ready && window.__captains', null, { timeout: 90000 }); await p.evaluate(() => window.__captains.as('winner1')); await p.waitForFunction(() => document.getElementById('btnLocker'), null, { timeout: 90000 }); };
    await back(); q = await six(); ok(q.every(x => x.owns), 'the six are given once earned', q);
    for (const w of ['s63f63g63c63', 's64f63g63c64']) { await p.evaluate(w => { const K = RP.Locker.kit, o = K.parse(w); Object.keys(o).forEach(s => K.wear(s, o[s])); }, w); ok(await p.evaluate(() => RP.Locker.kit.wire()) === w, w + ' can be worn'); await back(); await p.waitForFunction(w => RP.Locker.kit.wire() === w, w, { timeout: 15000 }).catch(() => {}); ok(await p.evaluate(() => RP.Locker.kit.wire()) === w, w + ' still worn after a reload'); }
  }
};
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + server.address().port;
  const names = process.argv[2] ? [process.argv[2]] : Object.keys(PARTS), t0 = Date.now();
  await Promise.all(names.map(async n => { const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist'] }); try { await PARTS[n](b); } catch (e) { ok(false, n + ' stopped', String(e.stack || e).slice(0, 700)); } await b.close(); console.log(n + ' done, ' + Math.round((Date.now() - t0) / 1000) + ' s'); }));
  server.close(); console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
