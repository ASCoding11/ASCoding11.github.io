/*
 * The buildings' walls (RP.Facade): one material draws every facade in the city, 27 styles from brownstone to glass tower.
 *
 * A wall is one flat rectangle (worker.js). Everything on it is worked out per pixel, in metres, so it is sharp at any
 * distance and costs no geometry: how many bays fit the facade, the windows sunk into the wall (the edges of the opening
 * are really looked into, and shaded), frames and glazing bars, blinds, a room behind the glass, stone lintels and sills,
 * band courses, brick or stone from the scans (assets/tex), the cornice, shop fronts with a sign from the atlas. Glass
 * mirrors the sky and the buildings across the street (light.js). Every edge is worked out as the share of the pixel it
 * covers, so far-off facades turn into their true average instead of shimmering.
 *
 * On old walls: soot, brick laid again, graffiti, posters, an intercom and a house number by the door, all from the last layer of
 * the scans (marks, scans.js). tests/light-styles.js draws one wall of every style.
 *
 * The styles are the table F.STYLES: change a look there. Colours are eight a style; the tile's tint picks one.
 */
(function () {
  'use strict';
  var T = THREE, R = RP.R, F = RP.Facade = {};
  // bay: metres from window to window · w h sill: the window and how high it sits in its floor · dep: how deep it is set
  // type: 0 no window, 1 sash, 2 divided, 3 factory sash, 4 ribbon, 5 curtain wall, 6 large panes, 7 church
  // px py: panes across and up · lint: 0 none 1 flat stone 2 hood 3 arch 4 soldier course, lh its height · sill: stone sill
  // span: between floors 0 wall 1 dark panel (piers run up) 2 glass · tex: scan · belt: a band every n floors, bh its height
  // f0: how much the glass mirrors · bl: share of blinds drawn · ac: share of windows with an air conditioner · jw jh: stone
  // joints · edge: blank wall at the corners · par: parapet (m) · cor: 0 none 1 metal cornice 2 stone 3 coping, ch height
  // base: street floor without shops: 0 plain 1 house door 2 stone lobby 3 glass lobby 4 loading doors
  var D = { bay: 2, w: 1, h: 1.7, sill: 0.8, dep: 0.14, type: 1, px: 1, py: 2, lint: 1, lh: 0.22, sills: 1, span: 0, tex: 'brick', belt: 0, bh: 0.2, f0: 0.07, bl: 0.5, ac: 0, jw: 0, jh: 0, edge: 0.35, rough: 0.9, par: 0.9, cor: 0, ch: 0.5, base: 1, metal: 0 };
  function st(o, wall, trim, dark) { var s = {}; for (var k in D) s[k] = o[k] == null ? D[k] : o[k]; s.wall = wall.split(' '); s.trim = trim.split(' '); s.dark = dark.split(' '); return s; }
  var STONE = '#cbbfa6 #b9ab90 #d8cfba #c4b79e #a99b82 #d2c6ae #bdb096 #cfc4ad', BLACK = '#191b1c #23211f #2a2c2d #1c2420 #302a26 #17191c #26292c #202020';
  F.STYLES = [
    /* 0 tenement   */ st({ bay: 1.9, w: 0.95, h: 1.72, sill: 0.72, lint: 2, lh: 0.32, tex: 'brick', ac: 0.22, cor: 1, ch: 1.0, bl: 0.6 }, '#8c4b3a #9c5a44 #7a3b30 #a9705a #b58a68 #8a5846 #6e3a30 #b7a184', '#cbbd9c #b5a588 #8a5a48 #d6ccb6 #ddd5c4 #a39374 #6d4c3e #c8b99e', '#3c4a3e #4a3029 #262a2b #57473a #2c3a34 #3a2a24 #6f6a5c #1f2223'),
    /* 1 brownstone */ st({ bay: 1.95, w: 1.05, h: 1.95, sill: 0.62, dep: 0.17, lint: 2, lh: 0.34, tex: 'stone', cor: 1, ch: 0.85, ac: 0.12, bl: 0.6, belt: 1, bh: 0.1 }, '#6d4a3b #7a5242 #5f4035 #83604d #8b6a55 #70503f #917259 #79594a', '#654436 #735040 #573a30 #7b5947 #82634f #694a3a #896b53 #70523f', '#2b2320 #35281f #1f2223 #4a382c #2a2a28 #3d2f27 #26211e #433227'),
    /* 2 cast iron  */ st({ bay: 2.15, w: 1.68, h: 2.65, sill: 0.62, dep: 0.38, lint: 3, lh: 0.3, tex: 'stucco', cor: 1, ch: 1.35, belt: 1, bh: 0.42, rough: 0.55, edge: 0.3, bl: 0.3, base: 2 }, '#d6d0c1 #e2ded4 #bcc2bd #c5b89f #909b94 #d1c8b3 #a5a294 #46524f', '#cdc6b5 #d9d4c8 #b0b7b1 #b9ab90 #86918a #c6bca4 #999685 #3d4946', BLACK),
    /* 3 loft       */ st({ bay: 3.1, w: 2.45, h: 2.15, sill: 0.8, dep: 0.24, type: 1, px: 3, py: 2, lint: 1, lh: 0.28, tex: 'brickbuff', belt: 3, bh: 0.35, cor: 2, ch: 1.1, edge: 0.6, bl: 0.35, base: 2 }, '#b7a386 #8f5b47 #a8947a #744636 #c2b196 #997a61 #80695a #ae8d70', STONE, '#2a3330 #3a3630 #23282a #4a4438 #1f2422 #38302a #55584f #2b2b2b'),
    /* 4 prewar     */ st({ bay: 2.75, w: 1.25, h: 1.62, sill: 0.8, dep: 0.16, type: 2, px: 3, py: 4, lint: 0, sills: 1, tex: 'brickbuff', belt: 5, bh: 0.35, cor: 2, ch: 0.95, ac: 0.2, base: 2, edge: 0.7 }, '#a67a5d #8d5b48 #b59879 #7b4b3d #be a688 #98694f #ac896a #704639'.replace('#be a688', '#bea688'), STONE, '#2a2a28 #3a3d3a #4a463e #242628 #5a5a54 #302c28 #1e2020 #43403a'),
    /* 5 limestone  */ st({ bay: 2.15, w: 1.2, h: 1.95, sill: 0.8, dep: 0.3, type: 1, lint: 1, lh: 0.25, tex: 'stone', jw: 1.5, jh: 0.62, belt: 4, bh: 0.45, cor: 2, ch: 1.35, edge: 0.8, rough: 0.8, bl: 0.4, base: 2 }, '#c6baa1 #d1c7b1 #bab097 #ccc0a8 #b2a68d #d7ceba #c0b59c #aa9e87', '#cfc4ad #d9d0bc #c4baa3 #d5cab3 #bdb199 #dfd7c4 #cabfa7 #b5a992', '#3a4038 #2b2c2b #4b4a40 #22262a #55503f #2f3a36 #1e2022 #3a332c'),
    /* 6 deco       */ st({ bay: 1.95, w: 1.2, h: 1.85, sill: 0.8, dep: 0.26, type: 1, lint: 0, sills: 0, span: 1, tex: 'stone', jw: 0, jh: 0.75, cor: 3, ch: 1.4, edge: 1.0, rough: 0.8, bl: 0.4, base: 2 }, '#c5b699 #bcab8d #a88e71 #cdc1a7 #9d7d63 #b1a389 #8f6d57 #c7bca5', STONE, '#4a4c4a #55483a #3a3f42 #5c5a50 #2e3336 #6a5a48 #41454a #37302a'),
    /* 7 postwar    */ st({ bay: 3.5, w: 2.15, h: 1.42, sill: 0.92, dep: 0.1, type: 6, px: 3, py: 1, lint: 0, sills: 1, tex: 'brickbuff', cor: 3, ch: 0.35, edge: 0.5, ac: 0.55, base: 3, bl: 0.6 }, '#d5d1c7 #b7b2a6 #a3745d #8f604d #c2b299 #9c8a75 #d9d5cd #805b4d', '#bdb8ad #aaa598 #b5a48f #a3917d #c9bda6 #958a7a #c4c0b6 #96796a', '#9a9d9c #6a6d6c #3a3c3d #b4b4ae #505350 #82827c #2c2e30 #747068'),
    /* 8 project    */ st({ bay: 3.0, w: 1.5, h: 1.3, sill: 0.95, dep: 0.1, type: 6, px: 2, py: 2, lint: 0, sills: 1, tex: 'brick', cor: 3, ch: 0.3, edge: 0.8, ac: 0.3, base: 0, bl: 0.55 }, '#8b5544 #945d49 #7f4c3d #9a6751 #875240 #905b49 #a06c54 #7c4c40', '#a99c88 #9c8f7d #b5a996 #8f8474 #a4977f #b0a48f #988b78 #ada08b', '#c4c2b8 #8f908c #55584f #b0aca0 #6f726c #d0cec4 #7a7a74 #a09c90'),
    /* 9 intl       */ st({ bay: 1.45, w: 1.33, h: 2.55, sill: 0.55, dep: 0.13, type: 5, px: 1, py: 1, lint: 0, sills: 0, span: 1, tex: 'stucco', edge: 0.1, rough: 0.42, metal: 0.6, cor: 0, f0: 0.14, bl: 0.35, base: 3, par: 0.4 }, '#202327 #2b2824 #3a3b3b #4a4945 #24292d #584f46 #303538 #74746f', '#2a2e32 #35312c #454646 #565550 #2f353a #655b50 #3b4145 #83837d', '#14181b #1f1c18 #22272a #2a2a28 #161c20 #2e2822 #1d2225 #2d3032'),
    /* 10 punched   */ st({ bay: 1.85, w: 1.22, h: 1.75, sill: 0.8, dep: 0.2, type: 6, px: 1, py: 1, lint: 0, sills: 0, tex: 'stone', jw: 1.85, jh: 1.2, edge: 0.6, rough: 0.45, cor: 0, f0: 0.13, bl: 0.35, base: 2, par: 0.6 }, '#9b8a7e #8b8c8b #b0a69a #7e7370 #a2998f #bfb7a9 #706b67 #937f78', '#a7968a #979897 #bbb1a5 #8a7f7b #ada49a #cac2b4 #7c7672 #9f8b84', '#22262a #2b2c2e #1c2226 #30302e #262b30 #1f2224 #34302c #20262b'),
    /* 11 glass     */ st({ bay: 1.55, w: 1.5, h: 2.75, sill: 0.35, dep: 0.03, type: 5, px: 1, py: 1, lint: 0, sills: 0, span: 2, tex: 'stucco', edge: 0.02, rough: 0.35, metal: 0.7, cor: 0, f0: 0.24, bl: 0.22, base: 3, par: 0.3 }, '#a3adb2 #8a969d #b9c1c5 #67747c #c6cbce #929da3 #566067 #adb5b9', '#8fb0bb #9cb8a6 #b2b4b6 #6c96b2 #c6c8c6 #ab9b84 #7b91aa #8aa298', '#3a474e #37484a #434c52 #2d3f4a #4c5558 #34454b #3b4650 #454f52'),
    /* 12 condo     */ st({ bay: 3.2, w: 2.35, h: 2.2, sill: 0.5, dep: 0.2, type: 6, px: 2, py: 1, lint: 0, sills: 0, tex: 'brickbuff', cor: 3, ch: 0.3, edge: 0.5, f0: 0.11, bl: 0.4, base: 3 }, '#6c6b69 #8b6b59 #b3aca0 #4c4c4e #9b8c7b #c6c2ba #7b5749 #a5a098', '#7a7977 #9a7a67 #c0b9ad #5a5a5c #a99a89 #d2cec6 #8a6556 #b2ada5', '#1e2022 #2a2c2e #34363a #17191b #403c38 #25282b #1b1e20 #2e3032'),
    /* 13 civic     */ st({ bay: 3.4, w: 1.45, h: 2.75, sill: 0.9, dep: 0.48, type: 2, px: 2, py: 4, lint: 2, lh: 0.45, tex: 'stone', jw: 1.8, jh: 0.75, cor: 2, ch: 1.6, belt: 2, bh: 0.5, edge: 1.2, rough: 0.8, bl: 0.25, base: 2 }, '#ccc2ae #d6cdba #c0b6a1 #b7ad99 #d9d2c2 #c7bca6 #aea48f #d1c8b5', '#d4cbb8 #ded6c4 #c9c0ac #c0b6a3 #e0d9ca #cfc5b0 #b8ae9a #d8d0be', '#2c302e #3a3630 #26282a #444037 #1f2424 #35302a #4a4c46 #222526'),
    /* 14 church    */ st({ bay: 4.6, w: 1.5, h: 5.2, sill: 2.4, dep: 0.5, type: 7, px: 2, py: 5, lint: 3, lh: 0.4, tex: 'ashlar', cor: 2, ch: 0.7, edge: 1.2, bl: 0, base: 0, par: 0.6 }, '#8b8072 #7c6d5f #9b9184 #6e5648 #aea391 #857a6c #625a50 #a1978a', '#a3988a #94867a #b0a698 #84695a #c0b5a3 #9c9184 #797066 #b4aa9d', '#2a1f1a #35261d #1f1c1a #3a2f26 #2c2420 #241f1c #40322a #1c1a19'),
    /* 15 industrial*/ st({ bay: 3.7, w: 2.75, h: 2.4, sill: 0.95, dep: 0.24, type: 3, px: 6, py: 5, lint: 3, lh: 0.3, tex: 'brickold', cor: 3, ch: 0.45, edge: 0.6, bl: 0.1, base: 4, par: 0.7 }, '#8d5c48 #9a6b52 #774a3c #a7846b #b3a48f #6d5d53 #bfb5a4 #7f6c5f', '#a08f7a #8d6a54 #9a8b78 #b4a28b #bfb29e #847566 #cbc2b2 #8f7f70', '#3a4a42 #55584f #2b2f2e #6a6a5c #4a3a2e #394246 #7a7468 #24282a'),
    /* 16 school    */ st({ bay: 4.4, w: 3.3, h: 2.35, sill: 0.95, dep: 0.24, type: 2, px: 6, py: 4, lint: 1, lh: 0.3, tex: 'brickbuff', cor: 2, ch: 0.8, edge: 1.0, bl: 0.55, base: 0, belt: 0 }, '#a6785a #9c6c53 #b58d6c #8b5c49 #c1a687 #7e5c4d #ae9378 #94715c', STONE, '#4a5a50 #6a5a48 #3a4448 #7a7060 #2f3a36 #55483a #8a8474 #36302a'),
    /* 17 theatre   */ st({ bay: 3.2, w: 1.2, h: 2.1, sill: 0.9, dep: 0.24, type: 1, lint: 2, lh: 0.35, tex: 'brickbuff', cor: 2, ch: 1.2, belt: 2, bh: 0.4, edge: 1.4, bl: 0.6, base: 2 }, '#c2ae8b #b79a75 #a7886b #cfc1a3 #90715a #c7b697 #9b8469 #b29f81', STONE, '#2a2420 #3a2c24 #1f1f1e #4a3a2c #2f2a24 #44382e #26221f #35302a'),
    /* 18 taxpayer  */ st({ bay: 3.0, w: 1.9, h: 1.6, sill: 0.8, dep: 0.12, type: 6, px: 2, py: 2, lint: 0, sills: 1, tex: 'brick', cor: 3, ch: 0.45, edge: 0.4, bl: 0.5, base: 0, par: 0.8 }, '#af a591 #8f604c #c2baac #7b7369 #a48060 #cdc7bd #705b50 #968878'.replace('#af a591', '#afa591'), STONE, BLACK),
    /* 19 ribbon    */ st({ bay: 1.45, w: 1.45, h: 1.72, sill: 0.95, dep: 0.1, type: 4, px: 1, py: 1, lint: 0, sills: 1, tex: 'brickbuff', cor: 3, ch: 0.35, edge: 0.3, f0: 0.1, bl: 0.45, base: 3, rough: 0.7 }, '#c7c4bc #b3b1ab #a8a399 #d3d1cb #8f8d89 #bfb7a7 #99958f #b6ae9f', '#b5b2aa #a19f99 #96918a #c2c0ba #7f7d79 #ada595 #88847e #a49c8d', '#5a5e60 #787c7d #3b3f41 #8e9190 #4a4c4c #2f3335 #6a665e #a2a4a2'),
    /* 20 concrete  */ st({ bay: 2.5, w: 1.62, h: 1.75, sill: 0.85, dep: 0.52, type: 6, px: 1, py: 1, lint: 0, sills: 0, tex: 'concrete', jw: 0, jh: 0, cor: 3, ch: 0.4, edge: 0.5, bl: 0.4, base: 0, par: 0.7 }, '#9b968d #a7a196 #8c877e #b2ac a0 #7e7a72 #9f998d #bdb7ad #918b81'.replace('#b2ac a0', '#b2aca0'), '#a5a097 #b1ab a0 #969188 #bcb6aa #88847c #a9a397 #c7c1b7 #9b958b'.replace('#b1ab a0', '#b1aba0'), '#26292b #33312e #1f2326 #3c3a36 #2a2d30 #45423c #1c2022 #383a3b'),
    /* 21 hotel     */ st({ bay: 3.8, w: 1.95, h: 1.5, sill: 0.85, dep: 0.16, type: 6, px: 2, py: 1, lint: 0, sills: 1, tex: 'brickbuff', cor: 3, ch: 0.4, edge: 0.7, ac: 0.9, base: 3, f0: 0.1, bl: 0.75 }, '#ae9983 #907c6b #c2b7a7 #9f9488 #cdc6ba #7c6c61 #b6a792 #979088', '#bba690 #9e8a79 #cec3b3 #aca195 #d8d1c5 #8a7a6f #c2b39e #a49d95', '#2c2a28 #3b3733 #25282a #4a453e #1f2122 #55504a #302c28 #282c2f'),
    /* 22 rowhouse  */ st({ bay: 2.05, w: 0.98, h: 1.68, sill: 0.7, dep: 0.11, type: 2, px: 3, py: 4, lint: 1, lh: 0.2, tex: 'brick', cor: 1, ch: 0.6, ac: 0.08, bl: 0.5 }, '#8f5040 #9b5b49 #804438 #a76850 #b17a60 #855240 #c5b59e #6d3e34', '#c9bda6 #b8a98f #d5cab6 #a89a82 #dcd4c4 #c0b299 #8a6452 #cfc3ad', '#1f2a24 #232323 #2a3438 #3a2420 #1c1e20 #2f3b30 #40302a #262a2e'),
    /* 23 grid      */ st({ bay: 4.72, w: 3.05, h: 3.05, sill: 0.85, dep: 0.55, type: 6, px: 1, py: 1, lint: 0, sills: 0, tex: 'stucco', edge: 0.0, rough: 0.7, cor: 0, f0: 0.12, bl: 0.2, base: 3, par: 0.5 }, '#d9d7d1 #d9d7d1 #d9d7d1 #d9d7d1 #d9d7d1 #d9d7d1 #d9d7d1 #d9d7d1', STONE, BLACK),
    /* 24 esb       */ st({ bay: 3.05, w: 2.05, h: 1.75, sill: 0.85, dep: 0.2, type: 1, px: 2, py: 2, lint: 0, sills: 0, span: 1, tex: 'stone', jh: 0.9, cor: 3, ch: 1.6, edge: 1.2, rough: 0.75, bl: 0.4, base: 2 }, '#c4baa7 #c4baa7 #c4baa7 #c4baa7 #c4baa7 #c4baa7 #c4baa7 #c4baa7', STONE, '#6d6c69 #6d6c69 #6d6c69 #6d6c69 #6d6c69 #6d6c69 #6d6c69 #6d6c69'),
    /* 25 chrysler  */ st({ bay: 2.3, w: 1.25, h: 1.7, sill: 0.85, dep: 0.16, type: 1, lint: 0, sills: 0, span: 1, tex: 'brickbuff', cor: 3, ch: 1.0, edge: 0.8, bl: 0.4, base: 2 }, '#cfccc6 #cfccc6 #cfccc6 #cfccc6 #cfccc6 #cfccc6 #cfccc6 #cfccc6', STONE, '#55575a #55575a #55575a #55575a #55575a #55575a #55575a #55575a'),
    /* 26 wtc       */ st({ bay: 1.55, w: 1.53, h: 3.6, sill: 0.2, dep: 0.02, type: 5, px: 1, py: 1, lint: 0, sills: 0, span: 2, tex: 'stucco', edge: 0.02, rough: 0.25, metal: 0.8, cor: 0, f0: 0.34, bl: 0.08, base: 3, par: 0 }, '#b8c2c8 #b8c2c8 #b8c2c8 #b8c2c8 #b8c2c8 #b8c2c8 #b8c2c8 #b8c2c8', '#a4bccb #a4bccb #a4bccb #a4bccb #a4bccb #a4bccb #a4bccb #a4bccb', '#4d5d68 #4d5d68 #4d5d68 #4d5d68 #4d5d68 #4d5d68 #4d5d68 #4d5d68')
  ];
  F.PAR = F.STYLES.map(function (s) { return Math.round(s.par * 10); });   // (the worker writes these on the walls)
  F.load = function () {   // the shop signs: colour, and in alpha how much of it lights up at night
    return new Promise(function (res) { new T.TextureLoader().load('assets/tex/signs.webp?v=1', function (t) { t.anisotropy = R.aniso || 4; t.wrapS = t.wrapT = T.ClampToEdgeWrapping; t.premultiplyAlpha = false; F.U.tSigns.value = t; res(); }, undefined, function () { res(); }); });
  };
  F.U = { tSt: { value: null }, tSigns: { value: null }, uWet: RP.wetU, uSR: RP.Scans.uSR, uRain: { value: 0 }, uNight: { value: 0 }, uLitWin: { value: 0 } };   // (the last two are for landmarks.js: how strongly lamps show, and the share of windows lit, both set by night.js)
  F.HASH = 'float h11(float n){ return fract(sin(n * 127.1) * 43758.5453); }';
  // which room (tools/tex/rooms.py) goes with which sign (tools/signs), four a row from the top: a letter for each, a = 0
  F.TRADE = 'kacm tmkf jbtp cjcr lfma jakt kbcp aekj dkfk cmnj hpam kdkc ttpf mcaj skde nijf mnaj tlcf krld sqmf rhnt lfnl gjka njkd mcsn tjmc akgq aiko ckji kpte hsjm nkaj';

  // paint and brick a city has breathed on: less colour, a little darker
  function aged(hex, k) { var c = RP.col(hex), l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; return { r: (l + (c.r - l) * k) * 0.9, g: (l + (c.g - l) * k) * 0.9, b: (l + (c.b - l) * k) * 0.9 }; }
  function table() {
    var W = 32, H = 32, A = new Float32Array(W * H * 4), S = RP.Scans, c;
    F.STYLES.forEach(function (s, j) {
      var L = S.id[s.tex], put = function (i, v) { for (var k = 0; k < 4; k++) A[(j * W + i) * 4 + k] = v[k] || 0; };
      put(0, [s.bay, s.w, s.h, s.sill]); put(1, [s.dep, s.type, s.px, s.py]); put(2, [s.lint, s.lh, s.sills, s.span]); put(3, [L, 1 / S.L[L][1], s.belt, s.bh]);
      put(4, [s.f0, s.bl, s.ac, s.edge]); put(5, [s.jw, s.jh, s.base, s.rough]); put(6, [s.cor, s.ch, s.metal, 1 / S.L[L][5]]); put(7, [1 / S.L[L][2], 1 / S.L[L][3], 1 / S.L[L][4], 0]);
      for (var k = 0; k < 8; k++) { c = aged(s.wall[k], s.tex.indexOf('brick') === 0 ? 0.66 : 0.8); put(8 + k, [c.r, c.g, c.b]); c = aged(s.trim[k], 0.75); put(16 + k, [c.r, c.g, c.b]); c = RP.col(s.dark[k]); put(24 + k, [c.r, c.g, c.b]); }
    });
    F.TRADE.split(' ').forEach(function (w, row) { for (var k = 0; k < 4; k++) A[((28 + k) * W + row) * 4] = w.charCodeAt(k) - 97; });
    var t = F.U.tSt.value = new T.DataTexture(A, W, H, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  }

  var VHEAD = [
    'attribute vec4 aSeg; attribute vec4 aY; attribute vec4 aS; attribute vec4 aF; attribute vec2 aU; attribute vec4 aE;',
    'flat varying vec4 vA; flat varying vec4 vB; flat varying vec4 vC; flat varying vec4 vD; varying vec2 vU;'].join('\n');
  // position.x: 0 at the wall's start, 1 at its end; position.y: 0 foot, 1 top
  var VBASE = [
    'float seg = aE.y > 3.5 ? 32.0 : 64.0; vec2 wd = (aSeg.zw - aSeg.xy) / seg; float wl = max(length(wd), 0.001); vec2 wt = -wd / wl;',   // wt: to the right, seen from outside
    'vec3 objectNormal = vec3(-wt.y, 0.0, wt.x);'].join('\n');
  var VPOS = [
    'float par = aE.x * 0.1, y0 = aY.x / 64.0, y1 = aY.y / 64.0 + par, run = max(aU.y / 64.0, wl);',
    'vec3 transformed = vec3(mix(aSeg.x, aSeg.z, position.x) / seg, mix(y0, y1, position.y), mix(aSeg.y, aSeg.w, position.x) / seg);',
    'vA = aS; vB = vec4(aF.x * 0.02 + 2.0, aF.y * 0.1, aF.z, aF.w); vC = vec4(y0, y1, aY.z / 64.0, par); vD = vec4(run, aE.w, wt);',
    'vU = vec2(run - aU.x / 64.0 - position.x * wl, transformed.y);'].join('\n');

  var FHEAD = [
    'uniform highp sampler2D tSt; uniform float uWet;',
    '#ifdef SIGNS', 'uniform sampler2D tSigns;', '#endif',
    'flat varying vec4 vA; flat varying vec4 vB; flat varying vec4 vC; flat varying vec4 vD; varying vec2 vU;',
    'vec3 fCol, fN, fEmi; float fRough, fMetal, fSun, fOcc;',
    F.HASH,
    'float h21(vec2 p){ p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }',
    // the share of a pixel w wide at x that lies between a and b
    'float cov(float x, float a, float b, float w){ return clamp((min(x + w * 0.5, b) - max(x - w * 0.5, a)) / w, 0.0, 1.0); }',
    'float line(float x, float c, float t, float w){ return cov(x, c - t * 0.5, c + t * 0.5, w); }',
    // lines t wide every p metres
    'float grid(float x, float p, float t, float w){ float d = abs(fract(x / p + 0.5) - 0.5) * p; return mix(cov(d, -t * 0.5, t * 0.5, w), t / p, smoothstep(p * 0.4, p, w)); }',
    'vec3 scan(vec2 uv, float layer, vec3 inv){ vec3 c = texture(uSA, vec3(uv, layer)).rgb * inv; return mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 0.45); }',
    // a picture of the marks sheet (scans.js), c: its square of the 4 by 4 (from the top left), wide: how many squares; p: 0 to 1 across it and up; dx dy: p's steps to the next pixels
    'vec4 mark(vec2 p, vec2 c, float wide, vec2 dx, vec2 dy){ if (p.x < 0.0 || p.y < 0.0 || p.x > 1.0 || p.y > 1.0) return vec4(0.0); vec2 k = vec2(wide, 1.0) * 0.25; return textureGrad(uSA, vec3((c.x + p.x * wide) * 0.25, 1.0 - (c.y + 1.0 - p.y) * 0.25, SCAN_marks), dx * k, dy * k); }',
    'vec3 over(vec3 under, vec4 m, float a){ return under * (1.0 - m.a * a) + m.rgb * a; }',
    // somebody's name in paint, w metres wide, its middle at the origin of p; kind 0 to 1
    'vec4 paint(vec2 p, float w, float kind, vec2 dx, vec2 dy){ return kind < 0.7 ? mark(p / w + 0.5, vec2(floor(kind / 0.7 * 3.999), 0.0), 1.0, dx / w, dy / w) : mark(p / vec2(w, w * 0.5) / 1.5 + 0.5, vec2(kind < 0.85 ? 0.0 : 2.0, 1.0), 2.0, dx / vec2(w, w * 0.5) / 1.5, dy / vec2(w, w * 0.5) / 1.5); }'
  ].join('\n');

  // the room behind a pane. o: where the ray enters (x from the left wall, y from the floor), d: its direction (z into the room), s: the room's width, height, depth
  // lit: how bright its lamps are; the pictures are photographs, taken from the middle of the room, laid on the walls of a box
  var ROOM = [   // (landmarks.js uses this as well)
    'uniform highp sampler2DArray uSR;',
    'vec3 boxHit(vec2 o, vec3 d, vec3 s, out float t){ vec3 q = vec3((d.x > 0.0 ? s.x - o.x : o.x) / max(abs(d.x), 1e-4), (d.y > 0.0 ? s.y - o.y : o.y) / max(abs(d.y), 1e-4), s.z / max(d.z, 1e-3)); t = min(q.x, min(q.y, q.z)); return q; }',
    'vec3 photo(vec2 o, vec3 d, vec3 s, float layer, float flip, vec3 lit){',
    '  float t; boxHit(o, d, s, t); vec3 p = vec3(o, 0.0) + d * t, e = p - vec3(s.x * 0.5, min(1.55, s.y * 0.5), s.z * 0.42); e.x *= flip; e.y *= e.y > 0.0 ? 3.0 / s.y : 1.0;',
    '  float a = atan(e.x, e.z), b = atan(e.y, length(e.xz)); if (abs(a) > 2.05) a = sign(a) * (4.10 - abs(a));',
    '  b = (b + 0.9599) * 0.5730; vec3 c = texture(uSR, vec3(a * 0.2387 + 0.5, clamp(b, 0.01, 0.99), layer), 6.0 * smoothstep(0.0, 0.10, max(-b, b - 1.0))).rgb; c = mix(vec3(dot(c, vec3(0.3, 0.59, 0.11))), c, 0.72);',
    '  return c * (uSkyC * (0.10 + 0.55 * exp(-p.z * 0.45)) + lit); }',
    'vec3 room(vec2 o, vec3 d, vec3 s, float id, float lamp){',   // an office: a ceiling with panels of light, desks, a far wall
    '  float t; vec3 q = boxHit(o, d, s, t); vec3 p = vec3(o, 0.0) + d * t; float k = h11(id + 3.7);',
    '  vec3 wall = mix(vec3(0.42, 0.39, 0.35), mix(vec3(0.30, 0.33, 0.36), vec3(0.52, 0.50, 0.47), h11(id + 9.1)), k), c = wall; float day = exp(-p.z * 0.42);',
    '  vec3 warm = mix(vec3(1.0, 0.86, 0.66), vec3(0.90, 0.96, 1.0), step(0.55, h11(id + 5.5)));',
    '  if (t == q.y) { if (d.y > 0.0) { vec2 g = abs(fract(p.xz / vec2(2.4, 1.8) + 0.25) - 0.5) * vec2(2.4, 1.8); float w = 0.02 + t * 0.004, on = smoothstep(w, -w, max(g.x - 0.6, g.y - 0.16)); return vec3(0.5) * (uSkyC * 0.16 * day + warm * lamp * 0.45) + warm * lamp * on * 3.0; } c = vec3(0.13, 0.12, 0.115); }',
    '  else if (t == q.z) { float f = step(p.y, 0.9 + 1.1 * h11(floor(p.x * 1.1) + id)); c = mix(wall, wall * vec3(0.32, 0.30, 0.28), f * 0.85); float a = step(abs(p.x - s.x * (0.3 + 0.4 * k)), 0.45) * step(abs(p.y - 1.75), 0.32); c = mix(c, vec3(0.12, 0.15, 0.17) + 0.3 * h11(id + 1.3), a); }',
    '  else c *= 0.8;',
    '  return c * (uSkyC * 0.16 * day + warm * lamp * (0.55 + 0.35 * p.y / s.y)); }'].join('\n');

  var FMAIN = [
    '{',
    '  int si = int(vA.x + 0.5), tint = int(vA.y + 0.5) & 7, sd = int(vA.z + 0.5), bf = int(vA.w + 0.5), wf = int(vB.w + 0.5);',
    '  vec4 P0 = texelFetch(tSt, ivec2(0, si), 0), P1 = texelFetch(tSt, ivec2(1, si), 0), P2 = texelFetch(tSt, ivec2(2, si), 0), P3 = texelFetch(tSt, ivec2(3, si), 0), P4 = texelFetch(tSt, ivec2(4, si), 0), P5 = texelFetch(tSt, ivec2(5, si), 0), P6 = texelFetch(tSt, ivec2(6, si), 0), P7 = texelFetch(tSt, ivec2(7, si), 0);',
    '  vec3 cW = texelFetch(tSt, ivec2(8 + tint, si), 0).rgb, cT = texelFetch(tSt, ivec2(16 + ((tint + (sd & 1)) & 7), si), 0).rgb, cD = texelFetch(tSt, ivec2(24 + ((sd >> 2) & 7), si), 0).rgb;',
    '  float seed = vA.z + vA.x * 7.0, u = vU.x, y = vU.y, L = vD.x, fh = vB.x, gh = vB.y, top = vC.y; int face = wf & 3; bool foot = (wf & 128) != 0;',
    '  vec3 Tn = vec3(vD.z, 0.0, vD.w), N = vec3(-vD.w, 0.0, vD.z), P = cameraPosition + vFogDir, V = -vFogDir; float dist = length(V); V /= dist;',
    '  vec2 w = max(vec2(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(y), dFdy(y)))), vec2(1e-4));',
    '  bool inner = !gl_FrontFacing;',                                 // the back of a parapet, seen from the roof
    '  vec3 v = vec3(dot(V, Tn), V.y, max(dot(V, N), 0.02)), sn = vec3(dot(uSunDir, Tn), uSunDir.y, dot(uSunDir, N)); fSun = 1.0; fOcc = 1.0; fEmi = vec3(0.0); fMetal = P6.z;',
    '  float sk = sn.z > 0.02 ? 1.0 / sn.z : 0.0;',
    // ---- the wall itself
    '  vec2 dX = dFdx(vU), dY = dFdy(vU); bool brick = P3.x < 4.0; float near = 1.0 - smoothstep(0.03, 0.09, w.y);',
    '  if (brick && foot && y < gh && face > 0 && !inner && ((bf & 1) != 0 || P5.z == 2.0)) { P3.x = SCAN_stone; P3.y = STONE_S; P7.xyz = STONE_C; P6.w = STONE_R; }',   // a brick house's shop floor and lobby are stone
    '  vec2 uv = vec2(u, y) * P3.y; uv.x += vA.z * 0.37; vec3 tex = scan(uv, P3.x, P7.xyz); float big = texture(uSA, vec3(vec2(u, y) * 0.031 + vA.z, SCAN_stucco)).g * 1.62, streak = texture(uSA, vec3(u * 0.23 + vA.z, y * 0.021, SCAN_stucco)).g * 1.62;',
    '  vec3 tS = P3.x < 4.0 ? vec3(0.62 + 0.40 * big) : 0.55 + 0.45 * tex, wall = cW * mix(vec3(1.0), tex, 0.85) * (0.72 + 0.28 * big) * (0.80 + 0.20 * streak); fRough = P5.w; vec2 nt = vec2(0.0);',
    '#ifdef RELIEF', '  { vec4 nb = texture(uSB, vec3(uv, P3.x)); nt = (nb.rg * 2.0 - 1.0); fRough = clamp(P5.w * nb.b * P6.w, 0.05, 1.0); }', '#endif',
    '  if (P5.y > 0.0) {',                                              // stone joints
    '    float row = floor(y / P5.y), ux = u + (P5.x > 0.0 ? fract(row * 0.5) * P5.x : 0.0), j = grid(y, P5.y, 0.018, w.y); if (P5.x > 0.0) j = max(j, grid(ux, P5.x, 0.018, w.x));',
    '    wall *= (1.0 - 0.45 * j) * (0.93 + 0.14 * h21(vec2(P5.x > 0.0 ? floor(ux / P5.x) : 0.0, row) + seed) * smoothstep(0.5, 0.1, w.y)); }',
    // age: stretches of brick laid again in another batch, soot washed down in runs, splashes at the foot
    '  float age = (si == 9 || si == 11 || si == 26 || si == 23) ? 0.12 : 0.35 + 0.65 * h11(seed + 77.0);',
    '  if (brick && P3.x < 4.0) { vec2 c = vec2(u * 0.17 + vA.z, y * 0.29), i = floor(c), f = fract(c); float r = h21(i + seed), a = step(0.10 + 0.3 * h21(i + 3.0), f.x) * step(f.x, 0.95 - 0.35 * h21(i + 5.0)) * step(0.12 + 0.3 * h21(i + 7.0), f.y) * step(f.y, 0.95 - 0.3 * h21(i + 9.0)); if (r < 0.16 * age + 0.03) wall *= mix(vec3(1.0), r < 0.09 ? vec3(1.20, 1.16, 1.12) : vec3(0.80, 0.79, 0.82), a); }',
    '  { float run = texture(uSA, vec3(u * 0.41 + vA.z * 0.7, y * 0.013 + 0.3, SCAN_stucco)).g * 1.62; wall *= 1.0 - age * 0.42 * smoothstep(1.0, 0.62, run); float up = y + (big - 1.0) * 1.6; if (foot) wall *= mix(vec3(1.0 - 0.45 * age, 1.0 - 0.47 * age, 1.0 - 0.50 * age), vec3(1.0), smoothstep(-0.1, 1.5, up)); }',
    '  float H = top - vC.w, corH = P6.x > 0.5 && (wf & 64) != 0 ? P6.y : 0.0, corTop = top;',
    '  bool shop = (bf & 1) != 0 && (wf & 16) != 0 && foot, ground = foot && y < gh; float base = P5.z;',
    '  float wGlass = 0.0; vec3 cGlass = vec3(0.0), nG = N; float f0 = P4.x; vec3 gTint = vec3(1.0); float wTrim = 0.0;',
    // glass towers: each its own rhythm. 0 as the table says, 1 wide panes, 2 bands of solid wall, 3 fins
    '  float kind = 0.0; if (si == 11 || si == 9 || si == 19) { float r = h11(seed + 91.0); kind = floor(r * 3.999); P4.x *= 0.7 + 0.7 * h11(seed + 92.0); if (kind == 1.0) { P0.x *= 1.9; P0.y *= 1.9; } else if (kind == 2.0) { P0.z = min(P0.z, 1.75); P0.w = 0.95; P2.w = 0.0; f0 = P4.x; } f0 = P4.x; }',
    // ---- the windows' grid: which bay, which floor
    '  float edge = min(P4.w, L * 0.12), nb = max(1.0, floor((L - 2.0 * edge) / P0.x + 0.5)), bw = (L - 2.0 * edge) / nb, bx = (u - edge) / bw, bi = clamp(floor(bx), 0.0, nb - 1.0), x = (bx - bi - 0.5) * bw;',
    '  float fits = (H - gh) / max(1.0, floor((H - gh) / fh + 0.5)); if (fits > fh * 0.85 && fits < fh * 1.18) fh = fits;   float fl = floor((y - gh) / fh), fy = y - gh - fl * fh, room4 = H - corH * 0.7 - (gh + fl * fh);',
    '  float ww = min(P0.y * min(bw / P0.x, 1.25), bw - (P1.y == 5.0 || P1.y == 4.0 ? 0.0 : 0.34)), wh = min(P0.z, fh - P0.w - 0.25), ws = P0.w;',
    '  bool open = P1.y > 0.5 && L > 2.3 && !inner; float blank = 0.0;',
    '  if (face == 0) { float r = h11(vD.y + seed); if (si != 9 && si != 11 && si != 23 && si != 26 && si != 19) { if (r < 0.5) open = false; else if (r < 0.85 && h21(vec2(bi * 1.7 + 3.0, seed)) < 0.55) blank = 1.0; } }',   // walls that face a neighbour or a yard
    '  if (P1.y == 7.0) { fl = 0.0; fy = y; wh = clamp(H * 0.52, 2.0, 11.0); wh = min(wh, H - ws - 1.6); ww = min(ww * max(1.0, wh / 6.5), bw * 0.62); if (H < 7.0) open = false; room4 = 99.0; ground = false; }',
    '  if (P1.y != 7.0 && room4 < ws + wh + 0.1) { wh = room4 - ws - 0.1; if (wh < 0.85) open = false; }',
    '  if (ground) open = false;',
    // ---- band courses, piers and panels between the windows
    '  if (P3.z > 0.0 && !ground && !inner && face > 0) { float k = P3.z * fh, d = y - gh; float b = mix(cov(mod(d + P3.w * 0.5, k), 0.0, P3.w, w.y), P3.w / k, smoothstep(k * 0.3, k, w.y)); b *= step(y, H - 1.0); wall = mix(wall, cT * tS, b); nt.y += b * (cov(mod(d + P3.w * 0.5, k), P3.w - 0.06, P3.w, w.y) - cov(mod(d + P3.w * 0.5, k), 0.0, 0.07, w.y)) * 0.9; }',
    '  if (P2.w == 1.0 && open && (P1.y != 5.0)) { float s = mix(cov(x, -ww * 0.5, ww * 0.5, w.x), ww / bw, smoothstep(bw * 0.4, bw, w.x)); s *= 1.0 - mix(cov(fy, ws, ws + wh, w.y), wh / fh, smoothstep(fh * 0.4, fh, w.y)); wall = mix(wall, cD * (0.75 + 0.25 * tex), s); fRough = mix(fRough, 0.6, s); fSun *= 1.0 - s * smoothstep(0.0, 0.25, (abs(sn.x) * sk * P1.x - (sn.x > 0.0 ? ww * 0.5 - x : x + ww * 0.5)) * 4.0 + 0.5) * step(0.02, sn.z); }',
    '  if (open && blank < 0.5) {',
    '    float x0 = -ww * 0.5, x1 = ww * 0.5, y0 = ws, y1 = ws + wh, dep = P1.x; float far = smoothstep(0.30, 0.75, max(w.x / bw, w.y / fh)), ph = h21(vec2(bi, fl) + seed * 0.71), pk = h21(vec2(bi, fl) * 1.3 + seed + 4.0);',
    '    float arch = P2.x == 3.0 || P1.y == 7.0 ? (P1.y == 7.0 ? ww * 0.85 : P1.y == 1.0 ? ww * 0.5 : ww * 0.14) : 0.0, xn = x / (ww * 0.5);',
    '    if (arch > 0.0) y1 -= P1.y == 7.0 ? arch * pow(min(abs(xn), 1.0), 1.5) : arch * (1.0 - sqrt(max(0.0, 1.0 - xn * xn)));',
    // stone round it
    '    if (P2.x > 0.5 && P2.x != 3.0) { float hw = ww * 0.5 + (P2.x == 2.0 ? 0.16 : 0.1), l = cov(x, -hw, hw, w.x) * cov(fy, y1, y1 + P2.y, w.y); wall = mix(wall, cT * tS, l); nt = mix(nt, vec2(0.0), l); if (P2.x == 2.0) { float cap = cov(x, -hw - 0.06, hw + 0.06, w.x); nt.y += cap * (cov(fy, y1 + P2.y - 0.09, y1 + P2.y, w.y) * 1.2 - cov(fy, y1 + P2.y - 0.17, y1 + P2.y - 0.09, w.y) * 1.2); fSun *= 1.0 - cap * cov(fy, y1 + P2.y - 0.09 - 0.12 * sn.y * sk, y1 + P2.y - 0.09, w.y) * 0.8 * step(0.02, sn.z); } }',
    '    else if (P2.x == 3.0) { float d = fy - y1; float l = cov(abs(x), -1.0, ww * 0.5 + 0.12, w.x) * cov(d, 0.0, P2.y, w.y); wall = mix(wall, mix(wall, cT * tS, si == 2 ? 1.0 : 0.35), l); }',
    '    if (P2.z > 0.5) { float l = cov(x, x0 - 0.08, x1 + 0.08, w.x) * cov(fy, y0 - 0.13, y0, w.y); wall = mix(wall, cT * tS, l); nt.y += l * 0.35; fSun *= 1.0 - cov(x, x0 - 0.08, x1 + 0.08, w.x) * cov(fy, y0 - 0.13 - 0.09 * sn.y * sk, y0 - 0.13, w.y) * 0.75 * step(0.02, sn.z); wall *= 1.0 - 0.28 * cov(x, x0, x1, w.x + 0.1) * smoothstep(1.1, 0.0, y0 - fy) * step(fy, y0 - 0.1) * streak; }',
    // look into the opening: where the ray meets the plane of the window, dep metres in
    '    float inO = mix(cov(x, x0, x1, w.x) * cov(fy, y0, y1, w.y), ww * wh / (bw * fh), far); vec2 q = vec2(x, fy) - v.xy / v.z * dep;',
    '    float inP = mix(cov(q.x, x0, x1, w.x) * cov(q.y, y0, y1, w.y), 1.0, far);',
    '    if (inO > 0.001) {',
    // the sides of the opening
    '      vec3 rev = cW * (0.6 + 0.3 * tex) * 0.9; float up = step(q.y, y0), side = 1.0 - max(up, step(y1, q.y)); vec3 rn = side > 0.5 ? (q.x < x0 ? Tn : -Tn) : vec3(0.0, up > 0.5 ? 1.0 : -1.0, 0.0); if (up > 0.5 && P2.z > 0.5) rev = cT * 0.85;',
    // the frame, in the plane of the window
    '      float fr = P1.y == 5.0 ? 0.055 : P1.y == 3.0 ? 0.05 : 0.065; vec2 g = vec2(q.x - x0, q.y - y0), gs = vec2(ww, y1 - y0); vec3 cF = P1.y == 7.0 ? cT * 0.8 : cD; if ((sd & 3) == 1 && (si < 2 || si == 4 || si == 22)) cF = vec3(0.62, 0.60, 0.55);',
    '      float f = max(1.0 - cov(g.x, fr, gs.x - fr, w.x), 1.0 - cov(g.y, fr, gs.y - fr, w.y));',
    '      vec2 pn = max(P1.zw, vec2(1.0)); float bars = P1.y == 3.0 ? 0.035 : P1.y == 2.0 ? 0.028 : 0.06; vec2 cell = gs / pn;',
    '      if (P1.z > 1.5) f = max(f, grid(g.x, cell.x, bars, w.x)); if (P1.w > 1.5) { f = max(f, grid(g.y, cell.y, bars, w.y)); if (P1.y <= 2.0) f = max(f, line(g.y, gs.y * 0.5, 0.075, w.y)); }',
    '      f = mix(f, clamp((2.0 * fr + (P1.z - 1.0) * bars) / gs.x + (2.0 * fr + (P1.w - 1.0) * bars) / gs.y, 0.08, 0.5), smoothstep(0.07, 0.16, max(w.x, w.y)));',
    '      vec2 id = vec2(bi, fl);',
    // what is behind the glass
    '      vec3 ins = vec3(0.012, 0.013, 0.014) * uSkyC * 2.0; bool home = si == 0 || si == 1 || si == 4 || si == 22 || si == 7 || si == 12 || si == 8 || si == 21 || (si == 3 && (sd & 1) == 1) || (si == 2 && (sd & 1) == 1);',
    '      vec2 ro = home ? id : vec2(floor(bi / 3.0), fl); float h1 = h21(ro * 1.7 + seed + 31.0), h2 = h21(ro * 2.3 + seed + 57.0), h3 = h21(ro * 1.1 + seed + 83.0), occ = P1.y == 7.0 ? 0.0 : home ? litHome(uHr.x, h1, h2, h3) : litWork(uHr.x, h1, h21(id * 1.9 + seed));',
    '      occ = mix(occ, home ? uHr.z : uHr.w, smoothstep(0.55, 1.4, max(w.x / bw, w.y / fh))); float lamp = occ * uHr.y * (home ? 0.35 + 1.3 * h2 * h2 : 0.8 + 0.4 * h3); vec3 lc = home ? mix(vec3(1.0, 0.62, 0.30), vec3(1.0, 0.84, 0.62), h1) : mix(vec3(1.0, 0.84, 0.62), vec3(0.88, 0.95, 1.0), step(0.5, h3));',
    '      if (home && h3 > 0.62 && h3 < 0.70) { lc = vec3(0.35, 0.55, 1.0); lamp *= 0.35 + 0.35 * h11(floor(uHr.x * 420.0) * 0.13 + h1); }',
    '#ifdef ROOMS',
    '      if (w.x < 0.14 && P1.y != 7.0) { float rw = P1.y >= 4.0 && P1.y < 6.0 ? bw * 3.0 : bw, ox = P1.y >= 4.0 && P1.y < 6.0 ? (mod(bi, 3.0) + 0.5) * bw + q.x : q.x + bw * 0.5; float rid = P1.y >= 4.0 && P1.y < 6.0 ? floor(bi / 3.0) : bi; vec2 en = vec2(clamp(ox, 0.01, rw - 0.01), clamp(q.y, 0.01, fh - 0.01));',
    '        if (home) { float more = max(0.0, 3.4 - rw); ins = photo(vec2(en.x + more * 0.5, en.y), vec3(-v.x, -v.y, v.z), vec3(rw + more, fh, 4.5), 20.0 + floor(h11(rid * 3.1 + fl * 17.0 + seed) * 11.99), h2 < 0.5 ? 1.0 : -1.0, lc * lamp * 1.45); } else ins = room(en, vec3(-v.x, -v.y, v.z), vec3(rw, fh, 6.0), rid * 3.1 + fl * 17.0 + seed, lamp); } else',
    '#endif',
    '      ins += lc * lamp * mix(0.34, 1.05, far);',
    // blinds, shades and curtains
    '      float wee = smoothstep(0.30, 0.90, max(w.x / bw, w.y / fh)), drop = mix(pk < P4.y ? (0.15 + 0.85 * ph * ph) : 0.0, P4.y * 0.43, wee), bl = P1.y == 7.0 ? 0.0 : mix(cov(gs.y - g.y, 0.0, gs.y * drop, w.y), drop, far); vec3 cB = mix(vec3(0.62, 0.59, 0.52), vec3(0.50, 0.47, 0.42), h21(id + 2.0)) * (0.9 + 0.1 * cos(g.y * 95.0) * smoothstep(0.03, 0.01, w.y));',
    '      if (h21(id + 11.0) < 0.35 && P1.y < 3.0) { float cu = cov(abs(q.x), ww * (0.22 + 0.2 * ph), ww, w.x); bl = max(bl, cu * (1.0 - far)); cB = mix(cB, mix(vec3(0.55, 0.50, 0.44), vec3(0.30, 0.20, 0.17), ph), cu) * (0.88 + 0.12 * sin(q.x * 60.0) * smoothstep(0.03, 0.01, w.x)); }',
    '      ins = mix(ins, cB * (uSkyC * 0.30 + lc * lamp * 0.62), bl);',
    '      if (P1.y == 7.0) { vec2 cg = floor(g / 0.16); ins = mix(vec3(0.05, 0.07, 0.16), mix(vec3(0.20, 0.03, 0.03), vec3(0.16, 0.12, 0.03), h21(cg + 3.0)), h21(cg)) * (0.35 * uSkyC + uHr.y * uHr.z * 1.3); }',
    '      gTint = mix(vec3(1.0), cT / max(max(cT.r, cT.g), cT.b), P1.y == 5.0 ? 0.9 : 0.15);',
    '      if (P2.w == 2.0) ins = mix(ins, cD * 0.35 * uSkyC, 0.35);',
    // every pane leans its own way a little, which breaks the mirrored street up as it does in life
    '      vec2 pane = floor(g / (P1.y >= 4.0 ? vec2(ww, wh) : cell)) + id * 5.0; vec2 tip = (1.0 - wee) * (vec2(h21(pane + seed), h21(pane.yx + seed + 9.0)) - 0.5) * (P1.y == 5.0 ? 0.030 : 0.055);',
    '      nG = normalize(N + Tn * (tip.x + 0.010 * sin(g.x * 2.4 + ph * 6.0)) + vec3(0.0, tip.y + 0.010 * sin(g.y * 1.9 + pk * 6.0), 0.0));',
    '      float acu = P4.z > 0.0 && ph < P4.z && P1.y != 5.0 ? 1.0 : 0.0; vec3 cA = vec3(0.55, 0.54, 0.50);',
    '      if (acu > 0.5 && far < 0.5) { bool sleeve = si == 7 || si == 21; if (!sleeve) { float a = cov(q.x, -0.31, 0.31, w.x) * cov(g.y, 0.0, 0.42, w.y); cF = mix(cF, cA * (0.75 + 0.25 * step(0.5, fract(g.y * 26.0))) , a); f = max(f, a); } }',
    '      float gl = (1.0 - f) * inP; vec3 inside = mix(rev, cF, inP);',
    '      wall = mix(wall, inside, inO); fRough = mix(fRough, 0.6, inO); fMetal *= 1.0 - inO; nt *= 1.0 - inO; wGlass = gl * inO; cGlass = ins;',
    // the sun reaches the pane past the edges of the opening
    '      float sl = 0.0; if (sk > 0.0) { vec2 s = q + sn.xy * sk * dep; sl = cov(s.x, x0, x1, w.x + 0.01) * cov(s.y, y0, y1, w.y + 0.01); } sl = mix(sl, 0.75, far);',
    '      fSun = mix(fSun, mix(0.35, sl, inP), inO); fOcc *= mix(1.0, mix(0.62, 0.85, inP), inO * (1.0 - far)); fN = normalize(mix(N, mix(rn, N, inP), inO * (1.0 - far)));',
    '    } else fN = N;',
    '    if (si == 7 || si == 21) { float a = step(ph, P4.z) * cov(x, -0.33, 0.33, w.x) * cov(fy, y0 - 0.62, y0 - 0.22, w.y) * (1.0 - far); wall = mix(wall, vec3(0.34, 0.33, 0.31) * (0.7 + 0.3 * step(0.5, fract(fy * 22.0))), a); }',
    '  } else fN = N;',
    '  if (kind == 3.0 && !ground && !inner && y > gh) { float every = h11(seed + 93.0) < 0.5 ? 1.0 : 2.0, d = (abs(fract((u - edge) / (bw * every) + 0.5) - 0.5)) * bw * every, dp = 0.32, side = v.x / v.z * dp, fx = (fract((u - edge) / (bw * every) + 0.5) - 0.5) * bw * every;',   // blades that stand out from the glass: their edge, and the side you see of them
    '    float ed2 = mix(cov(d, -1.0, 0.05, w.x), 0.1 / (bw * every), smoothstep(0.4, 1.4, w.x)), sd2 = mix(cov(fx, min(0.0, -side), max(0.0, -side), w.x), min(1.0, abs(side) / (bw * every)), smoothstep(0.4, 1.4, w.x)); vec3 cf = h11(seed + 94.0) < 0.5 ? vec3(0.50, 0.51, 0.52) : cD * 0.8 + 0.03; float a = max(ed2, sd2); wall = mix(wall, cf * (0.7 + 0.3 * step(sd2, ed2)), a); wGlass *= 1.0 - a; fRough = mix(fRough, 0.4, a); }',
    // ---- the street floor
    '  if (ground && !inner && face > 0) {',
    'GROUNDFLOOR',
    '  }',
    // ---- the cornice
    '  if (corH > 0.0 && !inner) { float d = corTop - y; if (d < corH + 0.6) {',
    '    vec3 cc = P6.x == 1.0 ? cD : cT; float k = d / corH, on = cov(d, -1.0, corH, w.y);',
    '    if (P6.x < 2.5) { float br = mix(step(0.34, abs(fract(u / 0.62) - 0.5) * 2.0), 0.6, smoothstep(0.2, 0.6, w.x)); float z1 = cov(k, 0.0, 0.26, w.y / corH), z2 = cov(k, 0.26, 0.42, w.y / corH), z3 = cov(k, 0.42, 0.78, w.y / corH), z4 = cov(k, 0.78, 1.0, w.y / corH);',
    '      vec3 c = cc * (z1 * 1.05 + z2 * 0.55 + z3 * mix(0.30, 0.85, br) + z4 * 0.95); wall = mix(wall, c * (0.8 + 0.2 * streak), on); nt = mix(nt, vec2(0.0, z1 * 0.35 - z2 * 1.1), on); fSun *= mix(1.0, z1 + z2 * 0.4 + z3 * 0.12 + z4 * 0.7, on * step(0.02, sn.z)); fSun *= 1.0 - (1.0 - on) * cov(d, corH, corH + 0.45 * sn.y * sk, w.y) * step(0.02, sn.z) * 0.9; fRough = mix(fRough, 0.7, on); wGlass *= 1.0 - on; }',
    '    else { on = cov(d, -1.0, 0.28, w.y); wall = mix(wall, cT * tS, on); nt.y += 0.5 * on; } } }',
    '  if (foot && face == 0 && !inner && near > 0.0 && y < 3.2 && si != 9 && si != 11 && si != 26) { float c9 = floor(u / 6.5), t9 = h11(c9 * 5.0 + seed + 40.0); if (t9 < 0.55 * age) { vec4 g = paint(vec2(u - (c9 + 0.5) * 6.5, y - 1.3), 2.3, h11(c9 + seed + 44.0), dX, dY); g.rgb *= 0.35 + 0.5 * tex; wall = over(wall, g, 0.8 * near * (1.0 - wGlass)); } }',
  '  if (inner) { wall = cW * 0.75 * tex; wGlass = 0.0; fN = -N; fOcc = 0.8; fMetal = 0.0; }',
    // ---- put it together
    '  if (uWet > 0.0 && !inner) { float st = h21(vec2(floor(u * 2.3), seed)), run = st * smoothstep(0.0, 12.0, y) * smoothstep(0.5, 0.1, w.x); wall *= 1.0 - uWet * (0.24 + 0.10 * run); fRough = mix(fRough, 0.42, uWet * 0.6 * (1.0 - fMetal)); }',   // rain soaks in, more in some stretches than others
    '  fN = normalize(fN + (Tn * nt.x + vec3(0.0, nt.y, 0.0)) * (inner ? 0.0 : 0.9)); fCol = wall * (1.0 - wGlass);',
    '  if (wGlass > 0.002) { float c = clamp(dot(V, nG), 0.0, 1.0), Fr = f0 + (1.0 - f0) * pow(1.0 - c, 5.0); vec3 r = reflect(-V, nG); vec3 m = cityMirror(P, r, 0.0); fEmi += wGlass * (Fr * m * gTint + (1.0 - Fr) * cGlass * mix(vec3(1.0), gTint, 0.5)); }',
    '  diffuseColor.rgb = fCol;',
    '}'];

  // shop fronts, doors and lobbies
  var FGROUND = [
    '    float g = gh, sb = 0.0; bool side = L < 4.0;',
    '    if (shop) {',
    '      float n = max(1.0, floor(L / 6.2 + 0.5)), sw = L / n, si2 = clamp(floor(u / sw), 0.0, n - 1.0), sx = u - si2 * sw, id = si2 * 13.0 + seed + vD.y * 0.0, r1 = h11(id), r2 = h11(id + 2.3), r3 = h11(id + 6.1);',
    '      float pier = 0.32, signH = min(0.95, g * 0.24), sy1 = g - 0.22, sy0 = sy1 - signH, kick = 0.38 + 0.25 * r2, doorX = r3 < 0.5 ? pier + 0.7 : sw - pier - 0.7; if (r3 > 0.3 && r3 < 0.6) doorX = sw * 0.5;',
    '      float inS = cov(sx, pier, sw - pier, w.x), dr = cov(sx, doorX - 0.5, doorX + 0.5, w.x) * cov(y, 0.0, 2.35, w.y);',
    '      vec3 cS = mix(cD, mix(vec3(0.10, 0.10, 0.10), mix(vec3(0.35, 0.05, 0.04), vec3(0.03, 0.13, 0.09), r1), step(0.6, r2)), 0.7);',
    '      wall = mix(wall, cT * tS * 0.95, 1.0 - inS);',                               // pilasters
    '      vec3 sg = cS; float glow = 0.0, room4s = texelFetch(tSt, ivec2(int(r1 * 31.99), 28 + int(r2 * 3.999)), 0).r;',
    '#ifdef SIGNS',
    '      { float row = floor(r1 * 31.99), col = floor(r2 * 3.999), asp = 7.6; float ks = min(1.0, (sw - 2.0 * pier) / (signH * asp * 0.96)); vec2 su = vec2((sx - sw * 0.5) / (signH * asp * ks) + 0.5, (y - (sy0 + sy1) * 0.5) / (signH * ks) + 0.5); if (abs(su.y - 0.5) > 0.45) su.x = 0.012; su = clamp(su, vec2(0.012, 0.04), vec2(0.988, 0.96)); vec2 k4 = vec2(1.0 / (signH * asp * 4.0), 1.0 / (signH * 32.0)) / ks; vec4 s = textureGrad(tSigns, vec2((col + su.x) * 0.25, 1.0 - (row + 1.0 - su.y) / 32.0), vec2(dFdx(u), dFdx(y)) * k4, vec2(dFdy(u), dFdy(y)) * k4); sg = s.rgb * s.rgb; glow = s.a; }',
    '#endif',
    '      float inB = inS * cov(y, sy0, sy1, w.y); vec3 front = mix(cS * 0.8 * (0.70 + 0.35 * big), sg, inB); { float e = inS * (line(y, sy1, 0.05, w.y) + line(y, sy0, 0.05, w.y)); front = mix(front, vec3(0.30, 0.30, 0.29), min(e, 1.0) * 0.8); } fRough = mix(fRough, 0.55, inS); nt *= 1.0 - inS; fMetal *= 1.0 - inS;',
    '      float open = shopOpen(uHr.x, h11(id + 8.8), step(r2, 0.5)); fEmi += sg * inB * uHr.y * (0.28 + 2.2 * glow) * mix(0.35, 1.0, open);',
    '      float dg = 0.22; vec2 q = vec2(sx, y) - v.xy / v.z * dg; float gx = cov(q.x, pier + 0.06, sw - pier - 0.06, w.x) * cov(sx, pier + 0.02, sw - pier - 0.02, w.x), gy = cov(q.y, kick, sy0 - 0.1, w.y);',
    '      float dgl = cov(q.x, doorX - 0.4, doorX + 0.4, w.x) * cov(q.y, 0.25, 2.2, w.y), fr = max(line(q.x, doorX - 0.5, 0.08, w.x), line(q.x, doorX + 0.5, 0.08, w.x)) * cov(q.y, 0.0, sy0, w.y); float panes = max(1.0, floor((sw - 2.0 * pier) / 1.9)); fr = max(fr, grid(q.x - pier, (sw - 2.0 * pier) / panes, 0.05, w.x)); fr = max(fr, line(q.y, 2.45, 0.06, w.y));',
    '      float glz = gx * mix(gy, dgl, cov(q.x, doorX - 0.5, doorX + 0.5, w.x) * step(q.y, 2.3)) * (1.0 - fr) * step(y, sy0);',
    '      float shut = (1.0 - open) * step(0.45, h11(id + 5.2));',                              // some have the shutter down
    '      if (shut > 0.5) { float s = inS * step(y, sy0); front = mix(front, (r1 < 0.6 ? vec3(0.27, 0.28, 0.28) : cS * 0.6 + 0.05) * (0.72 + 0.28 * sin(y * 78.0) * smoothstep(0.05, 0.015, w.y)) * (0.5 + 0.3 * big + 0.25 * streak) * (0.65 + 0.35 * smoothstep(0.0, 0.7, y)), s); if (near > 0.0 && h11(id + 12.0) < 0.55 * age + 0.2) front = over(front, paint(vec2(sx - sw * (0.38 + 0.24 * r2), y - 1.45), 2.1, h11(id + 14.0), dX, dY), s * 0.92 * near * (0.88 + 0.12 * sin(y * 78.0))); glz = 0.0; fRough = mix(fRough, 0.5, s); nt.y += s * 0.4 * cos(y * 78.0) * smoothstep(0.05, 0.015, w.y); }',
    '      else if (near > 0.0) {',   // the panel under the window, the door's handle, stickers by the door
    '        float pk = inS * cov(y, 0.0, kick - 0.06, w.y) * (1.0 - cov(sx, doorX - 0.5, doorX + 0.5, w.x)), pw = (sw - 2.0 * pier) / panes, px = abs(fract((sx - pier) / pw) - 0.5) * pw; float rim = max(line(px, pw * 0.5 - 0.11, 0.025, w.x) * cov(y, 0.09, kick - 0.13, w.y), (line(y, 0.09, 0.025, w.y) + line(y, kick - 0.13, 0.025, w.y)) * cov(px, -1.0, pw * 0.5 - 0.11, w.x)); front *= 1.0 - 0.55 * pk * rim * near; front *= 1.0 - 0.35 * pk * smoothstep(0.35, 0.0, y);',
    '        float hd = line(q.x, doorX + (r3 < 0.5 ? 0.33 : -0.33), 0.035, w.x) * cov(q.y, 0.85, 1.35, w.y) * inS; front = mix(front, vec3(0.62, 0.61, 0.58), hd); glz *= 1.0 - hd; fRough = mix(fRough, 0.3, hd);',
    '        if (h11(id + 16.0) < 0.3) { float side = r3 < 0.5 ? 1.0 : -1.0; vec4 st = mark((vec2((sx - doorX) * side - 0.52, y - 0.7)) / 0.55, vec2(3.0, 2.0), 1.0, dX / 0.55, dY / 0.55) * near * inS; front = over(front, st, 1.0); glz *= 1.0 - st.a; } }',
    '      wall = mix(wall, front, inS); wGlass = glz * inS; f0 = 0.06; fOcc *= mix(1.0, 0.8, inS * step(y, sy0));',
    '{ vec3 lc = mix(vec3(1.0, 0.80, 0.55), vec3(0.94, 0.97, 1.0), step(0.5, r2)); vec3 s = vec3(sw - 2.0 * pier, g, 6.5 + 2.0 * r3); cGlass = photo(vec2(clamp(q.x - pier, 0.02, s.x - 0.02), clamp(q.y, 0.02, g - 0.02)), vec3(-v.x, -v.y, v.z), s, room4s, r3 < 0.5 ? 1.0 : -1.0, lc * uHr.y * mix(0.14, 1.45, open)); }',
    '      fSun *= mix(1.0, sk > 0.0 ? cov(y + sn.y * sk * dg * 0.0, 0.0, sy0 - sn.y * sk * dg, w.y + 0.02) : 1.0, inS * step(y, sy0));',
    '    } else {',
    '      vec3 cB = base == 2.0 ? cT * 0.92 : base == 1.0 && si != 1 ? mix(cW, cT, step(0.5, h11(seed + 8.0))) : base == 3.0 ? mix(cT, vec3(0.16, 0.16, 0.17), 0.6) : cW * 0.95;',
    '      float rg = base == 2.0 || (base == 1.0 && si != 1 && P3.x >= 4.0) ? max(grid(y, 0.56, 0.035, w.y), grid(u + fract(floor(y / 0.56) * 0.5) * 1.3, 1.3, 0.03, w.x) * (base == 2.0 ? 1.0 : 0.0)) : 0.0;',
    '      wall = mix(wall, cB * (0.55 + 0.45 * tex) * (0.8 + 0.2 * big) * mix(1.0, 0.72 + 0.28 * smoothstep(0.0, 1.2, y), age) * (1.0 - 0.38 * rg), base == 0.0 ? 0.0 : 1.0);',
    '      float gb = base == 3.0 ? 3.1 : base == 4.0 ? 4.6 : base == 2.0 ? 3.3 : bw, ed = 0.4, n = max(1.0, floor((L - 2.0 * ed) / gb + 0.5)), sw = (L - 2.0 * ed) / n, k = clamp(floor((u - ed) / sw), 0.0, n - 1.0), sx = u - ed - (k + 0.5) * sw, rk = h11(k * 7.0 + seed); bool main = (wf & 12) != 0 || face == 1; float dk = main ? floor(n * (base == 1.0 ? (h11(seed + 1.0) < 0.5 ? 0.02 : 0.98) : 0.5)) : -9.0; bool door = abs(k - dk) < 0.5 && L > 3.5;',
    '      float ow = base == 3.0 ? sw - 0.3 : base == 4.0 ? min(3.4, sw - 0.8) : base == 2.0 ? min(2.1, sw - 0.9) : min(1.05, sw - 0.6), oh = base == 3.0 ? g - 0.55 : base == 4.0 ? min(3.4, g - 0.6) : base == 2.0 ? min(3.0, g - 0.75) : 1.75, os = base == 3.0 ? 0.12 : base == 4.0 ? (rk < 0.5 ? 0.0 : 1.2) : base == 2.0 ? 0.55 : max(0.9, g - oh - 0.7), dp = base == 3.0 ? 0.35 : 0.22;',
    '      if (door) { os = base == 1.0 && si == 1 ? 0.35 : 0.0; ow = base == 1.0 ? 1.25 : base == 4.0 ? ow : min(2.4, sw - 0.5); oh = min(base == 1.0 ? 2.75 : 2.9, g - os - 0.35); dp = 0.4; }',
    // what is fixed to the wall between the openings, and what is painted and pasted on it
    '      if (near > 0.0 && y < 3.4 && base != 3.0) { float gap = sx - 0.5 * sw * sign(sx), hs = h11(k * 3.0 + step(0.0, sx) + seed + 21.0); bool rough2 = base == 4.0 || base == 0.0 || si == 0 || si == 18;',   // gap: from the middle of the pier
    '        if (rough2 && y < 2.6) { float c9 = floor(u / 5.5), t9 = h11(c9 * 5.0 + seed + 40.0); if (t9 < 0.5 * age) { vec4 g = paint(vec2(u - (c9 + 0.2 + 0.6 * h11(c9 + 31.0)) * 5.5, y - 1.0 - 0.5 * t9), 1.1 + 1.0 * h11(c9 + seed + 3.0), h11(c9 + seed + 44.0), dX, dY); g.rgb *= 0.35 + 0.5 * tex; wall = over(wall, g, 0.8 * near); } else if (t9 > 0.90) { float n3 = floor((u - c9 * 5.5) / 0.72); if (n3 < 5.0) wall = over(wall, mark(vec2((fract((u - c9 * 5.5) / 0.72) - 0.5) * 0.72 + 0.5, y - 0.75), vec2(floor(h11(n3 + c9) * 2.999), 2.0), 1.0, dX, dY), near); } }',
    '        if (sw - (base == 1.0 ? 1.05 : 2.1) > 0.55) { if (door && gap < 0.0 == (h11(seed + 6.0) < 0.5) && base != 4.0) wall = over(wall, mark((vec2((sx - sign(sx) * ((base == 1.0 ? 1.25 : min(2.4, sw - 0.5)) * 0.5 + 0.34)), y - 1.45)) / 0.62 + 0.5, vec2(0.0, 3.0), 1.0, dX / 0.62, dY / 0.62), near);',
    '          else if (hs < 0.07 && L > 9.0) wall = over(wall, mark((vec2(gap, y - 0.75)) / 0.8 + 0.5, vec2(2.0, 3.0), 1.0, dX / 0.8, dY / 0.8), near); } }',
    '      if (L > 2.4 && (door || (base != 0.0 || rk < 0.6))) {',
    '        float inO = cov(sx, -ow * 0.5, ow * 0.5, w.x) * cov(y, os, os + oh, w.y); vec2 q = vec2(sx, y) - v.xy / v.z * dp; float inP = cov(q.x, -ow * 0.5, ow * 0.5, w.x) * cov(q.y, os, os + oh, w.y);',
    '        float tr = cov(sx, -ow * 0.5 - 0.16, ow * 0.5 + 0.16, w.x) * cov(y, os - 0.1, os + oh + 0.24, w.y) * (1.0 - inO); if (base < 3.0) wall = mix(wall, cT * tS, tr);',
    '        if (inO > 0.001) { vec3 cF = cD * 0.9; float f = 1.0, gz; vec2 g2 = vec2(q.x + ow * 0.5, q.y - os);',
    '          if (base == 4.0 && (door || rk < 0.5)) { cF = mix(vec3(0.32, 0.33, 0.33), mix(vec3(0.10, 0.20, 0.16), vec3(0.24, 0.10, 0.08), h11(rk * 9.0)), step(0.45, rk + 0.3)) * (0.75 + 0.25 * sin(q.y * 60.0) * smoothstep(0.06, 0.02, w.y)) * (0.75 + 0.25 * big); }',
    '          else if (door) { float half2 = ow > 1.6 ? 1.0 : 0.0; f = max(1.0 - cov(g2.x, 0.12, ow - 0.12, w.x), 1.0 - cov(g2.y, 0.35, oh - 0.12, w.y)); f = max(f, line(g2.y, 2.2, 0.1, w.y)); if (half2 > 0.5) f = max(f, line(g2.x, ow * 0.5, 0.16, w.x)); cF = base == 1.0 ? mix(vec3(0.10, 0.035, 0.025), mix(vec3(0.03, 0.05, 0.045), vec3(0.16, 0.08, 0.035), h11(seed + 4.0)), h11(seed + 5.0)) : cD; if (base == 1.0) f = max(f, 1.0 - cov(g2.x, 0.3, ow - 0.3, w.x) * max(cov(g2.y, 1.1, 2.0, w.y), cov(g2.y, 2.3, oh - 0.14, w.y))); }',
    '          else { vec2 pn = base == 3.0 ? vec2(2.0, 1.0) : base == 2.0 ? vec2(3.0, 3.0) : vec2(1.0, 2.0); f = max(1.0 - cov(g2.x, 0.06, ow - 0.06, w.x), 1.0 - cov(g2.y, 0.06, oh - 0.06, w.y)); f = max(f, max(grid(g2.x, ow / pn.x, 0.05, w.x) * step(1.5, pn.x), grid(g2.y, oh / pn.y, 0.05, w.y) * step(1.5, pn.y))); if (base == 1.0) f = max(f, grid(q.x, 0.13, 0.016, w.x) * 0.9); }',
    '          gz = (1.0 - f) * inP; wall = mix(wall, mix(cB * 0.7, cF, inP), inO); wGlass = gz * inO; fRough = mix(fRough, 0.45, inO); nt *= 1.0 - inO; fOcc *= mix(1.0, 0.6, inO); fSun = mix(fSun, sk > 0.0 ? cov(q.y + sn.y * sk * dp, os, os + oh, w.y + 0.02) * cov(q.x + sn.x * sk * dp, -ow * 0.5, ow * 0.5, w.x + 0.02) : 0.0, inO);',
    '          float wide = base == 3.0 ? sw * 3.0 : 4.0; vec3 li = vec3(1.0, 0.86, 0.66) * uHr.y * (base == 1.0 ? step(rk, uHr.z) * 0.9 : base == 4.0 ? 0.25 : 0.5); wide = max(wide, sw); float rx = base == 3.0 ? mod(u - ed, wide) : base == 2.0 ? mod(k, 2.0) * sw + q.x + sw * 0.5 : clamp(q.x + 2.0, 0.05, 3.95); if (base == 2.0) wide = sw * 2.0; cGlass = photo(vec2(clamp(rx, 0.02, wide - 0.02), clamp(q.y, 0.02, g - 0.02)), vec3(-v.x, -v.y, v.z), vec3(wide, g, base == 1.0 ? 4.5 : 8.0), base == 1.0 ? 20.0 + floor(h11(seed + 2.2) * 11.99) : 32.0 + floor(h11(seed + 3.1) * 3.99), 1.0, li); f0 = 0.07; }',
    '        if (door && near > 0.0 && base != 4.0) { float nd = 2.0 + floor(h11(seed + 60.0) * 1.7), m = floor(100.0 + 899.0 * h11(seed + 61.0)), dx = sx / 0.17 + nd * 0.5, d = floor(dx); if (d >= 0.0 && d < nd) { float dg = mod(floor(m / pow(10.0, nd - 1.0 - d) + 0.01), 10.0); if (d < 0.5) dg = max(dg, 1.0); vec2 p = vec2(fract(dx), (y - os - oh + 0.44) / 0.24), c = vec2(mod(dg, 4.0) * 0.25, floor(dg / 4.0) * 0.33); if (p.y > 0.0 && p.y < 1.0) { vec2 kk = vec2(0.25 / 0.17, 0.33 / 0.24); vec4 mk = mark(vec2(c.x + p.x * 0.25, 1.0 - c.y - 0.33 * (1.0 - p.y)), vec2(3.0), 1.0, dX * kk, dY * kk) * near; wall = over(wall, mk, 1.0); wGlass *= 1.0 - mk.a; } } }',
    '      } }'
  ];
  F.FHEAD = FHEAD; F.ROOM = ROOM;

  F.init = function () {
    table();
    var low = R.qname === 'low', high = R.qname === 'high';
    var g = F.quad = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
    var m = F.mat = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, side: T.DoubleSide });
    m.defines = { STANDARD: '' }; if (!low) { m.defines.RELIEF = 1; } m.defines.ROOMS = 1; m.defines.MIRROR_N = high ? 7 : low ? 0 : 5; m.defines.MIRROR_K = high ? '1.75' : '2.1'; if (F.U.tSigns.value) m.defines.SIGNS = 1;
    m.customProgramCacheKey = function () { return 'gb-facade'; }; m.shadowSide = T.BackSide;   // (only the walls turned from the sun are drawn in the shadow map: the same shadow, and the lit ones can't speckle)
    var sl = RP.Scans.L[RP.Scans.id.stone], fx = function (v) { return v.toFixed(4); };
    var main = FMAIN.join('\n').replace('GROUNDFLOOR', FGROUND.join('\n')).replace('STONE_S', fx(1 / sl[1])).replace('STONE_C', 'vec3(' + [2, 3, 4].map(function (i) { return fx(1 / sl[i]); }) + ')').replace('STONE_R', fx(1 / sl[5]));
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, F.U, RP.Sky.U, { uSA: RP.Scans.uSA, uSB: RP.Scans.uSB });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VHEAD).replace('#include <beginnormal_vertex>', VBASE).replace('#include <begin_vertex>', VPOS);
      s.fragmentShader = s.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + RP.Scans.glsl() + RP.Sky.GLSL + '\n' + RP.CityLight.MIRROR + '\n' + FHEAD + '\n' + RP.Night.HOURS + '\n' + ROOM)
        .replace('#include <map_fragment>', main)
        .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = fRough;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor = fMetal;')
        .replace('#include <normal_fragment_begin>', 'float faceDirection = gl_FrontFacing ? 1.0 : -1.0; vec3 normal = normalize((viewMatrix * vec4(fN, 0.0)).xyz); vec3 nonPerturbedNormal = normal;').replace('#include <normal_fragment_maps>', '')
        .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance += fEmi;')
        .replace('#include <aomap_fragment>', 'reflectedLight.indirectDiffuse *= fOcc; reflectedLight.indirectSpecular *= fOcc;');
    };
    m.defines.SUN_PART = 'fSun'; m.defines.CITY_N = 'vec3(-vD.w, 0.0, vD.z)';
    var d = F.depth = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, side: T.DoubleSide });
    d.customProgramCacheKey = function () { return 'gb-facade-dep'; }; F.first = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2, fog: false }); F.first.customProgramCacheKey = function () { return 'gb-facade-first'; };
    F.first.onBeforeCompile = d.onBeforeCompile = function (s) { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VHEAD).replace('#include <begin_vertex>', VBASE + '\n' + VPOS).replace('#include <beginnormal_vertex>', ''); };
  };
  // (the walls are drawn twice: first only how far away they are, which costs next to nothing, so that the long shader runs once a pixel
  // and never for a wall that another one hides: a fifth to a third off the whole frame, tests/light-cost.js)
  // a mesh of walls: buf from the worker, 32 bytes each
  F.mesh = function (buf, box) {
    var g = new T.InstancedBufferGeometry(), n = buf.byteLength / 32; g.index = F.quad.index; g.setAttribute('position', F.quad.attributes.position); g.instanceCount = n;
    var i16 = new T.InstancedInterleavedBuffer(new Int16Array(buf), 16), u16 = new T.InstancedInterleavedBuffer(new Uint16Array(buf), 16), u8 = new T.InstancedInterleavedBuffer(new Uint8Array(buf), 32);
    g.setAttribute('aSeg', new T.InterleavedBufferAttribute(i16, 4, 0)); g.setAttribute('aY', new T.InterleavedBufferAttribute(u16, 4, 4)); g.setAttribute('aS', new T.InterleavedBufferAttribute(u8, 4, 16));
    g.setAttribute('aF', new T.InterleavedBufferAttribute(u8, 4, 20)); g.setAttribute('aU', new T.InterleavedBufferAttribute(u16, 2, 12)); g.setAttribute('aE', new T.InterleavedBufferAttribute(u8, 4, 28));
    g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new T.Sphere());
    var m = new T.Mesh(g, F.mat); m.customDepthMaterial = F.depth; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'walls';
    if (box.max.x - box.min.x > 400) return m;   // (the far-off city, far.js: behind the tiles near you, which have hidden it already)
    var f = new T.Mesh(g, F.first); f.matrixAutoUpdate = false; f.renderOrder = -5; f.name = 'walls first'; m.add(f);
    return m;
  };
})();
