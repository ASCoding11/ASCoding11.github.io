/* WWII: Frontline and Warzone: does the sound come back after you leave the page (another app, a call, the lock screen)?
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/sound.js      (about a minute)
   The page gets a stand-in for an iPhone's AudioContext: leaving makes it 'interrupted' (not 'suspended'), and resume() is refused unless it is
   called from inside a finished touch, a click or a key. Checked while playing, on the pause menu, on the death screen, in a film, on the title,
   with the iPhone's other trick (it says 'running' and its clock stands still), and in a Warzone match. Real taps. */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const BASE = process.env.BASE || 'http://localhost:8765', sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
function iphone() {
  try { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); } catch (e) {}
  const by = () => { const e = window.event; return !!e && e.isTrusted && ['touchend', 'pointerup', 'click', 'keydown'].includes(e.type); };
  window.AudioContext = window.webkitAudioContext = class extends AudioContext {
    constructor(o) { super(o); window.__ctx = this; this._cut = false; this._stop = null; }
    get state() { return this._cut ? 'interrupted' : super.state; }
    get currentTime() { return this._stop === null ? super.currentTime : this._stop; }
    resume() { if (this._cut && !by()) return Promise.reject(new DOMException('not allowed', 'NotAllowedError')); this._cut = false; return super.resume(); }
    suspend() { this._stop = null; return super.suspend(); } };
  let hid = false; Object.defineProperty(document, 'hidden', { configurable: true, get: () => hid }); Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => (hid ? 'hidden' : 'visible') });
  window.__leave = () => { hid = true; document.dispatchEvent(new Event('visibilitychange')); if (window.__ctx) window.__ctx._cut = true; };
  window.__back = () => { hid = false; document.dispatchEvent(new Event('visibilitychange')); };
}
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 1 }); await ctx.addInitScript(iphone);
  const page = await ctx.newPage(), errs = []; page.on('pageerror', (e) => errs.push(e.message)); page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await page.goto(BASE + '/e63334287a3deaa3/ironveil/?q=low&unlock=1&nocine=1&m=bridge'); await page.waitForFunction('window.__ready === true', null, { timeout: 180000 });
  const ev = (f, a) => page.evaluate(f, a), S = () => ev(() => window.__ctx ? window.__ctx.state : 'none'), tap = async (x, y) => { await page.touchscreen.tap(x || 300, y || 200); await sleep(250); };
  await ev(() => { MO.R.render = () => {}; });      // (nothing here is about the picture, and drawing it in software takes most of the time)
  const go = async (cp, film) => { await ev(([c, f]) => __mo.deploy(c, f), [cp, film]); await sleep(1100); }, out = async () => { await ev(() => __leave()); await sleep(200); const s = await ev(() => __ctx._cut || __ctx.state); await ev(() => __back()); await sleep(250); return s; };
  await tap(); await go(false); await ev(() => { __mo.step(170); }); check((await S()) === 'running', 'sound is on in play', await S());
  await out(); check((await ev(() => MO.mission.state)) === 'pause', 'leaving pauses the mission'); await tap(20, 380); check((await S()) !== 'running', 'a touch beside the pause menu does not start the sound', await S());
  { const b = await page.locator('#b-resume').boundingBox(); await tap(b.x + b.width / 2, b.y + b.height / 2); check((await S()) === 'running' && (await ev(() => MO.mission.state)) === 'play', 'Resume brings it back', await S()); }
  await ev(() => { MO.player.god = false; MO.player.damage(9999, 0, 0); }); await sleep(1800); await out(); const was = await S(); await tap(20, 380); check(was !== 'running' && (await S()) === 'running', 'left on the death screen: the first touch brings it back', [was, await S()]);
  await go(false, true); check((await ev(() => MO.mission.state)) === 'cine', 'a film is running'); await out(); await tap(300, 200); check((await S()) === 'running', 'left during a film: the first touch brings it back', await S());
  await ev(() => MO.cine.stop && MO.cine.stop(true)); await ev(() => { document.getElementById('b-quit').click(); }); await sleep(300); await out(); await tap(20, 380); check((await S()) === 'running', 'left on the title: the same', await S());
  await go(false); await ev(() => { __mo.step(170); }); await out(); { const b = await page.locator('#b-resume').boundingBox(); await tap(b.x + b.width / 2, b.y + b.height / 2); }
  await ev(() => { __ctx._stop = __ctx.currentTime; document.dispatchEvent(new Event('visibilitychange')); }); await sleep(1000); await tap(300, 200); await sleep(400); check((await ev(() => __ctx._stop === null)) && (await S()) === 'running', 'it says running but its clock stands still: a touch starts it afresh', await S());
  await page.close();
  // Warzone: a match does not stop when you leave, and there is no Resume to press: any touch must do
  { const p = await ctx.newPage(), DB = require('./fakedb.js')(); p.on('pageerror', (e) => errs.push('warzone: ' + e.message)); await DB.attach(p);
    await p.addInitScript((db) => { const auth = { currentUser: { uid: 'ua' }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() }; window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, DB.script);
    await p.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
    await p.goto(BASE + '/e63334287a3deaa3/warzone/?map=crossroads'); await p.waitForFunction('window.__ready === true', null, { timeout: 180000 }); const st = () => p.evaluate(() => window.__ctx ? window.__ctx.state : 'none');
    await p.evaluate(() => { MO.R.render = () => {}; document.getElementById('mp-go').click(); }); await p.waitForFunction(() => MO.mp.state === 'lobby', null, { timeout: 60000 }); await p.touchscreen.tap(20, 380); await p.evaluate(() => document.getElementById('mp-start').click());
    await p.waitForFunction(() => MO.mp.state === 'match' && MO.mission.state === 'play', null, { timeout: 120000 }); await p.touchscreen.tap(300, 200); await sleep(300); check((await st()) === 'running', 'Warzone: sound is on in a match', await st());
    await p.evaluate(() => __leave()); await sleep(200); const gone = await p.evaluate(() => __ctx.state); await p.evaluate(() => __back()); await sleep(250); const back = await st(); await p.touchscreen.tap(300, 200); await sleep(300);
    check(gone !== 'running' && back !== 'running' && (await st()) === 'running', 'Warzone: left in a match, the first touch brings it back', [gone, back, await st()]); }
  check(!errs.length, 'no errors', errs.slice(0, 3)); await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})();
