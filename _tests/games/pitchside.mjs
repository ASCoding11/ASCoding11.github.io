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
// our penalty: aim at one side, hold the button to the middle of the sweet zone, and the keeper goes the wrong way
const penalty = async t => { await t.needs(() => __ps.G.sp && __ps.G.sp.you && __ps.G.sp.ph === 'aim', 8000, 'our man never stood over the ball'); await t.key('d', 420); await t.key('k', 810); await t.needs(() => !__ps.G.sp || __ps.G.sp.ph === 'fly', 2000, 'the penalty was never taken'); await t.eval(() => { const S = __ps.G.sp; S.dz = -S.side; }); };
// our striker plays it to the man 18 m ahead of him, with their last defender at `line`: what the referee says
const pass = async (t, line) => { await open(t); await t.eval(line => { const { G } = __ps, me = G.pl[9], to = G.pl[10]; me.x = 10; me.z = 0; me.vx = me.vz = 0; me.face = Math.PI / 2; to.x = 28; to.z = 0; __ps.keeper(1).x = 51; __ps.keeper(1).z = 0; G.pl[13].x = line; G.user = 9; __ps.giveBall(me); G.ball.x = 10.4; G.ball.z = 0; }, line); await t.key('j'); await t.needs(() => __ps.G.mode !== 'live' || (__ps.holder() && __ps.holder().i === 10), 3500, 'the pass never got there'); await t.run(50); return t.eval(() => __ps.G.mode === 'live' ? 'play on' : __ps.G.next && __ps.G.next.kind); };
const over = t => t.needs(() => !document.querySelector('#over').hidden, 6000, 'no results after the last whistle');
const CHOICE = 'what you choose before a match is still chosen when the game is opened again, and counts in the match', HALF = 'a half has its stoppage time, then they kick off with the score as it was and your men have their breath back', THROW = 'nothing goes straight in from a throw or an indirect free kick, only when somebody else has touched it', POWER = 'the longer you hold the button the harder you shoot, and too long sends it over the bar';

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
    'a save with a bad part in it still opens, and keeps the rest': async t => {
      const set = v => t.eval(v => localStorage.setItem('pitchside:save', JSON.stringify(v)), v), is = () => t.eval(() => { const S = __ps.SAVE; return [S.mine, S.opp, S.diff, S.len, S.ment, S.rec.amateur, S.rec.pro, S.rec.world]; });
      await set({ v: 1, mine: 'x', opp: 99, diff: 7, len: 'x', ment: 'x', rec: { amateur: [4, 1, 2], pro: null, world: 'x' } }); await t.load(true); t.same(await is(), [0, 1, 'pro', 240, 0, [4, 1, 2], [0, 0, 0], [0, 0, 0]], 'the bad parts'); await start(t);
      await set({ v: 1, mine: 3, opp: 2, diff: 'amateur', len: 120, ment: -1, rec: { amateur: [12, 1, 0], pro: [30, 14, 6], world: [5, 9, 1] } }); await t.load(true); t.same(await is(), [3, 2, 'amateur', 120, -1, [12, 1, 0], [30, 14, 6], [5, 9, 1]], 'a good save'); await start(t);
      await set({ v: 1, rec: [] }); await t.load(true); t.same(await t.eval(() => JSON.parse(JSON.stringify(__ps.SAVE.rec)).amateur), [0, 0, 0], 'a record that would be lost when it is saved');
    },
    'between the posts is a goal, beside them is not': async t => {
      await start(t); await roll(t, 0, 48, 3, 25, 0); t.same([await score(t), await next(t)], [[1, 0], ['kickoff', 1]], 'the score and the restart after a ball inside the post'); await roll(t, 0, 48, 4.3, 25, 0); t.same([await score(t), await next(t)], [[1, 0], ['goalkick', 1]], 'the score and the restart after a ball past the post');
      await roll(t, 1, -48, 0, -25, 0); t.same([await score(t), await next(t)], [[1, 1], ['kickoff', 0]], 'the score and the restart after a ball in our goal');
    },
    'over the side is a throw, off a defender behind the goal a corner': async t => { await start(t); await roll(t, 0, 10, 31, 0, 15); t.same(await next(t), ['throw', 1], 'after we put it over the side'); await roll(t, 1, 49, 12, 20, 0); t.same(await next(t), ['corner', 0], 'after they put it behind their own goal'); await roll(t, 1, -49, 12, -20, 0); t.same(await next(t), ['goalkick', 0], 'after they put it behind our goal'); },
    'a pass to a man behind the last defender is offside': async t => {
      await start(t); t.same(await pass(t, 20), 'fk', 'the whistle with the last defender 8 m behind him'); t.same(await pass(t, 35), 'play on', 'the whistle with the last defender in front of him');
    },
    'the final whistle, and the record is kept': async t => {
      await start(t); await time(t, 2, 1); await over(t); t.same(await t.text('#oT'), 'YOU WIN', 'the results at 2–1'); await t.press('#oAgain'); await t.run(200); await time(t, 1, 1); await over(t); t.same(await t.text('#oT'), 'DRAW', 'the results at 1–1'); await t.press('#oAgain'); await t.run(200); await time(t, 0, 1); await over(t); t.same(await t.text('#oT'), 'FULL TIME', 'the results at 0–1');
      await t.load(true); t.same(await t.eval(() => __ps.SAVE.rec.pro), [1, 1, 1], 'won, drawn and lost, once the game is opened again'); t.same(await t.text('#tRec'), 'Your record: won 1, drawn 1, lost 1', 'the title');
    },
    'a level cup match goes to extra time, then penalties': async t => {
      await t.press('#tPlay'); await t.press('#sType button:nth-child(2)'); await t.press('#sGo'); await t.run(300); await time(t, 1, 1); await t.needs(() => !document.querySelector('#brk').hidden, 6000, 'level after 90 minutes, and no extra time'); await t.press('#bGo'); await t.needs(() => __ps.G.mode === 'live', 4000, 'extra time never started'); t.same(await t.eval(() => __ps.G.half), 3, 'the period');
      await open(t); await t.eval(() => { const G = __ps.G; Object.assign(G, { half: 4, t: G.len, add: 0 }); Object.assign(G.ball, { x: 0, z: 0, vx: 0, vz: 0, shot: false }); }); await t.needs(() => __ps.G.mode === 'so', 6000, 'level after extra time, and no penalties'); t.check(await t.seen('#pens'), 'no list of the kicks');
    },
    'two bad slides are a red card and he is gone; with six men left the match is lost': async t => {
      await start(t); await t.eval(() => { __ps.G.len = 1e4; }); const slide = async () => { await open(t); await t.eval(() => { const { G } = __ps, q = G.pl[20]; G.score = [2, 0]; window.__p ||= G.pl[8]; Object.assign(q, { x: 10, z: 0, vx: 0, vz: 0, face: -Math.PI / 2 }); __ps.giveBall(q); q.think = 9; Object.assign(G.ball, { x: 9.5, z: 0 }); Object.assign(__p, { x: 11.6, z: 0, vx: 0, vz: 0, stun: 0, slide: 0 }); G.user = __p.i; window.dice ||= Math.random; Math.random = () => 0.97; }); await t.key('k'); await t.needs(() => __ps.G.mode !== 'live', 1500, 'a slide from behind was no foul'); await t.eval(() => { Math.random = window.dice; }); await t.run(50); return t.eval(() => [__ps.G.next && __ps.G.next.kind, __ps.G.next && __ps.G.next.team, __p.e.yel, __p.out, __ps.G.pl.filter(p => !p.team && !p.out).length]); };
      t.same(await slide(), ['fk', 1, 1, false, 11], 'what comes next, whose it is, his yellow cards, whether he is off and how many we are, after one'); t.same(await slide(), ['fk', 1, 2, true, 10], 'the same after two');
      await t.eval(() => { for (let i = 0; i < 3; i++) __ps.book(__ps.G.pl.filter(p => !p.team && !p.out).pop(), 2); }); t.same(await t.eval(() => __ps.G.mode === 'over'), false, 'whether it is over with seven'); await t.eval(() => { __ps.book(__ps.G.pl.filter(p => !p.team && !p.out).pop(), 2); }); await over(t); t.same(await t.eval(() => [__ps.G.score, __ps.SAVE.rec.pro]), [[0, 3], [0, 0, 1]], 'the score and the record of a match given up at 2–0');
    },
    'a foul in the box is a penalty, and the results name everyone who scored': async t => {
      await start(t); await open(t); await t.eval(() => { const { G } = __ps, p = G.pl[9], q = G.pl[13]; Object.assign(p, { x: 44, z: 3, vx: 0, vz: 0 }); Object.assign(q, { x: 45, z: 3, vx: 0, vz: 0 }); __ps.giveBall(p); __ps.foul(q, p, 0.5, false); }); t.same(await next(t), ['pen', 0], 'what comes next after they bring him down in their box'); await penalty(t); await t.needs(() => __ps.G.score[0] === 1, 2500, 'the penalty, with the keeper on the other side, never went in');
      const taker = await t.eval(() => { Object.assign(__ps.G.ball, { pen: false, shC: false }); return __ps.G.goals[0].n; }); await roll(t, 1, 48, 0, 25, 0); const own = await t.eval(() => [__ps.G.goals[1].n, __ps.G.goals[1].own]); await roll(t, 1, -48, 0, -25, 0); const theirs = await t.eval(() => __ps.G.goals[2].n); await time(t, 2, 1); await over(t);
      const [us, them] = await t.eval(() => [...document.querySelectorAll('#fStats .scr > div')].map(e => e.innerHTML.split('<br>'))); t.same([us.length, them.length, own[1]], [2, 1, true], 'the goals named for us and for them, and whether the second was an own goal'); t.check(us[0].startsWith(taker) && /\(pen\)/.test(us[0]) && us[1].startsWith(own[0]) && /\(og\)/.test(us[1]) && them[0].startsWith(theirs), `the results name ${us} and ${them}; it was ${[taker, own[0], theirs]}`);
      t.same(await t.eval(() => [...document.querySelectorAll('#fStats .sr')].filter(e => /^(Shots|Fouls)$/.test(e.querySelector('span').textContent)).map(e => [...e.querySelectorAll(':scope > b')].map(b => b.textContent))), [['1', '1'], ['0', '1']], 'the shots and the fouls of both sides in the results');
    },
    'penalties: a kick your keeper saves decides it, and the win goes in the record': async t => {
      await t.press('#tPlay'); await t.press('#sType button:nth-child(2)'); await t.press('#sGo'); await t.run(300); await open(t); await t.eval(() => { const G = __ps.G; Object.assign(G, { score: [1, 1], half: 4, t: G.len, add: 0 }); Object.assign(G.ball, { x: 0, z: 0, vx: 0, vz: 0, shot: false }); }); await t.needs(() => __ps.G.mode === 'so', 6000, 'level after extra time, and no penalties');
      await t.eval(() => { const r = Math.random; Math.random = () => 0.3; __ps.startShootout(); Math.random = r; __ps.G.so.r = [[1, 1, 1, 1], [1, 1, 1, 1]]; }); await penalty(t); await t.needs(() => __ps.G.so.r[0].length === 5, 2500, 'our fifth penalty was never counted'); t.same(await t.eval(() => [__ps.G.so.r[0][4], __ps.G.so.win]), [1, null], 'our fifth penalty, and who has won while they have one left');
      await t.needs(() => __ps.G.sp && __ps.G.sp.def, 3000, 'their man never stood over the ball'); const side = await t.eval(() => { const S = __ps.G.sp; S.az = 2.2; S.ay = 0.7; S.pw = 0.77; return S.s > 0 ? 'd' : 'a'; }); await t.page.keyboard.down(side); await t.needs(() => __ps.G.sp.ph === 'fly', 4000, 'they never took it'); await t.eval(() => { window.dice = Math.random; Math.random = () => 0.02; }); await t.needs(() => __ps.G.so.r[1].length === 5, 2500, 'their fifth penalty was never counted'); await t.eval(() => { Math.random = window.dice; }); await t.page.keyboard.up(side); t.same(await t.eval(() => __ps.G.so.r[1][4]), 0, 'their fifth, with your keeper sent the right way');
      await over(t); t.same([await t.text('#oT'), await t.eval(() => __ps.G.score)], ['YOU WIN', [1, 1]], 'the results'); t.check(/5–4/.test(await t.text('#oSub')), 'the results say “' + await t.text('#oSub') + '”'); await t.load(true); t.same(await t.eval(() => __ps.SAVE.rec.pro), [1, 0, 0], 'won, drawn and lost, once the game is opened again');
    },
    'the man you pick on the team sheet comes on at the next stoppage, and that is one change gone': async t => {
      await start(t); const left = async () => parseInt(await t.text('#qLeft')), names = sel => t.eval(sel => [...document.querySelectorAll(sel + ' .qr > b')].map(e => e.textContent), sel), onPitch = () => t.eval(() => __ps.G.pl.filter(p => !p.team && !p.out).map(p => p.e.c.n)); await t.key('t'); const was = await left(), off = (await names('#qOn'))[2]; await t.press('#qOn .qr:nth-child(3)'); const on = await t.text('#qBench .qr.ok > b'); await t.press('#qBench .qr.ok'); await t.press('#qBack');
      t.same(await t.eval(() => __ps.G.paused), false, 'whether the match still stands still'); await open(t); await t.run(200); const now = await onPitch(); t.check(now.includes(off) && !now.includes(on), 'he came on with the ball in play'); await roll(t, 0, 10, 31, 0, 15); const then = await onPitch(); t.same([then.includes(off), then.includes(on), then.length], [false, true, 11], `whether ${off} and ${on} are on the pitch after a stoppage, and how many we are`);
      await t.key('t'); t.same(await left(), was - 1, 'the changes left'); t.check(!(await names('#qBench')).some(n => n === on || n === off), `${on} or ${off} can come on again`);
    },
    [CHOICE]: async t => {
      const set = { tMine: 5, tOpp: 3, sDiff: 3, sLen: 1, sType: 2, sForm: 2, sMent: 3, sOff: 2, sFoul: 2, sRep: 2 }, chosen = () => t.eval(ids => ids.map(id => [...document.querySelectorAll(`#${id} button`)].findIndex(b => b.getAttribute('aria-pressed') === 'true') + 1), Object.keys(set)), short = id => t.eval(id => document.querySelector(`#${id} [aria-pressed=true] small`).textContent.split(' ')[0], id);
      await t.press('#tPlay'); await t.press('#setup summary'); for (const id in set) await t.press(`#${id} button:nth-child(${set[id]})`); const teams = [await short('tMine'), await short('tOpp')]; await t.load(true); await t.press('#tPlay'); t.same(await chosen(), Object.values(set), 'what is chosen in the setup once the game is opened again'); await t.press('#sGo'); await t.needs(() => __ps.G.mode === 'live' && !__ps.G.title, 4000, 'nobody is on the pitch'); t.same([await t.text('#abA'), await t.text('#abB')], teams, 'the teams on the scoreboard');
      t.same(await pass(t, 20), 'play on', 'the whistle for a pass to a man offside, with offside off'); await open(t); await t.eval(() => { const { G } = __ps, q = G.pl[20], p = G.pl[8]; Object.assign(q, { x: 10, z: 0, vx: 0, vz: 0, face: -Math.PI / 2 }); __ps.giveBall(q); q.think = 9; Object.assign(G.ball, { x: 9.5, z: 0 }); Object.assign(p, { x: 11.6, z: 0, vx: 0, vz: 0, stun: 0, slide: 0 }); G.user = p.i; });
      await t.key('k'); await t.needs(() => __ps.G.pl[20].fall > 0, 1500, 'the slide from behind never got him'); await t.run(200); t.same(await t.eval(() => __ps.G.mode), 'live', 'the match after a slide from behind, with fouls off');
      await open(t); await t.eval(() => { __ps.G.t = 119.5; Object.assign(__ps.G.ball, { x: 0, z: 0, vx: 0, vz: 0 }); }); await t.run(1000); t.check(await t.seen('#plus'), 'a half of two minutes is not over after two minutes'); await time(t, 2, 1); await over(t); t.same(await t.eval(() => __ps.SAVE.rec), { amateur: [0, 0, 0], pro: [0, 0, 0], world: [1, 0, 0] }, 'the record after a win on World Class');
    },
    [HALF]: async t => {
      await start(t); await open(t); await t.eval(() => { const G = __ps.G; Object.assign(G, { score: [2, 1], t: G.len }); G.sq[0].forEach(e => { e.wind = 0.2; }); Object.assign(G.ball, { x: 0, z: 0, vx: 0, vz: 0, shot: false }); }); await t.run(200); const more = await t.eval(() => parseInt(document.querySelector('#plus').textContent.slice(1))); t.check(more >= 1 && await t.seen('#plus'), `the board says ${more} more minutes`); t.same(await t.eval(() => __ps.G.mode), 'live', 'the match when the 45 minutes are over');
      await open(t); await t.eval(more => { const G = __ps.G; G.t = G.len + G.len / 45 * more - 0.3; Object.assign(G.ball, { x: 0, z: 0, vx: 0, vz: 0, shot: false }); }, more); await t.run(100); t.same(await t.eval(() => __ps.G.mode), 'live', 'the match just before the end of those minutes'); await t.needs(() => !document.querySelector('#brk').hidden, 6000, 'no half-time after them'); t.same((await t.text('#bScore')).match(/\d+/g), ['2', '1'], 'the score at half-time');
      await t.press('#bGo'); t.same(await t.eval(() => { const G = __ps.G; return [G.mode, G.half, G.restart && G.restart.kind, G.restart && G.restart.team, document.querySelector('#clk').textContent, G.pl.every(p => p.team || p.e.wind === 1)]; }), ['live', 2, 'kickoff', 1, '45:00', true], 'the second half: the match, the half, how it starts and with whom, the clock, and whether everyone has his breath back'); t.same(await score(t), [2, 1], 'the score in the second half');
    },
    [THROW]: async t => {
      await start(t); const again = async kind => { await t.needs(() => __ps.G.mode === 'live' && __ps.G.restart && __ps.holder(), 8000, `nobody took his place for the ${kind}`); await t.key('j'); await t.needs(() => __ps.G.ball.st === 'free', 1500, `the ${kind} was never taken`); };
      // the ball on its way into their goal as it left his foot or hands, with nobody near it
      const fly = async () => { await t.eval(() => { const { G } = __ps; G.pl.forEach(p => { p.z = p.team ? -31 : 31; p.x = (p.i % 11) * 3 - 30; p.stun = 2; }); Object.assign(G.ball, { x: 48, y: 0.11, z: 1, vx: 25, vy: 0, vz: 0 }); }); await t.needs(() => __ps.G.mode !== 'live', 2500, 'the ball is in the goal and they play on'); await t.run(50); return [await score(t), await next(t)]; };
      await roll(t, 1, 45, 31, 0, 15); t.same(await next(t), ['throw', 0], 'after they put it over the side'); await again('throw'); t.same(await fly(), [[0, 0], ['goalkick', 1]], 'the score and the restart after a throw into their goal');
      await open(t); await t.eval(() => { __ps.stopPlay('fk', 0, 30, 4, 1, { ind: true }); }); await again('free kick'); t.same(await fly(), [[0, 0], ['goalkick', 1]], 'the same after an indirect free kick');
      await roll(t, 1, 45, 31, 0, 15); await again('throw'); await t.eval(() => { const { G } = __ps; __ps.giveBall(G.pl[10]); Object.assign(G.ball, { st: 'free', h: -1, kickT: 1 }); }); t.same(await fly(), [[1, 0], ['kickoff', 1]], 'the same after a throw that a second man had at his feet');
    },
    [POWER]: async t => {
      // 14 m out, nobody near, a keeper who is on the floor, and a shot that goes where it is aimed
      const shot = async ms => { await open(t); await t.eval(() => { const { G } = __ps, p = G.pl[9]; G.score = [0, 0]; Object.assign(p, { x: 38, z: 0, vx: 0, vz: 0, face: Math.PI / 2 }); Object.assign(__ps.keeper(1), { x: 51, z: -12, stun: 9 }); G.user = 9; __ps.giveBall(p); window.dice ||= Math.random; Math.random = () => 0.5; }); await t.key('k', ms); const v = await t.eval(() => { const b = __ps.G.ball; return b.st === 'free' ? Math.hypot(b.vx, b.vz) : 0; }); await t.needs(() => __ps.G.mode !== 'live', 3000, 'the shot never got there'); await t.run(50); await t.eval(() => { Math.random = dice; }); return [v, (await score(t))[0], (await next(t))[0]]; };
      await start(t); const a = await shot(250), b = await shot(800), c = await shot(1100); t.same([a.slice(1), b.slice(1), c.slice(1)], [[1, 'kickoff'], [1, 'kickoff'], [0, 'goalkick']], 'goals and the restart after a short, a good and a much too long press'); t.check(a[0] > 5 && b[0] > a[0] * 1.2 && c[0] > b[0], `the speed of the three shots: ${[a, b, c].map(s => s[0].toFixed(1))} m/s`);
    },
    'in Spanish every word you meet in a match is Spanish, and EN brings the English back': async t => {
      const words = (...q) => t.eval(q => q.map(s => document.querySelector(s).textContent.trim()), q);
      await t.eval(() => localStorage.setItem('lang:v1', 'es')); await t.load(true); t.same(await words('#tPlay', '#tHelp'), ['Jugar', 'Cómo jugar'], 'the title');
      await start(t); t.same(await t.eval(() => document.querySelector('#pauseB').getAttribute('aria-label')), 'Pausa (Esc)', 'the pause button'); t.same(await words('#hint'), ['Saque inicial: J para pasar'], 'the hint at the kick-off');
      await time(t, 2, 1); await over(t); await t.run(50); t.same(await words('#oT', '#oAgain', '#oMenu'), ['GANASTE', 'Jugar otra vez', 'Menú'], 'the results');
      await t.eval(() => BackRoomLang.set('en')); await t.run(50); t.same(await words('#oT', '#oAgain', '#oMenu'), ['YOU WIN', 'Play again', 'Menu'], 'the results after choosing EN');
    },
  },
  breaks: [
    { name: 'a bad team in the save is kept', find: 'if (!team(SAVE.mine)) SAVE.mine = 0;', put: '', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a bad record in the save is kept', find: 'if (!won(SAVE.rec[d]))', put: 'if (false)', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a list for a record in the save is kept', find: ' || Array.isArray(SAVE.rec)', put: '', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a good record is wiped with the bad', find: 'if (!won(SAVE.rec[d]))', put: 'if (true)', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'the Spanish is not loaded', find: '<script src="es.js"></script>', put: '', test: 'in Spanish every word you meet in a match is Spanish, and EN brings the English back' },
    { name: 'the goal is as wide as the box', find: 'GW2 = 3.66,', put: 'GW2 = 20,', test: 'between the posts is a goal, beside them is not' },
    { name: 'the side that put it out throws it in', find: "return stopPlay('throw', 1 - b.last,", put: "return stopPlay('throw', b.last,", test: 'over the side is a throw, off a defender behind the goal a corner' },
    { name: 'nobody is ever offside', find: "if (!G.rules.off) return;\n  let m", put: 'return;\n  let m', test: 'a pass to a man behind the last defender is offside' },
    { name: 'the record is not saved', find: 'rec[r]++; persist();', put: 'rec[r]++;', test: 'the final whistle, and the record is kept' },
    { name: 'a cup match can end level', find: 'if (last && !(level && G.cup)) return endGame();', put: 'if (last) return endGame();', test: 'a level cup match goes to extra time, then penalties' },
    { name: 'a second yellow is only a yellow', find: 'second = card === 1 && e.yel === 1;', put: 'second = false;', test: 'two bad slides are a red card and he is gone; with six men left the match is lost' },
    { name: 'six men play on', find: 'if (teamOf(t).length < 7)', put: 'if (false)', test: 'two bad slides are a red card and he is gone; with six men left the match is lost' },
    { name: 'a foul in the box is a free kick', find: "stopPlay(n.box ? 'pen' : 'fk'", put: "stopPlay('fk'", test: 'a foul in the box is a penalty, and the results name everyone who scored' },
    { name: 'an own goal is his goal', find: 'own, pen: !!b.pen', put: 'own: false, pen: !!b.pen', test: 'a foul in the box is a penalty, and the results name everyone who scored' },
    { name: 'the shoot-out ends before they had their kick', find: 'a > c + lc || c > a + la', put: 'a > c || c > a', test: 'penalties: a kick your keeper saves decides it, and the win goes in the record' },
    { name: 'a match won on penalties is a draw', find: 'G.score[0] > G.score[1] || so === 0 ? 0', put: 'G.score[0] > G.score[1] ? 0', test: 'penalties: a kick your keeper saves decides it, and the win goes in the record' },
    { name: 'the bench never gets your changes', find: '{ doSub(p, bi); done++; } }\n', put: '{} }\n', test: 'the man you pick on the team sheet comes on at the next stoppage, and that is one change gone' },
    { name: 'changes cost nothing', find: 'G.subs[p.team]--;', put: '', test: 'the man you pick on the team sheet comes on at the next stoppage, and that is one change gone' },
    { name: 'offside can not be switched off', find: 'off: SAVE.offside !== false', put: 'off: true', test: CHOICE },
    { name: 'fouls can not be switched off', find: 'foul: SAVE.fouls !== false };', put: 'foul: true };', test: CHOICE },
    { name: 'every half is four minutes', find: 'G.len = SAVE.len;', put: 'G.len = 240;', test: CHOICE },
    { name: 'every match counts as Pro', find: 'const rec = SAVE.rec[G.diff];', put: 'const rec = SAVE.rec.pro;', test: CHOICE },
    { name: 'the setup is not kept', find: "(v) => SAVE.replay = v);\n  persist();", put: '(v) => SAVE.replay = v);', test: CHOICE },
    { name: 'no stoppage time', find: 'G.add = clamp(', put: 'G.add = 0 * clamp(', test: HALF },
    { name: 'you kick off both halves', find: 'kickoff(G.half === 3 ? 0 : 1);', put: 'kickoff(0);', test: HALF },
    { name: 'no breath back at half-time', find: '{ e.wind = 1; e.fit', put: '{ e.fit', test: HALF },
    { name: 'a throw can go straight in', find: "b.nog = k === 'throw' || !!ind;", put: 'b.nog = !!ind;', test: THROW },
    { name: 'an indirect free kick can go straight in', find: "b.nog = k === 'throw' || !!ind;", put: "b.nog = k === 'throw';", test: THROW },
    { name: 'a throw never leads to a goal', find: 'b.off = null; b.nog = false; b.two = -1;\n  p.lock', put: 'b.off = null; b.two = -1;\n  p.lock', test: THROW },
    { name: 'every shot is as hard', find: 'let v = 15 + power * 17,', put: 'let v = 25,', test: POWER },
    { name: 'a shot never goes over', find: 'over = Math.max(0, power - 0.88) * 9;', put: 'over = 0;', test: POWER },
    { name: 'the pause does not stop the match', find: 'if (!G.paused && !G.freeze && !G.rep && !LKF.hold) {', put: 'if (!G.freeze && !G.rep && !LKF.hold) {' },
  ],
};
