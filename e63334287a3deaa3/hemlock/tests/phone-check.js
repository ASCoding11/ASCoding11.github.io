/*
 * Starving Trials' touch buttons and pause screen, checked in a real browser:
 * `node e63334287a3deaa3/hemlock/tests/phone-check.js` from the repo root (it serves the folder itself; needs
 * Playwright). Its parts; name one to run it alone:
 *   labels  in English and Spanish, on a phone upright, sideways and a small one sideways: every word is inside its round
 *           button (its corners too), no two buttons touch, and the buttons are the size they always were. The page's
 *           fonts are blocked, so the words are as wide as they get.
 *   start   the words under the countdown, in both languages at the same sizes, touch no button and stay on the screen,
 *           and are at most two lines on a phone held sideways
 *   pause   the words across the middle (the countdown, a banner) are not seen on the pause screen, and carry on from
 *           where they were afterwards
 *   belt    a tap on each belt slot of a phone, both ways up, holds what is in it; the Map, the Pack and the Log are never
 *           open over each other
 *   tips    a new player's first tips on a phone lie over no button, stick or countdown
 *   book    on a computer every page of the logbook can be read to its end with the wheel and with the arrow keys, it says
 *           which keys, and the names of the four bars stay clear of the bars, in both languages
 *   climb   up a tree with forward held to the top and after: still in the branches; let go and pressed again, you walk off
 *   stone   with your back to the tall stone in the middle, the Spire or a broken pillar, you still see yourself, and nothing solid is
 *           drawn over you; a step away and it is as solid as ever
 *   new     a newcomer starts on Easy and anyone with saved settings keeps theirs; the logbook says the deadly foods change;
 *           bandages go on the belt; matches, wins and best place are kept, shown on the menu and the end screen, and fit
 *   music   it plays in a match and not on the menu, tightens as the fog comes, stays well under the sounds, can be turned off, and a
 *           win has its own tune (what comes out is measured, not heard)
 *   night   the winner at night is lit: their picture is brighter than without it, and by day nothing changes
 *   food    the Eat key takes what is always safe first, and wild food only on a second press
 *   boar    sword, axe, spear and knife all hit a boar at your feet while you look about where a player looks
 *   goals   each personal goal (js/goals.js) is reached by doing it and by nothing less, its title can be worn, and the list fits
 *   survive safe wild food and sleep mend you, and an empty stomach weakens you without killing
 *   titles  online the others see your title in the room and on the end screen; only its goal's id is sent, and an unknown one is ignored
 *   mouse   on a computer a real click on Play solo, on Start the match and on Play again does what it says: the game never holds the
 *           mouse while a page with buttons is up, also when the browser hands it over late, and has it once you play
 *   fair    each level's own breather after a hit, softer blows and start left alone (js/core.js: LEVELS), the fog that hurries for the
 *           last three, sleep that heals less unseen, and second place, which stays on the end screen
 *   warn    what is said about a danger is true where you stand, the same in the title and the line, and "no fog" leads round a fire
 *   small   the small things: what a button that does nothing says, climbing down, food the logbook has cleared, two messages at a
 *           time, the word after a parry, drowning in a flood, and "You" for the player it happened to
 *   fits    on phones: messages, belt, buttons and the danger line clear of each other, the sleep words under nothing, the end screen's
 *           buttons always on the screen
 *   map     on a phone the map is shut by its cross or a tap anywhere on it, as it lies over its own button; the line under GO lies
 *           on no button
 *   kinds   every match has all four kinds of contender and a wild side, the same from the same seed, none when the host is an older
 *           page; a kind is in the logbook once you have met one and not before; both languages
 *   reach   on phones upright and sideways, short ones too, no button covers any of another, and a finger on it reaches it
 *   shut    whatever opens on a phone (Pack, Log, Menu, Settings, Your look, the end screen) can be shut again by a tap on what shows
 *   after   once the match is won nothing hurts anybody; whoever dies asleep sees the match they watch
 *   hybrid  a laptop that also takes a finger: mouse, keys and clicks as on any computer, touch buttons once a finger is used, and back
 *   host    online: the host can't end the others' match with Play again, and whoever watches with the pause menu open gets the end screen
 *   signs   each kind of bot wears its sign (js/body.js: B.sign), no person does, and it shows at 15 m for no more draw calls
 *   called  the crows send only someone who can come (not one hiding, asleep, up a tree or running away), a lurker comes too, any fight
 *           starts the count again, whoever was called doesn't go home after the first blow, and nobody is sent into a storm
 *   freeze  online, a page stands still for 13 seconds or for 6: never two hosts of one match, and whoever is out of it is told;
 *           13 seconds while the match is being got ready put nobody out
 *   stay    the crows online, with two pages: the host hears of a guest's fights, warns them on their own page before it sends
 *           anybody, and says nothing when there is no bot to come
 *   crows   whoever stays in one place is warned, then looked for; not if they move from place to place
 *   early   a crate comes down in the first minute near a person, changing no other danger; a boar left alone goes after two charges
 *   away    a call or another app with thumbs on the glass: a solo match waits, he stands still afterwards, and it goes on; the graphics
 *           taken and given back: the same picture again; never given back: a Reload button
 *   short   a phone upright with hardly any height, with arrows to shoot, in both languages: buttons, belt, bars and arrows lie on nothing
 *           and on the screen; tapping Pack picks nothing up; the map's words can be read
 *   won     nothing to pick up and no fog to flee once the match is over
 * SHOTS=<folder> keeps pictures of the screen.
 * CHROME=<path> runs it in that browser. `book` needs the full one: Playwright's small headless one (1243) dies when a list over
 * the 3D scene scrolls; the full one, and so a player's, does not.
 */
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../../..'), G = '/e63334287a3deaa3/hemlock/', TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json' };
let bad = 0, good = 0, base = '';
const ok = (c, what, extra) => { if (c) good++; else { bad++; console.log('FAIL', what, extra === undefined ? '' : JSON.stringify(extra)); } };
const server = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (!f.startsWith(ROOT)) { r.writeHead(403); return r.end(); } if (f.endsWith('/')) f += 'index.html'; fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream' }); r.end(d); }); });
const shot = (p, name) => process.env.SHOTS ? p.screenshot({ path: path.join(process.env.SHOTS, name + '.png') }) : null;
async function page(b, w, h, touch) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch }), p = await c.newPage();
  p.on('pageerror', e => ok(false, 'page error', e.message)); p.on('console', m => { if (m.type() === 'error' && !/Failed to load|net::/.test(m.text())) ok(false, 'console error', m.text().slice(0, 400)); });
  await p.route(u => !u.href.startsWith(base), r => r.abort());
  await p.goto(base + G + '?test&solo&seed=3'); await p.waitForFunction('window.__HK__ && HK.Match.phase !== "menu" && !LoadScreen.up', null, { timeout: 120000 }); return p;
}
const SIZES = { tRun: 52, tCr: 52, tAtk: 84, tBlk: 68, tJmp: 60, tUse: 60, tMenu: 46, tPack: 46, tLog: 46, tMap: 46, tEat: 46, tSleep: 46, tThrow: 46 };
const buttons = p => p.evaluate(() => [...document.querySelectorAll('#touch .tb')].map(e => {
  const r = e.getBoundingClientRect(), g = document.createRange(); g.selectNodeContents(e); const t = g.getBoundingClientRect(), cx = r.x + r.width / 2, cy = r.y + r.height / 2;
  return { id: e.id, w: r.width, h: r.height, x: cx, y: cy, word: e.textContent, px: parseFloat(getComputedStyle(e).fontSize), far: Math.max(...[t.left, t.right].flatMap(x => [t.top, t.bottom].map(y => Math.hypot(x - cx, y - cy)))), on: r.x >= 0 && r.y >= 0 && r.right <= innerWidth && r.bottom <= innerHeight };
}));
const wait = (p, ms) => p.waitForTimeout(ms), playing = async p => { await p.evaluate(() => { HK.Match.t0 = HK.now() - 1; }); await p.waitForFunction('HK.Match.phase === "play"', null, { timeout: 240000 }); await p.evaluate(() => { for (const c of HK.Match.chars) if (!c.isLocal) c.step = () => {}; HK.Match.me.hurt = () => {}; }); };
// two pages in one room, over a stand-in database: pair(b) gives open(uid), the first in is the host
// (first: something to run in each page before its own scripts)
const pair = (b, first) => {
  const DB = require('../../ironveil/tests/fakedb.js')(), open = async (uid, later) => { const c = await b.newContext({ viewport: { width: 480, height: 300 } }), p = await c.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => ok(false, 'page error', String(e.stack).slice(0, 300))); await DB.attach(p);
      if (first) await p.addInitScript(first);
      await p.addInitScript(([uid, db]) => { window.HK_ONLINE = true; sessionStorage.setItem('hemlock:preview', '1'); localStorage.setItem('hemlock:settings', JSON.stringify({ v: 1, name: uid, quality: 'low' })); const auth = { currentUser: { uid }, onAuthStateChanged: f => { setTimeout(f, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() }; window.firebase = { apps: [1], initializeApp() {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, [uid, DB.script]);
      await p.route('**/netrelay-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await p.route(u => !u.href.startsWith(base), r => r.abort()); await p.goto(base + G + '?test'); await p.waitForFunction('window.__HK__ && !LoadScreen.up');
      p.join = async () => { await p.evaluate(() => { document.getElementById('room').value = 'hst1'; document.getElementById('btnJoin').click(); }); await p.waitForFunction('HK.UI.screen === "lobby"'); }; if (!later) await p.join(); return p; };
  return open;
};
const PARTS = {
  async away(b) {
    const p = await page(b, 750, 340, true), c = await p.context().newCDPSession(p), touch = (type, L) => c.send('Input.dispatchTouchEvent', { type, touchPoints: L.map((q, i) => ({ x: q[0], y: q[1], id: i })) }); await playing(p);
    const hide = on => p.evaluate(on => { Object.defineProperty(document, 'hidden', { configurable: true, get: () => on }); document.dispatchEvent(new Event('visibilitychange')); }, on), st = () => p.evaluate(() => { const m = HK.Match.me.pos; return { paused: !!__HK__.G.paused, screen: HK.UI.screen, x: m.x, z: m.z }; });
    const at = await p.evaluate(() => { const r = document.getElementById('stick').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await touch('touchStart', [at]); await touch('touchMove', [[at[0], at[1] - 45]]); await wait(p, 900); const go = await st(); await wait(p, 900); const on = await st(); ok(Math.hypot(on.x - go.x, on.z - go.z) > 0.3, 'the thumb walks him', [go, on]);
    await hide(true); await wait(p, 400); const a = await st(); await wait(p, 1200); const a2 = await st(); ok(a.paused && a.screen, 'the page goes away: the match waits', a); ok(Math.hypot(a2.x - a.x, a2.z - a.z) < 0.01, 'and he with it', [a, a2]);
    await hide(false); await wait(p, 300); ok((await st()).paused, 'back again: still waiting for you'); await p.evaluate(() => __HK__.G.pause(false)); await wait(p, 900); const r = await st(); await wait(p, 900); const r2 = await st(); ok(!r2.paused && Math.hypot(r2.x - r.x, r2.z - r.z) < 0.05, 'on again: he stands still, whatever became of the thumb', [r, r2]); await touch('touchEnd', []);
    // the graphics: taken and given back
    const px = () => p.evaluate(() => new Promise(done => requestAnimationFrame(() => { const v = document.getElementById('gl'), q = document.createElement('canvas'); q.width = 40; q.height = 20; __HK__.draw(); const g = q.getContext('2d'); g.drawImage(v, 0, 0, 40, 20); const d = g.getImageData(0, 0, 40, 20).data; let s = 0, n = 0; for (let i = 0; i < d.length; i += 4) { s += d[i] + d[i + 1] + d[i + 2]; n++; } done(Math.round(s / n / 3)); })));
    const lit = await px(); await p.evaluate(() => { const g = document.getElementById('gl').getContext('webgl2'); window.__x = g.getExtension('WEBGL_lose_context'); __x.loseContext(); }); await wait(p, 600); ok((await st()).paused, 'the graphics go: it waits');
    await p.evaluate(() => __x.restoreContext()); await wait(p, 1500); await p.evaluate(() => __HK__.G.pause(false)); await wait(p, 1500); { const now = await px(); ok(lit > 15 && Math.abs(now - lit) < lit * 0.25, 'and come back: the same picture', [lit, now]); } ok(await p.evaluate(() => document.getElementById('glost').hidden), 'with nothing to press');
    await shot(p, 'away-back'); await p.evaluate(() => { __x.loseContext(); }); await p.waitForFunction(() => !document.getElementById('glost').hidden, null, { timeout: 15000 }).then(() => ok(true), () => ok(false, 'they stay away: a Reload button')); await shot(p, 'away-gone'); await p.context().close();
  },
  async short(b) {
    for (const [w, h] of [[320, 460], [375, 553], [390, 620]]) { const p = await page(b, w, h, true); await playing(p); await p.evaluate(() => { const m = HK.Match.me; m.pack = m.pack || [null, null, null, null, null, null]; m.belt[0] = { type: 'bow', n: 1 }; m.arrowsN = 12; m.sel = 0; document.getElementById('msgs').textContent = ''; });
      for (const lang of ['en', 'es']) { await p.evaluate(l => BackRoomLang.set(l), lang); await wait(p, 1200); const say = w + 'x' + h + ' ' + lang;
        const r = await p.evaluate(() => { const L = [...document.querySelectorAll('#touch .tb, #stick, #belt, #ammo, #vitals')].map(e => { const q = e.getBoundingClientRect(); return { id: e.id, l: q.left, t: q.top, r: q.right, b: q.bottom, round: getComputedStyle(e).borderRadius === '50%' }; }).filter(q => q.r - q.l > 1), out = [];
          for (const a of L) if (a.l < -0.5 || a.t < -0.5 || a.r > innerWidth + 0.5 || a.b > innerHeight + 0.5) out.push(a.id + ' off the screen');
          for (let i = 0; i < L.length; i++) for (let j = 0; j < i; j++) { const a = L[i], b = L[j]; if (a.id === 'ammo' && b.id === 'belt' || b.id === 'ammo' && a.id === 'belt') continue; const c = q => [(q.l + q.r) / 2, (q.t + q.b) / 2, (q.r - q.l) / 2]; let d;
            if (a.round && b.round) { const x = c(a), y = c(b); d = x[2] + y[2] - Math.hypot(x[0] - y[0], x[1] - y[1]); } else if (a.round !== b.round) { const o = c(a.round ? a : b), q = a.round ? b : a; d = o[2] - Math.hypot(o[0] - Math.max(q.l, Math.min(o[0], q.r)), o[1] - Math.max(q.t, Math.min(o[1], q.b))); } else d = Math.min(Math.min(a.r, b.r) - Math.max(a.l, b.l), Math.min(a.b, b.b) - Math.max(a.t, b.t)); if (d > 1) out.push(a.id + ' on ' + b.id + ' by ' + d.toFixed(0)); }
          return { out, arrows: document.getElementById('ammo').textContent }; }); ok(!r.out.length && /12/.test(r.arrows), say + ': everything has its own place', r); await shot(p, 'short-' + w + '-' + lang); }
      const q = await p.evaluate(() => { const r = document.getElementById('tPack').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.touchscreen.tap(q[0], q[1]); await wait(p, 500); ok(await p.evaluate(() => HK.UI.packOpen && !document.querySelector('#pack .pick, #pack .slot.pick, #pack .on')), w + 'x' + h + ': Pack opens, and holds nothing yet'); await shot(p, 'short-pack-' + w); await p.evaluate(() => HK.UI.togglePack(false));
      const m = await p.evaluate(async () => { const P = CanvasRenderingContext2D.prototype, F = P.fillText, cv = document.getElementById('mapCv'); let least = 99; P.fillText = function () { if (this.canvas === cv) least = Math.min(least, parseFloat(/([\d.]+)px/.exec(this.font)[1])); return F.apply(this, arguments); }; HK.UI.toggleMap(true); await new Promise(r => setTimeout(r, 900)); P.fillText = F; return [least * cv.clientWidth / cv.width, cv.clientWidth, cv.width]; });
      ok(m[0] > 9.5 && m[0] < 20, w + 'x' + h + ': the map can be read', m); await shot(p, 'short-map-' + w); await p.context().close(); }
  },
  async food(b) {      // the Eat key: safe food first, and wild food only on a second press
    const p = await page(b, 960, 540, false); await playing(p);
    const r = await p.evaluate(async () => { const K = __HK__, me = HK.Match.me, out = {}, n = t => [...me.belt, ...(me.pack || [])].filter(s => s && s.type === t).reduce((a, s) => a + s.n, 0), go = k => { for (let i = 0; i < k; i++) { me.hp = 100; K.step(1); } }, clear = () => { me.belt.forEach((s, i) => { me.belt[i] = null; }); me.poison = null; };
      K.manual(true); HK.Match.chars.slice(1).forEach(q => q.pos.set(200, q.pos.y, 200)); clear(); HK.Match.toxic.redcap = 2; me.hunger = 20; me.give('redcap', 3); me.give('ration', 2); K.press('eat'); go(110); out.safe = [n('redcap'), n('ration'), !!me.poison];
      clear(); me.give('redcap', 3); K.press('eat'); go(110); out.asked = [n('redcap'), !!me.poison, document.getElementById('msgs').textContent]; K.press('eat'); go(110); out.again = [n('redcap'), !!me.poison]; return out; });
    ok(r.safe[0] === 3 && r.safe[1] === 1 && !r.safe[2], 'Eat takes the ration, not the deadly mushroom before it', r); ok(r.asked[0] === 3 && !r.asked[1] && /logbook/.test(r.asked[2]), 'with wild food alone it asks first', r); ok(r.again[0] === 2 && r.again[1], 'and a second press eats it', r); await p.context().close();
  },
  async boar(b) {      // (a pause every hundred steps lets the browser clear up: without it this took six gigabytes) swinging at a boar at your feet, looking about where a player looks: every weapon has to be able to hit it
    const p = await page(b, 320, 200, false); await playing(p);
    for (const [w, pit] of [['sword', -0.12], ['sword', -0.4], ['axe', -0.12], ['axe', -0.4], ['spear', -0.12], ['knife', -0.12]]) { const r = await p.evaluate(async ([w, pit]) => { const M = HK.Match, K = __HK__, me = M.me; K.manual(true); K.nodraw(true); let sw = 0, hit = 0, won = 0;
        for (let f = 0; f < 2; f++) { M.chars.slice(1).forEach((q, i) => { q.pos.set(200 + i * 5, q.pos.y, 200); }); M.animals.forEach(a => { a.pos.x = -220; }); me.belt.forEach((s, i) => { me.belt[i] = null; }); me.sel = 0; me.give(w, 1); me.hp = 100; me.stamina = 100; me.pos.set(20, HK.World.h(20, 0), 0); const a = HK.AI.makeAnimal('t' + w + f + pit, 'boar', 26, 0, true); M.animals.push(a); const h0 = M.mine.hits;
          for (let i = 0; i < 1500 && a.alive && me.hp > 0; i++) { me.hp = Math.max(me.hp, 40); K.look(Math.atan2(a.pos.x - me.pos.x, a.pos.z - me.pos.z), pit); if (i % 8 === 0) K.draw(); if (Math.hypot(a.pos.x - me.pos.x, a.pos.z - me.pos.z) < 2.3 && me.act.type === 'idle' && me.stamina > 15) { K.press('attack'); sw++; } K.step(1); if (i % 100 === 99) await new Promise(r => setTimeout(r)); } hit += M.mine.hits - h0; if (!a.alive) won++; a.alive = false; a.pos.x = -230; } return { sw, hit, won }; }, [w, pit]);
      console.log('  boar, ' + w + ', looking ' + Math.round(-pit * 57) + ' degrees down: ' + r.hit + ' of ' + r.sw + ' swings hit, ' + r.won + ' of 2 killed'); ok(r.won === 2 && r.hit >= r.sw * 0.45, w + ' can hit a boar', r); }
    await p.context().close();
  },
  async belt(b) {
    for (const [w, h] of [[390, 844], [844, 390], [667, 320]]) {
      const p = await page(b, w, h, true), say = w + 'x' + h; await playing(p);
      for (const i of [2, 1, 3, 0]) { const q = await p.evaluate(i => { const r = document.querySelectorAll('#belt .slot')[i].getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }, i); await p.touchscreen.tap(q[0], q[1]); await wait(p, 150); const s = await p.evaluate(() => HK.Match.me.sel); ok(s === i, say + ': a tap on slot ' + (i + 1) + ' holds it', s); }
      const open = () => p.evaluate(() => ['map', 'pack'].filter(i => !document.getElementById(i).hidden).concat(HK.UI.logOpen ? 'log' : []).join());
      for (const [id, want] of [['toggleMap', 'map'], ['togglePack', 'pack'], ['toggleLog', 'log'], ['toggleMap', 'map'], ['toggleLog', 'log'], ['togglePack', 'pack'], ['toggleMap', 'map']]) { await p.evaluate(id => HK.UI[id](true), id); ok(await open() === want, say + ': ' + want + ' opens by itself', await open()); }
      await p.context().close();
    }
  },
  async tips(b) {
    for (const [w, h] of [[390, 844], [844, 390], [667, 320]]) for (const lang of ['en', 'es']) {
      const p = await page(b, w, h, true), say = lang + ' ' + w + 'x' + h; await p.evaluate(l => BackRoomLang.set(l), lang);
      const T = ['Map shows the fog wall. Stay inside it.', 'Hit swings. Block raises your guard: raise it just as a swing comes in and you parry.', 'Use picks things up and climbs trees. Log is the logbook: check it before you eat anything.'];
      await p.evaluate(T => { HK.Match.t0 = HK.now() + 20000; document.getElementById('msgs').textContent = ''; T.forEach(t => HK.UI.msg(HK.t(t), '', 60)); }, T); await wait(p, 900); await shot(p, 'tips-' + w + 'x' + h + '-' + lang);
      const hit = await p.evaluate(() => { const R = e => e.getBoundingClientRect(), M = [...document.querySelectorAll('#msgs div')].filter(e => e.offsetWidth), out = [], big = document.getElementById('big'), g = document.createRange(); g.selectNodeContents(big);
        for (const e of [...document.querySelectorAll('#touch .tb, #stick, #belt, #vitals, #top')].map(e => [e.id, R(e)]).concat([['big', g.getBoundingClientRect()]])) for (const m of M) { const a = R(m), q = e[1]; if (q.width && a.left < q.right - 1 && a.right > q.left + 1 && a.top < q.bottom - 1 && a.bottom > q.top + 1) out.push(e[0]); } return { out, n: M.length, big: big.textContent }; });
      ok(!hit.out.length && hit.n === (h < 350 ? 1 : 2) && /^\d+$/.test(hit.big), say + ': the first tips lie over nothing', hit);
      await p.evaluate(() => { document.getElementById('msgs').textContent = ''; }); await wait(p, 600); ok(/[a-z]/i.test(await p.evaluate(() => document.getElementById('big').textContent)), say + ': then the line under the countdown comes'); await p.context().close();
    }
  },
  async book(b) {
    const p = await page(b, 1366, 768, false); await playing(p);
    for (const lang of ['en', 'es']) {
      await p.evaluate(l => BackRoomLang.set(l), lang); await p.evaluate(() => { HK.UI.logPage = 0; HK.UI.toggleLog(true); }); const pg = () => p.evaluate(() => { const e = document.querySelector('#logbook .pg'); return [HK.UI.logPage, Math.ceil(e.scrollTop + e.clientHeight) >= e.scrollHeight - 2, Math.round(e.scrollTop), e.scrollHeight]; });
      for (let i = 0; i < 5; i++) {
        await p.mouse.move(600, 380); const sel = await p.evaluate(() => HK.Match.me.sel); for (let k = 0; k < 4; k++) await p.mouse.wheel(0, 500); await wait(p, 200); const q = await pg(); ok(q[0] === i && q[1], lang + ': page ' + (i + 1) + ' reads to its end with the wheel', q); ok(await p.evaluate(() => HK.Match.me.sel) === sel, lang + ': and the belt stays as it was');
        if (i === 4) { await shot(p, 'book-' + lang); for (let k = 0; k < 20; k++) await p.keyboard.press('ArrowUp'); const u = await pg(); for (let k = 0; k < 20; k++) await p.keyboard.press('ArrowDown'); const d = await pg(); ok(u[2] === 0 && d[1] && d[2] > 100, lang + ': and with the arrow keys', [u, d]); }
        await p.keyboard.press('ArrowRight'); }
      ok(/L: c/.test(await p.evaluate(() => document.querySelector('#logbook .how').textContent)), lang + ': the book says which keys'); await p.keyboard.press('KeyL'); ok(!await p.evaluate(() => HK.UI.logOpen), lang + ': L closes it');
      const bars = await p.evaluate(() => [...document.querySelectorAll('#vitals .bar')].map(e => { const g = document.createRange(); g.selectNodeContents(e.querySelector('label span')); return Math.round(e.querySelector('u').getBoundingClientRect().left - g.getBoundingClientRect().right); })); ok(bars.every(x => x >= 4), lang + ': the names stay clear of the bars', bars); await shot(p, 'bars-' + lang);
    }
    await p.context().close();
  },
  async climb(b) {
    const p = await page(b, 960, 600, false); await playing(p);
    const r = await p.evaluate(() => { const me = HK.Match.me, W = HK.World, T = (W.trees || []).filter(t => t.perchY).slice(0, 400), out = []; for (const t of [T[3], T[40], T[90], T[150]].filter(Boolean)) {
      const inp = Object.assign({}, me.inp, { mx: 0, mz: 1, yaw: 0, pitch: 0 }), go = (n, mz) => { for (let i = 0; i < n; i++) { inp.mz = mz; Object.assign(me.inp, inp); me.stamina = 100; me.step(1 / 60); } }; me.pos.set(t.x + t.r + 0.4, t.y, t.z); me.startClimb(t); let n = 0; while (me.climb && n++ < 60) go(10, 1); const up = me.onPlat; go(180, 1); const stay = me.onPlat && Math.abs(me.pos.y - t.perchY) < 0.4; go(5, 0); go(150, 1); out.push([up, stay, me.pos.y < t.perchY - 1]); me.climb = null; } return out; });
    ok(r.length >= 3 && r.every(q => q[0] && q[1] && q[2]), 'forward held to the top leaves you in the branches; pressed again, you walk off', r); await p.context().close();
  },
  async stone(b) {
    const p = await page(b, 960, 540, false); await playing(p);
    const put = (x, z, r, a) => p.evaluate(([x, z, r, a]) => { const me = HK.Match.me, R = r + 0.45, X = x + Math.sin(a) * R, Z = z + Math.cos(a) * R; me.pos.set(X, HK.World.h(X, Z) + (Math.hypot(X, Z) < 6.2 ? 0.6 : 0.05), Z); me.ppos.copy(me.pos); me.vel.set(0, 0, 0); __HK__.look(a, -0.12); }, [x, z, r, a]);
    const spots = await p.evaluate(() => { const s = HK.World.landmarks.find(q => q.kind === 'spire'); return [['the middle stone', 0, 0, 1.05]].concat(s ? [['the Spire', s.x, s.z, 2.3]] : [], [1, 2, 4].map(i => ['pillar ' + (i + 1), HK.World.pillars[i].x, HK.World.pillars[i].z, 0.52])); });
    for (const [n, x, z, r] of spots) { const bad = []; for (let i = 0; i < (r > 1 ? 8 : 3); i++) { await put(x, z, r, i / (r > 1 ? 8 : 3) * Math.PI * 2); await wait(p, 300); await p.waitForFunction(() => HK.World.seeing() > 0.9 && __HK__.cam().dist > 1.5, null, { timeout: 6000 }).catch(() => {}); const q = await p.evaluate(() => [__HK__.cam().dist, !!HK.Match.me.hidden, HK.World.seeing()]); if (q[0] < 1.5 || q[1] || q[2] < 0.9) bad.push([i].concat(q)); if (i === 1) await shot(p, 'stone-' + n.slice(-5)); } ok(!bad.length, 'your back to ' + n + ', all round it: you see yourself', bad); }
    await put(0, 0, 9, 1); ok(await p.waitForFunction(() => HK.World.seeing() === 0, null, { timeout: 8000 }).then(() => true, () => false), 'away from it, it is solid'); await p.context().close();
  },
  async new(b) {
    const p = await page(b, 1366, 768, false), J = f => p.evaluate(f); ok(await J(() => HK.settings.bots) === 'easy', 'a newcomer starts on Easy');
    const was = await J(() => { const keep = localStorage.getItem('hemlock:settings'), out = []; for (const s of [{ v: 1, name: 'A' }, { v: 1, bots: 'normal' }, { v: 1, bots: 'hard' }]) { localStorage.setItem('hemlock:settings', JSON.stringify(s)); HK.loadSettings(); out.push(HK.settings.bots); } localStorage.setItem('hemlock:settings', keep); HK.loadSettings(); HK.settings.bots = 'easy'; return out.join(); });
    ok(was === 'normal,normal,hard', 'saved settings are kept as they were', was); await playing(p);
    const belt = await J(() => { const me = HK.Match.me, out = [], see = () => me.belt.map(s => s ? s.type[0] + s.n : '-').join('') + '/' + (me.pack || []).filter(Boolean).map(s => s.type[0] + s.n).join(''); const put = (belt, sel) => { me.belt = belt; me.sel = sel; me.pack = [null, null, null, null, null, null]; me.hasPack = true; };
      put([{ type: 'sword', n: 1 }, null, null, null], 0); me.give('bandage', 1); me.give('bandage', 1); out.push(see()); put([null, null, null, null], 0); me.give('bandage', 1); me.give('axe', 1); out.push(see()); put([{ type: 'sword', n: 1 }, { type: 'axe', n: 1 }, { type: 'bow', n: 1 }, null], 0); me.give('bandage', 1); out.push(see()); return out.join(' '); });
    ok(belt === 's1--b2/ a1--b1/ s1a1b1-/b1', 'bandages go to the far end of the belt, and leave a place for a weapon', belt);
    for (const lang of ['en', 'es']) { await p.evaluate(l => BackRoomLang.set(l), lang); await J(() => { HK.UI.logPage = 0; HK.UI.toggleLog(true); }); ok((lang === 'en' ? /changes every match/ : /cambia en cada partida/).test(await J(() => document.querySelector('#logbook .new').textContent)), lang + ': the logbook says so'); await shot(p, 'log-' + lang); await J(() => HK.UI.toggleLog(false)); }
    const rec = await J(() => { const K = 'hemlock:record', R = () => { const o = HK.record(); return [o.m, o.w, o.b].join(); }, out = []; localStorage.removeItem(K); out.push(R(), HK.recordPlace(5, 12), R(), HK.recordPlace(8, 12), HK.recordPlace(2, 12), R(), HK.recordPlace(1, 3), R(), HK.recordPlace(1, 12), R()); for (const s of ['{', '7', 'null', '{"m":"x","w":-3,"b":99}']) { localStorage.setItem(K, s); out.push(R()); } localStorage.removeItem(K); return out.join(' '); });
    const none = await J(() => { localStorage.removeItem('hemlock:record'); HK.recordPlace(3, 12, false); HK.UI.show('menu'); const t = document.getElementById('rec').textContent; localStorage.removeItem('hemlock:record'); return t; }); ok(/1/.test(none) && !/Best|Mejor/.test(none), 'nothing done in a match: no best place on show', none);
    ok(rec === '0,0,0 false 1,0,5 false true 3,0,2 false 3,0,2 true 4,1,1 0,0,0 0,0,0 0,0,0 0,0,12', 'the record counts, keeps the best place, and opens a damaged one', rec); await p.context().close();
    for (const [w, h] of [[1366, 768], [390, 844], [844, 390], [667, 320]]) { const q = await page(b, w, h, w < 1000), say = w + 'x' + h; await playing(q); await q.evaluate(() => { localStorage.setItem('hemlock:record', '{"v":1,"m":128,"w":17,"b":4}'); BackRoomLang.set('es'); const M = HK.Match; M.placed = null; M.finish(M.me.id); M.finish(M.me.id); HK.UI.end('Fin', 'x', false); }); await wait(q, 400);
      const e = await q.evaluate(() => { const r = document.querySelector('#endSum .rec:not(.goal)'), c = document.querySelector('#end .card'), a = document.getElementById('btnAgain').getBoundingClientRect(), t = r.textContent; return { t, fits: r.scrollWidth <= r.clientWidth + 1 && c.scrollWidth <= c.clientWidth + 1, again: a.bottom <= innerHeight || c.scrollHeight > c.clientHeight || document.getElementById('end').scrollHeight > innerHeight }; });
      ok(/129.*18.*: 1$/.test(e.t) && /mejor puesto hasta ahora/.test(e.t) && e.fits && e.again, say + ': the end screen shows it, once a match', e); await shot(q, 'end-' + say); await q.evaluate(() => HK.UI.show('menu')); await wait(q, 300); const m = await q.evaluate(() => { const r = document.getElementById('rec'); return [r.hidden, r.textContent, r.scrollWidth <= r.clientWidth + 1]; }); ok(!m[0] && /129/.test(m[1]) && m[2], say + ': and so does the menu', m); await shot(q, 'menu-' + say); await q.context().close(); }
  },
  async fair(b) {
    const p = await page(b, 1366, 768, false);
    ok(await p.evaluate(() => { const keep = localStorage.getItem('hemlock:settings'), out = [HK.settings.assist]; for (const s of [{ v: 1, name: 'A' }, { v: 1, assist: false }, { v: 1, assist: true }]) { localStorage.setItem('hemlock:settings', JSON.stringify(s)); HK.loadSettings(); out.push(HK.settings.assist); } if (keep) localStorage.setItem('hemlock:settings', keep); else localStorage.removeItem('hemlock:settings'); return out.join(); }) === 'true,false,false,true', 'facing the nearest foe is on for a newcomer, and as it was for anyone with saved settings');
    const r = await p.evaluate(() => { const K = __HK__, M = HK.Match, C = HK.Combat, out = {}; K.manual(true); K.nodraw(true); out.lv = [[.05, .17], [.22, .9], [.6, .97], []].map(HK.levelOf).join();
      for (const l of ['easy', 'normal', 'hard']) {
        HK.settings.bots = l; HK.Game.startSolo('T'); K.manual(true); M.t0 = HK.now() - 1; K.step(2); const me = M.me, q = M.chars[1], o = out[l] = { lv: M.level }; let seq = 1;
        for (const c of M.chars) { c.step = () => {}; if (c !== me) c.pos.set(250, 5, 250); } q.pos.set(me.pos.x, me.pos.y, me.pos.z + 1); q.yaw = Math.PI;
        const hit = (a, v) => { v.hp = 100; HK.Combat.idle(v); C.claim(a, v, { aid: a.id, tid: v.id, seq: seq++, kind: 'melee', w: 'axe', part: 'torso', dmg: 30, px: v.pos.x, py: v.pos.y + 1, pz: v.pos.z, dx: 0, dy: 0, dz: 1, ax: a.pos.x, az: a.pos.z }); return Math.round(100 - v.hp); };
        me.yaw = Math.PI; o.hit = hit(q, me); o.now = hit(q, me); o.other = hit(M.chars[2], me); K.step(Math.round(HK.LEVELS[l].again * 60) + 2); o.then = hit(q, me); o.bot = [hit(q, M.chars[2]), hit(q, M.chars[2])].join();
        // left alone at the start: a person two steps off is nobody's target until the time is up, unless they strike first
        for (const c of [me, q]) c.eye.set(c.pos.x, c.pos.y + 1.6, c.pos.z);
        const seen = t => { M.t0 = HK.now() - t * 1000; q.ai.target = null; q.ai.state = 'roam'; q.ai.think = 0; q.yaw = Math.atan2(me.pos.x - q.pos.x, me.pos.z - q.pos.z); q.lastHitT = -1e9; q.lastHitBy = null; HK.AI.botStep(q, 1 / 60, t); return q.ai.target === me; };
        o.early = seen(5); o.at30 = seen(30); o.late = seen(70); q.pos.z = me.pos.z + 6; q.eye.set(q.pos.x, q.pos.y + 1.6, q.pos.z); o.off70 = seen(70); o.off130 = seen(130); q.pos.z = me.pos.z + 1; M.t0 = HK.now() - 5000; q.ai.target = null; q.lastHitBy = me.id; q.lastHitT = HK.now(); q.ai.think = 0; HK.AI.botStep(q, 1 / 60, 5); o.struck = q.ai.target === me;
      } return out; });
    ok(r.lv === 'easy,normal,hard,normal', 'a page that takes the bots over can tell the level', r.lv);
    ok(r.easy.lv === 'easy' && r.easy.hit === 15 && r.normal.hit === 15 && r.hard.hit === 20, 'blows land at half strength on Easy and Normal, at two thirds on Hard', r);
    for (const l of ['easy', 'normal', 'hard']) ok(r[l].now === 0 && r[l].then === r[l].hit && r[l].other === r[l].hit && r[l].bot === '30,30', l + ': the same foe can\'t strike again at once, another can, and bots get no such breather', r[l]);
    ok(!r.easy.early && !r.easy.at30 && r.easy.late && !r.normal.early && !r.normal.at30 && r.normal.late && !r.hard.early && !r.hard.at30 && r.hard.late && r.easy.struck && r.normal.struck && r.hard.struck, 'left alone at the start on every level, and not once you strike', r); ok(!r.normal.off70 && r.normal.off130 && !r.hard.off70 && r.hard.off130, 'Normal and Hard: from a few steps off, left alone for longer still', r);
    const f = await p.evaluate(() => { const K = __HK__, M = HK.Match, out = {}; HK.settings.bots = 'easy'; HK.Game.startSolo('T'); K.manual(true); const me = M.me, Z = () => M.zones.map(z => [z.t0, z.t1, z.r1]), before = Z(), a = M.zoneAt(499), last = before[before.length - 1][1];
      M.hurry(500); M.hurry(510); const b = M.zoneAt(499.99), c = M.zoneAt(500.01); out.same = Math.abs(a.r - b.r) < 2 && Math.abs(b.r - c.r) < 0.5 && Math.hypot(b.x - c.x, b.z - c.z) < 0.5; out.at = M.hurryAt; out.end = [last, Math.round(M.zones[M.zones.length - 1].t1)]; let still = 0, was = c.r, worst = 0, fast = 0; for (let t = 500; t < 800; t += 0.5) { const r = M.zoneAt(t).r; if (r > 0.1 && Math.abs(r - was) < 1e-6) still += 0.5; else still = 0; fast = Math.max(fast, (was - r) * 2); worst = Math.max(worst, still); was = r; } out.still = worst; out.fast = Math.round(fast * 10) / 10; out.idx = M.zones.every(z => z.i < 9);
      M.t0 = HK.now() - 200000; K.step(2); for (const q of M.chars.slice(3)) q.alive = false; HK.Match.hurryAt = null; me.hurt = () => {}; K.step(3); out.solo = M.hurryAt > 200 && M.hurryAt < 204; out.said = document.getElementById('big').textContent;
      me.sleeping = true; me.hunger = 100; const heal = al => { me.aloneT = al; me.hp = 50; for (let i = 0; i < 60; i++) me.stats(1 / 60); return me.hp - 50; }; out.heal = [0, 40, 90, 300].map(v => Math.round(heal(v) * 100) / 100); me.sleeping = false;
      localStorage.setItem('hemlock:record', '{"v":1,"m":3,"w":0,"b":7}'); const pl = mine => { M.placed = null; Object.assign(M.mine, { hits: 0, blocks: 0, parries: 0, dist: 0, slept: 0 }, mine); M.place(4); const o = HK.record(); localStorage.setItem('hemlock:record', '{"v":1,"m":3,"w":0,"b":7}'); return [M.placed.best, o.m, o.b].join(); };
      out.idle = pl({}); out.slept = pl({ dist: 300, slept: 170 }); out.fought = pl({ hits: 1 }); out.walked = pl({ dist: 300 }); return out; });
    ok(f.same && f.at === 500 && f.end[1] < f.end[0] - 180 && f.still <= 13 && f.fast < 4.5 && f.idx, 'the fog hurries from where it is, once, at a pace you can outrun', f); ok(f.solo && /Only 3 left/.test(f.said), 'three left: it says so', f);
    ok(f.heal[0] === 1 && f.heal[1] === 1 && f.heal[2] < 0.6 && f.heal[3] === 0.2, 'sleep heals less the longer nobody has seen you', f.heal); ok(f.idle === 'false,4,7' && f.slept === 'false,4,7' && f.fought === 'true,4,4' && f.walked === 'true,4,4', 'a place come by asleep or standing still is not your best yet', f); await p.context().close();
    for (const [w, h] of [[1366, 768], [390, 844], [844, 390]]) for (const lang of ['en', 'es']) {
      const q = await page(b, w, h, w < 1000), say = lang + ' ' + w + 'x' + h + ': '; await q.evaluate(l => BackRoomLang.set(l), lang); await playing(q);
      const e = async k => { await q.evaluate(k => { const M = HK.Match, me = M.me; HK.Game.startSolo('Tester'); M.t0 = HK.now() - 1; __HK__.manual(true); __HK__.step(2); const l = M.chars.filter(c => c !== me && c !== M.me); for (const c of M.chars) c.step = () => {}; l.slice(0, 12 - k).forEach(c => { c.alive = false; M.announceDeath(c.id, null, '', 'hunger'); }); M.me.alive = false; M.announceDeath(M.me.id, l[10].id, 'axe', 'melee'); __HK__.manual(false); }, k);
        // (it comes up by itself after a few seconds of play, which take minutes where there is no graphics card: waited for once, shown at once after that)
        if (w === 844 && k === 2 && lang === 'en') await q.waitForFunction('HK.UI.screen === "end"', null, { timeout: 400000 }); else await q.evaluate(() => { const i = HK.Game.endInfo; HK.UI.end(i[0](), i[1](), false); }); await wait(q, 300); await shot(q, 'place-' + k + '-' + lang + '-' + w); return q.evaluate(() => [document.getElementById('endTitle').textContent, document.getElementById('endLine').textContent, document.getElementById('end').className, document.querySelector('#end .card').scrollWidth <= document.querySelector('#end .card').clientWidth + 1]); };
      const two = await e(2), three = await e(3); ok((lang === 'en' ? /Second place/ : /Segundo/).test(two[0]) && /2 (of|de) 12/.test(two[1]) && (lang === 'en' ? /last one standing/ : /último en pie/).test(two[1]) && / p2\b/.test(two[2]) && two[3], say + 'second place, and who won', two); ok((lang === 'en' ? /Third/ : /Tercer/).test(three[0]) && /3 (of|de) 12/.test(three[1]) && / p3\b/.test(three[2]), say + 'third place', three); await q.context().close(); }
  },
  async small(b) {
    const p = await page(b, 1366, 768, false); await playing(p);
    const r = await p.evaluate(() => { const K = __HK__, M = HK.Match, W = HK.World, me = M.me, out = {}, $ = i => document.getElementById(i), says = () => $('msgs').textContent, hush = () => { $('msgs').textContent = ''; };
      K.manual(true); HK.Arena.events.length = 0; HK.settings.name = ''; M.animals.forEach(a => { a.alive = false; }); for (const c of M.chars) if (c !== me) c.step = () => {}; M.t0 = HK.now() - 100000; M.checkWin = () => {}; M.chars.slice(1).forEach(q => q.pos.set(200, q.pos.y, 200)); const tick = (n, f) => { for (let i = 0; i < n; i++) { me.hp = 100; if (f) f(); K.step(1); } };
      const t = W.trees.filter(t => t.perchY && Math.hypot(t.x, t.z) < 150)[5]; me.pos.set(t.x + t.r + 0.4, t.y, t.z); me.startClimb(t); tick(20); hush(); K.press('sleep'); tick(2); out.zClimb = says(); HK.UI.msg('-'); hush(); K.press('eat'); tick(2); out.rClimb = says();
      me.climb = null; me.pos.set(t.x + t.r + 0.4, t.y, t.z); tick(30); me.stamina = 2; hush(); M.interact(me, { kind: 'climb', tree: t }); out.tired = [says(), !!me.climb];
      // up in the branches: "Climb down" with forward held goes to the ground, and a fresh press turns you round
      me.pos.set(t.x, t.perchY, t.z); me.vel.set(0, 0, 0); me.onPlat = true; me.stamina = 100; me.startClimb(t); K.key('KeyW', true); let low = 1e9; tick(600, () => { me.stamina = 100; if (me.climb) low = Math.min(low, me.pos.y); }); out.down = [!!me.climb, low < t.y + 1.2]; K.key('KeyW', false);
      me.climb = null; me.pos.set(t.x, t.perchY, t.z); me.vel.set(0, 0, 0); me.startClimb(t); K.key('KeyW', true); tick(20); K.key('KeyW', false); tick(5); const y0 = me.pos.y; K.key('KeyW', true); tick(30); out.turn = me.climb ? me.pos.y > y0 : 'off'; K.key('KeyW', false); me.climb = null;
      // food the logbook has been opened at
      me.pos.set(40, W.h(40, 30), 30); tick(60); const good = HK.FORAGE.find(q => !M.toxic[q]), dead = HK.FORAGE.find(q => M.toxic[q] === 2), clear = () => { me.belt.fill(null); if (me.pack) me.pack.fill(null); me.hunger = 40; }, has = q => [...me.belt, ...(me.pack || [])].some(s => s && s.type === q);
      clear(); me.give(dead, 1); me.give(good, 1); M.mine.read = false; hush(); K.press('eat'); tick(110); out.unread = [has(good), has(dead), says()]; HK.UI.logPage = 0; HK.UI.toggleLog(true); K.draw(); HK.UI.toggleLog(false); out.read = M.mine.read; tick(400); hush(); K.press('eat'); tick(110); out.known = [has(good), has(dead)]; tick(400); hush(); K.press('eat'); tick(5); out.dead = [has(dead), says()];
      clear(); me.belt[0] = { type: 'sword', n: 1 }; me.pack = me.pack || [null, null, null, null]; me.give('apple', 1); out.belt = me.belt.some(s => s && s.type === 'apple'); clear(); me.belt[0] = { type: 'sword', n: 1 }; me.give('bandage', 1); me.give('apple', 1); me.give('ration', 1); out.free = me.belt.filter(s => !s).length;
      hush(); for (let i = 0; i < 5; i++) HK.UI.msg('message ' + i, '', 9); out.msgs = $('msgs').children.length; me.riposteT = 0.9; K.draw(); out.open = [getComputedStyle($('open')).opacity, $('open').textContent]; me.riposteT = 0; K.draw(); out.shut = getComputedStyle($('open')).opacity; me.rest = 40; me.sleep(); K.step(2); K.draw(); out.dot = getComputedStyle($('reticle')).display; me.wake(); K.draw(); out.dot2 = getComputedStyle($('reticle')).display;
      W.flood = W.flood || { fake: 1 }; const say = []; HK.on('feed', q => say.push(typeof q === 'function' ? q() : q)); M.log.length = 0; const k = M.chars[3]; M.announceDeath(me.id, null, 'flooded', 'flooded'); out.flood = M.log.map(q => q.say && q.say()); return out; });
    ok(/hands are full/.test(r.zClimb) && /hands are full/.test(r.rClimb), 'Sleep and Eat on a trunk say why nothing happens', r); ok(/out of breath/.test(r.tired[0]) && !r.tired[1], 'no stamina to climb: it says so', r.tired); ok(!r.down[0] && r.down[1], 'Climb down with forward held gets you to the ground', r.down); ok(r.turn === true, 'forward pressed afresh climbs again', r.turn);
    ok(r.unread[0] && r.unread[1] && /check the logbook/.test(r.unread[2]), 'food nobody has looked up: it asks', r.unread); ok(r.read && !r.known[0] && r.known[1], 'looked up and safe: eaten at once, and the safe one of the two', r); ok(r.dead[0] && /DEADLY/.test(r.dead[1]), 'looked up and deadly: it says so and waits', r.dead);
    ok(r.belt && r.free >= 1, 'food goes on the belt, and a place stays free for a weapon', r); ok(r.msgs <= 2, 'two messages at a time', r.msgs); ok(+r.open[0] > 0.5 && /Strike now/.test(r.open[1]) && +r.shut < 0.5, 'after a parry the word is there, and goes', r); ok(r.dot === 'none' && r.dot2 !== 'none', 'no aiming dot while asleep', r); ok(/^You were pulled under by the flood/.test(r.flood[0] || ''), 'drowned by a flood says so, to "You"', r.flood); await p.context().close();
  },
  async signs(b) {
    const p = await page(b, 480, 300, false); await playing(p);
    const r = await p.evaluate(() => { const K = __HK__, M = HK.Match, W = HK.World, R = HK.Game.renderer, out = {}; K.manual(true); const kinds = M.chars.map(c => M.kindOf[c.id] || '');
      out.bots = M.chars.every((c, i) => c.isBot ? c.look.sign === kinds[i] && !!kinds[i] : !c.look.sign); out.paint = M.chars.every(c => c.look.sign !== 'hunter' || !c.look.marks);
      // each kind fifteen metres off, with its sign and without: how many draw calls, and how many corners of the body are a new colour
      const X = 30, Z = 0, y = W.h(X, Z); M.t0 = HK.now() + 60000; document.getElementById('hud').style.display = 'none'; HK.UI.show('');
      for (const k of M.KINDS) { const c = M.chars.find(q => M.kindOf[q.id] === k); for (const q of M.chars) { q.reset(200, W.h(200, 200), 200, 0); } c.reset(X, y, Z, Math.PI / 2); K.free([X + 15, y + 1.6, 0, X, y + 1.05, 0, 20]);
        // (the far body's own shape and colours, unlit and alone, 15 m off on a phone held sideways: grass, light and shadow never fall twice the same)
        const see = () => { if (c.body) { HK.Body.drop(c.body); c.body = null; } c.animate(0); for (let i = 0; i < 3; i++) K.draw(); const n = R.info.render.calls, g = c.body.lo.geometry, sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(HK.Game.fov || 60, 844 / 390, 0.1, 50), w = 844, h = 390, px = new Uint8Array(w * h * 4), rt = new THREE.WebGLRenderTarget(w, h);
          sc.background = new THREE.Color(0x4a6a3a); sc.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }))); cam.position.set(0, 1.6, 15); cam.lookAt(0, 1.05, 0); R.setRenderTarget(rt); R.render(sc, cam); R.readRenderTargetPixels(rt, 0, 0, w, h, px); R.setRenderTarget(null); rt.dispose(); return { n, tri: g.index.count / 3, px }; };
        const diff = (a, b) => { let d = 0; for (let i = 0; i < a.px.length; i += 4) if (Math.abs(a.px[i] - b.px[i]) + Math.abs(a.px[i + 1] - b.px[i + 1]) + Math.abs(a.px[i + 2] - b.px[i + 2]) > 60) d++; return d; };
        // (time stands still between them, so what differs is the sign; "still" is two pictures of the same body)
        K.step(2); const now = performance.now(), real = performance.now, date = Date.now, dn = date(), hn = HK.now, h0 = hn(); performance.now = () => now; Date.now = () => dn; HK.now = () => h0;
        const sign = c.look.sign; see(); const on = see(); const again = see(); c.look.sign = ''; const off = see(); c.look.sign = sign; const d = diff(on, off); performance.now = real; Date.now = date; HK.now = hn;
        out[k] = { calls: on.n - off.n, tri: on.tri - off.tri, seen: d, still: diff(on, again) }; }
      return out; });
    ok(r.bots && r.paint, 'every bot wears the sign of its kind, and no person wears one', r); for (const k of ['lurker', 'hunter', 'keeper', 'wader']) ok(Math.abs(r[k].calls) <= 1 && r[k].tri < 400 && r[k].still <= 2 && r[k].seen >= r[k].still + 10, k + ': the sign shows at 15 m and costs no draw call', r[k]); await p.context().close();
  },
  async early(b) {
    const p = await page(b, 480, 300, false); await playing(p);
    const r = await p.evaluate(() => { const K = __HK__, M = HK.Match, W = HK.World, A = HK.Arena, out = { at: [], far: [] }; const roster = M.chars.map(c => ({ id: c.id, name: c.name, bot: !!c.isBot, local: !!c.isLocal, color: c.color, skill: c.ai && c.ai.skill })), go = (seed, cr) => M.start({ seed, nw: true, cr, roster, t0: HK.now(), isHost: true, mode: 'solo' }), line = () => A.events.map(e => [e.i, e.kind, e.ta, e.seed].join(':'));
      K.manual(true); K.nodraw(true); go(5, false); const old = line(); go(5, true); const now = line(); out.same = now.slice(0, old.length).join() === old.join() && now.length === old.length + 1;
      for (let s = 1; s <= 12; s++) { go(s, true); const me = M.me, e = A.events.find(q => q.early), a = s; for (const c of M.chars) { c.step = () => {}; c.hurt = () => {}; } M.animals.length = 0; me.pos.set(Math.sin(a) * 100, 0, Math.cos(a) * 100); me.pos.y = W.h(me.pos.x, me.pos.z) + 0.05; me.ppos.copy(me.pos); M.t0 = HK.now() - (e.ta - 0.1) * 1000; K.step(30); out.at.push(Math.round(e.ts)); out.far.push(e.placed ? Math.round(Math.hypot(e.x - me.pos.x, e.z - me.pos.z)) : -1); if (s === 12) { const n = HK.Items.list.size; const had = new Set(HK.Items.list.keys()); K.step(60 * 30); out.loot = HK.Items.list.size - n; out.pack = [...HK.Items.list.values()].some(i => !had.has(i.id) && i.type === 'backpack'); } }
      { go(3, true); M.animals.length = 0; M.checkWin = () => {}; for (const c of M.chars) { c.step = () => {}; c.hurt = () => {}; } const es = A.events.filter(q => q.kind === 'drop'), e = es.find(q => q.early), l = es.find(q => !q.early); M.t0 = HK.now() - (e.ta + 12) * 1000; K.step(30); M.t0 = HK.now() - (l.ta - 0.1) * 1000; K.step(30); M.t0 = HK.now() - (l.ts - 0.5) * 1000; const had = new Set(HK.Items.list.keys()); K.step(120); out.late = [!e.placed, l.placed, [...HK.Items.list.values()].some(i => !had.has(i.id) && i.type === 'backpack')].join(); }
      out.head = 999; for (let s = 1; s <= 24; s++) { go(s, true); const me = M.me, e = A.events.find(q => q.early); M.animals.length = 0; M.chars.forEach((c, i) => { c.step = () => {}; c.hurt = () => {}; const a = i * 0.57 + s, d = c === me ? 0 : 50; c.pos.set(Math.sin(s) * 100 + Math.cos(a) * d, 0, Math.cos(s) * 100 + Math.sin(a) * d); c.pos.y = W.h(c.pos.x, c.pos.z) + 0.05; c.ppos.copy(c.pos); }); M.t0 = HK.now() - (e.ta - 0.1) * 1000; K.step(30); if (e.placed) out.head = Math.min(out.head, Math.round(Math.min(...M.chars.map(c => Math.hypot(e.x - c.pos.x, e.z - c.pos.z))))); }
      return out; });
    ok(r.same, 'the early crate comes last in the list, and only when the host knows of it: every other danger keeps its number and place', r); ok(r.at.every(t => t >= 53 && t <= 60) && r.far.every(d => d >= 30 && d <= 66) && r.loot >= 4, 'it lands within the first minute, a short run from a person, with things in it', r); ok(r.pack, 'the first crate to land has the pack in it', r); ok(r.late === 'true,true,true', 'a first crate that never came leaves the pack to the next', r); ok(r.head >= 15, 'it comes down well clear of everybody', r);
    const go = how => p.evaluate(how => { const K = __HK__, M = HK.Match, W = HK.World; HK.settings.bots = 'normal'; HK.Game.startSolo('T'); K.manual(true); K.nodraw(true); const me = M.me; document.getElementById('msgs').textContent = ''; M.chars.forEach(c => { if (c !== me) { c.step = () => {}; c.pos.set(250, 5, 250); } }); HK.Arena.events.length = 0; M.checkWin = () => {}; M.t0 = HK.now() - 60000; M.crows = true; const a = M.animals.find(q => q.kind === 'boar'); M.animals.forEach(q => { q.alive = q === a; }); me.pos.set(40, W.h(40, 0) + 0.05, 0); me.ppos.copy(me.pos); a.pos.set(48, W.h(48, 0), 0); a.ai.state = 'roam'; a.ai.hx = 48; a.ai.hz = 0; let n = 0, was = '', said = false; me.step = () => {}; const o = {};
      for (let s = 0; s < 15 * 6; s++) { me.pos.set(40, W.h(40, 0) + 0.05, 0); K.step(10); if (a.ai.state === 'charge' && was !== 'charge') n++; was = a.ai.state; if (how === 'hit' && n === 2 && !o.hit) { o.hit = 1; HK.AI.hurtAnimal(a, { aid: me.id, tid: a.id, seq: 'x1', kind: 'melee', w: 'knife', part: 'torso', dmg: 1, px: a.pos.x, py: a.pos.y, pz: a.pos.z, dx: 0, dy: 0, dz: 1, ax: me.pos.x, az: me.pos.z }); } said = said || /A boar!/.test(document.getElementById('msgs').textContent); }
      return Object.assign(o, { n, said, away: Math.round(Math.hypot(a.pos.x - 40, a.pos.z)), hp: Math.round(me.hp) }); }, how);
    const b1 = await go(''); ok(b1.n === 2 && b1.said && b1.away > 14, 'a boar left alone says so, charges twice and goes', b1); const b2 = await go('hit'); ok(b2.n > 2, 'strike it and it is not done with you', b2); await p.context().close();
  },
  async called(b) {
    const p = await page(b, 480, 300, false); await playing(p);
    const go = (what, arg) => p.evaluate(([what, arg]) => { const K = __HK__, M = HK.Match, W = HK.World; HK.settings.bots = what === 'who' ? 'easy' : 'normal'; HK.Game.startSolo('T'); K.manual(true); K.nodraw(true); HK.Arena.events.length = 0; M.checkWin = () => {}; M.hurry = () => {}; M.animals.forEach(q => { q.alive = false; });
      let at = what === 'blow' ? 75 : 130; if (what === 'lurk') for (at = 60; M.zoneAt(at).shrinking || !(M.zoneAt(at).nextIn > 45);) at++;      // (a lurker only settles while the fog stands still)
      const me = M.me, z = M.zoneAt(at), bots = M.chars.filter(c => c !== me); M.t0 = HK.now() - at * 1000; me.step = () => {};
      const put = (c, x, z) => { c.pos.set(x, W.h(x, z) + 0.05, z); c.ppos.copy(c.pos); c.vel.set(0, 0, 0); c.eye.set(x, c.pos.y + 1.6, z); }; let ox = z.nx, oz = z.nz;
      bots.forEach((c, i) => { M.kindOf[c.id] = ''; if (i > 1) c.alive = false; else { c.belt[0] = { type: 'axe', n: 1 }; c.select(0); c.hp = 100; c.stamina = 100; } }); const [n, f] = bots, still = v => { for (const c of [n, f]) c.ai.think = v; }, stay = t => { me.stay = { x: me.pos.x, z: me.pos.z, t, told: true }; };
      if (what === 'who') { put(me, ox, oz); put(n, ox + 25, oz); put(f, ox + 60, oz); n.step = f.step = () => {}; f.ai.state = 'roam'; if (arg === 'asleep') n.sleeping = true; else n.ai.state = arg; n.ai.fleeT = 99; stay(200); const think = HK.AI.botStep; HK.AI.botStep = () => {}; K.step(31); HK.AI.botStep = think; return { called: me.called, near: n.id, far: f.id }; }
      if (what === 'lurk') { const bush = W.bushNear(ox, oz, 120, W.HIDE_S); put(n, bush.x + 3, bush.z); ox = bush.x + 45; oz = bush.z; put(me, ox, oz); put(f, ox + 90, oz); f.step = () => {}; f.ai.think = 1e9; f.hp = 40; M.kindOf[n.id] = 'lurker'; n.ai.lurkCd = 0; stay(200); n.ai.think = 1e9; K.step(31); n.ai.think = 0; let hid = false; for (let s = 0; s < 40; s++) { K.step(30); if (n.ai.state === 'hide') hid = true; } return { hid, next: Math.round(M.zoneAt(M.time()).nextIn), d: Math.round(Math.hypot(n.pos.x - ox, n.pos.z - oz)), called: me.called, state: n.ai.state }; }
      if (what === 'wader') { let q = null; for (let k = 0; k < 4000 && !q; k++) { const a = k * 2.4, d = Math.sqrt(k / 4000) * z.nr * 0.7, x = z.nx + Math.cos(a) * d, y = z.nz + Math.sin(a) * d, s = Math.min(...W.ponds.map(p => Math.hypot(x - p.x, y - p.z) - p.r)); if (s > 36 && s < 60 && W.h(x, y) > 1) q = [x, y]; } put(me, q[0], q[1]); put(n, q[0] + 9, q[1]); put(f, ox + 90, oz); f.step = () => {}; f.hp = 40; f.ai.think = 1e9; bots.slice(2, 5).forEach(c => { c.alive = true; c.hp = 40; c.step = () => {}; c.ai.think = 1e9; put(c, ox - 90, oz); }); M.kindOf[n.id] = 'wader'; n.ai.think = 1e9; stay(200); K.step(31); n.ai.think = 0; let fought = false; for (let s = 0; s < 12; s++) { K.step(10); if (n.ai.state === 'fight' && Math.hypot(n.pos.x - me.pos.x, n.pos.z - me.pos.z) > 4.2) fought = true; } return { fought, called: me.called }; }
      if (what === 'fire') { put(me, ox, oz); put(n, ox + 60, oz); f.alive = false; me.concealed = true; HK.Arena.force('storm', ox, oz, 0, 46); n.ai.think = 1e9; stay(200); K.step(31); n.ai.think = 0; K.step(40); const o = { called: (me.called || []).length, d: n.ai.hasGoal ? Math.round(Math.hypot(n.ai.gx - ox, n.ai.gz - oz)) : 99 }; return o; }
      const cl = (a, v, w) => ({ aid: a.id, tid: v.id, seq: 'q' + Math.random(), kind: 'melee', w: 'axe', part: 'torso', dmg: 5, cost: 5, px: v.pos.x, py: v.pos.y + 1.2, pz: v.pos.z, dx: 0, dy: 0, dz: 1, ax: a.pos.x, ay: a.pos.y, az: a.pos.z });
      // (a spot where the three can see each other)
      for (let k = 0; k < 400; k++) { const x = z.nx + Math.cos(k * 2.4) * k * 0.2, y = z.nz + Math.sin(k * 2.4) * k * 0.2; put(me, x, y); put(n, x, y + 6); put(f, x + 6, y); if (W.h(x, y) > 1 && W.clear(n.eye, me.eye, 0) && W.clear(f.eye, me.eye, 0)) { ox = x; oz = y; break; } }
      put(me, ox, oz); put(n, ox, oz + 2); put(f, ox + 30, oz); me.yaw = me.inp.yaw = 0; f.ai.state = n.ai.state = 'roam'; still(1e9);
      if (what === 'fight') { n.step = f.step = () => {}; stay(50); me.stay.told = true; let out = '';
        if (arg === 'block') { HK.Combat.setAct(me, 'guard', {}); me.act.t = 1; out = HK.Combat.resolve(me, cl(n, me)); } if (arg === 'parry') { HK.Combat.setAct(me, 'guard', {}); me.act.t = 0; out = HK.Combat.resolve(me, cl(n, me)); } if (arg === 'strike') out = HK.Combat.resolve(n, cl(me, n)); if (arg === 'faced') { n.ai.state = 'fight'; n.ai.target = me; }
        K.step(31); return { t: me.stay && me.stay.t, out }; }
      // called, it strikes, and is knocked six metres off: it comes on again; one who wasn't called still lets them be
      stay(200); f.step = () => {}; n.step = () => {}; K.step(31); const c0 = (me.called || []).slice(), caller = c0.includes(n.id); me.called = me.called && [n.id]; if (me.freed) delete me.freed[f.id]; HK.Combat.resolve(me, cl(n, me)); K.step(31); const gone = !me.called; delete n.step; delete f.step; put(n, ox, oz + 6); put(f, ox + 6, oz); n.yaw = Math.PI; f.yaw = -Math.PI / 2; n.ai.think = f.ai.think = 0; let a = false, o = false; for (let s = 0; s < 6; s++) { K.step(10); me.hp = 100; a = a || (n.ai.target === me && n.ai.state === 'fight'); o = o || f.ai.target === me; } return { caller, gone, a, o, t: M.time() }; }, [what, arg]);
    for (const st of ['hide', 'asleep', 'tree', 'perch', 'flee']) { const r = await go('who', st); ok(r.called && r.called.length === 1 && r.called[0] === r.far, 'the nearest is no use (' + st + '): the next one is called instead', r); }
    let r = await go('lurk'); ok(!r.hid && r.d < 14, 'a lurker who is called comes, bush or no bush', r);
    r = await go('wader'); ok(r.fought, 'a wader who is called does not turn back for the water', r); r = await go('fire'); ok(r.called === 1 && r.d > 20, 'nobody is sent into a storm', r);
    r = await go('fight', ''); ok(r.t > 50, 'nothing going on: it goes on counting', r);
    for (const how of ['block', 'parry', 'strike', 'faced']) { r = await go('fight', how); ok(r.t < 2 && (how === 'faced' || r.out === (how === 'strike' ? 'hit' : how)), 'a fight starts the count again: ' + how, r); }
    r = await go('blow'); ok(r.caller && r.gone && r.a && !r.o, 'whoever was called does not go home after the first blow, and nobody else joins in', r); await p.context().close();
  },
  async freeze(b) {      // a page that stands still for a while online: never two hosts, and nobody is left behind without a word
    // (as bad as it gets: on waking, what queued up is handled before any timer or frame of the page's own, and an answer
    // to something sent just before it froze is among it, so its line looks as if nothing had happened)
    const first = () => { window.holdT = 0; const si = window.setInterval, st = window.setTimeout, raf = window.requestAnimationFrame, late = f => (...x) => { const run = () => { const w = window.holdT - performance.now(); if (w > 0) st(run, w); else f(...x); }; run(); }; window.setInterval = (f, t) => si(late(f), t); window.requestAnimationFrame = f => raf(late(f));
      window.freeze = ms => { HK.Net.event(['zz']); HK.Net.tick(); const t = performance.now() + ms; while (performance.now() < t); window.holdT = performance.now() + 700; }; };
    // how: { ua: 13000 } who stands still for how long; start: from the moment the match is being got ready; lobby: before it is
    // called; alone: who takes everybody else for gone, wrongly; dropped: whom the two others take for gone;
    // quits: who falls, goes back to the lobby, and then the host leaves; three: a third player; late: a third who comes in after the call
    const go = async how => {
      const open = pair(b, first), P = { ua: await open('ua') }; await wait(P.ua, 700); if (how.three) { P.uc = await open('uc'); await wait(P.ua, 700); } P.ub = await open('ub'); if (how.late) P.uc = await open('uc', true); await wait(P.ua, 1500);
      const a = P.ua, all = Object.values(P), inIt = how.late ? [a, P.ub] : all, still = ['ua', 'ub', 'uc'].filter(k => how[k]), start = () => a.evaluate(() => { document.getElementById('sBots').checked = true; document.getElementById('btnStart').click(); });
      if (how.start) for (const k of still) await P[k].evaluate(ms => { const go = HK.Match.start; HK.Match.start = o => { const t = performance.now(); go(o); freeze(Math.max(10, ms - (performance.now() - t))); }; }, how[k]);
      if (how.lobby && how.ua) { await a.evaluate(ms => { document.getElementById('sBots').checked = true; freeze(ms); document.getElementById('btnStart').click(); }, how.ua); await wait(a, 9000); }
      else if (how.lobby) { const f = P.ub.evaluate(ms => freeze(ms), how.ub); await wait(a, 3000); await start(); await f; await wait(a, 9000); }
      else {
        await start(); if (how.late) { await P.uc.join(); await P.uc.evaluate(() => { window.ever = false; setInterval(() => { ever = ever || HK.Net.isHost; }, 100); }); }
        for (const p of inIt) { await p.waitForFunction('HK.Match.phase === "play"'); await p.evaluate(() => { if (!HK.Match.me) return; HK.Match.me.hurt = () => {}; HK.Match.me.step = () => {}; for (const c of HK.Match.chars) if (c.isBot) { c.hurt = () => {}; c.step = () => {}; } }); } await wait(a, 1500);
        if (!how.start) for (const k of still) await P[k].evaluate(ms => freeze(ms), how[k]);
        if (how.dropped) for (const k of ['ub', 'uc']) await P[k].evaluate(id => { Object.defineProperty(HK.Net.others.get(id), 'at', { get: () => 0, set() {} }); }, how.dropped);
        if (how.quits) { await P[how.quits].evaluate(() => { delete HK.Match.me.hurt; delete HK.Match.me.step; HK.Match.me.hurt(999, { kind: 'fog' }, true); }); await wait(a, 3000); await P[how.quits].evaluate(() => HK.Game.again()); await wait(a, 1500); await a.context().close(); delete P.ua; }
        for (const k of [].concat(how.alone || [])) await P[k].evaluate(() => { for (const o of HK.Net.others.values()) Object.defineProperty(o, 'at', { get: () => 0, set() {} }); });
      }
      await wait(P.ub, how.wait || 6000); const r = {}; for (const k in P) { r[k] = await P[k].evaluate(() => ({ host: HK.Net.isHost, by: HK.Net.hostUid, phase: HK.Match.phase, screen: HK.UI.screen || '', in: HK.Match.net === HK.Net, alive: HK.Match.net ? HK.Match.aliveCount() : 0, people: HK.Match.chars.filter(c => !c.isBot && c.alive).length, word: document.getElementById('lobbyErr').textContent.length > 20, ever: window.ever })); }
      for (const p of Object.values(P)) await p.context().close(); return r; };
    const playing = x => x.in && x.phase === 'play' && !x.screen, out = x => !x.in && !x.host && x.screen === 'lobby' && x.word, both = r => playing(r.ua) && playing(r.ub) && r.ua.host && !r.ub.host && r.ub.by === 'ua' && r.ua.alive === 12 && r.ub.alive === 12;
    let r = await go({ ua: 13000 }); ok(playing(r.ub) && r.ub.host && out(r.ua), 'the host stands still for 13 s: the guest runs the match, the host is in the lobby and told why', r);
    r = await go({ ub: 13000 }); ok(playing(r.ua) && r.ua.host && out(r.ub), 'the guest does: the host keeps the match, the guest is in the lobby and told why', r);
    for (const k of ['ua', 'ub']) { r = await go({ [k]: 6000 }); ok(both(r), (k === 'ua' ? 'the host' : 'the guest') + ' does for 6 s: everybody is still in it, with the same host', r); }
    for (const k of ['ua', 'ub']) { r = await go({ [k]: 13000, start: 1 }); ok(both(r), 'a slow laptop, 13 s getting the match ready (' + k + '): it is still in it', r); }
    r = await go({ ua: 15000, ub: 27000, start: 1, wait: 9000 }); ok(both(r), 'two slow ones at once, one much slower: both are still in it', r);
    r = await go({ ua: 16000, start: 1, late: 1 }); ok(both(r) && !r.uc.in && !r.uc.ever, 'whoever waits in the lobby meanwhile is not made host', r);
    r = await go({ ub: 13000, lobby: 1 }); ok(playing(r.ua) && r.ua.people === 1 && !r.ub.in && !r.ub.host, 'the guest stands still in the lobby while the match is called: not in it, on either page', r);
    r = await go({ ua: 13000, lobby: 1 }); ok(r.ua.in === r.ub.in && r.ua.by === r.ub.by, 'the host does, and presses Start on waking: nobody plays alone', r);
    r = await go({ alone: 'ub' }); ok(playing(r.ub) && r.ub.host && out(r.ua), 'two hosts of one match, one person each: the one who took over last stays, the other goes to the lobby', r);
    r = await go({ alone: 'ub', three: 1 }); ok(playing(r.ua) && r.ua.host && playing(r.uc) && !r.uc.host && out(r.ub), 'and with three, only the one who was cut off goes', r);
    r = await go({ alone: ['ua', 'ub', 'uc'], three: 1, wait: 9000 }); ok(['ua', 'ub', 'uc'].filter(k => playing(r[k]) && r[k].host).length === 1 && ['ua', 'ub', 'uc'].filter(k => out(r[k])).length === 2, 'three hosts of one match, each alone: one is left', r);
    r = await go({ dropped: 'ua', three: 1 }); ok(out(r.ua) && playing(r.ub) && playing(r.uc) && r.ub.by === r.uc.by && r.ub.host !== r.uc.host, 'both guests gave up the host, who does not know: the two of them play on, the host goes', r);
    r = await go({ quits: 'uc', three: 1 }); ok(playing(r.ub) && r.ub.host && !r.uc.host && r.uc.screen === 'lobby' && r.uc.by === 'ub', 'the host leaves, and the next in line is out and back in the lobby: whoever still plays runs the match, on both pages', r);
  },
  async stay(b) {      // the crows online: the host counts for everybody
    const open = pair(b), a = await open('ua'), g = await open('ub'); await wait(a, 1500); await a.evaluate(() => { document.getElementById('sBots').checked = true; document.getElementById('btnStart').click(); });
    for (const p of [a, g]) { await p.waitForFunction('HK.Match.phase === "play"'); await p.evaluate(() => { const M = HK.Match; M.me.hurt = () => {}; M.me.step = () => {}; M.checkWin = () => {}; M.hurry = () => {}; HK.Arena.events.length = 0; }); }
    await a.evaluate(() => { const M = HK.Match, v = M.byId('ub'); for (const c of M.chars) if (c.isBot) { c.step = () => {}; c.ai.state = 'roam'; c.belt[0] = { type: 'axe', n: 1 }; c.select(0); } window.bot = M.chars.find(c => c.isBot); bot.pos.set(v.pos.x + 2, v.pos.y, v.pos.z); for (const q of M.animals) q.alive = false; }); await wait(a, 2500);
    const at = await a.evaluate(() => HK.LEVELS[HK.Match.level].call[0]), clear = () => Promise.all([a, g].map(p => p.evaluate(() => { document.getElementById('msgs').textContent = ''; }))), said = p => p.evaluate(() => /Crows are gathering/.test(document.getElementById('msgs').textContent));
    const stay = (p, id, t, told) => p.evaluate(([id, t, told]) => { const c = HK.Match.byId(id); c.stay = { x: c.pos.x, z: c.pos.z, t, told }; c.called = null; }, [id, t, told]), left = () => a.evaluate(() => { const c = HK.Match.byId('ub'); return { t: c.stay && c.stay.t, called: c.called }; });
    const cl = (from, to) => `(() => { const M = HK.Match, a = ${from}, v = ${to}; HK.Combat.claim(a, v, { aid: a.id, tid: v.id, seq: a.act.seq + 1, kind: 'melee', w: 'axe', part: 'torso', dmg: 5, cost: 5, th: HK.Net.now(), px: v.pos.x, py: v.pos.y + 1.2, pz: v.pos.z, dx: 0, dy: 0, dz: 1, ax: a.pos.x, ay: a.pos.y, az: a.pos.z }); })()`;
    await stay(a, 'ub', at - 10, true); await a.evaluate(cl('bot', 'M.byId("ub")')); await wait(a, 2500); let r = await left(); ok(r.t < 8 && !r.called, 'a guest is struck: the host starts their count again', r); await wait(a, 5000);
    const id = await a.evaluate('bot.id'); await stay(a, 'ub', at - 10, true); await g.evaluate(cl('M.me', `M.byId("${id}")`)); await wait(a, 2500); r = await left(); ok(r.t < 8 && !r.called, 'a guest strikes: so it does', r); await wait(a, 6000);
    await clear(); await stay(a, 'ub', at - 21, false); await wait(a, 4000); r = await left(); const w = await said(g); ok(w && !await said(a) && !r.called, 'a guest who stays put is warned on their own page, and nobody is sent yet', [w, r]); await stay(a, 'ub', at - 1, true); await wait(a, 3000); r = await left(); ok(r.called && r.called.length > 0, 'and then somebody is', r);
    await a.evaluate(() => { for (const c of HK.Match.chars) if (c.isBot) c.alive = false; }); await wait(a, 7000); await clear(); await stay(a, 'ua', at - 21, false); await stay(a, 'ub', at - 21, false); await stay(g, 'ub', at - 21, false); await wait(a, 4000); r = [await said(a), await said(g)]; ok(!r[0] && !r[1], 'no bots left to come: no crows and no words, on neither page', r);
    await a.context().close(); await g.context().close();
  },
  async crows(b) {
    const p = await page(b, 480, 300, false); await playing(p);
    const go = (level, how, nocr) => p.evaluate(([level, how, nocr]) => { const K = __HK__, M = HK.Match, W = HK.World; HK.settings.bots = level; HK.Game.startSolo('T'); K.manual(true); K.nodraw(true); if (nocr) M.crows = false; let out = how === 'out'; const me = M.me, o = { told: 0, called: 0, near: 999 }; document.getElementById('msgs').textContent = ''; HK.Arena.events.length = 0; me.hurt = () => {}; me.step = () => {};
      const bots = M.chars.filter(c => c !== me); bots.forEach((c, i) => { c.hurt = () => {}; if (i > 3) c.alive = false; else { c.belt[0] = { type: 'axe', n: 1 }; c.select(0); } }); M.checkWin = () => {}; M.hurry = () => {}; M.animals.forEach(q => { q.alive = false; }); M.t0 = HK.now() - 130000; const z = M.zoneAt(130); let ox = z.nx, oz = z.nz; if (out) { M.t0 = HK.now() - 1000; const q = M.zoneAt(1); for (let i = 0; i < 400; i++) { const a = i * 0.7, d = q.nr + 12 + i * 0.1; ox = q.nx + Math.cos(a) * d; oz = q.nz + Math.sin(a) * d; if (W.h(ox, oz) > 1 && Math.hypot(ox, oz) < 280) break; } } me.pos.set(ox, W.h(ox, oz) + 0.05, oz); me.ppos.copy(me.pos); bots.slice(0, 4).forEach((c, i) => { const a = i * 1.57; c.pos.set(ox + Math.cos(a) * 70, W.h(ox + Math.cos(a) * 70, oz + Math.sin(a) * 70), oz + Math.sin(a) * 70); c.ppos.copy(c.pos); });
      for (let s = 0; s < (out ? 100 : 130); s++) { if (how === 'move' && s % 40 === 39) { ox += s % 80 === 39 ? 14 : -14; me.pos.set(ox, W.h(ox, oz) + 0.05, oz); me.ppos.copy(me.pos); } if (how === 'sleep') me.sleeping = true; for (let f = 0; f < 6; f++) { for (const c of bots.slice(0, 4)) if (c.ai.target && c.ai.target !== me) { c.ai.target = null; c.ai.state = 'roam'; } K.step(10); } if (!o.told && me.stay && me.stay.told) o.told = s + 1; if (!o.called && me.called) { o.called = s + 1; o.n = me.called.length; } if (o.called) for (const c of bots.slice(0, 4)) if (me.called && me.called.includes(c.id)) o.near = Math.min(o.near, Math.round(Math.hypot(c.pos.x - me.pos.x, c.pos.z - me.pos.z))); }
      o.say = /Crows are gathering/.test(document.getElementById('msgs').textContent) || o.told > 0; return o; }, [level, how, nocr]);
    for (const [l, at, few] of [['easy', 80, 1], ['normal', 60, 2], ['hard', 45, 3]]) { const r = await go(l, 'stay'); ok(Math.abs(r.told - (at - 20)) <= 2 && Math.abs(r.called - at) <= 2 && r.n === few && r.near < 12, l + ': stay in one place and you are warned, and twenty seconds later someone comes', r); }
    let r = await go('normal', 'move'); ok(!r.told && !r.called, 'move on every forty seconds and nobody is called', r); r = await go('normal', 'sleep'); ok(Math.abs(r.called - 120) <= 3, 'asleep it takes twice as long', r); r = await go('normal', 'stay', true); ok(!r.told && !r.called, 'an older host: no crows are claimed', r); r = await go('normal', 'out'); ok(!r.told && !r.called, 'nobody comes to where the fog will be next, so nobody is warned there', r); await p.context().close();
  },
  async kinds(b) {
    const p = await page(b, 1366, 768, false); await playing(p);
    const r = await p.evaluate(() => { const K = __HK__, M = HK.Match, W = HK.World, out = {}, two = i => { HK.UI.logPage = i; HK.UI.toggleLog(true); K.draw(); const s = document.getElementById('logbook').textContent; HK.UI.toggleLog(false); return s; };
      K.manual(true); const roster = M.chars.map(c => ({ id: c.id, name: c.name, bot: !!c.isBot, local: !!c.isLocal, color: c.color, skill: c.ai && c.ai.skill })), go = (seed, nw) => { M.start({ seed, nw, roster, t0: HK.now() - 100000, isHost: true, mode: 'solo' }); return [JSON.stringify(M.kindOf), M.wild]; };
      M.t0 = HK.now() - 100000; const me = M.me; M.met = {}; for (const q of M.chars) if (q !== me) { q.step = () => {}; q.pos.set(250, 5, 250); } M.animals.forEach(q => { q.alive = false; }); HK.Arena.events.length = 0; me.hurt = () => {};
      me.pos.set(0, W.h(0, 40), 40); me.ppos.copy(me.pos); K.look(0, 0); K.draw(); K.step(40); out.before = two(2); out.none = Object.keys(M.met).length; const q = M.chars.find(q => M.kindOf[q.id] === 'keeper'); let ok = false; for (let i = 0; i < 24 && !ok; i++) { const an = i / 24 * 6.283; q.pos.set(me.pos.x + Math.sin(an) * 6, W.h(me.pos.x + Math.sin(an) * 6, me.pos.z + Math.cos(an) * 6), me.pos.z + Math.cos(an) * 6); q.eye.copy(q.pos); q.eye.y += 1.6; K.look(an, 0); K.draw(); K.step(40); ok = !!M.met.keeper; }
      out.met = Object.keys(M.met); out.after = two(2); out.says = document.getElementById('msgs').textContent; out.dangers = two(4); BackRoomLang.set('es'); out.es = two(2); out.es4 = two(4); BackRoomLang.set('en');
      const a = go(11, true), c = go(12, true), a2 = go(11, true); out.same = a[0] === a2[0] && a[1] === a2[1]; out.differ = a[0] !== c[0]; const n = {}; for (const id in M.kindOf) n[M.kindOf[id]] = (n[M.kindOf[id]] || 0) + 1; out.n = n;
      const old = go(11, false); out.old = [old[0], old[1], /haven|not met yet|wild side/.test(two(2) + two(4))]; return out; });
    ok(r.same && r.differ, 'the kinds and the wild side come from the seed', r); ok(['lurker', 'hunter', 'keeper', 'wader'].every(k => r.n[k] >= 2), 'all four kinds in every match', r.n); ok(r.old[0] === '{}' && r.old[1] === null && !r.old[2], 'an older host: nothing is claimed', r.old);
    ok(r.none === 0 && !/Crate keeper/.test(r.before) && /not met yet/.test(r.before), 'before you meet one the logbook does not tell', r.none); ok(r.met.join() === 'keeper' && /Crate keeper/.test(r.after) && !/Lurker/.test(r.after) && /Crate keeper/.test(r.says), 'after you have met one it does', [r.met, r.says]); ok(/wild side is the/.test(r.dangers), 'the dangers page names the wild side', r.dangers.slice(0, 200)); ok(/Guardacajas/.test(r.es) && /lado salvaje es el/.test(r.es4), 'and in Spanish', r.es.slice(0, 200)); await p.context().close();
  },
  async fits(b) {
    for (const [w, h, l] of [[390, 844, 'en'], [844, 390, 'es'], [667, 320, 'es'], [568, 320, 'es'], [568, 320, 'en'], [375, 667, 'es']]) { const q = await page(b, w, h, true), say = w + 'x' + h + ' ' + l; await q.evaluate(l => BackRoomLang.set(l), l); await playing(q);
      const s = await q.evaluate(() => { const K = __HK__, M = HK.Match, me = M.me, $ = i => document.getElementById(i), box = e => { const r = e.getBoundingClientRect(); return [r.left, r.top, r.right, r.bottom].map(Math.round); }, meet = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]; K.manual(true); HK.Arena.events.length = 0; HK.UI.big('', 0); HK.UI.msg('x', '', 1); $('msgs').textContent = '';
        M.t0 = HK.now() - 100000; for (const c of M.chars) if (c !== me) c.step = () => {}; HK.Arena.force('fire', me.pos.x, me.pos.z, 0.5, 60); K.step(60); K.draw(); HK.UI.msg('Te falta el aliento para trepar. Descansa un momento.', '', 9); HK.UI.msg('Te falta el aliento para trepar. Descansa un momento.', '', 9); const b = [...document.querySelectorAll('#belt .slot')].map(box), m = [...$('msgs').children].map(box), t = [...document.querySelectorAll('#touch .tb')].filter(e => e.offsetWidth).map(box), line = [...document.querySelectorAll('#hazLine span')].map(box), big = (() => { HK.UI.big('<span class="az">' + HK.t('Wildfire') + '</span><small>' + HK.t('In its path') + '</small>', 9); const e = $('big'), q = document.createRange(); q.selectNodeContents(e); const r = [...q.getClientRects()].filter(r => r.width).map(r => [r.left, r.top + r.height * 0.12, r.right, r.bottom - r.height * 0.12]); HK.UI.big('', 0); return r; })(), out = { over: [], nBig: 0, bigs: big, msgs: m }; out.nBig = big.length;
        for (const x of m) { if (b.some(y => meet(x, y))) out.over.push('message on belt'); if (t.some(y => meet(x, y))) out.over.push('message on a button'); if (line.some(y => meet(x, y))) out.over.push('message on the danger line'); if (big.some(y => meet(x, y))) out.over.push('message on the big words'); } for (const x of b) if (t.some(y => meet(x, y))) out.over.push('belt on a button'); const top = ['clock', 'zoneLine', 'hazLine'].map(i => { const q = document.createRange(); q.selectNodeContents($(i)); return box(q); }); for (const x of top) if (t.some(y => meet(x, y))) out.over.push('clock and warnings on a button'); me.riposteT = 0.9; HK.emit('combat', 'parry'); K.draw(); { const o = box($('open')), y = $('ctext'), z = $('open'); if (b.concat(t).some(q => meet(o, q))) out.over.push('Strike now on the belt or a button'); if (y.offsetTop + y.offsetHeight > z.offsetTop && y.offsetTop < z.offsetTop + z.offsetHeight) out.over.push('Strike now on the word for the parry'); } me.riposteT = 0;
        out.cut = [...document.querySelectorAll('#hazLine span')].filter(e => e.getClientRects().length > 1).length;
        me.rest = 40; me.sleep(); K.step(2); K.draw(); const z = [...document.querySelectorAll('#sleep b, #sleep div')].filter(e => e.offsetWidth).map(box); out.sleep = z.every(x => x[0] >= 0 && x[2] <= innerWidth); out.on = [...document.querySelectorAll('#touch .tb, #belt .slot')].filter(e => e.offsetWidth && z.some(x => meet(x, box(e)))).map(e => e.id || 'slot'); if (out.on.length) out.sleep = false; { $('msgs').textContent = ''; me.rest = 100; K.step(2); K.draw(); HK.UI.msg('Hay demasiada gente cerca para dormir aquí ahora.', '', 9); const w = [...document.querySelectorAll('#sleep b, #sleep span')].map(box), y = [...$('msgs').children].map(box), on = [...document.querySelectorAll('#touch .tb')].filter(e => e.offsetWidth).map(box); out.words = $('sleepT').textContent; out.rested = /Fully rested|por completo/.test(out.words) && y.length === 1 && !w.some(a => y.concat(on).some(q => meet(a, q))) && !y.some(a => on.some(q => meet(a, q))); } me.wake();
        M.log.length = 0; for (const c of M.chars) if (c !== me && c !== M.chars[4]) { c.alive = false; } me.alive = false; HK.UI.end('x', 'x', true); const e = [...document.querySelectorAll('#end .rowb .btn')].filter(e => e.offsetWidth).map(box); out.btn = e.length > 0 && e.every(x => x[1] >= 0 && x[3] <= innerHeight); out.rows = new Set(e.map(x => x[1])).size; out.many = e.length; out.boxes = { top, m: t.slice(-6), w: out.rested }; return out; });
      ok(!s.over.length, say + ': messages, belt, buttons and the danger line stay clear of each other', s); ok(!s.cut, say + ': the danger line breaks between its parts', s); ok(s.sleep, say + ': the sleep words lie under nothing', s); ok(s.btn, say + ": the end screen's buttons are on the screen", s); ok(s.rested, say + ': fully rested, the words and a message lie clear of each other and the buttons', s); if (w > h) ok(s.rows === 1 && s.many === 3, say + ": the end screen's three buttons stand in one row", s); await q.context().close(); }
  },
  async map(b) {      // opened and shut by real taps: on an upright phone it lies over the button that opened it
    for (const [w, h, l] of [[390, 844, 'es'], [844, 390, 'en'], [667, 320, 'en'], [568, 320, 'es'], [568, 320, 'en']]) { const p = await page(b, w, h, true), say = w + 'x' + h + ' ' + l; await p.evaluate(l => BackRoomLang.set(l), l); await playing(p);
      const at = q => p.evaluate(q => { const r = document.querySelector(q).getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2, r.width, r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight]; }, q), tap = async q => { const r = await at(q); await p.touchscreen.tap(r[0], r[1]); await wait(p, 150); return r; }, open = () => p.evaluate(() => HK.UI.mapOpen && !document.getElementById('map').hidden);
      await tap('#tMap'); ok(await open(), say + ': Map opens it'); const x = await tap('#mapShut'); ok(!await open() && x[2] >= 44 && x[3], say + ': its cross shuts it', x);
      await tap('#tMap'); ok(await open(), say + ': and it opens again'); await tap('#mapCv'); ok(!await open(), say + ': a tap in the middle shuts it too');
      const go = await p.evaluate(() => { const M = HK.Match; __HK__.manual(true); M.wild = 5.5; HK.emit('go'); const g = document.createRange(); g.selectNodeContents(document.querySelector('#big small')); const l = [...g.getClientRects()], b = [...document.querySelectorAll('#touch .tb, #belt .slot')].filter(e => e.offsetWidth).map(e => [e.id || 'belt', e.getBoundingClientRect()]); return { text: document.querySelector('#big small').textContent, on: b.filter(([, r]) => l.some(q => q.left < r.right && r.left < q.right && q.top < r.bottom && r.top < q.bottom)).map(q => q[0]) }; });
      ok(!go.on.length && /:/.test(go.text), say + ': the line under GO lies on no button', go); await p.context().close(); }
    const p = await page(b, 1366, 768, false); await playing(p); await p.keyboard.press('KeyM'); ok(await p.evaluate(() => HK.UI.mapOpen && !document.getElementById('mapShut').offsetWidth), 'on a computer: M opens it, and no cross (the mouse looks round)'); await p.keyboard.press('KeyM'); ok(!await p.evaluate(() => HK.UI.mapOpen), 'and M shuts it'); await p.context().close();
  },
  async reach(b) {
    for (const [w, h] of [[360, 640], [375, 667], [375, 740], [390, 844], [667, 375], [568, 320], [375, 553]]) { const p = await page(b, w, h, true); await playing(p); await p.evaluate(() => { __HK__.manual(true); HK.UI.big('', 0); });
      const r = await p.evaluate(() => { const l = [...document.querySelectorAll('#touch .tb')].filter(e => e.offsetWidth).map(e => [e, e.getBoundingClientRect()]), on = [], lost = [], off = [];
        l.forEach(([e, q], i) => { for (const [f, o] of l.slice(i + 1)) if (Math.hypot(q.x + q.width / 2 - o.x - o.width / 2, q.y + q.height / 2 - o.y - o.height / 2) < q.width / 2 + o.width / 2) on.push(e.id + ' ' + f.id);
          if (q.left < 0 || q.top < 0 || q.right > innerWidth || q.bottom > innerHeight) off.push(e.id);
          for (let k = 0; k < 12; k++) { const a = k * Math.PI / 6, t = document.elementFromPoint(q.x + q.width / 2 + Math.cos(a) * q.width * 0.46, q.y + q.height / 2 + Math.sin(a) * q.height * 0.46); if (t !== e) { lost.push(e.id + ' under ' + (t && (t.id || t.className || t.tagName))); break; } } });
        return { n: l.length, on, lost, off }; });
      ok(r.n === 13 && !r.on.length && !r.off.length, w + 'x' + h + ': no button covers any of another', r); ok(!r.lost.length, w + 'x' + h + ': a finger anywhere on a button reaches it', r); await shot(p, 'reach-' + w + 'x' + h); await p.context().close(); }
  },
  async shut(b) {      // real taps only
    for (const [w, h] of [[390, 844], [375, 667], [844, 390], [568, 320]]) { const p = await page(b, w, h, true), say = w + 'x' + h + ': '; await p.evaluate(() => BackRoomLang.set('es')); await playing(p);
      // (a tap where it is, only if it is on the screen and nothing lies over it)
      const tap = async q => { const r = await p.evaluate(q => { const e = document.querySelector(q); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(), x = r.x + r.width / 2, y = r.y + r.height / 2, t = document.elementFromPoint(x, y); return t && (e.contains(t) || t.contains(e)) ? [x, y] : null; }, q); if (r) await p.touchscreen.tap(r[0], r[1]); await wait(p, 450); return !!r; }, is = q => p.evaluate(q);
      ok(await tap('#tPack') && await is('HK.UI.packOpen') && await tap('#packClose') && !await is('HK.UI.packOpen'), say + 'the Pack'); ok(await tap('#tLog') && await is('HK.UI.logOpen') && await tap('#logShut') && !await is('HK.UI.logOpen'), say + 'the Log');
      ok(await tap('#tMenu') && await is('HK.UI.screen') === 'pause' && await tap('#pause summary') && await is('document.querySelector("#setBox").open !== false'), say + 'Menu, and its settings'); ok(await tap('#btnResume') && !await is('HK.UI.screen'), say + 'Menu shut again');
      await p.evaluate(() => { __HK__.manual(true); HK.Match.me.alive = false; HK.UI.end('Fin', 'x', true); }); ok(await tap('#btnWatch') && !await is('HK.UI.screen'), say + 'the end screen, by Watch'); ok(await tap('#tMenu') && await is('HK.UI.screen') === 'pause' && await tap('#btnQuit') && await is('HK.UI.screen') === 'menu', say + 'and from there by Menu to the menu', await is('[HK.UI.screen, document.body.className]'));
      ok(await tap('#lookBox summary') && await is('HK.UI.lookOpen') && await tap('#btnLookDone') && !await is('HK.UI.lookOpen'), say + 'Your look'); await p.context().close(); }
  },
  async after(b) {
    const p = await page(b, 480, 300, false); await playing(p);
    const r = await p.evaluate(() => { const K = __HK__, M = HK.Match, me = M.me; K.manual(true); K.nodraw(true); delete me.hurt; const out = {}; me.hp = 50; me.hurt(5, { kind: 'fall' }, true); out.before = me.hp; for (const c of M.chars) if (c !== me) c.alive = false; M.finish(me.id);
      for (const k of ['hunger', 'cold', 'fall', 'fog', 'fire']) me.hurt(99, { kind: k }, k === 'hunger'); me.hurt(99, { aid: (M.animals[0] || {}).id, w: 'bite' }); out.hp = me.hp; out.alive = me.alive; return out; });
    ok(r.before === 45, 'before the end a blow still hurts', r); ok(r.hp === 45 && r.alive, 'after you have won nothing hurts you', r); await p.context().close();
    const q = await page(b, 480, 300, false); await playing(q);
    const s = await q.evaluate(() => { const K = __HK__, me = HK.Match.me, dark = () => document.getElementById('sleep').classList.contains('on') || document.body.classList.contains('asleep'); K.manual(true); K.nodraw(true); delete me.hurt; me.rest = 20; me.sleep(); const a = dark(); me.hurt(999, { kind: 'fog' }, true); return [a, me.alive, dark()]; });
    ok(s[0] && !s[1] && !s[2], 'whoever dies asleep: the dark lifts, and they can watch', s); await q.context().close();
  },
  async hybrid(b) {
    const c = await b.newContext({ viewport: { width: 480, height: 300 }, hasTouch: true }), p = await c.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => ok(false, 'page error', e.message));
    await p.addInitScript(() => { localStorage.setItem('hemlock:settings', JSON.stringify({ v: 1, name: 'x', quality: 'low' })); Object.defineProperty(navigator, 'maxTouchPoints', { get: () => 10 }); const m = window.matchMedia.bind(window); window.matchMedia = q => /pointer: fine/.test(q) ? { matches: true } : /pointer: coarse/.test(q) ? { matches: /any/.test(q) } : m(q); });
    await p.route(u => !u.href.startsWith(base), r => r.abort()); await p.goto(base + G + '?test&solo&seed=3'); await p.waitForFunction('window.__HK__ && HK.Match.phase !== "menu" && !LoadScreen.up'); await p.evaluate(() => __HK__.nodraw(true)); await playing(p);
    const st = () => p.evaluate(() => ({ touch: HK.isTouch, bar: !document.getElementById('touch').hidden, css: document.body.classList.contains('touch'), yaw: __HK__.cam().yaw, lock: !!document.pointerLockElement, act: HK.Match.me.act.type, x: HK.Match.me.pos.x, z: HK.Match.me.pos.z }));
    let s = await st(); ok(!s.touch && !s.bar && !s.css, 'it starts as a computer', s);
    await p.mouse.click(300, 150); await p.waitForFunction('!!document.pointerLockElement', null, { timeout: 15000 }).catch(() => {}); s = await st(); ok(s.lock, 'a click gives the game the mouse', s);
    await p.evaluate(() => document.getElementById('gl').dispatchEvent(new MouseEvent('mousemove', { bubbles: true, movementX: 130 }))); /* (this browser takes back its own moves while the mouse is held) */ await wait(p, 300); let q = await st(); ok(Math.abs(q.yaw - s.yaw) > 0.1, 'and the mouse looks round', [s.yaw, q.yaw]);
    await p.keyboard.down('KeyW'); await wait(p, 1500); await p.keyboard.up('KeyW'); s = await st(); ok(Math.hypot(s.x - q.x, s.z - q.z) > 0.5, 'and the keys walk', [q, s]);
    await p.mouse.down(); await p.waitForFunction('HK.Match.me.act.type === "attack"', null, { timeout: 20000 }).then(() => ok(true, 'and a click swings'), () => ok(false, 'and a click swings')); await p.mouse.up();
    await p.touchscreen.tap(300, 100); await wait(p, 400); s = await st(); ok(s.touch && s.bar && s.css && !s.lock && await p.evaluate(() => !HK.UI.screen), 'a finger on the screen brings the touch buttons, and no pause', s);
    const m = await p.evaluate(() => { const r = document.getElementById('tPack').getBoundingClientRect(); return [r.x + r.width / 2, r.y + r.height / 2]; }); await p.touchscreen.tap(m[0], m[1]); await wait(p, 300); ok(await p.evaluate('HK.UI.packOpen'), 'and they work'); await p.evaluate(() => HK.UI.togglePack(false));
    await wait(p, 900); await p.mouse.move(200, 150); await p.mouse.move(260, 170, { steps: 4 }); await wait(p, 300); s = await st(); ok(!s.touch && !s.bar && !s.css, 'moving the mouse puts them away', s); await p.mouse.click(300, 150); await p.waitForFunction('!!document.pointerLockElement', null, { timeout: 15000 }).catch(() => {}); ok((await st()).lock, 'and a click has the mouse again');
    await c.close();
  },
  async host(b) {
    const open = pair(b);
    const a = await open('ua'), g = await open('ub'); await wait(a, 1500); await a.evaluate(() => { document.getElementById('sBots').checked = true; document.getElementById('btnStart').click(); });
    for (const p of [a, g]) { await p.waitForFunction('HK.Match.phase === "play"'); await p.evaluate(() => { HK.Match.me.hurt = () => {}; }); } const see = id => a.evaluate(id => document.getElementById(id).getClientRects().length > 0, id);
    await a.evaluate(() => { delete HK.Match.me.hurt; for (const c of HK.Match.chars) if (c.isBot) c.step = () => {}; HK.Match.me.hurt(999, { kind: 'fog' }, true); }); await a.waitForFunction('HK.UI.screen === "end"');
    ok(!await see('btnAgain') && await see('btnWatch') && await see('btnMenu'), 'the host, out while others play: Watch and Menu, no Play again'); await a.evaluate(() => HK.Game.again()); await wait(a, 2500);
    ok(await a.evaluate('HK.Match.phase') === 'play' && await g.evaluate('HK.Match.phase') === 'play' && !await g.evaluate('HK.UI.screen'), 'and asked for all the same, nobody\'s match ends', [await a.evaluate('HK.Match.phase'), await g.evaluate('HK.UI.screen')]);
    // the match ends while the host watches with the pause menu open
    await a.click('#btnWatch'); await a.evaluate(() => { HK.Game.pause(true); for (const c of HK.Match.chars) if (c.isBot) c.hurt(999, { kind: 'fog' }, true); }); await a.waitForFunction('HK.Match.phase === "end"'); await a.waitForFunction('HK.UI.screen === "end"', null, { timeout: 30000 }).catch(() => {});
    ok(await a.evaluate('HK.UI.screen') === 'end' && !await a.evaluate('HK.Game.paused') && await see('btnAgain'), 'watching with the pause menu open: the end screen comes, now with Play again', await a.evaluate('HK.UI.screen')); await g.waitForFunction('HK.UI.screen === "end"');
    if (await see('btnAgain')) await a.click('#btnAgain'); else await a.evaluate(() => HK.Game.again()); await g.waitForFunction('HK.UI.screen === "lobby"', null, { timeout: 30000 }).catch(() => {}); ok(await a.evaluate('HK.UI.screen') === 'lobby' && await g.evaluate('HK.UI.screen') === 'lobby', 'Play again then takes everybody to the lobby'); await a.context().close(); await g.context().close();
  },
  async warn(b) {
    const p = await page(b, 1366, 768, false); await playing(p);
    const r = await p.evaluate(() => { const K = __HK__, M = HK.Match, A = HK.Arena, me = M.me, out = {}, line = () => document.getElementById('hazLine').textContent, big = () => document.getElementById('big').textContent; K.manual(true); A.events.length = 0; for (const c of M.chars) c.step = () => {}; M.t0 = HK.now() - 100000;
      const at = (x, z) => { me.pos.set(x, HK.World.h(x, z), z); me.ppos.copy(me.pos); K.step(1); K.draw(); return line(); }, X = 60, Z = -40; at(X, Z); let e = A.force('fire', X, Z, 0.5, 60); out.title = big(); K.step(120); const on = m => { const s = A.frontAt(e, M.time()) + m; return at(X + e.ux * s, Z + e.uz * s); };
      out.far = on(45); out.near = on(4); out.burnt = on(-14); const s = A.frontAt(e, M.time()), a = Math.atan2(e.ux, e.uz), from = [X + e.ux * (s + 30), Z + e.uz * (s + 30)], to = [X - e.ux * 90, Z - e.uz * 90]; const w = A.wayRound(from[0], from[1], to[0], to[1], M.time()); out.way = w == null ? 'none' : Math.abs(HK.angDiff(w, a + Math.PI)); out.open = A.wayRound(-200, -200, -100, -200, M.time()) - Math.PI / 2; out.mark = document.querySelector('#compass .zn').textContent;
      e.done = true; A.events.length = 0; const herd = []; for (let i = 0; i < 12; i++) { const an = i / 12 * 6.283, x = 60 + Math.cos(an) * i * 3, z = -40 + Math.sin(an) * i * 3; at(x, z); HK.UI.big('', 0); A.events.length = 0; e = A.force('herd', 60, -40, 6, 60); const t = big(), l = at(x, z); herd.push([/in its path/.test(t), /out of its path/.test(t), /in its path/.test(l), /out of its path/.test(l), /on top/.test(t + l)]); e.done = true; } out.herd = herd; return out; });
    ok(/in its path/.test(r.far) && /flames 4[05] m off/.test(r.far), 'a fire forty metres off: in its path, not in it', r); ok(/in its path/.test(r.title), 'and its title says the same', r); ok(/you are in it/.test(r.near), 'the flames right there: you are in it', r); ok(!/you are in it|in its path/.test(r.burnt), 'on burnt ground: neither', r);
    ok(r.way === 'none' || r.way > 0.2, 'the compass does not lead through a burning fire', r); ok(Math.abs(r.open) < 0.01 && /no fog/.test(r.mark), 'with nothing in the way it points straight there, and says what it knows', r);
    ok(r.herd.every(q => q[0] === q[2] && q[1] === q[3] && !q[4]) && r.herd.some(q => q[0]) , 'a stampede: the title and the line agree', r.herd); await p.context().close();
  },
  async survive(b) {      // safe wild food and sleep mend you, bad food never does, and an empty stomach weakens and does not kill
    const p = await page(b, 960, 540, false); await playing(p);
    const r = await p.evaluate(() => { const K = __HK__, M = HK.Match, me = M.me, T = HK.TUNING, out = {}; K.manual(true); K.nodraw(true); M.chars.slice(1).forEach(q => q.pos.set(200, q.pos.y, 200)); M.zones = []; delete me.hurt;
      const good = HK.FORAGE.find(t => !M.toxic[t]), ill = HK.FORAGE.find(t => M.toxic[t] === 1), eat = t => { me.belt.fill(null); me.sel = 0; me.give(t, 1); me.hp = 50; me.poison = null; me.sickT = 0; me.hunger = 50; me.consume('food', t); K.step(110); return Math.round(me.hp); };
      out.good = eat(good); out.ill = eat(ill); me.sickT = 0; me.hp = 50; me.rest = 100; me.hunger = 50; me.sleep(); const slept = me.sleeping; K.step(600); out.sleep = [slept, me.sleeping, Math.round(me.hp)]; me.hunger = 0; me.hp = 50; K.step(300); out.empty = me.hp < 50; me.wake(); me.hp = 100; const hurt = me.hurt, other = []; me.hurt = function (d, c) { if (c && c.kind !== 'hunger') { other.push(c.w || c.kind); return; } return hurt.apply(this, arguments); };      // (hunger alone: in these three minutes a bot or a beast may well find someone standing still)
      for (let i = 0; i < 20; i++) { me.hunger = 0; me.hp = Math.min(me.hp, 20); K.step(600); } out.starved = [me.alive, Math.round(me.hp)]; out.other = other.join(); return out; });
    ok(r.good === 62 && r.ill === 50, 'safe wild food mends, bad food does not', r); ok(r.sleep[0] && r.sleep[1] && r.sleep[2] >= 58 && r.sleep[2] <= 61, 'ten seconds of sleep mend about ten, though not tired', r); ok(r.empty, 'but not on an empty stomach', r); ok(r.starved[0] && r.starved[1] >= 14 && r.starved[1] <= 16, 'and an empty stomach never kills by itself', r); await p.context().close();
  },
  async titles(b) {      // online, on a stand-in database: the others see your title, a page from before titles still sees you, and nobody can send words of their own
    const DB = require('../../ironveil/tests/fakedb.js')(), open = async (uid, name, goal, w, h, lang) => { const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: w < 500, isMobile: w < 500 }), p = await c.newPage(); p.on('pageerror', e => ok(false, 'page error', String(e.stack).slice(0, 300))); await DB.attach(p);
      await p.addInitScript(([uid, name, goal, db, lang]) => { window.HK_ONLINE = true; sessionStorage.setItem('hemlock:preview', '1'); localStorage.setItem('lang:v1', lang); localStorage.setItem('hemlock:settings', JSON.stringify({ v: 1, name, quality: 'low' })); if (goal) localStorage.setItem('hemlock:goals', JSON.stringify({ v: 1, n: { [goal]: 10 }, t: goal })); const auth = { currentUser: { uid }, onAuthStateChanged: f => { setTimeout(f, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() }; window.firebase = { apps: [1], initializeApp() {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, [uid, name, goal, DB.script, lang]);
      await p.route('**/netrelay-config.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await p.route(u => !u.href.startsWith(base), r => r.abort()); await p.goto(base + G + '?test'); await p.waitForFunction('window.__HK__ && !LoadScreen.up', null, { timeout: 120000 });
      await p.evaluate(() => { document.getElementById('room').value = 'ttl1'; document.getElementById('btnJoin').click(); }); await p.waitForFunction('HK.UI.screen === "lobby"', null, { timeout: 60000 }); return p; };
    const a = await open('ua', 'Alder', 'quiet', 960, 540, 'en'), p = await open('ub', 'Birch', '', 390, 844, 'es'), list = q => q.evaluate(() => [...document.querySelectorAll('#plist li')].map(e => e.textContent).join(' | ')); await wait(p, 1500);
    const room = Object.values(DB.tree.rooms).find(r => r.players && r.players.ua).players, lk = room.ua.lk; ok(/,,quiet$/.test(lk) && lk.split(',').length === 14 && room.ub.lk.split(',').length === 12, 'only the goal\'s id goes online', [lk, room.ub.lk]);
    ok(/Alder.*the Unseen/.test(await list(a)) && /Alder.*sombra del bosque/.test(await list(p)), 'both see it in the room, each in their own language', [await list(a), await list(p)]); await shot(p, 'titles-room');
    const same = await p.evaluate(() => { const o = HK.lookOf('5,1,1,1,1,1,1,1,1,0,0,1'), t = s => { const l = HK.lookOf('5,1,1,1,1,1,1,1,1,0,0,1' + s); return [l.title || '', l.gear || '', HK.lookStr(Object.assign({}, l, { gear: '' })) === HK.lookStr(o)].join(':'); }; return [t(',,quiet'), t(',o11p5,night'), t(',,<b>hi</b>'), t(',,king'), t(',,toString'), t(',o11p5')].join(' '); }); ok(same === 'quiet::true night:o11p5:true ::true ::true ::true :o11p5:true', 'an unknown one is ignored', same);
    await a.evaluate(() => document.getElementById('btnStart').click()); await p.waitForFunction('HK.Match.phase === "count" || HK.Match.phase === "play"', null, { timeout: 90000 }); await wait(p, 1500);
    const e = await p.evaluate(() => { const M = HK.Match; M.phase = 'play'; HK.Game.endInfo = null; const c = M.byId('ua'); M.log.push({ id: 'ua', name: c.name, color: c.color, place: 3, t: 60, say: () => 'Alder x' }); HK.UI.end('Fin', 'x', false); const li = [...document.querySelectorAll('#endSum li')].filter(x => /sombra/.test(x.textContent)), card = document.querySelector('#end .card'); return [li.length, li.map(x => x.textContent).join(), card.scrollWidth <= card.clientWidth + 1]; }); ok(e[0] >= 1 && /Alder/.test(e[1]) && e[2], 'and on the end screen', e); await shot(p, 'titles-end'); await a.context().close(); await p.context().close();
  },
  async goals(b) {      // each goal is reached by doing it and by nothing less; titles are worn and kept; the list and the end screen fit
    const p = await page(b, 960, 540, false); await playing(p);
    const r = await p.evaluate(() => { const K = __HK__, M = HK.Match, G = HK.Goals, me = M.me, T = HK.TUNING, KEY = 'hemlock:goals', out = {}, n = id => { const g = G.state().find(q => q.id === id); return g.n + '/' + g.of + (g.done ? '!' : ''); }, all = () => G.state().map(g => g.n).join('');
      K.manual(true); K.nodraw(true); const fresh = () => { M.phase = 'play'; M.placed = null; me.alive = true; me.hp = 100; me.kills = 0; me.belt.fill(null); me.sel = 0; me.item = null; me.pos.set(80, me.pos.y, 0); G.start(); }, wipe = () => localStorage.removeItem(KEY); wipe();
      out.none = all(); fresh(); for (let i = 0; i < 9; i++) HK.emit('combat', 'parry'); HK.emit('combat', 'block'); out.p9 = n('parry'); HK.emit('combat', 'parry'); out.p10 = n('parry') + G.title();
      const good = HK.FORAGE.filter(t => !M.toxic[t]), badf = HK.FORAGE.find(t => M.toxic[t]); HK.emit('ate', 'ration', 0, false); HK.emit('ate', badf, 2, true); HK.emit('ate', good[0], 0, true); HK.emit('ate', good[0], 0, true); HK.emit('ate', good[1], 0, true); out.w2 = n('wild'); fresh(); HK.emit('ate', good[2], 0, true); out.wnew = n('wild'); HK.emit('ate', good[0], 0, true); HK.emit('ate', good[1], 0, true); out.w3 = n('wild');
      const bite = t => { me.belt.fill(null); me.give(t, 1); me.sel = 0; me.hp = 100; me.poison = null; C0(); me.consume('food', t); __HK__.step(110); }, C0 = () => HK.Combat.idle(me); wipe(); fresh(); M.chars.slice(1).forEach(q => q.pos.set(200, q.pos.y, 200)); M.mine.ate = 0; bite('ration'); bite(badf); out.real0 = n('wild') + M.mine.ate; good.slice(0, 3).forEach(bite); out.real = n('wild') + M.mine.ate; me.poison = null;
      const run = (from, to) => { for (let t = from; t <= to; t += 1) G.step(me, t); }; fresh(); run(T.DAY_ONE + 60, T.DAY_ONE + T.NIGHT_LEN + 5); out.late = n('night'); fresh(); run(2, T.DAY_ONE + T.NIGHT_LEN - 5); out.dark = n('night'); run(T.DAY_ONE + T.NIGHT_LEN - 5, T.DAY_ONE + T.NIGHT_LEN + 5); out.dawn = n('night');
      fresh(); const real = HK.Arena.gift; let at = 300; HK.Arena.gift = () => ({ x: 82, z: 0, ts: at }); G.step(me, 290); out.c0 = n('crate'); G.step(me, 301); G.step(me, 302); out.c1 = n('crate'); at = 400; G.step(me, 401); at = 500; G.step(me, 501); out.c3 = n('crate'); HK.Arena.gift = real;
      { fresh(); me.pos.set(60, me.pos.y, 0); G.step(me, 5); const did = o => { fresh(); G.step(me, 5); M.mine = Object.assign({ hits: 0, blocks: 0, parries: 0, dist: 0, ate: 0, got: {} }, o); G.over(2); const v = n('quiet') + n('edge'); wipe(); return v; }; out.sat = did({}); out.short = did({ dist: 299, hits: 9 }); out.two = did({ dist: 900, got: { sword: 1 }, ate: 1 }); out.three = did({ dist: 300, got: { sword: 1, apple: 1 }, blocks: 1 }); M.mine = { hits: 1, blocks: 1, parries: 1, dist: 400, ate: 0, got: {} }; } fresh(); G.step(me, 5); me.kills = 1; G.over(5); out.q0 = n('quiet') + n('edge'); fresh(); me.pos.set(3, me.pos.y, 3); G.step(me, 5); G.over(6); out.six = n('quiet'); fresh(); me.pos.set(3, me.pos.y, 3); G.step(me, 5); G.over(4); out.q1 = n('quiet'); wipe(); fresh(); me.pos.set(3, me.pos.y, 3); G.step(me, 5); G.over(2); out.mid = n('edge');
      fresh(); me.give('bow', 1); G.step(me, 5); HK.settings.bots = 'easy'; M.finish(me.id); out.bow = n('nobow') + n('levels'); fresh(); G.step(me, 5); M.finish(me.id); M.finish(me.id); out.win = n('nobow') + n('levels'); for (const l of ['easy', 'hard', 'normal']) { HK.settings.bots = l; fresh(); G.step(me, 5); G.over(1); out[l] = n('levels'); }
      out.mark = (() => { const m = HK.World.marks[0]; return Math.hypot(m.x, m.z); })(); const few = M.chars.splice(4); fresh(); wipe(); G.over(1); out.few = all(); M.chars.push(...few);
      localStorage.setItem(KEY, '{"v":1,"n":{"parry":10,"quiet":1,"levels":99,"wild":-4},"t":"crate"}'); out.odd = all() + G.title(); G.wear('crate'); out.unearned = G.title(); G.wear('quiet'); out.worn = G.title(); G.wear('quiet'); out.off = G.title(); for (const v of ['{', '7', 'null', '{"n":3}']) { localStorage.setItem(KEY, v); out.odd += all(); } return out; });
    const want = { none: '00000000', p9: '9/10', p10: '10/10!the Steady', w2: '2/3', wnew: '2/3', w3: '3/3!', real0: '0/32', real: '3/3!5', late: '0/1', dark: '0/1', dawn: '1/1!', c0: '0/3', c1: '1/3', c3: '3/3!', sat: '0/10/1', short: '0/10/1', two: '0/10/1', three: '1/1!1/1!', q0: '0/11/1!', six: '0/1', q1: '1/1!', mid: '0/1', bow: '0/11/3', win: '1/1!1/3', easy: '1/3', hard: '2/3', normal: '3/3!', few: '00000000', unearned: '', worn: 'the Unseen', off: '' };
    for (const k in want) ok(r[k] === want[k], 'goals, ' + k, [r[k], want[k]]); ok(r.mark > 22, 'the start stones are outside the middle', r.mark); ok(/^10000100[0-3]0{32}$/.test(r.odd), 'odd saved goals open', r.odd); await p.context().close();
    for (const [w, h, lang] of [[1366, 768, 'en'], [390, 844, 'es'], [844, 390, 'es'], [667, 320, 'es']]) { const q = await page(b, w, h, w < 1000), say = w + 'x' + h; await q.evaluate(l => BackRoomLang.set(l), lang); await playing(q);
      await q.evaluate(() => { HK.settings.name = 'Alder'; localStorage.setItem('hemlock:goals', '{"v":1,"n":{"parry":10,"crate":2,"levels":3},"t":"parry"}'); const M = HK.Match; M.placed = null; M.me.kills = 0; M.mine.hits = 3; M.mine.dist = 400; HK.Goals.start(); M.finish(M.me.id); HK.UI.end('Fin', 'x', false); }); await wait(q, 400); await shot(q, 'goals-end-' + say);
      const e = await q.evaluate(() => { const c = document.querySelector('#end .card'); return [document.querySelectorAll('#endSum .goal').length, c.scrollWidth <= c.clientWidth + 1]; }); ok(e[0] === 3 && e[1], say + ': the end screen says what you reached', e);
      await q.evaluate(() => { HK.UI.show('menu'); document.getElementById('goalBox').open = true; document.getElementById('goalBox').scrollIntoView(); }); await wait(q, 400); await shot(q, 'goals-menu-' + say);
      const m = await q.evaluate(() => { const l = [...document.querySelectorAll('#goals li')], c = document.querySelector('#menu .card'); return { n: l.length, fits: l.every(x => x.scrollWidth <= x.clientWidth + 1 && [...x.children].every(k => k.scrollWidth <= k.clientWidth + 2)) && c.scrollWidth <= c.clientWidth + 1, btn: Math.min(...[...document.querySelectorAll('#goals .btn')].map(x => x.getBoundingClientRect().height)), who: document.getElementById('rec').textContent, sum: document.getElementById('goalSum').textContent, en: lang => 0 }; });
      ok(m.n === 8 && m.fits && m.btn >= (w < 1000 ? 40 : 30) && /4 (of|de) 8/.test(m.sum) && /^Alder, /.test(m.who), say + ': the menu lists them, with your title', m);
      const first = await q.evaluate(() => document.getElementById('rec').textContent); await q.click('#goals [data-goal=quiet]'); ok(await q.evaluate(f => document.getElementById('rec').textContent !== f && document.querySelector('[data-goal=quiet]').getAttribute('aria-pressed') === 'true', first), say + ': and another title can be worn'); await q.context().close(); }
  },
  async music(b) {
    const p = await page(b, 960, 540, false); await p.evaluate(() => { const real = AudioNode.prototype.connect; AudioNode.prototype.connect = function (d) { if (d instanceof AudioDestinationNode && !window.__tap) { window.__tap = this.context.createAnalyser(); __tap.fftSize = 2048; real.call(this, __tap); } return real.apply(this, arguments); }; }); await p.mouse.click(480, 260); await p.evaluate(() => HK.Sfx.unlock()); await playing(p); await wait(p, 500);
    ok(await p.evaluate(() => HK.Sfx.state()) === 'running', 'sound is running');
    // S.score is driven here by hand, and the loudness is read off a tap on what reaches the speakers
    const r = await p.evaluate(async () => { const S = HK.Sfx, wait = ms => new Promise(r => setTimeout(r, ms)), out = {}, real = S.score; S.score = () => {}; __HK__.nodraw(true); S.tick = () => {};  const run = async (k, ms) => { let peak = 0, sum = 0, n = 0; const t = performance.now(), buf = new Float32Array(2048); while (performance.now() - t < ms) { real(k); __tap.getFloatTimeDomainData(buf); for (const v of buf) { peak = Math.max(peak, Math.abs(v)); sum += v * v; n++; } await wait(40); } return [+peak.toFixed(3), +Math.sqrt(sum / n).toFixed(4)]; };
      out.none = await run(-1, 1500); out.calm = await run(0, 7000); const a = S.musicAt(); out.calmStep = a.step; out.tense0 = a.tense; out.close = await run(1, 9000); out.tense1 = S.musicAt().tense; const s0 = S.musicAt().step; HK.settings.music = 0; S.setMusic(); await wait(400); out.off = await run(1, 2500); out.stopped = S.musicAt().step === s0; HK.settings.music = 0.5; S.setMusic(); real(-1); await wait(800); S.play('win'); out.win = await run(-1, 3500); await wait(300); for (let i = 0; i < 4; i++) { S.play('hit'); await wait(60); } out.hit = await run(-1, 40); { const t = setInterval(() => S.play('hit'), 180); out.hit = await run(-1, 1500); clearInterval(t); } S.score = real; return out; });
    console.log('  ' + JSON.stringify(r)); ok(r.calm[1] > r.none[1] * 1.15 && r.calmStep > 8, 'music in the calm', r); ok(r.tense0 < 0.05 && r.tense1 > 0.7 && r.close[1] > r.calm[1], 'it tightens and grows as the fog comes', r); ok(r.close[0] < r.hit[0] * 0.6 && r.calm[0] < r.hit[0] * 0.4, 'and stays under the sounds of the game', r); ok(r.stopped, 'turned to nothing, it stops', r); ok(r.win[1] > r.none[1] * 1.5 && r.win[0] < 0.95, 'a win has its tune', r);
    await p.evaluate(() => { HK.Game.toMenu(); }); await wait(p, 900); ok(await p.evaluate(() => HK.Sfx.musicAt().step) === 0, 'none on the menu'); await p.context().close();
  },
  async night(b) {
    const p = await page(b, 960, 540, false); await playing(p);
    // the same instant drawn with and without it, looking four ways, so that nothing else can differ
    const both = () => p.evaluate(() => { const S = HK.Sky, real = S.winner, look = on => { S.winner = on ? real : () => 0; __HK__.draw(); const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = 96; c.height = 54; g.drawImage(HK.Game.renderer.domElement, 0, 0, 96, 54); const d = g.getImageData(42, 13, 12, 32).data; let l = 0; for (let i = 0; i < d.length; i += 4) l += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11; return Math.round(l / d.length * 4); }; const r = [look(false), look(true)]; S.winner = real; return r; });
    for (const n of ['day', 'night']) { const q = []; let night = 0;
      for (let y = 0; y < 4; y++) { await p.evaluate(([n, y]) => { __HK__.manual(false); const M = HK.Match, S = HK.Sky; M.phase = 'play'; M.winner = null; M.zones = []; M.me.winT = 0; M.me.yaw = y * Math.PI / 2; let at = 40; if (n === 'night') { const c = new S.sunDir.constructor(); let best = -1; for (let q = 0; q < 900; q += 10) { S.update(q, c); if (S.night > best + 0.01) { best = S.night; at = q; } } at += 15; } M.t0 = HK.now() - at * 1000; M.finish(M.me.id); }, [n, y]); await wait(p, 5500); await p.evaluate(() => __HK__.manual(true)); await wait(p, 200);
        q.push(await both()); night = await p.evaluate(() => HK.Sky.night); await shot(p, n + '-lit-' + y); if (process.env.SHOTS) { await p.evaluate(() => { HK.Sky._w = HK.Sky.winner; HK.Sky.winner = () => 0; __HK__.draw(); }); await shot(p, n + '-old-' + y); await p.evaluate(() => { HK.Sky.winner = HK.Sky._w; }); } }
      const was = Math.min(...q.map(x => x[0])), is = Math.min(...q.map(x => x[1])); console.log('  ' + n + ' (without, with) ' + JSON.stringify(q));
      if (n === 'day') { const sun = await p.evaluate(() => { const S = HK.Sky, at = () => [S.sun.intensity, S.sun.color.getHex(), ...S.sun.position.toArray()].join(), a = at(), k = S.winner(1, HK.Match.me.pos, 1, 0); return [k, a === at()]; }); ok(night < 0.1 && sun[0] === 0 && sun[1] && q.every(x => Math.abs(x[0] - x[1]) <= 6), 'by day the light stays as it is', [q, sun]); }
      else ok(night > 0.7 && is >= was * 1.25 && q.every(x => x[1] >= x[0] * 0.9), 'at night they can be seen whichever way they face, and it never makes them darker', q); }
    await p.context().close();
  },
  async won(b) {
    const p = await page(b, 1366, 768, false); await playing(p); await p.evaluate(() => { HK.Match.zone.nextIn = 30; HK.UI.prompt('Pick up sword', 'E'); }); const at = () => p.evaluate(() => [document.getElementById('prompt').hidden, document.getElementById('zoneLine').textContent]); await wait(p, 300); const a = await at();
    await p.evaluate(() => { const M = HK.Match; M.phase = 'end'; M.winner = M.me.id; M.endT = HK.now(); M.endAt = M.time(); HK.UI.prompt('Pick up sword', 'E'); }); await wait(p, 900); const c = await at(); ok(a[1] !== '' && c[0] && c[1] === '', 'the match won: no prompt and no fog line over it', [a, c]); await p.context().close();
  },
  async labels(b) {
    for (const [w, h] of [[390, 844], [844, 390], [667, 320]]) {
      const p = await page(b, w, h, true), at = {};
      for (const lang of ['en', 'es']) {
        await p.evaluate(l => BackRoomLang.set(l), lang);
        const B = await buttons(p), say = lang + ' ' + w + 'x' + h;
        ok(B.length === 13, say + ': every button is there', B.length); at[lang] = B;
        for (const q of B) {
          ok(q.far < q.w / 2, say + ': ' + q.word + ' is inside its circle', [q.far, q.w / 2]);
          ok(q.w === SIZES[q.id] && q.h === SIZES[q.id] && q.on, say + ': ' + q.word + ' is its usual size and on the screen', q);
          ok(q.px >= 7, say + ': ' + q.word + ' can still be read', q.px);
        }
        const touching = [];
        B.forEach((q, i) => B.slice(i + 1).forEach(o => { if (Math.hypot(q.x - o.x, q.y - o.y) < q.w / 2 + o.w / 2 + 2) touching.push(q.word + ' and ' + o.word); }));
        ok(!touching.length, say + ': no two buttons touch', touching);
        await shot(p, 'labels-' + w + 'x' + h + '-' + lang);
      }
      ok(at.en.every((q, i) => q.x === at.es[i].x && q.y === at.es[i].y), w + 'x' + h + ': the buttons are in the same places in both languages');
      ok(at.en.find(q => q.id === 'tPack').word === 'Pack' && at.es.every((q, i) => q.id === 'tMenu' || q.word !== at.en[i].word), w + 'x' + h + ': the words are in the language chosen');
      await p.context().close();
    }
  },
  async start(b) {
    for (const [w, h] of [[667, 320], [844, 390], [390, 844]]) {
      const p = await page(b, w, h, true);
      for (const lang of ['en', 'es']) {
        await p.evaluate(l => BackRoomLang.set(l), lang); const say = lang + ' ' + w + 'x' + h;
        await p.evaluate(() => { HK.Match.t0 = HK.now() + 6500; }); await p.waitForFunction(s => { const e = document.querySelector('#big small'); return e && e.textContent === HK.t(s); }, 'You start with nothing. Pick what you will run for.');
        const m = await p.evaluate(() => {
          const s = document.querySelector('#big small'), g = document.createRange(); g.selectNodeContents(s); const L = [...g.getClientRects()].filter(q => q.width), n = document.getElementById('big'), d = document.createRange(); d.selectNodeContents(n.firstChild);
          const N = d.getBoundingClientRect(), all = [{ left: N.left, right: N.right, top: N.top + N.height * 0.12, bottom: N.bottom - N.height * 0.12 }, ...L], hit = [];
          for (const e of document.querySelectorAll('#touch .tb')) { const q = e.getBoundingClientRect(), cx = q.x + q.width / 2, cy = q.y + q.height / 2; for (const l of all) { const dx = Math.max(l.left - cx, 0, cx - l.right), dy = Math.max(l.top - cy, 0, cy - l.bottom); if (Math.hypot(dx, dy) < q.width / 2 + 2) { hit.push(e.textContent); break; } } }
          return { text: s.textContent, lines: new Set(L.map(l => Math.round(l.top))).size, hit, on: all.every(l => l.left >= 0 && l.right <= innerWidth && l.top >= 0 && l.bottom <= innerHeight) };
        });
        ok(!m.hit.length, say + ': the start message touches no button', m); ok(m.on, say + ': the start message is on the screen', m); if (w > h) ok(m.lines <= 2, say + ': the start message is at most two lines', m);
        await shot(p, 'start-' + w + 'x' + h + '-' + lang);
      }
      await p.context().close();
    }
  },
  async pause(b) {
    for (const touch of [true, false]) {
      const p = touch ? await page(b, 390, 844, true) : await page(b, 960, 600, false), say = touch ? 'phone: ' : 'computer: ';
      const big = () => p.evaluate(() => { const e = document.getElementById('big'); return { text: e.textContent, seen: !!e.textContent && getComputedStyle(e).visibility === 'visible' && e.getClientRects().length > 0, screen: HK.UI.screen, phase: HK.Match.phase, t: HK.Match.time() }; });
      const pause = () => touch ? p.tap('#tMenu') : p.evaluate(() => HK.Game.pause(true)), back = () => touch ? p.tap('#btnResume') : p.click('#btnResume');
      // (the match's own clock is held while things are set up and looked at, so a slow machine can't run out of countdown; it runs free while
      // the pause is judged, or a pause that didn't stop it would pass)
      p.setDefaultTimeout(120000); const hold = on => p.evaluate(on => __HK__.manual(on), on);
      await hold(true); await p.evaluate(() => { HK.Match.phase = 'count'; HK.Match.t0 = HK.now() + 5500; }); await p.waitForFunction(() => /^[1-6]/.test(document.getElementById('big').textContent));
      ok((await big()).seen, say + 'the countdown shows'); await shot(p, 'pause-before-' + (touch ? 'phone' : 'computer'));
      await pause(); await p.waitForFunction('HK.UI.screen === "pause"'); const a = await big(); await hold(false); await shot(p, 'pause-during-' + (touch ? 'phone' : 'computer'));
      ok(!a.seen, say + 'no countdown on the pause screen', a); await p.waitForTimeout(1600); const c = await big();
      ok(!c.seen && c.t === a.t && c.phase === 'count', say + 'it waits, still out of sight', [a, c]);
      await hold(true); await back(); await p.waitForFunction('!HK.UI.screen'); await p.waitForTimeout(300); const d = await big();
      ok(d.seen && parseInt(d.text) <= parseInt(a.text) && parseInt(d.text) >= parseInt(a.text) - 1, say + 'it comes back where it was', [a.text, d.text]); await shot(p, 'pause-after-' + (touch ? 'phone' : 'computer')); await hold(false);
      const n = parseInt(d.text); await p.waitForFunction(n => parseInt(document.getElementById('big').textContent) < n || HK.Match.phase === 'play', n); ok(true, say + 'and goes on counting');
      // a banner with time left on it: kept for afterwards, then gone as usual
      await p.evaluate(() => { for (let i = 0; i < 90 && HK.Match.phase === 'count'; i++) __HK__.step(6); }); await p.waitForFunction('HK.Match.phase === "play"');
      await p.evaluate(() => { HK.UI.big('<small>Test banner</small>', 1); HK.Game.pause(true); }); await p.waitForTimeout(1800);
      let e = await big(); ok(!e.seen && e.text === 'Test banner', say + 'a banner waits behind the pause screen', e);
      e = await p.evaluate(() => { HK.Game.pause(false); const e = document.getElementById('big'); return { text: e.textContent, seen: getComputedStyle(e).visibility === 'visible' && e.getClientRects().length > 0 }; }); ok(e.seen && e.text === 'Test banner', say + 'and is there afterwards', e);
      await p.waitForFunction(() => document.getElementById('big').textContent !== 'Test banner'); ok(true, say + 'then goes');
      // left from the pause screen: the next match's countdown shows
      await pause(); const press = id => touch ? p.tap(id) : p.click(id); await press('#btnQuit'); await p.waitForFunction('HK.UI.screen === "menu"'); ok(!(await big()).seen, say + 'no banner on the menu'); await press('#btnSolo'); await p.waitForFunction(() => /^\d/.test(document.getElementById('big').textContent)); ok((await big()).seen, say + 'the next match counts down in sight');
      await p.context().close();
    }
  },
  async mouse(b) {
    const c = await b.newContext({ viewport: { width: 1366, height: 768 } }), p = await c.newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => ok(false, 'page error', e.message));
    await p.route(u => !u.href.startsWith(base), r => r.abort()); await p.addInitScript(() => localStorage.setItem('hemlock:preview', '1'));
    await p.goto(base + G); await p.waitForFunction('window.HK && HK.UI && HK.UI.screen === "menu" && !LoadScreen.up');
    const held = () => p.evaluate(() => !!document.pointerLockElement), open = () => p.evaluate(() => !document.getElementById('howto').hidden);
    const click = async id => { const r = await p.locator(id).boundingBox(); await p.mouse.click(r.x + r.width / 2, r.y + r.height / 2, { delay: 60 }); };
    const start = async (id, say) => {
      await click(id); await p.waitForFunction(() => !document.getElementById('howto').hidden); await p.waitForTimeout(2000); ok(!await held(), say + 'the mouse is free on the controls page');
      await click('#howGo'); await p.waitForTimeout(1500); ok(!await open(), say + 'a click starts the match'); await p.waitForFunction(() => !!document.pointerLockElement, null, { timeout: 15000 }).catch(() => {}); ok(await held(), say + 'and the mouse is the game\'s again');
    };
    await start('#btnSolo', 'Play solo: ');
    // a hand-over that comes late, over a page with buttons
    await p.evaluate(() => HK.Game.pause(true)); await p.waitForFunction(() => !document.pointerLockElement);
    const late = await p.evaluate(() => new Promise(r => { let got = 0; window.addEventListener('pointerlockchange', () => { if (document.pointerLockElement) got = 1; else if (got) r(true); }, true); document.getElementById('gl').requestPointerLock().catch(e => r(e.name + ' ' + e.message)); setTimeout(() => r(got ? 'kept' : 'never came'), 15000); })); ok(late === true, 'handed over late, over the pause page: given back', late); ok(await p.evaluate(() => HK.UI.screen) === 'pause', 'and the pause page is still there');
    await click('#btnQuit'); await p.waitForFunction('HK.UI.screen === "menu"'); await start('#btnSolo', 'after leaving: ');
    // refused once, as Chrome does just after Esc: the next click asks again, and Esc pauses as ever
    await p.evaluate(() => HK.Game.pause(true)); await p.waitForFunction(() => !document.pointerLockElement); await p.evaluate(() => { const c = document.getElementById('gl'); c.requestPointerLock = () => { delete c.requestPointerLock; return Promise.reject(new Error('too soon')); }; });
    await click('#btnResume'); await wait(p, 400); ok(!await held() && !await p.evaluate(() => HK.UI.screen), 'refused after Esc: the game goes on'); await p.mouse.click(700, 400, { delay: 60 }); await p.waitForFunction(() => !!document.pointerLockElement, null, { timeout: 15000 }).catch(() => {}); ok(await held(), 'the next click catches the mouse');
    await p.evaluate(() => document.exitPointerLock()); await wait(p, 600); ok(await p.evaluate(() => HK.UI.screen) === 'pause', 'and letting go of it pauses');
    if (await p.evaluate(() => HK.UI.screen) === 'pause') await click('#btnResume'); await wait(p, 1500);
    // you fall, and play again
    await p.evaluate(() => { document.exitPointerLock(); HK.UI.show('end'); }); await p.waitForFunction(() => { const e = document.getElementById('btnAgain'); return e.getClientRects().length > 0; }); await start('#btnAgain', 'Play again: ');
    await c.close();
  }
};
(async () => {
  await new Promise(r => server.listen(0, '127.0.0.1', r)); base = 'http://127.0.0.1:' + server.address().port;
  const names = process.argv[2] ? [process.argv[2]] : Object.keys(PARTS), t0 = Date.now(), b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--in-process-gpu', '--enable-webgl', '--ignore-gpu-blocklist'] });
  for (const n of names) { try { await PARTS[n](b); } catch (e) { ok(false, n + ' stopped', String(e.stack || e).slice(0, 700)); } console.log(n + ' done, ' + Math.round((Date.now() - t0) / 1000) + ' s'); }
  await b.close(); server.close(); console.log(`${good} passed, ${bad} failed`); process.exit(bad ? 1 : 0);
})();
