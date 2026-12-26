/*
 * "Your cars" (RP.MyCars), from Pause: keep the car you sit in, have one of yours brought, choose its paint, stripes and horn, give one up.
 * The cars themselves, their looks and the save are js/garage.js (RP.Garage); this is only the screen, and the rule who may wear what:
 * while the shop isn't open only captains see its looks, afterwards whoever has won them (../gameshop.js).
 *   RP.MyCars.open('pause') · .may() → is there anything to do here now?
 */
(function () {
  'use strict';
  var G = RP.G, M = RP.M, V = RP.Vehicles, Ga = RP.Garage, C = RP.MyCars = {}, $ = function (id) { return document.getElementById(id); }, t = RP.t;
  var SLOTS = [['paint', 'Paint'], ['livery', 'Stripes and patterns'], ['horn', 'Horn']], up = false, from = null, sel = -1, spin = 0, drag = null, sure = false, note = '', cam = { a: 0 };
  Ga.may = function (slot, no) { return !no || !!(window.GameShop && window.GameShop.on() && window.GameShop.has(slot, no)); };

  function sitting() { var p = G.player; return p && p.vehicle || null; }
  function free(v) { return !!v && !v.dead && !v.mission && !v.mine && !v.ty.water && !v.ty.air; }
  function out(i) { return V.list.filter(function (v) { return v.mine === i + 1 && !v.dead; })[0] || null; }
  function far(v) { var p = G.player.pos; return Math.hypot(v.pos.x - p.x, v.pos.z - p.z); }
  function shown() { var v = sel >= 0 ? out(sel) : sitting(); return v && far(v) < 30 ? v : null; }
  C.may = function () { var p = G.player; return !!p && p.alive && !RP.Run.cur && RP.Alert.level === 0 && !(RP.Police && RP.Police.level > 0) && (Ga.cars().length > 0 || free(p.vehicle)); };
  function name(kind) { var y = V.TYPES[kind] || {}; return t(y.name || RP.Cars.kinds[kind] && RP.Cars.kinds[kind].name || kind); }

  function draw() {
    var L = Ga.cars(), v = shown(), c = L[sel], h = '';
    function row(k, title, list) { h += '<fieldset data-r="' + k + '"><legend>' + t(title) + '</legend>' + list.map(function (o) { return '<button type="button" class="pick" data-v="' + o[0] + '" aria-pressed="' + !!o[2] + '">' + (o[3] ? '<i style="--c:' + o[3] + '"></i>' : '') + o[1] + '</button>'; }).join('') + '</fieldset>'; }
    if (L.length) row('car', 'Which one', L.map(function (o, i) { return [i, name(o.kind), i === sel, o.hex]; }));
    if (c && v) SLOTS.forEach(function (s) { var A = Ga.LOOKS[s[0]].filter(function (o) { return Ga.may(s[0], o.no); }); if (A.length) row(s[0], s[1], [[0, t(s[0] === 'livery' ? 'None' : 'As it came'), !c[s[0]]]].concat(A.map(function (o) { return [o.no, t(o.name), c[s[0]] === o.no]; }))); });
    $('carRows').innerHTML = h; $('carName').textContent = c ? name(c.kind) : v ? name(v.type) : '';
    var keep = sel < 0 && free(sitting()), full = L.length >= 6; $('carKeep').hidden = !keep || full; $('carBring').hidden = !(c && !v && !sitting()); $('carDrop').hidden = !c; $('carDrop').textContent = t(sure ? 'Gone for good? Press again' : 'Give it up');
    $('carNote').textContent = note ? t(note) : keep ? t(full ? 'Six cars are all you have room for. Give one up first.' : 'Keep it, and you can have it brought to you wherever you are.') : c && !v ? t(sitting() ? 'It is somewhere else. Get out of this one to have it brought.' : 'It is somewhere else in town.') : '';
  }
  function look() {   // where to stand: the front quarter with the most room
    var v = shown(), best = -99; if (!v) return; [0.7, -0.7, 2.4, -2.4, 1.5, -1.5, 0.25, -0.25].forEach(function (d) { var a = v.yaw + d, r = 0, s; for (s = 2; s <= 7; s += 0.5) { if (RP.W.ray(v.pos.x + Math.sin(a) * 2.6, v.pos.y + 1.6, v.pos.z + Math.cos(a) * 2.6, Math.sin(a), 0, Math.cos(a), s)) break; r = s; } var ex = v.pos.x + Math.sin(a) * 6.6, ez = v.pos.z + Math.cos(a) * 6.6; V.list.forEach(function (q) { if (q === v) return; for (var k = 0.45; k <= 1.05; k += 0.2) if (Math.hypot(v.pos.x + (ex - v.pos.x) * k - q.pos.x, v.pos.z + (ez - v.pos.z) * k - q.pos.z) < 2.4) { r -= 3; break; } }); r -= Math.abs(d) * 0.3; if (r > best) { best = r; cam.a = a; } });
  }
  function bring() {
    var p = G.player.pos, h = RP.Roads.snap(p.x, p.z), v = null, k; if (!h) return false;
    for (k = 0; k < 12 && !v; k++) { var s = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * 6, x = h.x + Math.sin(h.yaw) * s, z = h.z + Math.cos(h.yaw) * s; if (Math.hypot(x - p.x, z - p.z) < 3 || V.list.some(function (q) { return Math.hypot(q.pos.x - x, q.pos.z - z) < 5.6; })) continue; v = Ga.bring(sel, x, z, h.yaw); }
    if (v) v.locked = false; return !!v;
  }
  function act(k) {
    note = ''; if (k !== 'drop') sure = false;
    if (k === 'keep') { if (Ga.own(sitting())) { sel = Ga.cars().length - 1; note = 'Yours now.'; } } else if (k === 'bring') { note = bring() ? '' : 'No room for it on this street.'; look(); } else if (!sure) { sure = true; } else { sure = false; Ga.let(sel); sel = sitting() ? (sitting().mine || 0) - 1 : Math.min(sel, Ga.cars().length - 1); look(); if (!Ga.cars().length && !sitting()) { shut(); return; } }
    RP.Audio.ui('tick'); draw(); focus();
  }
  function choose(r, v) {
    var y = $('carRows').scrollTop, b; v = +v; note = ''; sure = false; if (r === 'car') { sel = v; look(); } else { Ga.wear(sel, r, v); if (r === 'horn') Ga.hear(v); } if (r !== 'horn') RP.Audio.ui('tick'); draw(); $('carRows').scrollTop = y; b = $('carRows').querySelector('[data-r=' + r + '] [data-v="' + v + '"]'); if (b) b.focus();
  }
  function focus() { var b = ['carKeep', 'carBring'].map($).filter(function (b) { return !b.hidden; })[0] || $('carRows').querySelector('[aria-pressed=true]') || $('carDone'); b.focus({ preventScroll: true }); }

  C.open = function (back) {
    if (!C.may()) return false; from = back || null; G.paused = true; RP.Game.sound(); RP.Game.unlock(); up = true; spin = 0; note = ''; sure = false; var v = sitting(), i;
    sel = v ? (v.mine || 0) - 1 : 0; if (!v) for (i = 0; i < Ga.cars().length; i++) if (out(i) && far(out(i)) < 30) { sel = i; break; } look(); draw(); RP.Menu.show('mycars'); focus(); return true;
  };
  // the car alone in the picture: whoever was half way out of it when the screen came up is left out until it closes
  var gone = null;
  function alone(on) { var r = on && G.player && G.player.actor && G.player.actor.root || null; if (r === gone) return; if (gone) gone.visible = true; gone = r && r.visible ? r : null; if (gone) gone.visible = false; }
  function shut() { up = false; alone(false); RP.R.camera.clearViewOffset(); RP.Game.keep(); if (G.player) RP.Cam.reset(G.player); RP.Game.pause(from === 'pause'); }
  C.shut = shut;

  function frame() {
    if (!up) return; var c = RP.R.camera, v, p = G.player; if (!p || $('mycars').hidden) { up = false; alone(false); c.clearViewOffset(); return; } v = shown(); alone(!!v); var at = v ? v.pos : p.pos, L = v ? 6.4 : 4;
    var q = $('mycars').querySelector('.sheet').getBoundingClientRect(), tall = q.width > innerWidth * 0.8, bot = tall ? q.top : innerHeight, cx = tall ? innerWidth / 2 : (q.right + innerWidth) / 2, wide = tall ? innerWidth : innerWidth - q.right, a = cam.a + spin, d = 6.6;
    var f = Math.max(L * 0.56 / d * innerHeight / wide, 1.5 / d * innerHeight / bot) * 2; c.fov = Math.min(80, 2 * Math.atan(f / 2) * 180 / Math.PI); c.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - cx, innerHeight / 2 - bot / 2, innerWidth, innerHeight);
    c.position.set(at.x + Math.sin(a) * d, at.y + 1.9, at.z + Math.cos(a) * d); c.lookAt(at.x, at.y + 0.7, at.z); c.updateMatrixWorld(true);
  }

  RP.sys.add('mycars', { order: 95, frame: frame, init: function () {
    $('carRows').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) choose(b.parentNode.getAttribute('data-r'), b.getAttribute('data-v')); });
    $('carKeep').onclick = function () { act('keep'); }; $('carBring').onclick = function () { act('bring'); }; $('carDrop').onclick = function () { act('drop'); }; $('carDone').onclick = shut; $('pCars').onclick = function () { C.open('pause'); };
    if (window.GameShop) window.GameShop.onChange(function () { Ga.again(); if (up) draw(); });
    // "Wear it" in the shop: on the car you sit in, else the first of yours
    document.addEventListener('gameshop:wear', function (e) {
      var id = String(e.detail && e.detail.id || ''), v = sitting(), i = v && v.mine ? v.mine - 1 : 0; SLOTS.forEach(function (s) { Ga.LOOKS[s[0]].forEach(function (o) { if ('sl-' + s[0] + '-' + o.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') !== id) return; e.preventDefault(); if (Ga.wear(i, s[0], o.no)) { if (s[0] === 'horn') Ga.hear(o.no); } else RP.emit('toast', t('First keep a car: sit in it, then Pause, Your cars')); }); });
    });
    var el = $('mycars'); el.addEventListener('pointerdown', function (e) { if (!e.target.closest('.sheet')) drag = { id: e.pointerId, x: e.clientX }; }); window.addEventListener('pointermove', function (e) { if (drag && e.pointerId === drag.id) { spin -= (e.clientX - drag.x) * 0.01; drag.x = e.clientX; } }); ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function () { drag = null; }); });
  } });
})();
