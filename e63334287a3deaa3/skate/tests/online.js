#!/usr/bin/env node
/* Curb Club online: two (then three) browsers in one room, with ../../ironveil/tests/fakedb.js standing in for the database,
   so nothing live is touched. From the repo root:
     python3 -m http.server 8123 &      node e63334287a3deaa3/skate/tests/online.js   (SHOT=folder saves screenshots) */
const { chromium } = require('playwright'), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const URL = (process.env.BASE || 'http://localhost:8123') + '/e63334287a3deaa3/skate/'; let failed = 0; const check = (ok, what, got) => { console.log((ok ? '  ok   ' : '  FAIL ') + what + (ok || got === undefined ? '' : '  ' + JSON.stringify(got))); if (!ok) failed++; };
(async () => {
  const DB = require('../../ironveil/tests/fakedb.js')(), browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const open = async (uid, hash) => {
    const page = await (await browser.newContext({ viewport: { width: 480, height: 300 } })).newPage(); page.errs = []; page.on('pageerror', (e) => page.errs.push(uid + ' ' + e.stack)); page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load|ERR_/.test(m.text())) page.errs.push(uid + ' ' + m.text()); });
    await page.route(/^https?:\/\/(?!localhost)/, (r) => r.abort()); await page.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await page.route(/\/(party|social|elo|gamechat|leaderboard|miles|account|account-nudge)\.js/, (r) => r.fulfill({ contentType: 'text/javascript', body: '' })); await DB.attach(page);
    await page.addInitScript(() => { try { if (!localStorage.getItem('skate:set')) localStorage.setItem('skate:set', JSON.stringify({ gfx: 'low' })); } catch (e) {} }); // this is about the room, not the picture: several pages on High are too much for a machine with no graphics card
    await page.addInitScript(([uid, db]) => { const auth = { currentUser: { uid }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() }; window.firebase = { apps: [1], initializeApp() {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; window.BackRoomElo = { report: (o) => (window.__elo = (window.__elo || []).concat(o)) }; }, [uid, DB.script]);
    await page.goto(URL + (hash || '')); await page.waitForFunction(() => window.__cc); return page;
  };
  const join = async (p, name, code) => { await p.evaluate(([n, c]) => { if (!document.getElementById('online').offsetParent && document.getElementById('online').hidden) { document.getElementById('gOnline').click(); document.querySelector('#duo button').click(); if (__cc.G.lesson) document.getElementById('bSkip').click(); } document.getElementById('name').value = n; document.getElementById('room').value = c; document.getElementById('onGo').click(); }, [name, code]); await p.waitForFunction(() => __cc.NET.refs && __cc.NET.cfg, null, { timeout: 15000 }); };
  const until = (p, f, ms, a) => p.waitForFunction(f, a, { timeout: ms || 12000, polling: 100 }).then(() => true, () => false), shot = (p, n) => process.env.SHOT ? p.screenshot({ path: process.env.SHOT + '/' + n + '.png' }) : 0, set = (p, id, v) => p.evaluate(([i, v]) => { [...document.querySelectorAll('#' + i + ' button')].find((b) => b.dataset.v === v).click(); }, [id, v]);
  const [a, b] = await Promise.all([open('ua'), open('ub', '#gr-7001')]);
  check(await b.evaluate(() => !document.getElementById('online').hidden && document.getElementById('room').value === '7001'), 'an invite link opens the join screen with the code in it');
  await join(a, 'Alder', '7001'); await sleep(300); await join(b, 'Birch', '7001');
  check(await until(a, () => __cc.G.others.size === 1 && __cc.NET.host()) && await until(b, () => !__cc.NET.host() && __cc.NET.cfg), 'both are in the room, and the first one in is the host');
  const node = DB.tree.rooms['gr-7001'].players.ub; check(['n', 'c', 'x', 'z', 'h', 'ts'].every((k) => k in node), 'a node has the fields the rules want', node);
  await set(a, 'hL', 'plaza'); await set(a, 'hF', '4'); check(await until(b, () => __cc.NET.cfg.level === 'plaza'), 'the guest sees the host\'s settings'); await shot(a, 'n0'); await shot(b, 'n1');
  await a.click('#onStart'); check(await until(b, () => __cc.G.mode === 'battle' && __cc.G.count <= 0) && await until(a, () => __cc.G.mode === 'battle'), 'the match starts for both');
  check(await a.evaluate(() => __cc.G.L.id === 'plaza' && __cc.G.bots.length === 2) && await b.evaluate(() => __cc.G.L.id === 'plaza' && __cc.G.bots.length === 2), 'same level, and two bots make up four');
  await sleep(1500); const see = await b.evaluate(() => { const o = __cc.G.others.get('ua'); return [!!o.view, o.ps.p && Math.hypot(o.ps.p[0] - o.snaps[o.snaps.length - 1].x, o.ps.p[2] - o.snaps[o.snaps.length - 1].z)]; }); check(see[0] && see[1] < 6, 'the guest sees the host skating', see); await shot(b, 'n2');
  await a.evaluate(() => { __cc.G.s.score = 99999; __cc.G.s.best = 5000; }); check(await until(b, () => /99,999/.test(document.getElementById('lb').textContent)), 'scores reach the other side');
  await a.evaluate(() => { __cc.G.left = 0.4; }); await b.evaluate(() => { __cc.G.left = 0.4; }); check(await until(a, () => !document.getElementById('end').hidden) && await until(b, () => !document.getElementById('end').hidden), 'the match ends'); await shot(a, 'n3');
  check(await a.evaluate(() => /win/.test(document.getElementById('eT').textContent)) && await b.evaluate(() => !/win/.test(document.getElementById('eT').textContent)), 'the top score wins');
  const elo = await Promise.all([a, b].map((p) => p.evaluate(() => window.__elo))); check(elo[0] && elo[0].length === 1 && elo[0][0].won && elo[1][0].opp.some((o) => o.u === 'ua' && o.s === 0), 'one rating report each, with the right winner', elo);
  await a.click('#eAgain'); await b.click('#eAgain'); await sleep(400);
  // the trick duel, no bots
  await set(a, 'hM', 'slam'); await set(a, 'hF', '0'); await a.click('#onStart'); check(await until(a, () => __cc.G.duel && __cc.G.count <= 0) && await until(b, () => __cc.G.duel && __cc.G.count <= 0), 'a duel starts'); await sleep(600);
  const who = await a.evaluate(() => __cc.G.duel.d.w), S = who === 'ua' ? a : b, O = who === 'ua' ? b : a, oid = who === 'ua' ? 'ub' : 'ua', bank = (p, n) => p.evaluate((n) => { const s = __cc.G.s; s.score += 100; s.ev.push({ t: 'bank', total: 100, mult: 1, base: 100, list: [{ n, k: 'flip', full: 120 }] }); }, n);
  await bank(S, 'Kickflip'); check(await until(O, () => __cc.G.duel.d.ph === 'copy' && __cc.G.duel.d.tr[0] === 'Kickflip') && await until(S, () => __cc.G.duel.d.ph === 'copy'), 'the setter\'s trick goes round to be copied'); await shot(O, 'n4');
  await bank(O, 'Kickflip'); check(await until(S, (o) => __cc.G.duel.d.ok[o] || __cc.G.duel.d.ph === 'show', 8000, oid), 'landing it counts'); check(await until(a, () => __cc.G.duel.d.r === 2, 15000) && await until(b, () => __cc.G.duel.d.r === 2, 5000), 'the next round begins on both');
  // the host leaves in the middle: the other takes over
  const c = await open('uc'); await join(c, 'Cedar', '7001'); check(await c.evaluate(() => /A match is on/.test(document.getElementById('mInfo').textContent)), 'someone who joins during a match waits in the room');
  DB.drop(a); await a.context().close(); check(await until(b, () => __cc.NET.host()) && await until(b, () => __cc.G.over, 15000), 'the host goes: the other becomes host and the duel is settled');
  await until(b, () => !document.getElementById('end').hidden); check(await b.evaluate(() => /win/.test(document.getElementById('eT').textContent)), 'the one who stayed wins'); await b.click('#eAgain'); await sleep(500);
  const a2 = await open('ua'); await join(a2, 'Alder', '7001'); check(await until(a2, () => __cc.G.others.size === 2 && !__cc.NET.host()), 'the one who left can come back in'); await b.click('#onStart'); check((await Promise.all([a2, b, c].map((p) => until(p, () => __cc.G.mode === 'battle')))).every(Boolean), 'and all three start the next match');
  await c.evaluate(() => { document.getElementById('bPause').click(); document.getElementById('pQuit').click(); }); check(await until(b, () => __cc.G.others.size === 1), 'leaving by the menu takes you out of the room');
  const errs = [b, c, a2].flatMap((p) => p.errs).concat(a.errs); check(!errs.length, 'no errors on any page', errs.slice(0, 4)); await browser.close(); console.log(failed ? failed + ' failed' : 'all good'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('STOPPED ' + e.stack); process.exit(1); });
