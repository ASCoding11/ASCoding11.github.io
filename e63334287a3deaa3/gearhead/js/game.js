/* Idle Garage Tycoon game: the page. Loads the save, runs the business on a fixed step, and puts you in the town: walking,
   working bays, stepping on pads, driving and racing; then the HUD and the panels.
   SAVE: localStorage 'gearhead:v2' through Tycoon.store (with a :bak backup), every 5 s and when the page hides.
   Settings live in the save as S.set. OFFLINE: paid once on load (core.welcomeBack sets lastSeen first).
   HOOKS: window.Gearhead = { core, ... } and a 'tycoon:ready' event on document once the save is loaded (the site
   sets perks then; the welcome-back is worked out after it, so an offline perk counts). Dev tools only with ?dev=1
   on localhost or under automation (navigator.webdriver). */
(function () {
  'use strict';
  var GH = window.GH, D = GH.DATA, M = GH.models, T = window.Tycoon, Au = GH.Audio;
  var $ = function (id) { return document.getElementById(id); };
  var tr = function (s, v) { return window.BackRoomLang ? BackRoomLang.t(s, v) : (v ? s.replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? v[k] : m; }) : s); };
  var money = GH.money = function (n) { return T.money(Math.floor(n)); };
  var CAR = {}; D.CARS.forEach(function (c) { CAR[c.id] = c; });
  var PADS = D.PADS.concat(D.CUP), PAD = {}; PADS.forEach(function (p) { PAD[p.id] = p; });   // every pad, the Grand Cup's too
  var esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };

  // ---------- save and the business
  var store = T.store('gearhead:v2', GH.VERSION, GH.migrate);
  var saved = store.load();
  var core = GH.makeCore(saved);
  var S = core.S;
  PAD.cup.name = cupName(S.cups + 1);
  var touchDev = matchMedia('(pointer:coarse)').matches;
  var SET = Object.assign({ q: touchDev ? 'low' : 'medium', sfx: 0.8, music: 0.45, sci: false, walk: true, mute: false }, S.set || {});
  S.set = SET; T.sci = !!SET.sci;
  var dev = /[?&]dev=1/.test(location.search) && (/^(localhost|127\.0\.0\.1)$/.test(location.hostname) || navigator.webdriver);
  var saver = GH.makeSaver(store, core);
  function save() { S.set = SET; saver.save(); }
  // The garage open in a newer tab: that one has the save now, so this one stops (frame below) and goes quiet.
  // Its sound starts with the first tap or key, stops while the page is away or an ad plays, and comes back by itself.
  var adPlaying = false, snd = T.sound({ ctx: Au.ctx, start: Au.start, quiet: function () { return adPlaying; } });
  T.oneTab(store, function () { Au.engine(false); snd.check(); });

  // ---------- renderer, scene, light, sky
  var canvas = $('view');
  var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: SET.q !== 'low', powerPreference: 'high-performance' });
  // THE LOOK: colours go to the screen exactly as written (no sRGB curve, no filmic tone mapping, which both washed
  // the candy palette out to pastel); toon materials (models.js) give the flat bright shading; light is a warm sun
  // and a sky/ground hemisphere: what bounces up is the rose of sunlit paving, so shaded yellow stays gold and a white
  // ceiling stays white (grass green there made both a muddy olive); what comes down is a touch violet, so shadows on the cream
  // floors are plum like the rest and not a grey green.
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  // what the car paint, glass and chrome reflect: this sky, a bright strip of cloud and the forecourt
  M.reflect = MK.env(renderer, { sky: '#59b2ff', horizon: '#eaf8ff', ground: '#8f8f9c', lights: [[18, 30, 16, 16, '#ffffff', 2.2], [-26, 22, -14, 12, '#fff3dc', 1.4]] });
  M.lowCars = touchDev || SET.q === 'low';
  var scene = new THREE.Scene(), SKY = 0x9fe2ff;
  T.skipHidden(scene);
  scene.background = new THREE.Color(SKY); scene.fog = new THREE.Fog(SKY, 160, 560);
  var camera = new THREE.PerspectiveCamera(62, 1, 0.3, 1600);
  var hemi = new THREE.HemisphereLight(0xe0dfff, 0xe6c2d2, 0.56); scene.add(hemi);
  /* The sun's shadows cover a square SUNR metres each way, held a little ahead of the camera (more of it is in the picture, so
     it can be smaller and sharper). It moves in whole dots of the shadow map, or every shadow edge crawls as you walk. */
  var SUNR = 48, sunX = new THREE.Vector3(-40, 0, 60).normalize(), sunY = new THREE.Vector3().crossVectors(new THREE.Vector3(60, 90, 40).normalize(), sunX), sunAt = new THREE.Vector3();
  function sunOver(x, z) {
    var dot = 2 * SUNR / sun.shadow.mapSize.x, a, b; sunAt.set(x, 0, z); a = sunAt.dot(sunX); b = sunAt.dot(sunY);
    sunAt.addScaledVector(sunX, Math.round(a / dot) * dot - a).addScaledVector(sunY, Math.round(b / dot) * dot - b);
    sun.target.position.copy(sunAt); sun.position.set(sunAt.x + 60, sunAt.y + 90, sunAt.z + 40);
  }
  var sun = new THREE.DirectionalLight(0xfff0d2, 0.6); sun.position.set(60, 90, 40); scene.add(sun); scene.add(sun.target);
  sun.shadow.camera.left = sun.shadow.camera.bottom = -SUNR; sun.shadow.camera.right = sun.shadow.camera.top = SUNR; sun.shadow.camera.near = 1; sun.shadow.camera.far = 260; sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.16;   // (less than this and low bonnets and sills throw comb-like streaks)
  (function sky() {
    var cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; var x = cv.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 256);
    g.addColorStop(0, '#2f8cff'); g.addColorStop(0.3, '#4fb4ff'); g.addColorStop(0.46, '#9fe2ff'); g.addColorStop(0.5, '#ffe9c2'); g.addColorStop(1, '#ffe9c2'); x.fillStyle = g; x.fillRect(0, 0, 4, 256);
    var tx = new THREE.CanvasTexture(cv);
    var dome = new THREE.Mesh(new THREE.SphereGeometry(1200, 24, 12), new THREE.MeshBasicMaterial({ map: tx, side: THREE.BackSide, fog: false, depthWrite: false }));
    dome.renderOrder = -1; scene.add(dome); GH.dome = dome;
    // a few soft clouds
    var cc = document.createElement('canvas'); cc.width = 128; cc.height = 64; var c2 = cc.getContext('2d');
    [[40, 36, 22], [64, 30, 28], [88, 38, 20], [60, 42, 24]].forEach(function (p) { var gr = c2.createRadialGradient(p[0], p[1], 2, p[0], p[1], p[2]); gr.addColorStop(0, 'rgba(255,255,255,.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 128, 64); });
    var ct = new THREE.CanvasTexture(cc);
    for (var i = 0; i < 14; i++) { var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: ct, fog: false, depthWrite: false, transparent: true, opacity: 0.85 })); var a = i / 14 * Math.PI * 2; s.position.set(Math.cos(a) * 700, 160 + (i % 3) * 40, Math.sin(a) * 700); s.scale.set(220, 90, 1); dome.add(s); }
  })();

  var world = GH.World(scene, SET.q);
  var life = GH.Cars.Life(world, scene, core);
  var race = GH.Race(world, scene, core);
  var L = world.L;

  // ---------- the player
  var P = { x: L.SPAWN.x, z: L.SPAWN.z, y: 0, vy: 0, yaw: Math.atan2(L.BAYS[0].x - L.SPAWN.x, L.BAYS[0].z - L.SPAWN.z), mode: 'walk', ph: 0, moving: 0, work: false };
  var pg = M.ghost(M.person('player')); scene.add(pg);
  var vip = M.label(256, 96, function (x, w, h) { M.rr(x, 6, 6, w - 12, h - 12, 22); var g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#b8901f'); g.addColorStop(1, '#f2d27a'); x.fillStyle = g; x.fill(); x.fillStyle = '#1d2b44'; x.font = '900 54px Outfit, Nunito, sans-serif'; x.textAlign = 'center'; x.fillText('VIP', w / 2, 66); });
  vip.scale.set(1.3, 0.48, 1); vip.position.y = 2.65; vip.visible = false; pg.add(vip);
  var plate = M.mesh(M.box(0.36, 0.2, 0.04), M.pbr(0xffc21f, 0.3, 0.8, { emissive: 0x9a6a00 }), 0, 1.25, 0.18, false); plate.visible = false; pg.add(plate);

  // the shop's looks (looks.js): an outfit for you, a pet at your heels, colours for the garage (world.setTheme)
  var pet = null, petP = { x: 0, z: 0, yaw: 0, go: false };
  function setLooks(w) {
    w = w || {};
    var old = pg; pg = M.ghost(M.person('player', null, w.worker)); [vip, plate].forEach(function (o) { old.remove(o); pg.add(o); }); pg.position.copy(old.position); pg.rotation.copy(old.rotation); pg.visible = old.visible; M.drop(old); scene.add(pg);
    if (pet) { M.drop(pet); pet = null; }
    if (w.pet) { pet = M.pet(w.pet); petP.x = P.x - 1.1; petP.z = P.z + 0.7; petP.yaw = P.yaw; scene.add(pet); }
    if (world.setTheme(w.theme || null)) world.sync(core);
    founderLook(!!w.car);
  }
  // The Founder's Car as a look: put on or tried out it comes and stands beside you; put away, the car from before is back. At the
  // start of a visit (the first call) it only comes if it was the car you left in.
  var lookN = 0, carOn = false;   // (SET.carWas: the last car of your own you had out, kept in the save)
  function founderLook(on) {
    var first = !lookN++; if (on === carOn) return;   // (another look was changed)
    carOn = on; core.lookCar(on); dirtyPanel = true;
    if (on && (!first || lastUid === 9)) {
      if (P.mode === 'drive') exitCar();
      var st = carStats(9), at = first ? CARX.s : world.carSpot(P.x, P.z, st.len, st.wid, life.carCircles()) || L.HOMECAR; spawnCar(9, at.x, at.z, at.yaw);
    } else noFounder();
  }
  function ownCar() { return core.findCar(SET.carWas) ? SET.carWas : S.cars[0].uid; }
  function noFounder() { if (!core.findCar(CARX.uid)) { if (P.mode === 'drive') exitCar(); var s = CARX.s; spawnCar(ownCar(), s.x, s.z, s.yaw); } }
  // it trots after you, a step behind and to one side, sits when you stop, and waits out of sight while you drive
  function stepPet(dt, t) {
    if (!pet) return;
    pet.visible = pg.visible; if (!pet.visible) { petP.x = P.x; petP.z = P.z + 1; return; }
    var dx = P.x - Math.sin(P.yaw) * 1.2 + Math.cos(P.yaw) * 0.8 - petP.x, dz = P.z - Math.cos(P.yaw) * 1.2 - Math.sin(P.yaw) * 0.8 - petP.z, d = Math.hypot(dx, dz);
    if (d > 16) { petP.x = P.x; petP.z = P.z + 1; d = 0; }
    if (d > 1.5) petP.go = true; else if (d < 0.35) petP.go = false;
    var v = petP.go ? Math.min(13, 2.2 + d * 3.4) : 0, st = Math.min(d, v * dt);
    if (d > 1e-3 && v) { petP.x += dx / d * st; petP.z += dz / d * st; var dy = ((Math.atan2(dx, dz) - petP.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; petP.yaw += dy * Math.min(1, dt * 10); }
    pet.position.set(petP.x, 0, petP.z); pet.rotation.y = petP.yaw; M.animatePet(pet, dt, v ? Math.min(1, v / 8) : 0, t);
  }

  // ---------- your car out in the world (one at a time)
  var CARX = null;   // { uid, g, s (driving state), st (stats) }
  var lastUid = (S.set && S.set.car) || 1;
  function carStats(uid) {
    var st = core.driveStats(uid), c = core.findCar(uid) || S.cars[0], b = M.BODIES[CAR[c.id].body] || M.BODIES.sedan;
    st.len = b.L; st.wid = b.W; return st;
  }
  function spawnCar(uid, x, z, yaw) {
    var c = core.findCar(uid) || S.cars[0];
    if (CARX) scene.remove(CARX.g);
    var g = M.car(c.id, c.c); scene.add(g);
    CARX = { uid: c.uid, id: c.id, g: g, s: GH.Cars.newState(x, z, yaw), st: carStats(c.uid), key: JSON.stringify(c.c) };
    SET.car = c.uid; if (c.uid !== 9) SET.carWas = c.uid; place();
  }
  function place(dt) { var s = CARX.s; CARX.g.position.set(s.x, world.stand(CARX, s.x, s.z, dt), s.z); CARX.g.rotation.y = s.yaw; }
  spawnCar(core.findCar(lastUid) ? lastUid : ownCar(), L.HOMECAR.x, L.HOMECAR.z, L.HOMECAR.yaw);
  function carCircles() { if (!CARX || P.mode === 'drive') return []; var s = CARX.s, fx = Math.sin(s.yaw), fz = Math.cos(s.yaw), h = CARX.st.len / 2 - 0.9; return [{ x: s.x + fx * h, z: s.z + fz * h, r: 1 }, { x: s.x, z: s.z, r: 1 }, { x: s.x - fx * h, z: s.z - fz * h, r: 1 }]; }

  // ---------- quality
  function applyQuality() {
    var q = SET.q;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q === 'high' ? 2 : q === 'medium' ? (touchDev ? 1.25 : 1.5) : 1));
    renderer.shadowMap.enabled = q !== 'low'; sun.castShadow = q !== 'low';
    var n = q === 'high' ? 2048 : 1024;
    if (sun.shadow.mapSize.x !== n) { sun.shadow.mapSize.set(n, n); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    scene.fog.far = q === 'low' ? 360 : q === 'medium' ? 480 : 620; camera.far = scene.fog.far + 60; camera.updateProjectionMatrix();
    scene.traverse(function (o) { if (o.material && o.material.needsUpdate !== undefined && o.isMesh) o.material.needsUpdate = true; });
    resize();
  }
  function resize() { var w = innerWidth, h = innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w < h ? 74 : 62; camera.updateProjectionMatrix(); }
  T.onSize(resize);
  applyQuality();

  // ---------- perks and the hooks for the site wallet
  window.Gearhead = {
    core: core, save: save, setLooks: setLooks,
    setPerks: function (p) { core.setPerks(p); applyPerks(); save(); },
    get state() { return S; }
  };
  function applyPerks() {
    vip.visible = plate.visible = !!core.perks.vip;
    if (CARX) noFounder();
    dirtyPanel = true;
  }
  document.dispatchEvent(new CustomEvent('tycoon:ready', { detail: { game: 'gearhead', core: core } }));
  // Passes bought in the shop (tycoon-shop.js) count before the away pay, so Idle Pro and Auto-Collect apply to it.
  if (window.TycoonShop) try { core.setPerks(TycoonShop.perksNow('gearhead')); } catch (e) {}
  applyPerks();
  var away = core.welcomeBack();   // pays once: lastSeen moves to now first
  save();
  // The shop sees the core through a wrapper whose setPerks also updates the scene (VIP tag, Founder 01) and saves.
  var shopCore = Object.create(core); shopCore.setPerks = function (p) { window.Gearhead.setPerks(p); };
  shopCore.redeem = function (id, fn) { var r = core.redeem(id, fn); save(); return r; };   // saved before the shop claims it on the server
  if (window.TycoonShop && TycoonShop.attach) {
    TycoonShop.attach({ game: 'gearhead', core: shopCore, looks: 'js/looks.js', toast: function (txt) { toast(txt, 'gold'); } });
    document.addEventListener('tycoon:shop', function (e) { core.hold = !!(e.detail && e.detail.open); if (e.detail && e.detail.open) { if (!$('panel').hidden) closePanel(); keys = {}; eHeld = false; } });
  }
  // Rewarded ads (../tycoon-ads.js): "2x for 3 min" by the 2x button, "Free cash" by Get cash, and +25% on the
  // welcome-back pay. The file shows and hides the buttons; while an ad plays the game pauses and goes quiet.
  if (window.TycoonAds && TycoonAds.attach) TycoonAds.attach({ game: 'gearhead', core: shopCore, toast: function (txt) { toast(txt, 'gold'); } });
  document.addEventListener('tycoon:ad', function (e) { adPlaying = !!(e.detail && e.detail.playing); keys = {}; eHeld = false; letGo(); if (adPlaying) Au.engine(false); snd.check(); });
  document.addEventListener('tycoon:adstate', function () { var b = $('wbAd'); if (b && !b.dataset.used) b.hidden = !(window.TycoonAds && TycoonAds.ready('away')); });
  // the shop shortcuts (the "+" by the cash, 2x, Get cash) only show while the shop is open to this player
  var shopOn = false;
  function setShop(on) { shopOn = !!on; document.body.classList.toggle('shop', shopOn); }
  try { setShop(window.TycoonShop && TycoonShop.available && TycoonShop.available()); } catch (e) {}
  document.addEventListener('tycoon:shopstate', function (e) { setShop(e.detail && e.detail.available); });
  function openShop(section) { try { if (window.TycoonShop && TycoonShop.open) TycoonShop.open(section); } catch (e) {} }
  // the button under the prompt when you stand on a pad you can't afford: Buy now (the cash pack that covers it, then the
  // pad is built), or Get cash when no pack is big enough
  var pcPad = null;
  function pCashGo() { var id = pcPad; if (id && offerFor('pad', id)) quickBuy('pad', id, function () { if (core.padState(id) === 'open') buyNow(id); }); else openShop('cash'); }
  $('pCash').addEventListener('click', pCashGo);
  $('pCash').addEventListener('touchend', function (e) { e.preventDefault(); e.stopPropagation(); pCashGo(); });

  // ---------- input
  var keys = {}, mouse = { down: false, x: 0, y: 0, moved: 0 }, cam = { yaw: P.yaw + Math.PI, pitch: innerWidth < innerHeight ? 0.5 : 0.42, dist: innerWidth < innerHeight ? 14.5 : 10, idle: 0, up: 0, at: 10, lift: 0 }, ePressed = false, eHeld = false;
  var stick = { x: 0, y: 0, id: null }, look = { id: null, x: 0, y: 0 }, tbtn = {};
  var started = false;
  var LETTERS = 'wasdefrbchjm';   // every letter the keyboard uses here and in the barn (T.letter)
  function anyOverlay() { return !$('panel').hidden || !$('dlg').hidden || !$('title').hidden || barnV.isOpen(); }
  addEventListener('keydown', function (e) {
    if (e.target && (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA')) return;
    if (window.TycoonShop && TycoonShop.isOpen && TycoonShop.isOpen()) return;   // the shop panel has the keys
    if (window.TycoonAds && TycoonAds.isOpen && TycoonAds.isOpen()) return;     // so does an ad
    if (T.combo(e)) return;                                                      // Cmd+C is the browser's, not the cars panel
    var k = T.letter(e, LETTERS);
    if (k === 'escape') { if (founding) return; if (!$('dlg').hidden) leaveDlg(); else if (barnV.isOpen()) barnV.close(); else if (!$('panel').hidden) closePanel(); else openPanel('set'); return; }
    if (barnV.isOpen() && $('dlg').hidden) { if (k.indexOf('arrow') === 0 || k === ' ' || k === 'enter') e.preventDefault(); barnV.key(k, true); return; }
    if (anyOverlay()) { if (!$('title').hidden && (k === 'enter' || k === ' ')) { e.preventDefault(); begin(); } return; }
    if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' ', 'tab'].indexOf(k) >= 0) e.preventDefault();
    if (k === 'tab') { tabHeld = true; freeMouse(); }
    if (!keys[k]) { if (k === 'e') ePressed = true; if (k === 'f' && P.mode === 'drive') exitCar(); if (k === 'r' && P.mode === 'drive') resetCar(); if (k === 'b') openPanel('biz'); if (k === 'c') openPanel('cars'); if (k === 'h') openPanel('staff'); if (k === 'j' && tabOpen('jobs')) openJobs(); if (k === 'm') { SET.mute = !SET.mute; applyVol(); toast(SET.mute ? tr('Sound off') : tr('Sound on')); } if (k === ' ' && P.mode === 'walk') jump(); }
    keys[k] = true; if (k === 'e') eHeld = true;
    Au.start();
  });
  addEventListener('keyup', function (e) { var k = T.letter(e, LETTERS); keys[k] = false; barnV.key(k, false); if (k === 'e') eHeld = false; if (k === 'tab' && tabHeld) { tabHeld = false; lockMouse(); } });
  addEventListener('blur', function () { keys = {}; eHeld = false; tabHeld = false; letGo(); });
  T.cmdKey(function () { keys = {}; eHeld = false; });
  // ---------- mouse look (computers): the cursor is captured, so just moving the mouse turns the camera. Hold Tab to
  // get the cursor back and click buttons or helpers; let go and it's captured again. Esc also frees it (the browser's
  // rule); a click on the view captures it again. While Tab is held, dragging still looks around. Touch is unchanged.
  var tabHeld = false, wantLock = false, ourUnlock = false, lockTry = 0, lockBad = 0, hintT = 0;   // lockBad: times in a row the browser would not hand over the cursor (then you look around by dragging)
  function locked() { return document.pointerLockElement === canvas; }
  function lockBlocked() {
    return !started || document.body.classList.contains('touch') || !canvas.requestPointerLock || anyOverlay() ||
      !!(window.TycoonShop && TycoonShop.isOpen && TycoonShop.isOpen()) || !!(window.TycoonAds && TycoonAds.isOpen && TycoonAds.isOpen());
  }
  function lockMouse() {
    if (tabHeld || locked() || lockBlocked()) return;
    lockTry = performance.now();
    try { var pr = canvas.requestPointerLock(); if (pr && pr.catch) pr.catch(function () { wantLock = false; }); } catch (err) { wantLock = false; lockBad++; }
  }
  function freeMouse() { if (locked()) { ourUnlock = true; document.exitPointerLock(); } }
  document.addEventListener('pointerlockchange', function () {
    var on = locked();
    if (on) { wantLock = true; lockBad = 0; hintT = 4; } else { if (!ourUnlock) wantLock = false; ourUnlock = false; }   // Esc: stay free until a click
    document.body.classList.toggle('mlook', on); mouse.down = false; canvas.classList.remove('drag');
  });
  document.addEventListener('pointerlockerror', function () { wantLock = false; lockBad++; });
  // each frame: free the cursor while a menu, the shop or an ad is up, and capture it again once it closes
  function stepMouseLock(dt) {
    var blocked = lockBlocked();
    if (locked() && blocked) freeMouse();
    else if (!locked() && !blocked && wantLock && !tabHeld && performance.now() - lockTry > 600) lockMouse();
    // the reminder shows for eight seconds, and for four each time the cursor is let go after that; not where the browser won't have it
    var hint = $('mHint'), show = !blocked && !locked() && !tabHeld && lockBad < 2 && hintT < 8; if (show) hintT += dt; if (hint) hint.hidden = !show;
  }
  canvas.addEventListener('mousedown', function (e) {
    Au.start();
    if (!locked() && !tabHeld && !lockBlocked() && e.button === 0 && lockBad < 2) { wantLock = true; lockMouse(); return; }
    if (locked()) return;
    mouse.down = true; mouse.x = e.clientX; mouse.y = e.clientY; canvas.classList.add('drag');
  });
  addEventListener('mouseup', function () { mouse.down = false; canvas.classList.remove('drag'); });
  addEventListener('mousemove', function (e) {
    if (locked()) {
      var mx = Math.max(-150, Math.min(150, e.movementX || 0)), my = Math.max(-150, Math.min(150, e.movementY || 0));
      cam.yaw -= mx * 0.0032; cam.pitch = Math.max(0.05, Math.min(1.25, cam.pitch + my * 0.0024)); cam.idle = 0;
      return;
    }
    if (!mouse.down) return;
    cam.yaw -= (e.clientX - mouse.x) * 0.006; cam.pitch = Math.max(0.05, Math.min(1.25, cam.pitch + (e.clientY - mouse.y) * 0.004)); cam.idle = 0;
    mouse.x = e.clientX; mouse.y = e.clientY;
  });
  canvas.addEventListener('wheel', function (e) { e.preventDefault(); cam.dist = Math.max(4, Math.min(22, cam.dist * T.zoomBy(e))); }, { passive: false });
  canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
  // touch
  if (touchDev) document.body.classList.add('touch');   // a phone or tablet starts with its own words and buttons
  addEventListener('touchstart', function () { if (!document.body.classList.contains('touch')) document.body.classList.add('touch'); Au.start(); }, { capture: true, passive: true });
  var stickEl = $('tStick'), knob = $('tKnob');
  stickEl.addEventListener('touchstart', function (e) { e.preventDefault(); var t = e.changedTouches[0]; stick.id = t.identifier; moveStick(t); }, { passive: false });
  function moveStick(t) {
    var r = stickEl.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2, dx = t.clientX - cx, dy = t.clientY - cy, m = r.width / 2, d = Math.hypot(dx, dy);
    if (d > m) { dx *= m / d; dy *= m / d; }
    stick.x = dx / m; stick.y = dy / m; knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
  }
  canvas.addEventListener('touchstart', function (e) { e.preventDefault(); var t = e.changedTouches[0]; if (look.id == null || !Array.prototype.some.call(e.touches, function (x) { return x.identifier === look.id; })) { look.id = t.identifier; look.x = t.clientX; look.y = t.clientY; } }, { passive: false });
  addEventListener('touchmove', function (e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier === stick.id) moveStick(t);
      else if (t.identifier === look.id) { cam.yaw -= (t.clientX - look.x) * 0.008; cam.pitch = Math.max(0.05, Math.min(1.25, cam.pitch + (t.clientY - look.y) * 0.005)); look.x = t.clientX; look.y = t.clientY; cam.idle = 0; }
    }
  }, { passive: true });
  function endTouch(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier === stick.id) { stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; }
      if (t.identifier === look.id) look.id = null;
    }
  }
  addEventListener('touchend', endTouch); addEventListener('touchcancel', endTouch);
  ['tAct', 'tJump', 'tGas', 'tBrake', 'tExit', 'tReset', 'tHand'].forEach(function (id) {
    var el = $(id);
    el.addEventListener('touchstart', function (e) { e.preventDefault(); e.stopPropagation(); tbtn[id] = true; el.classList.add('on'); Au.start();
      if (id === 'tAct') { ePressed = true; eHeld = true; } if (id === 'tJump') jump(); if (id === 'tExit') exitCar(); if (id === 'tReset') resetCar(); }, { passive: false });
    var up = function (e) { e.preventDefault(); tbtn[id] = false; el.classList.remove('on'); if (id === 'tAct') eHeld = false; };
    el.addEventListener('touchend', up); el.addEventListener('touchcancel', up);
    el.addEventListener('click', function () { if (id === 'tAct') { ePressed = true; } });
  });
  // A finger that was down when a call or another app took the screen never says it was lifted: let go of everything, or the gas stays on
  // and the view can't be turned any more.
  function letGo() {
    stick.id = null; stick.x = stick.y = 0; knob.style.transform = ''; look.id = null;
    Object.keys(tbtn).forEach(function (id) { tbtn[id] = false; var b = $(id); if (b) b.classList.remove('on'); });
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) { keys = {}; eHeld = false; letGo(); } });

  // ---------- moving about
  function jump() { if (P.mode === 'walk' && P.y <= 0.001) { P.vy = 6.2; Au.sfx('jump'); } }
  function walk(dt) {
    var fx = -Math.sin(cam.yaw), fz = -Math.cos(cam.yaw), rx = Math.cos(cam.yaw), rz = -Math.sin(cam.yaw);
    var ix = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + stick.x, iy = (keys.w || keys.arrowup ? 1 : 0) - (keys.s || keys.arrowdown ? 1 : 0) - stick.y;
    var m = Math.hypot(ix, iy); if (m > 1) { ix /= m; iy /= m; m = 1; }
    var run = keys.shift || Math.hypot(stick.x, stick.y) > 0.9, sp = (run ? 9.5 : 5.5) * m;
    if (P.work) sp = 0;
    // a short ease in and out of the stride (about a tenth of a second), so starting and stopping don't snap
    var wx = (fx * iy + rx * ix) * sp, wz = (fz * iy + rz * ix) * sp, ea = Math.min(1, dt * (sp > 0 ? 16 : 22));
    P.vx = (P.vx || 0) + (wx - (P.vx || 0)) * ea; P.vz = (P.vz || 0) + (wz - (P.vz || 0)) * ea;
    var vx = P.vx, vz = P.vz;
    P.x += vx * dt; P.z += vz * dt;
    var c = world.collide(P.x, P.z, L.BODY, life.carCircles().concat(carCircles(), life.peopleCircles().filter(function (q) { return Math.hypot(q.x - P.x, q.z - P.z) > 0.05; })), P.y > 0.5);   // up in a jump you clear the fence and the hedges
    P.x = c.x; P.z = c.z;
    if (m > 0.05) { var ty = Math.atan2(vx, vz), dy = ty - P.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; P.yaw += dy * Math.min(1, dt * 12); }
    var air = P.y > 0.001;
    P.vy -= 18 * dt; P.y += P.vy * dt; if (P.y < 0) { P.y = 0; if (air && P.vy < -2) { P.land = 0.16; world.puff(P.x, 0.15, P.z, 4, 0xffffff, 0.8); } P.vy = 0; }
    var v = Math.hypot(vx, vz), amt = P.work ? 0 : Math.min(1, v / 9.5 + (v > 0.4 ? 0.36 : 0));
    P.amt = (P.amt || 0) + (amt - (P.amt || 0)) * Math.min(1, dt * 12);
    P.moving = m; P.ph += dt * (P.amt > 0.05 ? 4.5 + 6.5 * P.amt : P.work ? 8 : 2.4);
    pg.position.set(P.x, P.y + world.stand(P, P.x, P.z, dt), P.z); pg.rotation.y = P.yaw;
    // a jump stretches the body, landing squashes it for a moment
    var sq = 1; if (P.land > 0) { P.land -= dt; sq = 1 - Math.sin(Math.max(0, P.land) / 0.16 * Math.PI) * 0.16; } else if (P.y > 0.001) sq = 1 + Math.min(0.1, Math.abs(P.vy) * 0.014);
    pg.scale.set(1 / Math.sqrt(sq), sq, 1 / Math.sqrt(sq));
    var shd = pg.userData.shade; if (shd) { shd.position.y = 0.04 - P.y / sq; shd.scale.setScalar(1.15 / (1 + P.y * 0.5)); }   // your shadow stays on the ground when you jump
    M.animatePerson(pg, P.ph, P.y > 0.001 ? Math.max(P.amt, 0.6) : P.amt, P.work);
  }
  function enterCar() {
    if (!CARX) return;
    if (CARX.uid === 9) CARX.st = carStats(9);   // the best of your cars may be a better one by now
    P.mode = 'drive'; pg.visible = false; document.body.classList.add('drive'); Au.sfx('door'); Au.drive(true);
    cam.yaw = CARX.s.yaw + Math.PI; cam.pitch = 0.3; cam.walk = cam.dist; cam.dist = Math.max(cam.dist, 8 + CARX.st.len * 0.4);
    S.stats.drove++;
  }
  function exitCar() {
    if (P.mode !== 'drive') return;
    if (race.run) { race.stop(); $('raceHud').hidden = true; $('count').hidden = true; toast(tr('Race cancelled')); }
    var s = CARX.s, rx = -Math.cos(s.yaw), rz = Math.sin(s.yaw);
    P.x = s.x - rx * (CARX.st.wid / 2 + 0.9); P.z = s.z - rz * (CARX.st.wid / 2 + 0.9);
    var c = world.collide(P.x, P.z, L.BODY); P.x = c.x; P.z = c.z; P.y = 0; P.yaw = s.yaw;
    P.mode = 'walk'; pg.visible = true; document.body.classList.remove('drive'); Au.drive(false); Au.engine(false); Au.skid(0); Au.sfx('door');
    s.vx = s.vz = 0; cam.dist = document.body.classList.contains('touch') && cam.walk || 9;   // (upright on a phone you start further back, and there is no wheel to get there again)
  }
  function resetCar() {
    if (P.mode !== 'drive') return;
    if (race.run) { race.stop(); $('raceHud').hidden = true; $('count').hidden = true; }
    var s = CARX.s, best = null, bd = 1e9;
    // the nearest point on a road, facing along it
    for (var a = 0; a < 48; a++) for (var r = 2; r < 80; r += 4) {
      var x = s.x + Math.cos(a / 48 * Math.PI * 2) * r, z = s.z + Math.sin(a / 48 * Math.PI * 2) * r;
      if (world.isRoad(x, z) && !world.collide(x, z, 1.4).hit) { if (r < bd) { bd = r; best = { x: x, z: z }; } break; }
    }
    if (!best) best = { x: L.HOMECAR.x, z: L.HOMECAR.z };
    s.x = best.x; s.z = best.z; s.vx = s.vz = 0; s.roll = s.pitch = 0; place(); toast(tr('Car reset'));
  }
  var thud = 0;
  function drive(dt) {
    var inp = { thr: 0, steer: 0, hand: false };
    inp.thr = (keys.w || keys.arrowup || tbtn.tGas ? 1 : 0) - (keys.s || keys.arrowdown || tbtn.tBrake ? 1 : 0);
    if (!tbtn.tGas && !tbtn.tBrake && stick.id != null) inp.thr = Math.abs(stick.y) > 0.3 ? -stick.y : inp.thr;
    inp.steer = (keys.d || keys.arrowright ? 1 : 0) - (keys.a || keys.arrowleft ? 1 : 0) + stick.x;
    inp.steer = Math.max(-1, Math.min(1, inp.steer));
    inp.hand = !!(keys[' '] || tbtn.tHand);
    var s = CARX.s;
    if (race.run && race.run.phase === 'count') inp = { thr: 0, steer: 0, hand: true };
    s.extra = life.carCircles();
    var prev = { x: s.x, z: s.z };
    GH.Cars.step(s, CARX.st, inp, dt, world);
    core.jobs.drove(dt, { uid: CARX.uid, x: s.x, z: s.z, speed: s.speed, slip: s.slip, impact: s.impact });
    if (s.impact > 4 && thud <= 0) { Au.sfx('thud', s.impact); shake = Math.max(shake, Math.min(1, 0.3 + s.impact * 0.05)); thud = 0.3; }
    thud -= dt;
    place(dt);
    var dist = Math.hypot(s.x - prev.x, s.z - prev.z) * (s.speed < 0 ? -1 : 1);
    M.animateCar(CARX.g, dist, s.steer, s.roll, s.pitch, s.braking);
    P.x = s.x; P.z = s.z;
    Au.engine(true, s.rpm, Math.abs(inp.thr), 0.8 + CARX.st.top / 80);
    Au.skid(s.slip > 3 && Math.abs(s.speed) > 6 ? s.slip : 0);
    if (s.slip > 4 && Math.abs(s.speed) > 8 && Math.random() < 0.4) world.puff(s.x - Math.sin(s.yaw) * 1.6, 0.2, s.z - Math.cos(s.yaw) * 1.6, 1, 0xdddddd, 1.5);
  }

  // ---------- the camera
  var shake = 0, camPos = new THREE.Vector3(), camLook = new THREE.Vector3(), swoop = null, swPos = new THREE.Vector3(), swLook = new THREE.Vector3();
  // Customize: the camera goes to the car on the studio's turntable, and the picture is shifted into the part of the
  // screen the panel leaves free (left of it, or above it on an upright phone).
  function inStudio() { return tab === 'cust' && !$('panel').hidden && core.has('custom'); }
  function studioCam() {
    var w = innerWidth, h = innerHeight, r = document.querySelector('#panel .card').getBoundingClientRect(), up = r.width > w * 0.8;
    var top = up ? 110 : 0, fw = up ? w : r.left, fh = (up ? r.top : h) - top, sx = Math.round(w / 2 - fw / 2), sy = Math.round(h / 2 - top - fh / 2);
    var half = Math.tan(camera.fov * Math.PI / 360), d = Math.min(15, Math.max(2.4 + 2.9 / (half * camera.aspect * fw / w), 2.4 + 1.5 / (half * fh / h)));
    camera.setViewOffset(w, h, sx, sy, w, h);
    camera.position.set(L.STUDIO.x + 0.42 * d, 1 + 0.2 * d, L.STUDIO.z + 0.885 * d); camera.lookAt(L.STUDIO.x, 0.85, L.STUDIO.z);
  }
  function updateCam(dt) {
    var tx, ty, tz;
    if (P.mode === 'drive') {
      var s = CARX.s; tx = s.x; ty = 1.4; tz = s.z;
      cam.idle += dt;
      if (cam.idle > 1.2 && Math.abs(s.speed) > 1) { var want = s.yaw + (s.speed < -1 ? 0 : Math.PI), dy = want - cam.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2; cam.yaw += dy * Math.min(1, dt * 3); cam.pitch += (0.28 - cam.pitch) * Math.min(1, dt * 2); }
    } else { tx = P.x; ty = P.y + 1.7; tz = P.z; }
    var d = cam.dist * (P.mode === 'drive' ? 1 + Math.min(0.35, Math.abs(CARX.s.speed) / 120) : 1);
    // never inside or behind anything solid: it comes in close, or looks from higher up over the top of a wall at your back
    // (world.camPlace). Quickly there, slowly back; and where the way there would lead through a wall, at once
    var q = world.camPlace(tx, ty, tz, cam.yaw, cam.pitch, d), up = q.pitch - cam.pitch;
    cam.up += (up - cam.up) * Math.min(1, dt * (up > cam.up ? 14 : 3)); cam.at += (q.d - cam.at) * Math.min(1, dt * (q.d < cam.at ? 16 : 3));
    var pt = Math.min(1.5, cam.pitch + cam.up), fr = world.camFree(pt);
    if (fr < q.d - 0.1 && fr < Math.max(cam.at, 4)) { pt = q.pitch; cam.up = up; fr = q.d; }
    d = Math.min(cam.at, fr);
    camPos.set(tx + Math.sin(cam.yaw) * Math.cos(pt) * d, Math.max(0.8, ty + Math.sin(pt) * d), tz + Math.cos(cam.yaw) * Math.cos(pt) * d);
    // screen shake: a trauma value that decays, squared, driving smooth summed sines (never a random jump a frame)
    if (shake > 0) {
      var sk = Math.min(1, shake) * Math.min(1, shake) * (SET.shake === false ? 0 : 1), st = performance.now() / 1000;
      camPos.x += (Math.sin(st * 47) + Math.sin(st * 29.3 + 1.3)) * 0.22 * sk; camPos.y += (Math.sin(st * 41 + 2.1) + Math.sin(st * 33.7)) * 0.18 * sk;
      shake = Math.max(0, shake - dt * 1.8);
    }
    var ah = Math.max(0, pt - 0.8) * 4.5; camLook.set(tx - Math.sin(cam.yaw) * ah, ty, tz - Math.cos(cam.yaw) * ah);   // looking down from high up: further ahead, or you see only the ground you stand on
    // a new building: swing round to watch it spring up, then ease back
    if (swoop) {
      swoop.t += dt; var k = swoop.t / swoop.dur, w = k < 0.25 ? k / 0.25 : k > 0.75 ? (1 - k) / 0.25 : 1; w = w * w * (3 - 2 * w);
      var ang = Math.atan2(camPos.x - swoop.x, camPos.z - swoop.z) + (k - 0.5) * 0.5;
      swPos.set(swoop.x + Math.sin(ang) * swoop.d, swoop.h + swoop.d * 0.45, swoop.z + Math.cos(ang) * swoop.d); swLook.set(swoop.x, swoop.h * 0.6, swoop.z);
      camPos.lerp(swPos, w); camLook.lerp(swLook, w);
      if (k >= 1) swoop = null;
    }
    var stu = inStudio(); if (stu !== !!document.body.classList.contains('studio')) document.body.classList.toggle('studio', stu);
    pg.visible = !stu && P.mode === 'walk';
    // a phone upright: the goal box sits over the thumbs, and on all but the tallest it lay right over you, or the car. The picture moves up until what you steer stands clear of it
    var low = boxTop ? innerHeight / 2 * (1 + (P.mode === 'drive' ? (ty * Math.cos(pt) + CARX.st.len / 2 * Math.sin(pt)) / (d - CARX.st.len / 2) : 1.8 * Math.cos(pt) / d) / Math.tan(camera.fov * Math.PI / 360)) + 10 - boxTop : 0;
    cam.lift += (Math.max(0, Math.min(innerHeight * 0.24, low)) - cam.lift) * Math.min(1, dt * 5);
    if (stu) studioCam(); else { if (cam.lift > 0.5) camera.setViewOffset(innerWidth, innerHeight, 0, cam.lift, innerWidth, innerHeight); else if (camera.view) camera.clearViewOffset(); camera.position.copy(camPos); camera.lookAt(camLook); }
    sunOver(tx - Math.sin(cam.yaw) * 24, tz - Math.cos(cam.yaw) * 24);
    GH.dome.position.set(camPos.x, 0, camPos.z);
  }

  // ---------- interactions: what E does here
  var act = null, workSfx = 0, padWas = null, padArm = false, prevP = { x: P.x, z: P.z, mode: 'walk' };
  function near(x, z, r) { return (P.x - x) * (P.x - x) + (P.z - z) * (P.z - z) < r * r; }
  function findAction() {
    if (P.mode === 'drive') {
      var rid = race.run ? null : race.near(CARX.s.x, CARX.s.z);
      if (rid) { var rd = D.RACES.filter(function (r) { return r.id === rid; })[0]; if (race.can(rid)) return { kind: 'race', id: rid, text: tr('Start the {r}', { r: tr(rd.name) }) }; return { kind: 'info', text: tr('The {r} opens with the grandstand pad', { r: tr(rd.name) }) }; }
      return null;
    }
    // pads
    for (var id in world.pads) { var pd = world.pads[id]; if (pd.g.visible && near(pd.x, pd.z, 1.9)) return { kind: 'pad', id: id }; }
    if (near(L.REGPAD.x, L.REGPAD.z, 1.7)) return { kind: 'till' };
    // bays
    var bl = core.bayList();
    for (var i = 0; i < bl.length; i++) {
      var b = L.BAYS[i];
      if (Math.abs(P.x - b.x) < 3.2 && P.z > b.z - 3.4 && P.z < b.z + 7.2) {
        if (!bl[i].cust || !life.arrived(i)) return { kind: 'info', text: tr('Bay {n}: waiting for a car', { n: i + 1 }) };
        return { kind: 'work', bay: i, cust: bl[i].cust };
      }
    }
    if (core.has('resto') && near(L.RESTO.x, L.RESTO.z + 2, 5)) {
      if (S.resto && !core.restoreReady()) return { kind: 'restore' };
      if (core.jobs.wants('stage') && S.auto.resto && core.staffCount('restorer')) return { kind: 'info', text: tr('The next wreck is on its way') };   // (no panel in the middle of a job of today)
      return { kind: 'panel', tab: 'resto', text: S.resto ? tr('Finish the restoration') : tr('Buy a wreck to restore') };
    }
    if (near(world.barnDoor.x, world.barnDoor.z, 3.4)) return core.barn.open() ? { kind: 'barn', text: core.barn.crates() ? tr('Work on the wreck in the old barn') : tr('Look into the old barn') } : { kind: 'info', text: tr('The old barn is nailed shut. This opens it: {p}', { p: tr(PAD[D.BARN.need].name) }) };
    var buyer = life.buyerNear(P.x, P.z, 2.6);
    if (buyer && buyer.ready) return { kind: 'sell', buyer: buyer.buyer };
    if (core.has('custom') && near(L.STUDIO.x, L.STUDIO.z + 3, 5)) return { kind: 'panel', tab: 'cust', text: tr('Customize a car') };
    if (core.has('show') && near(L.DESK.x, L.DESK.z + 1.5, 2.8)) return { kind: 'panel', tab: 'deal', text: tr('Dealer desk') };
    if (CARX && near(CARX.s.x, CARX.s.z, 3.4)) return { kind: 'enter', text: tr('Get in the {c}', { c: CAR[CARX.id].name }) };
    if (core.has('gallery') && Math.abs(P.x - L.GALLERY.x) < L.GALLERY.w / 2 && Math.abs(P.z - L.GALLERY.z) < L.GALLERY.d / 2) {
      var sg = pct(core.showGain());
      return sg ? { kind: 'show', text: tr('Show your best cars: +{p}% on everything', { p: sg }) } : { kind: 'panel', tab: 'cars', text: tr('Choose the cars on show') };
    }
    return null;
  }
  function jobName(id) { var j = D.JOBS.filter(function (x) { return x.id === id; })[0]; return j ? tr(j.name) : id; }
  // where the player is working by hand: for a job of today the crew steps back there (js/jobs.js)
  function mine() {
    if (P.mode === 'drive') return '';
    for (var i = 0; i < core.bays(); i++) { var b = L.BAYS[i]; if (Math.abs(P.x - b.x) < 3.2 && P.z > b.z - 3.4 && P.z < b.z + 7.2) return 'bay:' + i; }
    if (core.has('resto') && near(L.RESTO.x, L.RESTO.z + 2, 5)) return 'resto';
    return core.has('show') && (near(L.DESK.x, L.DESK.z, 20) || life.buyerNear(P.x, P.z, 14)) ? 'show' : '';
  }
  function doActions(dt) {
    act = findAction(); core.mine = mine();
    P.work = false;
    var wasDrive = P.mode === 'drive';
    var txt = '', prog = -1, short = false;
    var key = document.body.classList.contains('touch') ? '' : '<kbd>E</kbd> ';
    if (act) {
      if (act.kind === 'pad') {
        var p = PAD[act.id], st = core.padState(act.id), cost = core.padCost(act.id);
        short = st === 'open' && S.cash < cost;
        if (st === 'locked') txt = esc(tr(p.name)) + ' · ' + tr('needs reputation level {n}', { n: p.lvl });
        else txt = key + '<b>' + esc(tr(p.name)) + '</b> ' + money(cost) + ' · ' + esc(padDesc(p));
        var entered = padWas !== act.id; padWas = act.id;
        // you walked onto it (it did not appear under you, and you did not just climb out of a car): it may buy, now or
        // when the cash comes in while you wait on it. One go each time you step on.
        var pw = world.pads[act.id];
        if (entered) padArm = P.mode === 'walk' && prevP.mode === 'walk' && Math.hypot(prevP.x - pw.x, prevP.z - pw.z) >= 1.9 && Math.hypot(prevP.x - P.x, prevP.z - P.z) < 4;
        var step = SET.walk && padArm && st === 'open' && S.cash >= cost && !(window.TycoonShop && TycoonShop.isOpen && TycoonShop.isOpen());   // never behind the shop, where a pack for it may be on its way
        if (st === 'open' && (step || ePressed || (SET.walk && entered && !p.big && S.cash < cost))) { if (step || S.cash >= cost) padArm = false; tryBuy(act.id); }
      } else { padWas = null; padArm = false; }
      if (act.kind === 'till') { txt = S.till > 0 ? tr('Collecting the register') : tr('Cash register: empty'); if (S.till > 0) collect(); }
      if (act.kind === 'work') {
        var c = act.cust, j = D.JOBS.filter(function (x) { return x.id === c.job; })[0];
        txt = key + (eHeld ? tr('Working: {j}', { j: jobName(c.job) }) : tr('Hold to work: {j}', { j: jobName(c.job) })) + (c.vip ? ' · VIP' : '');
        prog = c.work / j.work;
        if (eHeld) {
          var r = core.work(act.bay, dt); P.work = true; prog = Math.max(0, r);
          var b = L.BAYS[act.bay]; P.yaw = Math.atan2(b.x - P.x, b.z - P.z);
          workSfx -= dt; if (workSfx <= 0) { workSfx = c.job === 'wash' || c.job === 'polish' || c.job === 'paint' ? 0.28 : 0.22; Au.sfx(c.job === 'wash' || c.job === 'paint' ? 'spray' : 'wrench'); jobFx(act.bay, c.job); }
        }
      }
      if (act.kind === 'restore') {
        var need = core.restoreNeed() * D.RESTORE[Math.min(4, S.resto.stage)].work;
        txt = key + (eHeld ? tr('Restoring: {s}', { s: tr(D.RESTORE[S.resto.stage].name) }) : tr('Hold to restore: {s}', { s: tr(D.RESTORE[S.resto.stage].name) }));
        if (!S.resto.paid && S.cash < core.stageParts()) txt = tr('Parts for this stage cost {m}', { m: money(core.stageParts()) });
        prog = S.resto.work / need;
        if (eHeld) { core.restoreWork(dt); P.work = true; P.yaw = Math.atan2(L.RESTO.x - P.x, L.RESTO.z - P.z); workSfx -= dt; if (workSfx <= 0) { workSfx = 0.25; Au.sfx(S.resto.stage === 3 ? 'spray' : 'wrench'); world.puff(L.RESTO.x, 1, L.RESTO.z, 2, S.resto.stage === 3 ? 0xff7a1a : 0xffd070, 3); } }
        if (ePressed && !eHeld) openPanel('resto');
      }
      if (act.kind === 'sell') { txt = key + tr('Close the deal'); if (ePressed) { var amt = core.sellTo(act.buyer); if (amt) { Au.sfx('cash'); } } }
      if (act.kind === 'panel') { txt = key + esc(act.text); if (ePressed) openPanel(act.tab); }
      if (act.kind === 'show') { txt = key + esc(act.text); if (ePressed) { showBest(); save(); dirtyPanel = true; } }
      if (act.kind === 'barn') { txt = key + esc(act.text); if (ePressed) openBarn(); }
      if (act.kind === 'enter') { txt = key + esc(act.text); if (ePressed) enterCar(); }
      if (act.kind === 'race') { txt = key + esc(act.text) + (document.body.classList.contains('touch') ? '' : ' · <kbd>F</kbd> ' + tr('get out')); if (ePressed) startRace(act.id); }
      else if (wasDrive && ePressed) exitCar();
      if (act.kind === 'info') txt = esc(act.text);
    } else { padWas = null; padArm = false; if (wasDrive && ePressed) exitCar(); }
    ePressed = false; prevP.x = P.x; prevP.z = P.z; prevP.mode = P.mode;
    var pr = $('prompt');
    if (txt) { pr.hidden = false; if (pTxtLast !== txt) { $('pTxt').innerHTML = txt; pTxtLast = txt; } $('pBar').hidden = prog < 0; if (prog >= 0) $('pFill').style.width = Math.min(100, prog * 100) + '%'; }
    else pr.hidden = true;
    $('pCash').hidden = !(txt && short && shopOn);
    if (!$('pCash').hidden) { pcPad = act.id; var po = offerFor('pad', act.id), pl = po ? tr('Buy now') + ' ' + po.price : tr('Get cash'); if ($('pCash').textContent !== pl) $('pCash').textContent = pl; } else pcPad = null;
    $('pAdW').hidden = !(txt && short);   // the Free cash ad button inside shows only while an ad is ready
    document.body.classList.toggle('canact', !!act && act.kind === 'race');
  }
  var pTxtLast = '';
  function jobFx(bay, job) {
    var b = L.BAYS[bay], col = { wash: 0xffffff, tire: 0x555555, repair: 0xffb040, polish: 0xfff6c0, body: 0xffb040, paint: 0x5fc3e8, tune: 0xff7a1a, detail: 0xfff6c0, lux: 0xd8b04a, hyper: 0x29d3d0 }[job] || 0xffffff;
    world.puff(b.x + (Math.random() - 0.5) * 2, 0.8 + Math.random(), b.z + 1.5, 2, col, 2);
  }
  function tryBuy(id) {
    var p = PAD[id], cost = core.padCost(id);
    if (S.cash < cost) { Au.sfx('deny'); if (!offerFor('pad', id)) toast(tr('You need {m} more: {p}', { m: money(cost - S.cash), p: tr(p.name) })); return; }   // with Buy now under the prompt, no toast
    if (p.big) {
      confirmDlg(id === D.CUP.id ? tr('Win the {c}?', { c: p.name }) : (window.BackRoomLang && BackRoomLang.get() === 'es' ? '¿' : '') + tr(p.name) + '?', esc(padDesc(p)) + '<br><br><b>' + money(cost) + '</b>', tr(id === D.CUP.id ? 'Win it' : 'Build it'), function () { buyNow(id); });
      return;
    }
    buyNow(id);
  }
  // the name of the n-th Grand Cup, in the player's language already: twelve of them, then again as II, III and so on
  function cupName(n) { var k = D.CUPS.length, r = Math.floor((n - 1) / k); return tr(D.CUPS[(n - 1) % k].name) + (r ? ' ' + (['II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'][r - 1] || r + 1) : ''); }
  function buyNow(id) {
    var r = core.buy(id), big = !!PAD[id].big, dv = id === D.CUP.id ? 0 : core.divisionRate(id);
    if (!r.ok) { Au.sfx('deny'); toast(tr(r.why)); return; }
    if (id === D.CUP.id) {   // a Grand Cup: fireworks over the arena, and one more gold cup on its steps
      var won = cupName(S.cups); PAD.cup.name = cupName(S.cups + 1); world.sync(core, 0.2); var aa = world.A.arena; Au.sfx('fanfare'); buzz([20, 40, 60]); save(); dirtyPanel = true;
      for (var q = 0; q < 5; q++) setTimeout(function () { world.confetti(aa[0] + (Math.random() - 0.5) * 16, 12 + Math.random() * 6, aa[1] + (Math.random() - 0.5) * 16, 50, 7); Au.sfx('pop'); }, 200 + q * 260);
      if (P.mode === 'walk' && !anyOverlay()) swoop = { t: 0, dur: 2.4, x: aa[0], z: aa[1], h: 9, d: 34 };
      banner(won, tr('All income x{n}, for good', { n: fmtX(1 + D.CUP.per * S.cups) }), 'gold'); return;
    }
    // the party: the building springs up after a beat while the camera swoops round to watch, confetti, fanfare
    world.lastBuilt = null; world.sync(core, 0.45);
    var pd = world.pads[id], at = world.lastBuilt ? new THREE.Box3().setFromObject(world.lastBuilt.g) : null, c = at ? at.getCenter(new THREE.Vector3()) : null;
    var fx = c ? c.x : pd ? pd.x : P.x, fz = c ? c.z : pd ? pd.z : P.z, size = at ? Math.max(4, Math.min(30, Math.max(at.max.x - at.min.x, at.max.z - at.min.z))) : 4;
    Au.sfx('pop'); setTimeout(function () { Au.sfx('fanfare'); }, 380);
    world.confetti(fx, 3, fz, 60, 4); world.sparkle(fx, 1.5, fz, 24, null, 1.4);
    // only a big building takes the camera; small pads pop up where you stand, so quick buying never loses your view
    if (big && P.mode === 'walk' && !anyOverlay()) swoop = { t: 0, dur: 2.4, x: fx, z: fz, h: Math.max(2, size * 0.35), d: Math.max(9, size * 1.25) };
    shake = Math.max(shake, big ? 0.75 : 0.45); buzz([20, 40, 60]);
    // some pads are a person to hire or a district to open, not a thing that was built
    var area = { coast: 'Harbor Row', valley: 'Motor Valley' }[id];
    if (big) banner(tr(area ? 'New district!' : 'New building!'), (area || tr(PAD[id].name)) + (dv > 0 ? ' · +' + money(dv) + '/s' : ''), 'gold'); else if (PAD[id].hire) toast(tr('Hired: {r}', { r: tr(STAFF_NAME[PAD[id].hire]) }), 'gold'); else toast(tr('Built: {p}', { p: tr(PAD[id].name) }), 'gold');
    var nc = D.CARS.filter(function (c) { return c.pad === id && core.carOpen(c.id) && !core.owns(c.id); })[0];   // a dear car comes up for sale with its building
    if (nc) setTimeout(function () { toast(tr('New car for sale: {c}, {m}. +{p}% on everything', { c: nc.name, m: money(core.carPrice(nc.id)), p: Math.round(D.CAR_BONUS * 100) }), 'gold'); }, big ? 3200 : 1200);
    if ((id === 'gallery' || id === 'tower') && core.showGain() > 0) setTimeout(function () { var g = pct(core.showGain()); if (g) toast(tr('Put your best cars on show in the Cars menu: +{p}% on everything', { p: g }), 'gold'); }, nc ? 5200 : 3200);
    save(); dirtyPanel = true;
  }
  function collect() { var a = core.collect(); if (a > 0) { Au.sfx('till'); floatText('+' + money(a), L.REG.x, 2.6, L.REG.z, 'big'); coinsFrom3D(L.REG.x, 1.4, L.REG.z, Math.min(16, 5 + Math.round(Math.log(1 + a))), 0); world.sparkle(L.REG.x, 1.6, L.REG.z, 14); buzz(25); } }

  // ---------- the old barn: the wrecks you rebuild by hand (rules js/barn.js, the work js/barnview.js)
  var barnV = GH.BarnView({
    renderer: renderer, core: core, el: $('barn'), tr: tr, money: money, sfx: function (n, x) { Au.sfx(n, x); }, buzz: buzz, done: save, engine: function (on, rpm, load) { Au.engine(on, rpm, load); },
    drive: function (id) {   // out through the doors in the car you just finished
      var c = S.cars.filter(function (x) { return x.id === id; })[0], d = world.barnDoor; if (!c) return;
      spawnCar(c.uid, d.x + 1.5, d.z, Math.PI / 2); P.x = d.x; P.z = d.z; enterCar(); save();
    }
  });
  function padDesc(p) { return tr(p.desc) + (p.id === D.BARN.need && !core.barn.open() ? ' ' + tr('It also opens the old barn.') : ''); }
  function openBarn() { if (barnV.open()) { barnMute = 0; keys = {}; eHeld = false; $('prompt').hidden = true; freeMouse(); Au.sfx('door'); } }

  // ---------- races
  function startRace(id) {
    if (!race.start(id, CARX.s, CARX.id)) { toast(tr('Not open yet')); return; }
    place(); cam.yaw = CARX.s.yaw + Math.PI; cam.idle = 2;
    $('raceHud').hidden = false; $('count').hidden = false;
  }
  function raceTick(dt) {
    var ev = race.update(dt, CARX.s); if (race.run && race.run.phase === 'count') place();
    if (ev) {
      if (ev.beep) { $('count').textContent = ev.beep; Au.sfx('beep', ev.beep); }
      if (ev.go) { $('count').textContent = tr('GO!'); Au.sfx('beep', 0); setTimeout(function () { $('count').hidden = true; }, 700); }
      if (ev.cp) Au.sfx('cp');
      if (ev.lap) { Au.sfx('cp'); toast(tr('Lap {n}', { n: ev.lap })); }
      if (ev.done !== undefined) finishRace(ev);
    }
    if (race.run && race.run.phase === 'run') {
      var r = race.run, n = r.c.cps.length;
      $('rTime').textContent = r.t.toFixed(2);
      $('rCp').innerHTML = (r.next % n + 1) + '/' + n + (r.def.laps > 1 ? ' <small>' + tr('lap {a}/{b}', { a: r.lap + 1, b: r.def.laps }) + '</small>' : '');
    }
  }
  var MEDAL = [['No medal', '#8d939b'], ['Bronze', '#b0743a'], ['Silver', '#8d9aa8'], ['Gold', '#d8b04a']];
  function finishRace(ev) {
    $('raceHud').hidden = true; $('count').hidden = true;
    var r = ev.done;
    if (!r) { toast(tr('That run did not count')); return; }
    Au.sfx(r.medal ? 'win' : 'done');
    var def = D.RACES.filter(function (x) { return x.id === ev.id; })[0];
    var html = '<h2>' + esc(tr(def.name)) + '</h2><div class="big">' + r.time.toFixed(2) + ' s</div>' +
      '<div><span class="medal" style="background:' + MEDAL[r.medal][1] + '">' + tr(MEDAL[r.medal][0]) + '</span> ' + (r.pb ? '<b>' + tr('New best time!') + '</b>' : tr('Best: {t} s', { t: S.races[ev.id].best.toFixed(2) })) + '</div>' +
      '<p>' + tr('Prize: {m}', { m: money(r.prize) }) + (r.first ? ' (' + tr('first finish x3') + ')' : '') + '</p>' +
      '<p class="note">' + tr('Gold {g} s · Silver {s} s · Bronze {b} s', { g: def.gold, s: def.silver, b: def.bronze }) + '</p>' +
      (r.gift ? '<p><b>' + tr('You won the {c}! It is in your Cars.', { c: CAR[r.gift].name }) + '</b></p>' : '') +
      '<div class="acts"><button class="btn ghost" id="rAgain" type="button">' + tr('Race again') + '</button><button class="btn gold" id="rOk" type="button">' + tr('Nice') + '</button></div>';
    showDlg(html);
    $('rOk').onclick = closeDlg; $('rAgain').onclick = function () { closeDlg(); startRace(ev.id); };
    save();
  }

  // ---------- toasts, floating money, HUD
  var pic = TycoonIcons.html; TycoonIcons.page();   // the little pictures: emoji in the texts, drawn by ../tycoon-icons.js
  function toast(msg, cls) {
    var box = $('toasts');
    for (var i = 0; i < box.children.length; i++) if (box.children[i]._msg === msg) return;   // the same words already showing
    var t = document.createElement('div'); t.className = 'toast' + (cls ? ' ' + cls : ''); t._msg = msg; t.innerHTML = pic(esc(msg));
    box.appendChild(t); while (box.children.length > 2) box.removeChild(box.firstChild);
    setTimeout(function () { t.style.transition = 'opacity .4s'; t.style.opacity = 0; setTimeout(function () { t.remove(); }, 420); }, 2600);
  }
  var floats = [], fv = new THREE.Vector3(), jobLn = $('jobLn'), offLimits = [];   // offLimits: the cards on screen that money pops stay out of (hud)
  // cls: true or 'gold' for staff/till money, 'big' for your own pay, 'lucky' for a lucky tip
  function floatText(text, x, y, z, cls) {
    if ((cls === true || cls === 'crew') && (floats.length >= 5 || (P.x - x) * (P.x - x) + (P.z - z) * (P.z - z) > 26 * 26)) return;
    var el = document.createElement('div'); el.className = 'float' + (cls === true ? ' gold' : cls ? ' ' + cls : ''); el.innerHTML = pic(esc(text)); $('floats').appendChild(el);
    var life = cls === 'big' || cls === 'lucky' ? 1.8 : 1.4;
    floats.push({ el: el, x: x, y: y, z: z, t: 0, life: life }); if (floats.length > 14) { floats[0].el.remove(); floats.shift(); }
  }
  // money that comes in at one place: while the last "+$" there is still low the new one is added to it, as two on top of each other can't be read
  function pay(amt, x, y, z, cls, ico) {
    var f = floats.filter(function (q) { return q.sum && q.x === x && q.z === z && q.cls === cls && q.t < 0.7; })[0];
    if (f) { f.sum += amt; f.el.innerHTML = pic((ico || '') + '+' + esc(money(f.sum))); f.w = 0; f.t = Math.min(f.t, 0.12); return; }
    var n = floats.length, last = floats[n - 1]; floatText((ico || '') + '+' + money(amt), x, y, z, cls); f = floats[floats.length - 1]; if (f && f !== last) { f.sum = amt; f.cls = cls; }
  }
  function updateFloats(dt) {
    floats = floats.filter(function (f) {
      f.t += dt; fv.set(f.x, f.y + Math.min(f.t, 0.5) * 2.2 + f.t * 0.6, f.z).project(camera);
      if (fv.z > 1 || f.t > f.life) { f.el.remove(); return false; }
      if (!f.w) { f.w = f.el.offsetWidth / 2 + 3; f.h = f.el.offsetHeight / 2; }
      var x = (fv.x + 1) / 2 * innerWidth, y = (1 - fv.y) / 2 * innerHeight;
      offLimits.forEach(function (o) { if (x + f.w > o.left && x - f.w < o.right && y + f.h > o.top && y - f.h < o.bottom) { y = o.bottom + f.h; f.life = Math.min(f.life, f.t + 0.3); } });   // it stops under the card and fades, so they don't pile up there
      if (x > -f.w && x < innerWidth + f.w) x = Math.max(f.w + 4, Math.min(innerWidth - f.w - 4, x));   // half over the edge of the screen: it comes in
      f.el.style.left = x + 'px'; f.el.style.top = y + 'px'; f.el.style.opacity = Math.min(1, (f.life - f.t) * 2.5);
      return true;
    });
  }
  function bumpCash() { var c = $('cash'); c.classList.remove('pop'); void c.offsetWidth; c.classList.add('pop'); }
  // a little buzz on phones for the good moments
  function buzz(p) { if (!document.body.classList.contains('touch') || !navigator.vibrate) return; try { navigator.vibrate(p); } catch (e) {} }
  // coins that burst out of a spot on screen and fly into the cash counter, ticking it up as they land
  var coinN = 0, reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  function coinsFrom(sx, sy, n, pitch) {
    var r = $('cash').getBoundingClientRect(), tx = r.left + 26, ty = r.top + r.height / 2, layer = $('coins');
    n = Math.min(n, 18 - coinN); if (reduced) n = Math.min(n, 1);
    for (var i = 0; i < n; i++) (function (i) {
      var el = document.createElement('div'); el.className = 'coin'; layer.appendChild(el); coinN++;
      var a = Math.random() * Math.PI * 2, burst = 30 + Math.random() * 50, bx = sx + Math.cos(a) * burst, by = sy + Math.sin(a) * burst - 30, dur = 520 + i * 45 + Math.random() * 120;
      var an = el.animate([
        { transform: 'translate(' + sx + 'px,' + sy + 'px) scale(.4)' },
        { transform: 'translate(' + bx + 'px,' + by + 'px) scale(1.15)', offset: 0.32 },
        { transform: 'translate(' + (tx + (bx - tx) * 0.35) + 'px,' + (Math.min(by, ty) - 30) + 'px) scale(1)', offset: 0.7 },
        { transform: 'translate(' + tx + 'px,' + ty + 'px) scale(.7)' }
      ], { duration: dur, easing: 'cubic-bezier(.45,.05,.6,1)', fill: 'forwards' });
      an.onfinish = function () { el.remove(); coinN--; bumpCash(); if (i % 2 === 0) Au.sfx('tink'); };
    })(i);
  }
  var cv3 = new THREE.Vector3();
  function coinsFrom3D(x, y, z, n, pitch) { cv3.set(x, y, z).project(camera); if (cv3.z > 1) { bumpCash(); return; } coinsFrom((cv3.x + 1) / 2 * innerWidth, (1 - cv3.y) / 2 * innerHeight, n, pitch); }
  function coinsFromEl(el, n) { var r = el.getBoundingClientRect(); coinsFrom(r.left + r.width / 2, r.top + r.height / 2, n); }
  // big words in the middle of the screen for level-ups, new buildings and lucky customers
  var bnT = null, bnQ = [];
  function banner(big, small, cls) {
    if (bnT) { bnQ.push([big, small, cls]); return; }
    var b = $('banner'); $('bnT').textContent = big; $('bnS').textContent = small || ''; $('bnS').hidden = !small;
    b.className = (cls || '') + ' in'; b.hidden = false; document.body.classList.add('bn');
    bnT = setTimeout(function () { b.className = (cls || '') + ' out'; bnT = setTimeout(function () { b.hidden = true; bnT = null; document.body.classList.remove('bn'); if (bnQ.length) banner.apply(null, bnQ.shift()); }, 360); }, 1900);
  }
  // the cash counter rolls up to the real number instead of jumping
  var shownCash = S.cash, cashTxt = '', wbHold = false;
  function rollCash(dt) {
    if (wbHold && !$('dlg').hidden) return;   // the welcome-back money rolls in when you press Collect
    var d = S.cash - shownCash; shownCash = Math.abs(d) < 1 || d < 0 ? S.cash : shownCash + d * Math.min(1, dt * 7) + Math.sign(d) * 0.5;
    var tx = T.fmt(Math.floor(shownCash)); if (tx !== cashTxt) { cashTxt = tx; $('cashN').textContent = tx; }
  }
  var hudT = 0, lastObj = '', guideTarget = null, foundTold = -1, foundHeld = 0, foundAt = 0, foundUp = false, founding = false, objTouch = false;
  function fmtX(n) { return n >= 100 ? T.fmt(Math.round(n)) : n >= 10 ? n.toFixed(0) : n.toFixed(1); }
  function hud(dt) {
    hudT -= dt; if (hudT > 0) return; hudT = 0.12;
    $('rate').textContent = '+' + money(core.income()) + '/s';
    // the Founder chip: shows once founding a new company is worth it, and says what it would give
    // "New company ready" lets a big building you can pay for go first, for ten minutes at most: somebody who does not want it is not kept waiting
    var fi = core.foundInfo(), fo = $('found'), show = fi.worth;
    if (show && foundTold !== S.cycleN && foundHeld < 600 && core.foundFirst()) { show = false; foundHeld += (performance.now() - foundAt) / 1000 < 2 ? (performance.now() - foundAt) / 1000 : 0; } foundAt = performance.now(); foundUp = show;
    if (fo.hidden !== !show) { fo.hidden = !show; if (show && foundTold !== S.cycleN) { foundTold = S.cycleN; Au.sfx('level'); banner(tr('New company ready'), tr('It would earn {n} times as much', { n: fmtX(fi.gain) }), 'gold'); } }
    if (show) { var ft = tr('New company: x{n} income', { n: fmtX(fi.gain) }); if ($('foundN').textContent !== ft) $('foundN').textContent = ft; fo.classList.toggle('hot', fi.great); }
    var lv = core.repLevel(), a = D.REP_LEVELS[lv - 1], b = D.REP_LEVELS[lv];
    var rn = tr(D.REP_NAMES[lv - 1]); if ($('repName').textContent !== rn) { $('repName').textContent = rn; $('cash').title = tr('Reputation level {n}: {name}', { n: lv, name: rn }); } $('repLvl').textContent = tr('Lv {n}', { n: lv });
    $('repBar').style.width = (b ? Math.min(100, (S.rep - a) / (b - a) * 100) : 100) + '%';
    var tl = S.till > 0.5 && !core.perks.auto; $('till').hidden = !tl; if (tl) $('tillN').textContent = money(S.till);
    var bs = core.activeBoosts(), bh = bs.map(function (x) { return '<div class="chip boost">x' + T.fmt(x.mult) + ' <b>' + T.time(x.left) + '</b></div>'; }).join('');
    if ($('boosts').innerHTML !== bh) $('boosts').innerHTML = bh;
    // keep the objective card clear of the menu buttons, whatever the language and width
    var ho = $('hObj'), mr = $('hTR').getBoundingClientRect(), orr = ho.getBoundingClientRect(), hTLr = $('hTL').getBoundingClientRect();
    if (orr.top < mr.bottom && orr.bottom > mr.top) {
      var wide = 2 * (mr.left - 12 - innerWidth / 2), at = '';
      if (wide < (innerWidth >= 1100 && innerHeight >= 600 && !touchUI() ? 440 : 300)) { var x0 = Math.ceil((hTLr.right + 12) / 20) * 20, gap = mr.left - 12 - x0; if (gap > wide) { wide = gap; at = Math.round(x0 + gap / 2) + 'px'; } }   // no room in the middle of the screen: the middle of the free space
      var mw = Math.round(Math.max(150, Math.min(460, wide))) + 'px'; if (ho.style.maxWidth !== mw) ho.style.maxWidth = mw; if (ho.style.left !== at) ho.style.left = at;
    } else if (ho.style.maxWidth) { ho.style.maxWidth = ''; ho.style.left = ''; }
    var goal = core.objective(), gk = goal ? goal.id + (goal.end ? goal.n : '') + carsOf(goal) + (goal.ready && foundUp ? fmtX(fi.gain) : '') + core.objCash(goal) : 'done'; if ((gk !== lastObj || touchUI() !== objTouch) && !objBusy) { lastObj = gk; objTouch = touchUI(); drawObjectives(); }   // the wording follows the controls (E, or the USE button)
    var x2 = bs.filter(function (x) { return x.mult >= 2; }).reduce(function (m, x) { return Math.max(m, x.left); }, 0), bt = x2 > 0 ? T.time(x2) : '';
    if ($('mBoostT').textContent !== bt) $('mBoostT').textContent = bt;
    document.body.classList.toggle('racing', !!race.run); world.turn(race.run && race.run.id === 'sprint' && race.run.next === 0);
    guide(); goalBox(goal); foremanAsk();
    // menu dots: something to buy in Business, a contract to pick
    var canHire = D.STAFF.some(function (r) { return S.staff[r.id] < core.staffCap(r.id) && S.cash >= core.hireCost(r.id); }) || core.slackers().length > 0;
    var conNew = S.contracts.active.length === 0 && S.contracts.offer.length > 0 && S.stats.serve >= 5;
    document.querySelector('.mb[data-tab="staff"]').classList.toggle('alert', canHire);
    $('mAll').classList.toggle('alert', conNew || (canHire && innerWidth <= 700));
    // and the tab inside the menu that the dot is about
    var nxc = core.nextCar(), canCar = (!!nxc && nxc.open && S.cash >= nxc.price) || (core.has('gallery') && core.showGain() > 0);   // (a car to buy, or a better one for the gallery)
    document.querySelector('#tabs [data-tab="cars"]').classList.toggle('alert', canCar); if (canCar) $('mAll').classList.add('alert');
    document.querySelector('#tabs [data-tab="con"]').classList.toggle('alert', conNew); document.querySelector('#tabs [data-tab="staff"]').classList.toggle('alert', canHire);
    if (P.mode === 'drive') { $('speedo').hidden = false; $('spN').textContent = Math.round(Math.abs(CARX.s.speed) * 3.6); $('spG').textContent = tr('KM/H') + ' · ' + (CARX.s.speed < -0.5 ? 'R' : CARX.s.gear); } else $('speedo').hidden = true;
    if (!$('panel').hidden && (dirtyPanel || (panelT -= 0.12) <= 0)) freshPanel();
  }
  // THE BOX UP TOP: one card, two lines. The first is the goal. The second is whichever matters now (secondLine): the pad to save
  // for, crates at the old barn, or one of today's jobs. The next building with its price is always there: while the second line is about
  // something else, small under it (#gNext). The arrow and its distance sit in the line they are about, so nothing on screen covers them and
  // they never lead to something the box does not name. Toasts, the race clock and the prompt keep clear of it (placeBox).
  var objBusy = false;
  function goalText(o) {
    var c = o.cars ? core.stepCar() : null, fi = o.ready ? core.foundInfo() : null;
    return tr(fi && foundUp ? o.ready : touchUI() && o.touch ? o.touch : o.text, { c: c ? CAR[c.id].name : '', n: fi ? fmtX(fi.gain) : o.n || '' });
  }
  function carsOf(o) { var n = o.cars || o.n || (o.id === 'aurora' ? 12 : 0); return n ? Math.min(n, o.k ? core.objCount(o) : core.distinctOwned()) + '/' + n : ''; }
  // won: the goal just finished (an event of the core), ticked. It need not be the one on show: a race is only a suggestion, and
  // building the garage expansion used to put the tick on "try the Town Sprint"
  function drawObjectives(won) {
    var o = won ? D.OBJECTIVES.concat(D.OBJ_END).filter(function (q) { return q.id === won.id; })[0] : core.objective(); if (won && won.n) o = Object.assign({}, o, { n: won.n });   // (n: a goal that never runs out, data.js D.OBJ_END)
    var bit = !o ? '' : o.cash && !o.k ? '+' + money(won ? won.cash : core.objCash(o)) : carsOf(o);
    $('objList').innerHTML = o ? '<div class="o cur"><i></i><span>' + esc(goalText(o)) + '</span>' + (bit ? '<b>' + bit + '</b>' : '') + '</div>' : '';
    $('obj').title = tr('Next step') + (S.obj < D.OBJECTIVES.length ? ' ' + (S.obj + 1) + ' / ' + D.OBJECTIVES.length : '');
  }
  var aim = null, jobSeen = '', jobAt = -1e9;   // jobSeen, jobAt: today's jobs as they stood, and when one last moved on
  // 'pad', 'barn', 'job' or '': what the second line is about. A job you are in the middle of, then a pad you can pay for or will be able
  // to within a minute, then crates waiting at the old barn, then a job there is time for while you save up
  var barnMute = 0;   // seconds the barn's line has been up since you last went in or a crate came
  function secondLine() {
    if (race.run || objBusy) return '';
    var js = core.jobs.today().map(function (j) { return j.i + j.n; }).join('|'); if (js !== jobSeen) { if (jobSeen) jobAt = performance.now(); jobSeen = js; }
    var job = !!core.jobs.line(), a = aim && aim.pad ? core.padCost(aim.pad) : 0;
    if (job && (performance.now() - jobAt < 60000 || (P.mode === 'drive' && core.jobs.drop()))) return 'job';
    var o = core.objective(), told = !!o && o.k === 'barn';   // the goal over it is about the barn already: not twice
    if (!told && barnNew()) return 'barn';   // the barn has just opened and you have not been in: that first, for a minute and a half
    if (!told && core.barn.crates() > 0 && !(a && S.cash + core.income() * 60 >= a) && !(job && barnMute > 90)) return 'barn';   // crates wait: say so, for a minute and a half of a visit if one of today's jobs waits too
    if (aim && (!job || (a && S.cash + core.income() * 60 >= a))) return 'pad';
    return job ? 'job' : S.obj >= core.objLate ? 'pad' : '';
  }
  function barnNew() { var b = core.barn.now(); return core.barn.crates() > 0 && !!b && !b.m && !b.job && !b.nth && barnMute <= 90; }
  // how long, in words short enough for the box; '' when it is too long to be of any use
  function soon(s) { s = Math.ceil(s); return !(s < 100 * 3600) ? '' : s < 60 ? s + ' s' : s < 3600 ? Math.ceil(s / 60) + ' min' : Math.floor(s / 3600) + ' h' + (s % 3600 >= 60 ? ' ' + Math.floor(s % 3600 / 60) + ' min' : ''); }
  /* The next building in words. tx names it and its price and stays the same while you save up; st, at the right end of the line, is the
     one thing that changes: the money to go, the time to go once a mechanic earns it without you, the register, or the pad. (All of it was
     one sentence, which changed its shape every few steps and wrapped, and a percentage said what the bar under it shows.) pct: 0 to 1 */
  function nextWords() {
    var a = aim; if (!a) return { tx: tr('Everything built!'), st: '', pct: 1 };
    var id = a.pad && a.why !== 'rep' ? a.pad : a.id, c = core.padCost(id), can = S.cash >= c, t = can || !(S.staff.mechanic > 0) ? '' : soon(core.timeTo(c)), v = { p: tr(PAD[id].name), n: a.n || a.lvl, m: money(c), l: money(c - S.cash), t: t }, w = Math.min(1, S.cash / c);
    if (a.why === 'rep' || !a.pad) { var r = Math.min(1, S.rep / D.REP_LEVELS[a.lvl - 1]); return { tx: tr(a.why === 'rep' ? 'Needs reputation level {n}, then {m}' : 'Next: {p}, {m}, at reputation level {n}', v), st: Math.floor(r * 100) + '%', pct: r }; }
    return { tx: tr(a.why === 'goal' ? 'Costs {m}' : a.why === 'first' ? 'First: {p}, {m}' : 'Next: {p}, {m}', v), pct: w, can: can, go: a.why === 'goal' ? '' : tr('Ready to buy: {p}, {m}', v),
      st: can ? tr('step on its pad') : S.cash + S.till >= c && !core.perks.auto ? tr('empty the register') : t ? tr('ready in {t}', v) : tr('{l} to go', v) };
  }
  function goalBox(goal) {
    var done = !goal && !objBusy, w = second, bn = w === 'barn', pad = done || bn || w === 'pad', job = done ? !race.run && !!core.jobs.line() : w === 'job';
    $('objList').hidden = done || (!!race.run && !objBusy); $('goal').hidden = !pad || !!race.run;
    TycoonJobs.line(jobLn, core.jobs, !job);
    if (bn) {
      var bj = core.barn.now(), bt = core.barn.crates() > 1 ? tr('Old barn: {n} crates wait for you', { n: core.barn.crates() }) : tr('Old barn: a crate waits for you'), bp = bj.job + '/' + bj.of;
      if ($('goalX').textContent !== bt) $('goalX').textContent = bt; if ($('goalP').textContent !== bp) { $('goalP').textContent = bp; $('goalBar').style.width = bj.job / bj.of * 100 + '%'; } $('goal').classList.remove('full');
    } else if (pad) {
      var nw = nextWords(); if ($('goalX').textContent !== nw.tx) $('goalX').textContent = nw.tx;
      if ($('goalP').textContent !== nw.st) $('goalP').textContent = nw.st; var wd = Math.floor(nw.pct * 100) + '%'; if ($('goalBar').style.width !== wd) $('goalBar').style.width = wd;
      $('goal').classList.toggle('full', !!nw.can);
    }
    // the second line is about something else (or there is none): the next building stays in sight, small
    var nw2 = !race.run && !objBusy && aim && (bn || !pad) ? nextWords() : null, nx = nw2 ? (nw2.can && nw2.go || nw2.tx) + (nw2.st && !(nw2.can && nw2.go) ? ' \u00B7 ' + nw2.st : '') : ''; $('gNext').hidden = !nx; $('gNext').classList.toggle('can', !!(nw2 && nw2.can)); if (nx && $('gnX').textContent !== nx) $('gnX').textContent = nx;
    // the arrow goes to the line it is about: the pad's, the job's, or else the goal's (a gift box brings its own sign)
    var gEl = $('guide'), home = race.run ? $('objRow') : (guideFor === 'pad' || guideFor === 'barn') && pad ? $('gRow') : guideFor === 'job' && job ? $('jRow') : $('objList').hidden && pad ? $('gRow') : $('objRow');
    if (gEl.parentNode !== home) home.appendChild(gEl);
    // and a pad you can pay for has its small one on the line that names it: the second, or the first once the goals are done and the arrow is the job's
    var nGo = $('gnGo'), nRow = nx ? $('gNext') : $('gRow'), na = (nx || (pad && !bn && home !== nRow)) && nextAt ? Math.hypot(nextAt.x - P.x, nextAt.z - P.z) : 0; nGo.hidden = na < 4; if (nGo.parentNode !== nRow) nRow.appendChild(nGo);
    if (na >= 4) { $('gnArr').style.transform = 'rotate(' + (-(Math.atan2(nextAt.x - P.x, nextAt.z - P.z) - (cam.yaw + Math.PI)) * 180 / Math.PI) + 'deg)'; if ($('gnT').textContent !== Math.round(na) + ' m') $('gnT').textContent = Math.round(na) + ' m'; }
    $('jRow').hidden = !job; $('objRow').hidden = $('objList').hidden && !(home === $('objRow') && !gEl.hidden);
    $('obj').hidden = $('objRow').hidden && $('goal').hidden && $('jRow').hidden && !nx;
    placeBox();
  }
  // where the box is, for what sits under it (toasts, the race clock) or over it (the prompt on an upright phone), and for money pops
  // boxTop: its top edge when it lies in the lower half (a phone upright), or 0
  var boxY = '', boxTop = 0;
  function placeBox() {
    var r = $('obj').getBoundingClientRect(), st = document.documentElement.style, k = Math.round(r.bottom) + '|' + Math.round(innerHeight - r.top);
    boxTop = r.width && innerHeight > innerWidth && r.top > innerHeight * 0.25 ? r.top : 0;
    if (r.width && k !== boxY) { boxY = k; st.setProperty('--boxb', Math.round(r.bottom) + 'px'); st.setProperty('--boxt', Math.round(innerHeight - r.top) + 'px'); }
    offLimits = [$('obj'), document.querySelector('.tl-bar')].filter(function (e) { return e && e.offsetWidth; }).map(function (e) { return e.getBoundingClientRect(); }).sort(function (p, q) { return p.top - q.top; });
  }
  function objDone(e) {
    drawObjectives(e); var row = $('objList').querySelector('.o.cur');
    Au.sfx('tick'); buzz(30);
    if (row) { row.classList.add('done'); row.querySelector('i').textContent = '✓'; }
    $('obj').classList.remove('flash'); void $('obj').offsetWidth; $('obj').classList.add('flash');
    if (e.cash) { coinsFromEl(row || $('obj'), Math.min(12, 4 + Math.round(Math.log(1 + e.cash)))); }
    objBusy = true; setTimeout(function () { objBusy = false; lastObj = ''; }, 900);
  }
  // the guide arrow and the glowing trail on the ground: the place the goal is about, the pad core.aim() names, the next drop of parts,
  // or a gift box while there is nothing else. guideFor says which line of the box that is. It leads by a way you can walk or drive: the
  // arrow points to the next corner of it and the metres are the metres of it (js/way.js, wayTo below)
  var guideFor = '', second = '', nextAt = null;   // nextAt: the pad you can pay for while the arrow is about something else (a small arrow of its own, #gnGo)
  // where a car is sold: at the buyer waiting beside it, or else at the car on show, or else (nothing on show) at the desk, where you buy one
  function sellPlace() {
    var at = function (uid) { var d = life.dispSpot(uid); return d && { x: d.x - 2.4, z: d.z + 2.2 }; }, far = function (p) { return Math.hypot(p.x - P.x, p.z - P.z); };
    var free = S.buyers.filter(function (b) { return b.st !== 'deal'; }), by = (free.length ? free : S.buyers).map(function (b) { return at(b.uid); }).filter(Boolean).sort(function (p, q) { return far(p) - far(q); })[0];   // (one a salesperson talks to is taken)
    var c = S.stock.slice(0, core.displays()).filter(function (x) { return CAR[x.id].tier <= core.tierCap(); })[0];
    return by || (c && at(c.uid)) || { x: L.DESK.x, z: L.DESK.z + 1.5 };
  }
  /* Where the arrow goes for the building the box names: to its pad once you can pay for it; to the register when the rest of the money
     lies in there; and in the first minutes to a car you can fix (what: 'pay', 'till', 'fix'). Otherwise nowhere: there is nothing to do at a pad you can't pay for. */
  // which car to fix: the one you stand at, else one you have begun, else the nearest. (It was always the first bay, so the arrow sent
  // you away from the car you were working on.) ok: which bays count
  function fixBay(ok) {
    var at = mine(), rank = function (b) { return ('bay:' + b.i === at ? 0 : b.cust.me > 0 ? 1 : 2) * 1000 + Math.hypot(L.BAYS[b.i].x - P.x, L.BAYS[b.i].z - P.z); };
    return core.bayList().filter(function (b) { return b.cust && ok(b); }).sort(function (p, q) { return rank(p) - rank(q); })[0] || null;
  }
  function padPlace() {
    var c = core.padCost(aim.pad), p = world.pads[aim.pad];
    if (S.cash >= c) return p && p.g.visible ? { what: 'pay', at: p } : null;
    if (S.cash + S.till >= c && !core.perks.auto) return { what: 'till', at: L.REGPAD };
    var b = core.settled() ? null : fixBay(function (x) { return !x.staffed; });
    return b ? { what: 'fix', at: L.BAYS[b.i] } : null;
  }
  // the place of the job on the second line, while you are on foot (behind the wheel only the parts have one)
  function jobPlace() {
    var j = core.jobs.line(), d = j && j.i && core.jobs.def(j.i); if (!d || P.mode === 'drive') return null;
    if (d.on === 'fix') { var b = fixBay(function () { return true; }); return L.BAYS[b ? b.i : 0]; }
    if (d.on === 'stage') return { x: L.RESTO.x, z: L.RESTO.z + 2 };
    if (d.on === 'race') return L.RACES[j.i === 'ridge' ? 'ridge' : 'sprint'].start;
    if (d.on === 'gift') return core.gift && world.giftAt ? world.giftAt : null;
    if (d.on === 'sell') return sellPlace();
    if (d.on === 'custom') return { x: L.STUDIO.x, z: L.STUDIO.z + 3 };
    return CARX ? CARX.s : L.HOMECAR;   // parts, drifting and metres: in the car
  }
  // a goal done on a button and not in the town: the button
  function goalButton(o) {
    if (anyOverlay() || race.run || !o) return null;
    if (o.id === 'upgrade') return [document.querySelector('.mb[data-tab="biz"]'), $('mAll')].filter(function (e) { return e.offsetWidth; })[0] || null;
    if (o.id === 'train' || (o.id === 'staff' && core.has('staff'))) return document.querySelector('.mb[data-tab="staff"]');
    return o.ready && !$('found').hidden && $('found').offsetWidth ? $('found') : null;
  }
  /* With nothing to buy, no job and no gift box the arrow used to point nowhere, which was most of a late visit. After a few seconds of
     that it leads to what your own hands are worth something at (D.HAND, D.LUCKY): the golden car, a helper who dozed off with no foreman
     about, or the nearest bay; with a little picture, because the box is about something else. Not while you work, drive or are far away. */
  var bored = -1;
  function workPlace() {
    var now = S.time; if (core.mine || P.mode !== 'walk' || !core.settled()) { bored = now; return null; }
    if (bored < 0 || bored > now) bored = now;
    var bl = core.bayList(), far = function (b) { return Math.hypot(L.BAYS[b.i].x - P.x, L.BAYS[b.i].z - P.z); }, gold = bl.filter(function (b) { return b.cust && b.cust.lucky && !b.staffed; })[0];   // (a mechanic has it done before you are there)
    if (gold) return { at: L.BAYS[gold.i], pic: '\u2B50 ' };
    var sk = !(S.staff.foreman > 0) && core.slackers()[0], him = sk && life.helperAt(sk.key); if (him) return { at: him, pic: '\uD83D\uDCA4 ' };
    if (now - bored < 8) return null;
    var b = bl.sort(function (p, q) { return far(p) - far(q); })[0]; return b && far(b) < 70 ? { at: L.BAYS[b.i], pic: '\uD83D\uDD27 ' } : null;
  }
  var lit = null;
  function light(el) { if (el === lit) return; if (lit) lit.classList.remove('here'); if (el) el.classList.add('here'); lit = el; }
  function guide() {
    var o = core.objective(), t = null; aim = core.aim(); second = secondLine(); guideFor = 'goal';
    var gb = goalButton(o), race1 = !(aim && aim.ready); light(gb); if (o && o.ready && (aim && aim.ready || second)) gb = null;   // (the gold button only glows while there is a place to go to)
    // race1: a race is only a suggestion, so a pad you can pay for has the arrow first
    var dp = core.jobs.drop(), jb = dp && P.mode === 'drive';   // the next box of parts (js/jobs.js)
    if (race.run) t = race.target();
    else if (jb) { t = dp; guideFor = 'job'; }
    else if (second === 'barn' && barnNew()) { t = world.barnDoor; guideFor = 'barn'; gb = null; }   // just opened: the arrow goes there first
    else if (o) {
      if (o.id === 'serve1' || o.id === 'serve10' || o.id === 'combo' || o.id === 'lucky') { var bl = fixBay(function (b) { return !b.staffed && (o.id !== 'lucky' || b.cust.lucky); }); if (bl) t = L.BAYS[bl.i]; }
      if (o.id === 'gift') t = core.gift && world.giftAt ? world.giftAt : null;
      if (o.id === 'drive') t = P.mode === 'drive' ? null : CARX.s;
      if (o.id === 'collect') t = L.REGPAD;
      if (o.id === 'sprint' && race1) t = L.RACES.sprint.start;
      if (o.id === 'wake') { var sk = core.slackers()[0]; t = sk ? life.helperAt(sk.key) : null; }
      if (o.id === 'ridge' && core.has('track') && race1) t = L.RACES.ridge.start;
      if (o.id === 'custom' && core.has('custom')) t = L.STUDIO;
      if (o.id === 'sell1' && core.has('show')) t = sellPlace();
      if (o.id === 'restore1' && core.has('resto')) t = L.RESTO;
      if (o.k === 'barn' && core.barn.crates() > 0) t = world.barnDoor;   // (it is about the barn, so the arrow is too)
    }
    // no place of its own: a pad, if the box names it (the goal's own pad, or the one on the second line)
    var pp = aim && aim.pad && aim.why !== 'rep' ? padPlace() : null;
    if (!t && !gb && !race.run && pp && (second === 'pad' || (aim.why === 'goal' && pp.what === 'pay'))) { t = pp.at; guideFor = second === 'pad' ? 'pad' : 'goal'; }
    if (!t && second === 'barn') { t = world.barnDoor; guideFor = 'barn'; }
    if (!t && !gb && !race.run && second === 'job') { t = jobPlace(); guideFor = 'job'; }
    if (!t && !gb) guideFor = 'goal';
    var gift = !t && !gb && !race.run && P.mode === 'walk' && !!(core.gift && world.giftAt); if (gift) t = world.giftAt;
    var work = !t && !gb && !race.run ? workPlace() : null; if (work) t = work.at; else if (t) bored = S.time;
    guideTarget = t; guidePic = gift ? '\uD83C\uDF81 ' : work ? work.pic : pp && t === pp.at && pp.what === 'fix' ? '\uD83D\uDD27 ' : pp && t === pp.at && pp.what === 'till' ? '\uD83E\uDE99 ' : ''; nextAt = pp && pp.what === 'pay' && t !== pp.at ? pp.at : null;
    var gEl = $('guide');
    if (!t && gb) {   // up, down or across the screen to the button
      gEl.hidden = false; var r = gb.getBoundingClientRect(), g = gEl.getBoundingClientRect();
      $('gArr').style.transform = 'rotate(' + (Math.atan2(r.left + r.width / 2 - g.left - g.width / 2, g.top + g.height / 2 - r.top - r.height / 2) * 180 / Math.PI) + 'deg)';
      $('gTxt').textContent = ''; return;
    }
    if (!t || Math.hypot(t.x - P.x, t.z - P.z) < 4) { gEl.hidden = true; return; }
    gEl.hidden = false; if (!wayNow) wayTo(0);
  }
  /* The way to the place, every frame: the search itself takes a few frames and is done again only when something changed (js/way.js).
     The arrow turns to the next corner and the trail on the ground goes round with it, for a car in the middle of the road. */
  var guidePic = '', wayNow = null, finder = GH.Way(world); finder.warm();
  function wayTo(dt) {
    var t = guideTarget && !anyOverlay() ? guideTarget : null, car = P.mode === 'drive';
    if (!t || (!car && t === (CARX && CARX.s) && near(t.x, t.z, 4))) { wayNow = null; world.trail([], 0); return; }
    wayNow = finder.go(P.x, P.z, t, car, dt);
    var ang = Math.atan2(wayNow.next.x - P.x, wayNow.next.z - P.z) - (cam.yaw + Math.PI), tx = guidePic + Math.round(wayNow.len) + ' m';
    $('gArr').style.transform = 'rotate(' + (-ang * 180 / Math.PI) + 'deg)'; if ($('gTxt').textContent !== tx) $('gTxt').textContent = tx;
    world.trail(wayNow.done && !swoop ? wayNow.pts : [], performance.now() / 1000, car);
  }

  // the pink light where the next box of parts goes, and a cheer when it gets there
  var dropG = null, dropAt = null, dropN = 0;
  function dropTick(dt) {
    var d = core.jobs.drop(), j = core.jobs.wants('drop'); if (!d && !dropG) return;
    if (!dropG) {
      var bm = function (o) { return new THREE.MeshBasicMaterial({ color: 0xff2d8a, transparent: true, opacity: o, side: THREE.DoubleSide, depthWrite: false }); };
      dropG = new THREE.Group(); var ring = new THREE.Mesh(new THREE.RingGeometry(5.6, 7.4, 40), bm(0.75)); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06;
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(2, 2, 50, 20, 1, true), bm(0.45)); pole.position.y = 25; dropG.add(ring, pole); scene.add(dropG);
    }
    if (dropAt && (!d || d.x !== dropAt.x || d.z !== dropAt.z) && P.mode === 'drive' && Math.hypot(P.x - dropAt.x, P.z - dropAt.z) < 12) {
      Au.sfx('cp'); buzz(25); world.confetti(dropAt.x, 2, dropAt.z, 30, 4); world.sparkle(dropAt.x, 1.5, dropAt.z, 16); if (j) floatText(core.jobs.count(j), dropAt.x, 3, dropAt.z, 'big');
    }
    dropAt = d; dropG.visible = !!d; if (d) { dropG.position.set(d.x, 0, d.z); if (!reduced) { dropN += dt; dropG.children[0].scale.setScalar(1 + 0.06 * Math.sin(dropN * 4)); } }
  }

  // ---------- core events
  var later = [];
  function events() {
    var ev = core.ev; core.ev = [];
    if (later.length && !anyOverlay()) { ev = later.concat(ev); later = []; }
    ev.forEach(function (e) {
      if (e.t === 'barnOpen' || e.t === 'crate') {   // the old barn: said once there is nothing in front of the town
        barnMute = 0; if (barnV.isOpen()) barnV.crate(); else if (anyOverlay() || (swoop && e.t === 'barnOpen')) later.push(e);
        else if (e.t === 'barnOpen') { banner(tr('The old barn is open!'), tr('Something rusty is waiting for you inside'), 'gold'); Au.sfx('fanfare'); }
        else toast(e.left > 1 ? tr('Old barn: {n} crates wait for you', { n: e.left }) : tr('A crate of parts came to the old barn'), 'gold');
      }
      if (e.t === 'barn') { dirtyPanel = true; save(); if (e.whole) toast(tr('You own the {c} now!', { c: CAR[e.car].name }), 'gold'); }
      if (e.t === 'pay' && e.to === 'hand' && e.where === 'service') bumpCash();
      if (e.t === 'jobdone') {
        var b = L.BAYS[e.bay];
        if (b && e.me) {
          floatText('+' + money(e.amt), b.x, 2.8, b.z, e.lucky ? 'lucky' : 'big'); Au.sfx('coin', e.combo); world.sparkle(b.x, 1.4, b.z, 14 + e.combo * 2); world.puff(b.x, 1, b.z, 8, 0xffffff, 3);
          coinsFrom3D(b.x, 1.6, b.z, Math.min(12, 4 + e.combo), e.combo); buzz(15);
          if (e.combo > 0) { var cb = $('combo'); cb.classList.remove('bump'); void cb.offsetWidth; cb.classList.add('bump'); }
          if (e.combo === 5 || e.combo === 10) banner(tr('Combo x{n}!', { n: core.comboMult().toFixed(1) }), tr('Keep fixing cars back to back'), '');
        } else if (b) pay(e.amt, b.x, 2.8, b.z, true);
        if (b && e.lucky) { Au.sfx('lucky'); world.confetti(b.x, 2.5, b.z, 50, 3); banner(tr('Lucky customer!'), tr('Big tip: +{m}', { m: money(e.tip) }), 'gold'); buzz([30, 40, 30, 40, 60]); }
      }
      if (e.t === 'gift' && !e.id) { world.showGift(e.spot); toast(tr('A gift box dropped on the lot!'), 'pink'); Au.sfx('pop'); }
      if (e.t === 'giftgone') world.showGift(null);
      if (e.t === 'sold') { var sp = life.dispSpot(e.uid) || L.DESK; pay(e.amt, sp.x, 2.8, sp.z, true); if (e.me) toast(tr('Sold a {c} for {m}', { c: CAR[e.id].name, m: money(e.amt) }), 'green'); Au.sfx('cash'); dirtyPanel = true; }
      if (e.t === 'restored' && e.amt) { toast(tr(e.prize ? 'Restored all by yourself: +{m}' : 'For your work on this car: +{m}', { m: money(e.amt) }), 'gold'); Au.sfx(e.prize ? 'win' : 'level'); coinsFrom3D(L.RESTO.x, 1.6, L.RESTO.z, 12); }
      if (e.t === 'contract') { toast(tr('Contract done: +{m}', { m: money(e.cash) }), 'gold'); Au.sfx('win'); coinsFromEl($('toasts'), 10); dirtyPanel = true; }
      if (e.t === 'obj') objDone(e);
      if (e.t === 'ach') { var a = D.ACHIEVEMENTS.filter(function (x) { return x.id === e.id; })[0]; toast(tr('Achievement: {a}', { a: tr(a.name) }) + (S.cycleN > 0 ? ' · ' + tr('+{n} FP', { n: D.ACH_FP }) : ''), 'gold'); }
      if (e.t === 'achfp' && e.n > D.ACH_FP * 2) toast(tr('Your awards gave you {n} Founder Points to spend', { n: e.n }), 'gold');   // (one or two at a time: their own toasts say it)
      if (e.t === 'level') { banner(tr('Level up!'), tr('Reputation level {n}: {name}', { n: e.lvl, name: tr(D.REP_NAMES[e.lvl - 1]) }), 'green'); Au.sfx('fanfare'); world.confetti(P.x, 3, P.z, 70, 3); buzz([30, 50, 80]); world.sync(core); }
      if (e.t === 'stage') { if (near(L.RESTO.x, L.RESTO.z, 18)) Au.sfx('done'); dirtyPanel = true; if (e.stage >= D.RESTORE.length && !(S.auto.resto && core.staffCount('restorer') > 0)) toast(tr('Restoration finished: keep it or sell it'), 'green'); }
      if (e.t === 'step') {   // 3, 6 or 9 different cars: the next one is a prize
        var sc = e.id ? tr('You won the {c}!', { c: CAR[e.id].name }) : '+' + money(e.cash);
        banner(sc, tr('Your collection: {n} different cars', { n: core.distinctOwned() }), 'gold'); Au.sfx('fanfare'); world.confetti(P.x, 3, P.z, 80, 3); buzz([30, 50, 80]); dirtyPanel = true; save();
      }
      if (e.t === 'gift' && e.id) toast(tr('You won the {c}!', { c: CAR[e.id].name }), 'gold');
      if (e.t === 'hired' || e.t === 'train') dirtyPanel = true;
      if (e.t === 'slack') {
        dirtyPanel = true;
        if (!(S.stats.woke >= 3) && slackTold < 3 && performance.now() - slackToldT > 20000) { slackTold++; slackToldT = performance.now(); toast(tr(touchUI() ? 'A helper is slacking! Tap them, or walk up to them.' : 'A helper is slacking! Walk up to them, or click them.'), 'pink'); }
      }
      if (e.t === 'slackEnd') dirtyPanel = true;
      if (e.t === 'woke') { dirtyPanel = true; wokeFx(e.key, e.by); }
      if (e.t === 'cashier') { pay(e.amt, L.REG.x, 2.6, L.REG.z, true); if (near(L.REG.x, L.REG.z, 18)) Au.sfx('till'); bumpCash(); }
      if (e.t === 'valet') life.valetGo(e.bay);
      if (e.t === 'detail') { life.detailGo(e.i, e.bay); var db = L.BAYS[e.bay]; if (db) { pay(e.amt, db.x + 1.5, 1.3, db.z + 2, true, '✨ '); world.sparkle(db.x, 1.2, db.z, 10); } }
      if (e.t === 'foreman') {
        var fo = life.helperAt('foreman:0'), un = e.kind === 'up' ? tr(D.UPGRADES.filter(function (u) { return u.id === e.id; })[0].name) : tr('Train {r}', { r: tr(STAFF_NAME[e.id]) });
        if (fo) { floatText('📋 ' + un, fo.x, 3, fo.z, 'crew'); world.sparkle(fo.x, 2, fo.z, 8); }
        dirtyPanel = true;
      }
      if (e.t === 'job') { if (e.first) jobAt = performance.now(); Au.sfx('win'); dirtyPanel = true; var js = TycoonJobs.says(e, core.jobs); toast(e.first ? '📋 ' + js[0] : '✓ ' + e.title, 'gold'); if (!e.first) js.forEach(function (x) { toast(x, 'gold'); }); buzz(30); save(); }
      if (e.t === 'boostEnd') toast(tr('A boost ran out'));
      if (e.t === 'perks') applyPerks();
    });
  }

  // ---------- panels
  var tab = 'biz', dirtyPanel = false, buyMode = 1, panelT = 0, menu = T.menu($('pBody'));
  $('pBody').addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-do]'); if (b && !b.disabled) doPanel(b.getAttribute('data-do'), b.getAttribute('data-a'), b.getAttribute('data-b')); });
  // twice a second, and as soon as something happened: the open tab's prices, buttons and countdowns, in place. Settings hold what you are
  // typing and stay as they are; a finger that is down is left alone, and a tab is only drawn again when a row came or went
  function freshPanel() {
    if (tab === 'set') { dirtyPanel = false; return; }
    if (menu.held()) return;
    panelT = 0.5; dirtyPanel = false;
    var tabs = [].some.call(document.querySelectorAll('#tabs [data-tab]'), function (b) { return b.hidden === tabOpen(b.getAttribute('data-tab')); });
    if (tabs || !menu.patch(pic(TABS[tab]()))) renderPanel();
  }
  var TABS = { biz: renderBiz, staff: renderStaff, cars: renderCars, deal: renderDeal, resto: renderResto, cust: renderCust, con: renderCon, jobs: function () { return '<h2>' + esc(tr("Today's jobs")) + '</h2>' + core.jobs.card(); }, found: renderFound, ach: renderAch, set: renderSet };
  // switching language redraws the words drawn on canvases and in code
  document.addEventListener('backroom:lang', function () {
    lastObj = ''; PAD.cup.name = cupName(S.cups + 1); for (var id in world.pads) { world.pads[id].txt = null; } world.sync(core);
    if (!$('panel').hidden) renderPanel();
  });
  function openPanel(t) { if (!$('title').hidden) return; tab = t || tab; $('panel').hidden = false; renderPanel(); var tb = document.querySelector('#tabs [data-tab="' + tab + '"]'); if (tb) { var ts = $('tabs'), a = tb.getBoundingClientRect(), b = ts.getBoundingClientRect(); ts.scrollLeft += a.left - b.left - (b.width - a.width) / 2; }   // only the strip: scrollIntoView moved the whole page on phones
    keys = {}; eHeld = false; Au.sfx('click'); }
  function closePanel() { $('panel').hidden = true; $('panel').classList.remove('look'); shownTab = ''; life.studioCar(null); save(); }
  $('pClose').onclick = closePanel;
  $('panel').addEventListener('click', function (e) { if (e.target === $('panel')) closePanel(); });
  document.querySelectorAll('[data-tab]').forEach(function (b) { b.addEventListener('click', function () { openPanel(b.getAttribute('data-tab')); }); });
  $('mAll').onclick = function () { openPanel(tab); };
  $('found').onclick = function () { openPanel('found'); };
  function openJobs() { openPanel('jobs'); if (!$('panel').hidden) $('pClose').focus(); }   // Tab goes on to the Start button
  jobLn.onclick = openJobs;
  // tabs for parts of the business you don't have yet stay out of the way until you build them
  var TAB_OPEN = {
    jobs: function () { return core.jobs.ready(); },
    deal: function () { return core.has('show') || S.stock.length > 0; }, resto: function () { return core.has('resto'); }, cust: function () { return core.has('custom'); },
    con: function () { return S.stats.serve >= 5 || S.contracts.active.length > 0; }, found: function () { return S.fp > 0 || S.stats.prestige > 0 || S.cycle >= 2e5; }
  };
  function tabOpen(t) { return !TAB_OPEN[t] || TAB_OPEN[t](); }
  var shownTab = '';
  // tabs on one row (Customize): a sign while there are more to the right
  function moreTabs() { var e = $('tabs'); e.classList.toggle('more', e.scrollWidth > e.clientWidth + e.scrollLeft + 6); }
  $('tabs').addEventListener('scroll', moreTabs, { passive: true }); T.onSize(moreTabs);
  function renderPanel() {
    dirtyPanel = false; panelT = 0.5;
    document.querySelectorAll('#tabs [data-tab]').forEach(function (b) { b.hidden = !tabOpen(b.getAttribute('data-tab')); });
    if (!tabOpen(tab)) tab = 'biz';
    document.querySelectorAll('#tabs [data-tab]').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-tab') === tab); });
    var body = $('pBody'); if (tab !== shownTab) { body.scrollTop = 0; body.innerHTML = ''; }   // a tab you switch to opens at its top; a redraw keeps your place and your button
    shownTab = tab; $('panel').classList.toggle('look', tab === 'cust' && core.has('custom')); if (tab !== 'cust') life.studioCar(null);
    menu.redraw(function () { body.innerHTML = pic(TABS[tab]()); }); moreTabs();
    if (tab === 'set') wireSettings();
    if (tab === 'jobs') TycoonJobs.wire(body, core.jobs, function () { Au.sfx('level'); toast(tr('x2 income is on!'), 'gold'); save(); renderPanel(); var b = body.querySelector('[data-tj]'); (b && !b.disabled ? b : $('pClose')).focus(); });
  }
  function btn(label, act, a, b, cls, dis) { return '<button class="btn ' + (cls || '') + '" type="button" data-do="' + act + '"' + (a != null ? ' data-a="' + esc(a) + '"' : '') + (b != null ? ' data-b="' + esc(b) + '"' : '') + (dis ? ' disabled' : '') + '>' + label + '</button>'; }
  function silhouette(id, col) {   // a little side view of the car's body for the book
    var b = M.BODIES[CAR[id].body], s = 90 / b.L, up = Math.min(1.6, 42 / (b.roof * s)), h = function (y) { return 44 - y * s * up; }, X = function (x) { return 50 + x * s; }, c = b.cab;
    var pts = [[-b.L / 2, b.clr + 0.08], [b.L / 2, b.clr + 0.08], [b.L / 2, b.noseH], [b.L / 2 - b.nose, b.hood], [c[0], b.belt], [c[1], b.roof], [c[2], b.roof], [c[3], b.belt], [-b.L / 2 + b.tail, b.deck], [-b.L / 2, b.tailH]];
    if (b.open) pts.splice(5, 2);
    var d = pts.map(function (p, i) { return (i ? 'L' : 'M') + X(p[0]).toFixed(1) + ' ' + h(p[1]).toFixed(1); }).join(' ') + 'Z';
    return '<svg viewBox="0 0 100 48"><path d="' + d + '" fill="' + col + '" stroke="rgba(0,0,0,.25)" stroke-width=".8"/><circle cx="' + X(b.wb[0]) + '" cy="' + h(b.wr) + '" r="' + b.wr * s * Math.min(1.3, up * 1.1) + '" fill="#1c1f24"/><circle cx="' + X(b.wb[1]) + '" cy="' + h(b.wr) + '" r="' + b.wr * s * Math.min(1.3, up * 1.1) + '" fill="#1c1f24"/></svg>';
  }
  function statBars(id, uid) {
    var c = CAR[id], s = uid != null ? core.driveStats(uid) : null;
    var rows = [['Speed', c.top], ['Accel', c.acc], ['Handling', c.hand], ['Brakes', c.brake], ['Grip', c.grip], ['Off-road', c.off]];
    return '<div class="stats">' + rows.map(function (r) { return '<span>' + tr(r[0]) + '</span><div class="bar"><i style="width:' + r[1] * 10 + '%"></i></div>'; }).join('') + '</div>';
  }
  function renderBiz() {
    var h = '<div class="sec"><h3>' + tr('Your business') + ' <small>' + tr(core.bays() === 1 ? '1 bay · {q} can wait · {r} customers a minute' : '{b} bays · {q} can wait · {r} customers a minute', { b: core.bays(), q: core.queueCap(), r: (core.arrivalRate() * 60).toFixed(1) }) + '</small></h3>';
    h += '<div class="row"><div class="grow"><div class="nm">' + tr('Income') + ': ' + money(core.income()) + '/s · ' + tr('Reputation level {n}: {name}', { n: core.repLevel(), name: tr(D.REP_NAMES[core.repLevel() - 1]) }) + '</div><div class="ds">' + tr('Built {a} / {b}', { a: core.builtCount(), b: D.PADS.length }) + ' · ' + tr('Cars {a} / {b}', { a: core.carCount(), b: core.carTotal }) + ' · ' + tr('Cars serviced') + ': ' + T.fmt(S.stats.serve) + ' · ' + tr('Lifetime earnings') + ': ' + money(S.life) + '</div></div></div></div>';
    var crew = core.helpers().length, slk = core.slackers().length;
    // where the money comes from: every department, biggest first, with its share (old ones shrink to small change)
    var inc = core.incomeBy().slice().sort(function (a, b) { return b.rate - a.rate; }), top = inc[0] && inc[0].rate > 0 ? inc[0].rate : 1;
    if (inc.length > 1) {
      h += '<div class="sec"><h3>' + tr('Where the money comes from') + ([core.legacyMult() > 1 ? tr('Founder bonus x{n}', { n: fmtX(core.legacyMult()) }) : '', core.carMult() > 1 ? tr('Car collection x{n}', { n: core.carMult().toFixed(2) }) : ''].filter(Boolean).map(function (x) { return x; }).join(' · ').replace(/.+/, ' <small>$&</small>')) + '</h3><div class="inc">';
      // past the top five, departments under 1% are added up into one line (the list would run off the panel)
      var old = inc.filter(function (d, i) { return i >= 5 && d.share < 0.01; });
      if (old.length > 2) { inc = inc.filter(function (d) { return old.indexOf(d) < 0; }); inc.push({ id: 'old', name: tr('{n} older departments', { n: old.length }), rate: old.reduce(function (a, d) { return a + d.rate; }, 0), share: old.reduce(function (a, d) { return a + d.share; }, 0), sum: true }); }
      inc.forEach(function (d, i) {
        var pc = d.share * 100, tag = i === 0 && d.rate > 0 ? '<em>' + tr('Biggest earner') + '</em>' : pc < 1 ? '<em class="sm">' + tr('small change') + '</em>' : '';
        h += '<div class="ir' + (i === 0 ? ' top' : '') + '"><span class="n">' + (d.sum ? d.name : tr(d.name)) + tag + '</span><span class="bar"><i style="width:' + Math.max(0.5, d.rate / top * 100).toFixed(1) + '%"></i></span><b>' + money(d.rate) + '/s</b><span class="p">' + (pc >= 10 ? pc.toFixed(0) : pc >= 0.1 ? pc.toFixed(1) : '0') + '%</span></div>';
      });
      h += '</div></div>';
    }
    h += '<div class="sec"><h3>' + tr('Staff') + ' <small>' + tr(crew === 1 ? '1 helper' : '{n} helpers', { n: crew }) + (slk ? ' · <b class="red">' + tr('{n} slacking', { n: slk }) + '</b>' : '') + '</small></h3>';
    h += '<div class="row"><div class="grow"><div class="ds">' + tr('Hire helpers, train them and see what they are doing in the Staff panel.') + '</div></div>' + btn(tr('Staff'), 'tab', 'staff', null, 'green') + '</div>';
    h += '</div><div class="sec"><h3>' + tr('Upgrades') + ' <span class="seg">' + [1, 10, 25, 100, 'next', 'max'].map(function (m) { return '<button type="button" data-do="mode" data-a="' + m + '" class="' + (String(buyMode) === String(m) ? 'on' : '') + '">' + (m === 'next' ? tr('Next') : m === 'max' ? tr('Max') : 'x' + m) + '</button>'; }).join('') + '</span></h3>';
    var first1 = (core.objective() || {}).id === 'upgrade';   // the goal is the first upgrade: this is the one
    D.UPGRADES.forEach(function (u) {
      var open = !u.need || core.has(u.need), L0 = S.up[u.id] || 0;
      if (!open) { h += '<div class="row"><div class="grow"><div class="nm">' + tr(u.name) + '</div><div class="ds">' + tr(u.what) + '. ' + tr('Opens with: {p}', { p: tr(PAD[u.need].name) }) + '</div></div></div>'; return; }
      var q = core.upgradeQuote(u.id, buyMode);
      var qq = q.n ? q : core.upgradeQuote(u.id, 1), maxed = L0 >= u.max;
      h += '<div class="row' + (qFocusIs('up', u.id) ? ' focus' : u.id === 'gear' && first1 ? ' focus here' : '') + '"><div class="grow"><div class="nm">' + tr(u.name) + ' · ' + tr('level {n}', { n: L0 }) + '</div><div class="ds">' + tr(u.what) + ' x' + core.upMult(u.id).toFixed(2) + (q.next ? ' · ' + tr('x2 at level {n}', { n: q.next }) : '') + '</div></div><div class="acts col">' +
        (maxed ? '<span class="maxed">' + tr('Max') + '</span>' : q.n ? buyBtn('+' + q.n + ' · ' + money(q.cost), 'up', u.id, '', q.cost) : buyBtn('+1 · ' + money(qq.cost), 'up', u.id, '', qq.cost)) + quickBtn('up', u.id) + '</div></div>';
    });
    return h + '</div>';
  }
  // ---------- the Staff panel: every helper, what they are doing, hiring and training, the foreman's settings
  var ROLE_PAD = { mechanic: 'mech1', cashier: 'cashier', valet: 'valet', detailer: 'detailer', restorer: 'resto', sales: 'show', foreman: 'foreman', factory: 'parts' };
  var ROLE_ICON = { mechanic: '🔧', cashier: '💵', valet: '🔑', detailer: '✨', restorer: '🛠️', sales: '🤝', foreman: '📋', factory: '🏭' };
  var ROLE_DESC = {
    mechanic: 'Works a bay by themselves. Their takings go to the register.',
    cashier: 'Empties the register into your cash every few seconds.',
    valet: 'Brings the next car into a free bay at once (no 3 second wait).',
    detailer: 'Polishes each finished car for 30% extra.',
    restorer: 'Works on the restoration car, and can buy and finish wrecks by themselves.',
    sales: 'Closes car sales in the showroom.',
    foreman: 'Wakes slacking helpers and buys upgrades and training from his own pot.',
    factory: 'Makes performance kits at the parts works.'
  };
  function roleDoing(id) {
    var n = core.helpers().filter(function (h) { return h.role === id; }).length, sl = core.slackers().filter(function (x) { return x.role === id; }).length, t = '';
    if (id === 'mechanic') { var bl = core.bayList().filter(function (b) { return b.staffed; }), on = bl.filter(function (b) { return !core.slacking('mechanic:' + b.i); }), w = on.filter(function (b) { return b.cust; }).length; t = tr('{a} working, {b} waiting for a car', { a: w, b: on.length - w }); }
    else if (id === 'cashier') t = tr('Banks the register every {s} s', { s: (D.CASHIER.every / core.trainMult('cashier') / core.staffMult()).toFixed(1) });
    else if (id === 'valet') t = tr('Cars change over in {s} s', { s: core.changeover().toFixed(1) });
    else if (id === 'detailer') { var bz = 0; for (var i = 0; i < core.staffCount('detailer'); i++) if (core.detailBusy(i) > 0) bz++; t = bz ? tr('Polishing a car') : tr('Waiting for a finished car'); }
    else if (id === 'restorer') t = !core.has('resto') ? '' : S.resto ? (core.restoreReady() ? tr('The car is ready') : tr('Restoring a car')) : tr('Waiting for a wreck');
    else if (id === 'sales') t = !core.has('show') ? '' : S.buyers.some(function (b) { return b.st === 'deal'; }) ? tr('Talking to a buyer') : tr('At the desk');
    else if (id === 'foreman') { var pk = core.foremanPick(); t = !S.auto.foreman ? tr('Off: only wakes slackers') : pk ? tr('Saving for: {u} ({a} of {m})', { u: pk.kind === 'up' ? tr(D.UPGRADES.filter(function (u) { return u.id === pk.id; })[0].name) : tr('Train {r}', { r: tr(STAFF_NAME[pk.id]) }), a: money(S.auto.pot), m: money(pk.cost) }) : tr('Nothing to buy'); }
    else if (id === 'factory') t = !core.has('parts') ? '' : tr('{n} kits a minute, {m} each', { n: T.fmt(Math.round(core.kitRate() * 600) / 10), m: money(core.kitPrice()) });
    if (sl && sl >= n) t = '';   // nobody of this kind is at work: only that, not what they would be doing
    if (sl) t += (t ? ' · ' : '') + '<b class="red">' + tr('{n} slacking', { n: sl }) + '</b>';
    return t;
  }
  var STAFF_NAME = {}; D.STAFF.forEach(function (s) { STAFF_NAME[s.id] = s.name; });
  // INSTANT BUY in the panels: tapping a hire, training or upgrade you can't afford yet makes it the focused one, and
  // (while the shop is open to this player) it gets one small "Buy now" button with the cash pack that covers it.
  var qFocus = null;
  function qFocusIs(kind, id) { return !!qFocus && qFocus.kind === kind && qFocus.id === id; }
  function quoteOf(kind, id) {
    if (kind === 'hire') return { cost: core.hireCost(id), label: tr('a {r}', { r: tr(STAFF_NAME[id]).toLowerCase() }) };
    if (kind === 'train') return { cost: core.trainCost(id), label: tr('Train {r}', { r: tr(STAFF_NAME[id]) }) };
    if (kind === 'up') { var mode = buyMode === 'max' || buyMode === 'next' ? 1 : buyMode, q = core.upgradeQuote(id, mode); return { cost: q.cost, mode: mode, label: tr(D.UPGRADES.filter(function (u) { return u.id === id; })[0].name) }; }
    if (kind === 'pad') return { cost: core.padCost(id), label: tr(PAD[id].name) };
    return null;
  }
  function offerFor(kind, id) {
    if (!shopOn || !window.TycoonShop || !TycoonShop.quickOffer) return null;
    var q = quoteOf(kind, id); if (!q || S.cash >= q.cost) return null;
    try { return TycoonShop.quickOffer(q.cost - S.cash); } catch (e) { return null; }
  }
  // a buy button: dimmed but still tappable when you're short, so a tap can offer Buy now; plain disabled otherwise
  function buyBtn(label, act, id, cls, cost) { var short = S.cash < cost; return btn(label, act, id, null, (cls || '') + (short ? ' dim' : ''), short && !shopOn); }
  function quickBtn(kind, id) { if (!qFocusIs(kind, id)) return ''; var o = offerFor(kind, id); return o ? btn(tr('Buy now') + ' ' + o.price, 'qbuy', kind, id, 'buynow') : ''; }
  function nextCrew() { return ['crew1', 'crew2', 'crew3'].filter(function (k) { return !core.perks[k]; })[0] || null; }
  function crewBtn() { var k = shopOn && nextCrew(); return k && window.TycoonShop ? btn(tr('+1 more') + ' ' + TycoonShop.price(k), 'crew', k, null, 'crew') : ''; }
  function quickBuy(kind, id, done) {
    var q = quoteOf(kind, id); if (!q || S.cash >= q.cost) { done(); return; }
    try { if (!TycoonShop.quickBuy(q.cost - S.cash, q.label, done)) openShop('cash'); } catch (e) { openShop('cash'); }
  }
  function renderStaff() {
    var hs = core.helpers(), sl = core.slackers();
    var h = '<div class="sec"><h3>' + tr('Your crew') + ' <small>' + tr('{n} at work', { n: hs.length - sl.length }) + (sl.length ? ' · <b class="red">' + tr('{n} slacking', { n: sl.length }) + '</b>' : '') + '</small></h3>';
    h += '<p class="note">' + tr(touchUI() ? 'Someone slacking? Tap them or walk up to them.' : 'Someone slacking? Click them or walk up to them.') + '</p>';
    // one offer for more people, once any role is at its max: Extra Hands puts one more in every role
    var anyFull = D.STAFF.some(function (st) { var cp = core.staffCap(st.id); return cp > 0 && (S.staff[st.id] || 0) >= cp; });
    if (anyFull && crewBtn()) h += '<div class="row staff extra"><div class="ic">👥</div><div class="grow"><div class="nm">' + tr('Need more people?') + '</div><div class="ds">' + tr('Extra Hands: one more helper of every kind you have unlocked, right away.') + (core.crewExtra() ? ' ' + tr('You have +{n}.', { n: core.crewExtra() }) : '') + '</div></div><div class="acts col">' + crewBtn() + '</div></div>';
    D.STAFF.forEach(function (st) {
      var id = st.id, cap = core.staffCap(id), n = S.staff[id] || 0, fr = core.freeHands(id), all = n + fr, pad = PAD[ROLE_PAD[id]];
      if (!cap && !n) {
        if (pad) h += '<div class="row staff off"><div class="ic">' + ROLE_ICON[id] + '</div><div class="grow"><div class="nm">' + tr(st.name) + '</div><div class="ds">' + tr(ROLE_DESC[id]) + '</div><div class="ds">' + tr('Opens with: {p}', { p: tr(pad.name) }) + '</div></div></div>';
        return;
      }
      var cost = core.hireCost(id), full = n >= cap, L0 = core.trainLevel(id), tc = core.trainCost(id), maxed = L0 >= D.TRAIN.max;
      var doing = all ? roleDoing(id) : '';
      if (id === 'mechanic' && core.mechAssist() > 1) doing += ' · ' + tr('assistants +{p}%', { p: Math.round((core.mechAssist() - 1) * 100) });
      h += '<div class="row staff' + (qFocusIs('hire', id) || qFocusIs('train', id) ? ' focus' : '') + '"><div class="ic">' + ROLE_ICON[id] + '</div><div class="grow"><div class="nm">' + tr(st.name) + ' <span class="cnt">' + n + '/' + cap + '</span>' + (fr ? ' <span class="cnt free">' + tr('+{n} extra', { n: fr }) + '</span>' : '') + (L0 ? ' <span class="lv">' + tr('Lv {n}', { n: L0 }) + '</span>' : '') + '</div>' +
        '<div class="ds">' + tr(ROLE_DESC[id]) + '</div>' + (doing ? '<div class="ds doing">' + doing + '</div>' : '') +
        (all && !maxed ? '<div class="ds">' + tr('Training: level {n} makes them {p}% faster', { n: L0 + 1, p: core.trainAdds(id) }) + '</div>' : '') + '</div><div class="acts col">';
      if (!full) h += buyBtn(tr('Hire') + ' ' + money(cost), 'hire', id, 'green', cost);
      else h += '<span class="maxed">' + tr(maxed ? 'Max' : 'All hired') + '</span>';   // ("Max" over a Train button read as if the training were done)
      if (all) h += maxed ? '' : buyBtn(tr('Train') + ' ' + money(tc), 'train', id, '', tc);
      h += quickBtn('hire', id) + quickBtn('train', id) + '</div></div>';
    });
    if (core.staffCount('foreman') > 0 || core.staffCount('restorer') > 0) {
      h += '</div><div class="sec"><h3>' + tr('Automation') + '</h3>';
      if (core.staffCount('foreman') > 0) {
        h += '<div class="row"><div class="grow"><div class="nm">' + tr('Foreman buys upgrades') + '</div><div class="ds">' + tr('In his pot: {m}', { m: money(S.auto.pot) }) + '</div></div><span class="seg">' + [[true, 'On'], [false, 'Off']].map(function (o) { return '<button type="button" data-do="auto" data-a="foreman" data-b="' + o[0] + '" class="' + (S.auto.foreman === o[0] ? 'on' : '') + '">' + tr(o[1]) + '</button>'; }).join('') + '</span></div>';
        h += '<div class="row"><div class="grow"><div class="nm">' + tr('His share') + '</div><div class="ds">' + tr('This much of the register money goes into his pot. He never touches the rest.') + '</div></div><span class="seg">' + D.FOREMAN.budgets.map(function (b, i) { return '<button type="button" data-do="auto" data-a="budget" data-b="' + i + '" class="' + (S.auto.budget === i ? 'on' : '') + '">' + Math.round(b * 100) + '%</button>'; }).join('') + '</span></div>';
      }
      if (core.staffCount('restorer') > 0) h += '<div class="row"><div class="grow"><div class="nm">' + tr('Restorers run the restoration bay') + '</div><div class="ds">' + tr('They buy wrecks with up to 20% of your cash and finish them for the showroom') + '</div></div><span class="seg">' + [[true, 'On'], [false, 'Off']].map(function (o) { return '<button type="button" data-do="auto" data-a="resto" data-b="' + o[0] + '" class="' + (S.auto.resto === o[0] ? 'on' : '') + '">' + tr(o[1]) + '</button>'; }).join('') + '</span></div>';
    }
    return h + '</div>';
  }
  function pct(x) { return Math.round(x * 100); }
  function showBest() {   // the gallery filled with the best of the collection (the Cars panel's button, and E inside)
    var r = core.showBest(); if (r.ok) { Au.sfx('fanfare'); toast(tr('Your best cars are on show: +{p}% on everything', { p: pct(core.showBonus()) }), 'gold'); } return r;
  }
  function renderCars() {
    var owned = {}; core.allCars().forEach(function (c) { (owned[c.id] = owned[c.id] || []).push(c); });
    var list = D.CARS.filter(function (c) { return !c.perk || core.hasFounder(); });
    var h = '<div class="sec"><h3>' + tr('Collection book') + ' <small>' + tr('{n} of {m} owned', { n: core.distinctOwned(), m: D.CARS.filter(function (c) { return !c.perk; }).length }) + '</small></h3>';
    h += '<p class="note">' + tr('Your cars are yours to drive and keep; they are not shop stock. Pick one to drive and it comes to you.') + '</p>';
    // what the collection is for, and the next car for it
    var nx = core.nextCar(), per = Math.round(D.CAR_BONUS * 100);
    h += '<div class="carb"><div class="cbt"><b>' + tr('Every different car: +{p}% on everything you earn', { p: per }) + '</b><span>' + tr('Now +{p}%, for good', { p: Math.round((core.carMult() - 1 - core.showBonus()) * 100) }) + '</span></div>';
    if (nx && nx.open) h += '<div class="cbn"><span class="grow"><i>' + tr('Next car') + '</i> ' + esc(CAR[nx.id].name) + ' <small>' + (S.cash >= nx.price ? tr('You can buy it now') : (function (s) { return s ? tr('ready in {t}', { t: s }) : tr('{l} to go', { l: money(nx.price - S.cash) }); })(soon(core.timeTo(nx.price)))) + '</small></span>' + btn(money(nx.price), 'buycar', nx.id, null, 'gold', S.cash < nx.price) + '</div><div class="bar"><i style="width:' + (Math.min(1, S.cash / nx.price) * 100).toFixed(1) + '%"></i></div>';
    else if (nx) h += '<div class="cbn"><span class="grow"><i>' + tr('Next car') + '</i> ' + esc(CAR[nx.id].name) + ' <small>' + tr('comes with: {p}', { p: tr(PAD[nx.pad].name) }) + '</small></span></div>';
    h += '</div>';
    // the collector gallery: how many are on show, what they add, and one button that fills it with the best
    var gal = core.has('gallery'), shown = core.onShow(), onIds = {}, gain = gal ? pct(core.showGain()) : 0; shown.forEach(function (c) { onIds[c.id] = 1; });
    if (gal) {
      h += '<div class="carb"><div class="cbt"><b>' + tr('Collector gallery: {n} of {m} on show', { n: shown.length, m: core.gallerySpots() }) + '</b><span>' + tr('Now +{p}% on everything', { p: pct(core.showBonus()) }) + '</span></div>';
      h += '<div class="cbn"><span class="grow"><small>' + tr(gain ? 'The rarer the car, the more it adds. A second one of the same car adds nothing.' : 'Your best cars are on show. A rarer one adds more.') + '</small></span>' + (gain ? btn(tr('Show my best cars') + ' +' + gain + '%', 'galbest', null, null, 'gold') : '') + '</div></div>';
    }
    h += '<div class="grid">';
    list.forEach(function (c) {
      var mine = owned[c.id] || [], one = c.late && mine.length, sale = c.forSale !== false && !c.perk && !one, wait = sale && !mine.length && c.pad && !core.has(c.pad), lock = sale && (c.rep > core.repLevel() || wait), price = core.carPrice(c.id);
      var seen = S.seen[c.id] || mine.length || (sale && !lock), R = D.RARITY[c.rar];
      h += '<div class="cc' + (seen ? '' : ' unk') + '">' + (mine.length ? '<span class="own">x' + mine.length + '</span>' : '');
      h += '<div class="rar" style="color:' + R.col + '">' + tr(R.name) + '</div><div class="nm">' + (seen ? esc(c.name) : '???') + '</div><div class="ds">' + tr(c.cat) + '</div>';
      h += '<div class="sw" style="background:linear-gradient(180deg,#f3f5f9,#e3e8ef)">' + silhouette(c.id, seen ? c.col : '#9aa3ad') + '</div>' + (c.perk ? '' : statBars(c.id));
      h += '<div class="ds">' + [price && (!sale || lock && !wait) && !one ? money(price) : '', c.get ? tr(c.get) : '', sale && !mine.length ? tr('+{p}% on everything', { p: per }) : ''].filter(Boolean).join(' · ') + '</div>';   // (the Buy button has the price on it)
      mine.forEach(function (m) {
        h += '<div class="acts" style="justify-content:flex-start">' + btn(CARX && CARX.uid === m.uid ? tr('Driving') : tr('Drive'), 'drive', m.uid, null, 'green', CARX && CARX.uid === m.uid);
        if (core.has('gallery') && !m.perk) h += btn(m.gal ? tr('In gallery') : tr('Show') + (!onIds[c.id] && shown.length < core.gallerySpots() ? ' +' + R.show + '%' : ''), 'gal', m.uid, null, 'ghost');
        if (core.has('show') && !c.starter && !m.perk && !m.won && mine.length > 1) h += btn(tr('Sell'), 'list', m.uid, null, 'ghost');
        h += '</div>';
      });
      if (sale) h += btn(wait ? tr('Comes with: {p}', { p: tr(PAD[c.pad].name) }) : lock ? tr('Reputation level {n}', { n: c.rep }) : tr(mine.length ? 'Buy another' : 'Buy') + ' ' + money(price), 'buycar', c.id, null, mine.length || lock ? 'ghost' : 'green', lock || S.cash < price);
      h += '</div>';
    });
    return h + '</div></div>';
  }
  function renderDeal() {
    if (!core.has('show')) return '<p class="note">' + tr('Build the small showroom to start selling cars. Until then, your cars stay in your collection.') + '</p>';
    var h = '<div class="sec"><h3>' + tr('On display') + ' <small>' + tr('{n} of {m} spots', { n: Math.min(S.stock.length, core.displays()), m: core.displays() }) + ' · ' + (core.tierCap() >= 7 ? tr('buyers want every kind of car') : tr('buyers want cars up to {r}', { r: tr(D.RARITY[core.tierCap() - 1].name) })) + '</small></h3>';
    if (!S.stock.length) h += '<p class="note">' + tr('No stock. Buy cars below, or send restored cars here.') + '</p>';
    S.stock.forEach(function (c, i) {
      var b = S.buyers.filter(function (x) { return x.uid === c.uid; })[0], shown = i < core.displays();
      h += '<div class="row"><div class="grow"><div class="nm">' + esc(CAR[c.id].name) + ' · ' + money(core.salePrice(c)) + '</div><div class="ds">' + (shown ? (b ? (b.st === 'deal' ? tr('A salesperson is closing the deal') : tr(touchUI() ? 'A buyer is looking: walk up and tap USE to sell' : 'A buyer is looking: walk up and press E to sell')) : tr('Waiting for a buyer')) : tr('In storage: no free display spot')) + (CAR[c.id].tier > core.tierCap() ? ' · ' + tr('too exclusive for this showroom') : '') + '</div></div>' + btn(tr('Keep'), 'unlist', c.uid, null, 'ghost', !!b) + '</div>';
    });
    h += '</div><div class="sec"><h3>' + tr('Buy stock') + ' <small>' + tr('dealer price {p}% of list', { p: Math.round(D.STOCK_PRICE * 100) }) + '</small></h3>';
    core.catalog().forEach(function (o) {
      var c = o.car, p = core.stockPrice(c.id);
      h += '<div class="row"><div class="grow"><div class="nm">' + esc(c.name) + ' <span class="ds">' + tr(c.cat) + ' · <b style="color:' + D.RARITY[c.rar].col + '">' + tr(D.RARITY[c.rar].name) + '</b></span></div><div class="ds">' + tr('Sells for {m}', { m: money(core.salePrice({ id: c.id })) }) + (c.tier > core.tierCap() ? ' · ' + tr('needs a bigger showroom') : '') + '</div></div>' + (o.open ? btn(money(p), 'stock', c.id, null, '', S.cash < p) : o.first ? btn(tr('Own one first'), 'tab', 'cars', null, 'ghost') : '<span class="ds">' + tr('Rep {n}', { n: c.rep }) + '</span>') + '</div>';
    });
    return h + '</div>';
  }
  function renderResto() {
    if (!core.has('resto')) return '<p class="note">' + tr('Build the restoration bay to buy wrecks and bring them back.') + '</p>';
    var h = '', r = S.resto;
    if (r) {
      h += '<div class="sec"><h3>' + esc(CAR[r.id].name) + ' <small>' + (r.own && !core.owns(r.id) ? tr('yours to keep when done') : tr('sells for {m} when done', { m: money(core.salePrice({ id: r.id, h: !r.help })) })) + '</small></h3>';
      D.RESTORE.forEach(function (s, i) {
        var done = r.stage > i, cur = r.stage === i;
        h += '<div class="row"><div class="grow"><div class="nm">' + (done ? '✓ ' : cur ? '▶ ' : '') + tr(s.name) + '</div><div class="ds">' + (s.parts ? tr('Parts {m}', { m: money(core.restoBase() * s.parts) }) : tr('No parts')) + (cur ? ' · ' + Math.round(r.work / (core.restoreNeed() * s.work) * 100) + '%' : '') + '</div></div></div>';
      });
      if (!r.help && !(r.own && !core.owns(r.id))) h += '<p class="note">' + tr('All your own work so far: it sells for {v}, not {a}. Do every step yourself to keep it that way.', { v: money(core.handPrice(r.id, true)), a: money(core.handPrice(r.id, false)) }) + '</p>';
      if (!r.help) h += '<p class="note"><b>' + tr('Prize for doing it all yourself: {m} now.', { m: money(core.wholePrize()) }) + '</b> ' + tr('It pays once a visit and grows back in about {n} hours.', { n: Math.round(D.HAND.wholeIn / core.offlineEff() / 3600) }) + '</p>';
      if (core.restoreReady() && r.own && !core.owns(r.id)) h += '<div class="acts stick">' + btn(tr('Keep it'), 'rkeep', null, null, 'gold') + '</div>';
      else if (core.restoreReady()) h += '<div class="acts stick">' + btn(tr('Keep it'), 'rkeep', null, null, 'ghost') + btn(core.has('show') ? tr('Send to the showroom') : tr('Build the showroom to sell'), 'rsell', null, null, 'gold', !core.has('show')) + '</div>';
      else h += '<p class="note">' + tr(touchUI() ? 'Hold USE at the restoration bay to work on it, or hire restorers in the Staff panel. Each stage buys its parts when it starts.' : 'Hold E at the restoration bay to work on it, or hire restorers in the Staff panel. Each stage buys its parts when it starts.') + '</p>';
      h += '</div>';
    } else {
      h += '<div class="sec"><h3>' + tr('Buy a wreck') + ' <small>' + tr('a wreck costs {p}% of the car', { p: Math.round(D.WRECK_PRICE * 100) }) + '</small></h3>';
      core.wrecks().forEach(function (c) {
        var first = !core.trade(c.id), parts = D.RESTORE.reduce(function (s, x) { return s + core.listNow(c.id) * x.parts; }, 0), p = core.wreckPrice(c.id);
        h += '<div class="row"><div class="grow"><div class="nm">' + esc(c.name) + '</div><div class="ds">' + tr(first ? 'Parts about {m} · yours to keep, for half its price' : 'Parts about {m} · sells for {a}, or {v} if you do all the work yourself', { m: money(parts), a: money(core.salePrice({ id: c.id })), v: money(core.salePrice({ id: c.id, h: 1 })) }) + '</div></div>' + btn(money(p), 'wreck', c.id, null, '', S.cash < p) + '</div>';
      });
      h += '</div>';
    }
    return h;
  }
  var custUid = null;
  // two of the same car: 1, 2 after the name
  function twin(c, cars) { var same = cars.filter(function (x) { return x.id === c.id; }); return same.length > 1 ? ' ' + (same.indexOf(c) + 1) : ''; }
  function renderCust() {
    if (!core.has('custom')) return '<p class="note">' + tr('Build the customization studio to paint, fit wheels and tune your cars.') + '</p>';
    var cars = S.cars; if (!custUid || !core.findCar(custUid) || core.findCar(custUid).perk) custUid = cars[0].uid;
    var c = core.findCar(custUid); life.studioCar(c);
    var h = '<div class="sec"><h3>' + tr('Car') + '</h3><div class="seg">' + cars.map(function (x) { return '<button type="button" data-do="cpick" data-a="' + x.uid + '" class="' + (x.uid === custUid ? 'on' : '') + '"><i class="dotc" style="background:' + (x.c.paint >= 0 ? D.PAINTS[x.c.paint] : CAR[x.id].col) + '"></i>' + esc(CAR[x.id].name) + twin(x, cars) + '</button>'; }).join('') + '</div><p class="note">' + tr('Looks change only how it looks. Performance parts change how it drives (and add 4% each to its sale price). Every car keeps its own setup.') + '</p></div>';
    h += '<div class="sec"><h3>' + tr('Looks') + '</h3>';
    h += '<div class="row"><div class="grow"><div class="nm">' + tr('Paint color') + ' <span class="ds">' + money(core.customCost(custUid, 'paint', 0)) + '</span></div><div class="acts" style="justify-content:flex-start">' + D.PAINTS.map(function (p, i) { return '<button type="button" class="swatch' + (c.c.paint === i ? ' on' : '') + '" style="background:' + p + '" data-do="cset" data-a="paint" data-b="' + i + '" title="' + p + '"></button>'; }).join('') + '</div></div></div>';
    ['finish', 'wheels', 'tint', 'stripe', 'spoiler'].forEach(function (k) {
      if ((CAR[c.id].skip || []).indexOf(k) >= 0) return;   // (a barn find keeps its own shape)
      var p = D.CUSTOM[k];
      h += '<div class="row"><div class="grow"><div class="nm">' + tr(p.name) + ' <span class="ds">' + money(core.customCost(custUid, k, 1)) + '</span></div><div class="seg">' + p.opts.map(function (o, i) { return '<button type="button" data-do="cset" data-a="' + k + '" data-b="' + i + '" class="' + ((c.c[k] || 0) === i ? 'on' : '') + '">' + tr(o) + '</button>'; }).join('') + '</div></div></div>';
    });
    h += '</div><div class="sec"><h3>' + tr('Performance') + '</h3>';
    var st = core.driveStats(custUid);
    h += '<p class="note">' + tr('Top speed {t} km/h · 0-100 about {a} s', { t: Math.round(st.top * GH.Cars.SCALE * 3.6), a: (27.8 / st.acc).toFixed(1) }) + '</p>';
    ['engine', 'brakes', 'tires'].forEach(function (k) {
      var p = D.CUSTOM[k], lv = c.c[k] || 0, nx = lv + 1;
      h += '<div class="row"><div class="grow"><div class="nm">' + tr(p.name) + ' · ' + lv + '/3</div><div class="ds">' + tr(p.desc) + '</div></div>' + (lv < 3 ? btn(tr('Level {n}', { n: nx }) + ' · ' + money(core.customCost(custUid, k, nx)), 'cset', k, nx, '', S.cash < core.customCost(custUid, k, nx)) : '<span class="ds">' + tr('Max') + '</span>') + '</div>';
    });
    return h + '</div>';
  }
  function conText(c, a) { return tr(c.text, { n: c.kind === 'raceTime' ? c.goal : T.fmt(core.contractGoal(c, a)) }); }
  // what your own part of a contract adds (core.contractHand)
  function conHand(c, a) {
    var all = core.contractHand(c.id), k = c.kind, n = Math.min(D.HAND.conOwn, core.contractGoal(c, a)), have = a ? Math.min(n, a.m || 0) : 0; if (!(all >= 1)) return '';
    var o = { m: money(all), n: n, k: have };
    if (a && /^(serve|sell|restore)$/.test(k)) return '<br>' + tr('+{m} more for your own work: {k} of {n} by you', o);
    return '<br>' + (k === 'serve' ? tr('+{m} more if you fix {n} of them yourself', o) : k === 'sell' ? tr('+{m} more if you sell {n} of them yourself', o) : k === 'restore' ? tr('+{m} more if you restore {n} of them all by yourself', o) : tr('+{m} more, it is your own work', o));
  }
  function renderCon() {
    var h = '<div class="sec"><h3>' + tr('Active') + ' <small>' + tr('up to 3 at a time') + '</small></h3>';
    if (!S.contracts.active.length) h += '<p class="note">' + tr('Pick a contract below. Progress counts from when you accept it.') + '</p>';
    S.contracts.active.forEach(function (a) {
      var c = D.CONTRACTS.filter(function (x) { return x.id === a.id; })[0], g = core.contractGoal(c, a);
      h += '<div class="row"><div class="grow"><div class="nm">' + esc(conText(c, a)) + '</div><div class="ds">' + T.fmt(a.n) + '/' + T.fmt(g) + ' · ' + tr('Reward {m} and {r} rep', { m: money(core.contractReward(a.id)), r: c.rep }) + conHand(c, a) + '</div><div class="bar" style="margin-top:4px"><i style="width:' + Math.min(100, a.n / g * 100) + '%"></i></div></div>' + btn(tr('Drop'), 'cdrop', a.id, null, 'ghost') + '</div>';
    });
    h += '</div><div class="sec"><h3>' + tr('Offers') + '</h3>';
    S.contracts.offer.forEach(function (id) {
      var c = D.CONTRACTS.filter(function (x) { return x.id === id; })[0];
      h += '<div class="row"><div class="grow"><div class="nm">' + esc(conText(c)) + '</div><div class="ds">' + tr('Reward {m} and {r} rep', { m: money(core.contractReward(id)), r: c.rep }) + conHand(c) + '</div></div>' + btn(tr('Accept'), 'cacc', id, null, 'green', S.contracts.active.length >= 3) + '</div>';
    });
    if (S.contracts.rest > 0 && S.contracts.offer.length + S.contracts.active.length < 3) h += '<p class="note">' + tr('New offers come in after {t}', { t: T.time(S.contracts.rest) }) + '</p>';
    return h + '</div><p class="note">' + tr('Contracts done: {n}', { n: S.stats.contracts }) + '</p>';
  }
  // what to do before a new company, on the Founder card and in its question: the building you can (nearly) pay for
  function firstLine() {
    var f = core.foundFirst(); if (!f) return '';
    var v = { p: '<b>' + esc(tr(PAD[f.id].name)) + '</b>' }; v.c = v.p;
    return '<div class="fd first">' + (f.id === D.CUP.id ? tr(f.ready ? 'You can pay for the {c} now. Win it first: you keep it in every company.' : 'The {c} is only minutes away. Win it first: you keep it in every company.', v)
      : tr(f.ready ? 'You can pay for this now: {p}. Do that first: in the next company it costs half.' : 'Only minutes away: {p}. Do that first: in the next company it costs half.', v)) + '</div>';
  }
  function renderFound() {
    var fi = core.foundInfo(), g = fi.fp;
    var h = '<div class="sec"><h3>' + tr('Founder Points') + ' <small>' + tr('You have {n}', { n: T.fmt(S.fp) }) + ' · ' + tr('All income x{n}', { n: fmtX(fi.now) }) + '</small></h3>';
    h += '<div class="fcard' + (fi.worth ? ' worth' : '') + '"><div class="ft">' + tr('Start a new company') + '</div>';
    if (!fi.ok) h += '<div class="fd">' + tr('Earn {m} more to start a new company.', { m: money(fi.need) }) + '</div><div class="bar"><i style="width:' + (fi.pct * 100).toFixed(1) + '%"></i></div>';
    else {
      h += '<div class="fbig"><span>' + tr('All income x{n}', { n: fmtX(fi.now) }) + '</span><i>→</i><b>x' + fmtX(fi.after) + '</b><span class="fpc">+' + tr('{n} FP', { n: T.fmt(g) }) + '</span></div>';
      h += '<div class="fd">' + tr(fi.great ? 'A big jump, and worth it now.' : fi.worth ? 'Worth it now.' : 'You can, but the bonus is still small. Earn more first: it is worth it from x{w}.', { w: fmtX(fi.now * D.WORTH) }) + ' ' + tr('You start at $0 again: it takes about {t} minutes of play until you earn as much as now. Then you go further than before.', { t: fi.mins }) + '</div>';
      h += firstLine() + btn(tr('Start it (+{n} FP)', { n: T.fmt(g) }), 'prest', null, null, 'gold');
    }
    h += '<div class="fd sm">' + tr('Every Founder Point you ever earn adds {p}% to all income, for good. Spending points on upgrades does not lower it.', { p: Math.round(D.LEGACY * 100) }) + ' ' + tr('Points come from all you have ever earned ({m} so far), so each company has to go further than the last.', { m: money(S.life) }) + ' ' + tr('Awards give one point each, for upgrades only.') + '</div></div>';
    h += '<div class="keep"><div><b>' + tr('You keep') + '</b><ul><li>' + tr('Every car in your collection') + '</li><li>' + tr('Founder Points and their upgrades') + '</li><li>' + tr('Achievements, best race times and ghosts') + '</li><li>' + tr('The plans: buildings you had cost half next time') + '</li><li>' + tr('The collection book and lifetime stats') + '</li>' + (S.cups ? '<li>' + tr('Your Grand Cups') + '</li>' : '') + '</ul></div><div><b>' + tr('You start over') + '</b><ul><li>' + tr('Cash and the register') + '</li><li>' + tr('Every building and pad') + '</li><li>' + tr('Staff, upgrades and stock') + '</li><li>' + tr('Reputation and contracts') + '</li></ul></div></div></div>';
    h += '<div class="sec"><h3>' + tr('Founder upgrades') + '</h3>';
    D.FOUNDER.forEach(function (f) {
      var lv = S.fpUp[f.id] || 0, c = core.founderCost(f.id);
      h += '<div class="row"><div class="grow"><div class="nm">' + tr(f.name) + ' · ' + lv + '/' + f.max + '</div><div class="ds">' + tr(f.desc) + (f.id === 'offline' ? '. ' + tr('Now {p}% of normal, for up to {m} away.', { p: Math.round(core.offlineEff() * 100), m: T.time(core.offlineCap()) }) : '') + '</div></div>' + (lv < f.max ? btn(tr('{n} FP', { n: c }), 'fbuy', f.id, null, '', S.fp < c) : '<span class="ds">' + tr('Max') + '</span>') + '</div>';
    });
    return h + '</div>';
  }
  function renderAch() {
    var h = '<div class="sec"><h3>' + tr('Achievements') + ' <small>' + Object.keys(S.ach).length + '/' + D.ACHIEVEMENTS.length + '</small></h3><p class="note">' + tr(S.cycleN > 0 ? 'Each one also gives {n} Founder Point to spend.' : 'Each one also gives {n} Founder Point to spend, from your second company on.', { n: D.ACH_FP }) + '</p><div class="grid">';
    D.ACHIEVEMENTS.forEach(function (a) { var got = S.ach[a.id]; h += '<div class="cc' + (got ? '' : ' unk') + '"><div class="nm">' + (got ? '★ ' : '☆ ') + tr(a.name) + '</div><div class="ds">' + tr(a.text) + '</div></div>'; });
    h += '</div></div><div class="sec"><h3>' + tr('Records') + '</h3>';
    D.RACES.forEach(function (r) { var rec = S.races[r.id]; h += '<div class="row"><div class="grow"><div class="nm">' + tr(r.name) + '</div><div class="ds">' + (rec && rec.best ? tr('Best {t} s', { t: rec.best.toFixed(2) }) + ' · ' + tr(MEDAL[rec.medal][0]) : tr('Not raced yet')) + '</div></div></div>'; });
    h += '<div class="row"><div class="grow"><div class="ds">' + tr('Cars serviced {a} · restored {b} · sold {c} · contracts {d} · companies started {e}', { a: T.fmt(S.stats.serve), b: S.stats.restore, c: S.stats.sell, d: S.stats.contracts, e: S.stats.prestige }) + '</div></div></div>';
    return h + '</div>';
  }
  function renderSet() {
    var seg = function (k, opts) { return '<span class="seg">' + opts.map(function (o) { return '<button type="button" data-do="set" data-a="' + k + '" data-b="' + o[0] + '" class="' + (String(SET[k]) === String(o[0]) ? 'on' : '') + '">' + tr(o[1]) + '</button>'; }).join('') + '</span>'; };
    var h = '<div class="sec"><h3>' + tr('Settings') + '</h3>';
    h += '<div class="row"><div class="grow nm">' + tr('Graphics') + '</div>' + seg('q', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]) + '</div>';
    h += '<div class="row"><div class="grow nm">' + tr('Sound') + '</div><input type="range" id="sSfx" min="0" max="1" step="0.05" value="' + SET.sfx + '"></div>';
    h += '<div class="row"><div class="grow nm">' + tr('Music') + '</div><input type="range" id="sMus" min="0" max="1" step="0.05" value="' + SET.music + '"></div>';
    h += '<div class="row"><div class="grow nm">' + tr('Numbers') + '</div>' + seg('sci', [[false, '1.5M'], [true, '1.5e6']]) + '</div>';
    h += '<div class="row"><div class="grow"><div class="nm">' + tr('Buy by stepping on pads') + '</div><div class="ds">' + tr(touchUI() ? 'Off: tap USE on a pad to buy. Big buildings always ask first.' : 'Off: press E on a pad to buy. Big buildings always ask first.') + '</div></div>' + seg('walk', [[true, 'On'], [false, 'Off']]) + '</div>';
    h += '<div class="row"><div class="grow nm">' + tr('Language') + '</div><div data-lang-toggle></div></div>';
    h += '</div><div class="sec"><h3>' + tr('Your save') + '</h3><p class="note">' + tr('Saved in this browser. Copy the code to move it to another one.') + '</p>';
    h += '<textarea id="sCode" spellcheck="false" placeholder="' + tr('Paste a save code here') + '"></textarea><div class="acts" style="margin-top:6px">' + btn(tr('Copy save code'), 'exp', null, null, 'ghost') + btn(tr('Load code'), 'imp', null, null, 'ghost') + btn(tr('Reset everything'), 'reset', null, null, 'red') + '</div>' + T.oldGames(store, 'btn ghost') + '</div>';
    h += '<div class="sec help kbonly"><h3>' + tr('Controls') + '</h3><p class="note"><kbd>W A S D</kbd> ' + tr('walk or drive') + ' · <kbd>Shift</kbd> ' + tr('run') + ' · <kbd>Space</kbd> ' + tr('jump, or drift in a car') + ' · <kbd>E</kbd> ' + tr('use, hold to work') + ' · <kbd>F</kbd> ' + tr('leave a car') + ' · <kbd>R</kbd> ' + tr('reset car') + ' · <kbd>B</kbd> ' + tr('business') + ' · <kbd>C</kbd> ' + tr('cars') + ' · <kbd>M</kbd> ' + tr('sound') + ' · ' + tr('move the mouse to look, scroll to zoom') + ' · <kbd>Tab</kbd> ' + tr('hold for the cursor') + '</p></div>';
    return h;
  }
  function wireSettings() {
    var heard = function () { SET.mute = false; };   // (muted with M on a computer, a phone has no M: moving a slider is asking to hear it)
    $('sSfx').oninput = function () { heard(); SET.sfx = +this.value; applyVol(); };
    $('sMus').oninput = function () { heard(); SET.music = +this.value; applyVol(); };
    [].forEach.call($('pBody').querySelectorAll('[data-old]'), function (b) { b.onclick = function () { if (saver.back(b.getAttribute('data-old'))) location.reload(); else toast(T.say('Your old game could not be loaded')); }; });
    if (window.BackRoomLang && BackRoomLang.apply) BackRoomLang.apply($('pBody'));
  }
  function applyVol() { var q = SET.mute; Au.setVol(q ? 0 : SET.sfx, q ? 0 : SET.music); }
  function doPanel(a, x, y) {
    var r = null;
    if (a === 'mode') buyMode = isNaN(+x) ? x : +x;
    if (a === 'hire') { r = core.hire(x); if (r.ok) { Au.sfx('build'); toast(tr('Hired a {r}', { r: tr(D.STAFF.filter(function (s) { return s.id === x; })[0].name.toLowerCase()) })); } }
    if (a === 'up') { r = core.upgrade(x, core.upgradeQuote(x, buyMode).n ? buyMode : 1); if (r.ok) Au.sfx('click'); }   // Max with too little cash: try one level
    if (a === 'qbuy') { var kd = x, idd = y; quickBuy(kd, idd, function () { qFocus = null; doPanel(kd, idd); if ($('panel').hidden) openPanel(tab); }); return; }
    if (a === 'crew') { openShop('crew'); return; }
    if (a === 'tab') { tab = x; Au.sfx('click'); }
    if (a === 'train') { r = core.train(x); if (r.ok) { Au.sfx('done'); toast(tr('{r} trained to level {n}', { r: tr(STAFF_NAME[x]), n: core.trainLevel(x) }), 'green'); } }
    if (a === 'auto') core.setAuto(x, x === 'budget' ? +y : y === 'true');
    if (a === 'drive') { var c = core.findCar(+x); if (c) { if (P.mode === 'drive') exitCar(); var cst = carStats(c.uid), cl = world.carSpot(P.x, P.z, cst.len, cst.wid, life.carCircles()) || L.HOMECAR; spawnCar(c.uid, cl.x, cl.z, cl.yaw); closePanel(); enterCar(); } }
    if (a === 'gal') { var g = core.findCar(+x); r = core.setGallery(+x, !g.gal); }
    if (a === 'galbest') r = showBest();
    if (a === 'list') { r = core.listForSale(+x); if (r.ok) { toast(tr('Sent to the showroom')); if (CARX && CARX.uid === +x) { if (P.mode === 'drive') exitCar(); spawnCar(S.cars[0].uid, L.HOMECAR.x, L.HOMECAR.z, L.HOMECAR.yaw); } } }
    if (a === 'buycar') { r = core.buyCar(x); if (r.ok) { Au.sfx('build'); var nw = S.cars.filter(function (c) { return c.id === x; }).length === 1; toast(tr('{c} added to your collection', { c: CAR[x].name }) + (nw ? ' · ' + tr('+{p}% on everything', { p: Math.round(D.CAR_BONUS * 100) }) : ''), 'gold'); } }
    if (a === 'unlist') r = core.unlist(+x);
    if (a === 'stock') { r = core.buyStock(x); if (r.ok) Au.sfx('click'); }
    if (a === 'wreck') { r = core.buyWreck(x, true); if (r.ok) { Au.sfx('build'); toast(tr('The wreck is in the restoration bay')); } }
    if (a === 'rkeep' || a === 'rsell') { r = core.finishRestore(a === 'rkeep'); if (r.ok) Au.sfx('win'); }
    if (a === 'cpick') custUid = +x;
    if (a === 'cset') { r = core.customize(custUid, x, +y); if (r.ok) { Au.sfx('spray'); if (CARX && (CARX.uid === custUid || CARX.uid === 9)) refreshCar(); } }
    if (a === 'cacc') r = core.acceptContract(x);
    if (a === 'cdrop') core.dropContract(x);
    if (a === 'fbuy') { r = core.founderBuy(x); if (r.ok) Au.sfx('level'); }
    if (a === 'prest') return prestigeDlg();
    if (a === 'set') { SET[x] = y === 'true' ? true : y === 'false' ? false : y; if (x === 'sci') T.sci = SET.sci; if (x === 'q') { applyQuality(); T.warm(THREE, renderer, scene, camera); } }
    if (a === 'exp') { var code = store.exportText(S); $('sCode').value = code; try { navigator.clipboard.writeText(code); toast(tr('Save code copied')); } catch (e) {} return; }
    if (a === 'imp') { var o = store.importText($('sCode').value); if (!o) { toast(tr('That code did not work')); return; } confirmDlg(tr('Load this save?'), tr('It replaces the game in this browser.'), tr('Load it'), function () { if (saver.replace($('sCode').value)) location.reload(); else toast(tr('That code did not work')); }); return; }
    if (a === 'reset') { confirmDlg(T.say('Start over from nothing?'), T.startOver(tr('Your garage, cars, Founder Points and records are deleted.')), T.say('Delete my save'), function () { saver.wipe(); location.reload(); }, 'red'); return; }
    if (r && !r.ok && r.why) {
      Au.sfx('deny');
      if (r.why === 'Not enough cash' && (a === 'hire' || a === 'train' || a === 'up') && offerFor(a, x)) qFocus = { kind: a, id: x };   // offer Buy now on this one
      else toast(tr(r.why));
    } else if (r && r.ok) qFocus = null;
    save(); renderPanel();
  }
  function refreshCar() { var s = CARX.s; var g = M.car(CARX.id, core.findCar(CARX.uid).c); scene.remove(CARX.g); CARX.g = g; scene.add(g); CARX.st = carStats(CARX.uid); place(); }
  function prestigeDlg() {
    var fi = core.foundInfo(), n = S.cycleN + 2;
    confirmDlg(tr('Start a new company?'), firstLine() + tr('You get {n} Founder Points and all income goes from x{a} to x{b}. You keep your car collection, Founder upgrades, achievements and race records. Cash, buildings, staff, upgrades, stock and reputation start again.', { n: T.fmt(fi.fp), a: fmtX(fi.now), b: fmtX(fi.after) }) + '<br><br>' + tr('You start at $0 again: it takes about {t} minutes of play until you earn as much as now. Then you go further than before.', { t: fi.mins }), tr('Start it'), function () {
      var r = core.prestige(); if (!r.ok) { toast(tr(r.why)); return; }
      if (P.mode === 'drive') exitCar();
      race.stop(); $('raceHud').hidden = true; $('count').hidden = true; closePanel(); save(); founding = true;
      // the ceremony: the points count up, the new bonus lands, then the lot is rebuilt from scratch (a reload), so
      // every building pops back in as you buy it again
      Au.sfx('fanfare'); buzz([30, 60, 30, 60, 120]);
      showDlg('<div class="founded"><div class="fk">' + tr('Company {n}', { n: n }) + '</div><h2>' + tr('Your new company is open') + '</h2><div class="fp">+' + tr('{n} FP', { n: '<span id="fdN">0</span>' }) + '</div><div class="fx">' + tr('All income x{n}', { n: fmtX(fi.after) }) + '</div><p>' + tr('Everything you build now earns x{n}. The early stages will go by fast.', { n: fmtX(fi.after) }) + '</p><div class="acts"><button class="btn gold" id="fdGo" type="button">' + tr('Open the doors') + '</button></div></div>');
      var t0 = performance.now(), tick = function () { var k = Math.min(1, (performance.now() - t0) / 1100), e = 1 - Math.pow(1 - k, 3), el = $('fdN'); if (!el) return; el.textContent = T.fmt(Math.round(r.fp * e)); if (k < 1) requestAnimationFrame(tick); else { el.parentNode.classList.add('land'); Au.sfx('level'); } };
      requestAnimationFrame(tick);
      for (var i = 0; i < 4; i++) setTimeout(function () { world.confetti(P.x + (Math.random() - 0.5) * 8, 4, P.z + (Math.random() - 0.5) * 8, 60, 6); }, i * 260);
      try { sessionStorage.setItem('gearhead:founded', '1'); } catch (e) {}   // the new company's first screen greets you with its number and bonus
      $('fdGo').onclick = function () { location.reload(); };
    }, 'gold');
  }
  // ---------- small dialogs
  var dlgAt = 0, dlgShut = null;   // dlgShut: what it means when the dialog is shut without an answer
  function showDlg(html) { dlgAt = performance.now(); dlgShut = null; $('dlgBody').innerHTML = pic(html); $('dlg').hidden = false; keys = {}; eHeld = false; }
  function closeDlg() { $('dlg').hidden = true; dlgShut = null; }
  function leaveDlg() { var f = dlgShut; closeDlg(); if (f) f(); }
  function confirmDlg(title, body, yes, fn, cls) {
    showDlg('<h2 data-noi18n>' + esc(title) + '</h2>' + (/^<p/.test(body) ? body : '<p>' + body + '</p>') + '<div class="acts stick"><button class="btn ghost" type="button" id="dNo">' + tr('Cancel') + '</button><button class="btn ' + (cls || 'gold') + '" type="button" id="dYes">' + esc(yes) + '</button></div>');
    var at = performance.now();
    $('dNo').onclick = closeDlg; $('dYes').onclick = function (e) { if (e.timeStamp - at < 500) return; closeDlg(); fn(); };   // (the second half of a double tap does not answer)
  }
  $('dlg').addEventListener('click', function (e) { if (e.target === $('dlg') && !founding && e.timeStamp - dlgAt > 500) leaveDlg(); });

  /* The foreman asks once, when he is hired, how he may spend; until you answer he spends nothing. Closing it means: not at all. */
  function foremanAsk() {
    if (!started || race.run || P.mode !== 'walk' || anyOverlay() || adPlaying || core.hold || !core.foreAsk()) return;
    var opt = [[0, tr('A little: {p}%', { p: Math.round(D.FOREMAN.budgets[0] * 100) })], [1, tr('Some: {p}%', { p: Math.round(D.FOREMAN.budgets[1] * 100) })], [2, tr('A lot: {p}%', { p: Math.round(D.FOREMAN.budgets[2] * 100) })], [-1, tr('Nothing: I buy it all')]], at = performance.now();
    showDlg('<h2 data-noi18n>' + tr('How much of what you earn may your foreman use?') + '</h2><p>' + tr('He puts a share of the register money in his own pot and buys upgrades and training with it, also while you are away. He never touches the rest.') + '</p><div class="acts col fask">' + opt.map(function (o) { return '<button class="btn ' + (o[0] < 0 ? 'ghost' : '') + '" type="button" data-fore="' + o[0] + '">' + o[1] + '</button>'; }).join('') + '</div><p class="note">' + tr('You can change this any time under Staff.') + '</p>');
    $('dlgBody').querySelectorAll('[data-fore]').forEach(function (b) { b.onclick = function (e) { if (e.timeStamp - at < 500) return; core.foreAnswer(+b.dataset.fore); closeDlg(); dirtyPanel = true; save(); }; });
    dlgShut = function () { core.foreAnswer(-1); dirtyPanel = true; save(); toast(tr('Your foreman spends nothing. You can change this under Staff.')); };
  }
  // what the staff did with the away pay: the foreman's share, and the restorers' wrecks and parts
  function awayNote(a) {
    var fore = a.buys && a.fore > a.total * 0.01 ? a.fore : 0, cars = a.spent - a.fore > a.total * 0.01 ? a.spent - a.fore : 0, v = { m: money(a.total), f: money(fore), n: a.buys, c: money(cars) };
    return (fore && cars ? tr('They earned {m} in all: the foreman put {f} into {n} upgrades and lessons, and {c} went on cars to restore.', v) :
      fore ? tr('They earned {m} in all, and the foreman put {f} of it into {n} upgrades and lessons.', v) :
      cars ? tr('They earned {m} in all, and {c} of it went on cars to restore.', v) :
      tr('Only work your staff and machines do counts while you are away.'));
  }

  // ---------- start
  function begin() {
    if ($('title').hidden) return;
    $('title').hidden = true; started = true; Au.start(); applyVol();
    // the first moments of a new company: say what the Founder bonus is doing
    var justFounded = false; try { justFounded = sessionStorage.getItem('gearhead:founded') === '1'; sessionStorage.removeItem('gearhead:founded'); } catch (e) {}
    if (S.cycleN > 0 && justFounded) setTimeout(function () { banner(tr('Company {n}', { n: S.cycleN + 1 }), tr('All income x{n}', { n: fmtX(core.legacyMult()) }), 'gold'); }, 500);
    if (away && away.total > 0) {
      showDlg('<h2>' + tr('Welcome back!') + '</h2><p>' + tr('You were away {t}. Your staff kept the shop running at {p}% for {c} ({m} max). Yours to spend:', { t: T.time(away.raw || away.away), c: T.time(away.away), m: T.time(away.cap || away.away), p: Math.round(away.eff * 100) }) + '</p><div class="wb-big" id="wbN">+$0</div>' +
        '<p class="note">' + awayNote(away) + '</p><div class="wbacts"><button class="btn gold big" id="wbOk" type="button">' + tr('Collect') + '</button><button class="btn ghost" id="wbAd" type="button" hidden data-no-ad-refresh>📺 ' + tr('Watch ad: +{n}%', { n: window.TycoonAds ? Math.round(TycoonAds.AWAY * 100) : 0 }) + '</button></div>');
      $('wbOk').focus({ preventScroll: true });
      var wbPay = away.total, wbTotal = Math.max(0, away.total - away.spent), wbT0 = performance.now();   // the big number is what went into your cash
      (function count() { if (!$('wbN')) return; var k = Math.min(1, (performance.now() - wbT0) / 1400); $('wbN').textContent = '+' + money(wbTotal * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(count); })();
      Au.sfx('lucky'); var shower = setInterval(function () { coinsFrom(Math.random() * innerWidth, -20, 2); }, 90); setTimeout(function () { clearInterval(shower); }, 1300);
      shownCash = Math.max(0, S.cash - wbTotal); wbHold = true;
      $('wbAd').hidden = !(window.TycoonAds && TycoonAds.ready('away'));
      $('wbAd').onclick = function () {
        var b = this;
        TycoonAds.watch('away', function () {
          var more = wbPay * TycoonAds.AWAY; core.grant(more, 'ad'); b.dataset.used = 1; b.hidden = true; wbTotal += more;
          if ($('wbN')) { $('wbN').textContent = '+' + money(wbTotal); var r = $('wbN').getBoundingClientRect(); coinsFrom(r.left + r.width / 2, r.top + r.height / 2, 12); }
          Au.sfx('lucky'); toast(tr('Ad reward: +{m}', { m: money(more) }), 'gold'); save();
        });
      };
      $('wbOk').onclick = function () { var r = $('wbN').getBoundingClientRect(); wbHold = false; closeDlg(); coinsFrom(r.left + r.width / 2, r.top + r.height / 2, 16); Au.sfx('till'); world.confetti(P.x, 3, P.z, 50, 3); };
    }
    away = null;
  }
  $('play').onclick = begin;
  // a first tap switches the page to touch controls, which can shift the card before the click lands
  $('play').addEventListener('touchend', function (e) { e.preventDefault(); begin(); });
  if (saved) $('play').textContent = tr('Continue');
  // "Open the doors" of a new company loads the page again: straight on, not back to the title card
  try { if (saved && S.cycleN > 0 && sessionStorage.getItem('gearhead:founded') === '1') begin(); } catch (e) {}

  // ---------- autosave
  var saveT = 0;
  addEventListener('pagehide', save);
  T.watchGL(canvas, save, true);
  document.addEventListener('visibilitychange', function () { if (T.stale) return; if (document.hidden) save(); else { var r = core.welcomeBack(); if (r && r.total > 0) toast(r.spent > r.total * 0.01 ? tr('While you were away: +{m}, after {s} your staff spent', { m: money(Math.max(0, r.total - r.spent)), s: money(r.spent) }) : tr('While you were away: +{m}', { m: money(r.total) }), 'green'); save(); } });

  // ---------- dev tools (localhost or automation only, with ?dev=1)
  if (dev) {
    window.Gearhead.dev = {
      cash: function (n) { S.cash += n; },
      rep: function (n) { S.rep += n; },
      late: function () {   // a late-game state: built up to the HQ, staffed, cars collected
        S.cash += 2e7; S.rep = 26000; S.life += 5e7; S.cycle += 5e7;
        D.PADS.forEach(function (p) { if (p.stage < 6) { S.built[p.id] = 1; } });
        S.staff.mechanic = core.bays(); S.staff.sales = core.staffCap('sales'); S.staff.restorer = 2; S.staff.factory = 3; ['cashier', 'valet', 'detailer', 'foreman'].forEach(function (r) { S.staff[r] = core.staffCap(r); });
        ['zest', 'vela', 'regent', 'sovereign', 'vortexa'].forEach(function (id) { core.buyCar(id); });
        ['meridian', 'ridgeback', 'mudlark', 'sovereign'].forEach(function (id) { if (CAR[id]) core.buyStock(id); });
        S.cars.slice(1, 4).forEach(function (c) { c.gal = true; });
        world.sync(core); for (var i = 0; i < 450; i++) core.step(0.1); core.ev.length = 0; save();
      },
      end: function () {   // everything built, Motor Valley included
        S.rep = 80000; D.PADS.forEach(function (p) { S.built[p.id] = 1; }); S.cash += 1e15; S.cycle += 1e15; S.life += 1e15;
        world.sync(core); for (var i = 0; i < 450; i++) core.step(0.1); core.ev.length = 0; save();
      },
      info: function () { return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, scale: window.AutoRes ? AutoRes.scale : 1 }; },
      founder: function (fp) { S.fp += fp; S.fpAll += fp; },
      skip: function (s) { return core.skipTime(s); },
      run: function (s) { for (var i = 0; i < s * 10; i++) core.step(0.1); },   // play s seconds at once (slacking included)
      player: function (x, z) { if (P.mode === 'drive') exitCar(); P.x = x; P.z = z; },
      cam: function (yaw, pitch, dist) { cam.yaw = yaw; cam.pitch = pitch; if (dist) cam.dist = dist; cam.idle = -1e9; },
      drive: function (uid) { var c = core.findCar(uid) || S.cars[0]; spawnCar(c.uid, P.x + 3, P.z, P.yaw); enterCar(); },
      car: function () { return CARX && CARX.s; },
      startRace: function (id) { startRace(id); },   // (dev.race is the race object itself, below)
      press: function (k, on) { keys[k] = on; },
      P: P, world: world, life: life, race: race, camera: camera
    };
  }
  window.Gearhead.P = P; window.Gearhead.barnV = barnV;

  // ---------- the rush, every frame: gift boxes, the trail, the combo timer, VIP sparkle
  var sparkT = 0;
  function rush(dt) {
    world.showGift(core.gift ? core.gift.spot : null);
    if (core.gift && world.giftAt && P.mode === 'walk' && near(world.giftAt.x, world.giftAt.z, 1.8)) {
      var gx = world.giftAt.x, gz = world.giftAt.z, amt = core.openGift();
      if (amt > 0) { Au.sfx('gift'); world.confetti(gx, 1.5, gz, 60, 3); world.sparkle(gx, 1, gz, 24); floatText('+' + money(amt), gx, 2.2, gz, 'big'); coinsFrom3D(gx, 1, gz, 10, 4); toast(tr('Gift box: +{m}', { m: money(amt) }), 'pink'); buzz([20, 30, 40]); }
      world.showGift(null);
    }
    wayTo(dt);
    var c = core.combo, left = c.n > 0 ? 1 - (S.time - c.t) / D.COMBO.gap : 0;
    $('combo').hidden = !(left > 0);
    if (left > 0) { $('comboN').textContent = 'x' + core.comboMult().toFixed(1); $('comboL').textContent = tr('Combo'); $('comboBar').style.width = (left * 100) + '%'; }
    // VIP and the Founder 01: a trail of gold sparkles
    sparkT -= dt;
    if (sparkT <= 0) {
      sparkT = 0.12;
      if (core.perks.vip && P.mode === 'walk') world.sparkle(P.x + (Math.random() - 0.5) * 0.8, 1 + Math.random() * 1.4, P.z + (Math.random() - 0.5) * 0.8, 1, [0xffd21f, 0xfff27a, 0xffffff], 0.35);
      if (CARX && CARX.id === 'founder') world.sparkle(CARX.s.x + (Math.random() - 0.5) * 3, 0.8 + Math.random(), CARX.s.z + (Math.random() - 0.5) * 3, 2, [0xffd21f, 0xfff27a, 0xffffff], 0.4);
    }
  }

  // ---------- slacking helpers: a bubble over each one (or an arrow at the screen edge when they are out of view);
  // walking up to one or tapping them wakes them with a pop and a "Back to work!"
  var bubbles = {}, slackTold = 0, slackToldT = -1e9, bv = new THREE.Vector3(), SLK = { nap: ['💤', 'Zzz'], phone: ['📱', 'On the phone'], lean: ['😎', 'Chilling'], 'break': ['☕', 'On a break'] };
  function touchUI() { return document.body.classList.contains('touch'); }
  function wakeUp(key) { if (core.wake(key, 'player')) save(); }
  function wokeFx(key, by) {
    var p = life.helperAt(key); life.pop(key);
    var b = bubbles[key]; if (b) { b.el.classList.add('popd'); (function (el) { setTimeout(function () { el.remove(); }, 300); })(b.el); delete bubbles[key]; }
    if (!p) return;
    if (by === 'foreman') { floatText(tr('Foreman: back to work!'), p.x, 2.9, p.z, 'crew'); world.puff(p.x, 1.2, p.z, 5, 0xffffff, 1.5); if (near(p.x, p.z, 16)) Au.sfx('pop'); return; }
    floatText(tr('Back to work!') + ' x2', p.x, 2.9, p.z, 'wake'); world.puff(p.x, 1.2, p.z, 10, 0xffffff, 2.5); world.sparkle(p.x, 1.8, p.z, 16);
    Au.sfx('pop'); setTimeout(function () { Au.sfx('cp'); }, 90); buzz([15, 30, 25]);
  }
  function slackers(dt) {
    var list = core.slackers(), seen = {}, W = innerWidth, H = innerHeight, busy = anyOverlay() || !started;
    $('slk').hidden = busy;
    list.forEach(function (s) {
      var p = life.helperAt(s.key); if (!p) return;
      if (!busy && P.mode === 'walk' && near(p.x, p.z, 2.4)) { wakeUp(s.key); return; }
      seen[s.key] = 1;
      var b = bubbles[s.key];
      if (!b || b.kind !== s.kind) {
        if (b) b.el.remove();
        var el = document.createElement('div'); el.className = 'slk'; el.setAttribute('data-no-ad-refresh', '');
        el.innerHTML = '<span class="ar">▲</span><span class="em">' + pic(SLK[s.kind][0]) + '</span><b>' + esc(tr(SLK[s.kind][1])) + '</b>';
        (function (k) { el.addEventListener('click', function (e) { e.stopPropagation(); if (!el.classList.contains('edge')) wakeUp(k); }); el.addEventListener('touchend', function (e) { e.preventDefault(); e.stopPropagation(); if (!el.classList.contains('edge')) wakeUp(k); }); })(s.key);
        $('slk').appendChild(el); b = bubbles[s.key] = { el: el, kind: s.kind };
      }
      bv.set(p.x, 2.75, p.z).project(camera);
      var behind = bv.z > 1, x = (bv.x + 1) / 2 * W, y = (1 - bv.y) / 2 * H, m = 30;
      var off = behind || x < m || x > W - m || y < m || y > H - m;
      if (off) {   // pin it to the left or right edge, in the middle band of the screen, pointing toward them
        var dx = x - W / 2, dy = y - H / 2; if (behind) { dx = -dx; dy = -dy; }
        var ang = Math.atan2(dy, dx); x = dx < 0 ? m + 4 : W - m - 4; y = Math.max(H * 0.3, Math.min(H * 0.56, H / 2 + Math.tan(Math.max(-1, Math.min(1, ang))) * H * 0.2));
        b.el.querySelector('.ar').style.transform = 'rotate(' + (ang * 180 / Math.PI + 90) + 'deg)';
      }
      // clear of the register's own label: under it
      if (!off && world.tillLabel.visible) {
        var tl = world.tillLabel, tp = tl.position, lx, ly; bv.set(tp.x, tp.y, tp.z).project(camera); lx = (bv.x + 1) / 2 * W; ly = (1 - bv.y) / 2 * H;
        if (bv.z < 1) { bv.set(tp.x, tp.y + tl.scale.y / 2, tp.z).project(camera); var hh = ly - (1 - bv.y) / 2 * H; if (Math.abs(x - lx) < hh * 3.2 + 50 && Math.abs(y - ly) < hh + 26) y = ly + hh + 30; }
      }
      b.el.classList.toggle('edge', off);
      b.el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
    });
    for (var k in bubbles) if (!seen[k]) { bubbles[k].el.remove(); delete bubbles[k]; }
  }
  // a click or a short tap on a slacking helper in the 3D view wakes them too
  function tapAt(cx, cy) {
    var best = null, bd = 60 * 60;
    core.slackers().forEach(function (s) { var p = life.helperAt(s.key); if (!p) return; bv.set(p.x, 1.1, p.z).project(camera); if (bv.z > 1) return; var dx = (bv.x + 1) / 2 * innerWidth - cx, dy = (1 - bv.y) / 2 * innerHeight - cy, d = dx * dx + dy * dy; if (d < bd) { bd = d; best = s.key; } });
    if (best) wakeUp(best);
  }
  var tapD = null;
  canvas.addEventListener('mousedown', function (e) { tapD = locked() || !wantLock ? null : { x: e.clientX, y: e.clientY, t: performance.now() }; });
  canvas.addEventListener('mouseup', function (e) { if (tapD && Math.hypot(e.clientX - tapD.x, e.clientY - tapD.y) < 6 && performance.now() - tapD.t < 400) tapAt(e.clientX, e.clientY); tapD = null; });
  canvas.addEventListener('touchstart', function (e) { var t = e.changedTouches[0]; tapD = { x: t.clientX, y: t.clientY, t: performance.now(), id: t.identifier }; }, { passive: true });
  canvas.addEventListener('touchend', function (e) { for (var i = 0; i < e.changedTouches.length; i++) { var t = e.changedTouches[i]; if (tapD && t.identifier === tapD.id && Math.hypot(t.clientX - tapD.x, t.clientY - tapD.y) < 10 && performance.now() - tapD.t < 350) tapAt(t.clientX, t.clientY); } tapD = null; }, { passive: true });

  // ---------- the loop
  var econ = T.stepper(0.1, function (dt) { core.step(dt); });
  world.sync(core);
  var last = performance.now(), first = true, padSyncT = 0, t = 0;
  function frame(now) {
    if (T.stale) return;   // a newer tab has taken over (T.oneTab)
    requestAnimationFrame(frame);
    var real = Math.max(0, (now - last) / 1000), dt = Math.min(0.25, real); last = now;
    stepMouseLock(dt);
    if (adPlaying) return;   // an ad is playing: everything waits
    t += dt;
    econ(Math.min(0.5, real));
    events(); dropTick(dt);
    padSyncT -= dt; if (padSyncT <= 0) { padSyncT = 0.25; world.sync(core); world.setBarn(core.barn.open(), core.barn.crates()); if (second === 'barn' && !anyOverlay()) barnMute += 0.25; }
    if (barnV.isOpen()) {   // inside the old barn: the business runs on, the town is not drawn
      life.update(dt, t, first); rollCash(dt); barnV.frame(dt); saveT += dt; if (saveT > 5) { saveT = 0; save(); } return;
    }
    var paused = !$('panel').hidden || !$('dlg').hidden || !$('title').hidden;
    // movement in small steps, so a slow frame never lets anything pass through a wall
    var n = Math.max(1, Math.ceil(dt / (1 / 60))), h = dt / n;
    if (P.mode === 'walk') { for (var i = 0; i < n; i++) walk(paused ? 0 : h); if (!paused) doActions(dt); }
    else { if (!(paused && race.run)) for (i = 0; i < n; i++) { drive(h); raceTick(h); }   // (a race waits while the menu is open)
      if (!paused) doActions(dt); }
    if (CARX && P.mode !== 'drive' && CARX.key !== JSON.stringify((core.findCar(CARX.uid) || {}).c)) { CARX.key = JSON.stringify((core.findCar(CARX.uid) || {}).c); refreshCar(); }
    life.block = CARX && (P.mode !== 'drive' || Math.abs(CARX.s.speed) < 2) ? { x: CARX.s.x, z: CARX.s.z } : null;
    life.update(dt, t, first); first = false;
    // staff at work: sparks and sounds from staffed bays now and then
    core.bayList().forEach(function (b) { if (b.staffed && b.cust && b.cust.t > 1.2 && Math.random() < dt * 2) jobFx(b.i, b.cust.job); });
    world.focus = P.mode === 'drive' && CARX ? { x: CARX.s.x, z: CARX.s.z } : { x: P.x, z: P.z };
    stepPet(dt, now / 1000);
    world.update(dt, core, camPos);
    updateCam(dt);
    hud(dt); updateFloats(dt); rollCash(dt); rush(dt); slackers(dt);
    M.lod(camera);
    renderer.render(scene, camera);
    saveT += dt; if (saveT > 5) { saveT = 0; save(); }
  }
  T.labels(); T.trackpad();
  T.warm(THREE, renderer, scene, camera);
  requestAnimationFrame(frame);
})();
