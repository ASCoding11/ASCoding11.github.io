/* How well the bots play: node e63334287a3deaa3/boostball/tests/bots.js     (GAME=<folder> tests another copy of the site)
   Plays whole matches bot against bot, without drawing, and counts what goes wrong (watch.js says how). About six minutes on its own; PART=levels, play, rates or quick runs
   one part of it, so the four can go side by side.
   One match says little, so the limits below leave room for luck; to compare two versions properly use watch.js over a
   couple of hundred matches. */
'use strict';
const L = require('./lib.js'), { watch } = require('./watch.js'), { done } = L;
const check = (name, ok, more) => L.check(ok, name, more);
const pc = (a, b) => 100 * a / Math.max(1e-6, b), n1 = (v) => v.toFixed(1), jobs = +process.env.JOBS || 3, game = process.env.GAME;
const run = (n, size, lv, fps) => watch({ n, size, lv, fps: fps || 60, seed: 5, jobs, game });

// A bot alone with a slow ball in the other half: how often its first touch sends the ball into the goal
async function openGoals(p, lv) {
  return p.evaluate((lv) => {
    const B = __bb; let sd = 77; const rnd = () => { sd = sd * 16807 % 2147483647; return sd / 2147483647; }; Math.random = rnd;
    B.manual(true); B.noRender = true; const r = { n: 0, on: 0, goal: 0 };
    for (let k = 0; k < 280; k++) {
      B.setPaused(false); B.startLocal('practice', { size: 1, len: 300000, mates: [], foes: [{ d: 'easy' }] });
      const me = B.me, foe = B.cars.find((c) => c !== me); me.isBot = true; me.diff = lv;
      while (B.phaseOf(B.nowMs()) !== 'play') B.advance(.1);
      B.cars.forEach((c) => { c.demo = 1e9; }); B.advance(2.7); me.demo = 0; foe.demo = 1e9;   // past the kickoff, their car out of it
      const z = 10 + rnd() * 75, x = (rnd() * 2 - 1) * 55;
      B.ball.pos.set(x, 1.825 + (rnd() < .4 ? rnd() * 6 : 0), z); B.ball.vel.set((rnd() * 2 - 1) * 10, 0, (rnd() * 2 - 1) * 10);
      B.placeCar(me, Math.max(-70, Math.min(70, x + (rnd() * 2 - 1) * 40)), z - 8 - rnd() * 45, (rnd() * 2 - 1) * 1.5); me.boost = 30 + rnd() * 50;
      if (B.looks) B.looks.length = 0;
      const g = B.R.g, b = B.lastTouchBt; let first = 0; r.n++;
      for (let t = 0; t < 9 && B.R.g === g; t += 1 / 60) { B.setPaused(false); B.advance(1 / 60); if (!first && B.lastTouchBt !== b) { first = 1; if (B.predictGoal(B.ball.pos, B.ball.vel, 4) === 1) r.on++; } }
      if (B.R.g !== g && B.R.gt === 0) r.goal++;
    }
    return r;
  }, lv);
}
// Nothing it couldn't know or do: the same run twice, but the second time the ball is moved across the pitch. The bot must
// do exactly the same until its reaction time is up, and something else soon after.
async function fair(p, lv) {
  return p.evaluate((lv) => {
    const B = __bb, out = { over: 0, react: B.DIFF[lv].react, at: [] }; B.manual(true); B.noRender = true;
    const go = (k, to) => {
      let sd = 991 + k; Math.random = () => { sd = sd * 16807 % 2147483647; return sd / 2147483647; };
      B.setPaused(false); B.startLocal('practice', { size: 1, len: 300000, mates: [], foes: [{ d: 'easy' }] });
      const me = B.me, foe = B.cars.find((c) => c !== me); me.isBot = true; me.diff = lv; while (B.phaseOf(B.nowMs()) !== 'play') B.advance(.1);
      foe.demo = 1e9; me.demo = 1e9; B.advance(2.7); me.demo = 0; foe.demo = 1e9; sd = 77 + k;
      const from = -35 + k * 2, put = (x) => { B.ball.pos.set(x, 1.825, 40); B.ball.vel.set(0, 0, 0); }, rec = [];
      put(from); B.placeCar(me, 0, -30, 0); me.boost = 30; if (B.looks) B.looks.length = 0;
      for (let i = 0; i < 30; i++) { put(from); B.advance(1 / 60); }
      for (let i = 0; i < 54; i++) { put(to === undefined ? from : to); B.advance(1 / 60); const s = me.inp; rec.push([s.thr, s.steer, s.pitch, +s.boost, +s.jump, +s.slide]); if ([s.thr, s.steer, s.pitch, s.roll].some((v) => !(Math.abs(v) <= 1))) out.over++; }
      return rec;
    };
    for (let k = 0; k < 12; k++) {
      const differ = (a, b) => { const i = a.findIndex((v, n) => v.some((x, m) => Math.abs(x - b[n][m]) > .25)); return (i < 0 ? 99 : i + 1) / 60; };
      const a = go(k), b = go(k, 60), t = differ(a, b);
      out.at.push(t);
    }
    return out;
  }, lv);
}

(async () => {
  const part = (k) => !process.env.PART || process.env.PART === k;
  if (part('levels')) {
  console.log('levels');
  const lad = { 'Pro over Rookie': ['normal', 'easy'], 'All-Star over Pro': ['hard', 'normal'] };
  for (const k in lad) {
    let w = [0, 0], g = [0, 0], txt = [];
    for (const [n, size] of [[15, 1], [12, 2], [9, 3]]) {
      const r = await run(n, size, lad[k]); w = w.map((v, i) => v + r.wins[i]); const q = r.teams.map((t) => t.goals); g = g.map((v, i) => v + q[i]); txt.push(size + 'v' + size + ' ' + r.wins.join('-') + ', goals ' + q.join('-'));
    }
    check(k + ': wins at least six matches in ten, and 57% of the goals', pc(w[0], w[0] + w[1]) >= 60 && pc(g[0], g[0] + g[1]) >= 57, txt.join('; '));
  }
  }
  if (part('play')) {
  console.log('how they play');
  for (const [lv, size, n] of [['easy', 2, 6], ['normal', 3, 6], ['hard', 3, 6]]) {
    const r = await run(n, size, [lv, lv]), a = r.teams[0], b = r.teams[1], sum = (k) => a[k] + b[k], tag = lv + ' ' + size + 'v' + size + ': ';
    check(tag + 'never pushes against a post or a wall for long', sum('stuck') / r.n < 1.5, n1(sum('stuck') / r.n) + ' s a match');
    check(tag + 'rarely knocks a harmless ball at its own net', sum('wrong') / r.n < 1.8, n1(sum('wrong') / r.n) + ' a match, both teams');
    check(tag + 'one goes for the ball, not the pack', pc(sum('pack'), 2 * r.play) < 6, n1(pc(sum('pack'), 2 * r.play)) + '% of play');
    check(tag + 'somebody stays between the ball and the goal', pc(sum('empty'), sum('half')) < 30, 'nobody there ' + n1(pc(sum('empty'), sum('half'))) + '% of the time');
    check(tag + 'somebody always goes for the ball', pc(r.idle, r.play) < 9 && !r.quiet.length, n1(pc(r.idle, r.play)) + '% nobody');
  }
  }
  if (part('rates')) {
  console.log('slow phone, fast screen');
  const f = {}; for (const fps of [30, 144]) { const r = await run(9, 2, ['hard', 'hard'], fps); f[fps] = { goals: (r.teams[0].goals + r.teams[1].goals) / r.n, touches: (r.teams[0].touches + r.teams[1].touches) / r.n, stuck: (r.teams[0].stuck + r.teams[1].stuck) / r.n }; }
  check('the bots touch the ball as often at 30 frames a second as at 144', Math.abs(f[30].touches / f[144].touches - 1) < .15, n1(f[30].touches) + ' and ' + n1(f[144].touches));
  check('and score about as much', Math.abs(f[30].goals - f[144].goals) < 2.6, n1(f[30].goals) + ' and ' + n1(f[144].goals) + ' a match');

  }
  if (!part('quick')) return done();
  const s = await L.start(game), p = await s.open({});
  console.log('open goals');
  const og = await openGoals(p, 'hard');
  check('All-Star puts an open goal on target with its first touch 35 times in a hundred', pc(og.on, og.n) >= 35, n1(pc(og.on, og.n)) + '% of ' + og.n);
  console.log('no cheating');
  for (const lv of ['easy', 'normal', 'hard']) {
    const r = await fair(p, lv);
    // (the middle one of twelve: two runs with nothing changed can differ too, by a rounding in the clock)
    const at = r.at.sort((a, b) => a - b), mid = at[6];
    check(lv + ': turns for a ball that jumped elsewhere only after its reaction time, and soon after it', mid > r.react - .04 && mid < r.react + .3, 'after ' + mid.toFixed(2) + ' s, reaction time ' + r.react);
    check(lv + ': its stick never goes past full', !r.over);
  }
  check('no errors on the page', !p.errs.length, p.errs.slice(0, 3));
  await s.stop(); done();
})();
