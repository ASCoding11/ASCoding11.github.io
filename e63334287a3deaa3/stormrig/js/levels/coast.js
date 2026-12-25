/*
 * The Hollin Coast (assets/world/coast.*, made by tools/world/coast.py), and what every chapter out there shares:
 *   Lv._coast(o)  the world in play: doors, lamps, the lighthouse's own beam, chimney smoke, weather with thunder in it
 *   Lv.coast      light gates to fly through, floating targets, marks on foes, a thing to fly to
 * and chapter 3, The Penny Light: home, three jobs at three machines, the suit-up, learning to fly, the first bolt caught on purpose.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, W = SR.W, F = SR.FX, C = SR.Combat, Cam = SR.Cam, V3 = T.Vector3, Lv = SR.Levels = SR.Levels || {}, HPI = Math.PI / 2, PI = Math.PI, Tl = Lv.tools, tween = Tl.tween, shot = Tl.shot, drift = Tl.drift, head = Tl.head, spot = Tl.spot, face = Tl.face, over = Tl.over, pair = Tl.pair, scene = Lv.scene, K = Lv.coast = {};
  var say = function (id, o) { return SR.say(id, o); }, snd = function (n, o) { if (SR.Audio) SR.Audio.play(n, o); }, at = function (n, p, o) { if (SR.Audio) SR.Audio.at(n, p, o); }, vec = function (x, y, z) { return new V3(x, y, z); }, P0 = new V3(), P1 = new V3(), P2 = new V3(), P3 = new V3();

  // ================================================================== the coast itself
  Lv._coast = function (o) {
    var L = Object.assign({ place: 'coast', atmos: 'home', water: { swell: 1 }, storm: false, bounds: { x0: -1500, z0: -1650, x1: 1500, z1: 1350 }, doorK: 0, penny: true,
      assets: function (p) { return SR.Mat.level('coast', p).then(function (l) { L.lv = l; L.spots = l.data.spots; L.dyn = l.dyn; L.X = l.data.extra; }); },
      build: function () {
        L.lv.nav = o.nav; SR.Mat.use(L.lv); if (SR.Audio) SR.Audio.space('sea');
        // the boathouse doors: shut until somebody opens them
        L.door = [-302.4, -297.6].map(function (x) { return W.addBox({ x: x, z: 62.28, y0: 3.6, y1: 11.5, hx: 2.5, hz: .16, mat: 'wood' }); }); L.doors(o.doors ? 1 : 0);
        // the lamp room is round: eight sides, where one square box had its corners out over the gallery
        L.lv.boxes.forEach(function (b) { if (b.y0 > 56.5 && b.hx > 1.9 && b.hx < 2.1 && Math.hypot(b.x + 332, b.z - 130) < .2) b.off = true; }); for (var i8 = 0; i8 < 4; i8++) W.addBox({ x: -332, z: 130, y0: 57.18, y1: 63.2, hx: .957, hz: 2.31, yaw: i8 * PI / 4, mat: 'metal' });
        L.gantry(o.gantry == null ? 0 : o.gantry);
        glass = SR.Fresnel(L.dyn.lantern); L.halos = []; L.lv.data.lamps.forEach(function (l) { if (!l.show) return; L.halos.push(F.halo({ pos: vec(l.p[0], l.p[1], l.p[2]), s: l.big ? 1.6 : .55, col: l.col.map(function (c) { return c * 2.6; }), k: .8, far: .012, max: l.big ? 6 : 3, flick: l.room ? .03 : 0 })); if (l.name === 'penny') flare = L.halos[L.halos.length - 1]; });
        if (SR.Audio) { L.sea = SR.Audio.loop('sea', { bus: 'amb' }); L.wind = SR.Audio.loop('wind', { bus: 'amb' }); L.gale = SR.Audio.loop('storm', { bus: 'amb' }); L.rainS = SR.Audio.loop('rain', { bus: 'amb' }); L.wind.set(0); L.gale.set(0); L.rainS.set(0); }
        if (o.make) o.make(L); },
      // 0 shut .. 1 open
      doors: function (k) { var d = L.X.doors; L.doorK = k; L.dyn.doorL.rotation.y = d.L * k; L.dyn.doorR.rotation.y = d.R * k; L.door.forEach(function (b) { b.off = k > .5; }); },
      gantry: function (k) { var d = L.X.doors; L.dyn.gantryL.rotation.y = d.gantryL * k; L.dyn.gantryR.rotation.y = d.gantryR * k; },
      begin: function () { o.begin(L); }, step: function (dt) { if (o.step) o.step(L, dt); }, end: function () { (L.off || []).forEach(function (f) { f(); }); if (SR.Build.cur) SR.Build.stop(); SR.Hud.over = null; F.rain = 0; F.roof = 0; if (o.end) o.end(L); },
      draw: function (dt, real, al) { SR.Mat.lod(L.lv, SR.R.camera); air(dt, real); if (o.draw) o.draw(L, dt, real, al); }
    }, o.level);
    L.on = function (n, f) { (L.off = L.off || []).push(SR.on(n, f)); };
    // the lighthouse turns, chimneys smoke, it thunders, and the ear is indoors or out
    var beam = null, glass = null, flare = null, th = 0, sm = 0, inside = 0, bang = 3, late = [];
    function air(dt, real) {
      var c = SR.R.camera.position, l = L.spots.lantern, A = SR.R.atmos; th += dt * .62 * (L.turnK == null ? 1 : L.turnK); if (!beam) beam = [0, 1].map(function () { return F.cone({ pos: vec(l[0], l[1], l[2]), dir: vec(0, 0, 1), len: 420, spread: .035, col: [2.2, 1.75, .95], k: .5 }); }); beam.forEach(function (b, i) { var a = th + i * PI; b.dir.set(Math.sin(a), -.035, Math.cos(a)); b.k = M.damp(b.k, L.penny ? L.penny === true ? .5 : L.penny : 0, 2, real); }); L.beamAt = th; var lit = Math.min(1, beam[0].k * 2); glass.draw(th, lit);
      // whoever a beam sweeps over sees the lamp flare up
      P0.set(c.x - l[0], c.y - l[1], c.z - l[2]); var far = M.smooth((P0.length() - 8) / 40); P0.normalize(); var fl = M.smooth((Math.abs(P0.x * Math.sin(th) + P0.z * Math.cos(th)) - .982) / .017) * M.sat(1 - Math.abs(P0.y + .035) * 2.4); flare.k = lit * (.12 + .7 * far + 1.5 * fl * (.35 + .65 * far)); flare.s = 3 + 2 * fl; flare.max = 9 + 14 * fl;
      sm -= dt; if (sm <= 0) { sm = .16; var S = L.X.smoke, i = Math.floor(Math.random() * S.length), s = S[i]; if (s && Math.hypot(s[0] - c.x, s[2] - c.z) < 420) F.p({ x: s[0], y: s[1], z: s[2], vx: .6, vy: 1.1, vz: .9, life: 7, s0: .5, s1: 4.6, r: .32, g: .31, b: .32, a: .22, look: 1, wind: 1, tile: F.TILE.SMOKE }); }
      var r = (A.rain || 0) * (1 - SR.Clouds.high), room = W.zoneAt && W.zoneAt(c.x, c.y, c.z); if (room === undefined) { var z = L.lv.data.zones[0]; room = z && c.x > z.x0 && c.x < z.x1 && c.z > z.z0 && c.z < z.z1 && c.y > z.y0 && c.y < z.y1; } var to = room ? 1 : 0; if (to !== L.room) { L.room = to; if (SR.Audio) SR.Audio.space(to ? 'room' : 'sea'); } inside = M.damp(inside, to, 4, real); F.rain = r; F.roof = to; var P = G.player, v = P ? P.vel.length() : 0;
      if (r > .3 && dt > 0) { bang -= dt; if (bang <= 0) { bang = M.rnd(3.5, 10); var a = Math.random() * 6.28, d = M.rnd(300, 900), k = M.lerp(.7, .25, (d - 300) / 600); P1.set(c.x + Math.sin(a) * d, A.ceil[0] * .8, c.z + Math.cos(a) * d); SR.R.strike(P0.subVectors(P1, c), k); if (d < 750) F.bolt(P1, P2.set(P1.x + M.rnd(-60, 60), 0, P1.z + M.rnd(-60, 60)), { w: 1.1, life: .32, fork: 4, k: 1.2, flick: .05 }); late.push({ t: d / 340, k: k }); } }
      for (var j = late.length - 1; j >= 0; j--) { late[j].t -= dt; if (late[j].t <= 0) { snd('thunder', { vol: late[j].k * .8, rate: M.rnd(.75, 1.05) }); late.splice(j, 1); } }
      if (!L.sea) return; L.sea.set(M.lerp(.55, .12, inside) * M.sat(1.25 - c.y / 150), 1); L.wind.set((M.sat(v / 95) * .75 + M.sat(c.y / 120) * .2) * (1 - inside), .75 + M.sat(v / 110) * .7); L.gale.set(r * M.lerp(.62, .16, inside)); L.rainS.set(r * M.lerp(.5, .24, inside));
    }
    return L;
  };

  // ================================================================== things to fly through, and at
  // light gates: a ring of light over a channel buoy, in the plane that yaw faces. g = K.gates(L, list of [x, y, z, yaw], { R, each(i), done() })
  function gold() { return new T.MeshBasicMaterial({ color: 0xffffff, transparent: true, depthWrite: false, blending: T.AdditiveBlending, fog: true }); } SR.R.makes.gates = function (add) { var g = new T.TorusGeometry(1, .1, 3, 3), m = gold(); add(new T.Mesh(g, m), function () { g.dispose(); m.dispose(); }); };
  K.gates = function (L, list, o) {
    var R0 = o.R || 7.5, geo = new T.TorusGeometry(R0, .17, 8, 60), geo2 = new T.TorusGeometry(R0 * .90, .05, 6, 60), H = { i: 0, n: list.length, done: false, list: [], hits: 0 }, tm = 0, nr = new V3();
    list.forEach(function (s, i) { var m = gold(), g = new T.Group(), a = new T.Mesh(geo, m), b = new T.Mesh(geo2, m); g.add(a, b); g.position.set(s[0], s[1], s[2]); g.rotation.y = s[3]; L.root.add(g); var bu = SR.Mat.make(L.lv, 'chanlight'); bu.position.set(s[0], 0, s[2]); bu.visible = W.terrainH(s[0], s[2]) < -1.5; L.root.add(bu); H.list.push({ g: g, m: m, b: b, bu: bu, s: s, k: 0, out: 0, c: g.position, cone: F.cone({ pos: vec(s[0], 2.2, s[2]), dir: vec(0, 1, 0), len: s[1] + 26, spread: .05, col: [2.4, 1.9, .9], k: 0 }) }); });
    H.at = function () { var q = H.list[Math.min(H.i, H.n - 1)]; return q.c; };
    H.step = function (P) { var q = H.list[H.i]; if (!q || H.done) return; if (!H.was || H.was.distanceTo(P.cpos) > 9) H.was = P.cpos.clone(); nr.set(Math.sin(q.s[3]), 0, Math.cos(q.s[3])); P0.copy(H.was).sub(q.c); P1.copy(P.cpos).sub(q.c); H.was.copy(P.cpos); var a = P0.dot(nr), b = P1.dot(nr); if (a * b > 0 || Math.abs(a - b) < 1e-5) return; P0.lerp(P1, a / (a - b)); if (P0.length() > R0 + (o.wide || 1.4)) return; q.out = .001; H.i++; var last = H.i >= H.n; at(last ? 'gateLast' : 'gatePass', q.c, { rate: 1 + H.i * .04, k: 3 }); snd(last ? 'gateLast' : 'gatePass', { vol: .6, rate: 1 + H.i * .04 }); F.ring(q.c.x, q.c.y, q.c.z, R0 * .8, R0 * 2.1, .45, [4, 3, 1.2], { n: nr, a: .55 }); F.light(q.c, 40, .3, [1, .8, .4], 30); Cam.punch(4); SR.haptic('tick', 2); if (last) H.done = true; if (o.each) o.each(H.i, last); };
    H.draw = function (dt) { tm += dt; H.list.forEach(function (q, i) { var on = i === H.i ? 1 : i === H.i + 1 ? .34 : i < H.i ? 0 : .10; if (q.out > 0) { q.out += dt; q.g.scale.setScalar(1 + q.out * 1.6); on = Math.max(0, 1 - q.out * 2.4); } q.k = q.out > 0 ? on : M.damp(q.k, H.off ? 0 : on, 5, dt); var f = q.k * (i === H.i ? 1 + .18 * Math.sin(tm * 5) : 1) * M.lerp(.16, 1, M.sat((q.c.distanceTo(SR.R.camera.position) - 7) / 46)); q.m.color.setRGB(4.4 * f, 3.1 * f, 1.25 * f); q.g.visible = q.k > .01; q.b.rotation.z = tm * .6; q.cone.k = q.out > 0 ? 0 : q.k * .30; var y = SR.Water.height(q.s[0], q.s[2]); q.bu.position.y = y; SR.Water.slope(q.s[0], q.s[2], P3); q.bu.rotation.set(P3.z * -.5 || 0, 0, P3.x * .5 || 0); }); };
    H.end = function () { H.list.forEach(function (q) { q.g.removeFromParent(); q.bu.removeFromParent(); q.m.dispose(); F.drop(q.cone); }); geo.dispose(); geo2.dispose(); H.list = []; }; return H;
  };
  // the false light: a lamp as big as a lighthouse's, in the wrong place, sweeping the sea and calling ships in. q.on: lit
  K.light = function (L, p) {
    var q = { p: p, on: 0, k: 0, a: -2.4, wide: .55, h: F.halo({ pos: p, s: 4.6, col: [8, 5.5, 2.1], k: 0, far: .022, max: 27 }), c: F.cone({ pos: p, dir: vec(-.7, 0, -.7), len: 760, spread: .042, col: [1.5, 1.02, .42], k: 0 }), w: { p: [p.x, p.y, p.z], col: [1.6, 1.05, .42], k: 0 }, t: 0 }; SR.Water.lamps.push(q.w);
    q.draw = function (dt) { q.t += dt; q.k = M.damp(q.k, q.on ? 1 : 0, q.on ? 2.6 : 9, dt); var a = q.a + Math.sin(q.t * .55) * q.wide, c = SR.R.camera.position, f = 1; q.c.dir.set(Math.sin(a), -.012, Math.cos(a)); P3.subVectors(c, p).normalize(); f = Math.pow(M.sat(P3.dot(q.c.dir)), 30); q.h.k = q.k * (.75 + .06 * Math.sin(q.t * 23) + f * 1.5); q.c.k = q.k * .8; q.w.k = q.k * 26; };
    q.end = function () { F.drop(q.h); F.drop(q.c); var i = SR.Water.lamps.indexOf(q.w); if (i >= 0) SR.Water.lamps.splice(i, 1); }; return q;
  };
  // lightning called down on places: a ring closes on the water, then the bolt. st.call(x, z, { t: how long the warning is, r, dmg, after })
  K.strikes = function () {
    var l = [], q = { list: l }, up = vec(0, 0, 0), dn = vec(0, 0, 0);
    q.call = function (x, z, o) { o = o || {}; var s = { x: x, z: z, t: -(o.after || 0), T: (o.t || 1.1) / (SR.settings.difficulty === 'hard' ? 1.15 : 1), r: o.r || 8.5, dmg: o.dmg == null ? 24 : o.dmg, on: false, y: o.y }; l.push(s); return s; };
    q.step = function (dt) {
      var P = G.player; for (var i = l.length - 1; i >= 0; i--) {
        var s = l[i], y = s.y == null ? SR.Water.height(s.x, s.z) : s.y; s.t += dt; if (s.t < 0) continue; if (!s.on) { s.on = true; F.sign(s.x, y + .9, s.z, s.r, s.r, s.T, [.9, 1.7, 3.6], { w: .42 }); F.sign(s.x, y + .9, s.z, s.r * 2.3, s.r, s.T, [.7, 1.3, 2.8], { w: .3, a: .8, spin: .5 }); at('lightningNear', P1.set(s.x, y + 10, s.z), { vol: .4, rate: 1.7 }); }
        // a thread of sparks climbs from the ring, so it can be seen from low over the water at speed
        if (Math.random() < dt * 30) { up.set(s.x + M.rnd(-s.r, s.r) * .7, y, s.z + M.rnd(-s.r, s.r) * .7); dn.set(up.x * .5 + s.x * .5, y + M.rnd(8, 34) * M.sat(s.t / s.T), up.z * .5 + s.z * .5); F.bolt(up, dn, { w: .09, life: .11, k: .8 }); } if (s.t < s.T) continue; l.splice(i, 1);
        up.set(s.x + M.rnd(-40, 40), Math.min(320, SR.R.atmos.ceil[0] * .8), s.z + M.rnd(-40, 40)); dn.set(s.x, y, s.z); F.bolt(up, dn, { w: 1.0, life: .32, fork: 4, k: 1.6, col: [1.6, 2.6, 5], flick: .05 }); F.light(dn.setY(y + 3), 130, .35, [.65, .8, 1], 60); if (s.y == null) { F.splash(s.x, y, s.z, 3); F.steam(s.x, y, s.z, P0.set(0, 9, 0), 8, 4); } else F.boom(dn, 4); F.ring(s.x, y + .4, s.z, 1, s.r * 1.6, .4, [1.1, 2.3, 5.5], { a: .7 }); SR.R.strike(P0.subVectors(dn, Cam.pos).setY(Math.abs(P0.y) + 5), .8); at('lightningBig', dn, { k: 4 }); Cam.quake(dn, 12);
        if (P && !P.dead && P.hurt && Math.hypot(P.cpos.x - s.x, P.cpos.z - s.z) < s.r) { if (P.S && P.S.storm > 0 && P.S.drink <= 0) { P.stormT = 0; P.S.stormT = Math.max(P.S.stormT, 1.04); } else { P.hurt(s.dmg, { kind: 'arc', from: dn.clone(), dir: P0.set(P.cpos.x - s.x, 4, P.cpos.z - s.z).normalize().clone(), at: P.cpos.clone(), force: 8 }); if (P.safe <= 0 && P.vel) P.vel.y += 4; } }
      }
    }; return q;
  };
  // (the last shell gives way to that fifth one well before its own rim, in rags: where it simply ended there was a straight edge up the sky)
  // the storm wall: a ring of cloud as high as the sky, turning round the Storm Engine, with lightning walking about in it. Four shells of one
  // noise at four depths, worked out along each line of sight, so it has depth from outside and from in; from outside a fifth, across the middle,
  // gives it a torn outline that spreads under the clouds. w = K.wall(L): w.k how much of it there is (0 .. 1), w.fury how often it flickers
  var WC = K.WALL = { x: 150, z: -1150, r: 330, R: 430 };
  K.wall = function (L) {
    var R = SR.R, H = 500, N = R.q.detail ? 3 : 2, fl = [0, 1, 2, 3].map(function () { return new T.Vector4(0, 0, .1, 0); }), foot = SR.Water.foot, U = { tNoise: { value: R.noise }, tCl1: R.clU.tCl1, tCl2: R.clU.tCl2, uFootC: foot.col, uC: { value: new T.Vector3(WC.x, WC.z, H) }, uT: { value: 0 }, uK: { value: 1 }, uLit: { value: vec(.092, .108, .132) }, uDark: { value: vec(.0085, .0125, .021) }, uTop: { value: vec(0, 0, 0) }, uFl: { value: fl }, uSkyFog: R.fogU, uFogD: { value: 0 }, uBolt: R.skyU.uBolt, uSunDir: R.skyU.uSunDir, uSunCol: R.skyU.uSunCol };
    var head = [R.CLOUD_LIT, 'uniform sampler2D tNoise; uniform vec3 uC; uniform float uT, uK, uFogD; uniform vec3 uLit, uDark, uTop, uSunDir, uSunCol; uniform vec4 uFl[4]; uniform vec3 uSkyFog[6]; uniform vec4 uBolt; varying vec3 vW;',
      // lightning inside it: a light in the cloud, a little behind what you see, so that every heap round it is lit on its own side
      'vec3 flick( float an, float h, vec4 s, vec2 b, float f ){ float k = 0.0; for ( int j = 0; j < 4; j++ ) { float da = fract( uFl[ j ].x - an + 0.5 ) - 0.5, w = uFl[ j ].z * 6.2831853; vec3 l = vec3( da * 6.2831853, ( uFl[ j ].y - h ) * 1.35, - 0.7 * w ); float d2 = dot( l.xy, l.xy ) / ( w * w ); k += uFl[ j ].w * clLit( s, b, normalize( l ) ) * ( exp( - d2 * 0.45 ) + 0.22 * exp( - d2 * 0.05 ) ); }\n k *= f; return vec3( 0.36, 0.54, 1.0 ) * k / ( 1.0 + 0.55 * k ); }',
      // the cloud at one place on the wall (u: how far round, h: how high): big heaps, smaller ones on them, and a slow noise so that no two stretches are alike
      'void cloud( float u, float h, float sp, float f, out vec4 s, out vec2 b, out vec4 n ){ vec2 uv = vec2( u * 3.0 + h * 0.36 + sp * 3.0 + f * 0.37, h * 0.72 - uT * 0.0025 + f * 0.43 ), u2 = vec2( u * 10.0 + h * 1.2 + sp * 11.0 + f * 0.7, h * 2.4 - uT * 0.007 ); n = texture2D( tNoise, vec2( u * 2.0 + h * 0.3 + sp * 2.0 + f * 0.5, h * 0.45 ) ); vec4 s2 = texture2D( tCl1, u2 ); s = texture2D( tCl1, uv ); b = texture2D( tCl2, uv ).rg; s = s * ( 0.62 + 1.05 * s2 ) + 0.10 * s2; s *= 0.55 + 0.90 * n.r; b.y = clamp( b.y * ( 0.35 + 1.1 * n.r ) + ( s2.b - 0.4 ) * 0.5, 0.0, 1.0 ); }',
      'void main(){ vec3 ro = cameraPosition, rd = normalize( vW - ro ); vec2 o = ro.xz - uC.xy, d = rd.xz; float A = max( dot( d, d ), 1e-5 ), B = dot( o, d ), S0 = 1e5, a = 0.0, y0 = vW.y; vec3 c = vec3( 0.0 ); vec2 sd = normalize( uSunDir.xz + 1e-4 ); vec4 s, n; vec2 b;',
      ' for ( int i = 0; i < ' + N + '; i++ ) { float f = float( i ) / ' + (N - 1).toFixed(1) + '; bool last = i == ' + (N - 1) + ';',
      '  #ifdef INSIDE\n  float r = ' + WC.r.toFixed(1) + ' + f * 95.0, D = B * B - A * ( dot( o, o ) - r * r ), ok = 1.0, t = ( - B + sqrt( max( D, 0.0 ) ) ) / A;\n  #else\n  float r = 415.0 - f * 90.0, D = B * B - A * ( dot( o, o ) - r * r ), rim = sqrt( max( D, 0.0 ) ) / ( r * sqrt( A ) ), ok = smoothstep( 0.0, 0.32, rim ), t = ( - B - sqrt( max( D, 0.0 ) ) ) / A;\n  #endif',
      '  vec3 p = ro + rd * t; if ( ok > 0.0 && t > 0.0 && S0 > 9e4 ) { S0 = t; y0 = p.y; } vec2 nm = ( p.xz - uC.xy ) / r; float an = atan( nm.x, nm.y ) / 6.2831853, a2 = fract( an ), u = fwidth( an ) <= fwidth( a2 ) + 1e-5 ? an : a2, h = p.y / uC.z; cloud( u, h, uT * ( 0.0125 - 0.0045 * f ), f, s, b, n );',
      '  float m = smoothstep( 0.30, 0.72, b.y ) * ok * step( 0.0, t );',
      '  #ifdef INSIDE\n  if ( last ) m = 1.0; m *= 1.0 - smoothstep( 0.80, 0.98, h + ( n.r - 0.5 ) * 0.2 ); float up = clLit( s, b, vec3( 0.0, 0.85, 0.527 ) ), lam = 0.0;\n  #else\n  if ( last ) m = ok * step( 0.0, t ) * smoothstep( 0.22, 0.92, rim + ( n.r - 0.5 ) * 0.55 + ( b.y - 0.5 ) * 0.35 ); float up = clLit( s, b, vec3( 0.0, 0.77, 0.638 ) ), sl = dot( sd, nm ), lam = clLit( s, b, normalize( vec3( dot( sd, vec2( nm.y, - nm.x ) ), 0.35, sl ) ) ) * smoothstep( - 0.75, 0.6, sl );\n  #endif',
      '  vec3 cc = mix( uDark, uLit * 1.9, up * ( 0.38 + 0.75 * h ) ) + uTop * ( 0.05 + h * h * 1.5 ) * up + uSunCol * lam * 0.085; cc *= 1.0 - 0.30 * f;',
      '  cc += flick( an, h, s, b, 1.0 - 0.25 * f ) + vec3( 0.55, 0.62, 0.8 ) * uBolt.w * 0.16 * ( 0.15 + b.x ); c += ( 1.0 - a ) * m * cc; a += ( 1.0 - a ) * m; }',
      // the middle of it, seen edge on: where the outline is, and what is behind the shells
      ' #ifndef INSIDE\n float tc = - B / A, bq = ( o.x * d.y - o.y * d.x ) / sqrt( A ), yc = ro.y + rd.y * tc, hc = yc / uC.z; vec4 e1 = texture2D( tNoise, vec2( bq / 1050.0 + uT * 0.0016 * sign( bq ), hc * 0.55 - uT * 0.0022 ) ); vec2 eu = vec2( bq / 420.0 + uT * 0.003 * sign( bq ), hc * 1.15 - uT * 0.004 ); vec4 es = texture2D( tCl1, eu ); vec2 eb = texture2D( tCl2, eu ).rg;',
      ' float Re = 350.0 + 70.0 * smoothstep( 0.22, 0.0, hc ) + 330.0 * pow( smoothstep( 0.42, 1.15, hc ), 1.5 ), ed = smoothstep( 0.0, 1.0, ( Re - abs( bq ) ) / 120.0 + ( e1.r - 0.5 ) * 1.2 + ( eb.y - 0.5 ) * 0.9 + 0.25 );',
      ' vec3 bc = mix( uDark, uLit * 1.7, clLit( es, eb, vec3( 0.0, 0.77, 0.638 ) ) * ( 0.35 + 0.6 * hc ) * ( 0.6 + 0.8 * e1.r ) ) + uSunCol * 0.085 * clLit( es, eb, vec3( sign( bq * ( sd.x * d.y - sd.y * d.x ) ) * 0.94, 0.34, 0.0 ) ) * clamp( bq * ( sd.x * d.y - sd.y * d.x ) / 300.0 + 0.3, 0.0, 1.0 ) + vec3( 0.55, 0.62, 0.8 ) * uBolt.w * 0.16 * eb.x; for ( int j = 0; j < 4; j++ ) bc += vec3( 0.36, 0.54, 1.0 ) * min( uFl[ j ].w, 2.0 ) * 0.12 * exp( - pow( ( hc - uFl[ j ].y ) * 5.0, 2.0 ) ) * eb.x;',
      ' c += ( 1.0 - a ) * bc; a = ed * ( 1.0 - smoothstep( 0.72, 1.02, hc + ( e1.r - 0.5 ) * 0.22 ) ); if ( S0 > 9e4 ) { S0 = max( tc, 0.0 ); y0 = yc; } y0 = min( y0, yc + 40.0 );\n #else\n c /= max( a, 1e-3 );\n #endif',
      // the foot of it is torn water
      ' float fa = atan( vW.x - uC.x, vW.z - uC.y ) / 6.2831853; vec4 f1 = texture2D( tCl1, vec2( fa * 13.0 + uT * 0.10, max( y0, 0.0 ) / 165.0 ) ), f2 = texture2D( tCl1, vec2( fa * 41.0 + uT * 0.36, max( y0, 0.0 ) / 55.0 ) ); float fn = f1.b * 0.75 + f2.b * 0.45, ft = smoothstep( 1.0, 0.1, max( y0, 0.0 ) / ( 9.0 + 78.0 * fn ) ); c = mix( c, uFootC * ( 0.30 + 0.95 * fn ), ft * 0.92 );\n #ifdef INSIDE\n a = max( a, ft * 0.95 );\n #else\n a = max( a, ft * 0.9 * smoothstep( 455.0, 380.0, abs( bq ) ) );\n #endif',
      ' vec3 dv = rd, fc = mix( uSkyFog[0], uSkyFog[1], pow( 1.0 - clamp( dv.y, 0.0, 1.0 ), 4.0 ) ) + vec3( 0.55, 0.62, 0.8 ) * uSkyFog[4].x * ( 0.14 + 1.5 * pow( max( dot( dv, uSkyFog[5] ), 0.0 ), 7.0 ) ); c = mix( c, fc, 1.0 - exp( - uFogD * max( S0, 0.0 ) ) );',
      '\n #ifndef INSIDE\n a *= smoothstep( - 9.0, 1.0, y0 );\n #endif\n gl_FragColor = vec4( c, clamp( a, 0.0, 1.0 ) * uK );', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\n').replace('uniform vec3 uC;', 'uniform vec3 uC, uFootC;'), vs = 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4( position, 1.0 ); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }';
    var mk = function (g, inside) { var m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: head, defines: inside ? { INSIDE: 1 } : {}, transparent: true, depthWrite: false, side: inside ? T.BackSide : T.FrontSide, fog: false })); m.position.set(WC.x, 0, WC.z); m.renderOrder = -5; m.frustumCulled = m.visible = false; L.root.add(m); return m; };
    var out = mk(new T.LatheGeometry([[470, -8], [455, 120], [500, 270], [640, 400], [760, 520]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 72), false), inn = mk(new T.CylinderGeometry(WC.r, WC.r, H + 20, 72, 1, true).translate(0, H / 2 - 2, 0), true), next = .5, w = { k: 1, U: U, t: 0, fury: 1, out: out, inn: inn, where: 'out' };
    w.at = function (p) { return Math.hypot(p.x - WC.x, p.z - WC.z); };
    // a stroke inside it, at an angle round the ring (or anywhere)
    w.flick = function (a, h, k) { var q = fl[0]; fl.forEach(function (v) { if (v.w < q.w) q = v; }); q.set(a == null ? Math.random() - .5 : a / 6.2831853, h == null ? M.rnd(.12, .8) : h, M.rnd(.022, .055), (k || 1) * M.rnd(1.4, 3) * (SR.settings.flashes ? 1 : .35)); return q; };
    w.draw = function (dt) {
      var c = R.camera.position, d = w.at(c); w.t += dt; U.uT.value = w.t; U.uK.value = w.k; w.where = d < WC.r ? 'in' : d > 470 + Math.max(0, c.y - 120) * .75 ? 'out' : 'wall'; out.visible = w.k > .01 && w.where === 'out'; inn.visible = w.k > .01 && w.where === 'in'; U.uFogD.value = R.fog.density * (inn.visible ? .5 : .28); w.top = M.damp(w.top || 0, R.atmosName === 'eye' ? 1 : 0, 1.5, dt); U.uTop.value.set(.30, .33, .30).multiplyScalar(w.top); foot.col.value.copy(U.uLit.value).multiplyScalar(1.5).addScaledVector(U.uTop.value, .5); foot.at.value.set(WC.x, WC.z, w.where === 'in' ? WC.r : 418, w.where === 'wall' ? 0 : w.k);
      fl.forEach(function (v) { v.w *= Math.exp(-dt * 6.5); if (v.w > .5 && v.w < 2 && Math.random() < dt * 9) v.w *= 1.7; }); next -= dt; if (next <= 0) { next = M.rnd(.25, 1.5) / w.fury; var q = w.flick(); if (d < 900 && Math.random() < .5) { var a = q.x * 6.2831853; at('thunder', P1.set(WC.x + Math.sin(a) * 380, 120, WC.z + Math.cos(a) * 380), { vol: .35 * w.k, rate: M.rnd(.7, 1), k: 9 }); } }
    };
    w.end = function () { foot.at.value.w = 0; [out, inn].forEach(function (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); }); }; return w;
  };
  // an old marker buoy that nobody needs any more. Whatever hits it rings its bell; to an iron one (tarred black) small blasts do no more than that
  function tar(L, g) {
    if (!L.tar) { L.tar = g.children.map(function (o) { var q = o.geometry.clone(), t = q.attributes._tint, i, r, k; for (i = 0; i < t.count; i++) { r = t.getX(i); if (r > t.getY(i) * 1.7) { k = r * .22; t.setXYZ(i, k * .95, k, k * 1.08); } } return q; }); var off = SR.on('levelClear', function () { off(); L.tar.forEach(function (q) { q.dispose(); }); L.tar = null; }); }
    g.children.forEach(function (o, i) { o.geometry = L.tar[i]; });
  }
  K.buoy = function (L, x, z, iron) {
    var g = SR.Mat.make(L.lv, 'buoy'), p = vec(x, 1.6, z), f = { kind: 'target', iron: !!iron, c: p, aim: p, pos: p, vel: vec(0, 0, 0), r: 1.35, half: .6, hp: iron ? 30 : 24, hpMax: iron ? 30 : 24, alive: true, lockMax: 1, team: 'none', g: g, t: Math.random() * 9, rock: 0, rung: 0 }; if (iron) tar(L, g); L.root.add(g); G.foes.push(f);
    f.float = function (dt) { if (!f.alive) return; f.t += dt; var y = SR.Water.height(x, z); g.position.set(x, y, z); SR.Water.slope(x, z, P3); f.rock = Math.max(0, f.rock - dt * .7); g.rotation.set((P3.z || 0) * -.6 + Math.sin(f.t) * .05, 0, (P3.x || 0) * .6 + Math.sin(f.t * 8) * .24 * f.rock * f.rock); p.y = y + 1.7; };
    f.hurt = function (d, h) {
      f.rock = 1; if (G.time > f.rung) { f.rung = G.time + .22; at('bell', p, { k: 4, vol: .5, rate: M.rnd(1.62, 1.7) }); } if (iron && h.kind === 'bolt') { h.blocked = h.glance = true; if (f.ring) f.ring(f); return; }
      f.hp -= d; if (f.hp > 0) return; f.alive = false; F.boom(p, 2.8, { noMark: true }); F.splash(x, 0, z, 2.4); at('boomS', p, { k: 3 }); SR.Foes.toss(g, vec(M.rnd(-5, 5), M.rnd(13, 19), M.rnd(-5, 5)).addScaledVector(h.dir || P0.set(0, 0, 0), 7), 6, { r: .6 }); f.team = 'gone'; SR.emit('ko', f, h); SR.emit('target', f);
    }; f.float(0); return f;
  };
  // a shoal of lanterns, down out of the cloud somewhere ahead of the hero (a: which way, instead)
  K.shoal = function (n, d, a, o) { var P = G.player; if (a == null) a = Cam.yaw + M.rnd(-.4, .4); return SR.Foes.shoal(n, P.pos.x + Math.sin(a) * d, Math.max(44, P.pos.y + 38), P.pos.z + Math.cos(a) * d, o).list; };
  // marks over everybody still standing, and over nobody else. K.marks(list): called each frame. A mark belongs to the one it is over, not to a place in the list
  var tags = 0; K.marks = function (list, far) {
    var n = 0, P = G.player, A = SR.Hud.marks, seen = {}; list.forEach(function (f) { if (!f.alive) return; n++; if (f.shoal) { if (f.shoal.lead && f.shoal.lead !== f) return; f.shoal.lead = f; } if (far && P && P.cpos.distanceTo(f.aim || f.c) > far) return; var id = 'f' + (f.tag || (f.tag = ++tags));      // (one mark for a whole shoal)
      seen[id] = 1; if (!A[id]) SR.Hud.mark(id, function () { return SR.Hud.seen(f); }, { kind: 'foe', foe: f }); });
    for (var k in A) if (!seen[k] && /^f\d+$/.test(k)) SR.Hud.unmark(k); return n;
  };
  K.unmark = function () { Object.keys(SR.Hud.marks).forEach(function (k) { if (/^f\d+$/.test(k)) SR.Hud.unmark(k); }); };
  // Whoever is still about when a part of the chapter is over: the goal says how many, and after `sec` seconds they lose heart and make off
  K.rest = function* (list, sec) {
    var of = K.marks(list), t = 0, last = -1, P = G.player; if (of) yield function (dt) { t += dt; var n = K.marks(list); if (n !== last && n) SR.Hud.goal('Bring down the rest', { n: of - n, of: of }); last = n; return n <= 0 || t > sec; };
    list.forEach(function (x) { if (!x.alive || !x.o) return; x.shoal = null; x.o.home = new V3(P.pos.x + 700, 90, P.pos.z - 500); x.o.hush = true; SR.after(9, function () { if (x.alive) { x.alive = false; if (x.dispose) x.dispose(); x.gone = true; } }); }); K.unmark(); if (SR.Hud.goalText === 'Bring down the rest') SR.Hud.goal(null);
  };
  // Taking the Breakwater apart: every part that can be hurt gets its mark, a word when shots only ring on the hull. What comes back says what is left to do
  K.apart = function (L, b) {
    var told = 0, when = -99; b.tagged = true; L.on('dull', function (f) { if (f !== b || b.stage !== 'body' || told > 2 || G.time - when < 25) return; told++; when = G.time; SR.Hud.tip('The hull is armour. Hit what is marked', 5); });   // (three times in a fight: what never leaves is not read. The crosshair goes on saying it)
    return function () { var l = b.live(), m = b.mastsUp(); SR.Hud.goal(l && m ? 'Break its arms at the shoulders, and the masts on its back' : l ? 'Break its arms at the shoulders' : m ? 'Break the masts on its back' : 'Put out her light', l + m ? { n: 5 - l - m, of: 5 } : null); };
  };
  // Kit in the air somewhere, for a scene
  K.pose = function (P, x, y, z, yaw) { P.place(x, y, z, yaw); Cam.snap(yaw, 0); P.vel.set(0, 0, 0); };
  // What going down costs. On Hard: back to the save point (true: the menu has taken over). Otherwise one of the three charges
  K.toll = function (P) { if (SR.settings.difficulty === 'hard') { SR.Menu.fail('The rig is down', 1.6); return true; } P.charge = Math.max(0, P.charge - 1); return false; };
  // The rig goes down, and gets back up: a breath of black, then near the fight again.
  // back() says where: [x, y, z, yaw, speed]; more() is what the other side has made of the time. If a scene has begun meanwhile it has already picked Kit up
  // Tern has a word for three or more who really go down together, and now and then only. All of them: when nobody is left anywhere near
  K.praise = function (L) {
    var l = [], last = -99; L.on('ko', function (f) {
      if (G.cine || f && f.friend) return; var t = G.time; l = l.filter(function (x) { return t - x < 1; }); l.push(t); if (l.length !== 3 || t - last < 40) return; last = t;
      SR.after(.9, function () { var P = G.player; say(l.length > 3 && P && !G.foes.some(function (q) { return q.alive && !q.ghost && q.team !== 'none' && (q.aim || q.c).distanceTo(P.cpos) < 320; }) ? 'x_multi2' : 'x_multi1', { soft: 1 }); });
    });
  };
  K.downs = function (L, stat, back, more) {
    L.on('playerDown', function () { SR.run(function* () {
      var P = G.player; stat.down = (stat.down || 0) + 1; SR.Hud.tip(null); SR.Hud.lost(true); SR.Hud.card('', 'The rig is down', 2.2); say(stat.down % 2 ? 'x_down1' : 'x_down2', { soft: 1 }); G.noPause = true; yield 1.0; if (!P.dead) { G.noPause = false; SR.Hud.lost(false); return; }
      if (K.toll(P)) return; SR.fade(1, .9); yield 1.15; if (P.dead) { P.revive(); if (more) more(); P.S.stun = 0; P.frozen = false; C.missiles.length = 0; var b = back(), g = W.floor(b[0], 300, b[2], {}); K.pose(P, b[0], Math.max(b[1], g ? g.y + 12 : 0), b[2], b[3]); P.vel.set(Math.sin(b[3]) * (b[4] || 0), 0, Math.cos(b[3]) * (b[4] || 0)); P.safe = 3; }
      G.noPause = false; SR.Hud.lost(false); SR.fade(0, .5);
    }, 'down'); });
  };
  K.first = function* (P, sec) { Cam.cine = null; yield sec || .01; };

  // ================================================================== 3  THE PENNY LIGHT
  var SHELL = ['boot*', 'toe*', 'ankle*', 'shin*', 'calf*', 'flapin*', 'flapout*', 'knee*', 'thigh*', 'seat*', 'belt', 'prow', 'hip0*', 'hip1*', 'small2', 'flank2*', 'belly2', 'small1', 'flank1*', 'belly1', 'small0', 'flank0*', 'belly0', 'back*', 'rib*', 'chest*', 'uparm*', 'elbow*', 'fore*'], COIL = ['spine', 'pod*', 'vane0*', 'vane1*', 'sprat*', 'feather0*', 'feather1*', 'feather2*', 'forka*', 'forkb*', 'knuckle*', 'hand*'], LENS = ['core', 'socket', 'shade*', 'collar', 'helm', 'brow', 'cheek*', 'chin'];
  function both(l) { var o = []; l.forEach(function (n) { if (/\*/.test(n)) o.push(n.replace('*', '_l'), n.replace('*', '_r')); else o.push(n); }); return o; }
  Lv[3] = function () {
    var P, st, su, ket, mor, vane, tern, gates = null, buoys = [], wreck = [], wisps = [], ferry = null, fl = null, stat = SR.Menu.tally({ gates: 0, ko: 0 }), L = Lv._coast({ begin: begin, nav: false, step: step, draw: draw, end: function () { if (gates) gates.end(); }, level: { people: ['kit', 'kitsuit', 'morwenna', 'vane'], rigs: ['kittiwake', 'kettle', 'wisp'], makes: ['sheet', 'lit', 'lots', 'arms', 'gates', 'chanlight', 'marigold'] } });

    function begin() {
      var cp = L.opts.cp || 0, k = L.spots.kettle; SR.Hud.show(true); SR.Guard.on = false; L.on('ko', function (f) { if (f.kind === 'wisp') stat.ko++; }); K.praise(L); K.downs(L, stat, function () { return [P.pos.x, Math.max(50, P.pos.y + 24), P.pos.z, Cam.yaw]; }); L.on('line', function (id, w) { who = w; });
      ket = SR.Build.statue('kettle', k[0], k[1], k[2], k[3], { whole: true, pose: false }); tern = [0, 1, 2, 3].map(function (i) { return F.halo({ pos: vec(-296.13 - i * .08, 6.10, 82.33), s: .17, col: i === 2 ? [2.6, 1.6, .6] : [.8, 2.0, 2.6], k: .15, far: .004, max: .5 }); }); mor = SR.Foes.friend('morwenna', -297.35, 4.6, 81.35, { yaw: .75, say: 'mor' });
      wreck = [0, 1, 2, 3, 4].map(function (i) { return hulk(L.dyn['wreck' + i], i); });
      if (cp < 2) { P = G.player = SR.Foot({ body: 'kit' }); P.canThrow = false; st = SR.Build.statue('kittiwake', -300, 4.6, 74.2, PI, {}); if (cp === 1) st.show(both(SHELL.concat(COIL, LENS)), 1); P.place(-298.2, 4.6, 78.2, .4); Cam.snap(.6, -.05); }
      else { L.doors(1); L.gantry(1); fly(-300, 4.4, 52); mor.dispose(); if (cp === 3) K.pose(P, -290, 28, -264, 1.14); if (cp === 4) { K.pose(P, 60, 40, -330, 3.0); SR.R.setAtmos('storm'); L.storm = true; } }
      if (SR.Audio) SR.Audio.music(cp >= 2 ? 'fly' : 'home'); SR.run(story(cp), 'story');
    }
    function fly(x, y, z) { P = G.player = SR.Bird(); P.charge = 1; P.sky = .001; P.place(x, y, z, PI); Cam.snap(PI, -.04); }   // (one charge from the workshop, and no more until the storm gives it some)
    // What the Big Light does to a ship: the piece is torn along ragged lines into n sheets, each with an inside, and hot where it tore. Made once, while the chapter loads; m: the piece as it lies there
    function tear(m, n) {
      var me = null; m.updateMatrixWorld(true); m.traverse(function (o) { if (o.isMesh && !me) me = o; }); var g = me.geometry, A = g.attributes, ix = g.index, N3 = new T.Matrix3().getNormalMatrix(me.matrixWorld), V = [], tri = [], i, j, k, q = [], a = vec(0, 0, 0), b = vec(0, 0, 0);
      function vert(i) { var v = V[i]; if (!v) { a.fromBufferAttribute(A.position, i).applyMatrix4(me.matrixWorld); b.fromBufferAttribute(A.normal, i).applyMatrix3(N3).normalize(); v = V[i] = [a.x, a.y, a.z, b.x, b.y, b.z, A.uv.getX(i), A.uv.getY(i), A._tint.getX(i), A._tint.getY(i), A._tint.getZ(i), A._tint.getW(i), A._mat.getX(i), A._mat.getY(i), A._mat.getZ(i), A._mat.getW(i)]; } return v; }
      function mid(u, v) { return u.map(function (x, i) { return (x + v[i]) / 2; }); } function far(u, v) { return Math.hypot(u[0] - v[0], u[1] - v[1], u[2] - v[2]); }
      for (i = 0; i < ix.count; i += 3) { q.push([vert(ix.getX(i)), vert(ix.getX(i + 1)), vert(ix.getX(i + 2))]); while (q.length) { var t = q.pop(), l = [far(t[0], t[1]), far(t[1], t[2]), far(t[2], t[0])], w = l[0] >= l[1] && l[0] >= l[2] ? 0 : l[1] >= l[2] ? 1 : 2; if (l[w] < 1.7) { tri.push(t); continue; } var u = t[w], v = t[(w + 1) % 3], o = t[(w + 2) % 3], h = mid(u, v); q.push([u, h, o], [h, v, o]); } }
      // where it tears: each sheet is what lies nearest to one of n places, in a space that is a little crumpled, so no edge is straight
      function crumple(v) { var x = v[0], y = v[1], z = v[2]; return [x + .42 * Math.sin(y * 2.1 + z * 1.7) + .22 * Math.sin(z * 5.3 - y * 3.1), y + .42 * Math.sin(z * 1.9 + x * 2.3) + .22 * Math.sin(x * 5.7 + z * 2.3), z + .42 * Math.sin(x * 2.2 - y * 1.6) + .22 * Math.sin(y * 4.9 + x * 3.7)]; }
      function at3(t) { return [(t[0][0] + t[1][0] + t[2][0]) / 3, (t[0][1] + t[1][1] + t[2][1]) / 3, (t[0][2] + t[1][2] + t[2][2]) / 3]; }
      var C_ = tri.map(at3), seed = [C_[C_.length >> 1]]; while (seed.length < n) { var bd = -1, bi = 0; C_.forEach(function (c, i) { var d = 1e9; seed.forEach(function (s) { d = Math.min(d, far(c, s)); }); if (d > bd) { bd = d; bi = i; } }); seed.push(C_[bi]); }
      tri.forEach(function (t) { t.forEach(function (v) { if (v.length < 17) v.push.apply(v, crumple(v)); }); });
      return seed.map(function (si, me_) {
        var pl = []; seed.forEach(function (sj, j) { if (j === me_) return; var x = sj[0] - si[0], y = sj[1] - si[1], z = sj[2] - si[2], l = Math.hypot(x, y, z); pl.push([x / l, y / l, z / l, (x * (sj[0] + si[0]) + y * (sj[1] + si[1]) + z * (sj[2] + si[2])) / 2 / l]); });
        function inn(p, v) { return p[3] - p[0] * v[16] - p[1] * v[17] - p[2] * v[18]; }
        var out = []; tri.forEach(function (t) { var y = t; for (var k = 0; k < pl.length && y.length > 2; k++) { var p = pl[k], o = []; for (var i = 0; i < y.length; i++) { var u = y[i], w = y[(i + 1) % y.length], du = inn(p, u), dw = inn(p, w); if (du >= 0) o.push(u); if (du >= 0 !== dw >= 0) { var f = du / (du - dw); o.push(u.map(function (x, q) { return x + (w[q] - x) * f; })); } } y = o; } for (i = 2; i < y.length; i++) out.push([y[0], y[i - 1], y[i]]); });
        if (out.length < 3) return null;
        var c = [0, 0, 0], nn = [0, 0, 0], r = 0, n = out.length * 6, P_ = new Float32Array(n * 3), N_ = new Float32Array(n * 3), U_ = new Float32Array(n * 2), T_ = new Uint8Array(n * 4), M_ = new Uint8Array(n * 4), z = 0; out.forEach(function (t) { var e = at3(t); c[0] += e[0] / out.length; c[1] += e[1] / out.length; c[2] += e[2] / out.length; });
        out.forEach(function (t) { for (var side = 0; side < 2; side++) for (k = 0; k < 3; k++) { var v = t[side ? 2 - k : k], f = side ? -1 : 1, x = v[0] - c[0], y = v[1] - c[1], zz = v[2] - c[2], e = 1e9, d = side ? .55 : 1; pl.forEach(function (p) { e = Math.min(e, inn(p, v)); }); var hot = Math.max(0, 1 - e / .16);
          P_.set([x - (side ? v[3] * .04 : 0), y - (side ? v[4] * .04 : 0), zz - (side ? v[5] * .04 : 0)], z * 3); N_.set([v[3] * f, v[4] * f, v[5] * f], z * 3); U_.set([v[6], v[7]], z * 2); T_.set([M.lerp(v[8] * d, HOT[0], hot) * 255, M.lerp(v[9] * d, HOT[1], hot) * 255, M.lerp(v[10] * d, HOT[2], hot) * 255, v[11] * 255], z * 4); M_.set([Math.round(v[12] * 255), v[13] * 255, hot * 112, Math.round(v[15] * 255)], z * 4); r = Math.max(r, Math.hypot(x, y, zz)); if (!side) { nn[0] += Math.abs(v[3]) * (v[3] * v[5] < 0 ? -1 : 1); nn[1] += v[4]; nn[2] += Math.abs(v[5]); } z++; } });
        var g2 = new T.BufferGeometry(); g2.setAttribute('position', new T.BufferAttribute(P_, 3)); g2.setAttribute('normal', new T.BufferAttribute(N_, 3)); g2.setAttribute('uv', new T.BufferAttribute(U_, 2)); g2.setAttribute('_tint', new T.BufferAttribute(T_, 4, true)); g2.setAttribute('_mat', new T.BufferAttribute(M_, 4, true)); g2.boundingSphere = new T.Sphere(vec(0, 0, 0), r); var o = new T.Mesh(g2, me.material); o.castShadow = me.castShadow; o.receiveShadow = me.receiveShadow; o.position.set(c[0], c[1], c[2]); return { m: o, r: r, n: vec(nn[0], nn[1], nn[2]).normalize(), c: o.position.clone() };
      }).filter(Boolean);
    }
    // a sheet of her on fire: flames where it tore, and a tail of smoke while it flies; on the rock it burns down. The torn edges go from yellow-hot to char
    var HOT = [.88, .40, .12], CHAR = [.17, .13, .11];
    function ablaze(b) { var t = 0, T_ = M.rnd(9, 16), at_ = b.m.geometry.attributes._mat, ti = b.m.geometry.attributes._tint, H0 = at_.array.slice(), C0 = ti.array.slice(), tc = 0, cool = M.rnd(1.1, 2.0); return function (d, dt) { t += dt; tc -= dt; if (tc <= 0 && t < cool * 3.4) { tc = .1; var hk = Math.exp(-t / cool), ar = at_.array, tr = ti.array, w; for (var ci = 2; ci < ar.length; ci += 4) if (H0[ci]) { ar[ci] = H0[ci] * hk; w = H0[ci] / 112 * (1 - hk) * 255; tr[ci - 2] = C0[ci - 2] - w * (HOT[0] - CHAR[0]); tr[ci - 1] = C0[ci - 1] - w * (HOT[1] - CHAR[1]); tr[ci] = C0[ci] - w * (HOT[2] - CHAR[2]); } at_.needsUpdate = ti.needsUpdate = true; } var k = d.down ? Math.max(0, 1 - (t - 2) / T_) : 1, p = d.m.position; if (k <= 0) return; if (Math.random() < dt * (d.down ? 9 : 34) * k) { a_.set(M.rnd(-1, 1), M.rnd(-1, 1), M.rnd(-1, 1)).multiplyScalar(b.r * .55).applyQuaternion(d.m.quaternion).add(p); F.p({ x: a_.x, y: a_.y, z: a_.z, vx: d.v.x * .15, vy: 2 + d.v.y * .1, vz: d.v.z * .15, life: M.rnd(.7, 1.2), s0: .7 + b.r * .22, s1: 1.6 + b.r * .5, r: .09, g: .083, b: .076, a: .95 * k, drag: 1.4, grav: -2.4, tile: F.TILE.BILLOW + (Math.random() < .5 ? 1 : 0), look: 2, cool: M.rnd(1.6, 2.6), spin: M.rnd(-1, 1), wind: .7 }); }
      if (Math.random() < dt * (d.down ? 3 : 8) * k) F.p({ x: p.x + M.rnd(-1, 1), y: p.y + 1, z: p.z + M.rnd(-1, 1), vx: 0, vy: 2.4, vz: 0, life: M.rnd(3, 6), s0: 1.4 + b.r * .3, s1: 5 + b.r, r: .07, g: .066, b: .062, a: .75 * k, drag: .8, grav: -1.1, tile: F.TILE.SMOKE + (Math.random() < .5 ? 1 : 0), look: 1, fade: .3, spin: M.rnd(-.4, .4), wind: 1 }); }; }
    var a_ = vec(0, 0, 0);
    // a piece of the wreck on Gannet Rock: only the Big Light can shift it
    function hulk(m, i) { var b = new T.Box3().setFromObject(m), c = b.getCenter(vec(0, 0, 0)), s = b.getSize(vec(0, 0, 0)), f = { kind: 'wreck', c: c, aim: c, pos: c, r: Math.max(s.x, s.z) * .42, half: s.y * .2, hp: 85, hpMax: 85, alive: true, ghost: true, far: false, team: 'none', m: m, bits: (L.opts.cp || 0) < 4 ? tear(m, i < 3 ? 6 : 3) : [] }; G.foes.push(f); f.hurt = function (d, h) { if (h.kind !== 'beam') return; f.hp -= d; if (Math.random() < .5) F.glow(h.at.x, h.at.y, h.at.z, 3, [5, 2.6, .7], .12); if (f.hp <= 0) burst(f, h); }; return f; }
    function burst(f, h) { if (!f.alive) return; f.alive = false; F.boom(f.c, 7); F.boom(P0.copy(f.c).add(P1.set(M.rnd(-3, 3), 3, M.rnd(-3, 3))), 5, { noMark: true }); F.chips(f.c.x, f.c.y, f.c.z, 0, 1, 0, 22, [.2, .07, .04], { speed: 17, size: 2.2 }); at('boom', f.c, { k: 5 }); Cam.quake(f.c, 160); SR.haptic('boom'); if (f.m.parent) f.m.parent.remove(f.m); f.m.traverse(function (o) { if (o.geometry) o.geometry.dispose(); });
      // out from the middle of her and up; most of it over the edge of the rock, into the sea
      f.bits.forEach(function (b, i) { L.root.add(b.m); var v = P0.subVectors(b.c, f.c).setY(0).normalize().multiplyScalar(M.rnd(4, 8)).clone(); v.addScaledVector(h.dir, 3); v.y = M.rnd(10, 19); v.z += i % 3 === 2 ? M.rnd(-3, 4) : M.rnd(9, 17); SR.Foes.toss(b.m, v, 150, { ws: M.rnd(1.2, 3.2), r: Math.min(1.1, .35 + b.r * .16), flat: b.n, len: b.r * .8, sink: b.r * .6, each: ablaze(b), end: function () { b.m.geometry.dispose(); } }); });
      SR.emit('wreck', f); L.lv.boxes.forEach(function (b) { if (b.wreck != null && Math.hypot(b.x - f.c.x, b.z - f.c.z) < f.r + 2) b.off = true; }); }

    // ================================================================ home
    function job(n, label, line, r) { var h = { done: false }, a = L.X.jobs[n], s = L.spots[{ press: 'press', wind: 'wind', lens: 'lensStand' }[n]]; SR.Hud.mark('goal', vec(a.at[0], a.at[1] + .55, a.at[2])); SR.Hud.goal(label); SR.Use.add({ pos: vec(a.at[0], a.at[1] + .1, a.at[2]), r: r || 2, label: label, act: function () { h.done = true; } }); return { h: h, go: function* () { yield h; SR.Hud.unmark('goal'); SR.Hud.goal(null); P.place(s[0], s[1], s[2], s[3]); if (n === 'press') L.dyn.press.visible = false; if (line) say(line, SR.talking ? null : { now: 1 }); var o = { at: vec(a.at[0], a.at[1], a.at[2]), yaw: a.yaw }, q = function (r, u, f) { var s1 = Math.sin(a.yaw), c1 = Math.cos(a.yaw); return vec(a.at[0] - c1 * r + s1 * f, a.at[1] + u, a.at[2] + s1 * r + c1 * f); }; if (n === 'wind') { o.eye = q(.34, .60, .62); o.see = q(0, .30, -.10); o.fov = 50; } if (n === 'lens') { o.eye = q(.84, .62, -.60); o.see = q(-.02, .44, .16); o.fov = 40; o.up = .455; o.back = .30; } yield SR.Build.play(n, o); L.dyn.press.visible = true; } }; }
    // what has just been made goes up on the gantry
    function* hang(list, ids, away) { yield* scene(function* () { P.place(-299.2, 4.6, 70.9, .28); P.look = [.12, 0]; var l = both(list); P.watch = vec(-300, 6.1, 74.2); drift(vec(-297.7, 6.50, 69.2), vec(-298.15, 6.36, 69.35), vec(-300.1, 5.80, 74.2), vec(-300.1, 5.86, 74.2), 4.5, 46); yield .4; st.show(l, false, 2.1 / l.length); yield 2.7; for (var i = 0; ids && i < ids.length; i++) yield say(ids[i]); P.look = null; }); P.look = null; st.show(both(list), 1); P.place(-298.7, 4.6, 71.4, .6); Cam.snap(-1.2, -.06); }

    function* home() {
      yield* scene(function* () {
        P.place(-299.7, 4.6, 78.6, .75); P.still = true; P.look = [0, 0]; mor.watch = vec(-296.3, 5.9, 82.2);
        drift(vec(-248, 38, 22), vec(-262, 31, 40), vec(-322, 38, 124), vec(-318, 34, 116), 9, 44); SR.Hud.card('Chapter 3', 'The Penny Light', 5); yield 1.4; yield say('c3_01'); mor.watch = P.pos; P.watch = mor; face(mor, { to: P, side: -.42, d: 1.8, fov: 32 }); yield .2; yield say('c3_02'); yield .2;
      });
      var mic = { done: false }; P.still = false; P.look = null; P.place(-300.6, 4.6, 73.4, .5); Cam.snap(.5, -.04); mor.watch = vec(-296.3, 5.9, 82.2); SR.Hud.tip('{move} to walk, {look} to look', 5); SR.Hud.goal('Try the microphone'); SR.Hud.mark('goal', vec(-296.5, 5.95, 82.1)); SR.Use.add({ pos: vec(-297.2, 5.6, 81.3), r: 2.3, label: 'Switch it on', act: function () { mic.done = true; } }); yield mic; SR.Hud.unmark('goal'); SR.Hud.goal(null); SR.Hud.tip(null); snd('uiTick', { vol: 1 });
      yield* scene(function* () {
        P.place(-299.7, 4.6, 78.6, .75); P.still = true; P.look = [0, 0]; if (SR.talking) yield function () { return !SR.talking; }; drift(vec(-297.6, 6.12, 80.5), vec(-297.0, 6.05, 80.8), vec(-296.2, 6.05, 82.3), vec(-296.2, 6.05, 82.3), 6, 44); P.watch = vec(-296.2, 6.05, 82.3); yield .25; yield say('c3_03'); mor.watch = P.pos; face(P, { to: P.watch, side: .42, d: 1.7, fov: 31 }); yield .1; yield say('c3_04'); drift(vec(-299.0, 6.3, 80.2), vec(-298.7, 6.25, 80.4), vec(-296.2, 6.1, 82.3), vec(-296.2, 6.1, 82.3), 4, 34); yield say('c3_05'); yield .7;
        // the harbourmaster calls
        snd('woodCreak'); vane = SR.Foes.friend('vane', -295.1, 4.6, 80.1, { yaw: -HPI, say: 'vane' }); vane.watch = P.pos; P.place(-300.3, 4.6, 77.6, 1.15); mor.go(-301.6, 78.7, 1.3, .3); vane.go(-297.7, 78.6, 1.25, .3); P.watch = vane; vane.a.face.mood = 'smile'; vane.a.face.k = .35; over(P, vane, { side: -1, far: 1.5, wide: .95, h: .14, fov: 38 }); yield 1.7; mor.watch = function () { return vane || P; }; vane.watch = P.pos; face(vane, { to: P, side: -.4, d: 1.9, fov: 29 }); yield .15; yield say('c3_10'); yield .15; face(P, { to: vane, side: .42, d: 1.7, fov: 30 }); yield .1; yield say('c3_11'); yield .15; face(vane, { to: P, side: -.4, d: 1.75, fov: 27 }); yield .1; yield say('c3_12'); pair(P, vane, { side: -1, d: 2.6, sec: 9, fov: 50 }); say('c3_13'); yield 3.1; face(vane, { to: P, side: -.32, d: 1.6, fov: 25, push: .12 }); if (SR.talking) yield function () { return !SR.talking; }; yield .3; vane.watch = null; vane.go(-295.0, 80.35, 1.35, .3); yield .5; P.actor.face.mood = 'focus'; face(P, { to: vec(-295.0, 6.2, 80.35), side: .5, d: 1.5, fov: 30, push: .14 }); yield 1.6; snd('woodCreak', { rate: .9 }); vane.dispose(); vane = null; shot(vec(-297.1, 6.05, 80.7), vec(-296.2, 6.05, 82.3), 44); yield say('c3_14'); yield .3;
      });
      if (vane) { vane.dispose(); vane = null; } P.still = false; P.look = null; mor.stop(); mor.pos.set(-298.9, 4.6, 69.2); mor.pp.copy(mor.pos); mor.a._fresh = 3; mor.watch = function () { return P.pos; }; P.place(-300.4, 4.6, 69.4, -1.0); Cam.snap(-1.2, -.06);
      // the plan, told on the way to the press
      say('c3_16'); say('c3_17'); say('c3_18'); yield* job('press', 'Press the shell', 'c3_20').go(); yield* hang(SHELL); mor.pos.set(-301.0, 4.6, 78.7); mor.pp.copy(mor.pos); mor.a._fresh = 3;
      yield* job('wind', 'Wind the coil', 'c3_21').go(); yield* hang(COIL);
      say('c3_19'); yield* job('lens', 'Seat the lens', 'c3_22').go(); say('c3_23'); yield* hang(LENS); SR.Menu.checkpoint(1);
    }

    // ================================================================ the suit goes on
    var loc = function (x, y, z) { return P3.set(x, y, z).applyMatrix4(st.actor.root.matrixWorld).clone(); };
    function swap() { su.whole(); st.actor.root.visible = false; P.dispose(); fly(-300, 4.6, 74.2); P.frozen = true; P.can.fly = P.can.fire = P.can.sprat = P.can.beam = P.can.dash = P.can.melee = false; }
    function* suitup() {
      var h = { done: false }; SR.Hud.goal('Put it on'); SR.Hud.mark('goal', vec(-300, 6.2, 74.2)); SR.Use.add({ pos: vec(-300, 5.6, 73.7), r: 2.2, label: 'Step into the gantry', act: function () { h.done = true; } }); yield h; SR.Hud.unmark('goal'); SR.Hud.goal(null); P.frozen = true; yield SR.fade(1, .35); P.actor.root.visible = false; P.unseen = true;
      var s = st.suit, glow = s.mat.userData.u.uGlow.value; st.hide(); st.body(true); su = SR.SuitUp(st); s.want.visor = 1; s.want.vane = 0; glow[0].w = 0; s.want.shade = -.45; st.actor.faceAt = null; mor.pos.set(-303.2, 4.6, 73.0); mor.pp.copy(mor.pos); mor.a._fresh = 3; mor.watch = vec(-300, 6, 74.2);
      if (SR.Audio) SR.Audio.music('fly', 1.2);
      yield* scene(function* () {
        var w = function (p, a, fov, o) { shot(loc(p[0], p[1], p[2]), loc(a[0], a[1], a[2]), fov, o); }, dr = function (p, q, a, b, sec, fov) { drift(loc(p[0], p[1], p[2]), loc(q[0], q[1], q[2]), loc(a[0], a[1], a[2]), loc(b[0], b[1], b[2]), sec, fov); }, t;
        su.wide = 1; dr([.2, .55, 4.6], [0, .95, 4.0], [0, 1.35, 0], [0, 1.25, 0], 6, 46); SR.fade(0, .6); snd('suitGantry'); yield .3; tween(1.6, function (k) { su.wide = 1 - k; }); yield say('c3_30'); w([-.55, 1.72, 1.25], [0, 1.62, 0], 34); yield say('c3_31'); w([1.9, 1.9, 2.4], [0, 1.2, 0], 40); yield say('c3_32');
        // boots, greaves, breastplate
        dr([.85, .28, 1.35], [.62, .22, 1.25], [0, .16, .05], [0, .16, .05], 1.6, 44); t = su.play('feet', 1.05); yield .35; say('c3_33'); yield t; dr([-1.15, .55, 1.65], [-.75, .85, 1.75], [0, .5, 0], [0, .72, 0], 2.4, 46); t = su.play(['legs', 'hips'], 1.15); yield t.t - .15; dr([.55, .85, 1.15], [.35, 1.2, 1.2], [0, 1.0, 0], [0, 1.18, 0], 1.1, 40); su.play('waist', .8); yield .75; dr([.95, 1.45, 2.0], [.42, 1.42, 1.5], [0, 1.28, 0], [0, 1.30, 0], 3.0, 42); t = su.play('chest', 1.0); yield t;
        // the lamp went in dark and shut: now it opens and comes up
        snd('charge', { vol: .7 }); w([.24, 1.36, .85], [0, 1.33, 0], 34); yield .12; s.want.shade = 1; tween(.34, function (k) { glow[0].w = 6 * k * k; }); yield .18; F.light(loc(0, 1.36, .80), 1.1, .9, [1, .8, .45], 5); yield .62; s.want.shade = 0; tween(.5, function (k) { glow[0].w = 6 - 3.6 * k; });
        // coil, vanes, fists
        say('c3_34'); dr([-1.25, 1.95, -1.75], [-1.0, 1.75, -1.85], [0, 1.45, -.1], [0, 1.35, -.1], 2.2, 44); t = su.play('pods', .95); yield t; s.want.vane = 1; s.want.pod = 1; snd('suitLock', { vol: .8 }); yield .55; s.want.vane = 0; s.want.pod = 0; dr([1.05, 1.30, .95], [.95, 1.05, .85], [.42, 1.12, 0], [.58, .98, .02], 2.4, 42); t = su.play('arms', 1.0); yield t.t - .1; s.want.fork = 1; yield .22; s.at('forka_l', st.by.forka_l.def.pivot, P1); F.arcs(P1.x, P1.y, P1.z, .55, 5); F.light(P1, 12, .2, [.5, .75, 1], 5); snd('zapFoe', { vol: .5 }); yield .35; s.want.fork = 0;
        // and the helmet
        dr([.50, 1.72, 1.15], [.16, 1.68, .95], [0, 1.66, 0], [0, 1.66, 0], 2.6, 36); t = su.play('helm', .95); yield t; yield .25; s.want.visor = 0; snd('suitVisor'); yield .55; glow[3].w = 5; F.light(loc(0, 1.66, .5), 9, .4, [1, .55, .2], 3); snd('suitPower'); yield .35;
        // through Kit's eyes
        SR.fade(1, .08); yield .12; swap(); P.actor.root.visible = false; G.cine = false; SR.Hud.bars(false); w([0, 1.66, .1], [0, 1.64, 5], 62); SR.Hud.boot(4.6, { name: 'Kittiwake', list: [['Lamp', 'lit'], ['Fork', 'live'], ['Casters', 'both hot'], ['Sprats', 'twelve'], ['Wings', 'free'], ['Tern', 'here']], tags: [[vec(L.spots.kettle[0], 6.3, L.spots.kettle[2]), 'Kettle. Retired.', -1], [vec(-300, 9.0, 61.8), 'Doors. Open them.', 1], [vec(-294.5, 5.5, 67.4), 'Oilskins. Not today.', -1]] }); SR.fade(0, .25); yield 2.3; var vis = say('c3_35'); yield 1.5; snd('doorsOpen'); tween(3.4, L.doors); yield vis; yield .5; Tl.cine(true);
        // the doors
        P.actor.root.visible = true; tween(1.8, function (k) { L.gantry(k); su.wide = k * 3; }); snd('suitSlide'); dr([.7, .8, -2.2], [0, 1.4, -1.0], [0, 1.45, 3], [0, 1.6, 6], 3.4, 48); yield 2.3; dr([-1.6, .5, 2.3], [-1.3, .55, 1.9], [0, 1.25, 0], [0, 1.3, 0], 2.6, 42); yield say('c3_36'); yield .2;
      });
      if (P.kind !== 'bird') swap(); SR.Hud.bootT = 9; L.doors(1); L.gantry(1); SR.fade(0, .1); st.dispose(); var i = G.actors.indexOf(st); if (i >= 0) G.actors.splice(i, 1); su.end(); st = null; P.actor.root.visible = true; P.frozen = false; P.place(-300, 4.6, 66.4, PI); Cam.snap(PI, -.04); say('c3_37'); SR.Hud.goal('Walk out onto the slip'); SR.Hud.mark('goal', vec(-300, 4.2, 50)); yield function () { return P.pos.z < 58 || P.pos.y > 16; }; SR.Hud.unmark('goal'); SR.Menu.checkpoint(2);
    }

    // ================================================================ the air
    // the first flight: out ahead of the slip, a long left bend into the Gut, wide round its far end, flat out over open water, and home through the Needle's Eye to the old buoys
    var LESSON = [[-316, 40, -138], [-384, 32, -207], [-490, 27, -254], [-600, 24, -274], [-722, 20, -243], [-855, 17, -256], [-1060, 22, -240], [-1165, 34, -330], [-1050, 38, -432], [-830, 20, -438], [-640, 18, -380], [-420, 19, -330], [-292, 34, -262]];
    LESSON = LESSON.map(function (q, i, p) { var a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)]; return [q[0], q[1], q[2], Math.atan2(b[0] - a[0], b[2] - a[2])]; });
    function* learn() {
      SR.Hud.goal('Rise'); SR.Hud.tip('Hold {jump} to rise', 30, function () { return P.mode !== 'ground' && P.pos.y > 9; }); yield function () { return P.mode !== 'ground' && P.pos.y > 11; }; yield say('c3_40'); P.can.fly = true; SR.Hud.goal('Fly'); say('c3_41'); SR.Hud.tip('Hold {sprint} and look where you want to go', 30, function () { return P.mode === 'fly'; }); yield function () { return P.mode === 'fly' && P.spd > 25; }; P.can.dash = true;
      gates = K.gates(L, LESSON, { R: 8.5, wide: 9, each: function (i, last) { SR.Hud.goal('Fly through the channel lights', { n: i, of: LESSON.length }); if (i === 9) say('c3_43', { soft: 1 }); if (i === 2) SR.Hud.tip('Keep holding {sprint}: the longer you hold it, the faster you go', 7, function () { return P.spd > 80; }, 'once'); if (last) SR.Hud.unmark('goal'); } }); SR.Hud.goal('Fly through the channel lights', { n: 0, of: LESSON.length }); SR.Hud.mark('goal', gates.at); say('c3_42'); var t0 = G.time, knots = false; yield function () { if (!knots && P.mode === 'fly' && P.spd > 54 && gates.i > 0) { knots = true; say('c3_44', { soft: 1 }); } return gates.done; }; stat.gates = G.time - t0; SR.Hud.toast(SR.t('Channel lights: {t} seconds', { t: stat.gates.toFixed(1) })); yield 1.2; gates.off = true; SR.Menu.checkpoint(3);
    }
    // eight old buoys: three close by for the forks, and five that lie together, so one sweep of the head takes them all
    var BUOYS = [[-238, -236], [-222, -200], [-206, -252], [-292, -124], [-270, -137], [-248, -122], [-226, -134], [-203, -120]];
    function* targets() {
      P.can.fire = P.can.fly = P.can.dash = P.can.melee = true; P.can.sprat = false; P.can.beam = false; BUOYS.forEach(function (q, i) { buoys.push(K.buoy(L, q[0], q[1], i === 1 || i > 2)); }); var left = function (some) { K.marks(some || buoys); return buoys.filter(function (b) { return b.alive; }).length; }, close = buoys.slice(0, 3), n = 8; if (gates) SR.after(3, function () { if (gates) { gates.end(); gates = null; } });
      SR.Hud.goal('Shoot the old buoys', { n: 0, of: 3 }); say('c3_45'); SR.Hud.tip('{fire} to blast. Hold {aim} for a heavy one', 30); var iron = buoys[1], hint = 0; function word() { if (!iron.alive || hint > G.time) return; hint = G.time + 9; SR.Hud.tip('The black one is iron. Hold {aim} until it hums, then let go', 8, function () { return !iron.alive; }); } iron.ring = function () { if (++iron.rings > 1) word(); }; iron.rings = 0; yield function () { var k = left(close); if (k !== n) { n = k; SR.Hud.goal('Shoot the old buoys', { n: Math.min(3, 8 - k), of: 3 }); if (k === 6) word(); } return k <= 5; };
      P.can.sprat = true; P.spratT = 0; SR.Hud.goal('Launch the sprats at the rest', { n: 0, of: n }); say('c3_46'); SR.Hud.tip('Hold {sprat}, look across them all, and let go', 40); var of = n, sent = 0, rung = 0; hint = 0; L.on('volley', function () { sent++; }); buoys.forEach(function (b) { b.ring = function () { if (++rung < 3 || hint > G.time) return; rung = 0; hint = G.time + 9; SR.Hud.tip('Blasts only ring their bells. Hold {sprat}, look across them all, and let go', 40); }; });
      yield function () { var k = left(); P.spratT = Math.min(P.spratT, 1.5); if (k !== n) { n = k; SR.Hud.goal('Launch the sprats at the rest', { n: of - k, of: of }); if (!k && !sent) SR.Hud.tip('Launch them all the same: hold {sprat}, and let go', 40); } return k <= 0 && sent; }; SR.Hud.tip(null); K.unmark(); SR.Hud.goal(null); yield .8;
      // the Big Light, on something that can take it
      wreck.forEach(function (f) { f.ghost = false; }); SR.Hud.goal('Turn the Big Light on the wreck'); var mid = vec(0, 0, 0); wreck.forEach(function (f) { mid.addScaledVector(f.c, 1 / wreck.length); }); SR.Hud.mark('goal', mid, { label: 'Gannet Rock' }); say('c3_47'); yield function () { return P.pos.distanceTo(mid) < 210; }; SR.Hud.unmark('goal'); P.can.beam = true; P.charge = 1; SR.Hud.tip('{beam} for the Big Light. Hold it on the wreck', 30, function () { return P.S.beam > 0; }); var kit = false; L.on('beamStart', function () { if (!kit) { kit = true; say('c3_48', { now: 1 }); } }); var told = false; L.on('beamEnd', function () { if (!told) { told = true; SR.Hud.tip('Every Big Light takes a whole charge', 6); } }); var gone = function () { return wreck.filter(function (f) { return !f.alive; }).length; }, quiet = 0; yield function (dt) { K.marks(wreck); if (gone() && P.S.beam <= 0) quiet += dt; if (P.S.beam <= 0 && P.charge < 1) P.charge = Math.min(P.chargeMax, P.charge + dt * .5); return gone() >= 4 || quiet > 1.6 && gone() >= 2; }; wreck.forEach(function (f, i) { if (f.alive) SR.after(.12 + i * .14, function () { burst(f, { dir: P0.subVectors(f.c, P.cpos).normalize() }); }); }); K.unmark(); SR.Hud.goal(null); SR.slow && SR.slow(.35, .7); yield 1.7; yield say('c3_49'); yield .8; SR.Menu.checkpoint(4);
    }
    function* tempest(cp) {
      P.can.sprat = P.can.beam = P.can.fire = P.can.fly = P.can.dash = P.can.melee = true; if (cp < 4) { SR.R.weather('storm', 13); if (SR.Audio) SR.Audio.music('home', 3); } yield 2.2; yield say('c3_50'); yield say('c3_51'); say('c3_52'); L.storm = true; if (cp >= 4) P.charge = .3; SR.Hud.goal('Climb into the storm'); SR.Hud.mark('goal', spot(L, 'stormCall')); yield function () { return P.pos.y > 46; }; SR.Hud.unmark('goal'); SR.Hud.goal('Catch the lightning'); say('c3_53'); var got = 0; L.on('stormCatch', function () { got++; }); SR.Hud.tip('Hold {storm}: fist up, and wait for it', 40, function () { return got > 0; }); yield function (dt) { P.stormT = Math.min(P.stormT, .5); return got > 0; }; P.sky = 1; yield 1.3; SR.Hud.goal(null); yield say('c3_54');
      // and something in the storm has been watching
      SR.Hud.toast('Full charge'); if (SR.Audio) SR.Audio.music('fight', .8); yield .6; say('x_p2'); swarm(5); var all = 15, was = -1, till = function (k) { return function () { var l = K.marks(wisps) + (all - wisps.length); if (l !== was) { was = l; SR.Hud.goal('Bring down the storm lanterns', { n: all - l, of: all }); } return l <= k; }; }; SR.Hud.goal('Bring down the storm lanterns', { n: 0, of: all }); SR.Hud.tip('{storm} catches another bolt when the storm is ready', 8, SR.In.tried('storm'), 'once'); yield till(13); var ran = false; L.on('ram', function () { ran = true; }); SR.Hud.tip('Fly straight through them at full speed. The suit can take it', 9, function () { return ran; }); yield till(11);
      // and then ten of them with one mind between them
      wisps = wisps.concat(K.shoal(10, 125)); say('x_p10', { soft: 1 }); SR.Hud.tip('Hold {sprat}, sweep it across all of them, and let go', 9, SR.In.tried('sprat')); yield till(0); K.unmark(); SR.Hud.goal(null); if (SR.Audio) SR.Audio.music('home', 3); yield 2.4;
    }
    function swarm(n) { var a = Math.random() * 6; for (var i = 0; i < n; i++) { a += 6.28 / n; wisps.push(SR.Foes.wisp(P.pos.x + Math.sin(a) * M.rnd(70, 105), Math.max(26, P.pos.y + M.rnd(4, 26)), P.pos.z + Math.cos(a) * M.rnd(70, 105), {})); } }

    // a light where there is none
    function* porthveor() {
      yield* scene(function* () {
        P.god = true; K.pose(P, 128, 58, 20, .57); P.frozen = true; fl = K.light(L, vec(487, 9, 556)); ferry = SR.Mat.make(L.lv, 'marigold'); L.root.add(ferry); L.ferryK = 0;
        SR.fade(0, .4); drift(vec(124.2, 60.2, 13.8), vec(125.6, 59.6, 15.6), vec(300, 30, 280), vec(330, 26, 330), 7, 42); yield 1.2; snd('lampOn'); fl.on = 1; yield say('c3_60'); shot(function () { return P0.set(P.cpos.x + 1.25, P.cpos.y + .75, P.cpos.z + 1.35); }, function () { return P1.set(P.cpos.x, P.cpos.y + .68, P.cpos.z); }, 32); yield say('c3_61'); var f0 = L.spots.ferryStart; drift(vec(f0[0] - 96, 15, f0[2] + 72), vec(f0[0] - 118, 11, f0[2] + 66), vec(f0[0] - 14, 6, f0[2] + 6), vec(f0[0] - 34, 6, f0[2] + 16), 5, 34); yield say('c3_62'); shot(function () { return P0.set(P.cpos.x + .15, P.cpos.y + .30, P.cpos.z + 2.15); }, function () { return P1.set(P.cpos.x, P.cpos.y + .62, P.cpos.z); }, 34); P.suit.want.vane = 1; yield say('c3_63'); yield .15;
        shot(vec(140, 57, 40), function () { return P1.copy(P.cpos); }, 58); P.frozen = false; Cam.yaw = .57; Cam.pitch = -.02; P.auto = { x: 0, y: 1, sprint: 1 }; snd('sonic', { vol: .7 }); yield 1.5; SR.fade(1, .7); yield .8;
      });
      SR.fade(1, .02); P.auto = null; P.frozen = true; yield .4; K.pose(P, 128, 58, 20, .57); SR.Menu.done([['Channel lights', stat.gates ? stat.gates.toFixed(1) + ' s' : '–'], ['Storm lanterns', stat.ko]], { a: .55, h: -.25, d: 4.8 });
    }
    function story(cp) { return function* () { if (cp < 1) yield* home(); if (cp < 2) yield* suitup(); if (cp < 3) yield* learn(); if (cp < 4) yield* targets(); yield* tempest(cp); yield* porthveor(); }; }

    L.peek = function () { return { gates: gates, buoys: buoys, wisps: wisps, wreck: wreck }; };
    function step(L_, dt) { if (gates && P && P.kind === 'bird') gates.step(P); }
    var tk = 0, who = null; function draw(L_, dt, real) {
      buoys.forEach(function (b) { b.float(dt); }); if (gates) gates.draw(dt); tk = M.damp(tk, who === 'tern' ? 1 : 0, 9, real); tern.forEach(function (t, i) { t.k = .10 + tk * Math.max(0, .5 + .7 * Math.sin(G.time * (17 + i * 3.7) + i * 2) * Math.sin(G.time * (7.3 + i))); });
      if (fl) fl.draw(dt); if (ferry) { L.ferryK += dt; var s = L.spots.ferryStart, x = s[0] + Math.sin(s[3]) * L.ferryK * 7, z = s[2] + Math.cos(s[3]) * L.ferryK * 7; ferry.position.set(x, SR.Water.height(x, z), z); ferry.rotation.set(Math.sin(G.time * .7) * .03, s[3], Math.sin(G.time * .9) * .05); }
    }
    L.scenes = { home: home, suitup: suitup, learn: learn, targets: targets, tempest: tempest, porthveor: porthveor }; return L;
  };
})();
