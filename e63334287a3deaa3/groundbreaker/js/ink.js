/*
 * The drawing style (GB.Ink). It is in the materials, not laid over the picture:
 *
 *   light falls in one hard step. Where it turns to shade the edge breaks up into slanting pen strokes, fixed to the thing itself, so they
 *   move with it and never crawl over the screen. Shade is a colour (violet by day), not a darker version of the light side
 *   lines round things and along their edges are drawn from depth in the last pass (render.js)
 *   whole things are pale and clean; the inside of anything broken is raw umber and rust, the one colour the town never uses
 *
 * GB.Ink.wrap(material, {local: strokes fixed to the model, not the world; amp: GLSL, how ragged the edge of the shade is; head: GLSL, albedo: GLSL that may change diffuseColor; key}) turns any Lambert material
 * into this. GB.Ink.uni: the shared uniforms (set by R.setAtmos).
 */
(function () {
  'use strict';
  var T = THREE, I = GB.Ink = { uni: { uSunK: { value: 1 }, uLit: { value: new T.Color(1.08, 1.03, .95) }, uShade: { value: new T.Color(.45, .43, .66) }, uSkyF: { value: new T.Color(.1, .12, .16) }, uInkT: { value: 0 } } };
  I.wrap = function (m, o) {
    o = o || {}; m.onBeforeCompile = function (sh) {
      for (var k in I.uni) sh.uniforms[k] = I.uni[k]; if (o.uniforms) for (k in o.uniforms) sh.uniforms[k] = o.uniforms[k];
      sh.vertexShader = 'varying vec3 vWp; varying vec3 vHp;\n' + (o.vhead || '') + '\n' + sh.vertexShader.replace('#include <project_vertex>', ['#include <project_vertex>', '{ vec4 wpq = vec4(transformed, 1.0);', '#ifdef USE_INSTANCING', ' wpq = instanceMatrix * wpq;', '#endif', ' vWp = (modelMatrix * wpq).xyz; vHp = ' + (o.local ? 'position * ' + (o.local === true ? '1.0' : o.local.toFixed(3)) : 'vWp') + '; }', o.vmain || ''].join('\n'));
      sh.fragmentShader = ['varying vec3 vWp; varying vec3 vHp; uniform float uSunK; uniform vec3 uLit; uniform vec3 uShade; uniform vec3 uSkyF; float gK = 0.0; vec3 gGlow = vec3(0.0);', o.head || ''].join('\n') + '\n' + sh.fragmentShader
        .replace('#include <lights_lambert_pars_fragment>', T.ShaderChunk.lights_lambert_pars_fragment.replace('vec3 irradiance = dotNL * directLight.color;', 'vec3 irradiance = dotNL * directLight.color; gK += dotNL * max(directLight.color.r, max(directLight.color.g, directLight.color.b)) * uSunK;'))
        .replace('#include <map_fragment>', '#include <map_fragment>\n' + (o.albedo || ''))
        .replace(/vec3 outgoingLight = [^;]+;/, [
          // pen strokes: slanting lines about 7 cm apart near by, wider far off so that they never turn to grey noise
          'float hd = length(vViewPosition), hs = ' + (o.stroke || 14).toFixed(1) + ' / exp2(floor(log2(max(hd, 3.0) / 3.0)));',
          'float hv = fract((vHp.x * 0.62 + vHp.y + vHp.z * 0.62) * hs), stroke = abs(hv - 0.5) * 2.0;',
          'float lit = smoothstep(0.0, max(0.05, fwidth(gK) * 1.2), gK - 0.13 - stroke * ' + (o.amp || (o.local ? '0.2' : '0.05')) + ');',
          'vec3 wn = inverseTransformDirection(normalize(normal), viewMatrix);',
          'vec3 outgoingLight = diffuseColor.rgb * mix(uShade * (0.86 + 0.2 * wn.y), uLit, lit) + diffuseColor.rgb * uSkyF * max(wn.y, 0.0) + totalEmissiveRadiance + gGlow;'].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'gb-ink-' + (o.key || '') + (o.local ? 'l' + o.local : 'w') + (o.stroke || ''); }; return m;
  };
  I.plain = function (hex, o) { return I.wrap(new T.MeshLambertMaterial(Object.assign({ color: GB.col(hex) }, o || {})), {}); };
  I.vcol = function (o) { return I.wrap(new T.MeshLambertMaterial(Object.assign({ vertexColors: true }, o || {})), { key: 'v' }); };
  // a person: the painted atlas, and for a hero the costume that comes to pieces (uTear 0..1: cloth gives way to the dark shirt under it, ragged at the edge)
  I.person = function (m, hair) {
    var n = new T.MeshLambertMaterial({ map: m.map, side: m.side }); n.userData.u = { uTear: { value: 0 }, uTint: { value: new T.Color(1, 1, 1) }, uHurt: { value: 0 } }; if (hair) { n.alphaTest = .4; n.side = T.DoubleSide; }
    return I.wrap(n, { local: true, stroke: 34, uniforms: n.userData.u, key: hair ? 'h' : 'p', vhead: hair ? '' : 'attribute vec4 _mat; varying vec4 vMat;', vmain: hair ? '' : 'vMat = _mat;', head: hair ? 'uniform vec3 uTint;' : ['varying vec4 vMat; uniform float uTear; uniform vec3 uTint; uniform float uHurt;',
      'float th(vec3 p){ return fract(sin(dot(p, vec3(127.1, 311.7, 74.7))) * 43758.5453); }', 'float tn(vec3 p){ vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(mix(th(i), th(i + vec3(1,0,0)), f.x), mix(th(i + vec3(0,1,0)), th(i + vec3(1,1,0)), f.x), f.y), mix(mix(th(i + vec3(0,0,1)), th(i + vec3(1,0,1)), f.x), mix(th(i + vec3(0,1,1)), th(i + vec3(1,1,1)), f.x), f.y), f.z); }'].join('\n'),
      albedo: hair ? 'diffuseColor.rgb *= uTint;' : ['if (uTear > 0.0 && vMat.x < 0.5) { float q = tn(vHp * vec3(9.0, 6.0, 9.0)) * 0.62 + tn(vHp * vec3(31.0, 17.0, 31.0)) * 0.38, e = q - 1.0 + uTear;',
        ' if (e > 0.0) diffuseColor.rgb = vec3(0.035, 0.028, 0.055); else if (e > -0.035) diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.8, 0.62), 0.6); }',
        'if (uHurt > 0.0) { float s = tn(vHp * 13.0 + 7.0); diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.24, 0.17, 0.14), uHurt * smoothstep(0.52, 0.6, s) * 0.55); }', 'diffuseColor.rgb *= uTint;'].join('\n') });
  };
})();
