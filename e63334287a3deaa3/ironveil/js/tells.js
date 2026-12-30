/* WWII: Frontline: what a man's body says (the campaign only, December 2026; test: tests/tells.js). Until then a guard who half made you out looked straight ahead until the
   moment he was in the fight, and one with nothing to do swayed on the spot. Now
     he looks    as he begins to notice you his head comes round to you, and his chest after it: get down, or out of his sight, and he looks away again
     he starts   the moment he knows, he jerks back before his weapon comes up; so do those he calls to, less
     he points   the one who calls the others, and an officer who whistles one forward, throws an arm out at where you are
     he waits    on his post, on a halt of his round, or one of your own men beside you: he looks about, over his shoulder, down at his weapon, eases his neck, tugs at
                 his strap, wipes his face, sets his helmet, tries his bolt. All of it stops the moment there is something to look at
   Only what you see: what he can see and hear, and how fast he notices, is enemy.js's and unchanged. pose() asks pose(s, dt) what to add to the head and chest,
   and hand() where his left hand is; hold(s) is true while he can't have his weapon up. */
(function () {
  'use strict';
  const MO = window.MO, TL = MO.tells = {}, V3 = THREE.Vector3, Q4 = THREE.Quaternion;
  const T = MO.TUNE.tells = {
    see: [0.18, 0.5],              // how sure of you he is (0 to 1) when his head starts to turn, and when it is all the way round
    neck: 1.15, chest: 0.35,       // how far round it goes (radians), and how much of that his chest does
    start: 0.2,                    // seconds a start keeps his weapon down; taken off the time before his first shot, so that comes when it always did
    point: 1.05,                   // seconds he points
    every: [3.5, 7.5]              // seconds between two things he does while he waits: at least, plus up to
  };
  /* what he does while he waits: d seconds; y, p, r his head (left, down, over to his right), cy, cp his chest: keys [when 0 to 1, how much]. L his left hand: [when, where, how it is turned]:
     0 its place on the weapon, or a place on his chest or head (that bone's frame, metres). m: which side, given at random */
  const up = (a, b, v) => [[0, 0], [a, v], [b, v], [1, 0]], HE = [-2.1, 0.3, -0.5], HF = [-2.3, 0.2, -0.9];
  const ACT = {
    glance: { d: 2.2, y: up(0.22, 0.75, 0.7), cy: up(0.3, 0.8, 0.16) },
    behind: { d: 3.0, y: up(0.28, 0.7, 1.12), cy: up(0.34, 0.74, 0.42), p: up(0.3, 0.7, -0.04) },
    weapon: { d: 2.4, y: up(0.25, 0.72, 0.18), p: up(0.25, 0.72, 0.42), one: true },
    neck: { d: 2.8, r: [[0, 0], [0.22, 0.34], [0.4, 0.34], [0.64, -0.26], [0.78, -0.26], [1, 0]], p: [[0, 0], [0.3, 0.16], [0.52, 0.22], [0.8, 0.05], [1, 0]], cp: up(0.3, 0.7, -0.05) },
    strap: { d: 2.5, p: up(0.25, 0.7, 0.16), y: up(0.25, 0.7, 0.22), one: true, L: [[0, 0], [0.27, { chest: [0.115, 0.13, 0.17] }, HE], [0.4, { chest: [0.115, 0.075, 0.18] }, HE], [0.5, { chest: [0.115, 0.13, 0.17] }, HE], [0.62, { chest: [0.115, 0.07, 0.18] }, HE], [0.72, { chest: [0.115, 0.1, 0.18] }, HE], [1, 0]] },
    face: { d: 2.3, p: [[0, 0], [0.28, 0.2], [0.6, 0.3], [0.74, 0.1], [1, 0]], one: true, L: [[0, 0], [0.3, { head: [0.05, 0.1, 0.15] }, HF], [0.46, { head: [0.0, 0.07, 0.155] }, HF], [0.6, { head: [-0.02, 0.0, 0.15] }, HF], [0.7, { head: [0.03, -0.03, 0.17] }, HF], [1, 0]] },
    helmet: { d: 2.3, p: [[0, 0], [0.3, 0.1], [0.5, -0.08], [0.68, 0.06], [1, 0]], r: up(0.34, 0.66, 0.08), one: true, L: [[0, 0], [0.32, { head: [0.1, 0.15, 0.13] }, HF], [0.48, { head: [0.095, 0.175, 0.125] }, HF], [0.62, { head: [0.1, 0.145, 0.13] }, HF], [1, 0]] },
    point: { d: T.point, L: [[0, 0], [0.24, { at: 0.56 }, null], [0.36, { at: 0.5 }, null], [0.46, { at: 0.57 }, null], [0.76, { at: 0.56 }, null], [1, 0]] }
  };
  const WAIT = ['glance', 'glance', 'behind', 'behind', 'weapon', 'neck', 'strap', 'face', 'helmet', 'bolt'];
  const key = (K, u) => { if (!K) return 0; for (let i = 1; i < K.length; i++) if (u < K[i][0]) return MO.lerp(K[i - 1][1], K[i][1], MO.smooth(K[i - 1][0], K[i][0], u)); return 0; };
  const of = (s) => s.tl || (s.tl = { y: 0, p: 0, r: 0, cy: 0, cp: 0, w: 0, act: null, u: 0, k: 0, m: 1, next: MO.time + Math.random() * T.every[1], last: '', wy: 0, wp: 0 });
  const begin = (t, n) => { t.act = ACT[n]; t.name = n; t.u = 0; t.k = 1; t.m = ACT[n].one || Math.random() < 0.5 ? 1 : -1; };
  TL.begin = (s, n) => begin(of(s), n);      // (the tests)
  const free = (s) => !s.hold && !s.windT && s.downT < 0 && s.kind !== 'c';

  /* he has just made you out (much 1), or was called to by a man who has (less) */
  TL.start = (s, much) => { if (s.downT >= 0) return; const R = s.rx, r = 0.85 + Math.random() * 0.3; R[12] -= 6.5 * much * r; R[15] -= 4.5 * much * r; R[14] += (Math.random() - 0.5) * 5 * much; R[18] -= 2 * much * r; R[20] -= 7 * much * r; R[22] += 1.9 * much * r;
    if (much === 1 && !s.hold) { s.startT = MO.time + T.start; s.fireT = Math.max(0.25, s.fireT - T.start); } };
  TL.point = (s) => { if (free(s) && !s.dr) begin(of(s), 'point'); };
  /* he can't have his weapon up, and stands */
  TL.hold = (s) => { const t = s.tl; return MO.time < s.startT || !!t && t.act === ACT.point && t.u < 0.8; };

  /* what to add to his head and chest in this picture, or null */
  TL.pose = (s, dt) => {
    if (s.cine || s.close || s.kind === 'c') return null; const t = of(s), now = MO.time;
    // --- how sure of you he is
    const sure = s.kind !== 'f' && s.state !== 'combat' && now - s.seen.t < 3 ? MO.smooth(T.see[0], T.see[1], s.aware) : 0; t.w = MO.damp(t.w, sure, sure > t.w ? 9 : 3, dt);
    if (t.w > 0.002) { const dx = s.seen.x - s.x, dz = s.seen.z - s.z; t.wy = MO.clamp(MO.angDiff(s.h, Math.atan2(dx, dz)), -T.neck, T.neck); t.wp = MO.clamp(-Math.atan2(MO.player.pos.y - s.y, Math.max(1, Math.hypot(dx, dz))), -0.5, 0.5); }
    // --- something to do while he waits
    const rest = s.state === 'idle' || s.state === 'patrol', still = rest && s.speed < 0.15 && s.aim < 0.06 && s.crouch < 0.1 && sure === 0 && free(s) && !(s.hunting || s.runTo || s.dash);
    if (!t.act && still && !s.dr && now > t.next) { let n = WAIT[Math.random() * WAIT.length | 0]; if (n === t.last || n === 'bolt' && !(MO.drill && s.kind === 'r')) n = 'glance'; t.last = n; t.next = now + T.every[0] + Math.random() * T.every[1]; if (n === 'bolt') MO.drill.check(s); else begin(t, n); }
    const A = t.act; let y = 0, p = 0, r = 0, cy = 0, cp = 0;
    if (A) { t.u += dt / A.d; if (!still && A !== ACT.point || s.dr || !free(s)) t.k = Math.max(0, t.k - dt * 5); if (t.u >= 1 || t.k <= 0) t.act = null; else { const k = MO.smooth(0, 1, t.k); y = key(A.y, t.u) * t.m * k; p = key(A.p, t.u) * k; r = key(A.r, t.u) * t.m * k; cy = key(A.cy, t.u) * t.m * k; cp = key(A.cp, t.u) * k; } }
    if (!t.act && t.w < 0.002) return null;
    t.y = MO.lerp(y, t.wy, t.w); t.p = MO.lerp(p, t.wp, t.w); t.r = r * (1 - t.w); t.cy = MO.lerp(cy, t.wy * T.chest, t.w); t.cp = cp * (1 - t.w); return t; };

  const E = new THREE.Euler(), a = new V3(), b = new V3(), q0 = new Q4(), q1 = new Q4(), qc = new Q4(), qh = new Q4(), mh = new THREE.Matrix4(), DOWN = new V3(0, -1, 0);
  const put = (s, k, out, turn, own, qo, Mc) => { const w = k[1]; if (!w) { out.copy(own); turn.copy(qo); return; }
    if (w.at) { const g = MO.angDiff(s.h, Math.atan2(s.seen.x - s.x, s.seen.z - s.z)), c = MO.clamp(g, -0.7, 1.6); b1.set(0.2, 0.19, 0).applyMatrix4(Mc); out.set(Math.sin(c), 0.1, Math.cos(c)).normalize(); turn.setFromUnitVectors(DOWN, out); out.multiplyScalar(w.at).add(b1); return; }      // (his arm straight out from the shoulder, the fist along it)
    const M = w.head ? mh.multiplyMatrices(Mc, s.b.head.matrix) : Mc; out.fromArray(w.head || w.chest).applyMatrix4(M); turn.setFromEuler(E.set(k[2][0], k[2][1], k[2][2], 'XYZ')).premultiply(w.head ? qh.copy(qc).multiply(s.b.head.quaternion) : qc); };
  const b1 = new V3();
  /* his left hand: v where it closes and q its turn, in his own frame, moved to where the act has it */
  TL.hand = (s, t, v, q, Mc) => { const A = t.act; if (!A || !A.L) return; const L = A.L, u = t.u; let i = 1; while (i < L.length && u >= L[i][0]) i++; if (i >= L.length) return;
    s.b.head.updateMatrix(); qc.setFromRotationMatrix(Mc); const e = MO.smooth(L[i - 1][0], L[i][0], u), k = MO.smooth(0, 1, t.k); put(s, L[i - 1], a, q0, v, q, Mc); put(s, L[i], b, q1, v, q, Mc); a.lerp(b, e); q0.slerp(q1, e); v.lerp(a, k); q.slerp(q0, k); };
})();
