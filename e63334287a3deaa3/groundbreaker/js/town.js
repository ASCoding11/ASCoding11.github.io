/*
 * Verrano (GB.Town): streets, blocks and what stands on them, laid out by rule from a seed, so a city is a few lines in a level.
 *
 *   Town.lay({ x0, z0, nx, nz, seed, kind: function (i, j) -> 'old' | 'mid' | 'tall' | 'brick' | 'park' | 'plaza' | 'none' | function (L, x, z), cars, trees })
 *   A block is 64 x 48 m with a 16 m street round it (80 x 64 from one to the next). Then City.build and Bits.build put it all in the scene.
 *   Town.ground(root, o)  the one big sheet the streets are drawn on by its material (kerbs, lanes, crossings, paving, grass, sand)
 */
(function () {
  'use strict';
  var T = THREE, M = GB.M, W = GB.W, C = GB.City, B = GB.Bits, N = GB.Town = { BX: 80, BZ: 64 };
  var L = function (h) { var c = new T.Color(h).convertSRGBToLinear(); return [c.r, c.g, c.b]; };
  var PAL = N.PAL = { old: ['#fff0cf', '#ffc98f', '#f79f78', '#ffe08f', '#f5b5a4', '#fdf6e4', '#e98d72', '#cfe3cf'].map(L), mid: ['#fbf3e2', '#e9dcc6', '#b9d8d8', '#f2c9a0', '#d8cfe4', '#f7e3b0'].map(L), brick: ['#c9694a', '#b8583f', '#d98a5e', '#a9604c'].map(L), tall: ['#eef3f2', '#d9e6ea', '#f2ead8', '#c5dade'].map(L) };
  var ROOF = ['#c96f4f', '#d9c9ac', '#a8b0ac', '#e4d6ba', '#b98a6a'].map(L), CARS = N.CARS = ['#e2492f', '#f4f0e4', '#2f7f8c', '#f2b134', '#39466b', '#8fb7a5', '#d9d3c5', '#7a2f3d'].map(L);
  N.col = L;

  N.lay = function (o) {
    var r = M.rng(o.seed || 7), i, j, blocks = []; for (j = 0; j < o.nz; j++) for (i = 0; i < o.nx; i++) { var x = o.x0 + i * 80, z = o.z0 + j * 64, k = o.kind(i, j, x, z); blocks.push({ i: i, j: j, x: x, z: z, kind: k }); if (typeof k === 'function') k(x, z, r); else if (k && k !== 'none') block(x, z, k, r, o); }
    // the street round each block: lamps, trees, parked cars, all on the kerb
    blocks.forEach(function (b) { if (!b.kind || b.kind === 'none' || b.bare) return; for (var q = 0; q < 4; q++) { var xx = b.x + 8 + q * 16; if (r() < (o.trees == null ? .55 : o.trees)) B.tree(xx, b.z - 1.6, .85 + r() * .4); if (q % 2) B.lamp(xx + 6, b.z - 2.2, Math.PI); if (r() < (o.trees == null ? .4 : o.trees * .8)) B.tree(xx + 3, b.z + 49.6, .85 + r() * .4); if (!(q % 2)) B.lamp(xx + 10, b.z + 50.2, 0); }
      var n = o.cars == null ? 5 : o.cars; for (q = 0; q < n; q++) { var kd = r() < .72 ? 0 : r() < .7 ? 1 : 2, side = r() < .5; if (r() < .6) B.car(b.x + 5 + r() * 54, side ? b.z - 4.6 : b.z + 52.6, Math.PI / 2 * (side ? 1 : -1), CARS[Math.floor(r() * 8)], kd); else B.car(side ? b.x - 4.6 : b.x + 68.6, b.z + 5 + r() * 38, side ? 0 : Math.PI, CARS[Math.floor(r() * 8)], kd); } });
    N.blocks = blocks; return blocks;
  };
  function house(x, z, nx, nz, ny, kind, r) {
    var st = kind === 'old' ? 0 : kind === 'brick' ? 2 : kind === 'tall' ? (ny > 12 ? 3 : 1) : r() < .55 ? 1 : 0, P = PAL[kind], pr = [], big = nx > 3 && nz > 3; if (r() < .5) pr.push({ t: 'hut', i: Math.floor(r() * nx), k: Math.floor(r() * nz) }); if (r() < (kind === 'brick' ? .55 : .15) && big) pr.push({ t: 'tank', i: 1 + Math.floor(r() * (nx - 2)), k: 1 + Math.floor(r() * (nz - 2)) }); if (r() < .4) pr.push({ t: 'vent', i: Math.floor(r() * nx), k: Math.floor(r() * nz) }); if (kind === 'mid' && r() < .16) pr.push({ t: 'sign', i: Math.floor(nx / 2), k: nz - 1, c: CARS[Math.floor(r() * 4)] });
    return C.add({ x: x, z: z, nx: nx, nz: nz, ny: ny, y0: 0, style: st, col: P[Math.floor(r() * P.length)], roof: ROOF[Math.floor(r() * ROOF.length)], props: pr });
  }
  N.house = house;
  function block(x, z, kind, r, o) {
    var row, c, w, d, h; if (kind === 'park') { for (c = 0; c < 26; c++) B.tree(x + 4 + r() * 56, z + 4 + r() * 40, .9 + r() * .7); return; } if (kind === 'plaza') { for (c = 0; c < 8; c++) B.tree(x + 6 + (c % 4) * 17, z + (c < 4 ? 5 : 43), 1); return; }
    if (kind === 'tall') { // one or two towers on a square, low things beside them
      if (r() < .5) { h = 16 + Math.floor(r() * 22); house(x + 8, z + 8, 6, 7, h, 'tall', r); house(x + 40, z + 4, 5, 5, 6 + Math.floor(r() * 9), 'tall', r); house(x + 40, z + 28, 5, 4, 3 + Math.floor(r() * 3), 'mid', r); } else { house(x + 4, z + 4, 5, 4, 10 + Math.floor(r() * 9), 'tall', r); house(x + 4, z + 24, 5, 5, 14 + Math.floor(r() * 16), 'tall', r); house(x + 32, z + 8, 7, 7, 12 + Math.floor(r() * 24), 'tall', r); } return; }
    var lo = kind === 'old' ? 2 : kind === 'brick' ? 3 : 4, hi = kind === 'old' ? 4 : kind === 'brick' ? 4 : 6;
    for (row = 0; row < 2; row++) { c = 0; while (c < 16) { w = 3 + Math.floor(r() * 3); if (16 - c - w < 3) w = 16 - c; if (w > 6) w = 4; d = 4 + Math.floor(r() * 2); h = lo + Math.floor(r() * hi); if (r() < .06 && kind !== 'mid') { for (var q = 0; q < 3; q++) B.tree(x + (c + r() * w) * 4, z + (row ? 40 : 8) + r() * 4, 1); } else house(x + c * 4, row ? z + 48 - d * 4 : z, w, d, h, kind, r); c += w; } }
  }

  // ------------------------------------------------------------------ the ground
  N.ground = function (root, o) {
    var S = o.size || 1900, u = { uOrg: { value: new T.Vector2(o.x0, o.z0) }, uCnt: { value: new T.Vector2(o.nx, o.nz) }, uKind: { value: null }, uSea: { value: o.sea == null ? -1e5 : o.sea } }, d = new Uint8Array(32 * 32 * 4); (N.blocks || []).forEach(function (b) { if (b.i < 32 && b.j < 32) { var q = (b.j * 32 + b.i) * 4, k = b.kind; d[q] = b.g != null ? b.g : k === 'park' ? 255 : k === 'plaza' ? 128 : k === 'none' ? 64 : 0; d[q + 3] = 255; } }); var tx = new T.DataTexture(d, 32, 32); tx.needsUpdate = true; u.uKind.value = tx;
    var m = GB.Ink.wrap(new T.MeshLambertMaterial(), { key: 'road', stroke: 6, uniforms: u, head: ['uniform vec2 uOrg; uniform vec2 uCnt; uniform sampler2D uKind; uniform float uSea;', 'float rb(float x, float a, float b, float w){ return smoothstep(a - w, a + w, x) * (1.0 - smoothstep(b - w, b + w, x)); }', 'float rh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); }', 'float rn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(rh(i), rh(i + vec2(1,0)), f.x), mix(rh(i + vec2(0,1)), rh(i + vec2(1,1)), f.x), f.y); }'].join('\n'),
      albedo: ['vec2 g = vWp.xz - uOrg; vec2 id = floor(g / vec2(80.0, 64.0)), q = g - id * vec2(80.0, 64.0); float fw = max(length(fwidth(vWp.xz)) * 0.7, 0.01); vec3 grass = mix(vec3(0.20, 0.44, 0.16), vec3(0.30, 0.55, 0.19), step(0.5, rn(vWp.xz * 0.22))); vec3 col = grass; bool town = id.x >= -1.0 && id.y >= -1.0 && id.x < uCnt.x && id.y < uCnt.y && (id.x >= 0.0 || q.x > 60.0) && (id.y >= 0.0 || q.y > 44.0);',
        'if (town) { bool inB = q.x < 64.0 && q.y < 48.0; float kd = texture2D(uKind, (id + 0.5) / 32.0).r; vec3 pave = vec3(0.66, 0.60, 0.51); float sl = max(rb(fract(vWp.x / 1.6), 0.0, 0.03, fw / 1.6), rb(fract(vWp.z / 1.6), 0.0, 0.03, fw / 1.6)) * (1.0 - smoothstep(0.06, 0.25, fw)); pave *= 1.0 - 0.14 * sl;',
        ' if (inB) { col = kd > 0.75 ? grass : kd > 0.4 ? mix(vec3(0.74, 0.66, 0.54), vec3(0.62, 0.42, 0.34), step(0.5, fract((floor(vWp.x / 4.0) + floor(vWp.z / 4.0)) * 0.5))) : kd > 0.2 ? grass : vec3(0.52, 0.47, 0.42); if (kd > 0.75) { float pa = min(abs(q.x - 32.0 - sin(q.y * 0.13) * 5.0), abs(q.y - 24.0 - sin(q.x * 0.1) * 4.0)); col = mix(vec3(0.78, 0.68, 0.50), col, smoothstep(1.5 - fw, 1.5 + fw, pa)); } }',
        ' else { float rx = q.x - 72.0, rz = q.y - 56.0; bool ns = q.x >= 64.0, ew = q.y >= 48.0; vec3 tar = vec3(0.235, 0.235, 0.31) * (0.94 + 0.1 * step(0.55, rn(vWp.xz * 0.35))); col = tar; vec3 paint = vec3(0.86, 0.84, 0.76);',
        '  if (ns && !ew) { float e = abs(rx); col = mix(tar, paint, rb(e, 0.0, 0.10, fw) * step(0.45, fract(q.y / 6.0)) + rb(e, 4.55, 4.68, fw) * 0.7); float cr = max(step(q.y, 4.0) * step(0.8, q.y), step(44.0, q.y) * step(q.y, 47.2)); col = mix(col, paint, cr * step(e, 4.4) * step(0.5, fract(rx / 1.3))); if (e > 5.0) col = pave; col *= 1.0 - 0.5 * rb(e, 4.95, 5.18, fw); }',
        '  else if (ew && !ns) { float e = abs(rz); col = mix(tar, paint, rb(e, 0.0, 0.10, fw) * step(0.45, fract(q.x / 6.0)) + rb(e, 4.55, 4.68, fw) * 0.7); float cr = max(step(q.x, 4.0) * step(0.8, q.x), step(60.0, q.x) * step(q.x, 63.2)); col = mix(col, paint, cr * step(e, 4.4) * step(0.5, fract(rz / 1.3))); if (e > 5.0) col = pave; col *= 1.0 - 0.5 * rb(e, 4.95, 5.18, fw); }',
        '  else { if (abs(rx) > 5.0 && abs(rz) > 5.0) col = pave; } } }',
        'float sd = vWp.z - uSea; if (sd < 60.0 && sd > -200.0) { vec3 sand = mix(vec3(0.90, 0.76, 0.50), vec3(0.96, 0.84, 0.60), step(0.5, rn(vWp.xz * vec2(0.08, 0.3)))); if (!town || sd < 0.0) col = mix(sand, sand * 0.72, smoothstep(6.0, -4.0, sd)); }',
        'diffuseColor.rgb = col;'].join('\n') });
    var g = new T.PlaneGeometry(S * 2, S * 2, 1, 1); g.rotateX(-Math.PI / 2); var me = new T.Mesh(g, m); me.receiveShadow = true; me.renderOrder = 4;   // after what stands on it: most of it is hidden
    me.position.set(o.cx || 0, 0, o.cz || 0); root.add(me); return me;
  };
})();
