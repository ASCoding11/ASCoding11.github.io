/*
 * A cloth over somebody's head (TW.Veil), moved as cloth: a ring of it is pinned to the crown, the rest hangs, swings and lies on head and shoulders.
 *   v = TW.Veil(actor, { len: metres down the front, back: down the back, open: true = the face is left out, col, hem, a: how thick })
 *   v.off(dir)  it comes away and falls · v.lift 0..1 the front thrown back · v.show(on) · v.dispose()
 */
(function () {
  'use strict';
  var T = THREE, M = TW.M, G = TW.G, V3 = T.Vector3, list = [], NA = 26, NR = 9, v0 = new V3(), v1 = new V3(), m0 = new T.Matrix4(), q0 = new T.Quaternion();
  function Veil(a, o) {
    o = Object.assign({ len: .52, back: .74, col: '#cfc4b0', hem: '#a8432f', a: .93 }, o); this.a = a; this.o = o; this.lift = 0; this.gone = 0; this.t = 0; this.on = true; var me = this, i, r, body = null; a.root.traverse(function (q) { if (q.isSkinnedMesh && !body) body = q; });
    // where the crown is, in the head's own axes: worked out on the body as it was bound
    var b = a.bones.Head, k = body.skeleton.bones.indexOf(b), inv = body.skeleton.boneInverses[k], bind = m0.copy(inv).invert(), hp = new V3().setFromMatrixPosition(bind), s = this.s = hp.y / 1.66 || 1; this.head = b; this.inv = inv.clone(); this.hp = hp;
    var L = function (x, y, z) { return new V3(hp.x + x * s, hp.y + y * s, hp.z + z * s).applyMatrix4(inv); }; this.pin = []; this.cHead = L(0, .105, .012); this.cJaw = L(0, .02, .055); this.up = L(0, .2, 0).sub(L(0, 0, 0)).normalize();
    var P = this.p = [], ang = this.ang = [], rest = this.rest = []; for (r = 0; r < NR; r++) for (i = 0; i < NA; i++) { var A = i / NA * Math.PI * 2, f = .5 + .5 * Math.cos(A); P.push({ x: new V3(), o: new V3(), len: M.lerp(o.back, o.len, f * f) * s / (NR - 2) * (r > 1 ? 1 : .6) }); if (!r) this.pin.push(L(Math.sin(A) * .060, .268 - .008 * (1 - f), -.026 + Math.cos(A) * .070)); if (r === 1) this.pin.push(L(Math.sin(A) * .114, .196 - .02 * (1 - f), -.006 + Math.cos(A) * .134)); }
    var ix = [], uv = [], col = [], c0 = TW.col(o.col), c1 = TW.col(o.hem); for (r = 0; r < NR - 1; r++) for (i = 0; i < NA; i++) { var A2 = Math.min(i, NA - i) / NA * 6.283; if (o.open && r > 0 && (i < NA * .17 || i >= NA * .83)) continue; var q = r * NA + i, n = r * NA + (i + 1) % NA; ix.push(q, q + NA, n, n, q + NA, n + NA); } this.top = P.length; for (i = 0; i < NA; i++) ix.push(this.top, i, (i + 1) % NA);
    for (r = 0; r < NR; r++) for (i = 0; i < NA; i++) { uv.push(i / NA * 5, r * .3); var c = r === NR - 1 ? c1 : c0, k2 = (r === 0 ? .9 : 1) * (1 - (i & 1) * .22 * Math.min(1, r / 5)); col.push(c.r * k2, c.g * k2, c.b * k2); } uv.push(0, 0); col.push(c0.r, c0.g, c0.b);
    var g = this.g = new T.BufferGeometry(); this.b = new Float32Array((P.length + 1) * 3); g.setAttribute('position', new T.BufferAttribute(this.b, 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(ix);
    this.mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .92, metalness: 0, transparent: o.a < 1, opacity: o.a }); this.mat.onBeforeCompile = function (sh) { TW.R.light(sh); }; this.mat.customProgramCacheKey = function () { return 'veil'; }; this.mesh = new T.Mesh(g, this.mat); this.mesh.frustumCulled = false; this.mesh.castShadow = true; this.mesh.renderOrder = 2; TW.R.scene.add(this.mesh); list.push(this); this.reset(); if (a.braid) a.braid.hide = true;
  }
  var VP = Veil.prototype;
  VP.reset = function () { this.fresh = 40; };
  VP.show = function (on) { this.on = on; this.mesh.visible = on; if (on) this.reset(); };
  VP.off = function (dir) { if (this.gone) return; this.gone = .001; if (this.a.braid) { this.a.braid.hide = false; this.a.braid.fresh = 1; } for (var i = 0; i < this.p.length; i++) { var p = this.p[i], k = .06 + .05 * Math.random(); p.o.copy(p.x).addScaledVector(dir || v0.set(0, 0, 0), -k); p.o.y -= .05; } };
  VP.dispose = function () { var i = list.indexOf(this); if (i >= 0) list.splice(i, 1); if (this.a.braid) this.a.braid.hide = false; if (this.mesh.parent) this.mesh.parent.remove(this.mesh); this.g.dispose(); this.mat.dispose(); };
  function out(p, c, r) { v1.subVectors(p, c); var d = v1.lengthSq(); if (d < r * r && d > 1e-9) p.addScaledVector(v1, (r / Math.sqrt(d) - 1)); }
  var H = new V3(), J = new V3(), sl = new V3(), sr = new V3(), ch = new V3(), nk = new V3();
  VP.sim = function (h) {
    var P = this.p, s = this.s, i, r, q, W = this.head.matrixWorld, b = this.a.bones, g = -9 * h * h, wx = (M.noise2(G.time * .7, 3) - .5) * h * h * 5, wz = (M.noise2(G.time * .6, 9) - .5) * h * h * 5, pin = !this.gone, fr = pin ? .93 : .965;
    H.copy(this.cHead).applyMatrix4(W); J.copy(this.cJaw).applyMatrix4(W); b.upperarm_l.getWorldPosition(sl); b.upperarm_r.getWorldPosition(sr); b.spine_03.getWorldPosition(ch); nk.addVectors(sl, sr).multiplyScalar(.5).lerp(ch, .15); var fl = this.a.root.position.y + .02;
    for (i = 0; i < P.length; i++) { q = P[i]; if (pin && i < NA * 2) { q.o.copy(q.x); q.x.copy(this.pin[i]).applyMatrix4(W); continue; } v0.subVectors(q.x, q.o).multiplyScalar(fr); if (v0.lengthSq() > .09) v0.setLength(.3); q.o.copy(q.x); q.x.add(v0); q.x.y += g; q.x.x += wx; q.x.z += wz; }
    for (var it = 0; it < 5; it++) {
      for (r = 1; r < NR; r++) for (i = 0; i < NA; i++) { var a = P[(r - 1) * NA + i], c = P[r * NA + i], fa = pin && r < 3 ? 0 : .5, L = c.len; if (r === 1 && pin) continue; v0.subVectors(c.x, a.x); var d = v0.length() || 1e-6, k = (d - L) / d; a.x.addScaledVector(v0, k * fa); c.x.addScaledVector(v0, -k * (1 - fa)); }
      for (r = 2; r < NR; r++) for (i = 0; i < NA; i++) { a = P[r * NA + i]; c = P[r * NA + (i + 1) % NA]; L = s * (.034 + .010 * r); v0.subVectors(c.x, a.x); d = v0.length() || 1e-6; if (d > L || d < L * .55) { k = (d - (d > L ? L : L * .55)) / d * .45; a.x.addScaledVector(v0, k); c.x.addScaledVector(v0, -k); } }
      for (i = pin ? NA * 2 : 0; i < P.length; i++) { q = P[i].x; if (pin || this.gone < .25) { out(q, H, .136 * s); out(q, J, .118 * s); out(q, sl, .118 * s); out(q, sr, .118 * s); out(q, nk, .15 * s); out(q, ch, .19 * s); } if (q.y < fl) { q.y = fl; P[i].o.lerp(q, .5); } }
    }
  };
  VP.draw = function (dt) {
    if (!this.on || this.a.root.visible === false) { this.mesh.visible = false; return; } this.mesh.visible = true; var P = this.p, i; if (this.head.matrixWorld.elements[15] !== 1) return;
    v0.setFromMatrixPosition(this.head.matrixWorld); v1.set(0, 0, 1).transformDirection(this.a.root.matrixWorld); // put down somewhere else (sat down in the frames just after a cut, say), or turned on the spot: hang it afresh, or it flies out like a board
    if (!this.gone && this.last && !(this.fresh > 0)) { // the head got away from the cloth (sat down in one frame, a shove): bring it along, all but a little, or it ends up standing above the head
      v1.subVectors(v0, this.last); var far = v1.length(), lag = .02 + 3.2 * Math.min(dt, .05); if (far > lag) { v1.multiplyScalar(1 - lag / far); for (i = NA * 2; i < P.length; i++) { P[i].x.add(v1); P[i].o.add(v1); } } v1.set(0, 0, 1).transformDirection(this.a.root.matrixWorld);
      for (i = P.length - NA, far = 0; i < P.length; i++) far += P[i].x.y; if (far / NA > v0.y + .03) this.fresh = 1;
    }
    if (this.fresh > 0 || !this.gone && this.last && (v0.distanceTo(this.last) > (this.hung++ < 6 ? .05 + 2.5 * dt : .14 + 9 * dt) || v1.dot(this.ahead) < Math.cos(Math.min(1.4, .3 + 13 * dt)))) { var W = this.head.matrixWorld; { for (i = 0; i < P.length; i++) { var r = Math.floor(i / NA), A = (i % NA) / NA * 6.283; if (r < 2) P[i].x.copy(this.pin[i]).applyMatrix4(W); else { P[i].x.copy(P[i - NA].x); v1.setFromMatrixPosition(W); P[i].x.x += (P[i].x.x - v1.x) * .16; P[i].x.z += (P[i].x.z - v1.z) * .16; P[i].x.y -= P[i].len; } P[i].o.copy(P[i].x); } for (var n = 0; n < 80; n++) { this.sim(1 / 60); if (n < 70) for (i = 0; i < P.length; i++) P[i].o.lerp(P[i].x, .3); } this.fresh = this.hung = 0; } } (this.ahead = this.ahead || new V3()).set(0, 0, 1).transformDirection(this.a.root.matrixWorld);
    (this.last = this.last || new V3()).setFromMatrixPosition(this.head.matrixWorld); this.t += Math.min(dt, .05); while (this.t > 1 / 60) { this.t -= 1 / 60; this.sim(1 / 60); }
    if (this.gone) { this.gone += dt; if (this.gone > 7) { this.dispose(); return; } if (this.gone > 5.5) { this.mat.transparent = true; this.mat.opacity = this.o.a * (7 - this.gone) / 1.5; } }
    var b = this.b, x = 0, y = 0, z = 0; for (i = 0; i < P.length; i++) { var p = P[i].x; b[i * 3] = p.x; b[i * 3 + 1] = p.y; b[i * 3 + 2] = p.z; if (i < NA) { x += p.x; y += p.y; z += p.z; } } v0.copy(this.up).transformDirection(this.head.matrixWorld).multiplyScalar(.012 * this.s); i = this.top * 3; b[i] = x / NA + v0.x; b[i + 1] = y / NA + v0.y; b[i + 2] = z / NA + v0.z; this.g.attributes.position.needsUpdate = true; this.g.computeVertexNormals();
  };
  TW.Veil = function (a, o) { return new Veil(a, o); }; TW.Veil.cut = function () { list.forEach(function (v) { if (!v.gone) v.reset(); }); }; TW.Veil.list = list; TW.Veil.clear = function () { list.slice().forEach(function (v) { v.dispose(); }); };
  TW.on('ribbons', function (dt) { if (!G.paused) for (var i = list.length - 1; i >= 0; i--) list[i].draw(dt || .016); });
})();
