/*
 * Greenroom: the surfer. A person from ../modelkit.js on a board made here, posed every picture from what the core says is happening:
 * paddling, standing up, leaning on a rail, coming off the lip, tucked in the barrel, flying, and going under. Looks only.
 *
 * How it works. The board goes where `at` says and tips onto its rail. The rider is worked out in the board's own space, always as if
 * they stood left foot forward: x to the nose, y up out of the deck, z to the toes. A goofy rider is the same pose in a mirror.
 *   - a pose is about forty numbers (how low the hips are, how open the shoulders, where each hand is ...), each on its own spring, quick
 *     hips and slow arms, so parts of the body arrive one after the other
 *   - feet are planted: the hips move, then each leg is bent to reach its spot on the deck. Hands are done the same way
 *   - a fall is a loose body of 15 points tied together with sticks, thrown about by the water, on a leash to a board that floats
 */
(function () {
  'use strict';
  const SF = window.SF, T = window.THREE, MK = window.MK, { clamp, lerp, smooth } = SF, PI = Math.PI, TAU = PI * 2;

  // who you can be, what they wear, what they ride. Earned by playing (game.js). stance: 1 left foot forward, -1 right foot forward (goofy)
  SF.RIDERS = [
    { id: 'marisol', n: 'Marisol', h: 1.70, stance: 1, skin: '#a9704c', hair: { style: 'pony', color: '#2b1a12' }, mus: 0.45, build: { shoulder: 0.95, chest: 0.94, waist: 0.90, hip: 1.03, arm: 0.92, neck: 0.92 } },
    { id: 'callum', n: 'Callum', h: 1.82, stance: 1, skin: '#dba987', hair: { style: 'side', color: '#a87b42' }, mus: 1, build: { shoulder: 1.05, chest: 1.02, waist: 0.93 } },
    { id: 'zuri', n: 'Zuri', h: 1.73, stance: -1, skin: '#6a412d', hair: { style: 'bun', color: '#1a1110' }, mus: 0.45, build: { shoulder: 0.97, chest: 0.95, waist: 0.91, hip: 1.03, arm: 0.94, neck: 0.94 } },
    { id: 'tamati', n: 'Tamati', h: 1.79, stance: 1, skin: '#8d5a3c', hair: { style: 'locs', color: '#1d1513' }, mus: 1, build: { shoulder: 1.09, chest: 1.06, arm: 1.08, leg: 1.04 } }
  ];
  // suit: 'shorts' (boardshorts; top: 1 adds a rash vest), 'spring' (short arms and legs), 'full'. a the main colour, b the panels, c the small bits, cut how it's pieced together
  SF.OUTFITS = [
    { id: 'harbour', n: 'Harbour', suit: 'full', a: '#1c222c', b: '#1d6f8f', c: '#ff7a3c', cut: 1 },
    { id: 'coral', n: 'Coral', suit: 'shorts', a: '#f26a4b', b: '#fff1dc', c: '#26407a', cut: 1 },
    { id: 'fern', n: 'Fern', suit: 'spring', a: '#1f4a43', b: '#d8c47e', c: '#f3ead2', cut: 2 },
    { id: 'slate', n: 'Slate', suit: 'full', a: '#20242b', b: '#5b6673', c: '#c6f04a', cut: 2 },
    { id: 'papaya', n: 'Papaya', suit: 'shorts', top: 1, a: '#21314f', b: '#ffa62e', c: '#fff3da', cut: 1 },
    { id: 'glow', n: 'Afterglow', suit: 'full', a: '#241c3c', b: '#8c3fae', c: '#48e0c0', cut: 3 }
  ];
  // l long, w wide, nose how full it is (0 a needle, 1 round), tail: 'squash' 'swallow' 'pin'. a the board, b and c the spray, art which picture
  SF.BOARDS = [
    { id: 'daybreak', n: 'Daybreak', l: 1.83, w: 0.482, nose: 0.25, tail: 'squash', a: '#f7f5ee', b: '#ff6a3a', c: '#ffc24a', pad: '#23262d', art: 0 },
    { id: 'sardine', n: 'Sardine', l: 1.70, w: 0.525, nose: 0.62, tail: 'swallow', a: '#f3e9cf', b: '#1f7f8c', c: '#0f4456', pad: '#6b4a32', art: 1 },
    { id: 'tallorder', n: 'Tall Order', l: 2.02, w: 0.470, nose: 0.08, tail: 'pin', a: '#f6f6f4', b: '#d8263c', c: '#1b2436', pad: '#23262d', art: 2 },
    { id: 'limeline', n: 'Lime Line', l: 1.80, w: 0.485, nose: 0.28, tail: 'squash', a: '#dff25a', b: '#16323a', c: '#ffffff', pad: '#16323a', art: 3 },
    { id: 'parrotfish', n: 'Parrotfish', l: 1.78, w: 0.495, nose: 0.4, tail: 'swallow', a: '#17b3b0', b: '#ff6fa3', c: '#ffe27a', pad: '#fff4e0', art: 4 },
    { id: 'comet', n: 'Night Comet', l: 1.88, w: 0.478, nose: 0.18, tail: 'pin', a: '#1c1f3a', b: '#7ff0d8', c: '#b88cff', pad: '#0f1122', art: 5 }
  ];

  // ---------- shader extras: crisp panels, seams, skin and board sprays, worked out from where a point is on the standing body or the bare board ----------
  // It hooks into SF.propMat's own code. If that code changes shape the hooks miss, and the plain painted colours show instead.
  const f1 = (v) => ({ value: v }), c3 = (h) => { const c = MK.rgb(h); return { value: new T.Vector3(c[0], c[1], c[2]) }; }, v4 = (a, b, c, d) => ({ value: new T.Vector4(a, b, c, d) });
  function dress(m, code, uni) {
    Object.assign(m.uniforms, uni); let names = ''; for (const k in uni) names += 'uniform ' + (uni[k].value.isVector4 ? 'vec4 ' : uni[k].value.isVector3 ? 'vec3 ' : 'float ') + k + ';\n';
    const v = m.vertexShader, f = m.fragmentShader, main = /void main\(\) \{/, hook = /ro = vF\.x;/; m.plain = !hook.test(f) || !main.test(v); if (m.plain) return m;
    m.vertexShader = 'attribute vec2 part; varying vec2 vP; varying vec3 vO;\n' + v.replace(main, 'void main() { vP = part; vO = position;');
    m.fragmentShader = f.replace(main, names + `varying vec2 vP; varying vec3 vO;
      float ns(vec2 p) { return texture2D(uNoise, p).r; }
      vec3 dent(vec3 N, float h) { vec3 a = dFdx(vW), b = dFdy(vW), r = cross(b, N), s = cross(N, a); float d = dot(a, r); vec3 g = sign(d) * (dFdx(h) * r + dFdy(h) * s); float m = 0.7 * abs(d) / max(length(g), 1e-9); return normalize(abs(d) * N - g * min(1.0, m)); }
      float line(float d, float w) { float e = fwidth(d) + 1e-5; return 1.0 - smoothstep(w, w + e * 1.2, abs(d)); }
      float side(float d) { float e = fwidth(d) + 1e-5; return smoothstep(-e, e, d); }
      ${code}
      void main() {`).replace(hook, 'ro = vF.x; art(col, ro, N);');
    return m;
  }
  // body: vP.x says which part (1 trunk, 2 shorts, 3 hair, 4 hands, feet and head, 5 arm, 6 leg, 7 neck), vP.y the soft shading baked in.
  // uS: how far down the sleeve, leg and collar go, and whether the trunk is covered; uH: the cut, 2 for bright hems, how tall
  const BODY = `
    void art(inout vec3 col, inout float ro, inout vec3 N) {
      float k = floor(vP.x + 0.5); if (k < 0.5) return; vec3 p = vO / uH.w; float x = abs(p.x), ao = vP.y, n = ns(p.xy * 3.1 + p.z * 1.7), fine = ns(p.xy * 23.0 + p.zy * 17.0);
      if (k == 4.0) { col *= 0.88 + 0.24 * n; ro = 0.47 + 0.18 * fine; return; }
      if (k == 3.0) { float a = atan(p.x, p.z), s = ns(vec2(a * 0.9 + p.y * 0.8, p.y * 1.1)), t = ns(vec2(a * 3.1 + p.y * 1.5, p.y * 1.6 + 0.4)); col *= 0.45 + 0.95 * s * s + 0.35 * t; ro = 0.34 + 0.22 * t; N = dent(N, s * 0.007 + t * 0.004); return; }
      float h = 0.0, suit = 0.0, edge = 1.0; vec3 c = uA;
      if (k == 2.0) {
        float o = p.y, w = 0.006 * sin(p.z * 60.0 + p.x * 34.0); c = mix(uA, uB, side(0.424 + w - o) * side(o - 0.385 - w)); c = mix(c, uC, side(0.412 + w - o) * side(o - 0.397 - w)); c = mix(c, uB, side(o - 0.576));
        c = mix(c, uC, line(x - 0.003 - 0.35 * max(0.0, 0.580 - o), 0.0013) * step(0.0, p.z) * step(0.546, o) * step(o, 0.586));
        h = n * 0.006 + sin(p.z * 60.0 + p.y * 30.0 + n * 9.0) * 0.0007; col = c * ao; ro = 0.50 + 0.1 * fine; N = dent(N, h); return;
      }
      if (k == 1.0) suit = uS.w; else if (k == 5.0) { edge = p.y - uS.x; suit = side(edge); } else if (k == 6.0) { edge = p.y - uS.y; suit = side(edge); } else if (k == 7.0) { edge = uS.z - p.y; suit = side(edge); }
      vec3 sk = uSkin * (0.88 + 0.24 * n) * mix(vec3(1.0), vec3(1.06, 0.95, 0.92), smoothstep(0.5, 0.8, n));
      if (k == 1.0 && suit < 0.5) { // the shape of a back and a chest
        float back = step(p.z, 0.0), y = p.y;
        h -= back * 0.0050 * exp(-x * x * 5200.0) * smoothstep(0.56, 0.62, y) * smoothstep(0.86, 0.80, y);
        h += back * 0.0060 * exp(-pow((x - 0.050) * 30.0, 2.0) - pow((y - 0.765) * 24.0, 2.0)) + back * 0.0034 * exp(-pow((x - 0.030) * 60.0, 2.0)) * smoothstep(0.72, 0.62, y);
        h += (1.0 - back) * 0.0062 * smoothstep(0.012, 0.030, x) * smoothstep(0.088, 0.055, x) * smoothstep(0.716, 0.742, y) * smoothstep(0.815, 0.775, y);
        h -= (1.0 - back) * 0.0026 * exp(-x * x * 9000.0) * smoothstep(0.57, 0.60, y) * smoothstep(0.80, 0.76, y);
        h += (1.0 - back) * 0.0015 * smoothstep(0.004, 0.012, x) * smoothstep(0.040, 0.030, x) * (0.5 + 0.5 * cos((y - 0.612) * 165.0)) * smoothstep(0.585, 0.60, y) * smoothstep(0.725, 0.70, y);
        h *= uMus * uH.w;
      }
      if (k == 5.0) h += uMus * (0.0045 * exp(-pow((p.y - 0.770) * 30.0, 2.0)) - 0.0036 * exp(-pow((p.y - 0.733) * 60.0, 2.0)));
      float skR = 0.47 + 0.18 * fine;
      if (suit > 0.0) { // rubber: panels, flat seams, creases at the elbow and knee
        float cut = uH.x, s = 0.0, pan = 0.0, w;
        if (cut < 1.5) { w = p.y - 0.752 - (p.z > 0.0 ? 0.018 : -0.012) + x * 0.25; if (k == 1.0) { pan = side(w); s = line(w, 0.0016); } else if (k == 5.0) { w = p.y - 0.652; pan = side(w); s = line(w, 0.0014); } else if (k == 7.0) pan = 1.0; }
        else if (cut < 2.5) { w = k == 1.0 ? x - 0.070 + 0.16 * abs(p.y - 0.64) : k == 6.0 ? x - 0.060 : k == 5.0 ? x - 0.108 : -1.0; pan = side(w); s = line(w, 0.0014); }
        else { w = p.y - 0.70 + p.x * 0.55; if (k == 1.0) { pan = side(w) * side(0.055 - w); s = line(w, 0.0014) + line(w - 0.055, 0.0014); } else if (k == 5.0) pan = side(0.60 - p.y) * side(p.y - 0.545); else if (k == 6.0) pan = side(p.y - 0.35) * side(0.385 - p.y); }
        c = mix(uA, uB, pan);
        if (k == 1.0) { s = max(s, line(p.y - 0.565 + p.z * 0.1, 0.0013)); float d = length(vec2(p.x - 0.045, p.y - 0.765)) - 0.010; c = mix(c, uC, side(-d) * step(0.0, p.z)); c = mix(c, uC * 0.8, line(x, 0.0020) * step(p.z, 0.0) * step(0.62, p.y) * 0.9); }
        if (k == 6.0) { float kn = length(vec2(x - 0.052, (p.y - 0.285) * 0.62)), fr = step(0.012, p.z); c = mix(c, uA * 0.55 + 0.004, side(0.022 - kn) * fr); s = max(s, line(kn - 0.022, 0.0009) * fr); s = max(s, line(p.z + 0.004, 0.0011) * step(0.05, x)); }
        c = mix(c, c * 0.42 + uC * 0.05, clamp(s, 0.0, 1.0)); c = mix(c, uC, smoothstep(0.012, 0.0105, edge) * step(1.5, uH.y) * step(k, 6.5) * 0.9); c *= 1.0 - 0.35 * smoothstep(0.003, 0.0, edge);
        h += (n - 0.5) * 0.008 + 0.0011 * sin((p.y + n * 0.02) * 260.0) * (k == 5.0 ? smoothstep(0.035, 0.0, abs(p.y - 0.637)) : k == 6.0 ? smoothstep(0.04, 0.0, abs(p.y - 0.283)) : k == 1.0 ? smoothstep(0.05, 0.0, abs(p.y - 0.615)) : 0.0);
      }
      col = mix(sk, c, suit) * ao; ro = mix(skR, 0.54 + 0.14 * fine + 0.10 * n, suit); N = dent(N, h);
    }`;
  // board: vO.z to the nose, vO.x across (metres); vP.x 1 at the stringer to 2 at the rail, vP.y 1 on the deck, 0 underneath. uB: half its length, which picture
  const PLANK = `
    void art(inout vec3 col, inout float ro, inout vec3 N) {
      if (vP.x < 0.5) return; vec3 p = vO, c = uA; float x = abs(p.x), z = p.z / uB1.x, top = step(0.5, vP.y), st = uB1.y, e = vP.x - 1.0, n = ns(p.xz * 1.7), f = ns(p.xz * 9.0), ro0 = 0.08 + 0.05 * n;
      if (st < 0.5) { float d = z - 0.36 - 0.9 * x; c = mix(c, uB, side(d)); c = mix(c, uC, side(d + 0.075) * side(-d - 0.02)); d = -0.60 - z - x * 0.7; c = mix(c, uB, side(d)); c = mix(c, uC, side(d + 0.05) * side(-d - 0.015)); }
      else if (st < 1.5) { float d = e - 0.72 + 0.05 * sin(z * 9.0); c = mix(c, uB, side(d)); c = mix(c, uC, line(d + 0.05, 0.014)); d = length(vec2(p.x, p.z - 0.42)); c = mix(c, uC, line(d - 0.062, 0.006) * top); c = mix(c, uB, side(0.036 - d) * top); }
      else if (st < 2.5) { float d = 0.075 * (1.15 - z) - x; c = mix(c, uB, side(d)); c = mix(c, uC, line(d + 0.012, 0.0035)); c = mix(c, uC, side(z - 0.80)); }
      else if (st < 3.5) { float q = fract((z + 1.0) * 4.0 + x * 5.0), on = step(0.18, z) * step(z, 0.88); c = mix(c, uB, side(0.42 - q) * on); c = mix(c, uC, side(0.56 - q) * side(q - 0.48) * on); c = mix(c, uB, side(e - 0.90)); }
      else if (st < 4.5) { float a = sin(p.z * 5.0 + sin(p.x * 9.0) * 0.9) * 0.10, d = p.x - a + 0.02; c = mix(c, uB, side(d)); c = mix(c, uC, line(d, 0.011)); c = mix(c, uC, side(0.030 - length(vec2(p.x + 0.09, p.z - 0.60))) * top); }
      else { float t = clamp((0.55 - p.z) / 1.2, 0.0, 1.0), d = abs(p.x + 0.05 - (0.55 - p.z) * 0.10); c = mix(c, mix(uC, uA, t), side(0.052 * (1.0 - t) - d) * step(p.z, 0.55)); c = mix(c, uB, side(0.055 - length(vec2(p.x + 0.05, p.z - 0.55)))); vec2 g = fract(p.xz * 26.0) - 0.5; float s = texture2D(uNoise, floor(p.xz * 26.0) / 256.0 + 0.302).a; c += uB * smoothstep(0.16, 0.05, length(g)) * step(0.86, s) * 0.8; c = mix(c, uB, line(e - 0.93, 0.014)); }
      c = mix(c, c * 0.45 + vec3(0.02, 0.012, 0.006), line(p.x, 0.0016) * 0.75);
      float wax = top * smoothstep(0.46, 0.34, z) * smoothstep(-0.50, -0.42, z) * smoothstep(0.94, 0.72, e), b = smoothstep(0.42, 0.62, f) * wax; c = mix(c, mix(c, vec3(0.74, 0.74, 0.70), 0.30), b);
      col = c * (0.93 + 0.1 * n); ro = mix(ro0, 0.55, wax * 0.75); N = dent(N, b * 0.0009);
    }`;

  // ---------- the board ----------
  const RAIL = 0.42;
  function shape(k) { // half its width, how much it curves up, and how thick it is, z from -1 (tail) to 1 (nose)
    const W = k.w / 2, L = k.l / 2, z0 = 0.05, tw = k.tail === 'squash' ? 0.52 : k.tail === 'swallow' ? 0.60 : 0;
    const half = (z) => { if (z > z0) { const u = (z - z0) / (1 - z0); return W * Math.pow(Math.max(0, 1 - Math.pow(u, 2.15)), lerp(0.92, 0.52, k.nose)); } const u = (z0 - z) / (1 + z0); if (!tw) return W * Math.pow(Math.max(0, 1 - Math.pow(u, 2.7)), 0.66); return W * (1 - (1 - tw) * Math.pow(u, 2.3)) * Math.sqrt(clamp((1 - u) / 0.018, 0.02, 1)); };
    const rise = (z) => z > 0 ? 0.125 * Math.pow(z, 2.5) : 0.050 * Math.pow(-z, 2.3), thick = (z) => 0.061 * (1 - 0.72 * Math.pow(Math.abs(z > z0 ? (z - z0) / (1 - z0) : (z0 - z) / (1 + z0)), 2.6));
    return { L, W, half, rise, thick, deck: (m) => { const z = clamp(m / L, -1, 1); return rise(z) + thick(z); } };
  }
  function plank(k, det) {
    const S = shape(k), nz = det > 1 ? 54 : 34, nx = det > 1 ? 11 : 7, P = [], A = [], I = [], row = nx * 4, notch = k.tail === 'swallow' ? 0.085 : 0;
    for (let i = 0; i <= nz; i++) {
      const t = i / nz * 2 - 1, z = Math.sin(t * PI / 2) * 0.55 + t * 0.45, w = Math.max(0.003, S.half(z)), th = Math.max(0.006, S.thick(z)), y = S.rise(z);
      for (let j = 0; j < row; j++) { // round the rail: over the deck from one side to the other, then back underneath
        const a = j / row * TAU, c = Math.cos(a), top = Math.sin(a) >= 0, e = Math.abs(c), x = w * c, h = top ? RAIL + (1 - RAIL) * Math.pow(Math.max(0, 1 - Math.pow(e, 2.5)), 0.55) : RAIL * (1 - Math.pow(Math.max(0, 1 - Math.pow(e, 5)), 0.5));
        const n0 = notch * Math.pow(Math.max(0, 1 - e * 1.02), 1) * smooth(-0.72, -1, z); P.push(x, y + th * h, z * S.L + n0); A.push(1 + e, top ? 1 : 0);
      }
      if (i < nz) for (let j = 0; j < row; j++) { const a = i * row + j, b = i * row + (j + 1) % row; I.push(a, b, a + row, b, b + row, a + row); }
    }
    for (const [i, s] of [[0, 1], [nz, -1]]) { const m = P.length / 3; let x = 0, y = 0, z = 0; for (let j = 0; j < row; j++) { x += P[(i * row + j) * 3]; y += P[(i * row + j) * 3 + 1]; z += P[(i * row + j) * 3 + 2]; } P.push(0, y / row, z / row); A.push(1.5, 1); for (let j = 0; j < row; j++) { const a = i * row + j, b = i * row + (j + 1) % row; if (s > 0) I.push(m, b, a); else I.push(m, a, b); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); MK.paint(g, k.a, { r: 0.1 }); const L = [g], pc = k.pad, D = (z) => S.deck(z);
    // the grip under the back foot: three pieces with a kick at the end; the plug for the leash; three fins
    const lie = (z) => Math.atan2(D(z + 0.04) - D(z - 0.04), 0.08), tail = -S.L, bx = (w, h, d, x, z, ry, up) => MK.paint(MK.at(MK.box(w, h, d, 0.004, 1), x, D(z) + h * 0.35 + (up || 0), z, -lie(z), ry || 0, 0), pc, { r: 0.85 });
    const pz = tail + 0.27; for (const s of [-1, 0, 1]) for (let r = 0; r < 4; r++) L.push(bx(s ? 0.076 : 0.064, 0.008, 0.050, s * 0.077, pz + 0.085 - r * 0.056 - Math.abs(s) * 0.012, s * -0.10)); L.push(MK.paint(MK.at(MK.box(0.20, 0.026, 0.030, 0.010, 1), 0, D(pz - 0.12) + 0.012, pz - 0.125, 0.5), pc, { r: 0.85 }));
    const pl = tail + 0.085; L.push(MK.paint(MK.at(MK.turn([[0, 0], [0.014, 0], [0.014, 0.004], [0, 0.004]], 10), 0, D(pl) - 0.001, pl), '#1a1c22', { r: 0.4 }));
    const fin = (x, z, h, tilt, toe) => { const o = [[0.055, 0], [0.030, -h * 0.55], [-0.018, -h * 0.92], [-0.050, -h], [-0.048, -h * 0.86], [-0.040, -h * 0.5], [-0.045, 0]].map((q) => [q[0], q[1]]), f = MK.slab(o, 0.007, 0.0025); MK.at(f, 0, 0, 0, 0, -PI / 2, 0); MK.at(f, x, S.rise(z / S.L) + 0.004, z, 0, toe, tilt); return MK.paint(f, MK.mix(k.b, '#0c0e14', 0.35), { r: 0.22 }); };
    L.push(fin(0, tail + 0.115, 0.112, 0, 0), fin(0.155 * (k.w / 0.48), tail + 0.30, 0.116, 0.10, -0.07), fin(-0.155 * (k.w / 0.48), tail + 0.30, 0.116, -0.10, 0.07));
    const n = g.attributes.position.count, G = MK.join(L), part = new Float32Array(G.attributes.position.count * 2); part.set(A.slice(0, n * 2)); G.setAttribute('part', new T.BufferAttribute(part, 2)); G.userData = { S, plug: [0, D(pl) + 0.005, pl] }; return G;
  }

  // ---------- the person ----------
  const HEM = { shorts: [9, 9, -9, 0], vest: [0.690, 9, 0.862, 1], spring: [0.690, 0.385, 0.866, 1], full: [0.507, 0.075, 0.872, 1] };
  function person(r, o, det, mat) {
    const M1 = [1, 0, 1], M2 = [1, 1, 0], M3 = [0, 1, 1], sh = o.suit === 'shorts', skin = r.skin, hem = HEM[sh ? (o.top || r.vest ? 'vest' : 'shorts') : o.suit];
    const rig = MK.human({ h: r.h, detail: det, skin, hair: { style: r.hair.style, color: M3 }, face: Object.assign({ brows: MK.mix(r.hair.color, '#120c0a', 0.4) }, r.face), build: Object.assign({ foot: 0.98 }, r.build), mat,
      top: { kind: 'tank', c: M1, tuck: true }, bottom: sh ? { kind: 'shorts', c: M2, len: 0.178, flare: 1.02 } : { kind: 'tights', c: M1 }, shoes: { c: skin, sole: skin, lace: skin, high: 0.32, soleH: 0.008 },
      extra: (add, J) => { const H = r.h; for (const s of [1, -1]) { for (let i = 0; i < 5; i++) add(MK.paint(MK.at(MK.ball((i ? 0.0062 : 0.0095) * H, 0.0062 * H, (i ? 0.0105 : 0.014) * H, det > 1 ? 7 : 5), s * J.hipX + s * (-0.0165 + i * 0.0098 + (i ? 0.003 : 0)) * H, 0.0072 * H, (0.1065 - i * i * 0.0014) * H), skin, { r: 0.5 }), s > 0 ? 'ftL' : 'ftR'); } } });
    const g = rig.mesh.geometry, A = g.attributes, n = A.position.count, P = A.position.array, C = A.color.array, F = A.surf.array, N = A.normal.array, SI = A.skinIndex.array, SW = A.skinWeight.array, part = new Float32Array(n * 2), sk = MK.rgb(skin), hc = MK.rgb(r.hair.color), a = MK.rgb(o.a), H = r.h, BN = MK.bones;
    // which piece each point belongs to (an arm, a leg, the pelvis, a foot's sole ...): points joined by triangles are one piece
    const up = new Int32Array(n).map((_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const q = top(ix[i]); up[top(ix[i + 1])] = q; up[top(ix[i + 2])] = q; }
    const piece = {}; for (let i = 0; i < n; i++) { const q = piece[top(i)] || (piece[top(i)] = { lo: 9, hi: -9, b: {} }), y = P[i * 3 + 1] / H; q.lo = Math.min(q.lo, y); q.hi = Math.max(q.hi, y); for (let j = 0; j < 4; j++) if (SW[i * 4 + j] > 0.3) q.b[BN[SI[i * 4 + j]].slice(0, 2)] = 1; if (Math.abs(C[i * 3] * sk[1] - C[i * 3 + 1] * sk[0]) < 0.02 * C[i * 3] && Math.abs(C[i * 3] * sk[2] - C[i * 3 + 2] * sk[0]) < 0.02 * C[i * 3]) q.skin = 1; }
    for (let i = 0; i < n; i++) { // find out what each point is from the marker colours and its piece, then paint it for real
      const k = i * 3, R = C[k], G = C[k + 1], B = C[k + 2], y = P[k + 1] / H, q = piece[top(i)]; let id = 0, ao = 1, c = null;
      if (G === 0 && R > 0) { ao = R; id = q.b.kn ? 6 : 1; } else if (B === 0 && R > 0) { ao = R; id = 2; c = a; } else if (R === 0 && G > 0) { ao = G; id = 3; c = hc; }
      else if (q.skin) { ao = R / sk[0]; id = q.b.el ? 5 : q.b.kn ? 6 : q.b.ne && !q.b.ft ? 7 : 4; }
      if ((id === 1 || id === 2) && q.lo > 0.45 && q.lo < 0.485 && q.hi > 0.55 && q.hi < 0.62) { const t = sh ? lerp(1, 0.95, smooth(0.54, 0.59, y)) : lerp(0.985, 0.915, smooth(0.53, 0.59, y)); P[k] *= t; P[k + 2] *= t; } // the seat of the suit runs into the waist
      if (id === 4 && q.b.ft && q.hi < 0.016) { const x = Math.sign(P[k]) * rig.J.hipX * H; P[k] = x + (P[k] - x) * 0.80; P[k + 2] *= 0.94; } // a sole, not a shoe
      if (id === 6 && y < 0.052) id = 4; if (id === 2 && sh === false) id = 1; let on = id === 1 ? hem[3] : id === 5 ? (y > hem[0] ? 1 : 0) : id === 6 ? (y > hem[1] ? 1 : 0) : id === 7 ? (y < hem[2] ? 1 : 0) : 0; if (id === 4 && !(G === 0)) F[k] = 0.48; else if (id) { c = c || (on ? a : sk); C[k] = c[0] * ao; C[k + 1] = c[1] * ao; C[k + 2] = c[2] * ao; F[k] = id === 3 ? 0.4 : 0.48; }
      if (on && id !== 1) { const t = 0.0022 * H; P[k] += N[k] * t; P[k + 1] += N[k + 1] * t; P[k + 2] += N[k + 2] * t; } part[i * 2] = id; part[i * 2 + 1] = ao;
    }
    // the arm runs into the shoulder, not through it: the top of it moves a little with the chest and the chest a little with it, and they share out the slope where they meet
    const bi = {}; BN.forEach((b, i) => { bi[b] = i; }); for (let i = 0; i < n; i++) { const id = part[i * 2], x = Math.abs(P[i * 3]) / H, y = P[i * 3 + 1] / H, s = P[i * 3] > 0 ? 'shL' : 'shR', J = rig.J; if (id === 5 && y > J.sh - 0.05) { const w = clamp(0.62 * smooth(J.sh - 0.045, J.sh + 0.022, y) + 0.30 * smooth(J.shX - 0.004, J.shX - 0.03, x) * smooth(J.sh - 0.05, J.sh - 0.01, y), 0, 0.72); SI[i * 4] = bi[s]; SW[i * 4] = 1 - w; SI[i * 4 + 1] = bi.chest; SW[i * 4 + 1] = w; SW[i * 4 + 2] = SW[i * 4 + 3] = 0; } else if (id === 1 && y > 0.73 && y < 0.838 && x > 0.055) { const w = 0.50 * smooth(0.058, 0.096, x) * smooth(0.73, 0.78, y); SI[i * 4] = bi.chest; SW[i * 4] = 1 - w; SI[i * 4 + 1] = bi[s]; SW[i * 4 + 1] = w; SW[i * 4 + 2] = SW[i * 4 + 3] = 0; } }
    { // hair in wet clumps, not a cap
      const y0 = rig.J.head * H, hv = []; for (let i = 0; i < n; i++) if (part[i * 2] === 3) hv.push(i); for (const i of hv) { const k = i * 3, x = P[k], y = P[k + 1] - y0, z = P[k + 2], a = Math.atan2(x, z), e = Math.atan2(y, Math.hypot(x, z)), w = Math.sin(a * 8 + Math.sin(e * 5 + 1.3) * 1.4 + e * 2) * 0.6 + Math.sin(a * 17 + e * 6 + 0.7) * 0.4, d = H * (0.0020 + 0.0034 * w) * smooth(1.45, 0.9, Math.abs(e)) * Math.max(smooth(0, -0.022, z / H), smooth(0.026, 0.046, y / H)); P[k] += N[k] * d; P[k + 1] += N[k + 1] * d * 0.6; P[k + 2] += N[k + 2] * d; }
      if (hv.length) { const t = new T.BufferGeometry(); t.setAttribute('position', A.position); t.setIndex(g.index); t.computeVertexNormals(); const M2 = t.attributes.normal.array; for (const i of hv) for (let e = 0; e < 3; e++) N[i * 3 + e] = M2[i * 3 + e]; t.deleteAttribute('position'); }
    }
    const T1 = [], T2 = []; for (let i = 0; i < n; i++) { const y = P[i * 3 + 1] / H; if (y > 0.74 && y < 0.85) { if (part[i * 2] === 1) T1.push(i); else if (part[i * 2] === 5) T2.push(i); } }
    const N0 = N.slice(), blend = (to, from) => { for (const i of to) { let x = 0, y = 0, z = 0, s = 0, best = 1; for (const j of from) { const dx = P[i * 3] - P[j * 3], dy = P[i * 3 + 1] - P[j * 3 + 1], dz = P[i * 3 + 2] - P[j * 3 + 2], d = Math.sqrt(dx * dx + dy * dy + dz * dz); if (d > 0.045) continue; if (N0[i * 3] * N0[j * 3] + N0[i * 3 + 1] * N0[j * 3 + 1] + N0[i * 3 + 2] * N0[j * 3 + 2] < 0.1) continue; best = Math.min(best, d); const w = 1 - d / 0.045; x += N0[j * 3] * w; y += N0[j * 3 + 1] * w; z += N0[j * 3 + 2] * w; s += w; } if (!s) continue; const k = 0.75 * smooth(0.045, 0.008, best); x = lerp(N0[i * 3], x / s, k); y = lerp(N0[i * 3 + 1], y / s, k); z = lerp(N0[i * 3 + 2], z / s, k); const l = Math.hypot(x, y, z) || 1; N[i * 3] = x / l; N[i * 3 + 1] = y / l; N[i * 3 + 2] = z / l; } }; blend(T1, T2); blend(T2, T1);
    { // two more joints in each hand, so it can close on the board: the fingers and the thumb
      const W = rig.J.wrist, hk = (r.build && r.build.hand) || 1, all = BN.map((b) => rig.B[b]), at = {};
      for (const e of ['L', 'R']) for (const [k, y, z] of [['fg', 0.047, 0], ['tm', 0.013, 0.016]]) { const b = new T.Bone(); b.position.set(0, -y * hk * H, z * hk * H); rig.B['ha' + e].add(b); rig.B[k + e] = b; at[k + e] = all.length; all.push(b); }
      for (let i = 0; i < n; i++) { const q = piece[top(i)]; if (!q.b.ha || q.b.el || q.hi > W) continue; const e = P[i * 3] > 0 ? 'L' : 'R', y = (W - P[i * 3 + 1] / H) / hk, tm = q.hi > W - 0.025, w = tm ? smooth(0.008, 0.024, y) : smooth(0.041, 0.055, y); SI[i * 4 + 1] = at[(tm ? 'tm' : 'fg') + e]; SW[i * 4] = 1 - w; SW[i * 4 + 1] = w; SW[i * 4 + 2] = SW[i * 4 + 3] = 0; }
      const old = rig.mesh.skeleton; rig.g.updateMatrixWorld(true); rig.mesh.bind(new T.Skeleton(all), new T.Matrix4()); old.dispose();
    }
    g.setAttribute('part', new T.BufferAttribute(part, 2)); return { rig, hem };
  }

  // ---------- small tools ----------
  const V = () => new T.Vector3(), QN = () => new T.Quaternion(), X = new T.Vector3(1, 0, 0), Y = new T.Vector3(0, 1, 0), Zz = new T.Vector3(0, 0, 1), M = new T.Matrix4(), QI = QN(), qa = QN(), qb = QN(), qc = QN(), qd = QN(), a1 = V(), a2 = V(), a3 = V(), a4 = V(), a5 = V(), a6 = V(), b1 = V(), b2 = V(), b3 = V(), V0 = V();
  const basis = (q, x, y, z) => q.setFromRotationMatrix(M.makeBasis(x, y, z)), rot = (q, ax, a) => q.setFromAxisAngle(ax, a), ease = (r, dt) => 1 - Math.exp(-r * dt);
  const hash = (i) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); }, wander = (t, k) => { t += k * 37.7; const i = Math.floor(t), f = t - i, u = f * f * (3 - 2 * f); return lerp(hash(i + k * 91), hash(i + 1 + k * 91), u) * 2 - 1; }; // -1..1, never repeats
  const euler = (q, x, y, z) => { rot(q, Y, y); rot(qc, X, x); q.multiply(qc); rot(qc, Zz, z); return q.multiply(qc); };
  function line(t, K) { // a smooth path through [time, x, y, z] keys
    const n = K.length; if (t <= K[0][0]) return a6.set(K[0][1], K[0][2], K[0][3]); if (t >= K[n - 1][0]) return a6.set(K[n - 1][1], K[n - 1][2], K[n - 1][3]); let i = 0; while (t > K[i + 1][0]) i++;
    const a = K[Math.max(0, i - 1)], b = K[i], c = K[i + 1], d = K[Math.min(n - 1, i + 2)], h = c[0] - b[0], u = (t - b[0]) / h, u2 = u * u, u3 = u2 * u, o = [0, 0, 0]; for (let j = 1; j < 4; j++) { const m1 = i ? (c[j] - a[j]) / (c[0] - a[0]) * h : 0, m2 = i + 2 < n ? (d[j] - b[j]) / (d[0] - b[0]) * h : 0; o[j - 1] = (2 * u3 - 3 * u2 + 1) * b[j] + (u3 - 2 * u2 + u) * m1 + (3 * u2 - 2 * u3) * c[j] + (u3 - u2) * m2; } return a6.set(o[0], o[1], o[2]);
  }
  // two bones from o to reach `to`, the joint between them pushed toward `pole`. fold: -1 a knee, 1 an elbow. Leaves the joint in `mid`, the end in `end`
  const mid = V(), end = V(), up1 = V(), k1 = V(), t1 = V(), bx1 = V();
  function limb(o, to, pole, l1, l2, fold, most, q) {
    t1.subVectors(to, o); let d = t1.length(); if (d < 1e-4) { t1.set(0, -1, 0); d = 1e-4; } else t1.divideScalar(d); const least = Math.sqrt(l1 * l1 + l2 * l2 + 2 * l1 * l2 * Math.cos(most)), m = clamp(d, least, (l1 + l2) * 0.9988), ca = clamp((l1 * l1 + m * m - l2 * l2) / (2 * l1 * m), -1, 1), sa = Math.sqrt(1 - ca * ca);
    k1.copy(pole).addScaledVector(t1, -pole.dot(t1)); if (k1.lengthSq() < 1e-6) k1.set(t1.y, -t1.x, 0.2).addScaledVector(t1, -0.2 * t1.z); k1.normalize(); up1.copy(t1).multiplyScalar(ca).addScaledVector(k1, sa); mid.copy(o).addScaledVector(up1, l1); end.copy(o).addScaledVector(t1, m);
    k1.addScaledVector(up1, -k1.dot(up1)).normalize().multiplyScalar(-fold); up1.negate(); bx1.crossVectors(up1, k1); basis(q, bx1, up1, k1); return PI - Math.acos(clamp((l1 * l1 + l2 * l2 - m * m) / (2 * l1 * l2), -1, 1));
  }

  // how fast each number follows, and how much it overshoots: legs are quick and firm, the trunk is slower, arms are loose
  const SP = { leg: [25, 0.95], trunk: [16, 0.85], chest: [12, 0.74], arm: [10, 0.62], slow: [8, 1], board: [22, 1] };
  const CH = { hx: 'leg', hh: 'leg', hz: 'leg', lean: 'trunk', tilt: 'trunk', py: 'trunk', pp: 'trunk', pr: 'trunk', sx: 'trunk', sy: 'chest', sz: 'chest', cx: 'chest', cy: 'chest', cz: 'chest', fx: 'arm', fy: 'arm', fz: 'arm', bx: 'arm', by: 'arm', bz: 'arm',
    ex: 'slow', ey: 'slow', ez: 'slow', gx: 'slow', gy: 'slow', gz: 'slow', kf: 'trunk', kb: 'trunk', roll: 'board', trim: 'board', fw: 'slow', bw: 'slow', shf: 'arm', shb: 'arm' }, CK = Object.keys(CH);
  const LASH = 1.78, NL = 16; // the leash: how long, and how many points
  const F = 0, K = 1; // the front limb and the back one
  const TURN = { elbow: 14, wrist: 16 }; // radians a second, at most, for a free arm

  // how high the water is here for somebody at this height: the floor of the barrel if they're in it, or the top of the wave if they're out on it
  const pq = [0, 0, 0]; function sheet(W, t, x, s, y) {
    if (!SF.point) return 0; let lo = 99, hi = -99, ps = 0, py = 0; for (let i = 0; i <= 40; i++) { SF.point(W, t, x, i / 40, pq); if (i && (ps - s) * (pq[1] - s) <= 0 && ps !== pq[1]) { const h = py + (pq[2] - py) * (s - ps) / (pq[1] - ps); lo = Math.min(lo, h); hi = Math.max(hi, h); } ps = pq[1]; py = pq[2]; } return hi < -9 || !isFinite(hi) ? 0 : y < (lo + hi) / 2 + 0.2 && SF.stage(W.tau(t, x), W.at(W.H, x), W.at(W.hol, x)) < 6.4 ? lo : hi; // once the lip has landed there's no floor any more, only foam to come up through
  }

  const C0 = (D, i) => i ? 0.691 : -0.723 * D; // from the surfer to where the camera waits after a fall

  class Surfer {
    constructor(scene, kit, q) {
      this.scene = scene; this.q = q == null ? 2 : q; this.R = new T.Group(); scene.add(this.R); this.c = {}; this.v = {}; this.p = {}; for (const k of CK) this.c[k] = this.v[k] = this.p[k] = 0; this.t = 0; this.down = 0; this.G = 1;
      this.J = {}; for (const k of ['pel', 'wst', 'nek', 'hed']) this.J[k] = V(); for (const k of ['hi', 'kn', 'an', 'sh', 'el', 'ha']) this.J[k] = [V(), V()]; // where every joint is, in the board's space
      this.hp = V(); this.hq = QN(); this.sq = QN(); this.cq = QN(); this.nq = QN(); this.feet = [V(), V()]; this.fq = [QN(), QN()]; this.poleL = [V(), V()]; this.poleA = [V(), V()]; this.hand = [V(), V()]; this.close = [{ q: QN(), fg: 0, tm: 0 }, { q: QN(), fg: 0, tm: 0 }]; this.tw = [0, 0]; this.split = [0, 0]; this.hr = [QN(), QN()]; this.pv = [V(), V()]; this.look = V().set(1, 0, 0); this.lk = V().set(1, 0, 0); this.hold = [V(), V()]; this.h0 = [V(), V()]; this.fl0 = [0, 0]; this.pop0 = 9; this.flat = [0, 0]; this.stand = 0; this.H0 = [V(), V()];
      this.bodyM = SF.propMat({ hero: true, rim: 0.8 }); this.boardM = SF.propMat({ hero: true, rim: 0.5 }); this.cordM = SF.propMat({ hero: true, rim: 0.3 });
      this.leash(); this.wear(kit); this.reset();
    }
    wear(k) {
      if (this.rig) { this.R.remove(this.rig.g); this.rig.dispose(); this.R.remove(this.board); this.board.geometry.dispose(); }
      const r = SF.RIDERS[k.r] || SF.RIDERS[0], o = SF.OUTFITS[k.o] || SF.OUTFITS[0], b = SF.BOARDS[k.b] || SF.BOARDS[0], det = this.q > 0 ? 2 : 1, vest = r.hair.style === 'pony' || r.hair.style === 'bun';
      const { rig, hem } = person(Object.assign({ vest }, r), o, det, this.bodyM); this.rig = rig; this.hk = (r.build && r.build.hand) || 1; this.G = r.stance || 1; rig.mesh.frustumCulled = false; this.R.add(rig.g); this.u = r.h / 1.75;
      const uni = { uA: c3(o.a), uB: c3(o.b), uC: c3(o.c), uSkin: c3(r.skin), uS: v4(...hem), uH: v4(o.cut || 1, o.suit === 'spring' ? 2 : 1, 0, r.h), uMus: f1(r.mus) };
      if (!this.dressed) { dress(this.bodyM, BODY, uni); } else for (const n in uni) this.bodyM.uniforms[n].value.copy ? this.bodyM.uniforms[n].value.copy(uni[n].value) : (this.bodyM.uniforms[n].value = uni[n].value);
      const g = plank(b, det), bu = { uA: c3(b.a), uB: c3(b.b), uC: c3(b.c), uB1: v4(b.l / 2, b.art, 0, 0) }; if (!this.dressed) dress(this.boardM, PLANK, bu); else for (const n in bu) this.boardM.uniforms[n].value.copy(bu[n].value); this.dressed = true;
      this.S = g.userData.S; this.plug = V().fromArray(g.userData.plug); this.board = new T.Mesh(g, this.boardM); this.board.frustumCulled = false; this.R.add(this.board);
      const B = rig.B; this.off = { spine: B.spine.position.clone(), chest: B.chest.position.clone(), neck: B.neck.position.clone(), head: B.head.position.clone(), sh: B.shL.position.clone(), hi: B.thL.position.clone() }; this.l = { th: rig.thigh, sn: rig.shin, ua: (rig.J.sh - rig.J.elbow) * r.h, fa: (rig.J.elbow - rig.J.wrist) * r.h, an: rig.J.ankle * r.h };
      const cc = MK.rgb(b.c), C = this.cord.geometry.attributes.color; for (let i = 0; i < C.count; i++) { const e = i < 10 || i >= C.count - 10 ? 0.05 : 1; C.setXYZ(i, lerp(0.02, cc[0], 0.35 * e), lerp(0.02, cc[1], 0.35 * e), lerp(0.025, cc[2], 0.35 * e)); } C.needsUpdate = true;
      // where the feet go: the back one on the grip, the front one just ahead of the middle, toes across the board
      const zb = -this.S.L + 0.315, zf = zb + 0.76 * this.u; this.spot = [V().set(zf, this.S.deck(zf) + this.l.an + 0.002, -0.048), V().set(zb, this.S.deck(zb) + this.l.an + 0.009, -0.045)]; this.mid = lerp(zb, zf, 0.47); this.deck = this.S.deck(0);
      this.rope = null; if (this.down) this.reset();
    }
    reset() { this.pop0 = 9; for (let i = 0; i < 2; i++) { this.hr[i].on = this.hr[i].w0 = this.split[i] = 0; this.pv[i].set(0, 0, 0); } this.down = 0; this.body = null; this.first = 1; this.rv = 0; this.was = ''; this.gw = [0, 0]; this.stroke = 0; this.rope = null; this.com = 0; this.sink = 0; this.lf = null; this.m0 = this.m1 = null; this.pr = null; this.stand = 0; this.board.quaternion.identity(); this.board.position.set(0, 0, 0); }

    // ---- what each number should be, for each thing you can be doing ----
    // lying on the board: hands on the rails and a look back, or long strokes
    prone(S, dt) {
      const p = this.p, u = this.u, pad = clamp(S.pad || 0, 0, 1), lift = clamp(S.limb == null ? S.lift || 0 : S.limb, 0, 1), t = this.t; const ph = S.strk == null ? (this.stroke += dt * lerp(0.87, 1.92, pad)) : S.strk, left = this.G > 0 ? F : K, W = smooth(0.08, 0.35, pad), roll = Math.sin(ph * TAU) * W * (left ? -1 : 1), br = wander(t * 0.5, 3);
      p.hx = -0.335 * u - 0.03 * (1 - lift); p.hh = 0.118 * u + this.deck; p.hz = 0.006 * roll; p.lean = 0; p.tilt = 0; p.py = PI / 2 + roll * 0.05; p.pp = PI / 2 - 0.06; p.pr = roll * 0.05; p.sx = -0.24 + 0.07 * lift * pad; p.cx = -0.29 + 0.11 * lift * pad + br * 0.02; p.sy = roll * 0.05; p.cy = roll * 0.15; p.sz = roll * 0.05; p.cz = -roll * 0.04; p.roll = -roll * 0.035; p.trim = 0.055 - 0.075 * lift; p.kf = p.kb = 0; p.shf = p.shb = 0;
      // where each hand is in its stroke: in ahead, down and back beside the rail, out by the hip, and over with the elbow high
      const shx = this.J.sh[F].x, d = this.deck; for (const s of [F, K]) {
        const f = ((ph + (s === left ? 0 : 0.5)) % 1 + 1) % 1, sg = s ? 1 : -1, h = this.hold[s], z = 0.31;
        const k = line(f, STROKE), rest = a5.set(0.16 * u + 0.02 * br, d + 0.012, sg * (this.S.half((0.16) / this.S.L) - 0.012)); a4.set((k.x + 0.165) * u, d - 0.06 + k.y * u, sg * (z * lerp(1, k.z, 1))); h.copy(rest).lerp(a4, W); this.flat[s] += ((1 - W) - this.flat[s]) * ease(10, dt);
        const under = smooth(0.02, 0.14, f) * smooth(0.60, 0.48, f); this.poleA[s].set(lerp(-0.45, 0.1, under), lerp(0.75, 0.35, under), sg * lerp(0.75, 1.0, under)).normalize(); if (W < 0.5) this.poleA[s].lerp(a4.set(-0.6, 0.35, sg * 0.7), 1 - W * 2);
      }
      p.fw = p.bw = 1; for (const [k, v] of [['fx', 0.3], ['fy', -0.1], ['fz', -0.2], ['bx', 0.3], ['by', -0.1], ['bz', 0.2]]) p[k] = v * u;
      // feet together, straight behind, a slow kick; knees point at the deck
      const kick = wander(t * 1.6, 5) * 0.03 + Math.sin(ph * TAU * 1) * 0.025 * W; for (const s of [F, K]) { const sg = s ? 1 : -1; a4.set((-0.335 - 0.835) * u, d + 0.10 + sg * kick, sg * 0.062); this.feet[s].copy(a4); this.poleL[s].set(0.1, -1, sg * 0.25); a1.set(0, 0, -1); a2.set(0.58, -0.80, 0).normalize(); a3.crossVectors(a1, a2); basis(this.fq[s], a1, a2, a3); }
      this.stand = 0; // look ahead, and over a shoulder at the wave when there's time
      const glance = smooth(0.35, 0.75, wander(t * 0.33, 8)) * (1 - smooth(0.25, 0.6, pad * lift)) + (1 - W) * 0.65 * smooth(-0.2, 0.2, wander(t * 0.28, 9)); this.look.set(1, 0.08, 0).lerp(a4.set(-0.55, 0.45, wander(t * 0.12, 4) > 0 ? 1 : -1), clamp(glance, 0, 1));
    }
    // standing up, in one movement: push, hips up, both feet through under the chest, land low, rise. The end of it is just riding
    popup(S, dt) {
      const t = S.tm, u = this.u, p = this.p, d = this.deck, w = smooth(0.42, 0.68, t); this.ride(S, dt); const r = this.pk || (this.pk = {}); for (const k of CK) r[k] = p[k];
      const at = (keys, k, o) => { p[k] = lerp(line(t, keys).x, r[k], w) + (o || 0); }, key = (...a) => a.map((q) => [q[0], q[1], 0, 0]);
      at(key([0, -0.335 * u], [0.12, -0.34 * u], [0.24, -0.40 * u], [0.36, -0.36 * u], [0.5, -0.20]), 'hx'); at(key([0, 0.118 * u + d], [0.12, 0.17 * u + d], [0.24, 0.42 * u + d], [0.36, 0.56 * u], [0.48, 0.46 * u], [0.6, 0.48 * u]), 'hh'); at(key([0, 0], [0.3, 0], [0.45, -0.05]), 'hz');
      at(key([0, PI / 2], [0.24, 1.50], [0.36, 1.22], [0.48, 0.85]), 'py'); at(key([0, 1.5], [0.12, 1.46], [0.24, 1.78], [0.36, 1.30], [0.48, 0.78]), 'pp'); at(key([0, 0]), 'pr'); at(key([0, -0.30], [0.12, -0.40], [0.24, 0.02], [0.36, 0.34], [0.5, 0.30]), 'sx'); at(key([0, -0.36], [0.12, -0.42], [0.24, 0.0], [0.36, 0.26], [0.5, 0.22]), 'cx'); at(key([0, 0]), 'sy'); at(key([0, 0]), 'cy'); at(key([0, 0]), 'lean'); at(key([0, 0]), 'tilt'); at(key([0, 0]), 'roll'); at(key([0, -0.02], [0.3, -0.05]), 'trim');
      // hands flat on the deck by the ribs until the feet are under
      const off = [smooth(0.36, 0.44, t), smooth(0.40, 0.48, t)]; p.fw = 1 - off[0]; p.bw = 1 - off[1]; for (const s of [F, K]) { const sg = s ? 1 : -1; // from wherever each was in its stroke, over the rail and down, not in one frame
        if (S.tm < this.pop0) { this.h0[s].copy(this.hold[s]); this.fl0[s] = this.flat[s]; } const on = smooth(0, 0.13, t); this.hold[s].copy(this.h0[s]).lerp(a4.set(0.055 * u, d + 0.036, sg * 0.185), on); this.hold[s].y += Math.sin(on * PI) * 0.5 * this.h0[s].distanceTo(a4) * 0.5; this.flat[s] = lerp(this.fl0[s], 1, on) * (1 - off[s]); a4.set(-0.75, 0.25, sg * 0.6); this.poleA[s].lerp(a4, (1 - off[s]) * lerp(0.25, 1, on)); }
      this.pop0 = S.tm;
      const A = this.spot, f0 = [[0, -1.17 * u, d + 0.10, -0.062], [0.16, -1.08 * u, d + 0.13, -0.05], [0.27, -0.70 * u, d + 0.24, 0.01], [0.36, -0.16 * u, d + 0.20, 0.0], [0.43, A[F].x, A[F].y, A[F].z]], b0 = [[0, -1.17 * u, d + 0.10, 0.062], [0.15, -1.06 * u, d + 0.12, 0.06], [0.28, -0.80 * u, d + 0.20, 0.05], [0.38, A[K].x, A[K].y, A[K].z]];
      this.stand = smooth(0.22, 0.42, t); this.feet[F].copy(line(t, f0)); this.feet[K].copy(line(t, b0)); for (const s of [F, K]) { const sg = s ? 1 : -1; this.plant(s, qa); a1.set(0, 0, -1); a2.set(0.58, -0.80, 0).normalize(); a3.crossVectors(a1, a2); basis(qb, a1, a2, a3); this.fq[s].copy(qb).slerp(qa, smooth(0.10, s ? 0.36 : 0.40, t)); a4.set(0.35, -1, sg * 0.3).lerp(a5.set(1, 0.1, 0.35 + (s ? 0.35 : 0)), smooth(0.05, 0.28, t)).normalize(); this.poleL[s].lerp(a4, 1 - smooth(0.36, 0.52, t)); }
      if (t < 0.5) this.look.lerp(a4.set(1, 0.05, 0), 1 - smooth(0.3, 0.5, t));
    }
    // how a planted foot lies: flat on the deck, toes across it and a little to the nose
    plant(s, q) { const z = this.spot[s].x, sl = Math.atan2(this.S.deck(z + 0.04) - this.S.deck(z - 0.04), 0.08), yaw = s ? 0.12 : 0.55; rot(q, Zz, sl); rot(qc, Y, yaw); return q.multiply(qc); }

    // on your feet
    ride(S, dt) {
      const p = this.p, u = this.u, t = this.t, G = this.G, face = S.W.dir * G, ed = S.edge, e = ed * face, E = Math.abs(ed), sp = clamp((S.v - 5) / 8, 0, 1.1), q = S.q, low = smooth(0.62, 0.12, q), high = smooth(0.55, 0.92, q), toe = Math.max(0, e), heel = Math.max(0, -e);
      const bt = Math.max(0, ed) * low, sn = Math.max(0, -ed) * high, back = smooth(-1.0, -1.9, S.psi), tube = S.tube || 0, load = S.load || 0, sq = S.sq || 0, stall = S.stall || 0, drive = S.drive || 0, out = S.mode === 'out' ? smooth(0, 0.8, S.tm) : 0, wob = Math.min(1, (S.wob || 0) * 1.3);
      const up1 = smooth(0.30, 0.72, this.f.y) * (1 - tube) * (1 - out); this.climb = (this.climb || 0) + (up1 - (this.climb || 0)) * ease(9, dt); const cl = this.climb; // nose pointing up the wall
      const n1 = wander(t * 1.1, 1), n2 = wander(t * 0.9, 2), n3 = wander(t * 1.3, 6), chop = wander(t * 7.5, 7) * 0.010 * sp;
      // how low: a springy crouch, deep in the bottom turn and the barrel, coiled on the button, folded by a landing
      let c = 0.25 + 0.08 * sp + 0.46 * bt * (0.6 + 0.4 * sp) + 0.16 * E * (1 - low) + 0.10 * sn + 0.08 * drive - 0.14 * out + 0.30 * cl; c = lerp(c, 0.86, tube); c = Math.max(c, 0.30 + 0.50 * load); c = Math.max(c, 0.25 + 0.85 * sq); c = clamp(c + chop, 0.02, 1.02);
      p.hh = lerp(0.755, 0.365, c) * u; p.hx = (-0.02 - 0.05 * c + 0.05 * drive - 0.16 * stall - 0.07 * sn + 0.03 * bt) * u; p.hz = (-0.055 - 0.115 * c + 0.05 * toe - 0.07 * heel) * u;
      p.py = 0.56 - 0.16 * toe + 0.12 * heel + 0.10 * tube; p.pp = 0.27 + 0.33 * c + 0.10 * heel - 0.06 * toe - 0.10 * stall - 0.16 * sn; p.pr = -0.06 - 0.10 * sn + 0.08 * stall;
      p.sx = 0.11 + 0.20 * c + 0.08 * heel; p.cx = 0.09 + 0.17 * c; p.sy = 0.20 + 0.03 * n1; p.cy = 0.18 + 0.05 * n1; p.sz = 0.02; p.cz = 0.05 * n2; p.sx += 0.12 * cl; p.cx += 0.14 * cl;
      // the shoulders go first: round toward where the board is about to point
      const lead = -e * (0.34 + 0.24 * low + 0.34 * sn + 0.30 * back); p.sy += lead * 0.45; p.cy += lead * 0.75; p.cz += -0.10 * e; p.sz += 0.16 * (toe - heel) * 0.4;
      p.kf = 0.62 - 0.12 * toe; p.kb = 0.60 + 0.25 * sn; // knees: the front one over its toes, the back one tucked in toward the front
      // arms, measured from each shoulder: quiet, bent, a bit ahead of the body; the front hand points the way
      p.fx = 0.35 + 0.02 * n2; p.fy = -0.25 + 0.03 * n1 + 0.05 * sp; p.fz = 0.10 + 0.03 * n3; p.bx = -0.31 + 0.03 * n3; p.by = -0.13 + 0.05 * n2 + 0.05 * sp; p.bz = 0.16 + 0.03 * n1; let fe = [-0.25, -0.55, -0.70], be = [-0.55, -0.60, -0.45];
      // bottom turn: one hand near the water on the inside, the other up at the lip
      const tb = toe * low, hb = heel * low * (ed > 0 ? 1 : 0.4); p.fx += -0.06 * tb; p.fy += 0.16 * tb + 0.10 * hb; p.fz += 0.18 * tb - 0.26 * hb; p.bx += 0.10 * tb + 0.22 * hb; p.by += -0.30 * tb + 0.06 * hb; p.bz += 0.16 * tb + 0.20 * hb;
      // off the top: the front arm swings through and across, the back arm follows high
      const ts = toe * (ed < 0 ? 1 : 0) * Math.max(high, 0.55 * back), hs = heel * (ed < 0 ? 1 : 0) * Math.max(high, 0.55 * back); p.fx += -0.10 * hs - 0.16 * ts; p.fy += 0.20 * hs + 0.02 * ts; p.fz += -0.34 * hs + 0.26 * ts; p.bx += 0.16 * hs + 0.02 * ts; p.by += 0.20 * hs + 0.26 * ts; p.bz += 0.22 * hs - 0.16 * ts;
      if (stall > 0.02 && tube < 0.5) { const w = stall * (1 - tube); p.bx = lerp(p.bx, -0.30, w); p.by = lerp(p.by, face > 0 ? -0.20 : -0.26, w); p.bz = lerp(p.bz, face > 0 ? 0.34 : -0.36, w); p.fy = lerp(p.fy, 0.02, w); p.fx = lerp(p.fx, 0.36, w); } // the back hand drags in the wall
      if (load > 0.02) { p.fx = lerp(p.fx, 0.26, load * 0.7); p.fy = lerp(p.fy, -0.26, load * 0.7); p.bx = lerp(p.bx, -0.34, load); p.by = lerp(p.by, -0.22, load); p.bz = lerp(p.bz, -0.10, load); p.cy -= 0.16 * load; }
      if (tube > 0.02) { // tight in the barrel: small, front arm out ahead, back hand brushing the wall
        p.fx = lerp(p.fx, 0.40, tube); p.fy = lerp(p.fy, -0.12, tube); p.fz = lerp(p.fz, face > 0 ? 0.04 : 0.16, tube); p.bx = lerp(p.bx, -0.26 + 0.03 * n1, tube); p.by = lerp(p.by, -0.10 + 0.05 * n3, tube); p.bz = lerp(p.bz, face > 0 ? 0.36 : -0.34, tube); p.sx += 0.10 * tube; p.cx += 0.16 * tube; p.cy += (face > 0 ? -0.10 : 0.10) * tube; if (face < 0) { p.bx = lerp(p.bx, -0.10, tube); }
      }
      if (sq > 0.02) { p.fy += 0.18 * sq; p.by += 0.24 * sq; p.fz += 0.05 * sq; p.bx -= 0.05 * sq; p.sx += 0.18 * sq; }
      if (out > 0) { p.fy = lerp(p.fy, -0.36, out); p.fx = lerp(p.fx, 0.22, out); p.by = lerp(p.by, -0.36, out); p.bx = lerp(p.bx, -0.20, out); p.pp -= 0.10 * out; }
      if (wob > 0.01) { // nearly gone: arms go round, hips jump back over the board
        this.wm = (this.wm || 0) + dt * lerp(9, 13, wob); const a = this.wm, s = wander(t * 3.1, 11); p.fx = lerp(p.fx, 0.26 + 0.14 * Math.cos(a), wob); p.fy = lerp(p.fy, 0.06 + 0.34 * Math.sin(a), wob); p.fz = lerp(p.fz, 0.02 + 0.20 * Math.cos(a), wob); p.bx = lerp(p.bx, -0.28 + 0.12 * Math.sin(a * 0.93 + 1), wob); p.by = lerp(p.by, 0.10 + 0.32 * Math.cos(a * 0.93 + 1), wob); p.bz = lerp(p.bz, 0.02 - 0.22 * Math.sin(a * 0.93 + 1), wob); p.hz += 0.09 * s * wob * u; p.hx += 0.05 * wander(t * 2.6, 12) * wob; p.sz += 0.22 * s * wob; p.cz -= 0.28 * s * wob; p.hh -= 0.05 * wob * u; p.kb += 0.2 * s * wob;
      }
      for (const k of ['fx', 'fy', 'fz', 'bx', 'by', 'bz']) p[k] *= u; p.fw = p.bw = 0; p.shf = 0.1 * Math.max(0, p.fy); p.shb = 0.1 * Math.max(0, p.by);
      p.ex = fe[0]; p.ey = fe[1]; p.ez = fe[2]; p.gx = be[0]; p.gy = be[1]; p.gz = be[2];
      // which way is up for the body: against gravity, pushed over by the turn, and never square to a steep wall
      const f = this.f, up = this.n, tw = this.toe, turn = e * lerp(0.75, 1.65, clamp(sp, 0, 1)) * (S.mode === 'pop' ? 0.3 : 1), ln = up.y + 0.42 + 0.35 * E, lt = tw.y * 0.92 + turn, lf = f.y * 0.72, g0 = Math.atan2(tw.y, Math.max(0.05, up.y)); let th = clamp(Math.atan2(lt, Math.max(0.25, ln)), -1.02, 1.02); for (let i = 0; i < 6 && up.y * Math.cos(th) + tw.y * Math.sin(th) < 0.36; i++) th += (g0 - th) * 0.16; // laid right out, but the head stays above the feet
      p.roll = th * 0.58; p.lean = th * 0.42; p.tilt = clamp(Math.atan2(lf, Math.max(0.4, ln)) * 0.85, -0.42, 0.62 - 0.22 * sn - 0.30 * cl) - 0.06 * stall + 0.05 * drive; p.trim = 0.02 + 0.10 * stall + 0.03 * bt + 0.05 * sn - 0.03 * drive; if (wob > 0.01) p.roll += 0.12 * wander(t * 4, 14) * wob;
      // eyes: down the line, round the turn, up at the lip, back at the foam, out of the end of the barrel
      const L = a1.set(0, 0, -1), side = a2.copy(tw).multiplyScalar(face); L.multiplyScalar(1).addScaledVector(f, 0.9).addScaledVector(side, ed * 1.1).addScaledVector(Y, -0.10 + 0.35 * bt); if (tube > 0.01) L.lerp(a3.set(0, 0.06, -2), tube); if (back > 0.01) L.lerp(a3.set(-S.W.dir * 0.4, 0.15, 1.6), back * (ed < 0.2 ? 1 : 0.3)); if (out) L.lerp(a3.set(S.W.dir * 0.8, 0.15, 0.6), out * smooth(0.0, 0.4, wander(t * 0.4, 13))); this.see(L);
      for (const s of [F, K]) { this.feet[s].copy(this.spot[s]); this.plant(s, this.fq[s]); const a = s ? p.kb : p.kf; this.poleL[s].set(Math.sin(a), 0.05, Math.cos(a)); this.poleA[s].set(...(s ? be : fe)).normalize(); this.flat[s] += (0 - this.flat[s]) * ease(12, dt); } this.stand = 1;
    }
    see(L) { this.look.set(L.dot(this.f), L.dot(this.n), L.dot(this.toe)).normalize(); }

    // off the lip: knees up to the chest, board sucked up, shoulders wound toward the spin, a grab, then legs reach for the water
    fly(S, dt) {
      const p = this.p, u = this.u, t = this.t, G = this.G, T0 = Math.max(0.3, S.ld.t + S.air), k = S.air / T0, W = clamp(S.ws / 8, -1, 1) * -G, A = Math.abs(W), F1 = clamp(Math.abs(S.wf) / 6, 0, 1), fr = Math.sign(S.wf) * F1, rise = smooth(0.30, 0.0, k), reach = smooth(0.36, 0.06, S.ld.t), g = S.grab, n1 = wander(t * 1.4, 1), n2 = wander(t * 1.2, 2);
      let c = lerp(lerp(0.18, 0.80, smooth(0, 0.16, S.air)), 0.34, reach) + 0.14 * F1; if (g) c = Math.max(c, 0.92); p.hh = lerp(0.755, 0.365, clamp(c, 0, 1)) * u; p.hx = -0.05 * u; p.hz = (-0.07 - 0.09 * c) * u;
      p.py = 0.62 + W * 0.18; p.pp = 0.34 + 0.44 * c * (fr < 0 ? 0.5 : 1); p.pr = -0.06; p.sx = 0.16 + 0.26 * c + 0.20 * Math.max(0, fr); p.cx = 0.12 + 0.20 * c + 0.16 * Math.max(0, fr) - 0.35 * Math.max(0, -fr); p.sy = 0.20 + W * 0.30 * (1 - reach); p.cy = 0.24 + W * 0.52 * (1 - reach); p.sz = 0; p.cz = 0.04 * n1; p.kf = 0.66; p.kb = 0.66; p.lean = 0; p.tilt = 0; p.roll = 0; p.trim = 0.05 * rise;
      p.fx = 0.34 - 0.10 * A; p.fy = 0.02 + 0.22 * rise + 0.06 * n1; p.fz = 0.06 + (W < 0 ? 0.24 : -0.26) * A; p.bx = -0.36 + 0.10 * A; p.by = 0.10 + 0.20 * rise + 0.06 * n2; p.bz = 0.04 + (W < 0 ? -0.24 : 0.26) * A; const fe = [-0.2, -0.6, -0.6], be = [-0.3, -0.5, -0.7];
      p.fy = lerp(p.fy, 0.05, reach); p.by = lerp(p.by, 0.12, reach); p.fx = lerp(p.fx, 0.38, reach); p.bx = lerp(p.bx, -0.38, reach); if (fr) { p.fx = lerp(p.fx, 0.22, F1); p.fy = lerp(p.fy, -0.22, F1); p.fz = lerp(p.fz, 0.24, F1); p.bx = lerp(p.bx, -0.16, F1); p.by = lerp(p.by, -0.22, F1); p.bz = lerp(p.bz, 0.26, F1); }
      if (g) { // fold toward the hand that is reaching
        const w = 1; p.hh = 0.375 * u; if (g === 'Indy') { p.pr = 0.16; p.sx += 0.18; p.cx += 0.16; p.sz = 0.16; p.cy += 0.08; p.fy = 0.26; p.fx = 0.32; p.fz = -0.10; } if (g === 'Mute') { p.pr = -0.16; p.sx += 0.18; p.cx += 0.18; p.sz = -0.16; p.cy -= 0.25; p.by = 0.28; p.bz = -0.10; }
        if (g === 'Stalefish') { p.py += 0.23; p.hh -= 0.029 * u; p.hx -= 0.03 * u; p.pr = 0.46; p.sx += 0.24; p.cx -= 0.05; p.sz = 0.35; p.cz = 0.27; p.cy += 0.58; p.hz -= 0.04 * u; p.kb += 0.25; p.fy = 0.22; p.fx = 0.34; } if (g === 'Melon') { p.py += 0.07; p.pp -= 0.02; p.hh -= 0.011 * u; p.hx -= 0.045 * u; p.pr = -0.43; p.sx -= 0.02; p.cx -= 0.05; p.sz = -0.33; p.sy -= 0.06; p.cz = -0.19; p.cy -= 0.26; p.hz += 0.09 * u; p.by = 0.26; p.bz = 0.06; }
        if (g === 'Tail') { p.hx -= 0.16 * u; p.pr = 0.36; p.sz = 0.30; p.cz = 0.20; p.fy = 0.28; p.fx = 0.36; } if (g === 'Nose') { p.hx += 0.20 * u; p.pr = -0.34; p.sz = -0.28; p.cz = -0.20; p.sx += 0.14; p.by = 0.30; p.bx = -0.34; }
      }
      for (const q of ['fx', 'fy', 'fz', 'bx', 'by', 'bz']) p[q] *= u; p.fw = p.bw = 0; p.shf = 0.1 * Math.max(0, p.fy); p.shb = 0.1 * Math.max(0, p.by); p.ex = fe[0]; p.ey = fe[1]; p.ez = fe[2]; p.gx = be[0]; p.gy = be[1]; p.gz = be[2];
      // look round the spin, then find the landing and stay on it
      const D = S.W.dir, L = a1.copy(this.f).multiplyScalar(0.8).addScaledVector(this.toe, -W * 1.2).addScaledVector(this.n, -0.25), spot = smooth(0.62, 0.38, S.ld.t); a2.set(-D * S.ld.s, S.ld.y, -S.ld.x).sub(this.R.position); if (a2.lengthSq() > 0.01) { a2.normalize(); a2.y -= 0.2; L.normalize().lerp(a2, Math.max(spot, 0.25)); } this.see(L);
      for (const s of [F, K]) { this.feet[s].copy(this.spot[s]); this.plant(s, this.fq[s]); const a = s ? p.kb : p.kf; this.poleL[s].set(Math.sin(a), 0.15, Math.cos(a)); this.poleA[s].set(...(s ? be : fe)).normalize(); this.flat[s] += (0 - this.flat[s]) * ease(12, dt); } this.stand = 1;
    }
    // where a hand holds the board
    rail(g, out, face) {
      const S = this.S, toe = g === 'Stalefish' || g === 'Melon' ? -1 : 1, m = g === 'Nose' ? S.L - 0.16 : g === 'Tail' ? 0.12 - S.L : this.mid + (g === 'Stalefish' ? -0.08 : g === 'Melon' ? 0.04 : g === 'Mute' ? 0.08 : -0.02), z = m / S.L;
      if (face) face.set((S.half(z - 0.02) - S.half(z + 0.02)) / (0.04 * S.L), 0, toe).normalize(); return out.set(m, S.rise(z) + RAIL * S.thick(z), toe * S.half(z));
    }
    // the hand over the rail: palm against the edge, fingers under the board, thumb on the deck. It turns with the arm that reaches down, so the wrist never has to
    grip(s) {
      const S = this.S, k = this.hk * this.u * 1.75, c = this.close[s]; this.rail(this.lastG, a1, a2); const z = a1.x / S.L, y = S.rise(z);
      a3.subVectors(a1, this.J.sh[s]).normalize(); a3.addScaledVector(a2, -a3.dot(a2)).multiplyScalar(0.8); a3.y -= 0.8; a3.normalize(); // the way the fingers point before they bend
      a1.addScaledVector(a2, 0.0122 * k).addScaledVector(a3, (y - 0.006 * k - a1.y) / a3.y - 0.047 * k);
      c.tm = PI / 2 - 0.2 - Math.asin(clamp((a1.y + 0.013 * k * a3.y - y - 0.8 * S.thick(z) - 0.006 * k) / (0.038 * k), -0.4, 0.8)); c.fg = 1.42;
      a4.copy(a2).multiplyScalar(s ? -1 : 1); a5.copy(a3).negate(); a6.crossVectors(a4, a5); basis(c.q, a4, a5, a6); this.hand[s].lerp(a1, smooth(0, 1, this.gw[s]));
    }

    // S: the run; at: where the board is (SF.where, smoothed by the view)
    update(S, dt, at, view) {
      dt = clamp(dt, 0, 0.05); this.t += dt; if (this.down) return this.tumble(S, dt, view); const R = this.R, G = this.G, c = this.c, v = this.v, p = this.p, D = S.W.dir, mode = S.mode, air = mode === 'air';
      const f = this.f = this.f || V(), n = this.n = this.n || V(), toe = this.toe = this.toe || V(); a1.fromArray(at.n); a2.fromArray(at.f); if (this.first || !this.lf) { n.copy(a1); f.copy(a2); } else { const k = ease(air ? 70 : 34, dt); n.lerp(a1, k); if (f.dot(a2) > -0.2) f.lerp(a2, k); else f.copy(a2); } n.normalize(); if (!air && n.y < 0.30) { this.n0 = (this.n0 || V()).copy(n); n.y += (0.30 - n.y) * 1.15; n.normalize(); } f.addScaledVector(n, -f.dot(n)).normalize(); // up under the lip the board comes round to face you, it doesn't hang from the ceiling
      // a landing the wrong way round: the board slides the rest of the way instead of blinking to it
      if (this.lf && this.was === 'air' && !air) { a1.crossVectors(this.lf, n); this.rv = Math.atan2(-a1.crossVectors(this.lf, f).dot(n), this.lf.dot(f)); if (Math.abs(this.rv) < 0.35) this.rv = 0; }
      this.lf = (this.lf || V()).copy(f); if (this.rv) { this.rv *= Math.exp(-7.5 * dt); if (Math.abs(this.rv) < 0.004) this.rv = 0; f.applyQuaternion(rot(qa, n, this.rv)); }
      toe.crossVectors(f, n).multiplyScalar(G); this.was = mode;
      if (mode === 'paddle') this.prone(S, dt); else if (mode === 'pop') this.popup(S, dt); else if (air) this.fly(S, dt); else this.ride(S, dt);
      if (this.first) { for (const k of CK) { c[k] = p[k]; v[k] = 0; } this.lk.copy(this.look); } else for (const k of CK) { const s = SP[CH[k]], w = s[0] * (mode === 'pop' && s[0] < 20 ? 1.5 : 1), kk = w * w, d = 2 * s[1] * w; v[k] = (v[k] + kk * (p[k] - c[k]) * dt) / (1 + d * dt + kk * dt * dt); c[k] += v[k] * dt; }
      this.lk.lerp(this.look, this.first ? 1 : ease(air ? 9 : 7, dt)); if (this.lk.lengthSq() < 0.05) this.lk.copy(this.look);
      // the board: on its rail, nose up or down, and in the air both turn about the middle of the body, not the board
      const up = a1.copy(n).multiplyScalar(Math.cos(c.roll)).addScaledVector(toe, Math.sin(c.roll)), fw = a2.copy(f).multiplyScalar(Math.cos(c.trim)).addScaledVector(up, Math.sin(c.trim)), u2 = a3.copy(up).multiplyScalar(Math.cos(c.trim)).addScaledVector(f, -Math.sin(c.trim)), z = a4.crossVectors(fw, u2).multiplyScalar(G); a5.copy(fw).multiplyScalar(G); basis(R.quaternion, a5, u2, z); this.fw = (this.fw || V()).copy(fw); this.up = (this.up || V()).copy(u2); this.side = (this.side || V()).copy(z);
      R.position.fromArray(at.p); this.seat = (this.seat || V()).copy(R.position); this.com += ((air ? 1 : 0) - this.com) * ease(air ? 14 : 20, dt); if (this.com > 0.01 && air) { a1.copy(f).applyQuaternion(rot(qa, n, S.spin || 0)); a2.crossVectors(a1, n).normalize(); a1.copy(n).applyQuaternion(rot(qa, a2, S.flip || 0)); this.lift = (this.lift || V()).copy(a1).sub(n).multiplyScalar(0.44 * this.u); } if (this.lift && this.com > 0.01) R.position.addScaledVector(this.lift, this.com); this.sink += ((mode === 'paddle' ? 1 - 0.6 * (S.limb || 0) : 0) - this.sink) * ease(this.first ? 1e3 : 7, dt); R.position.addScaledVector(u2, lerp(-0.012, -0.050, this.sink)); this.ends(S, dt, air, view);
      this.board.rotation.set(0, G * PI / 2, 0); R.updateMatrixWorld(true);
      this.frame(S, dt); this.first = 0; this.solve(G); this.cordStep(S, dt, view); if (dt > 1e-4) { const m = this.m0 || new Float64Array(57); this.m0 = this.m1; this.m1 = this.marks(m); this.mdt = dt; }
    }
    // a stiff board on curved water: feel the water under the nose and the tail, and ride up on it and pitch with it
    ends(S, dt, air, view) {
      let lift = 0, tip = 0; if (!air && !S.over && SF.surf) { const W = S.W, D = W.dir, t = view && view.t != null ? view.t : S.t, k = SF.surf(W, t, S.x, S.vv, this.sk || (this.sk = {})), f = this.f, d = this.S.L * 0.62, fx = -f.z, fu = (-D * f.x) * k.tv[1] + f.y * k.tv[2], n = this.n, P = this.pt || (this.pt = [0, 0, 0]), o = this.seat, m = Math.max(1, k.m); const at = (s) => { SF.point(W, t, S.x + s * fx * d, Math.min(SF.vOf(1.0), S.vv + s * fu * d / m), P); return clamp((-D * P[1] - o.x) * n.x + (P[2] - o.y) * n.y + (-P[0] - o.z) * n.z, -0.30, 0.42); }, a = at(1), b = at(-1); tip = clamp((a - b) / (2 * d) * 0.8, -0.3, 0.3); lift = clamp((a + b) / 2 * 0.7, 0, 0.16); }
      const k = this.first ? 1 : ease(14, dt); this.el = (this.el || 0) + (lift - (this.el || 0)) * k; this.et = (this.et || 0) + (tip - (this.et || 0)) * k; if (Math.abs(this.et) > 1e-3) { a6.copy(this.toe).multiplyScalar(this.G); rot(qa, a6, this.et); this.R.quaternion.premultiply(qa); for (const v of [this.fw, this.up, this.side]) v.applyQuaternion(qa); } this.R.position.addScaledVector(this.n, this.el);
    }
    // from the numbers to hips, spine and hands
    frame(S, dt) {
      const c = this.c, u = this.u; rot(qa, X, c.lean); rot(qb, Zz, -c.tilt); qa.multiply(qb); const Q = this.ql = (this.ql || QN()).copy(qa); this.hp.set(c.hx, 0, 0); a1.set(0, c.hh, c.hz).applyQuaternion(Q); this.hp.add(a1); this.hp.x += this.stand > 0 ? this.mid * this.stand : 0;
      rot(qb, X, c.lean * 0.62); rot(qc, Zz, -c.tilt); qb.multiply(qc); this.hq.copy(qb); rot(qc, Y, c.py); this.hq.multiply(qc); rot(qc, X, c.pp); this.hq.multiply(qc); rot(qc, Zz, c.pr); this.hq.multiply(qc); euler(this.sq, c.sx, c.sy, c.sz); euler(this.cq, c.cx, c.cy, c.cz); this.legsReach(); this.trunk();
      // arms trail behind a body that turns quickly
      const J = this.J; if (!this.pr) this.pr = this.R.quaternion.clone(); qa.copy(this.pr).invert().multiply(this.R.quaternion); this.pr.copy(this.R.quaternion); if (this.G < 0) qa.set(qa.x, -qa.y, -qa.z, qa.w); const turn = 2 * Math.acos(clamp(Math.abs(qa.w), 0, 1)); if (turn < 0.5 && !this.first) { qa.invert(); a1.set(c.fx, c.fy, c.fz); a2.copy(a1).applyQuaternion(qa).sub(a1); a3.set(c.bx, c.by, c.bz); a4.copy(a3).applyQuaternion(qa).sub(a3); const w = 0.7 * this.stand; c.fx += a2.x * w; c.fy += a2.y * w; c.fz += a2.z * w; c.bx += a4.x * w; c.by += a4.y * w; c.bz += a4.z * w; }
      rot(qb, X, c.lean * 0.62); rot(qc, Zz, -c.tilt); qb.multiply(qc); a1.set(c.fx, c.fy, c.fz).applyQuaternion(qb).add(J.sh[F]).lerp(this.hold[F], c.fw); this.hand[F].copy(a1); a1.set(c.bx, c.by, c.bz).applyQuaternion(qb).add(J.sh[K]).lerp(this.hold[K], c.bw); this.hand[K].copy(a1);
      const g = S.mode === 'air' ? S.grab : '', by = g === 'Mute' || g === 'Melon' || g === 'Nose' ? F : K; if (g) this.lastG = g; for (const s of [F, K]) { this.gw[s] = clamp(this.gw[s] + dt * (g && by === s ? 6.5 : -7), 0, 1); if (this.gw[s] > 0) { this.grip(s); if (this.lastG === 'Stalefish' && s === K) this.poleA[s].lerp(a2.set(-0.7, 0.2, -0.8), this.gw[s]).normalize(); this.fold(s); } }
    }
    // the hips go no further from a planted foot than the leg is long
    legsReach() { if (this.stand < 0.99) return; const L = (this.l.th + this.l.sn) * 0.985; for (let i = 0; i < 2; i++) for (const s of [F, K]) { a1.copy(this.off.hi); if (s) a1.x = -a1.x; a1.applyQuaternion(this.hq).add(this.hp); a2.subVectors(this.feet[s], a1); const d = a2.length(); if (d > L) this.hp.addScaledVector(a2, (d - L) / d); } }
    trunk() { const J = this.J, o = this.off; J.pel.copy(this.hp); qa.copy(this.hq); J.wst.copy(o.spine).applyQuaternion(qa).add(this.hp); qa.multiply(this.sq); J.wst.add(a1.copy(o.chest).applyQuaternion(qa)); qa.multiply(this.cq); this.chq = (this.chq || QN()).copy(qa); const shr = [this.c.shf, this.c.shb]; for (const s of [F, K]) { a1.copy(o.sh); a1.y += clamp(shr[s], 0, 0.04); if (s) a1.x = -a1.x; J.sh[s].copy(a1).applyQuaternion(qa).add(J.wst); } J.nek.copy(o.neck).applyQuaternion(qa).add(J.wst); }

    // a grab the arm can't quite reach: bend the back and drop the hips until it can, whoever is riding and whatever the board
    fold(s) {
      const J = this.J, L = (this.l.ua + this.l.fa) * 0.97, to = this.hand[s]; let bent = 0;
      for (let i = 0; i < 6; i++) {
        a3.subVectors(to, J.sh[s]); const d = a3.length(), miss = d - L; if (miss < 0.002) return; a3.multiplyScalar(1 / d);
        a4.subVectors(J.sh[s], J.pel); const r = a4.length(), ang = Math.min(miss * 0.6 / r, 0.5 - bent); bent += ang; a4.cross(a3); const k = a4.length();
        if (k > 1e-4 && ang > 0) { qb.setFromAxisAngle(a4.multiplyScalar(1 / k), ang); qa.copy(this.hq).invert().multiply(qb).multiply(this.hq); this.sq.premultiply(qa); }
        this.hp.addScaledVector(a3, miss * 0.6); this.legsReach(); this.trunk();
      }
    }

    // from hips, spine, hands and feet to bones. g: 1 as it is, -1 in the mirror
    // an elbow swings round the line from shoulder to hand only so fast. With the arm nearly straight, the side it bends to can swap in one frame, and the whole forearm would flip
    elbow(s, C) {
      const P = this.poleA[s], v = this.pv[s]; a1.subVectors(this.hand[s], this.J.sh[s]); if (a1.lengthSq() < 1e-6) return; a1.normalize(); a2.copy(P).addScaledVector(a1, -P.dot(a1)); if (a2.lengthSq() < 1e-8) a2.set(0, 0, 0); else a2.normalize();
      if (v.lengthSq() > 0.1) { a3.copy(v).applyQuaternion(C); a3.addScaledVector(a1, -a3.dot(a1)); if (a3.lengthSq() > 1e-4) { a3.normalize(); if (!a2.lengthSq()) a2.copy(a3); const a = Math.atan2(a4.crossVectors(a3, a2).dot(a1), a3.dot(a2)), m = TURN.elbow * (this.mdt || 1 / 60); if (Math.abs(a) > m) a2.copy(a3).applyAxisAngle(a1, a > 0 ? m : -m); P.copy(a2); } }
      if (a2.lengthSq()) v.copy(a2).applyQuaternion(qc.copy(C).invert());
    }
    solve(g, loose) {
      const J = this.J, B = this.rig.B, l = this.l, set = (b, q) => { if (g > 0) b.quaternion.copy(q); else b.quaternion.set(q.x, -q.y, -q.z, q.w); }, arm = g > 0 ? ['L', 'R'] : ['R', 'L'];
      B.hips.position.set(this.hp.x * g, this.hp.y, this.hp.z); set(B.hips, this.hq); set(B.spine, this.sq); set(B.chest, this.cq); const C = this.chq;
      // head: turned to where they look, as far as a neck goes, and kept level
      { a1.copy(this.lk).normalize(); a2.set(0, 1, 0).applyQuaternion(C); a3.set(0, 0, 1).applyQuaternion(C); b1.set(this.fw.y, this.up.y, this.side.y); a2.lerp(b1, 0.55); if (a1.dot(a3) < -0.35) { a1.addScaledVector(a3, -0.35 - a1.dot(a3)).normalize(); } a4.crossVectors(a2, a1); if (a4.lengthSq() < 1e-4) a4.set(1, 0, 0).applyQuaternion(C); a4.normalize(); a5.crossVectors(a1, a4); basis(qa, a4, a5, a1); qb.copy(C).invert().multiply(qa); if (qb.w < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w); const an = 2 * Math.acos(clamp(qb.w, -1, 1)); this.nq.identity().slerp(qb, an > 1.32 ? 1.32 / an : 1); if (loose) { qa.copy(this.body.nq).slerp(this.nq, this.body.up); this.nq.copy(qa); } }
      qa.identity().slerp(this.nq, 0.42); set(B.neck, qa); qb.copy(qa).invert().multiply(this.nq); set(B.head, qb); J.hed.copy(this.off.head).applyQuaternion(qc.copy(C).multiply(qa)).add(J.nek); a1.set(0, (this.rig.J.head - this.rig.J.headJ) * this.rig.H, 0).applyQuaternion(qc.copy(C).multiply(this.nq)); J.hed.add(a1);
      for (const s of [F, K]) {
        const n = arm[s], sg = s ? -1 : 1;
        // arm. A hand just out of reach takes the shoulder with it
        this.elbow(s, C); const bend = limb(J.sh[s], this.hand[s], this.poleA[s], l.ua, l.fa, 1, 2.55, qa); J.el[s].copy(mid); J.ha[s].copy(end); qb.copy(C).invert().multiply(qa); set(B['sh' + n], qb); B['el' + n].rotation.set(-bend, 0, 0); rot(qc, X, -bend); qa.multiply(qc); // qa: the forearm
        if (this.flat[s] > 0.01) { a1.set(0, sg, 0); a2.set(-1, 0.10, 0).normalize(); a3.crossVectors(a1, a2).normalize(); a1.crossVectors(a2, a3); basis(qb, a1, a2, a3); qc.copy(qa).invert().multiply(qb); if (qc.w < 0) qc.set(-qc.x, -qc.y, -qc.z, -qc.w); qb.identity().slerp(qc, this.flat[s]); } else rot(qb, Y, -sg * 0.35);
        // closing, the hand turns to the board as the grip comes on. Opening, or free, it forgets the board and turns back to rest, and only so fast
        const w = smooth(0, 1, this.gw[s]), c = this.close[s], hr = this.hr[s], h = this.mdt || 1 / 60, shut = this.gw[s] > 0 && this.gw[s] >= hr.w0; hr.w0 = this.gw[s];
        if (shut) { qc.copy(qa).invert().multiply(c.q); qb.slerp(qc, w); } else if (hr.on) { const a = hr.angleTo(qb), m = TURN.wrist * h; if (a > m) qb.copy(qc.copy(hr).slerp(qb, m / a)); }
        hr.copy(qb); hr.on = 1; const k = this.split[s] = shut ? w : Math.max(w, this.split[s] - 4 * h);
        if (k > 0) { let tw = 2 * Math.atan2(qb.y, qb.w); if (tw > PI) tw -= TAU; else if (tw < -PI) tw += TAU; this.tw[s] = tw; tw *= k / 2; rot(qd, Y, -tw); qb.premultiply(qd); rot(qd, X, -bend); rot(qc, Y, tw); set(B['el' + n], qd.multiply(qc)); } // half of the twist happens along the forearm, as in a real one
        set(B['ha' + n], qb); rot(qc, Zz, -sg * c.fg * w); set(B['fg' + n], qc); rot(qc, Zz, -sg * c.tm * w); set(B['tm' + n], qc);
        // leg. If the shin has to come too far over the foot, the heel lifts
        a1.copy(this.off.hi); a1.x *= sg; J.hi[s].copy(a1).applyQuaternion(this.hq).add(this.hp); const Fq = this.fq[s]; a4.copy(this.feet[s]); let kb = limb(J.hi[s], a4, this.poleL[s], l.th, l.sn, -1, 2.62, qa), al = 0;
        if (!loose && this.stand > 0.5) { for (let i = 0; i < 3; i++) { b1.set(0, 0, 1).applyQuaternion(Fq); b2.set(0, 1, 0).applyQuaternion(Fq); a5.subVectors(mid, end); const fwd = Math.atan2(a5.dot(b1), a5.dot(b2)); al = clamp(al + (fwd - 0.62 - al) * 0.8, 0, 0.95); if (al < 0.01) break; const r = l.an * 0.92, b = 0.128 * this.u; a4.copy(this.feet[s]).addScaledVector(b1, b * (1 - Math.cos(al)) + r * Math.sin(al)).addScaledVector(b2, b * Math.sin(al) - r * (1 - Math.cos(al))); kb = limb(J.hi[s], a4, this.poleL[s], l.th, l.sn, -1, 2.62, qa); } }
        J.kn[s].copy(mid); J.an[s].copy(end); qb.copy(this.hq).invert().multiply(qa); set(B['th' + n], qb); B['kn' + n].rotation.set(kb, 0, 0); if (loose) { B['ft' + n].rotation.set(0.62, 0, 0); continue; } rot(qc, X, kb); qa.multiply(qc); qb.copy(Fq); if (al) qb.multiply(rot(qc, X, al)); qc.copy(qa).invert().multiply(qb); set(B['ft' + n], qc);
      }
      this.rig.g.updateMatrixWorld(true);
    }
    world(p, out) { return out.set(p.x * (this.down ? 1 : this.G), p.y, p.z).applyMatrix4(this.R.matrixWorld); }
    hands() { return [this.world(this.J.ha[F], this.H0[F]), this.world(this.J.ha[K], this.H0[K])]; }

    // ---- the leash: a soft cord from the tail to the back ankle, dragged through the water ----
    leash() {
      const n = NL, g = new T.BufferGeometry(), I = []; g.setAttribute('position', new T.BufferAttribute(new Float32Array(n * 15), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(n * 15), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(n * 15).fill(0.05), 3)); const s = new Float32Array(n * 15); for (let i = 0; i < s.length; i += 3) s[i] = 0.35; g.setAttribute('surf', new T.BufferAttribute(s, 3)); for (let i = 0; i < n - 1; i++) for (let j = 0; j < 5; j++) { const a = i * 5 + j, b = i * 5 + (j + 1) % 5; I.push(a, b, a + 5, b, b + 5, a + 5); } g.setIndex(I); this.cord = new T.Mesh(g, this.cordM); this.cord.frustumCulled = false; this.R.add(this.cord);
    }
    cordStep(S, dt, view) {
      const A = b1.copy(this.plug).applyMatrix4(this.board.matrixWorld), sB = this.G > 0 ? 'ftR' : 'ftL', ft = this.rig.B[sB], Z = b2.set(0, 0.030 * this.u, -0.050 * this.u).applyMatrix4(ft.matrixWorld), n = NL, seg = LASH / (n - 1), air = S.mode === 'air' && !this.down; let r = this.rope;
      if (!r) { r = this.rope = []; for (let i = 0; i < n; i++) { const p = A.clone().lerp(Z, i / (n - 1)); r.push(p, p.clone()); } }
      const steps = 2, h = Math.max(dt, 1e-4) / steps, D = S.W.dir, dn = this.down, w = a6; if (!dn) { w.set(D, 0, 0).addScaledVector(this.n, -D * this.n.x); if (w.lengthSq() < 0.05) w.set(0, 1, 0); w.normalize().multiplyScalar(2.6); } else w.set(0, 0, 0);
      for (let q = 0; q < steps; q++) {
        for (let i = 1; i < n - 1; i++) { // the water is a slope through the board: under it the cord floats up and is carried back up the face
          const p = r[i * 2], o = r[i * 2 + 1], vx = (p.x - o.x) / h, vy = (p.y - o.y) / h, vz = (p.z - o.z) / h; o.copy(p); let d; if (dn) d = p.y - (this.wy == null ? A.y : this.wy) - 0.02; else d = b3.copy(p).sub(this.seat).dot(this.n) - 0.015; const wet = !air && d < 0 && p.y < A.y + 0.7, k = Math.exp(-(wet ? 10 : 1.1) * h), g = wet ? 0 : -9.8;
          p.x += (w.x * (wet ? 1 - k : 0) + vx * k) * h; p.y += (w.y * (wet ? 1 - k : 0) + vy * k + g * h) * h; p.z += (w.z * (wet ? 1 - k : 0) + vz * k) * h; if (wet) { const up = Math.min(-d, 0.6) * (1 - Math.exp(-14 * h)); if (dn) p.y += up; else p.addScaledVector(this.n, up); }
        }
        for (let m = 0; m < 5; m++) { r[0].copy(A); r[(n - 1) * 2].copy(Z); for (let i = 0; i < n - 1; i++) { const a = r[i * 2], b = r[i * 2 + 2]; b3.subVectors(b, a); const d = b3.length() || 1e-5, e = d - seg; if (e <= 0) { if (d > seg * 0.7) continue; } const w0 = i ? 1 : 0, w1 = i < n - 2 ? 1 : 0, w = w0 + w1 || 1; b3.multiplyScalar((e > 0 ? e : d - seg * 0.7) / d / w); a.addScaledVector(b3, w0); b.addScaledVector(b3, -w1); } }
      }
      r[0].copy(A); r[(n - 1) * 2].copy(Z); for (let i = 1; i < n - 1; i++) if (!isFinite(r[i * 2].x) || r[i * 2].distanceToSquared(A) > 16) { this.rope = null; return; }
      // a thin tube along it, in the group's own space. Far off it gets thicker, so it never breaks up into dots
      const px = view && view.cam ? Math.min(0.013, 0.85 * view.cam.position.distanceTo(A) / (SF.U.uPx.value || 700)) : 0.0042;
      const g = this.cord.geometry, P = g.attributes.position.array, N = g.attributes.normal.array; qa.copy(this.R.quaternion).invert(); a3.set(0, 1, 0); for (let i = 0; i < n; i++) { a1.copy(r[i * 2]).sub(this.R.position).applyQuaternion(qa); a2.subVectors(r[Math.min(n - 1, i + 1) * 2], r[Math.max(0, i - 1) * 2]).applyQuaternion(qa).normalize(); a4.crossVectors(a2, a3); if (a4.lengthSq() < 0.01) a4.set(1, 0, 0).cross(a2); a4.normalize(); a5.crossVectors(a4, a2); a3.copy(a5); const rad = Math.max(i < 2 || i > n - 3 ? 0.0065 : 0.0042, px); for (let j = 0; j < 5; j++) { const c = Math.cos(j / 5 * TAU), s = Math.sin(j / 5 * TAU), k = (i * 5 + j) * 3; for (let e = 0; e < 3; e++) { const w = a4.getComponent(e) * c + a5.getComponent(e) * s; N[k + e] = w; P[k + e] = a1.getComponent(e) + w * rad; } } } g.attributes.position.needsUpdate = g.attributes.normal.needsUpdate = true;
    }

    // ---- a fall: the body goes loose, a set of points on sticks thrown about by the water, then comes up and holds on to the board ----
    // points: 0 1 hips (left, right), 2 waist, 3 neck, 4 head, 5 6 shoulders, 7 8 elbows, 9 10 wrists, 11 12 knees, 13 14 ankles, 15 nose, 16 tail, 17 18 rails
    marks(out) { const J = this.J, l = this.G > 0 ? F : K, r = 1 - l, set = (i, p) => { this.world(p, a1); out[i * 3] = a1.x; out[i * 3 + 1] = a1.y; out[i * 3 + 2] = a1.z; }; set(0, J.hi[l]); set(1, J.hi[r]); set(2, J.wst); set(3, J.nek); set(4, J.hed); set(5, J.sh[l]); set(6, J.sh[r]); set(7, J.el[l]); set(8, J.el[r]); set(9, J.ha[l]); set(10, J.ha[r]); set(11, J.kn[l]); set(12, J.kn[r]); set(13, J.an[l]); set(14, J.an[r]); this.corners(); for (let i = 0; i < 4; i++) { a1.copy(this.cn[i]).applyMatrix4(this.board.matrixWorld); out[45 + i * 3] = a1.x; out[46 + i * 3] = a1.y; out[47 + i * 3] = a1.z; } return out; }
    corners() { if (this.cnS === this.S) return; this.cnS = this.S; const L = this.S.L * 0.8, w = this.S.W; this.cn = [V().set(0, 0.03, L), V().set(0, 0.03, -L), V().set(w, 0.03, 0), V().set(-w, 0.03, 0)]; }
    fall(S) {
      if (this.down) return; const P0 = this.m0, P1 = this.m1; if (!P1 || this.first) { this.reset(); return; } const o = this.off, l = this.l, u = this.u, D = S.W.dir, why = S.why, n = this.n, f = this.f, h = Math.max(this.mdt || 1 / 60, 1 / 240), P = Float64Array.from(P1), v = new Float64Array(57), N = 19;
      for (let i = 0; i < 57; i++) v[i] = P0 ? (P1[i] - P0[i]) / h : 0; let vx = 0, vy = 0, vz = 0; const go = [0, 0, 0]; { const w = SF.where(S); const sp = S.v || 6; go[0] = w.f[0] * sp * 0.6; go[1] = w.f[1] * sp * 0.6; go[2] = w.f[2] * sp; if (why === 'under' || why === 'over' || why === 'side') { go[0] = -D * clamp(S.vs || 0, -5, 5); go[1] = -3; go[2] = -(S.vx || 6); } } for (let i = 0; i < 15; i++) { vx += v[i * 3] / 15; vy += v[i * 3 + 1] / 15; vz += v[i * 3 + 2] / 15; }
      // the spin and swing the body already had, on top of the way the board was going
      for (let i = 0; i < N; i++) { const a = i < 15 ? 1 : 0.45, c = i < 15 ? 1 : 0.55; let q = [v[i * 3] - vx, v[i * 3 + 1] - vy, v[i * 3 + 2] - vz], m = Math.hypot(...q), k = m > 6 ? 6 / m : 1; for (let j = 0; j < 3; j++) v[i * 3 + j] = q[j] * k * a + go[j] * c; }
      // and how this fall throws you: about an axis through the hips. The board trips and stays, you don't
      const cx = P[6], cy = P[7], cz = P[8], turn = (ax, ay, az, w) => { for (let i = 0; i < 15; i++) { const x = P[i * 3] - cx, y = P[i * 3 + 1] - cy, z = P[i * 3 + 2] - cz; v[i * 3] += (ay * z - az * y) * w; v[i * 3 + 1] += (az * x - ax * z) * w; v[i * 3 + 2] += (ax * y - ay * x) * w; } }, push = (x, y, z, a, b) => { for (let i = a; i < b; i++) { v[i * 3] += x; v[i * 3 + 1] += y; v[i * 3 + 2] += z; } }, T0 = this.toe, G = this.G, wild = hash(S.seed % 977 + S.n * 7 + S.T);
      const nose = a2.crossVectors(n, f); // turning about this one pitches you over the nose
      if (why === 'lip') { push(-D * 1.2, -4.2, 0, 2, 11); push(-D * 0.6, -1.6, 0, 0, 2); turn(0, 0, 1, D * 2.6); } else if (why === 'deep') { push(-D * 2.6, 0.6, 0, 2, 11); push(-D * 0.8, -0.8, 0, 11, 15); turn(0, 0, 1, D * 3.4); turn(0, 1, 0, (wild - 0.5) * 3); }
      else if (why === 'side') { turn(f.x, f.y, f.z, (S.ws >= 0 ? 1 : -1) * 3.4); turn(nose.x, nose.y, nose.z, 1.8); push(0, 1.4, 0, 0, 11); } else { const s = why === 'over' ? Math.sign(S.wf || 1) : -Math.sign(S.wf || 1); turn(nose.x, nose.y, nose.z, s * (why === 'over' ? 2.2 : 3.2)); push(0, 0.9, 0, 0, 11); }
      // arms and legs let go in their own ways: out from the middle of you, the front foot off the board first, and the board kicks away from under you
      { const rnd = (i) => hash(wild * 517 + i * 13.7), hit = why === 'lip' ? 0.75 : why === 'deep' ? 0.9 : 1, ff = G > 0 ? 13 : 14, away = (i, j, k, x, y, z) => { const e = [P[i * 3] - P[j * 3], P[i * 3 + 1] - P[j * 3 + 1], P[i * 3 + 2] - P[j * 3 + 2]], m = Math.hypot(...e) || 1; v[i * 3] += e[0] / m * k + x; v[i * 3 + 1] += e[1] / m * k + y; v[i * 3 + 2] += e[2] / m * k + z; };
        for (const s of [0, 1]) { const a = (2.6 + 2.6 * rnd(s)) * hit, up = (1.4 + 2.8 * rnd(s + 2)) * hit, z = (rnd(s + 4) - 0.5) * 3.4; away(7 + s, 3, a * 0.6, 0, up * 0.6, z * 0.5); away(9 + s, 3, a, 0, up, z); }
        for (const s of [0, 1]) { const k = (13 + s === ff ? 4.2 : 2.0) * (0.75 + 0.5 * rnd(s + 6)) * hit; away(11 + s, 0, k * 0.4, 0, 0.5, 0); away(13 + s, 0, k, (rnd(s + 8) - 0.5) * 2, 13 + s === ff ? 1.2 : 0, (rnd(s + 9) - 0.5) * 2); }
        const bx = (P[45] + P[48]) / 2 - cx, by = (P[46] + P[49]) / 2 - cy, bz = (P[47] + P[50]) / 2 - cz, bm = Math.hypot(bx, by, bz) || 1, kick = 2.6 * hit, r = (rnd(10) < 0.5 ? -1 : 1) * (2.4 + 2 * rnd(11)), y = (rnd(12) - 0.5) * 5; push(bx / bm * kick, by / bm * kick * 0.4 + 0.5, bz / bm * kick, 15, 19);
        for (const [i, k] of [[17, 1], [18, -1]]) for (let j = 0; j < 3; j++) v[i * 3 + j] += [n.x, n.y, n.z][j] * r * k * 0.5; for (const [i, k] of [[15, 1], [16, -1]]) { v[i * 3] += k * y * 0.5; v[i * 3 + 1] += k * (1.2 + rnd(13)) * 0.8; } }
      const d = (a, b) => a.distanceTo(b), Z0 = a3.set(0, 0, 0), W = a4.copy(o.spine).add(o.chest), hi = o.hi, hW = d(W, hi), sW = o.sh.length(), nW = o.neck.length(), nS = d(o.neck, o.sh), hd = a5.copy(o.head); hd.y += (this.rig.J.head - this.rig.J.headJ) * this.rig.H; const nH = hd.length(), sh = a1.copy(o.sh).add(W), hs = d(sh, hi), hx = Math.hypot(sh.x + hi.x, sh.y - hi.y, sh.z), L = l.th + l.sn, A = l.ua + l.fa;
      const C = this.corners() || this.cn, bl = (i, j) => d(C[i], C[j]), R = []; const st = (a, b, x, y, k) => R.push([a, b, x, y == null ? x : y, k || 1]);
      st(0, 1, 2 * hi.x); st(0, 2, hW); st(1, 2, hW); st(2, 3, nW); st(2, 5, sW); st(2, 6, sW); st(5, 6, 2 * o.sh.x); st(3, 5, nS); st(3, 6, nS); st(3, 4, nH); for (const s of [0, 1]) { st(5 + s, 7 + s, l.ua); st(7 + s, 9 + s, l.fa); st(s, 11 + s, l.th); st(11 + s, 13 + s, l.sn); st(5 + s, 9 + s, A * 0.36, A * 0.995); st(s, 13 + s, L * 0.44, L * 0.995); st(5 + s, s, hs * 0.80, hs * 1.06, 0.6); st(5 + s, 1 - s, hx * 0.84, hx * 1.07, 0.6); st(4, 5 + s, nH * 0.95, 9, 0.6); st(11 + s, 5 + s, 0.24 * u, 9, 0.5); st(11 + s, 2, 0.27 * u, 9, 0.5); st(9 + s, 2, 0.20 * u, 9, 0.5); st(9 + s, 4, 0.17 * u, 9, 0.5); st(7 + s, 2, 0.20 * u, 9, 0.5); }
      st(4, 2, (nW + nH) * 0.90, 9, 0.6); st(11, 12, 0.13 * u, l.th * 1.45, 0.5); st(13, 14, 0.14 * u, 9, 0.5); st(9, 10, 0.12 * u, 9, 0.5); st(15, 16, bl(0, 1)); st(17, 18, bl(2, 3)); for (const i of [2, 3]) { st(15, 15 + i, bl(0, i)); st(16, 15 + i, bl(1, i)); } st(16, G > 0 ? 14 : 13, 0, LASH * 1.02, 0.4);
      this.body = { P, v, Q: new Float64Array(57), R, t: 0, why, n: n.clone(), o: this.seat.clone(), wild, w: [0, 0, 0], y: 0, side: 0, cl: 0.05, first: 1, hq: QN(), roll: why === 'lip' || why === 'deep' ? 1 : 0.35 };
      this.down = 1; this.board.updateMatrixWorld(true);
    }
    tumble(S, dt, view) {
      const b = this.body; if (!b) return; const P = b.P, v = b.v, Q = b.Q, D = S.W.dir, u = this.u, G = this.G; b.t += dt; for (let i = 0; i < 2; i++) this.gw[i] = Math.max(0, this.gw[i] - 7 * dt); const t = b.t, tw = view && view.t != null ? view.t : S.t, n0 = b.n, o0 = b.o;
      // the water here: flat enough to be a tilted plane under the body. It starts as the face you were on
      const mx = (P[6] + P[45] * 0.5 + P[48] * 0.5) / 2, mz = (P[8] + P[47] * 0.5 + P[50] * 0.5) / 2, H = (x, z) => sheet(S.W, tw, -z, -D * x, P[7]), h0 = H(mx, mz), gx = clamp((H(mx + 0.6, mz) - H(mx - 0.6, mz)) / 1.2, -0.7, 0.7), gz = clamp((H(mx, mz + 0.6) - H(mx, mz - 0.6)) / 1.2, -0.4, 0.4), k0 = smooth(0.10, 0.85, t), ny = Math.max(0.35, n0.y), s0 = o0.y - ((mx - o0.x) * n0.x + (mz - o0.z) * n0.z) / ny;
      const w0 = lerp(clamp(s0, -0.3, 5), h0, k0), wx = lerp(clamp(-n0.x / ny, -2, 2), gx, k0), wz = lerp(clamp(-n0.z / ny, -1, 1), gz, k0); if (b.first) { b.w = [w0, wx, wz]; b.first = 0; } else { const k = ease(t < 0.9 ? 12 : 6, dt); b.w[0] += (w0 - b.w[0]) * k; b.w[1] += (wx - b.w[1]) * k; b.w[2] += (wz - b.w[2]) * k; } const [Y0, WX, WZ] = b.w; this.wy = Y0 + (P[48] - mx) * WX + (P[50] - mz) * WZ;
      const mess = smooth(0, 0.12, t) * smooth(1.2, 0.55, t), hold = smooth(0.95, 1.6, t), calm = smooth(0.45, 1.1, t), amp = (b.roll > 0.9 ? 3.4 : 2.2) * mess, spin = b.roll * 6.5 * mess, sink = (b.why === 'lip' ? 3.0 : b.why === 'deep' ? 1.4 : 0.8) * smooth(0.02, 0.10, t) * smooth(0.50, 0.24, t), swim = smooth(0.45, 0.75, t) * smooth(2.6, 1.9, t) * clamp((Y0 - P[13]) * 3.2, 0, 13), U = b.U || (b.U = new Float64Array(57));
      for (let i = 0; i < 19; i++) { const q = i * 0.73 + b.wild * 9, m = i < 15 ? amp : amp * 0.8; U[i * 3] = wander(tw * 2.3, q) * m - D * 0.8 * mess - (P[i * 3 + 1] - P[7]) * spin * D; U[i * 3 + 1] = wander(tw * 2.6, q + 21) * m * 0.8 - sink * (i < 15 ? 1 : 0.4) + (P[i * 3] - P[6]) * spin * D + (i < 15 ? swim : 0); U[i * 3 + 2] = wander(tw * 2.1, q + 43) * m - 0.5 * mess; }
      // the white water drags you back with it, to where the camera is waiting
      const home = smooth(0.25, 0.6, t), hx = clamp((b.o.x + 1.2 * C0(D, 0) - mx) * 2.4, -3.2, 3.2) * home, hz = clamp((b.o.z + 1.9 * C0(D, 1) - mz) * 2.4, -5, 5) * home; for (let i = 0; i < 19; i++) { U[i * 3] += hx; U[i * 3 + 2] += hz; }
      if (hold > 0) this.cling(b, S, tw, hold, mx + hx * 0.12, mz + hz * 0.12);
      const nh = Math.max(1, Math.min(6, Math.ceil(dt * 120 - 0.01))), h = Math.max(dt, 1e-5) / nh; for (let q = 0; q < nh; q++) {
        const pop = smooth(0.5, 0.75, t) * clamp(((P[1] + P[4]) / 2 - Y0 - ((P[0] + P[3]) / 2 - mx) * WX - ((P[2] + P[5]) / 2 - mz) * WZ + 0.22) * 4, 0, 1); // the foam won't let the hips out: nobody shoots up out of white water
        for (let i = 0; i < 19; i++) {
          const j = i * 3, bd = i > 14, wy = Y0 + (P[j] - mx) * WX + (P[j + 2] - mz) * WZ, d = wy - P[j + 1], wet = clamp(d / 0.22 + 0.4, 0, 1); if (i === 2 && !b.sank) { b.low = d > 0.25 ? (b.low || 0) + h : 0; if (b.low > 0.14) { b.sank = true; if (view && view.onUnder) view.onUnder(); } } /* under for good, not a dip on landing */ if (d > 0 && !(b.hit & (1 << i))) { b.hit |= 1 << i; const down = -v[j + 1], along = Math.hypot(v[j], v[j + 2]); if (t < 0.6 && down > 1.5) v[j + 1] = down * (along > 5 ? 0.30 : 0.12); if (t < 1.6 && view && view.ocean && (i === 15 || i === 2 || i === 3) && (b.sp = (b.sp || 0) + 1) < 4) { const into = clamp((Math.max(down, 0) + along * 0.35) / 5, 0.35, 1.3) * (bd ? 0.6 : 1); view.ocean.burst('body', S, { p: [P[j], wy, P[j + 2]] }, into); if (!bd && view.onBody) view.onBody(into); } } // the first slap: at speed water is hard, and you skip
          const bu = bd ? 2.6 : i === 4 ? lerp(1.0, 1.15, calm) : i === 2 || i === 3 || i === 5 || i === 6 ? lerp(1.15, 1.85, calm) : i > 12 ? 0.82 : i > 10 ? 0.90 : 1.0, dg = (bd ? 4.6 : 6.2) * wet + 0.12, kd = 1 - Math.exp(-dg * h);
          v[j + 1] += 9.8 * (bu * wet - 1) * h; for (let e = 0; e < 3; e++) v[j + e] += (U[j + e] * wet - v[j + e]) * kd; if (hold > 0) { const g = b.g, kk = hold * (bd ? 40 : 60), cc = hold * (bd ? 9 : 11); for (let e = 0; e < 3; e++) { const a = clamp((g[j + e] - P[j + e]) * kk, -22, 22) - (v[j + e] - (e === 1 ? swim * 0.8 : 0)) * cc; v[j + e] += a * h; } }
          if (pop > 0) { v[j + 1] -= pop * 26 * h; if (v[j + 1] > 0) v[j + 1] *= Math.exp(-22 * pop * h); } const m = Math.hypot(v[j], v[j + 1], v[j + 2]); if (m > 13) { const k = 13 / m; v[j] *= k; v[j + 1] *= k; v[j + 2] *= k; } for (let e = 0; e < 3; e++) { Q[j + e] = P[j + e]; P[j + e] += v[j + e] * h; }
        }
        for (let it = 0; it < 9; it++) { this.joints(P, b); for (const r of b.R) { const a = r[0] * 3, c = r[1] * 3; let x = P[c] - P[a], y = P[c + 1] - P[a + 1], z = P[c + 2] - P[a + 2]; const d = Math.sqrt(x * x + y * y + z * z) || 1e-5, w = d < r[2] ? r[2] : d > r[3] ? r[3] : d; if (w === d) continue; const k = clamp((d - w) / d * 0.5 * r[4], -0.8, 0.45); x *= k; y *= k; z *= k; P[a] += x; P[a + 1] += y; P[a + 2] += z; P[c] -= x; P[c + 1] -= y; P[c + 2] -= z; } }
        for (let i = 0; i < 57; i++) v[i] = (P[i] - Q[i]) / h; for (let i = 0; i < 19; i++) { const j = i * 3, m = Math.hypot(v[j], v[j + 1], v[j + 2]); if (m > 13) for (let e = 0; e < 3; e++) v[j + e] *= 13 / m; }
      }
      for (let i = 0; i < 57; i++) if (!isFinite(P[i]) || !isFinite(v[i])) { this.board.position.y -= 50; this.body = null; return; }
      this.wearBody(S, dt, b, calm); this.cordStep(S, dt, view);
    }
    // the way joints go: knees in front, elbows behind, a back that bends forward more than back, and nobody inside the board
    joints(P, b) {
      const g = (o, i) => o.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), add = (i, d, k) => { P[i * 3] += d.x * k; P[i * 3 + 1] += d.y * k; P[i * 3 + 2] += d.z * k; }; const hl = g(a1, 0), hr = g(a2, 1), X1 = a3.subVectors(hl, hr).normalize(), hm = a4.addVectors(hl, hr).multiplyScalar(0.5), wst = g(a5, 2), up = a6.subVectors(wst, hm).normalize(), fw = b1.crossVectors(X1, up).normalize();
      g(b2, 3).sub(wst); const nw = b2.length() || 1, lean = b2.dot(fw) / nw; if (lean < -0.45) { add(3, fw, (-0.45 - lean) * nw * 0.6); add(2, fw, -(-0.45 - lean) * nw * 0.3); }
      g(b2, 5).sub(g(b3, 6)); b2.addScaledVector(up, -b2.dot(up)); const tl = b2.length(); if (tl > 0.02) { b2.multiplyScalar(1 / tl); const c = b2.dot(X1); if (c < 0.70) { const k = (0.70 - c) * 0.05; b3.crossVectors(b2, up); b2.addScaledVector(b3, b3.dot(X1) < 0 ? -0.3 : 0.3).normalize(); add(0, b2, k); add(1, b2, -k); add(5, X1, k * 0.8); add(6, X1, -k * 0.8); } } // the chest can't face away from the hips
      const la = this.l.th, ab = b3; for (let s = 0; s < 2; s++) { const h = s ? hr : hl; g(b2, 11 + s).sub(h); const x = b2.dot(fw); if (x < -0.28 * la) { add(11 + s, fw, (-0.28 * la - x) * 0.6); } const out = b2.dot(X1) * (s ? -1 : 1); if (out < -0.12 * la) add(11 + s, X1, (-0.12 * la - out) * (s ? -1 : 1) * 0.5);
        // the knee stays on the front side of the line from hip to ankle
        g(ab, 13 + s).sub(h); const lf = ab.lengthSq() || 1; b2.addScaledVector(ab, -b2.dot(ab) / lf); ab.multiplyScalar(1 / Math.sqrt(lf)).cross(X1); const pl = ab.length(); if (pl > 0.2) { ab.multiplyScalar(1 / pl); const e = b2.dot(ab), lo = 0.03; if (e < lo) { const k = Math.min(0.08, lo - e); add(11 + s, ab, k * 0.6); add(13 + s, ab, -k * 0.3); } } }
      // out of the board: the trunk and head keep to one side of it
      if (b.t > 0.12 && b.t < 1.5) { const r0 = 0.20 * smooth(0.12, 0.5, b.t) * smooth(1.5, 1.0, b.t); const n = g(a1, 15), ax = g(a2, 16).sub(n), L2 = ax.lengthSq() || 1; for (const i of [0, 1, 2, 3, 4, 5, 6]) { g(a3, i); const t = clamp(a4.subVectors(a3, n).dot(ax) / L2, -0.1, 1.1); a4.addScaledVector(ax, -t); const d = a4.length() || 1e-4, r = i === 4 ? r0 * 0.9 : r0; if (d < r) { a4.multiplyScalar((r - d) / d); add(i, a4, 0.3); const k = -0.3 / 2; for (let q = 15; q < 19; q++) add(q, a4, k); } } }
    }
    // up again: chest to the side of the board, arms over the deck, legs hanging, looking round for the next one
    cling(b, S, t, hold, mx, mz) {
      const D = S.W.dir, u = this.u, l = this.l, P = b.P, g = b.g || (b.g = new Float64Array(57)), C = a1.set(C0(D, 0), 0, C0(D, 1)).multiplyScalar(b.near || (b.near = (P[6] - (P[45] + P[48]) / 2) * C0(D, 0) + (P[8] - (P[47] + P[50]) / 2) * C0(D, 1) > 0.15 ? -1 : 1)), L = a2.set(C.z, 0, -C.x), w = this.S.W, [Y0, WX, WZ] = b.w, bob = wander(t * 0.9, 31) * 0.035, sway = wander(t * 0.7, 33) * 0.05, dk = this.S.deck(0); if (!b.side) b.side = (P[45] - P[48]) * L.x + (P[47] - P[50]) * L.z > 0 ? 1 : -1; // whichever way the nose already points
      const put = (i, a, y, c, flat) => { const x = mx + L.x * a + C.x * c, z = mz + L.z * a + C.z * c, wy = Y0 + (flat ? (x - mx) * WX * 0.45 + (z - mz) * WZ * 0.45 : 0); g[i * 3] = x; g[i * 3 + 1] = wy + y * (flat ? 1 : u) + bob; g[i * 3 + 2] = z; }, Lh = this.S.L * 0.8 * b.side, c0 = 0.24, e = -w + c0;
      put(15, Lh + sway, 0.02, c0, 1); put(16, -Lh + sway, 0.02, c0, 1); const up = b.side; const uy = (P[47] - P[50]) * (P[51] - P[54]) - (P[45] - P[48]) * (P[53] - P[56]), tip = 0.5 * smooth(0.10, -0.10, uy); put(17, sway, 0.02 + tip, c0 + w * -up * (1 - tip), 1); put(18, sway, 0.02 - tip, c0 + w * up * (1 - tip), 1); // fins up? Roll it over
      put(2, 0, -0.06, e - 0.17); put(3, 0, 0.21, e - 0.06); put(4, 0.01, 0.43, e + 0.01); put(5, 0.17, 0.13, e - 0.06); put(6, -0.17, 0.13, e - 0.06); put(7, 0.27, 0.10, e + 0.14); put(8, -0.27, 0.10, e + 0.14); put(9, 0.08, 0.10 + dk * 0.3, e + 0.31); put(10, -0.08, 0.13 + dk * 0.3, e + 0.35);
      const k1 = wander(t * 1.1, 35) * 0.10, k2 = wander(t * 1.1, 37) * 0.10; put(0, 0.08, -0.36, e - 0.27); put(1, -0.08, -0.36, e - 0.27); put(11, 0.12, -0.75, e - 0.17 + k1); put(12, -0.12, -0.75, e - 0.17 + k2); put(13, 0.12, -1.1, e - 0.40 + k1 * 1.6); put(14, -0.12, -1.1, e - 0.40 + k2 * 1.6);
    }
    // from the points back to bones, in a frame that doesn't turn
    wearBody(S, dt, b, calm) {
      const P = b.P, g = (o, i) => o.set(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]), R = this.R, o = this.off, J = this.J; R.position.set(P[6], P[7], P[8]); R.quaternion.identity(); const loc = (out, i) => g(out, i).sub(R.position);
      // hips and chest from their triangles, the bend between them shared by the two joints of the back
      const X1 = a1.subVectors(g(a2, 0), g(a3, 1)).normalize(), hm = loc(a4, 0).add(loc(a5, 1)).multiplyScalar(0.5), W0 = a6.set(0, 0, 0), up = b1.subVectors(W0, hm); up.addScaledVector(X1, -up.dot(X1)).normalize(); basis(this.hq, X1, up, b2.crossVectors(X1, up)); this.hp.copy(hm);
      const X2 = a1.subVectors(g(a2, 5), g(a3, 6)).normalize(), nk = loc(a4, 3); up.copy(nk); up.addScaledVector(X2, -up.dot(X2)).normalize(); basis(qa, X2, up, b2.crossVectors(X2, up)); const chq = b.hq.copy(qa); qb.copy(this.hq).invert().multiply(chq); if (qb.w < 0) qb.set(-qb.x, -qb.y, -qb.z, -qb.w); this.sq.identity().slerp(qb, 0.5); this.cq.copy(this.sq).invert().multiply(qb); this.c.shf = this.c.shb = 0; this.trunk();
      const cX = b3.set(1, 0, 0).applyQuaternion(chq), pX = V0.set(1, 0, 0).applyQuaternion(this.hq);
      for (const s of [F, K]) {
        loc(this.hand[s], 9 + s); loc(this.feet[s], 13 + s); // elbows and knees: where the points say, leaned toward where such a joint goes
        a1.subVectors(this.hand[s], J.sh[s]).normalize(); a2.copy(a1).cross(cX).multiplyScalar(-1); a3.set(s ? -0.3 : 0.3, -0.4, -0.5).applyQuaternion(chq).multiplyScalar(0.35); a2.add(a3); loc(a4, 7 + s).sub(J.sh[s]); a4.addScaledVector(a1, -a4.dot(a1)); this.poleA[s].copy(a4.multiplyScalar(5)).add(a2.multiplyScalar(0.5));
        a5.copy(o.hi); if (s) a5.x = -a5.x; a5.applyQuaternion(this.hq).add(this.hp); a1.subVectors(this.feet[s], a5).normalize(); a2.copy(a1).cross(pX); loc(a4, 11 + s).sub(a5); a4.addScaledVector(a1, -a4.dot(a1)); this.poleL[s].copy(a4.multiplyScalar(6)).add(a2.multiplyScalar(0.7)); this.flat[s] = 0;
      }
      // the head hangs off the neck, then looks about once it's up
      loc(a1, 4).sub(loc(a2, 3)).normalize().applyQuaternion(qc.copy(chq).invert()); qa.setFromUnitVectors(Y, a1); const an = 2 * Math.acos(clamp(Math.abs(qa.w), 0, 1)); if (an > 0.75) qa.set(...QI.toArray()).slerp(qb.setFromUnitVectors(Y, a1), 0.75 / an); const D = S.W.dir, lk = wander(b.t * 0.45, 41); this.fw.set(1, 0, 0); this.up.set(0, 1, 0); this.side.set(0, 0, 1); this.look.set(-D * (0.7 + 0.8 * lk), 0.12, 0.9 - 1.3 * Math.max(0, lk)).normalize(); this.lk.lerp(this.look, ease(4, dt)); b.nq = (b.nq || QN()).copy(qa); b.up = calm;
      R.updateMatrixWorld(true); this.solve(1, true);
      // the board, wherever its four corners went
      const nose = g(a1, 15), tail = g(a2, 16), z = a3.subVectors(nose, tail).normalize(), x = a4.subVectors(g(a5, 17), g(a6, 18)); x.addScaledVector(z, -x.dot(z)).normalize(); const y = b1.crossVectors(z, x); basis(this.board.quaternion, x, y, z); this.board.position.addVectors(nose, tail).multiplyScalar(0.5).addScaledVector(y, -0.03).sub(R.position); this.board.updateMatrixWorld(true);
    }
  }
  // one stroke: [part of the stroke, ahead of the shoulder, up, out from the middle]
  const STROKE = [[0, 0.50, 0.00, 0.78], [0.10, 0.49, -0.12, 0.90], [0.24, 0.20, -0.31, 1.02], [0.40, -0.18, -0.30, 1.06], [0.52, -0.42, -0.12, 1.06], [0.62, -0.42, 0.14, 1.18], [0.76, -0.04, 0.30, 1.36], [0.90, 0.36, 0.20, 1.0], [1, 0.50, 0.00, 0.78]];
  SF.Surfer = Surfer;

  // the surfer's own shadow: a small picture of them from the sun, laid on the water by the water shader
  SF.Shadow = class {
    constructor(r, sf, n) { this.r = r; this.sf = sf; n = n || 256; this.rt = new T.WebGLRenderTarget(n, n, { minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.cam = new T.OrthographicCamera(-3.2, 3.2, 3.2, -3.2, 0.1, 60); this.sc = new T.Scene(); this.m = new T.ShaderMaterial({ vertexShader: '#include <skinning_pars_vertex>\nvoid main() { vec3 transformed = position;\n#include <skinbase_vertex>\n#include <skinning_vertex>\ngl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(transformed, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', side: T.DoubleSide }); this.sc.overrideMaterial = this.m; this.cc = new T.Color(); SF.U.uSkT.value = this.rt.texture; SF.U.uSkOn.value = 1; }
    update() { const U = SF.U, p = this.sf.R.position, c = this.cam, s = U.uSun.value; c.position.set(p.x + s.x * 20, p.y + s.y * 20, p.z + s.z * 20); c.lookAt(p); c.updateMatrixWorld(); U.uSkM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); }
    render() { const r = this.r, R = this.sf.R, par = R.parent, was = r.getRenderTarget(), a = r.getClearAlpha(), auto = r.autoClear; r.getClearColor(this.cc); this.sc.add(R); r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.autoClear = false; r.clear(); r.render(this.sc, this.cam); par.add(R); r.setRenderTarget(was); r.setClearColor(this.cc, a); r.autoClear = auto; }
    dispose() { this.rt.dispose(); this.m.dispose(); SF.U.uSkOn.value = 0; SF.U.uSkT.value = null; }
  };
})();
