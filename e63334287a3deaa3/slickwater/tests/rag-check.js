// Falling bodies, by numbers and without a browser (node tests/rag-check.js [falls]): js/ragdoll.js alone, first on flat ground, then on a roof (a box), a flight of stairs (one
// sloping box, as the game has them), a hill beside a handrail (a thin box to fall over, never to hang on) and at the edge of a drop (off it or not, never left hanging). People standing, running and crouching are pushed over from every
// side; counted are the knees and elbows that bend the wrong way, on the way down and lying there, how far a limb stretches, and how long a body takes to lie still.
'use strict';
const fs = require('fs'), path = require('path'), vm = require('vm'), G = path.join(__dirname, '..');
const read = f => fs.readFileSync(f, 'utf8');
globalThis.window = globalThis; globalThis.self = globalThis;
vm.runInThisContext(read(path.join(G, '../../lib/three/r187/three.min.js')));
const T = globalThis.THREE, near = []; let PLACE = 'flat';
globalThis.RP = { M: {}, TUNING: { gravity: 22 }, W: { ground: (x, z) => ({ y: PLACE === 'hill' ? 0.3 * z : PLACE === 'flat' ? 0 : -9 }), near: () => near, toLocal: (b, x, z, out) => { out.x = x; out.z = z; }, toWorldDir: (b, x, z, out) => { out.x = x; out.z = z; },
  topAt: (b, z) => PLACE === 'stairs' ? 0.6 * z : 0 } };
const RAIL = { y0: -0.2, y1: 0.95, hx: 60, hz: 0.07 };   // like the rails of a stoop
globalThis.RP.W.ground = (g => (x, z, y, step) => PLACE === 'rail' ? (Math.abs(z) < RAIL.hz && (y === undefined || y + (step || 0) >= RAIL.y1) ? { y: RAIL.y1, box: RAIL } : { y: 0 }) : g(x, z))(globalThis.RP.W.ground);
const EDGE = { y0: -2.6, y1: 0, hx: 60, hz: 3 };   // a loading dock to be knocked off
globalThis.RP.W.ground = (g => (x, z, y, step) => PLACE === 'edge' ? (Math.abs(z) < EDGE.hz && (y === undefined || y + (step || 0) >= 0) ? { y: 0, box: EDGE } : { y: -2.6 }) : g(x, z))(globalThis.RP.W.ground);
globalThis.RP.W.topAt = (g => (b, z) => b === RAIL ? RAIL.y1 : g(b, z))(globalThis.RP.W.topAt);
vm.runInThisContext(read(process.env.RAG || path.join(G, 'js/ragdoll.js')));
const RP = globalThis.RP, N = +process.argv[2] || 240;
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647, V = (x, y, z) => new T.Vector3(x, y, z);

// a body from its joints: bones that stand where the joints are, all without a turn of their own (the ragdoll reads places and turns the bones from there)
const UP = { spine_01: 'pelvis', spine_02: 'spine_01', spine_03: 'spine_02', neck_01: 'spine_03', Head: 'neck_01', clavicle_l: 'spine_03', clavicle_r: 'spine_03', upperarm_l: 'clavicle_l', upperarm_r: 'clavicle_r',
  lowerarm_l: 'upperarm_l', lowerarm_r: 'upperarm_r', hand_l: 'lowerarm_l', hand_r: 'lowerarm_r', thigh_l: 'pelvis', thigh_r: 'pelvis', calf_l: 'thigh_l', calf_r: 'thigh_r', foot_l: 'calf_l', foot_r: 'calf_r', ball_l: 'foot_l', ball_r: 'foot_r' };
const dir = a => V(0, -Math.cos(a), Math.sin(a));   // a limb's direction: 0 straight down, + forwards
function body(kind) {
  const leg = { stand: [[0.06, -0.04], [0.02, -0.06]], run: [[0.75, -0.35], [-0.35, -1.2]], crouch: [[1.2, -0.7], [0.9, -0.9]] }[kind], arm = { stand: [[-0.05, 0.25], [0.05, 0.3]], run: [[-0.7, 0.7], [0.6, 1.9]], crouch: [[0.5, 1.5], [0.4, 1.4]] }[kind];
  const at = { pelvis: V(0, 0, 0), spine_01: V(0, 0.1, 0), spine_02: V(0, 0.22, 0), spine_03: V(0, 0.34, -0.01), neck_01: V(0, 0.54, 0), Head: V(0, 0.62, 0.02), clavicle_l: V(0.03, 0.48, 0.02), clavicle_r: V(-0.03, 0.48, 0.02) };
  [['l', 1, 0], ['r', -1, 1]].forEach(([s, x, i]) => {
    at['thigh_' + s] = V(0.1 * x, -0.03, 0); at['calf_' + s] = at['thigh_' + s].clone().addScaledVector(dir(leg[i][0]), 0.43); at['foot_' + s] = at['calf_' + s].clone().addScaledVector(dir(leg[i][1]), 0.42); at['ball_' + s] = at['foot_' + s].clone().add(V(0, -0.07, 0.13));
    at['upperarm_' + s] = V(0.18 * x, 0.46, 0); at['lowerarm_' + s] = at['upperarm_' + s].clone().addScaledVector(dir(arm[i][0]), 0.28).add(V(0.05 * x, 0, 0)); at['hand_' + s] = at['lowerarm_' + s].clone().addScaledVector(dir(arm[i][1]), 0.26);
  });
  let low = 9; for (const k in at) low = Math.min(low, at[k].y);
  const root = new T.Object3D(), b = {}; b.pelvis = new T.Object3D(); b.pelvis.name = 'pelvis'; root.add(b.pelvis); b.pelvis.position.set(0, -low + 0.03, 0);
  for (const k in UP) { b[k] = new T.Object3D(); b[k].name = k; b[k].position.subVectors(at[k], at[UP[k]]); }
  for (const k in UP) b[UP[k]].add(b[k]);
  root.rotation.y = rnd() * 6.283; root.updateMatrixWorld(true);
  return { root, bones: b, resetAnim() {}, fwd: V(0, 0, 1).applyQuaternion(root.quaternion) };
}
// how a limb bends: [by how many degrees, which way the joint sticks out against where it should (1 right, -1 the wrong way, 0 sideways or no telling)]
const deg = 180 / Math.PI, A = V(), B = V(), C = V(), D = V();
function bend(p, a, m, e, l, r, sign) {
  A.subVectors(p[m], p[a]); B.subVectors(p[e], p[m]); const by = A.angleTo(B) * deg; C.subVectors(p[e], p[a]); D.crossVectors(C, B.subVectors(p[l], p[r]).normalize()); const w = D.length() / (C.length() || 1e-4); if (w < 0.5) return [by, 0];
  D.normalize().multiplyScalar(sign); C.normalize(); A.addScaledVector(C, -A.dot(C)); const L = A.length(); return [by, L < 1e-4 ? 0 : A.dot(D) / L];
}
let sum, stretch, long, times, never, shake, slid, high, split, hangs; const S0 = V(), S1 = V();
function run(place, N) {
  PLACE = place; near.length = 0; if (place === 'roof' || place === 'stairs') near.push({ y0: -9, hx: 60, hz: 60 }); if (place === 'rail') near.push(RAIL); if (place === 'edge') near.push(EDGE); slid = []; high = []; split = 0; hangs = 0;
  sum = { knee: { t: 0, bad: 0, worst: 0, rest: 0 }, elbow: { t: 0, bad: 0, worst: 0, rest: 0 } }; stretch = 0; long = 0; times = []; never = 0; shake = 0;
for (let i = 0; i < N; i++) {
  const kind = ['stand', 'run', 'crouch'][i % 3], a = body(kind); if (place === 'rail') { a.root.position.z = (i & 1 ? 1 : -1) * (0.3 + rnd() * 0.5); a.root.updateMatrixWorld(true); }
  if (place === 'edge') { a.root.position.z = 2.9 - rnd() * 0.5; a.root.updateMatrixWorld(true); }
  const th = rnd() * 6.283, f = 1 + rnd() * 5; a._vel = a.fwd.clone().multiplyScalar(kind === 'run' ? 3 + rnd() * 3 : 0);
  const spot = a.bones[['spine_03', 'Head', 'calf_l', 'pelvis'][i % 4]].getWorldPosition(V());
  const g = RP.Rag.start(a, V(Math.sin(th) * f, i % 5 ? 0.6 : 3.5, Math.cos(th) * f), spot, { dead: true }), p = g.p; let n = 0; S0.copy(p.pelvis); const len0 = p.hiL.distanceTo(p.knL) + p.knL.distanceTo(p.ftL);
  const look = (last) => { for (const [q, s] of [[sum.knee, [['hiL', 'knL', 'ftL', 'hiL', 'hiR', 1], ['hiR', 'knR', 'ftR', 'hiL', 'hiR', 1]]], [sum.elbow, [['shL', 'elL', 'haL', 'shL', 'shR', -1], ['shR', 'elR', 'haR', 'shL', 'shR', -1]]]]) for (const k of s) {
    const [by, way] = bend(p, ...k), bad = by > 15 && way < -0.35; if (last) { if (bad) q.rest++; } else { q.t++; if (bad) { q.bad++; q.worst = Math.max(q.worst, by * -way); } } } };
  for (; n < 720 && !g.frozen; n++) { RP.Rag.keep(); RP.Rag.update(1 / 60); look(false); stretch = Math.max(stretch, (p.hiL.distanceTo(p.knL) + p.knL.distanceTo(p.ftL)) / len0 - 1); if (n > 240) for (const k in p) shake = Math.max(shake, p[k].distanceTo(g.pp[k])); }
  look(true); if (n >= 720) never++; times.push(n / 60); long = Math.max(long, n / 60); RP.Rag.list.length = 0; high.push(Math.max(p.pelvis.y, p.chest.y)); { const q = ['pelvis', 'chest', 'head'].map(k => p[k].z); if (Math.min(...q) < 0 && Math.max(...q) > 0) split++; } if (Math.min(p.pelvis.y, p.chest.y) < -0.25 && Math.max(...Object.keys(p).map(k => p[k].y)) > -0.6) hangs++; slid.push(Math.hypot(p.pelvis.x - S0.x, p.pelvis.z - S0.z));
}
times.sort((a, b) => a - b); slid.sort((a, b) => a - b);
}
run('flat', N);
let bad = 0; const ok = (what, good, got) => { if (!good) bad++; console.log((good ? 'ok   ' : 'FAIL ') + what + ': ' + got); };
for (const k in sum) { const q = sum[k]; ok(k + 's bend the right way while falling', q.bad / q.t < 0.03, (100 * q.bad / q.t).toFixed(1) + ' % of the time wrong, at worst ' + q.worst.toFixed(0) + ' degrees'); ok(k + 's bend the right way lying there', q.rest / (2 * N) < 0.02, q.rest + ' of ' + 2 * N + ' wrong'); }
ok('legs keep their length', stretch < 0.2, (100 * stretch).toFixed(0) + ' % longer at worst'); ok('bodies come to rest', never <= N * 0.05, 'half of them in ' + times[N >> 1].toFixed(1) + ' s, 9 of 10 in ' + times[Math.floor(N * 0.9)].toFixed(1) + ' s, ' + never + ' of ' + N + ' never; ' + (shake * 100).toFixed(1) + ' cm the most a joint still moves in a step after 4 s');
const far = slid[slid.length - 1];
for (const place of ['roof', 'stairs', 'hill']) { run(place, N >> 1); const n = slid.length;
  ok('on ' + { roof: 'a roof', stairs: 'stairs', hill: 'a hill' }[place], never <= n * 0.05 && slid[n - 1] < far * 1.6 + 0.5 && sum.knee.rest + sum.elbow.rest < n * 0.08, 'half at rest in ' + times[n >> 1].toFixed(1) + ' s, 9 of 10 in ' + times[Math.floor(n * 0.9)].toFixed(1) + ' s, ' + never + ' of ' + n + ' never; the farthest slid ' + slid[n - 1].toFixed(1) + ' m (' + far.toFixed(1) + ' on flat ground); ' + (sum.knee.rest + sum.elbow.rest) + ' knees and elbows wrong lying there'); }
run('rail', N); high.sort((a, b) => a - b); const hung = high.filter(y => y > 0.55).length;
ok('beside a handrail', never <= N * 0.05 && hung + split <= N * 0.02 && sum.knee.rest + sum.elbow.rest < N * 0.08, hung + ' of ' + N + ' left hanging on it, ' + split + ' lying through it, half at rest in ' + times[N >> 1].toFixed(1) + ' s, ' + never + ' never, hips or chest at most ' + high[N - 1].toFixed(2) + ' m up');
run('edge', N);
ok('at the edge of a drop', never <= N * 0.05 && hangs <= N * 0.02 && sum.knee.rest + sum.elbow.rest < N * 0.08, hangs + ' of ' + N + ' left hanging over it, ' + high.filter(y => y > -0.3).length + ' stay up there, half at rest in ' + times[N >> 1].toFixed(1) + ' s, ' + never + ' never');
console.log(bad ? bad + ' wrong' : 'all good'); process.exit(bad ? 1 : 0);
