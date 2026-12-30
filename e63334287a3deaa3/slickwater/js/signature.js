/*
 * What one corner of the city has and the next hasn't (RP.Signature), so that one knows with closed eyes where one stands: somebody playing guitar in Washington Square, a fiddle with two
 * strings and tiles on a stone table in Columbus Park, a cleaver behind a steamed window in Chinatown, sewing machines over West 37th, scales on a piano up a brownstone, lorries over the
 * steel plates of Canal Street, crickets in the trees of the Village at night, the ferry's engine at its slip, dancers and people clapping in Times Square, the machines behind the walls
 * of the Financial District once everybody has gone home, warm air out of a grating.
 *
 * All of it is played and written here, note by note and stroke by stroke, a little every frame until twelve or sixteen seconds are there; nothing is a recording and no tune is anybody's.
 * It goes round while one is near and is thrown away half a minute after. tests/ear.js records the places, tools/sound/ear.py says which two can't be told apart.
 *
 *   RP.Signature.on      false: silence      RP.Signature.now   { name: how loud, 0 to 1 }      RP.Signature.make(name)   a Promise of the buffer (tests)
 */
(function () {
  'use strict';
  var A = RP.Audio, S = RP.Signature = { on: true, now: {} }, R = 22050, made = {}, jobs = [], on = {}, _q = {}, TAU = 6.2832;
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ------------------------------------------------------------------ the instruments. Each writes into d, going round at the end; w: write at this second
  function mix(d, at, y) { var n = d.length, a = Math.floor(at * R), i; for (i = 0; i < y.length; i++) d[(a + i) % n] += y[i]; }
  function string(f, len, amp, dull) {    // a plucked string: noise going round in a loop that dulls a little each time
    var n = Math.floor(len * R), y = new Float32Array(n), p = R / f, m = Math.round(p + 0.5), q = (m - 0.5) / p, N = Math.ceil(n * q) + 2, w = new Float32Array(N), l = 0, i, a; for (i = 0; i < m; i++) { l += (Math.random() * 2 - 1 - l) * (dull || 0.5); w[i] = l; }
    for (i = m; i < N; i++) w[i] = (w[i - m] + w[i - m + 1]) * 0.4988; for (i = 0; i < n; i++) { a = i * q; m = Math.floor(a); a -= m; y[i] = (w[m] * (1 - a) + w[m + 1] * a) * amp * Math.min(1, i / 12, (n - i) / 900); } return y;      // (played back a hair faster or slower: a loop of whole samples is out of tune)
  }
  function key(f, len, amp) {             // a piano, behind a window
    var n = Math.floor(len * R), y = new Float32Array(n), k, i; for (k = 1; k < 6 && f * k < 2600; k++) { var w = TAU * f * k * (1 + 0.0004 * k * k) / R, a = amp * Math.pow(0.42, k - 1), q = (1.6 + k * 1.1) / R; for (i = 0; i < n; i++) y[i] += a * Math.sin(w * i) * Math.exp(-q * i) * Math.min(1, i / 60, (n - i) / 1500); }
    return y;
  }
  function bow(f0, f1, len, amp) {        // two strings and a bow: reedy, slides into its notes, and shakes once it's there
    var n = Math.floor(len * R), y = new Float32Array(n), ph = 0, i, k, f, t, b = [[860, 0, 0], [1900, 0, 0], [3100, 0, 0]], v, o; for (i = 0; i < n; i++) {
      t = i / R; f = f0 + (f1 - f0) * Math.min(1, t / 0.09); f *= 1 + 0.011 * Math.sin(TAU * 5.6 * t) * Math.min(1, Math.max(0, t - 0.12) * 5); ph += f / R; ph -= Math.floor(ph); v = (ph * 2 - 1) + (Math.random() - 0.5) * 0.14; o = v * 0.12;
      for (k = 0; k < 3; k++) { var g = b[k], c = 2 * Math.sin(Math.PI * g[0] / R); g[1] += c * g[2]; var h = v - g[1] - 0.22 * g[2]; g[2] += c * h; o += g[2] * (k ? 0.16 : 0.3); } y[i] = o * amp * Math.min(1, t / 0.07, (n - i) / (0.06 * R)); } return y;
  }
  function knock(f, len, amp, hiss) { var n = Math.floor(len * R * 6), y = new Float32Array(n), i, l = 0; for (i = 0; i < n; i++) { l += (Math.random() * 2 - 1 - l) * 0.55; y[i] = amp * (Math.sin(TAU * f * i / R) * (1 - (hiss || 0)) + l * (hiss || 0)) * Math.exp(-i / (len * R)) * Math.min(1, i / 8); } return y; }
  function air(len, lo, hi, amp, up, down) {   // moving air: noise between two pitches
    var n = Math.floor(len * R), y = new Float32Array(n), a = 1 - Math.exp(-TAU * hi / R), b = 1 - Math.exp(-TAU * lo / R), l = 0, m = 0, i; for (i = 0; i < n; i++) { l += (Math.random() * 2 - 1 - l) * a; m += (l - m) * b; y[i] = (l - m) * amp * Math.min(1, up ? i / (up * R) : 1, down ? (n - i) / (down * R) : 1); } return y;
  }
  function ever(d, lo, hi, amp) { var n = d.length, m = Math.floor(R * 0.4), y = air(n / R + 0.4, lo, hi, amp), i, e; for (i = 0; i < n; i++) { e = Math.min(1, i / m); d[i] += y[i] * Math.sqrt(e) + (i < m ? y[n + i - 1] || 0 : 0) * Math.sqrt(1 - e); } }
  function drone(d, f, amp, beat) { var n = d.length, h = Math.round(f * n / R) * TAU / n, b = Math.round((beat || 0) * n / R) * TAU / n, i; for (i = 0; i < n; i++) d[i] += amp * Math.sin(h * i) * (b ? 0.7 + 0.3 * Math.sin(b * i) : 1); }
  function hz(m) { return 440 * Math.pow(2, (m - 69) / 12); }

  // ------------------------------------------------------------------ the pieces: [seconds, a list of small jobs]
  var PIECE = {
    guitar: [16, function (d, J) {         // eight bars in three-four of picking, thumb and two fingers
      var C = [[38, 57, 62, 66], [47, 54, 62, 66], [43, 55, 59, 67], [45, 57, 61, 64], [42, 57, 62, 69], [47, 59, 62, 66], [40, 55, 59, 67], [45, 55, 61, 64]], O = [0, 2, 1, 3, 2, 1], T = [74, 0, 73, 71, 0, 69, 71, 0, 67, 69, 0, 0, 73, 0, 74, 71, 0, 66, 67, 0, 71, 69, 0, 0], u = 16 / 48;
      C.forEach(function (c, b) { O.forEach(function (o, k) { J.push(function () { mix(d, (b * 6 + k) * u + rnd(0, 0.012), string(hz(c[o]), o ? 1.5 : 2.4, o ? 0.3 : 0.42, 0.38)); }); }); for (var k = 0; k < 3; k++) (function (m, k) { if (m) J.push(function () { mix(d, (b * 6 + k * 2) * u + rnd(0, 0.015), string(hz(m), 1.7, 0.4, 0.6)); }); })(T[b * 3 + k], k); });
    }],
    erhu: [16, function (d, J) {           // five notes to the octave, slow; and a table of players: tiles pushed about and put down
      var N = [[62, 1.5], [64, 0.5], [67, 1], [69, 1.6], [67, 0.4], [64, 1], [62, 0.5], [60, 0.5], [62, 1.6], [0, 0.4], [69, 1], [71, 0.5], [74, 1.5], [71, 0.5], [69, 0.5], [67, 1], [64, 0.5], [67, 1.4], [0, 0.6]], t = 0, was = 62; N.forEach(function (q) { var a = t, f = was; t += q[1]; if (q[0]) { was = q[0]; J.push(function () { mix(d, a, bow(hz(f), hz(q[0]), q[1] + 0.04, 0.42)); }); } });
      J.push(function () { [1.1, 3.9, 4.6, 7.7, 9.6, 12.2, 12.9, 15].forEach(function (a) { mix(d, a, knock(2300 + rnd(-200, 200), 0.006, 0.4, 0.35)); }); for (var i = 0; i < 46; i++) mix(d, 5.4 + i * 0.045 + rnd(0, 0.03), knock(rnd(1900, 3300), 0.004, rnd(0.08, 0.26), 0.35)); });
    }],
    cleaver: [12, function (d, J) {        // a duck in nine strokes, scraped off the board; the next one; something goes into hot fat
      [[0.4, 9, 0.21], [4.2, 6, 0.27], [8.3, 11, 0.17]].forEach(function (b) { J.push(function () { for (var i = 0; i < b[1]; i++) { var a = b[0] + i * b[2] + rnd(-0.012, 0.012), v = rnd(0.7, 1); mix(d, a, knock(148, 0.03, 0.62 * v)); mix(d, a, knock(410, 0.014, 0.4 * v)); mix(d, a, knock(3400, 0.003, 0.34 * v, 0.6)); } mix(d, b[0] + b[1] * b[2] + 0.2, air(0.32, 1800, 5200, 0.3, 0.08, 0.2)); }); }); J.push(function () { mix(d, 6.4, air(1.7, 2200, 8000, 0.26, 0.03, 1.3)); mix(d, 10.9, air(0.9, 2200, 8000, 0.14, 0.03, 0.7)); });
    }],
    sewing: [14, function (d, J) {         // two machines by an open window, seam after seam, and the steam of a press
      function seam(at, len, v, low) { J.push(function () { var t = 0, f; while (t < len) { f = v * Math.min(1, 0.35 + t * 3, 0.4 + (len - t) * 4); mix(d, at + t, knock(low, 0.009, 0.42)); mix(d, at + t + 0.4 / f, knock(low * 4.6, 0.0035, 0.3, 0.45)); t += 1 / f; } }); J.push(function () { var n = Math.floor(len * R), y = new Float32Array(n), p = 0, i; for (i = 0; i < n; i++) { p += v * 9.3 * Math.min(1, 0.4 + i / R * 2.5, 0.4 + (n - i) / R * 3) / R; y[i] = (p % 1 - 0.5) * 0.11 * Math.min(1, i / 900, (n - i) / 900); } mix(d, at, y); }); }
      seam(0.2, 1.9, 17, 210); seam(2.6, 0.7, 13, 210); seam(3.7, 2.6, 18, 210); seam(7.6, 1.2, 16, 210); seam(9.4, 2.9, 18, 210); seam(1.3, 2.2, 14, 270); seam(5.2, 3.1, 15, 270); seam(11.2, 1.6, 14, 270); J.push(function () { mix(d, 6.9, air(1.1, 2500, 9000, 0.34, 0.02, 0.8)); mix(d, 13, air(0.6, 2500, 9000, 0.26, 0.02, 0.5)); });
    }],
    piano: [16, function (d, J) {          // somebody practises: the scale, the bar that won't go right, once more, and a bit of the piece
      var t = 0.2, L = []; function n(m, l) { if (m) L.push([m, t, l]); t += l; } [60, 62, 64, 65, 67, 69, 71, 72].forEach(function (m) { n(m, 0.24); }); n(0, 0.24); [72, 71, 69, 67, 66].forEach(function (m) { n(m, 0.26); }); n(0, 0.6); [69, 67, 65, 64, 62, 60].forEach(function (m) { n(m, 0.3); }); n(0, 0.8);
      [[76, 0.4], [74, 0.4], [72, 0.8], [67, 0.4], [69, 0.4], [71, 0.8], [69, 0.4], [71, 0.4], [72, 0.6], [0, 0.2], [72, 0.3], [71, 0.3], [69, 1]].forEach(function (q) { n(q[0], q[1]); }); [[48, 8], [55, 8.8], [47, 9.6], [55, 10.4], [45, 11.2], [52, 12]].forEach(function (q) { L.push([q[0], q[1] + 0.1, 0.8]); }); L.forEach(function (q) { J.push(function () { mix(d, q[1] + rnd(0, 0.02), key(hz(q[0]), Math.max(0.9, q[2] * 1.7), 0.36)); }); });
    }],
    plates: [14, function (d, J) {         // a steel plate over a trench: axle by axle, a lorry's four and a car's two
      [[0.6, [0, 0.26, 0.98, 1.1], 1], [4.1, [0, 0.21], 0.6], [7.2, [0, 0.19], 0.55], [8.6, [0, 0.24, 0.34], 0.85], [12, [0, 0.2], 0.6]].forEach(function (q) { J.push(function () { q[1].forEach(function (a) { var v = q[2] * rnd(0.8, 1), t = q[0] + a; mix(d, t, knock(61, 0.085, 0.7 * v)); mix(d, t, knock(233, 0.05, 0.3 * v)); mix(d, t, knock(587, 0.035, 0.2 * v)); mix(d, t + 0.05, knock(1330, 0.016, 0.16 * v, 0.3)); mix(d, t + 0.052, knock(205, 0.05, 0.22 * v)); }); }); });
    }],
    crickets: [12, function (d, J) {       // tree crickets: one near, some that answer; and a katydid's three strokes
      function trill(at, len, f, amp, rate) { J.push(function () { var n = Math.floor(len * R), y = new Float32Array(n), i, p; for (i = 0; i < n; i++) { p = i / R * rate % 1; y[i] = p < 0.55 ? amp * Math.sin(Math.PI * p / 0.55) * Math.sin(TAU * f * i / R) * Math.min(1, i / 1800, (n - i) / 1800) : 0; } mix(d, at, y); }); }
      for (var i = 0; i < 20; i++) trill(i * 0.6 + 0.02, 0.32, 2950, 0.3, 42); for (i = 0; i < 16; i++) trill(i * 0.75 + 0.3, 0.4, 3240, 0.13, 47); trill(2, 5, 3580, 0.07, 58); [1.2, 3.4, 5.5, 7.9, 10.1].forEach(function (a) { J.push(function () { for (var k = 0; k < 3; k++) mix(d, a + k * 0.21, air(0.11, 4200, 7600, 0.42, 0.03, 0.05)); }); });
    }],
    meadow: [14, function (d, J) {         // the High Line's grasses on a warm day: a cicada that swells and runs down, grasshoppers, dry stalks that rub
      J.push(function () { var n = 6 * R, y = new Float32Array(n), i, p, u; for (i = 0; i < n; i++) { u = i / n; p = i / R * (118 - 40 * Math.max(0, u - 0.75) * 4) % 1; y[i] = Math.pow(Math.max(0, Math.sin(Math.PI * p)), 3) * (Math.sin(TAU * 5150 * i / R) + 0.5 * Math.sin(TAU * 6230 * i / R)) * 0.2 * Math.min(1, u * 2.2, (1 - u) * 5); } mix(d, 1.5, y); });
      [0.2, 0.9, 8.2, 8.9, 9.6, 11.4, 12.2].forEach(function (a) { J.push(function () { for (var k = 0; k < 9; k++) mix(d, a + k * 0.052, air(0.03, 5200, 9500, 0.3 * (0.5 + k / 18), 0.008, 0.014)); }); }); J.push(function () { ever(d, 2600, 7600, 0.14); [3, 7.4, 10.6].forEach(function (a) { mix(d, a, air(2.2, 2200, 7000, 0.3, 1, 1.1)); }); });
    }],
    ferry: [14, function (d, J) {          // big diesels idling, water thrown up against the piles, the chain of the ramp, wood that creaks
      J.push(function () { drone(d, 31, 0.3, 0.5); drone(d, 62, 0.24, 6.2); drone(d, 93, 0.14, 6.2); drone(d, 187, 0.05, 6.2); }); J.push(function () { ever(d, 220, 1300, 0.62); }); J.push(function () { mix(d, 2, air(3.2, 500, 4200, 0.5, 1.2, 1.6)); mix(d, 8.4, air(3.8, 500, 4200, 0.45, 1.5, 2)); }); J.push(function () { for (var i = 0; i < 17; i++) mix(d, 5.6 + i * 0.12 + rnd(0, 0.03), knock(rnd(620, 1100), 0.018, rnd(0.1, 0.24), 0.3)); });
      J.push(function () { [0.7, 12.4].forEach(function (a) { var n = Math.floor(0.7 * R), y = new Float32Array(n), p = 0, i; for (i = 0; i < n; i++) { p += (150 + 60 * Math.sin(i / n * 3.1)) / R; y[i] = Math.pow(p % 1, 6) * 0.3 * Math.sin(Math.PI * i / n); } mix(d, a, y); }); });
    }],
    crew: [16, function (d, J) {           // a box on the pavement with a beat of ours, and a ring of people who clap along
      var u = 16 / 128, K = [0, 3, 6, 10], i; for (i = 0; i < 128; i++) (function (i) { var b = i % 16; J.push(function () {
        if (K.indexOf(b) >= 0 || b === 9 && i % 32 > 16) mix(d, i * u, knock(54, 0.07, 0.5)); if (b === 4 || b === 12) { mix(d, i * u, knock(190, 0.03, 0.34, 0.6)); for (var k = 0; k < 7; k++) mix(d, i * u + rnd(-0.03, 0.045), knock(rnd(900, 1700), 0.009, rnd(0.12, 0.26), 0.75)); } if (i % 2 === 0) mix(d, i * u, air(0.05, 5000, 10000, 0.24, 0, 0.04));
        if (b % 4 === 2) mix(d, i * u, string(hz([38, 38, 41, 43][(i >> 4) % 4]), 0.3, 0.5, 0.2)); }); })(i); [7.3, 15].forEach(function (a) { J.push(function () { for (var k = 0; k < 5; k++) mix(d, a + rnd(0, 0.15), cheer(rnd(280, 520))); }); });
    }],
    plant: [12, function (d, J) {          // fans and pumps behind a grille, two that don't run quite alike
      J.push(function () { drone(d, 58.3, 0.34, 0.75); drone(d, 116.7, 0.2, 0.75); drone(d, 175, 0.08, 1.5); drone(d, 349, 0.045, 0.75); }); J.push(function () { ever(d, 120, 760, 0.8); }); J.push(function () { [3.1, 9].forEach(function (a) { mix(d, a, knock(330, 0.03, 0.14, 0.2)); }); });
    }],
    shore: [16, function (d, J) {          // the river against the piles: a slap, the water that runs off, a gulp under the planks, a rope that takes the strain
      [0.3, 2.1, 3.4, 5.6, 7.2, 8.3, 10.6, 12.1, 14.2].forEach(function (a, i) { var v = [1, 0.5, 0.8, 1, 0.45, 0.7, 1, 0.6, 0.85][i]; J.push(function () { mix(d, a, knock(118 + i % 3 * 17, 0.05, 0.6 * v)); mix(d, a, air(0.5, 300, 2600, 1.1 * v, 0.01, 0.42)); mix(d, a + 0.28, air(1.1, 900, 5200, 0.5 * v, 0.25, 0.8)); for (var k = 0; k < 5; k++) mix(d, a + 0.35 + k * 0.09 + rnd(0, 0.05), glug(rnd(260, 480), 0.32 * v)); }); });
      J.push(function () { [4.5, 11.3].forEach(function (a) { var n = Math.floor(0.9 * R), y = new Float32Array(n), p = 0, i; for (i = 0; i < n; i++) { p += (92 + 34 * Math.sin(3.1 * i / n)) / R; y[i] = Math.pow(p % 1, 8) * 0.34 * Math.sin(Math.PI * i / n); } mix(d, a, y); }); });
    }],
    deck: [16, function (d, J) {           // a bridge over your head: tyres that sing on its deck, one car after another, and each of them twice over a joint
      J.push(function () { ever(d, 70, 260, 0.6); }); var L = [0.4, 1.7, 2.6, 4.4, 5.3, 7.1, 8, 9.2, 10.9, 12.3, 13.1, 14.8]; L.forEach(function (a, i) { J.push(function () {
        var n = Math.floor(2.2 * R), y = air(2.2, 240, 760, 0.8, 0.9, 1.2), f = 205 + i * 37 % 90, p = 0, k, e; for (k = 0; k < Math.min(n, y.length); k++) { e = Math.sin(Math.PI * k / n); p += f * (1.03 - 0.06 * k / n) / R; y[k] += 0.2 * e * e * (Math.sin(TAU * p) + 0.5 * Math.sin(TAU * p * 2.01)) * (0.75 + 0.25 * Math.sin(TAU * 23 * k / R)); }
        mix(d, a, y); mix(d, a + 1, knock(92, 0.05, 0.5)); mix(d, a + 1.13 + i % 3 * 0.03, knock(104, 0.05, 0.42)); }); });
    }],
    viaduct: [18, function (d, J) {        // the FDR Drive over South Street: concrete does not sing. A car is a rush of air over your head and two thumps at the joint, and the girders hum with it
      J.push(function () { ever(d, 50, 190, 0.7); }); J.push(function () { ever(d, 300, 1100, 0.12); }); [0.3, 1.2, 2.9, 3.6, 5.2, 6.1, 6.7, 8.5, 9.9, 10.6, 12.2, 13.4, 14.1, 15.7, 16.6].forEach(function (a, i) { J.push(function () {
        var heavy = i % 5 === 3, v = 0.6 + 0.4 * Math.abs(Math.sin(i * 1.9)), t = a + 0.55; mix(d, a, air(1.4, 260, 1500, 0.55 * v, 0.6, 0.75)); [0, 0.11 + i % 4 * 0.012].concat(heavy ? [0.42, 0.53] : []).forEach(function (o) { mix(d, t + o, knock(heavy ? 58 : 74, 0.075, (heavy ? 1 : 0.75) * v)); mix(d, t + o, knock(176, 0.03, 0.28 * v, 0.4)); }); if (heavy) mix(d, a, air(2, 60, 240, 0.9, 0.7, 1)); }); });
    }],
    cart: [14, function (d, J) {           // a food cart: the little generator under the counter, onions in fat on a steel plate, the scraper, tongs, a lid
      J.push(function () { drone(d, 57, 0.2, 3.1); drone(d, 114, 0.15, 3.1); drone(d, 228, 0.05, 6.2); ever(d, 90, 420, 0.3); }); J.push(function () { ever(d, 3200, 9000, 0.3); });
      for (var k = 0; k < 14; k++) (function (k) { J.push(function () { for (var i = 0; i < 26; i++) mix(d, k + rnd(0, 1), air(rnd(0.004, 0.02), 2600, 9800, rnd(0.15, 0.7), 0.001, 0.004)); }); })(k); [2.4, 3.1, 8.8, 9.4, 10].forEach(function (a) { J.push(function () { mix(d, a, air(0.3, 1700, 5200, 0.42, 0.05, 0.12)); mix(d, a + 0.3, bar(1150, 0.05, 0.16)); }); });
      J.push(function () { [5.2, 5.38, 12.1].forEach(function (a) { mix(d, a, bar(2350, 0.04, 0.22)); }); mix(d, 11.2, bar(690, 0.2, 0.3)); });
    }],
    clapping: [6.5, function (d, J) {      // twenty-six pairs of hands, no two alike: they start one after another, and the last ones stop alone
      for (var k = 0; k < 26; k++) (function (k) { J.push(function () { var t = 0.05 + rnd(0, 0.55), end = rnd(3.4, 6), f = rnd(620, 1500), gap = rnd(0.19, 0.29), v = rnd(0.4, 1), hollow = rnd(0.35, 0.7); while (t < end) { mix(d, t, knock(f * rnd(0.94, 1.06), 0.0055, 0.5 * v * Math.min(1, (end - t) / 0.8 + 0.25), hollow)); t += gap * rnd(0.9, 1.12); } }); })(k);
    }],
    curtain: [3.4, function (d, J) {       // velvet on its way up: cloth that drags over boards, rings on a rail, and somebody at a wheel
      J.push(function () { mix(d, 0.05, air(3.1, 180, 1500, 0.8, 0.5, 1.1)); mix(d, 0.2, air(2.6, 2200, 5600, 0.16, 0.6, 1)); }); J.push(function () { for (var i = 0; i < 24; i++) mix(d, 0.2 + i * 0.105 + rnd(0, 0.02), knock(rnd(330, 420), 0.007, 0.13, 0.3)); mix(d, 2.95, knock(82, 0.06, 0.5)); });
    }],
    whisper: [4.6, function (d, J) {       // no words, only the breath of them: fourteen syllables in three groups
      [0.1, 0.32, 0.5, 0.68, 0.95, 1.5, 1.66, 1.86, 2.02, 2.24, 2.8, 3.02, 3.26, 3.5].forEach(function (a, i) { J.push(function () { var b = [[500, 1500], [1100, 2600], [1900, 3300]][i * 5 % 3]; mix(d, a, air(0.17, b[0], b[1], 0.8, 0.035, 0.09)); if (i % 3 === 1) mix(d, a + 0.12, air(0.1, 4200, 8800, 0.5, 0.03, 0.05)); }); });
    }],
    court: [18, function (d, J) {          // the Cage at West 4th: a ball on asphalt, soles that squeak, the board, a net of chain, and somebody who wants it passed
      function dribble(a, n, gap) { for (var i = 0; i < n; i++) (function (t) { J.push(function () { mix(d, t, knock(112, 0.045, 0.75)); mix(d, t, air(0.06, 700, 3800, 0.45, 0.002, 0.05)); mix(d, t + 0.004, knock(390, 0.02, 0.2)); }); })(a + i * gap + rnd(-0.015, 0.015)); }
      function chain(a) { J.push(function () { for (var i = 0; i < 16; i++) mix(d, a + i * 0.03 + rnd(0, 0.02), bar(rnd(2600, 5200), 0.05, 0.13 * (1 - i / 20))); }); }
      dribble(0.2, 7, 0.42); dribble(4.6, 5, 0.33); dribble(8.1, 8, 0.45); dribble(13.4, 4, 0.3); dribble(15.6, 4, 0.44); [3.2, 6.5, 12.1, 14.8].forEach(function (a, i) { J.push(function () { mix(d, a, knock(165, 0.09, 0.8)); mix(d, a, bar(610, 0.12, 0.2)); }); if (i % 2) chain(a + 0.35); });
      [2.9, 5.9, 6.2, 11.7, 14.5].forEach(function (a, i) { J.push(function () { squeal(d, a, 0.13, 2100 + i * 170, 0.2); }); }); [3.9, 7.1, 12.8, 15.1].forEach(function (a, i) { J.push(function () { mix(d, a, cheer([290, 360, 250, 410][i])); }); });
    }],
    pipes: [20, function (d, J) {          // steam comes up into cold iron: a knock somewhere down in the house, then faster and nearer, and the valve sighs
      var T = [0.8, 2.9, 3.5, 6.2, 6.7, 7.1, 7.4, 7.65, 7.88, 8.1, 11.9, 14.6, 15.2, 15.6]; T.forEach(function (a, i) { J.push(function () { var v = 0.35 + 0.65 * Math.abs(Math.sin(i * 2.3)); mix(d, a, bar(430, 0.2, 0.7 * v)); mix(d, a, knock(150, 0.05, 0.5 * v)); }); });
      J.push(function () { mix(d, 9, air(2.6, 2600, 7000, 0.16, 0.5, 1.6)); mix(d, 16.4, air(1.8, 2600, 7000, 0.12, 0.4, 1.1)); });
    }],
    arena: [16, function (d, J) {          // eighteen thousand people behind concrete: a surge, a roar, clapping in time, and an organ that eggs them on (a tune of ours)
      J.push(function () { var y = air(16, 170, 900, 1.5), i, t; for (i = 0; i < y.length; i++) { t = i / R; y[i] *= 0.42 + 0.14 * Math.sin(TAU * t / 8) + 1.1 * Math.exp(-Math.pow((t - 9.4) / 1.1, 2)); } mix(d, 0, y); }); J.push(function () { for (var k = 0; k < 16; k++) mix(d, 8.5 + rnd(0, 1.6), cheer(rnd(250, 560))); });
      [55, 59, 62, 64, 62, 59, 55, 62, 67].forEach(function (m, i) { J.push(function () { var n = Math.floor((i === 8 ? 0.9 : 0.24) * R), y = new Float32Array(n), k, j; [1, 2, 3, 4].forEach(function (k) { for (j = 0; j < n; j++) y[j] += 0.2 / k * Math.sin(TAU * hz(m) * k * j / R) * Math.min(1, j / 200, (n - j) / 400); }); mix(d, 2.2 + i * 0.3, y); }); });
      J.push(function () { for (var i = 0; i < 9; i++) for (var k = 0; k < 12; k++) mix(d, 5.2 + i * 0.3 + rnd(-0.03, 0.03), knock(rnd(500, 900), 0.016, 0.12, 0.7)); });
    }],
    draught: [14, function (d, J) { J.push(function () { ever(d, 160, 1100, 0.55); }); J.push(function () { var y = air(14, 60, 2400, 0.9), n = Math.floor(R / 98), i, m = d.length; for (i = n; i < y.length; i++) y[i] = y[i] * 0.16 + y[i - n] * 0.955; for (i = 0; i < y.length; i++) y[i] *= 0.3 * Math.sin(Math.PI * i / m); mix(d, 0, y); }); J.push(function () { squeal(d, 4.4, 1.9, 2350, 0.16); squeal(d, 10.3, 1.2, 2790, 0.1); });
      J.push(function () { for (var i = 0; i < 6; i++) { mix(d, 5.1 + i * 0.62, knock(88, 0.05, 0.3)); mix(d, 5.27 + i * 0.62, knock(96, 0.05, 0.24)); } }); J.push(function () { drone(d, 47, 0.16, 0.3); [2.2, 6.1, 7.4].forEach(function (a) { mix(d, a, knock(1450, 0.02, 0.12)); }); }); }]      // (warm air out of a pipe as long as a street; wheels in a bend far down, a joint in the rails, a drip)
  };
  function bar(f, len, amp) { var n = Math.floor(len * 6 * R), y = new Float32Array(n), M = [1, 2.76, 5.4], i, k; for (k = 0; k < 3; k++) if (f * M[k] < R * 0.45) for (i = 0; i < n; i++) y[i] += amp / (k + 1) * Math.sin(TAU * f * M[k] * i / R) * Math.exp(-i / R / len * (1 + k * 0.8)) * Math.min(1, i / 12); return y; }      // (iron that is struck)
  function glug(f, amp) { var n = Math.floor(0.09 * R), y = new Float32Array(n), p = 0, i; for (i = 0; i < n; i++) { p += f * (1 + 1.3 * i / n) / R; y[i] = amp * Math.sin(TAU * p) * Math.sin(Math.PI * i / n); } return y; }
  function squeal(d, at, len, f, amp) { var n = Math.floor(len * R), y = new Float32Array(n), p = 0, i, e; for (i = 0; i < n; i++) { e = Math.sin(Math.PI * i / n); p += f * (1 + 0.02 * e + 0.004 * Math.sin(TAU * 11 * i / R)) / R; y[i] = amp * e * e * (Math.sin(TAU * p) + 0.4 * Math.sin(TAU * p * 1.503)); } mix(d, at, y); }
  function cheer(f) { var n = Math.floor(rnd(0.5, 0.9) * R), y = new Float32Array(n), p = 0, i, a = 0, b = 0, c; for (i = 0; i < n; i++) { p += f * (1 + 0.35 * Math.sin(Math.PI * i / n)) / R; c = (p % 1 - 0.5) + (Math.random() - 0.5) * 0.5; a += (c - a) * 0.3; b += (a - b) * 0.09; y[i] = (a - b) * 0.24 * Math.sin(Math.PI * i / n); } return y; }

  function build(name) {
    var q = made[name]; if (q) return q; var P = PIECE[name], b = A.ctx.createBuffer(1, Math.floor(P[0] * R), R), J = [], d = b.getChannelData(0); P[1](d, J); q = made[name] = { b: b, left: J.length + 1, idle: 0 };
    J.push(function () { var m = 0, i; for (i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); m = m > 0 ? 0.8 / m : 1; for (i = 0; i < d.length; i++) d[i] *= m; }); J.forEach(function (f) { jobs.push([q, f]); }); return q;
  }
  function work(ms) { var t = performance.now(), j; while (jobs.length && performance.now() - t < ms) { j = jobs.shift(); j[1](); j[0].left--; } }
  S.make = function (name) { var q = build(name); work(1e9); return Promise.resolve(q.b); }; S.names = Object.keys(PIECE); S.tone = function (k, f) { return ({ string: string, key: key, bow: function (f, l, a) { return bow(f, f, l, a); } })[k](f, 1.2, 0.4); };

  // ------------------------------------------------------------------ where: [how far it carries, loudness, ref m, how dull (Hz; behind a window or a wall)]
  var HOW = { guitar: [70, 0.62, 6, 9000], erhu: [120, 0.6, 9, 9000], cleaver: [36, 0.5, 5, 5200], sewing: [48, 0.85, 8, 5600], piano: [48, 0.8, 8, 2400], plates: [80, 0.85, 8, 9000], crickets: [40, 0.23, 8, 9000], ferry: [240, 1, 26, 9000], crew: [120, 0.62, 10, 9000], plant: [45, 0.55, 7, 1500], draught: [11, 0.26, 2.5, 9000], deck: [75, 0.8, 13, 1500], viaduct: [48, 0.62, 8, 2600], cart: [24, 0.42, 2.6, 9000], court: [110, 0.7, 9, 9000], pipes: [22, 0.3, 4, 5200], shore: [60, 0.4, 9, 9000], arena: [95, 0.7, 16, 780], meadow: [40, 0.3, 8, 11000] };
  var want = {}; function put(name, x, y, z, v, alone) {      // alone: nobody is drawn there, so it is never heard from close by, only from round the corner
    var d = Math.hypot(x - S.x, z - S.z), H = HOW[name], g = v * Math.min(1, (H[0] - d) / (H[0] * 0.35)); if (alone) g *= Math.max(0, Math.min(1, (d - alone) / 6)); if (g > 0.02 && !(want[name] && want[name].v > g)) want[name] = { x: x, y: y, z: z, v: Math.min(1, g) };
  }
  // the nearest of the houses it comes from, one every so many metres of a street, on one side and then the other: the same ones every time
  function house(name, x, z, h, gap, v) { if (v < 0.03) return; var L = RP.Roads && RP.Roads.near ? RP.Roads.near(x, z, HOW[name][0] + 8) : [], i, e, k, s; for (i = 0; i < L.length; i++) { e = L[i].e; if (e.deck || e.L < 30) continue; for (s = Math.min(gap, e.L) * (0.3 + e.i * 13 % 5 * 0.1), k = e.i; s < e.L - 6; s += gap, k++) { RP.Roads.at(e, s, (k % 2 ? 1 : -1) * ((e.wr || 4) + 5), _q); if (Math.abs(_q.x - x) < 60 && Math.abs(_q.z - z) < 60) put(name, _q.x, h, _q.z, v); } } }
  function plates(x, z, v) { var L = RP.Roads && RP.Roads.near ? RP.Roads.near(x, z, 90) : [], i, e; for (i = 0; i < L.length; i++) { e = L[i].e; if (!/^(Canal|West Houston|Delancey) St/.test(e.name || '') || e.deck || e.i % 2) continue; RP.Roads.at(e, e.L * 0.5, 0, _q); put('plates', _q.x, 0, _q.z, v); } }
  function span(h, a, b) { var l = (h - a + 24) % 24, w = (b - a + 24) % 24; return l < w ? Math.min(1, l * 3 + 0.05, (w - l) * 3) : 0; }
  S.look = function (x, y, z, f) {
    want = {}; S.x = x; S.z = z; if (!S.on || f.room === 'tunnel' || f.solemn > 0.5) return want; var h = f.h, dry = f.rain < 0.15 ? 1 : 0, air_ = f.air, low = y < 30, V = f.zone, g;
    if (f.room) { var H = RP.Rooms && RP.Rooms.here; if (H && /^(brownstone|parkflat|clock|loan|precinct)$/.test(H.id)) { put('pipes', H.x + 2, 0.4 + (H.fl || 0), H.z, Math.max(span(h, 5, 9.5), 0.7 * span(h, 21.5, 0.5))); if (want.pipes) want.pipes.near = true; } }
    if (dry) { put('court', 301, 1, 3231, span(h, 10, 22.8) * (h > 15 || f.rest ? 1 : 0.6), 13); put('guitar', 577, 0.8, 3099, span(h, 11, 22.5), 9); put('erhu', 1203, 0.9, 4675, span(h, 9, 19.5), 11); if (!(RP.PlaceSound && RP.PlaceSound.drummer && RP.PlaceSound.drummer.on)) put('crew', 23, 0.6, -52, span(h, 11, 23.8), 11); }
    var gx = x + 185.3, gz = z - 1041.05, gd = Math.hypot(gx, gz) || 1; if (gd < 170 && RP.CitySound.game && RP.CitySound.game()) put('arena', -185.3 + gx / gd * 65, 3, 1041.05 + gz / gd * 65, span(h, 19.3, 22.3));      // (through the wall nearest to you)
    if (f.water > 0.5 && low) { var N = RP.Sea && RP.Sea.land, q, m, u; for (m = 8; N && m < 60; m += 8) { for (q = 0, u = -1; q < 12 && u < 0; q++) if (!N(x + Math.cos(q * 0.524) * m, z + Math.sin(q * 0.524) * m)) u = q * 0.524; if (u >= 0) { put('shore', x + Math.cos(u) * m, 0, z + Math.sin(u) * m, 1); break; } } }
    var K = RP.Outings && RP.Outings.CARTS, m2; for (m2 = 0; low && K && m2 < K.length; m2++) if (K[m2].a) put('cart', K[m2].a.x, 1, K[m2].a.z, 1);      // (the open ones that are drawn: js/outings.js)
    put('ferry', 1016, 1, 6668, h > 1 && h < 5 ? 0.35 : 1); if (!low) return want;
    var N2 = RP.Roads && RP.Roads.near ? RP.Roads.near(x, z, 70) : [], j; for (j = 0; j < N2.length; j++) { g = N2[j].e.deck; if (!g || !/^(brooklyn|manhattan|williamsburg|queensboro|viaduct)$/.test(g.style)) continue; RP.Roads.at(N2[j].e, N2[j].s, 0, _q); if (_q.y - y > 2.5) { put(g.style === 'viaduct' ? 'viaduct' : 'deck', _q.x, _q.y, _q.z, g.style === 'viaduct' ? 0.5 + 0.5 * Math.min(1, f.cars) : 0.3 + 0.7 * Math.min(1, f.cars)); break; } }
    if (air_ === 'china') house('cleaver', x, z, 1.4, 58, span(h, 8, 21.5) * (f.canal ? 0.3 : 1)); if (V === 'Garment District') house('sewing', x, z, 9, 62, span(h, 7.5, 18.5) * (f.rest ? 0.25 : 1));
    if ((air_ === 'uptown' || V === 'West Village' || V === 'Greenwich Village') && !f.inPark) house('piano', x, z, 6.5, air_ === 'uptown' ? 84 : 120, span(h, 9.5, 20.7)); if (f.cars > 0.12) plates(x, z, Math.min(1, 0.35 + f.cars));
    if (air_ === 'bankers' && !(f.water > 0.3)) house('plant', x, z, 2.5, 70, Math.max(span(h, 19, 7.5), f.rest ? 0.4 : 0)); if (f.trees > 0.2 && dry) put('crickets', x + 5, 6, z + 3, span(h, 20.6, 5.1) * Math.min(1, f.trees * 1.5) * (1 - Math.min(1, f.cars) * 0.55));
    if (dry && (f.deck || f.inPark > 0.5)) put('meadow', x - 4, y - 0.9, z + 4, span(h, 8.5, 20) * (f.deck ? 1 : 0.4) * (1 - Math.min(1, f.cars) * 0.3));
    g = RP.CitySound.grating && RP.CitySound.grating(x, z, 12); if (g) put('draught', g.x, 0, g.z, 1); return want;
  };
  S.tick = function (x, y, z, dt) {
    var f = RP.CitySound.last, k, q, l, v, n, W, c = A.ctx, t; if (!f) return; W = S.look(x, y, z, f); t = c.currentTime; var out = f.room ? 0.22 : f.car ? 0.5 : 1, L = Object.keys(W).sort(function (a, b) { return W[b].v - W[a].v; }); L.forEach(function (k, i) { if (i > 2) delete W[k]; });
    S.now = {}; for (k in W) { q = build(k); q.idle = 0; if (q.left) continue; l = on[k] || (on[k] = loop(q.b, HOW[k])); v = W[k].v * HOW[k][1] * (W[k].near ? 1 : out); S.now[k] = +v.toFixed(3); l.g.gain.setTargetAtTime(v, t, 0.5); l.f.frequency.setTargetAtTime((f.room || f.car) && !W[k].near ? Math.min(900, HOW[k][3]) : HOW[k][3], t, 0.3); if (Math.hypot(l.x - W[k].x, l.z - W[k].z) > 0.5) { if (l.x !== 1e9 && k !== 'crickets' && k !== 'meadow' && k !== 'arena' && k !== 'shore' && k !== 'deck' && k !== 'viaduct') l.g.gain.setValueAtTime(0, t); l.x = W[k].x; l.z = W[k].z; pos(l.p, W[k], k === 'crickets' || k === 'meadow' || k === 'arena' || k === 'shore' || k === 'deck' || k === 'viaduct' ? 0.6 : 0.01); } }
    for (k in on) if (!W[k]) { l = on[k]; l.g.gain.setTargetAtTime(0, t, 0.5); if ((l.out = (l.out || 0) + dt) > 3) { stop(l); delete on[k]; } } else on[k].out = 0; for (k in made) if (!W[k] && !on[k] && !made[k].left && (made[k].idle += dt) > 30) delete made[k];
  };
  function pos(p, q, s) { var t = A.ctx.currentTime; if (p.positionX) { p.positionX.setTargetAtTime(q.x, t, s); p.positionY.setTargetAtTime(q.y, t, s); p.positionZ.setTargetAtTime(q.z, t, s); } else p.setPosition(q.x, q.y, q.z); }
  function loop(b, H) { var c = A.ctx, s = c.createBufferSource(), g = c.createGain(), f = c.createBiquadFilter(), p = c.createPanner(); s.buffer = b; s.loop = true; g.gain.value = 0; f.type = 'lowpass'; f.frequency.value = H[3]; p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = H[2]; p.rolloffFactor = 1.1; s.connect(f); f.connect(g); g.connect(p); p.connect(A.bus.amb); s.start(0, Math.random() * b.duration); return { s: s, g: g, f: f, p: p, x: 1e9, z: 0 }; }
  function stop(l) { try { l.s.stop(); } catch (e) {} l.p.disconnect(); }
  // one that is heard once and not round and round: made ready ahead, then played from one spot. false: not ready yet
  S.ready = function (name) { var q = build(name); q.idle = 0; return !q.left; };
  S.once = function (name, at, v, o) {
    if (!A.ok || !S.ready(name)) return false; o = o || {}; var c = A.ctx, s = c.createBufferSource(), g = c.createGain(), p = c.createPanner(), e = o.rev && A.echo && A.echo(), w; s.buffer = made[name].b; s.playbackRate.value = rnd(0.96, 1.04); g.gain.value = v; p.panningModel = 'equalpower'; p.distanceModel = 'inverse'; p.refDistance = o.ref || 4; p.rolloffFactor = 1;
    if (p.positionX) { p.positionX.value = at.x; p.positionY.value = at.y; p.positionZ.value = at.z; } else p.setPosition(at.x, at.y, at.z); s.connect(g); g.connect(p); p.connect(A.bus.amb); if (e) { w = c.createGain(); w.gain.value = o.rev; g.connect(w); w.connect(e); } s.onended = function () { g.disconnect(); p.disconnect(); if (w) w.disconnect(); }; s.start(); return true;
  };
  S.stop = function () { for (var k in on) stop(on[k]); on = {}; S.now = {}; }; S.playing = function () { return Object.keys(on); };
  RP.sys.add('signature', { order: 92.7, clear: function () { S.stop(); }, frame: function (dt, sdt, live) { if (!live || !A.ok || !A.ready) return; if (jobs.length) work(2.5); S.acc = (S.acc || 0) + dt; if (S.acc < 0.33) return; var d = S.acc, c = RP.R.camera.position; S.acc = 0; S.tick(c.x, c.y, c.z, d); } });
})();
