/*
 * Wet Paint: the line-up (WP.lineup). A row of characters against the height chart (js/stage.js): look along it, pick
 * anyone for a card with every animation, turn them round. Used by the cast page (cast.html) and the saved museum
 * models (museummodels.html); the markup it fills in (#gl, #tags, #hint, #card) is in each page and the styles are in
 * wp.css.
 *
 *   WP.lineup({ cast: [descriptions for WP.Figure.create()], words(def) -> { tag, bio, walk, look, shape? }, pick(def) })
 *   words may also give name (instead of the description's own), sub (a shorter line for the row) and wear (a line for the card's #cWear)
 *   alt(def), if given, is another description to put in the same place, or null: the card's #alt button swaps them
 *   pick, if given, is what the card's #pick button does; fit is how far back the camera may stand (metres) to get
 *   everyone in: beyond that the row slides instead, starting from its left end
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {};
  WP.lineup = function (opt) {
  if (window.WP_LOCKED) return;
  var T = THREE, Fig = WP.Figure, CAST = opt.cast, L = window.BackRoomLang, PI = Math.PI;
  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }

  L.add({
    'The cast': 'El elenco', 'Back to the museum': 'Volver al museo', 'Walk the museum': 'Recorrer el museo', 'Back to the base body': 'Volver al cuerpo base', 'Pick anyone for a closer look': 'Elige a alguien para verlo de cerca', 'Swipe along the row, tap anyone for a closer look': 'Desliza la fila y toca a alguien para verlo de cerca', 'Line-up': 'La fila',
    'Height': 'Altura', 'Shape': 'Forma', 'Walk': 'Caminar', 'Gait': 'Camina', 'At a painting': 'Ante un cuadro', 'On watch': 'De guardia',
    'Visitor': 'Visitante', 'Security': 'Seguridad', 'Previous character': 'Personaje anterior', 'Next character': 'Personaje siguiente', 'Animation': 'Animación',
    'Idle': 'Quieto', 'Look': 'Mirar', 'Worn by': 'Lo lleva', 'In play': 'En el juego', 'Try it on {who}': 'Probar con {who}', 'Dress the guards in this': 'Vestir así a los guardias', 'Run': 'Correr', 'Sneak': 'Sigilo', 'Reach': 'Alcanzar', 'Kneel': 'Arrodillarse', 'Sit': 'Sentarse', 'Caught': 'Atrapado', 'Cheer': 'Festejo'
  });
  var ANIM_NAMES = { idle: 'Idle', admire: 'Look', walk: 'Walk', run: 'Run', sneak: 'Sneak', reach: 'Reach', kneel: 'Kneel', sit: 'Sit', caught: 'Caught', cheer: 'Cheer' };

  // ---------------------------------------------------------------- the room (js/stage.js)
  var canvas = $('gl'), S = WP.stage(canvas), renderer = S.renderer, scene = S.scene, camera = S.camera, bench = S.bench;

  // ---------------------------------------------------------------- the line-up
  var GAP = 0.5, x = 0;
  function body(def, i) { return Fig.create(def, { seed: (i * 0.37 + 0.11) % 1 }); }
  var figs = CAST.map(function (def, i) {
    var f = body(def, i);
    var w = def.build.round ? def.build.round.belly * 2 + 0.3 : Math.max(0.74, def.build.shape.reduce(function (m, s) { return Math.max(m, s[1]); }, 0) * 2 + 0.42);
    if (def.role === 'guard' && i && CAST[i - 1].role !== 'guard') x += GAP;
    f.x = x + w / 2; x += w; f.yaw = 0; f.yawGoal = 0;
    scene.add(f.root);
    return f;
  });
  var WIDTH = x;
  figs.forEach(function (f) { f.x -= WIDTH / 2; f.root.position.set(f.x, 0, 0); });
  var tags = figs.map(function (f) {
    var d = document.createElement('div'); d.className = 'tagn' + (f.def.role === 'guard' ? ' guard' : '');
    var b = document.createElement('b'); b.textContent = f.def.name; b.setAttribute('data-noi18n', '');
    var s = document.createElement('span'); s.setAttribute('data-noi18n', '');
    d.appendChild(b); d.appendChild(s); $('tags').appendChild(d); f.tagEl = d; f.tagName = b; f.tagSub = s;
    return d;
  });

  // ---------------------------------------------------------------- camera: the whole row, or one character
  var view = { w: 1, h: 1, portrait: false }, focus = -1, anim = 'idle', pan = 0, panGoal = 0, panMax = 0, hintNow = 'Pick anyone for a closer look';
  var cam = { x: 0, y: 1.2, z: 12, tx: 0, ty: 0.95 }, goal = { x: 0, y: 1.2, z: 12, tx: 0, ty: 0.95 };
  function hfov() { return 2 * Math.atan(Math.tan(camera.fov * PI / 360) * camera.aspect); }
  function frame() {
    var th = Math.tan(camera.fov * PI / 360), hh = Math.tan(hfov() / 2);
    if (focus < 0) {
      var fit = (WIDTH / 2 + 0.25) / hh, d = fit;
      if (fit > (opt.fit || 15.5)) d = clamp(1.45 / hh, 6.5, 13);                    // too narrow for everyone: show about three, and let the row slide
      d = Math.max(d, 2.75 / (2 * th));                                   // never closer than head-to-toe of the tallest with room for the names
      panMax = Math.max(0, WIDTH / 2 + 0.3 - d * hh); panGoal = clamp(panGoal, -panMax, panMax);
      var hint = panMax > 0.05 ? 'Swipe along the row, tap anyone for a closer look' : 'Pick anyone for a closer look';
      if (hint !== hintNow) $('hint').textContent = hintNow = hint;
      goal.z = d; goal.x = goal.tx = panGoal; goal.ty = Math.max(0.8, 2 * d * th * (opt.fit && !panMax ? 0.17 : 0.26)); goal.y = goal.ty + d * 0.012;      // feet about three quarters of the way down
    } else {
      var f = figs[focus], card = $('card').getBoundingClientRect(), need = f.height + 0.62, free, d2, vis;
      if (view.portrait) {                                                // card along the bottom: the character gets the space above it
        free = clamp(1 - card.height / view.h - 0.09, 0.3, 1); d2 = need / free / (2 * th); vis = 2 * d2 * th;
        d2 = Math.max(d2, (0.75 + f.height * 0.2) / hh);
        vis = 2 * d2 * th; goal.z = d2; goal.tx = goal.x = f.x; goal.ty = f.height * 0.5 + 0.02 - vis * (card.height / view.h) / 2 + vis * 0.03; goal.y = goal.ty + d2 * 0.03;
      } else {                                                            // card on the left: the character sits in the middle of what is left
        d2 = need / (2 * th); vis = 2 * d2 * hh; var taken = (card.right + 12) / view.w;
        d2 = Math.max(d2, 1.25 / ((1 - taken) * hh * 2)); vis = 2 * d2 * hh;
        goal.z = d2; goal.tx = goal.x = f.x - vis * taken / 2; goal.ty = f.height * 0.5 + 0.03; goal.y = goal.ty + d2 * 0.035;
      }
    }
  }
  function resize() {
    view.w = window.innerWidth; view.h = window.innerHeight; view.portrait = view.w <= 760 && view.h > view.w;
    renderer.setSize(view.w, view.h, false); camera.aspect = view.w / view.h; camera.updateProjectionMatrix(); frame(); fitTags();
  }

  // ---------------------------------------------------------------- the card
  function words(def) { return opt.words ? opt.words(def, L.get() === 'es') : L.get() === 'es' && def.es ? def.es : def; }
  function fillCard() {
    if (focus < 0) return;
    var f = figs[focus], d = f.def, w = words(d), guard = d.role === 'guard', n = Math.round(f.height * 100);
    $('card').className = guard ? 'guard' : '';
    $('cRole').textContent = guard ? 'Security' : 'Visitor';
    $('cNum').textContent = (focus + 1) + ' / ' + figs.length;
    $('cName').textContent = w.name || d.name; $('cTag').textContent = w.tag; $('cBio').textContent = w.bio;
    $('cH').textContent = L.get() === 'es' ? L.num(n / 100, { minimumFractionDigits: 2 }) + ' m' : n + ' cm';
    if ($('cShape')) $('cShape').textContent = w.shape; $('cWalk').textContent = w.walk; $('cLook').textContent = w.look;
    if ($('cWear')) { var alt = opt.alt && opt.alt(d); $('cWear').textContent = w.wear || ''; $('cWear').hidden = $('cWearT').hidden = !w.wear; $('cBy').hidden = $('cByT').hidden = !alt; if (alt) { $('cByN').textContent = d.name; $('alt').textContent = L.t('Try it on {who}').replace('{who}', alt.name); } }
    if (opt.pickText) $('pick').textContent = L.t(opt.pickText(d));
    $('cLookT').textContent = guard ? 'On watch' : 'At a painting'; $('cWalkT').textContent = L.get() === 'es' ? L.t('Gait') : 'Walk';
  }
  function fillTags() { figs.forEach(function (f) { var w = words(f.def); f.tagName.textContent = w.name || f.def.name; f.tagSub.textContent = w.sub || w.tag; }); fitTags(); }
  function fitTags() {                       // roles are shown only where none of them would run into the next
    var on = document.body.classList; on.remove('tight', 'slim', 'steps'); if (focus >= 0 || !goal.z) return;
    var per = view.w / (2 * goal.z * Math.tan(hfov() / 2));
    function touch() { return figs.some(function (f, i) { return i && (f.tagEl.offsetWidth + figs[i - 1].tagEl.offsetWidth) / 2 + 6 > (f.x - figs[i - 1].x) * per; }); }
    if (touch()) on.add('tight'); if (touch()) on.add('slim'); if (touch()) on.add('steps');                       // still too long: smaller names, and if that is not enough every other one a line lower
  }
  Fig.ANIMS.forEach(function (a) {
    var b = document.createElement('button'); b.type = 'button'; b.textContent = ANIM_NAMES[a]; b.dataset.a = a; b.setAttribute('aria-pressed', a === anim ? 'true' : 'false');
    b.addEventListener('click', function () { setAnim(a); });
    $('anims').appendChild(b);
  });
  function setAnim(a) {
    anim = a;
    Array.prototype.forEach.call($('anims').children, function (b) { b.setAttribute('aria-pressed', b.dataset.a === a ? 'true' : 'false'); });
    if (focus >= 0) figs[focus].play(a);
    placeBench();
  }
  function placeBench() {
    bench.visible = focus >= 0 && anim === 'sit';
    if (bench.visible) { var f = figs[focus]; bench.position.set(f.x, 0.225, -0.03); bench.rotation.y = 0; }
  }
  function setFocus(i) {
    if (focus >= 0 && focus !== i) { figs[focus].play('idle'); figs[focus].yawGoal = 0; }
    focus = i;
    document.body.classList.toggle('focus', i >= 0);
    $('card').hidden = i < 0;
    figs.forEach(function (f, j) { f.root.visible = i < 0 || j === i; });      // up close, the picked one has the wall to itself
    if (i >= 0) { fillCard(); figs[i].play(anim); panGoal = clamp(figs[i].x, -panMax, panMax); }
    placeBench(); frame(); fitTags();
    if (i >= 0) requestAnimationFrame(frame);            // the card's size is only known once it is drawn
  }
  // somebody else in the same place, turned the same way and doing the same thing
  function swap(i, def) {
    var old = figs[i], f = body(def, i); ['x', 'yaw', 'yawGoal', 'tagEl', 'tagName', 'tagSub'].forEach(function (k) { f[k] = old[k]; });
    f.root.position.set(f.x, 0, 0); f.root.rotation.y = f.yaw; scene.remove(old.root); scene.add(f.root); figs[i] = f; if (i === focus) f.play(anim); fillCard(); fillTags(); frame();
  }
  if ($('alt')) $('alt').addEventListener('click', function () { var d = focus >= 0 && opt.alt(figs[focus].def); if (d) swap(focus, d); });
  $('back').addEventListener('click', function () { setFocus(-1); });
  $('prev').addEventListener('click', function () { setFocus((focus + figs.length - 1) % figs.length); });
  $('next').addEventListener('click', function () { setFocus((focus + 1) % figs.length); });
  if (opt.pick) $('pick').addEventListener('click', function () { if (focus >= 0) opt.pick(figs[focus].def); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && focus >= 0) setFocus(-1);
    else if (e.key === 'ArrowRight') setFocus(focus < 0 ? 0 : (focus + 1) % figs.length);
    else if (e.key === 'ArrowLeft') setFocus(focus < 0 ? figs.length - 1 : (focus + figs.length - 1) % figs.length);
    else if (/^[0-9]$/.test(e.key) && focus >= 0) setAnim(Fig.ANIMS[(+e.key + 9) % 10]);
  });
  document.addEventListener('backroom:lang', function () { fillCard(); fillTags(); });
  fillTags();

  // ---------------------------------------------------------------- pointer: drag the row, tap a character, spin the one in focus
  var V = new T.Vector3(), ptr = null;
  function nearest(px, py) {
    var best = -1, bd = 1e9;
    figs.forEach(function (f, i) {
      V.set(f.x, f.height * 0.5, 0).project(camera); var sx = (V.x + 1) / 2 * view.w;
      V.set(f.x, f.height + 0.1, 0).project(camera); var top = (1 - V.y) / 2 * view.h;
      V.set(f.x, -0.25, 0).project(camera); var bot = (1 - V.y) / 2 * view.h;
      V.set(f.x + 0.36, 0, 0).project(camera); var half = Math.abs((V.x + 1) / 2 * view.w - sx);
      var d = Math.abs(px - sx);
      if (d < half && py > top && py < bot && d < bd) { bd = d; best = i; }
    });
    return best;
  }
  canvas.addEventListener('pointerdown', function (e) {
    ptr = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: 0, pan: panGoal, yaw: focus >= 0 ? figs[focus].yawGoal : 0 };
    try { canvas.setPointerCapture(e.pointerId); } catch (er) {}
    canvas.classList.add('drag');
  });
  canvas.addEventListener('pointermove', function (e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    var dx = e.clientX - ptr.x; ptr.moved = Math.max(ptr.moved, Math.abs(dx) + Math.abs(e.clientY - ptr.y));
    if (focus >= 0) figs[focus].yawGoal = ptr.yaw + dx * 0.012;
    else { var per = 2 * cam.z * Math.tan(hfov() / 2) / view.w; panGoal = clamp(ptr.pan - dx * per, -panMax, panMax); frame(); }
  });
  function up(e) {
    if (!ptr || e.pointerId !== ptr.id) return;
    var tap = ptr.moved < 8; ptr = null; canvas.classList.remove('drag');
    if (!tap) return;
    var hit = nearest(e.clientX, e.clientY);
    if (hit >= 0 && hit !== focus) setFocus(hit);
  }
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', function () { ptr = null; canvas.classList.remove('drag'); });
  canvas.addEventListener('wheel', function (e) {
    if (focus >= 0 || !panMax) return;
    panGoal = clamp(panGoal + (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * 0.004, -panMax, panMax); frame();
  }, { passive: true });

  // ---------------------------------------------------------------- loop
  var last = performance.now(), calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function tick(now) {
    var dt = Math.min(0.05, (now - last) / 1000); last = now;
    var k = 1 - Math.exp(-dt * (calm ? 60 : 7));
    ['x', 'y', 'z', 'tx', 'ty'].forEach(function (n) { cam[n] += (goal[n] - cam[n]) * k; });
    camera.position.set(cam.x, cam.y, cam.z); camera.lookAt(cam.tx, cam.ty, 0);
    figs.forEach(function (f, i) {
      f.yaw += (f.yawGoal - f.yaw) * (1 - Math.exp(-dt * 12)); f.root.rotation.y = f.yaw;
      if (f.root.visible) f.update(dt);
    });
    renderer.render(scene, camera);
    figs.forEach(function (f, i) {
      V.set(f.x, -0.06, 0.1).project(camera);
      f.tagEl.classList.toggle('low', i % 2 > 0); var x = (V.x + 1) / 2 * view.w, half = f.tagEl.offsetWidth / 2 + 4; if (x > 0 && x < view.w) x = clamp(x, half, view.w - half);      // whoever is in sight has their whole name in sight
      f.tagEl.style.transform = 'translate(' + x.toFixed(1) + 'px,' + ((1 - V.y) / 2 * view.h).toFixed(1) + 'px) translate(-50%,0)';
    });
    requestAnimationFrame(tick);
  }
  window.addEventListener('resize', resize); resize();
  if (opt.fit) { panGoal = -panMax; frame(); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitTags);
  ['x', 'y', 'z', 'tx', 'ty'].forEach(function (n) { cam[n] = goal[n]; });
  requestAnimationFrame(tick);

  // for tests and for the next steps of the game
  WP.viewer = { figs: figs, focus: setFocus, anim: setAnim, renderer: renderer, scene: scene, camera: camera, cam: cam, goal: goal };
  };
})();
