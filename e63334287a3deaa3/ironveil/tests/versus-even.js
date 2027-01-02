/* WWII Frontline: Crossroads: after a one-sided match. Three browsers in one room on a stand-in database (fakedb.js): the host is offered
   even sides and must press for it, Start moves the right player and tells him, a close match offers nothing; the losing side gets one
   tip, only for what happened to that player, and the winning side none.
     BASE=http://localhost:8000 node e63334287a3deaa3/ironveil/tests/versus-even.js */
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
  console.log('WWII Frontline: Crossroads, evening the sides, and the tip');

  const vis = (p, id) => p.evaluate((id) => { const e = document.getElementById(id); return !!e && e.offsetParent !== null; }, id), text = (p, id) => p.evaluate((id) => document.getElementById(id).textContent, id);
  const finish = async (s) => { for (const p of pages) await p.evaluate((s) => { const c = MO.mp._.sc(); c[0] = s[0]; c[1] = s[1]; }, s); for (const p of pages) await until(p, () => MO.mp.state === 'over', 20000); await sleep(500); };
  const did = async (o) => { for (const p of pages) await p.evaluate(([k, d]) => { MO.mp.me.k = k; MO.mp.me.d = d; }, o[p.uid]); await sleep(900); };

  // --- the start places: enough of them, and no two sides that can see each other
  const st = await a.evaluate(() => [MO.mp._.SP, MO.mp._.NEAR].map((S) => { let see = 0, all = 0; for (const p of S[0]) for (const q of S[1]) { all++; if (MO.phys.los(p.x, 1.65, p.z, q.x, 1.2, q.z)) see++; } return [Math.min(S[0].length, S[1].length), see, all]; })); check(st.every((q) => q[0] >= 6 && q[1] <= q[2] * 0.005), 'no start where the two sides see each other', st);

  // --- Alder and Cedar against Birch: a walkover
  await enter(a, '7001'); await sleep(300); await enter(b, '7001'); await sleep(300); await enter(c, '7001'); await sleep(300); check((await Promise.all(pages.map((p) => p.evaluate(() => MO.mp.me.tm)))).join() === '0,1,0', 'two against one'); check(!(await vis(a, 'mp-even')), 'before any match, nothing is offered');
  // which end each page puts the first side at, and whether each player stands at his own (the first end is z > 0)
  const ends = async () => { const r = await Promise.all(pages.map((p) => p.evaluate(() => { const e = MO.mp._.endOf(MO.mp.me.tm); return [MO.mp._.endOf(0), (MO.player.pos.z > 0 ? 0 : 1) === e]; }))); return r.every((q) => q[0] === r[0][0] && q[1]) ? r[0][0] : JSON.stringify(r); };
  await go(a, 'mp-start'); for (const p of pages) await inPlay(p); const end1 = await ends(); check(end1 === 0 || end1 === 1, 'every page agrees who has which end, and each player starts at his', end1); await did({ ua: [14, 1], ub: [2, 20], uc: [6, 1] });
  await b.evaluate(() => MO.mp._.setFalls([1, 1, 1, 0, 0].map((r) => ({ reload: false, run: !!r, far: false, open: false, nade: false })), 1)); await a.evaluate(() => MO.mp._.setFalls([1, 1, 1].map(() => ({ run: true })), 0)); await finish([20, 2]);
  check(await vis(b, 'mp-tip') && /running 3 of the 5/.test(await text(b, 'mp-tip')), 'the losing side gets a tip about how he fell', await text(b, 'mp-tip')); check(!(await vis(a, 'mp-tip')), 'the winning side gets none');
  if (process.env.SHOTS) { await b.setViewportSize({ width: 844, height: 390 }); await sleep(400); await b.screenshot({ path: process.env.SHOTS + '/tip.png', timeout: 90000 }); }
  for (const p of pages) await go(p, 'mp-back'); await until(a, () => MO.mp.state === 'lobby'); await sleep(1500);
  check(await vis(a, 'mp-even') && !(await vis(b, 'mp-even')) && /one-sided/.test(await text(a, 'mp-wait')), 'the host, and only the host, is offered even sides');
  await go(a, 'mp-even'); await sleep(200); check(/Cedar/.test(await text(a, 'mp-wait')) && !/Alder|Birch/.test(await text(a, 'mp-wait')), 'pressed, it names who would change sides', await text(a, 'mp-wait')); check((await c.evaluate(() => MO.mp.me.tm)) === 0, 'and nobody has moved yet');
  if (process.env.SHOTS) { await a.setViewportSize({ width: 390, height: 844 }); await sleep(400); await a.screenshot({ path: process.env.SHOTS + '/even.png', timeout: 90000 }); }
  await go(a, 'mp-start'); for (const p of pages) await inPlay(p); check((await Promise.all(pages.map((p) => p.evaluate(() => MO.mp.me.tm)))).join() === '0,1,1' && await a.evaluate(() => [...MO.mp._.others.values()].every((o) => o.tm === 1)), 'Start moves that player, on every page'); const end2 = await ends(); check(end2 === 1 - end1, 'the sides change ends for the next match', [end1, end2]);
  await sleep(1500); const mk = await c.evaluate(() => [...MO.mp._.others.values()].map((o) => [o.tm === MO.mp.me.tm, o.pup ? o.pup.marks.length : 0, o.pup ? [...new Set(o.pup.marks.map((m) => Math.sign(m.material.color.r - m.material.color.b)))].join('/') : 0, ((m) => { if (!m || !m.parent || m.parent !== o.pup.b.head) return 'none'; m.geometry.computeBoundingBox(); const q = m.geometry.boundingBox, x = q.max.x - q.min.x, y = q.max.y - q.min.y, z = q.max.z - q.min.z; return x < 0.08 && y > 0.05 && z > 0.2 ? 'over' : x > 0.25 && y < 0.08 && z > 0.25 ? 'round' : 'other'; })(o.pup && o.pup.marks[2])].join(':')).sort().join()); check(mk === 'false:3:1:over,true:3:-1:round', 'the other side wears orange on both arms and over the helmet, your own blue on the arms and round the helmet', mk);
  check(await until(c, () => /evened/.test(document.getElementById('hud').textContent), 9000), 'who is told so in the match');

  // --- a close match, and the sums by themselves
  await finish([20, 17]); for (const p of pages) await go(p, 'mp-back'); await sleep(1500); check(!(await vis(a, 'mp-even')), 'after a close match nothing is offered');
  const sum = await a.evaluate(() => { const E = MO.mp._, r = (t) => t.map((q, i) => ({ uid: 'p' + i, tm: q, j: i })); const o = []; E.setLast({ p0: 10, p1: 9, p2: 1, p3: 0 }); o.push(E.evenOut(r([0, 0, 1, 1])).length); o.push(E.evenOut(r([0, 1, 1, 0])).length); o.push(E.evenOut(r([0, 1])).length); E.setLast(null); o.push(E.evenOut(r([0, 0, 1, 1])).length); return o; }); check(sum.join() === '2,0,0,0', 'two against two: one from each side changes; even sides, a pair, or no match before: nobody', sum);
  const tips = await a.evaluate(() => { const E = MO.mp._, f = (n, k) => Array.from({ length: n }, () => ({ [k]: true })), none = (n) => Array.from({ length: n }, () => ({})); const go = (x, t) => { E.setFalls(x, t); return E.tip(); }; return [go(f(1, 'open'), 1), go(f(2, 'open').concat(none(4)), 1), go(none(3), 0), go(none(3), 1), go([], 0)]; }); check(tips[0] === '' && tips[1] === '' && /no grenades/.test(tips[2]) && tips[3] === '' && tips[4] === '', 'no tip for what hardly happened', tips);
  const errs = pages.map((p) => p.errs).flat().concat((await Promise.all(pages.map((p) => p.evaluate(() => MO.errors)))).flat()); check(!errs.length, 'no script errors', errs.slice(0, 3));
  await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
