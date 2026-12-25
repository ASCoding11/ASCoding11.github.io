/*
 * Longspur: everyone and everything that lives here and is not you. Three kinds of mind, all simple on purpose:
 *
 *   townsfolk   walk between porches, stop to idle, go indoors at night, run from gunfire and then crouch. Nothing can
 *               hurt them (actor.safe). The few with names (the Sheriff, the rancher...) stand where the story needs them.
 *               They and the gang find their way round walls and each other (paths.js).
 *   the gang    stand guard until they see or hear you, then spread out, close to the reach of their own gun, aim for a
 *               beat and fire. Only LS.life.TOKENS of them shoot at any moment; the rest move. Some ride.
 *   the wild    herds by country (LS.wild): deer, bison, mustangs, jackrabbits, bighorn, coyotes, wolves, a bear. They
 *               graze, bolt from you or from a shot, and wolves and bears come for you. A shot one can be skinned.
 *
 *   LS.life.gang(posts, o)    posts: [{ x, z, a }], o: { riders, boss, alert, guns } -> the outlaws made
 *   LS.life.named(id, look, spot)   a standing character     LS.life.clearGang()     LS.life.left(list) how many still stand
 *   LS.wild.list                    every animal out now (guns.js reads it)
 */
(function () {
'use strict';
const LS = window.LS, T = LS.T, { clamp, lerp, smooth, ease, wrap, turnTo, land, col, gfx, folk } = LS, TU = LS.TUNING, PI = Math.PI, rnd = LS.rnd, pick = LS.pick;
const life = LS.life = { town: [], gangs: [], named: {}, TOKENS: 2, hitch: [] }, wild = LS.wild = { list: [], cells: {}, gone: {} };
const V1 = new T.Vector3(), V2 = new T.Vector3(), O = { mesa: 0, up: 0, desert: 0, prairie: 0 };
const hour = () => (LS.sky ? LS.sky.hour : 12), isNight = () => { const h = hour(); return h > 21.3 || h < 5.6; };
const pla = () => (LS.player && LS.player.a && !LS.player.a.dead ? LS.player.a : null);
const go = LS.paths ? LS.paths.go : (a, x, z, v, stop) => { const dx = x - a.x, dz = z - a.z, d = Math.hypot(dx, dz); if (d < (stop || 0.6)) { a.mvx = a.mvz = 0; return true; } a.mvx = dx / d * v; a.mvz = dz / d * v; return false; };      // round what is in the way (paths.js), or straight there without it

// ---------- townsfolk ----------
function townStep(a, dt) {
  const b = a.data, p = pla(); b.t -= dt;
  if (b.fear > 0) { b.fear -= dt; if (b.fear > 5) { const fv = lerp(a.mo.run, a.mo.sprint, 0.45); if (LS.paths && LS.paths.on) { if (!b.run) b.run = { x: a.x + Math.sin(b.fa) * 45, z: a.z + Math.cos(b.fa) * 45 }; if (go(a, b.run.x, b.run.z, fv, 1)) b.fear = 5; } else { a.mvx = Math.sin(b.fa) * fv; a.mvz = Math.cos(b.fa) * fv; } a.cower = 0; } else { a.mvx = a.mvz = 0; a.cower = lerp(a.cower, 1, ease(6, dt)); } if (b.fear <= 0) { b.t = 0; } return; }
  a.cower = lerp(a.cower, 0, ease(5, dt));
  if (b.in) { if (!isNight() || b.owl) { b.in = false; a.hidden = false; b.t = 0; } return; }
  if (b.to) { if (go(a, b.to.x, b.to.z, b.v, 0.7)) { if (b.door) { b.in = true; a.hidden = true; a.mvx = a.mvz = 0; b.to = null; return; } a.face = b.to.a != null ? b.to.a + PI : null; b.to = null; b.t = 3 + rnd() * 12; }
    else { b.st += dt; if (b.st > 1.5) { b.st = 0; const mv = Math.hypot(a.x - b.lx, a.z - b.lz); b.lx = a.x; b.lz = a.z; if (mv < 0.5) { b.to = null; b.t = 0.5; } } } return; }
  if (p && Math.hypot(p.x - a.x, p.z - a.z) < 4) a.face = Math.atan2(p.x - a.x, p.z - a.z);
  if (b.t <= 0) { const S = LS.town.spots; a.face = null; b.st = 0; b.lx = a.x; b.lz = a.z; b.v = a.mo.walk * (0.94 + rnd() * 0.12);
    if (isNight() && !b.owl) { const sh = pick(LS.town.shops.slice(0, 9)); b.to = { x: sh.x, z: sh.z }; b.door = true; b.v = a.mo.walk * 1.12; return; }
    b.door = false; const near = S.porch.concat(S.street).filter((q) => Math.abs(q.x - a.x) < 75 && Math.hypot(q.x - a.x, q.z - a.z) > 6); b.to = pick(near.length ? near : S.street); }
}
function makeTown() {
  const S = LS.town.spots; for (let i = 0, men = 0, women = 0; i < 14; i++) { const woman = i % 3 === 1, q = S.porch[(i * 17 + 3) % S.porch.length], a = new folk.Actor({ seed: 100 + i * 7, woman, team: 'town', nth: woman ? women++ : men++ }, q.x, q.z, rnd() * 6); a.safe = true; a.data = { t: rnd() * 8, fear: 0, owl: i % 5 === 0 }; a.brain = townStep; life.town.push(a); }
  for (let i = 0; i < 5; i++) { const q = S.hitch[(i * 4 + 1) % S.hitch.length], m = new folk.Mount(pick(['bay', 'chestnut', 'black', 'grey', 'palomino']), q.x + (rnd() - 0.5), q.z + (q.z > 0 ? -1.5 : 1.5), q.z > 0 ? 0 : PI, true); m.home.x = i * 9; life.hitch.push(m); }
}
life.named = function (id, look, q, a) { let n = life.named[id]; if (n && !n.gone) { n.place(q.x, q.z, a == null ? q.a : a); return n; } n = life.named[id] = new folk.Actor(Object.assign({ team: 'town' }, look), q.x, q.z, a == null ? q.a : a); n.safe = true; n.data = { home: a == null ? q.a : a };
  n.brain = (me) => { const p = pla(); me.face = p && Math.hypot(p.x - me.x, p.z - me.z) < 9 ? Math.atan2(p.x - me.x, p.z - me.z) : me.data.home; }; return n; };

// ---------- the gang ----------
const REACH = { revolver: [9, 22], rifle: [24, 52], shot: [5, 12] }, PACE = { revolver: [1.0, 1.9], rifle: [1.9, 2.9], shot: [1.5, 2.4] }, MASK = ['#6b231d', '#1f1b18', '#2b2f3a', '#4a3423'];
function sees(a, p) { a.eye(V1); p.eye(V2); return col.sees(V1.x, V1.y, V1.z, V2.x, V2.y, V2.z); }
function rouse(a, p) { const b = a.data; if (b.state === 'fight') return; b.state = 'fight'; b.seen = LS.time.t; b.aimT = 0.5 + rnd() * 0.6; b.think = 0; a.drawn = true; b.lx = p ? p.x : a.x; b.lz = p ? p.z : a.z; LS.emit('roused', a);
  for (const g of life.gangs) for (const o of g) if (o !== a && !o.dead && o.data.state !== 'fight' && Math.hypot(o.x - a.x, o.z - a.z) < 45) { o.data.state = 'fight'; o.data.seen = LS.time.t; o.data.aimT = 0.7 + rnd() * 0.9; o.data.think = rnd(); o.drawn = true; o.data.lx = b.lx; o.data.lz = b.lz; } }
let firing = 0;
function gangStep(a, dt) {
  const b = a.data, p = pla(), m = a.mount; b.los -= dt;
  if (!p) { a.aiming = false; a.mvx = a.mvz = 0; if (m) m.ctl.v = 0; return; }
  const dx = p.x - a.x, dz = p.z - a.z, d = Math.hypot(dx, dz);
  if (b.state !== 'fight') {
    a.aiming = false; if (b.los <= 0) { b.los = 0.3 + rnd() * 0.2; const see = (isNight() ? TU.fight.seeNight : TU.fight.see) * (p.crouch > 0.5 ? 0.5 : 1) * (b.asleep ? 0.4 : 1); if (d < see && (d < 6 || (Math.cos(Math.atan2(dx, dz) - a.a) > -0.2 && sees(a, p)))) rouse(a, p); }
    if (b.post) { if (go(a, b.post.x, b.post.z, a.mo.walk, 1)) { a.face = b.post.a + Math.sin(LS.time.t * 0.3 + b.k * 9) * 0.9; } else a.face = null; } if (m) m.ctl.v = 0; return;
  }
  a.face = null; if (b.los <= 0) { b.los = 0.22 + rnd() * 0.12; b.can = d < 130 && sees(a, p); if (b.can) { b.seen = LS.time.t; b.lx = p.x; b.lz = p.z; } }
  if (LS.time.t - b.seen > TU.fight.lose && d > 30) { b.state = 'idle'; a.aiming = false; b.post = { x: b.lx, z: b.lz, a: a.a }; if (b.tok) { b.tok = false; firing--; } return; }
  const R = REACH[a.gun] || REACH.revolver, ty = Math.atan2(dx, dz); b.think -= dt;
  if (m && !m.dead) { // on horseback: close in, then ride round you
    const far = d > 30, tang = ty + (b.side > 0 ? 1.25 : -1.25); m.ctl.a = far ? (LS.paths ? LS.paths.heading(a, p.x, p.z) : ty) : d < 11 ? ty + PI * 0.8 * b.side : tang; m.ctl.v = far ? TU.horse.gaits[4] * 0.86 : TU.horse.gaits[3] * 0.8; if (b.think <= 0) { b.think = 4 + rnd() * 4; if (rnd() < 0.3) b.side = -b.side; }
  } else {
    if (b.think <= 0) { b.think = 1.1 + rnd() * 1.6; const want = lerp(R[0], R[1], b.k), side = (rnd() < 0.5 ? -1 : 1) * (3 + rnd() * 6), gx = b.can ? p.x : b.lx, gz = b.can ? p.z : b.lz, ux = (a.x - gx) / (d || 1), uz = (a.z - gz) / (d || 1);
      b.gx = gx + ux * want - uz * side; b.gz = gz + uz * want + ux * side; b.gv = !b.can || d > R[1] ? lerp(a.mo.run, a.mo.sprint, 0.33) : d < R[0] * 0.7 ? a.mo.run : a.mo.walk * 1.35; if (b.can && d > R[0] && d < R[1] && rnd() < 0.35) b.gv = 0; }
    if (b.gv > 0) go(a, b.gx, b.gz, b.gv, 1.2); else a.mvx = a.mvz = 0;
  }
  // aim and fire, a few at a time
  const inReach = b.can && d < R[1] * (m ? 1.1 : 1.35); a.aiming = inReach || (b.can && d < 70); if (a.aiming) { a.aimYaw = ty; a.aimPitch = Math.atan2(p.y + 1.1 - a.y - 1.45, d); }
  if (a.stun > 0) { a.aiming = false; b.aimT = Math.max(b.aimT, 0.45); if (b.tok) { b.tok = false; firing--; } return; }      // knocked off their aim by a hit: the gun comes down while they stagger, and takes a moment to come back up
  if (b.load > 0) { b.load -= dt; if (b.tok) { b.tok = false; firing--; } return; }
  if (!inReach) { b.aimT = Math.max(b.aimT, 0.35); if (b.tok) { b.tok = false; firing--; } return; }
  if (!b.tok) { if (firing >= life.TOKENS + (b.boss ? 1 : 0)) return; b.tok = true; firing++; b.aimT = Math.max(b.aimT, 0.3 + rnd() * 0.4); }
  b.aimT -= dt; if (b.aimT > 0) return;
  const pv = p.mount ? p.mount.v : p.sp, miss = (0.52 + d * 0.032 + pv * 0.12 + (p.crouch > 0.5 ? 0.35 : 0) + (m ? 0.7 : 0)) / (b.skill || 1) * (b.boss ? 0.7 : 1) * (LS.player.steadyOn ? 1.6 : 1) * (LS.time.t - b.first < 1.2 ? 1.8 : 1) * (p.hp < p.hpMax * 0.4 ? 1.5 : 1);   // and they shoot wider when you are nearly down, so the last of your health lasts
  if (!b.first) b.first = LS.time.t; LS.guns.npcFire(a, p, miss); b.shots = (b.shots || 0) + 1; const P = PACE[a.gun] || PACE.revolver; b.aimT = lerp(P[0], P[1], rnd()) * (b.boss ? 0.8 : 1);
  if (b.shots >= LS.guns.G[a.gun || 'revolver'].mag) { b.shots = 0; b.load = 2.4 + rnd(); } if (rnd() < 0.45) { b.tok = false; firing--; }
}
// posts: where they stand. o.riders: how many of them start mounted; o.boss: { name, hp } makes the first one the leader
life.gang = function (posts, o) {
  o = o || {}; const out = []; posts.forEach((q, i) => {
    const boss = o.boss && i === 0, a = new folk.Actor({ seed: 300 + Math.floor(rnd() * 900), team: 'gang', mask: boss ? 0 : pick(MASK), hat: boss ? '#1f1b18' : pick(['#1f1b18', '#3a2c20', '#4a4038']), vest: boss ? '#5b2f28' : null, hp: boss ? o.boss.hp : 55 + Math.floor(rnd() * 30), name: boss ? o.boss.name : '', holster: 1, body: boss ? 'duster' : null, head: boss ? 'duster' : null }, q.x, q.z, q.a || rnd() * 6);
    a.setGun(boss ? o.boss.gun || 'rifle' : o.guns ? o.guns[i % o.guns.length] : pick(['revolver', 'revolver', 'revolver', 'rifle', 'shot'])); a.data = { state: 'idle', post: { x: q.x, z: q.z, a: q.a || 0 }, k: rnd(), los: rnd() * 0.4, side: rnd() < 0.5 ? 1 : -1, boss, load: 0, aimT: 0.6, think: 0, asleep: o.asleep, skill: o.skill || 1 }; a.brain = gangStep; a.puff = [0.5, 0.45, 0.4];
    if (i >= posts.length - (o.riders || 0)) { const h = new folk.Mount(pick(['bay', 'black', 'chestnut', 'grey']), q.x, q.z, q.a || 0, true); h.owner = 'gang'; a.ride(h); a.data.horse = h; }
    out.push(a); }); life.gangs.push(out); if (LS.paths) for (const q of posts) LS.paths.look(q.x - 22, q.z - 22, q.x + 22, q.z + 22); if (o.alert) { const p = pla(); for (const a of out) rouse(a, p); } return out;
};
life.left = (list) => { let n = 0; for (const a of list) if (!a.dead && !a.gone) n++; return n; };
life.clearGang = function () { for (const g of life.gangs) for (const a of g) { if (a.data.horse && !a.data.horse.gone) a.data.horse.remove(); if (!a.gone) a.remove(); } life.gangs.length = 0; firing = 0; };

// ---------- the wild ----------
// run: m/s flat out; shy: how near you can get; hp; pelt and meat: what skinning gives; mean: comes for you inside this many metres
const KIND = { stag: { run: 13, shy: 58, hp: 80, pelt: 3, meat: 2, name: 'stag' }, hind: { run: 13.5, shy: 62, hp: 60, pelt: 2, meat: 2, name: 'doe' }, bison: { run: 10.5, shy: 26, hp: 300, pelt: 6, meat: 5, name: 'bison' },
  jackrabbit: { run: 11, shy: 20, hp: 8, pelt: 1, meat: 1, name: 'jackrabbit' }, ram: { run: 11, shy: 50, hp: 75, pelt: 4, meat: 2, name: 'bighorn' }, coyote: { run: 12, shy: 34, hp: 40, pelt: 2, meat: 0, name: 'coyote' },
  wolf: { run: 10.5, shy: 0, hp: 70, pelt: 4, meat: 0, name: 'wolf', mean: 38, bite: 11, every: 1.2 }, bear: { run: 8.6, shy: 0, hp: 330, pelt: 9, meat: 4, name: 'bear', mean: 24, bite: 30, every: 1.7 },
  steer: { run: 6.5, shy: 7, hp: 200, safe: true, name: 'steer' }, mustang: { run: 14, shy: 40, hp: 160, safe: true, name: 'mustang' } };
class Beast {
  constructor(kind, x, z, herd) {
    const K = KIND[kind]; this.kind = kind; this.K = K; this.id = kind === 'mustang' ? 'mustang_' + pick(['bay', 'chestnut', 'black', 'grey', 'palomino']) : kind; this.rig = new LS.A.Rig(this.id, gfx.Q && gfx.Q.terr < 0.8); this.g = this.rig.g; this.size = this.rig.size;
    this.x = x; this.z = z; this.y = land.h(x, z); this.a = rnd() * 6; this.v = 0; this.hp = K.hp; this.dead = false; this.safe = !!K.safe; this.herd = herd; this.state = 'graze'; this.t = rnd() * 9; this.fall = 0; this.cool = 0; this.wa = this.a; this.wv = 0; this.fear = 0;
    this.s = { v: 0, graze: 0, alert: 0, yaw: 0, pitch: 0, fall: 0, side: rnd() < 0.5 ? 1 : -1, lie: 0, turn: 0, charge: 0 }; this.puff = [0.55, 0.47, 0.38]; this.far = false; gfx.scene.add(this.g); this.g.position.set(x, this.y, z); wild.list.push(this);
  }
  hurt(d, by) { if (this.dead || this.safe) return false; this.hp -= d; if (this.hp <= 0) { this.dead = true; this.v = 0; this.deadT = LS.time.t; LS.emit('kill', this, by); if (this.herd) this.herd.dead++; } else { this.fear = 9; this.fa = by ? Math.atan2(this.x - by.x, this.z - by.z) : this.a; if (this.K.mean) { this.state = 'hunt'; this.fear = 0; } } return true; }
  hitShapes(out) { out.length = 0; if (this.dead) return out; const H = this.rig.M.hit, z = this.size, s = Math.sin(this.a), c = Math.cos(this.a), P = (p, r, part) => out.push([this.x + (p[2] * s + p[0] * c) * z, this.y + p[1] * z, this.z + (p[2] * c - p[0] * s) * z, r * z, part]);
    P(H.vit, H.vr * 1.15, 'head'); P(H.body[0], H.br, 'body'); P(H.body[1], H.br, 'body'); P([0, (H.body[0][1] + H.body[1][1]) / 2, (H.body[0][2] + H.body[1][2]) / 2], H.br, 'body'); P(H.head, H.hr * 1.1, 'head'); P([0, (H.neck[0][1] + H.neck[1][1]) / 2, (H.neck[0][2] + H.neck[1][2]) / 2], H.nr, 'body'); return out; }
  step(dt) {
    if (this.dead) { this.fall = Math.min(1, this.fall + dt * 1.6); return; } this.t += dt; const K = this.K, p = pla(), h = this.herd; let wa = this.wa, wv = 0;
    const dx = p ? p.x - this.x : 1e4, dz = p ? p.z - this.z : 1e4, d = Math.hypot(dx, dz);
    if (K.mean && p && (this.state === 'hunt' || d < K.mean * (p.crouch > 0.5 ? 0.6 : 1))) { this.state = 'hunt'; wa = Math.atan2(dx, dz); wv = d > 1.7 ? K.run : 0; this.cool -= dt; if (d < 2.1 + (p.mount ? 0.8 : 0) && this.cool <= 0) { this.cool = K.every; p.hurt(K.bite * (p.mount ? 0.6 : 1), this, 'body'); LS.emit('sfx', 'bite', this.kind); } if (d > 120) this.state = 'graze'; }
    else if (this.fear > 0) { this.fear -= dt; wa = this.fa + Math.sin(this.t * 0.9 + this.s.side) * 0.35; wv = K.run * (this.fear > 2 ? 1 : 0.5); }
    else { const shy = K.shy * (p && (p.crouch > 0.5) ? 0.45 : p && (p.mount ? p.mount.v : p.sp) < 2 ? 0.7 : 1); if (d < shy) { this.fear = 5 + rnd() * 3; this.fa = Math.atan2(-dx, -dz) + (rnd() - 0.5) * 0.8; if (h) for (const o of h.list) if (o !== this && !o.dead && o.fear <= 0) { o.fear = 4.5 + rnd() * 3; o.fa = this.fa + (rnd() - 0.5) * 0.5; } }
      else if (h) { const hx = h.x - this.x, hz = h.z - this.z, hd = Math.hypot(hx, hz); if (hd > h.r) { wa = Math.atan2(hx, hz); wv = 1.1; } else if (Math.sin(this.t * 0.17 + this.s.side * 2 + this.hp) > 0.72) { wa = this.wa + Math.sin(this.t * 0.31) * dt; wv = 0.8; } } }
    this.wa = wa; if (wv > 0.05) this.a = turnTo(this.a, wa, (wv > 4 ? 2.6 : 1.6) * dt); this.v += clamp(wv - this.v, -9 * dt, (wv > 4 ? 9 : 2.5) * dt);
    if (this.v > 0.02) { const ox = this.x, oz = this.z; folk.travel(this, Math.sin(this.a) * this.v * dt, Math.cos(this.a) * this.v * dt, 0.4 * this.size, 1.2, 0.9, 0.9, true); if (Math.hypot(this.x - ox, this.z - oz) < this.v * dt * 0.4) { this.a += (this.s.side > 0 ? 1.4 : -1.4) * dt * 3; this.fa = this.a; } } else this.y = land.h(this.x, this.z);
    this.s.charge = this.state === 'hunt' && d < 6 ? 1 : 0; this.s.alert = this.fear > 0 || this.state === 'hunt' ? 1 : d < K.shy * 1.6 ? 0.8 : 0.1; this.s.graze = this.v < 0.1 && this.s.alert < 0.5 && Math.sin(this.t * 0.23 + this.hp) > -0.3 ? 1 : 0; this.s.yaw = this.s.alert > 0.5 && this.v < 1 && p ? clamp(wrap(Math.atan2(dx, dz) - this.a), -1.2, 1.2) : 0;
  }
  anim(dt) { const s = this.s; s.v = this.v; s.fall = this.fall; this.rig.update(dt, s); const f = this.fall; this.g.position.set(this.x, this.y, this.z); this.g.rotation.set(0, this.a, f * f * (3 - 2 * f) * 1.52 * s.side); }
  remove() { gfx.scene.remove(this.g); this.rig.dispose(); const i = wild.list.indexOf(this); if (i >= 0) wild.list.splice(i, 1); if (this.use) this.use.off = true; this.gone = true; }
}
wild.Beast = Beast;
const CELL = 300;
function herdFor(ci, cj) {
  const key = ci + ',' + cj; if (wild.gone[key]) return null; const r = LS.rand(LS.hash2(ci + 91, cj - 37) * 1e9), cx = (ci + 0.2 + r() * 0.6) * CELL, cz = (cj + 0.2 + r() * 0.6) * CELL; if (!land.inside(cx, cz, 120) || land.depth(cx, cz) > 0 || land.slope(cx, cz) > 0.4) return null;
  for (const k in land.P) { const q = land.P[k]; if (Math.hypot(q.x - cx, q.z - cz) < (k === 'town' ? 260 : 150)) return null; } if (land.road(cx, cz) > 0.3) return null;
  land.regions(cx, cz, O); const u = r(); let kind = null, n = 1;
  if (O.up > 0.5) { if (u < 0.34) { kind = 'stag'; n = 3 + Math.floor(r() * 3); } else if (u < 0.47) { kind = 'wolf'; n = 3; } else if (u < 0.55) kind = 'bear'; else if (u < 0.7) { kind = 'jackrabbit'; n = 2; } }
  else if (O.mesa > 0.5) { if (u < 0.3) { kind = 'ram'; n = 2 + Math.floor(r() * 3); } else if (u < 0.5) { kind = 'coyote'; n = 1 + Math.floor(r() * 2); } }
  else if (O.desert > 0.5) { if (u < 0.3) { kind = 'coyote'; n = 1 + Math.floor(r() * 2); } else if (u < 0.6) { kind = 'jackrabbit'; n = 2 + Math.floor(r() * 2); } }
  else { if (u < 0.2) { kind = 'bison'; n = 4 + Math.floor(r() * 4); } else if (u < 0.5) { kind = 'stag'; n = 3 + Math.floor(r() * 3); } else if (u < 0.63) { kind = 'mustang'; n = 4 + Math.floor(r() * 3); } else if (u < 0.85) { kind = 'jackrabbit'; n = 2 + Math.floor(r() * 2); } }
  return kind ? { key, kind, n, x: cx, z: cz, r: 10 + n * 4, list: [], dead: 0, r0: r } : null;
}
function wildStep() {
  const f = LS.focus, ci = Math.floor(f.x / CELL), cj = Math.floor(f.z / CELL), want = {};
  for (let j = cj - 1; j <= cj + 1; j++) for (let i = ci - 1; i <= ci + 1; i++) { const key = i + ',' + j; want[key] = 1; if (key in wild.cells) continue; const h = wild.cells[key] = herdFor(i, j); if (!h) continue;
      if (Math.hypot(h.x - f.x, h.z - f.z) < 90) { delete wild.cells[key]; continue; }   // never appear right beside you
      for (let k = 0; k < h.n; k++) { const a = h.r0() * 6.3, rr = 3 + h.r0() * h.r, x = h.x + Math.cos(a) * rr, z = h.z + Math.sin(a) * rr; if (land.depth(x, z) > 0 || land.slope(x, z) > 0.6) continue; h.list.push(new Beast(h.kind === 'stag' && k > 0 ? 'hind' : h.kind, x, z, h)); } }
  for (const key in wild.cells) { if (want[key]) continue; const h = wild.cells[key]; if (h) { if (Math.hypot(h.x - f.x, h.z - f.z) < TU.wild.far) continue; if (h.dead >= h.list.length && h.list.length) wild.gone[key] = 1; for (const b of h.list) if (!b.gone) b.remove(); } delete wild.cells[key]; }
}
// cattle in the ranch corral: always there
function makeHerd() { const c = LS.town.corral; if (!c) return; const h = { x: c.x, z: c.z, r: c.r - 5, list: [], dead: 0 }; for (let i = 0; i < 7; i++) { const a = i * 0.9, rr = 4 + (i % 3) * 4; h.list.push(new Beast('steer', c.x + Math.cos(a) * rr, c.z + Math.sin(a) * rr, h)); } wild.fixed = h; }

LS.on('gunshot', (by, x, y, z) => {
  for (const a of life.town) { if (a.hidden || a.data.fear > 5) continue; const d = Math.hypot(a.x - x, a.z - z); if (d < 70) { a.data.fear = 10 + rnd() * 4; a.data.run = null; a.data.fa = Math.atan2(a.x - x, a.z - z) + (rnd() - 0.5); a.data.to = null; a.face = null; } }
  for (const b of wild.list) { if (b.dead || b.K.safe && b.kind === 'steer') continue; const d = Math.hypot(b.x - x, b.z - z); if (d < TU.wild.fleeGun && !(b.K.mean && d < 60)) { if (b.state !== 'hunt') { b.fear = Math.max(b.fear, 6 + rnd() * 4); b.fa = Math.atan2(b.x - x, b.z - z) + (rnd() - 0.5) * 0.6; } } }
  if (by && by.team === 'player') { const p = pla(); for (const g of life.gangs) for (const a of g) if (!a.dead && a.data.state !== 'fight' && Math.hypot(a.x - x, a.z - z) < TU.fight.hear) rouse(a, p); }
  for (const m of life.hitch) if (!m.dead && Math.hypot(m.x - x, m.z - z) < 30) m.s.alert = 1;
});
LS.on('kill', (b) => { if (!b.K.pelt && !b.K.meat) return;
  b.use = { x: b.x, z: b.z, r: 2.9, label: () => LS.t('Skin the {a}', { a: LS.t(b.K.name) }), go: () => { const S = LS.save.bag; S.pelt += b.K.pelt || 0; S.meat += b.K.meat || 0; b.use.off = true; LS.emit('sfx', 'skin'); LS.emit('toast', LS.t('Took {p} pelts and {m} cuts of meat. The Mercantile buys both.', { p: b.K.pelt || 0, m: b.K.meat || 0 }), 'skin'); LS.emit('skinned', b); b.remove(); } };
  LS.player.uses.push(b.use); });
LS.on('hurt', (a, by) => { if (a.team === 'gang' && !a.dead) rouse(a, pla()); });
LS.on('death', (a) => { if (a.data && a.data.tok) { a.data.tok = false; firing = Math.max(0, firing - 1); } });

let wt = 0, made = false;
LS.system({ name: 'life', order: 40,
  init() { makeTown(); makeHerd(); made = true; },
  reset() { life.clearGang(); for (const a of life.town) { a.data.fear = 0; a.cower = 0; } },
  step(dt) {
    const L = folk.list; for (let i = 0; i < L.length; i++) { const a = L[i]; if (a.brain && !a.dead) a.brain(a, dt); }
    const W = wild.list, f = LS.focus; for (let i = 0; i < W.length; i++) { const b = W[i]; if (b.far && !b.dead && b.fear <= 0 && b.state !== 'hunt' && (i + (LS.time.t * 30 | 0)) % 4) continue; b.step(b.far ? dt * 4 : dt); }
    wt -= dt; if (wt <= 0) { wt = 1.5; wildStep(); const U = LS.player.uses; for (let i = U.length - 1; i >= 0; i--) if (U[i].off) U.splice(i, 1); }
  },
  frame(dtReal) {
    const dt = dtReal * LS.time.scale, f = LS.focus, W = wild.list; if (LS.state !== 'play' && LS.state !== 'title') return;
    for (let i = 0; i < W.length; i++) { const b = W[i], d = (b.x - f.x) * (b.x - f.x) + (b.z - f.z) * (b.z - f.z); b.far = d > 210 * 210; b.g.visible = d < 560 * 560; if (b.g.visible && !(b.dead && b.fall >= 1 && b.laid)) { b.anim(dt); if (b.dead && b.fall >= 1) b.laid = true; } b.rig.mesh.castShadow = d < 90 * 90; }
  }
});
})();
