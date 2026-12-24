/*
 * Wet Paint: doors to shut behind you (WP.doors), for a thief with a guard after them, in a round for one. Two leaves slide out of the
 * wall on either side of a doorway. For a few seconds no guard gets through and nobody sees through. They open again by themselves, sooner if a visitor
 * wants to pass, and that doorway can't be shut again for a while.
 *
 *   var d = WP.doors(scene)
 *   d.offer(pos, guards)       the doorway somebody standing there could shut now: they are just through it, and every one of `guards` is on the other side. Or null
 *   d.ahead(pos, vel)          the one they are about to run through, or null
 *   d.shut(q, secs)            shut it for so long
 *   d.stop(p, was)             p ({x, z}) has moved from was: not through a shut door
 *   d.cut(x, z, tx, tz)        is there a shut door between these two spots?
 *   d.step(dt, people, seen)   seen(room id): is that room on the screen?
 *   d.free()                   all open at once (the round is over)
 * Not the staff's own doorways, which have a door standing open in them already. Not part of the crowd's timetable, so it can't be used in a round with friends.
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP, T = THREE, MAP = WP.MAP, REST = 25, SLIDE = 0.28, LEAST = 2.5, KEEP = 0.45, WOOD = '#6b4630', BRASS = '#c9983f';
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }
  WP.doors = function (scene) {
    var on = [], rest = {}, geo = null, wood = null, brass = null;
    function off(d, p) { return d.ew ? p.z - d.z : p.x - d.x; }          // how far from the doorway's line, and on which side
    function along(d, p) { return Math.abs(d.ew ? p.x - d.x : p.z - d.z); }
    function busy(d, p, far) { return Math.abs(off(d, p)) < far && along(d, p) < d.w / 2; }
    function leaves(d) {
      var g = new T.Group(), h = d.top + (d.rise || 0); if (!geo) { geo = new T.BoxGeometry(1, 1, 1); wood = WP.Figure.soft({ color: lin(WOOD), gloss: 0.35 }); brass = WP.Figure.soft({ color: lin(BRASS), gloss: 0.7 }); }
      function part(to, m, x, y, w, hh, t) { var k = new T.Mesh(geo, m); k.position.set(x, y, 0); k.scale.set(w, hh, t); to.add(k); }
      g.leaf = [-1, 1].map(function (s) {               // each hangs from its own side of the doorway and is drawn out towards the middle
        var l = new T.Group(), w = d.w / 2, i; part(l, wood, w / 2, h / 2, w, h, 0.05); for (i = 0; i < 2; i++) part(l, brass, w / 2, 0.35 + i * (h * 0.5), w * 0.72, 0.03, 0.062); part(l, brass, w - 0.09, 1, 0.035, 0.34, 0.1); l.position.x = s * w; l.scale.x = -s; g.add(l); return l;
      });
      g.position.set(d.x, 0.03, d.z); g.rotation.y = d.ew ? 0 : Math.PI / 2; scene.add(g); return g;
    }
    return {
      offer: function (pos, guards) {
        var best = null, bd = 9; MAP.DOORS.forEach(function (d) {
          var a = off(d, pos), m = Math.abs(a); if (d.staff || d.w > 4 || MAP.room[d.a].out || MAP.room[d.b].out || rest[d.n] > 0 || m < KEEP + 0.1 || m > 4 || along(d, pos) > d.w / 2 + m * 0.7 || m >= bd) return;
          if (guards.every(function (p) { var b = off(d, p); return b * a < 0 && Math.abs(b) > KEEP; })) { bd = m; best = d; }
        }); return best;
      },
      ahead: function (pos, vel) {
        var best = null, bd = 3.4; MAP.DOORS.forEach(function (d) {
          var a = off(d, pos), v = d.ew ? vel.z : vel.x, w = d.ew ? vel.x : vel.z, m = Math.abs(a), at; if (d.staff || d.w > 4 || MAP.room[d.a].out || MAP.room[d.b].out || rest[d.n] > 0 || a * v >= 0 || Math.abs(v) < 0.8 || m >= bd) return;
          at = (d.ew ? pos.x - d.x : pos.z - d.z) + w * m / Math.abs(v); if (Math.abs(at) < d.w / 2 + 0.3) { bd = m; best = d; }
        }); return best;
      },
      shut: function (d, secs) { rest[d.n] = REST; on.push({ d: d, g: leaves(d), k: 0, t: 0, secs: secs }); },
      stop: function (p, was) {
        on.forEach(function (q) { if (q.opening) return; var d = q.d, a = off(d, was), b = off(d, p), s = a < 0 ? -1 : 1; if (along(d, p) > d.w / 2 + 0.1 || (a * b > 0 && Math.abs(b) >= KEEP) || Math.abs(a) > 3) return; if (d.ew) p.z = d.z + s * KEEP; else p.x = d.x + s * KEEP; });
      },
      cut: function (x, z, tx, tz) {
        return on.some(function (q) { var d = q.d, a = d.ew ? z - d.z : x - d.x, b = d.ew ? tz - d.z : tx - d.x, k; if (q.opening || a * b >= 0) return false; k = a / (a - b); return Math.abs(d.ew ? x + (tx - x) * k - d.x : z + (tz - z) * k - d.z) < d.w / 2; });
      },
      step: function (dt, people, seen) {
        var n; for (n in rest) if (rest[n] > 0) rest[n] -= dt;
        on = on.filter(function (q) {
          q.t += dt; if (!q.opening && (q.t > q.secs || (q.t > LEAST && people.some(function (p) { return !p.guard && !p.gone && p.go > 0.3 && busy(q.d, p, 0.8); })))) q.opening = true;
          q.k = Math.max(0, Math.min(1, q.k + (q.opening ? -dt : dt) / SLIDE)); q.g.leaf.forEach(function (l, i) { l.scale.x = (i ? -1 : 1) * Math.max(0.001, q.k); }); q.g.visible = seen(q.d.a) || seen(q.d.b);
          if (q.opening && q.k <= 0) { scene.remove(q.g); return false; } return true;
        });
      },
      free: function () { on.forEach(function (q) { scene.remove(q.g); }); on = []; rest = {}; },
      list: function () { return on.map(function (q) { return q.d; }); }
    };
  };
})();
