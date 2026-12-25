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
    'too early on the line is a false start, and twice in one bout costs you the charge': async t => {
      const early = async at => { await t.needs(at => __ro.G.mode === 'play' && !(__ro.G.intro > 0) && __ro.G.S.phase === 'ready' && __ro.G.S.pt > at, 9000, 'they never stood on their lines', at); await t.key(' '); return t.eval(() => { const s = __ro.G.S; return { phase: s.phase, back: s.pt < 0.3, score: s.score.join() }; }); };
      const go = async () => { await live(t); await t.key(' '); return (await S(t)).st[0]; };
      await t.press('#twoPlay'); if (await t.seen('#selGo')) await t.press('#selGo'); if (await t.seen('#helpGo')) await t.press('#helpGo'); t.same(await early(0.5), { phase: 'ready', back: true, score: '0,0' }, 'after a shove before the start: the phase, is the start run again, and the score'); t.same(await go(), 'charge', 'what a shove at the start is, after one false start');
      await put(t, [0, 0], [4.45, 0]); await point(t); await early(0.5); t.same(await early(1.2), { phase: 'ready', back: false, score: '1,0' }, 'after a second one in the same bout'); const st = await go(); t.check(st !== 'charge', 'two false starts, and they still charge at the start');
    },
    'in a grip a throw puts them down, digging in stops it, and a push walks them out': async t => {
      // walk into each other until both hold on
      const grip = async (x, how) => { const k = t.page.keyboard; await put(t, [x - 0.45, 0], [x + 0.45, 0]); await k.down('d'); await k.down('ArrowLeft'); const on = await t.until(() => __ro.G.S.cl, 3000); await t.run(200); if (on) await how(k); for (const c of ['d', 'ArrowLeft', '.']) await k.up(c); t.need(on, 'they leaned on each other and never took hold'); };
      await start(t, '#twoPlay'); await grip(0, async k => { await k.up('ArrowLeft'); await k.down('.'); await t.eval(() => { const [a, b] = __ro.G.S.P; a.blc = 1; b.blc = 0.2; }); await t.key(' ', 700); const s = await S(t), [a, b] = await t.eval(() => __ro.G.S.P.map(p => p.blc)); t.same([s.phase, s.score], ['live', [0, 0]], 'after a throw at someone who digs in'); t.check(a < 0.9, `the throw went nowhere, and the thrower still has ${a.toFixed(2)} of their balance`); });
      await grip(0, async () => { await t.eval(() => { __ro.G.S.P[1].blc = 0.2; }); await t.key(' ', 700); }); t.same([(await S(t)).phase, (await S(t)).score, (await S(t)).st[1]], ['point', [1, 0], 'down'], 'after a throw at someone who pushes, nearly out of balance'); await live(t);
      await grip(2.5, async k => { await k.up('ArrowLeft'); await t.until(() => __ro.G.S.phase !== 'live', 6000); }); const e = await S(t); t.same(e.score, [2, 0], 'after pushing them from near the edge'); t.check(Math.abs(e.x) > 3.9, `they lost at ${e.x.toFixed(2)}, inside the ring`);
    },
    'a quick match on the rooftop is two bouts in a smaller ring, and level, length and ring stay picked': async t => {
      const want = { lvlSeg: 'hard', lenSeg: '2', ringSeg: '2' }, on = () => t.eval(l => l.map(id => [...document.querySelectorAll(`#${id} .on`)].map(b => b.dataset.v).join()), Object.keys(want)); for (const id in want) await t.press(`#${id} [data-v="${want[id]}"]`); await t.load(true); t.same(await on(), Object.values(want), 'what is picked once the game is opened again');
      await start(t, '#botPlay'); await put(t, [0, 0], [4.1, 0]); await point(t); t.same((await S(t)).score, [1, 0], 'the score after they stood 4.1 m out, where the courtyard still has ground'); await live(t); await put(t, [0, 0], [4.1, 0]); await point(t); await over(t); t.same([await t.text('#fA'), await t.text('#fB')], ['2', '0'], 'the results');
      await t.load(true); t.same(await t.eval(() => __ro.save.rec), { easy: [0, 0], normal: [0, 0], hard: [1, 0], expert: [0, 0] }, 'the record once the game is opened again');
    },
    'a tournament goes on at the next bout, one left half way does not count, and four wins drop a rank': async t => {
      const at = async () => [await t.eval(() => __ro.car.tour && __ro.car.tour.res), (await t.text('#tourScore')).match(/\d+/g).join()], fight = async () => { await t.press('#tourFight'); if (await t.seen('#helpGo')) await t.press('#helpGo'); await live(t); }, done = async won => { await put(t, won ? [0, 0] : [-4.45, 0], won ? [4.45, 0] : [0, 0]); await point(t); await t.needs(() => !document.querySelector('#tourOv').hidden, 9000, 'nothing after the bout'); };
      await t.press('#tourPlay'); if (await t.seen('#selGo')) await t.press('#selGo'); await fight(); await done(true); t.same(await at(), ['w', '1,0'], 'after winning the first bout'); const foes = await t.eval(() => [...__ro.car.tour.opp]);
      await t.press('#tourFight'); await live(t); await t.press('#pauseBtn'); await t.press('#pMenu'); await t.load(true); await t.press('#tourPlay'); t.same([...await at(), await t.eval(() => [...__ro.car.tour.opp])], ['w', '1,0', foes], 'the tournament once the game is opened again, the second bout left half way');
      await t.eval(() => { __ro.car.rank = 2; __ro.car.tour.res = 'wwwwllllllllll'; }); await fight(); await done(false); await t.load(true); t.same(await t.eval(() => [__ro.car.rank, __ro.car.tour]), [1, null], 'rank and tournament after four wins and eleven losses from the third rank');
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
    { name: 'going early is let go', find: 'if (!early.length) return;', put: 'return;', test: 'too early on the line is a false start, and twice in one bout costs you the charge' },
    { name: 'a second false start costs nothing', find: "S.P[i].noChg = true; ev(S, 'early'", put: "ev(S, 'early'", test: 'too early on the line is a false start, and twice in one bout costs you the charge' },
    { name: 'digging in does not stop a throw', find: 'if (o.dig) {', put: 'if (false) {', test: 'in a grip a throw puts them down, digging in stops it, and a push walks them out' },
    { name: 'throws do nothing', find: 'if (ta) throwIt(S, A, B, c);', put: 'if (ta) A.g = \'\';', test: 'in a grip a throw puts them down, digging in stops it, and a push walks them out' },
    { name: 'leaning never becomes a grip', find: 'function startGrip(S, by) {', put: 'function startGrip(S, by) { return;', test: 'in a grip a throw puts them down, digging in stops it, and a push walks them out' },
    { name: 'every match is first to three', find: 'first: o.first || 3,', put: 'first: 3,', test: 'a quick match on the rooftop is two bouts in a smaller ring, and level, length and ring stay picked' },
    { name: 'every ring is as big', find: "n: 'Rooftop', R: 3.9", put: "n: 'Rooftop', R: 4.4", test: 'a quick match on the rooftop is two bouts in a smaller ring, and level, length and ring stay picked' },
    { name: 'the ring you pick is forgotten', find: 'save.ring = +v; store();', put: 'save.ring = +v;', test: 'a quick match on the rooftop is two bouts in a smaller ring, and level, length and ring stay picked' },
    { name: 'the tournament is not saved', find: 'car.best = Math.max(car.best, car.rank);\n  }\n  storeC();', put: 'car.best = Math.max(car.best, car.rank);\n  }', test: 'a tournament goes on at the next bout, one left half way does not count, and four wins drop a rank' },
    { name: 'a tournament under way is forgotten', find: '/^[wl]{0,14}$/.test(rt.res)', put: '/^$/.test(rt.res)', test: 'a tournament goes on at the next bout, one left half way does not count, and four wins drop a rank' },
    { name: 'nobody ever drops a rank', find: 'else if (w <= 4) car.rank = Math.max(0, car.rank - 1);', put: '', test: 'a tournament goes on at the next bout, one left half way does not count, and four wins drop a rank' },
    { name: 'the pause does not stop the bout', find: "(onl && G.mode === 'pause'));", put: "G.mode === 'pause');" },
  ],
};
