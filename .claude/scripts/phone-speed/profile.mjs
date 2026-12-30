// Shows where a public game's time goes in the test browser (a computer; ON=phone for the slow phone), so a fix starts from the real cause.
//   node .claude/scripts/phone-speed/profile.mjs load slipstream      from opening the page to being in the game: files, script by function
//   node .claude/scripts/phone-speed/profile.mjs play slipstream      ten seconds of play: script by function, what is made new, draw calls
//   node .claude/scripts/phone-speed/profile.mjs heap slipstream      what keeps being made: bytes allocated per function in ten seconds
// "own" is time inside the function itself, "all" includes what it calls. Times are on the slowed processor.
import path from 'node:path'; import { GAMES } from './games.mjs'; import { serve, HOST } from './server.mjs'; import { open, steps, playing } from './measure.mjs';
const [what, name, sec] = process.argv.slice(2), g = GAMES[name], secs = +sec || 10; if (!g || !['load', 'play', 'heap'].includes(what)) { console.error('profile.mjs load|play|heap <game> [seconds]'); process.exit(2); }
const srv = await serve(process.env.SITE || path.resolve(import.meta.dirname, '../../..')), s = await open(g, srv.port, { net: what === 'load', cpu: what === 'heap' ? 1 : undefined }), { page, cdp } = s, sleep = ms => new Promise(r => setTimeout(r, ms));
await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval', { interval: 500 });
const where = f => `${f.functionName || '(anonymous)'}  ${f.url.replace(/^https:\/\/[^/]+\//, '').replace(/e63334287a3deaa3\//, '').replace(/\/index\.html|\/$/, '')}:${f.lineNumber + 1}`;
function table(p, frames) {
  const by = new Map(p.nodes.map(n => [n.id, n])), up = new Map(); for (const n of p.nodes) for (const c of n.children || []) up.set(c, n.id);
  const own = {}, all = {}; let total = 0;
  p.samples.forEach((id, i) => { const d = p.timeDeltas[i] / 1000; let n = by.get(id); const k = where(n.callFrame); if (/^\((idle|root)/.test(k)) return; total += d; own[k] = (own[k] || 0) + d; const seen = new Set(); for (let x = id; x; x = up.get(x)) { const w = where(by.get(x).callFrame); if (!seen.has(w) && !/^\(root/.test(w)) { seen.add(w); all[w] = (all[w] || 0) + d; } } });
  const per = frames ? x => (x / frames).toFixed(2).padStart(8) + ' ms a frame' : x => Math.round(x).toString().padStart(7) + ' ms';
  for (const [t, m] of [['OWN', own], ['ALL', all]]) { console.log(`\n${t} (busy ${Math.round(total)} ms${frames ? `, ${frames} frames` : ''})`); for (const [k, v] of Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, t === 'OWN' ? 28 : 40)) console.log(per(v), k); }
}
if (what === 'load') await cdp.send('Profiler.start');
await page.goto(`https://${HOST}/${g.path}`, { waitUntil: 'commit' }); await page.waitForFunction(() => window.__phone && document.body);
const st = await steps(page, g), pl = await playing(page, g);
if (what === 'load') {
  const { profile } = await cdp.send('Profiler.stop'); console.log(name, 'menu', st.at, 'playing', pl.at, 'KB', Math.round(s.net.bytes / 1024));
  const t = await page.evaluate(() => performance.getEntriesByType('resource').map(r => [Math.round(r.startTime), Math.round(r.responseEnd), Math.round(r.encodedBodySize / 1024), r.initiatorType, r.renderBlockingStatus, r.name.replace(/^https:\/\/[^/]*github\.io/, '')]));
  const n = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { html: Math.round(n.responseEnd), kb: Math.round(n.encodedBodySize / 1024), interactive: Math.round(n.domInteractive), ready: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), paint: (performance.getEntriesByName('first-contentful-paint')[0] || {}).startTime }; });
  console.log(JSON.stringify(n)); for (const r of t) console.log(String(r[0]).padStart(6), String(r[1]).padStart(6), String(r[2]).padStart(5) + ' KB', r[3].padEnd(7), (r[4] || '').padEnd(12), r[5]);
  table(profile);
} else {
  await page.evaluate(([th, again]) => { Object.assign(__phone.thumbs, th || {}); __phone.each = again || null; __phone.bot = true; __phone.noDraw = true; requestAnimationFrame(() => {}); }, [g.thumbs, g.again]);
  await sleep(6000);
  if (what === 'play') {
    await page.evaluate(() => { __phone.frames.length = 0; __phone.on = true; }); await cdp.send('Profiler.start'); await sleep(secs * 1000); const { profile } = await cdp.send('Profiler.stop');
    const f = await page.evaluate(() => { __phone.on = false; return __phone.frames; }), a = i => Math.round(f.reduce((x, y) => x + y[i], 0) / f.length); console.log(name, 'frames', f.length, 'average: frame', a(0), 'ms, script', a(1), 'ms, draw calls', a(2), ', triangles', a(3), ', 2D calls', a(4), ', with blur', a(5), ', gradients made', a(6), ', picture pixels sent', a(7));
    table(profile, f.length);
  } else {
    await page.evaluate(() => { __phone.frames.length = 0; __phone.on = true; }); await cdp.send('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true }); await sleep(secs * 1000);
    const { profile } = await cdp.send('HeapProfiler.stopSampling'), n = await page.evaluate(() => { __phone.on = false; return __phone.frames.length; }), m = {}; let total = 0;
    (function walk(x) { if (x.selfSize) { const k = where(x.callFrame); m[k] = (m[k] || 0) + x.selfSize; total += x.selfSize; } for (const c of x.children) walk(c); })(profile.head);
    console.log(`${name}: ${(total / 1048576 / secs).toFixed(2)} MB made a second, ${n} frames`); for (const [k, v] of Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 30)) console.log((v / n / 1024).toFixed(2).padStart(8), 'KB a frame', k);
  }
}
process.exit(0);
