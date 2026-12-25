// Glidepuck: air hockey
const start = async (t, how) => { await t.press(how); await t.needs(() => __gp.G.mode === 'play' && !(__gp.G.intro > 0) && __gp.G.S.phase === 'live', 8000, 'the puck was never dropped'); };
// the puck here, this fast; the other player's mallet out of the way. Player 1 defends y = 1
const puck = (t, x, y, vx = 0, vy = 0) => t.eval(([x, y, vx, vy]) => { const S = __gp.G.S, [a, b] = S.P; Object.assign(S.puck, { x, y, vx, vy }); a.x = 0; a.y = 0.8; b.x = 0.4; b.y = -0.8; a.vx = a.vy = b.vx = b.vy = 0; S.stallT = 0; S.warned = false; S.side = Math.sign(y); }, [x, y, vx, vy]);
const score = t => t.eval(() => [+document.querySelector('#scA').textContent, +document.querySelector('#scB').textContent]);
// one goal away from the end, and the puck on its way in
const last = async (t, won) => { await t.eval(won => { const S = __gp.G.S; S.score[won ? 0 : 1] = S.to - 1; S.score[won ? 1 : 0] = 2; }, won); await puck(t, 0, won ? -0.93 : 0.93, 0, won ? -3 : 3); if (!won) await t.eval(() => { __gp.G.S.P[0].x = 0.4; }); await t.needs(() => __gp.G.S.over, 1500, 'the last goal did not end the game'); await t.needs(() => !document.querySelector('#over').hidden, 12000, 'no results after the last goal'); };

export default {
  ready: () => window.__gp,
  start: t => start(t, '#botPlay'),
  playing: () => __gp.G.mode === 'play' && !__gp.G.demo,
  now: () => { const S = __gp.G.S; return [S.t.toFixed(2), S.P[0].x.toFixed(3), S.P[0].y.toFixed(3)]; },
  play: async t => { if (t.touch) { const [x, y] = await t.eval(() => [__gp.SX(0, 0.8), __gp.SY(0, 0.8)]); await t.drag(x, y, x + 40, y - 90, 700); await t.drag(x + 40, y - 90, x - 60, y - 60, 700); } else { await t.key('d', 300); await t.key('w', 200); await t.key('a', 300); const [x, y] = await t.mid('#cv'); await t.page.mouse.move(x - 200, y); await t.run(400); } },
  pause: t => t.press('#pauseBtn'), paused: () => __gp.G.mode === 'pause', resume: t => t.press('#resumeBtn'),
  more: t => t.run(700),
  restart: async t => { await t.needs(() => __gp.G.S.phase === 'live', 4000, 'no puck on the table'); await last(t, true); await t.fits('the results'); await t.press('#againBtn'); },
  fresh: () => __gp.G.S.score.join() === '0,0' && __gp.G.S.t < 2,
  saves: ['glidepuck:save'], saved: () => JSON.parse(localStorage['glidepuck:save']),

  rules: {
    'a puck in the slot is a goal, and the other player gets it': async t => {
      await start(t, '#twoPlay'); await puck(t, 0, 0.5); await t.key('d', 250); await t.needs(() => __gp.G.S.phase === 'goal', 2500, 'a shot straight at an open slot was no goal'); await t.run(50);
      t.same(await score(t), [1, 0], 'the score'); await t.needs(() => __gp.G.S.phase === 'live', 3000, 'the puck never came back'); t.check(await t.eval(() => __gp.G.S.puck.y < -0.2 && Math.abs(__gp.G.S.puck.vy) < 0.1), 'the puck was not put down in front of the one who let it in');
    },
    'beside the slot it comes back off the rail': async t => { await start(t, '#twoPlay'); await puck(t, 0.3, -0.7, 0, -2); await t.eval(() => { __gp.G.S.P[1].x = -0.4; }); await t.run(400); const [y, vy] = await t.eval(() => [__gp.G.S.puck.y, __gp.G.S.puck.vy]); t.same(await score(t), [0, 0], 'the score'); t.check(vy > 0.8 && y > -0.96, `after the rail the puck is at ${y.toFixed(2)}, going ${vy.toFixed(2)}`); },
    'seven seconds on one side and the other player gets it': async t => { await start(t, '#twoPlay'); await puck(t, 0.3, 0.3); await t.run(6700); t.check(await t.eval(() => __gp.G.S.puck.y > 0), 'the puck was taken away too soon'); await t.run(600); t.check(await t.eval(() => __gp.G.S.puck.y < 0), 'nobody touched the puck for 7.3 seconds and it is still there'); t.same(await score(t), [0, 0], 'the score'); },
    'seven goals win, and the record is kept': async t => {
      await start(t, '#botPlay'); t.same(await t.eval(() => __gp.G.S.to), 7, 'goals to win'); await last(t, true); t.same([await t.text('#winT'), await t.text('.final')], ['You win!', '7–2'], 'the results after a win');
      await t.press('#againBtn'); await t.needs(() => !(__gp.G.intro > 0) && __gp.G.S.phase === 'live', 6000, 'the rematch did not start'); await last(t, false); t.same(await t.text('.final'), '2–7', 'the results after a loss'); await t.load(true);
      t.same(await t.eval(() => { const s = JSON.parse(localStorage['glidepuck:save']); return s.rec[s.lvl]; }), [1, 1], 'the record after a win and a loss, once the game is opened again'); t.check(/1\D+1/.test(await t.text('#botRec')), 'the menu shows the record as “' + await t.text('#botRec') + '”');
    },
    'beating a rival on the ladder opens the next': async t => { await start(t, '#ladPlay'); const a = await t.eval(() => __gp.G.cfg.rival); await last(t, true); await t.load(true); await start(t, '#ladPlay'); t.same(await t.eval(a => __gp.R.RIVALS.indexOf(__gp.G.cfg.rival) - __gp.R.RIVALS.indexOf(a), a), 1, 'steps up the ladder after one win, once the game is opened again'); },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __gp.ON.on, 15000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => __gp.Net.list().length,
    then: async (a, b, both) => {
      const on = () => __gp.G.cfg && __gp.G.cfg.mode === 'online' && __gp.G.mode === 'play' && !(__gp.G.intro > 0) && __gp.G.S.phase === 'live'; a.need(await both(15000, async () => await a.eval(on) && await b.eval(on)), 'two in the room, but the match did not start');
      await b.page.keyboard.down('w'); await both(300); await b.page.keyboard.up('w'); await both(600); const [p, q] = [await a.eval(() => [__gp.G.S.P[1].x, __gp.G.S.P[1].y]), await b.eval(() => [__gp.G.S.P[1].x, __gp.G.S.P[1].y])];
      a.check(Math.abs(p[0] - q[0]) + Math.abs(p[1] - q[1]) < 0.05, `the guest’s mallet is at ${q.map(v => v.toFixed(2))} and the host sees it at ${p.map(v => v.toFixed(2))}`); a.check(Math.abs(q[0]) > 0.1, 'the guest’s mallet did not move');
      await a.eval(() => { const S = __gp.G.S; S.P[1].x = 0.4; Object.assign(S.puck, { x: 0, y: 0.93, vx: 0, vy: 3 }); S.P[0].x = 0.4; }); await both(1500); const s = t => t.eval(() => __gp.G.S.score.join()); a.same([await s(a), await s(b)], ['0,1', '0,1'], 'the score in both windows after the guest scored');
    },
  },
  breaks: [
    { name: 'goals count for the one who let them in', find: 'goal(S, 1 - def); return;', put: 'goal(S, def); return;', test: 'a puck in the slot is a goal, and the other player gets it' },
    { name: 'the whole end is a goal', find: 'gw: 0.15,', put: 'gw: 0.45,', test: 'beside the slot it comes back off the rail' },
    { name: 'the puck may lie anywhere forever', find: 'if (S.stallT >= STALL_T) {\n        var to', put: 'if (false) {\n        var to', test: 'seven seconds on one side and the other player gets it' },
    { name: 'losses are not counted', find: '} else { r[1]++; save.run = 0; }', put: '}', test: 'seven goals win, and the record is kept' },
    { name: 'the ladder is not saved', find: 'storeAs(LAD_KEY, ladder);', put: '', test: 'beating a rival on the ladder opens the next' },
    { name: 'the pause does not stop the match', find: "(net && G.mode === 'pause'));", put: "G.mode === 'pause');" },
    { name: 'the guest’s mallet is not sent', find: 'o.m = [r3(m.x), r3(m.y)];', put: 'o.m = [0, 0];', test: 'online' },
  ],
};
