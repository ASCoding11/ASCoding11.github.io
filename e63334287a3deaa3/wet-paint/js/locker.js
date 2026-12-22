/*
 * Wet Paint: the locker (WP.locker). Fetched by js/looks.js only for someone who may see it. Four kinds of look:
 *   guard    what every guard in the museum wears, and you when you play as one (drawn by js/guardwear.js)
 *   paint    the colour of the runs on your own fakes, on the picture, the wall and the floor. Never on the computer
 *            thieves': there you are the one looking for a run, and a brighter one would help you
 *   getaway  what goes off round you for the second and a half after you get out
 *   card     the paper the start card and the result are printed on
 * LOOKS ONLY. None of them changes a speed, a distance, a time or what anyone can see: guards never look at a colour
 * (js/heist.js), and a run keeps its shape, its place and its moment. There is no look for the player on purpose: they
 * hide among their doubles, so one would make them easier or harder to find.
 *
 * WHERE THE LOOKS COME FROM: the ones for sale are ../shop/catalog/wet-paint.js (names, colours, rarity, price). The seven
 * in EARNED below can't be bought: this file counts what the player has done. Each needs its drawing here, by its name
 * in the id (wp-paint-<this>): PAINT, GETAWAY, OUTFIT, and a card class in locker.css. tests/locker.js checks that.
 *
 * WHO CAN WEAR WHAT: a captain, while nothing is on sale, everything (free()). Otherwise what they have earned, and what
 * the shop says they own. THE SHOP OWNS NOTHING HERE until it opens (README.md, "Opening the locker's shop").
 *
 * SAVED IN THIS BROWSER: 'wetpaint:looks' { v: 1, paint, getaway, card } ids worn; 'wetpaint:guard' the guards' outfit
 * (cast.html's too); 'wetpaint:career' { v: 1, all, clean, shook, cases, fast, works: [ids] }. Once the shop is open, a bought look
 * that is worn is kept by ../cosmetics.js instead. 'fast' is kept here and not read from
 * 'wetpaint:best', which may still hold a time from before copies had to be painted.
 *
 *   WP.locker.paint(runs)        colour a new fake's runs            .away(scene, pos), .step(dt)   the getaway
 *   WP.locker.done(result)       count a finished job                .access()                      who may see it changed
 */
(function () {
  'use strict';
  var WP = window.WP, C = window.BackRoomCosmetics, T = THREE, L = window.BackRoomLang, M = WP.museum, ART = WP.ART, GAME = 'wet-paint', TAU = Math.PI * 2;
  if (!C || !M || WP.locker) return;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }
  function t(s, v) { return L.t(s, v); }
  function es() { return L.get() === 'es'; }
  function read(k) { try { var o = JSON.parse(localStorage.getItem(k)); return o && typeof o === 'object' && o.v === 1 ? o : {}; } catch (e) { return {}; } }
  function write(k, o) { o.v = 1; try { localStorage.setItem(k, JSON.stringify(o)); } catch (e) {} }

  // ==================================================================== the looks players earn
  var EARNED = [
    { slot: 'paint', key: 'forgers-green', name: 'Forger\u2019s Green', rarity: 'uncommon', stat: 'all', goal: 5, how: 'As the thief, get away with all three pictures 5 times.' },
    { slot: 'paint', key: 'midnight-oil', name: 'Midnight Oil', rarity: 'epic', stat: 'fast', goal: 180, how: 'As the thief, get away with all three pictures in under 3:00.' },
    { slot: 'paint', key: 'old-master', name: 'Old Master', rarity: 'legendary', stat: 'all', goal: 25, how: 'As the thief, get away with all three pictures 25 times.' },
    { slot: 'getaway', key: 'paper-planes', name: 'Paper Planes', rarity: 'rare', stat: 'shook', goal: 5, how: 'Lose the guards after a chase and still get away with all three. Do it in 5 rounds.' },
    { slot: 'getaway', key: 'grand-finale', name: 'Grand Finale', rarity: 'legendary', stat: 'works', goal: 45, how: 'Get away with every picture the list can ask for.' },
    { slot: 'card', key: 'evidence-board', name: 'Evidence Board', rarity: 'rare', stat: 'cases', goal: 10, how: 'As the guard, catch both thieves in 10 rounds.' },
    { slot: 'card', key: 'spotless', name: 'Spotless', rarity: 'epic', stat: 'clean', goal: 10, how: 'Get away clean 10 times: all three pictures, and no fake noticed.' }
  ];
  EARNED.forEach(function (e) { e.id = 'wp-' + e.slot + '-' + e.key; e.earned = true; });
  EARNED[4].goal = M.job.fit.length;                                  // the real number of pictures, whatever the museum holds
  var SLOTS = [['guard', 'Guard outfits', 'What every guard in the museum wears, and you when you play as one.'], ['paint', 'Paint runs', 'The colour your fakes run in. They run just as soon, and are noticed just as easily.'],
    ['getaway', 'Getaways', 'What goes off when you get out of the museum.'], ['card', 'Cards', 'The paper your start card is printed on.']];
  var ITEMS = C.catalogItems(GAME).map(function (it) { return { slot: it.slot, key: it.id.slice(('wp-' + it.slot + '-').length), id: it.id, name: it.name, rarity: it.rarity, c1: it.c1, c2: it.c2, shop: it }; }).concat(EARNED), BY = {};
  ITEMS.forEach(function (it) { BY[it.id] = it; });

  // ==================================================================== how each is drawn
  // paint: cols are the runs' colours in turn (the pool on the floor too); ink, if there is one, is a 32 px tile painted along the run
  function tile(paint) { var c = el('canvas'), g; c.width = c.height = 32; g = c.getContext('2d'); paint(g); return c; }
  function dot(g, x, y, r) { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }
  function rows(cols) { return function (g) { var h = 32 / cols.length; cols.forEach(function (c, i) { g.fillStyle = c; g.fillRect(0, i * h, 32, h + 0.5); }); }; }
  var PAINT = {
    'cobalt-blue': { cols: ['#2f5fe0'] }, 'poppy-red': { cols: ['#e2382d'] }, 'violet-ink': { cols: ['#7a3fd1'] }, 'marigold': { cols: ['#f2a516'] },
    'candy-stripe': { cols: ['#f0468a'], ink: rows(['#f0468a', '#ffffff', '#f0468a', '#ffffff']) },
    'starry-night': { cols: ['#24347a'], ink: function (g) { g.fillStyle = '#24347a'; g.fillRect(0, 0, 32, 32); g.fillStyle = '#ffe07a'; [[5, 5, 2.4], [15, 13, 1.7], [26, 4, 1.7], [23, 21, 2.4], [9, 25, 1.9], [30, 29, 1.4]].forEach(function (d) { dot(g, d[0], d[1], d[2]); }); } },
    'rainbow-row': { cols: ['#e2382d', '#f57c1a', '#f2c016', '#2f9e4f', '#2f7be0', '#7a3fd1', '#f0468a'] },
    'liquid-gold': { cols: ['#d89a1c'], ink: rows(['#b87812', '#d89a1c', '#f2c64a', '#fff0b0', '#f2c64a', '#d89a1c']) },
    'forgers-green': { cols: ['#1f7a4d'], ink: rows(['#1f7a4d', '#1f7a4d', '#7cc79a', '#14583a', '#1f7a4d', '#1f7a4d', '#7cc79a', '#14583a']) },
    'midnight-oil': { cols: ['#1d1a2e'], ink: rows(['#1d1a2e', '#1d1a2e', '#5b2a9e', '#1f8fa8', '#3fbf8a', '#c23f9a', '#1d1a2e', '#1d1a2e']) },
    'old-master': { cols: ['#7a3b1c', '#b8862a', '#8e2f3a', '#2f5a52'] }
  };
  // give each run its colour, and its tile if the paint has one
  function dip(runs, key) {
    var p = PAINT[key]; if (!p) return; if (p.ink && !p.pat) { p.tile = tile(p.ink); p.pat = p.tile.getContext('2d').createPattern(p.tile, 'repeat'); }
    runs.forEach(function (q, i) { q.col = p.cols[i % p.cols.length]; q.ink = p.pat || null; });
  }

  // getaway: n pieces, each a flat shape facing you. piece(g) paints it white-on-clear or in its own colours (64 px, middle 0,0);
  // move(i, n, k, r) is where it is at k (0 to 1): [across, up, towards you, turn, squash, size] in metres and radians, r its own random numbers
  var PARTY = ['#e2382d', '#f2a516', '#2f7be0', '#2f9e4f', '#f0468a', '#7a3fd1'];
  function out(k) { return 1 - (1 - k) * (1 - k); }
  function burst(up, wide, fall) { return function (i, n, k, r) { var a = i / n * TAU + r[0], d = out(k) * wide * (0.45 + r[1] * 0.55); return [Math.cos(a) * d, 0.7 + out(Math.min(1, k * 1.5)) * up * (0.5 + r[2] * 0.6) - k * k * fall, Math.sin(a) * d * 0.7, r[3] * TAU + k * 7 * (r[0] - 0.5), Math.cos(k * 14 * (0.4 + r[1]) + r[2] * 6), 1]; }; }
  function star(g, R, q) { g.beginPath(); for (var i = 0; i < 10; i++) { var a = i * TAU / 10 - TAU / 4, d = i % 2 ? R * q : R; g.lineTo(Math.cos(a) * d, Math.sin(a) * d); } g.closePath(); g.fill(); }
  var GETAWAY = {
    'confetti-pop': { n: 44, size: 0.18, cols: PARTY, piece: function (g) { g.fillStyle = '#fff'; g.fillRect(-26, -15, 52, 30); }, move: burst(1.5, 1.6, 1.5) },
    'paint-splash': { n: 30, size: 0.27, cols: ['#2f5fe0', '#f0468a', '#f2a516', '#2f9e4f'], piece: function (g) { g.fillStyle = '#fff'; dot(g, 0, 6, 19); g.beginPath(); g.moveTo(-17, -2); g.quadraticCurveTo(-4, -12, 0, -30); g.quadraticCurveTo(4, -12, 17, -2); g.fill(); },
      move: function (i, n, k, r) { var a = i / n * TAU + r[0] * 0.4, d = out(k) * (0.7 + r[1] * 1.1), y = 0.6 + k * (2.2 + r[2] * 1.4) - k * k * 3.1; return [Math.cos(a) * d, Math.max(0.08, y), Math.sin(a) * d * 0.7, 0, 1, 0.7 + r[3] * 0.7]; } },
    'rose-petals': { n: 36, size: 0.23, cols: ['#d93a5e', '#f07a94', '#b3224a', '#ffb3c1'], piece: function (g) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(0, 28); g.bezierCurveTo(-34, 6, -22, -30, 0, -18); g.bezierCurveTo(22, -30, 34, 6, 0, 28); g.fill(); },
      move: function (i, n, k, r) { return [(r[0] - 0.5) * 2.8 + Math.sin(k * 5 + r[1] * 6) * 0.22, 2.35 + r[2] * 0.4 - k * (1.5 + r[3] * 1), (r[1] - 0.5) * 1.8, r[3] * TAU + Math.sin(k * 6 + r[0] * 6), 0.45 + 0.55 * Math.abs(Math.cos(k * 5 + r[2] * 6)), 1]; } },
    'ticket-storm': { n: 30, size: 0.32, cols: ['#f6e6be', '#f1c9b4', '#cfe0d2'], piece: function (g) { g.fillStyle = '#fff'; g.fillRect(-29, -16, 58, 32); g.fillStyle = '#8e2f3a'; g.fillRect(-29, -16, 9, 32); g.fillRect(-12, -7, 32, 4); g.fillRect(-12, 2, 22, 4); g.globalCompositeOperation = 'destination-out'; dot(g, 29, 0, 6); dot(g, -29, 0, 6); g.globalCompositeOperation = 'source-over'; },
      move: function (i, n, k, r) { var a = i / n * TAU * 2 + k * 5.5, d = 0.55 + 0.65 * k + r[0] * 0.3; return [Math.cos(a) * d, 0.15 + i / n * 1.3 + out(k) * 1.05, Math.sin(a) * d, Math.sin(k * 8 + r[1] * 6) * 0.6, 0.5 + 0.5 * Math.abs(Math.cos(a)), 1]; } },
    'golden-frames': { n: 9, size: 0.52, cols: ['#ffffff'], piece: function (g) { var i; g.lineJoin = 'miter'; [[13, '#7a5410'], [9, '#d9a93a'], [3, '#fff0b0']].forEach(function (q) { g.lineWidth = q[0]; g.strokeStyle = q[1]; g.strokeRect(-22, -22, 44, 44); }); g.fillStyle = '#d9a93a'; for (i = 0; i < 4; i++) dot(g, i % 2 ? 23 : -23, i > 1 ? 23 : -23, 7); },
      move: function (i, n, k, r) { var a = i / n * TAU + k * 3.2, d = 1.25 * out(Math.min(1, k * 2)); return [Math.cos(a) * d, 0.75 + 0.5 * k + Math.sin(a * 2 + k * 4) * 0.12, Math.sin(a) * d * 0.8, Math.sin(k * 5 + i) * 0.14, 1, out(Math.min(1, k * 3))]; } },
    'paper-planes': { n: 16, size: 0.46, cols: ['#ffffff', '#f6e6be', '#cfe0ee'], piece: function (g) { g.fillStyle = '#fff'; g.beginPath(); g.moveTo(30, -4); g.lineTo(-28, -22); g.lineTo(-14, 0); g.closePath(); g.fill(); g.fillStyle = '#c4ccd6'; g.beginPath(); g.moveTo(30, -4); g.lineTo(-14, 0); g.lineTo(-20, 18); g.closePath(); g.fill(); g.strokeStyle = '#231b24'; g.lineWidth = 2; g.lineJoin = 'round'; g.beginPath(); g.moveTo(30, -4); g.lineTo(-28, -22); g.lineTo(-14, 0); g.lineTo(-20, 18); g.closePath(); g.stroke(); },
      move: function (i, n, k, r) { var a = i / n * TAU + r[0] * 0.3, s = Math.cos(a) < 0 ? -1 : 1, d = 0.3 + k * (1.5 + r[1]); return [Math.cos(a) * d, 0.7 + r[2] * 0.5 + Math.sin(k * 3.4 + r[3]) * 0.55 + k * 0.5, Math.sin(a) * d * 0.7, s * (0.35 - k * 0.5), s, 1]; } },
    'grand-finale': { n: 66, size: 0.27, cols: ['#ffd24a', '#fff0b0', '#f07a94', '#7fc4ff'], piece: function (g) { g.fillStyle = '#fff'; star(g, 29, 0.45); },
      move: function (i, n, k, r) { var b = i % 3, q = clamp((k - b * 0.14) / 0.72, 0, 1), a = i / n * TAU * 3, d = out(q) * (0.75 + 0.15 * b); return [[-0.95, 0.95, 0][b] + Math.cos(a) * d, [1.45, 1.6, 2.05][b] + Math.sin(a) * d - q * q * 0.35, -0.2, a + q * 3, 1, q > 0 && q < 1 ? 1.25 - q * 0.9 : 0.001]; } }
  };
  Object.keys(GETAWAY).forEach(function (k) {                          // the same scatter every time, so the tile, the preview and the real one match
    var G = GETAWAY[k], r = ART.rng(77), i; G.r = []; for (i = 0; i < G.n; i++) G.r.push([r(), r(), r(), r()]);
    G.sheet = tile(function () {}); G.sheet.width = G.sheet.height = 64; var g = G.sheet.getContext('2d'); g.translate(32, 32); G.piece(g);
  });
  var OUTFIT = { 'front-desk': 'desk', 'field-kit': 'soldier', 'bodyguard': 'bodyguard', 'tactical-team': 'tactical', 'captain-frame': 'hero' };
  function wearOf(id) { return OUTFIT[(BY[id] || {}).key] || 'uniform'; }
  function guardId() { var g = null; try { g = localStorage.getItem('wetpaint:guard'); } catch (e) {} for (var k in OUTFIT) if (OUTFIT[k] === g) return 'wp-guard-' + k; return null; }
  function outfitOf(it) { return WP.GUARDWEAR.filter(function (o) { return o.id === OUTFIT[it.key]; })[0]; }

  // ==================================================================== what has been done, what is owned, what is worn
  function career() { var c = read('wetpaint:career'), n = function (v) { return v > 0 && isFinite(v) ? Math.floor(v) : 0; }; return { all: n(c.all), clean: n(c.clean), shook: n(c.shook), cases: n(c.cases), fast: c.fast > 0 && isFinite(c.fast) ? +c.fast : 0, works: Array.isArray(c.works) ? c.works.filter(function (x, i, a) { return ART.WORKS[x] && a.indexOf(x) === i; }) : [] }; }
  function have(it) { var c = career(); return it.stat === 'works' ? c.works.length : c[it.stat]; }
  function earned(it) { var n = have(it); return it.stat === 'fast' ? n > 0 && n < it.goal : n >= it.goal; }
  function played() { var c = career(); return c.all + c.cases + c.works.length > 0; }
  function open() { return WP.LOCKER_PUBLIC && C.on() && C.gameItems(GAME).length > 0; }      // really on sale
  function shown() { return WP.lockerFree() || open(); }              // the locker is on this player's screen
  function free() { return !open() && WP.lockerFree(); }
  function owns(it) { return !it ? false : free() ? true : it.earned ? earned(it) : open() && C.owned().items.indexOf(it.id) >= 0; }
  function worn(slot) {
    if (!shown()) return null;
    var id = slot === 'guard' && !open() ? guardId() : read('wetpaint:looks')[slot], it = BY[id];
    if (it && it.slot === slot && owns(it)) return it;
    it = open() ? C.gameEquipped(GAME)[slot] : null; return it && BY[it.id] || null;
  }
  function wear(slot, it) {
    var o = read('wetpaint:looks'), shop = open(); if (it && !owns(it)) return false;
    if (shop) { if (it && it.shop) C.equip(it.id); else C.unequip(GAME + ':' + slot); }
    if (slot === 'guard') { try { localStorage.setItem('wetpaint:guard', it ? wearOf(it.id) : 'uniform'); } catch (e) {} }
    else { if (it && !(shop && it.shop)) o[slot] = it.id; else delete o[slot]; write('wetpaint:looks', o); }
    put(); return true;
  }
  // put(): the museum wears what is worn
  var dressed = WP.guardWear(); WP.guardWear = function () { return dressed; };      // js/museum.js asks this when the player is the guard
  function put() {
    var g = worn('guard'), w = g ? wearOf(g.id) : shown() ? 'uniform' : dressed; if (w !== dressed) { M.crowd.dress(w); dressed = w; }
    var paper = document.querySelector('#jobCard .paper'), c = worn('card'); paper.className = 'paper' + (c ? ' lk-' + c.key : '');
  }

  // ==================================================================== in the museum
  function paint(runs) { var p = worn('paint'); if (p) dip(runs, p.key); }
  var still = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : { matches: false }, show = null, TIME = 1.5, MX = new T.Matrix4(), Q = new T.Quaternion(), QZ = new T.Quaternion(), P = new T.Vector3(), S = new T.Vector3(), Z = new T.Vector3(0, 0, 1);
  function place(G, i, k) { return G.move(i, G.n, still.matches ? 0.45 : k, G.r[i]); }                            // less motion: the pieces hang still and fade
  function away(scene, pos) {
    var it = worn('getaway'), G = it && GETAWAY[it.key], m, i, tex; stop(); if (!G) return;
    tex = new T.CanvasTexture(G.sheet); tex.encoding = T.sRGBEncoding;
    m = new T.InstancedMesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tex, transparent: true, alphaTest: 0.04, depthWrite: false, side: T.DoubleSide }), G.n);
    m.frustumCulled = false; m.renderOrder = 5; for (i = 0; i < G.n; i++) m.setColorAt(i, lin(G.cols[i % G.cols.length]));
    show = { m: m, G: G, t: 0, scene: scene, x: pos.x, z: pos.z }; scene.add(m); step(0);
  }
  function stop() { if (!show) return; show.scene.remove(show.m); show.m.material.map.dispose(); show.m.material.dispose(); show.m.geometry.dispose(); show.m.dispose(); show = null; }
  function step(dt) {
    if (!show) return; show.t += dt; var k = show.t / TIME, G = show.G, i, q, s, yaw; if (k >= 1) { stop(); return; }
    Q.copy(M.camera.quaternion); yaw = Math.atan2(M.camera.position.x - show.x, M.camera.position.z - show.z);
    for (i = 0; i < G.n; i++) {
      q = place(G, i, k); s = G.size * q[5]; P.set(show.x + q[0] * Math.cos(yaw) + q[2] * Math.sin(yaw), q[1], show.z - q[0] * Math.sin(yaw) + q[2] * Math.cos(yaw));
      QZ.setFromAxisAngle(Z, q[3]); MX.compose(P, QZ.premultiply(Q), S.set(s * q[4], s, s)); show.m.setMatrixAt(i, MX);
    }
    show.m.instanceMatrix.needsUpdate = true; show.m.material.opacity = clamp((1 - k) * 4, 0, 1);
  }
  // a finished round: count it, and say so on the card if it earned something
  function done(r) {
    note.hidden = true; if (!WP.lockerOn() || !r.ok) { button(); return; }
    var was = EARNED.filter(earned), c = career();
    if (r.side === 'guard') c.cases++;
    else { if (r.all) { c.all++; if (r.shook) c.shook++; if (!c.fast || r.time < c.fast) c.fast = +r.time.toFixed(1); } if (r.clean) c.clean++; r.ids.forEach(function (id) { if (c.works.indexOf(id) < 0) c.works.push(id); }); }
    write('wetpaint:career', c); note.__won = EARNED.filter(function (it) { return earned(it) && was.indexOf(it) < 0; }); note.hidden = !shown() || !note.__won.length; tell(); button();
  }

  // ==================================================================== the pictures of them
  function coat(cv) { var r = cv.getBoundingClientRect(), d = Math.min(window.devicePixelRatio || 1, 2), w = Math.max(40, Math.round(r.width * d)), h = Math.max(30, Math.round(r.height * d)); if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; } return cv.getContext('2d'); }
  // a picture off the wall with its paint running; no key: in its own colours
  var canvas0 = null;
  function drawPaint(cv, key) {
    var g = coat(cv), W = cv.width, H = cv.height, s = H * 0.56, x0 = (W - s * 1.25) / 2, y0 = H * 0.09, w = s * 1.25, r = ART.rng(5), i, runs = [], p, id, d; g.fillStyle = '#ddd2bd'; g.fillRect(0, 0, W, H);
    if (!canvas0) { id = 'sunflowers'; canvas0 = el('canvas'); canvas0.width = 250; canvas0.height = 200; ART.draw(id, canvas0.getContext('2d'), 250, 200); if (!ART.loaded(id)) { ART.when(id, function () { canvas0 = null; if (cv.isConnected) drawPaint(cv, key); }); } }
    p = canvas0.getContext('2d'); for (i = 0; i < 11; i++) { var q = { x: (i + 0.2 + r() * 0.6) / 11, y: 0.25 + r() * 0.5, w: 0.013 + r() * 0.016, len: 0.45 + r() * 0.6 }, c = p.getImageData(Math.floor(q.x * 250), Math.floor(q.y * 200), 1, 1).data; q.col = 'rgb(' + c[0] + ',' + c[1] + ',' + c[2] + ')'; runs.push(q); }
    if (key) dip(runs, key); g.fillStyle = '#231b24'; g.fillRect(x0 - s * 0.07, y0 - s * 0.07, w + s * 0.14, s * 1.14); g.fillStyle = '#c39a45'; g.fillRect(x0 - s * 0.05, y0 - s * 0.05, w + s * 0.1, s * 1.1); g.drawImage(canvas0, x0, y0, w, s);
    runs.forEach(function (q) { var x = x0 + q.x * w, rw = q.w * w * 1.2, a = y0 + q.y * s, b = Math.min(H * 0.97, a + q.len * s * 1.15); g.strokeStyle = g.fillStyle = q.ink || q.col; g.lineCap = 'round'; g.lineWidth = rw * 2; g.beginPath(); g.moveTo(x, a); g.lineTo(x, b); g.stroke(); dot(g, x, b, rw * 1.5); g.globalAlpha = 0.35; g.strokeStyle = '#fff'; g.lineWidth = Math.max(1, rw * 0.35); g.beginPath(); g.moveTo(x - rw * 0.4, a + rw); g.lineTo(x - rw * 0.4, b); g.stroke(); g.globalAlpha = 1; });
  }
  var tint = el('canvas');
  function drawAway(cv, key, k) {
    var g = coat(cv), W = cv.width, H = cv.height, u = H / 2.75, G = GETAWAY[key], i, q, x, y, s; g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = 1; g.fillStyle = '#2f3a53'; g.fillRect(0, 0, W, H); g.fillStyle = '#454f69'; g.fillRect(0, H * 0.86, W, H);          // dusk, so that the getaway is the brightest thing in it
    function me() { var s = shootMe(); g.globalAlpha = 0.45; g.fillStyle = '#141a28'; g.beginPath(); g.ellipse(W / 2, H * 0.92, 0.42 * u, 0.08 * u, 0, 0, 7); g.fill(); g.globalAlpha = 1; g.drawImage(s, W / 2 - ME.w / 2 * u, H * 0.92 - (ME.h - ME.under) * u, ME.w * u, ME.h * u); }
    if (!G) { me(); return; } var bits = []; for (i = 0; i < G.n; i++) { q = place(G, i, k); bits.push([q, i]); } bits.sort(function (a, b) { return a[0][2] - b[0][2]; }); var stood = false;
    bits.forEach(function (b) {
      q = b[0]; if (!stood && q[2] >= 0) { me(); stood = true; g.globalAlpha = 1; } x = W / 2 + q[0] * u; y = H * 0.92 - q[1] * u; s = G.size * q[5] * u; if (s < 0.5) return;
      tint.width = tint.height = 64; var h = tint.getContext('2d'); h.drawImage(G.sheet, 0, 0); h.globalCompositeOperation = 'multiply'; h.fillStyle = G.cols[b[1] % G.cols.length]; h.fillRect(0, 0, 64, 64); h.globalCompositeOperation = 'destination-in'; h.drawImage(G.sheet, 0, 0); h.globalCompositeOperation = 'source-over';
      g.globalAlpha = clamp((1 - k) * 4, 0, 1); g.save(); g.translate(x, y); g.rotate(-q[3]); g.scale(q[4], 1); g.drawImage(tint, -s / 2, -s / 2, s, s); g.restore();
    }); g.globalAlpha = 1; if (!stood) me();
  }
  // the player's own thief, cheering as they do on the way out, photographed once for every tile and the preview. Pieces fly behind
  // them too, so the photo needs a clear background: taken against black and against white, the difference is what can be seen through
  var ME = { w: 1.7, h: 1.95, under: 0.1 }, DUSK = 0.8, mine = null, mineId = '';          // metres in the photo, and how much of it is below the feet; DUSK turns the light down on them
  function shootMe() {
    var id = M.who(), k = Math.min(1, M.view.w / 255, M.view.h / 292), w = Math.floor(255 * k), h = Math.floor(292 * k), cam, a, b, g, A, B, i, v, was; if (mine && mineId === id) return mine;
    cam = new T.OrthographicCamera(-ME.w / 2, ME.w / 2, ME.h - ME.under, -ME.under, 0.1, 20); cam.position.set(0, 0, 6);
    set(); was = studio.background; a = snap(WP.castMember(id), 'cheer', w, h, cam, [new T.Color(0, 0, 0), new T.Color(1, 1, 1)]); studio.background = was; b = a[1]; a = a[0];
    g = a.getContext('2d'); A = g.getImageData(0, 0, a.width, a.height); B = b.getContext('2d').getImageData(0, 0, a.width, a.height).data;
    for (i = 0; i < B.length; i += 4) { v = 255 - (B[i + 1] - A.data[i + 1]); A.data[i + 3] = v; if (v > 0) { v = 255 * DUSK / v; A.data[i] *= v; A.data[i + 1] *= v; A.data[i + 2] *= v; } } g.putImageData(A, 0, 0);
    mineId = id; return (mine = a);
  }
  // a guard in an outfit, photographed once with the museum's own renderer (in a corner of its canvas, behind the locker)
  var shots = {}, studio = null;
  function set() { if (studio) return; studio = new T.Scene(); studio.background = new T.Color('#ddd2bd'); studio.add(new T.HemisphereLight(lin('#eef0ff'), lin('#f1dcc4'), 0.62)); var sun = new T.DirectionalLight(lin('#fff3e0'), 0.56); sun.position.set(-3, 6, 7); studio.add(sun); }
  // one figure, once against each background; cam is a camera or a function of the figure
  function snap(def, anim, w, h, cam, backs) {
    var R = M.renderer, d = R.getPixelRatio(), f, out; if (document.body.classList.contains('touch')) def.atlas = 512;
    f = WP.Figure.create(def, { seed: 0.3, anim: anim }); f.update(0.5); f.root.rotation.y = 0.35; studio.add(f.root); if (typeof cam === 'function') cam = cam(f);
    out = backs.map(function (back) {
      studio.background = back; R.setViewport(0, 0, w, h); R.setScissor(0, 0, w, h); R.setScissorTest(true); R.render(studio, cam); var c = el('canvas'); c.width = Math.round(w * d); c.height = Math.round(h * d);
      c.getContext('2d').drawImage(R.domElement, 0, R.domElement.height - c.height, c.width, c.height, 0, 0, c.width, c.height); return c;
    });
    R.setScissorTest(false); R.setViewport(0, 0, M.view.w, M.view.h); studio.remove(f.root); f.dispose(); if (![{ fig: M.me }].concat(M.crowd.people).some(function (p) { return p.fig && p.fig.def.id === def.id; })) WP.Figure.forget(def.id); M.render(); return out;
  }
  function shoot(wearId) {
    if (shots[wearId]) return shots[wearId]; var who = WP.CAST.filter(function (c) { return c.role === 'guard'; }), n = WP.GUARDWEAR.map(function (o) { return o.id; }).indexOf(wearId), w = Math.min(240, M.view.w), h = Math.min(300, M.view.h); set();
    return (shots[wearId] = snap(WP.castMember(who[n % who.length].id, wearId), 'idle', w, h, function (f) { var cam = new T.PerspectiveCamera(24, w / h, 0.1, 20); cam.position.set(0, f.height * 0.62, f.height * 2.75); cam.lookAt(0, f.height * 0.5, 0); return cam; }, [studio.background])[0]);
  }
  function drawGuard(cv, id) { var g = coat(cv), s = shoot(id), k = Math.min(cv.width / s.width, cv.height / s.height); g.fillStyle = '#ddd2bd'; g.fillRect(0, 0, cv.width, cv.height); g.drawImage(s, (cv.width - s.width * k) / 2, (cv.height - s.height * k) / 2, s.width * k, s.height * k); }
  function miniCard(key) { var c = el('div', 'paper lkMini' + (key ? ' lk-' + key : '')), i, row; c.appendChild(el('b', '', t('Steal these 3 paintings'))); c.appendChild(el('span', '', t('Get out'))); row = el('div'); for (i = 0; i < 3; i++) row.appendChild(el('i')); c.appendChild(row); c.appendChild(el('u', '', t('Play'))); return c; }

  // ==================================================================== the locker on the screen
  L.add({
    'Locker': 'Casillero', 'Close': 'Cerrar', 'Captains only for now. You can wear everything here; players see none of it.': 'Solo para capitanes por ahora. Puedes usar todo; los jugadores no ven nada de esto.',
    'Looks only. Nothing here makes you faster or harder to spot.': 'Solo cambia el aspecto. Nada de esto te hace m\u00e1s r\u00e1pido ni m\u00e1s dif\u00edcil de ver.',
    'Guard outfits': 'Ropa de guardias', 'Paint runs': 'Chorreones', 'Getaways': 'Escapes', 'Job cards': 'Listas',
    'What every guard in the museum wears, and you when you play as one.': 'Lo que llevan todos los guardias del museo, y t\u00fa cuando juegas de guardia.', 'The colour your fakes run in. They run just as soon, and are noticed just as easily.': 'El color con que chorrean tus copias. Chorrean igual de pronto y se notan igual.',
    'What goes off when you get out of the museum.': 'Lo que estalla cuando sales del museo.', 'The paper your start card is printed on.': 'El papel de tu tarjeta de inicio.', 'Cards': 'Tarjetas',
    'common': 'com\u00fan', 'uncommon': 'poco com\u00fan', 'rare': 'raro', 'epic': '\u00e9pico', 'legendary': 'legendario', 'to earn': 'por ganar', 'earned': 'ganado', 'on': 'puesto',
    'Wear it': 'Usar', 'Take it off': 'Quitar', 'You are wearing this.': 'Lo llevas puesto.', 'Yours.': 'Es tuyo.', 'Buy for {n} emeralds': 'Comprar por {n} esmeraldas', 'Costs {n} emeralds once the shop is open.': 'Costar\u00e1 {n} esmeraldas cuando abra la tienda.', '{n} emeralds': '{n} esmeraldas',
    'Spend {n} emeralds on {name}?': '\u00bfGastar {n} esmeraldas en {name}?', 'Buy it': 'Comprar', 'Not now': 'Ahora no', 'You have {n} emeralds.': 'Tienes {n} esmeraldas.', 'Not on sale yet.': 'Todav\u00eda no est\u00e1 a la venta.', 'You have {n} emeralds, so not enough yet.': 'Tienes {n} esmeraldas; a\u00fan no alcanzan.',
    'Buying\u2026': 'Comprando\u2026', 'That didn\u2019t go through. Check your emeralds before you try again.': 'No se complet\u00f3. Revisa tus esmeraldas antes de intentarlo otra vez.', '{a} of {b}': '{a} de {b}', 'Best so far: {t}': 'Mejor tiempo: {t}', 'No full job yet': 'Todav\u00eda ning\u00fan golpe completo',
    'As it comes': 'Como viene', 'Nothing extra. This is how the museum looks without a look on.': 'Nada extra. As\u00ed se ve el museo sin nada puesto.', 'Play it again': 'Verlo otra vez', 'You earned {name}. It is in your locker.': 'Ganaste {name}. Est\u00e1 en tu casillero.',
    'As the thief, get away with all three pictures 5 times.': 'Como ladr\u00f3n, escapa con las tres obras 5 veces.', 'As the thief, get away with all three pictures in under 3:00.': 'Como ladr\u00f3n, escapa con las tres obras en menos de 3:00.', 'As the thief, get away with all three pictures 25 times.': 'Como ladr\u00f3n, escapa con las tres obras 25 veces.',
    'Lose the guards after a chase and still get away with all three. Do it in 5 rounds.': 'Pierde a los guardias tras una persecuci\u00f3n y escapa con las tres. Hazlo en 5 rondas.', 'Get away with every picture the list can ask for.': 'Escapa con todas las obras que la lista puede pedir.',
    'As the guard, catch both thieves in 10 rounds.': 'Como guardia, atrapa a los dos ladrones en 10 rondas.', 'Get away clean 10 times: all three pictures, and no fake noticed.': 'Haz 10 golpes perfectos: las tres obras, sin que noten una copia.',
    'Your fakes run in this paint, down the wall and onto the floor.': 'Tus copias chorrean con esta pintura, por la pared y hasta el suelo.', 'Goes off for a second and a half once you are out.': 'Dura segundo y medio cuando ya est\u00e1s fuera.', 'Your list and your result, on this paper.': 'Tu lista y tu resultado, en este papel.'
  });
  var ES = { 'cobalt-blue': 'Azul cobalto', 'poppy-red': 'Rojo amapola', 'violet-ink': 'Tinta violeta', 'marigold': 'Cal\u00e9ndula', 'candy-stripe': 'Rayas de caramelo', 'starry-night': 'Cielo estrellado', 'rainbow-row': 'Arco\u00edris', 'liquid-gold': 'Oro l\u00edquido', 'forgers-green': 'Verde falsificador', 'midnight-oil': 'Aceite de medianoche', 'old-master': 'Viejo maestro',
    'confetti-pop': 'Confeti', 'paint-splash': 'Salpicadura', 'rose-petals': 'P\u00e9talos de rosa', 'ticket-storm': 'Tormenta de boletos', 'golden-frames': 'Marcos dorados', 'paper-planes': 'Aviones de papel', 'grand-finale': 'Gran final', 'graph-paper': 'Papel cuadriculado', 'blueprint': 'Plano azul', 'gala-night': 'Noche de gala', 'vault-door': 'Puerta de b\u00f3veda', 'evidence-board': 'Tablero de pruebas', 'spotless': 'Impecable' };
  function nameOf(it) { return it.slot === 'guard' ? (es() ? outfitOf(it).es.name : it.name) : es() ? ES[it.key] : it.name; }
  function lineOf(it) { var o; if (it.slot === 'guard') { o = outfitOf(it); return es() ? o.es.line : o.line; } return it.slot === 'paint' ? t('Your fakes run in this paint, down the wall and onto the floor.') : it.slot === 'getaway' ? t('Goes off for a second and a half once you are out.') : t('Your list and your result, on this paper.'); }
  function money(m) { var n = Math.floor(m / 17), r = m % 17; return n.toLocaleString(es() ? 'es' : 'en-US') + (r ? ' ' + r + '/17' : ''); }       // mangos as emeralds, the way ../wallet.js writes them
  function clock(s) { s = Math.floor(s); return Math.floor(s / 60) + ':' + (s % 60 < 10 ? '0' : '') + s % 60; }

  var btn = el('button'), note = el('p'), root = null, G = { tab: 'guard', sel: null, ask: false, busy: false, bad: false, t: 0 }, ui = {}, loop = 0;
  btn.type = 'button'; btn.id = 'lkOpen'; btn.setAttribute('data-noi18n', ''); note.id = 'lkWon'; note.hidden = true; note.setAttribute('data-noi18n', ''); note.setAttribute('role', 'status');
  document.getElementById('browse').after(btn); document.getElementById('cardS').after(note); btn.addEventListener('click', function () { WP.sound.play('tap'); openLocker(); });
  function tell() { note.textContent = (note.__won || []).map(function (it) { return t('You earned {name}. It is in your locker.', { name: nameOf(it) }); }).join(' '); }
  // a player's first jobs are theirs: the button waits until they have got away once
  function button() { btn.hidden = !(WP.lockerFree() || shown() && played()); btn.textContent = t('Locker'); }
  function build() {
    root = el('section'); root.id = 'locker'; root.hidden = true; root.setAttribute('role', 'dialog'); root.setAttribute('aria-modal', 'true'); root.setAttribute('aria-labelledby', 'lkT'); root.setAttribute('data-noi18n', ''); root.setAttribute('data-no-ad-refresh', '');
    var p = el('div', 'lkPaper'), h = el('header'); ui.t = el('h2'); ui.t.id = 'lkT'; ui.bal = el('span', 'lkBal'); ui.x = el('button', 'lkX'); ui.x.type = 'button'; h.appendChild(ui.t); h.appendChild(ui.bal); h.appendChild(ui.x);
    ui.note = el('p', 'lkNote'); ui.tabs = el('div', 'lkTabs'); ui.tabs.setAttribute('role', 'tablist'); ui.main = el('div', 'lkMain'); ui.stage = el('div', 'lkStage'); ui.info = el('div', 'lkInfo'); ui.info.setAttribute('aria-live', 'polite'); ui.grid = el('div', 'lkGrid');
    ui.main.appendChild(ui.stage); ui.main.appendChild(ui.info); [h, ui.note, ui.tabs, ui.main, ui.grid].forEach(function (e) { p.appendChild(e); }); root.appendChild(p); document.body.appendChild(root);
    ui.x.addEventListener('click', shutLocker); root.addEventListener('pointerdown', function (e) { if (e.target === root) shutLocker(); });
    root.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (G.ask) { G.ask = false; info(); focusAct(); } else shutLocker(); return; }
      var tab = e.target.getAttribute && e.target.getAttribute('role') === 'tab', i; if (!tab || e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      e.preventDefault(); i = SLOTS.map(function (s) { return s[0]; }).indexOf(G.tab) + (e.key === 'ArrowRight' ? 1 : -1); go(SLOTS[(i + SLOTS.length) % SLOTS.length][0]); ui.tabs.querySelector('[aria-selected=true]').focus();
    });
    window.addEventListener('resize', function () { if (!root.hidden) tiles(); });
  }
  function focusAct() { var b = ui.info.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
  function openLocker() { if (!shown()) return; if (!root) build(); root.hidden = false; document.getElementById('jobCard').inert = true; go(G.tab); ui.x.focus({ preventScroll: true }); }
  function shutLocker() { if (!root || root.hidden) return; root.hidden = true; G.ask = false; cancelAnimationFrame(loop); loop = 0; document.getElementById('jobCard').inert = false; if (!btn.hidden) btn.focus({ preventScroll: true }); }
  function go(slot) { var w = worn(slot); G.tab = slot; G.sel = w ? w.id : null; G.ask = G.bad = false; draw(); root.scrollTop = 0; }
  function sorted(slot) { var R = ['common', 'uncommon', 'rare', 'epic', 'legendary']; return ITEMS.filter(function (it) { return it.slot === slot; }).sort(function (a, b) { return (a.earned ? 1 : 0) - (b.earned ? 1 : 0) || R.indexOf(a.rarity) - R.indexOf(b.rarity); }); }
  function draw() {
    ui.t.textContent = t('Locker'); ui.x.textContent = t('Close'); ui.note.textContent = (free() ? t('Captains only for now. You can wear everything here; players see none of it.') + ' ' : '') + t('Looks only. Nothing here makes you faster or harder to spot.');
    ui.tabs.textContent = ''; SLOTS.forEach(function (s) { var b = el('button', '', t(s[1])); b.type = 'button'; b.dataset.slot = s[0]; b.setAttribute('role', 'tab'); b.setAttribute('aria-selected', String(s[0] === G.tab)); b.tabIndex = s[0] === G.tab ? 0 : -1; b.addEventListener('click', function () { go(s[0]); ui.tabs.querySelector('[aria-selected=true]').focus({ preventScroll: true }); }); ui.tabs.appendChild(b); });
    tiles(); info();
  }
  function picture(box, it, big) {
    var k = it && it.key, cv; if (G.tab === 'card') { box.appendChild(miniCard(k)); return; } cv = el('canvas'); box.appendChild(cv);
    if (G.tab === 'paint') drawPaint(cv, k); else if (G.tab === 'guard') drawGuard(cv, it ? OUTFIT[k] : 'uniform'); else drawAway(cv, k, big ? 0 : 0.4);
  }
  function tiles() {
    var on = worn(G.tab); ui.grid.textContent = '';
    [null].concat(sorted(G.tab)).forEach(function (it) {
      var b = el('button', 'lkTile'), pic = el('span', 'lkPic'), tag, wearing = it ? on === it : !on; b.type = 'button'; b.dataset.id = it ? it.id : ''; b.setAttribute('aria-pressed', String((it ? it.id : null) === G.sel)); b.appendChild(pic); b.appendChild(el('b', '', it ? nameOf(it) : t('As it comes')));
      tag = el('span', 'lkTag' + (it ? ' r-' + it.rarity : ''), it ? t(it.rarity) + (it.earned ? ' \u00b7 ' + t(earned(it) ? 'earned' : 'to earn') : '') : '\u00a0'); b.appendChild(tag); if (wearing) b.appendChild(el('em', '', t('on')));
      b.addEventListener('click', function () { G.sel = it ? it.id : null; G.ask = G.bad = false; Array.prototype.forEach.call(ui.grid.children, function (x) { x.setAttribute('aria-pressed', String(x === b)); }); stage(); info(); if (root.scrollTop > ui.main.offsetTop) root.scrollTop = 0; }); ui.grid.appendChild(b); picture(pic, it);
    });
    stage();
  }
  function stage() {
    var it = BY[G.sel]; cancelAnimationFrame(loop); loop = 0; ui.stage.textContent = ''; picture(ui.stage, it, true); if (G.tab !== 'getaway' || !it) return;
    var cv = ui.stage.firstChild, t0 = performance.now(); if (still.matches) { drawAway(cv, it.key, 0.45); return; }
    (function run() { var k = (performance.now() - t0) / 1000 / TIME; if (root.hidden || !cv.isConnected) return; if (k >= 1) { drawAway(cv, it.key, 0.4); loop = 0; return; } drawAway(cv, it.key, k); loop = requestAnimationFrame(run); })();
  }
  function act(text, cls, fn) { var b = el('button', cls, text); b.type = 'button'; if (fn) b.addEventListener('click', function () { WP.sound.play('tap'); fn(); }); return b; }
  function info() {
    var it = BY[G.sel], on = worn(G.tab), box = ui.info, a = el('div', 'lkAct'), price = it && it.shop ? C.itemPrice(it.shop) : 0, W = window.BackRoomWallet, bal = open() && W ? W.balance() : 0, rich = open() && W && (W.unlimited && W.unlimited() || bal >= price), n, bar; box.textContent = '';
    ui.bal.textContent = open() && W ? t('You have {n} emeralds.', { n: W.format(null, true) }) : '';
    box.appendChild(el('h3', '', it ? nameOf(it) : t('As it comes'))); box.appendChild(el('p', '', it ? lineOf(it) : t('Nothing extra. This is how the museum looks without a look on.')));
    if (it && it.earned) {
      n = have(it); box.appendChild(el('p', 'lkHow', t(it.how))); bar = el('i', 'lkBar'); bar.style.setProperty('--k', it.stat === 'fast' ? (earned(it) ? 1 : 0) : clamp(n / it.goal, 0, 1)); box.appendChild(bar);
      box.appendChild(el('p', 'lkNum', it.stat === 'fast' ? (n ? t('Best so far: {t}', { t: clock(n) }) : t('No full job yet')) : t('{a} of {b}', { a: Math.min(n, it.goal), b: it.goal })));
    } else if (it && !open()) box.appendChild(el('p', 'lkNum', free() ? t('Costs {n} emeralds once the shop is open.', { n: money(price) }) : t('Not on sale yet.')));
    if (G.bad) box.appendChild(el('p', 'lkBad', t('That didn\u2019t go through. Check your emeralds before you try again.')));
    if (on === (it || null)) { if (it) a.appendChild(act(t('Take it off'), '', function () { wear(G.tab, null); again(); })); }
    else if (!it || owns(it)) a.appendChild(act(t('Wear it'), 'go', function () { wear(G.tab, it || null); again(); }));
    else if (it.shop && open()) {
      if (G.busy) { bar = act(t('Buying\u2026'), 'go'); bar.disabled = true; a.appendChild(bar); }
      else if (G.ask) { box.appendChild(el('p', 'lkAsk', t('Spend {n} emeralds on {name}?', { n: money(price), name: nameOf(it) }))); a.appendChild(act(t('Buy it'), 'go', function () { buy(it); })); a.appendChild(act(t('Not now'), '', function () { G.ask = false; info(); focusAct(); })); }
      else { bar = act(t('Buy for {n} emeralds', { n: money(price) }), 'go', function () { G.ask = true; G.bad = false; info(); }); bar.disabled = !rich; a.appendChild(bar); if (!rich) box.appendChild(el('p', 'lkNum', t('You have {n} emeralds, so not enough yet.', { n: money(bal) }))); }
    }
    if (G.tab === 'getaway' && it && !still.matches) a.appendChild(act(t('Play it again'), '', stage)); box.appendChild(a);
  }
  function again() { var id = G.sel; tiles(); G.sel = id; info(); focusAct(); }
  function buy(it) {
    G.busy = true; info(); var r; try { r = C.buy('item:' + it.id); } catch (e) { r = { ok: false }; }                 // a promise with the server's wallet
    Promise.resolve(r).catch(function () { return { ok: false }; }).then(function (x) { G.busy = G.ask = false; if (x && x.ok) wear(it.slot, it); else G.bad = true; if (!root.hidden) again(); });
  }
  function access() { if (!shown()) { shutLocker(); note.hidden = true; } button(); put(); }

  WP.locker = { paint: paint, away: away, step: step, done: done, access: access };
  if (navigator.webdriver || /^(localhost|127\.0\.0\.1)$/.test(location.hostname)) WP.locker.test = { ITEMS: ITEMS, EARNED: EARNED, PAINT: PAINT, GETAWAY: GETAWAY, OUTFIT: OUTFIT, ES: ES, worn: worn, wear: wear, owns: owns, open: openLocker, shut: shutLocker, go: go, dip: dip, career: career, get showing() { return show; }, get dressed() { return dressed; } };
  document.addEventListener('backroom:lang', function () { button(); tell(); if (root && !root.hidden) draw(); });
  document.addEventListener('backroom:cosmetics', function () { put(); });
  access();
})();
