/* Slickwater: stream. Draws the city that city.js describes, a chunk at a time, around the camera target.

   SW.stream = { loaded, pending, ready(x, z), prime(x, z), stats }
     loaded        chunks drawn now                      pending   chunks wanted and not drawn yet
     ready(x, z)   true when the chunk under the point is drawn
     prime(x, z)   build everything within TUNING.stream.load of the point at once (start, respawn, teleport)

   How it draws. Every chunk is ONE merged, vertex-coloured mesh on SW.R.vc: ground, markings, curbs, buildings,
   lamps, traffic lights, trees and benches. Under and around the chunks sits ONE always-drawn backdrop mesh: the far ground (the
   same colours as the near ground, 12 cm lower), every building of the city as a plain box a little smaller than
   the real one (so it hides inside the detailed building once that is built), the sea, the quay, the piers, the
   moored ships and the beach. So a chunk that is not built yet is a simpler city in the haze, never a hole.
   Draw calls from this file: one per chunk in view plus the backdrop, one for the lit traffic light lenses, plus the
   chunks inside the sun's shadow box.

   Flat gameplay. The ground is flat at y = 0 for every system, so sidewalks and lots are drawn only 4 cm up and
   the "raised curb" is a 15 cm lip along the carriageway edge: it looks like a curb and nothing has to climb it.

   Buildings are drawn exactly on their city.js boxes at ground level. Above head height a few things lean out
   (awnings, cornices, eaves) or in (tower shafts, chamfers). */
(function () {
  'use strict';
  const SW = window.SW, C = SW.city, TW = SW.TUNING.world, TS = SW.TUNING.stream;
  const CH = TW.chunk, RD = TW.road, WK = TW.walk, N = TW.n, NN = N + 1, W = C.W;
  const T2 = SW.TUNING.stream2 = {
    walkY: 0.04,          // m, height sidewalks and lots are drawn at (the ground is flat for gameplay)
    curbH: 0.15,          // m, height of the curb lip
    curbW: 0.3,           // m, width of the curb lip
    decal: 0.06,          // m, how far windows and doors stand out from a wall
    farInset: 0.6,        // m, how much smaller the backdrop's building boxes are than the real ones
    farY: -0.12,          // m, height of the backdrop's ground
    seaY: -1.5,           // m, sea level below the quay
    seaOut: 1900,         // m, how far the sea is drawn past the world edge
    shoreBand: 130,       // m, width of the lighter water by the shore
    pierLen: 84,          // m, length of the south piers
    beach: 36,            // m, width of the north beach
    maxVerts: 131072      // vertices in the shared build buffers (one chunk uses about a tenth of this)
  };
  const WY = T2.walkY, DEC = T2.decal;

  // ---- palette in linear light, as [r, g, b]
  const K = {};
  function palette() { for (const k in SW.PAL) { if (SW.PAL[k].charAt(0) !== '#') continue; const c = SW.lin(SW.PAL[k]); K[k] = [c.r, c.g, c.b]; } surfaces(); }
  /* The surface kind (SW.R.SURF) each palette colour stands for, so the detail shader knows asphalt from glass. A
     colour picks its kind in col(); mix() takes the kind of the colour it is nearer to; ovr forces one (trees, roofs,
     cladding, lots). */
  const SM = new Map();
  let cs = 0, ovr = -1;
  function surfaces() {
    const S = SW.R && SW.R.SURF; if (!S) return;
    const set = (keys, v) => keys.forEach((k) => { if (K[k]) SM.set(K[k], v); });
    set(['road'], S.asphalt); set(['walk', 'curb', 'lot'], S.paving); set(['wallA', 'wallB', 'wallC', 'wallD', 'wallE', 'wallF'], S.plaster);
    set(['brick'], S.brick); set(['glass', 'glassLit'], S.glass); set(['roof'], S.roof); set(['grass'], S.grass); set(['sea', 'seaDeep'], S.water);
    set(['steel'], S.metal); set(['sun'], S.lamp); set(['tyre'], S.rubber); set(['roadLine'], S.marking); set(['sand'], S.sand);
  }
  const surfOf = (c) => { const v = SM.get(c); return v === undefined ? 0 : v; };
  const SF = () => (SW.R && SW.R.SURF) || {};

  // ---- the geometry writer: shared scratch buffers, quads and triangles, one current colour, one current transform
  const MAXV = T2.maxVerts, vp = new Float32Array(MAXV * 3), vn = new Int8Array(MAXV * 3), vcol = new Uint16Array(MAXV * 3), vs = new Uint8Array(MAXV), ix = new Uint32Array(MAXV * 2);
  const q = new Float64Array(12);
  let nv = 0, ni = 0, cr = 1, cg = 1, cb = 1, tx = 0, ty = 0, tz = 0, tc = 1, tsn = 0, tsc = 1, dropped = 0, LOW = false;
  function begin() { nv = 0; ni = 0; ovr = -1; cs = 0; xf0(); }
  function xf(x, y, z, yaw, s) { tx = x; ty = y; tz = z; tc = Math.cos(yaw); tsn = Math.sin(yaw); tsc = s || 1; }   // local +Z faces the heading yaw
  function xf0() { tx = ty = tz = 0; tc = 1; tsn = 0; tsc = 1; }
  function col(c, m) { cs = surfOf(c); if (m === undefined) m = 1; cr = c[0] * m; cg = c[1] * m; cb = c[2] * m; }
  function mix(a, b, t, m) { cs = surfOf(t < 0.5 ? a : b); if (m === undefined) m = 1; cr = (a[0] + (b[0] - a[0]) * t) * m; cg = (a[1] + (b[1] - a[1]) * t) * m; cb = (a[2] + (b[2] - a[2]) * t) * m; }
  const u16 = (v) => (v <= 0 ? 0 : v >= 1 ? 65535 : (v * 65535 + 0.5) | 0);
  function P(k, x, y, z) { k *= 3; q[k] = x; q[k + 1] = y; q[k + 2] = z; }
  /* Emit the n (3 or 4) points in q. (hx, hy, hz) is a hint: the face is wound so its normal points that way. */
  function emit(n, hx, hy, hz) {
    if (nv + n > MAXV) { dropped++; return; }
    for (let k = 0; k < n; k++) { const o = k * 3, x = q[o] * tsc, z = q[o + 2] * tsc; q[o] = tx + x * tc + z * tsn; q[o + 2] = tz - x * tsn + z * tc; q[o + 1] = ty + q[o + 1] * tsc; }
    const l = (n - 1) * 3, e1x = q[3] - q[0], e1y = q[4] - q[1], e1z = q[5] - q[2], e2x = q[l] - q[0], e2y = q[l + 1] - q[1], e2z = q[l + 2] - q[2];
    let nx = e1y * e2z - e1z * e2y, ny = e1z * e2x - e1x * e2z, nz = e1x * e2y - e1y * e2x; const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (len < 1e-10) return;
    nx /= len; ny /= len; nz /= len;
    const flip = nx * (hx * tc + hz * tsn) + ny * hy + nz * (-hx * tsn + hz * tc) < 0;
    if (flip) { nx = -nx; ny = -ny; nz = -nz; }
    const r = u16(cr), g = u16(cg), b = u16(cb), X = Math.round(nx * 127), Y = Math.round(ny * 127), Z = Math.round(nz * 127), sf = ovr >= 0 ? ovr : cs;
    for (let k = 0; k < n; k++) { const o = (nv + k) * 3, s = k * 3; vs[nv + k] = sf; vp[o] = q[s]; vp[o + 1] = q[s + 1]; vp[o + 2] = q[s + 2]; vn[o] = X; vn[o + 1] = Y; vn[o + 2] = Z; vcol[o] = r; vcol[o + 1] = g; vcol[o + 2] = b; }
    if (flip) { ix[ni++] = nv; ix[ni++] = nv + 2; ix[ni++] = nv + 1; if (n === 4) { ix[ni++] = nv; ix[ni++] = nv + 3; ix[ni++] = nv + 2; } }
    else { ix[ni++] = nv; ix[ni++] = nv + 1; ix[ni++] = nv + 2; if (n === 4) { ix[ni++] = nv; ix[ni++] = nv + 2; ix[ni++] = nv + 3; } }
    nv += n;
  }
  function recol(k, c, m) { const o = (nv - 4 + k) * 3; vcol[o] = u16(c[0] * m); vcol[o + 1] = u16(c[1] * m); vcol[o + 2] = u16(c[2] * m); }   // repaint corner k of the last quad
  function Q(ax, ay, az, bx, by, bz, cx, cy, cz, dx, dy, dz, hx, hy, hz) { P(0, ax, ay, az); P(1, bx, by, bz); P(2, cx, cy, cz); P(3, dx, dy, dz); emit(4, hx, hy, hz); }
  function TRI(ax, ay, az, bx, by, bz, cx, cy, cz, hx, hy, hz) { P(0, ax, ay, az); P(1, bx, by, bz); P(2, cx, cy, cz); emit(3, hx, hy, hz); }
  function top(x0, z0, x1, z1, y) { Q(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1, 0, 1, 0); }
  function bot(x0, z0, x1, z1, y) { Q(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z1, 0, -1, 0); }
  const NOTOP = 1, BOTTOM = 2;
  function box(x0, y0, z0, x1, y1, z1, f) {
    Q(x0, y0, z0, x1, y0, z0, x1, y1, z0, x0, y1, z0, 0, 0, -1); Q(x1, y0, z0, x1, y0, z1, x1, y1, z1, x1, y1, z0, 1, 0, 0);
    Q(x0, y0, z1, x1, y0, z1, x1, y1, z1, x0, y1, z1, 0, 0, 1); Q(x0, y0, z0, x0, y0, z1, x0, y1, z1, x0, y1, z0, -1, 0, 0);
    if (!(f & NOTOP)) top(x0, z0, x1, z1, y1); if (f & BOTTOM) bot(x0, z0, x1, z1, y0);
  }
  function frustum(r0, y0, r1, y1) {        // four sloping sides between a square of half-size r0 at y0 and one of r1 at y1
    Q(-r0, y0, -r0, r0, y0, -r0, r1, y1, -r1, -r1, y1, -r1, 0, 0.2, -1); Q(r0, y0, -r0, r0, y0, r0, r1, y1, r1, r1, y1, -r1, 1, 0.2, 0);
    Q(-r0, y0, r0, r0, y0, r0, r1, y1, r1, -r1, y1, r1, 0, 0.2, 1); Q(-r0, y0, -r0, -r0, y0, r0, -r1, y1, r1, -r1, y1, -r1, -1, 0.2, 0);
  }
  /* A wall face of the box (x0, z0)-(x1, z1): k = 0 south (-Z), 1 east (+X), 2 north (+Z), 3 west (-X). After
     face(), fr() and friends draw in the face's own (u along the wall, y up, o out from the wall) coordinates. */
  let fpx = 0, fpz = 0, fux = 0, fuz = 0, fnx = 0, fnz = 0, flen = 0;
  function face(k, x0, z0, x1, z1) {
    if (k === 0) { fpx = x1; fpz = z0; fnx = 0; fnz = -1; flen = x1 - x0; } else if (k === 1) { fpx = x1; fpz = z1; fnx = 1; fnz = 0; flen = z1 - z0; }
    else if (k === 2) { fpx = x0; fpz = z1; fnx = 0; fnz = 1; flen = x1 - x0; } else { fpx = x0; fpz = z0; fnx = -1; fnz = 0; flen = z1 - z0; }
    fux = fnz; fuz = -fnx;
  }
  function FP(k, u, y, o) { P(k, fpx + fux * u + fnx * o, y, fpz + fuz * u + fnz * o); }
  function fr(u0, y0, u1, y1, o) { FP(0, u0, y0, o); FP(1, u1, y0, o); FP(2, u1, y1, o); FP(3, u0, y1, o); emit(4, fnx, 0, fnz); }
  function fflat(u0, u1, o0, o1, y, down) { FP(0, u0, y, o0); FP(1, u1, y, o0); FP(2, u1, y, o1); FP(3, u0, y, o1); emit(4, 0, down ? -1 : 1, 0); }
  function fbox(u0, y0, u1, y1, o0, o1, f) {       // a box standing out of the face from o0 to o1
    fr(u0, y0, u1, y1, o1);
    FP(0, u0, y0, o0); FP(1, u0, y0, o1); FP(2, u0, y1, o1); FP(3, u0, y1, o0); emit(4, -fux, 0, -fuz);
    FP(0, u1, y0, o0); FP(1, u1, y0, o1); FP(2, u1, y1, o1); FP(3, u1, y1, o0); emit(4, fux, 0, fuz);
    if (!(f & NOTOP)) fflat(u0, u1, o0, o1, y1, false); if (f & BOTTOM) fflat(u0, u1, o0, o1, y0, true);
  }
  function awn(u0, u1, yw, yf, dep) {              // a sloping awning: top, underside and a valance
    FP(0, u0, yw, 0.02); FP(1, u1, yw, 0.02); FP(2, u1, yf, dep); FP(3, u0, yf, dep); emit(4, 0, 1, 0);
    FP(0, u0, yw - 0.04, 0.02); FP(1, u1, yw - 0.04, 0.02); FP(2, u1, yf - 0.04, dep); FP(3, u0, yf - 0.04, dep); emit(4, 0, -1, 0);
    fr(u0, yf - 0.32, u1, yf, dep);
  }
  /* A row of windows on the current face. With rnd the panes are glass with a few lit ones, without it they take
     the current colour. Panes whose centre is within skipW of skipC are left out (the door). */
  function frow(y0, y1, margin, bay, w, o, rnd, skipC, skipW) {
    const n = Math.floor((flen - 2 * margin) / bay); if (n < 1) return;
    const s = (flen - n * bay) / 2;
    for (let m = 0; m < n; m++) {
      const uc = s + (m + 0.5) * bay; let t = 0; if (rnd) t = rnd();
      if (skipW && Math.abs(uc - skipC) < skipW) continue;
      if (rnd) mix(K.glass, K.glassLit, t < 0.12 ? 0.7 : t * 0.3);
      fr(uc - w / 2, y0, uc + w / 2, y1, o);
    }
  }
  function flatRoof(x0, z0, x1, z1, h, pw, drop, deck) {   // a parapet in the current colour round a sunk deck
    top(x0, z0, x1, z0 + pw, h); top(x0, z1 - pw, x1, z1, h); top(x0, z0 + pw, x0 + pw, z1 - pw, h); top(x1 - pw, z0 + pw, x1, z1 - pw, h);
    const a0 = x0 + pw, a1 = x1 - pw, c0 = z0 + pw, c1 = z1 - pw, y = h - drop;
    Q(a0, y, c0, a1, y, c0, a1, h, c0, a0, h, c0, 0, 0, 1); Q(a0, y, c1, a1, y, c1, a1, h, c1, a0, h, c1, 0, 0, -1);
    Q(a0, y, c0, a0, y, c1, a0, h, c1, a0, h, c0, 1, 0, 0); Q(a1, y, c0, a1, y, c1, a1, h, c1, a1, h, c0, -1, 0, 0);
    col(deck); top(a0, c0, a1, c1, y);
  }
  function octCap(x0, z0, x1, z1, y, c) {
    if (c <= 0) { top(x0, z0, x1, z1, y); return; }
    top(x0 + c, z0, x1 - c, z1, y);
    Q(x0, y, z0 + c, x0 + c, y, z0, x0 + c, y, z1, x0, y, z1 - c, 0, 1, 0); Q(x1, y, z0 + c, x1 - c, y, z0, x1 - c, y, z1, x1, y, z1 - c, 0, 1, 0);
  }
  /* Pitched roofs. The ridge runs along X (or along Z when swap is set); o is the overhang. */
  let swap = false;
  function RP(k, a, y, c) { if (swap) P(k, c, y, a); else P(k, a, y, c); }
  function RE(n, ha, hy, hc) { if (swap) emit(n, hc, hy, ha); else emit(n, ha, hy, hc); }
  function roof(x0, z0, x1, z1, eave, h, o, alongX, hip, soffit, gableCol, roofCol) {
    swap = !alongX; const ov0 = ovr; ovr = SF().roof;
    const a0 = alongX ? x0 : z0, a1 = alongX ? x1 : z1, c0 = alongX ? z0 : x0, c1 = alongX ? z1 : x1, cm = (c0 + c1) / 2, half = (c1 - c0) / 2;
    const ye = eave - o * (h - eave) / half, ins = hip ? Math.min(half, (a1 - a0 - 1) / 2) : 0;
    col(roofCol);
    RP(0, a0 - o, ye, c0 - o); RP(1, a1 + o, ye, c0 - o); RP(2, a1 - ins + (hip ? 0 : o), h, cm); RP(3, a0 + ins - (hip ? 0 : o), h, cm); RE(4, 0, 1, -0.5);
    col(roofCol, 0.94);
    RP(0, a0 - o, ye, c1 + o); RP(1, a1 + o, ye, c1 + o); RP(2, a1 - ins + (hip ? 0 : o), h, cm); RP(3, a0 + ins - (hip ? 0 : o), h, cm); RE(4, 0, 1, 0.5);
    if (hip) {
      col(roofCol, 0.9);
      RP(0, a0 - o, ye, c0 - o); RP(1, a0 - o, ye, c1 + o); RP(2, a0 + ins, h, cm); RE(3, -0.5, 1, 0);
      RP(0, a1 + o, ye, c0 - o); RP(1, a1 + o, ye, c1 + o); RP(2, a1 - ins, h, cm); RE(3, 0.5, 1, 0);
    } else if (gableCol) {
      col(gableCol);
      RP(0, a0, eave, c0); RP(1, a0, eave, c1); RP(2, a0, h, cm); RE(3, -1, 0, 0);
      RP(0, a1, eave, c0); RP(1, a1, eave, c1); RP(2, a1, h, cm); RE(3, 1, 0, 0);
    }
    if (soffit) { mix(roofCol, K.ink, 0.35); RP(0, a0 - o, ye, c0 - o); RP(1, a1 + o, ye, c0 - o); RP(2, a1 + o, ye, c1 + o); RP(3, a0 - o, ye, c1 + o); RE(4, 0, -1, 0); }
    swap = false; ovr = ov0;
  }

  // ---- looks that the detailed chunk and the backdrop must agree on
  const RS = { rise: 0, alongX: true, hip: false };
  function roofSpec(b) {
    const w = b.x1 - b.x0, d = b.z1 - b.z0, span = Math.min(w, d);
    RS.alongX = w >= d; RS.hip = false; RS.rise = 0;
    if (b.kind === 'house') { RS.rise = Math.min(3.6, b.h * 0.36, span * 0.35); RS.hip = b.seed % 3 === 0; }
    else if (b.kind === 'warehouse' && b.wall !== 'brick') RS.rise = Math.min(2.2, b.h * 0.2);
    return RS;
  }
  const RC = [0, 0, 0];
  function roofColour(b, district) {       // returns a shared array: use it at once
    const s = (b.seed >> 3) % 4; let a = K.brick, c = K.wallD, t = 0.15;
    if (b.kind === 'warehouse') { a = K.steel; c = K.wallF; t = 0.35 + (s % 2) * 0.15; }
    else if (district === 'heights') { if (s === 1) { a = K.roof; c = K.wallE; t = 0.25; } else if (s === 2) { a = K.seaDeep; c = K.wallC; t = 0.35; } else if (s === 3) { t = 0.4; } }
    else if (s === 1) { t = 0.35; } else if (s === 2) { a = K.brick; c = K.roof; t = 0.3; }
    RC[0] = a[0] + (c[0] - a[0]) * t; RC[1] = a[1] + (c[1] - a[1]) * t; RC[2] = a[2] + (c[2] - a[2]) * t; return RC;
  }
  const LC = [0, 0, 0];
  function lotColour(district) {           // returns a shared array
    let a = K.lot, c = K.lot, t = 0;
    if (district === 'downtown') { a = K.walk; c = K.wallF; t = 0.4; } else if (district === 'oldtown') { a = K.sand; c = K.walk; t = 0.55; }
    else if (district === 'heights' || district === 'park') { a = K.grass; c = K.sand; t = district === 'park' ? 0 : 0.12; }
    LC[0] = a[0] + (c[0] - a[0]) * t; LC[1] = a[1] + (c[1] - a[1]) * t; LC[2] = a[2] + (c[2] - a[2]) * t; return LC;
  }
  function lotSurf(district) { const S = SF(); return district === 'heights' || district === 'park' ? S.grass : district === 'oldtown' ? S.sand : S.paving; }
  const FD = [0, 0, 0, 0]; let FRONT = -1;      // FRONT: a building placed by hand (sites.js) says which face has the doors
  function mainFace(x0, z0, x1, z1) {      // the face nearest the street (chunk coordinates); FD holds each face's distance
    FD[0] = z0 - RD; FD[1] = CH - x1; FD[2] = CH - z1; FD[3] = x0 - RD;
    if (FRONT >= 0) return FRONT;
    let m = 0; for (let k = 1; k < 4; k++) if (FD[k] < FD[m] - 0.01) m = k; return m;
  }

  // ---- ground
  function lip(x0, z0, x1, z1, nx, nz) {   // the curb along an edge; (nx, nz) points at the carriageway
    const h = T2.curbH, w = T2.curbW;
    col(K.curb, 0.9); Q(x0, 0, z0, x1, 0, z1, x1, h, z1, x0, h, z0, nx, 0, nz);
    col(K.curb, 1.12); Q(x0, h, z0, x1, h, z1, x1 - nx * w * 0.7, h, z1 - nz * w * 0.7, x0 - nx * w * 0.7, h, z0 - nz * w * 0.7, 0, 1, 0);
    col(K.curb); Q(x0 - nx * w * 0.7, h, z0 - nz * w * 0.7, x1 - nx * w * 0.7, h, z1 - nz * w * 0.7, x1 - nx * w * 1.2, WY, z1 - nz * w * 1.2, x0 - nx * w * 1.2, WY, z0 - nz * w * 1.2, 0, 1, 0);
  }
  function zebra(alongZ, a0, a1) {         // a crossing over a road: stripes between a0 and a1 along the road
    col(K.roadLine);
    for (let s = 0; s < 8; s++) { const c = WK + 0.75 + s * 1.18; if (alongZ) top(c, a0, c + 0.62, a1, 0.02); else top(a0, c, a1, c + 0.62, 0.02); }
  }
  function ground(ch) {
    const i = ch.i, j = ch.j, ns = j < N, ew = i < N, A = RD - WK, slabs = LOW ? 2 : 8, sl = (CH - RD) / slabs;
    // the crossroads
    col(K.road); top(0, 0, RD, RD, 0);
    for (let c = 0; c < 4; c++) {
      const sx = c & 1, sz = c >> 1, x0 = sx ? A : 0, z0 = sz ? A : 0;
      col(K.walk, 1.03); top(x0, z0, x0 + WK, z0 + WK, WY);
      if (!((sz === 0 && j === 0) || (sz === 1 && j === N))) lip(sx ? A : WK, z0, sx ? A : WK, z0 + WK, sx ? -1 : 1, 0);
      if (!((sx === 0 && i === 0) || (sx === 1 && i === N))) lip(x0, sz ? A : WK, x0 + WK, sz ? A : WK, 0, sz ? -1 : 1);
    }
    if (i === 0) { col(K.walk); top(0, WK, WK, A, WY); lip(WK, WK, WK, A, 1, 0); }           // the promenade along the world edge
    if (i === N) { col(K.walk); top(A, WK, RD, A, WY); lip(A, WK, A, A, -1, 0); }
    if (j === 0) { col(K.walk); top(WK, 0, A, WK, WY); lip(WK, WK, A, WK, 0, 1); }
    if (j === N) { col(K.walk); top(WK, A, A, RD, WY); lip(WK, A, A, A, 0, -1); }
    if (ns) {                                                                              // the north-south road
      col(K.road, 0.8); top(WK, RD, WK + 0.45, CH, 0); top(A - 0.45, RD, A, CH, 0);
      col(K.road); top(WK + 0.45, RD, A - 0.45, CH, 0);
      for (let s = 0; s < slabs; s++) { col(K.walk, s & 1 ? 1 : 0.955); top(0, RD + s * sl, WK, RD + (s + 1) * sl, WY); top(A, RD + s * sl, RD, RD + (s + 1) * sl, WY); }
      lip(WK, RD, WK, CH, 1, 0); lip(A, RD, A, CH, -1, 0);
      col(K.roadLine); for (let z = RD + 9; z < CH - 10; z += 8) top(7.91, z, 8.09, z + 3.6, 0.02);
      top(8, RD + 4.4, A - 0.45, RD + 4.9, 0.02); top(WK + 0.45, CH - 4.9, 8, CH - 4.4, 0.02);   // stop lines, each in its own lane
      zebra(true, RD + 0.9, RD + 3.7); zebra(true, CH - 3.7, CH - 0.9);
    }
    if (ew) {                                                                              // the east-west road
      col(K.road, 0.8); top(RD, WK, CH, WK + 0.45, 0); top(RD, A - 0.45, CH, A, 0);
      col(K.road); top(RD, WK + 0.45, CH, A - 0.45, 0);
      for (let s = 0; s < slabs; s++) { col(K.walk, s & 1 ? 0.955 : 1); top(RD + s * sl, 0, RD + (s + 1) * sl, WK, WY); top(RD + s * sl, A, RD + (s + 1) * sl, RD, WY); }
      lip(RD, WK, CH, WK, 0, 1); lip(RD, A, CH, A, 0, -1);
      col(K.roadLine); for (let x = RD + 9; x < CH - 10; x += 8) top(x, 7.91, x + 3.6, 8.09, 0.02);
      top(RD + 4.4, WK + 0.45, RD + 4.9, 8, 0.02); top(CH - 4.9, 8, CH - 4.4, A - 0.45, 0.02);
      zebra(false, RD + 0.9, RD + 3.7); zebra(false, CH - 3.7, CH - 0.9);
    }
    if (!ch.hasLot) return;
    // the lot: big pavers or lawn in the district's colour
    const lc = lotColour(ch.district), l0 = lc[0], l1 = lc[1], l2 = lc[2], tiles = LOW ? 2 : 4, tl = (CH - RD) / tiles;
    cs = lotSurf(ch.district);
    for (let a = 0; a < tiles; a++) for (let b = 0; b < tiles; b++) {
      const m = 0.95 + SW.hash2(ch.x + a * 7, ch.z + b * 13) * 0.08; cr = l0 * m; cg = l1 * m; cb = l2 * m;
      top(RD + a * tl, RD + b * tl, RD + (a + 1) * tl, RD + (b + 1) * tl, WY);
    }
    const m = (RD + CH) / 2;
    if (ch.district === 'park') {                                                          // paths in a cross and a small square
      mix(K.sand, K.walk, 0.25); top(m - 2, RD, m + 2, CH, WY + 0.04); top(RD, m - 2, m - 2, m + 2, WY + 0.04); top(m + 2, m - 2, CH, m + 2, WY + 0.04);
      mix(K.sand, K.wallF, 0.4); top(m - 5, m - 7, m + 5, m + 7, WY + 0.08);
      Q(m - 7, WY + 0.08, m - 5, m - 5, WY + 0.08, m - 7, m - 5, WY + 0.08, m + 7, m - 7, WY + 0.08, m + 5, 0, 1, 0);
      Q(m + 7, WY + 0.08, m - 5, m + 5, WY + 0.08, m - 7, m + 5, WY + 0.08, m + 7, m + 7, WY + 0.08, m + 5, 0, 1, 0);
      col(K.curb, 1.1); box(m - 1.6, 0, m - 1.6, m + 1.6, 0.5, m + 1.6, NOTOP); col(K.sea, 1.25); top(m - 1.6, m - 1.6, m + 1.6, m + 1.6, 0.4);   // a basin
    }
    // aprons round the buildings
    for (let k = 0; k < ch.buildings.length; k++) {
      const b = ch.buildings[k]; if (b.kind === 'container' || b.paved) continue;
      if (ch.district === 'heights') mix(K.walk, K.sand, 0.35); else mix(K.walk, K.wallF, ch.district === 'docks' ? 0 : 0.25, ch.district === 'docks' ? 0.9 : 1);
      top(Math.max(RD, b.x0 - ch.x - 1.2), Math.max(RD, b.z0 - ch.z - 1.2), Math.min(CH, b.x1 - ch.x + 1.2), Math.min(CH, b.z1 - ch.z + 1.2), WY + 0.05);
    }
    // parking bays
    for (let k = 0; k < ch.parking.length; k++) {
      const p = ch.parking[k], x = p.x - ch.x, z = p.z - ch.z, nx = ch.parking[k + 1], yard = p.kind === 'yard';
      if (!yard) { col(K.road, 1.12); top(x - 1.6, z - 3.1, x + 1.6, z + 3.1, WY + 0.04); }
      if (yard) col(K.carE, 0.95); else col(K.roadLine);
      top(x - 1.66, z - 2.75, x - 1.54, z + 2.75, WY + 0.07);
      if (!nx || Math.abs(nx.z - p.z) > 0.1 || Math.abs(nx.x - p.x - 3.2) > 0.1) top(x + 1.54, z - 2.75, x + 1.66, z + 2.75, WY + 0.07);
    }
  }

  // ---- props
  const TRUNK = [0, 0, 0];
  function mixL(a, b, t, m) { mix(a, b, t, m); cs = SF().leaf; }
  function lamp(p, ch) {
    const lx = p.x - ch.x, lz = p.z - ch.z;
    const yaw = lx < RD && lz < RD ? SW.yawTo(RD / 2 - lx, RD / 2 - lz) : lx < RD ? (lx < RD / 2 ? Math.PI / 2 : -Math.PI / 2) : (lz < RD / 2 ? 0 : Math.PI);
    xf(lx, 0, lz, yaw, 1);
    mix(K.steel, K.ink, 0.45); box(-0.15, 0, -0.15, 0.15, 0.8, 0.15, 0); box(-0.07, 0.8, -0.07, 0.07, 6.2, 0.07, 0);
    box(-0.05, 6.02, 0, 0.05, 6.14, 2.1, BOTTOM);
    mix(K.steel, K.wallF, 0.3); box(-0.2, 5.86, 1.5, 0.2, 6.02, 2.3, 0); col(K.sun, 1); bot(-0.2, 1.5, 0.2, 2.3, 5.86);
    xf0();
  }
  function tree(p, ch) {
    const lx = p.x - ch.x, lz = p.z - ch.z, s = p.s || 1, hh = SW.hash2(p.x * 3.1, p.z * 2.7);
    const palm = s < 0.75 || (s === 1 && (ch.district === 'docks' || ch.district === 'oldtown'));
    if (s === 1 && ch.district !== 'park') {                                             // a planter in a small paved square
      mix(K.walk, K.wallF, 0.55); top(lx - 5, lz - 5, lx + 5, lz + 5, WY + 0.05);
      col(K.curb, 1.1); box(lx - 1.3, 0, lz - 1.3, lx + 1.3, 0.35, lz + 1.3, NOTOP); mix(K.grass, K.sand, 0.3, 0.8); top(lx - 1.3, lz - 1.3, lx + 1.3, lz + 1.3, 0.28);
    }
    if (palm) {
      const sc = 0.95 + hh * 0.3;
      xf(lx, 0, lz, p.yaw, sc); col(TRUNK, 1.15); frustum(0.24, 0, 0.16, 2.8); frustum(0.16, 2.8, 0.12, 5.5);
      for (let k = 0; k < 6; k++) {
        xf(lx, 0, lz, p.yaw + k * 1.0472, sc);
        for (let side = 0; side < 2; side++) {
          const hy = side ? -1 : 1; mixL(K.grass, K.seaDeep, 0.3 + hh * 0.2, side ? 0.7 : 1.05 - (k & 1) * 0.12);
          Q(-0.45, 5.35, 0.1, 0.45, 5.35, 0.1, 0.42, 6.0, 1.7, -0.42, 6.0, 1.7, 0, hy, 0);
          Q(-0.42, 6.0, 1.7, 0.42, 6.0, 1.7, 0.1, 5.0, 3.2, -0.1, 5.0, 3.2, 0, hy, 0);
        }
      }
      xf0(); return;
    }
    xf(lx, 0, lz, p.yaw, s); col(TRUNK); box(-0.17, 0, -0.17, 0.17, 2.4, 0.17, NOTOP);
    mixL(K.grass, K.seaDeep, 0.2 + hh * 0.3, 0.92);
    frustum(1.1, 1.9, 2.0, 2.7); frustum(2.0, 2.7, 2.0, 3.9); frustum(2.0, 3.9, 1.3, 4.7); top(-1.3, -1.3, 1.3, 1.3, 4.7); bot(-1.1, -1.1, 1.1, 1.1, 1.9);
    xf(lx, 0, lz, p.yaw + 0.785, s); mixL(K.grass, K.seaDeep, 0.1 + hh * 0.25, 1.06);
    frustum(1.55, 3.3, 1.55, 5.0); frustum(1.55, 5.0, 0.8, 5.8); top(-0.8, -0.8, 0.8, 0.8, 5.8);
    xf0();
  }
  function bench(p, ch) {
    xf(p.x - ch.x, 0, p.z - ch.z, p.yaw, 1);
    mix(K.wallB, K.brick, 0.3); box(-0.9, 0.4, -0.25, 0.9, 0.48, 0.25, BOTTOM); box(-0.9, 0.48, -0.27, 0.9, 0.95, -0.19, 0);
    mix(K.steel, K.ink, 0.4); box(-0.8, 0, -0.2, -0.7, 0.4, 0.2, NOTOP); box(0.7, 0, -0.2, 0.8, 0.4, 0.2, NOTOP);
    xf0();
  }
  /* A traffic light: a pole on the far corner, an arm over the lane, and a head that faces the cars coming to it. The
     three lenses here are dark; the lit one is an instance drawn by signals() below. */
  const SIG = { arm: 3.1, y: 5.35, gap: 0.5, r: 0.2 };      // m: pole to the middle of the lane, height of the middle lens, lens spacing, lens radius
  function signal(p, ch) {
    xf(p.x - ch.x, 0, p.z - ch.z, SW.yawTo(-p.dx, -p.dz), 1);                  // local +Z faces the driver, so the lane is toward local -X
    mix(K.steel, K.ink, 0.55); box(-0.14, 0, -0.14, 0.14, 0.9, 0.14, NOTOP); box(-0.08, 0.9, -0.08, 0.08, 6.1, 0.08, NOTOP); box(-SIG.arm - 0.3, 5.98, -0.06, 0.08, 6.1, 0.06, 0);
    col(K.ink); box(-SIG.arm - 0.33, SIG.y - 0.82, -0.16, -SIG.arm + 0.33, SIG.y + 0.82, 0.12, 0);
    for (let k = -1; k <= 1; k++) { mix(K.ink, K.steel, 0.3); const y = SIG.y + k * SIG.gap; Q(-SIG.arm - 0.2, y - 0.2, 0.13, -SIG.arm + 0.2, y - 0.2, 0.13, -SIG.arm + 0.2, y + 0.2, 0.13, -SIG.arm - 0.2, y + 0.2, 0.13, 0, 0, 1); }
    xf0();
  }
  /* Block letters, 5 by 7, for the signs on the named places: each row's runs of lit cells are one flat quad. */
  const FONT = { A: '0E11111F111111', B: '1E11111E11111E', D: '1E11111111111E', E: '1F10101E10101F', G: '0E11101711110F', H: '1111111F111111', I: '0E04040404040E', K: '11121418141211', L: '1010101010101F', N: '11191513111111',
    O: '0E11111111110E', P: '1E11111E101010', R: '1E11111E141211', S: '0F10100E01011E', T: '1F040404040404', U: '1111111111110E', "'": '04040800000000', 4: '02060A121F0202' };
  function sign(p, ch) {
    const n = p.text.length, u = p.h * 0.62 / 7, w = (n * 6 - 1) * u, W2 = w / 2 + p.h * 0.32, h2 = p.h / 2;
    xf(p.x - ch.x, p.y, p.z - ch.z, p.yaw, 1);                                   // local +Z faces the reader and local +X runs to the reader's right
    col(K[p.bg] || K.ink); box(-W2, -h2, -0.16, W2, h2, 0, BOTTOM); mix(K[p.bg] || K.ink, K.paper, 0.55); box(-W2 - 0.06, -h2 - 0.09, -0.18, W2 + 0.06, -h2, 0.05, BOTTOM);
    mix(K.steel, K.ink, 0.4); for (let s = -1; s < 2; s += 2) box(s * W2 * 0.7 - 0.06, -h2 - 0.7, -0.14, s * W2 * 0.7 + 0.06, -h2, -0.04, NOTOP);
    for (let i = 0; i < n; i++) {
      const g = FONT[p.text[i]]; if (!g) continue;
      for (let r = 0; r < 7; r++) {
        const row = parseInt(g.substr(r * 2, 2), 16), y1 = (3.5 - r) * u; let c = 0;
        while (c < 5) { if (!(row >> (4 - c) & 1)) { c++; continue; } let e = c; while (e < 5 && (row >> (4 - e) & 1)) e++;
          const xa = -w / 2 + (i * 6 + c) * u, xb = -w / 2 + (i * 6 + e) * u; col(K[p.col] || K.paper, 1.05); Q(xa, y1 - u, 0.03, xb, y1 - u, 0.03, xb, y1, 0.03, xa, y1, 0.03, 0, 0, 1); c = e; }
      }
    }
    xf0();
  }
  function pave(p, ch) { if (p.key === 'road') col(K.road, 1.1); else mix(K[p.key] || K.walk, K.walk, 0.35); top(p.x0 - ch.x, p.z0 - ch.z, p.x1 - ch.x, p.z1 - ch.z, WY + 0.05); }
  function props(ch) { for (let k = 0; k < ch.props.length; k++) { const p = ch.props[k]; if (p.type === 'lamp') lamp(p, ch); else if (p.type === 'tree') tree(p, ch); else if (p.type === 'bench') bench(p, ch); else if (p.type === 'signal') signal(p, ch); else if (p.type === 'sign') sign(p, ch); else if (p.type === 'pave') pave(p, ch); } }

  // ---- buildings (chunk coordinates)
  const ACC = ['awning', 'accent', 'carE', 'patrolBand'];
  function roofBits(x0, z0, x1, z1, y, rnd, wc) {
    const n = 1 + ((rnd() * 2.2) | 0), w = x1 - x0, d = z1 - z0; if (w < 7 || d < 7) return;
    for (let k = 0; k < n; k++) { const x = x0 + 1.5 + rnd() * (w - 5), z = z0 + 1.5 + rnd() * (d - 4.5); mix(K.steel, K.wallF, 0.25); box(x, y, z, x + 1.8, y + 1.1, z + 1.3, 0); }
    if (rnd() < 0.6) { const x = x0 + 1.2 + rnd() * (w - 5.5), z = z0 + 1.2 + rnd() * (d - 5); mix(wc, K.roof, 0.35); box(x, y, z, x + 3, y + 2.5, z + 2.6, 0); }
  }
  function entryPath(c, wide, dist) { if (dist > 0.3 && dist < 9) { mix(K.walk, K.wallF, 0.45); fflat(c - wide, c + wide, 0, dist, WY + 0.09, false); } }

  function shop(b, x0, z0, x1, z1, h, ch) {
    const rnd = SW.rng(b.seed ^ 0x51ed), wc = K[b.wall] || K.wallA, gf = h < 7.5 ? 3.2 : 3.8, nf = Math.max(0, Math.floor((h - gf - 0.7) / 3.1)), fh = nf ? (h - gf - 0.7) / nf : 0;
    const aw = K[ACC[b.seed & 1]], shut = (b.seed >> 1) % 3 && !LOW, sc = K[ACC[(b.seed >> 4) & 1]], bay = 3 + rnd() * 0.8, main = mainFace(x0, z0, x1, z1);
    for (let k = 0; k < 4; k++) {
      face(k, x0, z0, x1, z1); const front = FD[k] < 7 || k === main;
      col(wc, k & 1 ? 0.97 : 1); fr(0, 0, flen, h - 0.45, 0);
      mix(wc, K.roof, 0.45); fr(0, 0, flen, 0.45, 0.05);
      if (front) {
        const nb = Math.max(1, Math.floor((flen - 1.2) / 4)), bw = (flen - 1.2) / nb, door = nb >> 1;
        for (let m = 0; m < nb; m++) {
          const u = 0.6 + m * bw, t = rnd();
          if (m === door) { mix(K.ink, aw, 0.35); fr(u + bw / 2 - 1, 0, u + bw / 2 + 1, 2.6, DEC + 0.02); col(K.glassLit, 0.9); fr(u + bw / 2 - 0.7, 0.12, u + bw / 2 + 0.7, 2.3, DEC + 0.06); entryPath(u + bw / 2, 1.2, FD[k]); }
          else { mix(K.glass, K.glassLit, t * 0.55); fr(u + 0.3, 0.75, u + bw - 0.3, 2.7, DEC); }
        }
        mix(K.paper, aw, 0.18); fr(0.4, 2.98, flen - 0.4, gf - 0.1, DEC + 0.03);
        const ns = Math.max(2, Math.round((flen - 0.8) / 1.7)), sw = (flen - 0.8) / ns;
        for (let s = 0; s < ns; s++) { if (s & 1) col(K.paper); else col(aw); awn(0.4 + s * sw, 0.4 + (s + 1) * sw, 2.98, 2.5, 1.35); }
        col(aw, 0.8);
        FP(0, 0.4, 2.98, 0.02); FP(1, 0.4, 2.5, 1.35); FP(2, 0.4, 2.18, 1.35); emit(3, -fux, 0, -fuz);
        FP(0, flen - 0.4, 2.98, 0.02); FP(1, flen - 0.4, 2.5, 1.35); FP(2, flen - 0.4, 2.18, 1.35); emit(3, fux, 0, fuz);
        mix(wc, K.wallF, 0.5); fr(0, gf, flen, gf + 0.22, DEC + 0.04);
      } else if (!LOW) frow(1.1, 2.5, 1.6, bay * 1.4, 1.2, DEC, rnd, 0, 0);
      if (LOW && !front) continue;
      for (let f = 0; f < nf; f++) {
        const yb = gf + 0.7 + f * fh + (fh - 1.5) * 0.4;
        if (shut) { col(sc, 0.85); frow(yb - 0.06, yb + 1.56, 1.2, bay, 2.0, DEC - 0.02, null, 0, 0); }
        frow(yb, yb + 1.5, 1.2, bay, shut ? 1.05 : 1.5, DEC + 0.03, rnd, 0, 0);
      }
    }
    mix(wc, K.wallF, 0.55); box(x0 - 0.25, h - 0.45, z0 - 0.25, x1 + 0.25, h, z1 + 0.25, NOTOP | BOTTOM);
    flatRoof(x0 - 0.25, z0 - 0.25, x1 + 0.25, z1 + 0.25, h, 0.5, 0.35, K.roof);
    roofBits(x0 + 0.5, z0 + 0.5, x1 - 0.5, z1 - 0.5, h - 0.35, rnd, wc);
  }

  function tier(x0, z0, x1, z1, y0, y1, c, style, wc, rnd, fh) {
    const nf = Math.max(1, Math.round((y1 - y0 - 0.6) / fh)), f = (y1 - y0 - 0.6) / nf;
    for (let k = 0; k < 4; k++) {
      face(k, x0, z0, x1, z1); col(wc, k & 1 ? 0.96 : 1); fr(c, y0, flen - c, y1, 0);
      if (style === 0) for (let n = 0; n < nf; n++) { const t = rnd(); mix(K.glass, K.glassLit, t < 0.14 ? 0.65 : t * 0.25); fr(c + 0.5, y0 + n * f + 1.0, flen - c - 0.5, y0 + (n + 1) * f - 0.3, DEC); }
      else if (style === 1) {
        for (let n = 0; n < nf; n++) { const t = rnd(); mix(K.glass, K.glassLit, t < 0.14 ? 0.6 : t * 0.3); fr(c + 0.35, y0 + n * f + 0.35, flen - c - 0.35, y0 + (n + 1) * f + 0.15, DEC); }
        if (!LOW) { mix(wc, K.wallF, 0.5); for (let u = c + 0.35; u < flen - c - 0.3; u += 3.2) fr(u - 0.18, y0, u + 0.18, y1, DEC + 0.09); }
      } else for (let n = 0; n < nf; n++) frow(y0 + n * f + 1.1, y0 + (n + 1) * f - 0.25, c + 0.8, 2.8, 1.9, DEC, rnd, 0, 0);
    }
    if (c > 0) {
      mix(wc, K.glass, style === 1 ? 0.6 : 0.12, 0.92);
      Q(x0 + c, y0, z0, x0, y0, z0 + c, x0, y1, z0 + c, x0 + c, y1, z0, -1, 0, -1); Q(x1 - c, y0, z0, x1, y0, z0 + c, x1, y1, z0 + c, x1 - c, y1, z0, 1, 0, -1);
      Q(x0 + c, y0, z1, x0, y0, z1 - c, x0, y1, z1 - c, x0 + c, y1, z1, -1, 0, 1); Q(x1 - c, y0, z1, x1, y0, z1 - c, x1, y1, z1 - c, x1 - c, y1, z1, 1, 0, 1);
    }
  }
  function tower(b, x0, z0, x1, z1, h, ch) {
    const rnd = SW.rng(b.seed ^ 0x7a11), wc = K[b.wall] || K.wallC, pod = Math.min(4.8, h * 0.25), fh = 3.4 + (b.seed % 5) * 0.12, main = mainFace(x0, z0, x1, z1);
    let style = b.seed % 3; if (style === 2 && (h > 30 || LOW)) style = 0;
    for (let k = 0; k < 4; k++) {                                                          // the podium, exactly on the collision box
      face(k, x0, z0, x1, z1); mix(wc, K.roof, 0.3); fr(0, 0, flen, pod, 0);
      const nb = Math.max(1, Math.floor((flen - 1) / 5)), bw = (flen - 1) / nb;
      for (let m = 0; m < nb; m++) {
        const u = 0.5 + m * bw, t = rnd();
        if (k === main && m === nb >> 1) {
          mix(K.ink, K.glass, 0.45); fr(u + 0.2, 0, u + bw - 0.2, pod - 0.8, DEC); col(K.glassLit, 0.95); fr(u + 0.5, 0.1, u + bw - 0.5, pod - 1.2, DEC + 0.05);
          mix(K.wallF, wc, 0.2); fbox(u - 0.2, pod - 0.85, u + bw + 0.2, pod - 0.6, 0, 1.9, BOTTOM); entryPath(u + bw / 2, bw / 2, FD[k]);
        } else { mix(K.glass, K.glassLit, t * 0.4); fr(u + 0.35, 0.55, u + bw - 0.35, pod - 0.95, DEC); }
      }
    }
    mix(wc, K.wallF, 0.5); box(x0 - 0.12, pod - 0.35, z0 - 0.12, x1 + 0.12, pod, z1 + 0.12, BOTTOM);
    const si = 0.6 + (b.seed % 4) * 0.3; let X0 = x0 + si, Z0 = z0 + si, X1 = x1 - si, Z1 = z1 - si, c = Math.min(X1 - X0, Z1 - Z0) > 11 ? 1.0 : 0;
    if ((b.seed >> 2) % 3 === 0 && h > 26 && Math.min(X1 - X0, Z1 - Z0) > 14) {              // a setback
      const ym = pod + (h - pod) * (0.5 + rnd() * 0.2);
      tier(X0, Z0, X1, Z1, pod, ym, c, style, wc, rnd, fh); mix(wc, K.roof, 0.45); octCap(X0, Z0, X1, Z1, ym, c);
      X0 += 2.4; Z0 += 2.4; X1 -= 2.4; Z1 -= 2.4; c *= 0.8; tier(X0, Z0, X1, Z1, ym, h, c, style, wc, rnd, fh);
    } else tier(X0, Z0, X1, Z1, pod, h, c, style, wc, rnd, fh);
    mix(wc, K.roof, 0.45); octCap(X0, Z0, X1, Z1, h, c);
    const cx = (X0 + X1) / 2, cz = (Z0 + Z1) / 2;
    if (X1 - X0 > 7 && Z1 - Z0 > 7) {
      mix(wc, K.roof, 0.3); box(X0 + 1.6, h, Z0 + 1.6, X1 - 1.6, h + 1.3, Z1 - 1.6, NOTOP); col(K.roof); top(X0 + 1.6, Z0 + 1.6, X1 - 1.6, Z1 - 1.6, h + 1.3);
      mix(K.steel, K.wallF, 0.2); box(cx - 1.8, h + 1.3, cz - 1.4, cx + 1.8, h + 3.3, cz + 1.4, 0);
    }
    if (h > 38) { col(K.steel); box(cx - 0.1, h + 1.3, cz + 1.6, cx + 0.1, h + 10, cz + 1.8, 0); col(K.danger); box(cx - 0.2, h + 10, cz + 1.5, cx + 0.2, h + 10.5, cz + 1.9, 0); }
  }

  function house(b, x0, z0, x1, z1, h, ch) {
    const rnd = SW.rng(b.seed ^ 0x40c5), wc = K[b.wall] || K.wallA, rs = roofSpec(b), eave = h - rs.rise, alongX = rs.alongX, hip = rs.hip;
    const nf = Math.max(1, Math.floor((eave - 0.2) / 2.9)), fh = eave / nf, bay = 3.2 + rnd() * 0.8, shut = b.seed % 3 !== 1 && !LOW, sc = K[ACC[(b.seed >> 4) % 4]], dc = K[ACC[(b.seed >> 6) % 4]];
    const main = mainFace(x0, z0, x1, z1);
    for (let k = 0; k < 4; k++) {
      face(k, x0, z0, x1, z1); col(wc, k & 1 ? 0.97 : 1); fr(0, 0, flen, eave, 0);
      mix(wc, K.curb, 0.5); fr(0, 0, flen, 0.4, 0.05);
      const c = flen / 2, isMain = k === main;
      if (LOW && !isMain && FD[k] > 7) continue;
      for (let f = 0; f < nf; f++) {
        const yb = f * fh + Math.min(1.0, fh - 1.9), sk = isMain && f === 0 ? 1.9 : 0;
        if (yb + 1.4 > eave - 0.15) continue;
        if (shut) { col(sc, 0.85); frow(yb - 0.05, yb + 1.45, 1.3, bay, 1.9, DEC - 0.02, null, c, sk); }
        frow(yb, yb + 1.4, 1.3, bay, shut ? 1.0 : 1.3, DEC + 0.03, rnd, c, sk);
      }
      if (isMain) {
        mix(wc, K.wallF, 0.6); fr(c - 0.85, 0, c + 0.85, 2.5, DEC); col(dc, 0.9); fr(c - 0.6, 0.18, c + 0.6, 2.3, DEC + 0.05);
        mix(K.curb, K.wallF, 0.4); fbox(c - 1.1, 0, c + 1.1, 0.18, 0, 0.9, 0);
        const rc = roofColour(b, ch.district); col(rc); awn(c - 1.3, c + 1.3, 2.95, 2.7, 1.1);
        entryPath(c, 0.8, FD[k]);
      }
    }
    const rc = roofColour(b, ch.district), r0 = rc[0], r1 = rc[1], r2 = rc[2];
    RCc[0] = r0; RCc[1] = r1; RCc[2] = r2;
    roof(x0, z0, x1, z1, eave, h, 0.45, alongX, hip, true, wc, RCc);
    const w = x1 - x0, d = z1 - z0, px = alongX ? x0 + w * (0.25 + rnd() * 0.5) : (x0 + x1) / 2 + w * 0.2, pz = alongX ? (z0 + z1) / 2 + d * 0.2 : z0 + d * (0.25 + rnd() * 0.5);
    mix(K.brick, wc, 0.25); box(px - 0.5, eave, pz - 0.5, px + 0.5, h + 0.7, pz + 0.5, 0);
  }
  const RCc = [0, 0, 0];

  function warehouse(b, x0, z0, x1, z1, h, ch) {
    const rnd = SW.rng(b.seed ^ 0x3a9e), wc = K[b.wall] || K.steel, rs = roofSpec(b), eave = h - rs.rise, alongX = rs.alongX, brick = b.wall === 'brick';
    const stripe = K[ACC[b.seed % 3]], dcol = K[ACC[(b.seed >> 3) % 4]], main = mainFace(x0, z0, x1, z1), sw = LOW ? 9 : 3;
    for (let k = 0; k < 4; k++) {
      face(k, x0, z0, x1, z1); const ns = Math.max(1, Math.round(flen / sw)), s = flen / ns;
      if (brick) { col(wc, k & 1 ? 0.95 : 1); fr(0, 0.6, flen, eave, 0); }
      else for (let m = 0; m < ns; m++) { col(wc, (m & 1 ? 1.0 : 0.9) * (k & 1 ? 0.96 : 1)); cs = SF().cladding; fr(m * s, 0.6, (m + 1) * s, eave, 0); }                 // sheet cladding
      mix(K.curb, K.lot, 0.4); fr(0, 0, flen, 0.6, 0.04);
      col(stripe, 0.95); fr(0, eave - 1.5, flen, eave - 0.8, DEC - 0.02);
      if (brick && !LOW) frow(eave - 3.6, eave - 2.0, 2, 5, 2.6, DEC, rnd, 0, 0);
      if (k === main || k === (main + 2) % 4) {
        const nd = Math.max(1, Math.min(4, Math.floor(flen / 13))), dh = Math.min(5, eave - 2.2);
        for (let m = 0; m < nd; m++) {
          const c = flen * (m + 0.5) / nd;
          mix(K.roof, K.ink, 0.3); fr(c - 3.1, 0, c + 3.1, dh + 0.35, DEC);
          for (let r = 0; r < 4; r++) { col(dcol, r & 1 ? 0.82 : 0.95); fr(c - 2.75, r * dh / 4, c + 2.75, (r + 1) * dh / 4, DEC + 0.05); }
          col(K.carE); fr(c - 3.5, 0, c - 3.25, 1.1, DEC + 0.02); fr(c + 3.25, 0, c + 3.5, 1.1, DEC + 0.02);       // guard posts painted on
        }
        if (k === main) { const u = flen / nd * 0.5 + 4.6; if (u + 1.2 < flen) { mix(K.ink, K.steel, 0.5); fr(u, 0, u + 1.1, 2.3, DEC + 0.02); } }
      }
    }
    if (brick) {
      mix(wc, K.wallF, 0.4); flatRoof(x0, z0, x1, z1, h, 0.5, 0.5, K.roof);
      const w = x1 - x0, d = z1 - z0, n = Math.max(1, Math.floor((alongX ? w : d) / 9));
      for (let m = 0; m < n; m++) {                                                        // skylights
        const t = (m + 0.5) / n, cx = alongX ? x0 + w * t : (x0 + x1) / 2, cz = alongX ? (z0 + z1) / 2 : z0 + d * t, hx = alongX ? 1.6 : w * 0.28, hz = alongX ? d * 0.28 : 1.6;
        mix(K.steel, K.wallF, 0.3); box(cx - hx, h - 0.5, cz - hz, cx + hx, h + 0.5, cz + hz, NOTOP); col(K.glassLit, 0.9); top(cx - hx, cz - hz, cx + hx, cz + hz, h + 0.5);
      }
    } else {
      const rc = roofColour(b, ch.district); RCc[0] = rc[0]; RCc[1] = rc[1]; RCc[2] = rc[2];
      roof(x0, z0, x1, z1, eave, h, 0.3, alongX, false, true, wc, RCc);
      const w = x1 - x0, d = z1 - z0, n = Math.max(1, Math.floor((alongX ? w : d) / 12));
      for (let m = 0; m < n; m++) { const t = (m + 0.5) / n, cx = alongX ? x0 + w * t : (x0 + x1) / 2, cz = alongX ? (z0 + z1) / 2 : z0 + d * t; mix(K.steel, K.ink, 0.25); box(cx - 0.7, h - 0.5, cz - 0.7, cx + 0.7, h + 0.6, cz + 0.7, 0); }
    }
  }

  const CCOL = ['carA', 'carB', 'carE', 'carF', 'carC', 'brick'];
  function container(b, x0, z0, x1, z1, h) {
    const lv = Math.max(1, Math.round(h / 2.6)), lh = h / lv, ns = LOW ? 1 : 6, s = (x1 - x0) / ns; ovr = SF().cladding;
    for (let l = 0; l < lv; l++) {
      const c = l === 0 ? (K[b.wall] || K.carA) : K[CCOL[(b.seed + l * 3) % CCOL.length]], y0 = l * lh, y1 = y0 + lh;
      for (let k = 0; k < 4; k++) {
        face(k, x0, z0, x1, z1);
        if (k & 1) { col(c, 0.8); fr(0, y0, flen, y1, 0); if (k === 1) { col(c, 1.0); fr(0.15, y0 + 0.15, flen / 2 - 0.04, y1 - 0.15, 0.04); fr(flen / 2 + 0.04, y0 + 0.15, flen - 0.15, y1 - 0.15, 0.04); } }
        else for (let m = 0; m < ns; m++) { col(c, m & 1 ? 0.88 : 1); fr(m * s, y0 + 0.04, (m + 1) * s, y1, 0); }
      }
      if (l < lv - 1) { mix(c, K.ink, 0.5); box(x0, y1 - 0.02, z0, x1, y1 + 0.04, z1, NOTOP); }
      else { col(c, 0.92); top(x0, z0, x1, z1, y1); }
    }
    ovr = -1;
  }
  // ---- the small solid things sites.js puts up: walls, hedges, crates, stands, and the roof of the evidence cage
  function fixture(b, x0, z0, x1, z1, h, ch) {
    if (b.kind === 'wall') { if (ch.district !== 'heights') mix(K.steel, K.wallF, 0.35); else mix(K.wallA, K.wallF, 0.4); box(x0, 0, z0, x1, h, z1, NOTOP); mix(K.curb, K.wallF, 0.3); box(x0 - 0.07, h, z0 - 0.07, x1 + 0.07, h + 0.12, z1 + 0.07, BOTTOM); }
    else if (b.kind === 'hedge') { mixL(K.grass, K.seaDeep, 0.3, 0.78); box(x0, 0, z0, x1, h * 0.62, z1, NOTOP); mixL(K.grass, K.seaDeep, 0.18, 0.95); box(x0 - 0.06, h * 0.62, z0 - 0.06, x1 + 0.06, h, z1 + 0.06, BOTTOM); }
    else if (b.kind === 'crate') {
      mix(K.wallB, K.brick, 0.25); box(x0 + 0.05, 0, z0 + 0.05, x1 - 0.05, h - 0.05, z1 - 0.05, 0); mix(K.wallB, K.brick, 0.45, 0.78);
      for (let k = 0; k < 4; k++) { face(k, x0 + 0.05, z0 + 0.05, x1 - 0.05, z1 - 0.05); fbox(0, 0, flen, 0.18, 0, 0.05, 0); fbox(0, h - 0.23, flen, h - 0.05, 0, 0.05, 0); fbox(0, 0.18, 0.18, h - 0.23, 0, 0.05, 0); fbox(flen - 0.18, 0.18, flen, h - 0.23, 0, 0.05, 0); }
    } else if (b.kind === 'plinth') { mix(K.wallF, K.walk, 0.4); box(x0 + 0.08, 0.12, z0 + 0.08, x1 - 0.08, h - 0.1, z1 - 0.08, NOTOP); mix(K.wallF, K.walk, 0.15); box(x0, 0, z0, x1, 0.12, z1, 0); box(x0, h - 0.1, z0, x1, h, z1, BOTTOM); }
    else if (b.kind === 'cageroof') { mix(K.steel, K.ink, 0.35); box(x0, h - 0.18, z0, x1, h, z1, BOTTOM); for (let k = 0; k < 4; k++) { const x = k & 1 ? x1 - 0.3 : x0 + 0.1, z = k > 1 ? z1 - 0.3 : z0 + 0.1; box(x, 0, z, x + 0.2, h - 0.18, z + 0.2, NOTOP); } }
  }
  const FIXTURE = { wall: 1, hedge: 1, crate: 1, plinth: 1, cageroof: 1 };
  function building(b, ch) {
    const x0 = b.x0 - ch.x, z0 = b.z0 - ch.z, x1 = b.x1 - ch.x, z1 = b.z1 - ch.z;
    if (FIXTURE[b.kind]) { fixture(b, x0, z0, x1, z1, b.h, ch); return; }
    FRONT = b.front === undefined ? -1 : b.front;
    if (b.kind === 'tower') tower(b, x0, z0, x1, z1, b.h, ch); else if (b.kind === 'house') house(b, x0, z0, x1, z1, b.h, ch);
    else if (b.kind === 'warehouse') warehouse(b, x0, z0, x1, z1, b.h, ch); else if (b.kind === 'container') container(b, x0, z0, x1, z1, b.h);
    else shop(b, x0, z0, x1, z1, b.h, ch);
    FRONT = -1;
  }

  // ---- turning the scratch buffers into a mesh
  function geometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(vp.slice(0, nv * 3), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(vn.slice(0, nv * 3), 3, true));
    g.setAttribute('color', new THREE.BufferAttribute(vcol.slice(0, nv * 3), 3, true));
    g.setAttribute('surf', new THREE.BufferAttribute(vs.slice(0, nv), 1));
    g.setIndex(new THREE.BufferAttribute(nv > 65535 ? ix.slice(0, ni) : new Uint16Array(ix.subarray(0, ni)), 1));
    return g;
  }

  // ---- the backdrop: far ground, far buildings, sea, quay, piers, ships, beach (world coordinates, one mesh)
  function seaRing(a, b, ca, ma, cbk, mb) {      // a frame of water from a metres to b metres outside the world
    const y = T2.seaY, x0 = -a, x1 = W + a, X0 = -b, X1 = W + b;
    col(ca, ma);
    Q(x0, y, x0, x1, y, x0, X1, y, X0, X0, y, X0, 0, 1, 0); recol(2, cbk, mb); recol(3, cbk, mb);
    Q(x0, y, x1, x1, y, x1, X1, y, X1, X0, y, X1, 0, 1, 0); recol(2, cbk, mb); recol(3, cbk, mb);
    Q(x0, y, x0, x0, y, x1, X0, y, X1, X0, y, X0, 0, 1, 0); recol(2, cbk, mb); recol(3, cbk, mb);
    Q(x1, y, x0, x1, y, x1, X1, y, X1, X1, y, X0, 0, 1, 0); recol(2, cbk, mb); recol(3, cbk, mb);
  }
  function ship(x, z, yaw, L, B, deck, hullC, big, seed) {
    const y0 = T2.seaY - 0.2, wl = T2.seaY + 0.9, zb = L / 2 - Math.min(L * 0.22, B * 1.3), r = SW.rng(seed);
    xf(x, 0, z, yaw, 1);
    for (let p = 0; p < 2; p++) {                                                           // boot-top band, then the hull
      const ya = p ? wl : y0, yb = p ? deck : wl; if (p) col(hullC); else col(K.brick, 0.9);
      Q(-B / 2, ya, -L / 2, B / 2, ya, -L / 2, B / 2, yb, -L / 2, -B / 2, yb, -L / 2, 0, 0, -1);
      Q(B / 2, ya, -L / 2, B / 2, ya, zb, B / 2, yb, zb, B / 2, yb, -L / 2, 1, 0, 0); Q(-B / 2, ya, -L / 2, -B / 2, ya, zb, -B / 2, yb, zb, -B / 2, yb, -L / 2, -1, 0, 0);
      Q(B / 2, ya, zb, 0, ya, L / 2, 0, yb, L / 2, B / 2, yb, zb, 1, 0, 0.5); Q(-B / 2, ya, zb, 0, ya, L / 2, 0, yb, L / 2, -B / 2, yb, zb, -1, 0, 0.5);
    }
    mix(K.wallF, K.steel, 0.35); top(-B / 2, -L / 2, B / 2, zb, deck); TRI(-B / 2, deck, zb, B / 2, deck, zb, 0, deck, L / 2, 0, 1, 0);
    const sl = big ? L * 0.16 : L * 0.3, s0 = -L / 2 + (big ? 2 : L * 0.2), sh = big ? 9 : 2.6, sw = B * 0.42;         // the house aft
    col(K.wallF); box(-sw, deck, s0, sw, deck + sh, s0 + sl, 0);
    col(K.glass, 1.1); Q(-sw + 0.3, deck + sh - 1.6, s0 + sl + 0.05, sw - 0.3, deck + sh - 1.6, s0 + sl + 0.05, sw - 0.3, deck + sh - 0.5, s0 + sl + 0.05, -sw + 0.3, deck + sh - 0.5, s0 + sl + 0.05, 0, 0, 1);
    if (big) for (let f = 1; f < 3; f++) { col(K.glass, 1.0); Q(-sw + 0.3, deck + f * 2.6, s0 + sl + 0.05, sw - 0.3, deck + f * 2.6, s0 + sl + 0.05, sw - 0.3, deck + f * 2.6 + 1, s0 + sl + 0.05, -sw + 0.3, deck + f * 2.6 + 1, s0 + sl + 0.05, 0, 0, 1); }
    const fw = big ? 1.6 : 0.6, fz = s0 + sl * 0.35;
    col(K.accent); box(-fw, deck + sh, fz - fw, fw, deck + sh + (big ? 4 : 1.6), fz + fw, NOTOP); col(K.ink, 1.5); box(-fw - 0.05, deck + sh + (big ? 4 : 1.6), fz - fw - 0.05, fw + 0.05, deck + sh + (big ? 4.8 : 2), fz + fw + 0.05, 0);
    if (big) {                                                                              // boxes on deck
      const z0 = s0 + sl + 3, rows = Math.floor((zb - 2 - z0) / 6.5), cols = Math.floor((B - 1.5) / 2.7), cw = 2.5;
      for (let a = 0; a < rows; a++) for (let c = 0; c < cols; c++) {
        const n = (r() * 3.4) | 0; if (!n) continue;
        const cx = -cols * 2.7 / 2 + c * 2.7 + 0.1, cz = z0 + a * 6.5;
        col(K[CCOL[(r() * CCOL.length) | 0]], 0.85 + r() * 0.2); box(cx, deck, cz, cx + cw, deck + n * 2.6, cz + 6.1, 0);
      }
    } else { col(K.steel, 0.8); box(-0.1, deck + sh, s0 + sl - 0.5, 0.1, deck + sh + 3.5, s0 + sl - 0.3, 0); }
    xf0();
  }
  function crane(x, z, yaw, c) {
    xf(x, 0, z, yaw, 1); col(c);
    for (let a = -1; a < 2; a += 2) for (let b = -1; b < 2; b += 2) box(a * 4.4 - 0.45, 0.25, b * 4 - 0.45, a * 4.4 + 0.45, 21, b * 4 + 0.45, NOTOP);
    box(-5.2, 21, -4.8, 5.2, 22.4, 4.8, BOTTOM); col(c, 0.85); box(-1.1, 22.4, -4.2, 1.1, 24.2, 26, BOTTOM);            // the boom reaches over the water
    box(-0.5, 22.4, -12, 0.5, 23.6, -4.2, BOTTOM); mix(K.wallF, K.steel, 0.3); box(-1.5, 18.6, 3, 1.5, 21, 6.2, BOTTOM);
    mix(K.steel, K.ink, 0.5); box(-0.12, 12, 17.9, 0.12, 22.4, 18.1, 0); box(-1.3, 11.2, 16.8, 1.3, 12, 19.2, BOTTOM);
    col(c, 0.7); box(-0.35, 24.2, -1, 0.35, 30, -0.3, 0);
    xf0();
  }
  function sailboat(x, z, yaw, sailC) {
    xf(x, 0, z, yaw, 1); const y0 = T2.seaY - 0.1, d = T2.seaY + 0.7;
    col(K.wallF); Q(-1.2, y0, -3.5, 1.2, y0, -3.5, 1.2, d, -3.5, -1.2, d, -3.5, 0, 0, -1);
    Q(1.2, y0, -3.5, 1.2, y0, 1.5, 1.2, d, 1.5, 1.2, d, -3.5, 1, 0, 0); Q(-1.2, y0, -3.5, -1.2, y0, 1.5, -1.2, d, 1.5, -1.2, d, -3.5, -1, 0, 0);
    Q(1.2, y0, 1.5, 0, y0, 4, 0, d, 4, 1.2, d, 1.5, 1, 0, 0.5); Q(-1.2, y0, 1.5, 0, y0, 4, 0, d, 4, -1.2, d, 1.5, -1, 0, 0.5);
    mix(K.wallB, K.sand, 0.4); top(-1.2, -3.5, 1.2, 1.5, d); TRI(-1.2, d, 1.5, 1.2, d, 1.5, 0, d, 4, 0, 1, 0);
    col(K.steel); box(-0.06, d, 0.2, 0.06, d + 8, 0.32, 0);
    col(sailC); TRI(0, d + 0.9, 0.1, 0, d + 7.8, 0.2, 0, d + 0.9, -3.3, 1, 0, 0); TRI(0, d + 0.9, 0.1, 0, d + 7.8, 0.2, 0, d + 0.9, -3.3, -1, 0, 0);
    col(K.wallF, 0.95); TRI(0, d + 0.7, 0.45, 0, d + 6.6, 0.35, 0, d + 0.7, 3.6, 1, 0, 0); TRI(0, d + 0.7, 0.45, 0, d + 6.6, 0.35, 0, d + 0.7, 3.6, -1, 0, 0);
    xf0();
  }
  function backdrop() {
    begin();
    const FY = T2.farY, FI = T2.farInset, A = RD - WK, SY = T2.seaY;
    for (let n = 0; n < C.chunks.length; n++) {                                             // far ground: tiles side by side, never stacked
      const ch = C.chunks[n], x = ch.x, z = ch.z;
      col(K.road); top(x, z, x + RD, z + RD, FY);
      if (ch.j < N) { col(K.walk, 0.98); top(x, z + RD, x + WK, z + CH, FY); top(x + A, z + RD, x + RD, z + CH, FY); col(K.road, 0.98); top(x + WK, z + RD, x + A, z + CH, FY); }
      if (ch.i < N) { col(K.walk, 0.98); top(x + RD, z, x + CH, z + WK, FY); top(x + RD, z + A, x + CH, z + RD, FY); col(K.road, 0.98); top(x + RD, z + WK, x + CH, z + A, FY); }
      if (ch.hasLot) { col(lotColour(ch.district)); cs = lotSurf(ch.district); top(x + RD, z + RD, x + CH, z + CH, FY); }
    }
    for (let n = 0; n < C.chunks.length; n++) {                                             // far buildings: plain boxes inside the real ones
      const ch = C.chunks[n];
      for (let k = 0; k < ch.buildings.length; k++) {
        const b = ch.buildings[k]; if (b.thin) continue;
        const wc = K[b.wall] || K.wallA, rs = roofSpec(b), fi = b.kind === 'container' ? 0.15 : b.kind === 'tower' ? 2.4 : FI;
        const x0 = b.x0 + fi, z0 = b.z0 + fi, x1 = b.x1 - fi, z1 = b.z1 - fi, hh = b.h - rs.rise - (b.kind === 'container' ? 0.1 : 0.6);
        if (x1 - x0 < 0.5 || z1 - z0 < 0.5) continue;
        if (b.kind === 'tower') mix(wc, K.glass, 0.3); else col(wc, 0.97);
        box(x0, FY, z0, x1, hh, z1, NOTOP);
        if (rs.rise > 0) { const rc = roofColour(b, ch.district); RCc[0] = rc[0]; RCc[1] = rc[1]; RCc[2] = rc[2]; roof(x0, z0, x1, z1, hh, b.h - 0.6, 0, rs.alongX, rs.hip, false, wc, RCc); }
        else { if (b.kind === 'container') col(wc, 0.9); else col(K.roof); top(x0, z0, x1, z1, hh); }
      }
    }
    // the quay: a low sea wall on the west, east and south, with the face going down into the water
    const q0 = -0.7, q1 = W + 0.7;
    mix(K.wallF, K.curb, 0.35); box(q0, FY, q0, 0, 0.5, q1, 0); box(W, FY, q0, q1, 0.5, q1, 0); box(0, FY, q0, W, 0.5, 0, 0); box(0, FY, W, W, 0.5, q1, 0);
    for (let p = 0; p < 2; p++) {
      const ya = p ? SY - 0.4 : SY + 0.5, yb = p ? SY + 0.5 : FY; if (p) mix(K.curb, K.seaDeep, 0.6, 0.8); else mix(K.curb, K.roof, 0.3);
      Q(q0, ya, q0, q0, ya, q1, q0, yb, q1, q0, yb, q0, -1, 0, 0); Q(q1, ya, q0, q1, ya, q1, q1, yb, q1, q1, yb, q0, 1, 0, 0); Q(q0, ya, q0, q1, ya, q0, q1, yb, q0, q0, yb, q0, 0, 0, -1);
    }
    for (let x = 12; x < W; x += 24) { col(K.carE, 0.95); box(x - 0.22, 0.5, -0.57, x + 0.22, 0.95, -0.13, 0); mix(K.steel, K.ink, 0.5); box(x - 0.3, 0.95, -0.65, x + 0.3, 1.05, -0.05, BOTTOM); }      // bollards
    for (let x = 30; x < W; x += 48) { col(K.tyre, 1.6); box(x - 0.6, SY + 0.3, q0 - 0.3, x + 0.6, FY - 0.2, q0, BOTTOM); }                                                                   // fenders
    // the piers on the south side, with cranes and moored ships
    const PL = T2.pierLen, piers = [1, 3, 4, 6, 8];
    for (let n = 0; n < piers.length; n++) {
      const cx = piers[n] * CH + RD + 40, len = PL - (n % 2) * 22, hw = 6;
      for (let s = 0; s < 7; s++) { const za = q0 - len * (s + 1) / 7, zb = q0 - len * s / 7; mix(K.lot, K.wallB, 0.35, s & 1 ? 1 : 0.93); top(cx - hw, za, cx + hw, zb, 0.3); }
      mix(K.curb, K.roof, 0.4); Q(cx - hw, -0.4, q0 - len, cx + hw, -0.4, q0 - len, cx + hw, 0.3, q0 - len, cx - hw, 0.3, q0 - len, 0, 0, -1);
      Q(cx - hw, -0.4, q0 - len, cx - hw, -0.4, q0, cx - hw, 0.3, q0, cx - hw, 0.3, q0 - len, -1, 0, 0); Q(cx + hw, -0.4, q0 - len, cx + hw, -0.4, q0, cx + hw, 0.3, q0, cx + hw, 0.3, q0 - len, 1, 0, 0);
      bot(cx - hw, q0 - len, cx + hw, q0, -0.4);
      col(K.carE, 0.95); box(cx - hw, 0.3, q0 - len, cx - hw + 0.3, 0.5, q0, 0); box(cx + hw - 0.3, 0.3, q0 - len, cx + hw, 0.5, q0, 0);
      mix(K.curb, K.ink, 0.45); for (let z = q0 - 5; z > q0 - len; z -= 13) { box(cx - hw + 0.4, SY - 0.4, z - 0.4, cx - hw + 1.2, -0.4, z + 0.4, NOTOP); box(cx + hw - 1.2, SY - 0.4, z - 0.4, cx + hw - 0.4, -0.4, z + 0.4, NOTOP); }
    }
    crane(4 * CH + RD + 40, q0 - 30, Math.PI / 2, K.carE); crane(4 * CH + RD + 40, q0 - 62, Math.PI / 2, K.carE); crane(6 * CH + RD + 40, q0 - 36, -Math.PI / 2, K.carA);
    ship(4 * CH + RD + 40 + 6 + 9.5, q0 - 46, Math.PI, 78, 15, 3.6, K.patrolBand, true, 4107);
    ship(6 * CH + RD + 40 - 6 - 8, q0 - 40, 0, 62, 13, 3.2, K.carD, true, 977);
    ship(1 * CH + RD + 40 + 6 + 4, q0 - 30, Math.PI, 19, 6, 1.4, K.carA, false, 31);
    ship(8 * CH + RD + 40 - 6 - 3.6, q0 - 24, 0.05, 16, 5.4, 1.3, K.carB, false, 57);
    ship(3 * CH + RD + 40 + 6 + 3.8, q0 - 34, Math.PI, 17, 5.6, 1.3, K.carE, false, 83);
    // the north beach: sand running down from the wall, with parasols
    const BW = T2.beach;
    col(K.sand); Q(q0, 0.25, q1, q1, 0.25, q1, q1, SY + 0.25, q1 + BW * 0.7, q0, SY + 0.25, q1 + BW * 0.7, 0, 1, 0);
    mix(K.sand, K.sea, 0.35, 0.9); Q(q0, SY + 0.25, q1 + BW * 0.7, q1, SY + 0.25, q1 + BW * 0.7, q1, SY - 0.3, q1 + BW, q0, SY - 0.3, q1 + BW, 0, 1, 0);
    const r = SW.rng(7711);
    for (let x = 20; x < W - 10; x += 9 + r() * 22) {
      const z = q1 + 4 + r() * 12, y = 0.25 - (z - q1) / (BW * 0.7) * (0.25 - SY - 0.25), c = K[ACC[(r() * 3) | 0]];
      col(K.wallF); box(x - 0.05, y, z - 0.05, x + 0.05, y + 2.3, z + 0.05, NOTOP);
      for (let s = 0; s < 4; s++) {
        const a0 = s * 1.5708 + 0.4, a1 = a0 + 1.5708; if (s & 1) col(K.paper); else col(c);
        for (let side = 0; side < 2; side++) TRI(x, y + 2.75, z, x + Math.cos(a0) * 1.7, y + 2.15, z + Math.sin(a0) * 1.7, x + Math.cos(a1) * 1.7, y + 2.15, z + Math.sin(a1) * 1.7, 0, side ? -1 : 1, 0);
      }
    }
    // boats out on the water
    const sr = SW.rng(5521);
    for (let n = 0; n < 9; n++) {
      const side = n % 3, t = 60 + sr() * (W - 120), o = 45 + sr() * 110;
      sailboat(side === 0 ? -o : side === 1 ? W + o : t, side === 2 ? W + BW + o : t, sr() * 6.28, K[ACC[n % 3]]);
    }
    // the sea last, so everything else is drawn in front of it first
    seaRing(0.7, T2.shoreBand, K.sea, 1.12, K.seaDeep, 1.05); seaRing(T2.shoreBand, T2.seaOut, K.seaDeep, 1.05, K.seaDeep, 0.95);
    const g = geometry(), m = new THREE.Mesh(g, SW.R.vc);
    m.frustumCulled = false; m.matrixAutoUpdate = false; m.name = 'sw-backdrop'; S.stats.backdropTris = ni / 3;
    SW.R.scene.add(m); return m;
  }

  // ---- streaming
  const S = SW.stream = { loaded: 0, pending: 0, stats: { builds: 0, ms: 0, maxChunkMs: 0, maxStepMs: 0, maxStepKind: 0, tris: 0, maxTris: 0, dropped: 0, backdropTris: 0 } };
  const meshes = new Array(NN * NN).fill(null);
  let job = -1, jobStep = 0, jobMs = 0, lastI = -99, lastJ = -99, wantPrime = true, far = null;
  const cheb = (n, ci, cj) => Math.max(Math.abs((n % NN) - ci), Math.abs(((n / NN) | 0) - cj));
  function unload(n) { const m = meshes[n]; if (!m) return; SW.R.scene.remove(m); m.geometry.dispose(); meshes[n] = null; S.loaded--; }
  function finish(n) {
    const ch = C.chunks[n], g = geometry(); let hmax = 8;
    for (let k = 0; k < ch.buildings.length; k++) if (ch.buildings[k].h > hmax) hmax = ch.buildings[k].h;
    hmax += 11; g.boundingSphere = new THREE.Sphere(new THREE.Vector3(CH / 2, hmax / 2, CH / 2), Math.sqrt(CH * CH / 2 + hmax * hmax / 4) + 4);
    const m = new THREE.Mesh(g, SW.R.vc);
    m.position.set(ch.x, 0, ch.z); m.matrixAutoUpdate = false; m.updateMatrix(); m.castShadow = !SW.low; m.receiveShadow = !SW.low; m.name = 'sw-chunk';
    SW.R.scene.add(m); meshes[n] = m; S.loaded++;
    const st = S.stats; st.builds++; st.ms += jobMs; if (jobMs > st.maxChunkMs) st.maxChunkMs = jobMs; st.tris += ni / 3; if (ni / 3 > st.maxTris) st.maxTris = ni / 3; st.dropped = dropped;
  }
  /* One resumable piece of the current job: the ground, then one building a step, then the props, then the mesh. */
  function stepJob() {
    const ch = C.chunks[job], nb = ch.buildings.length, t0 = performance.now();
    if (jobStep === 0) { LOW = SW.low; begin(); jobMs = 0; ground(ch); }
    else if (jobStep <= nb) building(ch.buildings[jobStep - 1], ch);
    else if (jobStep === nb + 1) props(ch);
    else { finish(job); const dt = performance.now() - t0; jobMs += dt; if (dt > S.stats.maxStepMs) { S.stats.maxStepMs = dt; S.stats.maxStepKind = 3; } job = -1; return; }
    jobStep++; const dt = performance.now() - t0; jobMs += dt; if (dt > S.stats.maxStepMs) { S.stats.maxStepMs = dt; S.stats.maxStepKind = jobStep === 1 ? 0 : jobStep <= nb + 1 ? 1 : 2; }
  }
  function buildNow(n) { if (meshes[n]) return; job = n; jobStep = 0; while (job >= 0) stepJob(); }
  function rescan(ci, cj) {
    let pend = 0;
    for (let n = 0; n < meshes.length; n++) { const d = cheb(n, ci, cj); if (meshes[n]) { if (d > TS.keep) unload(n); } else if (d <= TS.load) pend++; }
    if (job >= 0 && cheb(job, ci, cj) > TS.keep) job = -1;
    S.pending = pend;
  }
  function pick(x, z, ci, cj) {              // the nearest wanted chunk that is not drawn
    let best = -1, bd = 1e30;
    for (let j = Math.max(0, cj - TS.load); j <= Math.min(N, cj + TS.load); j++) for (let i = Math.max(0, ci - TS.load); i <= Math.min(N, ci + TS.load); i++) {
      const n = i + j * NN; if (meshes[n]) continue;
      const d = SW.dist2(x, z, i * CH + CH / 2, j * CH + CH / 2); if (d < bd) { bd = d; best = n; }
    }
    return best;
  }
  const ci_ = (x) => SW.clamp(Math.floor(x / CH), 0, N);
  function target() { return SW.player && SW.player.pos ? SW.player.pos : SW.R.camera.position; }
  S.ready = (x, z) => { const ch = C.chunkAt(x, z); return !ch || !!meshes[ch.i + ch.j * NN]; };
  S.prime = (x, z) => {
    if (!far) return;
    const ci = ci_(x), cj = ci_(z); job = -1; lastI = ci; lastJ = cj; rescan(ci, cj);
    for (let j = Math.max(0, cj - TS.load); j <= Math.min(N, cj + TS.load); j++) for (let i = Math.max(0, ci - TS.load); i <= Math.min(N, ci + TS.load); i++) buildNow(i + j * NN);
    S.pending = 0;
  };
  // ---- the lit lens of every traffic light near the target: one InstancedMesh, written again only when a light changes
  const LENS = { mesh: null, max: 4 * (2 * TS.load + 1) * (2 * TS.load + 1), key: -1, at: -9, n: -1, m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3(1, 1, 1), up: new THREE.Vector3(0, 1, 0), col: null };
  function lensInit() {
    LENS.mesh = new THREE.InstancedMesh(new THREE.CircleGeometry(SIG.r, 10), new THREE.MeshBasicMaterial({ color: 0xffffff }), LENS.max);
    LENS.col = { red: SW.lin(SW.PAL.danger), amber: SW.lin(SW.PAL.amber), green: SW.lin(SW.PAL.ok) };
    LENS.mesh.setColorAt(0, LENS.col.red); LENS.mesh.count = 0; LENS.mesh.frustumCulled = false; LENS.mesh.name = 'sw-signals'; SW.R.scene.add(LENS.mesh);
  }
  function signals(ci, cj) {
    if (!LENS.mesh || (Math.abs(SW.time - LENS.at) < 0.1 && LENS.n === S.loaded)) return; LENS.at = SW.time; LENS.n = S.loaded;
    let n = 0, key = ci * 31 + cj * 977 + 7;
    for (let pass = 0; pass < 2; pass++) {                                  // first see whether anything changed, then write
      if (pass) { if (key === LENS.key) return; LENS.key = key; }
      n = 0;
      for (let j = Math.max(1, cj - TS.load); j <= Math.min(N - 1, cj + TS.load); j++) for (let i = Math.max(1, ci - TS.load); i <= Math.min(N - 1, ci + TS.load); i++) {
        if (!meshes[i + j * NN]) continue;                                   // its poles are not drawn yet
        const ps = C.chunks[i + j * NN].props;
        for (let k = 0; k < ps.length; k++) {
          const p = ps[k]; if (p.type !== 'signal') continue;
          const st = C.light(C.edge(i - p.dx + (j - p.dz) * NN, i + j * NN), SW.time), y = st === 'red' ? 1 : st === 'amber' ? 0 : -1;
          if (!pass) { key = (key * 33 + y + 2 + k * 5 + i * 7 + j * 11) | 0; continue; }
          LENS.q.setFromAxisAngle(LENS.up, SW.yawTo(-p.dx, -p.dz)); LENS.p.set(p.x + p.dz * SIG.arm - p.dx * 0.15, SIG.y + y * SIG.gap, p.z - p.dx * SIG.arm - p.dz * 0.15);
          LENS.m.compose(LENS.p, LENS.q, LENS.s); LENS.mesh.setMatrixAt(n, LENS.m); LENS.mesh.setColorAt(n, LENS.col[st]); n++;
        }
      }
    }
    LENS.mesh.count = n; LENS.mesh.instanceMatrix.needsUpdate = true; LENS.mesh.instanceColor.needsUpdate = true;
  }
  function frame() {
    const p = target(), ci = ci_(p.x), cj = ci_(p.z);
    signals(ci, cj);
    if (wantPrime) { wantPrime = false; S.prime(p.x, p.z); return; }
    if (ci !== lastI || cj !== lastJ) { lastI = ci; lastJ = cj; rescan(ci, cj); }
    if (!S.pending && job < 0) return;
    const under = ci + cj * NN;
    if (!meshes[under]) {                                                                 // a jump nobody primed: no hole under the camera
      job = -1;
      for (let j = Math.max(0, cj - 1); j <= Math.min(N, cj + 1); j++) for (let i = Math.max(0, ci - 1); i <= Math.min(N, ci + 1); i++) buildNow(i + j * NN);
      rescan(ci, cj); return;
    }
    const t0 = performance.now();
    do {
      if (job < 0) { job = pick(p.x, p.z, ci, cj); if (job < 0) { S.pending = 0; break; } jobStep = 0; }
      stepJob(); if (job < 0) S.pending--;
    } while (performance.now() - t0 < TS.msPerFrame);
  }
  function init() {
    palette(); TRUNK[0] = K.skinC[0] * 0.6 + K.roof[0] * 0.4; TRUNK[1] = K.skinC[1] * 0.6 + K.roof[1] * 0.4; TRUNK[2] = K.skinC[2] * 0.6 + K.roof[2] * 0.4;
    LOW = SW.low; far = backdrop(); lensInit(); wantPrime = true;
  }
  SW.on('game:start', () => { wantPrime = true; });
  SW.on('respawn', () => { wantPrime = true; });
  SW.system({ name: 'stream', order: 70, init: init, reset: () => { wantPrime = true; }, frame: frame });
})();
