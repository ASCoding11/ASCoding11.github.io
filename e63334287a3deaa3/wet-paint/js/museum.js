/*
 * Wet Paint: the museum page (index.html). Builds the museum (js/world.js), stands the player in the entrance hall
 * as one of the cast (js/cast.js), and lets them walk every room. The visitors and the guards on
 * their rounds are js/crowd.js; the game played here (what to steal, who sees you, the way out) is js/heist.js.
 *
 * THE CAMERA follows the player from behind at about head height and turns wherever they look: the mouse on a computer
 * (click first: the pointer is held until Esc; dragging works where a browser will not hold it), a finger on the right
 * half of the screen on a phone, Q and E on a keyboard. Left alone, it drifts round behind the way they are walking,
 * so one hand is enough. It never leaves the building: it comes closer when a wall, a ceiling or tall furniture is in
 * the way (boom() below), and the player fades out when it is right behind them.
 * WALKING is relative to the camera: up is away from it. THE PLAYER is a circle on the plan's grid (WP.MAP.move),
 * drawn as whoever was picked on cast.html ('wetpaint:who', read here, never written; Milo until someone is), or, on the
 * guards' side, as Officer Vale in the outfit picked there: become() changes one for the other.
 * Where furniture hides them, their outline shows through it. This file stores nothing (js/heist.js keeps the best time, js/sound.js the mute button).
 *
 *   WP.museum (for tests): { pos, put(x, z, face), turn(yaw, pitch), keys, step(dt), look(view), world, me, renderer, scene, camera, info() }
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var T = THREE, WP = window.WP, MAP = WP.MAP, PAL = MAP.PAL, Fig = WP.Figure, ART = WP.ART, L = window.BackRoomLang, PI = Math.PI;
  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }

  L.add({
    'This browser can\u2019t draw the museum in 3D. Turn on hardware acceleration in its settings, or try another browser.': 'Este navegador no puede dibujar el museo en 3D. Activa la aceleraci\u00f3n por hardware en su configuraci\u00f3n o prueba con otro navegador.',
    'Entrance Hall': 'Vest\u00edbulo', 'Cloakroom': 'Guardarropa', 'Caf\u00e9': 'Caf\u00e9', 'Gift Shop': 'Tienda', 'Reading Room': 'Sala de lectura',
    'Grand Gallery': 'Gran galer\u00eda', 'Portrait Gallery': 'Galer\u00eda de retratos', 'Landscape Room': 'Sala de paisajes', 'Sculpture Court': 'Patio de esculturas', 'Antiquities': 'Antig\u00fcedades',
    'Modern Wing': 'Ala moderna', 'Jewel Room': 'Sala de joyas', 'Staff Corridor': 'Pasillo del personal', 'Loading Dock': 'Muelle de carga', 'The Stores': 'El dep\u00f3sito', 'Security Office': 'Oficina de seguridad',
    'Conservation Studio': 'Taller de restauraci\u00f3n', 'Staff Room': 'Sala del personal', 'Forecourt': 'Explanada', 'Loading Yard': 'Patio de carga',
    'Room {n}': 'Sala {n}', 'Staff only': 'Solo personal', 'Outside': 'Afuera', 'Open the map': 'Abrir el mapa', 'Map of the museum': 'Mapa del museo', 'Brindle Museum': 'Museo Brindle',
    'The picture is gone': 'Se perdi\u00f3 la imagen', 'Your device took back the graphics while the game was in the background. Reload to play again.': 'Tu dispositivo recuper\u00f3 los gr\u00e1ficos mientras el juego estaba en segundo plano. Recarga para volver a jugar.', 'Reload': 'Recargar',
    'Close': 'Cerrar', 'Map': 'Mapa', 'Behind the scenes': 'Tras bambalinas', 'Galleries': 'Salas',
    'Click, then move the mouse to look around. WASD to walk, Shift to run, M to pause: map and new game.': 'Haz clic y mueve el rat\u00f3n para mirar. WASD para caminar, May\u00fas para correr, M para la pausa: mapa y juego nuevo.', 'Map and menu': 'Mapa y men\u00fa',
    'Left thumb walks: push further to run. Right thumb looks around.': 'Pulgar izquierdo para caminar: empuja m\u00e1s para correr. Pulgar derecho para mirar.', 'EXIT': 'SALIDA',
    'date unknown': 'fecha desconocida', 'Choose who you are': 'Elige quién eres', 'The base body': 'El cuerpo base', 'The tall museum models': 'Los modelos altos de museo',
    'WET PAINT': 'PINTURA FRESCA', 'NEW WORKS': 'OBRAS NUEVAS', 'The museum': 'El museo'
  });

  // ------------------------------------------------------------------ the scene
  var canvas = $('gl'), renderer;
  try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, stencil: true, powerPreference: 'high-performance' }); }
  catch (e) {                                                         // no 3D in this browser: say so instead of an empty page
    var sorry = document.createElement('p'); sorry.id = 'no3d'; sorry.setAttribute('role', 'alert'); sorry.textContent = 'This browser can\u2019t draw the museum in 3D. Turn on hardware acceleration in its settings, or try another browser.';
    document.body.classList.add('no3d'); document.body.appendChild(sorry); return;
  }
  renderer.outputEncoding = T.sRGBEncoding; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  var phone = !!(window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches);
  if (phone) { ART.density = 180; WP.kit.detail = 1; }                // smaller pictures and fewer sides on round things
  var scene = new T.Scene(); scene.background = lin('#2b2530');
  var camera = new T.PerspectiveCamera(52, 1, 0.1, 260);
  scene.add(new T.HemisphereLight(lin('#eef0ff'), lin('#f1dcc4'), 0.62));
  var key = new T.DirectionalLight(lin('#fff3e0'), 0.56); key.position.set(-5, 10, 6); scene.add(key);
  var world = WP.world(scene);

  // ------------------------------------------------------------------ the player: whoever was chosen on cast.html
  var who = null, shape, me, ghost, wears = null;
  try { who = localStorage.getItem('wetpaint:who'); } catch (e) {}
  if (!WP.CAST.some(function (c) { return c.id === who && c.role === 'visitor'; })) who = 'milo';
  var RADIUS, HEAD, side = 'thief', as_ = null, WALK = WP.PACE, RUN = 3.63, AFTER = 3.85;      // walking, the player moves exactly like the crowd
  var pos = { x: 22.5, z: 31.2 }, vel = { x: 0, z: 0 }, yaw = PI, moving = 0;
  var blobM = new T.MeshBasicMaterial({ transparent: true, depthWrite: false }), blob = new T.Mesh(new T.PlaneGeometry(1, 1), blobM);
  function become(as, look) {                         // look: an online thief is dressed as whichever visitor the round says
    var w = as === 'guard' ? WP.guardWear() : null, id = look || who; if (me && as === side && w === wears && id === as_) return; side = as; wears = w; as_ = id; var def = w ? WP.castMember('vale', w) : WP.castMember(id); if (me) { scene.remove(me.root); me.mesh.material.dispose(); ghost.material.dispose(); }
    shape = { belly: def.build.round.belly }; RADIUS = clamp(shape.belly * 0.96, 0.3, 0.42); me = Fig.create(def, { seed: 0.31, anim: 'idle' }).own(); HEAD = me.height + 0.14;
    // drawn after the building, so that the outline pass below can tell what the building hides
    me.mesh.material.transparent = true; me.mesh.renderOrder = 3;
    ghost = new T.SkinnedMesh(me.mesh.geometry, new T.MeshBasicMaterial({ color: lin(PAL.ink), transparent: true, opacity: 0.3, depthFunc: T.GreaterDepth, depthWrite: false,
      stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp }));
    ghost.bindMode = T.DetachedBindMode; ghost.bind(me.skeleton, me.mesh.bindMatrix); ghost.renderOrder = 2; ghost.frustumCulled = false; me.root.add(ghost);
    blob.scale.set(shape.belly * 3.1, shape.belly * 2.7, 1); scene.add(me.root);
  }
  var blobC = document.createElement('canvas'); blobC.width = blobC.height = 64;
  (function () { var g = blobC.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(35,27,40,.5)'); gr.addColorStop(0.6, 'rgba(35,27,40,.28)'); gr.addColorStop(1, 'rgba(35,27,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); })();
  blobM.map = new T.CanvasTexture(blobC); blob.rotation.x = -PI / 2; blob.renderOrder = 1.5; scene.add(blob);
  become('thief');

  // ------------------------------------------------------------------ everyone else. The clock starts a little way in, so some are already walking
  function people() { return { visitors: phone ? 32 : 58, guards: 7, seed: Math.floor(Math.random() * 1e9), time: 30 }; }
  var crowd = WP.crowd(scene, world, Object.assign(people(), { phone: phone, blob: blob, wear: WP.guardWear() })), peopleReady = false;

  // ------------------------------------------------------------------ input
  var keys = { up: false, down: false, left: false, right: false, run: false, ql: false, qr: false, act: false, tap: false }, stick = { on: false, id: null, ox: 0, oy: 0, x: 0, z: 0 }, mapOpen = false;
  var CODES = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'run', ShiftRight: 'run', KeyQ: 'ql', KeyE: 'qr', KeyF: 'act', Space: 'act' }, job = null;
  window.addEventListener('keydown', function (e) {
    if ((job && job.card) || WP.easel.on) return;
    if (e.code === 'KeyM' && !e.repeat) { showMap(!mapOpen); return; }
    if (e.code === 'Escape' && mapOpen) { showMap(false); return; }
    var c = CODES[e.code]; if (!c || mapOpen || e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.code.indexOf('Arrow') === 0 || e.code === 'Space') e.preventDefault(); if (c === 'act' && e.repeat) return; keys[c] = true; if (c === 'act') keys.tap = true;
  });
  window.addEventListener('keyup', function (e) { var c = CODES[e.code]; if (c) keys[c] = false; });
  function letGo() { for (var c in keys) keys[c] = false; stick.on = false; stick.x = stick.z = 0; eye.id = null; rest(); }
  window.addEventListener('blur', letGo);
  // ---- looking round. aimYaw: the way the camera faces (like yaw: 0 is south, PI north); tilt: how far it looks down
  var aimYaw = PI, tilt = 0.17, UP = -0.5, DOWN = 1.05, lastLook = -1e9, quiet = 0, held = false, drag = null, clock = 0;
  function wrap(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function look(dx, dy, k) { aimYaw = wrap(aimYaw - dx * k); tilt = clamp(tilt + dy * k * 0.8, UP, DOWN); lastLook = clock; }
  function hold() { if (held || !canvas.requestPointerLock) return; quiet = performance.now() + 250; try { var q = canvas.requestPointerLock(); if (q && q.catch) q.catch(function () {}); } catch (e) {} }
  // the browser takes a moment to hand the mouse over: if the easel, the map or a card was opened meanwhile, give it straight back
  document.addEventListener('pointerlockchange', function () { if (document.pointerLockElement === canvas && (mapOpen || WP.easel.on || (job && job.card))) { if (mapOpen) wasHeld = true; document.exitPointerLock(); return; }
    held = document.pointerLockElement === canvas; drag = null; quiet = performance.now() + 60; document.body.classList.toggle('held', held); if (!held) letGo(); });
  document.addEventListener('mousemove', function (e) {
    if (mapOpen || document.body.classList.contains('touch') || !(held || drag)) return;
    var dx = e.movementX || 0, dy = e.movementY || 0; if ((e.timeStamp || performance.now()) < quiet || Math.abs(dx) > 300 || Math.abs(dy) > 300) return;       // browsers can report one wild jump as the pointer is taken
    look(dx, dy, held ? 0.0024 : 0.005);
  });
  window.addEventListener('mouseup', function () { drag = null; });
  window.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') document.body.classList.remove('touch'); }, true);          // a laptop with a touch screen: the mouse takes over again wherever it clicks, on a card or the map too
  canvas.addEventListener('wheel', function (e) { if (mapOpen) return; reach = clamp(reach * (e.deltaY > 0 ? 1.1 : 0.91), 1.7, 5.2); e.preventDefault(); }, { passive: false });
  // on a phone: a thumb-stick wherever a finger lands on the left half, looking round on the right half
  // Walking pace is the whole ring; running is a push well past its edge, so that nobody runs by accident: guards mind it
  var STICK = 56, RUNS_AT = 70, eye = { id: null, x: 0, y: 0 };
  canvas.addEventListener('pointerdown', function (e) {
    if (mapOpen || (job && job.card)) return;
    if (e.pointerType === 'mouse') { if (e.button === 0) { document.body.classList.remove('touch'); drag = {}; hold(); } return; }
    document.body.classList.add('touch'); e.preventDefault();
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    if (e.clientX > view.w * 0.5 || stick.on) { if (eye.id === null) { eye.id = e.pointerId; eye.x = e.clientX; eye.y = e.clientY; } return; }
    stick.on = true; stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.z = 0; stick.run = false;
    var s = $('stick'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.classList.add('on'); $('nub').style.transform = 'translate(-50%,-50%)';
  });
  canvas.addEventListener('pointermove', function (e) {
    if (e.pointerId === eye.id) { look(e.clientX - eye.x, e.clientY - eye.y, 2.7 / Math.min(700, Math.max(view.w, view.h) * 0.6)); eye.x = e.clientX; eye.y = e.clientY; return; }
    if (!stick.on || e.pointerId !== stick.id) return;
    // (a thumb that landed near the edge of the glass has less room to push that way: there the same push counts for more, up to twice as much)
    var need = RUNS_AT + 14, dx = e.clientX - stick.ox, dy = e.clientY - stick.oy; if (dx < 0) dx *= clamp(need / Math.max(1, stick.ox), 1, 2.2); dy *= clamp(need / Math.max(1, dy < 0 ? stick.oy : view.h - stick.oy), 1, 2.2);
    var d = Math.sqrt(dx * dx + dy * dy), m = Math.min(1, d / STICK);
    if (d > 0) { stick.x = dx / d * m; stick.z = dy / d * m; } stick.run = d > (stick.run ? RUNS_AT - 6 : RUNS_AT); $('nub').classList.toggle('run', stick.run);
    $('nub').style.transform = 'translate(calc(-50% + ' + (stick.x * STICK).toFixed(1) + 'px),calc(-50% + ' + (stick.z * STICK).toFixed(1) + 'px))';
  });
  function rest() { var s = $('stick'); s.classList.remove('on'); s.style.left = s.style.top = ''; $('nub').style.transform = ''; $('nub').classList.remove('run'); stick.run = false; }       // back to its corner
  function lift(e) { if (e.pointerId === eye.id) eye.id = null; if (stick.on && e.pointerId === stick.id) { stick.on = false; stick.x = stick.z = 0; rest(); } }
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  if (phone) document.body.classList.add('touch');

  // ------------------------------------------------------------------ camera
  var beside = false;                                                 // the easel is up: the player stands at the left of the picture, where it does not hide them
  var view = { w: 1, h: 1 }, reach = 3.4, far = reach, cam = { x: pos.x, z: pos.z }, free = null, tgt = new T.Vector3();
  function resize() {
    view.w = window.innerWidth; view.h = window.innerHeight; var cs = getComputedStyle(document.documentElement); view.in = Math.max(parseFloat(cs.getPropertyValue('--il')) || 0, parseFloat(cs.getPropertyValue('--ir')) || 0);      // view.in: how far a notch reaches in from either side
    renderer.setSize(view.w, view.h, false); camera.aspect = view.w / view.h;
    // 52 degrees from top to bottom; an upright phone gets more, so that it still sees 44 degrees across
    camera.fov = clamp(2 * Math.atan(Math.tan(22 * PI / 180) / camera.aspect) * 180 / PI, 52, 78);
    if (beside && view.w > 900 && view.h > 560) camera.setViewOffset(view.w, view.h, view.w * 0.32, 0, view.w, view.h); else camera.clearViewOffset(); camera.updateProjectionMatrix(); drawMini(true); if (mapOpen) drawMap();
  }
  // boom(): how far behind the head the camera can be, looking the way it looks now. A wall, floor or ceiling between it and
  // the player stops it; tall furniture only matters where the camera itself would stand (the player's outline shows through the rest)
  var GAP = 0.2, MIDDLE = 1.0;                                        // MIDDLE: halfway between belly and head, the part of the player that should always show
  function solid(x, z) { var c = MAP.cj(z) * MAP.W + MAP.ci(x); return MAP.kind[c] === 1 && !MAP.screen[c]; }                       // the free-standing screens fade out instead (behind, below)
  // behind(x, y, z): which screen is between the player and a camera there, or -1
  function behind(x, y, z) {
    return MAP.SCREENS.findIndex(function (sc) {
      var r = sc.r, lo = 0, hi = 1, k, a, d, t0, t1, s = [[cam.x, x - cam.x, r[0] - 0.25, r[2] + 0.25], [cam.z, z - cam.z, r[1] - 0.2, r[3] + 0.2]];
      for (k = 0; k < 2; k++) { a = s[k][0]; d = s[k][1]; if (Math.abs(d) < 1e-6) { if (a < s[k][2] || a > s[k][3]) return false; continue; } t0 = (s[k][2] - a) / d; t1 = (s[k][3] - a) / d; lo = Math.max(lo, Math.min(t0, t1)); hi = Math.min(hi, Math.max(t0, t1)); }
      return lo < hi && HEAD + (y - HEAD) * lo < sc.h + 0.2;
    });
  }
  function low(x, z) { var h = 99, i, j; for (j = -1; j < 2; j++) for (i = -1; i < 2; i++) h = Math.min(h, world.ceiling(x + i * GAP, z + j * GAP)); return h; }          // the ceiling there, or the wall over a doorway beside it
  function shut(x, y, z) { for (var j = -1; j < 2; j++) for (var i = -1; i < 2; i++) if (solid(x + i * GAP, z + j * GAP)) return true; return y > low(x, z) - 0.14 || y < 0.16; }       // nine points: a wall is one cell thick and four corners can straddle it
  function tall(x, y, z) { var g = 0.14, i, j; for (j = -1; j < 2; j++) for (i = -1; i < 2; i++) if (MAP.high[MAP.cj(z + j * g) * MAP.W + MAP.ci(x + i * g)] > y - 0.12) return true; return false; }
  function lone() { return side === 'guard' && job && !job.net && job.state === 'on'; }
  function boom(dx, dy, dz) {
    var d, x, y, z, wallD = reach; for (d = 0; d <= reach + 1e-6; d += 0.06) { x = cam.x + dx * d; y = HEAD + dy * d; z = cam.z + dz * d; if (shut(x, y, z)) { wallD = Math.max(0, d - 0.06); break; } }
    for (d = wallD; d > 0.24 && tall(cam.x + dx * d, HEAD + dy * d, cam.z + dz * d); d -= 0.08);
    // a guard on their own has to see who is there: the camera comes in front of a plant or a case that stands in between, unless that is right behind them
    var w = Math.max(0, d), e; if (lone()) for (e = 1.1; e < w; e += 0.08) if (tall(cam.x + dx * e, HEAD + dy * e, cam.z + dz * e)) { w = e - 0.1; break; }
    return { wall: wallD, want: w };
  }
  var thin = 1, clear = WP.Figure.clear;                                        // what stands between the camera and the player is cut away round them (js/figure.js, clear)
  function aim(dt) {
    if (free) { world.lift(-1); clear.w = 0;                                       // tests and screenshots: from anywhere to anywhere, or straight down on a stretch of floor
      if (free.from) { camera.position.set(free.from[0], free.from[1], free.from[2]); tgt.set(free.to[0], free.to[1], free.to[2]); camera.lookAt(tgt); camera.updateMatrixWorld(); world.see(free.all ? null : camera, here); }
      else { var d = free.span / (2 * Math.tan(camera.fov * PI / 360)), p = (free.pitch === undefined ? 52 : free.pitch) * PI / 180; camera.position.set(free.x, Math.sin(p) * d, free.z + Math.cos(p) * d); tgt.set(free.x, 0, free.z); camera.lookAt(tgt); world.see(null); }
      me.root.visible = !free.hide; crowd.draw(dt || 0, camera, !free.from); return;
    }
    var c = Math.cos(tilt), dx = -Math.sin(aimYaw) * c, dy = Math.sin(tilt), dz = -Math.cos(aimYaw) * c, b = boom(dx, dy, dz);
    if (dt === undefined) far = b.want; else far += (b.want - far) * (1 - Math.exp(-dt * (b.want < far ? 16 : 5)));
    far = Math.min(far, b.wall); if (far > b.want && tall(cam.x + dx * far, HEAD + dy * far, cam.z + dz * far)) far = b.want;          // easing in must never show the inside of a column
    // squeezed against a wall, it rises to look over the player's head instead of into their back
    var px = cam.x + dx * far, pz = cam.z + dz * far, squeeze = clamp((1.9 - far) / 1.4, 0, 1), up = Math.min(squeeze * 0.55, Math.max(0, low(px, pz) - 0.16 - HEAD - dy * far));
    camera.position.set(px, HEAD + dy * far + up, pz); tgt.set(cam.x - dx * 2.2, HEAD - dy * 2.2 + up - squeeze * 0.85, cam.z - dz * 2.2); camera.lookAt(tgt); camera.updateMatrixWorld();
    var a = clamp((far + up * 0.5 - 0.42) / 0.3, 0, 1), through = lone() && !(job.pose && job.pose.two) ? Math.min(job.hands ? 0.4 : 1, 0.4 + 0.6 * clamp((far - 1.1) / 0.5, 0, 1)) : 1; thin += (through - thin) * (dt === undefined ? 1 : 1 - Math.exp(-dt * 9)); a *= thin;       // and their own back and cap go see-through when they would hide somebody
    me.root.visible = a > 0.02; me.mesh.material.opacity = a; if (me.ink) me.ink.material.opacity = a; ghost.visible = a > 0.9;
    world.lift(behind(px, camera.position.y, pz), dt); world.see(camera, here); clear.set(cam.x, MIDDLE, cam.z, 1); crowd.draw(dt || 0, camera, false, cam, dt === undefined);
  }

  // ------------------------------------------------------------------ what the screen says
  var here = null, shownWork = null, shownOurs = false, hinted = false;
  function roomTag(R) { return !R ? '' : R.no ? String(R.no) : R.out ? L.t('Outside') : L.t('Staff only'); }
  function setRoom(R, force) {
    if (R === here && !force) return; here = R;
    $('plateNo').textContent = roomTag(R); $('roomName').textContent = R ? L.t(R.name) : '';
    $('plate').classList.toggle('staff', !!(R && R.staff)); $('plate').classList.remove('in'); void $('plate').offsetWidth; $('plate').classList.add('in');
    drawMini(true);
  }
  function setWork(p, force) {
    var ours = !!(p && job && job.faked(p)); if (p === shownWork && ours === shownOurs && !force) return; shownWork = p; shownOurs = ours;
    var box = $('label'); if (!p) { box.classList.remove('on'); return; }
    $('lblTitle').textContent = ART.title(p.id); $('lblBy').textContent = ours ? L.t('Yours. Still wet.') : ART.by(p.id); box.classList.add('on');
  }
  // the work the player is standing at: in front of it, close enough to read its label, and looking roughly its way
  function nearWork() {
    var best = null, bd = 1e9, i, p, rx, rz, out, side, fx = Math.sin(aimYaw), fz = Math.cos(aimYaw);
    for (i = 0; i < world.pictures.length; i++) {
      p = world.pictures[i]; if (!ART.WORKS[p.id].title || (here && here.id !== p.room)) continue;
      rx = pos.x - p.x; rz = pos.z - p.z; out = rx * p.nx + rz * p.nz; side = Math.abs(rx * p.nz - rz * p.nx);
      if (out < 0.2 || out > 2.7 || side > p.w / 2 + 0.5 || -(fx * p.nx + fz * p.nz) < 0.3) continue;
      if (side + out * 0.3 < bd) { bd = side + out * 0.3; best = p; }
    }
    return best;
  }

  // ------------------------------------------------------------------ the plan, small (top corner) and large (the map screen)
  var planC = null, PLAN_S = 24;                                      // the plan drawn once: PLAN_S px a metre (a grid cell is a whole number of px, so edges stay sharp)
  function plan() {
    if (planC) return planC;
    planC = document.createElement('canvas'); planC.width = Math.round((MAP.x1 - MAP.x0) * PLAN_S); planC.height = Math.round((MAP.z1 - MAP.z0) * PLAN_S);
    var g = planC.getContext('2d'), i, j, F = WP.world.FLOORS;
    function rect(r, c) { g.fillStyle = c; g.fillRect((r[0] - MAP.x0) * PLAN_S, (r[1] - MAP.z0) * PLAN_S, (r[2] - r[0]) * PLAN_S, (r[3] - r[1]) * PLAN_S); }
    MAP.ROOMS.forEach(function (R) { rect(R.r, F[R.floor].c); });
    MAP.DOORS.forEach(function (d) { if (d.r) rect(d.r, F[MAP.room[d.a].floor].c); });
    g.fillStyle = PAL.ink;
    for (j = 0; j < MAP.D; j++) for (i = 0; i < MAP.W; i++) if (MAP.kind[j * MAP.W + i] === 1) g.fillRect(i * MAP.CELL * PLAN_S - 1, j * MAP.CELL * PLAN_S - 1, MAP.CELL * PLAN_S + 2, MAP.CELL * PLAN_S + 2);
    return planC;
  }
  // where you are and which way you are looking: a dot with a fan of light in front of it
  function marker(g, x, y, r) {
    var a = PI / 2 - aimYaw; g.fillStyle = 'rgba(184,137,47,.5)'; g.beginPath(); g.moveTo(x, y); g.arc(x, y, r * 4.4, a - 0.5, a + 0.5); g.closePath(); g.fill();
    g.fillStyle = PAL.paper; g.beginPath(); g.arc(x, y, r * 1.5, 0, 7); g.fill(); g.fillStyle = PAL.ink; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
  }
  var miniAt = { x: -99, z: -99, a: 9 };
  function drawMini(force) {
    var c = $('miniC'); if (!c) return;
    var tip = !!(job && job.tip && job.tip.till > job.time); if (tip !== miniAt.tip) { miniAt.tip = tip; force = true; } tip = job && side === 'guard' ? job.clues.map(function (c) { return Math.round(c.p.x) + ',' + Math.round(c.p.z); }).join() : ''; if (tip !== miniAt.asks) { miniAt.asks = tip; force = true; }
    if (!force && Math.abs(miniAt.x - pos.x) + Math.abs(miniAt.z - pos.z) + Math.abs(wrap(miniAt.a - aimYaw)) * 2 < 0.25) return;
    miniAt.x = pos.x; miniAt.z = pos.z; miniAt.a = aimYaw;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = c.clientWidth || 132, h = c.clientHeight || 126;
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    var g = c.getContext('2d'), P = plan(), s = Math.min(c.width / P.width, c.height / P.height), ox = (c.width - P.width * s) / 2, oy = (c.height - P.height * s) / 2;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(P, ox, oy, P.width * s, P.height * s);
    if (here) { g.strokeStyle = PAL.brass; g.lineWidth = 2 * dpr; g.strokeRect(ox + (here.r[0] - MAP.x0) * PLAN_S * s, oy + (here.r[1] - MAP.z0) * PLAN_S * s, (here.r[2] - here.r[0]) * PLAN_S * s, (here.r[3] - here.r[1]) * PLAN_S * s); }
    var px = ox + (pos.x - MAP.x0) * PLAN_S * s, pz = oy + (pos.z - MAP.z0) * PLAN_S * s;
    if (job) job.marks(g, function (x) { return ox + (x - MAP.x0) * PLAN_S * s; }, function (z) { return oy + (z - MAP.z0) * PLAN_S * s; }, 2.9 * dpr);
    marker(g, px, pz, 3.4 * dpr);
  }
  function drawMap() {
    var c = $('mapC'), dpr = Math.min(window.devicePixelRatio || 1, 2), P = plan(), w, h; c.style.width = ''; w = c.clientWidth; if (window.innerHeight <= 520 && window.innerWidth > window.innerHeight) w = Math.min(w, Math.floor((window.innerHeight - c.getBoundingClientRect().top - $('mapview').scrollTop - 12) * P.width / P.height)); h = Math.round(w * P.height / P.width);      // held sideways: the whole plan at once, down to the way out
    c.style.width = w + 'px'; c.style.height = h + 'px'; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    var g = c.getContext('2d'), s = c.width / P.width, m = function (x) { return (x - MAP.x0) * PLAN_S * s; }, mz = function (z) { return (z - MAP.z0) * PLAN_S * s; };
    g.drawImage(P, 0, 0, c.width, c.height);
    var rad = clamp(w / 44, 8, 13) * dpr;
    MAP.ROOMS.forEach(function (R) {
      var tag = R.no ? String(R.no) : R.staff ? String.fromCharCode(64 + staffLetter(R)) : '', on = R === here; if (!tag) return;
      g.fillStyle = on ? PAL.brass : R.staff ? PAL.paper : PAL.ink; g.beginPath(); g.arc(m(R.cx), mz(R.cz), rad, 0, 7); g.fill();
      if (R.staff || on) { g.strokeStyle = PAL.ink; g.lineWidth = 1.5 * dpr; g.stroke(); }
      g.fillStyle = R.staff && !on ? PAL.ink : PAL.paper; g.font = '700 ' + Math.round(rad * 1.05) + 'px Nunito, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tag, m(R.cx), mz(R.cz) + rad * 0.06);
    });
    if (job) job.marks(g, m, mz, 6 * dpr);
    marker(g, m(pos.x), mz(pos.z), 6 * dpr);                          // you are here
  }
  function staffLetter(R) { var n = 0; for (var i = 0; i < MAP.ROOMS.length; i++) { if (MAP.ROOMS[i].staff) n++; if (MAP.ROOMS[i] === R) return n; } return 0; }
  (function legend() {                                                // the two lists under the map: numbers for the public rooms, letters behind the scenes
    var pub = MAP.ROOMS.filter(function (R) { return R.no; }).sort(function (a, b) { return a.no - b.no; }), st = MAP.ROOMS.filter(function (R) { return R.staff; });
    function fill(ol, list, tag) { list.forEach(function (R, i) { var li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = tag(R, i); b.setAttribute('data-noi18n', ''); s.textContent = R.name; li.dataset.room = R.id; li.appendChild(b); li.appendChild(s); ol.appendChild(li); }); }
    fill($('legPublic'), pub, function (R) { return R.no; }); fill($('legStaff'), st, function (R, i) { return String.fromCharCode(65 + i); });
  })();
  var wasHeld = false;
  function showMap(on) {
    var had = held; mapOpen = on; letGo(); WP.sound.pause(on); if (on && held && document.exitPointerLock) { document.exitPointerLock(); wasHeld = had; } else if (!on && wasHeld) { wasHeld = false; hold(); } $('mapview').hidden = !on; document.body.classList.toggle('mapopen', on);
    if (on) { drawMap(); Array.prototype.forEach.call(document.querySelectorAll('#mapview li'), function (li) { li.classList.toggle('here', !!here && li.dataset.room === here.id); }); $('mapClose').focus(); }
    else { if (job) job.mapShut(); last = performance.now(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  }
  $('mini').addEventListener('click', function () { showMap(true); });
  $('mapClose').addEventListener('click', function () { showMap(false); });
  document.addEventListener('backroom:lang', function () { setRoom(here, true); setWork(shownWork, true); ART.repaint(); if (mapOpen) drawMap(); });
  // signs are lettered on canvases, which do not wait for the web fonts: letter them again once both have arrived, unless they were here first (index.html)
  if (!window.WP_LETTERS && document.fonts && document.fonts.load) Promise.all([document.fonts.load('700 20px "Baloo 2"'), document.fonts.load('600 20px Nunito'), document.fonts.load('800 20px Nunito')]).then(function () { ART.repaint(); }, function () {});

  // ------------------------------------------------------------------ one step of the world
  // footsteps: yours, and those of any guard near enough to hear, from the side they are on
  var tread = { x: 0, z: 0, d: 0 };
  function feet(dt) {
    if (dt <= 0) return; var d = Math.sqrt((pos.x - tread.x) * (pos.x - tread.x) + (pos.z - tread.z) * (pos.z - tread.z)), R = MAP.at(pos.x, pos.z), run = d / dt > 2.42; tread.x = pos.x; tread.z = pos.z;
    if (d < 0.5) { tread.d += d; if (tread.d > (run ? 0.97 : 0.52)) { tread.d = 0; WP.sound.step(R && R.floor, run ? 0.8 : 0.36); } }
    crowd.people.forEach(function (p) {
      if (!p.guard || p.gone || !(p.go > 0.3)) return; var dx = p.x - pos.x, dz = p.z - pos.z, far = Math.sqrt(dx * dx + dz * dz), q; if (far > 9) return; p.tread = (p.tread || 0) + p.go * dt; if (p.tread < (p.go > 2.2 ? 0.95 : 0.55)) return;
      p.tread = 0; q = MAP.at(p.x, p.z); WP.sound.step(q && q.floor, (p.go > 2.2 ? 1 : 0.6) * (1 - far / 9), far > 0.5 ? -(dx * Math.cos(aimYaw) - dz * Math.sin(aimYaw)) / far * 0.8 : 0);
    });
  }
  // Walking on into a plinth, a pot or a stand, or into the gap between two that is too narrow, the player goes round: the shortest way, at most ROUND metres
  // of it, that gets them further on. It is looked for once and then followed to its end (`way`), or they would dither in the middle. Never along a wall, or
  // somebody who stands at a painting would drift off.
  var ROUND = 3.2, ROPE = 1.95, G = 0.2, SIDE = 14, BACK = 3, ON = 6, way = null, sulk = 0, probe = { x: 0, z: 0 };
  function stands(x, z) { return MAP.tight(x, z, RADIUS) <= 0.02; }
  function walks(x, z, tx, tz) { for (var dx = tx - x, dz = tz - z, n = Math.ceil(Math.sqrt(dx * dx + dz * dz) / 0.04) || 1, k = 1; k <= n; k++) if (!stands(x + dx * k / n, z + dz * k / n)) return false; return true; }
  // out of a wedge, sliding along what holds them: does that work, in the short steps of a fast computer and the long ones of a slow one?
  function gets(x, z, tx, tz, step) { var p = { x: x, z: z }, n, dx, dz, d; for (n = 0; n < 0.5 / step; n++) { dx = tx - p.x; dz = tz - p.z; d = Math.sqrt(dx * dx + dz * dz); if (d < 0.05) return step > 0.05 || gets(x, z, tx, tz, 0.09); MAP.move(p, dx * Math.min(1, step / d), dz * Math.min(1, step / d), RADIUS); } return false; }
  function rounded(ix, iz) {
    function ahead(d) { probe.x = pos.x; probe.z = pos.z; for (var i = 0; i < 3; i++) MAP.move(probe, ix * d / 3, iz * d / 3, RADIUS); return (probe.x - pos.x) * ix + (probe.z - pos.z) * iz; }
    if (ahead(0.18) > 0.09) return null;
    // up to the rope in front of a picture: stay. (Further off it is a bench or a table that stands before the picture)
    if (shownWork && ix * shownWork.nx + iz * shownWork.nz < -0.7 && (pos.x - shownWork.x) * shownWork.nx + (pos.z - shownWork.z) * shownWork.nz < ROPE) return null;
    var walls = 0, n, d, x, z; for (n = -1; n < 2; n++) for (d = RADIUS * 0.6; d < RADIUS + 0.4; d += 0.08) { x = pos.x + ix * d - iz * n * 0.2; z = pos.z + iz * d + ix * n * 0.2; if (MAP.blocked(x, z)) { if (MAP.kind[MAP.cj(z) * MAP.W + MAP.ci(x)] === 1) walls++; break; } }
    if (walls > 1) return null;                  // what is in the way is mostly wall
    // the floor around them in steps of G, a to the side and b on: the cheapest way over it to a spot from which it goes on
    var w = 2 * SIDE + 1, h = BACK + ON + 1, N = w * h, len = [], from = [], ok = [], done = [], a, b, c, m, q, e, best = -1;
    function at(c, o) { a = c % w - SIDE; b = (c - c % w) / w - BACK; o.x = pos.x + (iz * a + ix * b) * G; o.z = pos.z + (iz * b - ix * a) * G; return o; }
    for (c = 0; c < N; c++) { at(c, probe); ok.push(stands(probe.x, probe.z)); len.push(1e9); from.push(-1); done.push(false); }
    m = BACK * w + SIDE; ok[m] = true; len[m] = 0;
    for (;;) {
      for (c = -1, q = 0; q < N; q++) if (!done[q] && len[q] <= ROUND && (c < 0 || len[q] < len[c])) c = q;
      if (c < 0) return null;
      done[c] = true; at(c, probe); if (b >= 3 && ok[c + w] && (b + 1 >= ON || ok[c + 2 * w])) { best = c; break; }
      for (var u = -1; u < 2; u++) for (var v = -1; v < 2; v++) {
        if (!u && !v || a + u < -SIDE || a + u > SIDE || b + v < -BACK || b + v >= ON) continue; q = c + v * w + u; if (done[q] || !ok[q] || (u && v && !(ok[c + u] && ok[c + v * w]))) continue;
        e = len[c] + (u && v ? 1.414 : 1) * G; if (e >= len[q]) continue; x = probe.x; z = probe.z; if (c === m ? gets(x, z, x + (iz * u + ix * v) * G, z + (iz * v - ix * u) * G, 0.03) : stands(x + (iz * u + ix * v) * G / 2, z + (iz * v - ix * u) * G / 2)) { len[q] = e; from[q] = c; }
      }
    }
    var pts = []; for (c = best; from[c] >= 0; c = from[c]) pts.unshift(at(c, { x: 0, z: 0 })); return { pts: pts, x: ix, z: iz, left: 1e9, held: 0 };
  }
  // the direction to walk in: straight on, or along the way round
  function heading(ix, iz, dt) {
    sulk -= dt; if (way && way.x * ix + way.z * iz < 0.9) way = null; if (!way && sulk <= 0) { way = rounded(ix, iz); if (!way) sulk = 0.1; } if (!way) return null;
    var P = way.pts, q, dx, dz, d;
    while (P.length > 1 && walks(pos.x, pos.z, P[1].x, P[1].z)) P.shift();                         // the furthest one they can walk straight to
    q = P[0]; dx = q.x - pos.x; dz = q.z - pos.z; d = Math.sqrt(dx * dx + dz * dz); if (d < 0.12) { P.shift(); if (!P.length) { way = null; return null; } return heading(ix, iz, 0); }
    if (d + P.length * G < way.left - 0.02) { way.left = d + P.length * G; way.held = 0; } else if ((way.held += dt) > 0.5) { way = null; sulk = 0.6; return null; }      // somebody stands in it
    return { x: dx / d, z: dz / d };
  }
  function step(dt) {
    var ix = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), iz = (keys.down ? 1 : 0) - (keys.up ? 1 : 0), pose = job && job.pose, still = pose || (job && job.card) || mapOpen, m = still ? 0 : Math.sqrt(ix * ix + iz * iz), speed = 0, fx, fz, q, fast = job && side === 'guard' ? job.net ? job.net.RUN : AFTER : RUN;       // online, a guard is a little quicker than a thief who runs
    clock += dt; if (keys.ql || keys.qr) look((keys.qr ? 1 : 0) - (keys.ql ? 1 : 0), 0, 2.1 * dt);
    if (m > 0) { ix /= m; iz /= m; speed = keys.run ? fast : WALK; }
    else if (stick.on && !still) { m = Math.sqrt(stick.x * stick.x + stick.z * stick.z); if (m > 0.14) { ix = stick.x / m; iz = stick.z / m; speed = stick.run ? fast : WALK * clamp(m / 0.7, 0.35, 1); } }
    fx = Math.sin(aimYaw); fz = Math.cos(aimYaw); q = ix; ix = -fz * q - fx * iz; iz = fx * q - fz * iz;                                  // from the screen's directions to the museum's
    if (speed > 0) { q = heading(ix, iz, dt); if (q) { ix = q.x; iz = q.z; } } else way = null;
    var kv = 1 - Math.exp(-dt * 11); vel.x += (ix * speed - vel.x) * kv; vel.z += (iz * speed - vel.z) * kv;
    var bx = pos.x, bz = pos.z, pen = job && job.pen; MAP.move(pos, vel.x * dt, vel.z * dt, RADIUS); if (pen) { pos.x = clamp(pos.x, pen[0], pen[2]); pos.z = clamp(pos.z, pen[1], pen[3]); }
    var went = dt > 0 ? Math.sqrt((pos.x - bx) * (pos.x - bx) + (pos.z - bz) * (pos.z - bz)) / dt : 0;
    moving += (went - moving) * (1 - Math.exp(-dt * 14));
    if (!hinted && moving > 0.6) { hinted = true; document.body.classList.add('moved'); }                 // the how-to line has done its job
    if (speed > 0) { var want = Math.atan2(ix, iz), dy = want - yaw; while (dy > PI) dy -= 2 * PI; while (dy < -PI) dy += 2 * PI; yaw += dy * (1 - Math.exp(-dt * 12)); }
    // while the guard has somebody by the collar the view stays on the two of them
    var grab = lone() && keys.act && job.hands, gy; if (grab) { gy = wrap(Math.atan2(grab.x - pos.x, grab.z - pos.z) - aimYaw); if (Math.abs(gy) > 0.5) aimYaw = wrap(aimYaw + (gy - (gy > 0 ? 0.5 : -0.5)) * (1 - Math.exp(-dt * 6))); }
    if (speed > 0 && !way && !held && !grab && eye.id === null && clock - lastLook > 0.9) { var off = wrap(yaw - aimYaw); if (Math.abs(off) < 2.3) aimYaw = wrap(aimYaw + off * (1 - Math.exp(-dt * 1.1))); if (clock - lastLook > 2.5) tilt += (0.17 - tilt) * (1 - Math.exp(-dt * 0.6)); }      // drift round behind them
    if (pose && pose.yaw !== null) yaw = wrap(yaw + wrap(pose.yaw - yaw) * (1 - Math.exp(-dt * 12)));
    if (pose && (pose.anim === 'caught' || pose.two) && pose.yaw !== null) { aimYaw = wrap(aimYaw + wrap(pose.yaw + (wrap(aimYaw - pose.yaw) > 0 ? 1 : -1) * (pose.two ? 1.1 : 1.35) - aimYaw) * (1 - Math.exp(-dt * 4))); }        // round to the side, to see you both
    if (pose) { me.play(pose.anim === 'reach' && side === 'guard' ? 'arrest' : pose.anim, 0.2); me.rate = 1; }
    else if (moving < 0.2) { me.play('idle', 0.25); me.rate = 1; }
    else if (moving < (WALK + RUN) / 2) { me.play('walk', 0.2); me.rate = clamp(moving / me.walkSpeed, 0.3, 2.6); }
    else { me.play('run', 0.2); me.rate = clamp(moving / me.runSpeed, 0.6, 2); }
    me.root.position.set(pos.x, 0, pos.z); me.root.rotation.y = yaw; me.update(dt);
    if (job) { WP.gear.put(me, 'tube', job.gear.tube); WP.gear.put(me, 'pad', job.gear.pad); WP.gear.put(me, 'easel', job.gear.easel); WP.gear.follow(me); }
    blob.position.set(pos.x, 0.042, pos.z);
    var by = crowd.step(dt, pos, RADIUS, vel); if ((by.x || by.z) && !pen) MAP.move(pos, by.x, by.z, RADIUS);                  // people give way a little, and so do you
    var kc = 1 - Math.exp(-dt * 16); cam.x += (pos.x - cam.x) * kc; cam.z += (pos.z - cam.z) * kc;
    feet(dt); setRoom(MAP.at(pos.x, pos.z)); if (job) job.step(dt); setWork(job && job.near() || nearWork()); drawMini(false);
  }

  var last = performance.now(), raf = 0, frames = 0;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    // a slow computer: alone, the game simply runs slower. With friends it keeps up, in several small steps, or whoever has it would walk slower than the rest
    var live = !!(job && job.net), dt = Math.max(0, Math.min(live ? 0.3 : 0.05, (now - last) / 1000)), n = Math.max(1, Math.ceil(dt / 0.05 - 0.001)), i; last = now;
    if (mapOpen) { if (live) { for (i = 0; i < n; i++) step(dt / n); if (++frames % 20 === 0) drawMap(); } return; }                              // the map stops the game, but not one with other people in it
    for (i = 0; i < n; i++) step(dt / n); aim(Math.min(dt, 0.05)); if (!WP.easel.on || !(view.w <= 900 || view.h <= 560)) renderer.render(scene, camera);      // (on a small screen the easel covers all of it: wp.css)
    if (!peopleReady && frames % 3 === 0) peopleReady = !crowd.ready();                                          // those not met yet, a kind at a time
    if (++frames % (moving < 0.2 ? 2 : 8) === 0 && here) { var sh = world.warm(here.id); if (sh && sh.done === sh.items.length && renderer.initTexture) renderer.initTexture(sh.texture); }       // the other rooms' pictures, one at a time
  }
  // whoever comes back from a call or another app finds a round alone waiting behind the map, not guards on the move. (At the easel too: Done is still there after it.)
  function away() { if (job && !job.net && !job.card && job.state === 'on' && !mapOpen && !WP.easel.on) showMap(true); }
  // a phone may take the graphics from a page in the background, and mostly gives them back (three.js sends every picture up again). If they are not back some
  // seconds after somebody looks at the page, only a reload helps
  var goneAt = 0;
  canvas.addEventListener('webglcontextlost', function (e) { e.preventDefault(); away(); var t = 0; clearInterval(goneAt); goneAt = setInterval(function () { if (document.hidden || (t += 0.5) < 6) return; clearInterval(goneAt); $('glost').hidden = false; $('glostGo').focus(); }, 500); });
  canvas.addEventListener('webglcontextrestored', function () { clearInterval(goneAt); $('glost').hidden = true; if (mapOpen) { aim(); renderer.render(scene, camera); } });
  $('glostGo').addEventListener('click', function () { location.reload(); });
  document.addEventListener('visibilitychange', function () {         // nothing runs while the tab is out of sight
    cancelAnimationFrame(raf); letGo(); if (document.hidden) away();
    if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); }
  });
  window.addEventListener('resize', resize);
  function put(x, z, face) { pos.x = cam.x = x; pos.z = cam.z = z; vel.x = vel.z = 0; moving = 0; if (face !== undefined) { yaw = aimYaw = face; tilt = 0.17; } step(0); aim(); }
  resize(); setRoom(MAP.at(pos.x, pos.z), true); step(0); aim();
  world.ready(['hall', 'grand', 'shop', 'cloak', 'cafe']).forEach(function (t) { if (renderer.initTexture) renderer.initTexture(t); });       // the rooms next to the start are painted before the first frame, so turning round never waits
  renderer.render(scene, camera);
  raf = requestAnimationFrame(tick);

  // ------------------------------------------------------------------ the job
  job = WP.heist({ few: phone, people: function () { peopleReady = false; return people(); }, world: world, crowd: crowd, who: function () { return who; }, pos: pos, vel: vel, radius: function () { return RADIUS; }, facing: function () { return aimYaw; }, become: become, aside: function (on) { beside = on; resize(); }, keys: keys, scene: scene, camera: camera, view: view, put: put,
    speed: function () { return moving; }, room: function () { return here; }, closeMap: function () { wasHeld = false; if (mapOpen) showMap(false); },
    stop: function () { letGo(); if (held && document.exitPointerLock) document.exitPointerLock(); }, go: function () { letGo(); if (!document.body.classList.contains('touch')) hold(); } });
  job.list();

  WP.sound.music(true);
  WP.museum = { who: function () { return who; }, dressed: function () { return as_; }, pos: pos, keys: keys, stick: stick, job: job, put: put, turn: function (a, t) { if (a !== undefined) aimYaw = a; if (t !== undefined) tilt = t; aim(); }, face: function (a, t) { aimYaw = a; tilt = t; }, frame: function (dt) { step(dt); aim(dt); }, step: step,
    look: function (v) { free = v || null; aim(); renderer.render(scene, camera); }, render: function () { aim(); renderer.render(scene, camera); },
    facing: function () { return { yaw: aimYaw, tilt: tilt, far: far, held: held, reach: reach }; }, world: world, crowd: crowd, get me() { return me; }, renderer: renderer, scene: scene, camera: camera, view: view, showMap: showMap,
    info: function () { return { room: here && here.id, work: shownWork && shownWork.id, moving: moving, anim: me.anim, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, stats: world.stats, shown: Object.keys(world.shown).filter(function (k) { return world.shown[k]; }) }; } };
})();
