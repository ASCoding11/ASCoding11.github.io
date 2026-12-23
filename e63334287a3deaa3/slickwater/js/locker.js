/*
 * The wardrobe (RP.Locker): what Mara and Jonah wear, chosen in front of your own eyes, and kept in the save (part 'wear').
 *   .open(from)       the screen; Done goes back to 'pause' or to the street. Pause has a line for it whenever .may()
 *   .person(actor)    puts on what this one of the two has chosen (js/player.js calls it for every new body)
 *   .look({ row, id, name, slot, no, wear })   a look from the shop (../shop/catalog/slickwater.js: item number `no` of `slot`): it hangs
 *                     in that row for whoever may wear it, GameShop.has(slot, no). `wear` is what it changes for actor.wear. Only looks
 *                     that are really drawn may be here, and an item may go on sale only once it is. .shop(): may this player see the shop
 *   .give(row, id)    something new hangs there from now on: .give('outfit', 'guard')         .has(row, id)
 * The clothes themselves are People's: actor.wear (js/wear.js). Without it there is no wardrobe.
 */
(function () {
  'use strict';
  var Lo = RP.Locker = {}, G = RP.G, M = RP.M, $ = function (id) { return document.getElementById(id); }, t = function (s) { return RP.t(s); };
  // [id, words, only when it was given]
  var ROWS = [
    ['outfit', 'Clothes', [['own', 'Your own'], ['suit', 'Suit'], ['works', 'Work clothes'], ['guard', 'Guard\'s uniform', 1]]],
    ['hat', 'Hats', [['', 'None'], ['beanie', 'Beanie'], ['cap', 'Cap']]],
    ['mask', 'Mask', [['', 'None'], ['scarf', 'Scarf'], ['ski', 'Balaclava']]],
    ['glasses', 'Glasses', [['', 'None'], ['clear', 'Clear lenses'], ['dark', 'Dark lenses']]],
    ['color', 'Color of hat and mask', [['#26282c', 'Black'], ['#7c2f2b', 'Brick red'], ['#2c4a3b', 'Bottle green'], ['#2b3f63', 'Navy'], ['#b08d57', 'Camel'], ['#c9c4b8', 'Cream']]]
  ], from = null, up = false, spin = 0, drag = null, cam = { a: 0, d: 2.6 };
  function part() { return RP.part('wear', { mara: {}, jonah: {}, got: {} }); }
  function whose(a) { return /^mara/.test(a.body || '') ? 'mara' : 'jonah'; }
  function able() { return !!(RP.Chars && RP.Chars.Actor && RP.Chars.Actor.prototype.wear); }
  // ------------------------------------------------------------------ the shop's looks
  var LOOKS = {};   // 'mask.bandana' -> the look
  function shop() { return !!(window.GameShop && window.GameShop.on()); }
  Lo.shop = shop;
  Lo.look = function (o) { LOOKS[o.row + '.' + o.id] = o; ROWS.forEach(function (r) { if (r[0] === o.row) r[2].push([o.id, o.name, 0, o]); }); };
  function mine(o) { return shop() && window.GameShop.has(o.slot, o.no); }
  // the catalogue's ids are '<prefix>-<slot>-<name>': "Wear it" in the shop puts it on at once
  function won(id) { for (var k in LOOKS) { var o = LOOKS[k]; if ('sl-' + o.slot + '-' + o.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') === id) return o; } return null; }
  Lo.look({ row: 'mask', id: 'bandana', name: 'Knotted Bandana', slot: 'mask', no: 1, wear: { mask: 'scarf', color: '#2f8f95' } });

  function set(w) {
    var o = plain(w), k, l; for (k in LOOKS) { l = LOOKS[k]; if (w[l.row] !== l.id) continue; if (l.row in o) o[l.row] = l.row === 'outfit' ? 'own' : null; if (mine(l)) for (var q in l.wear) o[q] = l.wear[q]; } return o;
  }
  function plain(w) { return { outfit: w.outfit || 'own', hat: w.hat || null, mask: w.mask || null, glasses: w.glasses || null, color: w.color || '#26282c' }; }

  Lo.has = function (row, id) { return !!part().got[row + '.' + id]; };
  Lo.give = function (row, id) { part().got[row + '.' + id] = 1; RP.writeSave(); };
  Lo.person = function (a) { if (!able() || !a) return; var w = part()[whose(a)]; for (var k in w) if (w[k]) { a.wear(set(w)); return; } };
  Lo.gun = function () {};   // (js/player.js asks here as well; guns have no paint of their own)
  Lo.may = function () { var p = G.player; return able() && !!p && p.alive && !p.vehicle && p.state === 'move' && p.onGround && !RP.Run.cur && RP.Alert.level === 0 && !(RP.Police && RP.Police.level > 0); };

  function draw() {
    var w = part()[whose(G.player.actor)]; $('wearRows').innerHTML = ROWS.map(function (r) {
      var on = w[r[0]] || r[2][0][0], need = r[0] === 'color'; return '<fieldset data-r="' + r[0] + '"' + (need && !w.hat && !w.mask ? ' hidden' : '') + '><legend>' + t(r[1]) + '</legend>' + r[2].filter(function (o) { return o[3] ? mine(o[3]) : !o[2] || Lo.has(r[0], o[0]); }).map(function (o) {
        return '<button type="button" class="' + (need ? 'dye' : 'pick') + '" data-v="' + o[0] + '" aria-pressed="' + (o[0] === on) + '"' + (need ? ' style="--c:' + o[0] + '" aria-label="' + t(o[1]) + '"' : '') + '>' + (need ? '' : t(o[1])) + '</button>'; }).join('') + '</fieldset>';
    }).join('');
  }
  function choose(row, v) {
    var a = G.player.actor, w = part()[whose(a)], f, y = $('wearRows').scrollTop; w[row] = v; RP.Audio.ui('tick'); draw(); $('wearRows').scrollTop = y; f = $('wearRows').querySelector('[data-r=' + row + '] [data-v="' + v + '"]'); if (f) f.focus();
    var q = a.wear(set(w)); $('wearRows').classList.add('wait'); var end = function () { $('wearRows').classList.remove('wait'); }; q.then(end, function (e) { console.error(e); end(); });
  }
  // where to stand and look from: the side with the most room, in front if it can be
  function place() {
    var p = G.player, best = -1; [0, 0.6, -0.6, 1.2, -1.2, 2, -2, 3.14].forEach(function (d) { var a = p.yaw + d, h = RP.W.ray(p.pos.x, p.pos.y + 1.4, p.pos.z, Math.sin(a), 0, Math.cos(a), 4), r = h ? (h.t || h.dist || h.d || 0) - 0.35 : 3.6; r = Math.min(3.6, r); if (r - Math.abs(d) * 0.12 > best) { best = r - Math.abs(d) * 0.12; cam.a = a; cam.d = Math.max(1.1, r); } });
  }
  Lo.open = function (back) {
    if (!Lo.may()) return false; from = back || null; G.paused = true; RP.Game.sound(); RP.Game.unlock(); up = true; spin = 0; draw(); place(); $('wearWho').textContent = whose(G.player.actor) === 'mara' ? 'Mara' : 'Jonah'; RP.Menu.show('wardrobe');
    var on = $('wearRows').querySelector('[aria-pressed=true]'); if (on) on.focus({ preventScroll: true }); return true;
  };
  function shut() { up = false; RP.R.camera.clearViewOffset(); RP.Game.keep(); RP.Cam.reset(G.player); if (from === 'pause') RP.Game.pause(true); else RP.Game.pause(false); }
  // the picture: the game stands still, only the one in front of you breathes
  function frame(dt) {
    if (!up) return; var p = G.player, c = RP.R.camera; if (!p || $('wardrobe').hidden) { up = false; c.clearViewOffset(); return; } RP.Player.frame(p, Math.min(dt, 0.05)); if (p.actor.bones.Head) p.actor.bones.Head.scale.setScalar(1);
    // the whole person, head to shoes, in the part of the screen the sheet leaves free: the lens is moved, not the eye, so nothing leans
    var q = $('wardrobe').querySelector('.sheet').getBoundingClientRect(), tall = q.width > innerWidth * 0.8, top = tall ? 0.03 * innerHeight : 0.07 * innerHeight, bot = tall ? q.top - 8 : innerHeight * 0.95, cx = tall ? innerWidth / 2 : (q.right + innerWidth) / 2;
    var a = cam.a + spin, high = 2.05, fov = 2 * Math.atan(high / 2 * innerHeight / (bot - top) / cam.d) * 180 / Math.PI, x = p.pos.x, z = p.pos.z, y = p.pos.y + 0.94;
    c.fov = Math.min(fov, 100); c.setViewOffset(innerWidth, innerHeight, innerWidth / 2 - cx, innerHeight / 2 - (top + bot) / 2, innerWidth, innerHeight);
    c.position.set(x + Math.sin(a) * cam.d, y, z + Math.cos(a) * cam.d); c.lookAt(x, y, z); c.updateMatrixWorld(true);
  }

  RP.sys.add('locker', { order: 95, frame: frame, init: function () {
    $('wearRows').addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) choose(b.parentNode.getAttribute('data-r'), b.getAttribute('data-v')); }); $('wearDone').onclick = shut; $('pClothes').onclick = function () { Lo.open('pause'); }; $('pShop').onclick = function () { if (shop()) window.GameShop.open(); };
    document.addEventListener('gameshop:wear', function (e) {
      var o = won(e.detail && e.detail.id), a = G.player && G.player.actor; if (!o) return; var w = part()[a ? whose(a) : 'jonah']; w[o.row] = o.id; RP.writeSave(); if (a && able() && !RP.Run.cur) a.wear(set(w)); e.preventDefault();
    });
    if (window.GameShop) window.GameShop.onChange(function () { if (up) draw(); });
    var el = $('wardrobe'); el.addEventListener('pointerdown', function (e) { if (!e.target.closest('.sheet')) drag = { id: e.pointerId, x: e.clientX }; }); window.addEventListener('pointermove', function (e) { if (drag && e.pointerId === drag.id) { spin -= (e.clientX - drag.x) * 0.012; drag.x = e.clientX; } }); ['pointerup', 'pointercancel'].forEach(function (n) { window.addEventListener(n, function () { drag = null; }); });
    // a job may put something else on them: afterwards they change back
    RP.on('mission', function (id, what) { if (what === 'done' || what === 'quit') RP.after(0.3, function () { var a = G.player && G.player.actor; if (a && able() && a.worn && !RP.Run.cur) a.wear(set(part()[whose(a)])); }); });
  } });
})();
