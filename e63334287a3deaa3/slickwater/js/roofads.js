/* The adverts for the boards on the roofs (RP.RoofAds): twelve painted posters of our own firms on one sheet, assets/screens/roof.webp (tools/screens/roofs.js draws it).
 *   RP.RoofAds.material()     one lambert material for every board (one draw call for all of them if their quads share a geometry): each board stands in its firm's
 *                             own colour until the sheet has come, some seconds after the title; at night it is lit from its lamps
 *   RP.RoofAds.uv(i)          [u0, v0, u1, v1] of poster i (any whole number, it goes round); u0,v0 is the lower left corner. A poster is 3 : 1.
 *   RP.RoofAds.IDS            the firms, in the order of the sheet: hush coffee oops bank car fizz burger tap air hale stiff donut
 *   RP.RoofAds.board(i, w)    a finished plane w metres wide and w / 3 high, for a try or a single board (facing +z, the middle at 0) */
(function () {
  'use strict';
  var RP = window.RP = window.RP || {}, T = window.THREE, mat = null, tex = null, asked = false, A = RP.RoofAds = {}, was = -1;
  A.IDS = ['hush', 'coffee', 'oops', 'bank', 'car', 'fizz', 'burger', 'tap', 'air', 'hale', 'stiff', 'donut'];
  A.uv = function (i) { i = (i % 12 + 12) % 12; var x = i % 2 * 1024, y = Math.floor(i / 2) * 341; return [(x + 2) / 2048, 1 - (y + 338) / 2048, (x + 1022) / 2048, 1 - (y + 2) / 2048]; };
  function fetchIt() {
    if (asked) return; asked = true;
    RP.sys.later('roof boards', function () {
      return fetch('assets/screens/roof.webp?v=1').then(function (r) { if (!r.ok) throw new Error(r.status); return r.blob(); }).then(function (b) { var low = RP.R && RP.R.qname === 'low', o = { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }; if (low) { o.resizeWidth = o.resizeHeight = 1024; o.resizeQuality = 'high'; } return createImageBitmap(b, o); }).then(function (im) {
        tex.dispose(); tex.image = im; tex.needsUpdate = true; if (RP.Squeeze) return RP.Squeeze.settle(tex, 'c');   // (another size: the card needs a new one)
      }).catch(function (e) { console.warn('roof boards', e); });
    }, 5);
  }
  A.material = function () {
    if (mat) return mat; var c = document.createElement('canvas'), g; c.width = 64; c.height = 192; g = c.getContext('2d');   // the plain colours, laid out like the sheet
    ['#c49411', '#8a5741', '#7eac97', '#3d5c82', '#ac886e', '#d76746', '#d58432', '#87c0d9', '#f1b08a', '#343442', '#c8a598', '#e78ea2'].forEach(function (k, i) { g.fillStyle = k; g.fillRect(i % 2 * 32, Math.floor(i / 2) * 32, 32, 32); });
    tex = new T.Texture(c); tex.flipY = true; tex.encoding = T.sRGBEncoding; tex.anisotropy = RP.R && RP.R.aniso || 4; tex.needsUpdate = true;
    mat = new T.MeshLambertMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0 }); fetchIt(); return mat;
  };
  A.board = function (i, w) { var g = new T.PlaneGeometry(w, w / 3), q = A.uv(i), a = g.attributes.uv; a.setXY(0, q[0], q[3]); a.setXY(1, q[2], q[3]); a.setXY(2, q[0], q[1]); a.setXY(3, q[2], q[1]); return new T.Mesh(g, A.material()); };
  RP.sys.add('roofads', { order: 90, frame: function () { if (!mat || RP.night === was) return; was = RP.night || 0; mat.emissiveIntensity = 0.16 * was; } });
  A.info = function () { return { asked: asked, there: !!(tex && tex.image && tex.image.width > 64) }; };
})();
