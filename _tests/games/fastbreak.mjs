// Fastbreak: five-on-five basketball
const start = async t => { await t.press('#tPlay'); await t.press('#sGo'); await t.needs(() => __fb.G.mode === 'live' && !__fb.G.title, 6000, 'nobody won the tip-off'); };
// our ball in open play, our guard here with it and everybody else at the other end
const ball = (t, x, z = 0, more = {}) => t.eval(([x, z, more]) => { const { G } = __fb, u = __fb.mate(0, 0); Object.assign(G, { mode: 'live', inb: null, next: null, ft: null, fouls: false, deadT: 0 }); __fb.newPoss(0); G.pl.forEach(p => { p.shoot = p.dunk = p.mv = null; p.stun = p.y = p.vy = p.vx = p.vz = 0; p.x = -4 - (p.i % 5); p.z = p.team ? 4 : -4; }); u.x = x; u.z = z; u.face = Math.PI / 2; G.user = u.i; G.front = x > 0; Object.assign(G.ball, { st: 'held', h: u.i, pass: null, fl: null, miss: false, rattle: false }); Object.assign(G, more); }, [x, z, more]);
// hold the button to the top of the jump. Luck is ours to give: 0 and every chance comes off, 1 and none does
const shoot = async (t, luck) => { await t.eval(l => { window.dice = window.dice || Math.random; Math.random = () => l ? 0.97 : 0.02; }, luck); await t.page.keyboard.down(' '); await t.needs(() => { const h = __fb.holder(); return h && h.shoot && h.shoot.t >= h.shoot.peak - 0.02; }, 2500, 'nobody went up for the shot'); await t.page.keyboard.up(' '); await t.needs(() => __fb.G.ball.st === 'shot', 1000, 'the ball never left the hands'); };
const luck = t => t.eval(() => { Math.random = window.dice; });
const score = t => t.eval(() => [+document.querySelector('#ptA').textContent, +document.querySelector('#ptB').textContent]);
const time = async (t, a, b) => ball(t, 2, 0, { q: 4, clock: 0.3, score: [a, b] });
const over = t => t.needs(() => !document.querySelector('#over').hidden, 5000, 'no results after the last buzzer');

export default {
  ready: () => window.__fb && !document.querySelector('#title').hidden,
  start,
  playing: () => !__fb.G.title && ['live', 'dead', 'ft', 'tip'].includes(__fb.G.mode) && !document.querySelector('#hud').hidden,
  now: () => { const G = __fb.G; return [G.mode, G.clock.toFixed(2), G.pl.reduce((s, p) => s + p.x + p.z, 0).toFixed(1), G.ball.x.toFixed(1)]; },
  play: async t => { if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x + 45, y - 10, 900); await t.press('#tb button:last-child'); await t.drag(x, y, x - 30, y + 30, 500); } else { await t.key('d', 700); await t.key('w', 300); await t.key('k'); await t.run(300); await t.key(' ', 400); } await t.run(400); },
  pause: t => t.press('#pauseB'), paused: () => __fb.G.paused, resume: t => t.press('#pResume'),
  more: t => t.run(800),
  restart: async t => { await time(t, 21, 18); await over(t); await t.fits('the results'); await t.press('#oAgain'); await t.run(300); },
  fresh: () => { const G = __fb.G; return G.q === 1 && G.clock > G.len - 5 && G.score.join() === '0,0'; },
  saves: ['fastbreak:save'], saved: () => __fb.SAVE.rec,

  rules: {
    'inside the arc is 2, behind it 3, and they get the ball': async t => {
      await start(t); await ball(t, 8, 0, { score: [0, 0] }); await shoot(t, 0); await t.needs(() => __fb.G.score[0], 3000, 'the shot went up and never in'); await t.run(50); t.same(await score(t), [2, 0], 'the score after a shot from 4.7 m'); t.same(await t.eval(() => [__fb.G.poss, __fb.G.inb && __fb.G.inb.team]), [1, 1], 'whose ball it is after that');
      await ball(t, 5, 0, { score: [0, 0] }); await shoot(t, 0); await t.needs(() => __fb.G.score[0], 3000, 'the shot from behind the arc never went in'); await t.run(50); t.same(await score(t), [3, 0], 'the score after a shot from 7.7 m');
    },
    'a free throw is one, if it goes in': async t => {
      const aim = () => t.needs(() => __fb.G.ft && __fb.G.ft.ph === 'aim', 6000, 'he never got to the line'); await start(t); await ball(t, 8); await t.eval(() => { __fb.G.score = [0, 0]; __fb.startFT({ by: __fb.G.user, n: 2 }); }); await aim(); await shoot(t, 0); await t.run(1500); t.same(await score(t), [1, 0], 'the score after one that went in'); await luck(t); await aim();
      await t.eval(() => { Math.random = () => 0.97; }); await t.key(' ', 50); await t.run(2000); t.same(await score(t), [1, 0], 'the score after one let go far too early');
    },
    'when the shot clock runs out it is their ball': async t => { await start(t); await ball(t, 4, 0, { shot: 1 }); await t.run(800); t.same(await t.eval(() => [__fb.G.mode, __fb.G.poss]), ['live', 0], 'with a fifth of a second left'); await t.run(400); t.same(await t.eval(() => [__fb.G.mode, __fb.G.next && __fb.G.next.team]), ['dead', 1], 'after it ran out'); t.same(await t.text('#bnT'), 'SHOT CLOCK', 'the banner'); },
    'a shot in the air at the buzzer counts, and the record is kept': async t => {
      await start(t); await ball(t, 8, 0, { q: 4, clock: 9, score: [20, 20] }); await shoot(t, 0); await t.eval(() => { __fb.G.clock = 0.05; }); await over(t); await luck(t); t.same([await t.text('#oT'), await t.eval(() => __fb.G.score)], ['YOU WIN', [22, 20]], 'the results'); await t.press('#oAgain'); await t.run(200); await time(t, 18, 21); await over(t); t.same(await t.text('#oT'), 'FINAL', 'the results after a loss');
      await t.load(true); t.same(await t.eval(() => __fb.SAVE.rec.pro), [1, 1], 'the record once the game is opened again'); t.check((await t.text('#tRec')).includes('1–1'), 'the title shows the record as “' + await t.text('#tRec') + '”');
    },
    'level after four quarters goes to overtime': async t => { await start(t); await time(t, 20, 20); await t.needs(() => !document.querySelector('#brk').hidden, 4000, 'level at the buzzer, and no break'); t.same(await t.text('#bT'), 'Tied: overtime', 'the break'); await t.press('#bGo'); await t.run(300); t.same(await t.eval(() => [__fb.G.q, __fb.G.mode, __fb.G.score]), [5, 'tip', [20, 20]], 'the period, what is on and the score'); },
  },
  breaks: [
    { name: 'every basket is two', find: "launchShot(p, make, three ? 3 : 2, kind);", put: 'launchShot(p, make, 2, kind);', test: 'inside the arc is 2, behind it 3, and they get the ball' },
    { name: 'a free throw is worth two', find: "launchShot(p, good, 1, 'ft');", put: "launchShot(p, good, 2, 'ft');", test: 'a free throw is one, if it goes in' },
    { name: 'the shot clock never ends', find: "if (G.shot <= 0 && b.st !== 'shot'", put: "if (false && b.st !== 'shot'", test: 'when the shot clock runs out it is their ball' },
    { name: 'the buzzer stops a ball in the air', find: "if (G.clock <= 0 && !(b.st === 'shot' ||", put: "if (G.clock <= 0 && !(", test: 'a shot in the air at the buzzer counts, and the record is kept' },
    { name: 'a level game just ends', find: 'if (G.q >= 4 && G.score[0] !== G.score[1]) return endGame();', put: 'if (G.q >= 4) return endGame();', test: 'level after four quarters goes to overtime' },
    { name: 'the pause does not stop the game', find: 'if (!G.paused && !G.freeze) { holdKey(now);', put: 'if (!G.freeze) { holdKey(now);' },
  ],
};
