/*
 * Lines (TL.Lines): where one can hold, and how it looks.
 *   find(c, dir, len, reach, side) -> { x, y, z, nx, ny, nz, box, side } | null: the best place on a real box for the next swing
 *   zipAt(c, look, reach) -> { x, y, z } | null: an edge or roof to be pulled to, near where the player looks
 *   L = make(who) · L.show(from, to, k, slack, tremble) once a frame · L.hide() · L.dispose()
 */
(function () {
  'use strict';
  var T = THREE, M = TL.M, W = TL.W, V3 = T.Vector3, A = TL.Lines = {}, near = [], near2 = [], lo = {}, wd = {}, out = {}, tmp = new V3(); near._raw = near2._raw = true;
  // first a good high one. If there is none (just off a roof as tall as the ones round it), a lower one will do, so long as it is over the hero: nobody who asks for a line falls for two seconds first
  A.find = function (c, dir, len, reach, side) { return find(c, dir, len, reach, side, 7, 6, .4) || find(c, dir, len, reach, side, 2.6, 2.2, .1); };
  function find(c, dir, len, reach, side, over, least, steep) {
    var l = W.near(c.x + dir.x * len * .5, c.z + dir.z * len * .5, reach * .85, near), n = W.nearN, best = 1e9, rx = -dir.z, rz = dir.x, list = [], i, s;
    for (s = -1; s <= 1; s += 2) { // the ideal place, left and right: ahead, well above, off to the side the last one was not
      var ix = c.x + dir.x * len * .62 + rx * s * len * .34, iy = c.y + len * .78, iz = c.z + dir.z * len * .62 + rz * s * len * .34, pen = s === side ? 0 : 5;
      for (i = 0; i < n; i++) {
        var b = l[i]; if (b.nogrip || b.y1 < c.y + over || b.off) continue; W.toLocal(b, ix, iz, lo); var x = M.clamp(lo.x, -b.hx, b.hx), z = M.clamp(lo.z, -b.hz, b.hz), y = M.clamp(iy, b.y0 + .1, b.y1 - .15), nx = 0, nz = 0;
        if (Math.abs(lo.x) < b.hx && Math.abs(lo.z) < b.hz) { W.toLocal(b, c.x, c.z, wd); var ex = b.hx - Math.abs(lo.x), ez = b.hz - Math.abs(lo.z); // inside: out to the face we can see
          if (Math.abs(wd.x) > b.hx && (ex < ez || Math.abs(wd.z) <= b.hz)) { x = Math.sign(wd.x) * b.hx; nx = Math.sign(wd.x); } else { z = Math.sign(wd.z || 1) * b.hz; nz = Math.sign(wd.z || 1); } }
        else { if (Math.abs(lo.x) - b.hx > Math.abs(lo.z) - b.hz) nx = Math.sign(lo.x); else nz = Math.sign(lo.z); }
        var w = W.toWorldDir(b, x, z, wd), px = b.x + w.x, pz = b.z + w.z, dx = px - c.x, dy = y - c.y, dz = pz - c.z, d = Math.hypot(dx, dy, dz); if (d < 8 || d > reach || dy < least || dy / d < steep) continue; var ah = dx * dir.x + dz * dir.z; if (ah < -2) continue;
        var sc = Math.hypot(px - ix, (y - iy) * .8, pz - iz) + pen + (ah < 5 ? (5 - ah) * 2 : 0) + (b.grip || 0); w = W.toWorldDir(b, nx, nz, wd); list.push({ sc: sc, x: px + w.x * .04, y: y, z: pz + w.z * .04, nx: w.x, ny: 0, nz: w.z, box: b, side: Math.sign(dx * rx + dz * rz) || s });
      }
    }
    list.sort(function (a, b) { return a.sc - b.sc; }); for (i = 0; i < Math.min(9, list.length); i++) { var q = list[i]; if (W.los(c.x, c.y, c.z, q.x + q.nx * .25, q.y, q.z + q.nz * .25)) return q; } return null;
  };
  // edges of roofs, ledges and beams near the middle of the view
  A.zipAt = function (c, look, reach) {
    var l = W.near(c.x + look.x * reach * .5, c.z + look.z * reach * .5, reach * .62, near2), n = W.nearN, list = [], i, k;
    for (i = 0; i < n; i++) { var b = l[i]; if (b.nogrip || b.off || b.ramp) continue; var y = b.y1, dyy = y - c.y; if (Math.abs(dyy) > reach) continue;
      // where the look meets the height of this roof, held to the roof's rim
      var hl = Math.hypot(look.x, look.z) || 1, t = Math.abs(look.y) > .08 && dyy / look.y > 0 ? Math.min(reach, dyy / look.y) : reach * .5; for (k = 0; k < 2; k++) { var tt = k ? Math.min(t, 14) : t; W.toLocal(b, c.x + look.x * tt, c.z + look.z * tt, lo); var ins = .45, x = M.clamp(lo.x, -b.hx + ins, b.hx - ins), z = M.clamp(lo.z, -b.hz + ins, b.hz - ins); if (b.hx < ins) x = 0; if (b.hz < ins) z = 0; var w = W.toWorldDir(b, x, z, wd), px = b.x + w.x, pz = b.z + w.z, dx = px - c.x, dy = y + .9 - c.y, dz = pz - c.z, d = Math.hypot(dx, dy, dz); if (d < 5 || d > reach) continue; var dot = (dx * look.x + dy * look.y + dz * look.z) / d; if (dot < .86) continue; list.push({ sc: (1 - dot) * 260 + d * .12, x: px, y: y, z: pz, d: d, box: b }); } }
    list.sort(function (a, b) { return a.sc - b.sc; }); for (i = 0; i < Math.min(7, list.length); i++) { var q = list[i], g = W.ground(q.x, q.z, q.y + .1, .1).y; if (g > q.y + .3 || W.blocked(q.x, q.y + .1, q.z, .3, 1.6)) continue; if (W.los(c.x, c.y, c.z, q.x, q.y + .7, q.z)) return q; } return null;
  };

  // ------------------------------------------------------------------ the look of one: a braid of living fibre, drawn as a flat strip turned to the eye. It
  // takes a moment to fly out, bows when it is slack, hums when it takes weight, and shivers when danger pulls on it
  var SEG = 28, LOOK = { marlow: { w: .062, a: '#d8c79a', b: '#5d6b3a', glow: 0 }, dez: { w: .034, a: '#ff4fa8', b: '#5a1840', glow: .9 }, pip: { w: .030, a: '#fff3c0', b: '#e0a010', glow: .35 }, quill: { w: .05, a: '#d9dcff', b: '#5a56b0', glow: 1.1 } }, mats = {};
  function mat(who) { if (mats[who]) return mats[who]; var L = LOOK[who];
    return mats[who] = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { uA: { value: TL.col(L.a) }, uB: { value: TL.col(L.b) }, uG: { value: L.glow }, uT: { value: 0 }, uDanger: { value: 0 } },
      vertexShader: 'attribute vec2 k; varying vec2 vK; varying float vD; void main(){ vK=k; vec4 p=modelViewMatrix*vec4(position,1.0); vD=-p.z; gl_Position=projectionMatrix*p; }',
      fragmentShader: 'uniform vec3 uA,uB; uniform float uG,uT,uDanger; varying vec2 vK; varying float vD; void main(){ float x=vK.x*2.0-1.0, tw=abs(fract(vK.y*2.6+x*.32)-.5)*2.0, lit=sqrt(max(0.0,1.0-x*x)); vec3 c=mix(uB,uA,smoothstep(.12,.55,tw))*(.45+.75*lit); c+=uA*uG*(.35+.65*exp(-abs(fract(vK.y*.05-uT*1.4)-.5)*16.0)); c=mix(c,vec3(2.2,.5,.12),uDanger*(.5+.5*sin(uT*46.0+vK.y))); gl_FragColor=vec4(c,1.0);\n#include <tonemapping_fragment>\n#include <encodings_fragment>\n}' }); }
  A.make = function (who) {
    var g = new T.BufferGeometry(), P = new Float32Array((SEG + 1) * 6), K = new Float32Array((SEG + 1) * 4), ix = [], i, L = LOOK[who], a = new V3(), b = new V3(), d = new V3(), s = new V3(), q = new V3(), e = new V3(), len = 1;
    for (i = 0; i <= SEG; i++) { K[i * 4] = 0; K[i * 4 + 2] = 1; if (i < SEG) ix.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2); } g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('k', new T.BufferAttribute(K, 2)); g.setIndex(ix);
    var m = new T.Mesh(g, mat(who)); m.frustumCulled = false; m.visible = false; TL.R.scene.add(m); var o = { mesh: m, on: false, t: 0 };
    o.show = function (from, to, k, slack, trem) {
      m.visible = o.on = true; a.copy(from); b.copy(to); d.subVectors(b, a); len = d.length() || 1; var cam = TL.R.camera.position, tm = TL.G.time; s.set(-d.z, 0, d.x).normalize(); e.crossVectors(d, s).normalize();
      for (var i = 0; i <= SEG; i++) { var u = i / SEG, uu = u * k, w = Math.sin(uu * Math.PI), curl = (1 - k) * w; q.copy(a).addScaledVector(d, uu); q.y -= (slack || 0) * len * w * .28; q.addScaledVector(s, Math.sin(u * 26 - tm * 30) * curl * .5 + Math.sin(uu * 21 + tm * 61) * w * .035 * (trem || 0)); q.addScaledVector(e, Math.cos(u * 26 - tm * 30) * curl * .5 + Math.cos(uu * 17 - tm * 53) * w * .035 * (trem || 0));
        tmp.subVectors(cam, q); var dist = tmp.length(), wide = L.w * (1 + dist * .022) * .5; tmp.cross(d).normalize().multiplyScalar(wide); var j = i * 6; P[j] = q.x - tmp.x; P[j + 1] = q.y - tmp.y; P[j + 2] = q.z - tmp.z; P[j + 3] = q.x + tmp.x; P[j + 4] = q.y + tmp.y; P[j + 5] = q.z + tmp.z; K[i * 4 + 1] = K[i * 4 + 3] = uu * len; }
      g.attributes.position.needsUpdate = true; g.attributes.k.needsUpdate = true; m.material.uniforms.uT.value = tm; m.material.uniforms.uDanger.value = trem > 1.5 ? 1 : 0; };
    o.hide = function () { m.visible = o.on = false; }; o.dispose = function () { TL.R.scene.remove(m); g.dispose(); }; return o;
  };
})();
