/*
 * Shell Crackers' models: the eggs' faces and boots, their guns and the oven mitts holding them, broken shell and splats.
 * Shapes only (index.html loads this before its own script and puts them together).
 *
 *   const MODELS = window.SCModels(THREE, S, hue)      S: the shape tools, ../chromaflage/shapes.js
 *   MODELS.gun(key, colour, hi)  -> { geo, hex, sh, tip }  one geometry with vertex colours: the gun and the two mitts. hi: full
 *                               detail (the gun in your own hands on Pretty), else the same shapes in about a sixth of the
 *                               triangles (every other egg, and Fast)
 *   MODELS.face(bare)           eyes, brows, mouth and cheeks, in the face's space (0,0,0 is the middle of the egg)
 *   MODELS.boots()              the pair of boots, standing on y = 0
 *   MODELS.shard() .white() .yolk()   a piece of shell, and the two halves of a splat (lying in the xy plane)
 *
 * A gun looks along -z. LOOKS ONLY, and three things must stay where they are: the muzzle (tip), the sights (aiming puts the
 * camera level with them, `sightY` in WEAPONS) with nothing standing higher in front of them, and the size of the main
 * pieces, because the Locker's gun skins (kit.js) hang their extras on them (GUNA there). The skins also recolour a gun by
 * the colour each part was made in (hex has it for every point, sh how much soft shading is baked on top), so a gun is only
 * made of its own colour, that colour lighter and darker, and the constants D to LENS below. The mitts keep their colours.
 *
 * An egg is drawn inside its old outline, plus its boots and mitts: what a shot can hit is worked out from where the egg
 * stands and never from what is drawn.
 */
window.SCModels = function (THREE, S, hue) {
  'use strict';
  const PI = Math.PI, TAU = PI * 2, { sin, cos, abs, max, min } = Math, { rbox, turn, curve, tube, beam, slab } = S;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const MITT = { mitt: 0xe9d3a8, trim: 0xf6b93b, cuff: 0xc8553d, lining: 0xf4e6c9 };   // quilted cotton, its seams, the hem and the stuffing that fills it
  const D = 0x2f2b33, K = 0x211e25, M = 0x56525e, L = 0x938f9e, WD = 0x9a6a3a, WK = 0x7a4f28, CR = 0xfff3d6, YK = 0xffc93c, RED = 0xef5338, LENS = 0xcfeeff;
  let N = null;   // the gun being made: a list of [colour, shape]

  // ---- pieces. Each is one colour; z runs back, y up, x right
  const add = (hex, fn) => { const g = S.G(); fn(g); N.push([hex, g]); };
  // a box w across, h up, d along, softened by r, tilted by rx about its middle
  const box = (hex, w, h, d, x, y, z, r, rx, rz) => add(hex, (g) => { const st = g.n; rbox(g, -w / 2, -h / 2, -d / 2, w / 2, h / 2, d / 2, r == null ? min(w, h, d) * .22 : r, S.hi || min(w, h, d) > .02 ? 1 : 0); g.move(st, { x, y, z, rx: rx || 0, rz: rz || 0 }); });
  // turned along the gun: prof is [radius, z] from the front (small z) back
  const lathe = (hex, prof, x, y, z, seg) => add(hex, (g) => { const st = g.n; turn(g, prof, seg || 20); g.move(st, { x, y, z, rx: PI / 2 }); });
  // turned across the gun: prof is [radius, x] from left to right
  const across = (hex, prof, x, y, z, seg) => add(hex, (g) => { const st = g.n; turn(g, prof, seg || 16); g.move(st, { x, y, z, rz: -PI / 2 }); });
  const upright = (hex, prof, x, y, z, seg) => add(hex, (g) => { const st = g.n; turn(g, prof, seg || 12); g.move(st, { x, y, z }); });
  const pipe = (hex, pts, r, seg, n) => add(hex, (g) => tube(g, curve(pts, S.hi ? n || 4 : 1), r, S.hi ? seg || 8 : 6));
  // a body: the same section all along, from z0 to z1. c: how much its four long edges are cut (0 to 1), b: soft ends
  const body = (hex, hw, hh, y, z0, z1, c, b, x) => add(hex, (g) => { const r = min(hw, hh) * (c == null ? .5 : c), n = S.hi ? 4 : 1, o = []; for (const [sx, sy, a] of [[1, -1, -PI / 2], [1, 1, 0], [-1, 1, PI / 2], [-1, -1, PI]]) for (let i = 0; i <= n; i++) { const t = a + i / n * PI / 2; o.push([sx * (hw - r) + cos(t) * r, sy * (hh - r) + sin(t) * r]); } slab(g, o, { o: [x || 0, y, z0], u: [1, 0, 0], v: [0, 1, 0] }, z1 - z0, b == null ? .006 : b, b == null ? .006 : b); });
  // a shape seen from the side: outline [[z, y] ...] anticlockwise as seen from the left (z to the right), hw to each side
  const side = (hex, out, hw, b, x) => add(hex, (g) => slab(g, area(out) < 0 ? out.slice().reverse() : out, { o: [(x || 0) + hw, 0, 0], u: [0, 0, 1], v: [0, 1, 0] }, hw * 2, b = !S.hi && hw < .006 ? 0 : b == null ? .006 : b, S.hi || hw >= .02 ? b : 0));
  const area = (o) => o.reduce((s, p, i) => { const q = o[(i + 1) % o.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  // the same outline with its corners rounded
  const round = (o, r, n) => { const out = []; n = S.hi ? n || 4 : 1; if (!S.hi && !Array.isArray(r) && r < .0085) return o; o.forEach((p, i) => { const a = o[(i + o.length - 1) % o.length], c = o[(i + 1) % o.length], k = Array.isArray(r) ? r[i] : p[2] == null ? r : p[2], d1 = Math.hypot(a[0] - p[0], a[1] - p[1]), d2 = Math.hypot(c[0] - p[0], c[1] - p[1]), t = min(k, d1 * .48, d2 * .48); if (t < 1e-4) { out.push([p[0], p[1]]); return; } const A = [p[0] + (a[0] - p[0]) / d1 * t, p[1] + (a[1] - p[1]) / d1 * t], B = [p[0] + (c[0] - p[0]) / d2 * t, p[1] + (c[1] - p[1]) / d2 * t]; for (let j = 0; j <= n; j++) { const u = j / n, v = 1 - u; out.push([v * v * A[0] + 2 * u * v * p[0] + u * u * B[0], v * v * A[1] + 2 * u * v * p[1] + u * u * B[1]]); } }); return out; };
  const both = (fn) => { fn(1); fn(-1); };
  const hi = (fn) => { if (S.hi) fn(); };

  // ---- parts every gun has
  // the maker's mark, a fried egg on both sides
  const badge = (hw, y, z, r) => both((s) => {
    const n = S.hi ? 22 : 8, o = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, k = r * (1 + .13 * sin(a * 3 + 1) + .07 * cos(a * 5)); o.push([z + cos(a) * k * 1.12, y + sin(a) * k]); }
    side(CR, o, .0032, .0024, s * hw); const dome = S.hi ? [[r * .56, 0], [r * .5, .0038], [r * .3, .0062], [0, .0072]] : [[r * .52, 0], [0, .007]]; across(YK, s > 0 ? dome : dome.map((p) => [p[0], -p[1]]).reverse(), s * (hw + .0028), y + r * .1, z - r * .08, 14);
  });
  // trigger guard and trigger under the body at y, centred on z
  const trigger = (y, z, len) => {
    pipe(K, [[0, y + .036, z - len / 2 - .004], [0, y + .01, z - len / 2], [0, y, z - len * .28], [0, y, z + len * .22], [0, y + .006, z + len / 2]], .0052, 8);
    pipe(L, [[0, y + .036, z + len * .06], [0, y + .022, z + len * .1], [0, y + .008, z + len * .02]], .0046, 6, 3);
  };
  // a moulded grip leaning back: top at (y, z), h long. hw half as wide
  const grip = (hex, y, z, h, hw, deep, panel) => {
    const lean = .3, at = (u, v) => [z + u + v * sin(lean), y - v * cos(lean)], d = deep || .055;
    const o = !S.hi ? [at(-d * .5, -.01), at(-d * .5, h), at(d * .58, h), at(d * .5, h * .3), at(d * .6, -.01)] : round([[...at(-d * .5, -.01)], [...at(-d * .42, h * .22)], [...at(-d * .54, h * .3)], [...at(-d * .42, h * .42)], [...at(-d * .54, h * .55)], [...at(-d * .42, h * .68)], [...at(-d * .52, h * .82)], [...at(-d * .5, h)], [...at(d * .56, h)], [...at(d * .62, h * .8)], [...at(d * .46, h * .3)], [...at(d * .62, -.01)]], .012, 3);
    side(hex, o, hw, .009); if (panel != null) { const p = round([at(-d * .28, h * .16), at(-d * .28, h * .82), at(d * .36, h * .84), at(d * .26, h * .16)], .01, 3); both((s) => side(panel, p, .003, .002, s * hw)); hi(() => { for (let i = 0; i < 4; i++) { const q = at(.004, h * (.3 + i * .14)); both((s) => box(K, .003, .004, d * .42, s * (hw + .002), q[1], q[0], .001, lean)); } }); }
  };
  // a rail with teeth, on top at y, from z0 to z1
  const rail = (y, z0, z1, w) => { const n = max(2, Math.round((z1 - z0) / (S.hi ? .021 : .05))), st = (z1 - z0) / n; box(M, w || .03, .012, z1 - z0, 0, y, (z0 + z1) / 2, .003); for (let i = 0; i < n; i++) box(K, (w || .03) + .004, .007, st * .56, 0, y + .008, z0 + (i + .5) * st, .0018); };
  // a rear sight (two posts) and a front one (a post), with their feet on the gun
  const rear = (y, z, gap, w, h, d, hex) => both((s) => box(hex, w, h, d, s * gap, y, z, .002));
  const screws = (hw, list, r) => hi(() => { for (const [y, z] of list) both((s) => { across(L, s > 0 ? [[r, 0], [r * .86, .0022], [0, .0026]] : [[0, -.0026], [r * .86, -.0022], [r, 0]], s * hw, y, z, 10); }); });

  const MAKE = {
    // Beater: an assault rifle with a pair of egg beaters turning round its barrel
    beater(A, AL, AD) {
      body(D, .038, .041, .012, -.21, .21, .42, .008);
      side(K, round([[-.115, -.02], [-.115, -.068], [.02, -.07], [.075, -.056], [.165, -.05], [.18, -.02]], .012, 3), .031, .006);
      box(M, .003, .03, .1, .0385, .022, -.05, .0012); box(K, .003, .02, .076, .0402, .023, -.052, .001); box(L, .006, .007, .02, .042, .034, .015, .002);   // the ejection port and its catch
      both((s) => side(AD, round([[.075, .03], [.075, .038], [.19, .038], [.19, .03]], .003, 2), .002, .0015, s * .0385));
      body(A, .046, .048, .008, -.39, -.17, .45, .009);
      both((s) => { for (const z of [-.2, -.25, -.3, -.35]) side(AD, round([[z - .008, -.016], [z + .008, -.016], [z + .016, .034], [z, .034]], .007, 3), .0016, .001, s * .046); });
      hi(() => { for (const z of [-.225, -.275, -.325]) box(AD, .032, .003, .026, 0, -.041, z, .001); });
      side(AL, round([[-.385, .048], [-.385, .06], [-.18, .061], [-.172, .05]], .006, 2), .02, .004); body(M, .041, .043, .008, -.413, -.386, .5, .005);
      lathe(L, [[.014, 0], [.016, .004], [.016, .06], [.0195, .064, 1], [.0195, .082, 1], [.016, .086], [.016, .2]], 0, .015, -.59, 18);
      // the beaters: loops of flat wire round the barrel
      for (let i = 0, n = S.hi ? 6 : 4; i < n; i++) { const a = (i + .5) / n * TAU, c = cos(a), s = sin(a), P = (r, z) => [c * r, .015 + s * r, z]; pipe(L, [P(.02, -.408), P(.036, -.43), P(.041, -.47), P(.037, -.515), P(.022, -.545)], .0034, 5, 3); }
      lathe(K, [[.018, 0], [.0235, .003], [.0235, .012, 1], [.0195, .013, 1], [.0195, .019, 1], [.0235, .02, 1], [.0235, .029, 1], [.0195, .03, 1], [.0195, .036, 1], [.0235, .037, 1], [.0235, .05], [.02, .053]], 0, .015, -.6, 18); lathe(K, [[0, 0], [.011, 0]], 0, .015, -.5995, 12);
      rail(.058, -.14, .1);
      side(K, round([[-.405, .056], [-.36, .056], [-.372, .068], [-.374, .092], [-.386, .092], [-.388, .068]], .003, 2), .006, .002); box(K, .04, .012, .03, 0, .062, .125, .003); rear(.079, .125, .015, .009, .026, .022, K);
      both((s) => { box(L, .017, .014, .028, s * .043, .03, .17, .004); }); box(L, .07, .01, .014, 0, .03, .172, .003);
      add(M, (g) => beam(g, curve([[0, -.045, -.034], [0, -.09, -.04], [0, -.14, -.052], [0, -.196, -.074]], 4), .05, .074, .01));   // the magazine, curved
      hi(() => { for (const o of [-.012, .012]) both((s) => add(M, (g) => beam(g, curve([[s * .0255, -.07, -.037 + o], [s * .0255, -.13, -.049 + o], [s * .0255, -.18, -.067 + o]], 3), .004, .009, .001))); });
      box(A, .057, .02, .083, 0, -.198, -.077, .006, .36);
      badge(.038, .008, .1, .021);
      grip(K, -.05, .1, .125, .023, .055, M); trigger(-.082, .048, .08);
      lathe(M, [[.017, 0], [.02, .004], [.02, .14], [.017, .146]], 0, .014, .2, 16); hi(() => { for (let i = 0; i < 4; i++) lathe(K, [[.0205, 0], [.0215, .001], [.0215, .005], [.0205, .006]], 0, .014, .225 + i * .014, 14); });
      side(A, round([[.27, .044], [.41, .05], [.414, -.074], [.37, -.076], [.325, -.034], [.272, -.022]], .014, 4), .034, .01); both((s) => side(AD, round([[.31, .022], [.395, .024], [.396, -.05], [.375, -.05], [.33, -.012]], .01, 3), .002, .0015, s * .034));
      side(K, round([[.408, .051], [.424, .053], [.43, .02], [.43, -.05], [.426, -.076], [.408, -.076]], .007, 3), .033, .006); screws(.038, [[-.01, -.17], [.036, .15]], .0055);
      return -.6;
    },
    // Skillet: a pump shotgun with a little cast-iron pan for a forend plate and egg-cup shells down the side
    skillet(A, AL, AD) {
      side(D, round([[-.17, .046], [-.15, .0565], [.12, .0565], [.17, .03], [.17, -.05], [.12, -.0575], [-.17, -.0575]], .012, 3), .048, .013);
      box(M, .028, .009, .3, 0, .0585, -.005, .003); hi(() => { for (let i = 0; i < 9; i++) box(K, .03, .003, .006, 0, .0635, -.13 + i * .03, .001); });
      side(K, round([[-.075, -.012], [-.075, .024], [.015, .024], [.015, -.012]], .01, 3), .002, .0015, .048); side(M, round([[-.066, -.005], [-.066, .017], [.006, .017], [.006, -.005]], .007, 3), .0015, .001, .0495);   // loading port
      lathe(L, [[.0205, 0], [.028, .004], [.028, .52], [.024, .524]], 0, .03, -.68, 22); lathe(K, [[0, .02], [.02, .02, 1], [.02, 0], [.031, -.002], [.034, .003], [.034, .026], [.029, .031]], 0, .03, -.682, 20);
      body(M, .03, .008, .062, -.61, -.2, .6, .004); hi(() => { for (let i = 0; i < 9; i++) box(K, .03, .003, .018, 0, .069, -.585 + i * .042, .001); });   // heat shield
      lathe(D, [[.018, 0], [.022, .004], [.022, .44]], 0, -.03, -.6, 18); lathe(A, [[0, 0], [.018, .002], [.026, .008], [.027, .022], [.022, .03]], 0, -.03, -.615, 18);
      side(M, round([[-.562, .058], [-.538, .058], [-.538, -.056], [-.562, -.056]], .008, 3), .012, .004); both((s) => box(M, .008, .06, .022, s * .03, 0, -.55, .003));
      // the pump: turned wood with finger grooves
      side(WD, round([[-.43, .0], [-.41, .008], [-.27, .008], [-.25, -.004], [-.25, -.066], [-.275, -.076], [-.405, -.076], [-.43, -.062]], .012, 3), .052, .017); both((s) => { for (const z of [-.4, -.37, -.34, -.31, -.28]) side(WK, round([[z - .005, -.056], [z + .005, -.056], [z + .005, -.008], [z - .005, -.008]], .004, 2), .0018, .0012, s * .052); });
      hi(() => { for (const z of [-.4, -.37, -.34, -.31, -.28]) box(WK, .06, .003, .009, 0, -.0755, z, .001); });
      // the stock, with a swept comb and a cheek line
      side(WD, round([[.14, .026], [.2, .012], [.27, .02], [.42, .028], [.42, -.09], [.38, -.09], [.25, -.05], [.14, -.046]], .02, 5), .036, .014);
      side(K, round([[.412, .03], [.42, .03], [.42, -.092], [.412, -.092]], .003, 2), .036, .003); side(A, round([[.42, .031], [.438, .029], [.444, -.02], [.44, -.093], [.42, -.093]], .008, 3), .035, .007); both((s) => side(WK, round([[.29, -.006], [.38, -.002], [.38, -.05], [.31, -.04]], .012, 3), .0016, .001, s * .036));
      grip(WK, -.052, .075, .115, .025, .06, null); trigger(-.09, .018, .08);
      upright(YK, [[.0055, 0], [.0065, .004], [.005, .01], [0, .0125]], 0, .061, -.655, 12); box(A, .01, .01, .016, 0, .06, -.655, .002); rear(.077, -.1, .016, .01, .026, .03, A); box(A, .042, .008, .034, 0, .063, -.1, .002);   // bead and rear sight
      both((s) => { box(K, .008, .024, .118, s * .0515, -.004, .08, .003); for (const z of [.045, .08, .115]) { upright(A, [[.0115, 0], [.013, .003], [.013, .038]], s * .057, -.028, z, 12); upright(YK, [[.0135, 0], [.0142, .002], [.0142, .01], [.0125, .012], [0, .0125]], s * .057, .0095, z, 12); } });   // spare shells
      screws(.048, [[-.035, -.13], [-.035, -.02], [.03, .13]], .006); badge(.048, -.028, -.075, .017);
      return -.68;
    },
    // Sunny-Side: a long bolt-action rifle; its scope is an egg timer on its side
    sunny(A, AL, AD) {
      body(D, .038, .049, 0, -.22, .22, .45, .01); side(D, round([[-.4, .012], [-.2, .034], [-.2, -.046], [-.36, -.034], [-.4, -.012]], .014, 4), .033, .011);
      both((s) => { side(M, round([[-.36, -.004], [-.24, .004], [-.24, -.02], [-.35, -.016]], .008, 3), .0016, .001, s * .033); });
      lathe(L, [[.012, 0], [.015, .003], [.015, .42]], 0, .01, -.8, 18); lathe(L, [[.0165, 0], [.0185, .004], [.0185, .1], [.022, .12]], 0, .01, -.5, 18);
      hi(() => { for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; box(K, .0035, .0035, .2, cos(a) * .0145, .01 + sin(a) * .0145, -.62, .001); } });   // flutes
      // the muzzle brake, with its side ports
      side(K, round([[-.82, .024], [-.808, .03], [-.76, .03], [-.75, .024], [-.75, -.004], [-.76, -.01], [-.808, -.01], [-.82, -.004]], .005, 2), .021, .006); both((s) => { for (const z of [-.803, -.785, -.767]) side(M, round([[z - .005, -.002], [z + .005, -.002], [z + .005, .022], [z - .005, .022]], .003, 2), .0014, .001, s * .021); }); lathe(D, [[0, 0], [.01, 0]], 0, .01, -.8205, 12);
      // the scope
      lathe(A, [[.034, 0], [.034, .27], [.03, .274]], 0, .105, -.18, 24); lathe(AD, [[.036, 0], [.0375, .004, 1], [.043, .008], [.044, .05], [.042, .058], [.034, .078]], 0, .105, -.236, 26); lathe(LENS, [[0, 0], [.02, .0012], [.036, .004]], 0, .105, -.2355, 24); lathe(K, [[.0318, .381], [.0292, .35], [.0292, .1], [.037, .06], [.0355, .003]], 0, .105, -.236, 22); lathe(K, [[.034, 0], [.036, .003], [.04, .03], [.041, .052], [.037, .056], [.031, .054]], 0, .105, .09, 24); lathe(LENS, [[0, 0], [.03, 0]], 0, .105, .1435, 20);
      upright(K, [[.0165, 0], [.0165, .02], [.0145, .024], [0, .025]], 0, .134, -.04, 14); across(K, [[0, 0], [.0145, .001], [.0165, .004], [.0165, .022]].map((p) => p).reverse().map((p) => [p[0], .026 - p[1]]), .03, .105, -.04, 14);
      hi(() => { for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; box(M, .003, .014, .003, cos(a) * .0165, .146, -.04 + sin(a) * .0165, .0008); } });
      for (const z of [-.1, .04]) { side(K, round([[z - .02, .046], [z + .02, .046], [z + .014, .075], [z - .014, .075]], .004, 2), .014, .003); lathe(K, [[.0355, 0], [.038, .002], [.038, .022], [.0355, .024]], 0, .105, z - .012, 22); }
      // the stock: a thumbhole shape in walnut
      side(WD, round([[.2, .034], [.24, .022], [.3, .032], [.47, .036], [.47, -.082], [.43, -.084], [.33, -.05], [.27, -.062], [.2, -.048]], .018, 5), .034, .013); side(K, round([[.245, .034], [.25, .064], [.375, .066], [.385, .034]], .009, 3), .023, .008);
      side(K, round([[.464, .037], [.474, .037], [.474, -.084], [.464, -.084]], .003, 2), .033, .003); side(A, round([[.473, .039], [.488, .038], [.493, -.02], [.488, -.085], [.473, -.085]], .007, 3), .032, .006); both((s) => box(WK, .003, .004, .12, s * .034, .006, .4, .001)); hi(() => both((s) => { for (let i = 0; i < 3; i++) box(WK, .003, .003, .07, s * .034, -.012 - i * .011, .41, .001); }));
      grip(WK, -.045, .115, .115, .025, .06, null); trigger(-.078, .058, .08);
      side(M, round([[-.1, -.04], [-.1, -.1], [-.02, -.112], [-.02, -.04]], .008, 3), .025, .007); side(A, round([[-.104, -.1], [-.104, -.11], [-.016, -.122], [-.016, -.112]], .004, 2), .027, .004);
      // the bolt, its handle and its yolk-yellow knob
      lathe(L, [[.012, 0], [.0135, .004], [.0135, .11], [.011, .118], [0, .12]], 0, .026, .12, 14); pipe(L, [[.012, .026, .15], [.045, .022, .15], [.072, .006, .156], [.085, -.012, .162]], .0062, 8); add(A, (g) => { const st = g.n; turn(g, [[0, -.016], [.0115, -.011], [.016, 0], [.0115, .011], [0, .016]], 16); g.move(st, { x: .09, y: -.018, z: .164 }); });
      both((s) => { pipe(L, [[s * .02, -.044, -.2], [s * .024, -.046, -.3], [s * .024, -.046, -.39]], .0056, 8, 2); lathe(K, [[0, 0], [.008, .002], [.0085, .016], [.006, .02]], s * .024, -.046, -.402, 10); }); box(K, .062, .018, .024, 0, -.042, -.205, .005);   // folded bipod
      badge(.038, -.006, .06, .021); screws(.038, [[.022, -.17], [-.026, -.15], [.02, .185]], .0055);
      return -.82;
    },
    // Whisk: a stubby submachine gun with a balloon whisk for a stock
    whisk(A, AL, AD) {
      side(D, round([[-.14, .044], [-.125, .054], [.12, .054], [.14, .038], [.14, -.046], [.12, -.054], [-.12, -.054], [-.14, -.038]], .012, 3), .04, .013);
      both((s) => { side(A, round([[-.115, .012], [-.1, .034], [.1, .034], [.115, .02], [.115, .012]], .006, 3), .0026, .0018, s * .04); side(AD, round([[-.1, -.03], [-.03, -.03], [-.04, -.012], [-.1, -.012]], .005, 2), .0018, .0012, s * .04); });
      lathe(L, [[.013, 0], [.016, .003], [.016, .14]], 0, .015, -.27, 16); lathe(K, [[.0225, 0], [.0265, .004], [.0265, .092], [.029, .094]], 0, .015, -.232, 20); hi(() => { for (let j = 0; j < 3; j++) for (let i = 0; i < 8; i++) { const a = (i + (j % 2) * .5) / 8 * TAU; add(M, (g) => { const f = g.n; turn(g, [[.0062, 0], [.005, .0012], [0, .0014]], 8); g.move(f, { rz: a - PI / 2, order: 'ZYX' }); g.move(f, { x: cos(a) * .0262, y: .015 + sin(a) * .0262, z: -.212 + j * .024 }); }); } });
      for (const z of [-.166, -.211]) lathe(A, [[.0265, 0], [.03, .002], [.03, .01], [.0265, .012]], 0, .015, z, 20); lathe(K, [[0, 0], [.009, 0]], 0, .015, -.2705, 10);
      // the long magazine, ribbed, with a window down it
      side(A, round([[-.07, -.045], [-.004, -.045], [-.03, -.292], [-.098, -.284]], .009, 3), .023, .008); hi(() => { both((s) => { for (let i = 0; i < 5; i++) { const y = -.1 - i * .036; side(AD, round([[-.07 + (y + .045) * .11, y - .004], [-.014 + (y + .045) * .11, y - .004], [-.014 + (y + .045) * .11, y + .004], [-.07 + (y + .045) * .11, y + .004]], .003, 2), .0014, .001, s * .023); } }); }); if (!S.hi) both((s) => { for (const y of [-.12, -.2]) side(AD, [[-.076 + (y + .045) * .11, y - .006], [-.01 + (y + .045) * .11, y - .006], [-.01 + (y + .045) * .11, y + .006], [-.076 + (y + .045) * .11, y + .006]], .0014, 0, s * .023); });
      side(K, round([[-.102, -.28], [-.026, -.29], [-.028, -.305], [-.106, -.296]], .005, 2), .026, .005); box(K, .058, .022, .085, 0, -.053, -.037, .006);
      grip(K, -.045, .082, .108, .023, .055, M); trigger(-.082, .03, .075);
      // the stock is a whisk: a wooden collar, and wire loops swelling out behind it
      lathe(WD, [[.018, 0], [.0215, .004], [.02, .03], [.0165, .044]], 0, .008, .136, 16); lathe(L, [[.0175, 0], [.019, .002], [.019, .008], [.0175, .01]], 0, .008, .178, 14);
      for (let i = 0, n = S.hi ? 4 : 2; i < n; i++) { const a = (i + .5) / n * PI, c = cos(a), s = sin(a), P = (r, z) => [c * r, .008 + s * r, z]; pipe(L, [P(.012, .182), P(.024, .215), P(.036, .262), P(.034, .305), P(.018, .33), P(0, .335), P(-.018, .33), P(-.034, .305), P(-.036, .262), P(-.024, .215), P(-.012, .182)], .0036, 6, S.hi ? 2 : 1); }
      box(M, .028, .01, .2, 0, .057, 0, .003); hi(() => { for (let i = 0; i < 8; i++) box(K, .031, .004, .009, 0, .0625, -.082 + i * .0235, .001); });
      side(A, round([[-.115, .06], [-.085, .06], [-.093, .084], [-.107, .084]], .003, 2), .006, .002); rear(.073, .09, .014, .009, .022, .02, A); box(A, .036, .007, .024, 0, .063, .09, .002); across(L, [[.0055, 0], [.0055, .012], [.004, .014], [0, .0142]], .04, .036, -.02, 10);
      badge(.04, -.018, .072, .018); screws(.04, [[-.038, .115], [-.038, -.12]], .005);
      return -.28;
    },
    // Poacher: a three-round-burst rifle with its magazine behind the grip and a carry handle for a sight
    poacher(A, AL, AD) {
      side(A, round([[-.25, .03], [-.2, .062], [.1, .064], [.2, .06], [.25, .044], [.25, -.05], [.22, -.064], [.06, -.064], [-.02, -.058], [-.2, -.05], [-.25, -.03]], .016, 4), .045, .017);
      both((s) => { side(AD, round([[-.08, -.03], [.18, -.036], [.2, -.004], [.16, .012], [-.06, .01], [-.09, -.008]], .012, 4), .003, .002, s * .045); side(AL, round([[-.2, .04], [-.02, .044], [-.02, .05], [-.19, .05]], .003, 2), .0022, .0015, s * .0415); });
      box(AL, .04, .008, .28, 0, .063, .085, .003);
      side(D, round([[-.37, .01], [-.34, .016], [-.22, .016], [-.22, -.052], [-.34, -.05], [-.37, -.036]], .012, 3), .031, .011); both((s) => { for (const z of [-.345, -.315, -.285]) side(K, round([[z - .008, -.036], [z + .004, -.036], [z + .01, .002], [z - .002, .002]], .004, 2), .0016, .001, s * .031); });
      lathe(L, [[.013, 0], [.016, .003], [.016, .11]], 0, .01, -.475, 18); lathe(K, [[.016, 0], [.0225, .003], [.023, .012, 1], [.0185, .014, 1], [.0185, .02, 1], [.023, .022, 1], [.023, .032], [.0185, .035]], 0, .01, -.48, 18); lathe(D, [[0, 0], [.01, 0]], 0, .01, -.4797, 10);
      side(D, round([[.105, -.05], [.185, -.05], [.165, -.182], [.088, -.172]], .01, 3), .025, .008); side(M, round([[.085, -.166], [.168, -.177], [.165, -.194], [.083, -.183]], .005, 2), .028, .005); hi(() => both((s) => { for (const o of [0, .026, .052]) side(M, round([[.112 + o, -.07], [.12 + o, -.07], [.108 + o, -.16], [.1 + o, -.16]], .003, 2), .0014, .001, s * .025); }));
      grip(K, -.05, -.115, .108, .025, .06, M); trigger(-.086, -.168, .07);
      // the carry handle, with the red-dot sight in it
      side(D, round([[-.128, .058], [-.108, .058], [-.098, .092], [-.018, .092], [-.008, .058], [.012, .058], [-.002, .114], [-.118, .114]], .005, 3), .013, .004); box(D, .032, .015, .116, 0, .1065, -.06, .004); lathe(K, [[.0175, 0], [.02, .002], [.02, .02], [.0175, .022]], 0, .1045, -.127, 20); lathe(RED, [[0, 0], [.009, .0012], [.0165, .003]], 0, .1045, -.1265, 18);
      both((s) => { for (const z of [0, .035, .07]) across(YK, s > 0 ? [[.0085, 0], [.0075, .003], [.004, .0046], [0, .005]] : [[0, -.005], [.004, -.0046], [.0075, -.003], [.0085, 0]], s * .044, .032, z, 12); });   // three pips: a three-round burst
      side(K, round([[.242, .046], [.258, .06], [.268, .05], [.27, -.056], [.256, -.068], [.242, -.052]], .008, 3), .041, .008); hi(() => { for (let i = 0; i < 5; i++) box(M, .066, .004, .004, 0, .034 - i * .018, .2695, .001); });
      box(L, .008, .012, .03, .046, .014, -.13, .003); badge(.048, -.014, .125, .02); screws(.045, [[.03, .19], [-.045, .2], [.02, -.21]], .0055);
      return -.48;
    },
    // Yolk Launcher: a fat tube with an egg sitting in its mouth
    launcher(A, AL, AD) {
      lathe(A, [[.046, 0], [.05, .004], [.05, .716], [.046, .72]], 0, .03, -.46, 30); lathe(AD, [[.05, 0], [.057, .004], [.061, .02], [.0575, .05], [.051, .07]], 0, .03, -.478, 30); lathe(K, [[0, .02], [.046, .02, 1], [.047, .002], [.053, 0]], 0, .03, -.4785, 26);
      lathe(CR, [[0, 0], [.012, .001], [.026, .009], [.036, .024], [.04, .05]], 0, .03, -.492, 24);   // the egg
      lathe(AD, [[.05, 0], [.056, .006], [.06, .05], [.064, .06], [.063, .066], [.055, .066]], 0, .03, .23, 28); lathe(K, [[.055, 0], [.044, -.004, 1], [.04, -.03], [0, -.032]].map((p) => p), 0, .03, .296, 22);
      for (const z of [-.29, -.06, .17]) lathe(YK, [[.05, 0], [.0545, .002], [.055, .01], [.0545, .018], [.05, .02]], 0, .03, z, 28); hi(() => { for (const z of [-.2, .035]) lathe(K, [[.05, 0], [.052, .001], [.052, .005], [.05, .006]], 0, .03, z, 26); });
      side(K, round([[-.04, -.012], [.1, -.012], [.1, -.034], [-.04, -.034]], .006, 2), .017, .004); grip(K, -.026, .045, .115, .022, .055, M); trigger(-.062, -.012, .075); side(M, round([[-.21, -.012], [-.15, -.012], [-.156, -.108], [-.172, -.114], [-.205, -.112], [-.212, -.1]], .01, 3), .02, .007); hi(() => both((s) => { for (let i = 0; i < 4; i++) box(K, .003, .005, .038, s * .02, -.044 - i * .017, -.182, .001); }));
      side(K, round([[-.13, .072], [-.07, .072], [-.08, .098], [-.12, .098]], .004, 2), .011, .003); box(D, .04, .03, .05, 0, .113, -.1, .006); lathe(RED, [[0, 0], [.008, .001], [.011, .003]], 0, .115, -.127, 14); box(K, .046, .005, .056, 0, .1295, -.1, .002); both((s) => pipe(M, [[s * .03, .074, .02], [s * .034, .092, .05], [s * .034, .092, .1], [s * .03, .074, .13]], .005, 7, 3));
      badge(.0495, .03, .1, .026);
      return -.5;
    },
    // Cracker: the pistol, with a fried egg set in its yolk-yellow grips
    cracker(A, AL, AD) {
      side(L, round([[-.13, .03], [-.13, .066], [-.118, .075], [.08, .075], [.09, .066], [.09, .017], [-.13, .017]], .006, 3), .025, .008); both((s) => side(A, round([[-.118, .04], [-.118, .05], [0, .05], [.006, .04]], .004, 2), .002, .0014, s * .025));
      both((s) => { for (let i = 0, n = S.hi ? 6 : 3; i < n; i++) { const z = .034 + i * (S.hi ? .0085 : .017); side(D, round([[z - .002, .026], [z + .0022, .026], [z + .006, .066], [z + .0018, .066]], .001, 1), .0016, .001, s * .025); } }); box(K, .003, .015, .042, .0252, .058, -.02, .001);
      side(D, round([[-.1, .022], [.09, .022], [.094, .004], [.03, -.006], [-.09, -.006], [-.1, .004]], .005, 2), .022, .006); hi(() => { for (let i = 0; i < 3; i++) box(K, .03, .003, .006, 0, -.0065, -.085 + i * .013, .001); });
      lathe(K, [[.0085, .006], [.0085, 0, 1], [.0125, 0], [.0145, .002], [.0145, .05]], 0, .045, -.175, 16); lathe(D, [[0, 0], [.0088, 0]], 0, .045, -.1705, 10); lathe(M, [[0, 0], [.006, .001], [.0065, .05]], 0, .025, -.142, 10);
      // the grip
      side(D, round([[.022, .006], [.09, .012], [.098, -.004], [.09, -.03], [.115, -.128], [.05, -.142], [.045, -.12], [.038, -.108], [.04, -.09], [.032, -.074], [.034, -.056], [.024, -.036]], .009, 3), .0215, .007); both((s) => side(A, round([[.036, -.018], [.08, -.018], [.1, -.112], [.06, -.12], [.052, -.09]], .01, 3), .004, .003, s * .021)); badge(.0238, -.06, .069, .0135);
      box(K, .046, .012, .066, 0, -.137, .083, .004, -.2); side(K, round([[.086, .03], [.104, .046], [.1, .056], [.088, .05]], .004, 2), .006, .002);
      box(A, .011, .014, .012, 0, .08, -.115, .003); rear(.08, .075, .012, .008, .014, .014, K); trigger(-.034, -.014, .062); screws(.022, [[.007, -.07]], .004);
      return -.17;
    },
  };

  // ---- the oven mitts holding it: one round the grip (r), one under the front or round the front grip (l).
  // r: [y, z, half width] of the grip where the hand goes. l: [y of the underside, z, half width] to hold it from below,
  // or [y, z, half width, half depth] to take hold of an upright grip or magazine
  const HOLD = {
    beater: { r: [-.108, .12, .023], l: [-.042, -.285, .046] }, skillet: { r: [-.108, .094, .025], l: [-.076, -.34, .052] }, sunny: { r: [-.1, .134, .025], l: [-.052, -.29, .033] },
    whisk: { r: [-.098, .102, .023], l: [-.135, -.049, .024, .034] }, poacher: { r: [-.103, -.095, .025], l: [-.052, -.292, .031] }, launcher: { r: [-.078, .064, .022], l: [-.068, -.182, .021, .028] },
    cracker: { r: [-.072, .072, .025] },
  };
  const { mitt: MT, trim: TR, cuff: CF, lining: LN } = MITT, smooth = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };
  const oval = (w, t, n) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, c = cos(a), q = sin(a), x = Math.sign(c) * Math.pow(abs(c), .72) * w, y = Math.sign(q) * Math.pow(abs(q), .82) * t, l = Math.hypot(c / w, q / t); return [x, y, c / w / l, q / t / l]; });
  // a mitt: the hand follows a line from the wrist round what it holds, ax is the way the four fingers lie side by side
  function mitt(line, thumb, ax, w) {
    const path = curve(line, S.hi ? 6 : 2), n = path.length - 1, end = (t) => Math.sqrt(max(0, 1 - Math.pow(clamp((t - .8) / .2, 0, 1), 2)));   // the fingertips close in a round end
    const size = (t) => { const k = .66 + .34 * smooth(.04, .42, t), e = .06 + .94 * end(t); return [k * (.35 + .65 * e), (1.12 - .24 * t) * e]; };
    add(MT, (g) => { const st = g.n; S.sweep(g, path, oval(w, .026, S.hi ? 16 : 7), { side: ax, size }); g.soft(st); });
    add(MT, (g) => { const st = g.n; S.sweep(g, curve(thumb, S.hi ? 5 : 2), oval(.0225, .021, S.hi ? 12 : 5), { side: ax, size: (t) => { const e = .08 + .92 * Math.sqrt(max(0, 1 - Math.pow(clamp((t - .72) / .28, 0, 1), 2))); return [e * (1.1 - .2 * t), e]; } }); g.soft(st); });
    // the seam along both edges, and a stitched line across the back of the hand
    hi(() => { for (const q of [-1, 1]) { const o = []; for (let i = 1; i <= n - 1; i++) { const t = i / n, z = size(t)[0] * w * q; o.push([path[i][0] + ax[0] * z, path[i][1] + ax[1] * z, path[i][2] + ax[2] * z]); } add(TR, (g) => tube(g, o, .0034, 5)); } });
    // the cuff: a rolled hem in two colours, stuffed (the eggs have no arms)
    const p = path[0], q = path[1], d = [p[0] - q[0], p[1] - q[1], p[2] - q[2]], l = Math.hypot(...d), u = d.map((v) => v / l), at = (k) => [p[0] + u[0] * k, p[1] + u[1] * k, p[2] + u[2] * k], sz = size(0), sec = (k) => oval(w * sz[0] * k, .026 * sz[1] * k, S.hi ? 16 : 7);
    if (!S.hi) { add(CF, (g) => S.sweep(g, [at(-.006), at(.008), at(.026)], sec(1.14), { side: ax, caps: 0 })); add(LN, (g) => S.sweep(g, [at(.01), at(.03)], sec(1.05), { side: ax, size: (t) => [1 - .3 * t, 1 - .3 * t] })); return; }
    add(CF, (g) => S.sweep(g, [at(-.006), at(-.001), at(.008), at(.016), at(.021)], sec(1), { side: ax, size: (t) => { const k = [1.02, 1.14, 1.2, 1.14, 1][Math.round(t * 4)]; return [k, 1.05 * k]; }, caps: 0 }));
    add(TR, (g) => S.sweep(g, [at(.019), at(.023), at(.028), at(.03)], sec(1), { side: ax, size: (t) => { const k = [1.02, 1.12, 1.1, .96][Math.round(t * 3)]; return [k, 1.05 * k]; }, caps: 0 }));
    add(LN, (g) => { const st = g.n; S.sweep(g, [at(.018), at(.028), at(.033), at(.0365), at(.038)], sec(1), { side: ax, size: (t) => { const k = [1, 1, .84, .48, .06][Math.round(t * 4)]; return [k, k]; } }); g.soft(st); });
  }
  function mitts(key) {
    const H = HOLD[key] || HOLD.cracker;
    // round an upright grip from behind: s is 1 for the right hand and -1 for the left
    const round_ = (y, z, hw, hd, s, down) => {
      const e = hw + .021, b = hd + .02;
      mitt([[s * (e + .03), y - .075 - down, z + b + .07], [s * (e + .02), y - .034 - down * .5, z + b + .045], [s * (e + .004), y - .004, z + b * .55], [s * e, y, z - b * .3], [s * e * .55, y + .003, z - b - .004], [-s * e * .35, y + .004, z - b - .002], [-s * (e + .001), y + .002, z - b * .45], [-s * (e + .002), y, z + b * .12]], [[s * e * .9, y + .02, z + b * .7], [s * e * .2, y + .046, z + b + .006], [-s * (e - .002), y + .052, z + b * .5], [-s * (e + .004), y + .05, z - b * .3]], [0, 1, 0], .052);
    };
    round_(H.r[0], H.r[1], H.r[2], .03, 1, 0);
    if (!H.l) return; const [y, z, hw, hd] = H.l; if (hd) { round_(y, z, hw, hd, -1, 0); return; }
    // from below: palm up under the front, fingers up the far side, thumb up the near one
    const e = hw + .018, x = -.012;
    mitt([[-e - .055, y - .1, z + .1], [-e * .6 - .03, y - .066, z + .055], [x - e * .25, y - .032, z + .012], [e * .35, y - .024, z], [e * .86, y - .008, z - .002], [e + .004, y + .022, z - .004], [e + .002, y + .05, z - .006]], [[-e * .35, y - .03, z + .02], [-e * .86, y - .016, z + .004], [-e - .008, y + .012, z - .014], [-e - .003, y + .045, z - .026]], [.12, 0, 1].map((v) => v / 1.0072), .055);
  }

  function finish(sh0) {
    let nv = 0, ni = 0; for (const [, g] of N) { nv += g.n; ni += g.I.length; }
    const pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), hex = new Uint32Array(nv), sh = new Float32Array(nv), idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), c = new THREE.Color(); let v = 0, i = 0;
    for (const [h, g] of N) {
      c.set(h); pos.set(g.P, v * 3); nor.set(g.N, v * 3);
      for (let j = 0; j < g.n; j++) { const q = v + j, s = sh0 ? sh0(g.P[j * 3], g.P[j * 3 + 1], g.P[j * 3 + 2], g.N[j * 3 + 1]) : 1; hex[q] = h; sh[q] = s; col[q * 3] = c.r * s; col[q * 3 + 1] = c.g * s; col[q * 3 + 2] = c.b * s; }
      for (let j = 0; j < g.I.length; j++) idx[i++] = g.I[j] + v; v += g.n;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(new THREE.BufferAttribute(idx, 1)); geo.computeBoundingSphere();
    return { geo, hex, sh };
  }
  const withDetail = (full, fn) => { const was = S.hi; S.hi = !!full; N = []; try { return fn(); } finally { S.hi = was; N = null; } };
  // ---- the eggs. The shell itself is a lathe in index.html; this is how far out its surface is at height y (0 is the middle)
  const shellR = (y) => .44 * Math.sqrt(max(0, 1 - y * y / .5184)) * (1 - y / 6), onShell = (x, y, out) => { const r = shellR(y) + (out || 0); return [x, y, -Math.sqrt(max(0, r * r - x * x))]; };
  // a ball squashed to rx, ry, rz at (x, y), standing `out` proud of the shell and turned to lie along it
  const bump = (hex, x, y, rx, ry, rz, out, seg) => add(hex, (g) => { const st = g.n, n = S.hi ? 7 : 5, q = onShell(x, y, out); turn(g, Array.from({ length: n + 1 }, (_, i) => { const a = i / n * PI; return [sin(a), -cos(a)]; }), seg || 16); g.move(st, { sx: rx, sy: ry, sz: rz }); g.move(st, { x: q[0], y: q[1], z: q[2], ry: -Math.atan2(x, -q[2]) }); });
  const INK = 0x2b1a10;
  function face() {
    both((s) => {
      bump(0xffffff, .133 * s, .2, .087, .106, .05, -.004, 18); bump(0x8a5526, .127 * s, .192, .053, .066, .03, .028, 16); bump(INK, .126 * s, .191, .041, .053, .024, .038, 16);
      // the lid's dark line over the eye, thicker in the middle
      const lid = []; for (let i = 0; i <= 6; i++) { const a = (.1 + i / 6 * .8) * PI, x = .133 * s + cos(a) * .088, y = .2 + sin(a) * .107; const q = onShell(x, y, .008 + .024 * sin(a)); lid.push(q); }
      add(INK, (g) => S.sweep(g, lid, S.ringSec(.0095, 6), { size: (t) => { const k = .45 + .75 * sin(t * PI); return [k, k]; } }));
      // brows: thick by the nose, tapering out
      const brow = (s > 0 ? [[.05, .336], [.1, .362], [.155, .362], [.205, .335]] : [[.05, .315], [.1, .33], [.155, .335], [.21, .316]]).map(([x, y]) => onShell(x * s, y, .02));   // one raised
      add(INK, (g) => S.sweep(g, curve(brow, 3), S.barSec(.03, .036, .011), { side: [0, 1, 0], size: (t) => [1.12 - .62 * t, 1 - .4 * t] }));
      // rosy cheeks, a patch lying on the shell
      add(0xf0947e, (g) => { const st = g.n, n = 12, c = g.v(...onShell(.232 * s, .078, .0055), .5 * s, 0, -.85); for (let i = 0; i < n; i++) { const a = i / n * TAU, q = onShell(.232 * s + cos(a) * .042, .078 + sin(a) * .03, .003); g.v(...q, .5 * s, 0, -.85); } for (let i = 0; i < n; i++) g.t(c, st + 1 + (i + 1) % n, st + 1 + i); });
    });
    // the same glint in both eyes
    for (const s of [-1, 1]) { bump(0xffffff, .126 * s - .017, .214, .0145, .0165, .008, .06, 8); bump(0xffffff, .126 * s + .015, .172, .007, .008, .005, .061, 7); }
    // a lopsided grin with a dimple at each end
    const grin = [[-.082, .046], [-.055, .018], [-.01, .006], [.04, .014], [.085, .05]].map(([x, y]) => onShell(x, y, .006));
    add(INK, (g) => S.sweep(g, curve(grin, 3), S.ringSec(.0125, 7), { size: (t) => { const k = .5 + .6 * sin(t * PI); return [k, k]; } }));
    bump(INK, -.087, .053, .011, .015, .008, .004, 8); bump(INK, .09, .058, .011, .015, .008, .004, 8);
  }
  function boots() {
    both((s) => {
      const turnOut = (g, st) => g.move(st, { x: .145 * s, z: .03, ry: -.2 * s });
      // the sole, cut from a board; the boot itself, blown up over it and fatter at the toe; and a rolled top
      const n = S.hi ? 16 : 10, o = []; for (let i = 0; i < n; i++) { const a = i / n * TAU, z = sin(a), w = z > 0 ? .083 : .066; o.push([cos(a) * w, z * .155 + .055]); }
      add(0x5a3a26, (g) => { const st = g.n; slab(g, o, { o: [0, 0, 0], u: [1, 0, 0], v: [0, 0, -1] }, .03, .006); turnOut(g, st); });
      add(0xf2b233, (g) => { const st = g.n; turn(g, Array.from({ length: 7 }, (_, i) => { const a = i / 6 * PI / 2; return [cos(a), sin(a)]; }), 14); g.move(st, { sx: .077, sy: .092, sz: .147, y: .026, z: -.055 }); g.bend(st, (p) => { p[1] -= .03 * clamp((-p[2] - .06) / .14, 0, 1) * clamp((p[1] - .026) / .07, 0, 1); p[0] *= p[2] < -.05 ? 1.03 : .9; }); turnOut(g, st); });
      add(0xffcf5e, (g) => { const st = g.n; tube(g, Array.from({ length: S.hi ? 14 : 9 }, (_, i, m = S.hi ? 14 : 9) => { const a = i / m * TAU; return [cos(a) * .066, .102 + .012 * sin(a), .012 + sin(a) * .062]; }), .017, 6, { closed: true }); turnOut(g, st); });
    });
  }
  // a piece of broken shell, curved like the egg it came from; its edge is ragged
  function shard() {
    add(0xffffff, (g) => { const R = [.115, .07, .105, .085, .1, .065], n = R.length, z = (r) => r * r * 3.2 - .012, st = g.v(0, .002, z(0), 0, 0, -1); R.forEach((r, i) => { const a = i / n * TAU + .4, x = cos(a) * r, y = sin(a) * r, l = Math.hypot(6.4 * r, 1); g.v(x, y, z(r), cos(a) * 6.4 * r / l, sin(a) * 6.4 * r / l, -1 / l); }); for (let i = 0; i < n; i++) g.t(st, st + 1 + (i + 1) % n, st + 1 + i); });
  }
  // the white of a splat: a runny edge, a little thickness. About 1 across from the middle
  function white() {
    add(0xffffff, (g) => { const n = 30, st = g.v(0, 0, .034, 0, 0, 1), at = (a) => .84 + .1 * sin(a * 3 + .6) + .07 * sin(a * 5 + 2) + .05 * sin(a * 8); for (const [k, z, nz] of [[.72, .034, 1], [.93, .024, .75], [1, 0, .35]]) for (let i = 0; i < n; i++) { const a = i / n * TAU, r = at(a) * k, h = Math.sqrt(1 - nz * nz); g.v(cos(a) * r, sin(a) * r, z, cos(a) * h, sin(a) * h, nz); }
      for (let i = 0; i < n; i++) { const j = (i + 1) % n; g.t(st, st + 1 + i, st + 1 + j); for (let k = 0; k < 2; k++) { const a = st + 1 + k * n; g.q(a + i, a + n + i, a + n + j, a + j); } } });
  }
  function yolk() { add(0xffffff, (g) => { const st = g.n; turn(g, [[.34, 0], [.335, .03], [.29, .075], [.2, .108], [.1, .124], [0, .128]], 22); g.move(st, { rx: PI / 2 }); }); }

  const plain = (full, fn) => withDetail(full, () => { fn(); return finish().geo; });
  return {
    gun(key, colour, full) {
      return withDetail(full, () => {
        const tip = (MAKE[key] || MAKE.cracker)(colour, hue(colour, 1.3), hue(colour, .7)); mitts(key);
        return Object.assign(finish((x, y, z, ny) => clamp(1 - .16 * max(0, -ny) - .1 * clamp((-.02 - y) / .14, 0, 1), .7, 1)), { tip });
      });
    },
    face: () => plain(true, face), boots: () => plain(true, boots), shard: () => plain(true, shard), white: () => plain(true, white), yolk: () => plain(true, yolk), shellR,
  };
};
