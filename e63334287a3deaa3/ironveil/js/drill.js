/* WWII: Frontline: how a soldier looks after his weapon (the campaign only, December 2026). Until then nobody but you ever ran dry: a rifleman stood between his shots
   with both hands still, and a submachine gun had no end. Now every round is counted. After each shot a rifleman works his bolt; when the
   magazine is empty he takes the weapon down, gets behind something or on one knee, and reloads: you see it, you hear it, and for those seconds he
   can't shoot. Our own men do it too (eight rounds and the clip's ping).

   MO.drill.fired(s) is told of each round (enemy.js shoot, shootAt; squad.js). tick(s) is asked once a step whether he is reloading. step(s, dt) runs the
   clock and is called by pose(), which lets gun() move the weapon and hand() each hand, and puts the part that moves (the magazine or the bolt: the bone `work`,
   arms.js) where it belongs. A drill is a list of keys on a clock from 0 to 1: [when, where, how the hand is turned]. Where: 0 the hand's own place
   on the weapon; [x, y, z] in the weapon's frame (enemy.js, GS); { hip: [x, y, z] } from the hips. */
(function () {
  'use strict';
  const MO = window.MO, D = MO.drill = {}, V3 = THREE.Vector3, Q4 = THREE.Quaternion;
  const T = MO.TUNE.drill = {
    rounds: { r: 5, s: 28, f: 8 },                   // in a full magazine
    first: { r: [3, 5], s: [16, 28], f: [3, 8] },    // in his first, so a group does not run dry together: at least, at most
    time: { mag: 2.4, clip: 2.8, bolt: 0.9, enbloc: 2.3 },      // seconds
    vet: 0.85, recruit: 1.15,                        // times that on Veteran and on Recruit
    pace: 0.77,                                      // with a full magazine he waits this much of enemy.js's `again` between shots, so over a whole fight about as many rounds come at you as when nobody ever reloaded
    wait: 3.5,                                       // seconds he may run to cover with an empty weapon before he reloads on the move
    hear: 26, hearBolt: 14                           // metres within which it can be heard
  };
  { const A = MO.TUNE.enemy.again; for (const k of ['r', 's']) A[k] = A[k].map((v) => v * T.pace); }
  const GRASP = [0, -0.16, 0.127], KNOB = [-0.05, -0.003, 0.032], LIFT = -1.15, BACK = 0.085, AX = 0.045;      // where a hand takes the magazine; the bolt's handle, how far it turns up (about the bore, AX above the grip) and comes back
  const knob = (up, back) => { const c = Math.cos(LIFT * up), s = Math.sin(LIFT * up), x = KNOB[0], y = KNOB[1] - AX; return [x * c - y * s, AX + x * s + y * c, KNOB[2] - BACK * back]; };
  const below = (d) => [GRASP[0], GRASP[1] - d, GRASP[2] + d * 0.05], EM = [-1.45, 0, -0.1], EP = [-1.1, 0.2, 0], EK = [-0.5, 0.2, 0.9], EC = [-0.2, 0, 1.5];
  const K = {
    // a submachine gun: the left hand pulls the magazine, puts it away, brings a full one from the pouch and pushes it home
    mag: { L: [[0, 0], [0.13, GRASP, EM], [0.17, GRASP, EM], [0.25, below(0.2), EM], [0.4, { hip: [0.17, 0.05, 0.16] }, EP], [0.5, { hip: [0.17, 0.05, 0.16] }, EP], [0.67, below(0.19), EM], [0.755, GRASP, EM], [0.81, GRASP, EM], [0.97, 0]],
      carry: [[0.17, 0.36], [0.47, 0.755]], hide: [0.36, 0.47], down: 1, to: [-0.13, 0.33, 0.25], turn: [-0.42, 0.5, 0.42], jolt: 0.76, full: 0.85, snd: [[0.18, 'mag_out'], [0.755, 'mag_in'], [0.9, 'bolt']] },
    // a bolt-action rifle: the bolt after a shot, the butt still in his shoulder
    bolt: { R: [[0, 0], [0.12, 0], [0.27, knob(0, 0), EK], [0.38, knob(1, 0), EK], [0.52, knob(1, 1), EK], [0.66, knob(1, 0), EK], [0.76, knob(0, 0), EK], [1, 0]],
      up: [[0.27, 0], [0.38, 1], [0.66, 1], [0.76, 0]], back: [[0.38, 0], [0.52, 1], [0.66, 0]], down: 0, turn: [-0.04, 0.02, 0.1], jolt: 0.67, snd: [[0.34, 'bolt_up'], [0.68, 'bolt_down']] },
    // and a clip of five: bolt open, the clip from the pouch pressed down into it, bolt shut
    clip: { R: [[0, 0], [0.08, knob(0, 0), EK], [0.13, knob(1, 0), EK], [0.19, knob(1, 1), EK], [0.35, { hip: [-0.15, 0.05, 0.15] }, EP], [0.43, { hip: [-0.15, 0.05, 0.15] }, EP], [0.57, [0, 0.125, 0.06], EC], [0.66, [0, 0.082, 0.06], EC], [0.7, [0, 0.082, 0.06], EC], [0.79, knob(1, 1), EK], [0.86, knob(1, 0), EK], [0.91, knob(0, 0), EK], [1, 0]],
      up: [[0.08, 0], [0.13, 1], [0.86, 1], [0.91, 0]], back: [[0.13, 0], [0.19, 1], [0.79, 1], [0.86, 0]], down: 1, to: [-0.15, 0.27, 0.23], turn: [-0.3, 0.6, 0.05], jolt: 0.66, full: 0.91, snd: [[0.12, 'bolt_up'], [0.655, 'mag_in'], [0.88, 'bolt_down']] },
    // ours: the M1's clip of eight goes in the same way, the action already open, and it shuts by itself
    enbloc: { R: [[0, 0], [0.06, 0], [0.26, { hip: [-0.15, 0.05, 0.15] }, EP], [0.38, { hip: [-0.15, 0.05, 0.15] }, EP], [0.6, [0, 0.13, 0.05], EC], [0.72, [0, 0.085, 0.05], EC], [0.76, [0, 0.1, 0.05], EC], [0.97, 0]],
      back: [[0, 0], [0.01, 1], [0.74, 1], [0.76, 0]], down: 1, to: [-0.15, 0.27, 0.23], turn: [-0.3, 0.6, 0.05], jolt: 0.75, full: 0.8, snd: [[0, 'ping'], [0.71, 'mag_in'], [0.755, 'bolt_down']] } };
  const at = (L, u) => { if (!L || u <= L[0][0]) return 0; for (let i = 1; i < L.length; i++) if (u < L[i][0]) return MO.lerp(L[i - 1][1], L[i][1], MO.smooth(L[i - 1][0], L[i][0], u)); return L[L.length - 1][1]; };
  const load = (s, a) => { const f = T.first[s.kind], n = T.rounds[s.kind] || 0; s.rounds = a && f ? f[0] + Math.round(Math.random() * (f[1] - f[0])) : n; };
  const go = (s, k) => { const v = MO.diffK || 1; s.dr = { k: k, K: K[k], u: 0, was: 0, dur: T.time[k] * (k === 'bolt' ? 1 : v > 1.2 ? T.vet : v < 0.9 ? T.recruit : 1) * (0.94 + Math.random() * 0.12), env: 0 }; };
  const rest = (s) => { const w = s.b.work; w.position.set(0, 0, 0); w.quaternion.identity(); w.scale.setScalar(1); };
  D.fired = (s) => { if (s.mg || !T.rounds[s.kind]) return; if (s.rounds === undefined) load(s, true); s.rounds--; if (s.rounds > 0 && s.kind === 'r') go(s, 'bolt'); };
  /* true from his last round (the burst it was in over) until there are rounds in his weapon again: he can't shoot. Caught in the open he makes for the nearest cover
     first and reloads there; with none near (or posted to wait for you: enemy.js, sharp) he goes down on a knee where he is */
  D.tick = (s) => {
    if (s.rounds === undefined || s.rounds > 0 || s.mg || s.windT || s.burst > 0 && s.rounds > -4) return false;
    if (s.dr && s.dr.k !== 'bolt' || s.run) return true;      // (run: a grenade first. nerve.js)
    if (!s.dryT) { s.dryT = MO.time; s.burst = 0; const P = MO.player;
      if (s.state === 'combat' && s.los && !s.cover && !s.sharp && s.kind !== 'f' && s.perch === undefined && !s.climb && s.downT < 0) {
        const c = s.findCover(P.pos.x, P.pos.z, P.pos.y + P.eye - 0.15); s.path = null; if (c) { s.cover = { x: c.x, z: c.z, px: P.pos.x, pz: P.pos.z, until: MO.time + 5 + Math.random() * 3, t: 0.3, up: false }; s.goTo(c.x, c.z); } } }
    const far = s.cover && s.path && Math.hypot(s.cover.x - s.x, s.cover.z - s.z) > 0.9;
    if (!far && s.speed < 1.5 || MO.time - s.dryT > T.wait) { go(s, s.kind === 's' ? 'mag' : s.kind === 'f' ? 'enbloc' : 'clip'); s.dryT = 0; if (s.cover) { s.cover.up = false; s.cover.t = Math.max(s.cover.t, s.dr.dur + 0.3); s.cover.until = Math.max(s.cover.until, MO.time + s.dr.dur + 2); } else if (s.strafeT !== undefined) s.strafeT = Math.max(s.strafeT, s.dr.dur); }
    return true; };
  /* nothing to do: he tries his bolt (tells.js) */
  D.check = (s) => { go(s, 'bolt'); s.dr.dur = 1.3; };
  D.busy = (s) => !!s.dr && s.dr.k !== 'bolt' && !s.dr.full;
  /* he is dead, or gone: the magazine back in its place */
  D.end = (s) => { if (s.dr) { s.dr = null; rest(s); } };
  D.step = (s, dt) => {
    const d = s.dr; if (!d) return null; if (s.windT) { D.end(s); return null; } const k = d.K, held = MO.time - s.hitT < 0.3 || s.downT >= 0 && s.downT < 1;      // (hit, he loses his place for a moment)
    if (!held) d.u += dt / d.dur;
    if (k.full && d.u >= k.full && !d.full) { d.full = true; load(s); }      // (loaded: he can bring it up again while his hand goes back)
    if (d.u >= 1) { D.end(s); return null; }
    const u = d.u; d.env = MO.smooth(0, 0.13, u) * (1 - MO.smooth(k.full || 0.84, 1, u)); d.jolt = Math.exp(-Math.pow((u - k.jolt) * d.dur / 0.07, 2));
    if (MO.audio) for (const q of k.snd) if (u >= q[0] && (d.was < q[0] || !d.was && !q[0])) { const P = MO.player.pos, m = Math.hypot(P.x - s.x, P.z - s.z); if (m < (d.k === 'bolt' ? T.hearBolt : T.hear)) MO.audio.play(q[1], { x: s.x + Math.sin(s.h) * 0.4, y: s.y + 1.2, z: s.z + Math.cos(s.h) * 0.4, vol: d.k === 'bolt' ? 0.8 : 1.7 }); }
    d.was = u || 1e-6; return d; };
  /* the weapon: gp, gq its grip and turn in his own frame, hy how high his hips are, dk how far he is ducked (bent over it, he has it lower and further out). to: where it is held while he reloads, metres from the hips (up in
     front of his chest, the muzzle up); turn: how it is turned there, or for the bolt how far it tips in his shoulder */
  const E = new THREE.Euler(), q0 = new Q4(), q1 = new Q4(), a = new V3(), b = new V3(), hb = new V3();
  D.gun = (d, gp, gq, hy, dk) => { const k = d.K, e = d.env, t = k.turn, j = -0.05 * d.jolt;
    if (k.to) { gp.lerp(a.set(k.to[0], k.to[1] + hy - 0.17 * dk, k.to[2] + 0.13 * dk), e); gq.slerp(q0.setFromEuler(E.set(t[0], t[1], t[2], 'YXZ')), e).multiply(q1.setFromEuler(E.set(j, 0, 0, 'YXZ'))); }
    else gq.multiply(q0.setFromEuler(E.set(t[0] * e + j, t[1] * e, t[2] * e, 'YXZ')));
    gp.y += 0.008 * d.jolt; };
  // where a key is, in his own frame (own: the hand's own place there; Mh: the hips), and how the hand is turned there
  const put = (key, out, turn, own, qo, gp, gq, Mh) => { const w = key[1]; if (!w) { out.copy(own); turn.copy(qo); return; }
    turn.setFromEuler(E.set(key[2][0], key[2][1] * d1, key[2][2] * d1, 'XYZ')); if (w.hip) { out.fromArray(w.hip).applyMatrix4(Mh); return; } out.fromArray(w).applyQuaternion(gq).add(gp); turn.premultiply(gq); };
  let d1 = 1;
  /* a hand (side 1 his left, -1 his right): v, where it closes, and q, its turn, both in his own frame, moved to where the drill has it. The part that moves goes with it */
  D.hand = (s, d, side, v, q, gp, gq, Mh) => {
    const k = d.K, L = side > 0 ? k.L : k.R; if (!L) return; d1 = 1; const u = d.u; let i = 1; while (i < L.length && u >= L[i][0]) i++;
    if (i < L.length) { const e = MO.smooth(L[i - 1][0], L[i][0], u); put(L[i - 1], a, q0, v, q, gp, gq, Mh); put(L[i], b, q1, v, q, gp, gq, Mh); v.lerpVectors(a, b, e); q.slerpQuaternions(q0, q1, e); }
    const w = s.b.work;
    if (k.carry) { const c = k.carry.some((r) => u >= r[0] && u < r[1]); w.scale.setScalar(u >= k.hide[0] && u < k.hide[1] ? 0.001 : 1); if (c) { hb.copy(v).sub(gp).applyQuaternion(q0.copy(gq).invert()); w.position.set(hb.x - GRASP[0], hb.y - GRASP[1], hb.z - GRASP[2]); } else w.position.set(0, 0, 0); }
    else { const up = at(k.up, u) * LIFT, bk = at(k.back, u) * BACK; w.quaternion.setFromAxisAngle(a.set(0, 0, 1), up); w.position.set(AX * Math.sin(up), AX * (1 - Math.cos(up)), -bk); } };
})();
