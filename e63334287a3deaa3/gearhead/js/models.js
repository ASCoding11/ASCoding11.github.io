/* Idle Garage Tycoon models: every car, person and prop is built here from simple shapes, in code (no model files).
   GH.models.car(id, looks)  a car group facing +z, with .wheels (front two steer), .body (rolls), .brake (lights)
   GH.models.person(kind)    a rounded toy person with .parts for walking and working animations
   plus props (tree, lamp, bench, cone, tire stack, toolbox, label sprites). Geometry and materials are cached and
   shared, so a hundred customer cars cost a few dozen materials.
   THE LOOK: bright toy town. Colours are used as written (the renderer's output is linear, textures too), and matte
   things use toon shading (M.std: three tones, no specular), so colours stay saturated in light and shade; metal,
   chrome, glass and car paint keep standard shading (M.pbr) for their shine. */
(function () {
  'use strict';
  var GH = window.GH, D = GH.DATA;
  var M = GH.models = {};
  var geoC = {}, matC = {};

  // ---------- materials (cached by key)
  function mat(key, make) { return matC[key] || (matC[key] = make()); }
  function pbr(col, rough, metal, extra) {
    var k = 's' + col + '|' + rough + '|' + metal + (extra ? JSON.stringify(extra) : '');
    return mat(k, function () { var m = new THREE.MeshStandardMaterial(Object.assign({ color: col, roughness: rough == null ? 0.7 : rough, metalness: metal || 0 }, extra || {})); return m; });
  }
  // three soft tones: shade, half, lit (sampled by the light's angle)
  var grad = (function () {
    var d = new Uint8Array([118, 118, 118, 255, 196, 196, 196, 255, 255, 255, 255, 255]);
    var t = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true; return t;
  })();
  M.grad = grad;
  /* A face turned away from the sun is dark by the gradient already. Asking the shadow map about it as well gave stripes (its
     own back is what the map saw), so there it is not asked. more(shader): what else a material wants changed (footShade). */
  var LIT = THREE.ShaderChunk.lights_fragment_begin.replace('( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap', '( directLight.visible && receiveShadow && dot( geometryNormal, directLight.direction ) > 0.0 ) ? getShadow( directionalShadowMap');
  M.toon = function (opts, more) {
    var m = new THREE.MeshToonMaterial(Object.assign({ gradientMap: grad }, opts || {}));
    m.onBeforeCompile = function (s) { s.fragmentShader = s.fragmentShader.replace('#include <lights_fragment_begin>', LIT); if (more) more(s); };
    m.customProgramCacheKey = function () { return 'toon' + (more || ''); };
    return m;
  };
  /* ROADS AND PAINT. A picture of a line goes soft when you stand on it, so lines are worked out for each dot on the screen
     and are sharp at any distance. Both materials go on a flat PlaneGeometry in metres.
     M.road(wide, dashed): plum asphalt, a white line along each side, yellow dashes down the middle.
     M.paint(map): the lot's sheet. Its picture is three masks and no colours: red white paint, green yellow paint, red and
     green together the dark of a hazard stripe; blue the asphalt (0 none, 1 clean, a little less an oil stain). */
  var GROUND = 'varying vec2 vPv;\nfloat gh(vec2 p){ return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }\nfloat gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(gh(i), gh(i + vec2(1.0, 0.0)), f.x), mix(gh(i + vec2(0.0, 1.0)), gh(i + vec2(1.0, 1.0)), f.x), f.y); }\n' +
    'float band(float d, float half_, float w){ return clamp((half_ - d) / w + 0.5, 0.0, 1.0) * min(1.0, half_ * 2.0 / w); }\nfloat edge(float v, float at){ float w = clamp(fwidth(v) * 0.75, 0.001, 0.5); return smoothstep(at - w * at * 2.0, at + w * (1.0 - at) * 2.0, v); }\n' +
    'vec3 grain(vec3 c, vec2 p){ float w = max(fwidth(p.x), fwidth(p.y)); return c * (1.0 + (gn(p * 0.45) - 0.5) * 0.10 + (gn(p * 7.0) - 0.5) * 0.08 * (1.0 - smoothstep(0.03, 0.16, w))); }\n';
  function ground(s, code) {
    s.vertexShader = 'varying vec2 vPv;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vPv = position.xy;');
    s.fragmentShader = GROUND + s.fragmentShader.replace('#include <map_fragment>', code);
  }
  M.road = function (wide, dashed) {
    var u = { value: new THREE.Vector2(wide / 2, dashed ? 1 : 0) };
    function road(s) {
      s.uniforms.uRoad = u; s.fragmentShader = 'uniform vec2 uRoad;\n' + s.fragmentShader;
      ground(s, 'float fx = fwidth(vPv.x), fy = fwidth(vPv.y);\n vec3 rc = grain(vec3(0.353, 0.322, 0.439), vPv);\n rc = mix(rc, vec3(1.0), band(abs(uRoad.x - abs(vPv.x) - 0.6), 0.2, fx));\n rc = mix(rc, vec3(1.0, 0.824, 0.122), uRoad.y * band(abs(vPv.x), 0.2, fx) * band(abs(fract(vPv.y / 7.0) - 0.5) * 7.0, 1.9, fy));\n diffuseColor.rgb = rc;');
    }
    return M.toon({ polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 }, road);
  };
  M.paint = function (map) {
    return M.toon({ map: map, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -3 }, function sheet(s) {
      ground(s, 'vec3 pm = texture2D(map, vMapUv).rgb;\n float pw = edge(pm.r, 0.5), py = edge(pm.g, 0.5);\n vec3 pc = grain(vec3(0.561, 0.525, 0.675), vPv) * mix(vec3(0.62, 0.6, 0.7), vec3(1.0), smoothstep(0.45, 1.0, pm.b));\n pc = mix(mix(pc, vec3(1.0), pw), mix(vec3(1.0, 0.824, 0.122), vec3(0.227, 0.2, 0.345), pw), py);\n diffuseColor.rgb = pc; diffuseColor.a = edge(pm.b, 0.25);');
    });
  };
  function std(col, rough, metal, extra) {
    if ((metal || 0) >= 0.5) return pbr(col, rough, metal, extra);
    var k = 't' + col + (extra ? JSON.stringify(extra) : '');
    return mat(k, function () { return M.toon(Object.assign({ color: col }, extra || {})); });
  }
  M.std = std; M.pbr = pbr;
  var glass = function (tint) { return mat('glass' + tint, function () { return new THREE.MeshStandardMaterial({ color: [0x5fb6e8, 0x2f5f9a, 0x14203a][tint || 0], roughness: 0.08, metalness: 0.5, emissive: [0x1a4a7a, 0x0c2240, 0x04080f][tint || 0] }); }); };
  var dark = std(0x23263a, 0.85, 0), tire = std(0x1c1d26, 0.92, 0), chrome = pbr(0xf2f6ff, 0.15, 0.95, { emissive: 0x202838 }), grey = pbr(0xb8c2d0, 0.4, 0.6, { emissive: 0x181c24 });
  var lightF = mat('lf', function () { return new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff0c0, emissiveIntensity: 0.6 }); });
  M.tailMat = function () { return new THREE.MeshStandardMaterial({ color: 0x7a1015, emissive: 0xff2020, emissiveIntensity: 0.35 }); };

  // ---------- car bodies: the sizes the game measures by, and the outline the car book draws (see SHAPE for the 3D body)
  /* L length, W width, clr bottom of the body, hood/belt/deck heights, roof height, nose and tail set-backs,
     cab: [windscreen base x, roof front x, roof back x, rear window base x], wr wheel radius, wb wheel x (front, rear) */
  var B = {
    hatch: { L: 3.7, W: 1.68, clr: 0.32, nose: 0.25, noseH: 0.62, hood: 0.92, belt: 0.98, deck: 1.0, tail: 0.05, tailH: 0.55, roof: 1.58, cab: [0.75, 0.15, -1.55, -1.78], wr: 0.3, wb: [1.22, -1.22], old: true },
    compact: { L: 3.6, W: 1.7, clr: 0.3, nose: 0.45, noseH: 0.55, hood: 0.88, belt: 0.95, deck: 0.98, tail: 0.25, tailH: 0.5, roof: 1.5, cab: [0.85, 0.05, -1.15, -1.6], wr: 0.3, wb: [1.18, -1.18] },
    pickup: { L: 5.2, W: 1.95, clr: 0.5, nose: 0.2, noseH: 0.95, hood: 1.25, belt: 1.3, deck: 1.25, tail: 0.02, tailH: 0.9, roof: 1.98, cab: [1.05, 0.5, -0.45, -0.6], wr: 0.42, wb: [1.65, -1.55], bed: true },
    sedan: { L: 4.6, W: 1.8, clr: 0.3, nose: 0.4, noseH: 0.55, hood: 0.9, belt: 0.96, deck: 0.98, tail: 0.3, tailH: 0.55, roof: 1.46, cab: [0.85, 0.1, -1.0, -1.5], wr: 0.32, wb: [1.4, -1.35] },
    hothatch: { L: 3.95, W: 1.8, clr: 0.24, nose: 0.4, noseH: 0.48, hood: 0.84, belt: 0.9, deck: 0.94, tail: 0.12, tailH: 0.5, roof: 1.4, cab: [0.7, 0.0, -1.3, -1.72], wr: 0.34, wb: [1.28, -1.25], lip: true },
    suv: { L: 4.5, W: 1.9, clr: 0.48, nose: 0.3, noseH: 0.8, hood: 1.12, belt: 1.18, deck: 1.18, tail: 0.1, tailH: 0.75, roof: 1.78, cab: [0.95, 0.35, -1.7, -1.95], wr: 0.38, wb: [1.4, -1.35], rails: true },
    coupe: { L: 4.4, W: 1.85, clr: 0.24, nose: 0.55, noseH: 0.42, hood: 0.78, belt: 0.82, deck: 0.86, tail: 0.25, tailH: 0.52, roof: 1.28, cab: [0.55, -0.25, -0.75, -1.65], wr: 0.33, wb: [1.4, -1.32] },
    muscle: { L: 4.85, W: 1.95, clr: 0.28, nose: 0.15, noseH: 0.7, hood: 0.92, belt: 0.95, deck: 0.98, tail: 0.1, tailH: 0.65, roof: 1.32, cab: [0.15, -0.4, -1.1, -1.75], wr: 0.36, wb: [1.55, -1.45], scoop: true },
    offroad: { L: 4.3, W: 2.0, clr: 0.62, nose: 0.1, noseH: 1.05, hood: 1.3, belt: 1.32, deck: 1.32, tail: 0.02, tailH: 1.0, roof: 2.0, cab: [0.75, 0.55, -1.75, -1.85], wr: 0.46, wb: [1.4, -1.35], spare: true, lights: true },
    exec: { L: 5.1, W: 1.95, clr: 0.3, nose: 0.35, noseH: 0.62, hood: 0.96, belt: 1.02, deck: 1.02, tail: 0.3, tailH: 0.6, roof: 1.5, cab: [0.9, 0.15, -1.2, -1.7], wr: 0.35, wb: [1.6, -1.55], chromeLine: true },
    gt: { L: 4.75, W: 1.95, clr: 0.26, nose: 0.6, noseH: 0.45, hood: 0.82, belt: 0.86, deck: 0.9, tail: 0.3, tailH: 0.55, roof: 1.3, cab: [0.25, -0.5, -1.0, -1.85], wr: 0.35, wb: [1.55, -1.45] },
    convertible: { L: 4.5, W: 1.9, clr: 0.26, nose: 0.55, noseH: 0.45, hood: 0.82, belt: 0.86, deck: 0.88, tail: 0.3, tailH: 0.55, roof: 1.2, cab: [0.45, 0.2, -0.6, -0.9], wr: 0.34, wb: [1.45, -1.38], open: true },
    super: { L: 4.5, W: 2.02, clr: 0.2, nose: 0.8, noseH: 0.36, hood: 0.66, belt: 0.72, deck: 0.92, tail: 0.15, tailH: 0.62, roof: 1.15, cab: [0.75, 0.0, -0.9, -1.95], wr: 0.35, wb: [1.45, -1.4], wing: true, intakes: true },
    hyper: { L: 4.75, W: 2.06, clr: 0.18, nose: 0.95, noseH: 0.32, hood: 0.6, belt: 0.66, deck: 0.86, tail: 0.1, tailH: 0.7, roof: 1.1, cab: [0.85, 0.15, -0.65, -1.9], wr: 0.36, wb: [1.55, -1.45], wing: 2, fin: true, intakes: true },
    concept: { L: 4.9, W: 2.0, clr: 0.22, nose: 1.1, noseH: 0.3, hood: 0.55, belt: 0.6, deck: 0.7, tail: 0.6, tailH: 0.55, roof: 1.05, cab: [1.1, 0.3, -0.7, -1.95], wr: 0.36, wb: [1.6, -1.5], glow: true, covers: true },
    // the collectors' cars (late in data.js). rim: the wheels it comes with; lift: how far the body stands above its axles' usual place
    duchess: { L: 4.7, W: 1.8, clr: 0.3, nose: 0.25, noseH: 0.72, hood: 0.98, belt: 1.02, deck: 0.98, tail: 0.35, tailH: 0.6, roof: 1.56, cab: [0.85, 0.35, -0.85, -1.5], wr: 0.38, wb: [1.46, -1.33], rim: 4 },
    limo: { L: 6.2, W: 1.95, clr: 0.3, nose: 0.35, noseH: 0.62, hood: 0.96, belt: 1.02, deck: 1.02, tail: 0.3, tailH: 0.6, roof: 1.5, cab: [1.5, 0.75, -1.75, -2.3], wr: 0.36, wb: [2.0, -1.88], rim: 2 },
    boatcar: { L: 4.7, W: 1.95, clr: 0.3, nose: 0.7, noseH: 0.6, hood: 0.92, belt: 0.95, deck: 0.96, tail: 0.1, tailH: 0.7, roof: 1.3, cab: [0.45, 0.2, -0.6, -0.9], wr: 0.35, wb: [1.42, -1.36], open: true, rim: 1 },
    monster: { L: 5.2, W: 2.7, clr: 1.3, nose: 0.2, noseH: 1.75, hood: 2.05, belt: 2.1, deck: 2.05, tail: 0.02, tailH: 1.7, roof: 2.75, cab: [1.05, 0.5, -0.45, -0.6], wr: 0.82, wb: [1.66, -1.56], lift: 0.8, rim: 1, knob: true },
    hotrod: { L: 4.3, W: 1.86, clr: 0.2, nose: 0.1, noseH: 0.72, hood: 0.86, belt: 0.9, deck: 0.86, tail: 0.3, tailH: 0.5, roof: 1.28, cab: [0.25, -0.1, -1.1, -1.5], wr: 0.4, wb: [1.4, -1.2], rim: 1 },
    rocket: { L: 5.4, W: 1.96, clr: 0.18, nose: 1.4, noseH: 0.35, hood: 0.58, belt: 0.62, deck: 0.8, tail: 0.1, tailH: 0.6, roof: 1.08, cab: [1.1, 0.3, -0.7, -1.95], wr: 0.36, wb: [1.75, -1.5], covers: true },
    racer: { L: 5.3, W: 1.82, clr: 0.1, nose: 1.5, noseH: 0.2, hood: 0.5, belt: 0.56, deck: 0.62, tail: 0.15, tailH: 0.98, roof: 0.96, cab: [0.45, -0.1, -0.35, -1.6], wr: 0.33, wb: [1.59, -1.48], rim: 2 },
    goldhatch: { L: 3.7, W: 1.68, clr: 0.32, nose: 0.25, noseH: 0.62, hood: 0.92, belt: 0.98, deck: 1.0, tail: 0.05, tailH: 0.55, roof: 1.58, cab: [0.75, 0.15, -1.55, -1.78], wr: 0.3, wb: [1.22, -1.22], rim: 4 },
    founder: { L: 4.8, W: 2.04, clr: 0.22, nose: 0.85, noseH: 0.38, hood: 0.7, belt: 0.74, deck: 0.88, tail: 0.2, tailH: 0.66, roof: 1.18, cab: [0.6, -0.1, -0.85, -1.9], wr: 0.36, wb: [1.55, -1.45], wing: true }
  };
  if (GH.Wrecks) for (var wk in GH.Wrecks.CARS) B[wk] = GH.Wrecks.CARS[wk].size;   // the barn finds (wrecks.js) bring their own
  M.BODIES = B;

  function box(w, h, d) { var k = 'b' + w + ',' + h + ',' + d; return geoC[k] || (geoC[k] = new THREE.BoxGeometry(w, h, d)); }
  function cyl(r1, r2, h, n) { var k = 'c' + r1 + ',' + r2 + ',' + h + ',' + n; return geoC[k] || (geoC[k] = new THREE.CylinderGeometry(r1, r2, h, n || 14)); }
  M.box = box; M.cyl = cyl;
  /* M.bake(root): fold a model's many small meshes into a few, so a person or a car costs a handful of draw calls
     instead of forty. Every mesh under root (and root itself, if it is one) is merged in root's own space: plain
     toon parts (no texture, no glow, not see-through) become ONE mesh with the colours painted on its vertices;
     everything else is merged with the other parts that share its material, which it keeps (so a tail light can
     still be brightened). Parts that move on their own must not be under root when it is baked: bake each rigid
     piece (a limb, a head, a wheel, a car body) by itself. Sprites, instanced meshes and textured parts are left.
     stands = true for buildings and scenery: their walls then go a little darker and cooler towards the ground (below). */
  var bakedMat = null, footMat = null, bkM = new THREE.Matrix4(), bkN = new THREE.Matrix3(), bkV = new THREE.Vector3(), bkC = new THREE.Color(), bkI = new THREE.Matrix4();
  /* A wall that is one flat colour down to the grass looks pasted on. This material shades upright faces by their height
     over the ground: darkest where they meet it, gone by a metre up, then very slightly lighter to the top. It is worked
     out in the shader, so it costs no shapes and no texture. */
  function footShade(s) {
    s.vertexShader = 'varying vec2 vFoot;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vFoot = vec2((modelMatrix * vec4(transformed, 1.0)).y, abs(normalize(mat3(modelMatrix) * objectNormal).y));');
    s.fragmentShader = 'varying vec2 vFoot;\n' + s.fragmentShader.replace('#include <color_fragment>', '#include <color_fragment>\n float fUp = smoothstep(0.35, 0.8, vFoot.y);\n diffuseColor.rgb *= mix(vec3(0.66, 0.66, 0.82), vec3(1.0), max(fUp, smoothstep(-0.15, 1.0, vFoot.x))) * mix(0.94, 1.03, max(fUp, smoothstep(0.0, 7.0, vFoot.x)));');
  }
  M.bake = function (root, stands) {
    root.updateMatrixWorld(true); bkI.copy(root.matrixWorld).invert();
    var list = [];
    root.traverse(function (o) {
      if (!o.isMesh || o.isInstancedMesh || o.userData.keep || Array.isArray(o.material) || o.material.map || !o.geometry.attributes.position || !o.geometry.attributes.normal) return;
      list.push(o);
    });
    if (list.length < 2) return root;
    var groups = {}, order = [];
    list.forEach(function (o) {
      var m = o.material, em = m.emissive && (m.emissive.r + m.emissive.g + m.emissive.b) * (m.emissiveIntensity == null ? 1 : m.emissiveIntensity) > 0.001;
      var plain = m.isMeshToonMaterial && !m.transparent && !em && m.side === THREE.FrontSide && !m.vertexColors;
      // parts keep their own shadow flags: a wall that never received shadows must not start to (it shows as speckle); casting is shared
      var key = (plain ? 'plain' : m.uuid) + (o.receiveShadow ? 'r' : '') + (o.userData.fine ? 'f' : '');   // (fine: trim too small to throw a shadow of its own)
      if (!groups[key]) { groups[key] = { plain: plain, mat: m, pos: [], nor: [], col: [], cast: false, recv: false }; order.push(key); }
      var G = groups[key], g = o.geometry, P = g.attributes.position, N = g.attributes.normal, ix = g.index, n = ix ? ix.count : P.count;
      bkM.multiplyMatrices(bkI, o.matrixWorld); bkN.getNormalMatrix(bkM);
      var flip = bkM.determinant() < 0; bkC.copy(m.color || bkC.set(0xffffff));
      for (var t = 0; t < n; t += 3) for (var c = 0; c < 3; c++) {
        var q = t + (flip ? 2 - c : c), i = ix ? ix.getX(q) : q;
        bkV.fromBufferAttribute(P, i).applyMatrix4(bkM); G.pos.push(bkV.x, bkV.y, bkV.z);
        bkV.fromBufferAttribute(N, i).applyMatrix3(bkN).normalize(); G.nor.push(bkV.x, bkV.y, bkV.z);
        if (plain) G.col.push(bkC.r, bkC.g, bkC.b);
      }
      G.cast = G.cast || o.castShadow; G.recv = G.recv || o.receiveShadow;
    });
    // lift out anything that hangs off a merged part but is not itself merged (a sprite, a textured sign), then drop the parts
    var gone = {}; list.forEach(function (o) { gone[o.uuid] = 1; });
    list.forEach(function (o) { o.children.slice().forEach(function (ch) { var keep = false; ch.traverse(function (d) { if (!gone[d.uuid] && (d.isMesh || d.isSprite || d.isLight)) keep = true; }); if (keep && !gone[ch.uuid]) root.attach(ch); }); });
    list.forEach(function (o) { if (o !== root && o.parent) o.parent.remove(o); });
    var first = true;
    order.forEach(function (key) {
      var G = groups[key], geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(G.pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(G.nor, 3));
      if (G.plain) geo.setAttribute('color', new THREE.Float32BufferAttribute(G.col, 3));
      var mt = !G.plain ? G.mat : stands ? footMat || (footMat = M.toon({ vertexColors: true }, footShade)) : bakedMat || (bakedMat = M.toon({ vertexColors: true }));
      if (root.isMesh && gone[root.uuid] && first) { root.geometry = geo; root.material = mt; root.castShadow = G.cast; root.receiveShadow = G.recv; first = false; return; }
      var o = new THREE.Mesh(geo, mt); o.castShadow = G.cast; o.receiveShadow = G.recv; root.add(o);
    });
    return root;
  };
  function mesh(g, m, x, y, z, shadow) { var o = new THREE.Mesh(g, m); o.position.set(x || 0, y || 0, z || 0); if (shadow !== false) o.castShadow = true; return o; }
  M.mesh = mesh;

  /* Cars are made by ../carkit.js (MK.car): one smooth body in one mesh, rear lights on their own so they can brighten,
     and four wheels sharing one shape. SHAPE says which ready body each of the game's bodies uses; length, width, axles
     and wheel size still come from B above, so parking, driving and bumping into things are as they were.
     Shapes are kept per car, colour and look: a road full of the same car is built once. */
  MK.linear = false;   // this game writes its colours straight to the screen (see THE LOOK)
  var SHAPE = {
    hatch: { kind: 'hatch', chrome: true, lamp: 'round', lip: false }, compact: { kind: 'compact' }, pickup: { kind: 'pickup' }, sedan: { kind: 'sedan' }, hothatch: { kind: 'hatch', lamp: 'slim', rear: 'round', lip: true, H: 1.42 },
    suv: { kind: 'suv', roofWing: true }, coupe: { kind: 'coupe', lip: false }, muscle: { kind: 'muscle' }, offroad: { kind: 'offroad', roofWing: true }, exec: { kind: 'exec' }, gt: { kind: 'gt' }, convertible: { kind: 'convertible' },
    super: { kind: 'super' }, hyper: { kind: 'hyper' }, concept: { kind: 'concept', glow: true }, founder: { kind: 'hyper', founder: true },
    duchess: { kind: 'classic', H: 1.56, lower: '#f6e6c8', own: 'duchess' }, limo: { kind: 'exec', cab: { z: [1.5, 0.75, -1.75, -2.35], w: [0.88, 0.70], b: [0.1, -0.6, -1.2] }, own: 'limo' }, boatcar: { kind: 'convertible', H: 1.3, lower: '#ffffff', own: 'boatcar' },
    monster: { kind: 'pickup', W: 1.98, wr: 0.42, own: 'monster' }, hotrod: { kind: 'classic', H: 1.26, chrome: true, own: 'hotrod' }, rocket: { kind: 'concept', own: 'rocket' },
    goldhatch: { kind: 'hatch', chrome: true, lamp: 'round', lip: false, shine: { r: 0.16, m: 0.62, e: 0.42 }, own: 'goldhatch' }
  };
  // What makes a collector's car its own: parts put on the ready body (put(shape, colour, finish); c measures the body, see MK.car).
  var CHR = { r: 0.16, m: 0.9 }, MATT = { r: 0.75 }, GLOW = { r: 0.4, e: 1 };
  function rod(put, a, b, r, col, m) { put(MK.tube([a, b], r, 8, { straight: true }), col, m); }
  function ring(put, x, y, z, R, r, col, m, flat) { var p = [], i; for (i = 0; i <= 16; i++) { var a = i / 16 * Math.PI * 2; p.push(flat ? [x + Math.cos(a) * R, y, z + Math.sin(a) * R] : [x, y + Math.cos(a) * R, z + Math.sin(a) * R]); } put(MK.tube(p, r, 7, { straight: true }), col, m); }
  var EXTRA = {
    duchess: function (put, c) {   // two suitcases on the back, a chrome line down each side
      var z = c.zR + 0.42, y = c.topC(z);
      put(MK.at(MK.box(1.0, 0.24, 0.42, 0.03), 0, y + 0.1, z), '#8a5a32', MATT); put(MK.at(MK.box(0.7, 0.18, 0.34, 0.03), -0.08, y + 0.31, z), '#c98f4e', MATT);
      [-0.28, 0.2].forEach(function (x) { put(MK.at(MK.box(0.05, 0.45, 0.45, 0.01), x, y + 0.18, z), '#4b2e18', MATT); });
    },
    limo: function (put, c) {   // a flag on each front wing, a bar of light along the sills
      [-1, 1].forEach(function (s) {
        var x = s * c.hw * 0.72, z = c.zF - 0.5, y = c.over(z, x, 0)[1]; rod(put, [x, y, z], [x, y + 0.34, z], 0.012, '#eef2f8', CHR); put(MK.at(MK.box(0.012, 0.15, 0.26, 0.004), x, y + 0.26, z - 0.14), '#ff2f5b', MATT);
        put(MK.at(MK.box(0.025, 0.035, c.zF - c.zR - 3.1, 0.01), s * (c.hw - 0.015), 0.27, 0.05), '#ffe9a8', GLOW);
      });
    },
    boatcar: function (put, c) {   // life rings on its sides, an outboard motor and a flag at the back
      [-1, 1].forEach(function (s) { ring(put, s * (c.hw + 0.03), 0.66, -0.2, 0.2, 0.055, '#ff5a2b', MATT); [0, 1, 2, 3].forEach(function (i) { var a = i * Math.PI / 2 + 0.8; put(MK.at(MK.box(0.12, 0.13, 0.1, 0.02), s * (c.hw + 0.03), 0.66 + Math.cos(a) * 0.2, -0.2 + Math.sin(a) * 0.2, a), '#ffffff', MATT); }); });
      var z = c.zR - 0.2; put(MK.at(MK.box(0.34, 0.36, 0.4, 0.08), 0, 1.02, z), '#20283a', { r: 0.3 }); put(MK.at(MK.box(0.35, 0.07, 0.41, 0.02), 0, 0.96, z), '#ffcf2e', { r: 0.4 }); put(MK.at(MK.box(0.13, 0.62, 0.2, 0.04), 0, 0.6, z), '#20283a', { r: 0.4 });
      [0, 1, 2].forEach(function (i) { put(MK.at(MK.at(MK.box(0.09, 0.22, 0.025, 0.01), 0, 0.12, 0), 0, 0.34, z - 0.14, 0, 0, i * 2.094), '#ffcf2e', { r: 0.4 }); });
      rod(put, [0.62, 0.9, c.zR + 0.15], [0.62, 1.75, c.zR + 0.02], 0.014, '#eef2f8', CHR); put(MK.at(MK.box(0.012, 0.24, 0.4, 0.004), 0.62, 1.6, c.zR - 0.18), '#ff2f5b', MATT);
    },
    monster: function (put, c, b) {   // axles and springs down to its giant wheels, a roll bar with four lamps
      b.wb.forEach(function (z) {
        rod(put, [-1.1, b.wr - b.lift, z], [1.1, b.wr - b.lift, z], 0.11, '#ffcf2e', { r: 0.5 });
        [-1, 1].forEach(function (s) { rod(put, [s * 0.62, b.wr - b.lift, z], [s * 0.5, 0.62, z], 0.085, '#ff3d3d', { r: 0.45 }); for (var i = 0; i < 4; i++) ring(put, s * (0.6 - i * 0.03), 0.14 + i * 0.12, z, 0.12, 0.022, '#f3f5fa', { r: 0.4 }, true); });
      });
      var y = 1.98, z = -0.62; [-1, 1].forEach(function (s) { rod(put, [s * 0.76, 1.12, z], [s * 0.72, y, z], 0.05, '#1d2130', { r: 0.4 }); }); rod(put, [-0.72, y, z], [0.72, y, z], 0.05, '#1d2130', { r: 0.4 });
      [-0.54, -0.18, 0.18, 0.54].forEach(function (x) { put(MK.at(MK.ball(0.13, 0.13, 0.08, 10), x, y + 0.14, z + 0.02), '#fff3c4', GLOW); });
    },
    hotrod: function (put, c) {   // the engine stands out of the hood, pipes down both sides, flames up the front wings
      var y = c.topC(1.0);
      put(MK.at(MK.box(0.5, 0.3, 0.74, 0.04), 0, y + 0.08, 1.0), '#aab4c4', CHR); put(MK.at(MK.box(0.3, 0.2, 0.5, 0.04), 0, y + 0.32, 1.0), '#eef2f8', CHR); put(MK.at(MK.box(0.42, 0.16, 0.34, 0.05), 0, y + 0.48, 1.05), '#1d2130', { r: 0.3 });
      [-1, 1].forEach(function (s) {
        [0, 1, 2, 3].forEach(function (i) { rod(put, [s * 0.24, y + 0.1, 1.27 - i * 0.18], [s * 0.42, y - 0.02, 1.2 - i * 0.18], 0.035, '#eef2f8', CHR); });
        put(MK.tube([[s * (c.hw - 0.02), 0.36, 0.72], [s * (c.hw + 0.05), 0.27, 0.4], [s * (c.hw + 0.05), 0.27, -0.55]], 0.055, 8), '#eef2f8', CHR);
        [[1.95, 0.15, 0.5], [1.9, 0.36, 0.85], [1.95, 0.6, 0.7]].forEach(function (f) { var p = []; for (var i = 0; i <= 6; i++) { var k = i / 6; p.push(c.side(f[0] - f[2] * k * 1.35, Math.min(0.94, f[1] + 0.3 + 0.12 * Math.sin(k * 5)), s, 0.006)); } put(MK.tube(p, [0.055, 0.05, 0.045, 0.036, 0.026, 0.016, 0.004], 6, { straight: true }), '#ffc21f', { r: 0.4, e: 0.35 }); });
      });
    },
    rocket: function (put, c) {   // three nozzles with fire in them, three fins, a needle on the nose
      [[0, 0.62, 0.2], [-0.52, 0.5, 0.14], [0.52, 0.5, 0.14]].forEach(function (n) {
        put(MK.tube([[n[0], n[1], c.zR + 0.35], [n[0], n[1], c.zR - 0.1], [n[0], n[1], c.zR - 0.3]], [n[2] * 0.8, n[2] * 0.85, n[2] * 1.15], 14, { straight: true }), '#c9d2e0', CHR);
        put(MK.tube([[n[0], n[1], c.zR - 0.301], [n[0], n[1], c.zR - 0.45], [n[0], n[1], c.zR - 0.72]], [n[2] * 0.95, n[2] * 0.7, 0.01], 12, { straight: true }), '#ffb52e', GLOW);
      });
      var fin = [[-0.1, 0], [0.75, 0], [0.12, 0.62], [-0.3, 0.62]];
      put(MK.at(MK.slab(fin, 0.05, 0.012), 0, c.topC(c.zR + 0.4) - 0.04, c.zR + 0.3, 0, -Math.PI / 2), '#f6f8ff', { r: 0.3 });
      [-1, 1].forEach(function (s) { put(MK.at(MK.slab(fin, 0.05, 0.012), s * c.hw * 0.86, c.topC(c.zR + 0.4) - 0.12, c.zR + 0.3, 0, -Math.PI / 2, 0), '#f6f8ff', { r: 0.3 }); });
      rod(put, [0, 0.42, c.zF - 0.1], [0, 0.42, c.zF + 0.32], 0.02, '#eef2f8', CHR);
    },
    goldhatch: function (put, c) {   // a crown on the roof
      var y = 1.55, z = -0.6, p = [], i; ring(put, 0, y, z, 0.2, 0.032, '#ffd94a', { r: 0.2, m: 0.6, e: 0.45 }, true); ring(put, 0, y + 0.07, z, 0.2, 0.03, '#ffd94a', { r: 0.2, m: 0.6, e: 0.45 }, true);
      for (i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2, x1 = Math.cos(a) * 0.2, z1 = Math.sin(a) * 0.2; put(MK.tube([[x1, y + 0.06, z + z1], [x1 * 1.15, y + 0.26, z + z1 * 1.15]], [0.05, 0.012], 6, { straight: true }), '#ffd94a', { r: 0.2, m: 0.6, e: 0.45 }); put(MK.at(MK.ball(0.036, 0.036, 0.036, 7), x1 * 1.15, y + 0.28, z + z1 * 1.15), i % 2 ? '#ff2f5b' : '#2f8bff', { r: 0.2, e: 0.3 }); }
    }
  };
  var SHINE = [{ r: 0.24, m: 0.12 }, { r: 0.34, m: 0.45, e: 0.3 }, { r: 0.85, m: 0.0 }, { r: 0.12, m: 0.3, e: 0.12 }];   // gloss, metallic, matte, pearl (e lifts the colour: metal reflects the sky instead of showing its own)
  var RIM = ['steel', 'five', 'multi', 'turbine', 'wire', 'dish'], TINT = ['#2b6f9e', '#1d4066', '#0c1424'];
  var carGeo = {}, wheelC = {}, carMat = null;
  M.reflect = null;    // the sky the paint and glass reflect, set by game.js once there is a renderer
  function carMaterial() { if (!carMat) { carMat = MK.mat({ env: 0.9, more: M.reflect ? { envMap: M.reflect } : {} }); } return carMat; }
  // The Founder's Car: gold pinstripes over the black, a gold splitter and sills, light strips, and tail fins either side of the wing.
  function founderTrim(put, c, b) {
    var G = '#ffc828', GM = { r: 0.22, m: 0.6, e: 0.4 }, K = { r: 0.35, m: 0.2 }, i;
    [-1, 1].forEach(function (s) {
      var line = [], z0 = b.wb[1] + b.wr * 1.12 + 0.04, z1 = b.wb[0] - b.wr * 1.12 - 0.04; for (i = 0; i <= 10; i++) line.push(c.side(z0 + (z1 - z0) * i / 10, 0.47, s, 0.006));
      put(MK.tube(line, 0.011, 5, { straight: true }), G, GM);
      put(MK.at(MK.box(0.05, 0.05, 1.7, 0.015), s * (c.hw - 0.03), 0.17, 0.05), G, GM);
      put(MK.at(MK.slab([[0, -0.06], [0.95, -0.06], [1.02, 0.24], [0.8, 0.24]], 0.035, 0.01), s * c.hw * 0.74, c.over(-1.6, s * c.hw * 0.74, 0)[1], -1.12, 0, Math.PI / 2), '#14161d', K);
      put(MK.at(MK.box(0.04, 0.02, 0.24, 0.008), s * c.hw * 0.74, c.over(-1.6, s * c.hw * 0.74, 0)[1] + 0.243, -2.03), G, GM);
    });
    var lip = []; for (i = -6; i <= 6; i++) { var x = i / 6 * c.hw * 0.78, f = c.front(x, 0.2, -0.045); lip.push([x, 0.205, f.z]); } put(MK.tube(lip, 0.024, 6, { straight: true }), G, GM);
  }
  function carShape(car, b, looks, col, detail) {
    var k = [car.id, col, looks.finish || 0, looks.tint || 0, looks.stripe || 0, looks.spoiler || 0, looks.seat || 0, detail].join('|'); if (carGeo[k]) return carGeo[k];
    if (car.barn) return (carGeo[k] = GH.Wrecks.shape(car.id, { paint: col, seat: D.BARN.seats[looks.seat || 0], detail: detail, shine: SHINE[looks.finish || 0], glass: TINT[looks.tint || 0] }));
    if (car.body === 'racer') {   // a racing car is made in one piece; the light at its back brightens like the others'
      var rk = 0.86, rg = MK.racer({ body: col, second: '#ffd21f', team: '#f3f6ff', detail: detail }).geo; rg.scale(rk, rk, rk);
      return (carGeo[k] = { geo: rg, tail: MK.join([MK.paint(MK.at(MK.box(0.12, 0.09, 0.05, 0.01), 0, 0.46, -2.52), '#ff2020', { r: 0.4 })]) });
    }
    var light = looks.paint === 7 || col === '#f3efe6' || col === '#fff4e0' || col === '#f0f6ff', sc = car.id === 'founder' ? '#111318' : light ? '#2b2f3a' : '#f3efe6';
    var o = Object.assign({ L: b.L, W: b.W, wb: b.wb, wr: b.wr, detail: detail, paint: col, glass: TINT[looks.tint || 0], shine: SHINE[looks.finish || 0] }, SHAPE[car.body] || SHAPE.sedan);
    if (looks.stripe === 1) o.stripe = { c: sc, x: [-0.21, 0.21], w: 0.28 };
    if (looks.stripe === 2) o.flash = { c: sc };
    if (o.founder) { o.lower = o.roof = o.wingC = '#14161d'; if (looks.finish === 1) o.shine = { r: 0.2, m: 0.5, e: 0.36 }; if (!looks.stripe) o.stripe = null; }   // black below and on top, in whatever colour it is painted
    var roofWing = looks.spoiler === 2 && o.roofWing;   // tall cars wear it over the back window, not across it
    if (looks.spoiler === 1) { o.lip = true; o.wing = 0; } if (looks.spoiler === 2 && !roofWing && !MK.CARS[o.kind].wing) o.wing = 1;
    o.extra = function (put, c) {
      if (roofWing) { var K = MK.CARS[o.kind], ry = K.H, rz = K.cab.z[2] * b.L / K.L; put(MK.at(MK.box(b.W * 0.72, 0.035, 0.42, 0.014), 0, ry + 0.09, rz - 0.12, 0.1), col, o.shine); [-1, 1].forEach(function (s) { put(MK.at(MK.box(0.05, 0.12, 0.2, 0.012), s * b.W * 0.26, ry + 0.03, rz - 0.02), '#15171d', { r: 0.5 }); }); }
      if (o.founder) founderTrim(put, c, b); if (EXTRA[o.own]) EXTRA[o.own](put, c, b);
      if (o.glow) { [-1, 1].forEach(function (s) { put(MK.at(MK.box(0.03, 0.035, b.L * 0.5, 0.012), s * (c.hw - 0.012), 0.24, 0.05), '#5ff6ff', { r: 0.4, e: 1 }); }); put(MK.at(MK.box(b.W * 0.62, 0.03, 0.04, 0.012), 0, c.topC(c.zR) - 0.05, c.zR - 0.02), '#5ff6ff', { r: 0.4, e: 1 }); }
    };
    var made = MK.car(o); if (b.lift) { made.geo.translate(0, b.lift, 0); made.tail.translate(0, b.lift, 0); }
    return (carGeo[k] = made);
  }
  function wheelShape(b, car, style, col, detail) {
    if (car.barn && !style) return wheelC[car.id + detail] || (wheelC[car.id + detail] = GH.Wrecks.wheel(car.id, detail));   // the wheels it came with
    var knob = car.body === 'offroad' || !!b.knob, k = [b.wr, style, style === 5 ? col : '', car.id === 'founder', knob, detail].join('|');
    return wheelC[k] || (wheelC[k] = MK.wheel({ r: b.wr, w: car.tier >= 5 ? 0.3 : 0.26, rim: RIM[style] || 'five', c: style === 5 ? col : car.id === 'founder' ? '#ffc828' : style === 0 ? '#aeb8c4' : '#e3e9f2', knob: knob, detail: detail, sides: 1 }));
  }

  // Far off, a car is one shape (body, lights and wheels folded together, the plainest version of each) instead of seven.
  var cars = [], farC = {}, farP = new THREE.Vector3();
  function farShape(car, b, looks, col, style) {
    var k = [car.id, col, looks.finish || 0, looks.tint || 0, looks.stripe || 0, looks.spoiler || 0, looks.seat || 0, style].join('|'); if (farC[k]) return farC[k];
    var S = carShape(car, b, looks, col, 0), wg = wheelShape(b, car, style, col, 0), list = [S.geo, S.tail];
    [[b.wb[0], 1], [b.wb[0], -1], [b.wb[1], 1], [b.wb[1], -1]].forEach(function (p) { list.push(MK.at(wg.clone(), p[1] * (b.W / 2 - 0.15), b.wr, p[0], 0, p[1] < 0 ? Math.PI : 0)); });
    return (farC[k] = MK.join(list));
  }
  /* lod(camera), once a frame: cars more than FAR metres away swap to that one shape (and back, a little nearer, so they
     don't flicker at the line). At most two new shapes are folded a frame. userData.noFar keeps a car as it is. */
  M.lod = function (camera) {
    var FAR = M.lowCars ? 24 : 34, made = 0;
    cars = cars.filter(function (g) {
      if (!g.parent) return false;
      var u = g.userData; if (u.noFar) return true;
      var d = farP.setFromMatrixPosition(g.matrixWorld).distanceTo(camera.position), far = u.farOn ? d > FAR - 4 : d > FAR;
      if (far === !!u.farOn) return true;
      if (far && !u.farMesh) { if (made++ > 1) return true; u.farMesh = mesh(u.far(), carMaterial(), 0, 0, 0); g.add(u.farMesh); }
      u.farOn = far; u.farMesh.visible = far; u.body.visible = !far; u.wheels.forEach(function (w) { w.piv.visible = !far; });
      return true;
    });
  };

  /* car(id, looks, opts) -> Group (forward +z). looks: { paint (-1 = the car's own colour), finish, wheels, tint,
     stripe, spoiler } as saved per car. opts.colour overrides the paint (customer cars), opts.ghost makes it see-through. */
  M.car = function (id, looks, opts) {
    var car = (GH.DATA.CARS.filter(function (c) { return c.id === id; })[0]) || D.CARS[0];
    looks = looks || {}; opts = opts || {};
    var b = B[car.body] || B.sedan, detail = M.lowCars || opts.colour ? 0 : 1;
    var col = opts.colour || (looks.paint >= 0 ? D.PAINTS[looks.paint] : car.col);
    var root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    var ghostM = opts.ghost ? mat('ghost', function () { return new THREE.MeshBasicMaterial({ color: 0x8fe8ff, transparent: true, opacity: 0.35, depthWrite: false }); }) : null;
    var S = carShape(car, b, looks, col, detail), main = ghostM || carMaterial();
    var bm = mesh(S.geo, main, 0, 0, 0, !ghostM); bm.receiveShadow = !ghostM; body.add(bm);
    if (!ghostM) { var tail = M.tailMat(); root.userData.tail = tail; body.add(mesh(S.tail, tail, 0, 0, 0, false)); }
    // wheels: [fl, fr, rl, rr]; front ones sit in a steering pivot
    var wheels = [], wstyle = looks.wheels || (car.barn ? 0 : b.covers ? 5 : b.rim != null ? b.rim : car.tier >= 5 ? 3 : car.tier >= 3 ? 1 : 0), wg = wheelShape(b, car, wstyle, col, detail);
    [[b.wb[0], 1], [b.wb[0], -1], [b.wb[1], 1], [b.wb[1], -1]].forEach(function (p, i) {
      var piv = new THREE.Group(), spin = new THREE.Group(); piv.position.set(p[1] * (b.W / 2 - 0.15), b.wr, p[0]);
      var wm = mesh(wg, main, 0, 0, 0, !ghostM && detail > 0); if (p[1] < 0) wm.rotation.y = Math.PI; spin.add(wm); piv.add(spin); root.add(piv); wheels.push({ piv: piv, spin: spin, front: i < 2 });
    });
    root.userData.wheels = wheels; root.userData.body = body; root.userData.def = b; root.userData.car = car;
    if (!ghostM) { root.userData.far = function () { return farShape(car, b, looks, col, wstyle); }; cars.push(root); }
    // a soft blob shadow under the car (always; real shadows add to it on higher settings)
    if (!opts.ghost && !opts.noBlob) root.add(M.blob(b.W + 0.8, b.L + 0.8, true));
    return root;
  };
  // per-frame: spin wheels by distance, steer the front ones, roll and pitch the body, brake lights
  M.animateCar = function (g, dist, steer, roll, pitch, braking) {
    var u = g.userData; if (!u.wheels) return;
    u.wheels.forEach(function (w) { w.spin.rotation.x += dist / u.def.wr; if (w.front) w.piv.rotation.y = steer * 0.5; });
    u.body.rotation.z = roll || 0; u.body.rotation.x = pitch || 0;
    if (u.tail) u.tail.emissiveIntensity = braking ? 2.2 : 0.35;
  };

  /* ---------- the soft shadow where something meets the ground: round, or the shape of a car (long). Plum, not black, like the
     shade on everything else. Paint, roads and floors lie up to 12 cm over the height it is drawn at and used to hide it, so
     cars and people floated: its depth counts as a quarter of a metre nearer than it is (nearer), its place on the screen stays. */
  var blobM = {}, SHADE = [30, 20, 66];
  function nearer(m) {
    m.onBeforeCompile = function (s) { s.vertexShader = s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vec4 gNear = projectionMatrix * vec4(mvPosition.xyz * (1.0 - 0.25 / max(1.0, length(mvPosition.xyz))), 1.0);\n gl_Position.z = gNear.z / gNear.w * gl_Position.w;'); };
    return m;
  }
  function blobMat(long) {
    var k = long ? 'long' : 'round'; if (blobM[k]) return blobM[k];
    var W = 32, H = long ? 64 : 32, d = new Uint8Array(W * H * 4), i = 0;
    for (var y = 0; y < H; y++) for (var x = 0; x < W; x++, i += 4) {
      // how far out this dot is, 0 (under the thing) to 1 (the edge)
      var u = Math.abs((x + 0.5) / W * 2 - 1), v = Math.abs((y + 0.5) / H * 2 - 1), o = long ? Math.hypot(Math.max(0, u - 0.52) / 0.48, Math.max(0, v - 0.72) / 0.28) : Math.max(0, Math.hypot(u, v) - 0.15) / 0.85, a = 1 - Math.min(1, o);
      d[i] = SHADE[0]; d[i + 1] = SHADE[1]; d[i + 2] = SHADE[2]; d[i + 3] = 255 * (long ? 0.66 : 0.55) * a * a * (3 - 2 * a);
    }
    var t = new THREE.DataTexture(d, W, H, THREE.RGBAFormat); t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
    return (blobM[k] = nearer(new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })));
  }
  M.blob = function (w, d, long) {
    var p = new THREE.Mesh(geoC.plane || (geoC.plane = new THREE.PlaneGeometry(1, 1)), blobMat(long));
    p.rotation.x = -Math.PI / 2; p.scale.set(w, d, 1); p.position.y = 0.04; p.renderOrder = 2; p.userData.blob = true;
    return p;
  };
  /* the same shade along the foot of walls: a strip OUT metres wide round each rectangle [x0, z0, x1, z1], one mesh for all */
  var skirtM = null;
  M.skirt = function (rects, out) {
    var pos = [], col = [], e = out || 1.1;
    rects.forEach(function (r) {
      var X = [r[0] - e, r[0], r[2], r[2] + e], Z = [r[1] - e, r[1], r[3], r[3] + e];
      for (var i = 0; i < 3; i++) for (var j = 0; j < 3; j++) {
        if (i === 1 && j === 1) continue;   // the middle is inside the building
        var q = [[i, j], [i, j + 1], [i + 1, j + 1], [i + 1, j]], flip = (i === 0 && j === 2) || (i === 2 && j === 0);   // a corner's two triangles meet across it, so the shade is cut round it and not squared off
        (flip ? [0, 1, 2, 0, 2, 3] : [1, 2, 3, 1, 3, 0]).forEach(function (n) { var a = q[n][0], b = q[n][1]; pos.push(X[a], 0, Z[b]); col.push(SHADE[0] / 255, SHADE[1] / 255, SHADE[2] / 255, (a === 1 || a === 2) && (b === 1 || b === 2) ? 0.5 : 0); });
      }
    });
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 4));
    skirtM = skirtM || new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -8 });
    var m = new THREE.Mesh(g, skirtM); m.position.y = 0.06; m.renderOrder = 1.5; m.userData.keep = m.userData.blob = true; return m;
  };

  // ---------- people: toy-like (our own design: round head, mitten hands, a cap or hair)
  var KIND = {
    player: { shirt: 0xff2f5b, pants: 0x2848c8, skin: 0xffc99e, hat: 0xffcc1a, hair: 0x3a2a1c },
    mechanic: { shirt: 0xeaf3ff, pants: 0x1f8bff, skin: 0xe0a77a, hat: 0xff3d3d, hair: 0x2a1d14, overalls: true },
    sales: { shirt: 0x2238a8, pants: 0x2238a8, skin: 0xf6c9a4, hair: 0x2a1d14, tie: 0xffc21f },
    restorer: { shirt: 0xff7a1a, pants: 0x3a3f66, skin: 0xc98a5e, hat: 0x2b2f6a },
    factory: { shirt: 0x24b5a0, pants: 0x2b2f5a, skin: 0xedb890, hat: 0xffcc1a, hard: true },
    buyer: { shirt: 0xb04dff, pants: 0x3a3f66, skin: 0xffc99e, hair: 0x6a4a2a },
    visitor: { shirt: 0x3ddc6a, pants: 0x4d6bff, skin: 0xe0a77a, hair: 0x1c1410 },
    cashier: { shirt: 0xffd21f, pants: 0x2a2060, skin: 0xc98a5e, hat: 0x2fd17a },
    valet: { shirt: 0xf3efe6, pants: 0x1d2b44, skin: 0xf6c9a4, hat: 0xe8455b, vest: 0xe8455b },
    detailer: { shirt: 0x22e0c0, pants: 0x2b2f5a, skin: 0x8d5a3b, hat: 0xff5ad1, rag: 0xffd21f },
    foreman: { shirt: 0x2f5bff, pants: 0x3a3f66, skin: 0xffc99e, hat: 0xffffff, hard: true, vest: 0xd8ff3a, clip: true }
  };
  var HAIRS = [0x3a2a1c, 0x1c1410, 0x8a4a1f, 0xe0b050, 0x6a4a2a];
  var FACE = {};
  Object.defineProperty(FACE, 'eye', { get: function () { return mat('faceEye', function () { return new THREE.MeshBasicMaterial({ color: 0x1d1a24 }); }); } });
  Object.defineProperty(FACE, 'shine', { get: function () { return mat('faceShine', function () { return new THREE.MeshBasicMaterial({ color: 0xffffff }); }); } });
  Object.defineProperty(FACE, 'cheek', { get: function () { return mat('faceCheek', function () { return new THREE.MeshBasicMaterial({ color: 0xff8fa8, transparent: true, opacity: 0.7 }); }); } });
  var SHIRTS = [0xb04dff, 0x3ddc6a, 0x1fc8ff, 0xffd21f, 0xff3d6e, 0xff8a1f, 0xff5ad1, 0x4d6bff, 0x22e0c0], SKINS = [0xffc99e, 0xe0a77a, 0xc98a5e, 0x8d5a3b, 0xf6c9a4];
  // Rounded toy people: a big round head with dot eyes, a smile and rosy cheeks, a soft capsule body, mitten hands and
  // chunky shoes. Proportions stay those of the old blocky people (hips 0.74, shoulders 1.38, head 1.62) so every
  // pose, label and bubble lines up. Geometry and materials are shared, so a crowd costs little.
  var dark2 = null;
  function cap(r, len) { var k = 'cap' + r + ',' + len; return geoC[k] || (geoC[k] = new THREE.CapsuleGeometry(r, len, 4, 10)); }
  function sph(r, ws, hs, ts, tl) { var k = 's' + r + ',' + ws + ',' + (ts || 0) + ',' + (tl || 0); return geoC[k] || (geoC[k] = new THREE.SphereGeometry(r, ws, hs, 0, Math.PI * 2, ts || 0, tl || Math.PI)); }
  /* A WHOLE PERSON IN ONE DRAW. The parts that move (torso, head, limbs) stay as they are, and posing them works as before,
     but they are only bones now: the shapes under them are folded into one skinned mesh, each point following its own part. All
     people share one material: a part's colour and its glow are painted on its points (aGlow; eyes and whites are all glow).
     People who look the same share their shape too. It is freed once nobody on the lot wears it and 24 newer ones wait. */
  var wholeM = null, shadeM = null, shapes = {}, spare = [], NOT = new THREE.Matrix4();
  // each point here follows one part, so read one bone for it and not three.js's usual four: a quarter of the work
  function oneBone(s) {
    s.vertexShader = s.vertexShader.replace('#include <skinbase_vertex>', 'mat4 boneM = bindMatrixInverse * getBoneMatrix(skinIndex.x);').replace('#include <skinnormal_vertex>', 'objectNormal = mat3(boneM) * objectNormal;')
      .replace('#include <skinning_vertex>', 'transformed = (boneM * vec4(transformed, 1.0)).xyz;');
  }
  function glowing(s) {
    oneBone(s);
    s.vertexShader = 'attribute vec3 aGlow;\nvarying vec3 vGlow;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = aGlow;');
    s.fragmentShader = 'varying vec3 vGlow;\n' + s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vGlow;');
  }
  function whole(g, bones, key, skin) {
    var S = shapes[key], lists = bones.map(function (b, i) {
      var l = []; (function walk(o) { if (o !== b && bones.indexOf(o) >= 0) return; if (o.isMesh) l.push(o); o.children.forEach(walk); })(b); return l;
    });
    if (!S) {
      var pos = [], nor = [], col = [], glow = [], bone = [], ix = [], skinC = new THREE.Color(skin), e = new THREE.Color(); g.updateMatrixWorld(true);
      lists.forEach(function (l, b) {
        bkI.copy(bones[b].matrixWorld).invert();
        l.forEach(function (o) {
          var m = o.material, P = o.geometry.attributes.position, N = o.geometry.attributes.normal, I = o.geometry.index, at = pos.length / 3, i;
          bkM.multiplyMatrices(bkI, o.matrixWorld); bkN.getNormalMatrix(bkM); bkC.copy(m.color); e.setRGB(0, 0, 0);
          if (m.isMeshBasicMaterial) { e.copy(bkC).multiplyScalar(m.opacity); bkC.copy(skinC).multiplyScalar(1 - m.opacity); }   // eyes; cheeks let the skin through
          else if (m.isMeshStandardMaterial) e.copy(bkC).multiplyScalar(0.2);   // buckles and visors
          if (m.emissive) e.add(new THREE.Color().copy(m.emissive).multiplyScalar(m.emissiveIntensity));
          for (i = 0; i < P.count; i++) {
            bkV.fromBufferAttribute(P, i).applyMatrix4(bkM); pos.push(bkV.x, bkV.y, bkV.z);
            bkV.fromBufferAttribute(N, i).applyMatrix3(bkN).normalize(); nor.push(bkV.x * 127, bkV.y * 127, bkV.z * 127, 0);
            col.push(bkC.r * 255, bkC.g * 255, bkC.b * 255, 255); glow.push(Math.min(255, e.r * 255), Math.min(255, e.g * 255), Math.min(255, e.b * 255), 0); bone.push(b, 0, 0, 0);
          }
          for (i = 0; i < (I ? I.count : P.count); i++) ix.push(at + (I ? I.getX(i) : i));
        });
      });
      var geo = new THREE.BufferGeometry(), n = pos.length / 3, one = new Uint8Array(n * 4); for (var w = 0; w < n; w++) one[w * 4] = 255;
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(nor), 4, true));
      geo.setAttribute('color', new THREE.BufferAttribute(new Uint8Array(col), 4, true)); geo.setAttribute('aGlow', new THREE.BufferAttribute(new Uint8Array(glow), 4, true));
      geo.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(bone), 4)); geo.setAttribute('skinWeight', new THREE.BufferAttribute(one, 4, true)); geo.setIndex(ix);
      S = shapes[key] = { key: key, geo: geo, n: 0 };
    }
    // out with the parts. A limb's own mesh becomes an empty group: a cup or a phone hangs from it later
    lists.forEach(function (l, b) { l.forEach(function (o) { if (o.parent && b > 2 && o === bones[b].children[0]) { var h = new THREE.Group(); h.position.copy(o.position); bones[b].remove(o); bones[b].add(h); } else if (o.parent) o.parent.remove(o); }); });
    var sk = new THREE.SkinnedMesh(S.geo, wholeM || (wholeM = M.toon({ vertexColors: true }, glowing)));
    sk.bind(new THREE.Skeleton(bones, bones.map(function () { return NOT; })), NOT); sk.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.7);
    if (!shadeM) { shadeM = new THREE.MeshDepthMaterial(); shadeM.onBeforeCompile = oneBone; }
    sk.customDepthMaterial = shadeM; sk.castShadow = true; g.add(sk); g.userData.whole = sk; S.n++; g.userData.shape = S; var z = spare.indexOf(S); if (z >= 0) spare.splice(z, 1);
  }
  function unwear(g) {
    var S = g.userData.shape; if (!S) return; g.userData.shape = null; g.userData.whole.skeleton.dispose();
    if (--S.n < 1) { spare.push(S); if (spare.length > 24) { var o = spare.shift(); delete shapes[o.key]; o.geo.dispose(); } }
  }
  /* look (the shop's outfits, looks.js) changes the player's colours and adds: stripe (a band down the shirt), hatKind
     'helmet' | 'crown' | 'band' (a headset), glow (the whole suit shines a little), cape, sleeve, boots, badge (its colour). */
  M.person = function (kind, seed, look) {
    var k = Object.assign({}, KIND[kind] || KIND.visitor, look || {});
    if (seed != null && (kind === 'buyer' || kind === 'visitor')) { k.shirt = SHIRTS[seed % SHIRTS.length]; k.skin = SKINS[(seed >> 3) % SKINS.length]; k.hair = HAIRS[(seed >> 1) % HAIRS.length]; }
    var g = new THREE.Group(), P = {};
    // skin and shirt glow a touch, so faces stay warm in the toon shade instead of going grey-brown
    var shirt = std(k.shirt, 0.75, 0, { emissive: k.shirt, emissiveIntensity: k.glow ? 0.45 : 0.08 }), pants = k.glow ? std(k.pants, 0.8, 0, { emissive: k.glow, emissiveIntensity: 0.6 }) : std(k.pants, 0.8), skin = std(k.skin, 0.6, 0, { emissive: k.skin, emissiveIntensity: 0.28 }), shoe = k.boots ? std(k.boots, 0.7) : dark2 || (dark2 = std(0x2b2f3a, 0.7));
    var hairM = k.hair ? std(k.hair, 0.9) : null;
    function limb(r, h, m, x, y) { var piv = new THREE.Group(); piv.position.set(x, y, 0); var o = mesh(cap(r, h - 2 * r), m, 0, -h / 2, 0); piv.add(o); g.add(piv); return piv; }
    P.ll = limb(0.125, 0.72, pants, -0.13, 0.74); P.rl = limb(0.125, 0.72, pants, 0.13, 0.74);
    [P.ll, P.rl].forEach(function (l) {   // chunky trainers with a pale sole
      var sh = mesh(sph(0.15, 10, 6, 0, Math.PI / 2), shoe, 0, -0.35, 0.05, false); sh.scale.set(1, 0.95, 1.5); l.children[0].add(sh);
      var so = mesh(cyl(0.15, 0.15, 0.04, 12), std(0xf3efe6, 0.8), 0, -0.36, 0.05, false); so.scale.set(1, 1, 1.5); l.children[0].add(so);
    });
    // hips in the trouser colour and a belt, so shirt and legs join instead of a ball on two sticks
    var hips = mesh(sph(0.25, 14, 10), pants, 0, 0.8, 0); hips.scale.set(1.08, 0.6, 0.78); g.add(hips);
    var belt = mesh(cyl(0.262, 0.262, 0.06, 18), std(0x3a2a20, 0.8), 0, 0.88, 0, false); belt.scale.z = 0.76; g.add(belt);
    g.add(mesh(box(0.1, 0.08, 0.03), std(0xffd25a, 0.3, 0.6), 0, 0.88, 0.205, false));
    if (kind === 'player') {   // a tool pouch on the belt
      var pouch = mesh(box(0.14, 0.16, 0.1), std(0x8a5a32, 0.8), 0.22, 0.82, 0.1, false); pouch.rotation.y = 0.5; g.add(pouch);
      g.add(mesh(cyl(0.018, 0.018, 0.16, 6), grey, 0.24, 0.93, 0.11, false));
    }
    var torso = new THREE.Group(); torso.position.y = 1.07; g.add(torso); P.torso = torso;
    // a tapered shirt: broad shoulders, narrower waist, tucked into the belt
    var body = mesh(cap(0.27, 0.18), shirt, 0, 0.1, 0); body.scale.set(1.12, 1, 0.74); torso.add(body);
    [-1, 1].forEach(function (sx) { torso.add(mesh(sph(0.11, 10, 8), shirt, sx * 0.28, 0.27, 0, false)); });   // shoulders
    var collar = mesh(cyl(0.13, 0.16, 0.06, 12), shirt, 0, 0.42, 0, false); torso.add(collar);
    if (k.overalls) {   // a bib and straps in the trouser colour over the shirt
      torso.add(mesh(box(0.34, 0.3, 0.05), pants, 0, -0.02, 0.205, false));
      [-0.12, 0.12].forEach(function (x) { torso.add(mesh(box(0.06, 0.34, 0.04), pants, x, 0.2, 0.2, false)); });
    }
    if (k.vest) {   // an open hi-vis vest: two front panels and a reflective band
      var vm = std(k.vest, 0.6);
      [-0.16, 0.16].forEach(function (x) { torso.add(mesh(box(0.2, 0.5, 0.05), vm, x, 0.06, 0.2, false)); torso.add(mesh(box(0.2, 0.05, 0.06), std(0xe8eef6, 0.2, 0.6), x, -0.06, 0.205, false)); });
    }
    if (k.stripe) {   // a racing stripe, front and back, and a band on each sleeve
      var sm = std(k.stripe, 0.6, 0, { emissive: k.stripe, emissiveIntensity: k.glow ? 0.8 : 0.1 });
      torso.add(mesh(box(0.13, 0.52, 0.43), sm, 0.12, 0.08, 0, false));
    }
    if (k.cape) { var cp = mesh(box(0.62, 0.95, 0.05), std(k.cape, 0.8), 0, -0.12, -0.27, false); cp.rotation.x = 0.16; torso.add(cp); torso.add(mesh(cyl(0.2, 0.25, 0.09, 14), std(k.cape, 0.8), 0, 0.38, 0, false)); }
    if (k.tie) torso.add(mesh(box(0.08, 0.36, 0.03), std(k.tie, 0.5, 0.3), 0, 0.08, 0.215, false));
    if (kind === 'player') {   // a pocket patch on the tee
      torso.add(mesh(box(0.12, 0.1, 0.02), std(0xffffff, 0.8, 0, { emissive: 0xffffff, emissiveIntensity: 0.1 }), -0.13, 0.2, 0.2, false));
    }
    P.la = limb(0.095, 0.6, shirt, -0.33, 1.36); P.ra = limb(0.095, 0.6, shirt, 0.33, 1.36);
    if (k.sleeve) [P.la, P.ra].forEach(function (l) { l.children[0].add(mesh(cyl(0.108, 0.108, 0.1, 12), std(k.sleeve, 0.6, 0, { emissive: k.sleeve, emissiveIntensity: k.glow ? 0.8 : 0.1 }), 0, -0.02, 0, false)); });
    P.la.children[0].add(mesh(sph(0.105, 10, 8), skin, 0, -0.31, 0.01, false)); P.ra.children[0].add(mesh(sph(0.105, 10, 8), skin, 0, -0.31, 0.01, false));
    if (k.clip) { var cb = mesh(box(0.34, 0.44, 0.04), std(0xb07a45, 0.8), 0.05, -0.42, 0.16, false); cb.add(mesh(box(0.28, 0.32, 0.01), std(0xffffff, 0.9), 0, -0.02, 0.025, false)); cb.rotation.x = -0.4; P.la.children[0].add(cb); }
    if (k.rag) P.ra.children[0].add(mesh(box(0.22, 0.08, 0.3), std(k.rag, 0.9), 0, -0.45, 0.05, false));
    // the head sits right on the collar (the group stays at 1.62 so poses that tip it still pivot at the neck)
    var head = new THREE.Group(); head.position.y = 1.62; g.add(head); P.head = head;
    head.add(mesh(cyl(0.1, 0.11, 0.12, 8), skin, 0, -0.1, 0, false));            // neck
    var HY = 0.19;                                                                // the head's centre, above the pivot
    var skull = mesh(sph(0.32, 18, 14), skin, 0, HY, 0); skull.scale.set(1, 0.96, 0.95); head.add(skull);
    [-1, 1].forEach(function (sx) {
      head.add(mesh(sph(0.07, 8, 6), skin, sx * 0.31, HY - 0.01, -0.01, false));    // ears
      var white = mesh(sph(0.062, 10, 8), FACE.shine, sx * 0.112, HY + 0.035, 0.275, false); white.scale.set(0.85, 1.12, 0.45); head.add(white);
      var eye = mesh(sph(0.044, 10, 8), FACE.eye, sx * 0.112, HY + 0.025, 0.294, false); eye.scale.set(0.9, 1.15, 0.4); head.add(eye);
      head.add(mesh(sph(0.014, 6, 4), FACE.shine, sx * 0.112 + 0.016, HY + 0.05, 0.31, false));
      if (!k.hat || k.hatKind) { var brow = mesh(box(0.1, 0.024, 0.03), hairM || FACE.eye, sx * 0.115, HY + 0.125, 0.27, false); brow.rotation.z = sx * -0.12; head.add(brow); }   // (a cap comes down over them)
      var ch = mesh(sph(0.055, 8, 6), FACE.cheek, sx * 0.185, HY - 0.06, 0.245, false); ch.scale.set(1, 0.6, 0.35); head.add(ch);
    });
    head.add(mesh(sph(0.042, 8, 6), skin, 0, HY - 0.035, 0.31, false));          // nose
    var smile = mesh(geoC.smile || (geoC.smile = new THREE.TorusGeometry(0.07, 0.016, 6, 12, Math.PI)), FACE.eye, 0, HY - 0.075, 0.29, false); smile.rotation.z = Math.PI; smile.rotation.x = -0.25; head.add(smile);
    if (hairM) {   // hair under any hat: sides and back, with sideburns
      var back = mesh(sph(0.33, 16, 10, 0, Math.PI * 0.5), hairM, 0, HY + 0.01, -0.025, false); back.rotation.x = -0.75; head.add(back);
      [-1, 1].forEach(function (sx) { head.add(mesh(box(0.05, 0.12, 0.09), hairM, sx * 0.305, HY + 0.07, 0.06, false)); });
    }
    if (k.hat) {
      var hm = std(k.hat, 0.6, 0, { emissive: k.hat, emissiveIntensity: k.glow ? 0.5 : 0.08 });
      if (k.hatKind === 'helmet') {   // a racing helmet with its visor pushed up: the face still shows
        var hs = mesh(sph(0.39, 18, 12, 0, Math.PI * 0.55), hm, 0, HY + 0.03, -0.035); hs.rotation.x = -0.5; head.add(hs);
        [-1, 1].forEach(function (s) { var ck = mesh(sph(0.16, 10, 8), hm, s * 0.29, HY - 0.1, 0.05); ck.scale.set(0.5, 1.1, 1.1); head.add(ck); });
        var vz = mesh(box(0.5, 0.15, 0.06), k.glow ? std(k.stripe, 0.4, 0, { emissive: k.stripe, emissiveIntensity: 0.7 }) : glass(1), 0, HY + 0.36, 0.24, false); vz.rotation.x = -0.8; head.add(vz);
        head.add(mesh(box(0.12, 0.03, 0.6), std(k.stripe || 0xffffff, 0.6), 0, HY + 0.42, -0.12, false));
      } else if (k.hatKind === 'crown') {
        head.add(mesh(sph(0.345, 16, 8, 0, Math.PI / 2.05), hairM || hm, 0, HY + 0.03, -0.02));
        head.add(mesh(cyl(0.3, 0.27, 0.16, 16), hm, 0, HY + 0.33, 0));
        for (var ci = 0; ci < 6; ci++) { var ca = ci / 6 * Math.PI * 2; head.add(mesh(cyl(0.012, 0.065, 0.17, 6), hm, Math.sin(ca) * 0.25, HY + 0.47, Math.cos(ca) * 0.25)); head.add(mesh(sph(0.035, 6, 5), std(ci % 2 ? 0xff2f5b : 0x2fc8ff, 0.4), Math.sin(ca) * 0.25, HY + 0.57, Math.cos(ca) * 0.25, false)); }
      } else if (k.hard) { head.add(mesh(sph(0.36, 16, 8, 0, Math.PI / 2), hm, 0, HY + 0.06, 0)); var rim = mesh(cyl(0.41, 0.41, 0.04, 16), hm, 0, HY + 0.07, 0.02); head.add(rim); head.add(mesh(box(0.06, 0.06, 0.66), hm, 0, HY + 0.38, 0, false)); }
      else {   // a cap: a dome, a button, a front panel and a curved peak
        head.add(mesh(sph(0.345, 16, 8, 0, Math.PI / 2.05), hm, 0, HY + 0.05, -0.01));
        head.add(mesh(sph(0.04, 8, 6), hm, 0, HY + 0.39, -0.01, false));
        var peak = mesh(cyl(0.22, 0.22, 0.035, 16, 1), hm, 0, HY + 0.08, 0.29); peak.scale.set(1, 1, 0.7); peak.rotation.x = 0.12; head.add(peak);
        if (kind === 'player') { var bc = k.badge || 0xff2f5b, badge = mesh(cyl(0.05, 0.05, 0.02, 14), std(bc, 0.6, 0, { emissive: bc, emissiveIntensity: 0.1 }), 0, HY + 0.22, 0.31, false); badge.rotation.x = Math.PI / 2 - 0.55; head.add(badge); }
      }
    } else if (hairM) {   // a soft hair cap with a swept fringe
      head.add(mesh(sph(0.345, 16, 8, 0, Math.PI / 2.05), hairM, 0, HY + 0.03, -0.02));
      var fr = mesh(sph(0.17, 10, 6, 0, Math.PI / 2), hairM, 0.06, HY + 0.24, 0.17, false); fr.scale.set(1.5, 0.6, 1); fr.rotation.set(0.6, 0, -0.25); head.add(fr);
    }
    g.userData.parts = P; g.userData.kind = kind;
    whole(g, [g, P.torso, P.head, P.ll, P.rl, P.la, P.ra], kind + JSON.stringify(k), k.skin);
    g.add(g.userData.shade = M.blob(1.15, 1.15));
    return g;
  };
  /* The body's animation. phase is the walk cycle in radians, amt how much the person is moving (0 standing .. 1 a
     full stride; pass an eased value so starts and stops blend), work true while they have tools in their hands.
     Moving: legs and arms swing against each other, the whole upper body rises twice a stride, leans into the walk
     and twists a little with the arms. Standing: slow breathing, a small weight shift and a look around.
     Working: bent over the job, arms hammering in turn, head down, a bounce on each hit. */
  M.animatePerson = function (g, phase, amt, work) {
    var P = g.userData.parts; if (!P) return;
    var t = (typeof performance !== 'undefined' ? performance.now() / 1000 : 0) + (g.id % 17) * 0.7, still = 1 - amt;
    var sw = Math.sin(phase), s = sw * (0.55 + 0.3 * amt) * amt;
    P.ll.rotation.x = s; P.rl.rotation.x = -s;
    P.ll.rotation.z = P.rl.rotation.z = 0;
    // the rise: highest as the feet pass each other, twice a stride
    var bob = Math.abs(Math.cos(phase)) * 0.06 * amt + Math.sin(t * 1.9) * 0.012 * still;
    var lean = 0.1 * amt, twist = sw * 0.16 * amt, sway = Math.cos(phase) * 0.035 * amt + Math.sin(t * 0.8) * 0.02 * still;
    var headY = Math.sin(t * 0.45 + g.id) * 0.3 * still, headX = 0;
    if (work) {
      var w = phase * 2.4, hitL = Math.max(0, Math.sin(w)), hitR = Math.max(0, -Math.sin(w));
      P.la.rotation.x = -1.05 - hitL * hitL * 0.75; P.ra.rotation.x = -1.05 - hitR * hitR * 0.75;
      P.la.rotation.z = 0.12; P.ra.rotation.z = -0.12;
      lean = 0.32 + Math.abs(Math.sin(w)) * 0.05; bob = -0.04 - Math.abs(Math.cos(w)) * 0.025; twist = Math.sin(w) * 0.1; sway = 0; headY = 0; headX = 0.3;
      P.ll.rotation.z = -0.09; P.rl.rotation.z = 0.09;
    } else {
      P.la.rotation.x = -s * 1.05 - 0.05 * still; P.ra.rotation.x = s * 1.05 - 0.05 * still;
      P.la.rotation.z = -0.07 - 0.05 * amt; P.ra.rotation.z = 0.07 + 0.05 * amt;
    }
    P.torso.position.y = 1.07 + bob; P.torso.rotation.set(lean, twist, sway);
    // shoulders and head ride on the torso (they are separate parts, so they follow by hand)
    var sh = lean * 0.3;
    P.la.position.set(-0.33, 1.36 + bob, sh + twist * 0.3); P.ra.position.set(0.33, 1.36 + bob, sh - twist * 0.3);
    P.head.position.set(sway * -0.5, 1.62 + bob, lean * 0.55); P.head.rotation.set(headX + lean * 0.25, headY - twist * 0.4, 0);
  };

  /* A pet (the shop's looks, looks.js): a small animal that trots after you. o: c, belly, tip (colours), ear 'round' |
     'point' | 'flop', tail 'bushy' | 'thin' | 'stub', stripes, robot (built from boxes, with a lamp), glow, size, long (legs). */
  M.pet = function (o) {
    var g = new THREE.Group(), body = new THREE.Group(), gl = o.glow ? { emissive: o.glow, emissiveIntensity: 0.5 } : null, c = std(o.c, 0.8, 0, gl), b = std(o.belly, 0.8, 0, gl), eye = FACE.eye, leg = o.long || 0.22; g.add(body);
    var fur = new THREE.Group(); body.add(fur);
    function ball(m, x, y, z, sx, sy, sz, to) { var q = mesh(sph(1, 12, 9), m, x, y, z); q.scale.set(sx, sy, sz); (to || fur).add(q); return q; }
    if (o.robot) { fur.add(mesh(box(0.44, 0.4, 0.78), c, 0, leg + 0.24, 0)); fur.add(mesh(box(0.46, 0.1, 0.5), b, 0, leg + 0.26, 0, false)); fur.add(mesh(box(0.2, 0.06, 0.3), std(o.tip, 0.4, 0, { emissive: o.tip, emissiveIntensity: 0.8 }), 0, leg + 0.45, 0, false)); }
    else { ball(c, 0, leg + 0.24, 0, 0.25, 0.24, 0.42); ball(b, 0, leg + 0.18, 0.15, 0.19, 0.2, 0.28); if (o.stripes) [-0.2, -0.02, 0.16].forEach(function (z) { ball(std(o.stripes, 0.8), 0, leg + 0.27, z, 0.235 - Math.abs(z) * 0.12, 0.225, 0.035); }); }
    var head = new THREE.Group(); head.position.set(0, leg + 0.52, 0.42); body.add(head);
    if (o.robot) {
      head.add(mesh(box(0.42, 0.36, 0.38), c, 0, 0, 0)); head.add(mesh(box(0.34, 0.2, 0.04), std(0x1b2033, 0.6), 0, 0.03, 0.19, false)); head.add(mesh(box(0.2, 0.12, 0.14), b, 0, -0.12, 0.22, false));
      [-1, 1].forEach(function (s) { head.add(mesh(box(0.08, 0.09, 0.03), std(o.tip, 0.4, 0, { emissive: o.tip, emissiveIntensity: 0.9 }), s * 0.09, 0.04, 0.21, false)); var fe = mesh(box(0.1, 0.24, 0.06), b, s * 0.23, 0.08, 0); fe.rotation.z = s * -0.2; head.add(fe); });
      head.add(mesh(cyl(0.015, 0.015, 0.2, 5), grey, 0, 0.27, 0, false)); head.add(mesh(sph(0.045, 8, 6), std(o.tip, 0.4, 0, { emissive: o.tip, emissiveIntensity: 0.9 }), 0, 0.38, 0, false));
    } else {
      ball(c, 0, 0, 0, 0.24, 0.22, 0.22, head); ball(b, 0, -0.06, 0.18, 0.12, 0.09, 0.11, head); ball(eye, 0, -0.02, 0.29, 0.045, 0.035, 0.03, head);
      [-1, 1].forEach(function (s) {
        ball(eye, s * 0.1, 0.05, 0.185, 0.045, 0.06, 0.03, head); ball(FACE.shine, s * 0.1 + 0.015, 0.075, 0.212, 0.014, 0.016, 0.01, head);
        if (o.ear === 'point') { var e = mesh(cyl(0.005, 0.1, 0.2, 4), c, s * 0.14, 0.25, 0); e.rotation.y = Math.PI / 4; head.add(e); }
        else if (o.ear === 'flop') { var f = ball(std(o.tip, 0.8, 0, gl), s * 0.23, 0.02, 0.02, 0.055, 0.16, 0.09, head); f.rotation.z = s * 0.25; }
        else ball(c, s * 0.17, 0.18, 0, 0.09, 0.09, 0.05, head);
      });
    }
    var tail = new THREE.Group(); tail.position.set(0, leg + 0.32, -0.38); body.add(tail);
    if (o.tail === 'bushy') { ball(c, 0, 0.06, -0.24, 0.12, 0.12, 0.3, tail); ball(std(o.tip, 0.8, 0, gl), 0, 0.1, -0.48, 0.09, 0.09, 0.13, tail); }
    else if (o.tail === 'thin') { var th = mesh(cyl(0.04, 0.055, 0.5, 8), c, 0, 0.2, -0.12); th.rotation.x = -0.5; tail.add(th); ball(std(o.tip, 0.8, 0, gl), 0, 0.44, -0.25, 0.055, 0.07, 0.055, tail); }
    else ball(b, 0, 0.02, -0.06, 0.09, 0.09, 0.09, tail);
    var legs = [[-0.13, 0.24], [0.13, 0.24], [-0.13, -0.24], [0.13, -0.24]].map(function (q) { var p = new THREE.Group(); p.position.set(q[0], leg + 0.1, q[1]); p.add(mesh(cyl(0.06, 0.065, leg + 0.1, 8), c, 0, -(leg + 0.1) / 2, 0)); body.add(p); return p; });
    M.bake(fur); M.bake(head); M.bake(tail); g.add(M.blob(0.8, 1)); g.scale.setScalar(o.size || 1.3);
    g.userData = { body: body, head: head, tail: tail, legs: legs, ph: 0, sit: 0 };
    return g;
  };
  // moving 0..1: it trots; standing still it sits back and looks about
  M.animatePet = function (p, dt, moving, t) {
    var u = p.userData; u.ph += dt * (4 + 12 * moving); var s = Math.sin(u.ph), a = 0.75 * moving;
    u.legs.forEach(function (l, i) { l.rotation.x = (i === 0 || i === 3 ? s : -s) * a; });
    u.body.position.y = Math.abs(Math.cos(u.ph)) * 0.07 * moving; u.sit += ((moving < 0.08 ? 1 : 0) - u.sit) * Math.min(1, dt * 5);
    u.body.rotation.x = -0.3 * u.sit; u.head.rotation.x = 0.28 * u.sit; u.head.rotation.y = Math.sin(t * 0.8) * 0.4 * u.sit;
    u.tail.rotation.y = Math.sin(t * (moving > 0.1 ? 9 : 3.4)) * 0.4;
  };

  // take a person or a pet out of the scene for good, and free the shapes that were folded just for it (the shared ones stay)
  /* A person you never lose behind a building. Buildings are drawn first (M.solid), then this flat blue copy of the
     person, only where something already drawn is in front of them, then everything else as usual. A copy counts as half
     a metre nearer than it is, and stops at the shins, so a floor or a doorstep never tints the feet. */
  var GHOST = new THREE.MeshBasicMaterial({ color: 0x2f6bff, depthFunc: THREE.GreaterDepth, depthWrite: false });
  GHOST.onBeforeCompile = function (s) {
    oneBone(s);
    s.vertexShader = 'varying float vGy;\n' + s.vertexShader.replace('#include <project_vertex>', '#include <project_vertex>\n vGy = (modelMatrix * vec4(transformed, 1.0)).y;\n vec4 gNear = projectionMatrix * vec4(mvPosition.xyz * (1.0 - 0.5 / max(1.0, length(mvPosition.xyz))), 1.0);\n gl_Position.z = gNear.z / gNear.w * gl_Position.w;');
    s.fragmentShader = 'varying float vGy;\n' + s.fragmentShader.replace('void main() {', 'void main() {\n if (vGy < 0.4) discard;');
  };
  M.ghost = function (p) {
    var o = p.userData.whole, c = new THREE.SkinnedMesh(o.geometry, GHOST);
    c.bind(o.skeleton, NOT); c.boundingSphere = o.boundingSphere; c.renderOrder = -1; c.userData.ghost = true; o.add(c); return p;
  };
  M.solid = function (g) { g.traverse(function (o) { if (o.isMesh && !o.material.transparent) o.renderOrder = -2; }); return g; };
  M.drop = function (g) {
    if (g.parent) g.parent.remove(g); unwear(g);
    var shared = new Set(Object.keys(geoC).map(function (k) { return geoC[k]; })); g.traverse(function (o) { if (o.isMesh && !o.isSkinnedMesh && !shared.has(o.geometry)) o.geometry.dispose(); });
  };

  // slacking poses, laid over the walk cycle: 'sit' (on a bench), 'nap' (sitting on the ground, head down),
  // 'phone' (looking down at a phone), 'lean' (arms crossed, leaning), or null to stand normally again
  var phoneG = null, phoneM = null;
  function cup(P) {   // a coffee cup in the right hand, made the first time it is needed
    if (!P.cup) { P.cup = new THREE.Group(); P.cup.add(mesh(cyl(0.09, 0.07, 0.2, 10), std(0xffffff, 0.5), 0, 0, 0, false)); P.cup.add(mesh(cyl(0.085, 0.085, 0.02, 10), std(0x6a3a1a, 0.6), 0, 0.095, 0, false)); P.cup.position.set(0, -0.5, 0.12); P.ra.children[0].add(P.cup); }
    return P.cup;
  }
  M.posePerson = function (g, pose, ph) {
    var P = g.userData.parts; if (!P) return;
    if (!pose && !g.userData.posed) return;   // standing normally: the walk and idle animation has the body
    g.userData.posed = !!pose;
    P.la.rotation.y = P.la.rotation.z = P.ra.rotation.y = P.ra.rotation.z = 0; P.head.rotation.set(0, 0, 0); g.rotation.z = 0; g.position.y = 0;
    P.torso.rotation.set(0, 0, 0); P.torso.position.y = 1.07; P.head.position.set(0, 1.62, 0); P.la.position.set(-0.33, 1.36, 0); P.ra.position.set(0.33, 1.36, 0); P.ll.rotation.z = P.rl.rotation.z = 0;
    if (P.phone) P.phone.visible = false; if (P.cup) P.cup.visible = false;
    if (!pose) return;
    if (pose === 'sit' || pose === 'nap') {
      P.ll.rotation.x = P.rl.rotation.x = -1.45; P.la.rotation.x = P.ra.rotation.x = -0.25;
      g.position.y = pose === 'sit' ? -0.22 : -0.6;
      if (pose === 'nap') { P.head.rotation.z = 0.5; P.head.rotation.x = 0.35 + Math.sin(ph * 0.5) * 0.05; P.torso.position.y = 1.07 + Math.sin(ph * 0.5) * 0.02; }
      else { P.head.rotation.x = -0.1; P.ra.rotation.x = -1.6 + Math.sin(ph) * 0.1; cup(P).visible = true; }   // a coffee break
    } else if (pose === 'phone') {
      P.ll.rotation.x = P.rl.rotation.x = 0; P.ra.rotation.x = -1.75; P.ra.rotation.z = 0.35; P.la.rotation.x = -0.2; P.head.rotation.x = 0.4;
      if (!P.phone) {
        phoneG = phoneG || box(0.13, 0.22, 0.03); phoneM = phoneM || new THREE.MeshBasicMaterial({ color: 0x7fe8ff });
        P.phone = new THREE.Mesh(phoneG, phoneM); P.phone.position.set(0, -0.5, 0.12); P.phone.rotation.x = 1.2; P.ra.children[0].add(P.phone);
      }
      P.phone.visible = true; P.torso.position.y = 1.07;
    } else if (pose === 'coffee') {
      P.ll.rotation.x = P.rl.rotation.x = 0; P.la.rotation.x = -0.15; P.ra.rotation.x = -2.0 + Math.max(0, Math.sin(ph * 0.6)) * 0.35; P.ra.rotation.z = 0.45; P.head.rotation.x = -0.12; P.torso.position.y = 1.07;
      cup(P).visible = true;
    } else if (pose === 'lean') {
      P.ll.rotation.x = 0.12; P.rl.rotation.x = -0.05; g.rotation.z = 0.16;
      P.la.rotation.set(-1.25, 0, 0.75); P.ra.rotation.set(-1.15, 0, -0.75); P.head.rotation.z = -0.12 + Math.sin(ph * 0.4) * 0.05; P.torso.position.y = 1.07;
    }
  };

  // ---------- labels drawn on a canvas (pad prices, names over people)
  M.label = function (w, h, draw) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4;
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
    sp.userData.redraw = function () { var x = cv.getContext('2d'); x.clearRect(0, 0, w, h); draw(x, w, h); tex.needsUpdate = true; };
    sp.userData.redraw();
    return sp;
  };
  // a sign that many cars carry (LUCKY, VIP): drawn once, and every car after that shares the picture
  var signs = {};
  M.sign = function (key, w, h, draw) {
    if (!signs[key]) {
      var first = M.label(w, h, draw); signs[key] = first.material;
      if (document.fonts && document.fonts.load) document.fonts.load('900 52px Nunito').then(first.userData.redraw, function () {});   // it may be drawn before its font is here
    }
    return new THREE.Sprite(signs[key]);
  };
  M.rr = function (x, X, Y, W, H, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + W, Y, X + W, Y + H, r); x.arcTo(X + W, Y + H, X, Y + H, r); x.arcTo(X, Y + H, X, Y, r); x.arcTo(X, Y, X + W, Y, r); x.closePath(); };

  // ---------- props
  // One lumpy clump of leaves, a unit ball with its points pushed in and out a little. Every clump of every tree is this shape turned and sized.
  var LEAF3 = [[0x2eae52, 0x3fcf5a, 0x6fe066], [0x189a62, 0x22b070, 0x3cc886], [0x4fbb3c, 0x7ad94a, 0xa6ee6a], [0xf070b0, 0xff8fc8, 0xffb8dc]], tuft, skirts, treeN = 0;   // shade, middle, lit: the far trees' colours (world.js)
  function leafBall() {
    if (tuft) return tuft;
    tuft = new THREE.IcosahedronGeometry(1, 1); var P = tuft.attributes.position, v = new THREE.Vector3();
    for (var i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i); var h = Math.sin(v.x * 12.9 + v.y * 78.2 + v.z * 37.7) * 43758.5; v.multiplyScalar(0.93 + 0.16 * (h - Math.floor(h))); P.setXYZ(i, v.x, v.y, v.z); }
    return tuft;
  }
  // a pine's skirt: a cone whose hem goes out and down at every other point, like a row of branch tips
  function skirt() {
    if (skirts) return skirts;
    var n = 14, pos = []; function hem(i) { var a = i / n * Math.PI * 2, o = i % 2; return [Math.cos(a) * (o ? 0.78 : 1), o ? 0.16 : 0, Math.sin(a) * (o ? 0.78 : 1)]; }
    for (var i = 0; i < n; i++) { var p = hem(i), q = hem((i + 1) % n); pos.push(0, 1, 0, q[0], q[1], q[2], p[0], p[1], p[2], 0, 0.3, 0, p[0], p[1], p[2], q[0], q[1], q[2]); }
    skirts = new THREE.BufferGeometry(); skirts.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); skirts.computeVertexNormals(); return skirts;
  }
  // [out from the middle, height, size, shade]: a dark ring underneath, a middle, a bright cap. Inside the ball W.leaves() keeps the camera out of.
  var ROUND = [[0, 3.15, 1.2, 1], [0.95, 2.62, 0.74, 0], [0.95, 2.72, 0.7, 0], [0.95, 2.6, 0.76, 0], [0.95, 2.7, 0.7, 0], [0.95, 2.64, 0.72, 0], [0.88, 3.45, 0.74, 1], [0.86, 3.6, 0.7, 2], [0.88, 3.42, 0.76, 1], [0.84, 3.62, 0.68, 2], [0.18, 4.05, 0.78, 2]], roundTop;
  // Clumps of leaves ([x, y, z, size, shade]) as three shapes, one for each shade. Faces buried inside a neighbouring clump or in the ground are left out: nobody can see them.
  function clumps(list) {
    var P = leafBall().attributes.position, at = list.map(function (q) { return new THREE.Vector3(q[0], q[1], q[2]); }), out = [[], [], []], e = new THREE.Euler(), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], n = new THREE.Vector3();
    list.forEach(function (q, k) {
      e.set(k * 1.3, k * 2.1, k * 0.7);
      for (var i = 0; i < P.count; i += 3) {
        v.forEach(function (p, c) { p.fromBufferAttribute(P, i + c).applyEuler(e).multiplyScalar(q[3]).add(at[k]); });
        if (v.every(function (p) { return p.y < 0; }) || at.some(function (o, j) { return j !== k && v.every(function (p) { return p.distanceTo(o) < list[j][3] * 0.86; }); })) continue;
        v.forEach(function (p) { n.copy(p).sub(at[k]).normalize(); out[q[4]].push([p.x, p.y, p.z, n.x, n.y, n.z]); });
      }
    });
    return shades(out);
  }
  // three lists of corners ([x, y, z, and the way it faces]) as three shapes
  function shades(out) {
    return out.map(function (l) {
      var g = new THREE.BufferGeometry(), p = [], m = []; l.forEach(function (r) { p.push(r[0], r[1], r[2]); m.push(r[3], r[4], r[5]); });
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(m, 3)); return g;
    });
  }
  // the round top, made once (653 triangles left of 880)
  function roundCrown() {
    return roundTop = roundTop || clumps(ROUND.map(function (q, k) { var a = k < 6 ? k * 1.257 : k * 1.571 + 0.5; return [Math.cos(a) * q[0], q[1], Math.sin(a) * q[0], q[2], q[3]]; }));
  }
  function leafy(shapes, s, turn) { var g = new THREE.Group(); shapes.forEach(function (geo, k) { var m = mesh(geo, std(LEAF3[0][k], 0.85), 0, 0, 0); m.scale.setScalar(s || 1); m.rotation.y = turn || 0; g.add(m); }); return g; }
  // a small bush, about a metre across and 0.7 high: a dark skirt of leaves and a bright top, like the trees
  var bushTop;
  M.bush = function (s, turn) { return leafy(bushTop = bushTop || clumps([[0.26, 0.2, 0.05, 0.27, 0], [-0.13, 0.19, 0.24, 0.26, 0], [-0.15, 0.21, -0.22, 0.27, 0], [0.02, 0.36, 0, 0.3, 1], [0.05, 0.52, 0.03, 0.19, 2]]), s, turn); };
  // a clipped hedge w by d and h high, its middle at 0: a long body with soft shoulders and a leafy, uneven skin. `step` is how far apart its rings of points stand.
  M.hedge = function (w, d, h, step) {
    var turned = d > w, L = turned ? d : w, D = turned ? w : d, n = Math.max(2, Math.round(L / (step || 0.42))), out = [[], [], []];
    var ring = [[-1.02, 0], [-1, 0.5], [-0.9, 0.86], [-0.5, 1], [0.04, 1.03], [0.5, 1], [0.9, 0.86], [1, 0.5], [1.02, 0]], rings = [], a = new THREE.Vector3(), b = new THREE.Vector3();
    function off(i, k, q) { var r = Math.sin(i * 12.9 + k * 78.2 + q * 37.7 + L * 3.1) * 43758.5; return r - Math.floor(r) - 0.5; }
    for (var i = 0; i <= n; i++) rings.push(ring.map(function (p, k) {
      var end = i === 0 || i === n, x = (i / n - 0.5) * L + (end ? 0 : off(i, k, 1) * L / n * 0.4), z = p[0] * D / 2 * (end ? 0.82 : 1) + (k % 8 ? off(i, k, 2) * 0.16 : 0), y = k % 8 ? p[1] * h * (end ? 0.9 : 1) + off(i, k, 3) * 0.13 : -0.08;
      return turned ? new THREE.Vector3(z, y, -x) : new THREE.Vector3(x, y, z);
    }));
    function face(p, q, r) { a.copy(q).sub(p); b.copy(r).sub(p); a.cross(b).normalize(); var m = (p.y + q.y + r.y) / 3 / h + off(p.x * 3, q.z * 5, r.x) * 0.5, s = a.y > 0.5 && m > 0.85 ? 2 : m > 0.3 ? 1 : 0;   // darker low down, brighter on top, and dappled
      [p, q, r].forEach(function (v) { out[s].push([v.x, v.y, v.z, a.x, a.y, a.z]); }); }
    for (i = 0; i < n; i++) for (var k = 0; k < 8; k++) { var A = rings[i][k], B = rings[i][k + 1], C = rings[i + 1][k + 1], E = rings[i + 1][k]; face(A, B, C); face(A, C, E); }
    [rings[0], rings[n]].forEach(function (r, last) { for (var k = 1; k < 8; k++) if (last) face(r[0], r[k], r[k + 1]); else face(r[0], r[k + 1], r[k]); });
    return leafy(shades(out));
  };
  M.tree = function (s, kind) {
    var g = new THREE.Group(), c = LEAF3[kind || 0].map(function (h) { return std(h, 0.85); }), turn = (treeN++ * 2.4) % 6.283, i, m; s = s || 1;
    g.add(mesh(cyl(0.18 * s, 0.26 * s, 2.2 * s, 7), std(0xa0623a, 0.9), 0, 1.1 * s, 0));
    if (kind === 1) for (i = 0; i < 4; i++) { m = mesh(skirt(), c[i > 1 ? 2 : i], 0, (1.35 + i * 0.85) * s, 0); m.scale.set((1.65 - i * 0.36) * s, (1.75 - i * 0.12) * s, (1.65 - i * 0.36) * s); m.rotation.y = turn + i * 0.7; g.add(m); }
    else roundCrown().forEach(function (geo, k) { m = mesh(geo, c[k], 0, 0, 0); m.scale.setScalar(s); m.rotation.y = turn; g.add(m); });
    return g;
  };
  M.treeTop = function (kind) { var g = M.tree(1, kind); g.remove(g.children[0]); M.bake(g); return g.children[0].geometry; };   // its leaves alone, as one painted shape (world.js draws many of them at once)
  M.lamp = function () {
    var g = new THREE.Group(), pole = std(0x2a3a8a, 0.5, 0.2);
    g.add(mesh(cyl(0.08, 0.1, 5.5, 8), pole, 0, 2.75, 0));
    g.add(mesh(box(1.2, 0.08, 0.1), pole, 0.55, 5.45, 0));
    g.add(mesh(box(0.5, 0.12, 0.3), lightF, 1.05, 5.38, 0, false));
    return g;
  };
  M.bench = function () {
    var g = new THREE.Group(), w = std(0xff8a3d, 0.8), m = std(0x2a3a8a, 0.5, 0.2);
    g.add(mesh(box(1.8, 0.08, 0.5), w, 0, 0.48, 0)); g.add(mesh(box(1.8, 0.4, 0.06), w, 0, 0.75, -0.24));
    [-0.8, 0.8].forEach(function (x) { g.add(mesh(box(0.06, 0.48, 0.5), m, x, 0.24, 0)); });
    return g;
  };
  M.cone = function () { var g = new THREE.Group(); g.add(mesh(new THREE.ConeGeometry(0.22, 0.6, 10), std(0xff7a1a, 0.6), 0, 0.3, 0)); g.add(mesh(box(0.5, 0.05, 0.5), std(0x2b2f3a), 0, 0.025, 0)); return g; };
  M.tires = function (n) { var g = new THREE.Group(); for (var i = 0; i < (n || 3); i++) { var t = mesh(new THREE.TorusGeometry(0.32, 0.13, 8, 14), tire, 0, 0.13 + i * 0.26, 0); t.rotation.x = Math.PI / 2; g.add(t); } return g; };
  M.toolbox = function () { var g = new THREE.Group(); g.add(mesh(box(1.0, 1.0, 0.5), std(0xe8455b, 0.4, 0.3), 0, 0.5, 0)); for (var i = 0; i < 4; i++) g.add(mesh(box(0.9, 0.03, 0.02), chrome, 0, 0.2 + i * 0.22, 0.26, false)); return g; };
  M.crate = function (c) { return mesh(box(1, 1, 1), std(c || 0xb07a45, 0.85), 0, 0.5, 0); };
  M.flag = function (col) { var g = new THREE.Group(); g.add(mesh(cyl(0.04, 0.04, 4, 6), grey, 0, 2, 0)); var f = mesh(box(0.02, 0.7, 1.1), std(col, 0.7, 0, { side: THREE.DoubleSide }), 0, 3.6, 0.56); g.add(f); g.userData.flag = f; return g; };
  M.dark = dark; M.chrome = chrome; M.grey = grey; M.glass = glass; M.lightMat = lightF; M.tire = tire;
})();
