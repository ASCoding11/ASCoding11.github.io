// Fails when a game that was made fast gets slow or heavy again.
//   node .claude/scripts/phone-speed/check.mjs                    the fixed games this branch touches (compared with origin/main)
//   ON=phone in front of any of these: on a slow phone, with the limits in budgets.json (not run for now, see measure.mjs)
//   node .claude/scripts/phone-speed/check.mjs --all              every fixed game          check.mjs slipstream spire     these
//   node .claude/scripts/phone-speed/check.mjs --set slipstream   writes the game's limits from how it is now (only after a fix, or a change that is worth its weight)
// It counts things that don't depend on how fast this machine is: what is downloaded, how much is drawn, made and kept, what carries on
// when paused or hidden, and whether the game's own clock keeps time on slow and fast screens. The two times (opening, one frame)
// are divided by how long this machine takes over a fixed sum. Limits: budgets-computer.json. Notes: _docs/site/computer-speed.md.
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process';
import { GAMES } from './games.mjs'; import { serve, HOST } from './server.mjs'; import { open, steps, playing, memory, idle, COMPUTER } from './measure.mjs';
const ROOT = process.env.SITE || path.resolve(import.meta.dirname, '../../..'), FILE = path.join(import.meta.dirname, COMPUTER ? 'budgets-computer.json' : 'budgets.json');
const budgets = fs.existsSync(FILE) ? JSON.parse(fs.readFileSync(FILE, 'utf8')) : {}, sleep = ms => new Promise(r => setTimeout(r, ms));
// What each number is, and how far above the measured value the limit is put: times this, plus that.
const WHAT = {
  kb: ['KB downloaded before you can play', 1.08, 15], requests: ['files asked for before you can play', 1, 3], opening: ['work to open the game (x a fixed sum)', 1.5, 2], stall: ['longest freeze while opening (x a fixed sum)', 1.8, 6], frame: ['script work a frame (x a fixed sum)', 1.7, .02],
  calls: ['draw calls a frame', 1.15, 8], tris: ['triangles a frame', 1.15, 3000], c2d: ['canvas paint calls a frame', 1.2, 15], gradients: ['gradients made a frame', 1, 2], uploads: ['picture points sent to the graphics card a frame', 1.1, 5000],
  garbage: ['KB of new objects a frame', 1.4, 2], paused: ['pictures drawn a second while paused', 1, 2], hidden: ['pictures drawn a second while hidden', 1, 0], timersHidden: ['timers a second while hidden', 1.2, 3],
  memory: ['MB held after three minutes', 1.15, 8], grows: ['MB more after three minutes', 1, 6], restarts: ['MB more after three restarts', 1, 6],
};
const SUM = () => { let best = 1e9; for (let k = 0; k < 5; k++) { const t = __phone.realNow(); let x = 0; const m = new Map(), a = []; for (let i = 0; i < 6e4; i++) { x += Math.sin(i) * Math.sqrt(i); a.push({ x, i }); if (i % 3 === 0) m.set(i, x); } if (a.length + m.size > 0) best = Math.min(best, __phone.realNow() - t); } return best; };
const p95 = a => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(.95 * (s.length - 1))] : 0; }, r2 = x => Math.round(x * 100) / 100;

export async function weigh(g, port) {
  const out = {}, s = await open(g, port, { cpu: 1 }), { page, cdp, browser, net } = s;
  const fast = (sec, sel, fps) => page.evaluate(([sec, sel, fps]) => __phone.fast(sec, sel ? () => __phone.find(sel) : null, fps || 60), [sec, sel || null, fps || 60]);
  const thumbs = on => page.evaluate(([on, th, again]) => { const P = __phone; if (on) { Object.assign(P.thumbs, th || {}); P.each = again || null; P.bot = true; requestAnimationFrame(() => {}); } else { P.bot = false; P.lift(); } }, [on, g.thumbs, g.again]);
  try {
    await page.goto(`https://${HOST}/${g.path}`, { waitUntil: 'commit', timeout: 120000 }); await page.waitForFunction(() => window.__phone && document.body);
    const st = await steps(page, g); if (st.stuck) throw new Error(`could not start it: ${st.stuck} never showed or never worked`);
    await playing(page, g); out.kb = Math.round(net.bytes / 1024); out.requests = net.n;
    const used = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value])).ScriptDuration * 1000, sum = await page.evaluate(SUM); out.opening = r2(used / sum); out.stall = r2(Math.max(0, ...await page.evaluate(() => __phone.long.map(l => l[1]))) / sum);
    if (g.loadOnly) return out;
    await thumbs(true); await sleep(1500); await page.evaluate(() => { __phone.noDraw = true; }); await fast(15); const first = (await memory(page, cdp)).total;
    await cdp.send('HeapProfiler.startSampling', { samplingInterval: 4096, includeObjectsCollectedByMajorGC: true, includeObjectsCollectedByMinorGC: true });
    await page.evaluate(() => { __phone.frames.length = 0; __phone.on = true; }); await fast(30);
    const fr = await page.evaluate(() => { __phone.on = false; return __phone.frames; }), prof = (await cdp.send('HeapProfiler.stopSampling')).profile; let made = 0; for (const x of prof.samples) made += x.size;
    out.garbage = r2(made / 1024 / Math.max(1, fr.length)); const work = fr.map(f => f[1]).sort((a, b) => a - b); out.frame = r2(work.slice(0, Math.ceil(work.length * .9)).reduce((a, b) => a + b, 0) / Math.max(1, work.length * .9) / sum);
    ['calls', 'tris', 'c2d', null, 'gradients', 'uploads'].forEach((k, i) => { if (k) out[k] = Math.round(p95(fr.map(f => f[i + 2]))); });
    await fast(135); const m = await memory(page, cdp); out.memory = m.total; out.grows = r2(Math.max(0, m.total - first));
    if (g.restart) { let ok = 0; for (let i = 0; i < 3; i++) { await thumbs(false); let good = true; for (const sel of [g.pause, ...g.restart].filter(Boolean)) { const esc = COMPUTER && sel === g.pause; await fast(esc ? 1 : 8, sel); if (!await page.evaluate(([x, esc]) => esc ? __phone.pause(x) : __phone.tap(x), [sel, esc]) && sel !== g.pause) { good = false; break; } await fast(.6); } await thumbs(true); await fast(15); if (good) ok++; } if (ok) out.restarts = r2(Math.max(0, (await memory(page, cdp)).total - m.total)); }
  } finally { await browser.close().catch(() => {}); }
  // paused and hidden need the real clock
  const q = await open(g, port, { net: false, cpu: 1 });
  try {
    await q.page.goto(`https://${HOST}/${g.path}`, { waitUntil: 'commit', timeout: 120000 }); await q.page.waitForFunction(() => window.__phone && document.body); await steps(q.page, g); await playing(q.page, g); await q.page.evaluate(() => { __phone.noDraw = true; }); await sleep(2500);
    if (g.pause && await q.page.evaluate(x => __phone.pause(x), g.pause)) { await sleep(1500); out.paused = (await idle(q.page, 2000)).drawnPerSec; }
    await q.page.evaluate(() => __phone.hide(true)); await sleep(1500); const h = await idle(q.page, 2000); out.hidden = h.drawnPerSec; out.timersHidden = h.timersPerSec;
  } finally { await q.browser.close().catch(() => {}); }
  // the game's own clock over ten seconds, on a screen of 12, 30, 60 and 144 pictures a second
  if (g.clock) for (const fps of [12, 30, 60, 144]) {
    const c = await open(g, port, { net: false, cpu: 1 });
    try { await c.page.goto(`https://${HOST}/${g.path}`, { waitUntil: 'commit', timeout: 120000 }); await c.page.waitForFunction(() => window.__phone && document.body); await steps(c.page, g); await playing(c.page, g);
      (out.clock ||= {})[fps] = await c.page.evaluate(async ([ex, fps, wait]) => { const f = new Function('return (' + ex + ')'); __phone.noDraw = true; await __phone.fast(wait, null, fps); const a = f(); await __phone.fast(10, null, fps); return +((f() - a) / 10).toFixed(3); }, [g.clock, fps, g.clockWait || 6]); } finally { await c.browser.close().catch(() => {}); }
  }
  return out;
}
export function judge(now, max) {
  const bad = []; for (const k in WHAT) if (max[k] !== undefined && now[k] !== undefined && now[k] > max[k]) bad.push(`${WHAT[k][0]}: ${now[k]}, the limit is ${max[k]}`);
  if (now.clock) { const at = now.clock[60]; if (!(Math.abs(at) > .01)) bad.push('the clock it is timed by stands still, so this check says nothing: see clock in games.mjs'); for (const f in now.clock) if (!(Math.abs(now.clock[f] - at) <= .04 * Math.abs(at))) bad.push(`runs at a different speed on a screen of ${f} pictures a second: ${now.clock[f]} against ${at} at 60`); }
  return bad;
}
if (import.meta.filename === process.argv[1]) {
  const a = process.argv.slice(2), set = a.includes('--set'), names = a.filter(x => !x.startsWith('--')); let list = names;
  if (a.includes('--all')) list = Object.keys(budgets);
  else if (!names.length) {
    const git = (...x) => execFileSync('git', ['-C', ROOT, ...x], { encoding: 'utf8' }).split('\n').filter(Boolean), changed = [...git('diff', '--name-only', 'origin/main...HEAD'), ...git('diff', '--name-only', 'HEAD')];
    list = Object.keys(budgets).filter(n => changed.some(f => f.startsWith(GAMES[n].path)));
    // a shared script counts for every fixed game that loads it
    const shared = changed.filter(f => /\.(js|css)$/.test(f) && !Object.values(GAMES).some(g => f.startsWith(g.path)) && !f.startsWith('.') && !f.includes('/news/')).map(f => path.basename(f));
    if (shared.length) for (const n of Object.keys(budgets)) if (!list.includes(n)) { const t = fs.readFileSync(path.join(ROOT, GAMES[n].path, 'index.html'), 'utf8'); if (shared.some(f => t.includes('/' + f) || t.includes('"' + f))) list.push(n); }
    if (!list.length) { console.log('No fixed game is touched by this branch.'); process.exit(0); }
  }
  const unknown = list.filter(n => !GAMES[n] || !set && !budgets[n]); if (unknown.length) { console.error('No limits for: ' + unknown.join(', ')); process.exit(2); }
  const srv = await serve(ROOT); let failed = 0;
  for (const n of list) {
    let now, bad;
    // The thumbs wander, so no two runs see quite the same: limits come from the highest of three runs, and a game fails only on what is over its limit three times running
    const mix = (a, b, f) => { if (!a) return b; const o = { ...a, ...b }; for (const k in WHAT) if (a[k] !== undefined && b[k] !== undefined) o[k] = f(a[k], b[k]); return o; };
    try { for (let i = 0; i < 3; i++) { now = mix(now, await weigh(GAMES[n], srv.port), set ? Math.max : Math.min); if (!set && !(bad = judge(now, budgets[n])).length) break; } } catch (e) { bad = [String(e.message || e).split('\n')[0]]; }
    if (set && !bad) { const b = {}; for (const k in WHAT) if (now[k] !== undefined) b[k] = ['opening', 'stall', 'frame', 'garbage'].includes(k) ? r2(now[k] * WHAT[k][1] + WHAT[k][2]) : Math.ceil(now[k] * WHAT[k][1] + WHAT[k][2]); budgets[n] = b; bad = judge(now, b); fs.writeFileSync(FILE, '{\n' + Object.keys(budgets).sort().map(k => ` ${JSON.stringify(k)}: ${JSON.stringify(budgets[k])}`).join(',\n') + '\n}\n'); }
    if (bad.length) { failed++; console.log(`FAIL ${n}\n  ` + bad.join('\n  ')); } else console.log(`ok   ${n}`); if (now) console.log('  ' + JSON.stringify(now));
  }
  srv.close(); process.exit(failed ? 1 : 0);
}
