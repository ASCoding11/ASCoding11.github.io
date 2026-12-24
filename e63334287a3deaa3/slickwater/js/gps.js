/*
 * The way there (RP.Gps): where you are (street, district), the route to the mark that RP.Marks.route names, what comes next on it, and
 * the marks in the street itself, so that eyes stay on the road and not on the small map.
 *
 *   RP.Gps.way      null, or { P: [x, z ...] the line, S: [metres along it], L, turns: [{ s, dir: 'left' | 'right' | 'uturn' | 'exitright' | 'exitleft', name, x, z }], mark }
 *   RP.Gps.at       metres along it that you have come · RP.Gps.left metres still to go · RP.Gps.next the next turn { ..., d: metres to it } or null
 *   RP.Gps.goal     { x, y, z, mark } of the goal, or null · RP.Gps.path the rest of the line as a Path2D in metres (js/hud.js, js/map.js draw it)
 *   RP.Gps.street, .district   'Broadway', 'SoHo' (English; empty where there is none). RP.Gps.zone(x, z) the district of any place
 *   events: 'street' (name), 'district' (name), 'arrived' (mark)
 *
 * In the street: chevrons on the road before and through every turn when you drive (Settings: turns, all the way, off), and at the goal a dial
 * of light on the ground with a soft column over it. Two draw calls, 500 triangles.
 * A person on foot may walk against the traffic and through a park, but not along a highway (route's last argument).
 */
(function () {
  'use strict';
  var T = THREE, M = RP.M, G = RP.G, K = RP.Marks, S = RP.Gps = { way: null, at: 0, left: 0, next: null, goal: null, path: null, street: '', district: '' };

  // ------------------------------------------------------------------ districts: [name, x0, x1, z0, z1], the first that fits
  var Z = [
    ['Central Park', -262, 583, -5290, -1150], ['Roosevelt Island', 2215, 2640, -3560, -150], ['Upper West Side', -1800, -262, -5400, -1150], ['East Harlem', 583, 2500, -5400, -4080], ['Upper East Side', 583, 2300, -4080, -1150],
    ['Hudson Yards', -1500, -690, 880, 1330], ["Hell's Kitchen", -1800, -250, -1150, 880], ['Theater District', -250, 310, -760, 350], ['Midtown East', 960, 2000, -1150, 350], ['Midtown', -250, 960, -1150, 350],
    ['Garment District', -250, 310, 350, 1120], ['Murray Hill', 860, 2100, 350, 1080], ['Midtown South', 310, 860, 350, 1400], ['Meatpacking District', -900, -400, 2330, 2780], ['Chelsea', -1500, 310, 880, 2480], ['Kips Bay', 1080, 2300, 1080, 1800], ['Flatiron District', 310, 850, 1400, 2200], ['Gramercy', 850, 2300, 1080, 2480], ['Union Square', 310, 850, 2200, 2480],
    ['West Village', -1300, 130, 2480, 3560], ['Greenwich Village', 130, 1010, 2480, 3560], ['Alphabet City', 1900, 2950, 2480, 3600], ['East Village', 1010, 1900, 2480, 3560],
    ['Hudson Square', -900, 270, 3560, 4250], ['SoHo', 270, 1020, 3560, 4330], ['Nolita', 1020, 1360, 3560, 4080], ['Little Italy', 1020, 1380, 4080, 4440], ['Chinatown', 860, 1640, 4330, 4930], ['Tribeca', -700, 860, 4250, 5180], ['Civic Center', 700, 1420, 4900, 5330], ['Two Bridges', 1420, 2500, 4900, 5350], ['Lower East Side', 1360, 2980, 3560, 4900],
    ['The Battery', 100, 1300, 6440, 7000], ['Battery Park City', -500, 330, 5150, 6440], ['Seaport', 1180, 1800, 5330, 6000], ['Financial District', 330, 1700, 5150, 6700],
    ['Dumbo', 2250, 3050, 5180, 5760], ['Vinegar Hill', 3050, 3420, 5100, 5700], ['Navy Yard', 3420, 4900, 4450, 5750], ['Brooklyn Heights', 1900, 2830, 5760, 7200], ['Downtown Brooklyn', 2830, 4900, 5750, 7200], ['Williamsburg', 3050, 4900, 2560, 4450], ['Greenpoint', 2900, 4900, 860, 2560], ['Long Island City', 2280, 4900, -5400, 860]
  ];
  S.zones = Z;
  S.zone = function (x, z) { for (var i = 0; i < Z.length; i++) { var q = Z[i]; if (x >= q[1] && x < q[2] && z >= q[3] && z < q[4]) return q[0]; } return ''; };

  // ------------------------------------------------------------------ the goal
  function goal() {
    var o = K.route && K.all[K.route], a = o && K.where(o); if (a) return { x: a.x, y: a.y || 0, z: a.z, r: o.r || a.r, mark: o, st: o.in ? 0 : a.y || 0 };   // (st: how high the street to it is; upstairs in a house is still the street below)
    a = G.objPos; return a ? { x: a.x, y: a.y, z: a.z, mark: null } : null;
  }

  // ------------------------------------------------------------------ the route
  S.find = function (x0, z0, x1, z1, foot, y0, y1) {
    var a = RP.Roads.route(x0, z0, x1, z1, y0, y1, foot), i; if (!a || a.P.length < 4) return null;
    var P = a.P, s = [0]; for (i = 2; i < P.length; i += 2) s.push(s[s.length - 1] + Math.hypot(P[i] - P[i - 2], P[i + 1] - P[i - 1])); return { P: P, S: s, L: s[s.length - 1], turns: turns(a, P, s), to: { x: x1, z: z1 }, foot: !!foot };
  };
  function yawAt(q, end) { var e = q[0], d = q[1], l = Math.min(9, e.L / 2), s = end === (d > 0) ? e.L - l : l, a = RP.Roads.at(e, s, 0, _a); return d > 0 ? a.yaw : a.yaw + Math.PI; }
  var _a = { x: 0, y: 0, z: 0, yaw: 0 };
  // the street itself bends here and nothing goes on straighter: following it is no turn
  function bend(p, q, w) {
    if (!p[0].name || p[0].name !== q[0].name || !clean(p[0].name) || Math.abs(w) > 1.75) return false; var y = yawAt(p, true);
    return !RP.Roads.next(p[0], p[1]).some(function (o) { return !o.back && o.e !== q[0] && Math.abs(M.wrap(yawAt([o.e, o.dir], false) - y)) < Math.abs(w) + 0.25; });
  }
  // off a highway by a ramp: hardly a bend, but whoever misses it is on the wrong road. 1 the ramp is on the right, -1 on the left, 0 it is no exit
  function exit(p, q) {
    var a = p[0], b = q[0]; if (a.kind !== 'highway' && a.kind !== 'deck' || a.deck && a.deck.ramp) return 0; if (b.kind !== 'ramp' && !(b.deck && b.deck.ramp)) return 0;
    var o = RP.Roads.next(a, p[1]).filter(function (o) { return !o.back && o.e !== b && o.e.kind !== 'ramp' && !(o.e.deck && o.e.deck.ramp); })[0]; if (!o) return 0;
    var l = Math.min(60, b.L, o.e.L), m = q[1] > 0 ? l : b.L - l, n = o.dir > 0 ? l : o.e.L - l, u = RP.Roads.at(b, m, 0, {}), v = RP.Roads.at(o.e, n, 0, {}), y = v.yaw + (o.dir > 0 ? 0 : Math.PI), side = (u.x - v.x) * -Math.cos(y) + (u.z - v.z) * Math.sin(y); return side < 0 ? -1 : 1;
  }
  // its number, as on the signs ('exit9' or 'exit2nb' of a deck), or the words of a ramp that has none (tools/city/fdrramps.py); else nothing
  var WORDS = { bbfdr: 'To the Brooklyn Bridge', fdrbb: 'To the FDR Drive' };
  function number(e) { var id = e.deck && e.deck.id || '', m = /^exit(\d+)([a-z]?)(nb|sb|eb|wb)?$/i.exec(id); return WORDS[id] ? RP.t(WORDS[id]) : m ? RP.t('Exit {n}', { n: m[1] + m[2].toUpperCase() }) : ''; }
  // a crossing drawn with a kink or two: 20 m on, the line runs as it did 20 m before
  function straight(P, Sm, at) {
    var n = Sm.length - 1, i = at, j = at, y; while (i > 0 && Sm[at] - Sm[i] < 20) i--; while (j < n && Sm[j] - Sm[at] < 20) j++; if (!i || Sm[j] - Sm[at] < 20) return false; if (j === n) j--;
    y = Math.atan2(P[i * 2] - P[i * 2 - 2], P[i * 2 + 1] - P[i * 2 - 1]); return Math.abs(M.wrap(Math.atan2(P[j * 2 + 2] - P[j * 2], P[j * 2 + 3] - P[j * 2 + 1]) - y)) < 0.3 && Math.abs(M.wrap(Math.atan2(P[j * 2] - P[i * 2], P[j * 2 + 1] - P[i * 2 + 1]) - y)) < 0.45;
  }
  function turns(a, P, Sm) {
    var out = [], E = a.E, i, j, from = 0;
    for (i = 1; i < E.length; i++) {
      var w = M.wrap(yawAt(E[i], false) - yawAt(E[i - 1], true)), n = RP.Roads.N[E[i - 1][1] > 0 ? E[i - 1][0].b : E[i - 1][0].a], b = 1e9, at = from, off = Math.abs(w) < 0.95 ? exit(E[i - 1], E[i]) : 0; if (!off && (Math.abs(w) < 0.62 || bend(E[i - 1], E[i], w))) continue;
      for (j = from; j < Sm.length; j++) { var d = Math.hypot(P[j * 2] - n.x, P[j * 2 + 1] - n.z); if (d < b) { b = d; at = j; } else if (d > b + 200) break; } from = at;
      var nm = '', k, ramp = function (e) { return e.kind === 'ramp' || e.deck && e.deck.ramp; }; for (k = i; k < Math.min(i + (off ? 9 : 3), E.length) && !nm; k++) if (!off || !ramp(E[k][0])) nm = S.nice(clean(E[k][0].name));
      if (off) { k = number(E[i][0]); out.push({ s: Sm[at], dir: off > 0 ? 'exitright' : 'exitleft', name: k && nm && !WORDS[(E[i][0].deck || {}).id] ? k + ', ' + nm : k || nm, x: n.x, z: n.z }); continue; } var last = out[out.length - 1], dir = w > 0 ? 'left' : 'right';
      if (last && nm && /^exit/.test(last.dir) && last.name.slice(-nm.length) === nm && Math.abs(w) < 1.3 && straight(P, Sm, at)) continue;   // (the foot of the ramp: the sign has said this street already)
      if (last && Sm[at] - last.s < 22 && last.dir === dir) { last.dir = 'uturn'; last.name = nm; continue; }                       // (two lefts across a median are a turn back)
      out.push({ s: Sm[at], dir: Math.abs(w) > 2.6 ? 'uturn' : dir, name: nm, x: n.x, z: n.z });
    }
    return out;
  }
  function clean(n) { return !n || n === 'Alley' || n === 'Unnamed St' || n === 'Connector' || /Entrance|Exit| Rp | Ramp/.test(n) ? '' : n; }
  S.clean = clean;
  // 'W 45 St' is how the signs in the street have it; on the screen it reads 'W 45th St', '6th Ave'
  var said = {}; function th(n) { var a = n % 100, b = n % 10; return n + (a > 10 && a < 14 ? 'th' : b === 1 ? 'st' : b === 2 ? 'nd' : b === 3 ? 'rd' : 'th'); }
  S.nice = function (n) { return said[n] || (said[n] = !n ? '' : /^Ed Koch|^Queensboro/.test(n) ? 'Queensboro Bridge' : n.replace(/\b(\d+)(?= (St|Av|Pl|Dr)\b)/, function (a) { return th(+a); }).replace(/\bAv\b/, 'Ave').replace('Mac Dougal', 'MacDougal')); };
  S.corner = function (x, z) { return (RP.Roads.corner(x, z) || '').split(' & ').map(S.nice).join(' & '); };

  var askT = 0, offT = 0, idx = 0, drawn = -1, forId = null, wasCar = false;
  // where you are on the line: only a little way on from where you were, so that a loop doesn't jump
  function follow(w, x, z) {
    var b = 1e9, bi = idx, bt = 0, P = w.P, n = w.S.length - 1, i;
    for (i = Math.max(0, idx - 3); i < Math.min(n, idx + 26); i++) { var ax = P[i * 2], az = P[i * 2 + 1], dx = P[i * 2 + 2] - ax, dz = P[i * 2 + 3] - az, l = dx * dx + dz * dz || 1e-6, t = M.clamp(((x - ax) * dx + (z - az) * dz) / l, 0, 1), d = Math.hypot(ax + dx * t - x, az + dz * t - z) + (i < idx ? 1 : 0); if (d < b) { b = d; bi = i; bt = t; } }
    idx = bi; S.at = w.S[bi] + (w.S[bi + 1] - w.S[bi]) * bt; return b;
  }
  S.point = function (s, out) { var w = S.way, a = 0, b = w.S.length - 2; s = M.clamp(s, 0, w.L); while (a < b) { var m = (a + b + 1) >> 1; if (w.S[m] <= s) a = m; else b = m - 1; } var P = w.P, l = w.S[a + 1] - w.S[a] || 1e-6, t = (s - w.S[a]) / l; out.x = P[a * 2] + (P[a * 2 + 2] - P[a * 2]) * t; out.z = P[a * 2 + 1] + (P[a * 2 + 3] - P[a * 2 + 1]) * t; out.yaw = Math.atan2(P[a * 2 + 2] - P[a * 2], P[a * 2 + 3] - P[a * 2 + 1]); return out; };
  function line(g) {
    var w = S.way, i, p; if (!w) { S.path = null; return; } if (drawn === idx && S.path) return; drawn = idx; p = S.path = new Path2D(); p.moveTo(w.P[idx * 2], w.P[idx * 2 + 1]); for (i = idx + 1; i < w.S.length; i++) p.lineTo(w.P[i * 2], w.P[i * 2 + 1]);
    var n = w.P.length, d = Math.hypot(w.P[n - 2] - g.x, w.P[n - 1] - g.z); if (d < 260) p.lineTo(g.x, g.z);
  }
  function drop() { S.way = null; S.path = null; S.next = null; idx = 0; drawn = -1; }
  S.again = function () { askT = 0; drop(); if (G.player) watch(0); };   // (at once, also while the game stands still behind the map)

  function watch(dt) {
    var p = G.player, at = p.vehicle ? p.vehicle.pos : p.pos, g = S.goal = goal(), car = !!p.vehicle; askT -= dt;
    if (!g) { if (S.way) drop(); S.left = 0; forId = null; return; }
    var far = Math.hypot(g.x - at.x, g.z - at.z), id = g.mark ? g.mark.id : 'obj', w = S.way;
    if (forId !== id) { forId = id; askT = 0; drop(); w = null; }
    if (far < (car ? 24 : 34) || car && (p.vehicle.ty.water || p.vehicle.ty.air)) { drop(); S.left = far; return; }
    var off = w ? follow(w, at.x, at.z) : 0; offT = w && off > (car ? 26 : 45) ? offT + dt : 0;
    var moved = w && Math.hypot(w.to.x - g.x, w.to.z - g.z) > 14;
    if (askT <= 0 && (!w || moved || offT > 0.5 || (car !== wasCar && w.foot === car))) { askT = moved ? 1.6 : 2.2; offT = 0; idx = 0; drawn = -1; S.way = w = S.find(at.x, at.z, g.x, g.z, !car, at.y, g.st == null ? g.y : g.st); if (w) follow(w, at.x, at.z); }
    // on a lot or a yard with the goal in sight: the road is the long way round, and "turn back" would be wrong; the mark itself shows the way
    if (w && car && far < 110 && follow(w, at.x, at.z) > 14) { drop(); w = null; }
    wasCar = car; if (!w) { S.left = far; S.next = null; return; }
    S.left = Math.max(far * 0.98, w.L - S.at + Math.hypot(w.P[w.P.length - 2] - g.x, w.P[w.P.length - 1] - g.z)); S.next = null;
    for (var i = 0; i < w.turns.length; i++) if (w.turns[i].s > S.at - 7) { S.next = w.turns[i]; S.next.d = Math.max(0, S.next.s - S.at); break; }
    line(g);
  }

  // ------------------------------------------------------------------ in the street
  var chev = null, spot = null, N = 26, STEP = 5.5, _q = { x: 0, z: 0, yaw: 0 };
  function build() {
    var g = new T.InstancedBufferGeometry(), a = 0.95, b = 1.35, c = 1.75;   // one chevron, its tip towards +z; drawn out along the road, because you see it from low behind
    g.setAttribute('position', new T.Float32BufferAttribute([-a, 0, -c, 0, 0, 0, 0, 0, b, -a, 0, -c + b, a, 0, -c, a, 0, -c + b], 3)); g.setIndex([0, 1, 2, 0, 2, 3, 4, 2, 1, 4, 5, 2]); g.instanceCount = 0;
    var at = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4), f = new T.InstancedBufferAttribute(new Float32Array(N * 2), 2); at.setUsage(T.DynamicDrawUsage); f.setUsage(T.DynamicDrawUsage); g.setAttribute('at', at); g.setAttribute('fd', f);
    var u = { uC: { value: RP.col('#ff9a3c') }, uT: { value: 0 }, uK: { value: 1 } }, end = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}';
    chev = new T.Mesh(g, new T.ShaderMaterial({ name: 'gbWay', uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4,
      vertexShader: 'attribute vec4 at; attribute vec2 fd; varying vec2 vF; void main(){ float s = sin(at.w), c = cos(at.w); vec3 p = position; p = vec3(p.x*c + p.z*s, 0.0, p.z*c - p.x*s) + at.xyz; vF = fd; gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0); }',
      fragmentShader: 'uniform vec3 uC; uniform float uT, uK; varying vec2 vF; void main(){ float w = 0.62 + 0.38*pow(0.5 + 0.5*sin(vF.y*0.42 - uT*5.0), 2.0); gl_FragColor = vec4(uC*uK*(0.9 + w*0.5), vF.x*w*0.92);' + end })); chev.frustumCulled = false; chev.renderOrder = 6; chev.visible = false; RP.R.scene.add(chev);
    // the goal: a dial on the ground (its ticks turn slowly) and a column of light that thins out upwards
    var pg = new T.PlaneGeometry(2, 2); pg.rotateX(-Math.PI / 2); var cg = new T.CylinderGeometry(1, 1, 1, 40, 1, true); cg.translate(0, 0.5, 0); spot = new T.Group();
    var ring = new T.Mesh(pg, new T.ShaderMaterial({ name: 'gbDial', uniforms: u, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, vertexShader: 'varying vec2 v; void main(){ v = position.xz*1.0; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'uniform vec3 uC; uniform float uT, uK; varying vec2 v; void main(){ float r = length(v), a = (atan(v.y, v.x) + uT*0.12)/6.28318*40.0, k = abs(fract(a) - 0.5), five = step(mod(floor(a), 5.0), 0.5), aa = fwidth(a), e = fwidth(r); float t = smoothstep(0.11 + aa, 0.11, k)*smoothstep(0.985, 0.985 - e, r)*smoothstep(mix(0.86, 0.78, five) - e, mix(0.86, 0.78, five), r); float line = smoothstep(e*1.5, 0.0, abs(r - 0.70) - 0.008); float o = max(t, line*0.8) + 0.13*smoothstep(1.0, 0.2, r)*step(r, 0.985); if (o < 0.01) discard; gl_FragColor = vec4(uC*uK*1.25, o*0.95);' + end }));
    var col = new T.Mesh(cg, new T.ShaderMaterial({ name: 'gbColumn', uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, vertexShader: 'varying float h; void main(){ h = position.y; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }', fragmentShader: 'uniform vec3 uC; uniform float uK; varying float h; void main(){ gl_FragColor = vec4(uC*uK, pow(1.0 - h, 2.2)*0.26);' + end }));
    ring.renderOrder = 5; col.renderOrder = 7; ring.frustumCulled = col.frustumCulled = false; spot.add(ring, col); spot.ring = ring; spot.col = col; spot.visible = false; spot.u = u; RP.R.scene.add(spot);
  }
  function deck(x, y, z) { var h = RP.Roads.deck(x, z, y + 2.5); var up = h == null && RP.Overpass ? RP.Overpass.top(x, z) : 0; return h != null ? h + 0.05 : up > 0.02 && y > up - 2.5 ? up + 0.17 : RP.City.floor(x, z) > 0.1 ? 0.17 : 0.03; }
  function street(dt) {
    var p = G.player, w = S.way, g = S.goal, u = spot.u, mode = RP.settings.wayMarks || 'turns', n = 0, i; u.uT.value += dt; u.uK.value = 1 + RP.night * 0.5;
    if (w && p.vehicle && !p.vehicle.ty.water && !p.vehicle.ty.air && mode !== 'off') {
      var A = chev.geometry.attributes.at, F = chev.geometry.attributes.fd, y0 = p.vehicle.pos.y, first = Math.ceil((S.at + 5) / STEP) * STEP;
      for (i = 0; i < 40 && n < N; i++) {
        var s = first + i * STEP, d = s - S.at, f = M.clamp((d - 4) / 7, 0, 1) * M.clamp((118 - d) / 30, 0, 1); if (s > w.L || d > 118) break;
        if (mode === 'turns') { var near = 0; for (var j = 0; j < w.turns.length; j++) { var q = s - w.turns[j].s; near = Math.max(near, q < 0 ? M.clamp((q + 62) / 16, 0, 1) : M.clamp((34 - q) / 12, 0, 1)); } f *= near; }
        if (f < 0.02) continue; S.point(s, _q); for (var x = 0; x < w.turns.length; x++) { var t = w.turns[x], e = s - t.s; if (t.dir.charAt(0) === 'e' && e > -100 && e < 60) { e = M.clamp((e + 100) / 45, 0, 1) * (t.dir === 'exitright' ? 3.3 : -3.3); _q.x -= Math.cos(_q.yaw) * e; _q.z += Math.sin(_q.yaw) * e; } }   // (an exit leaves from the outer lane)
        A.setXYZW(n, _q.x, deck(_q.x, y0, _q.z), _q.z, _q.yaw); F.setXY(n, f, s); n++;
      }
      A.needsUpdate = F.needsUpdate = true;
    }
    chev.geometry.instanceCount = n; chev.visible = n > 0;
    var on = false; if (g && mode !== 'off' && !(g.mark && g.mark.icon === 'crew')) {
      var gx = g.x, gz = g.z, gd = Math.hypot(gx - p.pos.x, gz - p.pos.z); if (gd < 230) { on = true; var r = M.clamp(g.r ? g.r * 0.62 : 1.6, 1.3, 5), y = g.y > 1.5 ? g.y + 0.04 : deck(gx, p.pos.y, gz); spot.position.set(gx, y, gz); spot.ring.scale.set(r, 1, r); spot.col.scale.set(r * 0.72, M.clamp(gd * 0.13, 1.8, 16), r * 0.72); spot.col.visible = gd > r; }
    }
    spot.visible = on;
  }

  // ------------------------------------------------------------------ where you are
  var hereT = 0;
  function where(dt) {
    if ((hereT -= dt) > 0) return; hereT = 0.4; var p = G.player.pos, a = S.nice(clean(RP.Roads.name(p.x, p.z, p.y) || RP.Roads.name(p.x, p.z))), b = S.zone(p.x, p.z), wet = RP.City.kind(p.x, p.z) === 255; if (wet && !RP.Roads.deck(p.x, p.z, p.y + 1)) a = '';
    if (a !== S.street) { S.street = a; RP.emit('street', a); } if (b !== S.district) { S.district = b; RP.emit('district', b); }
  }
  RP.sys.add('gps', { order: 89, init: build, start: function () { drop(); forId = null; hereT = askT = 0; }, clear: function () { drop(); S.goal = null; S.street = S.district = ''; if (chev) chev.visible = spot.visible = false; },
    frame: function (dt, sdt, on) { if (!on) { chev.visible = spot.visible = false; return; } if (!sdt) return; where(dt); watch(sdt); street(sdt); } });
})();
