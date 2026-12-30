/*
 * Motion library (GB.Anim): the clips every person in Groundbreaker (from Agent 00X) moves with, and the pose maths the characters are
 * built on.
 *
 * assets/anim.json + assets/anim.bin hold the clips tools/anims bakes on the people's skeleton (see its README and
 * library.py, which lists every clip and where it is cut from): walks, runs, idles, talk, phone calls and small habits
 * from Microsoft Rocketbox, the weapon-up steps from 100STYLE, crouches, a jog, falls and get-ups from the CMU motion
 * capture database, and the punches, rolls, climbs and swims of Quaternius' Universal Animation Libraries. Licences and
 * credits: CREDITS.md.
 *
 * Every locomotion loop starts on its left foot's strike, so loops blended on one shared phase stay in step, and
 * records its own speed (m/s), stride (m per cycle, character frame [x left, z forward]) and foot contacts. A strike
 * records when it lands (hit, s), a fall where the head comes to rest (head: x left, z forward), a get-up how the body
 * lies as it starts (lie: hips to chest, rad, + left; the hips' x and z), the takedown how far behind the other man it
 * stands as it goes (path: [time, metres], ...).
 *
 * Binary layout, per clip at byte `off`: the joints that never move (a rotation each), then every frame's moving
 * joints, then every frame's hip position (int16 x3, times posScale: metres in the root bone's frame, Z up), padded to
 * 4 bytes. A rotation is 6 bytes, "smallest three": the largest of its four numbers is left out, the others are 15 bits
 * each (0..32767 for -0.707..0.707), and the top bits of the first two words say which one is missing. Clips keep
 * their own frame rate (n frames over dur seconds); a loop's last frame equals its first.
 *
 * A pose is { q: Float32Array (x, y, z, w per joint, in the library's joint order), p: Float32Array(3) the hips }.
 */
(function () {
  'use strict';
  var A = GB.Anim = { clips: {}, bones: [], idx: {}, NB: 0, bytes: 0 };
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
    var dv = new DataView(buf), ps = j.posScale, off = 0, R = new Float32Array(4), IR2 = Math.SQRT1_2;
    // one packed rotation at `off` into R
    function rotation() {
      var a = dv.getUint16(off, true), b = dv.getUint16(off + 2, true), c = dv.getUint16(off + 4, true), m = (a >> 15) | ((b >> 15) << 1), k = 0; off += 6;
      var x = ((a & 32767) / 16383.5 - 1) * IR2, y = ((b & 32767) / 16383.5 - 1) * IR2, z = ((c & 32767) / 16383.5 - 1) * IR2, w = Math.sqrt(Math.max(0, 1 - x * x - y * y - z * z));
      if (k === m) R[k++] = w; R[k++] = x; if (k === m) R[k++] = w; R[k++] = y; if (k === m) R[k++] = w; R[k++] = z; if (k === m) R[k++] = w;
    }
    Object.keys(j.clips).forEach(function (name) {
      var c = j.clips[name], n = c.n, q = new Float32Array(n * NB * 4), p = new Float32Array(n * 3), i, f; off = c.off;
      for (i = 0; i < c.c.length; i++) { rotation(); for (f = 0; f < n; f++) q.set(R, (f * NB + c.c[i]) * 4); }
      for (f = 0; f < n; f++) for (i = 0; i < c.a.length; i++) { rotation(); q.set(R, (f * NB + c.a[i]) * 4); }
      for (i = 0; i < n * 3; i++, off += 2) p[i] = dv.getInt16(off, true) * ps;
      A.clips[name] = { name: name, n: n, dur: c.dur, loop: !!c.loop, q: q, p: p, speed: c.speed || 0, stride: c.stride ? Math.hypot(c.stride[0], c.stride[1]) : 0,
        strideV: c.stride || null, contacts: c.contacts || null, rm: c.rm || null, hit: c.hit, go: c.go, head: c.head || null, lie: c.lie || null, path: c.path || null, src: c.src };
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
  // the same for a joint with a long way to turn: at an even speed, and round the side it set off on. Near half a turn the
  // short way changes sides while the pose underneath moves, and the hand jumped half a metre. way remembers the side
  // while the mix is part done; at either end the short way is picked afresh
  A.turn = function (d, s, w, mask, way) {
    var q = d.q, r = s.q, j, k, m, c, a, u, v, n, A0 = way.a || (way.a = new Float32Array(NB * 4)), B0 = way.b || (way.b = new Float32Array(NB * 4)), keep = way.on && w > .02 && w < .98;
    for (j = 0, k = 0; j < NB; j++, k += 4) {
      m = mask ? mask[j] * w : w; if (m <= 0) continue; if (m > 1) m = 1;
      var ax = q[k], ay = q[k + 1], az = q[k + 2], aw = q[k + 3], bx = r[k], by = r[k + 1], bz = r[k + 2], bw = r[k + 3];
      if (keep && ax * A0[k] + ay * A0[k + 1] + az * A0[k + 2] + aw * A0[k + 3] < 0) { ax = -ax; ay = -ay; az = -az; aw = -aw; }
      if (keep ? bx * B0[k] + by * B0[k + 1] + bz * B0[k + 2] + bw * B0[k + 3] < 0 : ax * bx + ay * by + az * bz + aw * bw < 0) { bx = -bx; by = -by; bz = -bz; bw = -bw; }
      A0[k] = ax; A0[k + 1] = ay; A0[k + 2] = az; A0[k + 3] = aw; B0[k] = bx; B0[k + 1] = by; B0[k + 2] = bz; B0[k + 3] = bw;
      c = ax * bx + ay * by + az * bz + aw * bw; u = 1 - m; v = m;
      if (c < .64 && c > -.98) { a = Math.acos(c); n = 1 / Math.sin(a); u = Math.sin((1 - m) * a) * n; v = Math.sin(m * a) * n; }
      ax = ax * u + bx * v; ay = ay * u + by * v; az = az * u + bz * v; aw = aw * u + bw * v; n = 1 / (Math.sqrt(ax * ax + ay * ay + az * az + aw * aw) || 1);
      q[k] = ax * n; q[k + 1] = ay * n; q[k + 2] = az * n; q[k + 3] = aw * n;
    }
    way.on = true; m = mask ? mask[A.idx.pelvis] * w : w; if (m > 1) m = 1;
    if (m > 0) for (j = 0; j < 3; j++) d.p[j] += (s.p[j] - d.p[j]) * m;
    return d;
  };
  // out = from a to b by k, which may go past 1 (a body carries on after a blow): over the joints of mask when given
  A.past = function (out, a, b, k, mask) {
    var o = out.q, p = a.q, r = b.q, i, j;
    for (j = 0, i = 0; j < NB; j++, i += 4) {
      if (mask && !mask[j]) continue;
      var s = p[i] * r[i] + p[i + 1] * r[i + 1] + p[i + 2] * r[i + 2] + p[i + 3] * r[i + 3] < 0 ? -1 : 1, x = p[i] + (r[i] * s - p[i]) * k, y = p[i + 1] + (r[i + 1] * s - p[i + 1]) * k, z = p[i + 2] + (r[i + 2] * s - p[i + 2]) * k, w = p[i + 3] + (r[i + 3] * s - p[i + 3]) * k, l = 1 / (Math.sqrt(x * x + y * y + z * z + w * w) || 1);
      o[i] = x * l; o[i + 1] = y * l; o[i + 2] = z * l; o[i + 3] = w * l;
    }
    if (!mask || mask[A.idx.pelvis]) for (j = 0; j < 3; j++) out.p[j] = a.p[j] + (b.p[j] - a.p[j]) * k;
    return out;
  };
  // per-joint weights from a function of the joint's name
  A.mask = function (fn) { var m = new Float32Array(NB); A.bones.forEach(function (n, i) { m[i] = fn(n); }); return m; };
})();
