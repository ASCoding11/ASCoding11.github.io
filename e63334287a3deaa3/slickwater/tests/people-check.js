// People: clothes, masks and the crowd, in the real game. Run: node tests/play.js tests/people-check.js
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(-549, 3164, 0); return __RP__.sim(30); });
await ev(() => { RP.Player.equip(RP.G.player, 'corsa', true); __RP__.move(0, 1); __RP__.sim(40); });
const r = await ev(async () => { const a = RP.G.player.actor; await a.wear({ outfit: 'guard', hat: 'patrol' }); __RP__.sim(20); return [a.body, a.worn.outfit, !!a.held, a._worn.length]; }); log(r); ok('changes clothes on the move', /^(mara|jonah)_guard$/.test(r[0]) && r[2]); await shot('w1');
const q = await ev(async () => { const a = RP.G.player.actor; await a.wear({ outfit: 'own', hat: null, mask: 'ski' }); __RP__.press('aim', true); __RP__.sim(40); const h = a.head(new THREE.Vector3()), p = RP.G.player.pos; return [a.body, h.y - p.y, a._worn.length, a.root.children.length]; }); log(q); ok('mask on, own clothes back', /^(mara|jonah)$/.test(q[0]) && q[1] > 1.2 && q[2] === 3); await shot('w2');
const s = await ev(async () => { const a = RP.G.player.actor; __RP__.press('aim', false); await a.wear({ mask: null }); return [a._worn.length, a.meshes.length, a.meshes.some(m => m._hair)]; }); log(s); ok('all off again', s[0] === 0 && !s[2]);
const c = await ev(async () => { const h = RP.Crowd.add({ x: RP.G.player.pos.x + 4, z: RP.G.player.pos.z, y: RP.G.player.pos.y, act: 'stand' }); __RP__.sim(20); if (!h || !h.actor) return ['none', !!h, h && h.d, RP.Crowd.near, RP.Crowd.list.filter(q => q.d < 20).map(q => q.act + q.d.toFixed(0) + (q.own ? 'o' : '') + (q.actor ? 'a' : '')).join(' ')]; h.own = true; const k = RP.AI.spawnCiv({ x: h.pos.x, z: h.pos.z, y: h.pos.y }, { actor: h.actor }); __RP__.sim(30); k.scare(RP.G.player.pos, 4); __RP__.sim(90); return [k.state, Math.hypot(k.pos.x - h.pos.x, k.pos.z - h.pos.z)]; }); log(c); ok('a walker from the crowd handed to the AI runs away', c[0] === 'flee' && c[1] > 1);
// ---- acts, things carried, reactions (js/motion.js)
// (on level ground: beside where the clothes were tried there is a step of 23 cm, and what stood over it was measured with its feet in the air)
const level = await ev(async () => { let best = null; for (const [x, z] of [[575, 3185], [560, 3190], [545, 3180], [590, 3170], [560, 3096]]) { await __RP__.go(x, z, 0); __RP__.sim(30); const p = RP.G.player.pos; let d = 0, at = ''; for (let i = 0; i <= 10; i++) for (let j = -2; j <= 8; j++) { const e = Math.abs(RP.W.ground(p.x + i, p.z + j, p.y + 0.5).y - p.y); if (e > d) { d = e; at = i + ',' + j; } } if (!best || d < best[2]) best = [x, z, +d.toFixed(3), at]; } await __RP__.go(best[0], best[1], 0); __RP__.sim(30); return best; });
log('ground', level); ok('level ground to walk on', level[2] < 0.1);
const m = await ev(async () => {
  const p = RP.G.player.pos, a = RP.Chars.spawn('guest', { body: 'nym02', plain: true }), v = new THREE.Vector3(), out = {}; a.root.position.set(p.x + 3, p.y, p.z); RP.R.scene.add(a.root); a.drive({ speed: 0 });
  // the largest step any of these joints takes between two frames: a pose that jumps shows here
  const J = ['Head', 'hand_l', 'hand_r', 'pelvis', 'foot_l'], was = {}; let jump = 0, where = '', name = '';
  const run = (s) => { for (let i = 0; i < s * 60; i++) { a.update(1 / 60); J.forEach(j => { a.bones[j].getWorldPosition(v); if (was[j]) { const d = v.distanceTo(was[j]); if (d > jump) { jump = d; where = name + ' ' + j; } } (was[j] = was[j] || new THREE.Vector3()).copy(v); }); } };
  const head = () => { a.head(v); return +(v.y - p.y).toFixed(2); }; run(1); jump = 0; out.stand = head();
  name = 'sit'; a.act('sit'); run(6); out.sat = head(); a.act(null); run(5); out.up = head(); name = 'film'; a.act('film'); run(4); out.film = [a._film.visible, +(a._film.getWorldPosition(v).y - p.y).toFixed(2)]; a.act(null); run(3); out.filmOff = a._film.visible;
  for (const n of ['lean', 'leanText', 'leanSide', 'handsUp', 'hail', 'shrug', 'laugh', 'knock', 'tryDoor', 'stretch', 'yawn', 'angry', 'excited', 'clap', 'nervous', 'cower']) { name = n; a.act(n); run(2.5); a.act(null); run(1); }
  name = 'startle'; a.startle(); run(1.5);
  name = 'carry'; for (const n of ['umbrella', 'coffee', 'bag', 'case', 'duffel']) { a.carry(n); a.drive({ speed: 1.4 }); run(1.5); out[n] = a._carry.mesh.visible; a.drive({ speed: 0 }); run(0.5); } a.carry(null); run(1); out.empty = a._carry == null;
  name = 'walk off'; a.act('sit'); run(5); a.drive({ speed: 1.4 }); run(1); out.left = [a._act == null, head()];
  name = 'styles'; for (const n of ['cool', 'brisk', 'stroll', 'slow', 'hurt', 'own']) { a.gait(n); run(1); } out.jump = +jump.toFixed(3); out.where = where; out.cam = Math.round(RP.R.camera.position.distanceTo(a.root.position)); a.root.removeFromParent(); return out;
}); log(m);
ok('sits down and gets up again', m.sat < m.stand - 0.3 && Math.abs(m.up - m.stand) < 0.05);
ok('films with a phone in front of the face, and puts it away', m.film[0] && Math.abs(m.film[1] - m.stand) < 0.35 && !m.filmOff);
ok('carries things while walking', ['umbrella', 'coffee', 'bag', 'case', 'duffel'].every(k => m[k]) && m.empty);
ok('walking off ends an act', m.left[0] && m.left[1] > m.stand - 0.1);
ok('no pose jumps (largest ' + m.jump + ' m: ' + m.where + ', camera ' + m.cam + ' m away)', m.jump < 0.16);
const w = await ev(() => {
  const p = RP.G.player.pos, a = RP.Chars.spawn('guest', { body: 'nym02', plain: true }); a.root.position.set(p.x + 3, p.y, p.z); RP.R.scene.add(a.root); const lean = [];
  const run = (n, v, turn) => { let top = 0, roll = 0; for (let i = 0; i < n; i++) { a.drive({ speed: v(i), turnRate: 0, accel: 0 }); a.root.rotation.y += turn / 60; a.update(1 / 60); if (Math.abs(a._pitchLean) > Math.abs(top)) top = a._pitchLean; if (Math.abs(a._lean) > Math.abs(roll)) roll = a._lean; } return [+top.toFixed(3), +roll.toFixed(3)]; };
  run(60, () => 0, 0); const go = run(40, i => Math.min(3.5, i * 0.09), 0); run(90, () => 3.5, 0); const turn = run(60, () => 3.5, 1.5), stop = (run(60, () => 3.5, 0), run(40, i => Math.max(0, 3.5 - i * 0.12), 0)); a.root.removeFromParent(); return { go, turn, stop };
}); log(w); ok('leans into a start, a stop and a turn', w.go[0] > 0.02 && w.stop[0] < -0.02 && Math.abs(w.turn[1]) > 0.05);
// ---- feet: how far the ball of a planted foot moves over the ground while people walk, run and turn; and how far js/chars.js has to hold it back from where the clip would take it
const feet = async (raw) => ev(async (raw) => {
  const A = RP.Anim, keep = {}; if (raw) { ['walk', 'walkF', 'jog', 'runF', 'sprint'].forEach(n => { keep[n] = A.clips[n]; }); await A.more('../blacktie/assets/anim', 'raw'); }
  const p = RP.G.player.pos, v = new THREE.Vector3(), out = {};
  for (const [kind, body, gait] of raw ? [['guest', 'nym02'], ['guest', 'nyf01']] : [['mara', 'mara', 'own'], ['jonah', 'jonah', 'own'], ['sentry', 'sentry', 'own'], ['guest', 'nym02', 'office'], ['guest', 'nyf01', 'tourist'], ['guest', 'nym02', 'old'], ['guest', 'nym02', 'young']]) {
    const a = RP.Chars.spawn(kind, { body, plain: true }); if (raw) { a.role = null; a._idleN = 'idle'; a._gait = [{ F: a.sex === 'f' ? ['walkF', 'runF', 'sprint'] : ['walk', 'jog', 'sprint'], B: ['walkB'], L: ['aimL'], R: ['aimR'] }].concat(a._gait.slice(1)); a.gait = () => {}; } else a.gait(gait);
    a.root.position.set(p.x + 3, p.y, p.z); RP.R.scene.add(a.root); let slide = 0, held = 0, n = 0; const at = {};
    const w = gait === 'old' ? 1.1 : 1.3; for (const [sp, turn] of [[w, 0], [w, 0.8], [3.2, 0], [5.8, 0]]) { if (gait === 'old' && sp > 2) continue; for (let i = 0; i < 180; i++) {
      a.root.rotation.y += turn / 60; a.root.position.x += Math.sin(a.root.rotation.y) * sp / 60; a.root.position.z += Math.cos(a.root.rotation.y) * sp / 60; a.root.position.y = p.y; a.drive({ speed: sp, sprint: sp > 5 ? 1 : 0 }); a.update(1 / 60); if (i < 60) { at.l = at.r = null; continue; }
      for (const s of ['l', 'r']) { const h = a._fp && a._fp[s]; a.bones['ball_' + s].getWorldPosition(v); if (h && h.on) { held += h.o.length(); n++; if (at[s]) slide = Math.max(slide, Math.hypot(v.x - at[s].x, v.z - at[s].z)); else at[s] = v.clone(); } else at[s] = null; }
    } }
    a.root.removeFromParent(); out[(gait || 'before') + ' ' + body] = [+(slide * 100).toFixed(1), +(held / Math.max(1, n) * 100).toFixed(2)];
  }
  Object.assign(A.clips, keep); return out;
}, raw);
const f0 = await feet(true), f1 = await feet(false); log('feet: largest slide cm, mean held back cm. before', JSON.stringify(f0), 'now', JSON.stringify(f1));
ok('planted feet stay put', Object.values(f1).every(x => x[0] < 3));
const pf = await ev(() => { const p = RP.G.player.pos, a = RP.Chars.spawn('jonah', { body: 'jonah', plain: true }); a.root.position.set(p.x + 3, p.y, p.z); RP.R.scene.add(a.root); const on = () => a._ovs.some(o => o.puff && o.w > 0.5), run = (n, v) => { for (let i = 0; i < n; i++) { a.drive({ speed: v, sprint: v > 5 ? 1 : 0 }); a.update(1 / 60); } };
  run(60, 0); const before = on(); run(480, 6.6); run(120, 0); const after = on(), t = a._ovs[0] && a._ovs[0].t; run(900, 0); const later = on(); a.root.removeFromParent(); return [before, after, later, t]; }); log(pf);
ok('out of breath after a long sprint, and then not any more', !pf[0] && pf[1] && !pf[2]);
