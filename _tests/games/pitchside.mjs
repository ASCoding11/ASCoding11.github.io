// Pitchside: soccer
const start = async t => { await t.press('#tPlay'); await t.press('#sGo'); await t.needs(() => __ps.G.mode === 'live' && !__ps.G.title, 4000, 'nobody is on the pitch'); };
// open play with everybody far from the ball: our eleven at the back, theirs at the other end of the touchline
const open = t => t.eval(() => { const { G } = __ps; __ps.kickoff(0); G.restart = null; G.pl.forEach(p => { p.lock = false; p.z = p.team ? -31 : 31; p.x = (p.i % 11) * 3 - 30; }); Object.assign(G.ball, { st: 'free', h: -1 }); });
// the ball, last touched by one side, on its way
const roll = async (t, team, x, z, vx, vz) => { await open(t); await t.eval(([team, x, z, vx, vz]) => Object.assign(__ps.G.ball, { x, z, vx, vz, vy: 0, last: team, lastP: team * 11 + 9, shP: -1, shot: false, pass: null, kickT: 1, tried: {} }), [team, x, z, vx, vz]); await t.needs(() => __ps.G.mode !== 'live', 2500, 'the ball is out and they play on'); await t.run(50); };
const next = t => t.eval(() => { const n = __ps.G.next; return n && [n.kind, n.team]; });
const score = t => t.eval(() => [+document.querySelector('#ptA').textContent, +document.querySelector('#ptB').textContent]);
// the last minute is over with this score
const time = async (t, a, b) => { await open(t); await t.eval(([a, b]) => { const G = __ps.G; Object.assign(G, { score: [a, b], half: 2, t: G.len, add: 0 }); Object.assign(G.ball, { x: 0, z: 0, vx: 0, vz: 0, shot: false }); }, [a, b]); await t.run(100); };
const over = t => t.needs(() => !document.querySelector('#over').hidden, 6000, 'no results after the last whistle');

export default {
  ready: () => window.__ps && !document.querySelector('#title').hidden,
  start,
  playing: () => !__ps.G.title && ['live', 'dead'].includes(__ps.G.mode) && !document.querySelector('#hud').hidden,
  now: () => { const G = __ps.G; return [G.mode, G.t.toFixed(2), G.pl.reduce((s, p) => s + p.x + p.z, 0).toFixed(1), G.ball.x.toFixed(1)]; },
  play: async t => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x + 45, y, 500); await t.press('#tb button:nth-child(5)'); await t.run(700); await t.drag(x, y, x + 40, y - 20, 900); } else { await t.key('d', 300); await t.key('j'); await t.run(700); await t.key('d', 700); await t.key('q'); } await t.run(400); },
  pause: t => t.press('#pauseB'), paused: () => __ps.G.paused, resume: t => t.press('#pResume'),
  more: t => t.run(800),
  restart: async t => { await time(t, 2, 1); await over(t); await t.fits('the results'); await t.press('#oAgain'); await t.run(300); },
  fresh: () => { const G = __ps.G; return G.half === 1 && G.t < 5 && G.score.join() === '0,0' && G.goals.length === 0; },
  saves: ['pitchside:save'], saved: () => __ps.SAVE.rec,

  rules: {
    'between the posts is a goal, beside them is not': async t => {
      await start(t); await roll(t, 0, 48, 3, 25, 0); t.same([await score(t), await next(t)], [[1, 0], ['kickoff', 1]], 'the score and the restart after a ball inside the post'); await roll(t, 0, 48, 4.3, 25, 0); t.same([await score(t), await next(t)], [[1, 0], ['goalkick', 1]], 'the score and the restart after a ball past the post');
      await roll(t, 1, -48, 0, -25, 0); t.same([await score(t), await next(t)], [[1, 1], ['kickoff', 0]], 'the score and the restart after a ball in our goal');
    },
    'over the side is a throw, off a defender behind the goal a corner': async t => { await start(t); await roll(t, 0, 10, 31, 0, 15); t.same(await next(t), ['throw', 1], 'after we put it over the side'); await roll(t, 1, 49, 12, 20, 0); t.same(await next(t), ['corner', 0], 'after they put it behind their own goal'); await roll(t, 1, -49, 12, -20, 0); t.same(await next(t), ['goalkick', 0], 'after they put it behind our goal'); },
    'a pass to a man behind the last defender is offside': async t => {
      const pass = async line => { await open(t); await t.eval(line => { const { G } = __ps, me = G.pl[9], to = G.pl[10]; me.x = 10; me.z = 0; me.vx = me.vz = 0; me.face = Math.PI / 2; to.x = 28; to.z = 0; __ps.keeper(1).x = 51; __ps.keeper(1).z = 0; G.pl[13].x = line; G.user = 9; __ps.giveBall(me); G.ball.x = 10.4; G.ball.z = 0; }, line); await t.key('j'); await t.needs(() => __ps.G.mode !== 'live' || (__ps.holder() && __ps.holder().i === 10), 3500, 'the pass never got there'); await t.run(50); return t.eval(() => __ps.G.mode === 'live' ? 'play on' : __ps.G.next && __ps.G.next.kind); };
      await start(t); t.same(await pass(20), 'fk', 'the whistle with the last defender 8 m behind him'); t.same(await pass(35), 'play on', 'the whistle with the last defender in front of him');
    },
    'the final whistle, and the record is kept': async t => {
      await start(t); await time(t, 2, 1); await over(t); t.same(await t.text('#oT'), 'YOU WIN', 'the results at 2–1'); await t.press('#oAgain'); await t.run(200); await time(t, 1, 1); await over(t); t.same(await t.text('#oT'), 'DRAW', 'the results at 1–1'); await t.press('#oAgain'); await t.run(200); await time(t, 0, 1); await over(t); t.same(await t.text('#oT'), 'FULL TIME', 'the results at 0–1');
      await t.load(true); t.same(await t.eval(() => __ps.SAVE.rec.pro), [1, 1, 1], 'won, drawn and lost, once the game is opened again'); t.same(await t.text('#tRec'), 'Your record: won 1, drawn 1, lost 1', 'the title');
    },
    'a level cup match goes to extra time, then penalties': async t => {
      await t.press('#tPlay'); await t.press('#sType button:nth-child(2)'); await t.press('#sGo'); await t.run(300); await time(t, 1, 1); await t.needs(() => !document.querySelector('#brk').hidden, 6000, 'level after 90 minutes, and no extra time'); await t.press('#bGo'); await t.needs(() => __ps.G.mode === 'live', 4000, 'extra time never started'); t.same(await t.eval(() => __ps.G.half), 3, 'the period');
      await open(t); await t.eval(() => { const G = __ps.G; Object.assign(G, { half: 4, t: G.len, add: 0 }); Object.assign(G.ball, { x: 0, z: 0, vx: 0, vz: 0, shot: false }); }); await t.needs(() => __ps.G.mode === 'so', 6000, 'level after extra time, and no penalties'); t.check(await t.seen('#pens'), 'no list of the kicks');
    },
  },
  breaks: [
    { name: 'the goal is as wide as the box', find: 'GW2 = 3.66,', put: 'GW2 = 20,', test: 'between the posts is a goal, beside them is not' },
    { name: 'the side that put it out throws it in', find: "return stopPlay('throw', 1 - b.last,", put: "return stopPlay('throw', b.last,", test: 'over the side is a throw, off a defender behind the goal a corner' },
    { name: 'nobody is ever offside', find: "if (!G.rules.off) return;\n  let m", put: 'return;\n  let m', test: 'a pass to a man behind the last defender is offside' },
    { name: 'the record is not saved', find: 'rec[r]++; persist();', put: 'rec[r]++;', test: 'the final whistle, and the record is kept' },
    { name: 'a cup match can end level', find: 'if (last && !(level && G.cup)) return endGame();', put: 'if (last) return endGame();', test: 'a level cup match goes to extra time, then penalties' },
    { name: 'the pause does not stop the match', find: 'if (!G.paused && !G.freeze && !G.rep && !LKF.hold) {', put: 'if (!G.freeze && !G.rep && !LKF.hold) {' },
  ],
};
