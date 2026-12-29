/* Crosswind airports: the four fields. Painted runways, taxiways and aprons, their lights, approach lights and PAPI,
   buildings, parked aircraft, windsocks. All positions come from CW.FIELDS; (u, v) is along the first end's heading from
   the runway's middle and to the right of it. */
(function () {
  'use strict';
  const W = CW.World, A = CW.Airports = {}, V3 = THREE.Vector3, { clamp, smooth } = CW;
  const rnd = CW.rand(2024);
  const yOf = (f, u, v) => { const p = f.at(u, v); return CW.padHeight(f, p.x, p.z); };

  // ================================================================ paint
  function canvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
  function speckle(g, w, h, n, cols, size) { for (let i = 0; i < n; i++) { g.fillStyle = cols[rnd() * cols.length | 0]; g.fillRect(rnd() * w, rnd() * h, size * (0.5 + rnd()), size * (0.5 + rnd())); } }
  // the paved surface's grain, patched in the shader from the ground's own metres so it holds up from 2 m
  // grain: [cells per metre of the finest grain, strength of the two finer grains]
  function surfaceMat(tex, o, grain) {
    const m = new THREE.MeshStandardMaterial(Object.assign({ map: tex, roughness: 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }, o || {}));
    m.envMapIntensity = 0.7;
    m.onBeforeCompile = function (sh) {
      THREE.Material.prototype.onBeforeCompile.call(this, sh); sh.uniforms.uWet = W.U.uWet; sh.uniforms.uGrain = { value: new THREE.Vector2(...(grain || [9, 1])) };
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGp;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvGp = position.xz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
          varying vec2 vGp; uniform float uWet; uniform vec2 uGrain;
          float gh(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
          float gn(vec2 p){ vec2 i = floor(p), f = fract(p), u = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1, 0)), u.x), mix(gh(i + vec2(0, 1)), gh(i + 1.0), u.x), u.y); }`)
        .replace('#include <map_fragment>', `#include <map_fragment>
          { float fw = length(fwidth(vGp));
            float grain = (gn(vGp * uGrain.x) - 0.5) * clamp(1.0 - fw * uGrain.x * 0.78, 0.0, 1.0) * 0.4 + (gn(vGp * 1.7) - 0.5) * clamp(1.3 - fw, 0.0, 1.0) * 0.18 * uGrain.y + (gn(vGp / 7.0) - 0.5) * 0.16 + (gn(vGp / 41.0) - 0.5) * 0.14;
            diffuseColor.rgb *= (1.0 + grain) * (1.0 - 0.4 * uWet); }`)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = mix(roughness, 0.28 + 0.5 * smoothstep(0.35, 0.65, gn(vGp / 5.0)), uWet);');
    };
    m.customProgramCacheKey = () => 'cw-paved' + (m.alphaTest || 0);
    return m;
  }
  // a strip along u laid on the ground, `up` above it, cut every 20 m so it follows a slope. uv: (0..1 along, 0..1 across)
  function strip(f, u0, u1, v0, v1, up, mat, along, across) {
    const n = Math.max(1, Math.ceil((u1 - u0) / 20)), pos = [], uv = [], nor = [], idx = [], p = {};
    for (let i = 0; i <= n; i++) {
      const u = u0 + (u1 - u0) * i / n;
      for (let k = 0; k < 2; k++) { const v = k ? v1 : v0; f.at(u, v, p); pos.push(p.x, CW.padHeight(f, p.x, p.z) + up, p.z); nor.push(0, 1, 0); uv.push(along ? (u - u0) / along : i / n, (1 - k) * (across || 1)); }
      if (i < n) { const a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    lay(mat, pos, nor, uv, idx);
  }
  // pieces that share a material are one mesh, and one draw
  const laid = new Map();
  function lay(mat, pos, nor, uv, idx) {
    let l = laid.get(mat); if (!l) laid.set(mat, l = { pos: [], nor: [], uv: [], idx: [] });
    const o = l.pos.length / 3; for (const v of pos) l.pos.push(v); for (const v of nor) l.nor.push(v); for (const v of uv) l.uv.push(v); for (const v of idx) l.idx.push(o + v);
  }
  function relay(name) {
    let n = 0;
    for (const [mat, l] of laid) {
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(l.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(l.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(l.uv, 2)); g.setIndex(l.idx);
      mat.side = THREE.DoubleSide;
      const m = new THREE.Mesh(g, mat); m.name = 'paved ' + name + ' ' + n++; m.receiveShadow = true; W.scene.add(m);
    }
    laid.clear();
  }
  function tex(c, repeat) { const t = CW.tex(c); t.anisotropy = Math.min(16, W.renderer.capabilities.getMaxAnisotropy()); if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; }

  const DIM = { merrin: { stripes: 6, num: true, centre: 0.9, aim: [311, 45.7, 9.1, 11], tdz: true, edge: 0.9, cw: 4096, ch: 192, n: 2 }, alder: { stripes: 3, num: true, centre: 0.45, aim: [200, 30.5, 4.6, 5.5], cw: 4096, ch: 128, n: 1 }, gannet: { stripes: 2, num: true, centre: 0.3, cw: 2048, ch: 96, n: 1 } };
  function runway(f) {
    const d = DIM[f.id], L = f.len, hw = f.wid / 2, sh = f.id === 'merrin' ? 7 : 1.5;
    for (let part = 0; part < d.n; part++) {
      const u0 = -L / 2 + L * part / d.n, u1 = -L / 2 + L * (part + 1) / d.n, [c, g] = canvas(d.cw, d.ch), sx = d.cw / (u1 - u0), sy = d.ch / f.wid;
      g.setTransform(sx, 0, 0, sy, -u0 * sx, d.ch / 2);
      g.fillStyle = f.id === 'gannet' ? '#63615d' : '#55575a'; g.fillRect(u0, -hw, u1 - u0, f.wid);
      for (let i = 0; i < 90; i++) { g.fillStyle = ['rgba(20,20,22,.14)', 'rgba(120,118,112,.11)', 'rgba(70,72,76,.2)'][rnd() * 3 | 0]; g.fillRect(u0 + rnd() * (u1 - u0), -hw + rnd() * f.wid, 6 + rnd() * 60, 1 + rnd() * f.wid * 0.3); }
      g.fillStyle = 'rgba(16,16,18,.35)'; for (let v = -hw + 7.5; v < hw; v += 7.5) g.fillRect(u0, v, u1 - u0, 0.12);      // laying joints
      if (f.id === 'gannet') { g.strokeStyle = 'rgba(20,18,16,.55)'; g.lineWidth = 0.12; for (let i = 0; i < 80; i++) { let x = u0 + rnd() * (u1 - u0), y = -hw + rnd() * f.wid; g.beginPath(); g.moveTo(x, y); for (let k = 0; k < 6; k++) g.lineTo(x += (rnd() - 0.4) * 4, y += (rnd() - 0.5) * 4); g.stroke(); } }
      const paint = f.id === 'gannet' ? 'rgba(214,212,200,.78)' : '#dcdcd4';
      for (let i = 0; i < 2; i++) {
        // s: metres past this end's threshold; v: right of the landing pilot
        const k = i ? -1 : 1, U = s => k * (s - L / 2), R = (s, v, ls, wv) => { g.fillStyle = paint; g.fillRect(Math.min(U(s), U(s + ls)), Math.min(k * v, k * (v + wv)), ls, wv); };
        for (let n = 0; n < d.stripes; n++) for (const side of [-1, 1]) R(6, side > 0 ? 1.75 + n * 3.5 : -(3.5 + n * 3.5), 45.7, 1.75);
        const small = f.wid < 30;
        g.save(); g.translate(U(f.id === 'gannet' ? 68 : 74), 0); g.rotate(k * Math.PI / 2); g.scale(small ? 0.55 : 0.75, 1); g.fillStyle = paint; g.font = '700 24px B612, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(f.ends[i].id, 0, 0); g.restore();
        if (d.aim) for (const side of [-1, 1]) R(d.aim[0], side > 0 ? d.aim[3] : -d.aim[3] - d.aim[2], d.aim[1], d.aim[2]);
        if (d.tdz) for (const [s, n] of [[152, 3], [457, 2], [610, 2], [762, 1], [914, 1]]) for (const side of [-1, 1]) for (let b = 0; b < n; b++) R(s, side > 0 ? 11 + b * 3.3 : -12.8 - b * 3.3, 22.9, 1.8);
        // rubber where the wheels arrive
        for (let n = 0; n < (f.id === 'merrin' ? 260 : 70); n++) { const s = 60 + Math.pow(rnd(), 1.4) * (f.id === 'merrin' ? 750 : 380), v = (rnd() < 0.5 ? -1 : 1) * (f.wid > 30 ? 3.8 : 1.8) + (rnd() - 0.5) * (f.wid > 30 ? 4 : 2); g.fillStyle = 'rgba(8,8,9,' + (0.06 + rnd() * 0.14) + ')'; g.fillRect(U(s) - 8, v, 8 + rnd() * 30, 0.35 + rnd() * 0.5); }
      }
      if (d.edge) for (const v of [-hw + 0.4, hw - 0.4 - d.edge]) { g.fillStyle = paint; g.fillRect(u0, v, u1 - u0, d.edge); }
      g.fillStyle = paint; for (let s = 100; s < L - 100; s += 60.8) { const a = -L / 2 + s; if (a + 36.5 > u0 && a < u1) g.fillRect(a, -d.centre / 2, Math.min(36.5, L / 2 - 100 - a), d.centre); }
      g.setTransform(1, 0, 0, 1, 0, 0); speckle(g, d.cw, d.ch, d.cw * 3, ['rgba(70,72,74,.35)', 'rgba(20,20,22,.2)', 'rgba(130,128,120,.14)'], 1.3);
      strip(f, u0, u1, -hw, hw, 0.06, surfaceMat(tex(c), { polygonOffsetUnits: -16 }));
    }
    // shoulders and the blast pads beyond the ends
    const [c, g] = canvas(64, 64); g.fillStyle = '#33353a'; g.fillRect(0, 0, 64, 64); speckle(g, 64, 64, 500, ['#3d4044', '#2a2c30'], 1.5);
    const m = surfaceMat(tex(c, true), { polygonOffsetUnits: -6 });
    strip(f, -L / 2 - (f.id === 'merrin' ? 60 : 8), L / 2 + (f.id === 'merrin' ? 60 : 8), -hw - sh, hw + sh, 0.03, m, 8);
  }
  function gravel(f) {
    const [c, g] = canvas(2048, 128), L = f.len + 30, hw = f.wid / 2 + 2;
    // fine stones seen from a metre or two up are nearly smooth: broad soft patches, two paler wheel tracks 1.9 m
    // apart that wander and fade, and tufts of grass up the middle
    const mpv = hw * 2 / 128, wav = (step) => { const t = []; let a = rnd(), b = rnd(); for (let x = 0; x < 2048; x++) { if (x % step === 0) { a = b; b = rnd(); } const u = (x % step) / step; t.push(a + (b - a) * u * u * (3 - 2 * u)); } return t; };
    g.fillStyle = '#978c7b'; g.fillRect(0, 0, 2048, 128); speckle(g, 2048, 128, 9000, ['rgba(180,170,152,.22)', 'rgba(110,100,84,.2)'], 1.5);
    for (let i = 0; i < 260; i++) { const x = rnd() * 2048, y = rnd() * 128, r = 6 + rnd() * 26, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, rnd() < 0.5 ? 'rgba(118,106,86,.22)' : 'rgba(172,162,142,.2)'); gr.addColorStop(1, 'rgba(150,140,120,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (const side of [-1, 1]) {
      const off = wav(70), wide = wav(31), str = wav(47);
      for (let x = 0; x < 2048; x++) { const y = 64 + (side * 0.95 + (off[x] - 0.5) * 0.3) / mpv, r = (0.28 + 0.22 * wide[x]) / mpv, gr = g.createLinearGradient(0, y - r, 0, y + r), a = 0.25 + 0.4 * str[x]; gr.addColorStop(0, 'rgba(190,178,154,0)'); gr.addColorStop(0.5, 'rgba(190,178,154,' + a.toFixed(2) + ')'); gr.addColorStop(1, 'rgba(190,178,154,0)'); g.fillStyle = gr; g.fillRect(x, y - r, 1, r * 2); }
    }
    { const grow = wav(23); for (let i = 0; i < 9000; i++) { const x = rnd() * 2048 | 0; if (grow[x] < 0.45) continue; g.fillStyle = ['rgba(96,110,58,.5)', 'rgba(122,128,70,.45)', 'rgba(78,92,48,.5)'][rnd() * 3 | 0]; g.fillRect(x, 64 + (rnd() - 0.5) * (rnd() + 0.2) * 1.0 / mpv, 1 + rnd() * 2, 1 + rnd() * 2); } }
    // ragged edges: bites out of both sides
    const im = g.getImageData(0, 0, 2048, 128), edge = [new Float32Array(2048), new Float32Array(2048)];
    for (const e of edge) { let a = 8, b = 8; for (let x = 0; x < 2048; x++) { if (x % 9 === 0) { a = b; b = 2 + rnd() * 12; } e[x] = a + (b - a) * (x % 9) / 9; } }
    for (let x = 0; x < 2048; x++) for (let k = 0; k < 2; k++) for (let y = 0; y < 26; y++) {      // a soft, broken fade into the grass over a metre or two
      const t = CW.clamp((y - edge[k][x] + 5 + (rnd() - 0.5) * 7) / 10, 0, 1); im.data[((k ? 127 - y : y) * 2048 + x) * 4 + 3] = 255 * t * t * (3 - 2 * t); }
    g.putImageData(im, 0, 0);
    strip(f, -L / 2, L / 2, -hw, hw, 0.05, surfaceMat(tex(c), { transparent: true, depthWrite: false, roughness: 1 }, [24, 0.5]));
  }
  function paved(f) {
    const [c, g] = canvas(64, 128); g.fillStyle = '#595b5d'; g.fillRect(0, 0, 64, 128); speckle(g, 64, 128, 900, ['#585a5c', '#404244', '#626058'], 1.5);
    const gravelled = f.surface === 'gravel'; if (gravelled) { g.fillStyle = '#948975'; g.fillRect(0, 0, 64, 128); speckle(g, 64, 128, 1600, ['#a79c8a', '#827868', '#6f6658'], 2); }
    else { const px = 128 / f.taxiW; g.fillStyle = '#c99a12'; g.fillRect(0, 64 - Math.max(1, 0.08 * px), 64, Math.max(2, 0.16 * px)); g.fillStyle = '#8a7a3c'; g.fillRect(0, px * 0.5, 64, 1.5); g.fillRect(0, 128 - px * 0.5, 64, 1.5); }
    const taxiMat = surfaceMat(tex(c, true), { polygonOffsetUnits: -10 });
    // taxi lines: along u or along v, or slanted
    for (const [a, b] of f.taxi) {
      const du = b[0] - a[0], dv = b[1] - a[1], len = Math.hypot(du, dv), n = Math.max(1, Math.ceil(len / 20)), w = f.taxiW / 2, pos = [], uv = [], nor = [], idx = [], p = {};
      const eu = du / len, ev = dv / len, off = 0.035 + (Math.abs(ev) > 0.5 ? 0.004 : 0);
      for (let i = 0; i <= n; i++) { const t = -w * 0.6 + (len + w * 1.2) * i / n; for (let k = 0; k < 2; k++) { const s = k ? w : -w; f.at(a[0] + eu * t - ev * s, a[1] + ev * t + eu * s, p); pos.push(p.x, CW.padHeight(f, p.x, p.z) + off, p.z); nor.push(0, 1, 0); uv.push(t / 16, 1 - k); } if (i < n) { const o = i * 2; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
      lay(taxiMat, pos, nor, uv, idx);
    }
    // aprons: concrete slabs with joints and the stains of standing engines
    const [c2, g2] = canvas(512, 512); g2.fillStyle = gravelled ? '#948975' : f.id === 'merrin' ? '#8f8d86' : '#66676a'; g2.fillRect(0, 0, 512, 512); speckle(g2, 512, 512, 5000, ['rgba(255,255,255,.07)', 'rgba(0,0,0,.09)'], 3);
    for (let i = 0; i < 22; i++) { const x = rnd() * 512, y = rnd() * 512, r = 4 + rnd() * 22, gr = g2.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, 'rgba(25,22,18,.35)'); gr.addColorStop(1, 'rgba(25,22,18,0)'); g2.fillStyle = gr; g2.fillRect(x - r, y - r, r * 2, r * 2); }
    if (!gravelled && f.id === 'merrin') { g2.fillStyle = 'rgba(40,40,42,.45)'; for (let k = 0; k < 512; k += 128) { g2.fillRect(k, 0, 1.6, 512); g2.fillRect(0, k, 512, 1.6); } }
    const apronMat = surfaceMat(tex(c2, true), { polygonOffsetUnits: -8 });
    for (const a of f.apron) strip(f, a.u - a.hu, a.u + a.hu, a.v - a.hv, a.v + a.hv, 0.025, apronMat, 32, a.hv / 16);
    if (f.id === 'merrin' || f.id === 'alder') {      // hold lines on the way to the runway
      const yellow = surfaceMat(null, { color: CW.lin('#d1a214'), polygonOffsetUnits: -20 }), hv = f.id === 'merrin' ? 75 : 40;
      for (const [a, b] of f.taxi) { if (Math.abs(a[0] - b[0]) > 1 || Math.min(a[1], b[1]) > 1 && Math.max(a[1], b[1]) > 1) continue; const u = a[0], side = Math.sign(a[1] + b[1]) || -1;
        for (let k = 0; k < 4; k++) { const v = side * (hv - k * 0.6); if (k < 2) strip(f, u - f.taxiW / 2, u + f.taxiW / 2, v - 0.15, v + 0.15, 0.05, yellow); else for (let x = -f.taxiW / 2; x < f.taxiW / 2; x += 1.8) strip(f, u + x, u + x + 0.9, v - 0.15, v + 0.15, 0.05, yellow); } }
    }
  }

  // ================================================================ lights and PAPI
  const papi = [];
  function lamps(f) {
    const L = f.len, hw = f.wid / 2, ax = f.dir.x, az = f.dir.z, p = {};
    const lamp = (u, v, a, size, b, kind, ph) => { f.at(u, v, p); W.lamp(p.x, CW.padHeight(f, p.x, p.z) + 0.45, p.z, a, size, kind || 0, ph || 0, b, ax, az); };
    const full = f.lights === 'full', dim = f.id === 'gannet' ? 0.6 : 1;
    if (f.lights === 'none') return;
    for (let u = -L / 2; u <= L / 2 + 1; u += 60) for (const v of [-hw - 1.5, hw + 1.5]) lamp(u, v, full && u > L / 2 - 600 ? '#ffb020' : '#fff1d8', 0.85 * dim, full && u < -L / 2 + 600 ? '#ffb020' : '#fff1d8');
    for (let v = -hw; v <= hw + 0.1; v += f.wid / (full ? 14 : 6)) { lamp(-L / 2 - 2, v, '#20ff60', 0.95 * dim, '#ff2a1a'); lamp(L / 2 + 2, v, '#ff2a1a', 0.95 * dim, '#20ff60'); }
    if (!full) return;
    for (let u = -L / 2 + 15; u < L / 2; u += 15) { const col = left => left < 300 ? '#ff2a1a' : left < 900 && Math.round(left / 15) % 2 ? '#ff2a1a' : '#fff1d8'; lamp(u, 0, col(L / 2 - u), 0.4, col(u + L / 2)); }
    for (let s = 60; s <= 900; s += 30) for (const v of [-10, -9, -8, 8, 9, 10]) { lamp(-L / 2 + s, v, '#fff1d8', 0.35, '#000000'); lamp(L / 2 - s, v, '#000000', 0.35, '#fff1d8'); }
    // approach lights at both ends, seen only by the aircraft coming in
    for (let i = 0; i < 2; i++) {
      const k = i ? 1 : -1, at = (d, v, kind, ph) => lamp(k * (L / 2 + d), v, i ? '#000000' : '#fff1d8', kind ? 2.2 : 0.9, i ? '#fff1d8' : '#000000', kind, ph);
      for (let d = 61; d <= 427; d += 61) for (let n = -2; n <= 2; n++) at(d, n * 2.2);
      for (let n = -7; n <= 7; n++) if (Math.abs(n) > 2) at(305, n * 2.2);
      for (let n = 0; n < 5; n++) at(732 - n * 61, 0, 2, n * 0.09);
    }
    // taxiways: blue edges, green centre
    for (const [a, b] of f.taxi) { const du = b[0] - a[0], dv = b[1] - a[1], len = Math.hypot(du, dv), eu = du / len, ev = dv / len;
      for (let s = 25; s < len - 20; s += 30) { lamp(a[0] + eu * s - ev * 12, a[1] + ev * s + eu * 12, '#2a6bff', 0.45); lamp(a[0] + eu * s + ev * 12, a[1] + ev * s - eu * 12, '#2a6bff', 0.45); lamp(a[0] + eu * s, a[1] + ev * s, '#30e070', 0.28); } }
  }
  function papiFor(f) {
    for (const e of f.ends) {
      if (!e.papi) continue; const k = e.i ? -1 : 1, small = f.wid < 30, u = k * (-f.len / 2 + f.aim);
      for (let n = 0; n < e.papi; n++) {      // n = 0 is the box nearest the runway; the pilot's left is -v
        const v = -k * (f.wid / 2 + (small ? 10 : 15) + n * 9), p = f.at(u, v);
        papi.push({ end: e, x: p.x, y: CW.padHeight(f, p.x, p.z) + 0.6, z: p.z, th: e.papi === 4 ? [3.5, 3.1667, 2.8333, 2.5][n] - 3 : [0.25, -0.25][n] });
      }
    }
  }
  let papiPts = null;
  const WHITE = [1, 0.93, 0.8], RED = [1, 0.03, 0.01], app = {};
  function buildPapi() {
    const n = papi.length, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3), ca = new Float32Array(n * 3), aD = new Float32Array(n * 3);
    papi.forEach((l, i) => { pos.set([l.x, l.y, l.z], i * 3); aD.set([1.5, 1, 0], i * 3); });
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); const col = new THREE.BufferAttribute(ca, 3); col.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('aCa', col); g.setAttribute('aCb', col); g.setAttribute('aAx', new THREE.BufferAttribute(new Float32Array(n * 2), 2)); g.setAttribute('aD', new THREE.BufferAttribute(aD, 3));
    papiPts = new THREE.Points(g, W.lampMat()); papiPts.frustumCulled = false; papiPts.renderOrder = 925; W.scene.add(papiPts);
  }
  function stepPapi(cam) {
    const a = papiPts.geometry.attributes.aCa, c = a.array, p = cam.position;
    for (let i = 0; i < papi.length; i++) {
      const l = papi[i]; CW.nav.approach(p, l.end, app);
      // seen from the approach side only
      let white = 0, on = 0; if (app.dist > 1 && app.dist < 16000) { const ang = (Math.atan2(p.y - l.end.aimElev, app.dist) - l.end.gs) / CW.DEG; white = smooth(l.th - 0.025, l.th + 0.025, ang); on = 2.6 * smooth(0.4, 0.8, app.dist / Math.hypot(app.dist, app.across)); }
      for (let k = 0; k < 3; k++) c[i * 3 + k] = (RED[k] + (WHITE[k] - RED[k]) * white) * on;
    }
    a.needsUpdate = true;
  }

  // ================================================================ buildings and parked things
  // a frame at (x, z) heading h: put(right, up, forward) -> world
  function frame(x, z, h) { const c = Math.cos(h), s = Math.sin(h); return (r, u, f) => new V3(x + r * c + f * s, u, z + r * s - f * c); }
  function local(f, u, v) { const p = f.at(u, v); return [p.x, CW.padHeight(f, p.x, p.z), p.z]; }
  // a box on a field, its length along u
  function house(b, f, u, v, lu, lv, h, color, kind, y) { const [x, y0, z] = local(f, u, v); b.box(lv, h, lu, x, y0 + (y || 0) + h / 2, z, color, kind, -f.hdg); }
  function gable(b, f, u, v, lu, lv, h, rise, color) {      // a pitched roof over a house, ridge along u
    const [x, y, z] = local(f, u, v), sl = Math.hypot(lv / 2 + 0.6, rise), a = Math.atan2(rise, lv / 2 + 0.6), at = frame(x, z, f.hdg);
    for (const s of [-1, 1]) { const p = at(s * (lv / 4 + 0.15), y + h + rise / 2, 0); b.box(sl, 0.25, lu + 1.2, p.x, p.y, p.z, color, 0, -f.hdg, 0, -s * a); }
    for (const e of [-1, 1]) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-lv / 2, 0, 0, lv / 2, 0, 0, 0, rise, 0], 3)); if (e < 0) g.setIndex([1, 0, 2]); else g.setIndex([0, 1, 2]); g.computeVertexNormals(); const p = at(0, y + h, e * lu / 2); b.add(g, p.x, p.y, p.z, '#cfc6b4', 0, -f.hdg + Math.PI); }
  }
  function hangar(b, f, u, v, w, d, h) {      // a curved roof over a door that looks toward the runway
    const [x, y, z] = local(f, u, v), at = frame(x, z, f.hdg), wall = h * 0.55;
    house(b, f, u, v, w, d, wall, '#b9bdbf', 0);
    const roof = new THREE.CylinderGeometry(d / 2, d / 2, w + 0.6, 20, 1, false, -Math.PI / 2, Math.PI); roof.rotateX(-Math.PI / 2); roof.scale(1, (h - wall) / (d / 2), 1);
    b.add(roof, x, y + wall, z, '#8c9499', 0, -f.hdg - Math.PI / 2);
    const face = Math.sign(-v) || 1, dp = at(face * (d / 2 + 0.12), y + wall * 0.48, 0); b.box(0.3, wall * 0.96, w * 0.82, dp.x, dp.y, dp.z, '#59636b', 0, -f.hdg);
    for (let k = -3; k <= 3; k++) { const p = at(face * (d / 2 + 0.3), y + wall * 0.48, k * w * 0.82 / 7); b.box(0.12, wall * 0.96, 0.18, p.x, p.y, p.z, '#3f474d', 0, -f.hdg); }
    W.solid(x, z, d / 2, w / 2, -f.hdg, y, y + h, 'hangar');
    const top = at(0, y + h + 0.6, 0); W.lamp(top.x, top.y, top.z, '#ff2a1a', 1, 0);
  }
  function airliner(b, x, y, z, h, livery) {
    const at = frame(x, z, h), ry = -h, R = 1.98, white = '#e9ecee', put = (r, u, f) => at(r, y + u, f);
    const tube = (r0, r1, len, f, u, color) => { const p = put(0, u, f); b.cyl(r0, r1, len, 16, p.x, p.y, p.z, color || white, 0, ry, -Math.PI / 2); };
    tube(R, R, 24, 0, 3.4); tube(1.2, R, 4, 14, 3.4); tube(0.25, 1.2, 2.4, 17.2, 3.25); tube(R, 0.45, 9.5, -16.75, 3.9);
    { const p = put(0, 3.95, 15); b.box(2.3, 0.55, 1.6, p.x, p.y, p.z, '#23303a', 4, ry); }
    for (const s of [-1, 1]) {
      let p = put(s * 1.96, 3.7, 0); b.box(0.08, 0.34, 23, p.x, p.y, p.z, '#1d2a36', 4, ry);
      p = put(s * 9, 2.5, -1.6); b.box(16.5, 0.34, 3.6, p.x, p.y, p.z, '#c6cbce', 0, ry - s * -0.46, 0, s * 0.09);
      p = put(s * 5.75, 1.6, 0.9); b.cyl(1.1, 0.95, 4.2, 16, p.x, p.y, p.z, white, 0, ry, -Math.PI / 2); p = put(s * 5.75, 1.6, 3.05); b.cyl(0.92, 0.92, 0.12, 16, p.x, p.y, p.z, '#16181a', 0, ry, -Math.PI / 2);
      p = put(s * 3.4, 4.2, -18.2); b.box(6.4, 0.22, 2.2, p.x, p.y, p.z, '#c6cbce', 0, ry + s * 0.55);
      p = put(s * 3.8, 1.0, -0.9); b.box(0.5, 2, 0.5, p.x, p.y, p.z, '#8d9296', 0, ry); p = put(s * 3.8, 0.58, -0.9); b.cyl(0.58, 0.58, 1, 12, p.x, p.y, p.z, '#17181a', 0, ry, 0, Math.PI / 2);
    }
    let p = put(0, 8.2, -18); b.box(0.3, 7.4, 3.6, p.x, p.y, p.z, livery, 0, ry, 0.55); p = put(0, 1, 11.7); b.box(0.35, 2, 0.35, p.x, p.y, p.z, '#8d9296', 0, ry); p = put(0, 0.4, 11.7); b.cyl(0.38, 0.38, 0.7, 10, p.x, p.y, p.z, '#17181a', 0, ry, 0, Math.PI / 2);
    W.solid(x, z, 2, 19, ry, y, y + 6, 'aircraft'); const t = put(0, 0, -18); W.solid(t.x, t.z, 0.6, 2.5, ry, y, y + 12, 'aircraft'); W.solid(x, z, 17, 2.5, ry, y + 1.5, y + 4, 'aircraft');
  }
  function lightPlane(b, x, y, z, h, color) {
    const at = frame(x, z, h), ry = -h, put = (r, u, f) => at(r, y + u, f);
    let p = put(0, 1.2, 0.4); b.box(1.15, 1.25, 2.6, p.x, p.y, p.z, '#e8e8e4', 0, ry);
    p = put(0, 1.15, 2.3); b.cyl(0.35, 0.62, 1.4, 8, p.x, p.y, p.z, color, 0, ry, -Math.PI / 2);
    p = put(0, 1.25, -2.4); b.cyl(0.62, 0.14, 3.6, 8, p.x, p.y, p.z, '#e8e8e4', 0, ry, -Math.PI / 2);
    p = put(0, 1.95, 0.55); b.box(1.1, 0.4, 1.2, p.x, p.y, p.z, '#2a3a46', 4, ry);
    p = put(0, 2.25, 0.3); b.box(11, 0.14, 1.45, p.x, p.y, p.z, '#eceeee', 0, ry);
    for (const s of [-1, 1]) { b.beam(put(s * 0.6, 0.75, 0.4), put(s * 2.6, 2.2, 0.4), 0.08, '#c9ccce'); p = put(s * 5.4, 2.25, 0.3); b.box(0.35, 0.16, 1.45, p.x, p.y, p.z, color, 0, ry); p = put(s * 1.2, 0.22, -0.1); b.cyl(0.22, 0.22, 0.18, 10, p.x, p.y, p.z, '#17181a', 0, ry, 0, Math.PI / 2); b.beam(put(s * 0.45, 0.7, 0.1), put(s * 1.2, 0.25, -0.1), 0.09, '#c9ccce'); }
    p = put(0, 2.05, -3.9); b.box(0.09, 1.3, 0.85, p.x, p.y, p.z, color, 0, ry, 0.3); p = put(0, 1.35, -3.9); b.box(3.4, 0.08, 0.8, p.x, p.y, p.z, '#eceeee', 0, ry);
    p = put(0, 1.15, 3.05); b.box(1.9, 0.12, 0.05, p.x, p.y, p.z, '#2b2e30', 0, ry, 0, 0.5); p = put(0, 0.2, 2); b.cyl(0.19, 0.19, 0.14, 10, p.x, p.y, p.z, '#17181a', 0, ry, 0, Math.PI / 2); b.beam(put(0, 0.2, 2), put(0, 0.8, 1.9), 0.09, '#c9ccce');
    W.solid(x, z, 5.5, 4.5, ry, y, y + 3, 'aircraft');
  }

  const movers = []; let carts = null;
  function merrin(b, f) {
    const ry = -f.hdg, t = f.terminal;
    // the terminal: a long glass hall under a roof that rolls like a swell
    house(b, f, t.u, t.v, t.hu * 2, t.hv * 2, 15, '#7d9bae', 2);
    { const g = new THREE.PlaneGeometry(t.hu * 2 + 14, t.hv * 2 + 18, 90, 4); g.rotateX(-Math.PI / 2); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, 2.6 * Math.sin(p.getX(i) / 24) + 1.2 * (1 - (p.getZ(i) / t.hv) ** 2)); g.computeVertexNormals(); const [x, y, z] = local(f, t.u, t.v); b.add(g, x, y + 18.6, z, '#dfe2e2', 0, ry + Math.PI / 2); }
    for (let u = -t.hu; u <= t.hu; u += 19) house(b, f, t.u + u, t.v + t.hv + 3, 0.6, 0.6, 18, '#e4e6e6', 0);
    { const [x, y, z] = local(f, t.u, t.v); W.solid(x, z, t.hv, t.hu, ry, y, y + 24, 'terminal'); }
    for (let i = -3; i <= 3; i += 3) house(b, f, t.u + i * 45, t.v - t.hv - 16, 46, 30, 9, '#cfcabd', 1);
    // ten jet bridges, five aircraft on the stands
    const liv = ['#2b2f77', '#a8362a', '#0f6e78', '#2b2f77', '#d9a81a'];
    for (let i = 0; i < 10; i++) {
      const u = -130 + i * 50;
      house(b, f, u, t.v + t.hv + 14, 3, 24, 3, '#c3c7c9', 1, 4); house(b, f, u + 1.5, t.v + t.hv + 27, 6, 5, 3.4, '#8d9397', 0, 3.8); house(b, f, u, t.v + t.hv + 22, 1, 1, 4, '#6a6f73', 0);
    }
    for (let i = 0; i < 5; i++) { const [x, y, z] = local(f, -112 + i * 100, -452); airliner(b, x, y, z, f.hdg - Math.PI / 2, liv[i]); }
    // the tower
    { const [x, y, z] = local(f, f.tower.u, f.tower.v), h = f.tower.h;
      b.cyl(4, 5.6, h - 10, 12, x, y + (h - 10) / 2, z, '#d6d5cf', 0).cyl(8, 4.4, 3, 8, x, y + h - 8.5, z, '#d6d5cf').cyl(8.2, 7, 5.4, 8, x, y + h - 4.3, z, '#5b8290', 2).cyl(8.8, 8.8, 0.8, 8, x, y + h - 1.2, z, '#e3e4e2').cyl(2.4, 3, 2, 8, x, y + h + 0.2, z, '#c5c8c8').cyl(0.12, 0.2, 9, 5, x, y + h + 5, z, '#9a9ea0');
      house(b, f, f.tower.u, f.tower.v - 14, 26, 14, 7, '#cfcabd', 1); W.solid(x, z, 8, 8, 0, y, y + h + 9, 'tower'); W.lamp(x, y + h + 10, z, '#ffffff', 3.4, 3, 0); }
    for (const h of f.hangars) hangar(b, f, h.u, h.v, h.w, h.d, h.h);
    house(b, f, 1150, -440, 130, 50, 12, '#a9aeb2', 0); house(b, f, 1150, -466, 134, 1, 13, '#4f6a85', 0);      // cargo
    for (let i = 0; i < 26; i++) house(b, f, 1090 + (i % 13) * 9, -396 - Math.floor(i / 13) * 6, 3.1, 2.4, 2.2, ['#8fa0ac', '#b9bfc3', '#c4a24a'][i % 3], 0);
    for (let i = 0; i < 4; i++) { const [x, y, z] = local(f, -840 - (i % 2) * 34, -470 - Math.floor(i / 2) * 34); b.cyl(12, 12, 12, 24, x, y + 6, z, '#e4e5e1').cyl(2, 12.1, 1.6, 24, x, y + 12.8, z, '#d5d7d3'); W.solid(x, z, 12, 12, 0, y, y + 14, 'fuel tank'); }
    // car park and the road to it
    house(b, f, t.u, -660, 420, 100, 0.12, '#56585a', 0);
    const CARS = ['#d8d9da', '#31343a', '#8d9196', '#9b2f28', '#27466e', '#e8e8e8'];
    for (let row = 0; row < 8; row++) for (let i = 0; i < 100; i++) { if (rnd() < 0.3) continue; const u = t.u - 196 + i * 3.95, v = -618 - row * 11.5, c = CARS[rnd() * CARS.length | 0]; house(b, f, u, v, 1.85, 4.3, 0.75, c, 0, 0.25); house(b, f, u, v - 0.2, 1.7, 2.3, 0.55, '#2b343c', 4, 1); }
    // apron trucks
    for (const [u, v, c] of [[-190, -418, '#d9b22b'], [60, -400, '#e8e8e8'], [230, -418, '#c4542f']]) { const [x, y, z] = local(f, u, v); b.box(2.4, 1.6, 5, x, y + 1.2, z, c, 0, ry).box(2.3, 1.4, 1.6, x, y + 2.6, z, '#3c4a55', 4, ry); }
    for (let k = 0; k < 3; k++) movers.push({ f, k, o: new THREE.Object3D() });
    for (let u = -500; u <= 500; u += 160) { const [x, y, z] = local(f, u, -505); b.cyl(0.25, 0.35, 24, 6, x, y + 12, z, '#a9aeb0').box(4, 0.6, 0.8, x, y + 24.2, z, '#e8e8e8', 5, ry); W.lamp(x, y + 24, z, '#fff0d0', 2.6, 0); W.solid(x, z, 0.5, 0.5, 0, y, y + 25, 'mast'); }
  }
  function alder(b, f) {
    const t = f.terminal;
    house(b, f, t.u, t.v, t.hu * 2, t.hv * 2, 4.2, '#d8cfbb', 1); gable(b, f, t.u, t.v, t.hu * 2, t.hv * 2, 4.2, 2.8, '#6d4034');
    house(b, f, t.u, t.v - t.hv - 1.8, t.hu * 2, 3.8, 0.18, '#8a6a46', 0, 0.1); house(b, f, t.u, t.v - t.hv - 1.8, t.hu * 2 + 0.6, 4.2, 0.22, '#54382f', 0, 3.1);
    for (let u = -t.hu + 0.3; u <= t.hu; u += 5.2) house(b, f, t.u + u, t.v - t.hv - 3.5, 0.18, 0.18, 3, '#eeeae0', 0);
    { const [x, y, z] = local(f, t.u, t.v); W.solid(x, z, t.hv, t.hu, -f.hdg, y, y + 8, 'clubhouse'); }
    for (const h of f.hangars) hangar(b, f, h.u, h.v, h.w, h.d, h.h);
    { const [x, y, z] = local(f, f.tower.u, f.tower.v), h = f.tower.h; b.box(4.4, h - 4, 4.4, x, y + (h - 4) / 2, z, '#d8d3c6', 1, -f.hdg).box(5.6, 2.8, 5.6, x, y + h - 2.6, z, '#56808c', 2, -f.hdg).box(6.4, 0.4, 6.4, x, y + h - 1, z, '#5a3a32', 0, -f.hdg); W.solid(x, z, 3, 3, -f.hdg, y, y + h, 'tower'); W.lamp(x, y + h + 0.4, z, '#ffffff', 2.4, 3, 0.4); }
    const liv = ['#a8362a', '#2b5c8a', '#d9a81a', '#3d7a4a', '#7a3d78', '#0f6e78'];
    for (let i = 0; i < 6; i++) { const [x, y, z] = local(f, -150 + i * 30, 160); lightPlane(b, x, y, z, f.hdg - Math.PI / 2 + (rnd() - 0.5) * 0.1, liv[i]); }
    for (let i = 0; i < 14; i++) { const u = -60 + i * 3.6; house(b, f, u, 232, 1.8, 4.2, 0.75, ['#d8d9da', '#31343a', '#9b2f28', '#27466e'][i % 4], 0, 0.25); house(b, f, u, 232.2, 1.65, 2.2, 0.55, '#2b343c', 4, 1); }
    for (let i = 0; i < 3; i++) { const [x, y, z] = local(f, -20 + i * 4, 188); b.cyl(1.1, 1.1, 3.4, 12, x, y + 1.4, z, '#e3e3df', 0, -f.hdg, -Math.PI / 2); }
    for (let u = -330; u <= 40; u += 3.2) if (Math.abs(u + 90) > 4) { house(b, f, u, 243, 0.14, 0.14, 1.2, '#6d5b41', 0); }
    house(b, f, -145, 243, 370, 0.08, 0.1, '#7d6a4c', 0, 0.95);
  }
  function highstone(b, f) {
    const t = f.terminal;
    for (let k = 0; k < 8; k++) house(b, f, t.u, t.v, t.hu * 2 + (k % 2) * 0.5, t.hv * 2, 0.36, k % 2 ? '#6b4a2e' : '#5c3f27', 0, k * 0.36);
    gable(b, f, t.u, t.v, t.hu * 2, t.hv * 2, 2.9, 2.2, '#4a4440'); house(b, f, t.u - 2, t.v - t.hv - 0.05, 1.1, 0.1, 2.1, '#2c1f15', 0); house(b, f, t.u + 2.5, t.v - t.hv - 0.05, 1.4, 0.1, 1, '#4d6a75', 4, 1.1);
    house(b, f, t.u + 4.5, t.v + 2, 1, 1, 4.6, '#77726a', 0);
    { const [x, y, z] = local(f, t.u, t.v); W.solid(x, z, t.hv, t.hu, -f.hdg, y, y + 6, 'hut'); }
    for (let i = 0; i < 9; i++) { const [x, y, z] = local(f, 196 - (i % 3) * 0.8, 58 + Math.floor(i / 3) * 0.8); b.cyl(0.35, 0.35, 0.9, 10, x, y + 0.45, z, i % 4 ? '#8b3226' : '#2f4f6a'); }
    { const [x, y, z] = local(f, 232, 70); b.add(new THREE.ConeGeometry(2.6, 2.2, 4), x, y + 1.1, z, '#c9772e', 0, 0.7); }
    // white boards beside the strip, cones at the ends
    for (let s = 0; s <= 520; s += 65) for (const v of [-11, 11]) house(b, f, -260 + s, v, 1.6, 0.5, 0.45, '#e8e6de', 0);
    for (const u of [-262, 262]) for (const v of [-9, -5, 5, 9]) { const [x, y, z] = local(f, u, v); b.add(new THREE.ConeGeometry(0.25, 0.7, 8), x, y + 0.35, z, '#e2571f'); }
  }
  function gannet(b, f) {
    const t = f.terminal;
    house(b, f, t.u, t.v, t.hu * 2, t.hv * 2, 3.4, '#8d8a82', 1); gable(b, f, t.u, t.v, t.hu * 2, t.hv * 2, 3.4, 2.4, '#45474c'); house(b, f, t.u + 5, t.v, 0.9, 0.9, 6.6, '#77746d', 0);
    { const [x, y, z] = local(f, t.u, t.v); W.solid(x, z, t.hv, t.hu, -f.hdg, y, y + 7, 'hut'); }
    { const [x, y, z] = local(f, f.tower.u, f.tower.v); b.cyl(0.15, 0.2, 8, 6, x, y + 4, z, '#c9ccce').box(1.6, 0.5, 0.5, x, y + 8, z, '#d9dbdc'); }
    // dry stone walls in a patchwork round the pad, and sheep in it
    const wall = (u0, v0, u1, v1) => { const len = Math.hypot(u1 - u0, v1 - v0), n = Math.ceil(len / 9); for (let i = 0; i < n; i++) { const a = f.at(u0 + (u1 - u0) * i / n, v0 + (v1 - v0) * i / n), c = f.at(u0 + (u1 - u0) * (i + 1) / n, v0 + (v1 - v0) * (i + 1) / n); if (CW.shore(c.x, c.z) < 30 || rnd() < 0.06) continue; b.beam(new V3(a.x, CW.Terrain.at(a.x, a.z) + 0.45, a.z), new V3(c.x, CW.Terrain.at(c.x, c.z) + 0.45, c.z), 0.8, rnd() < 0.5 ? '#7d7a70' : '#8a877d'); } };
    for (let u = -480; u <= 480; u += 160) { wall(u, 90, u + 20, 330); wall(u, -130, u - 30, -380); }
    wall(-480, 90, 480, 95); wall(-480, -130, 480, -135); wall(-480, 220, 480, 205); wall(-480, -260, 480, -250);
    for (let i = 0; i < 90; i++) { const u = (rnd() - 0.5) * 900, v = (rnd() < 0.5 ? 1 : -1) * (100 + rnd() * 260), p = f.at(u, v); if (CW.shore(p.x, p.z) < 40) continue; const y = CW.Terrain.at(p.x, p.z), h = rnd() * 6.3; b.box(0.55, 0.55, 0.95, p.x, y + 0.65, p.z, '#d8d4c8', 0, h).box(0.26, 0.28, 0.34, p.x - Math.sin(h) * 0.6, y + 0.85, p.z - Math.cos(h) * 0.6, '#2c2a28', 0, h); }
  }
  // signs: taxiway letters and runway numbers on boards, all painted on one sheet
  function signs(list) {
    const [c, g] = canvas(128, 48 * list.length), pos = [], uv = [], idx = [], p = {};
    list.forEach(([f, u, v, text, bg, fg], i) => {
      g.fillStyle = bg; g.fillRect(0, i * 48, 128, 48); g.fillStyle = fg; g.font = '700 32px B612, Arial'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 64, i * 48 + 26);
      const [x, y, z] = local(f, u, v), rx = -f.dir.z * 1.2, rz = f.dir.x * 1.2, t = 1 - i / list.length, b = 1 - (i + 1) / list.length, o = i * 4;
      pos.push(x - rx, y + 0.45, z - rz, x + rx, y + 0.45, z + rz, x - rx, y + 1.35, z - rz, x + rx, y + 1.35, z + rz); uv.push(0, b, 1, b, 0, t, 1, t); idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2);
    });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx); geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex(c), roughness: 0.6, side: THREE.DoubleSide })); m.name = 'airfield signs'; W.scene.add(m);
  }

  // ---------------------------------------------------------------- windsocks: three sleeves hung end to end
  const socks = [], wind = { x: 0, y: 0, z: 0 };
  let sleeves = null;
  function windsock(b, f, u, v) {
    const [x, y, z] = local(f, u, v); b.cyl(0.08, 0.12, 6, 6, x, y + 3, z, '#c9ccce'); W.solid(x, z, 0.3, 0.3, 0, y, y + 6, 'windsock');
    // a chain of joints; one instanced mesh draws the sleeves that hang on them
    const root = new THREE.Object3D(); root.position.set(x, y + 6, z); root.rotation.order = 'YXZ'; let at = root; const segs = [];
    for (let i = 0; i < 4; i++) { const s = new THREE.Object3D(); s.position.z = i ? -0.92 : 0; at.add(s); at = s; segs.push(s); }
    socks.push({ x, y: y + 6, z, root, segs });
    W.lamp(x, y + 6.8, z, '#ffd9a0', 1, 0);
  }

  function buildSleeves() {
    const g = new THREE.CylinderGeometry(0.31, 0.45, 0.92, 10, 1, true); g.rotateX(-Math.PI / 2); g.translate(0, 0, -0.46);
    sleeves = new THREE.InstancedMesh(g, new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), socks.length * 4);
    const scale = new THREE.Matrix4(), c = new THREE.Color();
    for (let i = 0; i < socks.length * 4; i++) sleeves.setColorAt(i, c.copy(CW.lin(i % 2 ? '#eeeeea' : '#e2621b')));
    sleeves.name = 'windsocks'; sleeves.frustumCulled = false; W.scene.add(sleeves); hang();
  }
  const sm = new THREE.Matrix4();
  function hang() {
    for (let i = 0; i < socks.length; i++) {
      const s = socks[i]; s.root.updateMatrixWorld(true);
      for (let k = 0; k < 4; k++) { const r = 1 - k * 0.19; sm.makeScale(r, r, 1).premultiply(s.segs[k].matrixWorld); sleeves.setMatrixAt(i * 4 + k, sm); }
    }
    sleeves.instanceMatrix.needsUpdate = true;
  }

  A.build = function () {
    const b = W.Batch();
    for (const id of CW.FIELD_IDS) {
      const f = CW.FIELDS[id]; if (f.surface === 'gravel') gravel(f); else runway(f); paved(f); relay(id); lamps(f); papiFor(f);
    }
    merrin(b, CW.FIELDS.merrin); alder(b, CW.FIELDS.alder); highstone(b, CW.FIELDS.highstone); gannet(b, CW.FIELDS.gannet);
    windsock(b, CW.FIELDS.merrin, -1200, -75); windsock(b, CW.FIELDS.merrin, 1200, -75); windsock(b, CW.FIELDS.alder, -250, -40); windsock(b, CW.FIELDS.highstone, 60, 27); windsock(b, CW.FIELDS.gannet, -200, 35);
    const M = CW.FIELDS.merrin, G = CW.FIELDS.alder, red = '#b3231b', y = '#f2c200';
    signs([[M, -1465, -35, '09-27', red, '#fff'], [M, 1465, -35, '27-09', red, '#fff'], [M, -515, -35, 'B', '#111', y], [M, 485, -178, '\u2190 C', y, '#111'], [M, -315, -178, 'APRON \u2192', y, '#111'], [G, -470, 22, '15-33', red, '#fff'], [G, 470, 22, '33-15', red, '#fff'], [G, 14, 62, 'A', '#111', y]]);
    buildSleeves();
    const built = b.mesh(W.mat); built.name = 'airport buildings'; W.scene.add(built);
    const trucks = W.Batch(); trucks.box(2.2, 1.1, 3.4, 0, 0.9, 0, '#e0b326').box(1.9, 0.9, 1.3, 0, 1.9, -0.7, '#38454f', 4).box(2, 0.7, 2.6, 0, 0.8, 3.4, '#8f959a');
    carts = new THREE.InstancedMesh(trucks.geometry(), W.matI, movers.length); carts.name = 'apron carts'; carts.frustumCulled = false; W.scene.add(carts);
    buildPapi();
    papiPts.name = 'papi';
  };

  A.update = function (dt, cam) {
    stepPapi(cam);
    for (let i = 0; i < socks.length; i++) {
      const s = socks[i]; if (Math.abs(cam.position.x - s.x) > 2500 || Math.abs(cam.position.z - s.z) > 2500) continue;
      CW.Air.wind(s.x, s.y + 4, s.z, W.time, wind); const sp = Math.hypot(wind.x, wind.z), fill = clamp(sp / (15 * CW.KT), 0, 1);
      s.root.rotation.y = Math.atan2(-wind.x, -wind.z) + Math.sin(W.time * 2.3 + i) * 0.06 * (1.2 - fill);
      for (let k = 0; k < 4; k++) s.segs[k].rotation.x = -(1 - clamp(fill * 4 - k * 0.7, 0, 1)) * (k ? 0.5 : 0.55) + Math.sin(W.time * 7 - k * 1.4) * 0.05 * fill;
    }
    hang();
    for (let i = 0; i < movers.length; i++) {
      const m = movers[i], f = m.f, t = (W.time * 0.018 + m.k / 3) % 1;      // a loop round the back of the stands
      const u = -250 + 500 * (t < 0.45 ? t / 0.45 : t < 0.5 ? 1 : t < 0.95 ? 1 - (t - 0.5) / 0.45 : 0), v = t < 0.45 ? -395 : t < 0.5 ? -395 - (t - 0.45) * 200 : t < 0.95 ? -405 : -405 + (t - 0.95) * 200;
      const x = f.x + f.dir.x * u - f.dir.z * v, z = f.z + f.dir.z * u + f.dir.x * v; m.o.position.set(x, f.elev, z); m.o.rotation.y = -f.hdg + (t < 0.5 ? 0 : Math.PI); m.o.updateMatrix(); carts.setMatrixAt(i, m.o.matrix); carts.instanceMatrix.needsUpdate = true;
    }
  };
})();
