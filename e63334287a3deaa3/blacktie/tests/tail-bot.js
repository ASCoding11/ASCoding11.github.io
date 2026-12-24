// Somebody at the controls for tail-check.js (run in the page): turns the camera by the mouse, walks by the stick, presses what the screen offers.
// BOT.run({ fps, end: 'case'|'door', mode: 'careful'|'clumsy' (wrong at every beat; or wrong: [ids])|'rush'|'still'|'away'|'loses', from: step }) plays Forty Paces and says how it went.
window.BOT = (() => {
  const t = window.__RP__, G = RP.G, M = RP.M, HER_WAY = [[62.4, -20], [63.6, -12], [63, -7.6], [53, -7.6], [49.5, -8], [33, -8], [30, -8], [30, -12], [30.4, -20], [24, -20.4], [13.6, -20.4], [13, -10, 1], [24, -4.4, 1], [26.6, 2], [26.8, 8.6], [31, 12]];
  const pt = (o, x, z) => Math.hypot(o.x - x, o.z - z), r0 = v => typeof v === 'number' ? Math.round(v) : v;
  function run(o) {
    o = Object.assign({ fps: 60, end: 'case', max: 1100, mode: 'careful', gap: 19 }, o); const dt = 1 / o.fps; RP._noDraw = true; if (!o.cont) t.start('tail', o.from || undefined);
    const st = { step: [], notes: [], log: [], why: {} }, nav = { pos: null, repath: 0, stuckT: 0 }; let last = -1, seen = null, seenT = 0, knot = null, hold = 0, leg = 0, lastN = 0, lastL = 0, T0 = G.time, W0 = performance.now(), stuck = 0, near = 0;
    const m = G.mission, tl = m.tl, turn = (yaw, rate) => { const d = M.wrap(yaw - RP.Cam.yaw), s = M.clamp(d, -(rate || 3.6) * dt, (rate || 3.6) * dt); if (Math.abs(d) > 0.004) t.look(-s / BOT.k, 0); };
    const stick = (yaw, sp) => { const a = M.wrap(yaw - RP.Cam.yaw); t.move(-Math.sin(a) * sp, Math.cos(a) * sp); };
    const still = () => t.move(0, 0), tap = a => { t.press(a, true); t.step(1, dt); t.press(a, false); t.step(1, dt); }, sneak = on => { if (G.player.stealth !== on) tap('stealth'); };
    const go = (x, z, sp, look, straight) => { const P = G.player; nav.pos = P.pos; let a, d = pt(P.pos, x, z);
      if (!straight && P.pos.z > -4.6 && z < -4 && P.pos.x < 16 && P.pos.x > -16) { if (P.pos.z > 8.4 && Math.abs(P.pos.x - 0.5) > 2.5) return go(0.5, 9.4, sp, look, true); return go(0.5, -6, sp, look, true); }
      if (!o.blind && !tl.blend && (o.fear = (o.fear || 0) + dt) < 11 && m.looks.some(g => { if (!g.alive) return false; const ax = P.pos.x + Math.sin(P.yaw) * 1.5 - g.pos.x, az = P.pos.z + Math.cos(P.yaw) * 1.5 - g.pos.z, q = Math.hypot(ax, az); return q < 16.5 && !g.spy && Math.abs(P.pos.y - g.pos.y) < 4 && Math.abs(M.wrap(Math.atan2(ax, az) - g.yaw)) < 0.8; })) { still(); return d; }   // (the small map: not into a lookout's cone; not for ever)
      if (P.speed > 1) o.fear = Math.max(0, (o.fear || 0) - dt * 2); if (straight) a = Math.atan2(x - P.pos.x, z - P.pos.z); else { const mv = RP.AI.goTo(nav, x, z, dt); a = Math.atan2(mv.dx, mv.dz); }
      if (d < 0.35) { still(); if (look != null) turn(look); return d; }
      G.civilians.forEach(c => { if (c.gone) return; const dx = c.pos.x - P.pos.x, dz = c.pos.z - P.pos.z, q = Math.hypot(dx, dz), b = M.wrap(Math.atan2(dx, dz) - a); if (q < 1.6 && Math.abs(b) < 0.9 && d > 1.4) a -= (b >= 0 ? 1 : -1) * (0.95 - Math.abs(b)); });   // (round people in the way)
      turn(look == null ? a : look); if (P.speed < 0.2) stuck += dt; else stuck = 0; if (stuck > 0.7) { a += 1.2; if (stuck > 1.5) { stuck = 0; nav.path = null; } } stick(a, sp == null ? 1 : sp); return d; };
    // the seven beats (tailbeats.js): what somebody does who reads the line on the screen, or gets every one of them wrong. True if that is all for this step
    const TB = RP.TailBeats, bad = id => o.mode === 'clumsy' || (o.wrong || []).includes(id), done = {};
    const note = () => { const b = tl.bt; if (st.lw == null) st.lw = tl.w; for (const id of TB.IDS) { const v = b[id], w = done[id] || (v === null ? null : done[id] = { from: Math.round(G.time - T0) }); if (w && v !== 0 && w.to == null) { w.to = Math.round(G.time - T0); w.v = v; w.up = tl.w - st.lw; } } st.lw = tl.w; st.beats = done; st.w = Math.max(st.w || 0, tl.w); };
    const beat = (P, him, vis, d) => {
      const b = tl.bt;
      const pick = ok => { if (RP.HUD.interact && ok) tap('interact'); };
      if (b.paper === 0 && !bad('paper')) { const q = tl.sheet.position; if (him.mode === 'walk' && !tl.eyes.length || pt(P.pos, q.x, q.z) < 6) { go(q.x, q.z); pick(!m.looks.some(g => g.alive && g.spy > 0) && !tl.eyes.length); return true; } }
      if (b.twin === 0 && bad('twin') && tl.twin.off) { go(tl.twin.pos.x, tl.twin.pos.z); return true; }
      if (b.shade === 0) { if (bad('shade')) { if (d > 14 || tl.blend) go(him.pos.x, him.pos.z); else still(); return true; } let k = null, kd = 1e9; RP.Tail.CROWD.forEach(c => { const q = pt(P.pos, c[0], c[1]); if (q < kd) { kd = q; k = c; } }); if (tl.blend) still(); else go(k[0], k[1]); return true; }
      if (b.door === 0) { const q = bad('door') ? tl.cross ? null : TB.TAKEN : TB.DOOR; if (q) { if (go(q.x, q.z, pt(P.pos, q.x, q.z) < 3 ? 0.6 : 1) < 0.5) still(); return true; } }
      if (b.cut === 0 && (bad('cut') || o.cut)) { const Y = bad('cut') ? [[0, -56], [9, -57], [12, -56.6], [20, -51], [31, -47.5]] : [[0, -54.5], [8, -51.6], [20, -51], [31, -47.5]]; tl.leg = tl.leg || 0; t.press('sprint', bad('cut') && tl.garden && P.pos.x < 20);   // (a run in the lane is noticed there, and is not this mistake)
        if (tl.leg < Y.length - 1 && pt(P.pos, Y[tl.leg][0], Y[tl.leg][1]) < 1.2) tl.leg++; go(Y[tl.leg][0], Y[tl.leg][1]); return true; }
      if (bad('cut') && b.cut !== 0) t.press('sprint', false);
      if (b.cut === 0 && !vis) { const q = G.objPos || { x: 14, z: -63 }; go(q.x, q.z); return true; }
      if (b.hail === 0) { if (bad('hail')) { still(); return true; } go(tl.crier.pos.x, tl.crier.pos.z); pick(true); return true; }
      if (b.walk === 0 && bad('walk')) { if (tl.pair.some(e => pt(P.pos, e.pos.x, e.pos.z) < 6)) still(); else go(35, -45); return true; }   // (keeps well away from the two of them)
      if (b.walk === 0 && !bad('walk')) { const e = tl.pair, x = (e[0].pos.x + e[1].pos.x) / 2 - 0.9, z = (e[0].pos.z + e[1].pos.z) / 2, q = pt(P.pos, x, z); if (q < 0.4) still(); else go(x, z, q < 1.5 ? 0.6 : 1); return true; }
      return false;
    };
    ['interact', 'sprint', 'fire', 'stealth', 'aim'].forEach(a => t.press(a, false)); still();
    for (let i = 0; !G.over && !m.losing && i < o.max * o.fps && performance.now() - W0 < (o.wall || 1e9); i++) {
      const P = G.player, him = tl.mark, S = m.step, d = pt(P.pos, him.pos.x, him.pos.z), vis = tl.clear, T = () => +(G.time - T0).toFixed(0);
      if (S !== last) { st.step.push([S, T(), +tl.meter.toFixed(2), tl.n]); last = S; hold = 0; leg = 0; knot = null; }
      if (tl.n !== lastN || tl.lost !== lastL) { st.notes.push([tl.n !== lastN ? 'NOTICED ' + st.lastWhy : 'LOST', T(), S, 'him ' + [him.pos.x, him.pos.z, him.i].map(r0), 'me ' + [P.pos.x, P.pos.z].map(r0), r0(d)]); lastN = tl.n; lastL = tl.lost; }
      if (tl.rise) { st.why[tl.line] = +((st.why[tl.line] || 0) + dt).toFixed(3); st.lastWhy = tl.line; }
      if (o.trace && i % (o.fps * o.trace) === 0) st.log.push([S, T(), tl.meter.toFixed(2), tl.line, 'h', him.i, him.mode, r0(him.pos.x), r0(him.pos.z), 'p', r0(P.pos.x), r0(P.pos.z), P.speed.toFixed(1), r0(d)].join(' '));
      if (o.at) o.at(S, tl, st);
      if (vis || !seen) { seen = { x: him.pos.x, z: him.pos.z }; seenT = 0; } else seenT += dt;
      if (S === 0) {
        if (P.pos.z > 38) go(31.8, 36.5); else if (pt(P.pos, tl.him.pos.x, tl.him.pos.z) > 13) go(24, 31);
        else { still(); turn(Math.atan2(tl.him.pos.x - P.pos.x, tl.him.pos.z - P.pos.z)); if (tl.eyed === tl.him && RP.HUD.interact && ++near > 0.3 * o.fps) tap('interact'); }
        t.step(1, dt); continue;
      }
      if (o.mode === 'still') { still(); t.step(1, dt); continue; }
      if (o.mode === 'rush') { t.press('sprint', true); go(him.pos.x, him.pos.z); t.step(1, dt); continue; }
      if (o.mode === 'away') { go(30, 45); t.step(1, dt); continue; }
      if (o.mode === 'loses' && !o.done && S === 1 && T() > 60) { still(); if (tl.cold) o.done = true; t.step(1, dt); continue; }   // (looks away for a while, then goes after him)
      const to = tl.cold || seenT > 8 && G.objPos ? G.objPos : seen;
      if (tl.cold) { if (!st.gone) st.gone = G.time; go(to.x, to.z); if (RP.HUD.interact) tap('interact'); t.step(1, dt); continue; }
      if (st.gone && !st.back) st.back = Math.round(G.time - st.gone + 22);   // (from the moment he was out of sight)
      note();
      if (S < 4) {
        if (beat(P, him, vis, d)) { t.step(1, dt); continue; }
        const yaw = Math.atan2(to.x - P.pos.x, to.z - P.pos.z), warned = him.mode === 'stop' || him.mode === 'hide' || tl.due || tl.eyes.length > 0;
        if (warned && !hold && him.mode !== 'bolt') { let b = null, bd = tl.due ? 12 : 9; RP.Tail.CROWD.forEach(k => { const q = pt(P.pos, k[0], k[1]); if (q < bd && pt(him.pos, k[0], k[1]) > 7) { bd = q; b = k; } }); knot = b; hold = 1; }   // (the nearest people he can be among in time)
        const coming = vis && d < 16 && Math.cos(him.yaw - Math.atan2(P.pos.x - him.pos.x, P.pos.z - him.pos.z)) > 0.3; if (!warned && !coming) hold = 0; else if (coming && !hold) { hold = 1; }
        if (hold) { if (knot && !tl.blend) go(knot[0], knot[1]); else { still(); turn(yaw + (tl.eyes.length ? 1.1 : 0)); } }
        else if (d > o.gap || !vis) go(to.x, to.z); else if (d > o.gap - 5) go(to.x, to.z, 0.6); else { still(); turn(yaw); }
      } else if (S === 4) { const C = RP.Tail.CORNER; if (go(C.x, C.z, pt(P.pos, C.x, C.z) < 4 ? 0.5 : 1) < 0.5) { still(); turn(0.2); } }
      else if (tl.bye != null) still();
      else if (o.end === 'case' && !tl.took) {
        const a = tl.him, b = tl.bag.position, C = RP.Tail.CORNER, q = pt(P.pos, b.x, b.z), turned = Math.cos(a.yaw - Math.atan2(P.pos.x - a.pos.x, P.pos.z - a.pos.z)) > 0;
        if (tl.has) { sneak(true); go(60.5, -41); if (!vis) sneak(false); }
        else if (!tl.aud.gone && tl.aud.pos.z < -11) still();   // (let her go first)
        else { sneak(true); if (turned) { if (q > 6) go(C.x, C.z); else still(); } else if (q < 8 || !st.go) { st.go = 1; go(b.x, b.z - 0.7); } else go(b.x, b.z - 0.7); if (RP.HUD.interact) tap('interact'); }
      } else {
        const b = tl.aud, a = tl.him, L = HER_WAY, db = pt(P.pos, b.pos.x, b.pos.z), turned = !a.gone && P.pos.z < a.pos.z + 1 && (a.warn || Math.cos(a.yaw - Math.atan2(P.pos.x - a.pos.x, P.pos.z - a.pos.z)) > 0.4);
        if (o.slice && !st.leg) { let q = 1e9; st.leg = 1; if (P.pos.z > -19 || P.pos.x < 60) L.forEach((w, n) => { const e = pt(P.pos, w[0], w[1]); if (e < q) { q = e; leg = n; } }); }
        while (leg < L.length - 1 && pt(P.pos, L[leg][0], L[leg][1]) < 0.9) leg++; sneak(leg < 2);
        if (leg === 0 && turned) { if (P.pos.z > -29) go(RP.Tail.CORNER.x, RP.Tail.CORNER.z); else still(); } else if (leg > 1 && db < 11 && vis || leg > 1 && (b.mode === 'stop' || b.looking) && db < 26 && vis || b.pos.z < -12 && db < 9) { still(); turn(Math.atan2(b.pos.x - P.pos.x, b.pos.z - P.pos.z)); } else go(L[leg][0], L[leg][1], 1, null, !L[leg][2]);
      }
      t.step(1, dt);
    }
    still(); ['sprint', 'interact'].forEach(a => t.press(a, false)); if (!o.slice || G.over || m.losing) t.step(130, 1 / 60);   // (slice: stops part of the way, for a picture; go on with cont)
   
    return Object.assign(st, { won: !!G.over && !m.losing, over: !!G.over, end: m.end, time: r0(G.time - T0), n: tl.n, lost: tl.lost, w: tl.w, most: st.w || 0, unseen: m.unseen, at: m.step, said: tl.said, result: document.getElementById('results').innerText.replace(/\n+/g, ' | ').slice(0, 300), me: [G.player.pos.x, G.player.pos.z].map(r0), him: [tl.mark.pos.x, tl.mark.pos.z, tl.mark.i, tl.mark.mode].map(r0), meter: +tl.meter.toFixed(2), out: r0(tl.out) });
  }
  return { run, k: 0.0022 };
})();
