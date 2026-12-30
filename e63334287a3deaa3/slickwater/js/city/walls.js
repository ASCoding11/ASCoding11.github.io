/*
 * What the ordinary buildings are made of (RP.Walls.MAT): a building in the tiles is a form (F.STYLES in facade.js: how its windows sit) in one of
 * these materials. tools/looks/looks.py picks both for every building in Manhattan from the City's records and by hand, and reads this very list,
 * so keep one material a line and add new ones at the end (a tile holds the number of the line + 8; 0 to 7 there are the eight colours of the form itself).
 *
 *   name: scan of the surface (scans.js) | wall | trim: stone round the windows, base, bands, cornice, one or up to four to choose from | dark: frames, iron,
 *         panels, one or up to four | joints: length x height in m, 0 = none | rough | metal | how much its glass mirrors (glass only)
 * For the glass forms the wall is the metal between the panes, the trim is the colour of the glass and the dark is the panel between two floors.
 * Brick and brown stone: the colour of the brick itself; its joints and the dust of a hundred years come on top by themselves (W.worn below). All others: what a camera sees on a dull day.
 */
(function () {
  'use strict';
  var W = RP.Walls = {};
  W.MAT = [
    // ---- brick
    'red: brick | #87503f | #c4b79e #b9ab90 #8a5f4b #d5ccb8 | #3c4a3e #2a2d2c #4a3029 #26292c | 0 | .9 | 0',
    'darkred: brick | #6e3f34 | #c4b79e #a99b82 #7a5140 #b9ab90 | #23282a #2f2622 #2c3a34 #202020 | 0 | .9 | 0',
    'orangered: brick | #a0644a | #cfc4ad #c4b79e #9b6b52 #d8cfba | #3c4a3e #2b2f30 #57473a #26292c | 0 | .9 | 0',
    'salmon: brick | #a87763 | #d5ccb8 #c4b79e #cfc4ad #b9ab90 | #3a4448 #2b2f30 #57473a #4a3029 | 0 | .9 | 0',
    'brownred: brickmix | #6c473a | #7d5a48 #9c8468 #a99b82 #6a4a3b | #23282a #2f2622 #302a26 #1c2420 | 0 | .92 | 0',
    'maroon: brick | #5f3630 | #b9ab90 #8a6a56 #a99b82 #c4b79e | #202020 #26292c #302a26 #23282a | 0 | .9 | 0',
    'buff: brickbuff | #b5a184 | #d2c6ae #cfc4ad #c4b79e #dcd5c4 | #3a3630 #2a3330 #4a4438 #26292c | 0 | .86 | 0',
    'tan: brickbuff | #a38f77 | #cfc4ad #c4b79e #b9ab90 #d2c6ae | #3a3d3a #2f3330 #4a4438 #26292c | 0 | .86 | 0',
    'cream: brickbuff | #c9bd9f | #dcd5c4 #d2c6ae #e0dacb #cfc4ad | #3a3d3a #4a4c4a #55483a #2e3336 | 0 | .84 | 0',
    'ochre: brickbuff | #ab8c66 | #cfc4ad #c4b79e #d8cfba #b9ab90 | #3a3630 #2a2d2c #4a4438 #23282a | 0 | .86 | 0',
    'lightbrown: brickbuff | #8a7461 | #c4b79e #b9ab90 #a99b82 #cfc4ad | #2f3330 #3a3630 #26292c #302a26 | 0 | .88 | 0',
    'brown: brickmix | #69503f | #a99b82 #b9ab90 #8a7560 #6f5645 | #26231f #2b2f30 #302a26 #202020 | 0 | .9 | 0',
    'darkbrown: brickmix | #4f3f36 | #6a574a #a99b82 #5a483d #8a7560 | #1f1d1b #26292c #2b2622 #17191c | 0 | .9 | 0',
    'greybrick: brickbuff | #8d8982 | #b5b0a5 #a19c91 #c4bfb4 #8d8982 | #2e3336 #3a3f42 #26292c #202020 | 0 | .88 | 0',
    'whitebrick: brickbuff | #d3d1c9 | #c9c6bd #d9d7d0 #bfbcb3 #d3d1c9 | #5a5d60 #44484b #6a6c6d #8a8c8c | 0 | .5 | 0',
    'greyglazed: brickbuff | #b5b6b1 | #a9aaa5 #c3c4bf #b5b6b1 #9fa09b | #4a4d50 #5a5d60 #3a3f42 #6a6c6d | 0 | .5 | 0',
    'pinkbeige: brickbuff | #b89c88 | #cfc4b4 #c2b3a2 #d8cfc0 #b89c88 | #4a4d50 #3a3630 #5a5048 #2e3336 | 0 | .8 | 0',
    'blackbrick: brickmix | #33302e | #45413e #33302e #5a5652 #2a2826 | #17191c #202020 #26292c #1a1a1a | 0 | .8 | 0',
    // ---- painted brick
    'paintwhite: brick | #d2cfc5 | #d2cfc5 #bfbcb2 #e0ddd4 #8d8982 | #26292c #1c2420 #3a4448 #4a3029 | 0 | .75 | 0',
    'paintcream: brick | #cabfa2 | #d5ccb2 #cabfa2 #b5a988 #e0d8c4 | #26292c #3c4a3e #57473a #202020 | 0 | .75 | 0',
    'paintgrey: brick | #9c9e9b | #b5b7b4 #9c9e9b #c4c5c1 #7d807e | #26292c #3a3f42 #202020 #1c2420 | 0 | .75 | 0',
    'paintdark: brick | #4a4d50 | #5a5d60 #4a4d50 #8d9092 #3a3d40 | #17191c #202020 #26292c #1c2420 | 0 | .7 | 0',
    'paintred: brick | #7d3730 | #c4b79e #7d3730 #d5ccb8 #55281f | #1c2420 #202020 #2c3a34 #26292c | 0 | .78 | 0',
    'paintpink: brick | #c0998a | #d5ccc0 #c0998a #a98273 #e0d8cc | #3c4a3e #26292c #4a3029 #3a4448 | 0 | .75 | 0',
    'paintblue: brick | #76858f | #a9b3b8 #76858f #c9cfd1 #5c6a73 | #26292c #202020 #2a3438 #17191c | 0 | .75 | 0',
    'paintyellow: brick | #c7ab70 | #ddd0ad #c7ab70 #b09459 #e4dbc2 | #3c4a3e #26292c #57473a #202020 | 0 | .75 | 0',
    'paintgreen: brick | #566a5b | #8d9c8e #566a5b #b9c1b4 #415245 | #1c2420 #202020 #26292c #17191c | 0 | .75 | 0',
    // ---- stone
    'limestone: stone | #c8bda6 | #d2c8b3 #c8bda6 #dcd3c0 #bcb098 | #3a3d3a #2e3336 #4a4c4a #55483a | 1.5x.62 | .8 | 0',
    'limegrey: stone | #aea797 | #bab3a3 #aea797 #c5beae #a09988 | #3a3f42 #2e3336 #26292c #44484b | 1.5x.62 | .8 | 0',
    'limedark: stone | #978e7c | #a79e8c #978e7c #b5ac9a #877e6c | #2e3336 #26292c #302a26 #3a3d3a | 1.5x.62 | .84 | 0',
    'marble: stone | #d6d4cc | #dedcd5 #d6d4cc #e4e2dc #c9c6bd | #3a3f42 #2e3336 #4a4c4a #26292c | 1.6x.8 | .55 | 0',
    'brownstone: stone | #6d4c3c | #7a5747 #6d4c3c #654436 #846250 | #2b2320 #1f2223 #35281f #26292c | 0 | .92 | 0',
    'brownlight: stone | #86654f | #93715b #86654f #785844 #a07f68 | #2b2320 #1f2223 #35281f #3a3630 | 0 | .92 | 0',
    'sandstone: ashlar | #ab9370 | #b9a27f #ab9370 #c5b08e #9a8361 | #2f2a24 #3a3630 #26292c #302a26 | .9x.42 | .88 | 0',
    'redsandstone: ashlar | #83493a | #915747 #83493a #a99b82 #6f3c2f | #2b2320 #26292c #302a26 #202020 | .9x.42 | .9 | 0',
    'granite: stone | #97958f | #a7a59f #97958f #b5b3ad #86847e | #2e3336 #26292c #3a3f42 #202020 | 1.4x.7 | .6 | 0',
    'granitelight: stone | #b4b1a9 | #c1beb6 #b4b1a9 #cbc8c1 #a4a199 | #3a3f42 #2e3336 #26292c #4a4d50 | 1.5x.9 | .5 | 0',
    'granitepink: stone | #ab8e81 | #b79b8e #ab8e81 #9c7f72 #c5ab9e | #3a3230 #2e2a2a #26292c #4a3c38 | 1.5x.9 | .4 | 0',
    'granitered: stone | #774840 | #84544b #774840 #69403a #936359 | #2a2020 #26292c #302a26 #202020 | 1.5x.9 | .35 | 0',
    'granitemauve: stone | #7d6d66 | #8a7a73 #7d6d66 #978780 #6e5f59 | #2e2a2a #26292c #3a3230 #202020 | 1.5x.9 | .4 | 0',
    'graniteblack: stone | #2b2c2e | #3a3b3d #2b2c2e #4a4b4d #232426 | #17191c #202020 #26292c #1a1a1a | 1.5x.9 | .25 | 0',
    'travertine: stone | #cab99c | #d6c7ad #cab99c #bbaa8d #ded2bb | #3a3028 #2e2a26 #4a3f35 #26231f | 1.5x1.2 | .6 | 0',
    'terrawhite: stone | #d8d3c5 | #e0dccf #d8d3c5 #c9c3b3 #e6e2d8 | #3a4448 #2e3336 #4a4c4a #3c4a3e | .9x.45 | .45 | 0',
    'terracream: stone | #cdbe9e | #d8cbae #cdbe9e #bdad8c #e0d6bf | #3a3630 #2e3336 #55483a #2a3330 | .9x.45 | .5 | 0',
    'terratan: stone | #b69a75 | #c4aa87 #b69a75 #a58963 #d0b999 | #3a3028 #2f2a24 #2e3336 #302a26 | .9x.45 | .55 | 0',
    // ---- cast iron, by its paint
    'ironwhite: stucco | #d9d6cb | #d9d6cb #cfccc0 #e2dfd6 #c5c1b4 | #26292c #1c2420 #3a4448 #202020 | 0 | .5 | 0',
    'ironcream: stucco | #d0c5aa | #d0c5aa #c4b898 #dcd3bd #b5a988 | #26292c #3c4a3e #4a3029 #202020 | 0 | .5 | 0',
    'irongrey: stucco | #b0b3af | #b0b3af #a3a6a2 #bfc2be #969995 | #26292c #2e3336 #3a3f42 #202020 | 0 | .5 | 0',
    'ironblue: stucco | #808d93 | #808d93 #738087 #929ea3 #66737a | #26292c #202020 #2a3438 #17191c | 0 | .5 | 0',
    'irontan: stucco | #b9a685 | #b9a685 #ab9876 #c7b697 #9d8a68 | #3a3028 #26292c #4a3029 #302a26 | 0 | .5 | 0',
    'irongreen: stucco | #46594c | #46594c #3a4c40 #55695b #6d8072 | #1c2420 #202020 #26292c #17191c | 0 | .5 | 0',
    'ironblack: stucco | #333537 | #333537 #2a2c2e #404244 #55585a | #17191c #202020 #26292c #1a1a1a | 0 | .45 | 0',
    'ironbrown: stucco | #5e4a3c | #5e4a3c #513f33 #6d5747 #7d6654 | #26231f #202020 #2b2622 #1a1a1a | 0 | .5 | 0',
    // ---- concrete, plaster, panels
    'concrete: concrete | #9d988f | #aaa59c #9d988f #b5b0a7 #8d887f | #3a3f42 #2e3336 #4a4d50 #26292c | 0 | .85 | 0',
    'concretelight: concrete | #b9b4a9 | #c5c0b5 #b9b4a9 #cfcac0 #a9a499 | #3a3f42 #4a4d50 #2e3336 #5a5d60 | 0 | .8 | 0',
    'concretedark: concrete | #736f68 | #807c75 #736f68 #8d8982 #64605a | #26292c #2e3336 #202020 #3a3f42 | 0 | .85 | 0',
    'precast: concrete | #b8a892 | #c5b6a1 #b8a892 #a99983 #cfc2af | #3a3630 #2e3336 #4a4438 #26292c | 1.5x1.8 | .75 | 0',
    'precastpink: concrete | #b39c8b | #c0aa99 #b39c8b #a28b7a #cbb8a9 | #3a3230 #2e3336 #4a3c38 #26292c | 1.5x1.8 | .75 | 0',
    'stuccobeige: stucco | #c8baa1 | #d3c7b1 #c8baa1 #b9ab91 #ddd3c1 | #3a3630 #4a4d50 #26292c #57473a | 0 | .85 | 0',
    'stuccogrey: stucco | #aba9a3 | #b8b6b0 #aba9a3 #c4c2bc #999791 | #2e3336 #26292c #4a4d50 #202020 | 0 | .85 | 0',
    'stuccowhite: stucco | #d6d4cd | #dfddd7 #d6d4cd #c6c4bd #e4e2dd | #2e3336 #26292c #4a4d50 #202020 | 0 | .8 | 0',
    'panelgrey: stucco | #7f8487 | #8f9497 #7f8487 #9fa4a7 #6f7477 | #26292c #2e3336 #202020 #3a3f42 | 1.4x1.6 | .45 | .3',
    'paneldark: stucco | #43474a | #525659 #43474a #64686b #36393c | #17191c #202020 #26292c #1a1a1a | 1.4x1.6 | .4 | .3',
    'panelwhite: stucco | #cfd0cd | #dadbd8 #cfd0cd #e2e3e0 #bdbebb | #3a3f42 #2e3336 #4a4d50 #5a5d60 | 1.4x1.6 | .4 | .2',
    'zinc: stucco | #6d6f72 | #7d7f82 #6d6f72 #5e6063 #8d8f92 | #202020 #26292c #17191c #2e3336 | .5x3 | .4 | .5',
    'corten: stucco | #7d4c35 | #8b583f #7d4c35 #6d412d #99664c | #26231f #202020 #2b2622 #17191c | 1.2x2.4 | .8 | .1',
    // ---- metal and glass: the wall is the metal, the trim the glass, the dark the panel between floors
    'bronze: stucco | #3a2f27 | #96805f #8a7657 #a08a68 #7e6a4d | #2b231d #332a23 | 0 | .4 | .6 | .11',
    'bronzelight: stucco | #6a5642 | #a89473 #9c8868 #b3a07f #8f7b5c | #4a3d30 #55462f | 0 | .4 | .6 | .14',
    'blackglass: stucco | #1b1c1e | #596066 #50575d #62696f #474e54 | #141517 #1a1b1d | 0 | .35 | .6 | .13',
    'blackmetal: stucco | #232527 | #8a9499 #7f898e #959fa4 #747e83 | #1a1b1d #232527 | 0 | .4 | .6 | .13',
    'greyglass: stucco | #7b8185 | #9aa3a8 #8f989d #a5aeb3 #848d92 | #4a5054 #555b5f | 0 | .35 | .7 | .20',
    'aluminium: stucco | #a5a9ac | #a9b6bc #9eabb1 #b4c1c7 #939fa5 | #6d7276 #7b8084 #8a8f93 #5f6468 | 0 | .4 | .7 | .16',
    'steel: stucco | #b2b8bb | #a4b3ba #99a8af #afbec5 #8e9da4 | #8a9094 #7d8387 | 0 | .3 | .85 | .22',
    'whitemetal: stucco | #d5d7d6 | #a9b9c0 #9eaeb5 #b4c4cb #93a3aa | #b9bcbc #a9acac | 0 | .4 | .3 | .17',
    'champagne: stucco | #a0907a | #b0a995 #a59e8a #bbb4a0 #9a937f | #7a6d5b #857862 | 0 | .4 | .6 | .20',
    'greenglass: stucco | #7f918b | #93b8ac #88ada1 #9ec3b7 #7da296 | #4f6b62 #5a766d | 0 | .3 | .6 | .22',
    'seagreen: stucco | #6d8a82 | #7fae9f #74a394 #8ab9aa #699889 | #42695e #4d7469 | 0 | .3 | .6 | .20',
    'blueglass: stucco | #7b8c98 | #8fb3cb #84a8c0 #9abed6 #799db5 | #4a6376 #556e81 | 0 | .28 | .7 | .26',
    'deepblue: stucco | #4a5a68 | #6a90ae #5f85a3 #759bb9 #547a98 | #2c4256 #374d61 | 0 | .28 | .7 | .24',
    'paleglass: stucco | #aeb8bc | #b9ccd5 #aec1ca #c4d7e0 #a3b6bf | #8a9aa2 #95a5ad | 0 | .28 | .7 | .28',
    'clearglass: stucco | #8d9599 | #c5d0d2 #bac5c7 #d0dbdd #afbabc | #6d777b #788286 | 0 | .28 | .6 | .16',
    'silvermirror: stucco | #9fa6aa | #c9d2d7 #bec7cc #d4dde2 #b3bcc1 | #9aa3a8 #8f989d | 0 | .2 | .8 | .50',
    'bluemirror: stucco | #6d7f8d | #85a9c6 #7a9ebb #90b4d1 #6f93b0 | #5a7c97 #64869f | 0 | .2 | .8 | .42',
    'goldglass: stucco | #7a6338 | #c9a558 #be9a4d #d4b063 #b38f42 | #8a6d35 #957840 | 0 | .3 | .8 | .45',
    'copperglass: stucco | #7a5140 | #b98a6c #ae7f61 #c49577 #a37456 | #5f3f32 #6a4a3d | 0 | .4 | .6 | .38',
    // ---- the brick of the big housing estates, bricks of several colours mixed, patches of newer ones (after street photographs of 2019 to 2024: whole walls of #98756a, #b08e72, #7d685a)
    'estatered: brickmix | #916458 | #c4b79e #cfc8ba #b9ab90 #84645a | #dedfda #c9cac6 #2b2f30 #26292c | 0 | .9 | 0',
    'estatetan: brickmix | #af8664 | #cfc4ad #d5ccb8 #c4b79e #b9ab90 | #2b2f30 #3a3630 #26292c #dedfda | 0 | .9 | 0',
    'estatebrown: brickmix | #6e5241 | #b9ab90 #a99b82 #c4b79e #8a7560 | #26231f #2b2f30 #302a26 #c9cac6 | 0 | .9 | 0'
  ];
  W.id = {}; W.list = W.MAT.map(function (t, i) {
    var q = t.split('|').map(function (s) { return s.trim(); }), a = q[0].split(':'), col = function (s) { return s.split(' '); }, j = q[4] === '0' ? [0, 0] : q[4].split('x').map(Number); W.id[a[0].trim()] = i;
    return { name: a[0].trim(), tex: a[1].trim(), wall: q[1], trim: col(q[2]), dark: col(q[3]), jw: j[0], jh: j[1], rough: +q[5], metal: +q[6], f0: +q[7] || 0 };
  });
  // A wall as a street photograph shows it. The colours in the lists are the brick's own; but a brick of 203 by 57 mm has 10 mm of old mortar round it, 18 % of the wall, and brown stone wears a dusty skin.
  // Measured on 209 open photographs of houses we know by their address, against their pale trim: red brick is 1.8 times as much red as green and 1.1 times as much green as blue (as light, not as numbers) and a third
  // as bright as the trim; ours came out at 2.8, 1.4 and a fifth. So all masonry goes through here once, the ordinary walls' (facade.js, fronts.js) and the hand-made ones' (landmarks.js): nobody else mixes it in.
  // c: { r, g, b } as light, tex: its surface (scans.js). Painted brick has painted joints and keeps more of its colour; what is grey, white or painted metal stays as it is
  W.MORTAR = [0.451, 0.413, 0.352]; function rise(a, b, x) { x = Math.max(0, Math.min(1, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  W.worn = function (c, tex) {
    if (c.g < c.b * 0.9 || c.g <= 0) return c; var q = c.r / c.g, l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722, m = Math.max(0.7, Math.min(1, 0.55 + 4 * l)), k = 0;
    if (/^brick/.test(tex)) k = W.JOINT * rise(1.03, 1.2, q) * (1 - 0.55 * rise(3.4, 4.8, q)); else if (/^(stone|ashlar)$/.test(tex)) k = W.SKIN * rise(1.35, 1.7, q); else if (tex === 'stucco') k = W.SKIN * 0.8 * rise(1.35, 1.7, q) * (1 - rise(3, 4, q)) * rise(0.06, 0.09, l);
    if (k <= 0) return c; return { r: c.r + (W.MORTAR[0] * m - c.r) * k, g: c.g + (W.MORTAR[1] * m - c.g) * k, b: c.b + (W.MORTAR[2] * m - c.b) * k };
  };
  W.JOINT = 0.18; W.SKIN = 0.15;
  // The other way round, for a wall whose colour was measured on a photograph, bricks and joints together: the hex to write down so that it comes out as that one (wall: RP.Walls.brick('#98756a')).
  // In the list above and in data files, where nothing can be called, write what `node tools/looks/brick.js '#98756a' [surface]` says
  W.brick = function (hex, tex) {
    var w = RP.col(hex), c = { r: w.r, g: w.g, b: w.b }, i, o; for (i = 0; i < 14; i++) { o = W.worn(c, tex || 'brick'); c = { r: Math.max(0.002, c.r + w.r - o.r), g: Math.max(0.002, c.g + w.g - o.g), b: Math.max(0.002, c.b + w.b - o.b) }; }
    return '#' + [c.r, c.g, c.b].map(function (v) { v = Math.min(1, v); return ('0' + Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)).toString(16)).slice(-2); }).join('');
  };
  // the material a tile's number stands for, or null when it is one of the form's own eight colours
  W.of = function (tint) { return tint > 7 ? W.list[tint - 8] || null : null; };
})();
