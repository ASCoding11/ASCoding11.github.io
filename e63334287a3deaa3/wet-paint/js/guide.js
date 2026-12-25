/*
 * Wet Paint: showing the way (WP.guide). Arrows on the floor from your feet to wherever the next step is, and a marker over
 * the thing itself with how far off it is. Only you see them.
 *
 *   var g = WP.guide({ scene, camera, view, floor, pos })
 *   g.to(goal)       null, or { key, x, z: where to stand, place: that spot in js/crowd.js if it is one of its own,
 *                    at: [x, y, z] for the marker, icon: a symbol in index.html }
 *   g.step(dt)       every frame; g.left is how many metres of walking are left (0 without a goal)
 *
 * The way is found on the visitors' floor (js/crowd.js), or on the guards' when you are somewhere visitors cannot go. The
 * arrows are counted back from the far end, so they stay where they are on the floor while you walk over them.
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP, T = THREE, MAP = WP.MAP, GAP = 0.95, NEAR = 0.9, FAR = 14, MANY = 16;
  var still = window.matchMedia && matchMedia('(prefers-reduced-motion:reduce)').matches;
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function arrow() {
    var c = document.createElement('canvas'), g = c.getContext('2d'), i; c.width = c.height = 128; g.lineCap = g.lineJoin = 'round';
    for (i = 0; i < 2; i++) { g.fillStyle = g.strokeStyle = i ? '#ffc62e' : 'rgba(60,38,20,.35)'; g.lineWidth = i ? 12 : 24; g.beginPath(); g.moveTo(64, 26); g.lineTo(104, 98); g.lineTo(64, 82); g.lineTo(24, 98); g.closePath(); g.fill(); g.stroke(); }
    var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 4; return t;
  }
  // keep(q, l, t, r, b, slide): move the point q, in pixels, until a mark that reaches l, t, r and b from it covers none of the
  // panels in the corners (the card and its pictures, the room's name, the map, the clock): below the panel, or beside it if that
  // is nearer and `slide` is on. Marks at the edge of the screen stay at the edge. js/heist.js uses it for its marks over heads, too.
  // `also` is one more box to miss: they keep off the yellow marker (WP.keep.pin), which is placed first.
  var PANELS = ['.goal', '.chips3', '#plate', '#mini', '#mini span', '#shutsIn'], boxes = [], button = null, read = -1e9, AIR = 6;
  WP.keep = function (q, l, t, r, b, slide, also) {
    var all, now = performance.now(), i, n, p, dx, dy; if (now - read > 250 || now < read) { read = now; boxes = PANELS.concat(innerHeight > 520 || innerHeight > innerWidth ? '#toast.on' : []).map(function (s) { var e = document.querySelector(s); return e && e.getBoundingClientRect(); }).filter(function (k) { return k && k.width; }); button = document.body.classList.contains('touch') && document.getElementById('doBtn').getBoundingClientRect(); }
    all = also ? boxes.concat(also) : boxes;
    for (n = 0; n < 9; n++) {
      for (i = 0; i < all.length; i++) { p = all[i]; if (q.x + r > p.left - AIR + 1 && q.x - l < p.right + AIR - 1 && q.y + b > p.top - AIR + 1 && q.y - t < p.bottom + AIR - 1) break; } if (i === all.length) break;
      // sideways only at first: after that always down, or two panels could pass it back and forth
      dy = p.bottom + AIR + t - q.y; dx = p.left + p.right < innerWidth ? p.right + AIR + l - q.x : p.left - AIR - r - q.x; if (slide && !n && Math.abs(dx) < dy) q.x += dx; else q.y += dy;
    }
    // the round button on a touch screen is at the bottom, so there it is up
    if (button && button.width && q.x + r > button.left - AIR && q.x - l < button.right + AIR && q.y + b > button.top - AIR && q.y - t < button.bottom + AIR) q.y = button.top - AIR - b;
    return q;
  };
  WP.guide = function (o) {
    var floor = o.floor, pos = o.pos, mesh = new T.InstancedMesh(new T.PlaneGeometry(0.58, 0.86).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: arrow(), transparent: true, depthWrite: false }), MANY);
    var pin = document.getElementById('pin'), use = pin.querySelector('use'), far = pin.querySelector('b'), m = new T.Matrix4(), q = new T.Quaternion(), UP = new T.Vector3(0, 1, 0), P = new T.Vector3(), S = new T.Vector3(), V = new T.Vector3();
    var goal = null, pts = null, len = 0, wait = 0, sx = 1e9, sz = 1e9, time = 0, on = false, said = -1, side = false, flip = false, me = { left: 0 }, spot = { x: 0, y: 0 };
    mesh.frustumCulled = false; mesh.renderOrder = 1.7; mesh.visible = false; o.scene.add(mesh);
    function find() {
      var R = MAP.at(pos.x, pos.z), kind = goal.guard || (R && (R.staff || R.id === 'yard')) ? 'guard' : 'visitor', w; if (goal.kind !== kind) { goal.kind = kind; goal.c = floor.on(kind, goal.x, goal.z); }
      w = floor.way(kind, floor.on(kind, pos.x, pos.z), kind === 'visitor' && goal.place ? goal.place : { n: '@' + goal.c, c: goal.c }); pts = w && w.pts.length > 1 ? w.pts : null; len = w ? w.len : 0; sx = pos.x; sz = pos.z;
    }
    me.to = function (g) {
      if ((g && g.key) === (goal && goal.key)) return; goal = g; WP.keep.pin = null; pts = null; len = 0; wait = 0; sx = 1e9; me.left = 0; if (g) use.setAttribute('href', '#i-' + g.icon); else { mesh.visible = false; pin.classList.remove('on'); on = false; }
    };
    me.step = function (dt) {
      if (!goal) return; time += still ? 0 : dt; wait -= dt; var dx = pos.x - sx, dz = pos.z - sz, i, k, s, a, b, u, x, y, off, show, n = 0;
      if (wait <= 0 && dx * dx + dz * dz > 0.06) { wait = 0.25; find(); }
      if (pts) {                                              // how far along the way you have come since it was found
        s = 0; b = 1e9; for (i = 1; i < pts.length; i++) { a = pts[i - 1]; x = pts[i][0] - a[0]; y = pts[i][1] - a[1]; u = clamp(((pos.x - a[0]) * x + (pos.z - a[1]) * y) / (x * x + y * y || 1), 0, 1); x = a[0] + x * u - pos.x; y = a[1] + y * u - pos.z; k = x * x + y * y; if (k < b) { b = k; s = a[2] + (pts[i][2] - a[2]) * u; } if (a[2] > 3) break; }
        me.left = len - s; k = len - 0.25 - ((-time * 0.55) % GAP + GAP) % GAP; k -= Math.floor((k - s - NEAR) / GAP) * GAP;
        for (i = 1; n < MANY && k < len - 0.2 && k < s + FAR; k += GAP, n++) {
          while (i < pts.length - 1 && pts[i][2] < k) i++; a = pts[i - 1]; b = pts[i]; u = (k - a[2]) / (b[2] - a[2] || 1); x = b[0] - a[0]; y = b[1] - a[1];
          u = clamp(u, 0, 1); P.set(a[0] + x * u, 0.052, a[1] + y * u); q.setFromAxisAngle(UP, Math.atan2(-x, -y)); u = clamp((k - s - NEAR + 0.1) / 0.5, 0, 1) * clamp((s + FAR - k) / 3, 0, 1) * clamp((len - k) / 0.5, 0, 1); S.set(u, 1, u); m.compose(P, q, S); mesh.setMatrixAt(n, m);
        }
      }
      mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = true;
      // the marker: over it, or at the edge of the screen on its side
      dx = goal.at[0] - pos.x; dz = goal.at[2] - pos.z; show = dx * dx + dz * dz > 5; if (show !== on) { on = show; pin.classList.toggle('on', on); WP.keep.pin = null; } if (!on) return;
      V.set(goal.at[0], goal.at[1], goal.at[2]).applyMatrix4(o.camera.matrixWorldInverse); off = V.z > -0.2; V.applyMatrix4(o.camera.projectionMatrix); x = V.x; y = -V.y; if (off) { x = -x; y = 0.2; }
      k = 1 - (84 + 2 * (o.view.in || 0)) / o.view.w; off = off || Math.abs(x) > k; if (off) { a = Math.max(Math.abs(x) / k, 1e-6); x /= a; y = clamp(y / a, o.view.h < 521 && o.view.w > o.view.h ? 0 : -0.3, 0.3); } y = clamp(y, -0.66, 0.7); k = (1 - x) * o.view.w / 2 < 110; if (k !== flip) { flip = k; pin.classList.toggle('flip', k); }      // no room for the distance on its right
      spot.x = (x + 1) * o.view.w / 2; spot.y = (y + 1) * o.view.h / 2; if (off) WP.keep(spot, 36, 36, 36, 58); else WP.keep(spot, k ? 92 : 24, 60, k ? 24 : 92, 0, true);
      WP.keep.pin = off ? { left: spot.x - 36, right: spot.x + 36, top: spot.y - 30, bottom: spot.y + 58 } : { left: spot.x - (k ? 92 : 24), right: spot.x + (k ? 24 : 92), top: spot.y - 60, bottom: spot.y };
      pin.style.transform = 'translate(' + spot.x.toFixed(1) + 'px,' + spot.y.toFixed(1) + 'px)'; if (off !== side) { side = off; pin.classList.toggle('off', off); } if (off) pin.style.setProperty('--turn', x > 0 ? '-90deg' : '90deg');
      // in the same room, never much more than it looks (the way round a rope can start on its far side)
      k = Math.sqrt(dx * dx + dz * dz); a = MAP.at(pos.x, pos.z); k = Math.round(me.left && a !== MAP.at(goal.x, goal.z) ? me.left : Math.min(me.left || k, k * 1.6 + 1)); if (k !== said) { said = k; far.textContent = k + ' m'; }
    };
    return me;
  };
})();
