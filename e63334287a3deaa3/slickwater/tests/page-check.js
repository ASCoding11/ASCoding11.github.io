// The whole screen and the screen that stays on (js/page.js): Q=low TOUCH=1 W=844 H=390 node tests/play.js tests/page-check.js
await ev(() => { window.F = { on: false, asked: 0, left: 0, lock: 0, free: 0 }; const E = document.documentElement, tell = () => document.dispatchEvent(new Event('fullscreenchange'));   // (a stand-in for the browser: a test window has no screen of its own)
  const own = (o, k, v) => Object.defineProperty(o, k, Object.assign({ configurable: true }, v)); own(document, 'fullscreenEnabled', { get: () => true }); own(document, 'fullscreenElement', { get: () => F.on ? E : null });
  E.requestFullscreen = async () => { F.asked++; F.on = true; tell(); }; document.exitFullscreen = async () => { F.left++; F.on = false; tell(); }; F.byHand = () => { F.on = false; tell(); };
  own(navigator, 'wakeLock', { value: { request: async () => { F.lock++; return { addEventListener() {}, release: async () => { F.free++; } }; } } }); });
const box = () => p.$eval('#sFs', e => ({ seen: e.offsetWidth > 0 && getComputedStyle(e).display !== 'none', on: e.checked })), F = () => ev(() => ({ ...F, set: RP.settings.full, kept: JSON.parse(localStorage.getItem('slickwater:settings') || '{}').full, awake: !!RP.Page.awake }));
await ev(async () => { await __RP__.start('new'); __RP__.step(3); if (RP.Run.cur) RP.Run.quit(); });
await ev(() => { document.querySelectorAll('.screen').forEach(e => { e.hidden = true; }); RP.Game.pause(true); }); await ev(() => { const b = document.getElementById('pSettings') || [...document.querySelectorAll('#pause button')].find(b => /Settings/.test(b.textContent)); b.click(); document.querySelector('#setTabs [data-s=screen]').click(); });
ok('Settings has the switch, off', (b => b.seen && !b.on)(await box())); await shot('settings');
await p.click('#sFs'); await p.waitForTimeout(100); let f = await F(); ok('on: the whole screen, and it is kept', f.asked === 1 && f.on && f.set && f.kept === true);
await p.click('#sFs'); await p.waitForTimeout(100); f = await F(); ok('off: back, and kept', !f.on && f.left === 1 && !f.set && f.kept === false);
await p.click('#sFs'); await p.waitForTimeout(100); await ev(() => F.byHand()); await p.waitForTimeout(900); f = await F(); ok('left by hand: the switch goes off', !f.set && f.kept === false && !(await box()).on);
await ev(() => { RP.settings.full = true; F.asked = 0; }); await p.waitForTimeout(900); await p.click('#setTabs [data-s=game]'); await p.waitForTimeout(100); f = await F(); ok('a new visit: with the first tap', f.asked === 1 && f.on);
await ev(async () => { RP.settings.full = false; RP.showScreen(null); RP.G.paused = false; for (let i = 0; i < 70; i++) __RP__.tick(); await new Promise(f => setTimeout(f, 50)); }); f = await F(); ok('the screen stays on while playing', f.lock === 1 && f.awake);
await ev(async () => { RP.Game.pause(true); for (let i = 0; i < 70; i++) RP.sys.run('frame', 1 / 60, 0, true); await new Promise(f => setTimeout(f, 50)); }); f = await F(); ok('and may go dark when paused', f.free === 1 && !f.awake);
ok('no errors', (await ev(() => RP.sys.errors.length)) === 0);
