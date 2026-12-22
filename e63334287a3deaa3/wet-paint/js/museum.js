/*
 * Wet Paint: the museum page (index.html). Builds the museum (js/world.js), stands the base body in the entrance hall
 * as the player, and lets them walk every room: keys on a computer, a thumb-stick wherever a finger lands on a phone.
 * There is no game yet: no visitors, guards or goals. This is the map, to walk and judge.
 *
 * THE CAMERA looks north and down from a fixed angle and follows the player; walls south of the player sink out of
 * the way (see js/world.js). THE PLAYER is a circle on the plan's grid (WP.MAP.move), drawn as the base body with the
 * shape saved on basebody.html ('wetpaint:baseshape', read here, never written). Where furniture hides them, their
 * outline shows through it. Nothing is stored by this page.
 *
 *   WP.museum (for tests): { pos, put(x, z), keys, step(dt), look(view), world, me, renderer, scene, camera, info() }
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var T = THREE, WP = window.WP, MAP = WP.MAP, PAL = MAP.PAL, Fig = WP.Figure, BASE = WP.BASE, ART = WP.ART, L = window.BackRoomLang, PI = Math.PI;
  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }

  L.add({
    'Entrance Hall': 'Vest\u00edbulo', 'Cloakroom': 'Guardarropa', 'Caf\u00e9': 'Caf\u00e9', 'Gift Shop': 'Tienda', 'Reading Room': 'Sala de lectura',
    'Grand Gallery': 'Gran galer\u00eda', 'Portrait Gallery': 'Galer\u00eda de retratos', 'Landscape Room': 'Sala de paisajes', 'Sculpture Court': 'Patio de esculturas', 'Antiquities': 'Antig\u00fcedades',
    'Modern Wing': 'Ala moderna', 'Jewel Room': 'Sala de joyas', 'Staff Corridor': 'Pasillo del personal', 'Loading Dock': 'Muelle de carga', 'The Stores': 'El dep\u00f3sito', 'Security Office': 'Oficina de seguridad',
    'Conservation Studio': 'Taller de restauraci\u00f3n', 'Staff Room': 'Sala del personal', 'Forecourt': 'Explanada', 'Loading Yard': 'Patio de carga',
    'Room {n}': 'Sala {n}', 'Staff only': 'Solo personal', 'Outside': 'Afuera', 'Open the map': 'Abrir el mapa', 'Map of the museum': 'Mapa del museo', 'Brindle Museum': 'Museo Brindle',
    'Close': 'Cerrar', 'Map': 'Mapa', 'Behind the scenes': 'Tras bambalinas', 'Galleries': 'Salas',
    'WASD or the arrow keys to walk. Hold Shift to run. M opens the map.': 'WASD o las flechas para caminar. Mant\u00e9n May\u00fas para correr. M abre el mapa.',
    'Drag anywhere to walk. Push further to run.': 'Arrastra en cualquier parte para caminar. Empuja m\u00e1s para correr.',
    'date unknown': 'fecha desconocida', 'The base body': 'El cuerpo base', 'The tall museum models': 'Los modelos altos de museo', 'The workshop': 'El taller',
    'WET PAINT': 'PINTURA FRESCA', 'NEW WORKS': 'OBRAS NUEVAS', 'The museum, seen from above': 'El museo, visto desde arriba'
  });

  // ------------------------------------------------------------------ the scene
  var canvas = $('gl'), renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, stencil: true, powerPreference: 'high-performance' });
  renderer.outputEncoding = T.sRGBEncoding; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  var scene = new T.Scene(); scene.background = lin(PAL.grass);
  var camera = new T.PerspectiveCamera(22, 1, 2, 260), PITCH = 52 * PI / 180;
  scene.add(new T.HemisphereLight(lin('#e6ebff'), lin('#f1dcc4'), 0.56));
  var key = new T.DirectionalLight(lin('#fff3e0'), 0.6); key.position.set(-4, 10, 7); scene.add(key);
  var world = WP.world(scene);

  // ------------------------------------------------------------------ the player: the base body, in the shape saved on basebody.html
  var shape = {}, k;
  for (k in BASE.SHAPE) shape[k] = BASE.SHAPE[k];
  try {
    var saved = JSON.parse(localStorage.getItem('wetpaint:baseshape') || 'null');
    if (saved && saved.v === BASE.VERSION) for (k in BASE.SHAPE) if (typeof saved[k] === 'number' && isFinite(saved[k])) shape[k] = clamp(saved[k], BASE.RANGE[k][0], BASE.RANGE[k][1]);
  } catch (e) {}
  var me = Fig.create(BASE.base(shape), { seed: 0.31, anim: 'idle' });
  var RADIUS = clamp(shape.belly * 0.96, 0.3, 0.42), WALK = 1.5, RUN = 3.3;
  var pos = { x: 22.5, z: 31.4 }, vel = { x: 0, z: 0 }, yaw = PI, moving = 0;
  // drawn after the building, so that the outline pass below can tell what the building hides
  me.mesh.material.transparent = true; me.mesh.renderOrder = 3;
  if (me.ink) { me.ink.material.transparent = true; me.ink.renderOrder = 3; }
  var ghost = new T.SkinnedMesh(me.mesh.geometry, new T.MeshBasicMaterial({ color: lin(PAL.ink), transparent: true, opacity: 0.3, depthFunc: T.GreaterDepth, depthWrite: false,
    stencilWrite: true, stencilRef: 1, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp }));
  ghost.bind(me.skeleton, me.mesh.bindMatrix); ghost.renderOrder = 2; ghost.frustumCulled = false; me.root.add(ghost);
  var blobC = document.createElement('canvas'); blobC.width = blobC.height = 64;
  (function () { var g = blobC.getContext('2d'), gr = g.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(35,27,40,.5)'); gr.addColorStop(0.6, 'rgba(35,27,40,.28)'); gr.addColorStop(1, 'rgba(35,27,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); })();
  var blob = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: new T.CanvasTexture(blobC), transparent: true, depthWrite: false }));
  blob.rotation.x = -PI / 2; blob.scale.set(shape.belly * 3.1, shape.belly * 2.7, 1); blob.renderOrder = 1.5; scene.add(blob);
  scene.add(me.root);

  // ------------------------------------------------------------------ input
  var keys = { up: false, down: false, left: false, right: false, run: false }, stick = { on: false, id: null, ox: 0, oy: 0, x: 0, z: 0 }, mapOpen = false;
  var CODES = { KeyW: 'up', ArrowUp: 'up', KeyS: 'down', ArrowDown: 'down', KeyA: 'left', ArrowLeft: 'left', KeyD: 'right', ArrowRight: 'right', ShiftLeft: 'run', ShiftRight: 'run' };
  window.addEventListener('keydown', function (e) {
    if (e.code === 'KeyM' && !e.repeat) { showMap(!mapOpen); return; }
    if (e.code === 'Escape' && mapOpen) { showMap(false); return; }
    var c = CODES[e.code]; if (!c || mapOpen || e.metaKey || e.ctrlKey || e.altKey) return;
    keys[c] = true; if (e.code.indexOf('Arrow') === 0) e.preventDefault();
  });
  window.addEventListener('keyup', function (e) { var c = CODES[e.code]; if (c) keys[c] = false; });
  function letGo() { for (var c in keys) keys[c] = false; stick.on = false; stick.x = stick.z = 0; rest(); }
  window.addEventListener('blur', letGo);
  // a thumb-stick wherever a finger lands on the picture
  var STICK = 56;
  canvas.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'mouse' || stick.on || mapOpen) return;
    document.body.classList.add('touch');
    stick.on = true; stick.id = e.pointerId; stick.ox = e.clientX; stick.oy = e.clientY; stick.x = stick.z = 0;
    var s = $('stick'); s.style.left = e.clientX + 'px'; s.style.top = e.clientY + 'px'; s.classList.add('on'); $('nub').style.transform = 'translate(-50%,-50%)';
    try { canvas.setPointerCapture(e.pointerId); } catch (err) {}
    e.preventDefault();
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!stick.on || e.pointerId !== stick.id) return;
    var dx = e.clientX - stick.ox, dy = e.clientY - stick.oy, d = Math.sqrt(dx * dx + dy * dy), m = Math.min(1, d / STICK);
    if (d > 0) { stick.x = dx / d * m; stick.z = dy / d * m; }
    $('nub').style.transform = 'translate(calc(-50% + ' + (stick.x * STICK).toFixed(1) + 'px),calc(-50% + ' + (stick.z * STICK).toFixed(1) + 'px))';
  });
  function rest() { var s = $('stick'); s.classList.remove('on'); s.style.left = s.style.top = ''; $('nub').style.transform = ''; }       // back to its corner
  function lift(e) { if (stick.on && e.pointerId === stick.id) { stick.on = false; stick.x = stick.z = 0; rest(); } }
  canvas.addEventListener('pointerup', lift); canvas.addEventListener('pointercancel', lift);
  if (window.matchMedia && matchMedia('(hover: none) and (pointer: coarse)').matches) document.body.classList.add('touch');

  // ------------------------------------------------------------------ camera
  var view = { w: 1, h: 1, dist: 18 }, cam = { x: pos.x, z: pos.z }, free = null;
  function resize() {
    view.w = window.innerWidth; view.h = window.innerHeight; renderer.setSize(view.w, view.h, false); camera.aspect = view.w / view.h;
    var span = 9.4;                                                   // metres from the top of the screen to the bottom, measured across the view
    if (span * camera.aspect < 7.4) span = 7.4 / camera.aspect;       // an upright phone still sees 7.4 m across
    else if (view.h / span < 46) span = Math.max(6.6, view.h / 46);   // a phone on its side: the body does not shrink to a dot
    view.dist = span / (2 * Math.tan(camera.fov * PI / 360)); camera.updateProjectionMatrix(); drawMini(true);
  }
  function aim() {
    if (free) {                                                       // tests and screenshots: any spot, any height
      var d = free.span / (2 * Math.tan(camera.fov * PI / 360)), p = (free.pitch === undefined ? 52 : free.pitch) * PI / 180;
      camera.position.set(free.x, Math.sin(p) * d, free.z + Math.cos(p) * d); camera.lookAt(free.x, 0, free.z); world.setZ(free.cut === undefined ? 1e4 : free.cut); return;
    }
    camera.position.set(cam.x, 0.6 + Math.sin(PITCH) * view.dist, cam.z - 0.9 + Math.cos(PITCH) * view.dist); camera.lookAt(cam.x, 0.6, cam.z - 0.9);
    world.setZ(pos.z);
  }

  // ------------------------------------------------------------------ what the screen says
  var here = null, shownWork = null, hinted = false;
  function roomTag(R) { return !R ? '' : R.no ? L.t('Room {n}', { n: R.no }) : R.out ? L.t('Outside') : L.t('Staff only'); }
  function setRoom(R, force) {
    if (R === here && !force) return; here = R;
    $('plateNo').textContent = roomTag(R); $('roomName').textContent = R ? L.t(R.name) : '';
    $('plate').classList.toggle('staff', !!(R && R.staff)); $('plate').classList.remove('in'); void $('plate').offsetWidth; $('plate').classList.add('in');
    drawMini(true);
  }
  function setWork(p, force) {
    if (p === shownWork && !force) return; shownWork = p;
    var box = $('label'); if (!p) { box.classList.remove('on'); return; }
    var d = ART.WORKS[p.id]; $('lblTitle').textContent = L.get() === 'es' && d.es ? d.es : d.title; $('lblBy').textContent = d.by + ', ' + (d.yr ? d.yr : L.t('date unknown')); box.classList.add('on');
  }
  function nearWork() {
    var best = null, bd = 1e9, i, p, dx, dz;
    for (i = 0; i < world.pictures.length; i++) {
      p = world.pictures[i]; if (!ART.WORKS[p.id].title) continue;
      dz = pos.z - p.z; dx = Math.abs(pos.x - p.x); if (dz < 0.2 || dz > 2.3 || dx > p.w / 2 + 0.35) continue;
      if (p.room && (!here || here.id !== p.room)) continue;
      if (dx + dz * 0.3 < bd) { bd = dx + dz * 0.3; best = p; }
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
  var miniAt = { x: -99, z: -99 };
  function drawMini(force) {
    var c = $('miniC'); if (!c) return;
    if (!force && Math.abs(miniAt.x - pos.x) + Math.abs(miniAt.z - pos.z) < 0.25) return;
    miniAt.x = pos.x; miniAt.z = pos.z;
    var dpr = Math.min(window.devicePixelRatio || 1, 2), w = c.clientWidth || 132, h = c.clientHeight || 126;
    if (c.width !== Math.round(w * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    var g = c.getContext('2d'), P = plan(), s = Math.min(c.width / P.width, c.height / P.height), ox = (c.width - P.width * s) / 2, oy = (c.height - P.height * s) / 2;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high'; g.drawImage(P, ox, oy, P.width * s, P.height * s);
    if (here) { g.strokeStyle = PAL.brass; g.lineWidth = 2 * dpr; g.strokeRect(ox + (here.r[0] - MAP.x0) * PLAN_S * s, oy + (here.r[1] - MAP.z0) * PLAN_S * s, (here.r[2] - here.r[0]) * PLAN_S * s, (here.r[3] - here.r[1]) * PLAN_S * s); }
    var px = ox + (pos.x - MAP.x0) * PLAN_S * s, pz = oy + (pos.z - MAP.z0) * PLAN_S * s;
    g.fillStyle = PAL.paper; g.beginPath(); g.arc(px, pz, 4.6 * dpr, 0, 7); g.fill(); g.fillStyle = PAL.ink; g.beginPath(); g.arc(px, pz, 3.2 * dpr, 0, 7); g.fill();
  }
  function drawMap() {
    var c = $('mapC'), dpr = Math.min(window.devicePixelRatio || 1, 2), w = c.clientWidth, P = plan(), h = Math.round(w * P.height / P.width);
    c.style.height = h + 'px'; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
    var g = c.getContext('2d'), s = c.width / P.width, m = function (x) { return (x - MAP.x0) * PLAN_S * s; }, mz = function (z) { return (z - MAP.z0) * PLAN_S * s; };
    g.drawImage(P, 0, 0, c.width, c.height);
    var rad = clamp(w / 44, 8, 13) * dpr;
    MAP.ROOMS.forEach(function (R) {
      var tag = R.no ? String(R.no) : R.staff ? String.fromCharCode(64 + staffLetter(R)) : '', on = R === here; if (!tag) return;
      g.fillStyle = on ? PAL.brass : R.staff ? PAL.paper : PAL.ink; g.beginPath(); g.arc(m(R.cx), mz(R.cz), rad, 0, 7); g.fill();
      if (R.staff || on) { g.strokeStyle = PAL.ink; g.lineWidth = 1.5 * dpr; g.stroke(); }
      g.fillStyle = R.staff && !on ? PAL.ink : PAL.paper; g.font = '700 ' + Math.round(rad * 1.05) + 'px "DM Sans", system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(tag, m(R.cx), mz(R.cz) + rad * 0.06);
    });
    [[10, PAL.ink], [8.5, PAL.paper], [5, PAL.brass]].forEach(function (d) { g.fillStyle = d[1]; g.beginPath(); g.arc(m(pos.x), mz(pos.z), d[0] * dpr, 0, 7); g.fill(); });       // you are here
  }
  function staffLetter(R) { var n = 0; for (var i = 0; i < MAP.ROOMS.length; i++) { if (MAP.ROOMS[i].staff) n++; if (MAP.ROOMS[i] === R) return n; } return 0; }
  (function legend() {                                                // the two lists under the map: numbers for the public rooms, letters behind the scenes
    var pub = MAP.ROOMS.filter(function (R) { return R.no; }).sort(function (a, b) { return a.no - b.no; }), st = MAP.ROOMS.filter(function (R) { return R.staff; });
    function fill(ol, list, tag) { list.forEach(function (R, i) { var li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'); b.textContent = tag(R, i); b.setAttribute('data-noi18n', ''); s.textContent = R.name; li.dataset.room = R.id; li.appendChild(b); li.appendChild(s); ol.appendChild(li); }); }
    fill($('legPublic'), pub, function (R) { return R.no; }); fill($('legStaff'), st, function (R, i) { return String.fromCharCode(65 + i); });
  })();
  function showMap(on) {
    mapOpen = on; letGo(); $('mapview').hidden = !on; document.body.classList.toggle('mapopen', on);
    if (on) { drawMap(); Array.prototype.forEach.call(document.querySelectorAll('#mapview li'), function (li) { li.classList.toggle('here', !!here && li.dataset.room === here.id); }); $('mapClose').focus(); }
    else { last = performance.now(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
  }
  $('mini').addEventListener('click', function () { showMap(true); });
  $('mapClose').addEventListener('click', function () { showMap(false); });
  document.addEventListener('backroom:lang', function () { setRoom(here, true); setWork(shownWork, true); ART.repaint(); if (mapOpen) drawMap(); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { ART.repaint(); });

  // ------------------------------------------------------------------ one step of the world
  function step(dt) {
    var ix = (keys.right ? 1 : 0) - (keys.left ? 1 : 0), iz = (keys.down ? 1 : 0) - (keys.up ? 1 : 0), m = Math.sqrt(ix * ix + iz * iz), speed = 0;
    if (m > 0) { ix /= m; iz /= m; speed = keys.run ? RUN : WALK; }
    else if (stick.on) { m = Math.sqrt(stick.x * stick.x + stick.z * stick.z); if (m > 0.14) { ix = stick.x / m; iz = stick.z / m; speed = m > 0.86 ? RUN : WALK * clamp(m / 0.7, 0.35, 1); } }
    var kv = 1 - Math.exp(-dt * 11); vel.x += (ix * speed - vel.x) * kv; vel.z += (iz * speed - vel.z) * kv;
    var bx = pos.x, bz = pos.z; MAP.move(pos, vel.x * dt, vel.z * dt, RADIUS);
    var went = dt > 0 ? Math.sqrt((pos.x - bx) * (pos.x - bx) + (pos.z - bz) * (pos.z - bz)) / dt : 0;
    moving += (went - moving) * (1 - Math.exp(-dt * 14));
    if (!hinted && moving > 0.6) { hinted = true; document.body.classList.add('moved'); }                 // the how-to line has done its job
    if (speed > 0) { var want = Math.atan2(ix, iz), dy = want - yaw; while (dy > PI) dy -= 2 * PI; while (dy < -PI) dy += 2 * PI; yaw += dy * (1 - Math.exp(-dt * 12)); }
    if (moving < 0.2) { me.play('idle', 0.25); me.rate = 1; }
    else if (moving < (WALK + RUN) / 2) { me.play('walk', 0.2); me.rate = clamp(moving / me.walkSpeed, 0.6, 2.6); }
    else { me.play('run', 0.2); me.rate = clamp(moving / me.runSpeed, 0.7, 2); }
    me.root.position.set(pos.x, 0, pos.z); me.root.rotation.y = yaw; me.update(dt);
    blob.position.set(pos.x, 0.012, pos.z + 0.02);
    var kc = 1 - Math.exp(-dt * 6); cam.x += (pos.x - cam.x) * kc; cam.z += (pos.z - cam.z) * kc;
    setRoom(MAP.at(pos.x, pos.z)); setWork(nearWork()); drawMini(false);
  }

  var last = performance.now(), raf = 0;
  function tick(now) {
    raf = requestAnimationFrame(tick);
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    if (mapOpen) return;
    step(dt); aim(); renderer.render(scene, camera);
  }
  document.addEventListener('visibilitychange', function () {         // nothing runs while the tab is out of sight
    cancelAnimationFrame(raf); letGo();
    if (!document.hidden) { last = performance.now(); raf = requestAnimationFrame(tick); }
  });
  window.addEventListener('resize', resize);
  resize(); setRoom(MAP.at(pos.x, pos.z), true); step(0); aim(); renderer.render(scene, camera);
  raf = requestAnimationFrame(tick);

  WP.museum = { pos: pos, keys: keys, stick: stick, put: function (x, z, face) { pos.x = cam.x = x; pos.z = cam.z = z; vel.x = vel.z = 0; if (face !== undefined) yaw = face; step(0); }, step: step,
    look: function (v) { free = v || null; aim(); renderer.render(scene, camera); }, render: function () { aim(); renderer.render(scene, camera); },
    world: world, me: me, renderer: renderer, scene: scene, camera: camera, view: view, showMap: showMap,
    info: function () { return { room: here && here.id, work: shownWork && shownWork.id, moving: moving, anim: me.anim, calls: renderer.info.render.calls, tris: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures, stats: world.stats }; } };
})();
