// Powder Flip
const go = async (t, label) => { await t.needs(l => { const b = [...document.querySelectorAll('#ui button')].find(b => !b.disabled && b.textContent.trim().startsWith(l)); document.querySelectorAll('[data-t]').forEach(x => x.removeAttribute('data-t')); if (b) b.setAttribute('data-t', '1'); return !!b; }, 5000, `no button “${label}”`, label); await t.press('[data-t]'); };
const ride = async (t, label = 'Ride') => { await go(t, label); await t.needs(() => __pf.mode === 'play' && __pf.S.t > 0, 5000, 'the run never started'); };
// 300 m down on the safe line, about to land from a jump, turned this far (whole turns)
const jump = (t, flip, spin = 0) => t.eval(([flip, spin]) => { __pf.jump(300 + (__pf.at = (__pf.at || 0) + 40)); const S = __pf.S, M = __pf.M; S.vx = 0; S.vd = 18; S.vh = 18; S.vy = -1; S.y = M.surface(S.x, S.d) + 1.5; Object.assign(S, { g: false, rail: null, air: 1, hi: 2, y0: S.y, flip: flip * Math.PI * 2, spin: spin * Math.PI * 2, ws: 0, wf: 0, grab: null, grabT: 0, grabs: {}, swIn: 0, sw: 0, wob: 0, ix: 0, iy: 0, kx: 0, ky: 0 }); }, [flip, spin]);
const landed = async t => { await t.needs(() => __pf.S.g || __pf.S.over, 3000, 'the skier never came down'); await t.run(60); };
const fall = async t => { await jump(t, -.6); await t.needs(() => __pf.mode === 'over', 6000, 'landing on your head does not end the run'); };
const digits = s => +s.replace(/\D/g, '');
// a skier well up over the safe line, nothing turning, no tricks behind them; then these keys held until it has turned far enough
const high = t => t.eval(() => { __pf.jump(300 + (__pf.at = (__pf.at || 0) + 40)); const S = __pf.S; S.vx = 0; S.vd = S.vh = 18; S.vy = 4; S.y = __pf.M.surface(S.x, S.d) + 14; Object.assign(S, { g: false, rail: null, air: 0, hi: 0, y0: S.y, flip: 0, spin: 0, ws: 0, wf: 0, grab: null, grabT: 0, grabs: {}, swIn: 0, sw: 0, wob: 0, ix: 0, iy: 0, kx: 0, ky: 0, hist: {}, mult: 1, mT: 0 }); });
const trick = async (t, keys, far) => {
  await high(t); for (const k of keys) await t.page.keyboard.down(k); await t.needs(far, 3000, `holding ${keys.join(' and ')} does not do it`); for (const k of keys) await t.page.keyboard.up(k);
  await landed(t); const [cls, name, says] = await t.eval(() => { const d = document.querySelector('#trick > div'); return [d.className, d.querySelector('b').textContent, d.textContent]; }); t.same(cls, 'q2', `how “${name}” was landed after letting go in time`); return { name, pts: +/\+([\d,]+)/.exec(says)[1].replace(/,/g, '') };
};
// on the snow beside this tree, a step and a half uphill, this far to the side of its middle (1 is where its edge begins), with a multiplier of five; what comes of it
const pass = async (t, o, side) => { const a = await t.eval(([d, x, side]) => { __pf.jump(d - 1.5); const S = __pf.S, o = __pf.M.solids.find(o => o.d === d && o.x === x); S.x = x + side * (o.R + .28); S.y = __pf.M.surface(S.x, S.d); Object.assign(S, { g: true, rail: null, wob: 0, vy: 0, mult: 5, mT: 5 }); return [S.score, S.dist]; }, [o.d, o.x, side]); await t.run(400); return t.eval(([s, d]) => { const S = __pf.S; return { over: S.over, why: S.why, mult: S.mult, extra: S.score - s - Math.max(0, S.dist - d) }; }, a); };
const HOP = 'holding Space makes you faster, and letting go jumps, higher the longer it was held', AIR = 'the arrows flip and spin you in the air, Space grabs, and more at once is worth more', TREE = 'a tree ends the run, a brush with one costs the multiplier, and passing close by pays', END = 'the end of a run shows that run\'s numbers';

export default {
  ready: () => window.__pf && __pf.mode === 'title',
  start: t => go(t, 'Ride'), playing: () => __pf.mode === 'play' && !__pf.S.over,
  now: () => [__pf.S.d.toFixed(2), __pf.S.x.toFixed(2)],
  play: async t => { await t.run(500); const x = await t.eval(() => __pf.S.x); if (t.touch) await t.drag(90, 500, 150, 500, 700); else await t.key('ArrowRight', 700); const y = await t.eval(() => __pf.S.x); t.check(y > x + .1, `carving right went from ${x.toFixed(2)} to ${y.toFixed(2)}`); await t.run(500); },
  pause: t => (t.touch ? t.press('#pauseb') : t.key('Escape')), paused: () => __pf.mode === 'pause', resume: t => go(t, 'Keep riding'),
  more: t => t.run(600),
  restart: async t => { await (t.touch ? t.press('#pauseb') : t.key('Escape')); await go(t, 'Start again'); }, fresh: () => __pf.S.t < .5 && __pf.S.score < 20,
  toSave: async t => { await fall(t); await t.fits('the end of a run'); },
  saves: ['powderflip:v1'], saved: () => [__pf.save.best, __pf.save.runs, __pf.save.done],

  rules: {
    'a trick landed straight scores and raises the multiplier; the same again is worth less': async t => {
      await ride(t); const pts = async () => { await jump(t, -1); await landed(t); return +(/\+([\d,]+)/.exec(await t.text('#trick')) || [0, '0'])[1].replace(/,/g, ''); }, one = await pts(); t.check(/^Backflip ?Stomped/.test(await t.text('#trick')), 'landing a backflip says: ' + await t.text('#trick')); t.check(one > 600 && one < 760, 'a stomped backflip (450 and the air, a quarter more for the landing) is worth ' + one); t.same(await t.eval(() => __pf.S.mult), 2, 'the multiplier after one trick');
      const two = await pts(); t.check(Math.abs(two / one - 1.4) < .1, `the same again at ×2 is worth ${two}, not 0.7 × 2 of ${one}`); await t.run(9000); t.same(await t.eval(() => __pf.S.over || __pf.S.mult), 1, 'the multiplier some seconds later');
    },
    'a fall ends the run, and the best is kept': async t => {
      await ride(t); await t.eval(() => { __pf.S.score = 2500; }); await fall(t); const a = digits(await t.text('#ui .big')); t.same(await t.text('#ui .why'), 'Not enough flip', 'the end'); t.check(a >= 2500 && a < 3000, 'the score at the end is ' + a); await ride(t, 'Ride again'); await fall(t); const b = digits(await t.text('#ui .big')); t.check(b < a, 'the second run started with points'); t.same(await t.text('#ui .note'), 'Best ' + (await t.eval(n => (window.BackRoomLang ? BackRoomLang.num(n) : String(n)), a)), 'the best after a worse run');
      await t.load(true); await ride(t); await fall(t); t.same(digits(await t.text('#ui .note')), a, 'the best after opening the game again'); t.same(await t.eval(() => __pf.save.runs), 3, 'runs counted');
    },
    'three goals unlock new skis, for good': async t => {
      await go(t, 'Skier'); await go(t, 'Skis'); t.check(await t.eval(() => document.querySelector('#ui .items button:nth-child(2)').disabled), 'the second skis are open from the start'); await go(t, 'Ride'); await t.run(400); await jump(t, 0, 1); await landed(t); await jump(t, -1); await landed(t); t.same(await t.eval(() => Object.keys(__pf.save.done).sort()), ['back1', 'spin360'], 'the goals done after a 360 and a backflip'); await t.eval(() => { __pf.jump(700); __pf.S.dist = 700; }); await t.run(400); await fall(t);
      t.check(/Unlocked: /.test(await t.text('#ui .panel')), 'the end of the run does not say what was unlocked'); await t.load(true); await go(t, 'Skier'); await go(t, 'Skis'); await t.press('#ui .items button:nth-child(2)'); await t.load(true); t.same(await t.eval(() => __pf.save.kit.s), 1, 'the skis picked, after opening the game again');
    },
    'the Daily mountain is the same all day, with its own best': async t => {
      await go(t, 'Daily mountain'); await ride(t, 'Ride today'); const shape = () => t.eval(() => { __pf.M.ensure(500); return [100, 250, 400].map(d => [__pf.M.at(__pf.M.L, d).toFixed(3), __pf.M.surface(0, d).toFixed(3)]); }), a = await shape(); await t.eval(() => { __pf.S.score = 1500; }); await fall(t); const n = digits(await t.text('#ui .big')); await ride(t, 'Ride again'); t.same(await shape(), a, 'the mountain of the second go'); await t.load(true); t.same(digits(await t.text('#ui .act .b2')), n, 'today’s best on the menu');
    },
    [HOP]: async t => {
      await ride(t); const d = await t.eval(() => { __pf.M.ensure(900); for (let d = 200; d < 800; d += 5) if (!__pf.M.feats.some(f => f.d > d - 15 && f.d < d + 80)) return d; }); t.need(d, 'no stretch without a jump on it');
      const start = () => t.eval(d => { __pf.jump(d); Object.assign(__pf.S, { g: true, rail: null, wob: 0, vy: 0, air: 0, load: 0, crouch: 0 }); }, d), speed = async held => { await start(); if (held) await t.page.keyboard.down(' '); await t.run(1500); const v = await t.eval(() => __pf.S.v); await start(); if (held) await t.page.keyboard.up(' '); await t.run(100); await landed(t); return v; };
      const stood = await speed(false), tucked = await speed(true); t.check(tucked > stood + .5, `after a second and a half with Space held ${tucked.toFixed(1)} m/s, without ${stood.toFixed(1)}`);
      const hop = async ms => { await start(); await t.key(' ', ms); t.check(await t.eval(() => !__pf.S.g), `letting go after ${ms} ms does not jump`); await t.until(() => { if (!__pf.S.g) window.__hi = __pf.S.hi; return __pf.S.g; }, 4000); return t.eval(() => window.__hi || 0); }, low = await hop(50), high = await hop(700); t.check(low > .2 && high > low * 1.3, `the jump after a tap was ${low.toFixed(2)} m high, after a long hold ${high.toFixed(2)}`);
    },
    [AIR]: async t => {
      await ride(t); const back = await trick(t, ['ArrowDown'], () => __pf.S.flip < -5.2), front = await trick(t, ['ArrowUp'], () => __pf.S.flip > 5.2), right = await trick(t, ['ArrowRight'], () => __pf.S.spin > 5.4), left = await trick(t, ['ArrowLeft'], () => __pf.S.spin < -5.4);
      t.check(/^Back/.test(back.name) && /^Front/.test(front.name), `down is called ${back.name}, up ${front.name}`); t.same([right.name, left.name], ['360', '360'], 'a whole turn to the right and to the left');
      const cork = await trick(t, ['ArrowDown', 'ArrowRight'], () => __pf.S.flip < -5.2 && __pf.S.spin > 5.2), grab = await trick(t, ['ArrowDown', ' '], () => __pf.S.flip < -5.2); t.check(cork.pts > back.pts + right.pts, `a flip and a spin at once are worth ${cork.pts}, one after the other ${back.pts} and ${right.pts}`); t.check(grab.pts > back.pts + 100 && grab.name.length > back.name.length, `${grab.name} is worth ${grab.pts}, ${back.name} ${back.pts}`);
    },
    [TREE]: async t => {
      await ride(t); const o = await t.eval(() => { const M = __pf.M; M.ensure(1800); const o = M.solids.find(o => o.k === 't' && o.d > 200 && o.d < 1700 && Math.abs(o.x - M.at(M.C, o.d)) < M.at(M.W, o.d) && !M.near2(o.x, o.d, 14).some(q => q !== o) && !M.feats.some(f => Math.abs(f.d - o.d) < 30)); return o && { d: o.d, x: o.x }; }); t.need(o, 'no tree on its own');
      const close = await pass(t, o, 1.7), brush = await pass(t, o, .86), hit = await pass(t, o, 0); t.same([close.over, close.mult], [false, 5], 'the run over, and the multiplier, after passing close by'); t.check(close.extra > 20, `passing close by paid ${close.extra.toFixed(0)}`); t.same([brush.over, brush.mult], [false, 1], 'the run over, and the multiplier, after brushing the tree'); t.same([hit.over, hit.why], [true, 'tree'], 'the run over, and why, after skiing into the tree'); await t.needs(() => __pf.mode === 'over', 3000, 'no end screen');
    },
    [END]: async t => {
      const row = async () => { const l = await t.eval(() => [...document.querySelectorAll('#ui .row b')].map(e => e.textContent)); return { trick: l[0], far: digits(l[1]), fast: digits(l[2]), mult: digits(l[3]) }; }, points = async () => +(/\+([\d,]+)/.exec(await t.text('#trick')) || [0, '0'])[1].replace(/,/g, '');
      await ride(t); await t.eval(() => { __pf.jump(900); __pf.S.v = 31; }); await t.run(50); await jump(t, -1); await landed(t); const first = await points(), name = await t.text('#trick b'); await jump(t, 0, .5); await landed(t); const second = await points(); t.need(second > 0 && second < first, `the tricks were worth ${first} and ${second}`); const mult = digits(await t.text('#mx')); t.check(mult > 1, 'two tricks gave no multiplier'); await t.eval(() => { __pf.S.mT = .02; }); await t.run(60);
      await fall(t); const a = await row(); t.check(a.trick.startsWith(name) && digits(a.trick) === first, `the best trick on the end screen is ${a.trick}, it was ${name} for ${first}`); t.check(Math.abs(a.far - digits(await t.text('#dist'))) < 2 && a.far > 800, `the distance on the end screen is ${a.far}, on the way it was ${await t.text('#dist')}`); t.check(a.fast >= 110 && a.fast <= 113, `the top speed on the end screen is ${a.fast} km/h after 31 m/s`); t.same(a.mult, mult, 'the best multiplier on the end screen');
      await ride(t, 'Ride again'); await fall(t); const b = await row(); t.same([digits(b.trick), b.mult], [0, 1], 'the best trick and multiplier of a second run without one'); t.check(b.far < a.far && b.fast < a.fast, `the second run was ${b.far} m and ${b.fast} km/h, the first ${a.far} and ${a.fast}`);
    },
  },
  breaks: [
    { name: 'the same trick is worth as much every time', file: 'js/core.js', find: '[1, 0.7, 0.5, 0.35, 0.25]', put: '[1, 1, 1, 1, 1]', test: 'a trick landed straight scores and raises the multiplier; the same again is worth less' },
    { name: 'landing on your head is fine', file: 'js/core.js', find: 'if (big && (fe > P.CRASH_F', put: 'if (big && (false', test: 'a fall ends the run, and the best is kept' },
    { name: 'any run is the best', file: 'js/game.js', find: 'if (run.newS) save.best.s = s;', put: 'save.best.s = s;', test: 'a fall ends the run, and the best is kept' },
    { name: 'goals are not kept', file: 'js/game.js', find: 'save.done[g.id] = 1; run.did.push(g.id);', put: 'run.did.push(g.id);', test: 'three goals unlock new skis, for good' },
    { name: 'the Daily mountain is a new one every time', file: 'js/game.js', find: 'daily ? PF.Board.seed(daily) :', put: '', test: 'the Daily mountain is the same all day, with its own best' },
    { name: 'letting go does not jump', file: 'js/core.js', find: 'up = !j && S.held;', put: 'up = false;', test: HOP },
    { name: 'a long hold jumps no higher than a tap', file: 'js/core.js', find: 'const p = P.POP + P.POP_LOAD * S.load + lip', put: 'const p = P.POP + lip', test: HOP },
    { name: 'a tuck is no faster', file: 'js/core.js', find: 'k = tuck ? P.K_TUCK : P.K;', put: 'k = P.K;', test: HOP },
    { name: 'up and down are the wrong way round', file: 'js/game.js', find: "y = (KB.held('up', keys) ? 1 : 0) - (KB.held('down', keys) ? 1 : 0)", put: "y = (KB.held('down', keys) ? 1 : 0) - (KB.held('up', keys) ? 1 : 0)", test: AIR },
    { name: 'a flip and a spin at once are worth no more', file: 'js/core.js', find: 'if (fl && sp >= 2) p *= 1.5;', put: '', test: AIR },
    { name: 'a grab is worth nothing', file: 'js/core.js', find: 'p += gs.length * 110 + gt * 190;', put: '', test: AIR },
    { name: 'letting go does not line you up', file: 'js/core.js', find: 'if (Math.abs(e) < lim) {', put: 'if (false) {', test: AIR },
    { name: 'trees can be skied through', file: 'js/core.js', find: "return fall(S, { t: 'tree', k: 'rock', i: 'ice', p: 'ice' }[o.k]);", put: 'continue;', test: TREE },
    { name: 'a brush with a tree ends the run', file: 'js/core.js', find: 'if (side > R * 0.72 && ', put: 'if (false && ', test: TREE },
    { name: 'a brush with a tree costs nothing', file: 'js/core.js', find: 'S.mult = 1; S.mT = 0; o.hit = 1;', put: 'o.hit = 1;', test: TREE },
    { name: 'passing close by pays nothing', file: 'js/core.js', find: 'const p = 25 * S.mult; S.score += p;', put: 'const p = 25 * S.mult;', test: TREE },
    { name: 'the last trick is the best', file: 'js/core.js', find: 'if (pts > S.best.p) S.best', put: 'S.best', test: END },
    { name: 'the top speed is not in km/h', file: 'js/game.js', find: 'num(S.top * 3.6)', put: 'num(S.top)', test: END },
    { name: 'the best multiplier is the last one', file: 'js/game.js', find: "'×' + S.maxMult]", put: "'×' + S.mult]", test: END },
    { name: 'the distance is the farthest ever', file: 'js/game.js', find: "['Distance', num(S.dist) + ' m']", put: "['Distance', num(save.best.d) + ' m']", test: END },
    { name: 'the pause does not stop the run', file: 'js/game.js', find: "mode = 'pause'; A.hold(true);", put: "A.hold(true);" },
    { name: 'the save is read as empty', file: 'js/game.js', find: 'if (o && o.v === 1)', put: 'if (false)' },
  ],
};
