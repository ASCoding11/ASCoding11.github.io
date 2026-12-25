// Dark Splash
const walk = async (t, ms, k = 'w') => { if (t.touch) { const b = await t.eval(() => { const r = document.querySelector('#stickZone').getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }); await t.drag(b[0], b[1], b[0], b[1] + (k === 'w' ? -60 : 60), ms); } else await t.key(k, ms); };
const to = (t, x, y, z) => t.eval(([x, y, z]) => __hp.tp(x, y, z), [x, y, z]);
const use = async t => { if (t.touch) await t.press('#tUse'); else await t.key('e', 60); };
// from the menu to the ring in the lobby, and a run from there
const lobby = async t => { await t.press('#solo'); await t.needs(() => __hp.G.mode === 'play' && __hp.S.ph === 'lobby', 3000, 'the lobby did not open'); const p = await t.eval(() => __hp.W.lobby.pad); await to(t, p.x, 0.65, p.z); await t.run(300); };
const begin = async t => { await lobby(t); await use(t); await t.press('#readyBtn'); await t.needs(() => __hp.S.ph === 'run', 3000, 'the run did not start'); await t.run(200); };
const room = (t, i) => t.eval(i => { const R = __hp.W.rooms[i]; __hp.tp(R.inX, 0.65, R.z0 + 2); }, i);
const save = t => t.eval(() => JSON.parse(localStorage['hushpools:save'] || '{}'));
// both valves, the keypad and the door out, with the monster asleep far away
const leave = async t => {
  await room(t, 8); await t.run(300); const sleep = () => { __hp.S.mons.forEach(m => { m.st = 4; m.t = 999; }); }; await t.eval(sleep);
  for (const i of [0, 1]) { const v = await t.eval(i => __hp.W.valves[i], i); await to(t, v.x, v.y + 0.05, v.z - 0.9); await t.run(100); if (t.touch) { const [x, y] = await t.mid('#tUse'); await t.drag(x, y, x, y, 5200); } else await t.key('e', 5200); t.same(await t.eval(i => __hp.S.valves[i], i), 1, `valve ${i + 1} after holding E on it`); }
  const k = await t.eval(() => __hp.W.keypad); await to(t, k.x - 0.6, 2.7, k.z - 0.6); await t.run(200); await use(t); await t.needs(() => !document.querySelector('#keypad').hidden, 600, 'the keypad did not open');
  const code = await t.eval(() => __hp.W.code), type = async c => { for (const d of c + 'E') await t.press(`#kpKeys [data-k="${d}"]`); };
  await type(String((+code + 1) % 10000).padStart(4, '0')); await t.run(100); t.same(await t.eval(() => __hp.S.door), 0, 'the door after a wrong code'); await type(code); await t.run(1500); t.same(await t.eval(() => __hp.S.door), 1, 'the door after the right code');
  await t.eval(() => __hp.tp(__hp.W.keypad.x - 1.9, 2.7, __hp.W.exitZ + 1)); await t.needs(() => __hp.S.ph === 'won', 1500, 'out of the door, but the run went on');
};

export default {
  ready: () => window.__hp && __hp.W,
  start: begin,
  playing: () => __hp.G.mode === 'play' && /run|wipe/.test(__hp.V.ph) && !__hp.G.panel,
  now: () => [__hp.S.t.toFixed(1), __hp.G.body.x.toFixed(1), __hp.G.body.z.toFixed(1)],
  play: async t => { await walk(t, 500); await walk(t, 500, 's'); if (t.touch) await t.press('#tJump'); else await t.key(' ', 100); await t.run(500); },
  pause: t => (t.touch ? t.press('#menuBtn') : t.eval(() => document.exitPointerLock())), paused: () => __hp.G.panel === 'pause', resume: t => t.press('#resume'),
  more: t => walk(t, 400),
  // out of the last hall, and again from the results
  restart: async t => { await t.eval(() => { __hp.S.door = 1; __hp.S.mons = []; __hp.tp(__hp.W.keypad.x, 2.7, __hp.W.exitZ + 1); }); await t.needs(() => !document.querySelector('#result').hidden, 3000, 'no results after the way out'); await t.fits('the results'); await t.press('#again'); },
  fresh: () => __hp.S.cp === 0 && __hp.S.cleared === 0 && __hp.S.t < 3,
  saves: ['hushpools:save'], saved: () => __hp.SAVE(),

  rules: {
    'with a wall behind you, you see the hall and not your own back': async t => {
      await begin(t); const near = () => t.eval(() => { const c = __hp.camera.position, b = __hp.G.body; return [Math.hypot(c.x - b.x, c.z - b.z) < 1, __hp.ME.g.visible]; }), R = await t.eval(() => { const R = __hp.W.rooms[0]; return [R.inX, R.z0]; });
      t.same(await near(), [false, true], 'the camera close, and your swimmer drawn, at the start of a run'); await to(t, R[0], 0.65, R[1] + 0.3); await t.run(300); t.same(await near(), [true, false], 'the camera close, and your swimmer drawn, back against the wall');
      await to(t, R[0], 0.65, R[1] + 3); await t.run(1500); t.same(await near(), [false, true], 'the camera close, and your swimmer drawn, away from the wall again');
    },
    'on your own, the pause stops the clock': async t => {
      await begin(t); await t.eval(() => document.exitPointerLock()); await t.needs(() => __hp.G.panel === 'pause', 1000, 'no pause menu'); t.same(await t.text('#pauseSub'), 'The run is paused.', 'the words on the menu'); const a = await t.eval(() => __hp.S.t); await t.run(3000); const b = await t.eval(() => __hp.S.t); t.check(b - a < 0.2, `the clock of the run went from ${a.toFixed(1)} to ${b.toFixed(1)} s behind the pause menu`);
    },
    'the valves and the code open the way out, and an escape pays': async t => {
      await begin(t); await t.eval(() => { __hp.S.t = 600; }); await leave(t); await t.needs(() => !document.querySelector('#result').hidden, 3000, 'no results');
      t.same(await t.text('#resH'), 'YOU ESCAPED', 'the title'); t.same(await t.text('#resRooms'), '9/9', 'rooms cleared'); const s = await save(t); t.same([s.coins, s.esc, s.nw, s.best >= 600 && s.best < 640], [9 * 10 + 50, 1, 1, true], 'coins, escapes, Normal escapes and the best time saved');
      await t.load(true); t.check((await t.text('#menuWallet')).startsWith('140 coins · 1 escape · best 10:'), `the menu says ${await t.text('#menuWallet')}`);
    },
    'the monster hears a splash and takes you, and a wipe goes back to the last checkpoint': async t => {
      await begin(t); await room(t, 2); await t.run(400); t.same((await save(t)).coins, 20, 'coins for two halls'); await t.eval(() => { __hp.S.mons.forEach(m => { const b = __hp.G.body; Object.assign(m, { room: 2, st: 0, x: b.x + 6, z: b.z + 9, cd: 0, path: null }); }); });
      const b = await t.eval(() => [__hp.G.body.x, __hp.G.body.z]); await to(t, b[0], -0.4, b[1] + 4); await t.needs(() => __hp.S.pl.me.st === 1 || __hp.S.pl.me.st === 2, 9000, 'nine seconds of standing in the water next to the monster and it never came'); await t.needs(() => __hp.S.ph === 'wipe', 3000, 'taken, but the run went on'); await t.needs(() => __hp.S.ph === 'run', 5000, 'no second try');
      await t.run(200); t.same(await t.eval(() => { const R = __hp.W.rooms[2]; return [__hp.S.pl.me.st, __hp.S.pl.me.downs, __hp.G.body.z > R.z0 && __hp.G.body.z < R.z0 + 4]; }), [0, 1, true], 'up again, times down, and back in the third hall');
    },
    'creeping past the monster is safe': async t => {
      await begin(t); await t.eval(() => { const b = __hp.G.body; __hp.S.mons.forEach(m => Object.assign(m, { room: 0, st: 0, x: b.x + 5, z: b.z + 6, cd: 0, path: null })); }); for (const k of ['a', 'd', 'a', 'd']) { await t.page.keyboard.down('Control'); await t.key(k, 900); await t.page.keyboard.up('Control'); }
      t.same(await t.eval(() => [__hp.S.pl.me.st, __hp.S.mons[0].st === 0, __hp.S.noise.filter(n => n.u === 'me').length]), [0, true, 0], 'how you are, whether it still drifts, and the noises you made');
    },
    'a throwable costs its coins, comes along and is used up': async t => {
      await t.eval(() => { localStorage['hushpools:save'] = JSON.stringify({ v: 1, coins: 40, up: {}, own: {} }); }); await t.load(true); await lobby(t); await t.eval(() => __hp.openShop('equip')); await t.run(100); await t.press('#shop [data-buy="bottle"]'); t.same([(await save(t)).coins, (await save(t)).own.bottle], [25, 1], 'coins and bottles after buying one');
      await t.press('#shopClose'); await use(t); await t.press('#readyBtn'); await t.needs(() => __hp.S.ph === 'run', 3000, 'the run did not start'); await t.run(200); t.same(await t.eval(() => __hp.S.pl.me.inv), [6, 1, 0, 0, 0], 'what you carry'); await t.key('2', 50); await t.page.mouse.down(); await t.run(200); await t.page.mouse.up(); await t.needs(() => __hp.S.noise.some(e => e.src === 'bottle'), 4000, 'the bottle never broke');
      t.same(await t.eval(() => __hp.S.pl.me.inv), [6, 0, 0, 0, 0], 'what is left'); await t.eval(() => document.exitPointerLock()); await t.run(100); await t.press('#leave'); t.same((await save(t)).own.bottle, 0, 'bottles on the shelf afterwards');
    },
  },
  online: {
    join: async (t, room, seat) => { await t.page.fill('#name', 'Tester' + seat); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __hp.G.mode === 'play' && __hp.G.online && __hp.G.hostUid, 9000, 'could not get into the room: ' + await t.text('#msg')); },
    players: () => 1 + [...__hp.G.others.keys()].filter(k => __hp.Net.live(k)).length,
    // both ready: one run for both; a teammate who is down is pulled out by the other
    then: async (a, b, both) => {
      const ph = p => async () => (await a.eval(() => __hp.V.ph)) === p && (await b.eval(() => __hp.V.ph)) === p; for (const t of [a, b]) { await t.eval(() => __hp.openParty()); await t.press('#readyBtn'); } a.need(await both(8000, ph('run')), 'both were ready but the run did not start in both windows'); for (const t of [a, b]) if (await t.seen('#partyClose')) await t.press('#partyClose');
      await both(800); a.same(await b.eval(() => __hp.W.code), await a.eval(() => __hp.W.code), 'the code of the last door in the second window'); const h = await a.eval(() => __hp.G.host) ? a : b, g = h === a ? b : a;
      await h.eval(u => { const P = __hp.S.pl[u], me = __hp.G.body; __hp.S.mons = []; Object.assign(P, { st: 2, dx: me.x + 0.8, dy: 0.6, dz: me.z, downs: 1, rv: 0 }); }, g.uid); a.need(await both(1500, () => g.eval(() => __hp.V.pl[__hp.Net.uid].st === 2)), 'the second player does not know they are down');
      await h.page.keyboard.down('e'); const up = await both(5000, () => g.eval(() => __hp.V.pl[__hp.Net.uid].st === 0)); await h.page.keyboard.up('e'); a.check(up, 'held E next to a teammate who is down for five seconds and they are still down'); a.same(await h.eval(() => __hp.S.pl[__hp.Net.uid].revives), 1, 'rescues counted');
    },
  },
  breaks: [
    { name: 'your own body fills the screen at a wall', find: 'if (G.camIn && ME) ME.g.visible = false;', put: '', test: 'with a wall behind you, you see the hall and not your own back' },
    { name: 'the pause does not stop the run', find: 'if (!halted()) playFrame(dt);', put: 'playFrame(dt);', test: 'on your own, the pause stops the clock' },
    { name: 'any code opens the door', find: 'if (String(a.c) === W.code) {', put: 'if (true) {', test: 'the valves and the code open the way out, and an escape pays' },
    { name: 'the escape pays nothing', find: 'P.coins += roomCoins(S.df) + escapeCoins(S.df); P.st = 3;', put: 'P.st = 3;', test: 'the valves and the code open the way out, and an escape pays' },
    { name: 'the monster is deaf', find: 'if (p > 0) { m.mem.push(', put: 'if (p > 9) { m.mem.push(', test: 'the monster hears a splash and takes you, and a wipe goes back to the last checkpoint' },
    { name: 'a wipe goes back to the first hall', find: 'const sp = spawnAt(W, S.cp, k++);', put: 'const sp = spawnAt(W, 0, k++);', test: 'the monster hears a splash and takes you, and a wipe goes back to the last checkpoint' },
    { name: 'creeping is as loud as running', find: '&& hd / Math.max(dt, 0.03) > TUNING.walk * 1.2) {', put: '&& hd / Math.max(dt, 0.03) > 1) {', test: 'creeping past the monster is safe' },
    { name: 'things you buy are free', find: 's.coins -= SHOP[k]; s.own[k]++;', put: 's.own[k]++;', test: 'a throwable costs its coins, comes along and is used up' },
    { name: 'the menu cannot be left', find: "$('resume').onclick = () => closePanels();", put: "$('resume').onclick = () => {};" },
    { name: 'coins are not saved', find: "const saveSave = () => store.set('hushpools:save', JSON.stringify(SAVE));", put: 'const saveSave = () => {};' },
    { name: 'a teammate cannot be pulled out', find: 'if (T2.rv >= 1) {', put: 'if (T2.rv >= 99) {', test: 'online' },
  ],
};
