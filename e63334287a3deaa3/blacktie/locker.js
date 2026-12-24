/*
 * Agent 00X's Locker (RP.Locker): what the looks are and how they are drawn. Who may see it, what is owned, earning,
 * buying and the screen are ../lockerkit.js; the priced looks' names, rarities and prices are
 * ../shop/catalog/blacktie.js. To open the shop: `live: true` in that file (see lockerkit.js).
 *
 * LOOKS ONLY. Nothing here is read by movement, noise, sight, shooting, driving or the guards: how visible the agent is
 * comes from where they stand and how they move, never from the colour of the suit, and a finish, a pair of sunglasses
 * or a paint leaves the weapon's, body's and car's numbers alone. The game is single-player.
 *
 *   suits     the agent's own body with its cloth recoloured in the shader. The body is one skinned mesh on one picture,
 *             so jacket, trousers, lapels, shirt, tie and shoes are told apart by where they are on that picture (REGIONS)
 *             and by the mesh's own `_mat` mask (chars.js). No draw call is added, except the bow tie on the dinner suits:
 *             the long tie is left out (the shirt front is whole underneath) and a small bow tie hangs from the neck.
 *             IF THE AGENT'S BODY IS EVER REBUILT (tools/chars), measure REGIONS again: tests/locker-check.js looks.
 *   finishes  every gun the agent holds: its metal and its furniture in other materials (engraving is drawn in the
 *             gun's own space, so it stays put). The guards' guns are never touched.
 *   shades    a pair of sunglasses made here, on the agent's own eyes.
 *   paints    the Brezza Spiders waiting for the agent (not the traffic's).
 *
 * The game calls (each a one-line `if (RP.Locker)`): person(actor) when the agent is made, gun(id, model) when a weapon
 * is taken in hand, start() when a mission's cars are placed, finished(won, mission, host) at the end of one.
 */
(function () {
  'use strict';
  if (!window.BackRoomLockerKit || !window.RP) return;
  var T = THREE, col = RP.col, KIT = null;
  function merge(l) { return RP.B.mergeGeos(l.map(function (g) { return g.index ? g : g.setIndex(Array.from({ length: g.attributes.position.count }, function (_, i) { return i; })); })); }

  // ------------------------------------------------------------------ suits
  // jacket, trousers (the jacket's unless given), lapel, tie, shirt, shoe; bow: a bow tie in that colour;
  // pat: 1 pinstripe, 2 windowpane, 3 tweed, 4 points of light, 5 woven scrolls, in `pc`; sheen: a velvet edge; lap: how
  // glossy the lapels are; metal: how much like gold thread the pattern is
  var SUITS = {
    1: { jacket: '#58677b', tie: '#8f2f38', shirt: '#eef2f7' },
    2: { jacket: '#cbb78f', trousers: '#d9cba9', tie: '#4d8299', shirt: '#ffffff', shoe: '#6b4024' },
    3: { jacket: '#142244', tie: '#8c1f2d', shirt: '#e4ecfb', pat: 1, pc: '#aebfe6' },
    4: { jacket: '#6e5638', trousers: '#4b3f30', tie: '#5c2a22', shirt: '#efe4c8', pat: 3, pc: '#c2a26a', shoe: '#5a3219' },
    5: { jacket: '#7e868f', tie: '#1f2f52', shirt: '#ffffff', pat: 2, pc: '#e6ecf2' },
    6: { jacket: '#1a2352', trousers: '#101118', lapel: '#0b0b10', tie: '#0b0b10', shirt: '#f4f4f8', sheen: '#5a78d8', lap: 0.7 },
    7: { jacket: '#ece0c4', trousers: '#101116', lapel: '#f6eedb', bow: '#0d0d10', shirt: '#ffffff', lap: 0.5 },
    8: { jacket: '#0d6144', trousers: '#0b3a2a', lapel: '#062218', bow: '#062218', shirt: '#ffffff', sheen: '#2fae7c', lap: 0.8 },
    9: { jacket: '#111838', trousers: '#0d1128', lapel: '#05060d', bow: '#05060d', shirt: '#f2f5ff', pat: 4, pc: '#dfe9ff', lap: 0.9, sheen: '#3b4fa8' },
    10: { jacket: '#c08a22', trousers: '#15110c', lapel: '#15110c', bow: '#15110c', shirt: '#fffaf0', pat: 5, pc: '#ffe08a', lap: 0.9, metal: 1 },
    // earned
    61: { jacket: '#aeb6bf', trousers: '#969faa', lapel: '#c9d0d7', tie: '#e9edf1', shirt: '#59626d', pat: 1, pc: '#dfe5eb', shoe: '#6d747c' },
    62: { jacket: '#16171b', trousers: '#121317', lapel: '#7a1420', tie: '#a01c2a', shirt: '#1e1f24', pat: 5, pc: '#4a1018', lap: 0.9, sheen: '#7a1420' },
    63: { jacket: '#59613a', trousers: '#4a5132', tie: '#e9cf3f', shirt: '#fbf8ea', shoe: '#4a3018' },
    64: { jacket: '#87402a', trousers: '#e9e4d8', lapel: '#763622', tie: '#20304a', shirt: '#fdfaf2', shoe: '#3a2416' }
  };
  // where the parts are on the agent's picture, as boxes [u0, v0, u1, v1] (v down); see the header
  var REGIONS = { tie: [0.236, 0.858, 0.41, 1], trousersL: [-0.1, -0.1, 0.192, 0.443], trousersR: [0.47, -0.1, 0.67, 0.443], lapelL: [0.228, 0.175, 0.2585, 0.492], lapelR: [0.4085, 0.175, 0.439, 0.492] };
  function box(n) { var b = REGIONS[n]; return 'inBox(vMapUv, vec4(' + b.map(function (x) { return x.toFixed(4); }).join(',') + '))'; }
  var scroll = null;
  // one tile of curling engraving, drawn once: suits, finishes
  function scrollTex() {
    if (scroll) return scroll;
    var c = document.createElement('canvas'), n = 256; c.width = c.height = n; var g = c.getContext('2d'); g.fillStyle = '#000'; g.fillRect(0, 0, n, n); g.strokeStyle = '#fff'; g.fillStyle = '#fff'; g.lineCap = 'round';
    function curl(x, y, r, a, s) {
      for (var ox = -n; ox <= n; ox += n) for (var oy = -n; oy <= n; oy += n) {
        g.beginPath(); for (var i = 0; i <= 40; i++) { var t = i / 40, an = a + s * t * 7.6, rr = r * (1 - t * 0.86), px = x + ox + Math.cos(an) * rr, py = y + oy + Math.sin(an) * rr; if (i) g.lineTo(px, py); else g.moveTo(px, py); } g.lineWidth = r * 0.17; g.stroke();
        for (i = 1; i < 5; i++) { var b = a + s * i * 0.95; g.beginPath(); g.ellipse(x + ox + Math.cos(b) * r * 1.16, y + oy + Math.sin(b) * r * 1.16, r * 0.24, r * 0.085, b + s * 0.7, 0, 6.3); g.fill(); }
      }
    }
    curl(64, 64, 46, 0.4, 1); curl(192, 64, 46, 2.7, -1); curl(64, 192, 46, 3.5, -1); curl(192, 192, 46, 5.9, 1); curl(128, 128, 22, 1.6, 1); curl(0, 0, 22, 4.7, 1); curl(128, 0, 20, 0, -1); curl(0, 128, 20, 3, 1);
    scroll = new T.CanvasTexture(c); scroll.wrapS = scroll.wrapT = T.RepeatWrapping; scroll.anisotropy = 4; return scroll;
  }
  var SUITED = new Map();                     // source material -> { suit number: material }
  function suitMat(src, no) {
    var by = SUITED.get(src); if (!by) SUITED.set(src, by = {}); if (by[no]) return by[no];
    var d = SUITS[no], j = col(d.jacket), m = src.clone(), base = src.onBeforeCompile; m.userData = { tint: src.userData.tint };
    var U = { ljJ: j, ljT: col(d.trousers || d.jacket), ljL: d.lapel ? col(d.lapel) : j.clone().multiplyScalar(0.9), ljTie: col(d.tie || d.bow), ljS: col(d.shirt), ljP: col(d.pc || d.jacket), ljShoe: d.shoe ? col(d.shoe) : new T.Color(0, 0, 0), ljSheen: d.sheen ? col(d.sheen) : new T.Color(0, 0, 0), ljK: new T.Vector4(d.pat || 0, d.lap || 0, d.metal || 0, d.bow ? 1 : 0) };
    m.onBeforeCompile = function (sh) {
      base.call(src, sh);
      Object.keys(U).forEach(function (k) { sh.uniforms[k] = { value: U[k] }; }); sh.uniforms.ljTex = { value: scrollTex() };
      sh.vertexShader = 'varying vec3 ljO;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ljO = position;');   // (before the bones: the rest pose)
      sh.fragmentShader = [
        'uniform vec3 ljJ, ljT, ljL, ljTie, ljS, ljP, ljShoe, ljSheen; uniform vec4 ljK; uniform sampler2D ljTex; varying vec3 ljO; float ljLap = 0.0, ljPat = 0.0, ljCloth = 0.0;',
        'float inBox(vec2 p, vec4 b) { return step(b.x, p.x) * step(b.y, p.y) * step(p.x, b.z) * step(p.y, b.w); }',
        // a line every `every` metres, `w` to each side; when that is under a pixel it fades by as much as it is widened, so
        // from far off it reads as a slightly paler cloth and never as fat stripes
        'float ljLine(float x, float every, float w) { float f = fwidth(x), d = abs(fract(x / every + 0.5) - 0.5) * every; return (1.0 - smoothstep(w, w + max(f, 1e-5), d)) * min(1.0, 1.3 * w / max(f, 1e-5)) * (1.0 - smoothstep(every * 0.25, every * 0.6, f)); }',
        'float ljHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }', ''].join('\n') + sh.fragmentShader
        .replace('#include <color_fragment>', [
          '{ float l = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11)), light = smoothstep(0.05, 0.12, l), cloth = clamp(vMat.w, 0.0, 1.0) * (1.0 - vMat.z); ',
          '  float foot = 1.0 - step(0.115, ljO.y), tie = ' + box('tie') + ' * step(0.9, ljO.y), trou = max(' + box('trousersL') + ', ' + box('trousersR') + '), lap = max(' + box('lapelL') + ', ' + box('lapelR') + ');',
          '  float shoe = foot * (1.0 - trou) * (1.0 - smoothstep(0.02, 0.2, vMat.x)); cloth *= 1.0 - shoe; shoe *= step(0.001, ljShoe.r);',
          '  if (tie * cloth * ljK.w > 0.5) discard;',
          '  vec2 q = vMapUv * vec2(2.9, 1.75); float pt = 0.0, fold = clamp(l / 0.0142, 0.3, 2.4);',
          '  if (ljK.x == 1.0) pt = ljLine(q.x, 0.021, 0.0008) * 0.7;',
          '  else if (ljK.x == 2.0) pt = max(ljLine(q.x, 0.062, 0.0013), ljLine(q.y, 0.075, 0.0013)) * 0.75;',
          '  else if (ljK.x == 3.0) { float f = fwidth(q.x), hb = abs(fract(q.y / 0.012 + abs(fract(q.x / 0.036) - 0.5) * 2.4) - 0.5) * 2.0; pt = smoothstep(0.35, 0.65, hb) * 0.45 * (1.0 - smoothstep(0.003, 0.009, f)) + 0.12 * ljHash(floor(q * 330.0)); }',
          '  else if (ljK.x == 4.0) { vec2 c = floor(q / 0.026), o = fract(q / 0.026) - 0.5; float h = ljHash(c), r = 0.035 + 0.05 * h, f = fwidth(q.x) / 0.026; o += (vec2(ljHash(c + 3.1), ljHash(c + 7.7)) - 0.5) * 0.6; pt = step(0.55, h) * (1.0 - smoothstep(r, r + 0.03 + f, length(o))) * min(1.0, 3.0 * r / max(f, 1e-5)); }',
          '  else if (ljK.x == 5.0) pt = texture2D(ljTex, q * 5.2).r;',
          '  vec3 suit = mix(ljJ, ljT, trou); suit = mix(suit, ljL, lap); pt *= (1.0 - lap) * (1.0 - tie) * (1.0 - trou * step(4.0, ljK.x));',
          '  suit = mix(suit * mix(1.0, fold, 0.72), ljP * mix(1.0, fold, 0.4), pt); suit = mix(suit, ljTie * mix(1.0, fold, 0.6), tie);',
          '  vec3 made = mix(suit, diffuseColor.rgb * ljS * 1.15, light);',
          '  diffuseColor.rgb = mix(diffuseColor.rgb, made, cloth);',
          '  diffuseColor.rgb = mix(diffuseColor.rgb, ljShoe * clamp(l / 0.008, 0.35, 2.2), shoe);',
          '  ljCloth = cloth * (1.0 - light); ljLap = (lap + tie) * ljCloth * ljK.y; ljPat = pt * ljCloth; }',
          '#include <color_fragment>'].join('\n'))
        .replace('#include <lights_physical_fragment>', 'roughnessFactor = mix(roughnessFactor, 0.34, ljLap); roughnessFactor = mix(roughnessFactor, 0.3, ljPat * ljK.z); metalnessFactor = mix(metalnessFactor, 0.75, ljPat * ljK.z);\n#include <lights_physical_fragment>')
        .replace('#include <lights_fragment_end>', '{ float e = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); reflectedLight.indirectDiffuse += ljSheen * e * e * 0.28 * ljCloth * (1.0 - ljLap); if (ljK.x == 4.0) reflectedLight.indirectDiffuse += ljP * ljPat * 0.35; }\n#include <lights_fragment_end>');
    };
    m.customProgramCacheKey = function () { return 'rp-person-suit'; };
    return (by[no] = m);
  }
  var bowGeo = null, bowMats = {};
  // the bow tie: two pinched wings and a knot, where the long tie's own knot was (its highest points on the body)
  function bowTie(body) {
    if (bowGeo) return bowGeo;
    var P = body.geometry.attributes.position, V = body.geometry.attributes.uv, b = REGIONS.tie, top = -9, z = 0, n = 0, i;
    for (i = 0; i < P.count; i++) if (V.getX(i) > b[0] && V.getX(i) < b[2] && V.getY(i) > b[1]) top = Math.max(top, P.getY(i));
    for (i = 0; i < P.count; i++) if (V.getX(i) > b[0] && V.getX(i) < b[2] && V.getY(i) > b[1] && P.getY(i) > top - 0.05 && P.getY(i) < top - 0.012) { z = Math.max(z, P.getZ(i)); n++; }
    var L = [];
    [1, -1].forEach(function (s) {
      var g = new T.SphereGeometry(1, 16, 10), p = g.attributes.position;
      for (i = 0; i < p.count; i++) { var x = p.getX(i) * 0.5 + 0.5, h = 0.0085 + 0.0165 * Math.pow(x, 0.75), f = Math.sin(p.getY(i) * 7) * 0.0012 * (1 - x); p.setXYZ(i, s * (0.004 + x * 0.052), p.getY(i) * h, p.getZ(i) * (0.0075 - 0.002 * x) + f - x * x * 0.012); }
      if (s < 0) { var ix = g.index.array; for (i = 0; i < ix.length; i += 3) { var t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }
      g.computeVertexNormals(); L.push(g);
    });
    L.push(new T.SphereGeometry(1, 12, 8).scale(0.0105, 0.0115, 0.0105));
    bowGeo = merge(L); bowGeo.translate(0, top - 0.021, z + 0.004); return bowGeo;
  }
  // hang a mesh made in the body's rest-pose space on a bone
  function hang(a, bone, geo, mat) {
    var sk = a.meshes[0].skeleton, i = sk.bones.indexOf(a.bones[bone]), m = new T.Mesh(geo, mat); if (i < 0) return null;
    m.matrixAutoUpdate = false; m.matrix.copy(sk.boneInverses[i]); a.bones[bone].add(m); m.userData.lods = [1, 1, 0]; a.meshes.push(m); return m;
  }
  function unhang(a, m) { if (!m) return null; m.removeFromParent(); var i = a.meshes.indexOf(m); if (i >= 0) a.meshes.splice(i, 1); return null; }
  function dressSuit(a, no) {
    var d = SUITS[no] || null;
    a._ljBow = unhang(a, a._ljBow);
    a.meshes.forEach(function (o) { if (!o.isSkinnedMesh || o.name === 'Hair') return; if (!o.userData.own) o.userData.own = o.material; o.material = d ? suitMat(o.userData.own, no) : o.userData.own; });
    if (d && d.bow) a._ljBow = hang(a, 'spine_03', bowTie(a.meshes[0]), bowMats[d.bow] || (bowMats[d.bow] = new T.MeshStandardMaterial({ color: col(d.bow), roughness: 0.35 })));
  }

  // ------------------------------------------------------------------ sunglasses
  // shape: how the rim runs round a lens, [half width, half height] and a power (2 an ellipse, 4 nearly a box); drop: how
  // far the outer bottom corner sags (aviators); rim: its thickness
  var SHAPES = { way: { w: 0.027, h: 0.0205, p: 3.4, drop: 0.001, top: 0.0016, rim: 0.0032, gap: 1 }, avi: { w: 0.0285, h: 0.0235, p: 2.5, drop: 0.0045, top: 0, rim: 0.0011, gap: 1 }, round: { w: 0.0225, h: 0.0225, p: 2, drop: 0, top: 0, rim: 0.0012, gap: 1 } };
  var GLASS = {
    1: { shape: 'way', frame: ['#121214', 0.28, 0.1], lens: ['#08090b', '#0d0e11'] },
    2: { shape: 'way', frame: ['#6a3d1a', 0.25, 0.05], shell: '#1f0f06', lens: ['#2a1a10', '#5a3a20'] },
    3: { shape: 'avi', frame: ['#d3d8de', 0.2, 1], lens: ['#1a1d21', '#59626c'] },
    4: { shape: 'round', frame: ['#c9a24a', 0.25, 1], lens: ['#16261c', '#3c5a48'] },
    5: { shape: 'avi', frame: ['#dfe5ec', 0.18, 1], lens: ['#0f63d8', '#7fe0ff'], mirror: 1 },
    6: { shape: 'way', frame: ['#16171b', 0.3, 0.2], lens: ['#c81f8e', '#ffb02e'], mirror: 1 },
    7: { shape: 'way', frame: ['#f2b632', 0.2, 1], thick: 1.35, lens: ['#120a06', '#7a4a1c'], mirror: 0.4 },
    61: { shape: 'avi', frame: ['#1b1c20', 0.35, 0.8], lens: ['#e07a08', '#ffd25a'], mirror: 0.5 },
    62: { shape: 'round', frame: ['#f4f6f8', 0.25, 0.1], thick: 2.4, lens: ['#b9c4cf', '#f2f7fb'], mirror: 0.8 },
    63: { shape: 'round', frame: ['#c01f2b', 0.22, 0.05], thick: 2.2, lens: ['#1c2a33', '#6f8b96'] }
  };
  var glassGeo = {}, glassMat = {}, HEAD = 0;
  function rimPts(S, sx, grow) {
    var out = [];
    for (var i = 0; i < 40; i++) {
      var a = i / 40 * Math.PI * 2, c = Math.cos(a), s = Math.sin(a), q = Math.pow(Math.pow(Math.abs(c), S.p) + Math.pow(Math.abs(s), S.p), -1 / S.p), x = c * q * (S.w + grow), y = s * q * (S.h + grow);
      if (s < 0) y -= S.drop * (0.5 + c * 0.5) - (S.drop ? 0.002 * (0.5 - c * 0.5) : 0); else y += S.top * c;
      out.push([sx * x, y, -5.2 * (x + 0.012) * (x + 0.012) * (x > -0.012 ? 1 : 0)]);      // (x grows outward: the lens curves back round the temple)
    }
    return out;
  }
  function glasses(a, no) {
    var d = GLASS[no], e = a.model.userData.eyes, key = d.shape + (d.thick || 1); if (!e) return null;
    if (!glassGeo[key]) {
      var S = SHAPES[d.shape], hw = Math.abs(e[0]) + 0.0015, r = S.rim * (d.thick || 1), fr = [], ln = [];
      [1, -1].forEach(function (s) {
        var pts = rimPts(S, s, 0).map(function (p) { return new T.Vector3(p[0] + s * hw, p[1], p[2]); });
        fr.push(new T.TubeGeometry(new T.CatmullRomCurve3(pts, true), 60, r, 7, true));
        var g = new T.BufferGeometry(), P = [], C = [], c = new T.Vector3(); pts.forEach(function (p) { c.add(p); }); c.multiplyScalar(1 / pts.length); c.z += 0.0022;
        for (var i = 0; i < pts.length; i++) { var u = pts[i], v = pts[(i + 1) % pts.length], mU = u.clone().lerp(c, 0.45), mV = v.clone().lerp(c, 0.45); mU.z += 0.0011; mV.z += 0.0011;
          (s > 0 ? [u, v, mU, v, mV, mU, mU, mV, c] : [v, u, mU, v, mU, mV, mV, mU, c]).forEach(function (p) { P.push(p.x, p.y, p.z); C.push(0, (p.y + S.h) / (2 * S.h)); }); }
        g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(C, 2));
        g = T.BufferGeometryUtils && T.BufferGeometryUtils.mergeVertices ? T.BufferGeometryUtils.mergeVertices(g) : g; g.computeVertexNormals(); ln.push(g);
        // the arm: from the hinge back over the ear, then down behind it
        var hx = hw + S.w + r, hz = -5.2 * (S.w + 0.012) * (S.w + 0.012), hy = S.h * 0.45;
        fr.push(new T.TubeGeometry(new T.CatmullRomCurve3([[hx - 0.002, hy, hz], [hx + 0.0045, hy, hz - 0.008], [hx + 0.0055, hy, hz - 0.05], [hx + 0.004, hy - 0.002, hz - 0.082], [hx + 0.001, hy - 0.02, hz - 0.1]].map(function (p) { return new T.Vector3(s * p[0], p[1], p[2]); })), 18, Math.max(0.0014, r * 0.62), 6, false));
      });
      var ix = hw - S.w + r * 0.5;
      fr.push(new T.TubeGeometry(new T.CatmullRomCurve3([[-ix, S.h * 0.3, 0], [0, S.h * 0.3 + 0.0035, 0.0015], [ix, S.h * 0.3, 0]].map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })), 10, Math.max(0.0014, r * 0.85), 6, false));
      if (d.shape === 'avi') fr.push(new T.TubeGeometry(new T.CatmullRomCurve3([[-ix - 0.012, S.h * 0.93, -0.0005], [0, S.h * 0.98, 0.0012], [ix + 0.012, S.h * 0.93, -0.0005]].map(function (p) { return new T.Vector3(p[0], p[1], p[2]); })), 10, 0.0012, 6, false));
      glassGeo[key] = [fr, ln].map(function (l) { var g = merge(l); g.translate(0, e[1] - 0.001, e[2] + 0.0215); return g; });
    }
    if (!glassMat[no]) {
      var f = new T.MeshStandardMaterial({ color: col(d.frame[0]), roughness: d.frame[1], metalness: d.frame[2] });
      if (d.shell) { var A = col(d.shell); f.onBeforeCompile = function (sh) { sh.uniforms.ljA = { value: A };
        sh.vertexShader = 'varying vec3 ljO;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ljO = position;');
        sh.fragmentShader = 'uniform vec3 ljA; varying vec3 ljO;\n' + sh.fragmentShader.replace('#include <color_fragment>', '{ vec3 q = ljO * 210.0; float n = sin(q.x + 1.7 * sin(q.y * 1.3 + q.z)) * sin(q.y * 1.1 + 1.3 * sin(q.z * 0.9 + q.x * 0.7)) + 0.5 * sin(q.z * 2.1 + q.x); diffuseColor.rgb = mix(diffuseColor.rgb, ljA, smoothstep(-0.05, 0.35, n)); }\n#include <color_fragment>'); }; f.customProgramCacheKey = function () { return 'rp-shell'; }; }
      var cv = document.createElement('canvas'); cv.width = 4; cv.height = 64; var g2 = cv.getContext('2d'), gr = g2.createLinearGradient(0, 0, 0, 64); gr.addColorStop(0, d.lens[0]); gr.addColorStop(1, d.lens[1]); g2.fillStyle = gr; g2.fillRect(0, 0, 4, 64);
      var tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; var k = d.mirror || 0;
      glassMat[no] = [f, new T.MeshStandardMaterial({ map: tx, roughness: 0.08 + 0.06 * k, metalness: 0.75 * k, emissive: new T.Color(k * 0.3, k * 0.3, k * 0.3), emissiveMap: tx, side: T.DoubleSide })];
    }
    var g3 = [], sk = a.meshes[0].skeleton, inv = sk.boneInverses[sk.bones.indexOf(a.bones.Head)], q = new T.Quaternion().setFromRotationMatrix(inv);
    // (the eyes are measured from the head bone, in the body's own axes: only the bone's rest turn has to be undone)
    for (var i = 0; i < 2; i++) { var m = new T.Mesh(glassGeo[key][i], glassMat[no][i]); m.quaternion.copy(q); m.userData.lods = i ? [1, 1, 1] : [1, 1, 0]; a.bones.Head.add(m); a.meshes.push(m); g3.push(m); }
    return g3;
  }
  function dressShades(a, no) { (a._ljGl || []).forEach(function (m) { unhang(a, m); }); a._ljGl = GLASS[no] ? glasses(a, no) : null; }

  // ------------------------------------------------------------------ gun finishes
  // metal and wood (the furniture): [colour, roughness, metalness]; cut: the engraving's colour, on the metal; grain, pearl: how
  // the furniture is drawn; flip: a colour that shows toward the edges
  var FIN = {
    1: { metal: ['#c3c8cd', 0.34, 0.95], brush: 1 },
    2: { metal: ['#24457f', 0.4, 0.55], wood: ['#132340', 0.6, 0.1] },
    3: { metal: ['#24272b', 0.5, 0.85], wood: ['#5f3b22', 0.38, 0], grain: '#24110a' },
    4: { metal: ['#c9cdd2', 0.3, 0.95], cut: '#25282c', wood: ['#1a1b1e', 0.5, 0.1] },
    5: { metal: ['#30343a', 0.22, 0.95], wood: ['#efe7dc', 0.16, 0.1], pearl: 1 },
    6: { metal: ['#24366e', 0.1, 1], wood: ['#0b0f1e', 0.22, 0.5], flip: '#a8d4ff' },
    7: { metal: ['#f0b02e', 0.22, 1], cut: '#4a2604', wood: ['#f3e8d0', 0.25, 0], pearl: 0.4, flip: '#fff0b8' },
    61: { metal: ['#8a5a30', 0.45, 0.9], wood: ['#3a3d2c', 0.75, 0], brush: 0.6 },
    62: { metal: ['#0e0f12', 0.42, 0.6], cut: '#c9d3de', wood: ['#0b0c0e', 0.7, 0.1] },
    63: { metal: ['#3d7466', 0.72, 0.3], brush: 1.8, wood: ['#4a2c1a', 0.6, 0] }
  };
  var finMat = {}, METAL = /^gun-#(24272b|3a3d41)$/, WOOD = /^gun-(#1b1c1e|#6e6049|#3b4334|wood|#2d2017)$/;
  function finishMat(no, part) {
    var k = no + part; if (finMat[k]) return finMat[k];
    var d = FIN[no], c = d[part]; if (!c) return (finMat[k] = null);
    var m = new T.MeshStandardMaterial({ color: col(c[0]), roughness: c[1], metalness: c[2], vertexColors: true }), metal = part === 'metal';
    var K = new T.Vector4(metal && d.cut ? 1 : 0, metal ? d.brush || 0 : 0, !metal && d.grain ? 1 : 0, !metal ? d.pearl || 0 : 0), A = col(metal ? d.cut || '#000000' : d.grain || '#000000'), F = metal && d.flip ? col(d.flip) : new T.Color(0, 0, 0);
    m.onBeforeCompile = function (sh) {
      sh.uniforms.ljK = { value: K }; sh.uniforms.ljA = { value: A }; sh.uniforms.ljF = { value: F }; sh.uniforms.ljTex = { value: scrollTex() };
      sh.vertexShader = 'varying vec3 ljO, ljN;\n' + sh.vertexShader.replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb = min(vColor.rgb, vec3(1.3));').replace('#include <begin_vertex>', '#include <begin_vertex>\n ljO = position; ljN = normal;');   // (vents and bores stay dark, edges a little paler)
      sh.fragmentShader = 'uniform vec4 ljK; uniform vec3 ljA, ljF; uniform sampler2D ljTex; varying vec3 ljO, ljN; float ljCut = 0.0;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', [
          '{ vec2 q = abs(ljN.x) > 0.5 ? ljO.zy : ljO.zx;',
          '  if (ljK.x > 0.0) { ljCut = texture2D(ljTex, q * 17.0).r; diffuseColor.rgb = mix(diffuseColor.rgb, ljA, ljCut * 0.92); }',
          '  if (ljK.y > 0.0) diffuseColor.rgb *= 1.0 - ljK.y * 0.22 * fract(sin(floor(q.y * 2600.0) * 78.233) * 43758.5453) * (1.0 - smoothstep(0.0002, 0.0008, fwidth(q.y)));',
          '  if (ljK.z > 0.0) { float w = q.y * 620.0 + 2.2 * sin(q.x * 13.0) + 1.1 * sin(q.x * 31.0 + q.y * 90.0), f = sin(q.y * 170.0 + 1.7 * sin(q.x * 9.0)); diffuseColor.rgb = mix(diffuseColor.rgb, ljA, clamp((0.5 + 0.5 * sin(w)) * 0.34 + 0.08 * sin(w * 2.7) + 0.16 * f, 0.0, 1.0)); }',
          '  if (ljK.w > 0.0) { float w = sin(q.x * 160.0 + 3.0 * sin(q.y * 110.0)) + sin(q.y * 190.0 + 2.0 * sin(q.x * 70.0)); vec3 e = 0.5 + 0.5 * cos(6.283 * (w * 0.22 + dot(normalize(vViewPosition), normalize(vNormal)) * 0.9 + vec3(0.0, 0.33, 0.67))); diffuseColor.rgb *= mix(vec3(1.0), 0.72 + 0.42 * e, ljK.w); } }',
          '#include <color_fragment>'].join('\n'))
        .replace('#include <lights_physical_fragment>', 'roughnessFactor = mix(roughnessFactor, 0.6, ljCut); metalnessFactor *= 1.0 - 0.6 * ljCut; diffuseColor.rgb = mix(diffuseColor.rgb, ljF, step(0.0001, ljF.r) * (1.0 - ljCut) * pow(1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0), 1.6));\n#include <lights_physical_fragment>');
    };
    m.customProgramCacheKey = function () { return 'rp-finish3'; }; m.name = 'finish'; return (finMat[k] = m);
  }
  function dressGun(id, g, no) {
    var D = RP.Weapons.DEFS[id]; if (!g || !D || D.melee || D.cat === 'throw' || !FIN[no]) return g;
    g.traverse(function (o) { if (!o.isMesh) return; var part = METAL.test(o.material.name) ? 'metal' : WOOD.test(o.material.name) ? 'wood' : null, m = part && finishMat(no, part); if (m) o.material = m; });
    return g;
  }

  // ------------------------------------------------------------------ the Spider's paints
  // paint [colour, roughness, metalness], b: the second colour, seat: the leather; how: 1 two-tone (b above the crease, a bright
  // line between), 2 two stripes nose to tail, 3 stripes and a round number plate on the doors, 4 checks low on the sides; flip;
  // coat: how much clear lacquer (0.01: matt; not 0, the paint's shader needs some)
  var CARS = {
    1: { paint: ['#eadcb6', 0.45, 0.05], seat: '#7a4022' },
    2: { paint: ['#1f5589', 0.42, 0.15], seat: '#e2d8c2' },
    3: { paint: ['#0f4a2b', 0.4, 0.15], b: '#efe3c4', how: 2, seat: '#a8713c' },
    4: { paint: ['#17305f', 0.35, 0.2], b: '#f0e8d6', how: 1, seat: '#a02a2a' },
    5: { paint: ['#cdd5de', 0.24, 0.85], b: '#c8d6ff', how: 2, flip: '#26348c', stripe: '#1b2450', seat: '#1d2550' },
    6: { paint: ['#e6a21e', 0.2, 0.9], b: '#fff4dc', how: 1, flip: '#fff0b0', seat: '#f1e6cf' },
    61: { paint: ['#f3f1ea', 0.4, 0.05], b: '#c8202a', how: 3, seat: '#c8202a' },
    62: { paint: ['#8c0f18', 0.35, 0.15], b: '#ffffff', how: 4, seat: '#17181b' },
    63: { paint: ['#4b4f52', 0.95, 0], seat: '#1d1e20', coat: 0.01 },
    64: { paint: ['#ef7f6b', 0.4, 0.05], seat: '#f4efe4' }
  };
  var carMat = {}, farGeo = {};
  function paintMat(no) {
    if (carMat[no]) return carMat[no]; var d = CARS[no];
    var m = new T.MeshPhysicalMaterial({ color: col(d.paint[0]), roughness: d.paint[1], metalness: d.paint[2], clearcoat: d.coat == null ? 0.7 : d.coat, clearcoatRoughness: 0.12, envMapIntensity: 0.75, vertexColors: true });
    var B = col(d.stripe || d.b || '#000000'), F = d.flip ? col(d.flip) : new T.Color(0, 0, 0), how = d.how || 0;
    m.onBeforeCompile = function (sh) {
      sh.uniforms.ljB = { value: B }; sh.uniforms.ljF = { value: F }; sh.uniforms.ljHow = { value: how }; RP.Cars.paintwork(sh);   // (the gaps between panels, dust low down)
      sh.vertexShader = 'varying vec3 ljO, ljN;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n ljO = position; ljN = normal;');
      sh.fragmentShader = 'uniform vec3 ljB, ljF; uniform float ljHow; varying vec3 ljO, ljN; float ljLine2 = 0.0, ljTwo = 0.0;\nfloat ljE(float d, float w) { float f = fwidth(d); return 1.0 - smoothstep(w, w + max(f, 0.001), d); }\n' + sh.fragmentShader
        .replace('#include <color_fragment>', [
          '{ float s = 0.0, up = smoothstep(0.35, 0.55, abs(ljN.y));',
          '  if (ljHow == 1.0) { float y = ljO.y - 0.565; s = 1.0 - ljE(y, 0.0); ljLine2 = ljE(abs(y), 0.011); }',
          '  else if (ljHow == 2.0 || ljHow == 3.0) s = ljE(abs(abs(ljO.x) - 0.17), 0.085);',
          '  if (ljHow == 3.0) { float side = step(0.6, abs(ljN.x)), r = length(vec2(ljO.z + 0.12, ljO.y - 0.47)); s = max(s, side * ljE(abs(r - 0.185), 0.014)); s = max(s, side * ljE(max(abs(ljO.z + 0.12 + 0.0), abs(ljO.y - 0.47) - 0.1), 0.022)); }',
          '  else if (ljHow == 4.0) { float side = step(0.45, abs(ljN.x)), band = ljE(abs(ljO.y - 0.42), 0.105) * side; vec2 c = floor(vec2(ljO.z, ljO.y - 0.315) / 0.105); vec3 k = mod(c.x + c.y, 2.0) < 0.5 ? vec3(0.012) : ljB; diffuseColor.rgb = mix(diffuseColor.rgb, k, band); }',
          '  ljTwo = s; diffuseColor.rgb = mix(diffuseColor.rgb, ljB, s); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.75, 0.77, 0.8), ljLine2);',
          '  float e = 1.0 - clamp(dot(normalize(vNormal), normalize(vViewPosition)) * (gl_FrontFacing ? 1.0 : -1.0), 0.0, 1.0); diffuseColor.rgb = mix(diffuseColor.rgb, ljF, step(0.0001, ljF.b) * (1.0 - s) * pow(e, 1.5) * 0.85); }',
          '#include <color_fragment>'].join('\n'))
        .replace('#include <lights_physical_fragment>', 'metalnessFactor = mix(metalnessFactor, 0.05, ljTwo); metalnessFactor = mix(metalnessFactor, 0.95, ljLine2);\n#include <lights_physical_fragment>');
    };
    m.customProgramCacheKey = function () { return 'rp-carpaint'; }; m.name = 'spider-paint';
    return (carMat[no] = { paint: m, seat: new T.MeshStandardMaterial({ color: col(d.seat), roughness: 0.6 }) });
  }
  function dressCar(g, no) {
    if (!CARS[no]) return g; var S = RP.Cars.mats().seat, M = paintMat(no), was = null;
    g.children.forEach(function (o) { if (!o.isMesh) return; if (o.material.name === 'car-paint') { was = o.material.color.clone(); o.material = M.paint; } else if (o.material === S) o.material = M.seat; });
    // the far car is one mesh coloured by corner: the old paint's corners take the new colour
    var far = g.userData.far; if (was && far) { RP.Cars.size(far, 0);
      var key = no + was.getHexString(); if (!farGeo[key]) { var q = farGeo[key] = far.geometry.clone(), C = q.attributes.color, P = q.attributes.position, a = M.paint.color, b = CARS[no].how === 1 ? col(CARS[no].b) : a; for (var i = 0; i < C.count; i++) if (Math.abs(C.getX(i) - was.r) + Math.abs(C.getY(i) - was.g) + Math.abs(C.getZ(i) - was.b) < 0.004) { var c = P.getY(i) > 0.565 ? b : a; C.setXYZ(i, c.r, c.g, c.b); } }
      far.geometry = farGeo[key];
    }
    return g;
  }

  // ------------------------------------------------------------------ the preview
  var ST = null;
  var stage = {
    thumbYaw: 0.45, sway: { finish: 0.75, shades: 1.0 },
    setup: function (r) {
      r.outputColorSpace = T.SRGBColorSpace; r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 0.95;
      var s = new T.Scene(), h = new T.HemisphereLight(0xffffff, 0x5a6070, 0.55), k = new T.DirectionalLight(0xfff1dc, 1.35), f = new T.DirectionalLight(0xbcd2ff, 0.7); k.position.set(2, 3.2, 3.4); f.position.set(-3, 2, -2.5); s.add(h, k, f);
      // a soft studio to reflect: a pale room with three bright panels
      var e = new T.Scene(), bm = function (c, i) { return new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide }); }; e.add(new T.Mesh(new T.BoxGeometry(20, 12, 20), bm('#4a5468', 0.45)));
      [[-6, 3, 5, 5, 3], [7, 4, 1, 3, 6], [0, 5.5, -3, 9, 3]].forEach(function (p, i) { var m = new T.Mesh(new T.PlaneGeometry(p[3], p[4]), bm('#ffffff', 3.2)); m.position.set(p[0], p[1], p[2]); m.lookAt(0, 1, 0); e.add(m); });
      var pm = new T.PMREMGenerator(r); ST = { s: s, env: pm.fromScene(e, 0.03), cam: new T.PerspectiveCamera(26, 1, 0.05, 60), g: new T.Group() }; pm.dispose(); s.environment = ST.env.texture; s.add(ST.g);
    },
    show: function (k, slot) {
      ST.g.clear(); ST.obj = null;
      if (slot === 'suit' || slot === 'shades') {
        if (!ST.a) { ST.a = RP.Chars.spawn('agent'); ST.a.root.position.set(0, 400, 0); for (var i = 0; i < 4; i++) ST.a.update(0.02); ST.a.root.position.y = 0; ST.a.root.updateMatrixWorld(true); }
        dressSuit(ST.a, k.suit); dressShades(ST.a, k.shades); ST.obj = ST.a.root;
      } else if (slot === 'finish') {
        ST.obj = new T.Group(); var a = dressGun('corsa', RP.Weapons.model('corsa'), k.finish), b = dressGun('breaker', RP.Weapons.model('breaker'), k.finish);
        a.scale.setScalar(2.1); a.position.set(0, 0.2, -0.13); b.scale.setScalar(0.72); b.position.set(0, -0.12, -0.08); [a, b].forEach(function (g) { if (RP.GunModels.setFar) RP.GunModels.setFar(g, 0); ST.obj.add(g); });
      } else ST.obj = dressCar(RP.Vehicles.model('spider', '#8f1d22'), k.car || 0);
      ST.g.add(ST.obj);
    },
    draw: function (r, slot, yaw, aspect, small) {
      var c = ST.cam, o = ST.obj; if (!o) return; ST.g.rotation.y = slot === 'finish' ? yaw + 1.0 : slot === 'car' ? yaw + 0.25 : yaw; c.aspect = aspect; c.fov = 26;
      var wide = Math.max(1, 1 / aspect);
      if (slot === 'suit') { var d = small ? 2.7 : Math.max(4.35, 1.75 * wide * 2.2); c.position.set(0, small ? 1.32 : 0.98, d); c.lookAt(0, small ? 1.24 : 0.92, 0); }
      else if (slot === 'shades') { c.position.set(0, 1.7, 0.95 * Math.min(1.35, wide)); c.lookAt(0, 1.665, 0); }
      else if (slot === 'finish') { c.position.set(0, 0.12, (small ? 1.45 : 1.75) * wide); c.lookAt(0, 0.04, 0); }
      else { var q = 9.2 * Math.max(1, 1.12 / aspect); c.position.set(0, 2.3 * q / 9.2, q); c.lookAt(0, 0.48, 0); }
      c.updateProjectionMatrix(); r.render(ST.s, c);
    },
    free: function () { if (ST) { ST.env.dispose(); ST.g.clear(); if (ST.a) ST.a.dispose(); ST = null; } }
  };

  // ------------------------------------------------------------------ earning, from what the game already counts
  var gold = function (id) { var b = (RP.save.done[id] || {}).best; return b > 0 && RP.Jobs.medal(RP.missions.list[id], b) === 'Gold'; };
  var EARNED = [
    { slot: 'suit', no: 61, name: 'Ghost Grey', rarity: 'epic', desc: 'Pale grey pinstripe, a slate shirt and a white tie. For agents nobody saw.', how: 'Finish Lemon Light from the start without being seen once, with no checkpoint restart.', at: function () { return KIT.counter('ghost'); } },
    { slot: 'suit', no: 62, name: 'Bureau Black', rarity: 'legendary', desc: 'Black on black, with crimson silk lapels and a crimson thread in the cloth.', how: 'Finish Lemon Light, Saint\'s Square and Coast Road on Hard.', of: 3, at: function () { return KIT.counter('hard:villa') + KIT.counter('hard:piazza') + KIT.counter('hard:chase'); } },
    { slot: 'finish', no: 61, name: 'Field Bronze', rarity: 'uncommon', desc: 'Warm brushed bronze with olive grips.', how: 'Defeat 100 guards.', of: 100, at: function () { return KIT.counter('guards'); } },
    { slot: 'finish', no: 62, name: 'Quiet Work', rarity: 'rare', desc: 'Dull black, cut with fine silver scrolls.', how: 'Take down 25 guards from behind.', of: 25, at: function () { return KIT.counter('takedowns'); } },
    { slot: 'shades', no: 61, name: 'Marksman Amber', rarity: 'rare', desc: 'Black wire aviators with bright amber lenses.', how: 'Finish Saint’s Square from the start with 50% accuracy or better, with no checkpoint restart.', at: function () { return KIT.counter('aim'); } },
    { slot: 'shades', no: 62, name: 'Clean Hands', rarity: 'epic', desc: 'Thick white round frames with frosted mirror lenses.', how: 'Finish Lemon Light from the start without defeating a single guard, with no checkpoint restart.', at: function () { return KIT.counter('clean'); } },
    { slot: 'car', no: 61, name: 'Coast Road Rally', rarity: 'rare', desc: 'White with red stripes nose to tail, and a number 1 on each door.', how: 'Finish Coast Road three times.', of: 3, at: function () { return KIT.counter('chase'); } },
    { slot: 'car', no: 62, name: 'Chequered Flag', rarity: 'epic', desc: 'Deep red with black and white checks along both sides.', how: 'Clear every Halcyon guard out of Amalfi in Free Roam.', at: function () { return KIT.counter('cleared'); } },
    // for the extra goals (js/goals.js) and the jobs' medals
    { slot: 'suit', no: 63, name: 'Lemon Grove', rarity: 'epic', desc: 'Olive green, a cream shirt and a lemon yellow tie.', how: 'Earn all three extra goals of Lemon Light.', of: 3, at: function () { return RP.Goals.count('villa'); } },
    { slot: 'suit', no: 64, name: 'Terracotta', rarity: 'epic', desc: 'A jacket the colour of roof tiles, pale trousers and a navy tie.', how: 'Win gold in Harbour Sprint, The High Road and Launch Circuit.', of: 3, at: function () { return ['job-sprint', 'job-high', 'job-launch'].filter(gold).length; } },
    { slot: 'finish', no: 63, name: 'Verdigris', rarity: 'rare', desc: 'Old green copper with dark brown grips.', how: 'Earn all three extra goals of Saint’s Square.', of: 3, at: function () { return RP.Goals.count('piazza'); } },
    { slot: 'shades', no: 63, name: 'Harbour Red', rarity: 'rare', desc: 'Thick round frames in bright red, with smoky lenses.', how: 'Earn both extra goals of Free Roam.', of: 2, at: function () { return RP.Goals.count('free'); } },
    { slot: 'car', no: 63, name: 'Unmarked', rarity: 'uncommon', desc: 'Flat grey with no shine at all. Nobody looks twice.', how: 'Finish Coast Road without firing a shot.', at: function () { return RP.Goals.has('chase', 'hush') ? 1 : 0; } },
    { slot: 'car', no: 64, name: 'Coral Coast', rarity: 'rare', desc: 'Bright coral paint with white leather seats.', how: 'Finish The High Road without a dent in the car.', at: function () { return RP.Goals.has('job-high', 'dent') ? 1 : 0; } }
  ];
  var DESC = {
    suit: ['A slate blue two-piece with a dark red tie.', 'Sand-coloured linen, a sea blue tie and brown shoes.', 'Navy with fine pale stripes and a claret tie.', 'Brown herringbone tweed, a cream shirt and brown shoes.', 'Mid grey with a pale windowpane check.',
      'Blue velvet that catches the light, with black silk lapels.', 'A cream jacket, black trousers and a black bow tie.', 'Deep emerald with satin lapels and a bow tie to match.', 'Midnight blue scattered with points of light, black satin lapels and a bow tie.', 'Woven gold scrolls that shine, black satin lapels and a bow tie.'],
    finish: ['Brushed silver metal on every gun you hold.', 'Satin navy metal with darker navy grips.', 'Grained walnut in place of the plastic, on dark metal.', 'Silver metal cut with dark curling scrolls.', 'Mother-of-pearl grips on polished dark metal.', 'Mirror-bright midnight blue that turns pale at the edges.', 'Polished gold cut with fine scrolls, and ivory grips.'],
    shades: ['Black frames, black lenses.', 'Mottled brown frames with warm brown lenses.', 'Thin silver aviators with grey lenses.', 'Small round lenses in thin gold wire.', 'Silver aviators with blue mirror lenses.', 'Black frames with mirror lenses that run from pink to orange.', 'Thick polished gold frames with dark bronze lenses.'],
    car: ['Cream paint with tan leather seats.', 'Harbour blue with pale leather seats.', 'Dark racing green with two cream stripes nose to tail.', 'Navy below, ivory above, with a bright line between and red seats.', 'Polished silver that turns midnight blue at the edges, with dark twin stripes.', 'Polished gold below, pearl white above, and cream leather.']
  };
  var ES = {
    'Suits': 'Trajes', 'Gun finishes': 'Acabados', 'Finishes': 'Acabados', 'Sunglasses': 'Gafas', 'Spider': 'Spider', 'Bureau Issue': 'De la Agencia', 'Factory Finish': 'De fábrica', 'No Sunglasses': 'Sin gafas', 'As It Comes': 'Tal como viene',
    'Slate Two-Piece': 'Traje pizarra', 'Riviera Linen': 'Lino de la Riviera', 'Navy Pinstripe': 'Raya diplomática', 'Tweed Traveller': 'Viajero de tweed', 'Windowpane Grey': 'Gris a cuadros', 'Midnight Velvet': 'Terciopelo de medianoche', 'Cream Dinner Jacket': 'Esmoquin crema', 'Emerald Evening Suit': 'Traje esmeralda', 'Starlit Tuxedo': 'Esmoquin estrellado', 'Golden Gala Suit': 'Traje de gala dorado', 'Ghost Grey': 'Gris fantasma', 'Bureau Black': 'Negro de la Agencia',
    'Brushed Silver': 'Plata cepillada', 'Navy Blue Coat': 'Azul marino', 'Walnut Grip': 'Empuñadura de nogal', 'Engraved Scrollwork': 'Volutas grabadas', 'Pearl Inlay': 'Incrustación de nácar', 'Midnight Chrome': 'Cromo de medianoche', 'Golden Filigree': 'Filigrana dorada', 'Field Bronze': 'Bronce de campo', 'Quiet Work': 'Trabajo silencioso',
    'Classic Black': 'Negro clásico', 'Tortoiseshell': 'Carey', 'Silver Aviators': 'Aviador plateadas', 'Round Wire': 'Redondas de alambre', 'Sky Mirror': 'Espejo cielo', 'Sunset Mirror': 'Espejo atardecer', 'Golden Rims': 'Montura dorada', 'Marksman Amber': 'Ámbar de tirador', 'Clean Hands': 'Manos limpias',
    'Cream Roadster': 'Roadster crema', 'Harbour Blue': 'Azul puerto', 'Racing Green': 'Verde de carreras', 'Two-Tone Regatta': 'Regata bicolor', 'Midnight Silver': 'Plata de medianoche', 'Golden Riviera Cruiser': 'Riviera dorado', 'Coast Road Rally': 'Rally de la costa', 'Chequered Flag': 'Bandera a cuadros',
    'Lemon Grove': 'Limonar', 'Terracotta': 'Terracota', 'Verdigris': 'Cobre viejo', 'Harbour Red': 'Rojo puerto', 'Unmarked': 'Sin distintivos', 'Coral Coast': 'Costa de coral',
    'The near-black suit and tie you start with.': 'El traje casi negro y la corbata con los que empiezas.', 'Every gun as it left the armoury.': 'Cada arma tal como salió de la armería.', 'Nothing between you and the sun.': 'Nada entre tú y el sol.', 'The Brezza Spider in whichever colour is waiting.': 'El Brezza Spider en el color que toque.',
    'A slate blue two-piece with a dark red tie.': 'Un dos piezas azul pizarra con corbata granate.', 'Sand-coloured linen, a sea blue tie and brown shoes.': 'Lino color arena, corbata azul mar y zapatos marrones.', 'Navy with fine pale stripes and a claret tie.': 'Azul marino con finas rayas claras y corbata burdeos.', 'Brown herringbone tweed, a cream shirt and brown shoes.': 'Tweed marrón de espiga, camisa crema y zapatos marrones.', 'Mid grey with a pale windowpane check.': 'Gris medio con cuadros claros.',
    'Blue velvet that catches the light, with black silk lapels.': 'Terciopelo azul que atrapa la luz, con solapas de seda negra.', 'A cream jacket, black trousers and a black bow tie.': 'Chaqueta crema, pantalón negro y corbatín negro.', 'Deep emerald with satin lapels and a bow tie to match.': 'Esmeralda intenso con solapas de satén y corbatín a juego.', 'Midnight blue scattered with points of light, black satin lapels and a bow tie.': 'Azul medianoche salpicado de puntos de luz, solapas de satén negro y corbatín.', 'Woven gold scrolls that shine, black satin lapels and a bow tie.': 'Volutas doradas que brillan, solapas de satén negro y corbatín.',
    'Brushed silver metal on every gun you hold.': 'Metal plateado cepillado en cada arma que empuñas.', 'Satin navy metal with darker navy grips.': 'Metal azul marino satinado con empuñaduras más oscuras.', 'Grained walnut in place of the plastic, on dark metal.': 'Nogal veteado en vez de plástico, sobre metal oscuro.', 'Silver metal cut with dark curling scrolls.': 'Metal plateado con volutas oscuras grabadas.', 'Mother-of-pearl grips on polished dark metal.': 'Empuñaduras de nácar sobre metal oscuro pulido.', 'Mirror-bright midnight blue that turns pale at the edges.': 'Azul medianoche como un espejo, más claro en los bordes.', 'Polished gold cut with fine scrolls, and ivory grips.': 'Oro pulido con finas volutas y empuñaduras de marfil.',
    'Black frames, black lenses.': 'Montura negra, cristales negros.', 'Mottled brown frames with warm brown lenses.': 'Montura marrón moteada con cristales marrones.', 'Thin silver aviators with grey lenses.': 'Aviador finas y plateadas con cristales grises.', 'Small round lenses in thin gold wire.': 'Pequeños cristales redondos en fino alambre dorado.', 'Silver aviators with blue mirror lenses.': 'Aviador plateadas con cristales de espejo azul.', 'Black frames with mirror lenses that run from pink to orange.': 'Montura negra con cristales de espejo, del rosa al naranja.', 'Thick polished gold frames with dark bronze lenses.': 'Montura gruesa de oro pulido con cristales bronce oscuro.',
    'Cream paint with tan leather seats.': 'Pintura crema con asientos de cuero marrón.', 'Harbour blue with pale leather seats.': 'Azul puerto con asientos de cuero claro.', 'Dark racing green with two cream stripes nose to tail.': 'Verde oscuro con dos franjas crema de punta a punta.', 'Navy below, ivory above, with a bright line between and red seats.': 'Azul marino abajo, marfil arriba, una línea brillante en medio y asientos rojos.', 'Polished silver that turns midnight blue at the edges, with dark twin stripes.': 'Plata pulida que se vuelve azul medianoche en los bordes, con dos franjas oscuras.', 'Polished gold below, pearl white above, and cream leather.': 'Oro pulido abajo, blanco perla arriba y cuero crema.',
    'Pale grey pinstripe, a slate shirt and a white tie. For agents nobody saw.': 'Gris claro de raya diplomática, camisa pizarra y corbata blanca. Para agentes a quienes nadie vio.', 'Black on black, with crimson silk lapels and a crimson thread in the cloth.': 'Negro sobre negro, con solapas de seda carmesí e hilo carmesí en la tela.', 'Warm brushed bronze with olive grips.': 'Bronce cálido cepillado con empuñaduras oliva.', 'Dull black, cut with fine silver scrolls.': 'Negro mate con finas volutas plateadas.', 'Black wire aviators with bright amber lenses.': 'Aviador de alambre negro con cristales ámbar.', 'Thick white round frames with frosted mirror lenses.': 'Montura blanca, gruesa y redonda, con cristales de espejo escarchado.', 'White with red stripes nose to tail, and a number 1 on each door.': 'Blanco con franjas rojas de punta a punta y un número 1 en cada puerta.', 'Deep red with black and white checks along both sides.': 'Rojo intenso con cuadros blancos y negros en ambos lados.',
    'Finish Lemon Light from the start without being seen once, with no checkpoint restart.': 'Termina Luz de limón desde el principio sin que te vean ni una vez y sin reiniciar desde un punto de control.', 'Finish Lemon Light, Saint\'s Square and Coast Road on Hard.': 'Termina Luz de limón, La plaza del santo y Ruta de la costa en Difícil.', 'Defeat 100 guards.': 'Derrota a 100 guardias.', 'Take down 25 guards from behind.': 'Noquea a 25 guardias por la espalda.', 'Finish Saint’s Square from the start with 50% accuracy or better, with no checkpoint restart.': 'Termina La plaza del santo desde el principio con un 50 % de puntería o más y sin reiniciar desde un punto de control.', 'Finish Lemon Light from the start without defeating a single guard, with no checkpoint restart.': 'Termina Luz de limón desde el principio sin derrotar a ningún guardia y sin reiniciar desde un punto de control.', 'Finish Coast Road three times.': 'Termina Ruta de la costa tres veces.', 'Clear every Halcyon guard out of Amalfi in Free Roam.': 'Echa a todos los guardias de Halcyon de Amalfi en el modo libre.',
    'Olive green, a cream shirt and a lemon yellow tie.': 'Verde oliva, camisa crema y corbata amarillo limón.', 'A jacket the colour of roof tiles, pale trousers and a navy tie.': 'Chaqueta del color de las tejas, pantalón claro y corbata azul marino.', 'Old green copper with dark brown grips.': 'Cobre viejo y verdoso con empuñaduras marrón oscuro.', 'Thick round frames in bright red, with smoky lenses.': 'Montura redonda y gruesa de color rojo vivo, con cristales ahumados.', 'Flat grey with no shine at all. Nobody looks twice.': 'Gris mate, sin nada de brillo. Nadie lo mira dos veces.', 'Bright coral paint with white leather seats.': 'Pintura coral intenso con asientos de cuero blanco.',
    'Earn all three extra goals of Lemon Light.': 'Cumple las tres metas extra de Luz de limón.', 'Win gold in Harbour Sprint, The High Road and Launch Circuit.': 'Gana el oro en Sprint del puerto, La ruta alta y Circuito en lancha.', 'Earn all three extra goals of Saint’s Square.': 'Cumple las tres metas extra de La plaza del santo.', 'Earn both extra goals of Free Roam.': 'Cumple las dos metas extra del modo libre.', 'Finish Coast Road without firing a shot.': 'Termina Ruta de la costa sin disparar ni un tiro.', 'Finish The High Road without a dent in the car.': 'Termina La ruta alta sin una sola abolladura.'
  };

  // the run in play was not on Hard the whole way (a retry from a checkpoint is still the same run)
  var easy = false;
  function watch() { if (RP.G.mission && RP.settings.difficulty !== 'hard') easy = true; }
  RP.on('guardDown', function (g, info) { watch(); if (!info || !info.takedown) return KIT.count('guards'); KIT.count('guards'); KIT.count('takedowns'); });
  var from = 0;

  KIT = BackRoomLockerKit.create({
    game: 'blacktie', store: 'blacktie:locker', THREE: function () { return T; }, stage: stage, earned: EARNED, desc: DESC, es: ES,
    slots: [
      { id: 'suit', key: 's', label: 'Suits', plain: 'Bureau Issue', plainDesc: 'The near-black suit and tie you start with.' },
      { id: 'finish', key: 'f', label: 'Finishes', plain: 'Factory Finish', plainDesc: 'Every gun as it left the armoury.' },
      { id: 'shades', key: 'g', label: 'Sunglasses', plain: 'No Sunglasses', plainDesc: 'Nothing between you and the sun.' },
      { id: 'car', key: 'c', label: 'Spider', plain: 'As It Comes', plainDesc: 'The Brezza Spider in whichever colour is waiting.' }
    ],
    theme: { title: "'Cormorant Garamond',Georgia,serif", font: "'Barlow',system-ui,sans-serif", panel: '#111a2c', tile: '#1c2740', r: '10px', stage: 'radial-gradient(circle at 50% 36%,#5a6d8c,#182238 80%)' },
    button: function (open) {
      var b = document.createElement('button'), at = document.getElementById('btnSettings'); if (!at) return null;
      b.className = 'btn'; b.id = 'btnLocker'; b.type = 'button'; b.textContent = 'Locker'; b.onclick = function () { RP.Audio.init(); open(); }; at.parentNode.insertBefore(b, at); return b;
    },
    show: function (el) { from = document.querySelector('.screen:not([hidden]):not(#locker)'); RP.showScreen(el.id); },
    hide: function () { if (from) RP.showScreen(from.id); }
  });

  RP.Locker = {
    kit: KIT, SUITS: SUITS, GLASS: GLASS, FIN: FIN, CARS: CARS, REGIONS: REGIONS,
    person: function (a) { var k = KIT.worn(); if (k.suit) dressSuit(a, k.suit); if (k.shades) dressShades(a, k.shades); return a; },
    gun: function (id, m) { return dressGun(id, m, KIT.worn().finish); },
    // the Spiders placed for the agent; traffic is started after this and keeps its own colours
    // kept with a checkpoint (main.js): false only for a run that has been on Hard from the start
    eased: function () { watch(); return easy; },
    cars: function () { var no = KIT.worn().car; if (no) RP.Vehicles.list.forEach(function (v) { if (v.type === 'spider' && !v.traffic && !v.burnt) dressCar(v.g, no); }); },
    start: function () { var S = RP.Run.cpS; easy = !!(RP.G.mission.from && (!S || S.eased !== false)); watch(); this.cars(); },
    finished: function (won, d, mm, fromStart, host) {
      watch(); if (!won) return KIT.lost();
      var p = RP.G.player, clean = !p.kills && !RP.Run.stats.takedowns;
      if (!d.free && !d.job && !easy) KIT.best('hard:' + d.id, 1);
      if (d.id === 'villa' && fromStart) { if (mm.unseen) KIT.best('ghost', 1); if (clean) KIT.best('clean', 1); }
      if (d.id === 'piazza' && fromStart && p.shots && p.hits / p.shots >= 0.5) KIT.best('aim', 1);
      if (d.id === 'chase') KIT.count('chase'); if (d.free) KIT.best('cleared', 1);
      KIT.won(host);
    }
  };
  if (RP.test) RP.Locker._ = { dressSuit: dressSuit, dressShades: dressShades, dressGun: dressGun, dressCar: dressCar };
})();
