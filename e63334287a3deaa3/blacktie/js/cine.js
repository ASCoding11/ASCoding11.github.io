/*
 * Films (RP.Cine): a mission opens with a short film that glides into play, and closes with a last shot that runs on behind
 * the results. What is shown and said is in js/story.js; this file plays it.
 *
 * A film runs in the mission's own world, set up and not yet begun: the game's clock (G.time), the guards' heads and the
 * mission's checks stand still, so nothing can happen to the player, and whatever waits in RP.after waits until play begins.
 * Only what the film's stage moves, moves: in the same 60 Hz steps as the game, drawn between them the same way.
 *
 *   RP.Cine.film(id, { open: function (S) -> film, close: function (S) -> film })
 *   film: { shots: [...], mid: [x, y, z] the middle of all the places shown (the kept shadow map stays round it, so a cut has
 *           nothing to draw anew), mood: 0, 1 or 2, the music's (js/music.js), results: s, closing films: when the results come up }
 *   def.recap: [line, line]    what an opening comes down to, for whoever skips it
 *   shot: { t: seconds,
 *     cam: [[x, y, z], ...]      the camera's way, through those points at an even pace (one point: it stands); or function (S, k, out)
 *                                for one that travels along with somebody
 *     look: [[x, y, z], ...]     what it looks at, the same way; or function (S, k, out) for somebody who moves
 *     ease: 'in' | 'out' | 'both'   a move that starts, or ends, at rest; otherwise it drifts evenly from cut to cut
 *     fov: degrees or [from, to], as on a wide screen (a narrow one opens the view, as in play)
 *     sharp: [metres, k]         Medium and High: what is that far off is sharp and the rest soft, k: how soft (0.5 to 1.5); metres
 *                                may be 'look' (what it looks at), [from, to] or function (S, k), for a focus that shifts
 *     home: true                 an opening's last shot: it ends where the game's own camera stands, so play begins without a cut
 *     title: true                the mission's number, its name and its place
 *     cap: [[from, to, 'Radio: ...'], ...]   what is said, in English (es.js has the Spanish), seconds into the shot
 *     dark: [in, out]            seconds from black and to black
 *     me: true                   the player is in the picture (leaves in the way of him thin out as they do in play)
 *     sun: [x, y, z]             round where the sharp shadows are drawn (without: what it looks at)
 *     mid: [x, y, z]             a shot half a kilometre from the others: the kept shadow map goes there for it
 *     on(S), step(S, dt, t), off(S) }   its own script; step runs 60 times a second
 *
 * The stage (S) has what a film needs and takes it all away when the film ends, is skipped or the mission is left:
 *   S.civ(body, x, z, yaw, o)  a bystander, S.man(type, ...) one of Halcyon's (o.y: the floor he stands on; o.hidden: not until S.show)
 *   S.walk(e, [[x, z], ...], speed, o)    send somebody along (the player too: S.p); o: { face: yaw at the end, start: true from rest }
 *   S.at(e, x, z, yaw, y)      put somebody somewhere at once; S.turn(e, yaw) turns them where they stand
 *   S.hide(e), S.show(e)       not in the picture, and in it again; S.calm() after a fight: the fallen and their guns aren't there
 *   S.lend(e)                  one of the mission's own people: back where they were when the film is over; S.who(body or type) finds them
 *   S.car(type, x, z, yaw, hex, y), S.drive(v, [[x, z], ...], speed), S.crew(v, type, drive), S.wheel(v) the player at its wheel
 *   S.gone(v)                  one of those cars has left the picture, with its crew
 *   S.road(x, z, seconds)      no traffic comes by there for so long
 *   S.gaze(e, yaw)             where the player or a guard looks, from straight ahead (to the left is more)
 *   S.v                        a film's own notes
 *
 * Skip: the button, or one press of Space, Enter, Esc or the pad's A (not in the first half second: that may be the key that
 * started the mission). A skipped opening goes to one slide: the mission's name and the film's `recap`, two lines that say what
 * matters. The same press, or a few seconds, and play begins. A skipped last shot goes to the results. An opening plays by itself the first time a mission is started from the menu (a note remembers: `seen`), and
 * again from the little button on its card. Trying again, checkpoints and ?test go without.
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, W = RP.W, G = RP.G, R = RP.R, STEP = RP.TUNING.step;
  var CN = RP.Cine = { on: false, far: false, mood: 0, films: {} };
  var F = null, S = null, el = null, si = 0, st = 0, acc = 0, said = null;
  var H = { pos: new T.Vector3(), look: new T.Vector3(), fov: 62 };   // where the game's own camera stands as play begins
  var _p = new T.Vector3(), _l = new T.Vector3(), _f = new T.Vector3(), _m = new T.Vector3();
  function $(id) { return document.getElementById(id); }

  // ------------------------------------------------------------------ ways
  // A smooth line through points, walked at an even pace: `at(s)` metres along it. 2D points are [x, z]
  function Way(P) {
    var n = P.length, d = P[0].length, i, k, j, a, b, c, e, t, q, was; this.d = d; this.P = [P[0].slice()]; this.L = [0];
    for (i = 0; i < n - 1; i++) {
      b = P[i]; c = P[i + 1]; a = P[i - 1] || b.map(function (v, o) { return 2 * v - c[o]; }); e = P[i + 2] || c.map(function (v, o) { return 2 * v - b[o]; });
      for (k = 1; k <= 14; k++) {
        t = k / 14; q = []; for (j = 0; j < d; j++) q.push(0.5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - e[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + e[j]) * t * t * t));
        was = this.P[this.P.length - 1]; this.L.push(this.L[this.L.length - 1] + Math.hypot.apply(null, q.map(function (v, o) { return v - was[o]; }))); this.P.push(q);
      }
    }
    this.len = this.L[this.L.length - 1]; this.i = 0;
  }
  Way.prototype.at = function (s, out) {
    var L = this.L, P = this.P, n = L.length, i = this.i, f, j; if (n < 2) { for (j = 0; j < this.d; j++) out[j] = P[0][j]; return out; }
    s = M.clamp(s, 0, this.len); while (i < n - 2 && L[i + 1] < s) i++; while (i > 0 && L[i] > s) i--; this.i = i;
    f = (s - L[i]) / Math.max(1e-6, L[i + 1] - L[i]); for (j = 0; j < this.d; j++) out[j] = P[i][j] + (P[i + 1][j] - P[i][j]) * f; return out;
  };
  var _w = [0, 0, 0], _u = [0, 0, 0];
  function way(L, k, out) { L.at(L.len * k, _w); return out.set(_w[0], _w[1], _w[2]); }
  // k 0 to 1: at rest at the start, at the end, or both; the rest of the way at an even pace
  function ease(how, k) { return how === 'in' ? k * k * (2 - k) : how === 'out' ? 1 - (1 - k) * (1 - k) * (1 + k) : how === 'both' ? k * k * k * (k * (k * 6 - 15) + 10) : k; }

  // ------------------------------------------------------------------ the stage
  function Stage() { this.p = G.player; this.own = []; this.cars = []; this.walks = []; this.lent = []; this.things = []; this.out = []; this.v = {}; }
  var SP = Stage.prototype;
  SP._new = function (e, yaw, o) { this.own.push(e); if (yaw != null) e.yaw = yaw; if (o && o.hidden) this.hide(e); else e.actor.hero = !(o && o.hero === false); return e; };
  SP.civ = function (body, x, z, yaw, o) { o = o || {}; return this._new(RP.AI.spawnCiv({ x: x, z: z, y: o.y, yaw: yaw }, { kind: o.kind || (/^party/.test(body) ? 'party' : body === 'waiter' ? 'waiter' : 'guest'), body: body, tint: o.tint, talk: !!o.talk, wander: 0 }), yaw, o); };
  SP.man = function (type, x, z, yaw, o) { return this._new(RP.AI.spawnGuard(type, { x: x, z: z, y: o && o.y, yaw: yaw }, { weapon: o && o.weapon }), yaw, o); };
  SP.hide = function (e) { e._put = true; if (this.out.indexOf(e) < 0) this.out.push(e); e.actor.root.visible = false; };
  SP.show = function (e) { e._put = false; e.actor.root.visible = true; };
  SP.calm = function () { var S = this; G.guards.forEach(function (g) { if (!g.alive || g.down) S.hide(g); }); boxes(false, true); };
  SP.lend = function (e) { if (e && !this.lent.some(function (w) { return w.e === e; })) this.lent.push({ e: e, x: e.pos.x, y: e.pos.y, z: e.pos.z, yaw: e.yaw, speed: e.speed, state: e.state, talk: e.talk, away: e.away }); return e; };
  SP.who = function (k) { return G.civilians.concat(G.guards).filter(function (e) { return e.alive !== false && (e.actor.body === k || e.type === k); }); };
  function put(e, x, z, yaw, y) { e.pos.set(x, y == null ? e.pos.y : y, z); if (y == null) e.pos.y = W.ground(x, z, e.pos.y + 0.6, 0.9).y; if (yaw != null) e.yaw = yaw; e.ppos = e.rpos = null; e.ryaw = null; e.speed = 0; }
  SP.at = function (e, x, z, yaw, y) { this.stop(e); put(e, x, z, yaw, y); return e; };
  SP.turn = function (e, yaw) { return this.walk(e, [[e.pos.x, e.pos.z]], 1, { face: yaw, start: true }); };
  SP.stop = function (e) { this.walks = this.walks.filter(function (w) { return w.e !== e; }); e.speed = 0; };
  SP.walk = function (e, pts, sp, o) {
    o = o || {}; this.stop(e); var w = { e: e, L: new Way([[e.pos.x, e.pos.z]].concat(pts)), s: 0, sp: sp || 1.5, face: o.face, end: o.end !== false, done: false };
    e.speed = o.start ? 0 : w.sp; e.talk = false; if (!o.start) { w.L.at(0.5, _w); e.yaw = Math.atan2(_w[0] - e.pos.x, _w[1] - e.pos.z); e.ppos = null; }
    this.walks.push(w); return w;
  };
  function stepWalk(w, dt) {
    var e = w.e, left = w.L.len - w.s, sp = w.done ? 0 : w.end ? Math.min(w.sp, Math.sqrt(3.4 * Math.max(0, left)) + 0.05) : w.sp, x = e.pos.x, z = e.pos.z, was = e.speed;
    e.speed = M.approach(e.speed, sp, 6, dt); w.s += e.speed * dt; if (left < 0.02) { w.done = true; if (w.end) e.speed = M.approach(e.speed, 0, 9, dt); }
    w.L.at(w.s, _w); e.pos.x = _w[0]; e.pos.z = _w[1]; e.pos.y = M.damp(e.pos.y, W.ground(e.pos.x, e.pos.z, e.pos.y + 0.35, 0.6).y, 16, dt);
    w.L.at(w.s + 0.45, _u); var dx = _u[0] - _w[0], dz = _u[1] - _w[1], to = dx * dx + dz * dz > 0.01 ? Math.atan2(dx, dz) : e.yaw; if (left < 0.35 && w.face != null) to = w.face;
    var y0 = e.yaw; e.yaw = M.dampAngle(e.yaw, to, 7, dt); e.moveYaw = e.speed > 0.2 && (Math.abs(e.pos.x - x) + Math.abs(e.pos.z - z)) > 1e-5 ? Math.atan2(e.pos.x - x, e.pos.z - z) : e.yaw;
    e.moveDir = M.wrap(e.moveYaw - e.yaw); e.accel = (e.speed - was) / dt; e.turnRate = M.wrap(e.yaw - y0) / dt; if (e.state === 'idle' && e.team === 'guard') e.state = 'patrol';
  }
  // ---- cars and the launch: driven by the same physics as in play, along a line
  SP.car = function (type, x, z, yaw, hex, y) { var v = RP.Vehicles.spawn(type, x, z, yaw, hex, y); this.cars.push(v); return v; };
  SP.crew = function (v, type, drive) { var g = RP.AI.spawnGuard(type, { x: v.pos.x, y: v.pos.y, z: v.pos.z, yaw: v.yaw }, { weapon: drive ? 'corsa' : 'vespa' }); this.own.push(g); RP.Pursuit.board(g, v, drive); return g; };
  SP.drive = function (v, pts, sp, o) {
    o = o || {}; var L = new Way([[v.pos.x, v.pos.z]].concat(pts)), s = 0; if (!o.start) v.v = sp; if (this.cars.indexOf(v) < 0) this.lend(v);
    v.film = function (c, dt) {
      var k, d, bd = 1e9, bs = s; for (k = -1; k < 5; k += 0.5) { L.at(s + k, _w); d = Math.hypot(_w[0] - c.pos.x, _w[1] - c.pos.z); if (d < bd) { bd = d; bs = s + k; } } s = Math.max(s, bs);
      L.at(s + 3.5 + Math.abs(c.v) * 0.5, _u); var err = M.wrap(Math.atan2(_u[0] - c.pos.x, _u[1] - c.pos.z) - c.yaw), end = o.end && L.len - s < c.v * c.v / 9 + 1;
      RP.Vehicles.drive(c, dt, end ? (c.v > 0.4 ? -0.7 : 0) : M.clamp((sp - c.v) * 0.6, -1, 1), M.clamp(err * 2.2, -1, 1), end && c.v < 1); c.hit = 0; c.s = s;
    };
  };
  // a car and its crew have driven out of the picture: gone at once, or they drive on unseen, into whatever stands there
  function leave(e) { if (e.vehicle && e.seat) { e.seat.v.men = e.seat.v.crew = null; } e.actor.dispose(); }
  SP.gone = function (v) {
    var out = this.own.filter(function (e) { return e.vehicle === v; }), no = function (e) { return out.indexOf(e) < 0; }; out.forEach(leave);
    this.own = this.own.filter(no); G.ents = G.ents.filter(no); G.guards = G.guards.filter(no); this.cars = this.cars.filter(function (c) { return c !== v; }); v.film = null; RP.Vehicles.remove(v);
  };
  SP.gaze = function (e, yaw) { e.gaze = yaw; };
  // the player in the driver's seat, as in play: nothing in his hands
  SP.wheel = function (v) {
    var p = this.p; this.stop(p); if (p.vehicle && p.vehicle !== v) p.vehicle.driver = null; if (p.vehicle !== v) { p.vehicle = v; v.driver = p; v.had = true; v.box.see = true; RP.Player.setState(p, 'drive'); }
    RP.Aboard.stop(p.actor); p.actor.playFull('sitIdle', { fade: 0, loop: true, hold: true }); p.speed = 0; p.cover = null; p.reload = null; p.melee = null; p.stealth = p.sprinting = p.aiming = false; p.busyT = 0; p.wheelW = 1; RP.Player.equip(p, 'fists', true); p.swap = null; RP.Vehicles.sit(p); p.ppos = p.rpos = null; p.ryaw = null;
  };
  SP.road = function (x, z, t) { RP.Traffic.keepOff(x, z, t); };
  SP.add = function (o) { R.scene.add(o); this.things.push(o); return o; };
  SP.step = function (dt) { this.walks.forEach(function (w) { stepWalk(w, dt); }); };
  SP.clear = function () {
    var own = this.own, no = function (e) { return own.indexOf(e) < 0; }, p = this.p;
    own.forEach(leave); G.ents = G.ents.filter(no); G.guards = G.guards.filter(no); G.civilians = G.civilians.filter(no);
    this.cars.forEach(function (v) { v.film = null; RP.Vehicles.remove(v); });
    this.lent.forEach(function (w) { var e = w.e; e.film = null; e.pos.set(w.x, w.y, w.z); e.yaw = w.yaw; e.ppos = e.rpos = null; e.ryaw = null; if (e.g) { e.v = 0; e.ppitch = e.proll = null; return; } e.speed = w.speed; e.state = w.state; e.talk = w.talk; e.away = w.away; e.pose = null; });
    this.things.forEach(function (o) { if (o.parent) o.parent.remove(o); }); this.out.forEach(function (e) { e._put = false; });
    if (p && F && !F.close) { p.pos.copy(F.pos); p.yaw = F.yaw; p.speed = p.accel = p.turnRate = p.moveDir = 0; p.ppos = p.rpos = null; p.ryaw = null; } if (p) p.gaze = 0;
    this.own = []; this.cars = []; this.walks = []; this.lent = []; this.things = []; this.out = [];
  };

  // ------------------------------------------------------------------ the page's part
  function dom() {
    if (el) return; el = { box: $('film'), dark: $('fDark'), title: $('fTitle'), say: $('fSay'), skip: $('fSkip'), slide: $('fSlide') };
    el.skip.addEventListener('click', function (e) { e.preventDefault(); if (CN.on) CN.skip(); });
    window.addEventListener('keydown', function (e) { if (CN.on && !e.repeat && (e.code === 'Enter' || e.code === 'NumpadEnter')) { e.preventDefault(); CN.press(); } });
  }
  function label() {
    var pad = RP.In.lastDevice === 'pad', k = el.skip.lastElementChild;
    el.skip.firstElementChild.textContent = RP.t(F.slide ? 'Go on' : 'Skip'); k.textContent = pad ? 'A' : RP.t('Space'); k.hidden = RP.touch && !pad;
  }
  function esc(s) { return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
  function say(text) {
    if (text === said) return; said = text; if (!text || RP.settings.subtitles === false) { el.say.classList.remove('on'); return; }
    var i = text.indexOf(': '), who = i > 0 && i < 18 ? text.slice(0, i) : ''; el.say.innerHTML = '<div>' + (who ? '<b>' + esc(RP.t(who)) + '</b>' : '') + esc(RP.t(who ? text.slice(i + 2) : text)) + '</div>'; RP.HUD.hug(el.say.firstChild);
    el.say.classList.add('on'); if (/^Radio/.test(text)) RP.Audio.radio();
  }
  function title(on) {
    var d = G.mission.def, c = el.title.children; el.title.classList.toggle('on', !!on); if (!on) return;
    c[0].textContent = RP.t('Mission {n}', { n: d.num }); c[1].textContent = RP.t(d.title); c[2].textContent = RP.t(d.where);
  }

  // ------------------------------------------------------------------ playing
  CN.film = function (id, def) { CN.films[id] = def; };
  // does the opening play by itself (the first time), or because it was asked for?
  // which openings have been watched: a note of their own, the saved game has nothing to do with it
  var NOTE = 'blacktie:films', saw = {};
  function seen(id, now) {
    try { var o = JSON.parse(localStorage.getItem(NOTE)); if (o && typeof o === 'object') saw = Object.assign({}, o, saw); if (now) { saw[id] = 1; localStorage.setItem(NOTE, JSON.stringify(saw)); } } catch (e) { if (now) saw[id] = 1; }
    return !!saw[id];
  }
  CN.wanted = function (id, asked) { var f = CN.films[id]; return !!(f && f.open && (asked || !seen(id))); };
  CN.has = function (id, which) { return !!(CN.films[id] && CN.films[id][which || 'open']); };
  CN.play = function (id, done) { return begin(id, 'open', done); };
  CN.close = function (id, done) { return begin(id, 'close', done); };
  function begin(id, which, done) {
    if (!CN.has(id, which) || !G.player) return false; if (CN.on) CN.stop(); dom();
    var p = G.player; F = { id: id, close: which === 'close', done: done, pos: p.pos.clone(), yaw: p.yaw, asp: 0, time: 0, out: 0, fp: RP.Cam.fp }; S = new Stage(); RP.Cam.fp = false; if (!F.close) home();
    var f = CN.films[id][which](S); F.shots = f.shots; F.mid = f.mid ? new T.Vector3(f.mid[0], f.mid[1], f.mid[2]) : null; F.results = f.results; CN.mood = f.mood || 0; F.len = 0;
    F.shots.forEach(function (sh) { F.len += sh.t; ways(sh); });
    CN.on = true; si = -1; st = acc = 0; said = null; CN.lost = false; title(false); el.say.classList.remove('on'); el.slide.classList.remove('on'); el.box.hidden = false; el.box.className = ''; void el.box.offsetWidth; el.box.className = 'on'; document.body.classList.add('film'); label();
    prime(); next(0); return true;
  }
  function ways(sh) { if (typeof sh.cam !== 'function') sh._c = new Way(sh.home ? sh.cam.concat([[H.pos.x, H.pos.y, H.pos.z]]) : sh.cam); if (typeof sh.look !== 'function') sh._l = new Way(sh.look); }
  // Where the game's own camera will stand: asked of js/camera.js itself, with the player at the start
  function home() {
    var p = G.player, C = RP.Cam, I = RP.In.look, lx = I.x, ly = I.y, k = { p: p.pos.clone(), r: p.rpos, q: p.ryaw, y: p.yaw, s: p.speed }, cam = R.camera, i;
    I.x = I.y = 0; p.pos.copy(F.pos); p.rpos = null; p.ryaw = null; p.yaw = F.yaw; p.speed = 0; C.reset(p); for (i = 0; i < 90; i++) C.update(1 / 30, p);
    H.pos.copy(cam.position); cam.getWorldDirection(H.look).multiplyScalar(6).add(H.pos); H.fov = C.fov; F.asp = cam.aspect;
    I.x = lx; I.y = ly; p.pos.copy(k.p); p.rpos = k.r; p.ryaw = k.q; p.yaw = k.y; p.speed = k.s;
  }
  // Every shot's first picture once, unseen, behind the loading screen: shapes and pictures go to the graphics chip there and not at the cut
  function prime() {
    if (RP._noDraw || F.shots.length < 2) return; F.shots.forEach(function (sh) { place(sh, 0, 0); CN.far = !sh.me && !sh.home; settle(sh); RP.Sea.update(CN.clock(), R.camera); RP.Cars.stream(R.camera.position, CN.clock()); R.draw(0); });
  }
  // the eye and the shadows are where the camera is, at once
  function settle(sh) { RP.Sky.rooms(R.camera.position, 9); light(sh); if (CN.on) RP.Vehicles.update(0); }   // (cars: as many of their parts as they have from here)
  function light(sh) {
    if (sh && sh.sun) _f.set(sh.sun[0], sh.sun[1], sh.sun[2]); else if (sh && sh.home) _f.copy(S.p.rpos || S.p.pos); else { _f.subVectors(_l, R.camera.position); var d = _f.length(); _f.multiplyScalar(Math.min(1, 24 / Math.max(0.1, d))).add(R.camera.position); }
    R.followSun(_f, sh && sh.mid ? _m.set(sh.mid[0], sh.mid[1], sh.mid[2]) : F.mid || _f);
  }
  function next(over) {
    var sh = F.shots[si]; if (sh && sh.off) sh.off(S);
    si++; sh = F.shots[si]; if (!sh) return finish();
    st = over || 0; CN.far = !sh.me && !sh.home; title(sh.title); say(null); if (sh.on) sh.on(S); boxes(sh.home);
    place(sh, 0, 0); settle(sh); return true;
  }
  // pickups belong to the game: not there until its own camera is on its way (weapons on the ground stay)
  function boxes(on, guns) { RP.Items.list.forEach(function (it) { if (it.kind !== 'weapon' || guns) it.g.visible = !!on; if (it.hl) it.hl.visible = false; }); }
  function place(sh, k, t) {
    var cam = R.camera, e = ease(sh.ease || (sh.home ? 'out' : ''), k), f = sh.fov == null ? 40 : sh.fov, a = sh.sway == null ? 1 : sh.sway, w = sh.home ? M.smooth(e) : 0, d;
    if (sh._c) way(sh._c, e, _p); else sh.cam(S, e, _p); if (sh._l) way(sh._l, e, _l); else sh.look(S, e, _l); if (w) _l.lerp(H.look, w);
    cam.up.set(0, 1, 0); cam.position.copy(_p); cam.lookAt(_l);
    // held in a hand, just enough to see that somebody holds it
    a *= (1 - w) * 0.0016; cam.rotateX(a * (Math.sin(t * 1.27) + 0.6 * Math.sin(t * 2.9 + 1))); cam.rotateY(a * (Math.sin(t * 0.93 + 2) + 0.6 * Math.sin(t * 2.3))); cam.rotateZ(a * 0.7 * Math.sin(t * 0.8 + 4));
    if (typeof f !== 'number') f = f[0] + (f[1] - f[0]) * e; cam.fov = RP.Cam.narrowFov(M.lerp(f, H.fov, w), cam.aspect); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
    if (sh.sharp) { d = sh.sharp[0]; d = d === 'look' ? _p.distanceTo(_l) : typeof d === 'number' ? d : typeof d === 'function' ? d(S, k) : d[0] + (d[1] - d[0]) * e; R.focus.set(d, sh.sharp[1] * (1 - w)); } else R.focus.set(0, 0);
  }
  // the game's clock during a film: it comes to the time play begins at, so the sea runs on without a jump
  CN.clock = function () { return G.time + (F ? F.close ? F.time : F.time - F.len : 0); };
  CN.shot = function () { return CN.on ? { i: si, t: st, of: F.shots.length, len: F.len, time: F.time } : null; };

  // one frame of the film; false: it is over, and the frame is the game's
  CN.frame = function (dt) {
    var I = RP.In, p = S.p, cam = R.camera, sh, n = 0, c = null, i, d;
    if (I.take('jump')) CN.press(); if (I.take('pause')) CN.press();
    if (I.lastDevice !== F.dev) { F.dev = I.lastDevice; label(); }
    if (F.slide) { F.slide -= dt; if (F.slide <= 0) return finish(); ear.pos.copy(cam.position); RP.Audio.frame(dt, ear, cam, null); RP.Music.update(dt); return true; }   // (the picture stands still in the dark)
    if (F.out) { F.out += dt; if (F.out > 0.32) { if (!CN.films[F.id].recap) return finish(); slide(); return true; } }   // (skipped: to black first)
    if (cam.aspect !== F.asp && !F.close) { home(); F.shots.forEach(function (q) { if (q.home) ways(q); }); }
    st += dt; F.time += dt; while ((sh = F.shots[si]) && st >= sh.t && !(F.close && si === F.shots.length - 1)) if (!next(st - sh.t)) return false;
    acc += dt; while (acc >= STEP && n < 6) { RP.keepPrev(); S.step(STEP); if (sh.step) sh.step(S, STEP, st); RP.Vehicles.update(STEP); if (p.vehicle) RP.Vehicles.sit(p); acc -= STEP; n++; } if (n >= 6) acc = 0; RP.blend(acc / STEP);
    place(sh, Math.min(1, st / sh.t), F.time);
    RP.Player.frame(p, dt); RP.AI.frame(dt); S.out.forEach(function (e) { if (e._put) e.actor.root.visible = false; }); RP.Lamps.frame(); RP.FX.update(dt);
    ear.pos.copy(cam.position); ear.pos.y -= 1.6; RP.Audio.frame(dt, ear, cam, sh.me || sh.home ? p : null); RP.Music.update(dt); light(sh);
    // what is said, and the dark
    if (sh.cap) for (i = 0; i < sh.cap.length; i++) if (st >= sh.cap[i][0] && st < sh.cap[i][1]) c = sh.cap[i][2]; say(F.out ? null : c);
    d = F.out ? F.out / 0.3 : sh.dark ? Math.max(sh.dark[0] ? 1 - st / sh.dark[0] : 0, sh.dark[1] ? 1 - (sh.t - st) / sh.dark[1] : 0) : 0; el.dark.style.opacity = M.clamp(d, 0, 1).toFixed(3);
    if (sh.title && st > sh.t - 0.7) title(false);
    if (sh.home && sh.t - st < 1.1) el.box.classList.remove('on');   // the bars open as the camera arrives
    if (F.close && F.done && F.time > (F.results || F.len)) results();
    return true;
  };
  var ear = { pos: new T.Vector3(), state: 'film', speed: 0, alive: true, hp: 100, vehicle: null };
  function results() { var f = F.done; F.done = null; el.box.classList.remove('on'); el.dark.style.opacity = 0; document.body.classList.remove('film'); say(null); title(false); if (f) f(); }

  // the slide a skipped opening goes to: long enough to read, and the thin line under it says how long
  function slide() {
    var d = G.mission.def, L = CN.films[F.id].recap.map(RP.t), c = el.slide.children; F.slide = 3 + L.join('').length * 0.05; title(false); say(null); el.dark.style.opacity = 1;
    c[0].textContent = RP.t('Mission {n}', { n: d.num }); c[1].textContent = RP.t(d.title); c[2].textContent = L[0]; c[3].textContent = L[1]; el.slide.style.setProperty('--s', F.slide.toFixed(1) + 's'); el.slide.classList.add('on'); label();
  }

  CN.press = function () { if (CN.on && (F.slide || F.time > 0.5)) CN.skip(); };
  CN.skip = function () { if (!CN.on) return; if (F.slide) { F.slide = 0.001; return; } if (F.out) return; if (F.close) { if (F.done) results(); return; } F.out = 0.001; };
  // the mouse was let go (Esc): that counts as a press, and the game waits in its pause menu when the film is over
  CN.freed = function () { CN.lost = true; CN.press(); };
  function finish() {
    var f = F.done, out = F.out, id = F.id, sh = F.shots[si]; if (out && sh && sh.off) sh.off(S); tidy();
    seen(id, true); if (out) { el.dark.style.opacity = 1; el.dark.classList.add('go'); void el.dark.offsetWidth; el.dark.style.opacity = 0; }
    if (f) f(!!out); return false;
  }
  function tidy() {
    S.clear(); var fp = F.fp, open = !F.close, p = S.p; CN.on = CN.far = false; F = S = null; R.focus.set(0, 0); CN.mood = 0;
    if (open) { RP.Cam.reset(p); var I = RP.In.look; I.x = I.y = 0; for (var i = 0; i < 90; i++) RP.Cam.update(1 / 30, p); } RP.Cam.fp = fp;
    el.box.className = ''; el.dark.classList.remove('go'); el.dark.style.opacity = 0; el.title.classList.remove('on'); el.say.classList.remove('on'); el.slide.classList.remove('on'); document.body.classList.remove('film');
  }
  // the mission is left, or starts again: no last words
  CN.stop = function () { if (CN.on) { tidy(); el.box.hidden = true; } };
})();
