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
const saved = o => ({ flags: { 'hushpools:save': JSON.stringify({ v: 1, coins: 0, up: {}, own: {}, ...o }) } });
// throw what you hold: from the same spot, always the same way
const toss = async (t, yaw) => { await t.eval(yaw => __hp.setYaw(yaw, 0.1), yaw); await t.run(50); await t.page.mouse.down(); await t.run(200); await t.page.mouse.up(); await t.run(50); };
// the monster on its own way, some steps from you, and it has heard nothing yet
const beast = (t, dx, dz) => t.eval(([dx, dz]) => { const b = __hp.G.body; __hp.S.mons.forEach(m => Object.assign(m, { room: 0, st: 0, x: b.x + dx, z: b.z + dz, cd: 0, path: null, mem: [], cur: null })); }, [dx, dz]);
const out = async (t, secs) => { await t.eval(s => { __hp.S.t = s; __hp.S.door = 1; __hp.S.mons = []; __hp.tp(__hp.W.keypad.x, 2.7, __hp.W.exitZ + 1); }, secs); await t.needs(() => !document.querySelector('#result').hidden, 3000, 'no results after the way out'); };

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
    // stand still on one for four seconds, at 60 pictures a second and at 20, and measure from the tile itself
    'a moving tile and a turning plank carry you along': async t => {
      await begin(t); await t.eval(() => { const raf = window.requestAnimationFrame.bind(window); window.__slow = 1; window.requestAnimationFrame = fn => { let k = window.__slow; const f = t => --k > 0 ? raf(f) : fn(t); return raf(f); }; });
      const where = k => t.eval(k => { const W = __hp.W, b = __hp.G.body; if (k === 'tile') { const m = W.movers[0].b; return [b.x - m.x0, b.z - m.z0, b.y - m.y1, m.x0 + m.z0]; } const p = W.planks[0], x = b.x - p.cx, z = b.z - p.cz, c = Math.cos(p.ang), s = Math.sin(p.ang); return [x * c + z * s, z * c - x * s, b.y - p.top, p.ang]; }, k);
      for (const slow of [1, 3]) for (const k of ['tile', 'plank']) {
        await t.eval(([slow, k]) => { window.__slow = slow; __hp.S.mons = []; const W = __hp.W, m = W.movers[0].b, p = W.planks[0]; if (k === 'tile') __hp.tp((m.x0 + m.x1) / 2, m.y1 + 0.02, (m.z0 + m.z1) / 2); else __hp.tp(p.cx - Math.sin(p.ang), p.top + 0.02, p.cz + Math.cos(p.ang)); }, [slow, k]);
        await t.run(200); const a = await where(k); let moved = 0;
        for (let i = 0; i < 8; i++) { await t.run(500); const b = await where(k), off = Math.hypot(b[0] - a[0], b[1] - a[1]); moved = Math.max(moved, Math.abs(b[3] - a[3])); t.check(off < 0.05 && Math.abs(b[2]) < 0.05, `${60 / slow} pictures a second, ${(i + 1) / 2} s of standing still: ${off.toFixed(2)} m from where you stood on the ${k}, ${b[2].toFixed(2)} m above it`); }
        t.check(moved > 0.3, `the ${k} hardly moved (${moved.toFixed(2)})`);
      }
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
    'two Normal escapes open Hard, which pays more, and only a faster escape is the new best': { spec: saved({ nw: 1, esc: 1, best: 200 }), test: async t => {
      const two = async () => { const a = (await save(t)).coins; await room(t, 2); await t.run(400); return (await save(t)).coins - a; }, hard = () => t.eval(() => document.querySelector('#diffSeg [data-d="2"]').disabled);
      await lobby(t); await use(t); t.same(await hard(), true, 'Hard shut after one escape'); await t.press('#readyBtn'); await t.needs(() => __hp.S.ph === 'run', 3000, 'the run did not start'); await t.run(200); const n = await two(); await out(t, 600); let s = await save(t); t.same([s.nw, s.hw, s.esc, s.best], [2, 0, 2, 200], 'Normal escapes, Hard escapes, all of them and the best time after a slow one');
      await t.press('#toLobby'); await t.needs(() => __hp.S.ph === 'lobby' && !__hp.G.panel, 3000, 'no way back to the lobby'); await t.run(300); const p = await t.eval(() => __hp.W.lobby.pad); await to(t, p.x, 0.65, p.z); await t.run(300); await use(t); t.need(!await hard(), 'Hard is still shut after two Normal escapes'); await t.press('#diffSeg [data-d="2"]'); await t.press('#readyBtn'); await t.needs(() => __hp.S.ph === 'run', 3000, 'the Hard run did not start'); await t.run(200);
      const h = await two(); t.check(n > 0 && h > n, `two halls pay ${n} coins on Normal and ${h} on Hard`); await out(t, 100); s = await save(t); t.same([s.nw, s.hw, s.esc, s.best], [2, 1, 3, 100], 'the same after a fast escape on Hard'); await t.load(true); t.check(/ 3 escapes .*best 1:40/.test(await t.text('#menuWallet')), 'the menu says ' + await t.text('#menuWallet'));
    } },
    'an upgrade costs more each time, stays yours, and makes you throw farther': { spec: saved({ coins: 340 }), test: async t => {
      const far = async () => { await toss(t, 0.9); await t.run(200); return t.eval(() => { const p = __hp.S.proj[0], b = __hp.G.body; return p ? Math.hypot(p.x - b.x, p.z - b.z) : 0; }); }, button = k => t.eval(k => { const b = document.querySelector(`#shopList [data-up="${k}"]`); return [b.disabled, +b.textContent.replace(/\D/g, '')]; }, k), coins = async () => (await save(t)).coins;
      await begin(t); const a = await far(); await t.eval(() => document.exitPointerLock()); await t.run(100); await t.press('#leave'); await lobby(t); const st = await t.eval(() => __hp.W.lobby.stalls.find(s => s.k !== 'equip')); await to(t, st.x, 0.65, st.z); await t.run(300); await use(t); await t.run(100); t.same((await button('battery'))[0], true, 'the toy battery shut before you ever had a toy');
      const paid = []; for (let i = 0; i < 3; i++) { const c = await coins(), [, price] = await button('range'); await t.press('#shopList [data-up="range"]'); paid.push(c - await coins()); t.same(paid[i], price, 'coins gone for the next level, and its price'); } t.check(paid[0] > 0 && paid[1] > paid[0] && paid[2] > paid[1], 'the three levels cost ' + paid); t.same((await button('range'))[0], true, 'no fourth level');
      await t.press('#shop .tabs [data-tab="equip"]'); await t.press('#shop [data-buy="toy"]'); await t.press('#shop .tabs [data-tab="upgrade"]'); const left = await coins(); t.same((await button('battery'))[0], left < (await button('battery'))[1], 'the toy battery shut once you have a toy, and the coins for it');
      await t.load(true); t.same([await coins(), (await save(t)).up.range], [left, 3], 'coins and level after opening the game again'); await begin(t); const b = await far(); t.check(a > 1 && b > a * 1.2, `a pebble is ${a.toFixed(1)} m away a moment after the throw, and ${b.toFixed(1)} m with three levels`);
    } },
    // (st 0 is the monster on its rounds, which can pass the pebble by themselves: it has to come because it heard it)
    'a pebble leads the monster away from you, and a flare stops it': { spec: saved({ own: { flare: 1 } }), test: async t => {
      const mon = () => t.eval(() => { const m = __hp.S.mons[0]; return [m.x, m.z, m.st]; }), me = () => t.eval(() => __hp.S.pl.me.st);
      await begin(t); await beast(t, 0, 9); await toss(t, 0.9); await t.needs(() => { const n = __hp.S.noise.filter(n => n.src === 'pebble').pop(); if (n) window.__at = [n.x, n.z]; return !!n; }, 3000, 'the pebble came down without a sound'); const n = await t.eval(() => __at);
      t.need(await t.until(() => { const m = __hp.S.mons[0]; return m.st !== 0 && Math.hypot(m.x - __at[0], m.z - __at[1]) < 3; }, 4000), `the pebble fell at ${n.map(v => v.toFixed())}, and four seconds later the monster is at ${(await mon()).slice(0, 2).map(v => v.toFixed())}`); t.same(await me(), 0, 'how you are, standing still where you threw it');
      await t.run(300); await beast(t, 0, 7); await t.key('4', 50); await toss(t, 0); await t.needs(() => __hp.S.flares.length, 3000, 'the flare never went off'); const a = await mon(); await t.eval(() => { const b = __hp.G.body; __hp.tp(b.x, -0.4, b.z + 4); }); await t.run(4000); t.same([await mon(), await me()], [[a[0], a[1], 4], 0], 'where the monster stands, and how you are, after four seconds of splashing in front of it'); await t.needs(() => __hp.S.mons[0].st !== 4, 2000, 'it never got over the flare');
    } },
    'closing the page in a run gives back what you packed, less what you threw, and the coins stay': { spec: saved({ own: { bottle: 2, toy: 1 } }), test: async t => {
      await begin(t); await room(t, 2); await t.run(400); await t.eval(() => { __hp.S.mons = []; }); const s = await save(t); t.check(s.coins > 0, 'two halls paid no coins'); await t.key('2', 50); await toss(t, 0); await t.needs(() => __hp.S.noise.some(e => e.src === 'bottle'), 4000, 'the bottle never broke');
      await t.load(true); const e = await save(t); t.same([e.own.bottle, e.own.toy, e.coins], [1, 1, s.coins], 'bottles, toys and coins after opening the game again'); await begin(t); t.same(await t.eval(() => __hp.S.pl.me.inv.slice(1, 3)), [1, 1], 'bottles and toys you carry in the next run');
    } },
    'a landing in the middle of a tile is silent and one on its rim is heard, so is running but not walking': async t => {
      await begin(t); await t.eval(() => { __hp.S.mons = []; }); const made = async fn => { const id = await t.eval(() => __hp.S.nid); await fn(); return t.eval(id => __hp.S.noise.filter(n => n.id > id && n.u === 'me').map(n => n.src), id); };
      const at = await t.eval(() => { const b = __hp.W.rooms[0].boxes.find(b => b.k === 'tile' && b.gen); return { mid: [(b.x0 + b.x1) / 2, b.y1 + 0.02, (b.z0 + b.z1) / 2], rim: [b.x0 + 0.08, b.y1 + 0.02, (b.z0 + b.z1) / 2] }; }), hop = async p => { await to(t, ...p); await t.run(400); return made(async () => { await t.key(' ', 80); await t.run(1200); }); };
      t.same(await hop(at.mid), [], 'sounds of a jump in the middle of a tile'); const rim = await hop(at.rim); t.same(rim.length, 1, 'sounds of a jump on its rim (one)');
      const go = async () => { await t.eval(() => { const d = __hp.W.boxes.filter(b => b.k === 'deck').sort((p, q) => (q.x1 - q.x0) - (p.x1 - p.x0))[0]; __hp.tp(d.x0 + 1, d.y1 + 0.02, (d.z0 + d.z1) / 2); __hp.setYaw(-Math.PI / 2, 0); }); await t.run(400); const x = () => t.eval(() => __hp.G.body.x), a = await x(); await t.key('w', 1200); return await x() - a; };
      let far = 0; t.same(await made(async () => { far = await go(); }), [], 'sounds of walking along the edge of the pool'); let ran = 0; const run = await made(async () => { await t.page.keyboard.down('Shift'); ran = await go(); await t.page.keyboard.up('Shift'); }); t.check(far > 3 && ran > far * 1.2 && run.length > 1, `walked ${far.toFixed(1)} m, ran ${ran.toFixed(1)} m and made these sounds running: ${run.join(', ') || 'none'}`);
    },
    'one of the three doors is open, and a hall pays once, also after a wipe': async t => {
      await begin(t); await t.eval(() => { __hp.S.mons = []; }); const coins = async () => (await save(t)).coins, doors = await t.eval(() => __hp.W.doors.filter(d => d.room === 0)), hall = () => t.eval(() => [__hp.S.cp, __hp.G.body.z > __hp.W.rooms[0].z1]); t.same([doors.length, doors.filter(d => d.real).length], [3, 1], 'doors in the first hall, and open ones');
      const through = async d => { await t.eval(d => { __hp.S.mons = []; __hp.tp(d.x, 0.65, d.z - 1.8); __hp.setYaw(0, 0); }, d); await t.run(200); await t.key('w', 1500); await t.run(300); };
      for (const d of doors.filter(d => !d.real)) { await through(d); t.same([await hall(), await coins()], [[0, false], 0], 'halls behind you, whether you got through, and coins, at a shut door'); } const real = doors.find(d => d.real); await through(real); const pay = await coins(); t.same(await hall(), [1, true], 'halls behind you, and whether you got through the open door'); t.check(pay > 0, 'the first hall paid nothing');
      await through(real); t.same(await coins(), pay, 'coins after going back and through it again'); await t.eval(() => { const P = __hp.S.pl.me; Object.assign(P, { st: 2, dx: P.x, dy: -0.4, dz: P.z, downs: 1 }); }); await t.needs(() => __hp.S.ph === 'wipe', 1000, 'you are down, on your own, and the run went on'); await t.needs(() => __hp.S.ph === 'run', 6000, 'no second try');
      await t.run(300); await through(real); t.same([await hall(), await coins()], [[1, true], pay], 'halls behind you and coins after a wipe and the same door once more'); await t.eval(() => { const R = __hp.W.rooms[2]; __hp.tp(R.inX, 0.65, R.z0 + 2); }); await t.run(400); t.same(await coins(), pay * 2, 'coins after the second hall');
    },
    'Easy: bigger tiles, a slower monster and fewer coins, and an escape that does not count for Hard': async t => {
      const run = async d => {
        await use(t); await t.press(`#diffSeg [data-d="${d}"]`); await t.press('#readyBtn'); await t.needs(() => __hp.S.ph === 'run', 3000, 'the run did not start'); await t.run(200); const had = (await save(t)).coins; await room(t, 2); await t.run(400); const coins = (await save(t)).coins - had;
        await t.eval(() => { const b = __hp.G.body; __hp.S.mons.length = 1; Object.assign(__hp.S.mons[0], { room: 2, st: 0, x: b.x + 5, z: b.z + 8, cd: 0, path: null, mem: [], cur: null }); }); const p = await t.eval(() => [__hp.G.body.x, __hp.G.body.z]); await to(t, p[0], -0.4, p[1] + 4); t.need(await t.until(() => __hp.S.mons[0].st === 7, 3000), 'the monster did not hear you go into the water'); const a = await t.eval(() => __hp.S.t); t.need(await t.until(() => __hp.S.mons[0].st === 2, 3000), 'the monster heard you and stayed where it was'); const b = await t.eval(() => __hp.S.t);
        const wide = await t.eval(() => { const m = __hp.W.movers[0].b; return m.x1 - m.x0; }); await out(t, 600); const s = await save(t); return { wide, coins, wait: b - a, esc: s.esc, nw: s.nw, best: s.best };
      };
      await lobby(t); const e = await run(0); t.same([e.esc, e.nw, e.best], [1, 0, 0], 'escapes, the ones that open Hard, and the best time after an escape on Easy'); await t.press('#toLobby'); await t.needs(() => __hp.S.ph === 'lobby' && !__hp.G.panel, 3000, 'no way back to the lobby'); await t.run(300); const pad = await t.eval(() => __hp.W.lobby.pad); await to(t, pad.x, 0.65, pad.z); await t.run(300);
      const n = await run(1); t.same([n.esc, n.nw, n.best], [2, 1, 600], 'the same after one on Normal'); t.check(e.coins > 0 && n.coins > e.coins, `two halls pay ${e.coins} coins on Easy and ${n.coins} on Normal`); t.check(e.wide > n.wide * 1.05, `a tile is ${e.wide.toFixed(2)} m wide on Easy and ${n.wide.toFixed(2)} m on Normal`); t.check(e.wait > n.wait + 0.1, `the monster listens for ${e.wait.toFixed(2)} s before it comes on Easy, and for ${n.wait.toFixed(2)} s on Normal`);
    },
    'on the memory bridge the tiles that light up hold you, and the others drop you in the water': async t => {
      await begin(t); const i = await t.eval(() => __hp.W.rooms.findIndex(R => R.boxes.some(b => b.k === 'mem'))); await room(t, i); await t.eval(() => { __hp.S.mons = []; }); await t.run(300);
      // (what a player sees: which tiles glow in one round of the lights)
      const lit = new Set(), tiles = await t.eval(() => __hp.W.boxes.filter(b => b.k === 'mem').map(b => ({ x: (b.x0 + b.x1) / 2, y: b.y1, z: (b.z0 + b.z1) / 2, row: b.row }))), rows = new Set(tiles.map(b => b.row)).size;
      for (let k = 0; k < 60; k++) { await t.run(250); for (const [x, z] of await t.eval(() => { const at = []; __hp.scene.traverse(o => { if (o.isMesh && o.material.color && o.material.color.getHex() === 0x9ffff3 && o.material.opacity > 0.9) at.push([o.position.x, o.position.z]); }); return at; })) { const n = tiles.findIndex(b => Math.hypot(b.x - x, b.z - z) < 0.6); if (n >= 0) lit.add(n); } }
      t.same([lit.size, new Set([...lit].map(n => tiles[n].row)).size], [rows, rows], 'tiles that lit up, and the rows they are in');
      for (const b of tiles) { const n = tiles.indexOf(b); if (b.row % 2 && !lit.has(n)) continue; await t.eval(() => { __hp.S.mons = []; }); await to(t, b.x, b.y + 0.02, b.z); await t.run(1500); const y = await t.eval(() => __hp.G.body.y); if (lit.has(n)) t.check(y > b.y - 0.1, `the tile in row ${b.row + 1} that lit up went down under you by ${(b.y - y).toFixed(1)} m`); else t.check(y < b.y - 0.5, `a dark tile in row ${b.row + 1} held you`); }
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
      // one window at 7.5 pictures a second, the guest's and then the host's: the run's clock keeps time in both, walking covers the usual ground and isn't heard as running, and the host never takes the slow player for a cheat and puts them back; then the same for hopping along (landings are reported in the middle of a step) and for wading while marking spots (sent between two pictures)
      for (const [slow, who] of [[g, 'guest'], [h, 'host']]) {
        await slow.eval(() => { const raf = window.requestAnimationFrame.bind(window); window.__slow = 8; window.requestAnimationFrame = fn => { let k = window.__slow; const f = t => --k > 0 ? raf(f) : fn(t); return raf(f); }; });
        const put = async s => { await h.eval(([u, s]) => { __hp.S.mons = []; Object.assign(__hp.S.pl[u], { x: s[0], y: s[1], z: s[2], has: false, unsup: 0, spr: 0, tp: [__hp.S.pl[u].tp[0] + 1, ...s] }); }, [slow.uid, s]); await slow.eval(() => __hp.setYaw(-Math.PI / 2, 0)); await both(800); };
        const dry = await h.eval(() => { const d = __hp.W.boxes.filter(b => b.k === 'deck').sort((p, q) => (q.x1 - q.x0) - (p.x1 - p.x0))[0]; return [d.x0 + 0.8, d.y1 + 0.02, (d.z0 + d.z1) / 2]; }); await put(dry);
        const at = async () => ({ host: await h.eval(() => __hp.S.t), guest: await g.eval(() => __hp.G.clock), x: await slow.eval(() => __hp.G.body.x), tp: await h.eval(u => __hp.S.pl[u].tp[0], slow.uid), ran: await h.eval(u => __hp.S.pl[u].spr || 0, slow.uid), li: await slow.eval(() => __hp.G.body.li) });
        const near = (v, w, by, text) => a.check(Math.abs(v - w) <= by, `${text}: expected about ${w}, got ${v.toFixed(2)}`), p = await at(); await slow.page.keyboard.down('w'); await both(1500); await slow.page.keyboard.up('w'); const q = await at(); await both(2500); const r = await at();
        near(r.host - p.host, 4, 0.4, `seconds the run moved on in four seconds with a slow ${who}`); near(r.guest - p.guest, 4, 0.4, `seconds the guest's clock moved on in four seconds with a slow ${who}`);
        near(q.x - p.x, 5.8, 0.8, `metres walked in a second and a half by a slow ${who}`); a.same(r.tp, p.tp, `times the host put a slow ${who} back`); near(r.ran - p.ran, 0, 0.01, `seconds of running the host heard while a slow ${who} only walked`);
        // (at every sixth picture these hops come down in the middle of a step; at every eighth they happen to end with the picture)
        await put(dry); await slow.eval(() => { window.__slow = 6; }); const u = await at(), kb = slow.page.keyboard; await kb.down('w'); for (const ms of [250, 300, 350]) { await kb.down(' '); await both(100); await kb.up(' '); await both(ms + 350); } await kb.up('w'); await both(500); const v = await at();
        a.check(v.li - u.li >= 3, `a slow ${who} hopped three times and landed ${v.li - u.li} times`); near(v.ran - u.ran, 0, 0.01, `seconds of running the host heard while a slow ${who} only hopped along`); a.same(v.tp, u.tp, `times the host put a slow ${who} back while hopping`);
        await slow.eval(() => { window.__slow = 8; }); const wet = await h.eval(() => { const W = __hp.W, free = (x, z) => !W.boxes.some(b => x > b.x0 - 0.7 && x < b.x1 + 0.7 && z > b.z0 - 0.7 && z < b.z1 + 0.7); let best = [0]; for (const R of W.rooms.slice(0, 3)) for (let z = R.z0 + 1; z < R.z1 - 1; z += 0.5) for (let x = -12; x < 12; x += 0.5) { let n = 0; while (n < 16 && x + n * 0.5 < 12 && free(x + n * 0.5, z)) n++; if (n > best[0]) best = [n, x + 0.3, z]; } return [best[1], -0.4, best[2]]; }); await put(wet);
        const listen = async () => { const id = await h.eval(() => __hp.S.nid); return () => h.eval(([u, id]) => __hp.S.noise.filter(e => e.u === u && e.id > id).map(e => e.src), [slow.uid, id]); };
        const from = await listen(); await kb.down('w'); for (const ms of [250, 200, 300, 250, 350, 200, 300]) { await kb.press('q'); await both(ms); } await kb.up('w'); await both(400);
        const heard = await from(); a.check(heard.length >= 2 && heard.every(k => k === 'wade'), `a slow ${who} waded along at the usual pace while marking spots, and the host heard: ${heard.join(', ') || 'nothing'}`);
        await slow.eval(() => { window.__slow = 1; }); await both(300);
        if (who === 'host') continue;
        // at the usual speed: a guest who runs through the water is heard running, also when a message goes out right after every report; and one who wades isn't, also when the room's clock is put back
        await put(wet); await g.eval(() => { const N = __hp.Net, u = N.upd; let id = 1000; N.upd = function (o, ago) { u.call(this, o, ago); if ('x' in o) setTimeout(() => u.call(this, { pg: [++id, 0, 0, 0, 0] }), 4); }; window.__quiet = () => { N.upd = u; }; });
        const ran = await listen(); await kb.down('Shift'); await kb.down('w'); await both(2000); await kb.up('w'); await kb.up('Shift'); await g.eval(() => __quiet()); await both(300); const run = await ran();
        a.check(run.filter(k => k === 'wadeRun').length >= 3, `a guest ran through the water for two seconds, sending a message after every report, and the host heard: ${run.join(', ') || 'nothing'}`);
        await put(wet); const waded = await listen(); await kb.down('w'); await both(1000); await g.eval(() => { __hp.Net.offset -= 300; }); await both(1500); await kb.up('w'); await both(300); const wade = await waded(); await g.eval(() => { __hp.Net.offset += 300; });
        a.check(wade.length >= 4 && wade.every(k => k === 'wade'), `a guest waded along at the usual pace while the room's clock was put back by 0.3 s, and the host heard: ${wade.join(', ') || 'nothing'}`);
      }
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
    { name: 'Hard never opens', find: 'const hardUnlocked = s => s.nw >= 2;', put: 'const hardUnlocked = s => s.nw >= 3;', test: 'two Normal escapes open Hard, which pays more, and only a faster escape is the new best' },
    { name: 'any escape is the best time', find: '(!SAVE.best || V.endT < SAVE.best)', put: '(true)', test: 'two Normal escapes open Hard, which pays more, and only a faster escape is the new best' },
    { name: 'Hard pays no more than Normal', find: 'const roomCoins = df => Math.round(TUNING.coinsRoom * DIFFS[df].coin);', put: 'const roomCoins = df => TUNING.coinsRoom;', test: 'two Normal escapes open Hard, which pays more, and only a faster escape is the new best' },
    { name: 'upgrades do nothing', find: 'throwSpeedOf(SAVE.up) * (TOUCH', put: 'throwSpeedOf({ range: 0 }) * (TOUCH', test: 'an upgrade costs more each time, stays yours, and makes you throw farther' },
    { name: 'every level costs the same', find: 'return l >= 3 ? null : UP_COST[l];', put: 'return l >= 3 ? null : UP_COST[0];', test: 'an upgrade costs more each time, stays yours, and makes you throw farther' },
    { name: 'upgrades are forgotten', find: 's.up[u.k] = clamp((o.up && o.up[u.k]) | 0, 0, 3);', put: 's.up[u.k] = 0;', test: 'an upgrade costs more each time, stays yours, and makes you throw farther' },
    { name: 'a pebble makes no noise', find: "what === 'water' ? L.pebbleWater : L.pebbleTile,", put: '0,', test: 'a pebble leads the monster away from you, and a flare stops it' },
    { name: 'a flare does nothing', find: 'm.st = 4; m.t = TUNING.flareStun;', put: '', test: 'a pebble leads the monster away from you, and a flare stops it' },
    { name: 'what you packed is gone when you leave', find: '(SAVE.own[ITEMS[i]] | 0) + left[i], 0, CARRY_MAX)', put: '0, 0, 3)', test: 'closing the page in a run gives back what you packed, less what you threw, and the coins stay' },
    { name: 'what you threw comes back', find: 'const left = packLeft(); for', put: 'const left = G.packed.inv; for', test: 'closing the page in a run gives back what you packed, less what you threw, and the coins stay' },
    { name: 'the menu cannot be left', find: "$('resume').onclick = () => closePanels();", put: "$('resume').onclick = () => {};" },
    { name: 'coins are not saved', find: "const saveSave = () => store.set('hushpools:save', JSON.stringify(SAVE));", put: 'const saveSave = () => {};' },
    { name: 'a teammate cannot be pulled out', find: 'if (T2.rv >= 1) {', put: 'if (T2.rv >= 99) {', test: 'online' },
    { name: 'a moving tile carries you twice as far as it goes', find: 'const dx = g.x0 - p.gx,', put: 'const dx = g.dx,', test: 'a moving tile and a turning plank carry you along' },
    { name: 'a turning plank leaves you behind', find: 'const da = g.ang - p.gx;', put: 'const da = 0;', test: 'a moving tile and a turning plank carry you along' },
    { name: 'a slow screen plays in slow motion in a room', find: 'const dt = Math.min(MOST, (now - last) / 1000);', put: 'const dt = Math.min(G.online ? TICK : MOST, (now - last) / 1000);', test: 'online' },
    { name: 'the steps of one slow picture are all stamped with the same moment', find: 'Net.played = at - left * 1000;', put: 'Net.played = at;', test: 'online' },
    { name: 'a landing is stamped with the end of its step', find: 'sendReport((n - 1 - i) * h);', put: 'sendReport();', test: 'online' },
    { name: 'a message between two pictures is stamped with when it was sent', find: "'x' in o ? this.stamp(ago) : this.same()", put: "'x' in o ? this.stamp(ago) : Math.round(this.now())", test: 'online' },
    { name: 'a message is taken for a report that you stood still', find: "'x' in o ? this.stamp(ago) : this.same()", put: 'this.stamp(ago)', test: 'online' },
    { name: 'reports are squeezed together when the clock is put back', find: 'Math.max(1, Math.floor((made - this.made) * 0.9))', put: '1', test: 'online' },
    { name: 'a landing on the rim is silent', find: "return edgeDist(sup, x, z) < TUNING.edgeMargin ? 'edge' : '';", put: "return '';", test: 'a landing in the middle of a tile is silent and one on its rim is heard, so is running but not walking' },
    { name: 'every landing is heard', find: "return edgeDist(sup, x, z) < TUNING.edgeMargin ? 'edge' : '';", put: "return 'edge';", test: 'a landing in the middle of a tile is silent and one on its rim is heard, so is running but not walking' },
    { name: 'nobody hears you run', find: "sup.k !== 'mover' && dt > 0 && hd / Math.max(dt, 0.03) > TUNING.walk * 1.2", put: "sup.k !== 'mover' && dt > 0 && hd / Math.max(dt, 0.03) > TUNING.walk * 9", test: 'a landing in the middle of a tile is silent and one on its rim is heard, so is running but not walking' },
    { name: 'another door is the open one', find: 'R.exitX = doors[real];', put: 'R.exitX = doors[(real + 1) % doors.length];', test: 'one of the three doors is open, and a hall pays once, also after a wipe' },
    { name: 'a hall pays again every time you come in', find: 'if (R.i > S.cp && P.z < R.z0 + DECK && P.y >= TOP - 0.05) {', put: 'if (R.i < S.cp) S.cp = R.i; if (R.i > S.cp && P.z < R.z0 + DECK && P.y >= TOP - 0.05) {', test: 'one of the three doors is open, and a hall pays once, also after a wipe' },
    { name: 'Easy counts for Hard', find: 'if (V.df === 1) SAVE.nw++;', put: 'if (V.df <= 1) SAVE.nw++;', test: 'Easy: bigger tiles, a slower monster and fewer coins, and an escape that does not count for Hard' },
    { name: 'Easy pays as much as Normal', find: 'const roomCoins = df => Math.round(TUNING.coinsRoom * DIFFS[df].coin);', put: 'const roomCoins = df => Math.round(TUNING.coinsRoom * DIFFS[Math.max(1, df)].coin);', test: 'Easy: bigger tiles, a slower monster and fewer coins, and an escape that does not count for Hard' },
    { name: 'the monster is as quick on Easy', find: 'm.t = T.react * D.react / hallK(S.df, m.room);', put: 'm.t = T.react / hallK(S.df, m.room);', test: 'Easy: bigger tiles, a slower monster and fewer coins, and an escape that does not count for Hard' },
    { name: 'the wrong tiles of the memory bridge light up', find: 'e.d.safe && lit === b.row ? 0.95', put: '!e.d.safe && lit === b.row ? 0.95', test: 'on the memory bridge the tiles that light up hold you, and the others drop you in the water' },
    { name: 'every tile of the memory bridge holds', find: 'if (d.down <= 0 && stand) { d.t += dt; if (d.t > 0.12)', put: 'if (d.down <= 0 && stand) { d.t += dt; if (d.t > 99)', test: 'on the memory bridge the tiles that light up hold you, and the others drop you in the water' },
  ],
};
