/*
 * The pixel kit of Bed Battles: everything that isn't a world block (players, beds, stalls, items, plants) is made of plain
 * boxes and cut-out pictures wearing 16-pixels-a-block pixel art, so it all matches the blocks. Drawing only.
 *   const PK = BBPix({ THREE, MK })
 *   PK.box(w, h, d, x, y, z, paint, o) -> a box, sizes and places in pixels (16 to a block): x, z its middle, y its bottom.
 *        paint: a colour, or (face, u, v, w, h) -> '#hex' or [r, g, b] (null: see-through, only with PK.cut), looked at from outside with
 *        u to the right and v down; face: 'f' front (-z), 'k' back, 'l' (-x), 'r' (+x), 't' top, 'b' bottom.
 *        o.grow: drawn this many pixels bigger all round, with the same picture; o.key: a name, so equal pictures are painted once
 *   PK.cross(rows, pal, size) -> two crossed upright pictures (plants), standing on y = 0
 *   PK.slab(rows, pal, px, thick) -> a picture cut out of card, one box per pixel (held items); origin: left bottom corner
 *   PK.svg(rows, pal) -> the same picture for the HUD
 *   PK.join(list) -> one geometry; PK.mat / PK.cut / PK.glow -> the materials (PK.hurt: tinted red)
 * All pictures share one texture and nearly everything shares PK.mat, so whole islands of furniture are one draw call.
 */
// what the Locker (locker.js) hangs its drawings on; it stays empty for everyone who hasn't got one. Everything asks it first and draws the plain thing if there is no answer
window.BedLooks = {};
(function () {
  'use strict';
  window.BBPix = function (X) {
    const { THREE, MK } = X, W = 512, H = 2048, PX = 1 / 16;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const cx = cv.getContext('2d');
    const tex = new THREE.CanvasTexture(cv); tex.magFilter = THREE.NearestFilter; tex.minFilter = THREE.LinearFilter; tex.generateMipmaps = false;
    const rgb = MK.rgb;
    // ---------- the shared picture ----------
    let sx = 0, sy = 0, sh = 0; const known = new Map();
    // room for a w x h picture with a one-pixel border (its own edge again, so neighbours never bleed in)
    function place(w, h) { if (sx + w + 2 > W) { sx = 0; sy += sh; sh = 0; } if (sy + h + 2 > H) { sx = 0; sy = 8; sh = 0; } const r = { x: sx + 1, y: sy + 1, w, h }; sx += w + 2; sh = Math.max(sh, h + 2); return r; }
    function pic(w, h, fn, key) {
      if (key && known.has(key)) return known.get(key);
      const r = place(w, h), im = cx.createImageData(w + 2, h + 2), D = im.data, px = [];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const c = fn(x, y); px.push(c ? rgb(c) : null); }
      for (let y = 0; y < h + 2; y++) for (let x = 0; x < w + 2; x++) {
        const c = px[Math.min(h - 1, Math.max(0, y - 1)) * w + Math.min(w - 1, Math.max(0, x - 1))], o = (y * (w + 2) + x) * 4;
        if (c) { D[o] = c[0] * 255; D[o + 1] = c[1] * 255; D[o + 2] = c[2] * 255; D[o + 3] = 255; }
      }
      cx.putImageData(im, r.x - 1, r.y - 1); tex.needsUpdate = true; if (key) known.set(key, r); return r;
    }
    const white = pic(2, 2, () => '#ffffff', 'white'), WU = (white.x + 1) / W, WV = 1 - (white.y + 1) / H;

    // ---------- shapes ----------
    const geo = (p, n, u, c, ix) => { const g = new THREE.BufferGeometry(), A = (k, a, m) => g.setAttribute(k, new THREE.Float32BufferAttribute(a, m)); A('position', p, 3); A('normal', n, 3); A('uv', u, 2); A('color', c, 3); g.setIndex(ix); return g; };
    // each face: its outward normal, where u and v run, as seen from outside
    const FACE = { r: [[1, 0, 0], [0, 0, -1]], l: [[-1, 0, 0], [0, 0, 1]], k: [[0, 0, 1], [1, 0, 0]], f: [[0, 0, -1], [-1, 0, 0]], t: [[0, 1, 0], [-1, 0, 0]], b: [[0, -1, 0], [-1, 0, 0]] };
    function box(w, h, d, x, y, z, paint, o) {
      o = o || {}; const P = [], N = [], U = [], C = [], I = [], g = o.grow || 0, size = [w, h, d], mid = [x, y + h / 2, z], flat = typeof paint === 'string' ? rgb(paint) : null, gl = o.glow || 1;
      for (const f of o.faces || 'frkltb') {
        const [n, u] = FACE[f], v = f === 't' ? [0, 0, -1] : f === 'b' ? [0, 0, 1] : [0, -1, 0];   // a top is seen with its front at the bottom of the picture
        const a = n.findIndex((q) => q), i = u.findIndex((q) => q), j = v.findIndex((q) => q), pw = Math.max(1, Math.round(size[i])), ph = Math.max(1, Math.round(size[j])), b = P.length / 3;
        const r = flat ? null : pic(pw, ph, (s, t) => paint(f, s, t, pw, ph), o.key ? o.key + f + pw + 'x' + ph : null);
        for (const [s, t] of [[0, 0], [0, 1], [1, 1], [1, 0]]) {
          const p = [0, 0, 0]; p[a] = mid[a] + n[a] * (size[a] / 2 + g); p[i] = mid[i] + u[i] * (s - 0.5) * (size[i] + g * 2); p[j] = mid[j] + v[j] * (t - 0.5) * (size[j] + g * 2);
          P.push(p[0] * PX, p[1] * PX, p[2] * PX); N.push(n[0], n[1], n[2]); C.push(...(flat ? flat.map((q) => q * gl) : [gl, gl, gl]));
          if (flat) U.push(WU, WV); else U.push((r.x + s * r.w) / W, 1 - (r.y + t * r.h) / H);
        }
        I.push(b, b + 1, b + 2, b, b + 2, b + 3);
      }
      return geo(P, N, U, C, I);
    }
    const on = (rows, x, y) => y >= 0 && y < rows.length && x >= 0 && x < rows[y].length && rows[y][x] !== '.' && rows[y][x] !== ' ';
    function cross(rows, pal, s, key) {
      const w = rows[0].length, h = rows.length, r = pic(w, h, (x, y) => on(rows, x, y) ? pal[rows[y][x]] : null, key), P = [], N = [], U = [], C = [], I = [], a = w / 2 * PX * s * 0.7071, t = h * PX * s;
      for (const q of [1, -1]) { const b = P.length / 3; for (const [u, v] of [[0, 0], [0, 1], [1, 1], [1, 0]]) { const e = (u * 2 - 1) * a; P.push(e, (1 - v) * t, e * q); N.push(0, 1, 0); U.push((r.x + u * r.w) / W, 1 - (r.y + v * r.h) / H); C.push(1, 1, 1); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); }
      return geo(P, N, U, C, I);
    }
    // a picture cut out of card. Runs of one colour are one face; the sides are a little darker, like the edge of a block item
    function slab(rows, pal, s, th) {
      const P = [], N = [], U = [], C = [], I = [], hh = rows.length, z = th / 2, thick = typeof th === 'function' ? th : null;
      const q = (pts, n, c, k) => { const b = P.length / 3; for (const p of pts) { P.push(p[0], p[1], p[2]); N.push(n[0], n[1], n[2]); U.push(WU, WV); C.push(c[0] * k, c[1] * k, c[2] * k); } I.push(b, b + 1, b + 2, b, b + 2, b + 3); };
      const T = (x, y) => on(rows, x, y) ? (thick ? thick(x, y) / 2 : z) : 0;
      for (let y = 0; y < hh; y++) for (let x = 0; x < rows[y].length; x++) {
        const t = T(x, y); if (!t) continue; const c = rgb(pal[rows[y][x]]), y1 = (hh - y) * s, y0 = y1 - s;
        if (!(on(rows, x - 1, y) && rows[y][x - 1] === rows[y][x] && T(x - 1, y) === t)) { let e = x + 1; while (on(rows, e, y) && rows[y][e] === rows[y][x] && T(e, y) === t) e++; const a = x * s, b = e * s; q([[a, y0, t], [b, y0, t], [b, y1, t], [a, y1, t]], [0, 0, 1], c, 1); q([[b, y0, -t], [a, y0, -t], [a, y1, -t], [b, y1, -t]], [0, 0, -1], c, 1); }
        const a = x * s, b = a + s;
        for (const [dx, dy, pts, n] of [[-1, 0, (p, r) => [[a, y0, p], [a, y0, r], [a, y1, r], [a, y1, p]], [-1, 0, 0]], [1, 0, (p, r) => [[b, y0, r], [b, y0, p], [b, y1, p], [b, y1, r]], [1, 0, 0]], [0, -1, (p, r) => [[a, y1, r], [b, y1, r], [b, y1, p], [a, y1, p]], [0, 1, 0]], [0, 1, (p, r) => [[a, y0, p], [b, y0, p], [b, y0, r], [a, y0, r]], [0, -1, 0]]]) {
          const m = T(x + dx, y + dy); if (m >= t) continue;
          if (m) { q(pts(m, t), n, c, 0.8); q(pts(-t, -m), n, c, 0.8); } else q(pts(-t, t), n, c, 0.8);
        }
      }
      return geo(P, N, U, C, I);
    }
    function svg(rows, pal) {
      let r = ''; for (let y = 0; y < rows.length; y++) for (let x = 0; x < rows[y].length;) { if (!on(rows, x, y)) { x++; continue; } const k = rows[y][x]; let e = x + 1; while (on(rows, e, y) && rows[y][e] === k) e++; r += `<rect x="${x}" y="${y}" width="${e - x}" height="1" fill="${pal[k]}"/>`; x = e; }
      return `<svg viewBox="0 0 ${rows[0].length} ${rows.length}" shape-rendering="crispEdges">${r}</svg>`;
    }
    // several geometries in one. Every one has position, normal, uv and color; bones (one number per piece) makes it bend
    function join(list, bones) {
      let n = 0, m = 0; for (const g of list) { n += g.attributes.position.count; m += g.index.count; }
      const out = new THREE.BufferGeometry(), ix = new Uint16Array(m);
      for (const [k, s] of [['position', 3], ['normal', 3], ['uv', 2], ['color', 3]]) { const a = new Float32Array(n * s); let o = 0; for (const g of list) { a.set(g.attributes[k].array, o); o += g.attributes[k].array.length; } out.setAttribute(k, new THREE.BufferAttribute(a, s)); }
      let v = 0, i = 0; for (const g of list) { const a = g.index.array; for (let k = 0; k < a.length; k++) ix[i++] = a[k] + v; v += g.attributes.position.count; } out.setIndex(new THREE.BufferAttribute(ix, 1));
      if (bones) { const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4); let o = 0; list.forEach((g, k) => { for (let j = 0; j < g.attributes.position.count; j++, o++) { si[o * 4] = bones[k]; sw[o * 4] = 1; } }); out.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
      out.computeBoundingSphere(); return out;
    }
    const lam = (o) => new THREE.MeshLambertMaterial(Object.assign({ map: tex, vertexColors: true }, o));
    const hash = (x, y, z) => { const v = Math.sin(x * 12.9898 + y * 78.233 + (z || 0) * 37.719) * 43758.5453; return v - Math.floor(v); };
    // a colour made a little lighter or darker, pixel by pixel, in three steps, so nothing is flat paint
    const speck = (c, x, y, k, z) => { const h = hash(x, y, z), a = k == null ? 0.05 : k; return h < 0.24 ? MK.mix(c, '#2a1c3a', a * 1.5) : h > 0.8 ? MK.mix(c, '#fff8e8', a * 1.7) : c; };
    return { PX, box, cross, slab, svg, join, pic, tex, speck, hash, mat: lam(), cut: lam({ alphaTest: 0.5, side: THREE.DoubleSide }), hurt: lam({ color: '#ff9088', emissive: '#4a0a0a' }), glow: new THREE.MeshBasicMaterial({ map: tex, vertexColors: true }) };
  };
})();
