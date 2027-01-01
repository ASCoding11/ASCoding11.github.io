/* WWII Frontline: Warzone: your record, rank and the day's challenges (js/record.js), on a stand-in database (fakedb.js): one player against the
   computer's soldiers. SHOTS=<folder> also takes pictures at a computer's size and a phone's both ways, in English and Spanish.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/versus-record.js */
const { chromium } = require('playwright');
const URL = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/warzone/?map=hamlet', DB = require('./fakedb.js')(), sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  const open = async (uid, o) => { const p = await (await browser.newContext(Object.assign({ viewport: { width: 1366, height: 768 } }, o && o.ctx))).newPage(); p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 300))); await DB.attach(p);
    await p.addInitScript(require('./online.js')); await p.addInitScript(([uid, db, lang, rec]) => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); if (lang) localStorage.setItem('lang:v1', lang); if (rec && !localStorage.getItem('ironveil:mprecord')) localStorage.setItem('ironveil:mprecord', rec); if (!localStorage.getItem('ironveil:save')) localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0 }, missions: {}, hintsSeen: {}, seen: {} })); } catch (e) {}
      const auth = { currentUser: { uid: uid }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() }; window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, [uid, DB.script, o && o.lang, o && o.rec]);
    await p.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(URL); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await sleep(500); return p; };
  const txt = (p, id) => p.evaluate((id) => document.getElementById(id).innerText, id), rec = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('ironveil:mprecord') || 'null'));
  const over = async (p) => { await p.evaluate(() => { MO.mp._.TV.time = 0; }); await p.waitForFunction(() => MO.mp.state === 'over', null, { timeout: 30000 }); };
  const match = async (p) => { await p.evaluate(() => { MO.mp._.TV.time = 480; document.getElementById('mp-start').click(); }); await p.waitForFunction(() => MO.mp.state === 'match' && MO.mission.state === 'play', null, { timeout: 60000 }); await p.evaluate(() => { MO.mp.bots.hold = true; MO.player.god = true; }); };
  console.log('WWII Frontline: Warzone, the record');
  const a = await open('ua');
  check(/Recruit/i.test(await txt(a, 'mp-rc')) && /300 points to Private/.test(await txt(a, 'mp-rc')) && /Finish a match to start/.test(await txt(a, 'mp-rc')) && await rec(a) === null, 'a new player: Recruit, what the next rank takes, and nothing saved yet', await txt(a, 'mp-rc'));
  // --- the challenges: three a day, the same for everyone, changing, and every one comes up
  const t = await a.evaluate(() => { const R = MO.mp.record, seen = new Set(); let same = 0, p = ''; for (let i = 0; i < 60; i++) { const d = new Date(Date.UTC(2026, 11, 23 + i)), l = R.tasks(d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate()).map((q) => q[0]); l.forEach((q) => seen.add(q)); if (l.join() === p) same++; p = l.join(); } return [seen.size, R.POOL.flat().length, same]; });
  check(t[0] === t[1] && !t[2], 'over sixty days every challenge comes up, and no day repeats the one before', t);
  // --- a match: three down in one life, a fall, one more, and it ends
  await a.evaluate(() => { document.getElementById('mp-name').value = 'Alder'; document.getElementById('mp-go').click(); }); await a.waitForFunction(() => MO.mp.state === 'lobby'); await match(a);
  await a.evaluate(() => { const R = MO.mp.record; R.down('smg'); R.down('head'); R.down('grenade'); R.fell(); R.down('rifle'); MO.mp.me.k = 4; MO.mp.me.d = 1; MO.mp._.sc()[MO.mp.me.tm] = 4; }); const mid = await rec(a);
  check(mid.k === 4 && mid.r === 3 && mid.m === 0, 'men down are kept as they fall, and the best run is the most in one life', mid);
  await over(a); await sleep(300); const o = await rec(a), got = await a.evaluate((o) => MO.mp.record.tasks(o.day).filter((q, i) => o.c[i] >= q[1]).length, o);
  check(o.m === 1 && o.w === 1 && o.d === 1 && o.p === 240 + 150 * got, 'the match: a win, 100 + 100 + 10 for each man down, and 150 for each challenge (' + got + ' done): ' + o.p, o);
  const r2 = await txt(a, 'mp-rc2'); check(r2.indexOf('+' + o.p + ' points') >= 0 && (o.p < 300 || /Promoted to Private/i.test(r2)), 'the last screen says what it was worth', r2);
  // --- leaving early, sitting it out, and ending twice
  await a.evaluate(() => document.getElementById('mp-back').click()); await sleep(1500); await match(a); await over(a); check((await rec(a)).m === 1 && await a.evaluate(() => { const e = document.getElementById('mp-rc2'); return !e.hidden && /count/.test(e.textContent) && !/\+\d/.test(e.textContent); }), 'a match in which you did nothing adds nothing, and the last screen says that it does not count', [await rec(a), await txt(a, 'mp-rc2')]);
  await a.evaluate(() => { MO.mp.record.finish({ k: 9, d: 0, won: true, map: 'hamlet', real: true }); }); check((await rec(a)).m === 1, 'the same match cannot count twice');
  await a.evaluate(() => { const R = MO.mp.record; R.start(); R.finish({ k: 5, d: 1, won: true, map: 'hamlet', real: false }); }); check((await rec(a)).m === 1, 'practice alone adds no match');
  // --- another day, a broken save, the ladder
  const n = await a.evaluate(() => { const R = MO.mp.record, K = 'ironveil:mprecord'; R.now = Date.now() + 864e5; const x = R.read().c.join(); delete R.now; const keep = localStorage.getItem(K); const bad = ['{', '[]', '7', '{"p":"x","m":-4,"c":3,"day":5}', '{"v":1,"p":1e99}'].map((s) => { localStorage.setItem(K, s); const q = R.read(); R.draw(document.getElementById('mp-rc')); return [q.p, q.m, q.c.join('')].join('/'); }); localStorage.setItem(K, keep); return [x, bad.join(' ')]; });
  check(n[0] === '0,0,0' && n[1] === '0/0/000 0/0/000 0/0/000 0/0/000 10000000/0/000', 'the next day starts three new ones at nought, and a damaged save still opens', n);
  const l = await a.evaluate(() => { const R = MO.mp.record; return [R.RANKS.every((q, i) => R.rank(q[0]) === i && (!i || (q[0] > R.RANKS[i - 1][0] && R.rank(q[0] - 1) === i - 1))), R.RANKS.length]; }); check(l[0], 'twelve ranks, each further off than the last', l);
  await a.reload(); await a.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await sleep(500); check(/Matches: 1\. Won: 1\./.test(await txt(a, 'mp-rc')), 'opened again, the record is still there', await txt(a, 'mp-rc')); await a.context().close();
  // --- it fits, in both languages
  const day = new Date(), REC = JSON.stringify({ v: 1, m: 41, w: 23, k: 312, d: 280, r: 9, p: 6950, day: day.getFullYear() + '-' + (day.getMonth() + 1) + '-' + day.getDate(), c: [1, 6, 0] });
  for (const [name, w, h, touch] of [['pc', 1366, 768, 0], ['up', 390, 844, 1], ['side', 844, 390, 1]]) for (const lang of ['en', 'es']) {
    const p = await open('u' + name + lang, { lang: lang, rec: REC, ctx: { viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch } });
    const f = await p.evaluate(() => { const b = document.getElementById('mp-rc').getBoundingClientRect(), g = document.getElementById('mp-go').getBoundingClientRect(), wide = [...document.querySelectorAll('#mp-rc *')].filter((e) => e.scrollWidth > e.clientWidth + 1 || e.getBoundingClientRect().right > innerWidth).length; return { go: g.bottom <= innerHeight && g.top >= 0, wide: wide, t: document.getElementById('mp-rc').innerText.replace(/\n/g, ' | ') }; });
    check(f.go && !f.wide && (lang === 'en' ? /Staff Sergeant/i : /Sargento primero/i).test(f.t) && (lang === 'en' || !/Finish|Bring|Win a|points|Today/.test(f.t)), name + ', ' + lang + ': nothing runs over, and the way in is on the screen', f);
    if (process.env.SHOTS) { await p.screenshot({ path: process.env.SHOTS + '/rc-' + name + '-' + lang + '.png', timeout: 90000 }); await p.evaluate(() => { const R = MO.mp.record; R.start(); for (let i = 0; i < 15; i++) R.down('head'); R.finish({ k: 15, d: 2, won: true, map: 'hamlet', real: true }); R.results(document.getElementById('mp-rc2')); document.getElementById('mp-oh').textContent = MO.T('Victory'); document.querySelectorAll('.screen').forEach((e) => e.classList.toggle('on', e.id === 'mp-over')); }); await sleep(400); await p.screenshot({ path: process.env.SHOTS + '/rd-' + name + '-' + lang + '.png', timeout: 90000 }); }
    await p.context().close(); }
  check(!errs.length, 'no script errors', errs.slice(0, 3)); await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('Error: ' + (e && e.stack || e)); process.exit(1); });
