// Plays the game from chapter to chapter in one page, menus and all, and says how it went.
//   python3 -m http.server 8000 (from the repo's root), then
//   node whole.js <first chapter> <last> <low|medium|high> [skip scenes 0|1] [folder for the pictures]
//   PHONE=1 plays on a phone's screen held sideways (PHONE=390x844: upright), with the touch buttons up
//   KILL=1 knocks the player out three seconds after every new goal: does every one of them bring the player back?
//   HOOK=file.js loads a script of your own into the page first (to count or to log something)
//   OPEN=1 with the flight that opens a new game, before chapter 1
//   LATE=4 skips every scene after four seconds of it instead of at once, LATE=any1 each at a moment of its own (any2, any3 ... others): does what a scene set going get to its end?
//   SEED=7 the same dice and the same clock every time, and a line every five seconds of play with the place, the hull and the boss. One chapter at a time (3 3, not 1 5).
//     Two versions with the same rules print the same lines: that shows whether a change meant only for the eye has touched the play. Run it with both and compare the SAME lines (diff)
//   DIFF=easy|hard, FLASH=0 (no flashes) and, with 'patrol' for the chapters, NIGHT=3 (every third night the Breakwater is out again)
// 1 to 5 takes two or three minutes for about half an hour of play. It prints a line whenever the goal or the save point changes, STUCK
// (and stops) when nothing has changed for a few minutes of play, SHOWS when something that is meant to be hidden can be seen, and at each end card its text and what is held in memory: the texture
// count should not climb from chapter to chapter.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , A = 1, Z = 5, Q = 'low', SKIP = 1, OUT = require('os').tmpdir()] = process.argv, ORIGIN = 'http://127.0.0.1:' + (process.env.PORT || 8000), t0 = Date.now();
const PHONE = process.env.PHONE, [W, H] = PHONE ? (/x/.test(PHONE) ? PHONE : '844x390').split('x').map(Number) : [960, 540];
const src = f => fs.readFileSync(path.join(__dirname, f), 'utf8'), say = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0) + 's', ...a);

// in the page: time by hand, nothing drawn
const clock = () => {
  const R = SR.R, draw = R.draw; window.__downs = 0; SR.on('playerDown', () => window.__downs++);
  const quiet = dt => { SR.emit('drawn', dt); R.flash.multiplyScalar(Math.exp(-dt * 9)); for (let i = R.bolts.length; i--;) if ((R.bolts[i].t += dt) > .9) R.bolts.splice(i, 1); };
  let sc = null, since = 0, wait = 0, seed = 1; const late = () => {   // whoever skips lets go of the button until a scene has run for a while
    const any = /^any/.test(window.__late); if (SR.scene !== sc) { sc = SR.scene; since = 0; if (any) { if (seed === 1) seed = 7 + 31 * +window.__late.slice(3); seed = seed * 16807 % 2147483647; } wait = any ? seed / 2147483647 * 18 : +window.__late; }
    since += 1 / 60; if (sc && since < wait && SR.In.fake) SR.In.fake.jump = 0;
  };
  window.__play = t => {
    let i, n = t * 60 | 0; R.draw = quiet;
    for (i = 0; i < n && !SR.Menu.at && SR.G.running; i++) { if (window.__bot) __bot(1 / 60); if (window.__late) late(); if (window.__kill) __kill(1 / 60); SR.In.update(1 / 60); SR.Main.tick(1 / 60); }
    R.draw = draw; const out = new Set(); R.scene.traverseVisible(o => { if (o.isMesh && o.userData.off) out.add(o.name || o.type); }); if (out.size) console.warn('SHOWS, and should be hidden: ' + [...out].slice(0, 6).join(', '));
    return i / 60;
  };
  window.__look = () => { R.draw = draw; SR.Main.tick(1 / 600); };
};
// SEED: from the first line of the page on every throw of the dice comes from one row of numbers …
const dice = seed => {
  let s = 1; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; window.__again = () => { s = seed; };
};
// … which begins again when play begins. Sounds, and whatever happens between two steps, throw their own (when that is hangs on what has been downloaded); the clock follows the steps
const twin = () => {
  let q = 99, ms = 0, last = -1, on = 0; const one = Math.random, other = () => (q = q * 16807 % 2147483647) / 2147483647, t0 = performance.now(), tick = SR.Main.tick, play = window.__play; __again();
  Math.random = () => on ? one() : other(); window.__play = t => { on = 1; try { return play(t); } finally { on = 0; } };
  for (const k in SR.Audio) if (typeof SR.Audio[k] === 'function') { const f = SR.Audio[k]; SR.Audio[k] = function () { const was = on; on = 0; try { return f.apply(this, arguments); } finally { on = was; } }; }
  const voice = SR.Audio.voice; SR.Audio.voice = function () { const h = voice.apply(this, arguments); if (h) h.time = () => null; return h; };   // the faces go by the line's own seconds then
  SR.Main.tick = dt => { ms += dt * 1000; return tick.call(SR.Main, dt); }; performance.now = () => t0 + ms;
  SR.on('drawn', () => { const G = SR.G, P = G.player, b = G.foes.find(f => f.kind === 'breakwater' || f.kind === 'hermit'), k = Math.floor(G.time / 5); if (P && k !== last) { last = k; console.info('SAME ' + SR.Menu.id + ' ' + G.time.toFixed(2) + ' s at ' + P.pos.toArray().map(v => v.toFixed(2)).join() + ' hull ' + (P.hp || 0).toFixed(1) + (b ? ' boss ' + b.hp.toFixed(1) + ' ' + b.mode : '')); } });
};
// one player for each chapter; on foot and in the Kettle the walker, in the bird the flyers
const player = () => {
  window.__bot = dt => {
    const P = SR.G.player, id = SR.Menu.id, as = k => { window.Pil = __p[k]; return __b[k](dt); };
    if (id === 'patrol' || id === 1 && P && P.kind === 'bird') return as('patrol'); if (id >= 4) return as('ch' + id); if (id === 3 && !SR.Build.cur && P && P.kind === 'bird') return as('ch3');
    Bot.pilot = id === 2 ? 0 : 1; Bot.war = Bot.march = id === 2; return __b.foot(dt);
  };
};
const killer = () => {
  const seen = {}; let t = 0, down = 0, told = 0, was = '';
  window.__kill = dt => {
    const G = SR.G, P = G.player, goal = SR.Hud.goalText, at = SR.Menu.id + ' | ' + goal; if (!P) return;
    if (P.dead) { down += dt; if (down > 12 && !told) { told = 1; console.warn('STAYS DOWN: ' + at); } return; }
    if (down > 0) { console.warn('up again after ' + down.toFixed(1) + ' s: ' + at + ', save point ' + SR.Menu.cp); down = told = 0; }
    if (P.kind !== 'bird' && P.kind !== 'kettle' || G.cine || P.god || P.frozen || P.safe > 0 || !goal) return;
    if (at !== was) { was = at; t = 0; } t += dt; if (t < 3 || seen[at]) return;
    seen[at] = 1; P.hp = Math.min(P.hp, 5); P.hurt(500, { kind: 'blast', dir: new THREE.Vector3(0, 0, 1), at: P.cpos.clone(), force: 3, from: P.cpos.clone() });
  };
};
const state = () => {
  const G = SR.G, P = G.player, i = SR.R.renderer.info; if (window.gc && SR.Menu.at) gc();
  return { at: SR.Menu.at, run: G.running, id: SR.Menu.id, t: Math.round(G.time || 0), goal: SR.Hud.goalText || '', cp: SR.save.cp, hp: P ? Math.round(P.hp || 0) : null, pos: P ? P.pos.toArray().map(Math.round).join(',') : '', scene: !!G.cine, downs: window.__downs, err: window.__sr && __sr.err,
    memory: i.memory.geometries + ' geometries, ' + i.memory.textures + ' textures, ' + Math.round(performance.memory.usedJSHeapSize / 1e6) + ' MB' };
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const save = { v: 1, ch: +A || 5, done: {}, best: process.env.OPEN ? {} : { open: 1 }, livery: 0, cpc: 0, cp: 0 }; for (let i = 1; i < (+A || 6); i++) save.done[i] = { t: 600 };   // best.open: without the opening
  if (process.env.NIGHT) save.best.patrol = { nights: process.env.NIGHT - 1, lamps: 0, most: 0, runs: {} }; const set = { difficulty: process.env.DIFF || 'normal', flashes: process.env.FLASH !== '0' };
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: !!PHONE, isMobile: !!PHONE, storageState: { cookies: [], origins: [{ origin: ORIGIN, localStorage: [{ name: 'stormrig:save', value: JSON.stringify(save) }, { name: 'stormrig:settings', value: JSON.stringify(set) }] }] } }), page = await ctx.newPage(); let said = 0;
  page.on('console', m => { if (m.type() !== 'log' && !/GL Driver Message|experimental SIMD|Failed to load resource/.test(m.text()) && said++ < (process.env.HOOK || process.env.SEED ? 9000 : 60)) say('  ', m.text().slice(0, 500)); });
  page.on('pageerror', e => { if (said++ < (process.env.HOOK ? 900 : 60)) say('ERROR', (e.stack || e.message).slice(0, 900)); });
  page.on('response', r => { if (r.status() >= 400) say('MISSING', r.status(), r.url().slice(-90)); });
  await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort());
  if (process.env.SEED) await page.addInitScript(dice, +process.env.SEED);
  await page.goto(ORIGIN + '/e63334287a3deaa3/stormrig/?test&q=' + Q + '&ch=' + A + (PHONE ? '&touch' : ''), { waitUntil: 'load' });
  const running = () => page.waitForFunction('window.SR && SR.G && SR.G.running && !SR.Menu.at || window.__sr && __sr.err', null, { timeout: 180000, polling: 100 }); await running();
  await page.evaluate(clock); if (process.env.SEED) await page.evaluate(twin); if (process.env.LATE) await page.evaluate(`window.__late = '${process.env.LATE}'; 1`); if (process.env.KILL) await page.evaluate(killer);
  for (const f of ['bot.js', 'war.js']) await page.evaluate(src(f)); await page.evaluate('Bot.skip = ' + SKIP + '; window.__p = {}; window.__b = { foot: window.__bot }; 1'); await page.evaluate(src('pilots/ace.js'));
  for (const k of ['ch3', 'ch4', 'ch5', 'patrol']) { await page.evaluate(src('pilots/' + k + '.js')); await page.evaluate(`Pil.skip = ${SKIP}; __p.${k} = window.Pil; __b.${k} = window.__bot; 1`); }
  await page.evaluate(player); if (process.env.HOOK) await page.evaluate(fs.readFileSync(process.env.HOOK, 'utf8')); say('running');
  const shot = async n => { await page.waitForTimeout(500); await page.screenshot({ path: path.join(OUT, 'stormrig-' + Q + '-' + n + '.png') }); };
  let last = '', same = 0;
  for (; ;) {
    await page.evaluate('__play(5)'); const r = await page.evaluate(state), key = [r.id, r.goal, r.scene, r.at, r.cp].join('|');
    if (r.err) { say('ERROR', r.err); break; }
    if (r.id > +Z) { say('chapter', Z, 'has run straight on into', r.id, '| down', r.downs, '|', r.memory); break; }   // (chapter 1 has no end card)
    if (key !== last) { say('chapter', r.id, 'at', r.t, 's, save point', r.cp + (r.scene ? ' [scene]' : ''), '|', r.goal || '-', '| hp', r.hp, 'at', r.pos, '| down', r.downs); last = key; same = 0; }
    else if (++same > (r.id === 5 ? 60 : 42)) { say('STUCK', JSON.stringify(r)); await page.evaluate('__look()'); await shot('stuck'); process.exitCode = 1; break; }
    if (r.at === 'end') {
      await page.evaluate('for (var i = 0; i < 100; i++) { SR.In.update(1 / 60); SR.Main.tick(1 / 60); } 1');   // the world goes on behind the card
      say('END of', r.id, '|', await page.evaluate("document.getElementById('screens').innerText.replace(/\\n+/g, ' · ').slice(0, 300)"), '|', r.memory); await shot('end-' + r.id);
      if (r.id === 'patrol' || +r.id >= +Z) break;
      await page.evaluate("(function () { var l = [].slice.call(document.querySelectorAll('#screens button')); (l.find(function (b) { return /Next/.test(b.textContent); }) || l[0]).click(); })()"); await page.waitForTimeout(600); await running(); last = '';
    } else if (r.at || !r.run) await running();   // gone cold: the chapter starts again from its save point by itself
  }
  await browser.close(); say('over');
})().catch(e => { say('ERROR', e.stack || e.message); process.exit(1); });
