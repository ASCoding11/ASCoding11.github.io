/*
 * Midtown East's other towers (list `mideast`, see MANHATTAN.md): the glass, steel, brick and stone that stand between the famous ones on every avenue from
 * Fifth to First. Outlines: mideast-towersdata.js (the City's 3D model; tools/landmarks/mideast-towers.json says which). ONE LINE HERE EACH: its skin, colours,
 * ground floor, and what stands on top (TOPS). Shared pieces: RP.Landmarks.E in mideast.js. Each is known by its address, not by anybody's name.
 */
(function () {
  'use strict';
  var L = RP.Landmarks, S = L.style, D = L.D, E = L.E, PI = Math.PI, P0 = { plain: true };
  // skins: g glass from edge to edge · b bands of windows between bands of wall · v piers that run up · p holes in stone · k brick with sash windows · d windows deep in concrete
  var KIN = {
    g: { bay: 1.5, fh: 3.85, w: 1.45, h: 3.6, sill: 0.14, n: 1, dep: 0.04, px: 1, py: 1, fr: 0.03, tex: 'stucco', f0: 0.2, bl: 0.1, e: 0, metal: 0.4, rough: 0.3, grit: 0.12, lit: 0.8 },
    b: { bay: 1.5, fh: 3.7, w: 1.5, h: 1.95, sill: 0.95, n: 1, mw: 0.06, dep: 0.08, px: 1, py: 1, fr: 0.04, tex: 'stucco', f0: 0.14, bl: 0.25, e: 0, rough: 0.45, grit: 0.35, lit: 0.9 },
    v: { bay: 1.5, fh: 3.7, w: 1.12, h: 2.5, sill: 0.75, n: 1, dep: 0.26, span: 1, px: 1, py: 1, fr: 0.03, tex: 'stucco', f0: 0.16, bl: 0.25, e: 0.3, metal: 0.35, rough: 0.4, grit: 0.25, lit: 0.9 },
    p: { bay: 2.8, fh: 3.75, w: 1.75, h: 2.15, sill: 0.85, n: 1, dep: 0.26, px: 1, py: 1, tex: 'stone', bl: 0.3, e: 0.8, jw: 1.4, jh: 0.95, rough: 0.6, grit: 0.6, f0: 0.12 },
    k: { bay: 2.8, fh: 3.4, w: 1.25, h: 1.85, sill: 0.85, n: 1, dep: 0.24, px: 1, py: 2, tex: 'brickbuff', bl: 0.42, e: 1, rough: 0.86 },
    d: { bay: 2.7, fh: 3.75, w: 1.95, h: 2.3, sill: 0.75, n: 1, dep: 0.85, px: 1, py: 1, tex: 'concrete', bl: 0.2, e: 0.5, grit: 0.7 }
  };
  // id: [skin, wall, panel, frame, glass, more of the style, { g: ground floor's style, gh: its height, top: TOPS, ph: parapet }]
  var T = {
    e53_100: ['v', '#d9ddda', '#aebcba', '#dfe3e0', '#bdd2d2', { bay: 1.9, w: 1.55, h: 3, sill: 0.45, dep: 0.3, fh: 3.7 }, { g: 'lobby', gh: 9 }], e50_138: ['v', '#5e5a54', '', '#8e979d', '#b6c6d0', { bay: 3.6, w: 2.5, h: 3.1, n: 2, sill: 0.3, dep: 0.35 }, { g: 'lobby', gh: 8, ph: 5 }],
    e58_430: ['p', '#cbc3b4', '', '#7b7a73', '', { bay: 3.1, w: 2.2, h: 2.8, sill: 0.4, fh: 3.7 }, { top: 'lit' }], park520: ['p', '#cfc7b6', '', '#6b675d', '', { bay: 3.2, w: 1.9, h: 2.7, sill: 0.5, py: 2, fh: 4.4 }, { top: 'temple', gh: 9 }],
    park277: ['g', '#2a2925', '', '#96978f', '#8d9593', { bay: 1.5, w: 1.44, h: 2.3, sill: 1.15, fh: 3.7, f0: 0.3, metal: 0, rough: 0.6 }, { g: 'lobby', gh: 9, bands: [166, 900, 7, '#22272a'] }], e57_252: ['g', '#8fa59f', '', '#bccbc6', '#b3dace', { fh: 3.4, h: 3.1, metal: 0, f0: 0.45 }, { ph: 3 }], lex599: ['g', '#86a39b', '', '#94aea6', '#b9ddd2', { fh: 3.95, h: 3.1, sill: 0.8, bay: 1.5, w: 1.44, metal: 0, f0: 0.45, rough: 0.4 }, { gh: 8, ph: 3 }],
    second885: ['v', '#76828a', '#3f4d56', '#6b7880', '#a7c0cc', { bay: 1.7 }, { gh: 9 }], park245: ['v', '#4b423a', '#2f2a26', '#5a5047', '#b09a84', {}, { g: 'lobby', gh: 9, ph: 3 }], park101: ['g', '#23282b', '', '#14181a', '#8f9ca4', { f0: 0.26 }, { g: 'lobby', gh: 12 }],
    e49_12: ['g', '#5f8790', '', '#3f646c', '#a4cbd2', { f0: 0.26 }, { g: 'lobby', gh: 10 }], third919: ['p', '#57554f', '', '#3c3f42', '', { tex: 'stucco', bay: 1.75, w: 1.56, h: 2.2, sill: 0.8, fh: 3.85, metal: 0.05, rough: 0.5, grit: 0.12, dep: 0.1, jw: 5.25, jh: 3.85 }, { g: 'lobby', gh: 8, ph: 3 }], e40_10: ['k', '#aea08b', '#877b69', '#4a453b', '', { span: 1, bay: 2.6 }, { top: 'pyramid', g: 'baseL', gh: 14 }],
    fifth425: ['p', '#d3c193', '', '#55688a', '', { bay: 2.5, w: 1.6, h: 2.3 }, { top: 'lit', g: 'baseL', gh: 10 }], park299: ['v', '#4d5355', '#24282a', '#5c6263', '#8b9a9f', { f0: 0.3, metal: 0.2 }, { g: 'lobbyD', gh: 8 }], third600: ['v', '#5d4c43', '#352c28', '#57473f', '#a39c94', { bay: 1.6, w: 1.2 }, {}],
    e52_55: ['g', '#587f86', '', '#4a6c70', '#9cc6cd', { fh: 3.9, f0: 0.24 }, { g: 'lobby', gh: 12, ph: 2 }], madison520: ['p', '#9b6e5e', '', '#3c3431', '', { bay: 3, w: 2, h: 2 }, { top: 'slope' }], third780: ['p', '#93756a', '', '#33302e', '', { bay: 1.8, w: 1.25, h: 1.9, jw: 0.9 }, { top: 'cross', gh: 7 }],
    madison295: ['k', '#a5835f', '#84664a', '#4a453b', '', { tex: 'brick' }, { top: 'gothic', g: 'baseL', gh: 13 }], e38_330: ['b', '#c3aa8d', '', '#5c5751', '', { fh: 3, h: 1.65, sill: 0.8, bay: 1.35, tex: 'brickbuff' }, { gh: 6 }], un100: ['k', '#8b6853', '', '#3a3632', '', { tex: 'brick', bay: 3.2, w: 2.3, h: 2, py: 1, n: 2 }, { top: 'wedge' }],
    e39_240: ['k', '#a99786', '', '#3f3c38', '', { bay: 3, w: 2.1, py: 1 }, {}], madison300: ['g', '#b7c5c9', '', '#d8e0e1', '#bcd5dc', { fh: 4 }, { g: 'lobby', gh: 9 }], park280e: ['p', '#c9c6bc', '', '#4c4d4b', '', { bay: 1.65, w: 1.15, h: 2.1, dep: 0.42, jw: 0, jh: 0, tex: 'concrete' }, { g: 'lobby', gh: 8 }], park280: ['p', '#cfccc3', '', '#4c4d4b', '', { bay: 1.55, w: 1.05, h: 2.2, jw: 0, jh: 0, tex: 'concrete' }, { g: 'lobby', gh: 8 }],
    first821: ['g', '#8fa6b2', '', '#c3d0d6', '#bfdcec', { fh: 4.1, h: 3.8, bay: 1.6, w: 1.56, metal: 0, f0: 0.5 }, { lo: [29.5, { wall: '#cfd0cb', kind: 1, bay: 3.2, fh: 4.9, w: 0.7, h: 3.7, sill: 0.6, dep: 0.35, e: 0, gl: '#8fa2ac', mu: '#b9bcba', metal: 0, rough: 0.5 }], g: 'lobby', gh: 6.5, ph: 1.4 }], third800: ['v', '#8f8f8a', '#2b2826', '#77746e', '#7f8d98', { bay: 3, w: 2.8, h: 2.7, n: 2, mw: 0.05, dep: 0.14, metal: 0.45 }, {}], e57_117: ['p', '#b08c79', '', '#3f3733', '', { bay: 2.6, h: 2 }, {}], third605: ['v', '#b2b7b7', '#63696a', '#c0c5c5', '', {}, {}],
    madison515: ['k', '#a99b89', '#857967', '#4a453b', '', { span: 1 }, { top: 'mast', g: 'baseL', gh: 10, orn: [['p', 10.5, 50.3, 5.2, 0.5, 0.28], ['b', 49.3, 0.6, 0.4]] }], third622: ['v', '#7b6756', '#4a3e35', '#6d5b4c', '', { bay: 1.7 }, {}], park515: ['p', '#cabfa9', '', '#5b574e', '', { bay: 3, w: 1.7, h: 2.5, py: 2 }, { top: 'lit', gh: 8 }], e55_65: ['b', '#87817c', '', '#5b5d60', '#8f9ba3', { bay: 1.5, h: 2.1, sill: 0.8, fh: 3.75, jw: 1.5, jh: 0 }, { top: 'frame', gh: 9 }],
    un50: ['g', '#9aacb2', '', '#c4ced1', '#b4ccd4', { fh: 3.4, h: 3.1, bay: 2.1, w: 1.95 }, { gh: 7 }], madison330: ['g', '#ccd8dc', '', '#dbe4e6', '#d6e8f0', { metal: 0, f0: 0.55 }, { gh: 7, lo: [56.5, { kind: 1, wall: '#4f6a60', mu: '#97a79f', gl: '#9dbbb0', bay: 1.5, w: 1.38, h: 2.5, sill: 0.95, dep: 0.1, f0: 0.3 }] }], park399: ['v', '#94948e', '#4a4e4f', '#8d8f8b', '#93a2aa', { metal: 0.15, bay: 7, w: 6, h: 2.6, sill: 0.95, n: 5, mw: 0.09, dep: 0.35 }, { gh: 7, hi: [47, { bay: 4.3, w: 3.6, n: 2, h: 2.4, sp: '#8e9494' }] }], third633: ['v', '#c3c0b2', '#77756a', '#a99c78', '', { bay: 1.6 }, { gh: 7 }], e58_150: ['v', '#403b36', '#292623', '#4d4741', '', {}, {}],
    third825: ['g', '#8a9aa1', '', '#bcc7cb', '#aac0c9', { fh: 3.75 }, { gh: 8 }], madison444: ['k', '#cbc8c0', '#8b8983', '#4a4a47', '', { span: 1 }, { g: 'baseL', gh: 10, orn: [['p', 10.5, 47.6, 5.6, 0.5, 0.26], ['b', 46.9, 0.6, 0.4]] }], madison275: ['k', '#d1cfc9', '#2c2d2e', '#2c2d2e', '', { span: 1, bay: 2.3, w: 1.3 }, { g: 'blackS', gh: 11 }], madison437: ['v', '#a09f9a', '#2c2c2d', '#a09f9a', '#8d999f', { bay: 1.6, w: 1.4, metal: 0 }, { gh: 7 }], e53_10: ['b', '#b9bab4', '', '#6d7271', '', {}, { gh: 8 }],
    park90: ['v', '#b5bab8', '#6d7473', '#c1c6c4', '', {}, {}], fifth521: ['k', '#b0a490', '#887e6d', '#4a453b', '', { span: 1 }, { g: 'baseL', gh: 13 }], e58_425: ['b', '#75685f', '', '#8d8a84', '', { tex: 'brickbuff', bay: 3.4, w: 2.9, n: 2, fh: 2.95, h: 1.5, sill: 1, e: 0.5 }, { bands: [8.6, 2.95, 0.2, '#c4c1ba'] }], e59_200: ['b', '#dedfdb', '', '#a9adac', '#a9bac4', { tex: 'stucco', bay: 1.9, w: 1.86, h: 2.85, sill: 0.25, fh: 3.55, f0: 0.2 }, { gh: 8 }], third900: ['b', '#bdc4c6', '', '#7b8589', '#b4c9d0', { metal: 0.5, rough: 0.3 }, { top: 'green' }],
    madison540: ['v', '#3c3935', '#262422', '#4a4641', '', {}, {}], park100: ['b', '#c6c2b6', '', '#5f6260', '', { tex: 'brickbuff', h: 1.75 }, {}], fifth575: ['p', '#b39080', '', '#3f3936', '', { bay: 1.6, w: 1.2, h: 2.1 }, { gh: 9 }], third777: ['v', '#1b1d20', '#14171b', '#25282b', '#68829a', { bay: 1.75, w: 1.62, h: 2.7, dep: 0.1, metal: 0.5, f0: 0.22 }, { gh: 7, g: 'lobby' }], park320: ['p', '#c6c8c5', '', '#5d6a70', '#8ba6bd', { bay: 3, w: 2.2, h: 2.3, sill: 0.8, metal: 0, f0: 0.3 }, { top: 'mast', g: 'lobby', gh: 9, lo: [48, { kind: 1, wall: '#c0c3bf', mu: '#8d9493', bay: 1.6, w: 1.42, h: 3, sill: 0.45, dep: 0.22, span: 1, sp: '#3b4b52' }], hi: [100.6, { kind: 1, wall: '#c0c3bf', mu: '#8d9493', bay: 1.5, w: 1.34, h: 3.2, sill: 0.3, dep: 0.25, span: 1, sp: '#33424b' }] }],
    e58_111: ['g', '#4a5258', '', '#353c41', '#96a8b2', {}, {}], madison535: ['g', '#7a8d97', '', '#55666f', '#a7bfca', { f0: 0.25 }, { g: 'lobby', gh: 11 }], first685: ['g', '#22282c', '', '#15191c', '#808d95', { f0: 0.28, fh: 3.3, h: 3.1 }, { g: 'lobby', gh: 7 }], third767: ['b', '#84685a', '', '#3a3633', '#93a8a8', { tex: 'brickbuff', bay: 1.6, h: 2.15, sill: 0.75, fh: 3.65 }, { gh: 7 }], third708: ['k', '#a27b5c', '#7d5c44', '#4a453b', '', { tex: 'brick', span: 1 }, { g: 'baseL', gh: 10 }],
    third747: ['b', '#5d5a55', '', '#a19d95', '#93a3aa', { bay: 1.5, w: 1.4, h: 2.3, sill: 0.8, metal: 0, f0: 0.3 }, { lo: [47, { wall: '#4e4a46', mu: '#a09a90' }] }], lex425: ['g', '#35545c', '', '#2c4148', '#86bcc2', { fh: 3.8, h: 3.4, f0: 0.26 }, { top: 'flare', gh: 10, lo: [30, { wall: '#77746f', tex: 'stone', jw: 1.5, jh: 0.9, h: 2.1, sill: 0.9, metal: 0, mu: '#3a4a4a', gl: '#8aa7a6' }] }], fifth745: ['k', '#ceccc5', '#8e8c86', '#45443f', '', { span: 1 }, { g: 'blackS', gh: 9 }], fifth531: ['k', '#ada28f', '', '#4a453b', '', {}, { g: 'baseL', gh: 13, orn: [['b', 20.6, 0.6, 0.45], ['c', 'top', 1.4, 0.8]] }], third750: ['b', '#b9bebc', '', '#6b7271', '', {}, {}],
    third666: ['g', '#2d3a37', '', '#6d6156', '#6f8781', { fh: 3.75, h: 3.65, bay: 1.55, w: 1.49, f0: 0.3 }, { gh: 5.6, lo: [40, { kind: 1, wall: '#46544b', mu: '#6d6156', tex: 'stucco', bay: 3.1, w: 1.5, h: 1.7, sill: 1, n: 1, dep: 0.05, metal: 0, rough: 0.3, grit: 0.1 }], gw: '#a8a294' }], third909: ['d', '#a59c8f', '', '#4a4641', '', {}, { gh: 9, lo: [25.2, { kind: 1, wall: '#5f5349', mu: '#4b423a', tex: 'stucco', bay: 1.5, fh: 16, w: 0.12, h: 15.6, sill: 0.2, n: 1, dep: 0.12, gl: '#4b423a', f0: 0.04, bl: 0, e: 0, lit: 0 }] }], e57_135: ['v', '#8a8982', '#74746f', '#5f7180', '#a3c0d8', { bay: 3.4, w: 2.1, h: 2.4, n: 2, sill: 0.7, fh: 3.75, tex: 'stone', jw: 1.7, jh: 1.25, metal: 0, rough: 0.6, dep: 0.2, f0: 0.35 }, { top: 'tempietto', gh: 9 }], lex575: ['v', '#8f8064', '#5e5340', '#9c8c6e', '#c9ab7d', {}, { gh: 7 }], un866: ['v', '#4a5256', '#333a3e', '#596368', '#9fb1ba', { w: 1.3 }, { gh: 7 }],
    third950: ['b', '#7c6959', '', '#383330', '', {}, {}], e42_235: ['g', '#404244', '', '#85898a', '#959b9e', { metal: 0, rough: 0.6, bay: 1.55, w: 1.47, fh: 3.75, h: 2.3, sill: 1.1, f0: 0.26, dep: 0.06 }, { g: 'lobby', gh: 6 }], third866: ['v', '#a9a59a', '#4a4b48', '#b6b2a7', '', {}, {}], third875: ['b', '#22314b', '', '#31435e', '#97bce6', { h: 2.9, sill: 0.5, fh: 3.85, metal: 0, f0: 0.5 }, { g: 'lobby', gh: 9, ph: 1 }], park350: ['b', '#c6c9c5', '', '#7c8281', '', {}, { gh: 7 }], madison555: ['v', '#5b5651', '#33292a', '#8a857d', '#9aa0a4', { bay: 1.5, w: 1.38, h: 2, sill: 1.2, metal: 0, f0: 0.28 }, { gw: '#4a4540' }],
    madison503: ['k', '#a99d8b', '', '#4a453b', '', {}, { g: 'baseL', gh: 9, orn: [['b', 16.6, 0.6, 0.45], ['c', 47.9, 1.4, 0.9], ['b', 102.9, 0.5, 0.35]] }], third805: ['g', '#27343f', '', '#87939b', '#93b4d0', { fh: 3.8, h: 3.7, bay: 1.5, w: 1.44, metal: 0, f0: 0.5 }, { gh: 8 }], lex485: ['b', '#c5c1b5', '', '#595c5a', '', { tex: 'brickbuff' }, {}], madison333: ['k', '#c0b6a2', '', '#4a453b', '', { tex: 'stone', jw: 1.4, jh: 0.7 }, { g: 'baseL', gh: 13, orn: [['b', 25.4, 0.7, 0.5], ['b', 33.4, 0.6, 0.4], ['m', 'top', 1.9, 1.2]] }], third675: ['v', '#9ea3a2', '#4e5554', '#aeb3b2', '', {}, {}], third730: ['b', '#b5a894', '', '#4d4b47', '', {}, {}],
    park502: ['k', '#927d69', '', '#4a453b', '', {}, { top: 'gothic', g: 'baseL', gh: 12 }], park99: ['p', '#a7b0b5', '', '#7d8a91', '', { tex: 'stucco', bay: 1.6, w: 1.15, h: 1.7, jw: 1.6, jh: 3.75, metal: 0.6, rough: 0.35, grit: 0.2, dep: 0.1 }, { gh: 7 }], e42_109: ['g', '#2b323c', '', '#39414c', '#a9acb0', { f0: 0.36, bay: 1.5, w: 1.46, fh: 3.2, h: 3.12, bl: 0.12, lit: 0.6, mw: 0.05 }, { g: 'lobby', gh: 6, split: [22.3], flush: 1 }], madison390: ['g', '#91a6ac', '', '#c5cfd1', '#b2ccd2', {}, { gh: 7 }],
    park300: ['b', '#b4b4ae', '', '#6e7776', '#8fb0b4', { tex: 'stucco', bay: 1.6, w: 1.52, h: 2, sill: 0.95, fh: 3.7, metal: 0.15, rough: 0.45, grit: 0.1, dep: 0.06, f0: 0.22 }, { gh: 7, gw: '#35322d' }], park237: ['b', '#b3b7b5', '', '#5d6463', '', {}, { gh: 7 }], hotelLexington: ['k', '#80543f', '', '#d2cabb', '', { tex: 'brickmix' }, { top: 'gothic', g: 'baseL', gh: 12.5, arc: [['w', 11.6, [[0, 0, 7.2, 3.8], [-9, 0.9, 2.2, 3.4, 1], [9, 0.9, 2.2, 3.4, 1], [-9, 6.6, 1.5, 2.6, 1], [9, 6.6, 1.5, 2.6, 1], [-11.8, 6.6, 1.2, 2.6, 1], [11.8, 6.6, 1.2, 2.6, 1]], 26, 1]] }], shelton: ['k', '#857765', '', '#4a453b', '', {}, { top: 'arcade', g: 'baseL', gh: 13, arc: [['w', 12, [[-5.4, 0, 4.2, 6], [0, 0, 4.2, 6], [5.4, 0, 4.2, 6], [-17.4, 1.2, 1.4, 2.9, 1], [-17.4, 6.6, 1.2, 2.7, 1], [-14.5, 1.2, 1.4, 2.9, 1], [-14.5, 6.6, 1.9, 2.3], [-11.6, 1.2, 1.4, 2.9, 1], [-11.6, 6.6, 1.2, 2.7, 1], [11.6, 1.2, 1.4, 2.9, 1], [11.6, 6.6, 1.2, 2.7, 1], [14.5, 1.2, 1.4, 2.9, 1], [14.5, 6.6, 1.9, 2.3], [17.4, 1.2, 1.4, 2.9, 1], [17.4, 6.6, 1.2, 2.7, 1]], 42, 0], ['n', 12, [[-8.4, 1.2, 2.9, 6.4], [-4.2, 1.2, 2.9, 6.4], [0, 1.2, 2.9, 6.4], [4.2, 1.2, 2.9, 6.4], [8.4, 1.2, 2.9, 6.4], [-18.7, 1.2, 1.4, 2.9, 1], [-18.7, 6.6, 1.2, 2.7, 1], [-16, 1.2, 1.4, 2.9, 1], [-16, 6.6, 1.9, 2.3], [-13.3, 1.2, 1.4, 2.9, 1], [-13.3, 6.6, 1.2, 2.7, 1], [13.3, 1.2, 1.4, 2.9, 1], [13.3, 6.6, 1.2, 2.7, 1], [16, 1.2, 1.4, 2.9, 1], [16, 6.6, 1.9, 2.3], [18.7, 1.2, 1.4, 2.9, 1], [18.7, 6.6, 1.2, 2.7, 1]], 43, 0]] }], beverly: ['k', '#7f715e', '', '#4a453b', '', {}, { top: 'gothic', g: 'baseL', gh: 11, arc: [['w', 10.6, 5.6, 0, 2, 5.4, 2.4, 3.3], ['s', 10.6, 5.6, 0, 2, 5.4, 2.4, 3.3]] }],
    summit: ['b', '#8ba598', '', '#3f6357', '', { tex: 'brickbuff', bay: 3.2, w: 2.9, h: 1.7, n: 3, fh: 3 }, { top: 'summit', gh: 6, gw: '#57635d' }], pershing: ['k', '#9b8c77', '', '#4a453b', '', { bay: 3.2, w: 2, n: 2 }, { g: 'baseL', gh: 17, arc: [['w', 16.6, 6.2, 0, 2, 5.6, 3.9, 7.4], ['n', 16.6, 6.2, 0, 2, 5.6, 3.9, 7.4]] }], madison400: ['k', '#d2cdc0', '#c2bcae', '#5a5a55', '', { tex: 'stucco', span: 1, bay: 3, w: 2.1, h: 2.1, n: 2 }, { top: 'gothic', gh: 9 }], yale: ['k', '#b3a999', '', '#4a453b', '', { bay: 3 }, { top: 'crown', g: 'baseL', gh: 26, arc: [['w', 12.6, 7.4, 0, 3, 1.4, 3.4, 7]] }], e41_18: ['v', '#cfc9ba', '#4e4b44', '#45433e', '', { tex: 'stucco', bay: 2.7, w: 1.9, h: 2, metal: 0, rough: 0.7 }, { top: 'gothic', gh: 9 }],
    park500: ['g', '#75827f', '', '#bcc3c0', '#a9c4be', { bay: 5, w: 4.92, fh: 3.7, h: 2.7, sill: 0.95, fr: 0.05, metal: 0, f0: 0.35 }, { gh: 4.6, ph: 0.5 }], park500b: ['p', '#8f8f86', '', '#59625f', '', { bay: 1.9, w: 1.5, h: 2.3 }, {}], ritz: ['k', '#978a79', '', '#4a453b', '', {}, { top: 'ritz', g: 'baseL', gh: 12, arc: [['w', 11.4, [[-5.6, 0.7, 3.4, 6], [0, 0, 3.4, 6.7], [5.6, 0.7, 3.4, 6]], 25, 0]] }], beauxapts: ['b', '#ad9a78', '', '#8f3f2f', '', { tex: 'brickbuff', bay: 1.9, w: 1.9, h: 1.7, fh: 3, wall: '#5b4a3a' }, { gh: 4 }], belmont: ['k', '#a2684c', '', '#4a453b', '', { tex: 'brickmix', bay: 3.4, w: 2.2, n: 2 }, { top: 'crown', g: 'baseL', gh: 13 }],
    third711: ['b', '#74777a', '', '#4c5053', '', { tex: 'brick', h: 1.9 }, { gh: 5.6, lo: [25, { wall: '#c6c6c0', mu: '#a3a8aa' }], gw: '#a3a8aa' }],
    third733: ['v', '#a2a7a9', '#2a2e31', '#a2a7a9', '#8b979e', { w: 1.38, dep: 0.1, metal: 0.5 }, { gh: 5.6, gw: '#232526' }],
    third757: ['v', '#6a6158', '#514a44', '#5f574f', '#a79d92', { w: 1.3, dep: 0.14 }, { gh: 5.6, gw: '#c9c7c0' }],
    third845: ['v', '#a9adab', '#59605d', '#a9adab', '', { w: 1.4, dep: 0.1, metal: 0.2 }, { gh: 5.6, gw: '#232526' }],
    third850: ['v', '#c2c6c6', '#b2b8b9', '#c2c6c6', '#bccbd0', { w: 1.4, dep: 0.08, h: 2.7, sill: 0.6, metal: 0.4 }, { gh: 5.8 }],
    third685: ['g', '#8b9ba2', '', '#b4bdc0', '#abc0c8', { fh: 3.7 }, { gh: 5.6, lo: [34, { kind: 1, wall: '#b3ada0', mu: '#5b5f60', tex: 'brickbuff', h: 1.9, sill: 0.95, metal: 0, rough: 0.8, dep: 0.12 }], gw: '#8f979a' }],
    lex641: ['v', '#85888a', '#1d1f21', '#85888a', '#7f898e', { w: 1.36, dep: 0.12, metal: 0.5 }, { gh: 5.6, gw: '#222425' }],
    madison510: ['g', '#a4b1b5', '', '#c9d1d2', '#c4d7db', { fh: 3.95, f0: 0.22 }, { gh: 6 }],
    madison545: ['g', '#7d9c8d', '', '#c3cbc8', '#a9cdbb', { fh: 3.8, f0: 0.22 }, { gh: 6 }],
    madison340: ['g', '#8e9da1', '', '#bcc5c6', '#b1c6cb', { fh: 3.9 }, { gh: 6 }],
    first1011: ['v', '#443e38', '#7b7163', '#322e2a', '#b5a184', { bay: 1.6, w: 1.38, h: 2.3, sill: 0.75, dep: 0.2, metal: 0.45, f0: 0.22 }, { gh: 7 }],
    e47_240: ['b', '#8a6654', '', '#3b3734', '', { tex: 'brick', bay: 2.4, w: 2.2, h: 1.6, sill: 0.85, fh: 2.95, metal: 0, rough: 0.8 }, { gh: 5.6, hi: [121, { kind: 1, wall: '#1d2022', mu: '#2b2f31', h: 2.8, sill: 0.08, tex: 'stucco', rough: 0.3, f0: 0.25 }] }],
    second1084: ['k', '#c5c4bd', '', '#6d7070', '', { bay: 3.4, w: 2.5, h: 1.6, sill: 0.85, n: 2, fh: 2.95, py: 1, dep: 0.16 }, { gh: 5 }],
    e56_300: ['k', '#a19a8c', '', '#5a5852', '', { bay: 3.3, w: 2.3, h: 1.6, sill: 0.85, n: 2, fh: 2.95, py: 1, dep: 0.3 }, { gh: 5 }],
    e54_250: ['b', '#d0d3d3', '', '#e0e3e3', '#7d94b8', { bay: 1.6, w: 1.5, h: 1.75, sill: 0.8, fh: 3, metal: 0.35, f0: 0.2 }, { gh: 5, bands: [20, 14.9, 1.1, '#a8322c'] }],
    e51_305: ['g', '#80674c', '', '#8d7457', '#b4c7c9', { fh: 3.25, h: 2.75, sill: 0.4, bay: 1.7, w: 1.6, dep: 0.12, f0: 0.18 }, { gh: 5, lo: [14, { kind: 1, wall: '#c2b9a6', tex: 'stone', mu: '#7b6248', bay: 2.8, w: 1.9, h: 2.3, sill: 0.5, metal: 0, rough: 0.7 }], gw: '#c2b9a6' }],
    e53_310: ['g', '#93a5ab', '', '#c3cbcd', '#b7ced6', { fh: 3.1, h: 2.85, bay: 1.7, w: 1.62 }, { gh: 5, lo: [15, { kind: 1, wall: '#bdb6a6', tex: 'stone', mu: '#5c6163', bay: 2.9, w: 1.9, h: 2.1, sill: 0.6, metal: 0, rough: 0.7 }], gw: '#bdb6a6', balc: [28, 3.1, 'corners', 3.2, 1.9] }],
    first959: ['k', '#8c5e4c', '', '#3b3734', '', { tex: 'brick', bay: 3.2, w: 2.5, h: 2.3, sill: 0.45, n: 2, fh: 3.2, py: 1 }, { gh: 5, lo: [16, { wall: '#4a403c' }], gw: '#4a403c' }],
    e57_126: ['d', '#b0aba1', '', '#4d4b48', '', { bay: 3.1, w: 2.5, h: 2.7, sill: 0.35, fh: 3.4, dep: 0.7 }, { gh: 5.4 }],
    e53_250: ['k', '#a98c70', '', '#8b8f8f', '#a9bfc2', { tex: 'brick', bay: 4.2, w: 3.75, h: 2.65, sill: 0.3, n: 3, fh: 3.2, py: 1 }, { gh: 5, lo: [20, { wall: '#c0b49f', tex: 'stone', w: 3.4, h: 2.3, sill: 0.45 }], gw: '#c0b49f' }],
    e55_300: ['g', '#7f8784', '', '#a5aaa6', '#95a5a2', { fh: 3.2, h: 2.75, bay: 1.65, w: 1.55, f0: 0.18 }, { gh: 5 }],
    e51_400: ['v', '#c3b797', '#3b4144', '#5c5f5c', '#8b9aa0', { tex: 'stone', bay: 4.4, w: 3.2, h: 2.3, n: 3, fh: 3.1, py: 1 }, { gh: 5, top: 'lit' }],
    e54_300: ['k', '#a59681', '', '#3b3a38', '', { tex: 'brick', bay: 3.3, w: 2.3, h: 1.6, sill: 0.85, n: 2, fh: 2.95, py: 1, dep: 0.16 }, { gh: 5, balc: [9, 2.95, 'columns', 3.4, 1.5] }],
    e54_245: ['k', '#5e483e', '', '#2c2a28', '', { tex: 'brick', bay: 3.2, w: 2.8, h: 1.6, sill: 0.85, n: 2, fh: 2.95, py: 1, dep: 0.16 }, { gh: 5 }],
    e54_400: ['k', '#614a40', '', '#2a2826', '', { tex: 'brick', bay: 3.4, w: 2.5, h: 1.65, sill: 0.8, n: 2, fh: 2.95, py: 1, dep: 0.16 }, { gh: 5 }],
    e50_301: ['p', '#c2b8a5', '', '#6d7476', '', { bay: 3, w: 2, h: 2.4, sill: 0.45, fh: 3.25, jw: 1.5, jh: 0.65, e: 1.6 }, { gh: 5 }],
    e50_300: ['k', '#8b8781', '', '#92705d', '', { bay: 3.1, w: 2.1, h: 2.45, sill: 0.3, fh: 3.05, n: 2, py: 1, dep: 0.3 }, { gh: 5.4 }],
    lex656: ['p', '#7c8082', '', '#33383b', '', { tex: 'stucco', bay: 3, w: 2.5, h: 2.95, sill: 0.15, fh: 3.5, jw: 0, jh: 0, grit: 0.15, metal: 0.2 }, { gh: 5, pw: '#d8d8d4' }],
    third880: ['p', '#a6abad', '', '#4b5254', '', { tex: 'stucco', bay: 1.75, w: 1.4, h: 1.85, sill: 0.95, metal: 0.5, rough: 0.35, grit: 0.15, dep: 0.12, jw: 1.75, jh: 3.75, fh: 3.75 }, { gh: 5.8 }],
    allerton: ['k', '#654a40', '', '#c3baa6', '', { tex: 'brick', bay: 2.6, w: 1.1, h: 1.75, fh: 3.1, py: 2, px: 2 }, { gh: 5, gw: '#b5a994', orn: [['b', 14.6, 0.5, 0.25]] }],
    second1009: ['p', '#b3b1ab', '', '#3f4346', '', { bay: 3.6, w: 3.1, h: 2.8, sill: 0.15, fh: 3.2, n: 2, jw: 0, jh: 0, dep: 0.35 }, { gh: 5 }],
    madison477: ['k', '#b5b2aa', '', '#2f3234', '', { bay: 3, w: 2.3, h: 2, sill: 0.75, n: 2, fh: 3.6, py: 1, dep: 0.2 }, { gh: 5.6 }],
    madison527: ['b', '#8d8a88', '', '#a9adaf', '#a9b9c0', { tex: 'stone', bay: 1.6, w: 1.52, h: 1.9, sill: 0.9, fh: 3.75, jw: 1.6, jh: 0.9 }, { gh: 5.6, gw: '#7d7c7b' }],
    madison600: ['b', '#4d5052', '', '#3c3f41', '#8b979c', { tex: 'stucco', bay: 1.5, w: 1.42, h: 1.95, sill: 0.9, fh: 3.7, metal: 0.5, rough: 0.4, grit: 0.15 }, { gh: 9 }],
    e51_401: ['k', '#7c4636', '', '#3a2e29', '', { tex: 'stucco', bay: 3.4, w: 2.3, h: 2.4, sill: 0.4, n: 2, fh: 3.3, py: 1, dep: 0.4, grit: 0.3 }, { gh: 5.4, cut: [[1681.2, -511.5, 2]] }],
    lex681: ['p', '#bdb4a2', '', '#3f4140', '', { bay: 3, w: 1.9, h: 2.2, sill: 0.55, fh: 3.35, n: 2, jw: 3, jh: 3.35 }, { gh: 5.2 }],
    blairHouse: ['k', '#bfbcb4', '', '#4a4a48', '', { bay: 3.4, w: 2.5, h: 1.6, sill: 0.85, n: 2, fh: 2.95, py: 1, dep: 0.16 }, { gh: 5, lo: [12, { wall: '#857d73', tex: 'brick' }], gw: '#857d73' }],
    alexander: ['p', '#b7afa1', '', '#4a4d4e', '', { bay: 2.9, w: 2.2, h: 2.3, sill: 0.5, fh: 3.2, n: 2 }, { gh: 5, lo: [14, { wall: '#a2614a', tex: 'stucco', jw: 0, jh: 0.4 }] }],
   
    e59_300: ['v', '#cbccc7', '#3a3f42', '#4a4e50', '', { bay: 5.1, w: 4.3, h: 1.7, n: 4, fh: 2.95, py: 1 }, { gh: 5 }],
    e48_301: ['k', '#b0a48b', '', '#54534e', '', { bay: 3.4, w: 2.2, h: 1.7, n: 2, sill: 0.8, fh: 3, py: 1 }, { gh: 5 }],
    e46_300: ['k', '#b5b0a3', '', '#5d5d59', '', { bay: 3.3, w: 1.9, h: 1.6, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    second846: ['b', '#58544d', '', '#3d3c3a', '', { tex: 'brick', bay: 3.1, w: 2.8, h: 1.8, sill: 0.8, fh: 3.05, n: 2 }, { gh: 5, fins: [6.4, '#b3ab97'] }],
    second820: ['b', '#746f6e', '', '#4a4744', '', { tex: 'stucco', bay: 3.6, w: 3.3, h: 1.85, sill: 0.95, fh: 3.6, n: 3 }, { gh: 5.4, fins: [3.6, '#8b8178'] }],
    second806: ['k', '#7c6356', '', '#33302e', '', { tex: 'brick', bay: 3.4, w: 2.2, h: 1.7, n: 2, sill: 0.8, fh: 2.95, py: 1 }, { gh: 5 }],
    second866: ['b', '#24272a', '', '#1c1e20', '#8b979e', { tex: 'stucco', bay: 1.55, w: 1.48, h: 2, sill: 0.85, fh: 3.75, metal: 0.4, rough: 0.35, grit: 0.1 }, { gh: 6, pw: '#8c8c86', ph: 2.4 }],
    e55_405: ['k', '#645045', '', '#cfcabc', '', { tex: 'brick', bay: 2.9, w: 1.7, h: 1.6, n: 2, sill: 0.85, fh: 2.95 }, { gh: 5 }],
    first966: ['k', '#aa9d83', '', '#4e4b45', '', { bay: 3.5, w: 2.4, h: 1.6, n: 2, sill: 0.85, fh: 2.95, py: 1 }, { gh: 5 }],
    first995: ['k', '#9c927f', '', '#4b4944', '', { bay: 3.4, w: 2.3, h: 1.6, n: 2, sill: 0.85, fh: 2.95, py: 1 }, { gh: 5 }],
    second801: ['k', '#b39a72', '', '#4c4a45', '', { bay: 2.6, w: 1.4, h: 1.9, n: 2, sill: 0.85, fh: 3.6, py: 0 }, { gh: 5, foot: 13, lo: [12.5, { wall: '#c9bb9d', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#c9bb9d', orn: [['b', 12.6, 0.7, 0.5, '#c9bb9d'], ['c', 'top', 1.4, 0.8, '#c9bb9d']] }],
    second825: ['k', '#c6c0b6', '', '#4c4a45', '', { bay: 3.4, w: 2.3, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e48_249: ['k', '#cfcdc7', '', '#4c4a45', '', { bay: 3.4, w: 2.3, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    second963: ['k', '#876455', '', '#4c4a45', '', { tex: 'brick', bay: 3.4, w: 2.4, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    first865: ['k', '#806e60', '', '#4c4a45', '', { tex: 'brick', bay: 3.1, w: 1.7, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    first871: ['v', '#c4c1b8', '#6d7f8a', '#4c5052', '#8fa8b8', { bay: 4.6, w: 3.8, h: 2.1, n: 3, fh: 3, py: 1 }, { gh: 5 }],
    first939: ['k', '#c2bdb1', '', '#4c4a45', '', { bay: 3.6, w: 2.4, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    first989: ['k', '#745d52', '', '#cfcabc', '', { tex: 'brick', bay: 3, w: 1.5, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e56_333: ['k', '#cabfac', '', '#4c4a45', '', { bay: 3.6, w: 2.5, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e57_340: ['b', '#8d897f', '', '#44464a', '', { tex: 'stucco', bay: 3.2, w: 2.9, h: 1.8, sill: 0.85, fh: 3.05, n: 2 }, { gh: 5 }],
    e57_317: ['k', '#cfccc3', '', '#4c4a45', '', { bay: 3.2, w: 1.9, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    third760: ['k', '#715c52', '', '#cfcabc', '', { tex: 'brick', bay: 3, w: 1.5, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e50_155: ['k', '#ada392', '', '#4c4a45', '', { bay: 3.2, w: 1.8, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5, orn: [['b', 13.6, 0.5, 0.4], ['c', 'top', 1.4, 0.8]] }],
    third935: ['k', '#a9a395', '', '#4c4a45', '', { bay: 3.4, w: 2.3, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e57_157: ['v', '#c6bcac', '#95604f', '#4c5052', '', { bay: 3.6, w: 2.4, h: 1.7, n: 2, fh: 3, py: 1 }, { gh: 5 }],
    e54_135: ['k', '#9e8c7a', '', '#4c4a45', '', { tex: 'brick', bay: 3.2, w: 1.8, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5, orn: [['b', 13.4, 0.6, 0.45, '#cfc6b4'], ['m', 'top', 1.6, 1.1, '#cfc6b4']] }],
    e56_136: ['k', '#c8c5bd', '', '#4c4a45', '', { bay: 3.4, w: 2.3, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    lex722: ['k', '#c5b595', '', '#4c4a45', '', { bay: 2.9, w: 1.5, h: 1.9, n: 2, sill: 0.85, fh: 3.5, py: 1 }, { gh: 5, foot: 13, lo: [12.5, { wall: '#d0c6af', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#d0c6af', orn: [['p', 5.6, 12.4, 2.9, 0.4, 0.2, '#d0c6af'], ['b', 12.5, 0.7, 0.5, '#d0c6af'], ['c', 'top', 1.5, 1, '#d0c6af']] }],
    e59_130: ['b', '#9ba09a', '', '#8d9290', '', { tex: 'stucco', bay: 3, w: 2.85, h: 1.75, sill: 0.95, fh: 3.6, n: 2 }, { gh: 5.5 }],
    lex437: ['k', '#a39382', '', '#4c4a45', '', { tex: 'brick', bay: 2.8, w: 1.4, h: 1.9, n: 2, sill: 0.85, fh: 3.6, py: 1 }, { gh: 5, lo: [7, { wall: '#c8bda6', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#c8bda6', hip: [5, 3.2, '#6d8c80'] }],
    lex451: ['k', '#b6b2a8', '', '#4c4a45', '', { bay: 2.9, w: 1.8, h: 1.9, n: 2, sill: 0.85, fh: 3.1, py: 1 }, { gh: 5 }],
    e46_140: ['k', '#aaa090', '', '#4c4a45', '', { tex: 'brick', bay: 3, w: 1.5, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5, orn: [['b', 11.2, 0.6, 0.45, '#cfc6b4'], ['b', 31.6, 0.5, 0.35, '#cfc6b4'], ['m', 'top', 1.6, 1, '#cfc6b4']] }],
    lex517: ['g', '#8f9593', '', '#b4b8b5', '#a5b4b4', { fh: 3.2, h: 2.6, bay: 1.7, w: 1.6, f0: 0.18 }, { gh: 5 }],
    e55_136: ['k', '#bfb19d', '', '#4c4a45', '', { bay: 3.4, w: 2.3, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    lex667: ['k', '#a99c88', '', '#4c4a45', '', { tex: 'brick', bay: 3.2, w: 1.8, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    lex687: ['k', '#a69a84', '', '#4c4a45', '', { bay: 2.9, w: 1.5, h: 1.9, n: 2, sill: 0.85, fh: 3.5, py: 0 }, { gh: 5, foot: 13, lo: [12.5, { wall: '#c2b9a6', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#c2b9a6', orn: [['b', 12.6, 0.7, 0.5, '#c2b9a6'], ['c', 'top', 1.6, 1, '#c2b9a6']] }],
    lex695: ['k', '#b9b19f', '', '#4c4a45', '', { bay: 2.8, w: 1.5, h: 1.7, n: 1, sill: 0.85, fh: 3.5, py: 0 }, { gh: 5 }],
    madison500: ['k', '#8f6d62', '', '#d2cbbb', '', { tex: 'brick', bay: 2.9, w: 1.5, h: 1.9, n: 2, sill: 0.85, fh: 3.7, py: 1 }, { gh: 5, foot: 13, lo: [12.5, { wall: '#cdc2ac', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#cdc2ac', orn: [['b', 12.6, 0.8, 0.6, '#d6cfbf'], ['b', 24.4, 0.5, 0.3, '#d6cfbf'], ['b', 46, 0.6, 0.45, '#d6cfbf'], ['m', 'top', 1.8, 1.2, '#d6cfbf']] }],
    madison485: ['k', '#aca28f', '', '#4c4a45', '', { bay: 2.8, w: 1.7, h: 1.9, n: 2, sill: 0.85, fh: 3.7, py: 0 }, { gh: 5, foot: 13, lo: [12.5, { wall: '#c6bda9', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#c6bda9', orn: [['b', 12.6, 0.7, 0.5, '#c6bda9'], ['c', 'top', 1.6, 1, '#c6bda9']] }],
    madison507: ['k', '#9a938d', '', '#4c4a45', '', { tex: 'brick', bay: 2.7, w: 1.5, h: 1.9, n: 2, sill: 0.85, fh: 3.7, py: 0 }, { gh: 5, foot: 13, lo: [12.5, { wall: '#c6bda9', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#c6bda9', orn: [['b', 12.6, 0.7, 0.5, '#c6bda9'], ['c', 'top', 1.4, 0.8, '#c6bda9']] }],
    madison551: ['k', '#b5a992', '', '#4c4a45', '', { bay: 2.8, w: 1.6, h: 1.9, n: 2, sill: 0.85, fh: 3.7, py: 0 }, { gh: 5, foot: 13, lo: [12.5, { wall: '#cbc1ac', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#cbc1ac', hip: [6, 3.6, '#7b9788'], orn: [['p', 5.6, 12.4, 5.6, 0.6, 0.25, '#cbc1ac'], ['b', 12.5, 0.8, 0.6, '#cbc1ac'], ['m', 'top', 1.7, 1.2, '#cbc1ac']] }],
    madison592: ['k', '#c0ac8a', '', '#4c4a45', '', { bay: 2.8, w: 1.6, h: 1.9, n: 2, sill: 0.85, fh: 3.7, py: 1 }, { gh: 5, foot: 13, lo: [12.5, { wall: '#cfc4ab', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#cfc4ab', orn: [['b', 12.6, 0.7, 0.5, '#cfc4ab'], ['b', 53, 0.6, 0.45, '#cfc4ab'], ['c', 'top', 1.8, 1.1, '#cfc4ab']] }],
    madison346: ['k', '#c0beb5', '', '#4c4a45', '', { bay: 3, w: 1.9, h: 2.1, n: 2, sill: 0.85, fh: 3.9, py: 1 }, { gh: 5 }],
    madison360: ['g', '#56788e', '', '#a9b6bc', '#8fb3c8', { fh: 3.8, h: 2.9, bay: 1.6, w: 1.52, f0: 0.18 }, { gh: 6, gw: '#c2bfb5' }],
    madison366: ['k', '#a28575', '', '#d2cbbb', '', { tex: 'brick', bay: 2.8, w: 1.7, h: 2, n: 2, sill: 0.85, fh: 3.8, py: 1 }, { gh: 5, foot: 13, lo: [12.5, { wall: '#cbc3b2', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#cbc3b2', orn: [['m', 12.4, 1, 0.8, '#cbc3b2'], ['b', 43.2, 0.6, 0.45, '#cbc3b2'], ['m', 'top', 1.8, 1.3, '#cbc3b2']] }],
    madison418: ['k', '#c0b5a1', '', '#4c4a45', '', { bay: 2.7, w: 1.7, h: 2, n: 2, sill: 0.85, fh: 3.8, py: 1 }, { gh: 5, foot: 13, lo: [12.5, { wall: '#cbc3b2', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#cbc3b2', orn: [['b', 12.6, 0.7, 0.5, '#cbc3b2'], ['m', 'top', 1.8, 1.2, '#cbc3b2']] }],
    madison424: ['k', '#b7ab98', '', '#4c4a45', '', { bay: 2.6, w: 1.6, h: 1.9, n: 2, sill: 0.85, fh: 3.7, py: 1 }, { gh: 5, foot: 13, lo: [12.5, { wall: '#c9c0ae', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#c9c0ae', orn: [['b', 12.6, 0.7, 0.5, '#c9c0ae'], ['m', 'top', 1.7, 1.1, '#c9c0ae']] }],
    madison425: ['k', '#ada088', '', '#4c4a45', '', { bay: 2.7, w: 1.6, h: 1.9, n: 2, sill: 0.85, fh: 3.7, py: 0 }, { gh: 5, lo: [11, { wall: '#c6bca6', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#c6bca6', orn: [['b', 10.8, 0.7, 0.5, '#c6bca6'], ['b', 45, 0.5, 0.4, '#c6bca6'], ['m', 'top', 1.6, 1.1, '#c6bca6']] }],
    second956: ['k', '#7a5c51', '', '#4c4a45', '', { tex: 'brick', bay: 3.2, w: 1.9, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5, orn: [['b', 11.2, 0.5, 0.4, '#cfc6b4'], ['c', 'top', 1.3, 0.8, '#cfc6b4']] }],
    second1076: ['k', '#b09c7f', '', '#4c4a45', '', { tex: 'brickbuff', bay: 3.1, w: 1.7, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5, balc: [8, 3, 'columns', 4.6, 1.4] }],
    second828: ['k', '#56524c', '', '#77746c', '', { bay: 3.2, w: 2, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    second884: ['k', '#827a70', '', '#4c4a45', '', { tex: 'brick', bay: 3.1, w: 1.7, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5, orn: [['b', 11.2, 0.5, 0.4, '#cfc6b4'], ['c', 'top', 1.3, 0.8, '#cfc6b4']] }],
    e44_323: ['g', '#59656a', '', '#8a9599', '#7f949c', { fh: 3.3, h: 2.8, bay: 1.6, w: 1.52, f0: 0.18 }, { gh: 6 }],
    e44_222: ['g', '#7d8c95', '', '#b9c2c6', '#a5bac6', { fh: 3.4, h: 2.8, bay: 1.6, w: 1.52, f0: 0.18 }, { gh: 6 }],
    e52_154: ['k', '#72554d', '', '#4c4a45', '', { tex: 'brick', bay: 3, w: 2.2, h: 1.9, n: 2, sill: 0.85, fh: 3.7, py: 1 }, { gh: 5 }],
    e44_150: ['b', '#c5c2b9', '', '#4a4c4e', '', { tex: 'stucco', bay: 2.9, w: 2.4, h: 1.7, n: 2, sill: 0.9, fh: 3.05 }, { gh: 5 }],
    e45_304: ['k', '#b0a187', '', '#4c4a45', '', { tex: 'brick', bay: 2.8, w: 1.6, h: 1.9, n: 2, sill: 0.85, fh: 3.7, py: 0 }, { gh: 5 }],
    e42_205: ['k', '#b5a796', '', '#4c4a45', '', { tex: 'brick', bay: 2.9, w: 1.6, h: 1.9, n: 2, sill: 0.85, fh: 3.7, py: 0 }, { gh: 5 }],
    e44_147: ['k', '#8d8377', '', '#4c4a45', '', { bay: 2.6, w: 1.6, h: 1.7, n: 1, sill: 0.85, fh: 3.5, py: 1 }, { gh: 5 }],
    e52_415: ['k', '#907767', '', '#4c4a45', '', { tex: 'brick', bay: 3.4, w: 2.2, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e52_415e: ['k', '#9d8b79', '', '#4c4a45', '', { tex: 'brick', bay: 3.4, w: 2.2, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e54_400c: ['k', '#cac8c1', '', '#4c4a45', '', { bay: 3.2, w: 2.2, h: 1.7, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e51_41: ['k', '#a99f90', '', '#4c4a45', '', { bay: 3, w: 2, h: 1.9, n: 2, sill: 0.85, fh: 3.8, py: 1 }, { gh: 5 }],
    e44_338: ['b', '#8f9a97', '', '#a9b3b0', '', { tex: 'stucco', bay: 3, w: 2.8, h: 1.9, n: 2, sill: 0.9, fh: 3.7 }, { gh: 5 }],
    e58_243: ['k', '#826758', '', '#4c4a45', '', { tex: 'brick', bay: 3.4, w: 2.2, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e47_135: ['v', '#4a3d38', '#2c2a2a', '#3a3230', '#6f7b85', { bay: 3.2, w: 2.7, h: 1.9, n: 2, fh: 3 }, { gh: 5 }],
    e48_309: ['b', '#d2d1cb', '', '#4a4c4e', '', { tex: 'stucco', bay: 3.4, w: 2.9, h: 1.8, n: 2, sill: 0.9, fh: 3.05 }, { gh: 5 }],
    e46_211: ['k', '#ab9d86', '', '#4c4a45', '', { bay: 3.4, w: 2.2, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e45_305: ['k', '#a18270', '', '#4c4a45', '', { tex: 'brick', bay: 3.2, w: 2, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e46_320: ['k', '#c0b6a2', '', '#4c4a45', '', { bay: 3.2, w: 2, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e55_60: ['b', '#b0ada8', '', '#4a4c4e', '', { tex: 'stucco', bay: 2.4, w: 2.1, h: 1.8, n: 1, sill: 0.9, fh: 3.3 }, { gh: 5 }],
    e55_237: ['k', '#c1b091', '', '#4c4a45', '', { bay: 3.4, w: 2.2, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e57_225: ['b', '#b1ada4', '', '#4a4c4e', '', { tex: 'stucco', bay: 3.6, w: 3.1, h: 1.7, n: 2, sill: 0.9, fh: 3 }, { gh: 5 }],
    e56_109: ['k', '#a1907b', '', '#4c4a45', '', { tex: 'brick', bay: 2.9, w: 1.6, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5, hip: [6, 3.4, '#8fae9b'] }],
    e52_410: ['k', '#8c6859', '', '#d2cbbb', '', { tex: 'brick', bay: 3.2, w: 1.7, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e47_232: ['k', '#9d9284', '', '#4c4a45', '', { bay: 2.8, w: 1.7, h: 1.7, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    park460: ['p', '#8b908e', '', '#5b6664', '#8aa39c', { tex: 'stucco', bay: 1.6, w: 1.15, h: 1.75, jw: 1.6, jh: 3.7, fh: 3.7, metal: 0.05, rough: 0.5, grit: 0.2, dep: 0.1 }, { gh: 5, gw: '#2b2926' }],
    e48_145: ['k', '#7b5d52', '', '#4c4a45', '', { tex: 'brick', bay: 2.8, w: 1.6, h: 1.7, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    park400: ['v', '#b4b8b1', '#34483f', '#b4b8b1', '#8fa69d', { fh: 3.75, h: 2.1, sill: 1.4, bay: 1.55, w: 1.45, f0: 0.22, metal: 0, rough: 0.4, dep: 0.06 }, { gh: 5, gw: '#1b1c1d' }],
    park410: ['p', '#a0a3a0', '', '#6b7271', '#9fb0ae', { tex: 'stucco', bay: 1.55, w: 1.25, h: 1.9, sill: 0.95, fh: 3.75, jw: 1.55, jh: 3.75, metal: 0.1, rough: 0.5, grit: 0.12, dep: 0.1 }, { gh: 5 }],
    e45_235: ['k', '#9e8575', '', '#4c4a45', '', { tex: 'brick', bay: 2.8, w: 1.6, h: 1.9, n: 2, sill: 0.85, fh: 3.8, py: 0 }, { gh: 5 }],
    park250: ['k', '#c0ae8d', '', '#4c4a45', '', { bay: 2.7, w: 1.6, h: 1.9, n: 2, sill: 0.85, fh: 3.8, py: 1 }, { gh: 5, foot: 13, lo: [12.5, { wall: '#c9bea8', tex: 'stone', h: 2.4, sill: 0.5, py: 0 }], gw: '#c9bea8', orn: [['p', 5.6, 12.4, 5.4, 0.7, 0.28, '#c9bea8'], ['m', 12.4, 1, 0.8, '#c9bea8'], ['b', 54.4, 0.6, 0.45, '#c9bea8'], ['m', 'top', 2.1, 1.5, '#c9bea8']] }],
    e49_309: ['k', '#87817c', '', '#4c4a45', '', { tex: 'brick', bay: 3.2, w: 2, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    beekman1: ['k', '#916b5a', '', '#d2cbbb', '', { tex: 'brick', bay: 3.2, w: 1.7, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e45_325: ['k', '#bfae92', '', '#4c4a45', '', { bay: 3.6, w: 2.5, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e44_219: ['b', '#c8cbcb', '', '#4a4c4e', '', { tex: 'stucco', bay: 3.2, w: 2.7, h: 1.9, n: 2, sill: 0.9, fh: 3.2 }, { gh: 5 }],
    e44_245: ['k', '#ae9d84', '', '#4c4a45', '', { tex: 'brick', bay: 3.2, w: 2, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e54_400e: ['k', '#7e5d55', '', '#4c4a45', '', { tex: 'brick', bay: 3.4, w: 2.3, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e57_150: ['k', '#887b6d', '', '#4c4a45', '', { bay: 3.2, w: 2, h: 1.65, n: 2, sill: 0.85, fh: 3, py: 1 }, { gh: 5 }],
    e53_43: ['k', '#bab3a5', '', '#4c4a45', '', { bay: 3, w: 2, h: 1.9, n: 2, sill: 0.85, fh: 3.8, py: 1 }, { gh: 5 }],
    e56_126: ['b', '#8d9693', '', '#a0a9a6', '', { tex: 'stucco', bay: 2, w: 1.8, h: 1.8, n: 1, sill: 0.9, fh: 3.2 }, { gh: 5 }],
    park450: ['b', '#332e26', '', '#1c1e20', '#8b979e', { tex: 'stucco', bay: 1.7, w: 1.6, h: 2.3, sill: 0.8, fh: 3.8, metal: 0, rough: 0.5, grit: 0.1 }, { gh: 6 }],
    fifth505: ['g', '#a3adb0', '', '#c5cccd', '#b4c8cf', { fh: 4.1, h: 3.85, bay: 1.5, w: 1.46, f0: 0.2 }, { gh: 9, pw: '#c9cbc8' }],
    fifth507: ['k', '#b39e8c', '', '#4a4740', '', { tex: 'stone', bay: 3.2, w: 2.2, h: 2.3, n: 2, sill: 0.8, fh: 3.9, py: 2 }, { gh: 5.4, gw: '#5a3431', orn: [['b', 13, 0.5, 0.35], ['c', 'top', 1.6, 0.9]] }],
    fifth511: ['k', '#c3baa6', '', '#4a4740', '', { tex: 'stone', bay: 3.3, w: 1.9, h: 2.4, n: 1, sill: 0.8, fh: 4.1, py: 2 }, { gh: 6, foot: 14, lo: [13.5, { wall: '#c9c1af', bay: 5, w: 3.1, h: 7, sill: 0.3, n: 2, py: 3, fh: 8 }], gw: '#c9c1af', orn: [['p', 6, 13.2, 5, 0.8, 0.3, '#c9c1af'], ['m', 13.2, 1.3, 0.9, '#c9c1af'], ['b', 22, 0.5, 0.35], ['b', 58, 0.5, 0.35], ['m', 'top', 2.2, 1.5]] }],
    fifth529: ['v', '#a3a39c', '#4b5052', '#a3a39c', '#8d999e', { bay: 1.5, w: 1.24, dep: 0.14, h: 2.3 }, { gh: 6, pw: '#d2cfc5' }],
    fifth545: ['k', '#ab9f8a', '', '#4a4740', '', { tex: 'stone', bay: 3.1, w: 2.0, h: 2.3, n: 2, sill: 0.8, fh: 3.9, py: 2 }, { gh: 5.6, foot: 13, lo: [12.5, { wall: '#c2b8a4', w: 2.3, h: 2.7, sill: 0.5 }], gw: '#c2b8a4', orn: [['b', 12.6, 0.7, 0.5, '#c2b8a4'], ['b', 48.3, 0.5, 0.4], ['m', 'top', 2, 1.4, '#c9c1b0']] }],
    fifth555: ['v', '#beb4a0', '#8f8778', '#6f6a5f', '#93a0a4', { tex: 'stone', bay: 1.75, w: 1.05, h: 2.2, sill: 0.85, fh: 3.7, metal: 0, rough: 0.6, dep: 0.25 }, { gh: 6, pw: '#d8d0bd' }],
    fifth565: ['g', '#5d6a6e', '', '#8b9698', '#8fa2a9', { fh: 3.9, h: 3.5, bay: 1.5, w: 1.44, f0: 0.22 }, { gh: 7, pw: '#c9c8c0', hi: [40, { kind: 1, wall: '#b7b2a6', mu: '#5c6163', tex: 'stucco', bay: 1.7, w: 1.2, h: 2.1, sill: 0.9, metal: 0, rough: 0.6, dep: 0.25 }] }],
    fifth581: ['p', '#b4b1a8', '', '#4e5251', '', { tex: 'stucco', bay: 1.9, w: 1.35, h: 1.9, sill: 0.95, fh: 3.75, jw: 1.9, jh: 3.75, grit: 0.3 }, { gh: 6, pw: '#d3d0c6' }],
    fifth587: ['k', '#8d8a83', '', '#4a4740', '', { tex: 'stone', bay: 5.5, w: 4.6, h: 2.8, n: 3, sill: 0.5, fh: 4.2, py: 2 }, { gh: 5, orn: [['c', 'top', 1.2, 0.6, '#cfcabd']] }],
    fifth587b: ['k', '#8d8a83', '', '#4a4740', '', { tex: 'stone', bay: 3.4, w: 2, h: 2, n: 2, sill: 0.8, fh: 4, py: 2 }, { gh: 5 }],
    fifth585: ['k', '#a39a8a', '', '#4a4740', '', { tex: 'stone', bay: 3, w: 1.6, h: 2, n: 2, sill: 0.8, fh: 3.9, py: 2 }, { gh: 5 }],
    fifth589: ['b', '#c1bcaf', '', '#6a6d6b', '', { tex: 'brickbuff', bay: 1.6, w: 1.55, h: 1.9, sill: 0.95, fh: 3.75 }, { gh: 6, pw: '#d9d5ca' }],
    fifth595: ['k', '#c4bcab', '', '#4a4740', '', { tex: 'stone', bay: 3.4, w: 2.3, h: 2.4, n: 2, sill: 0.8, fh: 4.3, py: 2 }, { gh: 5.4, orn: [['c', 'top', 1.5, 0.9]] }],
    fifth601: ['k', '#cbc6ba', '', '#4a4740', '', { tex: 'stone', bay: 3.7, w: 2.7, h: 2.7, n: 3, sill: 0.8, fh: 4.4, py: 2 }, { gh: 5.4, orn: [['b', 9.8, 0.4, 0.3], ['c', 'top', 1.1, 0.6]] }],
    fifth603: ['k', '#b69c86', '', '#4a4740', '', { tex: 'stone', bay: 3.3, w: 1.7, h: 2.2, n: 2, sill: 0.8, fh: 4.2, py: 2 }, { gh: 5, orn: [['c', 'top', 1.2, 0.8, '#cfc6b4']] }],
    fifth605: ['k', '#c1b7a3', '', '#4a4740', '', { tex: 'stone', bay: 3.6, w: 2.2, h: 2.5, n: 2, sill: 0.8, fh: 4.2, py: 2 }, { gh: 5.4, orn: [['p', 5.4, 23.5, 3.6, 0.55, 0.22], ['c', 'top', 1.8, 1]] }],
    fifth609: ['k', '#beb39e', '', '#4a4740', '', { tex: 'stone', bay: 3.3, w: 2.1, h: 2.4, n: 2, sill: 0.8, fh: 4.0, py: 2 }, { gh: 6, foot: 14, lo: [13.5, { wall: '#c8beaa', bay: 5, w: 3.6, h: 3.1, sill: 0.4 }], gw: '#c8beaa', orn: [['b', 13.4, 0.8, 0.6, '#c8beaa'], ['a', 63.9, 2.1, 3.3, '#c8beaa'], ['m', 'top', 1.7, 1.1, '#c8beaa']] }],
    fifth655: ['v', '#c4bca9', '#8c8576', '#5a574e', '', { tex: 'stone', bay: 1.9, w: 1.2, h: 2.4, sill: 0.8, fh: 4, metal: 0, rough: 0.6 }, { gh: 6.5, orn: [['b', 10.3, 0.6, 0.4], ['c', 'top', 1.8, 0.9]] }],
    fifth659: ['k', '#d0ccc0', '', '#4a4740', '', { tex: 'stone', bay: 2.6, w: 1.7, h: 2.4, n: 2, sill: 0.8, fh: 3.9, py: 2 }, { gh: 6, orn: [['b', 13.6, 0.4, 0.3], ['b', 29.3, 0.4, 0.3], ['c', 'top', 1.2, 0.7]] }],
    fifth665: ['g', '#a7afad', '', '#c9c6ba', '#aec1c4', { fh: 4.4, h: 4.1, bay: 1.35, w: 1.3, f0: 0.2 }, { gh: 9, fins: [1.35, '#c7c2b3'], ph: 2 }],
    fifth673: ['k', '#cdc8bc', '', '#4a4740', '', { tex: 'stone', bay: 4, w: 2.6, h: 2.6, n: 2, sill: 0.8, fh: 4.2, py: 2 }, { gh: 6, orn: [['p', 6, 27, 4, 0.6, 0.25], ['c', 'top', 1.8, 1.1]] }],
    fifth675: ['k', '#b9ae9b', '', '#4a4740', '', { tex: 'stone', bay: 2.6, w: 1.4, h: 2.4, n: 2, sill: 0.8, fh: 4.1, py: 2 }, { gh: 5.2, orn: [['b', 13, 0.4, 0.3], ['c', 'top', 1.4, 0.9]] }],
    fifth677: ['k', '#c6c2b8', '', '#4a4740', '', { tex: 'stone', bay: 3.6, w: 2.8, h: 2.7, n: 3, sill: 0.8, fh: 4.2, py: 2 }, { gh: 5.6, orn: [['c', 'top', 1.3, 0.8]] }],
    fifth681: ['k', '#c0b6a2', '', '#4a4740', '', { tex: 'stone', bay: 2.5, w: 1.45, h: 2.4, n: 2, sill: 0.8, fh: 4.1, py: 2 }, { gh: 5.6, foot: 13, lo: [12.5, { w: 1.9, h: 3, sill: 0.4 }], orn: [['b', 12.6, 0.6, 0.45], ['p', 13, 57, 2.5, 0.35, 0.2], ['m', 'top', 1.8, 1.2]] }],
    fifth685: ['k', '#b5ac97', '', '#4a4740', '', { tex: 'stone', bay: 3.1, w: 1.9, h: 2.3, n: 2, sill: 0.8, fh: 3.75, py: 2 }, { gh: 6, foot: 13, lo: [12.5, { wall: '#c3bba7', w: 2.2, h: 2.8, sill: 0.4 }], gw: '#c3bba7', up: [106.7, 1], hi: [70, { w: 2.5, h: 2.75, sill: 0.4, py: 1, wall: '#bfb8a8' }], orn: [['b', 12.6, 0.7, 0.5, '#c3bba7'], ['b', 52.1, 0.5, 0.35], ['c', 'top', 1.4, 0.8]] }],
    fifth693: ['p', '#bdb6a7', '', '#555a59', '', { bay: 2.5, w: 1.6, h: 2.3, sill: 0.8, fh: 3.8 }, { gh: 6, top: 'vault', orn: [['w', 7.5, 32, 10.6], ['b', 34, 0.7, 0.5]] }],
    fifth697: ['k', '#c9c0ad', '', '#4a4740', '', { tex: 'stone', bay: 3.3, w: 1.6, h: 2.5, n: 1, sill: 0.8, fh: 4.4, py: 2 }, { gh: 5, orn: [['c', 'top', 1.5, 1]] }],
    fifth711: ['k', '#bdb29b', '', '#4a4740', '', { tex: 'stone', bay: 3.35, w: 1.6, h: 2.35, n: 1, sill: 0.8, fh: 3.9, py: 2 }, { gh: 6, foot: 15, lo: [14.5, { wall: '#c5bba5', bay: 7.4, w: 3.9, h: 5.5, sill: 0.6, n: 2, py: 2, fh: 8 }], gw: '#c5bba5', orn: [['o', 6.4, 14.2, 7.4, 0.9, 0, '#c5bba5'], ['m', 14.2, 1.4, 1.1, '#c5bba5'], ['a', 11.7, 3.9, 7.4, '#c5bba5', 1], ['b', 50, 0.6, 0.45], ['m', 'top', 2, 1.4]] }],
    fifth717: ['g', '#4c6a60', '', '#8ea59b', '#9dc1b1', { fh: 3.85, h: 3.6, bay: 1.45, w: 1.38, f0: 0.22 }, { gh: 7, ph: 2.4, pw: '#6f8278' }],
    fifth737: ['k', '#c4c1b6', '', '#4a4740', '', { tex: 'stone', bay: 4.6, w: 3, h: 2.2, n: 3, sill: 0.8, fh: 3.8, py: 2 }, { gh: 9, foot: 17, lo: [16.5, { w: 2.6, h: 2.6 }], orn: [['b', 16.4, 0.7, 0.4], ['b', 45, 0.4, 0.3]] }],
    fifth743: ['k', '#c9c6bc', '', '#4a4740', '', { tex: 'stone', bay: 4, w: 2.9, h: 2.6, n: 3, sill: 0.8, fh: 4.3, py: 2 }, { gh: 7, orn: [['c', 'top', 0.9, 0.4]] }],
    madison44th: ['k', '#87655c', '', '#4f4a43', '', { tex: 'brick', bay: 5, w: 3.5, h: 2.1, n: 3, sill: 0.9, fh: 3.9, py: 1 }, { gh: 6, lo: [15.5, { wall: '#cdc6b6', tex: 'stone', bay: 5, w: 3.3, h: 3.2, sill: 0.6, fh: 5, n: 3 }], gw: '#cdc6b6', split: [16, 36], hi: [35.9, { wall: '#cdc6b6', tex: 'stone', bay: 5, w: 2.9, h: 5.5, sill: 0.9, fh: 12, n: 2, py: 3 }], orn: [['b', 15.7, 0.8, 0.55, '#d6d0c1'], ['b', 35.6, 0.9, 0.6, '#d6d0c1'], ['p', 36.5, 44.9, 5, 0.8, 0.3, '#d6d0c1'], ['a', 41.7, 2.9, 5, '#d6d0c1', 1], ['m', 'top', 2.3, 1.7, '#86ab99']] }],
    madison575: ['k', '#bdb7ab', '', '#45484a', '', { bay: 1.66, w: 1, h: 1.6, n: 1, sill: 0.85, fh: 3.2, py: 1 }, { gh: 5 }],
    park445: ['b', '#bcb6a7', '', '#6a706e', '', { tex: 'stone', jw: 1.5, jh: 0.95, h: 1.85, sill: 0.95, fh: 3.8, rough: 0.7 }, { g: 'lobby', gh: 6 }],
    park480: ['k', '#a89578', '', '#4c4a45', '', { bay: 2.9, w: 1.5, h: 1.8, n: 2, sill: 0.85, fh: 3.3, py: 2 }, { gh: 5, foot: 13, lo: [12.5, { wall: '#c6bda9', tex: 'stone', h: 2.1, sill: 0.6 }], gw: '#c6bda9', orn: [['b', 12.6, 0.7, 0.5, '#c6bda9'], ['c', 'top', 1.3, 0.8, '#c6bda9']], arc: [['e', 10.6, 4.4, 0, 2, 5.4, 3.1, 2.7], ['s', 10.6, 4.4, 0, 2, 5.4, 3.1, 2.7]] }],
    park499: ['g', '#262c30', '', '#20262a', '#8fa2ab', { f0: 0.45, fh: 3.75, h: 3.7, bay: 1.5, w: 1.47, metal: 0 }, { g: 'lobby', gh: 9, ph: 1 }],
    park430: ['v', '#b0b7ae', '#4a7562', '#b0b7ae', '#a5c4b6', { fh: 3.65, h: 2.05, sill: 1.4, bay: 1.55, w: 1.46, f0: 0.24, metal: 0, rough: 0.35, dep: 0.05 }, { gh: 6, gw: '#aeb3ad' }],
    lex600: ['g', '#4a5560', '', '#59626b', '#a3b4c2', { fh: 3.75, h: 3.65, bay: 1.45, w: 1.39, f0: 0.42, fr: 0.03 }, { g: 'lobby', gh: 8 }],
    second800: ['b', '#c0b7a5', '', '#6b6f6d', '', { tex: 'brickbuff', h: 1.8, sill: 0.95, fh: 3.7, rough: 0.8 }, { gh: 5.5 }],
    park475: ['k', '#c3bdac', '', '#4c4a45', '', { tex: 'stone', bay: 2.9, w: 1.6, h: 1.85, n: 2, sill: 0.8, fh: 3.3, jw: 1.4, jh: 0.65 }, { gh: 5, orn: [['b', 9.6, 0.6, 0.45], ['c', 'top', 1.4, 0.9]] }],
    park470: ['k', '#a3907a', '', '#4c4a45', '', { tex: 'brick', bay: 2.8, w: 1.4, h: 1.95, sill: 0.8, fh: 3.5, py: 2 }, { gh: 5, foot: 12, lo: [11.5, { wall: '#c3b9a4', tex: 'stone', h: 2.2, sill: 0.6 }], gw: '#c3b9a4', orn: [['b', 11.6, 0.7, 0.5, '#c3b9a4'], ['c', 'top', 1.6, 1.1, '#c3b9a4']] }],
    third830: ['b', '#c3c7c3', '', '#7e8583', '', { h: 1.9, fh: 3.55, metal: 0.3 }, { gh: 5.6 }],
    vand52: ['k', '#735e50', '', '#cfc9bc', '', { tex: 'brick', bay: 2.6, w: 1.35, h: 1.95, sill: 0.8, fh: 3.8, py: 2 }, { gh: 6, foot: 22, lo: [21.5, { wall: '#7b6b5c', tex: 'stone', w: 1.6, h: 2.3, jw: 1.4, jh: 0.7 }], gw: '#7b6b5c', orn: [['b', 21.5, 0.6, 0.5], ['c', 'top', 1.7, 1.1]] }],
    e42_5: ['v', '#a9a69c', '#4b5357', '#6a6f70', '', { bay: 1.75, w: 1.35, dep: 0.25, fh: 3.7 }, { g: 'lobby', gh: 6 }],
    park485: ['k', '#aaa08d', '', '#4c4a45', '', { tex: 'brickbuff', bay: 2.7, w: 1.3, h: 1.85, sill: 0.8, fh: 3.25, py: 2 }, { gh: 5, foot: 12, lo: [11.5, { wall: '#c3baa7', tex: 'stone', h: 2, sill: 0.7 }], gw: '#c3baa7', orn: [['b', 11.6, 0.6, 0.45, '#c3baa7'], ['c', 'top', 1.3, 0.8, '#c3baa7']] }]
  };
  // paving between the sidewalk and a front that stands back, where the map has none: x, z, x, z
  var PAVE = { third909: [[1219, -793, 1227.4, -731.5]], lex599: [[1064.5, -642, 1131, -628]] };
  // the middle of each building it takes the place of
  S('lobbyD', { lit: 1.9, f0: 0.2 }, 'lobby'); // a glass ground floor whose lamps are lost by day
  var CUT = {e53_100:[1021.1,-619.0],e50_138:[1114.9,-382.4],e58_430:[1774.1,-1036.8],park520:[816.9,-1231.9],park277:[981.7,-206.2],e57_252:[1389.2,-922.2],lex599:[1100.6,-600.8],second885:[1379.2,-208.7],park245:[972.9,-127.2],park101:[959.8,361.9],e49_12:[668.3,-289.1],third919:[1276.9,-844.2],e40_10:[666.4,440.2],fifth425:[615.9,534.1],park299:[941.2,-291.1],third600:[1171.1,436.4],e52_55:[806.9,-606.9],madison520:[685.0,-687.4],third780:[1163.0,-276.1],madison295:[790.8,346.7],e38_330:[1555.7,597.2],un100:[1569.3,-268.5],e39_240:[1342.6,523.7],madison300:[693.4,277.8],park280e:[844.1,-286],park280:[802.7,-287.2],first821:[1607.5,-62.2],third800:[1166.6,-366.5],e57_117:[962.8,-1021.3],third605:[1252.1,443.3],madison515:[781.3,-665.7],third622:[1135.1,362.3],park515:[926.3,-1184.7],e55_65:[831.4,-851.0],un50:[1618.5,-110.4],madison330:[691.9,186.5],park399:[974.5,-684.2],third633:[1246.9,360.4],e58_150:[1138.2,-1022.5],third825:[1251.9,-438.7],madison444:[713.9,-366.4],madison275:[770.5,422.0],madison437:[781.9,-364.7],e53_10:[656.1,-603.0],park90:[843.8,441.4],fifth521:[636.2,129.9],e58_425:[1780.0,-1092.1],e59_200:[1236.8,-1113.3],third900:[1167.0,-760.1],madison540:[706.2,-774.8],park100:[843.8,356.8],fifth575:[638.0,-140.0],third777:[1250.3,-286.7],park320:[845.2,-443.7],e58_111:[963.3,-1086.0],madison535:[763.0,-757.3],first685:[1612.0,430.5],third767:[1237.8,-226.6],third708:[1168.5,47.2],third747:[1241.1,-123.7],lex425:[1080.8,114.1],fifth745:[630.7,-1023.2],fifth531:[623.2,48.1],third750:[1152.3,-127.9],third666:[1153.2,185.4],third909:[1288.4,-763.1],e57_135:[1010.5,-1000.4],lex575:[1097.0,-517.7],un866:[1741.1,-281.4],third950:[1164.0,-937.0],e42_235:[1364.8,187.1],third866:[1163.5,-606.8],third875:[1250.1,-606.0],park350:[843.2,-525.0],madison555:[779.8,-844.7],madison503:[762.7,-584.7],third805:[1238.0,-371.8],lex485:[1101.3,-125.6],madison333:[776.0,114.2],third675:[1233.5,188.8],third730:[1161.5,-49.8],park502:[853.0,-1151.8],park99:[941.8,445.1],e42_109:[999.1,187.0],madison390:[691.0,-125.8],park300:[841.3,-367.4],park237:[994.5,-45.8],hotelLexington:[1086.6,-224.3],shelton:[1084.8,-290.1],beverly:[1072.1,-424.9],summit:[1097.1,-458.5],pershing:[943.2,283.4],madison400:[717.3,-207.8],yale:[803.0,49.5],e41_18:[681.6,345.9],park500:[856.9,-1102.4],park500b:[820.8,-1111.5],ritz:[937.9,-994.0],beauxapts:[1497.0,54.9],belmont:[779.9,915.5],third711:[1254.4,33.0],third733:[1253.7,-61.6],third757:[1262.4,-192.9],third845:[1245.5,-517.7],third850:[1159.6,-521.6],third685:[1241.3,110.5],lex641:[1118.3,-745.6],madison510:[695.6,-616.9],madison545:[774.1,-779.9],madison340:[699.6,113.5],first1011:[1610.4,-847.2],e47_240:[1391.4,-139.3],second1084:[1462.8,-1013.2],e56_300:[1491.9,-837.6],e54_250:[1394.7,-700.6],e51_305:[1453.4,-510.5],e53_310:[1454.1,-614.9],first959:[1615.8,-612.5],e57_126:[1014.4,-921.7],e53_250:[1390.1,-617.4],e55_300:[1452.1,-776.4],e51_400:[1670.5,-455.4],e54_300:[1450.0,-694.2],e54_245:[1388.6,-756.9],e54_400:[1689.2,-694.1],e50_301:[1453.4,-430.3],e50_300:[1453.8,-385.6],lex656:[1026.3,-821.1],third880:[1175.8,-671.1],allerton:[1023.8,-936.3],second1009:[1394.5,-676.5],madison477:[779.3,-509.2],madison527:[768.3,-701.3],madison600:[691,-1026.3],e51_401:[1675,-506.5],lex681:[1074.9,-906.8],blairHouse:[1232.4,-1025.6],alexander:[1391.2,-305.4],e59_300:[1451.9,-1093.8],e48_301:[1448.7,-273.0],e46_300:[1450.3,-62.1],second846:[1449.6,-34.7],second820:[1450.2,98.8],second806:[1454.0,122.8],second866:[1453.1,-115.1],e55_405:[1702.8,-745.1],first966:[1685.3,-663.4],first995:[1679.7,-778.3],second801:[1395.4,173.0],second825:[1394.9,44.5],e48_249:[1393.3,-271.1],second963:[1388.8,-506.0],first865:[1621.2,-281.1],first871:[1614.9,-300.2],first939:[1615.2,-541.8],first989:[1622.8,-773.0],e56_333:[1617.6,-904.9],e57_340:[1619.4,-938.5],e57_317:[1622.8,-993.8],third760:[1168.6,-204.6],e50_155:[1176.6,-426.5],third935:[1237.2,-921.1],e57_157:[1178.4,-995.1],e54_135:[1021.6,-747.5],e56_136:[1025.4,-853.9],lex722:[1027.0,-1073.0],e59_130:[1004.3,-1107.6],lex437:[1074.1,48.7],lex451:[1073.0,16.6],e46_140:[1084.1,-63.3],lex517:[1072.3,-268.0],e55_136:[1075.1,-774.2],lex667:[1081.2,-860.2],lex687:[1076.4,-928.6],lex695:[1075.7,-942.0],madison500:[715.8,-586.0],madison485:[768.6,-536.7],madison507:[759.7,-619.0],madison551:[763.3,-818.4],madison592:[721.7,-1006.2],madison346:[692.9,19.7],madison360:[697.4,-32.7],madison366:[715.9,-57.9],madison418:[713.3,-281.3],madison424:[712.6,-301.7],madison425:[767.1,-307.4],second956:[1452.2,-462.6],second1076:[1456.6,-937.5],second828:[1447.9,50],second884:[1450.3,-203.5],e44_323:[1562.2,38.2],e44_222:[1302.8,108.6],e52_154:[1130.1,-538.6],e44_150:[1148.4,98.4],e45_304:[1498.4,16.2],e42_205:[1269.6,192.7],e44_147:[1125.0,27.2],e52_415:[1719.9,-616.9],e52_415e:[1773.8,-616.9],e54_400c:[1740.7,-681.4],e51_41:[809.7,-529.9],e44_338:[1574.6,93.3],e58_243:[1384.5,-1099.6],e47_135:[1118.6,-190.2],e48_309:[1491.6,-269.0],e46_211:[1277.9,-119.7],e45_305:[1481.5,-44.1],e46_320:[1514.7,-62.5],e55_60:[797.3,-780.6],e55_237:[1354.9,-844.8],e57_225:[1297.1,-1002.8],e56_109:[969.3,-902.1],e52_410:[1702.3,-538.1],e47_232:[1355.0,-145.1],park460:[847.8,-1001.5],e48_145:[1122.6,-271.5],park400:[847.2,-749.5],park410:[852.8,-779.9],e45_235:[1356.1,-28.6],park250:[850.7,-129.3],e49_309:[1488.5,-346.8],beekman1:[1805.9,-353.9],e45_325:[1558.4,-30.9],e44_219:[1300.3,43.9],e44_245:[1364.2,44.3],e54_400e:[1763.8,-753.2],e57_150:[1117.5,-936.8],e53_43:[818.0,-666.7],e56_126:[981.5,-854.2],park450:[856.8,-921.6],fifth505:[622.8,204.7],fifth507:[617.5,186.2],fifth511:[617.8,175.6],fifth529:[623.0,95.5],fifth545:[623.0,14.5],fifth555:[622.2,-60.2],fifth565:[630.1,-110.0],fifth581:[628.2,-183.2],fifth587:[609.6,-192.5],fifth587b:[629.3,-200.0],fifth585:[636.5,-205.6],fifth589:[625.3,-223.5],fifth595:[618.4,-256.1],fifth601:[615.7,-282.2],fifth603:[619.4,-287.9],fifth605:[612.4,-296.3],fifth609:[625.1,-300.2],fifth655:[625.4,-579.9],fifth659:[621.6,-596.0],fifth665:[623.5,-616.9],fifth673:[618.3,-655.3],fifth675:[610.2,-663.0],fifth677:[618.6,-672.6],fifth681:[620.4,-687.7],fifth685:[616.0,-705.5],fifth693:[610.2,-754.7],fifth697:[613.4,-769.9],fifth711:[632.1,-829.2],fifth717:[649.1,-845.0],fifth737:[613.2,-991.5],fifth743:[598.2,-1001.0],madison44th:[700.2,46.9],madison575:[770.5,-923.8],park445:[932.0,-917.7],park480:[839.1,-1075.4],park499:[928.3,-1103.9],park430:[857.4,-838.4],lex600:[1024.3,-586.8],second800:[1450.4,191.6],park475:[928.2,-1024.4],park470:[857.2,-1029.3],third830:[1174.1,-454.4],vand52:[806.9,19.0],e42_5:[659.1,189.6],park485:[928.9,-1074.2]};
  S('blackS', { kind: 1, bay: 3.8, fh: 5, w: 2.9, h: 3.8, sill: 0.4, n: 1, dep: 0.15, px: 2, py: 1, tex: 'stucco', wall: '#1f2022', mu: '#a08a4e', jw: 1.8, jh: 1.2, rough: 0.2, grit: 0.25, bl: 0, e: 0.6, lit: 2 });
  function box(P) { var x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (var i = 0; i < P.length; i += 2) { x0 = Math.min(x0, P[i]); x1 = Math.max(x1, P[i]); z0 = Math.min(z0, P[i + 1]); z1 = Math.max(z1, P[i + 1]); } return [x0, z0, x1, z1]; }
  function area(P) { var a = 0, n = P.length; for (var i = 0; i < n; i += 2) { var j = (i + 2) % n; a += P[i] * P[j + 1] - P[j] * P[i + 1]; } return Math.abs(a / 2); }
  // the highest piece of any size, as a box, and the height it ends at
  function crown(t, min) { var b = null; t.forEach(function (q) { if (area(q[2]) > (min || 60) && (!b || q[1] > b[1] || q[1] === b[1] && area(q[2]) > area(b[2]))) b = q; }); return [box(b[2]), b[1], b[0], b[2]]; }
  function R(b, g) { g = g || 0; return [b[0] - g, b[1] - g, b[2] + g, b[1] - g, b[2] + g, b[3] + g, b[0] - g, b[3] + g]; }
  function hip(k, b, y0, y1, g, s) { var q = [[y0, 0], [y1, 1]].map(function (c) { var w = (b[2] - b[0]) / 2, d = (b[3] - b[1]) / 2, m = Math.min(w, d) * (1 - (g || 0.02)) * c[1], x0 = b[0] + m, x1 = b[2] - m, z0 = b[1] + m, z1 = b[3] - m; return [[x0, c[0], z0], [x1, c[0], z0], [x1, c[0], z1], [x0, c[0], z1]]; }); k.loft(q, s, { flat: true, close: true, flip: true }); }
  function pins(k, P, y, h, s, n) { var i, m = P.length / 2; for (i = 0; i < m; i++) { var j = (i + 1) % m, ax = P[i * 2], az = P[i * 2 + 1], bx = P[j * 2], bz = P[j * 2 + 1], l = Math.hypot(bx - ax, bz - az), c = Math.max(1, Math.round(l / (n || 5))), q; if (l < 2) continue; for (q = 0; q < c; q++) { var x = ax + (bx - ax) * q / c, z = az + (bz - az) * q / c; k.box(x, z, 0.9, 0.9, y - 6, y + h * 0.5, s, P0); k.lathe(x, z, [[0.62, y + h * 0.5], [0, y + h * 1.4]], 4, s, { flat: true }); } } }
  // what stands on the roof, or marks the tower: (k, its tiers, its style, that style without windows)
  var TOPS = {
    pyramid: function (k, t, s, p) { var c = crown(t, 60), b = c[0]; k.flood = ['#ffe2a8', 1, 0.6, c[1], c[1] + 16]; hip(k, b, c[1], c[1] + 15, 0.12, 'walCu'); k.lathe((b[0] + b[2]) / 2, (b[1] + b[3]) / 2, [[1.2, c[1] + 13], [1.2, c[1] + 17], [0.3, c[1] + 19], [0, c[1] + 25]], 8, 'gold'); pins(k, R(b, 0.4), c[1], 3, p, 6); k.flood = null; },
    ritz: function (k, t, s, p) { var c = crown(t, 60), b = c[0], w = Math.min(b[2] - b[0], b[3] - b[1]) * 0.3, x = (b[0] + b[2]) / 2, z = (b[1] + b[3]) / 2; k.flood = ['#ffe9bf', 0.9, 0.5, c[1], c[1] + 26]; k.box(x, z, w * 2, w * 2, c[1], c[1] + 6, p, P0); hip(k, [x - w, z - w, x + w, z + w], c[1] + 6, c[1] + 17, 0.1, 'walCu'); k.lathe(x, z, [[0.7, c[1] + 16], [0.5, c[1] + 19], [0, c[1] + 24]], 4, p, { flat: true }); [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].forEach(function (q) { k.box(q[0] + (x - q[0]) * 0.1, q[1] + (z - q[1]) * 0.1, 1.6, 1.6, c[1], c[1] + 4, p, P0); k.lathe(q[0] + (x - q[0]) * 0.1, q[1] + (z - q[1]) * 0.1, [[1, c[1] + 4], [0.7, c[1] + 8], [0, c[1] + 10]], 4, p, { flat: true }); }); k.flood = null; },
    gothic: function (k, t, s, p) { t.forEach(function (q) { if (q[1] > 40 && area(q[2]) > 50) pins(k, L.wound(q[2]), q[1], 3.2, p, 5.5); }); },
    arcade: function (k, t, s, p) { var c = crown(t, 60), P = L.grow(L.wound(c[3]), 0.12); k.prism(P, c[1] - 7, c[1], 'brArc', { fl: 1 }); k.cornice(P, c[1] - 7.4, [[0, 0], [0.4, 0.3], [0.4, 0.7], [0, 0.8]], p); k.cornice(P, c[1] - 0.6, [[0, 0], [0.6, 0.5], [0.7, 1.1], [0, 1.3]], p); },
    crown: function (k, t, s, p) { var c = crown(t, 60); k.cornice(L.wound(c[3]), c[1] - 2.2, [[0, 0], [0.4, 0.4], [1.6, 1], [1.8, 1.9], [0, 2.4]], 'walCu'); k.cornice(L.wound(t[0][2]), Math.min(t[0][1] - 2, 26), [[0, 0], [0.4, 0.3], [0.7, 0.9], [0, 1.1]], p); },
    temple: function (k, t, s, p) { var c = crown(t, 60), b = c[0], x = (b[0] + b[2]) / 2, z = (b[1] + b[3]) / 2; k.flood = ['#ffe8c0', 1, 0.7, c[1], c[1] + 20]; k.prism(R(b, -3), c[1], c[1] + 9, 'brArc', { fl: 1 }); k.cap(R(b, -3), c[1] + 9, p); k.cornice(R(b, -3), c[1] + 8.4, [[0, 0], [0.8, 0.6], [0.9, 1.2], [0, 1.4]], p); [[0, b[1] + 3, PI], [0, b[3] - 3, 0]].forEach(function (f) { k.at(x, f[1], f[2]); k.pediment(0, c[1] + 9.8, 0.4, b[2] - b[0] - 5, 3.4, 0.4, p); }); k.at(); void z; pins(k, R(b), c[1], 3.4, p, 9); k.flood = null; },
    mast: function (k, t, s, p) { var c = crown(t, 40), b = c[0], x = (b[0] + b[2]) / 2, z = (b[1] + b[3]) / 2; k.box(x, z, 6, 6, c[1], c[1] + 5, p, P0); k.tube([[x, c[1] + 5, z], [x, c[1] + 34, z]], [0.55, 0.14], 5, 'chrome'); [10, 18, 25].forEach(function (y) { k.box(x, z, 3.4 - y * 0.08, 0.16, c[1] + y, c[1] + y + 0.2, 'chrome', P0); }); },
    frame: function (k, t) { var c = crown(t, 60), b = c[0], x = (b[0] + b[2]) / 2, z = (b[1] + b[3]) / 2, Y = c[1] + 17, C = [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]]; C.forEach(function (q, i) { var r = C[(i + 1) % 4]; k.tube([[q[0], c[1], q[1]], [x, Y, z]], 0.3, 4, 'chrome'); [0.25, 0.5, 0.75].forEach(function (f) { k.tube([[q[0] + (x - q[0]) * f, c[1] + 17 * f, q[1] + (z - q[1]) * f], [r[0] + (x - r[0]) * f, c[1] + 17 * f, r[1] + (z - r[1]) * f]], 0.16, 4, 'chrome'); }); }); },
    lit: function (k, t, s, p) { var c = crown(t, 60), P = L.grow(L.wound(c[3]), -1.2); k.flood = ['#ffe6b8', 1.1, 0.7, c[1], c[1] + 8]; k.prism(P, c[1], c[1] + 7, 'brArc', { fl: 1 }); k.cap(P, c[1] + 7, p); k.flood = null; },
    slope: function (k, t, s, p) { var P = t[0][2], b = box(P); k.at(b[2], (b[1] + b[3]) / 2, PI / 2); var w = (b[3] - b[1]) / 2; k.quad([-w, 0, 5], [w, 0, 5], [w, 26, 0.1], [-w, 26, 0.1], s); k.poly([[-w, 0, 5], [-w, 26, 0.1], [-w, 0, 0]], p, { n: [-1, 0, 0] }); k.poly([[w, 0, 5], [w, 26, 0.1], [w, 0, 0]], p, { n: [1, 0, 0] }); k.at(); },
    // blank panes climb the front from corner to corner and back: the braces behind them
    cross: function (k, t, s, p) { var b = crown(t, 200)[0], H = crown(t, 200)[1]; [['w', b[0], (b[1] + b[3]) / 2, b[3] - b[1]], ['e', b[2], (b[1] + b[3]) / 2, b[3] - b[1]], ['n', (b[0] + b[2]) / 2, b[1], b[2] - b[0]], ['s', (b[0] + b[2]) / 2, b[3], b[2] - b[0]]].forEach(function (f, i) { E.front(k, f[0], f[1], f[2]); var n = Math.round(f[3] / 1.8), y = 22, d = i & 1 ? -1 : 1, x = d > 0 ? 0 : n - 1; for (; y < H - 6; y += 3.75) { k.quad([-f[3] / 2 + x * f[3] / n + 0.2, y, 0.05], [-f[3] / 2 + (x + 1) * f[3] / n - 0.2, y, 0.05], [-f[3] / 2 + (x + 1) * f[3] / n - 0.2, y + 2.4, 0.05], [-f[3] / 2 + x * f[3] / n + 0.2, y + 2.4, 0.05], p, P0); x += d; if (x < 0 || x >= n) { d = -d; x += 2 * d; } } }); k.at(); },
    vault: function (k, t, s, p) { var c = crown(t, 60), b = c[0], w = (b[3] - b[1]) / 2 - 0.4, z = (b[1] + b[3]) / 2, n = 10, i, h = w * 0.55; for (i = 0; i < n; i++) { var a = PI * i / n, d = PI * (i + 1) / n, m = (a + d) / 2; k.quad([b[2], c[1] + Math.sin(a) * h, z + Math.cos(a) * w], [b[2], c[1] + Math.sin(d) * h, z + Math.cos(d) * w], [b[0], c[1] + Math.sin(d) * h, z + Math.cos(d) * w], [b[0], c[1] + Math.sin(a) * h, z + Math.cos(a) * w], 'walCu', { n: [0, Math.sin(m), Math.cos(m)], plain: true }); } [[b[0] + 0.02, -1], [b[2] - 0.02, 1]].forEach(function (e) { var P = [], j; for (j = 0; j <= n; j++) P.push([e[0], c[1] + Math.sin(PI * j / n) * h, z + Math.cos(PI * j / n) * w]); k.poly(P, p, { n: [e[1], 0, 0] }); }); },
    wedge: function (k, t, s, p) { var c = crown(t, 60), b = c[0]; k.poly([[b[0], c[1], b[3]], [b[2], c[1], b[3]], [b[2], c[1] + 14, b[1]], [b[0], c[1] + 14, b[1]]], 'slate'); k.poly([[b[2], c[1], b[1]], [b[0], c[1], b[1]], [b[0], c[1] + 14, b[1]], [b[2], c[1] + 14, b[1]]], p); k.poly([[b[2], c[1], b[3]], [b[2], c[1], b[1]], [b[2], c[1] + 14, b[1]]], p); k.poly([[b[0], c[1], b[1]], [b[0], c[1], b[3]], [b[0], c[1] + 14, b[1]]], p); },
    green: function (k, t, s) { var c = crown(t, 100), b = c[0]; k.at(b[2], (b[1] + b[3]) / 2, PI / 2); var w = (b[3] - b[1]) / 2; k.quad([-w, 0, 4.6], [w, 0, 4.6], [w, 22, 0.1], [-w, 22, 0.1], 'atri'); k.at(); void s; },
    flare: function (k, t, s, p) { var c = crown(t, 200), P = L.wound(c[3]), y = c[1]; k.cornice(P, y - 14, [[0, 0], [0.6, 2], [2.4, 9], [4.4, 14], [4.4, 16], [0, 16]], s); k.cap(L.grow(P, 4.4), y + 2, 'gravel'); void p; },
    tempietto: function (k, t, s, p) { var b = box(t[0][2]); k.at(b[2] - 5, b[3] - 5, 0); k.lathe(0, 0, [[4.4, 0], [4.4, 0.5], [0, 0.5]], 20, p); for (var i = 0; i < 8; i++) { var a = i * PI / 4; k.column(Math.cos(a) * 3.5, Math.sin(a) * 3.5, 0.42, 0.5, 8, 'marbleP', { order: 0, n: 10 }); } k.lathe(0, 0, [[4, 8], [4.3, 8.4], [4.3, 9.4], [3, 9.5], [3, 8], [4, 8]], 24, 'marbleP'); k.at(); },
    // its sign was a stair of discs down the corner: here plain ones, no letters
    summit: function (k, t, s, p) { var b = box(t[0][2]); k.at(b[0], b[1] + 2, -PI / 2); for (var i = 0; i < 6; i++) { k.tube([[0, 20 + i * 6, 0], [0, 20 + i * 6, 2.6]], 0.12, 4, 'chrome'); k.lathe(0, 2.4, [[0, 18.9 + i * 6], [1.3, 19.4 + i * 6], [1.3, 20.6 + i * 6], [0, 21.1 + i * 6]], 12, 'chrome'); } k.at(); void s; void p; }
  };
  S('brArc', { kind: 5, bay: 2.8, fh: 6.6, w: 1.6, h: 5.2, sill: 0.7, n: 1, dep: 0.5, px: 1, py: 3, tex: 'stone', wall: '#c0b496', mu: '#4a453b', bl: 0, e: 0.6, lit: 3 });

  S('bsP', { kind: 0, px: 2, py: 1, tex: 'stone', wall: '#c2b9a5', bay: 4, fh: 2.4, jw: 1.4, jh: 0.6 });
  // a front with real arches in it, standing before the ground floors: [side, height, arches [[middle, foot, width, to the springing, 1 = square-headed] ...], how wide, 1 = one great portal]
  // or [side, height, one every so many metres, 0, 2 = a row over shops (3 = down to the street), foot, width, to the springing]
  function arcs(k, P, f) {
    var b = side(P, f[0]), w = f[0] === 'w' || f[0] === 'e' ? b[3] - b[1] : b[2] - b[0], A = f[2], row = !(A instanceof Array), i, n; if (row) { n = Math.floor((w - 2) / A); A = []; for (i = 0; i < n; i++) A.push([(i - (n - 1) / 2) * (w / n), f[5], f[6], f[7]]); } else w = Math.min(w, f[3]);
    E.front(k, f[0], f[0] === 'w' ? b[0] : f[0] === 'e' ? b[2] : (b[0] + b[2]) / 2, f[0] === 'n' ? b[1] : f[0] === 's' ? b[3] : (b[1] + b[3]) / 2); var H = A.map(function (a) { var c = a[0] + w / 2, r = a[2] / 2; return a[4] ? [c - r, a[1], c + r, a[1], c + r, a[1] + a[3], c - r, a[1] + a[3]] : k.arch(c, a[1], a[2], a[3], 12); }); if (f[4] === 2) for (i = 0; i < n; i++) { var c = A[i][0] + w / 2, d = w / n / 2 - 0.55; H.push([c - d, 0.5, c + d, 0.5, c + d, 4.3, c - d, 4.3]); }
    k.face(-w / 2, 0, w / 2, 0, 0, [0, 0, w, 0, w, f[1], 0, f[1]], H, 'bsP', { off: 0.75, deep: -0.13, fill: 'winBig' }); [-1, 1].forEach(function (s) { k.box(s * (w / 2 - 0.2), 0.36, 0.4, 0.72, 0, f[1], 'bsP', P0); }); k.box(0, 0.5, w + 0.3, 1.2, f[1], f[1] + 0.55, 'bsP', { plain: true, under: true });
    if (f[4] === 2) k.box(0, 0.8, w, 0.45, 4.6, 5, 'bsP', { plain: true, under: true }); if (f[4] === 0 || f[4] === 3) A.forEach(function (a) { if (a[2] > 3) [-1, 1].forEach(function (s) { k.column(a[0] + s * (a[2] / 2 + 0.55), 0.95, 0.24, 0, a[1] + a[3], 'bsP', { order: 1, n: 8 }); }); });
    if (f[4] === 1) { var r = A[0][2] / 2; [0.4, 0.95].forEach(function (g, i) { var q = []; for (var j = 0; j <= 14; j++) q.push([-Math.cos(PI * j / 14) * (r + g), A[0][3] + Math.sin(PI * j / 14) * (r + g), 0.86 + i * 0.1]); k.tube(q, 0.2, 5, 'bsP'); }); [-1, 1].forEach(function (s) { k.box(s * (r + 0.7), 0.95, 1.1, 0.5, 0, A[0][3], 'bsP', P0); k.box(s * (r + 3), 0.9, 1.5, 0.5, 1, 9.5, 'bsP', P0); }); }
  }

  // The shops on the avenue: every building of the plain city has its shops in shops.bin (names, hours, goods), and these towers' own ground floors used to hide theirs.
  // Each: [side, x, z the middle of that front in shops.bin, how long it is, the lobby's middle from the front's left end (-1: none), how wide]. The glass, goods, names and
  // people's hours come from shopfront.js and shops.js, through the same list as the iron fronts downtown (RP.Villages.GRAND); piers, sills, the beam and doors from E.shopDraw (mideast.js).
  var SHOP = {
    lex599: [['w',1064.8,-590.4,23.9,11.9,4.8],['n',1109.9,-628.4,40.5,19.5,4.7],['s',1097.5,-578.4,65.5,32.8,6.2]], third919: [['w',1228,-841.6,34.6,19.7,4.7],['s',1313,-811.5,32.9,21.1,4.7]], third600: [['e',1189.8,439.8,59.3,35.9,6.2],['n',1176.3,410.1,27.3,25.0,4.6]], madison520: [['e',723.5,-682.5,54.1,23.2,6.2],['s',697.3,-655.1,53,32.7,6.2]],
    third800: [['e',1186.3,-364.9,46.9,21.9,6.3]], third605: [['w',1223.8,439.5,29.6,17.9,4.7],['n',1256.4,410,50.6,47.5,6.1],['w',1231,417.4,14.8,13.3,3.0]], third622: [['e',1189.9,384.6,13.6,6.0,3.0],['e',1189.9,349.9,37.1,20.9,4.6],['s',1151.8,391.4,76.3,37.4,6.2],['n',1130.1,331.3,33,30.6,4.7],['n',1174.8,331.4,30.3,27.9,4.8]], madison330: [['e',726.3,191.8,60.4,24.8,6.2],['s',701.3,222,50,46.9,6.2]],
    third633: [['w',1220.9,337.6,12.5,-1,0],['w',1223.6,361.1,30.9,14.7,4.6],['s',1251.5,389.4,61,57.9,6.3]], e58_150: [['e',1188.9,-1020.7,15.3,13.8,3.1],['n',1124,-1038.7,73,34.2,6.2]], third825: [['w',1224.4,-431.5,25.3,10.3,4.7],['s',1248.8,-418.7,48.8,28.3,6.3]], madison275: [['w',749.4,421.3,22.5,10.4,4.8]],
    madison437: [['w',754.5,-364.5,46,23.0,6.1],['n',781.1,-387.5,53.5,32.1,6.1],['s',781.3,-341.5,53.5,26.0,6.1]], e59_200: [['w',1223.5,-1113.2,18.4,16.9,3.1],['n',1236.9,-1121.8,27.6,13.0,4.6]], third900: [['e',1185.8,-756.1,42.8,22.2,4.6]], madison540: [['e',725.9,-777.5,30,15.0,4.7],['n',706.8,-792.5,38.1,20.6,4.6]],
    third777: [['w',1224.3,-285.2,50.6,21.5,6.1]], third767: [['w',1226.3,-214.6,10.8,-1,0]], third708: [['e',1189.9,47.9,30,15.0,4.7],['s',1167,62.8,45.8,28.4,6.3]], third747: [['w',1220.5,-114.2,24.1,12.8,4.5],['n',1237.1,-152.1,24.1,21.8,4.5],['w',1225.1,-129.2,45.8,42.7,6.1]], lex425: [['w',1062.1,112.5,34.4,16.4,4.7],['n',1088.3,83.8,41.4,22.2,4.6],['s',1086,141.3,36.9,14.6,4.6]],
    third750: [['e',1189.5,-126.5,60.6,23.3,6.2],['n',1150.6,-156.7,77.8,38.9,6.2]], third666: [['e',1189.9,191.8,60.8,21.8,6.2],['s',1151.8,222,15.5,-1,0],['n',1156.9,161.4,66,47.6,6.1]], third909: [['w',1227.1,-762.2,60.8,39.0,6.2],['s',1286,-731.9,117.5,114.4,6.2]], e57_135: [['e',1038,-1012.6,12.9,-1,0],['e',1037.9,-1031.1,12.1,-1,0],['n',985.9,-1043.2,17.1,-1,0],['s',993.8,-982.5,41.5,22.3,4.6]],
    lex575: [['w',1061.6,-546.5,15.1,7.5,3.0],['w',1061.6,-516.1,45.5,20.4,6.3],['n',1076.8,-554.1,30.3,15.9,4.5],['n',1099.5,-554.1,15.3,6.1,3.1]], third950: [['e',1185.6,-938.6,18.9,7.9,3.1]], third866: [['e',1188.9,-603.4,60.5,31.0,6.2],['s',1173.6,-573.2,30.4,28.1,4.6],['n',1167.5,-633.7,43,40.7,4.6]], third875: [['w',1220.4,-591.4,24.8,13.2,4.7],['n',1262.1,-633.5,24.9,16.3,4.7],['s',1246.6,-575,44,41.6,4.7]],
    madison555: [['w',750.3,-822.4,23,14.6,4.6],['w',750.3,-853,38,22.0,4.6],['s',765.8,-811,30.8,17.7,4.6],['n',765.5,-872,30.8,28.5,4.6]], madison503: [['w',751,-588.4,30.6,16.1,4.6]], lex485: [['w',1061.9,-126.2,60.6,26.4,6.2],['s',1103,-96,82.1,43.4,6.2]], madison333: [['w',751,112.1,60.8,31.2,6.2]],
    third675: [['w',1220.8,188.4,41.8,30.2,4.6],['n',1232.1,161,25.5,23.1,4.8]], third730: [['e',1189.9,-47,61.3,37.7,6.3],['s',1168.5,-16.4,42.9,40.6,4.6],['n',1168.4,-77.6,42.9,40.6,4.6]], madison390: [['e',724.3,-126.2,57.1,40.1,6.2],['n',671,-157.2,24.8,10.1,4.7],['n',705.1,-156.7,42.5,40.1,4.7],['s',668.6,-96.7,30.3,28.0,4.5],['s',705.3,-95.6,42.9,22.2,4.6],['e',726.6,-104,16.5,15.0,3.0]], summit: [['w',1065.1,-457.6,16.8,9.2,3.1],['w',1061.1,-448.9,9.3,-1,0],['n',1112.6,-474.6,93.8,43.8,6.3]],
    madison400: [['e',726,-205.9,57,33.9,6.2]],
    // these only round the corner
    e57_252: [['n',1389,-952.9,34.3,13.3,4.7],['e',1406.3,-922.1,61.4,30.7,6.1]], second885: [['n',1386.5,-231.9,32.5,30.2,4.6],['e',1402.9,-206,51.6,29.7,6.3]], e57_117: [['n',960.4,-1043.2,33.9,16.2,4.6],['s',963.8,-982.5,18.4,7.7,3.1]],
    e55_65: [['n',833,-872.2,38.5,36.2,4.6],['s',830,-825.6,43.3,20.9,4.6]], un50: [['n',1617.8,-124,25.6,23.3,4.5]],
    e53_10: [['n',651.6,-628.2,30.6,16.1,4.6],['s',656.3,-578.6,21.4,7.6,3.1]], park90: [['s',841.6,469.5,62,31.0,6.2],['e',865.5,439.8,34.4,18.0,4.7],['e',872.6,460.8,17.4,7.9,3.2],['e',872.8,418.5,17,15.5,3.1]], park100: [['n',814.5,331.3,18.3,7.6,3.1],['s',837.9,390.9,69.6,34.0,6.2],['n',850.8,331.4,44,41.6,4.7],['e',872.8,361.1,59.6,29.8,6.3]],
    fifth575: [['n',628.6,-156.5,60.5,29.5,6.2],['w',598.5,-141.4,30,16.6,4.7]], e58_111: [['n',953.8,-1114.9,22.9,11.4,4.6],['s',982.5,-1066.5,36.8,34.5,4.6]], e42_235: [['n',1360.8,161,45.5,42.4,6.3],['e',1405.9,206.6,30.3,28.0,4.5]], third805: [['n',1245.4,-394.9,50.8,30.8,6.2]],
    park300: [['s',843.4,-334.2,58,40.8,6.3]], park237: [['s',997.3,-16.4,82.8,40.6,6.2],['e',1038.6,-47,61.1,36.0,6.3]], e41_18: [['n',681.5,332.6,15,7.5,3.0]], park500b: [['n',818.5,-1122.6,12.4,-1,0]],
    // Park Avenue: mostly lobbies, so tall panes in thin metal with the rooms behind them (E.shopRow's slim)
    park277: [['w',924.2,-205.6,59.3,37,6],['n',981,-235.3,113.9,62,7],['s',981.4,-176.1,113.9,60,7],['e',1038.1,-206,59.8,29.1,6.1]], park245: [['n',980.1,-152.1,110.5,65,7],['w',925,-126.1,51.8,22.0,6.3],['e',1035.5,-126.5,51.6,48.5,6.3]],
    park399: [['w',917.5,-689.2,28,14.5,5],['n',981.3,-712.6,113.3,108,7],['s',981.3,-652.9,113.3,108,7],['e',1037.9,-682.7,59.8,33.7,6.1]], park280e: [['e',868.7,-285.1,53,25,6]], park300: [['e',872.4,-364.7,60.8,33,6]], park320: [['e',872.4,-444.1,60.4,30,6],['n',849.9,-474.4,45,41,5]],
    // the avenues' last empty glass
    fifth745: [['w',598.3,-1025.2,35.6,20.9,4.6]], madison535: [['w',751,-751.4,37.1,22.4,4.6]], madison444: [['e',725.9,-364.6,60.8,40.5,6.2]], fifth531: [['w',598.9,44.1,38.1,32.8,4.6]],
    fifth521: [['w',598.6,125.6,33.1,18.1,4.7]], madison300: [['e',723.4,282.4,58,28.2,6.3]], fifth425: [['w',598.8,536.6,23.1,17.7,4.6]], madison515: [['w',750.9,-661.4,17.9,6.0,3.0]],
    e53_100: [['e',1038.4,-619.1,30.5,19.1,4.6]], park350: [['e',872.5,-523.7,60.9,39.0,6.2]], e42_109: [['e',1038.6,190.5,62.8,29.8,6.3]], madison295: [['w',749.8,338.4,14.3,7.9,3.2]],
    park101: [['w',926.1,344.3,28.3,13.4,4.7]], park99: [['w',916,439.8,59.6,37.6,6.3]],
    un866: [['w',1679.3,-281.4,23.3,21.0,4.7]], first685: [['e',1632.1,439.1,58.5,35.4,6.2]],
    third711: [['n',1243.9,2.1,46.8,20.3,6.2],['w',1220.6,32.8,61.1,39.2,6.3],['s',1255.5,63.1,69.5,34.0,6.2]],
    third733: [['n',1256.1,-77.2,71.5,37.3,6.2],['w',1220.5,-62,30.3,27.9,4.8]],
    third757: [['w',1220.5,-192.4,33.6,16.0,4.6]],
    third845: [['n',1235.3,-554.1,29.9,19.7,4.7],['w',1220.4,-523.9,60.4,34.1,6.2]],
    third850: [['s',1159.8,-493.5,59.4,29.7,6.3],['e',1189.4,-523.9,60.6,31.1,6.2]],
    third685: [['n',1237.6,83,34.1,31.8,4.7],['w',1220.8,112.6,59.1,32.7,6.2],['s',1244.4,142.1,47,31.3,6.3]],
    lex641: [['w',1061.9,-739.5,14.6,13.0,3.2],['s',1107.5,-732.2,91.3,43.3,6.2]],
    madison510: [['e',726.3,-617.2,28.5,15.0,4.8],['n',702.4,-631.4,47.9,44.8,6.2]],
    madison545: [['w',754.3,-783.9,12,-1,0]],
    madison340: [['s',699.1,142.4,54.3,51.2,6.2],['e',726.3,112,60.6,29.5,6.2],['n',704.3,81.8,44,22.8,4.7]],
    first1011: [['e',1631,-841.9,51.1,24.8,6.2]],
    second1084: [['w',1436.4,-1022.6,41.5,22.3,4.6],['w',1447.4,-995.4,13.1,4.9,3.3],['s',1458.9,-988.7,23.3,13.2,4.7]],
    e56_300: [['w',1436,-830.9,38.4,17.7,4.6],['s',1494.8,-813.2,56.4,25.1,6.3],['n',1502,-846.7,10.3,-1,0],['n',1487,-866.6,19.9,18.4,3.1],['w',1477.1,-861.5,10.3,-1,0],['n',1472.5,-846.6,10.4,-1,0]],
    e54_250: [['n',1388.4,-713.2,27.8,19.3,4.6]],
    e51_305: [['w',1436,-513.1,38.1,35.8,4.6],['s',1455,-494,38,19.0,4.6]],
    e53_310: [['n',1455,-631.1,19.3,17.7,3.2]],
    first959: [['e',1634.4,-612.7,29.1,19.1,4.6]],
    e53_250: [['e',1405.8,-618.5,30.3,23.1,4.8],['n',1390.5,-633.5,30.5,14.5,4.6]],
    e55_300: [['n',1458.3,-791,16.4,8.9,3.0],['w',1436.4,-777.2,29.1,16.1,4.6]],
    e51_400: [['w',1665,-459.7,30.1,19.8,4.8]],
    e54_245: [['s',1389,-736.2,27.3,14.4,4.6],['e',1402.6,-762.2,52,29.1,6.1]],
    e54_400: [['n',1687.4,-706.7,35.6,22.4,4.6],['w',1669.6,-694.9,23.9,21.5,4.8]],
    e50_301: [['w',1438.9,-430.1,23.5,14.9,4.7]],
    e50_300: [['w',1435.8,-380.9,30.6,13.0,4.6]],
    lex656: [['e',1038,-821.1,18.9,11.0,3.1],['s',1026.3,-811.6,23.4,11.7,4.7]],
    third880: [['e',1189.4,-667.2,29.9,11.8,4.7]],
    allerton: [['n',1021.3,-951.9,20.4,9.4,3.1],['e',1038.4,-932.4,23,16.1,4.6]],
    second1009: [['e',1406.4,-676.7,12.6,-1,0]],
    madison477: [['w',750.9,-508.2,30.4,17.5,4.6],['s',773.5,-493.1,45.3,14.1,6.2]],
    madison527: [['w',750.9,-704,18,9.0,3.0]],
    madison600: [['e',725.8,-1027.7,30.3,15.9,4.5],['n',698.6,-1043,54.3,31.0,6.2]],
    lex681: [['w',1060.9,-906.7,31.1,19.4,4.7]],
    blairHouse: [['n',1233.3,-1043.4,27.5,13.0,4.6],['w',1219.6,-1024.2,38.3,28.3,4.6]],
    e59_300: [['n',1453,-1116.7,23.1,20.8,4.6],['w',1441.5,-1099.9,33.6,31.3,4.6],['w',1436.4,-1072.6,20.8,16.0,3.2]],
    e48_301: [['w',1436.4,-278.2,44.8,17.8,4.6],['s',1456.1,-254.9,36.9,17.7,4.6]],
    e46_300: [['w',1436.6,-69.7,12.1,-1,0]],
    second846: [['w',1439.6,-29.2,19.9,18.4,3.1],['s',1450.1,-19.4,21.1,19.6,3.0]],
    second820: [['n',1449.3,81.4,24.6,22.3,4.6],['w',1436.9,96.6,30.5,17.5,4.6]],
    second806: [['w',1436.9,122.5,21.3,15.2,3.0]],
    e55_405: [['w',1665.1,-745.5,27.3,15.9,4.6]],
    first966: [['w',1665.3,-667.6,30.8,28.5,4.6]],
    first995: [['w',1665.1,-777.6,30.4,16.0,4.6]],
    second801: [['e',1405.9,176.3,30.5,25.2,4.6]],
    second825: [['s',1391.9,62.6,28.5,26.1,4.8],['e',1406,39.6,45.8,22.9,6.1]],
    e48_249: [['s',1391.6,-254.9,29,26.7,4.6],['e',1406.1,-271.6,33.5,12.9,4.6]],
    second963: [['s',1390.4,-493.4,29.3,27.0,4.6],['e',1405,-508.4,30,27.6,4.7]],
    first865: [['e',1634.4,-281.4,22.5,13.7,4.8]],
    first871: [['e',1632,-300.1,14.9,13.4,3.0]],
    first939: [['e',1634.3,-542.7,23.3,16.3,4.7],['n',1619.3,-554.4,30.1,15.0,4.8]],
    first989: [['e',1634.5,-770.1,45.3,20.3,6.2],['n',1622.4,-792.7,24.3,9.9,4.6]],
    e56_333: [['e',1634.5,-908.4,34.5,14.9,4.7]],
    e57_340: [['n',1623,-952.1,22.4,20.0,4.8]],
    e57_317: [['s',1621.8,-983.9,9,-1,0]],
    third760: [['n',1169.1,-236.1,41.1,20.6,4.6],['e',1189.8,-205.7,60.8,26.5,6.2],['s',1169.1,-175.4,41.1,38.8,4.6]],
    e50_155: [['s',1176.4,-414.1,26,14.5,4.6],['e',1189.4,-429.5,30.6,20.7,4.6]],
    third935: [['n',1239,-951,36.6,22.1,4.6],['w',1220.8,-921,60.1,30.8,6.2],['s',1234.9,-891,28,16.3,4.7]],
    e57_157: [['s',1170.8,-982.6,36.4,19.8,4.7],['e',1188.9,-995.4,25.5,12.0,4.8]],
    e54_135: [['e',1038.4,-747,30.4,16.0,4.6]],
    e56_136: [['e',1038.5,-850.4,41.1,19.0,4.6],['n',1021.1,-872.1,31.9,20.5,4.6]],
    lex722: [['s',1022.4,-1061.7,32.8,22.6,4.7],['e',1038.8,-1073.5,23.5,21.1,4.7]],
    e59_130: [['n',1013.6,-1122.6,50,26.6,6.2]],
    lex437: [['w',1061.8,47.5,30,13.4,4.7],['s',1073.5,62.6,23.4,21.1,4.7]],
    lex451: [['w',1061.3,16.6,30.3,20.5,4.5],['n',1073,1.5,23.6,21.2,4.7]],
    e46_140: [['n',1095,-77.4,18.9,12.6,3.1],['s',1082.6,-64.6,13.3,5.9,3.0],['w',1061.8,-62.1,30.5,17.5,4.6]],
    lex517: [['s',1072.1,-255.4,21.3,12.2,3.0],['w',1062.1,-265.2,18.1,12.1,3.0]],
    e55_136: [['n',1080.6,-792.7,37.6,19.6,4.7],['w',1061.9,-769.7,45.9,29.1,6.1]],
    lex667: [['w',1063.4,-854,24.3,15.9,4.6]],
    lex695: [['n',1076.5,-951.6,30,18.2,4.7],['w',1061.5,-944,15,7.5,3.0]],
    madison500: [['s',711.9,-572.6,28.5,13.5,4.8],['e',726.3,-587.9,30.5,19.1,4.6]],
    madison485: [['n',769.9,-553.7,38.5,14.6,4.6],['w',750.6,-538.5,30.3,13.6,4.8]],
    madison507: [['n',761.3,-633.6,20.9,19.3,3.2],['w',750.9,-618.6,30,8.7,4.7]],
    madison551: [['w',750.3,-822.4,23,14.6,4.6],['s',765.8,-811,30.8,17.7,4.6]],
    madison592: [['s',719,-981.1,16.6,12.1,3.0],['e',727.4,-996.9,31.5,29.1,4.7]],
    madison346: [['e',726.4,20.1,35.3,16.1,4.6],['n',699.8,2.6,53.1,50.0,6.2]],
    madison360: [['s',696.6,-16.1,59.3,35.9,6.2],['e',726.3,-31.4,30.5,11.4,4.6]],
    madison366: [['e',726.1,-61.9,30.8,28.5,4.6]],
    madison418: [['e',726.4,-283.2,11.5,-1,0]],
    madison424: [['e',726.1,-306.6,17.5,11.1,3.2]],
    madison425: [['n',764.1,-315.6,26.1,13.1,4.6],['w',751,-304.5,22.5,11.2,4.5]],
    second956: [['w',1436.5,-462.5,24.3,22.0,4.6]],
    second1076: [['n',1454.1,-951.2,35.4,33.1,4.6],['w',1436.5,-936.9,28.6,26.2,4.8]],
    second884: [['n',1450.1,-236.5,21.6,20.1,3.1],['w',1436.8,-230.7,9.5,-1,0],['w',1440.9,-205.9,26.9,11.9,4.7],['w',1436.8,-181.4,9.9,-1,0],['s',1450,-175.4,21.8,10.9,3.1]],
    e44_323: [['s',1558.5,63.1,46.3,20.1,6.2]],
    e44_222: [['s',1305.3,141.1,45.6,20.4,6.3],['n',1286.8,93.3,9.1,-1,0]],
    e52_154: [['n',1130.1,-554.1,46.1,20.0,6.1]],
    e44_150: [['n',1147.9,84.6,34.9,22.0,4.6]],
    e45_304: [['n',1499.6,2.1,71.3,35.6,6.2]],
    e42_205: [['n',1263.9,161,38,35.7,4.6],['s',1271.5,221.6,53.3,26.6,6.3]],
    e44_147: [['n',1122.8,10.6,29.8,14.9,4.7],['s',1126.4,56.8,22.3,10.4,4.8]],
    e52_415: [['s',1721.1,-584,16,14.4,3.2]],
    e51_41: [['n',808.8,-553.9,39.1,36.8,4.7],['s',819.1,-508.1,26.3,10.1,4.6]],
    e58_243: [['e',1402.9,-1092.7,54,26.2,6.2],['n',1389.5,-1119.7,26.5,16.4,4.7]],
    e47_135: [['s',1109.5,-177.7,23.5,21.1,4.7]],
    e48_309: [['s',1489.8,-250.9,44,41.6,4.7]],
    e46_211: [['s',1273.5,-100.6,36.5,34.2,4.6]],
    e45_305: [['s',1486.3,-16.5,37.5,18.0,4.7]],
    e46_320: [['n',1516.6,-73,37.9,35.5,4.7]],
    e55_60: [['n',802,-792.6,26.6,11.7,4.7]],
    e57_225: [['s',1292,-982.6,15,13.5,3.0],['n',1308.3,-1039,24,11.2,4.5]],
    e56_109: [['s',966.9,-890.4,48.8,25.2,6.3]],
    e47_232: [['n',1357.8,-157,20.5,18.9,3.2]],
    park460: [['s',851.9,-982.4,40.9,13.4,4.7],['e',872.4,-997.6,30.6,20.7,4.6]],
    e48_145: [['s',1122.9,-260.4,30.5,28.2,4.6]],
    park400: [['e',871.9,-746.7,30,16.6,4.7]],
    park410: [['e',872.1,-777,30.5,19.1,4.6],['n',854.8,-792.4,35,32.7,4.6]],
    e45_235: [['s',1352.8,-16.7,45.4,21.9,6.3]],
    park250: [['e',872.9,-126.4,61.3,39.3,6.3],['n',853.8,-157,38,35.7,4.6],['s',853.9,-95.7,38,35.7,4.6]],
    beekman1: [['s',1811,-334.4,41.9,20.9,4.7]],
    e45_325: [['s',1559,-22.6,31.1,14.8,4.7]],
    e44_219: [['s',1301.1,63.0,22.8,12.9,4.6]],
    e44_245: [['s',1358,54,12.9,-1,0],['s',1371,50.8,13.1,8.2,3.3]],
    e54_400e: [['n',1761.6,-773.9,14.3,12.7,3.2],['s',1766.1,-736.5,21.5,20.0,3.1]],
    e53_43: [['s',811.3,-652.4,28.6,10.3,4.8]],
    park450: [['e',872.6,-929.7,35.6,27.1,4.6]],
    fifth505: [['w',598.8,206.9,30.5,17.5,4.6],['s',618.9,222.1,40.1,19.3,4.6]],
    fifth507: [['w',599,186.3,10.9,-1,0]],
    fifth511: [['n',615.5,161.8,33,22.8,4.7],['w',599,171.3,19,12.7,3.2]],
    fifth529: [['n',621.4,81.6,45.5,42.4,6.3],['w',598.6,95.4,27.5,14.5,4.6]],
    fifth545: [['n',622.6,2.9,43.5,17.9,4.7],['w',599.9,14,23,10.0,4.6]],
    fifth555: [['n',618.4,-77.1,40.1,27.0,4.6],['w',598.4,-58.4,37.6,19.6,4.7]],
    fifth565: [['w',598.6,-112.5,27.8,11.6,4.6]],
    fifth581: [['w',598.8,-181.7,13,-1,0],['s',621.4,-175.2,45.3,29.7,6.2]],
    fifth587: [['w',598.8,-194.1,11.8,-1,0]],
    fifth585: [['w',598.8,-210.2,9.4,-1,0]],
    fifth589: [['n',621.4,-236.4,45.3,18.7,6.2],['w',598.8,-225.6,21.4,4.6,3.1]],
    fifth609: [['n',625.3,-315.5,54.8,31.3,6.3],['w',597.9,-307.5,16,11.2,3.2]],
    fifth655: [['w',598.4,-580.6,16,14.4,3.2],['s',618,-572.6,39.4,37.0,4.7]],
    fifth659: [['w',598.4,-598.2,19.5,13.5,3.0]],
    fifth665: [['w',596.6,-621.7,26.9,7.1,4.7],['n',616.5,-635.2,40,19.2,4.6]],
    fifth677: [['w',598.3,-674.9,15.6,14.0,3.1]],
    fifth681: [['w',598.1,-688.7,12.3,-1,0]],
    fifth685: [['w',598,-704,18.3,7.6,3.1]],
    fifth693: [['w',598.8,-754.6,15,7.5,3.0]],
    fifth711: [['w',598.1,-830,37.1,17.8,4.6],['s',620.8,-811.2,45.5,23.5,6.3]],
    fifth717: [['w',598.3,-860.2,23.5,11.8,4.7],['s',656,-811.1,24.9,11.7,4.7]],
    fifth737: [['w',598.1,-991.7,18.5,9.2,3.1]],
    fifth595: [['w',598,-256.3,6.6,-1,0]], fifth601: [['w',598,-281.2,7.4,-1,0]], fifth603: [['w',598,-288.7,6,-1,0]], fifth605: [['w',598,-295.3,7,-1,0]], fifth673: [['w',598,-655.2,7.4,-1,0]], fifth675: [['w',598.2,-663.2,7.4,-1,0]], fifth697: [['w',598.2,-765.8,6.2,-1,0]], fifth743: [['w',598.3,-1004.2,6,-1,0]],
    madison44th: [['e',726.5,50.3,25,11.7,4.7]],
    madison575: [['n',761.8,-951.7,22.3,10.4,4.8],['s',770.4,-890.5,37.5,16.4,4.7]],
    park445: [['n',928.9,-951.4,27.4,25.1,4.6],['w',915.3,-921.1,60.4,34.1,6.2],['s',928.9,-891,27.4,25.1,4.6]],
    park480: [['s',836,-1061.7,72.9,34.1,6.2],['e',872.4,-1077,30.6,14.5,4.6]],
    park499: [['w',915.5,-1102.7,33.5,20.6,4.6]],
    park430: [['e',872.1,-841.9,61,34.4,6.3]],
    second800: [['n',1449,160.9,24.1,15.8,4.5],['w',1436.9,191.4,61,32.8,6.3]],
    park475: [['w',915.1,-1025.2,36.5,34.2,4.6]],
    park470: [['e',872.5,-1028.4,30.9,16.2,4.6]],
    third830: [['e',1189.4,-459.6,29.9,13.4,4.7],['n',1174.4,-474.6,30,27.6,4.7]],
    vand52: [['e',816.9,16.3,28.3,14.9,4.7]],
    e42_5: [['n',661.6,166.1,29.3,13.1,4.6],['s',664,222,24.6,10.0,4.6]],
    park485: [['w',914.1,-1071.7,21.5,12.3,3.1]]
  };
  Object.keys(SHOP).forEach(function (id) {
    var P = D[id][0][2], n = P.length, c = E.nearest(T[id][3] || T[id][1]);
    E.shopRow(id, SHOP[id].map(function (q) { var h = q[0] === 'n' || q[0] === 's' ? 1 : 0, v = q[1 + h], best = 1.3, j; for (j = h; j < n; j += 2) if (Math.abs(P[j] - P[(j + 2) % n]) < 0.6 && Math.abs(P[j] - q[1 + h]) < best) { best = Math.abs(P[j] - q[1 + h]); v = P[j]; } q = q.slice(); q[1 + h] = v; return q; }), c, /^park/.test(id) ? { g: (T[id][6].gh || 6) - 0.8, slim: true } : null);
  });

  // where an avenue runs past, and which way the front on it looks
  var W = [598, 750, 921, 1062, 1220, 1435, 1673], A = [726, 873, 1038, 1190, 1388, 1624];
  // the part of an outline that really stands on one side of it, as a box: a house with a wing at the back has a shorter front than its box
  function side(P, f) { var b = box(P), h = f === 'w' || f === 'e' ? 0 : 1, e = b[f === 'w' ? 0 : f === 'n' ? 1 : f === 'e' ? 2 : 3], lo = 1e9, hi = -1e9, n = P.length; for (var i = 0; i < n; i += 2) { var j = (i + 2) % n; if (Math.abs(P[i + h] - e) < 1.6 && Math.abs(P[j + h] - e) < 1.6) { lo = Math.min(lo, P[i + 1 - h], P[j + 1 - h]); hi = Math.max(hi, P[i + 1 - h], P[j + 1 - h]); } } if (hi > lo) { b[1 - h] = lo; b[3 - h] = hi; } return b; }
  function front(b) { var o = null, d = 7; W.forEach(function (x) { if (Math.abs(b[0] - x) < d) { d = Math.abs(b[0] - x); o = ['w', b[0], (b[1] + b[3]) / 2, b[3] - b[1]]; } }); A.forEach(function (x) { if (Math.abs(b[2] - x) < d) { d = Math.abs(b[2] - x); o = ['e', b[2], (b[1] + b[3]) / 2, b[3] - b[1]]; } }); return o; }
  // balconies on the tower: round its four corners, or in columns up the two long walls
  function balconies(k, t, o, s) {
    t.forEach(function (q) {
      if (q[1] - q[0] < 9 || area(q[2]) < 120) return; var b = box(q[2]), w = o[3], d = o[4], y; for (y = Math.max(o[0], q[0] + 0.1); y < q[1] - 2; y += o[1]) {
        if (o[2] === 'corners') [[b[0], b[1]], [b[2], b[1]], [b[2], b[3]], [b[0], b[3]]].forEach(function (c, i) { var sx = i === 1 || i === 2 ? 1 : -1, sz = i > 1 ? 1 : -1, x = c[0] - sx * (w / 2 - d / 2), z = c[1] - sz * (w / 2 - d / 2); if (!on(q[2], c[0] - sx * 1.5, c[1] - sz * 1.5)) return; k.box(x, z, w + d, w + d, y, y + 0.2, s, { plain: true, under: true }); k.box(x + sx * (w + d) / 2, z, 0.06, w + d, y + 0.2, y + 1.15, 'balG', P0); k.box(x, z + sz * (w + d) / 2, w + d, 0.06, y + 0.2, y + 1.15, 'balG', P0); });
        else [[b[0], -1], [b[2], 1]].forEach(function (c) { [0.2, 0.8].forEach(function (f) { var z = b[1] + (b[3] - b[1]) * f; if (!on(q[2], c[0] - c[1] * 0.6, z)) return; k.box(c[0] + c[1] * d / 2, z, d, w, y, y + 0.2, s, { plain: true, under: true }); k.box(c[0] + c[1] * d, z, 0.06, w, y + 0.2, y + 1.15, 'balG', P0); [-1, 1].forEach(function (e) { k.box(c[0] + c[1] * d / 2, z + e * w / 2, d, 0.06, y + 0.2, y + 1.15, 'balG', P0); }); }); });
      }
    });
  }
  // a flat-topped sloping roof on the highest part
  function slope(k, q, o, s) {
    var P = L.wound(q[2]), n = P.length, x = 0, z = 0, r = [1e9, -1e9, 1e9, -1e9], i, y = q[1] + 0.9;
    for (i = 0; i < n; i += 2) { r[0] = Math.min(r[0], P[i]); r[1] = Math.max(r[1], P[i]); r[2] = Math.min(r[2], P[i + 1]); r[3] = Math.max(r[3], P[i + 1]); }
    x = (r[0] + r[1]) / 2; z = (r[2] + r[3]) / 2; var a = (r[1] - r[0]) / 2 - 0.5, b = (r[3] - r[2]) / 2 - 0.5, d = Math.min(o[1], a * 0.8, b * 0.8), A = [[-a, -b], [a, -b], [a, b], [-a, b]], B = [[d - a, d - b], [a - d, d - b], [a - d, b - d], [d - a, b - d]];
    function p(v, h) { return [x + v[0], h, z + v[1]]; }
    k.box(x, z, a * 2, b * 2, q[1] - 0.2, y, s);
    for (i = 0; i < 4; i++) k.poly([p(A[i], y), p(B[i], y + o[0]), p(B[(i + 1) % 4], y + o[0]), p(A[(i + 1) % 4], y)], s);
    k.cap([x + B[0][0], z + B[0][1], x + B[1][0], z + B[1][1], x + B[2][0], z + B[2][1], x + B[3][0], z + B[3][1]], y + o[0], s);
  }
  // thin ribs that run up the long walls
  function fins(k, t, o, s) {
    t.forEach(function (q) { var P = L.wound(q[2]), n = P.length, i, j; if (q[1] - q[0] < 5) return; for (i = 0; i < n; i += 2) { var x = P[i], z = P[i + 1], X = P[(i + 2) % n], Z = P[(i + 3) % n], l = Math.hypot(X - x, Z - z), m = Math.round(l / o[0]); if (l < o[0] * 1.6) continue; for (j = 0; j <= m; j++) k.box(x + (X - x) * j / m, z + (Z - z) * j / m, 0.34, 0.34, Math.max(q[0], 5.5), q[1] + 0.3, s, { plain: true }); } });
  }
  // ------------------------------------------------------------------ ornament (o.orn), only on the sides that face a street, so nothing sticks into the house next door
  // ['c', height or 'top' (every roof edge), how high, how far out, colour]  a cornice; ['m', the same...]  one with brackets under it, seen from close by
  // ['b', height, how high, how far out, colour]  a plain belt · ['p', from, to, how far apart, width, how far out, colour]  flat piers · ['o', from, to, ...the same]  half-round columns
  // ['a', where the arch springs, width, how far apart, colour, 1: glass in it]  round arches over windows · ['g', height, width, how far apart, colour]  pointed gables over windows
  S('mtDark', { kind: 0, tex: 'stucco', wall: '#2a343c', rough: 0.15, metal: 0.3, grit: 0.05 }); S('mtGlass', Object.assign({}, KIN.g, { wall: '#3a4044', mu: '#4a5054', bay: 1.75, w: 1.68, fh: 4, h: 3.8 }));
  var ST = [237, 157, 76, -4, -85, -165, -246, -326, -406, -487, -567, -648, -728, -808, -889, -969, -1050, -1130];
  function street(x, z, nx, nz, far) { var i, c; for (i = 1; i <= far; i += 1.5) { var X = x + nx * i, Z = z + nz * i; if (Math.abs(nx) > 0.7) { for (c = 0; c < W.length; c++) if (nx < 0 && X < W[c] - 0.8 && X > W[c] - 14) return true; for (c = 0; c < A.length; c++) if (nx > 0 && X > A[c] + 0.8 && X < A[c] + 14) return true; } else for (c = 0; c < ST.length; c++) if (Math.abs(Z - ST[c]) < 7) return true; } return false; }
  function inside(P, x, z) { return on(P, x, z); }
  function sides(P, far, up) {   // the runs of street sides of an outline, each a list of corners; far: how far off the street may be; up: what stands on this part (no roof edge where its wall goes straight on up)
    P = L.wound(P); var n = P.length / 2, on = [], i, j, R = [], cw = 0; for (i = 0; i < n; i++) { j = (i + 1) % n; cw += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; }
    for (i = 0; i < n; i++) { j = (i + 1) % n; var dx = P[j * 2] - P[i * 2], dz = P[j * 2 + 1] - P[i * 2 + 1], l = Math.hypot(dx, dz) || 1, q = cw > 0 ? 1 : -1; on.push(street((P[i * 2] + P[j * 2]) / 2, (P[i * 2 + 1] + P[j * 2 + 1]) / 2, dz / l * q, -dx / l * q, l < 3 ? far + 4 : far) && !(up && up.some(function (T) { return inside(T[2], (P[i * 2] + P[j * 2]) / 2 - dz / l * q * 0.6, (P[i * 2 + 1] + P[j * 2 + 1]) / 2 + dx / l * q * 0.6); }))); }
    var s = on.indexOf(false); if (s < 0) return { all: P, runs: [P.concat(P.slice(0, 2))] }; for (i = 1; i <= n; i++) { var a = (s + i) % n; if (!on[a]) continue; var c = [P[a * 2], P[a * 2 + 1]]; while (on[a]) { a = (a + 1) % n; i++; c.push(P[a * 2], P[a * 2 + 1]); } R.push(c); } return { runs: R };
  }
  function eachSide(k, r, f, min) { for (var i = 0; i + 3 < r.length; i += 2) { var a = [r[i], r[i + 1]], b = [r[i + 2], r[i + 3]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l > (min || 4)) { RP.Villages.front(k, b, a); f(l); } } k.at(); }
  function orn(k, id, t, o, near) {
    var V = RP.Villages, s0 = 'mt_' + id + 'P', roofs = t.filter(function (q) { return area(q[2]) > 45 && q[1] > 9 && !t.some(function (r) { return Math.abs(r[0] - q[1]) < 0.1 && area(r[2]) > area(q[2]) * 0.93; }); });
    function tier(y) { for (var i = 0; i < t.length; i++) if (y >= t[i][0] && y <= t[i][1] + 0.01 && area(t[i][2]) > 45) return t[i]; return t[0]; }
    function far(q) { return q[0] < 1 ? 5 : 21; }
    o.forEach(function (e, n) {
      var c = e[0], s = e[c === 'c' || c === 'm' || c === 'b' ? 4 : c === 'p' || c === 'o' ? 6 : 4]; if (s && s[0] === '#') { s = 'mt_' + id + 'O' + n; } s = s || s0;
      if (c === 'c' || c === 'm' || c === 'b') (e[1] === 'top' ? roofs.map(function (q) { return [q, q[1] - e[2] + 0.5]; }) : [[tier(e[1]), e[1]]]).forEach(function (h) {
        var D2 = sides(h[0][2], far(h[0]), e[1] === 'top' && t.filter(function (T) { return Math.abs(T[0] - h[0][1]) < 0.1; })); D2.runs.forEach(function (r) {
          if (!near && c !== 'b' || near && c === 'b') { var pr = c === 'b' ? V.belt(e[2], e[3]) : V.crown(e[2], e[3]); if (D2.all) k.cornice(D2.all, h[1], pr, s); else { k.cornice(r, h[1], pr, s, { open: true }); var m = r.length; [[0, 2, 1], [m - 2, m - 4, 0]].forEach(function (z) { var dx = r[z[0]] - r[z[1]], dz = r[z[0] + 1] - r[z[1] + 1], l = Math.hypot(dx, dz) || 1, g = z[2] ? -1 : 1, nx = dz / l * g, nz = -dx / l * g; k.poly([[0, pr[0][1]]].concat(pr).map(function (p) { return [r[z[0]] + nx * p[0], h[1] + p[1], r[z[0] + 1] + nz * p[0]]; }), s, { n: [dx / l, 0, dz / l] }); }); } }
          if (near && c === 'm') eachSide(k, r, function (l) { var m = Math.round(l / 1.25), i; if (l < 4) return; for (i = 0; i < m; i++) { var x = (i + 0.5) * l / m; V.slab(k, x - 0.16, x + 0.16, h[1] + e[2] * 0.4, h[1] + e[2] * 0.66, e[3] * 0.68, s, { under: true, top: false }); } });
        });
      });
      else if (c === 'w') { if (!near) sides(t[0][2], 5).runs.forEach(function (r) { eachSide(k, r, function (l) { if (l > 17) return; k.wall(l / 2 + e[3] / 2, 0.1, l / 2 - e[3] / 2, 0.1, e[1], e[2], 'mtGlass'); [1, 2].forEach(function (i) { V.slab(k, l / 2 - e[3] / 2 + i * e[3] / 3 - 0.09, l / 2 - e[3] / 2 + i * e[3] / 3 + 0.09, e[1], e[2], 0.2, s0); }); }); }); }   // a great window in a narrow front
      else if (near === (c === 'a' || c === 'g')) { var q = tier(e[1] + 0.1); sides(q[2], far(q)).runs.forEach(function (r) { eachSide(k, r, function (l) {
        var m, i, x, w; if (c === 'p' || c === 'o') { m = Math.max(1, Math.round(l / e[3])); for (i = 0; i <= m; i++) { x = Math.max(e[4] / 2 + 0.02, Math.min(l - e[4] / 2 - 0.02, i * l / m)); if (c === 'p') V.slab(k, x - e[4] / 2, x + e[4] / 2, e[1], e[2], e[5], s, { top: true }); else V.half(k, x, e[4] / 2, e[1], e[2], s, { n: 5, lite: true, foot: 0.6 }); } return; }
        w = e[2]; m = Math.max(1, Math.round(l / e[3])); for (i = 0; i < m; i++) { x = (i + 0.5) * l / m; if (l / m < w + 0.3) return;
          if (c === 'a') { if (e[5]) { var A = [], j; for (j = 0; j <= 10; j++) A.push([x + Math.cos(PI * j / 10) * w / 2, e[1] + Math.sin(PI * j / 10) * w / 2, 0.06]); k.poly(A, 'mtDark', { n: [0, 0, 1] }); } V.ring(k, x, e[1], w, 0.42, 0.24, s, { n: 8, key: true }); }
          else { V.slab(k, x - w / 2, x + w / 2, e[1], e[1] + 0.22, 0.42, s, { under: true }); k.poly([[x - w / 2, e[1] + 0.22, 0.3], [x + w / 2, e[1] + 0.22, 0.3], [x, e[1] + w * 0.3, 0.3]], s, { n: [0, 0, 1] }); k.quad([x - w / 2, e[1] + 0.22, 0.42], [x, e[1] + w * 0.33, 0.42], [x, e[1] + w * 0.33, 0], [x - w / 2, e[1] + 0.22, 0], s, { n: [-0.5, 0.85, 0], plain: true }); k.quad([x, e[1] + w * 0.33, 0.42], [x + w / 2, e[1] + 0.22, 0.42], [x + w / 2, e[1] + 0.22, 0], [x, e[1] + w * 0.33, 0], s, { n: [0.5, 0.85, 0], plain: true }); } }
      }); }); }
    }); k.at();
  }
  function on(P, x, z) { var c = false, n = P.length; for (var i = 0, j = n - 2; i < n; j = i, i += 2) if (P[i + 1] > z !== P[j + 1] > z && x < (P[j] - P[i]) * (z - P[i + 1]) / (P[j + 1] - P[i + 1]) + P[i]) c = !c; return c; }
  S('balG', { kind: 0, tex: 'stucco', wall: '#6f7d82', rough: 0.25, metal: 0.4, grit: 0.1 });
  // a stone foot of three or four floors under brick; everything above it stands a hand's breadth back (o.foot: its height)
  // the City's outlines join steps less than 7 m apart: these levels as the laser scan of 2017 measured them (tools/photos/scan.py) [as in the outline, as measured ...]
  var LEVEL = {
    park277: [34.8, 32.8, 43.7, 40.2, 57.9, 55.2, 72.4, 69.8, 81.9, 79.2, 214.3, 211.2], e49_12: [183, 184.8, 191.1, 187.8],
    third800: [54.6, 51.8, 168.5, 163.9, 164, 162.9], park515: [103.7, 101.2, 146.9, 144.8],
    e58_150: [154.5, 157.1], e59_200: [149.4, 142.8],
    third900: [118.4, 115.8, 133.3, 131.2], park320: [102.9, 101],
    lex425: [36, 31.2], third666: [52.3, 50.2],
    madison333: [95, 102.7, 103.6, 109.4], e42_109: [30.1, 26.8],
    park237: [29, 26.2, 81.7, 78.8, 90.6, 87.4], summit: [49.8, 47.8, 57.9, 54.6],
    park500b: [136.4, 141.8, 142.4, 142.8], park280e: [115.8, 123.5],
    e56_300: [98.2, 101.2],
    e51_305: [20, 24.2, 110, 117.2], e54_245: [88.7, 91.8],
    e50_301: [90, 104.2, 98, 105.2],
    second806: [88.9, 85.9], e55_405: [55, 52.8],
    first995: [47.7, 49.8], second825: [60.2, 56.8], first865: [44.7, 48.8, 61.8, 52.8, 62, 64.2, 53.4, 51.8], e56_333: [64.7, 67.8],
    e57_340: [71.4, 69.2], e56_136: [28.5, 36.1, 54.8, 51, 34.2, 37.1],
    lex517: [61, 70.2],
    madison507: [63.2, 67.8], madison424: [47.2, 53, 61.4, 64.2, 53.6, 54],
    e52_415e: [97.9, 93.2],
    e45_305: [15.9, 19.2, 59.6, 61.8, 71.6, 69.2],
    e47_232: [121.7, 118.4],
    fifth555: [67.8, 73.2, 73.7, 74.2, 73.8, 75.2], fifth565: [57.9, 51.8],
    fifth685: [43.6, 40.9, 56.3, 53.4, 66.8, 64.8],
    madison44th: [48.5, 45.8, 53.9, 49.6, 56.5, 53.8]
  };
  // the City's model has 821 First Avenue as one block 168 m high. The aerial photos show a slim tower with round corners on a base (measured in four flights, about a metre either way)
  function rounded(x0, z0, x1, z1, r, cut) { var P = [], c = [[x0 + r + (cut || 0), z0 + r, 2], [x1 - r, z0 + r, 3], [x1 - r, z1 - r, 0], [x0 + r, z1 - r, 1]]; c.forEach(function (q) { for (var i = 0; i < 4; i++) { var a = (q[2] + i / 3) * PI / 2; P.push(q[0] + Math.cos(a) * r, q[1] + Math.sin(a) * r); } }); return P; }
  D.first821 = [[0, 29.5, [1585.4, -47.4, 1603.9, -47.4, 1603.9, -59.3, 1634.6, -59.3, 1634.6, -72.2, 1633.9, -74.9, 1631.8, -77, 1629.1, -77.7, 1585.4, -77.7]], [29.5, 171, rounded(1603, -71.2, 1624, -59, 2.8, 2.5)]];
  Object.keys(LEVEL).forEach(function (id) { var a = LEVEL[id], f = function (y) { for (var i = 0; i < a.length; i += 2) if (Math.abs(a[i] - y) < 0.16) return a[i + 1]; return y; }; if (T[id] && D[id]) D[id] = D[id].map(function (q) { return [f(q[0]), f(q[1])].concat(q.slice(2)); }); });
  Object.keys(T).forEach(function (id) { var h = (T[id][6] || {}).foot, t = D[id]; if (h && t[0][1] > h + 4) D[id] = [[0, h, t[0][2]], [h, t[0][1], L.grow(L.wound(t[0][2]), -0.35)]].concat(t.slice(1).map(function (q) { return q[0] < h ? q : [q[0], q[1], L.grow(L.wound(q[2]), -0.35)]; })); });
  // the City's model has these as one block; their towers stand back from the base (o.back: [base's height, metres])
  // one block with another skin above some height (o.split: the heights; with o.lo and o.hi)
  Object.keys(T).forEach(function (id) { ((T[id][6] || {}).split || []).forEach(function (h) { D[id] = [].concat.apply([], D[id].map(function (q) { return q[0] < h - 1 && q[1] > h + 1 ? [[q[0], h, q[2]], [h, q[1], q[2]]] : [q]; })); }); });
  // built higher since the City's model was made (o.up: [how high now, how far the new floors stand back])
  Object.keys(T).forEach(function (id) { var u = (T[id][6] || {}).up, t = D[id], c; if (u) { c = crown(t, 400); D[id] = t.filter(function (q) { return q[0] < c[1] - 1; }).concat([[c[1], u[0], L.grow(L.wound(c[3]), -u[1])]]); } });
  Object.keys(T).forEach(function (id) { var b = (T[id][6] || {}).back, t = D[id]; if (b) D[id] = [[0, b[0], t[0][2]], [b[0], t[0][1], L.grow(L.wound(t[0][2]), -b[1])]].concat(t.slice(1)); });
  Object.keys(T).forEach(function (id) {
    var q = T[id], o = q[6] || {}, st = 'mt_' + id, plain = st + 'P', t = D[id], b = box(t[0][2]), m = Object.assign({}, KIN[q[0]], { wall: q[1] }, q[2] ? { sp: q[2] } : {}, { mu: q[3] }, q[4] ? { gl: q[4] } : {}, q[5]), gh = o.gh || 6, g = o.g || 'mf_' + id, low = t[0][1] < gh + 3.2; if (low && t[0][1] > 4) gh = t[0][1] - 0.7;
    S(st, m); S(plain, { kind: 0 }, st); if (o.lo) { S(st + 'L', o.lo[1], st); S(st + 'M', { kind: 0 }, st + 'L'); } if (o.hi) S(st + 'H', o.hi[1], st); if (o.gw) S(st + 'G', { kind: 0, wall: o.gw, tex: 'stone', jw: 0, jh: 0, rough: 0.4, metal: 0 });   // lo: [up to, other skin], hi: [from, other skin], gw: the street floor's own stone
    if (o.pw) S(st + 'W', { kind: 0, wall: o.pw, tex: 'stucco', jw: 0, jh: 0 }, st); if (o.hip) S(st + 'R', { kind: 0, wall: o.hip[2], tex: 'stucco', jw: 0, jh: 0 }, st); if (o.fins) S(st + 'F', { kind: 0, wall: o.fins[1], tex: 'stucco', jw: 0, jh: 0 }, st); if (o.bands) S(st + 'B', { kind: 0, wall: o.bands[3], tex: 'stucco', jw: 0, jh: 0 }, st);   // pw: the parapets' colour; bands: [first at, every, height, colour]; fins: [how far apart, colour]; hip: [height, how far it slopes in, colour]; balc: [first at, floor height, 'corners' | 'columns', width, depth]
    (o.orn || []).forEach(function (e, n) { var c = e['cmb'.indexOf(e[0]) >= 0 ? 4 : 'po'.indexOf(e[0]) >= 0 ? 6 : 4]; if (c && c[0] === '#') S(st + 'O' + n, { kind: 0, wall: c, tex: 'stone', jw: 0, jh: 0, rough: 0.7, metal: 0 }); });
    var skin = function (a) { return o.lo && a < o.lo[0] ? st + 'L' : o.hi && a >= o.hi[0] ? st + 'H' : st; };
    // the ground floor in the tower's own stone and metal: wide panes between piers, or one sheet of glass from corner to corner for the glass towers
    if (!o.g) S('mf_' + id, Object.assign({ kind: 1, fh: 5.4, sill: 0.3, h: 4.75, dep: 0.3, px: 1, py: 1, fr: 0.05, mw: 0.09, bl: 0, e: 0.5, lit: 2.6, f0: 0.07, wall: o.gw || q[1], mu: q[3], tex: o.gw ? 'stone' : m.tex, rough: m.rough || 0.6, metal: m.metal || 0, grit: 0.5, gl: '#ffffff' }, q[0] === 'g' ? { bay: 3, w: 2.9, n: 2, dep: 0.1, e: 0 } : q[0] === 'b' ? { bay: 6, w: 5.3, n: 3 } : q[0] === 'v' ? { bay: 4.5, w: 3.9, n: 3 } : { bay: 4.4, w: 3.4, n: 2, dep: 0.4 })); var c = CUT[id], big = t[t.length - 1][1] > 185;
    L.add(id, {
      x: c[0], z: c[1], near: 170, local: big ? undefined : true, high: big ? 60 : 0, cut: [[c[0], c[1], 2]].concat(o.cut || []),
      shell: function (k) {
        E.stack(k, t, function (a) { return a < 1 ? low ? plain : [skin(0), Object.assign({ b: gh }, o.flush ? { t: 0.02 } : {})] : o.flush ? [skin(a), { t: 0.02 }] : skin(a); }, { par: function (b) { return (o.split || []).indexOf(b) >= 0 ? null : o.pw ? st + 'W' : o.lo && b < o.lo[0] + 9 ? st + 'M' : plain; }, ph: o.ph || 1.2 }); var P = L.wound(t[0][2]); if (o.balc) balconies(k, t, o.balc, plain); if (o.bands) for (var y = o.bands[0]; y < t[t.length - 1][1] - 3; y += o.bands[1]) t.forEach(function (q) { if (y > q[0] && y < q[1] - 1 && area(q[2]) > 80) k.cornice(L.wound(q[2]), y, [[0.06, 0], [0.06, o.bands[2]]], st + 'B'); }); k.prism(L.grow(P, 0.07), 0, gh, g, { fl: Math.max(1, Math.round(gh / 5)) }); k.cornice(P, gh - 0.1, [[0, 0], [0.3, 0.1], [0.3, 0.6], [0, 0.7]], o.gw ? st + 'G' : plain);
        if (o.hip) slope(k, t[t.length - 1], o.hip, st + 'R');
        if (o.fins) fins(k, t, o.fins, st + 'F'); if (o.orn) orn(k, id, t, o.orn, false);
        (o.arc || []).forEach(function (f) { arcs(k, P, f); }); k.at(); if (o.top) TOPS[o.top](k, t, st, plain); k.at(); E.solid(k, t, 185);
      },
      detail: function (k) {
        (PAVE[id] || []).forEach(function (r) { k.box((r[0] + r[2]) / 2, (r[1] + r[3]) / 2, r[2] - r[0], r[3] - r[1], 0.02, 0.16, 'pave', { plain: true }); });
        if (o.orn) orn(k, id, t, o.orn, true);
        if (o.bare) return;   // its street floor is drawn elsewhere
        if (SHOP[id]) { E.shopDraw(k, id, o.gw ? st + 'G' : o.lo ? st + 'M' : plain, q[0] !== 'k'); return; } var f = front(b); if (!f) return; f = front(side(t[0][2], f[0])) || f; E.front(k, f[0], f[1], f[2]); var old = q[0] === 'k', w = Math.min(7, f[3] * 0.3); if (o.arc) { E.canopy(k, 0, id === 'beverly' ? 5 : Math.min(17, w * 2.2), 3.4, 3.7, id === 'beverly' ? 'clothR' : 'brass', { t: 0.4 }); [-1, 1].forEach(function (s) { E.flag(k, s * 9.5, 10, 0.9, 5, s < 0 ? 'us' : ['clothB', 'clothW', 'clothB']); }); return; } E.doors(k, 0, w, 3.3, old ? 'door' : 'glassDoor', 0.16); E.canopy(k, 0, w + 1.4, old ? 3 : 2.2, 4.3, old ? 'brass' : 'chrome', { t: 0.4 }); if (old) [-1, 1].forEach(function (s) { E.flag(k, s * (w / 2 + 2.4), Math.min(9, gh - 1), 0.4, 5, s < 0 ? 'us' : ['clothB', 'clothW', 'clothB']); }); else [-1, 1].forEach(function (s) { E.planter(k, s * (w / 2 + 2.2), 1.6, 2, 1.1, 0.7, plain); });
      }
    });
  });
  // The same on buildings made in the other mideast files, whose ground floors had none: id: [rows, colour, piers]. Put on after their own detail.
  var MORE = {
    olympic: [[['w',598.2,-510.2,34.3,21.0,4.7],['s',625.1,-493.1,53.5,-1,0,[-3.4,3.4]]], 'tan', 'seaP'],
    fifth725: [[['w',598.4,-907.9,35.4,-1,0,[-7.2,7.2]]], 'tan', 'brass'],
    madisonRoosevelt: [[['w',750.4,-46.5,62,31.0,6.2]], 'cream', 'limeP'],
    east42_60: [[['w',750.8,290.3,14.9,13.4,3.0]], 'cream', 'brLP'],
    park345: [[['e',1034.8,-523.4,59.6,37.6,6.3]], 'white', 'limeP'],
    socony: [[['e',1189.8,282.8,59.5,56.4,6.3]], 'dark', 'chrome']
  };
  Object.keys(MORE).forEach(function (id) {
    var lm = L.list.filter(function (o) { return o.id === id; })[0], q = MORE[id], key = id + '+'; if (!lm) return; E.shopRow(key, q[0], q[1]); var add = function (k) { k.at(); E.shopDraw(k, key, q[2]); };
    lm.detail = lm.detail instanceof Array ? lm.detail.concat([add]) : lm.detail ? [lm.detail, add] : add;
  });
  // The hotel beside the station (42nd and Lexington): a restaurant all of glass hangs over the 42nd Street sidewalk (laser scan: x 973.5 to 1021, 4.6 m out, its glass roof falling from 11 to 9 m), with the hotel's doors under it
  S('hangG', { kind: 1, bay: 2.4, fh: 3.9, w: 2.28, h: 3.7, sill: 0.1, n: 1, mw: 0.06, dep: 0.05, px: 1, py: 2, fr: 0.05, tex: 'stucco', wall: '#4b5159', mu: '#5b626b', bl: 0, e: 0, lit: 3.2, f0: 0.12, grit: 0.15, rough: 0.35 });
  (function () {
    var lm = L.list.filter(function (o) { return o.id === 'e42_109'; })[0], sh = lm.shell, W = 23.7, O = 4.6, y0 = 5.1, y1 = 9, y2 = 11;
    lm.shell = function (k) {
      sh(k); k.at(); E.front(k, 's', 997.2, 221.9);
      k.quad([-W, y0, O], [W, y0, O], [W, y1, O], [-W, y1, O], 'hangG'); k.quad([-W, y1, O], [W, y1, O], [W, y2, 0.05], [-W, y2, 0.05], 'hangG');
      [-1, 1].forEach(function (q) { var e = [[q * W, y0, 0.05], [q * W, y0, O], [q * W, y1, O], [q * W, y1, 0.05]]; if (q > 0) e.reverse(); k.quad(e[0], e[1], e[2], e[3], 'hangG'); var t = [[q * W, y1, 0.05], [q * W, y1, O], [q * W, y2, 0.05]]; if (q > 0) t.reverse(); k.poly(t, 'chrome', { n: [q, 0, 0] }); });
      k.box(0, O / 2, W * 2 + 0.3, O + 0.2, y0 - 0.55, y0, 'chrome', { plain: true, under: true }); k.box(0, O + 0.03, W * 2 + 0.1, 0.14, y1 - 0.12, y1 + 0.1, 'chrome', { plain: true, under: true }); k.at();
      k.solid(997.2, 224.2, W, O / 2, y0 - 0.55, y1);
    };
    lm.detail = [].concat(lm.detail, function (k) {
      k.at(); E.front(k, 's', 997.2, 221.9); [-13, 0, 13].forEach(function (x, i) { E.doors(k, x, i === 1 ? 7 : 3.4, 3.1, 'glassDoor', 0.18); k.box(x, 0.16, i === 1 ? 7.6 : 4, 0.3, 3.1, 3.45, 'brass', { plain: true, under: true }); });
      for (var x = -W + 2.4; x < W - 1; x += 2.4) { k.tube([[x, y1 + 0.05, O + 0.03], [x, y2 + 0.05, 0.08]], 0.05, 5, 'chrome'); k.box(x, O + 0.05, 0.1, 0.1, y0, y1, 'chrome', { plain: true }); }
      k.at();
    });
  })();
  // and the two street fronts of crown730 on the other side of Fifth (midwest3.js, which is read before the Villages')
  RP.Villages.GRAND = (RP.Villages.GRAND || []).concat(E.ROWS, [{ a: [567.83, -920.9], b: [567.83, -951.1], H: 9, n: 5, d: 0, c: 'black', g: 7.2, e: 1.1 }, { a: [567.7, -951.33], b: [518.4, -951.33], H: 9, n: 8, d: 0, c: 'black', g: 7.2, e: 1.45 }]);   // (all of Midtown East's: this file is the first of ours after the Villages')
})();
