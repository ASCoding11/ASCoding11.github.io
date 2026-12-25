// Lokop (lunge-line)
const start = async (t, how) => { await t.press(how); await t.needs(() => __ll.G.running && __ll.G.S && __ll.G.S.t > 5, 6000, 'the duel did not start'); };
// nobody plays for the other side any more (without a bot it would take our keys: it gets the second player's), and both stand still
const calm = async t => { await t.eval(() => { __ll.G.bots = [null, null]; __ll.G.ctrl[1] = 'p2'; }); await t.run(300); await t.needs(() => __ll.G.S.p.every(p => p.s === __ll.C.ST.IDLE), 4000, 'they never stood still'); };
// two fencers this far apart in the middle stage, swords at these heights (0 low, 1 middle, 2 high); against the bot, it stands still
const face = async (t, gap, h0, h1) => { await calm(t); await t.eval(([gap, h0, h1]) => { const { G } = __ll, [a, b] = G.S.p, m = (G.w.st[G.S.room].x0 + G.w.st[G.S.room].x1) / 2; a.x = m - gap / 2; b.x = m + gap / 2; a.vx = b.vx = 0; a.f = 1; b.f = -1; a.h = h0; b.h = h1; }, [gap, h0, h1]); };
// the last stage on the right, a step from the pit where player 1 wins; who has the run: 0, 1 or nobody (-1)
const atPit = async (t, adv) => { await calm(t); await t.eval(adv => { const { G } = __ll, S = G.S, [a, b] = S.p, x = G.w.goal[0].x0; G.bots = [null, null]; S.room = S.N - 1; S.adv = adv; a.x = x - 40; a.f = 1; b.x = x - 300; b.f = 1; a.vx = b.vx = 0; S.cam = G.w.st[S.room].x1 - 320; S.cv = S.la = 0; }, adv); };
const p = (t, i) => t.eval(i => { const { G } = __ll, a = G.S.p[i]; return { x: a.x, dead: a.s === __ll.C.ST.DEAD, kills: a.kills, deaths: a.deaths, adv: G.S.adv, win: G.S.win, room: G.S.room }; }, i);
const over = t => t.needs(() => !document.querySelector('#over').hidden, 8000, 'no results after the drop into the pit');

export default {
  ready: () => window.__ll,
  start: t => start(t, '#mBot'),
  playing: () => __ll.G.running && !__ll.G.paused && !__ll.G.ended && document.querySelector('#pause').hidden,
  now: () => [__ll.G.S.t, ...__ll.G.S.p.map(p => Math.round(p.x))],
  play: async t => {
    if (t.touch) { const [x, y] = await t.mid('[data-b=R]'); await t.drag(x, y, x, y + 3, 700); for (const b of ['J', 'A', 'U', 'D', 'A']) { await t.press(`[data-b=${b}]`); await t.run(250); } } else { await t.key('d', 700); for (const k of ['f', 'g', 'w', 's', 'g']) { await t.key(k); await t.run(250); } }
  },
  pause: t => t.press('#pauseBtn'), paused: () => __ll.G.paused && !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.run(700),
  restart: async t => { await atPit(t, 0); if (t.touch) { const [x, y] = await t.mid('[data-b=R]'); await t.drag(x, y, x, y + 3, 700); } else await t.key('d', 700); await over(t); await t.fits('the results'); await t.press('#again'); await t.run(300); },
  fresh: () => __ll.G.S.t < 60 && __ll.G.S.adv === -1 && __ll.G.S.p.every(p => p.kills === 0 && p.deaths === 0),
  saves: ['lungeline:bot', 'lungeline:name'], saved: () => ['wins', 'kills', 'streak', 'name'].map(k => localStorage['lungeline:' + k]),

  rules: {
    'one touch wins the duel and the run, and it counts': async t => {
      await start(t, '#mBot'); await face(t, 62, 1, 2); await t.key('g'); await t.run(900); const [a, b] = [await p(t, 0), await p(t, 1)];
      t.same([a.kills, b.deaths, a.adv], [1, 1, 0], 'touches, deaths and who has the run after one thrust under a high sword');
      await t.needs(() => __ll.G.S.p[1].s !== __ll.C.ST.DEAD, 3000, 'the one who was touched never came back'); const [c, d] = [await p(t, 0), await p(t, 1)]; t.check(d.x > c.x + 150, `they came back at ${Math.round(d.x - c.x)} from the runner, not well in front`);
      await atPit(t, 0); await t.key('d', 700); await over(t); await t.load(true); t.same([await t.text('#sKills'), await t.text('#sStreak')], ['1', '1'], 'touches and best streak on the menu after opening the game again');
    },
    'a sword held at the same height stops a thrust': async t => {
      await start(t, '#mLocal'); await face(t, 62, 1, 1); await t.key('g'); await t.run(700); t.same([(await p(t, 0)).kills, (await p(t, 1)).deaths, (await p(t, 0)).adv], [0, 0, -1], 'touches, deaths and who has the run after a thrust into a sword at the same height');
      await face(t, 62, 0, 1); await t.key('g'); await t.run(700); t.same((await p(t, 0)).kills, 1, 'touches after a thrust below it');
    },
    'only the one with the run gets into the next stage': async t => {
      await start(t, '#mLocal'); const edge = (adv) => t.eval(adv => { const { G } = __ll, S = G.S, x = G.w.st[S.room].x1; S.adv = adv; S.p[0].x = x - 40; S.p[1].x = x - 300; S.p[0].vx = 0; S.cam = x - 320; }, adv);
      const r = (await p(t, 0)).room; await edge(-1); await t.key('d', 700); t.same((await p(t, 0)).room, r, 'the stage after running at its end without the run'); await edge(0); await t.key('d', 700); t.same((await p(t, 0)).room, r + 1, 'the stage after running at its end with the run');
    },
    'the pit at the end wins with the run, and only then': async t => {
      await start(t, '#mLocal'); await atPit(t, 1); await t.key('d', 500); await t.run(600); const a = await p(t, 0); t.same([a.win, a.deaths], [-1, 1], 'winner and deaths after dropping into the pit when the other one has the run');
      await t.needs(() => __ll.G.S.p[0].s !== __ll.C.ST.DEAD, 3000, 'the one who fell never came back'); await atPit(t, 0); await t.key('d', 700); await over(t); t.same(await t.text('#oTitle'), 'Tide wins', 'the results');
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden && __ll.Net.refs, 15000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + [...__ll.Net.others.keys()].filter(k => __ll.Net.live(k)).length,
    then: async (a, b, both) => {
      await a.press('#ready'); await b.press('#ready'); const on = () => __ll.G.mode === 'online' && __ll.G.S && __ll.G.S.t > 30; a.need(await both(15000, async () => await a.eval(on) && await b.eval(on)), 'both are ready, but the duel did not start');
      const at = t => t.eval(() => __ll.G.S.p.map(p => Math.round(p.x))), x0 = await at(a); await a.page.keyboard.down('d'); await both(500); await a.page.keyboard.up('d'); await both(1500); const [p, q] = [await at(a), await at(b)];
      a.check(p[0] > x0[0] + 40, `the first player ran right: from ${x0[0]} to ${p[0]}`); a.same(q, p, 'where both fencers stand, in the second window');
    },
  },
  breaks: [
    { name: 'touches are not saved', find: "store.set('kills', (+store.get('kills', 0) || 0) + 1);", put: '', test: 'one touch wins the duel and the run, and it counts' },
    { name: 'a touched fencer never comes back', find: 'function respawns(S, w, T) {', put: 'function respawns(S, w, T) { return;', test: 'one touch wins the duel and the run, and it counts' },
    { name: 'blades go through each other', find: 'return p.y - BAND[Math.min(2, b)];', put: 'return p.y - BAND[Math.min(2, b)] - 9 * p.i;', test: 'a sword held at the same height stops a thrust' },
    { name: 'nobody is let into the next stage', find: "const a = S.adv;\n  if (a < 0) return;", put: 'return;', test: 'only the one with the run gets into the next stage' },
    { name: 'the pit wins for anybody', find: 'alive(p) && S.adv === p.i && p.y > BASE + 18', put: 'alive(p) && p.y > BASE + 18', test: 'the pit at the end wins with the run, and only then' },
    { name: 'the pause does not stop the duel', find: 'else if (!G.paused && !G.ended) {', put: 'else if (!G.ended) {' },
    { name: 'the players never hear each other', find: 'function onRemote(o) {', put: 'function onRemote(o) { return;', test: 'online' },
  ],
};
