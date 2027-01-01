/*
 * City Patrol (RP.Police). They only know what somebody saw, had time to tell them, or saw themselves.
 *
 *   A crime ('crime' event) → whoever saw or heard it steps away and calls it in (a phone over their head, eight seconds or so: stop them, or be
 *   gone) → what they saw becomes a list of clues: face, clothes, car, weapon, and where. Cars come to that place and look round it. An officer
 *   who sees you has to know you by a clue that still holds; out of sight, change your clothes, your car or its colour and that clue is dead.
 *   Out of sight long enough and it is over. Stand still next to an officer and you're arrested: a night's fine and what you just took, never your guns.
 *
 *   Police.level 0 to 5, .seen an officer sees you and knows who you are, .where {x, z, t, r} the place they search, .hid seconds out of sight, .need
 *   Police.report({ level, x, z, car: { kind, color }, clothes, face, weapon, easy })    a mission tells them (easy: fewer of them, over sooner)
 *   Police.forget('car' | 'clothes' | 'face' | 'weapon' | 'all') · .clear() gone and forgotten
 *   Police.off = true          a mission without them
 *   Events: heat (level, was) · busted · clue (which, true known or false dead) · called (person) when somebody starts to call it in
 *
 * Officers are knocked out and get up again long after; none is ever killed. js/hud.js draws .level, .seen, .clues
 * [{ kind, color, sure }] and .area. Five levels: 1 one car, nobody draws a gun; 2 two, they box you in; 3 they shoot if you're armed or won't
 * stop, and block a corner ahead; 4 spike strips; 5 a helicopter's light (from 3 when you fly yourself). On the water patrol boats, from 2. There is always a gap to get out by.
 */
(function () {
  'use strict';
  var T = THREE, G = RP.G, M = RP.M, W = RP.W, PI = Math.PI;
  var X = RP.Police = { level: 0, seen: false, where: null, hid: 0, need: 0, off: false, units: [], cops: [], area: null };
  var A = X.A = { need: [0, 26, 34, 45, 58, 78], ring: [0, 80, 120, 165, 215, 270], units: { low: [0, 1, 2, 2, 3, 3], medium: [0, 1, 2, 3, 4, 5], high: [0, 1, 2, 4, 5, 6] }, first: [6, 9], next: [4, 7], call: 8.5, sight: 46, carSight: 62, run: 5.7, arrest: 1.35, door: 3, haul: 2.5, steps: [0, 1, 3, 6, 10, 15] };
  // what each thing weighs, and how long before the same thing counts again
  var WEIGHT = { shot: [2, 4], brandish: [0.5, 8], assault: [1, 2], robbery: [3, 5], burglary: [2, 5], carjack: [1.5, 2], theft: [1, 3], hitrun: [1.5, 2], crash: [0.4, 6], damage: [0.4, 5], trespass: [0.6, 12], speeding: [0.4, 14] }, QUIET = { crash: 1, damage: 1, speeding: 1, nearmiss: 1, trespass: 1 };   // (quiet: only if an officer sees it)
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function P() { return G.player; }
  function qn() { return RP.R && RP.R.qname || 'medium'; }
  function R() { return RP.Roads; }
  function dist(a, b) { return Math.hypot(a.x - b.x, a.z - b.z); }
  function say(s, o) { RP.Audio.patrol(s, o); }      // (on the air when it is its turn, and the subtitle with it)

  // ------------------------------------------------------------------ what they know
  var K = X.know = { who: null, face: 0, clothes: null, car: null, weapon: 0 }, pts = 0, easy = false, last = {}, blind = 0;
  function who() { return P() && P().who || 'jonah'; }
  function wears() { var p = P(); return String(p && (p.outfit || p.clothes) || who()); }
  function near(a, b) { var c = new T.Color(a), d = new T.Color(b); return Math.abs(c.r - d.r) + Math.abs(c.g - d.g) + Math.abs(c.b - d.b) < 0.16; }
  function sameCar(v) { var c = K.car; return !!(c && v && (!c.kind || v.type === c.kind || v.ty.as === c.kind || v.kind === c.kind || RP.Vehicles.ALIAS && RP.Vehicles.ALIAS[c.kind] && RP.Vehicles.ALIAS[c.kind].kind === v.type) && (!c.color || near(v.hex, c.color))); }
  // how well what they see fits: 0 not at all to 1 for certain, at so many metres
  function fits(d) {
    var p = P(), v = p.vehicle, armed = !v && p.aiming; if (v) { if (sameCar(v)) return K.car.plate || d < 30 ? 1 : 0.7;
      if (X.level > 0 && X.where && (afloat(v) || aloft(v)) && dist(v.pos, X.where) < X.where.r * 1.5 + 80) return d < 40 ? 0.8 : 0.4;   // (the only boat, or helicopter, near where you were: they can count)
      return (K.face && K.who === who() && d < 9 || X.level > 0 && G.time - X.wild < 3 && d < 30) ? 0.8 : 0; }
    var f = 0; if (K.clothes && K.who === who() && K.clothes === wears()) f = 1; else if (K.face && K.who === who()) f = d < 6 ? 1 : d < 14 ? 0.4 : 0; if (armed && X.level > 0) f = Math.max(f, K.weapon ? 0.9 : 0.6); return f;
  }
  function clue(k, on) { RP.emit('clue', k, on); list(); }
  // somebody saw you from d metres away. sure: an officer
  function learn(d, sure, o) {
    o = o || {}; var p = P(), v = o.v || p.vehicle; if (K.who !== who()) { if (K.who && !sure && (K.clothes || K.face)) return; K.who = who(); K.face = 0; K.clothes = null; }
    if (v) { if (d < 45 && (!K.car || K.car.v !== v || !sameCar(v))) { K.car = { v: v, kind: v.type, color: v.hex, plate: d < 14 || sure }; clue('car', true); } else if (K.car && sameCar(v) && (d < 14 || sure)) K.car.plate = true; if (d < 7 && !K.face) { K.face = 1; clue('face', true); } }
    else { if (d < 32 && K.clothes !== wears()) { K.clothes = wears(); clue('clothes', true); } if (d < 9 && !K.face && !p.mask) { K.face = 1; clue('face', true); } if ((p.aiming || o.gun) && d < 40 && !K.weapon) { K.weapon = 1; clue('weapon', true); } }
  }
  X.clues = [];
  function list() { var c = K.car, o = []; if (K.face) o.push({ kind: 'face', sure: true }); if (K.clothes) o.push({ kind: 'clothes', sure: true }); if (c) { o.push({ kind: 'car', color: c.color ? '#' + new T.Color(c.color).getHexString() : null, sure: true }); if (c.plate) o.push({ kind: 'plate', sure: true }); } if (K.weapon) o.push({ kind: 'gun', sure: true }); X.clues = o; X.area = X.level > 0 && X.where ? X.where : null; }
  X.forget = function (what) {
    if (what === 'all') { X.clear(); return; } if (what === 'car') { if (!K.car) return; K.car = null; } else if (what === 'clothes') { if (!K.clothes) return; K.clothes = null; var p = P(); if (p && !p.outfit) p.clothes = 'c' + Math.round(G.time * 10); } else if (what === 'face') { if (!K.face) return; K.face = 0; } else if (what === 'weapon') K.weapon = 0; clue(what, false);
    if (X.level && !K.car && !K.clothes && !K.face) { blind = 5; say('We have nothing left to go on out here.'); }
  };
  X.report = function (o) {
    o = o || {}; if (X.off) return; var p = P(); easy = !!o.easy; K.who = who(); if (o.car) { K.car = { kind: o.car.kind, color: o.car.color, plate: !!o.car.plate }; clue('car', true); } if (o.clothes) { K.clothes = wears(); clue('clothes', true); } if (o.face) { K.face = 1; clue('face', true); } if (o.weapon) { K.weapon = 1; clue('weapon', true); }
    if (!o.car && !o.clothes && !o.face) { if (p.vehicle) learn(20, true); else { K.clothes = wears(); clue('clothes', true); } } blind = 0; var l = M.clamp(o.level || 1, 1, 5); pts = Math.max(pts, A.steps[l]); at(o.x == null ? p.pos.x : o.x, o.z == null ? p.pos.z : o.z); raise(l); if (o.wait) sendT = Math.max(sendT, o.wait);   // (wait: s before the first car comes: they were sent somewhere else)
  };
  function at(x, z) { X.where = X.where || { x: x, z: z, t: 0, r: 0 }; X.where.x = x; X.where.z = z; if (P()) X.where.y = (P().vehicle || P()).pos.y; X.where.t = G.time; X.hid = 0; var v = P() && P().vehicle, n = v ? Math.hypot(v.vx, v.vz) : 0; X.where.dx = n > 4 ? v.vx / n : 0; X.where.dz = n > 4 ? v.vz / n : 0; }
  function levelOf(n) { for (var l = 5; l > 0; l--) if (n >= A.steps[l]) return l; return 0; }
  function raise(l) {
    l = M.clamp(l, 0, 5); var was = X.level; if (l <= was) return; X.level = l; X.need = A.need[l] * (easy ? 0.7 : 1); X.hid = 0; if (!was) { sendT = rnd(A.first[0], A.first[1]); blockT = 18; shutT = 8; plan = null; } else sendT = Math.min(sendT, 2.5); RP.emit('heat', l, was); if (RP.Audio.ui) RP.Audio.ui('alert');
    var c = K.car, pl = place(X.where), t = l > 2 ? 'All cars to {p}. They’re dangerous.' : c ? 'Looking for a {c} near {p}.' : 'Disturbance at {p}. Sending a car.'; say(t, { p: pl, c: c ? RP.t((RP.Vehicles.type(c.kind) || { name: 'car' }).name) : '' }); list();
  }
  // the corner; in a park or by the water, where there is none, the place on the map that everybody knows, or else the neighborhood
  function place(o) {
    var c = R().corner ? R().corner(o.x, o.z) : '', L = RP.Atlas && RP.Atlas.places || [], b = null, bd = 170, i, d; if (c) return c;
    for (i = 0; i < L.length; i++) { if (L[i].sort === 'z' || L[i].sort === 'v' || L[i].tier > 1) continue; d = Math.hypot(L[i].x - o.x, L[i].z - o.z) + L[i].tier * 40; if (d < bd) { bd = d; b = L[i]; } }
    return b ? RP.Atlas.words(b)[0] : RP.t(RP.Gps && RP.Gps.zone(o.x, o.z) || 'Manhattan');
  }
  X.place = place;
  // it's over: they lost you
  function over(quiet) { var was = X.level; X.level = 0; pts = 0; easy = false; X.seen = false; X.where = null; X.hid = 0; K.who = null; K.face = 0; K.clothes = null; K.car = null; K.weapon = 0; blind = 0; calls.slice().forEach(function (c) { stopCall(c); }); if (was) { RP.emit('heat', 0, was); if (!quiet) say('No sign of them. Back to your beats.'); } X.units.forEach(function (u) { u.role = 'leave'; if (u.v) u.v.siren = 0; }); if (heli) heli.out = true; craft.forEach(function (b) { b.leave = true; b.t = 0; b.v.siren = 0; }); list(); }
  X.clear = function () { over(true); };

  // ------------------------------------------------------------------ crimes, and who tells
  var calls = [];
  function eyes(x, y, z, d) { if (d < 9 && swims(P())) return true;   // (they lean over the side: no hull between you is in the way)
    var c = P().vehicle ? P().vehicle.pos : P().pos; var h = P().vehicle ? 1.15 : P().crouch || P().stealth ? 0.95 : 1.62; return W.los(x, y, z, c.x, c.y + h, c.z) || !P().vehicle && W.los(x, y, z, c.x, c.y + 1.1, c.z); }
  function officerNear(pos) { var b = 1e9; X.cops.forEach(function (c) { if (c.hp > 0 && c.state !== 'down') { var d = dist(c.pos, pos); if (d < 40 && d < b && eyes(c.pos.x, c.pos.y + 1.6, c.pos.z)) b = d; } }); X.units.forEach(function (u) { if (!u.v || u.empty) return; var d = dist(u.v.pos, pos); if (d < 45 && d < b && eyes(u.v.pos.x, u.v.pos.y + 1.7, u.v.pos.z)) b = d; }); beats(function (v) { var d = dist(v.pos, pos); if (d < 40 && d < b && eyes(v.pos.x, v.pos.y + 1.7, v.pos.z)) b = d; }); return b; }
  function beats(fn) { var C = RP.Traffic && RP.Traffic.cars || []; for (var i = C.length - 1; i >= 0; i--) if (/^patrol/.test(C[i].v.type)) fn(C[i].v, C[i]); }
  RP.on('crime', function (o) {
    var p = P(); if (!o || X.off || !p || !p.alive || o.by !== p && !(o.vehicle && o.vehicle === p.vehicle) || G.over) return; var w = WEIGHT[o.kind]; if (!w) return; var now = G.time, pos = o.pos || p.pos; if (last[o.kind] > now - w[1]) return; last[o.kind] = now;
    var hit = o.victim && o.victim.cop ? 1.5 : 0, d = officerNear(pos); if (d < 1e8 || hit) { learn(Math.min(d, 20), true, { gun: o.kind === 'shot' || o.kind === 'brandish' }); at(p.pos.x, p.pos.z); pts += w[0] + hit; raise(Math.max(1, levelOf(pts))); if (o.kind === 'shot') X.shot = now; return; }
    if (QUIET[o.kind] || !RP.Peds) return; var job = { kind: o.kind, w: w[0], x: pos.x, z: pos.z, v: p.vehicle || o.vehicle || o.kind === 'carjack' && null, t: now }, L = [], loud = o.loud || 12;
    RP.Peds.near(pos.x, pos.z, Math.max(34, Math.min(loud, 70)), function (m, dd) { if (m.call || m.keep || m.state === 'down' || m.lead) return; var sees = dd < 38 && W.los(m.pos.x, m.pos.y + 1.5, m.pos.z, pos.x, (pos.y || 0) + 1.2, pos.z); if (sees || dd < loud * 0.8 && loud > 14) L.push({ m: m, d: dd, sees: sees, r: dd + (sees ? 0 : 40) + Math.random() * 25 + (m === o.victim ? -30 : 0) }); });
    L.sort(function (a, b) { return a.r - b.r; }); var open = calls.length, n = Math.min(L.length, Math.max(0, 2 - open), w[0] > 1.4 ? 2 : 1); if (!L.length) return;
    if (open) { calls.forEach(function (c) { if (!c.jobs.some(function (j) { return j.kind === job.kind && now - j.t < 6; })) c.jobs.push(job); }); }
    for (var i = 0; i < n; i++) start(L[i], job);
  });
  // they get away from it first, then call. What they can tell is what they could see
  function start(o, job) { var m = o.m, seen = o.sees ? { d: o.d, v: P().vehicle, who: who(), wears: wears(), gun: job.kind === 'shot' || job.kind === 'brandish' || job.kind === 'robbery' } : null, c = { m: m, jobs: [job], seen: seen, wait: rnd(2.2, 4), t: 0, talk: false, mark: null }; calls.push(c); m.waits = 0; }
  function stopCall(c) { var i = calls.indexOf(c); if (i >= 0) calls.splice(i, 1); if (c.mark) { RP.R.scene.remove(c.mark); c.mark = null; } }
  function stepCalls(dt) {
    for (var i = calls.length - 1; i >= 0; i--) {
      var c = calls[i], m = c.m, p = P(); if (m.gone) { stopCall(c); continue; } if (m.state === 'down') { stopCall(c); continue; }
      if (!c.talk) {
        c.wait -= dt; if (c.wait > 0) continue; var d = dist(m.pos, p.pos), calm = m.state !== 'cower' && m.react <= 0; if ((d < 9 || !calm) && c.wait > -9) { if (d < 9 && m.state === 'go') RP.Peds.scare(p.pos.x, p.pos.z, 1, 2, 'gun'); continue; }
        c.talk = true; c.t = 0; (function (c, m) { RP.Peds.call(m, A.call, function (ok) { if (ok) told(c); else { stopCall(c); if (P() && dist(m.pos, P().pos) < 25) RP.emit('callout', RP.t('They won’t be calling anyone')); } }); })(c, m); RP.emit('called', m); hint();
      }
      c.t += dt; mark(c);
    }
  }
  var hinted = 0; function hint() { if (hinted > 1 || G.time - hintT < 30) return; hinted++; hintT = G.time; RP.emit('callout', RP.t('Somebody is calling City Patrol')); } var hintT = -99;
  function told(c) {
    stopCall(c); if (X.off) return; var s = c.seen, sum = 0; c.jobs.forEach(function (j) { sum += j.w; }); pts += sum; var j = c.jobs[c.jobs.length - 1], p = P();
    if (s) { K.who = s.who; if (s.v) { if (s.d < 45 && RP.Vehicles.list.indexOf(s.v) >= 0) { K.car = { v: s.v, kind: s.v.type, color: s.v.hex, plate: s.d < 12 }; clue('car', true); } } else { if (s.d < 32) { K.clothes = s.wears; clue('clothes', true); } if (s.d < 7 && !p.mask) { K.face = 1; clue('face', true); } } if (s.gun && !K.weapon) { K.weapon = 1; clue('weapon', true); } }
    if (!X.where || G.time - X.where.t > 3) at(j.x, j.z); raise(Math.max(1, levelOf(pts)));
  }
  // a phone over their head, with a ring that fills
  var MARK = null; function marks() { MARK = []; for (var i = 0; i <= 12; i++) { var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'); x.lineWidth = 6; x.fillStyle = 'rgba(12,16,28,.82)'; x.beginPath(); x.arc(32, 32, 26, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,.25)'; x.stroke(); x.strokeStyle = '#ff7a5c'; x.beginPath(); x.arc(32, 32, 26, -PI / 2, -PI / 2 + i / 12 * PI * 2); x.stroke(); x.translate(32, 32); x.rotate(-0.6); x.strokeStyle = '#fff'; x.lineCap = 'round'; x.lineWidth = 5; x.beginPath(); x.moveTo(-10, -5); x.quadraticCurveTo(0, 9, 10, -5); x.stroke(); x.lineWidth = 8; x.beginPath(); x.moveTo(-11, -5); x.lineTo(-9, -3); x.moveTo(11, -5); x.lineTo(9, -3); x.stroke(); var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace || ''; MARK.push(new T.SpriteMaterial({ map: t, depthTest: false, transparent: true, toneMapped: false, sizeAttenuation: false })); } }
  function mark(c) { if (!MARK) marks(); if (!c.mark) { c.mark = new T.Sprite(MARK[0]); c.mark.scale.setScalar(0.05); c.mark.renderOrder = 50; RP.R.scene.add(c.mark); } c.mark.material = MARK[M.clamp(Math.floor(c.t / A.call * 12.99), 0, 12)]; c.mark.position.set(c.m.pos.x, c.m.pos.y + 2.15, c.m.pos.z); }

  // ------------------------------------------------------------------ officers on foot
  var uid = 0;
  function officer(x, z, yaw, u) {
    var a = RP.Chars.spawn('patrol'); RP.R.scene.add(a.root); var y = W.ground(x, z, (u && u.v ? u.v.pos.y : 0) + 1.2).y;
    var c = { id: ++uid, cop: true, actor: a, team: 'police', alive: true, radius: 0.32, pos: new T.Vector3(x, y, z), yaw: yaw || 0, my: yaw || 0, speed: 0, hp: 100, state: 'chase', u: u || null, t: 0, think: Math.random() * 0.2, sees: false, seeT: -99, spot: 0, path: null, pi: 0, pt: 0, cd: rnd(0.8, 1.6), mag: 12, hold: 0, px: 0, pz: 0, ppos: null, goal: { x: x, z: z }, stuck: 0, gun: false, shoveT: 0 };
    c.def = RP.Weapons.DEFS.corsa; c.takeDamage = function (n, i) { hurt(c, n, i || {}); }; c.knock = function (vx, vz) { fall(c, vx, vz, 3); }; c.scare = function () {}; a.root.position.copy(c.pos); a.root.rotation.y = c.yaw; X.cops.push(c); G.ents.push(c); return c;
  }
  function draw(c, on) { if (on === c.gun) return; c.gun = on; if (on) { if (!c.model) c.model = RP.Weapons.model('corsa'); c.actor.hold(c.model); } else c.actor.hold(null); }
  function gone(c) { var i = X.cops.indexOf(c); if (i >= 0) X.cops.splice(i, 1); i = G.ents.indexOf(c); if (i >= 0) G.ents.splice(i, 1); c.gone = true; if (c.actor.rag) RP.Rag.release(c.actor); c.actor.dispose(); if (c.u) { i = c.u.crew.indexOf(c); if (i >= 0) c.u.crew.splice(i, 1); } }
  function hurt(c, n, o) {
    if (c.state === 'down') { if (c.actor.rag && o.dir) RP.Rag.push(c.actor, o.dir.clone().multiplyScalar(o.force || 1), o.point); return; } c.hp -= n * (o.region === 'torso' && o.bullet ? 0.7 : 1); var by = o.from, d = o.dir;
    if (by === P()) { RP.emit('crime', { kind: o.bullet || o.explosion ? 'shot' : 'assault', pos: c.pos, by: by, victim: c, loud: 20 }); c.sees = true; c.seeT = G.time; X.wild = G.time; if (o.bullet) X.shot = G.time; }
    if (d) c.actor.flinch(-d.x, -d.z, Math.min(1.2, n / 30), o.part || o.region, o.point); if (c.hp <= 0 || o.explosion || (o.force || 0) > 3 || c.lad && n > 8) fall(c, d ? d.x * (o.force || 2) : 0, d ? d.z * (o.force || 2) : 0, c.hp <= 0 ? 40 : 2.5); else if (n > 18) { c.hold = 0.5; c.actor.playFull(o.melee ? 'stagger' : 'hit', { fade: 0.05 }); }
  }
  function fall(c, vx, vz, lie) { if (c.state === 'down') return; if (c.fol) RP.Escape.let(c); if (!c.hp || c.hp < 0) { pts += 0.7; if (X.level) raise(levelOf(pts)); } c.state = 'down'; c.down = true; c.t = 0; c.lie = lie; c.speed = 0; c.actor._vel = new T.Vector3(); draw(c, false); var s = Math.hypot(vx, vz), k = Math.min(1, 7 / Math.max(0.1, s)); RP.Rag.start(c.actor, new T.Vector3(vx * k, 1.3, vz * k), c.actor.chest(new T.Vector3())); RP.Audio.thud(c.pos, 1); }
  function armed() { return X.level >= 3 && (K.weapon || G.time - (X.shot || -99) < 40 || X.level >= 4) || G.time - (X.shot || -99) < 8; }
  function stepCop(c, dt) {
    var p = P(), a = c.actor; c.t += dt; if (c.hold > 0) { c.hold -= dt; c.speed = 0; return; }
    if (c.state === 'down') { var g = a.rag; if (g) { c.pos.set(g.p.pelvis.x, W.ground(g.p.pelvis.x, g.p.pelvis.z, g.p.pelvis.y).y, g.p.pelvis.z); if (c.t > c.lie && RP.Rag.settled(a)) { var r = RP.Rag.release(a); c.pos.set(r.x, W.ground(r.x, r.z, c.pos.y + 1).y, r.z); c.yaw = r.yaw; a.root.position.copy(c.pos); a.root.rotation.y = c.yaw; a.move('getUp'); c.state = 'up'; c.t = 0; } } else c.state = 'up'; return; }
    if (c.state === 'up') { if (c.t > 1.3) { c.down = false; if (c.hp <= 0) { c.hp = 40; c.dazed = true; } c.state = 'chase'; c.t = 0; } return; }
    var d = dist(c.pos, p.pos), veh = p.vehicle, tx, tz, want = 0, face = null; if (c.dazed) { c.state = 'leave'; }
    if (!X.level || c.state === 'leave') {                                     // it's over: back to the car, and away
      var u = c.u, v = u && u.v; if (v && !v.dead && RP.Vehicles.list.indexOf(v) >= 0 && !c.dazed) { tx = v.pos.x + Math.cos(v.yaw) * (v.ty.wid / 2 + 0.5) * c.side; tz = v.pos.z - Math.sin(v.yaw) * (v.ty.wid / 2 + 0.5) * c.side; if (Math.hypot(tx - c.pos.x, tz - c.pos.z) < 1.1) { gone(c); return; } want = 1.7; walk(c, tx, tz, want, dt); }
      else { if (!c.off) { var n = R().near(c.pos.x, c.pos.z, 60)[0]; c.off = c.goal; if (n) { R().at(n.e, Math.random() < 0.5 ? 0 : n.e.L, n.e.wr + 2, c.goal); } } walk(c, c.goal.x, c.goal.z, 1.4, dt); } draw(c, false); if (d > 60 && c.t > 6 && !sees(c.pos) || d > 170) gone(c); return;
    }
    var known = c.sees || X.seen && d < 60 || X.where && G.time - X.where.t < 1.2; if (c.sees && armed() && !veh && d < 34 || c.sees && armed() && veh && d < 22) {
      draw(c, true); face = p.pos; if (d > 13) { tx = p.pos.x; tz = p.pos.z; want = 3; } else if (d < 5) { want = -1; } c.speed = M.approach(c.speed, want > 0 ? want : 0, 8, dt); if (want > 0) walk(c, tx, tz, want, dt, face); else if (want < 0) { step(c, (c.pos.x - p.pos.x) / d * 1.6 * dt, (c.pos.z - p.pos.z) / d * 1.6 * dt); c.my = Math.atan2(c.pos.x - p.pos.x, c.pos.z - p.pos.z); c.speed = 1.6; turnTo(c, face, dt); } else turnTo(c, face, dt); c.aim = true;
      if ((c.cd -= dt) < 0) shoot(c, d); return;
    }
    c.aim = false; if (!armed()) draw(c, false);
    if (known) { tx = X.where ? X.where.x : p.pos.x; tz = X.where ? X.where.z : p.pos.z; if (c.sees) { tx = p.pos.x; tz = p.pos.z; } if (veh && c.sees) { var s = Math.sin(veh.yaw), k = Math.cos(veh.yaw), sd = ((c.pos.x - veh.pos.x) * k - (c.pos.z - veh.pos.z) * s) > 0 ? 1 : -1; tx = veh.pos.x + k * sd * (veh.ty.wid / 2 + 0.45); tz = veh.pos.z - s * sd * (veh.ty.wid / 2 + 0.45); }
      var g2 = Math.hypot(tx - c.pos.x, tz - c.pos.z); want = c.sees && !veh && d < 1.25 || g2 < 0.5 ? 0 : A.run + X.level * 0.08; if (want) walk(c, tx, tz, want, dt); else { c.speed = M.approach(c.speed, 0, 14, dt); turnTo(c, p.pos, dt); }
      if (c.sees && d < 40 && G.time > shoutT) { shoutT = G.time + rnd(6, 10); RP.Audio.bark && RP.Audio.bark(c.pos); RP.emit('sub', RP.t('Officer: ') + RP.t(pick(veh ? STOP : ON)), 2); }
    } else {                                                                   // looking round, each their own way
      if (!c.look || c.look <= 0 && dist(c.pos, c.goal) < 1.5 || c.pt > 25) { var w = X.where || c.pos, new1 = X.where && c.went !== X.where.t; if (new1) c.went = X.where.t; c.look = rnd(1, 3); c.pt = 0; var q = rnd(0, PI * 2), rr = new1 ? rnd(0, 6) : Math.sqrt(Math.random()) * Math.min(55, X.where ? X.where.r : 30), h = indoors(c, w, new1) ? null : R().near(w.x + Math.sin(q) * rr, w.z + Math.cos(q) * rr, 40)[0]; if (h) R().at(h.e, h.s, (new1 ? h.side > 0 : Math.random() < 0.5) ? h.e.wr + 2 : -h.e.wl - 2, c.goal); }
      c.pt += dt; if (dist(c.pos, c.goal) > 1.4) walk(c, c.goal.x, c.goal.z, 2.4, dt, 0, c.gy); else { c.look -= dt; c.speed = M.approach(c.speed, 0, 8, dt); c.yaw += Math.sin(c.t * 1.3) * dt * 1.4; }
    }
  }
  var shoutT = 0, STOP = ['Out of the car!', 'Hands on the wheel!', 'Turn it off, step out!'], ON = ['City Patrol! Stop right there!', 'Hands where I can see them!', 'Stop running!', 'On the ground, now!'];
  function pick(l) { return l[Math.floor(Math.random() * l.length)]; }
  function turnTo(c, o, dt) { c.yaw = M.dampAngle(c.yaw, Math.atan2(o.x - c.pos.x, o.z - c.pos.z), 9, dt); }
  function step(c, dx, dz) { var x = c.pos.x + dx, z = c.pos.z + dz, y = c.pos.y; if (blk(x, z, y) && !blk(c.pos.x, c.pos.z, y)) { if (!blk(x, c.pos.z, y)) z = c.pos.z; else if (!blk(c.pos.x, z, y)) x = c.pos.x; else { c.stuck += 1 / 60; return; } } c.pos.x = x; c.pos.z = z; c.pos.y = M.damp(y, W.ground(x, z, y + 0.6).y, 16, 1 / 60); }
  function blk(x, z, y) { return W.blocked(x, y + 0.45, z, 0.27, 1.1); }
  // You were last seen in a room: go in and look there, and after that now and then at another place of it. Every third officer stays out on the pavement.
  function indoors(c, w, first) {
    c.gy = null; var r = w.y != null && RP.Rooms && RP.Rooms.of ? RP.Rooms.of(w.x, w.z, w.y + 0.5) : null, g = w, k; if (!r || (first ? c.id % 3 === 0 : Math.random() < 0.6)) return false;
    if (!first) { k = Object.keys(r.points).map(function (n) { return r.points[n]; }).filter(function (q) { return Math.abs(q.y - w.y) < 1; }); if (!k.length) return false; g = pick(k); }
    if (!W.path(c.pos.x, c.pos.z, g.x, g.z, 2500, c.pos.y, g.y)) return false;
    c.goal.x = g.x; c.goal.z = g.z; c.gy = g.y; return true;
  }
  function walk(c, tx, tz, sp, dt, face, ty) {
    var d = Math.hypot(tx - c.pos.x, tz - c.pos.z), gx = tx, gz = tz; c.rp = (c.rp || 0) - dt;
    if (d > 2 && W.path && W.nav) { if (c.rp < 0 && pathN < 1) { c.rp = 0.7 + Math.random() * 0.4; pathN++; var free = d < 14 && W.los(c.pos.x, c.pos.y + 0.5, c.pos.z, tx, c.pos.y + 0.5, tz); c.path = free ? null : W.path(c.pos.x, c.pos.z, tx, tz, 2500, c.pos.y, ty); c.pi = 1; } if (c.path && c.pi < c.path.length) { gx = c.path[c.pi].x; gz = c.path[c.pi].z; if (Math.hypot(gx - c.pos.x, gz - c.pos.z) < 0.6) { c.pi++; } } }
    var yaw = Math.atan2(gx - c.pos.x, gz - c.pos.z); if ((c.wt = (c.wt || 0) + dt) > 0.8) { if (c.wx != null && c.wt < 1 && Math.hypot(c.pos.x - c.wx, c.pos.z - c.wz) < sp * 0.2) { c.side2 = -(c.side2 || 1); c.dodge = 0.9; c.pins = (c.pins || 0) + 1; } else if (!(c.dodge > 0)) c.pins = 0; c.wt = 0; c.wx = c.pos.x; c.wz = c.pos.z; } if (c.dodge > 0) { c.dodge -= dt; yaw += c.side2 * (c.pins > 2 ? 2.2 : 1.4); }
    for (var i = 0; i < X.cops.length; i++) { var o = X.cops[i]; if (o === c) continue; var ox = c.pos.x - o.pos.x, oz = c.pos.z - o.pos.z, q = ox * ox + oz * oz; if (q < 1.4 && q > 0.001) { q = Math.sqrt(q); step(c, ox / q * (1.2 - q) * dt * 1.5, oz / q * (1.2 - q) * dt * 1.5); } }
    c.want = sp; c.speed = M.approach(c.speed, sp, 9, dt); c.my = yaw; if (face) turnTo(c, face, dt); else c.yaw = M.dampAngle(c.yaw, yaw, 9, dt); var h = face ? yaw : c.yaw; step(c, Math.sin(h) * c.speed * dt, Math.cos(h) * c.speed * dt); if (c.stuck > 1) { c.stuck = 0; c.rp = 0; c.path = null; step(c, rnd(-0.5, 0.5), rnd(-0.5, 0.5)); }
  }
  var pathN = 0, _z = new T.Vector3(), _w = new T.Vector3();
  function shoot(c, d) {
    var p = P(), D = c.def; if (!p.alive || p.graceT > G.time) { c.cd = 1; return; } if (c.mag-- <= 0) { c.mag = 12; c.cd = 1.9; return; } c.burst = (c.burst || 0) + 1; c.cd = c.burst % 3 ? rnd(0.28, 0.45) : rnd(1, 2); var mz = c.model && c.model.userData.muzzle ? c.model.userData.muzzle.getWorldPosition(_w) : c.actor.chest(_w), df = RP.diff ? RP.diff() : { acc: 1 };
    var pk = 0.34 * (df.acc || 1) * M.clamp(1.15 - d / 45, 0.15, 1) * (p.speed > 4 ? 0.5 : 1) * (p.state === 'cover' ? 0.5 : 1) * (p.state === 'roll' ? 0.3 : 1), t = p.vehicle ? _z.set(p.vehicle.pos.x, p.vehicle.pos.y + 0.5, p.vehicle.pos.z) : p.actor.chest(_z); if (Math.random() > pk) { t.x += rnd(-1, 1); t.y += rnd(-0.3, 1); t.z += rnd(-1, 1); } var dir = t.clone().sub(mz).normalize();
    RP.Combat.fire(c, mz.clone(), dir, D, { spread: 0.6, dmgMul: 0.45 }); RP.FX.muzzle(mz, dir, false); RP.Audio.shot(D.snd, mz.clone(), { gain: 0.9 }); c.actor.playUpper('firePistol', { fade: 0.03, speed: 1.3 });
  }

  // ------------------------------------------------------------------ cars
  function unit(kind, x, z, yaw, y) { var v = RP.Vehicles.spawn(kind, x, z, yaw, null, y); if (!v) return null; v.keep = true; v.ai = true; v.unit = true; v.ctl = { throttle: 0, brake: 0, steer: 0, hand: 0 }; var u = { v: v, crew: [], role: 'chase', t: 0, P: null, i: 2, back: 0, stuck: 0, out: false, spot: 0, sees: false, slot: X.units.length, mood: rnd(3, 5), think: Math.random() * 0.2, empty: false, off: 0 }; v.owner = { eject: function () { u.empty = true; } }; X.units.push(u); return u; }
  function dropUnit(u, keepCar) { var i = X.units.indexOf(u); if (i >= 0) X.units.splice(i, 1); u.crew.slice().forEach(function (c) { c.u = null; }); if (u.v) { u.v.unit = false; u.v.siren = 0; if (keepCar) { u.v.keep = false; u.v.left = true; u.v.ai = false; if (!u.v.driver) u.v.ctl = null; } else if (!u.v.driver) RP.Vehicles.remove(u.v); } u.v = null; }
  function sees(pos) { return RP.Traffic && RP.Traffic.sees ? RP.Traffic.sees(pos.x, 1.2, pos.z) : false; }
  var sendT = 0, blockT = 18, _p = { x: 0, y: 0, z: 0, yaw: 0 };
  // one more car: from out of sight, on a street, a couple of blocks off. One that's on its beat nearby comes first
  function send() {
    var w = P().pos, done = false; beats(function (v, c) { if (done || dist(v.pos, w) > 170 || Math.abs(v.pos.y - w.y) > 9) return; RP.Traffic.take(v); v.keep = true; v.ai = true; v.unit = true; v.ctl = { throttle: 0, brake: 0, steer: 0, hand: 0 }; v.rail = false; var u = { v: v, crew: [], role: 'chase', t: 0, P: null, i: 2, back: 0, stuck: 0, spot: 0, sees: false, slot: X.units.length, mood: 4, think: 0, off: 0 }; v.owner = { eject: function () { u.empty = true; } }; X.units.push(u); v.siren = 'wail'; done = true; }); if (done) return true;
    var to = X.where || w, q = P().vehicle, fx = q && G.time - to.t < 6 ? q.vx * 5 : 0, fz = q && G.time - to.t < 6 ? q.vz * 5 : 0,   // (to a car: where it will be in five seconds)
        L = R().near(to.x + fx, to.z + fz, X.level > 2 ? 150 : 170), k, h, best = null, tries = 0;
    for (k = 0; k < 40 && tries < 4; k++) {
      h = L[Math.floor(Math.random() * L.length)]; if (!h || h.d < 60 || h.e.kind !== 'street' || !h.e.ok || h.e.L < 40) continue; var dir = h.e.f.length && (!h.e.r.length || Math.random() < 0.5) ? 1 : -1; R().at(h.e, h.e.L * rnd(0.3, 0.7), dir > 0 ? h.e.f[0] : h.e.r[0] || 0, _p); var x = _p.x, z = _p.z;
      if (Math.hypot(x - w.x, z - w.z) < 80 || sees(_p) || !RP.Collide.ready(x, z) || W.blocked(x, _p.y + 0.4, z, 1.6, 1) || RP.Vehicles.list.some(function (v) { return Math.hypot(v.pos.x - x, v.pos.z - z) < 8; })) continue;
      tries++; var r = way(x, z, to.x + fx, to.z + fz, _p.yaw + (dir > 0 ? 0 : PI), _p.y, to.y), len = r ? r.L : 1e9; if (!best || len < best.len) best = { x: x, y: _p.y, z: z, len: len, yaw: _p.yaw + (dir > 0 ? 0 : PI) };
    }
    // out on a shut bridge: up behind you on the bridge itself, from Manhattan's side. The streets below are no way to you
    var br = to.y > 6 ? street(to.x, to.z, to.y) : null; if (br && br.e.shut && br.e.Y && br.s > 130) {
      best = null; var be = br.e, bw = roadway(br, to.y), bl = bw ? bw.lanes : be.f.length ? be.f : be.r, bs; for (k = 0; k < 8 && !best; k++) { bs = br.s - rnd(90, Math.min(210, br.s - 15)); if (bw && bs < bw.from) continue; R().at(be, bs, bl[k % bl.length], _p); if (bw) _p.y += bw.rise(bs); if (sees(_p) || !RP.Collide.ready(_p.x, _p.z) || Math.abs(W.ground(_p.x, _p.z, _p.y + 1).y - _p.y) > 1 || RP.Vehicles.list.some(function (v) { return Math.hypot(v.pos.x - _p.x, v.pos.z - _p.z) < 8; })) continue; best = { x: _p.x, y: _p.y, z: _p.z, yaw: _p.yaw }; }
    }
    if (!best) return false; var n = unit(X.level > 3 && Math.random() < 0.6 || Math.random() < 0.25 ? 'patrolsuv' : 'patrol', best.x, best.z, best.yaw, best.y); if (!n) return false; n.v.siren = 'wail'; n.v.vx = Math.sin(best.yaw) * 8; n.v.vz = Math.cos(best.yaw) * 8; return true;
  }
  function getOut(u, n) { var v = u.v, s = Math.sin(v.yaw), c = Math.cos(v.yaw); u.out = true; for (var i = 0; i < n; i++) { var sd = i ? -1 : 1, q = v.ty.wid / 2 + 0.5, z = 0.2, x1 = v.pos.x + c * q * sd + s * z, z1 = v.pos.z - s * q * sd + c * z; if (W.blocked(x1, v.pos.y + 0.4, z1, 0.25, 1)) { sd = -sd; x1 = v.pos.x + c * q * sd + s * (z - 1.1 * i); z1 = v.pos.z - s * q * sd + c * (z - 1.1 * i); } var o = officer(x1, z1, v.yaw, u); o.side = sd; u.crew.push(o); } if (RP.Audio.mech) RP.Audio.mech('open', v.pos); }
  function stepUnit(u, dt) {
    var v = u.v, p = P(), c = v.ctl; u.t += dt; if (u.empty || v.dead || v.driver) { dropUnit(u, true); return; } if (!c) c = v.ctl = {}; c.hand = 0; v.hurry = !u.out && X.level > 0;
    var x = v.pos.x, z = v.pos.z, d = dist(v.pos, p.pos), sp = Math.hypot(v.vx, v.vz), ps = p.vehicle ? Math.hypot(p.vehicle.vx, p.vehicle.vz) : p.speed || 0, tx, tz, want, direct = false; v.siren = X.level && u.role !== 'leave' ? (X.seen && d < 60 ? 'yelp' : 'wail') : 0;
    if (u.out) {                                                               // its people are on foot: it stands with its lights on. They come back when you drive off
      c.throttle = 0; c.brake = 1; c.steer = 0; if (u.role === 'block') { if (d > (u.deck && X.level && P().pos.y > 6 ? 700 : 190) && !sees(v.pos)) dropUnit(u); return; } if (X.level && !X.seen && u.crew.length && X.where && G.time - X.where.t > 45 && u.role === 'chase') u.crew.forEach(function (o) { if (dist(o.pos, v.pos) < 60) o.back = true; }); if (!u.crew.length) { u.out = false; u.idle = 0; if (u.lost) { dropUnit(u, true); return; } } else if (X.level && p.vehicle && ps > 7 && d > 26) { u.idle = (u.idle || 0) + dt; if (u.idle > 0.6) u.crew.slice().forEach(function (o) { if (o.hp > 0 && o.state !== 'down' && dist(o.pos, v.pos) < 34 && (dist(o.pos, v.pos) < 1.7)) { o.u = u; gone(o); } else if (o.hp > 0 && o.state !== 'down' && dist(o.pos, v.pos) < 34) o.back = true; }); } if (d > 230 && !sees(v.pos)) { u.crew.slice().forEach(gone); dropUnit(u); } return;
    }
    if (u.role === 'leave') { if (RP.Traffic && RP.Traffic.give && sp < 14 && u.t > 1) { u.t = 0; v.keep = false; v.ai = false; if (RP.Traffic.give(v, {})) { v.owner = v.owner && v.owner.eject && v.traffic ? v.owner : null; v.unit = false; X.units.splice(X.units.indexOf(u), 1); return; } v.keep = true; v.ai = true; } want = 7; var g0 = u.home || (u.home = { x: x + rnd(-200, 200), z: z + rnd(-200, 200) }); tx = g0.x; tz = g0.z; if (d > 130 && !sees(v.pos)) { dropUnit(u); return; } }
    else {
      var w = X.where || p.pos, on = X.seen || G.time - w.t < 4, q = p.vehicle; if (on && q && (u.sees || G.time - (u.saw || -99) < 2.5) && d < 48 && !aloft(q) && !afloat(q)) {
        // a place of its own round your car: one behind, one beside, one in front; and every few seconds it leans in, then gives you room again
        direct = true; u.mood -= dt; if (u.mood < -1.4) u.mood = rnd(3, 5.5); var push = u.mood < 0, s = Math.sin(q.yaw), k = Math.cos(q.yaw), r = X.units.indexOf(u), f = X.level < 2 ? -13 : r % 3 === 0 ? (push ? -3 : -10) : r % 3 === 1 ? (push ? 1 : -5) : (X.level > 2 ? 9 : -14), l = r % 3 === 1 ? (push ? 2.0 : 3.6) * (r % 2 ? 1 : -1) : 0; tx = q.pos.x + s * f + k * l; tz = q.pos.z + k * f - s * l; var along = (tx - x) * s + (tz - z) * k; want = M.clamp(ps + along * 0.55, 0, ps + 9); if (ps < 2 && d < 13) want = 0; tx += s * (6 + sp * 0.5); tz += k * (6 + sp * 0.5);
      } else { if (on) { var ld = q ? Math.min(3.5, d / 22) : 0; tx = p.pos.x + (q ? q.vx * ld : 0); tz = p.pos.z + (q ? q.vz * ld : 0); want = d < 60 && !q ? 13 : 24; if (!q && u.sees && d < 40) direct = d < 24; } else { if (u.first !== false) { u.goal = u.goal || {}; var go = K.car ? Math.min(60, (G.time - w.t) * 9) : 0; u.goal.x = w.x + (w.dx || 0) * go; u.goal.z = w.z + (w.dz || 0) * go; }   // (a car: the way it was heading)
         else if (!u.goal || dist(v.pos, u.goal) < 16 || u.t > 26) { u.t = 0; u.goal = { x: w.x, z: w.z }; { var a = rnd(0, PI * 2), rr = Math.sqrt(Math.random()) * (w.r || 80), h = R().near(w.x + Math.sin(a) * rr + (w.dx || 0) * (w.r || 80) * 0.7, w.z + Math.cos(a) * rr + (w.dz || 0) * (w.r || 80) * 0.7, 60).filter(function (o) { return o.e.ok; })[0]; if (h) { R().at(h.e, h.s, 0, _p); u.goal.x = _p.x; u.goal.z = _p.z; } } } tx = u.goal.x; tz = u.goal.z; want = u.first !== false ? Math.min(22, 5 + dist(v.pos, w) * 0.22) : dist(v.pos, w) > w.r ? 20 : 9.5; } want *= easy ? 0.85 : 1; if (!q && on && d < 16 || q && on && ps < 1.6 && d < 14) want = 0; }
      if (dist(v.pos, w) < 55 && sp < 1 && (!q || ps < 3) && (!K.car || X.seen || !q)) { u.sat = (u.sat || 0) + dt; if (u.sat > 3) { u.sat = 0; u.first = false; getOut(u, qn() === 'low' ? 1 : 2); return; } } else u.sat = 0;   // (stuck in a queue close by: on foot, then)
      if (!on && u.first !== false && K.car && G.time - w.t < 40 && (dist(v.pos, u.goal || w) < 30 || G.time - w.t > 9 && dist(v.pos, w) < 90)) { u.first = false; u.goal = null; }   // (it's a car they look for: they stay in theirs)
      if (!on && u.first !== false && dist(v.pos, w) < 24) { want = 0; if (sp < 1.2) { u.first = false; if (X.units.indexOf(u) % 2 === 0) { getOut(u, qn() === 'low' ? 1 : 2); return; } } }
      if (on && sp < 1.6 && (!q && d < 24 || q && ps < 1.6 && d < 27)) { u.halt = (u.halt || 0) + dt; if (u.halt > (d < 13 ? q ? 1.2 : 0.4 : 1.6)) { u.halt = 0; getOut(u, qn() === 'low' ? 1 : 2); return; } } else u.halt = 0;
      var lose = q && on && ps > 7 && d > 105 && u.t > 6 && ((x - p.pos.x) * q.vx + (z - p.pos.z) * q.vz) < 0;   // (behind a car that drives away: another one, ahead of it, takes over)
      if ((d > 240 || d > 150 && u.t > 14 && X.seen || lose) && !sees(v.pos)) { u.off += dt; if (u.off > (lose ? 1.5 : 3)) { dropUnit(u); sendT = Math.min(sendT, 1); return; } } else u.off = 0;
    }
    u.ty = X.where ? X.where.y : p.pos.y; steer(u, tx, tz, want, direct, dt, sp);
  }
  // The way there with a siren on: the shortest along the streets, the wrong way up a one-way too (R.route keeps to the rules, and takes twice as long).
  // yaw: how the car stands now, so it only turns round when that pays. → { P: [x, z, …], L }
  var gs = null, gf = null, gm = null, gn = 0, open = [], ok0 = [], _a = { x: 0, y: 0, z: 0, yaw: 0 };
  function way(x0, z0, x1, z1, yaw, y0, y1) {
    var E = R().E, N = R().N, a = street(x0, z0, y0), b = street(x1, z1, y1), i, n; if (!a || !b) return null; aim = roadway(b, y1); if (aim) aim.e = b.e; if (!gs) { gs = new Float32Array(N.length); gm = new Int32Array(N.length); gf = new Int32Array(N.length); } gn++; open.length = 0; ok0.length = 0;
    R().at(a.e, a.s, 0, _a); var f = yaw == null ? 0 : Math.cos(yaw - _a.yaw), ea = a.e, eb = b.e; if (ea === eb && (f * (b.s - a.s) > -0.3 * Math.abs(b.s - a.s) || Math.abs(a.s - b.s) < 25)) return { P: line(ea, a.s, b.s, [x0, z0]).concat([x1, z1]), L: Math.abs(a.s - b.s) };
    function push(n, g, from) { if (gm[n] === gn && gs[n] <= g) return; gm[n] = gn; gs[n] = g; gf[n] = from; open.push(n); ok0.push(g + Math.hypot(N[n].x - x1, N[n].z - z1)); }
    push(ea.b, ea.L - a.s + (f < 0 ? 130 : 0), -1); push(ea.a, a.s + (f > 0 ? 130 : 0), -1); var bestL = 1e9, end = -1, cnt = 0;
    while (open.length && cnt++ < 900) { var k = 0; for (i = 1; i < ok0.length; i++) if (ok0[i] < ok0[k]) k = i; n = open[k]; if (ok0[k] >= bestL) break; open[k] = open[open.length - 1]; open.pop(); ok0[k] = ok0[ok0.length - 1]; ok0.pop(); var g = gs[n]; if (n === eb.a && g + b.s < bestL) { bestL = g + b.s; end = n; } if (n === eb.b && g + eb.L - b.s < bestL) { bestL = g + eb.L - b.s; end = n; }
      for (i = 0; i < N[n].e.length; i++) { var e = E[N[n].e[i]], to = e.a === n ? e.b : e.a, good = e.a === n ? e.f.length : e.r.length; if (!may(e)) continue; push(to, g + e.L * (good ? 1 : 1.15) * (e.kind === 'park' ? 2 : 1) + 6, e.i); } }
    if (end < 0) return null; var chain = []; n = end; while (gf[n] >= 0 && chain.length < 80) { e = E[gf[n]]; chain.push(e, n); n = e.a === n ? e.b : e.a; } var P = line(ea, a.s, n === ea.b ? ea.L : 0, [x0, z0]); for (i = chain.length - 2; i >= 0; i -= 2) { e = chain[i]; line(e, chain[i + 1] === e.b ? 0 : e.L, chain[i + 1] === e.b ? e.L : 0, P); } line(eb, end === eb.a ? 0 : eb.L, b.s, P); P.push(x1, z1); return { P: P, L: bestL };
  }
  // down the middle of the lanes that go this way, leaning to the middle of the street (cars that make way stand at its right)
  function middle(e, d) { var l = d > 0 ? e.f : e.r, o = d > 0 ? e.r : e.f, m = 0, i; if (!l.length) l = o; for (i = 0; i < l.length; i++) m += l[i] / l.length; return e.f.length && e.r.length ? m * 0.6 : m; }
  // how far there is to go to the left and to the right before the parked cars
  function room(u, v) { var h = street(v.pos.x, v.pos.z, v.pos.y); u.lt = u.rm = 0; if (!h || h.d > 14) return; var e = h.e, lo = 1e9, hi = -1e9, i; for (i = 0; i < e.f.length; i++) { lo = Math.min(lo, e.f[i]); hi = Math.max(hi, e.f[i]); } for (i = 0; i < e.r.length; i++) { lo = Math.min(lo, e.r[i]); hi = Math.max(hi, e.r[i]); } lo -= 0.5; hi += 0.5; R().at(e, h.s, 0, _a); var on = Math.cos(v.yaw - _a.yaw) > 0; u.lt = Math.max(0, on ? h.side - lo : hi - h.side); u.rm = Math.max(0, on ? hi - h.side : h.side - lo); }
  // y: how high up, so that the deck of a bridge and the street under it are told apart. A shut bridge counts as far as it is open (e.shut)
  function street(x, z, y) {
    for (var r = 45, low = null; r < 400; r *= 3) { var L = R().near(x, z, r); for (var i = 0; i < L.length; i++) { var h = L[i], e = h.e; if (!may(e)) continue; if (e.shut && h.s > e.shut - 8) h.s = e.shut - 8; if (y != null && r < 50 && Math.abs((e.Y ? R().at(e, h.s, 0, _y).y : 0) - y) > 4) { low = low || h; continue; } return h; } if (low) return low; }
    return null;
  }
  // the big bridges have several roads side by side and two above one another: the one of them that somebody at height y is on (js/city/eastriver.js; null: one road from side to side)
  function roadway(h, y) { return h && h.e.shut && RP.Bridges && RP.Bridges.way ? RP.Bridges.way(h.e, h.s, h.side || 0, y == null ? R().at(h.e, h.s, 0, _y).y : y) : null; }
  var aim = null;   // the roadway the way being worked out ends on, with its edge as .e
  // where a patrol car may go: the streets, a shut bridge as far as the cut, and the ramps up to it that the traffic stays off
  var up = null; function may(e) { if (e.cut || e.far) return false; if (e.ok || e.shut) return true; if (!up) { up = {}; (R().cuts || []).forEach(function (c) { R().N[c.e.a].e.forEach(function (i) { if (R().E[i].kind === 'ramp') up[i] = 1; }); }); } return !!up[e.i]; }
  var _y = { x: 0, y: 0, z: 0, yaw: 0 };
  function line(e, s0, s1, P) { var d = s1 > s0 ? 1 : -1; if (P.length === 2) s0 += d * Math.min(9, Math.abs(s1 - s0) * 0.5); var off = middle(e, d), lo = Math.min(e.da || 0, e.L * 0.4), hi = e.L - Math.min(e.db || 0, e.L * 0.4), n = Math.max(1, Math.ceil(Math.abs(s1 - s0) / 16)), i, s; for (i = 0; i <= n; i++) { s = M.clamp(s0 + (s1 - s0) * i / n, lo, hi); R().at(e, s, aim && aim.e === e && s >= aim.from ? aim.mid : off, _a); var k = P.length; if (Math.hypot(_a.x - P[k - 2], _a.z - P[k - 1]) > 2.5) P.push(_a.x, _a.z); } return P; }
  X.way = way;
  // along the streets to (tx, tz), or straight at it when they can see it
  function steer(u, tx, tz, want, direct, dt, sp) {
    var asked = want;
    var v = u.v, c = v.ctl, x = v.pos.x, z = v.pos.z, ax = tx, az = tz, i; u.rt = (u.rt || 0) - dt;
    if (!direct) {
      if (u.rt < 0 && (!u.P || Math.hypot(u.gx - tx, u.gz - tz) > 14 || u.far) && routeN < 1) { routeN++; u.rt = rnd(1.1, 1.7); u.gx = tx; u.gz = tz; u.far = false; var r = way(x, z, tx, tz, v.yaw, v.pos.y, u.ty); u.P = r && r.P.length > 3 ? r.P : [x, z, tx, tz]; u.i = 2; }
      var Q = u.P; if (Q) { var n = Q.length, look = 6 + sp * 0.55; while (u.i < n - 2 && ((Q[u.i] - x) * (Q[u.i] - Q[u.i - 2]) + (Q[u.i + 1] - z) * (Q[u.i + 1] - Q[u.i - 1]) < 0 || Math.hypot(Q[u.i] - x, Q[u.i + 1] - z) < 3)) u.i += 2; i = u.i; var left = look, px = x, pz = z, sg = Math.hypot(Q[i] - x, Q[i + 1] - z); if (sg > 70) u.far = true; while (sg < left && i < n - 2) { left -= sg; px = Q[i]; pz = Q[i + 1]; i += 2; sg = Math.hypot(Q[i] - px, Q[i + 1] - pz); } var k = sg > 0.01 ? Math.min(1, left / sg) : 1; ax = px + (Q[i] - px) * k; az = pz + (Q[i + 1] - pz) * k; }
    } else u.P = null;
    var w = M.wrap(Math.atan2(ax - x, az - z) - v.yaw), bend = Math.abs(w); if (!direct || bend > 1.2) want = Math.min(want, bend > 0.9 ? 6 : bend > 0.35 ? 11.5 : 99);
    // others in the way: round them, or slower
    var fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), dx, dz, f, s, L = RP.Vehicles.list, reach = 6 + sp * 0.9, pv = P().vehicle, dodge = 0, slow = 99, lf = 0, rt = 0, o;
    // somebody slow ahead: past them on the side that's free, out in the other lane if need be
    for (i = 0; i < L.length; i++) { o = L[i]; if (o === v || o === pv) continue; dx = o.pos.x - x; dz = o.pos.z - z; f = dx * fx + dz * fz; if (f < 0 || f > 24 + sp * 0.4) continue; s = dx * fz - dz * fx; if (Math.abs(s) < 1.9) { if (Math.abs(o.v || 0) < Math.max(3, sp * 0.6) && f < slow) slow = f; } else if (s > 0 && s < 5.2) lf++; else if (s < 0 && s > -5.2) rt++; }
    if (slow < 99 && !direct) { if ((u.roomT = (u.roomT || 0) - dt) < 0) { u.roomT = 0.25; room(u, v); if (!(u.passT > 1)) { var a1 = u.lt - lf * 1.5, a2 = u.rm - rt * 1.5; u.pass = Math.max(a1, a2) < 1.2 ? 0 : a1 >= a2 ? 1 : -1; } } if (!(u.passT > 1)) u.passT = 0.8; } if ((u.passT = (u.passT || 0) - dt) < 0) u.pass = 0; u.sh = M.damp(u.sh || 0, (u.pass || 0) * Math.min(3.5, u.pass > 0 ? u.lt || 0 : u.rm || 0), 3, dt); if (Math.abs(u.sh) > 0.1) { ax += fz * u.sh; az -= fx * u.sh; w = M.wrap(Math.atan2(ax - x, az - z) - v.yaw); }
    for (i = 0; i < L.length; i++) { o = L[i]; if (o === v || o === pv && X.level > 1) continue; dx = o.pos.x - x; dz = o.pos.z - z; f = dx * fx + dz * fz; if (f < 1 || f > reach + 3) continue; s = dx * fz - dz * fx; var wd = (o.ty.wid + v.ty.wid) / 2 + 0.35; if (Math.abs(s) > wd) continue; dodge = (s > 0 ? -1 : 1) * (1 - f / (reach + 4)); if (f < 7 + sp * 0.35) want = Math.min(want, Math.max(2.5, Math.abs(o.v || 0) + (f - 5.5) * 0.7)); }
    var men = RP.Peds && RP.Peds.road; if (men) for (i = 0; i < men.length; i++) { dx = men[i].pos.x - x; dz = men[i].pos.z - z; f = dx * fx + dz * fz; if (f > 0 && f < 5 + sp && Math.abs(dx * fz - dz * fx) < 1.6) want = Math.min(want, f < 6 ? 0 : 6); }
    if (u.ax == null || Math.hypot(x - u.ax, z - u.az) > 2.5) { u.ax = x; u.az = z; u.stuck = 0; } else if (want > 2) u.stuck += dt;
    // out of your sight a siren makes its 17 m/s whatever the traffic there: what it falls short of is made up along its way (a fast driver still gets away)
    u.late = u.P && !direct && asked > 9 && dist(v.pos, P().pos) > 60 ? M.clamp((u.late || 0) + (17 - sp) * dt, 0, 45) : 0;
    if ((u.stuck > 1.1 || u.late > 14) && u.P && !direct && hop(u)) return;
    if (u.stuck > (bend > 1.1 ? 0.8 : 1.9)) { u.back = 1.3; u.stuck = 0; u.pass = -(u.pass || 1); u.passT = 3; u.tries = (u.tries || 0) + 1; u.rt = 0; u.gx = 1e9; if (u.tries > 3 && !sees(v.pos)) { dropUnit(u); sendT = Math.min(sendT, 1); return; } }
    if (u.back > 0) { u.back -= dt; c.throttle = -0.8; c.brake = 0; c.steer = -Math.sign(w || 1); return; }
    if (direct && bend > 1.5 && sp > 5 && u.v.v > 0) { c.steer = Math.sign(w); c.hand = 1; c.throttle = 0.3; c.brake = 0; return; }   // (you went past: round on the handbrake)
    c.steer = M.clamp(w * 1.9 + dodge * 0.55, -1, 1); c.throttle = want > sp ? Math.min(1, (want - sp) * 0.5 + 0.12) : 0; c.brake = want < sp - 0.8 ? Math.min(1, (sp - want) * 0.25) : 0;
  }
  // to another place altogether. Vehicles.place is for a car that goes a little further each step: it takes the turn since the last one for spin, and the wheels keep the ground they had
  function setDown(v, x, y, z, yaw, sp) {
    v.yaw = yaw; RP.Vehicles.place(v, x, y, z, yaw, sp); v.w = v.steer = v.vy = v.vp = v.vr = v.roll = 0; var s = Math.sin(yaw), c = Math.cos(yaw), tw = v.ty.two ? 0 : v.ty.track / 2, zb = v.ty.wb / 2;
    for (var i = 0; i < 4; i++) { var a = i & 1 ? -tw : tw, b = i < 2 ? zb : -zb; v.gnd[i] = W.ground(x + a * c + b * s, z - a * s + b * c, y + 0.9).y; v.gv[i] = 0; } v.pitch = Math.atan2((v.gnd[2] + v.gnd[3] - v.gnd[0] - v.gnd[1]) / 2, v.ty.wb); v.pos.y = (v.gnd[0] + v.gnd[1] + v.gnd[2] + v.gnd[3]) / 4;
  }
  // caught in a jam where nobody can see it: it goes on from a free place further along its own way. Never in view, never near you, never out of view into view
  function hop(u) {
    var v = u.v, Q = u.P, p = P().pos, i, k, L = RP.Vehicles.list; if (sees(v.pos) || dist(v.pos, p) < 55 || (u.hopT || 0) > G.time) return false; u.hopT = G.time + 0.5;
    for (i = u.i; i < Math.min(Q.length - 2, u.i + 14); i += 2) {
      _p.x = Q[i]; _p.z = Q[i + 1]; var far = Math.hypot(_p.x - v.pos.x, _p.z - v.pos.z); if (far < 9 || far < (u.late || 0) * 0.7) continue; if (far > 90 || dist(_p, p) < 55 || !RP.Collide.ready(_p.x, _p.z)) break; _p.y = W.ground(_p.x, _p.z, v.pos.y + 1.5).y; if (Math.abs(_p.y - v.pos.y) > 2.5 || sees(_p) || W.blocked(_p.x, _p.y + 0.4, _p.z, 1.4, 1)) continue;
      for (k = 0; k < L.length; k++) if (L[k] !== v && Math.hypot(L[k].pos.x - _p.x, L[k].pos.z - _p.z) < 7) break; if (k < L.length) continue;
      var yaw = Math.atan2(Q[i + 2] - Q[i], Q[i + 3] - Q[i + 1]); setDown(v, _p.x, _p.y, _p.z, yaw, 8); u.i = i + 2; u.stuck = u.back = u.sh = 0; u.tries = 0; u.ax = null; u.late = Math.max(0, (u.late || 0) - far); X.hops++; return true;
    } return false;
  }
  X.hops = 0; X.heli = null;
  var routeN = 0;
  // for somebody else's chase (js/events.js): a record for a car, and its driving. false: the car is gone
  X.pilot = function (v) { return { v: v, crew: [], i: 2, back: 0, stuck: 0, P: null }; };
  X.steer = function (u, tx, tz, want, direct, dt) { if (!u.v) return false; if (!u.v.ctl) u.v.ctl = {}; u.v.ctl.hand = 0; steer(u, tx, tz, want, direct, dt, Math.hypot(u.v.vx, u.v.vz)); return !!u.v; };

  // ------------------------------------------------------------------ a corner blocked ahead; spikes; and always a gap
  var strips = [], SPIKE = null;
  function block() {
    var p = P(), v = p.vehicle; if (!v || Math.hypot(v.vx, v.vz) < 9) return false; var h = R().snap(v.pos.x, v.pos.z, Math.atan2(v.vx, v.vz), 20); if (!h || !h.e || h.e.kind !== 'street') return false; var e = h.e, dir = h.dir, left = dir > 0 ? e.L - h.s : h.s, n = 0;
    while (left < 95 && n++ < 6) { var L = R().next(e, dir).filter(function (q) { return q.e.ok && !q.back && q.e.kind === 'street'; }); if (!L.length) return false; L.sort(function (a, b) { return Math.abs(a.turn || 0) - Math.abs(b.turn || 0); }); e = L[0].e; dir = L[0].dir; left += e.L; } var s = dir > 0 ? Math.min(e.L - 6, e.L * 0.6) : Math.max(6, e.L * 0.4); R().at(e, s, 0, _p); if (sees(_p) && dist(_p, p.pos) < 110 || dist(_p, p.pos) < 60 || dist(_p, p.pos) > 260 || !RP.Collide.ready(_p.x, _p.z)) return false;
    var wide = e.wl + e.wr, y = _p.yaw, gap = Math.random() < 0.5 ? 1 : -1, cars = wide > 13 ? 2 : 1, mid = (e.wr - e.wl) / 2, made = 0; for (var i = 0; i < cars; i++) { var off = mid - gap * (wide / 2 - 3.2 - i * 5.6); R().at(e, s, off, _p); if (W.blocked(_p.x, _p.y + 0.4, _p.z, 1.3, 1)) continue; var u = unit(i ? 'patrolsuv' : 'patrol', _p.x, _p.z, y + PI / 2 + 0.25 * gap, _p.y); if (!u) continue; u.role = 'block'; made++; getOut(u, 1); }
    if (made && X.level >= 4) { R().at(e, s - dir * 5, mid + gap * (wide / 2 - 2.6), _p); strip(_p.x, _p.y, _p.z, y); } if (made) say('Roadblock at {p}.', { p: place(_p) }); return made > 0;
  }
  // You have fled onto a shut bridge: a row of cars closes its Manhattan end behind you, and stays as long as you
  // are out there. (One gap at the side, as in every roadblock: whoever slows down gets through)
  var shutT = 8, plan = null;
  function shut() {
    var p = P(), br = p.pos.y > 6 ? street(p.pos.x, p.pos.z, p.pos.y) : null, i, s; if (plan || !br || !br.e.shut || !br.e.Y || br.s < 150 || X.units.some(function (u) { return u.role === 'block' && u.deck === br.e; })) return false;
    var e = br.e, l = e.f.length ? e.f : e.r, w = roadway(br, p.pos.y), mid = w ? w.mid : (e.wr - e.wl) / 2, g = Math.random() < 0.5 ? 1 : -1; function at(s, f) { R().at(e, s, f, _p); if (w) _p.y += w.rise(s); }
    for (s = Math.max(30, w ? w.from + 6 : 0, br.s - 240); s < br.s - 95; s += 20) { at(s, mid); if (RP.Collide.ready(_p.x, _p.z) && !sees(_p) && Math.abs(W.ground(_p.x, _p.z, _p.y + 1).y - _p.y) < 1 && !RP.Vehicles.list.some(function (v) { return Math.hypot(v.pos.x - _p.x, v.pos.z - _p.z) < 12; })) break; } if (s >= br.s - 95 || !l.length) return false;
    // a row from one side to the other, too close together for a car to pass between, and the last four metres free: as wide as the deck really is there
    var a = null, b = 0, f; for (f = w ? w.l : -e.wl; f <= (w ? w.r : e.wr); f += 0.5) { at(s, f); if (W.blocked(_p.x, _p.y + 0.5, _p.z, 0.3, 1)) { if (a != null && f > mid) break; a = null; continue; } if (a == null) a = f; b = f; } if (a == null || b - a < 4.4) return false; var slim = b - a < 9.4, m = slim ? 1 : Math.min(5, Math.ceil((b - a - 4.2) / 6.7)), q = slim ? 1.7 : Math.min(6.7, (b - a - 4.2) / m);   // (a narrow roadway: one car along its side)
    plan = { e: e, s: s, a: a, b: b, g: g, m: m, q: q, i: 0, n: 0, t: 0, up: w ? w.rise(s) : 0, slim: slim }; return true;
  }
  // one car every quarter of a second, so that no single step has to make them all
  function shutting(dt) {
    var o = plan, e = o.e, i = o.i; if ((o.t -= dt) > 0) return; o.t = 0.25;
    if (i < o.m) { o.i++; R().at(e, o.s + (i % 2) * 1.2, o.g > 0 ? o.a + (i + 0.5) * o.q : o.b - (i + 0.5) * o.q, _p); _p.y += o.up; if (sees(_p)) return; var u = unit(i % 2 ? 'patrolsuv' : 'patrol', _p.x, _p.z, _p.yaw + (o.slim ? 0.04 * o.g : PI / 2 + 0.12 * o.g), _p.y); if (!u) return; u.role = 'block'; u.deck = e; u.out = true; o.n++; if (i < 2) getOut(u, 1); return; }
    plan = null; if (!o.n) return; if (X.level >= 4) { R().at(e, o.s + 9, o.g > 0 ? o.b - 2.3 : o.a + 2.3, _p); _p.y += o.up; strip(_p.x, _p.y, _p.z, _p.yaw); }
    R().at(e, o.s, 0, _p); say('{p} is closed at the Manhattan end.', { p: (R().cuts || []).filter(function (c) { return c.e === e; }).map(function (c) { return c.name; })[0] || place(_p) });
  }
  X.shut = shut;
  function strip(x, y, z, yaw) { if (!SPIKE) { SPIKE = { g: new T.BoxGeometry(4.6, 0.05, 0.35), m: new T.MeshStandardMaterial({ color: '#23262c', roughness: 0.5, metalness: 0.6 }), c: new T.ConeGeometry(0.03, 0.1, 5), w: new T.MeshStandardMaterial({ color: '#d9dde2', roughness: 0.3, metalness: 0.9 }) }; } var g = new T.Group(), b = new T.Mesh(SPIKE.g, SPIKE.m), im = new T.InstancedMesh(SPIKE.c, SPIKE.w, 40), m = new T.Matrix4(); for (var i = 0; i < 40; i++) im.setMatrixAt(i, m.makeTranslation(-2.2 + (i % 20) * 0.232, 0.07, i < 20 ? -0.08 : 0.08)); g.add(b, im); g.position.set(x, y + 0.03, z); g.rotation.y = yaw; RP.R.scene.add(g); strips.push({ g: g, x: x, z: z, yaw: yaw, t: 0 }); }
  function stepStrips(dt) { for (var i = strips.length - 1; i >= 0; i--) { var o = strips[i], V = RP.Vehicles.list; o.t += dt; var c = Math.cos(o.yaw), s = Math.sin(o.yaw); for (var j = 0; j < V.length; j++) { var v = V[j]; if (v.unit || v.rail || Math.abs(v.pos.x - o.x) + Math.abs(v.pos.z - o.z) > 8 || Math.abs(v.v) < 2) continue; for (var k = 0; k < 4; k++) { var wx = (k & 1 ? -1 : 1) * v.ty.track / 2, wz = (k < 2 ? 1 : -1) * v.ty.wb / 2, S = Math.sin(v.yaw), C = Math.cos(v.yaw), dx = v.pos.x + C * wx + S * wz - o.x, dz = v.pos.z - S * wx + C * wz - o.z; if (Math.abs(dx * c - dz * s) < 2.3 && Math.abs(dx * s + dz * c) < 0.4 && v.tyres[k]) { v.tyres[k] = 0; if (RP.Audio.mech) RP.Audio.mech('pop', v.pos); if (v === (P() && P().vehicle) && !(o.told > G.time)) { o.told = G.time + 3; RP.emit('callout', RP.t('Your tyres are gone')); } } } } if (o.t > 20 && dist(o, P().pos) > 120) { RP.R.scene.remove(o.g); strips.splice(i, 1); } } }

  // ------------------------------------------------------------------ the light from above (level 5)
  var heli = null;
  function fly(dt) {
    if (!heli) {
      if (X.level < (aloft(P().vehicle) ? 3 : 5) || G.time < heliT || easy) return; var K = RP.Cars, car = K && K.kinds.heli ? K.add('heli', '#14264a', 4100) : null; if (!car) { heliT = G.time + 5; return; }
      var beam = new T.Mesh(new T.ConeGeometry(1, 1, 28, 1, true), new T.MeshBasicMaterial({ color: '#dfe9ff', transparent: true, opacity: 0.05, side: T.DoubleSide, depthWrite: false, blending: T.AdditiveBlending, fog: false })); beam.geometry.translate(0, -0.5, 0); RP.R.scene.add(beam);
      K.person(car, 1); var q = P().pos, an = rnd(0, PI * 2); heli = X.heli = { car: car, beam: beam, x: q.x + Math.sin(an) * 260, z: q.z + Math.cos(an) * 260, y: Math.max(75, W.roofAt(q.x + Math.sin(an) * 260, q.z + Math.cos(an) * 260) + 16), a: an, sx: q.x, sz: q.z, vx: 0, vz: 0, yaw: an + PI, pitch: 0, roll: 0, turn: 0, out: false, t: 0 }; say('Air unit overhead.'); }
    var h = heli, p = P(), w = X.where || p.pos, tx, tz, up1 = aloft(p.vehicle), pv = p.vehicle, top = up1 ? 48 : 38, pull = up1 ? 15 : 9; h.t += dt; h.a += dt * 0.16; if (X.level < (up1 ? 3 : 4)) h.out = true; if (h.out) { tx = h.x + Math.sin(h.a) * 400; tz = h.z + 400; } else { tx = w.x + Math.sin(h.a) * 34; tz = w.z + Math.cos(h.a) * 34; if (up1 && X.seen) { var ps = Math.hypot(pv.vx, pv.vz); if (ps > 9) { tx = pv.pos.x + pv.vx * 2.6 - pv.vx / ps * 48; tz = pv.pos.z + pv.vz * 2.6 - pv.vz / ps * 48; } } } var ax = M.clamp((tx - h.x) * 0.35 - h.vx, -pull, pull), az = M.clamp((tz - h.z) * 0.35 - h.vz, -pull, pull), m = Math.hypot(h.vx, h.vz); h.vx += ax * dt; h.vz += az * dt; if (m > top) { h.vx *= top / m; h.vz *= top / m; } if (W.roofAt(h.x + h.vx * 0.25, h.z + h.vz * 0.25) > h.y - 3) { h.vx *= Math.max(0, 1 - 9 * dt); h.vz *= Math.max(0, 1 - 9 * dt); if (W.roofAt(h.x + h.vx * dt, h.z + h.vz * dt) > h.y - 1) h.vx = h.vz = 0; } h.x += h.vx * dt; h.z += h.vz * dt; if ((h.fT = (h.fT || 0) - dt) < 0) { h.fT = 0.25; h.roof = 0; for (var fi = 0; fi < 9; fi++) h.roof = Math.max(h.roof, W.roofAt(h.x + h.vx * fi * 0.4, h.z + h.vz * fi * 0.4)); }   // (over the roofs in its way, not through them)
    var hy = Math.max(up1 && !h.out ? pv.pos.y + 9 : 62, (h.roof || 0) + 14) + Math.sin(h.t * 0.5) * 3; h.y += M.clamp((hy - h.y) * 1.1, -9, up1 ? 16 : 13) * dt;
    if (h.out && Math.hypot(h.x - p.pos.x, h.z - p.pos.z) > 330) { grounded(); return; }
    // the light swings after you, a second behind; hidden from above (a roof, a bridge, trees) it goes round the place it lost you
    var c = p.vehicle ? p.vehicle.pos : p.pos, up = W.los(h.x, h.y - 2, h.z, c.x, c.y + 1.7, c.z); h.sees = up && !h.out && (up1 ? Math.hypot(h.x - c.x, h.y - c.y, h.z - c.z) < 190 : Math.hypot(h.sx - c.x, h.sz - c.z) < 9); h.sy = M.damp(h.sy || 0, up1 && h.sees ? c.y + 1 : 0, 2, dt); var gx = up && (X.seen || h.sees) ? c.x : w.x + Math.sin(h.t * 0.7) * Math.min(38, w.r || 38) * 0.6, gz = up && (X.seen || h.sees) ? c.z : w.z + Math.cos(h.t * 0.53) * Math.min(38, w.r || 38) * 0.6; h.sx = M.damp(h.sx, gx, up1 ? 5 : 1.5, dt); h.sz = M.damp(h.sz, gz, up1 ? 5 : 1.5, dt); if (h.sees && (fits(12) > 0 || X.seen)) { X.air = G.time; }
  }
  var heliT = 0;
  function grounded() { if (!heli) return; RP.Cars.free(heli.car); RP.R.scene.remove(heli.beam); heli.beam.geometry.dispose(); heli.beam.material.dispose(); heli = X.heli = null; heliT = G.time + 25; }
  function flyFrame(dt) {
    var h = heli, K = RP.Cars; if (!h) return; h.yaw = M.dampAngle(h.yaw, Math.atan2(h.sx - h.x, h.sz - h.z), 1.4, dt); var s = Math.sin(h.yaw), c = Math.cos(h.yaw); h.pitch = M.damp(h.pitch, M.clamp((h.vx * s + h.vz * c) * 0.012, -0.25, 0.25), 3, dt); h.roll = M.damp(h.roll, M.clamp(-(h.vx * c - h.vz * s) * 0.012, -0.25, 0.25), 3, dt); h.turn = (h.turn + dt * 38) % 628.32;
    var e = RP.R.camera.position, bl = h.t * 1.1 % 1 < 0.12 ? 1 : 0; K.lod(h.car, Math.min(3, K.lodAt(Math.hypot(h.x - e.x, h.y - e.y, h.z - e.z), h.car.lvl))); K.wheels(h.car, 0, h.turn); K.put(h.car, h.x, h.y, h.z, h.yaw, h.pitch, h.roll); K.lamps(h.car, { head: 1, red: bl, blue: 1 - bl });
    var L = Math.hypot(h.x - h.sx, h.y - (h.sy || 0), h.z - h.sz), b = h.beam, nt = RP.night || 0; b.visible = nt > 0.15; b.position.set(h.x, h.y - 1, h.z); b.scale.set(6, L, 6); b.quaternion.setFromUnitVectors(_z.set(0, -1, 0), _w.set(h.sx - h.x, (h.sy || 0) - h.y, h.sz - h.z).normalize()); b.material.opacity = 0.05 * nt; if (RP.Night && RP.Night.spot) RP.Night.spot(h.sx, 4 + (h.sy || 0), h.sz, 9, 5 * nt, 5.4 * nt, 6.4 * nt); }

  // in the air, or on the water: no way there for a car
  function aloft(v) { return !!v && !!v.ty.air && v.pos.y > 14; }
  function afloat(v) { return !!v && !!v.ty.water; }

  // ------------------------------------------------------------------ do they see you?
  function look(o, x, y, z, yaw, r, cone, dt) {
    var p = P(), c = p.vehicle ? p.vehicle.pos : p.pos, dx = c.x - x, dz = c.z - z, d = aloft(p.vehicle) ? Math.hypot(dx, dz, c.y - y) : Math.hypot(dx, dz), hid = !p.vehicle && (p.crouch || p.stealth); if (RP.night > 0.4) r *= 0.72; if (hid) r *= 0.6; if (RP.Weather && RP.Weather.wet > 0.5) r *= 0.85; o.sees = false;
    var front = (dx * Math.sin(yaw) + dz * Math.cos(yaw)) / (d || 1); if (d < r && (front > cone || d < 4 || X.level > 0 && G.time - (o.saw || -99) < 3 && d < 40) && eyes(x, y, z, d)) { var f = fits(d); if (f > 0) { o.spot = Math.min(1.2, o.spot + dt * f * (d < 10 ? 6 : d < 25 ? 2.6 : 1.3) * (X.seen ? 3 : 1)); if (o.spot >= 1) { o.sees = true; o.saw = G.time; o.dNow = d; } return; } } o.spot = Math.max(0, o.spot - dt * 0.5);
  }
  function watch(dt) {
    var p = P(), any = false, i, best = 1e9; if (!p || !p.alive) { X.seen = false; return; }
    for (i = 0; i < X.cops.length; i++) { var c = X.cops[i]; if (c.hp <= 0 || c.state === 'down' || c.state === 'leave') { c.sees = false; continue; } if ((c.think -= dt) < 0) { c.think = 0.2; look(c, c.pos.x, c.pos.y + 1.62, c.pos.z, c.yaw + (c.sees ? 0 : Math.sin(c.t * 1.2 + c.id) * 0.9), A.sight, 0.35, 0.2); } if (c.sees) { any = true; best = Math.min(best, c.dNow); } }
    for (i = 0; i < X.units.length; i++) { var u = X.units[i]; if (u.out || u.role === 'leave') { u.sees = false; continue; } if ((u.think -= dt) < 0) { u.think = 0.2; look(u, u.v.pos.x, u.v.pos.y + u.v.ty.h + 0.15, u.v.pos.z, u.v.yaw, A.carSight * (P().vehicle ? X.seen ? 1.7 : K.car && X.level > 2 ? 1.4 : 1 : 1), 0.25, 0.2); } if (u.sees) { any = true; best = Math.min(best, u.dNow); } }
    for (i = 0; i < craft.length; i++) { var b = craft[i]; if (b.leave) { b.sees = false; continue; } if ((b.think -= dt) < 0) { b.think = 0.2; look(b, b.v.pos.x, b.v.pos.y + 2, b.v.pos.z, b.v.yaw, afloat(p.vehicle) ? 230 : 70, -1.01, 0.2); } if (b.sees) { any = true; best = Math.min(best, b.dNow); } }
    if (heli && G.time - (X.air || -9) < 0.3 && X.level) any = true; var was = X.seen; X.seen = any && X.level > 0; if (X.seen) { at(p.pos.x, p.pos.z); if (best < 1e8 && (seenT += dt) > 0.6) { seenT = 0; learn(best, true); } if (!was && G.time - toldT > 12) { toldT = G.time; say('I see them. {p}.', { p: place(p.pos) }); } }
  }
  var seenT = 0, toldT = -99;

  // ------------------------------------------------------------------ on the river: patrol boats, from level 2, one more from level 4
  // They come round the bend, never out of nothing; lie alongside when you stop (then you are caught) and shoulder you when you run. Ashore you are rid of them
  var craft = X.craft = [], craftT = 0, LOOK = [0, 0.35, -0.35, 0.75, -0.75, 1.2, -1.2, 1.8, -1.8, 2.5, -2.5];
  function wet(x, z) { return !RP.Sea.land(x, z) && RP.Boats.limit(x, z) < -45; }
  function reach(x, z, a, n) { var s = Math.sin(a), c = Math.cos(a), i; for (i = 6; i <= n; i += 7) if (!wet(x + s * i, z + c * i)) return i - 7; return n; }
  function ps0(q) { return q ? Math.hypot(q.vx, q.vz) : 0; }
  function sunk(b, keep) { var i = craft.indexOf(b); if (i >= 0) craft.splice(i, 1); var v = b.v; [b.bar, b.post].forEach(function (o) { RP.R.scene.remove(o); o.geometry.dispose(); o.material.dispose(); }); if (v.driver === b.man) v.driver = null; b.man.alive = false; b.man.actor.dispose(); v.siren = 0; v.unit = false; if (keep || v.driver) { v.keep = false; if (v.dead) v.ctl = null; v.left = true; v.ai = false; if (!v.driver) v.ctl = null; } else RP.Vehicles.remove(v); }
  function launch() {
    var pv = P().vehicle, p = (pv || P()).pos, k, run = !!pv && Math.hypot(pv.vx, pv.vz) > 8; for (k = 0; k < 12; k++) {   // (you run: from ahead)
      var a = run && k < 8 ? Math.atan2(pv.vx, pv.vz) + rnd(-1, 1) : rnd(0, PI * 2), d = rnd(150, 240), x = p.x + Math.sin(a) * d, z = p.z + Math.cos(a) * d; if (!wet(x, z) || !wet(x + 14, z) || !wet(x - 14, z) || !wet(x, z + 14) || !wet(x, z - 14) || reach(x, z, a + PI, d - 12) < d - 20 || d < 200 && RP.Traffic.sees(x, 2, z) || RP.Vehicles.list.some(function (o) { return dist(o.pos, { x: x, z: z }) < 14; })) continue;
      var v = RP.Vehicles.spawn('speedboat', x, z, a + PI, '#14264a'); if (!v) return false; v.keep = v.ai = v.unit = true; v.ctl = { throttle: 1, brake: 0, steer: 0, hand: 0 }; v.vx = -Math.sin(a) * 12; v.vz = -Math.cos(a) * 12; v.siren = 'wail';
      // an officer at the wheel, a post behind the seat and the lamp on it (v.g itself is never drawn: js/cars.js draws the hulls)
      var act = RP.Chars.spawn('patrol'); RP.R.scene.add(act.root); act.playFull('sitIdle', { fade: 0, loop: true, hold: true }); var man = v.driver = { state: 'drive', alive: true, actor: act, vehicle: v, pos: v.pos, radius: 0.3, takeDamage: function () {} };
      var bar = new T.Mesh(new T.BoxGeometry(0.95, 0.13, 0.17), new T.MeshBasicMaterial({ color: '#ff2020' })), post = new T.Mesh(new T.BoxGeometry(0.07, 1.5, 0.07), new T.MeshStandardMaterial({ color: '#d8dade', roughness: 0.4 })); RP.R.scene.add(bar); RP.R.scene.add(post); craft.push({ v: v, man: man, post: post, bar: bar, t: 0, think: 0, spot: 0, sees: false, side: craft.length ? -1 : 1, mood: rnd(3, 6), back: 0, stuck: 0, off: 0 }); if (craft.length === 1) say('Harbor unit on the water.'); return true;
    } return false;
  }
  var swamT = 0; function swims(p) { return p.state === 'swim' && !p.vehicle; }
  function harbor(dt) {
    // somebody swimming: they come for you too, but only after ten seconds in the water, slowly, and they lose you once you are ashore
    var p = P(), q = p.vehicle, on = afloat(q), sw = swims(p), i; swamT = sw ? swamT + dt : 0; if (X.level > 1 && (on || swamT > 10) && !easy && craft.length < (X.level > 3 && !RP.touch && qn() !== 'low' ? 2 : 1) && (craftT -= dt) < 0) craftT = launch() ? rnd(9, 14) : 0.6;
    for (i = craft.length - 1; i >= 0; i--) {
      var b = craft[i], v = b.v, c = v.ctl, x = v.pos.x, z = v.pos.z, d = dist(v.pos, p.pos), a, want, k, sp = v.v; b.t += dt; if (v.dead || v.driver !== b.man || !c) { sunk(b, true); continue; } var seen = RP.Traffic.sees(x, 2, z); if (d > 270 && (!seen || d > 420) || b.leave && d > 150 && !seen) { if (!b.leave) craftT = Math.max(craftT, 40); sunk(b); continue; }   // (shaken off: no other comes round the next bend at once)
      b.bar.material.color.set(G.time * 2.4 % 1 < 0.5 ? '#ff2020' : '#2050ff'); b.bar.visible = !b.leave; b.off = on || sw ? 0 : b.off + dt; if (!on && b.off > 40 && !b.leave) { b.leave = true; v.siren = 0; }
      if (X.seen && on && d < 130) b.met = (b.met || 0) + dt; var hail = on && ps0(q) > 6 && (b.met || 0) < 20 && !b.leave;
      if (b.leave) {   // the longest open water, rather away from you
        if (b.exit == null || (b.exitT -= dt) < 0) { b.exitT = 3; var away = Math.atan2(x - p.pos.x, z - p.pos.z), top = -1e9; for (k = 0; k < 16; k++) { var h = k * PI / 8, sc = reach(x, z, h, 420) + Math.cos(h - away) * 130 + (b.exit != null ? Math.cos(h - b.exit) * 60 : 0); if (sc > top) { top = sc; var ex = h; } } b.exit = ex; }
        a = b.exit; want = 21;
      }
      else {
        var w = X.seen || !X.where ? p.pos : X.where, vx = on && X.seen ? q.vx : 0, vz = on && X.seen ? q.vz : 0, ps = Math.hypot(vx, vz), ld = Math.min(3, d / 24), tx = w.x + vx * ld, tz = w.z + vz * ld; b.mood -= dt; if (b.mood < -1.6) b.mood = rnd(4, 7);
        if (on && d < 38) { var s = Math.sin(q.yaw), e = Math.cos(q.yaw), l = (b.mood < 0 && ps > 5 ? 2.2 : 4.6) * b.side, f = ps > 5 ? 9 : 0; tx = q.pos.x + e * l + s * f; tz = q.pos.z - s * l + e * f; want = M.clamp(ps + ((tx - x) * Math.sin(v.yaw) + (tz - z) * Math.cos(v.yaw)) * 0.45, 0, 24); if (ps < 3.5) { tx = q.pos.x; tz = q.pos.z; want = d < 7.5 ? 0 : M.clamp((d - 5) * 0.35, 1.8, 9); } }
        else want = sw && X.seen ? (d < 5 ? 0 : M.clamp((d - 4) * 0.35, 1.8, 17)) : !on ? (dist(v.pos, w) > 60 ? 15 : 4) : !X.seen && b.met > 5 ? (dist(v.pos, w) > 70 ? 17 : 7) : (b.met || 0) < 20 ? 28 : X.level > 3 ? 23.5 : 21.2;   // (once they have hailed you they do a little less than your boat can: flat out and straight on you leave them behind, a zigzag or a stop and they have you; (no sight of you: they look round where you were last seen, slowly)
        // you come towards it: it goes about in good time and lets you draw level, instead of tearing past
        var fw = ps > 8 ? ((x - p.pos.x) * vx + (z - p.pos.z) * vz) / ps : 0; if (fw > 22 && d < 190) { tx = p.pos.x + vx / ps * (fw + 30) + vz / ps * 5 * b.side; tz = p.pos.z + vz / ps * (fw + 30) - vx / ps * 5 * b.side; want = fw > 70 ? 10 : ps * 0.8; }
        if (hail && X.seen && d < 75) { want = Math.min(want, M.clamp(ps + (d - 60) * 0.3, 0, 28)); if (d < 38) { tx = p.pos.x; tz = p.pos.z; } }   // the first twenty seconds they stay sixty metres off and hail you: your start
        a = Math.atan2(tx - x, tz - z);
      }
      if ((b.eye = (b.eye || 0) - dt) < 0) { b.eye = 0.2; b.dev = 0; var far = Math.max(16, Math.abs(sp) * 2.2), got = -1; if (d > 14 || b.leave) for (k = 0; k < LOOK.length; k++) { var n = reach(x, z, a + LOOK[k], Math.min(far, Math.max(14, b.leave ? far : d - 4))); if (n > got + 0.5) { got = n; b.dev = LOOK[k]; } if (n >= Math.min(far, Math.max(14, b.leave ? far : d - 4))) break; } if (got >= 0 && got < 12) b.slow = true; else b.slow = false; }
      a = M.wrap(a + (b.dev || 0) - v.yaw); if (b.slow) want = Math.min(want, 5); if (Math.abs(a) > 1.2) want = Math.min(want, 9); b.stuck = want > 3 && Math.abs(sp) < 0.8 ? b.stuck + dt : Math.max(0, b.stuck - dt); if (b.stuck > 2.5) { b.stuck = 0; b.back = 2.4; } b.back -= dt;
      c.steer = M.clamp(a * 1.7 - v.w * 0.5, -1, 1) * (b.back > 0 ? -1 : 1); c.throttle = b.back > 0 ? 0 : M.clamp((want - sp) * 0.45, 0, 1); c.brake = b.back > 0 ? 1 : M.clamp((sp - want - 1) * 0.35, 0, 1); c.hand = 0;
      if (want > 20 && d > 24 && sp > 12 && sp < want && !b.slow && Math.abs(a) < 0.5) { v.vx += Math.sin(v.yaw) * 2.6 * dt; v.vz += Math.cos(v.yaw) * 2.6 * dt; }   // (a bigger engine than yours)
    }
  }

  // ------------------------------------------------------------------ arrested
  var STATIONS = [[-260, 960], [560, 620], [900, -1300], [-560, -1500], [-260, 2980], [880, 2860], [1150, 4700], [900, 5700], [400, -4200]], hold = 0;
  // how far somebody is from the doors: beside the middle of a car, but a long truck's are up at its cab
  function atDoor(v, q) { var s = Math.sin(v.yaw), c = Math.cos(v.yaw), dx = q.x - v.pos.x, dz = q.z - v.pos.z, f = dx * s + dz * c, o = dx * c - dz * s, cab = Math.max(0, v.ty.len / 2 - 2); return Math.hypot(o, f - Math.max(0, Math.min(cab, f))); }
  function arrest(dt) {
    var p = P(), v = p.vehicle, close = false; if (!X.level || !p.alive || G.over || busy) { hold = 0; return; } var still = v ? Math.abs(v.v) < 1.2 || afloat(v) && Math.abs(v.v) < 5 && !(v.ctl && Math.abs(v.ctl.throttle || 0) + (v.ctl.brake || 0) > 0.1) : (p.speed || 0) < 1.6 || p.state === 'ragdoll' || p.state === 'getup'; for (var i = 0; i < X.cops.length; i++) { var c = X.cops[i]; if (c.hp > 0 && c.state === 'chase' && !(c.hold > 0) && !c.lad && c.sees && !c.aim && (v ? atDoor(v, c.pos) < v.ty.wid / 2 + 1.7 : dist(c.pos, p.pos) < 1.75) && Math.abs(c.pos.y - p.pos.y) < 1.4) close = true; } for (i = 0; i < craft.length; i++) { var b = craft[i]; if (afloat(v) && b.sees && !b.leave && dist(b.v.pos, v.pos) < 9) close = true; }
    if (swims(p)) {   // in the water they reach down and haul you in, whether you kick or not; ashore, or out of their sight, they can't
      for (i = 0, close = false; i < craft.length; i++) if (craft[i].sees && !craft[i].leave && dist(craft[i].v.pos, p.pos) < 6.5) close = true;
      if (close && !p.locked) { if (hold === 0) RP.emit('callout', RP.t('Get ashore, or they’ll haul you in!')); hold += dt; if (hold > A.haul) bust(); } else hold = Math.max(0, hold - dt); return;
    }
    if (close && still && !(p.melee && !p.melee.done) && !p.locked) { if (hold === 0) RP.emit('callout', RP.t(v ? 'Drive, or they’ve got you!' : 'Move, or they’ve got you!')); var c1 = v && v.ctl; hold += dt * (c1 && Math.abs(c1.throttle || 0) > 0.3 ? 0.35 : 1); if (hold > (v ? A.door : A.arrest)) bust(); } else hold = Math.max(0, hold - dt * (v ? 3 : 1.5));   // (a door takes longer than a sleeve, and far longer while you are on the pedals: a wall in the way is no arrest yet)
  }
  var busy = false;
  X.nab = function () { if (busy) return true; if (X.level && !busy && !X.off) { bust(); return true; } return false; };   // (js/shore.js: fished out of the river while they are after you)
  function bust() {
    var p = P(); hold = 0; busy = true; if (p.vehicle && !afloat(p.vehicle)) RP.Vehicles.exit(p); p.locked = true; p.speed = 0; if (p.actor) p.actor.setIdle('cower'); RP.emit('sub', RP.t('Officer: ') + RP.t('That’s it. You’re coming with us.'), 2.5); RP.emit('busted');
    if (RP.Run.cur) { RP.after(1.4, function () { busy = false; if (P()) P().locked = false; over(true); if (RP.Run.cur) RP.Run.fail('You were arrested'); }); return; }
    RP.after(1.8, function () {
      var q = P(); if (!q) { busy = false; return; } if (q.vehicle) RP.Vehicles.exit(q); var b = null, bd = 1e9; STATIONS.forEach(function (s) { var d = Math.hypot(s[0] - q.pos.x, s[1] - q.pos.z); if (d < bd) { bd = d; b = s; } }); var s = R().snap(b[0], b[1]) || { x: b[0], z: b[1], yaw: 0 }, o = {}, fine = Math.min(1500, Math.round(RP.Cash.n * 0.15 / 10) * 10); if (s.e) R().at(s.e, s.s, s.e.wr + 1.6, o); else o = s; over(true); q.locked = false;
      var y = RP.part('you', {}); y.kit = { cur: q.cur, inv: {} }; for (var k in q.inv) y.kit.inv[k] = [q.inv[k].mag, q.inv[k].reserve, q.inv[k].mods || 0]; y.armour = 0; if (RP.Clock) RP.Clock.set(RP.Clock.h + 6);
      RP.Game.go({ x: o.x, z: o.z, y: o.y, yaw: o.yaw }, { fresh: true, then: function (q) { busy = false; RP.Game.putDown(q, s); if (fine) RP.Cash.add(-fine, 'fine'); RP.HUD.card('Arrested', 'They let you out in the end', fine ? RP.t('The fine was ${n}', { n: fine }) : '', 5); } });
    });
  }

  // ------------------------------------------------------------------ every step
  var chipT = 0;
  // they know the car, and you race it past people: one of them says where it went. Go gently, and nobody looks twice
  var tipT = 5;
  // (at level 3 and up the whole city looks out for it: driving calmly, off the busy streets, or another car is what helps)
  function tips(dt) {
    var v = P().vehicle, big = X.level > 2, sp = v ? Math.hypot(v.vx, v.vz) : 0; if ((tipT -= dt) > 0) return; tipT = 0.5; if (X.level < 2 || easy || !v || sp < (big ? 7.5 : 11.5) || !sameCar(v) || !RP.Peds) return; var by = null; RP.Peds.near(v.pos.x, v.pos.z, big ? 32 : 26, function (m) { if (!by && !m.down && W.los(m.pos.x, m.pos.y + 1.6, m.pos.z, v.pos.x, v.pos.y + 1.2, v.pos.z)) by = m; }); if (!by) return;
    tipT = big ? rnd(5, 7) : rnd(7, 10); var h = X.hid; at(v.pos.x, v.pos.z); X.hid = Math.min(h, X.need * 0.3); X.tipped = (X.tipped || 0) + 1; say(sp > 11.5 ? 'Caller says it went past {p}, going fast.' : 'Caller just saw it at {p}.', { p: place(v.pos) });
  }
  function run(dt) {
    var p = P(); if (!p) return; pathN = 0; routeN = 0; if (X.off) { if (X.level) over(true); return; } if (calls.length) stepCalls(dt); if (strips.length) stepStrips(dt); if (!X.level && !X.cops.length && !X.units.length && !heli && !craft.length) { return; }
    if (X.level) {
      watch(dt); var w = X.where; if (!X.seen) { X.hid += dt * (dist(p.pos, w) > w.r ? 1.35 : 0.8); } else X.hid = 0; w.r = Math.min(A.ring[X.level] * (easy ? 0.75 : 1), 34 + (G.time - w.t) * 5.5); if (blind > 0 && !K.car && !K.clothes && !K.face && !X.seen) { blind -= dt; if (blind <= 0) X.hid = 1e9; } if (X.hid > X.need && !busy) { over(); }
      if (X.level && p.alive) { var n = A.units[RP.touch ? 'low' : qn()] || A.units.medium, most = Math.max(1, n[X.level] - (easy ? 1 : 0)), have = 0; for (var i = 0; i < X.units.length; i++) if (X.units[i].role !== 'block') have++; if ((sendT -= dt) < 0) { sendT = have < most ? (send() ? rnd(A.next[0], A.next[1]) : 0.7) : 2; } if (X.level >= 3 && !easy && X.seen && (blockT -= dt) < 0) blockT = block() ? rnd(26, 40) : 3; if (plan) shutting(dt); else if (X.level >= 2 && !easy && (shutT -= dt) < 0) { shutT = 2; shut(); } }
      if (!X.seen) tips(dt);
      arrest(dt); if (p.vehicle && X.seen && Math.abs(p.vehicle.v) > 12) X.wild = G.time;
    }
    for (i = X.cops.length - 1; i >= 0; i--) { var c = X.cops[i]; if (RP.Escape && RP.Escape.cop(c, p, dt, UP)) continue; if (c.back && X.level && (p.vehicle || !X.seen) && c.u && c.u.v && c.state === 'chase') { var v = c.u.v, s = c.side || 1; walk(c, v.pos.x + Math.cos(v.yaw) * (v.ty.wid / 2 + 0.5) * s, v.pos.z - Math.sin(v.yaw) * (v.ty.wid / 2 + 0.5) * s, A.run, dt); c.aim = false; if (p.vehicle ? dist(v.pos, p.pos) < 18 : X.seen) c.back = false; else if (dist(c.pos, v.pos) < v.ty.wid / 2 + 0.9) gone(c); } else { c.back = false; stepCop(c, dt); if (!c.gone && !c.u && c.state === 'chase' && X.level && dist(c.pos, p.pos) > 150 && !sees(c.pos)) gone(c); } }
    for (i = X.units.length - 1; i >= 0; i--) if (X.units[i]) stepUnit(X.units[i], dt); if (heli || X.level > 4 || X.level > 2 && aloft(p.vehicle)) fly(dt); if (craft.length || X.level > 1 && (afloat(p.vehicle) || swims(p))) harbor(dt); else swamT = 0; if ((chipT -= dt) < 0) { chipT = 0.5; list(); }
  }
  // up a fire escape after you, and over the roofs: js/escape.js (Action)
  var UP = { walk: walk, draw: draw, shoot: shoot, armed: armed, say: function (s, pos) { say(s, { p: place(pos) }); } };
  function frame(dt, on) {
    for (var i = 0; i < X.cops.length; i++) { var c = X.cops[i], a = c.actor; if (RP.Rag.atRest(a)) continue; if (!a.rag) { a.root.position.copy(c.rpos || c.pos); a.root.rotation.y = c.ryaw != null ? c.ryaw : c.yaw; } if (c.state === 'down' || c.state === 'up') { a.update(dt); continue; } if (c.lad) { a.setUpper(null, 0.2); a.setIdle(null); a.drive({ speed: 0, dir: 0, strafe: 0, ready: 0, stealth: 0, sprint: 0, turnRate: 0 }); a.setAim(0.25, 0); a.weaponAim = 0; a.update(dt); RP.Escape.pose(c, a); continue; } a.setUpper(c.gun ? c.aim ? 'aimPistol' : 'holdPistol' : null, 0.2); a.setIdle(null); a.drive({ speed: c.speed, dir: M.wrap(c.my - c.yaw), strafe: c.aim ? 1 : 0, ready: c.aim ? 1 : 0, stealth: 0, sprint: c.speed > 4.4 && !c.aim ? 1 : 0, turnRate: 0, goal: c.want || 0 }); if (c.aim && P()) { var e = a.chest(_z), t = P().pos, py = Math.atan2(t.y + 1.2 - e.y, Math.hypot(t.x - e.x, t.z - e.z)); a.setAim(py, 0); a.weaponAim = 1; a.weaponPitch = py; } else { a.setAim(0, 0); a.weaponAim = 0; a.weaponPitch = 0; } a.update(dt); }
    flyFrame(dt);
    for (i = 0; i < craft.length; i++) { var b = craft[i], g = b.v.g, se = b.v.ty.seat, near = Math.hypot(b.v.pos.x - RP.R.camera.position.x, b.v.pos.z - RP.R.camera.position.z) < 130; b.man.actor.root.visible = b.post.visible = near; g.updateMatrixWorld(true); b.post.position.set(0, se[1] + 0.75, se[2] - 0.75).applyMatrix4(g.matrixWorld); b.bar.position.set(0, se[1] + 1.55, se[2] - 0.75).applyMatrix4(g.matrixWorld); b.post.quaternion.copy(g.quaternion); b.bar.quaternion.copy(g.quaternion); if (near) { var m = b.man.actor; m.drive({ speed: 0, dir: 0, strafe: 0, stealth: 0, sprint: 0, turnRate: 0, accel: 0 }); m.update(dt); RP.Vehicles.pose(b.man); } }
  }
  RP.sys.add('police', { order: 50, start: function () { last = {}; tipT = 5; X.shot = X.wild = X.air = toldT = -99; busy = false; hintT = -99; heliT = 0; },
    clear: function () { over(true); while (X.cops.length) gone(X.cops[X.cops.length - 1]); while (X.units.length) dropUnit(X.units[0]); strips.forEach(function (o) { RP.R.scene.remove(o.g); }); strips.length = 0; grounded(); while (craft.length) sunk(craft[0]); X.off = false; }, step: run, frame: function (dt, sdt, on) { frame(on === false ? 0 : sdt == null ? dt : sdt, on); } });
  X.send = send; X.block = block; X.strip = strip; X.officer = officer; X.calls = calls; X.bust = bust;
})();
