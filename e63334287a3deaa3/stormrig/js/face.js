/*
 * Faces (SR.Face): what a person's 14 face joints do (tools/people/people.py, FACE). chars.js gives every body that has them an
 * a.face and steps it last in the body's frame, close up only; further off a face rests.
 *   a.face.say(line id | null)      the mouth speaks that line (js/mouths.js has when each sound comes). The 'line' event does this
 *                                   for Kit, for whoever is in SR.Foes.cast, and for the nearest Wrecker when one of them shouts
 *   a.face.mood = 'worry'           null, worry, anger, smile, sad, pain, effort, focus, awe, asleep, dead; a.face.k: how much of it (1).
 *                                   Most lines bring their own while they last (SR.FEEL in js/lines.js), and a Wrecker's comes from the fight
 *   a.face.look = V3 | function | null     what the eyes are on (without it: whatever the man watches). They get there before the
 *                                   head does, stay on it while the head turns, and are never quite still
 *   a.face.jolt(k)                  a short wince (a.flinch does it)
 * A mouth is where the sounds round this moment put it, each by how much it matters: lips have to meet for an m, but an l takes the
 * shape of its neighbours. It runs a little ahead of the sound, as mouths do.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, NAMES = ['jaw', 'lip_b', 'lip_t', 'corner_l', 'corner_r', 'eye_l', 'eye_r', 'lid_l', 'lid_r', 'lidb_l', 'lidb_r', 'brow_m', 'brow_l', 'brow_r'];
  var q = new T.Quaternion(), qh = new T.Quaternion(), v = new T.Vector3(), w = new T.Vector3(), X = new T.Vector3(1, 0, 0), e = new T.Euler(0, 0, 0, 'YXZ');
  //           jaw  wide round press teeth  up   how much it matters
  var SHAPE = { a: [1, .12, 0, 0, 0, .3, 1], e: [.62, .5, 0, 0, 0, .3, 1], i: [.26, .9, 0, 0, 0, .25, 1], o: [.66, 0, .7, 0, 0, .05, 1.2], u: [.26, 0, 1, 0, 0, 0, 1.5], m: [0, .05, 0, 1, 0, 0, 5], f: [.12, .1, 0, 0, 1, .2, 3], t: [.24, .15, 0, 0, 0, .25, .9],
    s: [.09, .5, 0, 0, 0, .5, 1.4], l: [.24, .2, 0, 0, 0, .15, .6], k: [.34, .1, 0, 0, 0, .1, .5], r: [.24, 0, .5, 0, 0, .05, .9], _: [0, 0, 0, 0, 0, 0, .8] };
  //              brow: middle, ends; lids: upper, lower; corners: out, up; lips: pressed, upper up; jaw
  var MOOD = { worry: [.95, -.15, -.10, .10, 0, -.35, .1, 0, 0], anger: [-1, -.35, .16, .35, 0, -.35, .35, 0, 0], smile: [.1, .25, .05, .55, .75, .95, 0, .15, .03], sad: [.8, -.6, .26, .1, -.1, -.6, .1, 0, 0], pain: [-.75, -.7, .62, .8, .8, -.1, 0, .7, .16],
    effort: [-.9, -.55, .3, .6, .6, -.15, .5, .3, .04], focus: [-.45, -.12, .1, .28, 0, -.06, .3, 0, 0], awe: [.6, .95, -.2, 0, 0, 0, 0, .05, .24], asleep: [0, 0, 1, 0, 0, 0, 0, 0, .05], dead: [0, 0, .74, 0, 0, -.2, 0, 0, .22] }, NONE = [0, 0, 0, 0, 0, 0, 0, 0, 0];

  // a line's sounds: their shapes, when each starts, which are stressed. Read once per line
  var read = {}; function sounds(id) {
    if (read[id] !== undefined) return read[id]; var s = SR.MOUTHS && SR.MOUTHS[id]; if (!s) return read[id] = null; var o = { c: [], t: [], hit: [], ask: /\?$/.test((SR.LINES[id] || ['', ''])[1]) }, t = 0, i, c;
    for (i = 0; i < s.length; i += 2) { c = s[i].toLowerCase(); o.c.push(SHAPE[c] || SHAPE._); o.t.push(t); o.hit.push(c !== s[i] ? 1 : 0); t += parseInt(s[i + 1], 36) >= 0 && s[i + 1] === s[i + 1].toLowerCase() ? parseInt(s[i + 1], 36) / 50 : (s.charCodeAt(i + 1) - 65 + 36) / 50; }
    o.t.push(t); o.dur = t; return read[id] = o;
  }

  function Face(a) {
    var b = a.bones, me = this, u; this.a = a; this.j = NAMES.map(function (n) { var o = b[n]; return { o: o, p: o.position.clone(), q: o.quaternion.clone() }; }); this.by = {}; NAMES.forEach(function (n, i) { me.by[n] = me.j[i]; });
    u = a.model.userData; this.blink = (u.blink || .62) * 1.18; this.s = (u.h || 1.8) / 1.8; this.m = [0, 0, 0, 0, 0, 0]; this.now = NONE.slice(); this.mood = null; this.k = 1; this.look = null; this.id = null; this.time = null; this.i = 0;
    this.bT = M.rnd(.4, 4); this.b = 0; this.bs = 0; this.gx = this.gy = this.wx = this.wy = this.dx = this.dy = 0; this.gT = 0; this.away = 0; this.brow = this.browW = 0; this.nod = this.nodW = 0; this.hurt = 0; this.rest = true;
  }
  var FP = Face.prototype; SR.Face = Face; Face.has = function (b) { return !!(b.jaw && b.lid_l); };
  FP.say = function (id, time) { this.id = id && sounds(id) ? id : null; this.time = time || null; this.i = 0; if (id) { this.said = SR.FEEL && SR.FEEL[id] || null; this.saidT = (this.id ? sounds(id).dur : 1.5) + .6; } };
  // what shows on it: how the line is meant, or what the scene has asked for, or how the fight is going for him
  FP.feel = function (dt) {
    var a = this.a, m = a.man; this.kk = 1; if (a.dead || a.rag) return 'dead'; if (this.said) { if ((this.saidT -= dt) > 0) { this.kk = this.said[1]; return this.said[0]; } this.said = null; }
    this.kk = this.k; if (this.mood || !m || m.friend) return this.mood; if (m.asleep || m.gm === 'nap') return 'asleep'; if (m.gm) { this.kk = m.gm === 'chase' ? .9 : .4; return m.gm === 'chase' ? 'anger' : m.gm === 'round' ? null : 'focus'; } this.kk = .85; return m.hp < m.hpMax * .35 ? 'worry' : 'anger';
  };
  FP.jolt = function (k) { this.hurt = Math.max(this.hurt, k == null ? 1 : k); };

  // where the eyes should be, as angles in the head's own upright frame; false: nothing to look at, or it is behind
  FP.aim = function (dt) {
    var a = this.a, t = this.look, man = a.man, P = SR.G.player; if (typeof t === 'function') t = t(); if (!t && a.isPlayer && P && P.actor === a) t = P.watch; if (!t && man && man.watch && !man.asleep) t = typeof man.watch === 'function' ? man.watch() : man.watch; if (!t || a.dead) return false;
    if (!SR.Chars.headOf(t, w)) return false; if (!this.look && w.y - a.root.position.y < .5) w.y += 1.62;                 // (a man told to watch a spot on the floor means whoever stands there)
    var el = this.by.eye_l; el.o.getWorldPosition(v); a.bones.Head.getWorldQuaternion(qh).multiply(el.q); w.sub(v).applyQuaternion(q.copy(qh).invert()); var y = Math.atan2(w.x, w.z), p = Math.atan2(w.y, Math.hypot(w.x, w.z)); if (Math.abs(y) > 1.15) return false; this.wx = M.clamp(y, -.6, .6); this.wy = M.clamp(p, -.45, .36); return true;
  };

  FP.still = function () { if (this.rest) return; this.rest = true; this.j.forEach(function (j) { j.o.position.copy(j.p); j.o.quaternion.copy(j.q); }); };
  FP.step = function (dt, lod) {
    if (lod > 0) { this.still(); return; } this.rest = false; dt = Math.min(dt, .1);
    var a = this.a, by = this.by, s = this.s, i, k, n, tgt, talk = this.id && sounds(this.id), t = 0, m = this.m, mood = MOOD[this.feel(dt)] || NONE, now = this.now, kk = this.kk, asleep = mood === MOOD.asleep || mood === MOOD.dead;
    // ---- the mouth
    for (i = 0; i < 6; i++) m[i] *= Math.exp(-dt * 18);
    if (talk) {
      t = (this.time ? this.time() : 0) + .05; if (t > talk.dur + .3) this.id = null; var sum = 0, o0 = 0, o1 = 0, o2 = 0, o3 = 0, o4 = 0, o5 = 0, W = .075, c, x0, x1; while (this.i > 0 && talk.t[this.i] > t - W) this.i--; while (this.i < talk.c.length - 1 && talk.t[this.i + 1] <= t - W) this.i++;
      for (n = this.i; n < talk.c.length && talk.t[n] < t + W; n++) {
        c = talk.c[n]; x0 = M.clamp((talk.t[n] - t) / W, -1, 1); x1 = M.clamp((talk.t[n + 1] - t) / W, -1, 1); k = ((x1 + Math.sin(Math.PI * x1) / Math.PI) - (x0 + Math.sin(Math.PI * x0) / Math.PI)) * c[6]; if (k <= 0) continue; sum += k; var big = talk.hit[n] ? 1.18 : .86; o0 += c[0] * k * big; o1 += c[1] * k; o2 += c[2] * k; o3 += c[3] * k; o4 += c[4] * k; o5 += c[5] * k;
        if (talk.hit[n] && this.hitN !== n && talk.t[n] <= t) { this.hitN = n; if (Math.random() < .55) this.browW = .55 + .5 * Math.random(); this.nodW = .6 + .5 * Math.random(); }
      }
      if (sum > 0) { m[0] = o0 / sum; m[1] = o1 / sum; m[2] = o2 / sum; m[3] = o3 / sum; m[4] = o4 / sum; m[5] = o5 / sum; }
      if (talk.ask && t > talk.dur * .6) this.browW = Math.max(this.browW, .8);
    } else this.hitN = -1;
    this.browW *= Math.exp(-dt * 4); this.brow = M.damp(this.brow, this.browW, 14, dt); this.nodW *= Math.exp(-dt * 7); this.nod = M.damp(this.nod, this.nodW, 10, dt); this.hurt = Math.max(0, this.hurt - dt * 1.7);
    for (i = 0; i < 9; i++) now[i] = M.damp(now[i], mood[i] * kk + (MOOD.pain[i] - mood[i] * kk) * Math.min(1, this.hurt * 1.4), this.hurt > .3 ? 26 : 6, dt);
    // ---- the eyes: on their target, with the small jumps between a face's two eyes and its mouth; now and then away and back
    var seen = this.aim(dt); if ((this.gT -= dt) < 0) { this.away = talk && Math.random() < .16 || !seen && Math.random() < .5 ? 1 : 0; if (seen && !this.away) { this.gT = M.rnd(.35, 1.5); this.dx = M.rnd(-.022, .022); this.dy = M.rnd(-.03, .012); } else { this.gT = seen ? M.rnd(.4, .9) : M.rnd(.7, 2.6); this.dx = M.rnd(-.22, .22); this.dy = M.rnd(-.12, .05); } }
    var gx = (seen ? this.wx : 0) + this.dx, gy = (seen ? this.wy : -.03) + this.dy, far = Math.hypot(gx - this.gx, gy - this.gy); if (far > .3 && this.b <= 0 && Math.random() < .4) this.bT = 0; k = 1 - Math.exp(-dt * 42); this.gx += (gx - this.gx) * k; this.gy += (gy - this.gy) * k; if (asleep) this.gx = this.gy = 0;
    // ---- blinks: shut in .07 s, open again in .16; at the end of what is said more often than in the middle
    this.bT -= dt; if (this.bT < 0 && this.b <= 0) { this.b = .26; this.bT = Math.random() < .14 ? .3 : M.rnd(1.9, 5.2); } if (this.b > 0) { this.b -= dt; var bt = .26 - this.b; this.bs = bt < .07 ? bt / .07 : bt < .10 ? 1 : Math.max(0, 1 - (bt - .10) / .16); this.bs = this.bs * this.bs * (3 - 2 * this.bs); } else this.bs = 0;
    // ---- and where that puts the joints
    var jaw = M.sat(m[0] * .82 + now[8]) * (1 - .9 * m[3]), press = Math.max(m[3], now[6] * (1 - M.sat(m[0] * 3))), wide = m[1] * .8 + now[4], round = m[2], teeth = m[4], up = m[5] + now[7], drop = jaw * .155;
    put(by.jaw, 0, -.0015 * jaw, .001 * jaw, drop); put(by.lip_b, 0, (.0032 * press + .0042 * teeth) * s, (.0034 * round - .0042 * teeth - .0010 * press) * s, -.10 * round); put(by.lip_t, 0, (.0030 * up + .0012 * jaw - .0016 * press - .0008 * round) * s, (.0034 * round - .0008 * press) * s, 0);
    var cx = (.0040 * wide - .0078 * round - .0048 * jaw) * s, cy = (-.0058 * jaw + .0070 * now[5] + .0008 * wide) * s, cz = (.0028 * round - .0022 * wide - .0016 * M.sat(now[5])) * s; put(by.corner_l, cx, cy, cz, 0); put(by.corner_r, -cx, cy, cz, 0);
    turn(by.eye_l, this.gx, this.gy); turn(by.eye_r, this.gx, this.gy); k = this.blink; var shut = M.clamp(Math.max(now[2] - (now[2] < .9 ? this.gy * .55 / k : 0), this.bs), -.3, 1); put(by.lid_l, 0, 0, 0, k * shut); put(by.lid_r, 0, 0, 0, k * shut); shut = Math.max(M.sat(shut), now[3] * .9) * -.25 * k; put(by.lidb_l, 0, 0, 0, shut); put(by.lidb_r, 0, 0, 0, shut);
    var bm = now[0] + this.brow * .8 - this.bs * .12, bo = now[1] + this.brow * .7 - this.bs * .1; put(by.brow_m, 0, .0058 * bm * s, bm < 0 ? .0006 * -bm * s : 0, 0); put(by.brow_l, 0, .0058 * bo * s, 0, 0); put(by.brow_r, 0, .0058 * bo * s, 0, 0);
    if (this.nod > .01 && a.bones.Head) { a.bones.Head.quaternion.multiply(q.copy(by.eye_l.q).multiply(qh.setFromAxisAngle(X, .045 * this.nod)).multiply(w4.copy(by.eye_l.q).invert())); a.bones.Head.updateMatrixWorld(true); }
  };
  var w4 = new T.Quaternion();
  // a joint moved (metres, in the head's upright frame) and tipped forward-down about its own place
  function put(j, x, y, z, r) { j.o.position.copy(j.p).add(v.set(x, y, z).applyQuaternion(j.q)); if (r) j.o.quaternion.copy(j.q).multiply(q.setFromAxisAngle(X, r)); else j.o.quaternion.copy(j.q); }
  function turn(j, yaw, pitch) { e.set(-pitch, yaw, 0); j.o.quaternion.copy(j.q).multiply(q.setFromEuler(e)); }

  // whoever has the word. A Wrecker who shouts is the nearest one still on his feet
  SR.on('line', function (id, who, o) {
    var L = [], P = SR.G.player, cast = SR.Foes && SR.Foes.cast, k, m, d, best = 1e9, c = SR.R.camera; if (P && P.actor) L.push(['kit', P.actor]); for (k in cast) if (cast[k].a) L.push([k, cast[k].a]);
    if (who === 'wr' && !(cast && cast.wr)) { m = o && o.by; if (!m) SR.G.foes.forEach(function (f) { if (!f.alive || f.rag || f.friend || !f.a || !f.a.face) return; d = f.pos.distanceToSquared(c.position); if (d < best) { best = d; m = f; } }); if (m && m.a) L.push(['wr', m.a]); }
    L.forEach(function (x) { if (x[1].face) x[1].face.say(x[0] === who ? id : null, SR.lineTime); });
  });
})();
