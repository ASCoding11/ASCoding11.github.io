#!/usr/bin/env node
/* WWII Frontline: Crossroads (../warzone/, js/mp.js): the checks that stand in for three people playing. Run from the repo root with the
   site served and a local game relay running (the game-server repo):

     python3 -m http.server 8765 &
     (cd ../game-server && AUTH_MODE=off ALLOW_INSECURE_AUTH=1 PORT=2567 node src/main.js) &
     node e63334287a3deaa3/ironveil/tests/versus.js
     RELAY=none node e63334287a3deaa3/ironveil/tests/versus.js         without the relay: ./fakedb.js stands in for the database
     RELAY=live node e63334287a3deaa3/ironveil/tests/versus.js         the site's own sign-in and relay, in a room with a random code (three real connections for a few minutes: run it by hand, not in a loop)
     BASE=http://localhost:8000 RELAY=ws://localhost:3000 node ...     servers somewhere else

   Three headless browsers (Playwright; software rendering, so small windows) stand in for Firebase's sign-in with a
   made-up user each and are pointed at the local relay. They join one room (two on Able, one on Baker), the host
   starts, and then, with the players put where the check needs them and the game stepped by its own test hook
   (window.__mo.step), it checks: each sees the others as soldiers on the right side; rounds pass your own side and
   hit the other; a kill is counted once on every screen and the man comes back at his own end; a grenade hurts the
   other side and its thrower but not his own side; the rifle butt from behind kills; the menu does not stop the
   fight; the match ends for everyone when a side reaches the limit; and a second match starts clean.
   Frame rate cannot be judged here (there is no graphics card): a full room of eight was measured by hand for the pull request that added this. */
const { chromium } = require(process.env.PLAYWRIGHT || (require('fs').existsSync('/opt/node-tools/node_modules/playwright') ? '/opt/node-tools/node_modules/playwright' : 'playwright'));
const BASE = process.env.BASE || 'http://localhost:8765', RELAY = process.env.RELAY || 'ws://localhost:2567', LIVE = RELAY === 'live', PROXY = LIVE && process.env.HTTPS_PROXY, URL = BASE + '/e63334287a3deaa3/warzone/';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0; const check = (ok, what) => { console.log((ok ? '  ok   ' : '  FAIL ') + what); if (!ok) failed++; };

(async () => {
  const DB = RELAY === 'none' ? require('./fakedb.js')() : null;
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'], proxy: PROXY ? { server: PROXY, bypass: 'localhost,127.0.0.1' } : undefined });
  const pages = [];
  for (let i = 0; i < 3; i++) {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 240, height: 150 } }), page = await ctx.newPage(); page.errs = [];
    page.on('pageerror', (e) => page.errs.push(String(e.message || e)));
    if (DB) await DB.attach(page);
    await page.addInitScript(require('./online.js'));
    if (LIVE) await page.addInitScript(() => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('ironveil:mpbots', '0'); localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0 }, missions: {}, hintsSeen: {}, seen: {} })); } catch (e) {} });
    else { await page.addInitScript(([uid, db]) => { window.__uid = uid;
      try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('ironveil:mpbots', '0'); localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0 }, missions: {}, hintsSeen: {}, seen: {} })); } catch (e) {}
      const auth = { currentUser: { uid: uid }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() };
      window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (db ? (0, eval)(db) : {})) }; }, ['u' + i + Math.random().toString(36).slice(2, 6), DB ? DB.script : '']);
    await page.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: "NetRelay.config({ url: '" + RELAY + "', getToken: () => window.__uid }); window.RELAY_ROOMS = () => " + !DB + ";" })); }
    await page.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    pages.push(page);
  }
  const [a, b, c] = pages, code = String(1000 + Math.floor(Math.random() * 9000)), names = ['Alder', 'Birch', 'Cedar'];
  const all = (fn, arg) => Promise.all(pages.map((p) => p.evaluate(fn, arg)));
  const inPlay = () => Promise.all(pages.map((p) => p.waitForFunction(() => MO.mp.state === 'match' && MO.mission.state === 'play', null, { timeout: 60000 })));
  /* put a player somewhere, looking a given way, and keep him there (his own frames keep sending it) */
  const hold = (p, x, z, yaw, pitch) => p.evaluate(([x, z, yaw, pitch]) => { clearInterval(window.__h); window.__h = setInterval(() => { const P = MO.player; if (P.alive) { P.pos.x = x; P.pos.z = z; P.vel.set(0, 0, 0); P.yaw = yaw; P.pitch = pitch || 0; } }, 20); }, [x, z, yaw, pitch]);
  const free = (p) => p.evaluate(() => clearInterval(window.__h));
  const hurts = (p) => p.evaluate(() => { const h = window.__hurts || []; window.__hurts = []; return h; });

  console.log('WWII Frontline: Crossroads');
  for (const p of pages) { await p.goto(URL + '?map=hamlet'); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await p.evaluate(() => { MO.R.render = () => {}; MO.mp._.TV.afk = 1e9; }); }      // (drawing off: at under a frame a second here the players would time out. And nobody touches a key, so nobody is away. versus-net.js checks that)
  check(await a.evaluate(() => document.getElementById('mp-lobby').classList.contains('on') && !document.getElementById('title').classList.contains('on')), 'the page opens on the lobby, not the campaign title');
  check((await a.evaluate(() => MO.mp._.SP.map((s) => s.length))).every((n) => n >= 8), 'each side has at least eight places to come in');
  const enter = async (p, i) => { await p.fill('#mp-name', names[i]); await p.fill('#mp-code', code); await p.click('#mp-go'); };
  const inLobby = (p) => p.waitForFunction(() => MO.mp.state === 'lobby', null, { timeout: 60000 });
  check(await a.evaluate(() => document.title === 'WWII Frontline: Crossroads' && location.pathname.endsWith('/warzone/')), 'it is its own game: named WWII Frontline: Crossroads, at its own address');
  // --- match sizes: the host picks 1v1, a second player fills the room, a third is turned away; back to 4v4 and he is let in
  await enter(a, 0); await inLobby(a); await a.click('#mp-sz1'); await sleep(800);
  await enter(b, 1); await inLobby(b); await sleep(1200);
  check(await b.evaluate(() => /^1 /.test(document.getElementById('mp-size-l').textContent) && document.getElementById('mp-sz1').hidden && document.querySelectorAll('#mp-t0 .mp-r, #mp-t1 .mp-r').length === 2), 'the host picks 1v1 and the other player sees a two-player room');
  await enter(c, 2); await c.waitForFunction(() => /full/i.test(document.getElementById('mp-err').textContent), null, { timeout: 30000 }).catch(() => {});
  check(await c.evaluate(() => MO.mp.state === 'join' && /full/i.test(document.getElementById('mp-err').textContent)), 'a third player is told a 1v1 room is full');
  await a.click('#mp-sz4'); await sleep(1200); await enter(c, 2); await inLobby(c); await sleep(600);
  check(await c.evaluate(() => /^4 /.test(document.getElementById('mp-size-l').textContent)), 'at 4v4 he gets in');
  await sleep(1500);
  const tm = await all(() => MO.mp.me.tm); check(tm.join('') === '010', 'three join one room: sides ' + tm.join(', ') + ' (0 Able, 1 Baker)');
  check(await a.evaluate(() => !document.getElementById('mp-start').hidden) && await b.evaluate(() => document.getElementById('mp-start').hidden), 'only the first in the room can start the match');
  await a.click('#mp-start'); await inPlay(); await sleep(2500);
  check((await all(() => MO.mp._.round().lim)).join() === '20,20,20', 'three players in a room for eight: first to 20, by the fuller side');
  await all(() => { window.__hurts = []; MO.on('hurt', (n) => window.__hurts.push(Math.round(n))); });
  // --- who sees whom: A and C (Able) on the lane, B (Baker) beyond C from A
  await hold(a, 0, 68, 0); await hold(c, 0.9, 65, 0.4); await hold(b, 0, 60, Math.PI); await sleep(4000);
  const seen = await all(() => ({ foes: MO.enemies.list.filter((s) => s.net && s.alive).map((s) => s.name), mates: MO.squad.list.filter((s) => s.alive).map((s) => s.name) }));
  check(seen[0].foes.join() === 'Birch' && seen[0].mates.join() === 'Cedar' && seen[1].foes.sort().join() === 'Alder,Cedar' && !seen[1].mates.length, 'each sees the others as soldiers on the right side');
  const at = await a.evaluate(() => { const s = MO.enemies.list.find((q) => q.net); return Math.hypot(s.x - 0, s.z - 60); }); check(at < 0.5, 'a player standing still is drawn where he is (' + at.toFixed(2) + ' m off)');
  // --- A fires down the lane: through his own side, into the other
  await free(b);      // (he stands where he is, at z 60; once down he must come back at his own end, not be put back here)
  await a.evaluate(() => { const P = MO.player; clearInterval(window.__h); for (let i = 0; i < 100 && MO.enemies.list.some((q) => q.net && q.alive); i++) { P.pos.set(0, 0, 68); P.yaw = 0; P.pitch = -0.03; MO.input.fire = true; window.__mo.step(1); } MO.input.fire = false; }); await sleep(3000);      // (stepped, so it is the same burst however slow this machine draws)
  const hb = await hurts(b), hc = await hurts(c); check(hb.length > 0 && !hc.length, 'rounds pass your own side (' + hc.length + ' hits) and hit the other (' + hb.length + ')');
  const sc1 = await all(() => MO.mp._.sc().join('-')); check(sc1.every((s) => s === '1-0'), 'the kill is counted once on every screen: ' + sc1.join(', '));
  check(await a.evaluate(() => MO.mp.me.k === 1) && await b.evaluate(() => MO.mp.me.d === 1), 'the killer has a kill and the man down a death');
  await b.waitForFunction(() => MO.player.alive, null, { timeout: 30000 });
  const back = await b.evaluate(() => [MO.player.pos.z, MO.player.hp, MO.mp._.endOf(MO.mp.me.tm)]); check((back[2] ? back[0] < -40 : back[0] > 20 && back[0] < 50) && back[1] === 100, 'he comes back whole at his own end (z ' + back[0].toFixed(0) + ')');
  await sleep(2500); check(await a.evaluate(() => MO.enemies.list.filter((s) => s.net && s.alive).length === 1 && MO.mp._.corpses.length === 1), 'the others see him back, and his body where he fell');
  await hold(a, 0, 68, 0);
  // --- a grenade: sent as A's, it goes off between B and C, 2.6 m from each
  await hold(b, 0, 60, Math.PI); await hold(c, 5.2, 60, 0); await sleep(3500); await hurts(b); await hurts(c);
  await a.evaluate(() => { MO.emit('nade', MO.actions.launch(2.6, 1, 60, 0, 0, 0, 3.2, false)); }); await sleep(1500);
  const foe = await all(() => MO.actions.nades.filter((n) => n.on).map((n) => n.foe)); check(foe[1][0] === true && foe[2][0] === false, 'a thrown grenade appears for everyone: the other side\'s for B, his own side\'s for C');
  await b.evaluate(() => window.__mo.step(120)); await c.evaluate(() => window.__mo.step(120)); await sleep(500);
  const gb = await hurts(b), gc = await hurts(c); check(gb.length === 1 && gb[0] > 60 && gb[0] < 100 && !gc.length, 'at 2.6 m it hurts the other side (' + (gb[0] || 0) + ') and not the thrower\'s own');
  // --- and it comes to rest in one place for everybody, though the thrower's screen draws 60 pictures a second and the other's 144 (or 30): down the lane, and against whatever stands to the side
  const rest = []; await all(() => { for (const n of MO.actions.nades) if (n.on) { n.on = false; n.g.visible = false; } });      // (the last one is still lying on A's page)
  for (const d of [[0.3137, 3.6471, -12.7133], [12.4177, 2.9042, -3.3381], [-11.2719, 4.1313, 5.9014]]) {
    const run = (p, fps) => p.evaluate((f) => { const n = MO.actions.nades.find((q) => q.on); if (!n) return null; n.t = 99; for (let t = 0; t < 5; t += 1 / f) MO.actions.update(1 / f); n.on = false; n.g.visible = false; return [n.p.x, n.p.y, n.p.z]; }, fps);
    await a.evaluate((d) => { const n = MO.actions.launch(0.1234, 1.6171, 67.4321, d[0], d[1], d[2], 3.2, false); MO.emit('nade', n); n.t = 99; }, d);
    const there = (p) => p.waitForFunction(() => { const n = MO.actions.nades.find((q) => q.on); if (n) n.t = 99; return !!n; }, null, { timeout: 8000, polling: 50 }).catch(() => {}); await Promise.all([there(b), there(c)]);
    const at = [await run(a, 60), await run(b, 144), await run(c, 30)]; rest.push(at.every(Boolean) ? +Math.max(...at.slice(1).map((q) => Math.hypot(q[0] - at[0][0], q[1] - at[0][1], q[2] - at[0][2]))).toFixed(3) : null); await sleep(1600);
  }
  check(rest.every((d) => d !== null && d < 0.02), 'a grenade comes to rest in the same place on every player\'s screen: ' + rest.join(', ') + ' m apart');
  // --- the rifle butt from behind
  await hold(b, 0, 60, 0); await sleep(4500); await hurts(b); await free(a);
  await a.evaluate(() => { MO.player.pos.set(0, 0, 61.3); MO.player.yaw = 0; MO.player.pitch = 0; window.__mo.step(20); MO.input.meleeP = true; window.__mo.step(30); }); await sleep(2000); await b.evaluate(() => window.__mo.step(3));
  check((await hurts(b))[0] === 200 && !(await b.evaluate(() => MO.player.alive)), 'the rifle butt from behind kills');
  await sleep(1500); const sc2 = await all(() => MO.mp._.sc().join('-')); check(sc2.every((s) => s === '2-0'), 'and is counted: ' + sc2.join(', '));
  // --- the menu does not stop the fight
  await free(c); await c.evaluate(() => { MO.input.pauseP = true; }); await sleep(1200);
  const t0 = await c.evaluate(() => MO.time); await sleep(1500); const m = await c.evaluate(() => [MO.mp.menu, document.getElementById('pause').classList.contains('on'), MO.mission.state, MO.time]);
  check(m[0] && m[1] && m[2] === 'play' && m[3] > t0, 'Esc opens the menu and the fight goes on behind it'); await c.click('#b-resume'); await sleep(400);
  // --- the end, and again
  await all(() => { MO.mp._.sc()[0] = MO.mp._.round().lim; }); await sleep(3500);      // (on every page: one page alone can't end it, versus-net.js)
  const end = await all(() => [MO.mp.state, document.getElementById('mp-over').classList.contains('on'), document.getElementById('mp-oh').textContent]);
  check(end.every((e) => e[0] === 'over' && e[1]) && end[0][2] === 'Victory' && end[1][2] === 'Defeat', 'the match ends for everyone at the limit: ' + end.map((e) => e[2]).join(', '));
  for (const p of pages) await p.click('#mp-back'); await sleep(2500);
  check((await all(() => MO.mp.state === 'lobby' && MO.mission.state === 'title' && !MO.enemies.list.length && !MO.squad.list.length)).every(Boolean), 'everyone is back in the room with nobody left on the map');
  await a.click('#mp-start'); await inPlay(); await sleep(4000);
  check((await all(() => MO.mp._.sc().join('-') === '0-0' && MO.mp.me.k === 0 && MO.mp.me.d === 0 && MO.player.alive && MO.enemies.list.length + MO.squad.list.length === 2)).every(Boolean), 'a second match starts clean');
  // --- leaving
  await c.evaluate(() => { MO.input.pauseP = true; }); await sleep(800); await c.click('#b-quit'); await sleep(3000);
  check(await c.evaluate(() => MO.mp.state === 'lobby' && !document.getElementById('mp-fight').hidden) && await a.evaluate(() => !MO.squad.list.length), 'Quit puts you back in the room (with Join the fight) and takes your soldier off the others\' map');
  const errs = pages.map((p) => p.errs).flat().concat((await all(() => MO.errors)).flat()); check(!errs.length, 'no script errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close();
  console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
