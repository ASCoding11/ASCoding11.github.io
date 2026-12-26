// Chapter 2, the great stope: every place a rope may come down, a thousand times over. The fights there wait for every last man, so
// one who lands in the rock, on a crate or in a corner with no way out would leave the player stuck for good.
//   node ropes.js            (the repo served on port 8000, or PORT=...)
const { chromium } = require('playwright'), ORIGIN = 'http://127.0.0.1:' + (process.env.PORT || 8000);
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }), p = await b.newPage({ viewport: { width: 480, height: 270 } });
  await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); await p.goto(ORIGIN + '/e63334287a3deaa3/stormrig/?test&q=low&ch=2&cp=4', { waitUntil: 'load' });
  await p.waitForFunction('window.SR && SR.G && SR.G.running && SR.G.level && SR.G.level.land', null, { timeout: 120000 });
  const r = await p.evaluate(() => {
    const W = SR.W, P = SR.G.player, L = SR.G.level, out = []; P.place(10, null, 55.4, Math.PI);
    for (let n = 0; n < 6; n++) {
      const o = { n, times: 0, rock: 0, shut: 0, wall: 99, drop: 99, close: 99, far: 0, hung: 0 };
      for (let k = 0; k < 60; k++) { const used = []; for (let i = 0; i < 3; i++) {
        const [x, y, z, top] = L.land(n, used); o.times++; const d = W.caveD(x, z), way = W.path(x, z, 10, 57, 6000);
        if (d < .4) o.rock++; if (!way) o.shut++; o.wall = Math.min(o.wall, d); o.drop = Math.min(o.drop, top - y); o.far = Math.max(o.far, Math.hypot(x - 10, z - 59));
        if (W.ray(x, top - .4, z, 0, -1, 0, top - y - .9)) o.hung++;
      } for (let i = 0; i < 3; i++) for (let j = 0; j < i; j++) o.close = Math.min(o.close, Math.hypot(used[i][0] - used[j][0], used[i][2] - used[j][2])); }
      out.push(o);
    } return out;
  });
  let bad = 0; r.forEach(o => { bad += o.rock + o.shut + o.hung; console.log(`sp${o.n}: ${o.times} ropes, ${o.rock} in the rock, ${o.shut} with no way out, ${o.hung} through something; at least ${o.wall.toFixed(1)} m from the wall, ${o.drop.toFixed(1)} m long, ${o.close.toFixed(1)} m apart, at most ${o.far.toFixed(0)} m from the middle`); });
  console.log(bad ? 'FAILED' : 'ok'); await b.close(); process.exit(bad ? 1 : 0);
})();
