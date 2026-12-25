/* Watches whole matches of Boostball's bots, much faster than real time and without drawing, and counts what goes wrong.
     node e63334287a3deaa3/boostball/tests/watch.js [matches] [size 1-3] [blue level] [orange level]     levels: easy, normal, hard
   FPS=30 plays as a slow phone would (60 unless said), GAME=<folder> watches another copy of the site, SEED=n other matches,
   JOBS=n browsers at a time, JSON=1 prints one line of numbers. The human's car is driven by a bot too.
   What is counted, for each team: goals; own goals (the last touch was its own); pack, how much of play two or more
   of its cars are on top of the ball; empty, how much of the time the ball is in its half with nobody goal side of it; open goals, a slow
   low ball in front of the other net with nobody in the way and a car behind it, and how many of those went in within 4 s;
   knocked at its own net, how often a touch sent a ball that was not going in toward its own goal; stuck, seconds a match a car pushes against something without moving; idle, how much of play nobody goes for the ball. */
'use strict';
const L = require('./lib.js');
function play(o) {
  const B = window.__bb, D = Math.PI / 180, AL = 102.4, GW = 17.86, f = o.fps, dt = 1 / f, dirs = [1, -1];
  let s = (o.seed * 7919 + 13) % 2147483647; Math.random = () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
  const team = () => ({ goals: 0, own: 0, pack: 0, empty: 0, half: 0, open: 0, openIn: 0, stuck: 0, saves: 0, shots: 0, touches: 0, demos: 0, bump: 0, wrong: 0 });
  const r = { teams: [team(), team()], play: 0, idle: 0, first: [], kickGoals: 0, len: 0, ot: 0, high: 0, wins: [0, 0], stuckAt: [], ownHow: [], quiet: [], wrongAt: [] };
  B.manual(true); B.noRender = true; for (const l in o.set || {}) B.DIFF[l] = Object.assign({}, B.DIFF[l] || B.DIFF.hard, o.set[l]);
  const pre = { p: B.ball.pos.clone(), v: B.ball.vel.clone() };
  for (let m = 0; m < o.n; m++) {
    B.startLocal('practice', { size: o.size, len: (o.len || 5) * 60000, mates: Array.from({ length: o.size }, () => ({ d: o.lv[0] })), foes: Array.from({ length: o.size }, () => ({ d: o.lv[1] })) });
    const me = B.me; me.isBot = true; me.diff = o.lv[0]; for (const c of B.cars) c.brain.old = o.old && c.team === (o.old === 'blue' ? 0 : 1);
    const cars = B.cars, ball = B.ball, st = new Map(cars.map((c) => [c, { slow: 0 }])), open = [null, null];
    let quiet = 0, g = 0, t = 0, kick = 0, touched = 0, tick = 0, near = 0;
    while (B.phaseOf(B.nowMs()) !== 'over' && t < 900) {
      B.setPaused(false); pre.p.copy(ball.pos); pre.v.copy(ball.vel); const lt = B.lastTouchBt;
      B.advance(dt, f); t += dt; tick++;
      if (B.lastTouchBt !== lt && B.touches().length) { const T = B.touches().slice(-1)[0].team, own = -dirs[T]; if (B.predictGoal(pre.p, pre.v, 3) !== own && B.predictGoal(ball.pos, ball.vel, 3) === own) { r.teams[T].wrong++; if (r.wrongAt.length < 12) { const id = B.touches().slice(-1)[0].id; r.wrongAt.push('t' + t.toFixed(1) + ' team ' + T + ' ball ' + pre.p.toArray().map((v) => v.toFixed(1)).join(',') + ' v ' + pre.v.toArray().map((v) => v.toFixed(0)).join(',') + ' -> ' + ball.vel.toArray().map((v) => v.toFixed(0)).join(',') + ' | ' + cars.filter((c) => c.pos.distanceTo(ball.pos) < 14).map((c) => (c.id === id ? '*' : '') + 'team' + c.team + ' ' + (c.brain.role || '') + ' ' + c.pos.toArray().map((v) => v.toFixed(1)).join(',') + ' v ' + c.vel.toArray().map((v) => v.toFixed(0)).join(',')).join(' | ')); } } }
      const R = B.R, now = B.nowMs(), ph = B.phaseOf(now);
      if ((R.g | 0) !== g) {
        g = R.g | 0; const T = R.gt, last = B.touches().slice(-1)[0]; r.teams[T].goals++;
        if (last && last.team !== T) { r.teams[1 - T].own++; if (r.ownHow.length < 40) r.ownHow.push([m, +t.toFixed(1)]); }
        if (open[T]) { r.teams[T].openIn++; open[T] = null; } if (t - kick < 6) r.kickGoals++;
        open[0] = open[1] = null;
      }
      if (ph !== 'play') { if (ph === 'countdown') { kick = t; touched = 0; } for (const c of cars) st.get(c).slow = 0; continue; }
      if (!touched && B.touches().length) { touched = 1; r.first.push(t - kick); }
      r.play += dt; if (R.rem <= 0) r.ot += dt; if (ball.pos.y > 8) r.high += dt;
      for (const c of cars) { const q = st.get(c); if (Math.abs(c.inp.thr) > .4 && c.vel.length() < 1.6 && !(c.demo > 0)) { q.slow += dt; if (q.slow > 1) { r.teams[c.team].stuck += dt; if (q.slow - dt <= 1 && r.stuckAt.length < 60) r.stuckAt.push([c.pos.x, c.pos.y, c.pos.z].map((v) => +v.toFixed(1)).join(',') + (c.contact ? ' body' : c.onGround ? '' : ' air')); } } else q.slow = 0; }
      if (tick % Math.round(f / 10)) continue;
      let any = 0;
      for (const T of [0, 1]) {
        const d = dirs[T], X = r.teams[T], mine = cars.filter((c) => c.team === T && !(c.demo > 0)), foe = cars.filter((c) => c.team !== T && !(c.demo > 0)), b = ball.pos;
        const dist = (c) => Math.hypot(c.pos.x - b.x, c.pos.z - b.z), to = (c) => ((b.x - c.pos.x) * c.vel.x + (b.z - c.pos.z) * c.vel.z) / (dist(c) + .01);
        const on = mine.filter((c) => dist(c) < 11 && b.y < 9).length; if (on > 1) X.pack += .1;
        if (mine.some((c) => dist(c) < 9 || to(c) > 8)) any = 1;
        if (b.z * d < 0) { X.half += .1; if (!mine.some((c) => (b.z - c.pos.z) * d > .5)) X.empty += .1; }
        // the ball in front of their net, nobody in the way, one of mine behind it
        const gz = d * AL, dz = Math.abs(gz - b.z), slow = ball.vel.length() < 22 && b.y < 4.5 && dz < 42 && dz > 1 && Math.abs(b.x) < 14 + dz * .7;
        const block = foe.some((c) => (c.pos.z - b.z) * d > -2 && Math.abs(c.pos.x - b.x * (1 - Math.min(1, Math.abs(c.pos.z - b.z) / dz))) < 12);
        const by = mine.some((c) => (b.z - c.pos.z) * d > 1 && dist(c) < 16);
        if (open[T]) { if (t - open[T] > 4) open[T] = null; } else if (slow && !block && by) { X.open++; open[T] = t; }
      }
      if (!any) { r.idle += .1; quiet += .1; if (quiet > 6 && r.quiet.length < 8) { quiet = -30; r.quiet.push({ m, t: +t.toFixed(1), ball: [ball.pos.x, ball.pos.y, ball.pos.z].map((v) => +v.toFixed(1)).join(','), cars: cars.map((c) => [c.team, c.brain.role || '', c.pos.x.toFixed(1), c.pos.y.toFixed(1), c.pos.z.toFixed(1), 'v' + c.vel.length().toFixed(1), 'thr' + c.inp.thr.toFixed(2), 'st' + c.inp.steer.toFixed(1), (c.contact ? 'body' : '') + (c.onGround ? 'gnd' : ''), 'stuck' + (c.brain.stuck || 0).toFixed(1)].join(' ')) }); } } else quiet = Math.min(quiet < 0 ? quiet + .1 : 0, 0);
    }
    r.len += t; const R = B.R; r.wins[R.sb > R.so ? 0 : 1]++;
    for (const c of cars) { const X = r.teams[c.team]; X.saves += c.stats.sv; X.shots += c.stats.sh; X.touches += c.stats.t; X.demos += c.stats.dm; }
  }
  return r;
}
async function watch(o) {
  const jobs = Math.min(o.jobs || 2, o.n), s = await L.start(o.game), per = Math.ceil(o.n / jobs);
  const parts = await Promise.all(Array.from({ length: jobs }, async (_, i) => { const p = await s.open({}); const r = await p.evaluate(play, Object.assign({}, o, { n: per, seed: (o.seed || 1) + i * 101 })); if (p.errs.length) console.log(p.errs.slice(0, 3)); return r; }));
  await s.stop();
  const sum = parts[0]; for (const q of parts.slice(1)) { for (const T of [0, 1]) for (const k in q.teams[T]) sum.teams[T][k] += q.teams[T][k]; for (const k of ['play', 'idle', 'kickGoals', 'len', 'ot', 'high']) sum[k] += q[k]; sum.wins = sum.wins.map((v, i) => v + q.wins[i]); sum.first = sum.first.concat(q.first); sum.stuckAt = sum.stuckAt.concat(q.stuckAt); sum.ownHow = sum.ownHow.concat(q.ownHow); sum.quiet = sum.quiet.concat(q.quiet); sum.wrongAt = sum.wrongAt.concat(q.wrongAt); }
  sum.n = per * jobs; return sum;
}
const pc = (a, b) => (b ? (100 * a / b).toFixed(1) + '%' : '-');
function show(r, o) {
  const row = (T) => { const X = r.teams[T], e = r.teams[1 - T]; return ['goals ' + (X.goals / r.n).toFixed(2), 'own ' + (X.own / r.n).toFixed(2) + ' (' + pc(X.own, e.goals) + ' of theirs)', 'knocked at its own net ' + (X.wrong / r.n).toFixed(2), 'pack ' + pc(X.pack, r.play), 'empty ' + pc(X.empty, X.half), 'open goals ' + (X.open / r.n).toFixed(1) + ', scored ' + pc(X.openIn, X.open), 'stuck ' + (X.stuck / r.n).toFixed(1) + ' s', 'shots ' + (X.shots / r.n).toFixed(1), 'saves ' + (X.saves / r.n).toFixed(1), 'touches ' + (X.touches / r.n).toFixed(0), 'demos ' + (X.demos / r.n).toFixed(1)].join(' | '); };
  console.log(`${r.n} matches ${o.size}v${o.size}, ${o.lv.join(' v ')}, ${o.fps} fps: wins ${r.wins.join('-')}, idle ${pc(r.idle, r.play)}, ball high ${pc(r.high, r.play)}, first touch ${(r.first.reduce((a, b) => a + b, 0) / r.first.length).toFixed(2)} s, goals within 6 s of a kickoff ${(r.kickGoals / r.n).toFixed(2)}`);
  console.log('  blue   ' + row(0) + '\n  orange ' + row(1));
}
module.exports = { watch, show, play };
if (require.main === module) (async () => {
  const a = process.argv, o = { n: +a[2] || 10, size: +a[3] || 2, old: process.env.OLD, set: process.env.SET && JSON.parse(process.env.SET), lv: [a[4] || 'normal', a[5] || a[4] || 'normal'], fps: +process.env.FPS || 60, seed: +process.env.SEED || 1, jobs: +process.env.JOBS || 2, len: +process.env.LEN || 5 };
  const r = await watch(o); if (process.env.JSON) console.log(JSON.stringify(r)); else { show(r, o); if (process.env.WHERE) { console.log(r.stuckAt.join(' ; ')); console.log(r.wrongAt.join('\n')); for (const q of r.quiet) console.log(JSON.stringify(q)); } }
})();
