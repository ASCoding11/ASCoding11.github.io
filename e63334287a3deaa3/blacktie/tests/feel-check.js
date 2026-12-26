/*
 * Agent 00X: changing weapon, throwing, fist fights and the edge of the map. `node e63334287a3deaa3/blacktie/tests/feel-check.js [part]`.
 *   switch  1 to 8 take the weapon of that kind, again takes the next of the kind; the mouse wheel goes through what is carried and
 *           draws only the one it stops at
 *   throw   a held throw goes off where the ring lay, from the open and from behind a wall; Reload puts it away; nothing goes twice
 *   fight   your blows find the man in front of you and touch him when they count; a guard's blow can be seen coming; dodging it opens a counter that hits harder
 *   edge    out at sea a current turns boats and swimmers back: nobody meets a wall that can't be seen
 */
const { ok, page, run } = require('./lib');
// the game with nobody in it, and the same dice every time
const ALONE = () => {
  let s = 11; Math.random = () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const t = __RP__, G = RP.G; t.start('piazza', 0); RP._noDraw = true; G.mission.def = Object.assign({}, G.mission.def, { steps: [{ text: '', check: () => false }] }); G.mission.reinforce = false;
  G.civilians.slice().forEach(c => { c.pos.x += 90; }); G.player.maxHp = G.player.hp = 1e6; t.step(40);
};
run({
  async switch(b) {
    const p = await page(b); await p.evaluate(ALONE);
    const r = await p.evaluate(() => {
      const t = __RP__, P = RP.G.player, out = {}, D = RP.Weapons.DEFS; ['corsa', 'bastion', 'vespa', 'tern', 'gale', 'breaker', 'longreach', 'knife'].forEach(id => { P.inv[id] = { mag: 5, reserve: 50, mods: {} }; }); ['frag', 'smoke'].forEach(id => { P.inv[id] = { mag: 0, reserve: 2, mods: {} }; });
      const key = n => { t.press('slot' + n, true); t.step(3); t.press('slot' + n, false); t.step(75); }, cat = id => D[id].cat;
      RP.Player.equip(P, 'corsa', true); P.swap = null; t.step(5);
      out.kinds = [2, 3, 4, 5, 6].map(n => { key(n); return cat(P.cur); }).join();
      key(4); const a = P.cur; key(4); const c = P.cur; key(4); out.next = [cat(a), cat(c), a !== c, P.cur === a];
      key(1); const m = P.cur; key(1); out.melee = [m, P.cur];
      const th = P.throwId, held = P.cur; key(8); out.thrown = [P.throwId !== th || th === 'frag', D[P.throwId].cat, P.cur === held];
      // the wheel: three notches one after the other end at the third gun, and only that one is drawn
      const order = RP.Weapons.CATS.filter(c => c !== 'throw').reduce((L, c) => L.concat(Object.keys(P.inv).filter(id => cat(id) === c && id !== 'fists').sort((x, y) => Object.keys(D).indexOf(x) - Object.keys(D).indexOf(y))), []);
      key(2); while (P.cur !== 'corsa') key(2); const drawn = []; let was = P.cur; const go = (d, n, gap) => { for (let i = 0; i < n; i++) { RP.In.wheelBy ? RP.In.wheelBy(d) : (window.__w = d, RP.In.canvas.dispatchEvent(new WheelEvent('wheel', { deltaY: d * 100, bubbles: true, cancelable: true }))); for (let k = 0; k < gap; k++) { t.step(1); if (P.cur !== was) drawn.push(was = P.cur); } } for (let k = 0; k < 90; k++) { t.step(1); if (P.cur !== was) drawn.push(was = P.cur); } };
      go(1, 3, 4); out.wheel = [drawn.slice(), P.cur, order]; drawn.length = 0; go(-1, 3, 4); out.back = [drawn.slice(), P.cur];
      return out;
    });
    ok(r.kinds === 'pistol,smg,rifle,shotgun,sniper', '2 to 6 take a gun of their kind', r.kinds);
    ok(r.next[0] === 'rifle' && r.next[1] === 'rifle' && r.next[2] && r.next[3], 'the same number again takes the next of the kind, then the first', r.next);
    ok(r.melee[0] === 'knife' && r.melee[1] === 'fists', '1 takes the knife, again bare hands', r.melee);
    ok(r.thrown[1] === 'throw' && r.thrown[2], '8 chooses what is thrown and leaves the gun in hand', r.thrown);
    ok(r.wheel[0].length === 1 && r.wheel[1] === r.wheel[2][(r.wheel[2].indexOf('corsa') + 3) % r.wheel[2].length], 'three notches end at the third gun on, and only that is drawn', r.wheel);
    ok(r.back[0].length === 1 && r.back[1] === 'corsa', 'and three back at the first', r.back);
  },
  async throw(b) {
    const p = await page(b); await p.evaluate(ALONE);
    const r = await p.evaluate(() => {
      const t = __RP__, P = RP.G.player, C = RP.Combat, W = RP.W, out = { off: [], bad: [] }; let boom = null; C.explode = at => { boom = at.clone(); boom.y -= 0.15; }; P.throwId = 'frag';
      const reset = (x, z, yaw, pitch) => { P.pos.set(x, W.ground(x, z, 5, 1).y, z); P.fallStart = P.pos.y; P.vel.set(0, 0, 0); P.state = 'move'; P.cover = null; P.lob = null; P.inv.frag = { mag: 0, reserve: 4, mods: {} }; C.projs.length = 0; boom = null; RP.Cam.yaw = P.yaw = yaw; RP.Cam.pitch = pitch; t.step(30); };
      const spots = [[-12, 10], [-4, 14], [6, 12], [-20, 12]]; for (let i = 0; i < 12; i++) {
        const s = spots[i % 4]; reset(s[0], s[1], i * 0.52, -0.35 + (i % 5) * 0.1); t.press('throw', true); t.step(40); const L = P.lob; if (!L || !L.show || L.way.near) { t.press('throw', false); t.step(60); continue; }
        const ring = L.way.end.clone(), n = P.inv.frag.reserve; t.press('throw', false); for (let k = 0; k < 400 && !boom; k++) t.step(1); if (!boom) { out.bad.push('no bang ' + i); continue; } out.off.push(+boom.distanceTo(ring).toFixed(2)); if (P.inv.frag.reserve !== n - 1) out.bad.push('used ' + (n - P.inv.frag.reserve)); }
      // Reload puts it away, and letting go of the button after that throws nothing
      reset(-12, 10, 1, -0.1); t.press('throw', true); t.step(40); const up = !!P.lob; t.press('reload', true); t.step(3); t.press('reload', false); t.step(10); const down = !P.lob; t.press('throw', false); t.step(60); out.away = [up, down, P.inv.frag.reserve, C.projs.length, !!P.reload];
      // a tap throws at once
      reset(-12, 10, 1, -0.1); t.press('throw', true); t.step(3); t.press('throw', false); let left = 0; for (let k = 0; k < 90; k++) { t.step(1); if (!left && P.inv.frag.reserve === 3) left = k + 3; } out.tap = [left, P.inv.frag.reserve];
      // from behind the sea wall: over it, not into it
      const w = W.boxes.find(b => b.kind === 'wall' && Math.abs(b.z - 22.3) < 0.1 && Math.abs(b.x + 23.5) < 0.1); reset(w.x, w.z - w.hz - 0.9, 0, -0.05); t.press('cover', true); t.step(3); t.press('cover', false); t.step(60); out.cover = [P.state, P.cover && P.cover.low]; t.press('throw', true); t.step(50); const L = P.lob, ring = L && L.show && !L.way.near ? L.way.end.clone() : null; t.press('throw', false); boom = null; for (let k = 0; k < 400 && !boom; k++) t.step(1); out.over = ring && boom ? [+boom.distanceTo(ring).toFixed(2), +(boom.z - w.z).toFixed(1)] : null;
      return out;
    });
    ok(r.off.length >= 8 && !r.bad.length, 'throws leave the hand once each and go off', r); ok(Math.max(...r.off) < 0.35, 'where the ring lay', r.off);
    ok(r.away[0] && r.away[1] && r.away[2] === 4 && r.away[3] === 0 && !r.away[4], 'Reload puts it away: nothing thrown, nothing used, no reload', r.away);
    ok(r.tap[0] > 0 && r.tap[0] < 40 && r.tap[1] === 3, 'a tap throws one within two thirds of a second', r.tap);
    ok(r.cover[0] === 'cover' && r.cover[1], 'the sea wall is cover', r.cover); ok(r.over && r.over[0] < 0.35 && r.over[1] > 2, 'and a throw from behind it goes over it', r.over);
  },
  async fight(b) {
    const p = await page(b); await p.evaluate(ALONE);
    const r = await p.evaluate(() => {
      const t = __RP__, G = RP.G, P = G.player, F = RP.AI.TUNE.fist, out = { warn: {} }; const td = P.takeDamage; let lost = 0, landed = 0; P.takeDamage = function (a, i) { const h = P.hp, r = td.call(P, a, i); lost += h - P.hp; if (i && i.melee && h > P.hp) landed++; return r; };
      const calls = []; RP.on('callout', x => calls.push(x)); const men = (L, far) => { G.guards.slice().forEach(g => { if (g.alive) g.takeDamage(999, {}); }); P.state = 'move'; P.pos.set(-1, 5, -14); P.fallStart = 5; P.yaw = RP.Cam.yaw = Math.PI; RP.Player.equip(P, 'fists', true); P.swap = null; P.melee = null; P.guardT = 0; t.step(20); const q = L.map((w, i) => RP.AI.spawnGuard(w, { x: -1 + (i - (L.length - 1) / 2) * 2.4, z: -14 - far, y: 5, yaw: 0 }, {})); q.forEach(g => RP.AI.alertGuard(g, P.pos, true)); return q; };
      const S = ms => { for (let i = 0; i < ms; i++) t.step(1); };
      // a man who only throws one kind of blow, and a player who stands there: how long is each blow in the air, and does it land?
      const bare = JSON.stringify(F.combos.bare), gun = JSON.stringify(F.combos.gun);
      for (const [name, who] of [['jab', 'sentry'], ['cross', 'sentry'], ['hook', 'sentry'], ['kick', 'sentry'], ['gunWhip', 'enforcer']]) {
        const g = men([who], 2.2)[0]; F.combos.bare = [[name]]; F.combos.gun = [[name]]; let at = 0, b0 = null, T = [], hits = landed; for (let i = 0; i < 1500 && T.length < 3; i++) { t.step(1); if (g.blow && g.blow !== b0) { b0 = g.blow; at = i; } if (landed > hits) { hits = landed; T.push((i - at) / 60); P.state = 'move'; } }
        out.warn[name] = T.length ? +Math.min(...T).toFixed(2) : null; }
      // stepping back as the blow comes: no harm done, and an opening for a blow worth twice as much
      F.combos.bare = [['cross']]; const g = men(['sentry'], 2.2)[0]; g.hp = g.maxHp = 1e5; let slips = 0, tries = 0, hurt = 0, big = 0, plain = 0; const dealt = () => { const h = g.hp; t.press('fire', true); t.step(3); t.press('fire', false); S(45); return h - g.hp; };
      for (let i = 0; i < 2400 && tries < 6; i++) { t.step(1); const B = g.blow; if (!B || B.done || B.k < 0.55 || B._t) continue; B._t = 1; tries++; const l = lost, n = calls.filter(x => x === 'Counter').length; t.move(0, -1); t.press('jump', true); t.step(2); t.press('jump', false); t.move(0, 0); S(24); if (calls.filter(x => x === 'Counter').length > n) { slips++; const d = dealt(); if (d > big) big = d; } hurt += lost - l; S(30); }
      for (let i = 0, n = 0; i < 400 && n < 5; i++) { S(20); if (!g.blow && !(P.counterT > 0) && P.state === 'move') { plain = Math.max(plain, dealt()); n++; } }   // (the best of five: some are blocked)
      out.dodge = { tries, slips, hurt: Math.round(hurt), big: Math.round(big), plain: Math.round(plain) }; F.combos.bare = JSON.parse(bare); F.combos.gun = JSON.parse(gun);
      // three men, a player who looks at the nearest and hits: nearly every blow finds somebody, and mashing costs something
      const L = men(['sentry', 'sentry', 'enforcer'], 4); lost = 0; let n = 0, hit = 0, cur = null, T = 0; RP.on('hitmark', () => hit++);
      for (let i = 0; i < 45 * 60 && L.some(g => g.alive); i++) { T = i / 60; const g = L.filter(g => g.alive && !g.down && !g.actor.rag).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos))[0], d = g ? g.pos.distanceTo(P.pos) : 9; if (g) RP.Cam.yaw += RP.M.wrap(Math.atan2(g.pos.x - P.pos.x, g.pos.z - P.pos.z) - RP.Cam.yaw) * 0.15; t.move(0, g && d > 2.1 ? 1 : 0); t.press('fire', !!g && d < 2.8 && i % 16 < 3); t.step(1); if (P.melee !== cur) { cur = P.melee; if (cur) n++; } }
      out.brawl = { n, hit, T: +T.toFixed(1), lost: Math.round(lost), left: L.filter(g => g.alive).length };
      // the four blows of a combo on a man who hasn't noticed you: when each counts, the wrist is a fist's length from his head or chest,
      // and a rifle lying at his feet does not come to hand in the middle of it
      { men([], 1); RP.AI.squad.brawl = 0; const g = RP.AI.spawnGuard('sentry', { x: -1, z: -15.8, y: 5, yaw: 0 }, {}), v = new THREE.Vector3(), at = (a, n) => a.bones[n].getWorldPosition(new THREE.Vector3()); g.hp = g.maxHp = 1e5; P.combo = P.comboT = 0; out.reach = {}; let hitNow = 0; RP.on('hitmark', () => hitNow = 1); let armed = 0; RP.Items.list.slice().forEach(i => { if (i.kind === 'weapon') i.g.position.x += 60; });
        RP.Items.dropWeapon(Object.keys(RP.Weapons.DEFS).find(w => ['pistol', 'smg', 'rifle', 'shotgun', 'sniper'].includes(RP.Weapons.DEFS[w].cat) && RP.Items.action(P, { id: w, kind: 'weapon', ammo: { mag: 9, reserve: 9 } }).what === 'take'), new THREE.Vector3(-1, 5.3, -15.9), new THREE.Vector3(), { mag: 9, reserve: 9 }, 0); for (let i = 0; i < 90; i++) { g.stagger = 1; t.step(1); }
        for (let i = 0; i < 900 && Object.keys(out.reach).length < 4; i++) { g.stagger = 1; g.meleeCd = 9; g.down = false; t.press('fire', i % 20 < 3); RP.Cam.yaw = Math.atan2(g.pos.x - P.pos.x, g.pos.z - P.pos.z); hitNow = 0; t.step(1); if (P.cur !== 'fists') armed = P.cur;
          if (hitNow && P.melee && !out.reach[P.melee.move]) { const m = P.melee.move; t.step(1); const to = m === 'hook' ? at(g.actor, 'spine_03') : g.actor.head(v); out.reach[m] = +at(P.actor, 'hand_' + ((P.actor.moves.find(q => q.name === m) || { def: {} }).def.hand === 'l' ? 'l' : 'r')).distanceTo(to).toFixed(2); } }
        t.press('fire', false); out.armed = [armed, Object.keys(P.inv).join()]; }
      // running away from it, Space goes over what is in the way as it always does: no step aside
      men(['sentry'], 2.2); for (let i = 0; i < 300 && !RP.AI.squad.brawl; i++) t.step(1); RP.Cam.yaw = P.yaw = 0; t.press('sprint', true); t.move(0, 1); S(30); const on = !!RP.AI.squad.brawl; t.press('jump', true); t.step(2); t.press('jump', false); out.away = [on, P.state]; t.press('sprint', false); t.move(0, 0);
      return out;
    });
    for (const k in r.warn) ok(r.warn[k] >= 0.45 && r.warn[k] <= 1.2, 'a ' + k + ' lands, and not before it can be seen coming', r.warn[k]);
    ok(r.dodge.tries >= 4 && r.dodge.slips >= r.dodge.tries - 1, 'stepping back in time opens a counter', r.dodge); ok(r.dodge.hurt === 0, 'and does no harm', r.dodge);
    ok(r.dodge.big >= r.dodge.plain * 1.5 && r.dodge.plain >= 10, 'and the counter hits about twice as hard', r.dodge);
    for (const k of ['jab', 'cross', 'hook', 'uppercut']) ok(r.reach[k] < (k === 'hook' ? 0.38 : 0.32), 'your ' + k + ' is on him when it counts', r.reach);
    ok(!r.armed[0], 'a rifle walked over between two blows goes into the kit, not into your hands', r.armed);
    ok(r.away[0] && r.away[1] === 'air', 'at a run Space still jumps, fight or no fight', r.away);
    ok(r.brawl.left === 0 && r.brawl.hit >= r.brawl.n * 0.7, 'three men: most blows find somebody', r.brawl); ok(r.brawl.lost > 0, 'and it costs something', r.brawl);
  },
  async edge(b) {
    const p = await page(b); await p.evaluate(ALONE);
    const r = await p.evaluate(() => {
      const t = __RP__, P = RP.G.player, V = RP.Vehicles, B = RP.W.bounds, out = {}, says = []; RP.on('callout', x => says.push(x));
      for (const [name, x, z, yaw] of [['south', 60, 190, 0], ['corner', -200, 200, -0.8]]) {
        const v = V.spawn('boat', x, z, yaw); P.state = 'move'; P.pos.set(x + 2.2, -1, z); t.step(60); P.state = 'move'; P.st = 1; V.enter(P, v); t.step(20); const inn = P.vehicle === v; let far = 0, k = 0, slow = 0; t.press('go', true); t.move(0, 1);
        for (let i = 0; i < 60 * 16; i++) { t.step(1); far = Math.max(far, v.pos.z - B.z1 + 30, B.x0 + 30 - v.pos.x); if (i > 120 && v.v < 2) slow++; } t.press('go', false); t.move(0, 0); out[name] = { inn, far: +far.toFixed(1), slow, end: [Math.round(v.pos.x), Math.round(v.pos.z)], said: says.splice(0).length }; V.exit(P); V.remove(v); }
      P.state = 'move'; P.pos.set(80, -1, 236); t.step(30); t.move(0, 1); t.press('sprint', true); for (let i = 0; i < 60 * 30; i++) { RP.Cam.yaw = 0; t.step(1); } out.swim = { state: P.state, z: +P.pos.z.toFixed(1) }; t.move(0, 0); t.press('sprint', false); t.step(60 * 12); out.back = +P.pos.z.toFixed(1); return out;
    });
    ok(r.south.inn && r.corner.inn, 'aboard the launch', r); ok(r.south.far > 0 && r.south.far < 26 && r.corner.far < 26, 'the current stops a boat before the border', r);
    ok(r.south.end[1] < 226 && r.corner.end[1] < 226, 'and it heads home', r); ok(!r.south.slow && !r.corner.slow, 'without standing still', r); ok(r.south.said >= 1, 'and says so', r);
    ok(r.swim.state === 'swim' && r.swim.z < 253.9, 'a swimmer never meets the border', r); ok(r.back < r.swim.z - 3, 'and is carried back', r);
  }
});
