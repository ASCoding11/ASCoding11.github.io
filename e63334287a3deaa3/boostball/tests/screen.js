#!/usr/bin/env node
/* What you see and hear on a computer: name tags that cover neither the ball nor each other, a far ball that is marked,
   tables that fit their card, trails that look the same on every screen, sound from the right side, and none of it (nor
   the match clock) running on in another tab. From the repo root:
     node e63334287a3deaa3/boostball/tests/screen.js          about a minute (GAME=<folder> tests another copy) */
'use strict';
const L = require('./lib.js'), { check, done } = L;
/* global __bb, document, getComputedStyle, performance */
L.SIZES.mac = { viewport: { width: 1440, height: 900 } }; L.SIZES.mini = { viewport: { width: 1280, height: 720 } }; L.SIZES.calm = { viewport: { width: 1280, height: 720 }, reducedMotion: 'reduce' }; L.SIZES.big = { viewport: { width: 1920, height: 1080 } };
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const practice = async (p, bot) => { await p.click('#practice'); await p.waitForFunction(() => __bb.state === 'playing' && __bb.me, null, { timeout: 60000 }); await p.evaluate((bot) => { const b = __bb; b.manual(true); b.testInput = (i, n, me) => { if (bot) { me.diff = 'normal'; b.botThink(me, 1 / 60, n, b.R ? b.phaseOf(n) : 'play'); } else Object.assign(i, b.newInput(), window.__i || {}); }; b.advance(4); }, bot); };

// A whole match in pictures, looked at ten times a second: where every name tag is, and the ball.
async function tags(site, size) {
  const p = await site.open({ size, store: { size: '3', diff: 'normal', len: '2' } }); await practice(p, true);
  const r = await p.evaluate(() => {
    const b = __bb, V = b.THREE.Vector3, v = new V(), W = innerWidth, H = innerHeight, out = { looks: 0, onBall: 0, onTag: 0, small: 0, marked: 0, shown: 0, most: 0 };
    for (let k = 0; k < 700; k++) {
      b.advance(.1); if (b.ballHidden || b.state !== 'playing') continue; out.looks++;
      v.copy(b.ball.pos).add(b.ballVisOff); const d = v.distanceTo(b.camera.position); v.project(b.camera); const r = 1.83 / d * H / 2 / Math.tan(b.camera.fov * Math.PI / 360), x = (v.x + 1) / 2 * W, y = (1 - v.y) / 2 * H, on = v.z < 1 && Math.abs(v.x) < 1 && Math.abs(v.y) < 1;
      const box = [...document.querySelectorAll('.ntag')].filter((e) => e.style.display !== 'none' && e.style.opacity !== '0').map((e) => e.getBoundingClientRect()); out.shown += box.length; out.most = Math.max(out.most, box.length);
      if (on && box.some((q) => x > q.left - r * .5 && x < q.right + r * .5 && y > q.top - r * .5 && y < q.bottom + r * .5)) out.onBall++;
      if (box.some((q, i) => box.some((w, j) => j < i && Math.min(q.right, w.right) - Math.max(q.left, w.left) > 6 && Math.min(q.bottom, w.bottom) - Math.max(q.top, w.top) > 6))) out.onTag++;
      if (on && r < 10) { out.small++; const m = document.getElementById('ballMark'); if (m && +getComputedStyle(m).opacity > .5) { const q = m.getBoundingClientRect(); if (Math.abs(q.left + 8 - x) < 3 && q.bottom < y && q.bottom > y - r - 8) out.marked++; } }
    } return out;
  });
  const pc = (n) => Math.round(n / r.looks * 1000) / 10; check(pc(r.onBall) < 3, size + ': a name over the ball (under 3% of looks: one on its way there)', pc(r.onBall) + '%'); check(pc(r.onTag) < 8, size + ': names over each other (under 8%: two passing)', pc(r.onTag) + '%');
  check(r.shown / r.looks > 1.5, 'and most names are still there', Math.round(r.shown / r.looks * 10) / 10 + ' of 5, at most ' + r.most); check(r.small === 0 || r.marked / r.small > .98, 'a ball only a few pixels wide has its marker', r.marked + ' of ' + r.small); check(!p.errs.length, 'no errors', p.errs.slice(0, 2)); await p.context().close();
}

async function cards(site, size, lang) {
  const p = await site.open({ size, store: { size: '3', diff: 'easy', len: '2', name: 'Wwwwwwwwmmmmmm' }, query: '' }); if (lang) { await p.evaluate(() => localStorage.setItem('lang:v1', 'es')); await p.reload(); await p.waitForFunction(() => window.__bb && __bb.state === 'menu', null, { timeout: 60000 }); }
  await practice(p, true); await p.evaluate(() => { for (const c of __bb.cars) { c.stats.g = 12; c.stats.a = 11; c.stats.sv = 13; c.stats.sh = 24; c.stats.t = 188; } });
  const hud = await p.evaluate(() => { const q = (i) => document.getElementById(i).getBoundingClientRect(), h = q('hint'), s = q('speed'), b = q('boost'); return { gap: Math.round(s.left - h.right), dial: Math.round(b.left - s.right), left: Math.round(h.left - document.getElementById('camTag').getBoundingClientRect().right), hi: Math.round(h.height) }; });
  check(hud.gap > 4 && hud.dial > 0 && hud.left > 4, size + (lang || '') + ': the hint, the speed and the dial are clear of each other', hud);
  await p.keyboard.down('Tab'); const fit = (sel) => p.evaluate((sel) => { const c = document.querySelector(sel), k = c.getBoundingClientRect(), pad = parseFloat(getComputedStyle(c).paddingRight); return { over: Math.max(...[...c.querySelectorAll('table')].map((t) => Math.round(t.getBoundingClientRect().right - (k.right - pad)))), rows: Math.max(...[...c.querySelectorAll('td')].map((t) => Math.round(t.getBoundingClientRect().height))), cut: [...c.querySelectorAll('td,th')].filter((t) => t.scrollWidth > t.clientWidth + 1).length }; }, sel);
  await p.evaluate(() => { __bb.scoreGoal(0); __bb.advance(.6); }); const bd = await fit('#board'); check(bd.over <= 1, 'the scoreboard fits its card', bd); check(await p.evaluate(() => getComputedStyle(document.getElementById('banner')).visibility) === 'hidden', 'and GOAL! does not stick out behind it'); await p.keyboard.up('Tab');
  await p.evaluate(() => { const b = __bb; b.advance(5); for (let i = 0; i < 60 && b.state !== 'end'; i++) { b.R.rem = Math.min(b.R.rem, 200); if (b.R.sb === b.R.so) { b.ball.pos.set(0, 4, 96); b.ball.vel.set(0, 0, 60); } b.advance(1.5); } });
  const en = await fit('#end .card'); check(await p.evaluate(() => __bb.state) === 'end' && en.over <= 1, 'the result table fits its card', en); check(en.rows < 40, 'with every name on one line', en.rows); check(!p.errs.length, 'no errors', p.errs.slice(0, 2)); await p.context().close();
}

// The same drive at 30, 60 and 144 frames a second: as much boost trail behind the car on each.
async function trail(site) {
  const p = await site.open({ size: 'mac', store: { size: '1', diff: 'easy', len: '5' } }); await practice(p, false);
  const n = []; for (const fps of [30, 60, 144]) n.push(await p.evaluate((fps) => { const b = __bb; b.cars.filter((c) => c !== b.me).forEach((c) => { c.boost = 0; b.placeCar(c, 60, 90, 0); }); window.__i = {}; b.advance(1.5, fps); b.placeCar(b.me, -30, -80, 0); b.me.boost = 100; b.me.vel.set(0, 0, 20); window.__i = { thr: 1, boost: true }; b.ball.pos.set(50, 1.83, 60); b.advance(.8, fps); const near = b.parts.filter((q) => q.life > 0 && Math.abs(q.x - b.me.pos.x) < 4 && q.z < b.me.pos.z && q.z > b.me.pos.z - 14).map((q) => q.z).sort((x, y) => x - y); let gap = 0; for (let i = 1; i < near.length; i++) gap = Math.max(gap, near[i] - near[i - 1]); window.__i = {}; return [near.length, Math.round(gap * 10) / 10]; }, fps));
  const c = n.map((x) => x[0]); check(Math.max(...c) / Math.min(...c) < 1.35, 'the boost trail is as thick at 30, 60 and 144 frames a second', c); check(Math.max(...n.map((x) => x[1])) < 2.2, 'and has no holes', n.map((x) => x[1]));
  // the same slide at each, eight times over: as much smoke from your car, and smoke that lies over the grass (light added to it glowed)
  const d = []; for (const fps of [30, 60, 144]) d.push(await p.evaluate((fps) => { const b = __bb, o = [0, 0]; for (let k = 0; k < 8; k++) { window.__i = {}; b.R.rem = 200000; b.advance(1.5, fps); for (const c of b.cars) b.placeCar(c, 60, 90, 0); b.placeCar(b.me, -30, -60, 0); b.me.vel.set(0, 0, 30); window.__i = { thr: 1, steer: 1, slide: true, drift: true }; b.ball.pos.set(20, 1.83, 20); b.advance(.8, fps); const q = b.parts.filter((q) => q.life > 0 && q.grav === -.6 && q.z < 0); o[0] += q.length / 8; o[1] += q.filter((q) => q.cover > 0).length / 8; } window.__i = {}; return o; }, fps));
  const e = d.map((x) => x[0]); check(Math.min(...e) > 10 && Math.max(...e) / Math.min(...e) < 1.25, 'drift smoke is as thick at 30, 60 and 144 frames a second', e); check(d.every((x) => x[0] === x[1]), 'and is smoke, not light', d); check(!p.errs.length, 'no errors', p.errs.slice(0, 2)); await p.context().close();
}

async function sound(site) {
  const p = await site.open({ size: 'laptop', store: { size: '1', diff: 'easy', len: '2' } });
  await p.evaluate(() => { window.__made = []; const f = AudioContext.prototype.createStereoPanner; AudioContext.prototype.createStereoPanner = function () { const n = f.call(this); window.__made.push(n); return n; }; window.__tones = []; const o = AudioContext.prototype.createOscillator; AudioContext.prototype.createOscillator = function () { const n = o.call(this), s = n.frequency.setValueAtTime; n.frequency.setValueAtTime = function (v, t) { window.__tones.push(v); return s.call(this, v, t); }; return n; }; });
  await practice(p, false);
  const r = await p.evaluate(() => { const b = __bb, V = b.THREE.Vector3, at = (x) => new V(x, 0, 0).applyMatrix4(b.camera.matrixWorld), side = (x) => { const n = window.__made.length; b.sfx('hit', at(x), .8); const m = window.__made[n]; return m ? Math.round(m.pan.value * 100) / 100 : 0; }; b.camera.updateMatrixWorld(); const out = { left: side(-20), mid: side(0), right: side(20) }; window.__tones.length = 0; for (let i = 0; i < 12; i++) b.sfx('hit', at(0), .8); out.kinds = new Set(window.__tones).size; return out; });
  check(r.left < -.4 && r.right > .4 && Math.abs(r.mid) < .05, 'a hit on the left is heard on the left, one on the right on the right', r); check(r.kinds > 8, 'twelve hits are not the same hit twelve times', r.kinds);
  const low = await p.evaluate(() => { const b = __bb, ck = document.getElementById('clock'); b.R.rem = 14000 + (b.nowMs() - b.R.ko); const was = ck.classList.contains('low'); window.__tones.length = 0; for (let i = 0; i < 24; i++) { b.ball.pos.set(0, 1.83, 0); b.ball.vel.set(0, 0, 0); b.advance(.25); } const on = ck.classList.contains('low'), n = window.__tones.filter((v) => v === 1040).length; return [was, on, n]; }); check(!low[0] && low[1] && low[2] >= 2, 'the last ten seconds are red and tick', low);
  // the volume in the pause menu is the one in Settings
  await p.keyboard.press('Escape'); const v = await p.evaluate(() => { const s = document.getElementById('vol2'); if (!s || !s.getClientRects().length) return null; s.value = '.35'; s.dispatchEvent(new Event('input', { bubbles: true })); return [document.getElementById('vol').value, localStorage.getItem('boostball-vol'), document.getElementById('volOut2').textContent]; }); check(v && v.join() === '0.35,0.35,35%', 'the volume can be changed while paused, and is the same setting', v); await p.click('#resume');
  // another tab for three seconds
  await p.evaluate(() => { __bb.R.ko = __bb.nowMs(); __bb.R.rem = 60000; const st = (h) => { Object.defineProperty(document, 'hidden', { get: () => h, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }; window.__tab = st; }); const a = await p.evaluate(() => { __tab(true); return __bb.remainingAt(__bb.nowMs()); }); await sleep(3000);
  check(await p.evaluate(() => { const n = window.__tones.length; __bb.sfx('goal', null, 0); const g = __bb.GIFTAPI && __bb.GIFTAPI.audio ? __bb.GIFTAPI.audio() : null; return n === window.__tones.length && !g; }), 'nothing is saved up to go off when you are back');
  const h = await p.evaluate(() => [__bb.actx.state, __bb.remainingAt(__bb.nowMs()), !document.getElementById('pause').hidden]); check(h[0] === 'suspended', 'no sound while you are in another tab', h[0]); check(a - h[1] < 300 && h[2], 'and the match waits for you', [Math.round(a - h[1]), h[2]]); await p.evaluate(() => __tab(false)); await p.click('#resume'); await sleep(500); check(await p.evaluate(() => __bb.actx.state) === 'running', 'both go on when you are back'); check(!p.errs.length, 'no errors', p.errs.slice(0, 2)); await p.context().close();
}

// A computer set to "reduce motion": a goal neither shakes the camera nor flashes the screen.
async function calm(site) {
  const see = async (size) => { const p = await site.open({ size, store: { size: '1', diff: 'easy', len: '2' } }); await practice(p, false); const r = await p.evaluate(() => { const b = __bb, c = b.camera.position, at = []; let flash = 0; b.scoreGoal(0); for (let i = 0; i < 20; i++) { b.advance(1 / 60); at.push([c.x, c.y, c.z]); flash = Math.max(flash, +document.getElementById('flash').style.opacity || 0); } let jolt = 0; for (let i = 2; i < at.length; i++) jolt = Math.max(jolt, Math.hypot(...[0, 1, 2].map((k) => at[i][k] - 2 * at[i - 1][k] + at[i - 2][k]))); return { flash, jolt: Math.round(jolt * 1000) / 1000 }; }); await p.context().close(); return r; };
  const [on, off] = [await see('laptop'), await see('calm')]; check(on.flash > 0 && on.jolt > .1, 'a goal shakes and flashes', on); check(off.flash === 0 && off.jolt < on.jolt / 4, 'but not on a computer set to reduce motion', off);
}

(async () => {
  const site = await L.start();
  const run = (name, f) => f.catch((e) => check(false, name + ' stopped', String(e.message || e).split('\n')[0]));   // one that stops doesn't stop the rest
  await Promise.all([run('mac names', tags(site, 'mac')), run('mini names', tags(site, 'mini')), run('trail', trail(site)), run('calm', calm(site))]);
  await Promise.all([run('mac cards', cards(site, 'mac')), run('mini cards', cards(site, 'mini', ' es')), run('sound', sound(site))]);
  await site.stop(); done();
})().catch((e) => { console.log('  FAIL ' + e.stack); process.exit(1); });
