/* WWII: Frontline: what your fire does to a man it does not hit (25 December 2026; test: tests/nerve.js). Until then a round past his ear changed
   nothing, and he stood and watched a grenade go off at his feet. Campaign only: Warzone does not load this file, and enemy.js and weapon.js work without it.
     near misses  each of your rounds that passes close to a man who is in the fight, or strikes what is beside him, wears on his nerve. When it goes he
                  ducks: he stops shooting for about a second, and if he stood in the open he makes for cover; his first shot afterwards is a poor one.
                  Then he holds out for a few seconds whatever you do, so nobody can be kept down for good. A man behind a machine gun ducks too.
     grenades     a man who sees one land near him (or hears it, close by) runs, away from it and round a corner if there is one. It takes him a
                  moment, longer when he did not know about you, and now and then he does not notice. A man on a machine gun, on a perch or with his
                  legs shot stays and ducks. Every grenade counts, one a shot grenadier drops as well.
   NV.tick runs after jobs.js has had its say: true when it has decided for him (o.aim, o.run, o.face, o.crouch, o.duck). */
(function () {
  'use strict';
  const MO = window.MO, NV = MO.nerve = {};
  const N = NV.N = {
    near: 1.1, wear: { bolt: 1.25, clip: 0.55, auto: 0.27 }, fade: 0.4, tough: { r: 1, s: 1.3 },      // how close counts (metres); what a round right past him takes of his nerve (1), by gun, and half of it at the edge; what he gets back in a second; how much more it takes to shake the men with submachine guns
    down: [0.9, 0.6], again: [2.2, 1.8], vet: 0.6,      // seconds he stays down, and then holds out: at least, plus up to. On Veteran he is down for this much of it
    scare: 6.5, hear: 2.2, notice: [0.8, 0.6], react: [0.6, 0.5], late: 0.45, pace: 1.15      // grenades: how near one has to lie; how near he hears it behind him; the share who notice (in the fight, not yet in it); seconds until he runs, at least, plus up to, and more when he did not know about you; how much faster than usual he runs
  };
  const rnd = (a) => a[0] + Math.random() * a[1], vet = () => (MO.diffK || 1) > 1.2;

  /* one of your rounds: from o along v for len metres; skip is the man it struck */
  NV.crack = (ox, oy, oz, v, len, skip, G) => {
    const t = MO.time, w = G.bolt ? N.wear.bolt : G.auto ? N.wear.auto : N.wear.clip;
    for (const s of MO.enemies.list) { if (!s.alive || s === skip || s.state !== 'combat' || s.downT >= 0 || t < (s.steady || 0)) continue;
      const k = Math.min(len, ((s.x - ox) * v.x + (s.z - oz) * v.z) / Math.max(1e-6, v.x * v.x + v.z * v.z)); if (k < 1.5) continue;      // (where along its way it passes him)
      const y = oy + v.y * k, top = s.hy === undefined ? s.y + 1.6 : s.hy, d = Math.hypot(ox + v.x * k - s.x, oz + v.z * k - s.z, Math.max(0, y - top, s.y + 0.4 - y)); if (d > N.near) continue;
      s.nerve = Math.max(0, (s.nerve || 0) - (t - (s.nerveT || 0)) * N.fade) + w * (1 - 0.5 * d / N.near) / N.tough[s.kind === 's' ? 's' : 'r']; s.nerveT = t;
      s.rx[15] += 1.6; s.rx[12] += 1.1; s.fireT = Math.max(s.fireT, 0.2);      // (his head goes down between his shoulders for a moment)
      if (s.nerve >= 1) down(s, t); }
  };
  function down(s, t) {
    const P = MO.player, k = rnd(N.down) * (vet() ? N.vet : 1); s.nerve = 0; s.pinT = t + k; s.steady = s.pinT + rnd(N.again); s.first = true; s.wildT = Math.max(s.wildT, s.pinT + 0.3);
    if (s.cover) { s.cover.up = false; s.cover.t = Math.max(s.cover.t, k); s.cover.until = Math.max(s.cover.until, s.pinT + 2); return; }
    if (s.hold || s.perch !== undefined || s.climb || s.focus && s.focus.live) return;
    const c = s.findCover(P.pos.x, P.pos.z, P.pos.y + P.eye - 0.15); if (c) { s.cover = { x: c.x, z: c.z, px: P.pos.x, pz: P.pos.z, until: t + 9 + Math.random() * 6, t: 0.3 + k, up: false }; s.path = null; s.goTo(c.x, c.z); }
  }

  /* has he noticed this grenade: he sees where it lies, or it is close enough to hear */
  function sees(s, n, d) {
    if (d < N.hear) return true; const dx = n.p.x - s.x, dz = n.p.z - s.z;
    return (dx * Math.sin(s.h) + dz * Math.cos(s.h)) / d > -0.2 && MO.phys.los(s.x, s.y + 1.5 - s.crouch * 0.5, s.z, n.p.x, n.p.y + 0.12, n.p.z);
  }
  /* somewhere he can be before it goes off: out of its reach, better still with something solid between */
  function away(s, n, d) {
    const a0 = Math.atan2(s.x - n.p.x, s.z - n.p.z), P = MO.player, far = 8.2; let best = null, bc = 1e9;
    for (let k = 0; k < 11; k++) { const a = a0 + (k ? (k & 1 ? 1 : -1) * Math.ceil(k / 2) * 0.32 : 0), r = Math.max(3.5, (far - d) * (0.8 + 0.4 * Math.random())), x = s.x + Math.sin(a) * r, z = s.z + Math.cos(a) * r;
      if (!MO.phys.walkable(x, z) || !MO.phys.los(s.x, s.y + 0.9, s.z, x, s.y + 0.9, z)) continue; const nd = Math.hypot(x - n.p.x, z - n.p.z), hid = !MO.phys.los(n.p.x, n.p.y + 0.3, n.p.z, x, s.y + 1, z);
      const c = (hid ? 0 : Math.max(0, far - nd)) + r * 0.25 + Math.abs(a - a0) * 0.6 + (Math.hypot(x - P.pos.x, z - P.pos.z) < 3 ? 3 : 0); if (c < bc) { bc = c; best = { x: x, z: z }; } }
    return best;
  }
  NV.tick = (s, dt, o) => {
    const t = MO.time;
    // --- a grenade on the ground near him
    for (const n of MO.actions.nades) { if (!n.on || !n.bounces || s.nadeNo === n.no) continue; const d = Math.hypot(n.p.x - s.x, n.p.z - s.z); if (d > N.scare || Math.abs(n.p.y - s.y) > 2.2 || !sees(s, n, d)) continue;
      const war = s.state === 'combat'; s.nadeNo = n.no; s.run = Math.random() < N.notice[war ? 0 : 1] ? { n: n, no: n.no, at: t + rnd(N.react) + (war ? 0 : N.late), path: null, pi: 0 } : null; }
    const R = s.run;
    if (R) { const live = R.n.on && R.n.no === R.no;
      if (!live && t > R.end) { s.run = null; s.quick = 1; s.path = null; }
      else if (t >= R.at) { if (live) R.end = t + 0.35;      // (down for a moment after the bang)
        s.cover = null; s.mk = null; s.rushT = 0; if (s.windT) { s.windT = 0; s.noLosT = 0; }
        const stays = s.hold || s.perch !== undefined || s.downT >= 0 || s.climb;
        if (!R.path && !stays && !R.went) { R.went = true; const g = away(s, R.n, Math.hypot(R.n.p.x - s.x, R.n.p.z - s.z)); if (g) { s.noPathT = 0; s.goTo(g.x, g.z); R.path = s.path; R.pi = 0; } }
        if (R.path) { if (s.path === R.path) R.pi = s.pi; else { s.path = R.path; s.pi = R.pi; } s.repath = 1; }      // (what he was about had other ideas: his way out stands)
        const go = live && R.path && R.pi < R.path.length; s.quick = go ? N.pace : 1; if (!go) s.path = null;
        o.aim = false; o.run = true; o.crouch = o.duck = !go; if (!go) o.face = Math.atan2(s.x - R.n.p.x, s.z - R.n.p.z); return true; } }
    // --- his nerve went a moment ago
    if (t < (s.pinT || 0)) { s.mk = null; if (s.downT >= 0) return false; const go = !s.hold && s.path && s.pi < s.path.length && s.cover; o.aim = false; if (go) o.run = true; o.crouch = o.duck = !go; if (!go) s.path = null; return true; }
    return false;
  };
})();
