// Blitzline: American football
const start = async t => { await t.press('#tPlay'); await t.press('#sGo'); await t.needs(() => __bl.G.mode === 'choice', 3000, 'no coin toss'); await t.press('#askB button'); await t.needs(() => document.querySelector('#askB button'), 3000, 'the coin never landed'); await t.press('#askB button'); await t.needs(() => __bl.G.mode === 'live', 6000, 'nobody kicked off'); };
// our ball on this yard line (theirs is 100), this down, and the line to reach
const ball = async (t, los, down = 1, fd = Math.min(100, los + 10), more = {}) => { await t.eval(([los, down, fd, more]) => { const G = __bl.G; Object.assign(G, { ev: [], kind: 'scrim', poss: 0, los, bx: 0, down, fd, tryFor: false, flag: null, res: null, clkOn: false, clkReady: false, pc: 40 }, more); __bl.SAVE.pen = false; __bl.openCaller(); }, [los, down, fd, more]); await t.needs(() => !document.querySelector('#caller').hidden, 2000, 'the play screen did not open'); };
const card = async (t, pass) => { await t.eval(pass => { __bl.choosePlay(__bl.PLAYS.find(p => pass ? p.pass && !p.screen : p.run)); }, pass); await t.needs(() => __bl.G.mode === 'presnap', 2000, 'they never lined up'); };
// snap, and send the other eleven away
const snap = async t => { await t.key(' '); await t.needs(() => __bl.G.mode === 'live', 1000, 'no snap'); await t.eval(() => { __bl.G.pl.forEach((p, i) => { if (p.team) { p.x = (i % 11) * 4 - 20; p.z = 12; p.eng = -1; } }); }); await t.run(500); };
const kick = async (t, good) => { await t.needs(good => { const K = __bl.G.kick; return K && K.phase === 'aim' && K.t > 0.2 && (good ? Math.abs(K.needle) < 0.06 : Math.abs(K.needle) > 0.95); }, 5000, 'no needle to stop', good); await t.key(' '); await t.needs(() => __bl.G.mode === 'dead', 5000, 'the kick never got there'); await t.run(50); };
const score = t => t.eval(() => [+document.querySelector('#ptA').textContent, +document.querySelector('#ptB').textContent]);
// the clock runs out with this score
const time = async (t, a, b) => { await ball(t, 40); await t.eval(([a, b]) => { Object.assign(__bl.G, { score: [a, b], q: 4, clk: 0.3, clkOn: true }); }, [a, b]); await t.run(600); };

export default {
  ready: () => window.__bl && !document.querySelector('#title').hidden,
  start,
  playing: () => !['title', 'over'].includes(__bl.G.mode) && !document.querySelector('#hud').hidden,
  now: () => { const G = __bl.G; return [G.mode, G.t.toFixed(2), G.pc.toFixed(1), G.clk.toFixed(1), G.pl.reduce((s, p) => s + p.x + p.z, 0).toFixed(1)]; },
  play: async t => { await t.until(() => { const c = __bl.carrier(); return c && c.team === 0; }, 7000); if (t.touch) { const [x, y] = await t.mid('#stick'); await t.drag(x, y, x + 10, y - 45, 900); } else { await t.key('w', 600); await t.key('d', 300); await t.key(' '); } await t.run(300); },
  pause: t => t.press('#pauseB'), paused: () => __bl.G.paused, resume: t => t.press('#pResume'),
  more: t => t.run(800),
  restart: async t => { await time(t, 14, 10); await t.needs(() => !document.querySelector('#over').hidden, 3000, 'no results when the time was up'); await t.fits('the results'); await t.press('#oAgain'); await t.run(300); },
  fresh: () => { const G = __bl.G; return G.mode === 'choice' && G.q === 1 && G.score.join() === '0,0'; },
  saves: ['blitzline:save'], saved: () => __bl.SAVE.rec,

  rules: {
    'a touchdown is six, and the kick after it one': async t => { await start(t); await ball(t, 94); await card(t, false); await snap(t); await t.page.keyboard.down('w'); await t.needs(() => __bl.G.mode === 'dead', 4000, 'he ran for the end zone and nothing happened'); await t.page.keyboard.up('w'); await t.run(50); t.same(await score(t), [6, 0], 'the score after a touchdown'); await t.needs(() => document.querySelector('#askB button'), 5000, 'nobody asked: kick, or go for two?'); await t.press('#askB button'); await kick(t, true); t.same(await score(t), [7, 0], 'the score after the kick'); },
    'a field goal is three, but not past the posts': async t => { await start(t); await ball(t, 80, 4); await t.press('#cards .kick'); await kick(t, true); t.same(await score(t), [3, 0], 'the score after a kick stopped in the green'); await ball(t, 80, 4); await t.press('#cards .kick'); await kick(t, false); t.same(await score(t), [3, 0], 'the score after a kick stopped far out of the green'); await t.needs(() => __bl.G.poss === 1, 4000, 'they did not get the ball after the miss'); },
    'ten yards give four new downs, four tries without them the ball away': async t => {
      const run = async z => { await t.eval(z => { const c = __bl.carrier(); c.x = 25.8; c.z = z; }, z); await t.key('a', 500); await t.needs(() => __bl.G.mode === 'call', 5000, 'the next play never came'); };
      await start(t); await ball(t, 50, 3); await card(t, true); await snap(t); await run(62); t.check(/^1ST & 10/.test(await t.text('#dd')), 'twelve yards on third down, and it says “' + await t.text('#dd') + '”'); await ball(t, 50, 3); await card(t, true); await snap(t); await run(54); t.check(/^4TH & 6/.test(await t.text('#dd')), 'four yards on third down, and it says “' + await t.text('#dd') + '”');
      await card(t, true); await snap(t); await t.key('x'); await t.needs(() => __bl.G.poss === 1, 6000, 'fourth down thrown away, and we still have the ball'); t.check(await t.eval(() => Math.abs(__bl.G.los - 54) < 1.5), 'they did not start where we stopped');
    },
    'the one ahead after four quarters wins, and the record is kept': async t => {
      const end = () => t.needs(() => !document.querySelector('#over').hidden, 3000, 'no results when the time was up');
      await start(t); await time(t, 14, 10); await end(); t.same([await t.text('#oT'), await t.eval(() => __bl.G.over)], ['YOU WIN', true], 'the results'); await t.press('#oAgain'); await t.run(200); await time(t, 7, 10); await end(); t.same(await t.text('#oT'), 'FINAL', 'the results after a loss'); await t.load(true); t.same(await t.eval(() => __bl.SAVE.rec.pro), [1, 1], 'the record once the game is opened again'); t.check((await t.text('#tRec')).includes('1–1'), 'the title shows the record as “' + await t.text('#tRec') + '”');
    },
    'level after four quarters goes to overtime': async t => { await start(t); await time(t, 10, 10); t.same(await t.eval(() => [__bl.G.over, __bl.G.q]), [false, 5], 'over, and the quarter'); await t.needs(() => __bl.G.mode === 'kick' || __bl.G.mode === 'live', 5000, 'nobody kicked off in overtime'); },
    'in Spanish every word you meet in a game is Spanish, and EN brings the English back': async t => {
      await t.eval(() => localStorage.setItem('lang:v1', 'es')); await t.load(true); t.same([await t.text('#tPlay'), await t.text('#tHelp')], ['Jugar', 'Cómo jugar'], 'the title');
      await start(t); await ball(t, 40); await t.run(50); t.same([await t.text('#dd'), await t.text('#tabs button')], ['1.º Y 10 · PROPIA 40', 'Entrenador'], 'the play caller');
      await time(t, 14, 10); await t.needs(() => !document.querySelector('#over').hidden, 3000, 'no results'); t.same([await t.text('#oT'), await t.text('#oAgain')], ['GANASTE', 'Jugar otra vez'], 'the results');
      await t.eval(() => BackRoomLang.set('en')); await t.run(50); t.same([await t.text('#oT'), await t.text('#oAgain')], ['YOU WIN', 'Play again'], 'the results after choosing EN');
    },
  },
  breaks: [
    { name: 'a touchdown is worth seven', find: 'const n = G.tryFor ? 2 : 6; G.score[team] += n;', put: 'const n = G.tryFor ? 2 : 7; G.score[team] += n;', test: 'a touchdown is six, and the kick after it one' },
    { name: 'every kick is good', find: 'K.good = Math.abs(off) < 3.08 && !short;', put: 'K.good = !short;', test: 'a field goal is three, but not past the posts' },
    { name: 'a new first down never comes', find: 'if (r.first) { G.down = 1; setFirstDown(); }', put: 'if (false) {}', test: 'ten yards give four new downs, four tries without them the ball away' },
    { name: 'the record is not saved', find: 'rec[win ? 0 : 1]++; persist();', put: 'rec[win ? 0 : 1]++;', test: 'the one ahead after four quarters wins, and the record is kept' },
    { name: 'a level game just ends', find: 'if (G.q === 4 && G.score[0] !== G.score[1]) return endGame();', put: 'if (G.q === 4) return endGame();', test: 'level after four quarters goes to overtime' },
    { name: 'the pause does not stop the match', find: 'if (!G.paused && !G.freeze) {', put: 'if (!G.freeze) {' },
    { name: 'the Spanish is not loaded', find: '<script src="es.js"></script>', put: '', test: 'in Spanish every word you meet in a game is Spanish, and EN brings the English back' },
  ],
};
