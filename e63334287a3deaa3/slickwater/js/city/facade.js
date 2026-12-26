/*
 * The buildings' walls (RP.Facade): one material draws every facade in the city, 44 forms from brownstone to glass tower, each in any of
 * the 85 materials of walls.js. tools/looks/looks.py picks both for every building from the City's records, and by hand for the well-known ones.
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
 * The forms are the table F.STYLES: change a look there. A tile gives a building its form, its tint (0 to 7: one of the form's own eight colours;
 * from 8 on: the material tint - 8 of walls.js), a seed (bits 0 1: which trim, 2 3: which dark, 4 to 6: which plain brick behind) and flags (1 shops,
 * 2 a street runs through it, 4 balconies). F.look and F.lay tell other files the same colours and the same places of the windows.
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
  // base: street floor without shops: 0 plain 1 house door 2 stone lobby 3 glass lobby 4 loading doors 5 the big door of a firehouse
  // grp gap: windows stand in groups of grp, gap metres apart (bay is then from group to group) · bf cf: at most so many storeys over the street
  // floor in the stone of the trim, and so many at the top set off by a band · crown: 1 the top ones in the trim's stone too · arc: 1 round heads on the
  // top floor, 2 on the last floor of the base, 4 one arch over a group at the head of every ak storeys · quoin: corner stones · pd: how far the
  // windows and what is between the floors lie behind the piers · fin: how far the uprights stand out from the glass · back: sides and rear are
  // plain brick with plain windows (the materials' names) · all: alike on every side, no blank walls · flats: towers of flats and hotels: over 40 m no blank sides either (old lofts keep theirs) · span 3: the wall's own brick, set back 4: trim stone
  // mix: [share of columns with small windows, how wide those are, share with wide ones]: flats have a small window for the bathroom and a wide one for the living room (F.col)
  var D = { mix: 0, grp: 1, gap: 0.3, bf: 0, cf: 0, crown: 0, arc: 0, ak: 0, quoin: 0, pd: 0, fin: 0, back: '', all: 0, flats: 0, bay: 2, w: 1, h: 1.7, sill: 0.8, dep: 0.14, type: 1, px: 1, py: 2, lint: 1, lh: 0.22, sills: 1, span: 0, tex: 'brick', belt: 0, bh: 0.2, f0: 0.11, bl: 0.5, ac: 0, jw: 0, jh: 0, edge: 0.35, rough: 0.9, par: 0.9, cor: 0, ch: 0.5, base: 1, metal: 0 };
  function st(o, wall, trim, dark) { var s = {}; for (var k in D) s[k] = o[k] == null ? D[k] : o[k]; s.wall = wall.split(' '); s.trim = trim.split(' '); s.dark = dark.split(' '); return s; }
  var PLAIN = 'red brownred darkred tan lightbrown brownred buff red', LIGHT = 'tan buff lightbrown red brownred greybrick tan salmon';
  var STONE = '#cbbfa6 #b9ab90 #d8cfba #c4b79e #a99b82 #d2c6ae #bdb096 #cfc4ad', BLACK = '#191b1c #23211f #2a2c2d #1c2420 #302a26 #17191c #26292c #202020';
  var REDS = '#87503f #6e3f34 #a0644a #6c473a #a98d6d #b99f79 #8d725a #5f3630';
  F.STYLES = [
    /* 0 tenement   */ st({ back: PLAIN, bay: 1.9, w: 0.95, h: 1.72, sill: 0.72, lint: 2, lh: 0.32, tex: 'brick', ac: 0.22, cor: 1, ch: 1.0, bl: 0.6 }, '#8c4b3a #9c5a44 #7a3b30 #a9705a #b58a68 #8a5846 #6e3a30 #b7a184', '#cbbd9c #b5a588 #8a5a48 #d6ccb6 #ddd5c4 #a39374 #6d4c3e #c8b99e', '#3c4a3e #4a3029 #262a2b #57473a #2c3a34 #3a2a24 #6f6a5c #1f2223'),
    /* 1 brownstone */ st({ back: PLAIN, bay: 1.95, w: 1.05, h: 1.95, sill: 0.62, dep: 0.17, lint: 2, lh: 0.34, tex: 'stone', cor: 1, ch: 0.85, ac: 0.12, bl: 0.6, belt: 1, bh: 0.1 }, '#6d4a3b #7a5242 #5f4035 #83604d #8b6a55 #70503f #917259 #79594a', '#654436 #735040 #573a30 #7b5947 #82634f #694a3a #896b53 #70523f', '#2b2320 #35281f #1f2223 #4a382c #2a2a28 #3d2f27 #26211e #433227'),
    /* 2 cast iron  */ st({ back: PLAIN, bay: 2.15, w: 1.7, h: 2.85, sill: 0.56, dep: 0.38, lint: 3, lh: 0.3, tex: 'stucco', cor: 1, ch: 1.35, belt: 1, bh: 0.42, rough: 0.55, edge: 0.3, bl: 0.3, base: 2 }, '#d6d0c1 #e2ded4 #bcc2bd #c5b89f #909b94 #d1c8b3 #a5a294 #46524f', '#cdc6b5 #d9d4c8 #b0b7b1 #b9ab90 #86918a #c6bca4 #999685 #3d4946', BLACK),
    /* 3 loft       */ st({ back: LIGHT, bf: 2, cf: 1, bay: 3.1, w: 2.45, h: 2.15, sill: 0.8, dep: 0.24, type: 1, px: 3, py: 2, lint: 1, lh: 0.28, tex: 'brickbuff', belt: 3, bh: 0.35, cor: 2, ch: 1.1, edge: 0.6, bl: 0.35, base: 2 }, '#b7a386 #8f5b47 #a8947a #744636 #c2b196 #997a61 #80695a #ae8d70', STONE, '#2a3330 #3a3630 #23282a #4a4438 #1f2422 #38302a #55584f #2b2b2b'),
    /* 4 prewar     */ st({ mix: [0.22, 0.56, 0.28], bf: 2, cf: 1, bay: 2.75, w: 1.25, h: 1.62, sill: 0.8, dep: 0.16, type: 2, px: 3, py: 4, lint: 0, sills: 1, tex: 'brickbuff', belt: 5, bh: 0.35, cor: 2, ch: 0.95, ac: 0.2, base: 2, edge: 0.7 }, '#a67a5d #8d5b48 #b59879 #7b4b3d #be a688 #98694f #ac896a #704639'.replace('#be a688', '#bea688'), STONE, '#2a2a28 #3a3d3a #4a463e #242628 #5a5a54 #302c28 #1e2020 #43403a'),
    /* 5 limestone  */ st({ back: LIGHT, bf: 2, cf: 2, bay: 2.15, w: 1.2, h: 1.95, sill: 0.8, dep: 0.3, type: 1, lint: 1, lh: 0.25, tex: 'stone', jw: 1.5, jh: 0.62, belt: 4, bh: 0.45, cor: 2, ch: 1.35, edge: 0.8, rough: 0.8, bl: 0.4, base: 2 }, '#c6baa1 #d1c7b1 #bab097 #ccc0a8 #b2a68d #d7ceba #c0b59c #aa9e87', '#cfc4ad #d9d0bc #c4baa3 #d5cab3 #bdb199 #dfd7c4 #cabfa7 #b5a992', '#3a4038 #2b2c2b #4b4a40 #22262a #55503f #2f3a36 #1e2022 #3a332c'),
    /* 6 deco       */ st({ bf: 3, cf: 1, pd: 0.18, bay: 1.95, w: 1.2, h: 1.85, sill: 0.8, dep: 0.26, type: 1, lint: 0, sills: 0, span: 1, tex: 'stone', jw: 0, jh: 0.75, cor: 3, ch: 1.4, edge: 1.0, rough: 0.8, bl: 0.4, base: 2 }, '#c5b699 #bcab8d #a88e71 #cdc1a7 #9d7d63 #b1a389 #8f6d57 #c7bca5', STONE, '#4a4c4a #55483a #3a3f42 #5c5a50 #2e3336 #6a5a48 #41454a #37302a'),
    /* 7 postwar    */ st({ mix: [0.2, 0.36, 0.2], flats: 1, bay: 3.5, w: 2.15, h: 1.42, sill: 0.92, dep: 0.1, type: 6, px: 3, py: 1, lint: 0, sills: 1, tex: 'brickbuff', cor: 3, ch: 0.35, edge: 0.5, ac: 0.55, base: 3, bl: 0.6 }, '#d5d1c7 #b7b2a6 #a3745d #8f604d #c2b299 #9c8a75 #d9d5cd #805b4d', '#bdb8ad #aaa598 #b5a48f #a3917d #c9bda6 #958a7a #c4c0b6 #96796a', '#9a9d9c #6a6d6c #3a3c3d #b4b4ae #505350 #82827c #2c2e30 #747068'),
    /* 8 project    */ st({ mix: [0.24, 0.55, 0], flats: 1, bay: 3.0, w: 1.5, h: 1.3, sill: 0.95, dep: 0.1, type: 6, px: 2, py: 2, lint: 0, sills: 1, tex: 'brick', cor: 3, ch: 0.3, edge: 0.8, ac: 0.3, base: 0, bl: 0.55 }, '#8b5544 #945d49 #7f4c3d #9a6751 #875240 #905b49 #a06c54 #7c4c40', '#a99c88 #9c8f7d #b5a996 #8f8474 #a4977f #b0a48f #988b78 #ada08b', '#c4c2b8 #8f908c #55584f #b0aca0 #6f726c #d0cec4 #7a7a74 #a09c90'),
    /* 9 intl       */ st({ all: 1, fin: 0.14, bay: 1.45, w: 1.33, h: 2.55, sill: 0.55, dep: 0.13, type: 5, px: 1, py: 1, lint: 0, sills: 0, span: 1, tex: 'stucco', edge: 0.1, rough: 0.42, metal: 0.6, cor: 0, f0: 0.14, bl: 0.35, base: 3, par: 0.4 }, '#202327 #2b2824 #3a3b3b #4a4945 #24292d #584f46 #303538 #74746f', '#2a2e32 #35312c #454646 #565550 #2f353a #655b50 #3b4145 #83837d', '#14181b #1f1c18 #22272a #2a2a28 #161c20 #2e2822 #1d2225 #2d3032'),
    /* 10 punched   */ st({ flats: 1, bay: 1.85, w: 1.22, h: 1.75, sill: 0.8, dep: 0.2, type: 6, px: 1, py: 1, lint: 0, sills: 0, tex: 'stone', jw: 1.85, jh: 1.2, edge: 0.6, rough: 0.45, cor: 0, f0: 0.13, bl: 0.35, base: 2, par: 0.6 }, '#9b8a7e #8b8c8b #b0a69a #7e7370 #a2998f #bfb7a9 #706b67 #937f78', '#a7968a #979897 #bbb1a5 #8a7f7b #ada49a #cac2b4 #7c7672 #9f8b84', '#22262a #2b2c2e #1c2226 #30302e #262b30 #1f2224 #34302c #20262b'),
    /* 11 glass     */ st({ all: 1, bay: 1.55, w: 1.5, h: 2.75, sill: 0.35, dep: 0.03, type: 5, px: 1, py: 1, lint: 0, sills: 0, span: 2, tex: 'stucco', edge: 0.02, rough: 0.35, metal: 0.7, cor: 0, f0: 0.24, bl: 0.22, base: 3, par: 0.3 }, '#a3adb2 #8a969d #b9c1c5 #67747c #c6cbce #929da3 #566067 #adb5b9', '#8fb0bb #9dbbb4 #a4b2bb #7fa3b4 #b9c4c8 #8aa9ae #93a6b5 #a9b9ba', '#3a474e #37484a #434c52 #2d3f4a #4c5558 #34454b #3b4650 #454f52'),
    /* 12 condo     */ st({ flats: 1, bay: 3.2, w: 2.35, h: 2.2, sill: 0.5, dep: 0.2, type: 6, px: 2, py: 1, lint: 0, sills: 0, tex: 'brickbuff', cor: 3, ch: 0.3, edge: 0.5, f0: 0.11, bl: 0.4, base: 3 }, '#6c6b69 #8b6b59 #b3aca0 #4c4c4e #9b8c7b #c6c2ba #7b5749 #a5a098', '#7a7977 #9a7a67 #c0b9ad #5a5a5c #a99a89 #d2cec6 #8a6556 #b2ada5', '#1e2022 #2a2c2e #34363a #17191b #403c38 #25282b #1b1e20 #2e3032'),
    /* 13 civic     */ st({ bf: 1, bay: 3.4, w: 1.45, h: 2.75, sill: 0.9, dep: 0.48, type: 2, px: 2, py: 4, lint: 2, lh: 0.45, tex: 'stone', jw: 1.8, jh: 0.75, cor: 2, ch: 1.6, belt: 2, bh: 0.5, edge: 1.2, rough: 0.8, bl: 0.25, base: 2 }, '#ccc2ae #d6cdba #c0b6a1 #b7ad99 #d9d2c2 #c7bca6 #aea48f #d1c8b5', '#d4cbb8 #ded6c4 #c9c0ac #c0b6a3 #e0d9ca #cfc5b0 #b8ae9a #d8d0be', '#2c302e #3a3630 #26282a #444037 #1f2424 #35302a #4a4c46 #222526'),
    /* 14 church    */ st({ bf: 0, bay: 4.6, w: 1.5, h: 5.2, sill: 2.4, dep: 0.5, type: 7, px: 2, py: 5, lint: 3, lh: 0.4, tex: 'ashlar', cor: 2, ch: 0.7, edge: 1.2, bl: 0, base: 0, par: 0.6 }, '#8b8072 #7c6d5f #9b9184 #6e5648 #aea391 #857a6c #625a50 #a1978a', '#a3988a #94867a #b0a698 #84695a #c0b5a3 #9c9184 #797066 #b4aa9d', '#2a1f1a #35261d #1f1c1a #3a2f26 #2c2420 #241f1c #40322a #1c1a19'),
    /* 15 industrial*/ st({ bay: 3.7, w: 2.75, h: 2.4, sill: 0.95, dep: 0.24, type: 3, px: 6, py: 5, lint: 3, lh: 0.3, tex: 'brickold', cor: 3, ch: 0.45, edge: 0.6, bl: 0.1, base: 4, par: 0.7 }, '#8d5c48 #9a6b52 #774a3c #a7846b #b3a48f #6d5d53 #bfb5a4 #7f6c5f', '#a08f7a #8d6a54 #9a8b78 #b4a28b #bfb29e #847566 #cbc2b2 #8f7f70', '#3a4a42 #55584f #2b2f2e #6a6a5c #4a3a2e #394246 #7a7468 #24282a'),
    /* 16 school    */ st({ bay: 4.4, w: 3.3, h: 2.35, sill: 0.95, dep: 0.24, type: 2, px: 6, py: 4, lint: 1, lh: 0.3, tex: 'brickbuff', cor: 2, ch: 0.8, edge: 1.0, bl: 0.55, base: 0, belt: 0 }, '#a6785a #9c6c53 #b58d6c #8b5c49 #c1a687 #7e5c4d #ae9378 #94715c', STONE, '#4a5a50 #6a5a48 #3a4448 #7a7060 #2f3a36 #55483a #8a8474 #36302a'),
    /* 17 theatre   */ st({ back: PLAIN, bay: 3.2, w: 1.2, h: 2.1, sill: 0.9, dep: 0.24, type: 1, lint: 2, lh: 0.35, tex: 'brickbuff', cor: 2, ch: 1.2, belt: 2, bh: 0.4, edge: 1.4, bl: 0.6, base: 2 }, '#c2ae8b #b79a75 #a7886b #cfc1a3 #90715a #c7b697 #9b8469 #b29f81', STONE, '#2a2420 #3a2c24 #1f1f1e #4a3a2c #2f2a24 #44382e #26221f #35302a'),
    /* 18 taxpayer  */ st({ bay: 3.0, w: 1.9, h: 1.6, sill: 0.8, dep: 0.12, type: 6, px: 2, py: 2, lint: 0, sills: 1, tex: 'brick', cor: 3, ch: 0.45, edge: 0.4, bl: 0.5, base: 0, par: 0.8 }, '#af a591 #8f604c #c2baac #7b7369 #a48060 #cdc7bd #705b50 #968878'.replace('#af a591', '#afa591'), STONE, BLACK),
    /* 19 ribbon    */ st({ all: 1, bay: 1.45, w: 1.45, h: 1.72, sill: 0.95, dep: 0.1, type: 4, px: 1, py: 1, lint: 0, sills: 1, tex: 'brickbuff', cor: 3, ch: 0.35, edge: 0.3, f0: 0.1, bl: 0.45, base: 3, rough: 0.7 }, '#c7c4bc #b3b1ab #a8a399 #d3d1cb #8f8d89 #bfb7a7 #99958f #b6ae9f', '#b5b2aa #a19f99 #96918a #c2c0ba #7f7d79 #ada595 #88847e #a49c8d', '#5a5e60 #787c7d #3b3f41 #8e9190 #4a4c4c #2f3335 #6a665e #a2a4a2'),
    /* 20 concrete  */ st({ flats: 1, bay: 2.5, w: 1.62, h: 1.75, sill: 0.85, dep: 0.52, type: 6, px: 1, py: 1, lint: 0, sills: 0, tex: 'concrete', jw: 0, jh: 0, cor: 3, ch: 0.4, edge: 0.5, bl: 0.4, base: 0, par: 0.7 }, '#9b968d #a7a196 #8c877e #b2ac a0 #7e7a72 #9f998d #bdb7ad #918b81'.replace('#b2ac a0', '#b2aca0'), '#a5a097 #b1ab a0 #969188 #bcb6aa #88847c #a9a397 #c7c1b7 #9b958b'.replace('#b1ab a0', '#b1aba0'), '#26292b #33312e #1f2326 #3c3a36 #2a2d30 #45423c #1c2022 #383a3b'),
    /* 21 hotel     */ st({ flats: 1, bay: 3.8, w: 1.95, h: 1.5, sill: 0.85, dep: 0.16, type: 6, px: 2, py: 1, lint: 0, sills: 1, tex: 'brickbuff', cor: 3, ch: 0.4, edge: 0.7, ac: 0.9, base: 3, f0: 0.1, bl: 0.75 }, '#ae9983 #907c6b #c2b7a7 #9f9488 #cdc6ba #7c6c61 #b6a792 #979088', '#bba690 #9e8a79 #cec3b3 #aca195 #d8d1c5 #8a7a6f #c2b39e #a49d95', '#2c2a28 #3b3733 #25282a #4a453e #1f2122 #55504a #302c28 #282c2f'),
    /* 22 rowhouse  */ st({ back: PLAIN, bay: 2.05, w: 0.98, h: 1.68, sill: 0.7, dep: 0.11, type: 2, px: 3, py: 4, lint: 1, lh: 0.2, tex: 'brick', cor: 1, ch: 0.6, ac: 0.08, bl: 0.5 }, '#8f5040 #9b5b49 #804438 #a76850 #b17a60 #855240 #c5b59e #6d3e34', '#c9bda6 #b8a98f #d5cab6 #a89a82 #dcd4c4 #c0b299 #8a6452 #cfc3ad', '#1f2a24 #232323 #2a3438 #3a2420 #1c1e20 #2f3b30 #40302a #262a2e'),
    /* 23 grid      */ st({ all: 1, bay: 4.72, w: 3.05, h: 3.05, sill: 0.85, dep: 0.55, type: 6, px: 1, py: 1, lint: 0, sills: 0, tex: 'stucco', edge: 0.0, rough: 0.7, cor: 0, f0: 0.12, bl: 0.2, base: 3, par: 0.5 }, '#d9d7d1 #d9d7d1 #d9d7d1 #d9d7d1 #d9d7d1 #d9d7d1 #d9d7d1 #d9d7d1', STONE, BLACK),
    /* 24 esb       */ st({ all: 1, pd: 0.2, bay: 3.05, w: 2.05, h: 1.75, sill: 0.85, dep: 0.2, type: 1, px: 2, py: 2, lint: 0, sills: 0, span: 1, tex: 'stone', jh: 0.9, cor: 3, ch: 1.6, edge: 1.2, rough: 0.75, bl: 0.4, base: 2 }, '#c4baa7 #c4baa7 #c4baa7 #c4baa7 #c4baa7 #c4baa7 #c4baa7 #c4baa7', STONE, '#6d6c69 #6d6c69 #6d6c69 #6d6c69 #6d6c69 #6d6c69 #6d6c69 #6d6c69'),
    /* 25 chrysler  */ st({ bay: 2.3, w: 1.25, h: 1.7, sill: 0.85, dep: 0.16, type: 1, lint: 0, sills: 0, span: 1, tex: 'brickbuff', cor: 3, ch: 1.0, edge: 0.8, bl: 0.4, base: 2 }, '#cfccc6 #cfccc6 #cfccc6 #cfccc6 #cfccc6 #cfccc6 #cfccc6 #cfccc6', STONE, '#55575a #55575a #55575a #55575a #55575a #55575a #55575a #55575a'),
    /* 26 wtc       */ st({ all: 1, bay: 1.55, w: 1.53, h: 3.6, sill: 0.2, dep: 0.02, type: 5, px: 1, py: 1, lint: 0, sills: 0, span: 2, tex: 'stucco', edge: 0.02, rough: 0.25, metal: 0.8, cor: 0, f0: 0.34, bl: 0.08, base: 3, par: 0 }, '#b8c2c8 #b8c2c8 #b8c2c8 #b8c2c8 #b8c2c8 #b8c2c8 #b8c2c8 #b8c2c8', '#a4bccb #a4bccb #a4bccb #a4bccb #a4bccb #a4bccb #a4bccb #a4bccb', '#4d5d68 #4d5d68 #4d5d68 #4d5d68 #4d5d68 #4d5d68 #4d5d68 #4d5d68'),
    // ---- from here on every building has a material (walls.js); the colours in the table are for tests only
    /* 27 new law   */ st({ bay: 3.75, w: 0.98, h: 1.74, sill: 0.72, grp: 2, gap: 0.62, lint: 5, lh: 0.36, ac: 0.2, cor: 1, ch: 1.05, bl: 0.6, bf: 1, cf: 1, arc: 1, quoin: 1, back: PLAIN }, REDS, STONE, BLACK),
    /* 28 arched    */ st({ bay: 1.9, w: 0.95, h: 1.72, sill: 0.72, lint: 3, lh: 0.3, belt: 1, bh: 0.16, ac: 0.2, cor: 1, ch: 0.95, bl: 0.6, cf: 1, arc: 1, back: PLAIN }, REDS, STONE, BLACK),
    /* 29 stores    */ st({ bay: 2.05, w: 1.15, h: 1.95, sill: 0.66, dep: 0.18, lint: 1, lh: 0.26, cor: 1, ch: 0.6, bl: 0.35, base: 2, back: PLAIN }, REDS, STONE, BLACK),
    /* 30 round arch*/ st({ bay: 3.3, w: 1.12, h: 2.0, sill: 0.8, dep: 0.26, grp: 2, gap: 0.3, lint: 3, lh: 0.28, span: 3, arc: 4, ak: 3, pd: 0.3, bf: 1, cf: 1, cor: 2, ch: 0.9, bl: 0.3, base: 2, back: PLAIN }, REDS, STONE, BLACK),
    /* 31 three-part*/ st({ bay: 4.15, w: 1.08, h: 2.15, sill: 0.78, dep: 0.28, grp: 3, gap: 0.2, lint: 1, lh: 0.24, span: 4, pd: 0.22, bf: 2, cf: 1, crown: 1, arc: 4, cor: 2, ch: 1.35, edge: 0.45, bl: 0.35, base: 2, back: LIGHT }, REDS, STONE, BLACK),
    /* 32 garment   */ st({ bay: 5.3, w: 1.32, h: 1.95, sill: 0.88, dep: 0.16, grp: 3, gap: 0.16, lint: 0, span: 3, pd: 0.22, bf: 2, cf: 1, cor: 3, ch: 0.6, edge: 0.7, bl: 0.45, ac: 0.08, base: 2 }, REDS, STONE, BLACK),
    /* 33 daylight  */ st({ bay: 5.6, w: 4.75, h: 2.55, sill: 0.95, dep: 0.16, type: 3, px: 9, py: 4, lint: 0, span: 3, pd: 0.18, cor: 3, ch: 0.5, edge: 0.4, bl: 0.15, base: 4, par: 0.8, all: 1 }, REDS, STONE, BLACK),
    /* 34 stripe    */ st({ bay: 2.95, w: 1.5, h: 2.35, sill: 0.75, dep: 0.12, type: 6, px: 1, py: 1, lint: 0, sills: 0, span: 1, pd: 0.42, f0: 0.12, bl: 0.4, edge: 0.7, cor: 0, base: 3, par: 0.6, all: 1 }, STONE, STONE, BLACK),
    /* 35 slabs     */ st({ bay: 1.55, w: 1.49, h: 2.95, sill: 0.1, dep: 0.06, type: 5, px: 1, py: 1, lint: 0, sills: 0, f0: 0.2, bl: 0.35, edge: 0.05, cor: 0, base: 3, par: 0.5, all: 1 }, STONE, STONE, BLACK),
    /* 36 bands     */ st({ bay: 2.4, w: 1.5, h: 1.75, sill: 0.85, dep: 0.14, type: 6, px: 1, py: 1, lint: 0, sills: 0, belt: 1, bh: 0.5, f0: 0.15, bl: 0.35, edge: 0.7, cor: 0, bf: 2, cf: 2, crown: 1, base: 2, par: 0.7, all: 1 }, STONE, STONE, BLACK),
    /* 37 panels    */ st({ bay: 1.5, w: 1.4, h: 1.95, sill: 0.95, dep: 0.07, type: 5, px: 1, py: 1, lint: 0, sills: 0, span: 1, fin: 0.07, f0: 0.13, bl: 0.45, edge: 0.15, cor: 0, base: 3, par: 0.4, all: 1 }, STONE, STONE, BLACK),
    /* 38 firehouse */ st({ bay: 2.3, w: 1.15, h: 1.95, sill: 0.8, dep: 0.2, type: 2, px: 2, py: 2, lint: 5, lh: 0.4, cf: 1, arc: 1, cor: 1, ch: 0.9, quoin: 1, edge: 0.7, bl: 0.5, base: 5, back: PLAIN }, REDS, STONE, BLACK),
    /* 39 decks     */ st({ bay: 5.2, w: 4.7, h: 1.5, sill: 1.15, dep: 0.35, type: 8, px: 1, py: 1, lint: 0, sills: 0, f0: 0, bl: 0, edge: 0.4, cor: 3, ch: 0.4, base: 4, par: 1.0, all: 1 }, STONE, STONE, BLACK),
    /* 40 deco brick*/ st({ mix: [0.25, 0.62, 0], bay: 3.5, w: 1.15, h: 1.75, sill: 0.8, dep: 0.16, grp: 2, gap: 0.42, lint: 0, sills: 1, span: 3, pd: 0.2, bf: 2, cf: 2, cor: 3, ch: 1.1, edge: 1.0, bl: 0.45, ac: 0.12, base: 2 }, REDS, STONE, BLACK),
    /* 41 grand     */ st({ mix: [0.14, 0.6, 0.2], bay: 3.05, w: 1.18, h: 1.85, sill: 0.72, dep: 0.2, type: 1, lint: 5, lh: 0.4, bf: 3, cf: 2, crown: 1, arc: 2, quoin: 1, cor: 2, ch: 1.5, edge: 0.9, bl: 0.5, ac: 0.1, base: 2 }, REDS, STONE, BLACK),
    /* 42 new loft  */ st({ bay: 3.6, w: 3.05, h: 2.6, sill: 0.42, dep: 0.26, type: 6, px: 3, py: 2, lint: 0, sills: 0, f0: 0.13, bl: 0.3, edge: 0.4, cor: 3, ch: 0.3, base: 3, par: 0.7, all: 1 }, STONE, STONE, BLACK),
    /* 43 bay fronts*/ st({ flats: 1, bay: 5.6, w: 4.6, h: 1.55, sill: 0.85, dep: 0.1, type: 6, px: 4, py: 1, lint: 0, sills: 1, ac: 0.5, cor: 3, ch: 0.35, edge: 0.6, bl: 0.6, base: 3 }, REDS, STONE, BLACK)
  ];
  F.PAR = F.STYLES.map(function (s) { return Math.round(s.par * 10); });   // (the worker writes these on the walls)
  F.load = function () { return RP.Shopfront.load(); };   // the shop signs
  F.U = { tSt: { value: null }, tShop: RP.Shopfront.U.tShop, tSigns: RP.Shopfront.U.tSigns, tWin: RP.Shopfront.U.tWin, uGone: RP.Shopfront.U.uGone, uGoneN: RP.Shopfront.U.uGoneN, uWet: RP.wetU, uSR: RP.Scans.uSR, uRain: { value: 0 }, uNight: { value: 0 }, uLitWin: { value: 0 } };   // (the last two are for landmarks.js: how strongly lamps show, and the share of windows lit, both set by night.js)
  // dice without a sine: graphics cards round a sine each in its own way, and fronts.js has to throw the very same numbers as the shader (h11 there)
  F.HASH = 'float h11(float p){ p = fract(p * 0.1031); p *= p + 33.33; p *= p + p; return fract(p); }';

  // paint and brick a city has breathed on: less colour, a little darker
  function aged(hex, k) { var c = RP.col(hex), l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; return { r: (l + (c.r - l) * k) * 0.9, g: (l + (c.g - l) * k) * 0.9, b: (l + (c.b - l) * k) * 0.9 }; }
  // the table the shader reads (tSt): a row a form · from COMP on what a form is put together from · TRADES: the rooms behind the shop signs · MATS: the materials
  var W = 32, H = 256, COMP = F.COMP = 64, TRADES = F.TRADES = 128, MATS = F.MATS = 140;
  // whose brick the back of a tower with such a front takes: its own, or the brick (its scan, not its colour) that goes with its stone
  function backOf(m, j) { if (/^brick/.test(m.tex) || m.f0) return j; var c = RP.col(m.wall); return RP.Walls.id[c.r > c.b * 2.4 ? 'brownred' : 'buff']; }
  function table() {
    var A = new Float32Array(W * H * 4), S = RP.Scans, M = RP.Walls, c, k, q;
    function put(row, i, v) { for (var k = 0; k < 4; k++) A[(row * W + i) * 4 + k] = v[k] || 0; }
    F.STYLES.forEach(function (s, j) {
      var L = S.id[s.tex];
      put(j, 0, [s.bay, s.w, s.h, s.sill]); put(j, 1, [s.dep, s.type, s.px, s.py]); put(j, 2, [s.lint, s.lh, s.sills, s.span]); put(j, 3, [L, 1 / S.L[L][1], s.belt, s.bh]);
      put(j, 4, [s.f0, s.bl, s.ac, s.edge]); put(j, 5, [s.jw, s.jh, s.base, s.rough]); put(j, 6, [s.cor, s.ch, s.metal, 1 / S.L[L][5]]); put(j, 7, [1 / S.L[L][2], 1 / S.L[L][3], 1 / S.L[L][4], 0]);
      for (var k = 0; k < 8; k++) { c = aged(s.wall[k], s.tex.indexOf('brick') === 0 ? 0.66 : 0.8); put(j, 8 + k, [c.r, c.g, c.b]); c = aged(s.trim[k], 0.75); put(j, 16 + k, [c.r, c.g, c.b]); c = RP.col(s.dark[k]); put(j, 24 + k, [c.r, c.g, c.b]); }
      put(COMP + j, 0, [s.grp, s.gap, s.bf, s.cf]); put(COMP + j, 1, [s.arc, s.ak, s.quoin, s.pd]); put(COMP + j, 2, [s.fin, s.flats, s.back ? 1 : 0, s.all]); put(COMP + j, 3, [s.crown].concat(s.mix || [0, 0, 0]));
      if (s.back) s.back.split(' ').forEach(function (n, k) { put(COMP + j, 8 + k, [M.id[n]]); });
    });
    M.list.forEach(function (m, j) {
      var L = S.id[m.tex], r = MATS + j; put(r, 0, [L, 1 / S.L[L][1], m.jw, m.jh]); put(r, 1, [1 / S.L[L][2], 1 / S.L[L][3], 1 / S.L[L][4], 1 / S.L[L][5]]); put(r, 2, [m.rough, m.metal, m.f0, backOf(m, j)]);
      c = RP.col(m.wall); if (!m.f0) { q = M.worn(c, m.tex); if (q === c) c.b *= 0.90; c = q; } put(r, 3, [c.r, c.g, c.b]);   // (the sky puts that blue back on stone)
      for (k = 0; k < 4; k++) { c = RP.col(m.trim[k % m.trim.length]); if (!m.f0) c = M.worn(c, 'stone'); put(r, 4 + k, [c.r, c.g, c.b]); c = RP.col(m.dark[k % m.dark.length]); put(r, 8 + k, [c.r, c.g, c.b]); }
    });
    var t = F.U.tSt.value = new T.DataTexture(A, W, H, T.RGBAFormat, T.FloatType); t.minFilter = t.magFilter = T.NearestFilter; t.generateMipmaps = false; t.needsUpdate = true;
  }
  // what a pressed metal cornice is painted, by the building's seed: like the frames, brown, like the stone, green, red or drab (F.look().corn; the shader throws the same dice)
  var CORN = [[0.34, 'dark'], [0.54, '#4b3a2e'], [0.74, 'trim'], [0.86, '#56634f'], [0.94, '#6b4236'], [9, '#8c8672']];
  function corn(si, sd, L) { var r = RP.Fronts.h11(sd * 0.73 + 5), c = 'trim', k; if (si !== 2 || r < 0.2) { for (k = 0; r >= CORN[k][0]; k++); c = CORN[k][1]; } return L[c] || c; }
  // a building's colours as the shader has them (tint and seed: its bytes in the tile), as '#hex'; mat: its material or null
  F.look = function (si, tint, sd) {
    var s = F.STYLES[si], m = RP.Walls.of(tint), o = m ? { wall: m.wall, trim: m.trim[(sd & 3) % m.trim.length], dark: m.dark[((sd >> 2) & 3) % m.dark.length], mat: m }
      : { wall: s.wall[tint & 7], trim: s.trim[(tint + (sd & 1)) & 7], dark: s.dark[(sd >> 2) & 7], mat: null };
    o.corn = corn(si, sd, o); return o;
  };
  // where a wall's windows are, as the shader lays them out, for whatever is built onto it. L: the length of its run, H: its height without the parapet, fh gh: from the tile,
  // front: it faces a street, foot: it stands on the ground. Gives fh (stretched), nfl floors over the street floor, bfl cfl of them base and crown, nb bays bw wide from edge on,
  // G windows each, ww wide, wh high, ws over the floor; win(b, j): the middle of window j of bay b, from the wall's left end; out(o): the same object again, filled in
  F.lay = function (si, L, H, fh, gh, front, foot, out, own) {   // own: a glass tower's seed, when it has a rhythm of its own
    var s = F.STYLES[si], o = out || {}, bay = s.bay, w = s.w, h = s.h, sill = s.sill, G = s.grp, plain = !front && s.back; if (plain) { bay = REAR[0]; w = REAR[1]; h = REAR[2]; sill = REAR[3]; G = 1; }
    if (own != null) { var r = Math.floor(RP.Fronts.h11(own + 91) * 3.999); if (r === 1) { bay *= 1.9; w *= 1.9; } else if (r === 2) { h = Math.min(h, 1.8); sill = 0.95; } }
    var n = Math.max(1, Math.floor((H - gh) / fh + 0.5)), f = (H - gh) / n, pmin = s.type === 5 || s.type === 4 ? 0 : 0.34; if (f > fh * 0.85 && f < fh * 1.18) fh = f;
    o.fh = fh; o.gh = gh; o.nfl = n; o.bfl = front && foot ? Math.min(s.bf, Math.floor(n * 0.28 + 0.1)) : 0; o.cfl = front ? Math.min(s.cf, Math.max(0, Math.floor(n * 0.28 - 0.3))) : 0;
    o.edge = Math.min(s.edge, L * 0.12); o.nb = Math.max(1, Math.floor((L - 2 * o.edge) / bay + 0.5)); o.bw = (L - 2 * o.edge) / o.nb;
    o.G = G = Math.min(G, Math.max(1, Math.floor((o.bw - pmin + s.gap) / (w * 0.8 + s.gap)))); o.ww = Math.min(w * Math.min(o.bw / bay, 1.25), (o.bw - pmin - (G - 1) * s.gap) / G); o.gw = G * o.ww + (G - 1) * s.gap; o.gap = s.gap;
    o.ws = sill; o.wh = Math.min(h, fh - sill - 0.25); return o;
  };
  // the street floor of a wall without shops, as shopfront.js lays it out. o: from F.lay, seed: F.seed. Gives n openings sw wide from ed on, dk the door's (-1: none), du its middle,
  // rise: how far the door is up (the stoop), dw dh: the door
  F.seed = function (si, sd, bf) { return sd + si * 7 + (bf >> 4 & 7) * 37; };
  F.rise = function (si, bf, wf) { return bf & 128 && wf & 12 && F.STYLES[si].base === 1 ? si === 1 ? 1.55 : si === 22 ? 0.95 : 0.36 : 0; };
  F.street = function (si, bf, wf, L, o, seed, out) {
    var b = F.STYLES[si].base, q = out || {}, h = RP.Fronts.h11, gb = b === 5 ? L : b === 3 ? 3.1 : b === 4 ? 4.6 : b === 2 ? 3.3 : o.bw, ed = q.ed = b === 1 ? o.edge : 0.4, main = (wf & 12) !== 0 || b !== 1 && (wf & 3) === 1, ends = si === 1 || si === 22 || h(seed + 9) < 0.35;
    q.n = Math.max(1, Math.floor((L - 2 * ed) / gb + 0.5)); q.sw = (L - 2 * ed) / q.n; q.dk = main && L > 3.5 && b !== 5 ? Math.floor(q.n * (b === 1 && ends ? (h(seed + 1) < 0.5 ? 0.02 : 0.98) : 0.5)) : -1; q.du = ed + (q.dk + 0.5) * q.sw;
    q.rise = F.rise(si, bf, wf); q.dw = b === 1 ? 1.25 : b === 4 ? Math.min(3.4, q.sw - 0.8) : Math.min(2.4, q.sw - 0.5); q.dh = Math.min(b === 1 ? 2.75 : 2.9, o.gh - q.rise - 0.35); return q;
  };
  // where a church's door stands, in metres along its wall (cDoor in the shader below), or -1: there is none in this one
  F.church = function (o, L, H, bf, wf) { return wf & 128 && L > 5 && H > 5 && (wf & 12 || (wf & 3) === 1) ? o.edge + (Math.floor(o.nb * 0.5) + 0.5) * o.bw : -1; };
  // how wide the windows of column b are (times ww): the same from floor to floor, most houses alike to the left and the right of their middle. Under 1: one small one (of a pair too), shorter as well (its head level with the others)
  F.col = function (si, o, seed, b, bf) {
    var m = F.STYLES[si].mix, h = RP.Fronts.h11, q = b, r; if (!m || o.nb < 4 || bf & 4) return 1; if (h(seed + 71) < 0.65) q = Math.min(b, o.nb - 1 - b);
    r = h(q % (3 + Math.floor(h(seed + 72) * 2.999)) * 3.7 + seed + 73); return r < m[0] ? m[1] : o.G < 2 && r < m[0] + m[2] ? Math.min((o.bw - 0.34) / o.ww, 1.6) : 1;
  };
  F.win = function (o, b, j) { return o.edge + (b + 0.5) * o.bw - o.gw / 2 + (j + 0.5) * o.ww + j * o.gap; };
  // which pane of glass is at a place of a wall, as the shader draws them (js/scars.js breaks them). q: { si, sd, bf, wf: the wall's bytes, L: its run's length, H: its height
  // without the parapet, fh, gh, id: its last byte }, u y: where a round meets its face, al dn: how far the round goes along and up for each metre it goes in.
  // Gives out: u y where it meets the glass, dep metres behind the face, u0 u1 y0 y1 the pane, id · 'metal': a shutter that is down · null: no glass there
  var PL = {}, PS = {}, SY = {};
  F.pane = function (q, u, y, al, dn, out) {
    var s = F.STYLES[q.si], h11 = RP.Fronts.h11, h21 = RP.Fronts.h21, L = q.L, g = q.gh, wf = q.wf, bf = q.bf, face = wf & 3, front = face === 1 || face === 2, foot = !!(wf & 128), seed = F.seed(q.si, q.sd, bf), own = q.si === 11 && !(bf & 8), o = F.lay(q.si, L, q.H, q.fh, g, front, foot, PL, own ? seed : null), k, n, sw, id, sx;
    function pane(a0, a1, b0, b1, nx, ny, dep, id) {
      var x = u + al * dep, v = y + dn * dep, w = (a1 - a0) / nx, h = (b1 - b0) / ny, i = Math.floor((x - a0) / w), j = Math.floor((v - b0) / h); if (i < 0 || j < 0 || i >= nx || j >= ny) return null;
      out.u = x; out.y = v; out.dep = dep; out.u0 = a0 + i * w + 0.04; out.u1 = a0 + (i + 1) * w - 0.04; out.y0 = b0 + j * h + 0.04; out.y1 = b0 + (j + 1) * h - 0.04; out.id = id + '.' + i + '.' + j; return x > out.u0 && x < out.u1 && v > out.y0 && v < out.y1 ? out : null;
    }
    if (foot && y < g) {
      var O = q.shops, SF = RP.Shopfront; for (k = 0; O && k < O.shops.length; k++) {     // a shop: its windows, and the glass in its door (q.shops: RP.Shopfront.at)
        var p = O.shops[k]; if (!p.k || u < p.at * O.cw || u >= (p.at + p.c) * O.cw) continue; var y1 = SF.lay(O, p, SY), w = p.F.p[6], dg = w & 2 ? 0.20 : 0.13; if (w & 21) return null; if (p.gate && !SF.open(p)) return p.gate === 1 ? 'metal' : null;
        sx = u + al * dg - y1.u; if (Math.abs(sx - y1.door) < 0.5 && y + dn * dg < 2.35) return pane(y1.u + y1.door - 0.41, y1.u + y1.door + 0.41, w & 2 ? 0.55 : 0.18, 2.26, 1, 1, dg, 'd' + k);
        return pane(y1.u + y1.pier, y1.u + y1.w - y1.pier, y1.kick + 0.05, y1.sy0 - 0.08, y1.panes, 1, dg, 's' + k);
      }
      var b = s.base, D, ow, oh, os, up; if (L < 2.4 || b === 4 || b === 5) return null; D = F.street(q.si, bf, wf, L, o, seed, PS); k = Math.min(D.n - 1, Math.max(0, Math.floor((u - D.ed) / D.sw))); up = D.rise; if (k === D.dk || b === 0 && h11(k * 7 + seed) >= 0.6) return null;
      ow = b === 3 ? D.sw - 0.3 : b === 2 ? Math.min(2.1, D.sw - 0.9) : Math.min(1.05, D.sw - 0.6); if (ow < 0.3) return null;
      if (up && y < up) { if (up < 0.8) return null; oh = up - 0.5; os = 0.22; } else { g -= up; oh = b === 3 ? g - 0.55 : b === 2 ? Math.min(3, g - 0.75) : up > 0.8 ? Math.min(2.3, g - 0.8) : 1.75; os = up + (b === 3 ? 0.12 : b === 2 ? 0.55 : up > 0.8 ? 0.5 : Math.max(0.9, g - oh - 0.7)); }
      sx = D.ed + (k + 0.5) * D.sw; return pane(sx - ow / 2, sx + ow / 2, os, os + oh, b === 3 ? 2 : b === 2 ? 3 : 1, b === 3 ? 1 : b === 2 ? 3 : 2, b === 3 ? 0.35 : 0.22, 'g' + k + (up && y < up ? 'u' : ''));
    }
    // the windows above
    var rear = !front && s.back, ty = rear ? 1 : s.type; if (!ty || ty > 6 || L < 2.3) return null; var fl = Math.floor((y - g) / o.fh), at = fl - o.bfl, ws = o.ws, wh = o.wh, dep = rear ? 0.12 : s.dep, room = q.H - (s.cor > 0.5 && wf & 64 ? s.ch * 0.7 : 0) - (g + fl * o.fh), bi = Math.min(o.nb - 1, Math.max(0, Math.floor((u - o.edge) / o.bw))), r; if (fl < 0) return null;
    if (!rear && at >= 0 && at < o.nfl - o.bfl - o.cfl && (front || s.all)) dep += s.pd;
    if (bf & 4 && face && L > 6 && o.nb > 1 && fl > 0) { r = h11(seed + 91); if (r < 0.4 ? (bi + Math.floor(h11(seed + 93) * 2)) % 2 : r < 0.65 ? Math.min(bi, o.nb - 1 - bi) < 0.5 : r < 0.85 ? (bi + 1) % 4 >= 1.5 : true) { wh = Math.min(o.fh - 0.42, Math.max(wh + ws - 0.08, 2.05)); ws = 0.08; } }
    if (room < ws + wh + 0.1) { wh = room - ws - 0.1; if (wh < 0.85) return null; }
    sx = u + al * dep; var cs = rear ? 1 : F.col(q.si, o, seed, bi, bf), nx = rear ? 1 : Math.max(1, s.px), hw; if (cs < 1) { ws += wh * 0.36; wh *= 0.64; nx = 1; } else if (cs > 1.2) nx = s.type === 6 ? nx + 1 : nx < 2 ? 3 : nx * 2;
    var j = Math.min(o.G - 1, Math.max(0, Math.floor((sx - (o.edge + (bi + 0.5) * o.bw - o.gw / 2) + o.gap / 2) / (o.ww + o.gap)))), c = cs < 1 ? o.edge + (bi + 0.5) * o.bw : F.win(o, bi, j);
    if (!face && !s.all && !(s.flats && q.H > 40)) { r = h11(q.id + seed); if (r < 0.5 || r < 0.85 && h21((bi * o.G + j) * 1.7 + 3, seed) < 0.55) return null; }     // (a wall at the back: half of them have none)
    hw = o.ww * cs / 2; return pane(c - hw, c + hw, g + fl * o.fh + ws, g + fl * o.fh + ws + wh, nx, rear ? 2 : Math.max(1, s.py), dep, 'w' + bi + '.' + j + '.' + fl);
  };
  var REAR = [2.35, 0.95, 1.62, 0.8];   // the windows of a plain rear wall: bay, width, height, sill

  var VHEAD = [
    'attribute vec4 aSeg; attribute vec4 aY; attribute vec4 aS; attribute vec4 aF; attribute vec2 aU; attribute vec4 aE; attribute vec2 aShop;',
    'flat varying vec2 vE; flat varying vec4 vA; flat varying vec4 vB; flat varying vec4 vC; flat varying vec4 vD; varying vec2 vU;'].join('\n');
  // position.x: 0 at the wall's start, 1 at its end; position.y: 0 foot, 1 top
  var VBASE = [
    'float seg = aE.y > 7.5 ? 16.0 : aE.y > 3.5 ? 32.0 : 64.0; vec2 wd = (aSeg.zw - aSeg.xy) / seg; float wl = max(length(wd), 0.001); vec2 wt = -wd / wl;',   // wt: to the right, seen from outside
    'vec3 objectNormal = vec3(-wt.y, 0.0, wt.x);'].join('\n');
  var VPOS = [
    'float par = aE.x * 0.1, y0 = aY.x / 64.0, y1 = aY.y / 64.0 + par, run = max(aU.y / 64.0, wl);',
    'vec3 transformed = vec3(mix(aSeg.x, aSeg.z, position.x) / seg, mix(y0, y1, position.y), mix(aSeg.y, aSeg.w, position.x) / seg);',
    'vA = aS; vB = vec4(aF.x * 0.02 + 2.0, aF.y * 0.1, aF.z, aF.w); vC = vec4(y0, y1, aY.z / 64.0, par); vD = vec4(run, aE.w, wt); vE = aShop;',
    'vU = vec2(run - aU.x / 64.0 - position.x * wl, transformed.y);'].join('\n');

  var FHEAD = [
    'uniform highp sampler2D tSt; uniform float uWet;',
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
    '  int si = int(vA.x + 0.5), ti = int(vA.y + 0.5), sd = int(vA.z + 0.5), bf = int(vA.w + 0.5), wf = int(vB.w + 0.5), face = wf & 3; bool foot = (wf & 128) != 0, inner = !gl_FrontFacing, front = (face == 1 || face == 2) && !inner;',   // (inner: the back of a parapet, seen from the roof)
    '  vec4 P0 = texelFetch(tSt, ivec2(0, si), 0), P1 = texelFetch(tSt, ivec2(1, si), 0), P2 = texelFetch(tSt, ivec2(2, si), 0), P3 = texelFetch(tSt, ivec2(3, si), 0), P4 = texelFetch(tSt, ivec2(4, si), 0), P5 = texelFetch(tSt, ivec2(5, si), 0), P6 = texelFetch(tSt, ivec2(6, si), 0), P7 = texelFetch(tSt, ivec2(7, si), 0);',
    '  vec4 K0 = texelFetch(tSt, ivec2(0, COMP + si), 0), K1 = texelFetch(tSt, ivec2(1, COMP + si), 0), K2 = texelFetch(tSt, ivec2(2, COMP + si), 0), K3 = texelFetch(tSt, ivec2(3, COMP + si), 0); float crown = K3.x; bool plain = !front && K2.z > 0.5;',
    '  vec3 cW, cT, cD;',
    '  if (ti < 8 && !plain) { cW = texelFetch(tSt, ivec2(8 + ti, si), 0).rgb; cT = texelFetch(tSt, ivec2(16 + ((ti + (sd & 1)) & 7), si), 0).rgb; cD = texelFetch(tSt, ivec2(24 + ((sd >> 2) & 7), si), 0).rgb; }',
    '  else {',
    // (from 17 floors on the back is no longer any old brick: a tower is one brick all round, and brick of the same colour behind its stone: M2.w, the brick to take, see backOf)
    '    int r = MATS + (plain ? int(texelFetch(tSt, ivec2(8 + ((sd >> 4) & 7), COMP + si), 0).x + 0.5) : ti - 8), rc = r; if (plain && ti >= 8 && vB.z > 16.5) { rc = MATS + ti - 8; r = MATS + int(texelFetch(tSt, ivec2(2, rc), 0).w + 0.5); }',
    '    vec4 M0 = texelFetch(tSt, ivec2(0, r), 0), M1 = texelFetch(tSt, ivec2(1, r), 0), M2 = texelFetch(tSt, ivec2(2, r), 0);',
    '    P3.xy = M0.xy; P5.xy = M0.zw; P7.xyz = M1.xyz; P6.w = M1.w; P5.w = M2.x; P6.z = M2.y; if (M2.z > 0.0) P4.x = M2.z;',
    '    cW = texelFetch(tSt, ivec2(3, rc), 0).rgb; cT = texelFetch(tSt, ivec2(4 + (sd & 3), r), 0).rgb; cD = texelFetch(tSt, ivec2(8 + ((sd >> 2) & 3), r), 0).rgb; if (rc != r) cW *= vec3(0.94, 0.93, 0.92);',
    '  }',
    '  if (plain) { P0 = REAR; P1 = vec4(0.12, 1.0, 1.0, 2.0); P2 = vec4(1.0, 0.18, 1.0, 0.0); P3.z = 0.0; K0 = vec4(1.0, 0.0, 0.0, 0.0); K1 = vec4(0.0); }',
    '  float seed = vA.z + vA.x * 7.0 + float((bf >> 4) & 7) * 37.0, u = vU.x, y = vU.y, L = vD.x, fh = vB.x, gh = vB.y, top = vC.y;',
    '  vec3 Tn = vec3(vD.z, 0.0, vD.w), N = vec3(-vD.w, 0.0, vD.z), P = cameraPosition + vFogDir, V = -vFogDir; float dist = length(V); V /= dist;',
    '  vec2 w = max(vec2(length(vec2(dFdx(u), dFdy(u))), length(vec2(dFdx(y), dFdy(y)))), vec2(1e-4));',
    '  vec3 v = vec3(dot(V, Tn), V.y, max(dot(V, N), 0.02)), sn = vec3(dot(uSunDir, Tn), uSunDir.y, dot(uSunDir, N)); fSun = 1.0; fOcc = 1.0; fEmi = vec3(0.0); fMetal = P6.z;',
    '  float sk = sn.z > 0.02 ? 1.0 / sn.z : 0.0, lean = v.x / v.z;',
    // ---- storeys: nfl over the street floor, the first bfl of them the base, the last cfl the crown
    '  float H = top - vC.w, nfl = max(1.0, floor((H - gh) / fh + 0.5)), fits = (H - gh) / nfl; if (fits > fh * 0.85 && fits < fh * 1.18) fh = fits;',
    '  float bfl = front && foot ? min(K0.z, floor(nfl * 0.28 + 0.1)) : 0.0, cfl = front ? min(K0.w, max(0.0, floor(nfl * 0.28 - 0.3))) : 0.0, yB = gh + bfl * fh, yC = gh + (nfl - cfl) * fh;',
    '  bool ground = foot && y < gh, low = bfl > 0.0 && y >= gh && y < yB, high = cfl > 0.0 && crown > 0.5 && y > yC;',
    // ---- the wall itself
    '  vec2 dX = dFdx(vU), dY = dFdy(vU); bool brick = P3.x < 4.0; float near = 1.0 - smoothstep(0.03, 0.09, w.y);',
    '  if (brick && front && (low || high || ground && ((bf & 1) != 0 || P5.z == 2.0 || P5.z == 5.0))) { P3.x = SCAN_stone; P3.y = STONE_S; P7.xyz = STONE_C; P6.w = STONE_R; if (low) P5.xy = vec2(1.3, 0.56); }',   // a brick house's shop floor, lobby and base are stone
    '  vec3 cZ = low || high ? cT : cW; vec2 uv = vec2(u, y) * P3.y; uv.x += vA.z * 0.37; vec3 tex = scan(uv, P3.x, P7.xyz); float big = stain(vec2(u, y) * 0.031 + vA.z, max(w.x, w.y) * 0.031), streak = stain(vec2(u * 0.23 + vA.z, y * 0.021), max(w.x * 0.23, w.y * 0.021));',
    '  vec3 tS = P3.x < 4.0 ? vec3(0.62 + 0.40 * big) : 0.55 + 0.45 * tex, wall = cZ * mix(vec3(1.0), tex, 0.85) * (0.72 + 0.28 * big) * (0.80 + 0.20 * streak); fRough = P5.w; vec2 nt = vec2(0.0);',
    '#ifdef RELIEF', '  { vec4 nb4 = texture(uSB, vec3(uv, P3.x)); nt = (nb4.rg * 2.0 - 1.0); fRough = clamp(P5.w * nb4.b * P6.w, 0.05, 1.0); }', '#endif',
    '  if (P5.y > 0.0) {',                                              // stone joints
    '    float row = floor(y / P5.y), ux = u + (P5.x > 0.0 ? fract(row * 0.5) * P5.x : 0.0), jt = low ? 0.030 : 0.011, j = grid(y, P5.y, jt, w.y); if (P5.x > 0.0) j = max(j, grid(ux, P5.x, jt, w.x) * (low ? 0.6 : 1.0)); if (!low) j *= 0.75;',
    '    wall *= (1.0 - 0.45 * j) * (0.93 + 0.14 * h21(vec2(P5.x > 0.0 ? floor(ux / P5.x) : 0.0, row) + seed) * smoothstep(0.5, 0.1, w.y)); if (low && w.y < 0.06) { float dj = (fract(y / P5.y + 0.5) - 0.5) * P5.y; nt.y += (cov(dj, -0.035, 0.0, w.y) - cov(dj, 0.0, 0.035, w.y)) * 0.8; } }',   // (the blocks of a base stand proud of their joints)
    // age: stretches of brick laid again in another batch, soot washed down in runs, splashes at the foot
    '  float age = K2.w > 0.5 ? 0.12 : 0.35 + 0.65 * h11(seed + 77.0);',
    '  if (brick && P3.x < 4.0) { vec2 c = vec2(u * 0.17 + vA.z, y * 0.29), i = floor(c), f = fract(c); float r = h21(i + seed), a = step(0.10 + 0.3 * h21(i + 3.0), f.x) * step(f.x, 0.95 - 0.35 * h21(i + 5.0)) * step(0.12 + 0.3 * h21(i + 7.0), f.y) * step(f.y, 0.95 - 0.3 * h21(i + 9.0)); if (r < 0.16 * age + 0.03) wall *= mix(vec3(1.0), r < 0.09 ? vec3(1.20, 1.16, 1.12) : vec3(0.80, 0.79, 0.82), a); }',
    '#ifdef RELIEF', '  float run = stain(vec2(u * 0.41 + vA.z * 0.7, y * 0.013 + 0.3), max(w.x * 0.41, w.y * 0.013));', '#else', '  float run = streak;', '#endif',
    '  { wall *= 1.0 - age * 0.42 * smoothstep(1.0, 0.62, run); float up = y + (big - 1.0) * 1.6; if (foot) wall *= mix(vec3(1.0 - 0.45 * age, 1.0 - 0.47 * age, 1.0 - 0.50 * age), vec3(1.0), smoothstep(-0.1, 1.5, up)); }',
    // the backs and party walls: nobody cleans them, so they weather in big patches; and the lower down, the more of their light has the yard or the neighbours in its way
    '  if (!front) { wall *= clamp(0.93 + (big - 1.0) * 1.9 + (run - 1.0) * 1.2, 0.74, 1.10); fOcc *= mix(0.66, 1.0, smoothstep(-2.0, 24.0, y)); }',
    '  float corH = P6.x > 0.5 && (wf & 64) != 0 ? P6.y : 0.0, corTop = top;',
    '  SHOPFIND float base = P5.z;',
    // glass towers, each its own rhythm (unless its flag 8 says to do as the table does): 1 wide panes, 2 bands of panels, 3 uprights
    '  if (si == 11 && (bf & 8) == 0) { float r = floor(h11(seed + 91.0) * 3.999); P4.x *= 0.75 + 0.5 * h11(seed + 92.0); if (r == 1.0) P0.xy *= 1.9; else if (r == 2.0) { P0.z = min(P0.z, 1.8); P0.w = 0.95; P2.w = 1.0; } else if (r == 3.0) K2.x = 0.30; }',
    '  float wGlass = 0.0; vec3 cGlass = vec3(0.0), cBl = vec3(0.0), nG = N; float f0 = P4.x; vec3 gTint = vec3(1.0), gLean = vec3(0.0);',
    // ---- the windows' grid: which bay, which floor, which window of its group
    '  float G = K0.x, gap = K0.y, edge = min(P4.w, L * 0.12), nb = max(1.0, floor((L - 2.0 * edge) / P0.x + 0.5)), bw = (L - 2.0 * edge) / nb, bx = (u - edge) / bw, bb = clamp(floor(bx), 0.0, nb - 1.0), xb = (bx - bb - 0.5) * bw, pmin = P1.y == 5.0 || P1.y == 4.0 ? 0.0 : 0.34;',
    '  G = min(G, max(1.0, floor((bw - pmin + gap) / (P0.y * 0.8 + gap)))); float ww = min(P0.y * min(bw / P0.x, 1.25), (bw - pmin - (G - 1.0) * gap) / G), gw = G * ww + (G - 1.0) * gap, sb = bw / G, hw = gw * 0.5 + 0.03, farB = smoothstep(bw * 0.4, bw, w.x), xf = xb;',
    '  float fl = floor((y - gh) / fh), fy = y - gh - fl * fh, room4 = H - corH * 0.7 - (gh + fl * fh), wh = min(P0.z, fh - P0.w - 0.25), ws = P0.w;',
    '  float at = fl - bfl, ns = nfl - bfl - cfl; bool shaft = !ground && !inner && at >= 0.0 && at < ns; int arcs = int(K1.x + 0.5);',
    '  bool head = shaft && (arcs & 4) != 0 && (K1.y > 0.5 && mod(at, K1.y) > K1.y - 1.5 || at > ns - 1.5) && nfl > 2.5;',
    '  bool open = P1.y > 0.5 && L > 2.3 && !inner; float blank = 0.0;',
    // some bays have a balcony, and a door behind it
    '  float balc = 0.0; if ((bf & 4) != 0 && face != 0 && !inner && L > 6.0 && nb > 1.5) { float r = h11(seed + 91.0); balc = r < 0.4 ? mod(bb + floor(h11(seed + 93.0) * 2.0), 2.0) : r < 0.65 ? step(min(bb, nb - 1.0 - bb), 0.5) : r < 0.85 ? step(1.5, mod(bb + 1.0, 4.0)) : 1.0; if (balc > 0.5 && !ground && fl > 0.5) { wh = min(fh - 0.42, max(wh + ws - 0.08, 2.05)); ws = 0.08; } }',
    // windows of several widths (F.col): a small one for the bathroom, a wide one for the living room
    '  float cs = 1.0; if (K3.y > 0.0 && !plain && nb > 3.5 && (bf & 4) == 0) { float q9 = h11(seed + 71.0) < 0.65 ? min(bb, nb - 1.0 - bb) : bb, r9 = h11(mod(q9, 3.0 + floor(h11(seed + 72.0) * 2.999)) * 3.7 + seed + 73.0); if (r9 < K3.y) { cs = K3.z; G = 1.0; sb = bw; ws += wh * 0.36; wh *= 0.64; P1.z = 1.0; } else if (G < 1.5 && r9 < K3.y + K3.w) { cs = min((bw - pmin) / ww, 1.6); if (cs > 1.2) P1.z = P1.y == 6.0 ? P1.z + 1.0 : P1.z < 1.5 ? 3.0 : P1.z * 2.0; } ww *= cs; gw = G * ww + (G - 1.0) * gap; hw = gw * 0.5 + 0.03; }',
    // the bays lie behind the piers: seen from the side, a pier's flank hides a part of them, and the rest moves over
    '  float pd = shaft && open && (front || K2.w > 0.5) ? K1.w : 0.0, inR = 0.0, flank = 0.0;',
    '  if (pd > 0.0) { inR = mix(cov(xb, -hw, hw, w.x), 2.0 * hw / bw, farB); float d = min(abs(lean) * pd, 2.0 * hw); flank = mix(lean > 0.0 ? cov(xb, -hw, -hw + d, w.x) : cov(xb, hw - d, hw, w.x), d / bw, farB); if (abs(xb) < hw) xb -= lean * pd; }',
    '  float x = xb, bi = bb; if (G > 1.5) { float st = ww + gap, x0 = xb + gw * 0.5, j = clamp(floor((x0 + gap * 0.5) / st), 0.0, G - 1.0); x = x0 - j * st - ww * 0.5; bi = bb * G + j; }',
    '  if (face == 0 && K2.w < 0.5) { float r = h11(vD.y + seed); if (K2.y > 0.5 && H > 40.0) r = 1.0; if (r < 0.5) open = false; else if (r < 0.85 && h21(vec2(bi * 1.7 + 3.0, seed)) < 0.55) blank = 1.0; }',   // a wall on the line to the neighbour's lot: often blank, or with a few columns of windows
    '  if (P1.y == 7.0) { fl = 0.0; fy = y; wh = min(clamp(H * 0.52, 2.0, 11.0), H - ws - 1.6); ww = min(ww * max(1.0, wh / 6.5), bw * 0.62); if (H < 7.0) open = false; room4 = 99.0; ground = false; }',
    // a church's door, in the middle bay of the wall on its street (F.church): the window there starts higher up
    '  bool cDoor = P1.y == 7.0 && front && foot && L > 5.0 && H > 5.0 && ((wf & 12) != 0 || face == 1) && bb == floor(nb * 0.5); if (cDoor) { ws += 3.0; wh -= 3.0; if (wh < 1.6) open = false; }',
    '  if (P1.y != 7.0 && room4 < ws + wh + 0.1) { wh = room4 - ws - 0.1; if (wh < 0.85) open = false; }',
    '  if (ground) open = false;',
    // ---- band courses, the bands over the base and under the crown, corner stones, what is between the floors
    '  if (P3.z > 0.0 && !ground && front) { float k = P3.z * fh, d = y - gh; float b = mix(cov(mod(d + P3.w * 0.5, k), 0.0, P3.w, w.y), P3.w / k, smoothstep(k * 0.3, k, w.y)); b *= step(y, H - 1.0); wall = mix(wall, cT * tS, b); nt.y += b * (cov(mod(d + P3.w * 0.5, k), P3.w - 0.06, P3.w, w.y) - cov(mod(d + P3.w * 0.5, k), 0.0, 0.07, w.y)) * 0.9; if (P3.w > 0.4) fSun *= 1.0 - cov(mod(d + P3.w * 0.5, k), k - 0.24 * sn.y * sk, k, w.y) * 0.8 * step(0.02, sn.z) * step(y, H - 1.0); }',
    '  if (bfl + cfl > 0.5) { float d = bfl > 0.5 && y < yB + 0.1 ? yB - y : cfl > 0.5 ? yC - y : 9.0, b = cov(d, 0.0, 0.40, w.y); wall = mix(wall, cT * tS, b); nt.y += b * (cov(d, 0.0, 0.09, w.y) * 1.1 - cov(d, 0.28, 0.40, w.y) * 0.9); fSun *= 1.0 - cov(d, 0.40, 0.40 + 0.22 * sn.y * sk, w.y) * 0.8 * step(0.02, sn.z); }',
    '  if (K1.z > 0.5 && front && !ground && y < H - corH) { float row = floor(y / 0.44), q = min(u, L - u), qw = mod(row, 2.0) < 0.5 ? 0.66 : 0.42, k = cov(q, -1.0, qw, w.x); wall = mix(wall, cT * tS * (1.0 - 0.4 * grid(y, 0.44, 0.02, w.y)), k * 0.92); nt *= 1.0 - k * 0.6; }',
    '  if ((P2.w == 1.0 || P2.w > 2.5) && open && shaft) { float s = mix(cov(xb, -hw, hw, w.x), 2.0 * hw / bw, farB) * (1.0 - mix(cov(fy, ws, ws + wh, w.y), wh / fh, smoothstep(fh * 0.4, fh, w.y))); bool glassy = P1.y == 5.0;',
    '    vec3 cP = P2.w == 1.0 ? cD * (glassy ? 1.0 : 0.75 + 0.25 * tex.g) : P2.w < 3.5 ? wall * 0.85 : cT * tS * 0.95;',
    '    if (P2.w > 3.5 && w.y < 0.12) { float pw = max(gw / G, 0.5), fx = abs(fract((xb + gw * 0.5) / pw) - 0.5) * pw, py = mod(fy - ws - wh, fh), ph2 = fh - wh; float rim = max(line(fx, pw * 0.5 - 0.12, 0.05, w.x), max(line(py, 0.22, 0.05, w.y), line(py, ph2 - 0.22, 0.05, w.y))); cP *= 1.0 - 0.35 * rim * step(0.18, py) * step(py, ph2 - 0.18); }',   // a panel in a frame
    '    wall = mix(wall, cP, s); fRough = mix(fRough, glassy ? 0.3 : 0.6, P2.w == 1.0 ? s : 0.0); if (pd == 0.0 && !glassy) fSun *= 1.0 - s * smoothstep(0.0, 0.25, (abs(sn.x) * sk * P1.x - (sn.x > 0.0 ? hw - xb : xb + hw)) * 4.0 + 0.5) * step(0.02, sn.z); }',
    '  if (open && blank < 0.5) {',
    '    float x0 = -ww * 0.5, x1 = ww * 0.5, y0 = ws, y1 = ws + wh, dep = P1.x; float far = smoothstep(0.30, 0.75, max(w.x / sb, w.y / fh)), ph = h21(vec2(bi, fl) + seed * 0.71), pk = h21(vec2(bi, fl) * 1.3 + seed + 4.0);',
    // round heads: over one window or over the whole group
    '    bool rounded = P1.y != 7.0 && (head || (arcs & 1) != 0 && cfl > 0.5 && fl > nfl - 1.5 || (arcs & 2) != 0 && bfl > 0.5 && fl == bfl - 1.0); float lint = P2.x;',
    '    if (rounded) { float hh = head ? gw * 0.5 : ww * 0.5, xa = head ? xb : x, r = min(hh, wh * 0.6), t = xa / hh; y1 = min(y1 + 0.12, fh - 0.12); lint = 0.0;',
    '      float yc = y1 - r, e = (length(vec2(t, max(fy - yc, 0.0) / r)) - 1.0) * r, ring = cov(e, 0.0, 0.24, max(w.x, w.y)) * step(yc, fy); wall = mix(wall, cT * tS, ring * (1.0 - farB)); nt *= 1.0 - ring; y1 = yc + r * sqrt(max(0.0, 1.0 - t * t)); }',
    '    float arch = lint == 3.0 || P1.y == 7.0 ? (P1.y == 7.0 ? ww * 0.85 : ww * 0.14) : 0.0, xn = x / (ww * 0.5);',
    '    if (arch > 0.0) y1 -= P1.y == 7.0 ? arch * pow(min(abs(xn), 1.0), 1.5) : arch * (1.0 - sqrt(max(0.0, 1.0 - xn * xn)));',
    // stone round it
    '    if (lint > 4.5) { float d = fy - y1, l = cov(abs(x), -1.0, ww * 0.5 + 0.06 + max(d, 0.0) * 0.45, w.x) * cov(d, 0.0, P2.y, w.y), key = cov(abs(x), -1.0, 0.10 + max(d, 0.0) * 0.12, w.x) * cov(d, -0.03, P2.y + 0.07, w.y); wall = mix(wall, cT * tS * (1.0 - 0.25 * grid(x + sign(x) * d * 0.3, 0.26, 0.016, w.x)), l); wall = mix(wall, cT * tS * 1.08, key); nt = mix(nt, vec2(sign(x) * key * 0.5, 0.0), l); }',
    '    else if (lint > 0.5 && lint != 3.0) { float lw = ww * 0.5 + (lint == 2.0 ? 0.16 : 0.1), l = cov(x, -lw, lw, w.x) * cov(fy, y1, y1 + P2.y, w.y); wall = mix(wall, cT * tS, l); nt = mix(nt, vec2(0.0), l); if (lint == 2.0) { float cap = cov(x, -lw - 0.06, lw + 0.06, w.x); nt.y += cap * (cov(fy, y1 + P2.y - 0.09, y1 + P2.y, w.y) * 1.2 - cov(fy, y1 + P2.y - 0.17, y1 + P2.y - 0.09, w.y) * 1.2); fSun *= 1.0 - cap * cov(fy, y1 + P2.y - 0.09 - 0.12 * sn.y * sk, y1 + P2.y - 0.09, w.y) * 0.8 * step(0.02, sn.z); } }',
    '    else if (lint == 3.0) { float d = fy - y1; float l = cov(abs(x), -1.0, ww * 0.5 + 0.12, w.x) * cov(d, 0.0, P2.y, w.y); wall = mix(wall, mix(wall, cT * tS, si == 2 ? 1.0 : 0.35), l); }',
    '    if (P2.z > 0.5) { float l = cov(x, x0 - 0.08, x1 + 0.08, w.x) * cov(fy, y0 - 0.13, y0, w.y); wall = mix(wall, cT * tS, l); nt.y += l * 0.35; fSun *= 1.0 - cov(x, x0 - 0.08, x1 + 0.08, w.x) * cov(fy, y0 - 0.13 - 0.09 * sn.y * sk, y0 - 0.13, w.y) * 0.75 * step(0.02, sn.z); wall *= 1.0 - 0.28 * cov(x, x0, x1, w.x + 0.1) * smoothstep(1.1, 0.0, y0 - fy) * step(fy, y0 - 0.1) * streak; }',
    // look into the opening: where the ray meets the plane of the window, dep metres in
    '    float inO = mix(cov(x, x0, x1, w.x) * cov(fy, y0, y1, w.y), ww * wh / (sb * fh), far); vec2 q = vec2(x, fy) - v.xy / v.z * dep;',
    '    float inP = mix(cov(q.x, x0, x1, w.x) * cov(q.y, y0, y1, w.y), 1.0, far);',
    '    if (inO > 0.001) {',
    // the sides of the opening
    '      vec3 rev = cZ * (0.6 + 0.3 * tex) * 0.9; float up = step(q.y, y0), side = 1.0 - max(up, step(y1, q.y)); vec3 rn = side > 0.5 ? (q.x < x0 ? Tn : -Tn) : vec3(0.0, up > 0.5 ? 1.0 : -1.0, 0.0); if (up > 0.5 && P2.z > 0.5) rev = cT * 0.85;',
    // the frame, in the plane of the window
    '      float fr = P1.y == 5.0 ? 0.055 : P1.y == 3.0 ? 0.05 : 0.065; vec2 g = vec2(q.x - x0, q.y - y0), gs = vec2(ww, y1 - y0); vec3 cF = P1.y == 7.0 ? cT * 0.8 : P1.y == 5.0 && ti > 7 ? cW : cD; if (h11(seed + 61.0) < 0.42 && (si < 2 || si == 4 || si == 22 || si == 27 || si == 28 || si == 40)) cF = vec3(0.62, 0.60, 0.55);',
    '      float f = max(1.0 - cov(g.x, fr, gs.x - fr, w.x), 1.0 - cov(g.y, fr, gs.y - fr, w.y));',
    '      vec2 pn = max(P1.zw, vec2(1.0)); float bars = P1.y == 3.0 ? 0.035 : P1.y == 2.0 ? 0.028 : 0.06; vec2 cell = gs / pn;',
    '      if (P1.z > 1.5) f = max(f, grid(g.x, cell.x, bars, w.x)); if (P1.w > 1.5) { f = max(f, grid(g.y, cell.y, bars, w.y)); if (P1.y <= 2.0) f = max(f, line(g.y, gs.y * 0.5, 0.075, w.y)); }',
    '      f = mix(f, clamp((2.0 * fr + (P1.z - 1.0) * bars) / gs.x + (2.0 * fr + (P1.w - 1.0) * bars) / gs.y, 0.08, 0.5), smoothstep(0.07, 0.16, max(w.x, w.y))); if (P1.y == 8.0) f = 0.0;',
    '      vec2 id = vec2(bi, fl);',
    // what is behind the glass
    '      vec3 ins = vec3(0.012, 0.013, 0.014) * uSkyC * 2.0; bool home = si == 0 || si == 1 || si == 4 || si == 22 || si == 7 || si == 12 || si == 8 || si == 21 || si == 27 || si == 28 || si == 35 || si == 41 || si == 43 || ((si == 3 || si == 2 || si == 29 || si == 30 || si == 42) && (sd & 1) == 1);',
    // (an office floor is often one firm's, and its lamps go on and off together)
    '      vec2 ro = home ? id : vec2(floor(bi / 3.0), fl); float h1 = h21(ro * 1.7 + seed + 31.0); if (!home && h21(vec2(fl * 1.9, seed + 11.0)) < 0.55) h1 = h21(vec2(fl, seed + 19.0)); float h2 = h21(ro * 2.3 + seed + 57.0), h3 = h21(ro * 1.1 + seed + 83.0), occ = P1.y == 7.0 ? 0.0 : home ? litHome(uHr.x, h1, h2, h3) : litWork(uHr.x, h1, h21(id * 1.9 + seed));',
    '      occ = mix(occ, home ? uHr.z : uHr.w, smoothstep(0.55, 1.4, max(w.x / sb, w.y / fh))); float lamp = occ * uHr.y * (home ? 0.35 + 1.3 * h2 * h2 : 0.8 + 0.4 * h3); vec3 lc = home ? mix(vec3(1.0, 0.62, 0.30), vec3(1.0, 0.84, 0.62), h1) : mix(vec3(1.0, 0.84, 0.62), vec3(0.88, 0.95, 1.0), step(0.5, h3));',
    '      if (home && h3 > 0.62 && h3 < 0.70) { lc = vec3(0.35, 0.55, 1.0); lamp *= 0.35 + 0.35 * h11(floor(uHr.x * 420.0) * 0.13 + h1); }',
    '#ifdef ROOMS',
    '      bool strip = P1.y >= 4.0 && P1.y < 6.0; if (w.x < 0.14 && P1.y < 7.0) { float rw = strip ? sb * 3.0 : sb, ox = strip ? (mod(bi, 3.0) + 0.5) * sb + q.x : q.x + sb * 0.5; float rid = strip ? floor(bi / 3.0) : bi; vec2 en = vec2(clamp(ox, 0.01, rw - 0.01), clamp(q.y, 0.01, fh - 0.01));',
    '        if (home) { float more = max(0.0, 3.4 - rw); ins = photo(vec2(en.x + more * 0.5, en.y), vec3(-v.x, -v.y, v.z), vec3(rw + more, fh, 4.5), 20.0 + floor(h11(rid * 3.1 + fl * 17.0 + seed) * 11.99), h2 < 0.5 ? 1.0 : -1.0, lc * lamp * 1.45); } else ins = room(en, vec3(-v.x, -v.y, v.z), vec3(rw, fh, 6.0), rid * 3.1 + fl * 17.0 + seed, lamp); } else',
    '#endif',
    '      ins += lc * lamp * mix(0.34, 1.05, far) * (1.0 + (1.3 + 0.7 * nightAir()) * smoothstep(0.10, 0.5, max(w.x / sb, w.y / fh)));',
    // blinds, shades and curtains: cloth behind the glass, under the window's head in its shade (an office has the same at all its panes, one a little higher than the next; dark glass lets less light in and out again). Sun and sky light it as they light the wall (cBl goes into the wall's own colour), the lamp lights it from inside
    '      float wee = smoothstep(0.30, 0.90, max(w.x / sb, w.y / fh)), many = home ? min(P4.y * 1.3, 0.82) : P4.y; vec2 of = home ? vec2(ph, pk) : vec2(h21(ro * 1.9 + seed + 41.0), h21(ro * 2.9 + seed + 43.0)); float hg = clamp(of.x + (ph - 0.5) * 0.34, 0.0, 1.0), drop = mix(of.y < many ? (home ? 0.16 + 0.84 * ph : 0.12 + 0.88 * hg * hg) : 0.0, many * (home ? 0.58 : 0.43), wee), bl = P1.y == 7.0 ? 0.0 : mix(cov(gs.y - g.y, 0.0, gs.y * drop, w.y), drop, far), cz = h21(id + 2.0);',
    '      vec3 cB = home ? (cz < 0.62 ? vec3(0.74, 0.73, 0.69) : cz < 0.86 ? vec3(0.64, 0.58, 0.46) : vec3(0.36, 0.36, 0.35)) : mix(vec3(0.66, 0.66, 0.63), vec3(0.58, 0.53, 0.44), step(0.5, h11(seed + 23.0))) * (0.84 + 0.16 * cz); cB = mix(cB, vec3(0.62, 0.60, 0.55), wee) * (0.9 + 0.1 * cos(g.y * 95.0) * smoothstep(0.03, 0.01, w.y)) * mix(0.62, 1.0, max(smoothstep(0.0, 0.7, gs.y - g.y), wee * 0.7)) * (home ? 1.0 : 0.74);',
    '      if (h21(id + 11.0) < 0.35 && P1.y < 3.0) { float cu = cov(abs(q.x), ww * (0.22 + 0.2 * ph), ww, w.x); bl = max(bl, cu * (1.0 - far)); cB = mix(cB, cz < 0.6 ? vec3(0.68, 0.66, 0.61) : mix(vec3(0.52, 0.44, 0.34), vec3(0.28, 0.20, 0.19), ph), cu) * (0.88 + 0.12 * sin(q.x * 60.0) * smoothstep(0.03, 0.01, w.x)); }',
    '      if (cs < 1.0 && ph < 0.6) { bl = 1.0; cB = vec3(0.60, 0.63, 0.61); } ins = mix(ins, cB * lc * lamp * 0.62, bl); float thr = max(0.3, 1.0 - 2.2 * f0); cBl = cB * bl * thr * thr;',   // (a bathroom's frosted glass)
    '      if (P1.y == 7.0) { vec2 cg = floor(g / 0.16); ins = mix(vec3(0.05, 0.07, 0.16), mix(vec3(0.20, 0.03, 0.03), vec3(0.16, 0.12, 0.03), h21(cg + 3.0)), h21(cg)) * (0.35 * uSkyC + uHr.y * uHr.z * 1.3); }',
    '      if (P1.y == 8.0) ins = vec3(0.05, 0.05, 0.048) * uSkyC * smoothstep(-0.4, 1.4, g.y) + vec3(1.0, 0.86, 0.62) * uHr.y * 0.10 * (0.5 + 0.5 * step(0.6, h1));',   // an open parking deck
    '      gTint = mix(vec3(1.0), cT / max(max(cT.r, cT.g), cT.b), P1.y == 5.0 ? 0.9 : 0.15);',
    '      if (P2.w == 2.0) { ins = mix(ins, cD * 0.35 * uSkyC, 0.35); cBl *= 0.65; }',
    // every pane leans its own way a little, which breaks the mirrored street up as it does in life
    '      vec2 pane = floor(g / (P1.y >= 4.0 ? vec2(ww, wh) : cell)) + id * 5.0; vec2 tip = (1.0 - wee) * (vec2(h21(pane + seed), h21(pane.yx + seed + 9.0)) - 0.5) * (P1.y == 5.0 ? 0.030 : 0.055);',
    '      gLean = vec3((vec2(h21(pane + seed + 5.0), h21(pane.yx + seed + 14.0)) - 0.5) * 0.034, wee);',
    '      nG = normalize(N + Tn * (tip.x + 0.010 * sin(g.x * 2.4 + ph * 6.0)) + vec3(0.0, tip.y + 0.010 * sin(g.y * 1.9 + pk * 6.0), 0.0));',
    '      float acu = P4.z > 0.0 && ph < P4.z && P1.y != 5.0 && cs >= 1.0 ? 1.0 : 0.0; vec3 cA = vec3(0.55, 0.54, 0.50);',
    '      if (acu > 0.5 && far < 0.5) { bool sleeve = si == 7 || si == 21 || si == 43; if (!sleeve) { float a = cov(q.x, -0.31, 0.31, w.x) * cov(g.y, 0.0, 0.42, w.y); cF = mix(cF, cA * (0.75 + 0.25 * step(0.5, fract(g.y * 26.0))) , a); f = max(f, a); } }',
    '      float gl = (1.0 - f) * inP; vec3 inside = mix(rev, cF, inP);',
    '      wall = mix(wall, inside, inO); fRough = mix(fRough, 0.6, inO); fMetal *= 1.0 - inO; nt *= 1.0 - inO; wGlass = gl * inO; cGlass = ins;',
    // the sun reaches the pane past the edges of the opening
    '      float sl = 0.0; if (sk > 0.0) { vec2 s = q + sn.xy * sk * dep; sl = cov(s.x, x0, x1, w.x + 0.01) * cov(s.y, y0, y1, w.y + 0.01); } sl = mix(sl, 0.75, far);',
    '      fSun = mix(fSun, mix(0.35, sl, inP), inO); fOcc *= mix(1.0, mix(0.62, 0.85, inP), inO * (1.0 - far)); fN = normalize(mix(N, mix(rn, N, inP), inO * (1.0 - far)));',
    '    } else fN = N;',
    // cast iron: a round column before every pier, with a base and a capital
    '    if (si == 2 && front && shaft && w.x < 0.16) { float pw = bw - ww, px = xb - sign(xb) * bw * 0.5, ra = min(0.17, pw * 0.38), ye = ws + wh - ww * 0.14, t = clamp(px / ra, -1.0, 1.0), up = cov(fy, ws, ye, w.y), base2 = cov(fy, ws, ws + 0.30, w.y), cap = cov(fy, ye - 0.24, ye, w.y), wid = ra * (1.0 + 0.32 * max(base2, cap)), on = cov(px, -wid, wid, w.x) * up, body = on * (1.0 - max(base2, cap)), nr = smoothstep(0.16, 0.05, w.x);',
    '      wall *= mix(1.0, 0.66, up * (1.0 - on) * cov(px, -pw * 0.5, pw * 0.5, w.x)); wall = mix(wall, cT * tS, on); wall *= 1.0 - on * 0.45 * max(line(fy, ws + 0.30, 0.03, w.y), max(line(fy, ye - 0.24, 0.03, w.y), line(fy, ye - 0.12, 0.02, w.y))); nt.x = mix(nt.x, nr * t / sqrt(max(1.0 - t * t, 0.10)), body); nt.y -= cap * on * 0.35; }',
    '    if ((si == 7 || si == 21 || si == 43) && cs >= 1.0) { float a = step(ph, P4.z) * cov(x, -0.33, 0.33, w.x) * cov(fy, y0 - 0.62, y0 - 0.22, w.y) * (1.0 - far) * (1.0 - balc); wall = mix(wall, vec3(0.34, 0.33, 0.31) * (0.7 + 0.3 * step(0.5, fract(fy * 22.0))), a); }',
    '  } else fN = N;',
    // the church's door: two leaves of boards with iron bands, a pointed head, moulded stone round it
    '  if (cDoor) { float dw = min(1.25, bw * 0.36), rw = dw + 0.34, x = xf, ax = abs(x); vec2 q = vec2(x, y) - v.xy / v.z * 0.4; float to = 2.35 + 1.55 * (1.0 - pow(min(ax / rw, 1.0), 1.5)) + 0.34, ti2 = 2.35 + 1.55 * (1.0 - pow(min(ax / dw, 1.0), 1.5)), tq = 2.35 + 1.55 * (1.0 - pow(min(abs(q.x) / dw, 1.0), 1.5));',
    '    float so = cov(ax, -1.0, rw, w.x) * cov(y, 0.0, to, w.y), oo = cov(ax, -1.0, dw, w.x) * cov(y, 0.0, ti2, w.y), lf = cov(abs(q.x), -1.0, dw, w.x) * cov(q.y, 0.0, tq, w.y), mould = cov(ax, dw + 0.13, dw + 0.19, w.x) * step(y, 2.35);',
    '    vec3 cL = mix(cD, vec3(0.17, 0.075, 0.04), 0.6) * (1.0 - 0.35 * grid(q.x, 0.19, 0.014, w.x)); cL *= 1.0 - 0.75 * max(line(q.x, 0.0, 0.035, w.x), max(line(q.y, 0.75, 0.07, w.y), line(q.y, 2.05, 0.07, w.y))); if (q.y > 2.42) cL = cT * tS * 0.75; cL *= 1.0 - 0.5 * line(q.y, 2.42, 0.09, w.y);',
    '    wall = mix(wall, cT * tS * (1.0 - 0.45 * mould), so); nt *= 1.0 - so; wall = mix(wall, mix(cZ * 0.5 * tex, cL, lf), oo); fRough = mix(fRough, 0.65, oo); fOcc *= 1.0 - 0.4 * oo; fSun = mix(fSun, sk > 0.0 ? cov(q.x + sn.x * sk * 0.4, -dw, dw, 0.05) * cov(q.y + sn.y * sk * 0.4, 0.0, tq, 0.05) : 0.0, oo); wGlass *= 1.0 - so; }',
    // the piers: their flanks, and the shadow they throw into the bays
    '  if (pd > 0.0) { float s = sk > 0.0 ? cov(xb + sn.x * sk * pd, -hw, hw, w.x + 0.02) : 0.0; fSun = mix(fSun, fSun * mix(s, clamp(1.0 - abs(sn.x) * sk * pd / (2.0 * hw), 0.0, 1.0), farB), inR); fOcc *= 1.0 - 0.18 * inR * (1.0 - farB) * exp(-max(hw - abs(xb), 0.0) * 6.0);',
    '    wall = mix(wall, cW * (0.45 + 0.45 * tex) * 0.95, flank); wGlass *= 1.0 - flank; fSun = mix(fSun, step(0.0, sn.x * lean), flank); fN = normalize(mix(fN, Tn * sign(lean), flank * (1.0 - farB))); }',
    // uprights in front of the glass
    '  if (K2.x > 0.0 && shaft && open) { float e = lean > 0.0 ? xf + bw * 0.5 : bw * 0.5 - xf, d = K2.x * abs(lean), t = 0.05, side2 = mix(cov(e, t, t + d, w.x), min(d, bw) / bw, farB), edg = mix(line(abs(xf), bw * 0.5, 2.0 * t, w.x), 2.0 * t / bw, farB), k = clamp(side2 + edg, 0.0, 1.0);',
    '    wall = mix(wall, cW * (edg > side2 ? 1.12 : 0.85), k); wGlass *= 1.0 - k; fRough = mix(fRough, P5.w, k); fMetal = mix(fMetal, P6.z, k); fN = normalize(mix(fN, Tn * sign(lean), side2 * 0.8 * (1.0 - farB))); fSun = mix(fSun, side2 > edg ? step(0.0, sn.x * lean) : 1.0, k); }',
    // balconies: the slab, what it shades, the railing (from near by, fronts.js puts real ones there)
    '  if (balc > 0.5 && !ground && y < H - 0.6 && fl >= 0.0) { float s = mix(cov(xf, -bw * 0.5 + 0.12, bw * 0.5 - 0.12, w.x), 1.0, farB), over2 = step(fl, nfl - 1.5), sl = s * over2 * cov(fy, fh - 0.2, fh + 0.01, w.y), r = h11(seed + 92.0);',
    '    fSun *= 1.0 - s * over2 * cov(fy, fh - 0.2 - 1.3 * sn.y * sk, fh - 0.2, w.y) * step(0.02, sn.z); fOcc *= 1.0 - 0.35 * s * over2 * smoothstep(fh - 1.6, fh - 0.2, fy);',
    '    float rail = fl > 0.5 ? s * cov(fy, 0.0, 1.05, w.y) : 0.0, bars2 = max(mix(step(abs(fract(xf / 0.12) - 0.5), 0.1), 0.2, smoothstep(0.02, 0.06, w.x)), cov(fy, 0.99, 1.06, w.y)); vec3 cR = r < 0.45 ? cD * 0.9 : r < 0.75 ? vec3(0.36, 0.42, 0.42) : cT * 0.9; float ra = rail * (r < 0.45 ? bars2 : r < 0.75 ? 0.55 : 1.0);',
    '    wall = mix(wall, cR, ra); wGlass *= 1.0 - ra; wall = mix(wall, vec3(0.42, 0.41, 0.38), sl); wGlass *= 1.0 - sl; fSun = mix(fSun, 1.0, max(ra, sl) * 0.9); fMetal *= 1.0 - max(ra, sl); }',
    // ---- the street floor
    '  if (ground && front) {',
    'GROUNDFLOOR',
    '  }',
    // ---- the cornice
    '  if (corH > 0.0 && !inner) { float d = corTop - y; if (d < corH + 0.6) {',
    '    vec3 cc = cT; if (P6.x == 1.0) { float r = h11(float(sd) * 0.73 + 5.0); if (si != 2 || r < 0.2) cc = ' + CORN.map(function (c, i) { var h = c[1], q = h.charAt(0) === '#' && RP.col(h); return (i < CORN.length - 1 ? 'r < ' + c[0].toFixed(2) + ' ? ' : '') + (h === 'dark' ? 'cD' : h === 'trim' ? 'cT' : 'vec3(' + [q.r, q.g, q.b].map(function (v) { return v.toFixed(4); }) + ')'); }).join(' : ') + '; }',
    '    float k = d / corH, on = cov(d, -1.0, corH, w.y);',
    '    if (P6.x < 2.5) { float br = mix(step(0.34, abs(fract(u / 0.62) - 0.5) * 2.0), 0.6, smoothstep(0.2, 0.6, w.x)); float z1 = cov(k, 0.0, 0.26, w.y / corH), z2 = cov(k, 0.26, 0.42, w.y / corH), z3 = cov(k, 0.42, 0.78, w.y / corH), z4 = cov(k, 0.78, 1.0, w.y / corH);',
    '      vec3 c = cc * (z1 * 1.05 + z2 * 0.55 + z3 * mix(0.30, 0.85, br) + z4 * 0.95); wall = mix(wall, c * (0.8 + 0.2 * streak), on); nt = mix(nt, vec2(0.0, z1 * 0.35 - z2 * 1.1), on); fSun *= mix(1.0, z1 + z2 * 0.4 + z3 * 0.12 + z4 * 0.7, on * step(0.02, sn.z)); fSun *= 1.0 - (1.0 - on) * cov(d, corH, corH + 0.45 * sn.y * sk, w.y) * step(0.02, sn.z) * 0.9; fRough = mix(fRough, 0.7, on); wGlass *= 1.0 - on; }',
    '    else { on = cov(d, -1.0, 0.28, w.y); wall = mix(wall, cT * tS, on); nt.y += 0.5 * on; } } }',
    '  if (foot && face == 0 && !inner && near > 0.0 && y < 3.2 && K2.w < 0.5) { float c9 = floor(u / 6.5), t9 = h11(c9 * 5.0 + seed + 40.0); if (t9 < 0.55 * age) { vec4 g = paint(vec2(u - (c9 + 0.5) * 6.5, y - 1.3), 2.3, h11(c9 + seed + 44.0), dX, dY); g.rgb *= 0.35 + 0.5 * tex; wall = over(wall, g, 0.8 * near * (1.0 - wGlass)); } }',
    '  if (inner) { wall = cW * 0.75 * tex; wGlass = 0.0; fN = -N; fOcc = 0.8; fMetal = 0.0; }',
    // ---- put it together
    '  if (uWet > 0.0 && !inner) { float st = h21(vec2(floor(u * 2.3), seed)), run = st * smoothstep(0.0, 12.0, y) * smoothstep(0.5, 0.1, w.x); wall *= 1.0 - uWet * (0.24 + 0.10 * run); fRough = mix(fRough, 0.42, uWet * 0.6 * (1.0 - fMetal)); }',   // rain soaks in, more in some stretches than others
    '  fN = normalize(fN + (Tn * nt.x + vec3(0.0, nt.y, 0.0)) * (inner ? 0.0 : 0.9)); fCol = wall * (1.0 - wGlass);',
    '  if (wGlass > 0.002) { float c = 1.0 - clamp(dot(V, nG), 0.0, 1.0); c *= c; float Fr = f0 + (1.0 - f0) * c * c; fCol += wGlass * (1.0 - Fr) * cBl * mix(vec3(1.0), gTint, 0.5); vec3 r = reflect(-V, nG); vec3 m = paneMirror(cityMirror(P, r, 0.0), c * c); fEmi += wGlass * (Fr * m * gTint + (1.0 - Fr) * cGlass * mix(vec3(1.0), gTint, 0.5));',
    // the low sun in the glass: every pane hangs a little differently, so a few flash at a time and others as you move; panes smaller than a pixel share one faint gleam
    '    if (uSunDir.y > 0.0 && uSunDir.y < 0.36) { vec3 r2 = reflect(-V, normalize(N + Tn * gLean.x + vec3(0.0, gLean.y, 0.0))); float s1 = smoothstep(5.0e-4, 1.2e-4, 1.0 - dot(r2, uSunDir)), s2 = 0.12 * exp((dot(reflect(-V, N), uSunDir) - 1.0) * 900.0), s = mix(s1, s2, gLean.z) * smoothstep(0.36, 0.20, uSunDir.y);',
    '      if (s > 0.002) fEmi += wGlass * (Fr + 0.08) * uSunC * s * 70.0 * citySun(P, N); } }',
    '  diffuseColor.rgb = fCol;',
    '}'];

  // the street floor (shop fronts, doors, lobbies) is js/city/shopfront.js
  F.FHEAD = FHEAD; F.ROOM = ROOM;

  F.init = function () {
    table(); RP.Shopfront.init();
    R.scene.onBeforeRender = before; R.scene.onAfterRender = after;
    var low = R.qname === 'low', high = R.qname === 'high';
    var g = F.quad = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 1, 1, 0, 0, 1, 0], 3)); g.setIndex([0, 2, 1, 0, 3, 2]);
    var m = F.mat = new T.MeshStandardMaterial({ roughness: 1, metalness: 0, side: T.DoubleSide });
    m.defines = { STANDARD: '' }; if (!low) { m.defines.RELIEF = 1; } m.defines.ROOMS = 1; m.defines.SHOPWIN = 1; m.defines.MIRROR_N = high ? 7 : low ? 0 : 5; m.defines.MIRROR_K = high ? '1.75' : '2.1'; 
    m.customProgramCacheKey = function () { return 'gb-facade'; }; m.shadowSide = T.BackSide;   // (only the walls turned from the sun are drawn in the shadow map: the same shadow, and the lit ones can't speckle)
    var sl = RP.Scans.L[RP.Scans.id.stone], fx = function (v) { return v.toFixed(4); };
    var main = FMAIN.join('\n').replace('SHOPFIND', RP.Shopfront.FIND).replace('GROUNDFLOOR', RP.Shopfront.GLSL).replace('SHOPWINDOW', RP.Shopfront.WINDOW || '').replace(/\bSHOPROW\b/g, fx(RP.Shopfront.ROW || 0)).replace('STONE_S', fx(1 / sl[1])).replace('STONE_C', 'vec3(' + [2, 3, 4].map(function (i) { return fx(1 / sl[i]); }) + ')').replace('STONE_R', fx(1 / sl[5])).replace('REAR', 'vec4(' + REAR.map(fx) + ')').replace(/\bCOMP\b/g, String(COMP)).replace(/\bMATS\b/g, String(MATS)).replace(/\bTRADES\b/g, String(TRADES));
    m.onBeforeCompile = function (s) {
      Object.assign(s.uniforms, F.U, RP.Sky.U, { uSA: RP.Scans.uSA, uSB: RP.Scans.uSB });
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VHEAD).replace('#include <beginnormal_vertex>', VBASE).replace('#include <begin_vertex>', VPOS);
      s.fragmentShader = s.fragmentShader
        .replace('#include <lights_physical_pars_fragment>', '#include <lights_physical_pars_fragment>\n' + RP.Scans.glsl() + RP.Sky.GLSL + '\n' + RP.CityLight.MIRROR + '\n' + FHEAD + '\n' + RP.Shopfront.HEAD + '\n' + RP.Night.HOURS + '\n' + ROOM)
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
  // Only the walls that can face you are drawn. There are a hundred thousand of them, and half look the other
  // way. (The larger part of a wall's cost is still its pixels, three quarters where walls fill the picture: tests/light-parts.js.) So what is drawn is a copy: first the walls that face the camera, then the rest (which only the shadow map
  // draws), both in the list's order; the list itself (wallBuf, which shops, rooms and collisions count on) stays as it is. A wall counts as
  // facing you from SLACK metres behind its plane already, so a tile is gone through again only when you have moved about that far. A wall with
  // a parapet is drawn from above its top as well: there you see the parapet's back. The copy takes the list's place while the picture is drawn.
  var WALLS = [], SLACK = 8, SEEN = new Uint8Array(8000), seenT = 0;
  F.facing = true;   // (tests/walls-facing.js turns it off to compare)
  function all() { var v = this.geometry; if (v.wAll) v.instanceCount = v.wAll; }
  function some(r, s, c, g) { if (g.wAll) g.instanceCount = g.wSome; }
  function gone(m) { var i = WALLS.indexOf(m); if (i >= 0) WALLS.splice(i, 1); scrap(m); }
  function scrap(m) { var c = m.runs; m.runs = null; if (c && c.v) { c.v.index = null; c.v.deleteAttribute('position'); c.v.dispose(); } }
  // the far skyline, in squares of CELL m: which of them are wholly behind the houses near you (hidden.js)
  var CELL = 125;
  function cells(c, ox, oz) {
    var Q = c.cells, i, ch = false; for (i = 0; i < Q.length; i++) { var q = Q[i]; if (!q) continue; var b = RP.Hidden.behind(ox + (q[0] + q[1]) / 2, oz + (q[2] + q[3]) / 2, Math.hypot(q[1] - q[0], q[3] - q[2]) / 2, q[4]) ? 1 : 0; if (b !== c.off[i]) { c.off[i] = b; ch = true; } } return ch;
  }
  var unit = function (f) { return f > 7.5 ? 1 / 16 : f > 3.5 ? 1 / 32 : 1 / 64; };   // (what a wall's places count in, in metres: a tile, a far square, a block of far squares)
  function runs(g, far) {   // far: how many cells of the skyline it has a side, 0 for a tile
    var A = g.attributes, i16 = A.aSeg.data.array, u16 = A.aY.data.array, u8 = A.aS.data.array, n = g.instanceCount, i, t = 0, P = new Float32Array(n * 4), src = new Uint32Array(n);
    for (i = 0; i < n; i++) {
      var o = i * 16, q = i * 32, f = unit(u8[q + 29]), x = i16[o] * f, z = i16[o + 1] * f, dx = i16[o + 2] * f - x, dz = i16[o + 3] * f - z, l = Math.hypot(dx, dz); if (l < 1e-4) continue;   // (an empty place)
      P[t * 4] = dz / l; P[t * 4 + 1] = -dx / l; P[t * 4 + 2] = (dz * x - dx * z) / l - SLACK; P[t * 4 + 3] = u8[q + 28] ? u16[o + 5] / 64 - SLACK : 1e9; src[t++] = i;   // the way it looks, its plane, and the height from where its back can be seen
    }
    var c = { shop: A.aShop, ver: A.aSeg.data.version, n: t, P: P, src: src, i16: i16, u16: u16, u8: u8, sh: A.aShop ? A.aShop.array : null, v: null, x: 1e9, y: 0, z: 0, ord: new Uint32Array(t).fill(4294967295), nxt: new Uint32Array(t) }; if (!t) return c;
    if (far) { c.cells = []; c.of = new Uint16Array(t); c.off = new Uint8Array(far * far); for (i = 0; i < t; i++) { o = src[i] * 16; f = unit(u8[src[i] * 32 + 29]); x = i16[o] * f; z = i16[o + 1] * f; dx = i16[o + 2] * f; dz = i16[o + 3] * f; var k = Math.max(0, Math.min(far - 1, Math.floor(x / CELL + far / 2))) * far + Math.max(0, Math.min(far - 1, Math.floor(z / CELL + far / 2))), Q = c.cells[k] = c.cells[k] || [1e9, -1e9, 1e9, -1e9, 0]; Q[0] = Math.min(Q[0], x, dx); Q[1] = Math.max(Q[1], x, dx); Q[2] = Math.min(Q[2], z, dz); Q[3] = Math.max(Q[3], z, dz); Q[4] = Math.max(Q[4], u16[o + 5] / 64 + u8[src[i] * 32 + 28] * 0.1); c.of[i] = k; } }
    c.S = new T.InstancedInterleavedBuffer(new Int16Array(t * 4), 4); c.Y = new T.InstancedInterleavedBuffer(new Uint16Array(t * 6), 6); c.B = new T.InstancedInterleavedBuffer(new Uint8Array(t * 12), 12); c.H = c.sh && new T.InstancedInterleavedBuffer(new Float32Array(t * 2), 2);
    var v = c.v = new T.InstancedBufferGeometry(), at = function (n, d, k, e) { v.setAttribute(n, new T.InterleavedBufferAttribute(d, k, e)); }; v.index = F.quad.index; v.setAttribute('position', F.quad.attributes.position);
    at('aSeg', c.S, 4, 0); at('aY', c.Y, 4, 0); at('aU', c.Y, 2, 4); at('aS', c.B, 4, 0); at('aF', c.B, 4, 4); at('aE', c.B, 4, 8); if (c.H) at('aShop', c.H, 2, 0); v.boundingBox = g.boundingBox; v.boundingSphere = g.boundingSphere; v.wAll = t; return c;
  }
  // the camera is at x y z, in the tile's own metres
  function turn(c, x, y, z) {
    var P = c.P, n = c.n, N = c.nxt, O = c.ord, i, k = 0, lo, hi, V = SEEN.length < n ? SEEN = new Uint8Array(n + 2000) : SEEN, F2 = c.of, D = c.off; c.x = x; c.y = y; c.z = z;
    for (i = 0; i < n; i++) if (V[i] = (P[i * 4] * x + P[i * 4 + 1] * z > P[i * 4 + 2] || y > P[i * 4 + 3]) && !(F2 && D[F2[i]]) ? 1 : 0) N[k++] = i; c.v.wSome = k;
    for (i = 0; i < n; i++) if (!V[i]) N[k++] = i;
    for (lo = 0; lo < n && N[lo] === O[lo]; lo++); if (lo === n) return; for (hi = n; N[hi - 1] === O[hi - 1]; hi--);
    var S = c.S.array, Y = c.Y.array, B = c.B.array, H = c.H && c.H.array;
    for (k = lo; k < hi; k++) {
      i = c.src[N[k]]; var o = i * 16, q = i * 32, e = k * 4, j; for (j = 0; j < 4; j++) { S[e + j] = c.i16[o + j]; }
      e = k * 6; for (j = 0; j < 4; j++) Y[e + j] = c.u16[o + 4 + j]; Y[e + 4] = c.u16[o + 12]; Y[e + 5] = c.u16[o + 13];
      e = k * 12; for (j = 0; j < 8; j++) B[e + j] = c.u8[q + 16 + j]; for (j = 0; j < 4; j++) B[e + 8 + j] = c.u8[q + 28 + j];
      if (H) { H[k * 2] = c.sh[i * 2]; H[k * 2 + 1] = c.sh[i * 2 + 1]; }
    }
    [c.S, c.Y, c.B, c.H].forEach(function (d) { if (d) { d.addUpdateRange(lo * d.stride, (hi - lo) * d.stride); d.needsUpdate = true; } }); c.nxt = O; c.ord = N;
  }
  function before(r, s, cam) {
    var hid = cam === R.camera && RP.Hidden; if (hid) { var me = cam.matrixWorld.elements, now = performance.now(); hid.frame(me[12], me[13], me[14], Math.max(0.004, Math.min(0.2, (now - seenT) / 1000))); seenT = now; }
    if (cam === R.camera && RP.Landmarks && RP.Landmarks.view) RP.Landmarks.view(cam); if (RP.Rooms && RP.Rooms.view) RP.Rooms.view(cam);
    if (!F.facing) return; var p = cam.matrixWorld.elements, i, m, g, c, A, ahead = 4, look = hid && (!hid.valid || RP.CityLight.now) ? 999 : 10;
    for (i = 0; i < WALLS.length; i++) {
      m = WALLS[i]; g = m.geometry; if (!m.parent || !m.visible || m.list || !g.instanceCount) continue; A = g.attributes; c = m.runs; if (!c || c.shop !== A.aShop || c.ver !== A.aSeg.data.version) { scrap(m); c = m.runs = runs(g, m.far); } if (!c.n) continue;
      var e = m.matrixWorld.elements, x = p[12] - e[12], y = p[13] - e[13], z = p[14] - e[14], d = Math.hypot(x - c.x, y - c.y, z - c.z); if (hid && c.cells && c.gen !== hid.gen && look > 0) { look -= m.far > 10 ? 4 : 1; c.gen = hid.gen; if (cells(c, e[12], e[14])) d = 1e9; } if (d > SLACK - 0.1 || d > SLACK * 0.4 && ahead-- > 0) turn(c, x, y, z);   // (a few a frame before they have to be, so that they don't all come at once)
      c.v.instanceCount = c.v.wSome; m.list = g; m.geometry = c.v; if (m.first) { m.first.geometry = c.v; m.first.visible = c.v.wSome > 150; }   // (a tile with next to no walls of its own in view: the depth pass would cost a call and save nothing)
    }
  }
  function after() { for (var i = 0; i < WALLS.length; i++) { var m = WALLS[i]; if (m.list) { m.geometry = m.list; if (m.first) { m.first.geometry = m.list; m.first.visible = true; } m.list = null; } } }

  // a mesh of walls: buf from the worker, 32 bytes each
  F.mesh = function (buf, box) {
    var g = new T.InstancedBufferGeometry(), n = buf.byteLength / 32; g.index = F.quad.index; g.setAttribute('position', F.quad.attributes.position); g.instanceCount = n;
    var i16 = new T.InstancedInterleavedBuffer(new Int16Array(buf), 16), u16 = new T.InstancedInterleavedBuffer(new Uint16Array(buf), 16), u8 = new T.InstancedInterleavedBuffer(new Uint8Array(buf), 32);
    g.setAttribute('aSeg', new T.InterleavedBufferAttribute(i16, 4, 0)); g.setAttribute('aY', new T.InterleavedBufferAttribute(u16, 4, 4)); g.setAttribute('aS', new T.InterleavedBufferAttribute(u8, 4, 16));
    g.setAttribute('aF', new T.InterleavedBufferAttribute(u8, 4, 20)); g.setAttribute('aU', new T.InterleavedBufferAttribute(u16, 2, 12)); g.setAttribute('aE', new T.InterleavedBufferAttribute(u8, 4, 28));
    g.boundingBox = box; g.boundingSphere = box.getBoundingSphere(new T.Sphere());
    var m = new T.Mesh(g, F.mat); m.customDepthMaterial = F.depth; m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = false; m.name = 'walls'; m.far = box.max.x - box.min.x > 400 ? Math.round((box.max.x - box.min.x) / CELL) + 1 : 0;
    m.onBeforeShadow = all; m.onBeforeRender = some; WALLS.push(m); g.addEventListener('dispose', function () { gone(m); });
    if (m.far) return m;   // (the far-off city, far.js: behind the tiles near you, which have hidden it already)
    var f = new T.Mesh(g, F.first); f.matrixAutoUpdate = false; f.renderOrder = -5; f.name = 'walls first'; f.onBeforeRender = some; m.first = f; m.add(f);
    return m;
  };
})();
