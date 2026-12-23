/*
 * Wet Paint: the twist of a round (WP.twist): one thing about the museum that is different today, told to both sides in one line before they start.
 *
 *   WP.twist.make(id, ids, seed)   the twist `id` for these three pictures: { id, room, line(), crowd, ... }, or null. The same on every browser that is
 *                                  given the same three things, so an online round only carries the id (js/online.js: round.tw)
 *   WP.twist.pick(last)            the id of one at random, never the last one again
 *   WP.twist.green()               still in the first CALM rounds: no twists yet. WP.twist.count() counts one
 *   WP.twist.only                  tests: 'none', or the id of the only one to have
 *   WP.Dog(scene, q), WP.Sign(scene, x, z, a, text)   things that stand about for one round; .free() takes them away
 *
 * What a twist can change: crowd (what js/crowd.js's open() gets on top of its usual: more, party { room, n }, shut), shut (a public room nobody should be
 * in), dark (a room without light: js/world.js, and the computer's guards see DIM of their usual there), holds and hang (how long fakes last, how
 * long hanging one takes, times the usual) and dog (which wakes when somebody runs near it). js/heist.js does the rest.
 * None may help one side by more than a little: tests/painters.js and tests/guards.js measure it. Stored: localStorage 'wetpaint:rounds', how many
 * rounds were started, up to CALM.
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP, T = THREE, MAP = WP.MAP, L = window.BackRoomLang, PI = Math.PI, CALM = 2, KEY = 'wetpaint:rounds';
  L.add({
    'A tour group has filled the {room}.': 'Un grupo de turistas llena la sala: {room}.', 'The {room} is closed today. Nobody should be in there.': 'Hoy está cerrado: {room}. Nadie debe estar ahí.', 'The lights are out in the {room}.': 'No hay luz en esta sala: {room}.',
    'Thick new varnish: fakes last longer, but take longer to hang.': 'Barniz nuevo y espeso: las copias duran más, pero cuesta más colgarlas.', 'A guard dog is asleep in the {room}. Running wakes it.': 'Un perro guardián duerme aquí: {room}. Si corres, se despierta.', 'Free entry today: more visitors than usual.': 'Hoy la entrada es gratis: hay más visitantes de lo normal.',
    'The dog is barking in the {room}!': '¡El perro ladra! {room}.', 'This room is closed': 'Esta sala está cerrada', 'A guard saw you in the closed room.': 'Un guardia te vio en la sala cerrada.', 'Closed today': 'Cerrado hoy', 'Free entry': 'Entrada gratis'
  });
  // where: 'wanted': the room of one of the three; 'corner': a room nobody needs to pass through, without any of the three
  var ALL = [
    { id: 'party', line: 'A tour group has filled the {room}.', where: 'wanted', crowd: function (r) { return { party: { room: r, share: 0.24 } }; } },
    { id: 'closed', line: 'The {room} is closed today. Nobody should be in there.', where: 'corner', crowd: function (r) { return { shut: r }; } },
    { id: 'dark', line: 'The lights are out in the {room}.', where: 'wanted' },
    { id: 'varnish', line: 'Thick new varnish: fakes last longer, but take longer to hang.', holds: 1.3, hang: 1.4 },
    { id: 'dog', line: 'A guard dog is asleep in the {room}. Running wakes it.', where: 'wanted' },
    { id: 'free', line: 'Free entry today: more visitors than usual.', crowd: function () { return { more: 1.25 }; } }
  ], CORNERS = ['jewel', 'reading'];
  function roomOf(id) { return W.pictures.filter(function (p) { return p.id === id; })[0].room; }
  function get() { try { return Math.max(0, Math.floor(+localStorage.getItem(KEY))) || 0; } catch (e) { return CALM; } }

  var W = WP.twist = {
    ALL: ALL, DIM: 0.78, only: null, pictures: [],
    make: function (id, ids, seed) {
      var d = ALL.filter(function (q) { return q.id === id; })[0], rooms, t; if (!d) return null; rooms = ids.map(roomOf); seed = Math.abs(seed | 0);
      if (d.where === 'corner') { rooms = CORNERS.filter(function (r) { return rooms.indexOf(r) < 0; }); if (!rooms.length) return null; }
      if (id === 'party') { var big = rooms.filter(function (r) { return CORNERS.indexOf(r) < 0; }); if (big.length) rooms = big; }      // the two small rooms have places for only a handful: a group there would not show
      t = { id: id, room: d.where ? rooms[seed % rooms.length] : '', holds: d.holds || 1, hang: d.hang || 1, seed: seed }; t.crowd = d.crowd ? d.crowd(t.room) : null; t.shut = id === 'closed' ? t.room : ''; t.dark = id === 'dark' ? t.room : ''; t.dog = id === 'dog';
      t.line = function () { return L.t(d.line).replace('{room}', L.t(t.room ? MAP.room[t.room].name : '')).replace(/\bthe Antiquities\b/, 'Antiquities'); }; return t;
    },
    pick: function (last) { if (W.only) return W.only === 'none' ? '' : W.only; var l = ALL.filter(function (q) { return q.id !== last; }); return l[Math.floor(Math.random() * l.length)].id; },
    green: function () { return !W.only && get() < CALM; },
    count: function () { var n = get(); if (n < CALM) try { localStorage.setItem(KEY, n + 1); } catch (e) {} }
  };

  // ------------------------------------------------------------------ a dog, curled up on its blanket; awake, it sits up and barks
  var FUR = '#a8703f', DARK = '#4a3226', PALE = '#e3c79c';
  WP.Dog = function (scene, q) {
    var g = new T.Group(), lie = WP.kit(), sit = WP.kit(), mat = WP.kit(), me = { x: q.x, z: q.z, awake: 0, group: g }, a, b, breath = 0;
    mat.cyl(0, 0.03, 0, 0.52, 0.5, 0.05, '#7a4a52', 20); mat.cyl(0, 0.08, 0, 0.42, 0.42, 0.015, '#94606a', 20);
    // asleep: a ring of a body with its nose by its tail
    var i, u; for (i = 0; i < 30; i++) { u = i / 29; lie.ball(Math.sin(u * 4 - 0.5) * 0.2, 0.19 + 0.035 * Math.sin(u * PI), Math.cos(u * 4 - 0.5) * 0.2, 0.125 + 0.03 * Math.sin(u * PI), 0.115 + 0.035 * Math.sin(u * PI), 0.125 + 0.03 * Math.sin(u * PI), FUR, 12); }
    lie.ball(-0.16, 0.19, 0.3, 0.12, 0.105, 0.12, FUR, 14); lie.ball(-0.04, 0.155, 0.37, 0.085, 0.06, 0.065, PALE, 12); lie.ball(0.04, 0.17, 0.385, 0.026, 0.022, 0.024, DARK, 8); lie.ball(-0.24, 0.2, 0.36, 0.05, 0.085, 0.035, DARK, 10); lie.ball(-0.2, 0.26, 0.21, 0.05, 0.04, 0.08, DARK, 10);
    lie.bar(-0.115, 0.235, 0.385, -0.085, 0.23, 0.41, 0.007, DARK, 6); for (i = 0; i < 5; i++) lie.ball(0.25 - i * 0.05, 0.14, 0.24 + i * 0.022, 0.035, 0.035, 0.035, i > 3 ? PALE : FUR, 8);
    // awake: sitting up, mouth open
    sit.ball(0, 0.24, -0.08, 0.17, 0.17, 0.19, FUR, 14); sit.ball(0, 0.38, 0.03, 0.135, 0.2, 0.135, FUR, 14); sit.ball(0, 0.36, 0.105, 0.085, 0.14, 0.075, PALE, 12); sit.ball(0, 0.64, 0.07, 0.135, 0.125, 0.13, FUR, 14); sit.ball(0, 0.62, 0.2, 0.07, 0.05, 0.085, PALE, 12); sit.ball(0, 0.65, 0.285, 0.028, 0.022, 0.02, DARK, 8); sit.ball(0, 0.56, 0.17, 0.055, 0.025, 0.07, DARK, 10);
    [-1, 1].forEach(function (s) { sit.ball(s * 0.125, 0.67, 0.04, 0.035, 0.1, 0.055, DARK, 10); sit.ball(s * 0.052, 0.68, 0.182, 0.018, 0.022, 0.014, DARK, 8); sit.bar(s * 0.075, 0.09, 0.13, s * 0.07, 0.36, 0.08, 0.042, FUR, 8); sit.ball(s * 0.075, 0.1, 0.16, 0.05, 0.035, 0.065, PALE, 8); sit.ball(s * 0.15, 0.13, -0.02, 0.06, 0.06, 0.13, FUR, 10); });
    sit.cyl(0, 0.5, 0.04, 0.115, 0.115, 0.035, '#b5463f', 14); sit.ball(0, 0.49, 0.155, 0.022, 0.022, 0.012, '#d9b566', 8); sit.bar(0, 0.14, -0.24, 0.05, 0.34, -0.36, 0.03, FUR, 8);
    g.add(mat.mesh()); g.add(a = lie.mesh()); g.add(b = sit.mesh()); b.visible = false; g.position.set(q.x, 0, q.z); g.rotation.y = q.a || 0; scene.add(g);
    me.step = function (dt) { breath += dt; if (me.awake > 0) me.awake -= dt; a.visible = !(b.visible = me.awake > 0); a.scale.set(1, 1 + 0.03 * Math.sin(breath * 1.9), 1); b.position.y = me.awake > 0 && breath % 0.42 < 0.12 ? 0.035 : 0; };
    me.free = function () { scene.remove(g); g.traverse(function (m) { if (m.geometry) m.geometry.dispose(); }); }; return me;
  };

  // ------------------------------------------------------------------ a folding board with one line on it, on both its sides
  WP.Sign = function (scene, x, z, a, text) {
    var g = new T.Group(), k = WP.kit(), c = document.createElement('canvas'), p = c.getContext('2d'), t, m, s, words = text.split(' '), lines = [''], i; c.width = 256; c.height = 320; p.fillStyle = '#f6efe0'; p.fillRect(0, 0, 256, 320); p.strokeStyle = '#8e2f3a'; p.lineWidth = 14; p.strokeRect(14, 14, 228, 292); p.fillStyle = '#231d24'; p.textAlign = 'center'; p.textBaseline = 'middle'; p.font = '700 46px "Baloo 2", sans-serif';
    for (i = 0; i < words.length; i++) { if (lines[lines.length - 1] && p.measureText(lines[lines.length - 1] + ' ' + words[i]).width > 200) lines.push(''); lines[lines.length - 1] += (lines[lines.length - 1] ? ' ' : '') + words[i]; } lines.forEach(function (l, n) { p.fillText(l, 128, 164 + (n - (lines.length - 1) / 2) * 54, 206); });
    t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; m = new T.MeshBasicMaterial({ map: t });
    [0, 1].forEach(function (n) { var board = new T.Group(); k = WP.kit(); k.box(0, 0.02, 0, 0.56, 0.86, 0.03, '#6a4a3a'); board.add(k.mesh()); s = new T.Mesh(new T.PlaneGeometry(0.5, 0.625), m); s.position.set(0, 0.5, 0.017); board.add(s); board.position.z = 0.17; board.rotation.x = -0.18; var h = new T.Group(); h.rotation.y = n * PI; h.add(board); g.add(h); });
    g.position.set(x, 0.03, z); g.rotation.y = a; scene.add(g); return { group: g, x: x, z: z, free: function () { scene.remove(g); g.traverse(function (q) { if (q.geometry) q.geometry.dispose(); }); t.dispose(); m.dispose(); } };
  };
})();
