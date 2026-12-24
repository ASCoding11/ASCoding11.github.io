// A player who presses anything at any time: finds what stops the game, which whole.js, who plays properly, can't.
//   python3 -m http.server 8000 (from the repo's root), then
//   PORT=8000 node tests/masher.js <chapter|patrol> <save point> <seconds of play> [seed] [low|medium|high]
//   PORT=8000 node tests/masher.js all 0 200 [seed] [quality] every save point there is (about ten minutes)
//   PHONE=390x844 or 844x390 on a phone's screen · DIFF=easy|hard
// Most of the time the test players of whole.js play, so that it gets somewhere. In between, every few seconds, one of these: all keys at random, one key
// hammered, nothing at all, a scene skipped, the window turned or pulled about, the player knocked out, or the pause menu, where it presses whatever button there is (restart, settings, another
// language, quit to the title and in again somewhere else). Then two minutes without any mischief: does the game still go on?
// It prints TROUBLE with the last things it did for: anything thrown, a place or a hull that is no number, somebody fallen out of the world, a menu that
// can't be left, nothing running any more. A line at the end says what was pressed and how much is held in memory. It should print no TROUBLE.
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const [, , CH = 1, CP = 0, SECS = 120, SEED = 1, Q = 'low'] = process.argv, ORIGIN = 'http://127.0.0.1:' + (process.env.PORT || 8000), PHONE = process.env.PHONE, [W, H] = (PHONE || '960x540').split('x').map(Number);
const src = f => fs.readFileSync(path.join(__dirname, f), 'utf8');
// all: every save point of the game, three browsers at a time, each with dice of its own
if (CH === 'all') {
  const jobs = [[1, 4], [2, 8], [3, 5], [4, 7], [5, 4], ['patrol', 6]].flatMap(([c, n]) => [...Array(n).keys()].map(p => [c, p])); let bad = 0, at = 0;
  const next = () => { const j = jobs[at++]; if (!j) return Promise.resolve(); return new Promise(ok => { const k = require('child_process').spawn(process.execPath, [__filename, j[0], j[1], SECS, +SEED * 1000 + at, Q], { stdio: 'inherit' }); k.on('exit', c => { if (c) bad++; ok(); }); }).then(next); };
  Promise.all([next(), next(), next()]).then(() => { console.log(bad ? bad + ' of ' + jobs.length + ' in trouble' : 'all ' + jobs.length + ' fine'); process.exit(bad ? 1 : 0); }); return;
}

const mash = async ({ seed, secs }) => {
  let s = (seed * 48271 + 11) % 2147483647; const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, pick = l => l[rnd() * l.length | 0], wait = ms => new Promise(r => setTimeout(r, ms)), G = SR.G, M = SR.Main;
  for (let i = 0; i < 5; i++) rnd(); const did = [], count = {}, trouble = [], KEYS = ['fire', 'aim', 'use', 'jump', 'sprat', 'sprint', 'melee', 'storm', 'crouch', 'beam', 'objective', 'ok'];
  const say = t => { did.push(SR.Menu.id + '/' + SR.Menu.cp + ' ' + (G.time || 0).toFixed(1) + ' ' + t); if (did.length > 12) did.shift(); const k = t.split(' ')[0]; count[k] = (count[k] || 0) + 1; };
  const bad = t => { if (trouble.length < 8) { trouble.push(t); console.warn('TROUBLE ' + t + '\n      goal: ' + (SR.Hud.goalText || '-') + (G.cine ? ' [scene]' : '') + ', player: ' + (G.player && G.player.kind) + ', before it: ' + did.join(' | ')); } };
  addEventListener('error', e => bad('page error: ' + (e.error && e.error.stack || e.message).slice(0, 600))); addEventListener('unhandledrejection', e => bad('promise: ' + (e.reason && e.reason.stack || e.reason + '').slice(0, 600)));
  const was = console.error; console.error = (...a) => { bad('console.error: ' + a.join(' ').slice(0, 600)); was.apply(console, a); };
  const real = SR.R.draw; SR.R.draw = dt => { SR.emit('drawn', dt); SR.R.flash.multiplyScalar(Math.exp(-dt * 9)); for (let i = SR.R.bolts.length; i--;) if ((SR.R.bolts[i].t += dt) > .9) SR.R.bolts.splice(i, 1); };
  SR.R.setQuality = q => say('quality ' + (q || 'auto'));   // (in the game that loads the page again)
  let kind = 'bot', until = 0, fake = null, n = 0, left = secs * 60, calm = 0, cold = 0, menus = 0, still = 0, mark = '', looks = 0;
  const step = () => {
    n++; try {
      if (kind === 'bot') { if (window.__bot) __bot(1 / 60); } else SR.In.fake = kind === 'tap' ? (n % 8 < 3 ? fake : {}) : Object.assign({}, fake);
      SR.In.update(1 / 60); M.tick(1 / 60); return true;
    } catch (e) { bad('thrown: ' + (e.stack || e).slice(0, 700)); return false; }
  };
  const num = (v, what) => { if (v && !isFinite(v.x + v.y + v.z)) { bad('no number: the place of ' + what); return true; } };
  const check = () => {
    const P = G.player; if (!P || !P.pos) return; if (num(P.pos, 'the player') || num(SR.Cam.pos, 'the camera')) return; if (P.hp !== undefined && !isFinite(P.hp)) bad('no number: the hull'); if (P.pos.y < -60 || P.pos.y > 900) bad('the player is out of the world at ' + P.pos.toArray().map(Math.round));
    for (const a of G.actors) if (a && a.pos && num(a.pos, a.kind || a.name || 'somebody')) return;
  };
  const deed = () => {
    if (calm) { kind = 'bot'; until = 600; return; } const r = rnd(), P = G.player; fake = {};
    if (kind !== 'bot') { kind = 'bot'; until = 60 * (1 + rnd() * rnd() * 14) | 0; return; }
    if (r < .52) { kind = 'keys'; KEYS.forEach(k => { if (rnd() < .27) fake[k] = 1; }); fake.stick = [rnd() * 2 - 1, rnd() * 2 - 1]; fake.look = [(rnd() - .5) * .12, (rnd() - .5) * .07]; until = 60 * (.3 + rnd() * 2.6) | 0; say('keys ' + Object.keys(fake).filter(k => fake[k] === 1).join('+')); return; }
    if (r < .66) { kind = 'tap'; const k = pick(KEYS); fake[k] = 1; until = 60 + rnd() * 90 | 0; say('tap ' + k); return; }
    if (r < .72) { kind = 'none'; until = 60 * (2 + rnd() * 6) | 0; say('nothing'); return; }
    if (r < .82) { kind = 'skip'; fake.jump = 1; until = 60; say('skip' + (SR.scene ? ' (a scene)' : '')); return; }
    if (r < .85) { kind = 'size'; until = 30; return; }
    if (r < .91 && P && P.hurt && !G.cine && !P.dead && !P.god && !P.frozen && (P.kind === 'bird' || P.kind === 'kettle')) { say('down'); try { P.hp = Math.min(P.hp, 5); P.hurt(500, { kind: 'blast', dir: new THREE.Vector3(0, 0, 1), at: P.cpos.clone(), force: 3, from: P.cpos.clone() }); } catch (e) { bad('thrown: ' + (e.stack || e).slice(0, 700)); } kind = 'bot'; until = 30; return; }
    kind = 'pause'; fake.pause = 1; until = 2; say('pause');
  };
  // the phone is turned, the window pulled about, or put away altogether (then it has no size at all); and a real picture after it
  const size = async () => {
    const [w, h] = pick([[960, 540], [540, 960], [844, 390], [390, 844], [320, 568], [1500, 420], [0, 0]]); say('size ' + w + 'x' + h); kind = 'bot'; const put = (w, h) => { for (const [k, v] of [['innerWidth', w], ['innerHeight', h]]) Object.defineProperty(window, k, { configurable: true, writable: true, value: v }); dispatchEvent(new Event('resize')); };
    if (w) { const iw = innerWidth; await __size(w, h); for (let i = 0; i < 40 && innerWidth === iw && iw !== w; i++) await wait(25); if (innerWidth !== w) put(w, h); } else put(0, 0);
    for (let i = 0; i < 12; i++) if (!step()) break; if (w) { try { real(1 / 60); } catch (e) { bad('thrown by the picture: ' + (e.stack || e).slice(0, 700)); } } else { check(); put(960, 540); await __size(960, 540); await wait(60); } for (let i = 0; i < 12; i++) if (!step()) break; check();
    const c = SR.R.camera, m = c.projectionMatrix.elements; if (!m.every(isFinite) || !isFinite(c.fov) || !(c.fov > 5 && c.fov < 150)) bad('no number: the camera\'s lens after ' + w + 'x' + h);
  };
  const menu = async () => {   // whatever button there is; on the settings page the switches too
    const at = SR.Menu.at, all = [...document.querySelectorAll('#screens button, #screens input')].filter(b => !b.disabled && b.offsetParent), home = all.filter(b => b.classList.contains('go') || b.classList.contains('rdy')); if (!all.length) { await wait(60); if (++menus > 400) bad('no button on the page ' + at); return; }
    const b = calm || ++menus > 25 ? home[0] || all[all.length - 1] : pick(all); if (b.type === 'checkbox') { b.click(); say('switch'); } else if (b.type === 'range') { b.value = b.min + rnd() * (b.max - b.min); b.dispatchEvent(new Event('input')); say('slider'); } else { say('press "' + b.textContent.trim().slice(0, 26) + '" on ' + at); b.click(); }
    if (menus > 300) bad('the menus can\'t be left: ' + at); await wait(20 + rnd() * 160); if (SR.In.keys && SR.In.keys.isOpen && SR.In.keys.isOpen()) { const k = [...document.querySelectorAll('.kb-overlay button')]; if (rnd() < .6 && k.length) { pick(k).click(); await wait(30); document.dispatchEvent(new KeyboardEvent('keydown', { code: pick(['KeyG', 'KeyW', 'Digit4', 'Escape']), key: 'g', bubbles: true })); await wait(40); } say('keys-panel'); SR.In.keys.close(); }
  };
  while (left > 0 && trouble.length < 4) {
    if (SR.Menu.at) { cold = 0; await menu(); continue; }
    if (!G.running || !G.player) { if (++cold > 4000) { bad('nothing runs any more'); break; } if (!step()) break; await wait(15); continue; }
    cold = 0; menus = 0; if (until <= 0) deed(); if (kind === 'size') { await size(); continue; }
    for (let i = 0; i < 30 && until > 0 && !SR.Menu.at && G.running; i++) { if (!step()) break; until--; left--; } check();
    if (!calm && left < 7200) { calm = 1; until = 0; SR.In.fake = null; say('calm'); SR.settings.difficulty = 'normal'; }
    if (calm && ++looks % 20 === 0) { const P = G.player, k = P ? [SR.Menu.id, SR.Hud.goalText, SR.Menu.cp, !!G.cine, P.pos.toArray().map(v => Math.round(v / 2))].join() : ''; still = k === mark ? still + 1 : 0; mark = k; if (still === 8) bad('nothing moves for 80 s: ' + k); }
    await wait(0);
  }
  console.error = was; if (window.gc) { gc(); await wait(200); gc(); } const i = SR.R.renderer.info.memory; return { left, trouble: trouble.length, at: SR.Menu.id + ' save point ' + SR.Menu.cp + ', "' + (SR.Hud.goalText || '-') + '"', did: count, memory: i.geometries + ' geometries, ' + i.textures + ' textures, ' + Math.round(performance.memory.usedJSHeapSize / 1e6) + ' MB' };
};

(async () => {
  const browser = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required', '--mute-audio', '--enable-precise-memory-info', '--js-flags=--expose-gc'] });
  const save = { v: 1, ch: 5, done: { 1: { t: 600 }, 2: { t: 600 }, 3: { t: 600 }, 4: { t: 600 } }, best: { open: 1 }, livery: 0, cpc: 0, cp: 0 }, set = { difficulty: process.env.DIFF || 'normal' };
  const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: !!PHONE, isMobile: !!PHONE, storageState: { cookies: [], origins: [{ origin: ORIGIN, localStorage: [{ name: 'stormrig:save', value: JSON.stringify(save) }, { name: 'stormrig:settings', value: JSON.stringify(set) }] }] } }), page = await ctx.newPage(), t0 = Date.now();
  page.on('console', m => { if (/TROUBLE/.test(m.text())) console.log(m.text().slice(0, 2400)); }); page.on('response', r => { if (r.status() >= 400) console.log('MISSING', r.status(), r.url().slice(-90)); }); await page.route(/fonts\.(googleapis|gstatic)\.com/, r => r.abort()); await page.exposeFunction('__size', (width, height) => page.setViewportSize({ width, height }));
  await page.goto(ORIGIN + '/e63334287a3deaa3/stormrig/?test&q=' + Q + '&ch=' + CH + '&cp=' + CP + (PHONE ? '&touch' : ''), { waitUntil: 'load' }); await page.waitForFunction('window.SR && SR.G && SR.G.running && !SR.Menu.at || window.__sr && __sr.err', null, { timeout: 180000, polling: 100 });
  for (const f of ['bot.js', 'war.js']) await page.evaluate(src(f)); await page.evaluate('Bot.skip = 0; window.__p = {}; window.__b = { foot: window.__bot }; 1'); await page.evaluate(src('pilots/ace.js'));
  for (const k of ['ch3', 'ch4', 'ch5', 'patrol']) { await page.evaluate(src('pilots/' + k + '.js')); await page.evaluate(`Pil.skip = 0; __p.${k} = window.Pil; __b.${k} = window.__bot; 1`); }
  await page.evaluate(() => { window.__bot = dt => { const P = SR.G.player, id = SR.Menu.id, as = k => { window.Pil = __p[k]; return __b[k](dt); }; if (id === 'patrol' || id === 1 && P && P.kind === 'bird') return as('patrol'); if (id >= 4) return as('ch' + id); if (id === 3 && !SR.Build.cur && P && P.kind === 'bird') return as('ch3'); Bot.pilot = id === 2 ? 0 : 1; Bot.war = Bot.march = id === 2; return __b.foot(dt); }; });
  let r; const work = page.evaluate(mash, { seed: +SEED, secs: +SECS + 120 }), over = new Promise(y => setTimeout(y, 1000 * (process.env.MAX || 560), 'time'));
  try { r = await Promise.race([work, over]); } catch (e) { console.log('TROUBLE the page went away: ' + e.message.slice(0, 300)); }
  if (r === 'time') { r = await Promise.race([page.evaluate('JSON.stringify([SR.Menu.at, SR.G.running, SR.Menu.id, SR.Menu.cp, SR.Hud.goalText, Math.round(SR.G.time)])'), new Promise(y => setTimeout(y, 9000, 'the page does not answer'))]); console.log('(stopped after ' + (process.env.MAX || 560) + ' s: ' + r + ')'); }
  else console.log('from ' + CH + '/' + CP + ' seed ' + SEED + ' ' + Q + ', ' + ((Date.now() - t0) / 1000).toFixed(0) + ' s: ' + JSON.stringify(r)); await browser.close(); process.exit(r && r.trouble || r === 'time' ? 1 : 0);
})().catch(e => { console.log('TROUBLE ' + (e.stack || e.message)); process.exit(1); });
