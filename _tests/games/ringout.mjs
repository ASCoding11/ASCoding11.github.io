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
    'a sidestep in time lets a shove go past, and the one who missed is open and off balance': async t => {
      // a shove from two metres away, which gets there in about a third of a second: standing still, and stepping aside just before
      const shove = async aside => { await put(t, [-1, 0], [1, 0]); await t.key(' '); await t.run(150); if (aside) { await t.page.keyboard.down('ArrowUp'); await t.key(','); await t.page.keyboard.up('ArrowUp'); } await t.run(260); return t.eval(() => { const [a, b] = __ro.G.S.P; return { st: a.st, blc: a.blc, other: b.blc, x: b.x, y: b.y, dodges: b.dodges }; }); };
      await start(t, '#twoPlay'); const hit = await shove(false), miss = await shove(true); t.check(hit.other < 0.95 && hit.x > 1.2 && hit.st !== 'whiff', `a shove at someone who stands still: they are at ${hit.x.toFixed(2)} with ${hit.other.toFixed(2)} of their balance`); t.check(miss.other > 0.99 && miss.y < -0.6, `after a sidestep upwards they are ${(-miss.y).toFixed(2)} m up, with ${miss.other.toFixed(2)} of their balance`);
      t.same([miss.st, miss.dodges - hit.dodges], ['whiff', 1], 'the one who missed, and sidesteps counted'); t.check(miss.blc < hit.blc - 0.1, `the one who missed has ${miss.blc.toFixed(2)} of their balance left, after a hit it was ${hit.blc.toFixed(2)}`); await t.key(' '); await t.run(30); t.same((await S(t)).st[0], 'whiff', 'what they do when they shove again at once');
    },
    'on the edge you can still push back into the ring, or you tip over': async t => {
      const edge = async () => { await put(t, [-1, 0], [3.8, 0]); await t.page.keyboard.down('ArrowRight'); await t.needs(() => __ro.G.S.P[1].st === 'teeter', 2000, 'they walked to the edge and never teetered'); await t.page.keyboard.up('ArrowRight'); };
      await start(t, '#twoPlay'); await edge(); await t.page.keyboard.down('ArrowLeft'); const back = await t.until(() => __ro.G.S.P[1].st === 'idle' || __ro.G.S.phase !== 'live', 3000); await t.run(300); await t.page.keyboard.up('ArrowLeft'); const s = await S(t); t.same([back, s.phase, s.score], [true, 'live', [0, 0]], 'after pushing back from the edge'); t.check(s.x < 4.1, `they pushed back and are at ${s.x.toFixed(2)}, still on the edge`);
      await edge(); await point(t); await t.run(100); t.same((await S(t)).score, [1, 0], 'the score after doing nothing on the edge');
    },
    'a long bout closes the ring in, and the next one has it whole again': async t => {
      const ring = () => t.eval(() => __ro.G.S.R), late = s => t.eval(s => { __ro.G.S.live = s; }, s); await start(t, '#twoPlay'); const whole = await ring(); await put(t, [0, 0], [1.6, 0]); await late(10); await t.run(1500); t.same(await ring(), whole, 'the ring in the middle of a bout'); await late(20); await t.run(200); const a = await ring(); await t.run(3000); const b = await ring(); t.check(a < whole && b < a - 0.2, `the ring was ${whole} m, late in the bout ${a.toFixed(2)} and three seconds later ${b.toFixed(2)}`);
      await put(t, [0, 0], [whole - 0.7, 0]); await t.run(300); t.same((await S(t)).score, [0, 0], 'the score, standing there in the whole ring'); await put(t, [0, 0], [whole - 0.7, 0]); await late(30); await point(t); t.same((await S(t)).score, [1, 0], 'the score, standing there when the ring has closed in'); await live(t); t.same(await ring(), whole, 'the ring in the next bout');
    },
    'wins in a row count from Normal up, a loss ends them, and the best stays on the menu': async t => {
      const match = async (lvl, won) => { await t.press(`#lvlSeg [data-v="${lvl}"]`); await start(t, '#botPlay'); await last(t, won); await over(t); await t.load(true); return [...await t.eval(() => [__ro.save.streak, __ro.save.best]), +((await t.text('#botRec')).split('·')[1] || '').replace(/\D/g, '')]; };
      t.same(await match('normal', true), [1, 1, 0], 'wins in a row, the best, and what the menu says, after a win'); t.same(await match('normal', true), [2, 2, 2], 'the same after a second win'); t.same([await match('easy', false), await match('easy', true)], [[2, 2, 2], [2, 2, 2]], 'the same after a loss and a win on Easy'); t.same(await match('hard', false), [0, 2, 2], 'the same after a loss on Hard'); t.same(await match('normal', true), [1, 2, 2], 'the same after another win');
    },
    'the techniques you win by are named and collected, not those of the bot or of two players': async t => {
      const list = async () => { const n = +(await t.text('#techBtn')).match(/\d+/)[0]; await t.press('#techBtn'); const got = await t.eval(() => [...document.querySelectorAll('#techL li')].map(li => li.className === 'got' ? +li.querySelector('u').textContent.replace(/\D/g, '') : 0).filter(Boolean)); await t.press('#techGo'); return [n, got.sort((a, b) => b - a)]; }, ends = () => t.eval(() => document.querySelectorAll('#overEnds li').length);
      t.same(await list(), [0, []], 'techniques at first'); await start(t, '#twoPlay'); await last(t, true); await over(t); await t.load(true); t.same(await list(), [0, []], 'techniques after a win with two players');
      // the same win twice, one by the bot, and one with them on the floor
      await start(t, '#botPlay'); await put(t, [0, 0], [4.45, 0]); await point(t); await live(t); await put(t, [0, 0], [4.45, 0]); await point(t); await live(t); await put(t, [-4.45, 0], [0, 0]); await point(t); await live(t); await put(t, [-0.5, 0], [0.6, 0], { blc: 0.03 }); await t.key(' '); await point(t); await over(t); t.same(await ends(), 4, 'techniques named on the results of four bouts'); await t.load(true); t.same(await list(), [2, [2, 1]], 'techniques, and how often each, once the game is opened again');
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
    { name: 'a sidestep goes nowhere', find: 'p.vx = p.hopX; p.vy = p.hopY; k = 0;', put: 'k = 0;', test: 'a sidestep in time lets a shove go past, and the one who missed is open and off balance' },
    { name: 'missing a shove costs no balance', find: 'if (S.rules > 1) missed(S, p, 0.42);', put: '', test: 'a sidestep in time lets a shove go past, and the one who missed is open and off balance' },
    { name: 'pushing back from the edge does nothing', find: 'p.bal -= 2.1 * p.inw * staF(p) * DT;', put: '', test: 'on the edge you can still push back into the ring, or you tip over' },
    { name: 'nobody ever tips over', find: 'p.bal += (p.tbr ? 0.3 : 0.62) * DT;', put: '', test: 'on the edge you can still push back into the ring, or you tip over' },
    { name: 'the ring never closes in', find: 'S.R = R1;', put: '', test: 'a long bout closes the ring in, and the next one has it whole again' },
    { name: 'the ring stays small', find: 'S.live = 0; S.R = S.ring.R;', put: 'S.live = 0;', test: 'a long bout closes the ring in, and the next one has it whole again' },
    { name: 'Easy counts for wins in a row', find: "if (cfg.lvl !== 'easy') { if (won) {", put: 'if (true) { if (won) {', test: 'wins in a row count from Normal up, a loss ends them, and the best stays on the menu' },
    { name: 'a loss does not end wins in a row', find: 'else save.streak = 0; }', put: '}', test: 'wins in a row count from Normal up, a loss ends them, and the best stays on the menu' },
    { name: 'the best run is not kept', find: 'if (save.streak > save.best) save.best = save.streak;', put: 'save.best = save.streak;', test: 'wins in a row count from Normal up, a loss ends them, and the best stays on the menu' },
    { name: 'techniques of two players count', find: "if (human(e.w) && G.cfg.mode !== '2p') { fresh", put: 'if (human(e.w)) { fresh', test: 'the techniques you win by are named and collected, not those of the bot or of two players' },
    { name: 'a technique counts only once', find: 'car.t[T.id] = (car.t[T.id] | 0) + 1; G.ends', put: 'car.t[T.id] = 1; G.ends', test: 'the techniques you win by are named and collected, not those of the bot or of two players' },
    { name: 'techniques are not saved', find: '.fresh = fresh; storeC(); }', put: '.fresh = fresh; }', test: 'the techniques you win by are named and collected, not those of the bot or of two players' },
    { name: 'the pause does not stop the bout', find: "(onl && (G.mode === 'pause' || G.mode === 'help')));", put: "G.mode === 'pause');" },
  ],
};
