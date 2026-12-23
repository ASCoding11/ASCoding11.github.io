/*
 * Wet Paint: a fake on the wall (WP.Fake): the copy somebody painted at the easel (js/paint.js), still wet.
 *
 *   var f = new WP.Fake(scene, p, seed, copy, dye, lit)    p: the picture it covers (world.pictures), copy: from WP.easel.copy(),
 *                                                     dye(runs), if given, recolours the runs (js/locker.js), never their shape or timing
 *                                                     lit: what the light there leaves of the colours (js/world.js: lit), or null
 *   f.show(k)      unrolled over the original this far, 0 to 1
 *   f.wet(k)       0 fresh, 1 ruined: it sags, runs down the wall and makes a pool on the floor
 *   f.age, f.holds seconds since it was hung, and how many it lasts before it runs (js/heist.js counts)
 *   f.flaw         the part of it that is clearly the wrong colour (js/paint.js), or ''; a guard who looks closely can tell
 *   f.free()       take it away again
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP, T = THREE, MAP = WP.MAP, ART = WP.ART, PI = Math.PI;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }

  // Three layers: the copy over the picture (unrolled from left to right by show(p)), the drips down the wall, the pool on the floor
  function Fake(scene, p, seed, copy, dye, lit) {
    var d = ART.WORKS[p.id], r = ART.rng(seed), w = 288, h = Math.round(w * d.h / d.w), i;
    if (h > 420) { w = Math.round(w * 420 / h); h = 420; }
    this.p = p; this.d = d; this.w = w; this.h = h; this.age = 0; this.holds = copy.holds; this.flaw = copy.flaw || ''; this.eyed = 0; this.k = 0; this.drawn = -1; this.noticed = false; this.seen = 0; this.done = false; this.group = new T.Group(); this.scene = scene;
    var a = Math.atan2(p.nx, p.nz); this.group.position.set(p.x, p.y, p.z); this.group.rotation.y = a; scene.add(this.group);
    function canvas(cw, ch) { var c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; }
    function tex(c) { var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
    this.src = WP.easel.look(copy, w, h); var g = this.src.getContext('2d');
    g.globalAlpha = 0.16; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w * 0.62, 0); g.lineTo(w * 0.8, 0); g.lineTo(w * 0.42, h); g.lineTo(w * 0.24, h); g.fill(); g.beginPath(); g.moveTo(w * 0.86, 0); g.lineTo(w * 0.9, 0); g.lineTo(w * 0.52, h); g.lineTo(w * 0.48, h); g.fill(); g.globalAlpha = 1;       // a wet shine
    this.out = canvas(w, h); this.out.getContext('2d').drawImage(this.src, 0, 0); this.map = tex(this.out);
    this.geo = new T.PlaneGeometry(1, 1); this.face = new T.Mesh(this.geo, new T.MeshBasicMaterial({ map: this.map })); this.face.position.z = p.face + 0.006; this.group.add(this.face);
    this.roll = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, d.h + 0.05, 12), new T.MeshBasicMaterial({ color: lin('#efe6d2') })); this.roll.position.z = p.dep + 0.03; this.group.add(this.roll);
    // the runs: where each starts, how wide, how far it gets, and how long it waits; its colour is the picture's own
    var all = g.getImageData(0, 0, w, h).data; this.runs = []; for (i = 0; i < 15; i++) {
      var x = (i + 0.2 + r() * 0.6) / 15, y = 0.12 + r() * 0.72, c = (Math.floor(y * h) * w + Math.floor(x * w)) * 4; this.runs.push({ x: x, y: y, w: 0.012 + r() * 0.02, len: 0.5 + r() * 0.9, wait: r() * 0.45, col: 'rgb(' + all[c] + ',' + all[c + 1] + ',' + all[c + 2] + ')' });
    }
    if (dye) dye(this.runs);
    this.sag = []; var s = 0; for (i = 0; i <= 48; i++) { s = clamp(s + (r() - 0.5) * 0.7, 0, 1); this.sag.push(s); }
    this.wallC = canvas(w, 160); this.wallT = tex(this.wallC); this.wall = new T.Mesh(new T.PlaneGeometry(d.w, d.w * 160 / w), new T.MeshBasicMaterial({ map: this.wallT, transparent: true, depthWrite: false })); this.wall.position.set(0, -d.h / 2 - d.w * 80 / w + 0.01, p.dep + 0.012); this.wall.visible = false; this.wall.renderOrder = 1; this.group.add(this.wall);
    this.pool = new T.Group(); this.pool.rotation.x = -PI / 2; this.pool.position.set(0, -p.y + 0.037, 0.3); this.pool.visible = false; this.group.add(this.pool);
    for (i = 0; i < 5; i++) { var q = this.runs[i * 3]; var b = new T.Mesh(new T.CircleGeometry(0.1 + r() * 0.16, 18), new T.MeshBasicMaterial({ color: lin(q.col), polygonOffset: true, polygonOffsetFactor: -1 - i })); b.position.set((q.x - 0.5) * d.w, (r() - 0.5) * 0.2, i * 0.001); b.scale.y = 0.6; this.pool.add(b); }
    if (lit) this.group.traverse(function (m) { if (m.material && m.material.color) m.material.color.multiply(lit); });
    this.show(0);
  }
  Fake.prototype.show = function (k) {                  // unrolled this far
    var W = this.d.w, H = this.d.h, x = -W / 2 + W * k, P = this.geo.attributes.position, U = this.geo.attributes.uv; k = clamp(k, 0, 1);
    P.setXYZ(0, -W / 2, H / 2, 0); P.setXYZ(1, x, H / 2, 0); P.setXYZ(2, -W / 2, -H / 2, 0); P.setXYZ(3, x, -H / 2, 0); U.setX(1, k); U.setX(3, k); P.needsUpdate = U.needsUpdate = true; this.geo.computeBoundingSphere();
    this.face.visible = k > 0.002; this.roll.visible = k > 0.002 && k < 1; this.roll.position.x = x;
  };
  Fake.prototype.wet = function (k) {                   // 0: fresh, 1: ruined
    k = clamp(k, 0, 1); var n = Math.round(k * 30), i; if (n === this.drawn) return; this.drawn = n; k = this.k = n / 30;
    var g = this.out.getContext('2d'), w = this.w, h = this.h, s = w / 48, q, m, y0, len, x, rw, end, W = this.wallC.getContext('2d'), any = false; g.clearRect(0, 0, w, h); W.clearRect(0, 0, w, 160);
    for (i = 0; i < 48; i++) { m = Math.pow(k, 1.6) * this.sag[i] * h * 0.2; g.drawImage(this.src, i * s, 0, s, 3, i * s, 0, s + 0.6, m + 3); g.drawImage(this.src, i * s, 0, s, h - m, i * s, m, s + 0.6, h - m); }
    for (i = 0; i < this.runs.length; i++) {
      q = this.runs[i]; m = clamp((k - q.wait) / (1 - q.wait), 0, 1); if (!m) continue; x = q.x * w; rw = q.w * w * (0.7 + m * 0.6); y0 = q.y * h; len = q.len * h * m; end = y0 + len;
      g.strokeStyle = W.strokeStyle = W.fillStyle = g.fillStyle = q.ink || q.col; g.lineCap = W.lineCap = 'round'; g.lineWidth = W.lineWidth = rw * 2; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, Math.min(h + 20, end)); g.stroke(); g.beginPath(); g.arc(x, end, rw * 1.5, 0, 7); g.fill();
      g.globalAlpha = 0.35; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, rw * 0.35); g.beginPath(); g.moveTo(x - rw * 0.4, y0 + rw); g.lineTo(x - rw * 0.4, Math.min(h + 20, end)); g.stroke(); g.globalAlpha = 1;
      if (end > h) { any = true; end = Math.min(148, end - h); W.beginPath(); W.moveTo(x, -20); W.lineTo(x, end); W.stroke(); W.beginPath(); W.arc(x, end, rw * 1.5, 0, 7); W.fill(); }
    }
    this.map.needsUpdate = true; if (any) this.wallT.needsUpdate = true; this.wall.visible = any; this.pool.visible = k > 0.6; if (k > 0.6) this.pool.scale.setScalar(0.4 + (k - 0.6) * 2);
  };
  Fake.prototype.free = function () { this.scene.remove(this.group); this.group.traverse(function (m) { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); };
  WP.Fake = Fake;
})();
