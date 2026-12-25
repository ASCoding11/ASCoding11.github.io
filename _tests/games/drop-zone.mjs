// Battle Royale
// straight onto the island beside a chest, without the flight; the bots are taken out of the plane and stand still far away, with nothing in their hands
const land = async t => {
  await t.press('#play'); await t.needs(() => __dz.inMatch && __dz.matchT() > 0.5, 9000, 'the match never began');
  await t.eval(() => {
    const c = window.__c = __dz.chests.find(c => c.present); __dz.teleport(c.x - Math.sin(c.yaw) * 1.6, c.z - Math.cos(c.yaw) * 1.6, c.y);
    for (const b of __dz.bots.values()) { b.st = 'ground'; b.local = false; b.pos.set(c.x < 120 ? 200 : 40, 0, c.z < 120 ? 200 : 40); b.pos.y = __dz.groundAt(b.pos.x, b.pos.z, 200); }
  }); await t.run(200);
};
// bots out of the match one by one, by another bot's hand, until n are left
const leave = (t, n) => t.eval(n => { const l = [...__dz.bots.values()]; for (const b of l.slice(n)) __dz.damageEntity(b, 999, false, l[0].id, b.pos.clone(), 'ar'); return __dz.aliveIds().length; }, n);
// one bot held seven metres in front of you on open ground, and your own gun turned to it
const foe = t => t.eval(() => {
  const D = __dz, p = D.player, b = window.__b = [...D.bots.values()].find(b => b.alive), g = (x, z) => D.groundAt(x, z, 200), V = (x, y, z) => p.pos.clone().set(x, y, z); let at = null;
  for (let x = 50; x < 190 && !at; x += 5) for (let z = 50; z < 190 && !at; z += 5) {
    const y = g(x, z); if (y < 3 || [-5, -2, 2, 4, 7].some(d => Math.abs(g(x, z + d) - y) > 0.3)) continue;
    if ([-1, 0, 1].every(s => [0.6, 1.4, 2.4].every(h => D.lineClear(V(x + s, y + h, z - 5), V(x + s, y + h, z + 8))))) { at = [x, y, z + 7]; D.teleport(x, z, y); }
  }
  if (at) window.__pin = setInterval(() => { b.st = 'ground'; b.local = b.present = b.hittable = true; b.pos.set(...at); b.vel.set(0, 0, 0); b.inv = [null, null, null, null]; if (window.__aim) D.aimAt(b); }, 16); return !!at;
});
// on open ground with nothing lying about: only what a test puts there can be picked up
const field = async t => { await land(t); t.need(await foe(t), 'no clear ground for a bot'); await t.eval(() => { __dz.chests.forEach(c => { c.present = false; }); __dz.items.clear(); __dz.itemList.length = 0; }); await t.run(50); };
const hit = (t, who, amt, by) => t.eval(([who, amt, by]) => { const D = __dz, e = who === 'me' ? D.player : D.bots.get(who); D.damageEntity(e, amt, false, by, e.pos.clone(), 'ar'); }, [who, amt, by]);
const mode = (id, opts) => ({ flags: { 'driftfall:mode': id, ['driftfall:opts:' + id]: JSON.stringify(opts || {}) } });

export default {
  ready: () => window.__dz && !document.querySelector('#menu').hidden,
  start: async t => { await t.press('#play'); await t.needs(() => __dz.inMatch && __dz.matchT() > __dz.busLine.tIn, 15000, 'the plane never set off'); },
  playing: () => __dz.state === 'playing' && __dz.inMatch && __dz.player.alive && document.querySelector('#pause').hidden,
  now: () => { const p = __dz.player; return [p.pos.x, p.pos.y, p.pos.z, __dz.matchT()].map(v => +v.toFixed(2)); },
  play: async t => {
    if (t.touch) { await t.run(1500); await t.drag(...await t.mid('#tJump'), ...await t.mid('#tJump'), 150); await t.needs(() => __dz.player.st === 'fall', 1000, 'Jump did not leave the plane'); const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 10, y - 45, 1500); }
    else { await t.run(1500); await t.key(' ', 100); await t.needs(() => __dz.player.st === 'fall', 1000, 'Space did not leave the plane'); await t.key('w', 1500); }
    await t.needs(() => __dz.player.st === 'ground', 40000, 'never landed'); if (t.touch) { const [x, y] = await t.mid('#tStick'); await t.drag(x, y, x + 10, y - 45, 700); } else await t.key('w', 700);
  },
  pause: t => (t.touch ? t.press('#tPause') : t.eval(() => document.exitPointerLock())), paused: () => !document.querySelector('#pause').hidden, resume: t => t.press('#resume'),
  more: t => t.run(700),

  restart: async t => { await t.eval(() => { const p = __dz.player; __dz.damageEntity(p, 999, false, [...__dz.bots.keys()][0], p.pos.clone(), 'ar'); }); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'the end screen never came'); await t.fits('the end screen'); await t.run(300); await t.press('#again'); await t.needs(() => __dz.inMatch && __dz.matchT() < 3 && __dz.player.alive, 3000, 'Play again started nothing'); },
  fresh: () => __dz.player.alive && __dz.player.hp === 100 && __dz.myKills === 0 && __dz.player.st === 'bus' && __dz.aliveIds().length === 12 && document.querySelector('#end').hidden,
  toSave: async t => { await t.load(true); await t.press('#modePick button:nth-child(5)'); await t.page.fill('#name', 'Gale'); },
  saves: ['driftfall:mode', 'driftfall:name', 'driftfall:col'], saved: () => [document.querySelector('#name').value, document.querySelector('#modePick [aria-checked=true]').textContent, __dz.modePref],

  rules: {
    'a chest gives you a loaded gun': async t => {
      await land(t); t.same(await t.eval(() => [__dz.player.inv.filter(Boolean).length, __c.open]), [0, false], 'your things and the chest at the start'); t.check(await t.seen('#prompt'), 'nothing on screen says the chest can be opened'); await t.key('g', 60); t.check(await t.eval(() => __c.open), 'G did not open the chest beside you');
      await t.eval(() => { const i = [...__dz.items.values()].find(i => __dz.WEAP[i.t] && Math.hypot(i.x - __c.x, i.z - __c.z) < 3 && Math.abs(i.y - __c.y) < 2); if (i) __dz.teleport(i.x, i.z, i.y); }); await t.run(100); for (let i = 0; i < 4 && !await t.eval(() => __dz.player.inv.some(s => s && __dz.WEAP[s.t])); i++) { await t.key('g', 60); await t.run(400); }
      const got = await t.eval(() => { const s = __dz.player.inv.find(s => s && __dz.WEAP[s.t]); return s && [s.n, __dz.WEAP[s.t].mag]; }); t.need(got, 'no gun came out of the chest'); t.same(got[0], got[1], 'rounds in the gun from the chest');
    },
    'a win brings the view round to your face while you celebrate, and the end screen waits for it': async t => {
      await field(t); const look = () => t.eval(() => { const D = __dz, p = D.player, c = D.camera.position, L = Math.hypot(c.x - p.pos.x, c.z - p.pos.z), hand = k => { const e = p.model.userData.bones[2 + k].matrixWorld.elements; return e[5]; }; p.model.updateMatrixWorld(true); return { front: -(Math.sin(p.yaw) * (c.x - p.pos.x) + Math.cos(p.yaw) * (c.z - p.pos.z)) / L, arms: Math.max(hand(0), hand(1)), bar: getComputedStyle(document.querySelector('#slots')).visibility, end: !document.querySelector('#end').hidden }; });
      await leave(t, 1); await t.needs(() => __dz.matchT() > 6.2, 9000, 'the match never got going'); const b = await t.eval(() => __b.id), was = await look(); t.check(was.front < 0 && was.bar === 'visible', 'the camera is not behind you before the win: ' + JSON.stringify(was)); await hit(t, b, 999, 'me');
      const seen = []; for (let i = 0; i < 9; i++) { await t.run(400); seen.push(await look()); } const last = seen.at(-1); t.check(last.front > 0.6, 'the camera is not in front of you 3.6 s after the win: ' + last.front); t.same([last.bar, last.end], ['hidden', false], 'the hotbar, and the end screen, 3.6 s after the win'); t.check(Math.min(...seen.map(s => s.arms)) < -0.3, 'your arms never went up: ' + seen.map(s => s.arms.toFixed(2)));
      await t.run(1600); t.same([await t.eval(() => !document.querySelector('#end').hidden && document.querySelector('#end').classList.contains('hero')), await t.text('#endTitle')], [true, 'VICTORY'], 'the end screen beside you, 5.2 s after the win');
    },
    'knocked out, the view turns to whoever did it, and you read how far off they were and what they had left': async t => {
      await field(t); const b = await t.eval(() => __b.id), to = () => t.eval(() => { const D = __dz, c = D.camera, e = c.matrixWorld.elements, b = __b.pos, x = b.x - c.position.x, z = b.z - c.position.z, L = Math.hypot(x, z), F = Math.hypot(e[8], e[10]); return -(e[8] * x + e[10] * z) / L / F; });
      await t.eval(() => { __dz.player.yaw = 0; __b.hp = 41; __b.sh = 0; }); await t.run(100); const was = await to(); t.check(was < 0.2, 'you were looking at them already: ' + was); await hit(t, 'me', 999, b); await t.run(300); t.check(/ 7 m/.test(await t.text('#banner')), 'the distance is not in the message: ' + await t.text('#banner'));
      await t.run(1500); const now = await to(); t.check(now > 0.95, 'the view did not turn to them: ' + now); await t.run(1400); t.check(/41 health left/.test(await t.text('#endMsg')), 'what they had left is not on the end screen: ' + await t.text('#endMsg'));
    },
    'the last one standing wins': async t => {
      await land(t); await t.eval(() => __dz.give('ar', 1)); t.same(await leave(t, 2), 3, 'left after nine went out'); await t.run(300); t.same(await t.text('#aliveN'), '3', 'left, on the screen'); await t.run(7000); t.same(await t.eval(() => __dz.MS.ph), 'play', 'the match with three left');
      await leave(t, 1); t.need(await foe(t), 'no clear ground for the last bot'); await t.key('1'); await t.eval(() => { window.__aim = true; }); await t.run(400); await t.page.mouse.down(); t.check(await t.until(() => !__b.alive, 6000), 'six seconds of fire from seven metres did not bring the last bot down'); await t.page.mouse.up(); t.same(await t.text('#killN'), '1', 'knockouts on the screen');
      await t.needs(() => !document.querySelector('#end').hidden, 6000, 'the match did not end with one left'); t.same([await t.text('#endTitle'), await t.text('#eKills')], ['VICTORY', '1'], 'the end screen');
    },
    'the storm hurts outside the circle, not inside, and can put you out': async t => {
      await land(t); await t.eval(() => { __dz.MS.t0 -= 215000 - __dz.matchT() * 1000; }); await t.run(100); await t.eval(() => { const s = __dz.stormAt(__dz.matchT()); __dz.teleport(s.x, s.z); }); await t.run(2500); t.same(await t.eval(() => __dz.player.hp), 100, 'health after two seconds inside the circle');
      await t.eval(() => { const s = __dz.stormAt(__dz.matchT()), d = s.x > 120 ? -1 : 1; __dz.teleport(s.x + d * (s.r + 30), s.z); }); await t.run(3050); t.same(await t.eval(() => __dz.player.hp), 88, 'health after three seconds outside it, with the storm at 4 a second'); t.check(/IN THE STORM/.test(await t.text('#stormWarn')), 'nothing on the screen warns of the storm');
      await t.eval(() => { __dz.player.hp = 5; }); await t.needs(() => !__dz.player.alive, 2500, 'the storm never put you out'); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'the end screen never came'); t.same([await t.text('#endTitle'), await t.text('#eKills')], ['#12', '0'], 'your place and knockouts, first out of twelve');
    },
    'a wall costs ten scrap, and there is none without': async t => {
      await land(t); await t.eval(() => { const s = [...Array(400)].map((_, i) => [40 + i % 20 * 8, 40 + (i / 20 | 0) * 8]).find(([x, z]) => { __dz.teleport(x, z); __dz.player.yaw = 0; __dz.player.pitch = 0; __dz.updateCamera(0); return __dz.terrainH(x, z) > 1 && __dz.specValid(__dz.playerBuildSpec('wall')); }); window.__s = s; }); t.need(await t.eval(() => !!__s), 'no place for a wall'); await t.run(200);
      t.same(await t.eval(() => [__dz.player.mats, __dz.pieces.size]), [30, 0], 'scrap and walls at the start'); await t.key('q'); await t.page.mouse.down(); await t.run(60); await t.page.mouse.up(); await t.run(100); t.same(await t.eval(() => [__dz.player.mats, [...__dz.pieces.values()].map(p => p.spec.kind)]), [20, ['wall']], 'scrap and builds after one wall'); t.same(await t.text('#mats'), '20', 'scrap on the screen');
      await t.eval(() => { __dz.player.mats = 9; __dz.player.yaw += Math.PI / 2; }); await t.run(100); await t.page.mouse.down(); await t.run(60); await t.page.mouse.up(); await t.run(100); t.same(await t.eval(() => [__dz.player.mats, __dz.pieces.size]), [9, 1], 'scrap and builds after trying with nine');
    },
    'in Duos the last fight ends with the winners\' dance, also when you were out long before': { spec: mode('du'), test: async t => {
      await land(t); await t.needs(() => __dz.matchT() > 6.3, 9000, 'the match never got going');
      await t.eval(() => { const D = __dz, me = D.roster[0], mt = D.teamOf(me), P = D.player.pos.clone(), foes = D.roster.filter(i => D.teamOf(i) !== mt), wt = D.teamOf(foes[0]), up = D.roster.filter(i => i !== me && (D.teamOf(i) === mt || D.teamOf(i) === wt)); window.__mate = up.find(i => D.teamOf(i) === mt); window.__foe = foes[0];
        up.forEach((id, k) => { const b = D.entById(id); D.teleport(P.x + 6 + 3 * k, P.z + 6); b.pos.copy(D.player.pos); b.st = 'ground'; b.onGround = b.present = true; }); D.teleport(P.x, P.z); for (const id of foes) if (!up.includes(id)) D.die(D.entById(id), '', 'ar'); D.die(D.player, __foe, 'ar'); });
      await t.run(5000); t.check(await t.eval(() => document.querySelector('#end').hidden), 'the end screen came while your team-mate was still in');
      await t.eval(() => __dz.die(__dz.entById(__mate), __foe, 'ar')); await t.run(2500); t.same(await t.eval(() => [document.querySelector('#end').hidden, __dz.cheerC.on]), [true, true], 'after the last knockout: no end screen yet, the winner in the picture');
      await t.needs(() => !document.querySelector('#end').hidden, 4000, 'the end screen never came'); t.same(await t.text('#endTitle'), '#2', 'your place'); } },
    'bots in practice find their way down from upstairs, and up to a chest on the floor above': async t => {
      await field(t);
      const n = await t.eval(() => { const D = __dz, bots = [...D.bots.values()].filter(b => b !== __b), up = D.chests.filter(c => D.bldAt(c.x, c.z)).sort((a, b) => (b.y - D.walkH(b.x, b.z)) - (a.y - D.walkH(a.x, a.z))), jobs = []; clearInterval(__pin); __b.local = false; D.player.god = true;
        const free = c => [[1.3, 0], [-1.3, 0], [0, 1.3], [0, -1.3]].map(([a, b]) => ({ x: c.x + a, y: D.groundAt(c.x + a, c.z + b, c.y + 0.6), z: c.z + b })).filter(p => Math.abs(p.y - c.y) < 0.3), put = (b, p, g) => { b.local = b.alive = b.present = true; b.alive = b.present = true; b.st = 'ground'; b.float = b.glide = false; b.pos.set(p.x, p.y, p.z); b.vel.set(0, 0, 0); b.inv = [null, null, null, null]; b.ai.target = null; b.ai.bad.clear(); D.setGoal(b, g); jobs.push({ b, g }); };
        for (const c of up) { const B = D.bldAt(c.x, c.z), d = B.doors[0], p = free(c).find(p => D.inPath(B, p, { x: 120, z: 120 }, 0, true)); if (!p || !d) continue; const out = { x: d.out.x, y: D.groundAt(d.out.x, d.out.z, D.walkH(d.out.x, d.out.z) + 0.6), z: d.out.z };
          if (bots.length > 1) put(bots.pop(), p, { x: out.x, z: out.z, item: { id: 'none', x: out.x, y: out.y, z: out.z } }); if (bots.length && D.inPath(B, out, c, c.y, false)) put(bots.pop(), out, { x: c.x, z: c.z, item: { id: 'none', x: c.x, y: c.y, z: c.z } }); if (!bots.length) break; }
        window.__jobs = jobs; window.__hold = setInterval(() => { for (const { b, g } of jobs) { b.ai.think = 9; b.ai.target = null; b.hp = 100; if (Math.hypot(b.pos.x - g.x, b.pos.z - g.z) < 2 && Math.abs(b.pos.y - g.item.y) < 1.3) b.there = true; } }, 16); return jobs.length; });
      t.check(n >= 6, 'only ' + n + ' bots could be set on their way'); await t.run(16000); const late = await t.eval(() => { clearInterval(__hold); return __jobs.filter(j => !j.b.there).map(j => j.b.pos.toArray().map(v => v.toFixed(1)).join(',') + ' to ' + [j.g.x, j.g.item.y, j.g.z].map(v => v.toFixed(1)).join(',')); });
      t.check(late.length === 0, late.length + ' of ' + n + ' bots never got there: ' + late.join(' | '));
    },
    'bots in practice break through builds in front of a door, get in past a boulder, and open no chest through a roof': async t => {
      await field(t);
      const n = await t.eval(() => { const D = __dz, bots = [...D.bots.values()].filter(b => b !== __b), jobs = []; clearInterval(__pin); __b.local = false; D.player.god = true;
        const put = (name, x, y, z, g) => { const b = bots.pop(); b.local = b.alive = b.present = true; b.st = 'ground'; b.float = b.glide = false; b.pos.set(x, y, z); b.vel.set(0, 0, 0); b.inv = [null, null, null, null]; b.ai.target = null; b.ai.bad.clear(); D.setGoal(b, g); jobs.push({ b, g, name }); }, to = (x, y, z) => ({ x, z, item: { id: 'none', x, y, z } });
        // a row of walls, two high, five metres from a bot that has twelve more to go to the door
        for (const [x, z, dx, dz] of [[64, 65.6, 46, 65.6], [177.6, 64, 177.6, 82]]) { const V = Math.abs(dx - x) > Math.abs(dz - z), mx = x + (dx - x) * 5 / 18, mz = z + (dz - z) * 5 / 18, dir = V ? 2 : 1; for (let k = -3; k <= 3; k++) { const X = Math.floor(mx / 4) + (V ? 0 : k), Z = Math.floor(mz / 4) + (V ? k : 0), L = Math.floor(D.walkH(X * 4 + 2, Z * 4 + 2) / 4 + 0.05); for (const l of [L, L + 1]) D.tryBuild(D.landFit(D.wallSpec(X, Z, dir, l)), null, true, 'zz'); }
          const d = D.buildings.flatMap(B => B.doors).sort((a, b) => Math.hypot(a.out.x - dx, a.out.z - dz) - Math.hypot(b.out.x - dx, b.out.z - dz))[0].in; put('walls', x, D.groundAt(x, z, D.walkH(x, z) + 0.6), z, to(d.x, D.groundAt(d.x, d.z, D.walkH(x, z) + 1), d.z)); }
        // the building with a boulder before its only door
        const c = D.chestSpots[30]; put('boulder', 118, D.groundAt(118, 198, D.walkH(118, 198) + 0.6), 198, to(c.x, c.y, c.z));
        // on the roof over a chest that stands on the ground, three metres to the side
        const low = D.chests[34]; low.present = true; low.open = false; const y = D.groundAt(low.x - 3, low.z, 200); put('roof', low.x - 3, y, low.z, { x: low.x, z: low.z, chest: low }); window.__low = [low, y - low.y];
        window.__jobs = jobs; window.__hold = setInterval(() => { for (const j of jobs) { const { b, g } = j; b.ai.think = 9; b.ai.target = null; b.hp = 100; if (g.item && b.ai.goal === g && Math.hypot(b.pos.x - g.x, b.pos.z - g.z) < 2.2 && Math.abs(b.pos.y - g.item.y) < 1.3) j.there = true; if (g.chest && low.open && j.from == null) j.from = b.pos.y - low.y; } }, 16); return [jobs.length, D.pieces.size, __low[1]]; });
      t.check(n[1] >= 20 && n[2] > 3, `the walls or the roof are not there: ${n}`); await t.run(14000);
      const end = await t.eval(() => { clearInterval(__hold); return __jobs.map(j => [j.name, !!j.there, j.from == null ? null : +j.from.toFixed(1), j.b.pos.toArray().map(v => v.toFixed(1)).join(','), Math.hypot(j.b.pos.x - j.g.x, j.b.pos.z - j.g.z)]); });
      for (const [name, there, from, at, off] of end) name === 'roof' ? (t.check(from === null || from < 2.3, `the chest was opened from ${from} m above it`), t.check(from !== null || off > 2, `the bot stands on the roof over the chest for good, at ${at}`)) : t.check(there, `${name}: the bot never got in, it is at ${at}`);
    },
    'in Duos a knocked-down team-mate can be picked up, and you are out only when both are down': { spec: mode('du'), test: async t => {
      await field(t); const [mate, other] = await t.eval(() => { const D = __dz, tm = D.teamOf(D.roster[0]); return [[...D.bots.keys()].find(id => D.teamOf(id) === tm), [...D.bots.keys()].find(id => D.teamOf(id) !== tm)]; }), at = who => t.eval(who => { const e = who === 'me' ? __dz.player : __dz.bots.get(who); return [e.alive, !!e.dn, Math.round(e.hp)]; }, who), left = () => t.eval(() => __dz.aliveIds().length);
      t.need(await t.eval(id => __b.id === id, mate), 'the bot in front of you is not your team-mate'); await t.eval(() => { const b = __b.pos; __dz.teleport(b.x, b.z - 1.5, b.y); }); await hit(t, mate, 50, 'me'); t.same(await at(mate), [true, false, 100], 'your team-mate after a shot of yours: up, not down, health'); await hit(t, mate, 500, other); t.same([await at(mate), await left()], [[true, true, 100], 12], 'your team-mate after another team shot it, and how many are left');
      await t.page.keyboard.down('g'); await t.run(3700); t.same((await at(mate))[1], true, 'your team-mate, still down after 3.7 seconds of picking up'); await t.run(500); await t.page.keyboard.up('g'); t.same(await at(mate), [true, false, 30], 'your team-mate after 4.2 seconds: picked up with a little health'); await hit(t, 'me', 500, other); t.same((await at('me')).slice(0, 2), [true, true], 'you, shot with your team-mate up: down, not out'); await t.run(2000); const hp = (await at('me'))[2]; t.check(hp < 97 && hp > 85, `health after two seconds down is ${hp}`);
      await hit(t, mate, 500, other); await t.run(100); t.same([(await at(mate))[0], (await at('me'))[0], await left()], [false, false, 10], 'the two of you with both down, and how many are left'); await t.needs(() => !document.querySelector('#end').hidden, 6000, 'the end screen never came'); t.same(await t.text('#endTitle'), '#6', 'your team’s place, first out of six');
    } },
    'in Box Fights the side left standing takes the round, everyone starts the next one whole, and three rounds win': { spec: mode('bf', { ts: 1, fn: 3, bo: 1 }), test: async t => {
      await t.press('#play'); await t.needs(() => __dz.GM === 'bf' && __dz.inMatch && __dz.matchT() < -1, 9000, 'no countdown to the first round'); const bot = await t.eval(() => __dz.bots.keys().next().value), me = () => t.eval(() => { const p = __dz.player; return [p.alive, p.hp, p.sh, p.mats, p.inv.filter(Boolean).length, __dz.aliveIds().length]; }), fresh = await me();
      await hit(t, 'me', 60, bot); t.same(await me(), fresh, 'you after a shot in the countdown'); const round = async (loser, by, score) => { await t.needs(() => __dz.MS.ph === 'play' && __dz.matchT() > 0, 9000, 'the round never began'); t.same(await me(), fresh, `you at the start of the round that ends ${score}`); await hit(t, 'me', 7, bot); await t.eval(() => { __dz.player.mats = 0; }); await hit(t, loser, 500, by); await t.run(1100); t.same([await t.eval(() => __dz.MS.ph), (await t.text('#mb1')).replace(/[^\d–]/g, '')], ['end', score], 'the round, and the score on the screen'); };
      await round(bot, 'me', '1–0'); await round('me', bot, '1–1'); await round(bot, 'me', '2–1'); await round(bot, 'me', '3–1'); await t.needs(() => !document.querySelector('#end').hidden, 5000, 'no end screen after the third round won'); t.same([await t.text('#endTitle'), await t.text('#eTime'), await t.text('#eKills')], ['VICTORY', '3', '3'], 'the end screen: result, rounds won, knockouts');
    } },
    'a shield takes the hit first, a Bandage heals after its time, and a reload uses what you carry': async t => {
      await field(t); const me = () => t.eval(() => { const p = __dz.player; return [Math.round(p.hp), Math.round(p.sh)]; }), bag = () => t.eval(() => [__dz.player.inv.map(s => s && s.n), __dz.player.ammo.M]), { heal, use, fizz, mag, load } = await t.eval(() => ({ heal: __dz.HEALS.bd.hp, use: __dz.HEALS.bd.use * 1000, fizz: __dz.HEALS.sf.use * 1000, mag: __dz.WEAP.ar.mag, load: __dz.WEAP.ar.reload * 1000 })), hold = async ms => { await t.page.mouse.down(); await t.run(ms); await t.page.mouse.up(); };
      await t.eval(() => { const D = __dz, p = D.player; clearInterval(__pin); __b.local = false; __b.inv = [null, null, null, null]; p.inv = [null, null, null, null]; D.give('ar', 0); D.give('bd'); D.give('sf'); D.give('sf'); p.hp = 60; p.sh = 30; p.ammo.M = 10; p.inv[0].n = 2; }); await hit(t, 'me', 40, 'b0'); t.same(await me(), [50, 0], 'health and shield, 60 and 30 before, after a hit of 40');
      await t.key('2'); await t.run(300); await t.page.mouse.down(); await t.run(use - 200); t.same(await me(), [50, 0], 'health just before the Bandage is on'); await t.run(300); await t.page.mouse.up(); t.same([await me(), (await bag())[0]], [[50 + heal, 0], [2, null, 2, null]], 'health after the Bandage, and what is left in the four slots'); await t.eval(() => { __dz.player.sh = 90; }); await t.key('3'); await t.run(300); await hold(fizz + 100); t.same([await me(), (await bag())[0]], [[50 + heal, 100], [2, null, 1, null]], 'health and shield after a Shield Fizz with 90, and the slots');
      await t.key('1'); await t.run(300); await t.key('r'); await t.run(load - 200); t.same(await bag(), [[2, null, 1, null], 10], 'rounds in the gun and in the bag just before the reload is done'); await t.run(300); t.same(await bag(), [[12, null, 1, null], 0], 'rounds in the gun and in the bag after reloading with ten left'); t.check(mag > 12, 'this gun holds twelve or fewer: give the test another'); await t.key('r'); await t.run(load + 100); t.same(await bag(), [[12, null, 1, null], 0], 'rounds after reloading with none left');
    },
    'whoever you knock out drops what they had, you pick it up by walking over it, and with full hands G swaps': async t => {
      await field(t); const things = () => t.eval(() => __dz.itemList.map(i => [i.t, i.r | 0, i.n]).sort()), have = () => t.eval(() => { const p = __dz.player; return [p.inv.map(s => s && [s.t, s.r, s.n]), p.ammo.M, p.mats]; });
      await t.eval(() => { const D = __dz, b = __b, p = D.player; clearInterval(__pin); b.local = false; b.inv = [{ t: 'hr', r: 3, n: 7 }, null, { t: 'bd', r: 0, n: 4 }, null]; b.ammo = { L: 0, M: 45, S: 0, H: 0 }; b.mats = 40; p.inv = [null, null, null, null]; p.ammo.M = 5; p.mats = 30; }); const b = await t.eval(() => __b.id); await hit(t, b, 500, 'me'); await t.run(100); t.same(await things(), [['aM', 0, 45], ['bd', 0, 4], ['hr', 3, 7], ['mt', 0, 20]], 'what lies there after the knockout: half the scrap, and everything else'); t.same(await t.text('#killN'), '1', 'knockouts on the screen');
      await t.key('w', 300); t.same(await have(), [[null, null, null, null], 5, 30], 'what you have before you get there'); for (let i = 0; i < 4; i++) { await t.eval(() => { const i = __dz.itemList[0]; if (i) __dz.teleport(i.x, i.z, i.y); }); await t.run(250); } const got = await have(); t.same([got[0].filter(Boolean).sort(), got[1], got[2], await things()], [[['bd', 0, 4], ['hr', 3, 7]], 50, 50, []], 'what you have after walking over it all, and what still lies there');
      await t.eval(() => { const D = __dz, p = D.player; p.inv = ['ar', 'sm', 'sg', 'pi'].map(t => ({ t, r: 0, n: 1 })); D.selectSlot(p, -1); D.addItem({ id: 'test1', t: 'sr', r: 4, n: 3, x: p.pos.x + 0.5, y: p.pos.y, z: p.pos.z }); }); await t.key('2'); await t.run(500); t.same(await things(), [['sr', 4, 3]], 'the sniper on the ground with your four slots full'); await t.key('g'); await t.run(200); t.same([(await have())[0], await things()], [[['ar', 0, 1], ['sr', 4, 3], ['sg', 0, 1], ['pi', 0, 1]], [['sm', 0, 1]]], 'your slots after G, and what you put down');
    },
  },
  online: {
    join: async (t, room) => { await t.page.fill('#name', t.uid.slice(0, 8)); await t.page.fill('#room', room); await t.press('#joinRoom'); await t.needs(() => __dz.lobbyShown, 12000, 'could not get into the room'); },
    players: () => (__dz.lobbyShown ? document.querySelectorAll('#plist li').length : __dz.aliveIds().length),
    then: async (a, b, both) => {
      a.need(await both(9000, async () => await a.seen('#startMatch') || await b.seen('#startMatch')), 'nobody in the room can start the match'); await ((await a.seen('#startMatch')) ? a : b).press('#startMatch'); a.need(await both(15000, async () => await a.eval(() => __dz.inMatch && __dz.matchT() > 1) && await b.eval(() => __dz.inMatch && __dz.matchT() > 1)), 'the match never started in both windows'); a.same(await a.eval(() => __dz.MS.sd), await b.eval(() => __dz.MS.sd), 'the island in the two windows');
      const at = await a.eval(() => { __dz.teleport(120, 120); const p = __dz.player.pos; __dz.give('ar', 1); return [p.x, p.y, p.z]; }), to = await a.eval(() => { const p = __dz.player.pos, f = p.clone(); f.y += 1.4; for (let k = 0; k < 32; k++) { const g = k * Math.PI / 16, x = p.x + Math.sin(g) * 7, z = p.z + Math.cos(g) * 7, y = __dz.groundAt(x, z, p.y + 1), q = p.clone().set(x, y + 1.4, z); if (Math.abs(y - p.y) < 1.2 && __dz.lineClear(f, q)) return [x, z, y]; } return null; }); a.need(to, 'no clear ground at the middle of the island ' + at);
      await b.eval(([x, z, y]) => __dz.teleport(x, z, y), to); await both(6500); await a.eval(() => { const e = [...__dz.remotes.values()][0]; window.__pin = setInterval(() => __dz.aimAt(e), 16); }); await a.key('1'); await both(400); await a.page.mouse.down(); a.check(await both(6000, () => b.eval(() => !__dz.player.alive)), 'six seconds of fire in one window did not bring down the player in the other'); await a.page.mouse.up();
      await both(5000); a.same([await a.text('#endTitle'), await b.text('#endTitle')], ['VICTORY', '#2'], 'how it ended in the two windows');
    },
  },
  breaks: [
    { name: 'nobody can be picked up', find: 'if(e.revT>=REV_T){', put: 'if(e.revT>=99){', test: 'in Duos a knocked-down team-mate can be picked up, and you are out only when both are down' },
    { name: 'a knockdown in Duos is the end', find: 'if(SQ&&!e.dn&&mateUp(e)){', put: 'if(false){', test: 'in Duos a knocked-down team-mate can be picked up, and you are out only when both are down' },
    { name: 'team-mates can shoot each other', find: 'if(shooterId!==v&&teamOf(shooterId)!=null&&teamOf(shooterId)===teamOf(v))return}', put: '}', test: 'in Duos a knocked-down team-mate can be picked up, and you are out only when both are down' },
    { name: 'the wrong side gets the round', find: "return a?'0':b?'1':''}", put: "return a?'1':b?'0':''}", test: 'in Box Fights the side left standing takes the round, everyone starts the next one whole, and three rounds win' },
    { name: 'a series never ends', find: 'fin=s[+w]>=fn}', put: '}', test: 'in Box Fights the side left standing takes the round, everyone starts the next one whole, and three rounds win' },
    { name: 'the shield is no use', find: 'sd=Math.min(e.sh,amt);e.sh-=sd}', put: '}', test: 'a shield takes the hit first, a Bandage heals after its time, and a reload uses what you carry' },
    { name: 'a reload fills the gun from nothing', find: 'const k=Math.min(w.mag-s.n,e.ammo[w.am]);', put: 'const k=w.mag-s.n;', test: 'a shield takes the hit first, a Bandage heals after its time, and a reload uses what you carry' },
    { name: 'knocked-out players drop nothing', find: "const drops=GM==='br'?deathDrops(e):[];", put: 'const drops=[];', test: 'whoever you knock out drops what they had, you pick it up by walking over it, and with full hands G swaps' },
    { name: 'G does not swap', find: 'else swapPick(e,it);', put: '', test: 'whoever you knock out drops what they had, you pick it up by walking over it, and with full hands G swaps' },
    { name: 'bots know no way indoors', find: 'const inOn=()=>!online&&!arenaOn;', put: 'const inOn=()=>false;', test: 'bots in practice find their way down from upstairs, and up to a chest on the floor above' },
    { name: 'bots go round and round before a wall', find: '&&inAgain(b)){}   // (indoors: look again from here)', put: '&&inAgain(b,true)){}', test: 'bots in practice break through builds in front of a door, get in past a boulder, and open no chest through a roof' },
    { name: 'a boulder shuts a building', find: 'if(!post)for(const d of ds.slice(0,3)){', put: 'if(0)for(const d of ds.slice(0,3)){', test: 'bots in practice break through builds in front of a door, get in past a boulder, and open no chest through a roof' },
    { name: 'bots open chests through a roof', find: '(!inOn()||Math.abs(ai.goal.chest.y-b.pos.y)<=2.2)){', put: 'true){', test: 'bots in practice break through builds in front of a door, get in past a boulder, and open no chest through a roof' },
    { name: 'a bot waits on a roof over a chest', find: 'if(inOn()&&L<1.6&&(ai.goal.chest', put: 'if(0&&L<1.6&&(ai.goal.chest', test: 'bots in practice break through builds in front of a door, get in past a boulder, and open no chest through a roof' },
    { name: 'chests are empty', find: 'for(const it of chestLoot(c))addItem(it);', put: '', test: 'a chest gives you a loaded gun' },
    { name: 'the winner just stands there', find: 'if(c>=0&&!(LX&&e.lxo&&e.lxo.v)){cheerPose(e,u,c);return}', put: '', test: 'a win brings the view round to your face while you celebrate, and the end screen waits for it' },
    { name: 'the end screen covers the celebration', find: 'const CHEER_END=4600,', put: 'const CHEER_END=1200,', test: 'a win brings the view round to your face while you celebrate, and the end screen waits for it' },
    { name: 'in Duos the panel covers the dance', find: '&&sqGone>1.8', put: '', test: 'in Duos the last fight ends with the winners\' dance, also when you were out long before' },
    { name: 'the view stays where it was after a knockout', find: 'kc=self?killCam():0;', put: 'kc=0;', test: 'knocked out, the view turns to whoever did it, and you read how far off they were and what they had left' },
    { name: 'the match goes on with one left', find: 'if(t>6&&curMatch===MS.id){const al=aliveIds();if(al.length<=1){', put: 'if(t>6&&curMatch===MS.id){const al=aliveIds();if(al.length<=0){', test: 'the last one standing wins' },
    { name: 'the storm does nothing', find: 'if(!outsideStorm(e,S)){e.stormAcc=0;return}', put: 'return;', test: 'the storm hurts outside the circle, not inside, and can put you out' },
    { name: 'walls are free', find: 'if(tryBuild(sp,p)){p.mats-=COST;', put: 'if(tryBuild(sp,p)){', test: 'a wall costs ten scrap, and there is none without' },
    { name: 'the name is not kept', find: "||'Glider';store.set('name',myName)", put: "||'Glider'" },
  ],
};
