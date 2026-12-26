/* Slickwater: checks for js/stream.js. Serve the repo root, then: BASE=http://localhost:8811 node tests/stream-check.js
   Exit code 1 when a check fails. Speed is never measured as a pass or fail (headless is slow); build times are printed. */
const { chromium } = require('/opt/node-tools/node_modules/playwright');
const BASE = process.env.BASE || 'http://localhost:8811';
let failed = 0;
const check = (ok, name, detail) => { console.log((ok ? 'ok   ' : 'FAIL ') + name + (detail !== undefined ? '  ' + JSON.stringify(detail) : '')); if (!ok) failed++; };
async function open(b, query, w, h) {
  const p = await b.newPage({ viewport: { width: w || 640, height: h || 360 } }); p.errs = [];
  p.on('console', (m) => { const t = m.text(); if (m.type() === 'error' || /shader|WebGL: INVALID|GL_INVALID/i.test(t)) p.errs.push(t); }); p.on('pageerror', (e) => p.errs.push(String(e)));
  await p.addInitScript(() => { try { localStorage.setItem('slickwater:preview', '1'); } catch (e) {} });
  await p.goto(BASE + '/e63334287a3deaa3/slickwater/?test&manual&' + query);
  await p.waitForFunction('window.__ready', null, { timeout: 30000 });
  await p.evaluate(() => { window.cam = (x, y, z, tx, ty, tz) => { const c = SW.R.camera; c.position.set(x, y, z); c.lookAt(tx, ty, tz); SW.R.follow(x, z); };
    window.seeAll = () => { const c = SW.R.camera, x = c.position.x, y = c.position.y, z = c.position.z; c.position.set(x, 620, z); c.lookAt(x, 0, z + 0.01); __sw.step(1); const g = SW.R.renderer.info.memory.geometries; c.position.set(x, y, z); return g; };
    window.settle = () => { let n = 0; __sw.step(1); while (SW.stream.pending && n++ < 2000) __sw.step(1); __sw.step(1); return n; }; });
  return p;
}
const clean = (e) => e.filter((t) => !/fonts|ERR_|404|GPU stall/.test(t));
(async () => {
  const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  let p = await open(b, 'only=stream');
  // 1. the API, and the first frame primes the area round the camera
  const api = await p.evaluate(() => { const s = SW.stream; __sw.step(1); const c = SW.R.camera.position;
    return { has: !!s && typeof s.ready === 'function' && typeof s.prime === 'function', sys: SW.systems.some((x) => x.name === 'stream' && x.order === 70), loaded: s.loaded, pending: s.pending, ready: s.ready(c.x, c.z), out: s.ready(-50, -50) }; });
  check(api.has && api.sys, 'SW.stream API and system registered at order 70', api);
  check(api.loaded > 0 && api.pending === 0 && api.ready, 'first frame primes the chunks round the camera', api);
  // 2. street level in Midtown: draw calls and triangles
  const mid = await p.evaluate(() => { cam(5 * 96 + 8, 1.8, 3 * 96 + 30, 5 * 96 + 8, 6, 3 * 96 + 96); settle();
    return { calls: SW.R.calls, tris: SW.R.tris, loaded: SW.stream.loaded, pending: SW.stream.pending, ready: SW.stream.ready(488, 318), around: (() => { let n = 0; for (let a = -2; a <= 2; a++) for (let b = -2; b <= 2; b++) n += SW.stream.ready(488 + a * 96, 318 + b * 96) ? 1 : 0; return n; })() }; });
  check(mid.loaded >= 25 && mid.pending === 0 && mid.ready && mid.around === 25, 'Midtown: the 5 x 5 chunks round the camera are drawn', mid);
  check(mid.calls <= 60, 'Midtown street view: at most 60 draw calls', mid.calls);
  check(mid.tris <= 250000, 'Midtown street view: at most 250k triangles', mid.tris);
  // 3. the worst case for draw calls: high up, looking down at everything that is loaded
  const high = await p.evaluate(() => { cam(488, 200, 380, 488, 0, 400); settle(); return { calls: SW.R.calls, tris: SW.R.tris, loaded: SW.stream.loaded }; });
  check(high.calls <= 60, 'looking down on Midtown: at most 60 draw calls', high);
  // 4. prime() builds at once; ready() follows
  const pr = await p.evaluate(() => { const s = SW.stream, before = s.ready(900, 900); const t = performance.now(); s.prime(900, 900); const ms = performance.now() - t;
    return { before: before, after: s.ready(900, 900), pending: s.pending, ms: ms, loaded: s.loaded }; });
  check(!pr.before && pr.after && pr.pending === 0, 'prime(x, z) builds the area at once', pr);
  // 5. a jump nobody primed leaves no hole under the camera after one frame
  const jump = await p.evaluate(() => { cam(60, 2, 60, 100, 2, 100); __sw.step(1); return { ready: SW.stream.ready(60, 60), pending: SW.stream.pending }; });
  check(jump.ready, 'an unprimed jump has the chunk underfoot after one frame', jump);
  // 6. hysteresis: stepping back and forth over a chunk line builds nothing new
  const hyst = await p.evaluate(() => { cam(3 * 96 + 2, 2, 300, 400, 2, 300); settle(); cam(3 * 96 - 2, 2, 300, 400, 2, 300); settle(); const b0 = SW.stream.stats.builds;
    for (let k = 0; k < 20; k++) { cam(3 * 96 + (k & 1 ? 2 : -2), 2, 300, 400, 2, 300); __sw.step(1); settle(); } return { builds: SW.stream.stats.builds - b0, loaded: SW.stream.loaded }; });
  check(hyst.builds === 0, 'crossing a chunk line back and forth rebuilds nothing', hyst);
  // 7. a round trip across the whole city: chunks stream in, nothing leaks, never more than keep allows
  const trip = await p.evaluate(() => {
    const info = SW.R.renderer.info.memory, keep = SW.TUNING.stream.keep, cap = (2 * keep + 1) * (2 * keep + 1);
    const home = () => { SW.stream.prime(900, 900); cam(40, 2, 40, 100, 2, 100); SW.stream.prime(40, 40); settle(); return seeAll(); };
    cam(480, 30, 60, 480, 0, -40); SW.stream.prime(480, 60); __sw.step(1); cam(480, 30, 940, 480, 0, 1010); SW.stream.prime(480, 940); __sw.step(1);      // the harbour and the parasols are only sent to the graphics card once they are seen
    const g0 = home(), l0 = SW.stream.loaded; let maxLoaded = 0, holes = 0, maxPending = 0, frames = 0;
    const leg = (x0, z0, x1, z1) => { const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / 0.6);      // 0.6 m a frame is 36 m/s
      for (let k = 1; k <= n; k++) { const x = x0 + (x1 - x0) * k / n, z = z0 + (z1 - z0) * k / n; SW.R.camera.position.set(x, 2, z);
        if (k % 8 === 0) __sw.step(1); else for (let s = 0; s < SW.systems.length; s++) if (SW.systems[s].frame) SW.systems[s].frame(1 / 60, 0);
        frames++; if (!SW.stream.ready(x, z)) holes++; if (SW.stream.loaded > maxLoaded) maxLoaded = SW.stream.loaded; if (SW.stream.pending > maxPending) maxPending = SW.stream.pending; } };
    leg(40, 40, 940, 940); const gFar = info.geometries; leg(940, 940, 940, 40); leg(940, 40, 40, 40); const gBack = seeAll(), lBack = SW.stream.loaded, g1 = home();
    return { g0: g0, g1: g1, gBack: gBack, lBack: lBack, gFar: gFar, l0: l0, l1: SW.stream.loaded, maxLoaded: maxLoaded, cap: cap, holes: holes, maxPending: maxPending, frames: frames, stats: SW.stream.stats };
  });
  check(trip.g1 === trip.g0 && trip.l1 === trip.l0, 'round trip: geometry count returns to where it was', { before: trip.g0, far: trip.gFar, after: trip.g1, loaded: trip.l1 });
  check(trip.gBack === trip.lBack + 5 && trip.g0 === trip.l0 + 5, 'geometries alive = chunks loaded + the backdrop + the harbour + the parasols + the sky dome + the traffic light lenses', { geometries: trip.gBack, loaded: trip.lBack });
  check(trip.maxLoaded <= trip.cap, 'never more chunks than the keep range allows', { max: trip.maxLoaded, cap: trip.cap });
  check(trip.holes === 0, 'driving at 36 m/s never outruns the stream', { holes: trip.holes, maxPending: trip.maxPending, frames: trip.frames });
  const st = trip.stats;
  check(st.dropped === 0, 'no geometry dropped (build buffers big enough)', st.dropped);
  // a chunk holds a full shape (drawn within 30 m) and a plain one (from there on): most chunks in view are the plain one
  check(st.trisFar / st.builds < 6000, 'average triangles a chunk seen from a distance under 6000', { avg: Math.round(st.trisFar / st.builds), withDetail: Math.round(st.tris / st.builds) });
  check(st.maxTris < 30000, 'no chunk over 30,000 triangles with all its detail', { max: st.maxTris });
  console.log('info build ms a chunk: avg ' + (st.ms / st.builds).toFixed(2) + ', worst chunk ' + st.maxChunkMs.toFixed(2) + ', worst single step ' + st.maxStepMs.toFixed(2) + ' kind ' + st.maxStepKind + ' (budget ' + 1.5 + ' a frame); backdrop triangles ' + st.backdropTris);
  // 8. every chunk of the city builds, and its triangles stay sensible
  const all = await p.evaluate(() => { let worst = 0, sum = 0, n = 0; const s = SW.stream, st = s.stats; for (let j = 0; j <= SW.city.N; j += 5) for (let i = 0; i <= SW.city.N; i += 5) { const b0 = st.builds, t0 = st.tris; s.prime(i * 96 + 8, j * 96 + 8); } 
    return { builds: st.builds, maxTris: st.maxTris, dropped: st.dropped, err: SW.errors }; });
  check(all.dropped === 0 && all.err.length === 0, 'every chunk of the city builds without error', all);
  check(clean(p.errs).length === 0, 'no console or shader errors', clean(p.errs));
  await p.close();
  // 9. Low quality, and alongside the player system when it is there
  p = await open(b, 'only=stream&low');
  const low = await p.evaluate(() => { cam(5 * 96 + 8, 1.8, 3 * 96 + 30, 5 * 96 + 8, 6, 3 * 96 + 96); settle(); return { low: SW.low, calls: SW.R.calls, tris: SW.R.tris, loaded: SW.stream.loaded, err: SW.errors }; });
  check(low.low && low.loaded === 25 && low.err.length === 0 && clean(p.errs).length === 0, 'Low quality builds and draws', low);
  await p.close();
  p = await open(b, 'only=stream,player');
  const pl = await p.evaluate(() => { __sw.start(); __sw.step(5); const has = !!(SW.player && SW.player.pos); const x = has ? SW.player.pos.x : SW.R.camera.position.x, z = has ? SW.player.pos.z : SW.R.camera.position.z;
    return { player: has, ready: SW.stream.ready(x, z), pending: SW.stream.pending, loaded: SW.stream.loaded, calls: SW.R.calls, err: SW.errors }; });
  check(pl.ready && pl.pending === 0 && pl.err.filter((e) => /stream/.test(e)).length === 0, 'game start primes round the player (or the camera when player.js is not there)', pl);
  await p.close(); await b.close();
  console.log(failed ? failed + ' check(s) failed' : 'all stream checks passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
