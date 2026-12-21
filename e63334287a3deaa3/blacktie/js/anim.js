/*
 * Motion library (RP.Anim): the clips every person in Agent 00X moves with, and the pose maths the characters are
 * built on. Rebuilt in December 2026: the old library (71 clips from another game, most of them hand-keyed) and the
 * three.js AnimationMixer that played it are gone.
 *
 * assets/anim.json + assets/anim.bin hold 60 clips baked on the agent's skeleton by tools/anims (see its README):
 * walks, runs, sidesteps, crouches, idles, punches, kicks, falls, get-ups and the rest come from motion capture
 * (CMU Graphics Lab Motion Capture Database) and from Quaternius' Universal Animation Library 1 and 2 (CC0), retargeted
 * onto this skeleton; the takedown pair is kept from the previous library. Licences and credits: CREDITS.md.
 *
 * Every locomotion loop starts on its left foot's strike, so loops blended on one shared phase stay in step, and
 * records its own speed (m/s), stride (m per cycle, character frame [x left, z forward]) and foot contacts.
 *
 * Binary layout, per clip at byte `off`: the joints that never move (int16 x4 quaternion each, /32767), then every
 * frame's moving joints (int16 x4), then every frame's hip position (int16 x3, times posScale: metres in the root
 * bone's frame, Z up), padded to 4 bytes. 30 frames a second; a loop's last frame equals its first.
 *
 * A pose is { q: Float32Array (x, y, z, w per joint, in the library's joint order), p: Float32Array(3) the hips }.
 */
(function () {
  'use strict';
  var A = RP.Anim = { clips: {}, bones: [], idx: {}, NB: 0, bytes: 0 };
  var NB = 0;

  function getBin(url, prog) {
    return new Promise(function (res, rej) {
      var x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'arraybuffer';
      x.onprogress = function (e) { if (prog) prog(e.loaded, e.lengthComputable ? e.total : 0); };
      x.onload = function () { if (x.status >= 200 && x.status < 300) res(x.response); else rej(new Error(url + ' ' + x.status)); };
      x.onerror = function () { rej(new Error(url)); };
      x.send();
    });
  }
  A.load = function (base, ver, prog) {
    if (A._p) return A._p;
    A._p = Promise.all([fetch(base + 'anim.json?v=' + ver).then(function (r) { if (!r.ok) throw new Error('anim.json ' + r.status); return r.json(); }), getBin(base + 'anim.bin?v=' + ver, prog)])
      .then(function (r) { decode(r[0], r[1]); return A; });
    return A._p;
  };

  function decode(j, buf) {
    A.bones = j.bones; NB = A.NB = j.bones.length; A.bytes = buf.byteLength;
    j.bones.forEach(function (n, i) { A.idx[n] = i; });
    var dv = new DataView(buf), s = 1 / 32767, ps = j.posScale;
    Object.keys(j.clips).forEach(function (name) {
      var c = j.clips[name], n = c.n, off = c.off, q = new Float32Array(n * NB * 4), p = new Float32Array(n * 3), i, f, b, o;
      for (i = 0; i < c.c.length; i++) {
        b = c.c[i];
        var x = dv.getInt16(off, true) * s, y = dv.getInt16(off + 2, true) * s, z = dv.getInt16(off + 4, true) * s, w = dv.getInt16(off + 6, true) * s; off += 8;
        for (f = 0; f < n; f++) { o = (f * NB + b) * 4; q[o] = x; q[o + 1] = y; q[o + 2] = z; q[o + 3] = w; }
      }
      for (f = 0; f < n; f++) for (i = 0; i < c.a.length; i++) {
        o = (f * NB + c.a[i]) * 4;
        q[o] = dv.getInt16(off, true) * s; q[o + 1] = dv.getInt16(off + 2, true) * s; q[o + 2] = dv.getInt16(off + 4, true) * s; q[o + 3] = dv.getInt16(off + 6, true) * s; off += 8;
      }
      for (f = 0; f < n; f++) { p[f * 3] = dv.getInt16(off, true) * ps; p[f * 3 + 1] = dv.getInt16(off + 2, true) * ps; p[f * 3 + 2] = dv.getInt16(off + 4, true) * ps; off += 6; }
      for (o = 0; o < q.length; o += 4) { var l = 1 / (Math.hypot(q[o], q[o + 1], q[o + 2], q[o + 3]) || 1); q[o] *= l; q[o + 1] *= l; q[o + 2] *= l; q[o + 3] *= l; }
      A.clips[name] = { name: name, n: n, dur: c.dur, loop: !!c.loop, q: q, p: p, speed: c.speed || 0, stride: c.stride ? Math.hypot(c.stride[0], c.stride[1]) : 0,
        strideV: c.stride || null, contacts: c.contacts || null, rm: c.rm || null, hit: c.hit, head: c.head || null, src: c.src };
    });
    // which way the hips face in each frame (rad, + to the character's left): the strikes turn the hips into the blow
    var pi = A.idx.pelvis; if (pi == null) return;
    Object.keys(A.clips).forEach(function (name) {
      var c = A.clips[name], hd = new Float32Array(c.n), r0 = A.clips.idle || c;
      // the hips' forward in the pelvis joint's own frame, from the standing idle's first frame (facing +Z)
      var ax = rot(inv(quatAt(r0, 0, pi)), [0, -1, 0]);
      for (var f = 0; f < c.n; f++) { var v = rot(quatAt(c, f, pi), ax); hd[f] = Math.atan2(v[0], -v[1]); }
      c.hd = hd;
    });
  }
  function quatAt(c, f, b) { var o = (f * NB + b) * 4; return [c.q[o], c.q[o + 1], c.q[o + 2], c.q[o + 3]]; }
  function inv(q) { return [-q[0], -q[1], -q[2], q[3]]; }
  function rot(q, v) {
    var x = q[0], y = q[1], z = q[2], w = q[3], ix = w * v[0] + y * v[2] - z * v[1], iy = w * v[1] + z * v[0] - x * v[2], iz = w * v[2] + x * v[1] - y * v[0], iw = -x * v[0] - y * v[1] - z * v[2];
    return [ix * w + iw * -x + iy * -z - iz * -y, iy * w + iw * -y + iz * -x - ix * -z, iz * w + iw * -z + ix * -y - iy * -x];
  }

  A.pose = function () { return { q: new Float32Array(NB * 4), p: new Float32Array(3), w: 0 }; };
  // the frame index (fractional) of time t (s) in a clip: loops wrap, one-shots hold their ends
  function frameAt(c, t) {
    var x;
    if (c.loop) { x = t % c.dur; if (x < 0) x += c.dur; } else x = t < 0 ? 0 : t > c.dur ? c.dur : t;
    return c.dur > 0 ? x / c.dur * (c.n - 1) : 0;
  }
  A.sample = function (c, t, out) {
    var x = frameAt(c, t), i = Math.floor(x), u = x - i;
    if (i >= c.n - 1) { i = Math.max(0, c.n - 2); u = c.n > 1 ? 1 : 0; }
    var q = c.q, o = out.q, a = i * NB * 4, b = c.n > 1 ? a + NB * 4 : a, k;
    for (k = 0; k < NB * 4; k += 4) {
      var x0 = q[a + k], y0 = q[a + k + 1], z0 = q[a + k + 2], w0 = q[a + k + 3], x1 = q[b + k], y1 = q[b + k + 1], z1 = q[b + k + 2], w1 = q[b + k + 3];
      if (x0 * x1 + y0 * y1 + z0 * z1 + w0 * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; }
      var qx = x0 + (x1 - x0) * u, qy = y0 + (y1 - y0) * u, qz = z0 + (z1 - z0) * u, qw = w0 + (w1 - w0) * u, l = 1 / (Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw) || 1);
      o[k] = qx * l; o[k + 1] = qy * l; o[k + 2] = qz * l; o[k + 3] = qw * l;
    }
    var p = c.p, ia = i * 3, ib = c.n > 1 ? ia + 3 : ia;
    out.p[0] = p[ia] + (p[ib] - p[ia]) * u; out.p[1] = p[ia + 1] + (p[ib + 1] - p[ia + 1]) * u; out.p[2] = p[ia + 2] + (p[ib + 2] - p[ia + 2]) * u;
    return out;
  };
  // the hips' heading (rad, + left) at time t of a clip
  A.heading = function (c, t) {
    if (!c.hd) return 0;
    var x = frameAt(c, t), i = Math.min(c.n - 1, Math.floor(x)), j = Math.min(c.n - 1, i + 1), u = x - i, a = c.hd[i], d = c.hd[j] - a;
    if (d > Math.PI) d -= 2 * Math.PI; else if (d < -Math.PI) d += 2 * Math.PI;
    return a + d * u;
  };
  A.copy = function (dst, src) { dst.q.set(src.q); dst.p.set(src.p); return dst; };
  // weighted sum: zero(), add(pose, w)..., then norm()
  A.zero = function (d) { d.q.fill(0); d.p.fill(0); d.w = 0; return d; };
  A.add = function (d, s, w) {
    if (w <= 0) return d;
    var q = d.q, r = s.q, k;
    for (k = 0; k < NB * 4; k += 4) {
      var sg = d.w > 0 && q[k] * r[k] + q[k + 1] * r[k + 1] + q[k + 2] * r[k + 2] + q[k + 3] * r[k + 3] < 0 ? -w : w;
      q[k] += r[k] * sg; q[k + 1] += r[k + 1] * sg; q[k + 2] += r[k + 2] * sg; q[k + 3] += r[k + 3] * sg;
    }
    d.p[0] += s.p[0] * w; d.p[1] += s.p[1] * w; d.p[2] += s.p[2] * w; d.w += w;
    return d;
  };
  A.norm = function (d) {
    var q = d.q, k;
    for (k = 0; k < NB * 4; k += 4) { var l = Math.sqrt(q[k] * q[k] + q[k + 1] * q[k + 1] + q[k + 2] * q[k + 2] + q[k + 3] * q[k + 3]); if (l > 1e-9) { l = 1 / l; q[k] *= l; q[k + 1] *= l; q[k + 2] *= l; q[k + 3] *= l; } else { q[k] = q[k + 1] = q[k + 2] = 0; q[k + 3] = 1; } }
    if (d.w > 0) { d.p[0] /= d.w; d.p[1] /= d.w; d.p[2] /= d.w; }
    d.w = 1; return d;
  };
  // dst moves toward src by w (per joint times mask[j] when given; the hips by w times mask of the pelvis)
  A.mix = function (d, s, w, mask) {
    if (w <= 0) return d;
    var q = d.q, r = s.q, j, k;
    for (j = 0, k = 0; j < NB; j++, k += 4) {
      var u = mask ? w * mask[j] : w; if (u <= 0) continue; if (u > 1) u = 1;
      var x1 = r[k], y1 = r[k + 1], z1 = r[k + 2], w1 = r[k + 3];
      if (q[k] * x1 + q[k + 1] * y1 + q[k + 2] * z1 + q[k + 3] * w1 < 0) { x1 = -x1; y1 = -y1; z1 = -z1; w1 = -w1; }
      var qx = q[k] + (x1 - q[k]) * u, qy = q[k + 1] + (y1 - q[k + 1]) * u, qz = q[k + 2] + (z1 - q[k + 2]) * u, qw = q[k + 3] + (w1 - q[k + 3]) * u, l = 1 / (Math.sqrt(qx * qx + qy * qy + qz * qz + qw * qw) || 1);
      q[k] = qx * l; q[k + 1] = qy * l; q[k + 2] = qz * l; q[k + 3] = qw * l;
    }
    var up = mask ? w * mask[A.idx.pelvis] : w; if (up > 1) up = 1;
    if (up > 0) { d.p[0] += (s.p[0] - d.p[0]) * up; d.p[1] += (s.p[1] - d.p[1]) * up; d.p[2] += (s.p[2] - d.p[2]) * up; }
    return d;
  };
  // per-joint weights from a function of the joint's name
  A.mask = function (fn) { var m = new Float32Array(NB); A.bones.forEach(function (n, i) { m[i] = fn(n); }); return m; };
})();
