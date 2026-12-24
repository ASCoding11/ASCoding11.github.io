// A drive as a player has it: from Times Square down to the Battery and back up the FDR, on real key presses or a made-up controller, with the traffic there. A driver in the test looks
// ahead along the way, brakes for corners and for whoever is in front, and tries to get round. Then: what the hands and eyes had to put up with.
//   KIND=saloon|cab|van|sports PAD=1 LEG=down|up|fdr|blocks|village MIN=minutes Q=medium node tests/play.js tests/cars-drive.js        (about a minute of clock for a minute of play)
//   corners: the way the car is going against the middle of the view, in degrees (how much of the corner is out of sight) · near: how close the camera was pushed in behind the car
//   held: seconds stood still behind somebody · hits: harder than 1.6 m/s · kerbs: wheels up or down a kerb, how hard it is felt (roll and shake) and what it costs in speed
const E = process.env, kind = E.KIND || 'saloon', pad = !!E.PAD, leg = E.LEG || 'blocks', min = +(E.MIN || 3);
const LEGS = { down: [[-560, -870], [-560, 5380]], up: [[-560, 5380], [1830, 900], [-560, -870]], fdr: [[2954, 3482], [2724, 2710], [2226, 2006], [1837, 1023], [1843, 0], [1891, -590]], blocks: [[-560, -870], [-300, -560], [-620, -200], [-200, 60], [-600, 420], [-300, 900], [-700, 1300], [-200, 1700]], village: [[-560, 2300], [-700, 2700], [-300, 3000], [-800, 3500], [-200, 3900], [-500, 4500], [-300, 5200]] };
await ev(async ([kind, pad, legs]) => {
  const G = RP.G, R = __RP__, M = RP.M; let gp = null;
  if (pad) { gp = { id: 'test', index: 0, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [gp]; }
  await R.start('new'); if (RP.Run.cur) RP.Run.quit(); RP.Clock.set(14); const from = legs[0], s0 = RP.Roads.snap(from[0], from[1], null, 120); await R.go(s0.x, s0.z, s0.yaw); R.sim(60);
  const s = RP.Roads.snap(from[0], from[1], null, 120), v = RP.Vehicles.spawn(kind, s.x, s.z, s.yaw); v.keep = true; RP.Vehicles.enter(G.player, v); RP.Cam.yaw = v.yaw; const via = legs.slice(1), P = []; let x = s.x, z = s.z;
  via.forEach(q => { const r = RP.Roads.route(x, z, q[0], q[1], 0, 0); if (r) { P.push(...r.P); x = q[0]; z = q[1]; } });
  const D = window.D = { v, P, i: 2, t: 0, back: 0, stuck: 0, log: { m: 0, t: 0, held: 0, hits: [], corner: [], kerb: [], near: [], slip: 0, over: 0, stuck: 0, dims: [] }, worst: 0, keys: {} };
  const key = (c, on) => { if (!!D.keys[c] === !!on) return; D.keys[c] = on; window.dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code: c, key: c.slice(-1).toLowerCase(), bubbles: true })); };
  // hands: on keys full lock or none, tapped as often as is needed (a tap lasts 0.08 s at least); on a pad as far as wanted, at a thumb's speed
  let sx = 0, tap = 0, kx = 0; D.hands = (st, th) => { if (gp) { sx += M.clamp(st - sx, -0.08, 0.08); gp.axes[0] = sx; const b = gp.buttons; b[7].value = Math.max(0, th); b[7].pressed = th > 0.1; b[6].value = Math.max(0, -th); b[6].pressed = th < -0.1; return; }
    if (--tap < 0) { const k = Math.abs(st) > 0.22 || Math.abs(st) > 0.08 && Math.random() < Math.abs(st) * 3 ? Math.sign(st) : 0; if (k !== kx) { kx = k; tap = 5; } } key('KeyA', kx < 0); key('KeyD', kx > 0); key('KeyW', th > 0.15); key('KeyS', th < -0.2); };
  D.step = () => {
    const x = v.pos.x, z = v.pos.z, sp = Math.hypot(v.vx, v.vz), fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), L = D.log, n = P.length; if (D.i >= n - 2 && Math.hypot(P[n - 2] - x, P[n - 1] - z) < 25) return false;
    while (D.i < n - 2 && ((P[D.i] - x) * (P[D.i] - P[D.i - 2]) + (P[D.i + 1] - z) * (P[D.i + 1] - P[D.i - 1]) < 0 || Math.hypot(P[D.i] - x, P[D.i + 1] - z) < 4)) D.i += 2;
    const at = d => { let i = D.i, px = x, pz = z, sg = Math.hypot(P[i] - x, P[i + 1] - z); while (sg < d && i < n - 2) { d -= sg; px = P[i]; pz = P[i + 1]; i += 2; sg = Math.hypot(P[i] - px, P[i + 1] - pz); } const k = sg > 0.01 ? Math.min(1, d / sg) : 1; return [px + (P[i] - px) * k, pz + (P[i + 1] - pz) * k]; };
    const a = at(5 + sp * 0.5), far = at(12 + sp * 1.6), f2 = at(8 + sp * 1.6); let w = M.wrap(Math.atan2(a[0] - x, a[1] - z) - v.yaw); const turn = Math.abs(M.wrap(Math.atan2(far[0] - f2[0], far[1] - f2[1]) - Math.atan2(fx, fz)));
    let want = turn > 1 ? 7.5 : turn > 0.5 ? 11 : turn > 0.2 ? 16 : 23, who = null, gap = 99, side = 0; if (Math.abs(w) > 0.6) want = Math.min(want, 7);
    RP.Vehicles.list.forEach(o => { if (o === v) return; const dx = o.pos.x - x, dz = o.pos.z - z, f = dx * fx + dz * fz - v.ty.len / 2 - o.ty.len / 2, l = dx * fz - dz * fx; if (f > -2 && f < 9 + sp * 1.3 && Math.abs(l) < 1.9 && f < gap) { gap = f; who = o; side = l; } });
    G.ents.forEach(o => { if (o === G.player || !o.alive) return; const dx = o.pos.x - x, dz = o.pos.z - z, f = dx * fx + dz * fz - v.ty.len / 2, l = dx * fz - dz * fx; if (f > 0 && f < 3 + sp && Math.abs(l) < 1.3 && f < gap) { gap = f; who = o; } });
    if (who) { const os = who.vx != null ? who.vx * fx + who.vz * fz : 0; want = Math.min(want, Math.max(0, os + (gap - 3) * 0.7)); if (sp < 1) D.stuck += 1 / 60; if (D.stuck > 2 && !(D.horned > L.t)) { D.horned = L.t + 6; RP.emit('horn', v); } if (D.stuck > 2.5 || sp > 9 && os < 4 && gap > 8) { w += (side > 0 ? -1 : 1) * 0.35; want = Math.max(want, 4); } } else D.stuck = Math.max(0, D.stuck - 1 / 60);
    if (sp < 0.6 && D.stuck > 7) { D.back = 1.6; D.stuck = 0; L.stuck++; } let th = want > sp ? Math.min(1, (want - sp) * 0.4 + 0.2) : want < sp - 1.2 ? -Math.min(1, (sp - want) * 0.22) : 0, st = -M.clamp(w * 2, -1, 1); if (D.back > 0) { D.back -= 1 / 60; th = -0.8; st = -st; }
    D.hands(st, th); const g0 = v.gnd.slice(), v0 = sp, h0 = v.pos.y; RP._noDraw = true; let hit = 0; const od = RP.Vehicles.damage; R.step(1); RP._noDraw = false; if (D.hp - v.hp > 0.01) { L.hits.push(+(D.hp - v.hp).toFixed(1)); D.crash = { t: L.t, x: v.pos.x | 0, z: v.pos.z | 0 }; } D.hp = v.hp;
    L.t += 1 / 60; L.m += sp / 60; if (sp < 0.5 && who) L.held += 1 / 60; if (Math.abs(v.slip) > 0.12) L.slip += 1 / 60; const cam = RP.R.camera.position, cd = RP.R.camera.getWorldDirection(new THREE.Vector3());
    if (sp > 3) { const off = Math.abs(M.wrap(Math.atan2(v.vx, v.vz) - Math.atan2(cd.x, cd.z))) * 57.3; if (Math.abs(v.w) > 0.35) L.corner.push(off); const dc = Math.hypot(cam.x - v.pos.x, cam.z - v.pos.z); L.near.push(dc); D.off = off; D.dc = dc; }
    let up = 0; for (let k = 0; k < 4; k++) up = Math.max(up, Math.abs(v.gnd[k] - g0[k])); if (up > 0.03 && !(D.kt > L.t)) { D.kt = L.t + 0.8; D.k = { v0: sp, t: L.t, r: 0, sh: 0 }; L.kerb.push(D.k); } if (D.k && L.t - D.k.t < 0.5) { D.k.r = Math.max(D.k.r, Math.abs(v.roll), Math.abs(v.pitch)); D.k.sh = Math.max(D.k.sh, RP.Cam.shakeK || 0); D.k.v1 = Math.hypot(v.vx, v.vz); }
    return true; };
  D.hp = v.hp; D.sum = () => { const L = D.log, q = (a, p) => a.length ? +a.slice().sort((x, y) => x - y)[Math.min(a.length - 1, a.length * p | 0)].toFixed(1) : 0; return { t: Math.round(L.t), km: +(L.m / 1000).toFixed(2), kmh: Math.round(L.m / L.t * 3.6), held: Math.round(L.held), round: L.stuck, hits: L.hits.length, hard: Math.max(0, ...L.hits), hp: Math.round(v.hp), corner50: q(L.corner, 0.5), corner90: q(L.corner, 0.9), cornerMax: q(L.corner, 1), near10: q(L.near, 0.02), near50: q(L.near, 0.5), slide: Math.round(L.slip), kerbs: L.kerb.length, lean: q(L.kerb.map(k => k.r * 57.3), 0.5), shake: q(L.kerb.map(k => k.sh), 0.5), at: [v.pos.x | 0, v.pos.z | 0] }; };
}, [kind, pad, LEGS[leg]]);
let n = 0, last = 0;
for (let k = 0; k < min * 60; k++) {
  const r = await ev(() => { let go = true; for (let i = 0; i < 60 && go; i++) { go = D.step(); if (D.off > 18 && D.off > D.worst + 3 && D.log.t > 5) { D.worst = D.off; return { go, pic: 'corner' }; } if (D.crash) { const c = D.crash; D.crash = null; return { go, pic: 'hit' }; } } return { go }; });
  if (r.pic && n < 12 && k - last > 4) { last = k; await ev(() => { __RP__.step(1); }); await shot('drive_' + kind + '_' + (n++) + '_' + r.pic); } if (k % 60 === 59) log(JSON.stringify(await ev(() => D.sum()))); if (!r.go) break;
}
log(kind, pad ? 'pad' : 'keys', leg, JSON.stringify(await ev(() => D.sum())));
