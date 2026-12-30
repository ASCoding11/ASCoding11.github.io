// Greenroom (preview, admin page only)
const up = async (t) => { // paddle, stand up when it says so
  await t.page.keyboard.down('ArrowUp'); await t.needs(() => __sf.S.mode === 'paddle' && __sf.S.now, 14000, 'the wave never came close enough to stand up');
  await t.page.keyboard.up('ArrowUp'); await t.key('Space', 120); await t.needs(() => __sf.S.mode === 'ride', 3000, 'pressing Space in time did not stand the surfer up');
};
const over = (t, ms = 45000) => t.needs(() => __sf.mode === 'over', ms, 'no end screen after a wipeout');
const wipe = async (t) => { await t.page.keyboard.down('ArrowDown'); await t.needs(() => __sf.S.over, 45000, 'slowing down for ever never let the foam catch up'); await t.page.keyboard.up('ArrowDown'); await over(t); };

export default {
  ready: () => window.__sf && __sf.scr === 'title',
  start: t => t.press('#ui .go'),
  playing: () => __sf.mode === 'play' && !__sf.S.over,
  now: () => [__sf.S.t.toFixed(2), __sf.S.x.toFixed(2)],
  play: async t => { await up(t); await t.key('ArrowRight', 300); await t.key('ArrowLeft', 300); await t.run(900); },
  pause: t => t.key('Escape'), paused: () => __sf.mode === 'pause' && __sf.scr === 'pause', resume: t => t.press('#ui .go'),
  more: t => t.run(600),
  restart: async t => { await t.until(() => __sf.S.mode === 'ride', 9000); if (!(await t.eval(() => __sf.S.mode === 'ride'))) await up(t); await wipe(t); await t.fits('the end screen'); await t.press('#ui .go'); },
  fresh: () => __sf.S.T < 3 && __sf.S.score === 0,
  saves: ['greenroom:v1'], saved: () => { const s = JSON.parse(localStorage['greenroom:v1']); return [s.runs, s.best.s, Object.keys(s.done).sort()]; },

  rules: {
    'a save with a bad part in it still opens, and keeps the rest': async t => {
      // (the page that is closing must not save over the damaged save)
      const open = async o => { await t.eval(o => { localStorage['greenroom:v1'] = JSON.stringify({ v: 1, ...o }); Storage.prototype.setItem = () => {}; }, o); await t.load(true); await t.needs(() => window.__sf && __sf.scr === 'title', 15000, 'the menu did not open'); await t.press('#ui .go'); await t.needs(() => __sf.mode === 'play', 5000, 'Play did not start a wave'); await t.run(600); return t.eval(() => { const s = __sf.save; return [s.runs, s.best.s, s.best.tube, s.kit, s.done, s.day, s.set.gfx, s.set.music, s.set.calm]; }); };
      t.same(await open({ runs: 7, best: { s: 500, tube: 'x' }, kit: { r: 99, o: 'length', b: '0' }, done: 3, day: { 20260101: 40, 20260102: 'x' }, set: { gfx: 'low', music: 'x', calm: true }, told: 5, slow: 'x' }), [7, 500, 0, { r: 0, o: 0, b: 0 }, {}, { 20260101: 40 }, 'low', 0.7, true], 'waves surfed, best score, longest tube, what the surfer wears, goals, daily bests and settings');
      t.same(await open({ runs: 'x', best: [9], kit: { r: 1, o: 0, b: 0 }, done: { a: 1 }, day: [5], set: 4 }), [0, 0, 0, { r: 1, o: 0, b: 0 }, { a: 1 }, {}, 'auto', 0.7, false], 'the same with lists where there should be parts');
    },
    'standing up and touching nothing rides the wave to its end, and points come only from riding': async t => {
      await t.press('#ui .go'); await t.run(300); await up(t); await t.needs(() => __sf.S.waves === 1, 90000, 'the wave did not end, or the surfer fell with nobody touching a key');
      const [o, s, shown] = await t.eval(() => [__sf.S.over, __sf.S.score, document.querySelector('#score').textContent]); t.check(!o && s > 100, `over: ${o}, ${s} points`); await t.needs(() => __sf.S.n === 1 && !__sf.turn, 9000, 'no second wave');
    },
    'staying behind the foam ends the run, says why, and the best is kept': async t => {
      await t.press('#ui .go'); await t.run(300); await up(t); await wipe(t);
      const r = await t.eval(() => [__sf.S.why, document.querySelector('#ui h2').textContent, document.querySelector('#ui .big b').textContent, JSON.parse(localStorage['greenroom:v1'])]); t.check(r[0] === 'deep' || r[0] === 'lip', 'it ended with ' + r[0]); t.check(/foam|lip/i.test(r[1]), 'the end screen says "' + r[1] + '"'); t.same([r[3].runs, r[3].best.s], [1, +r[2].replace(/\D/g, '')], 'runs and best saved');
      await t.load(true); t.same(await t.eval(() => __sf.save.best.s), r[3].best.s, 'the best after opening the game again');
    },
    'a turn up the face and off the top scores a move': async t => {
      await t.press('#ui .go'); await t.run(300); await up(t); await t.run(900); const d = await t.eval(() => __sf.S.W.dir), climb = d > 0 ? 'ArrowRight' : 'ArrowLeft', drop = d > 0 ? 'ArrowLeft' : 'ArrowRight', a = await t.eval(() => __sf.S.score);
      await t.key(drop, 350); await t.page.keyboard.down(climb); await t.until(() => __sf.S.q > 0.75 || __sf.S.over, 4000); await t.page.keyboard.up(climb); const q = await t.eval(() => __sf.S.q); await t.key(drop, 700); await t.run(1200);
      const b = await t.eval(() => [__sf.S.score, __sf.S.over, __sf.S.best.n]); t.check(q > 0.75, `holding ${climb} only climbed to ${q.toFixed(2)} of the face`); t.check(!b[1] && b[0] > a + 100 && b[2], `from ${a} to ${b[0]} points, best move ${b[2]}, fell: ${b[1]}`);
    },
    'the dark edge and the strip are on the side the foam is on, whichever way the wave breaks': async t => {
      for (const at of [0, 1]) {
        await t.eval((n) => { __sf.testing(true); __sf.test.at = n; }, at); await t.press('#ui .go'); await t.run(300); await up(t); await t.page.keyboard.down('ArrowDown'); await t.needs(() => __sf.S.danger > 0.75, 45000, 'the foam never came close'); await t.run(50);
        const r = await t.eval(() => { const S = __sf.S, W = S.W, P = [0, 0, 0], X = (x) => { SF.point(W, S.t, x, 0.45, P); return new THREE.Vector3(-W.dir * P[1], P[2], -P[0]).project(__sf.V.cam).x; }; return [X(S.x - 3) > X(S.x + 3) ? 'right' : 'left', document.querySelector('#foam').className.split(' ')[0], document.querySelector('#rd').classList.contains('left') ? 'right' : 'left']; });
        await t.page.keyboard.up('ArrowDown'); t.same(r.slice(1), [r[0], r[0]], 'the dark edge and the end of the strip the foam is on, at place ' + at); await t.key('Escape'); await t.eval(() => __sf.home());
      }
    },
    'leaving a run through the menu keeps its score': async t => {
      await t.press('#ui .go'); await t.run(300); await up(t); await t.needs(() => __sf.S.dist > 80, 30000, 'never got 80 m'); const s = await t.eval(() => Math.round(__sf.S.score)); await t.key('Escape'); await t.eval(() => [...document.querySelectorAll('#ui button')].find((b) => b.textContent === 'Menu').click()); await t.run(200);
      const r = await t.eval(() => { const v = JSON.parse(localStorage['greenroom:v1']); return [__sf.mode, v.runs, v.best.s]; }); t.check(r[0] === 'title' && r[1] === 1 && r[2] >= s && s > 0, `left with ${s} points, then ${JSON.stringify(r)}`);
    },
    'in all six grabs the hand is on the board': async t => {
      await t.press('#ui .go'); await t.run(300); const r = await t.eval(() => {
        const f = __sf.V.surfer, v = new THREE.Vector3(), out = {}; __sf.pause();
        for (const [i, g] of ['Indy', 'Mute', 'Stalefish', 'Melon', 'Tail', 'Nose'].entries()) for (let k = 0; k < 6 && !(out[g] && out[g][1] > 9); k++) {
          const S = SF.newRun(50 + i + k * 6, { place: k % 5 }), M = {}, w = 'MuteMelonNose'.includes(g) ? 0 : 1, o = out[g] = out[g] || [0, 0]; f.reset();
          for (let n = 0; n < 3600 && !S.over && o[1] < 10; n++) { for (let j = 0; j < 2 && !S.over; j++) SF.step(S, SF.bot(S, 0.95, M)); const air = S.mode === 'air'; if (air && S.air > 0.08 && S.airT > 0.45) S.grab = g;
            f.update(S, 1 / 60, SF.where(S), { t: S.t }); if (air && S.grab === g && f.gw[w] >= 1) { o[0] = Math.max(o[0], f.J.ha[w].distanceTo(f.hand[w]) * 100); o[1]++; } }
        } return out; });
      for (const g in r) t.check(r[g][1] > 9 && r[g][0] < 1, `${g}: ${r[g][1]} pictures of it, and the hand was up to ${r[g][0].toFixed(1)} cm off the board`);
    },
    'the page is only for browsers with the preview flag': async t => { t.same(await t.eval(() => [window.SURF_PREVIEW, document.querySelector('meta[name=robots]').content]), [true, 'noindex,nofollow,noarchive'], 'the gate and the robots line'); },
  },
  breaks: [
    { name: 'the foam never catches anyone', file: 'js/core.js', find: 'if (S.lost > (reb || S.rebT > 0 ? P.GRACE * 2 : P.GRACE)) return', put: 'if (false) return', test: 'staying behind the foam ends the run, says why, and the best is kept' },
    { name: 'the best is never saved', file: 'js/game.js', find: 'b.s = Math.max(b.s, s);', put: '', test: 'staying behind the foam ends the run, says why, and the best is kept' },
    { name: 'the board is too slow for the wave', file: 'js/core.js', find: 'if (out && left < 0.8)', put: 'S.v = Math.min(S.v, S.P * 0.7); if (false)', test: 'standing up and touching nothing rides the wave to its end, and points come only from riding' },
    { name: 'the dark edge is on the wrong side', file: 'js/game.js', find: "(S.W.dir > 0 ? 'right' : 'left')", put: "(S.W.dir > 0 ? 'left' : 'right')", test: 'the dark edge and the strip are on the side the foam is on, whichever way the wave breaks' },
    { name: 'leaving a run throws its score away', file: 'js/game.js', find: "function home(to) { bank();", put: 'function home(to) {', test: 'leaving a run through the menu keeps its score' },
    { name: 'moves are worth nothing', file: 'js/core.js', find: 'S.score += pts;', put: '', test: 'a turn up the face and off the top scores a move' },
    { name: 'the back does not bend to reach the board', file: 'js/surfer.js', find: 'this.fold(s);', put: '', test: 'in all six grabs the hand is on the board' },
    { name: 'a bad part of a save is kept', file: 'js/game.js', find: 'like(j in s ? s[j] : 0, o[j])', put: 'true', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'a bad part of a save wipes the rest', file: 'js/game.js', find: 'for (const k in S0) save[k] = mend(k, o[k]);', put: 'for (const k in S0) if (o[k] != null && !like(S0[k], o[k])) throw 0; else save[k] = mend(k, o[k]);', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'the surfer in a bad save wears what is not there', file: 'js/game.js', find: 'WEAR[j] && Number.isInteger(o[j]) && WEAR[j][o[j]]', put: 'WEAR[j]', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'the surfer in a bad save wears a word', file: 'js/game.js', find: 'Number.isInteger(o[j]) && ', put: '', test: 'a save with a bad part in it still opens, and keeps the rest' },
    { name: 'open to everyone', find: 'window.SURF_PREVIEW = true;', put: 'window.SURF_PREVIEW = false;', test: 'the page is only for browsers with the preview flag' },
    { name: 'the pause does not stop the sea', file: 'js/game.js', find: "mode = 'pause'; A.hold(true);", put: 'A.hold(true);' },
  ],
};
