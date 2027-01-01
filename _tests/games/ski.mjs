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

// one mountain, the same whatever the test's random numbers are: it has logs, a crevasse and all seven places on the first lap
const MOUNTAIN = { query: '?seed=2' }, on = (t, o) => t.eval(o => { __pf.jump(o.d); const S = __pf.S; Object.assign(S, { x: o.x == null ? S.x : o.x, g: true, rail: null, wob: 0, vy: 0, air: 0, load: 0, crouch: 0, flip: 0, spin: 0, v: o.v, va: o.a || 0, h: o.a || 0, hist: {}, mult: o.mult || 1, mT: o.mult ? 5 : 0 }); S.y = __pf.M.surface(S.x, S.d); }, o);
// in the air just before the far edge of the crevasse, or over its middle, with this multiplier; what comes of it
const crevasse = async (t, o) => { const a = await t.eval(o => { __pf.M.ensure(3000); const g = __pf.M.feats.find(f => f.t === 'g'); g.done = 0; __pf.jump(g.d + g.L + 1); const S = __pf.S; Object.assign(S, { x: g.x, d: o.into ? g.d + g.L / 2 : g.d + g.L - 1, y: S.y + 1, g: false, rail: null, air: .1, hi: 0, vx: 0, vd: o.into ? 3 : 12, vh: o.into ? 3 : 12, vy: -4, va: 0, h: 0, flip: 0, spin: 0, ws: 0, wf: 0, grab: null, grabs: {}, wob: 0, mult: o.mult, mT: 5 }); return [S.score, S.dist]; }, o); await t.needs(() => __pf.S.g || __pf.S.over, 3000, 'the skier never came down'); return t.eval(([s, d]) => ({ over: __pf.S.over, why: __pf.S.why, extra: __pf.S.score - s - Math.max(0, Math.floor(__pf.S.dist) - Math.floor(d)) }), a); };
// a ranking that lives in the page, with runs of other players; and what the daily screen lists
const pretend = t => t.eval(() => {
    window.firebase = { database: { ServerValue: { TIMESTAMP: 1 } } }; const DB = window.__db = {}, at = p => p.split('/').reduce((o, k) => o && o[k], DB), put = (p, v) => { const k = p.split('/'), l = k.pop(), o = k.reduce((o, q) => o[q] || (o[q] = {}), DB); if (v === null) delete o[l]; else o[l] = JSON.parse(JSON.stringify(v)); };
    PF.Board.uid = 'me'; PF.Board.init = async () => {}; PF.Board.db = { ref: p => ({ orderByChild() { return this; }, limitToLast() { return this; }, async once() { if (window.__lost && __lost(p)) throw Error('lost'); if (window.__during) await __during(p); const v = at(p); return { val: () => v === undefined ? null : v, forEach: f => { for (const k in v || {}) f({ key: k, val: () => v[k] }); } }; }, async update(w) { for (const k in w) put(p + '/' + k, w[k]); } }) };
    window.__ridden = (day, uid, far) => { const at = PF.spot(day, uid), S = PF.newRun(new PF.Mountain(PF.Board.seed(day)), { at }), tape = new PF.Tape(), held = {}, mind = {}; while (!S.over && S.d < far) { const I = PF.tidy(PF.bot(S, 1, mind), held); tape.add(I); PF.step(S, I); } return { n: uid, c: '#fff', x: 0, z: 0, h: 0, ts: 1, e: PF.VER, s: Math.round(S.score), m: Math.round(S.dist), tape: tape.text() }; };
    window.__claim = (day, uid, r, tape) => { const { tape: own, ...row } = r; put(`rooms/sj-d${day}/players/${uid}`, row); if (tape !== null) put(`rooms/sj-r${day}/players/${uid}`, { ...row, t: tape === undefined ? own : tape }); };
  });
const ranking = async t => { await t.eval(() => { PF.Board.cache = {}; PF.Board.seen = {}; }); await go(t, 'Daily mountain'); await t.needs(() => document.querySelector('#ui .bd') && !document.querySelector('#ui .bd').previousElementSibling.textContent.startsWith('Loading'), 20000, 'the ranking never finished loading'); const l = await t.eval(() => [...document.querySelectorAll('#ui .bd li')].map(e => [...e.children].map((c, i) => i === 1 ? c.textContent : +c.textContent.replace(/\D/g, '')))); const says = await t.eval(() => document.querySelector('#ui .bd').previousElementSibling.textContent); await t.key('Escape'); return [l, says]; };
const RAMP = 'a ramp throws you into the air when you just ride over it', FAR = 'a long jump over a crevasse pays like a short one';
const LAND = 'a landing a little off scores less, one well off costs the next multiplier, one far off ends the run', RAIL = 'a log is ridden by coming down on it: the longer the slide the more it pays, and letting go of Space hops off', GAP = 'jumping a crevasse pays, falling in ends the run', ICE = 'seven places come round in order, and the ice of the lake turns slowly', RANKED = 'a best of today reaches the ranking also when the page was put away while it was being sent', LEAVE = 'the bests of a run you leave are kept', TAB = 'what another tab saved stays when a run here ends or is left', DAYS = 'a run begun before midnight is for its own day, and days from a clock that ran ahead do not push today out';
const FAKES = 'the ranking shows runs that were really ridden and leaves out scores that were not', LOST = 'a run that cannot be checked keeps its place on the ranking, a better one ridden meanwhile counts, and a heap of made-up scores ends the looking', LATE = 'a daily run waits for the sign-in, from the daily screen and with R';
const BACK = 'Escape goes back from every menu screen';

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
    [BACK]: async t => {
      const title = () => t.eval(() => __pf.mode === 'title' && !document.querySelector('#ui .panel'));
      for (const l of ['Daily mountain', 'Skier', 'Settings', 'How to play']) {
        await go(t, l); t.check(!await title(), l + ' did not open'); await t.key('Escape'); t.check(await title(), 'Escape does not go back from ' + l);
      }
      await ride(t);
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
    [LAND]: async t => {
      // a backflip that touches the snow this many degrees short: how it was landed, its points and the multiplier after it
      const drop = async deg => { await jump(t, -1 + deg / 360); await t.eval(() => { const S = __pf.S; Object.assign(S, { y: S.y - 1.35, vy: -9, hist: {}, mult: 1, mT: 0 }); }); await t.needs(() => __pf.S.g || __pf.S.over, 2000, 'the skier never came down'); await t.run(60); return t.eval(() => { const d = document.querySelector('#trick > div'), S = __pf.S; return { over: S.over, why: S.why, how: d && d.className, pts: d && +(/\+([\d,]+)/.exec(d.textContent) || [0, '0'])[1].replace(/,/g, ''), mult: S.mult }; }); };
      await ride(t); const good = await drop(0), clean = await drop(18), off = await drop(42); t.same([good, clean, off].map(o => [o.over, o.how, o.mult]), [[false, 'q2', 2], [false, 'q1', 2], [false, 'q0', 1]], 'the run over, the landing and the multiplier, for a flip landed straight, 18 and 42 degrees short'); t.check(good.pts > clean.pts * 1.1 && clean.pts > off.pts * 1.5 && off.pts > 0, `the three were worth ${good.pts}, ${clean.pts} and ${off.pts}`);
      const bad = await drop(75); t.same([bad.over, bad.why], [true, 'under'], 'the run over, and why, for one 75 degrees short'); await t.needs(() => __pf.mode === 'over', 6000, 'no end screen');
    },
    [RAIL]: { spec: MOUNTAIN, test: async t => {
      await ride(t); t.need(await t.eval(() => { __pf.M.ensure(3000); return __pf.M.feats.some(f => f.t === 'r'); }), 'no log on this mountain');
      // coming down on the near end of the log; hop: let go of Space on it. What it says, and how much the score and the multiplier went up
      const slide = async hop => {
        await on(t, { d: 1900, v: 15 }); const from = await t.eval(() => { const S = __pf.S, r = __pf.M.feats.find(f => f.t === 'r'); Object.assign(S, { x: r.x + r.s * .5, d: r.d + r.c * .5, y: r.y0 + .1, g: false, air: .5, hi: .5, vy: -1, vh: 15, vx: 15 * r.s, vd: 15 * r.c, va: r.a, h: r.a, grabs: {}, grab: null, swIn: 0, railOff: 0 }); return S.score; });
        await t.needs(() => __pf.S.rail || __pf.S.over, 1000, 'coming down on the log does not get you onto it'); if (hop) { await t.key(' ', 250); t.check(await t.eval(() => !__pf.S.rail && !__pf.S.g && __pf.S.vy > 0), 'letting go of Space does not hop off the log'); }
        await t.needs(() => !__pf.S.rail, 5000, 'the log never ended'); return t.eval(from => ({ says: document.querySelector('#trick').textContent, got: __pf.S.score - from, mult: __pf.S.mult }), from);
      };
      const pts = o => +(/\+([\d,]+)/.exec(o.says) || [0, '0'])[1].replace(/,/g, ''), all = await slide(false), some = await slide(true); t.check(pts(some) > 50 && pts(all) > pts(some) + 50, `the whole log says “${all.says}”, hopping off early “${some.says}”`); t.check(all.got >= pts(all), `“${all.says}”, but the score went up by ${all.got}`); t.same([all.mult, some.mult], [2, 2], 'the multiplier after each');
    } },
    [GAP]: { spec: MOUNTAIN, test: async t => {
      await ride(t); const drop = o => crevasse(t, o); // the last metre of a jump that just clears it, then one into the middle
      const one = await drop({ mult: 1 }), three = await drop({ mult: 3 }); t.same([one.over, three.over], [false, false], 'the run over after landing on the far side'); t.check(one.extra >= 50, `clearing it paid ${one.extra}`); t.same(three.extra, one.extra * 3, 'what it pays with a multiplier of three');
      const into = await drop({ mult: 1, into: 1 }); t.same([into.over, into.why], [true, 'gap'], 'the run over, and why, after falling into it'); await t.needs(() => __pf.mode === 'over', 6000, 'no end screen');
    } },
    [ICE]: { spec: MOUNTAIN, test: async t => {
      await ride(t); await t.run(100); const P = await t.eval(() => { __pf.M.ensure(5200); return __pf.M.places.slice(0, 8).map(p => p.d0); }), names = [await t.text('#place')]; for (const d of P.slice(1)) { await on(t, { d: d - 4, v: 18 }); await t.run(400); names.push(await t.text('#place')); }
      t.same([new Set(names).size, names[7]], [7, names[0]], `how many different places there are, and the one after the last (${names.join(', ')})`);
      // half a second of carving on a stretch with nothing on it, in this place
      const carve = async i => { const d = await t.eval(([a, b]) => { for (let d = a + 80; d < b - 60; d += 4) if (!__pf.M.feats.some(f => f.d > d - 40 && f.d < d + 45)) return d; }, [P[i], P[i + 1]]); t.need(d, 'no empty stretch in ' + names[i]); await on(t, { d, v: 18 }); await t.key('ArrowRight', 500); return t.eval(() => __pf.S.va); }, snow = await carve(1), ice = await carve(3);
      t.check(snow > .1 && ice > 0 && ice < snow * .75, `half a second of carving turns you by ${(snow * 57.3).toFixed(0)} degrees on snow and ${(ice * 57.3).toFixed(0)} on the ice`);
    } },
    [RAMP]: { spec: MOUNTAIN, test: async t => {
      await ride(t); const k = await t.eval(() => { __pf.M.ensure(3000); const k = __pf.M.feats.find(f => f.t === 'k' && f.size === 'm' && f.d > 300); return k && { x: k.x - k.s * 11, d: k.d - k.c * 11, a: k.a, v: 18 }; }); t.need(k, 'no ramp on this mountain'); await on(t, k); await t.needs(() => !__pf.S.g, 3000, 'the ramp never ended'); const [vy, v] = await t.eval(() => [__pf.S.vy, __pf.S.vh]); t.check(vy > 0, `riding over a ramp at 18 metres a second throws you ${vy > 0 ? 'up' : 'down'} at ${Math.abs(vy).toFixed(0)}, with ${v.toFixed(0)} left going forward`);
    } },
    [FAR]: { spec: MOUNTAIN, test: async t => {
      await ride(t); const near = await crevasse(t, { mult: 1 }), from = await t.eval(() => { const g = __pf.M.feats.find(f => f.t === 'g'); g.done = 0; return { x: g.k.x, d: g.k.d - 20, v: 26 }; }); await t.page.keyboard.down(' '); await on(t, from); const [s, d] = await t.eval(() => [__pf.S.score, __pf.S.dist]); await t.needs(d => __pf.S.d > d + 18.6, 4000, 'the lip never came', from.d); await t.page.keyboard.up(' ');
      await t.needs(() => !__pf.S.g, 500, 'letting go at the lip does not jump'); await t.needs(() => __pf.S.g || __pf.S.over, 6000, 'the jump never came down'); const o = await t.eval(([s, d]) => { const S = __pf.S, g = __pf.M.feats.find(f => f.t === 'g'); return { over: S.over, extra: S.score - s - Math.max(0, Math.floor(S.dist) - Math.floor(d)), past: S.d - g.d - g.L, done: g.done }; }, [s, d]); t.same(o.over, false, 'the run over after a jump from the lip'); t.check(o.done && o.extra >= near.extra, `a jump that lands ${o.past.toFixed(0)} metres past the crevasse pays nothing for clearing it, a short one ${near.extra}`);
    } },
    [RANKED]: async t => {
      // a run on today's mountain that stays at this score, put away in the middle and ended after that: the scores sent, with a ranking that answers or doesn't
      const sent = async (score, answers) => { await t.eval(ok => { window.__sent = []; PF.Board.uid = 'me'; PF.Board.send = (day, r) => { __sent.push(r.s); return ok ? Promise.resolve() : new Promise(() => {}); }; }, answers); await go(t, 'Daily mountain'); await ride(t, 'Ride today'); await t.eval(n => { Object.defineProperty(__pf.S, 'score', { get: () => n, set() {} }); }, score); await t.eval(() => __clk.away(true)); await t.eval(() => __clk.away(false)); await go(t, 'Keep riding'); await fall(t); const l = await t.eval(() => __sent); await go(t, 'Menu'); return l; };
      t.same(await sent(1500, false), [1500, 1500], 'the scores sent when the ranking never answered while the page was away'); t.same(await sent(1800, true), [1800], 'the scores sent when it did');
    },
    [LEAVE]: async t => {
      // a run with this much so far; what it has, and what is saved: best score, metres, trick and its points, the runs that ended and the best on today's mountain
      const at = () => t.eval(() => { const S = __pf.S; return [Math.round(S.score), Math.round(S.dist), S.best.n, S.best.p]; }), good = (score, dist, p) => t.eval(([score, dist, p]) => { Object.assign(__pf.S, { score, dist, best: { n: 'Backflip', p } }); }, [score, dist, p]), riding = () => t.needs(() => __pf.mode === 'play' && __pf.S.t > .4, 5000, 'the run never started');
      const kept = async (want, words) => t.same(await t.eval(() => { const o = JSON.parse(localStorage['powderflip:v1'] || '{}'), b = o.best || {}; return [b.s, b.d, b.n, b.p, o.runs, ...Object.values(o.day || {})]; }), want, 'best score, metres and trick, runs that ended and today’s best after ' + words);
      let a; await ride(t); await good(2500, 700, 500); await t.key('Escape'); a = await at(); await go(t, 'Menu'); await kept([...a, 0], 'Menu'); await ride(t); await good(2600, 710, 510); await t.key('Escape'); a = await at(); await go(t, 'Start again'); await kept([...a, 0], 'Start again');
      await riding(); await good(2700, 720, 520); a = await at(); await t.key('r'); await kept([...a, 0], 'R'); await riding(); await good(2800, 730, 530); await t.key('Escape'); a = await at(); await t.load(true); await kept([...a, 0], 'closing the page');
      await ride(t); await good(2900, 740, 540); await t.eval(() => __clk.away(true)); a = await at(); await kept([...a, 0], 'putting the page away'); await t.eval(() => __clk.away(false)); await go(t, 'Keep riding'); await fall(t); a = await at(); await kept([...a, 1], 'coming back and falling'); t.same(await t.text('#ui .new'), 'New best', 'what the end of that run says');
      await ride(t, 'Ride again'); await t.run(400); await t.key('Escape'); await go(t, 'Menu'); await kept([...a, 1], 'leaving with less'); await t.eval(() => { window.__sent = []; PF.Board.uid = 'me'; PF.Board.send = async (day, r) => { __sent.push(r.s); }; });
      await go(t, 'Daily mountain'); await ride(t, 'Ride today'); await good(1500, 300, 100); await t.key('Escape'); const [day] = await at(); await go(t, 'Menu'); await kept([...a, 1, day], 'leaving today’s mountain'); t.same(await t.eval(() => __sent), [day], 'the scores sent to today’s ranking');
      await t.eval(() => { __pf.testing(true); }); await ride(t); await good(9000, 2000, 900); await fall(t); await kept([...a, 1, day], 'a run with everything unlocked');
    },
    [TAB]: async t => {
      // another tab saves: a better score, a goal, an outfit, a best of today and this many runs; then what is there, with this score, metres, trick and runs
      const goal = await t.eval(() => PF.GOALS[0].id), other = runs => t.eval(([runs, goal]) => { localStorage['powderflip:v1'] = JSON.stringify({ v: 1, best: { s: 9000, d: 400, n: 'Cork', p: 50 }, runs, done: { [goal]: 1 }, kit: { r: 1, o: 1, s: 1 }, day: { 20261219: 700 } }); }, [runs, goal]);
      const kept = async (want, words) => t.same(await t.eval(() => { const { best: b, runs, done, kit, day } = JSON.parse(localStorage['powderflip:v1']); return [[b.s, b.d, b.n, b.p, runs], Object.keys(done), kit, day]; }), [want, [goal], { r: 1, o: 1, s: 1 }, { 20261219: 700 }], 'best score, metres and trick, runs, goals, outfit and daily bests after ' + words), good = (score, dist, p) => t.eval(([score, dist, p]) => { Object.assign(__pf.S, { score, dist, best: { n: 'Backflip', p } }); }, [score, dist, p]);
      await ride(t); await good(2500, 700, 500); await t.key('Escape'); await other(30); await t.load(true); await kept([9000, 700, 'Backflip', 500, 30], 'closing a page that was open all along');
      await ride(t); await good(9100, 710, 510); await t.key('Escape'); await t.eval(() => __clk.away(true)); await kept([9100, 710, 'Backflip', 510, 30], 'putting the page away'); await t.load(true); await kept([9100, 710, 'Backflip', 510, 30], 'closing it after that');
      await ride(t); await other(40); await good(100, 20, 10); await fall(t); const d = await t.eval(() => Math.round(__pf.S.dist)); await kept([9000, Math.max(400, d), 'Cork', 50, 41], 'a fall');
      await ride(t, 'Ride again'); await good(100, 20, 10); await t.eval(() => { window.__wrote = 0; const set = Storage.prototype.setItem; Storage.prototype.setItem = function (k) { if (k === 'powderflip:v1') __wrote++; return set.apply(this, arguments); }; }); await t.key('Escape'); await go(t, 'Menu'); t.same(await t.eval(() => __wrote), 0, 'how often it saved for a run with nothing new');
    },
    [FAKES]: async t => {
      // a ranking that lives in the page: me from the real game, two others with runs of their own, and then scores nobody rode
      await pretend(t);
      const day = await t.eval(() => PF.Board.today()), list = async () => (await ranking(t))[0];
      await go(t, 'Daily mountain'); await ride(t, 'Ride today'); await t.key('ArrowRight', 900); await t.key('ArrowLeft', 500); await t.run(3000); t.same(await t.eval(() => __pf.mode), 'play', 'the run on today’s mountain'); await t.key('Escape'); await go(t, 'Menu'); await t.needs(day => __db.rooms && __db.rooms['sj-d' + day], 3000, 'a run on today’s mountain never reached the ranking', day); const mine = await t.eval(day => __db.rooms['sj-d' + day].players.me.s, day);
      const real = await t.eval(day => ['ann', 'bo'].map((u, i) => { const r = __ridden(day, u, 500 + i * 300); __claim(day, u, r); return [u, r.s]; }), day), want = [...real, ['Skier', mine]].sort((a, b) => b[1] - a[1]).map(([n, s], i) => [i + 1, n, s]); t.same(await list(), want, 'the ranking with three runs that were ridden');
      await t.eval(day => { const r = __ridden(day, 'bo', 800), claim = (u, o, tape) => __claim(day, u, { ...r, n: u, ...o }, tape); claim('no run', { s: 90000, m: 3000 }, null); claim('one more', { s: r.s + 1 }); claim('copied', {}); claim('nonsense', { s: r.s + 50 }, '1.not a run'); claim('old', { e: undefined, s: 99999, m: 4000 }); const y = __ridden('20261219', 'yesterday', 900); __claim(day, 'yesterday', y); }, day);
      t.same(await list(), want, 'the ranking after six scores nobody rode');
      t.same(await t.eval(async day => { const at = s => PF.Board.send(day, { ...__ridden(day, 'me', 600), k: '', p: 0, uid: 'me', ...s }).then(() => __db.rooms['sj-d' + day].players.me.s); return [await at({ s: 7000 }), await at({ s: 6000 }), await at({ s: 7100 })]; }, day), [7000, 7000, 7100], 'my line after 7000, then 6000, then 7100');
      t.same(await t.eval(async day => { __db.rooms['sj-d' + day].players.me.s = 9000; await PF.Board.send(day, { ...__ridden(day, 'me', 600), k: '', p: 0, uid: 'me', s: 8000 }); return __db.rooms['sj-d' + day].players.me.s; }, day), 9000, 'my line after another tab sent 9000 and this one 8000');
    },
    [LOST]: async t => {
      await pretend(t); const day = await t.eval(() => PF.Board.today()), list = () => ranking(t);
      const all = await t.eval(day => ['ann', 'bo', 'cy'].map((u, i) => { const r = __ridden(day, u, 500 + i * 300); __claim(day, u, r); return [u, r.s]; }).sort((a, b) => b[1] - a[1]), day), rows = all.map(([n, s], i) => [i + 1, n, s]);
      // the run of the second one cannot be fetched: the third stays third, and the screen says so
      await t.eval(u => { window.__lost = p => p.includes('sj-r') && p.endsWith('/' + u); }, all[1][0]); t.same(await list(), [[rows[0], rows[2]], 'Some runs couldn\'t be checked just now, so places may change.'], 'the ranking, and what it says, while one run cannot be fetched');
      await t.eval(() => { window.__lost = null; }); t.same(await list(), [rows, ''], 'the ranking, and what it says, once it can be fetched again');
      // the first one rides a better run between the list being read and their run being fetched
      await t.eval(([day, u]) => { window.__during = p => { if (p.includes('sj-r') && p.endsWith('/' + u)) { window.__during = null; __claim(day, u, __ridden(day, u, 2600)); } }; }, [day, all[0][0]]); t.same((await list())[0].map(r => r[1]), all.map(a => a[0]), 'the ranking when the first one beats their own run meanwhile');
      // a heap of made-up scores on top: the looking ends, and nobody made up shows
      const made = await t.eval(async day => { const r = __ridden(day, 'bo', 60); for (let i = 0; i < 60; i++) __claim(day, 'fake' + i, { ...r, n: 'fake' + i, s: 90000 + i, m: 3000 }); PF.Board.cache = {}; PF.Board.seen = {}; const seen = []; const o = await PF.Board.top(day, q => seen.push(q.n)).catch(e => e.message); return [seen.filter(n => n.startsWith('fake')).length, Object.keys(PF.Board.seen).length, typeof o]; }, day); t.same(made[0], 0, 'made-up scores that show'); if (made[1] > 40) throw Error(`${made[1]} of 60 made-up scores were ridden again before it gave up`);
    },
    [LATE]: async t => {
      // the sign-in answers a second after the run is asked for, from the daily screen and then with R
      await pretend(t); for (const how of ['the daily screen', 'R']) { await t.eval(() => { const B = PF.Board; B.uid = null; B.init = () => new Promise(ok => setTimeout(() => { B.uid = 'me'; ok(); }, 800)); }); if (how === 'R') await t.key('r'); else { await go(t, 'Daily mountain'); await go(t, 'Ride today'); } await t.needs(() => __pf.mode === 'play' && __pf.S.t > .3, 9000, 'the run never started'); t.same(await t.eval(() => __pf.run.uid), 'me', `who rides a daily run begun from ${how} before the sign-in answered`); }
    },
    [DAYS]: { spec: { date: '2026-12-20T23:59:30-05:00' }, test: async t => {
      const today = async score => { await go(t, 'Daily mountain'); await ride(t, 'Ride today'); await t.eval(score => { __pf.S.score = score; }, score); await t.key('Escape'); }, days = () => t.eval(() => JSON.parse(localStorage['powderflip:v1']).day), tag = () => t.eval(() => [...document.querySelectorAll('#ui .act button')].find(b => b.textContent.startsWith('Daily mountain')).textContent.replace(/\D/g, ''));
      await today(1500); await t.run(40000); t.same(await t.eval(() => PF.Board.today()), '20261221', 'the day after the pause'); await go(t, 'Menu'); t.same([Object.keys(await days()), await tag()], [['20261220'], ''], 'the days with a best, and the best of today on the menu, after a run begun before midnight');
      await t.eval(() => { const o = JSON.parse(localStorage['powderflip:v1']); for (let d = 10; d < 20; d++) o.day['202701' + d] = 100; localStorage['powderflip:v1'] = JSON.stringify(o); }); await t.load(true); await today(1800); const [best, day] = await t.eval(() => [Math.round(__pf.S.score), PF.Board.today()]); await go(t, 'Menu'); t.same([(await days())[day], await tag()], [best, String(best)], 'the best of today, with ten days still to come in the save');
    } },
  },
  breaks: [
    { name: 'Escape does nothing on a menu screen', file: 'js/game.js', find: "ui.querySelector('.panel')) show('title');", put: "false) show('title');", test: BACK },
    { name: 'Menu loses the bests', file: 'js/game.js', find: 'function home() { leave();', put: 'function home() {', test: LEAVE },
    { name: 'Start again loses the bests', file: 'js/game.js', find: '() => { leave(); mode =', put: '() => { mode =', test: LEAVE },
    { name: 'R loses the bests', file: 'js/game.js', find: 'return; leave(); A.start();', put: 'return; A.start();', test: LEAVE },
    { name: 'closing the page loses the bests', file: 'js/game.js', find: "addEventListener('pagehide', () => leave());", put: '', test: LEAVE },
    { name: 'putting the page away loses the bests', file: 'js/game.js', find: 'pause(); leave(); }', put: 'pause(); }', test: LEAVE },
    { name: 'leaving only keeps the score', file: 'js/game.js', find: 'if (S.dist > save.best.d)', put: 'if (S.over && S.dist > save.best.d)', test: LEAVE },
    { name: 'leaving today\'s mountain loses its best', file: 'js/game.js', find: 'if (run.daily) { if (s >', put: 'if (S.over && run.daily) { if (s >', test: LEAVE },
    { name: 'a best that was put away is not new at the end', file: 'js/game.js', find: 'run.newS = s > run.bestS && s >= save.best.s;', put: 'run.newS = s > save.best.s;', test: LEAVE },
    { name: 'leaving writes an old save over that of another tab', file: 'js/game.js', find: '&& !kept) { newest();', put: '&& !kept) {', test: TAB },
    { name: 'a fall writes an old save over that of another tab', file: 'js/game.js', find: 'newest(); keepBests(true); const s', put: 'keepBests(true); const s', test: TAB },
    { name: 'a run with nothing new is saved', file: 'js/game.js', find: 'if (keepBests()) store();', put: 'keepBests(); store();', test: TAB },
    { name: 'a send that got no answer is not tried again', file: 'js/game.js', find: '(ended ? r.sent : r.sending) === s', put: 'r.sending === s', test: RANKED },
    { name: 'every score goes to the ranking', file: 'js/board.js', find: 'if (v && v.e === PF.VER && +v.s >= s) return;', put: '', test: FAKES },
    { name: 'a score shows without riding its run again', file: 'js/board.js', find: '!!r && r.s === v.s && r.m === v.m', put: 'true', test: FAKES },
    { name: 'the score of another tab is written over', file: 'js/board.js', find: 'if (v && v.e === PF.VER && +v.s >= s) return;', put: 'if (v && v.e === PF.VER && +v.s >= s && !(v.s > 8500)) return;', test: FAKES },
    { name: 'a run that cannot be checked gives up its place', file: 'js/board.js', find: '{ at++; lost++; }', put: '{ lost++; }', test: LOST },
    { name: 'nothing says a run could not be checked', file: 'js/game.js', find: 'st.textContent = lost ?', put: 'st.textContent = false ?', test: LOST },
    { name: 'a better run ridden meanwhile is a fake', file: 'js/board.js', find: '(v.s > q.s || (v.s', put: '((v.s', test: LOST },
    { name: 'made-up scores keep the looking going', file: 'js/board.js', find: 'if (bad > 29 || ', put: 'if (', test: LOST },
    { name: 'R does not wait for the sign-in', file: 'js/game.js', find: 'if (known) Promise.race', put: "if (known && from === 'title') Promise.race", test: LATE },
    { name: 'a copied run counts', file: 'js/core.js', find: "PF.spot = (day, uid) => uid ?", put: 'PF.spot = (day, uid) => false ?', test: FAKES },
    { name: 'the presses written down are not the ones ridden', file: 'js/game.js', find: 'run.tape.add(I)', put: 'run.tape.add({ x: 0, y: 0, j: false })', test: FAKES },
    { name: 'a run is for the day it ends on', file: 'js/game.js', find: 'function keepBests(ended) {', put: 'function keepBests(ended) { if (run.daily) run.daily = PF.Board.today();', test: DAYS },
    { name: 'days still to come push today out', file: 'js/game.js', find: '.filter((k) => k !== run.daily)', put: '', test: DAYS },
    { name: 'a run with everything unlocked counts', file: 'js/game.js', find: 'JSON.stringify(kept || save)', put: 'JSON.stringify(save)', test: LEAVE },
    { name: 'a ramp throws you down behind its edge', file: 'js/core.js', find: 'f = M.sfK ? 0 : e;', put: 'f = e;', test: RAMP },
    { name: 'a crevasse only pays right behind it', file: 'js/core.js', find: 'if (S.gap && !S.ghost && !S.gap.done) {', put: 'if (S.gap && !S.ghost && !S.gap.done && S.d < S.gap.d + 28) {', test: FAR },
    { name: 'the same trick is worth as much every time', file: 'js/core.js', find: '[1, 0.7, 0.5, 0.35, 0.25]', put: '[1, 1, 1, 1, 1]', test: 'a trick landed straight scores and raises the multiplier; the same again is worth less' },
    { name: 'landing on your head is fine', file: 'js/core.js', find: 'if (big && (fe > P.CRASH_F', put: 'if (big && (false', test: 'a fall ends the run, and the best is kept' },
    { name: 'any run is the best', file: 'js/game.js', find: 'if (s > save.best.s) save.best.s = s;', put: 'save.best.s = s;', test: 'a fall ends the run, and the best is kept' },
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
    { name: 'every landing pays the same', file: 'js/core.js', find: 'const qm = [0.5, 1, 1.25][q]', put: 'const qm = 1', test: LAND },
    { name: 'a wobbly landing still raises the multiplier', file: 'js/core.js', find: 'if (q && rep > 0.3) S.mult', put: 'if (rep > 0.3) S.mult', test: LAND },
    { name: 'any landing within a quarter turn is fine', file: 'js/core.js', find: 'CRASH_F: 58 / DEG', put: 'CRASH_F: 90 / DEG', test: LAND },
    { name: 'a long slide pays no more than a short one', file: 'js/core.js', find: '+ S.railT * 210 +', put: '+', test: RAIL },
    { name: 'letting go does not hop off a rail', file: 'js/core.js', find: 'if (up || end) {', put: 'if (end) {', test: RAIL },
    { name: 'a crevasse is solid snow', file: 'js/core.js', find: "return fall(S, 'gap', f)", put: 'continue', test: GAP },
    { name: 'jumping a crevasse pays nothing', file: 'js/core.js', find: 'const p = 200 * S.mult; S.score += p;', put: 'const p = 200 * S.mult;', test: GAP },
    { name: 'a crevasse ignores the multiplier', file: 'js/core.js', find: 'const p = 200 * S.mult;', put: 'const p = 200;', test: GAP },
    { name: 'the mountain stays in its third place', file: 'js/core.js', find: 'this.places.push({ i: this.pi % 7,', put: 'this.places.push({ i: Math.min(2, this.pi),', test: ICE },
    { name: 'ice is like snow', file: 'js/core.js', find: 'lerp(P.GRIP, P.GRIP_ICE, ice)', put: 'P.GRIP', test: ICE },
    { name: 'the pause does not stop the run', file: 'js/game.js', find: "mode = 'pause'; A.hold(true);", put: "A.hold(true);" },
    { name: 'the save is read as empty', file: 'js/game.js', find: 'if (o && o.v === 1)', put: 'if (false)' },
  ],
};
