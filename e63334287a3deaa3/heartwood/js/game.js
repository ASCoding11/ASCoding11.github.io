/*
 * Heartwood: the page. Starts the economy (core.js) and the forest (world.js), runs the camera, your lumberjack, the
 * HUD, the dock and its panels, saving, offline earnings and the sound. The economy steps on a fixed 0.1 s clock
 * (Tycoon.stepper), so the money is the same at any frame rate; the drawing just reads it.
 *
 * Save: localStorage 'heartwood:v1' through Tycoon.store (with a ':bak' backup), every 5 s and when the page is hidden
 * or closed. Offline earnings are paid once, on load (or when the tab comes back after a minute or more): core.offline
 * moves lastSeen to now before it pays, and the save is written straight after.
 * Dev tools: ?dev=1, only on localhost / 127.0.0.1 or when a test browser drives the page (navigator.webdriver).
 * For the site's shop (built elsewhere): window.Heartwood = { core, ... } and a 'tycoon:ready' event on document once
 * the save is loaded. See the SHOP HOOKS comment in core.js.
 */
(function () {
  'use strict';
  var HW = window.HW, T = window.Tycoon, D = HW.DATA, A = HW.Audio, L = HW.LAYOUT;
  function $(id) { return document.getElementById(id); }
  function t(en, v) {
    if (window.BackRoomLang) return BackRoomLang.t(en, v);
    return v ? en.replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }) : en;
  }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  var money = T.money, fmt = T.fmt;
  function rate(n, unit) { var v = n >= 100 ? fmt(n) : n >= 10 ? n.toFixed(1) : n >= 1 ? n.toFixed(2) : n.toFixed(3); if (n < 100) v = v.replace(/\.?0+$/, ''); return v + ' ' + t(unit) + t('/s'); }
  function secs(s) { s = Math.max(0, Math.ceil(s)); if (s >= 3600) return Math.floor(s / 3600) + 'h ' + Math.floor(s % 3600 / 60) + 'm'; return Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }

  // ---------------------------------------------------------------- the economy and the save
  var core = HW.makeCore(), store = T.store('heartwood:v1', 1, HW.makeCore.migrate);
  function S() { return core.S; }
  var saved = store.load(), firstVisit = !saved, offlineResult = null;
  if (saved) core.load(saved);
  // Passes bought in the shop (tycoon-shop.js) count before the away pay, so Idle Pro and Auto-Collect apply to it.
  core.setPerks(window.TycoonShop ? TycoonShop.perksNow('heartwood') : {});
  T.sci = !!S().set.sci;
  var DEV = /[?&]dev=1\b/.test(location.search) && (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || navigator.webdriver === true);
  if (saved) offlineResult = core.offline(Date.now());
  else core.touch(Date.now());
  function save() { core.touch(Date.now()); store.save(core.save()); }
  save();

  // ---------------------------------------------------------------- renderer, world, camera
  var touchDev = window.matchMedia && matchMedia('(pointer:coarse)').matches, touchUI = false;
  if (!S().set.q) S().set.q = touchDev ? 'low' : 'medium';
  var canvas = $('view');
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: S().set.q !== 'low', powerPreference: 'high-performance' });
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  var W = HW.makeWorld(renderer, core), camera = W.camera;
  function applyQuality() {
    var q = S().set.q;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : q === 'medium' ? 1.5 : 1));
    W.setQuality(q);
    W.setRegion(S().region);
  }
  applyQuality();

  var cam = { x: 3, z: 3, yaw: 0.5, dist: 50, gx: 3, gz: 3, gyaw: 0.5, gdist: 50 };
  var BOUND = { x0: -36, x1: 36, z0: -40, z1: 28 };
  function camGoal(x, z, dist) { cam.gx = x; cam.gz = z; if (dist) cam.gdist = dist; }
  function clampCam() { cam.gx = Math.max(BOUND.x0, Math.min(BOUND.x1, cam.gx)); cam.gz = Math.max(BOUND.z0, Math.min(BOUND.z1, cam.gz)); cam.gdist = Math.max(14, Math.min(80, cam.gdist)); }
  function placeCamera(dt) {
    clampCam();
    var k = 1 - Math.exp(-dt * 8);
    cam.x += (cam.gx - cam.x) * k; cam.z += (cam.gz - cam.z) * k; cam.yaw += (cam.gyaw - cam.yaw) * k; cam.dist += (cam.gdist - cam.dist) * k;
    var aspect = camera.aspect, d = cam.dist * (aspect < 1 ? 1.25 / Math.sqrt(aspect) : 1), pitch = 0.6 + (cam.dist - 14) / 66 * 0.38;
    var gy = W.height(cam.x, cam.z);
    camera.position.set(cam.x + Math.sin(cam.yaw) * Math.cos(pitch) * d, gy + Math.sin(pitch) * d, cam.z + Math.cos(cam.yaw) * Math.cos(pitch) * d);
    camera.lookAt(cam.x, gy + 1, cam.z);
  }
  function resize() {
    var w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 44 : 34; camera.updateProjectionMatrix();
  }
  addEventListener('resize', resize); resize();
  function focusOn(what) {
    var p = what === 'sales' ? L.depot : what === 'sawmill' ? L.sawmill : what === 'factory' ? L.factory : what === 'forestry' ? L.nursery : what === 'harvest' ? { x: 0, z: -12 } : what === 'transport' ? { x: 3.5, z: 2 } : L.builds[what] || { x: 3, z: 3 };
    camGoal(p.x, p.z, Math.min(cam.gdist, 38));
  }

  // ---------------------------------------------------------------- you
  var P = { x: L.start.x, z: L.start.z, ry: Math.PI, task: null, dest: null, want: 0, hold: false, anim: 0, animDur: 0, struck: true, walkPh: 0, moving: false, autoPick: null };
  var STAND = L.stand;
  var rig = null;
  function toolKind() { return core.tool().kind; }
  function setPlayerLook() {
    var k = toolKind(), gold = core.perks.tool;
    if (k === 'rig') {
      W.player.g.visible = false;
      if (!rig || rig.userData.gold !== gold) { if (rig) W.scene.remove(rig); rig = HW.M.harvester(gold); rig.userData.gold = gold; rig.traverse(function (o) { o.userData.pick = { type: 'player' }; }); W.scene.add(rig); }
    } else {
      if (rig) { W.scene.remove(rig); rig = null; }
      W.player.g.visible = true;
      W.setTool(W.player, k === 'axe' ? 'axe' : 'saw', gold);
    }
  }
  function setTask(task) {
    P.task = task; P.want = 0;
    if (!task) { P.dest = null; return; }
    var R = S().regions[S().region];
    if (task.k === 'chop') { var s = core.spotsOf(S().region)[task.i]; P.dest = W.standPoint(W.treePos(task.i) || s, { x: P.x, z: P.z }); if (toolKind() === 'rig') P.dest = W.standPoint(W.treePos(task.i) || s, { x: P.x, z: P.z }), P.dest = { x: P.dest.x + (P.dest.x - s.x) * 1.4, z: P.dest.z + (P.dest.z - s.z) * 1.4 }; }
    else if (task.k === 'pick') { var g = W.groundLogsAt(task.gi); P.dest = { x: g.x + 0.9, z: g.z + 0.9 }; }
    else if (task.k === 'deliver') P.dest = STAND;
    else P.dest = { x: task.x, z: task.z };
  }
  function stepPlayer(dt) {
    var R = S().regions[S().region], k = toolKind(), speed = k === 'rig' ? 6.5 : 5.4, moving = false;
    if (P.task && P.dest) {
      var dx = P.dest.x - P.x, dz = P.dest.z - P.z, d = Math.hypot(dx, dz);
      if (d > 0.12) { var st = Math.min(d, speed * dt); P.x += dx / d * st; P.z += dz / d * st; P.ry = Math.atan2(dx, dz); moving = true; }
      else arrive(R);
    }
    // the chop: a wind-up, then the hit lands (core.strike), then the follow-through
    if (P.anim > 0) {
      P.anim += dt / P.animDur;
      var hitAt = k === 'axe' ? 0.72 : 0.2;
      if (!P.struck && P.anim >= hitAt) { if (S().swing > 0) P.anim = hitAt; else { P.struck = true; land(); } }
      if (P.anim >= 1) P.anim = 0;
    }
    if (P.autoPick && (P.autoPick.t -= dt) <= 0) {
      var gi = -1; R.ground.forEach(function (g, j) { if (g.i === P.autoPick.i) gi = j; });
      P.autoPick = null;
      if (gi >= 0 && core.carried() < core.carryCap() && !P.task) { setTask({ k: 'pick', gi: gi }); P.thenShowYard = S().run <= 0; }
    }
    P.moving = moving;
    // pose
    var body = rig || W.player.g;
    W.placeOn(body, P.x, P.z, P.ry);
    if (!rig) {
      if (moving) { P.walkPh += dt * 1.7; W.pose(W.player, 'walk', P.walkPh, core.carried() > 0); }
      else if (P.anim > 0 && k === 'axe') W.pose(W.player, 'chop', P.anim);
      else if (P.anim > 0 || sawing) W.pose(W.player, 'saw', performance.now() / 1000);
      else W.pose(W.player, 'stand', 0, core.carried() > 0);
      var n = Math.min(4, Math.ceil(core.carried() / 2)); W.carryLogs(W.player, n, Object.keys(S().carry)[0] || 'pine');
      var tool = W.player.tool; if (tool && tool.userData.chain) tool.userData.chain.position.z = sawing ? (performance.now() / 40) % 0.05 : 0;
    } else if (rig.userData.boom) rig.userData.boom.rotation.x = 0.15 + (P.anim > 0 || sawing ? Math.sin(performance.now() / 90) * 0.04 - 0.12 : 0);
  }
  var sawing = false;
  function arrive(R) {
    var task = P.task;
    if (task.k === 'chop') {
      var tr = R.trees[task.i], s = core.spotsOf(S().region)[task.i];
      P.ry = Math.atan2(s.x - P.x, s.z - P.z);
      if (!tr || tr.g < 1 || task.i >= core.spotCount(S().region)) { setTask(null); return; }
      if (!core.cuttable(tr)) { blockedMsg(tr); setTask(null); return; }
      if ((P.want > 0 || P.hold) && P.anim === 0 && S().swing <= core.tool().every * 0.72) { P.anim = 0.0001; P.animDur = core.tool().every; P.struck = false; }
    } else if (task.k === 'pick') {
      var got = core.pickup(task.gi); setTask(null);
      if (got > 0) { A.pick(); floatAt(P.x, 2.4, P.z, t('+{n} logs', { n: fmt(got) }), 'small'); }
      // the very first time, swing the camera round so the yard is in view
      if (got > 0 && P.thenShowYard) { P.thenShowYard = false; camGoal(P.x * 0.35 + STAND.x * 0.65 + 1, P.z * 0.35 + STAND.z * 0.65 + 3, 50); }
      else if (core.carried() >= core.carryCap()) toast(t('Your arms are full: take the logs to the yard'));
    } else if (task.k === 'deliver') {
      var n = core.deliver(); setTask(null);
      if (n > 0) { A.coin(); floatAt(STAND.x, 2.6, STAND.z, t('{n} logs for sale', { n: fmt(n) }), 'small'); }
    } else setTask(null);
  }
  function blockedMsg(tr) {
    var need = D.SPECIES[tr.s].tier - 1;
    toast(t('{tree} is too hard for your {tool}. You need the {need}.', { tree: t(D.SPECIES[tr.s].name), tool: t(core.tool().name), need: t(D.TOOLS[need].name) }));
    A.deny();
  }
  function land() {
    var task = P.task; if (!task || task.k !== 'chop') return;
    var res = core.strike(task.i);
    if (!res) return;
    if (res.blocked) { blockedMsg(S().regions[S().region].trees[task.i]); setTask(null); return; }
    P.want = Math.max(0, P.want - 1);
    var k = toolKind();
    if (k === 'axe') A.chop(0); else A.sawBite();
    W.hitTree(task.i, { x: P.x, z: P.z });
    if (res.felled) {
      var i = task.i; setTask(null); P.hold = false; P.want = 0;
      if (res.auto) { var tp = W.treePos(i) || P; W.flyLogs(tp, Math.ceil(core.sum(res.logs)), Object.keys(res.logs)[0]); }
      else P.autoPick = { i: i, t: 1.7 };
    }
  }
  // the next swing starts when the last one has finished and you still want to chop
  function wantSwing() {
    if (!P.task || P.task.k !== 'chop' || !P.dest) return;
    if (Math.hypot(P.dest.x - P.x, P.dest.z - P.z) > 0.15) return;
    if ((P.want > 0 || P.hold) && P.anim === 0 && S().swing <= core.tool().every * 0.72) { P.anim = 0.0001; P.animDur = core.tool().every; P.struck = false; }
  }
  function chopTree(i, hold) {
    var R = S().regions[S().region], tr = R.trees[i];
    if (!tr || tr.g < 1) { toast(t('That tree is still growing')); return; }
    if (!core.cuttable(tr)) { blockedMsg(tr); return; }
    if (!P.task || P.task.k !== 'chop' || P.task.i !== i) setTask({ k: 'chop', i: i });
    P.want = Math.min(2, P.want + 1); P.hold = !!hold;
  }
  function nearestTree() {
    var R = S().regions[S().region], sp = core.spotsOf(S().region), n = core.spotCount(S().region), best = -1, bd = Infinity;
    for (var i = 0; i < n; i++) { var tr = R.trees[i]; if (tr.g >= 1 && core.cuttable(tr)) { var d = Math.hypot(sp[i].x - P.x, sp[i].z - P.z); if (d < bd) { bd = d; best = i; } } }
    return best;
  }
  // Space (or the Chop button): the obvious next thing
  function doNext(hold) {
    var R = S().regions[S().region];
    if (core.carried() > 0 && (core.carried() >= core.carryCap() || !R.ground.length)) { setTask({ k: 'deliver' }); return; }
    if (R.ground.length && core.carried() < core.carryCap()) {
      var best = 0, bd = Infinity; R.ground.forEach(function (g, j) { var at = W.groundLogsAt(j), d = Math.hypot(at.x - P.x, at.z - P.z); if (d < bd) { bd = d; best = j; } });
      if (bd < 14) { setTask({ k: 'pick', gi: best }); return; }
    }
    if (P.task && P.task.k === 'chop') { P.want = Math.min(2, P.want + 1); P.hold = hold; return; }
    var i = nearestTree(); if (i >= 0) chopTree(i, hold);
  }

  // ---------------------------------------------------------------- input: pointer (mouse and touch), keys
  var ptrs = new Map(), mode = '', downAt = null, anchor = null, pinch = null, holdTree = -1, plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), ray = new THREE.Raycaster();
  function ndc(x, y) { var r = canvas.getBoundingClientRect(); return { x: (x - r.left) / r.width * 2 - 1, y: -((y - r.top) / r.height) * 2 + 1 }; }
  function groundAt(x, y) { var n = ndc(x, y), v = new THREE.Vector3(); ray.setFromCamera(new THREE.Vector2(n.x, n.y), camera); return ray.ray.intersectPlane(plane, v) ? v : null; }
  function setTouch() { if (touchUI) return; touchUI = true; document.body.classList.add('touch'); }
  if (touchDev) setTouch();
  addEventListener('touchstart', setTouch, { passive: true });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  canvas.addEventListener('pointerdown', function (e) {
    A.init(); canvas.setPointerCapture && canvas.setPointerCapture(e.pointerId);
    ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY });
    if (ptrs.size === 2) {
      var a = Array.from(ptrs.values()); holdTree = -1; P.hold = false;
      pinch = { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), ang: Math.atan2(a[1].y - a[0].y, a[1].x - a[0].x), dist: cam.gdist, yaw: cam.gyaw, mx: (a[0].x + a[1].x) / 2, my: (a[0].y + a[1].y) / 2 };
      anchor = groundAt(pinch.mx, pinch.my); mode = 'pinch'; return;
    }
    if (ptrs.size > 2) return;
    if (e.button === 2 || e.button === 1) { mode = 'rotate'; return; }
    mode = 'maybe'; downAt = { x: e.clientX, y: e.clientY, t: performance.now() };
    var n = ndc(e.clientX, e.clientY), hit = W.pick(n.x, n.y);
    downAt.hit = hit;
    if (hit && hit.type === 'tree' && playing()) { holdTree = hit.i; chopTree(hit.i, true); }
  });
  canvas.addEventListener('pointermove', function (e) {
    var p = ptrs.get(e.pointerId);
    if (!p) { hover(e); return; }
    var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (mode === 'pinch' && ptrs.size >= 2) {
      var a = Array.from(ptrs.values()), d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), ang = Math.atan2(a[1].y - a[0].y, a[1].x - a[0].x);
      cam.gdist = pinch.dist * pinch.d / Math.max(20, d); cam.gyaw = pinch.yaw + (ang - pinch.ang);
      return;
    }
    if (mode === 'rotate') { cam.gyaw -= dx * 0.008; return; }
    if (mode === 'maybe' && Math.hypot(e.clientX - p.x0, e.clientY - p.y0) > (e.pointerType === 'touch' ? 12 : 6)) {
      mode = 'pan'; anchor = groundAt(e.clientX, e.clientY);
      if (holdTree >= 0) { holdTree = -1; P.hold = false; P.want = Math.min(P.want, 1); }
    }
    if (mode === 'pan' && anchor) {
      var now = groundAt(e.clientX, e.clientY);
      if (now) { cam.gx -= now.x - anchor.x; cam.gz -= now.z - anchor.z; cam.x -= now.x - anchor.x; cam.z -= now.z - anchor.z; placeCamera(0); }
    }
  });
  function endPtr(e) {
    var had = ptrs.has(e.pointerId); ptrs.delete(e.pointerId);
    if (!had) return;
    if (mode === 'maybe' && downAt) tap(downAt.hit);
    if (ptrs.size === 0) { mode = ''; holdTree = -1; P.hold = false; }
    else if (mode === 'pinch' && ptrs.size === 1) { mode = ''; }
  }
  canvas.addEventListener('pointerup', endPtr);
  canvas.addEventListener('pointercancel', endPtr);
  canvas.addEventListener('wheel', function (e) { e.preventDefault(); cam.gdist *= Math.exp(e.deltaY * 0.0012); }, { passive: false });
  var hoverT = 0, lastHover = null;
  function hover(e) {
    if (e.pointerType !== 'mouse') return;
    var now = performance.now(); if (now - hoverT < 90) return; hoverT = now;
    var n = ndc(e.clientX, e.clientY), hit = W.pick(n.x, n.y), sel = $('sel');
    lastHover = hit;
    var label = hit ? hoverLabel(hit) : '';
    canvas.classList.toggle('point', !!label);
    if (label) { sel.hidden = false; sel.textContent = label; sel.style.left = e.clientX + 'px'; sel.style.top = (e.clientY - 14) + 'px'; } else sel.hidden = true;
  }
  canvas.addEventListener('pointerleave', function () { $('sel').hidden = true; });
  function hoverLabel(h) {
    var R = S().regions[S().region];
    if (h.type === 'tree') { var tr = R.trees[h.i], sp = D.SPECIES[tr.s]; if (tr.g < 1) return t('{tree} sapling: {p}% grown', { tree: t(sp.name), p: Math.floor(tr.g * 100) }); return (tr.rare ? rareTree(tr.rare, tr.s) : t(sp.name)) + (core.cuttable(tr) ? ' · ' + t('click to chop') : ' · ' + t('needs the {tool}', { tool: t(D.TOOLS[sp.tier - 1].name) })); }
    if (h.type === 'logs') return t('{n} logs · click to pick up', { n: fmt(core.sum(R.ground[h.gi].logs)) });
    if (h.type === 'dept') return deptName(h.d) + (h.d === 'sales' && core.carried() > 0 ? ' · ' + t('click to sell your logs') : '');
    if (h.type === 'build') return t(core.buildDef(h.b).name);
    if (h.type === 'worker') return t('Lumberjack') + ' ' + (h.i + 1);
    if (h.type === 'veh') return stageName('transport');
    if (h.type === 'pile') return t('Forest pile: {n} logs', { n: fmt(core.sum(R.pile)) });
    if (h.type === 'cabin') return t('Your cabin');
    if (h.type === 'player') return t('You');
    return '';
  }
  function tap(hit) {
    if (!playing() || !hit) return;
    var R = S().regions[S().region];
    if (hit.type === 'tree') return;   // handled on press
    if (hit.type === 'logs') { if (core.carried() >= core.carryCap()) { toast(t('Your arms are full: take the logs to the yard')); return; } setTask({ k: 'pick', gi: hit.gi }); W.mark(W.groundLogsAt(hit.gi).x, W.groundLogsAt(hit.gi).z, 1.2); return; }
    if (hit.type === 'dept' && hit.d === 'sales' && core.carried() > 0) { setTask({ k: 'deliver' }); return; }
    if (hit.type === 'dept') { openPanel(hit.d); return; }
    if (hit.type === 'build') { openPanel('builds'); return; }
    if (hit.type === 'worker') { openPanel('harvest'); return; }
    if (hit.type === 'veh') { openPanel('transport'); return; }
    if (hit.type === 'pile') { openPanel(R.lv.transport ? 'transport' : 'harvest'); return; }
    if (hit.type === 'cabin') { openPanel('tools'); return; }
    // a tap on the ground right next to the stand counts as the stand, so a near miss still sells the logs
    if (hit.type === 'ground' && hit.point && core.carried() > 0 && (Math.hypot(hit.point.x - STAND.x, hit.point.z - STAND.z) < 3.2 || Math.hypot(hit.point.x - L.sales.x, hit.point.z - L.sales.z) < 3.2)) { setTask({ k: 'deliver' }); return; }
    if (hit.type === 'ground' && hit.point) { setTask({ k: 'go', x: hit.point.x, z: hit.point.z }); W.mark(hit.point.x, hit.point.z, 0.6); }
  }
  var keys = new Set();
  addEventListener('keydown', function (e) {
    if (e.target && /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
    if (window.TycoonShop && TycoonShop.isOpen && TycoonShop.isOpen()) return;   // the shop panel has the keys
    A.init();
    var k = e.key.toLowerCase();
    if (k === 'escape') { if (!$('settings').hidden) closeSettings(); else if (panel) closePanel(); return; }
    if (!playing()) return;
    if (k === ' ') { e.preventDefault(); if (!e.repeat) doNext(true); else P.hold = true; return; }
    if (/^[1-7]$/.test(k)) { var d = DOCK[+k - 1]; if (d) togglePanel(d.id); return; }
    if (k === 'h') { camGoal(P.x, P.z); return; }
    if (k === '=' || k === '+') cam.gdist /= 1.15; if (k === '-') cam.gdist *= 1.15;
    keys.add(k);
  });
  addEventListener('keyup', function (e) { var k = e.key.toLowerCase(); keys.delete(k); if (k === ' ') P.hold = false; });
  addEventListener('blur', function () { keys.clear(); P.hold = false; holdTree = -1; });
  function stepKeys(dt) {
    var mx = 0, mz = 0, sp = cam.gdist * 0.9 * dt;
    if (keys.has('w') || keys.has('arrowup')) mz -= 1; if (keys.has('s') || keys.has('arrowdown')) mz += 1;
    if (keys.has('a') || keys.has('arrowleft')) mx -= 1; if (keys.has('d') || keys.has('arrowright')) mx += 1;
    if (mx || mz) { var c = Math.cos(cam.gyaw), s = Math.sin(cam.gyaw); cam.gx += (mx * c + mz * s) * sp; cam.gz += (-mx * s + mz * c) * sp; }
    if (keys.has('q')) cam.gyaw += dt * 1.6; if (keys.has('e')) cam.gyaw -= dt * 1.6;
  }
  // touch buttons
  function holdBtn(el, down, up) {
    el.addEventListener('pointerdown', function (e) { e.preventDefault(); A.init(); el.setPointerCapture && el.setPointerCapture(e.pointerId); down(); });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { el.addEventListener(n, function () { if (up) up(); }); });
  }
  var spin = 0, zoomV = 0;
  holdBtn($('tRotL'), function () { spin = 1; }, function () { spin = 0; });
  holdBtn($('tRotR'), function () { spin = -1; }, function () { spin = 0; });
  holdBtn($('tZin'), function () { zoomV = -1; }, function () { zoomV = 0; });
  holdBtn($('tZout'), function () { zoomV = 1; }, function () { zoomV = 0; });
  holdBtn($('tHome'), function () { camGoal(P.x, P.z, 40); });
  holdBtn($('tChop'), function () { if (playing()) doNext(true); }, function () { P.hold = false; });

  // ---------------------------------------------------------------- names
  function deptName(d) { return t(core.deptDef(d).name); }
  function stageName(d, lv) {
    var st = D.STAGES[d], L0 = lv == null ? S().regions[S().region].lv[d] : lv, name = '';
    if (!st) return deptName(d);
    for (var i = 0; i < st.length; i++) if (L0 >= st[i][0]) name = st[i][1];
    return t(name || st[0][1]);
  }
  function rareName(id) { return D.RARE.filter(function (r) { return r.id === id; })[0].name; }
  // "Golden-bark Birch" in English, "Abedul (corteza dorada)" in Spanish
  function rareTree(r, s) { var a = t(rareName(r)), b = t(D.SPECIES[s].name); return BackRoomLangGet() === 'es' ? b + ' (' + a.toLowerCase() + ')' : a + ' ' + b; }
  function regionName(id) { return t(core.regionDef(id).name); }

  // ---------------------------------------------------------------- HUD bits: toasts, floating text, hint
  function toast(html, cls) {
    var el = document.createElement('div'); el.className = 'toast' + (cls ? ' ' + cls : ''); el.innerHTML = html;
    var box = $('toasts'); box.appendChild(el);
    while (box.children.length > 3) box.removeChild(box.firstChild);
    setTimeout(function () { el.classList.add('out'); setTimeout(function () { el.remove(); }, 450); }, cls === 'gold' ? 4200 : 3000);
  }
  var floats = [];
  function floatAt(x, y, z, text, cls) {
    var el = document.createElement('div'); el.className = 'float' + (cls ? ' ' + cls : ''); el.textContent = text; $('floats').appendChild(el);
    floats.push({ el: el, x: x, y: y, z: z, t: 0 });
  }
  function stepFloats(dt) {
    var w = innerWidth, h = innerHeight;
    for (var i = floats.length - 1; i >= 0; i--) {
      var f = floats[i]; f.t += dt;
      if (f.t > 1.3) { f.el.remove(); floats.splice(i, 1); continue; }
      var p = W.toScreen(f.x, W.height(f.x, f.z) + f.y, f.z, w, h);
      f.el.style.left = p.x + 'px'; f.el.style.top = p.y + 'px'; f.el.style.display = p.on ? '' : 'none';
    }
  }

  // ---------------------------------------------------------------- the dock and its panels
  var ICON = {
    harvest: '<path d="M14 4l6 6-3 3-6-6z"/><path d="M12 9L3 18l3 3 9-9"/>',
    transport: '<path d="M2 15V7h11v8M13 10h4l3 3v2h-7"/><circle cx="6" cy="17" r="2"/><circle cx="16" cy="17" r="2"/>',
    sales: '<circle cx="12" cy="12" r="8"/><path d="M14.5 9.5c-.5-1-1.5-1.5-2.5-1.5-1.5 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1 2-2.5 2c-1 0-2-.5-2.5-1.5M12 6.5v11"/>',
    sawmill: '<circle cx="12" cy="12" r="6"/><path d="M12 4v2M12 18v2M4 12h2M18 12h2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4"/><circle cx="12" cy="12" r="1.5"/>',
    factory: '<path d="M6 20V10h12v10M5 10h14M8 10V6h8v4M6 15h12"/>',
    forestry: '<path d="M12 21v-8"/><path d="M12 13c-4 0-6-3-6-7 4 0 6 3 6 7zM12 13c4 0 6-3 6-7-4 0-6 3-6 7z"/>',
    tools: '<path d="M15 4a5 5 0 00-6 6L3 16l3 3 6-6a5 5 0 006-6l-3 3-3-3z"/>',
    builds: '<path d="M4 20h16M6 20V10l6-5 6 5v10"/><path d="M10 20v-5h4v5"/>',
    contracts: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5M9 12h7M9 16h7"/>',
    journal: '<path d="M4 5c3-1 6-1 8 1v14c-2-2-5-2-8-1zM20 5c-3-1-6-1-8 1v14c2-2 5-2 8-1z"/>',
    stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    legacy: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
    map: '<path d="M3 6l6-3 6 3 6-3v15l-6 3-6-3-6 3z"/><path d="M9 3v15M15 6v15"/>'
  };
  var DOCK = [
    { id: 'harvest', name: 'Lumberjacks' }, { id: 'transport', name: 'Haulage' }, { id: 'sales', name: 'Lumber yard' }, { id: 'sawmill', name: 'Sawmill' },
    { id: 'factory', name: 'Workshop' }, { id: 'forestry', name: 'Forestry' },
    { id: 'tools', name: 'Tools', sep: true }, { id: 'builds', name: 'Builds' }, { id: 'contracts', name: 'Contracts' }, { id: 'journal', name: 'Journal' },
    { id: 'stats', name: 'Stats' }, { id: 'legacy', name: 'Legacy' }, { id: 'map', name: 'Map' }
  ];
  var dockEls = {};
  function buildDock() {
    var nav = $('dock'); nav.innerHTML = '';
    DOCK.forEach(function (d) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'dk' + (d.sep ? ' sep' : ''); b.dataset.p = d.id; b.setAttribute('data-no-ad-refresh', '');
      b.innerHTML = '<span class="dot" hidden></span><span class="lv" data-noi18n></span><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ICON[d.id] + '</svg><span class="nm">' + esc(t(d.name)) + '</span>';
      b.addEventListener('click', function () { A.init(); A.ui(); togglePanel(d.id); });
      nav.appendChild(b); dockEls[d.id] = b;
    });
  }
  buildDock();
  function syncDock() {
    var rid = S().region, R = S().regions[rid], bn = core.bottleneck(rid), cash = S().cash;
    DOCK.forEach(function (d) {
      var el = dockEls[d.id], dot = el.firstChild, lv = el.children[1], cls = '';
      el.classList.toggle('on', panel === d.id);
      if (R.lv[d.id] != null) {
        var locked = core.locked(rid, d.id), q = locked ? null : core.quote(rid, d.id, 1);
        lv.textContent = R.lv[d.id] ? R.lv[d.id] : '';
        el.classList.toggle('locked', !!locked);
        if (bn === d.id && (R.lv.harvest || d.id === 'harvest')) cls = '';
        else if (q && q.cost <= cash) cls = 'buy';
        else cls = 'none';
        if (bn === d.id) cls = '';
      } else if (d.id === 'tools') { var nt = S().tool + 1; cls = nt < D.TOOLS.length && core.toolCost(nt) <= cash ? 'buy' : 'none'; }
      else if (d.id === 'builds') { cls = core.builds(rid).some(function (b) { return !R.builds[b.id] && !core.buildNeed(rid, b.id) && core.buildCost(rid, b.id) <= cash; }) ? 'buy' : 'none'; }
      else if (d.id === 'legacy') { cls = core.canLegacy() ? 'go' : 'none'; }
      else if (d.id === 'map') { cls = D.REGIONS.some(function (r) { return !S().regions[r.id] && !core.regionNeed(r.id) && core.regionCost(r.id) <= cash; }) ? 'go' : 'none'; }
      else cls = 'none';
      dot.hidden = cls === 'none'; dot.className = 'dot' + (cls ? ' ' + cls : '');
    });
  }

  var panel = null, pMode = {}, liveFns = {}, panelKey = '', pressInPanel = false, buyMode = 1;
  function togglePanel(id) { if (panel === id) closePanel(); else openPanel(id); }
  function openPanel(id) { panel = id; panelKey = ''; $('panel').hidden = false; document.body.classList.add('panel'); renderPanel(true); syncDock(); }
  function closePanel() { panel = null; $('panel').hidden = true; document.body.classList.remove('panel'); syncDock(); }
  $('pClose').addEventListener('click', closePanel);
  $('pBody').addEventListener('pointerdown', function () { pressInPanel = true; });
  addEventListener('pointerup', function () { setTimeout(function () { pressInPanel = false; }, 0); });
  // a live number: re-read every quarter second without rebuilding the panel
  function live(fn) { var id = 'l' + Object.keys(liveFns).length; liveFns[id] = fn; return '<span data-live="' + id + '">' + esc(fn()) + '</span>'; }
  function liveBar(fn, cls) { var id = 'b' + Object.keys(liveFns).length; liveFns[id] = fn; return '<div class="bar ' + (cls || '') + '"><i data-bar="' + id + '" style="width:' + Math.round(Math.min(1, fn()) * 100) + '%"></i></div>'; }
  function renderPanel(force) {
    if (!panel) return;
    var out = PANELS[panel] ? PANELS[panel]() : null; if (!out) return;
    if (!force && out.key === panelKey) { updateLive(); return; }
    if (!force && pressInPanel) return;
    panelKey = out.key;
    liveFns = {};
    var html = out.html();   // builds liveFns
    $('pTitle').innerHTML = esc(out.title) + (out.sub ? '<small>' + esc(out.sub) + '</small>' : '');
    var body = $('pBody'), top = body.scrollTop; body.innerHTML = html; body.scrollTop = top;
  }
  function updateLive() {
    var body = $('pBody');
    body.querySelectorAll('[data-live]').forEach(function (el) { var f = liveFns[el.dataset.live]; if (f) { var v = f(); if (el.textContent !== v) el.textContent = v; } });
    body.querySelectorAll('[data-bar]').forEach(function (el) { var f = liveFns[el.dataset.bar]; if (f) el.style.width = Math.round(Math.max(0, Math.min(1, f())) * 100) + '%'; });
    body.querySelectorAll('[data-cd]').forEach(function (el) { var p = el.dataset.cd.split(':'), a = p[0] === 'acct' ? S().acct : (S().regions[S().region].ab[p[1]] || { cd: 0, on: 0 }), tot = p[0] === 'acct' ? D.ACCOUNTANT.cd : D.MANAGERS[p[1]].cd; el.style.strokeDashoffset = (125.6 * (a.cd / tot)).toFixed(1); });
  }
  // every button in a panel says what it does in data-act
  $('pBody').addEventListener('click', function (e) {
    var b = e.target.closest('[data-act]'); if (!b || b.disabled) return;
    A.init();
    var a = b.dataset.act, arg = b.dataset.arg, rid = S().region, ok = false;
    if (a === 'mode') { buyMode = arg === 'next' || arg === 'max' ? arg : +arg; A.ui(); }
    else if (a === 'buy') { ok = core.buy(rid, arg, buyMode); if (!ok) A.deny(); }
    else if (a === 'hire') { ok = core.hire(rid, arg); if (ok) A.buy(); else A.deny(); }
    else if (a === 'ability') { ok = core.useAbility(rid, arg); if (!ok) A.deny(); }
    else if (a === 'acct') { ok = core.hireAccountant(); if (ok) A.buy(); else A.deny(); }
    else if (a === 'build') { ok = core.build(rid, arg); if (!ok) A.deny(); }
    else if (a === 'tool') { ok = core.buyTool(); if (!ok) A.deny(); }
    else if (a === 'show') { focusOn(arg); if (innerWidth < 760) closePanel(); }
    else if (a === 'open') openPanel(arg);
    else if (a === 'auto') { core.setAuto(rid, arg === '1'); }
    else if (a === 'swap') { ok = core.swapContract(+arg); if (!ok) A.deny(); else A.ui(); }
    else if (a === 'region') { ok = core.openRegion(arg); if (ok) { gotoRegion(arg); A.milestone(); } else A.deny(); }
    else if (a === 'goto') { gotoRegion(arg); }
    else if (a === 'lup') { ok = core.buyLegacy(arg); if (ok) A.buy(); else A.deny(); }
    else if (a === 'legacy') { if (legacyArmed) { legacyArmed = false; var g = core.legacy(); if (g) { afterReset(); toast(t('A new start, with <b>{n} Legacy points</b> to spend', { n: g }), 'gold'); } } else { legacyArmed = true; setTimeout(function () { legacyArmed = false; panelKey = ''; }, 6000); } }
    else if (a === 'tab') { pMode[panel] = arg; }
    panelKey = ''; renderPanel(true); syncDock();
  });
  $('pBody').addEventListener('input', function (e) {
    var el = e.target; if (!el.dataset.split) return;
    core.setSplit(S().region, el.dataset.split, +el.value / 100);
    var out = el.parentNode.querySelector('[data-pct]'); if (out) out.textContent = el.value + '%';
  });
  var legacyArmed = false;

  // department panels
  function potAt(d, extra) { var R = S().regions[S().region], was = R.lv[d]; R.lv[d] = was + extra; var p = core.potential(R, S().region); R.lv[d] = was; return p; }
  var UNIT = { forestry: 'logs', harvest: 'logs', transport: 'logs', sawmill: 'logs', factory: 'planks', sales: 'loads' };
  function capOf(d, p) { return d === 'factory' ? p.factory * 2 : p[d]; }
  function deptPanel(d) {
    var rid = S().region, R = S().regions[rid], def = core.deptDef(d), lv = R.lv[d], locked = core.locked(rid, d), q = locked ? { n: 0, cost: Infinity } : core.quote(rid, d, buyMode);
    var can = q.n > 0 && q.cost <= S().cash, mgr = D.MANAGERS[d], ab = R.ab[d] || { on: 0, cd: 0 }, bn = core.bottleneck(rid);
    var key = [d, rid, lv, locked, buyMode, can, q.n, !!R.mgr[d], ab.cd > 0, ab.on > 0, R.auto, bn === d, R.mgr[d] ? 1 : core.mgrCost(rid, d) <= S().cash, BackRoomLangGet(), S().tool].join('|');
    return {
      title: deptName(d), sub: lv ? stageName(d) + ' · ' + t('level {n}', { n: lv }) : t('Not started'), key: key,
      html: function () {
        var h = '<p>' + esc(t(def.what)) + '</p>';
        if (locked) h += '<div class="box hot">' + esc(t('Locked: {why}', { why: t(locked) })) + '</div>';
        var p = function () { return core.potential(R, rid); };
        // what it is doing now
        h += '<div class="box"><div class="kv">';
        if (d === 'harvest') {
          h += '<span>' + t('Lumberjacks') + '</span><span>' + live(function () { return fmt(core.crewSize(R)); }) + '</span>';
          h += '<span>' + t('Felling power') + '</span><span>' + live(function () { return fmt(core.crewDps(R)) + ' ' + t('hits/s each'); }) + '</span>';
          h += '<span>' + t('Forest pile') + '</span><span>' + live(function () { return fmt(core.sum(R.pile)) + ' / ' + fmt(core.caps(R).pile); }) + '</span>';
        } else if (d === 'transport') {
          h += '<span>' + t('Vehicles') + '</span><span>' + live(function () { return core.vehCount(R) + ' × ' + stageName('transport'); }) + '</span>';
          h += '<span>' + t('Each load') + '</span><span>' + live(function () { return fmt(core.vehCap(R)) + ' ' + t('logs'); }) + '</span>';
          h += '<span>' + t('Trip') + '</span><span>' + live(function () { return fmt(core.tripTime(rid)) + ' s'; }) + '</span>';
        } else if (d === 'sales') {
          h += '<span>' + t('In the yard') + '</span><span>' + live(function () { return fmt(core.units(R.depot)) + ' / ' + fmt(core.caps(R).depot); }) + '</span>';
          h += '<span>' + t('Price boost') + '</span><span>' + live(function () { return '×' + fmt(core.priceMult(R)); }) + '</span>';
        } else if (d === 'sawmill') {
          h += '<span>' + t('Logs waiting') + '</span><span>' + live(function () { return fmt(core.sum(R.yard)); }) + '</span>';
        } else if (d === 'factory') {
          h += '<span>' + t('Planks waiting') + '</span><span>' + live(function () { return fmt(core.sum(R.bin)); }) + '</span>';
        } else if (d === 'forestry') {
          h += '<span>' + t('Tree spots') + '</span><span>' + live(function () { return core.spotCount(rid) + ' / ' + core.spotsOf(rid).length; }) + '</span>';
          h += '<span>' + t('Regrowth') + '</span><span>' + live(function () { return '×' + fmt(core.forestry(R).growth); }) + '</span>';
          h += '<span>' + t('Logs per tree') + '</span><span>' + live(function () { return '×' + fmt(core.forestry(R).yieldM); }) + '</span>';
        }
        h += '<span>' + t('Can handle') + '</span><span>' + live(function () { return rate(capOf(d, p()), UNIT[d]); }) + '</span>';
        h += '<span>' + t('Doing now') + '</span><span>' + live(function () { var a = core.actual(rid, d); return rate(d === 'factory' ? a * 2 : a, UNIT[d]); }) + '</span>';
        h += '</div>' + liveBar(function () { var c = capOf(d, p()); return c > 0 ? (d === 'factory' ? core.actual(rid, d) * 2 : core.actual(rid, d)) / c : 0; }) + '</div>';
        if (lv && bn === d) h += '<div class="box hot"><b>' + esc(t('This is the bottleneck.')) + '</b> ' + esc(t('The whole camp moves at its pace: upgrade it first.')) + '</div>';
        else if (lv && bn) h += '<p class="note">' + esc(t('Holding the camp back now:')) + ' <button class="btn sm" data-act="open" data-arg="' + bn + '">' + esc(deptName(bn)) + '</button></p>';
        // routing for the mill and workshop
        if ((d === 'sawmill' || d === 'factory') && lv) {
          h += '<div class="sec">' + esc(t('Routing')) + '</div><div class="modes"><button data-act="auto" data-arg="1" class="' + (R.auto ? 'on' : '') + '">' + esc(t('Automatic')) + '</button><button data-act="auto" data-arg="0" class="' + (R.auto ? '' : 'on') + '">' + esc(t('Fixed share')) + '</button></div>';
          if (R.auto) h += '<p class="note">' + esc(d === 'sawmill' ? t('The haulers keep about 20 seconds of sawing waiting at the mill and take the rest to the yard as logs.') : t('The mill keeps the workshop stocked and sends the other planks to the yard.')) + '</p>';
          else { var key2 = d === 'sawmill' ? 'split' : 'fsplit', v = Math.round(R[key2] * 100); h += '<p class="note">' + esc(d === 'sawmill' ? t('Share of the logs sent to the mill:') : t('Share of the planks sent to the workshop:')) + ' <b data-pct>' + v + '%</b></p><input type="range" min="0" max="100" step="5" value="' + v + '" data-split="' + key2 + '">'; }
        }
        // buying
        if (!locked) {
          h += '<div class="sec">' + esc(t('Upgrade')) + '</div><div class="modes">' + [1, 10, 25, 100, 'next', 'max'].map(function (m) { return '<button data-act="mode" data-arg="' + m + '" class="' + (buyMode === m ? 'on' : '') + '">' + (typeof m === 'number' ? '×' + m : esc(t(m === 'next' ? 'Next' : 'Max'))) + '</button>'; }).join('') + '</div>';
          var after = q.n > 0 ? capOf(d, potAt(d, q.n)) : 0, before = capOf(d, p());
          h += '<button class="btn buy wide" data-act="buy" data-arg="' + d + '"' + (can ? '' : ' disabled') + '>' + (lv ? esc(t('Level {a} → {b}', { a: lv, b: lv + q.n })) : esc(t('Start the {d}', { d: deptName(d) }))) + '<small>' + (q.n > 0 ? money(q.cost) : '—') + (q.n > 0 && after > before * 1.001 ? ' · ' + esc(rate(before, UNIT[d])) + ' → ' + esc(rate(after, UNIT[d])) : '') + '</small></button>';
          if (!can && q.n > 0) h += '<p class="note">' + esc(t('You have {c}: {need} more to go.', { c: money(S().cash), need: money(q.cost - S().cash) })) + '</p>';
          // milestones
          var nx = T.next(lv, D.MILESTONES);
          h += '<div class="sec">' + esc(t('Milestones: each doubles the speed')) + '</div><div class="ms">' + D.MILESTONES.map(function (m) { return '<span class="' + (lv >= m ? 'done' : m === nx ? 'next' : '') + '">' + m + '</span>'; }).join('') + '</div>';
          var extra = { harvest: t('One more lumberjack every 5 levels (up to 10).'), transport: t('Another vehicle at 25, 100 and 400. Bigger vehicles at 10, 25, 50, 100 and 200.'), forestry: t('More tree spots at 10, 25, 50 and 100.'), sales: t('A bigger yard at 10, 25, 50 and 100.'), sawmill: t('A second saw line at 25, an automated mill at 100.'), factory: t('A furniture factory at 25.') }[d];
          if (extra) h += '<p class="note">' + esc(extra) + '</p>';
        }
        // manager
        if (mgr) {
          h += '<div class="sec">' + esc(t('Manager')) + '</div><div class="box"><div class="mgr"><div class="face">' + (R.mgr[d] ? '★' : '?') + '</div><div><b>' + esc(t(mgr.name)) + '</b><div class="note">' + esc(t('Keeps this department working while you are away, +10% always, and: {a} for {s} s.', { a: t(mgr.ability), s: mgr.dur })) + '</div></div>';
          if (R.mgr[d]) h += '<div class="cd"><svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="20" fill="none" stroke="rgba(46,36,22,.15)" stroke-width="4"/><circle data-cd="m:' + d + '" cx="23" cy="23" r="20" fill="none" stroke="#3f6b52" stroke-width="4" stroke-dasharray="125.6" style="stroke-dashoffset:' + (125.6 * ab.cd / mgr.cd).toFixed(1) + '"/></svg><button data-act="ability" data-arg="' + d + '"' + (ab.cd > 0 ? ' disabled' : '') + '>' + (ab.on > 0 ? live(function () { return Math.ceil(R.ab[d].on) + 's'; }) : ab.cd > 0 ? live(function () { return secs(R.ab[d].cd); }) : esc(t('Go'))) + '</button></div>';
          else h += '<button class="btn sm buy" data-act="hire" data-arg="' + d + '"' + (lv && core.mgrCost(rid, d) <= S().cash ? '' : ' disabled') + '>' + esc(t('Hire')) + '<br>' + money(core.mgrCost(rid, d)) + '</button>';
          h += '</div>' + (!lv ? '<p class="note">' + esc(t('Start the department to hire its manager.')) + '</p>' : '') + '</div>';
        }
        h += '<div class="row" style="margin-top:8px"><button class="btn sm" data-act="show" data-arg="' + d + '">' + esc(t('Show me')) + '</button></div>';
        return h;
      }
    };
  }
  function BackRoomLangGet() { return window.BackRoomLang ? BackRoomLang.get() : 'en'; }
  var PANELS = {
    harvest: function () { return deptPanel('harvest'); }, transport: function () { return deptPanel('transport'); }, sales: function () { return deptPanel('sales'); },
    sawmill: function () { return deptPanel('sawmill'); }, factory: function () { return deptPanel('factory'); }, forestry: function () { return deptPanel('forestry'); },
    tools: function () {
      var i = S().tool, nt = i + 1 < D.TOOLS.length ? i + 1 : -1, c = nt >= 0 ? core.toolCost(nt) : 0, can = nt >= 0 && c <= S().cash;
      return { title: t('Tools'), sub: t(core.tool().name), key: ['tools', i, can, BackRoomLangGet(), core.perks.tool].join('|'), html: function () {
        var h = '<p>' + esc(t('Your own tool. Your lumberjacks get the same kit, so a better tool speeds up the whole crew too.')) + '</p>';
        if (core.perks.tool) h += '<div class="box"><b>' + esc(t('Golden axe')) + '</b> · ' + esc(t('your own hits do double damage')) + '</div>';
        if (nt >= 0) {
          var n = D.TOOLS[nt];
          h += '<button class="btn buy wide" data-act="tool"' + (can ? '' : ' disabled') + '>' + esc(t('Buy the {tool}', { tool: t(n.name) })) + '<small>' + money(c) + ' · ' + esc(t('{d} damage every {s} s', { d: fmt(n.dmg), s: n.every })) + '</small></button>';
        } else h += '<div class="box">' + esc(t('You have the best tool there is.')) + '</div>';
        h += '<div class="sec">' + esc(t('Every tool')) + '</div><div class="list">';
        D.TOOLS.forEach(function (tl, k) {
          var cuts = Object.keys(D.SPECIES).filter(function (s) { return D.SPECIES[s].tier === k + 1; }).map(function (s) { return t(D.SPECIES[s].name); });
          h += '<div class="it"><b>' + (k <= i ? '✓ ' : '') + esc(t(tl.name)) + '</b><span class="note">' + (k ? money(core.toolCost(k)) : '') + '</span><small>' + esc(t('{d} damage every {s} s', { d: fmt(tl.dmg), s: tl.every })) + (cuts.length ? ' · ' + esc(t('can cut {list}', { list: cuts.join(', ') })) : '') + '</small></div>';
        });
        return h + '</div><p class="note">' + esc(t('You carry up to {n} logs at a time; each new tool adds 2.', { n: core.carryCap() })) + '</p>';
      } };
    },
    builds: function () {
      var rid = S().region, R = S().regions[rid], cash = S().cash, list = core.builds(rid);
      var key = ['builds', rid, list.map(function (b) { return (R.builds[b.id] ? 1 : 0) + (core.buildNeed(rid, b.id) ? 'n' : '') + (core.buildCost(rid, b.id) <= cash ? 'c' : ''); }).join(''), S().acct.hired, S().acct.cd > 0, S().acct.on > 0, D.ACCOUNTANT.cost <= cash, BackRoomLangGet()].join('|');
      return { title: t('Builds'), sub: regionName(rid), key: key, html: function () {
        var h = '<p>' + esc(t('One-off buildings for this forest. Each one does one thing for good.')) + '</p><div class="list">';
        list.forEach(function (b) {
          var have = R.builds[b.id], need = core.buildNeed(rid, b.id), c = core.buildCost(rid, b.id);
          h += '<div class="it"><b>' + (have ? '✓ ' : '') + esc(t(b.name)) + '</b>' + (have ? '<span class="tick">✓</span>' : '<button class="btn sm buy" data-act="build" data-arg="' + b.id + '"' + (!need && c <= cash ? '' : ' disabled') + '>' + money(c) + '</button>') + '<small>' + esc(t(b.fx)) + (need && !have ? ' · <span class="warn">' + esc(t(need)) + '</span>' : '') + '</small></div>';
        });
        h += '</div><div class="sec">' + esc(t('Company')) + '</div><div class="box"><div class="mgr"><div class="face">' + (S().acct.hired ? '★' : '?') + '</div><div><b>' + esc(t(D.ACCOUNTANT.name)) + '</b><div class="note">' + esc(t('{a} for {s} s, in every forest.', { a: t(D.ACCOUNTANT.ability), s: D.ACCOUNTANT.dur })) + '</div></div>';
        if (S().acct.hired) h += '<div class="cd"><svg viewBox="0 0 46 46"><circle cx="23" cy="23" r="20" fill="none" stroke="rgba(46,36,22,.15)" stroke-width="4"/><circle data-cd="acct" cx="23" cy="23" r="20" fill="none" stroke="#3f6b52" stroke-width="4" stroke-dasharray="125.6"/></svg><button data-act="ability" data-arg="acct"' + (S().acct.cd > 0 ? ' disabled' : '') + '>' + (S().acct.on > 0 ? live(function () { return Math.ceil(S().acct.on) + 's'; }) : S().acct.cd > 0 ? live(function () { return secs(S().acct.cd); }) : esc(t('Go'))) + '</button></div>';
        else h += '<button class="btn sm buy" data-act="acct"' + (D.ACCOUNTANT.cost <= cash ? '' : ' disabled') + '>' + esc(t('Hire')) + '<br>' + money(D.ACCOUNTANT.cost) + '</button>';
        return h + '</div></div>';
      } };
    },
    contracts: function () {
      var cs = S().contracts, wait = Math.max(0, (S().swapAt || 0) - S().playTime);
      return { title: t('Contracts'), sub: t('{n} finished', { n: S().stats.contracts }), key: ['c', cs.map(function (c) { return c.client + c.need + c.kind + c.sp; }).join(), wait > 0, BackRoomLangGet()].join('|'), html: function () {
        var h = '<p>' + esc(t('Customers who want a batch of one thing. Everything your yard sells counts toward them, and each one pays a bonus when it is done.')) + '</p>';
        cs.forEach(function (c, i) {
          var what = c.kind === 'logs' ? t('{sp} logs', { sp: t(D.SPECIES[c.sp].name) }) : c.kind === 'planks' ? t('{sp} planks', { sp: t(D.SPECIES[c.sp].name) }) : t(D.SPECIES[c.sp].product) + ' (' + t(D.SPECIES[c.sp].name) + ')';
          h += '<div class="box"><div class="row" style="justify-content:space-between"><b>' + esc(c.client) + '</b><span class="good">' + money(c.reward) + '</span></div><div class="note">' + esc(t('Sell {n} {what} in {r}', { n: fmt(c.need), what: what, r: regionName(c.region) })) + '</div>' + liveBar(function () { return c.got / c.need; }, 'gold') + '<div class="row" style="justify-content:space-between"><span class="note">' + live(function () { return fmt(c.got) + ' / ' + fmt(c.need); }) + '</span><button class="btn sm" data-act="swap" data-arg="' + i + '"' + (wait > 0 ? ' disabled' : '') + '>' + esc(t('Swap')) + '</button></div></div>';
        });
        if (wait > 0) h += '<p class="note">' + esc(t('You can swap a contract again in')) + ' ' + live(function () { return secs(Math.max(0, (S().swapAt || 0) - S().playTime)); }) + '</p>';
        return h;
      } };
    },
    journal: function () {
      var tab = pMode.journal || 'trees';
      return { title: t('Journal'), sub: t('{a} of {b} found', { a: core.journalCount(), b: core.journalTotal() }), key: ['j', tab, core.journalCount(), Object.keys(S().ach).length, BackRoomLangGet()].join('|'), html: function () {
        var h = '<div class="modes"><button data-act="tab" data-arg="trees" class="' + (tab === 'trees' ? 'on' : '') + '">' + esc(t('Trees')) + '</button><button data-act="tab" data-arg="ach" class="' + (tab === 'ach' ? 'on' : '') + '">' + esc(t('Achievements')) + ' (' + Object.keys(S().ach).length + '/' + core.ACH.length + ')</button></div>';
        if (tab === 'trees') {
          h += '<p>' + esc(t('Every tree that grows back has a chance to be rare. Odds, for each regrown tree:')) + '</p><div class="kv">';
          D.RARE.forEach(function (r) { h += '<span>' + esc(t(r.name)) + '</span><span>' + esc(t('1 in {n} · pays {m}× its logs when felled', { n: r.odds, m: r.mult })) + '</span>'; });
          h += '</div><p class="note">' + esc(t('Finish a forest\'s page for a lasting price bonus: +2% for every species, +5% for every golden-bark, +8% for every ancient.')) + ' ' + esc(t('Now: ×{m}', { m: fmt(core.collections()) })) + '</p>';
          D.REGIONS.forEach(function (rd) {
            h += '<div class="sec">' + esc(t(rd.name)) + '</div><div class="jg">';
            rd.species.forEach(function (s) {
              var seen = S().seen[s];
              h += '<div class="jc' + (seen ? '' : ' no') + '"><i>' + ({ cone: '🌲', column: '🌲', giant: '🌲' }[HW.LOOK[s].kind] || '🌳') + '</i><b>' + esc(seen ? t(D.SPECIES[s].name) : '???') + '</b><div class="note">' + (seen ? money(D.SPECIES[s].value) + ' ' + esc(t('a log')) : esc(t('not found yet'))) + '</div><div class="rr">' + D.RARE.map(function (r) { return '<em class="' + (S().seen[s + ':' + r.id] ? 'got' : '') + '">' + esc(t(r.name)) + '</em>'; }).join('') + '</div></div>';
            });
            h += '</div>';
          });
        } else {
          h += '<p class="note">' + esc(t('Each achievement adds 1% to every price, for good.')) + '</p><div class="list">';
          core.ACH.forEach(function (a) { var got = S().ach[a[0]]; h += '<div class="it"><b>' + (got ? '🏅 ' : '') + esc(t(a[1])) + '</b><span>' + (got ? '<span class="tick">✓</span>' : '') + '</span><small>' + esc(t(a[2])) + '</small></div>'; });
          h += '</div>';
        }
        return h;
      } };
    },
    stats: function () {
      var rid = S().region, R = S().regions[rid];
      return { title: t('Stats'), sub: regionName(rid), key: ['s', rid, core.bottleneck(rid), BackRoomLangGet(), Object.keys(S().regions).length].join('|'), html: function () {
        var bn = core.bottleneck(rid);
        var h = '<p>' + esc(t('What each department could move, and what it is moving now. The red row is the bottleneck.')) + '</p><table class="tbl"><tr><td></td><td class="note">' + esc(t('Can')) + '</td><td class="note">' + esc(t('Now')) + '</td></tr>';
        ['forestry', 'harvest', 'transport', 'sawmill', 'factory', 'sales'].forEach(function (d) {
          if (!R.lv[d]) return;
          h += '<tr class="' + (d === bn ? 'bn' : '') + '"><td>' + esc(deptName(d)) + '</td><td>' + live(function () { return rate(capOf(d, core.potential(R, rid)), UNIT[d]); }) + '</td><td>' + live(function () { var a = core.actual(rid, d); return rate(d === 'factory' ? a * 2 : a, UNIT[d]); }) + '</td></tr>';
        });
        h += '</table><div class="sec">' + esc(t('Piles')) + '</div><div class="kv">';
        h += '<span>' + esc(t('Forest pile')) + '</span><span>' + live(function () { return fmt(core.sum(R.pile)) + ' / ' + fmt(core.caps(R).pile); }) + '</span>';
        if (R.lv.sawmill) h += '<span>' + esc(t('Logs at the mill')) + '</span><span>' + live(function () { return fmt(core.sum(R.yard)); }) + '</span>';
        if (R.lv.factory) h += '<span>' + esc(t('Planks at the workshop')) + '</span><span>' + live(function () { return fmt(core.sum(R.bin)); }) + '</span>';
        h += '<span>' + esc(t('In the yard, for sale')) + '</span><span>' + live(function () { return fmt(core.units(R.depot)) + ' / ' + fmt(core.caps(R).depot); }) + '</span>';
        h += '</div><div class="sec">' + esc(t('Company')) + '</div><div class="kv">';
        h += '<span>' + esc(t('Earning now')) + '</span><span>' + live(function () { return money(core.income()) + t('/s'); }) + '</span>';
        Object.keys(S().regions).forEach(function (r) { h += '<span>' + esc(regionName(r)) + '</span><span>' + live(function () { return money(S().regions[r].rev); }) + '</span>'; });
        h += '<span>' + esc(t('This run')) + '</span><span>' + live(function () { return money(S().run); }) + '</span>';
        h += '<span>' + esc(t('All time')) + '</span><span>' + live(function () { return money(S().life); }) + '</span>';
        h += '<span>' + esc(t('Trees felled')) + '</span><span>' + live(function () { return fmt(S().stats.felled); }) + '</span>';
        h += '<span>' + esc(t('By your own hand')) + '</span><span>' + live(function () { return fmt(S().stats.manual); }) + '</span>';
        h += '<span>' + esc(t('Played')) + '</span><span>' + live(function () { return T.time(S().playTime); }) + '</span>';
        return h + '</div>';
      } };
    },
    legacy: function () {
      var g = core.legacyGain(), can = core.canLegacy();
      return { title: t('Legacy'), sub: t('{n} points to spend', { n: S().legacy }), key: ['lg', g, can, legacyArmed, S().legacy, JSON.stringify(S().lup), BackRoomLangGet()].join('|'), html: function () {
        var h = '<p>' + esc(t('Restructure the company: sell everything and start again from one axe, with Legacy points that make every future run faster.')) + '</p>';
        h += '<div class="box"><div class="kv"><span>' + esc(t('This run has earned')) + '</span><span>' + live(function () { return money(S().run); }) + '</span><span>' + esc(t('Legacy points now')) + '</span><span><b>' + live(function () { return fmt(core.legacyGain()); }) + '</b></span></div>';
        h += '<p class="note">' + esc(t('Points = 10 × the square root of this run\'s earnings in millions. You need at least 10 (a $1M run).')) + '</p>';
        h += '<div class="row"><div class="note" style="flex:1"><b>' + esc(t('Resets:')) + '</b> ' + esc(t('cash, departments, builds, managers, forests opened, contracts')) + '<br><b>' + esc(t('Keeps:')) + '</b> ' + esc(t('Legacy points and upgrades, journal, achievements, lifetime earnings, settings, bought boosts')) + '</div></div>';
        h += '<button class="btn wide ' + (legacyArmed ? 'red' : 'go') + '" data-act="legacy"' + (can ? '' : ' disabled') + '>' + esc(legacyArmed ? t('Sure? Click again to restructure') : t('Restructure for {n} points', { n: g })) + '</button></div>';
        h += '<div class="sec">' + esc(t('Legacy upgrades')) + '</div><div class="list">';
        D.LEGACY.forEach(function (u) {
          var lvl = S().lup[u.id] || 0, c = core.lupCost(u.id);
          h += '<div class="it"><b>' + esc(t(u.name)) + ' <span class="note">' + lvl + '/' + u.max + '</span></b>' + (isFinite(c) ? '<button class="btn sm buy" data-act="lup" data-arg="' + u.id + '"' + (c <= S().legacy ? '' : ' disabled') + '>' + c + ' ' + esc(t('pts')) + '</button>' : '<span class="tick">✓</span>') + '<small>' + esc(t(u.fx)) + '</small></div>';
        });
        return h + '</div>';
      } };
    },
    map: function () {
      return { title: t('Map'), sub: regionName(S().region), key: ['m', S().region, Object.keys(S().regions).join(), D.REGIONS.map(function (r) { return core.regionCost(r.id) <= S().cash; }).join(), BackRoomLangGet()].join('|'), html: function () {
        var h = '<p>' + esc(t('Every forest you open keeps working while you look at another one.')) + '</p>';
        D.REGIONS.forEach(function (rd) {
          var open = S().regions[rd.id], here = S().region === rd.id, need = core.regionNeed(rd.id);
          h += '<div class="box' + (here ? ' hot' : '') + '"><div class="row" style="justify-content:space-between"><b>' + esc(t(rd.name)) + '</b><span class="note">' + rd.species.map(function (s) { return esc(t(D.SPECIES[s].name)); }).join(', ') + '</span></div><p>' + esc(t(rd.blurb)) + '</p>';
          if (open) h += here ? '<span class="note">' + esc(t('You are here.')) + '</span>' : '<button class="btn sm go" data-act="goto" data-arg="' + rd.id + '">' + esc(t('Go there')) + '</button> <span class="note">' + live(function () { return money(S().regions[rd.id].rev) + ' ' + t('earned'); }) + '</span>';
          else h += (need ? '<p class="note warn">' + esc(t(need)) + '</p>' : '') + '<button class="btn sm buy" data-act="region" data-arg="' + rd.id + '"' + (!need && core.regionCost(rd.id) <= S().cash ? '' : ' disabled') + '>' + esc(t('Open it')) + ' · ' + money(core.regionCost(rd.id)) + '</button> <span class="note">' + esc(t('prices there ×{m}', { m: rd.mult })) + '</span>';
          h += '</div>';
        });
        return h;
      } };
    }
  };

  function gotoRegion(rid) {
    core.goto(rid); setTask(null); P.x = L.start.x; P.z = L.start.z;
    W.setRegion(rid); camGoal(3, 3, 50);
    $('locN').textContent = regionName(rid);
    toast(t('Welcome to <b>{r}</b>', { r: esc(regionName(rid)) }));
  }
  function afterReset() {
    setTask(null); P.x = L.start.x; P.z = L.start.z; W.setRegion(S().region); setPlayerLook(); panelKey = ''; save();
    $('locN').textContent = regionName(S().region);
  }

  // ---------------------------------------------------------------- HUD per frame
  var hudT = 0, lastCash = 0, saleAcc = 0, saleT = 0, lastRev = 0, lastObj = -1;
  function hud(dt) {
    hudT -= dt; if (hudT > 0) return; hudT = 0.1;
    var s = S(), c = $('cash'), txt = money(s.cash);
    if (c.textContent !== txt) { c.textContent = txt; if (s.cash > lastCash + 0.5 && s.cash - lastCash > lastCash * 0.05) { c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); } lastCash = s.cash; }
    $('inc').textContent = t('{m} a second', { m: money(core.income()) });
    // objective
    if (s.obj !== lastObj) {
      lastObj = s.obj; var o = core.OBJ[s.obj];
      $('objTag').textContent = t('Next');
      $('objT').textContent = o ? t(o[0]) : t('Grow the company as big as you like');
      $('objR').textContent = o && o[2] ? '+' + money(o[2] * Math.max(1, core.regionDef(s.region).mult)) : '';
    }
    // boosts: manager abilities and bought boosts, with time left
    var bh = '';
    for (var r in s.regions) { var R = s.regions[r]; for (var d in R.ab) if (R.ab[d].on > 0) bh += '<div class="chip boost">⚡ ' + esc(t(D.MANAGERS[d].ability)) + ' · ' + Math.ceil(R.ab[d].on) + 's</div>'; }
    if (s.acct.on > 0) bh += '<div class="chip boost">⚡ ' + esc(t(D.ACCOUNTANT.ability)) + ' · ' + Math.ceil(s.acct.on) + 's</div>';
    for (var b in s.boosts) bh += '<div class="chip boost paid">★ ' + esc(t('Earnings ×{m}', { m: fmt(s.boosts[b].mult) })) + ' · ' + secs(s.boosts[b].t) + '</div>';
    if (core.perks.x2) bh += '<div class="chip boost paid">★ ' + esc(t('Earnings ×2')) + '</div>';
    var be = $('boosts'); if (be.innerHTML !== bh) be.innerHTML = bh;
    hint();
    // the yard's takings float up over the stand
    var rev = s.regions[s.region].rev; saleAcc += Math.max(0, rev - lastRev); lastRev = rev; saleT += 0.1;
    if (saleT > 1.4) { if (saleAcc > 0) floatAt(L.depot.x + 1, 3.6, L.depot.z, '+' + money(saleAcc), 'money'); saleAcc = 0; saleT = 0; }
  }
  var hintKey = '';
  function hint() {
    var s = S(), R = s.regions[s.region], h = '', at = null, tap = touchUI ? 'Tap' : 'Click';
    if (!playing()) { $('hint').textContent = ''; W.pointAt(null); return; }
    if (s.stats.manual === 0 && !R.lv.harvest) {
      var i = P.task && P.task.k === 'chop' ? P.task.i : core.cuttable(R.trees[0]) && R.trees[0].g >= 1 ? 0 : nearestTree(); if (i >= 0) { var tp = W.treePos(i); at = { x: tp.x, z: tp.z, h: tp.h + 1.2 }; }
      h = P.task && P.task.k === 'chop' ? (touchUI ? t('Keep tapping the tree (or hold) to chop it down') : t('Keep clicking the tree (or hold the button) to chop it down')) : t(tap + ' the pine tree to walk over and chop it');
    } else if (core.carried() > 0 && (core.carried() >= core.carryCap() || !R.ground.length)) { h = t(tap + ' the yard to sell your logs'); at = { x: L.sales.x, z: L.sales.z, h: 4.4 }; }
    else if (R.ground.length && s.run < 50 && !R.lv.harvest) { var g = W.groundLogsAt(0); at = { x: g.x, z: g.z, h: 1.6 }; h = t(tap + ' the logs to pick them up'); }
    else if (s.tool === 0 && s.cash >= core.toolCost(1)) h = t('You can afford a better axe: open Tools');
    else if (!R.lv.harvest && s.cash >= core.quote(s.region, 'harvest', 1).cost) h = t('Hire a lumberjack: open Lumberjacks');
    else if (R.lv.harvest && !R.lv.transport) h = s.cash >= core.quote(s.region, 'transport', 1).cost ? t('Hire a hauler: open Haulage, so the logs reach the yard without you') : t('Your lumberjack stacks logs on the forest pile. Keep chopping to save up for a hauler.');
    else if (s.run < 400 && R.lv.transport && s.stats.manual < 12) h = t('The camp runs itself now. The red dot on the dock shows what is holding it back.');
    W.pointAt(at ? at.x : null, at ? at.z : 0, at ? at.h : 0);
    if (h !== hintKey) { hintKey = h; $('hint').textContent = h; }
  }

  // ---------------------------------------------------------------- events from the economy
  function drainEvents() {
    var ev = core.ev;
    while (ev.length) {
      var e = ev.shift();
      if (e.e === 'fell') {
        if (e.rid === S().region) {
          var from = e.who === 'player' ? { x: P.x, z: P.z } : null;
          if (!from) { var R = S().regions[e.rid]; R.crew.forEach(function (w, wi) { if (w.ti === e.i) from = W.crewPos(wi); }); }
          var tp = W.treePos(e.i);
          W.onFell(e, from);
          if (e.who === 'player') { A.creak(); if (tp) floatAt(tp.x, 3, tp.z, t('Timber!'), ''); }
          if (e.rare && tp) { A.rare(); W.burst('spark', tp.x, 2, tp.z, 30); floatAt(tp.x, 4, tp.z, '+' + money(e.bonus), 'money'); }
        }
        if (e.rare) toast(t('Rare find: <b>{tree}</b>! It paid {m} on the spot.', { tree: esc(rareTree(e.rare, e.s)), m: money(e.bonus) }), 'gold');
        else if (e.first && S().stats.felled > 1) toast(t('New in the journal: <b>{tree}</b>', { tree: esc(t(D.SPECIES[e.s].name)) }));
      } else if (e.e === 'buy') {
        if (e.milestone) { A.milestone(); toast(t('<b>{d}</b> level {n}: milestone! Twice as fast.', { d: esc(deptName(e.d)), n: e.to })); }
        else A.buy();
        if (e.first) { var nm = { harvest: t('Your first lumberjack is on the way'), transport: t('A hauler starts carrying logs to the yard'), sawmill: t('The sawmill is going up'), factory: t('The workshop is going up'), forestry: t('Planters start a nursery') }[e.d]; if (nm) toast(nm); focusIfFar(e.d); }
      } else if (e.e === 'build') { A.build(); toast(t('Built: <b>{b}</b>', { b: esc(t(core.buildDef(e.b).name)) })); focusIfFar(e.b); }
      else if (e.e === 'tool') { A.milestone(); toast(t('New tool: <b>{tool}</b>', { tool: esc(t(D.TOOLS[e.i].name)) })); setPlayerLook(); }
      else if (e.e === 'hire') { toast(t('Hired: <b>{m}</b>', { m: esc(t(e.d === 'acct' ? D.ACCOUNTANT.name : D.MANAGERS[e.d].name)) })); }
      else if (e.e === 'ability') { A.milestone(); }
      else if (e.e === 'contract') { A.coin(true); toast(t('Contract done for <b>{c}</b>: +{m}', { c: esc(e.c.client), m: money(e.c.reward) }), 'gold'); }
      else if (e.e === 'objective') { $('hObj').classList.remove('done'); void $('hObj').offsetWidth; $('hObj').classList.add('done'); if (e.reward) { A.coin(); toast(t('Done: {o} <b>+{m}</b>', { o: esc(t(e.text)), m: money(e.reward) })); } }
      else if (e.e === 'ach') { A.rare(); toast(t('Achievement: <b>{a}</b> · prices +1%', { a: esc(t(e.a[1])) }), 'gold'); }
      else if (e.e === 'region') { A.milestone(); }
      else if (e.e === 'boostEnd') { toast(t('A boost has run out')); }
    }
  }
  function focusIfFar(what) {
    var p = what === 'sawmill' ? L.sawmill : what === 'factory' ? L.factory : what === 'forestry' ? L.nursery : L.builds[what];
    if (!p) return;
    var v = W.toScreen(p.x, 1, p.z, innerWidth, innerHeight);
    if (!v.on || v.x < 0 || v.x > innerWidth || v.y < 0 || v.y > innerHeight) camGoal(p.x, p.z);
  }
  W.onThud = function (h, x, z) { A.thud(h, Math.hypot(x - P.x, z - P.z) / 6); };
  W.onCrewHit = function (x, z) { var d = Math.hypot(x - cam.x, z - cam.z); if (d < 30 && Math.random() < 0.5) A.chop(d / 4); };
  W.onBuilt = function () { A.build(); };

  // ---------------------------------------------------------------- the loop
  var started = false, last = performance.now(), saveT = 0, touchT = 0;
  function playing() { return started && $('settings').hidden && $('welcome').hidden; }
  var step = T.stepper(core.DT, function (dt) { core.step(dt); wantSwing(); }, 50);
  function frame(now) {
    requestAnimationFrame(frame);
    var dt = Math.min(0.1, (now - last) / 1000); last = now;
    if (document.hidden) return;
    step(dt);
    drainEvents();
    stepKeys(dt);
    if (spin) cam.gyaw += spin * dt * 1.4; if (zoomV) cam.gdist *= Math.exp(zoomV * dt * 1.2);
    stepPlayer(dt);
    // the camera follows you when you walk off the edge of the view
    if (P.moving && !ptrs.size) { var v = W.toScreen(P.x, 1, P.z, innerWidth, innerHeight); if (!v.on || v.x < innerWidth * 0.2 || v.x > innerWidth * 0.8 || v.y < innerHeight * 0.22 || v.y > innerHeight * 0.75) { var kf = Math.min(1, dt * 2.5); cam.gx += (P.x - cam.gx) * kf; cam.gz += (P.z - cam.gz) * kf; } }
    var sawNow = toolKind() !== 'axe' && P.task && P.task.k === 'chop' && P.dest && Math.hypot(P.dest.x - P.x, P.dest.z - P.z) <= 0.15 && (P.hold || P.want > 0 || P.anim > 0);
    if (sawNow !== sawing) { sawing = !!sawNow; A.saw(sawing); }
    placeCamera(dt);
    W.update(dt, { x: cam.x, z: cam.z });
    renderer.render(W.scene, camera);
    hud(dt); stepFloats(dt);
    panelT -= dt; if (panelT <= 0) { panelT = 0.25; renderPanel(false); syncDock(); }
    saveT += dt; if (saveT > 5) { saveT = 0; save(); }
    touchT += dt; if (touchT > 1) { touchT = 0; core.touch(Date.now()); }
    if (DEV) devTick();
  }
  var panelT = 0;
  requestAnimationFrame(frame);

  // ---------------------------------------------------------------- saving and coming back
  function onHide() { save(); A.saw(false); }
  addEventListener('pagehide', onHide);
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { onHide(); A.suspend(true); return; }
    A.suspend(false); last = performance.now();
    var r = core.offline(Date.now()); save();
    if (r) showWelcome(r);
  });
  function showWelcome(r) {
    var h = '<p>' + esc(t('You were away for {t}.', { t: T.time(r.away) })) + '</p>';
    if (r.paid > 0) {
      h += '<div class="big">+' + money(r.paid) + '</div><p class="note">' + esc(t('Your managed departments kept working at {p}% while you were gone.', { p: Math.round(r.eff * 100) })) + '</p>';
      if (r.parts.length > 1) h += '<div class="kv">' + r.parts.map(function (p) { return '<span>' + esc(t(p.name)) + '</span><span>' + money(p.gross * r.eff) + '</span>'; }).join('') + '</div>';
    } else h += '<p>' + esc(t('Nothing was earned: only departments with a manager keep working while you are away. Hire managers in each department panel.')) + '</p>';
    $('wBody').innerHTML = h; $('welcome').hidden = false;
  }
  $('wOk').addEventListener('click', function () { A.init(); A.coin(true); $('welcome').hidden = true; });

  // ---------------------------------------------------------------- title, settings
  $('play').addEventListener('click', function () {
    A.init(); A.setSfx(S().set.sfx); A.setMusic(S().set.mus);
    $('title').hidden = true; started = true;
    if (offlineResult) { showWelcome(offlineResult); offlineResult = null; }
  });
  if (!firstVisit) $('play').textContent = t('Continue');
  function syncSettings() {
    var s = S().set;
    $('sQ').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.q === s.q); });
    $('sNum').querySelectorAll('button').forEach(function (b) { b.classList.toggle('on', b.dataset.n === (s.sci ? '1' : '0')); });
    $('sSfx').value = s.sfx; $('sMus').value = s.mus;
    $('bSound').classList.toggle('off', s.sfx === 0 && s.mus === 0);
  }
  function closeSettings() { $('settings').hidden = true; $('sText').hidden = true; $('sImpRow').hidden = true; save(); }
  $('bSet').addEventListener('click', function () { A.init(); syncSettings(); $('settings').hidden = false; });
  $('sClose').addEventListener('click', closeSettings);
  $('bLoc').addEventListener('click', function () { A.init(); togglePanel('map'); });
  $('sQ').addEventListener('click', function (e) { var b = e.target.closest('[data-q]'); if (!b) return; S().set.q = b.dataset.q; applyQuality(); setPlayerLook(); syncSettings(); });
  $('sNum').addEventListener('click', function (e) { var b = e.target.closest('[data-n]'); if (!b) return; S().set.sci = b.dataset.n === '1'; T.sci = S().set.sci; panelKey = ''; syncSettings(); });
  $('sSfx').addEventListener('input', function () { S().set.sfx = +this.value; A.setSfx(S().set.sfx); syncSettings(); });
  $('sMus').addEventListener('input', function () { S().set.mus = +this.value; A.setMusic(S().set.mus); syncSettings(); });
  var muted = null;
  $('bSound').addEventListener('click', function () {
    A.init(); var s = S().set;
    if (s.sfx || s.mus) { muted = { sfx: s.sfx, mus: s.mus }; s.sfx = 0; s.mus = 0; } else { s.sfx = muted ? muted.sfx || 0.8 : 0.8; s.mus = muted ? muted.mus || 0.45 : 0.45; }
    A.setSfx(s.sfx); A.setMusic(s.mus); syncSettings(); save();
  });
  $('sExport').addEventListener('click', function () {
    save(); var txt = store.exportText(core.save()), ta = $('sText'); ta.hidden = false; ta.value = txt; ta.select();
    try { navigator.clipboard.writeText(txt).then(function () { toast(t('Save text copied')); }, function () {}); } catch (e) {}
  });
  $('sImport').addEventListener('click', function () { var ta = $('sText'); ta.hidden = false; ta.value = ''; ta.focus(); $('sImpRow').hidden = false; $('sImpMsg').textContent = t('Paste a save text, then load it.'); });
  $('sImpGo').addEventListener('click', function () {
    var o = store.importText($('sText').value);
    if (!o) { $('sImpMsg').textContent = t('That save text could not be read.'); return; }
    core.load(o); core.touch(Date.now()); T.sci = !!S().set.sci; afterReset(); applyQuality(); syncSettings(); closeSettings(); toast(t('Save loaded'));
  });
  var resetArmed = false;
  $('sReset').addEventListener('click', function () {
    if (!resetArmed) { resetArmed = true; $('sResetMsg').textContent = t('This deletes your whole company, Legacy too. Click again to confirm.'); setTimeout(function () { resetArmed = false; $('sResetMsg').textContent = ''; }, 6000); return; }
    resetArmed = false; var set = S().set; store.wipe(); core.reset(false); S().set = set; afterReset(); closeSettings(); toast(t('A fresh start'));
  });
  $('sFull').addEventListener('click', function () { var el = document.documentElement; if (document.fullscreenElement) document.exitFullscreen(); else if (el.requestFullscreen) el.requestFullscreen().catch(function () {}); });
  document.addEventListener('backroom:lang', function () { buildDock(); panelKey = ''; lastObj = -1; hintKey = ''; $('locN').textContent = regionName(S().region); });
  $('locN').textContent = regionName(S().region);
  setPlayerLook(); syncSettings();
  A.setSfx(S().set.sfx); A.setMusic(S().set.mus);
  W.player.g.position.set(P.x, 0, P.z);
  camGoal(P.x - 1, P.z - 4, 34); cam.x = cam.gx; cam.z = cam.gz; cam.dist = cam.gdist = 34;
  if (!firstVisit) { cam.x = cam.gx = 3; cam.z = cam.gz = 2; cam.dist = cam.gdist = 48; }

  // ---------------------------------------------------------------- dev tools (local or a test browser only)
  var devEl = $('dev');
  function devTick() {}
  if (DEV) {
    devEl.hidden = false;
    var perks = {};
    var btns = [
      ['+$1K', function () { core.dev(1e3); }], ['+$1M', function () { core.dev(1e6); }], ['+$1B', function () { core.dev(1e9); }],
      ['Skip 1h', function () { var r = core.skipTime(3600); showWelcome(r); }], ['Late game', lateGame], ['Boost ×2 60s', function () { core.addBoost('dev', 2, 60); }]
    ];
    ['x2', 'auto', 'speed', 'storage', 'offline', 'tool'].forEach(function (k) { btns.push(['perk ' + k, function (b) { perks[k] = !perks[k]; core.setPerks(perks); b.classList.toggle('on', perks[k]); setPlayerLook(); }]); });
    btns.forEach(function (x) { var b = document.createElement('button'); b.type = 'button'; b.textContent = x[0]; b.addEventListener('click', function () { x[1](b); panelKey = ''; }); devEl.appendChild(b); });
  }
  // a big running camp, for testing and the preview picture
  function lateGame() {
    var R = S().regions.valley;
    Object.assign(R.lv, { forestry: 40, harvest: 60, transport: 55, sawmill: 40, factory: 26, sales: 52 });
    ['shed', 'yard', 'road', 'bunk', 'green', 'gravel', 'office'].forEach(function (b) { R.builds[b] = 1; });
    ['harvest', 'forestry', 'transport', 'sawmill', 'sales'].forEach(function (d) { R.mgr[d] = 1; R.ab[d] = { on: 0, cd: 0 }; });
    S().tool = Math.max(S().tool, 4); var st = S().stats; st.manual = Math.max(st.manual, 1); st.contracts = Math.max(st.contracts, 1); st.abilities = Math.max(st.abilities, 1); S().cash += 2e6; S().run += 3e6; S().life += 3e6;
    for (var i = 0; i < 600; i++) core.step(0.1);
    setPlayerLook(); W.setRegion(S().region);
  }

  // ---------------------------------------------------------------- for the site's shop (see core.js SHOP HOOKS)
  window.Heartwood = {
    core: core, world: W, save: save,
    setPerks: function (p) { var r = core.setPerks(p); setPlayerLook(); return r; },
    addBoost: core.addBoost, cashFor: core.cashFor, grant: core.grant, redeem: core.redeem,
    skipTime: function (s) { var r = core.skipTime(s); save(); return r; },
    dev: DEV ? { lateGame: lateGame, step: function (n) { for (var i = 0; i < n; i++) core.step(0.1); } } : null,
    player: P, camera: cam
  };
  try { document.dispatchEvent(new CustomEvent('tycoon:ready', { detail: { game: 'heartwood', core: core } })); } catch (e) {}
  // The shop sees the core through a wrapper whose setPerks also updates the lumberjack's look (Golden Axe).
  if (window.TycoonShop) {
    var shopCore = Object.create(core); shopCore.setPerks = function (p) { var r = window.Heartwood.setPerks(p); save(); return r; };
    TycoonShop.attach({ game: 'heartwood', core: shopCore, toast: function (txt) { toast(esc(txt)); } });
    document.addEventListener('tycoon:shop', function (e) { if (e.detail && e.detail.open && panel) closePanel(); });
  }
})();
