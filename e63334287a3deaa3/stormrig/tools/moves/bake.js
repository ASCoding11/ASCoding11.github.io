/*
 * Moves from the site's MotionKit, put on Stormrig's own skeleton (the game never runs this: it only reads the result).
 *
 *   node tools/moves/bake.js            writes the clips of moves.json into assets/anim/anim.bin + anim.json
 *   node tools/moves/bake.js --check    only compares: how far MotionKit's `walk`, put through here, is from the walk the game already has
 *
 * Why not run MotionKit in the game: its captures are the ones the library already has (js/anim.js), the bodies are already drawn by
 * js/chars.js, and a second engine would cost a phone more to load than these few clips do. Each clip here is one MotionKit recipe
 * (a move and its sliders), sampled at 30 pictures a second on the hands' skeleton, so whatever the sliders say is in the file.
 *
 * The clips it writes carry `mk` (the recipe). They are taken out again before anything is added, so it can be run as often as wanted.
 * Bump ANIM_VERSION in js/chars.js afterwards, and look at them in the game.
 */
'use strict';
const fs = require('fs'), path = require('path'), HERE = __dirname, GAME = path.join(HERE, '..', '..'), MK = require(path.join(GAME, '..', 'motionkit', 'node.js'));
const m = MK.math, B = MK.B, BONES = MK.BONES, NB = BONES.length, PAR = MK.PARENTS, ANIM = path.join(GAME, 'assets', 'anim');

// ---- the skeleton as it stands in the file
const NAME = { hips: 'pelvis', spine: 'spine_01', chest: 'spine_02', upperChest: 'spine_03', neck: 'neck_01', head: 'Head' };
[['L', '_l'], ['R', '_r']].forEach(([S, s]) => {
  Object.entries({ shoulder: 'clavicle', upperArm: 'upperarm', foreArm: 'lowerarm', hand: 'hand', thigh: 'thigh', shin: 'calf', foot: 'foot', toe: 'ball' }).forEach(([a, b]) => { NAME[a + S] = b + s; });
  ['thumb', 'index', 'middle', 'ring', 'pinky'].forEach(f => { for (let k = 1; k < 4; k++) NAME[f + k + S] = f + '_0' + k + s; });
});
function skeleton(file) {
  const b = fs.readFileSync(file), j = JSON.parse(b.slice(20, 20 + b.readUInt32LE(12))), up = j.nodes.map(() => -1); j.nodes.forEach((n, i) => (n.children || []).forEach(c => { up[c] = i; }));
  const memo = {}, world = i => { if (i < 0) return { q: [0, 0, 0, 1], p: [0, 0, 0] }; if (memo[i]) return memo[i]; const n = j.nodes[i], a = world(up[i]), v = m.qrot([], a.q, n.translation || [0, 0, 0]); return memo[i] = { q: m.qn(m.qm([], a.q, n.rotation || [0, 0, 0, 1])), p: [a.p[0] + v[0], a.p[1] + v[1], a.p[2] + v[2]] }; };
  const out = {}; j.nodes.forEach((n, i) => { if (n.name) out[n.name] = Object.assign({ up: up[i] < 0 ? null : j.nodes[up[i]].name }, world(i)); }); return out;
}
const SK = skeleton(path.join(GAME, 'assets', 'people', 'hand.glb'));
function minrot(a, b) { a = m.norm(a.slice()); b = m.norm(b.slice()); const c = m.cross(a, b), d = m.dot(a, b); return d < -.9999 ? [0, 0, 1, 0] : m.qn([c[0], c[1], c[2], 1 + d]); }
// how MotionKit's joints (measured from a T-pose) sit on it: as MotionFigure.fromModel does it
function rig() {
  const X = {}, D = []; BONES.forEach(n => { X[n] = SK[NAME[n]].p; }); for (let j = 0; j < NB; j++) D.push([0, 0, 0, 1]);
  const sub = (a, b) => [X[b][0] - X[a][0], X[b][1] - X[a][1], X[b][2] - X[a][2]];
  ['L', 'R'].forEach(S => {
    const x = [S === 'L' ? 1 : -1, 0, 0], y = [0, -1, 0], u = D[B['upperArm' + S]] = minrot(x, sub('upperArm' + S, 'foreArm' + S)), f = D[B['foreArm' + S]] = m.qm([], minrot(m.qrot([], u, x), sub('foreArm' + S, 'hand' + S)), u), h = D[B['hand' + S]] = m.qm([], minrot(m.qrot([], f, x), sub('hand' + S, 'middle1' + S)), f);
    for (let j = 22; j < NB; j++) if (BONES[j].slice(-1) === S) D[j] = h; const t = D[B['thigh' + S]] = minrot(y, sub('thigh' + S, 'shin' + S)); D[B['shin' + S]] = m.qm([], minrot(m.qrot([], t, y), sub('shin' + S, 'foot' + S)), t);
  });
  const R = BONES.map((n, j) => PAR[j] < 0 ? X[n].slice() : m.qrot([], m.qc([], D[PAR[j]]), sub(BONES[PAR[j]], n)));
  return { body: MK.body(R, { ankle: -R[B.toeL][1] + X.toeL[1] }), C: BONES.map((n, j) => m.qm([], m.qc([], D[j]), SK[NAME[n]].q)) };
}
const RIG = rig(), LIB = JSON.parse(fs.readFileSync(path.join(ANIM, 'anim.json'))), BIN = fs.readFileSync(path.join(ANIM, 'anim.bin')), LB = LIB.bones, OF = {}; BONES.forEach((n, j) => { OF[NAME[n]] = j; });

// ---- one recipe, sampled
function bake(text, o) {
  o = o || {}; const r = MK.recipe.read(text), p = new MK.Player(RIG.body), G = []; if (!p.play(r.move, r.sliders, { blend: 0 })) throw new Error('no move ' + text);
  p.looping = false; const c = p.clip, a = o.from || 0, b = o.to || p.TL.T, T = c.loop ? p.TL.T : b - a, n = Math.round(T * (o.fps || 30)) + 1, Q = [], P = [], root = m.qc([], SK.root.q);
  for (let f = 0; f < n; f++) {
    p.seek(a + (f === n - 1 && c.loop ? 0 : T * f / (n - 1))); const X = MK.fk(p.pose, RIG.body), W = {}, q = []; BONES.forEach((nm, j) => { W[NAME[nm]] = m.qn(m.qm([], p.pose.G[j], RIG.C[j])); });
    LB.forEach((nm, i) => { const up = SK[nm].up; q[i] = m.qn(m.qm([], m.qc([], W[up] || SK[up].q), W[nm])); if (f && m.dot4(Q[f - 1][i], q[i]) < 0) q[i] = q[i].map(v => -v); }); Q.push(q);
    const h = [p.pose.p[0] - SK.root.p[0], p.pose.p[1] - SK.root.p[1], p.pose.p[2] - SK.root.p[2]]; if (o.still && f >= 0) { h[0] -= (p.pose.root[0] || 0) * o.still; h[2] -= (p.pose.root[2] || 0) * o.still; } P.push(m.qrot([], root, h)); G.push(X[0].slice());
  }
  const out = { n, dur: T, loop: !!c.loop, Q, P, src: c.src || c.source, mk: text };
  if (c.loop && c.speed > .05) { const v = p.pose.travel; out.speed = +Math.hypot(v[0], v[2]).toFixed(3); out.stride = [+(v[0] * T).toFixed(3), +(v[2] * T).toFixed(3)]; out.contacts = { l: c.contacts.L.map(I => I.map(x => +x.toFixed(3))), r: c.contacts.R.map(I => I.map(x => +x.toFixed(3))) }; } else if (c.loop) out.speed = 0;
  return out;
}
m.dot4 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3];

// ---- the library's own format (js/anim.js): a rotation in 6 bytes, the largest of its four numbers left out
function pack(q) { let k = 0; for (let i = 1; i < 4; i++) if (Math.abs(q[i]) > Math.abs(q[k])) k = i; const s = q[k] < 0 ? -1 : 1, v = [0, 1, 2, 3].filter(i => i !== k).map(i => Math.max(0, Math.min(32767, Math.round((q[i] * s * Math.SQRT2 + 1) / 2 * 32767)))); v[0] |= (k & 1) << 15; v[1] |= (k >> 1) << 15; return v; }
function unpack(o) { const a = BIN.readUInt16LE(o), b = BIN.readUInt16LE(o + 2), c = BIN.readUInt16LE(o + 4), k = (a >> 15) | ((b >> 15) << 1), v = [a, b, c].map(x => ((x & 32767) / 16383.5 - 1) * Math.SQRT1_2), w = Math.sqrt(Math.max(0, 1 - v[0] * v[0] - v[1] * v[1] - v[2] * v[2])); v.splice(k, 0, w); return v; }
function clipBytes(c) { return (c.c.length + c.n * c.a.length) * 6 + c.n * 6; }
function read(name) { const c = LIB.clips[name], Q = [], P = []; let o = c.off; const still = c.c.map(() => { const q = unpack(o); o += 6; return q; }); for (let f = 0; f < c.n; f++) { const q = []; c.c.forEach((j, i) => { q[j] = still[i]; }); c.a.forEach(j => { q[j] = unpack(o); o += 6; }); Q.push(q); } for (let f = 0; f < c.n; f++) { P.push([0, 1, 2].map(k => BIN.readInt16LE(o + k * 2) * LIB.posScale)); o += 6; } return { n: c.n, dur: c.dur, Q, P }; }

if (process.argv[2] === '--check') {
  const pairs = process.argv.length > 3 ? [process.argv.slice(3)] : [['walk', 'walk'], ['jog', 'jog'], ['getUpB', 'getUpBack'], ['hitChest', 'hitChest']];
  pairs.forEach(([mine, theirs]) => { const a = read(mine), b = bake(theirs), rows = LB.map((nm, j) => { let s = 0, N = 0; for (let f = 0; f < a.n; f++) { const g = Math.min(b.n - 1, Math.round(f / (a.n - 1) * (b.n - 1))); s += 2 * Math.acos(Math.min(1, Math.abs(m.dot4(a.Q[f][j], b.Q[g][j])))) * 57.3; N++; } return [nm, s / N]; }).filter(r => !/0\d/.test(r[0]) || /spine|neck/.test(r[0]));
    console.log(mine, a.n, a.dur, 'against', theirs, b.n, b.dur.toFixed(3), 'hips', a.P[0].map(v => v.toFixed(3)).join(' '), '|', b.P[0].map(v => v.toFixed(3)).join(' '), 'speed', LIB.clips[mine].speed, b.speed); console.log('  degrees apart: ' + rows.map(r => r[0] + ' ' + r[1].toFixed(0)).join(', ')); });
  process.exit();
}

const want = JSON.parse(fs.readFileSync(path.join(HERE, 'moves.json'))), keep = Object.entries(LIB.clips).filter(([, c]) => !c.mk).sort((a, b) => a[1].off - b[1].off), parts = [], clips = {}; let off = 0;
const push = b => { parts.push(b); off += b.length; if (off % 4) { const z = Buffer.alloc(4 - off % 4); parts.push(z); off += z.length; } };
keep.forEach(([n, c]) => { const b = BIN.slice(c.off, c.off + clipBytes(c)); clips[n] = Object.assign({}, c, { off }); push(b); });
Object.entries(want).forEach(([name, w]) => {
  if (clips[name]) throw new Error(name + ' is already in the library'); const k = bake(w.mk, w), an = [], co = []; LB.forEach((_, j) => { let v = 0; for (let f = 1; f < k.n; f++) for (let i = 0; i < 4; i++) v = Math.max(v, Math.abs(k.Q[f][j][i] - k.Q[0][j][i])); (v > 2e-3 ? an : co).push(j); });
  const u = []; co.forEach(j => u.push(...pack(k.Q[0][j]))); for (let f = 0; f < k.n; f++) an.forEach(j => u.push(...pack(k.Q[f][j]))); const buf = Buffer.alloc(u.length * 2 + k.n * 6); u.forEach((v, i) => buf.writeUInt16LE(v, i * 2)); let o = u.length * 2; k.P.forEach(p => p.forEach(v => { buf.writeInt16LE(Math.max(-32767, Math.min(32767, Math.round(v / LIB.posScale))), o); o += 2; }));
  const c = clips[name] = { n: k.n, dur: +k.dur.toFixed(4), loop: k.loop, off, c: co, a: an }; ['speed', 'stride', 'contacts'].forEach(x => { if (k[x] !== undefined) c[x] = k[x]; }); c.src = k.src; c.mk = w.mk; push(buf); console.log(name.padEnd(12), k.n + ' pictures', k.dur.toFixed(2) + ' s', k.speed ? k.speed + ' m/s' : '', (buf.length / 1024).toFixed(1) + ' KB', '<-', w.mk);
});
const all = Buffer.concat(parts); fs.writeFileSync(path.join(ANIM, 'anim.bin'), all); fs.writeFileSync(path.join(ANIM, 'anim.json'), JSON.stringify({ v: LIB.v, bones: LIB.bones, posScale: LIB.posScale, clips }));
console.log('anim.bin ' + (BIN.length / 1024).toFixed(0) + ' -> ' + (all.length / 1024).toFixed(0) + ' KB, ' + Object.keys(clips).length + ' clips');
