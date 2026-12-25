// Sumo Duel (ringout)
const live = t => t.needs(() => __ro.G.mode === 'play' && !(__ro.G.intro > 0) && __ro.G.S.phase === 'live', 12000, 'the bout did not start');
const start = async (t, how) => { await t.press(how); if (await t.seen('#selGo')) await t.press('#selGo'); if (await t.seen('#helpGo')) await t.press('#helpGo'); await live(t); };
// both wrestlers standing here (the ring's middle is 0,0 and its edge 4.4 away), and nobody at the bot's controls
const put = (t, a, b, more = {}) => t.eval(([a, b, more]) => { const S = __ro.G.S; S.cl = null; S.touch = 0; S.live = 5; S.P.forEach((p, i) => { const [x, y] = i ? b : a; Object.assign(p, { x, y, vx: 0, vy: 0, a: i ? Math.PI : 0, aim: i ? Math.PI : 0, st: 'idle', t: 0, sta: 1, blc: 1, bal: 0, cd: 0, hcd: 0, out: false, bot: null }); }); Object.assign(S.P[1], more); }, [a, b, more]);
const S = t => t.eval(() => { const s = __ro.G.S; return { score: [...s.score], x: s.P[1].x, st: s.P.map(p => p.st), phase: s.phase }; });
const point = t => t.needs(() => __ro.G.S.phase !== 'live', 3000, 'the bout went on');
// one bout from the end, and somebody steps out
const last = async (t, won) => { await t.eval(() => { const s = __ro.G.S; s.score = [s.first - 1, s.first - 1]; }); await put(t, won ? [0, 0] : [-4.45, 0], won ? [4.45, 0] : [0, 0]); await point(t); };
const over = t => t.needs(() => !document.querySelector('#over').hidden, 9000, 'no results after the last bout');
const again = async t => { await t.press('#againBtn'); if (await t.seen('#helpGo')) await t.press('#helpGo'); };

export default {
  ready: () => window.__ro,
  start: t => start(t, '#botPlay'),
  playing: () => __ro.G.mode === 'play' && !__ro.G.demo,
  now: () => { const s = __ro.G.S; return [s.t.toFixed(2), ...s.P.map(p => p.x.toFixed(2) + ' ' + p.y.toFixed(2))]; },
  play: async t => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 40, y - 20, 700); await t.press('#tShove'); await t.run(300); await t.press('#tStep'); } else { await t.key('d', 500); await t.key('w', 200); await t.key(' '); await t.run(300); await t.key('e'); await t.key('q', 300); } await t.run(500); },
  pause: t => t.press('#pauseBtn'), paused: () => __ro.G.mode === 'pause', resume: t => t.press('#resumeBtn'),
  more: t => t.run(700),
  restart: async t => { await live(t); await last(t, true); await over(t); await t.fits('the results'); await again(t); },
  fresh: () => { const s = __ro.G.S; return s.bout === 1 && s.score.join() === '0,0' && s.t < 3; },
  saves: ['ringout:save'], saved: () => __ro.save.rec,

  rules: {
    'a shove over the edge wins the bout': async t => { await start(t, '#twoPlay'); await put(t, [2.95, 0], [4, 0]); await t.key(' '); await point(t); await t.run(100); t.same((await S(t)).score, [1, 0], 'the score'); await live(t); const s = await S(t); t.same([s.phase, s.score, Math.round(s.x * 10)], ['live', [1, 0], 16], 'the next bout, the score and where they stand'); },
    'a brace stops a shove and throws the shover back': async t => {
      const shove = async braced => { await put(t, [-0.5, 0], [0.6, 0]); if (braced) await t.page.keyboard.down('.'); await t.run(100); await t.key(' '); let stag = false; for (let i = 0; i < 10; i++) { await t.run(60); stag = stag || (await S(t)).st[0] === 'stag'; } if (braced) await t.page.keyboard.up('.'); return [(await S(t)).x - 0.6, stag]; };
      await start(t, '#twoPlay'); const [a, s] = await shove(false), [b, r] = await shove(true); t.check(a > 0.5, `a shove moved them ${a.toFixed(2)} m`); t.check(b < a / 2, `with a brace a shove moved them ${b.toFixed(2)} m, without one ${a.toFixed(2)}`); t.same([s, r], [false, true], 'did the shover stagger, without and with a brace');
    },
    'out of balance is down, wherever they stand': async t => { await start(t, '#twoPlay'); await put(t, [-0.5, 0], [0.6, 0], { blc: 0.03 }); await t.key(' '); await point(t); t.same((await S(t)).st[1], 'down', 'the one who was shoved'); t.same((await S(t)).score, [1, 0], 'the score'); },
    'the set number of bouts wins, and the record is kept': async t => {
      await start(t, '#botPlay'); await put(t, [0, 0], [4.45, 0]); await point(t); await t.run(200); t.check(!await t.seen('#over'), 'over after one bout'); await live(t); await last(t, true); await over(t); t.same(await t.text('#winT'), 'You win!', 'the results after a win'); await again(t); await live(t); await last(t, false); await over(t); t.check(await t.text('#winT') !== 'You win!', 'we lost, and it says we won');
      await t.load(true); t.same(await t.eval(() => { const s = JSON.parse(localStorage['ringout:save']); return s.rec[s.lvl]; }), [1, 1], 'the record once the game is opened again'); t.check(/1\D+1/.test(await t.text('#botRec')), 'the menu shows the record as “' + await t.text('#botRec') + '”');
    },
    'eight wins in a tournament move you up a rank': async t => {
      await t.press('#tourPlay'); if (await t.seen('#selGo')) await t.press('#selGo'); await t.needs(() => __ro.car.tour, 2000, 'no tournament'); await t.eval(() => { __ro.car.tour.res = 'lwlwlwlwlwlwlw'; }); await t.press('#tourFight'); if (await t.seen('#helpGo')) await t.press('#helpGo'); await live(t); await put(t, [0, 0], [4.45, 0]); await point(t);
      await t.needs(() => !document.querySelector('#tourOv').hidden, 9000, 'nothing after the last day'); t.check((await t.text('#tourRank')).includes('Trainee'), 'eight wins, and it says “' + await t.text('#tourRank') + '”'); await t.load(true); t.same(await t.eval(() => [__ro.car.rank, __ro.car.tours, __ro.car.tour]), [1, 1, null], 'rank, tournaments and the one under way, once the game is opened again');
    },
  },
  online: {
    join: async (t, room) => { await t.press('#onGo'); await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden, 15000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + (__ro.NET.opp ? 1 : 0),
    then: async (a, b, both) => {
      await a.press('#lobReady'); await b.press('#lobReady'); const on = () => __ro.G.mode === 'play' && __ro.G.cfg.mode === 'online' && !(__ro.G.intro > 0) && __ro.G.S.phase === 'live'; a.need(await both(20000, async () => await a.eval(on) && await b.eval(on)), 'both are ready, but the bout did not start');
      const y = t => t.eval(() => __ro.G.S.P[1].y); await b.page.keyboard.down('w'); await both(500); await b.page.keyboard.up('w'); await both(700); const [p, q] = [await y(a), await y(b)]; a.check(p < -0.4, `the guest walked up, and the host sees them at ${p.toFixed(2)}`); a.check(Math.abs(p - q) < 0.15, `the guest is at ${q.toFixed(2)}, for the host at ${p.toFixed(2)}`);
      await a.eval(() => { const s = __ro.G.S, p = s.P[1]; s.cl = null; p.st = 'idle'; p.x = 4.45; p.y = 0; }); await both(1500); const s = t => t.eval(() => __ro.G.S.score.join()); a.same([await s(a), await s(b)], ['1,0', '1,0'], 'the score in both windows after the guest went over the edge');
    },
  },
  breaks: [
    { name: 'the edge of the ring does nothing', find: 'if (d > R) { p.out = true; outs.push(i);', put: 'if (false) { p.out = true; outs.push(i);', test: 'a shove over the edge wins the bout' },
    { name: 'a brace stops nothing', find: "if (o.st === 'brace' && fr > BRACE_FRONT) {", put: 'if (false) {', test: 'a brace stops a shove and throws the shover back' },
    { name: 'losing your balance costs nothing', find: "if (S.rules > 1) floor(S);", put: '', test: 'out of balance is down, wherever they stand' },
    { name: 'the record is not saved', find: "store();\n    G.res = { won: won, first: first };", put: 'G.res = { won: won, first: first };', test: 'the set number of bouts wins, and the record is kept' },
    { name: 'nobody ever moves up', find: 'if (w >= 8) car.rank = Math.min(RANKS.length - 1, car.rank + 1);', put: 'if (w >= 16) car.rank = 9;', test: 'eight wins in a tournament move you up a rank' },
    { name: 'the pause does not stop the bout', find: "(onl && G.mode === 'pause'));", put: "G.mode === 'pause');" },
  ],
};
