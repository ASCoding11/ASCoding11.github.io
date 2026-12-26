/*
 * Walter's twelve boxes (BIBLE.md 7): twelve small safes in famous places, each in one of those
 * grey street cabinets nobody has ever looked at (his say OUT OF ORDER), with its own lock and a few words from him.
 *
 *   RP.Story.boxes      { list, found(), open(id), on: the one being worked, state() }
 *
 * THE LOCK. Turn the dial (left and right, the stick, or a finger on it). Near the number it goes heavy: the ring round it glows and shakes, and the ticks drop.
 * When it is heaviest, set it (E, Y, the button). A wrong one loses the number before it. Back or down walks away. What makes each different is in `how`:
 *   n numbers · tol how exact (dial marks) · near from how far it starts to go heavy · slip the dial creeps back by itself (marks a second) · false: places that go
 *   heavy but not all the way · blank: no figures on it · turn -1: it turns the wrong way · slow: it is only felt while it turns slowly · keep: s before the last number is forgotten
 *
 * Save, in the story's part: boxes { id: 1 }. A box that is open stays open (and says it again if asked).
 */
(function () {
  'use strict';
  var K = RP.Story, G = RP.G, PI = Math.PI, B = K.boxes = { on: null }, mesh = {}, el = null, cv = null, x2 = null, drag = null, PAY = 400, EIGHT = 12000, SEE = 70;
  // where the cabinet stands (most with their back to a wall found with rays in the real game), which way it faces, and its lock
  var L = B.list = [
    { id: 'flatiron', x: 597.36, y: 0.15, z: 1796.64, yaw: -1.57, how: { n: 2, tol: 2, near: 14 } },
    { id: 'grandCentral', x: 893.96, y: 0.15, z: 205.64, yaw: 0, how: { n: 3, tol: 2, near: 13 } },
    { id: 'washingtonArch', x: 591.46, y: 0.15, z: 3059.25, yaw: 3.07, how: { n: 3, tol: 2, near: 12, blank: true } },
    { id: 'seaport', x: 1465.8, y: 0.15, z: 5762.5, yaw: -1.98, how: { n: 3, tol: 2, near: 13, slip: 7 } },
    { id: 'highLine', x: -839.48, y: 0.15, z: 1885.55, yaw: 1.57, how: { n: 3, tol: 2, near: 11, turn: -1 } },
    { id: 'federalHall', x: 884.64, y: 0.15, z: 5925.15, yaw: -1.7, how: { n: 3, tol: 2, near: 12, fake: 2 } },
    { id: 'eastRiverPark', x: 2912.5, y: 0.15, z: 3586, yaw: -1.39, how: { n: 3, tol: 2, near: 12, slow: 14 } },
    { id: 'lincolnCenter', x: -634.7, y: 0.15, z: -1519.26, yaw: 0, how: { n: 4, tol: 2, near: 12, keep: 14 } },
    { id: 'guggenheim', x: 598.26, y: 0.15, z: -3520.67, yaw: -1.57, how: { n: 4, tol: 1.6, near: 10, turn: -1, blank: true } },
    { id: 'cityHall', x: 904.74, y: 0.15, z: 5238.52, yaw: -0.08, how: { n: 4, tol: 2, near: 10, fake: 3 } },
    { id: 'stMarks', x: 1367.45, y: 0.15, z: 2920.82, yaw: 0, how: { n: 3, tol: 1.6, near: 9, slip: 11 } },
    { id: 'bethesda', x: 206, y: 0.15, z: -2221.5, yaw: 0, how: { n: 5, tol: 1.6, near: 10, fake: 2, slow: 18 } }
  ];
  function S() { var s = RP.part('story', { flags: {} }); return s.boxes || (s.boxes = {}); }
  B.found = function () { var s = S(); return L.filter(function (b) { return s[b.id]; }).length; };
  function live() { return RP.Run.done('borrowed-time'); }
  // the numbers of a lock: the same every time, at least 16 marks from one to the next
  function nums(b) { var h = 7, i, a = [], q; for (i = 0; i < b.id.length; i++) h = (h * 31 + b.id.charCodeAt(i)) % 9973; q = h % 100; for (i = 0; i < b.how.n; i++) { a.push(q); h = (h * 173 + 37) % 9973; q = (q + 18 + h % 64) % 100; } return a; }
  function gap(a, b) { var d = Math.abs(a - b) % 100; return d > 50 ? 100 - d : d; }
  B.nums = nums;

  // ------------------------------------------------------------------ at the lock
  function begin(b) {
    var h = b.how, p = G.player; if (B.on || !p || p.vehicle) return; var st = B.on = { b: b, a: 0, v: 0, i: 0, N: nums(b), feel: 0, t: 0, keep: 0, tick: 0, bad: 0, out: 0, hp: p.hp, free: false };
    st.fake = []; for (var i = 0; i < (h.fake || 0); i++) st.fake.push((st.N[0] + 31 + i * 23) % 100);
    p.yaw = b.yaw + PI; p.vel.set(0, 0, 0); p.locked = true; build(); el.hidden = false; RP.Audio.ui('tick');
    var S0 = RP.part('story', { flags: {} }); if (!RP.touch && (S0.boxHint || 0) < 3) { S0.boxHint = (S0.boxHint || 0) + 1; RP.emit('toast', RP.t('Turn it slowly. Where it goes heavy, set it.')); }
  }
  function leave() { var p = G.player; if (!B.on) return; B.on = null; drag = null; if (el) el.hidden = true; if (p) p.locked = K.locked || false; }
  function set() {
    var st = B.on, h = st.b.how; if (st.t < 0.25) return;
    if (gap(st.a, st.N[st.i]) <= h.tol) { st.i++; st.keep = h.keep || 0; st.feel = 0; RP.Audio.ui('ok'); if (st.i >= h.n) return won(st.b); }
    else { st.bad = 0.5; if (st.i) st.i--; st.keep = h.keep || 0; RP.Audio.ui('alert'); }
  }
  function won(b) {
    var s = S(), first = !s[b.id], n; leave(); s[b.id] = 1; RP.writeSave(); if (mesh[b.id]) mesh[b.id].door.rotation.y = -1.9; RP.Marks.del('box.' + b.id); RP.Audio.ui('objective');
    if (!first) return void RP.Talk.play('boxes/' + b.id); n = B.found(); RP.Cash.add(PAY, 'Walter’s boxes'); RP.emit('toast', RP.t('Walter’s boxes: {n} of {m}', { n: n, m: L.length }));
    RP.Talk.play('boxes/' + b.id, { then: function () {
      if (n === 8) RP.after(5, function () { RP.Talk.play('boxes/eight', { then: function () { RP.Cash.add(EIGHT, 'From Walter'); } }); }); else if (n === L.length) RP.after(5, function () { RP.Talk.play('boxes/twelve'); });
    } });
  }
  function step(dt) {
    var st = B.on, p = G.player; if (!st) return; var h = st.b.how, I = RP.In, m = I.move.x, k = h.turn || 1, was = st.a;
    if (!p || !p.alive || p.hp < st.hp - 0.5 || RP.Run.cur || G.over || RP.Alert && RP.Alert.level > 1) return leave();
    st.t += dt; st.bad = Math.max(0, st.bad - dt); if (I.move.y > -0.3) st.free = true; if (st.free && I.move.y < -0.6 && Math.abs(m) < 0.5) { st.out += dt; if (st.out > 0.15) return leave(); } else st.out = 0;
    // a touch of the key is one mark or two; held, it runs
    var go = Math.abs(m) > 0.15 ? m * (Math.abs(m) > 0.9 ? 1 : 0.5) : 0; st.run = go ? Math.min(1, (st.run || 0) + dt * 1.3) : 0; st.v = go * (7 + 30 * st.run * st.run);
    st.a += st.v * k * dt; if (drag) { st.a += drag.d * k; drag.d = 0; } if (h.slip && !go && !(drag && drag.on)) st.a -= h.slip * dt * (st.t > 0.4 ? 1 : 0); st.a = (st.a % 100 + 100) % 100;
    var sp = gap(st.a, was) / Math.max(dt, 1e-3), f = Math.max(0, 1 - Math.max(0, gap(st.a, st.N[st.i]) - h.tol) / h.near); if (st.fake) st.fake.forEach(function (q) { f = Math.max(f, 0.62 * Math.max(0, 1 - gap(st.a, q) / 7)); });
    if (h.slow && sp > h.slow) f = 0; st.feel += (f - st.feel) * Math.min(1, dt * 14);
    if (h.keep && st.i) { st.keep -= dt; if (st.keep <= 0) { st.i--; st.keep = h.keep; st.bad = 0.35; RP.Audio.ui('tick'); } }
    if (Math.floor(st.a / 2) !== Math.floor(was / 2) && (st.tick -= dt) <= 0) { st.tick = 0; RP.Audio.ui('tick'); }
    if (I.pressed('interact')) set();
  }

  // ------------------------------------------------------------------ what you see of it: a dial drawn on a canvas, low in the middle
  function build() {
    if (el) return; el = document.createElement('div'); el.id = 'dial'; el.hidden = true; el.setAttribute('data-noi18n', '');
    el.innerHTML = '<style>#dial{position:fixed;left:64%;top:46%;transform:translate(-50%,-50%);z-index:30;text-align:center;font:600 14px Jost,system-ui,sans-serif;color:#f3efe6;touch-action:none;user-select:none;-webkit-user-select:none}#dial[hidden]{display:none}#dial canvas{display:block;margin:0 auto 6px;width:min(46vh,250px);height:min(46vh,250px)}#dial button{font:inherit;color:#16181b;background:#f5a04a;border:0;border-radius:8px;min-width:92px;min-height:44px;margin:0 5px}#dial button+button{background:#2a2e33;color:#f3efe6}#dial p{margin:0;text-shadow:0 1px 3px #000}#dial.t{left:55%}@media (orientation:portrait){#dial,#dial.t{left:50%;top:41%}}#dial.t p{max-width:250px}</style><canvas width="500" height="500"></canvas><p></p>';
    document.body.appendChild(el); cv = el.querySelector('canvas'); x2 = cv.getContext('2d');
    if (RP.touch) { el.className = 't'; var a = document.createElement('div'); a.innerHTML = '<button type="button" data-no-ad-refresh></button><button type="button" data-no-ad-refresh></button>'; el.appendChild(a); a.children[0].addEventListener('click', function () { if (B.on) set(); }); a.children[1].addEventListener('click', leave); }
    // a finger (or a mouse that isn't held by the game) turns it round its middle
    function ang(e) { var r = cv.getBoundingClientRect(); return Math.atan2(e.clientY - r.top - r.height / 2, e.clientX - r.left - r.width / 2); }
    cv.addEventListener('pointerdown', function (e) { drag = { on: true, q: ang(e), d: 0 }; cv.setPointerCapture(e.pointerId); e.preventDefault(); });
    cv.addEventListener('pointermove', function (e) { if (!drag || !drag.on) return; var q = ang(e), d = q - drag.q; if (d > PI) d -= 2 * PI; if (d < -PI) d += 2 * PI; drag.q = q; drag.d += d / (2 * PI) * 60; });
    ['pointerup', 'pointercancel'].forEach(function (n) { cv.addEventListener(n, function () { if (drag) drag.on = false; }); });
  }
  function words() {
    if (RP.touch) { var b = el.querySelectorAll('button'); b[0].textContent = RP.t('Set it'); b[1].textContent = RP.t('Leave'); return RP.t('Turn it slowly. Where it goes heavy, set it.'); }
    return RP.In.lastDevice === 'pad' ? RP.t('Left stick turns · Y sets · Stick down leaves') : RP.t('A and D turn · E sets · S leaves');
  }
  function draw() {
    var st = B.on, c = x2, i, a, R = 250, h, f; if (!st || !el || el.hidden) return; h = st.b.how; f = st.feel; c.clearRect(0, 0, 500, 500); c.save(); c.translate(R, R);
    var j = f > 0.75 ? (f - 0.75) * 9 : 0; if (j) c.translate(Math.sin(st.t * 91) * j, Math.cos(st.t * 77) * j);
    c.fillStyle = 'rgba(18,20,23,.88)'; c.beginPath(); c.arc(0, 0, 236, 0, 7); c.fill();
    c.lineWidth = 14; c.strokeStyle = '#3a4047'; c.beginPath(); c.arc(0, 0, 222, 0, 7); c.stroke(); if (f > 0.02) { c.strokeStyle = st.bad ? '#e0564a' : f > 0.97 ? '#ffd27a' : '#f5a04a'; c.globalAlpha = 0.35 + 0.65 * f; c.beginPath(); c.arc(0, 0, 222, -PI / 2 - PI * f, -PI / 2 + PI * f); c.stroke(); c.globalAlpha = 1; }
    if (st.bad) { c.strokeStyle = '#e0564a'; c.beginPath(); c.arc(0, 0, 222, 0, 7); c.stroke(); }
    c.save(); c.rotate(-st.a / 100 * 2 * PI); c.fillStyle = '#c9b37c'; c.beginPath(); c.arc(0, 0, 196, 0, 7); c.fill(); c.fillStyle = '#1b1d20'; c.beginPath(); c.arc(0, 0, 184, 0, 7); c.fill(); c.strokeStyle = c.fillStyle = '#efe7d2'; c.font = '600 27px Jost, system-ui, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    for (i = 0; i < 100; i += 2) { a = i / 100 * 2 * PI; c.save(); c.rotate(a); c.lineWidth = i % 10 ? 2.5 : 5; c.beginPath(); c.moveTo(0, -180); c.lineTo(0, i % 10 ? -166 : -156); c.stroke(); if (!(i % 10) && !h.blank) c.fillText(i, 0, -134); c.restore(); }
    c.fillStyle = '#c9b37c'; c.beginPath(); c.arc(0, 0, 84, 0, 7); c.fill(); c.fillStyle = '#a38c55'; for (i = 0; i < 24; i++) { c.save(); c.rotate(i * PI / 12); c.fillRect(-4, -84, 8, 16); c.restore(); } c.restore();
    c.fillStyle = '#f5a04a'; c.beginPath(); c.moveTo(0, -178); c.lineTo(-15, -214); c.lineTo(15, -214); c.fill();
    for (i = 0; i < h.n; i++) { a = (i - (h.n - 1) / 2) * 30; c.beginPath(); c.arc(a, 0, 10, 0, 7); c.fillStyle = i < st.i ? '#2c7a4b' : '#5d5030'; c.fill(); if (h.keep && i === st.i - 1) { c.lineWidth = 4; c.strokeStyle = '#1b1d20'; c.beginPath(); c.arc(a, 0, 13, -PI / 2, -PI / 2 + 2 * PI * st.keep / h.keep); c.stroke(); } }
    c.restore(); var w = words(), q = el.querySelector('p'); if (q.textContent !== w) q.textContent = w;
  }

  // ------------------------------------------------------------------ the safe itself, there while you are near
  function put(b) {
    var T = THREE, g = new T.Group(), m = mesh[b.id] = { g: g }, body = new T.MeshStandardMaterial({ color: '#5d6a63', roughness: 0.7, metalness: 0.2 }), brass = new T.MeshStandardMaterial({ color: '#b8964e', roughness: 0.35, metalness: 0.8 }), dark = new T.MeshStandardMaterial({ color: '#17191b', roughness: 0.9 }), steel = new T.MeshStandardMaterial({ color: '#7d8580', roughness: 0.4, metalness: 0.7 });
    function add(to, geo, mat, x, y, z) { var o = new T.Mesh(geo, mat); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; to.add(o); return o; }
    add(g, new T.BoxGeometry(0.66, 1.42, 0.4), body, 0, 0.71, 0); add(g, new T.BoxGeometry(0.72, 0.05, 0.46), body, 0, 1.445, 0); add(g, new T.BoxGeometry(0.7, 0.08, 0.44), dark, 0, 0.04, 0); add(g, new T.BoxGeometry(0.4, 0.4, 0.012), dark, 0, 1.08, 0.202);
    for (var i = 0; i < 5; i++) add(g, new T.BoxGeometry(0.42, 0.014, 0.012), dark, 0, 0.22 + i * 0.05, 0.202);
    var c = document.createElement('canvas'), q = c.getContext('2d'), tx; c.width = 256; c.height = 96; q.fillStyle = '#d9b441'; q.fillRect(0, 0, 256, 96); q.fillStyle = '#1a1a1a'; q.font = '700 30px Jost, sans-serif'; q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillText(RP.t('OUT OF ORDER'), 128, 50, 236); q.lineWidth = 6; q.strokeRect(5, 5, 246, 86);
    tx = m.tx = new T.CanvasTexture(c); tx.colorSpace = 'srgb'; add(g, new T.PlaneGeometry(0.34, 0.128), new T.MeshStandardMaterial({ map: tx, roughness: 0.8 }), 0, 0.66, 0.206);
    var d = m.door = new T.Group(); d.position.set(-0.19, 1.08, 0.205); g.add(d); add(d, new T.BoxGeometry(0.38, 0.38, 0.03), steel, 0.19, 0, 0.015); var k = add(d, new T.CylinderGeometry(0.075, 0.084, 0.04, 28), brass, 0.19, 0.03, 0.05); k.rotation.x = PI / 2; add(d, new T.BoxGeometry(0.12, 0.02, 0.025), brass, 0.19, -0.11, 0.04);
    if (S()[b.id]) d.rotation.y = -1.9; g.position.set(b.x, b.y, b.z); g.rotation.y = b.yaw; RP.R.scene.add(g); m.box = RP.W.addBox({ x: b.x, z: b.z, hx: 0.33, hz: 0.2, yaw: b.yaw, mat: 'metal', y0: b.y, y1: b.y + 1.46 }); RP.W.navStale = true;
    RP.Use.add({ id: 'box.' + b.id, at: { x: b.x, y: b.y, z: b.z }, r: 1.7, label: S()[b.id] ? 'Listen again' : 'Try the lock', when: function () { return !B.on && !RP.Run.cur; }, fn: function () { if (S()[b.id]) { if (!RP.Talk.busy()) RP.Talk.play('boxes/' + b.id); } else begin(b); } });
  }
  function away(id) { var m = mesh[id]; if (!m) return; delete mesh[id]; RP.R.scene.remove(m.g); if (m.box) RP.W.drop(m.box); m.tx.dispose(); m.g.traverse(function (o) { if (o.isMesh) { o.geometry.dispose(); o.material.dispose(); } }); RP.Use.del('box.' + id); }
  B.state = function () { var s = B.on; return s && { id: s.b.id, a: s.a, i: s.i, N: s.N, feel: s.feel }; };
  var look = 0;
  RP.sys.add('boxes', { order: 83, clear: function () { leave(); Object.keys(mesh).forEach(away); L.forEach(function (b) { RP.Marks.del('box.' + b.id); }); look = 0; }, step: step, frame: function (dt) {
    draw(); if ((look -= dt) > 0) return; look = 0.5; var p = G.player; if (!p || !RP.R.scene) return; var on = live(), s = S();
    L.forEach(function (b) {
      var d = Math.hypot(b.x - p.pos.x, b.z - p.pos.z), near = on && d < SEE, id = 'box.' + b.id; if (near && !mesh[b.id]) put(b); else if (mesh[b.id] && (!on || d > SEE + 20)) away(b.id);
      if (on && !s[b.id] && !RP.Run.cur && d < 260) { if (!RP.Marks.all[id]) RP.Marks.add({ id: id, x: b.x, z: b.z, icon: 'dot', name: 'A box of Walter’s', near: 260 }); } else if (RP.Marks.all[id]) RP.Marks.del(id);
    });
  } });
  RP.on('mission', function (id, st) { if (id === 'borrowed-time' && st === 'done' && RP.Phone) RP.after(140, function () { if (!B.found()) RP.Phone.text('odell', 'Your dad hid twelve little safes around town, in the gray boxes on the sidewalk that say OUT OF ORDER. He said you’d both hate it.'); }); });
})();
