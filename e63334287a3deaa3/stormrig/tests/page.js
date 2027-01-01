// The real page with its own clock (no ?test): every way through the loading screen, clicked with a real mouse.
//   python3 -m http.server 8000   (from the repo root, in another terminal; PORT=... for another port)
//   node e63334287a3deaa3/stormrig/tests/page.js [picture folder]        about four minutes on software graphics
// A new save and its opening, the end card's "Next chapter", a knock-out, "Continue", and a download that breaks. On a computer without a graphics card the
// game's clock runs several times slower than the wall's here, which is the point: whole.js steps the game by hand and can't see what a slow computer does.
const { chromium } = require('playwright'), path = require('path');
const ORIGIN = 'http://127.0.0.1:' + (process.env.PORT || 8000), PAGE = ORIGIN + '/e63334287a3deaa3/stormrig/?q=low', OUT = process.argv[2], T0 = Date.now(); let bad = 0;
const say = (...a) => console.log(((Date.now() - T0) / 1000).toFixed(1) + 's', ...a), ok = (c, t) => { if (!c) bad++; say(c ? 'ok  ' : 'BAD ', t); };

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--mute-audio'] });
  const open = async save => {
    const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 960, height: 540 }, storageState: { cookies: [], origins: save ? [{ origin: ORIGIN, localStorage: [{ name: 'stormrig:save', value: JSON.stringify(save) }] }] : [] } }), p = await ctx.newPage();
    p.on('pageerror', e => ok(false, 'page error: ' + e.message)); await p.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); await p.goto(PAGE, { waitUntil: 'commit' }); await title(p); return p;
  };
  const title = p => p.waitForFunction('window.SR && SR.Menu && SR.Menu.at === "title" && !LoadScreen.up', null, { timeout: 90000 });
  const shot = (p, n) => OUT ? p.screenshot({ path: path.join(OUT, 'page-' + n + '.png') }) : null;
  const press = (p, name) => p.getByRole('button', { name }).click({ timeout: 8000 });
  const look = p => p.evaluate(() => { const q = s => (document.querySelector('#ls ' + s) || {}).textContent || ''; return { id: SR.Menu.id, place: SR.G.level && SR.G.level.place, quiet: !!(SR.G.level && SR.G.level.quiet), run: !!SR.G.running, t: +(SR.G.time || 0).toFixed(1), black: +(SR.Main.fadeV || 0).toFixed(2), screen: !!LoadScreen.up, name: q('.ls-name'), line: q('.ls-line'), why: q('.ls-act p') }; });
  const up = (p, more) => p.waitForFunction('SR.G.running && !LoadScreen.up && document.getElementById("load").className === ""' + (more ? ' && ' + more : ''), null, { timeout: 120000 }).then(() => true, () => false);

  // a new save: the opening, and nothing else, once
  let p = await open(null), s; await press(p, /^Begin/); await p.waitForTimeout(350); s = await look(p); ok(s.screen && s.name === 'Stormrig' && !s.line, 'a new save gets the quiet screen, which does not name the chapter'); await shot(p, 'quiet');
  ok(await up(p) && (await look(p)).quiet, 'the opening runs'); const seen = [];
  for (let i = 0; i < 1500; i++) { s = await look(p); if (s.screen && !seen.includes(s.name)) { seen.push(s.name); await shot(p, 'chapter1'); } if (s.run && !s.screen && !s.quiet) break; await p.waitForTimeout(200); }   // nobody touches a key: Kit goes down, and that is the way out too
  ok(await up(p) && (await look(p)).place === 'mine', 'then chapter 1, not the opening again'); ok(seen.join() === 'Wheal Sorrow', 'behind its own screen, because this computer is slow: ' + (seen.join() || 'none'));
  // the end card
  await p.waitForTimeout(4000); await p.evaluate(() => SR.Menu.done([])); await p.waitForTimeout(700); await press(p, /^Next chapter/); await p.waitForTimeout(400); s = await look(p); ok(s.screen && s.name === 'Boiling Point' && s.line === 'Chapter 2', '"Next chapter" shows the screen of chapter 2'); ok(await up(p), 'chapter 2 runs');
  // a knock-out
  await p.waitForTimeout(3000); await p.evaluate(() => { SR.stopScripts(); SR.G.cine = false; window.__was = SR.G.level; SR.Menu.checkpoint(3); SR.Menu.fail('The rig is down'); });
  ok(await up(p, 'SR.G.level !== window.__was') && (await look(p)).id === 2, 'a knock-out goes back to the save point'); await p.waitForTimeout(3500); s = await look(p); ok(s.black < .2 && !s.screen, 'and the picture comes back');
  await p.evaluate(() => SR.Menu.title()); await title(p); await p.waitForTimeout(600); await press(p, /^Continue/); ok(await up(p) && (await look(p)).id === 2, '"Continue" goes on where it was left'); await p.context().close();

  // a download that breaks: it says so, the mouse is free, and the button works. Then the chapter that was asked for, not the furthest one
  p = await open({ v: 1, ch: 5, done: { 1: { t: 9 }, 2: { t: 9 }, 3: { t: 9 }, 4: { t: 9 } }, best: { open: 1 }, livery: 0, cpc: 0, cp: 0 }); let cut = true; await p.route(/coast\.glb/, r => cut ? r.abort() : r.continue());
  await press(p, /^Chapters/); await p.waitForTimeout(300); await press(p, /The Penny Light/); await p.waitForFunction(() => document.querySelector('#ls.ls-bad'), null, { timeout: 60000 }).catch(() => {}); s = await look(p); await p.waitForTimeout(500); await shot(p, 'broken');
  ok(/did not load/.test(s.why), 'a broken download says so: ' + s.why); ok(await p.evaluate(() => !document.pointerLockElement), 'and lets go of the mouse');
  cut = false; await p.locator('#ls button').click({ timeout: 8000 }); await p.waitForTimeout(500); await title(p); await p.waitForTimeout(600); await press(p, /^Continue/); ok(await up(p) && (await look(p)).id === 3, '"Try again", then "Continue": chapter 3');
  say(bad ? bad + ' BAD' : 'all ok'); await browser.close(); process.exitCode = bad ? 1 : 0;
})().catch(e => { console.log('BROKE', e.stack.slice(0, 700)); process.exit(1); });
