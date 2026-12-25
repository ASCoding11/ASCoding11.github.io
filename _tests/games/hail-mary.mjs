// Hail Mary (archived)
// a practice game with the ball where the test wants it: set before the first play is called
const ball = async (t, g) => { await t.press('#play'); await t.eval(g => { Object.assign(__hm.G, { poss: 'H', los: 35, fd: 45, dn: 1, rcv: 'H' }, g); }, g); await t.needs(() => __hm.stage === 'call', 4000, 'no play could be called'); };
// the kick, with the needle in the middle of the green or as far from it as it goes
const kick = async (t, good) => { await t.needs(() => __hm.kickSt && __hm.kickSt.human && !__hm.kickSt.done, 3000, 'there is no kick to take'); await t.needs(good => { const off = Math.abs(__hm.needlePos() - 0.5); return good ? off < __hm.kickSt.zone / 4 : off > 0.4; }, 4000, 'the needle never got there', good); await t.key(' '); };
const next = t => t.needs(() => ['call', 'kick', 'over'].includes(__hm.stage), 9000, 'the play was never settled');
const score = t => t.eval(() => [__hm.G.sH, __hm.G.sA, __hm.G.poss]);

export default {
  ready: () => window.__hm && !document.querySelector('#menu').hidden,
  start: async t => { await t.press('[data-d=easy]'); await t.press('#play'); await t.needs(() => __hm.stage === 'call', 4000, 'no play could be called'); },
  playing: () => __hm.mode === 'practice' && document.querySelector('#pause').hidden && document.querySelector('#end').hidden,
  now: () => [__hm.stage, __hm.G.pl, __hm.G.los, __hm.play ? __hm.play.P.map(p => [p.x, p.y]) : 0, document.querySelector('#callTimer').textContent],
  play: async t => {
    if (await t.seen('#callGrid .card')) { if (t.touch) await t.press('#callGrid .card'); else await t.key('1'); }
    await t.run(500); if (t.touch) await t.drag(250, 300, 300, 260, 600); else { await t.key('w', 500); await t.drag(700, 384, 800, 320, 400); } await t.run(300);
  },
  // on a phone nothing opens the pause screen: it is on the list
  noPause: ['phone'], pause: t => t.key('Escape'), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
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
      await t.eval(() => { __hm.play.P[1].x = 109.6; }); await next(t); t.same(await score(t), [6, 0, 'H'], 'the score, and whose ball it is, after the runner reached the goal line'); t.same(await t.text('#callTitle'), 'TOUCHDOWN · TRY FOR POINTS', 'what is asked next'); await t.key('1'); await kick(t, true); await next(t); t.same(await score(t), [7, 0, 'A'], 'the score, and whose ball it is, after the extra point');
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
    { name: 'the pause screen does not stop the game', find: "if(mode==='practice')paused=true;", put: '' },
    { name: 'the team name is not kept', find: "||'Rivals';store.set('team',myName)});", put: "||'Rivals'});" },
    { name: 'the result of a play stays in one window', find: "if(mode==='online')Net.send(e);", put: '', test: 'online' },
  ],
};
