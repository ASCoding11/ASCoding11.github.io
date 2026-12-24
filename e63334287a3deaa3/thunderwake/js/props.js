/*
 * Things held in a hand, worn or broken off (TW.Props), from one file made by tools/world/props.py.
 * TW.Props.make('axe') -> a group for actor.hold(): along +Z out past the thumb, edge +Y, the origin where the right hand closes.
 * TW.Props.geo(name) -> { geo, mat, node } for instancing. TW.Props.glow is how bright the hammer's silver is.
 */
(function () {
  'use strict';
  var T = THREE, P = TW.Props = { glow: { value: .06 }, info: {} }, parts = {}, mat = null, hot = null, wait = null;
  P.load = function (prog) {
    return wait || (wait = Promise.all([TW.Mat.load(), fetch('assets/world/props.json').then(function (r) { return r.json(); }), TW.Chars.decoder().then(function () { return new Promise(function (ok, no) { var l = new T.GLTFLoader(); l.setMeshoptDecoder(window.MeshoptDecoder); l.load('assets/world/props.glb', ok, undefined, no); }); })]).then(function (a) {
      P.info = a[1]; mat = P.mat = TW.Mat.world({ held: true }); hot = P.hot = TW.Mat.world({ held: true, glow: P.glow }); mat.userData.keep = hot.userData.keep = true;
      a[2].scene.traverse(function (o) { if (!o.isMesh) return; var m = /^dyn_(\w+?)(?:~(\d))?$/.exec(o.name.replace(/[^\w~]/g, '')); if (!m) return; o.geometry.userData.keep = true; o.geometry.computeBoundingSphere(); (parts[m[1]] = parts[m[1]] || [])[+(m[2] || 0)] = o; }); if (prog) prog(1);
    }));
  };
  P.make = function (name, o) {
    o = o || {}; var src = parts[name], d = P.info[name] || {}, g = new T.Group(), u = g.userData, m = new T.Mesh(src[0].geometry, o.mat || (/^(hammer|belt|cuff)$/.test(name) ? hot : mat)); m.position.copy(src[0].position); m.scale.copy(src[0].scale); m.castShadow = true; m.receiveShadow = true; g.name = name; g.add(m); u.mesh = m; u.src = src; u.keep = true;
    ['muzzle', 'tip', 'gripL'].forEach(function (k) { if (!d[k]) return; var q = new T.Object3D(); q.position.fromArray(d[k]); g.add(q); u[k] = q; }); u.melee = !!d.melee; u.oneHand = !!d.oneHand; return g;
  };
  P.add = function (name, o) { o.geometry.userData.keep = true; if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); parts[name] = [o]; };   // a piece of a map, to be thrown
  P.far = function (g, far) { var u = g.userData, s = u.src && u.src[far ? 1 : 0]; if (s) { u.mesh.geometry = s.geometry; u.mesh.position.copy(s.position); u.mesh.scale.copy(s.scale); } };
  P.src = function (name, far) { var s = parts[name]; return s[far && s[1] ? 1 : 0]; };
})();
