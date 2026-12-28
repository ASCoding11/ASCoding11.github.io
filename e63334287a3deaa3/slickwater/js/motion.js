/*
 * What people do besides walking, running and fighting (RP.Motion): acts, things carried in a hand, ways of walking.
 *
 *   actor.act(name)            until told otherwise; act(null) ends it. Walking off ends it by itself. Gives back about how long one round takes (s)
 *       'lean'       the back against a wall: the actor stands facing away from it, its root 0.33 m from it
 *       'leanText'   the same, reading a phone.   'leanSide'  a shoulder against something on their left
 *       'sit'        sits down, sits, shifts about; act(null) stands up. The root stays at the feet, facing away from the seat: the
 *                    middle of the seat is 0.45 m behind the root and 0.46 m above it (a chair, a bench, the third step of a stoop)
 *       'film'       holds a phone up and films.   'text', 'phone', 'chat', 'cower', 'nervous', 'angry', 'excited', 'clap'
 *       'handsUp'    both hands up
 *       once each, then back:  'hail' (a cab), 'wave', 'shrug', 'laugh', 'knock', 'tryDoor', 'around', 'stretch', 'face', 'yawn'
 *   actor.speak(secs)          talks with their hands and mouth over whatever else they do (sitting too); others look on. speak(0) stops
 *   actor.reach(point, w)      the right hand goes to a point of the world, w 0..1 of the way (each frame; null: no more): a chess piece, a cup
 *   actor.startle(from, k, wait)   a flinch, on the move or not, turned away from `from` ({x, z}, or nothing), as strong as k (0 to 1), after `wait` seconds; then a
 *                              frightened face for a while. Those near a shot, a blast or a crash do it by themselves (K.fright)
 *   actor.feel(mood, secs)      the face alone, for so many seconds and then calm again; feel(null): calm at once
 *   actor.carry(what, color)   (or null) 'umbrella', 'coffee' (with a sip now and then), 'bag' (paper), 'case', 'duffel' (loot), 'stroller' (pushed, for walking only), 'cake' (four tiers, on both hands); null: nothing. Stays while
 *                              they walk, run and sit. The umbrella is in the left hand and the coffee in the right, the bags in the left
 *   actor.role                 'mara', 'jonah', 'guard', 'patrol', 'robber', 'office', 'tourist', 'old', 'young' or null: their own way of standing, walking,
 *                              running, jumping and hitting, worked out from who they are (K.roleOf). Written down in tools/people/roles.txt
 *   actor.gait(style)          'own' (their role's, or men's or women's plain walk), any role that has a walk, 'cool', 'brisk', 'stroll', 'slow' (old, tired), 'hurt', 'flee' (runs for dear
 *                              life). Everyone in the crowd gets one of the first four
 * The clips are assets/people/moves.* (tools/people/moves.py), which arrive after the start: until then an act does nothing.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, A = RP.Anim, C = RP.Chars, AP = C.Actor.prototype, K = RP.Motion = {};
  var ACT = {
    lean: { c: 'lean' }, leanText: { c: 'leanText' }, leanSide: { c: 'leanL' }, sit: { c: 'seat', into: 'sitDown', out: 'standUp', alt: ['seatWait', 'seatThink', 'seat'] },
    film: { c: 'photo', into: 'photoUp', out: 'photoDown', slow: 0.6, busy: 1 }, text: { c: 'text' }, phone: { c: 'phone', any: 1 }, chat: { c: 'talk' }, cower: { c: 'cower', any: 1, busy: 1 }, nervous: { c: 'nervous' }, angry: { c: 'angry' }, excited: { c: 'excited' }, clap: { c: 'clap', busy: 1 }, handsUp: { c: 'handsUp', busy: 1 },
    hail: { c: 'wave', once: 1 }, wave: { c: 'wave', once: 1 }, shrug: { c: 'shrug', once: 1, busy: 1 }, laugh: { c: 'laugh', once: 1 }, knock: { c: 'knock', once: 1 }, tryDoor: { c: 'tryDoor', once: 1, busy: 1 }, around: { c: 'around', once: 1 }, stretch: { c: 'stretch', once: 1, busy: 1 }, face: { c: 'face', once: 1 }, yawn: { c: 'yawn', once: 1 }
  };
  K.ACTS = ACT;
  function clipOf(a, n) { return a.sex === 'f' && A.clips[n + 'F'] ? n + 'F' : A.clips[n] ? n : null; }
  K.has = function (sex, act) { var d = ACT[act]; return !!(d && A.clips[d.c]); };

  // ------------------------------------------------------------------ acts
  AP.act = function (name, o) {
    var now = this._act; o = o || {}; if (name === 'stand') name = null; if ((now && !now.over ? now.name : null) === name && !(name && ACT[name] && ACT[name].once)) return 0;
    var d = name && ACT[name], f = o.fade == null ? 0.35 : o.fade;
    if (now && now.def.out && !now.over && f > 0 && !(this.st.speed > 0.3)) { var c0 = clipOf(this, now.def.out); this.playFull(c0, { fade: 0.25, outFade: 0.35 }); this._act = { name: now.name, def: now.def, over: true, t: 0, till: A.clips[c0].dur - 0.35, then: name }; return A.clips[c0].dur; }
    if (!d) { if (now) this.stopFull(f || 0.01); this._act = null; if (f === 0) this.fulls = []; return 0; }
    var c = clipOf(this, d.c); if (!c) return 0; var a = this._act = { name: name, def: d, t: 0, over: false, till: 1e9 }, into = d.into && f > 0 && clipOf(this, d.into);
    if (into) { this.playFull(into, { fade: 0.25, hold: true }); a.till = A.clips[into].dur - 0.3; a.next = c; return A.clips[into].dur; }
    this.playFull(c, { fade: f, speed: d.slow, loop: !d.once, hold: !d.once, outFade: 0.4, start: d.once || o.start != null ? o.start : Math.random() * A.clips[c].dur }); if (d.once) a.till = A.clips[c].dur - 0.05;
    return A.clips[c].dur;
  };
  function step(a, dt) {
    var s = a._act; if (!s) return; s.t += dt;
    if (a.dead || a.rag) { a._act = null; return; }
    if (a.st.speed > 0.3 && !(s.over && s.then)) { a.stopFull(0.3); a._act = null; return; }
    if (s.t < s.till) return;
    if (s.over) { a._act = null; if (s.then) a.act(s.then); return; }
    if (s.def.once) { a._act = null; return; }
    if (s.next) { a.playFull(s.next, { speed: s.def.slow, fade: s.sat ? 0.8 : 0.3, loop: true, hold: true }); s.sat = true; s.next = null; }
    else if (s.def.alt) { a.playFull(clipOf(a, s.def.alt[Math.floor(Math.random() * s.def.alt.length)]), { fade: 0.9, loop: true, hold: true }); }
    s.t = 0; s.till = s.def.alt ? 9 + Math.random() * 14 : 1e9;
  }
  AP.speak = function (secs) { this._speak = secs || 0; if (this.say) this.say(this._speak); };
  AP.reach = function (p, w) { if (!p || !(w > 0)) { this._to = null; return; } var r = this._to || (this._to = { p: new T.Vector3(), w: 0 }); r.p.copy(p); r.w = Math.min(1, w); };
  // nobody flinches twice at once, and each time in a row a little less
  // how the face feels for so many seconds; asked for again it only goes on for longer, and then it is calm again (nothing: calm at once, for a body that goes to somebody else)
  AP.feel = function (m, secs) { if (!m) { this._felt = null; this._fear = 0; if (this._face) this._face.ow = 0; if (this.mood) this.mood('calm'); return; } if (this.mood && (this._felt !== m || !(this._fear > 0))) this.mood(m); this._felt = m; this._fear = Math.max(this._fear || 0, secs); };
  AP.startle = function (from, k, wait) {
    if (this.dead || this.rag || this._flinch && this._flinch.t < 0.45) return; var side = Math.random() < 0.5 ? 1 : -1; k = k == null ? 1 : k; this._used = Math.min(0.6, (this._used || 0) + 0.2);
    if (from) { var y = M.wrap(Math.atan2(from.x - this.root.position.x, from.z - this.root.position.z) - this.root.rotation.y); if (Math.abs(y) > 0.25) side = y > 0 ? 1 : -1; }
    this._flinch = { t: -(wait || 0), k: k * (1.2 - this._used), side: side, on: false, up: Math.random(), in: Math.random(), long: 0.75 + Math.random() * 0.45 };
  };
  // everybody near a loud noise, when the sound gets there and a tenth of a second or two later
  K.fright = function (pos, r, k) {
    var not = []; if (RP.Peds) RP.Peds.list.forEach(function (m) { if (m.actor && (m.state === 'down' || m.state === 'getup' || m.state === 'dive' || m.brave)) not.push(m.actor); });
    if (RP.Crowd) RP.Crowd.list.forEach(function (h) { var a = h.actor; if (!a || !a.root.visible || not.indexOf(a) >= 0) return; var d = Math.hypot(a.root.position.x - pos.x, a.root.position.z - pos.z); if (d < r) a.startle(pos, k * (1 - 0.6 * d / r), d / 340 + 0.07 + Math.random() * 0.11); });
  };
  RP.on('crime', function (o) { if (o && o.pos && o.kind === 'shot' && o.loud > 30) K.fright(o.pos, 38, 1); }); RP.on('crash', function (o) { if (o && o.pos && (o.dv || 0) > 5) K.fright(o.pos, 20, 0.8); });

  // ------------------------------------------------------------------ who moves how (tools/people/roles.txt -> assets/people/roles.*)
  // a role has its own <role>.idle, .walk, .run, .sprint, .leap and .punch to .punch3, as many of them as roles.txt gives it
  var ROLE = { mara: 'mara', jonah: 'jonah', agent: 'mara', sentry: 'guard', sentry2: 'guard', enforcer: 'guard', elite: 'guard', marksman: 'guard', patrol: 'patrol', marlow: 'patrol', robber: 'robber', fenn: 'young', odell: 'old' };
  // passers-by by what they look like; the rest are any of the four but old
  var LOOK = { nym07: 'old', nym15: 'old', nym19: 'old', nyf10: 'old', nyf17: 'old', nym14: 'office', nym16: 'office', nym17: 'office', nym18: 'office', nyf13: 'office', nyf14: 'office', nyf15: 'office', nyf16: 'office', nym23: 'office', nyf18: 'office', nym02: 'young', nym04: 'young', nym05: 'young', nym25: 'young', nyf08: 'young', nyf19: 'young' }, ANY = ['own', 'own', 'office', 'tourist', 'young', 'cool'];
  K.roleOf = function (kind, body) { return ROLE[kind] || ROLE[body.split('_')[0]] || (/^patrol/.test(body) ? 'patrol' : /^rob\d/.test(body) ? 'robber' : LOOK[body] || null); };
  // how somebody of the crowd walks (js/crowd.js)
  K.suited = function (body) { return LOOK[body] === 'office'; };
  K.styleOf = function (body, any) { any = any || ANY; return LOOK[body] || any[Math.floor(Math.random() * any.length)]; };      // (any: the ways to walk to choose from, js/crowd.js has them by district)
  function roleClip(a, n) { var r = a.role + '.' + n; return a.sex === 'f' && A.clips[r + 'F'] ? r + 'F' : A.clips[r] ? r : null; }
  K.take = function (a) { var i = roleClip(a, 'idle'); if (i) a._idleN = i; a.gait('own'); if (a.role === 'old') a.quick = 1.17; };   // (old people: shorter steps, and more of them, at the same speed)
  // a blow or a jump of their own instead of the library's: the part of the clip used is moved along with its moment of contact, so the game's own timing stays
  var OWNS = { jab: 'punch', cross: 'punch1', hook: 'punch2', uppercut: 'punch3', jump: 'leap' }, DEFS = {};
  // (a passer-by does not roll like a fighter: they throw themselves forward and only just stay on their feet)
  var TRIP = { dur: 0.95, clip: 'trip', c1: 1.22, mask: 'full', fit: true, in: 0.09, out: 0.25 };
  K.own = function (a, m) {
    if (m.name === 'roll') { if ((a.kind === 'guest' || /^ny/.test(a.body)) && A.clips['trip']) { m.def = TRIP; m.c = A.clips['trip']; m.dur = TRIP.dur; } return; } if (!a.role) return;
    var n = OWNS[m.name] && roleClip(a, OWNS[m.name]), c = n && A.clips[n], o = m.c, d = m.def; if (!c) return; m.c = c; if (c.hit == null || o.hit == null) return;
    var k = n + '/' + m.name; if (!DEFS[k]) { var c1 = d.c1 != null ? Math.min(d.c1, o.dur) : o.dur; DEFS[k] = Object.assign({}, d, { c0: c.hit * (d.c0 || 0) / o.hit, c1: c.hit + (c1 - o.hit) * (c.dur - c.hit) / (o.dur - o.hit), hand: c.hand || d.hand }); } m.def = DEFS[k];
  };

  // ------------------------------------------------------------------ ways of walking
  var STYLE = { m: { own: ['walk', 'jog', 'sprint'], cool: ['cool', 'brisk', 'jog', 'sprint'], brisk: ['brisk', 'jog', 'sprint'], stroll: ['stroll', 'walk', 'jog', 'sprint'], slow: ['slow', 'walk', 'jog'], hurt: ['hurt', 'hurtRun'], flee: ['walk', 'jog', 'flee'] },
    f: { own: ['walkF', 'runF', 'sprint'], cool: ['coolF', 'briskF', 'runF', 'sprint'], brisk: ['briskF', 'runF', 'sprint'], stroll: ['strollF', 'walkF', 'runF', 'sprint'], slow: ['slowF', 'walkF', 'runF'], hurt: ['hurtF', 'hurtRun'], flee: ['walkF', 'runF', 'fleeF'] } };
  // the walk of a role, and then its own run and sprint or everybody's
  var LISTS = {};
  function listOf(sex, role) {
    var k = role + sex; if (LISTS[k]) return LISTS[k]; var a = { sex: sex, role: role }, w = roleClip(a, 'walk'), r = roleClip(a, 'run'), s = roleClip(a, 'sprint'); if (!w) return null;
    return LISTS[k] = [w, r || (sex === 'f' ? 'runF' : 'jog'), s || 'sprint'];
  }
  AP.gait = function (style) {
    this._style = style || 'own'; var L = listOf(this.sex, this._style === 'own' && this.role ? this.role : this._style) || STYLE[this.sex][this._style] || STYLE[this.sex].own; if (!L.every(function (n) { return A.clips[n]; })) { this._wantGait = this._style; return; }
    if (this._gait[0].F === L) return; if (this._mW > 0.2) { this._from = A.copy(this._from || A.pose(), this.P); this._fromW = 1; }      // (changed in the middle of a step: out of the pose they are in)
    this._wantGait = null; this._gait = [Object.assign({}, this._gait[0], { F: L })].concat(this._gait.slice(1));
  };

  // ------------------------------------------------------------------ things in the hand
  function tint(g, hex, k) { g = g.index ? g.toNonIndexed() : g; var n = g.attributes.position.count, c = new Float32Array(n * 3), q = RP.col(hex), m = k || 1; for (var i = 0; i < n; i++) { c[i * 3] = q.r * m; c[i * 3 + 1] = q.g * m; c[i * 3 + 2] = q.b * m; } g.setAttribute('color', new T.BufferAttribute(c, 3)); return g; }
  function join(L) { var n = 0, o = new T.BufferGeometry(); L.forEach(function (g) { n += g.attributes.position.count; }); ['position', 'normal', 'color'].forEach(function (k) { var a = new Float32Array(n * 3), i = 0; L.forEach(function (g) { a.set(g.attributes[k].array, i); i += g.attributes[k].array.length; }); o.setAttribute(k, new T.BufferAttribute(a, 3)); }); return o; }
  function at(g, x, y, z) { g.translate(x, y, z); return g; }
  function tube(pts, r, n) { return new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })), n || 12, r, 5); }
  // y up from the middle of the grip; z the way they face
  var MAKE = {
    // (this one stands on the ground: the bar they push is at the origin, 1 m up; lo: as seen from far away)
    stroller: function (hex, lo) {
      var L = [], n = lo ? 5 : 14, F = '#23252a', r = lo ? 2 : 10, i;
      [-1, 1].forEach(function (s) { var x = s * 0.24; L.push(tint(tube([[x * 0.86, 1.0, 0], [x, 0.94, 0.05], [x, 0.55, 0.36], [x, 0.13, 0.78]], 0.011, r), F)); L.push(tint(tube([[x, 0.66, 0.27], [x, 0.4, 0.26], [x, 0.13, 0.22]], 0.011, lo ? 1 : 5), F));
        [[0.13, 0.22, 0.13], [0.095, 0.8, 0.095]].forEach(function (w) { var g = new T.CylinderGeometry(w[0], w[0], 0.045, lo ? 7 : 18); g.rotateZ(Math.PI / 2); L.push(tint(at(g, x * 1.08, w[2], w[1]), '#141416')); if (lo) return; g = new T.CylinderGeometry(w[0] * 0.55, w[0] * 0.55, 0.05, 12); g.rotateZ(Math.PI / 2); L.push(tint(at(g, x * 1.08, w[2], w[1]), '#8d9096')); }); });
      var b = new T.CylinderGeometry(0.0165, 0.0165, 0.41, lo ? 4 : 10); b.rotateZ(Math.PI / 2); L.push(tint(at(b, 0, 1.0, 0), '#1a1613'));
      // the seat, laid back, a blanket over the front of it, the hood up and turned away: nobody can be seen inside
      var q = new T.BoxGeometry(0.4, 0.07, 0.4); q.rotateX(0.16); L.push(tint(at(q, 0, 0.47, 0.54), hex, 0.75)); q = new T.BoxGeometry(0.4, 0.5, 0.06); q.rotateX(-0.42); L.push(tint(at(q, 0, 0.7, 0.29), hex, 0.75)); q = new T.BoxGeometry(0.385, 0.24, 0.44, lo ? 1 : 4, 1, lo ? 1 : 4); var p = q.attributes.position; for (i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, 0.12 - 0.3 * Math.pow(p.getX(i) / 0.2, 2) * 0.35 - Math.max(0, p.getZ(i)) * 0.35); q.computeVertexNormals(); L.push(tint(at(q, 0, 0.6, 0.55), '#cfc8ba'));
      // the hood: cloth over three hoops that fan out from a hinge on either side, a little hollow between them, and the dark under it
      var P = [], na = lo ? 4 : 18, nx = lo ? 3 : 8, a0 = -0.35, a1 = 2.35, HY = 0.7, HZ = 0.47, V = function (u, w) { var t = a0 + (a1 - a0) * u, x = w * 2 - 1, r = 0.27 * (1 - 0.16 * Math.pow(Math.abs(x), 5)) * (1 - 0.05 * Math.abs(Math.sin(u * Math.PI * 3)) * (1 - x * x * 0.5)); return [x * 0.215, HY + Math.sin(t) * r * 1.02, HZ - Math.cos(t) * r]; }, tri = function (a, b, c) { P.push.apply(P, a.concat(b, c)); }, jx;
      for (i = 0; i < na; i++) { for (jx = 0; jx < nx; jx++) { var A0 = V(i / na, jx / nx), B0 = V((i + 1) / na, jx / nx), C0 = V((i + 1) / na, (jx + 1) / nx), D0 = V(i / na, (jx + 1) / nx); tri(A0, C0, B0); tri(A0, D0, C0); } [0, 1].forEach(function (w) { var c = [(w * 2 - 1) * 0.215, HY, HZ], a = V(i / na, w), b = V((i + 1) / na, w); if (w) tri(c, b, a); else tri(c, a, b); }); }
      var h = new T.BufferGeometry(); h.setAttribute('position', new T.BufferAttribute(new Float32Array(P), 3)); h.computeVertexNormals(); L.push(tint(h, hex));
      q = new T.PlaneGeometry(0.38, 0.24); q.rotateX(-0.75); L.push(tint(at(q, 0, 0.75, 0.53), '#08080a'));
      if (!lo) [0.34, 0.67, 1].forEach(function (u) { var a = []; for (i = 0; i <= 8; i++) { var e = V(u, i / 8); a.push([e[0] * 1.015, HY + (e[1] - HY) * 1.02, HZ + (e[2] - HZ) * 1.02]); } L.push(tint(tube(a, 0.006, 12), hex, 0.55)); });
      q = new T.BoxGeometry(0.36, 0.12, 0.42); L.push(tint(at(q, 0, 0.24, 0.45), '#191b1f')); return join(L);
    },
    umbrella: function (hex) {
      var L = [], N = 8, R = 0.54, y0 = 0.6, H = 0.2, i, j, k, m = 4, pos = [], V = function (a, u) { var in_ = a / (Math.PI * 2 / N), w = in_ - Math.floor(in_), s = Math.sin(w * Math.PI), r = R * u * (1 - 0.075 * s * u), y = y0 + H * (1 - Math.pow(u, 1.9)) + 0.022 * s * u * u; return [Math.sin(a) * r, y, Math.cos(a) * r]; };
      for (i = 0; i < N; i++) for (j = 0; j < m; j++) for (k = 0; k < 5; k++) { var a0 = (i + j / m) * Math.PI * 2 / N, a1 = (i + (j + 0.999) / m) * Math.PI * 2 / N, u0 = k / 5, u1 = (k + 1) / 5, p = V(a0, u0), q = V(a1, u0), r = V(a0, u1), s = V(a1, u1); pos.push.apply(pos, [].concat(p, r, s, p, s, q)); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.computeVertexNormals(); L.push(tint(g, hex));
      L.push(tint(at(new T.CylinderGeometry(0.0055, 0.0055, 0.8, 6), 0, 0.42, 0), '#8c9096')); L.push(tint(at(new T.CylinderGeometry(0.004, 0.006, 0.05, 6), 0, y0 + H + 0.02, 0), '#22242a'));
      for (i = 0; i < N; i++) { var a = i * Math.PI * 2 / N; L.push(tint(tube([[0, y0 - 0.12, 0], [Math.sin(a) * R * 0.5, y0 + H * 0.68, Math.cos(a) * R * 0.5]], 0.0022, 2), '#70747a')); }
      L.push(tint(tube([[0, 0.06, 0], [0, -0.07, 0], [0, -0.115, 0.018], [0, -0.125, 0.045], [0, -0.1, 0.066]], 0.0125, 10), '#2a1d15')); return join(L);
    },
    coffee: function (hex) {
      var L = [tint(at(new T.CylinderGeometry(0.041, 0.030, 0.118, 18, 1), 0, 0.012, 0), '#f1ede6'), tint(at(new T.CylinderGeometry(0.0405, 0.0345, 0.055, 18, 1, true), 0, 0.012, 0), hex), tint(at(new T.CylinderGeometry(0.039, 0.0435, 0.014, 18), 0, 0.077, 0), '#2b2a2a'), tint(at(new T.CylinderGeometry(0.0435, 0.0435, 0.005, 18), 0, 0.069, 0), '#2b2a2a')]; L[1].scale(1.02, 1, 1.02); return join(L);
    },
    bag: function (hex) {
      var g = new T.BoxGeometry(0.12, 0.32, 0.27, 2, 5, 3), p = g.attributes.position; for (var i = 0; i < p.count; i++) { var y = p.getY(i) / 0.32 + 0.5; p.setX(i, p.getX(i) * (1 - 0.35 * y) + 0.006 * Math.sin(p.getZ(i) * 40 + y * 9)); p.setZ(i, p.getZ(i) * (1 + 0.02 * Math.sin(y * 11))); } g.computeVertexNormals();
      var L = [tint(at(g, 0, -0.29, 0), hex)]; [-1, 1].forEach(function (s) { L.push(tint(tube([[s * 0.035, -0.14, 0.06], [s * 0.012, -0.02, 0.035], [s * 0.004, 0, 0], [s * 0.012, -0.02, -0.035], [s * 0.035, -0.14, -0.06]], 0.0032, 12), hex, 0.55)); }); return join(L);
    },
    'case': function (hex) {
      var L = [tint(at(new T.BoxGeometry(0.09, 0.29, 0.41), 0, -0.2, 0), hex), tint(at(new T.BoxGeometry(0.094, 0.012, 0.414), 0, -0.1, 0), '#17120e'), tint(tube([[0, -0.055, 0.075], [0, -0.012, 0.06], [0, 0, 0], [0, -0.012, -0.06], [0, -0.055, -0.075]], 0.009, 12), '#17120e')]; [-0.11, 0.11].forEach(function (z) { L.push(tint(at(new T.BoxGeometry(0.098, 0.028, 0.03), 0, -0.1, z), '#b59a5b')); }); return join(L);
    },
    duffel: function (hex) {
      var g = new T.CapsuleGeometry(0.155, 0.34, 6, 16, 6), p = g.attributes.position, i; for (i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i); p.setXYZ(i, x * (1 + 0.05 * Math.sin(y * 21)) , z * 0.86 - 0.02 * Math.cos(y * 7) + (z < 0 ? 0.012 * Math.sin(y * 33) : 0), y); }
      g.computeVertexNormals(); var ix = g.index.array; for (i = 0; i < ix.length; i += 3) { var t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } g.computeVertexNormals();
      var L = [tint(at(g, 0, -0.27, 0), hex), tint(at(new T.BoxGeometry(0.014, 0.008, 0.44), 0, -0.135, 0), '#0d0d0f')]; [-1, 1].forEach(function (s) { L.push(tint(tube([[s * 0.15, -0.28, 0.1], [s * 0.11, -0.13, 0.095], [s * 0.006, 0, 0.03], [s * 0.006, 0, -0.03], [s * 0.11, -0.13, -0.095], [s * 0.15, -0.28, -0.1]], 0.009, 16), '#0d0d0f')); }); return join(L);
    }
  };
  // the wedding cake of js/story/m03.js, four tiers on a silver board: the board's middle is the origin (js/sets/wedding.js has the one that stands on the table)
  MAKE.cake = function (hex) {
    var L = [tint(at(new T.CylinderGeometry(0.36, 0.36, 0.014, 24), 0, 0.007, 0), '#9ea3a8')], y = 0.014; [0.3, 0.235, 0.17, 0.11].forEach(function (R, i) {
      L.push(tint(at(new T.CylinderGeometry(R - 0.008, R, 0.14, 26), 0, y + 0.07, 0), hex)); for (var j = 0, n = 16 - i * 3; j < n; j++) { var a = j / n * Math.PI * 2; L.push(tint(at(new T.IcosahedronGeometry(0.016, 0), Math.sin(a) * R, y + 0.012, Math.cos(a) * R), i % 2 ? '#c98a90' : '#b08d3e')); }
      for (j = 0; j < 3; j++) L.push(tint(at(new T.IcosahedronGeometry(0.03 - j * 0.004, 1), Math.sin(i * 1.9 + j * 0.28) * (R - 0.03), y + 0.155, Math.cos(i * 1.9 + j * 0.28) * (R - 0.03)), j ? '#c98a90' : '#e6dccb')); y += 0.14;
    }); L.push(tint(at(new T.BoxGeometry(0.025, 0.08, 0.02), -0.018, y + 0.04, 0), '#141416')); L.push(tint(at(new T.ConeGeometry(0.026, 0.08, 7), 0.02, y + 0.04, 0), '#f1ede6')); return join(L);
  };
  var HOLD = {   // side: which hand; c: the clip the arm is taken from; up: how far it keeps upright by itself rather than going with the hand; swing: hangs
    umbrella: { side: 'l', c: 'umbrella', up: 0.82, colors: ['#15171c', '#15171c', '#1c2740', '#5a1a20', '#20382c'] }, coffee: { side: 'r', c: 'cup', up: 0.7, colors: ['#8a5a34', '#2f5a45', '#3a3a42'] },
    bag: { side: 'l', c: 'bag', swing: 1, colors: ['#a98558', '#e6e2da', '#2a2c33'] }, 'case': { side: 'l', c: 'bag', swing: 0.5, colors: ['#2b1b12', '#17171a', '#4a2d1b'] }, duffel: { side: 'l', c: 'bag', swing: 0.7, colors: ['#23262b', '#2c3324'] }, stroller: { side: 'l', c: 'umbrella', two: 'cup', colors: ['#2b3140', '#3a3d42', '#5a2a2e', '#2f4a44', '#8a7a62'] },
    cake: { side: 'l', c: 'umbrella', two: 'cup', under: [0.21, 0.98, 0.4, 0.48], colors: ['#e9e2d4'] }   // under: carried from below, the hands so far out, up and ahead, and how far ahead its middle is
  };
  var GEO = {}, mat = null, MASK = {}, GRIP = {};
  function geo(what, hex) { var k = what + hex; return GEO[k] || (GEO[k] = MAKE[what](hex)); }
  K.geo = geo; K.HOLD = HOLD;
  // an umbrella seen from far away: the canopy and its stick, for many at once (js/crowd.js); white, to be given each one's colour
  K.farUmbrella = function () { var g = new T.ConeGeometry(0.54, 0.2, 8, 1, true), s = new T.CylinderGeometry(0.008, 0.008, 0.62, 3, 1, true); return join([tint(at(g, 0, 0.7, 0), '#ffffff'), tint(at(s, 0, 0.3, 0), '#ffffff')]); };
  K.farStroller = function () { return MAKE.stroller('#ffffff', true); };
  // anything carried in a hand, seen from far away: a tapered box that hangs from it, to be given a size (FAR) and a colour
  K.farThing = function () { var g = new T.BoxGeometry(1, 1, 1), p = g.attributes.position; for (var i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setX(i, p.getX(i) * 0.7); g.computeVertexNormals(); return at(g, 0, -0.5, 0); };
  K.FAR = { bag: [0.12, 0.42, 0.27, 0], 'case': [0.09, 0.33, 0.41, 0], duffel: [0.29, 0.42, 0.6, 0], coffee: [0.08, 0.13, 0.08, 0.07] };
  function masks() { ['l', 'r'].forEach(function (s) { var re = new RegExp('^(clavicle|upperarm|lowerarm|hand|thumb|index|middle|ring|pinky)_.*' + s + '$'); MASK[s] = A.mask(function (n) { return re.test(n) ? 1 : 0; }); }); }
  AP.carry = function (what, hex, now) {
    what = what || null; if ((this._holds || null) === what && !hex && !now) return; this._holds = what;
    // (the arm first comes back from what it held)
    var h = what && HOLD[what], c = this._carry; if (c && c.w > 0.02 && !now) { c.next = [what, hex]; return; } if (c && c.mesh.parent) c.mesh.parent.remove(c.mesh); this._carry = null; if (!h) return;
    mat = mat || RP.Chars.lit(new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.72, metalness: 0, side: T.DoubleSide }), false, true);
    var m = new T.Mesh(geo(what, hex || h.colors[Math.floor(Math.random() * h.colors.length)]), mat); m.castShadow = true; m.receiveShadow = true; m.frustumCulled = false; m.visible = false; this.root.add(m);
    this._carry = { what: what, def: h, mesh: m, w: this._fresh > 0 ? 1 : 0, t: Math.random() * 5, sip: 8 + Math.random() * 16, sw: 0, sv: 0 };
  };

  // ------------------------------------------------------------------ called by chars.js: before the pose, on the finished pose, on the finished skeleton
  K.step = function (a, dt) {
    if (a._wantGait && A.clips.cool) a.gait(a._wantGait);
    if (a._fromW > 0) a._fromW = Math.max(0, a._fromW - dt / 0.4);
    // the weight in a start, a stop and a turn: worked out from how they really move, for everybody whose driver doesn't say (the player's does)
    if (!a.isPlayer && dt > 0) {
      var yw = a.root.rotation.y, v = a.st.speed || 0, L = a._last || (a._last = { y: yw, v: v, t: 0, a: 0 }), sm = 1 - Math.exp(-dt * 7);
      if (a._snap || a._fresh > 0) { L.t = L.a = 0; } else { L.t += (M.clamp(M.wrap(yw - L.y) / dt, -4, 4) - L.t) * sm; L.a += (M.clamp((v - L.v) / dt, -9, 9) - L.a) * sm; }
      L.y = yw; L.v = v; a.st.turnRate = L.t; a.st.accel = L.a; a.st.want = L.a > 0.5 ? a.st.goal || 0 : 0;   // (goal: how fast they mean to go, from whoever drives them)
    }
    step(a, dt); var c = a._carry, k;
    if (a._speak > 0) a._speak -= dt; if (a._speak > 0 || a._spW > 0) { a._spW = M.approach(a._spW || 0, a._speak > 0 && !a.dead ? 1 : 0, 2.5, dt); a._spT = (a._spT || Math.random() * 6) + dt; }
    if (a._used > 0) a._used = Math.max(0, a._used - dt * 0.05); var F = a._flinch;
    if (F) { F.t += dt; if (a.dead || a.rag || F.t > F.long) a._flinch = null; else if (F.t >= 0 && !F.on) { F.on = true; if (a._mass) a._mass.dv += 1.5 * F.k; a.feel('afraid', 6); } }
    k = !a.dead && !a.rag && (a._act && a._act.name === 'handsUp' && !a._act.over || a._idleAsk === 'handsUp'); a._huw = a._snap ? k ? 1 : 0 : M.approach(a._huw || 0, k ? 1 : 0, 3, dt); if (a._huw > 0) { a._hut = (a._hut || Math.random() * 20) + dt; if (!a._hup) a._hup = manner(); }
    if (a._fear > 0 && (a._fear -= dt) <= 0 && a.mood) a.mood('calm');
    if (c) { k = c.next || a.dead || a._act && a._act.def.busy || c.def.swing && a._act && a._act.name === 'sit' && !a._act.over || a._MF > 0.5 || a.held && (c.def.side === 'l' && !c.def.two ? !a.held.userData.oneHand : true) ? 0 : 1; c.w = a._snap ? k : M.approach(c.w, k, 4, dt); c.t += dt; c.sip -= dt; if (c.sip < -5.8) c.sip = 10 + Math.random() * 18; if (c.next && c.w <= 0.02) a.carry(c.next[0], c.next[1], true); }
  };
  K.pose = function (a, P, T1) {
    var c = a._carry; if (a._fromW > 0) A.mix(P, a._from, M.smooth(a._fromW)); if (!MASK.l && A.NB) masks();
    if (c && c.w > 0.001) {
      var n = clipOf(a, c.def.c), w = M.smooth(c.w); if (n) A.mix(P, A.sample(A.clips[c.def.side === 'l' && c.def.c === 'bag' ? 'bag' : n], c.t, T1), w, MASK[c.def.side]);
      if (c.def.two && (n = clipOf(a, c.def.two))) A.mix(P, A.sample(A.clips[n], c.t, T1), w, MASK.r);
      if (c.what === 'coffee' && c.sip < 0 && (n = clipOf(a, 'sip'))) A.mix(P, A.sample(A.clips[n], -c.sip, T1), w * M.smooth(-c.sip / 0.6) * M.smooth((5.8 + c.sip) / 0.6), MASK.r);
    }
    if (a._spW > 0.001 && A.clips.talk) { var sw = M.smooth(a._spW) * 0.85, st = A.sample(A.clips[clipOf(a, 'talk')], a._spT, T1); if (!(c && c.def.side === 'l' && c.w > 0.5)) A.mix(P, st, sw, MASK.l); if (!(c && c.def.side === 'r' && c.w > 0.5)) A.mix(P, st, sw, MASK.r); }
  };
  // a hand's own directions and the middle of its grip, in its bone's frame
  function grip(a, side) { var k = a.body + side; return GRIP[k] || (GRIP[k] = C.palmOf(a.body, side)); }
  var _p = new T.Vector3(), _q = new T.Quaternion(), _u = new T.Vector3(), _f = new T.Vector3(), _x = new T.Vector3(), _m = new T.Matrix4(), UP = new T.Vector3(0, 1, 0);
  // the phone somebody films with: held across, between their two hands, its lens the way they face
  var phone = null, _l = new T.Vector3();
  function film(a) {
    var on = a._act && a._act.name === 'film' && !a.dead && (a._act.over ? a._act.t < 0.9 : a._act.sat || a._act.t > 0.7 || a._act.till > 1e8) && a.lodLevel < 2; if (!on) { if (a._film) a._film.visible = false; return; }
    if (!phone) phone = new T.Mesh(join([tint(new T.BoxGeometry(0.158, 0.076, 0.009), '#15161a'), tint(at(new T.BoxGeometry(0.148, 0.069, 0.001), 0, 0, -0.005), '#8fb0cc', 1.3), tint(at(new T.BoxGeometry(0.03, 0.03, 0.003), 0.055, 0.017, 0.006), '#2a2c33')]), new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.35, metalness: 0.2 }));
    var m = a._film; if (!m) { m = a._film = phone.clone(); m.castShadow = true; m.frustumCulled = false; a.root.add(m); } m.visible = true; _p.set(0, 0, 0);
    ['l', 'r'].forEach(function (s) { var g = grip(a, s); a.bones['hand_' + s].getWorldQuaternion(_q); a.bones['hand_' + s].getWorldPosition(_l); _l.addScaledVector(_f.copy(g.fd).applyQuaternion(_q), g.len * 1.15).addScaledVector(_f.copy(g.palm).applyQuaternion(_q), 0.02); _p.addScaledVector(_l, 0.5); if (s === 'l') _x.copy(_l); else _x.sub(_l); });
    _x.normalize(); _f.set(0, 0, 1).applyQuaternion(a.root.quaternion); _f.addScaledVector(_x, -_f.dot(_x)).normalize(); _u.crossVectors(_f, _x); _q.setFromRotationMatrix(_m.makeBasis(_x, _u, _f)); a.root.worldToLocal(_p); m.position.copy(_p); m.quaternion.copy(a.root.quaternion).invert().multiply(_q); m.updateMatrixWorld(true);
  }
  // both hands on the bar of what they push: each turned until it lies across the bar, palm down, then brought there
  var _h = new T.Vector3(), _k = new T.Vector3(), _r = new T.Quaternion(), _w = new T.Quaternion();
  function push(a, c) {
    var m = c.mesh, B = a.bones, U = c.def.under, up = U ? U[1] * (1 - 0.34 * (a._cw || 0)) : 1; m.position.set(0, U ? up + 0.02 : 0, U ? U[3] : 0.4); m.quaternion.identity(); m.updateMatrixWorld(true); if (a.lodLevel > 1) return;
    ['l', 'r'].forEach(function (s) {
      var g = grip(a, s), k = s === 'l' ? 1 : -1, H = B['hand_' + s]; _h.set(k * (U ? U[0] : 0.15), up, U ? U[2] : 0.4); a.root.localToWorld(_h); _x.set(-k, 0, 0).applyQuaternion(a.root.quaternion);
      H.getWorldQuaternion(_q);
      if (U) {   // palms up, the fingers forward and a little in
        _k.copy(g.palm).normalize(); _u.crossVectors(_k, g.fd).normalize(); _f.crossVectors(_u, _k); _w.setFromRotationMatrix(_m.makeBasis(_u, _k, _f)).invert(); _f.set(-k * 0.35, 0, 1).normalize(); _u.crossVectors(UP, _f); _r.setFromRotationMatrix(_m.makeBasis(_u, UP, _f)); _w.premultiply(_r).premultiply(a.root.quaternion);
      } else { _r.setFromUnitVectors(_k.copy(g.kn).applyQuaternion(_q).normalize(), _x); _w.copy(_r).multiply(_q); }
      _p.copy(_h).addScaledVector(_f.copy(g.fd).applyQuaternion(_w), -g.len * 0.98).addScaledVector(_f.copy(g.palm).applyQuaternion(_w), -0.03); _u.set(k * 0.6, -0.8, -0.3).applyQuaternion(a.root.quaternion);
      C.twoBone(B['upperarm_' + s], B['lowerarm_' + s], H, _p, 1, _u); H.parent.getWorldQuaternion(_q); H.quaternion.copy(_q.invert().multiply(_w)); H.updateMatrixWorld(true);
    });
  }
  // the hand to something in front of them: a little out of the back, the fingers forward and down, the rest from the arm
  function turn(b, q) { b.getWorldQuaternion(_q); _q.premultiply(q); b.parent.getWorldQuaternion(_w); b.quaternion.copy(_w.invert().multiply(_q)); b.updateMatrixWorld(true); }
  function grab(a, r) {
    var B = a.bones, g = grip(a, 'r'), H = B.hand_r, w = M.smooth(r.w); _x.set(1, 0, 0).applyQuaternion(a.root.quaternion); turn(B.spine_01, _r.setFromAxisAngle(_x, 0.2 * w)); turn(B.spine_03, _r.setFromAxisAngle(_x, 0.12 * w));
    _f.set(0, -0.72, 0.7).applyQuaternion(a.root.quaternion); H.getWorldQuaternion(_q); _r.setFromUnitVectors(_k.copy(g.fd).applyQuaternion(_q).normalize(), _f); _h.copy(r.p).addScaledVector(_f, -g.len * 1.9); H.getWorldPosition(_p); _p.lerp(_h, w); B.upperarm_r.getWorldPosition(_u); _u.add(_x.set(-0.35, -0.9, -0.15).applyQuaternion(a.root.quaternion));
    var h0 = _r.clone().multiply(_q), hq = _q.clone().slerp(h0, w); C.ikPole(B.upperarm_r, B.lowerarm_r, H, _p, _u, w); H.parent.getWorldQuaternion(_q); H.quaternion.copy(_q.invert().multiply(hq)); H.updateMatrixWorld(true);
  }
  // hands up: everybody their own way. How far over the shoulder the wrist is, how far out and ahead, and how much one hand is behind the other
  function manner() { var r = Math.random(), h = r < 0.3 ? 0.06 : r < 0.75 ? 0.2 : 0.36; return { up: h + Math.random() * 0.08, out: 0.13 + Math.random() * 0.14, fore: 0.10 + Math.random() * 0.13 - (h > 0.3 ? 0.06 : 0), odd: (Math.random() - 0.5) * 0.16, wide: (Math.random() - 0.5) * 0.1, shake: 0.002 + Math.random() * 0.006 }; }
  var SD = ['l', 'r'], _t = new T.Vector3(), _o = new T.Vector3();
  function surrender(a) {
    var w = M.smooth(a._huw), m = a._hup, B = a.bones, z = (a.height || 1.78) / 1.78, rq = a.root.quaternion, t = a._hut;
    for (var i = 0; i < 2; i++) {
      var s = SD[i], k = i ? -1 : 1, U = B['upperarm_' + s], H = B['hand_' + s]; U.getWorldPosition(_u);
      _t.set(k * (m.out + k * m.wide) + Math.sin(t * 0.9 + i * 2) * 0.008, m.up + k * m.odd + Math.sin(t * 0.7 + i) * 0.012 + Math.sin(t * 31 + i * 1.7) * m.shake, m.fore + Math.sin(t * 27 + i) * m.shake).multiplyScalar(z).applyQuaternion(rq).add(_u);
      H.getWorldPosition(_p); _p.lerp(_t, w); _o.set(k * 0.75, -0.7, -0.05).applyQuaternion(rq).add(_u); H.getWorldQuaternion(_r); C.ikPole(U, B['lowerarm_' + s], H, _p, _o, 1);
      // (the palms stay to the front, as in the capture)
      H.parent.getWorldQuaternion(_q); H.quaternion.copy(_q.invert().multiply(_r)); H.updateMatrixWorld(true);
    }
  }
  // a flinch: up within a tenth of a second, held for a moment, gone within one. Shoulders to the ears, chin down, the back round, the face away from the noise, the
  // hands between it and the chest, the nearer one higher. (The knees give through the springs of js/chars.js)
  function flinch(a, F) {
    var t = F.t, e = (t < 0.1 ? M.smooth(t / 0.1) : t < 0.24 ? 1 : 1 - M.smooth((t - 0.24) / (F.long - 0.24))) * Math.min(1, F.k), B = a.bones, rq = a.root.quaternion, i; if (!(e > 0.0001)) return;
    _x.set(1, 0, 0).applyQuaternion(rq); turn(B.spine_01, _r.setFromAxisAngle(_x, 0.09 * e)); turn(B.spine_03, _r.setFromAxisAngle(_x, 0.2 * e)); turn(B.spine_03, _r.setFromAxisAngle(UP, -F.side * 0.2 * e)); turn(B.neck_01, _r.setFromAxisAngle(_x, 0.1 * e)); turn(B.Head, _r.setFromAxisAngle(_x, 0.14 * e)); turn(B.Head, _r.setFromAxisAngle(UP, -F.side * 0.28 * e));
    _f.set(0, 0, 1).applyQuaternion(rq); turn(B.clavicle_l, _r.setFromAxisAngle(_f, 0.26 * e)); turn(B.clavicle_r, _r.setFromAxisAngle(_f, -0.26 * e));
    var c = a._carry, z = (a.height || 1.78) / 1.78; if (c && c.def.two || a._act && a._act.name === 'film' || a._huw > 0.1 || a.held) return;
    var ea = (t < 0.24 ? M.smooth(M.clamp((t - 0.02) / 0.22, 0, 1)) : t < 0.32 ? 1 : 1 - M.smooth(M.clamp((t - 0.32) / (F.long - 0.32), 0, 1))) * Math.min(1, F.k);   // (an arm is heavier than a chin: later, and slower)
    for (i = 0; i < 2; i++) {
      var s = SD[i], k = i ? -1 : 1, near = k === F.side, load = c && c.w > 0.3 && c.def.side === s, w = ea * (load ? c.def.swing ? 0.15 : 0.4 : near ? 0.95 : 0.8); B['upperarm_' + s].getWorldPosition(_u); var H = B['hand_' + s];
      _t.set(-k * (0.02 + 0.07 * F.in), near ? -0.02 + 0.12 * F.up : -0.17 + 0.09 * F.up, near ? 0.31 : 0.26).multiplyScalar(z).applyQuaternion(rq).add(_u); H.getWorldPosition(_p); _t.y += 0.05 * Math.sin(Math.min(1, w) * Math.PI) * (1 - w); _p.lerp(_t, w);
      _o.set(k * 0.5, -0.9, -0.1).applyQuaternion(rq).add(_u); C.ikPole(B['upperarm_' + s], B['lowerarm_' + s], H, _p, _o, 1);
    }
  }
  K.post = function (a, dt) {
    if (a._huw > 0.001 && a.lodLevel < 3) surrender(a); if (a._flinch && a._flinch.t > 0) flinch(a, a._flinch);
    if (a._act && a._act.name === 'film' || a._film && a._film.visible) film(a);
    if (a._to && a.lodLevel < 2) grab(a, a._to);
    var c = a._carry; if (!c) return;
    // sitting, a bag stands on the ground beside them
    if (c.def.swing && a._act && a._act.name === 'sit' && c.w < 0.5) { c.mesh.visible = true; c.mesh.position.set(0.36, c.what === 'case' ? 0.35 : c.what === 'bag' ? 0.45 : 0.43, -0.12); c.mesh.quaternion.identity(); return; }
    var show = c.w > 0.45; c.mesh.visible = show; if (!show) return;
    if (c.def.two) { push(a, c); return; }
    var d = c.def, g = grip(a, d.side), hand = a.bones['hand_' + d.side]; hand.getWorldQuaternion(_q); hand.getWorldPosition(_p);
    _p.addScaledVector(_f.copy(g.fd).applyQuaternion(_q), g.len * 0.98).addScaledVector(_f.copy(g.palm).applyQuaternion(_q), 0.036);
    _u.copy(g.kn).applyQuaternion(_q); if (d.up) { if (c.what === 'coffee' && c.sip < 0) _u.lerp(UP, 0.45); else _u.lerp(UP, d.up); } else _u.copy(UP); _u.normalize();
    _f.set(0, 0, 1).applyQuaternion(a.root.quaternion);
    if (d.swing) {   // hangs, and swings a little with the step
      var want = Math.sin(a.phase * Math.PI * 2 + 0.6) * 0.16 * d.swing * Math.min(1.6, a.st.speed || 0) * a._mW; c.sv += ((want - c.sw) * 60 - c.sv * 9) * Math.min(dt, 0.04); c.sw += c.sv * Math.min(dt, 0.04);
      _u.addScaledVector(_f, c.sw); _u.normalize();
    }
    _x.crossVectors(_u, _f).normalize(); _f.crossVectors(_x, _u); _q.setFromRotationMatrix(_m.makeBasis(_x, _u, _f));
    // (the root carries the actor's size and place)
    var r = a.root; r.worldToLocal(_p); c.mesh.position.copy(_p); c.mesh.quaternion.copy(r.quaternion).invert().multiply(_q); c.mesh.updateMatrixWorld(true);
  };
})();
