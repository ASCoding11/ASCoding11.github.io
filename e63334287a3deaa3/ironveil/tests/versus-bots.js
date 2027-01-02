#!/usr/bin/env node
/* WWII Frontline: Crossroads: the computer soldiers that fill the sides (js/bots.js). Run from the repo root with the site served:

     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/versus-bots.js

   Two headless browsers and ./fakedb.js for the room. A player alone starts a match of four against four and has seven bots in it; they walk,
   fight and score by themselves; his rounds, butt and grenades bring them down and theirs him; a friend who comes in takes a bot's place, sees the
   same bots in the same places and can hurt them; when the page that runs them closes, the other carries on with the same score; nobody takes a
   bot for a player (host, judge, the room's list, the looks' counts); and with bots off everything is as it was. */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const BASE = process.env.BASE || 'http://localhost:8765', URL = BASE + '/e63334287a3deaa3/warzone/', DB = require('./fakedb.js')(), MAP = process.env.MAP || 'hamlet';      // (MAP=crossroads runs it on the day map)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0; const check = (ok, what) => { console.log((ok ? '  ok   ' : '  FAIL ') + what); if (!ok) failed++; };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const seat = async (uid, name, hash) => {
    const p = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 240, height: 150 } })).newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e.message || e))); await DB.attach(p);
    await p.addInitScript(require('./online.js')); await p.addInitScript(([uid, db]) => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0 }, missions: {}, hintsSeen: {}, seen: {} })); } catch (e) {}
      const auth = { currentUser: { uid: uid }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() };
      window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, [uid, DB.script]);
    await p.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(URL + '?map=' + MAP + (hash || '')); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await p.evaluate(() => { MO.R.render = () => {}; MO.mp._.TV.afk = 1e9; });
    await p.fill('#mp-name', name); return p; };
  const into = async (p) => { await p.click('#mp-go'); await p.waitForFunction(() => MO.mp.state === 'lobby', null, { timeout: 60000 }); };
  const play = (p) => p.waitForFunction(() => MO.mp.state === 'match' && MO.mission.state === 'play', null, { timeout: 60000 });
  const text = (p, id) => p.evaluate((id) => document.getElementById(id).textContent, id);
  /* stop their thinking: each stands where he is, sees nobody, and one who is down stays down */
  const still = (p) => p.evaluate(() => { MO.mp.bots.hold = true; for (const b of MO.mp.bots.list) { b.lookT = b.wait = b.pathT = b.backT = 1e9; b.foe = ''; b.path = [{ x: b.x, z: b.z }]; b.safeT = 0; } });

  console.log('WWII Frontline: Crossroads, the computer soldiers');
  const a = await seat('ua', 'Alder'); await into(a); await sleep(500);
  check(await a.evaluate(() => [0, 1, 2, 3].map((i) => document.getElementById('mp-bt' + i)).filter((b) => !b.hidden && b.classList.contains('sel')).map((b) => b.textContent).join()) === 'Easy' && await a.evaluate(() => [...document.querySelectorAll('.mp-r.open')].filter((e) => e.textContent === 'Bot').length === 7), 'a new room of four against four: seven places read Bot');
  check(await a.evaluate(() => [0, 1].map((t) => [...document.querySelectorAll('#mp-t' + t + ' .mp-r.open')].map((e) => e.dataset.n || '').join('')).join() === '× 3,× 4'), 'and a small screen, which has room for one row of them a side, says how many');
  await a.click('#mp-start'); await play(a); await sleep(3500);
  const s0 = await a.evaluate(() => ({ n: [...MO.mp._.bots.values()].map((o) => o.tm), foes: MO.enemies.list.filter((s) => s.net).length, mates: MO.squad.list.length, prac: MO.mp.prac.on, lim: MO.mp._.round().lim, at: MO.mp.bots.list.map((b) => [b.x, b.z]) }));
  check(s0.n.filter((t) => t === 0).length === 3 && s0.n.filter((t) => t === 1).length === 4 && s0.foes === 4 && s0.mates === 3 && !s0.prac && s0.lim === 30, 'one player: three bots beside him, four against him, first to 30, and no practice soldiers');
  const h0 = await a.evaluate(async () => { for (let i = 0; i < 40; i++) { const e = document.getElementById('h-hint'); if (e.classList.contains('on')) return e.textContent; await new Promise((r) => setTimeout(r, 100)); } return ''; }); check(/Move/.test(h0), 'the first hint is how to move: ' + h0);
  // a start is moved up to half a metre each way, so a man who comes in beside a wall can stand a step off the walking grid (he isn't stuck: he walks
  // back on): only a man off it anywhere else has gone through something
  const off = () => a.evaluate(() => { const A = [].concat(...MO.mp._.SP, ...MO.mp._.NEAR); return MO.mp.bots.list.filter((b) => b.up && !MO.phys.walkable(b.x, b.z) && !A.some((p) => Math.hypot(p.x - b.x, p.z - b.z) < 1)).map((b) => b.x.toFixed(1) + '/' + b.z.toFixed(1)); });
  await sleep(5000); const s1 = await a.evaluate(() => ({ at: MO.mp.bots.list.map((b) => [b.x, b.z]) })); s1.off = await off();
  check(!s1.off.length && s1.at.filter((q, i) => Math.hypot(q[0] - s0.at[i][0], q[1] - s0.at[i][1]) > 8).length >= 6, 'they set off, and stay on ground a man can walk on');
  await a.evaluate(() => { window.__god = setInterval(() => { MO.player.hp = 100; }, 30); }); let sc = [0, 0]; const bad = [];
  for (let i = 0; i < 60 && sc[0] + sc[1] < 5; i++) { await sleep(2000); sc = await a.evaluate(() => MO.mp._.sc().slice()); bad.push(...await off()); }
  check(sc[0] + sc[1] >= 5, 'left to themselves they fight and score: ' + sc.join('-')); check(!bad.length, 'and nobody walks through a wall ' + bad.join(' ')); await a.evaluate(() => clearInterval(window.__god));

  // --- his rounds, his butt and his grenade
  const hit = async (gun, head, kind, n) => { await a.waitForFunction(() => MO.player.alive, null, { timeout: 20000 }); await still(a); return a.evaluate(async ([gun, head, kind, n]) => { const B = MO.mp.bots, b = B.list.find((q) => q.tm !== MO.mp.me.tm), P = MO.player; b.up = true; b.hp = 100; b.life++; b.x = P.pos.x; b.z = P.pos.z - 3; b.y = 0; b.path = [{ x: b.x, z: b.z }]; await new Promise((r) => setTimeout(r, 900));
    const o = MO.mp._.bots.get(b.uid), k0 = MO.mp.me.k, s0 = MO.mp._.sc()[MO.mp.me.tm], out = []; for (let i = 0; i < n; i++) { if (o.pup) o.pup.hit(kind === 'melee' ? 999 : gun === 'rifle' ? 85 : 26, head, 0, -1, false, { kind: kind, gun: gun, zone: 'chest' }); out.push(Math.round(b.hp)); } return { out: out, k: MO.mp.me.k - k0, s: MO.mp._.sc()[MO.mp.me.tm] - s0, lying: MO.mp._.corpses.some((c) => c.net === o && c.marks.every((m) => !m.visible)) }; }, [gun, head, kind, n]); };
  const h1 = await hit('smg', false, 'shot', 4); check(h1.out.join() === '74,48,22,0' && h1.k === 1 && h1.s === 1 && h1.lying, 'four Thompson rounds bring one down, counted once, and he falls and his bands go out: ' + JSON.stringify(h1));
  const h2 = await hit('rifle', true, 'shot', 1); check(h2.k === 1, 'one rifle round to the head'); const h3 = await hit('', false, 'melee', 1); check(h3.k === 1, 'the rifle butt from behind');
  await still(a); const g = await a.evaluate(async () => { const B = MO.mp.bots, f = B.list.find((q) => q.tm !== MO.mp.me.tm), m = B.list.find((q) => q.tm === MO.mp.me.tm), p = MO.mp._.SP[0][0]; for (const b of [f, m]) { b.up = true; b.hp = 100; b.life++; b.y = 0; b.x = p.x; b.z = p.z; } m.x += 0.8; for (const b of [f, m]) b.path = [{ x: b.x, z: b.z }]; await new Promise((r) => setTimeout(r, 900)); const n = MO.actions.launch(f.x, 0.4, f.z + 1, 0, 0, 0, 0.3, false); n.by = MO.mp.net.uid; for (let i = 0; i < 40 && n.on; i++) await new Promise((r) => setTimeout(r, 100)); await new Promise((r) => setTimeout(r, 200)); return [Math.round(f.hp), Math.round(m.hp)]; });
  check(g[0] < 40 && g[1] === 100, 'his grenade hurts theirs and not his own side: ' + g.join());
  // --- a computer that draws seven frames a second: he walks and fires as fast as on any other
  const slow = await a.evaluate(async () => { const P = MO.player, Ph = MO.phys, I = MO.input, wait = (ms) => new Promise((r) => setTimeout(r, ms)); MO.mp.bots.hold = true; let at = null; for (let t = 0; t < 9000 && !at; t++) { const x = (Math.random() - 0.5) * 100, z = (Math.random() - 0.5) * 100; let ok = true; for (let k = 0; k < 20 && ok; k++) ok = Ph.walkable(x, z - k) && Ph.walkable(x + 0.5, z - k) && Ph.walkable(x - 0.5, z - k); if (ok) at = [x, z]; }
    const hurt = P.damage; P.damage = () => {}; for (let i = 0; i < 100 && !P.alive; i++) await wait(100);      // (shot just before this, he came back at a start place in the middle of it, and "walked" at -33 m/s)
    P.pos.set(at[0], 0, at[1]); P.vel.set(0, 0, 0); P.yaw = 0; P.hp = 100; const up = MO.fx.update; MO.fx.update = function () { const t = performance.now(); while (performance.now() - t < 140); return up.apply(this, arguments); };
    const key = (t) => dispatchEvent(new KeyboardEvent(t, { code: 'KeyW', key: 'w', bubbles: true })), was = I.active; I.active = true; key('keydown'); await wait(900); const f0 = window.__frames, z0 = P.pos.z, t0 = performance.now(); await wait(1500); const s = (performance.now() - t0) / 1000, v = (z0 - P.pos.z) / s, fps = (window.__frames - f0) / s; key('keyup'); MO.fx.update = up; I.active = was; P.damage = hurt; return [fps, v]; });
  check(slow[0] < 12 && slow[1] > 3.2 && slow[1] < 4.4, 'at ' + slow[0].toFixed(0) + ' frames a second he still walks at ' + slow[1].toFixed(1) + ' m/s');
  // --- and theirs him
  await a.waitForFunction(() => MO.player.alive && MO.mp._.dbg().protectT <= 0, null, { timeout: 20000 }); await still(a);
  const t = await a.evaluate(async () => { const B = MO.mp.bots, b = B.list.find((q) => q.tm !== MO.mp.me.tm && q.gun === 0), P = MO.player; P.hp = 100; const d0 = MO.mp.me.d, x = P.pos.x, z = P.pos.z, dir = [[0, -6], [0, 6], [6, 0], [-6, 0]].find((q) => MO.phys.walkable(x + q[0], z + q[1]) && MO.phys.los(x, 1.2, z, x + q[0], 1.6, z + q[1])) || [0, -3];
    b.up = true; b.hp = 100; b.life++; b.x = x + dir[0]; b.z = z + dir[1]; b.yaw = Math.atan2(dir[0], dir[1]); b.y = 0; b.lookT = 0; b.wait = 0; B.hold = false; const t0 = performance.now(); while (P.alive && performance.now() - t0 < 45000) { b.hp = 100; await new Promise((r) => setTimeout(r, 60)); } return { t: (performance.now() - t0) / 1000, d: MO.mp.me.d - d0 }; });
  /* (about 7 s as a rule, but one in twenty takes near 20: 27 of each timed on 25 December 2026, before and after the changes to small teams) */
  await sleep(300); check(t.d === 1 && t.t > 0.9, 'one of theirs who finds him standing 6 m off brings him down, but not at once (' + t.t.toFixed(1) + ' s)'); check(/Bot /.test(await text(a, 'mp-dk')), 'and is named: ' + await text(a, 'mp-dk'));

  // --- a friend comes in
  const c = await seat('ub', 'Birch', await a.evaluate(() => location.hash)); await into(c); await sleep(1500);
  check(await c.evaluate(() => MO.mp.me.tm === 0 && [0, 1, 2, 3].every((i) => document.getElementById('mp-bt' + i).hidden) && [...document.querySelectorAll('.mp-r')].filter((e) => e.closest('#mp-lobby') && !e.classList.contains('open')).length === 2), 'against bots the friend starts on the host\'s side; the room lists two players, and the bots button is the host\'s');
  await c.click('#mp-fight'); await play(c); await sleep(4000);
  const n2 = await a.evaluate(() => MO.mp.bots.list.map((b) => b.tm).sort().join('')), n3 = await c.evaluate(() => [MO.mp.bots.list.length, MO.mp._.bots.size, MO.mp.net.judge(), MO.mp.net.hostId()]);
  check(n2 === '001111' && n3[0] === 0 && n3[1] === 6 && !n3[2] && n3[3] === 'ua', 'he takes a bot\'s place (two beside the two of them, four against), and only the first player\'s page runs them');
  await still(a); await a.evaluate(() => { MO.mp.bots.list.sort((p, q) => p.i - q.i).forEach((b, i) => { b.up = true; b.hp = 100; b.life++; b.y = 0; b.x = -5 + i * 2; b.z = 60; b.path = [{ x: b.x, z: b.z }]; }); }); await sleep(1800);
  const want = await a.evaluate(() => MO.mp.bots.list.map((b) => [b.uid, Math.round(b.x), Math.round(b.z), b.tm !== 0])), seen = await c.evaluate((w) => w.map((q) => { const o = MO.mp._.bots.get(q[0]); return o && o.pup ? [q[0], Math.round(o.pup.x), Math.round(o.pup.z), o.pup.foe] : 0; }), want);
  check(JSON.stringify(seen) === JSON.stringify(want), 'he sees them where they are, on the right sides' + (JSON.stringify(seen) === JSON.stringify(want) ? '' : ' ' + JSON.stringify([want, seen])));
  const near = await c.evaluate(async () => { const P = MO.player, o = [...MO.mp._.bots.values()].find((q) => q.tm !== MO.mp.me.tm); window.__h = setInterval(() => { P.pos.x = o.pup ? o.pup.x : -5; P.pos.z = 66; P.vel.set(0, 0, 0); P.hp = 100; }, 20); await new Promise((r) => setTimeout(r, 1200)); const k0 = MO.mp.me.k; for (let i = 0; i < 4; i++) { if (o.pup) o.pup.hit(26, false, 0, -1, false, { kind: 'shot', gun: 'smg', zone: 'chest' }); await new Promise((r) => setTimeout(r, 120)); } await new Promise((r) => setTimeout(r, 1500)); return MO.mp.me.k - k0; });
  const sa = await a.evaluate(() => MO.mp._.sc().join('-')), sb = await c.evaluate(() => MO.mp._.sc().join('-')); check(near === 1 && sa === sb, 'his rounds bring one down, asked of the page that runs them, and both have the same score: ' + sa + ', ' + sb);
  const own = await c.evaluate(async () => { const o = [...MO.mp._.bots.values()].find((q) => q.tm === MO.mp.me.tm); MO.mp.net.ev({ k: 'h', r: MO.mp._.round().id, to: o.uid, d: 26, hd: 1, gn: 'rifle', kd: '' }); await new Promise((r) => setTimeout(r, 900)); return o.hp; }); check(own === 100, 'a hit on his own side is refused');
  await c.evaluate(() => { MO.mp.net.ev({ k: 'k', r: MO.mp._.round().id, v: 'b1', l: 999, by: 'ub', how: 'head' }); }); await sleep(900); check(await a.evaluate(() => MO.mp._.sc().join('-')) === sa, 'and so is a bot\'s fall told by anyone but that page');

  // --- the page that runs them closes
  await a.close(); await sleep(9000); const s3 = await c.evaluate(() => ({ sc: MO.mp._.sc().join('-'), n: MO.mp.bots.list.length, j: MO.mp.net.judge(), st: MO.mp.state, up: MO.enemies.list.filter((s) => s.net && s.net.bot).length + MO.squad.list.length }));
  const was = sa.split('-').map(Number), is = s3.sc.split('-').map(Number); check(s3.j && s3.st === 'match' && s3.n === 7 && s3.up > 0 && is[0] >= was[0] && is[1] >= was[1], 'the first player goes: the other\'s page runs them, seven now, and the score stands (' + sa + ', then ' + s3.sc + ')');
  const finish = async (L) => { for (const p of L) await p.evaluate(() => { clearInterval(window.__h); MO.mp._.TV.time = 0.001; }); for (const p of L) await p.waitForFunction(() => MO.mp.state === 'over', null, { timeout: 30000 }); };
  /* a side with a tenth of the limit to go is said once, its number is underlined, and both go again with the score */
  const nearly = await c.evaluate(async () => {
    const sc = MO.mp._.sc(), was = sc.slice(), L = +MO.mp._.round().lim, me = MO.mp.me.tm, msg = document.getElementById('h-msg'), nap = (ms) => new Promise((r) => setTimeout(r, ms)), out = [];
    const put = async (t, v) => { sc[0] = sc[1] = 0; sc[t] = v; msg.textContent = ''; await nap(500); const o = [msg.textContent, document.querySelectorAll('#mp-score .f.nr').length, document.querySelectorAll('#mp-score .e.nr').length]; msg.textContent = ''; await nap(300); o.push(msg.textContent); out.push(o.join('|')); };
    await put(me, L - 5); await put(me, L - 3); await put(1 - me, L - 3); sc[0] = was[0]; sc[1] = was[1]; await nap(300); out.push(document.querySelectorAll('#mp-score .nr').length); return { L, out };
  });
  check(nearly.L === 30 && nearly.out.join(', ') === '|0|0|, You are close to winning|1|0|, They are close to winning|0|1|, 0', 'a side close to winning is said once, and its number is underlined', nearly);
  /* the last minute is said once as it begins, with the clock red until the end, and the result says that time ran out */
  const clock = () => c.evaluate(() => { const k = document.getElementById('h-clock'); return { t: k.textContent, col: getComputedStyle(k).color, say: document.getElementById('h-msg').textContent }; }), end = (n) => c.evaluate((n) => { MO.mp._.TV.time = (Date.now() - MO.mp._.round().t0) / 1000 + n; }, n);
  await end(75); await sleep(400); const early = await clock(); await end(61.5); await c.waitForFunction(() => /^0:5/.test(document.getElementById('h-clock').textContent), null, { timeout: 30000 }).catch(() => {}); const last = await clock();
  check(early.say !== 'One minute left' && last.say === 'One minute left' && last.col !== early.col, 'the last minute is said as it begins, and the clock turns red', { early, last });
  await finish([c]); check(await c.evaluate(() => !MO.mp.bots.list.length && document.querySelectorAll('#mp-ob .mp-r').length >= 9), 'the last screen has everyone in the table, and they stop'); const res = await text(c, 'mp-ol'); check(/^Time ran out\. \S/.test(res), 'and says that time ran out', res); await c.evaluate(() => { MO.mp._.TV.time = 480; });
  // --- friends together, and bots off
  await c.click('#mp-back'); await sleep(1200); const d = await seat('ud', 'Doe', await c.evaluate(() => location.hash)); await into(d); await sleep(1200); if (await d.evaluate(() => MO.mp.me.tm) !== await c.evaluate(() => MO.mp.me.tm)) { await d.click('#mp-swap'); await sleep(1500); }
  check(/together/.test(await text(c, 'mp-wait')), 'two on one side: the host is told they fight the bots together'); await c.click('#mp-start'); await play(c); await play(d); await sleep(3500);
  const side = await c.evaluate(() => MO.mp.me.tm); check(await c.evaluate(() => MO.mp.bots.list.map((b) => b.tm).sort().join('')) === (side ? '000011' : '001111') && await d.evaluate(() => MO.mp.me.tm) === side, 'nobody is moved over: two and two bots against four');
  await finish([c, d]); for (const p of [c, d]) { await p.evaluate(() => { MO.mp._.TV.time = 480; }); await p.click('#mp-back'); } await sleep(1500);
  await c.click('#mp-bt0'); await sleep(1500); check(await c.evaluate(() => document.getElementById('mp-bt0').classList.contains('sel')) && await text(d, 'mp-bt-l') === 'Bots: Off' && await d.evaluate(() => document.querySelector('#mp-lobby .mp-r.open').textContent) === 'Open', 'the host turns them off, and the other page shows it');
  await c.click('#mp-start'); await play(c); await sleep(2500); check(await c.evaluate(() => !MO.mp.bots.list.length && !MO.mp._.round().bt) && await d.evaluate(() => !MO.mp._.bots.size), 'and the next match has none');
  const errs = [c, d].map((p) => p.errs).flat().concat(await c.evaluate(() => MO.errors), await d.evaluate(() => MO.errors)); check(!errs.length, 'no script errors' + (errs.length ? ': ' + errs.slice(0, 3).join(' | ') : ''));
  await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('Error: ' + (e && e.stack || e)); process.exit(1); });
