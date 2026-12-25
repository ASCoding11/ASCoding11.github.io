// Blitzline: American football
// (other teams than those behind the menu are made first, behind the loading screen)
const toss = t => t.needs(() => __bl.G.mode === 'choice', 5000, 'no coin toss');
const start = async t => { await t.press('#tPlay'); await t.press('#sGo'); await toss(t); await t.press('#askB button'); await t.needs(() => document.querySelector('#askB button'), 3000, 'the coin never landed'); await t.press('#askB button'); await t.needs(() => __bl.G.mode === 'live', 6000, 'nobody kicked off'); };
// our ball on this yard line (theirs is 100), this down, and the line to reach
const ball = async (t, los, down = 1, fd = Math.min(100, los + 10), more = {}) => { await t.eval(([los, down, fd, more]) => { const G = __bl.G; Object.assign(G, { ev: [], kind: 'scrim', poss: 0, los, bx: 0, down, fd, tryFor: false, flag: null, res: null, clkOn: false, clkReady: false, pc: 40 }, more); __bl.SAVE.pen = false; __bl.openCaller(); }, [los, down, fd, more]); await t.needs(() => !document.querySelector('#caller').hidden, 2000, 'the play screen did not open'); };
const card = async (t, pass) => { await t.eval(pass => { __bl.choosePlay(__bl.PLAYS.find(p => pass ? p.pass && !p.screen : p.run)); }, pass); await t.needs(() => __bl.G.mode === 'presnap', 2000, 'they never lined up'); };
// snap, and send the other eleven away
const snap = async t => { await t.key(' '); await t.needs(() => __bl.G.mode === 'live', 1000, 'no snap'); await t.eval(() => { __bl.G.pl.forEach((p, i) => { if (p.team) { p.x = (i % 11) * 4 - 20; p.z = 12; p.eng = -1; } }); }); await t.run(500); };
const kick = async (t, good) => { await t.needs(good => { const K = __bl.G.kick; return K && K.phase === 'aim' && K.t > 0.2 && (good ? Math.abs(K.needle) < 0.06 : Math.abs(K.needle) > 0.95); }, 5000, 'no needle to stop', good); await t.key(' '); await t.needs(() => __bl.G.mode === 'dead', 5000, 'the kick never got there'); await t.run(50); };
// from there into their end zone on foot
const runIn = async t => { await card(t, false); await snap(t); await t.page.keyboard.down('w'); const there = await t.until(() => __bl.G.mode === 'dead', 4000); await t.page.keyboard.up('w'); t.need(there, 'he ran for the end zone and nothing happened'); await t.run(50); };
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
    'a save with a bad part in it still opens, and keeps the rest': async t => {
      const set = v => t.eval(v => localStorage.setItem('blitzline:save', JSON.stringify(v)), v), is = () => t.eval(() => { const S = __bl.SAVE; return [S.mine, S.opp, S.diff, S.qlen, S.rec.rookie, S.rec.pro, S.rec.allstar]; });
      await set({ v: 1, mine: 'x', opp: 99, diff: 7, qlen: 'x', rec: { rookie: [4, 1], pro: null, allstar: 'x' } }); await t.load(true); t.same(await is(), [0, 1, 'pro', 4, [4, 1], [0, 0], [0, 0]], 'the bad parts'); await start(t);
      await set({ v: 1, mine: 3, opp: 2, diff: 'allstar', qlen: 6, rec: null }); await t.load(true); t.same(await is(), [3, 2, 'allstar', 6, [0, 0], [0, 0], [0, 0]], 'a lost record');
      await set({ v: 1, mine: 3, opp: 2, diff: 'rookie', qlen: 3, rec: { rookie: [12, 1], pro: [30, 14], allstar: [5, 9] } }); await t.load(true); t.same(await is(), [3, 2, 'rookie', 3, [12, 1], [30, 14], [5, 9]], 'a good save'); await start(t);
      await set({ v: 1, rec: [] }); await t.load(true); t.same(await t.eval(() => JSON.parse(JSON.stringify(__bl.SAVE.rec)).rookie), [0, 0], 'a record that would be lost when it is saved');
    },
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
    'after a touchdown you can go for two: into the end zone is two, stopped is nothing': async t => {
      const two = async () => { await t.needs(() => document.querySelectorAll('#askB button').length === 2, 5000, 'nobody asked: kick, or go for two?'); await t.press('#askB button:nth-child(2)'); await t.needs(() => __bl.G.mode === 'call' && __bl.G.los === 98, 3000, 'no play from the two'); }, kicked = () => t.needs(() => __bl.G.kind === 'kickoff' && __bl.G.poss === 0, 6000, 'we did not kick off after it');
      await start(t); await ball(t, 97); await runIn(t); await two(); await runIn(t); t.same(await score(t), [8, 0], 'the score after a touchdown and two points'); await kicked();
      await ball(t, 97); await runIn(t); await two(); await card(t, true); await snap(t); await t.key('x'); await t.needs(() => __bl.G.mode === 'dead', 6000, 'thrown away, and the play goes on'); await kicked(); t.same(await score(t), [14, 0], 'the score after a second touchdown and a ball thrown away');
    },
    'stopped in your own end zone is two for them, and you kick the ball to them': async t => {
      await start(t); await ball(t, 5); await card(t, true); await snap(t); await t.eval(() => { const c = __bl.carrier(); c.x = 25.8; c.z = -3; }); await t.key('a', 500); await t.needs(() => __bl.G.kind === 'kickoff', 6000, 'out of bounds behind our own goal line, and nobody kicks off');
      t.same([await score(t), await t.eval(() => __bl.G.poss)], [[0, 2], 0], 'the score, and who kicks off'); await t.needs(() => __bl.G.poss === 1 && __bl.G.mode === 'call', 25000, 'they did not get the ball after the kick');
    },
    'the length, the difficulty and the teams you pick are played, and still picked next time': async t => {
      const picks = { '#tMine': 3, '#tOpp': 5, '#sDiff': 3, '#sLen': 1 }, on = () => t.eval(l => l.map(s => [...document.querySelector(s).children].map((b, i) => b.getAttribute('aria-pressed') === 'true' ? i + 1 : 0).filter(Boolean)), Object.keys(picks));
      await t.press('#tPlay'); for (const s in picks) await t.press(`${s} button:nth-child(${picks[s]})`); const long = await t.text('#sLen button:nth-child(1)'); await t.press('#sGo'); await toss(t); await t.run(50); const clock = await t.text('#clk'); t.check(long.includes(clock), `quarters of “${long}”, and the clock starts at ${clock}`); t.same(await t.eval(() => __bl.G.teams), [2, 4], 'the two teams');
      await t.load(true); await t.press('#tPlay'); t.same(await on(), Object.values(picks).map(n => [n]), 'what is picked once the game is opened again'); await t.press('#sGo'); await toss(t); await time(t, 14, 10); await t.needs(() => !document.querySelector('#over').hidden, 3000, 'no results when the time was up'); t.same(await t.eval(() => __bl.SAVE.rec), { rookie: [0, 0], pro: [0, 0], allstar: [1, 0] }, 'the record after a win on All-Star');
    },
    'three timeouts a half stop the clock, and whoever kicked off gets the ball after the break': async t => {
      const stop = async () => { await t.eval(() => { __bl.G.clkOn = true; }); await t.run(200); await t.key('t'); const c = await t.eval(() => __bl.G.clk); await t.run(700); return [await t.eval(() => __bl.G.to[0]), await t.eval(() => __bl.G.clk) < c]; };
      await start(t); const first = await t.eval(() => __bl.G.poss); await ball(t, 40, 1, 50, { q: 2, clk: 90 }); t.same([await stop(), await stop(), await stop(), await stop()], [[2, false], [1, false], [0, false], [0, true]], 'timeouts left, and whether the clock still ran, after each of four');
      await t.eval(() => { __bl.G.clk = 0.3; }); await t.press('#hGo'); await t.needs(() => __bl.G.kind === 'kickoff' && __bl.G.mode === 'kick', 3000, 'nobody kicks off after the break'); t.same(await t.eval(() => [__bl.G.q, __bl.G.poss, __bl.G.to[0]]), [3, 1 - first, 3], 'the quarter, who kicks off, and timeouts left');
    },
  },
  breaks: [
    { name: 'a bad team in the save is kept', find: 'if (!team(SAVE.mine)) SAVE.mine = 0;', put: '', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a bad record in the save is kept', find: 'if (!won(SAVE.rec[d]))', put: 'if (false)', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a list for a record in the save is kept', find: ' || Array.isArray(SAVE.rec)', put: '', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a good record is wiped with the bad', find: 'if (!won(SAVE.rec[d]))', put: 'if (true)', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a touchdown is worth seven', find: 'const n = G.tryFor ? 2 : 6; G.score[team] += n;', put: 'const n = G.tryFor ? 2 : 7; G.score[team] += n;', test: 'a touchdown is six, and the kick after it one' },
    { name: 'every kick is good', find: 'K.good = Math.abs(off) < 3.08 && !short;', put: 'K.good = !short;', test: 'a field goal is three, but not past the posts' },
    { name: 'a new first down never comes', find: 'if (r.first) { G.down = 1; setFirstDown(); }', put: 'if (false) {}', test: 'ten yards give four new downs, four tries without them the ball away' },
    { name: 'the record is not saved', find: 'rec[win ? 0 : 1]++; persist();', put: 'rec[win ? 0 : 1]++;', test: 'the one ahead after four quarters wins, and the record is kept' },
    { name: 'a level game just ends', find: 'if (G.q === 4 && G.score[0] !== G.score[1]) return endGame();', put: 'if (G.q === 4) return endGame();', test: 'level after four quarters goes to overtime' },
    { name: 'a two-point play is worth one', find: 'const n = G.tryFor ? 2 : 6;', put: 'const n = G.tryFor ? 1 : 6;', test: 'after a touchdown you can go for two: into the end zone is two, stopped is nothing' },
    { name: 'the try goes on after it failed', find: 'if (G.tryFor) return afterTry(o);\n  if (r.safety)', put: 'if (r.safety)', test: 'after a touchdown you can go for two: into the end zone is two, stopped is nothing' },
    { name: 'a safety is worth nothing', find: 'G.score[1 - o] += 2; updateHUD();', put: 'updateHUD();', test: 'stopped in your own end zone is two for them, and you kick the ball to them' },
    { name: 'after a safety they kick', find: 'G.free = true; return proceed(() => kickoff(o));', put: 'G.free = true; return proceed(() => kickoff(1 - o));', test: 'stopped in your own end zone is two for them, and you kick the ball to them' },
    { name: 'every match is as long', find: 'G.qlen = (QMIN[SAVE.qlen] || SAVE.qlen) * 60;', put: 'G.qlen = 150;', test: 'the length, the difficulty and the teams you pick are played, and still picked next time' },
    { name: 'what you pick is forgotten', find: "$('sPen').setAttribute('aria-pressed', String(SAVE.pen));\n  persist();", put: "$('sPen').setAttribute('aria-pressed', String(SAVE.pen));", test: 'the length, the difficulty and the teams you pick are played, and still picked next time' },
    { name: 'every win counts as one on Pro', find: 'const rec = SAVE.rec[G.diff];', put: 'const rec = SAVE.rec.pro;', test: 'the length, the difficulty and the teams you pick are played, and still picked next time' },
    { name: 'timeouts never run out', find: 'G.to[team]--; G.clkOn', put: 'G.clkOn', test: 'three timeouts a half stop the clock, and whoever kicked off gets the ball after the break' },
    { name: 'a timeout does not stop the clock', find: 'G.to[team]--; G.clkOn = G.clkReady = false;', put: 'G.to[team]--;', test: 'three timeouts a half stop the clock, and whoever kicked off gets the ball after the break' },
    { name: 'the same side gets the ball twice', find: 'G.tryFor = false; kickoff(G.openRecv); };', put: 'G.tryFor = false; kickoff(1 - G.openRecv); };', test: 'three timeouts a half stop the clock, and whoever kicked off gets the ball after the break' },
    { name: 'the pause does not stop the match', find: 'if (!G.paused && !G.freeze) {', put: 'if (!G.freeze) {' },
    { name: 'the Spanish is not loaded', find: '<script src="es.js"></script>', put: '', test: 'in Spanish every word you meet in a game is Spanish, and EN brings the English back' },
  ],
};
