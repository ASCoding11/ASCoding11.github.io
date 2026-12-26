/*
 * Sample walls of the buildings' forms and materials (F.STYLES in js/city/facade.js, js/city/walls.js), side by side on an empty spot, in the sun of the given hour.
 *   node tests/light-styles.js /tmp/shots/st_ 14                      every form, seven to a picture
 *   S='32:tan:24x60,0:red:7.6x18:shop+esc,1:brownstone:6x14' node ...   form : material (or 0 to 7, or nothing) : width x height : what it has, joined by +
 *                                                                     shop, esc (fire escape), nocor (no cornice), balc, lot (it faces the neighbour's lot), yard, high (it stands on a roof)
 *   D=3 S=... node ...                                                each of these alone from 3 m away (Y=1.7 the height you look from, OFF=metres along the wall, PITCH, YAW)
 * W, H the picture, Q the quality, WX the weather, SEED another building, ANG=30 seen from the side.
 */
const { chromium } = require('playwright'), E = process.env, out = process.argv[2], h = +(process.argv[3] || 14), D = +(E.D || 0);
const FHS = { 2: 4.1, 3: 3.8, 5: 3.75, 6: 3.6, 9: 3.75, 10: 3.8, 11: 3.9, 13: 4.4, 14: 5, 15: 4.1, 16: 4, 23: 4.75, 26: 4, 29: 3.5, 30: 3.9, 31: 3.9, 32: 3.7, 33: 4, 34: 3.8, 35: 3.2, 36: 3.8, 37: 3.7, 38: 4.2, 39: 3.1, 40: 3.4, 41: 3.3, 42: 3.7, 43: 2.85 };
const S = (E.S || [...Array(44).keys()].join(',')).split(',').map(t => { const q = t.split(':'), z = (q[2] || '20x24').split('x').map(Number), f = (q[3] || (+q[0] % 3 === 1 && !E.S ? 'shop' : '')).split('+'); return { s: +q[0], m: q[1] || '', w: z[0], h: z[1], f, fh: FHS[+q[0]] || 3.1, name: t.replace(/[^\w]+/g, '_') }; });
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: +(E.W || (D ? 960 : 1680)), height: +(E.H || (D ? 540 : 420)) } }), errs = [];
  p.on('pageerror', e => errs.push(String(e))); p.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 1500)); });
  await p.goto(`http://127.0.0.1:${E.PORT || 8971}/e63334287a3deaa3/slickwater/tests/fly.html?test=1&with=base%20light%20city&q=${E.Q || 'high'}&reach=1&h=${h}&x=-9000&y=2&z=9000&fov=${D ? 62 : 14}&weather=${E.WX || 'clear'}`);
  await p.waitForFunction(() => window.RP && RP.R && RP.R.stats && RP.R.stats.calls && RP.City && (window.__n = (window.__n || 0) + 1) > 6, null, { timeout: 60000 }).catch(() => { console.log('never ready:\n' + [...new Set(errs)].join('\n').slice(0, 6000)); process.exit(1); }); await p.addStyleTag({ content: '#i{display:none}' });
  const at = await p.evaluate(([S, seed]) => {
    const buf = new ArrayBuffer(32 * S.length), I = new Int16Array(buf), U = new Uint16Array(buf), B = new Uint8Array(buf), at = []; let x = -400;
    S.forEach((s, i) => { const q = i * 16, e = i * 32, has = k => s.f.includes(k), mat = RP.Walls.id[s.m], sh = has('shop') ? 1 : 0, y0 = has('high') ? 6 : 0; I[q] = (x + s.w) * 64; I[q + 1] = 0; I[q + 2] = x * 64; I[q + 3] = 0; at.push([x, s.w]); x += s.w + 1; if (x * 64 > 32000) x = -400;
      U[q + 4] = y0 * 64; U[q + 5] = U[q + 6] = U[q + 7] = s.h * 64; B[e + 16] = s.s; B[e + 17] = mat != null ? mat + 8 : s.m === '' ? (s.s * 3 + seed) & 7 : +s.m; B[e + 18] = (s.s * 37 + 11 + seed * 53 + i * 29) & 255; B[e + 19] = sh | (has('balc') ? 4 : 0); B[e + 20] = (s.fh - 2) * 50; B[e + 21] = 42; U[q + 12] = 0; U[q + 13] = s.w * 64; B[e + 28] = RP.Facade.PAR[s.s]; B[e + 29] = 3; B[e + 31] = i * 41;
      B[e + 23] = (has('lot') ? 0 : has('yard') ? 3 : 1 | 4) | (has('nocor') || has('lot') || has('yard') ? 0 : 64) | (y0 ? 0 : 128) | (sh ? 16 : 0) | (has('esc') ? 32 : 0); });
    const m = RP.Facade.mesh(buf, new THREE.Box3(new THREE.Vector3(-999, 0, -9), new THREE.Vector3(999, 299, 9))); m.frustumCulled = false; m.position.set(-9000, 0, 8900); m.updateMatrix(); m.updateMatrixWorld(true); RP.R.scene.add(m); window.__m = m; return at;
  }, [S, +(E.SEED || 0)]);
  const shot = async (o, n) => { await p.evaluate(o => { window.__n = 0; window.__go(o); }, o); await p.waitForFunction(() => window.RP && RP.R && RP.R.stats && RP.R.stats.calls && RP.City && (window.__n = (window.__n || 0) + 1) > 6, null, { timeout: 60000 }); await p.screenshot({ path: out + n + '.jpg', type: 'jpeg', quality: 92 }); };
  if (D) for (let i = 0; i < S.length; i++) await shot({ x: -9000 + at[i][0] + at[i][1] / 2 + +(E.OFF || 0), y: +(E.Y || 1.7), z: 8900 + D, yaw: +(E.YAW || 0), pitch: +(E.PITCH || 4) }, S[i].name);
  else { // rows about 147 m wide
    const PW = +(E.PW || 147), asp = +(E.H || 420) / +(E.W || 1680); let r = 0, i = 0; while (i < S.length) { let j = i, w = 0, top = 0; while (j < S.length && w + at[j][1] + 1 <= PW + 1) { w += at[j][1] + 1; top = Math.max(top, S[j].h); j++; } if (j === i) j++;
      const need = Math.max(PW, (top + 6) / asp), d = need / 2 / Math.tan(14 * Math.PI / 360) * asp, a = +(E.ANG || 0) * Math.PI / 180, cx = -9000 + at[i][0] + w / 2; await shot({ x: cx + Math.sin(a) * d, y: Math.max(12.5, top * 0.5), z: 8900 + Math.cos(a) * d, yaw: -(+(E.ANG || 0)), pitch: 0 }, 'row' + r++);
      // COL=1: where in the picture the blank strip at each wall's left end is, for tools that measure its colour
      if (E.COL) (await p.evaluate(L => L.map(q => { const v = new THREE.Vector3(q[0], q[1], 8900).project(RP.R.camera); return [Math.round((v.x + 1) / 2 * innerWidth), Math.round((1 - v.y) / 2 * innerHeight)]; }), S.slice(i, j).map((s, k) => [-9000 + at[i + k][0] + 0.32, s.h * 0.5]))).forEach((q, k) => console.log('COL', r - 1, q[0], q[1], S[i + k].s, S[i + k].m)); i = j; } }
  if (errs.length) console.log([...new Set(errs)].join('\n').slice(0, 6000)); await b.close();
})();
