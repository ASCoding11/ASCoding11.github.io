/*
 * One sample wall of every building style (F.STYLES in js/city/facade.js), side by side on an empty spot, in the sun of the given hour.
 *   node tests/light-styles.js /tmp/shots/st_ 14            four pictures: seven styles each, 20 m wide and 24 m high, from the street's other side
 *   D=3 S=0,4,7 node tests/light-styles.js /tmp/shots/st_ 14   each of these styles alone from 3 m away (Y=1.7 the height you look from, OFF=metres along the wall)
 * W, H the picture, Q the quality, WX the weather, SEED another building.
 */
const { chromium } = require('playwright'), E = process.env, out = process.argv[2], h = +(process.argv[3] || 14), D = +(E.D || 0), S = E.S ? E.S.split(',').map(Number) : [...Array(27).keys()];
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +(E.W || (D ? 960 : 1680)), height: +(E.H || (D ? 540 : 320)) } }), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 900)); });
  await p.goto(`http://127.0.0.1:${E.PORT || 8971}/e63334287a3deaa3/slickwater/tests/fly.html?test=1&with=base%20light%20city&q=${E.Q || 'high'}&reach=1&h=${h}&x=-9000&y=2&z=9000&fov=${D ? 62 : 14}&weather=${E.WX || 'clear'}`);
  await p.waitForFunction(() => window.RP && RP.R && RP.R.stats && RP.R.stats.calls && RP.City && (window.__n = (window.__n || 0) + 1) > 6, null, { timeout: 45000 }).catch(() => { console.log('never ready:\n' + [...new Set(errs)].join('\n').slice(0, 3000)); process.exit(1); }); await p.addStyleTag({ content: '#i{display:none}' });
  await p.evaluate(([S, seed]) => {
    const buf = new ArrayBuffer(32 * S.length), I = new Int16Array(buf), U = new Uint16Array(buf), B = new Uint8Array(buf);
    S.forEach((s, i) => { const q = i * 16, e = i * 32, x = (i * 21 - 300) * 64; I[q] = x + 20 * 64; I[q + 1] = 0; I[q + 2] = x; I[q + 3] = 0; U[q + 4] = 0; U[q + 5] = 24 * 64; U[q + 6] = 0; const shop = i % 3 === 1 ? 1 : 0; B[e + 16] = s; B[e + 17] = (s * 3 + seed) & 7; B[e + 18] = (s * 37 + 11 + seed * 53) & 255; B[e + 19] = shop; B[e + 20] = 75; B[e + 21] = 42; B[e + 23] = 2 | 4 | 64 | 128 | (shop ? 16 : 0); U[q + 12] = 0; U[q + 13] = 20 * 64; B[e + 28] = RP.Facade.PAR[s]; });
    const m = RP.Facade.mesh(buf, new THREE.Box3(new THREE.Vector3(-999, 0, -9), new THREE.Vector3(999, 99, 9))); m.frustumCulled = false; m.position.set(-9000, 0, 8900); m.updateMatrix(); m.updateMatrixWorld(true); RP.R.scene.add(m); window.__m = m;
  }, [S, +(E.SEED || 0)]);
  const shot = async (o, n) => { await p.evaluate(o => { window.__n = 0; window.__go(o); }, o); await p.waitForFunction(() => window.RP && RP.R && RP.R.stats && RP.R.stats.calls && RP.City && (window.__n = (window.__n || 0) + 1) > 6, null, { timeout: 60000 }); await p.screenshot({ path: out + n + '.jpg', type: 'jpeg', quality: 90 }); };
  if (D) for (let i = 0; i < S.length; i++) await shot({ x: -9300 + i * 21 + 10 + +(E.OFF || 0), y: +(E.Y || 1.7), z: 8900 + D, yaw: 0, pitch: +(E.PITCH || 4) }, S[i]);
  else for (let r = 0; r * 7 < S.length; r++) await shot({ x: -9300 + r * 147 + 73, y: 12.5, z: 8900 + 114, yaw: 0, pitch: 0 }, 'row' + r);
  if (errs.length) console.log([...new Set(errs)].join('\n').slice(0, 3000)); await b.close();
})();
