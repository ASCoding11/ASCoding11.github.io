/*
 * Wet Paint: the job (WP.heist). You have a list of three pictures and a fake of each, painted this morning. Swap the
 * fakes for the real ones without a guard seeing your hands, and be out of the building before the paint runs.
 *
 * A JOB: three works from three different rooms, picked anew each time. Hold the action key (F or Space; a button on a
 * phone) in front of one for SWAP seconds. Nobody else may be looking at it. Leave by the front steps or the loading
 * yard; with all three you go as soon as you reach the mark, with fewer you have to say so.
 *
 * WET PAINT: a fake looks right for DRY seconds, then sags and drips for RUNS seconds (js: Fake below, drawn on a copy of
 * the picture). Once it shows, any guard or visitor who looks at it for a moment gives the alarm.
 *
 * GUARDS see SIGHT metres, in front of them, and not through walls or tall furniture. What they mind: hands on a
 * picture, running, and strangers in the staff rooms. Each minds a little more every moment (g.sus, 0 to 1) and forgets
 * again: past WONDER they stop and come over for a look, at 1 they give chase. Lose them and they hurry to where they last saw you, look
 * around, and go after your doubles. Meanwhile (and, more gently, ever after an alarm) your face alone is enough,
 * unless you are IN THE CROWD: walking or standing close to two or more visitors.
 * mode: 'round' (on js/crowd.js's timetable), 'look', 'chase', 'search'.
 *
 * Everything here runs in this browser only, a step at a time, so an online game could let one player's browser run the
 * guards for everybody. The only thing stored is the best time for all three: localStorage 'wetpaint:best' (seconds).
 *
 *   var job = WP.heist(o)      js/museum.js hands over the player, the crowd, the scene and a few functions
 *   job.step(dt)               after the crowd has moved
 *   job.pose                   null, or { anim, yaw }: what the player is doing instead of walking (and they cannot walk meanwhile)
 *   job.card                   true while the list or the result covers the screen: no controls
 *   job.marks(g, X, Z, r)      draw the works and the ways out on a map (X and Z turn metres into its pixels)
 *   job.faked(p)               is that picture ours?
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP, T = THREE, MAP = WP.MAP, ART = WP.ART, L = window.BackRoomLang, PI = Math.PI;
  var SWAP = 3, DRY = 55, RUNS = 45, SIGHT = 9.5, WONDER = 0.4, CHASE = 2.95, OI = 0.5, HURRY = 2.1, HEAT = 15;
  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrap(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function say(e, text) { if (e.__said !== text) { e.__said = text; e.textContent = text; } }       // English in; lang.js puts it into Spanish

  L.add({
    'Today\u2019s shopping list': 'La lista de compras de hoy', 'You have a fake of each. The paint is still wet.': 'Tienes una copia de cada una. La pintura todav\u00eda est\u00e1 fresca.',
    'Swap': 'Cambia', 'Stand at a picture on the list and hold': 'P\u00e1rate frente a una obra de la lista y mant\u00e9n', 'to swap it for your fake.': 'para cambiarla por tu copia.',
    'Stand at a picture on the list and hold the brush button to swap it for your fake.': 'P\u00e1rate frente a una obra de la lista y mant\u00e9n el bot\u00f3n del pincel para cambiarla por tu copia.',
    'Blend in': 'Disimula', 'The museum is full of your doubles. Walk like they do: guards mind running, staff rooms and hands on a picture.': 'El museo est\u00e1 lleno de dobles tuyos. Camina como ellos: a los guardias les molesta que corras, que entres en zonas del personal y que toques un cuadro.',
    'Get out': 'Escapa', 'Soon the wet paint starts to run, and somebody will notice. Leave by the front steps or the loading yard.': 'Pronto la pintura fresca empieza a chorrear y alguien lo va a notar. Sal por la escalinata o por el patio de carga.',
    'Start the job': 'Empezar el golpe', 'A different list': 'Otra lista', 'Just look around': 'Solo mirar', 'Change who you are': 'Cambiar de personaje', 'Sound on': 'Con sonido', 'Sound off': 'Sin sonido',
    'walk': 'caminar', 'run': 'correr', 'look': 'mirar', 'map and pause': 'mapa y pausa',
    'Swap it for your fake': 'C\u00e1mbiala por tu copia', 'Somebody is looking at it': 'Alguien la est\u00e1 mirando', 'Leave with {n} of 3': 'Irte con {n} de 3',
    'A guard is watching you': 'Un guardia te est\u00e1 mirando', 'Run!': '\u00a1Corre!', 'They are looking for you': 'Te est\u00e1n buscando', 'Hidden in the crowd': 'Escondido entre la gente',
    'No running in here': 'Aqu\u00ed no se corre', 'Staff only': 'Solo personal', 'Hands off the pictures': 'No toques los cuadros', 'They know your face': 'Conocen tu cara', 'Get out of sight': 'Que no te vean', 'Stay close to the visitors': 'Qu\u00e9date cerca de los visitantes',
    'Got it. The fake is wet: don\u2019t hang about.': 'Listo. La copia est\u00e1 fresca: no te demores.', 'That\u2019s all three. Get out!': 'Ya est\u00e1n las tres. \u00a1Sal de ah\u00ed!', 'The paint is running': 'La pintura est\u00e1 chorreando', 'A fake has been noticed!': '\u00a1Descubrieron una copia!',
    'You lost them': 'Los perdiste', 'Away clean': 'Golpe perfecto', 'You got away': 'Te escapaste', 'Caught!': '\u00a1Te atraparon!', 'All three, and nobody noticed a thing.': 'Las tres, y nadie not\u00f3 nada.', 'All three. They know by now, but you are gone.': 'Las tres. Ya lo saben, pero t\u00fa ya no est\u00e1s.',
    'You left with {n} of the three.': 'Te fuiste con {n} de las tres.', 'You had {n} of the three on you.': 'Llevabas {n} de las tres.', 'You had not taken a thing yet.': 'Todav\u00eda no te hab\u00edas llevado nada.',
    'Time': 'Tiempo', 'Best for all three': 'Mejor con las tres', 'New best': 'Nuevo r\u00e9cord', 'Fakes noticed': 'Copias descubiertas', 'Another job': 'Otro golpe', 'Same list again': 'La misma lista', 'Yours. Still wet.': 'Es tuya. Todav\u00eda est\u00e1 fresca.',
    'Swap the picture': 'Cambiar el cuadro', 'Leave the museum': 'Salir del museo', 'mouse': 'rat\u00f3n', 'Start a job': 'Empezar un golpe', 'The job': 'El golpe',
  });

  // ==================================================================== a fake: the picture's copy, wet
  // Three layers: the copy over the picture (unrolled from left to right by show(p)), the drips down the wall, the pool on the floor
  function Fake(scene, p, seed) {
    var d = ART.WORKS[p.id], r = ART.rng(seed), w = 288, h = Math.round(w * d.h / d.w), i;
    if (h > 420) { w = Math.round(w * 420 / h); h = 420; }
    this.p = p; this.d = d; this.w = w; this.h = h; this.age = 0; this.k = 0; this.drawn = -1; this.noticed = false; this.seen = 0; this.done = false; this.group = new T.Group(); this.scene = scene;
    var a = Math.atan2(p.nx, p.nz); this.group.position.set(p.x, p.y, p.z); this.group.rotation.y = a; scene.add(this.group);
    function canvas(cw, ch) { var c = document.createElement('canvas'); c.width = cw; c.height = ch; return c; }
    function tex(c) { var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t; }
    this.src = canvas(w, h); var g = this.src.getContext('2d'); g.drawImage(p.sheet.canvas, p.pl.x, p.pl.y, p.pl.pw, p.pl.ph, 0, 0, w, h);
    g.globalAlpha = 0.16; g.fillStyle = '#fff'; g.beginPath(); g.moveTo(w * 0.62, 0); g.lineTo(w * 0.8, 0); g.lineTo(w * 0.42, h); g.lineTo(w * 0.24, h); g.fill(); g.beginPath(); g.moveTo(w * 0.86, 0); g.lineTo(w * 0.9, 0); g.lineTo(w * 0.52, h); g.lineTo(w * 0.48, h); g.fill(); g.globalAlpha = 1;       // a wet shine
    this.out = canvas(w, h); this.out.getContext('2d').drawImage(this.src, 0, 0); this.map = tex(this.out);
    this.geo = new T.PlaneGeometry(1, 1); this.face = new T.Mesh(this.geo, new T.MeshBasicMaterial({ map: this.map })); this.face.position.z = p.face + 0.006; this.group.add(this.face);
    this.roll = new T.Mesh(new T.CylinderGeometry(0.045, 0.045, d.h + 0.05, 12), new T.MeshBasicMaterial({ color: lin('#efe6d2') })); this.roll.position.z = p.dep + 0.03; this.group.add(this.roll);
    this.edge = new T.Mesh(new T.CylinderGeometry(0.056, 0.056, d.h + 0.075, 12), new T.MeshBasicMaterial({ color: lin(MAP.PAL.ink), side: T.BackSide })); this.roll.add(this.edge);
    // the runs: where each starts, how wide, how far it gets, and how long it waits; its colour is the picture's own
    var all = g.getImageData(0, 0, w, h).data; this.runs = []; for (i = 0; i < 15; i++) {
      var x = (i + 0.2 + r() * 0.6) / 15, y = 0.12 + r() * 0.72, c = (Math.floor(y * h) * w + Math.floor(x * w)) * 4; this.runs.push({ x: x, y: y, w: 0.012 + r() * 0.02, len: 0.5 + r() * 0.9, wait: r() * 0.45, col: 'rgb(' + all[c] + ',' + all[c + 1] + ',' + all[c + 2] + ')' });
    }
    this.sag = []; var s = 0; for (i = 0; i <= 48; i++) { s = clamp(s + (r() - 0.5) * 0.7, 0, 1); this.sag.push(s); }
    this.wallC = canvas(w, 160); this.wallT = tex(this.wallC); this.wall = new T.Mesh(new T.PlaneGeometry(d.w, d.w * 160 / w), new T.MeshBasicMaterial({ map: this.wallT, transparent: true, depthWrite: false })); this.wall.position.set(0, -d.h / 2 - d.w * 80 / w + 0.01, p.dep + 0.012); this.wall.visible = false; this.wall.renderOrder = 1; this.group.add(this.wall);
    this.pool = new T.Group(); this.pool.rotation.x = -PI / 2; this.pool.position.set(0, -p.y + 0.037, 0.3); this.pool.visible = false; this.group.add(this.pool);
    for (i = 0; i < 5; i++) { var q = this.runs[i * 3]; var b = new T.Mesh(new T.CircleGeometry(0.1 + r() * 0.16, 18), new T.MeshBasicMaterial({ color: lin(q.col), polygonOffset: true, polygonOffsetFactor: -1 - i })); b.position.set((q.x - 0.5) * d.w, (r() - 0.5) * 0.2, i * 0.001); b.scale.y = 0.6; this.pool.add(b); }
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
      g.strokeStyle = W.strokeStyle = W.fillStyle = g.fillStyle = q.col; g.lineCap = W.lineCap = 'round'; g.lineWidth = W.lineWidth = rw * 2; g.beginPath(); g.moveTo(x, y0); g.lineTo(x, Math.min(h + 20, end)); g.stroke(); g.beginPath(); g.arc(x, end, rw * 1.5, 0, 7); g.fill();
      g.globalAlpha = 0.35; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, rw * 0.35); g.beginPath(); g.moveTo(x - rw * 0.4, y0 + rw); g.lineTo(x - rw * 0.4, Math.min(h + 20, end)); g.stroke(); g.globalAlpha = 1;
      if (end > h) { any = true; end = Math.min(148, end - h); W.beginPath(); W.moveTo(x, -20); W.lineTo(x, end); W.stroke(); W.beginPath(); W.arc(x, end, rw * 1.5, 0, 7); W.fill(); }
    }
    this.map.needsUpdate = true; if (any) this.wallT.needsUpdate = true; this.wall.visible = any; this.pool.visible = k > 0.6; if (k > 0.6) this.pool.scale.setScalar(0.4 + (k - 0.6) * 2);
  };
  Fake.prototype.free = function () { this.scene.remove(this.group); this.group.traverse(function (m) { if (m.geometry) m.geometry.dispose(); if (m.material) { if (m.material.map) m.material.map.dispose(); m.material.dispose(); } }); };

  // ==================================================================== the job
  WP.heist = function (o) {
    var world = o.world, crowd = o.crowd, pos = o.pos, floor = crowd.floor, me = o.me, job = { pose: null, card: false, state: 'list', wanted: [], fakes: [], time: 0 };
    var guards = crowd.people.filter(function (p) { return p.guard; }).map(function (p, i) { return { p: p, i: i, sus: 0, mode: 'round', why: '', sees: false, lost: 0, wait: 0, stops: [], path: null, k: 0, gx: 0, gz: 0, ask: 0, vx: 0, vz: 0 }; });
    var heat = 0, wary = false, last = { x: 0, z: 0, vx: 0, vz: 0 }, blend = false, act = false, brush = 0, over = 0, ring = [], halos = [];       // act: hands on a picture right now

    // ------------------------------------------------------------------ the list
    // is someone at `at` close enough to put their hands on it? How far off they are, or 99
    function within(p, at) { var rx = at.x - p.x, rz = at.z - p.z, off = rx * p.nx + rz * p.nz, side = Math.abs(rx * p.nz - rz * p.nx); return off > 0.2 && off < 2.35 && side < p.w / 2 + 0.45 ? off + side : 99; }
    // works fit to steal: named, public, not too wide to roll up, with somewhere to stand right in front
    var fit = world.pictures.filter(function (p) { var d = ART.WORKS[p.id]; return d.title && !MAP.room[p.room].staff && !MAP.room[p.room].out && d.w <= 1.75 && d.w >= 0.55 && d.h <= 1.7 && floor.places.some(function (q) { return q.work === p.id && !q.shut && within(p, q) < 9; }); });
    function pick() {
      var got = [], tries = 0, p; while (got.length < 3 && tries++ < 400) { p = fit[Math.floor(Math.random() * fit.length)]; if (!got.some(function (q) { return q.room === p.room || (q.x - p.x) * (q.x - p.x) + (q.z - p.z) * (q.z - p.z) < 60; })) got.push(p); }
      return got;
    }
    function thumb(id, w, h) {                          // the picture, painted small, to fill w × h
      var d = ART.WORKS[id], c = document.createElement('canvas'), dpr = Math.min(window.devicePixelRatio || 1, 2), k = Math.max(w / d.w, h / d.h) * dpr, pw = Math.round(d.w * k), ph = Math.round(d.h * k), s = document.createElement('canvas');
      s.width = pw; s.height = ph; ART.PAINT[d.k](s.getContext('2d'), pw, ph, ART.rng(d.s), d.o || {}); c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); c.getContext('2d').drawImage(s, (c.width - pw) / 2, (c.height - ph) / 2); c.style.width = w + 'px'; c.style.height = h + 'px'; return c;
    }
    function title(id) { var d = ART.WORKS[id]; return L.get() === 'es' && d.es ? d.es : d.title; }
    function roomNo(p) { return MAP.room[p.room].no; }

    // ------------------------------------------------------------------ marks in the museum: a glow round each work on the list, a ring at each way out
    function glowTexture() {
      var c = document.createElement('canvas'), g; c.width = c.height = 128; g = c.getContext('2d'); g.strokeStyle = '#ffd98a'; g.lineJoin = 'round'; [[26, 0.1], [18, 0.16], [10, 0.3], [4, 0.9]].forEach(function (q) { g.globalAlpha = q[1]; g.lineWidth = q[0]; g.strokeRect(18, 18, 92, 92); }); return new T.CanvasTexture(c);
    }
    function ringTexture() {
      var c = document.createElement('canvas'), g, i; c.width = c.height = 256; g = c.getContext('2d'); g.strokeStyle = MAP.PAL.brass; g.lineWidth = 14; g.setLineDash([46, 24]); g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.setLineDash([]); g.lineWidth = 16; g.lineCap = g.lineJoin = 'round';
      for (i = 0; i < 2; i++) { g.beginPath(); g.moveTo(84, 146 - i * 42 + 10); g.lineTo(128, 104 - i * 42 + 10); g.lineTo(172, 146 - i * 42 + 10); g.stroke(); } return new T.CanvasTexture(c);
    }
    var glowT = glowTexture(), ringT = ringTexture(), OUT = [{ room: 'steps', x: 22.5, z: 36.3, a: PI }, { room: 'yard', x: 8.6, z: -3.4, a: 0 }];
    OUT.forEach(function (q) { var c = floor.near(q.x, q.z, q.room, 2.5), m; if (c >= 0) { q.x = MAP.x0 + (c % MAP.W + 0.5) * MAP.CELL; q.z = MAP.z0 + (Math.floor(c / MAP.W) + 0.5) * MAP.CELL; } m = new T.Mesh(new T.PlaneGeometry(2.3, 2.3), new T.MeshBasicMaterial({ map: ringT, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.rotation.z = q.a; m.position.set(q.x, 0.045, q.z); m.renderOrder = 1.6; m.visible = false; o.scene.add(m); ring.push(m); });
    function halo(p) {
      var d = ART.WORKS[p.id], m = new T.Mesh(new T.PlaneGeometry(p.w * 1.39 + 0.02, (d.h + p.w - d.w) * 1.39 + 0.02), new T.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, opacity: 0.8 })); m.position.set(p.x + p.nx * 0.013, p.y, p.z + p.nz * 0.013); m.rotation.y = Math.atan2(p.nx, p.nz); m.renderOrder = 1.2; o.scene.add(m); return m;
    }

    // ------------------------------------------------------------------ starting, ending
    function calm() { guards.forEach(function (g) { g.sus = 0; g.stops = []; g.path = null; g.why = ''; g.sees = false; if (g.mode !== 'round') { g.mode = 'round'; crowd.back(g.p); } }); heat = 0; wary = false; crowd.gawp(null); WP.sound.chase(false); }
    function clear() {
      calm(); job.fakes.forEach(function (f) { f.free(); }); halos.forEach(function (m) { o.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); halos = []; ring.forEach(function (m) { m.visible = false; }); job.fakes = []; job.wanted.forEach(function (w) { w.got = false; w.fake = null; w.prog = 0; }); job.pose = task = null; act = false; out = 0; over = 0; job.time = 0;
    }
    function list(again) { clear(); if (!again) job.wanted = pick().map(function (p) { return { p: p, id: p.id, got: false, fake: null, prog: 0 }; }); job.state = 'list'; o.put(22.5, 35.1, PI); openList(); hud(); }
    function start() {
      clear(); job.state = 'on'; shut(); job.wanted.forEach(function (w) { halos.push(w.halo = halo(w.p)); }); world.ready(job.wanted.map(function (w) { return w.p.room; })); o.put(22.5, 35.1, PI); WP.sound.play('swap'); hud(); o.go();
    }
    function wander() { clear(); job.state = 'free'; job.wanted = []; shut(); o.put(22.5, 31.2, PI); hud(); o.go(); }
    function got() { return job.wanted.filter(function (w) { return w.got; }).length; }
    function away() {
      job.state = 'away'; over = 1.5; job.pose = { anim: 'cheer', yaw: null }; WP.sound.chase(false); WP.sound.play('away'); guards.forEach(function (g) { g.sus = 0; });
    }
    function caught(g) { job.state = 'caught'; job.by = g; over = 2.2; job.pose = { anim: 'caught', yaw: Math.atan2(g.p.x - pos.x, g.p.z - pos.z) }; g.p.yaw = Math.atan2(pos.x - g.p.x, pos.z - g.p.z); g.p.go = 0; g.p.ctl.anim = 'reach'; WP.sound.chase(false); WP.sound.play('caught'); }

    // ------------------------------------------------------------------ what a guard can see
    function wall(x, z) { var c = MAP.cj(z) * MAP.W + MAP.ci(x); return MAP.kind[c] === 1 || MAP.high[c] > 1.25; }
    function line(x, z, tx, tz) { var dx = tx - x, dz = tz - z, n = Math.ceil(Math.sqrt(dx * dx + dz * dz) / 0.16), i; for (i = 2; i < n - 1; i++) if (wall(x + dx * i / n, z + dz * i / n)) return false; return true; }
    function sees(p, x, z, far, half) { var dx = x - p.x, dz = z - p.z, d = Math.sqrt(dx * dx + dz * dz); if (d > far) return 0; if (Math.abs(wrap(Math.atan2(dx, dz) - p.yaw)) > half && d > 0.9) return 0; return line(p.x, p.z, x, z) ? clamp(1.2 - d / far, 0.2, 1) : 0; }
    function inCrowd() { var i, p, n = 0, dx, dz; if (act || o.speed() > 2) return false; for (i = 0; i < crowd.people.length; i++) { p = crowd.people[i]; if (p.guard) continue; dx = p.x - pos.x; dz = p.z - pos.z; if (dx * dx + dz * dz < 4.4 && line(p.x, p.z, pos.x, pos.z)) n++; } return n > 1; }

    // ------------------------------------------------------------------ guards off their rounds
    function go(g, tx, tz, speed, dt) {                 // towards (tx, tz): straight if the floor is clear, round things if not. Returns how far there is to go, as the crow flies
      var p = g.p, dx, dz, d, x = tx, z = tz, q; g.ask -= dt;
      if (floor.straight('guard', p.x, p.z, tx, tz)) g.path = null;
      else {
        if (g.ask <= 0 && (!g.path || (g.gx - tx) * (g.gx - tx) + (g.gz - tz) * (g.gz - tz) > 1)) { q = floor.route('guard', p.x, p.z, tx, tz); g.path = q && q.pts; g.k = 1; g.gx = tx; g.gz = tz; g.ask = 0.45; }
        if (g.path) { while (g.k < g.path.length - 1 && ((g.path[g.k][0] - p.x) * (g.path[g.k][0] - p.x) + (g.path[g.k][1] - p.z) * (g.path[g.k][1] - p.z) < 0.12 || floor.straight('guard', p.x, p.z, g.path[g.k + 1][0], g.path[g.k + 1][1]))) g.k++; q = g.path[Math.min(g.k, g.path.length - 1)]; if (q) { x = q[0]; z = q[1]; } }
      }
      dx = x - p.x; dz = z - p.z; d = Math.sqrt(dx * dx + dz * dz) || 1e-6; walk(g, dx / d * speed * Math.min(1, d / 0.25), dz / d * speed * Math.min(1, d / 0.25), dt);
      dx = tx - p.x; dz = tz - p.z; return Math.sqrt(dx * dx + dz * dz);
    }
    function walk(g, vx, vz, dt) {
      var p = g.p, k = 1 - Math.exp(-dt * 8), x = p.x, z = p.z; g.vx += (vx - g.vx) * k; g.vz += (vz - g.vz) * k; MAP.move(p, g.vx * dt, g.vz * dt, 0.3);
      guards.forEach(function (h) { if (h === g) return; var dx = p.x - h.p.x, dz = p.z - h.p.z, d = Math.sqrt(dx * dx + dz * dz) || 0.01; if (d < 0.76) MAP.move(p, dx / d * (0.76 - d) * 0.5, dz / d * (0.76 - d) * 0.5, 0.3); });
      p.go += (Math.sqrt((p.x - x) * (p.x - x) + (p.z - z) * (p.z - z)) / Math.max(dt, 1e-4) - p.go) * k; if (p.go > 0.3) face(g, Math.atan2(g.vx, g.vz), dt);
    }
    function face(g, a, dt) { g.p.yaw = wrap(g.p.yaw + clamp(wrap(a - g.p.yaw) * (1 - Math.exp(-dt * 10)), -8 * dt, 8 * dt)); }
    function set(g, mode) { if (g.mode === mode) return; if (g.mode === 'round') { crowd.take(g.p); g.vx = g.p.vx || 0; g.vz = g.p.vz || 0; } g.mode = mode; g.path = null; g.ask = 0; g.wait = 0; g.p.ctl.anim = null; if (mode === 'round') { g.stops = []; g.sus = Math.min(g.sus, 0.2); crowd.back(g.p); } }
    function spot(g) {                                  // that is the one!
      if (g.mode !== 'chase') { WP.sound.play('seen'); set(g, 'chase'); g.wait = OI; }
      g.sus = 1; g.lost = 0; heat = HEAT; radio(g, wary ? 9 : 1);
    }
    // the others hear of it: the n nearest hurry to where you were last seen
    function radio(g, n) {
      n -= guards.filter(function (h) { return h !== g && (h.mode === 'search' || h.mode === 'chase'); }).length;
      if (n > 0) guards.filter(function (h) { return h.mode === 'round' || h.mode === 'look'; }).sort(function (a, b) { return near(a) - near(b); }).slice(0, n).forEach(function (h) { hunt(h, false); });
    }
    function near(h) { return (h.p.x - pos.x) * (h.p.x - pos.x) + (h.p.z - pos.z) * (h.p.z - pos.z); }
    function hunt(g, own) {                             // to where you were last seen, then your doubles, then a couple of corners nearby
      var ax = last.x + (own ? last.vx * 1.2 : 0), az = last.z + (own ? last.vz * 1.2 : 0), twins, posts; set(g, 'search'); if (!floor.straight('guard', last.x, last.z, ax, az)) { ax = last.x; az = last.z; }
      twins = crowd.people.filter(function (p) { return p.id === o.who && (p.x - ax) * (p.x - ax) + (p.z - az) * (p.z - az) < 90; }).sort(function (a, b) { return Math.abs(a.x - ax) + Math.abs(a.z - az) - Math.abs(b.x - ax) - Math.abs(b.z - az); }).slice(0, 1);
      posts = floor.posts.filter(function (q) { var d = (q.x - ax) * (q.x - ax) + (q.z - az) * (q.z - az); return d > 9 && d < 220; }).sort(function () { return Math.random() - 0.5; }).slice(0, 2);
      g.stops = [{ x: ax, z: az, t: 1.6 }].concat(twins.map(function (p) { return { who: p, t: 1.5 }; }), posts.map(function (q) { return { x: q.x, z: q.z, t: 1.6 }; })); g.wait = 0;
    }

    // what about you would bother a guard who can see you, from v away: [how fast they make up their mind, why]
    function bother(v, d) {
      var R = o.room();
      if (act) return [1.5, 'Hands off the pictures'];
      if (heat > 0 && !blend) return [1.1, 'They know your face'];
      if (heat > 0 && d < 2) return [0.35, 'They know your face'];
      if (R && R.staff) return [0.55, 'Staff only'];
      if (o.speed() > 2.3) return [0.5, 'No running in here'];
      if (wary && !blend && d < 5.5) return [0.32, 'They know your face'];
      return null;
    }
    function mind(g, dt) {
      var p = g.p, v = sees(p, pos.x, pos.z, g.mode === 'chase' ? 15 : SIGHT, g.mode === 'chase' ? 2.2 : 1.05), d = Math.sqrt(near(g)), b = v ? bother(v, d) : null, s, q; g.sees = v > 0;
      if (g.mode === 'chase') {
        if (v) { g.lost = 0; last.x = pos.x; last.z = pos.z; last.vx = o.vel.x; last.vz = o.vel.z; heat = HEAT; } else g.lost += dt;
        if (v && d < o.radius + 0.36 + 0.13) { caught(g); return; }
        if (g.lost > 0.9) { if (!guards.some(function (h) { return h !== g && h.mode === 'chase'; })) WP.sound.play('lost'); g.sus = 0.5; hunt(g, true); return; }
        if (g.wait > 0) { g.wait -= dt; walk(g, 0, 0, dt); face(g, Math.atan2(last.x - p.x, last.z - p.z), dt); return; }        // a moment to take it in: your head start
        s = g.lost > 0 ? { x: last.x + last.vx * g.lost, z: last.z + last.vz * g.lost } : pos; go(g, s.x, s.z, CHASE, dt); return;
      }
      g.sus = b ? Math.min(1, g.sus + b[0] * v * dt) : Math.max(0, g.sus - (g.mode === 'look' ? 0.22 : 0.3) * dt); if (b) g.why = b[1];
      if (g.sus >= 1) { last.x = pos.x; last.z = pos.z; last.vx = o.vel.x; last.vz = o.vel.z; spot(g); return; }
      if (g.mode === 'round') { if (g.sus > WONDER) { set(g, 'look'); WP.sound.play('look'); g.at = { x: pos.x, z: pos.z }; } return; }
      if (g.mode === 'look') {                           // stop, stare, then stroll over
        if (v) { g.at.x = pos.x; g.at.z = pos.z; } g.wait += dt; s = Math.atan2(g.at.x - p.x, g.at.z - p.z);
        if (g.wait < 0.9 || (g.at.x - p.x) * (g.at.x - p.x) + (g.at.z - p.z) * (g.at.z - p.z) < 3.2) { walk(g, 0, 0, dt); face(g, s, dt); } else go(g, g.at.x, g.at.z, WP.PACE * 0.9, dt);
        if (g.sus < 0.06 || g.wait > 14) set(g, 'round'); return;
      }
      // searching
      q = g.stops[0]; if (!q || (heat <= 0 && !q.fake)) { set(g, 'round'); return; }
      if (q.who) { q.x = q.who.x; q.z = q.who.z; } d = Math.sqrt((q.x - p.x) * (q.x - p.x) + (q.z - p.z) * (q.z - p.z));
      if (d > (q.who || q.fake ? 1.3 : 0.5) && !g.wait) { g.stuck = (g.stuck || 0) + dt; go(g, q.x, q.z, HURRY, dt); if (g.stuck > 14) { g.stops.shift(); g.stuck = 0; } }
      else { g.stuck = 0; if (!g.wait) g.base = q.who || q.fake ? Math.atan2(q.x - p.x, q.z - p.z) : p.yaw; g.wait += dt; walk(g, 0, 0, dt); face(g, g.base + (q.who ? 0 : 1.1 * Math.sin(g.wait * 3.2)), dt); if (g.wait > q.t) { g.wait = 0; g.stops.shift(); } }
    }

    // ------------------------------------------------------------------ the fakes: wet, wetter, noticed
    function drying(dt) {
      job.fakes.forEach(function (f) {
        if (!f.done) return; f.group.visible = !!world.shown[f.p.room]; f.age += dt; var k = (f.age - DRY) / RUNS, was = f.k; f.wet(k); if (was === 0 && f.k > 0) { toast('The paint is running', true); hud(); }
        if (f.noticed || f.k < 0.1) return; var x = f.p.x + f.p.nx * 0.2, z = f.p.z + f.p.nz * 0.2, on = guards.some(function (g) { return sees(g.p, x, z, 6.5, 1.0) > 0; }) || crowd.people.some(function (p) { return !p.guard && !p.walk && p.leg.place.work === f.p.id && Math.abs(p.x - p.leg.place.x) + Math.abs(p.z - p.leg.place.z) < 0.8; });
        f.seen = on ? f.seen + dt : Math.max(0, f.seen - dt); if (f.seen > 1.6) alarm(f);
      });
    }
    function alarm(f) {
      f.noticed = true; wary = true; toast('A fake has been noticed!', true); WP.sound.play('found'); var x = f.p.x + f.p.nx * 1.3, z = f.p.z + f.p.nz * 1.3;
      guards.filter(function (g) { return g.mode === 'round' || g.mode === 'look'; }).sort(function (a, b) { return Math.abs(a.p.x - x) + Math.abs(a.p.z - z) - Math.abs(b.p.x - x) - Math.abs(b.p.z - z); }).slice(0, 2).forEach(function (g) { set(g, 'search'); g.stops = [{ x: x, z: z, t: 4, fake: true }]; }); hud();
    }

    // ------------------------------------------------------------------ your hands
    function target() {
      var best = null, bd = 9, R = o.room(); job.wanted.forEach(function (w) { var d = w.got || !R || R.id !== w.p.room ? 99 : within(w.p, pos); if (d < bd) { bd = d; best = w; } }); return best;
    }
    function watched(w) { return crowd.people.some(function (p) { return !p.guard && !p.walk && p.leg.place.work === w.id && Math.abs(p.x - p.leg.place.x) + Math.abs(p.z - p.leg.place.z) < 0.9; }); }
    var task = null, out = 0;
    function hands(dt) {
      var w = target(), n = got(), i, q, down = o.keys.act; task = null; job.pose = null; act = false;
      if (w) {
        task = { label: 'Swap it for your fake', k: 0 }; if (!w.prog && watched(w)) { task.label = 'Somebody is looking at it'; task.no = true; }
        else if (down) {
          if (!w.fake) { w.fake = new Fake(o.scene, w.p, 7 + Math.floor(Math.random() * 1e6)); job.fakes.push(w.fake); }
          act = true; w.prog += dt / SWAP; brush -= dt; if (brush <= 0) { brush = 0.42; WP.sound.play('brush'); } job.pose = { anim: 'reach', yaw: Math.atan2(-w.p.nx, -w.p.nz) };
        }
      }
      job.wanted.forEach(function (v) { if (v.got || !v.fake) return; if (!(act && v === w)) v.prog = Math.max(0, v.prog - dt / SWAP * 1.6); v.fake.show(v.prog); v.fake.group.visible = !!world.shown[v.p.room]; });       // let go, and it rolls back up
      if (w && w.prog >= 1) {
        w.got = w.fake.done = true; act = false; job.pose = task = null; o.keys.act = false; n++; fly(w); w.halo.visible = false; WP.sound.play('swap'); toast(n === 3 ? 'That\u2019s all three. Get out!' : 'Got it. The fake is wet: don\u2019t hang about.'); hud();
      } else if (w) task.k = w.prog;
      for (i = 0; i < OUT.length; i++) {
        q = OUT[i]; ring[i].visible = n > 0 && !!world.shown[q.room]; if (!n || (pos.x - q.x) * (pos.x - q.x) + (pos.z - q.z) * (pos.z - q.z) > 1.7) continue;
        if (n === 3) { away(); return; }
        out = down ? out + dt : 0; task = { label: 'Leave with {n} of 3', n: n, k: out / 0.9 }; if (out > 0.9) { away(); return; }
      }
    }
    // the original, rolled up, flies into your pocket
    var flying = null;
    function fly(w) { var f = w.fake, r = f.roll; r.visible = true; r.updateWorldMatrix(true, false); r.matrixWorld.decompose(r.position, r.quaternion, r.scale); f.group.remove(r); o.scene.add(r); flying = { m: r, t: 0, x: r.position.x, y: r.position.y, z: r.position.z }; }
    function flight(dt) { var f = flying, k; if (!f) return; f.t += dt / 0.5; k = Math.min(1, f.t); k = k * k * (3 - 2 * k); f.m.position.set(f.x + (pos.x - f.x) * k, f.y + (0.75 - f.y) * k + Math.sin(k * PI) * 0.25, f.z + (pos.z - f.z) * k); f.m.rotation.set(0, 0, k * 4.5); f.m.scale.setScalar(1 - k * 0.75); if (f.t >= 1) { o.scene.remove(f.m); f.m.geometry.dispose(); flying = null; } }

    // ------------------------------------------------------------------ one step
    job.step = function (dt) {
      if (dt <= 0) return; flight(dt); drying(job.state === 'on' ? dt : 0);
      if (job.state === 'on') {
        job.time += dt; blend = inCrowd(); hands(dt);
        if (job.state === 'on') { guards.forEach(function (g) { if (job.state === 'on') mind(g, dt); }); if (heat > 0 && !guards.some(function (g) { return g.mode === 'chase'; })) { heat -= dt; if (heat <= 0) { guards.forEach(function (g) { if (g.mode === 'search') set(g, 'round'); }); toast('You lost them'); } } }
        var on = guards.some(function (g) { return g.mode === 'chase'; }); crowd.gawp(on || o.speed() > 2.6 ? pos : null); WP.sound.chase(on && job.state === 'on'); halos.forEach(function (m, i) { m.material.opacity = 0.62 + 0.3 * Math.sin(job.time * 3); m.visible = !job.wanted[i].got && !!world.shown[job.wanted[i].p.room]; });
      } else if (over > 0) {
        guards.forEach(function (g) { if (g.p.ctl) walk(g, 0, 0, dt); }); if (job.by && job.state === 'caught') face(job.by, Math.atan2(pos.x - job.by.p.x, pos.z - job.by.p.z), dt);
        over -= dt; if (over <= 0) openEnd();
      }
      screen(dt);
    };
    job.faked = function (p) { return job.fakes.some(function (f) { return f.done && f.p === p; }); };

    // ------------------------------------------------------------------ on the screen
    var hudEl = $('job'), chips = [], pill = $('watch'), pillT = $('watchT'), pillW = $('watchW'), pillB = $('watchB'), doEl = $('do'), doT = $('doT'), doB = $('doB'), btn = $('doBtn'), toastEl = $('toast'), toastFor = 0, badges = [], V = new T.Vector3();
    guards.forEach(function () { var b = el('i', 'badge'); b.setAttribute('data-noi18n', ''); $('badges').appendChild(b); badges.push(b); });
    function toast(t, bad) { say(toastEl, t); toastEl.classList.toggle('bad', !!bad); toastEl.classList.add('on'); toastFor = 3.4; }
    function hud() {                                    // the list, top left: a thumbnail and a room for each work
      hudEl.hidden = job.state !== 'on'; if (hudEl.hidden) return; while (hudEl.firstChild) hudEl.removeChild(hudEl.firstChild); chips = [];
      job.wanted.forEach(function (w) {
        var c = el('div', 'chip'), pic = el('span', 'pic'), txt = el('span', 'txt'), t = el('b', '', title(w.id)), r = el('span', '', MAP.room[w.p.room].name), no = el('em', '', String(roomNo(w.p)));
        if (!w.thumb) w.thumb = thumb(w.id, 52, 52); t.setAttribute('data-noi18n', ''); pic.appendChild(w.thumb); pic.appendChild(no); pic.appendChild(el('i', 'dry')); txt.appendChild(t); txt.appendChild(r); c.appendChild(pic); c.appendChild(txt); c.classList.toggle('got', w.got); c.classList.toggle('bad', !!(w.fake && w.fake.noticed)); hudEl.appendChild(c); chips.push({ el: c, dry: pic.lastChild, at: -1 });
      });
    }
    function screen(dt) {
      var on = job.state === 'on', best = null, chase = false, hunting = false, i, g, b, x, y, z, off, cam = o.camera, W = o.view.w, H = o.view.h, a;
      if (toastFor > 0 && (toastFor -= dt) <= 0) toastEl.classList.remove('on');
      job.wanted.forEach(function (w, n) { var c = chips[n]; if (!c || !w.got || !w.fake) return; x = Math.round(clamp(1 - w.fake.age / (DRY + RUNS * 0.1), 0, 1) * 50); if (x !== c.at) { c.at = x; c.dry.style.transform = 'scaleX(' + x / 50 + ')'; c.el.classList.toggle('runs', x === 0); } });
      for (i = 0; i < guards.length; i++) {
        g = guards[i]; b = badges[i]; if (g.mode === 'chase') chase = true; if (g.mode === 'search') hunting = true; if (!best || g.sus > best.sus) best = g;
        z = on && (g.mode === 'chase' || g.sus > 0.08 || (g.mode === 'search' && g.p.shown)) || (job.state === 'caught' && g === job.by);
        if (b.__on !== z) { b.__on = z; b.classList.toggle('on', z); } if (!z) continue;
        x = g.mode === 'chase' ? '!' : '?'; if (b.__x !== x) { b.__x = x; b.textContent = x; b.classList.toggle('hot', x === '!'); }
        V.set(g.p.x, 1.95, g.p.z).applyMatrix4(cam.matrixWorldInverse); off = V.z > -0.2; V.applyMatrix4(cam.projectionMatrix); x = V.x; y = -V.y; if (off) { x = -x; y = 1; }
        off = off || Math.abs(x) > 0.94 || y < -0.9 || y > 0.9; if (off) { a = Math.max(Math.abs(x) / 0.9, Math.abs(y) / 0.62, 1e-6); x /= a; y /= a; }
        b.style.transform = 'translate(' + ((x + 1) * W / 2).toFixed(1) + 'px,' + ((y + 1) * H / 2).toFixed(1) + 'px) translate(-50%,-50%) scale(' + (0.75 + 0.35 * g.sus).toFixed(2) + ')'; if (b.__off !== off) { b.__off = off; b.classList.toggle('off', off); }
      }
      // one line at the top: only when somebody minds
      x = !on ? '' : chase ? 'Run!' : best && best.sus > 0.08 && best.sees ? 'A guard is watching you' : heat > 0 ? (blend ? 'Hidden in the crowd' : 'They are looking for you') : best && best.sus > 0.08 ? 'A guard is watching you' : '';
      z = !x ? '' : chase ? 'Get out of sight' : x === 'A guard is watching you' ? best.why : 'Stay close to the visitors';
      if (pill.__x !== x) { pill.__x = x; pill.classList.toggle('on', !!x); pill.classList.toggle('hot', chase); pill.classList.toggle('safe', x === 'Hidden in the crowd'); if (x) say(pillT, x); } if (x && z) say(pillW, z);
      if (x) { y = chase ? 1 : x === 'A guard is watching you' ? best.sus : heat / HEAT; pillB.style.transform = 'scaleX(' + y.toFixed(3) + ')'; }
      // the action: a key and a line on a computer, a round button on a phone
      var t = on ? task : null; if (!!t !== doEl.__on) { doEl.__on = !!t; doEl.classList.toggle('on', !!t); btn.classList.toggle('on', !!t); document.body.classList.toggle('doing', !!t); }
      if (t) { say(doT, t.n ? t.label.replace('{n}', t.n) : t.label); doEl.classList.toggle('no', !!t.no); btn.classList.toggle('no', !!t.no); if (btn.__n !== !!t.n) { btn.__n = !!t.n; btn.classList.toggle('leave', !!t.n); btn.setAttribute('aria-label', t.n ? 'Leave the museum' : 'Swap the picture'); } x = Math.round((t.k || 0) * 100); if (x !== doEl.__k) { doEl.__k = x; doB.style.transform = 'scaleX(' + x / 100 + ')'; btn.style.setProperty('--k', x); } }
    }

    // ---- the button on a phone
    function press(on) { return function (e) { e.preventDefault(); o.keys.act = on; if (on && btn.setPointerCapture) try { btn.setPointerCapture(e.pointerId); } catch (err) {} btn.classList.toggle('down', on); }; }
    btn.addEventListener('pointerdown', press(true)); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { btn.addEventListener(n, press(false)); }); btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // ------------------------------------------------------------------ the cards
    var card = $('jobCard'), pics = $('cardPics');
    function open() { job.card = true; card.hidden = false; document.body.classList.add('carded'); o.stop(); hudEl.hidden = true; pill.classList.remove('on'); pill.__x = ''; doEl.classList.remove('on'); btn.classList.remove('on'); doEl.__on = false; document.body.classList.remove('doing'); toastEl.classList.remove('on'); badges.forEach(function (b) { b.classList.remove('on'); b.__on = false; }); }
    function shut() { job.card = false; card.hidden = true; document.body.classList.remove('carded'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
    function fill(end) {
      while (pics.firstChild) pics.removeChild(pics.firstChild);
      job.wanted.forEach(function (w) { var f = el('figure', end ? (w.got ? 'got' : 'not') : ''), c = el('figcaption'), t = el('b', '', title(w.id)), r = el('span', '', MAP.room[w.p.room].name), pic = el('div', 'pic'); t.setAttribute('data-noi18n', ''); if (!w.big) w.big = thumb(w.id, 150, 112); pic.appendChild(w.big); pic.appendChild(el('em', '', String(roomNo(w.p)))); f.appendChild(pic); c.appendChild(t); c.appendChild(r); f.appendChild(c); pics.appendChild(f); });
    }
    function clock(t) { t = Math.floor(t); return Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + t % 60; }
    function bestTime() { var v = 0; try { v = parseFloat(localStorage.getItem('wetpaint:best')) || 0; } catch (e) {} return v > 0 && isFinite(v) ? v : 0; }
    function openList() { open(); card.className = 'list'; say($('cardT'), 'Today\u2019s shopping list'); say($('cardS'), 'You have a fake of each. The paint is still wet.'); fill(false); say($('go'), 'Start the job'); say($('other'), 'A different list'); $('go').focus({ preventScroll: true }); }
    function openEnd() {
      var n = got(), seen = job.fakes.filter(function (f) { return f.noticed; }).length, ok = job.state === 'away', all = ok && n === 3, was = bestTime(), rec = all && (!was || job.time < was); calmly();
      if (rec) try { localStorage.setItem('wetpaint:best', job.time.toFixed(1)); } catch (e) {}
      open(); card.className = ok ? 'end' : 'end bad'; say($('cardT'), !ok ? 'Caught!' : all && !seen && !wary ? 'Away clean' : 'You got away');
      say($('cardS'), !ok ? (n ? 'You had {n} of the three on you.'.replace('{n}', n) : 'You had not taken a thing yet.') : all ? (seen ? 'All three. They know by now, but you are gone.' : 'All three, and nobody noticed a thing.') : 'You left with {n} of the three.'.replace('{n}', n));
      fill(true); $('sTime').textContent = clock(job.time); $('sSeen').textContent = seen; $('sBest').textContent = rec ? clock(job.time) : was ? clock(was) : '\u2013'; $('sNew').hidden = !rec; say($('go'), 'Another job'); say($('other'), 'Same list again'); $('go').focus({ preventScroll: true });
    }
    function calmly() { guards.forEach(function (g) { g.sus = 0; if (g.mode !== 'round') set(g, 'round'); }); heat = 0; crowd.gawp(null); job.pose = null; }
    $('go').addEventListener('click', function () { WP.sound.play('tap'); if (job.state === 'list') start(); else list(); });
    $('other').addEventListener('click', function () { WP.sound.play('tap'); if (job.state === 'list') { list(); return; } list(true); start(); });
    $('browse').addEventListener('click', wander);
    var mutes = document.querySelectorAll('[data-mute]'); function muted() { Array.prototype.forEach.call(mutes, function (m) { say(m, WP.sound.mute() ? 'Sound off' : 'Sound on'); m.setAttribute('aria-pressed', WP.sound.mute() ? 'false' : 'true'); }); }
    Array.prototype.forEach.call(mutes, function (m) { m.addEventListener('click', function () { WP.sound.mute(!WP.sound.mute()); muted(); WP.sound.play('tap'); }); }); muted();
    $('newJob').addEventListener('click', function () { o.closeMap(); list(); });
    document.addEventListener('backroom:lang', function () { hud(); if (job.card) fill(card.classList.contains('end')); });

    // ------------------------------------------------------------------ on the map
    job.marks = function (g, X, Z, r) {
      if (job.state !== 'on') return; var P = MAP.PAL;
      job.wanted.forEach(function (w) { var x = X(w.p.x + w.p.nx * 0.5), y = Z(w.p.z + w.p.nz * 0.5), s = r * 1.25; g.lineWidth = r * 0.45; g.strokeStyle = P.ink; g.fillStyle = w.got ? P.paper : P.brassLight; g.beginPath(); g.rect(x - s, y - s, 2 * s, 2 * s); g.fill(); g.stroke(); if (w.got) { g.beginPath(); g.moveTo(x - s * 0.5, y); g.lineTo(x - s * 0.1, y + s * 0.45); g.lineTo(x + s * 0.55, y - s * 0.45); g.stroke(); } });
      if (got()) OUT.forEach(function (q) { var x = X(q.x), y = Z(q.z), s = r * 1.5, d = q.room === 'yard' ? -1 : 1; g.fillStyle = P.brass; g.strokeStyle = P.ink; g.lineWidth = r * 0.4; g.beginPath(); g.moveTo(x - s, y - d * s * 0.6); g.lineTo(x + s, y - d * s * 0.6); g.lineTo(x, y + d * s); g.closePath(); g.fill(); g.stroke(); });
    };
    job.start = start; job.list = list; job.wander = wander; job.guards = guards; job.OUT = OUT; job.fit = fit; job.hud = hud; job.alarm = alarm;
    job.info = function () { return { state: job.state, got: got(), heat: heat, wary: wary, blend: blend, time: job.time, act: act, task: task && task.label, guards: guards.map(function (g) { return g.mode + ':' + g.sus.toFixed(2); }) }; };
    return job;
  };
})();
