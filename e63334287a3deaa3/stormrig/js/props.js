/*
 * Things held in a hand (SR.Props): tools and the Wreckers' weapons, from one file (tools/rigs/props.py), all in one paint.
 * SR.Props.make('carbine') -> a mesh for actor.hold(): barrel +Z, up +Y, the origin where the right hand closes.
 */
(function () {
  'use strict';
  var T = THREE, Rig = SR.Rig, P = SR.Props = { ready: false }, geos = {}, defs = {}, mat = null;
  function cut(g, id, dx) { // the triangles of one plate, moved back to the origin
    var a = g.attributes, ix = g.index, map = {}, n = 0, idx = [], src = [], i, v, names = ['position', 'normal', 'uv', '_mat'];
    for (i = 0; i < ix.count; i++) { v = ix.getX(i); if (a._mat.getW(v) !== id) continue; if (map[v] === undefined) { map[v] = n++; src.push(v); } idx.push(map[v]); }
    var o = new T.BufferGeometry(); names.forEach(function (k) { var s = a[k], sz = s.itemSize, C = k === '_mat' ? Uint8Array : Float32Array, d = new C(n * sz); for (i = 0; i < n; i++) for (var c = 0; c < sz; c++) d[i * sz + c] = s.getComponent(src[i], c) - (k === 'position' && c === 0 ? dx : 0); o.setAttribute(k, new T.BufferAttribute(d, sz)); });
    o.setIndex(idx); o.computeBoundingSphere(); o.userData.keep = true; return o;
  }
  P.setup = function () {
    if (P.ready || !Rig.protos.props) return; P.ready = true; var R = Rig.protos.props, step = R.extra.step || 3; R.plates.forEach(function (p, i) { defs[p.name] = p; geos[p.name] = R.lods.map(function (g) { return cut(g, i, i * step); }); });
    mat = P.mat = Rig.material({ coat: false, dirt: .45, key: 'p', patch: SR.R.light, zones: { 0: { c: 0x5b3a22, r: .62, k: 0, w: .5, u: 0x8a6242 }, 1: { c: 0x2a2620, r: .9, k: 0, w: .3 }, 11: { c: 0x4d4435, r: .9, w: .2, u: 0x6a5f4c, p: 2 }, 2: { c: 0xb8431d, r: .5, k: 0 }, 10: { c: 0x8f9a86, r: .55, k: 0, w: 1, u: 0x3f3a35, p: 1 } } }); mat.userData.keep = true; mat.userData.u.uWet = SR.R.wet;
  };
  P.make = function (name, o) {
    P.setup(); o = o || {}; var d = defs[name], m = new T.Mesh(geos[name][o.far ? 1 : 0], o.mat || mat), u = m.userData; m.name = name; m.castShadow = true; m.receiveShadow = true;
    function pt(k) { if (!d[k]) return; var q = new T.Object3D(); q.position.fromArray(d[k]); m.add(q); u[k] = q; } pt('muzzle'); pt('gripL'); pt('tip'); if (d.butt) u.butt = d.butt; if (d.melee) u.melee = true; if (d.oneHand) u.oneHand = true; if (name === 'lance') u.hip = true; u.geos = geos[name]; return m;
  };
  SR.R.later.push(function (L, add) { if ((L.rigs || []).indexOf('props') >= 0) add(P.make('carbine')); });
  P.far = function (m, far) { var g = m.userData.geos; if (g) m.geometry = g[far ? 1 : 0]; };
  P.geo = function (name, far) { P.setup(); return geos[name][far ? 1 : 0]; };
})();
