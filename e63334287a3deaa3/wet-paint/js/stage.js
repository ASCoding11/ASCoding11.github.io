/*
 * Wet Paint: the stage (WP.stage). The plain room the character pages stand their figures in: a wall marked like a
 * height chart (a line every 10 cm, a number every 50), a floor, one warm key light with shadows, and a bench that is
 * hidden until someone sits. Colours come from the page's CSS variables (--wall, --floor, --rule, --bench).
 *
 *   var S = WP.stage(canvas)     -> { renderer, scene, camera, bench }
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, T = THREE, PI = Math.PI;
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }
  function css(n) { return getComputedStyle(document.documentElement).getPropertyValue(n).trim(); }

  WP.stage = function (canvas) {
    var renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.outputEncoding = T.sRGBEncoding; renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
    var scene = new T.Scene(); scene.background = lin(css('--wall'));
    var camera = new T.PerspectiveCamera(26, 1, 0.5, 80);
    scene.add(new T.HemisphereLight(lin('#dfe6ff'), lin('#f1dcc4'), 0.5));
    var key = new T.DirectionalLight(lin('#fff3e0'), 0.62);
    key.position.set(-4, 10, 9); key.target.position.set(0, 0.8, 0); key.castShadow = true;
    key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.02; key.shadow.radius = 7;
    var sc = key.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 5; sc.bottom = -2; sc.near = 1; sc.far = 30;
    scene.add(key, key.target);

    function chart() {                              // 4 m x 4 m of wall: a line every 10 cm, a number every 50
      var c = document.createElement('canvas'); c.width = c.height = 1024; var g = c.getContext('2d'), px = 256, y, cm;
      g.fillStyle = css('--wall'); g.fillRect(0, 0, 1024, 1024);
      for (cm = 10; cm <= 250; cm += 10) {
        y = 1024 - cm / 100 * px; var big = cm % 50 === 0;
        g.fillStyle = css('--rule'); g.globalAlpha = big ? 1 : 0.5; g.fillRect(0, y - (big ? 1.5 : 0.75), 1024, big ? 3 : 1.5);
      }
      g.globalAlpha = 1; g.fillStyle = '#b9ab8f'; g.font = '700 30px Nunito, system-ui, sans-serif'; g.textBaseline = 'bottom';
      for (cm = 50; cm <= 250; cm += 50) { y = 1024 - cm / 100 * px; g.fillText(String(cm), 20, y - 5); g.fillText(String(cm), 532, y - 5); }
      var t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.wrapS = T.RepeatWrapping; t.repeat.set(10, 2.5); t.anisotropy = 8;
      return t;
    }
    var wallTex = chart();
    // the wall and floor are unlit, so they are exactly the palette's colours; shadows are laid over them on their own planes
    var wall = new T.Mesh(new T.PlaneGeometry(40, 10), new T.MeshBasicMaterial({ map: wallTex }));       // above the chart's 4 m the wall is plain
    wall.position.set(0, 5, -0.75); scene.add(wall);
    var floor = new T.Mesh(new T.PlaneGeometry(40, 14), new T.MeshBasicMaterial({ color: lin(css('--floor')) }));
    floor.rotation.x = -PI / 2; floor.position.z = 6.25; scene.add(floor);
    var skirting = new T.Mesh(new T.BoxGeometry(40, 0.1, 0.03), new T.MeshBasicMaterial({ color: lin(css('--rule')) }));
    skirting.position.set(0, 0.05, -0.735); scene.add(skirting);
    var shade = new T.ShadowMaterial({ color: lin('#3a2a3c'), opacity: 0.2 });
    var floorShade = new T.Mesh(new T.PlaneGeometry(40, 14), shade);
    floorShade.rotation.x = -PI / 2; floorShade.position.set(0, 0.002, 6.25); floorShade.receiveShadow = true; scene.add(floorShade);
    var wallShade = new T.Mesh(new T.PlaneGeometry(40, 4), new T.ShadowMaterial({ color: lin('#3a2a3c'), opacity: 0.07 }));
    wallShade.position.set(0, 2, -0.748); wallShade.receiveShadow = true; scene.add(wallShade);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { wallTex.dispose(); wall.material.map = wallTex = chart(); });
    var bench = new T.Mesh(new T.BoxGeometry(1.5, 0.45, 0.44), new T.MeshLambertMaterial({ color: lin(css('--bench')) }));
    bench.castShadow = bench.receiveShadow = true; bench.visible = false; scene.add(bench);
    return { renderer: renderer, scene: scene, camera: camera, bench: bench };
  };
})();
