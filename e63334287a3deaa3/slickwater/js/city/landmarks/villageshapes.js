/*
 * The measured shape of the houses in the Villages' lists: tools/landmarks/villages/shapes.py put what the laser scan of 2017 saw into them. A house is its body on the street
 * (outline and height, as ever), what stands higher on it, and lower parts that stand on the ground beside or behind it: [height, outline], or, with a wall on the
 * street, [height, outline, [its sides there], [windows of each], storeys, 1 if it is a tower standing back]. The last kind becomes a house of its own in the same group, in the same colour and manner.
 * Where each list keeps them: V.ROWS r[13], r[14] · V.BLOCKS r[12], r[9] · V.CHLOFTS r[11], r[9] · V.IRON r[10], r[11] (lower, higher; r[9] is drawn by the list's own code).
 *   V.split(list, kind)   once, before the list is built: makes the lower parts on the street houses, and keeps the rest in r.low and r.up
 */
(function () {
  'use strict';
  var L = RP.Landmarks, V = RP.Villages, AT = { rows: [13, 14], blocks: [12], lofts: [11], iron: [10, 11] };
  var CITY = ['-96.6,3697.3'];   // the block-long lofts on West Houston Street, all setbacks: the City's own house is the better one
  V.split = function (list, kind) {
    var A = AT[kind], far = [];
    list.forEach(function (G) {
      if (G.split) return; G.split = true; for (var j = G.length - 1; j >= 0; j--) if (CITY.indexOf(G[j][1] + ',' + G[j][2]) >= 0) G.splice(j, 1);
      for (var i = G.length - 1; i >= 0; i--) {
        var r = G[i], lo = r[A[0]], up = A[1] ? r[A[1]] : null; if (!Array.isArray(lo) || A[1] && !Array.isArray(up)) continue;
        r.low = lo.filter(function (w) { return !w[2]; }); r.up = up || []; var more = lo.filter(function (w) { return w[2]; }).map(wing.bind(null, r, kind)); if (G.length + more.length > (kind === 'rows' ? 6 : 3)) { if (more.length) far.push(more); continue; } more.unshift(i + 1, 0); G.splice.apply(G, more);
      }
    });
    for (var g = list.length - 1; g >= 0; g--) if (!list[g].length) list.splice(g, 1);
    far.forEach(function (G) { G.split = true; list.push(G); });   // (else a group's close work grows too heavy; at the end, so that the others keep their numbers)
    if (V.faces && kind !== 'iron') V.faces(list, kind === 'rows');   // (villagesseen.js)
  };
  function wing(r, kind, w, n) {
    var y = w[0], S = w[2], N = w[3], st = w[4], P = w[1].slice(), m = P.length / 2, o;
    // (landmarks.js, once(), takes two houses of one group for the same if their outlines begin at the same corner)
    for (o = 0; o < m && Math.hypot(P[0] - r[3][0], P[1] - r[3][1]) < 0.8; o++) { P.push(P.shift(), P.shift()); S = S.map(function (i) { return (i + m - 1) % m; }); }
    var a = [r[0] + ' +' + (n || ''), r[1], r[2], P, y];
    if (kind === 'rows') { o = [S[0]]; S.slice(1).forEach(function (s, i) { o.push(s, N[i + 1]); }); o = a.concat([r[5], r[6], N[0], st, 0.3, 0, (r[11] & 1) && y > 3.6 ? 1 : 0, o]); if (o[11] && o[8] < 2 && y > 6.2) o[8] = 2; }
    else if (kind === 'iron') { st = Math.max(2, st); o = []; S.forEach(function (s, i) { o.push(s, N[i]); }); o = a.concat([st, r[6], r[7], o, []]); o.g = Math.min(r.g || 5, y * 0.55); }
    else if (kind === 'blocks') o = a.concat([r[5], y < 7.5 ? 'shop' : w[5] && r[6] === 'shop' ? 'post' : r[6], y < 7.5 ? Math.max(1, Math.round((y - 1.2) / 3.8)) : Math.max(2, st), S, [], r[10], r[11] & (w[5] ? 4 : 5)]);
    else o = a.concat([r[5], r[6] === 'iron' ? 'plain' : r[6], st, S, []]);
    o.low = []; o.up = []; o.wing = r; return o;
  }
  // a piece of wall between two heights, with its roof; big ones have windows
  function part(k, P, y0, y1, s) {
    P = L.wound(P); V.hard(k, P, y0, y1); for (var n = P.length / 2, i = 0; i < n; i++) { var j = (i + 1) % n, l = Math.hypot(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]); k.wall(P[i * 2], P[i * 2 + 1], P[j * 2], P[j * 2 + 1], y0, y1, l > 4.5 && y1 - y0 > 2.9 && s === 'vParty' ? 'vRear' : s, null); }
    k.cap(P, y1, 'vTar'); if (y1 > 5 && Math.abs(L.area(P)) > 90) V.parapet(k, P, y1, 0.3, s, 0.3);
  }
  // The measured masses of a big building (villagesteps.js) in the walls it is drawn with: o.w its wall and o.fh a storey of it, o.p the plain wall, o.g its street floor to o.y0
  V.steps = function (k, id, o) {
    V.STEPS[id].forEach(function (q) {
      var P = L.wound(q[1]), y = q[0], y0 = o.y0 && y > o.y0 + 2 ? o.y0 : 0, big = Math.abs(L.area(P)) > 45; if (y0) k.prism(P, 0, y0, o.g, { fl: 1 });
      k.prism(P, y0, y, big ? o.w : o.p, { fl: Math.max(1, Math.round((y - y0) / o.fh)), top: 'vTar' }); if (big) V.parapet(k, P, y, 0.6, o.p, 0.4);
    });
  };
  // Called just before anything is built: whatever list a group comes from, its houses get these parts with their shell.
  (L.before = L.before || []).push(function () {
    // a wing whose house somebody else makes now (lowereast.js, TAKE) goes with it
    var all = [], gone = L.list.filter(function (o) { return (o.rows || []).some(function (r) { return r.wing; }); }); L.list.forEach(function (o) { (o.rows || []).forEach(function (r) { all.push(r); }); }); all = new Set(all);
    gone.forEach(function (o) { for (var i = o.rows.length - 1; i >= 0; i--) if (o.rows[i].wing && !all.has(o.rows[i].wing)) { o.rows.splice(i, 1); o.cut.splice(i, 1); o.detail.splice(i, 1); } });
    L.list.forEach(function (o) {
      if (!o.rows || !o.shell || !o.rows.some(function (r) { return r.low && r.low.length + r.up.length; })) return; var f = o.shell;
      o.shell = function (k) { var v = f(k); k.at(); o.rows.forEach(function (r) { if (!r.low) return; r.low.forEach(function (w) { part(k, w[1], 0, w[0], 'vParty'); }); r.up.forEach(function (w) { part(k, w[1], r[4], w[0], 'vParty'); }); }); o.hit = k.solids; return v; };
    });
  });
})();
