/*
 * Long Hunt: the places. LH.makeWorld(THREE, MK, renderer) -> W. W.build(def, quality) makes one hunt's land from a seed:
 * a 256 x 256 grid of 3.2 m squares in front of the hide (the player never leaves it, and looks toward -z), a coarser ring
 * of hills and mountains behind it, water, trees, rocks, grass, sky and weather.
 *
 * A phone needs seconds for one, so it can be made a bit at a time while another is on the screen: W.ahead(def, quality)
 * says which land comes next, W.work(ms) makes a bit of it (true once it's whole) and W.build puts it up (making whatever is
 * still missing). make() is a generator; what it writes to (S: this file's own variables, W's fields and the shared
 * uniforms) is swapped in for each bit and out again after it, so the land on the screen never notices.
 *
 * What keeps it cheap: trees past TREE_NEAR metres are pictures of the same trees on three crossed cards (baked once per
 * hunt); the sun's shadows of trees are painted into one picture over the ground (SH); only animals cast real shadows; and
 * grass exists only where you are looking: a fan of tufts placed by the graphics card from the player's own angle and
 * distance, so the same few thousand cover your feet or, through the scope, a clearing 400 m away.
 */
(function () {
'use strict';
window.LH = window.LH || {};
LH.makeWorld = function (T, MK, renderer) {
const PI = Math.PI, TAU = PI * 2, { clamp, lerp, smooth, mix } = MK;
const CELL = 3.2, GN = 256, X0 = -GN * CELL / 2, Z0 = -760, SIZE = GN * CELL, TREE_NEAR = 210;
const V3 = (c) => { const q = MK.rgb(c); return new T.Vector3(q[0], q[1], q[2]); };

// ---------- what every surface shares: haze that turns gold toward the sun, and the thermal scope ----------
const FU = { uFogA: { value: new T.Vector3() }, uFogB: { value: new T.Vector3() }, uFogK: { value: .001 }, uFogH: { value: .01 }, uSun: { value: new T.Vector3(0, 1, 0) }, uThermal: { value: 0 }, uTime: { value: 0 }, uWind: { value: new T.Vector2(1, 0) } };
LH.FU = FU;
const FOG = `uniform vec3 uFogA, uFogB, uSun; uniform float uFogK, uFogH;
  vec3 lhFog(vec3 col, vec3 wd, float d, float y){ float h = exp(-max(y, 0.) * uFogH), f = 1. - exp(-d * uFogK * h); vec3 fc = mix(uFogA, uFogB, pow(clamp(dot(normalize(vec3(wd.x, wd.y * .4, wd.z)), uSun), 0., 1.), 5.)); return mix(col, fc, f); }\n`;
const HOT = `if (uThermal > .5) { float lum = dot(gl_FragColor.rgb, vec3(.3, .55, .15)); gl_FragColor.rgb = vec3(.02, .028, .04) + vec3(.26, .3, .36) * sqrt(lum) * .8; }`;
LH.fogPatch = function (s, cold) {
  Object.assign(s.uniforms, { uFogA: FU.uFogA, uFogB: FU.uFogB, uFogK: FU.uFogK, uFogH: FU.uFogH, uSun: FU.uSun }); if (cold) s.uniforms.uThermal = FU.uThermal;
  s.fragmentShader = FOG + (cold ? 'uniform float uThermal;\n' : '') + s.fragmentShader.replace('#include <tonemapping_fragment>', `{ vec3 wd = (vec4(-vViewPosition, 0.) * viewMatrix).xyz; float fd = length(wd); gl_FragColor.rgb = lhFog(gl_FragColor.rgb, wd / fd, fd, (cameraPosition.y + wd.y) * .5); }\n#include <tonemapping_fragment>`);
  if (cold) s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', '#include <dithering_fragment>\n' + HOT);
};

// ---------- noise ----------
let PT = new Float32Array(65536);
function seedNoise(seed) { const r = MK.rand(seed * 7919 + 13); for (let i = 0; i < 65536; i++) PT[i] = r(); }
function vn(x, z) { const i = Math.floor(x), j = Math.floor(z); let a = x - i, b = z - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b); const I = i & 255, J = (j & 255) << 8, I2 = (i + 1) & 255, J2 = ((j + 1) & 255) << 8, p = PT[I | J], q = PT[I2 | J], r = PT[I | J2], s = PT[I2 | J2]; return p + (q - p) * a + (r - p + (p - q - r + s) * a) * b; }
function fbm(x, z, o) { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { // (vn, written out: this is most of the work of making a land)
  const fi = Math.floor(x), fj = Math.floor(z); let u = x - fi, v = z - fj; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const I = fi & 255, J = (fj & 255) << 8, I2 = (fi + 1) & 255, J2 = ((fj + 1) & 255) << 8, p = PT[I | J], q = PT[I2 | J], r = PT[I | J2], e = PT[I2 | J2]; s += a * (p + (q - p) * u + (r - p + (p - q - r + e) * u) * v); n += a; a *= .5; const t = x * 1.62 + z * 1.18 + 17.3; z = z * 1.62 - x * 1.18 + 9.1; x = t; } return s / n; }
const ridged = (x, z, o) => { let s = 0, a = .5, n = 0; for (let i = 0; i < o; i++) { const v = 1 - Math.abs(vn(x, z) * 2 - 1); s += a * v * v; n += a; a *= .5; x = x * 2.03 + 5.1; z = z * 2.03 + 3.7; } return s / n; };

// ---------- the four places ----------
// top: how high the hide stands; far, side: how much the land rises beyond and beside; amp: bumps; lake: [x, z, radius, stretch]
const PLACES = {
  alder: { name: 'Alder Valley', top: 25, far: 84, side: 40, amp: 7, lake: [70, -215, 62, 1.5], ground: { a: '#6d7434', b: '#8c8343', dirt: '#6b5136', rock: '#77736a', low: '#4f5e2c' }, grass: { c1: '#7b8438', c2: '#b19c4e', h: .5, dens: 1, flower: '#e9d9a6' }, trees: [['pine', .55], ['oak', .3], ['birch', .15]], leaf: ['#7f5210', '#96701a', '#5f6220', '#7c3d10', '#a58322'], spacing: 6.2, forest: .5, bush: '#7d7a35', birds: 'wood', peaks: { h: 430, snow: .8, rock: '#6d7683' } },
  plains: { name: 'Amber Plains', top: 19, far: 26, side: 14, amp: 5, lake: [-55, -190, 44, 1.7], ground: { a: '#b18d47', b: '#c9a862', dirt: '#a56f3f', rock: '#9b7a5a', low: '#8f8140' }, grass: { c1: '#b8954a', c2: '#e2c67c', h: .62, dens: 1, flower: '#f0dca0' }, trees: [['acacia', .8], ['thorn', .2]], leaf: ['#66702f', '#7c7d35', '#596a2c'], spacing: 21, forest: .3, bush: '#8c8240', birds: 'plains', peaks: { h: 210, snow: 2, rock: '#8d6f63' } },
  frost: { name: 'Frostjaw Ridge', top: 36, far: 150, side: 90, amp: 13, lake: null, ledges: 1, ground: { a: '#e4eaf0', b: '#f3f6f9', dirt: '#8d8a86', rock: '#686c74', low: '#d4dde6' }, grass: { c1: '#9b8a62', c2: '#cbbd92', h: .36, dens: .5, keep: 1, flower: '#e8e2d0' }, trees: [['snowpine', 1]], leaf: ['#ffffff'], spacing: 8.5, forest: .56, bush: '#8b8a6c', snow: 1, birds: 'ridge', peaks: { h: 760, snow: .1, rock: '#5f6b7c' } },
  marsh: { name: 'Blackwater Marsh', top: 13, far: 12, side: 9, amp: 3.4, lake: [10, -170, 80, 2.0], pools: 1, ground: { a: '#5c6236', b: '#7a7443', dirt: '#4b4030', rock: '#5f5b50', low: '#3f4a2b' }, grass: { c1: '#6b7440', c2: '#a89a5c', h: .8, dens: 1, flower: '#5a3f26', reeds: 1 }, trees: [['cypress', .75], ['oak', .25]], leaf: ['#5b6b35', '#6f7a3d', '#4d5f33'], spacing: 10, forest: .5, bush: '#5d6738', birds: 'marsh', peaks: { h: 120, snow: 2, rock: '#5d6a66' } }
};
// sun: [compass from straight ahead, height] in degrees; sky: top, middle, haze away from the sun, haze toward it
const TIMES = {
  dawn: { sun: [58, 9], light: '#ffc288', k: 1.75, amb: ['#9db6dc', '#5d5444', .5], sky: ['#5d86b8', '#a9bfd0', '#b9c4cc', '#ffd6a0'], fog: 1.15, cloud: [.42, '#ffe3c4', '#93a2b8'] },
  day: { sun: [-62, 48], light: '#fff3dc', k: 1.6, amb: ['#abc6ea', '#6f6a50', .52], sky: ['#3e76b8', '#86b1da', '#c3d5e2', '#e9ead8'], fog: .85, cloud: [.45, '#ffffff', '#a7b8cc'] },
  gold: { sun: [-52, 14], light: '#ffbe7c', k: 1.55, amb: ['#a0b0d6', '#6b573c', .48], sky: ['#4c74ab', '#b5b9c0', '#d7bf9f', '#ffc77a'], fog: 1.05, cloud: [.4, '#ffdcae', '#9d94a6'] },
  grey: { sun: [40, 40], light: '#e6ecf2', k: .62, amb: ['#c3ced9', '#8a8b86', .8], sky: ['#8d9baa', '#aab6c1', '#c3ccd4', '#d2d8dc'], fog: 1.9, cloud: [.95, '#d5dce3', '#98a5b2'] },
  dusk: { sun: [48, 6], light: '#ffa878', k: 1.2, amb: ['#8a9ac8', '#4d4744', .5], sky: ['#2e4677', '#7a7ba2', '#a88f9c', '#ff9d62'], fog: 1.3, cloud: [.5, '#ff9f78', '#5a5a7c'] },
  night: { sun: [-40, 34], light: '#a9c2ee', k: .6, amb: ['#6a83b4', '#2a313c', .42], sky: ['#0a1124', '#182542', '#26395a', '#3c5478'], fog: 1.1, cloud: [.3, '#33466a', '#0d1526'], night: 1 }
};

// ---------- pictures made in code ----------
const rnd = MK.rand(4242);
function pic(w, h, draw, o) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; o = o || {}; const g = c.getContext('2d', { willReadFrequently: !!o.read }); const px = draw(g, w, h); let t; if (px) { t = new T.DataTexture(px, w, h, T.RGBAFormat, T.UnsignedByteType); t.flipY = true; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.magFilter = T.LinearFilter; t.needsUpdate = true; } else t = new T.CanvasTexture(c);
  if (!o.data) t.encoding = T.sRGBEncoding; if (o.wrap) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = Math.min(o.an || 4, renderer.capabilities.getMaxAnisotropy()); return t;
}
const css = (c, a) => { const k = new T.Color(c); return 'rgba(' + Math.round(k.r * 255) + ',' + Math.round(k.g * 255) + ',' + Math.round(k.b * 255) + ',' + (a == null ? 1 : a) + ')'; };
const shadeHex = (c, d) => { const k = new T.Color(c); const f = (v) => clamp(v + d, 0, 1); return '#' + new T.Color(f(k.r), f(k.g), f(k.b)).getHexString(); };
// see-through edges of a leaf picture go black when it shrinks, so the empty pixels take the leaf colour. A canvas can't hold that (it forgets the colour of empty pixels), so the pixels themselves become the texture.
function bleed(g, w, h, col) { const d = g.getImageData(0, 0, w, h), q = d.data, k = new T.Color(col), r = k.r * 255, gg = k.g * 255, b = k.b * 255; for (let i = 0; i < q.length; i += 4) { const a = q[i + 3] / 255; if (a < .98) { q[i] = q[i] * a + r * (1 - a); q[i + 1] = q[i + 1] * a + gg * (1 - a); q[i + 2] = q[i + 2] * a + b * (1 - a); } } return new Uint8Array(q.buffer); }
const kept = {}, once = (k, f) => kept[k] || (kept[k] = f()); // the pictures of leaves and grass: painted once each, kept for the next hunt (a dozen in all, about 6 MB)
const texPine = (snow) => once('pine' + snow, () => pic(256, 512, (g, w, h) => {
  g.lineCap = 'round'; const twig = (x, y, a, len, dep) => { const ex = x + Math.cos(a) * len, ey = y + Math.sin(a) * len; g.strokeStyle = '#4a3a2a'; g.lineWidth = dep ? 2 : 5; g.beginPath(); g.moveTo(x, y); g.lineTo(ex, ey); g.stroke(); const n = Math.floor(len / 3.2); for (let i = 1; i <= n; i++) { const t = i / n, px = lerp(x, ex, t), py = lerp(y, ey, t); for (const s of [-1, 1]) { const na = a + s * (.75 + rnd() * .35), nl = 15 + rnd() * 9; g.strokeStyle = snow && rnd() < .3 ? css(rnd() < .5 ? '#eef4f8' : '#c3d3de') : shadeHex(snow ? '#31493c' : rnd() < .4 ? '#4a6335' : '#30482a', (rnd() - .5) * .1); g.lineWidth = 2.6; g.beginPath(); g.moveTo(px, py); g.lineTo(px + Math.cos(na) * nl, py + Math.sin(na) * nl); g.stroke(); } } };
  twig(w / 2, h - 6, -PI / 2, h - 40, 0); for (let i = 0; i < 11; i++) { const t = i / 11, y = h - 50 - t * (h - 110), l = (1 - t * .8) * w * .46; twig(w / 2, y, -PI / 2 - .95, l, 1); twig(w / 2, y - 9, -PI / 2 + .95, l, 1); }
  return bleed(g, w, h, snow ? '#5f7a72' : '#33492a');
}, { read: 1 }));
const texLeaf = (cols, small) => once(cols + '' + small, () => pic(256, 256, (g, w, h) => {
  for (let i = 0; i < (small ? 620 : 330); i++) { const a = rnd() * TAU, r = Math.pow(rnd(), .62) * w * .46, x = w / 2 + Math.cos(a) * r, y = h / 2 + Math.sin(a) * r * .92, s = small ? 4 + rnd() * 4 : 8 + rnd() * 9; g.save(); g.translate(x, y); g.rotate(rnd() * TAU); g.fillStyle = shadeHex(cols[Math.floor(rnd() * cols.length)], (rnd() - .55) * .22 - (i < 120 ? .1 : 0)); g.beginPath(); g.ellipse(0, 0, s, s * .52, 0, 0, TAU); g.fill(); g.restore(); }
  return bleed(g, w, h, shadeHex(cols[0], -.05));
}, { read: 1 }));
const texGrass = (p) => once('grass' + p.c1 + p.c2, () => pic(512, 256, (g, w, h) => {
  for (let k = 0; k < 4; k++) { const cx = 64 + k * 128, reeds = p.reeds && k === 3; g.save(); g.beginPath(); g.rect(k * 128, 0, 128, h); g.clip();
    for (let i = 0; i < (reeds ? 13 : 30); i++) { const x = cx + (rnd() - .5) * (reeds ? 74 : 60), len = h * (reeds ? .72 + rnd() * .26 : .42 + rnd() * .5), bend = (rnd() - .5) * (reeds ? 34 : 86), wd = reeds ? 3.4 : 2.6 + rnd() * 2.2, c = MKhex(p.c1, p.c2, Math.pow(rnd(), 1.2)); const gr = g.createLinearGradient(0, h, 0, h - len); gr.addColorStop(0, shadeHex(c, -.16)); gr.addColorStop(.5, c); gr.addColorStop(1, shadeHex(c, .12)); g.fillStyle = gr; g.beginPath(); g.moveTo(x - wd, h); g.quadraticCurveTo(x + bend * .2 - wd * .6, h - len * .6, x + bend, h - len); g.quadraticCurveTo(x + bend * .2 + wd * .6, h - len * .6, x + wd, h); g.fill();
      if (reeds && i % 2) { g.strokeStyle = p.flower; g.lineWidth = 7; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + bend * .86, h - len * .97); g.lineTo(x + bend * .72, h - len * .84); g.stroke(); } else if (!reeds && k === 2 && i % 7 === 0) { g.fillStyle = p.flower; g.beginPath(); g.ellipse(x + bend, h - len, 3.4, 7, bend * .01, 0, TAU); g.fill(); } }
    g.restore(); }
  return bleed(g, w, h, MKhex(p.c1, p.c2, .4));
}, { an: 2, read: 1 }));
function MKhex(a, b, t) { const p = new T.Color(a), q = new T.Color(b); return '#' + p.lerp(q, t).getHexString(); }
// ground detail: r soft blotches, g short blades and grit, b cracks; it tiles
let detail = null;
function* texDetail() { if (detail) return detail; const n = 512, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), d = g.createImageData(n, n), P = new Float32Array(65536), r = MK.rand(99); for (let i = 0; i < 65536; i++) P[i] = r();
  // smooth noise with f bumps across the picture, a whole row at a time: row(y) fills o[0..n)
  const layer = (f) => { const o = new Float64Array(n), I = new Uint16Array(n), I2 = new Uint16Array(n), A = new Float64Array(n); for (let x = 0; x < n; x++) { const q = x * (f / n), i = Math.floor(q); let a = q - i; A[x] = a * a * (3 - 2 * a); I[x] = i % f; I2[x] = (i + 1) % f; }
    return { o, row(y) { const q = y * (f / n), j = Math.floor(q); let b = q - j; b = b * b * (3 - 2 * b); const J = (j % f) * 256, J2 = ((j + 1) % f) * 256; for (let x = 0; x < n; x++) { const i = I[x], e = I2[x], a = A[x], p = P[i + J & 65535], s = P[i + J2 & 65535], u = p + (P[e + J & 65535] - p) * a, v = s + (P[e + J2 & 65535] - s) * a; o[x] = u + (v - u) * b; } } }; };
  const Ls = [5, 13, 37, 96, 60, 128, 250, 9, 24].map(layer), [l0, l1, l2, l3, l4, l5, l6, l7, l8] = Ls.map((l) => l.o);
  for (let y = 0; y < n; y++) { if (y % 32 === 31) yield; for (const l of Ls) l.row(y); for (let x = 0; x < n; x++) { const k = (y * n + x) * 4, a = l0[x] * .4 + l1[x] * .3 + l2[x] * .2 + l3[x] * .1, b = l4[x] * .3 + l5[x] * .35 + l6[x] * .35, e = Math.abs(l7[x] * .6 + l8[x] * .4 - .5) * 2; d.data[k] = a * 255; d.data[k + 1] = b * 255; d.data[k + 2] = clamp(e * 2.4, 0, 1) * 255; d.data[k + 3] = 255; } }
  yield;
  g.putImageData(d, 0, 0); g.lineWidth = 1; g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5200; i++) { const x = r() * n, y = r() * n, a = (r() - .5) * 1.4 - PI / 2, l = 4 + r() * 9; g.strokeStyle = 'rgba(0,' + (r() < .5 ? 70 : 34) + ',0,1)'; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
  detail = new T.CanvasTexture(c); detail.wrapS = detail.wrapT = T.RepeatWrapping; detail.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy()); return detail; }

// ---------- trees ----------
// Cards: flat pictures of branches or leaves, with normals pointing out from the middle of the crown so it lights as one soft mass.
class Cards {
  constructor() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; this.s = []; }
  add(o, u, v, uv, mid, dark, sway) { const b = this.p.length / 3; for (const [a, e] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const x = o[0] + u[0] * a + v[0] * e, y = o[1] + u[1] * a + v[1] * e, z = o[2] + u[2] * a + v[2] * e; this.p.push(x, y, z); let nx = x - mid[0], ny = (y - mid[1]) * .8 + mid[3] * .45, nz = z - mid[2]; const l = Math.hypot(nx, ny, nz) || 1; this.n.push(nx / l, ny / l, nz / l); const k = clamp(dark + (1 - dark) * smooth(.1, 1, Math.hypot(nx, ny, nz) / mid[3]), 0, 1); this.c.push(k, k, k); this.uv.push((a + 1) / 2 * (uv[2] - uv[0]) + uv[0], e * (uv[3] - uv[1]) + uv[1]); this.s.push(sway * (.3 + e * .7)); } this.i.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  geo() { const g = new T.BufferGeometry(), A = (n, a, k) => g.setAttribute(n, new T.BufferAttribute(new Float32Array(a), k)); A('position', this.p, 3); A('normal', this.n, 3); A('uv', this.uv, 2); A('color', this.c, 3); A('sway', this.s, 1); g.setIndex(this.i); return g; }
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], sc = (a, k) => [a[0] * k, a[1] * k, a[2] * k], un = (a) => sc(a, 1 / (Math.hypot(a[0], a[1], a[2]) || 1));
function treeModel(kind, seed) { // -> { leaves, wood, h (metres), r (trunk), top: where the crown starts, w: crown radius }
  const r = MK.rand(seed), C = new Cards(), W = []; let H, R, bark = '#5f4c3a', cw;
  const limb = (pts, rad, seg) => W.push(MK.paint(MK.tube(pts, rad, seg || 6), (x, y, z) => mix(bark, '#1c1510', .3 + .3 * MK.noise(3)(x * 6, y * 1.6, z * 6))));
  if (kind === 'pine' || kind === 'snowpine') {
    H = 13 + r() * 4; R = .2; cw = 2.7 + r() * .8; const n = 19; limb([[0, -.4, 0], [0, H * .5, 0], [0, H * .97, 0]], [.24, .15, .03], 7);
    for (let t = 0; t < n; t++) { const u = t / (n - 1), y = lerp(H * .13, H * .95, u), L = cw * lerp(1.12, .24, Math.pow(u, .95)) * (.8 + r() * .36), m = Math.round(lerp(6, 4, u)), a0 = r() * TAU; for (let j = 0; j < m; j++) { const a = a0 + j / m * TAU + (r() - .5) * .4, dr = lerp(-.42, .5, Math.pow(u, 1.6)) + (r() - .5) * .2, d = un([Math.cos(a), dr, Math.sin(a)]), side = un([-Math.sin(a), 0, Math.cos(a)]), up = cross(side, d), wd = Math.max(L * .4, .42), mid = [0, y - L * .25, 0, L * 1.05]; C.add([0, y, 0], sc(side, wd), sc(d, L), [0, 0, 1, 1], mid, .34, .12); C.add([d[0] * L * .1, y - L * .02, d[2] * L * .1], sc(un([up[0] + side[0] * .5, up[1] + side[1] * .5, up[2] + side[2] * .5]), wd * .62), sc(d, L * .92), [0, 0, 1, 1], mid, .34, .12); } }
    C.add([-0, H * .86, 0], [.3, 0, 0], [0, H * .16, 0], [.1, .3, .9, 1], [0, H * .8, 0, 1], .7, .1); C.add([0, H * .86, 0], [0, 0, .3], [0, H * .16, 0], [.1, .3, .9, 1], [0, H * .8, 0, 1], .7, .1);
  } else if (kind === 'acacia') {
    H = 7 + r() * 2.4; R = .2; cw = 4.6 + r() * 1.6; bark = '#6b5641'; const top = H * .8, l = (r() - .5) * 1.2; limb([[0, -.3, 0], [l * .4, H * .3, .1], [l, H * .48, 0]], [.27, .19, .15], 7);
    const n = 6; for (let i = 0; i < n; i++) { const a = i / n * TAU + r() * .6, q = cw * (.45 + r() * .3); limb([[l, H * .46, 0], [l + Math.cos(a) * q * .5, H * .64, Math.sin(a) * q * .5], [l + Math.cos(a) * q, top, Math.sin(a) * q]], [.11, .07, .03], 5); }
    for (let i = 0; i < 46; i++) { const a = r() * TAU, q = Math.sqrt(r()) * cw, x = l + Math.cos(a) * q, z = Math.sin(a) * q, y = top + (1 - q * q / cw / cw) * H * .13 + (r() - .5) * .35, s = 1.0 + r() * .7, t = (r() - .5) * .7, u = un([Math.cos(a * 3), t * .4, Math.sin(a * 3)]), v = un([-u[2], .25 + r() * .5, u[0]]); C.add([x - v[0] * s, y - v[1] * s * .5, z - v[2] * s], sc(u, s), sc(v, s * 1.7), [0, 0, 1, 1], [l, top - 1.6, 0, cw * .8], .5, .16); }
  } else if (kind === 'thorn' || kind === 'bush') {
    H = kind === 'thorn' ? 3 : 1.5; R = .08; cw = H * .62; limb([[0, -.2, 0], [.1, H * .3, 0], [.05, H * .6, .1]], [.07, .05, .02], 5);
    for (let i = 0; i < 16; i++) { const a = r() * TAU, e = r() * 1.4, q = cw * .62, s = H * .34, c = [Math.cos(a) * Math.cos(e) * q, H * .34 + Math.sin(e) * H * .4, Math.sin(a) * Math.cos(e) * q], d = un([c[0], c[1] - H * .3, c[2]]), u = un(cross(d, [0, 1, .01])), v = cross(u, d); C.add([c[0] - v[0] * s, c[1] - v[1] * s, c[2] - v[2] * s], sc(u, s), sc(v, s * 2), [0, 0, 1, 1], [0, H * .3, 0, cw], .45, .12); }
  } else {
    const cyp = kind === 'cypress', birch = kind === 'birch'; H = cyp ? 15 + r() * 4 : birch ? 11 + r() * 2 : 10 + r() * 3.4; R = cyp ? .34 : birch ? .14 : .26; cw = cyp ? 3.0 : birch ? 2.2 : 4.4 + r() * 1.0; bark = cyp ? '#6e655a' : birch ? '#d6d0c4' : '#5b4938';
    const l = (r() - .5) * .8, base = cyp ? .4 : birch ? .28 : .22; limb([[0, -.4, 0], [0, H * .06, 0], [l * .3, H * .3, 0], [l * .7, H * .62, 0], [l, H * .92, 0]], cyp ? [.95, .5, .3, .2, .05] : [R * 1.6, R * 1.1, R, R * .7, .04], 8);
    const m = cyp ? 9 : 8, br = []; for (let i = 0; i < m; i++) { const a = i * 2.4 + r(), y0 = H * lerp(base, cyp ? .84 : .74, i / m), q = cw * (.5 + r() * .3) * (cyp ? 1.25 - i / m * .8 : Math.sin(PI * (.25 + .6 * i / m))), y1 = y0 + H * (cyp ? .05 : .13); br.push([l + Math.cos(a) * q, y1, Math.sin(a) * q]); limb([[l * y0 / H, y0, 0], [l * .7 + Math.cos(a) * q * .5, lerp(y0, y1, .65), Math.sin(a) * q * .5], br[i]], [R * .42, R * .26, .03], 5); }
    const lobes = br.map((b) => [b[0], b[1] + H * .03, b[2], cw * (cyp ? .46 : .47) * (.85 + r() * .35)]); if (!cyp) lobes.push([l, H * .86, 0, cw * .5], [l, H * .68, 0, cw * .62]); else lobes.push([l, H * .93, 0, cw * .4]);
    const cy = H * .62, big = cyp ? .9 : birch ? .78 : 1.12; for (const b of lobes) { const n = cyp ? 5 : birch ? 6 : 8; for (let i = 0; i < n; i++) { const a = r() * TAU, e = Math.asin(clamp(r() * 1.6 - .55, -1, 1)), q = b[3] * (.35 + .5 * r()), d = [Math.cos(a) * Math.cos(e), Math.sin(e), Math.sin(a) * Math.cos(e)], s = big * (.75 + r() * .5), c = [b[0] + d[0] * q, b[1] + d[1] * q * .85, b[2] + d[2] * q], w = un([d[0] + (r() - .5) * 1.2, d[1] + (r() - .5) * 1.2, d[2] + (r() - .5) * 1.2]), u = un(cross(w, [.01, 1, 0])), v = cross(u, w); C.add([c[0] - v[0] * s, c[1] - v[1] * s, c[2] - v[2] * s], sc(u, s), sc(v, s * 2), [0, 0, 1, 1], [lerp(b[0], l, .35), lerp(b[1], cy, .3), b[2] * .65, b[3] * 1.5], .36, .22); } }
    if (cyp) for (let i = 0; i < 18; i++) { const b = br[i % m], x = b[0] * (.4 + r() * .7), z = b[2] * (.4 + r() * .7), a = r() * PI, L = 1.4 + r() * 1.8; C.add([x, b[1] + .2, z], [Math.cos(a) * .32, 0, Math.sin(a) * .32], [0, -L, 0], [.3, .3, .7, .7], [l, b[1] + 3, 0, 5], .55, .5); }
  }
  const wood = MK.join(W); wood.deleteAttribute('surf'); return { leaves: C.geo(), wood, h: H, r: R, w: cw };
}
function foliage(map, o) { // leaves, grass cards and the far pictures: sway in the wind, glow a little when the sun is behind them
  o = o || {}; const m = new T.MeshLambertMaterial({ map, vertexColors: true, side: T.DoubleSide, alphaTest: o.cut || .42, alphaToCoverage: true });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, { uTime: FU.uTime, uWind: FU.uWind, uSunC: SUNC }); LH.fogPatch(s, true);
    s.vertexShader = 'attribute float sway; uniform float uTime; uniform vec2 uWind;\n' + s.vertexShader.replace('#include <project_vertex>', `
      vec4 wp = vec4(transformed, 1.);
      #ifdef USE_INSTANCING
        wp = instanceMatrix * wp;
      #endif
      { float ph = uTime * 1.7 + wp.x * .21 + wp.z * .17; vec2 w = uWind * (.5 + .5 * sin(ph) + .25 * sin(ph * 2.7 + wp.y)); wp.xz += w * sway; }
      vec4 mvPosition = viewMatrix * modelMatrix * wp; gl_Position = projectionMatrix * mvPosition;`);
    s.fragmentShader = 'uniform vec3 uSunC;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', T.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0')).replace('#include <alphatest_fragment>', (o.far ? 'diffuseColor.rgb /= max(diffuseColor.a, .04);\n' : '') + '{ float mip = max(0., log2(max(length(dFdx(vMapUv * 256.)), length(dFdy(vMapUv * 256.))))); diffuseColor.a *= 1. + mip * .2; }\n#include <alphatest_fragment>')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n { vec3 vw = (vec4(normalize(-vViewPosition), 0.) * viewMatrix).xyz; float b = pow(clamp(dot(vw, uSun), 0., 1.), 3.); totalEmissiveRadiance += diffuseColor.rgb * uSunC * (b * .85 + .05); }');
  };
  m.customProgramCacheKey = () => 'lh-leaf' + (o.far ? 1 : 0); return m;
}
const SUNC = { value: new T.Vector3(1, 1, 1) };
function plain(o) { const m = new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, o)); m.onBeforeCompile = (s) => { LH.fogPatch(s, true); }; m.customProgramCacheKey = () => 'lh-plain'; return m; }
// the same trees as pictures: each kind drawn once, straight on, into one strip
function bake(models, mats, n, S) {
  const rt = new T.WebGLRenderTarget(S * n, S * 2, { generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter, samples: 4 }), sc0 = new T.Scene(), cam = new T.OrthographicCamera(-1, 1, 1, 0, .1, 60), old = [renderer.toneMapping, renderer.getRenderTarget(), renderer.outputEncoding, renderer.autoClear];
  const f0 = FU.uFogK.value, t0 = FU.uThermal.value, s0 = SUNC.value.clone(); FU.uFogK.value = 0; FU.uThermal.value = 0; SUNC.value.set(0, 0, 0); renderer.toneMapping = T.NoToneMapping; renderer.outputEncoding = T.LinearEncoding; renderer.autoClear = false;
  sc0.add(new T.AmbientLight(0xffffff, 1)); rt.texture.anisotropy = 4; renderer.setRenderTarget(rt); renderer.setClearColor(0x000000, 0); renderer.clear();
  models.forEach((M, i) => { const g = new T.Group(), a = new T.Mesh(M.wood, mats.wood), b = new T.Mesh(M.leaves, mats.leaf[M.tex]); g.add(a, b); sc0.add(g); const w = M.span; cam.left = -w; cam.right = w; cam.top = M.h * 1.04; cam.bottom = 0; cam.position.set(0, 0, 30); cam.updateProjectionMatrix(); rt.viewport.set(S * i, 0, S, S * 2); rt.scissor.set(S * i, 0, S, S * 2); rt.scissorTest = true; renderer.setRenderTarget(rt); renderer.render(sc0, cam); sc0.remove(g); });
  rt.scissorTest = false; rt.viewport.set(0, 0, S * n, S * 2); renderer.setRenderTarget(old[1]); renderer.toneMapping = old[0]; renderer.outputEncoding = old[2]; renderer.autoClear = old[3]; FU.uFogK.value = f0; FU.uThermal.value = t0; SUNC.value.copy(s0); return rt;
}

// ---------- the world ----------
const W = { PLACES, TIMES, scene: new T.Scene(), CELL, eye: new T.Vector3(), group: null, trees: [], spots: [], sunDir: FU.uSun.value, lightDir: new T.Vector3() };
const HN = (GN + 1) * (GN + 1); let H = new Float32Array(HN), MASK = null;
const ENVS = {}; // one small sky for reflections per place and time of day
let P, D, TM, rawH;
function makeHeight(p, seed) {
  const o = seed * 13.7 % 200, lk = p.lake ? [p.lake[0] * (seed % 2 ? 1 : -1) * (.6 + (seed * .37 % 1) * .8), p.lake[1] - (seed * .61 % 1) * 70, p.lake[2], p.lake[3]] : null; W.lake = lk;
  return (x, z) => {
    const d = Math.hypot(x, z), away = -z * .92 + Math.abs(x) * .3, ax = Math.abs(x);
    let y = 2.2 + (fbm(x * .011 + o, z * .011, 4) - .42) * p.amp * 2.2 + (fbm(x * .05 + 40, z * .05 + o, 2) - .5) * p.amp * .22;
    y += Math.pow(smooth(200, 700, away), 1.25) * p.far * (.7 + .6 * fbm(x * .006 + 9, z * .006 + o, 3)) + smooth(150, 420, ax) * p.side * (.5 + fbm(x * .008, z * .008 + 31, 3));
    if (p.ledges) { const c = ridged(x * .006 + o, z * .006, 4); y += c * c * 34 * smooth(150, 420, away); const st = 11, of = fbm(x * .013 + 3, z * .013 + 8, 2) * 14; y += of; const q = y / st, fl = Math.floor(q); y = lerp(y, (fl + smooth(.25, .8, q - fl)) * st, .55 * smooth(130, 260, d)) - of; }
    if (p.pools) { const m = fbm(x * .017 + 70, z * .017 + o, 3); y = lerp(y, y - 4.6, smooth(.5, .62, m) * smooth(50, 90, d) * (1 - smooth(300, 480, away))); }
    if (lk) { const e = Math.hypot((x - lk[0]) / lk[3], z - lk[1]) / lk[2] + (fbm(x * .03, z * .03 + o, 2) - .5) * .5; y = lerp(y, -2.6, 1 - smooth(.72, 1.18, e)); }
    if (y < 1.1 && !(lk || p.pools)) y = 1.1 + (y - 1.1) * .1;
    const k = 1 - smooth(4, p.top * 2 + 12, d); return lerp(y, p.top + (d > 9 ? (fbm(x * .06, z * .06, 2) - .5) * 2 : 0), k);
  };
}
function h(x, z) { // exactly the drawn surface: the same triangles as the mesh
  const fx = (x - X0) / CELL, fz = (z - Z0) / CELL; if (fx < 0 || fz < 0 || fx >= GN || fz >= GN) return rawH(x, z);
  const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j, a = H[j * (GN + 1) + i], b = H[j * (GN + 1) + i + 1], c = H[(j + 1) * (GN + 1) + i], d = H[(j + 1) * (GN + 1) + i + 1]; return u + v < 1 ? a + (b - a) * u + (c - a) * v : d + (c - d) * (1 - u) + (b - d) * (1 - v);
}
const rawAt = (x, z) => { const i = clamp(Math.round((x - X0) / CELL), 0, GN), j = clamp(Math.round((z - Z0) / CELL), 0, GN); return H[j * (GN + 1) + i]; };
W.h = h;
W.grad = (x, z) => [(h(x + 1, z) - h(x - 1, z)) / 2, (h(x, z + 1) - h(x, z - 1)) / 2];
W.los = function (ax, ay, az, bx, by, bz, over) { // is the line clear of the ground (by `over` metres, for the grass on it)?
  const n = Math.ceil(Math.hypot(bx - ax, bz - az) / 6); for (let i = 1; i < n; i++) { const t = i / n; if (h(lerp(ax, bx, t), lerp(az, bz, t)) + (over || 0) * Math.min(1, (1 - t) * 6) > lerp(ay, by, t)) return false; } return true; };
const mask = (M, x, z) => { const i = Math.round((x - X0) / CELL), j = Math.round((z - Z0) / CELL); return i < 0 || j < 0 || i > GN || j > GN ? 0 : M[j * (GN + 1) + i]; };

let dead = [];
// what one land is made of besides its group: see the note at the top
const LANDV = [FU.uFogA.value, FU.uFogB.value, FU.uSun.value, SUNC.value, W.lightDir, W.eye], LANDW = ['def', 'P', 'T', 'Q', 'group', 'sun', 'lake', 'trees', 'treeCells', 'models', 'rocks', 'weather', 'hide', 'roll', 'env', 'spots'];
const blank = () => ({ H: new Float32Array(HN), MASK: { grass: new Float32Array(HN), forest: new Float32Array(HN), tint: new Float32Array(HN) }, PT: new Float32Array(65536), dead: [], grass: null, wx: null, v: LANDV.map((q) => q.clone()), fog: [.001, .01], w: { trees: [], spots: [], group: null } });
const grab = () => ({ H, MASK, PT, P, D, TM, rawH, dead, grass, wx, v: LANDV.map((q) => q.clone()), fog: [FU.uFogK.value, FU.uFogH.value], w: Object.fromEntries(LANDW.map((k) => [k, W[k]])) });
const swap = (s) => { ({ H, MASK, PT, P, D, TM, rawH, dead, grass, wx } = s); LANDV.forEach((q, i) => q.copy(s.v[i])); FU.uFogK.value = s.fog[0]; FU.uFogH.value = s.fog[1]; for (const k of LANDW) W[k] = s.w[k]; };
const keyOf = (d, Q) => [d.place, d.time, d.seed || 1, !!d.flip, d.mist || 1, d.weather || '', JSON.stringify(Q)].join(); let up = '', job = null; // the land on the screen, and the one being made
W.ahead = function (def, Q) { const k = keyOf(def, Q); if (k === up) return true; if (job && job.k === k) return false; W.stop(); job = { k, it: make(def, Q), s: blank(), done: false }; return false; }; // true: it's the one that is up already
W.stop = function () { if (!job) return; const keep = grab(); swap(job.s); W.scrap(); swap(keep); job = null; };
W.work = function (ms) { // a bit of the next land; true once it's whole
  if (!job || job.done) return true; const t0 = performance.now(), keep = grab(); swap(job.s); try { do job.done = !!job.it.next().done; while (!job.done && performance.now() - t0 < ms); job.s = grab(); } catch (e) { job = null; throw e; } finally { swap(keep); } return job.done;
};
W.scrap = function () { if (W.group) W.group.traverse((o) => { if (o.geometry && !o.userData.keep) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); dead.forEach((d) => d.dispose()); dead = []; };
W.build = function (def, Q) { // the old land goes only when the new one is whole, so both use the same shaders and none is made twice
  if (keyOf(def, Q) === up) { W.def = D = def; return; } W.ahead(def, Q); W.work(Infinity); const old = W.group; if (old) W.scene.remove(old); const s = job.s; W.scene.add(s.w.group); up = job.k; job = null;
  const was = grab(); swap(s); W.def = D = def; W.scene.environment = W.env; if (LH.look) LH.look.hide(W); if (old) { const now = grab(); swap(was); W.scrap(); swap(now); }
};
function* make(def, Q) {
  D = def; P = PLACES[def.place]; TM = TIMES[def.time]; const G = W.group = new T.Group(), seed = def.seed || 1, R = MK.rand(seed * 101 + 7); W.def = def; W.P = P; W.T = TM; W.Q = Q; seedNoise(seed);
  // light
  const az = TM.sun[0] * PI / 180 * (def.flip ? -1 : 1), el0 = TM.sun[1] * PI / 180, el = Math.max(el0, .4), sd = W.lightDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)), lc = MK.rgb(TM.light), k = TM.k * (P.snow ? .62 : def.place === 'plains' && def.time === 'day' ? .74 : 1); W.sunDir.set(Math.sin(az) * Math.cos(el0), Math.sin(el0), -Math.cos(az) * Math.cos(el0)); // the light is never lower than 23 degrees, whatever the sky shows, so the ground keeps its shape at dawn
  SUNC.value.set(lc[0] * k, lc[1] * k, lc[2] * k); FU.uFogA.value.copy(V3(TM.sky[2])); FU.uFogB.value.copy(V3(TM.sky[3])).multiplyScalar(TM.night ? 1 : 1.12); FU.uFogK.value = .00082 * TM.fog * (def.mist || 1); FU.uFogH.value = .006;
  const sun = new T.DirectionalLight(0xffffff, 1); sun.color.setRGB(lc[0], lc[1], lc[2]); sun.intensity = k; G.add(sun, sun.target); W.sun = sun;
  if (Q.shadow) { sun.castShadow = true; sun.shadow.mapSize.set(Q.shadow, Q.shadow); sun.shadow.bias = -.0004; sun.shadow.normalBias = .03; sun.shadow.radius = 2; dead.push({ dispose: () => sun.shadow.map && sun.shadow.map.dispose() }); }
  const a0 = MK.rgb(TM.amb[0]), a1 = MK.rgb(P.snow && !TM.night ? '#9aa6b4' : TM.amb[1]), hem = new T.HemisphereLight(0xffffff, 0xffffff, TM.amb[2] * (P.snow ? 1.05 : 1)); hem.color.setRGB(a0[0], a0[1], a0[2]); hem.groundColor.setRGB(a1[0], a1[1], a1[2]); G.add(hem);
  LH.rim && LH.rim.set(lc[0] * k, lc[1] * k, lc[2] * k);
  // land
  rawH = makeHeight(P, seed); const M1 = GN + 1; for (let j = 0; j <= GN; j++) { if (j % 4 === 3) yield; for (let i = 0; i <= GN; i++) H[j * M1 + i] = rawH(X0 + i * CELL, Z0 + j * CELL); }
  W.eye.set(0, h(0, 0) + 3.6, 0); const eye = W.eye;
  const nx = new Float32Array(H.length), nz = new Float32Array(H.length), ny = new Float32Array(H.length);
  for (let j = 0; j <= GN; j++) { if (j % 4 === 3) yield; for (let i = 0; i <= GN; i++) { const q = j * M1 + i, l = H[j * M1 + Math.max(0, i - 1)], r = H[j * M1 + Math.min(GN, i + 1)], u = H[Math.max(0, j - 1) * M1 + i], d = H[Math.min(GN, j + 1) * M1 + i], x = (l - r), z = (u - d), n = Math.hypot(x, 2 * CELL, z); nx[q] = x / n; ny[q] = 2 * CELL / n; nz[q] = z / n;
    const wx = X0 + i * CELL, wz = Z0 + j * CELL, y = H[q], dd = Math.hypot(wx, wz), steep = 1 - ny[q], fo = fbm(wx * .009 + 90, wz * .009 + seed, 3) + smooth(P.top, P.top + P.far * .7, y) * .16 + smooth(230, 400, Math.abs(wx)) * .12 - (1 - smooth(60, 150, dd)) * .2;
    MASK.forest[q] = smooth(1 - P.forest, 1.14 - P.forest, fo) * smooth(.8, 2, y) * (1 - smooth(.22, .36, steep)); MASK.tint[q] = fbm(wx * .02 + 5, wz * .02 + 60, 4);
    MASK.grass[q] = (P.snow && dd < 90 ? .12 : 1) * smooth(.25, 1.1, y) * (1 - smooth(.16, .3, steep)) * P.grass.dens * (P.snow ? smooth(.6, .74, fbm(wx * .06 + 300, wz * .06, 3)) : smooth(.06, .32, fbm(wx * .04 + 300, wz * .04, 2))) * (dd < 7 ? .2 : 1); } }
  yield;
  // trees first: their shadows go into the ground
  const kinds = P.trees.map((t) => t[0]), models = [], leafMats = [], leafTex = [];
  const texOf = (kd) => (kd === 'pine' ? 0 : kd === 'snowpine' ? 1 : kd === 'acacia' || kd === 'thorn' ? 2 : kd === 'bush' ? 4 : 3), need = {}; for (const kd of kinds.concat('bush')) need[texOf(kd)] = 1;
  if (need[0]) { leafTex[0] = texPine(false); yield; } if (need[1]) { leafTex[1] = texPine(true); yield; } if (need[2]) { leafTex[2] = texLeaf(P.leaf, true); yield; } if (need[3]) { leafTex[3] = texLeaf(P.leaf, false); yield; } leafTex[4] = texLeaf([P.bush, shadeHex(P.bush, .06), shadeHex(P.bush, -.06)], true);
  leafTex.forEach((t, i) => { if (t) { leafMats[i] = foliage(t); dead.push(leafMats[i]); } }); yield; const wood = plain(); dead.push(wood);
  for (const kd of kinds) for (let v = 0; v < (kinds.length > 2 && kd !== 'pine' ? 1 : 2); v++) { const m = treeModel(kd, seed * 31 + models.length * 17 + 3); m.kind = kd; m.tex = texOf(kd); m.span = Math.max(m.w * 1.35, 1.2); m.leaves.computeBoundingBox(); const bb = m.leaves.boundingBox; m.span = Math.max(-bb.min.x, bb.max.x, -bb.min.z, bb.max.z); m.h = Math.max(m.h, bb.max.y); models.push(m); yield; }
  const bush = treeModel('bush', seed + 5); bush.kind = 'bush'; bush.tex = 4; models.push(bush); bush.leaves.computeBoundingBox(); bush.span = Math.max(bush.leaves.boundingBox.max.x, -bush.leaves.boundingBox.min.x, bush.leaves.boundingBox.max.z); bush.h = bush.leaves.boundingBox.max.y; yield;
  const pickKind = () => { let q = R(); for (const [kd, w] of P.trees) { if ((q -= w) <= 0) { const c = models.filter((m) => m.kind === kd); return models.indexOf(c[Math.floor(R() * c.length)]); } } return 0; };
  const trees = [], cellOf = new Map(), key = (x, z) => (Math.floor(x / 8) + 512) * 1024 + Math.floor(z / 8) + 512, near = (x, z, d) => { const a = Math.floor(x / 8), b = Math.floor(z / 8), n = Math.ceil(d / 8); for (let i = a - n; i <= a + n; i++) for (let j = b - n; j <= b + n; j++) { const c = cellOf.get((i + 512) * 1024 + j + 512); if (c) for (const t of c) if (Math.hypot(t.x - x, t.z - z) < d * (t.b ? .5 : 1)) return true; } return false; };
  const put = (x, z, m, s) => { const t = { x, z, y: h(x, z) - .15, m, s, a: R() * TAU, r: models[m].r * s, h: models[m].h * s, b: models[m].kind === 'bush', c: .82 + R() * .3 }; trees.push(t); const q = key(x, z); if (!cellOf.has(q)) cellOf.set(q, []); cellOf.get(q).push(t); return t; };
  const open = (x, z, top) => { const d = Math.hypot(x, z), yaw = Math.abs(Math.atan2(x, -z)); if (yaw > 1.25 && d > 9) return true; const T0 = 185; if (d > T0) return true; return d > 14 && eye.y - (eye.y - 3) * (d / T0) > top + .4; };
  for (let i = 0; i < 9000 && trees.length < (Q.trees || 1500); i++) { if (i % 200 === 199) yield; const x = X0 + R() * SIZE, z = Z0 + 10 + R() * (SIZE - 14), f = mask(MASK.forest, x, z); if (R() > f * f + (P.spacing > 15 ? .0 : .012)) continue; const m = pickKind(), s = .72 + R() * .5, y = h(x, z); if (y < (models[m].kind === 'cypress' ? -.6 : .7) || near(x, z, P.spacing * (.7 + R() * .6)) || !open(x, z, y + models[m].h * s)) continue; put(x, z, m, s); }
  for (let i = 0, n = 0; i < 1600 && n < (Q.bush || 240); i++) { if (i % 200 === 199) yield; const x = X0 + R() * SIZE, z = Z0 + 10 + R() * (SIZE - 14), y = h(x, z), g = W.grad(x, z); if (y < .7 || Math.hypot(g[0], g[1]) > .55 || R() > .25 + mask(MASK.forest, x, z) || near(x, z, 3)) continue; const s = .6 + R() * .8; if (!open(x, z, y + 1.5 * s)) continue; put(x, z, models.length - 1, s); n++; }
  W.trees = trees; W.treeCells = cellOf; W.models = models;
  // the picture of shade over the ground
  const SN = 1024, sC = document.createElement('canvas'); sC.width = sC.height = SN; const sg = sC.getContext('2d', { willReadFrequently: true }); sg.fillStyle = '#fff'; sg.fillRect(0, 0, SN, SN); const soft = document.createElement('canvas'); soft.width = soft.height = 64; { const q = soft.getContext('2d'), gr = q.createRadialGradient(32, 32, 4, 32, 32, 31); gr.addColorStop(0, 'rgba(0,0,0,.8)'); gr.addColorStop(.55, 'rgba(0,0,0,.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = gr; q.fillRect(0, 0, 64, 64); }
  const pxm = SN / SIZE, len = Math.min(3.2, 1 / Math.tan(Math.max(el, .12))), sa = Math.atan2(-sd.z, -sd.x); sg.globalAlpha = TM.time === 'grey' ? .4 : .75;
  let tn = 0; for (const t of trees) { if (++tn % 60 === 0) yield; const m = models[t.m], cx = (t.x - X0) * pxm, cz = (t.z - Z0) * pxm, w = m.span * t.s * pxm * 1.05, l = Math.max(w, (t.h * .5 * len + m.span * t.s) * pxm); sg.save(); sg.translate(cx, cz); sg.rotate(sa); if (!t.b) { sg.fillStyle = 'rgba(0,0,0,.6)'; sg.fillRect(0, -t.r * pxm, t.h * .5 * len * pxm, Math.max(.8, t.r * 2 * pxm)); } const c0 = (t.b ? .3 : .58) * t.h * len * pxm; sg.drawImage(soft, c0 - l * .62, -w, l * 1.24, w * 2); sg.restore(); }
  sg.globalAlpha = 1;
  { const n = 257, c = document.createElement('canvas'); c.width = c.height = n; const g = c.getContext('2d'), im = g.createImageData(n, n), hl = Math.hypot(sd.x, sd.z), ux = sd.x / hl, uz = sd.z / hl, sl = sd.y / hl; for (let j = 0; j < n; j++) { if (j % 4 === 3) yield; for (let i = 0; i < n; i++) { const x = X0 + i * CELL, z = Z0 + j * CELL, y = H[j * M1 + i]; let o = 1; for (let q = 7; q < 260 && o > .02; q *= 1.22) { const e = (rawAt(x + ux * q, z + uz * q) - y - q * sl) / (q * .1 + 1.5); if (e > -.5) o = Math.min(o, .5 - e); } let av = 0; for (const [u, v] of [[-14, 0], [14, 0], [0, -14], [0, 14]]) av += rawAt(x + u, z + v); const ao = clamp(1 - (av / 4 - y) * .1, .55, 1), v = Math.round(255 * clamp(o, 0, 1) * ao), k4 = (j * n + i) * 4; im.data[k4] = im.data[k4 + 1] = im.data[k4 + 2] = v; im.data[k4 + 3] = 255; } } yield; g.putImageData(im, 0, 0); sg.globalCompositeOperation = 'multiply'; sg.imageSmoothingEnabled = true; sg.imageSmoothingQuality = 'high'; for (let y = 0; y < SN; y += 64) { sg.save(); sg.beginPath(); sg.rect(0, y, SN, 64); sg.clip(); sg.drawImage(c, 0, 0, SN, SN); sg.restore(); yield; } sg.globalCompositeOperation = 'source-over'; }
  const shT = new T.CanvasTexture(sC); shT.flipY = false; shT.anisotropy = 4; dead.push(shT);
  const sPix = new Uint8Array(SN * SN); for (let y = 0; y < SN; y += 128) { yield; const q = sg.getImageData(0, y, SN, 128).data; for (let i = 0, o = y * SN; i < q.length; i += 4) sPix[o++] = q[i]; }
  const shadeAt = (x, z) => { const i = clamp(Math.round((x - X0) * pxm), 0, SN - 1), j = clamp(Math.round((z - Z0) * pxm), 0, SN - 1); return sPix[j * SN + i] / 255; };
  // land colours
  const g0 = MK.rgb(P.ground.a), g1 = MK.rgb(P.ground.b), gd = MK.rgb(P.ground.dirt), gr = MK.rgb(P.ground.rock), gl = MK.rgb(P.ground.low), snowC = MK.rgb('#eef3f8');
  const landCol = (y, steep, t, wx, wz, out) => { const u = smooth(.35, .65, t); let r = lerp(g0[0], g1[0], u), g = lerp(g0[1], g1[1], u), b = lerp(g0[2], g1[2], u), k; k = smooth(3, .6, y) * .8; r = lerp(r, gl[0], k); g = lerp(g, gl[1], k); b = lerp(b, gl[2], k); k = smooth(.7, .1, y) + .55 * smooth(.62, .74, fbm(wx * .05 + 11, wz * .05 + 80, 2)) * (P.snow ? 0 : 1); k = clamp(k, 0, 1); r = lerp(r, gd[0], k); g = lerp(g, gd[1], k); b = lerp(b, gd[2], k); k = smooth(P.snow ? .14 : .13, P.snow ? .27 : .28, steep + (t - .5) * .12); r = lerp(r, gr[0], k); g = lerp(g, gr[1], k); b = lerp(b, gr[2], k); out[0] = r; out[1] = g; out[2] = b; out[3] = k; return out; };
  const det = yield* texDetail(), an = Math.min(Q.low ? 1 : Q.dpr > 1.5 ? 8 : 4, renderer.capabilities.getMaxAnisotropy()); if (det.anisotropy !== an) { det.anisotropy = an; det.needsUpdate = true; }
  const landMat = new T.MeshLambertMaterial({ vertexColors: true });
  landMat.onBeforeCompile = (s) => { Object.assign(s.uniforms, { uDet: { value: det }, uShade: { value: shT }, uBox: { value: new T.Vector3(X0, Z0, 1 / SIZE) }, uSnow: { value: P.snow ? 1 : 0 } }); LH.fogPatch(s, true);
    s.vertexShader = 'attribute float rocky; varying float vRock; varying vec3 vWp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vWp = (modelMatrix * vec4(transformed, 1.)).xyz; vRock = rocky;');
    s.fragmentShader = 'uniform sampler2D uDet, uShade; uniform vec3 uBox; uniform float uSnow; varying float vRock; varying vec3 vWp;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      { vec2 q = vWp.xz; float a = texture2D(uDet, q * .021).r, b = texture2D(uDet, q * .13 + .3).g, c = texture2D(uDet, q * .47 + a * .1).g, soft = mix(1., .35, uSnow);
        // half of what is read here shows only on rock, so it's read only where there is some (textureGrad, because the size of a dot can't be worked out inside an if)
        float e = 0.; vec2 q1 = vec2(q.x + q.y, vWp.y * 1.6) * .06, x1 = dFdx(q1), y1 = dFdy(q1);
        ${Q.low ? 'float e2 = b, b2 = c, e3 = a, lay = .5; if (vRock > 0.) e = textureGrad(uDet, q1, x1, y1).b;' : `float e2 = 0., e3 = 0., lay = 0., b2 = texture2D(uDet, q * vec2(.9, .31) + b * .06).g; vec2 q2 = q * .09, q3 = vec2((q.x - q.y) * .22, vWp.y * .5 + a), q4 = vec2(.37, vWp.y * .045 + a * .12), x2 = dFdx(q2), y2 = dFdy(q2), x3 = dFdx(q3), y3 = dFdy(q3), x4 = dFdx(q4), y4 = dFdy(q4);
        if (vRock > 0.) { e = textureGrad(uDet, q1, x1, y1).b; e2 = textureGrad(uDet, q2, x2, y2).b; e3 = textureGrad(uDet, q3, x3, y3).b; lay = textureGrad(uDet, q4, x4, y4).r; }`}
        vec3 gc = diffuseColor.rgb * (1. + ((a - .5) * 1.3 + (b - .42) * 1.5 + (c - .42) * 1.5 + (b2 - .42) * 1.1) * soft); gc = mix(gc, gc * vec3(1.12, .98, .8), clamp((a - .45) * 3., 0., 1.) * soft * .6); vec3 rc = diffuseColor.rgb * (.3 + .4 * e + .42 * e3 + .22 * e2 + .55 * lay + .5 * (c - .42));
        diffuseColor.rgb = max(mix(gc, rc, vRock), vec3(.003)); if (uSnow > .5) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.8, .86, .93), vRock * smoothstep(.55, .72, a + b * .4) * .8);
        vec2 uv = (q - uBox.xy) * uBox.z; float sh = uv.x > .001 && uv.y > .001 && uv.x < .999 && uv.y < .999 ? texture2D(uShade, uv).r : 1.; lhShade = mix(.12, 1., sh); }`)
      .replace('void main() {', 'float lhShade = 1.;\nvoid main() {').replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n reflectedLight.directDiffuse *= lhShade; reflectedLight.indirectDiffuse *= mix(1., lhShade, .3);'); };
  landMat.customProgramCacheKey = () => 'lh-land' + (Q.low ? 'l' : ''); dead.push(landMat);
  const CH = 8, cn = GN / CH, tmp = [0, 0, 0, 0];
  for (let cj = 0; cj < CH; cj++) for (let ci = 0; ci < CH; ci++) { yield; const n = cn + 1, pos = new Float32Array(n * n * 3), nor = new Float32Array(n * n * 3), col = new Float32Array(n * n * 3), rk = new Float32Array(n * n), idx = []; for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const gi = ci * cn + i, gj = cj * cn + j, q = gj * M1 + gi, v = j * n + i, x = X0 + gi * CELL, z = Z0 + gj * CELL; pos[v * 3] = x; pos[v * 3 + 1] = H[q]; pos[v * 3 + 2] = z; nor[v * 3] = nx[q]; nor[v * 3 + 1] = ny[q]; nor[v * 3 + 2] = nz[q]; landCol(H[q], 1 - ny[q], MASK.tint[q], x, z, tmp); col[v * 3] = tmp[0]; col[v * 3 + 1] = tmp[1]; col[v * 3 + 2] = tmp[2]; rk[v] = tmp[3]; if (i < cn && j < cn) idx.push(v, v + n, v + 1, v + 1, v + n, v + n + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(pos, 3)); g.setAttribute('normal', new T.BufferAttribute(nor, 3)); g.setAttribute('color', new T.BufferAttribute(col, 3)); g.setAttribute('rocky', new T.BufferAttribute(rk, 1)); g.setIndex(idx); const m = new T.Mesh(g, landMat); m.receiveShadow = !!Q.shadow; G.add(m); }
  yield;
  // hills beyond the edge, and mountains
  { const na = 150, nr = 26, pos = [], nor = [], col = [], rk = [], idx = [], A0 = -1.95, A1 = 1.95, pk = P.peaks; const fh = (x, z) => { const d = Math.hypot(x, z), a = Math.atan2(x, -z), m = Math.pow(smooth(620, 2400, d), 1.3) * pk.h * (.35 + .95 * ridged(x * .00125 + seed, z * .00125 + 7, 5)) * (.75 + .35 * Math.sin(a * 2.1 + seed)); const inside = x > X0 - 2 && x < X0 + SIZE + 2 && z > Z0 - 2 && z < Z0 + SIZE + 2; return rawH(x, z) * (1 - smooth(900, 2000, d) * .5) + m - (inside ? 9 : .4); };
    const rad = (j) => 330 * Math.pow(2700 / 330, j / nr); for (let j = 0; j <= nr; j++) { yield; for (let i = 0; i <= na; i++) { const a = lerp(A0, A1, i / na), r = rad(j), x = Math.sin(a) * r, z = -Math.cos(a) * r; pos.push(x, fh(x, z), z); } }
    for (let j = 0; j < nr; j++) for (let i = 0; i < na; i++) { const a = j * (na + 1) + i; idx.push(a, a + 1, a + na + 1, a + 1, a + na + 2, a + na + 1); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); const N = g.attributes.normal.array, rc = MK.rgb(pk.rock), dk = MK.rgb(P.snow ? '#8fa0ae' : '#4c5a35'); if (N[1] < 0) { for (let i = 0; i < N.length; i++) N[i] *= -1; for (let i = 0; i < idx.length; i += 3) { const t = idx[i]; idx[i] = idx[i + 1]; idx[i + 1] = t; } g.setIndex(idx); }
    for (let i = 0; i < pos.length; i += 3) { if (i % 900 === 0) yield; const y = pos[i + 1], d = Math.hypot(pos[i], pos[i + 2]), st = 1 - N[i + 1]; landCol(Math.max(y, 1.5), st * .5, .5 + .3 * Math.sin(pos[i] * .01), pos[i], pos[i + 2], tmp); let c = [tmp[0], tmp[1], tmp[2]]; if (P.spacing < 15) c = mix(c, dk, .7 * smooth(380, 800, d)); c = mix(c, rc, smooth(pk.h * .16, pk.h * .4, y)); c = mix(c, snowC, smooth(pk.h * (pk.snow - .1), pk.h * (pk.snow + .12), y + (st - .3) * -60)); col.push(c[0], c[1], c[2]); rk.push(smooth(pk.h * .1, pk.h * .3, y) * .7); }
    g.setAttribute('color', new T.BufferAttribute(new Float32Array(col), 3)); g.setAttribute('rocky', new T.BufferAttribute(new Float32Array(rk), 1)); const m = new T.Mesh(g, landMat); G.add(m); }
  // trees: whole ones close by, pictures further off
  const lists = models.map(() => [[], []]); trees.forEach((t) => { const d = Math.hypot(t.x, t.z); lists[t.m][d < (Q.near || TREE_NEAR) * (t.b ? 1.5 : 1) ? 0 : 1].push(t); });
  const o3 = new T.Object3D(), tc = new T.Color(), sector = (t) => clamp(Math.floor((Math.atan2(t.x, -t.z) + 1.4) / .56), 0, 4), bySector = (l) => { const s = [[], [], [], [], []]; l.forEach((t) => s[sector(t)].push(t)); return s.filter((q) => q.length); };
  const inst = (geo, mat, l, keep) => { const m = new T.InstancedMesh(geo, mat, l.length); l.forEach((t, i) => { o3.position.set(t.x, t.y, t.z); o3.rotation.set(0, t.a, 0); o3.scale.setScalar(t.s); o3.updateMatrix(); m.setMatrixAt(i, o3.matrix); const sh = (.62 + .38 * shadeAt(t.x + sd.x * 5, t.z + sd.z * 5)) * t.c; tc.setRGB(sh, sh, sh); m.setColorAt(i, tc); }); m.computeBoundingSphere(); m.userData.keep = keep; G.add(m); return m; };
  for (const [i, m] of models.entries()) { for (const l of bySector(lists[i][0])) { yield; inst(m.leaves, leafMats[m.tex], l, 1); inst(m.wood, wood, l, 1); } dead.push(m.leaves, m.wood); }
  yield;
  const rt = bake(models, { wood, leaf: leafMats }, models.length, Q.low ? 256 : 512), farMat = foliage(rt.texture, { cut: .3, far: 1 }); dead.push(rt, farMat);
  for (const [i, m] of models.entries()) { yield; if (!lists[i][1].length) continue; const C = new Cards(); for (let q = 0; q < (m.kind === 'bush' ? 2 : 3); q++) { const a = q * PI / 3, u = [Math.cos(a) * m.span, 0, Math.sin(a) * m.span]; C.add([0, 0, 0], u, [0, m.h * 1.04, 0], [(i + .004) / models.length, 0, (i + .996) / models.length, 1], [0, m.h * .4, 0, m.h * .5], 1, .06); } const g = C.geo(); g.attributes.color.array.fill(1); for (const l of bySector(lists[i][1])) inst(g, farMat, l, 1); dead.push(g); }
  // rocks
  { const rm = plain(), rs = []; dead.push(rm); for (let v = 0; v < 3; v++) { yield; const g = MK.rock(seed + v, { w: 2, h: 1.3 + v * .3, d: 1.7, c: P.ground.rock, cap: P.snow ? '#f1f5f9' : undefined, capAt: .5 }); g.deleteAttribute('surf'); dead.push(g); const l = []; for (let i = 0; i < 400 && l.length < 34; i++) { const x = X0 + R() * SIZE, z = Z0 + 20 + R() * (SIZE - 30), gg = W.grad(x, z), st = Math.hypot(gg[0], gg[1]); if (h(x, z) < .3 || Math.hypot(x, z) < 16 || R() > .12 + st * 1.4) continue; l.push({ x, z, y: h(x, z) - .35, a: R() * TAU, s: .5 + R() * R() * 2.6, c: .9 + R() * .2 }); } W.rocks = (v ? W.rocks : []).concat(l); inst(g, rm, l, 1); } }
  // land data for the grass and water shaders: height, grass, shade, tint
  const td = new Float32Array(M1 * M1 * 4); for (let q = 0; q < H.length; q++) { if (q % 8192 === 0) yield; const i = q % M1, j = (q / M1) | 0; td[q * 4] = H[q]; td[q * 4 + 1] = MASK.grass[q] * (1 - .6 * MASK.forest[q]); td[q * 4 + 2] = shadeAt(X0 + i * CELL, Z0 + j * CELL); td[q * 4 + 3] = MASK.tint[q]; }
  const gc4 = new Uint8Array(M1 * M1 * 4); for (let q = 0; q < H.length; q++) { if (q % 4096 === 0) yield; const i = q % M1, j = (q / M1) | 0; landCol(H[q], 0, MASK.tint[q], X0 + i * CELL, Z0 + j * CELL, tmp); for (let e = 0; e < 3; e++) gc4[q * 4 + e] = Math.round(255 * Math.sqrt(clamp(tmp[e], 0, 1))); gc4[q * 4 + 3] = 255; }
  const ct = new T.DataTexture(gc4, M1, M1, T.RGBAFormat, T.UnsignedByteType); ct.minFilter = ct.magFilter = T.LinearFilter; ct.needsUpdate = true; dead.push(ct);
  const dt = new T.DataTexture(td, M1, M1, T.RGBAFormat, T.FloatType); dt.minFilter = dt.magFilter = T.NearestFilter; dt.needsUpdate = true; dead.push(dt);
  yield; if (P.lake || P.pools) makeWater(G, dt); makeGrass(G, dt, ct, Q); yield; yield* makeSky(G); yield; makeWeather(G, def, Q); yield* makeHide(G, P, TM); yield;
const ek = def.place + def.time + !!def.flip; W.env = ENVS[ek] || (ENVS[ek] = MK.env(renderer, { sky: TM.sky[0], horizon: TM.sky[2], ground: P.ground.a, k: TM.night ? .8 : .9, lights: [[sd.x * 40, sd.y * 40, sd.z * 40, 9, TM.light, 5]] })); yield;
  // places where animals like to stand: open, fairly flat, dry, and in sight of the hide
  W.spots = []; for (let r = 75; r < 500; r += 15) { yield; for (let a = -.92; a <= .92; a += 13 / r) { const q = a + (R() - .5) * 8 / r, rr = r + (R() - .5) * 9, x = Math.sin(q) * rr, z = -Math.cos(q) * rr, y = h(x, z), g = W.grad(x, z), st = Math.hypot(g[0], g[1]); if (Math.abs(x) > SIZE / 2 - 25 || z < Z0 + 30) continue; const wet = y < .55, f = mask(MASK.forest, x, z); if (st > (P.ledges ? .72 : .45) || wet || f > .35 || near(x, z, 2.6)) continue; if (!W.los(eye.x, eye.y, eye.z, x, y + .5, z, .75)) continue; W.spots.push({ x, z, y, r: rr, a: q, f, shore: smooth(2.2, .7, y), steep: st }); } }
  // nothing on this land moves by itself, so three.js needn't work out where it all is every frame
  G.updateMatrixWorld(true); G.traverse((o) => { if (!o.isLight && o !== sun.target) o.matrixAutoUpdate = false; });
}

// ---------- water ----------
function makeWater(G, dt) {
  const g = new T.PlaneGeometry(SIZE, SIZE, 1, 1); g.rotateX(-PI / 2); g.translate(X0 + SIZE / 2, 0, Z0 + SIZE / 2);
  const m = new T.ShaderMaterial({ transparent: true, uniforms: Object.assign({ uMap: { value: dt }, uDet: { value: detail }, uBox: { value: new T.Vector3(X0, Z0, CELL) }, uSunC: SUNC, uDeep: { value: V3(D.place === 'marsh' ? '#1d2418' : D.place === 'plains' ? '#4e4a30' : '#1f3a3c') }, uTop: { value: V3(TM.sky[1]) }, uBank: { value: D.place === 'alder' ? new T.Vector2(.09, .2) : new T.Vector2(.022, .07) }, uTree: { value: V3(P.ground.low).multiplyScalar(TM.night ? .12 : .45) } }, FU),
    vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.); }',
    fragmentShader: FOG + `uniform sampler2D uMap, uDet; uniform vec2 uBank; uniform vec3 uBox, uSunC, uDeep, uTop, uTree; uniform float uTime, uThermal; uniform vec2 uWind; varying vec3 vP;
      float hgt(vec2 p){ vec2 q = (p - uBox.xy) / uBox.z; ivec2 i = ivec2(floor(q)); vec2 f = fract(q); float a = texelFetch(uMap, i, 0).r, b = texelFetch(uMap, i + ivec2(1,0), 0).r, c = texelFetch(uMap, i + ivec2(0,1), 0).r, d = texelFetch(uMap, i + ivec2(1,1), 0).r; return mix(mix(a, b, f.x), mix(c, d, f.x), f.y); }
      void main(){ vec3 v = vP - cameraPosition; float d = length(v); v /= d; float dep = -hgt(vP.xz); if (dep < -.02) discard; float fl = clamp(60. / d, .12, 1.);
        vec2 n = (texture2D(uDet, vP.xz * .05 + uTime * vec2(.012, .02)).rg + texture2D(uDet, vP.xz * .17 - uTime * vec2(.03, .011)).gr - .9) * .16 * fl; vec3 N = normalize(vec3(n.x, 1., n.y)), R = reflect(v, N); R.y = abs(R.y); float fr = .04 + .96 * pow(1. - max(dot(-v, N), 0.), 4.);
        vec3 sky = mix(mix(uFogA, uFogB, pow(clamp(dot(normalize(vec3(R.x, 0., R.z)), normalize(vec3(uSun.x, 0., uSun.z))), 0., 1.), 5.)), uTop, smoothstep(.0, .4, R.y)); sky = mix(uTree, sky, smoothstep(uBank.x, uBank.y, R.y + n.x * .35 + (texture2D(uDet, vec2(atan(v.x, -v.z) * 1.7, .3)).r - .5) * uBank.x * 1.6)); vec3 c = mix(uDeep, sky, clamp(fr, 0., 1.)); c += uSunC * pow(max(dot(R, uSun), 0.), 380.) * 3.; float a = smoothstep(.0, .5, dep) * .94; c = mix(c, c + .1, smoothstep(.12, .0, dep) * .4);
        gl_FragColor = vec4(lhFog(c, v, d, 2.), a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        ${HOT}
      }` }); dead.push(m); const w = new T.Mesh(g, m); w.renderOrder = 2; G.add(w);
}

// ---------- grass ----------
let grass = null;
function makeGrass(G, dt, ct, Q) {
  const n = Q.grass || 16000, g = new T.InstancedBufferGeometry(), pos = [], uv = [], idx = []; for (let k = 0; k < 2; k++) { const a = k * PI / 2 + .4, c = Math.cos(a), s = Math.sin(a), b = pos.length / 3; for (const [u, v] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { pos.push(u * c * .5, v, u * s * .5); uv.push((u + 1) / 2, v); } idx.push(b, b + 1, b + 2, b, b + 2, b + 3); }
  g.setAttribute('position', new T.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('uv', new T.BufferAttribute(new Float32Array(uv), 2)); g.setIndex(idx); const id = new Float32Array(n); for (let i = 0; i < n; i++) id[i] = i; g.setAttribute('id', new T.InstancedBufferAttribute(id, 1)); g.instanceCount = n;
  const tx = texGrass(P.grass), m = new T.ShaderMaterial({ side: T.DoubleSide, uniforms: Object.assign({ uMap: { value: dt }, uGc: { value: ct }, uAv: { value: V3(MKhex(P.grass.c1, P.grass.c2, .35)) }, uTex: { value: tx }, uBox: { value: new T.Vector3(X0, Z0, CELL) }, uSunC: SUNC, uAmb: { value: V3(TM.amb[0]).multiplyScalar(TM.amb[2] * 1.05) }, uA: { value: new T.Vector3() }, uR: { value: new T.Vector4() }, uH: { value: P.grass.h }, uReed: { value: P.grass.reeds ? 1 : 0 }, uKeep: { value: P.grass.keep ? 0 : 1 }, uLy: { value: W.lightDir.y }, uCut: { value: new T.Vector2() } }, FU),
    vertexShader: `attribute float id; uniform sampler2D uMap; uniform vec3 uBox, uA; uniform vec4 uR; uniform float uH, uTime, uReed, uKeep; uniform vec2 uWind, uCut; uniform sampler2D uGc; uniform vec3 uAv; varying vec2 vUv; varying vec3 vC; varying vec3 vW; varying vec4 vG;
      float hs(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      vec4 land(vec2 p){ vec2 q = (p - uBox.xy) / uBox.z; ivec2 i = ivec2(floor(q)); vec2 f = fract(q); vec4 a = texelFetch(uMap, i, 0), b = texelFetch(uMap, i + ivec2(1,0), 0), c = texelFetch(uMap, i + ivec2(0,1), 0), d = texelFetch(uMap, i + ivec2(1,1), 0); return f.x + f.y < 1. ? a + (b - a) * f.x + (c - a) * f.y : d + (c - d) * (1. - f.x) + (b - d) * (1. - f.y); }
      void main(){ float cols = uA.z, ia = mod(id, cols) + uA.x, ir = floor(id / cols) + uR.x; vec2 c = vec2(ia, ir); float h1 = hs(c), h2 = hs(c + 71.3), h3 = hs(c + 191.7), h4 = hs(c + 37.9);
        float an = (ia + h1) * uA.y, r = uR.y * pow(uR.z, ir + h2 - 200.); vec2 p = vec2(sin(an), -cos(an)) * r; vec4 L = land(p); float reed = uReed * step(.45, h3) * smoothstep(2.4, .9, L.r) * smoothstep(-.7, -.1, L.r);
        float dens = max(L.g, reed), on = step(h3 * .92, dens) * step(uCut.x, r) * step(r, uCut.y); float far = smoothstep(uCut.y, uCut.y * .72, r); float w = max(.55, r * uA.y * 1.7), H = uH * (.6 + .8 * h4) * mix(1., 1.9, reed) * mix(.35, 1., far) * on; float ro = h1 * 6.28; vec3 q = position; q.xz = mat2(cos(ro), -sin(ro), sin(ro), cos(ro)) * q.xz * min(w, 1.5) * on; q.y *= H;
        vec3 P = vec3(p.x + q.x, L.r - .06 + q.y, p.y + q.z); float ph = uTime * 2.1 + p.x * .33 + p.y * .27; P.xz += uWind * (.45 + .4 * sin(ph) + .2 * sin(ph * 2.3 + h2 * 6.)) * uv.y * uv.y * .55 * H;
        float tile = reed > .5 ? 3. : floor(h2 * 2.99); vUv = vec2((tile + .04 + uv.x * .92) * .25, uv.y); float sh = mix(.34, 1., L.b); vC = vec3(mix(mix(.55, .96, smoothstep(20., 90., r)), 1.12, uv.y) * mix(.78, 1.22, L.a), sh, h4); vW = P; vec3 gc = texture2D(uGc, (p - uBox.xy) / uBox.z / 257. + .5 / 257.).rgb; gc *= gc; vG = vec4(gc / uAv * mix(1., 1.75, smoothstep(40., 170., r)), mix(mix(.6, .3, uv.y), mix(1., .82, uv.y), smoothstep(30., 130., r)) * (1. - reed * .7) * uKeep); gl_Position = projectionMatrix * viewMatrix * vec4(P, 1.); if (on < .5) gl_Position = vec4(2., 2., 2., 1.); }`,
    fragmentShader: FOG + `uniform sampler2D uTex; uniform vec3 uSunC, uAmb; uniform float uThermal, uLy; varying vec2 vUv; varying vec3 vC, vW; varying vec4 vG;
      void main(){ vec4 t = texture2D(uTex, vUv); t.rgb *= mix(vec3(1.), vG.rgb, vG.a); float mip = max(0., log2(max(length(dFdx(vUv * vec2(512., 256.))), length(dFdy(vUv * vec2(512., 256.)))))); if (t.a * (1. + mip * .16) < .4) discard; vec3 v = vW - cameraPosition; float d = length(v); v /= d; float b = pow(clamp(dot(v, uSun), 0., 1.), 3.);
        vec3 c = t.rgb * vC.x * (uAmb * 1.1 * mix(.7, 1., vC.y) + uSunC * vC.y * (.08 + .95 * uLy + b * .5)); gl_FragColor = vec4(lhFog(c, v, d, (vW.y + cameraPosition.y) * .5), 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        ${HOT}
      }` });
  tx.wrapS = T.ClampToEdgeWrapping; dead.push(m); const me = new T.Mesh(g, m); me.frustumCulled = false; G.add(me); me.renderOrder = -1; grass = { me, m, n }; // (before the land, so land behind it is never worked out)
}
// keep the fan of grass over what the camera sees. yaw 0 looks along -z; fov in radians
W.aimGrass = function (yaw, pitch, vfov, hfov, scoped) {
  if (!grass) return; const u = grass.m.uniforms, z = scoped ? Math.max(0, Math.round(Math.log2(.16 / vfov) * 2)) : -1; let da, q, r0, r1;
  if (!scoped) { da = .0088; q = 1.030; r0 = 5; r1 = 105; } else { da = .0021 / Math.pow(1.36, z); q = 1.02 - .003 * Math.min(3, z); const e = W.eye.y - 3, lo = Math.tan(clamp(-pitch + vfov * .55, .004, 1.2)), hi = Math.tan(clamp(-pitch - vfov * .55, .004, 1.2)); r0 = clamp(e / lo * .72, 24, 300); r1 = 640; }
  da = Math.max(da, hfov * 1.16 / 190); const cols = Math.min(Math.ceil(hfov * 1.16 / da), 190), rows = Math.floor(grass.n / cols), j0 = Math.floor(Math.log(r0 / 60) / Math.log(q)) + 200; u.uA.value.set(Math.floor((yaw - hfov * .58) / da), da, cols); u.uR.value.set(j0, 60, q, 0); u.uCut.value.set(scoped ? 12 : 4, Math.min(r1, 60 * Math.pow(q, j0 - 200 + rows))); grass.me.geometry.instanceCount = cols * rows;
};

// the same fan laid out in front of the bullet camera: where it stands on the map, not in the hide
W.aimGrassAt = function (x, z) { if (!grass) return; const u = grass.m.uniforms, r = Math.max(30, Math.hypot(x, z)), da = .34 / r, cols = 150, rows = Math.floor(grass.n / cols), q = 1 + .5 / r, r0 = Math.max(12, r - 9), yaw = Math.atan2(x, -z), j0 = Math.floor(Math.log(r0 / 60) / Math.log(q)) + 200; u.uA.value.set(Math.floor(yaw / da - cols / 2), da, cols); u.uR.value.set(j0, 60, q, 0); u.uCut.value.set(6, 60 * Math.pow(q, j0 - 200 + rows)); grass.me.geometry.instanceCount = cols * rows; };
W.setGrass = function (n) { if (grass) grass.n = Math.min(n, grass.me.geometry.attributes.id.count); };

// ---------- a contour map of a place, for the hunts screen ----------
W.topo = function* (id, seed, c) { // (a generator: the painting can be spread over many frames)
  const p = PLACES[id], keep = [PT, W.lake]; PT = new Float32Array(65536); seedNoise(seed); const f = makeHeight(p, seed), w = c.width, hh = c.height, S = 4, nw = Math.ceil(w / S) + 2, nh = Math.ceil(hh / S) + 2, A = new Float32Array(nw * nh), F = new Float32Array(nw * nh), g = c.getContext('2d'), im = g.createImageData(w, hh), sc = 430 / hh, wx = (x) => (x - w / 2) * sc, wz = (y) => 34 - (hh - y) * sc;
  for (let j = 0; j < nh; j++) for (let i = 0; i < nw; i++) { const x = wx(i * S), z = wz(j * S), y = f(x, z); A[j * nw + i] = y; F[j * nw + i] = smooth(1 - p.forest, 1.14 - p.forest, fbm(x * .009 + 90, z * .009 + seed, 3) + smooth(p.top, p.top + p.far * .7, y) * .16) * smooth(.8, 2, y); }
  const land = MK.rgb('#dccfb3'), wood = MK.rgb(p.snow ? '#c3cbb8' : id === 'plains' ? '#cdb983' : '#b9bd8c'), lake = MK.rgb('#9fb8b6'), ink = MK.rgb('#8a5a34'), step = p.far > 100 ? 12 : p.far > 50 ? 7 : 3, hx = (v) => Math.round(255 * Math.pow(v, 1 / 2.2));
  const at = (M, x, y) => { const i = Math.floor(x / S), j = Math.floor(y / S), u = x / S - i, v = y / S - j, q = j * nw + i; return (M[q] * (1 - u) + M[q + 1] * u) * (1 - v) + (M[q + nw] * (1 - u) + M[q + nw + 1] * u) * v; };
  PT = keep[0]; W.lake = keep[1];
  // row by row, a row's heights at a time; e: height here, E1: a dot further down
  const G2 = new Uint8Array(16385); for (let i = 0; i <= 16384; i++) G2[i] = hx(i / 16384); const col = (v) => G2[Math.round(clamp(v, 0, 1) * 16384)], shore = MK.rgb('#4f7473'); let E = new Float64Array(w + 1), E1 = new Float64Array(w + 1); const rowOf = (y, o) => { for (let x = 0; x <= w; x++) o[x] = at(A, x, y); }; rowOf(0, E);
  for (let y = 0; y < hh; y++) { if (y % 8 === 7) yield; rowOf(y + 1, E1); for (let x = 0; x < w; x++) { const e = E[x], gx = E[x + 1] - e, gy = E1[x] - e, k = (y * w + x) * 4; let r, g, b; if (E[x + 1] < 0 !== e < 0 || E1[x] < 0 !== e < 0) { r = shore[0]; g = shore[1]; b = shore[2]; } else { const u = smooth(.25, .6, at(F, x, y)); r = land[0] + (wood[0] - land[0]) * u; g = land[1] + (wood[1] - land[1]) * u; b = land[2] + (wood[2] - land[2]) * u;
      if (e < 0) { r = lake[0]; g = lake[1]; b = lake[2]; } else { const sh = clamp(1 - (gx - gy) * .35 / Math.max(.4, p.far / 60), .82, 1.12), gr = Math.hypot(gx, gy) + 1e-4, q = e / step, q5 = q / 5, v = Math.max(clamp(.35 + .5 - Math.abs(q - Math.round(q)) * step / gr, 0, 1) * .5, clamp(.8 + .5 - Math.abs(q5 - Math.round(q5)) * step * 5 / gr, 0, 1) * .75); r *= sh; g *= sh; b *= sh; r += (ink[0] - r) * v; g += (ink[1] - g) * v; b += (ink[2] - b) * v; } }
    im.data[k] = col(r); im.data[k + 1] = col(g); im.data[k + 2] = col(b); im.data[k + 3] = 255; } const t = E; E = E1; E1 = t; }
  g.putImageData(im, 0, 0); g.strokeStyle = 'rgba(35,38,29,.28)'; g.lineWidth = 1; g.beginPath(); for (let r = 100; r <= 500; r += 100) { g.moveTo(w / 2 + r / sc, hh - 34 / sc); g.arc(w / 2, hh - 34 / sc, r / sc, 0, PI, true); } g.setLineDash([5, 6]); g.stroke();
};

// ---------- sky ----------
let skyM = null; // the shader that paints a sky, kept so it's made once
function* makeSky(G) {
  const S = TM.sky, m0 = skyM || (skyM = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { uSun: FU.uSun, uFogA: FU.uFogA, uFogB: FU.uFogB, uS0: { value: V3(S[0]) }, uS1: { value: V3(S[1]) }, uC: { value: new T.Vector3(TM.cloud[0], D.seed * 3.1 % 50, TM.night ? 1 : 0) }, uC1: { value: V3(TM.cloud[1]) }, uC2: { value: V3(TM.cloud[2]) }, uL: { value: V3(TM.light) } },
    vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = vec4(position.xy, 0., 1.); }', fragmentShader: `varying vec2 vU; uniform vec3 uSun, uFogA, uFogB, uS0, uS1, uC, uC1, uC2, uL;
      float hs(vec2 p){ vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); } float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3. - 2. * f); return mix(mix(hs(i), hs(i + vec2(1,0)), f.x), mix(hs(i + vec2(0,1)), hs(i + vec2(1,1)), f.x), f.y); }
      float fb(vec2 p){ float s = 0., a = .5; for (int i = 0; i < 6; i++) { s += a * n(p); p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.1; a *= .5; } return s; }
      void main(){ float a = (vU.x - .5) * 4.6, e = vU.y * vU.y * 1.5708; vec3 d = vec3(sin(a) * cos(e), sin(e), -cos(a) * cos(e)); float s = max(dot(d, uSun), 0.), sh = pow(clamp(dot(normalize(vec3(d.x, d.y * .4, d.z)), uSun), 0., 1.), 5.); vec3 hz = mix(uFogA, uFogB, sh), c = mix(mix(hz, uS1, smoothstep(0., .22, d.y)), uS0, smoothstep(.12, .75, d.y));
        c += uL * (pow(s, 220.) * (uC.z > .5 ? .5 : 1.4) + pow(s, 24.) * .22 * (uC.z > .5 ? .3 : 1.) + smoothstep(.99965, .9998, s) * (uC.z > .5 ? 1.2 : 9.));
        if (uC.z > .5) { vec2 g = vec2(a * 60., e * 60.); vec2 i = floor(g); float h = hs(i); vec2 o = fract(g) - vec2(hs(i + 3.), hs(i + 9.)); c += step(.93, h) * smoothstep(.12, .0, length(o)) * vec3(.8, .9, 1.) * (h - .92) * 12. * smoothstep(.02, .2, d.y); }
        vec2 p = d.xz / (d.y + .11) * .85 + uC.y; float q = fb(p + .35 * fb(p * 1.7)), t = 1. - uC.x * .72, k = smoothstep(t - .12, t + .26, q + .12) * smoothstep(.015, .16, d.y), l = fb(p + uSun.xz * .18 + .3) ; vec3 cc = mix(uC2, uC1, clamp(.55 + (q - l) * 2.4 + pow(s, 6.) * .5, 0., 1.)); cc += uL * pow(s, 9.) * .5 * (1. - k); cc = mix(hz, cc, smoothstep(.02, .3, d.y)); c = mix(c, cc, k * .92); gl_FragColor = vec4(c, 1.); }` })), U = m0.uniforms; U.uS0.value = V3(S[0]); U.uS1.value = V3(S[1]); U.uC.value.set(TM.cloud[0], D.seed * 3.1 % 50, TM.night ? 1 : 0); U.uC1.value = V3(TM.cloud[1]); U.uC2.value = V3(TM.cloud[2]); U.uL.value = V3(TM.light);
  const rt = new T.WebGLRenderTarget(2048, 512, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false }), s2 = new T.Scene(), q = new T.Mesh(new T.PlaneGeometry(2, 2), m0); q.frustumCulled = false; s2.add(q); dead.push(rt); // painted in eight strips: every dot of it is a lot of work
  for (let i = 0; i < 8; i++) { const o = [renderer.toneMapping, renderer.getRenderTarget(), renderer.outputEncoding, renderer.autoClear]; renderer.toneMapping = T.NoToneMapping; renderer.outputEncoding = T.LinearEncoding; renderer.autoClear = false; rt.scissorTest = true; rt.scissor.set(i * 256, 0, 256, 512); renderer.setRenderTarget(rt); renderer.render(s2, new T.Camera()); renderer.setRenderTarget(o[1]); renderer.toneMapping = o[0]; renderer.outputEncoding = o[2]; renderer.autoClear = o[3]; yield; }
  q.geometry.dispose();
  const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, uniforms: { uT: { value: rt.texture }, uThermal: FU.uThermal, uFogA: FU.uFogA }, vertexShader: 'varying vec3 vD; void main(){ vD = position; vec4 p = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.); gl_Position = p.xyww; }', fragmentShader: `varying vec3 vD; uniform sampler2D uT; uniform vec3 uFogA; uniform float uThermal; void main(){ vec3 d = normalize(vD); float a = atan(d.x, -d.z); vec2 u = vec2(clamp(a / 4.6 + .5, .001, .999), sqrt(max(asin(clamp(d.y, -1., 1.)), 0.) / 1.5708)); vec3 c = texture2D(uT, u).rgb; c += (fract(sin(dot(gl_FragCoord.xy, vec2(12.9898, 78.233))) * 43758.5453) - .5) * .004; gl_FragColor = vec4(c, 1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        if (uThermal > .5) gl_FragColor.rgb = vec3(.012, .016, .026); }` });
  const me = new T.Mesh(new T.SphereGeometry(50, 32, 20), m); me.frustumCulled = false; me.renderOrder = 1; dead.push(m); G.add(me);
}

// ---------- weather: snow, rain, fireflies, dust ----------
let wx = null;
function makeWeather(G, def, Q) {
  wx = null; const kind = def.weather || (P.snow ? 'flurry' : D.place === 'plains' ? 'dust' : TM.night && D.place === 'marsh' ? 'fly' : null); W.weather = kind; if (!kind) return;
  const n = Math.round({ snow: 2600, flurry: 900, dust: 260, fly: 160, rain: 2200 }[kind] * (Q.low ? .5 : 1)), p = new Float32Array(n * 3), r = MK.rand(5); for (let i = 0; i < n * 3; i++) p[i] = r(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(p, 3)); const C = { snow: [1, 1, 1, .9], flurry: [1, 1, 1, .8], dust: [1, .86, .6, .5], fly: [.8, 1, .3, 1], rain: [.75, .82, .9, .4] }[kind];
  const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, blending: kind === 'fly' ? T.AdditiveBlending : T.NormalBlending, uniforms: { uTime: FU.uTime, uWind: FU.uWind, uThermal: FU.uThermal, uBox: { value: new T.Vector4(0, 0, 0, 40) }, uC: { value: new T.Vector4(C[0], C[1], C[2], C[3]) }, uS: { value: new T.Vector3({ snow: .075, flurry: .06, dust: .03, fly: .07, rain: .05 }[kind], { snow: 1.5, flurry: .9, dust: .08, fly: 0, rain: 15 }[kind], 900) } },
    vertexShader: `uniform float uTime; uniform vec2 uWind; uniform vec4 uBox; uniform vec3 uS; varying float vA; void main(){ vec3 q = position; float t = uTime; vec3 mv = vec3(uWind.x * 5., -uS.y * (.7 + .6 * position.x), uWind.y * 5.) * t; ${kind === 'fly' ? 'mv = vec3(sin(t * .5 + position.x * 40.), sin(t * .7 + position.y * 50.) * .5, cos(t * .4 + position.z * 60.)) * 1.5;' : 'mv += vec3(sin(t * 1.1 + position.x * 60.), 0., cos(t * .9 + position.z * 60.)) * .5;'} vec3 b = vec3(uBox.w); vec3 w = mod(q * b + mv - uBox.xyz, b) - b * .5 + uBox.xyz; vec4 m = viewMatrix * vec4(w, 1.); gl_Position = projectionMatrix * m; float d = -m.z; vA = smoothstep(1., 3., d) * smoothstep(uBox.w * .5, uBox.w * .3, d) ${kind === 'fly' ? '* smoothstep(.2, .9, sin(t * 1.3 + position.x * 90.))' : ''}; gl_PointSize = clamp(uS.x * uS.z * projectionMatrix[1][1] / max(d, .5), 1., 26.); }`,
    fragmentShader: `uniform vec4 uC; uniform float uThermal; varying float vA; void main(){ vec2 p = gl_PointCoord - .5; ${kind === 'rain' ? 'float a = smoothstep(.12, .0, abs(p.x)) * smoothstep(.5, .2, abs(p.y));' : 'float a = smoothstep(.5, .1, length(p));'} gl_FragColor = vec4(uC.rgb * (uThermal > .5 ? .15 : 1.), a * uC.a * vA); }` });
  const me = new T.Points(g, m); me.frustumCulled = false; me.renderOrder = 5; dead.push(m); G.add(me); wx = { me, m };
}
W.aimWeather = function (x, y, z, size, px) { if (wx) { wx.m.uniforms.uBox.value.set(x, y, z, size); wx.m.uniforms.uS.value.z = px / 2; } };

// ---------- the hide you shoot from ----------
let grain = null;
function texGrain() { if (grain) return grain; const r = MK.rand(77), n = MK.noise(21); grain = pic(512, 256, (g, w, h) => { const d = g.createImageData(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const u = x / w * TAU, cx = Math.cos(u) * 1.6, sx = Math.sin(u) * 1.6, a = n(cx, y * .055 + sx * .3, sx) * .5 + n(cx * 2.5, y * .33, sx * 2.5) * .35 + n(cx * 7, y * .8, sx * 7) * .22, v = clamp(212 + a * 62, 90, 255), k = (y * w + x) * 4; d.data[k] = v; d.data[k + 1] = v * .985; d.data[k + 2] = v * .96; d.data[k + 3] = 255; } g.putImageData(d, 0, 0);
  for (let i = 0; i < 6; i++) { const x = r() * w, y = r() * h, q = 3 + r() * 5; for (let e = 5; e > 0; e--) { g.strokeStyle = 'rgba(60,40,24,' + (.34 - e * .05) + ')'; g.lineWidth = 1.4; g.beginPath(); g.ellipse(x, y, q * e * .5, q * e * .2, 0, 0, TAU); g.stroke(); } g.fillStyle = 'rgba(38,24,14,.75)'; g.beginPath(); g.ellipse(x, y, q * .55, q * .24, 0, 0, TAU); g.fill(); } }, { wrap: 1, an: 8 }); return grain; }
LH.texGrain = texGrain;
function* makeHide(G, p, tm) {
  const L = [], wd = p === PLACES.plains ? '#a08865' : p === PLACES.frost ? '#8d8072' : p === PLACES.marsh ? '#7d725e' : '#8e785d'; let bi = 0;
  const wood = (g, up, k, x, y, z, rx, ry, rz) => { const q = g.attributes.position.array, uv = new Float32Array(q.length / 3 * 2), o = (++bi * .37) % 1, o2 = (bi * .61) % 1; for (let i = 0, j = 0; i < q.length; i += 3, j += 2) { uv[j] = (up ? q[i + 1] : q[i]) * .8 + o; uv[j + 1] = ((up ? q[i] : q[i + 1]) + q[i + 2]) * 1.6 + o2; } g.setAttribute('uv', new T.BufferAttribute(uv, 2)); const c = mix(wd, '#33281c', ((bi * .77) % 1) * .3); MK.paint(g, [c[0] * k, c[1] * k, c[2] * k]); L.push(MK.at(g, x, y, z, rx, ry, rz)); };
  const g = new T.Group(); g.position.copy(W.eye); const seg = 7, rd = 1.25, A = 1.75, at = (a, r) => [Math.sin(a) * r, -Math.cos(a) * r], roof = p !== PLACES.frost;
  for (let i = 0; i < seg; i++) { const a0 = lerp(-A, A, i / seg), a1 = lerp(-A, A, (i + 1) / seg), am = (a0 + a1) / 2, len = 2 * rd * Math.sin((a1 - a0) / 2) + .06, [x, z] = at(am, rd * Math.cos((a1 - a0) / 2)); // sill, plank wall, top beam
    wood(MK.box(len + .06, .06, .22, .016), 0, 1, x, -.52, z, 0, -am, 0); for (let q = 0; q < 4; q++) wood(MK.box(len, .2, .035, .01), 0, .5, x, -.66 - q * .215, z, 0, -am + (i % 2 ? .01 : -.012), (q % 2 ? .008 : -.01)); if (roof) wood(MK.box(len + .05, .09, .09, .02), 0, .5, x, .66 + (i % 2) * .008, z, 0, -am, 0);
    const [px, pz] = at(a0, rd); if (roof && i !== 3 && i !== 4 && i) wood(MK.turn([[0, 0], [.036, 0], [.032, 1.2], [0, 1.2]], 8), 1, .7, px, -.54, pz, 0, i, .01); }
  for (let i = 0; i < 9; i++) wood(MK.box(2.6, .05, .42, .01), 0, .5, -1.7 + i * .43, -1.52, 0, 0, PI / 2, 0);
  if (roof) for (let i = 0; i < 10; i++) wood(MK.box(3.0, .03, .4, .008), 0, .4, -1.85 + i * .41, .74 + (i % 2) * .02, .1, 0, PI / 2, .06);
  yield; if (p.snow) { const n = MK.noise(8), top = []; for (let i = 0; i < seg; i++) { const am = lerp(-A, A, (i + .5) / seg), [x, z] = at(am, rd * .985); top.push(MK.paint(MK.at(MK.blob(16, 8, (d) => [d[0] * .36, Math.max(0, d[1]) * (.045 + .03 * n(i * 3 + d[0] * 2, 0, d[2] * 2)), d[2] * .115]), x, -.49, z, 0, -am, 0), '#dfe8f0')); } const m = plain(), me = new T.Mesh(MK.join(top), m); dead.push(m); g.add(me); }
  yield;
  // a rolled blanket to rest the rifle on, its stripes in rings of their own
  const cloth = []; for (let i = 0; i < 15; i++) { const x = -.21 + i * .03, e = Math.min(1, Math.min(i, 15 - i) / 2 + .6), e2 = Math.min(1, Math.min(i + 1, 14 - i) / 2 + .6), R = (k) => .05 * k; cloth.push(MK.paint(MK.at(MK.wheelTurn([[i ? R(e) : 0, x], [R(e), x], [R(Math.max(e, e2)) * 1.03, x + .015], [R(e2), x + .03], [i === 14 ? 0 : R(e2), x + .03]], 14), 0, -.455, -1.17), [3, 5, 9, 11].includes(i) ? '#6e3a2a' : i === 4 || i === 10 ? '#8d8262' : '#474b36')); }
  const m2 = plain(), cm = new T.Mesh(MK.join(cloth), m2); dead.push(m2); g.add(cm); yield; texGrain(); yield;
  const m = plain({ map: texGrain() }), me = new T.Mesh(MK.join(L), m); g.add(me); dead.push(m); me.castShadow = me.receiveShadow = cm.receiveShadow = true;
  yield; if (roof) { // branches laid along the roof edge to break up its outline, dark against the sky
    const lt = texLeaf([p.bush, shadeHex(p.bush, -.05), shadeHex(p.ground.low, 0)], true), lm = foliage(lt, { cut: .45 }), C = new Cards(), r = MK.rand(3); lm.color.setRGB(.42, .42, .42); dead.push(lm); for (let i = 0; i < 150; i++) { const a = (r() - .5) * 2 * A, [x, z] = at(a, rd + r() * .16), s = .05 + r() * .05, t = (r() - .5) * 1.4, dr = Math.pow(.5 + .5 * Math.sin(a * 5 + 1) * Math.sin(a * 11), 2) * .15; C.add([x, .71 + r() * .04 - r() * dr, z], [Math.cos(a) * s, t * .05, Math.sin(a) * s], [(r() - .5) * .08, -s * (1.4 + r()), (r() - .5) * .05], [.05, .05, .95, .95], [0, -1, 0, 2], .8, .012); } g.add(new T.Mesh(C.geo(), lm)); }
  g.traverse((o) => { o.renderOrder = -2; }); G.add(g); W.hide = g; W.roll = cm; // (drawn first: it covers a lot of the picture)
}
W.update = function (dt) { FU.uTime.value += dt; };
return W;
};
})();
