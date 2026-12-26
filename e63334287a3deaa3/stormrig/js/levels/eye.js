/*
 * Chapter 5, The Eye (the coast, the worst of the storm). Across the sea to the storm wall, through it against the wind with half a
 * harbour coming the other way, and out into the quiet in the middle, where three masts feed the Storm Engine. Break them, and what
 * was standing under the water gets up.
 *   save points: 0 the approach · 1 the eye and its masts · 2 the Breakwater · 3 her lamp
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, G = SR.G, W = SR.W, F = SR.FX, C = SR.Combat, Cam = SR.Cam, R = SR.R, V3 = T.Vector3, Lv = SR.Levels, PI = Math.PI, HPI = PI / 2, Tl = Lv.tools, tween = Tl.tween, shot = Tl.shot, drift = Tl.drift, head = Tl.head, face = Tl.face, over = Tl.over, pair = Tl.pair, scene = Lv.scene, K = Lv.coast, follow = K.follow, Hull = K.Hull, aboard = K.aboard, made = K.made, box = K.box, bar = SR.Rig.bar;
  var say = function (id, o) { return SR.say(id, o); }, snd = function (n, o) { if (SR.Audio) SR.Audio.play(n, o); }, at = function (n, p, o) { if (SR.Audio) SR.Audio.at(n, p, o); }, vec = function (x, y, z) { return new V3(x, y, z); }, music = function (n, f) { if (SR.Audio) SR.Audio.music(n, f); }, heat = function (k) { if (SR.Audio) SR.Audio.heat(k); }, sea = function (x, z) { return SR.Water.height(x, z); };
  var P0 = vec(0, 0, 0), P1 = vec(0, 0, 0), P2 = vec(0, 0, 0), P3 = vec(0, 0, 0), P4 = vec(0, 0, 0), P5 = vec(0, 0, 0), UP = vec(0, 1, 0), WC = K.WALL, BLUE = [1.6, 2.6, 5], q0 = new T.Quaternion();

  // ================================================================== the way through the wall
  // a road in the air that winds round inside the ring, from wherever they went in. o.s: metres along it; o.p, o.d: there, and which way it goes
  function Road(x, y, z) {
    var a0 = Math.atan2(x - WC.x, z - WC.z), r0 = Math.hypot(x - WC.x, z - WC.z), n = 34, pts = [], i, u, a, r, sx = Math.sin(a0), cz = Math.cos(a0), B = 112; y = M.clamp(y, 32, 96);
    for (i = 0; i < 5; i++) { a = i / 5 * HPI; pts.push(vec(x - sx * B * Math.sin(a) + cz * B * (1 - Math.cos(a)), y, z - cz * B * Math.sin(a) - sx * B * (1 - Math.cos(a)))); }
    for (i = 0; i <= n; i++) { u = i / n; a = a0 + .34 + 4.0 * u; r = M.lerp(r0 - B + 4, M.lerp(446, 352, M.smooth(u)), M.smooth(u * 5)); pts.push(vec(WC.x + Math.sin(a) * r, M.lerp(y, 64 + 24 * Math.sin(u * 11) + 9 * Math.sin(u * 27), M.smooth(u * 6)), WC.z + Math.cos(a) * r)); }
    var c = new T.CatmullRomCurve3(pts, false, 'centripetal'), o = { s: 0, best: 0, p: vec(0, 0, 0), d: vec(0, 0, 0), off: vec(0, 0, 0) }; c.arcLengthDivisions = 700; o.len = c.getLength();
    o.at = function (s, p, d) { var u = M.sat(s / o.len); if (p) c.getPointAt(u, p); if (d) c.getTangentAt(u, d); return p; };
    // where along it is somebody, and how far off to the side
    o.find = function (q) { for (var j = 0; j < 3; j++) { o.at(o.s, o.p, o.d); o.s = M.clamp(o.s + P0.subVectors(q, o.p).dot(o.d), 0, o.len); } o.at(o.s, o.p, o.d); o.off.subVectors(q, o.p); o.best = Math.max(o.best, o.s); return o; }; return o;
  }

  // the cloud itself, all round the road: a solid sheet far out, and rags of it nearer that go by faster. Everything in it streams the other way
  function Tunnel(L, road) {
    var fl = [0, 1, 2].map(function () { return new T.Vector4(0, 0, 30, 0); }), U = { tNoise: { value: R.noise }, tCl1: R.clU.tCl1, tCl2: R.clU.tCl2, uT: { value: 0 }, uS: { value: 0 }, uEnd: { value: road.len }, uFl: { value: fl }, uSkyFog: R.fogU, uFogD: { value: .008 }, uK: { value: 0 }, uEye: { value: vec(WC.x, 0, WC.z) } };
    var fs = [R.CLOUD_LIT, 'uniform sampler2D tNoise; uniform float uT, uS, uEnd, uFogD, uK; uniform vec4 uFl[3]; uniform vec3 uSkyFog[6]; uniform vec3 uEye; varying vec2 vQ; varying vec3 vW; varying vec3 vN; varying vec3 vA;',
      // big heaps (two squares of the picture round it), smaller ones on them, all of it coming at you
      'void main(){ float s = vQ.x, an = vQ.y, go = s + uT * 52.0; vec2 uv = vec2( go * K1 + an, an * 2.0 + go * 0.0004 ), u2 = vec2( go * K1 * 3.3 + 0.31, an * 6.0 + go * 0.0016 ); vec4 n = texture2D( tNoise, vec2( go * K1 * 0.5, an * 2.0 + 0.3 ) ), c1 = texture2D( tCl1, uv ), c2 = texture2D( tCl1, u2 ); vec2 b = texture2D( tCl2, uv ).rg; c1 = ( c1 * ( 0.60 + 1.1 * c2 ) + 0.10 * c2 ) * ( 0.60 + 0.80 * n.r );',
      // where the light is, in the picture's own directions: along the road, round it, and in toward the middle. The quiet is on one side of it, and more light comes through from there the nearer it gets
      ' vec3 q = normalize( vec3( uEye.x - vW.x, 90.0, uEye.z - vW.z ) ), nn = normalize( vN ), ax = normalize( vA ), rd = cross( ax, nn ); vec3 l = vec3( dot( q, ax ) - 0.25, dot( q, rd ), 0.35 - dot( q, nn ) * 0.5 ); float up = clLit( c1, b, normalize( l ) ), side = clamp( dot( nn, q ) * 0.5 + 0.5, 0.0, 1.0 ), near = smoothstep( 0.45, 1.0, s / uEnd ), last = smoothstep( uEnd - 170.0, uEnd + 80.0, s );',
      ' vec3 c = mix( vec3( 0.0050, 0.0075, 0.0125 ), vec3( 0.165, 0.200, 0.240 ), up * ( 0.40 + 0.75 * side ) ); c += vec3( 0.26, 0.32, 0.31 ) * near * near * side * ( 0.15 + up ) + vec3( 0.72, 0.80, 0.78 ) * last * ( 0.40 + 0.9 * max( up, 0.35 * smoothstep( uEnd + 10.0, uEnd + 80.0, s ) ) );',
      ' float fk = 0.0; for ( int j = 0; j < 3; j++ ) { vec3 fl = vec3( uFl[ j ].x - s, ( fract( uFl[ j ].y - an + 0.5 ) - 0.5 ) * 330.0, - 16.0 ); float d2 = dot( fl.xy, fl.xy ) / ( uFl[ j ].z * uFl[ j ].z ); fk += uFl[ j ].w * clLit( c1, b, normalize( fl ) ) * ( exp( - d2 * 0.5 ) + 0.25 * exp( - d2 * 0.18 ) ); } c += vec3( 0.36, 0.54, 1.0 ) * fk / ( 1.0 + 0.6 * fk );',
      // far off it is all mist, but mist with shapes in it, and paler than what is near: whatever comes at you stands dark against it
      ' vec3 dv = vW - cameraPosition; float D = length( dv ); vec3 fc = mix( uSkyFog[0], uSkyFog[1], 0.55 ) * ( 0.85 + 0.7 * near ) * ( 0.80 + 0.75 * up ) + vec3( 0.40, 0.56, 1.0 ) * uSkyFog[4].x * ( 0.10 + 1.1 * pow( max( dot( dv / D, uSkyFog[5] ), 0.0 ), 7.0 ) ); c = mix( c, fc, ( 1.0 - exp( - uFogD * D ) ) * ( 1.0 - 0.85 * last ) ); float a = smoothstep( 0.0, 0.16, abs( dot( nn, dv ) ) / D + 0.10 * ( n.r - 0.3 ) ); a = max( a, max( smoothstep( uEnd - 20.0, uEnd + 40.0, s ), 1.0 - smoothstep( -30.0, 0.0, s ) ) );',
      ' #ifdef RAGS\n a *= smoothstep( 0.30, 0.75, b.y * ( 0.30 + 1.1 * n.r ) + ( c2.b - 0.4 ) * 0.5 ) * 0.94 * smoothstep( 9.0, 34.0, D ) * smoothstep( 330.0, 170.0, D );\n #endif',
      ' gl_FragColor = vec4( c, a * uK );', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '}'].join('\n'), vs = 'attribute vec2 aQ; attribute vec3 aA; varying vec2 vQ; varying vec3 vW; varying vec3 vN; varying vec3 vA; void main(){ vQ = aQ; vW = position; vN = normal; vA = aA; gl_Position = projectionMatrix * viewMatrix * vec4( position, 1.0 ); }';
    // (rounded off at both ends: whoever turns back at the beginning sees cloud there too, and no way out)
    var SEG = 26, STEP = 11, TAIL = 77; function shell(r0, rags) {
      var tail = rags ? 0 : TAIL, end = road.len + (rags ? 0 : 110), n = Math.ceil((end + tail) / STEP), m = SEG, ps = [], nm = [], qs = [], as = [], ix = [], i, j; for (i = 0; i <= n; i++) { var s = (end + tail) * i / n - tail, over = Math.max(0, s - road.len), un = Math.max(0, -s); road.at(s, P1, P2); P1.addScaledVector(P2, over - un); P3.crossVectors(P2, UP).normalize(); P4.crossVectors(P3, P2).normalize(); for (j = 0; j <= m; j++) { var a = j / m * 6.2831853, b = (j % m) / m * 6.2831853, r = r0 * (1 + .13 * Math.sin(b * 3 + s * .021) + .09 * Math.sin(b * 2 - s * .037 + 1)) * Math.sqrt(Math.max(0, 1 - Math.pow(over / 110 + un / TAIL, 2))), cx = Math.cos(a), sy = Math.sin(a); ps.push(P1.x + (P3.x * cx + P4.x * sy) * r, P1.y + (P3.y * cx + P4.y * sy) * r, P1.z + (P3.z * cx + P4.z * sy) * r); nm.push(P3.x * cx + P4.x * sy, P3.y * cx + P4.y * sy, P3.z * cx + P4.z * sy); qs.push(s, j / m); as.push(P2.x, P2.y, P2.z); } } for (i = n - 1; i >= 0; i--) for (j = 0; j < m; j++) { var k = i * (m + 1) + j; ix.push(k, k + 1, k + m + 1, k + 1, k + m + 2, k + m + 1); }
      var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(ps, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nm, 3)); g.setAttribute('aQ', new T.Float32BufferAttribute(qs, 2)); g.setAttribute('aA', new T.Float32BufferAttribute(as, 3)); g.setIndex(ix); var me = new T.Mesh(g, new T.ShaderMaterial({ uniforms: U, vertexShader: vs, fragmentShader: fs, defines: Object.assign({ K1: (2 / (6.2832 * r0)).toFixed(6) }, rags ? { RAGS: 1 } : {}), transparent: true, depthWrite: false, side: T.DoubleSide, fog: false })); me.renderOrder = rags ? -3 : -4; me.frustumCulled = me.visible = false; me.userData.rows = n; me.userData.row = (end + tail) / n; me.userData.tail = tail; L.root.add(me); return me;
    }
    // only the stretch one is in. The road comes round past its own beginning, and that, drawn last, lay over the wall beside you like a hole in it
    function near(me, s) { var n = me.userData.rows, r = me.userData.row, i0, i1; s += me.userData.tail; i0 = M.clamp(Math.floor((s - 170) / r), 0, n); i1 = M.clamp(Math.ceil((s + 900) / r), i0, n); me.geometry.setDrawRange((n - i1) * SEG * 6, (i1 - i0) * SEG * 6); }
    var a = shell(60, false), b = R.q.detail ? shell(33, true) : null, next = .3, o = { k: 0, U: U }, gl = F.halo({ pos: road.at(road.len, vec(0, 0, 0)), s: 34, far: .05, max: 90, col: [1.0, 1.12, 1.08], k: 0 });
    // a flash somewhere in the cloud: how far along, which side, how strong
    o.flick = function (s, an, k) { var q = fl[0]; fl.forEach(function (v) { if (v.w < q.w) q = v; }); q.set(s, an == null ? Math.random() : an, M.rnd(26, 60), k * (SR.settings.flashes ? 1 : .35)); };
    o.draw = function (dt, s) { U.uT.value += dt; U.uS.value = s; gl.k = .85 * o.k * M.smooth((s - road.len + 330) / 260); U.uK.value = o.k; U.uFogD.value = R.fog.density * .72; a.visible = o.k > .01; if (b) b.visible = o.k > .01; near(a, s); if (b) near(b, s); fl.forEach(function (v) { v.w *= Math.exp(-dt * 6); if (v.w > .4 && Math.random() < dt * 8) v.w *= 1.6; }); next -= dt; if (next <= 0 && o.k > .5) { next = M.rnd(.18, .8); o.flick(s + M.rnd(30, 190), null, M.rnd(.8, 2.2)); } };
    o.end = function () { F.drop(gl); [a, b].forEach(function (m) { if (m) { m.removeFromParent(); m.geometry.dispose(); m.material.dispose(); } }); }; return o;
  }

  // what the wind has picked up. It comes round the ring at you, turning over, with its lamps still lit
  var JUNK = { smack: { r: 7.2, k: 1.5, hp: 84, dmg: 30, n: 4, col: [.24, .15, .10], lamp: [5, 3.2, 1.2] }, buoy: { r: 3.0, k: 1.6, hp: 20, dmg: 14, n: 3, col: [.30, .10, .05], lamp: [5, .7, .4] }, punt: { r: 3.2, k: 1.6, hp: 20, dmg: 14, n: 3, col: [.26, .19, .12] }, sheet: { r: 2.6, k: 1.4, hp: 13, dmg: 11, n: 5, col: [.20, .15, .12] }, spar: { r: 3.8, k: 1.3, hp: 30, dmg: 18, n: 3, col: [.30, .21, .13] }, ship: { r: 15, k: 2.7, hp: 1e9, dmg: 46, n: 1, col: [.20, .20, .20], lamp: [6, 4.4, 2.2] } };
  function Junk(L) {
    var road = null, free = {}, live = [], o = { live: live, hits: 0, shot: 0, speed: 31, on: function (r) { road = r; } }, i, k;
    function shape(kind, i) {
      if (kind === 'ship') return SR.Mat.make(L.lv, 'launch'); if (kind === 'smack') return SR.Mat.make(L.lv, 'smack' + i % 4); if (kind === 'buoy' || kind === 'punt') return SR.Mat.make(L.lv, kind);
      if (kind === 'sheet') { var p = [], j; for (j = -5; j <= 5; j++) p.push(box(.34, .05, 2.7, 9, j * .31, j % 2 ? .05 : -.05, 0, 0, 0, j % 2 ? .3 : -.3)); p.push(box(3.3, .10, .10, 10, 0, -.12, .9), box(3.3, .10, .10, 10, 0, -.12, -.9)); return made(p); }
      return made([bar(vec(0, 0, -4.4), vec(0, 0, 4.4), .24, .15, 0, 8), bar(vec(-1.7, 0, 1.4), vec(1.7, 0, 1.4), .09, .07, 0, 6), [new T.TorusGeometry(.27, .05, 5, 10), 1, 0, 0, -2, 0, 0, 0, .1], [new T.TorusGeometry(.24, .05, 5, 10), 1, 0, 0, .4, 0, 0, 0, .1], box(.9, 1.5, .03, 1, .6, .7, 2.6, 0, 0, .2)]);
    }
    for (k in JUNK) { free[k] = []; for (i = 0; i < JUNK[k].n; i++) { var g = shape(k, i); g.visible = false; g.scale.setScalar(JUNK[k].k); L.root.add(g); free[k].push({ kind: k, D: JUNK[k], g: g, h: JUNK[k].lamp ? F.halo({ pos: vec(0, -99, 0), s: k === 'smack' ? 1.5 : .8, far: .013, max: 5, col: JUNK[k].lamp, k: 0 }) : null, p: vec(0, 0, 0), pp: vec(0, 0, 0), w: vec(0, 0, 0) }); } }
    o.throw = function (kind, s, off) {
      var j = free[kind].pop(); if (!j) return null; road.at(s, P1, P2); j.p.copy(P1).add(off); j.pp.copy(j.p); j.t = 0; j.s = s; j.off = off.clone(); j.w.set(M.rnd(-1, 1), M.rnd(-1, 1), M.rnd(-1, 1)).normalize(); j.ws = kind === 'sheet' ? M.rnd(4, 8) : kind === 'ship' ? .30 : kind === 'smack' ? M.rnd(.5, 1.1) : M.rnd(1.4, 3.4); j.g.quaternion.setFromEuler(new T.Euler(M.rnd(-3, 3), M.rnd(-3, 3), M.rnd(-3, 3))); j.g.position.copy(j.p); j.g.visible = true; j.gone = false; j.near = false;
      var f = j.f = { kind: 'junk', c: j.p, aim: j.p, pos: j.p, vel: vec(0, 0, 0), r: j.D.r, half: j.D.r * .4, hp: j.D.hp * SR.diff().hp, alive: true, lockMax: kind === 'smack' ? 3 : 1, ghost: kind === 'ship', team: 'wreckers' }; f.hpMax = f.hp; f.hurt = function (d, h) { if (!f.alive) return; f.hp -= d; if (f.hp <= 0) { o.shot++; o.smash(j, h.dir); var P = G.player; if (P.charge != null) P.charge = Math.min(P.chargeMax, P.charge + .07); } }; G.foes.push(f); live.push(j); return j;
    };
    o.smash = function (j, d) { if (j.gone) return; var p = j.p, r = j.D.r; F.chips(p.x, p.y, p.z, d ? d.x : 0, .4, d ? d.z : 0, 12 + r * 7, j.D.col, { speed: 14, size: 1.4 + r * .55 }); if (j.kind === 'smack' || j.kind === 'buoy') F.boom(p, r * .8, { noMark: true }); else F.puff(p.x, p.y, p.z, 5, { s0: .5, s1: 2.6, speed: 5 }); at('crate', p, { rate: M.clamp(1.3 - r * .13, .5, 1.2), k: 4 }); o.drop(j); };
    o.drop = function (j) { if (j.gone) return; j.gone = true; j.f.alive = false; j.f.gone = true; j.g.visible = false; if (j.h) j.h.k = 0; free[j.kind].push(j); live.splice(live.indexOf(j), 1); G.foes = G.foes.filter(function (f) { return f !== j.f; }); };
    o.step = function (dt) {
      var P = G.player; for (var i = live.length - 1; i >= 0; i--) {
        var j = live[i]; j.t += dt; j.s -= o.speed * dt; j.pp.copy(j.p); road.at(j.s, P1, P2); j.p.copy(P1).add(j.off); j.p.y += Math.sin(j.t * 2.1 + i) * .8; j.f.vel.subVectors(j.p, j.pp).divideScalar(dt); var d = P ? j.p.distanceTo(P.cpos) : 99;
        if (j.kind === 'ship') { if (P && !P.dead && d < 26) { j.g.updateMatrixWorld(); j.g.worldToLocal(P0.copy(P.cpos)); if (Math.abs(P0.x) < 1.75 && P0.y > -.8 && P0.y < 3.6 && Math.abs(P0.z) < 7.5 && !j.bit) { j.bit = true; if (P.safe <= 0 && !P.god) { o.hits++; P.hurt(j.D.dmg, { kind: 'debris', from: j.p.clone(), dir: P2.clone().negate(), at: P.cpos.clone(), force: 0 }); P.spd *= .4; Cam.shake(1); SR.hitstop(.1); snd('ramHit', { rate: .7 }); SR.haptic('boom'); P.S.dashT = 0; } } } if (!j.horn && d < 190) { j.horn = true; at('ferryHorn', j.p, { rate: .8, k: 9 }); } if (d < 70) Cam.shake(dt * 1.5); }
        else if (P && !P.dead && d < j.D.r + .75) { if (P.safe <= 0 && !P.god) { o.hits++; P.hurt(j.D.dmg, { kind: 'debris', from: j.p.clone(), dir: P2.clone().negate(), at: P.cpos.clone(), force: 0 }); P.spd *= .45; P.vel.multiplyScalar(.4); Cam.shake(.8); Cam.kick(.06, 0, M.rnd(-.08, .08)); SR.hitstop(.07); snd('ramHit', { rate: 1.1 }); SR.haptic('boom', .8); } o.smash(j, P2.clone().negate()); continue; }
        if (!j.near && d < 26) { j.near = true; var big = j.kind === 'smack' || j.kind === 'ship'; at(big ? 'bwSwipe' : 'whoosh', j.p, { vol: big ? .8 : .6, rate: j.kind === 'ship' ? .55 : big ? .9 : 1.1 }); if (big) Cam.shake(j.kind === 'ship' ? .5 : .14); }
        if (j.s < road.s - 50 || j.s < 2) o.drop(j);
      }
    };
    o.draw = function (al, dt) { for (var i = 0; i < live.length; i++) { var j = live[i]; j.g.position.lerpVectors(j.pp, j.p, al); j.g.rotateOnAxis(j.w, j.ws * dt); if (j.h) { j.h.pos.copy(P0.set(0, j.kind === 'smack' ? 8 : j.kind === 'ship' ? 12 : 5, j.kind === 'ship' ? 6 : 0).applyQuaternion(j.g.quaternion).add(j.g.position)); j.h.k = .9 + .3 * Math.sin(j.t * 9); } if (Math.random() < dt * 20) { var r = Math.min(8, j.D.r); F.p({ x: j.p.x + M.rnd(-r, r) * .6, y: j.p.y + M.rnd(-r, r) * .5, z: j.p.z + M.rnd(-r, r) * .6, vx: j.f.vel.x * .7, vy: 0, vz: j.f.vel.z * .7, life: .5, s0: .5, s1: r * .9, r: .55, g: .62, b: .68, a: .24, tile: F.TILE.SMOKE, look: 1 }); } } };
    o.end = function () { live.slice().forEach(o.drop); for (var k in free) free[k].forEach(function (j) { j.g.removeFromParent(); if (j.h) F.drop(j.h); }); }; return o;
  }

  // lightning standing in the cloud: first a thread that shivers where it will be, then all of it
  function Pillars() {
    var l = [], o = { list: l }; o.call = function (p, sec) { l.push({ p: p.clone(), t: 0, T: sec / (SR.settings.difficulty === 'hard' ? 1.15 : 1), a: vec(p.x + M.rnd(-14, 14), p.y + 95, p.z + M.rnd(-14, 14)), b: vec(p.x + M.rnd(-14, 14), Math.max(2, p.y - 75), p.z + M.rnd(-14, 14)) }); at('lightningNear', p, { vol: .55, rate: 1.6, k: 5 }); };
    o.step = function (dt) {
      var P = G.player; for (var i = l.length - 1; i >= 0; i--) {
        var s = l[i], k = s.t / s.T; s.t += dt; if (s.t < s.T) { s.n = (s.n || 0) - dt; if (s.n <= 0) { s.n = .05; F.bolt(P0.lerpVectors(s.p, s.a, .15 + .85 * k), P1.lerpVectors(s.p, s.b, .15 + .85 * k), { w: .10 + .22 * k, life: .09, k: .5 + k, jag: .10, thin: .3 }); F.glow(s.p.x, s.p.y, s.p.z, 3 + 4 * k, [.5 + .8 * k, .9 + 1.4 * k, 2 + 2.8 * k], .07); } continue; }
        l.splice(i, 1); F.bolt(s.a, s.p, { w: 1.1, life: .4, fork: 5, k: 1.6, col: BLUE, flick: .05 }); F.bolt(s.p, s.b, { w: 1.1, life: .4, fork: 4, k: 1.6, col: BLUE, flick: .05 }); F.light(s.p, 150, .4, [.65, .8, 1], 90); R.strike(P0.subVectors(s.p, Cam.pos).normalize(), .35); if (o.lit) o.lit(s.p); at('lightningBig', s.p, { k: 5 }); Cam.quake(s.p, 13);
        if (P && !P.dead) { var d = Math.hypot(P.cpos.x - s.p.x, P.cpos.z - s.p.z); if (d < 24 && P.S.storm > 0 && P.S.drink <= 0) { P.stormT = 0; P.S.stormT = Math.max(P.S.stormT, 1.04); } else if (d < 8.5) { P.hurt(22, { kind: 'arc', from: s.p.clone(), dir: P0.subVectors(P.cpos, s.p).setY(.2).normalize().clone(), at: P.cpos.clone(), force: 0 }); P.spd *= .7; } }
      }
    }; return o;
  }

  // ================================================================== the storm masts
  var told = 0;   // (how often it has been said that their lightning can be caught)
  // the coil itself: a glowing core in copper, in a cage, on two arms that reach back to the tower
  var coilG = null, coilM = null; function coil() {
    if (!coilG) {
      var p = [[new T.CylinderGeometry(.66, .66, 2.8, 18), 8, 0, 0, 0, 0, 0, 0, 0]], i; for (i = -3; i <= 3; i++) p.push([new T.TorusGeometry(1.02, .13, 8, 26), 12, 0, i * .37, 0, HPI, 0, 0, .6]);
      [1, -1].forEach(function (s) { p.push([new T.CylinderGeometry(1.42, 1.42, .2, 22), 9, 0, 1.56 * s, 0, 0, 0, 0, .7], [new T.CylinderGeometry(s > 0 ? .8 : 1.2, s > 0 ? 1.2 : .8, .3, 22), 3, 0, 1.8 * s, 0, 0, 0, 0, .6], [new T.TorusGeometry(1.42, .06, 6, 26), 10, 0, 1.56 * s, 0, HPI, 0, 0, .8]); [1, -1].forEach(function (q) { p.push(bar(vec(.8 * q, 1.56 * s, -.8), vec(1.5 * q, 1.2 * s, -3.0), .13, .13, 9, 8)); }); });
      for (i = 0; i < 6; i++) { var a = i * PI / 3 + .4; p.push(bar(vec(Math.sin(a) * 1.34, -1.5, Math.cos(a) * 1.34), vec(Math.sin(a) * 1.34, 1.5, Math.cos(a) * 1.34), .05, .05, 3, 6)); } for (i = 0; i < 3; i++) p.push([new T.CylinderGeometry(.26, .48 - i * .05, .2, 14), 15, 0, 2.08 + i * .24, 0, 0, 0, 0, .1]); p.push([new T.SphereGeometry(.32, 14, 10), 4, 0, 2.95, 0, 0, 0, 0, .6]);
      coilG = SR.Rig.bake(p); coilG.userData.keep = true; coilM = SR.Rig.material({ coat: false, dirt: .5, key: 'w', zones: { 9: { c: 0x33373b, r: .6 }, 10: { c: 0x8a3a22, r: .7, k: 0 } } }); coilM.userData.keep = true; coilM.userData.u.uWet = R.wet;
    }
    var m = new T.Mesh(coilG, coilM); m.castShadow = m.receiveShadow = true; return m;
  }
  // one of the three. Three coils hang on it at three heights and on three sides; when the last of them goes, so does everything they held up
  function Tower(L, i) {
    // where its two men stand on the deck (x, z from the mast's middle), and the patch each keeps to when he shifts to shoot, in
    // metres from there (x0, x1, z0, z1, along the world's axes): boards that are drawn where you stand on them, clear of the
    // lattice, the heaps of rock (some are drawn and stop nobody) and the edge
    var posts = [[[4.25, 2.75], [-4.25, -4.2]], [[4.13, 3.7], [-4.78, -1.22]], [[4.98, -.05], [-3.58, -4.31]]][i];
    var decks = [[[-.25, .5, -3, .25], [-.5, .25, -.55, 4.45]], [[-.7, .25, -.95, .25], [-1.2, .8, -.95, .25]], [[-1.2, .25, -.45, 1], [-.3, 4.4, -.25, .25]]][i];
    var g = L.dyn['mast' + i], t = { posts: posts, deck: function (j, p) { var a = decks[j]; return { x0: p.x + a[0], x1: p.x + a[1], z0: p.z + a[2], z1: p.z + a[3], deck: true }; }, i: i, g: g, alive: true, state: 0, coils: [], men: [], tm: 0, th: 0, om: 0, zap: M.rnd(2, 4), sky: M.rnd(.2, .8), base: g.position.clone(), q: g.quaternion.clone() }, O = t.out = vec(g.position.x - WC.x, 0, g.position.z - WC.z).normalize(), ax = vec(0, 0, 0).crossVectors(UP, O), hum;
    L.lv.boxes.forEach(function (b) { if (b.name === 'mast' + i) b.lattice = true; }); g.updateMatrixWorld(true); t.crown = g.localToWorld(vec(0, 64.6, 0)); t.foot = t.base.clone().addScaledVector(O, 5.2); t.mid = g.localToWorld(vec(0, 30, 0)); hum = SR.Audio && SR.Audio.loopAt('mastHum', t.mid, 1);
    [[13, 4.46, 0], [26, 3.05, -HPI], [37, 2.3, PI]].forEach(function (q, j) {
      var m = coil(), c = g.localToWorld(vec(Math.sin(q[2]) * (q[1] + 1.9), q[0], Math.cos(q[2]) * (q[1] + 1.9))), k = { t: t, j: j, m: m, c: c, alive: true, h: F.halo({ pos: c, s: 3.2, far: .010, max: 9, col: [1.5, 2.9, 6], k: 1, flick: .22 }) }, f = k.f = { kind: 'coil', c: c, aim: c, pos: c, vel: vec(0, 0, 0), r: 1.75, half: 1.5, hp: 125 * SR.diff().hp, alive: true, lockMax: 4, team: 'wreckers' }; f.hpMax = f.hp; m.position.copy(c); m.rotation.y = g.rotation.y + q[2]; L.root.add(m); G.foes.push(f); t.coils.push(k);
      f.hurt = function (d, h) { if (!f.alive) return; f.hp -= d; f.hurtT = 0; if (d > 20) F.arcs(c.x, c.y, c.z, 2, 4); if (f.hp <= 0) gone(k, h); };
    });
    t.left = function () { return t.coils.filter(function (k) { return k.alive; }).length; }; t.mend = function (n) { t.coils.forEach(function (k) { if (k.alive) k.f.hp += (k.f.hpMax - k.f.hp) * n; }); };
    function gone(k, h) {
      if (!k.alive) return; k.alive = k.f.alive = false; k.f.gone = true; F.drop(k.h); G.foes = G.foes.filter(function (f) { return f !== k.f; }); var c = k.c, P = G.player, d = h && h.dir || O; F.boom(c, 5, { noMark: true }); F.arcs(c.x, c.y, c.z, 4, 9); F.ring(c.x, c.y, c.z, 1, 11, .6, [.55, .6, .66], { face: true, a: .5, look: 1 }); F.light(c, 40, .3, [.6, .8, 1], 40); for (var i = 0; i < 3; i++) F.bolt(c, P1.set(c.x + M.rnd(-12, 12), c.y + M.rnd(-6, 14), c.z + M.rnd(-12, 12)), { w: .3, life: .35, fork: 2, k: 1.2 }); at('cellBurst', c, { k: 4 }); SR.hitstop(.07); Cam.quake(c, 12); if (P && P.charge != null) P.charge = Math.min(P.chargeMax, P.charge + .3);
      SR.Foes.toss(k.m, vec(k.c.x - t.mid.x, 0, k.c.z - t.mid.z).normalize().multiplyScalar(9).add(P0.set(d.x * 4, 9, d.z * 4)), 9, { r: 1.2, ws: 3 }); if (t.left()) F.bolt(c, t.crown, { w: .5, life: .4, fork: 3, k: 1.3 }); SR.emit('coil', t, t.left()); if (!t.left()) t.fall();
    }
    t.fall = function () {
      if (t.state) return; t.state = 1; t.alive = false; t.tm = 0; t.om = .05; t.th = .012; if (hum) hum.stop(); L.lv.boxes.forEach(function (b) { if (b.name === 'mast' + i) b.off = true; }); snd('mastBreak'); at('mastBreak', t.crown, { k: 9 }); SR.slow(.3, 1.3); Cam.shake(.6); if (SR.settings.flashes) R.flash.set(.09, .11, .16); for (var j = 0; j < 7; j++) F.bolt(t.crown, P1.set(t.crown.x + M.rnd(-70, 70), M.rnd(0, 170), t.crown.z + M.rnd(-70, 70)), { w: 1.0, life: M.rnd(.3, .7), fork: 4, k: 1.6, col: BLUE, flick: .05 }); F.boom(t.crown, 11, { noMark: true }); F.light(t.crown, 160, .8, [.7, .85, 1], 130); SR.emit('mastFall', t);
      t.men.forEach(function (m) { if (m.alive && !m.o.off) SR.after(M.rnd(.2, .8), function () { if (m.alive) { m.lockMax = 0; m.o.hush = true; m.throwBy(P0.set(m.pos.x - t.base.x, 0, m.pos.z - t.base.z).normalize().multiplyScalar(6).setY(7).clone()); } }); });
    };
    t.step = function (dt) {
      var P = G.player; if (t.state === 1) {
        t.tm += dt; if (t.tm > .5) { t.om += Math.sin(Math.max(.05, t.th)) * dt; t.th += t.om * dt; } if (t.tm < 2.4 && Math.random() < dt * 9) { g.localToWorld(P0.set(M.rnd(-3, 3), M.rnd(2, 40), M.rnd(-3, 3))); F.boom(P0, M.rnd(2.4, 4.4), { noMark: true }); at('boom', P0, { k: 4 }); }
        if (Math.random() < dt * 14) { g.localToWorld(P0.set(0, 64, 0)); F.bolt(P0, P1.set(P0.x + M.rnd(-40, 40), P0.y + M.rnd(-20, 40), P0.z + M.rnd(-40, 40)), { w: .6, life: .2, fork: 2, k: 1.3 }); }
        if (t.th >= 1.70) { t.th = 1.70; t.state = 2; t.tm = 0; for (var j = 1; j < 6; j++) { var r = j * 13; P0.copy(t.foot).addScaledVector(O, r).setY(0); F.surge(P0.x, sea(P0.x, P0.z), P0.z, 5 + j * .7, 8 + j * 3.4); if (j % 2) at('splashL', P0, { rate: .8 - j * .04, k: 8 }); } at('bwSlam', P0, { rate: .7, k: 8 }); Cam.quake(P0, 60); Cam.shake(.4); SR.haptic('boom'); SR.emit('mastDown', t); }
      } else if (t.state === 2) { t.tm += dt; t.th = 1.70 + .05 * (1 - Math.exp(-t.tm * .5)) - .03 * Math.exp(-t.tm * 1.6) * Math.sin(t.tm * 5); if (t.tm < 9 && Math.random() < dt * 5) { P0.copy(t.foot).addScaledVector(O, M.rnd(8, 64)).setY(.4); F.foam(P0.x, 0, P0.z, 6, 4); F.puff(P0.x, .5, P0.z, 1, { s0: 1, s1: 5, a: .35, col: [.6, .65, .66] }); } }
      if (t.state) { q0.setFromAxisAngle(ax, t.th); g.quaternion.multiplyQuaternions(q0, t.q); g.position.copy(t.base).sub(t.foot).applyQuaternion(q0).add(t.foot); return; }
      // it talks to the sky the whole time, and to anybody who comes close
      t.sky -= dt; if (t.sky <= 0) { t.sky = M.rnd(.35, 1.2); F.bolt(t.crown, P1.set(t.crown.x + M.rnd(-60, 60), 330, t.crown.z + M.rnd(-60, 60)), { w: M.rnd(.6, 1.2), life: M.rnd(.16, .34), fork: 3, k: 1.3, col: BLUE, flick: .05 }); if (L.w && Math.random() < .5) L.w.flick(Math.atan2(O.x, O.z) + M.rnd(-.5, .5), M.rnd(.2, .7), .7); if (Math.random() < .3) { var a = M.pick(t.coils); if (a.alive) F.bolt(a.c, P1.set(t.base.x, a.c.y + M.rnd(6, 14), t.base.z), { w: .22, life: .2, fork: 1 }); } }
      if (!P || P.dead || G.cine || L.calm) return; var d = Math.hypot(P.cpos.x - t.base.x, P.cpos.z - t.base.z); if (t.aim) {
        t.aimT += dt; if (t.aimT < .6) t.aim.lerp(P0.copy(P.cpos).addScaledVector(P.v, .22), 1 - Math.exp(-9 * dt)); if (Math.random() < dt * 26) F.bolt(t.from.c, P1.lerpVectors(t.from.c, t.aim, M.sat(t.aimT / .85)), { w: .10, life: .08, k: .9, jag: .12 }); var cl = M.sat(t.aimT / .9), cr = 5 + 8 * (1 - cl); F.sign(t.aim.x, t.aim.y, t.aim.z, cr, cr, .045, [.8, 1.5, 3.2], { face: true, w: .10 + .12 * cl, a: .45 + .5 * cl }); F.glow(t.from.c.x, t.from.c.y, t.from.c.z, 1.6 + 1.6 * cl, [1, 1.8, 3.8], .05); if (t.aimT < .9) return;   // (a ring that closes round you, as wide at the end as the bolt will reach)
        var e = P.cpos.distanceTo(t.aim), got = e < 20 && P.S.storm > 0 && P.S.drink <= 0, to = got ? P.suit.fist.r : t.aim; F.bolt(t.from.c, to, { w: .85, life: .26, fork: 3, k: 1.6, col: BLUE, flick: .05 }); at('lightningNear', to, { k: 4 }); F.light(to, 60, .2, [.6, .8, 1], 40); if (got) { told = 9; P.stormT = 0; P.S.stormT = Math.max(P.S.stormT, 1.04); } else if (e < 5) P.hurt(17, { kind: 'arc', from: t.from.c.clone(), dir: P0.subVectors(P.cpos, t.from.c).normalize().clone(), at: P.cpos.clone(), force: 9 }); t.aim = null; t.zap = M.rnd(3.2, 5.2) / SR.diff().acc; return;
      }
      if (d < 78 && P.cpos.y < 96) { t.zap -= dt; if (t.zap <= 0) { var up = t.coils.filter(function (k) { return k.alive; }), b = null, bd = 1e9; up.forEach(function (k) { var e = k.c.distanceTo(P.cpos); if (e < bd) { bd = e; b = k; } }); if (b) { t.from = b; t.aim = P.cpos.clone(); t.aimT = 0; at('coil', b.c, { rate: 1.3, k: 4 }); if (told < 2 && P.stormT <= .5 && P.can.storm && !SR.Hud.tipNow) { told++; SR.Hud.tip('It is aiming at you. Move, or hold {storm} and catch it', 5, SR.In.tried('storm'), 'once'); } } } } else t.zap = Math.max(t.zap, 1.4);
    };
    t.end = function () { if (hum) hum.stop(); t.coils.forEach(function (k) { if (k.alive) { F.drop(k.h); k.m.removeFromParent(); } }); g.position.copy(t.base); g.quaternion.copy(t.q); L.lv.boxes.forEach(function (b) { if (b.name === 'mast' + i) b.off = false; }); };
    // already broken, for a save point further on
    t.lie = function () { t.coils.forEach(function (k) { k.alive = k.f.alive = false; k.f.gone = true; F.drop(k.h); k.m.removeFromParent(); }); G.foes = G.foes.filter(function (f) { return !f.gone; }); t.alive = false; t.state = 2; t.tm = 99; if (hum) hum.stop(); L.lv.boxes.forEach(function (b) { if (b.name === 'mast' + i) b.off = true; }); }; return t;
  }

  // ================================================================== 5  THE EYE
  K.tower = Tower;   // patrol has one of them running again
  Lv[5] = function () {
    var P, wall = null, road = null, junk = null, posts = null, cloud = null, spare = null, strikes = K.strikes(), towers = [], guards = [], b = null, fleet = [], glow = null, vane = null, crew = [], boat = null, where = 'sea', next = 0, bolt = 0, tubeT = 0, tube = false, stat = SR.Menu.tally({ ko: 0, down: 0, junk: 0, t0: 0 }), said = {}, shell = [], call = 0, last5 = 0;
    var L = Lv._coast({ begin: begin, step: step, draw: draw, end: end, nav: false, level: { atmos: 'storm', storm: true, people: ['kit', 'morwenna', 'vane', 'tamsin', 'denzil', 'jago', 'hand', 'lampman'], rigs: ['kittiwake', 'kettle', 'wisp', 'gunboat', 'props', 'breakwater'] } });
    var S = function (n) { return L.spots[n]; }, sp = function (n, up) { var s = S(n); return vec(s[0], s[1] + (up || 0), s[2]); };

    function begin() {
      var cp = L.opts.cp || 0; SR.Hud.show(true); SR.Guard.on = false; if (SR.Audio) { SR.Audio.through('mor', 'radio'); SR.Audio.through('vane', 'horn'); SR.Audio.through('jago', 'horn'); } wall = L.w = K.wall(L);
      L.on('ko', function (f) { if (f.D && !f.friend || f.kind === 'wisp' || f.kind === 'gunboat') stat.ko++; }); L.on('playerDown', function () { SR.run(down, 'down'); });
      towers = [0, 1, 2].map(function (i) { return Tower(L, i); }); if (cp > 1) towers.forEach(function (t) { t.lie(); });
      P = G.player = SR.Bird(); P.wear(SR.Bird.glass()); all(true);
      if (cp === 0) { P.place(-330, 34, -160, 2.69); Cam.snap(2.69, -.04); } else { weather('eye', 0); inside(true); P.place(150, 50, -905, PI); Cam.snap(PI, -.05); where = 'eye'; }
      if (cp === 0) { junk = Junk(L); posts = Pillars(); }
      if (cp === 0) spare = Tunnel(L, { len: 30, at: function (s, p, d) { if (p) p.set(0, -90, s); if (d) d.set(0, 0, 1); return p; } });   // never seen: it keeps the shaders of the real one, which nobody knows the shape of yet
      music(cp ? null : 'eye'); heat(0); SR.run(story(cp), 'story');
    }
    function end() { if (wall) wall.end(); if (junk) junk.end(); if (cloud) cloud.end(); if (spare) spare.end(); towers.forEach(function (t) { t.end(); }); fleet.forEach(function (q) { q.end(); F.drop(q.halo); }); if (boat) boat.end(); shell.forEach(function (m) { m.removeFromParent(); }); W.ring = null; R.cloudU.uEye.value.w = 0; SR.Hud.extra = null; L.w = null; F.wind.set(6, 0, 3); SR.Mat.u.uGlowK.value = 1; }
    function all(on) { ['beam', 'sprat', 'storm', 'dash', 'fly', 'melee', 'fire', 'jump'].forEach(function (k) { P.can[k] = !!on; }); }
    function weather(n, sec) { if (sec) R.weather(n, sec); else R.setAtmos(n); }
    // the hole in the clouds over the middle, and the wind that keeps you in it
    function inside(on) { R.cloudU.uEye.value.set(WC.x, WC.z, 420, on ? 1.2 : 0); W.ring = on ? { x: WC.x, z: WC.z, r: 304 } : null; L.top = on ? 210 : 0; }
    function goal(s, p, o) { SR.Hud.goal(s, o && o.n); if (p) SR.Hud.mark('goal', p, o); else SR.Hud.unmark('goal'); }
    function put(x, y, z, yaw) { P.place(x, y, z, yaw); Cam.snap(yaw, 0); P.auto = null; P.face = null; P.pose = null; P.frozen = false; P.safe = Math.max(P.safe, .6); }
    function once(id, o) { if (said[id]) return; said[id] = 1; say(id, o || { soft: 1 }); }
    function up() { return towers.filter(function (t) { return t.alive; }); }

    // down, and back up. The giant and the masts have had time to mend a little, and somebody has sent for more wisps
    function* down() {
      stat.down++; SR.Hud.tip(null); SR.Hud.lost(true); SR.Hud.card('', 'The rig is down', 2.2); say(stat.down % 2 ? 'x_down1' : 'x_down2', { soft: 1 }); G.noPause = true; yield 1.0; if (!P.dead) { G.noPause = false; SR.Hud.lost(false); return; } if (K.toll(P)) return; SR.fade(1, .9); yield 1.15; P.revive(); P.S.stun = 0; P.frozen = false; P.vel.set(0, 0, 0); C.missiles.length = 0;
      if (tube) { road.s = Math.max(0, road.best - 260); road.best = road.s; junk.live.slice().forEach(junk.drop); posts.list.length = 0; next = 1.6; bolt = 3; road.at(road.s, P1, P2); put(P1.x, P1.y - .95, P1.z, Math.atan2(P2.x, P2.z)); P.vel.copy(P2).multiplyScalar(40); }
      else if (where === 'sea') { strikes.list.length = 0; put(P.pos.x - 60, 40, P.pos.z + 130, 2.69); Cam.snap(Math.atan2(WC.x - P.pos.x, WC.z - P.pos.z), 0); }
      else if (b && b.stage !== 'dead') { var a = b.yaw + (Math.random() < .5 ? 1 : -1) * .9; strikes.list.length = 0; if (b.stage === 'last') { b.strikes.length = b.waves.length = 0; b.mt = 0; b.L.m = 'seek'; } else b.again(); put(b.pos.x + Math.sin(a) * 118, 34, b.pos.z + Math.cos(a) * 118, a + PI); }
      else { var x = P.pos.x - WC.x, z = P.pos.z - WC.z, d = Math.hypot(x, z) || 1; strikes.list.length = 0; towers.forEach(function (t) { if (t.alive) t.mend(.5); }); if (up().length) wisps(3, 150, 70, -1150, 60); put(WC.x + x / d * 236, 46, WC.z + z / d * 236, Math.atan2(-x, -z)); }
      P.safe = 3; P.stormT = 0; G.noPause = false; SR.Hud.lost(false); SR.fade(0, .5);
    }

    // ================================================================ 0  across the sea
    function smacks() {
      glow = F.halo({ pos: vec(40, 34, -738), s: 15, far: .03, max: 60, col: [4.6, 2.9, 1.0], k: 0 }); fleet = [[-330, -182, 0], [-296, -262, 1], [-372, -300, 2], [-238, -330, 3]].map(function (s, i) { var h = Hull(L, 'smack' + s[2], s[0], s[1], 2.69, 9, 1.3); h.halo = F.halo({ pos: vec(0, 0, 0), s: .8, far: .012, max: 3.4, col: [3.8, 2.3, .9], k: 1, flick: .08 }); h.move = function (dt) { h.yaw = 2.69 + .12 * Math.sin(G.time * .5 + i * 2); h.p.x += Math.sin(h.yaw) * 5.4 * dt; h.p.z += Math.cos(h.yaw) * 5.4 * dt; h.wk = (h.wk || 0) - dt; if (h.wk < 0) { h.wk = .22; h.at(0, 0, -4.4, P0); F.foam(P0.x, P0.y, P0.z, 2.2, 3); } h.step(dt); }; return h; });
    }
    function* approach() {
      smacks(); where = 'sea'; glow.k = .7;
      yield* scene(function* () {
        P.god = true; P.frozen = true; P.actor.root.visible = false; SR.fade(0, .6); drift(vec(-337, 64.4, 176), vec(-335.6, 62.6, 171), vec(150, 128, -1150), vec(150, 116, -1150), 6, 44); SR.Hud.card('Chapter 5', 'The Eye', 4); yield 3.6;
        // four small lamps, all going the same way
        var h = fleet[0]; follow(vec(h.p.x - 6.5, 3.6, h.p.z + 15), vec(h.p.x - 4.0, 4.6, h.p.z + 3), function () { return P1.set(h.p.x + 26, 11, h.p.z - 60); }, 6, 50); yield .5; yield say('c5_02');
        // and one that is not on the water
        P.actor.root.visible = true; P.frozen = false; var fx = Math.sin(2.69), fz = Math.cos(2.69), t = 0; P.place(h.p.x - fx * 150 - 7, 5.2, h.p.z - fz * 150 - 3, 2.69); Cam.snap(2.69, .02); P.auto = { x: 0, y: 1, sprint: 1 }; P.vel.set(fx * 74, 0, fz * 74); snd('sonic', { vol: .7 }); shot(function () { t += 1 / 60; var k = M.smooth(M.sat((t - .9) / 1.5)), a = 2.69 + .42 + 2.35 * k, d = 5.2 + 1.2 * k; return P0.set(P.cpos.x + Math.sin(a) * d, Math.max(sea(P.cpos.x, P.cpos.z) + 1.2, P.cpos.y - .5 + 1.7 * k), P.cpos.z + Math.cos(a) * d).clone(); }, function () { return P1.set(P.cpos.x + fx * 1.5, P.cpos.y + .15, P.cpos.z + fz * 1.5); }, 58); SR.after(1.55, function () { snd('bwSwipe', { rate: 1.5 }); }); yield 3.0;
      }, 'gale');
      P.actor.root.visible = true; var x = -330, z = -190; put(x, 34, z, 2.69); P.vel.set(Math.sin(2.69) * 60, 0, Math.cos(2.69) * 60); P.god = false; stat.t0 = G.time; Cam.snap(2.69, -.02); heat(.35); goal('Go through the wall', function () { var a = Math.atan2(P.pos.x - WC.x, P.pos.z - WC.z); return P4.set(WC.x + Math.sin(a) * 440, 62, WC.z + Math.cos(a) * 440); }, { label: 'The storm wall', near: 0 }); SR.Hud.tip('Hold {sprint} to fly', 5, function () { return P.mode === 'fly'; }); call = .8;
      yield function () { return wall.at(P.cpos) < 560; }; weather('wall', 1.5); heat(1); yield say('c5_03') && function () { return wall.at(P.cpos) < 474; };
    }

    // ================================================================ 0  in the wall of it
    function* through() {
      if (P.pos.y > 96) P.shift(96 - P.pos.y);   // (the way through begins low: whoever comes in from on top of the clouds is brought down to it while there is nothing but cloud to see)
      road = Road(P.pos.x, P.pos.y + 1, P.pos.z); junk.on(road); cloud = Tunnel(L, road); cloud.k = 1; posts.lit = function () { if (cloud) cloud.flick(road.s + 60, null, 1.6); }; hideSea(true); tube = true; where = 'wall'; tubeT = 0; next = 2.6; bolt = 7; if (glow) glow.k = 0; fleet.forEach(function (h) { h.g.visible = false; h.halo.k = 0; }); if (R.atmosName !== 'wall') weather('wall', .6); snd('stormWall'); snd('thunder'); Cam.shake(.6); if (SR.settings.flashes) R.flash.set(.16, .2, .28); for (var i = 0; i < 10; i++) billow(20 + i * 6, 1.2);
      goal('Fly into the wind', function () { return road.at(road.s + 170, P4); }, { near: 0 }); SR.Hud.tip('Hold {sprint}, and steer round what comes', 6); yield .9; say('c5_25', { soft: 1 }); junk.throw('smack', road.s + 300, P3.copy(road.off).multiplyScalar(.8).clone());
      yield function () { return road.s > road.len * .30; }; say('c5_26', { soft: 1 }); yield function () { return road.s > road.len * .58; }; say('c5_04', { soft: 1 }); yield function () { return road.s > road.len * .66 && road.s < road.len - 330; };
      // and then something that has no business being in the air at all
      next = 3.2; bolt = 4.4; P1.crossVectors(road.d, UP).normalize(); junk.throw('ship', road.s + 300, P3.copy(road.off).multiplyScalar(.7).addScaledVector(P1, 2).clone()); yield function () { return road.s > road.len - 70; };
    }
    function hideSea(on) { W.road = on; L.lv.root.visible = !on; SR.Water.hide = on; L.penny = !on; }
    // one thing after another, most of them just where you are going to be. The wind keeps everybody in the middle of it, and nobody is faster than it is out near the cloud
    function tubeStep(dt) {
      var o = road.find(P.cpos), d = o.d, e = o.off, r = e.length(), u = o.s / o.len, busy = P.S.storm > 0; tubeT += dt; F.wind.copy(d).multiplyScalar(-46); if (r > 13) { var k = (Math.min(34, (r - 13) * 1.7) + Math.max(0, r - 38) * 5) * dt; P.pos.addScaledVector(e, -k / r); }
      if (P.mode === 'fly') { P0.copy(d); var yw = M.wrap(Math.atan2(d.x, d.z) - Cam.yaw), pt = Math.asin(M.clamp(d.y, -1, 1)) - Cam.pitch; Cam.yaw += M.clamp(yw, -.9, .9) * .85 * dt; Cam.pitch += M.clamp(pt, -.6, .6) * .6 * dt; if (P.dir.dot(d) < 0) P.pos.addScaledVector(d, 40 * dt); }
      else if (!busy && !P.dead && o.s > 4) P.pos.addScaledVector(d, -11 * dt); Cam.shake(dt * .75); if (P.dead) return;
      next -= dt; if (next <= 0 && o.s < o.len - 210) { next = M.lerp(.78, .42, u) * M.rnd(.8, 1.25) / (SR.settings.difficulty === 'hard' ? 1.2 : SR.settings.difficulty === 'easy' ? .75 : 1); var at_ = Math.random() < .62, a = Math.random() * 6.283, q = at_ ? M.rnd(0, 4.5) : M.rnd(6, 21); P1.crossVectors(d, UP).normalize(); P3.copy(P1).multiplyScalar(Math.cos(a) * q).addScaledVector(UP, Math.sin(a) * q * .8); if (at_) P3.add(P2.copy(e).multiplyScalar(.85)); junk.throw(M.pick(u < .12 ? ['sheet', 'buoy', 'punt'] : ['smack', 'smack', 'sheet', 'sheet', 'buoy', 'punt', 'spar', 'spar']), Math.min(o.len - 3, o.s + 285), P3); }
      bolt -= dt; if (bolt <= 0 && o.s < o.len - 220) { bolt = M.lerp(3.1, 1.9, u) * M.rnd(.8, 1.2); var T0 = 1.25; road.at(Math.min(o.len, o.s + Math.max(30, P.spd || 0) * T0 * M.rnd(.95, 1.15)), P1, P2); P1.add(P0.copy(e).multiplyScalar(.9)).addScaledVector(P0.crossVectors(P2, UP).normalize(), M.rnd(-7, 7)); posts.call(P1, T0); }
      junk.step(dt); posts.step(dt);
    }
    function billow(far, k) { if (!road) return; road.at(Math.min(road.len, road.s + far), P1, P2); var a = Math.random() * 6.283, r = M.rnd(9, 34); P0.crossVectors(P2, UP).normalize(); P1.addScaledVector(P0, Math.cos(a) * r).addScaledVector(UP, Math.sin(a) * r); var g = M.rnd(.8, 2.6); F.p({ x: P1.x, y: P1.y, z: P1.z, vx: -P2.x * 44, vy: M.rnd(-2, 3), vz: -P2.z * 44, life: M.rnd(1.1, 1.7) * (k || 1), s0: M.rnd(7, 11), s1: M.rnd(14, 22), r: .115 * g, g: .145 * g, b: .175 * g, a: .5, tile: F.TILE.BILLOW + (Math.random() < .5 ? 1 : 0), look: 1, fade: .3, spin: M.rnd(-.5, .5) }); }

    // ================================================================ 1  the quiet
    function* out() {
      var x0 = WC.x, face = 0; tube = false; where = 'eye'; stat.junk = junk ? junk.shot : 0; if (junk) junk.live.slice().forEach(junk.drop); if (cloud) { cloud.end(); cloud = null; } hideSea(false); if (posts) posts.list.length = 0; F.wind.set(3, 0, 1); weather('eye', .7); inside(true); music(null, .3); snd('boomL', { vol: .5, rate: .6 }); if (SR.settings.flashes) R.flash.set(.8, .85, .9); else { SR.fade(1, .08); SR.fade(0, .6); } goal(null); SR.Hud.tip(null); L.calm = true;
      yield* scene(function* () {
        // out of the side of it, with half the cloud still holding on
        P.god = true; P.frozen = false; P.place(150, 78, -800, PI); Cam.snap(PI, -.02); P.auto = { x: 0, y: 1, sprint: 1 }; P.vel.set(0, 0, -72); shot(vec(161, 74, -872), function () { return P1.set(P.cpos.x, P.cpos.y - .2, P.cpos.z); }, 54); var t = 0; for (var i = 0; i < 34; i++) { var a = Math.random() * 6.283, r = M.rnd(1, 13), far = i % 3; F.p({ x: 150 + Math.cos(a) * r, y: 78 + Math.sin(a) * r, z: -816 + M.rnd(-4, 4), vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, vz: -M.rnd(8, far ? 26 : 58), delay: far ? 0 : M.rnd(0, .12), life: M.rnd(1.5, 3), s0: M.rnd(5, 9), s1: M.rnd(16, 27), r: .20, g: .25, b: .32, a: .34, tile: F.TILE.SMOKE + (i & 1), look: 1, fade: .12, drag: 1.0, spin: M.rnd(-.4, .4) }); } snd('sonic', { vol: .7 }); snd('eyeCalm'); yield 1.75;
        // nothing. No wind at all
        P.auto = null; P.frozen = true; P.place(150, 58, -912, PI); Cam.snap(PI, 0); P.vel.set(0, 0, -9); drift(vec(153.6, 59.4, -902.4), vec(156.5, 63, -893), vec(146, 60, -960), vec(146, 60, -960), 6.5, 54); yield 1.5; yield say('c5_05'); yield .5;
        // what is making it
        var m = towers[0].crown; drift(vec(m.x + 46, 34, m.z + 74), vec(m.x + 30, 60, m.z + 66), vec(m.x - 6, 44, m.z), vec(m.x, 58, m.z), 6.2, 50); yield .25; say('c5_06'); yield 3.6; var k = towers[1].coils[0].c; drift(vec(k.x - 15, k.y + 3, k.z + 9), vec(k.x - 11, k.y + 1, k.z + 5), k, k, 3.5, 40); yield 2.3; if (SR.talking) yield function () { return !SR.talking; };
      }, 'eye');
      put(150, 56, -912, PI); Cam.snap(PI, -.06); P.god = false; L.calm = false; SR.Menu.checkpoint(1);
    }

    // ================================================================ 1  three masts
    // each mast by name from far off, each of its coils from close by
    function names() { var l = []; towers.forEach(function (t) { var id = 'mast' + t.i, by = t.alive && P.cpos.distanceTo(t.mid) < 150; if (!t.alive || by) SR.Hud.unmark(id); else if (!SR.Hud.marks[id]) SR.Hud.mark(id, t.mid, { label: 'Storm mast', near: 120 }); if (by) t.coils.forEach(function (k) { l.push(k.f); }); }); K.marks(l); }
    function wisps(n, x, y, z, r) { for (var i = 0; i < n; i++) { var a = i / n * 6.283 + M.rnd(-.3, .3); guards.push(SR.Foes.wisp(x + Math.cos(a) * r, y + M.rnd(-6, 8), z + Math.sin(a) * r, {})); } }
    function boats(n) { for (var i = 0; i < n; i++) { var a = i * PI + 1.2, ring = [0, 1, 2, 3, 4, 5].map(function (j) { var q = a - j * PI / 3; return [WC.x + Math.sin(q) * 196, WC.z + Math.cos(q) * 196]; }); guards.push(SR.Foes.boat(WC.x + Math.sin(a + .7) * 292, WC.z + Math.cos(a + .7) * 292, { route: ring, yaw: a + PI, speed: 13 })); } }
    // two men on every deck, who would all rather be somewhere else
    function watch() { towers.forEach(function (t) { t.posts.forEach(function (q, j) { t.g.localToWorld(P0.set(q[0], .02, q[1])); var m = SR.Foes.man('lampman', P0.x, 8.8, P0.z, { yaw: t.g.rotation.y + (j ? PI : 0), lampLen: 10, area: t.deck(j, P0) }); m.o.off = false; t.men.push(m); guards.push(m); }); }); }
    function* masts() {
      var first = true; W.nav = null; watch(); wisps(4, 150, 60, -1190, 40); music('eye', 1.5); heat(0); names(); SR.Hud.goal('Break the storm masts', { n: 0, of: 3 }); SR.Hud.tip('Three coils on every mast. Blast them, or sweep the Big Light across them', 9); call = 9;
      while (up().length) {
        var n = up().length; yield function () { return up().length < n; }; n = up().length; if (!n) names(); SR.Hud.goal('Break the storm masts', { n: 3 - n, of: 3 }); wall.fury = [6, 3.6, 2, 1][n]; heat([1, .75, .4][n]); var t = towers.filter(function (q) { return q.state === 1; })[0]; for (var i = 0; i < 5; i++) wall.flick(null, null, 1.2);
        if (first && t) { first = false; yield .5; yield* scene(function* () { var o = t.out, s = vec(o.z, 0, -o.x), c = t.foot.clone().addScaledVector(o, 34).addScaledVector(s, 74).setY(9); P.god = true; P.frozen = true; shot(c, function () { t.g.localToWorld(P1.set(0, 40, 0)); return P1.lerp(P2.copy(t.foot).addScaledVector(o, 30), .35); }, 58); yield function () { return t.state === 2 && t.tm > 1.5; }; }); P.god = false; P.frozen = false; }
        if (n === 2) { say('c5_07', { soft: 1 }); boats(2); call = 6; } else if (n === 1) { say('c5_08', { soft: 1 }); guards = guards.concat(SR.Foes.shoal(9, 150, 84, -1150).list); call = 4; } else { SR.Hud.goal(null); yield function () { return t.state === 2 && t.tm > 1.2; }; }
      }
    }

    // ================================================================ 2  what was standing under it
    function boss(lamp) { b = SR.Breakwater(WC.x, WC.z, { yaw: 0, floor: -6, awake: !!lamp }); if (lamp) b.strip(); return b; }
    function clear() { guards.forEach(function (f) { if (f.alive && !f.D) { f.alive = false; if (f.dispose) f.dispose(); f.gone = true; } }); guards = []; strikes.list.length = 0; K.unmark(); towers.forEach(function (t) { SR.Hud.unmark('mast' + t.i); }); C.missiles.length = 0; }
    function* rise() {
      var k; goal(null); clear(); L.calm = true; music(null, 1.2); where = 'boss'; boss(false);
      yield* scene(function* () {
        P.god = true; put(150, 27, -1064, PI); P.frozen = true; drift(vec(154.6, 29.4, -1055.5), vec(153.8, 28.9, -1056.5), vec(147, 18, -1150), vec(147, 17, -1150), 7, 50); yield .5; say('c5_09'); yield 1.6; snd('bwGroan', { rate: .6, vol: .8 }); for (k = 0; k < 5; k++) { F.foam(150 + M.rnd(-14, 14), 0, -1150 + M.rnd(-14, 14), 13, 5); F.surge(150 + M.rnd(-10, 10), 0, -1150 + M.rnd(-10, 10), 3 + k * .5, 2 + k); Cam.shake(.16); yield .34; } if (SR.talking) yield function () { return !SR.talking; };
        music('fight', 2); b.rise(7); say('c5_10'); yield 1.7; drift(vec(122, 4.4, -1106), vec(120, 3.2, -1103), vec(150, 6, -1150), vec(149, 25, -1150), 4.4, 62); yield 3.5; drift(vec(196, 7, -1092), vec(188, 4, -1088), vec(149, 24, -1147), vec(149, 27, -1147), 4, 56); yield 2.5; P.place(151.2, 7.6, -1092, PI); P.frozen = true; shot(vec(149.7, 8.9, -1088.2), function () { return P1.set(149.4, 21.5, -1140); }, 62); if (b.mode !== 'stalk') yield function () { return b.mode === 'stalk' || b.mode === 'wait'; }; yield .2;
      }, 'last');
      if (b.mode === 'rise' || b.mode === 'roar' || b.mode === 'sleep' || b.mode === 'wait') { b.lift = b.liftTo = 0; b.jit = 0; b.pitTo = 0; b.wet = 1; b.drop(); b.fight(); }
      put(150, 13, -1090, PI); Cam.snap(PI, .12); P.god = false; P.charge = P.chargeMax; L.calm = false; SR.Menu.checkpoint(2);
    }
    function* fight(cp) {
      if (!b) { boss(cp === 3); b.yaw = b.pyaw = 0; if (cp === 2) { b.lift = b.liftTo = 0; b.fight(); } put(150, 27, -1050, PI); } where = 'boss'; music('fight', 1); SR.Hud.boss(b, 'The Breakwater'); wall.fury = 5; b.cool = 3.2; W.nav = null;
      if (b.stage === 'body') { SR.Hud.goal('Take it apart'); say('c5_11', { soft: 1 }); var t = 0, lines = [[5.2, 'c5_12'], [11, 'c5_13'], [36, 'c5_16']], grabbed = false, behind = false, left = K.apart(L, b); var h = L.on('bwHeld', function (q, on) { if (on) { grabbed = true; say('c5_17'); } else if (P && !P.dead && !said.c5_18) { said.c5_18 = 1; say('c5_18'); } });
        yield function (dt) { t += dt; if (lines.length && t > lines[0][0] && !SR.talking) { var ln = lines.shift()[1]; if (ln !== 'c5_13' || b.mastsUp() > 2) say(ln, { soft: 1 }); } if (!grabbed && t > 30 && b.live() === 2) b.heldT = 0; if (P.charge < 1 && t > 20 && !SR.talking && P.hp > 0) once('c5_15'); if (t - last5 > 1) { last5 = t; left(); if (!b.live() && b.mastsUp() && !behind) { behind = true; SR.Hud.tip('Fly round behind it: past its shoulder it loses you for a while', 7); } } return b.stage !== 'body' && b.told; };
        SR.Menu.checkpoint(3); }
      SR.Hud.goal('Put out her light'); say('c5_14', { soft: 1 }); yield function () { return b.stage === 'last'; };
      // the whole storm, coming down on one lamp
      SR.Hud.goal(null); music(null, .6); wall.fury = 12; say('c5_20'); yield 1.4; SR.Hud.goal('Hold the other end of it'); SR.Hud.tip('Hold {storm}', 99); var tied = false; L.on('bwTie', function () { if (!tied) { tied = true; SR.Hud.tip('Hold on!', 4); say('c5_21'); } }); yield function () { return b.tied >= 1; }; SR.Hud.goal('Give it back'); SR.Hud.tip('{beam}: give it back', 99); yield function () { return b.stage === 'dead'; }; SR.Hud.goal(null); SR.Hud.tip(null); SR.Hud.boss(null);
    }

    // ================================================================ what falls, and who was in it
    function* fallen() {
      var t = 0, c = b.pos.clone(), a = Math.atan2(P.pos.x - c.x, P.pos.z - c.z); L.calm = true; L.storm = false; SR.Hud.boss(null);
      yield* scene(function* () { P.god = true; P.auto = {}; yield .35; SR.slow(.5, 1.2); shot(vec(c.x + Math.sin(a + .9) * 82, 5, c.z + Math.cos(a + .9) * 82), function () { return b.at(P1.set(0, 15, 2), P1); }, 56); yield function () { return b.sunk; }; yield 1.7; });
      P.auto = null; P.frozen = true; P.god = true; music(null, 1);
    }
    function story(cp) { return function* () { if (cp < 1) { yield* approach(); yield* through(); yield* out(); } if (cp < 2) { yield* masts(); yield 1.2; yield* rise(); } yield* fight(cp); yield* fallen(); yield* saved(); yield* dawn(); }; }
    // Somebody in the water, treading it. up: how far clear of it (their head is about .2 m higher than that)
    var hang = null;
    function swimmer(m, x, z, yaw, up) { m.a.move('swim'); m.step = function (dt) { m.t += dt; m.pp.copy(m.pos); var y = sea(kitX(m), kitZ(m)) + (typeof up === 'function' ? up() : up || 0); m.pos.set(m.at.x, y - 1.36, m.at.z); m.a.waterY = y + .16; m.brain(m, dt); m.path = null; m.yaw = m.want = m.face; m.speed = 0; m.vel.set(0, 0, 0); m.c.copy(m.pos).setY(y); m.aim.copy(m.c); }; m.at = vec(x, 0, z); m.face = yaw; m.step(1 / 60); m.pp.copy(m.pos); m.a._fresh = 3; return m; }
    function kitX(m) { return hang ? hang.p.x : m.at.x; } function kitZ(m) { return hang ? hang.p.z : m.at.z; }   // (two who hold each other ride the same wave)
    function* saved() {
      var c = b.pos.clone(), kx = c.x - 11, kz = c.z + 21, low = { k: 0, y: 0, col: [4, 2.7, 1.3] }, lowP = vec(0, 0, 0), sink = SR.on('drawn', function () { SR.Water.under(low.k > .01 ? lowP.set(kx, sea(kx, kz) + low.y, kz) : null, low.col, low.k); }), way = -.5, fx = Math.sin(way), fz = Math.cos(way);
      weather('dawn', 13); W.ring = null; tween(10, function (k) { wall.k = 1 - k; R.cloudU.uEye.value.w = 1.2 * (1 - k); });
      yield* scene(function* () {
        // it lets go, a bit at a time
        P.auto = {}; P.soot = Math.min(P.soot, .25); put(kx - 5, 15, kz + 9, Math.atan2(5, -9)); P.frozen = true; P.god = true; drift(vec(kx - 12, 18.6, kz + 21), vec(kx - 10.6, 17.4, kz + 18.4), vec(c.x + 4, 8, c.z), vec(c.x + 2, 6, c.z), 6, 50); yield 3.1; music('home', 3);
        // one lamp, going down
        P.face = Math.atan2(kx - P.pos.x, kz - P.pos.z); low.k = .9; low.y = -.5; tween(3.4, function (k) { low.y = -.5 - 7 * k * k; low.k = .9 * (1 - k * k); }); drift(vec(kx - 4.2, 8.2, kz + 8), vec(kx - 3.2, 6.6, kz + 6.6), vec(kx, -1, kz), vec(kx, -1, kz), 3, 40); yield 1.7;
        P.frozen = false; P.S.diveTo.set(kx, -3, kz); P.S.diveT = .2; P.mode = 'dive'; shot(vec(kx + 9.5, 2.6, kz + 8.5), function () { return P1.set(kx, P.mode === 'dive' ? M.clamp(P.cpos.y * .35, .9, 3.4) : .9, kz); }, 46); yield function (dt) { return P.mode !== 'dive'; };
        low.k = 0; P.actor.root.visible = false; P.dark = 1; P.frozen = true; P.place(kx, 30, kz, way); F.surge(kx, sea(kx, kz), kz, 2.2, 5); snd('splashL'); for (var i = 0; i < 5; i++) { F.ring(kx, .15, kz, .8 + i * .5, 7 + i * 2, 1.8, [.55, .62, .64], { tile: F.TILE.RIPPLE, look: 1, a: .4 }); F.foam(kx + M.rnd(-1, 1), 0, kz + M.rnd(-1, 1), 2.6, 3); yield .42; }
        low.col[0] = 1.6; low.col[1] = 3.0; low.col[2] = 5; low.y = -6; tween(1.0, function (k) { low.k = .2 + .7 * k; low.y = -6 + 5.6 * k; }); yield .95; low.k = 0;
      });
      // Up they come, the way a lifeboat hand brings somebody in: from behind, one arm across the chest, and a face held clear of the water
      low.k = 0; sink(); SR.Water.under(null); wall.k = Math.min(wall.k, .5); SR.Mat.u.uGlowK.value = .11; P.dark = .8; P.actor.root.visible = true; P.auto = {}; P.frozen = true; P.S.lunge = null; P.S.storm = 0; if (P.mode === 'dive') P.mode = 'air';
      var lx = Math.cos(way), lz = -Math.sin(way), RQ = new T.Quaternion(), V = null, arm = { r: { p: vec(0, 0, 0), w: 1, fd: vec(0, 0, 0), pm: vec(0, 0, 0), pole: vec(-.95, -.55, .35) }, l: { p: vec(0, 0, 0), w: 1, pole: vec(.8, -.7, -.2) } }, her = { l: { p: vec(0, 0, 0), w: 1, q: new T.Quaternion(), pole: vec(.55, -1, .15) }, r: { p: vec(0, 0, 0), w: 0, q: new T.Quaternion(), pole: vec(-.55, -1, .15) } }, drip = 0, aft = false, near_ = vec(0, 0, 0), sun = F.hold({ pos: vec(0, 0, 0), k: .5, col: [1, .86, .70], r: 7 });
      hang = { p: vec(kx, 0, kz), yaw: way, up: -1.36 }; vane = V = SR.Foes.friend('vane', kx, 0, kz, { say: 'vane' }); swimmer(V, kx + fx * .38 - lx * .17, kz + fz * .38 - lz * .17, way, function () { return hang.up + 1.26; }); V.a.tilt.setFromAxisAngle(P1.set(0, 0, 1), .15).multiply(RQ.setFromAxisAngle(P1.set(1, 0, 0), -.32)); V.a.fists = { l: .55, r: .55 }; V.a.soak(1); P.actor.soak(1); V.a.handAt = her; V.a.face.mood = 'effort'; V.a.face.k = .9;
      P.place(kx, .1, kz, way); P.face = way; P.reach = arm; P.visor = 1; P.tuck = 1; P.watch = function () { return near_.set(kx + fx * 1.25 - lx * .85, sea(kx, kz) + .12, kz + fz * 1.25 - lz * .85); }; V.watch = function () { return P2.set(kx + fx * 3 - lx * .8, sea(kx, kz) + 1.5, kz + fz * 3 - lz * .8); };
      P.led = function () { // Kit's right arm over that shoulder and across the ribs, the hand under the far arm; the left hand under the near one; and one of those hands hooked over Kit's forearm
        if (!V || !hang) return; var w = V.a.bones.spine_03.getWorldPosition(P1), on = function (v, x, y, z) { return v.set(x, y, z).applyQuaternion(RQ).add(w); }, A = P.actor.bones; V.a.model.getWorldQuaternion(RQ); on(arm.r.p, .19, -.03, .13); arm.r.fd.set(.96, -.22, -.18).applyQuaternion(RQ); arm.r.pm.set(-.16, -.10, -1).applyQuaternion(RQ); on(arm.l.p, .22, -.22, .02);
        A.lowerarm_r.getWorldPosition(P2); A.hand_r.getWorldPosition(P3); [['l', .93, -1], ['r', .36, 1]].forEach(function (q) { var h = her[q[0]]; h.p.lerpVectors(P2, P3, q[1]); P0.set(0, -.055, .075).applyQuaternion(RQ); h.p.add(P0); P4.set(.32 * q[2], .92, -.25).applyQuaternion(RQ); P5.set(0, -.25, -1).applyQuaternion(RQ); SR.Chars.handQ('vane', q[0], P4, P5, h.q); });
        if (aft && boat) boat.at(2.9, 3.4, 2.6, sun.pos); else sun.pos.set(kx + fx * 1.2 + lx * 1.1, sea(kx, kz) + 1.0, kz + fz * 1.2 + lz * 1.1);
      };
      var fl = function (f, l, y, r) { return function () { return P0.set(kx + fx * f + lx * l, sea(kx, kz) * (r == null ? .8 : r) + y, kz + fz * f + lz * l).clone(); }; }, low_ = function (f, l, y, o) { return function () { var x = kx + fx * f + lx * l, z = kz + fz * f + lz * l, c = sea(x, z); return P0.set(x, Math.max(M.lerp(sea(kx, kz), c, .5) + y, c + .10), z).clone(); }; }, wet = SR.on('drawn', function (dt) { // where the water stands on them, and what still runs off them
        if (!hang) return; var y = sea(kx, kz), l = P.suit.lens; hugged(y); SR.Water.under(l.y < y ? l : null, [2.2, 1.5, .7], .07 * M.sat((y - l.y) * 12)); if (!(dt > 0)) return; drip -= dt;
        if (drip < 0) { drip = .07; var n = [P.actor.bones.lowerarm_r, P.actor.bones.hand_r, V.a.bones.Head, P.actor.bones.Head][Math.random() * 4 | 0]; n.getWorldPosition(P5); F.p({ x: P5.x + M.rnd(-.09, .09), y: P5.y - .05, z: P5.z + M.rnd(-.09, .09), vx: 0, vy: -.2, vz: 0, life: .34, s0: .012, s1: .012, r: 1.1, g: 1.15, b: 1.2, a: .9, drag: .1, grav: 9.8, tile: F.TILE.GLOW, mode: 1, look: 1, stretch: .02 }); } });
      // the round pieces of the two of them that the water stands against: shoulders and chest, and each upper arm where it goes under
      var HUG = [], hugged = function (y) {
        var n = 0, put_ = function (x, z, r) { var h = HUG[n] || (HUG[n] = {}); h.x = x; h.z = z; h.r = r; n++; }; [[P.actor.bones, .20, .10, .10], [V.a.bones, .155, .062, .06]].forEach(function (q, k) {
          var B = q[0], u = [B.upperarm_l.getWorldPosition(P1), B.upperarm_r.getWorldPosition(P2)], s = B.spine_03.getWorldPosition(P3), top = Math.max(P1.y, P2.y) + .05, r = q[1] * M.lerp(.4, 1, M.sat((top - y) / .16)); put_((s.x * 2 + P1.x + P2.x) / 4, (s.z * 2 + P1.z + P2.z) / 4, r); put_(M.lerp(s.x, P1.x, .6), M.lerp(s.z, P1.z, .6), r * .86); put_(M.lerp(s.x, P2.x, .6), M.lerp(s.z, P2.z, .6), r * .86);
          var e = B.lowerarm_l.getWorldPosition(P4), w = P1, t = (w.y - y) / Math.max(.01, w.y - e.y); if (t > 0 && t < 1) put_(M.lerp(w.x, e.x, t), M.lerp(w.z, e.z, t), q[2]);
          var f = FIG[k], hd = B.Head.getWorldPosition(P4); f.x = s.x; f.z = s.z; f.h = Math.max(.02, hd.y + (k ? .13 : .22) - y); }); HUG.length = n; SR.Water.hug(HUG, FIG, 1); }, FIG = [{ x: 0, z: 0, r: .27, h: .5, lo: [.80, .77, .73], hi: [.52, .34, .25] }, { x: 0, z: 0, r: .20, h: .3, lo: [.13, .05, .06], hi: [.46, .30, .22] }];
      yield* scene(function* () {
        hang.up = -2.4; tween(.62, function (k) { hang.up = M.lerp(-2.4, -1.12, k); }, function (k) { return 1 - Math.pow(1 - k, 3); }); F.surge(kx, sea(kx, kz), kz, 1.5, 3.4); F.splash(kx, sea(kx, kz), kz, .8); snd('splashL', { rate: 1.2 }); Cam.shake(.25);
        var t0 = G.time, dz = function () { return M.smooth((G.time - t0) / 3.2); }; shot(function () { var k = dz(); return low_(M.lerp(4.4, 3.3, k), M.lerp(-3.0, -2.3, k), M.lerp(.62, .34, k))(); }, fl(.2, -.05, .22), 34); yield .62; tween(1.4, function (k) { hang.up = M.lerp(-1.12, -1.36, k); }); yield 1.5;
        // both faces, one above the other
        t0 = G.time; shot(function () { return low_(M.lerp(2.35, 2.05, M.smooth((G.time - t0) / 4.5)), -.72, .20)(); }, fl(.2, -.10, .24, .9), 28); yield .5; yield say('c5_22'); yield 1.0; V.watch = P; V.a.face.mood = null; yield .75;
        shot(low_(1.85, -1.0, .15), fl(.25, -.09, .25, .95), 25); yield .35; yield say('c5_23'); yield 1.05;
        shot(low_(2.05, .30, .19), function () { return head(P, -.12)(); }, 28); yield .75; yield say('c5_24'); yield .35; P.watch = function () { return boat ? P3.copy(boat.p).setY(3) : null; }; yield .85;
        // the rest of them
        boat = Hull(L, 'lifeboat', kx - 34, kz + 74, Math.atan2(28, -58), 12, 1.7); boat.lamp = F.cone({ pos: vec(0, 0, 0), dir: vec(0, 0, -1), len: 120, spread: .06, col: [2.2, 2.0, 1.6], k: .7 }); boat.h = F.halo({ pos: boat.lamp.pos, s: 1.4, far: .014, max: 5, col: [5, 4.6, 3.8], k: 1 }); boat.move = function (dt) { var d = Math.hypot(kx - boat.p.x, kz - boat.p.z), v = M.clamp((d - 9) * .5, 0, 9); boat.p.x += Math.sin(boat.yaw) * v * dt; boat.p.z += Math.cos(boat.yaw) * v * dt; boat.step(dt); }; crew = [['jago', 'jago', 1.34, 1.15, .55], ['denzil', 'den', 1.30, 1.14, -.75]].map(function (r) { var m = SR.Foes.friend(r[0], boat.p.x, 2, boat.p.z, { say: r[1] }); aboard(m, boat, r[2], r[3], r[4], 0); m.watch = function () { return P.pos; }; return m; });
        t0 = G.time; shot(function () { return fl(M.lerp(-3.5, -3.0, M.smooth((G.time - t0) / 5)), -2.3, .85, .8)(); }, fl(6.6, .2, .72, .5), 40); yield .9; snd('ferryHorn', { rate: 1.9, vol: .5 }); yield 1.5; aft = true; Tl.point(crew[0], function () { return P2.copy(P.cpos).setY(P.cpos.y + 1.9); }, 3.2); shot(function () { return boat.at(3.0, 2.84, 2.75, P0).clone(); }, function () { return boat.at(1.16, 2.56, -.10, P1); }, 31); yield .2; yield say('c5_27'); yield .2; aft = false;
        t0 = G.time; shot(function () { return fl(M.lerp(-4.4, -5.4, M.smooth((G.time - t0) / 5)), -3.4, 1.7, .6)(); }, fl(7.5, .5, 1.05, .5), 44); yield 1.6; SR.fade(1, 1.3); yield 1.4;
      }, 'saved');
      wet(); SR.Water.hug(null); SR.Water.under(null); P.dark = 0; F.drop(sun); P.watch = null; P.tuck = 0; P.actor.soak(0);
      SR.fade(1, .01); hang = null; P.reach = P.led = null; P.auto = null; vane.dispose(); vane.gone = true; crew.forEach(function (m) { m.dispose(); m.gone = true; }); crew = []; if (boat) { boat.end(); F.drop(boat.lamp); F.drop(boat.h); boat = null; } wall.k = 0; inside(false); SR.Hud.show(false);
    }

    // ================================================================ the morning after
    function* dawn() {
      SR.Mat.u.uGlowK.value = .45;   // (lit windows in daylight)
      var q, kit, den, tam, jago, mor, line, lineH; where = 'home'; SR.hush(); SR.Hud.show(false); SR.Hud.boss(null); SR.Hud.goal(null); SR.Hud.tip(null); SR.fade(1, .01); R.setAtmos('dawn'); wall.k = 0; inside(false); L.storm = false; L.calm = true; if (b) b.group.visible = false; P.frozen = true; P.god = true; P.dark = 1; P.place(-300, 90, 260, 0); P.actor.root.visible = false; music('home', 1); if (SR.Audio) { SR.Audio.through('jago', null); SR.Audio.through('mor', null); SR.Audio.through('tern', 'radio'); }
      q = [[420.9, 0, 706.0, 2.55], [423.0, 0, 706.5, 3.55], [421.7, 0, 707.7, 3.05], [424.5, 0, 705.4, 4.1]]; kit = SR.Foes.friend('kit', q[0][0], 3.2, q[0][2], { yaw: q[0][3], say: 'kit' }); den = SR.Foes.friend('denzil', q[1][0], 3.2, q[1][2], { yaw: q[1][3], say: 'den' }); tam = SR.Foes.friend('tamsin', q[2][0], 3.2, q[2][2], { yaw: q[2][3], say: 'tam' }); jago = SR.Foes.friend('jago', q[3][0], 3.2, q[3][2], { yaw: q[3][3], say: 'jago' }); crew = [kit, den, tam, jago];
      var look = kit; [den, tam, jago].forEach(function (m) { m.watch = function () { return look === m ? kit : look; }; }); kit.watch = function () { return look === kit ? den : look; };
      var face = function (m, to, side, d, fov) { var a = Math.atan2(to.pos.x - m.pos.x, to.pos.z - m.pos.z) + side, y = m.pos.y + 1.62; look = m; shot(vec(m.pos.x + Math.sin(a) * d, y + .02, m.pos.z + Math.cos(a) * d), head(m, -.06), fov); };
      fleet.forEach(function (h) { h.end(); F.drop(h.halo); }); fleet = [[430, 660, 0], [404, 640, 1], [446, 628, 2], [420, 600, 3], [398, 590, 1]].map(function (s, n) { var h = Hull(L, 'smack' + s[2], s[0], s[1], PI - .05, 9, 1.3); h.halo = F.halo({ pos: vec(0, 0, 0), s: .5, far: .01, max: 2, col: [3, 2, .9], k: .5 }); h.move = function (dt) { h.p.z -= 4.2 * dt; h.p.x += Math.sin(G.time * .2 + n) * .2 * dt; h.wk = (h.wk || 0) - dt; if (h.wk < 0) { h.wk = .3; h.at(0, 0, -4.4, P0); F.foam(P0.x, P0.y, P0.z, 1.8, 3.4); } h.step(dt); }; return h; });
      yield .3;
      yield* scene(function* () {
        SR.Hud.show(true); SR.fade(0, 1.6); drift(vec(470, 17, 634), vec(452, 9, 664), vec(422, 6, 706), vec(422, 4, 706), 6.5, 42); yield 2.6; look = den; say('c5_30'); yield 1.9; face(den, kit, .5, 2.0, 30); if (SR.talking) yield function () { return !SR.talking; }; yield .3;
        face(tam, den, .55, 1.9, 29); yield .2; yield say('c5_31'); yield .5; face(kit, den, -.5, 1.85, 27); yield .7; yield say('c5_36'); yield .8;
        // boats going out, because it is morning and that is what they do
        drift(vec(434, 7, 585), vec(442, 10, 572), vec(424, 2, 640), vec(424, 2, 600), 7, 46); yield .8; yield say('c5_33'); yield .4;
        // and somebody at the other end of the wireless
        mor = SR.Foes.friend('morwenna', -297.35, 4.6, 81.35, { yaw: .75, say: 'mor' }); mor.watch = function () { return P2.set(-296.2, 6, 82.3); }; L.doors(1); Lv.tools.face(mor, { to: vec(-296.2, 6.15, 82.3), side: .5, d: 1.45, fov: 33 }); yield 1.1; say('c5_34'); yield 2.4;
        // low over the water into the sun, past the lens, and up
        var ya = .964, sx = Math.sin(ya), sz = Math.cos(ya), t0 = G.time; P.dark = 0; P.visor = 0; P.actor.root.visible = true; P.frozen = false; put(-430, 2.5, -130, ya); P.god = true; P.auto = { x: 0, y: 1, sprint: 1 }; Cam.snap(ya, 0); P.vel.set(sx * 80, 0, sz * 80); line = F.trail({ col: [.95, .97, 1], w: .42, life: 9, n: 220, look: 2, a: .5, gap: .035, near: 9 });
        lineH = SR.on('drawn', function (dt) { if (dt > 0) line.add(P.cpos.x - P.v.x * .02, P.cpos.y - P.v.y * .02 - .15, P.cpos.z - P.v.z * .02, 1); });
        shot(function () { var k = M.smooth((G.time - t0) / 3.4), f = M.lerp(6.4, 2.6, k), s = M.lerp(1.9, 4.6, k); return P0.set(P.cpos.x + sx * f - sz * s, Math.max(1.3, P.cpos.y + M.lerp(-1.0, .5, k)), P.cpos.z + sz * f + sx * s).clone(); }, function () { return P1.set(P.cpos.x + sx * .5, P.cpos.y + .1, P.cpos.z + sz * .5); }, 44); snd('sonic', { vol: .5 }); yield 3.3;
        var gx = P.cpos.x + sx * 118 - sz * 4.5, gz = P.cpos.z + sz * 118 + sx * 4.5; shot(vec(gx, 2.4, gz), function () { var d = Math.hypot(P.cpos.x - gx, P.cpos.z - gz); return P1.set(P.cpos.x, Math.max(P.cpos.y, 1.5) + .3, P.cpos.z).setY(P1.y - Math.max(0, P1.y - 2.4 - d * .235)); }, 50); yield 1.75; tween(1.4, function (k) { Cam.pitch = .21 * k; }); t0 = G.time + .3;
        shot(function () { var t = Math.max(0, G.time - t0), d = 4.4 + 2.6 * t + .55 * t * t; return P0.set(P.cpos.x - sx * d * .97 + sz * .5, P.cpos.y - d * .17 + .9, P.cpos.z - sz * d * .97 - sx * .5).clone(); }, function () { var t = Math.max(0, G.time - t0), d = 4.4 + 2.6 * t + .55 * t * t; return P1.set(P.cpos.x, P.cpos.y + d * .16, P.cpos.z); }, 46); yield 1.3; SR.Hud.card('', 'Stormrig', 5); yield 3.4; SR.fade(1, 1.4); yield 1.5;
      }, 'dawn');
      if (line) { lineH(); line.end(); } SR.Hud.show(false);
      SR.fade(1, .02); P.auto = null; P.frozen = true; P.god = true; P.visor = 0; yield .4; put(-250, 24, 30, 1.865); SR.Menu.done([['Out cold, sunk or in pieces', stat.ko], ['Shot out of the wind', stat.junk], ['Times down', stat.down]], { a: .6, h: -.3, d: 4.8 });
    }

    // ================================================================ every step, every frame
    function step(L_, dt) {
      strikes.step(dt); if (where === 'sea' && !G.cine) { var near = M.sat((556 - wall.at(P.cpos)) / 64); if (near > 0) SR.Clouds.hide(near); } if (tube) { if (tubeT < .2) SR.Clouds.hide(1); tubeStep(dt); } towers.forEach(function (t) { t.step(dt); }); fleet.forEach(function (h) { if (h.g.visible) h.move(dt); }); if (boat && boat.move) boat.move(dt); if (hang) { P.pos.set(hang.p.x, sea(hang.p.x, hang.p.z) + hang.up, hang.p.z); P.vel.set(0, 0, 0); }
      if (!P || P.dead || G.cine || L.calm) return;
      // the sky picks on them: ahead of them at sea, and once the masts start to go
      if (where === 'sea' || where === 'eye' && up().length < 3) { if (where !== 'sea' || P.mode === 'fly' || G.time - stat.t0 > 6) call -= dt; if (call <= 0 && (where === 'eye' || wall.at(P.cpos) > 560)) { call = where === 'sea' ? M.rnd(.85, 1.3) : M.rnd(2.2, 3.8) * (1 + .5 * (up().length - 1)); var l = where === 'sea' ? 1.0 : .9; for (var i = 0, n = where === 'sea' ? 2 : 3 - up().length; i < n; i++) strikes.call(P.cpos.x + P.v.x * l + (i ? M.rnd(-50, 50) : M.rnd(-20, 20)), P.cpos.z + P.v.z * l + (i ? M.rnd(-50, 50) : M.rnd(-20, 20)), { t: 1.25, dmg: 20, after: i * .25 }); } }
    }
    var puffT = 0;
    function draw(L_, dt, real, al) {
      al = al == null ? 1 : al; if (wall) wall.draw(dt); if (junk && tube) junk.draw(al, dt); if (cloud && tube) cloud.draw(dt, road.s); if (tube && dt > 0) { puffT += dt * (P.mode === 'fly' ? 15 : 8); while (puffT > 1) { puffT--; billow(M.rnd(70, 130)); } }
      fleet.forEach(function (h) { if (!h.g.visible) return; h.draw(al); h.g.localToWorld(h.halo.pos.set(0, 5.4, .4)); }); if (boat) { boat.draw(al); boat.g.localToWorld(boat.lamp.pos.set(0, 3.55, .9)); boat.lamp.dir.copy(P.cpos).sub(boat.lamp.pos).normalize(); } if (P && P.led) P.led();
      if (where === 'eye' && !G.cine && P && up().length) names();
    }
    L.peek = function () { return { road: road, junk: junk, posts: posts, towers: towers, wall: wall, b: b, guards: guards, stat: stat, where: where, tube: tube, vane: vane, boat: boat, crew: crew, fleet: fleet }; };   // for the test pilots
    L.scenes = { approach: approach, through: through, out: out, masts: masts, rise: rise, fight: fight, fallen: fallen, saved: saved, dawn: dawn }; return L;
  };
})();
