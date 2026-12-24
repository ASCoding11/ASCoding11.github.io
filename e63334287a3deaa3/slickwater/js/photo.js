/*
 * Photo mode (RP.Photo), from the pause menu: the world stands still, everything on the screen goes, and you turn, take a few steps, zoom, pick the
 * time of day and save the picture as a file. Leaving puts the hour and the view back as they were.
 *
 *   RP.Photo.open() · close() · on · save()   the picture as a file, drawn once more at 1920 dots or what the screen has, whichever is more
 *
 * Drag, the arrows or the right stick turn; W A S D, the left stick or the ring under the left thumb walk; Q and E, LB and RB or the two arrows go down
 * and up; the wheel, + and -, the triggers or two fingers zoom; [ and ] or the d-pad turn the clock. H, Y or a tap on the picture hides the controls.
 */
(function () {
  'use strict';
  var Ph = RP.Photo = { on: false, bare: false, n: 0 }, G = RP.G, M = RP.M, W = RP.W, $ = function (id) { return document.getElementById(id); }, t = function (s, v) { return RP.t(s, v); };
  var FAR = 9, LOW = 0.35, HIGH = 6, GAP = 0.3, WIDE = 78, TIGHT = 14;   // how far from you, how low and high over your feet, how near a wall, the widest and longest lens
  var c = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0, fov: 55 }, was = null, me = { x: 0, y: 0, z: 0 }, held = {}, ptr = {}, thumb = null, moved = 0, downT = 0, pinch = 0, pad = {}, back = false, said = 0, dirs = new THREE.Euler(0, 0, 0, 'YXZ');

  Ph.open = function () {
    var p = G.player, k = RP.R.camera, at; if (!p || !G.running || G.over || G.loading || Ph.on) return; at = p.rpos || p.pos;
    dirs.setFromQuaternion(k.quaternion); c.x = k.position.x; c.y = k.position.y; c.z = k.position.z; c.yaw = dirs.y; c.pitch = dirs.x; WIDE = Math.max(78, k.fov * 1.12); c.fov = M.clamp(k.fov, TIGHT, WIDE); me.x = at.x; me.y = at.y; me.z = at.z;
    was = { h: RP.Clock.h, pos: k.position.clone(), q: k.quaternion.clone(), fov: k.fov }; held = {}; ptr = {}; thumb = null; pinch = 0; pad = {}; back = false; var gp = RP.In.firstPad(); if (gp) gp.buttons.forEach(function (b, i) { pad[i] = b.pressed; });
    Ph.on = true; bare(false); RP.Menu.show('photo'); say(''); help(); write();
  };
  Ph.close = function () {
    if (!Ph.on) return; Ph.on = false; bare(false); var k = RP.R.camera; if (RP.Clock.h !== was.h) RP.Clock.set(was.h); k.position.copy(was.pos); k.quaternion.copy(was.q); k.fov = was.fov; k.updateProjectionMatrix(); k.updateMatrixWorld(); RP.Game.pause(true);
  };
  function bare(on) { Ph.bare = on; $('photo').classList.toggle('bare', on); }

  // ------------------------------------------------------------------ what the page says
  function es() { return !!(window.BackRoomLang && BackRoomLang.get && BackRoomLang.get() === 'es'); }
  function clock(h) { var m = Math.floor(h * 12) * 5, H = Math.floor(m / 60) % 24, q = ('0' + m % 60).slice(-2); return es() ? H + ':' + q : (H % 12 || 12) + ':' + q + (H < 12 ? ' AM' : ' PM'); }
  function write() {
    var h = RP.Clock.h, z = zoom(); $('phClock').textContent = clock(h); $('phLens').textContent = z.toFixed(1) + '×'; slide('phTime', h); slide('phZoom', lens(c.fov));
  }
  function slide(id, v) { var e = $(id); if (document.activeElement !== e || Math.abs(+e.value - v) > 0.06) e.value = v; e.style.setProperty('--v', (100 * (v - e.min) / (e.max - e.min)).toFixed(1) + '%'); }
  function zoom() { return Math.tan(was.fov * Math.PI / 360) / Math.tan(c.fov * Math.PI / 360); }
  function lens(f) { return (WIDE - f) / (WIDE - TIGHT) * 100; }
  function help() {
    var P = RP.In.lastDevice === 'pad', K = P ? [['LS', 'Walk'], ['RS', 'Turn'], ['LB RB', 'Down, up'], ['LT RT', 'Zoom'], ['← →', 'Hour'], ['A', 'Save'], ['Y', 'Hide']] : [[t('Drag'), 'Turn'], ['W A S D', 'Walk'], ['Q E', 'Down, up'], [t('Wheel'), 'Zoom'], ['[ ]', 'Hour'], ['H', 'Hide']];
    $('phHelp').innerHTML = RP.touch && !P ? '' : K.map(function (q) { return '<span><kbd>' + q[0] + '</kbd>' + t(q[1]) + '</span>'; }).join(''); Ph.dev = RP.In.lastDevice;
  }
  function say(s) { $('phSaid').textContent = s; $('phSaid').classList.toggle('on', !!s); said = s ? 3.2 : 0; }

  // ------------------------------------------------------------------ the camera
  function free(x, y, z) {   // room for it there, and nothing between here and there
    var L, i, b, o = {}; if (Math.hypot(x - me.x, z - me.z) > FAR || y < me.y + LOW || y > me.y + HIGH) return false;
    var dx = x - c.x, dy = y - c.y, dz = z - c.z, d = Math.hypot(dx, dy, dz) || 1, k = (d + GAP) / d; if (!W.los(c.x, c.y, c.z, c.x + dx * k, c.y + dy * k, c.z + dz * k)) return false;
    L = W.near(x, z, GAP, []); for (i = 0; i < L.length; i++) { b = L[i]; if (b.see || y < b.y0 - 0.15 || y > b.y1 + 0.15) continue; W.toLocal(b, x, z, o); if (Math.abs(o.x) < b.hx + 0.12 && Math.abs(o.z) < b.hz + 0.12) return false; } return true;
  }
  function go(dx, dy, dz) {
    if (free(c.x + dx, c.y + dy, c.z + dz)) { c.x += dx; c.y += dy; c.z += dz; return; }
    if (dx && free(c.x + dx, c.y, c.z)) c.x += dx; if (dz && free(c.x, c.y, c.z + dz)) c.z += dz; if (dy && free(c.x, c.y + dy, c.z)) c.y += dy;   // (along the wall)
  }
  function turn(x, y) { c.yaw = M.wrap(c.yaw - x); c.pitch = M.clamp(c.pitch - y, -1.45, 1.45); }
  function near(d) { c.fov = M.clamp(c.fov * Math.exp(-d), TIGHT, WIDE); }
  function hour(d) { RP.Clock.set(RP.Clock.h + d); }
  function dead(v) { return Math.abs(v) < 0.18 ? 0 : (v - Math.sign(v) * 0.18) / 0.82; }

  function frame(dt) {
    if (!Ph.on) return; dt = Math.min(dt, 0.1); var h = held, f = (h.KeyW ? 1 : 0) - (h.KeyS ? 1 : 0), s = (h.KeyD ? 1 : 0) - (h.KeyA ? 1 : 0), u = (h.KeyE || h.up ? 1 : 0) - (h.KeyQ || h.dn ? 1 : 0), k = c.fov / 55, z = (h.Equal || h.NumpadAdd ? 1 : 0) - (h.Minus || h.NumpadSubtract ? 1 : 0), q = (h.BracketRight ? 1 : 0) - (h.BracketLeft ? 1 : 0), run = h.ShiftLeft || h.ShiftRight ? 2 : 1;
    turn(((h.ArrowRight ? 1 : 0) - (h.ArrowLeft ? 1 : 0)) * 1.1 * k * dt, ((h.ArrowDown ? 1 : 0) - (h.ArrowUp ? 1 : 0)) * 0.8 * k * dt);
    if (thumb) { s += thumb.dx; f -= thumb.dy; }
    var gp = RP.In.firstPad(); if (gp) {
      var B = function (i) { return !!(gp.buttons[i] && gp.buttons[i].pressed); }, V = function (i) { return gp.buttons[i] && gp.buttons[i].value || 0; }, hit = function (i) { return B(i) && !pad[i]; }, ax = gp.axes;
      s += dead(ax[0] || 0); f -= dead(ax[1] || 0); turn(dead(ax[2] || 0) * 1.9 * k * dt, dead(ax[3] || 0) * 1.4 * k * dt); u += (B(5) ? 1 : 0) - (B(4) ? 1 : 0); z += V(7) - V(6); q += (B(15) ? 1 : 0) - (B(14) ? 1 : 0);
      if (hit(0)) Ph.save(); if (hit(3)) bare(!Ph.bare); if (hit(1)) back = true; var shut = back && !B(1); for (var i = 0; i < 16; i++) pad[i] = B(i); if (shut) { Ph.close(); return; }   // (B when it is let go: the pause menu would take the same press for its own)
    }
    if (z) near(z * 0.9 * dt); if (q) hour(q * 2.5 * dt); var l = Math.hypot(f, s); if (l > 1) { f /= l; s /= l; } var v = 1.6 * run * dt, sy = Math.sin(c.yaw), cy = Math.cos(c.yaw);
    if (f || s) go((-sy * f + cy * s) * v, 0, (-cy * f - sy * s) * v); if (u) go(0, u * v * 0.7, 0);
    place(); write(); if (Ph.dev !== RP.In.lastDevice) help(); if (said && (said -= dt) <= 0) say('');
  }
  function place() { var k = RP.R.camera; RP.Through.off(); k.position.set(c.x, c.y, c.z); dirs.set(c.pitch, c.yaw, 0); k.quaternion.setFromEuler(dirs); if (k.fov !== c.fov) { k.fov = c.fov; k.updateProjectionMatrix(); } k.updateMatrixWorld(); }

  // ------------------------------------------------------------------ the file
  Ph.save = function () {
    if (RP.R.renderer.getContext().isContextLost()) { say(t('That didn’t work. Try once more')); return Promise.resolve(null); }   // (the graphics card is away: the picture would be black)
    var r = RP.R.renderer, set = r.__set || r.setPixelRatio.bind(r), r0 = r.getPixelRatio(), v = $('view'), long = Math.max(RP.R.vw, RP.R.vh), want = Math.max(r0, 1920 / long), o = document.createElement('canvas'); place();
    try { set(want); RP.R.draw(0); o.width = v.width; o.height = v.height; o.getContext('2d').drawImage(v, 0, 0); } finally { set(r0); RP.R.draw(0); }
    var f = $('photo'); f.classList.remove('snap'); void f.offsetWidth; f.classList.add('snap'); if (RP.Audio.has && RP.Audio.has('shutter')) RP.Audio.play('shutter', { bus: 'ui' }); else RP.Audio.ui('tick');
    var name = 'grand-burglary-' + (String(RP.Gps.zone(c.x, c.z) || 'new-york').toLowerCase().replace(/[^a-z0-9]+/g, '-')) + '-' + (++Ph.n) + '.jpg';
    return new Promise(function (res) { o.toBlob(function (b) { if (!b) { say(t('That didn’t work. Try once more')); res(null); return; } Ph.last = { blob: b, name: name, w: o.width, h: o.height }; give(b, name); res(Ph.last); }, 'image/jpeg', 0.93); });
  };
  function give(b, name) {   // a phone's own sheet has "Save image" in it; everywhere else, and when there is none, a download
    var file = null; try { file = new File([b], name, { type: 'image/jpeg' }); } catch (e) {}
    if (RP.touch && file && navigator.canShare && navigator.canShare({ files: [file] })) { navigator.share({ files: [file] }).then(function () { say(t('Done')); }, function (e) { if (!e || e.name !== 'AbortError') load(b, name); }); return; } load(b, name);
  }
  function load(b, name) { var a = document.createElement('a'), u = URL.createObjectURL(b); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 30000); say(t('Saved to your downloads')); }

  // ------------------------------------------------------------------ mouse, fingers, keys
  function init() {
    var s = $('photo'), pic = $('phPic'), ring = $('phWalk'), knob = ring.firstElementChild;
    pic.addEventListener('pointerdown', function (e) { if (e.button) return; if (!Object.keys(ptr).length) { moved = 0; downT = performance.now(); } ptr[e.pointerId] = { x: e.clientX, y: e.clientY }; pinch = 0; try { pic.setPointerCapture(e.pointerId); } catch (x) {} e.preventDefault(); });
    pic.addEventListener('pointermove', function (e) {
      var q = ptr[e.pointerId], ids = Object.keys(ptr); if (!q) return; var dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY; moved += Math.abs(dx) + Math.abs(dy);
      if (ids.length > 1) { var a = ptr[ids[0]], b = ptr[ids[1]], d = Math.hypot(a.x - b.x, a.y - b.y); if (pinch && d) near(Math.log(d / pinch)); pinch = d; moved = 99; return; }
      if (moved < 7) return; var k = c.fov * Math.PI / 180 / RP.R.vh; turn(-dx * k, -dy * k);   // (the picture goes along with the finger)
    });
    var up = function (e) { if (!ptr[e.pointerId]) return; delete ptr[e.pointerId]; pinch = 0; if (e.type === 'pointerup' && moved < 7 && performance.now() - downT < 350) bare(!Ph.bare); }; pic.addEventListener('pointerup', up); pic.addEventListener('pointercancel', up);
    s.addEventListener('wheel', function (e) { near(-Math.sign(e.deltaY) * 0.08); }, { passive: true });
    var walk = function (e) { var r = ring.getBoundingClientRect(), R = r.width / 2, x = (e.clientX - r.left - R) / (R * 0.75), y = (e.clientY - r.top - R) / (R * 0.75), l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } thumb = { id: e.pointerId, dx: x, dy: y }; knob.style.transform = 'translate(' + x * R * 0.5 + 'px,' + y * R * 0.5 + 'px)'; };
    ring.addEventListener('pointerdown', function (e) { try { ring.setPointerCapture(e.pointerId); } catch (x) {} walk(e); e.preventDefault(); }); ring.addEventListener('pointermove', function (e) { if (thumb && thumb.id === e.pointerId) walk(e); });
    var stop = function (e) { if (thumb && thumb.id === e.pointerId) { thumb = null; knob.style.transform = ''; } }; ring.addEventListener('pointerup', stop); ring.addEventListener('pointercancel', stop);
    [['phUp', 'up'], ['phDown', 'dn']].forEach(function (q) { var b = $(q[0]); b.addEventListener('pointerdown', function (e) { held[q[1]] = true; e.preventDefault(); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { b.addEventListener(n, function () { held[q[1]] = false; }); }); });
    $('phTime').addEventListener('input', function () { RP.Clock.set(Math.min(23.99, +this.value)); write(); }); $('phZoom').addEventListener('input', function () { c.fov = WIDE - this.value / 100 * (WIDE - TIGHT); write(); });
    $('phSave').onclick = function () { Ph.save(); }; $('photoDone').onclick = Ph.close; $('pPhoto').onclick = Ph.open;
    window.addEventListener('keydown', function (e) {
      if (!Ph.on || e.ctrlKey || e.metaKey || e.altKey) return; RP.In.lastDevice = 'kbm'; if (/^Arrow/.test(e.code)) e.preventDefault();   // (not the menus' own way about with the arrows)
      if (e.code === 'KeyH' && !e.repeat) bare(!Ph.bare); if (!/^(Enter|Space|Tab|Escape)$/.test(e.code)) held[e.code] = true;
      if (Ph.bare && (e.code === 'Enter' || e.code === 'Space') && !e.repeat) { e.preventDefault(); Ph.save(); }
    }, true);
    window.addEventListener('keyup', function (e) { held[e.code] = false; }); window.addEventListener('blur', function () { held = {}; ptr = {}; thumb = null; knob.style.transform = ''; });
    document.addEventListener('backroom:lang', function () { if (Ph.on) { help(); write(); } });
  }
  // (before the others of the same picture: what is hidden behind you, the doors that move, the sound all ask where the camera is)
  RP.sys.add('photo', { order: 1, init: init, frame: frame });
})();
