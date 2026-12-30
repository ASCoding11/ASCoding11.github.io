// Rimshot: one hoop, one on one
const pick = async (t, card) => { await t.press(card); await t.press('#selGo'); if (await t.seen('#helpGo')) await t.press('#helpGo'); await t.needs(() => __rs.G.mode === 'play' && __rs.G.S && !(__rs.G.intro > 0) && __rs.G.S.phase === 'live', 6000, 'the ball was never checked'); };
// two players at one keyboard, the second one far away and never touching a key: every basket is player 1's doing
const alone = async (t, x, score) => { await pick(t, '#twoPlay'); await put(t, x, score); };
// you with the ball at x, and the luck of the shot fixed: a green release still misses now and then
const put = (t, x, score) => t.eval(([x, score]) => { const S = __rs.G.S, [p, o] = S.P, b = S.ball; p.x = x; p.vx = 0; o.x = 1; o.vx = 0; b.mode = 'hold'; b.hold = b.last = 0; S.poss = 0; S.sc = 12; S.seed = 19435; if (score) { S.score[0] = score[0]; S.score[1] = score[1]; } }, [x, score]);
// hold Shoot, let go at the top of the jump
const shoot = async t => {
  await t.page.keyboard.down('w'); await t.needs(() => { const p = __rs.G.S.P[0]; return p.st === 'shoot' && !p.gr && p.vy < __rs.R.GP / 120; }, 1500, 'holding Shoot did not start a jump shot'); await t.page.keyboard.up('w');
  await t.needs(() => __rs.G.S.ball.made || __rs.G.S.ball.floor, 3000, 'the ball never came down');
};
const score = t => t.eval(() => [+document.querySelector('#scA').textContent, +document.querySelector('#scB').textContent]);
const next = t => t.needs(() => __rs.G.S.phase === 'live' || __rs.G.S.over, 6000, 'play did not go on after the basket');
const last = (t, a, b) => t.eval(([a, b]) => { const S = __rs.G.S, o = S.ball; S.score[0] = a; S.score[1] = b; S.clock = 0.2; S.foul = null; o.mode = 'hold'; o.hold = 0; S.P[0].x = 4; S.P[1].x = 1; }, [a, b]);
const over = t => t.needs(() => !document.querySelector('#over').hidden, 8000, 'no end screen after the buzzer');
const rec = t => t.eval(() => JSON.parse(localStorage['rimshot:save']).rec);
const live = t => t.needs(() => __rs.G.S.phase === 'live' && __rs.G.S.ball.mode === 'hold', 8000, 'the ball never came back into play'), leave = async t => { await t.key('Escape'); await t.press('#pMenu'); };
// player 2 stands with the ball at 10 metres, player 1 right in front of him and reaching in as the ball goes down, until he has it
const steal = async t => {
  for (let i = 0; i < 12; i++) {
    await live(t); if (await t.eval(() => __rs.G.S.ball.hold === 0)) return; await t.eval(() => { const S = __rs.G.S, [p, o] = S.P; o.x = 10; p.x = 10.9; o.vx = p.vx = 0; S.sc = 12; });
    await t.needs(() => { const S = __rs.G.S, p = S.P[0]; return p.st === 'stand' && p.rec <= 0 && p.face < 0 && S.ball.ph > 0.22 && S.ball.ph < 0.32; }, 4000, 'player 1 never stood ready to reach in'); await t.key('s', 60); await t.run(400);
  } t.need(false, 'twelve reaches at the ball by the floor, and not one steal');
};
const FOUL = 'reaching in on a shooter gives him a free throw worth one, unless Fouls is off', STREET = '1s and 2s, and Make it take it, stay on and change the points and who gets the ball', MINE = 'a baller of your own gets all the points and no more, and is still there later';
const BACK = 'twelve seconds without a shot lose the ball, and a stolen one has to go back behind the arc', STREAK = 'the best streak in Practice counts jump shots only, and stays when you leave in the pause', LEAVE = 'the best Shootout is kept when you leave in the pause';

export default {
  ready: () => window.__rs,
  start: async t => { await t.press('#botPlay'); await t.fits('picking a baller'); await t.press('#selGo'); await t.run(1800); },
  playing: () => __rs.G.mode === 'play' && !__rs.G.demo,
  now: () => { const S = __rs.G.S; return [S.t.toFixed(2), S.P[0].x.toFixed(2)]; },
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('#tR'); await t.drag(x, y, x, y - 2, 700); await t.press('#tShoot'); await t.run(900); await t.press('#tSteal'); await t.press('#tDash'); } else { await t.key('d', 700); await t.key('w', 400); await t.run(700); await t.key('a', 400); await t.key('s'); }
    await t.run(600);
  },
  pause: t => t.press('#pauseBtn'), paused: () => __rs.G.mode === 'pause', resume: t => t.press('#resumeBtn'),
  more: t => t.run(800),
  restart: async t => { await last(t, 4, 2); await over(t); await t.fits('the end screen'); await t.press('#againBtn'); },
  fresh: () => __rs.G.S.score.join() === '0,0' && __rs.G.S.clock > 50,
  saves: ['rimshot:save'], saved: () => JSON.parse(localStorage['rimshot:save']),

  rules: {
    'picking a baller says in words what each one is good at': async t => {
      await t.press('#botPlay'); const pick = async n => { await t.eval(n => { const s = document.querySelector('#slot1'); s.click(); [...document.querySelectorAll('#grid .card')].find(c => c.querySelector('.nm').textContent === n).click(); }, n); return t.text('#st1'); };
      t.same(await pick('Jax'), 'Jet · Speed 5/5, Handles 4/5', 'the words under Jax'); t.same(await pick('Bo'), 'Bulldozer · Physicality 5/5, Speed 4/5', 'the words under Bo'); t.check((await pick('Voltrex')).startsWith('Overdrive · '), 'a hero no longer says what his power does');
      const [key, bars] = await t.eval(() => ['#statKey', '#grid .bars'].map(q => document.querySelector(q).getClientRects().length > 0)); t.same(key, bars, 'the key to SPD, JMP and the rest is there when the cards have bars'); if (bars) t.same(await t.text('#statKey'), 'SPD speed · JMP jumping · SHT shooting · HND handles · DEF defence · PHY physicality', 'the key');
    },
    'inside the arc is 2, behind it 3, and the other player gets the ball': async t => {
      await alone(t, 9); await shoot(t); t.same(await score(t), [2, 0], 'after a jump shot from inside the arc'); await next(t); t.same(await t.eval(() => __rs.G.S.poss), 1, 'who has the ball after the basket');
      await put(t, 6); await shoot(t); t.same(await score(t), [5, 0], 'after one from behind the arc');
    },
    'the buzzer ends it, and wins and losses are kept': async t => {
      await pick(t, '#botPlay'); await last(t, 4, 2); await over(t); t.same([await t.text('#winT'), await t.text('.final')], ['You win!', '4–2'], 'the end screen after a win'); t.same((await rec(t)).normal, [1, 0], 'the record after a win');
      await t.press('#againBtn'); await t.needs(() => __rs.G.S.phase === 'live' && !(__rs.G.intro > 0), 6000, 'the rematch did not start'); await last(t, 2, 5); await over(t); t.same(await t.text('#winT'), 'The bot wins', 'the end screen after a loss');
      await t.load(true); t.same((await rec(t)).normal, [1, 1], 'the record after a win and a loss, once the game is opened again'); t.check(/1\D+1/.test(await t.text('#botRec')), 'the menu shows the record as “' + await t.text('#botRec') + '”');
    },
    'a tie goes on until the next basket': async t => {
      await alone(t, 9); await last(t, 3, 3); await t.run(400); t.same(await t.eval(() => [__rs.G.S.over, __rs.G.S.sudden]), [false, true], 'over and sudden death, after the buzzer at 3–3'); await next(t);
      await put(t, 9); await shoot(t); await over(t); t.same(await t.text('.final'), '5–3', 'the final score');
    },
    'a game to 11 has to be won by two': async t => {
      await t.press('#lenSeg [data-v=t11]'); await alone(t, 9, [9, 10]); await shoot(t); await next(t); t.same([await score(t), await t.eval(() => __rs.G.S.over)], [[11, 10], false], 'the score and whether it is over at 11–10');
      await put(t, 9); await shoot(t); await over(t); t.same(await t.text('.final'), '15–10', 'the final score, with the Gold ball counting double');
    },
    'Shootout: late shots are worth nothing, and the best is kept': async t => {
      await t.press('#pmSeg [data-v="1"]'); await pick(t, '#prPlay'); await put(t, 6); await t.eval(() => { __rs.G.S.P[1].off = true; }); await shoot(t); t.same(await t.text('#soS'), '3', 'the score after one from behind the arc');
      await t.run(1500); await t.eval(() => { __rs.G.so.t = 0.05; }); await t.run(200); await put(t, 6); await shoot(t); await over(t); t.same(await t.text('#fA'), '3 points', 'the score when the second shot went up after the time'); t.check(/best/i.test(await t.text('#winT')), `the first Shootout is the best so far, and the card says “${await t.text('#winT')}”`);
      await t.load(true); t.same(await t.eval(() => JSON.parse(localStorage['rimshot:save']).sbest), 3, 'the best Shootout after opening the game again');
    },
    'winning a stop of the Street Tour opens the next': async t => {
      await t.press('#tourPlay'); t.same(await t.eval(() => [...document.querySelectorAll('#stops .stop')].filter(e => !e.disabled).length), 1, 'stops open at first'); await t.press('#tourStart'); await t.needs(() => __rs.G.S.phase === 'live' && !(__rs.G.intro > 0), 6000, 'the first stop did not start');
      await last(t, 6, 2); await over(t); await t.load(true); await t.press('#tourPlay'); t.same(await t.eval(() => [...document.querySelectorAll('#stops .stop')].filter(e => !e.disabled).length), 2, 'stops open after winning the first');
    },
    [FOUL]: async t => {
      const reach = async () => { await put(t, 9); await t.eval(() => { __rs.G.S.P[1].x = 9.7; }); await t.run(50); await t.page.keyboard.down('w'); await t.run(90); await t.page.keyboard.down('ArrowDown'); await t.run(200); await t.page.keyboard.up('ArrowDown'); await t.page.keyboard.up('w'); };
      await alone(t, 9); await reach(); await t.needs(() => __rs.G.S.phase === 'ft' && __rs.G.S.ft.rdy, 9000, 'no free throw after reaching in on a shooter'); const [a, b] = await score(t); await shoot(t); t.same(await score(t), [a + 1, b], 'the score after the free throw'); await next(t); t.same(await t.eval(() => __rs.G.S.poss), 1, 'who has the ball after it');
      await leave(t); await t.press('#foulSw'); await alone(t, 9); await reach(); t.check(!await t.until(() => __rs.G.S.phase === 'ft', 4000), 'a free throw with Fouls switched off');
    },
    [STREET]: async t => {
      await t.press('#oneSw'); await t.press('#makeSw'); await t.load(true); t.same(await t.eval(() => ['#oneSw', '#makeSw'].map(q => document.querySelector(q).checked)), [true, true], 'the two switches after opening the game again');
      await alone(t, 9); await shoot(t); t.same(await score(t), [1, 0], 'after a jump shot from inside the arc'); await next(t); t.same(await t.eval(() => __rs.G.S.poss), 0, 'who has the ball after the basket'); await put(t, 6); await shoot(t); t.same(await score(t), [3, 0], 'after one from behind the arc');
    },
    [MINE]: async t => {
      const now = () => t.eval(() => { const o = {}; for (const k of ['spd', 'jmp', 'sht', 'hnd', 'def', 'phy']) o[k] = document.querySelectorAll(`#mkp_${k} .on`).length; return { o, sum: Object.values(o).reduce((a, b) => a + b), shut: document.querySelector('#mkSave').disabled }; }), [all, fast] = await t.eval(() => [__rs.R.BUDGET, __rs.R.MK_SJ]);
      await t.press('#botPlay'); await t.press('#selEdit'); await t.page.fill('#mkName', 'Zed'); let q = await now(); for (const k of Object.keys(q.o)) while (await t.eval(k => !document.querySelector('#mka_' + k).disabled, k)) { await t.press('#mka_' + k); q = await now(); t.need(q.sum <= all, `${q.sum} points spent, of ${all}`); t.same(q.shut, q.sum < all, `Save closed with ${q.sum} of ${all} points spent`); }
      t.same([q.sum, q.o.spd + q.o.jmp], [all, fast], 'the points spent, and speed and jump together, with as much of them as he can get'); await t.press('#mkSave'); t.same(await t.text('#sn1'), 'Zed', 'the baller picked after saving');
      await t.load(true); await t.press('#botPlay'); t.need(await t.eval(() => { const c = [...document.querySelectorAll('#grid .card')].find(c => c.querySelector('.nm').textContent === 'Zed'); if (c) c.id = 'zed'; return !!c; }), 'Zed is not among the ballers after opening the game again'); await t.press('#zed'); await t.press('#selGo'); await t.run(300); t.same(await t.eval(() => { const c = __rs.G.S.P[0].ch; return [c.n, c.st]; }), ['Zed', q.o], 'the name and skills on the court, after opening the game again');
    },
    [BACK]: async t => {
      await alone(t, 9); await t.run(11500); t.same(await t.eval(() => [__rs.G.S.poss, __rs.G.S.phase]), [0, 'live'], 'who has the ball after eleven and a half seconds'); await t.needs(() => __rs.G.S.poss === 1, 4000, 'the shot clock ran out and player 1 still has the ball');
      await steal(t); await put(t, 10); await shoot(t); await t.run(100); t.same(await score(t), [0, 0], 'the score after a steal and a basket straight away'); await next(t); await steal(t); await t.page.keyboard.down('a'); await t.needs(() => __rs.G.S.P[0].x < 6.4, 4000, 'player 1 never got behind the arc'); await t.page.keyboard.up('a'); await t.run(300); await put(t, 9); await shoot(t); t.same(await score(t), [2, 0], 'the score when the ball had been behind the arc first');
    },
    [STREAK]: async t => {
      const made = async x => { await live(t); await put(t, x); if (x > 11) { await t.key('w', 60); await t.needs(() => __rs.G.S.ball.made || __rs.G.S.ball.floor, 3000, 'the layup never came down'); } else await shoot(t); }, best = async () => +((await t.text('#prRec')).match(/\d+/) || [0])[0];
      await pick(t, '#prPlay'); await made(12); await made(9); await made(9); await leave(t); t.same(await best(), 2, 'the best on the menu after a layup and two jump shots'); await t.load(true); t.same(await best(), 2, 'the best after opening the game again'); await pick(t, '#prPlay'); await made(9); await leave(t); t.same(await best(), 2, 'the best after a shorter streak');
    },
    [LEAVE]: async t => {
      // `n` shots from behind the arc in the Shootout, and what the menu then calls the best
      const shots = async n => { await pick(t, '#prPlay'); for (let i = 0; i < n; i++) { await live(t); await put(t, 6); await shoot(t); } return t.text('#soS'); }, best = async () => { const s = await t.text('#prRec'); return /best/i.test(s) ? s.match(/\d+/)?.[0] : s; };
      await t.press('#pmSeg [data-v="1"]'); t.same(await shots(1), '3', 'the score after one shot'); await leave(t); t.same(await best(), '3', 'left the Shootout in the pause: the best in the menu');
      t.same(await shots(2), '6', 'the score after two shots'); await t.load(true); t.same(await best(), '6', 'closed the page in the Shootout: the best in the menu'); await shots(1); await leave(t); t.same(await best(), '6', 'the best after a lower score');
    },
  },
  online: {
    join: async (t, room) => { await t.press('#netPlay'); await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden, 12000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + Object.keys(__rs.NET.others).length,
    then: async (a, b, both) => {
      await a.press('#readyBtn'); await b.press('#readyBtn'); a.need(await both(12000, async () => await a.eval(() => __rs.G.mode === 'play' && __rs.G.S.phase === 'live') && await b.eval(() => __rs.G.mode === 'play')), 'both are ready, but the match did not start');
      const x = await a.eval(() => __rs.G.S.P[1].x); await b.page.keyboard.down('a'); await both(1200); await b.page.keyboard.up('a'); await both(600); const [p, q] = [await a.eval(() => __rs.G.S.P[1].x), await b.eval(() => __rs.G.S.P[1].x)];
      a.check(p < x - 0.6, `the guest ran left, but the host saw them go from ${x.toFixed(2)} to ${p.toFixed(2)}`); a.check(Math.abs(p - q) < 0.4, `the guest is at ${p.toFixed(2)} for the host and at ${q.toFixed(2)} on their own screen`);
      await a.eval(() => { const S = __rs.G.S; S.score[0] = 7; S.score[1] = 4; }); await both(800); a.same(await b.eval(() => [+document.querySelector('#scA').textContent, +document.querySelector('#scB').textContent]), [7, 4], 'the score on the guest’s screen');
    },
  },
  breaks: [
    { name: 'the best Shootout waits for the end', find: 'save.sbest = so.pts; so.nb = true; store(); }', put: 'so.nb = true; }', test: LEAVE },
    { name: 'the card forgets to say it is a new best', find: 'nb = !!so.nb;', put: 'nb = false;', test: 'Shootout: late shots are worth nothing, and the best is kept' },
    { name: 'a lower Shootout becomes the best', find: 'if (so.pts > save.sbest) {', put: 'if (true) {', test: LEAVE },
    { name: 'a baller is only a nickname', find: "(ch.hero ? TX(POWD[ch.pw]) : bestAt(ch))", put: "(ch.hero ? TX(POWD[ch.pw]) : '')", test: 'picking a baller says in words what each one is good at' },
    { name: 'every basket is worth 2', find: 'S.score[p.i] += pts; p.pts += pts;', put: 'S.score[p.i] += Math.min(pts, 2); p.pts += pts;', test: 'inside the arc is 2, behind it 3, and the other player gets the ball' },
    { name: 'losses are counted as wins', find: 'r[won ? 0 : 1]++; store();', put: 'r[0]++; store();', test: 'the buzzer ends it, and wins and losses are kept' },
    { name: 'the record is not saved', find: 'r[won ? 0 : 1]++; store();', put: 'r[won ? 0 : 1]++;', test: 'the buzzer ends it, and wins and losses are kept' },
    { name: 'a tie is a win for the second player', find: 'if (S.score[0] === S.score[1]) {', put: 'if (false) {', test: 'a tie goes on until the next basket' },
    { name: 'one point ahead is enough', find: 'Math.abs(S.score[0] - S.score[1]) >= 2; }', put: 'true; }', test: 'a game to 11 has to be won by two' },
    { name: 'late shots count in the Shootout', find: 'if (!cur.live) {', put: 'if (false) {', test: 'Shootout: late shots are worth nothing, and the best is kept' },
    { name: 'the tour is not saved', find: 'if (goalMet(i)) tour.st[i] |= 2; storeTour(); }', put: 'if (goalMet(i)) tour.st[i] |= 2; }', test: 'winning a stop of the Street Tour opens the next' },
    { name: 'reaching in on a shooter is free', find: 'if (S.fouls && o && !o.off) hacked(S, p, o, lk);', put: '', test: FOUL },
    { name: 'a free throw is worth 2', find: "shotBall(S, p, 1, 'ft', q)", put: "shotBall(S, p, 2, 'ft', q)", test: FOUL },
    { name: 'fouls are called when they are off', find: 'if (S.fouls && o && !o.off)', put: 'if (o && !o.off)', test: FOUL },
    { name: '1s and 2s changes nothing', find: '(S.one && !ft ? base - 1 : base)', put: 'base', test: STREET },
    { name: 'the scorer never keeps the ball', find: 'S.next = S.make && counts ? p.i : 1 - p.i;', put: 'S.next = 1 - p.i;', test: STREET },
    { name: 'the switches are not saved', find: 'save[k] = el.checked ? 1 : 0; store(); audio();', put: 'save[k] = el.checked ? 1 : 0; audio();', test: STREET },
    { name: 'your own baller is not saved', find: 'try { localStorage.setItem(MK_KEY, JSON.stringify(custom)); } catch (e) {}', put: '', test: MINE },
    { name: 'your own baller can have speed and jump to spare', find: "&& !((k === 'spd' || k === 'jmp') && st.spd + st.jmp >= R.MK_SJ)", put: '', test: MINE },
    { name: 'Save is open before the points are spent', find: "$('mkSave').disabled = !!left;", put: '', test: MINE },
    { name: 'the shot clock never runs out', find: 'if (S.sc <= 0) shotClockOut(S);', put: '', test: BACK },
    { name: 'a stolen ball counts at once', find: 'p.clr = S.clear && !S.prac && !behind(p.x);', put: 'p.clr = false;', test: BACK },
    { name: 'layups count in the streak', find: "if (S.prac && (e.kind === 'swish' ||", put: "if (S.prac && (e.kind === 'layup' || e.kind === 'swish' ||", test: STREAK },
    { name: 'the best streak is not saved', find: 'save.best = G.pr.streak; store();', put: 'save.best = G.pr.streak;', test: STREAK },
    { name: 'any streak is the best', find: 'if (G.pr.streak > save.best) {', put: 'if (true) {', test: STREAK },
    { name: 'the pause does not stop the match', find: "(net && (G.mode === 'pause' || G.mode === 'help')));", put: "G.mode === 'pause');" },
    { name: 'the guest’s keys are not sent', find: 'function guestKeys(dt) {', put: 'function guestKeys(dt) { return;', test: 'online' },
  ],
};
