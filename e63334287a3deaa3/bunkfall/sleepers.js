/*
 * The sleepers of Bed Battles: pajama people with nightcaps, and the hands you see in first person. Drawing only.
 *   const F = BBSleepers({ THREE, MK, TEAMS, hi, env })
 *   F.avatar(team, seed)  -> a group facing -z with feet on y = 0; userData has the parts drawEnt() in index.html moves:
 *                            body, head, mitts [left, right] (groups; the right one holds `hand`), blob, held, and
 *                            pose() (call after moving them: puts the sleeves and legs where the hands and body are),
 *                            walk(l, r) (how far each leg swings), armor(tier),
 *                            near(on) (off: the plainer shapes for someone far away)
 *   F.fist(team)          -> geometry of the first-person hand with its pajama cuff (use F.mats[team])
 *   F.mats, F.cloth       -> one material per team and its pajama picture (the bed's quilt uses the picture too)
 *   F.iconShape(name, r)  -> a team's icon as an outline for MK.slab
 * A seed (from the player's id) picks skin, hair and face, so everyone sees the same person; the team is the pajama
 * pattern, the cap and the patch on the back. The figure stays inside the size it always had: 0.72 across the body,
 * hands at 0.4 to each side, cap top at 1.85.
 */
(function () {
  'use strict';
  window.BBSleepers = function (X) {
    const { THREE, TEAMS, env, lite } = X, hi = X.hi && !lite;
    // lite: the same figures in about a third of the triangles, for sleepers further off (see near() below)
    const cut = (n, least) => Math.max(least, Math.round(n * (X.hi ? 0.85 : 0.62)));
    const MK = !lite ? X.MK : Object.assign({}, X.MK, {
      ball: (a, b, c, s) => X.MK.ball(a, b, c, cut(s || 10, 5)), blob: (u, v, fn) => X.MK.blob(cut(u, 6), cut(v, 4), fn), turn: (p, s, o) => X.MK.turn(p, cut(s || 20, 6), o),
      loft: (p, o) => X.MK.loft(p, Object.assign({}, o, { seg: cut(o.seg || 16, 7), sub: 1 })), tube: (p, q, s, o) => X.MK.tube(p, q, cut(s || 6, 4), Object.assign({}, o, { sub: 1 }))
    });
    const PI = Math.PI, TAU = PI * 2, { lerp, clamp } = MK, CREAM = '#fff4e2', INK = '#241d42';
    const SCALE = 1 / 1.6;   // pajama picture: one picture is 1.6 m of cloth
    const P = (g, c, o) => MK.paint(g, c, o || { r: 0.85 }), ball = (rx, ry, rz, s) => MK.ball(rx, ry, rz, s || (hi ? 12 : 8));
    const dark = (c, k) => MK.mix(c, '#2a1c4a', k), light = (c, k) => MK.mix(c, '#fffaf0', k);

    // ---------- cloth ----------
    // the team's pattern, painted once; the bottom strip is plain white, for everything that is one flat colour
    function clothPic(t) {
      const N = hi ? 512 : 256, T = TEAMS[t], c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'), S = N / 512, R = MK.rand(t * 7 + 3);
      x.scale(S, S); x.fillStyle = T.col; x.fillRect(0, 0, 512, 512); const cream = '#fff1dc';
      const edge = 'rgba(60,20,60,.16)';
      if (T.pat === 'stripes') for (let j = 0; j < 512; j += 64) { x.fillStyle = cream; x.fillRect(0, j + 10, 512, 26); x.fillStyle = T.dark; x.fillRect(0, j + 46, 512, 5); x.fillStyle = edge; x.fillRect(0, j + 36, 512, 2); }
      else if (T.pat === 'dots') for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) { const px = i * 64 + (j % 2 ? 32 : 0) + 16, py = j * 64 + 32; for (const q of [0, 512]) { x.fillStyle = edge; x.beginPath(); x.arc(px - q + 32 * 0, py + 3, 15, 0, 7); x.fill(); x.fillStyle = cream; x.beginPath(); x.arc(px - q, py, 14, 0, 7); x.fill(); } }
      else if (T.pat === 'checks') { for (let j = 0; j < 8; j++) for (let i = 0; i < 8; i++) if ((i + j) % 2) { x.fillStyle = cream; x.fillRect(i * 64, j * 64, 64, 64); } x.globalAlpha = 0.5; x.fillStyle = T.dark; for (let i = 0; i < 8; i++) { x.fillRect(i * 64 - 2, 0, 4, 512); x.fillRect(0, i * 64 - 2, 512, 4); } x.globalAlpha = 1; }
      else { x.lineJoin = 'miter'; for (let j = -1; j < 9; j++) { for (const [w, col, dy] of [[17, cream, 0], [5, T.dark, 19]]) { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); for (let i = -1; i <= 17; i++) x.lineTo(i * 32, j * 64 + (i % 2 ? 26 : 0) + dy); x.stroke(); } } }
      // a soft weave, so the cloth isn't flat paint
      const d = x.getImageData(0, 0, N, N), D = d.data; for (let i = 0; i < N * N; i++) { const px = i % N, py = i / N | 0, k = 1 + (((px + py) % 4 < 2 ? 1 : -1) * 0.014) + (R() - 0.5) * 0.05; for (let q = 0; q < 3; q++) D[i * 4 + q] = clamp(D[i * 4 + q] * k, 0, 255); } x.putImageData(d, 0, 0);
      x.fillStyle = '#fff'; x.fillRect(0, 458, 512, 54);
      const tx = new THREE.CanvasTexture(c); tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.anisotropy = 4; return tx;
    }
    const cloth = lite ? lite.cloth : TEAMS.map((_, i) => clothPic(i));
    const mats = lite ? lite.mats : TEAMS.map((_, i) => MK.mat({ low: !hi, map: cloth[i], rim: 0.55, rimColor: '#ffd9c4', env: 0.35, more: env && hi ? { envMap: env } : null }));
    // several pieces in one; the flat-coloured ones look at the white strip of the picture
    const join = (list) => { const g = MK.join(list), n = g.attributes.position.count, U = g.attributes.uv; if (!U) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(n * 2).fill(0.05), 2)); else for (let i = 0; i < n; i++) if (U.getY(i) < 0.1) U.setY(i, 0.05); return g; };
    // a loft wearing the pajama picture: v0 is where on the picture its first ring starts, len how long it is
    const uvOf = (round, len, u0, v0) => [u0, v0, u0 + Math.max(1, Math.round(round * SCALE * 8)) / 8, v0 + len * SCALE];
    const worn = (rings, o, round, len, u0, v0, col) => P(MK.loft(rings, Object.assign({ uv: uvOf(round, len, u0 || 0, v0) }, o)), col || '#ffffff', { r: 0.9 });

    // ---------- shapes ----------
    const ICON = {
      circle: (r) => Array.from({ length: 18 }, (_, i) => [Math.cos(i / 18 * TAU) * r, Math.sin(i / 18 * TAU) * r]),
      triangle: (r) => [[0, r * 1.1], [-r * 1.05, -r * 0.75], [r * 1.05, -r * 0.75]],
      square: (r) => [[-r * 0.88, -r * 0.88], [r * 0.88, -r * 0.88], [r * 0.88, r * 0.88], [-r * 0.88, r * 0.88]],
      diamond: (r) => [[0, r * 1.2], [-r * 0.95, 0], [0, -r * 1.2], [r * 0.95, 0]]
    };
    // the pajama top, hips to neck, in the body's own space (y = 0 is the middle of the body, 0.62 above the feet)
    const TOP = [{ y: -0.31, w: 0.33, f: 0.29, b: 0.29 }, { y: -0.24, w: 0.352, f: 0.325, b: 0.315 }, { y: -0.08, w: 0.352, f: 0.335, b: 0.315 }, { y: 0.1, w: 0.312, f: 0.285, b: 0.27 }, { y: 0.23, w: 0.262, f: 0.225, b: 0.22 }, { y: 0.32, w: 0.165, f: 0.15, b: 0.15 }, { y: 0.36, w: 0.12, f: 0.115, b: 0.115 }];
    // how far out the front (or the back) of the top is at x, y, and which way it faces up or down
    const topAt = (y) => { let i = 0; while (i < TOP.length - 2 && TOP[i + 1].y < y) i++; const a = TOP[i], b = TOP[i + 1], t = clamp((y - a.y) / (b.y - a.y), 0, 1), s = t * t * (3 - 2 * t); return { w: lerp(a.w, b.w, s), f: lerp(a.f, b.f, s), b: lerp(a.b, b.b, s) }; };
    const outAt = (x, y, back) => { const q = topAt(y), k = Math.sqrt(Math.max(0, 1 - (x / q.w) * (x / q.w))); return (back ? q.b : q.f) * k; };
    // put a flat piece (made facing +z) on the front or the back of the top
    function stick(g, x, y, off, back, rz) {
      const e = 0.03, z = outAt(x, y, back), ry = Math.atan2(outAt(x - e, y, back) - outAt(x + e, y, back), 2 * e), rx = -Math.atan2(outAt(x, y - e, back) - outAt(x, y + e, back), 2 * e);
      MK.at(g, 0, 0, 0, 0, 0, rz || 0); MK.at(g, 0, 0, 0, rx, 0, 0); MK.at(g, 0, 0, 0, 0, ry, 0); MK.at(g, x, y, z + off); return back ? g : MK.at(g, 0, 0, 0, 0, PI, 0);
    }
    // bend a flat piece round the body so its edges don't stand off
    function wrap(g, x0, y0, off, back, out) { const A = g.attributes.position.array; for (let i = 0; i < A.length; i += 3) { const x = A[i] + x0, y = A[i + 1] + y0; A[i] = x; A[i + 1] = y; A[i + 2] = (out || outAt)(x, y, back) + off + A[i + 2]; } g.computeVertexNormals(); return back ? g : MK.at(g, 0, 0, 0, 0, PI, 0); }

    // the same as outAt, measured on the finished cloth itself, which swells a little between the rings it is made from
    const surface = (g) => {
      const A = g.attributes.position.array, I = g.index.array;
      return (x, y, back) => {
        let best = outAt(x, y, back); const s = back ? 1 : -1; x *= s;
        for (let i = 0; i < I.length; i += 3) {
          const a = I[i] * 3, b = I[i + 1] * 3, c = I[i + 2] * 3; if ((A[a + 2] + A[b + 2] + A[c + 2]) * s <= 0) continue;
          const d = (A[b] - A[a]) * (A[c + 1] - A[a + 1]) - (A[c] - A[a]) * (A[b + 1] - A[a + 1]); if (Math.abs(d) < 1e-9) continue;
          const u = ((x - A[a]) * (A[c + 1] - A[a + 1]) - (A[c] - A[a]) * (y - A[a + 1])) / d, v = ((A[b] - A[a]) * (y - A[a + 1]) - (x - A[a]) * (A[b + 1] - A[a + 1])) / d;
          if (u >= 0 && v >= 0 && u + v <= 1) best = Math.max(best, (A[a + 2] + (A[b + 2] - A[a + 2]) * u + (A[c + 2] - A[a + 2]) * v) * s);
        }
        return best;
      };
    };
    // a flat badge made in rings from its middle out, so that it follows the curve of the body once wrapped (a plain slab has only its outline to bend, and the body showed through)
    function badge(line, depth) {
      const E = []; line.forEach((p, i) => { const q = line[(i + 1) % line.length], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 0.05)); for (let k = 0; k < n; k++) E.push([lerp(p[0], q[0], k / n), lerp(p[1], q[1], k / n)]); });
      const n = E.length, pos = [0, 0, depth], idx = [], rows = [[0.34, depth], [0.68, depth], [0.95, depth], [1, depth * 0.6], [1, -depth]];
      for (const [k, z] of rows) for (const e of E) pos.push(e[0] * k, e[1] * k, z);
      for (let j = 0; j < n; j++) { const b = (j + 1) % n; idx.push(0, 1 + j, 1 + b); for (let i = 0; i < rows.length - 1; i++) { const A = 1 + i * n; idx.push(A + j, A + n + j, A + n + b, A + j, A + n + b, A + b); } }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); return g;
    }

    // ---------- the parts of a figure ----------
    const cache = new Map(), once = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };
    const seg = hi ? 22 : 12;
    function bodyGeo(t) {
      return once('body' + t, () => {
        const T = TEAMS[t], G = [], col = T.dark;
        const cloth = worn(TOP, { seg, sub: hi ? 3 : 2, cap: ['flat', 'none'], turn: PI / 2 }, 2.1, 0.67, 0, 0.12, (x, y, z) => { const fold = 1 - 0.1 * Math.max(0, Math.sin(Math.atan2(z, x) * 7 + y * 9)) * clamp((0.05 - y) * 4, 0, 1) - 0.22 * clamp((-0.24 - y) * 9, 0, 1); return [fold, fold, fold]; });
        const out = surface(cloth); G.push(cloth, P(MK.band(TOP, 0, 0.085, 0.012, { seg }), light(col, 0.05)));
        // the front: a cream placket, three buttons, two lapels and a breast pocket with the team's icon
        G.push(P(wrap(new THREE.BoxGeometry(0.055, 0.5, 0.012, 1, hi ? 14 : 7, 1), 0, -0.02, 0.004, false, out), CREAM));
        for (const y of [0.14, 0, -0.14]) G.push(P(stick(MK.at(MK.turn([[0, 0.012], [0.016, 0.014], [0.022, 0.008], [0.022, 0], [0, 0]], hi ? 12 : 8), 0, 0, 0, PI / 2), 0, y, 0.01 + out(0, y) - outAt(0, y)), col, { r: 0.35 }));
        for (const s of [-1, 1]) G.push(P(wrap(MK.slab(Array.from({ length: 14 }, (_, i) => { const a = i / 14 * TAU, k = Math.cos(a), q = Math.sin(a); return [s * (0.078 + k * 0.072 + q * 0.012), 0.262 + q * 0.036 - k * -0.018]; }), 0.024, 0.008), 0, 0, 0.012, false, out), CREAM));
        const px = 0.15, py = 0.075; G.push(P(wrap(MK.slab([[-0.062, 0.06], [0.062, 0.06], [0.062, -0.045], [0.03, -0.072], [-0.03, -0.072], [-0.062, -0.045]], 0.016, 0.005), px, py, 0.006, false, out), CREAM), P(wrap(MK.slab(ICON[T.icon](0.032), 0.014, 0.004), px, py - 0.004, 0.016, false, out), T.col), P(wrap(MK.box(0.13, 0.016, 0.018, 0.006, 1), px, py + 0.056, 0.008, false, out), col));
        // the back: a big round patch with the icon, so a team is easy to tell from behind
        G.push(P(wrap(badge(ICON.circle(0.128), 0.007), 0, 0.03, 0.008, true, out), CREAM), P(wrap(badge(ICON[T.icon](0.08), 0.006), 0, T.icon === 'triangle' ? 0.02 : 0.03, 0.016, true, out), T.col));
        // neck roll
        G.push(P(MK.at(new THREE.TorusGeometry(0.125, 0.032, hi ? 8 : 6, hi ? 20 : 12), 0, 0.335, 0, PI / 2 - 0.08), CREAM)); for (const g of G) if (g.attributes.uv && g !== cloth) g.deleteAttribute('uv');
        return join(G);
      });
    }
    const SKIN = ['#ffd9bf', '#f3c29b', '#d99c6e', '#a86b45', '#7a4a30', '#ffe3d0'], HAIR = ['#3a2a2a', '#6b4226', '#b5743a', '#e6b85c', '#22202c', '#c4523a'];
    // front of the head at x, y (the head is a slightly wide ball with fuller cheeks)
    const HW = 0.302, HH = 0.292, HD = 0.292;
    const headFn = (d) => { const ch = MK.bump(d[1] + 0.35, 0.4) * 0.05, f = d[2] < 0 ? 1 : 0.98; return [d[0] * (HW + ch * 0.8), d[1] * HH * (d[1] < 0 ? 0.96 : 1), d[2] * HD * f + (d[2] < 0 ? -ch * 0.35 * -d[2] : 0)]; };
    const faceAt = (x, y) => { const v = y / HH, k = Math.sqrt(Math.max(0.02, 1 - v * v - (x / HW) * (x / HW))); return -HD * k - 0.004; };
    function headGeo(t, seed) {
      const s = seed >>> 0, skin = SKIN[s % 6], hair = HAIR[(s >>> 3) % 6], style = (s >>> 6) % 5, eyes = (s >>> 9) % 3, mouth = (s >>> 11) % 3, lean = (s >>> 13) & 1 ? 1 : -1;
      return once(['head', t, s % 6, (s >>> 3) % 6, style, eyes, mouth, lean].join(), () => {
        const T = TEAMS[t], G = [], add = (g, c, o) => { G.push(P(g, c, o)); return g; }, blush = MK.mix(skin, '#ff6a72', 0.42), shadow = MK.mix(skin, '#7a3b52', 0.3);
        add(MK.blob(hi ? 26 : 14, hi ? 18 : 10, headFn), (x, y, z) => { let c = MK.rgb(skin); if (z < 0) { const k = Math.max(MK.bump(Math.hypot(Math.abs(x) - 0.165, y + 0.065), 0.055)) * 0.75; c = MK.mix(c, blush, k); } return y < -0.2 ? MK.mix(c, shadow, clamp((-0.2 - y) * 6, 0, 0.5)) : c; }, { r: 0.62 });
        for (const q of [-1, 1]) { add(MK.at(ball(0.05, 0.062, 0.035), q * 0.3, -0.005, 0.02, 0, q * 0.35), skin, { r: 0.62 }); add(MK.at(ball(0.028, 0.036, 0.02, 8), q * 0.322, -0.005, -0.004, 0, q * 0.35), shadow, { r: 0.7 }); }
        // eyes: big and shiny, under a sleepy lid
        for (const q of [-1, 1]) {
          const ex = q * 0.105, ey = 0.018, ez = faceAt(ex, ey), yaw = q * -0.36; const put = (g, dz, dx, dy) => MK.at(MK.at(g, dx || 0, dy || 0, dz), ex, ey, ez, 0, -yaw * -1, 0);
          if (eyes === 2 && q === lean) { add(MK.tube([[ex - 0.042, ey + 0.004, faceAt(ex - 0.042, ey) - 0.004], [ex, ey - 0.018, faceAt(ex, ey - 0.018) - 0.006], [ex + 0.042, ey + 0.004, faceAt(ex + 0.042, ey) - 0.004]], 0.008, 6), INK, { r: 0.4 }); }   // one eye shut
          else {
            add(put(ball(0.042, 0.056, 0.02), 0.006), INK, { r: 0.12 }); add(put(ball(0.015, 0.018, 0.008, 8), -0.014, -0.012, 0.018), '#ffffff', { r: 0.2, e: 0.5 }); add(put(ball(0.008, 0.009, 0.006, 6), -0.013, 0.014, -0.02), '#cfd8ff', { r: 0.2, e: 0.3 });
            const low = eyes === 0 ? 0.3 : 0.62; add(put(MK.blob(hi ? 14 : 8, 8, (d) => [d[0] * 0.05, Math.max(d[1], low) * 0.063, d[2] * 0.03]), 0.006), MK.mix(skin, shadow, 0.35), { r: 0.6 });
          }
          add(MK.tube([[ex - 0.045, ey + 0.09 + q * 0.007, faceAt(ex - 0.045, ey + 0.09) - 0.004], [ex, ey + 0.1, faceAt(ex, ey + 0.1) - 0.006], [ex + 0.045, ey + 0.09 - q * 0.007, faceAt(ex + 0.045, ey + 0.09) - 0.004]], [0.007, 0.012, 0.007], 6), hair);
        }
        add(MK.at(ball(0.034, 0.028, 0.03), 0, -0.045, faceAt(0, -0.045) - 0.008), MK.mix(skin, blush, 0.35), { r: 0.5 });
        if (mouth === 2) { add(MK.at(ball(0.028, 0.034, 0.014), 0.004, -0.125, faceAt(0, -0.125) + 0.006), '#7a2438', { r: 0.5 }); add(MK.at(ball(0.018, 0.012, 0.01, 8), 0.004, -0.142, faceAt(0, -0.14) + 0.002), '#ff8f8f', { r: 0.4 }); }   // a yawn
        else { const w = mouth ? 0.05 : 0.038, tl = mouth ? 0.012 * lean : 0; add(MK.tube([[-w, -0.112 + tl, faceAt(w, -0.112) - 0.002], [0, -0.13, faceAt(0, -0.13) - 0.003], [w, -0.112 - tl, faceAt(w, -0.112) - 0.002]], 0.0075, 6), '#8a3048', { r: 0.5 }); }
        // hair under the cap
        const lock = (x, y, z, r, len, rx, rz) => add(MK.at(ball(r, len, r * 0.7), x, y, z, rx, 0, rz), hair, { r: 0.6 });
        if (style === 0) for (let i = 0; i < 5; i++) { const x = -0.14 + i * 0.07; lock(x, 0.125 - Math.abs(x) * 0.15, faceAt(x, 0.12) - 0.004, 0.044, 0.05, 0.4, x * 2.5 + lean * 0.35); }                                // a fringe
        else if (style === 1) for (let i = 0; i < 9; i++) { const a = PI * (0.12 + i / 8 * 0.76), x = Math.cos(a) * 0.29, z = Math.sin(a) * 0.27; lock(x, 0.03 - (i % 2) * 0.05, z, 0.075, 0.085, 0, 0); if (i % 4 === 0) lock(x * 1.02, 0.08, z - 0.16, 0.05, 0.05); } // curls round the back
        else if (style === 2) { for (const q of [-1, 1]) { for (let i = 0; i < 4; i++) lock(q * (0.295 + i * 0.008), -0.06 - i * 0.072, 0.05, 0.05 - i * 0.005, 0.046, 0, q * 0.1); add(MK.at(ball(0.032, 0.026, 0.032, 8), q * 0.318, -0.315, 0.05), T.col); lock(q * 0.32, -0.36, 0.05, 0.03, 0.036); } for (const x of [-0.09, 0.09]) lock(x, 0.125, faceAt(x, 0.12) - 0.003, 0.075, 0.035, 0.4, x * 3); }   // two plaits
        else if (style === 3) { add(MK.blob(hi ? 18 : 10, hi ? 12 : 8, (d) => { const y = d[1] * 0.3 - 0.02, k = d[2] < -0.1 ? 0.9 : 1.09; return [d[0] * 0.31 * (d[2] < -0.1 ? 0.97 : 1.05), Math.max(y, -0.2), Math.max(d[2], -0.35) * 0.3 * k]; }), hair, { r: 0.6 }); lock(lean * 0.09, 0.115, faceAt(0.09, 0.115) - 0.006, 0.1, 0.04, 0.4, lean * -0.35); }  // a bob
        else for (let i = 0; i < 4; i++) { const x = lean * (0.13 - i * 0.075); lock(x, 0.128 - i * 0.006, faceAt(x, 0.125) - 0.002, 0.062, 0.03, 0.4, lean * -0.45); }   // swept to one side
        if (style % 2 === 0) {   // cut short behind: a thin shell of hair from ear to ear, turned in at its edge
          const nu = hi ? 22 : 10, nv = 4, pos = [], idx = [], low = style === 2 ? -0.02 : -0.1;
          for (let i = 0; i <= nv; i++) for (let j = 0; j <= nu; j++) { const a = lerp(0.12, PI - 0.12, j / nu), end = i === nv || j === 0 || j === nu, y = lerp(0.14, low - 0.045 * Math.sin(a) + 0.014 * Math.cos(j * PI), i / nv) / HH, q = Math.sqrt(1 - y * y), p = headFn([Math.cos(a) * q, y, Math.sin(a) * q]), k = end ? 0.985 : 1.055; pos.push(p[0] * k, p[1], p[2] * k); }
          for (let i = 0; i < nv; i++) for (let j = 0; j < nu; j++) { const a = i * (nu + 1) + j, b = a + nu + 1; idx.push(a, a + 1, b + 1, a, b + 1, b); }
          const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setIndex(idx); g.computeVertexNormals(); add(g, (x, y) => { const k = 0.86 + 0.14 * Math.sin(Math.abs(x) * 90 + y * 20), c = MK.rgb(hair); return [c[0] * k, c[1] * k, c[2] * k]; }, { r: 0.6 });
        }
        // the nightcap: a soft rolled brim, a long cone that flops over to one side, and a pompom
        const brim = new THREE.TorusGeometry(0.268, 0.052, hi ? 10 : 6, hi ? 28 : 16); brim.deleteAttribute('uv'); add(MK.at(brim, 0, 0.135, 0.012, PI / 2 + 0.2, 0, 0, 1, 1, 1.12), (x, y, z) => { const a = Math.atan2(z, x), k = 0.86 + 0.14 * Math.abs(Math.sin(a * 14)); const c = MK.mix(T.col, CREAM, 0.68); return [c[0] * k, c[1] * k, c[2] * k]; });
        const L = lean, sub = lite ? 1 : hi ? 3 : 2, path = [[0, 0.12, 0.01], [0, 0.24, 0.03], [L * 0.02, 0.35, 0.06], [L * 0.07, 0.43, 0.1], [L * 0.16, 0.465, 0.15], [L * 0.25, 0.42, 0.19], [L * 0.3, 0.33, 0.21]];
        const cone = P(MK.tube(path, [0.278, 0.25, 0.19, 0.135, 0.095, 0.065, 0.045], hi ? 18 : 10, { sub }), T.dark), cc = cone.attributes.color.array, c0 = MK.mix(T.dark, T.col, 0.25), c1 = MK.mix(T.col, CREAM, 0.22);
        const sg = Math.round((cc.length / 3 - 2) / ((path.length - 1) * sub + 1)); for (let i = 0; i < cc.length / 3; i++) cc.set(Math.floor(Math.floor(i / sg) / sub) % 2 ? c1 : c0, i * 3);   // knitted in rings
        G.push(cone);
        add(MK.blob(hi ? 14 : 8, hi ? 10 : 6, (d) => { const k = 0.074 * (1 + 0.1 * Math.sin(d[0] * 19) * Math.sin(d[1] * 17 + 1) * Math.sin(d[2] * 18 + 2)); return [L * 0.312 + d[0] * k, 0.275 + d[1] * k, 0.215 + d[2] * k]; }), '#ffdf94', { r: 0.95 });
        const g = join(G); MK.shade(g, [[0, 0.16, 0, 0.13], [0, -0.42, 0, 0.16]], 0.7); return g;
      });
    }
    // a sleeve from the shoulder straight down, ARM long; pose() turns and stretches it to reach the hand
    const ARM = 0.33, SH = [0.225, 0.235, 0];   // the shoulder, from the middle of the body
    const armGeo = (t) => once('arm' + t, () => {
      const R = [{ y: 0.05, w: 0.07 }, { y: 0.0, w: 0.108 }, { y: -0.1, w: 0.104 }, { y: -0.22, w: 0.096 }, { y: -ARM + 0.05, w: 0.09 }].map((r) => Object.assign(r, { f: r.w }));
      const c = worn(R, { seg: hi ? 14 : 8, cap: ['round', 'none'] }, 0.66, 0.34, 0.25, 0.5), band = [{ y: -ARM + 0.065, w: 0.095 }, { y: -ARM + 0.02, w: 0.1 }, { y: -ARM - 0.015, w: 0.088 }].map((r) => Object.assign(r, { f: r.w }));
      return join([c, P(MK.loft(band, { seg: hi ? 14 : 8, cap: ['none', 'flat'] }), CREAM)]);
    });
    const HIP = [0.15, 0.38];
    const legGeo = (t) => once('leg' + t, () => {
      const T = TEAMS[t], G = [], R = [{ y: 0.07, w: 0.13 }, { y: -0.04, w: 0.148 }, { y: -0.15, w: 0.138 }, { y: -0.235, w: 0.128 }].map((r) => Object.assign(r, { f: r.w }));
      G.push(worn(R, { seg: hi ? 14 : 8, cap: 'none' }, 0.8, 0.3, 0.5, 0.16), P(MK.at(new THREE.TorusGeometry(0.118, 0.026, hi ? 8 : 5, hi ? 16 : 10), 0, -0.238, 0, PI / 2), CREAM)); G[1].deleteAttribute('uv');
      // a bunny slipper: sole, puffy top, ears and two dots for eyes
      const y = -HIP[1]; G.push(P(MK.at(MK.blob(hi ? 14 : 8, 8, (d) => [d[0] * 0.118 * (1 + 0.1 * -d[2]), clamp(d[1], -0.75, 1) * 0.095, d[2] * 0.19]), 0, y + 0.09, -0.055), T.col, { r: 0.95 }), P(MK.at(MK.blob(hi ? 16 : 8, 4, (d) => [d[0] * 0.124 * (1 + 0.1 * -d[2]), clamp(d[1], -0.4, 0.4) * 0.05, d[2] * 0.2]), 0, y + 0.02, -0.055), CREAM));
      for (const q of [-1, 1]) { G.push(P(MK.at(ball(0.024, 0.072, 0.017), q * 0.045, y + 0.2, -0.085, 0.5, 0, q * -0.28), T.col, { r: 0.95 }), P(MK.at(ball(0.013, 0.05, 0.009, 8), q * 0.046, y + 0.2, -0.097, 0.5, 0, q * -0.28), '#ffb9b0', { r: 0.9 }), P(MK.at(ball(0.011, 0.014, 0.008, 6), q * 0.04, y + 0.115, -0.226), INK, { r: 0.2 })); }
      G.push(P(MK.at(ball(0.014, 0.01, 0.01, 6), 0, y + 0.092, -0.243), '#ff8f8f', { r: 0.4 }));
      return join(G);
    });
    // a chubby hand closed round whatever it holds: four knuckles in front, the thumb across them
    const mittGeo = (seed, left) => once('mitt' + (seed >>> 0) % 6 + (left ? 'l' : 'r'), () => {
      const skin = SKIN[(seed >>> 0) % 6], G = [P(MK.blob(hi ? 16 : 10, hi ? 11 : 7, (d) => { const k = 1 + (d[2] < -0.2 ? 0.07 * Math.cos(d[1] * 11) * -d[2] : 0); return [d[0] * 0.094 * k, d[1] * 0.1 * k, d[2] * 0.106 * k]; }), (x, y, z) => { const c = MK.rgb(skin), k = z < -0.05 ? 0.94 + 0.06 * Math.cos(y / 0.1 * 11) : 1; return [c[0] * k, c[1] * k, c[2] * k]; }, { r: 0.62 }), P(MK.at(ball(0.034, 0.03, 0.062), (left ? 1 : -1) * 0.072, 0.04, -0.045, 0, (left ? -1 : 1) * 0.5), skin, { r: 0.62 })];
      return join(G);
    });

    // ---------- armour, worn over the pajama top ----------
    const grown = (k, from, to) => TOP.slice(from, to).map((r) => ({ y: r.y, w: r.w + k, f: r.f + k, b: r.b + k }));
    const armorGeo = (tier, t) => once('armor' + tier + (tier === 1 ? t : ''), () => {
      const G = [], T = TEAMS[t], s = hi ? 24 : 14;
      if (tier === 1) {   // a quilted vest, puffed between its seams
        const R = []; for (let i = 0; i <= 12; i++) { const y = -0.2 + i / 12 * 0.44, q = topAt(y), k = 0.034 + 0.022 * Math.abs(Math.sin(i / 12 * PI * 4)); R.push({ y, w: q.w + k, f: q.f + k, b: q.b + k }); }
        G.push(P(MK.loft(R, { seg: s, sub: 1, cap: 'none' }), (x, y, z) => { const c = MK.rgb('#e6bd8c'), k = 0.74 + 0.26 * Math.abs(Math.sin((y + 0.2) / 0.44 * PI * 4)); return [c[0] * k, c[1] * k, c[2] * k]; }), P(MK.band(R, 0, 0.05, 0.01, { seg: s }), '#8a5a3c'), P(MK.band(R, 0.95, 1, 0.01, { seg: s }), '#8a5a3c'));
        for (const y of [0.1, -0.02, -0.14]) G.push(P(stick(MK.at(MK.cube(0.05, 0.02, 0.02, 0.005), 0, 0, 0), 0, y, 0.056), '#7a4a2c'));
      } else {
        const moon = tier === 3, steel = moon ? '#8ff3e3' : '#e4e8f2', deep = moon ? '#37a79f' : '#8f97ad', M = { r: moon ? 0.24 : 0.32, m: X.hi ? 0.3 : 0 }, R = grown(0.044, 1, 5);
        if (moon) { for (let k = 0; k < 5; k++) { const y = -0.2 + k * 0.092, q = topAt(y), q2 = topAt(y + 0.1); G.push(P(MK.loft([{ y, w: q.w + 0.058, f: q.f + 0.058, b: q.b + 0.058 }, { y: y + 0.1, w: q2.w + 0.04, f: q2.f + 0.04, b: q2.b + 0.04 }], { seg: s, sub: 1, cap: 'none' }), (x, yy, z) => MK.mix(steel, deep, 0.15 + 0.6 * Math.abs(Math.sin(Math.atan2(z, x) * 8 + k * PI / 2)) * clamp((y + 0.1 - yy) * 10, 0, 1)), M)); } }   // rows of moonstone scales
        else { G.push(P(MK.loft(R, { seg: s, cap: 'none' }), (x, y, z) => MK.mix(steel, deep, clamp((-0.05 - y) * 2.2, 0, 0.35)), M)); for (const y of [-0.13, -0.05]) { const q = topAt(y), r = [{ y: y - 0.012, w: q.w + 0.046, f: q.f + 0.046, b: q.b + 0.046 }, { y: y + 0.012, w: q.w + 0.046, f: q.f + 0.046, b: q.b + 0.046 }]; G.push(P(MK.band(r, 0, 1, 0.008, { seg: s }), deep, M)); } }
        G.push(P(MK.band(R, 0, 0.09, 0.012, { seg: s }), moon ? '#e8fffb' : '#e9c06a', { r: 0.3, m: X.hi ? 0.35 : 0 }), P(MK.band(R, 0.93, 1, 0.012, { seg: s }), moon ? '#e8fffb' : '#e9c06a', { r: 0.3, m: X.hi ? 0.35 : 0 }));
        for (const q of [-1, 1]) { G.push(P(MK.at(MK.blob(hi ? 14 : 8, 8, (d) => [d[0] * 0.135, Math.max(d[1], -0.15) * 0.1, d[2] * 0.14]), q * 0.262, 0.215, 0, 0, 0, q * -0.5), steel, M), P(MK.at(new THREE.TorusGeometry(0.13, 0.014, 6, hi ? 18 : 10), q * 0.268, 0.2, 0, PI / 2, q * 0.5), moon ? '#e8fffb' : '#e9c06a', { r: 0.3, m: X.hi ? 0.35 : 0 })); G[G.length - 1].deleteAttribute('uv'); for (const z of [-0.09, 0.09]) G.push(P(MK.at(ball(0.014, 0.01, 0.014, 6), q * 0.3, 0.275, z), deep, M)); }
        G.push(P(stick(MK.slab(moon ? ICON.diamond(0.062) : ICON[T.icon](0.05), 0.03, 0.012), 0, 0.06, 0.056), moon ? '#d8fff8' : '#e9c06a', moon ? { r: 0.1, e: 0.35 } : { r: 0.3, m: X.hi ? 0.35 : 0 }));
      }
      return join(G);
    });

    // ---------- a whole sleeper ----------
    const blobGeo = new THREE.CircleGeometry(0.5, 24), blobMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, color: 0x1c1838, map: (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 4, 32, 32, 32); g.addColorStop(0, 'rgba(255,255,255,.62)'); g.addColorStop(0.55, 'rgba(255,255,255,.34)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 64, 64); return new THREE.CanvasTexture(c); })() });
    const hash = (id) => { let h = 2166136261; for (const ch of String(id)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0; };
    const _d = new THREE.Vector3(), _down = new THREE.Vector3(0, -1, 0);
    const parts = (team, seed) => { const b = bodyGeo(team), h = headGeo(team, seed), a = armGeo(team), l = legGeo(team); return [b, h, a, a, mittGeo(seed, true), mittGeo(seed, false), l, l]; };
    const far = lite ? null : window.BBSleepers(Object.assign({}, X, { lite: { cloth, mats } }));
    function avatar(team, id) {
      const seed = hash(id == null ? team : id), mat = mats[team], g = new THREE.Group(), mk = (geo, par) => { const m = new THREE.Mesh(geo, mat); m.receiveShadow = hi; par.add(m); return m; };
      const body = new THREE.Group(); body.position.y = 0.62; g.add(body); mk(bodyGeo(team), body);
      const head = new THREE.Group(); head.position.y = 1.22; g.add(head); mk(headGeo(team, seed), head);
      const arms = [-1, 1].map((s) => { const m = mk(armGeo(team), body); m.position.set(s * SH[0], SH[1], SH[2]); return m; });
      const mitts = [-1, 1].map((s) => { const m = mk(mittGeo(seed, s < 0), g); m.position.set(s * 0.4, 0.66, -0.12); return m; });
      const legs = [-1, 1].map((s) => { const m = mk(legGeo(team), g); m.position.set(s * HIP[0], HIP[1], 0); return m; });
      const hand = new THREE.Group(); mitts[1].add(hand); hand.rotation.x = -1.2; hand.position.set(0, 0, -0.02);
      const blob = new THREE.Mesh(blobGeo, blobMat); blob.rotation.x = -PI / 2; blob.position.y = 0.02; g.add(blob);
      const set = [body.children[0], head.children[0], ...arms, ...mitts, ...legs], FINE = parts(team, seed), COARSE = far.parts(team, seed);
      let worn = 0, plate = null, close = true;
      const u = g.userData = {
        near(on) { if (on === close) return; close = on; const L = on ? FINE : COARSE; set.forEach((m, i) => { m.geometry = L[i]; }); if (plate) plate.geometry = (on ? armorGeo : far.armor)(worn, team); },
        body, head, mitts, hand, blob, held: '', walk: 0,
        legs(l, r) { legs[0].rotation.x = l; legs[1].rotation.x = r; },
        pose() {
          arms.forEach((m, i) => { _d.copy(mitts[i].position); _d.y -= body.position.y; _d.z -= body.position.z; const c = Math.cos(body.rotation.x), s = Math.sin(body.rotation.x), y = _d.y * c + _d.z * s, z = _d.z * c - _d.y * s; _d.set(_d.x - m.position.x, y - m.position.y, z - m.position.z); const l = _d.length() || 1; m.quaternion.setFromUnitVectors(_down, _d.multiplyScalar(1 / l)); m.scale.y = Math.max(0.5, (l - 0.045) / ARM); });
          const k = clamp((body.position.y - 0.24) / HIP[1], 0.5, 1.15); legs.forEach((m) => { m.scale.y = k; m.position.y = HIP[1] * k; });
        },
        armor(n) { if (n === worn) return; worn = n; if (plate) { body.remove(plate); plate = null; } if (n) { plate = mk((close ? armorGeo : far.armor)(n, team), body); if (u.flashOn && u.flashMat) { plate.userData.em = plate.material; plate.material = u.flashMat; } } }
      };
      u.pose(); return g;
    }
    // the hand you see yourself: the same fist at the end of a pajama sleeve that runs out of the picture
    const fist = (team, id) => once('fist' + team + ',' + hash(id) % 6, () => {
      const f = mittGeo(hash(id), false).clone(); MK.at(f, 0, 0, 0, 0, 0, 0, 0.74);
      const R = [{ y: -0.02, w: 0.07 }, { y: 0.14, w: 0.085 }, { y: 0.4, w: 0.1 }].map((r) => Object.assign(r, { f: r.w })), B = [{ y: -0.045, w: 0.066 }, { y: -0.02, w: 0.08 }, { y: 0.02, w: 0.08 }, { y: 0.045, w: 0.07 }].map((r) => Object.assign(r, { f: r.w }));
      const s = [worn(R, { seg: hi ? 18 : 10, cap: ['none', 'flat'] }, 0.55, 0.42, 0.25, 0.4), P(MK.loft(B, { seg: hi ? 18 : 10, cap: 'flat' }), CREAM)];
      for (const g of s) MK.at(g, 0.035, -0.05, 0.085, PI / 2 + 0.55, 0, -0.42);
      return join([f, ...s]);
    });
    return { avatar, parts, fist, armor: armorGeo, mats, cloth, iconShape: (n, r) => ICON[n](r), hash, SKIN };
  };
})();
