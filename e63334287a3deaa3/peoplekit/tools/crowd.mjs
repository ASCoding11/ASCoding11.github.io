#!/usr/bin/env node
/* The photo-real fans in the stands (../assets/crowd.webp, drawn by MK.crowd in ../../modelkit.js): ten of the kit's own people, each
 * photographed here in five poses by the kit itself.   BASE=http://127.0.0.1:8977 node crowd.mjs [out.webp]   (serve the repo first; needs Playwright)
 *
 * The sheet: ten columns (people), five rows (sitting, hands on knees, clapping, up with both arms in the air, standing about), twice over. The top half
 * is the person with a black shirt; the bottom half says how light a white shirt would be there (red; taken with a grey one, so the folds aren't burnt out) and where he is at all (green), so a
 * game gives every fan a shirt of his own: colour = top + shirt * red. One cell is 1.125 m by 2.25 m, from 0.45 m under the seat. */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright'), BASE = process.env.BASE || 'http://127.0.0.1:8977', OUT = process.argv[2] || path.join(path.dirname(fileURLToPath(import.meta.url)), '../assets/crowd.webp');
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
p.on('console', (m) => { if (m.type() === 'error') console.log(m.text().slice(0, 600)); }); p.on('pageerror', (e) => console.log(e.message));
await p.route('**/__crowd', (r) => r.fulfill({ contentType: 'text/html', body: '<!doctype html><script src="/lib/three/r187/three.min.js"></script><script src="/e63334287a3deaa3/modelkit.js"></script><script src="/e63334287a3deaa3/peoplekit/people.js"></script>' }));
await p.goto(BASE + '/__crowd');
const out = await p.evaluate(async () => {
  const T = THREE, W = 128, H = 256, SS = 3, ROWS = 5;
  const CAST = [['rolled', 'stubble'], ['blouse', 'coatf'], ['shirt', 'h_curly'], ['linen', 'quiff'], ['knit', 'knit'], ['wool', 'afro'], ['jacketf', 'leatherf'], ['linen', 'vest'], ['rolled', 'blond'], ['blouse', 'sheriff']];
  await RealPeople.load({ bodies: [...new Set(CAST.map((c) => c[0]))], heads: [...new Set(CAST.map((c) => c[1]))] });
  const r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setSize(W * SS, H * SS); r.setClearColor(0, 0);
  const s = new T.Scene(), key = new T.DirectionalLight('#fff4e4', 2.1); key.position.set(-1.2, 3, 2.6); s.add(key, new T.HemisphereLight('#dbe7ff', '#6d655c', 2.3)); r.shadowMap.enabled = true; key.castShadow = true; key.shadow.mapSize.set(1024, 1024); Object.assign(key.shadow.camera, { left: -1.2, right: 1.2, top: 1.6, bottom: -1.2, near: 0.1, far: 9 }); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.012;
  const cam = new T.OrthographicCamera(-0.5625, 0.5625, 1.125, -1.125, 0.1, 20), up = 0.13; cam.position.set(0, 0.675 + Math.sin(up) * 6, Math.cos(up) * 6); cam.lookAt(0, 0.675, 0);
  const N = CAST.length, cv = document.createElement('canvas'); cv.width = W * N; cv.height = H * ROWS * 2; const g = cv.getContext('2d', { willReadFrequently: true }), one = document.createElement('canvas'); one.width = W; one.height = H; const o1 = one.getContext('2d', { willReadFrequently: true });
  const img = g.createImageData(cv.width, cv.height), lin = (v) => ((v /= 255) <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4), srgb = (v) => 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.max(0, v) ** (1 / 2.4) - 0.055);
  const grab = () => { r.render(s, cam); o1.clearRect(0, 0, W, H); o1.imageSmoothingQuality = 'high'; o1.drawImage(r.domElement, 0, 0, W, H); return o1.getImageData(0, 0, W, H).data; };
  for (let k = 0; k < N; k++) {
    const [body, head] = CAST[k], tone = RealPeople.head[head].info.tone, skin = '#' + tone.map((v) => Math.round(v).toString(16).padStart(2, '0')).join(''), LEG = ['#343a47', '#2a2b2f', '#4a453b', '#3d4352', '#26282e'][k % 5];
    const men = ['#9c9c9c', '#000000'].map((c) => RealPeople.human({ h: [1.8, 1.68, 1.84, 1.77, 1.7, 1.82, 1.66, 1.75, 1.86, 1.7][k], body, head, skin, a: c, b: LEG }));
    for (let q = 0; q < ROWS; q++) {
      const shots = men.map((m) => {
        const B = m.B, w = (i) => Math.sin(k * 12.9 + i * 78.2 + q * 3.1) * 0.5, set = (n, x, y, z) => B[n].rotation.set(x, y || 0, z || 0); m.level = 0; m.live = () => {}; m.u.uFace.value.set(0.2, q === 3 ? 0.75 : q === 2 ? 0.25 : 0.03, q === 2 || q === 3 ? 0.7 : 0.15 + w(1) * 0.3, q === 2 || q === 3 ? 0.4 : 0); m.u.uGaze.value.set(w(2) * 0.3, -0.12, q === 3 ? 0.3 : 0, 1);
        for (const n in B) if (!/^[timrp][123]/.test(n)) B[n].rotation.set(0, 0, 0);
        m.g.rotation.y = w(3) * 0.5; m.root.position.set(0, 0, 0);
        const seat = 0.10, hipY = m.hipY, sit = q < 3;
        if (sit) { m.g.position.set(0, seat - hipY, -0.1); for (const S of ['L', 'R']) { const e = S === 'L' ? 1 : -1; set('th' + S, -1.48, 0, e * (0.12 + Math.abs(w(4)) * 0.2)); set('kn' + S, 1.45 + w(5) * 0.2); } }
        else { m.g.position.set(0, -0.45, -0.05); for (const S of ['L', 'R']) set('th' + S, 0.02, 0, (S === 'L' ? 1 : -1) * 0.08); }
        for (const S of ['L', 'R']) { const e = S === 'L' ? 1 : -1;
          if (q === 0) { set('sh' + S, -0.42, 0, e * 0.16); set('el' + S, -0.95, 0, -e * 0.25); }
          else if (q === 1) { set('sh' + S, -0.75, 0, e * 0.22); set('el' + S, -0.75, 0, -e * 0.2); }
          else if (q === 2) { set('sh' + S, -0.75, -e * 0.2, e * 0.12); set('el' + S, -1.5, 0, -e * 0.34); }
          else if (q === 4) { if (k % 3 === 0) { set('sh' + S, -0.45, -e * 0.45, e * 0.16); set('el' + S, -1.45, 0, -e * 0.75); } else { set('sh' + S, 0.05 + w(6) * 0.2, 0, e * 0.1); set('el' + S, -0.2 - Math.abs(w(8)) * 0.5); } }
          else { set('sh' + S, -2.75 + w(6) * 0.3, 0, e * (0.32 + w(7) * 0.2)); set('el' + S, -0.35 - Math.abs(w(8)) * 0.5); } }
        set('spine', q === 1 ? 0.32 : 0.04, 0, w(9) * 0.1); set('chest', q === 1 ? 0.16 : 0.03); set('head', (q === 1 ? -0.38 : q === 3 ? -0.12 : -0.02) + w(10) * 0.12, w(11) * 0.4, w(12) * 0.12);
        m.shadow(true, true); s.add(m.g); m.g.updateMatrixWorld(true); const d = grab(); s.remove(m.g); return d.slice(); });
      const [A, C] = shots;
      // (fill what is outside him with the nearest of his own colours, or the smaller copies of the picture get a dark edge)
      const col = new Float32Array(W * H * 3), sh = new Float32Array(W * H), al = new Float32Array(W * H); for (let i = 0; i < W * H; i++) { al[i] = C[i * 4 + 3] / 255; const a = al[i]; let d = 0; for (let c = 0; c < 3; c++) { const lo = lin(C[i * 4 + c]), hi = lin(A[i * 4 + c]); col[i * 3 + c] = lo; d += Math.max(0, hi - lo) / 3; } sh[i] = Math.min(1, d * 2.1); if (a < 0.02) sh[i] = 0; }
      let on = Uint8Array.from(al, (v) => (v > 0.6 ? 1 : 0)); for (let n = 0; n < 18; n++) { const nx = on.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (on[i]) continue; let m = 0, c0 = 0, c1 = 0, c2 = 0, s0 = 0; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= W || Y >= H || !on[Y * W + X]) continue; const j = Y * W + X; m++; c0 += col[j * 3]; c1 += col[j * 3 + 1]; c2 += col[j * 3 + 2]; s0 += sh[j]; } if (m) { col[i * 3] = c0 / m; col[i * 3 + 1] = c1 / m; col[i * 3 + 2] = c2 / m; sh[i] = s0 / m; nx[i] = 1; } } on = nx; }
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, t = ((q * H + y) * cv.width + k * W + x) * 4, u = (((q + ROWS) * H + y) * cv.width + k * W + x) * 4; for (let c = 0; c < 3; c++) img.data[t + c] = srgb(col[i * 3 + c]); img.data[t + 3] = 255; img.data[u] = srgb(sh[i]); img.data[u + 1] = al[i] * 255; img.data[u + 2] = 0; img.data[u + 3] = 255; }
    }
  }
  g.putImageData(img, 0, 0); return cv.toDataURL('image/webp', 0.84);
});
fs.writeFileSync(OUT, Buffer.from(out.split(',')[1], 'base64')); console.log(OUT, Math.round(fs.statSync(OUT).size / 1000) + ' KB'); await b.close();
