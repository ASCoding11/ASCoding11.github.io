/* Starving Trials: no hand, foot, elbow or knee is somewhere else from one frame to the next. Three matches are played for forty
 * seconds each, the bots and one contender with a hand on the keys at random, nothing drawn. Seen from the body and seen from
 * the ground: only what jumps in both counts. From the repo root:
 *   NODE_PATH=$(npm root -g) node e63334287a3deaa3/hemlock/tests/jump-check.js [seed ...]     (about a minute; what it finds is printed, worst first)
 * What it has to stay under is a little more than what is left (a full swing moves a hand 20 cm in a frame): 18 skips of more than
 * 20 cm in the three matches, where there were 238 before December 2026.
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), G = '/e63334287a3deaa3/hemlock/', TYPE = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml' };
const server = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); } if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPE[path.extname(f)] || 'application/octet-stream' }); r.end(e ? '' : d); }); });
const inPage = async seed => {
  let s = seed * 7919 + 13; Math.random = () => { s |= 0; s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const K = __HK__, M = HK.Match, R = Math.random, KEYS = ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ShiftLeft', 'KeyC'], hist = new Map(), out = [];
  HK.settings.bots = 'normal'; HK.Game.startSolo('Tester'); K.manual(true); K.nodraw(true); window.requestAnimationFrame = () => 0; M.t0 = HK.now() - 1;
  const me = M.me, N = Object.keys(me.J).filter(k => me.J[k] && me.J[k].isVector3); let next = 0, yaw = 0;
  const say = c => (c.item || 'fists') + ' ' + c.act.type + (c.alive ? '' : ' dead') + (c.climb ? ' climb' : '') + (c.grounded ? '' : ' air');
  for (let i = 0; i < 2400; i++) {
    if (i >= next) { next = i + 10 + R() * 60; for (const k of KEYS) K.key(k, R() < (k === 'KeyW' ? 0.75 : k === 'ShiftLeft' ? 0.4 : 0.15)); yaw += (R() - 0.5) * 2; K.look(yaw, 0); const p = R(); if (p < 0.35) { K.mouse(true, false); } else { K.mouse(false, p < 0.45); if (p > 0.85) K.press('jump'); else if (p > 0.6) K.press('use'); } }
    if (me.alive) me.hp = Math.max(me.hp, 60);
    K.step(1);
    for (const c of M.chars) {
      if (!c.alive && c.deadT > 6) continue;
      const cs = Math.cos(c.yaw), sn = Math.sin(c.yaw), h = hist.get(c.id) || []; hist.set(c.id, h);
      h.push({ say: say(c), P: N.map(k => { const q = c.J[k], x = q.x - c.pos.x, z = q.z - c.pos.z; return [x * cs - z * sn, q.y - c.pos.y, x * sn + z * cs, q.x, q.y, q.z]; }) }); if (h.length > 4) h.shift(); if (h.length < 4) continue;
      const d = (a, k, o) => { const p = h[a].P[k], q = h[a + 1].P[k]; return Math.hypot(p[o] - q[o], p[o + 1] - q[o + 1], p[o + 2] - q[o + 2]); }, up = (k, o) => d(1, k, o) - Math.max(d(0, k, o), d(2, k, o));
      let m = 0, n = ''; N.forEach((b, k) => { const u = Math.min(up(k, 0), up(k, 3)); if (u > m) { m = u; n = b; } });
      if (m > 0.1 && m < 3) out.push([Math.round(m * 100), n, (i / 60).toFixed(1), c === me ? 'me' : c.id, h[1].say + ' -> ' + h[2].say]);
    }
    if (i % 200 === 199) await new Promise(r => setTimeout(r));
  }
  return { out: out.sort((a, b) => b[0] - a[0]), n: M.chars.length };
};
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); const base = 'http://127.0.0.1:' + server.address().port, seeds = process.argv.slice(2).map(Number); let all = [], errs = [];
  for (const sd of seeds.length ? seeds : [1, 2, 3]) {
    const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--in-process-gpu', '--enable-webgl', '--ignore-gpu-blocklist'] }), p = await (await b.newContext({ viewport: { width: 320, height: 200 } })).newPage(); p.setDefaultTimeout(0); p.on('pageerror', e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(base), r => r.abort());
    await p.goto(base + G + '?test&solo'); await p.waitForFunction('window.__HK__ && HK.Match.phase !== "menu" && !LoadScreen.up', null, { timeout: 180000, polling: 300 });
    const r = await p.evaluate(inPage, sd); all = all.concat(r.out); await b.close();
    console.log(`match ${sd}, ${r.n} contenders: ${r.out.length} over 10 cm, ${r.out.filter(o => o[0] > 20).length} over 20` + r.out.slice(0, 4).map(o => '\n   ' + o.join(' ')).join(''));
  }
  const big = all.filter(o => o[0] > 20).length, n = seeds.length || 3, okA = big <= 8 * n, okB = !all.some(o => o[0] > 60), okC = !errs.length;
  console.log((okA ? '  ok   ' : '  FAIL ') + 'limbs move, they do not jump: ' + big + ' over 20 cm (at most ' + 8 * n + ')\n' + (okB ? '  ok   ' : '  FAIL ') + 'none over 60 cm\n' + (okC ? '  ok   ' : '  FAIL ') + 'no page errors ' + errs.slice(0, 2));
  server.close(); process.exit(okA && okB && okC ? 0 : 1);
})().catch(e => { console.error(e); process.exit(1); });
