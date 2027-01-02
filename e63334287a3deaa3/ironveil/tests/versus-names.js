#!/usr/bin/env node
/* WWII Frontline: Crossroads: names and ranks in the lobby, on the table held up in a match and on the last screen are whole, at a computer's sizes, in
   English and Spanish. Run with the site served:

     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/versus-names.js

   One headless browser and ./fakedb.js for the room; the other players are rows written straight into it. SHOTS=<folder> also takes pictures. */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const BASE = process.env.BASE || 'http://localhost:8765', URL = BASE + '/e63334287a3deaa3/warzone/?map=hamlet', DB = require('./fakedb.js')();
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
/* ordinary names, then the longest there can be (14 letters), some of them wide; every rank with a long title is among them */
const PEOPLE = [['Dogwood', 7, 0], ['Alder', 5, 0], ['Hawthorn', 6, 0], ['Juniper', 2, 1], ['Magnolia', 8, 1], ['Birch', 11, 1], ['Rowan', 0, 1]], LONG = ['Christopher W.', 'WWWWWWWWWWWWWW', 'MONTGOMERY 144', 'Bartholomew 14', 'MWMWMWMWMWMWMW', 'Alexandria Mae', 'iiiiiiiiiiiiii'];
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), errs = [];
  /* what is not whole in a list: a name or rank with less room than its words, a rank hidden, anything past the edge of its row, or two rows of text in one */
  const look = (p, q) => p.evaluate((q) => { const wide = (e) => { const r = document.createRange(); r.selectNodeContents(e); return r.getBoundingClientRect(); }, out = { rows: 0, names: [], cut: [], gone: [], out: [] };
    for (const row of document.querySelectorAll(q + ' .mp-r:not(.hd):not(.open)')) { const b = row.getBoundingClientRect(), n = row.querySelector('span:not(.lk-plate)'), k = row.querySelector('.rk-t'); if (!b.width) continue; out.rows++; const w = wide(n), have = n.getBoundingClientRect(); if (w.width > have.width + 0.6) out.names.push([n.textContent, Math.round(w.width), Math.round(have.width)]);
      if (k) { const kw = wide(k), kb = k.getBoundingClientRect(); if (kw.top >= kb.bottom - 1) out.gone.push(n.textContent + ', ' + k.textContent); else if (kw.width > kb.width + 0.6) out.cut.push([k.textContent, Math.round(kw.width), Math.round(kb.width)]); }
      let end = b.left; for (const e of row.children) { const r = e.getBoundingClientRect(); if (r.right > b.right + 0.6 || r.left < end - 0.6) out.out.push(n.textContent + ' ' + e.className); end = r.right; } if (b.height > 40) out.out.push(n.textContent + ' is ' + Math.round(b.height) + ' high'); }
    return out; }, q);
  const said = (o, n, name, all) => { check(o.rows >= n && !o.names.length, name + ': every name is whole', o); check(!o.cut.length && !o.out.length, name + ': no rank is cut off, nothing runs into anything else', [o.cut, o.out]); if (all) check(!o.gone.length, name + ': and every rank is there', o.gone); };
  const shot = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/names-' + n + '.png', timeout: 90000 }); };
  console.log('WWII Frontline: Crossroads, whole names and ranks');
  for (const lang of ['', 'es']) { const p = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 1440, height: 900 } })).newPage(), say = lang || 'en', room = lang ? '7422' : '7421'; p.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 200))); await DB.attach(p);
    await p.addInitScript(require('./online.js')); await p.addInitScript(([db, lang]) => { try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); if (lang) localStorage.setItem('lang:v1', lang); localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0 }, missions: {}, hintsSeen: {}, seen: {} })); } catch (e) {}
      const auth = { currentUser: { uid: 'ua' }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() };
      window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, [DB.script, lang]);
    await p.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(URL); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 }); await p.evaluate(() => { MO.R.render = () => {}; MO.mp._.TV.afk = 1e9; MO.mp._.TV.here = 1e9; const R = MO.mp.record, o = R.read(); o.p = R.RANKS[2][0]; R.write(o); /* Private First Class: a long title that a new player soon has */ });
    await p.fill('#mp-name', 'Parker'); await p.fill('#mp-code', room); await p.click('#mp-go'); await p.waitForFunction(() => MO.mp.state === 'lobby', null, { timeout: 60000 });
    const fill = async (names, rid) => { DB.write(PEOPLE.map(([n, rk, tm], i) => ['rooms/mo-' + room + '/players/v' + i, Object.assign({ n: names ? names[i] : n, j: Date.now() + i, tm: tm, sz: 4, bt: 1, hv: 1, mp: 'hamlet', rk: rk, ts: Date.now() }, rid ? { rid: rid, k: 12 + i, d: 10 + i } : {})])); const last = names ? names[6] : 'Rowan'; await p.waitForFunction((l) => [...MO.mp._.others.values()].some((o) => o.n === l), last, { timeout: 20000 }); };
    const sizes = async (q, n, what, all) => { for (const [w, h] of [[1440, 900], [1366, 768], [1024, 700]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(350); said(await look(p, q), n, say + ', ' + what + ', ' + w + ' by ' + h, all && w > 1024); if (w === 1440) await shot(p, say + '-' + what.replace(/\W+/g, '-')); } };
    await fill(); await p.waitForFunction(() => document.querySelectorAll('#mp-room .rk-t').length === 8, null, { timeout: 20000 }).catch(() => {}); await sizes('#mp-room', 8, 'lobby', true); await fill(LONG); await p.waitForTimeout(500); await sizes('#mp-room', 8, 'lobby, longest names', false);
    DB.write(PEOPLE.map((r, i) => ['rooms/mo-' + room + '/players/v' + i, null])); await p.waitForFunction(() => ![...document.querySelectorAll('#mp-room .mp-r span')].some((e) => /WWWW/.test(e.textContent)), null, { timeout: 20000 });
    await p.click('#mp-start'); await p.waitForFunction(() => MO.mp.state === 'match' && MO.mission.state === 'play', null, { timeout: 90000 }); const rid = await p.evaluate(() => { MO.mp.bots.hold = true; MO.player.god = true; return MO.mp._.round().id; });
    await fill(null, rid); await p.keyboard.down('Tab'); await p.waitForFunction(() => document.getElementById('mp-board').classList.contains('on') && document.querySelectorAll('#mp-board .rk-t').length >= 8, null, { timeout: 20000 }).catch(() => {}); await sizes('#mp-board', 8, 'table in the match', true); await p.keyboard.up('Tab');
    await p.evaluate(() => { MO.mp.me.k = 9; const c = MO.mp._.sc(); c[MO.mp.me.tm] = 30; }); await p.waitForFunction(() => MO.mp.state === 'over', null, { timeout: 60000 }); await p.waitForTimeout(900); await sizes('#mp-ob', 8, 'last screen', true);
    await p.context().close(); }
  check(!errs.length, 'no errors on the page', errs); await browser.close(); console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('FAIL', e); process.exit(1); });
