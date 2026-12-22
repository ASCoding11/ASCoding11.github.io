/*
 * Tumble Trials' contestants, in 3D: soft toys with mitten hands, stitched feet and ears, horns, a crest or a tail. Made in
 * code with ../modelkit.js (load it first). Only the look: the body keeps the size of its collider (radius RAD, BODY_H tall)
 * and the skin canvas keeps its layout, so faces, patterns and everything in the Closet still land in the right place.
 *
 *   const PL = TumblePlush(THREE, { RAD, BODY_H, lite })     lite: fewer triangles (the Low graphics setting)
 *   PL.body()          the body, spun round y, standing on y = 0; u runs round it (the face at 0.5), v is the height up it
 *   PL.arm(s)          an arm hanging from its shoulder at the origin (s: -1 or 1)      PL.foot()   a foot below its hip
 *                      both are painted in shades of white: the bean's own limb and foot materials give them their colour
 *   PL.extras(look)    what the pattern adds: plain a sprout, stripes a tiger's ears and tail, spots a cow's ears and horns,
 *                      belly a rabbit's ears and tail, zigzag a dragon's crest and tail, stars a pair of antennae. In the
 *                      bean's own two colours, one shared geometry per look, origin 0.8 up the body (the middle of `tilt`)
 *   PL.soft(material)  makes a Lambert material look like felt: a soft bright edge, darker towards the floor, and blinking
 *                      (material.userData.blink.value, 0 open to 1 shut; only a skin whose eyes are painted open should)
 *   PL.seams(x, W, H)  the stitching down both sides, painted on the skin canvas
 */
window.TumblePlush = function (THREE, o) {
  'use strict';
  const MK = window.MK, { clamp, lerp, smooth } = MK, PI = Math.PI, TAU = PI * 2, R = o.RAD, H = o.BODY_H, n = (a, b) => o.lite ? b : a, made = new Map();
  const once = (k, fn) => { let g = made.get(k); if (!g) { made.set(k, g = fn()); g.userData.keep = true; } return g; };
  // how wide the body is at height y: a pear with a slight neck under the face, never wider than the collider's capsule
  const wide = (y) => { const k = y < R ? Math.sqrt(Math.max(0, R * R - (R - y) ** 2)) * 1.04 : y < H - R ? R * (1.04 - 0.04 * (y - R) / (H - 2 * R)) : Math.sqrt(Math.max(0, R * R - (y - (H - R)) ** 2)); return k * (1 - 0.055 * MK.bump(y - 0.86, 0.17)); };
  const on = (a, y, out) => { const r = wide(y) + (out || 0); return [Math.sin(a) * r, y - 0.8, Math.cos(a) * r]; }; // a point on the skin: a round from the front, y up from the floor
  const P = { wide, on };
  P.body = () => once('body', () => {
    const pts = [], N = n(17, 10), M = n(9, 5);
    for (let i = 0; i <= N; i++) { const a = i / N * PI / 2, y = R - Math.cos(a) * R; pts.push(new THREE.Vector2(Math.max(0.001, wide(y)), y)); }
    for (let i = 1; i <= M; i++) { const y = lerp(R, H - R, i / M); pts.push(new THREE.Vector2(wide(y), y)); }
    for (let i = 1; i <= N; i++) { const y = H - R + Math.sin(i / N * PI / 2) * R; pts.push(new THREE.Vector2(Math.max(0.001, wide(y)), y)); }
    const g = new THREE.LatheGeometry(pts, n(38, 22), PI, TAU), p = g.attributes.position, uv = g.attributes.uv, no = new Float32Array(p.count * 3);
    for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), l = Math.hypot(x, z) || 1, d = (wide(Math.min(H, y + 0.004)) - wide(Math.max(0, y - 0.004))) / (Math.min(H, y + 0.004) - Math.max(0, y - 0.004)), k = Math.hypot(1, d); uv.setY(i, y / H); no[i * 3] = x / l / k; no[i * 3 + 1] = y < 0.002 ? -1 : y > H - 0.002 ? 1 : -d / k; no[i * 3 + 2] = z / l / k; }
    g.setAttribute('normal', new THREE.BufferAttribute(no, 3)); return g;
  });
  const grey = (v) => [v, v, v];
  P.arm = (s) => once('arm' + s, () => {
    const g = MK.loft([{ y: 0.06, w: 0.02 }, { y: 0.045, w: 0.06 }, { y: -0.02, x: s * 0.012, w: 0.086 }, { y: -0.12, x: s * 0.045, w: 0.084 }, { y: -0.205, x: s * 0.064, w: 0.07 }, { y: -0.232, x: s * 0.066, w: 0.066 }, { y: -0.262, x: s * 0.066, w: 0.096, f: 0.104 }, { y: -0.33, x: s * 0.064, w: 0.106, f: 0.122 }, { y: -0.4, x: s * 0.058, w: 0.084, f: 0.1 }, { y: -0.437, x: s * 0.054, w: 0.03, f: 0.04 }], { seg: n(14, 9), sub: n(2, 1) });
    MK.paint(g, (x, y, z) => y > -0.222 ? grey(1) : y > -0.25 ? grey(0.56) : grey(lerp(0.8, 0.94, smooth(-0.25, -0.4, y))));
    const thumb = MK.paint(MK.at(MK.ball(0.045, 0.074, 0.046, n(9, 6)), s * 0.04, -0.315, 0.108, 0.5, 0, 0), grey(0.86)); return MK.join([g, thumb]);
  });
  P.foot = () => once('foot', () => {
    const g = MK.blob(n(18, 11), n(12, 8), (d) => { const toe = 1 + 0.16 * smooth(-0.6, 0.8, d[2]), e = 0.8, q = (v) => Math.sign(v) * Math.pow(Math.abs(v), e), x = q(d[0]) * 0.13 * toe, z = q(d[2]) * 0.185 + 0.05; return [x, Math.max(-0.142, -0.045 + q(d[1]) * (d[1] > 0 ? lerp(0.12, 0.088, smooth(0, 0.8, d[2])) : 0.115)), z]; });
    MK.paint(g, (x, y, z) => y < -0.108 ? grey(0.62) : y < -0.094 ? grey(0.4) : grey(lerp(1.06, 1.3, smooth(0.05, 0.2, z)))); return g;
  });

  // ---------- what each pattern adds ----------
  const tint = (c, k) => MK.mix(c, k < 0 ? '#170b34' : '#ffffff', Math.abs(k));
  const add = (L, g, c) => { L.push(MK.paint(g, c)); return g; };
  // an ear: a soft paddle growing from the origin along +y, facing +z, its hollow in another colour; bend: how far the tip folds
  function ear(L, w, h, c, inner, place, bend) {
    const shape = (k, dz, th) => MK.blob(n(14, 9), n(12, 8), (d) => { const v = (d[1] + 1) / 2, wd = w * k * (0.62 + 0.62 * Math.sin(Math.pow(v, 0.8) * PI) * 0.62), b = (bend || 0) * Math.pow(Math.max(0, v - 0.45) / 0.55, 2), y = (v * 1.04 - 0.04) * h * (k < 1 ? 0.86 : 1) + (k < 1 ? h * 0.05 : 0); return [d[0] * wd, y - b * h * 0.34, d[2] * th + dz - (d[2] > 0 && k === 1 ? 0.012 * (1 - d[0] * d[0]) : 0) + b * h * 0.5]; });
    add(L, place(shape(1, 0, 0.042)), c); add(L, place(shape(0.62, 0.03, 0.018)), inner);
  }
  const top = (g, a, y, tz, tx) => { const p = on(a, y, -0.03); return MK.at(g, p[0], p[1], p[2], tx || 0, 0, tz || 0); };
  const tail = (L, pts, r, c) => add(L, MK.tube(pts, r, n(10, 6)), c);
  const EXTRA = [
    (L, c) => { // plain: a sprout
      add(L, MK.tube([[0, 0.76, 0], [0.012, 0.86, 0.0], [-0.004, 0.95, 0.01]], [0.026, 0.02, 0.016], n(8, 5)), '#58a83c');
      for (const s of [-1, 1]) { const leaf = MK.blob(n(12, 8), n(9, 6), (d) => { const v = (d[0] + 1) / 2, w = Math.pow(Math.sin(Math.pow(v, 0.85) * PI), 0.8); return [v * 0.235, d[1] * 0.02 * w + 0.075 * Math.sin(v * PI * 0.72) - 0.035 * v, d[2] * 0.092 * (0.15 + w)]; }); add(L, MK.at(leaf, 0, 0.935, 0.01, 0.25, s > 0 ? 0.2 : PI - 0.35, 0.3), (x, y, z) => MK.mix('#4fae38', '#a9e35c', smooth(0.96, 1.09, y))); }
    },
    (L, c, pc) => { // stripes: a tiger
      for (const s of [-1, 1]) ear(L, 0.15, 0.2, c, pc, (g) => top(g, s * PI / 2, 1.49, -s * 0.55, 0.06));
      const N = 26, pts = []; for (let i = 0; i <= N; i++) { const v = i / N; pts.push([0.14 * Math.sin(v * 3.4), -0.5 + 0.1 * v + 0.44 * v * v, -0.38 - 0.34 * Math.sin(v * 1.9)]); }
      tail(L, pts, pts.map((p, i) => 0.052 + (i > N - 3 ? -0.016 * (i - N + 3) : 0)), (x, y, z) => { let b = 0, m = 9; pts.forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y, p[2] - z); if (d < m) { m = d; b = i; } }); return b > N - 5 || b % 7 > 4 ? pc : c; });
    },
    (L, c, pc) => { // spots: a cow
      for (const s of [-1, 1]) { ear(L, 0.115, 0.25, c, tint('#ff9db4', 0.1), (g) => top(g, s * PI / 2, 1.4, -s * 1.75, 0.1), 0.3); add(L, MK.tube([[s * 0.14, 0.735, 0.03], [s * 0.185, 0.84, 0.03], [s * 0.165, 0.93, 0.035]], [0.055, 0.042, 0.014], n(9, 6)), (x, y) => MK.mix('#cdbb98', '#fff6e2', smooth(0.74, 0.86, y))); }
      tail(L, [[0, -0.36, -0.4], [0.02, -0.33, -0.52], [0.06, -0.46, -0.6], [0.08, -0.6, -0.6]], [0.03, 0.024, 0.022, 0.022], c); add(L, MK.at(MK.ball(0.055, 0.09, 0.055, n(9, 6)), 0.085, -0.66, -0.6), pc);
    },
    (L, c, pc) => { // belly: a rabbit
      for (const s of [-1, 1]) ear(L, 0.105, 0.44, c, pc, (g) => top(g, s * PI / 2, 1.555, -s * 0.2, -0.05), s > 0 ? 0.75 : 0);
      const q = MK.noise(4); add(L, MK.at(MK.blob(n(14, 9), n(10, 7), (d) => { const k = 0.125 * (1 + 0.13 * q(d[0] * 3, d[1] * 3, d[2] * 3)); return [d[0] * k, d[1] * k, d[2] * k]; }), 0, -0.42, -0.45), pc);
    },
    (L, c, pc) => { // zigzag: a dragon
      const spike = (a, h, w) => { const y = 1.18 + Math.sin(a) * R, z = Math.cos(a) * R; const g = MK.blob(n(10, 7), n(9, 6), (d) => { const v = (d[1] + 1) / 2, k = Math.sqrt(Math.max(0, 1 - v)) * (0.25 + 0.75 * Math.min(1, v * 6)); return [d[0] * 0.042 * k * 1.3, v * h, d[2] * w * k + 0.03 * v * v]; }); return MK.at(g, 0, y - 0.8 - 0.02, z, -(a - PI / 2) * -1 * -1, 0, 0); };
      for (const [a, h, w] of [[1.05, 0.13, 0.1], [1.5, 0.2, 0.13], [2.0, 0.21, 0.135], [2.5, 0.18, 0.12]]) add(L, spike(a, h, w), pc);
      for (const [y, h] of [[0.92, 0.15], [0.62, 0.12]]) add(L, MK.at(MK.blob(n(10, 7), n(9, 6), (d) => { const v = (d[1] + 1) / 2, k = Math.sqrt(Math.max(0, 1 - v)) * (0.25 + 0.75 * Math.min(1, v * 6)); return [d[0] * 0.05 * k, v * h, d[2] * 0.1 * k]; }), 0, y - 0.8, -wide(y) + 0.02, -PI / 2), pc);
      tail(L, [[0, -0.5, -0.3], [0, -0.54, -0.5], [0.03, -0.52, -0.68], [0.07, -0.42, -0.8]], [0.16, 0.115, 0.07, 0.015], c);
      add(L, MK.at(MK.blob(8, 6, (d) => { const v = (d[1] + 1) / 2, k = Math.sqrt(Math.max(0, 1 - v)); return [d[0] * 0.04 * k, v * 0.11, d[2] * 0.08 * k]; }), 0, -0.44, -0.55, -0.6), pc);
    },
    (L, c, pc) => { // stars: antennae
      const star = []; for (let i = 0; i < 10; i++) { const a = PI / 2 + i * PI / 5, r = i % 2 ? 0.05 : 0.098; star.push([Math.cos(a) * r, Math.sin(a) * r]); }
      for (const s of [-1, 1]) { tail(L, [[s * 0.1, 0.755, 0.0], [s * 0.15, 0.89, 0.0], [s * 0.225, 0.99, 0.03]], [0.026, 0.017, 0.015], tint(c, -0.25)); add(L, MK.at(MK.slab(star, 0.05, 0.016), s * 0.245, 1.06, 0.035, -0.12, s * 0.2, -s * 0.25), pc); }
    }
  ];
  P.extras = (look) => { const k = clamp(look.p | 0, 0, EXTRA.length - 1); return once('x' + k + look.c + (k ? look.pc : ''), () => { const L = []; EXTRA[k](L, look.c, look.pc); return MK.join(L); }); };

  // ---------- the felt ----------
  P.soft = (m) => {
    const blink = m.userData.blink = { value: 0 };
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uBlink = blink;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vFeltN,vFeltV;').replace('#include <project_vertex>', '#include <project_vertex>\nvFeltN=transformedNormal;vFeltV=-mvPosition.xyz;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vFeltN,vFeltV;\nuniform float uBlink;')
        .replace('#include <map_fragment>', '#ifdef USE_MAP\nvec2 fu=vUv;if(uBlink>0.&&abs(fu.y-.719)<.064&&abs(abs(fu.x-.5)-.0379)<.031)fu.y=clamp(.71+(fu.y-.71)/(1.-uBlink*.9),.655,.783);\ndiffuseColor*=texture2D(map,fu);\ndiffuseColor.rgb*=mix(.72,1.,smoothstep(.0,.3,vUv.y));\n#endif')
        .replace('#include <fog_fragment>', '{float fe=1.-abs(dot(normalize(vFeltN),normalize(vFeltV)));gl_FragColor.rgb+=(diffuseColor.rgb*.55+.13)*fe*fe*fe*.62;}\n#include <fog_fragment>');
    };
    return m;
  };
  P.seams = (x, W, H2) => {
    x.save(); x.lineCap = 'round';
    for (const u of [0.25, 0.75]) { x.strokeStyle = 'rgba(30,16,56,.26)'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(u * W, H2); x.lineTo(u * W, H2 * 0.1); x.stroke(); x.strokeStyle = 'rgba(30,16,56,.34)'; x.lineWidth = 1.8; for (let y = H2 * 0.13; y < H2 * 0.97; y += H2 * 0.045) { x.beginPath(); x.moveTo(u * W - 4.5, y - 1.5); x.lineTo(u * W + 4.5, y + 1.5); x.stroke(); } }
    x.restore();
  };
  return P;
};
