/* WWII: Frontline and Warzone: no spoilt pixels, and no white glow, when the corner of a roof lies exactly level with your eye. The camera is put under the
   big roof in The Clock Tower, first exactly on the line of its corner and then a hair to either side of it, and the picture is read back before it is
   finished: until December 2026 up to a third of it was no colour at all, or thousands of times too bright, and the glow spread that over the screen
   while the roof went black. A computer-size window. Q=medium or low for the other presets.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/glow.js */
const { chromium } = require('playwright');
const ROOT = (process.env.BASE || 'http://localhost:8765') + '/e63334287a3deaa3/', Q = process.env.Q || 'high', EYE = [22.013, 1.66], CORNER = -34.4;
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox'] });
  const p = await (await browser.newContext({ viewport: { width: 1024, height: 640 } })).newPage(), errs = []; p.setDefaultTimeout(120000); p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 300)));
  await p.addInitScript(() => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  console.log('clocktower (' + Q + ')'); await p.goto(ROOT + 'ironveil/?unlock&nocine&q=' + Q + '&m=clocktower'); await p.waitForFunction(() => window.__ready);
  await p.evaluate(() => { const R = MO.R; window.__draw = R.render; R.render = () => {}; __mo.deploy(false); });   // (only the pictures below are wanted)
  await p.waitForFunction(() => MO.mission.state === 'play' || MO.mission.state === 'intro');
  const got = await p.evaluate(([eye, corner]) => {
    const R = MO.R, c = R.camera, v = new THREE.Vector3(), num = THREE.DataUtils.fromHalfFloat, out = []; __mo.tp(eye[0], corner + 1.4, 0); __mo.step(20); MO.mission.state = 'pause';
    // is there still a roof over this place, with a corner on that line? (if the map changes, the place above has to move with it)
    let roof = 0; R.scene.traverse((o) => { const at = o.isMesh && o.geometry.attributes.position; if (!at || !o.visible || !o.geometry.attributes.color || o.isInstancedMesh) return;
      for (let i = 0; i < at.count; i++) { v.fromBufferAttribute(at, i).applyMatrix4(o.matrixWorld); if (Math.abs(v.z - corner) < 1e-4 && Math.abs(v.x - eye[0]) < 9 && v.y > 2 && v.y < 6) roof++; } });
    const look = (off) => { c.position.set(eye[0], eye[1], corner + off); c.rotation.set(0, 0, 0); c.updateMatrixWorld(true); window.__draw.call(R, MO.time, 1 / 60);
      const T = R.hdr, B = new Uint16Array(T.width * T.height * 4); R.renderer.readRenderTargetPixels(T, 0, 0, T.width, T.height, B); let none = 0, wild = 0, below = 0;
      for (let i = 0; i < B.length; i += 4) { const s = num(B[i]) + num(B[i + 1]) + num(B[i + 2]); if (!isFinite(s)) none++; else if (s > 150) wild++; else if (s < -0.01) below++; }
      return { off, none, wild, below, of: T.width * T.height }; };
    for (const off of [0, 1e-6, -1e-6, 4e-6, -4e-6, 1e-5, -1e-5, 1e-3]) out.push(look(off));
    return { roof, out }; }, [EYE, CORNER]);
  check(got.roof > 0, 'the roof still has a corner on that line', got.roof);
  for (const g of got.out) check(!g.none && !g.wild && !g.below, (g.off ? 'a hair off it (' + g.off * 1e6 + ' thousandths of a millimetre)' : 'the eye exactly level with the corner') + ': every pixel is a real colour', g);
  check(!errs.length, 'no page errors', errs);
  await browser.close(); console.log(failed ? failed + ' FAILED' : 'all passed'); process.exit(failed ? 1 : 0);
})();
