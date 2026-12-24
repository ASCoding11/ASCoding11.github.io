// Saved progress: old saves are put in the browser as the game wrote them, chapters are opened every way there is, and the save is read back.
//   python3 -m http.server 8000   (from the repo root, in another terminal; PORT=... for another port)
//   node e63334287a3deaa3/stormrig/tests/saves.js [picture folder]        under a minute
const { chromium } = require('playwright'), path = require('path');
const PAGE = 'http://127.0.0.1:' + (process.env.PORT || 8000) + '/e63334287a3deaa3/stormrig/?test&q=low&touch', OUT = process.argv[2], T = n => ({ t: n }); let bad = 0;
const mid = { v: 1, ch: 4, done: { 1: T(300), 2: T(400), 3: T(500) }, best: { open: 1, paint: [0, 1], patrol: { nights: 1, lamps: 3 } }, livery: 1, cpc: 4, cp: 3 }, over = { v: 1, ch: 5, done: { 1: T(300), 2: T(400), 3: T(500), 4: T(500), 5: T(600) }, best: { open: 1, patrol: { nights: 2, lamps: 7 } }, livery: 2, cpc: 5, cp: 0 };
const M = { play: 'SR.Menu.play(', cp: i => `SR.Menu.checkpoint(${i})`, done: 'SR.Menu.done([])' };
// [the save, then steps: [what, code, chapter and save point the save must hold after it]]
const RUNS = [
  [mid, ['an older chapter from the list', M.play + '2)', 4, 3], ['a save point in it', M.cp(1), 4, 3], ['its end', M.done, 4, 3], ['the chapter in hand, from its start', M.play + '4)', 4, 3], ['an earlier save point of it', M.cp(2), 4, 3], ['the next one', M.cp(4), 4, 4], ['its end', M.done, 5, 0]],
  [mid, ['"Start again"', M.play + '1, 0, true)', 1, 0], ['a save point', M.cp(1), 1, 1], ['a return to it', 'SR.Menu.retry()', 1, 1], ['the end of the chapter', M.done, 2, 0]],
  [mid, ['"Continue"', M.play + '4, 3)', 4, 3], ['the opening again', M.play + "1, 0, 'only')", 4, 3], ['a night on Patrol', M.play + "'patrol')", 4, 3]],
  [over, ['story finished: an older chapter', M.play + '2)', 2, 0], ['a save point in it', M.cp(3), 2, 3], ['another chapter', M.play + '1)', 1, 0]],
  [null, ['a new save', M.play + '1)', 1, 0], ['a save point', M.cp(2), 1, 2], ['the end of the chapter', M.done, 2, 0]],
  [{ v: 1, ch: 3, done: { 1: T(300), 2: T(400) }, best: {}, livery: 0 }, ['a save from before places were kept', M.play + '3)', 3, 0], ['a save point', M.cp(2), 3, 2], ['then an older chapter', M.play + '1)', 3, 2]]
];
(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  for (const [save, ...steps] of RUNS) {
    const p = await (await browser.newContext({ viewport: { width: 844, height: 390 } })).newPage(); p.on('pageerror', e => { bad++; console.log('BAD  page error: ' + e.message); }); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
    await p.addInitScript(s => { if (!sessionStorage.put) { sessionStorage.put = 1; if (s) localStorage.setItem('stormrig:save', JSON.stringify(s)); } }, save); await p.goto(PAGE); await p.waitForFunction(() => window.SR && SR.Menu && SR.Menu.at === 'title', null, { timeout: 60000 });
    if (OUT && save) { await p.evaluate(() => SR.Menu.chapters()); await p.waitForTimeout(500); await p.screenshot({ path: path.join(OUT, 'saves-' + RUNS.findIndex(r => r[0] === save) + '.png') }); }
    for (const [what, code, ch, cp] of steps) {
      await p.waitForFunction(() => (SR.G.running || SR.Menu.at), null, { timeout: 60000 }); await p.evaluate(c => { (0, eval)(c); }, code);
      const s = await p.evaluate(() => JSON.parse(localStorage.getItem('stormrig:save') || '{}')), kept = !save || Object.keys(save.done).every(c => s.done[c] && s.done[c].t <= save.done[c].t) && s.livery === save.livery && s.ch >= save.ch && Object.keys(save.best).every(k => s.best[k] !== undefined), ok = s.cpc === ch && s.cp === cp && kept;
      if (!ok) bad++; console.log((ok ? 'ok   ' : 'BAD  ') + what + ': chapter ' + s.cpc + ', save point ' + s.cp + (ok ? '' : ' (should be ' + ch + ', ' + cp + ')') + (kept ? '' : ', and something else is lost')); await p.waitForFunction(c => /play|retry/.test(c) ? SR.G.running : true, code, { timeout: 60000 }); await p.waitForTimeout(400);
    }
    await p.context().close();
  }
  console.log(bad ? bad + ' BAD' : 'all ok'); await browser.close(); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.log('BROKE', e.stack.slice(0, 700)); process.exit(1); });
