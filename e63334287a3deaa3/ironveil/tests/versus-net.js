#!/usr/bin/env node
/* WWII Frontline: Crossroads (../warzone/, js/mp.js): what goes on around a match. A hidden tab, a line that drops, a host who quits, the
   clock, a rematch, a player alone, a player away, Quick match, and forged events. ./fakedb.js stands in for the database, so
   no relay is needed; versus.js checks the fight itself. From the repo root:
     python3 -m http.server 8765 &
     CHROME=/opt/pw-browsers/chromium node e63334287a3deaa3/ironveil/tests/versus-net.js        (BASE=... for another address)
   Drawing is switched off once the pages have loaded: with no graphics card each would fall silent for seconds at a time. */
const { chromium } = require(process.env.PLAYWRIGHT || (require('fs').existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/playwright' : 'playwright'));
const URL = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/warzone/', sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0; const check = (ok, what, got) => { console.log((ok ? '  ok   ' : '  FAIL ') + what + (ok || got === undefined ? '' : '  ' + JSON.stringify(got))); if (!ok) failed++; };

(async () => {
  const DB = require('./fakedb.js')(), browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const pages = await Promise.all(['ua', 'ub', 'uc'].map(async (uid) => {
    const page = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 240, height: 150 } })).newPage(); page.errs = []; page.uid = uid; page.on('pageerror', (e) => page.errs.push(String(e.message || e))); await DB.attach(page);
    await page.addInitScript(require('./online.js')); await page.addInitScript(([uid, db]) => {
      try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('ironveil:mpbots', '0'); localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0 }, missions: {}, hintsSeen: {}, seen: {} })); } catch (e) {}
      const auth = { currentUser: { uid: uid }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() };
      window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) };
      const raf = window.requestAnimationFrame.bind(window); let held = []; window.requestAnimationFrame = (f) => (window.__hide ? (held.push(f), 0) : raf(f)); window.__back = () => { window.__hide = false; const h = held; held = []; h.forEach((f) => raf(f)); };      // a hidden tab gets no frames
    }, [uid, DB.script]);
    await page.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await page.goto(URL + '?map=hamlet'); await page.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await page.evaluate(() => { MO.R.render = () => {}; MO.mp._.TV.afk = 1e9; window.__hurt = []; MO.on('hurt', (n) => window.__hurt.push(Math.round(n))); }); return page; }));
  const [a, b, c] = pages, names = { ua: 'Alder', ub: 'Birch', uc: 'Cedar' };
  const enter = async (p, code) => { await p.evaluate(([n, code]) => { document.getElementById('mp-name').value = n; document.getElementById('mp-code').value = code; document.getElementById('mp-go').click(); }, [names[p.uid], code]); await p.waitForFunction(() => MO.mp.state === 'lobby', null, { timeout: 20000 }); };
  const go = (p, id) => p.evaluate((id) => document.getElementById(id).click(), id), inPlay = (p) => p.waitForFunction(() => MO.mp.state === 'match' && MO.mission.state === 'play', null, { timeout: 30000 });
  const until = (p, fn, ms, arg) => p.waitForFunction(fn, arg, { timeout: ms || 15000, polling: 100 }).then(() => true, () => false), sc = (p) => p.evaluate(() => MO.mp._.sc().join('-')), room = () => DB.tree.rooms['mo-7001'];
  console.log('WWII Frontline: Crossroads, around the match');

  // --- a hidden tab
  await enter(a, '7001'); await a.evaluate(() => { window.__hide = true; }); await sleep(15000); await enter(b, '7001'); await sleep(500);
  check(await b.evaluate(() => MO.mp.net.hostId() === 'ua' && MO.mp.me.tm === 1 && document.querySelectorAll('#mp-t0 .mp-r:not(.open), #mp-t1 .mp-r:not(.open)').length === 2), 'a player 15 s in another tab is still in the room, still the host, and the next one goes to the other side');
  await a.evaluate(() => window.__back()); await go(b, 'mp-leave'); await b.waitForFunction(() => MO.mp.state === 'join'); await sleep(400);

  // --- alone: soldiers to practise on, and none of it counts
  await go(a, 'mp-start'); await inPlay(a); const men = await until(a, () => MO.enemies.list.filter((s) => s.alive && !s.net).length === 4, 40000);
  check(men && await a.evaluate(() => document.getElementById('mp-prac').classList.contains('on')), 'alone in a match: four soldiers to practise on, and a line that says so');
  const pr = await a.evaluate(() => { const s = MO.enemies.list.find((q) => q.alive); s.hit(500, false, 0, 1); const k = MO.mp.prac.k; MO.player.god = false; MO.player.damage(500, 0, 0); return [k, MO.mp.me.k, MO.mp.me.d, MO.mp._.sc().join('-'), MO.player.alive]; });
  check(pr.join() === '1,0,0,0-0,false', 'a kill and a death in practice are in neither the score nor the table', pr);
  await enter(b, '7001'); check(await until(b, () => !document.getElementById('mp-fight').hidden), 'somebody who comes in is offered the fight'); await go(b, 'mp-fight'); await inPlay(b);
  const near = await until(b, () => { const s = MO.enemies.list.find((q) => q.net && q.alive); return s && MO.mp._.round().lim === 15; }), gap = await b.evaluate(() => { const s = MO.enemies.list.find((q) => q.net), P = MO.player.pos; return s ? Math.round(Math.hypot(s.x - P.x, s.z - P.z)) : -1; });
  check(near && gap > 40 && gap < 125, 'one against one is first to 15, and the two come in closer together than the ends of the map', gap);
  check(await until(a, () => !MO.mp.prac.on && MO.enemies.list.length === 1 && !!MO.enemies.list[0].net && MO.player.alive), 'and when they are in, the practice soldiers go'); check(await until(b, () => MO.enemies.list.length === 1 && !MO.mp.prac.on), 'they see only the other player');

  // --- forged by a changed page (B's): A must believe none of it
  await sleep(3000); const hits = (list) => b.evaluate((L) => { const id = MO.mp._.round().id; L.forEach((o) => MO.mp.net.ev(Object.assign({ k: 'h', r: id, to: 'ua' }, o))); }, list), hurt = async () => { await sleep(700); return a.evaluate(() => { const h = window.__hurt; window.__hurt = []; return h; }); };
  await a.evaluate(() => { MO.actions.reset(); window.__hp = setInterval(() => { if (MO.player.alive) MO.player.hp = 100; }, 10); }); await until(a, () => !MO.player.god); await hurt();
  await hits([{ gn: 'smg', d: 999 }]); let h = await hurt(); check(h.length === 1 && h[0] <= 26, 'a Thompson round that claims 999 takes 26', h);
  await hits([{ gn: 'smg', kd: 'melee', d: 999 }]); h = await hurt(); check(!h.length, 'a rifle butt from across the map takes nothing', h);
  await a.evaluate(() => { const P = MO.player, d = P.damage; window.__t = []; P.damage = () => { window.__t.push(performance.now()); }; window.__d = d; }); await hits(Array.from({ length: 15 }, () => ({ gn: 'smg', d: 1 }))); await sleep(800); const n = await a.evaluate(() => { MO.player.damage = window.__d; const t = window.__t, G = MO.mp._.GUN.smg; return [t.length, Math.floor(G.n + G.rate * (t.length ? t[t.length - 1] - t[0] : 0) / 1000 + 0.05)]; }); check(n[0] > 0 && n[0] < 15 && n[0] <= n[1], 'fifteen rounds in one instant: no more than the gun could have sent in the time they took to arrive', n);
  await b.evaluate(() => { const N = MO.mp.net, id = MO.mp._.round().id; N.ev({ k: 'k', r: id, v: 'ua', by: 'ub', l: 77 }); }); await sleep(700); check(await sc(a) === '0-0', 'a kill claimed for himself is not counted', await sc(a));
  const real = JSON.stringify(room().round);
  for (const [w, v] of [['score', { sc: [0, 29] }], ['limit', { lim: 25 }], ['clock', { t0: 1 }], ['end', { st: 'over' }], ['whole match', { id: 'zzz' }]]) { await b.evaluate((v) => MO.mp.net.refs.rounds[''].update(v), v); await sleep(2800); const s = await a.evaluate(() => [MO.mp.state, MO.mp._.sc().join('-'), MO.mp._.round().lim, MO.mp._.round().st]); check(s.join() === 'match,0-0,15,play' && JSON.stringify(Object.assign({}, room().round, { mv: '' })) === JSON.stringify(Object.assign(JSON.parse(real), { mv: '' })), 'a changed ' + w + ' is ignored, and the judge puts it right', [s, room().round]); }
  await b.evaluate(() => MO.mp.net.refs.me.update({ j: -1 })); await sleep(500); check(await a.evaluate(() => MO.mp.net.judge() && MO.mp.net.hostId() === 'ua'), 'nobody becomes the host by claiming to have been there first'); await b.evaluate(() => MO.mp.net.put());
  // (the changed page has fooled itself by now: in again, honest this time)
  await b.evaluate(() => { if (MO.mp.state === 'over') document.getElementById('mp-back').click(); else MO.input.pauseP = true; }); await sleep(500); if (await b.evaluate(() => MO.mp.state === 'match')) await go(b, 'b-quit'); await sleep(300); await go(b, 'mp-leave'); await sleep(500); await enter(b, '7001'); await go(b, 'mp-fight'); await inPlay(b); await until(b, () => MO.enemies.list.some((s) => s.net)); await sleep(3000);
  // an honest fall still counts, once
  await b.evaluate(() => { MO.player.god = false; const id = MO.mp._.round().id; window.__k = [id, MO.mp.me.life]; }); await a.evaluate(() => { window.__sh = setInterval(() => MO.mp.net.ev({ k: 'h', r: MO.mp._.round().id, to: 'ub', gn: 'rifle', hd: 1, d: 85 }), 400); }); check(await until(b, () => MO.mp.me.d === 1, 20000), 'an honest hit still counts'); await a.evaluate(() => clearInterval(window.__sh)); await sleep(600);
  await b.evaluate(() => MO.mp.net.ev({ k: 'k', r: window.__k[0], l: window.__k[1], by: 'ua', how: 'rifle' })); await sleep(600); check(await sc(a) === '1-0', 'one fall is one kill, however often it is said', await sc(a));

  // --- the line goes down for 22 s
  await enter(c, '7001'); await go(c, 'mp-fight'); await inPlay(c); await sleep(1000); await DB.cut(b); await sleep(800); check(await b.evaluate(() => document.getElementById('mp-net').classList.contains('on')), 'a player whose line drops is told so'); await sleep(21000); await DB.mend(b); await sleep(1500);
  check(await a.evaluate(() => { const o = MO.mp._.others.get('ub'); return !!o && o.n === 'Birch' && o.tm === 1 && MO.mp.net.hostId() === 'ua' && MO.enemies.list.some((s) => s.net === o); }), 'back after 22 s: the same name, the same side, not the host, and on the map', await a.evaluate(() => { const o = MO.mp._.others.get('ub'); return o && [o.n, o.tm, MO.mp.net.hostId()]; }));
  check(await b.evaluate(() => !document.getElementById('mp-net').classList.contains('on') && MO.mp.state === 'match'), 'and the message has gone');
  // --- the relay closes the room and opens an empty one (seen once on the real one, in the middle of a match: everybody's connection closed and a new room opened). What is there
  // when the pages look again is what they have sent since: a position, without the name, the side or the time of joining
  { const was = [await sc(a), await sc(b)], id = await a.evaluate(() => MO.mp._.round().id); DB.write([['rooms/mo-7001', { players: Object.fromEntries(['ua', 'ub', 'uc'].map((u) => [u, { ts: Date.now(), k: 0, d: 0 }])) }]]); await sleep(5000);
    const r = room(), w = ['ua', 'ub', 'uc'].filter((u) => !(r.players[u] && r.players[u].j && r.players[u].n)); check(!w.length, 'a room that starts again empty: every page puts its whole entry back', w);
    check(!!r.round && r.round.id === id && r.round.st === 'play' && [await sc(a), await sc(b)].join() === was.join(), 'and the match goes on with its score', [r.round, was]);
    check(await b.evaluate(() => MO.mp._.others.size === 2 && [...MO.mp._.others.values()].every((o) => o.rid === MO.mp._.round().id && MO.mp.net.now() - o.ts < 3000)), 'and everybody still sees everybody'); }

  // --- the host quits to the room; the others' match still ends
  await a.evaluate(() => { clearInterval(window.__hp); MO.input.pauseP = true; }); await sleep(500); await go(a, 'b-quit'); await a.waitForFunction(() => MO.mp.state === 'lobby'); await sleep(500);
  for (const p of [b, c]) await p.evaluate(() => { MO.mp._.sc()[1] = 30; }); check(await until(b, () => MO.mp.state === 'over') && await until(c, () => MO.mp.state === 'over'), 'the host has quit to the room, and the match still ends at the limit'); await sleep(500);
  check(await b.evaluate(() => document.querySelectorAll('#mp-ob .mp-r:not(.hd)').length >= 1 && document.getElementById('mp-oh').textContent === 'Victory'), 'with its table');

  // --- again, while the others still read the scores; then time runs out with the judge's page asleep
  await go(a, 'mp-start'); check(await until(b, () => MO.mp.state === 'match', 6000) && await until(c, () => MO.mp.state === 'match', 6000), 'a rematch takes in the players still on the scores'); for (const p of pages) await inPlay(p);
  check(await b.evaluate(() => !document.getElementById('mp-over').classList.contains('on') && MO.mp._.sc().join('-') === '0-0'), 'with the scores gone and a clean slate');
  await a.evaluate(() => { window.__hide = true; const N = MO.mp.net; window.__sr = N.setRound; N.setRound = () => {}; }); for (const p of [b, c]) await p.evaluate(() => { MO.mp._.TV.time = (MO.mp.net.now() - MO.mp._.round().t0) / 1000 + 1; }); check(await until(b, () => MO.mp.state === 'over', 9000) && await until(c, () => MO.mp.state === 'over', 9000), 'time runs out: the match ends for each player, though the judge says nothing');
  await a.evaluate(() => { window.__back(); MO.mp.net.setRound = window.__sr; }); for (const p of pages) { await p.evaluate(() => { MO.mp._.TV.time = 480; if (MO.mp.state !== 'over') { MO.input.pauseP = true; } }); }
  await sleep(500); await a.evaluate(() => document.getElementById('b-quit').click()); await go(b, 'mp-back'); await go(c, 'mp-back'); await sleep(500);

  // --- one side empty at the start: the newest goes over
  for (const p of pages) if (await p.evaluate(() => MO.mp.me.tm === 1)) await go(p, 'mp-swap'); await sleep(500); 
  const host = (await Promise.all(pages.map((p) => p.evaluate(() => MO.mp.net.host())))).indexOf(true); await until(pages[host], () => !document.getElementById('mp-start').hidden, 20000); await go(pages[host], 'mp-start'); for (const p of pages) await inPlay(p); await sleep(800); const tm = await Promise.all(pages.map((p) => p.evaluate(() => MO.mp.me.tm))); check(tm.join('') === '001', 'everyone on one side at the start: the newest is moved over', tm);

  // --- a player who is not there
  await c.evaluate(() => { MO.mp._.TV.afk = 3; }); check(await until(c, () => MO.mp.state === 'lobby' && /away/.test(document.getElementById('mp-note').textContent), 12000), 'a player who touches nothing is taken out of the match, and told why');
  for (const p of pages) { await p.evaluate(() => { MO.mp._.TV.afk = 1e9; if (MO.mp.state === 'match') MO.input.pauseP = true; }); } await sleep(600); for (const p of [a, b]) await go(p, 'b-quit'); await sleep(600); for (const p of pages) await go(p, 'mp-leave'); await sleep(600);

  // --- two tabs of one browser; a full stop on rubbish
  DB.write([['rooms/mo-7002/players/ua', { n: 'Alder', j: Date.now(), tm: 0, ts: Date.now() }]]); await a.evaluate(() => { document.getElementById('mp-code').value = '7002'; document.getElementById('mp-go').click(); }); check(await until(a, () => /already in a room/.test(document.getElementById('mp-err').textContent) && MO.mp.state === 'join'), 'a second tab of the same browser is told it is in a room already'); DB.write([['rooms/mo-7002', null]]);

  // --- Quick match (its button is hidden until the owners say so; it is pressed here all the same)
  check(await a.evaluate(() => document.querySelector('.mp-quick').hidden && document.getElementById('mp-quick').offsetParent === null), 'the Quick match button is not shown');
  await go(a, 'mp-quick'); await until(a, () => MO.mp.state === 'lobby'); await go(b, 'mp-quick'); await until(b, () => MO.mp.state === 'lobby');
  check(await b.evaluate(() => MO.mp.net.room === 'mo-pub-1' && MO.mp.me.tm === 1 && document.getElementById('mp-start').hidden && document.getElementById('mp-copy').hidden && !location.hash), 'Quick match puts both in the same room'); check(await until(a, () => MO.mp.state === 'match', 14000) && await until(b, () => MO.mp.state === 'match', 3000), 'which starts by itself'); await inPlay(a); await inPlay(b);
  await go(c, 'mp-quick'); check(await until(c, () => MO.mp.state === 'match', 8000), 'and takes a third straight into the fight');

  // --- a real finger on the score of a sideways phone (the touch layer lies over it)
  { const p = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); await DB.attach(p); await p.addInitScript(require('./online.js')); await p.addInitScript(([db]) => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('ironveil:mpbots', '0'); } catch (e) {} const auth = { currentUser: { uid: 'ut' }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; } }; window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, [DB.script]);
    await p.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort()); await p.goto(URL + (URL.indexOf('?') < 0 ? '?q=low' : '')); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await p.evaluate(() => { MO.R.render = () => {}; }); await p.tap('#mp-go'); await p.waitForFunction(() => MO.mp.state === 'lobby'); await p.tap('#mp-start'); await inPlay(p); await sleep(300);
    const at = await p.evaluate(() => { const r = document.getElementById('mp-score').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }), on = () => p.evaluate(() => document.getElementById('mp-board').classList.contains('on')); await p.touchscreen.tap(at[0], at[1]); await sleep(300); const one = await on(); await p.touchscreen.tap(at[0], at[1]); await sleep(300); check(one && !(await on()), 'a tap on the score shows the table, and another puts it away'); await p.context().close(); }

  // --- the rest
  const set = await a.evaluate(() => { const I = MO.input, P = MO.player, u = MO.R.mFinal.uniforms; I.prone = true; P.alive = true; P.god = false; P.hp = 5; for (let i = 0; i < 40; i++) { P.hp = 5; P.update(0.03); } return [P.proneK, u.uBl.value.x <= 0.35 && u.uBl.value.x > 0.2, u.uBl.value.z, document.getElementById('s-diff').closest('.row').hidden, document.querySelector('#pause h2').textContent]; });
  check(set[0] < 0.01 && set[1] && set[2] === 0 && set[3] && set[4] === 'Menu', 'nobody lies down; the middle of a hurt view stays clear and free of red; no Difficulty row; "Menu", not "Paused"', set);
  const errs = pages.map((p) => p.errs).flat().concat((await Promise.all(pages.map((p) => p.evaluate(() => MO.errors)))).flat()); check(!errs.length, 'no script errors', errs.slice(0, 3));
  await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
