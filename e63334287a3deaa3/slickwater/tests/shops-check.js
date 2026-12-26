/*
 * Are the shops in order (js/city/shopfront.js, js/city/shops.js)? About a minute, with a server on the repo's root at PORT (8971):
 *
 *   node tests/shops-check.js [low|medium|high] [place ...]     a place: "Mott St & Bayard St, up, left, 14, 0" (as in fly.html)
 *
 * At each place it looks at everything the shops put out around it: every thing has a model, none stands in the road, a tree or a stoop, no two in one
 * another, every sign has a picture on the sheets and hangs over the sidewalk, not the road; the fronts of the shop list are found again on the
 * buildings; what the shader finds on each wall is the shop the list has there; the pictures for the windows are there; and what RP.Shops.frame costs. It ends with "all good" or the list of what isn't.
 */
const { chromium } = require('playwright'); const Q = process.argv[2] || 'low';
const PLACES = process.argv.length > 3 ? process.argv.slice(3) : ['Mott St & Bayard St, up, left, 14, 0', 'Orchard St & Rivington St, up, left, 14, 0', '8 Av & W 45 St, up, left, 14, 0', 'Mulberry St & Hester St, up, right, 14, 0', 'Lexington Av & E 28 St, up, left, 14, 0', 'W 28 St & 7 Av, east, left, 70, 0', 'Gansevoort St & Washington St, east, left, 14, 3', 'Av C & E 6 St, up, left, 14, 0'];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 320, height: 200 } }), bad = [];
  p.on('console', m => { if ((m.type() === 'error' || m.type() === 'warning') && !/GL Driver Message|GPU stall/.test(m.text())) bad.push(m.text().slice(0, 600)); }); p.on('pageerror', e => bad.push('PAGE ' + String(e.stack || e).slice(0, 600)));
  // (the table of the shops goes once it is on the graphics card, RP.picOnce: here it is kept, to be read below)
  await p.route('**/js/core.js*', async r => { const f = await r.fetch(), t = await f.text(), w = 'RP.picOnce = function (t) {'; if (!t.includes(w)) bad.push('RP.picOnce is written otherwise now: see this test'); r.fulfill({ response: f, body: t.replace(w, w + ' t.kept = t.image && t.image.data;') }); });
  await p.goto(`http://127.0.0.1:${process.env.PORT || 8971}/e63334287a3deaa3/slickwater/tests/fly.html?test=1&q=${Q}&reach=160&h=15&with=base+light+city+streets+landmarks+rooms&at=${encodeURIComponent(PLACES[0])}`);
  await p.waitForFunction(() => window.RP && RP.Shops && RP.Shops.frame && RP.sys, null, { timeout: 60000 });
  const odd = await p.evaluate(() => RP.Shops.OWN.map(o => o[12].split(' ').filter(k => !RP.Shopfront.KINDS.some(q => q.name === k))).flat()); if (odd.length) bad.push('no such trade in OWN (shops.js): ' + odd);
  if (!await p.evaluate(() => RP.CORNERS && RP.CORNERS.slice.length)) bad.push('no shops to walk into (js/rooms/corners.js)');
  for (const at of PLACES) {
    await p.waitForFunction(() => window.__go && RP.Roads && RP.Roads.N && RP.Roads.N.length, null, { timeout: 60000 }); await p.evaluate(a => window.__go({ at: a }), at);
    try { await p.waitForFunction(() => window.__ready && !RP.Shops.busy() && RP.Shopfront.U.tWin.value, null, { timeout: 90000, polling: 300 }); } catch (e) { bad.push(at + ': not ready'); }
    const r = await p.evaluate(() => {
      const O = RP.Shops, S = RP.Shopfront, C = RP.City, P = RP.Pool, bad = [], n = { things: 0, signs: 0, fronts: 0 }, all = [], h = S.head();
      for (const k in O.sets) {
        const o = O.sets[k], t = o.t; n.fronts += t.fronts.length; n.shops = (n.shops || 0) + t.fronts.reduce((a, f) => a + f.shops.filter(s => s.k > 2).length, 0);
        const im = S.U.tShop.value.image, tx = i => Array.from(S.U.tShop.value.kept.subarray(i * 4, i * 4 + 4)), cell = t.walls && t.walls.geometry.attributes.aShop;   // is what the shader finds on the wall the shop the list has there?
        if (cell) for (const f of t.fronts) { if (!(f.wall >= 0) || !cell.array[f.wall * 2 + 1]) continue; for (const s of f.shops) { let a = tx(Math.floor(cell.array[f.wall * 2]) + s.at); if (a[2] > a[3]) a = [a[0], a[1] + 256, a[3], a[2]]; const b = tx(S.ROW * im.width + (a[0] + a[1] * 256) * 8 + 1); n.painted = (n.painted || 0) + 1; if (a[3] !== s.c || b[0] + (b[1] & 7) * 256 - 1 !== s.s) { bad.push('another shop is painted on the wall than the list has, near ' + (t.x0 + 128 + f.x).toFixed(0) + ',' + (t.z0 + 128 + f.z).toFixed(0)); break; } } }
        for (const q of o.th) { n.things++; if (P.id[q.m] == null) bad.push('no model ' + q.m); if (/lantern|steel|pole/.test(q.m)) continue; const back = q.a > 3 ? -0.4 : 0.5, v = C.kind(q.x + Math.sin(q.yaw) * back, q.z + Math.cos(q.yaw) * back); if (v !== 1 && v !== 3 && v !== 6 && v !== 255) /* 255: the tile next door has just been let go, nothing to look at */ bad.push(q.m + ' on ground ' + v + ' at ' + q.x.toFixed(1) + ',' + q.z.toFixed(1)); if (q.b && q.m !== 'bike') all.push([q.x + Math.sin(q.yaw) * (q.b[3] || 0), q.z + Math.cos(q.yaw) * (q.b[3] || 0), Math.min(q.b[0], 0.6), q.m]); }
        const s = o.signs || []; for (let i = 0; i < s.length; i += 20) { n.signs++; for (const l of Object.values(RP.CORNERS || {})) for (const c of l) if (s[i + 1] < 3.4 && Math.hypot(c[0] - s[i], c[1] - s[i + 2]) < 2.2) bad.push('a sign or an awning before a shop you can walk into, at ' + c.slice(0, 2)); for (let j = 0; j < 20; j++) if (!isFinite(s[i + j])) { bad.push('a sign with NaN, number ' + j); break; } if (s[i + 1] < 2.1 && s[i + 7] < 2 && s[i + 6] > 0.06 /* a plate flat on the wall or on a rail is no danger to a head */) bad.push('a sign at head height, ' + s[i + 1].toFixed(2) + ' at ' + s[i].toFixed(1) + ',' + s[i + 2].toFixed(1)); if (s[i + 10] > 5 || s[i + 8] >= 1 || s[i + 9] >= 1) bad.push('a sign off the sheets'); if (s[i + 7] === 1 && C.kind(s[i], s[i + 2]) === 0) bad.push('a sign over the road at ' + s[i].toFixed(1) + ',' + s[i + 2].toFixed(1)); }
      }
      for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++) if (Math.hypot(all[i][0] - all[j][0], all[i][1] - all[j][1]) < (all[i][2] + all[j][2]) * 0.8) bad.push(all[i][3] + ' in ' + all[j][3] + ' at ' + all[i][0].toFixed(1) + ',' + all[i][1].toFixed(1));
      const e = P.eyeU.value, T = []; for (let i = 0; i < 40; i++) { e.x += 5; const a = performance.now(); O.frame(); T.push(performance.now() - a); } e.x -= 200; O.frame(); T.sort((a, b) => a - b);
      if (O.panes >= 2600) bad.push('more panes of glass near by than the list holds (PANES in shops.js): windows stay dark'); return { n, bad: bad.slice(0, 12), count: bad.length, walk: 'walking 5 m a frame: middle ' + T[20].toFixed(2) + ' ms, worst ' + T[39].toFixed(2) + ' ms', shown: O.shown };
    });
    console.log((r.count ? 'BAD ' : 'ok  ') + at + ' ' + JSON.stringify(r.n) + ', ' + r.shown + ' signs drawn, ' + r.walk); if (r.count) bad.push(at + ': ' + r.count + '\n   ' + r.bad.join('\n   '));
  }
  await b.close(); console.log(bad.length ? 'NOT GOOD\n' + [...new Set(bad)].join('\n') : 'all good'); process.exit(bad.length ? 1 : 0);
})();
