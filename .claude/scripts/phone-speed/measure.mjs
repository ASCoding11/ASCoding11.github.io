// Measures the public games as a slow phone on slow 4G would meet them. Only looks: changes nothing.
//   node .claude/scripts/phone-speed/measure.mjs spire coil            these games, everything except the ten minutes of play
//   node .claude/scripts/phone-speed/measure.mjs --memory spire        ten minutes of play, then five restarts (the clock runs fast)
//   node .claude/scripts/phone-speed/measure.mjs --all --out folder    every game; one JSON file each in the folder
// On a computer (1440 x 900, mouse and keys, a processor at full speed, a home connection). ON=phone in front of any of these: on a slow phone
// instead, which is not run for now (owner decision, December 2026: only the computer size, phones are all tested later).
//   --shots folder   a picture of each game once it is being played     --runs 3   middle value of three runs
// What the numbers mean and how they were taken: _docs/site/computer-speed.md (and phone-speed.md for ON=phone). They come from a test browser, not a real phone.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import os from 'node:os';
import { GAMES } from './games.mjs'; import { serve, HOST } from './server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');
const ROOT = process.env.SITE || path.resolve(import.meta.dirname, '../../..'), INPAGE = fs.readFileSync(path.join(import.meta.dirname, 'inpage.js'), 'utf8');
export const COMPUTER = process.env.ON !== 'phone';
export const PHONE = COMPUTER ? { cpu: 1, down: 10e6 / 8, up: 10e6 / 8, rtt: 40, wide: { width: 1440, height: 900 }, dpr: 1 } : { cpu: 6, down: 1.6e6 / 8, up: 750e3 / 8, rtt: 150, tall: { width: 360, height: 740 }, dpr: 2 };
const sleep = ms => new Promise(r => setTimeout(r, ms)), r1 = x => Math.round(x * 10) / 10, avg = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0;
const pct = (a, p) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.min(s.length - 1, Math.floor(p * s.length))] : 0; };

// Two runs on one computer spoil each other's times, so each waits its turn: the file holds the number of the process whose go it is
const TURN = path.join(os.tmpdir(), 'phone-speed.turn'), alive = pid => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
async function myTurn() {
  for (let said = false; ; await new Promise(r => setTimeout(r, 500 + Math.random() * 500))) {
    let pid = 0; try { pid = +fs.readFileSync(TURN, 'utf8'); } catch (e) {}
    if (pid === process.pid) return;
    if (pid && alive(pid)) { if (!said) console.error('waiting for another run on this computer to finish'); said = true; continue; }
    if (pid) fs.rmSync(TURN, { force: true });
    try { fs.writeFileSync(TURN, String(process.pid), { flag: 'wx' }); process.on('exit', () => { try { if (+fs.readFileSync(TURN, 'utf8') === process.pid) fs.rmSync(TURN); } catch (e) {} }); } catch (e) {}
  }
}
export async function open(g, port, { net = true, cpu = PHONE.cpu, seen = {} } = {}) {
  await myTurn();
  const env = Object.fromEntries(Object.entries(process.env).filter(([k]) => !/proxy/i.test(k)));   // the browser only ever talks to the test's own server
  const browser = await chromium.launch({ env, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--mute-audio', '--autoplay-policy=no-user-gesture-required', '--enable-precise-memory-info',
    '--no-proxy-server', '--ignore-certificate-errors', `--host-resolver-rules=MAP * 127.0.0.1:${port}`, '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] });
  const v = PHONE.tall, ctx = await browser.newContext(COMPUTER ? { viewport: PHONE.wide, screen: PHONE.wide, deviceScaleFactor: PHONE.dpr, serviceWorkers: 'block', ignoreHTTPSErrors: true,
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Safari/537.36' } : { viewport: g.wide ? { width: v.height, height: v.width } : v, screen: g.wide ? { width: v.height, height: v.width } : v, isMobile: true, hasTouch: true, deviceScaleFactor: PHONE.dpr, serviceWorkers: 'block', ignoreHTTPSErrors: true,
    userAgent: 'Mozilla/5.0 (Linux; Android 13; SM-A047F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0.0.0 Mobile Safari/537.36' });
  await ctx.addInitScript(INPAGE.replace('CPU = 1', 'CPU = ' + cpu).replace('COMPUTER = false', 'COMPUTER = ' + COMPUTER));
  if (Object.keys(seen).length) await ctx.addInitScript(s => { for (const k in s) if (localStorage.getItem(k) === null) localStorage.setItem(k, s[k]); }, seen);
  const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page), errors = [], net_ = { bytes: 0, n: 0, files: {} };
  page.on('pageerror', e => errors.push(String(e.message || e).split('\n')[0].slice(0, 200))); page.on('dialog', d => d.accept().catch(() => {}));
  await cdp.send('Network.enable'); await cdp.send('Performance.enable');
  const urls = {}; cdp.on('Network.requestWillBeSent', e => { urls[e.requestId] = e.request.url; }); cdp.on('Network.loadingFinished', e => { if (/^(data|blob):/.test(urls[e.requestId])) return; net_.bytes += e.encodedDataLength; net_.n++; const u = (urls[e.requestId] || '').replace(/^https:\/\/[^/]*github\.io/, ''); net_.files[u] = Math.round(e.encodedDataLength / 1024); });
  if (net) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: PHONE.rtt, downloadThroughput: PHONE.down, uploadThroughput: PHONE.up });
  if (cpu > 1 && !COMPUTER) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  return { browser, ctx, page, cdp, errors, net: net_ };
}
// Taps each selector as soon as it shows and the page has read its own scripts, and again every half second until it works (a button can show
// before the script behind it has arrived; a player taps again too). Returns when each one first showed, in ms since the page was asked for.
export async function steps(page, g, limit = 60000) {
  return page.evaluate(([list, limit, once]) => new Promise(done => {
    const P = __phone, at = [], t0 = P.realNow(); let i = 0, tapped = 0, tries = 0;
    const id = setInterval(() => {
      const t = P.realNow(), next = list[i + 1];
      if (t - t0 > limit) { clearInterval(id); return done({ at, stuck: list[i], tries }); }
      if (document.readyState === 'loading') return;
      const e = P.reach(list[i]);
      if (tries && (!e || next && next !== list[i] && P.find(next)) ) { i++; tries = 0; if (i >= list.length) { clearInterval(id); done({ at }); } return; }
      if (!e || t - tapped < 500 && tries) return;
      if (!tries) at.push(Math.round(t)); tapped = t; tries++; P.tap(e);
      if (list[i] === 'input' || list[i] === 'canvas' || once && i === list.length - 1) { i++; tries = 0; if (i >= list.length) { clearInterval(id); done({ at }); } }
    }, 60);
  }), [g.loadOnly ? g.play.slice(0, 1) : g.play, limit, !!(g.stays || g.loadOnly)]);
}
// In the game: the last thing tapped is gone, no loading screen is left, and the game has drawn five more frames.
export const playing = (page, g, limit = 90000) => page.evaluate(([last, limit]) => new Promise(done => {
  const P = __phone, t0 = P.realNow(); let from = 0;
  let rest = 0;
  const id = setInterval(() => {
    const t = P.realNow(), gone = (!last || !P.find(last)) && !P.covered();
    if (!gone) { from = rest = 0; } else { if (!from) from = (P.ticks || 0) + 1; rest = P.resting() ? rest + 1 : 0; }
    if (gone && ((P.ticks || 0) - from >= 4 || rest >= 3) || t - t0 > limit) { clearInterval(id); done({ at: Math.round(t), slow: t - t0 > limit }); }
  }, 60);
}), [g.stays || /^(canvas|input)$/.test(g.play.at(-1)) ? '' : g.play.at(-1), limit]);
const work = async cdp => { const m = Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(x => [x.name, x.value])); return m; };
export async function memory(page, cdp) {
  await sleep(300); for (let i = 0; i < 3; i++) { await cdp.send('HeapProfiler.collectGarbage'); await sleep(120); }
  const h = await cdp.send('Runtime.getHeapUsage'), d = await cdp.send('Memory.getDOMCounters'), k = await page.evaluate(() => __phone.held());
  const out = { script: r1(h.usedSize / 1048576), pictures: k.tex.mb, shapes: k.buf.mb, targets: k.rb.mb, canvases: k.cv.mb, sounds: k.snd.mb, count: { textures: k.tex.n, buffers: k.buf.n, canvases: k.cv.n, sounds: k.snd.n, nodes: d.nodes, listeners: d.jsEventListeners } };
  out.total = r1(out.script + out.pictures + out.shapes + out.targets + out.canvases + out.sounds); return out;
}

export async function speed(g, port, opt = {}) {
  const s = await open(g, port), { page, cdp, browser, net } = s, out = { game: g.name };
  try {
    await page.goto(`https://${HOST}/${g.path}`, { waitUntil: 'commit', timeout: 120000 });
    await page.waitForFunction(() => window.__phone && document.body, null, { timeout: 60000 });
    const st = await steps(page, g); if (st.stuck) out.stuck = st.stuck;
    const pl = g.loadOnly ? { at: st.at[0] } : await playing(page, g);
    out.menuMs = st.at[0]; out.playMs = pl.at; out.kb = Math.round(net.bytes / 1024); out.requests = net.n; out.files = { ...net.files };
    out.loadFreeze = await page.evaluate(t => Math.max(0, ...__phone.long.filter(l => l[0] < t).map(l => l[1])), pl.at);
    await page.evaluate(() => { __phone.noGL = false; });
    if (g.loadOnly) { out.loadOnly = true; if (opt.shots) await page.screenshot({ path: path.join(opt.shots, g.name + '.jpg'), type: 'jpeg', quality: 70, timeout: 60000 }).catch(() => {}); await browser.close(); return out; }
    // Play: the thumbs start; drawing for real for three seconds, then with the drawing itself skipped so the test machine's lack of a graphics card doesn't decide the frame rate
    await page.evaluate(([th, again]) => { Object.assign(__phone.thumbs, th || {}); __phone.each = again || null; __phone.bot = true; requestAnimationFrame(() => {}); }, [g.thumbs, g.again]);
    if (g.busy) await page.evaluate(g.busy);
    await sleep(3000);
    if (opt.shots) { fs.mkdirSync(opt.shots, { recursive: true }); await page.screenshot({ path: path.join(opt.shots, g.name + '.jpg'), type: 'jpeg', quality: 70, timeout: 60000 }).catch(e => { out.shot = String(e.message).slice(0, 80); }); }
    const f0 = await page.evaluate(() => { __phone.noDraw = true; __phone.frames.length = 0; __phone.on = true; return __phone.realNow(); }), m0 = await work(cdp), h0 = Date.now();
    await sleep((opt.seconds || 20) * 1000);
    const m1 = await work(cdp), secs = (Date.now() - h0) / 1000, d = await page.evaluate(t => { const P = __phone; P.on = false; P.bot = false; P.lift(); return { frames: P.frames, freeze: P.long.filter(l => l[0] >= t).map(l => l[1]), agains: P.agains || 0, programs: P.programs,
      canvas: [...document.querySelectorAll('canvas')].filter(c => P.seen(c) || c.getBoundingClientRect().width > 100).map(c => c.width * c.height).reduce((a, b) => a + b, 0) }; }, f0);
    const fr = d.frames.slice(1);   // the first one starts before the drawing is switched off, so it holds a whole software-drawn picture
    out.frames = fr.length; out.seconds = r1(secs);
    // the busiest three seconds: the run of frames that took longest on average
    let busy = null; for (let i = 0, a = 0, t = 0; i < fr.length; i++) { t += fr[i][0]; while (t > 3000 && a < i) t -= fr[a++][0]; if (t > 2500 || i === fr.length - 1) { const w = fr.slice(a, i + 1), b = avg(w.map(x => x[0])); if (!busy || b > busy.ms || (Math.abs(b - busy.ms) < .5 && avg(w.map(x => x[1])) > busy.work)) busy = { ms: b, work: avg(w.map(x => x[1])), n: w.length }; } }
    out.frameMs = busy ? r1(busy.ms) : null; out.frameP95 = r1(pct(fr.map(f => f[0]), .95)); out.scriptMs = busy ? r1(busy.work) : null; out.scriptP95 = r1(pct(fr.map(f => f[1]), .95));
    out.pageMs = fr.length ? r1((m1.TaskDuration - m0.TaskDuration) * 1000 / fr.length) : r1((m1.TaskDuration - m0.TaskDuration) * 1000 / secs / 60); out.styleMs = fr.length ? r1((m1.LayoutDuration + m1.RecalcStyleDuration - m0.LayoutDuration - m0.RecalcStyleDuration) * 1000 / fr.length) : 0;
    out.freezeMs = Math.max(0, ...d.freeze); out.freezes = d.freeze.length; const c = i => Math.round(pct(fr.map(f => f[i]), .95));
    out.calls = c(2); out.tris = c(3); out.c2d = c(4); out.blur = c(5); out.gradients = c(6); out.uploads = c(7); out.programs = d.programs; out.mpx = +(d.canvas / 1e6).toFixed(2); out.agains = d.agains;
    // The picture itself: full speed, everything drawn, waiting for each frame to be finished. Software graphics, so only good for comparing
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); await page.evaluate(() => { window.AutoRes && AutoRes.off(); __phone.noDraw = false; });
    await sleep(500); await page.evaluate(() => { __phone.gpu = []; }); await sleep(2500);
    const gp = await page.evaluate(() => { const x = __phone.gpu; __phone.gpu = null; return x; }); out.drawMs = gp.length > 2 ? r1(pct(gp.map(x => x[0]), .5)) : null;
    // Paused, then hidden: what carries on
    if (g.pause) {
      if (g.again) { const again = await page.evaluate(l => { for (const s of l) { const e = __phone.find(s); if (e) return __phone.tap(e); } return false; }, g.again); if (again) await sleep(1200); }
      const ok = await page.evaluate(s => __phone.pause(s), g.pause); await sleep(1200);
      if (opt.shots) await page.screenshot({ path: path.join(opt.shots, g.name + '-paused.jpg'), type: 'jpeg', quality: 60, timeout: 60000 }).catch(() => {});
      out.paused = !ok ? 'no pause button' : await idle(page, 1200);
    }
    await page.evaluate(() => __phone.hide(true)); await sleep(1200); out.hidden = await idle(page, 1200); await page.evaluate(() => __phone.hide(false));
    out.errors = [...new Set(s.errors)].slice(0, 5);
  } catch (e) { out.failed = String(e.message || e).split('\n')[0].slice(0, 300); out.errors = [...new Set(s.errors)].slice(0, 5); if (opt.shots) await page.screenshot({ path: path.join(opt.shots, g.name + '-failed.jpg'), type: 'jpeg', timeout: 20000 }).catch(() => {}); }
  await browser.close().catch(() => {}); return out;
}
export const idle = async (page, ms) => { const a = await page.evaluate(() => { __phone.drew = 0; __phone.ticks = 0; __phone.timerRuns = 0; return 0; }); await sleep(ms);
  return page.evaluate(ms => ({ drawnPerSec: Math.round(__phone.drew / ms * 1000), timersPerSec: Math.round((__phone.timerRuns || 0) / ms * 1000), sound: [...__phone.audio].filter(c => c.state === 'running').length }), ms); };

export async function endurance(g, port, opt = {}) {
  const s = await open(g, port, { net: false, cpu: 1 }), { page, cdp, browser } = s, out = { game: g.name };
  const mins = opt.minutes || 10, runFast = (sec, w) => page.evaluate(([sec, w]) => __phone.fast(sec, w ? () => __phone.find(w) : null), [sec, w || null]);
  const begin = async () => {
    await page.goto(`https://${HOST}/${g.path}`, { waitUntil: 'commit', timeout: 120000 }); await page.waitForFunction(() => window.__phone && document.body);
    const st = await steps(page, g, 90000); if (st.stuck) { out.stuck = st.stuck; } await playing(page, g); await sleep(2500);
    await page.evaluate(([th, again]) => { Object.assign(__phone.thumbs, th || {}); __phone.each = again || null; __phone.bot = true; __phone.noDraw = true; requestAnimationFrame(() => {}); }, [g.thumbs, g.again]);
    await runFast(20);
  };
  try {
    if (!opt.restarts) {
    await begin(); out.start = await memory(page, cdp);
    out.points = []; const h = Date.now(); for (let m = 0; m < mins; m += 2) { await runFast(120); out.points.push((await memory(page, cdp)).total); } out.realSeconds = Math.round((Date.now() - h) / 1000);
    out.after10 = await memory(page, cdp); out.agains = await page.evaluate(() => __phone.agains || 0);
    if (opt.shots) { await page.evaluate(() => { __phone.noDraw = false; return __phone.fast(.3); }); fs.mkdirSync(opt.shots, { recursive: true }); await page.screenshot({ path: path.join(opt.shots, g.name + '-10min.jpg'), type: 'jpeg', quality: 70, timeout: 60000 }).catch(() => {}); await page.evaluate(() => { __phone.noDraw = true; }); }
    }
    if (g.restart) { // the page is opened again first: after ten minutes a game can be on any screen
      await begin(); out.before5 = (await memory(page, cdp)).total; let done = 0; out.restartPoints = [];
      for (let i = 0; i < 5; i++) {
        await page.evaluate(() => { __phone.bot = false; __phone.lift(); }); let ok = true;
        for (const sel of [g.pause, ...g.restart].filter(Boolean)) { const e = await page.evaluate(([sel, esc]) => { const e = __phone.find(sel); if (!e && esc) return __phone.pause(sel); if (e) return __phone.tap(e); return false; }, [sel, COMPUTER && sel === g.pause]); if (!e) { await runFast(8, sel); if (!await page.evaluate(sel => __phone.tap(sel), sel)) { ok = sel; if (sel !== g.pause) break; } } await runFast(.6); }
        await page.evaluate(() => { __phone.bot = true; requestAnimationFrame(() => {}); }); await runFast(20); if (ok === true) done++; else out.restartStuck = ok; out.restartPoints.push((await memory(page, cdp)).total);
      }
      out.restarts = done; out.after5 = await memory(page, cdp);
    }
    out.errors = [...new Set([...s.errors, ...await page.evaluate(() => __phone.errors.slice(0, 5))])].slice(0, 5);
  } catch (e) { out.failed = String(e.message || e).split('\n')[0].slice(0, 300); out.errors = s.errors.slice(0, 5); }
  await browser.close().catch(() => {}); return out;
}

if (import.meta.filename === process.argv[1]) {
  const a = process.argv.slice(2), opt = {}, names = [];
  for (let i = 0; i < a.length; i++) { if (['--all', '--memory', '--restarts'].includes(a[i])) opt[a[i].slice(2)] = true; else if (a[i].startsWith('--')) opt[a[i].slice(2)] = a[++i]; else names.push(a[i]); }
  const list = opt.all ? Object.keys(GAMES) : names, bad = list.filter(n => !GAMES[n]); if (bad.length || !list.length) { console.error(bad.length ? 'Not in games.mjs: ' + bad.join(', ') : 'Which games?'); process.exit(2); }
  const srv = await serve(ROOT); if (opt.out) fs.mkdirSync(opt.out, { recursive: true });
  for (const n of list) {
    const file = opt.out && path.join(opt.out, n + (opt.memory ? '.memory' : '') + '.json'); if (file && opt.skip && fs.existsSync(file)) continue;
    const runs = []; for (let i = 0; i < (+opt.runs || 1); i++) runs.push(await (opt.memory ? endurance : speed)(GAMES[n], srv.port, { shots: opt.shots, seconds: +opt.seconds || 0, minutes: +opt.minutes || 0, restarts: opt.restarts }));
    const out = opt.restarts ? { ...JSON.parse(fs.readFileSync(file, 'utf8')), restartStuck: undefined, ...runs[0] } : runs.length > 1 ? middle(runs) : runs[0], show = { ...out }; delete show.files; if (srv.log.length) show.log = [...new Set(srv.log.splice(0))].slice(0, 6);
    console.log(JSON.stringify(show)); if (file) fs.writeFileSync(file, JSON.stringify({ ...out, log: show.log }, null, 1));
  }
  srv.close(); process.exit(0);
}
export function middle(runs) { const out = { ...runs[0], runs: runs.length }; for (const k in out) if (typeof out[k] === 'number' && k !== 'runs') out[k] = pct(runs.map(r => r[k]).filter(x => typeof x === 'number'), .5); return out; }
