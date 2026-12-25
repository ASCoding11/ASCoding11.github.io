/* Adds moves from the site's animation engine (../../../motionkit) to a game's clip library, assets/anim/anim.json + anim.bin:
 *
 *     node e63334287a3deaa3/groundbreaker/tools/moves/bake.js [groundbreaker|threeline]
 *
 * Both skeletons are the same 52 bones, each resting its own way round. How far each bone is turned between the two is measured here, on
 * four captures that both libraries hold (the turn is the same in every frame of all four, to a tenth of a degree), so a move
 * comes across exactly as it was captured. Run it again after changing a list below: the moves it added last time are taken out first.
 * Whose captures they are: ../../CREDITS.md. */
const fs = require('fs'), path = require('path'), MK = require('../../../motionkit/node.js'), M = MK.math;
// name in the game: [MotionKit move, its sliders, from (s), to (s), frames a second]. The fast part of a blow needs 60
const LIST = {
  groundbreaker: {
    cross2: ['cross', 'load=64 power=60 follow=62', 0, 1.0, 60],
    hook2: ['hook', 'load=58 follow=58', 0, 0.95, 60],
    haymaker: ['haymaker', 'load=68 power=60 follow=64', 0, 1.1, 60],
    lunge: ['lungePunch', 'load=60 follow=56', 0.2, 1.5, 60],
    absorb: ['jumpHigh', '', 1.309, 2.2, 30],
    absorbRun: ['runJump', '', 1.143, 1.9, 30],
    sway: ['idleDrunk', '', 0.4, 2.3, 20]
  },
  threeline: {
    cross2: ['cross', 'load=58 power=56 follow=58', 0, 1.0, 60],
    hook2: ['hook', 'load=56 follow=56', 0, 0.95, 60],
    haymaker: ['haymaker', 'load=62 power=56 follow=60', 0, 1.1, 60],
    whirl: ['spinKick', '', 0.5, 1.9, 60],
    hopKick: ['jumpKick', '', 0.72, 1.9, 60],
    hurl: ['throwGame', 'load=60 follow=58', 0, 1.2, 60],
    absorb: ['jumpHigh', '', 1.309, 2.2, 30],
    absorbRun: ['runJump', '', 1.143, 1.9, 30],
    vault: ['vault', '', 0.46, 1.12, 30]
  }
};
const UE = { hips: 'pelvis', spine: 'spine_01', chest: 'spine_02', upperChest: 'spine_03', neck: 'neck_01', head: 'Head' };
for (const s of ['L', 'R']) { const l = s.toLowerCase(), a = { shoulder: 'clavicle_', upperArm: 'upperarm_', foreArm: 'lowerarm_', hand: 'hand_', thigh: 'thigh_', shin: 'calf_', foot: 'foot_', toe: 'ball_' }; for (const k in a) UE[k + s] = a[k] + l; for (const f of ['thumb', 'index', 'middle', 'ring', 'pinky']) for (const i of [1, 2, 3]) UE[f + i + s] = f + '_0' + i + '_' + l; }
const mul = (a, b) => M.qm([], a, b), inv = a => [-a[0], -a[1], -a[2], a[3]], NB = MK.BONES.length, UPRIGHT = M.qaxis(1, 0, 0, Math.PI / 2);   // (the game's skeleton is Z up)
const apart = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3]))) * 180 / Math.PI;

function bake(game) {
  const dir = path.join(__dirname, '../../..', game, 'assets/anim'), J = JSON.parse(fs.readFileSync(path.join(dir, 'anim.json'))); let B = fs.readFileSync(path.join(dir, 'anim.bin'));
  for (const n in J.clips) if (J.clips[n].kit) { B = B.subarray(0, Math.min(B.length, J.clips[n].off)); delete J.clips[n]; }
  const gi = MK.BONES.map(b => J.bones.indexOf(UE[b])), parG = []; MK.PARENTS.forEach((p, i) => parG[gi[i]] = p < 0 ? -1 : gi[p]);
  const world = (at, par) => { const W = [], g = j => W[j] || (W[j] = par[j] < 0 ? at(j) : mul(g(par[j]), at(j))); for (let j = 0; j < NB; j++) g(j); return W; };
  // ---- the turn between the two skeletons, bone by bone
  const read = c => { let o = c.off; const Q = new Float64Array(c.n * NB * 4), R2 = Math.SQRT1_2, rot = () => { const v = [0, 2, 4].map(k => B.readUInt16LE(o + k)), m = (v[0] >> 15) | ((v[1] >> 15) << 1), r = v.map(x => ((x & 32767) / 16383.5 - 1) * R2); o += 6; r.splice(m, 0, Math.sqrt(Math.max(0, 1 - r[0] * r[0] - r[1] * r[1] - r[2] * r[2]))); return r; }; for (const j of c.c) { const r = rot(); for (let f = 0; f < c.n; f++) Q.set(r, (f * NB + j) * 4); } for (let f = 0; f < c.n; f++) for (const j of c.a) Q.set(rot(), (f * NB + j) * 4); return Q; };
  const four = (Q, f) => j => { const o = (f * NB + j) * 4; return [Q[o], Q[o + 1], Q[o + 2], Q[o + 3]]; }, TURN = []; let worst = 0;
  for (const n of ['jab', 'cross', 'hitChest', 'hitHead']) { const c = J.clips[n], Q = read(c), m = MK.moves[n]; for (let f = 0; f < c.n; f++) { const G = world(four(Q, f), parG), K = world(four(m.Q, Math.round(f / (c.n - 1) * (m.n - 1))), MK.PARENTS); for (let j = 0; j < NB; j++) { const t = mul(inv(mul(UPRIGHT, K[j])), G[gi[j]]); if (!TURN[j]) TURN[j] = t; else worst = Math.max(worst, apart(TURN[j], t)); } } }
  if (worst > .5) throw new Error('the two skeletons no longer agree: ' + worst.toFixed(2) + ' degrees');
  // ---- the moves
  const parts = [B]; let off = B.length;
  const pack = q => { let m = 0; for (let k = 1; k < 4; k++) if (Math.abs(q[k]) > Math.abs(q[m])) m = k; const s = q[m] < 0 ? -1 : 1, v = [0, 1, 2, 3].filter(k => k !== m).map(k => Math.max(0, Math.min(32767, Math.round((q[k] * s * Math.SQRT2 + 1) * 16383.5)))); v[0] |= (m & 1) << 15; v[1] |= (m >> 1) << 15; return v; };
  for (const name in LIST[game]) {
    const [id, sl, t0, t1, hz] = LIST[game][name], p = new MK.Player(MK.refBody), n = Math.round((t1 - t0) * hz) + 1, F = [], P = []; p.looping = false; p.play(id, MK.recipe.read('x ' + sl).sliders, { blend: 0 });
    for (let i = 0; i < n; i++) { p.seek(Math.min(p.duration, t0 + (t1 - t0) * i / (n - 1))); const K = world(j => [0, 1, 2, 3].map(k => p.pose.q[j * 4 + k]), MK.PARENTS), G = [], q = []; for (let j = 0; j < NB; j++) G[gi[j]] = mul(mul(UPRIGHT, K[j]), TURN[j]); for (let j = 0; j < NB; j++) q[j] = parG[j] < 0 ? G[j] : mul(inv(G[parG[j]]), G[j]); F.push(q); P.push([p.pose.p[0], -p.pose.p[2], p.pose.p[1]]); }
    // where the hips start is where the character stands
    const x0 = P[0][0], y0 = P[0][1]; P.forEach(v => { v[0] -= x0; v[1] -= y0; });
    const still = [], moves = []; for (let j = 0; j < NB; j++) (F.every(q => apart(q[j], F[0][j]) < .15) ? still : moves).push(j);
    const out = []; for (const j of still) out.push(...pack(F[0][j])); for (const q of F) for (const j of moves) out.push(...pack(q[j])); for (const v of P) for (const x of v) out.push(Math.round(x / J.posScale) & 65535);
    const b = Buffer.alloc(out.length * 2); out.forEach((v, i) => b.writeUInt16LE(v, i * 2)); parts.push(b);
    const c = J.clips[name] = { n, dur: +(t1 - t0).toFixed(4), loop: false, off, c: still, a: moves, src: MK.moves[id].src || id, kit: id }, tl = p.marks || {}; off += b.length;
    const hit = when(p, 'hit'), go = when(p, 'go'); if (hit != null) c.hit = +(hit - t0).toFixed(3); if (go != null) c.go = +(go - t0).toFixed(3);
    console.log(name.padEnd(11), id.padEnd(12), n, 'frames', (b.length / 1024).toFixed(1) + ' KB', c.hit != null ? 'goes ' + c.go + ' hits ' + c.hit : '');
  }
  fs.writeFileSync(path.join(dir, 'anim.bin'), Buffer.concat(parts)); fs.writeFileSync(path.join(dir, 'anim.json'), JSON.stringify(J)); console.log(game, 'anim.bin', (off / 1024).toFixed(0), 'KB; the skeletons agree to', worst.toFixed(2), 'degrees');
}
// when a mark of the move comes round, with its sliders: played and looked for
function when(p, what) { const c = p.clip, m = c.marks && c.marks[what]; if (m == null) return null; let best = null, d = 9; for (let t = 0; t <= p.duration; t += 1 / 240) { p.seek(t); const e = Math.abs(p.pose.src - m); if (e < d - 1e-6) { d = e; best = t; } } return best; }
bake(process.argv[2] || 'groundbreaker');
