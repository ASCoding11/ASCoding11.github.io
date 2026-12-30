/*
 * Motion library (RP.Anim): the clips every person in Agent 00X moves with, and the pose maths the characters are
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
  var A = RP.Anim = { clips: {}, bones: [], idx: {}, NB: 0, bytes: 0 };
  var NB = 0;

  function getBin(url, prog) { return fetch(url, { progress: prog }).then(function (r) { if (!r.ok) throw new Error(url + ' ' + r.status); return r.arrayBuffer(); }); }   // (progress: js/again.js)
  // A library is <url>.json (which clips, and where each begins) and its numbers: <url>.bin as they are, or <url>.pack, the same ones at two fifths of the size
  // (tools/people/pack.js; asked for by name: 'assets/people/roles.pack')
  function get(url, ver, prog) {
    var z = /\.pack$/.test(url), base = z ? url.slice(0, -5) : url;
    return Promise.all([fetch(base + '.json?v=' + ver).then(function (r) { if (!r.ok) throw new Error(base + ' ' + r.status); return r.json(); }), getBin(base + (z ? '.pack?v=' : '.bin?v=') + ver, prog)])
      .then(function (r) { return !z ? r : new Response(new Blob([r[1]]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer().then(function (b) { return [r[0], A.unpack(r[0], b)]; }); });
  }
  // Packed: one number of one bone after another, each through all frames of its clip, as how far it is from where the last two would have led (zigzag); first the low bytes
  // of all, then the high ones; then gzip. Here back into the .bin it was made from, to the last byte.
  A.unpack = function (j, buf) {
    var b = new Uint8Array(buf), n = b.length >> 1, at = 0, out = new Uint16Array(n), next = function () { var x = b[at] | b[at + n] << 8; at++; return x & 1 ? ~(x >> 1) : x >> 1; };
    function track(o, step, N) { for (var f = 0, p = 0, q = 0, v; f < N; f++) { v = next() + (f > 1 ? 2 * p - q : p) & 65535; out[o + f * step] = v; q = p; p = v; } }
    Object.keys(j.clips).forEach(function (name) { var c = j.clips[name], o = c.off / 2, k, w = c.a.length * 3; for (k = 0; k < c.c.length * 3; k++) track(o++, 1, 1); for (k = 0; k < w; k++) track(o + k, w, c.n); o += w * c.n; for (k = 0; k < 3; k++) track(o + k, 3, c.n); });
    return out.buffer;
  };
  A.load = function (url, ver, prog) { return A._p || (A._p = get(url, ver, prog).then(function (r) { decode(r[0], r[1]); return A; }).catch(function (e) { A._p = null; throw e; })); };

  // more clips of the same kind for the same skeleton, beside those already here; one of the same name takes the old one's place, or with `keep` is left out (js/motion.js)
  A.more = function (url, ver, keep) {
    return Promise.all([A._p, get(url, ver)])
      .then(function (r) { var j = r[1][0]; if (j.bones.join() !== A.bones.join()) throw new Error(url + ': another skeleton'); if (keep) Object.keys(j.clips).forEach(function (n) { if (A.clips[n]) delete j.clips[n]; }); decode(j, r[1][1]); return A; });
  };

  function decode(j, buf) {
    A.bones = j.bones; NB = A.NB = j.bones.length; A.bytes += buf.byteLength;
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
      calm(q, n, n > 1 ? (n - 1) / c.dur : 0, !!c.loop, c.a, c.hit != null ? /^(hand|ball)_/ : c.speed > 0.05 ? /^(hand|ball|lowerarm|upperarm|clavicle|neck|Head)/ : /./);
      A.clips[name] = { name: name, n: n, dur: c.dur, loop: !!c.loop, q: q, p: p, speed: c.speed || 0, stride: c.stride ? Math.hypot(c.stride[0], c.stride[1]) : 0,
        strideV: c.stride || null, contacts: c.contacts || null, rm: c.rm || null, hit: c.hit, hand: c.hand || null, head: c.head || null, lie: c.lie || null, path: c.path || null, src: c.src };
    });
    // which way the hips face in each frame (rad, + to the character's left): the strikes turn the hips into the blow
    var pi = A.idx.pelvis; if (pi == null) return;
    Object.keys(j.clips).forEach(function (name) {
      var c = A.clips[name], hd = new Float32Array(c.n), r0 = A.clips.idle || c;
      // the hips' forward in the pelvis joint's own frame, from the standing idle's first frame (facing +Z)
      var ax = rot(inv(quatAt(r0, 0, pi)), [0, -1, 0]);
      for (var f = 0; f < c.n; f++) { var v = rot(quatAt(c, f, pi), ax); hd[f] = Math.atan2(v[0], -v[1]); }
      c.hd = hd;
    });
  }
  // A capture now and then loses a hand or a toe for a moment, and the joint snaps over in one frame: a wrist while somebody gets up, a toe in a leap. A joint whose turning speed changes by more
  // than SNAP (rad/s) from one frame to the next is evened out there, over a few frames before and after, until it no longer does. All else stays as it was recorded; fingers are left alone, and so are
  // the legs of a walk (its feet would slide) and the arm that strikes (it is meant to be sudden).
  var SNAP = 20;
  function calm(q, n, fps, loop, moving, which) {
    if (n < 6 || !(fps > 1)) return; var W = NB * 4, last = n - 1, v = new Float32Array(n * 3), i, f, r, bad, m, o, k;
    function at(f) { return loop ? (f % last + last) % last : f < 0 ? 0 : f > last ? last : f; }
    for (i = 0; i < moving.length; i++) {
      var nm = A.bones[moving[i]]; if (/^(thumb|index|middle|ring|pinky)/.test(nm) || !which.test(nm)) continue; o = moving[i] * 4;
      for (r = 0; r < 40; r++) {
        for (f = 0; f < last; f++) turn(q, f * W + o, (f + 1) * W + o, fps, v, f * 3); bad = [];
        for (f = loop ? 0 : 1; f < last; f++) { k = (loop ? (f + last - 1) % last : f - 1) * 3; if (Math.hypot(v[f * 3] - v[k], v[f * 3 + 1] - v[k + 1], v[f * 3 + 2] - v[k + 2]) > SNAP) bad.push(f); }
        if (!bad.length) break; var near = {}; bad.forEach(function (b) { for (m = -2; m <= 2; m++) { var g = at(b + m); if (loop || g > 0 && g < last) near[g] = 1; } });
        for (k in near) between(q, at(+k - 1) * W + o, at(+k + 1) * W + o, k * W + o); if (loop) for (m = 0; m < 4; m++) q[last * W + o + m] = q[o + m];
      }
    }
  }
  // how fast a joint turns from the rotation at a to the one at b (rad/s, three numbers into v)
  function turn(q, a, b, fps, v, to) {
    var x0 = -q[a], y0 = -q[a + 1], z0 = -q[a + 2], w0 = q[a + 3], x1 = q[b], y1 = q[b + 1], z1 = q[b + 2], w1 = q[b + 3], x = w0 * x1 + x0 * w1 + y0 * z1 - z0 * y1, y = w0 * y1 - x0 * z1 + y0 * w1 + z0 * x1, z = w0 * z1 + x0 * y1 - y0 * x1 + z0 * w1, w = w0 * w1 - x0 * x1 - y0 * y1 - z0 * z1;
    if (w < 0) { x = -x; y = -y; z = -z; w = -w; } var s = Math.hypot(x, y, z), k = s > 1e-6 ? 2 * Math.atan2(s, w) / s * fps : 2 * fps; v[to] = x * k; v[to + 1] = y * k; v[to + 2] = z * k;
  }
  // the rotation at o goes half of the way to the middle between those at a and b
  function between(q, a, b, o) {
    var s = q[a] * q[b] + q[a + 1] * q[b + 1] + q[a + 2] * q[b + 2] + q[a + 3] * q[b + 3] < 0 ? -1 : 1, m = [0, 0, 0, 0], l = 0, k, d = 0; for (k = 0; k < 4; k++) { m[k] = q[a + k] + q[b + k] * s; l += m[k] * m[k]; } l = 1 / (Math.sqrt(l) || 1);
    for (k = 0; k < 4; k++) { m[k] *= l; d += m[k] * q[o + k]; } d = d < 0 ? -1 : 1; for (l = 0, k = 0; k < 4; k++) { m[k] = m[k] * d + q[o + k]; l += m[k] * m[k]; } l = 1 / (Math.sqrt(l) || 1); for (k = 0; k < 4; k++) q[o + k] = m[k] * l;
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
