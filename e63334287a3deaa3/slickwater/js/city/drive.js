/*
 * The FDR Drive where it runs on the ground: from Corlears Hook up to 14th Street along East River Park, at East 25th Street, and beside the United Nations up to 54th Street.
 *
 * Where its lanes, lines, walls and lamps are was read out of the City's laser scan and the State's aerial picture: tools/city/drive.py, which writes js/city/drivedata.js (RP.Drive).
 * This file lays its paint (js/city/paint.js asks for it, tile by tile); js/city/drivewalls.js builds what stands along it.
 */
(function () {
  'use strict';
  var D = RP.Drive, TILE = 256, own = new Set(D.own), tiles = null;
  D.mine = function (e) { return own.has(e.i); };
  function index() {
    tiles = new Map(); D.lines.forEach(function (q) {
      var x = q[3] / 100, z = q[4] / 100, s = 0; for (var i = 5; i < q.length; i += 2) {
        var u = x + q[i] / 100, v = z + q[i + 1] / 100, k = Math.floor((x + u) / 2 / TILE) + '_' + Math.floor((z + v) / 2 / TILE), l = tiles.get(k); if (!l) tiles.set(k, l = []); l.push([q[0], x, z, u, v, q[1] / 100, s, q[2]]); s += Math.hypot(u - x, v - z); x = u; z = v;
      }
    });
  }
  // the lines of a tile, as js/city/paint.js keeps them: kind, from x z to x z, breadth, metres since the line began, the piece whose wear they have
  D.paint = function (t, low, top) { if (!tiles) index(); var l = tiles.get(t.tx + '_' + t.tz); if (l) l.forEach(function (q) { Array.prototype.push.apply(q[0] === 17 || q[0] === 19 ? low : top, q); }); };
})();
