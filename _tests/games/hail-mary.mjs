// Hail Mary (archived)
// a practice game with the ball where the test wants it: set before the first play is called
const ball = async (t, g) => { await t.press('#play'); await t.eval(g => { Object.assign(__hm.G, { poss: 'H', los: 35, fd: 45, dn: 1, rcv: 'H' }, g); }, g); await t.needs(() => __hm.stage === 'call', 4000, 'no play could be called'); };
// the kick, with the needle in the middle of the green or as far from it as it goes
const kick = async (t, good) => { await t.needs(() => __hm.kickSt && __hm.kickSt.human && !__hm.kickSt.done, 3000, 'there is no kick to take'); await t.needs(good => { const off = Math.abs(__hm.needlePos() - 0.5); return good ? off < __hm.kickSt.zone / 4 : off > 0.4; }, 4000, 'the needle never got there', good); await t.key(' '); };
const next = t => t.needs(() => ['call', 'kick', 'over'].includes(__hm.stage), 9000, 'the play was never settled');
const score = t => t.eval(() => [__hm.G.sH, __hm.G.sA, __hm.G.poss]);
const leave = async t => { await t.key('Escape'); await t.press('#leave'); };
// a play with nobody left standing on the other side, so it ends where the test wants: a run, up to the runner having the ball
const flat = t => t.eval(() => { const o = __hm.play.O === __hm.myTeam; __hm.play.P.forEach(p => { if (p.o !== o) p.fall = 99; }); });
const handoff = async t => { await t.key('5'); await t.needs(() => __hm.stage === 'live' && __hm.play.ball.st === 'held' && __hm.play.ball.who === 1, 3000, 'the runner never got the ball'); await flat(t); };
// Space with the ball: down where you are. The place the play ended
const dive = async t => { await t.key(' '); await t.needs(() => __hm.play && __hm.play.done, 2000, 'you dived and the play went on'); const x = await t.eval(() => __hm.play.res.x); await next(t); return x; };
// hold the button on this place on the field, let go: the pass
const pass = async (t, x, y) => { const p = await t.eval(([x, y]) => __hm.scr(x, y), [x, y]); await t.page.mouse.move(p.x, p.y); await t.page.mouse.down(); await t.run(100); await t.page.mouse.up(); await t.needs(() => __hm.play.ball.st === 'air', 500, 'you let go of the button and nothing was thrown'); };
// the numbers a play is drawn with: with these every catch and tackle that can happen does (the game takes a play's seed from Math.random as it is called)
const sure = t => t.eval(() => { window.__rnd ||= Math.random; Math.random = () => 0.10858376590403147; }), chance = t => t.eval(() => { Math.random = window.__rnd; });
const call = async (t, k) => { await sure(t); await t.key(k); await t.needs(() => __hm.stage === 'live', 1000, 'the play never began'); await chance(t); };
// only these players stay on their feet, each where the test puts him
const only = (t, who) => t.eval(who => { __hm.play.P.forEach(p => { p.fall = 99; }); who.forEach(([i, x, y]) => { const p = __hm.play.P[i]; p.fall = 0; if (x != null) Object.assign(p, { x, y, vx: 0, vy: 0 }); }); }, who);
const runner = t => t.needs(() => __hm.play.ball.st === 'held' && __hm.play.ball.who === 1, 2000, 'the runner never got the ball');

export default {
  ready: () => window.__hm && !document.querySelector('#menu').hidden,
  start: async t => { await t.press('[data-d=easy]'); await t.press('#play'); await t.needs(() => __hm.stage === 'call', 4000, 'no play could be called'); },
  playing: () => __hm.mode === 'practice' && document.querySelector('#pause').hidden && document.querySelector('#end').hidden,
  now: () => [__hm.stage, __hm.G.pl, __hm.G.los, __hm.play ? __hm.play.P.map(p => [p.x, p.y]) : 0, document.querySelector('#callTimer').textContent],
  play: async t => {
    if (await t.seen('#callGrid .card')) { if (t.touch) await t.press('#callGrid .card'); else await t.key('1'); }
    await t.run(500); if (t.touch) await t.drag(250, 300, 300, 260, 600); else { await t.key('w', 500); await t.drag(700, 384, 800, 320, 400); } await t.run(300);
  },
  pause: t => t.touch ? t.press('#tPause') : t.key('Escape'), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.run(1200),
  restart: async t => {
    for (let i = 0; i < 6 && !await t.seen('#end'); i++) { await t.eval(() => { Object.assign(__hm.G, { q: 4, ck: 0.1, sH: 9, sA: 0 }); }); await t.until(() => __hm.stage === 'call' || __hm.stage === 'over', 9000); if (await t.seen('#callGrid .card')) await t.press('#callGrid .card'); await t.until(() => !document.querySelector('#end').hidden, 12000); }
    t.need(await t.seen('#end'), 'the game never ended after the fourth quarter'); await t.fits('the end screen'); await t.press('#again');
  },
  fresh: () => __hm.G.sH === 0 && __hm.G.sA === 0 && __hm.G.q === 1 && __hm.G.ck === 180,
  toSave: async t => { await t.load(true); await t.press('[data-d=hard]'); await t.press('#swatches button:nth-child(5)'); await t.page.fill('#name', 'Owls'); },
  saves: ['hm:diff', 'hm:pal', 'hm:team'], saved: () => [document.querySelector('#diffSeg [aria-checked=true]').dataset.d, document.querySelector('#swatches [aria-checked=true]').title, document.querySelector('#name').value],

  rules: {
    'a field goal is three points, a miss is none and hands the ball over': async t => {
      await ball(t, { los: 95, fd: 105, dn: 4 }); await t.press('#callExtra [data-c=fg]'); await kick(t, true); await next(t); t.same(await score(t), [3, 0, 'A'], 'the score, and whose ball it is, after a good kick'); t.same(await t.text('#bLsc'), '3', 'your score on the board'); t.same(await t.eval(() => __hm.G.los), 85, 'where the other team starts');
      await t.key('Escape'); await t.press('#leave'); await ball(t, { los: 85, fd: 95, dn: 4 }); await t.press('#callExtra [data-c=fg]'); await kick(t, false); await next(t); t.same(await score(t), [0, 0, 'A'], 'the score, and whose ball it is, after a miss');
    },
    'a touchdown is six points and the kick after it one more': async t => {
      await ball(t, { los: 104, fd: 110 }); const run = await t.eval(() => [...document.querySelectorAll('#callGrid .card')].findIndex((c, i) => i === 4) + 1); await t.key(String(run)); await t.needs(() => __hm.stage === 'live' && __hm.play.ball.st === 'held' && __hm.play.ball.who === 1, 3000, 'the runner never got the ball');
      await flat(t); await t.eval(() => { __hm.play.P[1].x = 109.6; }); await next(t); t.same(await score(t), [6, 0, 'H'], 'the score, and whose ball it is, after the runner reached the goal line'); t.same(await t.text('#callTitle'), 'TOUCHDOWN · TRY FOR POINTS', 'what is asked next'); await t.key('1'); await kick(t, true); await next(t); t.same(await score(t), [7, 0, 'A'], 'the score, and whose ball it is, after the extra point');
    },
    'four downs without ten yards hand the ball over, ten yards give four new ones': async t => {
      const run = async to => { await t.key('5'); await t.needs(() => __hm.stage === 'live' && __hm.play.ball.st === 'held' && __hm.play.ball.who === 1, 3000, 'the runner never got the ball'); await t.eval(to => { const c = __hm.play.P[1]; window.__pin = setInterval(() => { if (!__hm.play || __hm.play.done) return clearInterval(__pin); c.x = to; c.y = -0.5; }, 16); }, to); await next(t); };
      await ball(t, { los: 40, fd: 50, dn: 3 }); await run(43); t.same(await t.eval(() => [__hm.G.poss, __hm.G.dn]), ['H', 4], 'ball and down after three yards on third down'); t.check(/4TH & 7/.test(await t.text('#dd')), 'the line on screen says ' + await t.text('#dd')); await run(51); t.same(await t.eval(() => [__hm.G.poss, __hm.G.dn, Math.round(__hm.G.fd - __hm.G.los)]), ['H', 1, 10], 'ball, down and yards to go after eight more on fourth down');
      await t.eval(() => { __hm.G.dn = 4; }); await run(53); t.same(await t.eval(() => [__hm.G.poss, __hm.G.dn]), ['A', 1], 'ball and down after two yards on fourth down');
    },
    'after four quarters the higher score wins, and a tie goes on until the next score': async t => {
      await ball(t, { q: 4, ck: 0.1, sH: 0, sA: 0, los: 95, fd: 105, dn: 4 }); await t.press('#callExtra [data-c=fg]'); await kick(t, false); await t.needs(() => __hm.G.q === 5, 9000, 'a tie after four quarters did not go on'); t.same([await t.text('#bQ'), await t.eval(() => __hm.G.poss)], ['OT', 'H'], 'the quarter on the board, and who starts it');
      await t.eval(() => { Object.assign(__hm.G, { los: 95, fd: 105, dn: 4 }); }); await t.press('#callExtra [data-c=fg]'); await kick(t, true); await t.needs(() => !document.querySelector('#end').hidden, 9000, 'the first score in overtime did not end the game'); t.same([await t.text('#endTitle'), await t.text('#eMe'), await t.text('#eThem')], ['YOU WIN', '3', '0'], 'the end screen');
    },
    'a pass you aim counts its yards when it is caught, one out of bounds costs a down and nothing else, and the end screen adds them up': async t => {
      const sit = () => t.eval(() => { const { poss, los, dn, ck } = __hm.G; return { poss, los, dn, ck }; }), curl = async () => { await t.key('3'); await t.needs(() => __hm.stage === 'live', 1000, 'the play never began'); await flat(t); await t.run(2000); };
      await ball(t, { los: 40, fd: 50 }); await curl(); const to = await t.eval(() => { const { x, y } = __hm.play.P[3]; return [x, y]; }); await pass(t, ...to); await t.needs(() => __hm.play.ball.st === 'held' && __hm.play.ball.who === 3, 3000, 'a pass right at an open receiver was not caught'); const x = await dive(t), a = await sit(), yds = x - 40;
      t.check(yds > 5, `the catch brought ${yds.toFixed(1)} yards`); t.check(a.poss === 'H' && Math.abs(a.los - x) < 0.02 && a.dn === (yds >= 9.95 ? 1 : 2), `caught and down at ${x.toFixed(1)}, the next play is ${JSON.stringify(a)}`); t.check(180 - a.ck > 18, `the clock went from 180 to ${a.ck} with the ball carrier down on the field`);
      await curl(); await pass(t, a.los + 6, 56); await next(t); const b = await sit(); t.same([b.poss, b.los, b.dn], ['H', a.los, a.dn + 1], 'whose ball, where and which down after a pass out of bounds'); t.check(a.ck - b.ck < 12, `the clock went from ${a.ck} to ${b.ck} on a pass nobody caught, which stops it`);
      await t.eval(() => { Object.assign(__hm.G, { q: 4, ck: 0.1, sH: 3 }); }); await handoff(t); const run = await dive(t) - b.los; await t.needs(() => !document.querySelector('#end').hidden, 5000, 'the game did not end'); t.same(await t.eval(() => [...document.querySelectorAll('#eStats tr:nth-child(2) td')].slice(1).map(e => e.textContent)), ['1/2', String(Math.round(yds)), String(Math.round(run)), '0'], 'caught and thrown, passing yards, running yards and interceptions on the end screen');
    },
    'after a touchdown you can go for two: over the line is two points, short of it none': async t => {
      const two = async () => { await ball(t, { ph: 'P', sH: 6, los: 110, fd: 110 }); await t.key('2'); await t.needs(() => __hm.stage === 'call' && __hm.callSide === 'off', 5000, 'you went for two and no play could be called'); t.same(await t.eval(() => 110 - __hm.G.los), 3, 'yards from the goal line'); await handoff(t); };
      await two(); await t.eval(() => { __hm.play.P[1].x = 109.6; }); await next(t); t.same([...await score(t), await t.eval(() => __hm.G.los)], [8, 0, 'A', 85], 'the score, whose ball and where after the runner got over the line');
      await leave(t); await two(); await t.eval(() => { __hm.play.P[1].x = 100; }); await dive(t); t.same([...await score(t), await t.eval(() => __hm.G.los)], [6, 0, 'A', 85], 'the same after he went down short of it');
    },
    'a punt hands the ball over far down the field, and going down in your own end zone costs two points and the ball': async t => {
      const punt = async los => { await ball(t, { los, fd: los + 10, dn: 4 }); await t.key('7'); await next(t); return t.eval(() => [__hm.G.poss, __hm.G.dn, __hm.G.los, Math.round(Math.abs(__hm.G.fd - __hm.G.los))]); };
      const a = await punt(30); t.same([a[0], a[1], a[3]], ['A', 1, 10], 'whose ball, down and yards to go after a punt'); t.check(a[2] - 30 > 30 && a[2] - 30 < 55, `the punt went ${(a[2] - 30).toFixed(0)} yards`); await leave(t); t.same((await punt(76)).slice(0, 3), ['A', 1, 90], 'whose ball, down and place after a punt into the end zone');
      await leave(t); await ball(t, { los: 13, fd: 23 }); await t.key('1'); await t.needs(() => __hm.stage === 'live', 2000, 'the play never began'); await flat(t); await t.page.keyboard.down('a'); await t.until(() => __hm.play.done, 5000); await t.page.keyboard.up('a'); await next(t); t.same([...await score(t), await t.eval(() => __hm.G.los), await t.text('#bRsc')], [0, 2, 'A', 80, '2'], 'the score, whose ball, where, and their score on the board after you ran out of the back of your end zone');
    },
    'half time gives the ball to the team that did not start with it, the other breaks change nothing': async t => {
      const end = async () => { await t.eval(() => { __hm.G.ck = 0.1; __hm.G.dn = 2; }); await handoff(t); const x = await dive(t); await t.needs(() => __hm.stage === 'call', 5000, 'no play after the break'); return [x, await t.eval(() => [__hm.G.q, __hm.G.ck, __hm.G.poss, __hm.G.dn, __hm.G.los])]; };
      await ball(t, { q: 1, los: 40, fd: 60 }); let [x, g] = await end(); t.same(g.slice(0, 4), [2, 180, 'H', 3], 'quarter, clock, whose ball and down after the first quarter'); t.check(Math.abs(g[4] - x) < 0.02, `down at ${x}, and after the break the ball is at ${g[4]}`);
      [x, g] = await end(); t.same(g, [3, 180, 'A', 1, 85], 'quarter, clock, whose ball, down and place after half time, when you started the game'); t.same([await t.text('#bQ'), await t.text('#bClock')], ['Q3', '3:00'], 'the board');
      await leave(t); await ball(t, { q: 2, los: 40, fd: 60, rcv: 'A' }); [x, g] = await end(); t.same(g, [3, 180, 'H', 1, 35], 'the same when they started it');
    },
    'a pass right at the other team is theirs where the man goes down, and six points when he takes it all the way': async t => {
      const picked = async () => { await ball(t, { los: 60, fd: 70 }); await call(t, '3'); await only(t, [[0], [13, 75, 26]]); await t.run(100); await pass(t, 75, 26); await t.needs(() => __hm.play.ball.st === 'held' && __hm.play.ball.who === 13, 3000, 'a pass right at a defender with nobody else near was not picked off'); };
      await picked(); await t.run(700); const x = await t.eval(() => { const c = __hm.play.P[13]; c.y = -0.5; return c.x; }); await next(t); const g = await t.eval(() => [__hm.G.poss, __hm.G.dn, __hm.G.los, __hm.G.sH, __hm.G.sA]); t.same([g[0], g[1], g[3], g[4]], ['A', 1, 0, 0], 'whose ball, down and score after an interception'); t.check(x < 74 && Math.abs(g[2] - x) < 0.5, `he went out at ${x.toFixed(1)} and they start at ${g[2]}`);
      await leave(t); await picked(); await t.eval(() => { __hm.play.P[13].x = 10.4; }); await t.needs(() => __hm.G.sA > 0, 5000, 'an interception taken all the way back scored nothing'); t.same([await score(t), await t.text('#bRsc')], [[0, 6, 'A'], '6'], 'the score, whose try it is, and their score on the board'); await t.needs(() => __hm.stage === 'call' && __hm.G.ph === 'C', 12000, 'the game did not go on after their try'); t.same(await t.eval(() => [__hm.G.poss, __hm.G.los]), ['H', 35], 'whose ball and where after their try');
      await t.eval(() => { Object.assign(__hm.G, { q: 4, ck: 0.1 }); }); await handoff(t); await dive(t); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'the game did not end'); t.same([await t.text('#endTitle'), ...await t.eval(() => [...document.querySelectorAll('#eStats tr:nth-child(2) td')].filter((e, i) => i === 1 || i === 4).map(e => e.textContent))], ['YOU LOSE', '0/1', '1'], 'the end screen: the title, your passes, and your interceptions');
    },
    'on defense you move one man, E takes the one nearest the ball, and his dive stops the runner: on fourth down the ball is yours': async t => {
      await t.press('#play'); await sure(t); await t.eval(() => { Object.assign(__hm.G, { poss: 'A', los: 60, fd: 59, dn: 4, rcv: 'H' }); }); await t.needs(() => __hm.stage === 'call', 4000, 'no play could be called'); t.same(await t.eval(() => [__hm.callSide, document.querySelectorAll('#callGrid .card').length > 1]), ['def', true], 'what you are asked to pick, and that there is a choice'); await call(t, '1'); await runner(t);
      await only(t, [[1, 66, 26], [9, 40, 45], [13, 63, 26]]); const at = () => t.eval(() => [9, 13].map(i => __hm.play.P[i].x)); await t.eval(() => { __hm.play.P[13].stun = 9; });
      const a = await at(); await t.key('d', 200); const b = await at(); t.check(b[0] > a[0] + 0.5, `the man you play stood at ${a[0].toFixed(1)}, and after holding D at ${b[0].toFixed(1)}`); await t.eval(() => { const P = __hm.play.P; Object.assign(P[1], { x: 66, y: 26, vx: 0, vy: 0 }); Object.assign(P[13], { x: 64.2, y: 26, vx: 0, vy: 0, stun: 0, tcd: 9 }); });
      await t.key('e'); await t.eval(() => { __hm.play.P[13].tcd = 0; }); await t.key(' '); t.same(await t.eval(() => [__hm.play.P[13].lunged, __hm.play.P[9].lunged]), [true, false], 'who dives after you changed to the man next to the runner: he, and not the one you had'); await t.needs(() => __hm.play.done, 400, 'the dive did not bring the runner down'); const x = await t.eval(() => __hm.play.res.x); await next(t);
      const g = await t.eval(() => [__hm.G.poss, __hm.G.dn, __hm.G.los]); t.same(g.slice(0, 2), ['H', 1], 'whose ball and which down after you stopped them on fourth down'); t.check(Math.abs(g[2] - x) < 0.05, `he went down at ${x.toFixed(1)}, and you start at ${g[2]}`);
    },
    'a juke gets you past a tackler who brings you down without it': async t => {
      const meet = async juke => { await ball(t, { los: 40, fd: 50 }); await call(t, '5'); await runner(t); await only(t, [[1, 40, 26], [13, 46, 26]]); await t.until(() => { const { P, done } = __hm.play; return done || Math.hypot(P[1].x - P[13].x, P[1].y - P[13].y) < 1.2; }, 3000); if (juke) await t.key('ShiftLeft'); await t.until(() => __hm.play.done || __hm.play.P[1].x > 55, 4000); const r = await t.eval(() => [__hm.play.done, __hm.play.P[1].x]); await leave(t); return r; };
      const a = await meet(false), b = await meet(true); t.check(a[0] && a[1] < 50, `without a juke the runner ${a[0] ? 'went down' : 'was still going'} at ${a[1].toFixed(1)}, with the tackler waiting at 46`); t.check(!b[0] && b[1] > 55, `with one he ${b[0] ? 'went down' : 'was still going'} at ${b[1].toFixed(1)}`);
    },
    'the harder the setting, the faster the other team, and never your own': async t => {
      const speeds = []; for (const d of ['easy', 'normal', 'hard']) {
        await t.press(`[data-d=${d}]`); await ball(t, { los: 30, fd: 40 }); await call(t, '5'); await runner(t); await only(t, [[1, 35, 45], [13, 90, 45]]); await t.run(1500);
        speeds.push(await t.eval(() => [13, 1].map(i => { const p = __hm.play.P[i]; return Math.hypot(p.vx, p.vy); }))); await leave(t);
      }
      const [e, n, h] = speeds.map(s => s[0]), mine = speeds.map(s => s[1].toFixed(2)); t.check(e > 1 && n > e * 1.03 && h > n * 1.03, `their man runs at ${[e, n, h].map(v => v.toFixed(2)).join(', ')} yards a second on easy, normal and hard`); t.check(mine[0] > 1 && mine.every(v => v === mine[0]), 'your runner at ' + mine.join(', '));
    },
    'if you never pick, a play is called when the time shown is up, and after a touchdown the kick': async t => {
      const wait = async () => { const n = await t.eval(() => parseInt(document.querySelector('#callTimer').textContent)); t.need(n > 3, 'the clock for picking shows ' + n); await t.run(n * 1000 - 1500); t.same(await t.eval(() => __hm.stage), 'call', 'what is going on just before the time is up'); await t.run(2000); };
      await ball(t, {}); await wait(); t.same(await t.eval(() => [__hm.stage, __hm.play && __hm.play.O]), ['live', 'H'], 'what is going on after it, and who has the ball'); await leave(t);
      await ball(t, { ph: 'P', sH: 6, los: 110, fd: 110 }); await wait(); t.same(await t.eval(() => [__hm.stage, !!__hm.kickSt && __hm.kickSt.kind]), ['kick', 'xp'], 'the same after a touchdown'); await kick(t, true); await next(t); t.same(await score(t), [7, 0, 'A'], 'the score and whose ball after that kick');
    },
    'on a phone the pause button stops the game, and Leave there goes back to the menu': { size: 'phone', test: async t => {
      await ball(t, {}); await t.press('#tPause'); t.need(await t.until(() => !document.querySelector('#pause').hidden, 2000), 'the pause button did not open the pause screen'); const clock = () => t.text('#callTimer'), was = await clock(); await t.run(3000); t.same(await clock(), was, 'the time to pick, three seconds into the pause'); await t.press('#leave'); t.need(await t.until(() => !document.querySelector('#menu').hidden, 2000), 'Leave game did not go back to the menu');
    } },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#hud').hidden && __hm.mode === 'online', 12000, 'could not get into the room'); },
    players: () => (__hm.Net.oppUid ? 2 : 1), size2: 'computer',
    then: async (a, b, both) => {
      a.need(await both(9000, async () => (await a.eval(() => __hm.stage)) === 'call' && (await b.eval(() => __hm.stage)) === 'call'), 'the game never began in both windows'); const [o, d] = (await a.eval(() => __hm.callSide)) === 'off' ? [a, b] : [b, a]; a.same([await o.eval(() => __hm.callSide), await d.eval(() => __hm.callSide)], ['off', 'def'], 'who has the ball');
      await o.key('5'); await d.key('1'); a.check(await both(5000, async () => (await a.eval(() => __hm.stage)) === 'live' && (await b.eval(() => __hm.stage)) === 'live'), 'the snap did not reach both windows'); a.check(await both(25000, async () => (await a.eval(() => __hm.G.pl)) > 1 && (await b.eval(() => __hm.G.pl)) > 1), 'the play was never settled in both windows'); const g = t => t.eval(() => { const { poss, los, dn, fd, ck, sH, sA } = __hm.G; return [poss, los, dn, fd, ck, sH, sA]; }); a.same(await g(a), await g(b), 'the game after one play in the two windows');
    },
  },
  breaks: [
    { name: 'a good kick scores nothing', find: "if(good){g['s'+O]+=3;", put: 'if(good){', test: 'a field goal is three points, a miss is none and hands the ball over' },
    { name: 'a touchdown is seven', find: "g['s'+O]+=6;msg='TOUCHDOWN!'", put: "g['s'+O]+=7;msg='TOUCHDOWN!'", test: 'a touchdown is six points and the kick after it one more' },
    { name: 'five downs', find: 'if(g.dn>4){', put: 'if(g.dn>5){', test: 'four downs without ten yards hand the ball over, ten yards give four new ones' },
    { name: 'a tie ends the game', find: 'if(g.q===4&&g.sH===g.sA){', put: 'if(false){', test: 'after four quarters the higher score wins, and a tie goes on until the next score' },
    { name: 'a catch counts no yards', find: 'if(R.comp)so.py+=gain;', put: 'if(false)so.py+=gain;', test: 'a pass you aim counts its yards when it is caught, one out of bounds costs a down and nothing else, and the end screen adds them up' },
    { name: 'the clock does not stop for a pass nobody caught', find: "msg='INCOMPLETE';stop=true", put: "msg='INCOMPLETE'", test: 'a pass you aim counts its yards when it is caught, one out of bounds costs a down and nothing else, and the end screen adds them up' },
    { name: 'going for two is worth one', find: "{g['s'+O]+=2;msg='TWO POINTS!'", put: "{g['s'+O]+=1;msg='TWO POINTS!'", test: 'after a touchdown you can go for two: over the line is two points, short of it none' },
    { name: 'a punt into the end zone is not brought out', find: "{startDrive(g,D,ownYd(D,20));sub='Touchback'}else startDrive(g,D,spot);", put: '{startDrive(g,D,spot)}else startDrive(g,D,spot);', test: 'a punt hands the ball over far down the field, and going down in your own end zone costs two points and the ball' },
    { name: 'no points for a safety', find: "g['s'+D]+=2;msg='SAFETY'", put: "msg='SAFETY'", test: 'a punt hands the ball over far down the field, and going down in your own end zone costs two points and the ball' },
    { name: 'the same team has the ball after half time', find: 'const t=other(g.rcv);startDrive', put: 'const t=g.rcv;startDrive', test: 'half time gives the ball to the team that did not start with it, the other breaks change nothing' },
    { name: 'an interception goes back to the 25', find: '{startDrive(g,D,R.x);g.by=clamp(R.y,21,32.3)}', put: '{startDrive(g,D,ownYd(D,25));g.by=clamp(R.y,21,32.3)}', test: 'a pass right at the other team is theirs where the man goes down, and six points when he takes it all the way' },
    { name: 'an interception taken all the way back is your touchdown', find: "g.poss=D;g['s'+D]+=6;msg='PICK SIX!'", put: "g.poss=D;g['s'+O]+=6;msg='PICK SIX!'", test: 'a pass right at the other team is theirs where the man goes down, and six points when he takes it all the way' },
    { name: 'interceptions are not counted', find: 'if(R.int)so.it++', put: 'if(false)so.it++', test: 'a pass right at the other team is theirs where the man goes down, and six points when he takes it all the way' },
    { name: 'E does not change the man you play', find: 'if(sw)it.sw=nearestDef();', put: '', test: 'on defense you move one man, E takes the one nearest the ball, and his dive stops the runner: on fourth down the ball is yours' },
    { name: 'every dive bounces off', find: 'let pt=e.lungeT>0?.9:', put: 'let pt=e.lungeT>0?0:', test: 'on defense you move one man, E takes the one nearest the ball, and his dive stops the runner: on fourth down the ball is yours' },
    { name: 'a juke fools nobody', find: 'if(car.jukeT>0&&e.lungeT<=0){', put: 'if(false){', test: 'a juke gets you past a tackler who brings you down without it' },
    { name: 'every setting is the same', find: "return mode==='practice'&&t!==myTeam?DIFF[diffKey]:NEUT", put: 'return NEUT', test: 'the harder the setting, the faster the other team, and never your own' },
    { name: 'the setting is for your own team too', find: "return mode==='practice'&&t!==myTeam?DIFF", put: "return mode==='practice'?DIFF", test: 'the harder the setting, the faster the other team, and never your own' },
    { name: 'the time to pick never runs out', find: 'if(left>0)return;', put: 'return;', test: 'if you never pick, a play is called when the time shown is up, and after a touchdown the kick' },
    { name: 'the pause button does nothing', size: 'phone', find: "touchBtn('tPause',escPressed);", put: '', test: 'on a phone the pause button stops the game, and Leave there goes back to the menu' },
    { name: 'the pause screen does not stop the game', find: "if(mode==='practice')paused=true;", put: '' },
    { name: 'the team name is not kept', find: "||'Rivals';store.set('team',myName)});", put: "||'Rivals'});" },
    { name: 'the result of a play stays in one window', find: "if(mode==='online')Net.send(e);", put: '', test: 'online' },
  ],
};
