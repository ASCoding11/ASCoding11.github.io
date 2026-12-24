/*
 * The flags of the United Nations along First Avenue, 48th Street to 43rd: one pole for each member, by the English alphabet from north to south, 1.6 m apart (measured: 1.66, in
 * New Jersey's aerial of 2023, where every pole shows), in a line that bends in with the drive before the General Assembly. The flags are simplified: bands, a cross, a wedge, one emblem.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, C = { R: '#c4202c', D: '#7a1f35', O: '#e07a1e', Y: '#f0c528', G: '#1f8a4a', E: '#0d6b4e', L: '#5aa5dc', B: '#1f50a8', N: '#1a2f66', W: '#eeeeea', K: '#1c1c1e' }, c;
  for (c in C) S('uf' + c, { kind: 0, tex: 'stucco', wall: C[c], rough: 0.85, grit: 0.15 }); S('ufPole', { kind: 0, tex: 'stucco', wall: '#c9ccce', rough: 0.4, grit: 0.15 });
  // h bands lying, v bands standing, t a wedge at the pole then bands, r a block at the pole then bands, k a corner then bands, x a cross (field, cross), g slanting bands, u a British corner; after the dot an emblem's colour
  var LIST = ('vKRG.W hR.K vGW.R vBYR.O hRK.Y hR.W hLWL.Y hRBO uN hRWR hLRG.W ' + 'tKLYL vWRRR hE.R vBYB.K hRRG vKYR hRBBBR.W rGYR gYO.W hRYG hN.Y hLKL hG.Y hY.R hWGR hRG.Y gRG.W ' +
    'hBBWRWB hNRRN.W vGRY.Y vRWWR.R hBWGY vBYR kBWR hR.Y hYYBR tGYWRB gGYR hBWRRWB vOWG hRWB.R tRBWBWB hW.O tBWR ' + 'hBRRRB.W hL.R xRW tWLG hG.R hBR.W ' + 'hYYBR.O hRWK.Y hBWB.Y tBGWR tRGB hBKW hBRRRB.W hGYR.B ' + 'uL xWB vBWR ' +
    'hGYB hRBG xWR hKRY hRYG.K kBBWBWB hYG.R vLWL.G vRYG rRYG.K tYGG ' + 'hBR.W hBWB.L hRWG ' + 'xBR hOWG.B hRW hGWR.R hRWK.G vGWO hWBWWBW.B vGWR ' + 'gGYK hW.R tRKWG ' + 'hL.Y hKRG.W hRRB.Y tKGWR hR.Y ' + 'hRBBR.W hDWD hRWWR.G hBWG.K kBRWRWR hRKKG.W hBR.Y hYGR hRWL ' +
    'rWRG hKRG.R kNRWRW hRGGR.W vGYR vWR hB.W hRGGR.Y hRBYG vGWR.O hL.W hRW vRBR.Y hR.Y hR.G tRGKY hYGR.W ' + 'gBRG hBYB.W hR.W hRWB uN hBWB.Y hOWG.O vGWG hR.Y xRB ' + 'rRWRG ' + 'vWGGG.W hL.Y hWR.B gRK hRWB.Y vRWR tWBR hWR vGRR.Y ' + 'vWDDD ' + 'hW.R vBYR.O vBYR hWBR hLLYG ' +
    'gGKR hL.K vBYYG.G kBRR hWL.Y tRGYYG.K hG.W vGYR.G hRBW.R gBYR hGWB hRW hWBR.R hWBR gBG hL.W tKRGB tBKRG hRYYR.R rGDD.Y tGRWK hGRRG.Y xBY hR.W hGWK.R ' + 'hRWG.Y hRWBBWR tKRR kRGYGYG kWRR gRKR hR.W hR.W rDGG.W uL ' + 'hKYRKYR.W hLY rRGWK uB gGKL kNRWRWR kWWBWBW hLWG ' + 'tKRG hYBR.W hR.Y ' + 'hRWK ' + 'hG.O tWGYRYG').split(' ');
  // where they stand: [x, z] north to south; the gates are left open
  var STEP = 1.6, RUNS = [[[1683, -220.8], [1683, -161.8]], [[1683, -143.4], [1683, -46.5]], [[1683, -36], [1683, -15.4]], [[1682.2, 34], [1683.3, 50], [1684.1, 68], [1683.7, 86], [1682.3, 100], [1680.4, 110], [1678.2, 120], [1675.8, 130], [1674.2, 136.2]], [[1674.6, 156.4], [1674.6, 182.5]]], AT = [];
  RUNS.forEach(function (R) { var left = 0, i; for (i = 0; i + 1 < R.length; i++) { var a = R[i], b = R[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), s; for (s = left; s < l; s += STEP) AT.push([a[0] + (b[0] - a[0]) * s / l, a[1] + (b[1] - a[1]) * s / l]); left = s - l; } });

  var W = 1.75, H = 1.15, TOP = 10.3, DX = 0.78, DZ = -0.62;   // (the wind comes from the southwest)
  function flag(k, x, z, code, n) {
    var e = code.split('.'), t = e[0][0], q = e[0].slice(1), wave = 0.1 + 0.07 * Math.sin(n * 2.3), sag = 0.2 + 0.14 * Math.sin(n * 1.7 + 1), i, u;
    // a point of the cloth: u along, v up, 0 to 1; o in front of it
    function p(u, v, o) { var w = Math.sin(u * 5.2 + n) * wave * u + (o || 0); return [x + DX * u * W - DZ * w, TOP - H + v * H - sag * u * u, z + DZ * u * W + DX * w]; }
    function piece(P, c, o) { o = o || 0; var a = P.map(function (r) { return p(r[0], r[1], o); }), b = P.map(function (r) { return p(r[0], r[1], -o); }).reverse(); k.quad(a[0], a[1], a[2], a[3], 'uf' + c); k.quad(b[0], b[1], b[2], b[3], 'uf' + c); }
    function rect(u0, v0, u1, v1, c, o) { if (u0 < 0.5 && u1 > 0.5) { rect(u0, v0, 0.5, v1, c, o); rect(0.5, v0, u1, v1, c, o); } else piece([[u0, v0], [u1, v0], [u1, v1], [u0, v1]], c, o); }
    function bands(q, u0, stand) { var m = q.length, i = 0, j; while (i < m) { for (j = i + 1; j < m && q[j] === q[i]; j++); if (stand) rect(i / m, 0, j / m, 1, q[i]); else rect(u0, 1 - j / m, 1, 1 - i / m, q[i]); i = j; } }
    if (t === 'h') bands(q, 0); else if (t === 'v') bands(q, 0, true); else if (t === 'r') { rect(0, 0, 0.32, 1, q[0]); bands(q.slice(1), 0.32); }
    else if (t === 't') { bands(q.slice(1), 0); piece([[0, 0], [0.42, 0.5], [0.42, 0.5001], [0, 1]], q[0], 0.012); } else if (t === 'k') { bands(q.slice(1), 0); rect(0, 0.46, 0.42, 1, q[0], 0.012); }
    else if (t === 'x') { rect(0, 0, 1, 1, q[0]); rect(0.3, 0, 0.44, 1, q[1], 0.012); rect(0, 0.4, 1, 0.6, q[1], 0.012); }
    else if (t === 'g') { rect(0, 0, 1, 1, q[0]); piece([[0, 0], [1, 0], [1, 1], [0.999, 1]], q[q.length - 1], 0.008); if (q.length > 2) piece([[0, 0], [0.2, 0], [1, 0.8], [1, 1]], q[1], 0.014); }
    else if (t === 'u') { rect(0, 0, 1, 1, q[0]); u = q[0] === 'B' ? 1 : 0.46; i = 1 - u; rect(0, i + u * 0.38, u, i + u * 0.62, 'W', 0.01); rect(u * 0.4, i, u * 0.6, 1, 'W', 0.01); rect(0, i + u * 0.44, u, i + u * 0.56, 'R', 0.018); rect(u * 0.45, i, u * 0.55, 1, 'R', 0.018); }
    if (e[1]) piece([[0.34, 0.5], [0.5, 0.24], [0.66, 0.5], [0.5, 0.76]], e[1], 0.022);
  }
  function row(k, from, to) {
    for (var i = from; i < to; i++) { var a = AT[i], x = a[0], z = a[1]; k.tube([[x, 0.1, z], [x, TOP + 0.12, z]], [0.055, 0.035], 4, 'ufPole'); k.box(x, z, 0.3, 0.3, 0, 0.22, 'marbleP', { plain: true }); k.solid(x, z, 0.08, 0.08, 0, TOP); if (LIST[i]) flag(k, x, z, LIST[i], i); }
  }
  // in stretches, so that each comes in when you are near it
  var N = Math.min(AT.length, LIST.length), PART = 3, m; for (m = 0; m < PART; m++) (function (a, b) {
    var q = AT[(a + b) >> 1]; L.add('unFlags' + m, { x: q[0], z: q[1], near: 190, high: 11, local: true, shell: function () { }, detail: function (k) { row(k, a, b); } });
  })(Math.round(N * m / PART), Math.round(N * (m + 1) / PART));
  RP.UNFlags = { at: AT, list: LIST };
})();
