/* The sea (GB.Water): flat, drawn: two blues, moving strokes of light, a white edge where it meets the sand. Water.build({z}) everything south of that line. height(x, z) */
(function () {
  'use strict';
  var T = THREE, W = GB.Water = { on: false, y: -.7, z: -1e9 }, m = null, u = { uWt: { value: 0 }, uEdge: { value: 0 }, uDeep: { value: new T.Color() }, uShal: { value: new T.Color() } };
  W.build = function (o) { W.on = true; W.z = o.z; u.uEdge.value = o.z; var a = GB.R.atmos, s = a.sea || {}; u.uDeep.value.copy(GB.col(s.deep || '#136c96')); u.uShal.value.copy(GB.col(s.shallow || '#3fc0bd'));
    var mat = GB.Ink.wrap(new T.MeshLambertMaterial(), { key: 'sea', stroke: 5, uniforms: u, head: 'uniform float uWt; uniform float uEdge; uniform vec3 uDeep; uniform vec3 uShal; float wh(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 45758.5453); } float wn2(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(wh(i), wh(i + vec2(1,0)), f.x), mix(wh(i + vec2(0,1)), wh(i + vec2(1,1)), f.x), f.y); }',
      albedo: 'float d = uEdge - vWp.z, far = length(fwidth(vWp.xz)); vec3 c = mix(uShal, uDeep, smoothstep(6.0, 90.0, d + wn2(vWp.xz * 0.03) * 30.0)); vec2 q = vWp.xz * vec2(0.055, 0.17); float n = wn2(q + vec2(uWt * 0.25, uWt * 0.32)) * 0.62 + wn2(q * 2.7 - vec2(uWt * 0.4, -uWt * 0.2)) * 0.38; float k = 1.0 - smoothstep(0.6, 5.0, far); c = mix(c, c * 0.80, step(n, 0.36) * k); c = mix(c, c * 1.22 + 0.05, step(0.60, n) * k); c = mix(c, vec3(0.97, 0.98, 0.95), step(0.735, n) * k); float w = 3.0 + 2.2 * sin(uWt * 0.8 + vWp.x * 0.02) + wn2(vec2(vWp.x * 0.25, uWt * 0.6)) * 3.0; c = mix(c, vec3(1.0), step(d, w) + step(abs(d - w - 4.5), 0.35 + 0.5 * wn2(vWp.xz * 0.5))); diffuseColor.rgb = c;' });
    var g = new T.PlaneGeometry(9000, 4500); g.rotateX(-Math.PI / 2); m = new T.Mesh(g, mat); m.position.set(0, W.y, o.z - 2250); m.receiveShadow = false; m.renderOrder = 5; GB.R.scene.add(m); };
  W.height = function (x, z) { return z < W.z ? W.y : -1e9; }; W.update = function (dt) { u.uWt.value += dt; };
  W.show = function (on) { if (m) m.visible = on; };
  W.clear = function () { W.on = false; if (m) { GB.R.scene.remove(m); m.geometry.dispose(); m.material.dispose(); m = null; } };
})();
