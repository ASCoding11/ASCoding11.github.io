/*
 * Starving Trials: the photo-real contenders. The body under the clothes' extras (tunic or shirt, sleeves, trousers, boots,
 * hands) and the face, neck and ears are those of the site's shared people (../../peoplekit: Microsoft Rocketbox avatars,
 * MIT), fitted to this game's own figure. Everything else body.js makes stays as it was and goes over them: the tunic's
 * skirt, belt, buckle and pouch, bracers, boot cuffs, strap, scarf, hood, shoulder guard, the signs a bot's kind wears,
 * the hair in its ten styles and the headwear, and so do the bones and the way they are posed. Nothing about how the
 * game plays knows which body is drawn.
 *
 * HOW. An avatar is modelled with its arms out on its own skeleton. part() takes each of its joints to where body.js's
 * bind pose has it (arms straight out, fingers straight) and brings its width to body.js's figure, which is what the
 * straps, the hood, the skirt and the Locker's gear are cut to. What comes out is added to the same Builder as the rest,
 * with the same colour regions, so wounds, dirt, soaking, bandages and the Locker work on it as before. Its picture only
 * gives the light and shade of the cloth (the creases) and the normal map its folds; the colours are the contender's own.
 * A face is the avatar's picture, tinted to the skin picked, its painted hair, brows and irises recoloured, and beards,
 * face marks and a hunter's paint painted on it by the shader (SHADE below).
 *
 * IF THE FILES DON'T COME in 12 seconds (or ?coded), HK.Real.on stays false and everybody is made in code, as before.
 */
(function () {
  'use strict';
  const HK = window.HK, T = window.THREE, R = HK.Real = { on: false };
  const clamp = HK.clamp, lerp = HK.lerp, smooth = HK.smooth;
  // long sleeves, bare arms (its forearms are skin), and the slight build's
  const LONG = 'work', BARE = 'rolled', SLIM = 'jacketf';
  // faces by build: [name, which of the skin swatches it suits best is worked out from its own tone]
  const HEADS = [['fair', 'crop', 'short', 'stubble', 'suit', 'h_curly'], ['sheriff', 'coatf', 'knit', 'leatherf']];

  let asked = null, late = false;
  R.load = function () {
    if (asked) return asked;
    const RP = window.RealPeople;
    if (!RP || /[?&]coded\b/.test(location.search)) return (asked = Promise.resolve(false));
    const small = HK.phone || HK.settings.quality === 'low';
    const got = RP.load({ bodies: [LONG, BARE, SLIM], heads: HEADS[0].concat(HEADS[1]), small: small ? true : 'heads' })
      .then(() => (R.on = !late), e => { console.warn('the photo-real contenders did not load, so the built ones are used', e); return false; });
    return (asked = Promise.race([got, new Promise(ok => setTimeout(() => { late = true; ok(false); }, 12000))]));
  };

  // ------------------------------------------------------------------ a body, fitted
  const V = (x, y, z) => new T.Vector3(x, y, z);
  // a frame: its x along u, its z as near to w as is square to u
  function frame(u, w) {
    const x = u.clone().normalize(), z = w.clone().addScaledVector(x, -w.dot(x)).normalize(), y = z.clone().cross(x);
    return new T.Matrix4().makeBasis(x, y, z);
  }
  // takes a segment from a (toward b, its side w) of the avatar to c (along u, side v) of the figure: stretched along it
  // by `long`, across it by `wide`
  function seg(a, b, w, c, u, v, long, wide) {
    const from = frame(b.clone().sub(a), w), to = frame(u, v);
    return new T.Matrix4().makeTranslation(c.x, c.y, c.z).multiply(to).multiply(new T.Matrix4().makeScale(long, wide, wide)).multiply(from.transpose()).multiply(new T.Matrix4().makeTranslation(-a.x, -a.y, -a.z));
  }
  const line = (L, v) => { let i = 0; while (i < L.length - 2 && v > L[i + 1][0]) i++; const a = L[i], b = L[i + 1]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); };
  const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));

  // the arm's half thickness along it (body.js's sections), from the shoulder joint out
  const ARM = [[-0.04, 0.035], [0, 0.062], [0.07, 0.062], [0.17, 0.057], [0.225, 0.05], [0.285, 0.047], [0.325, 0.051], [0.358, 0.05], [0.43, 0.044], [0.498, 0.035], [0.53, 0.032], [0.57, 0.032]];
  // the leg's, down from the hip joint: half width, half depth, how far forward
  const LEG = [[-0.07, 0.07, 0.085, 0], [0, 0.088, 0.1, 0], [0.1, 0.088, 0.097, 0.004], [0.25, 0.079, 0.087, 0.008], [0.38, 0.063, 0.067, 0.004], [0.445, 0.058, 0.063, 0.008], [0.5, 0.059, 0.066, -0.006], [0.545, 0.062, 0.071, -0.013], [0.63, 0.06, 0.069, -0.013], [0.72, 0.05, 0.056, -0.008], [0.82, 0.044, 0.05, -0.002], [0.9, 0.046, 0.054, 0]];
  const legAt = t => { let i = 0; while (i < LEG.length - 2 && t > LEG[i + 1][0]) i++; const a = LEG[i], b = LEG[i + 1], k = clamp((t - a[0]) / (b[0] - a[0]), 0, 1); return [lerp(a[1], b[1], k), lerp(a[2], b[2], k), lerp(a[3], b[3], k)]; };
  // where the colour changes: up the arm from the shoulder joint, and up the body
  // (where the sleeve is set in: a line from the top of the shoulder down to the armpit and under it; above 0 is the arm)
  const armhole = (x, y) => Math.abs(x) - 0.176 - 0.2 * (y - 1.44) - 3 * Math.max(0, 1.345 - y);
  const ARM_CUTS = [0.105, 0.132, 0.158, 0.181, 0.358, 0.5], BODY_CUTS = [0.33, 0.985];

  // how far the skirt stands off the hips at each height
  const SKIRT = [[0.842, 0.03], [0.9, 0.021], [0.925, 0.0165], [0.95, 0.012], [0.975, 0.008], [1.0, 0.006], [1.035, 0.008], [1.07, 0.02]];

  const made = {};
  // the avatar `key` at detail `lod`, fitted to the figure of `build` (0 broad, 1 slight): { P, N, U, W (per corner its
  // [avatar bone, weight] list), skin, arm, leg, hand (how much of each), I }
  function part(key, build, lod) {
    const id = key + build + lod; if (made[id]) return made[id];
    const t = window.RealPeople.body[key], fit = HK.Body.fit, at = t.made, G = t.geo.Body, a = G.attributes, ix = (lod ? t.geo['LOD' + lod] : G).index;
    const names = t.joints.map(j => j.name), M = [], Z = V(0, 0, 1), Y = V(0, 1, 0), S = 1.1, BH = fit.hands(S);
    // ---- the arms and hands: each joint's segment taken to the figure's
    for (const n of names) {
      const f = /^([timrp])([123])([LR])$/.exec(n), side = n.slice(-1), sg = side === 'R' ? -1 : 1, arm = /^(sh|el|ha)[LR]$/.test(n);
      if (!arm && !f) { M.push(null); continue; }
      const out = V(sg, 0, 0), thumbSide = at['i1' + side].clone().sub(at['p1' + side]);
      if (n[0] === 's' && arm) M.push(seg(at[n], at['el' + side], Z, V(sg * 0.185, 1.44, 0), out, Z, 0.285 / at[n].distanceTo(at['el' + side]), 1.04));
      else if (n[0] === 'e') M.push(seg(at[n], at['ha' + side], Z, V(sg * 0.47, 1.44, 0), out, Z, 0.265 / at[n].distanceTo(at['ha' + side]), 1.02));
      else if (n[0] === 'h') M.push(seg(at[n], at['m1' + side], thumbSide, V(sg * 0.735, 1.44, 0), out, Z, 0.058 * S / at[n].distanceTo(at['m1' + side]), 1.05));
      else {
        const thumb = f[1] === 't', k = +f[2] - 1, j0 = thumb ? 0 : 3 + 'imrp'.indexOf(f[1]) * 3, base = sg < 0 ? 0 : 15;
        const here = V(...BH[base + j0 + k]), next = k < 2 ? V(...BH[base + j0 + k + 1]) : here.clone().add(here.clone().sub(V(...BH[base + j0 + 1])));
        const a0 = at[n], a1 = k < 2 ? at[f[1] + (k + 2) + side] : a0.clone().add(a0.clone().sub(at[f[1] + '2' + side]).multiplyScalar(0.9));
        M.push(seg(a0, a1, thumbSide, here, next.clone().sub(here), Z, next.distanceTo(here) / a0.distanceTo(a1), 1.08));
      }
    }
    // ---- the trunk, legs and feet: heights and middles by straight pieces between the joints
    const TY = [[0, -0.067], [at.ftL.y, 0.004], [at.knL.y, 0.445], [at.thL.y, 0.89], [at.shL.y, 1.44], [at.neck.y, 1.515], [at.neck.y + 0.1, 1.615]];
    const TZ = [[at.thL.y, at.hips.z], [at.chest.y, at.chest.z], [at.shL.y, at.shL.z], [at.neck.y, at.neck.z]], LX = [[at.ftL.y, at.ftL.x], [at.knL.y, at.knL.x], [at.thL.y, at.thL.x]], LZ = [[at.ftL.y, at.ftL.z], [at.knL.y, at.knL.z], [at.thL.y, at.thL.z]];
    const n = a.position.count, P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2), skin = new Float32Array(n), arm = new Float32Array(n), leg = new Float32Array(n), hand = new Float32Array(n), W = [];
    const v = V(), q = V(), sum = V(), nr = V(), nm = V(), nq = V(), N3 = new T.Matrix3(), N3s = M.map(m => m && new T.Matrix3().getNormalMatrix(m));
    for (let i = 0; i < n; i++) {
      v.fromBufferAttribute(a.position, i); nr.fromBufferAttribute(a.normal, i);
      const w = []; let wa = 0, wl = 0, wh = 0; sum.set(0, 0, 0); nm.set(0, 0, 0);
      for (let c = 0; c < 4; c++) {
        const s = a.skinWeight.getComponent(i, c); if (s <= 0) continue;
        const k = a.skinIndex.getComponent(i, c), nk = names[k]; w.push([nk, s]);
        if (M[k]) { wa += s; sum.addScaledVector(q.copy(v).applyMatrix4(M[k]), s); nm.addScaledVector(nq.copy(nr).applyMatrix3(N3s[k]).normalize(), s); if (!/^(sh|el)/.test(nk)) wh += s; }
        else if (/^(th|kn|ft|to)/.test(nk)) wl += s;
      }
      // (the rest of it, on the trunk or a leg)
      if (wa < 0.999) {
        const x = v.x, y = v.y, z = v.z, s = x < 0 ? -1 : 1, lk = smooth(at.thL.y + 0.05, at.thL.y - 0.12, y);
        const xx = x - s * lk * (line(LX, Math.min(y, at.thL.y)) - 0.095), zz = z - lerp(line(TZ, Math.max(y, at.thL.y)), line(LZ, Math.min(y, at.thL.y)), lk);
        sum.addScaledVector(q.set(xx, line(TY, y), zz), 1 - wa); nm.addScaledVector(nr, 1 - wa);
      }
      nm.normalize(); sum.toArray(P, i * 3); nm.toArray(N, i * 3);
      U[i * 2] = a.uv.getX(i); U[i * 2 + 1] = a.uv.getY(i);
      skin[i] = a._mat.getX(i); arm[i] = wa; leg[i] = wl; hand[i] = wh; W.push(w);
    }
    // ---- its girth: how wide it is round each height and side, smoothed over (so the folds are not part of it), against
    // how wide the figure is there
    const round = (use, cx, cy, ang, rad, want, sy, sa, fade, set) => {
      const pts = []; for (let i = 0; i < n; i++) if (use(i)) pts.push([i, cy(i), ang(i), rad(i)]);
      for (const p of pts) {
        let s = 0, r = 0;
        for (const o of pts) { const dy = (o[1] - p[1]) / sy; if (dy > 2.5 || dy < -2.5) continue; const da = wrap(o[2] - p[2]) / sa, g = Math.exp(-dy * dy - da * da); s += g; r += g * o[3]; }
        const k = lerp(1, clamp(want(p[2], p[1], p[0]) / (r / s), 0.6, 1.6), fade(p[0], p[1]));
        set(p[0], k);
      }
    };
    const X = i => P[i * 3], Yy = i => P[i * 3 + 1], Zz = i => P[i * 3 + 2], out = P.slice();
    fit.setBuild(build);
    const TE = 2.5;
    round(i => arm[i] < 0.5 && Yy(i) > 0.8 && Yy(i) < 1.52, null, Yy, i => Math.atan2(X(i), Zz(i)), i => Math.hypot(X(i), Zz(i)),
      (an, y) => { const s = fit.torsoAt(y, 1), c = Math.cos(an), r = 1 / Math.pow(Math.pow(Math.abs(Math.sin(an)) / s[0], TE) + Math.pow(Math.abs(c) / s[1], TE), 1 / TE); return r + s[2] * c + (c > 0 ? fit.bustZ(Math.sin(an) * r, y) * c : 0) + (y < 1.0 ? -0.002 : 0.005) + (build && c > 0 ? 0.022 * c * Math.exp(-(y - 1.43) * (y - 1.43) / 0.0016) : 0); },
      0.03, 0.35, (i, y) => smooth(0.8, 0.9, y) * (build ? smooth(1.51, 1.46, y) : smooth(1.47, 1.4, y)) * (1 - arm[i]), (i, k) => { out[i * 3] = X(i) * k; out[i * 3 + 2] = Zz(i) * k; });
    fit.setBuild(0);
    const sgn = i => X(i) < 0 ? -1 : 1;
    round(i => leg[i] > 0.6 && Yy(i) < 0.9 && Yy(i) > 0.02, null, Yy, i => Math.atan2((X(i) - sgn(i) * 0.095) * sgn(i), Zz(i) - legAt(0.89 - Yy(i))[2]), i => Math.hypot(X(i) - sgn(i) * 0.095, Zz(i) - legAt(0.89 - Yy(i))[2]),
      (an, y) => { const L = legAt(0.89 - y); return 1 / Math.hypot(Math.sin(an) / L[0], Math.cos(an) / L[1]); },
      0.03, 0.4, (i, y) => smooth(0.9, 0.78, y) * smooth(0.04, 0.12, y), (i, k) => { const cx = sgn(i) * 0.095, cz = legAt(0.89 - Yy(i))[2]; out[i * 3] = cx + (X(i) - cx) * k; out[i * 3 + 2] = cz + (Zz(i) - cz) * k; });
    const s0 = i => Math.abs(X(i)) - 0.185;
    round(i => arm[i] > 0.7 && hand[i] < 0.5, null, s0, i => Math.atan2(Zz(i), Yy(i) - 1.44), i => Math.hypot(Zz(i), Yy(i) - 1.44),
      (an, s) => line(ARM, s) * (build ? 0.9 : 1), 0.025, 0.6, (i, s) => smooth(0.0, 0.08, s) * smooth(0.55, 0.5, s), (i, k) => { out[i * 3 + 1] = 1.44 + (Yy(i) - 1.44) * k; out[i * 3 + 2] = Zz(i) * k; });
    return (made[id] = cuts({ P: out, N, U, W, skin, arm, leg, hand, I: Array.from({ length: ix.count }, (_, i) => ix.getX(i)) }, lod > 0));
  }
  // cut the triangles where the colour changes, so each edge between two colours is a clean line
  // (`far`: not at the shoulder, where a far body's edge can't be seen and only costs triangles)
  function cuts(m, far) {
    const P = Array.from(m.P), N = Array.from(m.N), U = Array.from(m.U), W = m.W, one = { skin: Array.from(m.skin), arm: Array.from(m.arm), leg: Array.from(m.leg), hand: Array.from(m.hand) };
    let I = m.I;
    const mix = (a, b, t) => {
      const i = W.length, put = (A, k) => { for (let c = 0; c < k; c++) A.push(lerp(A[a * k + c], A[b * k + c], t)); };
      put(P, 3); put(N, 3); put(U, 2); for (const key in one) put(one[key], 1);
      const w = new Map(); for (const [n, s] of W[a]) w.set(n, (w.get(n) || 0) + s * (1 - t)); for (const [n, s] of W[b]) w.set(n, (w.get(n) || 0) + s * t);
      W.push([...w].sort((x, y) => y[1] - x[1]).slice(0, 4));
      return i;
    };
    const split = (at, use, f) => {
      const done = new Map(), out = [];
      const cut = (a, b) => { const k = a < b ? a + ',' + b : b + ',' + a; let v = done.get(k); if (v == null) { const fa = f(a) - at, fb = f(b) - at; done.set(k, v = mix(a, b, fa / (fa - fb))); } return v; };
      for (let i = 0; i < I.length; i += 3) {
        const t = [I[i], I[i + 1], I[i + 2]], side = t.map(v => f(v) > at);
        if (!t.every(use) || side[0] === side[1] && side[1] === side[2]) { out.push(...t); continue; }
        // the corner alone on its side first
        const k = side[0] !== side[1] && side[0] !== side[2] ? 0 : side[1] !== side[2] && side[1] !== side[0] ? 1 : 2, a = t[k], b = t[(k + 1) % 3], c = t[(k + 2) % 3], ab = cut(a, b), ac = cut(a, c);
        out.push(a, ab, ac, ab, b, c, ab, c, ac);
      }
      I = out;
    };
    if (!far) split(0, i => P[i * 3 + 1] > 1.25, i => armhole(P[i * 3], P[i * 3 + 1]));
    for (const s of ARM_CUTS) split(s, i => one.arm[i] > 0.5, i => Math.abs(P[i * 3]) - 0.185);
    for (const y of BODY_CUTS) split(y, i => one.arm[i] < 0.5, i => P[i * 3 + 1]);
    return Object.assign({ P, N, U, W, I }, one);
  }

  // ------------------------------------------------------------------ into a contender
  const lin = t => { const c = new T.Color(t[0] / 255, t[1] / 255, t[2] / 255).convertSRGBToLinear(); return [c.r, c.g, c.b]; };
  // what takes an avatar's own skin (tone, as its picture has it) to the skin picked
  const tint = (skin, tone) => { const t = lin(tone); return [skin.r, skin.g, skin.b].map((c, i) => (1 + (clamp(c / t[i], 0.12, 2.4) - 1) * 0.8) * [1.03, 0.99, 0.95][i]); };
  // the face for a look: the same for the same look on every screen
  R.face = function (L) {
    const list = HEADS[L.body === 1 ? 1 : 0], H = window.RealPeople.head, sk = L.skin, lum = c => Math.cbrt(0.25 * c[0] + 0.65 * c[1] + 0.1 * c[2]), want = lum([sk.r, sk.g, sk.b]);
    const by = list.map(k => [k, Math.abs(lum(lin(H[k].info.tone)) - want)]).sort((a, b) => a[1] - b[1]), near = by.filter(q => q[1] < by[0][1] + 0.16);
    return near[((L.idx ? L.idx.f : 0) + Math.floor(Math.abs(L.seed || 0) * 3)) % near.length][0];
  };
  const bodyKey = L => L.body === 1 ? SLIM : L.outfit === 2 || !L.sleeve ? BARE : LONG;

  function put(b, i, u, v, kind, flag, n, co) {
    (b.uv || (b.uv = []))[i] = [u, v]; (b.ap || (b.ap = []))[i] = [kind, flag]; (b.nr || (b.nr = []))[i] = n; if (co) (b.co || (b.co = []))[i] = co;
  }
  // the body: under the extras buildBody adds to b (body.js). C: the colour regions and garment codes; q: close up
  R.body = function (b, L, q, C) {
    const build = L.body === 1 ? 1 : 0, lod = q ? 0 : 2, key = bodyKey(L), t = window.RealPeople.body[key], w = window.RealPeople.body[LONG];
    const top = L.outfit === 1 ? C.VEST : C.TUNIC, bare = L.outfit === 2, long = !bare && L.sleeve === 1, br = L.wraps ? C.SHIRT : C.BELT;
    const g = L.girth, A = L.arm, G = L.leg, hs = L.hand / 1.1, skin = tint(L.skin, t.info.tone), flat = [L.skin.r, L.skin.g, L.skin.b];
    // which colour an arm is at s out from the shoulder joint
    const armReg = s => s > 0.5 ? C.SKIN : s > 0.358 ? br : long ? C.TUNIC : bare ? (s > 0.105 && s < 0.132 ? C.TRIM : C.SKIN) : s > 0.181 ? C.SKIN : s > 0.158 ? C.TRIM : C.TUNIC;
    const DLS = HK.Body.fit.DLS, IDX = HK.Body.fit.bones;
    const bones = (W, x, y, hand) => {
      const out = new Map(), add = (bn, s) => { if (s > 0) out.set(bn, (out.get(bn) || 0) + s); };
      for (const [n, s] of W) {
        const sg = n.slice(-1) === 'R' ? -1 : 1, U = sg < 0 ? IDX.UPR : IDX.UPL, f = /^([timrp])([123])[LR]$/.exec(n);
        if (n === 'hips' || n === 'spine' || n === 'chest') for (const [bn, k] of HK.Body.fit.wTorso(y)) add(bn, k * s);
        else if (n === 'neck') { add(IDX.CHEST, s * 0.6); add(IDX.HEAD, s * 0.4); }
        else if (n === 'head') add(IDX.HEAD, s);
        else if (f) add(q ? IDX.NB0 + (sg < 0 ? 0 : 15) + (f[1] === 't' ? 0 : 3 + 'imrp'.indexOf(f[1]) * 3) + +f[2] - 1 : sg < 0 ? IDX.HAR : IDX.HAL, s);
        else {
          const k = n.slice(0, 2);
          if (k === 'sh') { const sh = Math.abs(x) - 0.185; if (sh < DLS) for (const [bn, k2] of HK.Body.fit.dlW(sg, sh)) add(bn, k2 * s); else add(U, s); }
          else add(k === 'el' ? (sg < 0 ? IDX.FOR : IDX.FOL) : k === 'ha' ? (sg < 0 ? IDX.HAR : IDX.HAL) : k === 'th' ? (sg < 0 ? IDX.THR : IDX.THL) : k === 'kn' ? (sg < 0 ? IDX.SHR : IDX.SHL) : (sg < 0 ? IDX.FTR : IDX.FTL), s);
        }
      }
      const l = [...out].sort((p, r) => r[1] - p[1]).slice(0, 4); let sum = 0; for (const e of l) sum += e[1]; for (const e of l) e[1] /= sum; return l;
    };
    // one source's triangles that `keep` says, each corner coloured by where its triangle is
    const add = (src, keep, kind, tex) => {
      const m = part(src, src === LONG ? 0 : build, lod), seen = new Map(), P = m.P;
      for (let i = 0; i < m.I.length; i += 3) {
        const tri = [m.I[i], m.I[i + 1], m.I[i + 2]], cy = (P[tri[0] * 3 + 1] + P[tri[1] * 3 + 1] + P[tri[2] * 3 + 1]) / 3, cx = (Math.abs(P[tri[0] * 3]) + Math.abs(P[tri[1] * 3]) + Math.abs(P[tri[2] * 3])) / 3;
        const am = (m.arm[tri[0]] + m.arm[tri[1]] + m.arm[tri[2]]) / 3, hd = (m.hand[tri[0]] + m.hand[tri[1]] + m.hand[tri[2]]) / 3, isArm = am > 0.5 && cy < 1.25 || armhole(cx, cy) > 0, own = m.skin[tri[0]] + m.skin[tri[1]] + m.skin[tri[2]] > 1.5, cuff = isArm && !own && cx > 0.66;
        if (!keep(isArm, cy)) continue;
        const reg = isArm ? (cuff ? br : hd > 0.5 ? C.SKIN : armReg(cx - 0.185)) : cy < 0.33 ? C.BOOTS : cy < 0.985 ? C.PANTS : top;
        const gar = isArm ? (reg === C.SKIN && cx > 0.73 ? 0 : C.G_ARM) : cy < 0.075 ? C.G_FOOT : cy < 0.93 ? C.G_LEG : C.G_TORSO;
        const ids = tri.map(j => {
          const flag = reg === C.SKIN ? (own ? 1 : 2) : own && reg !== C.BOOTS ? 2 : 0, k = (j * 64 + reg * 2 + (gar ? 1 : 0)) * 4 + flag;
          let id = seen.get(k); if (id != null) return id;
          let x = P[j * 3], y = P[j * 3 + 1], z = P[j * 3 + 2];
          const hw = m.hand[j], lw = m.leg[j], aw = m.arm[j];
          // (an avatar's shirt cuff stands off its wrist: drawn in to it, the end of the bracer or the wraps)
          if (!own && Math.abs(x) > 0.62 && isArm) { const r = Math.hypot(y - 1.44, z), max = lerp(0.044, 0.037, smooth(0.62, 0.7, Math.abs(x))); if (r > max) { y = 1.44 + (y - 1.44) * max / r; z *= max / r; } }
          if (hw > 0.5) { const e = x < 0 ? -0.735 : 0.735; x = e + (x - e) * hs; y = 1.44 + (y - 1.44) * hs; z *= hs; }
          else if (aw > 0.5) { const k2 = lerp(1, A, smooth(0.2, 0.3, Math.abs(x))); y = 1.44 + (y - 1.44) * k2; z *= k2; }
          else if (lw > 0.6 && y < 0.86) { const cx2 = x < 0 ? -0.095 : 0.095, k2 = lerp(1, G, smooth(0.86, 0.75, y)); x = cx2 + (x - cx2) * k2; z *= k2; }
          else { x *= g; z *= g; }
          // (inside the tunic's skirt and the belt: their rings as body.js has them)
          const sk = isArm ? 0 : smooth(0.82, 0.88, y) * smooth(1.07, 1.04, y);
          if (sk > 0) { const tt = HK.Body.fit.torsoAt(Math.max(y, 0.93), g), o = line(SKIRT, y), f = Math.pow(Math.pow(Math.abs(x) / (tt[0] + o), 2.4) + Math.pow(Math.abs(z) / (tt[1] + o), 2.4), 1 / 2.4); if (f > 0.955) { const k3 = lerp(1, 0.955 / f, sk); x *= k3; z *= k3; } }
          b.gm = gar; id = b.vert(x, y, z, reg, bones(m.W[j], x, y), 1);
          put(b, id, m.U[j * 2], m.U[j * 2 + 1], kind, flag || (isArm ? 0 : 0.45 * smooth(1.12, 1.07, y) * smooth(0.98, 0.99, y)), [m.N[j * 3], m.N[j * 3 + 1], m.N[j * 3 + 2]], flag === 1 ? skin : flag === 2 ? flat : null);
          seen.set(k, id); return id;
        });
        b.idx.push(ids[0], ids[1], ids[2]);
      }
      b.gm = 0;
    };
    // (the slight build's shoes are not for a forest: everybody stands in the same boots)
    add(key, (arm, y) => arm || y >= 0.3 || key !== SLIM, 1);
    if (key === SLIM) add(LONG, (arm, y) => !arm && y < 0.33, 4);
  };

  // how far back a head and neck go behind the head's joint, at each height over it (the men's, who have no hair there)
  const NAPE = [[-0.1, -0.082], [-0.04, -0.078], [-0.02, -0.068], [0, -0.062], [0.02, -0.068], [0.04, -0.077], [0.08, -0.09], [0.12, -0.094], [0.16, -0.085], [0.24, -0.06]];
  // the head, neck and ears, into the head's own builder h (in the head's units, as buildHead works): F the head's shape,
  // s how big it is, C as above
  R.head = function (h, L, q, C) {
    const key = R.face(L), t = window.RealPeople.head[key], info = t.info, fit = HK.Body.fit, F = L.face, s = L.head;
    const oy = 1.635 + fit.HEAD_UP + (s - 1) * 0.118, oz = 0.004, hj = t.made.head, ey = info.eyes, K = 1.06;
    const EY = fit.EY, z0 = fit.faceZ(fit.EX, EY, F) - 0.006, skin = tint(L.skin, info.tone), throat = tint(L.skin, info.throat || info.tone);
    const headW = fit.jawK, oval = fit.HEADS[0];
    const body = window.RealPeople.body[bodyKey(L)], bAt = body.made;
    // (the point of the round head toward (x, y, z), shaped: how far out the head is there, for the scalp to lie on)
    const radius = (x, y, z) => { const l = Math.hypot(x, y, z) || 1, dx = x / l, dy = y / l, dz = z / l, k = 1 / Math.hypot(dx / fit.HR[0], dy / fit.HR[1], dz / fit.HR[2]), p = [dx * k, dy * k, dz * k]; fit.shapeHead(p, F); return Math.hypot(p[0], p[1], p[2]); };
    const eyeY = hj.y + ey[1], chinY = info.woman ? 1.44 : 1.5;
    const add = (geo, us, collar) => {
      if (!geo) return;
      const a = geo.attributes, I = geo.index, seen = new Map();
      const vert = j => {
        let id = seen.get(j); if (id != null) return id;
        let px = a.position.getX(j), py = a.position.getY(j), pz = a.position.getZ(j), wh = 0, wn = 0;
        for (let c = 0; c < 4; c++) { const w = a.skinWeight.getComponent(j, c); if (w <= 0) continue; const n = t.joints[a.skinIndex.getComponent(j, c)].name; if (n === 'head') wh += w; else if (n === 'neck') wn += w; }
        const hw = clamp(wh + wn * 0.5, 0, 1);
        // (a woman's own hair, tied or hanging at the nape, is part of her head: brought in to the neck, or it stands out behind
        // whatever hair she has here)
        if (info.woman) pz = Math.max(pz, hj.z + line(NAPE, py - hj.y));
        // on the head: the avatar's own shape, sized to the figure's, as wide at each height as the head shape picked
        let x = px * K, y = EY + (py - eyeY) * K, z = z0 + (pz - hj.z - ey[2]) * K;
        x *= headW(Math.max(-0.12, y), F) / headW(Math.max(-0.12, y), oval);
        // its crown, back and forehead laid on the figure's head, which the hair and headwear are cut to
        // (under headwear all of it, down to the ears, and tucked in further: none of the scalp comes through)
        const cy = 0.0, under = L.wear ? Math.max(smooth(0.024, 0.036, y), smooth(-0.048, -0.06, z) * smooth(-0.06, -0.03, y)) : 0, on = Math.max(under, Math.max(smooth(EY + 0.04, EY + 0.075, y), smooth(0.02, -0.035, z) * smooth(-0.095, -0.045, y)) * (1 - smooth(0.07, 0.085, Math.abs(x)) * smooth(0.075, 0.035, y)));
        if (on > 0) { const l = Math.hypot(x, y - cy, z) || 1, r = radius(x, y - cy, z) - 0.0015 - 0.0085 * under, k = lerp(1, under > 0.5 ? Math.min(1, r / l) : r / l, on); x *= k; y = cy + (y - cy) * k; z *= k; }
        // down the neck: as the body it goes into is fitted
        const bx = px, by = lerp(1.515, 1.635, clamp((py - bAt.neck.y) / (hj.y - bAt.neck.y), -1, 1.5)), bz = pz - lerp(bAt.neck.z, hj.z, clamp((py - bAt.neck.y) / (hj.y - bAt.neck.y), 0, 1)) + 0.004;
        x = lerp((bx - 0) / s, x, hw); y = lerp((by - oy) / s, y, hw); z = lerp((bz - oz) / s, z, hw);
        // the ragged foot of the neck is drawn in, inside the shirt's collar
        const wy = y * s + oy;
        if (wy < 1.56 && !(y > -0.135 && z > 0.02)) { const zc = -0.004, ax = x * s, az = z * s + oz - zc, r = Math.hypot(ax, az), max = lerp(0.05, 0.075, smooth(1.51, 1.57, wy)) * L.neck; if (r > max) { x *= max / r; z = (zc + az * max / r - oz) / s; } }
        const weights = hw > 0.99 ? [[C.HEAD, 1]] : [[C.HEAD, hw], [C.CHEST, 1 - hw]];
        const eye = a._mat.getZ(j) > 0.5, flag = collar ? 2 : eye ? 1 : 0;
        id = h.vert(x, y, z, C.SKIN, weights, 1);
        put(h, id, a.uv.getX(j) * us, a.uv.getY(j), 2, flag, [a.normal.getX(j), a.normal.getY(j), a.normal.getZ(j)], collar ? throat : eye ? [1, 1, 1] : skin);
        if (q) {
          // the jaw drops to open the mouth, and a wince draws the mouth wide
          const my = EY - 0.068, w = smooth(my + 0.002, my - 0.012, y) * smooth(-0.02, 0.03, z) * smooth(0.075, 0.05, Math.abs(x)) * hw, Y = y + 0.06, Zc = z + 0.05;
          h.morph(id, 0, 0, 0, 0);
          h.morph(id, 0, (Y * (Math.cos(0.1) - 1) - Zc * Math.sin(0.1)) * w, (Y * Math.sin(0.1) + Zc * (Math.cos(0.1) - 1)) * w, 1);
          const wm = Math.exp(-((y - my) * (y - my)) / 0.0002) * smooth(0.02, 0.05, z) * hw;
          h.morph(id, x * 0.14 * wm * smooth(0.05, 0.03, Math.abs(x)), -0.0015 * wm, 0, 2);
        }
        seen.set(j, id); return id;
      };
      for (let i = 0; i < I.count; i += 3) h.idx.push(vert(I.getX(i)), vert(I.getX(i + 1)), vert(I.getX(i + 2)));
    };
    add(q ? t.geo.Head : t.geo.LOD2, 1, false);
    add(body.geo.Collar, info.uS || 1, true);
  };

  // ------------------------------------------------------------------ the shading
  // (aR: x which picture a corner is in: 0 none, 1 the body's, 2 the head's, 3 the hair body.js makes, 4 the boots';
  // y on a body 0 cloth (to 0.45: plainer), 1 its own skin, 2 skin painted over cloth; on a head 0 skin, 1 the eyes, 2 the throat)
  const PRE = (window.RealPeople ? window.RealPeople.face.fpars.replace(/varying (vec3|float)/g, '$1') : '') + `
uniform vec3 uBallL, uBallR; uniform float uBallR0, uAcross; uniform sampler2D uBC, uBN, uHC, uHN, uFC, uFN; uniform vec4 uHead, uBeardOn; uniform vec3 uHairC, uIrisC, uMarkC, uSkinC; uniform float uTone, uThroat, uBlink, uMarks, uPaint, uBald;
varying vec2 vRU, vAR; vec3 rlN = vec3(0.0); float rlSkin = 0.0, rlFab = 0.0; vec4 rlMic = vec4(0.0);      // (rlMic: skin or cloth close up, from ../peoplekit/people.js)
float rlL(vec3 c) { return dot(c, vec3(0.3333)); }
float rlG(vec2 d, float s) { return exp(-dot(d, d) / (s * s)); }`;
  const SHADE = `
if (vAR.x > 0.5 && vAR.x < 2.5 || vAR.x > 3.5) {
  vec2 ru = vRU, dx = dFdx(vRU), dy = dFdy(vRU);
  if (vAR.x < 1.5 || vAR.x > 3.5) {
    bool boot = vAR.x > 3.5;
    vec4 tx = boot ? textureGrad(uFC, ru, dx, dy) : textureGrad(uBC, ru, dx, dy), tn = boot ? textureGrad(uFN, ru, dx, dy) : textureGrad(uBN, ru, dx, dy);
    rlN = tn.xyz; rlMic = rpMicro(ru * (vAR.y > 0.5 ? 24.0 : 40.0), boot || vAR.y > 0.5 ? 0.0 : 2.0); rlFab = boot || vAR.y > 0.5 ? 0.0 : 1.0;
    if (vAR.y > 1.5) { diffuseColor.rgb *= 0.93 + 0.14 * texture(uDirtN, vBP * 40.0).r; rlN = vec3(0.0); }
    else if (vAR.y > 0.5) { diffuseColor.rgb *= tx.rgb; rlSkin = 1.0; }
    else {
      float cl = max(tx.a, tn.a), sh = rlL(tx.rgb) / 0.617, other = sqrt(rlL(tx.rgb) / 0.07);
      // (its hem, over the belt, is plainer: the picture has a dark gap there, between a jacket and trousers it is not worn with here)
      diffuseColor.rgb *= mix(clamp(mix(other, sh, smoothstep(0.2, 0.6, cl)), 0.35, 1.3), 0.9, min(vAR.y / 0.45, 1.0)) * (0.9 + 0.2 * texture(uDirtN, vBP * 23.0).g);
      if (vAR.y > 0.02) rlN = mix(rlN, vec3(0.5, 0.5, 1.0), min(vAR.y / 0.45, 1.0));
    }
  } else {
    vec4 tx = textureGrad(uHC, ru, dx, dy); rlN = textureGrad(uHN, ru, dx, dy).xyz;
    vec3 tint = diffuseColor.rgb, col = tx.rgb * tint * mix(1.0, tx.a, 0.7);      // (a head's alpha: how much sky each point sees)
    vec3 q = (vBP - uHead.xyz) / uHead.w;          // where this is on the head, in the head's own units
    float lum = rlL(tx.rgb) / uTone, grain = texture(uDirtN, vec3(vBP.x * 55.0, vBP.y * 20.0, vBP.z * 55.0)).r;
    if (vAR.y < 0.5) {
      // the hair painted on the avatar's scalp, in the colour picked (skin, on a bald head)
      float zone = max(smoothstep(0.058, 0.07, q.y), smoothstep(0.01, -0.03, q.z) * smoothstep(-0.045, -0.01, q.y));
      zone = max(zone, smoothstep(0.066, 0.074, abs(q.x)) * smoothstep(-0.035, 0.0, q.y) * smoothstep(0.035, 0.01, q.z - 0.02));
      // (never on the ears)
      zone *= 1.0 - smoothstep(0.066, 0.072, abs(q.x)) * smoothstep(-0.048, -0.038, q.y) * smoothstep(0.03, 0.018, q.y) * smoothstep(-0.04, -0.028, q.z) * smoothstep(0.022, 0.012, q.z);
      float hairy = zone * (1.0 - smoothstep(0.42, 0.8, lum));
      vec3 hc = uHairC * clamp(0.6 + 1.6 * rlL(tx.rgb) / max(uTone, 0.01), 0.55, 1.5) * (0.75 + 0.5 * grain);
      col = mix(col, uBald > 0.5 ? uSkinC * (0.9 + 0.15 * grain) : hc, hairy * (uBald > 0.5 ? 0.92 : 1.0));
      // (no collar or shirt left over from the avatar round the foot of the neck)
      col = mix(col, uSkinC * (0.8 + 0.14 * grain), max(smoothstep(-0.092, -0.105, q.y) * smoothstep(0.055, 0.035, q.z), smoothstep(-0.128, -0.14, q.y)));
      // (nor its hair hanging down the neck, below where hair grows)
      col = mix(col, uSkinC * (0.8 + 0.14 * grain), smoothstep(-0.03, -0.05, q.y) * smoothstep(0.0, -0.022, q.z) * (1.0 - smoothstep(0.35, 0.75, lum)));
      // the brows
      float brow = smoothstep(0.02, 0.027, q.y) * smoothstep(0.047, 0.04, q.y) * step(0.05, q.z) * smoothstep(0.062, 0.05, abs(q.x)) * (1.0 - smoothstep(0.4, 0.75, lum));
      col = mix(col, uHairC * (0.6 + 0.5 * grain), brow * 0.7);
      // a beard: from the mouth's corners up toward the ears, the lips left clear (stubble, full, goatee)
      if (uBeardOn.x + uBeardOn.y + uBeardOn.z > 0.5) {
        float ax = abs(q.x), line = -0.052 + 0.032 * smoothstep(0.028, 0.08, ax);
        float on = clamp((line + 0.008 - q.y) / 0.016, 0.0, 1.0) * clamp((q.z + 0.03) / 0.04, 0.0, 1.0);
        if (uBeardOn.z > 0.5) on *= clamp((0.046 - ax) / 0.014, 0.0, 1.0);
        float lips = rlG(vec2(q.x * 0.4, q.y - uBeardOn.w), 0.0095);
        on *= 1.0 - smoothstep(0.12, 0.6, lips);
        on *= smoothstep(-0.118, -0.1, q.y);
        // (short hairs: a soft ragged edge and lighter and darker strands, so it is not a flat patch)
        float fine = 0.5 * (texture(uDirtN, vec3(vBP.x * 83.0, vBP.y * 31.0, vBP.z * 83.0)).g + texture(uDirtN, vBP.zxy * vec3(127.0, 131.0, 53.0) + vec3(0.31, 0.57, 0.83)).g), strand = smoothstep(0.34, 0.66, fine);
        float k = uBeardOn.x > 0.5 ? 0.6 * smoothstep(0.25, 0.75, 0.5 * (texture(uDirtN, vBP * 101.0).r + texture(uDirtN, vBP.zxy * 143.0 + vec3(0.31, 0.57, 0.83)).r)) + 0.14 : clamp(on * 1.5 - 0.5 * (1.0 - strand) * (1.0 - on), 0.0, 1.0) * (0.78 + 0.2 * strand);
        vec3 bc = uBeardOn.x > 0.5 ? uHairC * 0.45 : mix(col * 0.22, uHairC * (0.45 + 1.5 * strand) + 0.006 * strand, 0.8);
        col = mix(col, bc, uBeardOn.x > 0.5 ? on * k : min(on * 4.0, 1.0) * k);
      }
      // face marks: freckles, a scar through the left brow and cheek, painted stripes
      if (q.z > 0.02) {
        float ax = abs(q.x);
        if (uMarks > 0.5 && uMarks < 1.5) col = mix(col, uMarkC, smoothstep(0.55, 0.72, texture(uDirtN, vBP * 120.0).g) * rlG(vec2(ax - 0.035, q.y + 0.022), 0.028) * 0.85);
        else if (uMarks > 1.5 && uMarks < 2.5) col = mix(col, uMarkC, smoothstep(0.0022, 0.0008, abs(q.x - 0.043 + (q.y - 0.0) * 0.22)) * step(-0.045, q.y) * step(q.y, 0.052) * (1.0 - step(0.004, q.y) * step(q.y, 0.022)));
        else if (uMarks > 2.5) col = mix(col, uMarkC, 0.85 * smoothstep(0.0048, 0.0036, abs(q.y + 0.018 + 0.06 * ax * ax / 0.06 - ax * 0.2)) * step(0.018, ax) * step(ax, 0.068) + 0.85 * smoothstep(0.0036, 0.0026, abs(q.y + 0.031 - ax * 0.2)) * step(0.024, ax) * step(ax, 0.062));
        if (uPaint > 0.5) col = mix(col, vec3(0.62, 0.016, 0.01), smoothstep(0.0105, 0.0088, abs(q.y - 0.014 + 0.026 - 0.002 * ax / 0.068)) * smoothstep(0.072, 0.066, ax) * 0.95);
      }
      if (q.y > -0.1 && rpMouth(ru, 1.0, uAcross) > 0.5) col = tx.rgb * tint * 0.3;
      rlSkin = 1.0 - hairy; rlMic = rpMicro(ru * 18.0, 0.0); rpFace(vec3(abs(q.x), q.yz - uBallL.yz), tx.rgb / max(uTone, 0.02), 1.0);
    } else if (vAR.y < 1.5) {
      // the eyes: the iris in the colour picked, and the lids shutting over them
      vBall = (q - (q.x > 0.0 ? uBallL : uBallR)) / uBallR0; col = rpEyeball(); rlN = vec3(0.0);
      if (uBlink > 0.02 && q.y > 0.022 - 0.017 * uBlink) col = uSkinC * 0.72;
    }
    // (the foot of the head's neck and the throat below it are two pieces of the picture, not quite the same tone: both
    // are brought to the skin picked, keeping only their light and shade, so no edge shows where they meet)
    float foot = vAR.y > 1.5 ? 1.0 : vAR.y < 0.5 ? (1.0 - smoothstep(-0.112, -0.088, q.y)) * smoothstep(0.0, 0.02, q.z) : 0.0;
    col = mix(col, uSkinC * mix(1.0, clamp(rlL(tx.rgb) / (vAR.y > 1.5 ? uThroat : uTone), 0.6, 1.2), 0.6) * 0.92, foot);
    diffuseColor.rgb = col;
  }
  diffuseColor.rgb *= 1.0 - rlMic.z * (rlFab > 0.5 ? 0.28 : 0.13 * rlSkin);
} else if (vAR.x > 2.5) {
  // the hair: fine strands running down it
  // (light hair shows them far less than dark hair: at the same strength it looks spotted)
  float a = texture(uDirtN, vec3(vBP.x * 46.0, vBP.y * 2.6, vBP.z * 46.0)).r, b = texture(uDirtN, vec3(vBP.x * 120.0, vBP.y * 6.0, vBP.z * 120.0)).g;
  diffuseColor.rgb *= mix(1.08, 0.3 + 0.9 * smoothstep(0.2, 0.8, a) + 0.7 * smoothstep(0.3, 0.75, b), mix(1.0, 0.42, smoothstep(0.04, 0.3, rlL(diffuseColor.rgb))));
}`;
  const BUMP = `
if (dot(rlN, rlN) > 0.0) {
  vec3 q0 = dFdx(-vViewPosition), q1 = dFdy(-vViewPosition); vec2 st0 = dFdx(vRU), st1 = dFdy(vRU);
  vec3 q1p = cross(q1, normal), q0p = cross(normal, q0), tT = q1p * st0.x + q0p * st1.x, tB = q1p * st0.y + q0p * st1.y;
  float det = max(dot(tT, tT), dot(tB, tB));
  if (det > 0.0) {
    vec2 m = rlN.xy * 2.0 - 1.0 + rlMic.xy * (rlFab > 0.5 ? 0.6 : 0.34 * rlSkin); float sc = inversesqrt(det);
    normal = normalize(tT * (m.x * sc) + tB * (m.y * sc) + normal * sqrt(max(0.0, 1.0 - dot(m, m))));
  }
}`;
  // a contender's material (body.js's material()), given the pictures and the face of this look
  R.dress = function (mat, L) {
    const RP = window.RealPeople, key = bodyKey(L), body = RP.body[key], boots = RP.body[LONG], t = RP.head[R.face(L)], fit = HK.Body.fit, s = L.head, F = L.face, tone = lin(t.info.tone), low = lin(t.info.throat || t.info.tone);
    const marks = L.marks || 0, hairless = !fit.hair(L);
    const u = {
      uBC: { value: body.map }, uBN: { value: body.nrm }, uHC: { value: t.map }, uHN: { value: t.nrm }, uFC: { value: boots.map }, uFN: { value: boots.nrm },
      uHead: { value: new T.Vector4(0, 1.635 + fit.HEAD_UP + (s - 1) * 0.118, 0.004, s) },
      uBeardOn: { value: new T.Vector4(L.beard === 1 ? 1 : 0, L.beard === 2 ? 1 : 0, L.beard === 3 ? 1 : 0, fit.EY - 0.066) },
      uHairC: { value: L.hair.clone() }, uIrisC: { value: L.iris.clone() }, uMarkC: { value: L.mark || new T.Color() }, uSkinC: { value: L.skin.clone() },
      uTone: { value: (tone[0] + tone[1] + tone[2]) / 3 }, uThroat: { value: (low[0] + low[1] + low[2]) / 3 }, uBlink: { value: 0 }, uMarks: { value: marks }, uPaint: { value: L.sign === 'hunter' ? 1 : 0 }, uBald: { value: hairless ? 1 : 0 }
    };
    // the eyes, drawn as the kit draws them: where each ball is, in the head's own units (as R.head() lays the head out)
    const K = 1.06, hj = t.made.head, ey = t.info.eyes, z0 = fit.faceZ(fit.EX, fit.EY, F) - 0.006, ball = i => { const b = t.info.ball[i], y = fit.EY + (b[1] - hj.y - ey[1]) * K; return new T.Vector3(b[0] * K * fit.jawK(y, F) / fit.jawK(y, fit.HEADS[0]), y, z0 + (b[2] - hj.z - ey[2]) * K); };
    Object.assign(u, RP.face.uniforms(t)); Object.assign(u, { uBallL: { value: ball(0) }, uBallR: { value: ball(1) }, uBallR0: { value: 0.02 * K }, uAcross: { value: t.info.uS || 1 } }); u.uIris.value.set(L.iris.r, L.iris.g, L.iris.b).multiplyScalar(1.6);
    mat.userData.life = RP.face.life(u, (L.sign || '').length * 1.3 + s * 7 + tone[0] * 40);
    mat.userData.real = u;
    const was = mat.onBeforeCompile;
    mat.onBeforeCompile = sh => {
      was(sh);
      Object.assign(sh.uniforms, u);
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 uv2r, aR; varying vec2 vRU, vAR;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvRU = uv2r; vAR = aR;');
      sh.fragmentShader = sh.fragmentShader.replace('void main() {', PRE + '\nvoid main() {')
        .replace('#include <color_fragment>', '#include <color_fragment>\n' + SHADE)
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + BUMP);
    };
    mat.customProgramCacheKey = () => 'hk-body-real';
  };
})();
