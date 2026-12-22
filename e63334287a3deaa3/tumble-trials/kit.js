/*
 * The pieces a Tumble Trials course is dressed with: puffy arches, candy-striped posts, light bulbs round a rim, checkpoint
 * flags, hammer arms, lids for the pillars, fans and balloons. Made in code; load ../modelkit.js and ../scenery.js first.
 * Looks only: every collider stays the plain box, cylinder or ball in index.html, and these keep to its outline.
 *
 *   const KIT = TumbleKit(THREE, { lite })
 *   KIT.arch(w, c1, c2)      an inflatable arch over a gap w wide, standing on y = 0, with a board for its sign
 *   KIT.beam(sx, sy, sz, c)  a post or beam with coloured bands and end caps; short boxes come out as a rounded block
 *   KIT.pole(r, h, c)        the same for a cylinder            KIT.lid(r, low)   a domed lid with a star, for a pillar's top
 *   KIT.rim(R, tube)         a round rim set with bulbs         KIT.pad(r)        the rubber ring round a bounce pad
 *   KIT.post()               a checkpoint's flag post           KIT.flags(list)   every flag in a round as one waving mesh
 *   KIT.hammer()             a swinging hammer's arm, rod, end rings and stars, in the frame of its pillar
 *   KIT.fan(), KIT.blades()  a fan's cage and post, and its turning part            KIT.bunch(i)  three balloons on strings
 *   KIT.place(1 to 3), KIT.trophy()   the winners' stage: number plates and a trophy
 *   KIT.cyl(r, h, seg, tile) a cylinder with its edges rounded off, textured like the game's own
 *   KIT.hex(R, h)            a six-sided tile with a raised top, white, to be coloured per copy
 */
window.TumbleKit = function (THREE, o) {
  'use strict';
  const MK = window.MK, { clamp, lerp, smooth, mix } = MK, PI = Math.PI, TAU = PI * 2, lite = !!o.lite, n = (a, b) => lite ? b : a, made = new Map();
  const once = (k, fn) => { let g = made.get(k); if (!g) made.set(k, g = fn()); return g; };
  const NAVY = '#33265c', DEEP = '#24163f', YEL = '#ffcf3d', WHITE = '#fff8ee';
  const star = (r, d) => once('star' + r + d, () => { const p = []; for (let i = 0; i < 10; i++) { const a = PI / 2 + i / 10 * TAU, q = i % 2 ? r * 0.5 : r; p.push([Math.cos(a) * q, Math.sin(a) * q]); } return MK.slab(p, d, Math.min(d, r) * 0.22); });
  const starAt = (r, d, c, x, y, z, rx, ry, rz) => MK.paint(MK.at(star(r, d).clone(), x || 0, y || 0, z || 0, rx || 0, ry || 0, rz || 0), c);
  // a puffy bag: a ball pushed most of the way out to a box, fat in the middle and pinched where it meets the next one
  const bag = (w, h, d, c) => {
    const g = new THREE.SphereGeometry(1, n(14, 10), n(8, 6)), p = g.attributes.position, m = g.attributes.normal, e = 4.6, f = (v) => Math.sign(v) * Math.pow(Math.abs(v), e - 1), P = [w / 2, h / 2, d / 2];
    for (let i = 0; i < p.count; i++) { let x = p.getX(i), y = p.getY(i), z = p.getZ(i); const k = Math.pow(Math.pow(Math.abs(x), e) + Math.pow(Math.abs(y), e) + Math.pow(Math.abs(z), e), -1 / e); x *= k; y *= k; z *= k; const a = f(x) / P[0], b = f(y) / P[1], q = f(z) / P[2], l = Math.hypot(a, b, q) || 1; p.setXYZ(i, x * P[0], y * P[1], z * P[2]); m.setXYZ(i, a / l, b / l, q / l); }
    return MK.paint(g, (x, y, z) => mix(c, '#2a1450', 0.2 * smooth(0.6, 1, Math.abs(y) / P[1])));
  };
  function arch(w, c1, c2) {
    return once('arch' + w + c1 + c2, () => {
      const L = [], X = w / 2 + 0.5, H = 5.2, N = 5;
      for (const s of [-1, 1]) { for (let i = 0; i < N; i++) L.push(MK.at(bag(1.16, H / N + 0.12, 1.16, i % 2 ? WHITE : c1), s * X, (i + 0.5) * H / N, 0)); L.push(MK.at(bag(1.5, 0.34, 1.5, DEEP), s * X, 0.12, 0), MK.at(bag(1.5, 1.6, 1.5, YEL), s * X, 5.62, 0), starAt(0.46, 0.2, WHITE, s * X, 5.62, 0.76), starAt(0.46, 0.2, WHITE, s * X, 5.62, -0.76, 0, PI), starAt(0.62, 0.26, YEL, s * X, 7.0, 0)); }
      const K = Math.max(3, Math.round((w - 0.4) / 1.15) | 1), bw = (w - 0.4) / K; for (let i = 0; i < K; i++) L.push(MK.at(bag(bw + 0.12, 1.3, 1.16, i % 2 ? WHITE : c1), -w / 2 + 0.2 + bw * (i + 0.5), 5.6, 0));
      const sw = Math.min(w, 9), sh = sw / 4; L.push(MK.paint(MK.at(MK.block(sw + 0.42, sh + 0.42, 1.36, 0.2), 0, 5.6, 0), YEL)); L.push(MK.paint(MK.at(MK.block(sw + 0.1, sh + 0.1, 1.42, 0.04), 0, 5.6, 0), c2));
      if (!lite) { const B = Math.round((sw + 0.3) / 0.62); for (let i = 0; i <= B; i++) for (const y of [-1, 1]) for (const z of [-1, 1]) L.push(MK.paint(MK.at(new THREE.OctahedronGeometry(0.085, 0), lerp(-sw / 2 - 0.12, sw / 2 + 0.12, i / B), 5.6 + y * (sh / 2 + 0.12), z * 0.7), i % 2 ? '#fffbe0' : '#ffef9a')); }
      const P = Math.round(w / 0.8), pc = ['#ff5fa2', YEL, '#46d37a', '#38b6ff']; for (let i = 0; i < P; i++) { const x = -w / 2 + (i + 0.5) * w / P, y = 4.94 - Math.sin((i + 0.5) / P * PI) * 0.12; L.push(MK.paint(MK.at(MK.slab([[-0.24, 0], [0.24, 0], [0, -0.46]], 0.03, 0.006), x, y, 0, 0, 0, 0), pc[i % 4])); }
      return MK.join(L);
    });
  }
  // a post or beam: bands of colour wound round it, a cap at each end; lies along whichever side is longest
  function beam(sx, sy, sz, c) {
    return once('beam' + [sx, sy, sz].map((v) => v.toFixed(2)) + c, () => {
      const m = Math.max(sx, sy, sz), t = [sx, sy, sz].filter((v) => v !== m)[0] || m, th = Math.min(sx, sy, sz), light = MK.rgb(c)[0] + MK.rgb(c)[1] + MK.rgb(c)[2] > 1.6; if (m < th * 4) return MK.paint(MK.block(sx, sy, sz, th * 0.18), c);
      const w = sy === m ? sx : sx === m ? sz : sx, d = sy === m ? sz : sy, k = Math.max(4, Math.round(m / 0.9)), L = [], a = light ? WHITE : NAVY, b = light ? '#ff7ab0' : '#4a3a86'; for (let i = 0; i < k; i++) L.push(MK.paint(MK.at(MK.block(w, m / k + 0.02, d, Math.min(w, d) * 0.13, 1), 0, -m / 2 + (i + 0.5) * m / k, 0), i % 2 ? b : a));
      for (const s of [-1, 1]) L.push(MK.paint(MK.at(MK.block(w * 1.3, Math.min(w, d) * 0.6, d * 1.3, Math.min(w, d) * 0.16, 1), 0, s * (m / 2 - Math.min(w, d) * 0.28), 0), YEL)); let g = MK.join(L); if (sx === m && sy !== m) g = MK.at(g, 0, 0, 0, 0, 0, PI / 2); else if (sz === m && sy !== m) g = MK.at(g, 0, 0, 0, PI / 2); return g;
    });
  }
  const pole = (r, h, c) => once('pole' + r.toFixed(2) + h.toFixed(2) + c, () => { const k = Math.max(3, Math.round(h / 0.7)), seg = n(16, 9), p = []; for (let i = 0; i < k; i++) for (const [f, q] of [[0.001, 0.94], [0.08, 1], [0.92, 1], [0.999, 0.94]]) p.push([r * q, -h / 2 + (i + f) * h / k]); const light = c !== NAVY && MK.rgb(c)[0] + MK.rgb(c)[1] + MK.rgb(c)[2] > 1.6, b = light ? '#ff7ab0' : '#4a3a86'; return MK.join([MK.paint(MK.turn(p, seg), (x, y) => Math.floor((y + h / 2) / h * k) % 2 ? b : light ? WHITE : NAVY), MK.paint(MK.at(MK.ball(r * 1.5, r * 1.15, r * 1.5, n(12, 8)), 0, h / 2 + r * 0.4, 0), YEL)]); });
  const lid = (r, low) => once('lid' + r.toFixed(2) + low, () => { const h = low ? 0.1 : Math.min(0.7, r * 0.34), L = [MK.paint(MK.turn([[r * 1.06, -0.16], [r * 1.09, -0.08], [r * 1.06, 0.02], [r * 0.93, 0.05], [r * 0.85, h * 0.45], [r * 0.55, h * 0.88], [0.001, h]], n(32, 18)), (x, y, z) => Math.hypot(x, z) > r * 0.9 ? YEL : mix('#ff5fa2', '#ffffff', 0.12 * smooth(0, h, y))), starAt(r * 0.5, Math.max(0.05, r * 0.07), WHITE, 0, h, 0, -PI / 2)]; if (!lite) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = clamp(r * 0.075, 0.04, 0.16); L.push(MK.paint(MK.at(MK.ball(s, s, s, 6), Math.cos(a) * r * 1.0, 0.05, Math.sin(a) * r * 1.0), i % 2 ? '#ffffff' : '#ff9a3d')); } return MK.join(L); });
  const rim = (R, tube) => once('rim' + R + tube, () => { const L = [MK.paint(MK.at(new THREE.TorusGeometry(R, tube, n(10, 7), n(72, 40)), 0, 0, 0, PI / 2), NAVY)], N = Math.round(R * TAU / (lite ? 2.4 : 1.25)); for (let i = 0; i < N; i++) { const a = i / N * TAU, s = tube * 0.52; L.push(MK.paint(MK.at(MK.ball(s, s, s, 5), Math.cos(a) * (R + tube * 0.42), tube * 0.82, Math.sin(a) * (R + tube * 0.42)), i % 2 ? '#fffbe0' : '#ffd84d')); } return MK.join(L); });
  const pad = (r) => once('pad' + r, () => { const L = [MK.paint(MK.turn([[r + 0.02, -0.1], [r + 0.02, 0.08], [r + 0.08, 0.16], [r + 0.2, 0.15], [r + 0.27, 0.04], [r + 0.25, -0.1]], n(32, 18)), '#ff5fa2')]; for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; L.push(MK.paint(MK.at(MK.slab([[-0.13, -0.08], [0, 0.1], [0.13, -0.08], [0.13, 0.0], [0, 0.18], [-0.13, 0.0]], 0.05, 0.01), Math.cos(a) * (r + 0.27), -0.02, Math.sin(a) * (r + 0.27), 0, PI / 2 - a), WHITE)); } return MK.join(L); });
  const post = () => once('post', () => MK.join([MK.at(pole(0.12, 2.8, WHITE).clone(), 0, 1.4, 0), MK.paint(MK.turn([[0, 0.14], [0.2, 0.13], [0.34, 0.06], [0.36, 0], [0, 0]].reverse(), n(16, 9)), NAVY)]));
  // every flag of the round in one mesh: list of [x, y, z, way it flies (1 or -1)]; uv.x is how far from its post a point is
  const flagMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), clock = { value: 0 };
  flagMat.onBeforeCompile = (s) => { s.uniforms.uT = clock; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aOut;uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{float a=uT*5.+position.x*.9-aOut*4.6;transformed.z+=sin(a)*.17*aOut;transformed.y+=cos(a*.8)*.045*aOut-aOut*aOut*.05;}'); };
  function flags(list) {
    const pos = [], col = [], out = [], idx = [], nx = 9, ny = 4, W = 1.3, H = 0.86, C = [MK.rgb('#46d37a'), MK.rgb('#7bea4e'), MK.rgb('#ffffff')]; const st = []; for (let i = 0; i < 10; i++) { const a = PI / 2 + i / 10 * TAU, q = i % 2 ? 0.13 : 0.27; st.push([W * 0.42 + Math.cos(a) * q, Math.sin(a) * q]); }
    for (const [x, y, z, d] of list) {
      let b = pos.length / 3; for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { const u = i / nx, v = j / ny - 0.5, cut = u > 0.72 ? (u - 0.72) / 0.28 * (0.5 - Math.abs(v)) * 0.42 : 0; pos.push(x + d * (u - cut) * W, y + v * H * (1 - u * 0.12), z); out.push((u - cut) * W); col.push(...C[(Math.abs(v) > 0.3) ? 0 : 1]); } for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const p = b + j * (nx + 1) + i, q = p + nx + 1; idx.push(p, p + 1, q + 1, p, q + 1, q); }
      for (const f of [-1, 1]) { b = pos.length / 3; pos.push(x + d * W * 0.42, y, z + f * 0.02); out.push(W * 0.42); col.push(...C[2]); for (const [sx, sy] of st) { pos.push(x + d * sx, y + sy, z + f * 0.02); out.push(sx); col.push(...C[2]); } for (let i = 0; i < 10; i++) idx.push(b, b + 1 + i, b + 1 + (i + 1) % 10); }
    }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('aOut', new THREE.Float32BufferAttribute(out, 1)); const nor = new Float32Array(pos.length); for (let i = 0; i < nor.length; i += 3) { nor[i + 1] = 0.55; nor[i + 2] = 0.83; } g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx); const m = new THREE.Mesh(g, flagMat); m.frustumCulled = false; return m;
  }
  const hammer = () => once('hammer', () => {
    const L = [MK.at(beam(3.6, 0.36, 0.36, NAVY).clone(), 1.8, 4.8, 0), MK.at(pole(0.17, 2.9, NAVY).clone(), 3.3, 3.32, 0), MK.paint(MK.at(MK.ball(0.34, 0.34, 0.34, n(14, 9)), 3.3, 4.8, 0), YEL), MK.paint(MK.at(MK.block(0.62, 0.3, 0.8, 0.1), 3.3, 1.9, 0), YEL), MK.paint(MK.at(MK.block(1.05, 0.5, 1.05, 0.14), 0, 4.8, 0), YEL)];
    for (const s of [-1, 1]) { L.push(MK.paint(MK.at(MK.turn([[0.845, -0.16], [0.9, -0.12], [0.9, 0.1], [0.84, 0.15], [0.62, 0.15], [0.56, 0.08], [0.001, 0.06]], n(28, 16)), 3.3, 1.05, s * 0.85, s * PI / 2), (x, y, z) => Math.hypot(x - 3.3, y - 1.05) > 0.58 ? '#ffffff' : '#ff5a6e')); L.push(starAt(0.4, 0.1, YEL, 3.3, 1.05, s * 0.93, 0, s > 0 ? 0 : PI)); } return MK.join(L);
  });
  const fan = () => once('fan', () => { const L = [MK.at(pole(0.35, 7.4, NAVY).clone(), 0, -5.9, 0), MK.paint(new THREE.TorusGeometry(2.1, 0.3, n(12, 8), n(40, 24)), (x, y) => Math.floor((Math.atan2(y, x) / TAU + 1) * 16) % 2 ? YEL : NAVY)]; for (const z of [-0.3, 0.3]) { for (const r of [1.15]) L.push(MK.paint(MK.at(new THREE.TorusGeometry(r, 0.03, 4, n(22, 16)), 0, 0, z), WHITE)); for (let i = 0; i < n(10, 8); i++) { const a = i / n(10, 8) * TAU, g = new THREE.CylinderGeometry(0.03, 0.03, 1.75, 4, 1, true); L.push(MK.paint(MK.at(MK.at(g, 0, 1.13, 0), 0, 0, z * 0.95, 0, 0, a), WHITE)); } L.push(MK.paint(MK.at(MK.ball(0.36, 0.36, 0.12, n(14, 9)), 0, 0, z * 1.25), '#ff5fa2'), starAt(0.22, 0.06, WHITE, 0, 0, z * 1.25 + Math.sign(z) * 0.12, 0, z > 0 ? 0 : PI)); } return MK.at(MK.join(L), 0, 0, 0, 0, PI / 2); });
  // four broad blades with a twist, turning about x
  const blades = () => once('blades', () => { const L = [MK.paint(MK.at(MK.turn([[0, -0.2], [0.3, -0.2], [0.3, 0.2], [0, 0.2]], n(14, 9)), 0, 0, 0, 0, 0, PI / 2), DEEP)]; for (let k = 0; k < 4; k++) { const g = MK.loft([{ y: 0.2, w: 0.16, d: 0.05 }, { y: 0.8, w: 0.34, d: 0.05 }, { y: 1.5, w: 0.42, d: 0.04 }, { y: 1.72, w: 0.3, d: 0.02 }], { seg: 10, sub: 2 }); const p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), t = PI / 2 + lerp(0.75, 0.35, y / 1.8), c = Math.cos(t), s = Math.sin(t); p.setXYZ(i, x * c + z * s, y, -x * s + z * c); } g.computeVertexNormals(); L.push(MK.at(MK.paint(g, k % 2 ? '#ffffff' : '#8ae9ff'), 0, 0, 0, k * PI / 2)); } return MK.join(L); });
  const bunch = (i) => once('bunch' + i % 3, () => { const C = [['#ff5fa2', YEL, '#38b6ff'], ['#46d37a', '#ff9f43', '#8a5cff'], ['#38b6ff', '#ff5f5f', '#ffe27a']][i % 3], L = [MK.paint(MK.at(MK.block(0.4, 0.3, 0.4, 0.08), 0, 0.15, 0), NAVY)]; [[-0.52, 3.3, 0.12], [0.5, 3.6, -0.16], [0.02, 4.35, 0.2]].forEach(([x, y, z], k) => { const g = MK.turn([[0.001, -0.62], [0.09, -0.6], [0.05, -0.54], [0.2, -0.44], [0.42, -0.18], [0.5, 0.12], [0.42, 0.4], [0.2, 0.57], [0.001, 0.6]], n(18, 11)); L.push(MK.paint(MK.at(g, x, y, z), (px, py, pz, nx, ny, nz) => mix(C[k], '#ffffff', 0.75 * smooth(0.9, 0.98, nx * -0.45 + ny * 0.6 + nz * 0.65)))); L.push(MK.paint(MK.tube([[0, 0.25, 0], [x * 0.35, y * 0.45, z], [x, y - 0.6, z]], 0.014, 4), '#ffffff')); }); return MK.join(L); });

  // the winners' stage: a numbered plate for the front of each step, and a trophy taller than a contestant
  const place = (i) => once('place' + i, () => {
    const P = { 1: [[-0.17, 0.2], [0.03, 0.36], [0.03, -0.36]], 2: [[-0.2, 0.2], [-0.08, 0.35], [0.12, 0.33], [0.2, 0.14], [0.02, -0.12], [-0.2, -0.33], [0.22, -0.33]], 3: [[-0.19, 0.27], [0.0, 0.36], [0.18, 0.22], [0.06, 0.03], [0.2, -0.16], [0.02, -0.36], [-0.2, -0.25]] }[i], s = [0, 1.5, 0.98, 0.72][i], D = [];
    for (let k = 0; k < 20; k++) { const a = k / 20 * TAU, q = k % 2 ? 0.62 : 0.55; D.push([Math.cos(a) * q, Math.sin(a) * q]); }
    return MK.at(MK.join([MK.paint(MK.slab(D, 0.1, 0.02), [0, '#ff4f9a', '#8a5cff', '#38b6ff'][i]), MK.paint(MK.at(MK.tube(P.map(([x, y]) => [x, y, 0]), 0.075, 7, i === 1 ? 0 : undefined), 0, 0, 0.07, 0, 0, 0, 1, 1, 0.6), WHITE)]), 0, 0, 0.04, 0, 0, 0, s, s, 1);
  });
  const trophy = () => once('trophy', () => {
    const G = (x, y, z, nx, ny, nz) => mix(mix('#e09a1c', '#ffd84d', smooth(-0.5, 0.6, ny * 0.7 + nz * 0.5)), '#fffbe0', 0.8 * smooth(0.86, 0.98, nx * -0.5 + ny * 0.35 + nz * 0.78)), L = [MK.paint(MK.block(1.5, 0.5, 1.5, 0.12), (x, y) => '#3a2a68'), MK.paint(MK.at(MK.block(1.15, 0.4, 1.15, 0.1), 0, 0.42, 0), '#5a4596')];
    L.push(MK.paint(MK.turn([[0.42, 0.6], [0.44, 0.7], [0.16, 0.86], [0.11, 1.15], [0.2, 1.26], [0.12, 1.36], [0.42, 1.55], [0.72, 1.95], [0.84, 2.5], [0.9, 2.62], [0.86, 2.7], [0.78, 2.6], [0.62, 2.1], [0.001, 1.75]], n(32, 18)), G)); for (const s of [-1, 1]) L.push(MK.paint(MK.tube([[s * 0.8, 2.42, 0], [s * 1.18, 2.46, 0], [s * 1.26, 2.1, 0], [s * 0.98, 1.78, 0], [s * 0.58, 1.72, 0]], 0.075, 8), G)); L.push(starAt(0.4, 0.14, WHITE, 0, 2.18, 0.72, -0.18), starAt(0.24, 0.08, YEL, 0, 0.44, 0.59)); return MK.at(MK.join(L), 0, 0.25, 0);
  });

  // ---------- plain shapes with softer edges ----------
  function cyl(r, h, seg, tile) {
    const b = Math.min(0.12, r * 0.2, h * 0.22), pos = [], nor = [], uv = [], idx = [], ks = 2, y1 = h / 2; seg = seg || 28;
    const row = (rad, y, nr, ny, cap) => { const s0 = pos.length / 3; for (let i = 0; i <= seg; i++) { const a = i / seg * TAU, s = Math.sin(a), c = Math.cos(a); pos.push(rad * s, y, rad * c); nor.push(s * nr, ny, c * nr); if (cap) uv.push(tile ? rad * s / tile + 0.5 : s / 2 * rad / r + 0.5, tile ? rad * c / tile + 0.5 : c / 2 * rad / r + 0.5); else uv.push(i / seg * (tile ? TAU * r / tile : 1), (y + y1) / h * (tile ? h / tile : 1)); } return s0; };
    const join = (a, c, up) => { for (let i = 0; i < seg; i++) if (up) idx.push(a + i, a + i + 1, c + i + 1, a + i, c + i + 1, c + i); else idx.push(a + i, c + i + 1, a + i + 1, a + i, c + i, c + i + 1); };
    const side = []; for (let k = ks; k >= 1; k--) { const t = k / ks * PI / 4; side.push(row(r - b + b * Math.cos(t), -y1 + b - b * Math.sin(t), Math.cos(t), -Math.sin(t))); } side.push(row(r, -y1 + b, 1, 0), row(r, y1 - b, 1, 0)); for (let k = 1; k <= ks; k++) { const t = k / ks * PI / 4; side.push(row(r - b + b * Math.cos(t), y1 - b + b * Math.sin(t), Math.cos(t), Math.sin(t))); } for (let k = 0; k < side.length - 1; k++) join(side[k], side[k + 1], true);
    for (const s of [1, -1]) { const C = []; for (let k = 0; k <= ks; k++) { const t = PI / 4 + k / ks * PI / 4; C.push(row(r - b + b * Math.cos(t), s * (y1 - b + b * Math.sin(t)), Math.cos(t), s * Math.sin(t), true)); } for (let k = 0; k < ks; k++) join(C[k], C[k + 1], s > 0); const m = pos.length / 3; pos.push(0, s * y1, 0); nor.push(0, s, 0); uv.push(0.5, 0.5); const q = C[ks]; for (let i = 0; i < seg; i++) if (s > 0) idx.push(q + i, q + i + 1, m); else idx.push(q + i + 1, q + i, m); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); return g;
  }
  function hex(R, h) {
    return once('hex' + R + h, () => {
      const pos = [], idx = [], b = 0.07, ring = (r, y) => { const s = pos.length / 3; for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; pos.push(Math.sin(a) * r, y, Math.cos(a) * r); } return s; }, y = h / 2, rs = [ring(R - b, -y), ring(R, -y + b), ring(R, y - b), ring(R - b, y), ring(R * 0.76, y), ring(R * 0.7, y - 0.035)]; const c = pos.length / 3; pos.push(0, y - 0.035, 0); const c2 = c + 1; pos.push(0, -y, 0);
      for (let k = 0; k < rs.length - 1; k++) for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, a = rs[k], d = rs[k + 1]; idx.push(a + i, a + j, d + j, a + i, d + j, d + i); } for (let i = 0; i < 6; i++) { idx.push(rs[5] + i, rs[5] + (i + 1) % 6, c); idx.push(rs[0] + (i + 1) % 6, rs[0] + i, c2); }
      let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = MK.facet(g); return MK.paint(g, (x, yy, z, nx, ny) => { const r = Math.max(...[0, 1, 2].map((k) => Math.abs(x * Math.sin((k + 0.5) * PI / 3) + z * Math.cos((k + 0.5) * PI / 3)))) / (R * 0.866); return ny > 0.5 && r < 0.72 ? [1, 1, 1] : ny > 0.5 ? [0.9, 0.9, 0.92] : [0.8, 0.8, 0.84]; });
    });
  }
  return { arch, beam, pole, lid, rim, pad, post, flags, hammer, fan, blades, bunch, place, trophy, cyl, hex, star: starAt, tick(t) { clock.value = t; } };
};
