// Sandspike: beach volleyball
const ready = t => t.needs(() => __ss.G.mode === 'play' && !(__ss.G.intro > 0) && __ss.G.S.phase === 'serve', 8000, 'nobody came to serve');
const start = async (t, how) => { await t.press(how); await t.press('#selGo'); if (await t.seen('#helpGo')) await t.press('#helpGo'); await ready(t); };
// one against one at one keyboard: nobody moves unless a key is pressed. s serves
const solo = async (t, s) => { await t.press('#typ2Seg [data-v=solo]'); await start(t, '#twoPlay'); await t.eval(s => { const S = __ss.G.S; S.server = s; S.P.forEach((p, i) => { p.hold = i === s; p.x = p.sd * (i === s ? 7.2 : 4.4); }); }, s); };
// hold Hit to power the serve, let go; then wait for the ball to come down
const serve = async (t, key, ms) => { await t.key(key, ms); await t.needs(() => __ss.G.S.phase === 'dead', 5000, 'the serve never came down'); return t.eval(() => [__ss.G.S.score.join('–'), __ss.G.S.why]); };
// the ball, just hit by side w, about to land in the other half
const falls = (t, w, score) => t.eval(([w, score]) => { const S = __ss.G.S, k = S.duo ? 2 : 1; if (score) { S.score[0] = score[0]; S.score[1] = score[1]; } S.phase = 'rally'; S.rallyT = 1; S.side = w; S.touch = 3; S.lastHit = w * k; S.lastKind = 'over'; S.lastT = S.t; S.P.forEach(p => { p.hold = p.charging = false; }); Object.assign(S.ball, { x: -(S.duo ? S.sd[w] : S.P[w].sd) * 3.2, y: 0.5, vx: 0, vy: -4, rest: false }); if (S.duo) Object.assign(S.ball, { z: 0, vz: 0, top: 0, fl: 0 }); S.ball.hid++; }, [w, score]);
const point = async (t, w, score) => { await falls(t, w, score); await t.needs(() => __ss.G.S.phase === 'dead', 500, 'a ball in the sand was no point'); await t.run(50); };
const over = t => t.needs(() => !document.querySelector('#over').hidden, 8000, 'no results after the last point');
const rec = t => t.eval(() => { const s = JSON.parse(localStorage['sandspike:save']); return [s.rec2[s.lvl], s.rec[s.lvl]]; });
const again = async t => { await t.press('#againBtn'); if (await t.seen('#helpGo')) await t.press('#helpGo'); };

export default {
  ready: () => window.__ss,
  start: t => start(t, '#botPlay'),
  playing: () => __ss.G.mode === 'play' && !__ss.G.demo,
  now: () => { const S = __ss.G.S; return [S.t.toFixed(2), ...S.P.map(p => p.x.toFixed(2))]; },
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('#tR'); await t.drag(x, y, x, y + 2, 500); const [a, b] = await t.mid('#tHit'); await t.drag(a, b, a, b + 2, 600); await t.press('#tJump'); await t.run(400); await t.press('#tHit'); } else { await t.key('d', 400); await t.key(' ', 600); await t.key('w'); await t.run(300); await t.key(' '); await t.key('a', 400); }
    await t.run(900);
  },
  pause: t => t.press('#pauseBtn'), paused: () => __ss.G.mode === 'pause', resume: t => t.press('#resumeBtn'),
  more: t => t.run(800),
  restart: async t => { await point(t, 0, [await t.eval(() => __ss.G.S.to - 1), 0]); await over(t); await t.fits('the results'); await again(t); },
  fresh: () => __ss.G.S.score.join() === '0,0' && __ss.G.S.rallyN <= 1,
  saves: ['sandspike:save'], saved: () => JSON.parse(localStorage['sandspike:save']),

  rules: {
    'a serve that lands in is a point, a long one is theirs': async t => {
      await solo(t, 0); t.same(await serve(t, ' ', 550), ['1–0', 'in'], 'the score and why, after a serve nobody touched'); await ready(t); t.same(await t.eval(() => __ss.G.S.server), 0, 'who serves after winning the rally');
      t.same(await serve(t, ' ', 1300), ['1–1', 'out'], 'the score and why, after a serve hit as hard as it goes'); await ready(t); t.same(await t.eval(() => __ss.G.S.server), 1, 'who serves after that');
    },
    'a fourth touch gives the point away': async t => {
      await solo(t, 1); await t.eval(() => { const S = __ss.G.S, p = S.P[0]; S.phase = 'rally'; S.rallyT = 1; S.side = 0; S.touch = 3; S.lastHit = 0; S.lastKind = 'bump'; S.lastT = S.t - 1; S.P[1].hold = false; p.x = -3; Object.assign(S.ball, { x: -3, y: 2.6, vx: 0, vy: 0 }); }); await t.run(200); await t.key(' ');
      await t.run(400); t.same(await t.eval(() => [__ss.G.S.score.join('–'), __ss.G.S.why]), ['0–1', 'four'], 'the score and why');
    },
    'the game has to be won by two, and the record is kept': async t => {
      await start(t, '#botPlay'); const to = await t.eval(() => __ss.G.S.to); await point(t, 0, [to - 1, to - 1]); t.same(await t.eval(() => __ss.G.S.over), false, `over at ${to}–${to - 1}`); await ready(t); await point(t, 0); await over(t); t.same([await t.text('#winT'), await t.text('.final')], ['You win!', `${to + 1}–${to - 1}`], 'the results');
      await again(t); await ready(t); await point(t, 1, [2, to - 1]); await over(t); t.same(await t.text('#winT'), 'The bots win', 'the results after a loss'); await t.load(true); t.same(await rec(t), [[1, 1], [0, 0]], 'wins and losses in doubles and one-on-one, once the game is opened again');
      t.check(/1\D+1/.test(await t.text('#botRec')), 'the menu shows the record as “' + await t.text('#botRec') + '”');
    },
    'the teams change ends every seven points': async t => {
      await start(t, '#botPlay'); await point(t, 0, [2, 2]); await ready(t); t.same(await t.eval(() => __ss.G.S.sd), [-1, 1], 'sides after five points'); await point(t, 1, [3, 3]); await ready(t); t.same(await t.eval(() => [__ss.G.S.sd, __ss.G.S.P.map(p => Math.sign(p.x))]), [[1, -1], [1, 1, -1, -1]], 'sides and where all four stand after seven points');
    },
    'drawing a doubles match does not change it': async t => {
      const [plain, drawn] = await t.eval(() => [false, true].map(draw => [3, 4, 5].map(seed => {
        const D = SSDuo, S = D.newMatch({ chars: SSCore.CHARS.slice(0, 4), to: 7, bots: ['normal', 'normal', 'normal', 'normal'], seed });
        for (let n = 0; !S.over && n < 200000; n++) { S.ev.length = 0; D.step(S, null); if (draw && S.phase === 'rally') { D.predict(S); D.aid(S, 0); } }
        return S.score.join('–') + ' after ' + S.t.toFixed(2) + ' s';
      })));
      t.same(drawn, plain, 'three doubles matches between bots, with the landing help asked for after every step');
    },
  },
  online: {
    stays: 60000,   // a match waits 45 seconds for a player whose page went away
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden, 15000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + (__ss.N.opp ? 1 : 0),
    then: async (a, b, both) => {
      await a.press('#lobGo'); const on = () => __ss.G.mode === 'play' && __ss.G.cfg.mode === 'online' && !(__ss.G.intro > 0) && __ss.G.S.phase === 'serve'; a.need(await both(15000, async () => await a.eval(on) && await b.eval(on)), 'the match did not start in both windows');
      const x = t => t.eval(() => __ss.G.S.P[1].x), x0 = await x(b); await b.page.keyboard.down('d'); await both(300); await b.page.keyboard.up('d'); await both(800); const [p, q] = [await x(a), await x(b)]; a.check(q > x0 + 0.4, `the guest ran right: from ${x0.toFixed(2)} to ${q.toFixed(2)}`); a.check(Math.abs(p - q) < 0.15, `the guest stands at ${q.toFixed(2)}, for the host at ${p.toFixed(2)}`);
      const s = await a.eval(() => __ss.G.S.server), [one, key] = s ? [b, '/'] : [a, ' ']; await one.page.keyboard.down(key); await both(550); await one.page.keyboard.up(key); await both(2500); const sc = t => t.eval(() => __ss.G.S.score.join()); a.same([await sc(a), await sc(b)], s ? ['0,1', '0,1'] : ['1,0', '1,0'], 'the score in both windows after a serve nobody touched');
    },
  },
  breaks: [
    { name: 'long balls are in', find: "else point(S, 1 - S.lastHit, 'out');\n      b.vy", put: "else point(S, S.lastHit, 'out');\n      b.vy", test: 'a serve that lands in is a point, a long one is theirs' },
    { name: 'touches are not counted', find: "if (S.touch > 3) { ev(S, 'four'", put: "if (false) { ev(S, 'four'", test: 'a fourth touch gives the point away' },
    { name: 'one point ahead is enough', find: 'if (a >= S.to && a - bb >= 2) {\n      S.sets[w]++; S.done', put: 'if (a >= S.to) {\n      S.sets[w]++; S.done', test: 'the game has to be won by two, and the record is kept' },
    { name: 'nobody changes ends', find: 'S.sd = [S.sd[1], S.sd[0]];', put: '', test: 'the teams change ends every seven points' },
    { name: 'the landing help decides whose ball it is', find: "if (S.phase !== 'rally' || S.brK !== S.ball.hid + ':' + S.netN) return null;", put: "if (S.phase !== 'rally') return null; brain(S);", test: 'drawing a doubles match does not change it' },
    { name: 'the pause does not stop the match', find: "(G.online && (G.mode === 'pause' || G.mode === 'help')));", put: "G.mode === 'pause');" },
  ],
};
