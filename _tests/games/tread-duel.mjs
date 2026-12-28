// Tank Duel (tread-duel)
const live = t => t.needs(() => __td.G.mode === 'play' && __td.G.S.phase === 'live', 8000, 'the round did not start');
const start = async (t, how) => { await t.press(how); if (await t.seen('#helpGo')) await t.press('#helpGo'); await live(t); };
// an empty yard with walls round it, both tanks here ([x, y, angle] in tiles), and nobody at the bot's wheel
const yard = (t, a, b, crate) => t.eval(([a, b, crate]) => { const S = __td.G.S; S.g = S.g.map((r, y) => r.map((c, x) => y % 10 && x % 16 ? '.' : '#')); if (crate) S.g[crate[1]][crate[0]] = 'x'; S.shells.length = S.mines.length = S.picks.length = 0; S.pickT = 99; S.P.forEach((p, i) => { const [x, y, ang] = i ? b : a; Object.assign(p, { x, y, a: ang, vx: 0, vy: 0, cd: 0, item: null, shield: false, bot: null }); }); }, [a, b, crate]);
const S = t => t.eval(() => { const s = __td.G.S; return { score: [...s.score], alive: s.P.map(p => p.alive), shells: s.shells.map(q => q.b), round: s.round, shield: s.P[1].shield }; });
const fire = async (t, ms = 1500) => { await t.key(' '); await t.run(ms); return S(t); };
// one round from the end, and the shot that ends it: into the other tank, or off the wall into our own
const last = async (t, won) => { await t.eval(won => { const s = __td.G.S; s.score = [s.target - 1, s.target - 1]; }, won); await yard(t, won ? [4, 5.5, 0] : [3, 5.5, Math.PI], [12, won ? 5.5 : 2.5, 0]); await fire(t); await t.needs(() => !document.querySelector('#over').hidden, 5000, 'no results after the last round'); };

export default {
  ready: () => window.__td,
  start: t => start(t, '#botPlay'),
  playing: () => __td.G.mode === 'play' && !__td.G.demo,
  now: () => { const s = __td.G.S; return [s.t.toFixed(2), ...s.P.flatMap(p => [p.x.toFixed(2), p.y.toFixed(2), p.a.toFixed(2)])]; },
  play: async t => { if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 40, y - 20, 900); await t.press('#tFire'); await t.drag(x, y, x - 20, y + 40, 600); } else { await t.key('w', 600); await t.key('d', 300); await t.key(' '); await t.key('w', 400); } await t.run(300); },
  pause: t => t.press('#pauseBtn'), paused: () => __td.G.mode === 'pause', resume: t => t.press('#resumeBtn'),
  more: t => t.run(700),
  restart: async t => { await live(t); await t.eval(() => { const s = __td.G.S; s.score = [s.target - 1, 0]; }); await yard(t, [4, 5.5, 0], [12, 5.5, 0]); if (t.touch) await t.press('#tFire'); else await t.key(' '); await t.needs(() => !document.querySelector('#over').hidden, 8000, 'no results after the last round'); await t.fits('the results'); await t.press('#againBtn'); },
  fresh: () => { const s = __td.G.S; return s.round === 1 && s.score.join() === '0,0' && s.t < 3; },
  saves: ['tread-duel:save'], saved: () => __td.save.rec,

  rules: {
    'a shell knocks a tank out, and that wins the round': async t => { await start(t, '#twoPlay'); await yard(t, [4, 5.5, 0], [12, 5.5, 0]); const s = await fire(t, 1700); t.same([s.score, s.alive], [[1, 0], [true, false]], 'the score and who is left'); await live(t); const n = await S(t); t.same([n.round, n.score, n.alive], [2, [1, 0], [true, true]], 'the next round'); },
    'a shell bounces off two walls, not three': async t => { await start(t, '#twoPlay'); await yard(t, [3, 8, -Math.PI / 2 + 0.3], [15, 2, 0]); const a = await fire(t, 4000); t.same([a.shells, a.alive], [[2], [true, true]], 'bounces of the shell in the air after 4 seconds, and the tanks'); await t.run(1500); t.same((await S(t)).shells, [], 'shells in the air after the third wall'); },
    'your own shell can come back and hit you': async t => { await start(t, '#twoPlay'); await yard(t, [3, 5.5, Math.PI], [12, 2.5, 0]); const s = await fire(t); t.same([s.score, s.alive], [[0, 1], [false, true]], 'the score and who is left after a shot straight at the wall'); },
    'a crate and a shield each stop one shell': async t => {
      await start(t, '#twoPlay'); await yard(t, [4, 5.5, 0], [12, 5.5, 0], [8, 5]); t.same((await fire(t)).alive, [true, true], 'who is left after a shot into the crate between them'); await t.eval(() => { __td.G.S.P[1].shield = true; }); const s = await fire(t); t.same([s.alive, s.shield], [[true, true], false], 'who is left after a shot into the shield, and the shield'); t.same((await fire(t)).score, [1, 0], 'the score after the next shot');
    },
    'the set number of rounds wins the match, and the record is kept': async t => {
      const what = () => t.text('#winT'), rec = () => t.eval(() => { const s = JSON.parse(localStorage['tread-duel:save']); return s.rec[s.lvl]; }); await start(t, '#botPlay'); await last(t, true); t.same(await what(), 'You win!', 'the results after winning the last round'); await t.press('#againBtn'); await live(t); await last(t, false); t.check(await what() !== 'You win!', 'we lost the last round and it says “' + await what() + '”');
      await t.load(true); t.same(await rec(), [1, 1], 'the record once the game is opened again'); t.check(/1\D+1/.test(await t.text('#botRec')), 'the menu shows the record as “' + await t.text('#botRec') + '”');
    },
  },
  online: {
    stays: 60000,   // a match waits 45 seconds for a player whose page went away
    join: async (t, room) => { await t.press('#netPlay'); await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden, 15000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + (__td.ON.opp ? 1 : 0),
    then: async (a, b, both) => {
      await a.press('#lobStart'); const on = () => __td.G.mode === 'play' && __td.G.cfg.mode === 'online' && __td.G.S.phase === 'live'; a.need(await both(15000, async () => await a.eval(on) && await b.eval(on)), 'the match did not start in both windows');
      const at = t => t.eval(() => { const p = __td.G.S.P[1]; return [p.x, p.y]; }), p0 = await at(b); await b.page.keyboard.down('w'); await both(500); await b.page.keyboard.up('w'); await both(700); const [p, q] = [await at(a), await at(b)]; a.check(Math.hypot(q[0] - p0[0], q[1] - p0[1]) > 0.5, 'the guest’s tank did not move'); a.check(Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.15, `the guest’s tank is at ${q.map(v => v.toFixed(2))}, for the host at ${p.map(v => v.toFixed(2))}`);
      await a.eval(() => { const s = __td.G.S, [me, o] = s.P; s.g = s.g.map((r, y) => r.map((c, x) => y % 10 && x % 16 ? '.' : '#')); me.a = Math.atan2(o.y - me.y, o.x - me.x); me.vx = me.vy = me.cd = 0; }); await a.page.keyboard.down(' '); await both(100); await a.page.keyboard.up(' '); const sc = t => t.eval(() => __td.G.S.score.join()); await both(4000, async () => await sc(a) !== '0,0'); await both(700); a.same([await sc(a), await sc(b)], ['1,0', '1,0'], 'the score in both windows after the host hit the guest');
    },
  },
  breaks: [
    { name: 'the round goes to the tank that was hit', find: 'var w = dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0;', put: 'var w = dead[0] && dead[1] ? -1 : dead[0] ? 0 : 1;', test: 'a shell knocks a tank out, and that wins the round' },
    { name: 'shells bounce forever', find: 'if (s.b >= MAXB) {', put: 'if (false) {', test: 'a shell bounces off two walls, not three' },
    { name: 'your own shells never hit you', find: 'if (s.o === k && s.b === 0 && s.age < GRACE) continue;', put: 'if (s.o === k) continue;', test: 'your own shell can come back and hit you' },
    { name: 'a shield never wears out', find: "if (p.shield) { p.shield = false; ev(S, 'shieldpop'", put: "if (p.shield) { ev(S, 'shieldpop'", test: 'a crate and a shield each stop one shell' },
    { name: 'the record is not saved', find: "store();\n    G.res = { won: won, first: first };", put: 'G.res = { won: won, first: first };', test: 'the set number of rounds wins the match, and the record is kept' },
    { name: 'the pause does not stop the match', find: "(G.mode === 'play' || G.mode === 'over' || G.demo || net) &&", put: "(G.mode === 'play' || G.mode === 'pause' || G.mode === 'over' || G.demo || net) &&" },
  ],
};
