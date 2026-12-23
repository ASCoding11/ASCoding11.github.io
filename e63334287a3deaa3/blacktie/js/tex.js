/*
 * The two small code-made textures the effects borrow (RP.tex), the wind's clock, and the dissolve near the camera:
 *   blob   a soft round spot (contact shadows, smoke, dust)
 *   hole   a bullet-hole / scorch decal
 * The town and the land have their own materials (maptex.js, landmat.js, over the photographed surfaces in scans.js),
 * and so do the plants (flora.js).
 */
(function () {
  'use strict';
  var T = THREE, TEX = RP.tex = {};
  RP.mat = RP.mat || {};
  RP.windU = { value: 0 };   // seconds, moved on every frame by main.js: whatever sways in the wind reads it

  function canvas(n) { var c = document.createElement('canvas'); c.width = c.height = n; return c; }
  function tex(c, srgb) {
    var t = new T.CanvasTexture(c); t.anisotropy = RP.R.aniso || 4;
    if (srgb) t.encoding = T.sRGBEncoding;
    t.needsUpdate = true; return t;
  }
  RP.buildTextures = function () {
    // a soft round spot
    var bc = canvas(64), bx = bc.getContext('2d'), gr = bx.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.5, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    bx.fillStyle = gr; bx.fillRect(0, 0, 64, 64);
    TEX.blob = tex(bc, false);
    // a bullet hole
    var dc = canvas(64), dx = dc.getContext('2d'), dg = dx.createRadialGradient(32, 32, 0, 32, 32, 30);
    dg.addColorStop(0, 'rgba(20,18,16,1)'); dg.addColorStop(0.18, 'rgba(40,36,32,0.95)'); dg.addColorStop(0.3, 'rgba(90,84,76,0.6)'); dg.addColorStop(1, 'rgba(120,110,100,0)');
    dx.fillStyle = dg; dx.fillRect(0, 0, 64, 64);
    TEX.hole = tex(dc, true);
  };

  // a dithered dissolve for whatever is between a and b metres from the camera (needs vViewPosition): the thin things
  // a third-person camera ends up among (pergola beams, railings, lamp posts; maptex.js)
  RP.NEAR_FADE_GLSL = function (a, b) {
    return '{ float ign = fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715)))); if (ign > smoothstep(' + a.toFixed(2) + ', ' + b.toFixed(2) + ', length(vViewPosition))) discard; }';
  };
})();
