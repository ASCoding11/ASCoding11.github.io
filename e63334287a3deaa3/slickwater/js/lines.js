/*
 * The boards on the city's buses (RP.Lines): the number of the line and where it goes, in amber lamps, by the street the bus is on and its way along it.
 * Three boards on each bus (nose, kerb side, tail; the number alone at the tail), all buses in one draw call. The letters are our own, 5 by 7 lamps.
 *
 *   RP.Lines.of(name, dx, dz, x, z)    ['M15', 'SOUTH FERRY', 'VIA 2 AV'] for a street, a heading and a place
 *   RP.Lines.text(v)                   what a bus shows now
 * A bus keeps its line while the street belongs to it, and takes another only where nobody is looking. Buses that are parked show nothing.
 */
(function () {
  'use strict';
  var T = THREE, X = RP.Lines = {}, W = 168, H = 16, WIDE = 120, ROWS = 64, MAX = 24, FAR = 170, rows = new Map(), data = new Uint8Array(W * H * ROWS), tex = null, mesh = null, aRow = null, tick = 0;
  // five columns a letter, the lowest bit on top
  var F = { A: '7e1111117e', B: '7f49494936', C: '3e41414122', D: '7f4141221c', E: '7f49494941', F: '7f09090901', G: '3e4149497a', H: '7f0808087f', I: '00417f4100', J: '2040413f01', K: '7f08142241', L: '7f40404040', M: '7f020c027f', N: '7f0408107f', O: '3e4141413e', P: '7f09090906', Q: '3e4151215e', R: '7f09192946', S: '4649494931', T: '01017f0101', U: '3f4040403f', V: '1f2040201f', W: '3f4038403f', X: '6314081463', Y: '0708700807', Z: '6151494543',
    0: '3e5149453e', 1: '00427f4000', 2: '4261514946', 3: '2141454b31', 4: '1814127f10', 5: '2745454539', 6: '3c4a494930', 7: '0171090503', 8: '3649494936', 9: '064949291e', '-': '0808080808', '/': '2010080402' };
  function say(row, x0, y0, s, k, right) { for (var i = 0; i < s.length; i++) { var g = F[s[i]]; if (g) for (var c = 0; c < 5; c++) { var b = parseInt(g.substr(c * 2, 2), 16); for (var r = 0; r < 7; r++) if (b >> r & 1) for (var p = 0; p < k; p++) for (var q = 0; q < k; q++) { var x = x0 + (i * 6 + c) * k + p, y = y0 + r * k + q; if (x >= 0 && x < right) data[((row * H + H - 1 - y) * W) + x] = 255; } } } }
  function rowOf(t) {   // (a line's row in the picture, written the first time it is asked for)
    var k = t.join('|'), r = rows.get(k); if (r != null) return r; if (rows.size >= ROWS) return 0; r = rows.size; rows.set(k, r); var n = t[0].length * 12 - 2; if (t[0]) { say(r, 1, 1, t[0], 2, WIDE); say(r, WIDE + Math.floor((W - WIDE - n) / 2), 1, t[0], 2, W); }
    var x = t[0] ? n + 8 : 0, w = WIDE - x, mid = function (s) { return x + Math.max(0, Math.floor((w - s.length * 6 + 1) / 2)); }; if (t[2]) { say(r, mid(t[1]), 0, t[1], 1, WIDE); say(r, mid(t[2]), 9, t[2], 1, WIDE); } else say(r, mid(t[1]), 4, t[1], 1, WIDE); if (tex) tex.needsUpdate = true; return r;
  }
  X.rows = rows;

  // ------------------------------------------------------------------ which line runs where. north, south: along an avenue; east, west: along a street
  var N59 = -1200, N14 = 2440, HOU = 3300, CROSS = {   // the street's number: [line, its east end, its west end]
    8: ['M8', 'EAST VILLAGE', 'W VILLAGE'], 14: ['M14', 'EAST SIDE', 'CHELSEA'], 23: ['M23', 'EAST SIDE', 'CHELSEA'], 34: ['M34', 'EAST SIDE', 'WEST SIDE'], 42: ['M42', 'EAST SIDE', 'WEST SIDE'], 49: ['M50', 'EAST SIDE', 'WEST SIDE'], 50: ['M50', 'EAST SIDE', 'WEST SIDE'], 57: ['M57', 'EAST SIDE', 'WEST SIDE'],
    65: ['M66', 'EAST SIDE', 'WEST SIDE'], 66: ['M66', 'EAST SIDE', 'WEST SIDE'], 67: ['M66', 'EAST SIDE', 'WEST SIDE'], 68: ['M66', 'EAST SIDE', 'WEST SIDE'], 72: ['M72', 'EAST SIDE', 'WEST SIDE'], 79: ['M79', 'EAST SIDE', 'WEST SIDE'], 86: ['M86', 'EAST SIDE', 'WEST SIDE'], 96: ['M96', 'EAST SIDE', 'WEST SIDE'], 106: ['M106', 'EAST SIDE', 'WEST SIDE'], 116: ['M116', 'EAST SIDE', 'WEST SIDE'], 125: ['M125', 'EAST SIDE', 'WEST SIDE'] };
  // an avenue: [southward, northward], each a list of [line, where to]; which of them a bus is, its own number says
  var AV = {
    '5 Av': [[['M1', 'SOHO'], ['M2', 'EAST VILLAGE'], ['M3', 'EAST VILLAGE'], ['M4', 'MIDTOWN'], ['M5', 'MIDTOWN']], [['M1', 'HARLEM']]], 'Madison Av': [[['M1', 'SOHO']], [['M1', 'HARLEM'], ['M2', 'WASH HTS'], ['M3', 'WASH HTS'], ['M4', 'FORT TRYON']]],
    '6 Av': [[['M7', 'UNION SQ']], [['M7', 'HARLEM'], ['M55', 'MIDTOWN']]], '7 Av': [[['M7', 'UNION SQ'], ['M20', 'SOUTH FERRY']], [['M20', 'LINCOLN CTR']]], '7 Av S': [[['M20', 'SOUTH FERRY']], [['M20', 'LINCOLN CTR']]], 'Varick St': [[['M20', 'SOUTH FERRY']], [['M20', 'LINCOLN CTR']]], '8 Av': [[['M20', 'SOUTH FERRY']], [['M20', 'LINCOLN CTR']]], 'Hudson St': [[['M20', 'SOUTH FERRY']], [['M20', 'LINCOLN CTR']]],
    '9 Av': [[['M11', 'W VILLAGE']], [['M11', 'HARLEM']]], '10 Av': [[['M11', 'W VILLAGE']], [['M11', 'HARLEM']]], 'Columbus Av': [[['M11', 'W VILLAGE'], ['M7', 'UNION SQ']], [['M11', 'HARLEM']]], 'Amsterdam Av': [[['M11', 'W VILLAGE']], [['M11', 'HARLEM'], ['M7', 'HARLEM']]], '11 Av': [[['M12', 'W VILLAGE']], [['M12', 'COLUMBUS CIR']]], '12 Av': [[['M12', 'W VILLAGE']], [['M12', 'COLUMBUS CIR']]],
    '1 Av': [[['M15', 'SOUTH FERRY']], [['M15', 'EAST HARLEM']]], '2 Av': [[['M15', 'SOUTH FERRY']], [['M15', 'EAST HARLEM']]], 'Allen St': [[['M15', 'SOUTH FERRY']], [['M15', 'EAST HARLEM']]], 'Water St': [[['M15', 'SOUTH FERRY']], [['M15', 'EAST HARLEM']]], 'South St': [[['M15', 'SOUTH FERRY']], [['M15', 'EAST HARLEM']]],
    'Lexington Av': [[['M101', 'E VILLAGE'], ['M102', 'E VILLAGE'], ['M103', 'CITY HALL']], [['M103', 'E HARLEM']]], '3 Av': [[['M103', 'CITY HALL']], [['M101', 'HARLEM'], ['M102', 'HARLEM'], ['M103', 'E HARLEM']]], '4 Av': [[['M1', 'SOHO']], [['M1', 'HARLEM']]], 'Bowery': [[['M103', 'CITY HALL']], [['M103', 'E HARLEM']]], 'Park Av': [[['M1', 'SOHO']], [['M1', 'HARLEM']]], 'Park Av South': [[['M1', 'SOHO'], ['M2', 'EAST VILLAGE'], ['M3', 'EAST VILLAGE']], [['M1', 'HARLEM'], ['M2', 'WASH HTS'], ['M3', 'WASH HTS']]], 'Lafayette St': [[['M1', 'SOHO']], [['M1', 'HARLEM']]], 'Centre St': [[['M103', 'CITY HALL']], [['M103', 'E HARLEM']]],
    'West End Av': [[['M57', 'MIDTOWN']], [['M57', 'W 72 ST']]], 'Greenwich St': [[['M20', 'SOUTH FERRY']], [['M20', 'LINCOLN CTR']]], 'Essex St': [[['M9', 'BATTERY PK']], [['M9', 'KIPS BAY']]], 'S End Av': [[['M9', 'BATTERY PK']], [['M9', 'KIPS BAY']]], 'N End Av': [[['M22', 'BATTERY PK']], [['M22', 'EAST SIDE']]],
    'York Av': [[['M31', 'MIDTOWN']], [['M31', 'YORKVILLE']]], 'Central Park West': [[['M10', 'COLUMBUS CIR']], [['M10', 'HARLEM']]], 'Riverside Dr': [[['M5', 'MIDTOWN']], [['M5', 'WASH HTS']]], 'Lenox Av': [[['M7', 'UNION SQ'], ['M102', 'E VILLAGE']], [['M7', 'HARLEM'], ['M102', 'HARLEM']]], 'Adam Clayton Powell Jr Blvd': [[['M2', 'EAST VILLAGE']], [['M2', 'WASH HTS']]], 'Frederick Douglass Blvd': [[['M10', 'COLUMBUS CIR']], [['M10', 'HARLEM']]],
    'Av A': [[['M14', 'DELANCEY ST']], [['M14', 'CHELSEA']]], 'Av B': [[['M9', 'BATTERY PK']], [['M9', 'KIPS BAY']]], 'Av C': [[['M9', 'BATTERY PK']], [['M9', 'KIPS BAY']]], 'Av D': [[['M14', 'DELANCEY ST']], [['M14', 'CHELSEA']]], 'East Broadway': [[['M9', 'BATTERY PK']], [['M9', 'KIPS BAY']]], 'Church St': [[['M55', 'SOUTH FERRY']], [['M55', 'MIDTOWN']]], 'Trinity Pl': [[['M55', 'SOUTH FERRY']], [['M55', 'MIDTOWN']]], 'State St': [[['M55', 'SOUTH FERRY']], [['M55', 'MIDTOWN']]], 'Whitehall St': [[['M55', 'SOUTH FERRY']], [['M55', 'MIDTOWN']]], 'Battery Pl': [[['M20', 'SOUTH FERRY']], [['M20', 'LINCOLN CTR']]], 'West Broadway': [[['M55', 'SOUTH FERRY']], [['M55', 'MIDTOWN']]] };
  // streets of the old town that run across: [line, eastward, westward]
  var OLD = { 'W Houston St': ['M21', 'EAST SIDE', 'W VILLAGE'], 'E Houston St': ['M21', 'EAST SIDE', 'W VILLAGE'], 'Madison St': ['M22', 'EAST SIDE', 'BATTERY PK'], 'Chambers St': ['M22', 'EAST SIDE', 'BATTERY PK'], 'Worth St': ['M22', 'EAST SIDE', 'BATTERY PK'], 'Grand St': ['M14', 'EAST SIDE', 'CHELSEA'], 'Delancey St': ['M14', 'EAST SIDE', 'CHELSEA'], 'Canal St': ['M9', 'EAST SIDE', 'BATTERY PK'], 'Central Park South': ['M57', 'EAST SIDE', 'WEST SIDE'], 'Central Park North': ['M4', 'EAST SIDE', 'WEST SIDE'] };
  function via(n) { return 'VIA ' + n.toUpperCase().replace(/^(E|W|EAST|WEST) (?=\d)/, '').replace('CENTRAL PARK WEST', 'CPW').replace('ADAM CLAYTON POWELL JR BLVD', 'POWELL BL').replace('FREDERICK DOUGLASS BLVD', 'F DOUGLASS').replace('LEXINGTON AV', 'LEX AV').replace('AMSTERDAM AV', 'AMST AV'); }
  function fit(t) { var n = Math.floor((WIDE - t[0].length * 12 - 5) / 6); if (t[2].length > n) t[2] = t[2].slice(4); if (t[2].length > n) t[2] = ''; if (t[1].length > n) t[1] = t[1].replace('EAST ', 'E ').replace('SOUTH ', 'S '); return t; }   // (what is too long loses its VIA, or goes)
  X.of = function (name, dx, dz, x, z, n) {
    n = n || 0; var m, r, s = dz > 0 ? 0 : 1, far = RP.Traffic.district(x, z) === 'brooklyn'; if (far) return z < 1500 ? ['Q103', dz < 0 ? 'ASTORIA' : 'HUNTERS PT', ''] : ['B62', dz < 0 ? 'GREENPOINT' : 'DOWNTOWN', ''];
    if (name === 'Broadway') r = z < N59 ? [[['M104', 'TIMES SQ']], [['M104', 'HARLEM']]] : [[z < N14 && n % 2 ? ['M7', 'UNION SQ'] : ['M55', 'SOUTH FERRY']], [['M55', 'MIDTOWN']]]; else r = AV[name];
    if (r) { r = r[s][n % r[s].length]; return fit([r[0], r[1], via(name)]); }
    r = OLD[name] || (m = /^[EW] (\d+) St$/.exec(name)) && CROSS[m[1]]; if (r) return fit([r[0], dx > 0 ? r[1] : r[2], m ? via(name) : 'CROSSTOWN']);
    if (m) { var b = null; for (var k in CROSS) if (!b || Math.abs(k - m[1]) < Math.abs(b - m[1])) b = k; r = CROSS[b]; return [r[0], dx > 0 ? r[1] : r[2], 'DETOUR']; } return null;   // (a side street: the nearest line, led round something)
  };
  var REST = ['', 'NOT IN', 'SERVICE'];
  function pick(v) {   // the board of one bus
    var c = v.traffic, p = c && c.p, e = p && p.e; if (!e || !e.name || p.kind) return v.board || REST; if (v.boardE === e && v.boardD === p.dir) return v.board; v.boardE = e; v.boardD = p.dir;
    var t = X.of(e.name, c.fx, c.fz, c.x, c.z, v.uid), b = v.board; if (!b) return t || REST; if (!t || t.join() === b.join()) return b; var F = RP.R.camera.position, d = Math.hypot(c.x - F.x, c.z - F.z); if (d > 110 || !RP.Traffic.sees(c.x, c.y + 2.6, c.z)) return t; v.boardE = null; return b;
  }
  X.text = function (v) { return (v.board || REST).join(' ').trim(); };

  // ------------------------------------------------------------------ the boards: strips that follow the bodywork (measured from tools/cars, KINDS.bus)
  function shape() {
    var P = [], U = [], N = [], I = [];
    function strip(q, u0, u1, nx, ny, nz, v0, v1) { var o = P.length / 3, n = q.length / 6; for (var i = 0; i < n; i++) for (var j = 0; j < 2; j++) { P.push(q[i * 6 + j * 3], q[i * 6 + j * 3 + 1], q[i * 6 + j * 3 + 2]); N.push(nx, ny, nz); U.push(u0 + (u1 - u0) * i / (n - 1), j ? v1 : v0); } for (i = 0; i < n - 1; i++) { var a = o + i * 2; I.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } }
    [[2.55, 5.424, 2.65, 5.389, 0, 0.5], [2.65, 5.389, 2.75, 5.336, 0.5, 1]].forEach(function (y) { var q = []; for (var i = -4; i <= 4; i++) { var x = i * 0.185, bend = 0.108 * x * x + 0.18 * x * x * x * x; q.push(x, y[0], y[1] - bend, x, y[2], y[3] - bend); } strip(q, 0, WIDE / W, 0, 0.4, 0.92, y[4], y[5]); });
    strip([-1.249, 2.537, 2.60, -1.236, 2.727, 2.60, -1.249, 2.537, 4.00, -1.236, 2.727, 4.00], 0, WIDE / W, -1, 0.05, 0, 0, 1);   // (the kerb side)
    strip([0.34, 2.45, -6.470, 0.34, 2.677, -6.465, -0.34, 2.45, -6.470, -0.34, 2.677, -6.465], WIDE / W, 1, 0, 0, -1, 0, 1);
    var g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
  }
  X.init = function () {
    tex = new T.DataTexture(data, W, H * ROWS, T.RedFormat, T.UnsignedByteType); tex.minFilter = T.LinearMipmapLinearFilter; tex.magFilter = T.LinearFilter; tex.generateMipmaps = true; tex.anisotropy = 4; tex.unpackAlignment = 1; tex.needsUpdate = true;
    var m = new T.MeshBasicMaterial({ color: 0xffffff, side: T.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }); m.name = 'bus boards'; m.customProgramCacheKey = function () { return 'gb-lines'; };
    m.onBeforeCompile = function (s) {
      s.uniforms.uT = { value: tex }; s.uniforms.uOn = X.on; s.vertexShader = 'attribute float aRow; varying vec2 vB; flat varying float vR;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vB = uv; vR = aRow; { vec3 o = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz; transformed += normal * clamp(0.006 + (distance(o, cameraPosition) - 14.0) * 0.0016, 0.006, 0.045); }');
      s.fragmentShader = 'uniform sampler2D uT; uniform float uOn; varying vec2 vB; flat varying float vR;\n' + s.fragmentShader.replace('#include <color_fragment>', [
        'vec2 g = vec2(vB.x * ' + W + '.0, clamp(vB.y, 0.0, 0.9999) * ' + H + '.0), sz = vec2(' + W + '.0, ' + H * ROWS + '.0), at = vec2(g.x, clamp(g.y, 0.5, ' + (H - 0.5) + ') + vR * ' + H + '.0); vec2 fw = fwidth(g); float w = max(fw.x, fw.y);',
        'float near = texelFetch(uT, ivec2(clamp(floor(at.x), 0.0, ' + (W - 1) + '.0), floor(at.y)), 0).r, r = length(fract(g) - 0.5), dot1 = 1.0 - smoothstep(0.40 - w * 0.5, 0.40 + w * 0.5 + 0.02, r);',
        'float lod = clamp(log2(max(w, 1e-4)), 0.0, 2.5), far = textureLod(uT, at / sz, lod).r * 0.56, a = mix(near * dot1, far, smoothstep(0.35, 0.8, w)), off = (1.0 - near) * dot1 * (1.0 - smoothstep(0.2, 0.5, w));',
        'diffuseColor.rgb = vec3(0.006, 0.006, 0.007) + vec3(0.012, 0.010, 0.008) * off + vec3(1.0, 0.36, 0.035) * a * uOn;'].join('\n'));
    };
    var g = shape(); aRow = new T.InstancedBufferAttribute(new Float32Array(MAX), 1); aRow.setUsage(T.DynamicDrawUsage); g.setAttribute('aRow', aRow); mesh = X.mesh = new T.InstancedMesh(g, m, MAX); mesh.frustumCulled = false; mesh.count = 0; mesh.instanceMatrix.setUsage(T.DynamicDrawUsage); RP.R.scene.add(mesh); rowOf(REST);
  };
  X.on = { value: 3 };
  X.frame = function () {
    if (!mesh) return; var L = RP.Vehicles.list, C = RP.R.camera.position, n = 0, i, v; tick++; X.on.value = 1.6 + 2.2 * (1 - (RP.night || 0));
    for (i = 0; i < L.length && n < MAX; i++) { v = L[i]; if (v.type !== 'bus' || v.dead) continue; if (!v.board || (tick + v.uid) % 30 === 0) v.board = pick(v); if (!v.h || v.h.lvl > 3.5 || Math.hypot(v.pos.x - C.x, v.pos.z - C.z) > FAR) continue; mesh.setMatrixAt(n, v.h.m); aRow.array[n++] = rowOf(v.board); }
    mesh.count = n; mesh.visible = n > 0; if (n) { mesh.instanceMatrix.needsUpdate = true; aRow.needsUpdate = true; }
  };
  RP.sys.add('lines', { order: 41.2, init: X.init, frame: X.frame });
})();
