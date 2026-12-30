// Saved progress: old saves are put in the browser as the game wrote them, chapters are opened every way there is, and the save is read back.
//   python3 -m http.server 8000   (from the repo root, in another terminal; PORT=... for another port)
//   node e63334287a3deaa3/stormrig/tests/saves.js [picture folder]        about a minute
const { chromium } = require('playwright'), path = require('path');
const PAGE = 'http://127.0.0.1:' + (process.env.PORT || 8000) + '/e63334287a3deaa3/stormrig/?test&q=low&touch', OUT = process.argv[2], T = n => ({ t: n }); let bad = 0;
const mid = { v: 1, ch: 4, done: { 1: T(300), 2: T(400), 3: T(500) }, best: { open: 1, paint: [0, 1], patrol: { nights: 1, lamps: 3 } }, livery: 1, cpc: 4, cp: 3 }, over = { v: 1, ch: 5, done: { 1: T(300), 2: T(400), 3: T(500), 4: T(500), 5: T(600) }, best: { open: 1, patrol: { nights: 2, lamps: 7 } }, livery: 2, cpc: 5, cp: 0 };
const play = (...a) => 'SR.Menu.play(' + a.join() + ')', cp = i => 'SR.Menu.checkpoint(' + i + ')', done = 'SR.Menu.done([])', retry = 'SR.Menu.retry()';
// in the menu, as a finger would: the title, the list, a row, and one of the two ways on
const row = (c, how) => `SR.Menu.chapters(); [...document.querySelectorAll('#screens .ch')].find(e => e.querySelector('i').textContent === '${c}').click(); ` + (how ? `[...document.querySelectorAll('#screens button')].find(e => /^${how}/.test(e.textContent)).click()` : '0');
// [the save, then steps: what, code, what "Continue" goes to and what every chapter keeps after it, and where the chapter was entered]
const RUNS = [
  [mid, ['an older chapter from the list', row(2), '2.0', '4:3', '2.0'], ['a save point in it', cp(1), '2.1', '2:1 4:3'], ['back to the one before', row(4, 'Carry on'), '4.3', '2:1 4:3', '4.3'], ['and to the older one', row(2, 'Carry on'), '2.1', '2:1 4:3', '2.1'], ['its end', 'SR.G.time = 1; ' + done, '3.0', '4:3'], ['from the beginning', row(4, 'From the'), '4.0', '4:3', '4.0'], ['its first save point', cp(1), '4.1', '4:1'], ['its end', done, '5.0', '']],
  [mid, ['"Start again"', play(1, 0, true), '1.0', '4:3', '1.0'], ['a save point', cp(2), '1.2', '1:2 4:3'], ['a look at a later chapter', row(3), '3.0', '1:2 4:3', '3.0'], ['and back', row(1, 'Carry on'), '1.2', '1:2 4:3', '1.2'], ['a return to the save point', retry, '1.2', '1:2 4:3', '1.2'], ['the end of the chapter', done, '2.0', '4:3']],
  [mid, ['the chapter before it', row(3), '3.0', '4:3', '3.0'], ['its end', done, '4.0', '4:3'], ['"Next chapter"', play(4), '4.0', '4:3', '4.0'], ['its first save point', cp(1), '4.1', '4:3'], ['the page opened again', 'location.reload()', '4.1', '4:3'], ['a later save point', cp(4), '4.4', '4:4']],
  [mid, ['"Continue"', play(4, 3), '4.3', '4:3', '4.3'], ['the opening again', play(1, 0, "'only'"), '4.3', '4:3'], ['a night on Patrol', play("'patrol'"), '4.3', '4:3']],
  [over, ['story finished: an older chapter', row(2), '2.0', '', '2.0'], ['a save point in it', cp(3), '2.3', '2:3'], ['another chapter', row(1), '1.0', '2:3', '1.0'], ['the last chapter again, to its end', play(5), '5.0', '2:3', '5.0'], ['', done, '5.0', '2:3']],
  [null, ['a new save', play(1), '1.0', '', '1.0'], ['a save point', cp(2), '1.2', '1:2'], ['the end of the chapter', done, '2.0', '']],
  [{ v: 1, ch: 3, done: { 1: T(300), 2: T(400) }, best: {}, livery: 0 }, ['a save from before places were kept: an older chapter', row(1), '1.0', '', '1.0'], ['the furthest one', row(3), '3.0', '', '3.0'], ['a save point', cp(2), '3.2', '3:2']]
];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] }), only = process.env.RUN ? process.env.RUN.split(',').map(Number) : RUNS.map((r, i) => i);
  for (const n of only) {
    const [save, ...steps] = RUNS[n], p = await (await browser.newContext({ viewport: { width: 844, height: 390 } })).newPage(); p.on('pageerror', e => { bad++; console.log('BAD  page error: ' + e.message); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.addInitScript(s => { if (!sessionStorage.put) { sessionStorage.put = 1; if (s) localStorage.setItem('stormrig:save', JSON.stringify(s)); } }, save); await p.goto(PAGE); await p.waitForFunction(() => window.SR && SR.Menu && SR.Menu.at === 'title', null, { timeout: 60000 }); await p.waitForTimeout(800);
    for (const [what, code, on, at, went] of steps) {
      const r = await p.evaluate(([c, went]) => { if (went) window.__in = null; const P = SR.Main.start; SR.Main.start = function (lv, o) { window.__in = SR.Menu.id + '.' + (o.cp || 0); return P.apply(this, arguments); }; (0, eval)(c); return 0; }, [code, went]).catch(e => { bad++; console.log('BAD  ' + what + ': ' + e.message.slice(0, 200)); });
      if (/reload/.test(code)) { await p.waitForTimeout(1500); await p.waitForFunction(() => window.SR && SR.Menu && SR.Menu.at === 'title', null, { timeout: 60000 }); await p.evaluate(() => { SR.Menu.id = SR.save.cpc; }); }
      if (went || /play/.test(code)) await p.waitForFunction(() => window.__in && SR.G.running, null, { timeout: 60000 }); await p.waitForTimeout(500);
      const s = await p.evaluate(() => Object.assign(JSON.parse(localStorage.getItem('stormrig:save') || '{}'), { went: window.__in })), has = Object.keys(s.at || {}).map(k => k + ':' + s.at[k]).join(' '), kept = !save || Object.keys(save.done).every(c => s.done[c] && s.done[c].t <= save.done[c].t && !(/^SR.G.time/.test(code) && s.done[c].t !== save.done[c].t)) && s.livery === save.livery && s.ch >= save.ch && Object.keys(save.best).every(k => s.best[k] !== undefined), ok = s.cpc + '.' + s.cp === on && has === at && kept && (!went || s.went === went);
      if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + (what || 'its end') + ': Continue ' + s.cpc + '.' + s.cp + ', kept ' + (has || '-') + (went ? ', entered ' + s.went : '') + (ok ? '' : ' (should be ' + on + ', ' + (at || '-') + (went ? ', ' + went : '') + ')') + (kept ? '' : ', and something else is lost'));
    }
    if (OUT && !n) { await p.evaluate(() => { SR.Menu.checkpoint(1); SR.Menu.chapters(); }); await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, 'saves-list.png') }); }
    await p.context().close();
  }
  console.log(bad ? bad + ' BAD' : 'all ok'); await browser.close(); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.log('BROKE', e.stack.slice(0, 700)); process.exit(1); });
