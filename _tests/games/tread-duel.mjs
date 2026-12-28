// Tank Duel (tread-duel)
const live = t => t.needs(() => __td.G.mode === 'play' && __td.G.S.phase === 'live', 8000, 'the round did not start');
const start = async (t, how) => { await t.press(how); if (await t.seen('#helpGo')) await t.press('#helpGo'); await live(t); };
// an empty yard with walls round it, both tanks here ([x, y, angle] in tiles), and nobody at the bot's wheel
const yard = (t, a, b, crate) => t.eval(([a, b, crate]) => { const S = __td.G.S; S.g = S.g.map((r, y) => r.map((c, x) => y % 10 && x % 16 ? '.' : '#')); if (crate) S.g[crate[1]][crate[0]] = 'x'; S.shells.length = S.mines.length = S.picks.length = 0; S.pickT = 99; S.P.forEach((p, i) => { const [x, y, ang] = i ? b : a; Object.assign(p, { x, y, a: ang, vx: 0, vy: 0, cd: 0, item: null, shield: false, bot: null }); }); }, [a, b, crate]);
const S = t => t.eval(() => { const s = __td.G.S; return { score: [...s.score], alive: s.P.map(p => p.alive), shells: s.shells.map(q => q.b), round: s.round, shield: s.P[1].shield }; });
const fire = async (t, ms = 1500) => { await t.key(' '); await t.run(ms); return S(t); };
// one round from the end, and the shot that ends it: into the other tank, or off the wall into our own
const last = async (t, won) => { await t.eval(won => { const s = __td.G.S; s.score = [s.target - 1, s.target - 1]; }, won); await yard(t, won ? [4, 5.5, 0] : [3, 5.5, Math.PI], [12, won ? 5.5 : 2.5, 0]); await fire(t); await t.needs(() => !document.querySelector('#over').hidden, 5000, 'no results after the last round'); };

// the arena, all of it this kind of ground (or only one column of it)
const ground = (t, c, col) => t.eval(([c, col]) => { const S = __td.G.S; S.g = S.g.map(r => r.map((o, x) => (o === '#' || (col && x !== col) ? o : c))); }, [c, col]);
// something to pick up a tile in front of the first tank, and driving over it
const take = async (t, kind) => { await t.eval(kind => { const s = __td.G.S, p = s.P[0]; s.picks.push({ id: 1, x: p.x + Math.cos(p.a) * 1.2, y: p.y + Math.sin(p.a) * 1.2, kind, t: 0 }); }, kind); await t.page.keyboard.down('w'); await t.until(() => !__td.G.S.picks.length, 1500); await t.page.keyboard.up('w'); return t.eval(() => __td.G.S.P[0].item); };
const tanks = t => t.eval(() => __td.G.S.P.map(p => [p.x, p.y, p.a]));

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
    'a pickup is taken by driving over it, and each one works': async t => {
      const speed = () => t.eval(() => { const q = __td.G.S.shells.find(q => !q.b); return q ? Math.hypot(q.vx, q.vy) : 0; }), shot = async () => { await yard(t, [2, 5.5, 0], [14, 2.5, 0]); return (await t.key(' '), speed()); };
      await start(t, '#twoPlay'); const plain = await shot(); t.check(plain > 0, 'no shell'); await yard(t, [2, 5.5, 0], [14, 2.5, 0]); t.same(await take(t, 'shield'), 'shield', 'what we hold after driving over a shield'); t.same(await t.eval(() => __td.G.S.P[0].shield), false, 'a shield that is only held is on'); await take(t, 'rush'); t.same(await t.eval(() => [__td.G.S.P[0].item, __td.G.S.picks.length]), ['shield', 1], 'driving over a second one while holding the first: what we hold, and what lies there');
      await t.key('q'); t.same(await t.eval(() => [__td.G.S.P[0].shield, __td.G.S.P[0].item]), [true, null], 'the shield, and what we hold after using it');
      await yard(t, [2, 5.5, 0], [14, 2.5, 0]); await take(t, 'rush'); await t.key('q'); const fast = await shot(); t.check(fast > plain * 1.2, `a shell goes ${fast.toFixed(2)} with Rush, ${plain.toFixed(2)} without`); await yard(t, [2, 5.5, 0], [14, 2.5, 0]); await t.run(8000); const after = await shot(); t.check(Math.abs(after - plain) < 0.01, `Rush is still on after eight seconds (${after.toFixed(2)})`);
      await yard(t, [2, 5.5, 0], [14, 2.5, 0]); await take(t, 'mine'); await t.key('q'); const m = await t.eval(() => { const s = __td.G.S; return s.mines.map(m => [m.x - s.P[0].x, m.armed]); }); t.check(m.length === 1 && m[0][0] < -0.4 && !m[0][1], 'the mine we dropped is not behind us, or can go off at once: ' + JSON.stringify(m)); await t.key('w', 1200);
      await t.eval(() => { const s = __td.G.S, m = s.mines[0]; if (m) Object.assign(s.P[1], { x: m.x, y: m.y - 2, a: Math.PI / 2 }); }); t.same((await S(t)).alive, [true, true], 'who is left before anybody drives over the mine'); await t.key('ArrowUp', 900); const s = await S(t); t.same([s.score, s.alive], [[1, 0], [true, false]], 'the score and who is left after the other tank drove over our mine');
    },
    'a minute without a hit, or both hit at once, is a draw': async t => {
      const hud = () => t.eval(() => [...document.querySelectorAll('#pipA .on, #pipB .on')].length), draws = () => t.eval(() => __td.G.S.draws); await start(t, '#twoPlay'); await yard(t, [2, 5.5, 0], [14, 2.5, 0]);
      const left = await t.eval(() => { const s = __td.G.S; s.rt = __td.R.ROUND_T - 1; return s.phase; }); t.same(left, 'live', 'the round a second before its end'); await t.run(500); t.same(await t.eval(() => __td.G.S.phase), 'live', 'the round half a second before its end'); await t.needs(() => __td.G.S.phase === 'end', 1000, 'the round goes on after its last second'); await live(t); let s = await S(t); t.same([s.round, s.score, s.alive, await draws()], [2, [0, 0], [true, true], 1], 'round, score, tanks and draws after a minute without a hit');
      await yard(t, [4, 5.35, 0], [12, 5.65, Math.PI]); await t.page.keyboard.down(' '); await t.page.keyboard.down('/'); await t.run(50); await t.page.keyboard.up(' '); await t.page.keyboard.up('/'); t.same((await S(t)).shells.length, 2, 'shells in the air after both fired'); await t.needs(() => __td.G.S.phase === 'end', 3000, 'nobody was hit'); s = await S(t); t.same([s.score, s.alive], [[0, 0], [false, false]], 'score and tanks after both were hit at once');
      await live(t); s = await S(t); t.same([s.round, s.score, await hud()], [3, [0, 0], 0], 'round and score after two draws, and the points shown');
    },
    'two players each have their own keys, and three shells of their own': async t => {
      await start(t, '#twoPlay'); const set = () => yard(t, [3, 8, -Math.PI / 2 + 0.3], [13, 8, -Math.PI / 2 - 0.3]), far = (p, q) => p.map((a, i) => Math.hypot(a[0] - q[i][0], a[1] - q[i][1]) > 0.3), turned = (p, q) => p.map((a, i) => Math.abs(a[2] - q[i][2]) > 0.3);
      for (const [go, turn, i] of [['w', 'd', 0], ['ArrowUp', 'ArrowRight', 1]]) { await set(); const p = await tanks(t); await t.key(go, 400); const q = await tanks(t); await t.key(turn, 300); t.same([far(p, q), turned(q, await tanks(t))], [[!i, !!i], [!i, !!i]], `who drove with ${go}, and who turned with ${turn}`); }
      const own = () => t.eval(() => [0, 1].map(i => __td.G.S.shells.filter(q => q.o === i).length)); await set(); await t.keys([' ', ' '], 17); t.same(await own(), [1, 0], 'shells of each after two quick shots of the first player'); await t.run(300); await t.key(' '); await t.run(300); await t.key(' '); t.same(await own(), [3, 0], 'after two more'); await t.run(300); await t.key(' '); t.same(await own(), [3, 0], 'after a fourth, with three in the air');
      await t.key('/'); t.same(await own(), [3, 1], 'after a shot of the second player');
    },
    'water stops tanks but not shells, and ice is slippery': async t => {
      await start(t, '#twoPlay'); const slide = async c => { await yard(t, [2, 5.5, 0], [14, 2.5, 0]); await ground(t, c); await t.key('w', 900); const [a] = await tanks(t); await t.run(1200); return (await tanks(t))[0][0] - a[0]; }; const [dry, ice] = [await slide('.'), await slide('~')]; t.check(ice > dry * 3 && ice > 0.3, `a tank rolls on for ${ice.toFixed(2)} on ice, ${dry.toFixed(2)} on dry ground`);
      await yard(t, [4, 5.5, 0], [12, 5.5, 0]); await ground(t, 'w', 8); await t.key('w', 3000); const x = (await tanks(t))[0][0]; t.check(x > 7 && x < 8, `driving at water in column 8 ended at ${x.toFixed(2)}`); t.same((await fire(t)).score, [1, 0], 'the score after a shot across the water');
      t.check(await t.eval(() => ['w', '~'].every(c => __td.R.PARSED.some(A => A.g.some(r => r.includes(c))))), 'no arena with water, or none with ice');
    },
    'arena, rounds, level and pickups are used in the match, and kept': async t => {
      const menu = () => t.eval(() => [document.querySelector('#arName').textContent, document.querySelector('#tgtSeg .on').dataset.v, document.querySelector('#lvlSeg .on').dataset.v, document.querySelector('#pickSw').checked]), was = await menu(), match = () => t.eval(() => { const s = __td.G.S; return [s.A.n, s.target, s.P[1].bot, s.picksOn]; });
      const round = () => t.eval(() => { const s = __td.G.S; s.rt = __td.R.ROUND_T; return s.round; }), after = async () => { const n = await round(); await t.needs(n => __td.G.S.round === n + 1, 4000, 'no next round', n); await live(t); };
      await start(t, '#twoPlay'); const seen = [], all = await t.eval(() => __td.R.ARENAS.length); for (let i = 0; i < all; i++) { seen.push(await t.eval(() => __td.G.S.A.n)); await after(); } t.same([await t.eval(() => __td.save.arena), new Set(seen).size], [-1, all], 'Mixed (-1) is what a new player has, and how many arenas its first rounds had: ' + seen); await t.key('Escape'); await t.press('#pMenu');
      await t.press('#arNext'); await t.press('#arNext'); await t.press('#tgtSeg [data-v="3"]'); await t.press('#lvlSeg [data-v="hard"]'); await t.press('#pickSw'); const now = await menu(); t.same(now.map((v, i) => v !== was[i]), [true, true, true, true], `the menu after picking (${now})`); await t.load(true); t.same(await menu(), now, 'the menu after opening the game again'); await start(t, '#botPlay'); t.same(await match(), [now[0], 3, 'hard', false], 'arena, rounds to win, bot and pickups in the match');
      await after(); t.same((await match())[0], now[0], 'the arena of the second round'); await yard(t, [2, 5.5, 0], [14, 2.5, 0]); await t.eval(() => { __td.G.S.pickT = 0; }); await t.run(300); t.same(await t.eval(() => __td.G.S.picks.length), 0, 'pickups in a match without them');
      for (const n of [1, 2, 3]) { await yard(t, [4, 5.5, 0], [12, 5.5, 0]); t.same((await fire(t)).score, [n, 0], 'the score'); if (n < 3) await live(t); } await t.needs(() => !document.querySelector('#over').hidden, 5000, 'three rounds won, and the match goes on'); t.same([await t.text('#fA'), await t.text('#fB')], ['3', '0'], 'the rounds on the results');
    },
  },
  online: {
    stays: 60000,   // a match waits 45 seconds for a player whose page went away
    join: async (t, room) => { await t.press('#netPlay'); await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => !document.querySelector('#lobby').hidden, 15000, 'could not get into the room: ' + await t.text('#netMsg')); },
    players: () => 1 + (__td.ON.opp ? 1 : 0),
    then: async (a, b, both) => {
      await a.press('#lobStart'); const on = () => __td.G.mode === 'play' && __td.G.cfg.mode === 'online' && __td.G.S.phase === 'live'; a.need(await both(15000, async () => await a.eval(on) && await b.eval(on)), 'the match did not start in both windows');
      const at = t => t.eval(() => { const p = __td.G.S.P[1]; return [p.x, p.y]; }), drives = async () => { const p0 = await at(b); await b.page.keyboard.down('w'); await both(500); await b.page.keyboard.up('w'); await both(700); const [p, q] = [await at(a), await at(b)]; a.check(Math.hypot(q[0] - p0[0], q[1] - p0[1]) > 0.5, 'the guest’s tank did not move'); a.check(Math.hypot(q[0] - p[0], q[1] - p[1]) < 0.15, `the guest’s tank is at ${q.map(v => v.toFixed(2))}, for the host at ${p.map(v => v.toFixed(2))}`); }; await drives();
      await a.eval(() => { const s = __td.G.S, [me, o] = s.P; s.g = s.g.map((r, y) => r.map((c, x) => y % 10 && x % 16 ? '.' : '#')); me.a = Math.atan2(o.y - me.y, o.x - me.x); me.vx = me.vy = me.cd = 0; }); await a.page.keyboard.down(' '); await both(100); await a.page.keyboard.up(' '); const sc = t => t.eval(() => __td.G.S.score.join()); await both(4000, async () => await sc(a) !== '0,0'); await both(700); a.same([await sc(a), await sc(b)], ['1,0', '1,0'], 'the score in both windows after the host hit the guest');
      // the guest's page is opened again and is back in the room after eight seconds: the same match, with its score, and the guest can play on
      const match = t => t.eval(() => [__td.ON.mid, __td.G.S.score.join()]), was = await match(a); await b.load(true); await a.run(8000); await b.run(await a.eval(() => __clk.now) - await b.eval(() => __clk.now)); await b.page.fill('#room', 'testroom'); await b.press('#joinRoom');
      await both(15000, async () => await b.eval(on) && await a.eval(on)); await both(1500); a.same([await match(a), await match(b)], [was, was], 'match and score in both windows after the guest opened the page again'); await drives();
    },
  },
  breaks: [
    { name: 'the round goes to the tank that was hit', find: 'var w = dead[0] && dead[1] ? -1 : dead[0] ? 1 : 0;', put: 'var w = dead[0] && dead[1] ? -1 : dead[0] ? 0 : 1;', test: 'a shell knocks a tank out, and that wins the round' },
    { name: 'shells bounce forever', find: 'if (s.b >= MAXB) {', put: 'if (false) {', test: 'a shell bounces off two walls, not three' },
    { name: 'your own shells never hit you', find: 'if (s.o === k && s.b === 0 && s.age < GRACE) continue;', put: 'if (s.o === k) continue;', test: 'your own shell can come back and hit you' },
    { name: 'a shield never wears out', find: "if (p.shield) { p.shield = false; ev(S, 'shieldpop'", put: "if (p.shield) { ev(S, 'shieldpop'", test: 'a crate and a shield each stop one shell' },
    { name: 'the record is not saved', find: "store();\n    G.res = { won: won, first: first };", put: 'G.res = { won: won, first: first };', test: 'the set number of rounds wins the match, and the record is kept' },
    { name: 'Rush does nothing', find: "if (it === 'rush') p.rushT = RUSH_T;", put: "if (it === 'rush') p.rushT = 0;", test: 'a pickup is taken by driving over it, and each one works' },
    { name: 'mines never go off', find: 'if (!m.armed && m.t >= MINE_ARM) {', put: 'if (false) {', test: 'a pickup is taken by driving over it, and each one works' },
    { name: 'a round never runs out of time', find: "if (S.phase === 'live' && S.rt >= ROUND_T) {", put: 'if (false) {', test: 'a minute without a hit, or both hit at once, is a draw' },
    { name: 'both hit gives the first player a point', find: 'var w = dead[0] && dead[1] ? -1 :', put: 'var w = dead[0] && dead[1] ? 0 :', test: 'a minute without a hit, or both hit at once, is a draw' },
    { name: 'both players drive both tanks', find: "if (G.cfg.mode === '2p') return seatIn(pi);", put: '', test: 'two players each have their own keys, and three shells of their own' },
    { name: 'as many shells as you like', find: 'if (ownShells(S, p.i) >= MAXS) {', put: 'if (false) {', test: 'two players each have their own keys, and three shells of their own' },
    { name: 'no pause between shots', find: 'if (p.cd > 0) return;', put: '', test: 'two players each have their own keys, and three shells of their own' },
    { name: 'tanks drive through water', find: "return c === '#' || c === 'x' || c === 'w';", put: "return c === '#' || c === 'x';", test: 'water stops tanks but not shells, and ice is slippery' },
    { name: 'water stops shells', find: "return c === '#' || c === 'x'; }", put: "return c === '#' || c === 'x' || c === 'w'; }", test: 'water stops tanks but not shells, and ice is slippery' },
    { name: 'ice is like dry ground', find: 'ICE = 1.7;', put: 'ICE = 16;', test: 'water stops tanks but not shells, and ice is slippery' },
    { name: 'Mixed stays in one arena', find: '(S.mixStart + S.round - 1)', put: '(S.mixStart)', test: 'arena, rounds, level and pickups are used in the match, and kept' },
    { name: 'the rounds to win are not kept', find: 'if ([3, 5, 7].indexOf(save.target) < 0) save.target = 5;', put: 'save.target = 5;', test: 'arena, rounds, level and pickups are used in the match, and kept' },
    { name: 'pickups come although they are off', find: 'if (!S.picksOn || !S.A.spots.length) return;', put: '', test: 'arena, rounds, level and pickups are used in the match, and kept' },
    { name: 'the match does not wait for a guest who comes back', find: 'WAIT_MS = 45000, NAME_KEY', put: 'WAIT_MS = 2000, NAME_KEY', test: 'online' },
    { name: 'the pause does not stop the match', find: "(G.mode === 'play' || G.mode === 'over' || G.demo || net) &&", put: "(G.mode === 'play' || G.mode === 'pause' || G.mode === 'over' || G.demo || net) &&" },
  ],
};
