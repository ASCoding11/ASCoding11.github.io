// The three tycoon games on small phones and through an interruption, in a real browser (needs Playwright):
//   node e63334287a3deaa3/tycoon-phone-test.js [heartwood|motherlode|gearhead] [room|clear|away|gl]     (SHOTS=<folder> for pictures)
//   room  the goal box and the boxes in the corners lie over nothing and are whole on the screen, upright and sideways, in both languages
//   clear on a phone upright you, and the car you drive, stand clear of the goal box, the cash and the speedometer (Garage)
//   away  a call takes the screen with a thumb down: the sound stops, nobody walks or drives on by himself, and the sound comes back
//   gl    the graphics are taken and given back (Woodshop, Garage): there is a picture again, and the money is as it was
'use strict';
const fs = require('fs'), http = require('http'), path = require('path'), { chromium } = require('playwright');
const ROOT = path.resolve(__dirname, '..'), HUB = '/e63334287a3deaa3/', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.woff2': 'font/woff2' };
const APP = { motherlode: 'Motherlode', heartwood: 'Heartwood', gearhead: 'Gearhead' }, BOX = { motherlode: '#goal', heartwood: '#goal', gearhead: '#hObj' }, args = process.argv.slice(2), want = (...k) => args.every(a => k.includes(a));
const CORNERS = { motherlode: ['#money', '#topR', '#dock'], heartwood: ['#hTL', '#hTR', '#act'], gearhead: ['#hTL', '#hTR', '#tStick', '#tAct', '#tJump'] };
const server = http.createServer((q, r) => { let f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split('?')[0]))); if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, b) => { r.writeHead(e ? 404 : 200, { 'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : b); }); });
let browser, base, bad = 0, good = 0; const ok = (c, what, x) => { if (c) { good++; console.log('ok   ' + what); } else { bad++; console.log('FAIL ' + what + (x === undefined ? '' : ' ' + JSON.stringify(x).slice(0, 700))); } }, wait = (p, ms) => p.waitForTimeout(ms);
async function open(game, w, h, lang, query) {
  const c = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.setDefaultTimeout(60000); p.on('pageerror', e => ok(false, game + ': no script error', String(e)));
  await c.route(u => u.origin !== base, r => r.abort()); await c.route('**/account/account.js', r => r.fulfill({ contentType: 'text/javascript', body: '' }));
  await c.addInitScript(l => { localStorage['tycoons:preview'] = '1'; localStorage['lang:v1'] = l; const A = window.AudioContext; window.__ac = []; if (A) window.AudioContext = class extends A { constructor(...a) { super(...a); window.__ac.push(this); } }; }, lang || 'en');
  await p.goto(base + HUB + game + '/' + (query || '')); await p.waitForFunction(g => window[g] && window[g].core, APP[game]); const play = p.locator('#play'); if (game !== 'motherlode') await play.tap(); else await p.touchscreen.tap(w / 2, 4); await wait(p, 900); return p;
}
const PARTS = {
  async room(game) {
    for (const [w, h] of [[320, 460], [375, 553], [390, 844], [568, 320], [750, 340]]) { const p = await open(game, w, h);
      for (const lang of ['en', 'es']) { await p.evaluate(l => BackRoomLang.set(l), lang); await wait(p, 1100);
        const r = await p.evaluate(([box, corners]) => { const R = s => { const e = document.querySelector(s); if (!e || !e.offsetWidth || getComputedStyle(e).visibility === 'hidden') return null; const q = e.getBoundingClientRect(); return { s, l: q.left, t: q.top, r: q.right, b: q.bottom, w: Math.round(q.width) }; }, g = R(box), out = []; if (!g) return { out: ['no goal box'] };
          if (g.l < -1 || g.t < -1 || g.r > innerWidth + 1 || g.b > innerHeight + 1) out.push('off the screen'); if (g.w < 150) out.push('only ' + g.w + ' wide');
          for (const s of corners) { const kids = document.querySelector(s) ? [...document.querySelectorAll(s + ',' + s + '>*')].filter(e => e.offsetWidth && getComputedStyle(e).visibility !== 'hidden' && (e.children.length === 0 || !e.matches(s) || corners.length > 3)) : [];
            for (const e of kids) { if (e.matches(s) && getComputedStyle(e).backgroundColor === 'rgba(0, 0, 0, 0)' && getComputedStyle(e).backgroundImage === 'none' && getComputedStyle(e).borderTopWidth === '0px') continue; const q = e.getBoundingClientRect(), x = Math.min(q.right, g.r) - Math.max(q.left, g.l), y = Math.min(q.bottom, g.b) - Math.max(q.top, g.t); if (x > 2 && y > 2) out.push(s + ' ' + (e.id || e.className) + ' by ' + Math.round(x) + 'x' + Math.round(y)); } }
          return { out, g }; }, [BOX[game], CORNERS[game]]);
        ok(!r.out.length, `${game}: the goal has its own room, ${w}x${h} ${lang}`, r); if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, `ty-${game}-${w}-${lang}.png`) }); }
      await p.context().close(); }
  },
  async clear(game) {
    if (game !== 'gearhead') return;
    for (const [w, h] of [[320, 460], [375, 553], [390, 664], [390, 844]]) { const p = await open(game, w, h, 'es', '?dev=1');
      for (const drive of [false, true]) { if (drive) await p.evaluate(() => { const d = Gearhead.dev; d.player(0, 40); d.drive(); }); await wait(p, 2500);
        const r = await p.evaluate(drive => { const d = Gearhead.dev, V = d.camera.position.constructor, c = drive ? d.car() : d.P, y = q => (1 - new V(c.x, q, c.z).project(d.camera).y) / 2 * innerHeight, R = s => document.querySelector(s).getBoundingClientRect(), o = R('#obj'), s = R('#speedo');
          return { foot: Math.round(y(drive ? 0 : d.P.y)), head: Math.round(y(drive ? 1.3 : d.P.y + 1.7)), box: Math.round(o.top), cash: Math.round(R('#hTL').bottom), over: drive && s.bottom > o.top && s.width > 0 }; }, drive);
        ok(r.foot < r.box && r.head > r.cash && !r.over, `${game}: ${drive ? 'the car' : 'you'} in sight above the goal box, ${w}x${h}`, r); if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, `ty-${game}-clear-${w}x${h}-${drive ? 'drive' : 'walk'}.png`) }); }
      await p.context().close(); }
  },
  async away(game) {
    const p = await open(game, 390, 844), c = await p.context().newCDPSession(p), touch = (type, L) => c.send('Input.dispatchTouchEvent', { type, touchPoints: L.map((q, i) => ({ x: q[0], y: q[1], id: i })) });
    const hide = on => p.evaluate(on => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => on ? 'hidden' : 'visible' }); document.dispatchEvent(new Event('visibilitychange')); }, on);
    const st = () => p.evaluate(g => { const W = window[g], q = g === 'Heartwood' ? W.core.S.p : g === 'Gearhead' ? W.P : { x: 0, z: 0 }; return { x: q.x, z: q.z, snd: window.__ac.map(a => a.state).join() }; }, APP[game]);
    const at = game === 'gearhead' ? await p.evaluate(() => { const r = document.getElementById('tStick').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }) : [130, 560];
    await touch('touchStart', [at]); await touch('touchMove', [[at[0] + 40, at[1]]]); await wait(p, 700); const a = await st(); await wait(p, 700); const b = await st(); if (game !== 'motherlode') ok(Math.hypot(a.x - b.x, a.z - b.z) > 0.2, game + ': the thumb walks him', [a, b]);
    await hide(true); await wait(p, 500); const s = await st(); ok(/^suspended$/.test(s.snd), game + ': silent while it is out of sight', s); await hide(false); await wait(p, 700); const d = await st(); await wait(p, 700); const e = await st(); ok(Math.hypot(d.x - e.x, d.z - e.z) < 0.05, game + ': and he stands still afterwards', [d, e]);
    await touch('touchEnd', []); await p.evaluate(() => Promise.all(window.__ac.map(a => a.suspend()))); await touch('touchStart', [at]); await touch('touchEnd', []); await wait(p, 500); const f = await st(); ok(/^running$/.test(f.snd), game + ': after a call the next touch brings the sound back', f); await p.context().close();
  },
  async gl(game) {
    if (game === 'motherlode') return; const p = await open(game, 390, 844), cash = () => p.evaluate(g => window[g].core.S.cash, APP[game]), lum = async () => { const b = await p.screenshot({ type: 'jpeg', quality: 60 }); return p.evaluate(async u => { const i = new Image(); i.src = u; await i.decode(); const c = document.createElement('canvas'); c.width = 39; c.height = 84; const g = c.getContext('2d'); g.drawImage(i, 0, 0, 39, 84); const d = g.getImageData(0, 20, 39, 44).data; let s = 0; const v = new Set(); for (let k = 0; k < d.length; k += 4) { s += d[k] + d[k + 1] + d[k + 2]; v.add((d[k] >> 4) + ',' + (d[k + 1] >> 4) + ',' + (d[k + 2] >> 4)); } return [Math.round(s / d.length * 4 / 3), v.size]; }, 'data:image/jpeg;base64,' + b.toString('base64')); };
    await p.evaluate(g => { window[g].core.S.cash += 777; }, APP[game]); const was = await lum(), had = await cash(); await p.evaluate(() => { const v = [...document.querySelectorAll('canvas')].map(c => [c, c.getContext('webgl2')]).find(q => q[1]); window.__x = v[1].getExtension('WEBGL_lose_context'); __x.loseContext(); }); await wait(p, 700);
    await p.evaluate(() => { __x.restoreContext(); }); await wait(p, 1500); await p.waitForFunction(g => window[g] && window[g].core, APP[game]); const play = p.locator('#play'); if (await play.isVisible()) await play.tap(); await wait(p, 1500);
    const now = await lum(), has = await cash(); ok(now[1] > was[1] * 0.5 && Math.abs(now[0] - was[0]) < was[0] * 0.3, game + ': the picture is back', [was, now]); ok(has >= had, game + ': with the money', [had, has]); if (process.env.SHOTS) await p.screenshot({ path: path.join(process.env.SHOTS, `ty-${game}-gl.png`) }); await p.context().close();
  }
};
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + server.address().port; browser = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-webgl', '--ignore-gpu-blocklist', '--autoplay-policy=user-gesture-required'] });
  for (const g of Object.keys(APP)) for (const k of Object.keys(PARTS)) if (want(g, k)) { try { await PARTS[k](g); } catch (e) { ok(false, g + ' ' + k + ' stopped', String(e.stack || e)); } }
  await browser.close(); server.close(); console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
