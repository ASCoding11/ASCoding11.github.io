/* Turns recipes for MotionKit (../../../motionkit, the owner's own animation engine: see .claude/skills/character-animation) into clips on our
 * people's skeleton, in the format of js/anim.js, and measures clips of any of the libraries.
 *
 *   node tools/people/kit.js build                    roles.txt -> assets/people/roles.pack + roles.json (then bump ROLES_VERSION in js/chars.js)
 *   node tools/people/kit.js try /tmp/x "run" "pickUp weight=60"      any recipes, as clips t0, t1 ...: /tmp/x.bin + /tmp/x.json, to film with tests/strip.js
 *   node tools/people/kit.js audit [clip ...]          slide, sink, pop and seam of our clips (all of them without names); --lib /tmp/x adds a library
 *
 * Nothing of MotionKit is downloaded by players: only the finished clips are, about a tenth of its size.
 * kit-joints.json is the fixed turn from each MotionKit joint to ours. It was worked out from two takes both libraries have (a wave and a shrug),
 * the limbs then lined up with the bones themselves: every joint comes out in the same place to the millimetre. */
'use strict';
const fs = require('fs'), path = require('path'), H = path.join(__dirname, '../../..') + '/', ME = path.join(__dirname, '../..') + '/';
const MK = require(H + 'motionkit/node.js'), m = MK.math, B = MK.B, RAD = Math.PI / 180;
const rig = JSON.parse(fs.readFileSync(H + 'blacktie/tools/chars/rig.json')), C = JSON.parse(fs.readFileSync(path.join(__dirname, 'kit-joints.json')));
const BONES = JSON.parse(fs.readFileSync(H + 'blacktie/assets/anim.json')).bones, IDX = {}; rig.names.forEach((n, i) => { IDX[n] = i; });
const MAP = { pelvis: 'hips', spine_01: 'spine', spine_02: 'chest', spine_03: 'upperChest', neck_01: 'neck', Head: 'head' };
for (const [s, U] of [['l', 'L'], ['r', 'R']]) {
  Object.assign(MAP, { ['clavicle_' + s]: 'shoulder' + U, ['upperarm_' + s]: 'upperArm' + U, ['lowerarm_' + s]: 'foreArm' + U, ['hand_' + s]: 'hand' + U, ['thigh_' + s]: 'thigh' + U, ['calf_' + s]: 'shin' + U, ['foot_' + s]: 'foot' + U, ['ball_' + s]: 'toe' + U });
  for (const f of ['thumb', 'index', 'middle', 'ring', 'pinky']) for (const k of [1, 2, 3]) MAP[f + '_0' + k + '_' + s] = f + k + U;
}
const qi = q => [-q[0], -q[1], -q[2], q[3]], R0 = rig.Q[0], R0i = qi(R0);

// one MotionKit pose -> our joints' own turns (in BONES' order) and the hips in the root's frame
function convert(pose, body) {
  MK.fk(pose, body); const G = {}, q = [];
  rig.names.forEach((n, k) => { const p = rig.parents[k]; G[n] = MAP[n] ? m.qn(m.qm([], pose.G[B[MAP[n]]], C[n])) : p < 0 ? rig.Q[k] : m.qn(m.qm([], G[rig.names[p]], rig.Q[k])); });
  BONES.forEach(n => { q.push(m.qn(m.qm([], qi(G[rig.names[rig.parents[IDX[n]]]]), G[n]))); });
  return { q, p: m.qrot([], R0i, Array.from(pose.p)) };
}
// a clip of our own libraries as a MotionKit move, called my_<name> in a recipe: our captures, its sliders and its planted feet
let LIB = null;
function mine(id) {
  if (MK.moves[id] || !/^my_/.test(id)) return; const c = LIB && LIB.clips[id.slice(3)]; if (!c) throw new Error('no clip ' + id); const NB = MK.BONES.length, n = c.n, Q = new Float32Array(n * NB * 4), P = new Float32Array(n * 3), out = LIB.pose(), back = {}; for (const b in MAP) back[MAP[b]] = b;
  const tr = { l: [], r: [] };
  for (let f = 0; f < n; f++) {
    const u = f / (n - 1), { G, X } = joints(LIB, LIB.sample(c, u * c.dur * (c.loop ? 0.999999 : 1), out)), W = MK.BONES.map(b => m.qn(m.qm([], G[back[b]], qi(C[back[b]]))));
    MK.BONES.forEach((b, j) => { const p = MK.PARENTS[j]; let q = p < 0 ? W[j] : m.qn(m.qm([], qi(W[p]), W[j])); const o = (f * NB + j) * 4; if (f && Q[o - NB * 4] * q[0] + Q[o - NB * 4 + 1] * q[1] + Q[o - NB * 4 + 2] * q[2] + Q[o - NB * 4 + 3] * q[3] < 0) q = q.map(x => -x); Q.set(q, o); });
    P.set(X.pelvis, f * 3); for (const s of ['l', 'r']) tr[s].push([X['ball_' + s][0] + (c.strideV ? c.strideV[0] * u : 0), X['ball_' + s][1], X['ball_' + s][2] + (c.strideV ? c.strideV[1] * u : 0)]);
  }
  const con = {}; for (const s of ['l', 'r']) { const k = s.toUpperCase(); if (!(c.speed > 0.05)) { con[k] = c.loop || c.hit != null ? [[0, 1]] : []; continue; } const d = down(tr[s], c.speed, (n - 1) / c.dur, true), L = []; for (let i = 0; i < n;) { if (!d[i]) { i++; continue; } let e = i; while (e < n - 1 && d[e + 1]) e++; if (e - i > 1) L.push([+(i / (n - 1)).toFixed(3), +(e / (n - 1)).toFixed(3)]); i = e + 1; } con[k] = L; }
  const hit = c.hit;
  MK.addClip(id, { label: id, cat: hit != null ? 'punch' : c.speed > 1.8 ? 'run' : c.speed > 0.05 ? 'walk' : 'idle', marks: hit != null ? { go: Math.max(0.03, hit - 0.13), hit } : undefined, limb: hit != null ? (/^(cross|hookR|uppercut)$/.test(c.name) ? 'handR' : 'handL') : undefined, dur: c.dur, loop: c.loop, speed: c.speed || undefined, stride: c.strideV || [0, 0], contacts: con }, Q, P, n);
}
// which frames a foot is down, from its ball's path over the ground: within 2.5 cm of its lowest, and slower than a third of the way of walking
function down(L, speed, hz, loop) { const n = L.length - 1, lo = Math.min(...L.map(p => p[1])); return L.map((p, i) => { const i0 = Math.max(0, i - 1), i1 = Math.min(n, i + 1); return p[1] < lo + 0.025 && Math.hypot(L[i1][0] - L[i0][0], L[i1][2] - L[i0][2]) * hz / (i1 - i0) < speed / 3 + 0.1; }); }
// somebody getting their breath back: any standing loop bent over with both hands on the knees.  knees: how far the back leans (degrees); breath: the captured
// breathing, that many times as deep; wide, back, sink: how far (m) each foot moves out, the hips go back and down; gun=1: only the left hand, the right arm hangs.  The feet stay where the capture has them.
function onKnees(Q, P, o) {
  const A = { idx: Object.fromEntries(BONES.map((b, i) => [b, i])) }, N = Q.length - 1, sub = (a, b) => a.map((x, i) => x - b[i]), mad = (a, b, k) => a.map((x, i) => x + b[i] * k), nrm = v => { const l = Math.hypot(...v); return v.map(x => x / l); }, cr = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const ax = (v, a) => { const s = Math.sin(a / 2); return [v[0] * s, v[1] * s, v[2] * s, Math.cos(a / 2)]; }, arc = (a, b) => { const c = cr(a, b), w = 1 + dt(a, b); return m.qn([c[0], c[1], c[2], w]); }, flat = (v, n) => nrm(mad(v, n, -dt(v, n)));
  const fk = i => joints(A, { q: [].concat(...Q[i]), p: P[i] }), par = b => rig.names[rig.parents[IDX[b]]], put = (i, b, G, q) => { Q[i][A.idx[b]] = m.qn(m.qm([], qi(G[par(b)]), q)); }, spin = (i, b, R) => { const G = fk(i).G; put(i, b, G, m.qm([], R, G[b])); };
  // upper bone, lower bone and end bone to a point, the middle joint towards the pole
  const reach = (i, u, l, e, to, pole) => {
    let X = fk(i).X; const a = Math.hypot(...sub(X[l], X[u])), b = Math.hypot(...sub(X[e], X[l])), v = sub(to, X[u]), d = Math.min(Math.hypot(...v), (a + b) * 0.998), t = nrm(v), h = (a * a - b * b + d * d) / (2 * d), k = flat(sub(pole, X[u]), t), mid = mad(mad(X[u], t, h), k, Math.sqrt(Math.max(0, a * a - h * h)));
    spin(i, u, arc(nrm(sub(X[l], X[u])), nrm(sub(mid, X[u])))); X = fk(i).X; spin(i, l, arc(nrm(sub(X[e], X[l])), nrm(sub(to, X[l]))));
  };
  const SP = ['spine_01', 'spine_02', 'spine_03', 'clavicle_l', 'clavicle_r', 'neck_01', 'Head'], deep = o.breath || 1;
  SP.forEach(b => { const j = A.idx[b], mean = [0, 0, 0, 0]; for (let i = 0; i < N; i++) { const s = Math.sign(Q[i][j].reduce((t, x, c) => t + x * Q[0][j][c], 0)) || 1; Q[i][j].forEach((x, c) => { mean[c] += x * s; }); } m.qn(mean); for (let i = 0; i < N; i++) { let d = m.qn(m.qm([], qi(mean), Q[i][j])); if (d[3] < 0) d = d.map(x => -x); const w = Math.acos(Math.min(1, d[3])) * deep, l = Math.hypot(d[0], d[1], d[2]); if (l > 1e-6) Q[i][j] = m.qn(m.qm([], mean, [0, 1, 2].map(c => d[c] / l * Math.sin(w)).concat(Math.cos(w)))); } });
  const g = o.knees * RAD, wide = o.wide === undefined ? 0.07 : o.wide, bk = o.back === undefined ? 0.2 : o.back, sink = o.sink === undefined ? 0.07 : o.sink;
  for (let i = 0; i < N; i++) {
    const X0 = fk(i).X, G0 = fk(i).G, foot = {}; for (const [s, e] of [['l', 1], ['r', -1]]) foot[s] = mad(X0['foot_' + s], [1, 0, 0], e * wide);
    P[i] = m.qrot([], R0i, mad(X0.pelvis, [0, -sink, -bk], 1));
    [['pelvis', 0.5], ['spine_01', 0.16], ['spine_02', 0.17], ['spine_03', 0.17], ['neck_01', o.head === undefined ? -0.12 : -o.head * 0.4], ['Head', o.head === undefined ? -0.18 : -o.head * 0.6]].forEach(x => spin(i, x[0], ax([1, 0, 0], g * x[1])));
    for (const [s, e] of [['l', 1], ['r', -1]]) {
      const kn = mad(foot[s], [e * 0.1, 0.5, 0.6], 1); reach(i, 'thigh_' + s, 'calf_' + s, 'foot_' + s, foot[s], kn); put(i, 'foot_' + s, fk(i).G, G0['foot_' + s]);
      if (o.gun && s === 'r') { put(i, 'upperarm_r', fk(i).G, m.qn(m.qm([], ax([1, 0, 0], -2 * RAD), G0.upperarm_r))); continue; }   // something in this hand: the arm hangs
      const X = fk(i).X, hip = X['thigh_' + s], knee = X['calf_' + s], f = nrm(sub(knee, hip)), top = flat(sub(knee, mad(hip, sub(foot[s], hip), 0.5)), f), palm = mad(mad(hip, sub(knee, hip), 0.9), top, 0.085), wrist = mad(mad(palm, f, -0.07), top, 0.02);
      reach(i, 'upperarm_' + s, 'lowerarm_' + s, 'hand_' + s, wrist, mad(X['upperarm_' + s], [e * 0.5, -0.1, -0.25], 1));
      // the hand: its fingers down the thigh and a little inwards, its palm on it; half of the turn is the forearm's
      let F = fk(i), H = F.X['hand_' + s]; const fi = nrm(sub(F.X['middle_01_' + s], H)), up = flat(cr(sub(F.X['index_01_' + s], F.X['pinky_01_' + s]).map(x => x * e), fi), fi), want = flat(mad(f, [-e, 0, 0], 0.25), top);
      const R1 = arc(fi, want), u1 = m.qrot([], R1, up), an = Math.atan2(dt(cr(u1, top), want), dt(u1, top)), R = m.qm([], ax(want, an), R1), hand = m.qn(m.qm([], R, F.G['hand_' + s])), fo = nrm(sub(H, F.X['lowerarm_' + s])), rel = R[3] < 0 ? R.map(x => -x) : R, tw = 2 * Math.atan2(dt(rel, fo), rel[3]);
      spin(i, 'lowerarm_' + s, ax(fo, tw * 0.5)); put(i, 'hand_' + s, fk(i).G, hand);
    }
  }
  Q[N] = Q[0]; P[N] = P[0];
}
// recipe -> { n, dur, loop, Q [frame][joint], P, meta }.  o: fps, from, to (seconds of play), still (the ground it covers is taken out evenly), lunge (taken out as js/peds.js throws somebody aside: fast, slowing to nothing at this share of the time), zero (starts over the root), air (the height of a jump is taken out: the game throws the body), arms (a run to take the arms from), knees (bent over with the hands on the knees: see onKnees)
function bake(rec, under, o) {
  o = o || {}; const r = typeof rec === 'string' ? MK.recipe.read(rec) : rec, c = (mine(r.move), MK.moves[r.move]); if (!c) throw new Error('no move ' + JSON.stringify(rec));
  const sl = Object.assign({}, under, r.sliders), p = new MK.Player(); p.looping = !!c.loop; if (!p.play(r.move, sl, { blend: 0 })) throw new Error(r.move + ' is not ready');
  const T = p.duration, clip = p.clip, Q = [], P = []; let t0 = o.from || 0, t1 = o.to || T, dur, n; const LL = clip.contacts.L;
  if (clip.loop) {   // starts on the left foot's strike, after two rounds for whatever is loose to settle
    const wrap = LL.length > 1 && LL[0][0] <= 0.001 && LL[LL.length - 1][1] >= 0.999, ph0 = clip.speed > 0.05 ? (wrap ? LL[LL.length - 1][0] : LL.length ? LL[0][0] : 0) : 0;
    dur = T; n = Math.max(8, Math.round(T * (o.fps || (clip.speed > 0.05 ? 30 : 12)))) + 1; const h = T / (n - 1), sub = Math.max(1, Math.round(h * 60)), ts = clip.speed > 0.05 ? p.TL.to(ph0 * clip.T) : 0;
    let t = ts; p.t = t; p._eval(0, true); for (let k = 0; k < 2 * (n - 1) * sub; k++) { t += h / sub; p.t = t; p._eval(h / sub, false); }
    for (let i = 0; i < n - 1; i++) { const x = convert(p.pose, p.body); Q.push(x.q); P.push(x.p); for (let k = 0; k < sub; k++) { t += h / sub; p.t = t; p._eval(h / sub, false); } }
    Q.push(Q[0]); P.push(P[0]);
    const tr = p.pose.travel, sp = Math.hypot(tr[0], tr[2]), meta = { speed: +sp.toFixed(3) };
    if (sp > 0.05) { meta.stride = [+(tr[0] * T).toFixed(3), +(tr[2] * T).toFixed(3)]; meta.contacts = {}; for (const [s, S] of [['l', 'L'], ['r', 'R']]) { const L = []; clip.contacts[S].forEach(I => { let a = I[0] - ph0, b = I[1] - ph0; while (a < -1e-6) { a++; b++; } if (b > 1.0001) { L.push([a, 1], [0, b - 1]); } else L.push([a, b]); }); L.sort((x, y) => x[0] - y[0]); const M = []; L.forEach(I => { const l = M[M.length - 1]; if (l && I[0] - l[1] < 0.02) l[1] = Math.max(l[1], I[1]); else M.push(I.slice()); }); meta.contacts[s] = M.map(I => I.map(x => +x.toFixed(3))); } }
    if (o.knees) onKnees(Q, P, o);
    return { n, dur, loop: true, Q, P, meta: Object.assign(meta, { src: MK.recipe.write(r.move, sl) }), tol: 2e-3 };
  }
  dur = t1 - t0; const fps = o.fps || (clip.marks && clip.marks.hit !== undefined ? 60 : 30); n = Math.max(4, Math.round(dur * fps)) + 1; let t = 0; p._eval(0, true); const h = dur / (n - 1), sub = Math.max(1, Math.round(h * 120)); while (t < t0 - 1e-6) { const d = Math.min(1 / 60, t0 - t); t += d; p.t = t; p._eval(d, false); }
  const rt = [], up = [], Xs = []; for (let i = 0; i < n; i++) { Xs.push(convert(p.pose, p.body)); rt.push(p.pose.p.slice()); up.push(p.pose.pivot || 0); for (let k = 0; k < sub; k++) { t += h / sub; p.t = Math.min(t, T); p._eval(h / sub, false); } }
  const a = rt[0], b = rt[n - 1], rm = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  Xs.forEach((x, i) => { Q.push(x.q); const g = o.lunge ? Math.min(1, i / (n - 1) / o.lunge) : 0, u = o.still ? i / (n - 1) : 2 * g - g * g, off = o.zero || o.still || o.lunge ? [a[0] + rm[0] * u, 0, a[2] + rm[2] * u] : [0, 0, 0]; off[1] = o.air ? up[i] : 0; const d = m.qrot([], R0i, off); P.push([x.p[0] - d[0], x.p[1] - d[1], x.p[2] - d[2]]); });
  if (o.arms) {   // the arms of a run over the legs of a leap: the half step in which the same leg swings through to the front
    const run = bake(o.arms, under, { fps: 60 }), fwd = q => { const f = { q: [].concat(...q), p: [0, 0, 0] }, X = joints({ idx: Object.fromEntries(BONES.map((b, i) => [b, i])) }, f).X; return X.ball_l[2] - X.ball_r[2]; }, w = Q.map(fwd), k = w.reduce((b, v, i) => Math.abs(v) > Math.abs(w[b]) ? i : b, 0), g = Math.sign(w[k]), rw = run.Q.map(fwd), rk = rw.reduce((b, v, i) => v * g > rw[b] * g ? i : b, 0), rn = run.n - 1;
    Q.forEach((q, i) => { const x = ((rk + (i - k) / (n - 1) * rn * 0.45) % rn + rn) % rn, a = Math.floor(x); BONES.forEach((b, j) => { if (/^(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_/.test(b)) q[j] = m.slerp([], run.Q[a][j], run.Q[a + 1][j], x - a); }); });
  }
  const meta = { src: MK.recipe.write(r.move, sl), rm: rm.map(x => +x.toFixed(3)) }, hit = p.TL.marks && p.TL.marks.hit; if (hit !== undefined) { meta.hit = +(hit - t0).toFixed(3); if (clip.limb) meta.hand = clip.limb.slice(-1).toLowerCase(); }
  return { n, dur, loop: false, Q, P, meta, tol: 1e-3 };
}
// the packing of js/anim.js
function write(clips, out) {
  const buf = [], js = {}, u16 = v => buf.push(v & 255, (v >> 8) & 255), rot = q => { let k = 0; for (let i = 1; i < 4; i++) if (Math.abs(q[i]) > Math.abs(q[k])) k = i; const s = q[k] < 0 ? -1 : 1, v = []; for (let i = 0; i < 4; i++) if (i !== k) v.push(Math.max(0, Math.min(32767, Math.round((q[i] * s * Math.SQRT2 + 1) * 16383.5)))); u16(v[0] | (k & 1) << 15); u16(v[1] | (k >> 1) << 15); u16(v[2]); };
  for (const name in clips) {
    const c = clips[name], A = [], K = []; BONES.forEach((_, j) => { const r = c.Q[0][j]; (c.Q.some(f => { const d = f[j][0] * r[0] + f[j][1] * r[1] + f[j][2] * r[2] + f[j][3] * r[3] < 0 ? -1 : 1; return f[j].some((x, i) => Math.abs(x * d - r[i]) > c.tol); }) ? A : K).push(j); });
    const off = buf.length; K.forEach(j => rot(c.Q[0][j])); c.Q.forEach(f => A.forEach(j => rot(f[j]))); c.P.forEach(p => p.forEach(x => u16(Math.max(-32767, Math.min(32767, Math.round(x * 4000))) & 65535))); while (buf.length % 4) buf.push(0);
    js[name] = Object.assign({ n: c.n, dur: +c.dur.toFixed(4), loop: c.loop, off, c: K, a: A }, c.meta);
  }
  const doc = { v: 2, bones: BONES, posScale: 1 / 4000, clips: js }, pack = require('./pack.js').pack(doc, Buffer.from(buf)); fs.writeFileSync(out + '.pack', pack); fs.writeFileSync(out + '.json', JSON.stringify(doc)); console.log(out + '.pack', (pack.length / 1024).toFixed(0) + ' KB,', Object.keys(js).length, 'clips');
}

// ------------------------------------------------------------------ the libraries as the game reads them, and their numbers
async function library(more, raw) {
  const g = globalThis; g.RP = {}; g.fetch = u => Promise.resolve({ ok: true, json: () => JSON.parse(fs.readFileSync(u.split('?')[0])), arrayBuffer: () => { const b = fs.readFileSync(u.split('?')[0]); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); } });
  (0, eval)(fs.readFileSync(ME + 'js/anim.js', 'utf8')); const A = g.RP.Anim; await A.load(H + 'blacktie/assets/anim', '1'); for (const f of [ME + 'assets/people/moves', !raw && ME + 'assets/people/roles'].concat(more || [])) if (f && fs.existsSync(f + '.pack')) await A.more(f + '.pack', '1'); else if (f && fs.existsSync(f + '.bin')) await A.more(f, '1'); return A;
}
function joints(A, pose) { const G = {}, X = {}; rig.names.forEach((n, k) => { const i = A.idx[n], q = i !== undefined ? [0, 1, 2, 3].map(c => pose.q[i * 4 + c]) : rig.Q[k], p = rig.parents[k], t = n === 'pelvis' ? Array.from(pose.p) : rig.T[k]; if (p < 0) { G[n] = q; X[n] = t; return; } const P = rig.names[p]; G[n] = m.qn(m.qm([], G[P], q)); X[n] = m.qrot([], G[P], t).map((x, c) => x + X[P][c]); }); return { G, X }; }
// slide: how far the ball of a foot drifts while that foot is down (cm). Down is told the same way for every clip, from the motion itself: within 2.5 cm of
// its lowest and slower over the ground than a third of the way of walking; the first and last eighth of it are heel strike and roll-off and don't count.
// sink: below the floor (cm); pop: the largest change of a joint's turning speed between two frames of 1/60 s (rad/s); seam: the gap where a loop joins (degrees)
function audit(A, name) {
  const c = A.clips[name], r = { name, dur: c.dur, speed: c.speed, slide: 0, sink: 0, pop: 0, seam: 0, popJ: '' }, hz = 60, n = Math.round((c.loop ? 2 : 1) * c.dur * hz), out = A.pose(), TOE = 0.0012, ANK = 0.1004, tr = { l: [], r: [] }; let prev = null, pv = null;
  for (let i = 0; i <= n; i++) {
    const t = i / hz, ph = t / c.dur; A.sample(c, t, out); const { X } = joints(A, out), g = c.strideV ? [c.strideV[0] * ph, c.strideV[1] * ph] : [0, 0];
    for (const s of ['l', 'r']) { const b = X['ball_' + s], f = X['foot_' + s]; r.sink = Math.max(r.sink, TOE - b[1], ANK * 0.9 - f[1]); tr[s].push([b[0] + g[0], b[1], b[2] + g[1]]); }
    const q = Array.from(out.q); if (prev) { const v = []; for (let j = 0; j < A.NB; j++) { if (/_0/.test(BONES[j]) && !/spine|neck/.test(BONES[j])) { v.push([0, 0, 0]); continue; } v.push(m.qlog([], m.qm([], m.qc([], prev.slice(j * 4, j * 4 + 4)), q.slice(j * 4, j * 4 + 4))).map(x => x * hz)); } if (pv) v.forEach((a, j) => { const d = Math.hypot(a[0] - pv[j][0], a[1] - pv[j][1], a[2] - pv[j][2]); if (d > r.pop) { r.pop = d; r.popJ = BONES[j] + '@' + t.toFixed(2); } }); pv = v; } prev = q;
  }
  if (c.speed > 0.05) for (const s of ['l', 'r']) {
    const L = tr[s], dn = down(L, c.speed, hz);
    for (let i = 0; i <= n;) { if (!dn[i]) { i++; continue; } let e = i; while (e < n && dn[e + 1]) e++; const k = Math.round((e - i) / 8), a = i + k, b = e - k; for (let x = a; x <= b; x++) r.slide = Math.max(r.slide, Math.hypot(L[x][0] - L[a][0], L[x][2] - L[a][2])); i = e + 1; }
  }
  if (c.loop) { const a = A.sample(c, 0, A.pose()), b = A.sample(c, c.dur * 0.99999, A.pose()); for (let j = 0; j < A.NB; j++) { let d = 0; for (let k = 0; k < 4; k++) d += a.q[j * 4 + k] * b.q[j * 4 + k]; r.seam = Math.max(r.seam, 2 * Math.acos(Math.min(1, Math.abs(d))) / RAD); } }
  r.slide *= 100; r.sink *= 100; return r;
}
// ------------------------------------------------------------------ roles.txt: one block for each character, one line for each job
function roles(txt) {
  const R = []; let r = null;
  txt.split('\n').forEach(l => {
    l = l.replace(/\s*#.*$/, ''); const x = /^\s*([a-z ]+?)\s*:\s*(.+?)\s*$/i.exec(l); if (!x) return; let k = x[1]; const v = x[2]; if (k === 'character') { R.push(r = { id: v.split(/\s+/)[0], all: {}, jobs: {} }); return; }
    if (k === 'style') { const s = /^(\w+)(?:\s+(\d+))?$/.exec(v); r.all = Object.assign(MK.mix(s[1], (s[2] === undefined ? 100 : +s[2]) / 100), r.all); return; } if (k === 'all moves') { Object.assign(r.all, MK.recipe.read('x ' + v).sliders); return; } if (k === 'like') { r.like = v; return; }
    r.jobs[k] = v.split('|').map(s => { const o = {}; s = s.replace(/\[(.*?)\]/, (_, b) => { b.split(/\s+/).forEach(w => { const y = w.split('='); o[y[0]] = y[1] === undefined ? true : isNaN(+y[1]) ? y[1] : +y[1]; }); return ''; }); return { rec: s.trim(), o }; });
  }); return R;
}
const JOB = { standing: 'idle', 'running jump': 'leap', punches: 'punch', 'big punch': 'big', 'standing F': 'idleF' }, name = j => JOB[j] || j.replace(/ /g, '');
module.exports = { MK, bake, write, library, audit, roles, joints, BONES };
if (require.main === module) (async () => {
  const a = process.argv.slice(2), cmd = a.shift();
  LIB = await library(null, true);   // (never its own results a second time)
  if (cmd === 'try') { const out = a.shift(), L = {}; a.forEach((x, i) => { const o = {}; x = x.replace(/\[(.*?)\]/, (_, b) => { b.split(/\s+/).forEach(w => { const y = w.split('='); o[y[0]] = y[1] === undefined ? true : isNaN(+y[1]) ? y[1] : +y[1]; }); return ''; }); L['t' + i] = bake(x, {}, o); }); write(L, out); }
  else if (cmd === 'build') { const L = {}; roles(fs.readFileSync(path.join(__dirname, 'roles.txt'), 'utf8')).forEach(r => { for (const j in r.jobs) r.jobs[j].forEach((x, i) => { L[(r.id === 'plain' || r.id === 'any' ? '' : r.id + '.') + name(j) + (i || '')] = bake(x.rec, r.all, x.o); }); }); write(L, ME + 'assets/people/roles'); }
  else if (cmd === 'audit') { const i = a.indexOf('--lib'), lib = i < 0 ? [] : [a.splice(i, 2)[1]], A = await library(lib); console.log('clip'.padEnd(20), ' time speed slide  sink  pop seam'); (a.length ? a : Object.keys(A.clips)).forEach(n => { if (!A.clips[n]) { console.log(n, '?'); return; } const r = audit(A, n); console.log(n.padEnd(20), r.dur.toFixed(2).padStart(5), (r.speed || 0).toFixed(2).padStart(5), (r.speed > 0.05 ? r.slide.toFixed(1) : '-').padStart(5), r.sink.toFixed(1).padStart(5), r.pop.toFixed(0).padStart(4), r.seam.toFixed(1).padStart(4), r.pop > 25 ? r.popJ : ''); }); }
  else console.log(fs.readFileSync(__filename, 'utf8').split('*/')[0]);
})();
