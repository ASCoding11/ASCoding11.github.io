/*
 * What a sliding tyre leaves behind (RP.Skids): a dark stripe on the road under each wheel that slips, and the smoke off it; on earth or grass a trail of dust instead. All stripes are one mesh
 * (one draw call) that is written round and round, the oldest first. js/vehicles.js says how much the front and the back pair slip: v.skF, v.skR, 0 to 1.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, X = RP.Skids = { made: 0, most: 0 }, mesh = null, pos, col, uv, n = 0, MOST = 0, STEP = 0.28, _g = {}, lo = 1e9, hi = -1;
  // a tyre's print: darker at its shoulders, streaked along
  function print() {
    var c = document.createElement('canvas'); c.width = 64; c.height = 256; var g = c.getContext('2d'), I = g.createImageData(64, 256), r = M.rng(4411), L = [], i, j; for (i = 0; i < 64; i++) L.push(0.72 + r() * 0.28);
    for (j = 0; j < 256; j++) for (i = 0; i < 64; i++) { var u = Math.abs(i - 31.5) / 32, e = M.smooth(M.clamp((1 - u) / 0.14, 0, 1)), s = 0.62 + 0.38 * M.smooth(M.clamp((u - 0.45) / 0.3, 0, 1)), gr = i % 13 === 6 ? 0.55 : 1, o = (j * 64 + i) * 4; I.data[o] = I.data[o + 1] = I.data[o + 2] = 255; I.data[o + 3] = 255 * e * s * gr * L[i] * (0.8 + r() * 0.2); }
    g.putImageData(I, 0, 0); var t = new T.CanvasTexture(c); t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t;
  }
  function init() {
    if (mesh) return; MOST = RP.R.qname === 'low' ? 500 : RP.R.qname === 'high' ? 2400 : 1300; pos = new Float32Array(MOST * 12); col = new Float32Array(MOST * 16); uv = new Float32Array(MOST * 8); var ix = new Uint16Array(MOST * 6), i, g = new T.BufferGeometry();
    for (i = 0; i < MOST; i++) ix.set([i * 4, i * 4 + 1, i * 4 + 2, i * 4 + 1, i * 4 + 3, i * 4 + 2], i * 6);
    g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('color', new T.BufferAttribute(col, 4)); g.setAttribute('uv', new T.BufferAttribute(uv, 2)); g.setIndex(new T.BufferAttribute(ix, 1));
    var m = new T.MeshBasicMaterial({ map: print(), vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -6 }); m.name = 'skids'; mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 1; mesh.visible = false; RP.R.scene.add(mesh); X.most = MOST; X.mesh = mesh;
  }
  // one more piece of stripe, from where the wheel was to where it is; px, pz: across it, half its width long
  function lay(w, x, y, z, px, pz, a) {
    var o = n * 12, c = n * 16, u = n * 8, k; pos.set([w.x - w.px, w.y, w.z - w.pz, w.x + w.px, w.y, w.z + w.pz, x - px, y, z - pz, x + px, y, z + pz], o);
    for (k = 0; k < 4; k++) { col[c + k * 4] = col[c + k * 4 + 1] = 0.006; col[c + k * 4 + 2] = 0.007; col[c + k * 4 + 3] = k < 2 ? w.a : a; } var l = w.l + Math.hypot(x - w.x, z - w.z) / 1.6; uv.set([0, w.l, 1, w.l, 0, l, 1, l], u); w.l = l % 8;
    lo = Math.min(lo, n); hi = Math.max(hi, n); n = (n + 1) % MOST; X.made++;
  }
  function wheels(v, dt) {
    var K = v.h && v.h.K, A = K && K.wheelAt, i; if (!A || v.ty.air || v.ty.water) return; var S = v.skid || (v.skid = []), c = Math.cos(v.yaw), s = Math.sin(v.yaw), sp = Math.hypot(v.vx, v.vz), wet = RP.Weather ? RP.Weather.wet || 0 : 0, half = Math.max(0.045, Math.min(0.15, K.R * 0.29)), F = RP.FX, earth = v.soft === 0.74;
    for (i = 0; i < Math.min(4, A.length); i++) {
      var a = A[i], k = v.air ? 0 : a[2] > 0.3 ? v.skF || 0 : v.skR || 0, w = S[i]; if (k < 0.08) { S[i] = null; continue; }
      var x = v.pos.x + a[0] * c + a[2] * s, z = v.pos.z - a[0] * s + a[2] * c, y = v.gnd && Math.abs(v.gnd[i] - v.pos.y) < 0.6 ? v.gnd[i] : v.pos.y;
      // how fast the rubber itself goes over the road there, for the way the stripe runs: a sideways car draws a broad one
      var ux = v.vx + v.w * (z - v.pos.z), uz = v.vz - v.w * (x - v.pos.x), l = Math.hypot(ux, uz), side = l > 0.5 ? Math.abs((ux * c - uz * s) / l) : 0, b = half * (1 + side * 0.9), al = M.clamp(k * 1.1, 0, 1) * 0.62 * (1 - 0.85 * Math.min(1, wet * 1.4)); if (l < 0.5) { ux = s; uz = c; l = 1; }
      var px = uz / l * b, pz = -ux / l * b;
      if (!earth && al > 0.02) { if (!w) S[i] = { x: x, y: y + 0.012, z: z, px: px, pz: pz, a: 0, l: 0 }; else if (Math.hypot(x - w.x, z - w.z) > STEP) { if (Math.hypot(x - w.x, z - w.z) < 3 && Math.abs(y + 0.012 - w.y) < 0.4) lay(w, x, y + 0.012, z, px, pz, al); w.x = x; w.y = y + 0.012; w.z = z; w.px = px; w.pz = pz; w.a = al; } } else S[i] = null;
      v.smk = (v.smk || 0) - dt * k * Math.min(1, 0.35 + sp / 14); if (v.smk <= 0 && F && F.dust && (k > 0.3 || earth) && wet < 0.5) { v.smk = RP.R.qname === 'low' ? 0.075 : 0.034; F.dust(x - ux / l * 0.2, y + 0.16, z - uz / l * 0.2, 0, 1, 0, earth ? '#8d7c5e' : '#dcdad6', RP.R.q.particles < 0.5 ? 2 : 1, earth ? 1.1 : 1.0 + k * 0.9, 0.55 + k * 0.5); }
    }
  }
  // a wet road: from about 20 km/h the back wheels leave a trail of mist, thicker the faster they go. Only near by, less often on Low
  function mist(v, dt, wet) {
    var K = v.h && v.h.K, A = K && K.wheelAt, sp = Math.abs(v.v || 0); if (sp < 5.5 || !A || v.air || v.dead || v.ty.air || v.ty.water || v.soft === 0.74) return;
    v.mst = (v.mst || 0) - dt; if (v.mst > 0) return; var k = Math.min(1, (sp - 4) / 14) * Math.min(1, (wet - 0.4) / 0.35), j, i = v.mstI || 0; v.mst = RP.R.qname === 'low' ? 0.10 : 0.028;
    for (j = 0; j < A.length; j++) { i = (i + 1) % A.length; if (A[i][2] < 0) break; } v.mstI = i; var a = A[i], c = Math.cos(v.yaw), s = Math.sin(v.yaw), z0 = a[2] - (K.R || 0.33) * 0.8;
    RP.FX.mist(v.pos.x + a[0] * c + z0 * s, v.gnd && Math.abs(v.gnd[i] - v.pos.y) < 0.6 ? v.gnd[i] : v.pos.y, v.pos.z - a[0] * s + z0 * c, s * v.v, c * v.v, k);
  }
  X.step = function (dt) {
    if (!RP.Vehicles) return; var L = RP.Vehicles.list, f = RP.G.focus, i, wet = RP.Weather && RP.Weather.wet || 0;
    if (wet > 0.42 && f && RP.FX && RP.FX.mist) for (i = 0; i < L.length; i++) if (Math.abs(f.x - L[i].pos.x) + Math.abs(f.z - L[i].pos.z) < 65) mist(L[i], dt, wet);
    for (i = 0; i < L.length; i++) { var v = L[i]; if (v.asleep || v.rail || !((v.skF || 0) > 0.08 || (v.skR || 0) > 0.08)) { if (v.skid) v.skid = null; continue; } if (f && Math.abs(f.x - v.pos.x) + Math.abs(f.z - v.pos.z) > 130) continue; init(); wheels(v, dt); }
  };
  X.frame = function () {
    if (!mesh || hi < 0) return; mesh.visible = true; var g = mesh.geometry, k; [['position', 12], ['color', 16], ['uv', 8]].forEach(function (q) { var a = g.attributes[q[0]]; if (a.clearUpdateRanges) { a.clearUpdateRanges(); a.addUpdateRange(lo * q[1], (hi - lo + 1) * q[1]); } a.needsUpdate = true; }); lo = 1e9; hi = -1;
  };
  X.clear = function () { if (!mesh) return; pos.fill(0); lo = 0; hi = MOST - 1; n = 0; X.frame(); mesh.visible = false; };
  RP.sys.add('skids', { order: 30.5, init: init, step: X.step, frame: X.frame, clear: X.clear });
})();
