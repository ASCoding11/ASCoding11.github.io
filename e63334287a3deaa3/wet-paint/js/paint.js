/*
 * Wet Paint: the easel (WP.easel). You paint your own fakes. A sketch gives you the picture's shapes in pencil and its few
 * main colours, already mixed. Pick a colour and tap a shape to fill it with that, or drag to paint by hand; how like the real thing it is decides how
 * long it will fool anybody.
 *
 *   var c = WP.easel.copy(id, most) a blank canvas with the sketch of that picture on it (ART.WORKS id), in at most so many colours (6):
 *                                  { id, canvas, ref, cols, target, paint, like, holds, flaw, done }
 *   WP.easel.look(c, w, h)         that copy as it looks now, as a new canvas of that size: paint, and what shows through it
 *   WP.easel.open(copies, o)       put them on the easel, the first one up; o.close(finished) is called when it is folded away; o.level: which row of HELP
 *                                  o.poor: guards notice an unfinished copy less like than this (0 to 1), and the easel says so
 *                                  o.mix: { n, step }: that many of its pots have to be mixed first (see MIXING); left out: none
 *   WP.easel.mix(c, k, i)          pot k of that copy is mixed: the i-th of the shades in c.mix[k].opts
 *   WP.easel.shut()                fold it away now (somebody has you by the collar)
 *   WP.easel.on                    is it open?
 *   WP.easel.pack(c)               what was painted, as a short string (an online round sends it to the others: 0.3 to 4 kB)
 *   WP.easel.unpack(id, s)         a copy of that picture painted like that
 *   WP.easel.flaw(c.flaw)          that in words: "The sky is the wrong colour."
 *   WP.easel.auto(c, share, slop)  tests, and the computer's thieves: paint that share of it, with that share of mistakes
 *
 * THE SKETCH. The picture is cut down to at most six colours (a k-means over a small copy of it, always the same for the same
 * picture) and every pixel is given to the nearest: that is `target`, and its borders are the pencil lines.
 * LIKENESS (0 to 1): the share of the target covered in the right colour. A small shape counts for more than its size (by
 * the square root), so filling in the background alone is not enough.
 * COLOURS are compared by how light they are first and by hue second (apart()), so two shades that look alike to somebody who is
 * colour-blind are close here too. Within NEAR of the right one counts as right; past FAR is clearly wrong: it counts for
 * nothing, costs a little more (WRONG), and once a whole shape is that wrong the copy has a `flaw`, the part of the picture somebody
 * could name ("The sky": js/parts.js): the painter is told, and a guard who looks closely can tell (js/heist.js). Every pot has its colour's name on it.
 * Wherever the right colour is down, the finer lines of the original come up in it (`fine`), so a careful copy looks careful.
 * Every colour has to be there, too: one only counts as there once a third of its shapes (THERE) are filled, and the likeness is cut down
 * for each that is missing. So one colour swept over everything never passes, not even on a picture that is nearly all one colour.
 * SLIPS: colour put clearly on the wrong shape by hand (a stroke across the lines, a wrong tap) shows through what is painted over it later: it costs some of the
 * likeness above the pass mark for good (c.slip, SLIPS), unless it is taken back with Undo. A copy with every colour in place still always passes.
 * HOLDS: how many seconds the fake will hang before it runs: from 60 for a copy that only just passes to 170 for a perfect one;
 * going over wet paint again and again, shorter.
 *
 * HELP: a brush in or just past the right shape keeps to the lines (brushed()), the last bits of a nearly finished shape fill in by themselves (settle()),
 * a tap that just misses still counts (aim()), and a stroke or tap can be taken back. Far outside the lines it is a mistake like any other.
 *
 * MIXING (from the thief's second level on, alone): the biggest one or two colours are not ready. The easel shows where such a colour is in the original and three
 * shades of it, `step` apart in lightness (never in hue only, so it doesn't take telling colours apart), and the player picks one, once: a wrong shade counts for
 * less (TONE), so the fake holds less long, but a copy with every colour in place still passes. The easel says which it was once the copy is good enough.
 *
 * The easel is ordinary page elements over the running museum: the guards do not stop while you paint.
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP, ART = WP.ART, L = window.BackRoomLang, PI = Math.PI, STEP = 3, LONG = 340, ENOUGH = 0.7, THERE = 0.3, TAP = 9, NEAR = 15, FAR = 30, WRONG = 0.45, SLIPS = 6, SMALL = 0.03, TONE = [1, 0.8, 0.6], PAPER = '#f3ead6';
  // the help on each of the thief's levels: at most so many pots; how far past the edge of the right shape (in the copy's own pixels, 340 along the longer
  // side) the brush still keeps to the lines; and how much of a shape has to be painted before the rest of it fills in. Online everybody gets the third row
  var HELP = [{ pots: 4, past: 18, rest: 0.7 }, { pots: 5, past: 14, rest: 0.75 }, { pots: 6, past: 10, rest: 0.8 }, { pots: 6, past: 7, rest: 0.85 }], help = HELP[2], UNDO = 12, SMEAR = 0.04;
  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function css(c, k) { k = k || 0; return 'rgb(' + c.map(function (v) { return Math.round(clamp(v + k, 0, 255)); }).join(',') + ')'; }
  function gap(a, b) { var r = a[0] - b[0], g = a[1] - b[1], u = a[2] - b[2]; return Math.sqrt(r * r * 0.9 + g * g * 1.3 + u * u * 0.8); }

  L.add({
    'Your copy': 'Tu copia', 'Likeness': 'Parecido', 'Fold it away': 'Guardar', 'The original': 'El original', 'Keep painting': 'Sigue pintando',
    'It will hold for about {n} s.': 'Aguantará unos {n} s.', 'Some colours are still missing.': 'Todavía faltan colores.', 'Guards notice a rough copy. Fill in more of it.': 'Los guardias notan una copia tosca. Rellena más.', 'Colour over the lines shows through. The copy lasts less.': 'El color fuera de las líneas se nota. La copia dura menos.', 'Colour over the lines shows through. Undo takes it back.': 'El color fuera de las líneas se nota. Deshacer lo quita.', 'Pick a colour, then tap or brush the shaded shapes.': 'Elige un color y toca o pinta las formas sombreadas.', '{a} is done. Next: {b}.': '{a}: listo. Ahora: {b}.', 'Undo': 'Deshacer', '{part} is the wrong colour.': '{part} no es de ese color.', 'Done': 'Lista', 'fools them for {t}': 'los engaña {t}', 'A better copy lasts longer: up to {t}.': 'Una copia mejor dura más: hasta {t}.', '{a} was a shade too light. The copy lasts less.': '{a}: un tono de más claro. La copia dura menos.', '{a} was a shade too dark. The copy lasts less.': '{a}: un tono de más oscuro. La copia dura menos.', 'Which shade is in the original?': '¿Qué tono tiene el original?', 'Compare it with the original, then pick a shade.': 'Compáralo con el original y elige un tono.', 'Shade {n}': 'Tono {n}',
    'Big brush': 'Pincel grande', 'Medium brush': 'Pincel mediano', 'Small brush': 'Pincel pequeño', 'Colour in your copy, out of sight': 'Colorea tu copia sin que te vean', 'The easel': 'El caballete'
  });

  // ------------------------------------------------------------------ colours: how far apart, and what they are called
  function lab(c) {
    var q = c.map(function (v) { v /= 255; return v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92; }), f = function (t) { return t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116; };
    var x = f((q[0] * 0.4124 + q[1] * 0.3576 + q[2] * 0.1805) / 0.9505), y = f(q[0] * 0.2126 + q[1] * 0.7152 + q[2] * 0.0722), z = f((q[0] * 0.0193 + q[1] * 0.1192 + q[2] * 0.9505) / 1.089); return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
  }
  function apart(a, b) { a = lab(a); b = lab(b); var l = a[0] - b[0], r = a[1] - b[1], y = a[2] - b[2]; return Math.sqrt(l * l * 1.3 + (r * r + y * y) * 0.6); }
  var HUES = [[20, 'pink', 'rosa'], [48, 'red', 'rojo'], [72, 'orange', 'naranja'], [98, 'yellow', 'amarillo'], [165, 'green', 'verde'], [215, 'teal', 'turquesa'], [295, 'blue', 'azul'], [335, 'purple', 'morado'], [361, 'pink', 'rosa']];
  function called(c) {                                // [English, Spanish]
    var q = lab(c), l = q[0], ch = Math.sqrt(q[1] * q[1] + q[2] * q[2]), h = (Math.atan2(q[2], q[1]) * 180 / PI + 360) % 360, n, k;
    if (l < 12) return ['Black', 'Negro']; if (ch < 9) return l > 88 ? ['White', 'Blanco'] : l > 68 ? ['Pale grey', 'Gris claro'] : l > 38 ? ['Grey', 'Gris'] : ['Dark grey', 'Gris oscuro'];
    for (k = 0; HUES[k][0] < h; k++); n = [HUES[k][1], HUES[k][2]]; if (h > 35 && h < 98) { if (ch < 26 && l > 62) n = ['beige', 'beis']; else if (l < 58 && !(h < 48 && ch > 45)) n = ['brown', 'marr\u00f3n']; else if (h >= 72 && ch > 40) n = ['yellow', 'amarillo']; }
    if (l > (n[0] === 'yellow' || n[0] === 'beige' ? 88 : 74)) n = ['Pale ' + n[0], n[1] + ' claro']; else if (l < (n[0] === 'yellow' ? 62 : n[0] === 'beige' ? 70 : 34)) n = ['Dark ' + n[0], n[1] + ' oscuro'];
    return [n[0].charAt(0).toUpperCase() + n[0].slice(1), n[1].charAt(0).toUpperCase() + n[1].slice(1)];
  }
  // names for a whole set of pots, no two the same: they go from light to dark, so of two browns the second is the darker
  function names(cols) { var all = cols.map(called); return all.map(function (n, i) { var same = all.filter(function (m) { return m[0] === n[0]; }), k = all.slice(0, i).filter(function (m) { return m[0] === n[0]; }).length + 1; return same.length > 1 ? [n[0] + ' ' + k, n[1] + ' ' + k] : n; }); }

  // ------------------------------------------------------------------ the sketch
  function study(id, most) {
    var d = ART.WORKS[id], k = LONG / Math.max(d.w * 1.0, d.h * 1.12), W = Math.round(d.w * k), H = Math.round(d.h * k), ref = canvas(W, H), gw = Math.max(8, Math.round(W / 9)), gh = Math.max(8, Math.round(H / 9)), i, j, n, q, best, bd, e;
    ART.draw(id, ref.getContext('2d'), W, H);
    var half = canvas(gw * 3, gh * 3), hc = half.getContext('2d'); hc.imageSmoothingQuality = 'high'; hc.drawImage(ref, 0, 0, gw * 3, gh * 3); var sc = canvas(gw, gh), sg = sc.getContext('2d', { willReadFrequently: true }); sg.imageSmoothingQuality = 'high'; sg.drawImage(half, 0, 0, gw, gh);
    var px = sg.getImageData(0, 0, gw, gh).data, pts = []; for (i = 0; i < gw * gh; i++) pts.push([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]);
    // the colours: start from the ones furthest apart, settle, then drop any two that are nearly the same
    var mean = [0, 0, 0]; pts.forEach(function (p) { for (j = 0; j < 3; j++) mean[j] += p[j] / pts.length; });
    var cols = [pts.slice().sort(function (a, b) { return gap(b, mean) - gap(a, mean); })[0].slice()];
    while (cols.length < (most || 6)) { best = null; bd = -1; pts.forEach(function (p) { e = Math.min.apply(null, cols.map(function (c) { return gap(p, c); })); if (e > bd) { bd = e; best = p; } }); if (bd < 36) break; cols.push(best.slice()); }
    function near(p) { var b = 0, m = 1e9, v; for (var a = 0; a < cols.length; a++) { v = gap(p, cols[a]); if (v < m) { m = v; b = a; } } return b; }
    for (n = 0; n < 3; n++) { q = cols.map(function () { return [0, 0, 0, 0]; }); pts.forEach(function (p) { var c = q[near(p)]; c[0] += p[0]; c[1] += p[1]; c[2] += p[2]; c[3]++; }); cols = cols.map(function (c, a) { return q[a][3] ? [q[a][0] / q[a][3], q[a][1] / q[a][3], q[a][2] / q[a][3]] : c; }); }
    for (i = 0; i < cols.length; i++) for (j = cols.length - 1; j > i; j--) if (gap(cols[i], cols[j]) < 32 && cols.length > 2) cols.splice(j, 1);
    cols.sort(function (a, b) { return b[0] * 0.3 + b[1] * 0.59 + b[2] * 0.11 - a[0] * 0.3 - a[1] * 0.59 - a[2] * 0.11; });
    // who owns each cell, with lone specks given to their neighbours
    var own = pts.map(near), was = own.slice(); for (n = 0; n < 2; n++) { was = own.slice(); for (j = 0; j < gh; j++) for (i = 0; i < gw; i++) { var c = {}, m = 0, w = was[j * gw + i]; for (var b = -1; b < 2; b++) for (var a = -1; a < 2; a++) { if (i + a < 0 || j + b < 0 || i + a >= gw || j + b >= gh) continue; q = was[(j + b) * gw + i + a]; c[q] = (c[q] || 0) + 1; } for (q in c) if (c[q] > m) { m = c[q]; w = +q; } if ((c[was[j * gw + i]] || 0) < 4) own[j * gw + i] = w; } }
    // shapes too small to bother with go to whoever surrounds them: what is left can be filled with a tap each
    for (n = 0; n < 4; n++) {
      var done = new Uint8Array(gw * gh), few = Math.max(5, gw * gh * 0.007); for (i = 0; i < gw * gh; i++) {
        if (done[i]) continue; var pile = [i], all = [i], by = {}, most = 0, to = own[i], v; done[i] = 1;
        while (pile.length) { q = pile.pop(); [q % gw ? q - 1 : -1, q % gw < gw - 1 ? q + 1 : -1, q - gw, q + gw].forEach(function (z) { if (z < 0 || z >= gw * gh) return; if (own[z] === own[i]) { if (!done[z]) { done[z] = 1; pile.push(z); all.push(z); } } else by[own[z]] = (by[own[z]] || 0) + 1; }); }
        if (all.length >= few) continue; for (v in by) if (by[v] > most) { most = by[v]; to = +v; } all.forEach(function (z) { own[z] = to; });
      }
    }
    // up to full size with soft borders: each colour's share of a pixel is blended from the four cells round it, and the largest wins
    var target = new Uint8Array(W * H), cell = new Float32Array(cols.length), x, y, fx, fy, x0, y0, x1, y1; for (y = 0; y < H; y++) for (x = 0; x < W; x++) {
      fx = (x + 0.5) / W * gw - 0.5; fy = (y + 0.5) / H * gh - 0.5; x0 = clamp(Math.floor(fx), 0, gw - 1); y0 = clamp(Math.floor(fy), 0, gh - 1); x1 = Math.min(gw - 1, x0 + 1); y1 = Math.min(gh - 1, y0 + 1); fx = clamp(fx - x0, 0, 1); fy = clamp(fy - y0, 0, 1); cell.fill(0);
      cell[own[y0 * gw + x0]] += (1 - fx) * (1 - fy); cell[own[y0 * gw + x1]] += fx * (1 - fy); cell[own[y1 * gw + x0]] += (1 - fx) * fy; cell[own[y1 * gw + x1]] += fx * fy; best = 0; for (i = 1; i < cols.length; i++) if (cell[i] > cell[best]) best = i; target[y * W + x] = best;
    }
    // an average is always a bit grey: a little more colour in the pots
    cols = cols.map(function (c) { var m = c[0] * 0.3 + c[1] * 0.59 + c[2] * 0.11; return c.map(function (v) { return clamp(m + (v - m) * 1.3, 0, 255); }); });
    return { W: W, H: H, ref: ref, cols: cols, target: target };
  }
  function copy(id, most) {
    var s = study(id, most), W = s.W, H = s.H, c = canvas(W, H), g = c.getContext('2d', { willReadFrequently: true }), im, x, y, i, r = ART.rng(id.length * 77 + W), sw = Math.ceil(W / STEP), sh = Math.ceil(H / STEP), count = s.cols.map(function () { return 0; }), all = 0;
    g.fillStyle = PAPER; g.fillRect(0, 0, W, H); im = g.getImageData(0, 0, W, H); var R = s.ref.getContext('2d').getImageData(0, 0, W, H).data, lum = new Float32Array(W * H); for (i = 0; i < W * H; i++) lum[i] = R[i * 4] * 0.3 + R[i * 4 + 1] * 0.59 + R[i * 4 + 2] * 0.11;
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { i = y * W + x; var v = (r() - 0.5) * 7, edge = (x < W - 1 && s.target[i] !== s.target[i + 1]) || (y < H - 1 && s.target[i] !== s.target[i + W]) ? 74 + r() * 26 : 0; if (x > 1 && y > 1 && x < W - 2 && y < H - 2) edge = Math.max(edge, clamp((Math.abs(lum[i + 1] - lum[i - 1]) + Math.abs(lum[i + W] - lum[i - W]) - 14) * 1.5, 0, 120)); im.data[i * 4] += v - edge; im.data[i * 4 + 1] += v - edge; im.data[i * 4 + 2] += v - edge * 0.86; }
    g.putImageData(im, 0, 0);
    for (y = 0; y < sh; y++) for (x = 0; x < sw; x++) count[s.target[Math.min(H - 1, y * STEP + 1) * W + Math.min(W - 1, x * STEP + 1)]]++;
    count.forEach(function (n) { all += Math.sqrt(n); });
    // how well each colour does for each other one: 1 right (or as good as), 0 clearly wrong
    var fits = s.cols.map(function (a) { return s.cols.map(function (b) { return clamp((FAR - apart(a, b)) / (FAR - NEAR), 0, 1); }); });
    // the shapes, on the grid of cells
    var shape = new Int16Array(sw * sh).fill(-1), shapes = [], want = new Uint8Array(sw * sh), pile, q, o; for (y = 0; y < sh; y++) for (x = 0; x < sw; x++) want[y * sw + x] = s.target[Math.min(H - 1, y * STEP + 1) * W + Math.min(W - 1, x * STEP + 1)];
    for (i = 0; i < sw * sh; i++) { if (shape[i] >= 0) continue; o = { k: want[i], n: 0, x: 0, y: 0 }; shapes.push(o); pile = [i]; shape[i] = shapes.length - 1; while (pile.length) { q = pile.pop(); x = q % sw; y = (q - x) / sw; o.n++; o.x += x / sw; o.y += y / sh; [x ? q - 1 : -1, x < sw - 1 ? q + 1 : -1, q - sw, q + sw].forEach(function (z) { if (z >= 0 && z < sw * sh && shape[z] < 0 && want[z] === o.k) { shape[z] = shapes.length - 1; pile.push(z); } }); } o.x /= o.n; o.y /= o.n; }
    return { id: id, canvas: c, ref: s.ref, cols: s.cols, target: s.target, W: W, H: H, sw: sw, sh: sh, paint: new Uint8Array(sw * sh), weigh: count.map(function (n) { return n ? 1 / Math.sqrt(n) / all : 0; }), like: 0, over: 0, slip: 0, holds: 0, all: true, count: count, done: false, fits: fits, want: want, shape: shape, shapes: shapes, names: names(s.cols), mix: null, tone: s.cols.map(function () { return 1; }), flaw: '', most: most || 6, got: count.map(function () { return 0; }), undo: [] };
  }
  function rate(c) {
    var i, t, p, k, f, sum = 0, wrong = 0, there = 0, n = 0, got = c.got = c.count.map(function () { return 0; }), off = c.shapes.map(function () { return 0; }), worst = null;
    for (i = 0; i < c.paint.length; i++) { p = c.paint[i]; if (!p) continue; t = c.want[i]; f = c.fits[p - 1][t]; if (f > 0.99) got[t]++; if (f) sum += c.weigh[t] * f * c.tone[t]; else { wrong += c.weigh[t]; off[c.shape[i]]++; } }
    for (k = 0; k < got.length; k++) if (c.count[k]) { n++; there += Math.min(1, got[k] / c.count[k] / THERE); }
    there = n ? there / n : 0; c.all = there > 0.8 || sum < ENOUGH; sum *= there; k = ENOUGH / 1.04; if (sum > 0.9995) sum = 1;
    // a little generous up to the pass mark, and all of it only when nothing is left blank
    c.like = clamp((sum < k ? sum * 1.04 : ENOUGH + (sum - k) / (1 - k) * (1 - ENOUGH)) - WRONG * wrong, 0, 1); if (c.like > ENOUGH) c.like = ENOUGH + (c.like - ENOUGH) * (0.1 + 0.9 * Math.exp(-SLIPS * c.slip));
    c.shapes.forEach(function (s, k) { if (off[k] > s.n * 0.5 && s.n > c.paint.length * 0.012 && (!worst || s.n > worst.n)) worst = s; }); c.flaw = worst ? part(c, worst) : '';
    c.holds = Math.round(clamp(60 + 110 * Math.pow(clamp((c.like - ENOUGH) / (1 - ENOUGH), 0, 1), 1.2) - 45 * Math.min(1, c.over / (c.sw * c.sh)), 25, 170)); return c.like;
  }
  // ---- mixing. That colour, l lighter (or darker), the same hue
  function shade(col, l) {
    var a = 0, b = 1, i, m, q, was = lab(col)[0]; for (i = 0; i < 14; i++) { m = (a + b) / 2; q = col.map(function (v) { return l > 0 ? v + (255 - v) * m : v * (1 - m); }); if (Math.abs(lab(q)[0] - was) < Math.abs(l)) a = m; else b = m; } return q;
  }
  // which pots have to be mixed, and the three shades for each: the right one can be any of the three
  function stir(c, how) {
    c.mix = {}; if (!how || !how.n || c.like || c.cols.length < 4) return; c.cols.map(function (q, k) { return k; }).filter(function (k) { var l = lab(c.cols[k])[0]; return l > 12 + how.step && l < 96 - how.step; }).sort(function (a, b) { return c.count[b] - c.count[a]; }).slice(0, c.cols.length < 5 ? 1 : how.n).forEach(function (k) {
      var l = lab(c.cols[k])[0], at = [0, 1, 2].filter(function (i) { return l + i * how.step < 98 && l - (2 - i) * how.step > 8; }), i = at[Math.floor(Math.random() * at.length)]; c.mix[k] = { right: i, pick: -1, opts: [0, 1, 2].map(function (n) { return n === i ? c.cols[k].slice() : shade(c.cols[k], (i - n) * how.step); }) };      // from light to dark
    });
  }
  function mix(c, k, i) { var m = c.mix && c.mix[k]; if (!m || m.pick >= 0) return; m.pick = i; c.cols[k] = m.opts[i]; c.tone[k] = TONE[Math.abs(i - m.right)]; c.mask = null; }
  function open_(k) { return !!cur && !!cur.mix && !!cur.mix[k] && cur.mix[k].pick < 0; }        // still to be mixed?
  function mins(s) { s = Math.round(s / 5) * 5; return s < 60 ? s + ' s' : Math.floor(s / 60) + ':' + ('0' + s % 60).slice(-2); }
  // what somebody would call that shape: the thing js/parts.js says is there, or else where in the picture it is
  function part(c, s) {
    var k = c.shapes.indexOf(s), best = '', bd = 9; ((WP.PARTS || {})[c.id] || []).forEach(function (q) { var x = clamp(Math.floor(q[0] * c.sw), 0, c.sw - 1), y = clamp(Math.floor(q[1] * c.sh), 0, c.sh - 1), d; if (c.shape[y * c.sw + x] !== k) return; d = Math.abs(q[0] - s.x) + Math.abs(q[1] - s.y); if (d < bd) { bd = d; best = q[2]; } });
    return best || (s.y < 0.3 ? 'The top' : s.y > 0.7 ? 'The bottom' : s.x < 0.35 ? 'The left side' : s.x > 0.65 ? 'The right side' : 'The middle');
  }
  function flaw(name) { return L.t('{part} is the wrong colour.').replace('{part}', L.t(name)); }
  // the original's own lines, wherever the right colour is down: a soft mask on a small canvas, then the picture through it
  function fine(c) {
    var m = c.mask || (c.mask = canvas(c.sw, c.sh)), f = c.fine || (c.fine = canvas(c.W, c.H)), g = m.getContext('2d'), im = g.createImageData(c.sw, c.sh), x, y, i; for (y = 0; y < c.sh; y++) for (x = 0; x < c.sw; x++) { i = y * c.sw + x; im.data[i * 4 + 3] = c.paint[i] && c.fits[c.paint[i] - 1][c.want[i]] > 0.99 ? 165 : 0; } g.putImageData(im, 0, 0);
    g = f.getContext('2d'); g.globalCompositeOperation = 'source-over'; g.clearRect(0, 0, c.W, c.H); g.imageSmoothingQuality = 'high'; g.drawImage(m, 0, 0, c.W, c.H); g.globalCompositeOperation = 'source-in'; g.drawImage(c.ref, 0, 0); return f;
  }
  function look(c, w, h) { var k = canvas(w, h), g = k.getContext('2d'); g.drawImage(c.canvas, 0, 0, w, h); g.drawImage(fine(c), 0, 0, w, h); return k; }
  // one stroke of the brush from (x0, y0) to (x1, y1), r pixels wide either side; with `in_` (from lines()) only where that colour belongs
  var layer = null, hand = false;      // hand: this one is the player's own, and what goes on the wrong shape counts as a slip
  function stroke(c, x0, y0, x1, y1, r, k, in_) {
    var g = c.canvas.getContext('2d'), to = g, bx = Math.max(0, Math.floor(Math.min(x0, x1) - r - 1)), by = Math.max(0, Math.floor(Math.min(y0, y1) - r - 1)), bw = Math.min(c.W, Math.ceil(Math.max(x0, x1) + r + 1)) - bx, bh = Math.min(c.H, Math.ceil(Math.max(y0, y1) + r + 1)) - by; if (bw < 1 || bh < 1) return;
    if (in_) { if (!layer) layer = canvas(LONG, LONG); g = layer.getContext('2d'); g.clearRect(bx, by, bw, bh); }
    var col = c.cols[k], dx = x1 - x0, dy = y1 - y0, len = Math.sqrt(dx * dx + dy * dy), n = Math.max(1, Math.ceil(len / (r * 0.5))), i, x, y, a, b, q, nx = len ? -dy / len : 0, ny = len ? dx / len : 1, s;
    g.lineCap = 'round'; g.strokeStyle = css(col); g.lineWidth = r * 2; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1 + 0.01, y1); g.stroke();
    if (len > 0.5) for (i = -2; i <= 2; i++) { s = i * r * 0.36; g.strokeStyle = css(col, i % 2 ? 13 : -10); g.globalAlpha = 0.5; g.lineWidth = Math.max(1, r * 0.13); g.beginPath(); g.moveTo(x0 + nx * s, y0 + ny * s); g.lineTo(x1 + nx * s, y1 + ny * s); g.stroke(); g.globalAlpha = 1; }       // the bristles
    if (in_) { g.save(); g.beginPath(); g.rect(bx, by, bw, bh); g.clip(); g.globalCompositeOperation = 'destination-in'; g.drawImage(in_.mask, 0, 0); g.restore(); to.drawImage(layer, bx, by, bw, bh, bx, by, bw, bh); }
    for (i = 0; i <= n; i++) {
      x = (x0 + dx * i / n) / STEP; y = (y0 + dy * i / n) / STEP; q = r / STEP;
      for (b = Math.max(0, Math.ceil(y - q)); b <= Math.min(c.sh - 1, y + q); b++) for (a = Math.max(0, Math.ceil(x - q)); a <= Math.min(c.sw - 1, x + q); a++) { if ((a - x) * (a - x) + (b - y) * (b - y) > q * q) continue; s = b * c.sw + a; if (in_ && in_.far[s]) continue; if (c.paint[s] && c.paint[s] !== k + 1) c.over++; if (hand && c.paint[s] !== k + 1 && c.fits[k][c.want[s]] < 0.5) c.slip += c.weigh[c.want[s]]; c.paint[s] = k + 1; }
    }
  }
  // where colour k belongs: a mask of its pixels, and how many pixels every cell is from the nearest of them (0: it belongs there itself)
  function lines(c, k) {
    var all = c.lines || (c.lines = []), W = c.sw, H = c.sh, far, m, g, im, i, x, y; if (all[k]) return all[k]; far = new Float32Array(W * H); m = canvas(c.W, c.H); g = m.getContext('2d'); im = g.createImageData(c.W, c.H);
    for (i = 0; i < c.target.length; i++) if (c.fits[k][c.target[i]] > 0.99) im.data[i * 4 + 3] = 255; g.putImageData(im, 0, 0);
    for (i = 0; i < W * H; i++) far[i] = c.fits[k][c.want[i]] > 0.99 ? 0 : 1e6; function see(i, x, y, d) { if (x >= 0 && x < W && y >= 0 && y < H) far[i] = Math.min(far[i], far[y * W + x] + d * STEP); }
    for (y = 0; y < H; y++) for (x = 0; x < W; x++) { i = y * W + x; see(i, x - 1, y, 1); see(i, x, y - 1, 1); see(i, x - 1, y - 1, 1.41); see(i, x + 1, y - 1, 1.41); }
    for (y = H - 1; y >= 0; y--) for (x = W - 1; x >= 0; x--) { i = y * W + x; see(i, x + 1, y, 1); see(i, x, y + 1, 1); see(i, x + 1, y + 1, 1.41); see(i, x - 1, y + 1, 1.41); }
    return (all[k] = { mask: m, far: far });
  }
  // the same by a hand on the easel: in the right shape, or a little past its edge (help.past), the brush keeps to the lines. Further out it is on the
  // wrong shape for real, first with its tip and then with all of it
  function brushed(c, x0, y0, x1, y1, r, k) {
    var q = lines(c, k), n = Math.max(1, Math.ceil(Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0)) / 6)), i, x, y, a = x0, b = y0, px = x0, py = y0, f, held = false; hand = true;
    for (i = 1; i <= n; i++) {
      x = x0 + (x1 - x0) * i / n; y = y0 + (y1 - y0) * i / n; f = q.far[clamp(Math.floor(y / STEP), 0, c.sh - 1) * c.sw + clamp(Math.floor(x / STEP), 0, c.sw - 1)] - help.past;
      if (f <= 0) held = true; else { if (held) stroke(c, a, b, px, py, r, k, q); held = false; stroke(c, px, py, x, y, r * clamp(f / r, 0.25, 1), k); a = x; b = y; } px = x; py = y;
    }
    if (held) stroke(c, a, b, px, py, r, k, q); hand = false;
  }
  // the last bits: a shape that is nearly all colour k (help.rest) gets the rest of it, unless other
  // colours are smeared over it (SMEAR): that is for the painter to put right. Once all the bigger ones are done, the specks fill in, too
  function settle(c, k) {
    var good = c.shapes.map(function () { return 0; }), off = good.slice(), i, made = [], left = false; for (i = 0; i < c.paint.length; i++) if (c.paint[i]) (c.fits[c.paint[i] - 1][c.want[i]] > 0.99 ? good : off)[c.shape[i]]++;
    function whole(n) { i = c.shape.indexOf(n); fill(c, i % c.sw * STEP + 1, Math.floor(i / c.sw) * STEP + 1, k, true); made.push(n); }
    c.shapes.forEach(function (s, n) { if (s.k !== k || good[n] === s.n) return; if (good[n] >= s.n * help.rest && off[n] < s.n * SMEAR) whole(n); else if (s.n > c.paint.length * SMALL) left = true; });
    if (!left && c.got[k]) c.shapes.forEach(function (s, n) { if (s.k === k && s.n <= c.paint.length * SMALL && good[n] < s.n && made.indexOf(n) < 0) whole(n); }); return made;
  }
  // a finger is not a pencil: a tap that just misses a shape still wanting that colour, by up to `reach` pixels, is meant for it
  function aim(c, x, y, ink, reach) {
    var best = null, bd = reach * reach, i, a, b, d; for (b = Math.max(0, Math.floor((y - reach) / STEP)); b <= Math.min(c.sh - 1, (y + reach) / STEP); b++) for (a = Math.max(0, Math.floor((x - reach) / STEP)); a <= Math.min(c.sw - 1, (x + reach) / STEP); a++) {
      i = b * c.sw + a; if (c.fits[ink][c.want[i]] < 0.99 || (c.paint[i] && c.fits[c.paint[i] - 1][c.want[i]] > 0.99)) continue; d = (a * STEP + 1 - x) * (a * STEP + 1 - x) + (b * STEP + 1 - y) * (b * STEP + 1 - y); if (d <= bd) { bd = d; best = [a * STEP + 1, b * STEP + 1]; }
    }
    return best || [x, y];
  }
  // a whole shape at once: everything joined to (x, y) that wants the same colour, filled with colour `ink` (left out: the right one). `keep`: brush marks already
  // there in that colour stay as they are
  function fill(c, x, y, ink, keep) {
    var W = c.W, H = c.H, i = clamp(Math.floor(y), 0, H - 1) * W + clamp(Math.floor(x), 0, W - 1), k = c.target[i], was = new Uint8Array(W * H), pile = [i], g = c.canvas.getContext('2d'), im = g.getImageData(0, 0, W, H), d = im.data, z, v; if (ink === undefined) ink = k; var col = c.cols[ink]; was[i] = 1;
    while (pile.length) {
      i = pile.pop(); x = i % W; y = (i - x) / W; v = ((i * 7919) % 13) - 6 + Math.sin((x + y * 2.2) * 0.35) * 6; if (!keep || Math.abs(d[i * 4] - col[0]) + Math.abs(d[i * 4 + 1] - col[1]) + Math.abs(d[i * 4 + 2] - col[2]) > 48) { d[i * 4] = col[0] + v; d[i * 4 + 1] = col[1] + v; d[i * 4 + 2] = col[2] + v; }
      if (x && !was[i - 1] && c.target[i - 1] === k) { was[i - 1] = 1; pile.push(i - 1); } if (x < W - 1 && !was[i + 1] && c.target[i + 1] === k) { was[i + 1] = 1; pile.push(i + 1); } if (y && !was[i - W] && c.target[i - W] === k) { was[i - W] = 1; pile.push(i - W); } if (y < H - 1 && !was[i + W] && c.target[i + W] === k) { was[i + W] = 1; pile.push(i + W); }
    }
    for (z = y = 0; y < c.sh; y++) for (x = 0; x < c.sw; x++, z++) if (was[Math.min(H - 1, y * STEP + 1) * W + Math.min(W - 1, x * STEP + 1)]) c.paint[z] = ink + 1;      // the same spots the wanted colours were read at, the last row and column too
    g.putImageData(im, 0, 0); return ink;
  }
  // a tap: the shape under it in that colour, and, if it is the right one, the little shapes (SMALL) that still want the same, so nobody hunts for specks
  function tap(c, x, y, ink) {
    var k = c.want[clamp(Math.floor(y / STEP), 0, c.sh - 1) * c.sw + clamp(Math.floor(x / STEP), 0, c.sw - 1)]; if (c.fits[ink][k] < 0.5) c.slip += c.weigh[k] * c.shapes[c.shape[clamp(Math.floor(y / STEP), 0, c.sh - 1) * c.sw + clamp(Math.floor(x / STEP), 0, c.sw - 1)]].n; fill(c, x, y, ink); if (c.fits[ink][k] < 0.99) return;
    c.shapes.forEach(function (s, n) { if (s.k !== k || s.n > c.paint.length * SMALL) return; var i = c.shape.indexOf(n); if (c.paint[i] && c.fits[c.paint[i] - 1][k] > 0.99) return; fill(c, i % c.sw * STEP + 1, Math.floor(i / c.sw) * STEP + 1, ink); });
  }
  // painted without a hand: dabs in the target's own colours, some of them left out and some of them wrong
  function auto(c, share, slop) {
    var x, y, r = 7, t; for (y = r * 0.5; y < c.H; y += r) for (x = r * 0.5; x < c.W; x += r) { if (Math.random() > share) continue; t = c.target[Math.floor(y) * c.W + Math.floor(x)]; if (Math.random() < (slop || 0)) t = Math.floor(Math.random() * c.cols.length); stroke(c, x - r * 0.4, y, x + r * 0.4, y, r * 0.62, t); }
    rate(c); c.done = c.like >= ENOUGH; return c.like;
  }

  // ---- a copy in a few letters: its colours, then every cell (STEP pixels a side) as a letter, a for "like the one above", b for bare paper, c and on for
  // the colours, with how many in a row when there is more than one
  function pack(c) {
    var o = c.cols.map(function (q) { return q.map(function (v) { return ('0' + Math.round(clamp(v, 0, 255)).toString(16)).slice(-2); }).join(''); }).join('') + '.', i, v, was = -1, n = 0;
    function put() { if (n) o += String.fromCharCode(97 + was) + (n > 1 ? n : ''); } for (i = 0; i < c.paint.length; i++) { v = i >= c.sw && c.paint[i] === c.paint[i - c.sw] ? 0 : c.paint[i] + 1; if (v === was) n++; else { put(); was = v; n = 1; } } put(); return o;
  }
  function unpack(id, s) {
    var c = copy(id), cut = String(s).split('.'), cols = (cut[0].match(/[0-9a-f]{6}/g) || []).slice(0, 8).map(function (h) { return [0, 2, 4].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }), i = 0, x, y, k, p, v, W = c.W, g = c.canvas.getContext('2d'), im = g.getImageData(0, 0, W, c.H), d = im.data;
    (cut[1] || '').replace(/([a-i])(\d{0,5})/g, function (_, a, n) { v = a.charCodeAt(0) - 97; for (n = +n || 1; n > 0 && i < c.paint.length; n--, i++) c.paint[i] = v ? Math.min(v - 1, cols.length) : i >= c.sw ? c.paint[i - c.sw] : 0; return ''; });
    for (y = 0; y < c.H; y++) for (x = 0; x < W; x++) { p = c.paint[Math.floor(y / STEP) * c.sw + Math.floor(x / STEP)]; if (!p) continue; p = cols[p - 1]; i = y * W + x; k = i * 4; v = ((i * 7919) % 13) - 6 + Math.sin((x + y * 2.2) * 0.35) * 6; d[k] = p[0] + v; d[k + 1] = p[1] + v; d[k + 2] = p[2] + v; }
    // their colours, by the nearest one here: another browser can mix them a little differently, or find one more or one fewer in the same picture
    var like = cols.map(function (q) { var b = 0, a, m = 1e9; for (a = 0; a < c.cols.length; a++) { v = gap(q, c.cols[a]); if (v < m) { m = v; b = a; } } return b + 1; }); for (i = 0; i < c.paint.length; i++) if (c.paint[i]) c.paint[i] = like[c.paint[i] - 1];
    g.putImageData(im, 0, 0); rate(c); c.done = true; return c;
  }

  // ------------------------------------------------------------------ the easel on the screen
  var box = null, pc, rc, hint, list = [], cur = null, opt = {}, hue = 0, size = 0, SIZES = [0.085, 0.045, 0.022], down = null, dirty = false, seen = -1, armed = false, ring = null, back = null, glow = null;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function build() {
    box = $('easel'); pc = $('ePaint'); rc = $('eRef'); hint = canvas(4, 4); ring = el('i'); ring.id = 'eRing'; ring.hidden = true; $('eWork').appendChild(ring);
    // on a phone the tap that opens the easel ends in a click on whatever has just appeared under the finger: only presses that began in here count
    box.addEventListener('pointerdown', function () { armed = true; }, true);
    box.addEventListener('click', function (e) { if (!armed && e.detail) { e.stopPropagation(); e.preventDefault(); } }, true);
    pc.addEventListener('pointerdown', function (e) { if (e.button || down) return; e.preventDefault(); if (open_(hue)) return; try { pc.setPointerCapture(e.pointerId); } catch (er) {} var p = at(e); down = { id: e.pointerId, x: p[0], y: p[1], len: 0, x0: p[0], y0: p[1], far: 0 }; circle(e); });
    pc.addEventListener('pointermove', function (e) { circle(e); if (!down || e.pointerId !== down.id) return; var was = down.len; (e.getCoalescedEvents && e.getCoalescedEvents().length ? e.getCoalescedEvents() : [e]).forEach(function (q) { var p = at(q); down.far = Math.max(down.far, Math.abs(p[0] - down.x0) + Math.abs(p[1] - down.y0)); if (down.far > TAP) dab(p[0], p[1]); }); if (down.len !== was) show(); });
    pc.addEventListener('pointerleave', function () { ring.hidden = true; });
    ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { pc.addEventListener(n, function (e) { if (!down || e.pointerId !== down.id) return; var q = down, p; down = null; if (e.pointerType !== 'mouse') ring.hidden = true; if (q.far <= TAP && n === 'pointerup') { keep(); p = aim(cur, q.x0, q.y0, hue, (e.pointerType === 'mouse' ? 5 : 16) * cur.W / (pc.clientWidth || cur.W)); tap(cur, p[0], p[1], hue); WP.sound.play('brush'); } rate(cur); rest(); seen = -1; tell(); }); });
    $('eShut').addEventListener('click', function () { shut(false); }); $('eDone').addEventListener('click', finish);
    window.addEventListener('keydown', function (e) {
      if (!E.on) return; if ((e.metaKey || e.ctrlKey) && e.code === 'KeyZ' && !e.shiftKey) { e.preventDefault(); e.stopImmediatePropagation(); undo(); return; } if (e.metaKey || e.ctrlKey || e.altKey) return; var n = /^Digit([1-6])$/.exec(e.code);
      if (e.code === 'Escape' || e.code === 'KeyP') { e.preventDefault(); if (!e.repeat) shut(false); } else if (n && open_(hue)) { if (+n[1] < 4) mixed(+n[1] - 1); } else if (n && +n[1] <= cur.cols.length) choose(+n[1] - 1); else if (e.code === 'BracketLeft' || e.code === 'KeyX') brush(Math.min(2, size + 1)); else if (e.code === 'BracketRight' || e.code === 'KeyZ') brush(Math.max(0, size - 1)); else if (e.code === 'KeyU') undo(); else return;
      e.stopImmediatePropagation();
    }, true);
    pc.addEventListener('wheel', function (e) { e.preventDefault(); brush(clamp(size + (e.deltaY > 0 ? 1 : -1), 0, 2)); }, { passive: false });
    window.addEventListener('resize', function () { if (E.on) fit(); });
    document.addEventListener('backroom:lang', function () { if (E.on) { seen = -1; title(); tell(); Array.prototype.forEach.call($('eCols').children, function (b, i) { b.firstChild.textContent = named(i); }); } });
  }
  function at(e) { var r = pc.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * cur.W, (e.clientY - r.top) / r.height * cur.H]; }
  function named(i) { return cur.names[i][L.get() === 'es' ? 1 : 0]; }
  // one step back: a stroke, or a tap
  function keep() { var u = cur.undo; u.push({ im: cur.canvas.getContext('2d').getImageData(0, 0, cur.W, cur.H), paint: cur.paint.slice(), over: cur.over, slip: cur.slip }); if (u.length > UNDO) u.shift(); back.disabled = false; }
  function undo() { var u = cur.undo.pop(); if (!u || down) { if (u) cur.undo.push(u); return; } cur.canvas.getContext('2d').putImageData(u.im, 0, 0); cur.paint = u.paint; cur.over = u.over; cur.slip = u.slip; back.disabled = !cur.undo.length; WP.sound.play('tap'); rate(cur); seen = -1; tell(); }
  // the size of the brush, round the pointer
  function circle(e) { var a = pc.getBoundingClientRect(), b = $('eWork').getBoundingClientRect(), d = SIZES[size] * LONG * 2 * a.width / cur.W; ring.hidden = e.pointerType !== 'mouse' && !down; ring.style.width = ring.style.height = d + 'px'; ring.style.transform = 'translate(' + (e.clientX - b.left - d / 2) + 'px,' + (e.clientY - b.top - d / 2) + 'px)'; }
  // shapes that have just filled themselves in light up for a moment
  function rest() { var m = settle(cur, hue); if (!m.length) return; rate(cur); WP.sound.play('brush'); glow = m; setTimeout(function () { if (glow !== m) return; glow = null; if (E.on) { wash(); show(); } }, 260); }
  function dab(x, y) {
    var r = SIZES[size] * LONG, was = down.len; if (!was) keep(); brushed(cur, down.x, down.y, x, y, r, hue); down.len += Math.abs(x - down.x) + Math.abs(y - down.y); down.x = x; down.y = y; if (Math.floor(was / 70) !== Math.floor(down.len / 70) || !was) WP.sound.play('brush'); if (!dirty) { dirty = true; setTimeout(function () { dirty = false; if (E.on) { rate(cur); if (down) rest(); tell(); } }, 120); }
  }
  // the canvas, and over it a light wash where the chosen colour still has to go
  function show() { var g = pc.getContext('2d'); g.clearRect(0, 0, pc.width, pc.height); g.drawImage(cur.canvas, 0, 0); if (cur.fine) g.drawImage(cur.fine, 0, 0); g.globalAlpha = 0.8; g.drawImage(hint, 0, 0, pc.width, pc.height); g.globalAlpha = 1; }
  function wash() {
    var x, y, i, c = cur, im, g; hint.width = c.sw; hint.height = c.sh; g = hint.getContext('2d'); im = g.createImageData(c.sw, c.sh); // stripes, darker than the colour itself if it is a pale one, or they would not show on the paper; and an edge
    var col = open_(hue) ? [150, 140, 130] : c.cols[hue], pale = lab(col)[0] > 62, d = im.data; function bare(i) { return c.want[i] === hue && !(c.paint[i] && c.fits[c.paint[i] - 1][hue] > 0.99); }
    for (y = 0; y < c.sh; y++) for (x = 0; x < c.sw; x++) {
      i = y * c.sw + x; if (glow && glow.indexOf(c.shape[i]) >= 0) { d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = 255; d[i * 4 + 3] = 120; continue; } if (!bare(i)) continue;
      var edge = (x && !bare(i - 1)) || (x < c.sw - 1 && !bare(i + 1)) || (y && !bare(i - c.sw)) || (y < c.sh - 1 && !bare(i + c.sw)), line = (x + y) % 5 < 2, k = (edge || line) && pale ? 0.72 : 1;
      d[i * 4] = col[0] * k; d[i * 4 + 1] = col[1] * k; d[i * 4 + 2] = col[2] * k; d[i * 4 + 3] = edge ? 235 : line ? 185 : 90;
    } g.putImageData(im, 0, 0);
  }
  function choose(k) { hue = k; Array.prototype.forEach.call($('eCols').children, function (b, i) { b.setAttribute('aria-pressed', i === k ? 'true' : 'false'); }); seen = -1; tell(); }
  // the three shades to pick from, over the paper, while the pot in hand still has to be mixed; the original shows where that colour is
  var shades = null;
  function mixed(i) { mix(cur, hue, i); WP.sound.play('tap'); var b = $('eCols').children[hue]; b.style.setProperty('--c', css(cur.cols[hue])); b.style.color = lab(cur.cols[hue])[0] > 52 ? '#231b22' : '#fff'; b.classList.remove('mix'); rate(cur); seen = -1; tell(); }
  // a piece of the original, large, where there is most of that colour, right above the shades to hold against it
  function piece(to) {
    var c = cur, w = Math.max(8, Math.round(c.sw * 0.42)), h = Math.max(4, Math.round(w * to.height / to.width)), best = [0, 0], bn = -1, x, y, a, b, n; for (y = 0; y + h <= c.sh; y += 3) for (x = 0; x + w <= c.sw; x += 3) { n = 0; for (b = 0; b < h; b += 2) for (a = 0; a < w; a += 2) if (c.want[(y + b) * c.sw + x + a] === hue) n++; if (n > bn) { bn = n; best = [x, y]; } }
    to.getContext('2d').drawImage(rc, best[0] * STEP, best[1] * STEP, w * STEP, h * STEP, 0, 0, to.width, to.height);
  }
  function asking() {
    var on = open_(hue), g = rc.getContext('2d'), im, i, k; if (!shades) { shades = el('div'); shades.id = 'eMix'; shades.appendChild(el('b', '', 'Which shade is in the original?')); k = canvas(330, 84); shades.appendChild(k); k = el('div'); shades.appendChild(k); [0, 1, 2].forEach(function (n) { var b = el('button'); b.type = 'button'; b.addEventListener('click', function () { mixed(n); }); k.appendChild(b); }); $('eWork').appendChild(shades); }
    if (shades.hidden === !on && shades.__of === (on && cur.mix[hue])) return; shades.__of = on && cur.mix[hue]; shades.hidden = !on; pc.style.pointerEvents = on ? 'none' : ''; g.drawImage(cur.ref, 0, 0); if (!on) return; ring.hidden = true;
    im = g.getImageData(0, 0, cur.W, cur.H); for (i = 0; i < cur.target.length; i++) if (cur.target[i] !== hue) for (k = 0; k < 3; k++) im.data[i * 4 + k] = im.data[i * 4 + k] * 0.18 + 200; g.putImageData(im, 0, 0); piece(shades.children[1]);
    Array.prototype.forEach.call(shades.lastChild.children, function (b, n) { b.style.background = css(cur.mix[hue].opts[n]); b.setAttribute('aria-label', L.t('Shade {n}').replace('{n}', n + 1)); });
  }
  function brush(k) { size = k; Array.prototype.forEach.call($('eSizes').querySelectorAll('[aria-pressed]'), function (b, i) { b.setAttribute('aria-pressed', i === k ? 'true' : 'false'); }); pc.style.cursor = 'crosshair'; }
  function title() { $('eTitle').textContent = ART.title(cur.id); }
  // less like than `poor`, with something still to fill in. One that is finished never counts as rough, however it got there
  function rough(c, poor) { return c.like < (poor || 0) && c.count.some(function (n, k) { return c.got[k] < n; }); }
  function full(k) { return cur.got[k] >= cur.count[k]; }
  function tell() {
    asking(); fine(cur); wash(); show(); var n = Math.floor(cur.like * 100 + 0.001), next = -1, most = 0;
    // every pot shows how much of its colour is on; when this one is finished, the one with most left to do is pointed out
    if (full(hue)) cur.count.forEach(function (m, k) { var v = Math.sqrt(m) * (1 - cur.got[k] / (m || 1)); if (v > most) { most = v; next = k; } });
    Array.prototype.forEach.call($('eCols').children, function (b, k) { b.style.setProperty('--n', cur.count[k] ? cur.got[k] / cur.count[k] : 1); b.classList.toggle('full', full(k)); b.classList.toggle('next', k === next); });
    if (n + cur.flaw + next === seen) return; seen = n + cur.flaw + next; var ok = cur.like >= ENOUGH; $('eLike').textContent = n + '%'; $('eBar').style.transform = 'scaleX(' + n / 100 + ')'; box.classList.toggle('ok', ok); $('eDone').disabled = !ok; done(ok);
    var off = ok && !cur.flaw && Object.keys(cur.mix || {}).filter(function (k) { return cur.tone[k] < 1; })[0], w = WP.easel.lasts || 1, bare = ok && rough(cur, opt.poor); if (bare) off = null; if (off) off = [named(off), cur.mix[off].pick < cur.mix[off].right];
    $('eHold').textContent = cur.flaw ? flaw(cur.flaw) : off ? L.t(off[1] ? '{a} was a shade too light. The copy lasts less.' : '{a} was a shade too dark. The copy lasts less.').replace('{a}', off[0]) : L.t(open_(hue) ? 'Compare it with the original, then pick a shade.' : bare ? 'Guards notice a rough copy. Fill in more of it.' : ok && cur.slip > 0.06 ? cur.undo.length && cur.undo[0].slip < cur.slip ? 'Colour over the lines shows through. Undo takes it back.' : 'Colour over the lines shows through. The copy lasts less.' : ok ? 'A better copy lasts longer: up to {t}.' : next >= 0 ? '{a} is done. Next: {b}.' : n > 15 && !cur.all ? 'Some colours are still missing.' : 'Pick a colour, then tap or brush the shaded shapes.').replace('{a}', named(hue)).replace('{b}', next < 0 ? '' : named(next)).replace('{t}', mins(170 * w)); $('eHold').classList.toggle('off', !!cur.flaw);
  }
  // the button says what the copy is worth as it is
  function done(ok) { var b = $('eDone'); b.textContent = L.t(ok ? 'Done' : 'Keep painting'); if (ok) b.appendChild(el('small', '', L.t('fools them for {t}').replace('{t}', mins(cur.holds * (WP.easel.lasts || 1))))); }
  function tabs() {
    var t = $('eTabs'); while (t.firstChild) t.removeChild(t.firstChild); t.hidden = list.length < 2; $('easel').classList.toggle('many', list.length > 1);
    list.forEach(function (c) { var b = el('button'), k = canvas(44, 44), g = k.getContext('2d'), s = Math.max(44 / c.W, 44 / c.H); g.drawImage(c.ref, 22 - c.W * s / 2, 22 - c.H * s / 2, c.W * s, c.H * s); b.type = 'button'; b.appendChild(k); b.setAttribute('aria-pressed', c === cur ? 'true' : 'false'); b.setAttribute('aria-label', ART.WORKS[c.id].title); b.addEventListener('click', function () { put(c); }); t.appendChild(b); });
  }
  function put(c) {
    cur = c; hue = 0; seen = -1; glow = null; if (!c.mix) stir(c, opt.mix); pc.width = c.W; pc.height = c.H; rc.width = c.W; rc.height = c.H; rc.getContext('2d').drawImage(c.ref, 0, 0); title(); tabs();
    var p = $('eCols'); p.setAttribute('data-n', c.cols.length); while (p.firstChild) p.removeChild(p.firstChild); c.cols.forEach(function (q, i) { var b = el('button'); b.type = 'button'; b.style.setProperty('--c', open_(i) ? 'var(--wall)' : css(q)); b.style.color = open_(i) || lab(q)[0] > 52 ? '#231b22' : '#fff'; b.setAttribute('data-noi18n', ''); b.appendChild(el('span', '', named(i))); b.appendChild(el('i')); if (open_(i)) b.classList.add('mix'); b.addEventListener('click', function () { choose(i); }); p.appendChild(b); });
    if (!$('eSizes').firstChild) ['Big brush', 'Medium brush', 'Small brush'].forEach(function (n, i) { var b = el('button'), d = el('i'); b.type = 'button'; b.setAttribute('aria-label', n); b.setAttribute('aria-pressed', i === size ? 'true' : 'false'); d.style.width = d.style.height = [26, 16, 8][i] + 'px'; b.appendChild(d); b.addEventListener('click', function () { brush(i); }); $('eSizes').appendChild(b); });
    if (!back) { back = el('button'); back.type = 'button'; back.id = 'eBack'; back.setAttribute('aria-label', 'Undo'); back.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true"><use href="#i-undo"/></svg>'; back.addEventListener('click', undo); $('eSizes').appendChild(back); } back.disabled = !c.undo.length;
    // begin with the colour that covers most
    var n = c.cols.map(function () { return 0; }), i; for (i = 0; i < c.target.length; i += 7) n[c.target[i]]++; brush(0); choose(n.indexOf(Math.max.apply(null, n))); fit();
  }
  // as large as fits, whatever the shape of the picture and the screen
  function fit() { pc.style.width = pc.style.height = rc.style.width = rc.style.height = '0px'; var r = $('eWork').getBoundingClientRect(), k = Math.min((r.width - 12) / cur.W, (r.height - 12) / cur.H); pc.style.width = Math.floor(cur.W * k) + 'px'; pc.style.height = Math.floor(cur.H * k) + 'px'; r = $('eOrig').getBoundingClientRect(); k = Math.min((r.width - 6) / cur.W, (r.height - 6) / cur.H); rc.style.width = Math.floor(cur.W * k) + 'px'; rc.style.height = Math.floor(cur.H * k) + 'px'; }
  function finish() { if (cur.like < ENOUGH) return; cur.done = true; cur.undo = []; cur.lines = null; var c = cur, left = list.filter(function (q) { return !q.done; }); if (opt.done) opt.done(c); if (left.length) { list = left; put(left[0]); } else shut(true); }
  function open(copies, o) { if (!box) build(); if (!copies.length) return; list = copies.slice(); opt = o || {}; help = HELP[opt.level === undefined ? 2 : opt.level] || HELP[2]; E.on = true; armed = false; if (document.pointerLockElement && document.exitPointerLock) document.exitPointerLock(); box.hidden = false; document.body.classList.add('painting'); put(list[0]); }
  function shut(done) { if (!E.on) return; E.on = false; down = null; ring.hidden = true; list.concat(cur).forEach(function (c) { c.undo = []; c.lines = null; }); box.hidden = true; document.body.classList.remove('painting'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); if (opt.close) opt.close(!!done); }

  var E = WP.easel = { on: false, copy: copy, look: look, open: open, shut: function () { shut(false); }, auto: auto, pack: pack, unpack: unpack, fill: fill, tap: tap, rate: rate, rough: rough, stir: stir, mix: mix, stroke: stroke, ENOUGH: ENOUGH, flaw: flaw, apart: apart, called: called, now: function () { return cur; }, choose: choose, undo: undo, pots: function (level) { return HELP[level].pots; } };
})();
