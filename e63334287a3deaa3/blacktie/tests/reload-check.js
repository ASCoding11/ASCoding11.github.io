/*
 * Agent 00X: sprinting and reloading. `node e63334287a3deaa3/blacktie/tests/reload-check.js [part]`.
 * The rule: whichever was asked for last goes first. Starting to sprint stops a reload; reloading during a sprint slows it
 * to a jog until the gun is loaded.
 *   stop      every kind of gun, stopped at any moment: hands, magazine, sounds, HUD and rounds as they should be
 *   hold      reload pressed with sprint held: it loads, at a jog, then the sprint goes on; stealth jogging never stops one
 *   auto      the reload after the last round: waits for a sprint to end, and nothing else about it has changed
 *   spent     a gun with nothing left clicks and brings up a loaded one, which waits for a new pull; X never goes back to it
 *   cover     reloading in cover works, and sprinting out of it stops one
 *   keys, pad, touch   the same through the real devices
 */
const { ok, page, run } = require('./lib');
const SETUP = () => {
  const t = __RP__, G = RP.G; t.start('free'); RP._noDraw = true; RP.AI.step = RP.AI.stepCivs = () => {}; RP.Player.takedownTarget = () => null;
  const P = window.P = G.player, at = P.pos.clone(), yaw = RP.Cam.yaw, mech = RP.Audio.mech; P.hp = 1e9; window.heard = []; RP.Audio.mech = function (k, q) { heard.push(k); return mech.apply(this, arguments); };
  // this gun in the hands with `mag` rounds in it and 200 to spare, standing still, nothing pressed
  window.gun = (id, mag) => { for (const k of ['sprint', 'fire', 'aim', 'reload', 'stealth']) t.press(k, false); t.move(0, 0); P.reload = null; P.stamina = 1; P.stealth = false; P.speed = 0; P.pos.copy(at); RP.Cam.yaw = yaw; t.step(20);
    P.inv[id] = { mag, reserve: 200 }; RP.Player.equip(P, id, true); t.step(30); heard.length = 0; return RP.Player.def(P); };
  window.tap = a => { t.press(a, true); t.step(1); t.press(a, false); t.step(1); };
  window.rounds = () => [P.inv[P.cur].mag, P.inv[P.cur].reserve]; window.until = (f, n) => { let i = 0; while (!f() && i++ < n) t.step(1); return f(); };
};
const open = async (b, o) => { const p = await page(b, o); await p.evaluate(SETUP); return p; };
run({
  async spent(b) {
    const p = await open(b);
    for (const fps of [60, 30, 15]) {
      const r = await p.evaluate(dt => {
        const t = __RP__, s = n => t.step(Math.ceil(n / dt), dt), o = {}, set = inv => { for (const k in P.inv) if (k !== 'fists') delete P.inv[k]; for (const k in inv) P.inv[k] = { mag: inv[k][0], reserve: inv[k][1] }; t.press('fire', false); RP.Player.equip(P, Object.keys(inv)[0], true); P.prevW = Object.keys(inv)[1] || 'fists'; s(0.6); }, tapS = a => { t.press(a, true); t.step(1, dt); t.press(a, false); s(1.6); };
        window.said = []; if (!window.hears) { window.hears = 1; RP.on('callout', x => said.push(x)); }
        // the trigger held through the last rounds of an automatic: the pistol comes up and does not fire until it is pulled again
        set({ vespa: [3, 0], corsa: [15, 0] }); t.press('fire', true); s(3); o.held = [P.cur, P.inv.vespa.mag, P.inv.corsa.mag]; t.press('fire', false); s(0.2); tapS('fire'); o.again = [P.cur, P.inv.corsa.mag];
        set({ corsa: [0, 0], vespa: [32, 0] }); t.press('fire', true); s(3); o.auto = [P.cur, P.inv.vespa.mag]; t.press('fire', false);
        // a pull let go while the other gun is coming up leaves the next one free to fire
        set({ corsa: [0, 0], vespa: [32, 0] }); t.press('fire', true); t.step(1, dt); t.press('fire', false); t.step(2, dt); t.press('fire', true); s(2); o.quick = P.inv.vespa.mag; t.press('fire', false);
        set({ corsa: [0, 9], vespa: [32, 0] }); tapS('fire'); o.loads = [P.cur, P.inv.corsa.mag]; set({ corsa: [0, 0], vespa: [0, 0], hornet: [1, 0] }); said.length = 0; tapS('fire'); o.none = [P.cur, said.slice()];
        set({ tern: [30, 9], vespa: [0, 0], corsa: [5, 0] }); tapS('prev'); o.x = P.cur; tapS('prev'); o.x2 = P.cur; set({ tern: [30, 9], vespa: [0, 0] }); tapS('prev'); o.x3 = P.cur; set({ tern: [30, 9], vespa: [0, 5] }); tapS('prev'); o.x4 = P.cur; return o; }, 1 / fps);
      console.log('spent', fps, JSON.stringify(r));
      ok(r.held.join() === 'corsa,0,15' && r.auto.join() === 'vespa,32', 'an empty gun brings up a loaded one, which waits for a new pull at ' + fps, r); ok(r.again[1] === 14 && r.quick < 32, 'and then fires at ' + fps, r);
      ok(r.loads.join() === 'corsa,9', 'one with rounds to spare is loaded as before at ' + fps, r); ok(r.none[0] === 'fists' && r.none[1].includes('Out of ammo'), 'none left: fists, and why at ' + fps, r);
      ok(r.x === 'corsa' && r.x2 === 'tern' && r.x3 === 'fists' && r.x4 === 'vespa', 'X skips an empty gun at ' + fps, r);
    }
  },
  async stop(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, bad = [], say = (...a) => bad.push(a.join(' ')); let n = 0, shells = 0;
      for (const id of Object.keys(RP.Weapons.DEFS)) { const D = RP.Weapons.DEFS[id]; if (!D.mag || D.cat === 'throw') continue;
        for (const u of [0.1, 0.3, 0.5, 0.75, 0.95]) for (const left of [1, 0]) {
          const d = gun(id, d0(D, left)), full = d.mag, was = rounds(); if (was[0] >= full) continue; n++;
          t.move(0, 1); tap('reload'); if (!P.reload) { say(id, u, 'did not start'); continue; }
          const all = d.rtype === 'shell' ? d.reload * Math.min(3, full - was[0]) : d.reload; t.step(Math.round(all * u * 60)); const mid = rounds(), k = id + ' at ' + u + ', ' + left + ' in it: '; if (mid[0] > was[0]) shells++;
          if (d.rtype !== 'shell') { const now = u < 0.62 ? was : [full, was[1] - full + was[0]]; if (mid.join() !== now.join()) say(k, u < 0.62 ? 'rounds before the magazine is in' : 'the magazine is in and the rounds are not', mid); }
          heard.length = 0; t.press('sprint', true); t.step(2);
          if (P.reload || !P.sprinting) say(k, 'still reloading'); if (rounds().join() !== mid.join()) say(k, 'rounds changed', mid, rounds());
          t.step(40); const a = P.actor, m = P.model.userData.mag;
          if (a.reloadU !== -1 || a._we.reload > 0.02) say(k, 'hands still at it', a._we.reload); const r = P.model.userData.rnd; if (r && r.visible) say(k, 'a round still in the hand');
          if (m && (m.userData.out || m.visible !== (id !== 'hornet' || mid[0] > 0) || m.position.length() > 1e-6)) say(k, 'magazine not in the gun'); const noise = heard.filter(s => s !== 'clink' && s !== 'brass'); if (noise.length) say(k, 'sounds', noise); if (document.getElementById('wLoad').style.transform !== 'scaleX(0)') say(k, 'the HUD still counts', document.getElementById('wLoad').style.transform);   // (clink, brass: the magazine and the cases already dropped, landing. The launcher's rocket shows only while there is one)
          if (rounds().join() !== mid.join()) say(k, 'rounds changed later');
          // the sprint ends: an empty gun loads itself, one with rounds in it fires, and can be reloaded
          t.press('sprint', false); t.step(3);
          if (!mid[0]) { if (!P.reload) say(k, 'empty and not reloading'); if (!until(() => !P.reload, 900) || P.inv[id].mag !== full) say(k, 'not loaded', rounds()); }
          else { if (P.reload) say(k, 'reloads by itself with rounds in it'); t.press('fire', true); t.step(8); t.press('fire', false); if (P.inv[id].mag >= mid[0]) say(k, 'does not fire'); t.step(70);
            if (P.inv[id].mag < full && !P.reload) tap('reload'); if (!until(() => !P.reload, 900) || P.inv[id].mag !== full) say(k, 'not reloaded after', rounds()); }
          const s = P.inv[id].mag + P.inv[id].reserve; if (s !== was[0] + was[1] && mid[0] === 0) say(k, 'rounds lost', was, rounds());
        } }
      function d0(D, left) { return left ? Math.max(0, Math.min(D.mag - 1, 2)) : 0; }
      return { n, shells, bad: bad.slice(0, 12), nb: bad.length };
    });
    ok(!r.nb, 'a sprint stops a reload cleanly, whatever the gun and the moment', r); ok(r.n > 80 && r.shells >= 3, 'there were enough of them', r);
  },
  async hold(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, o = {}, TU = RP.TUNING;
      for (const id of ['corsa', 'tern', 'breaker', 'mauler']) {
        const d = gun(id, 1); t.press('sprint', true); t.move(0, 1); t.step(30); const ran = P.sprinting; tap('reload'); t.step(2); const on = !!P.reload && !P.sprinting; let top = 0; t.step(40); until(() => { top = Math.max(top, P.speed); return !P.reload; }, 900);
        const full = P.inv[id].mag === d.mag; t.step(3); o[id] = [ran, on, full, P.sprinting, top <= TU.jog + 0.6];
      }
      // asked for afresh, the sprint wins again; and a reload is stopped as often as you like, and started again
      gun('tern', 1); t.press('sprint', true); t.move(0, 1); t.step(20); tap('reload'); t.step(20); t.press('sprint', false); t.step(4); t.press('sprint', true); t.step(2); o.again = [!P.reload, P.sprinting];
      for (let i = 0; i < 3; i++) { tap('reload'); t.step(10); o.again.push(!!P.reload); t.press('sprint', false); t.step(4); t.press('sprint', true); t.step(2); o.again.push(!P.reload); }
      // standing still with sprint held is not a sprint; out of breath is not one either
      gun('tern', 1); tap('reload'); t.press('sprint', true); t.step(20); o.still = !!P.reload; P.stamina = 0; t.move(0, 1); t.step(1); o.breath = !!P.reload;
      // sneaking: a quicker sneak is no sprint and the hands go on
      const d = gun('tern', 1); P.stealth = true; tap('reload'); t.press('sprint', true); t.move(0, 1); t.step(60); o.sneak = [!!P.reload, P.sprinting]; until(() => !P.reload, 300); o.sneak.push(P.inv.tern.mag === d.mag); P.stealth = false;
      // aiming with sprint held: the reload runs on, and letting go of aim does not stop it
      gun('tern', 1); t.move(0, 1); t.press('sprint', true); t.step(10); t.press('aim', true); t.step(5); tap('reload'); t.step(10); t.press('aim', false); t.step(20); o.aim = [!!P.reload, P.sprinting];
      return o;
    });
    for (const id of ['corsa', 'tern', 'breaker', 'mauler']) ok(r[id].every(Boolean), 'reload with sprint held loads the gun at a jog, then the sprint goes on: ' + id, r[id]);
    ok(r.again.every(Boolean), 'asking for a sprint again stops it, and it starts again', r.again); ok(r.still && r.breath, 'only a real sprint stops a reload', r);
    ok(r.sneak[0] && !r.sneak[1] && r.sneak[2], 'a quick sneak does not stop a reload', r.sneak); ok(r.aim[0] && !r.aim[1], 'aiming and letting go does not stop one', r.aim);
  },
  async auto(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, o = {}, last = id => { gun(id, 1); t.press('fire', true); t.step(2); t.press('fire', false); };
      last('corsa'); t.step(20); o.stand = [!!P.reload]; until(() => !P.reload, 300); o.stand.push(P.inv.corsa.mag === 15);
      // running away as the gun runs dry: no stop, and it loads once the sprint is over
      last('corsa'); t.move(0, 1); t.press('sprint', true); t.step(60); o.run = [P.sprinting, !P.reload, P.inv.corsa.mag === 0]; t.press('sprint', false); t.step(3); o.run.push(!!P.reload); until(() => !P.reload, 300); o.run.push(P.inv.corsa.mag === 15);
      // the trigger on an empty gun, sprint held: it loads
      gun('corsa', 0); t.move(0, 1); t.press('sprint', true); t.step(20); t.press('fire', true); t.step(2); t.press('fire', false); t.step(10); o.trigger = [!!P.reload]; until(() => !P.reload, 300); o.trigger.push(P.inv.corsa.mag === 15);
      last('thumper'); t.step(30); o.launcher = [!!P.reload]; until(() => !P.reload, 300); o.launcher.push(P.inv.thumper.mag === 1);
      // another gun drawn in that moment is not the one that loads, and has its own rounds
      gun('tern', 7); last('corsa'); RP.Player.equip(P, 'tern'); t.step(90); o.swap = [P.cur === 'tern', !P.reload, P.inv.tern.mag === 7, P.inv.corsa.mag === 0];
      // an empty gun a sprint stopped, then put away: the next gun is left alone
      gun('tern', 7); gun('corsa', 0); t.move(0, 1); tap('reload'); t.step(10); t.press('sprint', true); t.step(5); RP.Player.equip(P, 'tern'); t.step(60); t.press('sprint', false); t.step(20); o.away = [P.cur === 'tern', !P.reload, P.inv.tern.mag === 7];
      // at the wheel
      gun('corsa', 3);
      const V = RP.Vehicles, v = V.list.find(q => !q.ty.water); P.pos.set(v.pos.x + 1.6, v.pos.y, v.pos.z); t.step(2); V.interact(P); until(() => P.state === 'drive', 300); t.step(60); o.car = [P.state === 'drive']; P.inv.corsa.mag = 3; t.press('sprint', true); tap('reload'); t.step(10); o.car.push(!!P.reload); until(() => !P.reload, 300); o.car.push(P.inv.corsa.mag === 15);
      return o;
    });
    for (const k in r) ok(r[k].every(Boolean), 'the reload after the last round: ' + k, r[k]);
  },
  async cover(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, o = {}, W = RP.W; let at = null;
      gun('corsa', 3); for (const bx of W.boxes) { if (bx.nocol || bx.veh || bx.off || bx.see) continue; for (const s of [-1, 1]) { const x = bx.x + (bx.hx + 0.6) * s * Math.cos(bx.yaw || 0), z = bx.z - (bx.hx + 0.6) * s * Math.sin(bx.yaw || 0); if (Math.hypot(x, z) > 120 || !W.navOk(x, z)) continue;
        P.pos.set(x, W.ground(x, z, W.terrainH(x, z) + 1, 1).y, z); P.state = 'move'; RP.Cam.yaw = Math.atan2(bx.x - x, bx.z - z); t.step(1); tap('cover'); t.step(40); if (P.state === 'cover' && P.cover && !P.cover.entering) { at = [x, z]; break; } } if (at) break; }
      if (!at) return { found: [false] }; o.found = [true]; tap('reload'); t.step(10); o.reloads = [P.state === 'cover', !!P.reload]; until(() => !P.reload, 300); o.reloads.push(P.inv.corsa.mag === 15, P.state === 'cover');
      // sprinting out of cover stops one
      P.inv.corsa.mag = 3; tap('reload'); t.step(10); const n = P.cover.n; RP.Cam.yaw = Math.atan2(n.x, n.z); t.move(0, 1); t.press('sprint', true); t.step(6); o.leaves = [P.state === 'move', P.sprinting, !P.reload, P.inv.corsa.mag === 3]; return o;
    });
    for (const k in r) ok(r[k].every(Boolean), 'cover: ' + k, r[k]);
  },
  async keys(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, o = {}, k = (type, code) => window.dispatchEvent(new KeyboardEvent(type, { code, bubbles: true })), press = c => { k('keydown', c); t.step(1); k('keyup', c); t.step(1); }, twice = () => { k('keyup', 'KeyW'); k('keydown', 'KeyW'); k('keyup', 'KeyW'); k('keydown', 'KeyW'); };
      gun('tern', 5); RP._fakeMove = null; RP._fake = {}; k('keydown', 'KeyW'); t.step(10); press('KeyR'); t.step(20); o.walk = [!!P.reload]; twice(); t.step(3); o.walk.push(P.sprinting, !P.reload, P.inv.tern.mag === 5); t.step(20); press('KeyR'); t.step(20); o.held = [!!P.reload, !P.sprinting]; twice(); t.step(3); o.again = [!P.reload, P.sprinting];
      press('KeyR'); until(() => !P.reload, 300); o.loaded = [P.inv.tern.mag === 30]; k('keyup', 'KeyW'); return o;
    });
    for (const k in r) ok(r[k].every(Boolean), 'keyboard: ' + k, r[k]);
  },
  async pad(b) {
    const p = await open(b), r = await p.evaluate(() => {
      const t = __RP__, o = {}, B = Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })), gp = { connected: true, axes: [0, 0, 0, 0], buttons: B }, press = i => { B[i].pressed = true; t.step(2); B[i].pressed = false; t.step(2); };
      gun('tern', 5); RP._fakeMove = null; RP._fake = {}; navigator.getGamepads = () => [gp]; gp.axes[1] = -1; t.step(10); press(2); t.step(20); o.walk = [!!P.reload]; press(10); o.walk.push(P.sprinting, !P.reload, P.inv.tern.mag === 5);
      t.step(20); press(2); t.step(20); o.held = [!!P.reload, !P.sprinting]; press(10); o.click = [!P.reload, P.sprinting]; press(2); until(() => !P.reload, 300); t.step(3); o.loaded = [P.inv.tern.mag === 30, P.sprinting]; return o;
    });
    for (const k in r) ok(r[k].every(Boolean), 'gamepad: ' + k, r[k]);
  },
  async touch(b) {
    const p = await open(b, { touch: true, w: 844, h: 390 }), r = await p.evaluate(() => {
      const t = __RP__, o = {}, el = document.getElementById('touch'), ev = (type, id, x, y, on) => { const q = new Touch({ identifier: id, target: on || el, clientX: x, clientY: y }); (on || el).dispatchEvent(new TouchEvent(type, { changedTouches: [q], bubbles: true, cancelable: true })); };
      const stick = y => { ev('touchmove', 1, 150, 300 - y); t.step(1); }, btn = document.getElementById('tReload'), press = () => { ev('touchstart', 2, 700, 300, btn); t.step(2); ev('touchend', 2, 700, 300, btn); t.step(2); };
      gun('tern', 5); RP._fakeMove = null; RP._fake = {}; ev('touchstart', 1, 150, 300); stick(50); t.step(10); press(); t.step(10); o.walk = [!!P.reload]; stick(95); t.step(3); o.walk.push(P.sprinting, !P.reload, P.inv.tern.mag === 5);
      t.step(20); press(); t.step(10); o.held = [!!P.reload, !P.sprinting]; for (let i = 0; i < 12; i++) stick(i % 2 ? 80 : 72); o.trembles = [!!P.reload]; stick(50); t.step(20); stick(95); t.step(3); o.again = [!P.reload, P.sprinting];
      press(); until(() => !P.reload, 300); t.step(3); o.loaded = [P.inv.tern.mag === 30, P.sprinting]; ev('touchend', 1, 150, 205); return o;
    });
    for (const k in r) ok(r[k].every(Boolean), 'touch: ' + k, r[k]);
  }
});
