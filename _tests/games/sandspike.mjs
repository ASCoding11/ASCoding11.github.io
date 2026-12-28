// Sandspike: beach volleyball
import { onlineTest } from '../lib/online.mjs';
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
// a rally in our half with the ball here (one against one: [x, y]; doubles: [x, y, z]), touched this many times, last by player `by`; players: [i, { where they are }]
const rally = (t, ball, touch, by, players) => t.eval(([ball, touch, by, players]) => { const S = __ss.G.S; Object.assign(S, { phase: 'rally', rallyT: 1, side: 0, touch, lastHit: by, lastKind: 'bump', lastT: S.t - 0.3 }); S.P.forEach(p => { Object.assign(p, { hold: false, charging: false, vx: 0, vy: 0, y: 0, gr: true, st: 'ok', swT: 0, swCd: 0 }); }); for (const [i, o] of players) Object.assign(S.P[i], o); Object.assign(S.ball, { x: ball[0], y: ball[1], vx: 0, vy: 0, rest: false }, S.duo ? { z: ball[2], vz: 0, top: 0, fl: 0 } : {}); S.ball.hid++; }, [ball, touch, by, players]);
// where the ball will come down
const lands = t => t.eval(() => { const { S } = __ss.G, p = (S.duo ? SSDuo : SSCore).predict(S); return p[p.length - 1][1]; });
const ROOM = {
  stays: 60000,   // a match waits 45 seconds for a player whose page went away
  join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden, 15000, 'could not get into the room: ' + await t.text('#netMsg')); },
  players: () => 1 + (__ss.N.opp ? 1 : 0),
};
const NET = 'online, both play the match the host picked with the players they picked, and a rematch or leaving takes both along';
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
    'the direction you hold decides the shot, and a soft serve does not get over': async t => {
      await solo(t, 0); const shot = async (dir, air) => { await rally(t, air ? [-1, 3.35] : [-3, 1.6], 1, 0, [[0, air ? { x: -1, y: 0.95, gr: false } : { x: -3 }], [1, { x: 6 }]]); if (dir) await t.page.keyboard.down(dir); await t.key(' '); if (dir) await t.page.keyboard.up(dir); t.same(await t.eval(() => __ss.G.S.touch), 2, `touches after a hit ${air ? 'in the air' : 'on the sand'} holding ${dir || 'nothing'}`); return [await lands(t), await t.eval(() => Math.abs(__ss.G.S.ball.vx))]; }, f = v => v.toFixed(1);
      const [bump, over, set] = [(await shot(''))[0], (await shot('d'))[0], (await shot('a'))[0]]; t.check(over > 2, `a ball hit from the sand with the key toward the net lands at ${f(over)}`); t.check(bump < -0.5 && set < -0.5 && bump > set + 0.4, `from the sand at -3: with no key it lands at ${f(bump)}, near the net, with the key away from it at ${f(set)}, close to us`);
      const deep = await shot('', true), sharp = await shot('d', true), tip = await shot('a', true); t.check(sharp[0] > 0.5 && deep[0] > sharp[0] + 1.2, `a spike lands at ${f(deep[0])}, with the key toward the net at ${f(sharp[0])}`); t.check(tip[0] > 0.3 && tip[1] < deep[1] / 2, `with the key away from the net the ball goes ${f(tip[1])} fast and lands at ${f(tip[0])}, a spike goes ${f(deep[1])}`);
      await t.key('Escape'); await t.press('#pRestart'); await ready(t); await t.eval(() => { const S = __ss.G.S; S.server = 0; S.P.forEach((p, i) => { p.hold = !i; p.x = p.sd * (i ? 4.4 : 7.2); }); }); await t.run(400); t.same(await serve(t, ' ', 80), ['0–1', 'own'], 'the score and why, after a serve that was hardly powered');
    },
    'in doubles nobody plays the ball twice in a row, and the third touch goes over the net': async t => {
      await t.press('#typ2Seg [data-v=team]'); await start(t, '#twoPlay'); const put = (touch, by) => rally(t, [-3, 1.9, 0], touch, by, [[0, { x: -3.2, z: -0.1, zt: -0.1 }], [1, { x: -2.8, z: 0.1, zt: 0.1 }], [2, { x: 7, z: -2 }], [3, { x: 7, z: 2 }]]), now = () => t.eval(() => { const S = __ss.G.S; return [S.touch, S.lastHit, document.querySelectorAll('#tcA .on').length]; });
      await put(1, 0); await t.key(' '); t.same(await now(), [1, 0, 1], 'touches, who had the last one and the touches shown, after the first player hits at its own ball'); await t.key('/'); t.same(await now(), [2, 1, 2], 'after its partner hits at it'); const set = await lands(t); t.check(set < 0, `the partner’s ball, the second touch, comes down at ${set.toFixed(1)}`);
      await put(2, 1); await t.key('/'); t.same(await now(), [2, 1, 2], 'after the partner hits at its own ball'); await t.key(' '); t.same(await now(), [3, 0, 3], 'after the first player hits at it'); const third = await lands(t); t.check(third > 0.5, `the third touch comes down at ${third.toFixed(1)}`);
    },
    'the coach, Auto-run and Switch ends do what their switches say, and are kept': async t => {
      const boxes = () => t.eval(() => ['coachSw', 'aidSw', 'autoSw', 'endsSw'].map(id => document.querySelector('#' + id).checked)), runs = async () => { await rally(t, [-5.6, 5, 0], 1, 1, [[0, { x: -3, z: 0, zt: 0 }], [1, { x: -1, z: 3, zt: 3 }], [2, { x: 7 }], [3, { x: 7 }]]); await t.run(700); return t.eval(() => -3 - __ss.G.S.P[0].x); }, ends = async () => { await ready(t); await point(t, 1, [3, 3]); await ready(t); return t.eval(() => __ss.G.S.sd.join()); };
      t.same(await boxes(), [true, true, false, true], 'coach, marks, Auto-run and Switch ends for a new player'); await start(t, '#botPlay'); t.same(await t.seen('#coach'), true, 'the coach talks in the first match'); const still = await runs(); t.check(Math.abs(still) < 0.05, `without Auto-run and with no key held we ran ${still.toFixed(2)}`); await t.key('Escape'); await t.press('#pMenu');
      for (const id of ['aidSw', 'autoSw', 'endsSw']) await t.press('#' + id); await t.load(true); t.same(await boxes(), [true, false, true, false], 'the switches after pressing the last three, once the game is opened again'); await start(t, '#botPlay'); const run = await runs(); t.check(run > 0.8, `with Auto-run and with no key held we ran ${run.toFixed(2)} toward a ball 2.6 behind us`); await point(t, 0, [0, 0]); t.same(await ends(), '-1,1', 'sides after seven points without Switch ends');
      await point(t, 0, [6, 4]); await over(t); await t.press('#oMenu'); t.same(await boxes(), [false, false, true, false], 'the switches after a full match: the coach has gone'); await start(t, '#botPlay'); await t.run(300); t.same(await t.seen('#coach'), false, 'the coach talks in the second match');
    },
    'wins in a row are on the results, for doubles and one-on-one together, until a loss': async t => {
      const row = async () => { const m = (await t.text('#overNote')).split(' · ')[1]; return m ? +m.match(/\d+/)[0] : 0; }, end = async w => { await ready(t); const to = await t.eval(() => __ss.G.S.to); await point(t, w, w ? [2, to - 1] : [to - 1, 2]); await over(t); return row(); };
      await start(t, '#botPlay'); t.same(await end(0), 0, 'wins in a row shown after the first win'); await t.press('#oMenu'); await t.press('#typSeg [data-v=solo]'); await start(t, '#botPlay'); t.same(await end(0), 2, 'after a win in doubles and one alone'); await t.load(true); await start(t, '#botPlay'); t.same(await end(0), 3, 'after a third, with the game opened again in between');
      for (const w of [1, 0]) { await again(t); t.same(await end(w), 0, w ? 'after a loss' : 'after a win that follows a loss'); }
    },
    [NET]: { spec: { online: { ...ROOM, then: async (a, b, both) => {
      const each = async f => [await a.eval(f), await b.eval(f)], on = () => __ss.G.mode === 'play' && __ss.G.cfg.mode === 'online' && !(__ss.G.intro > 0) && __ss.G.S.phase === 'serve', begun = async why => a.need(await both(15000, async () => (await each(on)).every(Boolean)), why), over = () => !document.querySelector('#over').hidden, sc = () => __ss.G.S.score.join();
      const pick = ['#lobTo [data-v="15"]', '#lobBeach [data-v="2"]', '#lobPick button:nth-child(4)']; for (const p of pick) await a.press(p); await b.press('#lobPick button:nth-child(3)'); await both(1500); const names = [await a.text(pick[2]), await b.text('#lobPick button:nth-child(3)')]; await a.press('#lobGo'); await begun('the match did not start in both windows'); const got = [15, 2, ...names]; a.same(await each(() => { const G = __ss.G; return [G.S.to, G.beach, ...G.S.P.map(p => p.ch.n)]; }), [got, got], 'points to win, beach and the two players in both windows');
      await falls(a, 0, [14, 3]); a.need(await both(9000, async () => (await each(over)).every(Boolean)), 'no results in both windows after the last point'); await both(500); a.same(await each(() => [document.querySelector('#fA').textContent, document.querySelector('#fB').textContent]), [['15', '3'], ['15', '3']], 'the score on the results of both'); await both(4000, async () => !(await a.seen('#toast'))); a.same(await a.seen('#toast'), false, 'a message for the host before the guest asks for anything');
      const mid = () => __ss.N.mid, was = await a.eval(mid); await b.press('#againBtn'); a.check(await both(2500, () => a.seen('#toast')), 'the guest asked for a rematch, and the host is not told'); a.same(await each(over), [true, true], 'the results are still there: only the host starts the rematch'); await a.press('#againBtn'); await both(1000); await begun('no rematch in both windows'); a.same([await each(sc), (await each(mid)).map(m => m !== was)], [['0,0', '0,0'], [true, true]], 'the score in both windows after the rematch, and whether it is a new match');
      await b.press('#pauseBtn'); await b.press('#pMenu'); a.need(await both(3000, () => a.seen('#lobby')), 'the guest left the match, and the host is still in it'); a.same([await b.seen('#menu'), await a.eval(() => document.querySelector('#lobGo').disabled)], [true, true], 'the guest is at the menu, and the host can’t start a match alone');
    } } }, test: onlineTest },
  },
  online: {
    ...ROOM,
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
    { name: 'the key toward the net does nothing on the sand', find: '} else if (tw) {                                  // a bump over the net', put: '} else if (false) {                                  // a bump over the net', test: 'the direction you hold decides the shot, and a soft serve does not get over' },
    { name: 'the key toward the net does nothing in the air', find: 'var sharp = !!tw,', put: 'var sharp = false,', test: 'the direction you hold decides the shot, and a soft serve does not get over' },
    { name: 'no soft tip', find: 'if (bk) {                                       // a soft tip just over the net', put: 'if (false) {                                       // a soft tip just over the net', test: 'the direction you hold decides the shot, and a soft serve does not get over' },
    { name: 'the softest serve gets over', find: 'var b = S.ball, o = -p.sd, jump = !p.gr, pw = p.chg, ch = p.ch.st;', put: 'var b = S.ball, o = -p.sd, jump = !p.gr, pw = Math.max(0.5, p.chg), ch = p.ch.st;', test: 'the direction you hold decides the shot, and a soft serve does not get over' },
    { name: 'a player may play the ball twice in a row', find: 'return S.lastHit !== p.i || S.lastKind === \'block\';', put: 'return true;', test: 'in doubles nobody plays the ball twice in a row, and the third touch goes over the net' },
    { name: 'the third touch stays on our side', find: '} else if (tw || n === 3) {', put: '} else if (tw) {', test: 'in doubles nobody plays the ball twice in a row, and the third touch goes over the net' },
    { name: 'Auto-run does nothing', find: 'auto: bots.map(function (b) { return !b && !!cfg.auto; })', put: 'auto: []', test: 'the coach, Auto-run and Switch ends do what their switches say, and are kept' },
    { name: 'Switch ends can’t be switched off', find: 'cfg.ends = !!save.ends;', put: 'cfg.ends = true;', test: 'the coach, Auto-run and Switch ends do what their switches say, and are kept' },
    { name: 'the coach never goes', find: 'if (save.coach) { save.coach = 0;', put: 'if (false) { save.coach = 0;', test: 'the coach, Auto-run and Switch ends do what their switches say, and are kept' },
    { name: 'the switches are not kept', find: 'save[q[1]] = el.checked ? 1 : 0; store();', put: 'save[q[1]] = el.checked ? 1 : 0;', test: 'the coach, Auto-run and Switch ends do what their switches say, and are kept' },
    { name: 'a loss does not end the row of wins', find: 'r[1]++; save.streak = 0;', put: 'r[1]++;', test: 'wins in a row are on the results, for doubles and one-on-one together, until a loss' },
    { name: 'one-on-one starts a new row', find: 'r[0]++; save.streak++;', put: 'r[0]++; save.streak = S.duo ? save.streak + 1 : 1;', test: 'wins in a row are on the results, for doubles and one-on-one together, until a loss' },
    { name: 'the guest plays on the beach of its own menu', find: 'beach: clamp(hs.bch | 0, 0, 2), c: c, lvl: null', put: 'beach: save.beach, c: c, lvl: null', test: NET },
    { name: 'nobody hears that the guest wants a rematch', find: 'else if (e.type === \'rm\' && N.amHost && G.mode === \'over\')', put: 'else if (false)', test: NET },
    { name: 'Rematch does nothing online', find: 'if (N.amHost) hostStart();', put: 'if (N.amHost) return;', test: NET },
    { name: 'the guest’s player is not the one it picked', find: 'c: [save.c1, N.opp.ch]', put: 'c: [save.c1, 0]', test: NET },
    { name: 'leaving looks like a lost connection', find: 'if (v.bye) { delete N.others[uid]; if (G.online && uid === N.mate)', put: 'if (v.bye) { delete N.others[uid]; if (false)', test: NET },
    { name: 'the match does not wait for a guest who comes back', find: 'WAIT_MS = 45000, OUT_MS', put: 'WAIT_MS = 2000, OUT_MS', test: 'online' },
    { name: 'the pause does not stop the match', find: "(G.online && (G.mode === 'pause' || G.mode === 'help')));", put: "G.mode === 'pause');" },
  ],
};
