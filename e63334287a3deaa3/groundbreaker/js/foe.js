/*
 * The Tally (GB.Foe): what comes to collect. Black, polite and faceless, with the running total chalked on them.
 *
 *   GB.Foe('collector', { x, y, z, yaw, hp, polite })    tall, patient; flies upright. Lays a hand on you and you go through a building
 *   GB.Foe('clerk', {...})                               thinner, quicker, comes in threes; marks you from a distance
 *   GB.Foe('assessor', {...})                            the size of a lorry's height; the blow with both arms breaks streets
 *   GB.Foe('stray', {...})                               a counting bead the size of a football: watches, adds up, tells
 *
 * All but the strays are plates worn by the same skeleton people have (one skinned mesh, every plate fixed to one bone), so they use the same
 * poses and moves. State: idle · come · wind · hit · flung (through whatever is in the way) · floor · stag (can be picked up) · gone.
 */
(function () {
  'use strict';
  var T = THREE, M = GB.M, G = GB.G, W = GB.W, F = GB.FX, C = GB.Combat, V3 = T.Vector3, Q4 = T.Quaternion, UP = new V3(0, 1, 0), AX = new V3(1, 0, 0), v0 = new V3(), v1 = new V3(), v2 = new V3(), q0 = new Q4(), q1 = new Q4();
  var A = function () { return GB.Audio || { at: function () {}, play: function () {} }; };

  // ------------------------------------------------------------------ plates on bones
  var BLK = [.022, .020, .034], BLK2 = [.045, .042, .062], CHK = [.92, .90, .84], BRS = [.55, .36, .10], bonesAt = {};
  function rest(kind) { // where every bone is when the skeleton stands as it was made
    if (bonesAt[kind]) return bonesAt[kind]; var c = T.SkeletonUtils.clone(GB.Chars.template(kind)), o = { p: {}, inv: {} }; c.position.set(0, 0, 0); c.updateMatrixWorld(true); c.traverse(function (b) { if (b.isBone) { o.p[b.name] = b.getWorldPosition(new V3()); o.inv[b.name] = b.matrixWorld.clone().invert(); } }); return bonesAt[kind] = o;
  }
  var pmat = null; function mat() { return pmat || (pmat = GB.Ink.wrap(new T.MeshLambertMaterial({ vertexColors: true }), { local: true, stroke: 20, key: 'plate' })); }
  // their shader, made while the chapter loads: once as a stray wears it, once as plates on bones do; and the people: their hair, whose shadow is cut to its shape and is only drawn near by, and their bodies
  function onBone(g, mt) { var n = g.attributes.position.count, w = new Float32Array(n * 4), b = new T.Bone(); for (var i = 0; i < n; i++) w[i * 4] = 1; g.setAttribute('skinIndex', new T.BufferAttribute(new Uint16Array(n * 4), 4)); g.setAttribute('skinWeight', new T.BufferAttribute(w, 4)); var m = new T.SkinnedMesh(g, mt); m.add(b); m.bind(new T.Skeleton([b])); m.receiveShadow = true; return m; }
  function box() { return GB.Bits.geo([[new T.BoxGeometry(1, 1, 1), new T.Matrix4(), BLK]]); }
  // All bodies share one shadow material, and three.js only asks for another shader when a skinned thing follows one that isn't: so the painted body and the plates each come after a plain box
  function pic() { return { map: new T.CanvasTexture(document.createElement('canvas')) }; } function plain() { return new T.Mesh(box(), mat()); }
  GB.R.early.push(plain, function () { var g = new T.PlaneGeometry(1, 1); g.setAttribute('_mat', new T.BufferAttribute(new Float32Array(16), 4)); return onBone(g, GB.Ink.person(pic())); }, plain, function () { return onBone(box(), mat()); }, function () { return onBone(new T.PlaneGeometry(1, 1), GB.Ink.person(pic(), true)); });
  // list: { b: bone, to: other end (bone) or null, s: [w, h, d], o: offset, r: euler, c: colour, tp: taper at the top, marks: n (tally marks on its front) }
  // key: what it is. The same plates on the same body are cut once and shared from then on (a new round of foes used to cut its own, and stutter)
  var cut = {}; GB.wear = function (actor, list, keep, key) {
    var R = rest(actor.body), geos = [], idx = [], names = [], have = cut[key += '/' + actor.body]; if (!keep) { actor.model.traverse(function (o) { if (o.isMesh) o.visible = false; }); actor.meshes.forEach(function (m) { m.userData.lods = [0, 0, 0]; }); }
    if (have) return dress(actor, have, R);
    function put(g, m, c, bi) { geos.push([g, m, c]); idx.push(bi); }
    list().forEach(function (d) {
      var bi = names.indexOf(d.b); if (bi < 0) { bi = names.length; names.push(d.b); } var a = R.p[d.b], b = d.to ? R.p[d.to] : null, m = new T.Matrix4(), q = new Q4(), mid = a.clone(), len = d.s[1]; if (b) { var v = b.clone().sub(a); len = v.length() * (d.k || 1); mid.addScaledVector(v, .5); q.setFromUnitVectors(UP, v.normalize().negate()); } if (d.r) q.multiply(new Q4().setFromEuler(new T.Euler(d.r[0], d.r[1], d.r[2]))); if (d.o) mid.add(new V3(d.o[0], d.o[1], d.o[2])); m.compose(mid, q, new V3(1, 1, 1));
      var g = d.shape ? d.shape(d.s) : new T.BoxGeometry(d.s[0], len, d.s[2]); if (d.tp) { var p = g.attributes.position; for (var i = 0; i < p.count; i++) if (p.getY(i) > 0) { p.setX(i, p.getX(i) * d.tp); p.setZ(i, p.getZ(i) * d.tp); } g.computeVertexNormals(); } put(g, m, d.c || BLK, bi);
      if (d.marks) for (var n = 0; n < d.marks; n++) { var gr = Math.floor(n / 5), k = n % 5, cols = d.marks > 5 ? 2 : 1, cw = d.s[0] * (cols > 1 ? .24 : .42), x = (cols > 1 ? -d.s[0] * .39 + (gr % 2) * d.s[0] * .46 : -d.s[0] * .32) + k * cw * .42, y = len * (.30 - Math.floor(gr / cols) * .27), z = d.s[2] / 2 + .012; put(new T.BoxGeometry(d.s[0] * (cols > 1 ? .042 : .07), len * (k === 4 ? .27 : .2), .012), k === 4 ? m.clone().multiply(GB.Bits.at(x - cw * 1.05, y, z, 0, 0, 1.1)) : m.clone().multiply(GB.Bits.at(x, y, z, 0, 0, (Math.sin(n * 7.1) * .06))), CHK, bi); }
    });
    var P = [], N = [], K = [], SI = [], SW = []; geos.forEach(function (e, i) { var g = GB.Bits.geo([e]), n = g.attributes.position.count; P.push.apply(P, g.attributes.position.array); N.push.apply(N, g.attributes.normal.array); K.push.apply(K, g.attributes.color.array); for (var j = 0; j < n; j++) { SI.push(idx[i], 0, 0, 0); SW.push(1, 0, 0, 0); } });
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); geo.setAttribute('color', new T.Float32BufferAttribute(K, 3)); geo.setAttribute('skinIndex', new T.Uint16BufferAttribute(SI, 4)); geo.setAttribute('skinWeight', new T.Float32BufferAttribute(SW, 4));
    return dress(actor, cut[key] = { geo: geo, names: names }, R);
  };
  function dress(actor, c, R) {
    var ms = new T.SkinnedMesh(c.geo, mat()); ms.bind(new T.Skeleton(c.names.map(function (n) { return actor.bones[n]; }), c.names.map(function (n) { return R.inv[n]; })), new T.Matrix4()); ms.castShadow = ms.receiveShadow = true; ms.frustumCulled = false; ms.name = 'plates'; actor.root.add(ms); actor.plates = ms; return ms;
  }
  // Marisol's hair: silver, combed back hard, one long plait down the middle of the coat
  var SIL = [.62, .62, .68], SIL2 = [.44, .44, .52];
  GB.plait = function (actor) {
    function cap(s) { var g = new T.IcosahedronGeometry(1, 3), p = g.attributes.position; for (var i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = z > 0 ? M.sat((.62 - y) * 2.2) : 0, r = 1 + .03 * Math.sin(Math.atan2(x, y + .3) * 22); z = z * (1 - f) - f * .05; if (y < -.35 && z > -.4) { y = -.35; } p.setXYZ(i, x * s[0] * r, y * s[1] * r, z * s[2]); } g.computeVertexNormals(); return g; }
    function knot(s) { var g = new T.IcosahedronGeometry(1, 1), p = g.attributes.position; for (var i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * s[0], p.getY(i) * s[1], p.getZ(i) * s[2]); g.computeVertexNormals(); return g; }
    var l = [{ b: 'Head', s: [.094, .118, .112], o: [0, .098, .006], c: SIL, shape: cap }]; for (var i = 0; i < 9; i++) { var on = i < 2, w = .040 - i * .0022; l.push({ b: on ? 'Head' : 'spine_03', s: [w, .036, w * .8], o: on ? [0, .045 - i * .045, -.112 - i * .008] : [i % 2 ? .009 : -.009, .235 - (i - 2) * .052, -.128 - Math.min(3, i - 2) * .008], c: i % 2 ? SIL2 : SIL, shape: knot }); } l.push({ b: 'spine_03', s: [.028, .022, .024], o: [0, -.125, -.155], c: BRS, shape: knot });
    return GB.wear(actor, function () { return l; }, true, 'plait');
  };
  // a long slab for a head, shoulders like a coat hanger, a coat in four panels, hands with too much finger
  function slabs(k) {
    var w = k === 'clerk' ? .82 : 1, big = k === 'assessor' ? 1.12 : 1, l = [
      { b: 'Head', s: [.20 * big, .54, .20 * big], o: [0, .20, .02], tp: .82, marks: k === 'clerk' ? 5 : 10 }, { b: 'neck_01', s: [.09, .16, .09], o: [0, .02, 0], c: BLK2 },
      { b: 'spine_03', s: [.52 * w, .40, .27], o: [0, .04, .01], tp: 1.22, marks: k === 'clerk' ? 0 : 20 }, { b: 'spine_01', s: [.34 * w, .30, .22], o: [0, .02, 0], tp: 1.2, c: BLK2 }, { b: 'pelvis', s: [.38 * w, .20, .25], o: [0, .02, 0] } ];
    ['l', 'r'].forEach(function (s) { var x = s === 'l' ? 1 : -1; l.push({ b: 'upperarm_' + s, s: [.30, .11, .30], o: [x * .06, .07, 0], r: [0, 0, 0], c: BLK2 }, { b: 'upperarm_' + s, to: 'lowerarm_' + s, s: [.13 * big, 1, .14 * big], tp: 1.35 }, { b: 'lowerarm_' + s, to: 'hand_' + s, s: [.15 * big, 1, .16 * big], k: 1.05, tp: .8 }, { b: 'lowerarm_' + s, to: 'hand_' + s, s: [.165 * big, .05, .175 * big], k: .16, c: BRS }, { b: 'hand_' + s, to: 'middle_01_' + s, s: [.12, 1, .05], k: 1.2 });
      ['index', 'middle', 'ring'].forEach(function (f) { l.push({ b: f + '_01_' + s, to: f + '_02_' + s, s: [.026, 1, .03], k: 1.1 }, { b: f + '_02_' + s, to: f + '_03_' + s, s: [.022, 1, .026], k: 2.6 }); });
      l.push({ b: 'thigh_' + s, to: 'calf_' + s, s: [.19 * big, 1, .20 * big], tp: 1.1 }, { b: 'calf_' + s, to: 'foot_' + s, s: [.14 * big, 1, .16 * big], tp: 1.25 }, { b: 'foot_' + s, s: [.12, .08, .30], o: [0, -.04, .07] }, { b: 'thigh_' + s, s: [.24, .62, .05], o: [x * .02, -.24, .14], r: [.05, 0, 0], tp: .8, c: BLK2, marks: k === 'collector' ? 5 : 0 }, { b: 'thigh_' + s, s: [.26, .74, .05], o: [x * .02, -.30, -.15], r: [-.05, 0, 0], tp: .75, c: BLK }); });
    return l;
  }

  // ------------------------------------------------------------------ the kinds. wind: how long you are warned (s)
  var K = GB.FOES = {
    collector: { hp: 300, r: .62, half: .8, scale: 1.26, speed: 16, mass: 1, reach: 2.4, dmg: 17, launch: 42, wind: .62, rest: [1.1, 2], acts: ['palm', 'palm', 'reckon', 'levy'], poise: 60 },
    clerk: { hp: 85, r: .5, half: .75, scale: 1.05, speed: 21, mass: .8, reach: 2.1, dmg: 9, launch: 12, wind: .5, rest: [1.2, 2.4], acts: ['palm', 'mark', 'mark'], poise: 16, body: 'hush' },
    assessor: { hp: 1100, r: 1.5, half: 2.2, scale: 2.7, speed: 13, mass: 2.6, reach: 4.6, dmg: 30, launch: 64, wind: .85, rest: [1.2, 2.2], acts: ['reckon', 'palm', 'mark', 'levy'], poise: 190 },
  };
  var TS = null;
  var ACTS = { palm: ['reckon', 'lay', 0], reckon: ['slamUp', 'heave'], mark: ['flick', 'halt'], levy: ['flick', 'haul'] };   // what each blow looks like: wound up, and landed
  var turns = 0;   // only so many of them attack at once; the others wait their turn, politely
  var HAUL = .66;   // how long they go on hauling the line in
  // their plates, cut while the chapter loads (for those whose body this chapter has)
  GB.readyFoes = function () { ['collector', 'clerk', 'assessor'].forEach(function (k) { var b = K[k].body || 'olu'; if (!GB.Chars.template(b) || cut[k + '/' + b]) return; var a = GB.Chars.spawn(b, {}); GB.wear(a, function () { return slabs(k); }, false, k); a.dispose(); }); if (GB.Chars.template('marisol') && !cut['plait/marisol']) { var m = GB.Chars.spawn('marisol', {}); GB.plait(m); m.dispose(); } };
  GB.Foe = function (kind, o) {
    if (kind === 'stray') return Stray(o); var k = K[kind], sc = k.scale, a = GB.Chars.spawn(k.body || 'olu', {}), PO = GB.Poses.P; GB.wear(a, function () { return slabs(kind); }, false, kind); a.noHabits = a.loose = true; a.root.scale.setScalar(sc); GB.R.scene.add(a.root);
    var f = { peek: 0, again: 0, lost: 0, over: 0, see: true, trip: null, kind: kind, k: k, actor: a, r: k.r, half: k.half, hp: (o.hp || k.hp) * GB.diff().hp, alive: true, c: new V3(), pos: new V3(o.x, o.y || 0, o.z), pp: new V3(), vel: new V3(), st: 'idle', t: 0, yaw: o.yaw || 0, flungT: 0, stagT: 0, poise: 0, wait: M.rnd(.4, 1.2), hold: !!o.hold, mid: k.half + .15, seed: Math.random() * 9, n: 0, strength: o.strength || 1, spin: 0, name: o.name }; f.hpMax = f.hp; f.pp.copy(f.pos); f.c.copy(f.pos).y += f.mid; f.face = f.yaw;
    var L = {}; ['due', 'reckon', 'lay', 'knock', 'brake', 'calm', 'flat', 'halt'].forEach(function (n) { L[n] = a.layer(n, { pose: PO[n], rate: 8 }); }); L.due.to = L.due.w = 1; L.knock.down = L.flat.down = 1; var AN = GB.Anim;
    // How it holds itself, by kind: way.air 1 in the air and 0 on the street, way.fly how much it is coming at you (a spring, so it swings past a little when it stops), and a drift between two poses that never repeats: back, each arm and legs on clocks of their own, flying too
    var way = f.way = { air: 1, fly: 0, v: 0, turn: 0, yaw: f.yaw, t: f.seed * 11, rock: 0, rv: 0, from: null }, MK = GB.Chars.MASK, copyOf = function (q) { return { q: q.q.slice(), p: q.p.slice() }; }, own1 = copyOf(PO.due), own2 = copyOf(PO.due), own3 = copyOf(PO.due), wound = copyOf(PO.due), kept = copyOf(PO.due), gust = GB.Poses.gust, flap = { collector: 1.15, clerk: 1.6, assessor: .85 }[kind], beat = { collector: .9, clerk: 1.15, assessor: .74 }[kind];
    /* his back, each arm and his legs change their minds on clocks of their own, so there is no moment when all of him is still */
    function pair(T1, n, b) { var B = PO[kind + n + '2'], t = way.t; AN.copy(T1, PO[kind + n]); AN.mix(T1, B, gust(t, b, .6), MK.trunk); AN.mix(T1, B, gust(t + 17, b * 1.27, .6), MK.armL); AN.mix(T1, B, gust(t + 51, b * .86, .6), MK.armR); AN.mix(T1, B, gust(t + 37, b * .8, .6), MK.lower); }
    function own(T1) { if (way.air < .99) pair(T1, 'Street', beat); if (way.air > .01) { var T2 = way.air < .99 ? own2 : T1; pair(T2, 'Air', beat); if (T2 !== T1) AN.mix(T1, T2, way.air); } if (Math.abs(way.fly) > .01) { pair(own3, 'Fly', flap); AN.copy(own2, T1); AN.past(T1, own2, own3, way.fly); }
      /* just after a blow he rocks back past his guard and has to catch himself; on the street the feet stay put */
      if (way.from && Math.abs(way.rock) > .004) { AN.past(T1, way.from, T1, 1 + way.rock, MK.upper); if (way.air > .01) AN.past(T1, way.from, T1, 1 + way.rock * way.air, MK.lower); } }
    function hold(dt, vz) { var w = way, e = f.st === 'come' || f.st === 'idle' ? M.clamp(vz / (k.speed * .75), 0, 1) : 0, s = kind === 'clerk' ? 30 : kind === 'assessor' ? 20 : 30; dt = Math.min(dt, .05); w.t += dt * (f.bl && f.bl.t < f.bl.tw + f.bl.ts + 1.6 ? 2.2 : 1); w.air = M.damp(w.air, f.grounded ? 0 : 1, 7, dt); w.v += ((e - w.fly) * s - w.v * Math.sqrt(s) * 1.25) * dt; w.fly = M.clamp(w.fly + w.v * dt, -.2, 1.1); w.turn = M.damp(w.turn, dt > 0 ? M.clamp(Math.atan2(Math.sin(f.yaw - w.yaw), Math.cos(f.yaw - w.yaw)) / dt, -4, 4) : 0, 5, dt); w.yaw = f.yaw;
      var b = f.bl, at = b ? b.t - b.tw - b.ts : 0, q = kind === 'clerk' ? 8.5 : kind === 'assessor' ? 5.5 : 7; if (b && !b.rock && at > (b.b === 'haul' ? HAUL : .06)) { b.rock = true; w.from = b.b === 'haul' ? PO.haulL : PO[b.b]; w.rv += q * (kind === 'assessor' ? .38 : .46); } w.rv -= (w.rock * q * q + w.rv * q * .5) * dt; w.rock = M.clamp(w.rock + w.rv * dt, -.4, .4); }
    L.due.pose = own;
    // a blow: they go on winding up until the moment it comes, a little further all the time, and the hand gets there when the hit does
    // (knocked out of a blow, the arm stays where it was and fades from there: the strike used to run on while it faded, through and back again in two frames)
    L.blow = a.layer('blow', { rate: 9, pose: function (T1) { var b = f.bl; if (!b) return; if (!L.blow.to && b.kept) { AN.copy(T1, kept); return; } swing(T1, b); AN.copy(kept, T1); b.kept = 1; } });
    function swing(T1, b) { var u; if (b.t < b.tw) { u = b.t / b.tw; own(own1); AN.past(T1, own1, PO[b.a], .74 * M.outCubic(Math.min(1, u * 2.1)) + .44 * u * u); AN.copy(wound, T1); b.wound = 1; return; }
      /* and afterwards it goes on: the line is hauled in hand over hand for as long as it pulls, and any other blow is drawn back to a guard, the body first and the arms after it, instead of a statue until the rest is over */
      var at = b.t - b.tw - b.ts, S = GB.Poses, haul = b.b === 'haul', w = haul ? HAUL : b.a === 'slamUp' ? .14 : .08; S.strike(T1, b.wound ? wound : PO[b.a], PO[b.b], (b.t - b.tw) / b.ts, at, .16, b.arm); if (at <= 0) return;   /* from where the winding up left them, which is a little past its pose: from the pose itself the hand jumped back in one frame */
      if (haul) { AN.mix(T1, PO.haulR, M.smooth((at - .02) / .2)); AN.mix(T1, PO.haulL, M.smooth((at - .3) / .22)); } if (at > w) { own(own1); AN.mix(T1, own1, M.smooth((at - w) / .3), S.REST); AN.mix(T1, own1, M.smooth((at - w - .05) / .32), S.ARMS); }
    }
    // knocked away: thrown about by it; and at the end of it he folds up and swings his feet under him
    L.knock.pose = function (T1) { AN.copy(T1, PO.knock); AN.mix(T1, PO.knockB, M.smooth(GB.Poses.gust(f.tossT, 3.6)) * M.sat(f.tossT * 5)); if (f.st !== 'flung') AN.mix(T1, PO.tuck, M.smooth(1 - f.catchT / .6)); }; f.tossT = f.catchT = 0;
    // staggered: rocked back by it, folding over it, then the weight going from one side to the other until the head clears
    L.brake.pose = function (T1) {
      var t = f.t, on = M.smooth((t - .1) / .26) * M.smooth(f.stagT / .4); AN.copy(T1, PO.brake); if (AN.clips.sway) AN.mix(T1, AN.sample(AN.clips.sway, t, TS || (TS = AN.pose())), .35 + .45 * M.smooth(t / .3));
      if (f.st !== 'stag') return; AN.mix(T1, PO.slumpA, on); AN.mix(T1, PO.slumpB, on * (M.smooth((t - .46) / .4) * (1 - .8 * M.smooth((t - .98) / .42))));
    }; a.tiltH = .95; a._fresh = 3;
    function show(n, rate) { for (var i in L) { L[i].to = i === n ? 1 : 0; L[i].rate = i === n ? rate || 9 : 6; } }
    function set(s, t) { if (f.st === 'wind' || f.st === 'hit') { if (s !== 'hit') { if (f.turn) { f.turn = false; turns--; } } } for (var i in L) a.cut(L[i], s === 'hit' ? .1 : .24); f.st = s; f.t = t || 0; f.n = 0; }
    f.set = set; f.show = show; var mv = { r: k.r * .8, breakV: 26, br: 1.3 * Math.max(1, k.r), cost: 1.5, float: .8 };

    f.hurt = function (dmg, h) {
      if (f.alive && f.dying) { die(h); return true; }   // already beaten, and still flying: the next blow is the last
      if (!f.alive || f.immune) { if (f.immune) { GB.emit('immune', f); C.smack(f.c, h.dir, .2); } return false; } if (f.guard) dmg *= f.guard; var fo = (h.force || 0) / k.mass; if (meets(h)) { dmg *= 1.6; f.poise = k.poise + 1; f.firm = 0; meet(h); } if (f.firm > 0 && h.kind !== 'hay' && h.kind !== 'throw') { fo = Math.min(fo, 20); dmg *= .6; } f.hp -= dmg; f.hitT = .12; f.poise += dmg + fo * .4; a.flinch(-h.dir.x, -h.dir.z, fo > 24 ? 1.35 : .6 + Math.min(.6, dmg / 40), h.how || (h.kind === 'clap' || h.kind === 'rise' ? 'burst' : null));
      if (fo > 24) { if (f.turn) { f.turn = false; turns--; } f.vel.copy(h.dir).multiplyScalar(fo); if (f.grounded && f.vel.y < 3) f.vel.y = 3; f.flungT = 1.5; a.cut(L.brake, .24); /* thrown while his head was still going round: the dizzy pose runs on f.t, so it is held and fades out. It used to be gone in one frame, with the feet half a metre and more away */ f.st = 'flung'; f.t = 0; f.taken = false; show('knock', 20); f.bounced = 0; } else { f.vel.addScaledVector(h.dir, fo); if (f.poise > k.poise && f.st !== 'flung') { f.poise = 0; if (f.turn) { f.turn = false; turns--; } set('stag'); f.stagT = 1.7; show('brake', 14); } else if (f.st === 'idle') set('come'); }
      if (f.hp <= 0) { if (f.floorHp) { f.hp = f.floorHp; GB.emit('foeFloor', f); } else { f.hp = 0; f.dying = true; if (fo <= 24) die(); } } return true;
    };
    // his fist and their hand, both on the way: his is the one that gets there, and everything they had behind theirs goes back up their arm
    function meets(h) { return f.st === 'wind' && (f.act === 'palm' || f.act === 'reckon') && f.t > f.dur * .55 && /^(jab|end|hay)$/.test(h.kind); }
    function meet(h) { var i, n = h.dir; for (i = 0; i < 3; i++) F.ring(h.at.x, h.at.y, h.at.z, .4 + i, 7 + i * 6, .3 + i * .07, [1.15, 1.1, 1], { n: n, a: .8 - i * .2, delay: i * .03 }); F.burst(h.at, 1); F.ink(.06); GB.hitstop(.13); GB.slow(.4, .35); GB.Cam.punch(8); GB.Cam.shake(.5); A().at('clap', h.at, { k: 3, vol: .8 }); GB.emit('met', f, h); }
    // they do not bleed and do not fall down dead: the sum is rubbed out
    function die(h) { if (!f.alive) return; if (h) { F.ring(f.c.x, f.c.y, f.c.z, 1, 16 * sc, .4, [1.1, 1.05, .95], { n: h.dir, a: .8 }); F.puff(f.c.x, f.c.y, f.c.z, 10, { s0: .8, s1: 4.5 * sc, speed: 5, vx: h.dir.x * 16, vy: h.dir.y * 16, vz: h.dir.z * 16, col: [.94, .92, .86], a: .9, life: .9 }); } f.alive = false; f.stagT = 0; if (f.turn) { f.turn = false; turns--; } f.st = 'gone'; f.t = 0; for (var i = 0; i < 9; i++) F.puff(f.c.x, f.c.y + M.rnd(-.8, .8) * sc, f.c.z, 1, { s0: .5 * sc, s1: 2.6 * sc, speed: 2.5, col: [.94, .92, .86], a: .9, life: 1.1 }); for (i = 0; i < 16; i++) GB.Bits.chunk(f.c.x, f.c.y, f.c.z, M.rnd(-7, 7), M.rnd(1, 9), M.rnd(-7, 7), i % 4 ? BLK2 : CHK, M.rnd(.15, .42) * sc); A().at('rubout', f.c, { k: 2 }); a.setVisible(false); if (a.plates) a.plates.visible = false; GB.emit('foeGone', f); f.gone = true; }
    f.die = die;

    f.step = function (dt) {
      f.pp.copy(f.pos); f.t += dt; if (f.bl) f.bl.t += dt; if (f.hitT > 0) f.hitT -= dt; if (f.firm > 0) f.firm -= dt; f.poise = Math.max(0, f.poise - 9 * dt); if (f.taken) { f.pos.copy(f.c); f.pos.y -= f.mid; f.vel.set(0, 0, 0); f.pp.copy(f.pos); return; }
      var P = f.foe || G.player, g; v0.copy(f.pos); v0.y += f.mid;
      if (f.st === 'flung') {
        f.flungT -= dt; f.vel.y -= 13 * dt; f.vel.multiplyScalar(1 - .22 * dt); var sp = f.vel.length(), R = C.move(v0, f.vel, dt, mv); f.pos.copy(v0); f.pos.y -= f.mid; f.c.copy(v0); GB.Bits.sweep(f.c, f.vel, .5); if (R.n) { A().at('wall', f.c, { k: 3 }); GB.Cam.quake(f.c, 8); GB.emit('smashed', R.n, f.c, f); } trail(dt, sp);
        if (R.into > 12) { C.impact(f.c, R.x, R.y, R.z, M.sat(R.into / 70), { sea: R.sea }); if (R.into > 18 && !R.sea) f.hp -= R.into * .22; f.vel.multiplyScalar(.35); f.bounced++; if (R.y > .6) f.vel.y = Math.min(9, R.into * .14); GB.emit('foeHitWall', f, R.into); }
        if (f.flungT <= 0 || f.vel.length() < 9 || f.bounced > 2) { if (f.hp <= 0 || f.dying) return die(); g = W.floor(f.pos.x, f.pos.y + .6, f.pos.z); f.flungT = 0; if (f.pos.y - g.y < 1.6 && !g.water) { f.pos.y = g.y; f.vel.set(0, 0, 0); set('floor'); show('flat', 12); } else { set('come'); f.wait = .7; if (k.poise >= 60) { f.firm = 3.2; f.wait = .15; flash(1.4); A().at('tell', f.c, { k: 3 }); } } } return;
      }
      if (f.dying && f.st !== 'floor') return die(); if (f.st === 'floor') { if (f.t > (f.dying ? .5 : 1.05)) { if (f.dying) return die(); set('come'); f.wait = .4; } f.c.copy(v0); return; }
      if (f.st === 'stag') { f.stagT -= dt; f.vel.multiplyScalar(1 - 3 * dt); if (f.stagT <= 0) set('come'); }
      var tx, d; if (P) { v1.subVectors(P.cpos, v0); d = v1.length(); f.face = Math.atan2(v1.x, v1.z); }
      if (P && P === G.player && !f.ai && !f.quiet && (f.st === 'come' || f.st === 'wind')) look(dt, P); else { f.see = true; f.trip = null; f.lost = 0; }
      if (f.ai) f.ai(dt, d, v1); else if (f.st === 'idle') { show('due'); f.vel.multiplyScalar(1 - 3 * dt); if (!f.hold && d < 150) set('come'); }
      else if (f.st === 'come' && P) {
        f.wait -= dt; var far = d > 60, st = P.mode === 'down' || P.dead, want = st ? 11 : f.wait > 0 || turns >= (GB.settings.difficulty === 'hard' ? 3 : 2) ? 8.5 : k.reach * .8, sp2 = far ? M.clamp(22 + d * .5, 52, 110) : k.speed; if (f.levy > 0 && f.bl && f.bl.b === 'haul') show('blow', 9); else show('due'); v1.normalize(); v2.copy(v1).multiplyScalar(M.clamp((d - want) * 2.2, -8, sp2)); v2.x += Math.cos(f.seed + G.time * .5) * 3.5 * (d < 20 ? 1 : 0); v2.z += Math.sin(f.seed + G.time * .5) * 3.5 * (d < 20 ? 1 : 0); if (f.trip) follow(dt, sp2); g = W.floor(f.pos.x, f.pos.y + .4, f.pos.z); if (f.pos.y - g.y < .5 && v2.y < 1.2) v2.y = Math.min(0, (g.y - f.pos.y) * 3); /* on the street he stays on it, backing away from you too */ for (var i = 0; i < G.foes.length; i++) { var e = G.foes[i]; if (e === f || !e.alive || e.kind === 'stray') continue; tx = f.c.distanceTo(e.c); if (tx < 5) v2.addScaledVector(v0.subVectors(f.c, e.c).normalize(), (5 - tx) * 2); }
        f.vel.lerp(v2, 1 - Math.exp(-dt * 3.2));
        if (f.wait <= 0 && !st && P.safe <= .3 && d < 46 && (f.see || breakIn(d)) && turns < (GB.settings.difficulty === 'hard' ? 3 : 2)) { var ac = (o.acts || k.acts)[Math.floor(Math.random() * (o.acts || k.acts).length)]; if (d > 15 && ac !== 'mark' && ac !== 'levy') ac = d > 24 ? (k.acts.indexOf('mark') >= 0 ? 'mark' : 'levy') : ac; begin(f.see ? ac : 'reckon'); }
      } else if (f.st === 'wind') wind(dt, d, v1, P); else if (f.st === 'hit') { f.vel.multiplyScalar(1 - 4 * dt); if (f.t > .42) { set('come'); f.wait = M.rnd(k.rest[0], k.rest[1]) * GB.diff().react; } }
      v0.copy(f.pos); v0.y += f.mid; var R2 = C.move(v0, f.vel, dt, { r: k.r * .8, breakV: f.st === 'wind' ? 30 : 0, br: 1.4 }); f.pos.copy(v0); f.pos.y -= f.mid; g = W.floor(f.pos.x, f.pos.y + .5, f.pos.z); f.grounded = f.pos.y - g.y < .15; f.c.copy(v0);
    };
    function begin(a2) { set('wind'); f.act = a2; f.turn = true; turns++; f.dur = k.wind * GB.diff().react * (a2 === 'reckon' ? 1.35 : a2 === 'levy' ? 1.2 : 1); strike(a2, 0); A().at(a2 === 'reckon' ? 'tellBig' : 'tell', f.c, { k: 3 }); GB.emit('tell', f, a2); }
    // the hand arrives as the hit does, a tenth of a second or so after it starts
    function strike(act, at) { var ts = Math.min(.15, f.dur * .24); f.bl = { a: ACTS[act][0], b: ACTS[act][1], arm: ACTS[act][2], t: at, tw: f.dur - ts, ts: ts }; show('blow', 9); }
    f.begin = begin;
    // the air they are knocked through: rolls of it round the way they went, and the way itself left open
    var tr = 0; function trail(dt, sp) { tr += sp * dt; while (tr > 1.7) { tr -= 1.7; if (sp < 22) continue; var an = Math.random() * 6.283, r = 1.0 + .5 * k.r; v1.copy(f.vel).normalize(); v2.set(-v1.z, 0, v1.x); if (v2.lengthSq() < .01) v2.set(1, 0, 0); v2.normalize(); v0.crossVectors(v1, v2).multiplyScalar(Math.sin(an) * r).addScaledVector(v2, Math.cos(an) * r); F.puff(f.c.x + v0.x, f.c.y + v0.y, f.c.z + v0.z, 1, { s0: .35, s1: 1.7 * sc, speed: .4, vx: v0.x * 2.2, vy: v0.y * 2.2, vz: v0.z * 2.2, col: [.96, .94, .9], a: .6, life: .55 }); } }
    function flash(kk) { v2.copy(f.c); v2.y += f.half * .9; F.glow(v2.x, v2.y, v2.z, 1.6 * sc * kk, [2.4, 2.3, 2.1], .09); }
    /* Walls. They used to come straight at you, lean on whatever was between, and hit you through it. A parked car or a kerb is
       not a wall: a clear line at chest height will do. */
    function sees(P) { var c = f.c, q = P.cpos; return W.los(c.x, c.y, c.z, q.x, q.y, q.z) || W.los(c.x, c.y + k.half * .7, c.z, q.x, q.y + .7, q.z); }
    function look(dt, P) {
      if ((f.peek -= dt) > 0) return;
      f.peek = .2; f.see = sees(P); if (f.see) { f.trip = null; f.lost = f.over = 0; return; }
      f.lost += .2; if (f.st !== 'come' || f.trip || (f.again -= .2) > 0) return;
      f.trip = route(P); f.tt = f.slow = 0; f.again = f.trip ? 0 : .6;
    }
    /* The shortest way to somewhere he can see you from: a few steps to one side, level with you, or up over the roofs. */
    function route(P) {
      var c = f.c, q = P.cpos, w = k.r * .7, best = 1e9, out = null, i, j, r, x, z, L, H, flat = Math.hypot(q.x - c.x, q.z - c.z);
      function wide(x, y, z) { var dx = x - c.x, dz = z - c.z, n = Math.hypot(dx, dz), sx = n > .5 ? -dz / n * w : w, sz = n > .5 ? dx / n * w : 0; return W.los(c.x + sx, c.y, c.z + sz, x + sx, y, z + sz) && W.los(c.x - sx, c.y, c.z - sz, x - sx, y, z - sz); }
      function tryAt(x, y, z, L) { if (L < best && W.los(x, y, z, q.x, q.y, q.z) && wide(x, y, z)) { best = L; out = new V3(x, y, z); } }
      if (!f.over) for (i = 0; i < 4; i++) for (r = [5, 10, 18, 30][i], j = 0; j < 12; j++) { x = c.x + Math.cos(j * Math.PI / 6) * r; z = c.z + Math.sin(j * Math.PI / 6) * r; tryAt(x, c.y, z, r + Math.hypot(q.x - x, q.y - c.y, q.z - z)); }
      tryAt(q.x, c.y, q.z, flat + Math.abs(c.y - q.y)); tryAt(c.x, q.y, c.z, flat + Math.abs(c.y - q.y));
      for (H = Math.max(c.y, q.y) + 5, r = H + 100; H < r; H += 5) {
        L = H * 2 - c.y - q.y + flat + 6; if (L >= best || !wide(c.x, H, c.z)) break;
        if (W.los(c.x, H - k.half - 1, c.z, q.x, H - k.half - 1, q.z)) { best = L; out = new V3(c.x, H, c.z); break; }
      }
      return out;
    }
    function follow(dt, top) {
      v2.subVectors(f.trip, v0); var n = v2.length(); if (Math.hypot(v2.x, v2.z) > 1) f.face = Math.atan2(v2.x, v2.z);
      v2.multiplyScalar(M.clamp(n * 3, 7, top) / (n || 1)); f.tt += dt; f.slow = f.tt > .4 && f.vel.length() < 1.5 ? f.slow + dt : 0;
      if (n < 1.2 + k.r * .5) { f.trip = null; f.peek = f.again = 0; } else if (f.tt > 6 || f.slow > .5) { f.over = 1; f.trip = null; f.peek = f.again = 0; }
    }
    /* No way round at all, and close: he may still come through the wall, which breaks it. */
    function breakIn(d) { return f.lost > 2.5 && !f.trip && d < 15 && (o.acts || k.acts).indexOf('reckon') >= 0; }
    function wind(dt, d, dir, P) {
      var u = f.t / f.dur; if (Math.floor(f.t * 9) !== f.n) { f.n = Math.floor(f.t * 9); flash(.4 + u * .8); } dir.normalize();
      if (f.act === 'palm' || f.act === 'reckon') { // waits, then crosses the distance all at once
        if (u < .72) { v2.copy(dir).multiplyScalar(M.clamp((d - k.reach * 2.2) * 2, -10, k.speed)); f.vel.lerp(v2, 1 - Math.exp(-5 * dt)); f.lock = null; } else { if (!f.lock) f.lock = dir.clone(); f.vel.copy(f.lock).multiplyScalar(Math.min(70, Math.max(0, d - k.reach * .55) * 9 + 6)); }
        if (u >= 1) { set('hit'); f.turn && (f.turn = false, turns--); var big = f.act === 'reckon'; f.vel.multiplyScalar(.2); A().at('whoosh', f.c, { k: 3, rate: big ? .6 : .8 }); if (d < k.reach + P.hitR + .5 && (P !== G.player || sees(P))) P.hurt(k.dmg * (big ? 1.5 : 1) * f.strength, { kind: f.act, from: f.c.clone(), dir: v2.copy(f.lock || dir).setY((f.lock || dir).y + (big ? .1 : .22)).normalize().clone(), at: P.cpos.clone(), force: k.launch * (big ? 1.5 : 1) }); if (big) { v2.copy(f.c).addScaledVector(f.lock || dir, k.reach); var g = W.floor(v2.x, v2.y + 1, v2.z); if (v2.y - g.y < 5 * sc) { v2.y = g.y; C.impact(v2, 0, 1, 0, .35 + .2 * sc, { sea: g.water }); C.blast(v2, 5 + 2 * sc, k.dmg * .6, { mine: false, kind: 'reckon', force: 26 }); GB.Bits.shove(v2, 8 + 3 * sc, .5); } GB.City.hit(v2, 1.8 + sc * .7, f.lock || dir, { speed: 14 }); } } return;
      }
      f.vel.multiplyScalar(1 - 3 * dt); if (u < 1) return; set('hit'); if (f.turn) { f.turn = false; turns--; } a.root.updateMatrixWorld(true); a.bones.hand_r.getWorldPosition(v0);
      if (f.act === 'mark') { for (var i = 0; i < (kind === 'assessor' ? 5 : 3); i++) { v2.subVectors(P.cpos, v0).normalize(); v2.x += (i - 1) * .10; v2.y += .05; v2.normalize().multiplyScalar(46); C.shoot({ p: v0, v: v2, dmg: k.dmg * (kind === 'assessor' ? 1.1 : .9) * f.strength, r: .3 * sc, life: 3, home: 1.1, homeK: 1.6, force: 8 }); } A().at('chalk', f.c, { k: 3 }); }
      else { // the levy: a chalk line drawn to you, and you are owed: it pulls
        f.levy = .7; A().at('levy', f.c, { k: 3 }); }
    }
    f.draw = function (al, dt) {
      var r = a.root; r.position.lerpVectors(f.pp, f.pos, f.taken ? 1 : al); f.yaw = M.dampAngle(f.yaw, f.st === 'flung' ? Math.atan2(-f.vel.x, -f.vel.z) : f.face, f.st === 'flung' ? 14 : 7, dt); r.rotation.y = f.yaw; var g = f.grounded && f.st !== 'flung', sy = Math.sin(f.yaw), cy = Math.cos(f.yaw), vz = f.vel.x * sy + f.vel.z * cy, vx = f.vel.x * cy - f.vel.z * sy, sp = f.vel.length(); if (!f.taken) { f.c.copy(r.position); f.c.y += f.mid; }
      if (f.st === 'flung') { f.spin += dt * Math.min(9, sp * .14); q0.setFromAxisAngle(AX, -.8 - Math.sin(f.spin) * .5); f.tossT += dt; f.catchT = .6; } else { f.tossT = 0; f.catchT = f.grounded || f.st === 'wind' ? 0 : Math.max(0, f.catchT - dt); if (f.catchT > .3) { L.knock.to = 1; L.knock.rate = 9; } else if (L.knock.to) L.knock.to = 0; var bl = f.st === 'wind' && f.bl; q0.setFromAxisAngle(AX, M.clamp(vz * .018, -.35, .5) - (bl && bl.t < bl.tw ? .16 * M.smooth(bl.t / bl.tw) : 0)); q1.setFromAxisAngle(new V3(0, 0, 1), M.clamp(-vx * .015 - way.turn * .11 * Math.max(0, way.fly), -.3, .3)); q0.multiply(q1); } if (f.st === 'floor') q0.set(0, 0, 0, 1); a.tilt.slerp(q0, 1 - Math.exp(-dt * M.lerp(10, 4.5, M.sat(f.catchT * 3)))); hold(dt, vz); a.drive({ speed: 0 }); a.update(dt);
      if (f.levy > 0 && (!f.alive || f.st === 'stag' || f.st === 'flung' || f.st === 'floor' || G.player && !sees(G.player))) f.levy = 0; if (f.levy > 0 && G.player) { f.levy -= dt; var P = G.player; a.bones.hand_r.getWorldPosition(v0); F.line(v0, P.cpos, .10, [1.8, 1.75, 1.6], 1, 0); if (P.safe <= 0 && P.mode !== 'down' && P.mode !== 'fly') { v1.subVectors(v0, P.cpos).normalize(); P.vel.addScaledVector(v1, 95 * dt); if (P.grounded()) { P.pos.y += .1; P.setMode(P.can.fly ? 'air' : 'leap'); } } if (f.levy <= 0 && f.st !== 'flung' && P.cpos.distanceTo(f.c) < 6 + k.reach && f.alive) { set('wind'); f.act = 'palm'; f.dur = .5; f.t = .25; f.turn = true; turns++; strike('palm', .25); } }
      F.blob(f.pos.x, W.floor(f.pos.x, f.pos.y + .4, f.pos.z).y, f.pos.z, .7 * sc);
    };
    f.dispose = function () { if (f.turn) { f.turn = false; turns--; } a.dispose(); }; f.place = function (x, y, z, yaw) { f.pos.set(x, y, z); f.pp.copy(f.pos); f.vel.set(0, 0, 0); f.c.copy(f.pos).y += f.mid; if (yaw != null) f.yaw = f.face = yaw; a._fresh = 3; };
    G.foes.push(f); G.actors.push(f); return f;
  };
  GB.on('begin', function () { turns = 0; });

  // ------------------------------------------------------------------ a stray: a black bead with one white mark, and it is counting
  var sgeo = null; function Stray(o) {
    if (!sgeo) { sgeo = GB.Bits.geo([[new T.IcosahedronGeometry(.34, 1), new T.Matrix4(), BLK], [new T.TorusGeometry(.46, .035, 5, 18), GB.Bits.at(0, 0, 0, 1.3, 0, 0), BRS], [new T.BoxGeometry(.035, .24, .02), GB.Bits.at(-.09, 0, .335), CHK], [new T.BoxGeometry(.035, .24, .02), GB.Bits.at(-.03, 0, .345), CHK], [new T.BoxGeometry(.035, .24, .02), GB.Bits.at(.03, 0, .345), CHK], [new T.BoxGeometry(.035, .24, .02), GB.Bits.at(.09, 0, .335), CHK], [new T.BoxGeometry(.035, .34, .02), GB.Bits.at(0, 0, .352, 0, 0, 1.05), CHK]]); sgeo.userData.keep = true; }
    var m = new T.Mesh(sgeo, mat()); m.castShadow = true; GB.R.scene.add(m); var f = { kind: 'stray', r: .5, half: 0, hp: 20, hpMax: 20, alive: true, light: true, c: new V3(o.x, o.y, o.z), home: new V3(o.x, o.y, o.z), pos: null, vel: new V3(), st: 'watch', t: Math.random() * 9, flungT: 0, stagT: 9, shootT: M.rnd(2, 5), hostile: !!o.hostile, mesh: m, orbit: o.orbit || 6 }; f.pos = f.c; f.pc = f.c.clone();
    f.hurt = function (d, h) { f.hp -= d; f.vel.addScaledVector(h.dir, Math.max(16, h.force * 1.1)); if (h.force > 20) { f.flungT = .8; f.st = 'flung'; } if (f.hp <= 0) f.pop = f.flungT > 0 ? .45 : .02; f.hostile = f.hostile || o.angers; return true; };
    f.step = function (dt) {
      f.t += dt; f.pc.copy(f.c); if (f.pop != null) { f.pop -= dt; if (f.pop <= 0) { f.alive = false; f.gone = true; F.puff(f.c.x, f.c.y, f.c.z, 5, { s0: .3, s1: 1.8, speed: 3, col: [.94, .92, .86], a: .9 }); for (var i = 0; i < 6; i++) GB.Bits.chunk(f.c.x, f.c.y, f.c.z, M.rnd(-6, 6), M.rnd(1, 7), M.rnd(-6, 6), i % 3 ? BLK2 : CHK, .16); A().at('bead', f.c, { k: 2 }); GB.emit('foeGone', f); return; } }
      if (f.taken) return; if (f.flungT > 0) { f.flungT -= dt; f.vel.y -= 9 * dt; var R = C.move(f.c, f.vel, dt, { r: .35, breakV: 0, bounce: .4 }); if (R.into > 14) { f.pop = 0; } return; } if (f.st === 'flung') f.st = 'watch';
      var P = G.player; v0.copy(f.home); if (f.hostile && P) { v0.copy(P.cpos); v0.x += Math.cos(f.t * .7) * 11; v0.z += Math.sin(f.t * .7) * 11; v0.y += 4 + Math.sin(f.t * 1.3) * 2; } else { v0.x += Math.cos(f.t * .5) * f.orbit; v0.z += Math.sin(f.t * .5) * f.orbit; v0.y += Math.sin(f.t * .9) * 1.2; } v1.subVectors(v0, f.c); f.vel.lerp(v1.multiplyScalar(1.6).clampLength(0, 20), 1 - Math.exp(-dt * 2.5)); C.move(f.c, f.vel, dt, { r: .4, breakV: 0 });
      if (f.hostile && P && P.mode !== 'down') { f.shootT -= dt; if (f.shootT < .5 && Math.random() < dt * 20) F.glow(f.c.x, f.c.y, f.c.z, 1.1, [2.2, 2.1, 1.9], .08); if (f.shootT <= 0) { f.shootT = M.rnd(2.6, 5) * GB.diff().react; v1.subVectors(P.cpos, f.c).normalize().multiplyScalar(40); C.shoot({ p: f.c, v: v1, dmg: 5, r: .2, life: 2.5, home: .8, homeK: 1.3, force: 4 }); A().at('chalk', f.c, { k: 2, vol: .6 }); } }
    };
    f.draw = function (al, dt) { m.position.lerpVectors(f.pc, f.c, f.taken ? 1 : al); var P = G.player; if (P) { v1.subVectors(P.cpos, f.c); m.rotation.set(-Math.atan2(v1.y, Math.hypot(v1.x, v1.z)), Math.atan2(v1.x, v1.z), Math.sin(f.t * 2) * .15, 'YXZ'); } }; f.dispose = function () { GB.R.scene.remove(m); sgeo.dispose(); /* (one shape for all of them: any still flying puts it back when it is next drawn) */ }; G.foes.push(f); G.actors.push(f); return f;
  }
})();
