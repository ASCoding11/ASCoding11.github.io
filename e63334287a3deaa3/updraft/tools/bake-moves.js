/* Puts MotionKit's captured moves on Updraft's climber and writes them into the table at the end of ../moves.js, so the game
 * loads a small table instead of the whole engine and its clips:   node e63334287a3deaa3/updraft/tools/bake-moves.js
 * The climber has 11 joints and no ankles or hands. Each limb is turned to point the way the performer's does, the back is one
 * piece from hips to neck, and the hips are put at the height where the lower shoe touches the floor. */
const fs = require('fs'), path = require('path'), MK = require('../../motionkit/node.js'), M = MK.math;
const JOINTS = ['hips', 'spine', 'neck', 'aL', 'eL', 'aR', 'eR', 'lL', 'kL', 'lR', 'kR'], UP = [-1, 0, 1, 1, 3, 1, 5, 0, 7, 0, 9];
const HIP = 0.88, SOLE = [[0, -0.455, -0.085], [0, -0.455, 0.12], [0, -0.44, 0.184]];      // the shoe, from the knee
const mul = (a, b) => M.qm([], a, b), inv = a => M.qc([], a), rot = (q, v) => M.qrot([], q, v), DOWN_L = M.qaxis(0, 0, 1, Math.PI / 2), DOWN_R = M.qaxis(0, 0, 1, -Math.PI / 2);

function pose(p) {      // the player's pose now -> the climber's joints (local turns) and hips
  const W = [], P = MK.PARENTS, B = MK.B, X = MK.fk(p.pose, p.body); for (let j = 0; j < MK.BONES.length; j++) { const q = [p.pose.q[j * 4], p.pose.q[j * 4 + 1], p.pose.q[j * 4 + 2], p.pose.q[j * 4 + 3]]; W[j] = P[j] < 0 ? q : mul(W[P[j]], q); }
  const at = n => X[B[n]], up = M.norm([0, 1, 2].map(i => (at('upperArmL')[i] + at('upperArmR')[i]) / 2 - at('hips')[i])), cx = rot(W[B.upperChest], [1, 0, 0]), d = M.dot(cx, up), x = M.norm(cx.map((v, i) => v - up[i] * d));
  const w = { hips: W[B.hips], spine: M.basis(x, up, M.cross(x, up)), neck: W[B.head], aL: mul(W[B.upperArmL], DOWN_L), eL: mul(W[B.foreArmL], DOWN_L), aR: mul(W[B.upperArmR], DOWN_R), eR: mul(W[B.foreArmR], DOWN_R), lL: W[B.thighL], kL: W[B.shinL], lR: W[B.thighR], kR: W[B.shinR] };
  const q = JOINTS.map((n, i) => UP[i] < 0 ? w[n] : mul(inv(w[JOINTS[UP[i]]]), w[n]));
  let low = 9; for (const s of [1, -1]) { const h = rot(w.hips, [s * 0.1, -0.03, 0]), k = rot(s > 0 ? w.lL : w.lR, [0, -0.4, 0]); for (const v of SOLE) low = Math.min(low, h[1] + k[1] + rot(s > 0 ? w.kL : w.kR, v)[1]); }
  return { q, low: -low, y: p.pose.p[1] * HIP / 0.8961 };        // low: hip height with the lower shoe on the floor
}
function player(id, sliders) { const p = new MK.Player(MK.refBody || undefined); p.play(id, sliders || {}); return p; }
// a loop; every walk and run in MotionKit starts where the left foot lands. The climber has no ankles, so its height comes from
// its own shoes: the lower one is on the floor while the performer's is, and between steps it leaves the floor in an arc as
// high as the performer's was (HIGH at most)
const HIGH = 0.1;
function loop(id, n, sliders) {
  const p = player(id, sliders), T = p.duration, F = [], c = MK.moves[id].contacts || {}, on = (s, u) => (c[s] || []).some(([a, b]) => u >= a && u < b);
  for (let i = 0; i < n; i++) { p.seek(i / n * T); const f = pose(p); f.L = on('L', i / n); f.R = on('R', i / n); f.rise = 0; F.push(f); }
  for (let i = 0; i < n; i++) if (!F[i].L && !F[i].R && (F[(i + n - 1) % n].L || F[(i + n - 1) % n].R)) { let k = 0; while (k < n && !F[(i + k) % n].L && !F[(i + k) % n].R) k++; let top = 0; for (let j = 0; j < k; j++) { const f = F[(i + j) % n]; top = Math.max(top, f.y - f.low); } for (let j = 0; j < k; j++) { const u = (j + 1) / (k + 1); F[(i + j) % n].rise = Math.min(HIGH, top) * 4 * u * (1 - u); } }
  for (const f of F) f.h = f.low + f.rise; return { T, speed: MK.moves[id].speed, F };
}
// part of a move that isn't a loop, from t0 to t1
function part(id, t0, t1, n, sliders) { const p = player(id, sliders), F = []; for (let i = 0; i < n; i++) { p.seek(t0 + (t1 - t0) * i / (n - 1)); const f = pose(p); f.h = f.low; f.rise = 0; F.push(f); } return { T: t1 - t0, F }; }
// how far the climber goes in one turn of a loop, from how fast the shoe on the floor moves back under the hips. Prints how
// much that shoe still slides, in cm, because the legs aren't exactly the performer's
function stride(name, L) {
  const n = L.F.length, shoe = (f, s, v) => { const w = M.qm([], f.q[0], f.q[s > 0 ? 7 : 9]), k = M.qm([], w, f.q[s > 0 ? 8 : 10]), a = rot(f.q[0], [s * 0.1, -0.03, 0]), b = rot(w, [0, -0.4, 0]), c = rot(k, v); return [0, 1, 2].map(i => a[i] + b[i] + c[i] + (i === 1 ? f.h : 0)); };
  const d = []; for (let i = 0; i < n; i++) for (const s of [1, -1]) { const g = L.F[(i + 1) % n], v = SOLE.slice().sort((a, b) => shoe(L.F[i], s, a)[1] - shoe(L.F[i], s, b)[1])[0], a = shoe(L.F[i], s, v), b = shoe(g, s, v); if (L.F[i][s > 0 ? 'L' : 'R'] && g[s > 0 ? 'L' : 'R'] && a[1] < 0.03 && b[1] < 0.03) d.push(a[2] - b[2]); }  if (process.env.SHOW) console.log(name, d.map(v => (v * 100).toFixed(1)).join(' '));
  const mean = d.reduce((a, b) => a + b, 0) / d.length, st = mean * n; console.log(name.padEnd(8), 'goes', st.toFixed(2), 'm a turn (the performer', (L.speed * L.T).toFixed(2) + '), the planted shoe slides', (100 * Math.sqrt(d.reduce((a, b) => a + (b - mean) * (b - mean), 0) / d.length)).toFixed(1), 'cm a frame at most', (100 * Math.max(...d.map(v => Math.abs(v - mean)))).toFixed(1)); return st;
}
module.exports = { loop, part, player, pose, JOINTS, MK };

if (require.main === module) {
  const mark = MK.moves.leap.marks, C = { idle: loop('idle', 32), walk: loop('walk', 24), run: loop('run', 24), dash: loop('sprintGame', 24), wild: loop('runWild', 20), leap: part('leap', mark.off, mark.land, 10), land: part('landGame', 0, 1.1, 12) };
  const out = {}, all = [], RISE = 5; for (const k in C) { const c = C[k], at = all.length; for (const f of c.F) { f.q.forEach(q => { const s = q[3] < 0 ? -1 : 1; for (let i = 0; i < 3; i++) all.push(Math.round(q[i] * s * 32767)); }); all.push(Math.round(f.rise * RISE * 32767)); }
    out[k] = { n: c.F.length, at, T: +c.T.toFixed(3) }; if (c.speed && k !== 'wild') { out[k].speed = +c.speed.toFixed(2); out[k].stride = +stride(k, c).toFixed(3); } }
  // which leg leads the leap
  const f = C.leap.F[2], z = s => rot(M.qm([], f.q[0], f.q[s > 0 ? 7 : 9]), [0, -0.4, 0])[2]; out.leap.lead = z(1) > z(-1) ? 1 : -1;
  const file = path.join(__dirname, '../moves.js'), src = fs.readFileSync(file, 'utf8'), b = Buffer.from(Int16Array.from(all).buffer).toString('base64'), cut = src.indexOf('/*TABLE*/');
  fs.writeFileSync(file, src.slice(0, cut) + `/*TABLE*/\nUpMoves.CLIPS = ${JSON.stringify(out)};\nUpMoves.DATA = '${b}';\n`); console.log(all.length, 'numbers,', (b.length / 1024).toFixed(1), 'KB', JSON.stringify(out));
}
