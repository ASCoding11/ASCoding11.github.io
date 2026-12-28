/*
 * Camera (RP.Cam): orbits freely round the player without turning them; pulls into a closer right-shoulder view when
 * aiming, widens with a little motion when sprinting, shifts to the open side in cover, goes to a scope view with the
 * sniper rifle, and V switches to first person (while aiming, V changes shoulder instead: C.swap). It never passes
 * through walls: casts from the player's axis pull it in at once, feelers to both sides bring it in gently before a
 * corner does, and it goes back out eased. With a wall at that shoulder it looks over the other one by itself. Backed
 * against a wall it rises over the head; when that still leaves it on top of the player, the player isn't drawn.
 * C.bump(k): a dip when landing. With a pad or by touch the view comes round behind you as you run.
 * Aim assist lives here too: Assisted Full (snap and follow), Assisted Partial (snap on aim, then free), Free Aim
 * Assisted (slows over targets), Free Aim (none). Flick the look input while locked to switch targets. Every assisted
 * mode also helps without aiming: while firing from the hip the view slows over a target and drifts onto it, and a
 * shot whose sight line passes close to a guard goes to him (C.magnet, used by the player's shots).
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, TU = RP.TUNING;
  var C = RP.Cam = { yaw: 0, pitch: -0.12, dist: TU.camDist, fov: TU.camFov, side: 1, shoulder: TU.camShoulder, h: TU.camHeight, scoped: false, lock: null, kickP: 0, kickY: 0, shakeK: 0, pref: 1, auto: 1, dip: 0 };
  var pivot = new T.Vector3(), want = new T.Vector3(), cur = new T.Vector3(), first = true;
  // what the camera stays clear of, and by how much: not see-through things (railings, glass), low things or thin
  // posts (lamp posts and tree trunks pass through the view instead of throwing it forward), nor the car you are in.
  // (A house's wall is a box 24 cm thick and many metres long: only what is thin BOTH ways is a post)
  var own = null, CAM_R = 0.22, CAST = { noWater: true, skip: function (b) { return b.see || b === own || b.y1 - b.y0 < 0.6 && !(b.kind === 'escape' && b.hx > 0.3 && b.hz > 0.3) || Math.max(b.hx, b.hz) < 0.3; } };
  var _from = new T.Vector3(), _to = new T.Vector3(), _nb = [], _pl = { x: 0, z: 0 }, _pw = { x: 0, z: 0 };
  // move a point out of any box it is inside or within r of, by the shortest way (a side, the top, or down from under a ceiling)
  function pushOut(pos, r) {
    for (var pass = 0; pass < 2; pass++) {
      var l = W.near(pos.x, pos.z, r + 0.05, _nb), moved = false;
      for (var i = 0; i < l.length; i++) {
        var b = l[i]; if (CAST.skip(b)) continue;
        W.toLocal(b, pos.x, pos.z, _pl);
        var ex = b.hx + r - Math.abs(_pl.x), ez = b.hz + r - Math.abs(_pl.z); if (ex <= 0 || ez <= 0) continue;
        var ey = W.topAt(b, M.clamp(_pl.z, -b.hz, b.hz)) + r - pos.y, eb = pos.y - (b.y0 - r); if (ey <= 0 || eb <= 0) continue;
        var m = Math.min(ex, ez, ey, eb); moved = true;
        if (b.face && m === ez) { W.toWorldDir(b, 0, -(_pl.z + b.hz + r), _pw); pos.x += _pw.x; pos.z += _pw.z; }   // (a house front: always out to the street)
        else if (m === ey) pos.y += ey;
        else if (m === eb) pos.y -= eb;
        else { if (m === ex) W.toWorldDir(b, (_pl.x < 0 ? -1 : 1) * ex, 0, _pw); else W.toWorldDir(b, 0, (_pl.z < 0 ? -1 : 1) * ez, _pw); pos.x += _pw.x; pos.z += _pw.z; }
      }
      if (!moved) break;
    }
  }

  // What hangs over the sidewalk and has no box: scaffold decks, awnings, canopies. The view never goes through one: { x, z, s, c: the way out of the
  // wall, a, b: from and to along the wall, d: how far out, y0, y1: its height at the wall and at its front }. Listed anew twice a second or so
  var sheets = [], shT = 0, shX = 1e9, shZ = 0;
  function hang(x, z, dt) {
    shT -= dt; if (shT > 0 && Math.abs(x - shX) + Math.abs(z - shZ) < 2) return; shT = 0.5; shX = x; shZ = z; sheets.length = 0; var P = RP.Pool, k, i;
    if (P && P.near) P.near(x, z, 9, function (s, i) { var a = s.a, w = i * 10, m = a[w + 7], sh = m === P.id.shed; if (!sh && m !== P.id.canopy) return; var y = a[w + 1]; sheets.push({ x: a[w], z: a[w + 2], s: Math.sin(a[w + 3]), c: Math.cos(a[w + 3]), a: sh ? 0 : -1.15, b: sh ? 3 : 1.15, d: sh ? 2.75 : 3.6, y0: y + (sh ? 2.85 : 2.5), y1: y + (sh ? 2.85 : 2.5) }); });
    var S = RP.Shops && RP.Shops.sets; for (k in S) { var t = S[k], a = t.signs; if (!a || Math.abs(t.x - x) > 140 || Math.abs(t.z - z) > 140) continue; for (i = 0; i < a.length; i += 20) if (a[i + 7] > 1.5 && Math.abs(a[i] - x) + Math.abs(a[i + 2] - z) < 11) sheets.push({ x: a[i], z: a[i + 2], s: Math.sin(a[i + 3]), c: Math.cos(a[i + 3]), a: -a[i + 4] / 2, b: a[i + 4] / 2, d: a[i + 6], y0: a[i + 1] + a[i + 5] - 0.05, y1: a[i + 1] - 0.02 }); }
  }
  // how far from o along d (length L) the first of them is, 0 for none; r is kept free before it
  function under(o, d, L) {
    var best = 0; for (var i = 0; i < sheets.length; i++) {
      var h = sheets[i], x = o.x - h.x, z = o.z - h.z, u = x * h.s + z * h.c, v = x * h.c - z * h.s, du = d.x * h.s + d.z * h.c, dv = d.x * h.c - d.z * h.s, k = (h.y1 - h.y0) / h.d, den = d.y - k * du; if (Math.abs(den) < 1e-4) continue;
      var t = (h.y0 + k * u - o.y) / den; if (t <= 0 || t > L || best && t >= best) continue; var U = u + du * t, V = v + dv * t; if (U > -0.1 && U < h.d + 0.1 && V > h.a - 0.1 && V < h.b + 0.1) best = t;
    } return best;
  }

  C.reset = function (p) { C.yaw = p.yaw; C.pitch = -0.1; first = true; C.auto = C.pref; C.side = C.pref; C.dip = 0; C.lock = null; C.recP = C.recY = 0; C.kickP = C.kickY = 0; };
  // recoil: the view climbs with each shot; 65 % of the climb is given back a moment after the last shot (so a burst
  // settles back near where it started), 35 % stays for the player to pull down
  C.kick = function (dp, dy) { C.kickP += dp; C.kickY += dy; C.recP = (C.recP || 0) + dp * 0.7; C.recY = (C.recY || 0) + dy * 0.7; C.recHold = 0.1; };
  C.shake = function (k) { if (RP.settings.camShake) C.shakeK = Math.min(1.5, C.shakeK + k); };
  // a shot pushes the view back a touch (degrees of field of view, gone in a tenth of a second): weight, not shake
  // Through a scope the view drifts as you breathe: less keeping low, a third as much with the gun rested on cover, more while walking. Holding
  // Sprint holds the breath: all but still for four seconds, then you must breathe out before it works again (after WWII: Frontline). It moves the
  // aim itself, so the round goes where the cross is. A thumb can't hold a third button, so on a touch screen it drifts much less instead.
  // Half a second in with nothing moved, it has grown to full: a quick shot is not punished
  var br = C.breath = { left: 4, held: false, out: false, k: 0, y: 0, p: 0, t: 0 };
  var broke = false; RP.on('broke', function (o) { if (o.kind === 'window' && o.by === RP.G.player) broke = true; });
  RP.sys.add('breath', { order: 95, init: function () { if (RP.Hints) RP.Hints.add('window', { here: true, on: 'foot', keys: ['enter'], pad: ['melee'], t: 'Break the window: quick, but loud', touch: 'Hit: break the window. Quick, but loud', wait: 1.2, when: function (p) { return !p.stealth && !!RP.Use.best && RP.Use.best.id === 'kerb'; }, done: function () { return broke; } }); if (RP.Hints) RP.Hints.add('breath', { on: 'foot', keys: ['sprint'], pad: ['sprint'], t: 'Hold your breath: the scope stays still', wait: 0.6, when: function () { return C.scoped; }, done: function () { return br.used; } }); } });   // (hints.js is loaded after this file)
  function breathe(p, dt) {
    var I = RP.In, y = 0, q = 0;
    if (C.scoped && p.alive) {
      br.t += dt; var hold = I.down('sprint') && !br.out && p.speed < 0.6; br.held = hold; if (hold && br.left < 3) br.used = true;
      if (hold) { br.left -= dt; if (br.left <= 0) { br.left = 0; br.out = true; } } else { br.left = Math.min(4, br.left + dt * 1.6); if (br.left > 2.4) br.out = false; }
      var c = p.cover && !p.cover.entering, a = (hold ? 0.08 : br.out ? 1.7 : 1) * (c ? 0.35 : p.stealth ? 0.6 : 1) * (1 + Math.min(1, p.speed)) * (I.lastDevice === 'touch' ? 0.35 : 1);
      br.k = M.damp(br.k, a, hold ? 9 : 3, dt); y = br.k * 0.0042 * (Math.sin(br.t * 0.83) * 0.65 + Math.sin(br.t * 1.91) * 0.35); q = br.k * 0.0034 * (Math.sin(br.t * 1.37) * 0.6 + Math.sin(br.t * 0.61) * 0.4);
    } else { br.k = br.t = 0; br.y = br.p = 0; br.held = false; br.left = Math.min(4, br.left + dt * 1.6); if (br.left > 2.4) br.out = false; return; }
    C.yaw += y - br.y; C.pitch += q - br.p; br.y = y; br.p = q;
  }
  // a shot of your own: a hard little knock and a roll of the picture, gone in a tenth of a second. The aim does not move (C.yaw and C.pitch stay)
  C.jolt = function (k) { if (RP.settings.camShake === false) return; var a = Math.random() < 0.6 ? 1 : -1; C.jR = M.clamp((C.jR || 0) * 0.4 + a * k * (0.5 + Math.random() * 0.5) * 0.011, -0.03, 0.03); C.jK = Math.min(1.6, (C.jK || 0) * 0.5 + k); C.jT = Math.random() * 6; };
  C.punch = function (deg) { C.fovK = Math.min(5, (C.fovK || 0) + deg); };

  C.bump = function (k) { C.dip = Math.min(0.22, C.dip + k); };
  C.swap = function () { C.pref = C.auto = -C.auto; };
  // (V arrives here from main.js as "first person on or off"; with the sights up it means the other shoulder)
  var fp = false; Object.defineProperty(C, 'fp', { get: function () { return fp; }, set: function (v) { var p = RP.G.player; if (p && p.aiming && !p.vehicle && !fp && v) C.swap(); else fp = !!v; } });

  C.aimRay = function () {
    // (from the look itself, not the drawn picture: shake and the knock of a shot never move where rounds go)
    var cam = RP.R.camera, cp = Math.cos(C.pitch), dir = new T.Vector3(Math.sin(C.yaw) * cp, Math.sin(C.pitch), Math.cos(C.yaw) * cp);
    return { o: cam.position.clone(), dir: dir };
  };
  // where on the sight line the world starts to count: level with the player, so walls between camera and player aren't hit
  C.aimStart = function (ray, out) {
    var p = RP.G.player, o = ray.o, d = ray.dir;
    var skip = Math.max(0, (p.pos.x - o.x) * d.x + (p.pos.y + 1.4 - o.y) * d.y + (p.pos.z - o.z) * d.z);
    return out.copy(o).addScaledVector(d, skip);
  };
  // the first thing the crosshair ray meets (world or a person), skipping the player and points behind the shoulder
  C.aimPoint = function (ray, maxT) {
    var p = RP.G.player, d = ray.dir, o = C.aimStart(ray, new T.Vector3());
    var h = W.ray(o.x, o.y, o.z, d.x, d.y, d.z, maxT, W.SHOT);
    var e = RP.Combat.hitEnts(o, d, h ? h.t : maxT, p);
    if (e) return e.point;
    if (h) return new T.Vector3(h.x, h.y, h.z);
    return o.addScaledVector(d, maxT);
  };

  // ---- aim assist
  // from the camera, or from the player's own eyes
  function shows(p, o, v) { return W.los(o.x, o.y, o.z, v.x, v.y, v.z) || W.los(p.pos.x, p.pos.y + 1.5, p.pos.z, v.x, v.y, v.z); }
  function targets(p) {
    var cam = RP.R.camera, list = [];
    RP.G.guards.forEach(function (g) {
      if (!g.alive || g.out) return;
      var c = g.actor.chest(new T.Vector3()); c.y += 0.05;
      var d = c.distanceTo(cam.position), def = RP.Weapons.DEFS[p.cur];
      var range = def.range && def.range[1] ? def.range[1] * 1.3 : 60;
      if (d > range) return;
      var sp = c.clone().project(cam);
      if (sp.z > 1 || Math.abs(sp.x) > 1 || Math.abs(sp.y) > 1) return;
      // behind a car only his head shows: then that is what there is to aim at (without this the help let go of everybody behind anything)
      var up = !shows(p, cam.position, c); if (up) { g.actor.head(c); if (!shows(p, cam.position, c)) return; sp = c.clone().project(cam); }
      // r: about a metre round the target at its range, on screen (in the same units as sx, sy)
      var r = M.clamp(1.1 / (d * Math.tan(cam.fov * Math.PI / 360)), 0.05, 0.3);
      list.push({ g: g, c: c, up: up, sx: sp.x * cam.aspect, sy: sp.y, d: d, r: r });
    });
    return list;
  }
  // Turn the view toward c so it ends up under the crosshair (the centre of the screen). The camera orbits the pivot
  // over the shoulder, so turning it also moves it: the angles are worked out from where the camera will be once
  // it has turned and settled into the aim view (a few rounds of angle -> position -> angle), not from where it is
  // now. Aiming from its current spot (still pulling in from the hip view when assist snaps) and with a fixed 2
  // degree nudge to the side left the target well right of the crosshair.
  function aimAt(c, k, dt, max) {
    var cam = RP.R.camera, ox = cam.position.x, oy = cam.position.y, oz = cam.position.z, y = 0, pch = 0;
    var settle = !C.fp && !C.scoped && C._gD != null, n = settle ? 4 : 1;
    for (var i = 0; i < n; i++) {
      var dx = c.x - ox, dy = c.y - oy, dz = c.z - oz;
      y = Math.atan2(dx, dz); pch = Math.atan2(dy, Math.hypot(dx, dz));
      if (i === n - 1) break;
      // where update() puts the camera for this yaw and pitch: across from the pivot to the shoulder, then back
      var S = Math.max(0, Math.abs(C._gSh) - (C.shCut || 0)) * (C._gSh < 0 ? -1 : 1), L = Math.max(0.05, C._gD - (C.dCut || 0)), cp = Math.cos(pch);
      ox = cur.x - Math.cos(y) * S - Math.sin(y) * cp * L; oy = cur.y - Math.sin(pch) * L; oz = cur.z + Math.sin(y) * S - Math.cos(y) * cp * L;
    }
    // camera looks along (sin yaw, ., cos yaw): adjust yaw/pitch toward the target
    var ny = M.wrap(M.dampAngle(C.yaw, y, k, dt) - C.yaw), np = M.damp(C.pitch, pch, k, dt) - C.pitch, tn = Math.hypot(ny, np);
    if (max != null && tn > max) { ny *= max / tn; np *= max / tn; }
    C.yaw += ny; C.pitch += np;
  }
  // Per device. cone: how far from the crosshair a target may be for a snap (times its size on screen r, and at most
  // coneMax); snap: seconds it may last; slow: the look's speed right beside a target when moving toward it; pull: how
  // much a look toward a target is helped along (a share of the player's own turn); follow: how fast the view keeps up
  // with a target while the thumb rests (only a stick or a thumb, and only on the run or firing); mag: how far from a
  // body's middle line a round may still be bent to it, in metres [aimed, from the hip].
  var AA = {
    kbm:   { cone: 0.8, coneMax: 0.14, snap: 0.12, slow: 0.82, pull: 0,    follow: 0,   mag: [0.32, 0.45] },
    pad:   { cone: 1.5, coneMax: 0.3,  snap: 0.18, slow: 0.55, pull: 0.35, follow: 3.4, mag: [0.45, 0.65] },
    touch: { cone: 2.4, coneMax: 0.36, snap: 0.18, slow: 0.6,  pull: 0.4,  follow: 3.6, mag: [0.7, 0.95] }
  };
  C.AA = AA;
  var THUMB = 0.6, LEFT = 0.6;   // s: a target the player has moved off isn't taken hold of again for this long
  var _lk = { x: 0, y: 0 };
  // which way the look goes against the way to a target, both on screen: 1 straight at it, -1 straight away
  function toward(lx, ly, t) { var L = Math.hypot(lx, ly) * Math.hypot(t.sx, t.sy); return L > 1e-9 ? (lx * t.sx + ly * t.sy) / L : -1; }
  // Is the player looking away from a target? With a mouse or a stick the last tenth of a second says so. A thumb shakes and comes late, so it
  // goes to and fro over a target all the time: by touch only a clear pull counts, OFF rad further off within about a quarter of a second
  var _net = { x: 0, y: 0 }, OFF = 0.045;
  function leaving(t) { var v = RP.In.lastDevice === 'touch' ? _net : _lk; return Math.hypot(v.x, v.y) > (v === _net ? OFF : 0.004) && toward(v.x, v.y, t) < -0.2; }
  // Runs before the frame's look is applied (it sets that look's slowdown, C.friction).
  function assist(p, dt) {
    var I = RP.In, mode = RP.settings.targeting, A = AA[I.lastDevice] || AA.kbm, lx = p.wheelOpen ? 0 : I.look.x, ly = p.wheelOpen ? 0 : -I.look.y, hand = Math.hypot(lx, ly);
    // the look of the last tenth of a second or so: one shaky frame doesn't count as a change of mind
    var fd = I.down('fire'), struck = fd && !C._fire; C._fire = fd;   // (Fire going down, as this picture sees it: I.pressed is gone once a step has read it)
    var ks = Math.exp(-dt * 12); _lk.x = _lk.x * ks + lx; _lk.y = _lk.y * ks + ly;
    var kn = Math.exp(-dt * 4), thumb = I.lastDevice === 'touch'; _net.x = _net.x * kn + lx; _net.y = _net.y * kn + ly;
    // firing from the hip: while the trigger is held, and for about half a second after a shot (clicked pistol shots)
    var dw = RP.Weapons.DEFS[p.cur], firing = !p.aiming && p.hipT > 0 && (I.down('fire') || p.hipT > 0.6);
    C.friction = 1;
    if ((!p.aiming && !firing) || mode === 'free' || dw.melee || dw.cat === 'throw' || p.wheelOpen) { C.lock = null; C._wasAim = p.aiming; C._near = null; return; }
    var list = targets(p), now = RP.G.time, full = mode === 'assistFull', best = null, bs;
    list.forEach(function (t) { t.s = Math.hypot(t.sx, t.sy); t.left = t.g._aaLeft > now && t.g._aaLeft < now + 2; });
    // (the drag that brought the sights to somebody is no pull away from them once they have slipped past: it counts from the last move toward them)
    if (thumb && hand > 1e-5) for (var q = 0; q < list.length; q++) if (list[q].s < list[q].r * 2.2 && toward(lx, ly, list[q]) > 0.2) { _net.x = _net.y = 0; break; }
    // on aim: the target the crosshair is on or right beside, and never one the player is moving away from
    if (!p.aiming) C.lock = null;
    if (p.aiming && C._wasAim === false && mode !== 'freeAssist') {
      bs = 9;
      list.forEach(function (t) {
        if (t.left || t.s >= bs || t.s > Math.min(A.coneMax, t.r * A.cone)) return;
        if (leaving(t)) return;
        bs = t.s; best = t;
      });
      if (best) C.lock = { g: best.g, t: 0, away: 0 };
    }
    // by touch, pressing Fire close to somebody brings the sights onto them: a thumb landing on the button has just lost its aim
    if (thumb && struck && !C.lock && mode !== 'free') { bs = 9; best = null; list.forEach(function (t) { if (!t.left && t.s < bs && t.s < Math.min(0.3, t.r * 1.8) && !leaving(t)) { bs = t.s; best = t; } }); if (best) C.snapT = { g: best.g, t: 0.12 }; }
    if (C.snapT) { C.snapT.t -= dt; if (C.snapT.t <= 0 || !C.snapT.g.alive) C.snapT = null; else { var st = null; for (q = 0; q < list.length; q++) if (list[q].g === C.snapT.g) st = list[q]; if (st && leaving(st)) { st.g._aaLeft = now + LEFT; C.snapT = null; } else aimAt(st && st.up ? st.c : C.snapT.g.actor.chest(_tc), 22, dt); } }
    // somebody has just gone down: a quick look to one side goes on to the nearest one there
    C.flickT = Math.max(0, (C.flickT || 0) - dt);
    if (C.flickT > 0 && !C.lock && p.aiming && mode !== 'freeAssist' && Math.abs(lx) / Math.max(dt, 1e-3) > 5) { bs = 1.2; best = null; list.forEach(function (t) { var dx = Math.abs(t.sx); if (Math.sign(t.sx) === Math.sign(lx) && dx > 0.04 && dx < bs) { bs = dx; best = t; } }); if (best) { C.lock = { g: best.g, t: 0, away: 0 }; C.flickT = 0; C._wasAim = p.aiming; return; } }
    C._wasAim = p.aiming; best = null;
    if (C.lock) {
      var L = C.lock, tg = null; list.forEach(function (t) { if (t.g === L.g) tg = t; });
      if (!tg) { C.lock = null; return; }
      L.t += dt;
      if (full && L.t > 0.2 && Math.abs(lx) / Math.max(dt, 1e-3) > 6) {   // a quick flick takes the next target on that side
        var nxt = null, nd = 9;
        list.forEach(function (t) { var dx = t.sx - tg.sx; if (t.g !== L.g && !t.left && Math.sign(dx) === Math.sign(lx) && Math.abs(dx) < nd) { nd = Math.abs(dx); nxt = t; } });
        if (nxt) { C.lock = { g: nxt.g, t: 0, away: 0 }; return; }
      }
      // Any look of the player's own is left alone, frame by frame; more than a hand's shake of it (1 degree, or half
      // of one during the snap) lets go. Resting, the shake is forgotten.
      if (thumb ? leaving(tg) : hand > 1e-5) {
        if (thumb) { L.g._aaLeft = now + LEFT; C.lock = null; return; }
        L.away += tg.s > 0.02 && toward(lx, ly, tg) > 0.3 ? 0 : hand;
        if (L.away > (L.t < A.snap ? 0.009 : 0.0175)) { L.g._aaLeft = now + LEFT; C.lock = null; }
        return;
      }
      L.away = Math.max(0, L.away - dt * 0.03);
      if (!full && L.t > A.snap + 0.02) { C.lock = null; return; }
      aimAt(tg.up || full ? tg.c : L.g.actor.chest(_tc), L.t < A.snap ? 28 : 14, dt);
      return;
    }
    // Beside a target. Moving toward him the look slows a little, so a sweep settles on him instead of running past, and
    // on a stick or a thumb the turn is helped along toward him. Moving any other way there is nothing.
    bs = 1;
    list.forEach(function (t) { var k = t.s / t.r; if (k < bs) { bs = k; best = t; } });
    if (C._near && (!best || best.g !== C._near) && (thumb ? leaving(C._nearT) : toward(_lk.x, _lk.y, C._nearT) < 0)) C._near._aaLeft = now + LEFT;   // moved off him
    C._near = best ? best.g : null; C._nearT = best;
    if (!best || best.left) return;
    var light = mode === 'freeAssist' ? 0.6 : 1;
    // (a thumb on him and not pulling away: held steady against its own shake, by no more than THUMB of what it does)
    if (thumb && !leaving(best) && (hand > 1e-5 || p.speed > 0.5 || I.down('fire'))) { aimAt(best.c, A.follow * 2 * light, dt, hand > 1e-5 ? Math.max(0.0015, hand * THUMB) * light : 9); C.friction = M.lerp(1, A.slow, light * M.smooth(1 - bs)); return; }
    if (hand > 1e-5) {
      var w = M.clamp((toward(lx, ly, best) - 0.3) / 0.4, 0, 1) * M.smooth(M.clamp((1 - bs) / 0.5, 0, 1));
      if (best.s < 0.012) w = 0;   // already there
      if (w <= 0) return;
      C.friction = M.lerp(1, A.slow, w * (0.5 + 0.5 * light));
      if (A.pull) aimAt(best.c, 9, dt, hand * A.pull * w * light);
    } else if (A.follow && (p.speed > 0.5 || I.down('fire'))) aimAt(best.c, A.follow * (1 - bs) * light, dt);
  }
  var _tc = new T.Vector3();

  // Bullet magnetism: a shot whose sight line only just misses a guard (AA.mag metres from the line between his hips and
  // his head; the body itself reaches about 0.22) goes to the nearest point of that line, pulled a little toward the
  // chest (a ray bent only part of the way still misses the body, so it is all or nothing). A line already on the body
  // is left alone, so aimed head shots stay head shots; either way the shot counts as assisted (k) and the player's code
  // tightens its spread. Nobody the player has moved off, or is moving away from, draws a round. -> { dir, k } or null.
  var _m0 = new T.Vector3(), _m1 = new T.Vector3(), _m2 = new T.Vector3(), _m3 = new T.Vector3(), _mw = new T.Vector3();
  var BODY = 0.22, HEAD = 0.11;
  C.magnet = function (p, ray) {
    if (RP.settings.targeting === 'free') return null;
    var o = ray.o, dr = ray.dir, best = null, bk = 1, on = false, bp = new T.Vector3(), A = AA[RP.In.lastDevice] || AA.kbm, now = RP.G.time;
    var R0 = A.mag[p.aiming ? 0 : 1] * (RP.settings.targeting === 'freeAssist' ? 0.8 : 1), cam = RP.R.camera;
    RP.G.guards.forEach(function (g) {
      if (!g.alive || g.out || g.ghost || !g.actor.bones.pelvis) return;
      var a0 = g.actor.bones.pelvis.getWorldPosition(_m0), a1 = g.actor.head(_m1);
      // closest points between the sight line (o + t dr) and the segment a0..a1
      _mw.subVectors(o, a0); var u = _m2.subVectors(a1, a0), b = dr.dot(u), c = u.dot(u), dd = dr.dot(_mw), e = u.dot(_mw);
      var den = c - b * b, s = den > 1e-6 ? M.clamp((e - b * dd) / den, 0, 1) : 0, t = b * s - dd;
      if (t < 1.5 || t > 120) return;
      var q = _m3.copy(a0).addScaledVector(u, s), R = Math.min(R0, t * 0.105), up = false, miss = q.distanceTo(_mw.copy(o).addScaledVector(dr, t));
      if (miss / R >= bk) return;
      if (!shows(p, o, q)) {   // only his head, if anything: less of a pull
        up = true; q.copy(a1 = g.actor.head(_m1)); t = _mw.subVectors(q, o).dot(dr); miss = q.distanceTo(_mw.copy(o).addScaledVector(dr, t)); R *= 0.6; if (miss / R >= bk || !shows(p, o, q)) return;
      }
      if (miss > (up ? HEAD : BODY)) {
        if (g._aaLeft > now && g._aaLeft < now + 2) return;
        var sp = _mw.copy(q).project(cam); if (leaving({ sx: sp.x * cam.aspect, sy: sp.y })) return;
      }
      bk = miss / R; on = miss < (up ? HEAD : BODY); best = g; bp.copy(q); if (!up) bp.lerp(g.actor.chest(_m2), 0.3);
    });
    if (!best) return null;
    if (on) return { dir: dr.clone(), k: 1, g: best };   // already on him
    return { dir: bp.sub(o).normalize(), k: 1, g: best };
  };

  // On a narrow screen the view keeps the vertical angle a wide one has, which left a phone held upright only about 31
  // degrees across: there the vertical angle widens, by up to a third, toward what a 4:3 screen shows across
  function narrowFov(f, asp) {
    if (!(asp < 4 / 3)) return f;
    return Math.min(f * 1.33, 2 * Math.atan(Math.tan(f * Math.PI / 360) * (4 / 3) / asp) * 180 / Math.PI);
  }
  C.narrowFov = narrowFov;
  var FEEL = [0.3, -0.3, 0.6, -0.6];
  // a wall close to this shoulder and room at the other: look over that one; back to the chosen one when there is room again
  function room(sd) { var h = W.ray(cur.x, cur.y, cur.z, -Math.cos(C.yaw) * sd, 0, Math.sin(C.yaw) * sd, 1.5, CAST); return h ? h.t : 1.5; }
  function shoulder(dt) {
    var a = room(C.auto), want = C.auto; if (a < 0.7) { if (room(-C.auto) > a + 0.35) want = -C.auto; } else if (C.auto !== C.pref && room(C.pref) > 1.3) want = C.pref;
    C._sideT = want === C.auto ? 0 : (C._sideT || 0) + dt; if (C._sideT > (want === C.pref ? 0.7 : 0.2)) { C.auto = want; C._sideT = 0; }
  }
  // at the wheel: behind the car, further back, close, from the seat (RP.settings.carView); `behind`: the view out of the back, while it is held
  var VIEWS = [[1, 1, 0], [1.36, 1.45, 0.75], [0.78, 0.8, -0.12]], viewT = 0, wasIn = false; C.behind = false;
  C.next = function () { var v = (C.view() + 1) % 4; RP.settings.carView = v; RP.saveSettings(); C.fp = v === 3; };
  C.view = function () { var v = RP.settings.carView; return v == null ? RP.settings.firstPerson ? 3 : 0 : v; };
  function wheelView(p, dt) {
    var N = RP.In.now || {}, car = !!p.vehicle; if (car !== wasIn) { wasIn = car; C.fp = car ? C.view() === 3 : !!RP.settings.firstPerson; }
    if (!car) { C.behind = false; viewT = 0; return; }
    if (N.view) viewT += dt; else { if (viewT > 0 && viewT < 0.28) C.next(); viewT = 0; }   // (one button on a phone: a tap changes the view, holding it looks back)
    C.behind = !p.aiming && (!!N.stealth || viewT >= 0.28);
  }
  C.update = function (dt, p) {
    var I = RP.In, d = RP.Player.def(p); wheelView(p, dt);
    // look
    assist(p, dt); var fr = C.friction || 1;   // (first: it says how much this frame's look slows)
    // the look slows with the zoom, by the ratio of the views' tangents, so the crosshair crosses a target at the same
    // rate on screen whether at the hip, down the sights or through a scope
    var baseFov = narrowFov(TU.camFov + (RP.settings.fov || 0), RP.R.camera.aspect), cf = RP.R.camera.fov;
    var aimSlow = Math.min(1, Math.tan(cf * Math.PI / 360) / Math.tan(baseFov * Math.PI / 360));
    if (p.aiming) fr *= RP.settings.aimSens || 1;
    if (!p.wheelOpen) { C.yaw -= I.look.x * aimSlow * fr; C.pitch -= I.look.y * aimSlow * fr; }
    // pulling down against the climb uses up what would have been given back
    if (C.recP > 0 && I.look.y > 0) C.recP = Math.max(0, C.recP - I.look.y * aimSlow * fr);
    // a pad or a thumb is busy with moving: the view comes round behind you by itself, faster the faster you go (not
    // when you run toward it), as soon as you leave the look alone for a moment
    if (I.lastDevice !== 'kbm' && !p.aiming && !p.vehicle && p.hipT <= 0 && p.state === 'move' && p.speed > 1) {
      C._still = Math.abs(I.look.x) + Math.abs(I.look.y) > 1e-4 ? 0 : (C._still || 0) + dt;
      var off = M.wrap(p.yaw - C.yaw); if (C._still > 0.35 && Math.abs(off) < 2.3) { C.yaw += off * Math.min(1, dt * p.speed * 0.22); C.pitch = M.damp(C.pitch, -0.12, 0.5, dt); }
    } else C._still = 0;
    // recoil kicks the view up; it recovers
    var kk = 1 - Math.exp(-dt * 30), kp = C.kickP * kk, ky = C.kickY * kk; C.pitch += kp; C.yaw += ky; C.kickP -= kp; C.kickY -= ky;   // (adds up to the kick itself at any frame rate)
    if (C.recHold > 0) C.recHold -= dt;
    else if (C.recP || C.recY) { var rk = 1 - Math.exp(-dt * 6.5), rp = (C.recP || 0) * rk, ry = (C.recY || 0) * rk; C.pitch -= rp; C.yaw -= ry; C.recP -= rp; C.recY -= ry; if (Math.abs(C.recP) < 1e-5) C.recP = 0; if (Math.abs(C.recY) < 1e-5) C.recY = 0; }
    breathe(p, dt);
    C.pitch = M.clamp(C.pitch, -1.35, 1.2);
    // mode targets
    var aim = p.aimW, sprint = p.sprinting ? 1 : 0, cover = p.cover && !p.cover.entering ? 1 : 0;
    C.scoped = p.aiming && d.scope && p.aimW > 0.85;
    var dist = M.lerp(TU.camDist, TU.aimDist, aim), fov = M.lerp(TU.camFov, TU.aimFov, aim) + (RP.settings.fov || 0);
    var sh = M.lerp(TU.camShoulder, TU.aimShoulder, aim), h = M.lerp(TU.camHeight, TU.aimHeight, aim);
    if (d.zoom) fov = M.lerp(fov, fov * d.zoom, aim);   // a fitted scope brings the view closer
    if (sprint) { dist = M.lerp(dist, TU.sprintDist, 0.8); fov = M.lerp(fov, TU.sprintFov, 0.8); }
    if (cover && !p.aiming) { dist = TU.coverDist; if (p.cover.low) h -= 0.35; }
    if (p.stealth && !p.aiming) h -= 0.25;
    if (p.state === 'ragdoll' || p.state === 'dead') { dist = 4; h = 0.8; }
    if (p.vehicle) {
      // chase view: further back and higher, wider with speed; swings in behind the car when the look is left alone
      var vs = Math.abs(p.vehicle.v) / p.vehicle.ty.top;
      var vt = p.vehicle.ty, vw = VIEWS[C.view()] || VIEWS[0]; dist = (vt.water ? 9 : 3.3 + vt.len * 0.84) * vw[0] + vs * 1.6 * vw[1] - aim * 2.2; h = (vt.water ? 2.45 : Math.max(1.75, vt.h + 0.46)) + vw[2]; sh = aim * 0.5; fov += vs * 9;
      C._idleLook = Math.abs(I.look.x) + Math.abs(I.look.y) > 1e-4 || p.aiming ? 0 : (C._idleLook || 0) + dt;
      C.backT = p.vehicle.v < -1 ? (C.backT || 0) + dt : p.vehicle.v > 0.5 ? 0 : C.backT || 0;   // (it only turns round for a real drive backwards, not for a bit of room to get past somebody)
      if (C._idleLook > 1.1 && Math.abs(p.vehicle.v) > 2) { var cw = p.vehicle.w || 0, go = p.vehicle.yaw + (C.backT > 1.6 ? Math.PI : 0); if (!vt.water && !vt.air && p.vehicle.v > 2) { C.turnK = M.damp(C.turnK || 0, cw, 5, dt); go += M.clamp(C.turnK * 0.3, -0.35, 0.35) + M.clamp(p.vehicle.slip || 0, -0.6, 0.6) * 0.5; } else C.turnK = 0;   // (in a corner it looks into the street you turn into, and in a slide halfway to where you are going)
        C.yaw = M.dampAngle(C.yaw, go, 2.2 + Math.min(2.6, Math.abs(C.turnK) * 3.4), dt); C.pitch = M.damp(C.pitch, -0.16, 1.5, dt); }
    }
    // shoulder side: in cover, the side the player faces; otherwise the one you chose, or the free one beside a wall
    if (p.state !== 'dead' && !p.vehicle && !cover && !p.aiming) shoulder(dt);
    var side = cover ? (p.cover.side > 0 ? -1 : 1) : C.auto;
    C.side = M.damp(C.side, side, 6, dt);
    // a narrow screen (a phone held upright) brings the shoulder in, so the player isn't at the edge of the view; less
    // when aiming, so the body stays clear of the crosshair
    var na = RP.R.camera.aspect / 1.3; if (na < 1) sh *= M.clamp(na, M.lerp(0.35, 0.6, aim), 1);
    C._gSh = sh * side; C._gD = dist;   // where the camera is heading (aimAt aims from there)
    C.dist = M.damp(C.dist, dist, 9, dt); C.fov = M.damp(C.fov, fov, 10, dt); C.shoulder = M.damp(C.shoulder, sh, 9, dt); C.h = M.damp(C.h, h, 8, dt);
    var cam = RP.R.camera, vyaw = C.yaw, vpit = C.pitch; if (C.behind) { vyaw = (p.ryaw == null ? p.vehicle.yaw : p.ryaw) + Math.PI; vpit = -0.12; if (!C._was) C.dCut = 0; } C._was = C.behind;   // (only the picture turns: C.yaw stays, so letting go is where you were)
    var fwd = new T.Vector3(Math.sin(vyaw) * Math.cos(vpit), Math.sin(vpit), Math.cos(vyaw) * Math.cos(vpit));
    var right = new T.Vector3(-Math.cos(vyaw), 0, Math.sin(vyaw));
    var tgtPos = p.state === 'ragdoll' || p.state === 'dead' ? p.actor.pelvis(new T.Vector3()) : (p.rpos || p.pos);   // where the player is drawn this frame
    pivot.set(tgtPos.x, (p.state === 'ragdoll' || p.state === 'dead' ? tgtPos.y - 0.6 : tgtPos.y) + C.h, tgtPos.z);
    // hanging on a ledge he is right against it: look from a little further out, or the view starts inside the stone
    if (p.state === 'climb' && p.trav) { var tk = 0.55 * M.clamp((p.trav.to.y - p.pos.y) / 0.8, 0, 1); pivot.x -= p.trav.n.x * tk; pivot.z -= p.trav.n.z * tk; }
    if (first || cur.distanceToSquared(pivot) > 9) { cur.copy(pivot); first = false; C.shCut = 0; C.dCut = 0; C.tooClose = false; }
    // the pivot follows smoothly vertically (stairs), tightly horizontally
    // and trails a hand's breadth or two behind a runner, which is what gives him weight; with the sights up it is exact
    var lx = cur.x - pivot.x, lz = cur.z - pivot.z, lk = Math.exp(-dt * M.lerp(20, 60, aim)), ll = Math.hypot(lx, lz) * lk, lm = p.vehicle ? 0.9 : 0.4; if (ll > lm) lk *= lm / ll;
    if (C.fp) lk = 0; lx *= lk; lz *= lk; ll = Math.hypot(lx, lz); if (ll > 0.02) { var lh = W.ray(pivot.x, cur.y, pivot.z, lx / ll, 0, lz / ll, ll + 0.15, CAST); if (lh) { lk = Math.max(0, lh.t - 0.15) / ll; lx *= lk; lz *= lk; } }   // (never round a corner from him)
    cur.x = pivot.x + lx; cur.z = pivot.z + lz; cur.y = M.damp(cur.y, pivot.y, 14, dt);
    C.dip *= Math.exp(-dt * 7); own = p.vehicle ? p.vehicle.box : null;
    if (C.fp || C.scoped) {
      // first person / scope: at the eyes
      var eye = p.actor.head(new T.Vector3()); eye.y += 0.08; eye.addScaledVector(new T.Vector3(Math.sin(vyaw), 0, Math.cos(vyaw)), 0.14);
      if (C.fp && !C.scoped && RP.Cockpit && RP.Cockpit.can(p.vehicle)) RP.Cockpit.eye(p.vehicle, eye);   // (in a car the eyes ride with the car)
      cam.position.copy(eye); RP.Through.off();
      cam.fov = C.scoped ? 14 : 72;
      p.actor.root.visible = C.scoped ? false : true;
      // no head of your own in view (the run leans it past the eye): the head bone shrinks to nothing, taking the face,
      // hair and eyes with it; its position (the eye) is unchanged
      if (p.actor.bones.Head) p.actor.bones.Head.scale.setScalar(0.001);
    } else {
      if (p.actor.bones.Head && p.actor.bones.Head.scale.x !== 1) p.actor.bones.Head.scale.setScalar(1);
      // Keep the camera out of walls, with room for the near plane (it reaches 13 to 16 cm out to the corners of the
      // view, so a camera that merely isn't inside a wall still shows through it along one edge of the screen).
      // `cur` is on the player's own axis, which is never inside a wall, so both casts start in clear air (a cast that
      // starts inside a wall doesn't see that wall): sideways to the shoulder first (a wall on that side brings the
      // camera in over the head), then back from there. The camera comes in at once and goes back out eased, so
      // walking past a pillar doesn't snap the view out again.
      var sSide = C.shoulder * C.side, sgn = sSide < 0 ? -1 : 1, sAbs = Math.abs(sSide), cut;
      var hs = sAbs > 0.02 ? W.ray(cur.x, cur.y, cur.z, right.x * sgn, 0, right.z * sgn, sAbs + CAM_R, CAST) : null;
      cut = hs ? sAbs - Math.max(0, hs.t - CAM_R) : 0;
      C.shCut = cut > C.shCut ? cut : M.damp(C.shCut, cut, 6, dt);
      _from.copy(cur).addScaledVector(right, sgn * Math.max(0, sAbs - C.shCut));
      want.copy(_from).addScaledVector(fwd, -C.dist);
      // sprint: a little bob
      if (sprint && p.speed > 4) want.y += Math.sin(RP.G.time * 11) * 0.035;
      _to.subVectors(want, _from); var L = _to.length(); _to.divideScalar(L || 1);
      var hit = W.ray(_from.x, _from.y, _from.z, _to.x, _to.y, _to.z, L + CAM_R, CAST);
      cut = hit ? L - Math.max(0.05, hit.t - CAM_R) : 0;
      hang(cur.x, cur.z, dt); if (sheets.length) { var un = under(_from, _to, L + CAM_R); if (un) cut = Math.max(cut, L - Math.max(0.05, un - CAM_R)); }
      // feelers 17 and 34 degrees to each side: what they meet brings the camera part of the way in before it has to be
      var soft = 0; if (!p.aiming) for (var fi = 0; fi < 4; fi++) {
        var fa = FEEL[fi], fc = Math.cos(fa), fs = Math.sin(fa), fh = W.ray(_from.x, _from.y, _from.z, _to.x * fc + _to.z * fs, _to.y, _to.z * fc - _to.x * fs, L, CAST);
        if (fh) soft = Math.max(soft, (L - Math.max(0.6, fh.t - CAM_R)) * (fi < 2 ? 0.6 : 0.3));
      }
      if (soft > cut) cut = Math.max(cut, M.damp(Math.max(C.dCut, cut), soft, soft > C.dCut ? 5 : 3, dt));
      C.dCut = cut > C.dCut ? cut : M.damp(C.dCut, cut, 5, dt);
      want.copy(_from).addScaledVector(_to, Math.max(0.05, L - C.dCut));
      if (!p.vehicle && L - C.dCut < 1.3) want.y += (1.3 - L + C.dCut) * 0.3;   // close behind him: over the shoulder from above, so he isn't all there is to see
      // a car's roof or a low wall between the camera and your chest: look over it from higher up
      var lf = 0; if (!p.aiming && !cover && !p.vehicle && p.state === 'move' && L - C.dCut > 1.2) {
        _to.set(tgtPos.x - want.x, tgtPos.y + 0.95 - want.y, tgtPos.z - want.z); var ll2 = _to.length(); _to.divideScalar(ll2 || 1);
        if (W.ray(want.x, want.y, want.z, _to.x, _to.y, _to.z, ll2 - 0.3, CAST)) { lf = 0.85; var up = W.ray(want.x, want.y, want.z, 0, 1, 0, lf + CAM_R, CAST); if (up) lf = Math.max(0, up.t - CAM_R); _to.set(0, 1, 0); up = sheets.length ? under(want, _to, lf + CAM_R) : 0; if (up) lf = Math.min(lf, Math.max(0, up - CAM_R)); }
      }
      C.lift = M.damp(C.lift || 0, lf, 5, dt); want.y += C.lift;
      want.y -= C.dip;
      pushOut(want, CAM_R * 0.9);
      var low = RP.Rooms && RP.Rooms.low ? RP.Rooms.low(p.pos, want) : 0; if (low && want.y > low) want.y = low;   // (in a workshop: below its beams and the raised shutter)
      // round a corner the way out over the shoulder and back can be clear while the straight line to his head isn't:
      // nothing solid may ever stand between the two
      _to.subVectors(want, cur); L = _to.length();
      if (L > 0.3 && !p.vehicle) { _to.divideScalar(L); hit = W.ray(cur.x, cur.y, cur.z, _to.x, _to.y, _to.z, L, CAST); if (hit) { cut = Math.max(0.05, hit.t - CAM_R); C.dCut = Math.max(C.dCut, C.dist - cut); want.copy(cur).addScaledVector(_to, cut); } }
      // with the camera almost on top of him (backed against a wall), the player's own head would fill the view
      var hd = want.distanceTo(cur);
      C.tooClose = !p.vehicle && p.state !== 'dead' && p.state !== 'ragdoll' && hd < (C.tooClose ? 0.8 : 0.62);
      p.actor.root.visible = !C.tooClose; RP.Through.view(p.vehicle ? null : cur);
      var gy = W.terrainH(want.x, want.z) + 0.25; if (want.y < gy) want.y = gy;
      // over water the view stays above the surface (looking up while swimming used to dip it under, where there is no
      // water to see, only the dry sea bed)
      if (gy < W.water + 0.4 && want.y < W.water + 0.4) want.y = W.water + 0.4;
      cam.position.copy(want);
      C.fovK = (C.fovK || 0) * Math.exp(-dt * 16);
      cam.fov = narrowFov(C.fov + C.fovK, cam.aspect);
    }
    // look direction
    var look = cam.position.clone().add(fwd);
    cam.up.set(0, 1, 0);
    cam.lookAt(look);
    // shake
    if (C.shakeK > 0.001) {
      var s = C.shakeK * C.shakeK * 0.05, t = RP.G.time * 40;
      cam.rotateX(Math.sin(t * 1.1) * s); cam.rotateY(Math.sin(t * 0.9 + 1) * s); cam.rotateZ(Math.sin(t * 1.3 + 2) * s * 0.5);
      C.shakeK *= Math.exp(-dt * 5);
    }
    if (C.jK > 0.01) { C.jT += dt * 95; var js = C.jK * 0.0016 * (C.scoped ? 0.4 : 1); cam.rotateZ(C.jR); cam.rotateX(Math.sin(C.jT) * js); cam.rotateY(Math.sin(C.jT * 0.77 + 2) * js); C.jK *= Math.exp(-dt * 17); C.jR *= Math.exp(-dt * 14); }
    if (sprint && p.speed > 4 && !C.fp) cam.rotateZ(Math.sin(RP.G.time * 5.5) * 0.004 + M.clamp(-(p.turnRate || 0) * 0.01, -0.02, 0.02));
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
  };
})();
