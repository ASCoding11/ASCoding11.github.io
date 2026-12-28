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
    'a full match is two sets to 21 and a third to 15, and partners take turns to serve': async t => {
      const set = () => t.eval(() => { const S = __ss.G.S; return [S.sets.join('–'), S.to, S.score.join('–'), S.over]; }), next = () => t.needs(() => __ss.G.S.phase === 'serve', 15000, 'nobody came to serve'), by = [], side = [];
      await t.press('#toSeg [data-v="3"]'); await start(t, '#botPlay'); t.same(await set(), ['0–0', 21, '0–0', false], 'sets, points to win and score at the start'); await t.eval(() => { const S = __ss.G.S; S.server = 0; S.srvIx = [0, 1]; });
      for (const w of [0, 1, 0, 1, 0]) { await point(t, w); await next(); by.push(await t.eval(() => __ss.G.S.server)); side.push(w); } t.same(by, [0, 2, 1, 3, 0], `who serves (0 and 1 are one team) after points of the teams ${side}`);
      await point(t, 0, [20, 5]); t.same(await t.eval(() => __ss.G.S.over), false, 'over after one set'); await next(); t.same(await set(), ['1–0', 21, '0–0', false], 'after the first set'); await point(t, 1, [3, 20]); await next(); t.same(await set(), ['1–1', 15, '0–0', false], 'after the second set'); await point(t, 0, [14, 13]); await over(t);
      t.same([await t.text('#winT'), await t.text('.final'), (await t.text('#setL')).match(/\d+/g)], ['You win!', '2–1', ['21', '5', '3', '21', '15', '13']], 'the results'); t.same((await rec(t))[0], [1, 0], 'wins and losses');
    },
    'two at one keyboard each have their own keys, against each other and as partners': async t => {
      for (const [how, ids] of [['solo', [0, 1]], ['rival', [0, 2]], ['team', [0, 1]]]) {
        await t.press(`#typ2Seg [data-v=${how}]`); await start(t, '#twoPlay'); t.same(await t.eval(() => __ss.G.S.P.filter(p => !p.bot).map(p => p.i)), ids, `who is played by a person (${how})`);
        for (const [keys, i] of [['ad', 0], [['ArrowLeft', 'ArrowRight'], 1]]) {
          const at = () => t.eval(ids => ids.map(i => __ss.G.S.P[i].x), ids); await t.eval(([ids, bot]) => { const S = __ss.G.S; S.phase = 'serve'; S.server = bot; S.P.forEach(p => { p.hold = p.i === bot; }); ids.forEach(i => { S.P[i].x = S.P[i].sd * (i === bot ? 7.2 : 4); S.P[i].vx = 0; }); }, [ids, how === 'solo' ? 1 - i : how === 'team' ? 2 : 1]);
          const a = await at(); await t.key(keys[1], 250); const b = await at(); await t.key(keys[0], 500); const c = await at(); t.same([b[i] > a[i] + 0.2, c[i] < b[i] - 0.4, b[1 - i] === a[1 - i], c[1 - i] === b[1 - i]], [true, true, true, true], `${how}, player ${i + 1}: right, left, and the other stands still (${[a, b, c].map(p => p.map(x => x.toFixed(1)).join(' and '))})`);
        }
        await t.key('Escape'); await t.press('#pMenu');
      }
    },
    'aces, spikes and errors are on the results': async t => {
      await solo(t, 0); t.same(await serve(t, ' ', 550), ['1–0', 'in'], 'after a serve nobody touched'); await ready(t); t.same(await serve(t, ' ', 1300), ['1–1', 'out'], 'after a serve hit too hard'); await ready(t);
      await t.eval(() => { const S = __ss.G.S, [p, o] = S.P; S.phase = 'rally'; S.rallyT = 1; S.side = 0; S.touch = 2; S.lastHit = 0; S.lastKind = 'set'; S.lastT = S.t - 1; o.hold = o.charging = false; o.x = 1; p.x = -1.6; p.vx = 0; Object.assign(S.ball, { x: -1.3, y: 3.2, vx: 0, vy: 2, rest: false }); S.ball.hid++; }); await t.key('w', 50); await t.run(150); await t.key(' '); await t.run(50); t.same(await t.eval(() => [__ss.G.S.lastKind, __ss.G.S.ball.vx > 5]), ['spike', true], 'jumping up to a high ball at the net and hitting it'); await t.needs(() => __ss.G.S.phase === 'dead', 2000, 'the spike never came down'); t.same(await t.eval(() => [__ss.G.S.score.join('–'), __ss.G.S.why]), ['2–1', 'in'], 'after the spike'); await ready(t);
      await point(t, 0, [6, 1]); await over(t); const row = n => t.eval(n => [...document.querySelectorAll(`#boxT tr:nth-child(${n}) td`)].slice(1).map(e => +e.textContent), n); t.same([await t.text('.final'), await row(3), await row(4), await row(6), await row(7)], ['7–1', [1, 0], [1, 0], [1, 0], [1, 0]], 'the score, and both players’ spike winners, aces, spikes and errors');
    },
    'the player, level, length and beach you pick are used, and kept': async t => {
      const on = () => t.eval(() => ['typSeg', 'lvlSeg', 'toSeg', 'beachSeg'].map(id => document.querySelector(`#${id} .on`).dataset.v)), was = await on(), want = ['solo', 'hard', '15', '2']; t.check(want.every((v, i) => v !== was[i]), 'the menu starts with ' + was); for (const [i, id] of ['typSeg', 'lvlSeg', 'toSeg', 'beachSeg'].entries()) await t.press(`#${id} [data-v="${want[i]}"]`);
      await t.press('#botPlay'); await t.press('#grid button:nth-child(4)'); const name = await t.text('#grid button:nth-child(4) .nm'); await t.press('#selGo'); if (await t.seen('#helpGo')) await t.press('#helpGo'); await ready(t); t.same(await t.eval(() => { const { S, beach, cfg } = __ss.G; return [!!S.duo, S.P[1].bot.lvl, S.to, beach, cfg.beach, S.P[0].ch.n]; }), [false, 'hard', 15, 2, 2, name], 'doubles, level, points to win, beach and player in the match');
      await point(t, 0, [14, 3]); await over(t); await t.load(true); t.same([await on(), await t.eval(() => { const s = JSON.parse(localStorage['sandspike:save']); return [s.rec, s.rec2].map(r => Object.entries(r).filter(e => e[1].join() !== '0,0')); })], [want, [[['hard', [1, 0]]], []]], 'the menu and the records, once the game is opened again');
      const line = () => t.text('#botRec'); t.check(/1\D+0/.test(await line()), 'the record against this level: ' + await line()); await t.press('#lvlSeg [data-v=easy]'); t.check(!/\d/.test(await line()), 'the record against a level never played: ' + await line()); await t.press('#botPlay'); t.same(await t.text('#sn1'), name, 'the player picked, the next time');
    },
    'a harder bot plays better': async t => {
      // all played by bots, without drawing: both ways round, so that no side has an advantage
      const pts = (hard, easy) => t.eval(([hard, easy]) => { const sum = [0, 0]; for (const [C, n] of [[SSCore, 1], [SSDuo, 2]]) for (let seed = 1; seed <= 4; seed++) for (const flip of [0, 1]) { const S = C.newMatch({ chars: Array(2 * n).fill(SSCore.CHARS[0]), to: 7, bots: Array.from({ length: 2 * n }, (_, i) => ((i >= n) === !!flip ? hard : easy)), seed }); for (let k = 0; !S.over && k < 200000; k++) { S.ev.length = 0; C.step(S, null, null); } sum[0] += S.score[flip]; sum[1] += S.score[1 - flip]; } return sum; }, [hard, easy]);
      for (const [a, b] of [['expert', 'easy'], ['expert', 'normal'], ['hard', 'easy']]) { const p = await pts(a, b); t.check(p[0] > p[1] * 1.5, `sixteen matches of ${a} against ${b}: ${p.join('–')} points`); }
    },
  },
  online: {
    stays: 60000,   // a match waits 45 seconds for a player whose page went away
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden, 15000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + (__ss.N.opp ? 1 : 0),
    then: async (a, b, both) => {
      await a.press('#lobGo'); const on = () => __ss.G.mode === 'play' && __ss.G.cfg.mode === 'online' && !(__ss.G.intro > 0) && __ss.G.S.phase === 'serve'; a.need(await both(15000, async () => await a.eval(on) && await b.eval(on)), 'the match did not start in both windows');
      const x = t => t.eval(() => __ss.G.S.P[1].x), runs = async () => { const x0 = await x(b); await b.page.keyboard.down('d'); await both(300); await b.page.keyboard.up('d'); await both(800); const [p, q] = [await x(a), await x(b)]; a.check(q > x0 + 0.4, `the guest ran right: from ${x0.toFixed(2)} to ${q.toFixed(2)}`); a.check(Math.abs(p - q) < 0.15, `the guest stands at ${q.toFixed(2)}, for the host at ${p.toFixed(2)}`); }; await runs();
      const s = await a.eval(() => __ss.G.S.server), [one, key] = s ? [b, '/'] : [a, ' ']; await one.page.keyboard.down(key); await both(550); await one.page.keyboard.up(key); await both(2500); const sc = t => t.eval(() => __ss.G.S.score.join()); a.same([await sc(a), await sc(b)], s ? ['0,1', '0,1'] : ['1,0', '1,0'], 'the score in both windows after a serve nobody touched');
      // the guest's page is opened again and is back in the room after eight seconds: the same match, with its score, and the guest can play on
      const match = t => t.eval(() => [__ss.N.mid, __ss.G.S.score.join()]), was = await match(a); await b.load(true); await a.run(8000); await b.run(await a.eval(() => __clk.now) - await b.eval(() => __clk.now)); await b.page.fill('#room', 'testroom'); await b.press('#joinRoom');
      await both(15000, async () => await b.eval(on) && await a.eval(on)); await both(1500); a.same([await match(a), await match(b)], [was, was], 'match and score in both windows after the guest opened the page again'); await runs();
    },
  },
  breaks: [
    { name: 'long balls are in', find: "else point(S, 1 - S.lastHit, 'out');\n      b.vy", put: "else point(S, S.lastHit, 'out');\n      b.vy", test: 'a serve that lands in is a point, a long one is theirs' },
    { name: 'touches are not counted', find: "if (S.touch > 3) { ev(S, 'four'", put: "if (false) { ev(S, 'four'", test: 'a fourth touch gives the point away' },
    { name: 'one point ahead is enough', find: 'if (a >= S.to && a - bb >= 2) {\n      S.sets[w]++; S.done', put: 'if (a >= S.to) {\n      S.sets[w]++; S.done', test: 'the game has to be won by two, and the record is kept' },
    { name: 'nobody changes ends', find: 'S.sd = [S.sd[1], S.sd[0]];', put: '', test: 'the teams change ends every seven points' },
    { name: 'the landing help decides whose ball it is', find: "if (S.phase !== 'rally' || S.brK !== S.ball.hid + ':' + S.netN) return null;", put: "if (S.phase !== 'rally') return null; brain(S);", test: 'drawing a doubles match does not change it' },
    { name: 'one set is enough', find: 'if (S.sets[w] * 2 > S.best) { S.over = true; S.winner = w; }', put: 'if (S.sets[w]) { S.over = true; S.winner = w; }', test: 'a full match is two sets to 21 and a third to 15, and partners take turns to serve' },
    { name: 'the third set goes to 21', find: 'S.to = S.setN === 3 ? 15 : 21;\n      var f', put: 'S.to = 21;\n      var f', test: 'a full match is two sets to 21 and a third to 15, and partners take turns to serve' },
    { name: 'the same partner always serves', find: 'if (w !== st) S.srvIx[w] ^= 1;', put: '', test: 'a full match is two sets to 21 and a third to 15, and partners take turns to serve' },
    { name: 'both halves of the keyboard move both players', find: "if (G.cfg.mode === '2p') I = seatIn(seatOf(pi));\n  else {", put: '{', test: 'two at one keyboard each have their own keys, against each other and as partners' },
    { name: 'against each other in doubles, one half of the keyboard moves both', find: 'G.cfg.rival ? i >> 1 : i & 1', put: 'false ? i >> 1 : i & 1', test: 'two at one keyboard each have their own keys, against each other and as partners' },
    { name: 'spike winners are not counted', find: "if (S.lastKind === 'spike' || S.lastKind === 'drive') P[w].kills++;", put: "if (S.lastKind === 'drive') P[w].kills++;", test: 'aces, spikes and errors are on the results' },
    { name: 'the beach is not used', find: 'to: save.to, beach: save.beach, c: c,', put: 'to: save.to, beach: 0, c: c,', test: 'the player, level, length and beach you pick are used, and kept' },
    { name: 'every record goes to one level', find: '(S.duo ? save.rec2 : save.rec)[cfg.lvl]', put: '(S.duo ? save.rec2 : save.rec).normal', test: 'the player, level, length and beach you pick are used, and kept' },
    { name: 'your player is not remembered', find: 'save.c1 = c[0];', put: '', test: 'the player, level, length and beach you pick are used, and kept' },
    { name: 'Expert is as slow as Easy', find: 'expert: { react: 0.17, err: 0.15, spd: 1.0,  whiff: 0, ', put: 'expert: { react: 0.6, err: 1.2, spd: 0.7,  whiff: 0.2, ', test: 'a harder bot plays better' },
    { name: 'the match does not wait for a guest who comes back', find: 'WAIT_MS = 45000, OUT_MS', put: 'WAIT_MS = 2000, OUT_MS', test: 'online' },
    { name: 'the pause does not stop the match', find: "(G.online && (G.mode === 'pause' || G.mode === 'help')));", put: "G.mode === 'pause');" },
  ],
};
