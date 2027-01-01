/*
 * Slide Squad: how the cars look. Bodies and wheels come from ../carkit.js; this file adds the drift-day parts (splitter,
 * side skirts, wings), the paint schemes, stance, and the pieces that move: wheels, brake lights, the lean of the body.
 */
(function () {
  'use strict';
  const T = window.THREE, MK = window.MK, DR = window.DR, PI = Math.PI;
  const PAINTS = ['#e8572a', '#c8102e', '#7d2434', '#ef6aa0', '#5a3fb0', '#1f2a44', '#2b6fd6', '#62b6e8', '#12b5a6', '#2f8f5b', '#9ccc3c', '#f2c230', '#c98b4a', '#e9ecef', '#8b929b', '#1b1d22'];
  // The last number is the price. Looks are slow to earn (owner decision, January 2027): cars and parts keep theirs.
  const SMOKES = [['#f4f4f4', 'White', 0], ['#3a3d44', 'Charcoal', 20000], ['#ff9a6b', 'Peach', 30000], ['#8fd0ff', 'Sky', 30000], ['#ffb3d6', 'Pink', 40000], ['#b6f09a', 'Lime', 40000], ['#c3a6ff', 'Violet', 55000], ['#ff5a4a', 'Red', 65000], ['#ffd84a', 'Gold', 90000], ['party', 'Confetti', 150000]];
  const RIMS = [['steel', 'Steelies', 0], ['multi', 'Tens', 17500], ['five', 'Fives', 22500], ['turbine', 'Turbines', 35000], ['dish', 'Deep dish', 45000], ['wire', 'Wires', 55000], ['aero', 'Aero discs', 65000]];
  const RIMC = ['#c9d0d8', '#f4f4f2', '#22252b', '#c9a227', '#b8743a', '#d63b2f', '#2b6fd6', '#e85fa8'];
  const STYLES = [['plain', 'Plain', 0], ['twin', 'Twin stripes', 15000], ['side', 'Side flash', 15000], ['two', 'Two-tone', 30000], ['slash', 'Slashes', 45000]];
  const KITS = [['stock', 'Factory', 0], ['street', 'Street', 40000], ['duck', 'Ducktail', 75000], ['wing', 'Big wing', 125000]];
  // the look of a car: every field has a safe value, whatever a save or another player sends
  const pick = (v, n) => { v = Math.floor(+v); return v >= 0 && v < n ? v : 0; };
  const cleanLook = (id, l) => { l = l || {}; const c = DR.carOf(id), hex = (v, d) => /^#[0-9a-f]{6}$/i.test(v || '') ? v : d; return { paint: hex(l.paint, c.paint), two: hex(l.two, '#f4f4f2'), style: pick(l.style, STYLES.length), rim: pick(l.rim, RIMS.length), rimc: hex(l.rimc, '#c9d0d8'), smoke: pick(l.smoke, SMOKES.length), kit: pick(l.kit, KITS.length), low: DR.clamp(+l.low || 0, 0, 1), camber: DR.clamp(l.camber == null ? 0.4 : +l.camber || 0, 0, 1) }; };

  // lite: a race rival drawn at detail 0. The same shape and colours with square-edged small parts and a coarser number patch
  const plain = (w, h, d) => new T.BoxGeometry(w, h, d).deleteAttribute('uv');
  function bodyKit(L, id, lite) {
    return (put, B) => {
      const { zF, zR, hw, over, topC, TR, PM, dark, secn } = B, box = (w, h, d, r) => lite ? plain(w, h, d) : MK.box(w, h, d, r || 0.01), k = L.kit;
      details(put, B, L, DR.carOf(id), lite);
      if (k > 0) {
        const f = secn(zF - 0.12), r = secn(zR + 0.12), zz = [zF - 0.10, zF + 0.05];
        put(MK.at(MK.slab([[-hw * 0.93, -0.28], [hw * 0.93, -0.28], [hw * 0.86, 0.02], [hw * 0.4, 0.13], [-hw * 0.4, 0.13], [-hw * 0.86, 0.02]], 0.03, 0.006), 0, f.b - 0.01, zz[0] + 0.02, PI / 2), '#121418', TR);
        for (const s of [1, -1]) { put(MK.at(box(0.05, 0.07, 1.65, 0.015), s * (hw - 0.02), f.b + 0.04, 0.02), '#121418', TR); put(MK.at(box(0.012, 0.11, 0.26), s * hw * 0.86, f.b + 0.05, zF - 0.14, 0, s * 0.12), '#121418', TR); }
        for (let i = -2; i <= 2; i++) put(MK.at(box(0.02, 0.10, 0.30), i * hw * 0.26, r.b + 0.02, zR + 0.10), '#121418', TR);
      }
      if (DR.carOf(id).id === 'juniper') { // the roof is off, so somebody has to be driving: helmet, shoulders, arms to the wheel
        const fl = topC(0) - 0.42, x = 0.38, put2 = (g, c, m) => put(g, c, m);
        put2(MK.at(box(0.42, 0.46, 0.25, 0.09), x, fl + 0.42, -0.24, -0.14), '#2b3350', { r: 0.85 }); put2(MK.at(MK.ball(0.145, 0.16, 0.165, 14), x, fl + 0.83, -0.22), L.two, { r: 0.3 }); put2(MK.at(MK.ball(0.125, 0.065, 0.09, 12), x, fl + 0.835, -0.115), '#14161c', { r: 0.12 });
        for (const q of [1, -1]) put2(MK.tube([[x + q * 0.21, fl + 0.56, -0.22], [x + q * 0.24, fl + 0.40, 0.02], [x + q * 0.13, fl + 0.46, 0.24]], 0.05, 6), '#2b3350', { r: 0.85 });
      }
      if (k === 2) { const p = []; for (let i = 0; i <= 10; i++) { const x = DR.lerp(-0.86, 0.86, i / 10) * hw, q = over(zR + 0.16, x, 0.02); p.push([q[0], q[1] + 0.05, q[2] - 0.05]); } put(MK.tube(p, 0.055, 6, { straight: true }), L.paint, PM); }
      if (k === 3) { // a tall wing on two swan stands
        const y = topC(zR + 0.4) + 0.36, z = zR + 0.10; put(MK.at(MK.loft([{ x: -hw * 0.98, w: 0.20, f: 0.022, b: 0.014 }, { x: hw * 0.98, w: 0.20, f: 0.022, b: 0.014 }], { axis: 'x', seg: 12, sub: 4, cap: 'flat' }), 0, y, z, -0.18), '#16181d', { r: 0.35, m: 0.2 });
        for (const s of [1, -1]) { put(MK.at(MK.slab([[-0.24, -0.12], [0.24, -0.12], [0.22, 0.10], [-0.16, 0.12]], 0.018, 0.004), s * hw * 0.98, y, z, 0, -PI / 2), L.two, PM); put(MK.at(MK.slab([[0.02, 0], [0.18, 0], [0.08, y - topC(zR + 0.35) + 0.02], [0.0, y - topC(zR + 0.35) + 0.02]], 0.022, 0.004), s * hw * 0.5, topC(zR + 0.35) - 0.03, z + 0.12, 0, -PI / 2), '#16181d', TR); }
      }
      if (L.style === 4) for (const s of [1, -1]) for (let i = 0; i < 4; i++) { // slanted cuts of the second colour along the doors
        const A = [], C = [], w = 0.15 - i * 0.025; for (let q = 0; q <= 5; q++) { const u = 0.16 + q / 5 * 0.72, z = -0.75 + i * 0.30 + q * 0.09; A.push(B.side(z, u, s, 0.005)); C.push(B.side(z + w, u, s, 0.005)); } put(MK.sheet([A, C], () => 'l', s > 0).l, L.two, PM);
      }
    };
  }
  // the small things that make a car look made: panel gaps, vents, a dark tail panel, marker lamps, a sun strip and a number
  const NUM = { 0: 'abcdef', 1: 'bc', 2: 'abged', 3: 'abgcd', 4: 'fgbc', 5: 'afgcd', 6: 'afgedc', 7: 'abc', 8: 'abcdefg', 9: 'abcdfg' };
  function details(put, B, L, c, lite) {
    const bx = lite ? plain : MK.box;
    const { zF, zR, hw, over, side, topC, secn, beltAt, TR, PM } = B, S = MK.CARS[c.kind], z = S.cab.z, GAP = '#17181c', low = !S.bed && c.kind !== 'van', no = 11 + DR.CARS.indexOf(c) * 9;
    const up = (g, s) => { // turn a sheet to face up (or, given a side, outwards)
      const N = g.attributes.normal.array; let m = 0; for (let i = 0; i < N.length; i += 3) m += s ? N[i] * s : N[i + 1] + N[i + 2] * 0.2; if (m < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } for (let i = 0; i < N.length; i++) N[i] = -N[i]; } return g;
    }, flat = (A, C, col, m) => put(up(MK.sheet([A, C], () => 'l', true).l), col, m || { r: 0.8 });
    const gap = (P, dx, dz) => flat(P.map(([a, b]) => over(a - dz, b - dx, 0.005)), P.map(([a, b]) => over(a + dz, b + dx, 0.005)), GAP);
    const run = (z0, z1, x0, x1, n) => { const P = []; for (let i = 0; i <= n; i++) P.push([DR.lerp(z0, z1, i / n), DR.lerp(x0, x1, i / n)]); return P; };
    const nose = zF - 0.24, foot = z[0] + 0.10, bon = nose - foot > 0.4;
    if (bon) { // bonnet: a gap down each side and across the front, and a pair of vents
      for (const s of [1, -1]) { const A = [], C = []; for (const [a, b] of run(foot, nose, s * hw * 0.74, s * hw * 0.62, 12)) { A.push(over(a, b - 0.008, 0.005)); C.push(over(a, b + 0.008, 0.005)); } flat(A, C, GAP); }
      gap(run(nose, nose, -hw * 0.62, hw * 0.62, 10), 0, 0.008);
      if (c.kind !== 'muscle' && c.kind !== 'classic') for (const s of [1, -1]) for (let i = 0; i < 3; i++) { const q = DR.lerp(foot, nose, 0.36 + i * 0.10), A = [], C = []; for (let j = 0; j <= 4; j++) { const x = s * hw * DR.lerp(0.20, 0.46, j / 4); A.push(over(q, x, 0.006)); C.push(over(q + 0.034, x, 0.006)); } flat(A, C, GAP); }
    }
    if (low && z[3] - zR > 0.3) for (const s of [1, -1]) { const A = [], C = []; for (const [a, b] of run(z[3] - 0.08, zR + 0.10, s * hw * 0.70, s * hw * 0.72, 8)) { A.push(over(a, b - 0.008, 0.005)); C.push(over(a, b + 0.008, 0.005)); } flat(A, C, GAP); }
    const r = secn(zR), rh = r.ed - r.b, f = secn(zF), fh = f.ed - f.b, at = (g, x, y, q) => MK.at(g, x, y, q);
    if (S.rear === 'wide') put(at(bx(r.w * 1.80, rh * 0.25, 0.04, 0.012), 0, r.b + rh * 0.71, zR + 0.012), '#15171c', TR);
    for (const s of [1, -1]) { // indicators at the corners, reflectors low on the tail
      const a = side(zF - 0.20, 0.58, s, 0.004), b = side(zR + 0.20, 0.52, s, 0.004); put(at(bx(0.022, 0.045, 0.13, 0.008), ...a), '#ff9d2e', { r: 0.3, e: 0.25 }); put(at(bx(0.022, 0.045, 0.13, 0.008), ...b), '#d8222a', { r: 0.3, e: 0.2 });
      if (low) put(at(bx(0.13, 0.055, 0.05, 0.012), s * f.w * 0.72, f.b + fh * 0.22, zF - 0.03), '#fff3d2', { r: 0.2, e: 0.35 });
    }
    if (low && c.kind !== 'convertible') { // a sun strip across the top of the windscreen
      const y1 = S.H - 0.045, y0 = beltAt(z[0]), wx = hw * S.cab.w[1], bx = hw * S.cab.w[0], pt = (u, x) => { const w = DR.lerp(wx, bx, u) * 0.90; return [x * w, DR.lerp(y1, y0, u) + 0.020, DR.lerp(z[1], z[0], u) + 0.030 - 0.05 * x * x]; }, A = [], C = []; for (let i = 0; i <= 8; i++) { const x = i / 4 - 1; A.push(pt(0.03, x)); C.push(pt(0.20, x)); } flat(A, C, L.two, PM); }
    if (L.style !== 2 && L.style !== 4) for (const s of [1, -1]) { // the number on a round patch on each door
      const zc = (S.doors[0] + S.doors[1]) / 2 + 0.02, h = r.ed - r.b, sec = secn(zc), H = sec.ed - sec.b, q0 = 0.56, R = 0.185, P = (dz, dy, off) => side(zc + dz, q0 + dy / H, s, off), rows = [], nj = lite ? 3 : 8, ni = lite ? 8 : 16;
      for (let j = 0; j <= nj; j++) { const row = []; for (let i = 0; i <= ni; i++) { const a = i / ni * PI; row.push(P(Math.cos(a) * R, Math.sin(a) * R * (j * 2 / nj - 1), 0.006)); } rows.push(row); } put(up(MK.sheet(rows, () => 'l', true).l, s), '#f4f1ea', { r: 0.6 });
      String(no).split('').forEach((d, i) => { const o = (i - 0.5) * 0.145, w = 0.045, u = 0.085, t = 0.013, seg = { a: [-w, u, w, u], b: [w, u, w, 0], c: [w, 0, w, -u], d: [-w, -u, w, -u], e: [-w, 0, -w, -u], f: [-w, u, -w, 0], g: [-w, 0, w, 0] };
        for (const k of NUM[d]) { const [x0, y0, x1, y1] = seg[k], hz = y0 === y1, m = -s, a = (x, y) => P(m * (o + x + y * 0.22), y, 0.012); put(up(MK.sheet(hz ? [[a(x0 - t, y0 - t), a(x1 + t, y0 - t)], [a(x0 - t, y0 + t), a(x1 + t, y0 + t)]] : [[a(x0 - t, y1 - t), a(x0 + t, y1 - t)], [a(x0 - t, y0 + t), a(x0 + t, y0 + t)]], () => 'l', false).l, s), '#17181c', { r: 0.7 }); } });
    }
  }
  const wheelCache = new Map();
  // side 1 or -1: only the face that shows on that side of a car
  function wheelGeo(L, r, w, d, side) { const k = [L.rim, L.rimc, r.toFixed(2), w.toFixed(2), d, side || 0].join(); let g = wheelCache.get(k); if (!g) { g = MK.wheel({ r, w, rim: RIMS[L.rim][0], c: L.rimc, size: RIMS[L.rim][0] === 'steel' ? 0.66 : 0.74, detail: d, sides: side ? 1 : 2 }); if (side < 0) g.rotateY(PI); const q = g.attributes.surf; if (q) for (let i = 0; i < q.count; i++) if (q.getY(i) > 0.4) { q.setY(i, 0.30); q.setZ(i, Math.max(q.getZ(i), 0.10)); } /* less mirror, more colour: bare metal went black under a dark sky */ wheelCache.set(k, g); } return g; }

  const mats = {};
  const mat = (env) => mats.car || (mats.car = MK.mat({ env: 1 }));
  let blobTex; function blob() { if (blobTex) return blobTex; const c = document.createElement('canvas'); c.width = 64; c.height = 128; const g = c.getContext('2d'); g.filter = 'blur(9px)'; g.fillStyle = 'rgba(0,0,0,.95)'; g.fillRect(15, 17, 34, 94); g.filter = 'none'; if (!g.getImageData(32, 64, 1, 1).data[3]) g.fillRect(15, 17, 34, 94); return (blobTex = new T.CanvasTexture(c)); }

  /* one car on screen. pose it with set(state): { x, y, z, h, pitch, roll, st, slope, w (metres a second at the back wheels), v, brk, lean } */
  class CarView {
    constructor(id, look, detail, rival) {   // rival: one of the other five in a race, made cheaper to draw
      const lite = rival && !detail;
      const c = DR.carOf(id), L = this.look = cleanLook(id, look), st = STYLES[L.style][0], o = { kind: c.kind, paint: L.paint, detail, extra: bodyKit(L, id, lite) };
      if (st === 'twin') o.stripe = { c: L.two, x: [-0.2, 0.2], w: 0.2 }; if (st === 'side') o.flash = { c: L.two, q: [0.34, 0.56] }; if (st === 'two') o.lower = L.two;
      if (L.kit > 1) { o.lip = false; o.wing = 0; }
      const m = this.model = MK.car(o); this.id = id; this.g = new T.Group(); this.body = new T.Group(); this.lift = new T.Group(); this.g.add(this.lift); this.lift.add(this.body);
      this.mBody = new T.Mesh(m.geo, mat()); this.tailMat = mat().clone(); this.tailMat.onBeforeCompile = mat().onBeforeCompile; this.tailMat.customProgramCacheKey = mat().customProgramCacheKey; this.tailMat.emissive.set('#ff1420'); this.tailMat.emissiveIntensity = 0.1; this.mTail = new T.Mesh(m.tail, this.tailMat); this.body.add(this.mBody, this.mTail); this.mBody.castShadow = true;
      this.drop = 0.02 + 0.065 * L.low; this.wheels = m.wheels.map((w) => { const g = new T.Group(), s = new T.Group(), mm = new T.Mesh(wheelGeo(L, w.r, w.w + 0.02, detail, lite ? Math.sign(w.x) : 0), mat()); mm.castShadow = !!detail && !rival; g.position.set(w.x * 1.02, w.y, w.z); s.rotation.z = -Math.sign(w.x) * (w.front ? 0.05 + 0.10 * L.camber : 0.02 + 0.06 * L.camber); g.add(s); s.add(mm); this.lift.add(g); return { g, m: mm, front: w.front, sg: Math.sign(w.x), r: w.r, a: 0, y: w.y, x: w.x, z: w.z }; });
      this.body.position.y = -this.drop; const sp = m.spec; this.len = sp.L; this.wid = sp.W;
      const b = this.blob = new T.Mesh(new T.PlaneGeometry(sp.W * 1.75, sp.L * 1.32).rotateX(-PI / 2), new T.MeshBasicMaterial({ map: blob(), transparent: true, depthWrite: false, opacity: 0.72, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); b.position.y = 0.02; b.renderOrder = 4; this.g.add(b); this.lampZ = sp.L / 2; this.lampY = 0.62;
    }
    set(s, dt) {
      const g = this.g; g.position.set(s.x, s.y, s.z); g.rotation.order = 'YXZ'; g.rotation.y = s.h; g.rotation.x = -Math.atan(s.slope || 0); this.body.rotation.x = -(s.pitch || 0); this.body.rotation.z = (s.roll || 0);
      this.body.position.y = -this.drop + (s.bob || 0);
      for (const w of this.wheels) { const sp = w.front ? s.v : s.w; w.a = (w.a + sp / w.r * dt) % (PI * 2); w.m.rotation.x = w.a; if (w.front) w.g.rotation.y = s.st || 0; }
      const e = s.brk ? 1.7 : s.night ? 0.55 : 0.12; if (this.tailMat.emissiveIntensity !== e) this.tailMat.emissiveIntensity = e;
    }
    dispose() { this.g.parent && this.g.parent.remove(this.g); this.mBody.geometry.dispose(); this.mTail.geometry.dispose(); this.tailMat.dispose(); this.blob.geometry.dispose(); this.blob.material.dispose(); }
  }
  const smokeRGB = (i) => { const c = SMOKES[i] || SMOKES[0]; if (c[0] === 'party') return MK.rgb(['#ff5a4a', '#ffd84a', '#8fd0ff', '#b6f09a', '#c3a6ff', '#ffb3d6'][Math.floor(performance.now() / 180) % 6]); return MK.rgb(c[0]); };
  window.CarLook = { PAINTS, SMOKES, RIMS, RIMC, STYLES, KITS, cleanLook, CarView, smokeRGB, mat };
})();
