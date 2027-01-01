/*
 * A rig worn on a body (SR.Suit). The plates follow the body's joints from the pose they were modelled on, so a suit fits however
 * the body moves; everything that opens (vanes, visor, spark forks, shutters, boot flaps, hatch) is a spring here with a wanted
 * value. The wearer's code sets the wants, the rig does the rest.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, R = SR.R, Rig = SR.Rig, S = SR.Suit = {}, M4 = T.Matrix4;
  S.LIVERY = [ // shell, trim, under-plates; ch: the chapter to finish for it, lamps: how many to keep on patrol. Pictures: assets/ui/paint<n>.webp
    { name: 'Gannet Ivory' }, { name: 'Lifeboat', ch: 4, shell: 0x2b567f, trim: 0xf1ead9, under: 0x141c2c }, { name: 'Deep Water', ch: 5, shell: 0x23474f, trim: 0xe9a93a, under: 0x0d1417 }, { name: 'Night Boat', lamps: 6, shell: 0x22252b, trim: 0x7fd4e0, under: 0x0c0d10 }, { name: 'Salvage', lamps: 15, shell: 0x9a6b3c, trim: 0xd9d2c0, under: 0x2b2019 }
  ];
  S.lamps = function () { var p = SR.save.best.patrol; return p && p.lamps || 0; }; S.open = function (i) { var l = S.LIVERY[i]; return !!l && (!l.ch || !!SR.save.done[l.ch]) && (!l.lamps || S.lamps() >= l.lamps); };
  // black iron, brass, leather; the wreck's sea green and one red patch are the only paint
  var KET = { 9: { c: 0x363b41, p: 4 }, 10: { c: 0x64291f, p: 4 }, 11: { c: 0x46301f, u: 0x23170f }, 12: { c: 0x84492e }, 0: { c: 0x33594f, r: .55, k: .15, u: 0x4a4744, w: 1, p: 4 }, 15: { c: 0xc9bfa4, r: .7, k: 0, w: 1 }, 6: { c: 0x0a0806, r: .08, m: .1 }, 7: { c: 0x3a1a08 } };
  function coat(i) { var l = S.LIVERY[i || 0]; return l && l.shell != null ? { 0: { c: l.shell }, 2: { c: l.trim }, 16: { c: l.trim }, 1: { c: l.under } } : {}; }
  S.repaint = function (mat, i) { mat.userData.zones(coat(i)); };
  S.material = function (name, opts) {
    opts = opts || {}; var z = name === 'kettle' ? KET : coat(opts.livery);
    var m = Rig.material({ coat: R.q.coat && name !== 'kettle', zones: z, dirt: name === 'kettle' ? .6 : .3, patch: R.light, key: 'v', lens: name === 'kettle', fine: name === 'kettle' ? 1.6 : 1 }); m.userData.u.uWet = R.wet; return m;
  };
  R.later.push(function (L, add) { ['kettle', 'kittiwake'].forEach(function (n) { if ((L.rigs || []).indexOf(n) < 0) return; var m = S.material(n), r = Rig.make(Rig.protos[n], m); add(r.group, function () { r.dispose(); m.dispose(); }); }); });
  // whoever is inside the Kettle is a size bigger than they were: shoulders and hips set out, and padded canvas under the plate
  var PUFF = { thigh: .046, calf: .036, upperarm: .034, lowerarm: .022, spine: .034, pelvis: .036, clavicle: .02 };
  S.bulk = function (actor, k) {
    var b = actor.bones, r = actor.root, p = new T.Vector3(); r.updateMatrixWorld(true); [['upperarm_l', .042, .014], ['upperarm_r', -.042, .014], ['thigh_l', .03, 0], ['thigh_r', -.03, 0]].forEach(function (e) { var q = b[e[0]]; r.worldToLocal(q.getWorldPosition(p)); p.x += e[1]; p.y += e[2]; q.parent.worldToLocal(r.localToWorld(p)); q.position.copy(p); }); r.scale.setScalar(k);
    actor.meshes.forEach(function (m) {
      var g = m.geometry, q = g.userData.puffed; if (!q) { q = g.clone(); var P = q.attributes.position, N = q.attributes.normal, J = q.attributes.skinIndex, X = q.attributes.skinWeight, w = m.skeleton.bones.map(function (o) { return PUFF[o.name.split('_')[0]] || 0; }), i, j; P = P.clone(); for (i = 0; i < P.count; i++) { var d = 0; for (j = 0; j < 4; j++) d += X.getComponent(i, j) * w[J.getComponent(i, j)]; d *= .8 + .2 * Math.sin(P.getY(i) * 95); P.setXYZ(i, P.getX(i) + N.getX(i) * d, P.getY(i) + N.getY(i) * d, P.getZ(i) + N.getZ(i) * d); } q.setAttribute('position', P); g.userData.puffed = q; } m.geometry = q;
      var a = m.material, c = a.userData.canvas; if (!c) { c = a.userData.canvas = a.clone(); c.onBeforeCompile = a.onBeforeCompile; c.customProgramCacheKey = a.customProgramCacheKey; c.color.setRGB(12, 6.6, 2.3); c.roughness = 1; } m.material = c;
    });
  };
  // the axes a hinge turns about and the values it moves between: [plate, open angle, quickness, damping]
  var SPR = {
    kittiwake: { vane: [17, .62], pod: [12, .8], fork: [26, .6], visor: [18, .75], shade: [20, .7], flap: [22, .7], hatch: [20, .7] },
    kettle: { needle: [9, .35], chug: [30, .5], door: [14, .6], port: [16, .6] }
  };
  function Suit(actor, name, opts) {
    var P = Rig.protos[name]; opts = opts || {}; this.name = name; this.a = actor; this.mat = opts.mat || S.material(name, opts); this.rig = Rig.make(P, this.mat); this.lift = P.extra.lift || 0; actor.root.add(this.rig.group);
    // the pose the plates were made on: the body's rest pose
    var tpl = SR.Chars.template(actor.body), rest = this.rest = {}, b = {}; tpl.updateMatrixWorld(true); tpl.traverse(function (o) { if (o.isBone) b[o.name] = o; }); for (var n in b) rest[n] = new M4().copy(b[n].matrixWorld).invert();
    this.jm = {}; this.stamp = 0; this.want = {}; this.s = {}; var sp = SPR[name]; for (var k in sp) { this.want[k] = 0; this.s[k] = { x: 0, v: 0 }; } this.t = Math.random() * 9; this.lodN = 0; this.shake = 0;
    var me = this; this.joints = function (j, d) { return me.joint(j, d); }; actor.sole = this.lift; actor.boots = boots(this); actor.after = function (dt) { me.update(dt); }; actor.onLod = function (l) { me.lod(Math.min(l, 1)); };
    if (name === 'kittiwake') { b = this.rig.by; b.cheek_l.def.slide = [.020, -.004, -.076]; b.cheek_r.def.slide = [-.020, -.004, -.076]; b.chin.def.slide = [0, -.031, -.034]; }
    this.lens = new T.Vector3(); this.chestF = new T.Vector3(); this.fist = { l: new T.Vector3(), r: new T.Vector3() }; this.jet = { l: new T.Vector3(), r: new T.Vector3(), bl: new T.Vector3(), br: new T.Vector3() }; this.jetD = { l: new T.Vector3(), r: new T.Vector3(), bl: new T.Vector3(), br: new T.Vector3() };
  }
  // The undersides of this suit's boots and toe caps, for the leg code (chars.js, _above): the outermost points of each as the foot tips and rolls, in the
  // space of the foot's or the ball's bone. A bare foot's ankle and toe say nothing about where a long heel or a thick sole is
  function boots(suit) {
    var out = { l: [], r: [] }, R = suit.rig, g = R.meshes[0].geometry, pos = g.attributes.position, si = g.attributes.skinIndex, dirs = [], best = {}, p = new T.Vector3(), pitch, roll;
    for (pitch = -1.2; pitch < 1.3; pitch += .3) for (roll = -.4; roll < .5; roll += .4) dirs.push(new T.Vector3(Math.sin(roll), -Math.cos(pitch) * Math.cos(roll), Math.sin(pitch)));
    for (var i = 0; i < pos.count; i++) {
      var q = R.plates[si.getX(i)], m = q && /^(foot|ball)_([lr])$/.exec(q.joint || ''); if (!m) continue; p.fromBufferAttribute(pos, i);
      var b = best[q.joint] || (best[q.joint] = []);
      for (var k = 0; k < dirs.length; k++) { var d = p.dot(dirs[k]); if (!b[k] || d > b[k].d) b[k] = { d: d, i: i }; }
    }
    Object.keys(best).forEach(function (j) {
      var m = /^(foot|ball)_([lr])$/.exec(j), rest = suit.rest[j], seen = {}; if (!rest) return;
      best[j].forEach(function (e) { if (seen[e.i]) return; seen[e.i] = true; out[m[2]].push({ bone: j, p: new T.Vector3().fromBufferAttribute(pos, e.i).applyMatrix4(rest) }); });
    });
    return out.l.length && out.r.length ? out : null;
  }
  var SP = Suit.prototype, _inv = new M4(), _a = new T.Vector3(), _b = new T.Vector3(), _q1 = new T.Quaternion(), _q2 = new T.Quaternion(), _p1 = new T.Vector3(), _p2 = new T.Vector3(), _m = new M4(), _mk = new M4(), _s1 = new T.Vector3(1, 1, 1), _sc = new T.Vector3();
  SP.lod = function (l) { this.lodN = l; this.rig.lod(l); };
  SP.jointM = function (n) { var j = this.jm[n] || (this.jm[n] = { m: new M4(), t: -1 }); if (j.t !== this.stamp) { j.t = this.stamp; var bn = this.a.bones[n] || this.a.bones.pelvis; j.m.multiplyMatrices(_inv, bn.matrixWorld).multiply(this.rest[n] || this.rest.pelvis); } return j.m; };
  SP.joint = function (n, d) {
    var A = this.jointM(n); if (!d || !d.joint2 || !(d.k > 0)) return A;
    var B = this.jointM(d.joint2), k = d.k; A.decompose(_p1, _q1, _sc); B.decompose(_p2, _q2, _sc); _q1.slerp(_q2, k); _a.copy(d.pivot).applyMatrix4(A); _b.copy(d.pivot).applyMatrix4(B); _a.lerp(_b, k); _b.copy(d.pivot).applyQuaternion(_q1); return _mk.compose(_a.sub(_b), _q1, _s1);
  };
  // a plate's own place in the world: point p (in the rest pose) carried by plate n
  SP.at = function (n, p, out) { return out.copy(p).applyMatrix4(this.rig.by[n].m).applyMatrix4(this.a.root.matrixWorld); };
  SP.dirAt = function (n, v, out) { return out.copy(v).transformDirection(this.rig.by[n].m).transformDirection(this.a.root.matrixWorld); };
  function set(by, n, v) { var p = by[n]; if (p) p.turn = v; }
  SP.update = function (dt) {
    // seen from a way off, the plain model will do
    // the plainer model far off; on Low always, but for close-ups: at that size only the rivets are missing, and it is a third of the triangles
    if (this.a.isPlayer && this.rig.meshes.length > 1) { var cd = SR.R.camera.position.distanceTo(this.a.root.position), ln = cd > (this.far || (SR.R.qname === 'low' ? 2.4 : 17)) ? 1 : 0; if (ln !== this.lodN) this.lod(ln); }
    var by = this.rig.by, w = this.want, s = this.s, k; this.t += dt; this.stamp++; _inv.copy(this.a.root.matrixWorld).invert();
    for (k in s) { var c = SPR[this.name][k]; if (dt > 0) M.spring(s[k], w[k], c[0], c[1], Math.min(dt, 1 / 30)); }
    if (this.name === 'kittiwake') this.bird(by, s); else this.kettle(by, s, dt);
    if (this.build) this.build(this, dt);      // the suit-up plays its plates over all that
    this.rig.update(this.joints); this.points();
  };
  var FEATHERS = ['feather0', 'feather1', 'feather2'];
  // the knee cap stands off the joint further than the leg under it: straight, the thigh and shin plates hide that, but on a folded knee
  // it hangs in the air, so it is drawn in (up to `deep` metres, from a bend of `from` radians over `span` more) and stays on the leg
  function fold(b, by, e, deep, from, span) {
    var k = _a.setFromMatrixPosition(b['calf' + e].matrixWorld), bend = _b.setFromMatrixPosition(b['foot' + e].matrixWorld).sub(k).angleTo(_p1.copy(k).sub(_p2.setFromMatrixPosition(b['thigh' + e].matrixWorld)));
    if (by['knee' + e]) by['knee' + e].pos.z = -deep * M.sat((bend - from) / span);
  }
  SP.bird = function (by, s) {
    var t = this.t, sides = ['_l', '_r'], v = s.vane.x, buzz = this.shake;
    for (var i = 0; i < 2; i++) {
      var e = sides[i], fl = Math.sin(t * 23 + i * 2) * .015 * v + Math.sin(t * 61 + i) * .02 * buzz, st = i ? -1 : 1, steer = (this.steer || 0) * st * .28;
      set(by, 'vane0' + e, 1.62 * M.clamp(v + steer * v, 0, 1.15) + fl); set(by, 'vane1' + e, 1.12 * M.clamp(v, 0, 1.1) + fl * 1.6);
      set(by, 'pod' + e, (this.podA || 0) * s.pod.x + buzz * .02 * Math.sin(t * 57 + i * 3));
      set(by, 'forka' + e, 2.98 * s.fork.x); set(by, 'forkb' + e, 2.98 * s.fork.x);
      set(by, 'shade' + e, st * (M.lerp(.4, 1.25, s.shade.x) + Math.sin(t * 1.3) * .02 * (1 - s.shade.x))); set(by, 'sprat' + e, -.95 * s.hatch.x);
      set(by, 'flapin' + e, .62 * s.flap.x); set(by, 'flapout' + e, .62 * s.flap.x);
      for (var f = 0; f < 3; f++) set(by, FEATHERS[f] + e, 0);
      fold(this.a.bones, by, e, .038, .5, 1.75);
    }
    // the helmet opens: the brow and its glass go up, the cheeks swing out and run back along the jaw till the whole face is free from the side too
    v = s.visor.x; set(by, 'brow', -1.05 * v); set(by, 'cheek_l', .30 * v); set(by, 'cheek_r', .30 * v); set(by, 'chin', .36 * v); by.cheek_l.slide = by.cheek_r.slide = by.chin.slide = v;
  };
  SP.kettle = function (by, s, dt) {
    var t = this.t, c = Math.sin(t * (9 + 8 * (this.heat || 0))) * (.012 + .02 * (this.heat || 0)); this.ram = this.ram || { x: 0, v: 0 }; if (dt > 0) M.spring(this.ram, this.ramTo || 0, 38, .55, Math.min(dt, 1 / 30)); var j = this.jar = this.jar || { x: 0, v: 0 }; if (dt > 0) M.spring(j, 0, 30, .15, Math.min(dt, 1 / 30));   // (jar: every footfall rings in the chimneys)
    set(by, 'needle', -2.1 + 4.2 * M.clamp(s.needle.x, 0, 1.1) + Math.sin(t * 41) * .02); if (by.ram_head) by.ram_head.slide = this.ram.x; set(by, 'chimney_l', c + j.x); set(by, 'chimney_r', j.x * .85 - c * .8); set(by, 'port', 2.1 * s.port.x); if (by.winch) by.winch.turn = this.reel || 0; set(by, 'belly', (this.doorOpen || -1.6) * s.door.x);
    fold(this.a.bones, by, '_l', .06, .5, 1.5); fold(this.a.bones, by, '_r', .06, .5, 1.5);
    if (by.boiler) { by.boiler.pos.x = Math.sin(t * 47) * .0018 * (1 + 3 * (this.heat || 0)); by.boiler.pos.y = Math.sin(t * 53) * .0018 * (1 + 3 * (this.heat || 0)); }
  };
  // where light, sparks and jets come out, in the world, from the drawn pose
  var LENS = new T.Vector3(0, 1.335, .185), JET = new T.Vector3(.085, .015, -.03), POD = new T.Vector3(.118, 1.13, -.265), DN = new T.Vector3(0, -1, 0), FW = new T.Vector3(0, 0, 1), _h = new T.Vector3();
  SP.points = function () {
    var b = this.a.bones, bird = this.name === 'kittiwake'; if (bird && !this.rig.by.core.on) { var co = this.rig.by.core; co.m.copy(this.joints(co.joint, co.def)); }   // (another glass is in its place: the spot stays where it is)
    this.at(bird ? 'core' : 'chest', LENS, this.lens); this.dirAt(bird ? 'core' : 'chest', FW, this.chestF);
    for (var i = 0; i < 2; i++) {
      var s = i ? 'r' : 'l', sx = i ? -1 : 1; b['hand_' + s].getWorldPosition(_h); b['lowerarm_' + s].getWorldPosition(_a); this.fist[s].copy(_h).add(_a.subVectors(_h, _a).normalize().multiplyScalar(bird ? .24 : .30));
      if (bird) { _a.set(JET.x * sx * 1.35, JET.y, JET.z); this.at('boot_' + s, _a, this.jet[s]); this.dirAt('boot_' + s, DN, this.jetD[s]); _a.set(POD.x * sx, POD.y, POD.z); this.at('pod_' + s, _a, this.jet['b' + s]); _a.set(0, -.86, -.5).normalize(); this.dirAt('pod_' + s, _a, this.jetD['b' + s]); }
    }
  };
  SP.dispose = function () { this.a.root.remove(this.rig.group); this.rig.dispose(); this.a.after = null; this.a.onLod = null; this.a.sole = 0; };
  S.wear = function (actor, name, opts) { return new Suit(actor, name, opts); };
  // the rigs' files: S.load(['kittiwake', ...], progress)
  var waits = {}; S.load = function (names, prog) {
    var seen = {}, tot = {}, say = function () { var a = 0, b = 0; for (var k in tot) { a += seen[k] || 0; b += tot[k]; } if (prog) prog(b ? a / b : 1); };
    if (!Rig.wear) { Rig.wear = new T.TextureLoader().load('assets/rigs/wear.webp?v=' + SR.ASSET_V, undefined, undefined, function () {}); Rig.wear.wrapS = Rig.wear.wrapT = T.RepeatWrapping; Rig.wear.anisotropy = 4; }
    return SR.Chars.decoder().then(function () { return Promise.all(names.map(function (n) { return waits[n] || (waits[n] = new Promise(function (ok, no) { var L = new T.GLTFLoader(); if (window.MeshoptDecoder) L.setMeshoptDecoder(window.MeshoptDecoder); L.load('assets/rigs/' + n + '.glb?v=' + SR.ASSET_V, function (g) { Rig.parse(g, n); ok(); }, function (e) { seen[n] = e.loaded; if (e.total) tot[n] = e.total; say(); }, no); })); })); });
  };
})();
