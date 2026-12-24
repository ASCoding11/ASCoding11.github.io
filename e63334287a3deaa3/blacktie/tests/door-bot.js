// Somebody at the controls for door-check.js (run in the page): turns the camera by the mouse, moves by the stick, presses what the screen offers.
// BOT.run({ fps, way: 'high'|'harbour', skill: 'good'|'clumsy', book: true, from, cont, mode: 'still' }) plays The Blue Door and says how it went.
// good: tells Nora to wait, comes up behind the men, calls her. clumsy: runs, forgets to tell her to wait, is slow to see what happens, aims badly, dawdles.
window.BOT = (() => {
  const t = window.__RP__, G = RP.G, M = RP.M, pt = (o, x, z) => Math.hypot(o.x - x, o.z - z), r0 = v => typeof v === 'number' ? Math.round(v * 10) / 10 : v;
  function run(o) {
    o = Object.assign({ fps: 60, way: 'high', skill: 'good', max: 1500 }, o); const dt = 1 / o.fps, bad = o.skill === 'clumsy'; RP._noDraw = true; if (!o.cont) t.start('door', o.from || undefined);
    // what must never happen, looked for in every tick: she steps into somebody's view, appears or vanishes on screen, stands about when she should come
    const W0 = { into: [], pops: [], stall: 0, stallAt: null }, was0 = new THREE.Vector3(), q3 = new THREE.Vector3(); let stall = 0, m0 = '';
    const shown = v => { RP.R.camera.updateMatrixWorld(); q3.set(v.x, v.y + 1.2, v.z).project(RP.R.camera); const c = RP.R.camera.position; return q3.z < 1 && Math.abs(q3.x) < 1 && Math.abs(q3.y) < 1 && RP.W.los(c.x, c.y, c.z, v.x, v.y + 1.2, v.z); };
    // (a man who turns his head, or walks nearer, is not her doing: the place must have been in view a quarter of a second ago already)
    const past = [], old = v => { const h = past[0]; if (!h) return false; const now = h.map(e => [e[0], e[0].pos.x, e[0].pos.z, e[0].yaw, e[0].gaze]); h.forEach(e => { e[0].pos.x = e[1]; e[0].pos.z = e[2]; e[0].yaw = e[3]; e[0].gaze = e[4]; }); const r = RP.Door.eyed(v.x, v.y, v.z); now.forEach(e => { e[0].pos.x = e[1]; e[0].pos.z = e[2]; e[0].yaw = e[3]; e[0].gaze = e[4]; }); return r; };
    const watch = () => {
      past.push(G.guards.filter(g => g.alive && g.pos.distanceTo(tl.nora.pos) < 26).map(g => [g, g.pos.x, g.pos.z, g.yaw, g.gaze])); if (past.length > Math.round(o.fps / 4)) past.shift();
      const c = tl.nora, P = G.player, md = c.mode; if (G.over || !P) return;
      if (md === m0 && md === 'come' && !tl.after) {
        const d = c.pos.distanceTo(was0); if (d > 1.5) { if (shown(was0) || shown(c.pos)) W0.pops.push([r0(G.time - T0), r0(was0.x), r0(was0.z), r0(c.pos.x), r0(c.pos.z)].join(' ')); }
        else if (d > 0.01 && G.time > tl.safe && RP.Door.eyed(c.pos.x, c.pos.y, c.pos.z) && !RP.Door.eyed(was0.x, was0.y, was0.z) && old(c.pos)) W0.into.push([r0(G.time - T0), m.step, r0(c.pos.x), r0(c.pos.z), 'stop' + c.stop, c.back ? 'back' : '', c.lead ? 'lead' : '', c.carT > G.time ? 'car' : '', 'v' + r0(c.speed), 'gap' + r0(c.gap), G.guards.filter(g => g.alive && g.brain && g.pos.distanceTo(c.pos) < 22).map(g => [g.id, g.mode, r0(g.pos.x), r0(g.pos.z), r0(g.yaw), r0(g.pos.distanceTo(c.pos))].join('/')).join(' ')].join(' '));
        if (c.gap > 6 && !tl.hang && !tl.berth && c.speed < 0.2 && !P.vehicle) { stall += dt; if (stall > W0.stall) { W0.stall = r0(stall); W0.stallAt = [m.step, r0(c.pos.x), r0(c.pos.z), r0(P.pos.x), r0(P.pos.z)].join(' '); } } else stall = 0;
      } else stall = 0; was0.copy(c.pos); m0 = md;
    };
    const m = G.mission, tl = m.tl, st = { step: [], notes: [], log: [], jumps: 0, far: 0, waits: 0 }, nav = { pos: null, repath: 0, stuckT: 0 }, T0 = G.time; const was2 = { x: 0, z: 0 }; let last = -1, stuck = 0, side = 1, react = 0, idle = 0, nextIdle = 25 + Math.random() * 20, was = '', told = 0, fightT = 0, dry = 0, hits0 = 0, burst = 0, err = 0, errP = 0, errT = 0, forget = 0, lampT = 0;
    const turn = (yaw, rate, pitch) => { const d = M.wrap(yaw - RP.Cam.yaw), s = M.clamp(d, -(rate || 4) * dt, (rate || 4) * dt), q = pitch == null ? 0 : M.clamp(pitch - RP.Cam.pitch, -2 * dt, 2 * dt); if (Math.abs(d) > 0.002 || Math.abs(q) > 0.002) t.look(-s / BOT.k, q / BOT.kp); return Math.abs(d); };
    const stick = (yaw, sp) => { const a = M.wrap(yaw - RP.Cam.yaw); t.move(-Math.sin(a) * sp, Math.cos(a) * sp); }, still = () => t.move(0, 0), step = () => { t.step(1, dt); watch(); }, tap = a => { t.press(a, true); step(); t.press(a, false); step(); }, sneak = on => { if (G.player.stealth !== on) tap('stealth'); };
    const go = (x, z, sp, look) => { const P = G.player, d = pt(P.pos, x, z); nav.pos = P.pos; const mv = RP.AI.goTo(nav, x, z, dt); let a = Math.atan2(mv.dx, mv.dz); const gone = pt(P.pos, was2.x, was2.z) / dt; was2.x = P.pos.x; was2.z = P.pos.z; if (P.speed < 0.25 || gone < 0.25) stuck += dt;   // (ground covered: against a wall he may still be 'walking')
      else stuck = Math.max(0, stuck - dt * 2); if (stuck > 0.6) { stuck = 0; side = -side; nav.path = null; nav.esc = 0.8; nav.off = side * (0.9 + Math.random() * 1.4); if (nav.n = !nav.n) { t.press('jump', true); step(); t.press('jump', false); } } 
      if (!((nav.t8 = (nav.t8 || 0) - dt) > 0)) { nav.t8 = 8; if (nav.p8 && pt(P.pos, nav.p8.x, nav.p8.z) < 3 && d > 4) { nav.esc = 2.5; nav.off = (Math.random() - 0.5) * 6; nav.path = null; nav.hop = 1; } nav.p8 = { x: P.pos.x, z: P.pos.z }; }   // (still about the same place after 8 s: off some other way for a bit, with a jump)
      if (nav.esc > 0) { nav.esc -= dt; a += nav.off; if (nav.hop && nav.esc < 1.6) { nav.hop = 0; t.press('jump', true); step(); t.press('jump', false); } }
      turn(look == null ? a : look); stick(a, sp == null ? 1 : sp); return d; };
    const hold = id => { if (G.player.cur !== id && G.player.inv[id] && !G.player.swap) tap('slot' + (RP.Weapons.CATS.indexOf(id === 'fists' ? 'melee' : RP.Weapons.DEFS[id].cat) + 1)); };   // (a number key)
    const cmd = want => { const c = tl.nora; if (c.mode !== want && (c.mode === 'come' || c.mode === 'wait') && RP.HUD.interact && /Nora/.test(RP.HUD.interact) && G.time - told > 0.6) { told = G.time; tap('interact'); st.waits++; } };
    // come up on somebody and put him down: from behind if he lets you, or with a blow
    const jump = (g, quick) => { const P = G.player; hold('fists'); const near = g.pos.distanceTo(P.pos) < 5; if (!quick && !bad) sneak(near); if (P.tdTarget) { still(); tap('fire'); return; } const d = pt(P.pos, g.pos.x, g.pos.z), b = quick ? 0.4 : 0.8, bx = g.pos.x - Math.sin(g.yaw) * b, bz = g.pos.z - Math.cos(g.yaw) * b, front = Math.cos(g.yaw - Math.atan2(P.pos.x - g.pos.x, P.pos.z - g.pos.z)) > 0.2;
      if (quick) t.press('sprint', d > 5); if (d < 1.35 && (quick || g.state === 'combat')) { turn(Math.atan2(g.pos.x - P.pos.x, g.pos.z - P.pos.z)); stick(Math.atan2(g.pos.x - P.pos.x, g.pos.z - P.pos.z), 0.4); if ((burst += dt) > (bad ? 0.55 : 0.3)) { burst = 0; tap('fire'); } return; }
      if (!quick && front && d < 3) { const a = Math.atan2(P.pos.x - g.pos.x, P.pos.z - g.pos.z), w = a + (M.wrap(a - g.yaw) >= 0 ? 0.7 : -0.7); go(g.pos.x + Math.sin(w) * 1.7, g.pos.z + Math.cos(w) * 1.7, 0.8); return; } go(bx, bz, d < 3 && !quick ? 0.6 : 1); };
    ['interact', 'sprint', 'fire', 'stealth', 'aim', 'reload'].forEach(a => t.press(a, false)); still();
    for (let i = 0; !G.over && !m.losing && i < o.max * o.fps; i++) {
      const P = G.player, c = tl.nora, S = m.step, T = r0(G.time - T0), d = Math.hypot(c.pos.x - P.pos.x, c.pos.z - P.pos.z); if (!P.alive) { still(); step(); continue; }
      if (S !== last) { st.step.push([S, Math.round(T)]); if (RP.Run.cp === S && RP.Run.cpPos) (BOT.cps = BOT.cps || {})[m.own.way + S] = { pos: RP.Run.cpPos.toArray(), yaw: RP.Run.cpYaw, s: JSON.parse(JSON.stringify(RP.Run.cpS)) }; last = S; nav.path = null; }
      const now = c.mode + (tl.after ? '!' : ''); if (now !== was) { st.notes.push([Math.round(T), S, now, r0(P.pos.x), r0(P.pos.z), r0(c.pos.x), r0(c.pos.z)].join(' ')); was = now; react = 0; } react += dt; if (c.mode === 'come') st.far = Math.max(st.far, d);
      if (o.trace && i % Math.round(o.fps * o.trace) === 0) st.log.push([Math.round(T), S, tl.line, 'p', r0(P.pos.x), r0(P.pos.z), 'hp' + Math.round(P.hp), 'n', c.mode, r0(c.pos.x), r0(c.pos.z), r0(d), 'al' + RP.Alert.level, P.cur, P.shots + '/' + P.hits, 'foe ' + G.guards.filter(g => g.alive && g.state === 'combat').length, P.state, 'aft ' + (tl.after ? [tl.after.state, tl.after.mode, r0(tl.after.t), r0(tl.after.pos.x), r0(tl.after.pos.z), r0(tl.after.pos.y)].join('/') : '-'), 'lk' + r0(tl.lock || 0)].join(' '));
      if (o.at && o.at(S, tl, st)) break;
      if (o.mode === 'still' && S > (o.stand || 0)) { still(); step(); continue; }
      if (P.vehicle && !P.vehicle.ty.water) { still(); tap('interact'); for (let k = 0; k < 40; k++) step(); continue; }   // (got into a car by mistake: out of it)
      if (P.state === 'swim' && RP.Vehicles.near(P)) { still(); if (i % o.fps === 0) tap('interact'); else step(); continue; }   // (beside the launch: into it)
      if (P.state === 'swim' && tl.boat && c.mode === 'aboard') { const v = tl.boat, w = v.ty.wid / 2 + 0.7, k = [1, -1].map(s => ({ x: v.pos.x + s * w * Math.cos(v.yaw), z: v.pos.z - s * w * Math.sin(v.yaw) })).sort((a, b) => pt(P.pos, a.x, a.z) - pt(P.pos, b.x, b.z)), b = Math.atan2(k[nav.swim > 6 ? 1 : 0].x - P.pos.x, k[nav.swim > 6 ? 1 : 0].z - P.pos.z); nav.swim = ((nav.swim || 0) + dt) % 12; turn(b); stick(b, 1); step(); continue; }   // (she is in it already: swim to its side, over the stern nobody gets in; the other side if that is no good)
      if (P.state === 'swim') { let b = null; const W = RP.W; for (let r = 1; r < 30 && !b; r += 1.5) for (let a = 0; a < 6.28; a += 0.4) { const x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r, c = W.navCell(x, z); if (c >= 0 && W.nav.ok[c] && W.nav.h[c] > -0.6 && W.nav.h[c] < 0.7) { b = a; break; } } if (b != null) { turn(b); stick(b, 1); } step(); continue; }   // (fell in: out again at the nearest shallow place)
      if (P.state !== 'move' && P.state !== 'drive') { still(); step(); continue; }
      if (bad && (nextIdle -= dt) < 0 && !P.vehicle) { idle = 3 + Math.random() * 4; nextIdle = 25 + Math.random() * 25; } if (idle > 0) { idle -= dt; still(); step(); continue; }
      t.press('sprint', false); const lag = bad ? 1.1 : 0.3;
      if (S === 0) { if (tl.knock != null || o.mode === 'still') still(); else if (go(36.5, 11.9) < 1.6 && /Knock/.test(RP.HUD.interact || '')) tap('interact'); step(); continue; }
      if (S === 6) { const v = P.vehicle; if (!v) { if (tl.boat) go(tl.boat.pos.x, tl.boat.pos.z); tap('interact'); step(); continue; } const q = G.objPos; if (!q) { still(); step(); continue; } const e = M.wrap(Math.atan2(q.x - P.pos.x, q.z - P.pos.z) - v.yaw); t.move(M.clamp(-e * 2, -1, 1), P.pos.z > 120 ? 0.3 : 1); step(); continue; }
      // ---- somebody has her, or is after her
      if (P.stealth && (tl.captor || tl.after || RP.Alert.level > 0)) sneak(false);
      if (tl.captor && react > lag) { t.press('aim', false); t.press('fire', false); jump(tl.captor, true); step(); continue; } if (tl.after && react > lag && pt(P.pos, tl.after.pos.x, tl.after.pos.z) < 26 && !(!bad && tl.lampMan && tl.lampMan.lit && pt(P.pos, tl.lampMan.pos.x, tl.lampMan.pos.z) < pt(P.pos, tl.after.pos.x, tl.after.pos.z))) { t.press('aim', false); t.press('fire', false); jump(tl.after, true); step(); continue; }
      // ---- somebody with a lamp: once he has stopped to use it (clumsy: and it has been noticed)
      lampT = tl.lampMan && tl.lampMan.lit ? lampT + dt : 0; if (!o.stay && lampT > (bad ? 2.5 + Math.random() * 3 : 0.4)) { t.press('aim', false); t.press('fire', false); jump(tl.lampMan, true); step(); continue; }
      // ---- a fight
      const foes = G.guards.filter(g => g.alive && !g.down && !g.brain && (g.state === 'combat' || !g.seeks && !bad && g.pos.distanceTo(P.pos) < 24)).map(g => ({ g, d: g.pos.distanceTo(P.pos), see: RP.W.los(P.pos.x, P.pos.y + 1.6, P.pos.z, g.pos.x, g.pos.y + 1.3, g.pos.z) })).sort((a, b) => (b.see - a.see) || a.d - b.d), f = foes[0];
      if (f && f.d < 55) {
        fightT += dt; if (!bad || Math.random() < dt / 2) cmd(foes.length && f.see ? 'wait' : c.mode); hold(P.inv.tern && P.inv.tern.mag + P.inv.tern.reserve > 0 ? 'tern' : 'corsa'); if (!f.see) { t.press('fire', false); t.press('aim', false); if (P.hp < 45) still(); else go(f.g.pos.x, f.g.pos.z, 0.8); step(); continue; }
        dry = P.hits === hits0 ? dry + dt : 0; hits0 = P.hits; if (dry > 12 && P.hp > 45 && f.d > 5) { t.press('fire', false); t.press('aim', false); go(f.g.pos.x, f.g.pos.z, 0.9); if (dry > 16) dry = 0; step(); continue; }   // (nothing hit for a while: he is behind something, so nearer)
        if ((errT -= dt) < 0) { errT = 0.5; err = (Math.random() - 0.5) * (bad ? 0.1 : 0.03); errP = (Math.random() - 0.5) * (bad ? 0.05 : 0.02); } const ray = RP.Cam.aimRay(), dx = f.g.pos.x - ray.o.x, dz = f.g.pos.z - ray.o.z, dy = f.g.pos.y + (f.g.crouch ? 0.8 : 1.25) - ray.o.y, q = turn(Math.atan2(dx, dz) + err, bad ? 2.6 : 5, Math.atan2(dy, Math.hypot(dx, dz)) + errP);
        t.press('aim', true); const e = P.inv[P.cur]; if (e && e.mag < 1) { t.press('fire', false); tap('reload'); } else { burst += dt; t.press('fire', q < 0.06 && burst % 0.9 < (bad ? 0.3 : 0.5)); }
        const h = Math.floor(fightT / 1.6) % 2 ? 1 : -1; t.move(P.hp < 60 && f.d < 30 ? h * 0.9 : h * 0.6, P.hp < 40 ? -0.9 : 0); step(); continue;
      }
      if (t.held && 0) return; t.press('fire', false); t.press('aim', false); if (RP.Alert.level === 0) { hold('fists'); fightT = 0; }
      if (c.mode === 'hide') { go(c.pos.x, c.pos.z); step(); continue; }
      if (P.hp < 45 && fightT > 0 && !bad) { still(); step(); continue; }   // (a breath after a fight)
      // ---- what to go for next
      let q = S === 2 ? (o.way === 'high' ? { x: 33, z: -2.5 } : { x: 0.5, z: 11 }) : G.objPos; if (o.book && S > 1 && !m.own.book && S === 2) q = { x: 22, z: -36 }; if (!q) { still(); step(); continue; }
      if (c.mode === 'fetch' || c.mode === 'lock') { still(); step(); continue; }
      // a man looking for her between here and there: she waits, he goes down, she comes
      const near = G.guards.filter(g => g.alive && g.seeks && !g.down && g.brain && Math.abs(g.pos.y - P.pos.y) < 6 && g.pos.distanceTo(P.pos) < 19).map(g => ({ g, d: g.pos.distanceTo(P.pos), ah: Math.cos(Math.atan2(g.pos.x - P.pos.x, g.pos.z - P.pos.z) - Math.atan2(q.x - P.pos.x, q.z - P.pos.z)) })).filter(e => e.ah > 0.1 || e.d < 9 || tl.hang).sort((a, b) => a.d - b.d)[0];
      if (near && S < 6 && (!bad || (forget = forget || Math.random()) < 0.4 || tl.hang)) { cmd('wait'); jump(near.g, bad); step(); continue; } if (!near) forget = 0;
      const ord = G.guards.filter(g => g.alive && !g.seeks && !g.brain && g.pos.distanceTo(P.pos) < 26 && RP.W.los(P.pos.x, P.pos.y + 1.6, P.pos.z, g.pos.x, g.pos.y + 1.3, g.pos.z))[0]; if (ord && !bad) { cmd('wait'); hold('tern'); go(ord.pos.x, ord.pos.z, 0.7); step(); continue; }
      sneak(false); cmd('come'); if (c.mode === 'come' && d > (bad ? 25 : 11)) { still(); turn(Math.atan2(c.pos.x - P.pos.x, c.pos.z - P.pos.z)); if ((st.w = (st.w || 0) + dt) > 6) { go(c.pos.x, c.pos.z, 0.8); if (d < 13) st.w = 0; } step(); continue; } st.w = 0;
      const e = go(q.x, q.z, bad ? 1 : 0.9); if (S === 5) { if (/Drive|launch|Marea/i.test(RP.HUD.interact || '') || e < 4.5) { const v = tl.boat || RP.Vehicles.list.filter(v => v.ty.water).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos))[0]; if (c.mode === 'aboard' || c.mode === 'hop') { go(v.pos.x, v.pos.z, 0.7); if (RP.Vehicles.near(P) && c.mode === 'aboard') tap('interact'); } else if (e < 1.5) still(); } }
      if (bad && !P.vehicle) t.press('sprint', Math.floor(G.time / 7) % 3 === 0); step();
    }
    still(); ['sprint', 'interact', 'fire', 'aim'].forEach(a => t.press(a, false)); if (!o.slice || G.over || m.losing) t.step(200, 1 / 60);
    return Object.assign(st, W0, { won: !!G.over && !m.losing && G.player.alive, over: !!G.over, way: m.own.way, time: Math.round(G.time - T0), clock: Math.round(G.time), caught: m.own.caught, lost: m.own.lost, book: m.own.book, fell: !G.player.alive, jumps: tl.jumps, far: Math.round(st.far), at: m.step, me: [G.player.pos.x, G.player.pos.z].map(r0), her: [tl.nora.mode, r0(tl.nora.pos.x), r0(tl.nora.pos.z)], line: tl.line, goals: [...document.querySelectorAll('#resGoals .goal')].map(e => /LOST|PERDIDA/i.test(e.innerText) ? 0 : 1).join(''), result: document.getElementById('results').innerText.replace(/\n+/g, ' | ').slice(0, 260) });
  }
  // the whole mission, going on from the last checkpoint after a fall or a loss: what it took
  function series(o) {
    const s = { tries: 0, won: false, time: 0, falls: 0, losses: 0, caught: 0, legs: [], why: [], into: [], pops: [], stall: 0, stallAt: null, far: 0 }; let r = null, had = 0; if (!o.keepGoing) RP.save.goals = undefined;
    for (s.tries = 1; s.tries <= (o.tries || 9); s.tries++) {
      r = run(Object.assign({}, o, { cont: s.tries > 1 || !!o.from || !!o.keepGoing })); s.time += r.time; const start = s.tries > 1 ? had : 0; s.caught += Math.max(0, r.caught - start); s.into.push(...r.into); s.pops.push(...r.pops); s.far = Math.max(s.far, r.far); if (r.stall > s.stall) { s.stall = r.stall; s.stallAt = r.stallAt; } s.legs.push(r.at + '@' + r.time); if (r.won) { s.won = true; break; }
      if (r.fell) s.falls++; else s.losses++; s.why.push(r.result.slice(0, 60)); if (!r.over) break; document.getElementById('resRetry').click(); t.step(2); had = G.mission.own.caught;
    }
    return Object.assign(s, { way: r.way, book: r.book, goals: r.goals, jumps: r.jumps, last: r });
  }
  function tune() { t.start('door'); t.step(2); const a = RP.Cam.yaw, b = RP.Cam.pitch; t.look(50, 0); t.step(1); BOT.k = (a - RP.Cam.yaw) / 50; t.look(0, 50); t.step(1); BOT.kp = (RP.Cam.pitch - b) / 50 || -0.0022; }
  return { run, series, tune, k: 0.0022, kp: -0.0022 };
})();
