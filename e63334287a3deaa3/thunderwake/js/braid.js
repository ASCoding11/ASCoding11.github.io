/*
 * A braid that swings (TW.Braid): it hangs from the tie at the nape (tools/people/dress.py, hair style 'swept') and lies on the back.
 *   b = TW.Braid(actor, { len, r: how thick, col, at: [x, y, z] from the head joint, on a head of ordinary size })     b.dispose()
 * A string of points that fall, held at the top; three strands are laid round it every frame. One draw.
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, G = TW.G, V3 = T.Vector3, list = [], N = 8, NU = 34, NS = 7, TURN = 3.1, v0 = new V3(), v1 = new V3(), t0 = new V3(), s0 = new V3(), b0 = new V3(), c0 = new V3(), n0 = new V3(), m0 = new T.Matrix4(), H = new V3(), sl = new V3(), sr = new V3(), ch = new V3(), nk = new V3(), lo = new V3(), tex = null;
  function strands() { // fine lines along the hair
    var w = 64, h = 32, d = new Uint8Array(w * h * 4), i, j; for (i = 0; i < w; i++) { var a = .72 + .5 * M.noise2(i * .55, 1.5) * M.noise2(i * 1.7, 8) + .16 * Math.random(); for (j = 0; j < h; j++) { var k = Math.min(1, a * (.93 + .14 * M.noise2(i * .8, j * .25 + 30))) * 255, q = (j * w + i) * 4; d[q] = d[q + 1] = d[q + 2] = k; d[q + 3] = 255; } }
    var t = new T.DataTexture(d, w, h, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 4; t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true; t.userData = { keep: true }; return t;
  }
  function Braid(a, o) {
    o = this.o = Object.assign({ len: .43, r: .0165, col: '#9a5228', tie: '#3a2416', at: [0, .012, -.094] }, o); this.a = a; this.t = 0; this.fresh = 30; var body = null; a.root.traverse(function (q) { if (q.isSkinnedMesh && !body) body = q; }); if (!body) return;
    var b = this.head = a.bones.Head, k = body.skeleton.bones.indexOf(b), inv = body.skeleton.boneInverses[k], hp = new V3().setFromMatrixPosition(m0.copy(inv).invert()), s = this.s = hp.y / 1.66 || 1, L = function (x, y, z) { return new V3(hp.x + x * s, hp.y + y * s, hp.z + z * s).applyMatrix4(inv); };
    this.pin = L(o.at[0], o.at[1], o.at[2]); this.pin2 = L(o.at[0], o.at[1] - .026, o.at[2] - .030); this.cHead = L(0, .09, 0); this.side = L(1, 0, 0).sub(L(0, 0, 0)).normalize(); this.p = []; for (var i = 0; i < N; i++) this.p.push({ x: new V3(), o: new V3() }); this.seg = o.len * s / (N - 2);
    var nv = (NU + 1) * (NS + 1) * 3 + 0, ix = [], uv = [], q, j; for (q = 0; q < 3; q++) for (i = 0; i <= NU; i++) for (j = 0; j <= NS; j++) { uv.push(j / NS * .9 + q * .31, i / NU * 2); if (i < NU && j < NS) { var e = (q * (NU + 1) + i) * (NS + 1) + j; ix.push(e, e + 1, e + NS + 1, e + 1, e + NS + 2, e + NS + 1); } }
    var g = this.g = new T.BufferGeometry(); this.b = new Float32Array(nv * 3); this.n = new Float32Array(nv * 3); this.c = new Float32Array(nv * 3); g.setAttribute('position', new T.BufferAttribute(this.b, 3)); g.setAttribute('normal', new T.BufferAttribute(this.n, 3)); g.setAttribute('color', new T.BufferAttribute(this.c, 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix); this.k0 = TW.col(o.col); this.k1 = TW.col(o.tie); if (!tex) tex = strands();
    this.mat = new T.MeshStandardMaterial({ vertexColors: true, map: tex, roughness: .62, metalness: 0 }); this.mat.onBeforeCompile = function (sh) { TW.R.light(sh); }; this.mat.customProgramCacheKey = function () { return 'braid'; }; this.mesh = new T.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; TW.R.scene.add(this.mesh); list.push(this);
  }
  var BP = Braid.prototype;
  BP.dispose = function () { var i = list.indexOf(this); if (i >= 0) list.splice(i, 1); if (this.mesh.parent) this.mesh.parent.remove(this.mesh); this.g.dispose(); this.mat.dispose(); };
  function out(p, c, r) { v1.subVectors(p, c); var d = v1.lengthSq(); if (d < r * r && d > 1e-9) p.addScaledVector(v1, r / Math.sqrt(d) - 1); }
  BP.sim = function (h) {
    var P = this.p, s = this.s, i, W = this.head.matrixWorld, b = this.a.bones, w = TW.FX.wind || v0.set(0, 0, 0), wx = (w.x || 0) * .10 + (M.noise2(G.time * 1.1, 4) - .5) * 1.4, wz = (w.z || 0) * .10 + (M.noise2(G.time * .9, 12) - .5) * 1.4; H.copy(this.cHead).applyMatrix4(W); b.upperarm_l.getWorldPosition(sl); b.upperarm_r.getWorldPosition(sr); b.spine_03.getWorldPosition(ch); b.spine_02.getWorldPosition(lo); nk.addVectors(sl, sr).multiplyScalar(.5).lerp(ch, .15);
    P[0].o.copy(P[0].x); P[0].x.copy(this.pin).applyMatrix4(W); P[1].o.copy(P[1].x); P[1].x.copy(this.pin2).applyMatrix4(W); for (i = 2; i < N; i++) { var q = P[i]; v0.subVectors(q.x, q.o).multiplyScalar(.955); if (v0.lengthSq() > .06) v0.setLength(.245); q.o.copy(q.x); q.x.add(v0); q.x.y -= 11 * h * h; q.x.x += wx * h * h; q.x.z += wz * h * h; }
    for (var it = 0; it < 6; it++) { for (i = 2; i < N; i++) { var A = P[i - 1].x, B = P[i].x; v0.subVectors(B, A); var d = v0.length() || 1e-6, k = (d - this.seg) / d, f = i === 2 ? 0 : .42; A.addScaledVector(v0, k * f); B.addScaledVector(v0, -k * (1 - f)); if (i > 2) { v0.copy(P[i - 1].x).multiplyScalar(2).sub(P[i - 2].x); B.lerp(v0, .035); } } for (i = 2; i < N; i++) { B = P[i].x; out(B, H, .112 * s); out(B, nk, .185 * s); out(B, sl, .165 * s); out(B, sr, .145 * s); out(B, ch, .222 * s); out(B, lo, .195 * s); } }
  };
  BP.draw = function (dt) {
    var R = this.a.root, P = this.p, i, j, q; if (!R.parent) { this.gone = (this.gone || 0) + 1; this.mesh.visible = false; if (this.gone > 900) this.dispose(); return; } this.gone = 0; this.mesh.visible = R.visible !== false && !this.hide; if (!this.mesh.visible || this.head.matrixWorld.elements[15] !== 1) return; v0.copy(this.pin).applyMatrix4(this.head.matrixWorld);
    if (this.fresh || v0.distanceTo(P[0].x) > 1.4) { for (i = 0; i < N; i++) { P[i].x.copy(v0); P[i].x.y -= i * this.seg; P[i].x.addScaledVector(v1.set(0, 0, -1).applyQuaternion(R.quaternion), .03 * i); P[i].o.copy(P[i].x); } for (i = 0; i < 30; i++) this.sim(1 / 60); this.fresh = 0; } this.t += Math.min(dt, .05); while (this.t > 1 / 60) { this.t -= 1 / 60; this.sim(1 / 60); }
    var s = this.s, r = this.o.r * s, b = this.b, n = this.n, c = this.c, k = 0, kA = this.k0, kB = this.k1; s0.copy(this.side).transformDirection(this.head.matrixWorld); v1.set(1, 0, 0).applyQuaternion(R.quaternion);
    if (!this.F) { this.F = []; for (i = 0; i <= NU; i++) this.F.push({ p: new V3(), s: new V3(), b: new V3() }); }
    for (i = 0; i <= NU; i++) { // where the middle of it is, and which way it faces
      var u = i / NU, e = u * (N - 1), a = Math.min(N - 2, Math.floor(e)), f = e - a, p0 = P[Math.max(0, a - 1)].x, p1 = P[a].x, p2 = P[a + 1].x, p3 = P[Math.min(N - 1, a + 2)].x, f2 = f * f, f3 = f2 * f, O = this.F[i]; O.p.set(0, 0, 0).addScaledVector(p0, -.5 * f3 + f2 - .5 * f).addScaledVector(p1, 1.5 * f3 - 2.5 * f2 + 1).addScaledVector(p2, -1.5 * f3 + 2 * f2 + .5 * f).addScaledVector(p3, .5 * f3 - .5 * f2);
      t0.set(0, 0, 0).addScaledVector(p0, -1.5 * f2 + 2 * f - .5).addScaledVector(p1, 4.5 * f2 - 5 * f).addScaledVector(p2, -4.5 * f2 + 4 * f + .5).addScaledVector(p3, 1.5 * f2 - f).normalize(); c0.lerpVectors(s0, v1, M.sat(u * 2)); O.b.crossVectors(t0, c0).normalize(); O.s.crossVectors(O.b, t0).normalize();
    }
    for (q = 0; q < 3; q++) for (i = 0; i <= NU; i++) {
      u = i / NU; O = this.F[i]; var ph = u * TURN * 6.283 + q * 2.0944, tp = u < .84 ? 1 - .38 * u : u < .90 ? .40 : (1 - (u - .90) / .10) * .62 + .02, op = u < .05 ? u / .05 : u < .82 ? 1 : Math.max(.12, 1 - (u - .82) / .04), A_ = 1.02 * r * (1 - .3 * u) * op, B_ = .62 * r * (1 - .3 * u) * op, R_ = r * tp * (u < .84 ? 1 + .05 * Math.sin(ph * 2) : 1.35), sx = Math.sin(ph) * A_, bz = Math.sin(ph * 2) * B_, dv = .72 + .28 * M.sat(.5 - bz / (B_ + 1e-6) * .5 + (op < 1 ? .3 : 0)), tie = u > .845 && u < .895; c0.copy(O.p).addScaledVector(O.s, sx).addScaledVector(O.b, bz);
      for (j = 0; j <= NS; j++) { var w = j / NS * 6.283, cs = Math.cos(w), sn = Math.sin(w); n0.set(0, 0, 0).addScaledVector(O.s, cs).addScaledVector(O.b, sn); b[k] = c0.x + n0.x * R_; b[k + 1] = c0.y + n0.y * R_; b[k + 2] = c0.z + n0.z * R_; n[k] = n0.x; n[k + 1] = n0.y; n[k + 2] = n0.z; var K = tie ? kB : kA, l = tie ? 1 : dv * (1 + .18 * Math.sin(q * 2.2)); c[k] = K.r * l; c[k + 1] = K.g * l; c[k + 2] = K.b * l; k += 3; }
    }
    var at = this.g.attributes; at.position.needsUpdate = at.normal.needsUpdate = at.color.needsUpdate = true;
  };
  TW.Braid = function (a, o) { return new Braid(a, o); }; TW.Braid.clear = function () { list.slice().forEach(function (b) { b.dispose(); }); };
  TW.on('ribbons', function (dt) { if (!G.paused) for (var i = list.length - 1; i >= 0; i--) list[i].draw(dt || .016); });
})();
