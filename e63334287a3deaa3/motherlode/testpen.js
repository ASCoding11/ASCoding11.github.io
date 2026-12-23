/*
 * A small canvas for test.js, so that node can see what bones.js draws: paths, fills and round strokes, one sample a pixel.
 *   TestPen.canvas()   { width, height, getContext() }   just what art.js and bones.js use to draw a bone, nothing else
 */
'use strict';
const TAU = Math.PI * 2;
function colour(s) {
  if (s[0] === '#') { let h = s.slice(1); if (h.length === 3) h = h.replace(/./g, '$&$&'); const n = parseInt(h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255, 1]; }
  const p = s.match(/[\d.]+/g).map(Number); return [p[0], p[1], p[2], p[3] == null ? 1 : p[3]];
}
function pen(cv) {
  let m = [1, 0, 0, 1, 0, 0], paths = [], cur = null, px = null; const stack = [];
  const T = (x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]], by = (a, b, c, d, e, f) => { m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; };
  const bits = () => px && px.length === cv.width * cv.height * 4 ? px : (px = new Uint8ClampedArray(cv.width * cv.height * 4));
  let last = [0, 0]; const add = (x, y) => { if (!cur) { cur = []; paths.push(cur); } cur.push(T(x, y)); last = [x, y]; };
  function dab(i, c) { const d = bits(), a = c[3], b = d[i + 3] / 255, o = a + b * (1 - a); for (let k = 0; k < 3; k++) d[i + k] = (c[k] * a + d[i + k] * b * (1 - a)) / o; d[i + 3] = o * 255; }
  const g = {
    canvas: cv, fillStyle: '#000', strokeStyle: '#000', lineWidth: 1, lineCap: 'round', lineJoin: 'round',
    save() { stack.push([m, g.fillStyle, g.strokeStyle, g.lineWidth]); }, restore() { [m, g.fillStyle, g.strokeStyle, g.lineWidth] = stack.pop(); },
    translate(x, y) { by(1, 0, 0, 1, x, y); }, scale(x, y) { by(x, 0, 0, y, 0, 0); }, rotate(a) { by(Math.cos(a), Math.sin(a), -Math.sin(a), Math.cos(a), 0, 0); },
    beginPath() { paths = []; cur = null; }, moveTo(x, y) { cur = null; add(x, y); }, lineTo: add, closePath() { if (cur) { cur.push(cur[0]); cur = null; } },
    quadraticCurveTo(a, b, x, y) { const [p, q] = last; for (let i = 1; i <= 14; i++) { const u = i / 14, v = 1 - u; add(v * v * p + 2 * v * u * a + u * u * x, v * v * q + 2 * v * u * b + u * u * y); } },
    bezierCurveTo(a, b, c, d, x, y) { const [p, q] = last; for (let i = 1; i <= 20; i++) { const u = i / 20, v = 1 - u; add(v * v * v * p + 3 * v * v * u * a + 3 * v * u * u * c + u * u * u * x, v * v * v * q + 3 * v * v * u * b + 3 * v * u * u * d + u * u * u * y); } },
    arc(x, y, r, a0, a1) { const l = Math.min(TAU, a1 - a0), n = Math.max(6, Math.ceil(l / 0.2)); for (let i = 0; i <= n; i++) add(x + Math.cos(a0 + l * i / n) * r, y + Math.sin(a0 + l * i / n) * r); },
    arcTo(x1, y1, x2, y2, r) {   // only ever a corner of a box here
      const [x0, y0] = last, a = Math.atan2(y0 - y1, x0 - x1), b = Math.atan2(y2 - y1, x2 - x1); let t = Math.abs(a - b); if (t > Math.PI) t = TAU - t; const d = r / Math.tan(t / 2), s = [x1 + Math.cos(a) * d, y1 + Math.sin(a) * d], e = [x1 + Math.cos(b) * d, y1 + Math.sin(b) * d];
      add(s[0], s[1]); for (let i = 1; i <= 6; i++) { const u = i / 6, v = 1 - u, w = Math.SQRT1_2, z = v * v + 2 * w * v * u + u * u; add((v * v * s[0] + 2 * w * v * u * x1 + u * u * e[0]) / z, (v * v * s[1] + 2 * w * v * u * y1 + u * u * e[1]) / z); }
    },
    fill() {
      const c = colour(g.fillStyle), E = []; let y0 = 1e9, y1 = -1e9; paths.forEach(p => p.forEach((a, i) => { const b = p[(i + 1) % p.length]; if (a[1] === b[1]) return; E.push(a[1] < b[1] ? [a, b, 1] : [b, a, -1]); y0 = Math.min(y0, a[1], b[1]); y1 = Math.max(y1, a[1], b[1]); }));
      for (let y = Math.max(0, Math.ceil(y0 - 0.5)); y + 0.5 < y1 && y < cv.height; y++) {
        const X = []; for (const [a, b, d] of E) if (a[1] <= y + 0.5 && b[1] > y + 0.5) X.push([a[0] + (b[0] - a[0]) * (y + 0.5 - a[1]) / (b[1] - a[1]), d]); X.sort((a, b) => a[0] - b[0]);
        let w = 0; for (let i = 0; i + 1 < X.length; i++) { w += X[i][1]; if (w) for (let x = Math.max(0, Math.ceil(X[i][0] - 0.5)); x + 0.5 < X[i + 1][0] && x < cv.width; x++) dab((y * cv.width + x) * 4, c); }
      }
    },
    stroke() {
      const c = colour(g.strokeStyle), r = g.lineWidth * Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2])) / 2, seen = new Uint8Array(cv.width * cv.height);
      paths.forEach(p => { for (let i = 0; i + 1 < p.length; i++) { const [ax, ay] = p[i], [bx, by2] = p[i + 1], dx = bx - ax, dy = by2 - ay, l = dx * dx + dy * dy;
        for (let y = Math.max(0, Math.floor(Math.min(ay, by2) - r)); y <= Math.max(ay, by2) + r && y < cv.height; y++) for (let x = Math.max(0, Math.floor(Math.min(ax, bx) - r)); x <= Math.max(ax, bx) + r && x < cv.width; x++) { const u = l ? Math.max(0, Math.min(1, ((x + 0.5 - ax) * dx + (y + 0.5 - ay) * dy) / l)) : 0; if (Math.hypot(x + 0.5 - ax - dx * u, y + 0.5 - ay - dy * u) <= r && !seen[y * cv.width + x]) { seen[y * cv.width + x] = 1; dab((y * cv.width + x) * 4, c); } } } });
    },
    getImageData(x, y, w, h) { if (x || y || w !== cv.width || h !== cv.height) throw new Error('the whole canvas only'); return { data: bits(), width: w, height: h }; }
  };
  return g;
}
exports.canvas = () => { const cv = { width: 300, height: 150 }; let g = null; cv.getContext = () => g || (g = pen(cv)); return cv; };
