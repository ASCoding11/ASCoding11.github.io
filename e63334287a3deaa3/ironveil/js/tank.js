/* WWII: Frontline: the enemy tank (mission 7, The Crossroads). A medium tank built in code, in the enemy's dark field grey
   with a plain white chevron on the turret: a hull with sloped armour, running gear whose road wheels turn and whose
   track links run round the sprocket and idler as it drives (each track at its own speed as it turns), a turret that
   traverses at a limited rate, a gun that elevates, recoils and fires high-explosive shells, and two machine guns (one in
   the hull, one beside the gun).

   It drives along a route of points (t.route), parks at the last one and fights from there, stopping now and then on the
   way for a shot. Bullets spark off it and grenades do nothing: it is stopped only by a charge on its engine deck, at the
   back (an objective target of kind 'tank', which can be planted from the ground once it has parked). Its numbers are in
   MO.TUNE.tank. The mission works it through t.tank: go() sends it down its route, place() puts it parked at the end,
   off() takes it away; sees, state ('off', 'drive', 'park', 'dead') and t.onPark(tk) say how it is doing. */
(function () {
  'use strict';
  const MO = window.MO, PR = MO.props, PI = Math.PI, xf = MO.xf;
  const TK = (MO.TUNE = MO.TUNE || {}).tank = {
    speed: 3.2, accel: 1.1, brake: 1.8, turn: 0.5,          // m/s on a straight road; m/s² pulling away and stopping; rad/s turning
    traverse: 0.38, elevRate: 0.25, elev: [-0.14, 0.33],    // the turret's turning rate and the gun's (rad/s); how far the gun goes down and up (rad)
    sight: 85, look: 0.25, memory: 11, heard: 60,           // m it sees you at (less crouched or prone); s between looks; s it remembers where it saw you; m it hears your shots
    first: 3.2, reload: [7.5, 2], aligned: 0.035,           // s with you in sight before the first shell; s to load the next (plus up to the second number); rad off target it may fire at
    warn: 2.6,                                              // m the first shell at a place always keeps from you (it was only aimed wide, so on a standing man one in 28 of these warnings was a death, one in 12 on Veteran)
    spread: [5.5, 3, 1.6, 1], moved: 3,                     // m off target for each shell at the same place (the first is a warning: run); m you must move for it to start again
    blast: [7.5, 150, 8],                                   // a shell: m it hurts you within, how much right at it (falling off with the square of the distance), m it reaches soldiers
    mg: { burst: [6, 6], gap: [1.3, 1.1], cyc: 0.09, dmg: 9, arc: 0.5, range: 75, first: 1.2,     // the machine guns: rounds a burst (and up to so many more), s between bursts (plus up to), s between rounds, damage a hit, how far the hull gun turns (rad either side), m, s it must see you first
      acc: [0.3, 0.005, 0.05, 0.26], walk: [0.35, 0.22] },  // a round's chance to hit: near, less per m, kept between (like an enemy machine gunner's); each burst walks onto you: the first round at walk[0] of that, each next one walk[1] more
    crush: 45                                               // damage a second if you stand in front of it as it drives on
  };
  const TN = MO.tanks = { list: [] };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), rr = (s) => (Math.random() * 2 - 1) * s;
  const V = new THREE.Vector3(), V2 = new THREE.Vector3(), MZ = new THREE.Vector3(), DIR = new THREE.Vector3(), Q = new THREE.Quaternion(), M4 = new THREE.Matrix4(), ONE = new THREE.Vector3(1, 1, 1), AX = new THREE.Vector3(1, 0, 0), HIT = {}, PT = [0, 0, 0];

  // ---- the shape, in the hull's own frame: x to the tank's left, y up, z forward (the nose); the ground at y = 0
  const TX = 1.22, RW = 0.235, RWY = 0.29, GY = 0.0375, LT = 0.0175, DECK = 1.74, TZ = 0.25;    // track centre; road wheel radius and axle height; a link's centre on the ground run and half its plate; the top of the hull; the turret's centre
  const SPR = [2.45, 0.62, 0.36], IDL = [-2.55, 0.58, 0.33];       // the sprocket (it drives the track, at the front) and the idler (at the back): z, y, radius
  const WZ = []; for (let i = 0; i < 8; i++) WZ.push(1.75 - i * 3.7 / 7);       // eight road wheels a side
  const RRZ = [1.45, 0.4, -0.65, -1.7], RRY = 0.87, RRR = 0.085;               // the return rollers under the top run
  /* the path a track's links follow round one side, in the hull's (z, y) plane, in the way they run when the tank drives
     forward: back along the ground under the road wheels, up round the idler, forward over the rollers, down round the
     sprocket. Each piece gives its length and, for a distance along it, the point and the direction of travel. */
  const SEG = [];
  { const line = (z0, y0, z1, y1) => { const L = Math.hypot(z1 - z0, y1 - y0), a = Math.atan2(y1 - y0, z1 - z0); SEG.push({ L: L, at: (u, o) => { o[0] = z0 + (z1 - z0) * u / L; o[1] = y0 + (y1 - y0) * u / L; o[2] = a; } }); };
    const arc = (c, r, a0, a1) => { const s = Math.sign(a1 - a0); SEG.push({ L: Math.abs(a1 - a0) * r, at: (u, o) => { const a = a0 + s * u / r; o[0] = c[0] + r * Math.cos(a); o[1] = c[1] + r * Math.sin(a); o[2] = a + s * PI / 2; } }); };
    const tan = (c, r, qz, qy, side) => Math.atan2(qy - c[1], qz - c[0]) + side * Math.acos(r / Math.hypot(qz - c[0], qy - c[1]));      // where a line from a point touches a circle
    const ri = IDL[2] + LT, rs = SPR[2] + LT, zf = WZ[0], zb = WZ[7], ai = tan(IDL, ri, zb, GY, -1), as = tan(SPR, rs, zf, GY, 1);
    line(zf, GY, zb, GY); line(zb, GY, IDL[0] + ri * Math.cos(ai), IDL[1] + ri * Math.sin(ai)); arc(IDL, ri, ai, -1.5 * PI);
    line(IDL[0], IDL[1] + ri, SPR[0], SPR[1] + rs); arc(SPR, rs, 0.5 * PI, as); line(SPR[0] + rs * Math.cos(as), SPR[1] + rs * Math.sin(as), zf, GY); }
  const LEN = SEG.reduce((s, q) => s + q.L, 0), NL = Math.round(LEN / 0.152), PITCH = LEN / NL;
  const along = (u, o) => { u = ((u % LEN) + LEN) % LEN; for (let i = 0; i < SEG.length; i++) { const q = SEG[i]; if (u <= q.L || i === SEG.length - 1) { q.at(Math.min(u, q.L), o); return o; } u -= q.L; } return o; };

  // a box narrowing to the top (sloped armour): w0 x d0 at the bottom, w1 x d1 at the top, h high, the top moved back by zb
  function frust(w0, d0, w1, d1, h, zb) {
    const g = new THREE.BoxGeometry(1, 1, 1), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const top = p.getY(i) > 0; p.setXYZ(i, p.getX(i) * (top ? w1 : w0), top ? h : 0, p.getZ(i) * (top ? d1 : d0) - (top ? zb : 0)); }
    g.computeVertexNormals(); return g;
  }
  const geoOf = (b, mat) => b.merged(mat, false);

  function model() {
    const F = 'paint_armour', S = 'steel_dark', R = 'wreck', mud = [0.8, 0.76, 0.68];
    const g = new THREE.Group(), hull = new THREE.Group(), turret = new THREE.Group(), gun = new THREE.Group(), barrel = new THREE.Group(), lid = new THREE.Group();
    g.add(hull); hull.add(turret); turret.position.set(0, DECK, TZ); turret.add(gun); gun.position.set(0, 0.34, 1.0); gun.add(barrel); turret.add(lid); lid.position.set(0.42, 0.9, -0.77);
    const hb = new MO.Builder(), tb = new MO.Builder(), gb = new MO.Builder(), bb = new MO.Builder(), cb = new MO.Builder();
    // ---- hull: the lower hull between the tracks, the upper hull over them with its sloped glacis, the fenders
    const side = xf(0, 0, 0, 0, -PI / 2, 0);      // (an outline drawn in z, y and extruded across the hull)
    hb.add(MO.extrude([[-2.62, 0.4], [2.05, 0.4], [2.82, 0.8], [2.82, 1.1], [-2.66, 1.1], [-2.66, 0.62]], 1.96), F, side, mud);
    hb.add(MO.extrude([[-2.72, 1.09], [2.82, 1.09], [1.74, DECK], [-2.55, DECK], [-2.72, 1.5]], 2.46, null, 0.02), F, side);
    const GA = Math.atan2(DECK - 1.09, 2.82 - 1.74), gl = (u) => [2.82 - 1.08 * u, 1.09 + 0.65 * u];      // the glacis: its slope, and a point a fraction u of the way up it
    for (const s of [-1, 1]) {
      hb.box(F, 0.5, 0.025, 5.5, s * 1.23, 1.1, 0.07, { ch: 0.008, col: 0.95 }); hb.box(F, 0.5, 0.025, 0.48, s * 1.23, 0.99, 3.03, { rx: 0.5, ch: 0.008 }); hb.box(F, 0.5, 0.025, 0.34, s * 1.23, 1.03, -2.83, { rx: -0.45, ch: 0.008 });
      hb.cyl(S, 0.075, 0.07, 0.1, s * 1.02, 1.22, 2.62, { rx: PI / 2, seg: 10 }); hb.box(S, 0.03, 0.18, 0.03, s * 1.02, 1.15, 2.55, { ch: 0 });            // headlamps on the fenders
      hb.box(S, 0.12, 0.1, 0.16, s * 0.72, 0.72, 2.88, { ch: 0.01 }); hb.box(S, 0.12, 0.1, 0.16, s * 0.72, 0.62, -2.72, { ch: 0.01 });                    // towing eyes
      hb.cyl(S, 0.1, 0.1, 0.5, s * 0.56, 1.28, -2.86, { rz: PI / 2, seg: 10, col: [1.25, 1.05, 0.9] }); hb.cyl(S, 0.035, 0.035, 0.2, s * 0.56, 1.4, -2.8, { seg: 6 });      // exhaust silencers on the back plate
      hb.box(F, 0.45, 0.06, 0.6, s * 1.12, DECK - 0.02, -1.65, { ch: 0.01, col: 0.85 }); for (let i = 0; i < 5; i++) hb.box(S, 0.4, 0.02, 0.035, s * 1.12, DECK + 0.015, -1.9 + i * 0.12, { ch: 0 });   // air intakes on the side of the deck
      for (const z of RRZ) { hb.box(F, 0.24, 0.07, 0.07, s * 1.0, RRY, z, { ch: 0.01, col: mud }); for (const o of [-0.09, 0.09]) hb.cyl('rubber', RRR, RRR, 0.09, s * (TX + o), RRY, z, { rz: PI / 2, seg: 10 }); }    // the return rollers
      for (const z of WZ) hb.box(F, 0.16, 0.09, 0.32, s * 0.99, RWY + 0.1, z + 0.12, { rx: -0.35, ch: 0.01, col: mud });                                  // the road wheels' arms
      hb.box(F, 0.16, 0.12, 0.2, s * 0.99, SPR[1], SPR[0], { ch: 0.01, col: mud }); hb.box(F, 0.16, 0.12, 0.2, s * 0.99, IDL[1], IDL[0], { ch: 0.01, col: mud });
    }
    // the glacis: the driver's visor (left), the hull machine gun in its ball mount (right), spare track links
    { let p = gl(0.76); hb.box(F, 0.46, 0.12, 0.2, 0.52, p[1] + 0.03, p[0], { rx: GA, ch: 0.02 }); hb.box(S, 0.3, 0.025, 0.04, 0.52, p[1] + 0.07, p[0] + 0.05, { rx: GA, ch: 0 });
      p = gl(0.55); hb.sph(F, 0.13, -0.55, p[1] + 0.02, p[0] + 0.02, { seg: 12, seg2: 8 }); hb.cyl(S, 0.022, 0.024, 0.5, -0.55, p[1] + 0.03, p[0] + 0.25, { rx: PI / 2 + 0.04, seg: 6 });
      p = gl(0.2); for (let i = 0; i < 4; i++) hb.box(R, 0.42, 0.04, 0.13, -0.72 + i * 0.48, p[1] + 0.03, p[0], { rx: GA, ch: 0, col: 1.2 }); }
    // the engine deck: two grilles, two hatches, a rolled tarpaulin and a jerrycan; tools on the fenders; the aerial
    for (const s of [-1, 1]) { hb.box(S, 0.78, 0.04, 0.95, s * 0.47, DECK + 0.02, -1.72, { ch: 0.01 }); for (let i = 0; i < 8; i++) hb.box(F, 0.74, 0.04, 0.03, s * 0.47, DECK + 0.045, -2.13 + i * 0.118, { ch: 0, col: 0.9 });
      hb.box(F, 0.7, 0.05, 0.5, s * 0.47, DECK + 0.025, -0.92, { ch: 0.015, col: 1.05 }); hb.box(S, 0.2, 0.03, 0.03, s * 0.47, DECK + 0.07, -0.8, { ch: 0 }); }
    hb.cyl('canvas', 0.15, 0.15, 1.7, 0, DECK + 0.15, -2.42, { rz: PI / 2, seg: 10 }); for (const x of [-0.55, 0.55]) hb.cyl('leather_dark', 0.155, 0.155, 0.05, x, DECK + 0.15, -2.42, { rz: PI / 2, seg: 10 });
    hb.box('paint_dark', 0.17, 0.34, 0.46, 1.08, DECK + 0.17, -2.3, { ch: 0.02 });
    hb.box('planks', 0.05, 0.04, 1.1, 1.3, 1.16, 0.6, { ch: 0.008 }); hb.box(S, 0.2, 0.025, 0.26, 1.3, 1.15, 1.25, { ch: 0.005 });          // a shovel on the left fender
    hb.box('planks', 0.06, 0.05, 0.9, -1.3, 1.16, -0.3, { ch: 0.008 }); hb.box(S, 0.36, 0.05, 0.06, -1.3, 1.16, 0.12, { ch: 0.01 });          // a pick on the right
    hb.cyl(S, 0.04, 0.05, 0.1, -0.98, DECK + 0.05, -2.2, { seg: 8 }); hb.cyl(S, 0.006, 0.009, 2.1, -0.98, DECK + 1.1, -2.2, { seg: 4 });       // the aerial
    hb.cyl(S, 0.98, 0.98, 0.05, 0, DECK + 0.02, TZ, { seg: 28 });                                                                              // the turret ring
    // the sides, so they aren't bare plates (December 2026): the joint between the two side plates, bolts, ribs and a worn edge on the
    // fenders, a driver's side port; spare links and a stowage bin on the left, the tow cable and the jack on the right
    const RU = [1.3, 1.1, 0.95], side1 = 1.23, LK = [0.85, 0.98, 1.1];
    // a spare track link hung on a plate: the web, its two cross bars, the guide horn and the pin's bright ends (o: which way is out)
    const link = (b, x, y, z, rz, o) => { const at = (u, v) => [x + (u * Math.cos(rz) - v * Math.sin(rz)), y + (u * Math.sin(rz) + v * Math.cos(rz))], bx = (w, h, d, u, v, dz, col) => { const p = at(u * o, v); b.box(R, w, h, d, p[0], p[1], z + dz, { rz, ch: 0, col }); };
      bx(0.025, 0.3, 0.085, 0, 0, 0, LK); for (const v of [-0.095, 0.095]) bx(0.022, 0.07, 0.115, 0.018, v, 0, [1.0, 1.12, 1.25]); bx(0.05, 0.05, 0.035, 0.03, 0, 0, [1.15, 1.28, 1.4]); for (const v of [-0.155, 0.155]) bx(0.022, 0.014, 0.022, 0.004, v, 0.03, [1.45, 1.6, 1.75]); };
    for (const s of [-1, 1]) { const X = s * side1;
      hb.box(F, 0.03, 0.035, 4.2, X, DECK - 0.03, -0.42, { ch: 0, col: 1.12 }); hb.box(S, 0.012, 0.6, 0.018, X, 1.42, -0.72, { ch: 0, col: 0.6 });
      for (let i = 0; i < 15; i++) hb.box(S, 0.03, 0.028, 0.028, X, DECK - 0.085, 1.5 - i * 0.285, { ch: 0, col: RU });
      for (let i = 0; i < 14; i++) hb.box(F, 0.24, 0.012, 0.03, s * 1.36, 1.117, 2.55 - i * 0.39, { ch: 0, col: 0.82 });
      hb.box(S, 0.008, 0.032, 5.5, s * 1.482, 1.1, 0.07, { ch: 0, col: RU });
      hb.box(F, 0.05, 0.15, 0.26, X, 1.53, 1.42, { ch: 0.012 }); hb.box(S, 0.012, 0.022, 0.17, s * (side1 + 0.026), 1.54, 1.42, { ch: 0, col: 0.4 }); }
    hb.box(S, 0.02, 0.03, 0.94, side1 + 0.01, 1.36, 0.62, { ch: 0 });
    for (let i = 0; i < 6; i++) link(hb, side1 + 0.03, 1.43, 0.25 + i * 0.15, 0, 1);
    hb.box(F, 0.21, 0.27, 0.78, 1.355, 1.25, -1.32, { ch: 0.015, col: 1.04 }); hb.box(F, 0.225, 0.03, 0.8, 1.355, 1.395, -1.32, { ch: 0.008, col: 0.9 });
    for (const z of [-1.55, -1.09]) hb.box('leather_dark', 0.235, 0.3, 0.035, 1.355, 1.265, z, { ch: 0 });
    { const c = []; for (let i = 0; i <= 10; i++) { const u = i / 10; c.push([1.28 - u * 3.3, 1.5 - 0.13 * Math.abs(Math.sin(u * PI * 3))]); }      // the cable hangs between three hooks
      for (let i = 0; i < 10; i++) { const p = c[i], q = c[i + 1], dz = q[0] - p[0], dy = q[1] - p[1]; hb.cyl(R, 0.021, 0.021, Math.hypot(dz, dy) + 0.012, -side1 - 0.02, (p[1] + q[1]) / 2, (p[0] + q[0]) / 2, { rx: Math.atan2(dz, dy), seg: 6, col: 1.1 }); }
      for (let i = 0; i < 4; i++) hb.box(S, 0.06, 0.07, 0.03, -side1 - 0.02, 1.5, 1.28 - i * 1.1, { ch: 0 }); }
    hb.box('planks', 0.2, 0.17, 0.26, -1.36, 1.2, -1.2, { ch: 0.01 }); hb.box(S, 0.12, 0.14, 0.5, -1.36, 1.18, -1.72, { ch: 0.015 }); hb.cyl(S, 0.055, 0.055, 0.3, -1.36, 1.3, -1.72, { rx: PI / 2, seg: 8, col: RU });
    hb.build(hull, { dynamic: true, ao: false });
    // ---- turret: sloped sides and a long bustle, the commander's cupola (left) with its vision blocks and lid, the loader's
    // hatch, a stowage bin on the back, and a white chevron on each side
    tb.add(frust(1.92, 2.3, 1.5, 1.9, 0.66, 0.06), F, xf(0, 0, -0.12), [1, 1, 1], { uv: 1 });
    tb.add(MO.lathe([[0, 0], [0.31, 0], [0.31, 0.19], [0.28, 0.24], [0, 0.24]], 14), F, xf(0.42, 0.65, -0.5));
    for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2 + 0.3; tb.box(S, 0.1, 0.06, 0.05, 0.42 + Math.sin(a) * 0.3, 0.8, -0.5 + Math.cos(a) * 0.3, { ry: a, ch: 0, col: 0.5 }); }
    tb.box(F, 0.5, 0.04, 0.58, -0.4, 0.67, -0.42, { ch: 0.012 }); tb.box(S, 0.1, 0.09, 0.08, -0.38, 0.72, 0.18, { ch: 0.01 });
    tb.box(F, 1.32, 0.4, 0.38, 0, 0.36, -1.47, { ch: 0.03, col: 0.92 }); tb.box(S, 0.03, 0.05, 0.03, 0.5, 0.58, -1.47, { ch: 0 }); tb.box(S, 0.03, 0.05, 0.03, -0.5, 0.58, -1.47, { ch: 0 });
    for (const s of [-1, 1]) { tb.box(F, 0.05, 0.13, 0.16, s * 0.86, 0.34, 0.25, { rz: s * 0.31, ch: 0.01 }); tb.box(S, 0.07, 0.07, 0.07, s * 0.8, 0.62, 0.55, { ch: 0 }); tb.box(S, 0.07, 0.07, 0.07, s * 0.8, 0.62, -0.95, { ch: 0 }); }
    cb.box('paint_tan', 0.012, 0.05, 0.2, 0, 0, -0.06, { rx: -0.86, ch: 0 }); cb.box('paint_tan', 0.012, 0.05, 0.2, 0, 0, 0.06, { rx: 0.86, ch: 0 });
    const chev = geoOf(cb, 'paint_tan'); for (const s of [-1, 1]) tb.add(chev, 'paint_tan', xf(s * 0.848, 0.37, -0.42, 0, 0, s * 0.31), [2.0, 2.15, 2.6]);
    // spare links on the turret's cheeks, and a rail along its foot
    for (const s of [-1, 1]) { for (let i = 0; i < 3; i++) link(tb, s * 0.868, 0.33, 0.45 + i * 0.15, s * 0.31, s);
      tb.cyl(S, 0.012, 0.012, 1.1, s * 0.955, 0.13, -0.5, { rx: PI / 2, seg: 5 }); for (const z of [-1.0, -0.5, 0]) tb.box(S, 0.06, 0.02, 0.02, s * 0.935, 0.13, z, { ch: 0 }); }
    tb.build(turret, { dynamic: true, ao: false });
    { const lb = new MO.Builder(); lb.cyl(F, 0.27, 0.27, 0.045, 0, 0, 0.27, { seg: 14 }); lb.box(S, 0.12, 0.03, 0.03, 0, 0.03, 0.4, { ch: 0 }); lb.build(lid, { dynamic: true, ao: false }); }
    // ---- the gun: a rounded mantlet, the recoil sleeve, the coaxial machine gun; the barrel and its muzzle brake slide back when it fires
    gb.box(F, 0.84, 0.52, 0.3, 0, 0, 0.05, { ch: 0.1 }); gb.cyl(F, 0.13, 0.15, 0.42, 0, 0, 0.38, { rx: PI / 2, seg: 14 }); gb.cyl(S, 0.024, 0.024, 0.26, -0.26, -0.06, 0.28, { rx: PI / 2, seg: 6 });
    gb.build(gun, { dynamic: true, ao: false });
    bb.cyl(F, 0.062, 0.072, 2.95, 0, 0, 1.98, { rx: PI / 2, seg: 12 }); bb.cyl(F, 0.1, 0.1, 0.34, 0, 0, 3.58, { rx: PI / 2, seg: 12 });
    for (const z of [3.5, 3.63]) bb.box(S, 0.215, 0.07, 0.06, 0, 0, z, { ch: 0 });
    bb.build(barrel, { dynamic: true, ao: false });
    // ---- the running gear, each kind of part one instanced mesh for both sides: road wheels (twin tyres and discs), the
    // sprocket with its teeth, the idler, and the track links
    const inst = (geo, mat, n) => { const im = new THREE.InstancedMesh(geo, MO.mat(mat), n); im.castShadow = true; im.receiveShadow = true; im.instanceMatrix.setUsage(THREE.DynamicDrawUsage); hull.add(im); return im; };
    const wt = new MO.Builder(), wd = new MO.Builder(), sp = new MO.Builder(), id = new MO.Builder(), lk = new MO.Builder();
    for (const o of [-0.1, 0.1]) { wt.cyl('rubber', RW, RW, 0.11, o, 0, 0, { rz: PI / 2, seg: 18 }); wd.cyl(F, 0.175, 0.175, 0.12, o, 0, 0, { rz: PI / 2, seg: 14, col: mud });
      for (let i = 0; i < 6; i++) { const a = i / 6 * PI * 2; wd.box(F, 0.135, 0.026, 0.026, o, Math.cos(a) * 0.1, Math.sin(a) * 0.1, { ch: 0, col: 0.5 }); } }      // (one material each: these meshes are instanced)
    wd.cyl(F, 0.065, 0.065, 0.36, 0, 0, 0, { rz: PI / 2, seg: 10, col: 0.8 });
    for (const o of [-0.12, 0.12]) { sp.cyl(F, 0.3, 0.3, 0.06, o, 0, 0, { rz: PI / 2, seg: 16, col: mud }); for (let i = 0; i < 13; i++) { const a = i / 13 * PI * 2; sp.box(F, 0.06, 0.09, 0.075, o, Math.cos(a) * 0.335, Math.sin(a) * 0.335, { rx: a, ch: 0, col: 0.75 }); } }
    sp.cyl(F, 0.19, 0.19, 0.34, 0, 0, 0, { rz: PI / 2, seg: 14, col: mud }); sp.cyl(F, 0.08, 0.08, 0.42, 0, 0, 0, { rz: PI / 2, seg: 8, col: 0.45 });
    for (const o of [-0.1, 0.1]) id.cyl(S, IDL[2], IDL[2], 0.08, o, 0, 0, { rz: PI / 2, seg: 18 }); id.cyl(S, 0.1, 0.1, 0.32, 0, 0, 0, { rz: PI / 2, seg: 10, col: 1.4 });
    lk.box(S, 0.42, 2 * LT, 0.13, 0, 0, 0, { ch: 0 }); lk.box(S, 0.42, 0.022, 0.035, 0, LT + 0.011, 0.02, { ch: 0, col: 1.3 }); lk.box(S, 0.05, 0.06, 0.07, 0, -LT - 0.03, 0, { ch: 0 });
    for (const o of [-0.225, 0.225]) lk.box(S, 0.03, 0.045, 0.1, o, 0, 0, { ch: 0, col: 1.4 });
    const m = { group: g, hull: hull, turret: turret, gun: gun, barrel: barrel, lid: lid,
      tyre: inst(geoOf(wt, 'rubber'), 'rubber', 16), disc: inst(geoOf(wd, F), F, 16), spr: inst(geoOf(sp, F), F, 2), idl: inst(geoOf(id, S), S, 2), link: inst(geoOf(lk, S), S, NL * 2) };
    gear(m, 0, 0); for (const k of ['tyre', 'disc', 'spr', 'idl', 'link']) m[k].computeBoundingSphere();
    g.traverse((o) => { if (o.isMesh) o.castShadow = true; });
    return m;
  }
  /* the running gear at a distance travelled by each track (left, right): the wheels turn, the links move along */
  function gear(m, oL, oR) {
    for (let s = 0; s < 2; s++) { const od = s ? oR : oL, sx = s ? -TX : TX;
      for (let i = 0; i < 8; i++) { M4.compose(V.set(sx, RWY, WZ[i]), Q.setFromAxisAngle(AX, od / RW), ONE); m.tyre.setMatrixAt(s * 8 + i, M4); m.disc.setMatrixAt(s * 8 + i, M4); }
      M4.compose(V.set(sx, SPR[1], SPR[0]), Q.setFromAxisAngle(AX, od / (SPR[2] + LT)), ONE); m.spr.setMatrixAt(s, M4);
      M4.compose(V.set(sx, IDL[1], IDL[0]), Q.setFromAxisAngle(AX, od / (IDL[2] + LT)), ONE); m.idl.setMatrixAt(s, M4);
      for (let i = 0; i < NL; i++) { along(i * PITCH + od, PT); M4.compose(V.set(sx, PT[1], PT[0]), Q.setFromAxisAngle(AX, -PT[2]), ONE); m.link.setMatrixAt(s * NL + i, M4); } }
    m.tyre.instanceMatrix.needsUpdate = m.disc.instanceMatrix.needsUpdate = m.spr.instanceMatrix.needsUpdate = m.idl.instanceMatrix.needsUpdate = m.link.instanceMatrix.needsUpdate = true;
  }
  // a point in the hull's frame, in the world (the turret's and gun's parts: through their own matrices)
  const world = (tk, x, y, z, out) => { const c = Math.cos(tk.h), s = Math.sin(tk.h); out.set(tk.x + x * c + z * s, y, tk.z - x * s + z * c); return out; };

  /* the colliders: three boxes along the hull (the front, the middle with the turret, the engine deck), moved with it */
  const CB = [[0.9, 3.0, 1.6], [-0.9, 0.9, 2.62], [-2.86, -0.9, 1.9]], HW = 1.46;
  function cols(tk, force) {
    if (!force && Math.hypot(tk.x - tk.cx, tk.z - tk.cz) < 0.1 && Math.abs(wrap(tk.h - tk.ch)) < 0.03) return;
    tk.cx = tk.x; tk.cz = tk.z; tk.ch = tk.h; const c = Math.cos(tk.h), s = Math.sin(tk.h);
    for (let i = 0; i < 3; i++) { const q = CB[i]; let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9;
      for (let k = 0; k < 4; k++) { const lx = k & 1 ? HW : -HW, lz = k & 2 ? q[1] : q[0], wx = tk.x + lx * c + lz * s, wz = tk.z - lx * s + lz * c; x0 = Math.min(x0, wx); x1 = Math.max(x1, wx); z0 = Math.min(z0, wz); z1 = Math.max(z1, wz); }
      MO.phys.moveBox(tk.box[i], x0, x1, z0, z1); }
  }
  /* you and soldiers are pushed out of its way; standing in front of it as it drives on hurts */
  function push(tk, dt) {
    const c = Math.cos(tk.h), s = Math.sin(tk.h), ZF = 3.05, ZB = -2.9, P = MO.player;
    const out = (o, r) => { const dx = o.x - tk.x, dz = o.z - tk.z, lx = dx * c - dz * s, lz = dx * s + dz * c;
      if (Math.abs(lx) > HW + r || lz > ZF + r || lz < ZB - r) return 0;
      const pl = HW + r - lx, pr = lx + HW + r, pf = ZF + r - lz, pb = lz - ZB + r, mn = Math.min(pl, pr, pf, pb); let nx = lx, nz = lz;
      if (mn === pl) nx = HW + r; else if (mn === pr) nx = -HW - r; else if (mn === pf) nz = ZF + r; else nz = ZB - r;
      o.x = tk.x + nx * c + nz * s; o.z = tk.z - nx * s + nz * c; return mn === pf ? 1 : 2; };
    if (P.alive) { const w = out(P.pos, 0.35); if (w === 1 && tk.v > 0.4) { tk.crushK += TK.crush * dt; if (tk.crushK >= 10) { tk.crushK -= 10; P.damage(10, tk.x, tk.z, 'crush'); } } }
    for (const e of MO.enemies.list) if (e.alive) out(e, 0.3);
  }

  /* what it sees: you, from the commander's cupola, within its sight (less when you crouch or lie flat, more when you fire) */
  function look(tk, fight) {
    const P = MO.player; tk.sees = false;
    if (!fight) { tk.spot = 0; return; }
    tk.m.turret.updateMatrixWorld(true); V.set(0.42, 0.95, -0.5).applyMatrix4(tk.m.turret.matrixWorld);
    const d = Math.hypot(P.pos.x - V.x, P.pos.z - V.z), range = TK.sight * (P.proneK > 0.5 ? 0.45 : P.crouchK > 0.5 ? 0.7 : 1) * (1 + 0.5 * (P.noise || 0));
    if (d < range) { const e = P.pos.y + P.eye, k = MO.lerp(1, 0.35, P.proneK);
      // its own colliders reach up to the cupola: they don't count, or it would be blind to whoever stands in front of its gun
      for (const b of tk.box) b.dead = true;
      tk.sees = MO.phys.los(V.x, V.y, V.z, P.pos.x, e - 0.15 * k, P.pos.z) || MO.phys.los(V.x, V.y, V.z, P.pos.x, e - 0.6 * k, P.pos.z);
      for (const b of tk.box) b.dead = false; }
    if (tk.sees) { tk.kx = P.pos.x; tk.ky = P.pos.y; tk.kz = P.pos.z; tk.seenT = MO.time; tk.spot += TK.look; if (!tk.saw) { tk.saw = true; tk.mgT = TK.mg.first; } }
    else { tk.spot = Math.max(0, tk.spot - TK.look * 0.5);
      // the infantry with it shout where you are
      if (MO.enemies.onYou > 0 && MO.time - tk.seenT > 3 && MO.time - tk.heardT > 2 && d < TK.heard) { tk.kx = P.pos.x + rr(4); tk.ky = P.pos.y; tk.kz = P.pos.z + rr(4); tk.heardT = MO.time; } }
  }
  MO.on('shot', (x, z) => { for (const tk of TN.list) if ((tk.state === 'drive' || tk.state === 'park') && MO.time - tk.seenT > 1 && Math.hypot(x - tk.x, z - tk.z) < TK.heard) { tk.kx = x + rr(3); tk.ky = MO.player.pos.y; tk.kz = z + rr(3); tk.heardT = MO.time; } });

  /* the turret turns and the gun rises toward where it last saw you (your chest), or toward a shot it heard; with nothing
     to aim at it faces ahead on the move and looks slowly round when parked */
  function aim(tk, dt) {
    const px = tk.x + Math.sin(tk.h) * TZ, pz = tk.z + Math.cos(tk.h) * TZ, now = MO.time;
    let wy = tk.state === 'drive' ? 0 : Math.sin(now * 0.12 + tk.ph) * 0.6, we = 0; tk.has = false;
    if (now - tk.seenT < TK.memory || now - tk.heardT < 6) { tk.has = true; wy = wrap(Math.atan2(tk.kx - px, tk.kz - pz) - tk.h); we = Math.atan2(tk.ky + 1.1 - (DECK + 0.34), Math.hypot(tk.kx - px, tk.kz - pz)); }
    tk.ty += MO.clamp(wrap(wy - tk.ty), -TK.traverse * dt, TK.traverse * dt);
    tk.el += MO.clamp(MO.clamp(we, TK.elev[0], TK.elev[1]) - tk.el, -TK.elevRate * dt, TK.elevRate * dt);
    tk.yawErr = Math.abs(wrap(wy - tk.ty)); tk.elErr = Math.abs(we - tk.el);
  }

  /* the main gun: a shell where it last saw you, which lands closer with each shot at the same place. Hidden behind a wall,
     you are safe: the shell bursts on the wall and the blast does not reach round it */
  function gunFire(tk, dt) {
    tk.reload -= dt;
    if (tk.reload > 0 || !tk.has || MO.time - tk.seenT > 4 || tk.spot < TK.first || tk.yawErr > TK.aligned || tk.elErr > 0.03) return;
    if (tk.state === 'drive') { if (tk.halt <= 0) tk.halt = 2.8; if (Math.abs(tk.v) > 0.15) return; }      // a short halt for the shot
    fire(tk);
  }
  function fire(tk) {
    const m = tk.m, F = MO.fx, P = MO.player;
    m.group.updateMatrixWorld(true); MZ.set(0, 0, 3.78).applyMatrix4(m.barrel.matrixWorld); DIR.set(0, 0, 1).transformDirection(m.barrel.matrixWorld);
    if (Math.hypot(tk.kx - tk.lx, tk.kz - tk.lz) > TK.moved) tk.n = 0;
    tk.lx = tk.kx; tk.lz = tk.kz;
    // Veteran's gunner is better from his second shell on, but his warning is no nearer than on Regular, and as every hit hurts more there it keeps the extra distance that makes it cost you the same
    const w = !tk.n, e = TK.spread[Math.min(tk.n, TK.spread.length - 1)] / (w ? Math.min(1, MO.diffK || 1) : MO.diffK || 1), R = TK.blast[0];
    const near = w ? R - (R - TK.warn) / Math.sqrt(Math.max(1, MO.hurtK || 1)) : 0; tk.n++;
    // where it comes down. The first one is only a warning: when it would burst too near (on the wall at your back, say) it looks for another spot, and takes the farthest it found
    let l = 0, ix = 0, iy = 0, iz = 0, far = -1;
    for (let i = 0; i < 10 && far < near; i++) {
      const a = Math.random() * PI * 2, r = Math.sqrt(near * near + (e * e - near * near) * Math.random()), tx = tk.kx + Math.cos(a) * r, tz = tk.kz + Math.sin(a) * r, ty = tk.ky + 0.4;
      let dx = tx - MZ.x, dy = ty - MZ.y, dz = tz - MZ.z; const q = Math.hypot(dx, dy, dz); dx /= q; dy /= q; dz /= q;
      let x = tx, y = MO.phys.floor(tx, ty + 0.4, tz, 0.1), z = tz;
      if (MO.phys.ray(MZ.x, MZ.y, MZ.z, dx, dy, dz, q, HIT, true)) { x = HIT.x - dx * 0.3; y = HIT.y - dy * 0.3; z = HIT.z - dz * 0.3; }
      const d = Math.hypot(x - tk.kx, z - tk.kz) + 1e-3; if (d > far) { far = d; l = q; ix = x; iy = y; iz = z; }
    }
    tk.shells.push({ x: ix, y: iy, z: iz, t: l / 750 });
    // the shot: a tongue of flame and two jets from the muzzle brake, a ring of smoke, dust thrown up under the gun
    F.light(MZ.x, MZ.y, MZ.z, [1, 0.6, 0.28], 40, 34, 0.14);
    V.set(DIR.z, 0, -DIR.x).normalize();
    for (let i = 0; i < 8; i++) F.add.add({ x: MZ.x + DIR.x * i * 0.3, y: MZ.y + DIR.y * i * 0.3, z: MZ.z + DIR.z * i * 0.3, vx: DIR.x * 6, vy: DIR.y * 6, vz: DIR.z * 6, life: 0.06 + i * 0.006, size: 1.1 - i * 0.1, grow: 2, r: 7, g: 3.4, b: 1.1, a: 1 });
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) F.add.add({ x: MZ.x - DIR.x * 0.1 + V.x * s * (0.2 + i * 0.25), y: MZ.y, z: MZ.z - DIR.z * 0.1 + V.z * s * (0.2 + i * 0.25), vx: V.x * s * 5, vy: 0, vz: V.z * s * 5, life: 0.06, size: 0.6 - i * 0.12, grow: 2, r: 6, g: 3, b: 1, a: 1 });
    for (let i = 0; i < 16; i++) { const o = i < 10 ? 1 : 0, sx = o ? DIR.x * 4 : V.x * (i & 1 ? 1 : -1) * 3.5, sz = o ? DIR.z * 4 : V.z * (i & 1 ? 1 : -1) * 3.5;
      F.smoke.add({ x: MZ.x + rr(0.2), y: MZ.y + rr(0.15), z: MZ.z + rr(0.2), vx: sx * (0.4 + Math.random()) + rr(0.6), vy: rr(0.5) + 0.4, vz: sz * (0.4 + Math.random()) + rr(0.6), life: 2.2 + Math.random() * 2, size: 0.5 + Math.random() * 0.4, grow: 1.4, r: 0.16, g: 0.15, b: 0.14, a: 0.5, drag: 1.6, grav: -0.2, spin: rr(0.6), fade: 1 }); }
    for (let i = 0; i < 12; i++) { const k = 1 + Math.random() * 4, gx = MZ.x - DIR.x * 1.5 + DIR.x * k, gz = MZ.z - DIR.z * 1.5 + DIR.z * k;
      F.smoke.add({ x: gx + rr(0.8), y: 0.15, z: gz + rr(0.8), vx: rr(2.5) + DIR.x * 1.5, vy: 0.4 + Math.random() * 0.8, vz: rr(2.5) + DIR.z * 1.5, life: 1.6 + Math.random() * 1.4, size: 0.6 + Math.random() * 0.5, grow: 1.1, r: 0.11, g: 0.095, b: 0.08, a: 0.35, drag: 2, grav: -0.1, fade: 1 }); }
    MO.audio.play('tank_gun', { x: MZ.x, y: MZ.y, z: MZ.z, vol: 1 });
    F.shake = Math.max(F.shake, 0.55 * MO.sat(1 - Math.hypot(MZ.x - P.pos.x, MZ.z - P.pos.z) / 45));
    tk.recT = 0; tk.reload = TK.reload[0] + Math.random() * TK.reload[1]; tk.halt = Math.min(tk.halt, 1.2);
    tk.pw -= 0.15 * Math.cos(tk.ty); tk.rw += 0.1 * Math.sin(tk.ty);      // the hull rocks back from the gun
  }
  /* a shell bursts: like a mortar bomb, heavier. It hurts you only with a clear line from the burst */
  function burst(s) {
    const P = MO.player, B = TK.blast;
    MO.fx.explosion(s.x, s.y, s.z, 1.5); MO.audio.play('explosion', { x: s.x, y: s.y + 1, z: s.z, vol: 1, pitch: 0.85 });
    for (const e of MO.enemies.list) { if (!e.alive) continue; const ds = Math.hypot(e.x - s.x, e.z - s.z); if (ds < B[2]) e.hit(Math.round(60 + 300 * (1 - ds / B[2])), false, e.x - s.x, e.z - s.z, false, { x: s.x, y: s.y + 0.5, z: s.z, f: 5 + 5 * (1 - ds / B[2]), kind: 'blast' }); }
    const d = Math.hypot(P.pos.x - s.x, P.pos.y + 0.9 - s.y, P.pos.z - s.z);
    if (d < B[0] && MO.phys.los(s.x, s.y + 0.6, s.z, P.pos.x, P.pos.y + P.chest(), P.pos.z)) P.damage(B[1] * (1 - d / B[0]) * (1 - d / B[0]), s.x, s.z, 'tank');
    else if (d < 22) MO.fx.jolt(0.25 * (1 - d / 22));
    if (MO.squad) MO.squad.blast(s.x, s.y, s.z, B[0], B[1]);      // and the squad
  }

  /* the two machine guns, each with its own bursts: the hull gun covers the front (TK.mg.arc either side of the nose), the
     one beside the main gun fires where the turret points. A round hits you by the same odds as a soldier's, at your chest
     or head where there is a clear line, else it goes into the cover in front of you */
  const MGP = [[-0.55, 1.47, 2.68], [-0.26, -0.06, 0.42]], SEE = [0.35, 0.1];
  function mgs(tk, dt) {
    const P = MO.player;
    for (let i = 0; i < 2; i++) { const g = tk.mg[i]; g.t -= dt; if (g.t > 0) continue;
      if (i === 0) world(tk, MGP[0][0], MGP[0][1], MGP[0][2], MZ); else MZ.set(MGP[1][0], MGP[1][1], MGP[1][2]).applyMatrix4(tk.m.gun.matrixWorld);
      const dx = P.pos.x - MZ.x, dz = P.pos.z - MZ.z, d = Math.hypot(dx, dz);
      const bear = tk.sees && tk.spot >= TK.mg.first && d < TK.mg.range && (i === 0 ? Math.abs(wrap(Math.atan2(dx, dz) - tk.h)) < TK.mg.arc && Math.atan2(P.pos.y + 1.2 - MZ.y, d) > -0.3 : tk.yawErr < 0.07 && tk.elErr < 0.05);
      if (g.n <= 0) { if (!bear) { g.t = 0.25; continue; } g.n = TK.mg.burst[0] + (Math.random() * TK.mg.burst[1] | 0); g.k = 0; }
      if (!bear) { g.n = 0; g.t = 0.4; continue; }
      mgShot(tk, MZ.x, MZ.y, MZ.z, d, Math.min(1, TK.mg.walk[0] + TK.mg.walk[1] * g.k++)); g.n--; g.t = g.n > 0 ? TK.mg.cyc : TK.mg.gap[0] + Math.random() * TK.mg.gap[1];
    }
  }
  function mgShot(tk, mx, my, mz, d, walk) {
    const P = MO.player, A = MO.audio, F = MO.fx, e = P.pos.y + P.eye, k = MO.lerp(1, 0.35, P.proneK);
    const A0 = TK.mg.acc, p = MO.clamp(A0[0] - d * A0[1], A0[2], A0[3]) * walk * (MO.diffK || 1) * (P.speed > 4.5 ? 0.6 : 1) * (P.proneK > 0.5 ? 0.6 : P.crouchK > 0.5 ? 0.8 : 1);
    let hx = P.pos.x, hy = e - SEE[0] * k, hz = P.pos.z, open = false;
    for (const s of SEE) if (MO.phys.los(mx, my, mz, P.pos.x, e - s * k, P.pos.z)) { hy = e - s * k; open = true; break; }
    const good = open && Math.random() < p;
    if (!good) { const a = Math.random() * PI * 2, r = 0.6 + Math.random() * 1.6; hx += Math.cos(a) * r; hy += (Math.random() - 0.4) * 1.2; hz += Math.sin(a) * r; }
    let dx = hx - mx, dy = hy - my, dz = hz - mz; const l = Math.hypot(dx, dy, dz); dx /= l; dy /= l; dz /= l;
    if (good) { F.tracer(mx, my, mz, hx, hy, hz, false); P.damage(TK.mg.dmg, mx, mz, 'tankmg'); }
    else { const far = MO.phys.ray(mx, my, mz, dx, dy, dz, 140, HIT, true) ? HIT.t : 140; F.tracer(mx, my, mz, mx + dx * far, my + dy * far, mz + dz * far, false);
      if (far < 140) { const tag = HIT.box ? HIT.box.tag : MO.ground.at(HIT.x, HIT.z).kind; F.impact(HIT.x, HIT.y, HIT.z, HIT.nx, HIT.ny, HIT.nz, tag); A.play(tag === 'metal' ? 'hit_metal' : tag === 'wood' ? 'hit_wood' : tag === 'stone' ? 'hit_stone' : 'hit_dirt', { x: HIT.x, y: HIT.y, z: HIT.z, vol: 0.6 }); }
      if (far > l - 1) A.play('whiz', { x: hx, y: hy, z: hz, vol: 0.8 }); }
    A.play('shot_smg_enemy', { x: mx, y: my, z: mz, vol: 1, pitch: 0.78 });
    F.light(mx, my, mz, [1, 0.62, 0.3], 6, 12, 0.06); F.flash(mx, my, mz, dx, dy, dz, 0.9, 1);
  }

  /* driving: along the route, slowing for the bends and halting for a shot; it parks at the last point */
  function drive(tk, dt) {
    const R = tk.t.route, last = tk.ri >= R.length - 1;
    let tx = R[tk.ri][0], tz = R[tk.ri][1], d = Math.hypot(tx - tk.x, tz - tk.z);
    if (!last && d < 2.2) { tk.ri++; return drive(tk, dt); }
    const want = Math.atan2(tx - tk.x, tz - tk.z), err = wrap(want - tk.h), h0 = tk.h, V = tk.ri === 1 && tk.t.road || TK.speed;      // (road: how fast it comes down the first stretch of its route, when the mission says)
    // at the last point it turns on the spot to its heading there (t.face), one track forward and one back, instead of
    // jumping round to it when it parks
    const pivot = last && d < 0.3 && tk.t.face !== undefined, left = pivot ? wrap(tk.t.face - tk.h) : 0;
    if (pivot) tk.h += MO.clamp(left, -TK.turn * 0.7 * dt, TK.turn * 0.7 * dt);
    else if (d > 0.3) tk.h += MO.clamp(err, -TK.turn * dt, TK.turn * dt);
    let sp = V * MO.clamp(1 - Math.abs(err) / 0.7, 0.1, 1);
    if (last) sp = Math.min(sp, Math.sqrt(2 * TK.brake * 0.8 * Math.max(0, d - 0.15)));
    else { const n = R[tk.ri + 1], bend = Math.abs(wrap(Math.atan2(n[0] - tx, n[1] - tz) - want)), vb = TK.speed * MO.clamp(1 - bend / 1.7, 0.2, 1); sp = Math.min(sp, Math.sqrt(vb * vb + 2 * TK.brake * 0.8 * Math.max(0, d - 2.2))); }
    if (tk.halt > 0) { sp = 0; if (Math.abs(tk.v) < 0.15) tk.halt -= dt; }
    tk.v += MO.clamp(sp - tk.v, -TK.brake * dt, TK.accel * dt);
    tk.w = wrap(tk.h - h0) / Math.max(dt, 1e-4);
    tk.x += Math.sin(tk.h) * tk.v * dt; tk.z += Math.cos(tk.h) * tk.v * dt;
    tk.odL += (tk.v - tk.w * TX) * dt; tk.odR += (tk.v + tk.w * TX) * dt;
    if (last && d < 0.25 && tk.v < 0.06 && Math.abs(left) < 0.01) park(tk);
  }
  function park(tk) {
    tk.state = 'park'; tk.v = 0; tk.w = 0; tk.halt = 0;
    if (tk.t.face !== undefined) tk.h = tk.t.face;
    cols(tk, true); MO.phys.buildNav(); tk.nav = true;       // soldiers now walk round it
    if (tk.t.onPark) tk.t.onPark(tk);
  }

  /* how it sits and sounds: the hull pitches back when it pulls away or fires and dips when it stops, and shivers with the
     engine; the barrel slides back and runs out; the wheels and tracks turn; exhaust and dust */
  function pose(tk, dt) {
    const m = tk.m, acc = (tk.v - tk.pv) / Math.max(dt, 1e-3); tk.pv = tk.v;
    tk.pw += ((-acc * 0.011 - tk.pa) * 38 - tk.pw * 5) * dt; tk.pa += tk.pw * dt;
    tk.rw += ((-tk.w * tk.v * 0.012 - tk.ra) * 38 - tk.rw * 5) * dt; tk.ra += tk.rw * dt;
    m.group.position.set(tk.x, 0, tk.z); m.group.rotation.y = tk.h;
    m.hull.rotation.x = tk.pa + Math.sin(MO.time * 37) * 0.0009; m.hull.rotation.z = tk.ra + Math.sin(MO.time * 29 + 1) * 0.0007;
    m.turret.rotation.y = tk.ty; m.gun.rotation.x = -tk.el;
    tk.recT += dt; m.barrel.position.z = -0.34 * (tk.recT < 0.05 ? tk.recT / 0.05 : Math.exp(-(tk.recT - 0.05) * 4.5));
    if (tk.odL !== tk.gL || tk.odR !== tk.gR) { tk.gL = tk.odL; tk.gR = tk.odR; gear(m, tk.odL, tk.odR); }
    // exhaust from the two silencers (a black puff when it pulls away), dust from the tracks on the move
    const F = MO.fx; tk.exT -= dt;
    if (tk.exT <= 0) { tk.exT = 0.07; const hard = MO.sat(acc / 0.8);
      for (const s of [-1, 1]) { world(tk, s * 0.56, 1.3, -3.0, V); world(tk, s * 0.56, 1.3, -4.0, V2);
        F.smoke.add({ x: V.x, y: V.y, z: V.z, vx: (V2.x - V.x) * 0.8 + rr(0.2), vy: 0.5 + Math.random() * 0.4, vz: (V2.z - V.z) * 0.8 + rr(0.2), life: 1.4 + Math.random(), size: 0.18 + hard * 0.2, grow: 1.3, r: 0.07, g: 0.07, b: 0.075, a: 0.18 + hard * 0.4, drag: 1.2, grav: -0.25, fade: 1 }); } }
    if (Math.abs(tk.v) > 0.6 || Math.abs(tk.w) > 0.15) { tk.duT -= dt;
      if (tk.duT <= 0) { tk.duT = 0.09; for (const s of [-1, 1]) { world(tk, s * TX, 0.15, -2.75, V);
        F.smoke.add({ x: V.x + rr(0.2), y: 0.12, z: V.z + rr(0.2), vx: rr(0.6), vy: 0.3 + Math.random() * 0.4, vz: rr(0.6), life: 1.2 + Math.random(), size: 0.35, grow: 1.2, r: 0.1, g: 0.085, b: 0.07, a: 0.22, drag: 1.5, grav: -0.05, fade: 1 }); } } }
  }
  function sound(tk) {
    const k = MO.sat(Math.abs(tk.v) / TK.speed), pull = MO.sat((tk.v - tk.pv0) * 8); tk.pv0 = tk.v;
    tk.load += (pull - tk.load) * 0.05;
    tk.eng.set(tk.x, 1.4, tk.z, 0.85 + 0.15 * k, 0.84 + 0.3 * k + 0.1 * tk.load);
    tk.trk.set(tk.x, 0.6, tk.z, MO.sat(Math.abs(tk.v) / 1.2 + Math.abs(tk.w) * 2) * 0.9, 0.7 + 0.5 * k);
    const P = MO.player, d = Math.hypot(P.pos.x - tk.x, P.pos.z - tk.z);
    if (d < 30 && (k > 0.1 || Math.abs(tk.w) > 0.1)) MO.fx.shake = Math.max(MO.fx.shake, 0.22 * MO.sat(1 - d / 30) * Math.max(k, 0.4));     // the ground shakes as it passes
  }

  /* the wreck: the turret lifted and knocked round, the gun down, the commander's lid blown open, blackened and burning. A
     second later the ammunition goes up: another blast and a jet of flame from the turret */
  function wreck(tk, instant) {
    const m = tk.m, t = tk.t;
    if (tk.state === 'off' || tk.state === 'drive') place(tk);
    deck(tk); tk.state = 'dead'; tk.dead = true; tk.eng.stop(); tk.trk.stop(); tk.shells.length = 0;
    tk.ty += 0.3; m.turret.rotation.set(0.04, tk.ty, -0.07); m.turret.position.y = DECK + 0.07; m.gun.rotation.x = 0.1; m.barrel.position.z = 0; m.lid.rotation.x = -2.1;
    m.hull.rotation.set(0, 0, 0); PR.darken(m.group, 0.2); PR.burn(t, DECK + 0.15, instant ? 0.8 : 1.3);
    if (!tk.light) { tk.light = { x: t.x, y: 2.8, z: t.z, c: [1, 0.45, 0.12], i: 7, d: 24, flicker: 1 }; PR.lights.push(tk.light); MO.level.relight(); }
    tk.cook = instant ? 0 : 1.2; tk.jet = 0;
  }
  function burning(tk, dt) {
    const F = MO.fx;
    if (tk.cook > 0) { tk.cook -= dt;
      if (tk.cook <= 0) { tk.m.group.updateMatrixWorld(true); V.set(0, 0.6, -0.2).applyMatrix4(tk.m.turret.matrixWorld);
        F.explosion(V.x, V.y - 0.6, V.z, 1.0); MO.audio.play('explosion', { x: V.x, y: V.y, z: V.z, vol: 1, pitch: 1.1 }); tk.jet = 2.6; } }
    if (tk.jet > 0) { tk.jet -= dt; V.set(0.42, 0.95, -0.5).applyMatrix4(tk.m.turret.matrixWorld);
      for (let i = 0; i < 3; i++) F.add.add({ x: V.x + rr(0.12), y: V.y, z: V.z + rr(0.12), vx: rr(0.8), vy: 7 + Math.random() * 5 * MO.sat(tk.jet), vz: rr(0.8), life: 0.35 + Math.random() * 0.3, size: 0.45 + Math.random() * 0.35, grow: 1.5, r: 4.5, g: 1.8, b: 0.35, a: 0.9, drag: 1.5, fade: 1 });
      if (Math.random() < 0.3) F.add.add({ x: V.x, y: V.y + 0.3, z: V.z, vx: rr(3), vy: 6 + Math.random() * 6, vz: rr(3), life: 1 + Math.random(), size: 0.04, r: 4, g: 1.6, b: 0.3, kind: 1, grav: 9, drag: 0.5 }); }
  }

  // ---- what the mission calls (through t.tank)
  function reset(tk) {
    tk.v = tk.pv = tk.pv0 = tk.w = 0; tk.ty = 0; tk.el = 0; tk.pa = tk.pw = tk.ra = tk.rw = 0; tk.recT = 9; tk.halt = 0; tk.load = 0; tk.crushK = 0;
    tk.sees = false; tk.saw = false; tk.spot = 0; tk.seenT = -99; tk.heardT = -99; tk.kx = tk.kz = tk.ky = 0; tk.lx = tk.lz = 1e9; tk.n = 0; tk.has = false; tk.yawErr = tk.elErr = 9;
    tk.reload = 2.5; tk.mg[0].n = tk.mg[1].n = 0; tk.mg[0].t = tk.mg[1].t = 0; tk.lookT = 0; tk.exT = tk.duT = 0; tk.shells.length = 0;
  }
  function show(tk) { const m = tk.m; m.group.visible = true; for (const b of tk.box) b.dead = false; }
  function go(tk) {
    const R = tk.t.route; off(tk); reset(tk); show(tk); tk.state = 'drive'; tk.ri = 1;
    tk.x = R[0][0]; tk.z = R[0][1]; tk.h = Math.atan2(R[1][0] - R[0][0], R[1][1] - R[0][1]); cols(tk, true); pose(tk, 0.016);
  }
  function place(tk) {
    const R = tk.t.route, n = R.length; if (tk.state !== 'off') off(tk); reset(tk); show(tk);
    tk.x = R[n - 1][0]; tk.z = R[n - 1][1]; tk.h = Math.atan2(R[n - 1][0] - R[n - 2][0], R[n - 1][1] - R[n - 2][1]); tk.ri = n - 1;
    park(tk); pose(tk, 0.016);
  }
  function off(tk) {
    const m = tk.m, t = tk.t; tk.state = 'off'; m.group.visible = false; for (const b of tk.box) b.dead = true; tk.eng.stop(); tk.trk.stop(); tk.shells.length = 0;
    if (tk.dead) { tk.dead = false; PR.undarken(m.group); PR.unburn(t); m.turret.rotation.set(0, 0, 0); m.turret.position.y = DECK; m.lid.rotation.x = 0; m.gun.rotation.x = 0;
      if (tk.light) { const i = PR.lights.indexOf(tk.light); if (i >= 0) PR.lights.splice(i, 1); tk.light = null; MO.level.relight(); } }
    if (tk.nav) { tk.nav = false; MO.phys.buildNav(); }
  }

  const deck = (tk) => { const t = tk.t; world(tk, 0, 0, -1.75, V); t.x = V.x; t.z = V.z; t.box = tk.box[2]; };      // the target is the engine deck, wherever the tank is
  function update(tk, dt) {
    if (tk.state === 'off') return;
    deck(tk);
    if (tk.state === 'dead') { burning(tk, dt); return; }
    const st = MO.mission.state, fight = (st === 'play' || st === 'intro') && MO.player.alive;
    tk.lookT -= dt; if (tk.lookT <= 0) { tk.lookT = TK.look; look(tk, fight); }
    if (tk.state === 'drive') drive(tk, dt);
    aim(tk, dt);
    if (fight) { gunFire(tk, dt); mgs(tk, dt); }
    for (let i = tk.shells.length - 1; i >= 0; i--) { const s = tk.shells[i]; s.t -= dt; if (s.t <= 0) { tk.shells.splice(i, 1); burst(s); } }
    if (tk.state === 'drive') { cols(tk); push(tk, dt); }
    pose(tk, dt); sound(tk);
  }

  /* the objective target: kind 'tank'. t.route ([[x, z], ...]) is where it drives; t.face (optional) its heading once parked.
     Until the mission sends it, it is not there; its charge can be set only once it has parked */
  PR.target.tank = (t) => {
    const m = model(), tk = { t: t, m: m, state: 'off', x: t.x, z: t.z, h: 0, ri: 1, odL: 0, odR: 0, gL: 0, gR: 0, cx: 1e9, cz: 1e9, ch: 0, ph: Math.random() * 6,
      mg: [{ n: 0, t: 0 }, { n: 0, t: 0 }], shells: [], dead: false, nav: false, light: null, cook: 0, jet: 0,
      box: CB.map((q) => ({ minX: 0, maxX: 0, minY: 0, maxY: q[2], minZ: 0, maxZ: 0, tag: 'metal', dead: true })),
      eng: MO.audio.loop('tank_engine'), trk: MO.audio.loop('tank_tracks') };
    MO.phys.add(tk.box); for (const b of tk.box) b.dead = true;
    reset(tk); m.group.visible = false;
    tk.go = () => go(tk); tk.place = () => place(tk); tk.off = () => off(tk);
    t.tank = tk; t.hidden = t.hidden || (() => tk.state === 'off' || tk.state === 'dead'); t.locked = t.locked || (() => tk.state !== 'park');
    TN.list = TN.list.filter((q) => MO.level.targets.indexOf(q.t) >= 0); TN.list.push(tk);
    return { group: m.group, r: 0, h: 2.5, my: 3.3, blow: (instant) => wreck(tk, instant), mend: () => off(tk), update: (dt) => update(tk, dt) };
  };
})();
