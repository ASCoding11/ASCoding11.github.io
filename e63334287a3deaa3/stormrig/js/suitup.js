/*
 * Putting the Kittiwake on (SR.SuitUp). Eight jointed arms on the gantry fetch the plates from its racks, carry them round Kit, line
 * them up a hand's breadth off, and press them home: boots first, helmet last. The small plates between unfold by themselves.
 *
 *   st = SR.Build.statue('kittiwake', x, y, z, yaw, { body: true })     somebody standing in the frame
 *   su = SR.SuitUp(st) · yield su.play('feet' | 'legs' | 'hips' | 'waist' | 'chest' | 'pods' | 'arms' | 'helm', rate) · su.apart(rate): off again
 *   su.whole() everything on, now · su.end() · su.wide 0..1: how far the arms keep out of the way
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, F = SR.FX, V3 = T.Vector3, Q4 = T.Quaternion, SIDE = /\*/;
  // [plate(s): '*' is the left one, then the right a moment later · when · how long · how: arm, grow (unfolds from beside itself), flip
  //  · what comes with it, in one piece · from: only for grow and flip, or a place of its own to come from]
  var PLAN = {
    feet: [['boot*', 0, 1.0, 'arm'], ['ankle*', .86, .28, 'grow', 0, [0, .07, 0]], ['toe*', .80, .40, 'flip', 0, [0, .13, .10], [-1.3, 0, 0]]],
    legs: [['calf*', 0, .95, 'arm'], ['shin*', .26, .95, 'arm'], ['thigh*', .50, 1.0, 'arm'], ['knee*', .78, .85, 'arm'], ['flapin*', 1.16, .34, 'grow', 0, [0, .10, -.02]], ['flapout*', 1.22, .34, 'grow', 0, [0, .10, -.02]]],
    hips: [['seat*', 0, .8, 'arm'], ['belt', .20, .85, 'arm'], ['hip0*', .34, .8, 'arm'], ['prow', .62, .7, 'arm'], ['hip1*', 1.06, .3, 'grow', 0, [0, .10, 0]]],
    waist: [['small2', 0, .32, 'grow', 0, [0, -.07, 0]], ['flank2*', .04, .32, 'grow', 0, [0, -.07, 0]], ['belly2', .08, .32, 'grow', 0, [0, -.07, 0]], ['small1', .13, .32, 'grow', 0, [0, -.07, 0]], ['flank1*', .17, .32, 'grow', 0, [0, -.07, 0]], ['belly1', .21, .32, 'grow', 0, [0, -.07, 0]], ['small0', .26, .32, 'grow', 0, [0, -.07, 0]], ['flank0*', .30, .32, 'grow', 0, [0, -.07, 0]], ['belly0', .34, .32, 'grow', 0, [0, -.07, 0]]],
    chest: [['back*', 0, 1.0, 'arm', ['sprat*']], ['spine', .30, .9, 'arm'], ['rib*', .30, .9, 'arm'], ['chest*', .58, 1.05, 'arm'], ['collar', 1.30, .5, 'flip', 0, [0, .34, -.06], [.3, 0, 0]], ['core', 1.20, 1.45, 'arm', ['shade_l', 'shade_r']]],
    pods: [['pod*', 0, 1.15, 'arm', ['vane0*', 'vane1*'], [.20, .85, -.55]]],
    arms: [['feather0*', 0, .34, 'grow', 0, [-.10, .06, 0]], ['feather1*', .12, .34, 'grow', 0, [-.08, .04, 0]], ['feather2*', .24, .34, 'grow', 0, [-.07, .04, 0]], ['uparm*', .20, .9, 'arm'], ['fore*', .55, 1.0, 'arm', ['forka*', 'forkb*', 'knuckle*']], ['elbow*', 1.36, .28, 'grow', 0, [.04, -.05, .02]], ['hand*', 1.42, .24, 'grow', 0, [-.05, .06, -.02]]].concat(
      ['thumb1', 'index0', 'middle0', 'ring0', 'pinky0', 'thumb2', 'index1', 'middle1', 'ring1', 'pinky1', 'index2', 'middle2', 'ring2', 'pinky2'].map(function (n, i) { return [n + '*', 1.58 + i * .045, .16, 'grow', 0, [-.012, .03, -.01]]; })),
    helm: [['helm', 0, 1.15, 'arm', ['brow'], [0, .62, -.50], [-.8, 0, 0]], ['cheek*', .98, .36, 'flip', 0, [.12, 0, -.02], [0, .9, 0]], ['chin', 1.14, .34, 'flip', 0, [0, -.12, .05], [.8, 0, 0]]]
  };
  SR.SuitUp = function (st, o) {
    o = o || {}; var suit = st.suit, by = st.by, root = st.actor.root, U = { wide: 0, items: [], busy: 0 }, Q0 = new Q4(), eu = new T.Euler(), a0 = new V3(), a1 = new V3(), a2 = new V3(), a3 = new V3(), q0 = new Q4(), lastClamp = 0, t = 0;
    var mid = function (d) { return d.midV || (d.midV = Array.isArray(d.mid) ? new V3().fromArray(d.mid) : d.mid.clone()); };

    // ---- the arms: two links and a grab, eight of them, drawn in three calls
    var BX = 1.36, BZ = -1.42, L1 = 1.16, L2 = 1.12, arms = [], grp = new T.Group(), junk = [], mat = SR.Build.lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: .46, metalness: .3 }));
    function tint(g, hex) { var c = SR.col(hex), n = g.attributes.position.count, a = new Float32Array(n * 3); for (var i = 0; i < n; i++) { a[i * 3] = c.r; a[i * 3 + 1] = c.g; a[i * 3 + 2] = c.b; } g.setAttribute('color', new T.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g; }
    function box(w, h, d, x, y, z, hex) { return tint(new T.BoxGeometry(w, h, d).translate(x, y, z), hex); } function cyl(r0, r1, h, x, y, z, hex, ax) { var g = new T.CylinderGeometry(r0, r1, h, 14); if (ax) g.rotateX(Math.PI / 2); return tint(g.translate(x, y, z), hex); }
    var ST = 0x2b333b, OR = 0xe8541a, BR = 0xb9bec4, merge = function (l) { var g = new T.BufferGeometry(); ['position', 'normal', 'color'].forEach(function (k) { var n = 0, o = 0; l.forEach(function (x) { n += x.attributes[k].array.length; }); var a = new Float32Array(n); l.forEach(function (x) { a.set(x.attributes[k].array, o); o += x.attributes[k].array.length; }); g.setAttribute(k, new T.BufferAttribute(a, 3)); }); l.forEach(function (x) { x.dispose(); }); junk.push(g); return g; };
    var gA = merge([cyl(.064, .064, .15, 0, 0, 0, OR, 1), box(.070, L1 - .10, .085, 0, L1 / 2, 0, ST), box(.030, L1 - .3, .10, .035, L1 / 2, 0, ST), cyl(.017, .017, L1 * .62, -.058, L1 * .40, 0, BR), cyl(.027, .027, L1 * .34, -.058, L1 * .28, 0, ST), box(.074, .035, .090, 0, .16, 0, OR), box(.074, .035, .090, 0, L1 - .16, 0, OR)]);
    var gB = merge([cyl(.050, .050, .13, 0, 0, 0, OR, 1), box(.050, L2 - .10, .062, 0, L2 / 2, 0, ST), cyl(.012, .012, L2 * .6, -.043, L2 * .42, 0, BR), cyl(.020, .020, L2 * .3, -.043, L2 * .27, 0, ST), box(.054, .026, .068, 0, L2 - .13, 0, OR)]);
    var gC = merge([cyl(.032, .040, .07, 0, -.035, 0, ST), cyl(.044, .044, .022, 0, .010, 0, OR), box(.014, .085, .026, .034, .052, 0, BR), box(.014, .085, .026, -.034, .052, 0, BR), box(.026, .085, .014, 0, .052, .034, BR), box(.026, .085, .014, 0, .052, -.034, BR)]);
    var iA = new T.InstancedMesh(gA, mat, 8), iB = new T.InstancedMesh(gB, mat, 8), iC = new T.InstancedMesh(gC, mat, 8); [iA, iB, iC].forEach(function (m) { m.frustumCulled = false; m.castShadow = true; grp.add(m); }); SR.G.level.root.add(grp); mat.envMapIntensity = .7;
    for (var i = 0; i < 8; i++) { var s = i & 1 ? -1 : 1, h = .52 + (i >> 1) * .60; arms.push({ s: s, base: new V3(BX * s, h, BZ + .10), rest: new V3((BX - .22) * s, h + .30, BZ + .62), tip: new V3((BX - .22) * s, h + .30, BZ + .62), v: new V3(), to: new V3(), n: new V3(-s, 0, .4).normalize(), nt: new V3(-s, 0, .4).normalize(), free: 0, it: null }); arms[i].to.copy(arms[i].rest); }
    var mX = new T.Matrix4(), e0 = new V3(), e1 = new V3(), e2 = new V3(), el = new V3(), pole = new V3();
    function link(im, i, p, d, side) { e1.copy(d).normalize(); e2.crossVectors(side, e1).normalize(); e0.crossVectors(e1, e2).normalize(); mX.makeBasis(e0, e1, e2).setPosition(p); mX.premultiply(root.matrixWorld); im.setMatrixAt(i, mX); }
    function drawArms(dt) {
      for (var i = 0; i < 8; i++) {
        var a = arms[i]; if (!a.it) { a.to.copy(a.rest); a.to.x += a.s * .35 * U.wide; a.to.z -= .25 * U.wide; a.to.y += Math.sin(t * 1.1 + i) * .012; a.nt.set(-a.s, -.1, .5).normalize(); }
        // quick, and it settles: a servo, not a balloon
        var w = a.it ? 24 : 9; for (var k = 0; k < 3; k++) { var c = 'xyz'[k], x = a.tip[c] - a.to[c]; a.v[c] += (-w * w * x - 2 * .86 * w * a.v[c]) * dt; a.tip[c] += a.v[c] * dt; } a.n.lerp(a.nt, 1 - Math.exp(-dt * (a.it ? 16 : 6))).normalize();
        // wrist, then two links between it and the post
        a0.copy(a.tip).addScaledVector(a.n, -.095); a1.subVectors(a0, a.base); var d = M.clamp(a1.length(), .25, L1 + L2 - .02); a1.normalize(); var ca = M.clamp((L1 * L1 + d * d - L2 * L2) / (2 * L1 * d), -1, 1), sa = Math.sqrt(1 - ca * ca); pole.set(a.s * .9, .75, -.15); pole.addScaledVector(a1, -pole.dot(a1)).normalize(); el.copy(a.base).addScaledVector(a1, L1 * ca).addScaledVector(pole, L1 * sa);
        a2.crossVectors(a1, pole); link(iA, i, a.base, a3.subVectors(el, a.base), a2); link(iB, i, el, a3.subVectors(a0, el), a2); link(iC, i, a.tip, a.n, Math.abs(a.n.y) > .9 ? e0.set(1, 0, 0) : e0.set(0, 1, 0));
      }
      iA.instanceMatrix.needsUpdate = iB.instanceMatrix.needsUpdate = iC.instanceMatrix.needsUpdate = true;
    }

    // ---- the plates
    function sides(n) { return SIDE.test(n) ? [n.replace('*', '_l'), n.replace('*', '_r')] : [n]; }
    function big(d) { return Math.cbrt(d.size[0] * d.size[1] * d.size[2]); }
    function item(n, side, r, at, rate, rev) {
      var p = by[n], d = p.def, m = mid(d), s = side || (m.x < -.01 ? -1 : m.x > .01 ? 1 : at % 2 < 1 ? 1 : -1), it = { n: n, p: p, d: d, m: m, s: s, how: r[3], D: r[2] / rate, t: -at, rev: rev, k: 0, mates: [], from: new V3(), via: new V3(), pre: new V3(), q: new Q4(), big: big(d) };
      if (r[4]) r[4].forEach(function (x) { sides(x).forEach(function (y) { if (!SIDE.test(x) || y.slice(-2) === n.slice(-2)) it.mates.push(by[y]); }); });
      if (r[3] === 'arm') { // out of the racks behind, round to the side it belongs on, and a hand's breadth off
        if (r[5]) it.from.set(r[5][0] * s, r[5][1], r[5][2]); else it.from.set(1.42 * s, M.clamp(m.y + .15, .35, 2.0), -1.18).sub(m); it.pre.copy(d.out).multiplyScalar(.10 + it.big * .16); it.via.copy(d.out).multiplyScalar(.62).add(a0.set(.42 * s, .10, 0)); if (r[5]) it.via.copy(it.from).multiplyScalar(.6).addScaledVector(d.out, .3); if (r[6]) eu.set(r[6][0], r[6][1] * s, r[6][2] * s); else eu.set(.5 * (d.out.y || .2), -1.5 * s + (d.out.z < 0 ? 1.2 * s : 0), .5 * s); it.q.setFromEuler(eu);
      } else { it.from.set((r[5][0] || 0) * s, r[5][1], r[5][2]); if (r[6]) { eu.set(r[6][0], r[6][1] * s, r[6][2] * s); it.q.setFromEuler(eu); } } return it;
    }
    // an arm that is free by then, on the right side, nearest in height
    function hire(it, at) { var best = null, bs = 1e9; arms.forEach(function (a) { if (a.s !== it.s || a.free > Math.max(.01, at - .16)) return; var s = Math.abs(a.base.y - it.m.y) + (at - a.free > 1 ? 0 : .3); if (s < bs) { bs = s; best = a; } }); if (best) { best.free = at + it.D + .12; it.arm = best; } }
    function clamp(it) {
      var k = M.clamp(it.big / .16, .15, 1.2); suit.at(it.n, a0.copy(it.m).addScaledVector(it.d.out, it.big * .4), a1); suit.dirAt(it.n, it.d.out, a2); if (it.how === 'arm') { F.sparks(a1.x, a1.y, a1.z, a2.x, a2.y + .2, a2.z, Math.round(4 + 5 * k), { speed: 2.4 }); F.steam(a1.x, a1.y, a1.z, a2.multiplyScalar(.9), .10 * k, 1); st.actor.flinch(-it.s, 0, .10 * k); SR.Cam.shake(.05 * k); }
      if (!SR.Audio) return; if (it.how === 'grow') { SR.Audio.at('ratchet', a1, { vol: .30, rate: M.rnd(1.3, 1.8) }); return; } if (t - lastClamp < .05) return; lastClamp = t; SR.Audio.at('suitClamp', a1, { vol: .45 + .4 * k, rate: 1.28 - .3 * k + M.rnd(-.05, .05) }); SR.haptic('tick', k);
    }
    function pose(it) {
      var p = it.p, x = M.sat(it.t / it.D), k = it.rev ? 1 - x : x, u; if (it.how === 'arm') {
        var a = M.smooth(M.sat(k / .66)), b = M.inCubic(M.sat((k - .80) / .20)); u = 1 - a; p.pos.set(0, 0, 0).addScaledVector(it.from, u * u).addScaledVector(it.via, 2 * a * u).addScaledVector(it.pre, a * a).multiplyScalar(1).addScaledVector(it.pre, -b * a * a); if (k > .8) p.pos.copy(it.pre).multiplyScalar(1 - b); if (k > .66 && k < .8) p.pos.x += Math.sin(t * 60) * .0012; p.rot.copy(it.q).slerp(Q0, M.smooth(M.sat(k / .60))); p.scale = M.sat(k * 9);
      } else if (it.how === 'grow') { u = M.back(k); p.pos.copy(it.from).multiplyScalar(1 - u); p.rot.copy(Q0); p.scale = M.lerp(.25, 1, u); }
      else { u = M.smooth(M.sat(k / .7)) * .82 + M.inCubic(M.sat((k - .6) / .4)) * .18; p.pos.copy(it.from).multiplyScalar(1 - u); p.rot.copy(it.q).slerp(Q0, u); p.scale = M.sat(k * 8); }
      if (it.t >= it.D) { if (it.rev) { p.on = false; } p.pos.set(0, 0, 0); p.rot.copy(Q0); p.scale = 1; } else p.on = it.t > 0 || it.rev;
      it.mates.forEach(function (f) { f.on = p.on; a0.subVectors(f.def.pivot, p.def.pivot); f.pos.copy(a0).multiplyScalar(p.scale).applyQuaternion(p.rot).sub(a0).add(p.pos); f.rot.copy(p.rot); f.scale = p.scale; });
      if (it.arm) { // the grab holds the outside of the plate
        var g = it.arm; if (it.t > -.30 && it.t < it.D + .02 && g.it !== it && (!g.it || g.it.t > g.it.D)) g.it = it; if (g.it === it) { a0.copy(it.d.out).applyQuaternion(p.rot); a1.copy(it.m).sub(p.def.pivot).applyQuaternion(p.rot).add(p.def.pivot).add(p.pos).addScaledVector(a0, it.d.size[2] * .5 + .02); a1.applyMatrix4(suit.jointM(p.joint)); a0.transformDirection(suit.jointM(p.joint)); g.to.copy(a1); g.nt.copy(a0).negate(); if (it.t > it.D + .10) g.it = null; }
      }
    }
    var keep = suit.build; suit.build = function (su, dt) {
      if (keep) keep(su, dt); t += dt; var n = 0; for (var i = 0; i < U.items.length; i++) { var it = U.items[i], was = it.t; it.t += dt; if (was < 0 && it.t >= 0 && it.how === 'arm' && SR.Audio && it.big > .12 && Math.random() < .7) SR.Audio.at('suitSlide', root.position, { vol: .28, rate: M.rnd(.9, 1.3) }); if (it.t > it.D + .14 && !(it.arm && it.arm.it === it)) { if (!it.done) { pose(it); } it.gone = 1; continue; } pose(it); if (it.t >= it.D && !it.done) { it.done = 1; if (!it.rev) clamp(it); else if (it.how === 'arm' && SR.Audio && Math.random() < .5) SR.Audio.at('suitClamp', root.position, { vol: .25, rate: 1.5 }); } n++; }
      if (n < U.items.length) U.items = U.items.filter(function (x) { return !x.gone; }); arms.forEach(function (a) { a.free = Math.max(0, a.free - dt); });
    };
    U.play = function (names, rate, rev) { rate = rate || 1; var end = 0, h = { done: false }, off = 0; (Array.isArray(names) ? names : [names]).forEach(function (nm, q) { var far = 0; PLAN[nm].forEach(function (r) { sides(r[0]).forEach(function (n, j) { var s = SIDE.test(r[0]) ? (j ? -1 : 1) : 0, at = off + (r[1] + j * (r[3] === 'arm' ? .13 : .03)) / rate, it = item(n, s, r, at, rate, rev); if (it.how === 'arm') hire(it, at); U.items.push(it); far = Math.max(far, at + it.D); }); }); end = Math.max(end, far); off = rev ? off + .10 : far - .25 / rate; }); h.t = end; SR.run(function* () { var q = 0; yield function (dt) { q += dt; return q >= end; }; h.done = true; }, 'suitup'); return h; };
    U.apart = function (rate) { return U.play(['helm', 'arms', 'pods', 'chest', 'waist', 'hips', 'legs', 'feet'], rate || 1.8, true); };
    U.whole = function () { SR.stopScripts('suitup'); U.items = []; arms.forEach(function (a) { a.it = null; }); suit.rig.plates.forEach(function (p) { p.on = true; p.pos.set(0, 0, 0); p.rot.copy(Q0); p.scale = 1; }); };
    var keepD = st.draw; st.draw = function (al, dt) { keepD.call(st, al, dt); drawArms(Math.min(dt, 1 / 25)); };
    U.end = function () { if (U.over) return; U.over = 1; grp.removeFromParent(); junk.forEach(function (g) { g.dispose(); }); mat.dispose(); suit.build = keep; st.draw = keepD; };
    U.arms = arms; U.grp = grp; return U;
  };
})();
