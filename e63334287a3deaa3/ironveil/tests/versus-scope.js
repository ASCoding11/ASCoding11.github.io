/* WWII Frontline: Crossroads: the scoped rifle, on a stand-in database (fakedb.js): choosing it in the room, what it does to a man, and what another
   player's page will believe of it. SHOTS=<folder> also takes pictures of the room and through the scope.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/versus-scope.js */
const { chromium } = require('playwright');
const URL = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/warzone/?map=crossroads', DB = require('./fakedb.js')(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  const open = async (uid, o) => { o = o || {}; const p = await (await browser.newContext(Object.assign({ serviceWorkers: 'block', viewport: { width: 1366, height: 768 } }, o.ctx))).newPage(); p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 300))); await DB.attach(p);
    await p.addInitScript(require('./online.js')); await p.addInitScript(([uid, db, lang]) => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); if (lang) localStorage.setItem('lang:v1', lang); if (!localStorage.getItem('ironveil:save')) localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low' } })); } catch (e) {}
      const auth = { currentUser: { uid: uid }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() }; window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, [uid, DB.script, o.lang || '']);
    await p.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(URL); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await sleep(400);
    await p.evaluate((n) => { document.getElementById('mp-name').value = n; document.getElementById('mp-go').click(); }, 'Alder'); await p.waitForFunction(() => MO.mp.state === 'lobby', null, { timeout: 30000 }); await sleep(600); return p; };
  const match = async (p) => { await p.evaluate(() => document.getElementById('mp-start').click()); await p.waitForFunction(() => MO.mp.state === 'match' && MO.mission.state === 'play', null, { timeout: 90000 }); };
  const guns = (p) => p.evaluate(() => { const W = MO.weapon; return [W.name, W.other].join('|'); });
  const SHOT = (p, n) => (process.env.SHOTS ? p.screenshot({ path: process.env.SHOTS + '/sc-' + n + '.png', timeout: 90000 }) : 0);
  console.log('WWII Frontline: Crossroads, the scoped rifle');
  const a = await open('ua');
  check(await a.evaluate(() => document.getElementById('mp-r1').getAttribute('aria-pressed')) === 'true', 'the M1 is chosen until you change it');
  await a.click('#mp-r2'); check(await a.evaluate(() => localStorage.getItem('ironveil:mprifle') === 'scope' && document.getElementById('mp-r2').classList.contains('sel') && !document.getElementById('mp-r1').classList.contains('sel')), 'a press chooses the scoped one, and it is kept'); await SHOT(a, 'room-pc');
  await match(a); const g = await guns(a); check(/THOMPSON\|.*SNIPER/.test(g), 'you come in with the Thompson and the scoped rifle', g);
  // --- what it does to a man: the rules as the page that judges applies them
  const r = await a.evaluate(async () => { const _ = MO.mp._, me = MO.mp.me, W = MO.weapon, out = {}, wait = (ms) => new Promise((r) => setTimeout(r, ms)); MO.player.damage = () => {};
    const foe = [..._.bots.values()].find((b) => b.tm !== me.tm && b.pup && b.pup.alive), hurt = MO.mp.bots.hurt; let took = []; MO.mp.bots.hurt = (u, d, by, how) => { if (by === 'ua' || by === MO.mp.me.uid || u === foe.pup.net.uid) took.push([d, how]); };
    const hit = (dmg, head, zone, gun) => { took = []; foe.pup.hit(dmg, head, 0, 1, false, { zone: zone, gun: gun, fx: true }); return took[0]; };
    out.m1 = hit(85, false, 'chest', 'smg'); W.swap ? W.swap() : 0; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyQ', key: 'q' })); for (let i = 0; i < 80 && !W.scope; i++) await wait(100); out.scope = W.scope;
    out.chest = hit(150, false, 'chest', 'rifle'); out.leg = hit(150, false, 'leg', 'rifle'); out.arm = hit(150, false, 'arm', 'rifle'); out.head = hit(999, true, 'head', 'rifle'); out.butt = (() => { took = []; foe.pup.hit(90, false, 0, 1, false, { kind: 'melee', zone: 'chest', gun: 'rifle', fx: true }); return took[0]; })(); MO.mp.bots.hurt = hurt; return out; });
  check(r.scope === 4, 'Q brings up the scoped rifle', r.scope);
  check(r.m1 && r.m1[0] === 26 && r.chest && r.chest[0] >= 100 && r.chest[1] === 'rifle' && r.head[0] === 200 && r.head[1] === 'head', 'the chest or the head brings a man down with one round', r);
  check(r.leg[0] === 90 && r.arm[0] === 90, 'an arm or a leg does not', r); check(r.butt && r.butt[0] === 90 && r.butt[1] === 'melee', 'the butt of it is a butt like any other', r.butt);
  // --- through it
  await a.mouse.move(600, 300); await a.mouse.down({ button: 'right' }); await sleep(3500); await SHOT(a, 'view'); await a.mouse.up({ button: 'right' });
  // --- an M1 in the hands still does what it did, and the choice comes back with the player
  await a.reload(); await a.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await a.evaluate(() => document.getElementById('mp-go').click()); await a.waitForFunction(() => MO.mp.state === 'lobby', null, { timeout: 30000 }); await sleep(500);
  check(await a.evaluate(() => document.getElementById('mp-r2').classList.contains('sel')), 'opened again, it is still your choice'); await a.click('#mp-r1'); await match(a); check(/M1 RIFLE/.test(await guns(a)), 'and the M1 is a press away', await guns(a)); await a.context().close();
  for (const [name, w, h] of [['up', 390, 844], ['side', 844, 390]]) for (const lang of ['en', 'es']) { const p = await open('u' + name + lang, { lang: lang, ctx: { viewport: { width: w, height: h }, hasTouch: true, isMobile: true } });
    const f = await p.evaluate(() => { const q = (id) => document.getElementById(id).getBoundingClientRect(), c = document.querySelector('#mp-lobby .card').getBoundingClientRect(), a = q('mp-r1'), b = q('mp-r2'), s = q('mp-start'), h = document.querySelector('#mp-lobby .card h2'), g = document.createRange(); g.selectNodeContents(h); const l = document.querySelector('.mp-gun').getBoundingClientRect(), t = g.getBoundingClientRect(); return { in: a.left >= c.left && b.right <= c.right && Math.abs(a.top - b.top) < 2, start: s.bottom <= c.bottom, title: l.top >= t.bottom - 1 || l.left > t.right, tall: Math.round(a.height), t: document.querySelector('.mp-gun').innerText }; });
    check(f.in && f.start && f.title && f.tall >= 28 && (lang === 'en' ? /rifle/i : /fusil/i).test(f.t), name + ', ' + lang + ': both fit side by side, and Start is still on the screen', f); await SHOT(p, 'room-' + name + '-' + lang); await p.context().close(); }
  check(!errs.length, 'no script errors', errs.slice(0, 3)); await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('Error: ' + (e && e.stack || e)); process.exit(1); });
