/*
 * Full Paddock: what a race day puts round a circuit: banks full of people, catch fences, flags, tents, marshals, parked cars,
 * hedges, woods, the far treeline and the landmarks. Load after ../modelkit.js, cars.js and tracks.js and before world.js.
 *
 * LAYOUT holds one table for each circuit that has been laid out; a circuit without a table is left as it was.
 * A line is [what, side as the driver sees it ('L', 'R', or 'X' across), from, to, metres behind the barrier, options];
 * from and to are metres round the lap from the line. WORDS has one function for each kind of thing.
 *
 * world.js calls:
 *   FP.Trackside.plan(w)    before anything stands up: keeps the ground for the table, so houses and trees step round it
 *   FP.Trackside.paint(g, w)  adds hedges, grass, people and the big screen to the sheet the trees are painted on
 *   FP.Trackside.build(w, kit)   once, while the circuit is being made
 *   FP.Trackside.update(w, dt, cam)   every frame, only for things that move
 * Pictures go in each stretch's `tree` heap (the leafy sheet, so they cost no extra draw call), plain shapes in `solid`,
 * ground marks and patches under things in `shade`, the catch fence in `net`. All flag cloth is one mesh that sways.
 */
(function () {
  'use strict';
  const T = window.THREE, MK = window.MK, FP = window.FP, { clamp, lerp, smooth, rgb, mix } = MK, PI = Math.PI, TAU = PI * 2;

  const LAYOUT = {
    larkfield: {
      lines: [
        ['bank','L',42,214,1,{crowd:.8,net:1}], ['flags','L',40,212,.6], ['boards','L',36,214,0], ['wood','L',50,200,20,{deep:10,n:14}],
        ['bridge','X',120], ['awnings','R',62,150,5,{rows:2}], ['lorries','R',64,150,24], ['marquee','R',164,186,8], ['vans','R',190,228,7,{n:3}],
        ['marshal','L',222,null,1], ['bank','L',236,328,1,{crowd:.9,net:1}], ['screen','L',262,null,19], ['row','L',226,330,25,{tree:'poplar',every:7}],
        ['tower','L',334,null,2], ['tractor','L',343,null,3], ['wood','L',350,434,3,{deep:26,n:42}], ['wood','R',305,425,7,{deep:14,n:20}],
        ['bank','R',436,478,1,{crowd:.5}], ['wood','R',430,482,20,{deep:14,n:14}], ['cars','R',486,592,2,{rows:3,rise:3.4}], ['wood','R',484,600,41,{deep:14,n:26}],
        ['wood','L',470,600,7,{deep:16,n:28}], ['poles','L',600,640,1.2], ['marshal','L',612,null,1], ['wood','L',640,824,3,{deep:30,n:85}],
        ['wood','R',640,820,7,{deep:14,n:34}], ['hedge','L',830,904,1.5,{h:2.2}], ['row','L',834,900,4,{tree:'ash',every:9}], ['hedge','R',822,914,1.5,{h:1.9}],
        ['poles','R',830,910,3.5], ['marshal','L',908,null,1], ['bank','L',914,1040,1,{crowd:.6,net:1}], ['wood','L',914,1044,20,{deep:16,n:32}], ['wood','R',920,985,7,{deep:14,n:16}],
        ['hedge','R',990,1054,1.5,{h:1.9}], ['bank','R',1060,1178,1,{crowd:.75,net:1}], ['wood','R',1060,1186,20,{deep:14,n:28}], ['wood','L',1052,1195,7,{deep:14,n:28}],
        ['tower','R',1186,null,2], ['tractor','R',1200,null,3], ['hedge','R',1208,1236,1.5,{h:1.9}], ['marshal','L',1225,null,1],
        ['cars','L',1236,1378,2,{rows:3,rise:3.4}], ['wood','L',1236,1380,41,{deep:14,n:32}], ['wood','R',1240,1310,7,{deep:14,n:16}], ['hedge','R',1314,1380,1.5,{h:2}], ['poles','R',1316,1376,3.5],
        ['marshal','L',1386,null,1], ['bank','L',1392,1458,1,{crowd:.6,net:1}], ['wood','L',1390,1462,20,{deep:14,n:18}], ['wood','R',1388,1448,7,{deep:12,n:14}],
        ['hedge','L',1464,1575,1.5,{h:2.2}], ['row','L',1470,1570,4,{tree:'oak',every:14}], ['row','R',1462,1560,6,{tree:'poplar',every:8,shade:1}], ['poles','R',1455,1570,1.2],
        ['wood','L',1582,1712,3,{deep:22,n:50}], ['hedge','R',1614,1722,1.5,{h:1.9}], ['poles','R',1620,1720,3.5], ['marshal','L',1722,null,1],
        ['bank','L',1740,1900,1,{crowd:.6,net:1}], ['wood','L',1740,1900,20,{deep:12,n:26}], ['flags','L',1830,1905,.6], ['poles','R',1810,1890,1.2], ['lorries','R',1808,1860,6]
      ],
      // the church and its cottages, a windmill and a farm, each at the end of a straight; four balloons [x, height, z, colour, colour]
      church: [-372, 137, 0.98, 0.19], windmill: [-45, -43], farm: [-192, -265, 0, 1],
      balloons: [[430, 75, -290, '#b8322a', '#efe4c6'], [800, 120, -100, '#2b55a0', '#eeeee8'], [-560, 95, 40, '#d99a26', '#7a2f5c'], [-300, 70, -480, '#3f8a4c', '#efe4c6']],
      // [how far round the lap, landmark]: the woods open here, so it is seen from the road
      views: [[0.46, 'church'], [0.675, 'church'], [0.5, 'windmill'], [0.825, 'farm']]
    },
    aldermoor: {
      scattered: 0.45,
      lines: [
        ['boards','L',70,480,0], ['flags','L',72,282,.6], ['wood','R',320,480,10,{deep:26,n:20}], ['wood','R',4070,4260,10,{deep:26,n:20}], ['lorries','R',62,200,8], ['marquee','R',215,300,8,{n:3}], ['poles','R',310,470,1.2], ['row','L',90,480,8,{tree:'ash',every:13}],
        ['marshal','L',488,null,1], ['bank','L',500,604,1,{crowd:0.78,net:1}], ['screen','L',560,null,19], ['tower','L',612,null,2], ['poles','R',610,680,1.2], ['marshal','L',674,null,1],
        ['bank','L',690,830,1,{crowd:0.63,net:1}], ['wood','L',572,840,20,{deep:14,n:30}], ['wood','R',826,1120,3,{deep:26,n:35}], ['tractor','R',1130,null,3], ['wood','L',1120,1280,3,{deep:26,n:28}],
        ['tower','L',1290,null,2], ['wood','L',1310,1560,3,{deep:32,n:48}], ['marshal','L',1572,null,1], ['bank','L',1585,1720,1,{crowd:0.53,net:1}], ['wood','L',1580,1724,20,{deep:14,n:10}],
        ['poles','R',1720,1840,1.2], ['row','L',1728,1830,5,{tree:'ash',every:15}], ['bank','R',1840,1980,1,{crowd:0.45,net:1}], ['wood','R',1836,1990,20,{deep:14,n:18}], ['tower','R',1990,null,2],
        ['bank','L',2032,2104,1,{crowd:0.63,net:1}], ['screen','L',2070,null,19], ['row','L',2112,2218,4,{tree:'birch',every:9}], ['wood','L',2286,2400,3,{deep:20,n:20}],
        ['cars','R',2404,2564,2,{rows:3,rise:3.4}], ['wood','R',2404,2566,41,{deep:12,n:20}], ['wood','R',2590,2825,3,{deep:30,n:44}], ['marshal','L',2838,null,1], ['bank','L',2850,2968,1,{crowd:0.43,net:1}], ['wood','L',2846,2972,20,{deep:14,n:16}],
        ['hedge','R',2968,3064,1.5,{h:2}], ['poles','R',2975,3060,3.5], ['marshal','L',3060,null,1], ['bank','L',3074,3180,1,{crowd:0.68,net:1}], ['wood','L',3070,3184,20,{deep:14,n:20}],
        ['row','L',3190,3350,5,{tree:'ash',every:14}], ['poles','R',3180,3350,1.2], ['wood','L',3362,3580,3,{deep:24,n:52}], ['wood','R',3590,3735,3,{deep:26,n:42}], ['poles','L',3730,3790,1.2],
        ['marshal','L',3786,null,1], ['bank','L',3796,3912,1,{crowd:0.43,net:1}], ['wood','L',3792,3914,20,{deep:14,n:20}], ['tower','L',3920,null,2], ['wood','L',3932,4024,3,{deep:22,n:24}],
        ['hedge','L',4034,4240,1.5,{h:2}], ['row','L',4040,4230,4,{tree:'ash',every:13}], ['poles','R',4040,4250,1.2]
      ],
      // [x, height, z, size, which way it points]
      airship: [640, 110, -330, 2, 1.2], crests: 1,
      castle: [-100, 135, 0.1, 1], church: [-638, 535, 0.79, -0.61], engine: [762, 282, -0.73, -0.69], farm: [-498, -592, -0.48, 0.88],
      views: [[0.53, 'castle'], [0.4, 'castle'], [0.67, 'church'], [0.232, 'engine'], [0.9, 'farm']]
    },
    tern: {
      lines: [
        ['dunes','R',1560,1690,3,{deep:9}], ['row','R',1700,1850,5,{tree:'pine',every:24}], ['dunes','R',2760,2900,3,{deep:9}], ['flags','L',446,510,.6], ['flags','L',3232,3256,.6], ['flags','R',2760,2900,.6], ['dunes','L',60,290,2,{deep:10}], ['rocks','L',310,470,1,{deep:4,n:26}], ['bridge','X',330], ['flags','R',75,240,.6], ['homes','R',90,250,6], ['poles','R',250,440,1.2],
        ['marshal','L',496,null,1], ['bank','L',512,588,1,{crowd:.6,net:1}], ['tower','L',594,null,2], ['dunes','L',604,718,2,{deep:16}], ['row','L',606,700,20,{tree:'pine',every:7}],
        ['bank','R',735,850,1,{crowd:.6,net:1}], ['gorse','R',860,1100,2,{deep:12,n:30}], ['dunes','R',858,1105,2,{deep:16}], ['row','R',880,1000,20,{tree:'pine',every:8}], ['marshal','L',1112,null,1],
        ['dunes','L',1125,1395,2,{deep:16}], ['row','L',1140,1200,20,{tree:'pine',every:7}], ['row','R',1400,1540,6,{tree:'pine',every:7}], ['homes','L',1410,1530,6], ['dunes','L',1545,1700,2,{deep:16}], ['row','L',1590,1670,20,{tree:'pine',every:7}],
        ['poles','L',1705,1808,1.2], ['tower','L',1876,null,2], ['dunes','L',1886,1980,2,{deep:16}], ['row','L',1868,1930,20,{tree:'pine',every:7}], ['bank','R',1984,2056,1,{crowd:.5,net:1}], ['dunes','R',2060,2140,2,{deep:14}],
        ['cars','R',2146,2256,2,{rows:2,rise:2.6}], ['dunes','R',2262,2330,2,{deep:14}], ['bank','L',2340,2412,1,{crowd:.6,net:1}], ['row','L',2425,2530,3,{tree:'pine',every:7}], ['marshal','L',2534,null,1],
        ['bank','L',2542,2636,1,{crowd:.5,net:1}], ['gorse','L',2640,2990,2,{deep:12,n:40}], ['dunes','L',2650,2985,2,{deep:16}], ['poles','R',2650,2980,1.2], ['dunes','L',3000,3112,2,{deep:16}], ['row','L',3010,3090,20,{tree:'pine',every:8}],
        ['flags','R',3122,3222,.6]
      ],
      trees: { main: ['pine'], edge: 'pine', light: 'pine' }, bush: ['#6f7a3a', '#7a8440'], flowers: '#e8c22c', far: ['#56653e', '#43523a', '#66704a'], pointed: 1, scattered: 0.45, turbines: [[-200, 640], [-90, 700], [-330, 600]]
    },
    momiji: {
      lines: [
        ['bridge','X',210], ['flags','L',60,300,.6], ['wood','R',90,300,6,{deep:24,n:70}], ['wood','L',70,310,20,{deep:20,n:60}], ['bank','L',318,376,1,{crowd:.6,net:1}], ['wood','L',314,380,20,{deep:16,n:22}],
        ['wood','L',385,560,3,{deep:26,n:80}], ['wood','R',440,560,7,{deep:16,n:34}], ['wood','R',575,680,3,{deep:22,n:46}], ['wood','L',690,790,3,{deep:22,n:44}], ['wood','R',812,940,3,{deep:22,n:52}],
        ['marshal','L',948,null,1], ['bank','L',956,1026,1,{crowd:.5,net:1}], ['wood','L',954,1030,20,{deep:16,n:26}], ['bamboo','L',1035,1118,2,{deep:12}], ['wood','L',1124,1186,3,{deep:20,n:28}], ['tower','L',1190,null,2],
        ['wood','R',1190,1250,3,{deep:20,n:26}], ['wood','R',1298,1486,3,{deep:22,n:70}], ['wood','L',1490,1636,3,{deep:26,n:62}], ['lanterns','L',1640,1736,1.2,{every:8}], ['wood','R',1630,1735,3,{deep:18,n:40}],
        ['wood','L',1778,1850,3,{deep:22,n:34}], ['wood','L',1856,2010,3,{deep:26,n:64}], ['wood','R',2015,2172,3,{deep:22,n:56}], ['wood','L',2174,2232,3,{deep:20,n:24}], ['wood','R',2235,2314,3,{deep:22,n:34}],
        ['wood','L',2316,2540,3,{deep:26,n:86}], ['bank','L',2560,2650,1,{crowd:.6,net:1}], ['wood','L',2556,2654,20,{deep:16,n:30}], ['wood','R',2656,2780,3,{deep:20,n:44}]
      ],
      trees: { main: ['maple'], edge: 'maple', light: 'maple', back: 'cedar' }, bush: ['#99462a', '#b06c33', '#83372a', '#b08a3c'], far: ['#8a4a2c', '#3a3f2c', '#a26a30'], pagoda: [285, -299], sight2: 200
    },
    corvo: {
      lines: [
        ['stakes','L',0,3554,.6,{every:20}], ['stakes','R',10,3544,.6,{every:20}], ['cliff','L',230,340,2], ['cliff','R',672,760,2], ['cliff','L',1000,1090,2],
        ['crowd','L',525,556,1], ['crowd','R',620,650,1], ['crowd','L',775,806,1], ['crowd','R',886,926,1], ['crowd','L',2308,2338,1], ['crowd','R',2432,2460,1], ['crowd','L',2560,2588,1],
        ['wood','L',20,140,2,{deep:22,n:40}], ['wood','L',156,226,3,{deep:20,n:24}], ['wood','R',346,400,3,{deep:20,n:16}], ['wood','L',510,566,5,{deep:18,n:18}], ['wood','R',606,662,5,{deep:18,n:18}],
        ['wood','L',764,820,5,{deep:18,n:16}], ['wood','R',878,934,5,{deep:18,n:16}], ['wood','L',1100,1320,2,{deep:26,n:75}], ['wood','R',1396,1500,2,{deep:20,n:34}], ['wood','L',1520,1600,2,{deep:20,n:24}],
        ['wood','L',1694,1840,2,{deep:22,n:46}], ['wood','R',1846,1912,3,{deep:20,n:20}], ['wood','L',2002,2070,3,{deep:20,n:20}], ['wood','R',2152,2212,3,{deep:20,n:18}], ['wood','L',2300,2346,5,{deep:18,n:14}],
        ['wood','R',2422,2470,5,{deep:18,n:14}], ['wood','L',2550,2596,5,{deep:18,n:14}], ['wood','L',2716,2840,3,{deep:22,n:36}], ['wood','R',2846,2926,3,{deep:22,n:24}], ['wood','L',2960,3240,2,{deep:26,n:80}], ['wood','L',3292,3500,2,{deep:22,n:56}],
        ['marshal','L',148,null,1], ['marshal','L',1092,null,1], ['marshal','L',2000,null,1], ['marshal','L',2712,null,1]
      ],
      trees: { main: ['pine'], edge: 'pine', light: 'larch' }, chapel: [480, 395], sight: 1450, bush: ['#3a5a36', '#44603a'], far: ['#2f4a34', '#263c2c', '#5a6a3a'], pointed: 1
    },
    copperhead: {
      lines: [
        ['flags','L',100,1920,6.2], ['flags','L',780,1110,1.5], ['flags','L',1790,2050,1.5], ['boards','L',0,2050,0], ['poles','L',140,1900,6.2], ['marshal','L',320,null,6.5], ['marshal','L',950,null,1.5], ['marshal','L',1500,null,6.5], ['screen','L',760,null,9], ['tractor','L',1240,null,3], ['homes','L',110,440,6.5,{rows:2}], ['cars','L',450,790,6.5,{rows:3,rise:2.6}], ['homes','L',800,1270,6.5,{rows:2}], ['cars','L',1290,1580,6.5,{rows:2,rise:2.6}],
        ['homes','L',1590,1900,6.5,{rows:2}], ['tower','L',90,null,4], ['tower','L',1010,null,30], ['masts','R',0,2050,14,{every:120}], ['flags','R',500,1560,1.2], ['boards','R',500,1560,0], ['flags','L',1910,2040,.6]
      ],
      trees: { main: ['cottonwood'], edge: 'hawthorn', light: 'cottonwood' }, water: [-325, -236], lowTrees: 0.04, bush: ['#8a8452', '#7a7a48', '#968a58'], flat: 1
    },
    selvo: {
      lines: [
        ['yachts','L',95,240,20], ['yachts','L',1735,1840,20], ['lamps','L',90,268,.6], ['lamps','R',60,268,.6], ['crowd','L',100,262,1.2], ['crowd','L',276,316,1.2], ['lamps','L',322,372,.6], ['crowd','R',376,520,1.2],
        ['crowd','L',530,644,1.2], ['lamps','L',440,640,.6], ['crowd','L',652,704,1.2], ['lamps','R',722,800,.6], ['crowd','L',808,890,1.2], ['crowd','R',894,922,1.2], ['crowd','R',956,988,1.2], ['lamps','R',995,1034,.6],
        ['crowd','L',1040,1130,1.2], ['crowd','L',1140,1190,1.2], ['lamps','L',1200,1280,.6], ['crowd','L',1288,1320,1.2], ['crowd','R',1334,1470,1.2], ['lamps','R',1375,1470,.6], ['crowd','L',1478,1521,1.2], ['lamps','L',1526,1600,.6], ['crowd','L',1614,1655,1.2],
        ['marshal','L',270,null,3.8], ['marshal','L',800,null,1], ['marshal','L',1470,null,1], ['tower','L',1606,null,1.5]
      ],
      trees: { main: ['cypress', 'umbrella', 'palm'], edge: 'umbrella', light: 'cypress' }, bush: ['#4f6a38', '#5d7440'], flowers: '#d9628a', far: ['#4f6440', '#34482e', '#63734a'], dome: [285, -122], lowTrees: 0.02
    },
    quay: {
      lines: [
        ['boards','L',80,560,0], ['boards','R',80,540,0], ['truss','X',170], ['truss','X',340], ['truss','X',500], ['truss','X',1110], ['truss','X',1330], ['truss','X',1820], ['truss','X',2020], ['truss','X',2210], ['truss','X',2410], ['truss','X',2900], ['truss','X',3280],
        ['crowd','L',90,300,1.2], ['crowd','L',575,640,1.2], ['shops','L',620,820,0], ['crowd','R',842,890,1.2], ['shops','L',905,960,0], ['crowd','R',968,1022,1.2], ['boards','R',1030,1200,0], ['crowd','L',1216,1266,1.2],
        ['boards','L',1275,1380,0], ['crowd','L',1390,1490,1.2], ['shops','L',1500,1580,0], ['crowd','L',1592,1656,1.2], ['crowd','R',1706,1750,1.2], ['boards','R',1760,1890,0], ['crowd','R',1902,1946,1.2], ['shops','R',1960,2070,0], ['crowd','L',2090,2132,1.2],
        ['boards','L',2140,2285,0], ['crowd','L',2294,2338,1.2], ['shops','R',2345,2465,0], ['crowd','L',2480,2530,1.2], ['crowd','R',2610,2656,1.2], ['shops','R',2660,2740,0], ['crowd','R',2750,2800,1.2], ['boards','L',2810,2985,0], ['shops','R',2810,2980,0],
        ['crowd','L',2994,3038,1.2], ['boards','L',3045,3120,0], ['crowd','L',3130,3184,1.2], ['marshal','L',566,null,1], ['marshal','L',1210,null,1], ['marshal','L',2468,null,1], ['tower','L',3110,null,1.5]
      ],
      trees: { main: ['palm'], edge: 'palm', light: 'palm' }, bush: ['#2f4a34', '#38543a'], flat: 1, wheel: [455, -285], lowTrees: 0.02
    }
  };

  /* ---------- the sheet of leafy pictures and people, 2048 across. Cells are [x, y, w, h] in its pixels ---------- */
  const CELLS = { hedge: [0, 1024, 1024, 256], treeline: [1024, 1024, 1024, 256], grass: [1024, 1280, 1024, 128], flowers: [1024, 1408, 1024, 128], mechanics: [1280, 1696, 256, 160], own0: [1536, 1696, 256, 160], screen: [0, 1856, 341, 192], photographer: [1024, 1696, 128, 160], cameraman: [1152, 1696, 128, 160] };
  for (let i = 0; i < 6; i++) CELLS['tree' + i] = [i < 4 ? i * 512 : (i - 4) * 512, i < 4 ? 0 : 512, 512, 512];
  for (let i = 0; i < 4; i++) { CELLS['narrow' + i] = [1024 + i * 256, 512, 256, 512]; CELLS['bush' + i] = [i * 256, 1280, 256, 256]; CELLS['marshal' + i] = [512 + i * 128, 1696, 128, 160]; }
  for (let i = 0; i < 8; i++) CELLS['group' + i] = [i * 256, 1536, 256, 160];
  for (let i = 0; i < 2; i++) CELLS['chairs' + i] = [i * 256, 1696, 256, 160];

  const SKIN = ['#f1c9a5', '#d9a07a', '#b07a55', '#8a5a3c', '#5e3d2a', '#e8b48e'], HAIR = ['#2a1f18', '#4a3322', '#7a5a34', '#c2a066', '#8d8d8d', '#17120e'];
  const PLAIN = ['#26344f', '#6b7078', '#4a6282', '#59613c', '#e9e7df', '#6e2633', '#33363b', '#8c8574'], BRIGHT = ['#c9342c', '#2f6fc4', '#e8b52c', '#2f8f5c'], LEGS = ['#2b3a55', '#2a2c31', '#4b4d52', '#7d7257', '#38405a'];
  const pick = (r, a) => a[r() * a.length | 0];
  // one person, feet at (x, y), `h` pixels tall (1.75 m). o: { top, legs, pose: 0 arms down, 1 phone up, 2 pointing, 3 folded, 4 holding a child, sit, cap }
  function person(g, r, x, y, h, o) {
    o = o || {}; const top = o.top || (r() < 0.125 ? pick(r, BRIGHT) : pick(r, PLAIN)), legs = o.legs || pick(r, LEGS), skin = pick(r, SKIN), hair = pick(r, HAIR), pose = o.pose != null ? o.pose : r() * 4 | 0, sit = o.sit, u = h / 100;
    const line = (x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w * u; g.lineCap = 'round'; g.beginPath(); g.moveTo(x + x0 * u, y - y0 * u); g.lineTo(x + x1 * u, y - y1 * u); g.stroke(); };
    const dot = (cx, cy, rx, ry, c, a0, a1) => { g.fillStyle = c; g.beginPath(); g.ellipse(x + cx * u, y - cy * u, rx * u, ry * u, 0, a0 == null ? 0 : a0, a1 == null ? TAU : a1); g.fill(); };
    const hip = sit ? 30 : 47, sh = hip + 33;
    if (sit) { line(-6, hip, -11, 26, 10, legs); line(6, hip, 11, 26, 10, legs); line(-11, 26, -11, 3, 8, legs); line(11, 26, 11, 3, 8, legs); }
    else { const s = 4 + r() * 6; line(-5, hip, -s, 3, 9.5, legs); line(5, hip, s, 3, 9.5, legs); line(-s, 1.5, -s - 3, 1.5, 4, '#1d1b1a'); line(s, 1.5, s + 3, 1.5, 4, '#1d1b1a'); }
    g.fillStyle = top; g.beginPath(); g.moveTo(x - 11.5 * u, y - (sh - 2) * u); g.quadraticCurveTo(x, y - (sh + 6) * u, x + 11.5 * u, y - (sh - 2) * u); g.lineTo(x + 8.5 * u, y - (hip - 3) * u); g.lineTo(x - 8.5 * u, y - (hip - 3) * u); g.closePath(); g.fill();
    // the side away from the sun
    g.fillStyle = 'rgba(0,0,10,.26)'; g.beginPath(); g.moveTo(x - 11.5 * u, y - (sh - 2) * u); g.lineTo(x - 2 * u, y - (sh + 1) * u); g.lineTo(x - 3 * u, y - (hip - 3) * u); g.lineTo(x - 8.5 * u, y - (hip - 3) * u); g.closePath(); g.fill();
    const arm = (s, x1, y1, x2, y2) => { line(s * 10.5, sh - 3, s * x1, y1, 6, top); line(s * x1, y1, s * x2, y2, 4.6, top); dot(s * x2, y2, 2.4, 2.4, skin); };
    if (pose === 1) { arm(1, 14, sh - 14, 4, sh + 9); arm(-1, 13, sh - 20, 13, hip - 2); g.fillStyle = '#15171b'; g.fillRect(x + 1 * u, y - (sh + 14) * u, 6 * u, 8 * u); }
    else if (pose === 2) { arm(1, 20, sh - 1, 29, sh + 8); arm(-1, 13, sh - 20, 13, hip - 2); }
    else if (pose === 3) { arm(1, 13, sh - 15, -6, sh - 12); arm(-1, 13, sh - 15, -6, sh - 17); }
    else { arm(1, 14, sh - 18, 14, hip - 3); arm(-1, 14, sh - 18, 13, hip - 3); }
    dot(0, sh + 12, 6.4, 7.6, skin); dot(-2.4, sh + 12, 3.6, 7, 'rgba(0,0,10,.18)');
    if (o.cap || r() < 0.3) { dot(0, sh + 15, 7, 5.6, o.cap || pick(r, BRIGHT.concat(PLAIN)), PI, TAU); line(0, sh + 15.5, 9, sh + 15, 2, o.cap || '#33363b'); }
    else { dot(0, sh + 14.5, 7.2, 7, hair, PI * 0.95, TAU * 1.02); if (r() < 0.4) { line(-5.5, sh + 15, -6.5, sh + 3, 4, hair); line(5.5, sh + 15, 6.5, sh + 3, 4, hair); } }
    if (pose === 4) { dot(7, sh - 2, 5.5, 8, pick(r, BRIGHT)); dot(8, sh + 10, 4.4, 4.8, skin); dot(8, sh + 12, 4.6, 4, hair, PI, TAU); line(9, sh - 8, 12, sh - 20, 4, legs); }
  }
  function chair(g, x, y, u, c) { g.strokeStyle = '#3a3d42'; g.lineWidth = 2.2 * u; g.beginPath(); g.moveTo(x - 12 * u, y); g.lineTo(x + 10 * u, y - 27 * u); g.moveTo(x + 12 * u, y); g.lineTo(x - 10 * u, y - 27 * u); g.stroke(); g.fillStyle = c; g.fillRect(x - 13 * u, y - 30 * u, 26 * u, 6 * u); g.fillRect(x - 13 * u, y - 55 * u, 26 * u, 20 * u); }

  // a grandstand's people: four rows of about 26, seated, on dark steps, a few seats empty
  function seats(g, x0, y0, W, H) {
    const r = MK.rand(2024), rh = H / 4;
    g.fillStyle = '#3b424b'; g.fillRect(x0, y0, W, H);
    for (let row = 0; row < 4; row++) {
      const y = y0 + row * rh, n = 26, q = W / n, u = rh / 70;
      g.save(); g.beginPath(); g.rect(x0, y, W, rh); g.clip();
      for (let i = 0; i < n; i++) {
        const x = x0 + (i + 0.5 + (r() - 0.5) * 0.2) * q;
        if (r() < 0.09) { g.fillStyle = '#2d5a8a'; g.fillRect(x - q * 0.36, y + rh * 0.5, q * 0.72, rh * 0.34); continue; }
        person(g, r, x, y + rh * 0.84 + 30 * u, 100 * u, { sit: 1, pose: r() < 0.14 ? 1 : r() < 0.2 ? 2 : r() < 0.5 ? 3 : 0 });
      }
      g.fillStyle = '#2a2f36'; g.fillRect(x0, y + rh * 0.84, W, rh * 0.16); g.fillStyle = '#aeb3b9'; g.fillRect(x0, y + rh * 0.84, W, rh * 0.045);
      g.restore();
    }
  }
  // hedges, long grass, people and the big screen; the trees above y = 1024 are painted by world.js
  function paint(g, w) {
    const r = MK.rand(4471), stamps = w.stamps, L = LAYOUT[w.t.def.id];
    const box = (c, fn) => { g.save(); g.beginPath(); g.rect(c[0] + 3, c[1] + 3, c[2] - 6, c[3] - 6); g.clip(); fn(c[0], c[1], c[2], c[3]); g.restore(); };
    // a strip that joins up at its ends: whatever hangs over one end comes back in at the other
    const wrap = (x, x0, W, m, fn) => { fn(x); if (x - x0 < m) fn(x + W); if (x0 + W - x < m) fn(x - W); };
    { const [x0, y0, W, H] = CELLS.hedge, S = stamps('#4f5f30'); g.save(); g.beginPath(); g.rect(x0, y0 + 3, W, H - 4); g.clip();
      const top = (x) => y0 + 34 + Math.sin(x / W * TAU * 3) * 12 + Math.sin(x / W * TAU * 11 + 1) * 8 + Math.sin(x / W * TAU * 27 + 3) * 6;
      g.fillStyle = '#2c361c'; g.beginPath(); g.moveTo(x0, y0 + H); for (let x = 0; x <= W; x += 16) g.lineTo(x0 + x, top(x0 + x) + 20); g.lineTo(x0 + W, y0 + H); g.fill();
      for (let i = 0; i < 1100; i++) { const x = x0 + r() * W, t = top(x), y = t + Math.pow(r(), 0.9) * (y0 + H - t), q = 24 + r() * 22, l = clamp(Math.floor((1 - (y - y0) / H) * 5 + r() * 2.4 - 0.6), 0, 5), s = S[l][r() * 3 | 0]; wrap(x, x0, W, q, (X) => g.drawImage(s, X - q / 2, y - q / 2, q, q)); }
      g.restore(); }
    { const [x0, y0, W, H] = CELLS.treeline, fog = w.L.low, hex = (c) => [1, 3, 5].map((i) => parseInt(c.substr(i, 2), 16)), far = (c) => { const a = hex(c), b = hex(fog); return 'rgb(' + a.map((v, i) => Math.round(lerp(v, b[i], 0.34))).join(',') + ')'; }, taper = (x) => smooth(0, 0.08, (x - x0) / W) * (1 - smooth(0.92, 1, (x - x0) / W)), cols = L.far || ['#4a5a34', '#3b492a', '#55653a']; g.save(); g.beginPath(); g.rect(x0 + 2, y0 + 3, W - 4, H - 3); g.clip();
      g.fillStyle = far(cols[1]); g.beginPath(); g.moveTo(x0, y0 + H); for (let x = 0; x <= W; x += 16) g.lineTo(x0 + x, y0 + H - 40 * taper(x0 + x)); g.lineTo(x0 + W, y0 + H); g.fill();
      for (const [n, k, lo, hi] of [[46, 0, 70, 150], [60, 1, 40, 110], [30, 2, 30, 70]]) for (let i = 0; i < n; i++) { const x = x0 + (i + r()) / n * W, e = taper(x), h = (lo + Math.pow(r(), 1.6) * (hi - lo)) * e, thin = r() < 0.14, q = (thin ? h * 0.14 : h * (0.3 + r() * 0.22)); if (h < 6) continue; g.fillStyle = far(cols[k]); g.beginPath(); if (L.pointed) { g.moveTo(x - h * 0.24, y0 + H); g.lineTo(x, y0 + H - h); g.lineTo(x + h * 0.24, y0 + H); } else { for (let m = 0; m < 7; m++) { const a = m / 7 * TAU, cx = x + Math.cos(a) * q * 0.5, cy = y0 + H - h * 0.55 + Math.sin(a) * h * 0.24; g.moveTo(cx + q * 0.6, cy); g.ellipse(cx, cy, q * 0.6, h * 0.22, 0, 0, TAU); } g.ellipse(x, y0 + H - h * 0.45, q * 0.75, h * 0.45, 0, 0, TAU); } g.fill(); }
      for (let i = 0; i < 1500; i++) { const x = x0 + r() * W; g.fillStyle = far(cols[r() < 0.5 ? 2 : 1]); g.fillRect(x, y0 + H - Math.pow(r(), 1.3) * 100 * taper(x), 4, 3); }
      g.globalCompositeOperation = 'source-atop'; const sky = g.createLinearGradient(0, y0 + H - 140, 0, y0 + H - 20); sky.addColorStop(0, 'rgba(255,250,220,.30)'); sky.addColorStop(1, 'rgba(10,20,30,.14)'); g.fillStyle = sky; g.fillRect(x0, y0, W, H); g.globalCompositeOperation = 'source-over';
      g.restore(); }
    for (const [name, n, len, cols, flower] of [['grass', 1700, 0.9, ['#6d7a3c', '#87904a', '#a49c5c', '#58672f'], 0], ['flowers', 900, 0.75, ['#66763a', '#7d8a48', '#4f6030'], 1]]) box(CELLS[name], (x0, y0, W, H) => { g.lineCap = 'round'; for (let i = 0; i < n; i++) { const x = x0 + r() * W, l = H * len * (0.25 + r() * 0.75), lean = (r() - 0.5) * 26, c = pick(r, cols); wrap(x, x0, W, 24, (X) => { g.strokeStyle = c; g.lineWidth = 2.5 + r() * 2.5; g.beginPath(); g.moveTo(X, y0 + H); g.quadraticCurveTo(X + lean * 0.2, y0 + H - l * 0.6, X + lean, y0 + H - l); g.stroke(); }); } if (flower) for (let i = 0; i < 150; i++) { const x = x0 + r() * W, y = y0 + H * (0.28 + r() * 0.5), c = r() < 0.6 ? '#e8e4d2' : r() < 0.5 ? '#d9bf45' : '#a85a6a'; wrap(x, x0, W, 8, (X) => { g.fillStyle = c; g.beginPath(); g.ellipse(X, y, 4.5, 3.5, 0, 0, TAU); g.fill(); }); } });
    // people: 80 pixels to the metre, so an adult is 140
    const PH = 138;
    for (let i = 0; i < 8; i++) box(CELLS['group' + i], (x0, y0, W, H) => { const n = 5 + (r() * 3 | 0), at = []; for (let k = 0; k < n; k++) at.push([x0 + 30 + (k + 0.5 + (r() - 0.5) * 0.7) * (W - 60) / n, r()]); at.sort((a, b) => a[1] - b[1]); for (const [x, d] of at) person(g, r, x, y0 + H - 8 + d * 5, PH * (r() < 0.1 ? 0.68 : 0.88 + d * 0.12), {}); });
    for (let i = 0; i < 2; i++) box(CELLS['chairs' + i], (x0, y0, W, H) => { for (let k = 0; k < 3; k++) { const x = x0 + 45 + k * 82 + (r() - 0.5) * 12, y = y0 + H - 4; if (r() < 0.22 && i) { person(g, r, x, y, PH, {}); continue; } chair(g, x, y, PH / 100, pick(r, ['#2f4a6b', '#7a2b2b', '#3f5c3a', '#444850'])); person(g, r, x, y, PH, { sit: 1, pose: r() < 0.3 ? 1 : r() < 0.5 ? 3 : 0 }); } });
    for (let i = 0; i < 4; i++) box(CELLS['marshal' + i], (x0, y0, W, H) => { const x = x0 + W / 2, y = y0 + H - 5; person(g, r, x, y, PH, { top: '#e06a1c', legs: '#d2621a', pose: [0, 3, 2, 1][i], cap: i % 2 ? '#e06a1c' : '#ecebe4' }); g.fillStyle = '#e9e9e2'; g.fillRect(x - 12, y - PH * 0.66, 24, 5); });
    box(CELLS.photographer, (x0, y0, W, H) => { const x = x0 + W / 2, y = y0 + H - 5; person(g, r, x, y, PH, { top: '#8c8574', pose: 1, cap: '#33363b' }); g.fillStyle = '#17181b'; g.fillRect(x - 6, y - PH * 0.93, 30, 18); g.fillRect(x + 22, y - PH * 0.91, 16, 12); });
    box(CELLS.cameraman, (x0, y0, W, H) => { const x = x0 + W / 2 - 10, y = y0 + H - 5; person(g, r, x, y, PH, { top: '#33363b', pose: 1, cap: '#2b55a0' }); g.fillStyle = '#23252a'; g.fillRect(x + 2, y - PH * 0.95, 44, 24); g.fillRect(x + 44, y - PH * 0.93, 16, 16); });
    box(CELLS.mechanics, (x0, y0, W, H) => { person(g, r, x0 + 75, y0 + H - 5, PH, { top: '#2b3a55', legs: '#2b3a55', pose: 0 }); person(g, r, x0 + 170, y0 + H - 5, PH * 0.95, { top: '#2b3a55', legs: '#2b3a55', sit: 1, pose: 3, cap: '#c9342c' }); g.fillStyle = '#1b1c1f'; g.beginPath(); g.ellipse(x0 + 222, y0 + H - 30, 18, 25, 0, 0, TAU); g.fill(); g.fillStyle = '#6b7078'; g.beginPath(); g.ellipse(x0 + 222, y0 + H - 30, 8, 11, 0, 0, TAU); g.fill(); });
    // a fan of marram grass: blades from one foot, thinning to nothing at the top and sides
    if (w.t.def.id === 'tern') box(CELLS.own0, (x0, y0, W, H) => { g.lineCap = 'round'; for (let i = 0; i < 230; i++) { const a = (r() - 0.5) * 2.1, l = (H - 8) * (0.45 + r() * 0.55) * (1 - Math.abs(a) * 0.25), x = x0 + W / 2 + (r() - 0.5) * 36, y = y0 + H - 2, ex = x + Math.sin(a) * l * 0.95, ey = y - Math.cos(a) * l; g.strokeStyle = pick(r, ['#a5a567', '#b4b274', '#93955a', '#c2bc80']); for (const [u0, u1, wd] of [[0, 0.45, 6], [0.45, 0.75, 4], [0.75, 1, 2]]) { g.lineWidth = wd; g.beginPath(); g.moveTo(x + (ex - x) * u0, y + (ey - y) * u0 - u0 * (1 - u0) * 14); g.lineTo(x + (ex - x) * u1, y + (ey - y) * u1 - u1 * (1 - u1) * 14); g.stroke(); } } });
    // brown cows for a mountain meadow
    if (w.t.def.id === 'corvo') box(CELLS.own0, (x0, y0, W, H) => { for (const [x, k, f] of [[70, 1, 1], [178, 0.85, -1]]) { const X = x0 + x, Y = y0 + H - 6, c = k < 1 ? '#8a5a34' : '#6e4226'; g.strokeStyle = c; g.lineWidth = 9 * k; for (const l of [-34, -20, 18, 32]) { g.beginPath(); g.moveTo(X + l * k, Y - 40 * k); g.lineTo(X + l * k, Y); g.stroke(); } g.fillStyle = c; g.beginPath(); g.ellipse(X, Y - 52 * k, 46 * k, 26 * k, 0, 0, TAU); g.fill(); g.beginPath(); g.ellipse(X + f * 48 * k, Y - (k < 1 ? 30 : 62) * k, 17 * k, 13 * k, f * 0.5, 0, TAU); g.fill(); g.fillStyle = '#e8dcc8'; g.beginPath(); g.ellipse(X - f * 8, Y - 44 * k, 18 * k, 12 * k, 0, 0, TAU); g.fill(); } });
    // the big screen: a corner from above the track, two cars and the timing strip
    box(CELLS.screen, (x0, y0, W, H) => { g.fillStyle = '#8fb4d6'; g.fillRect(x0, y0, W, H); g.fillStyle = '#566b35'; g.fillRect(x0, y0 + H * 0.28, W, H); g.strokeStyle = '#5a5c60'; g.lineWidth = 62; g.beginPath(); g.moveTo(x0 - 20, y0 + H * 0.82); g.quadraticCurveTo(x0 + W * 0.8, y0 + H * 0.8, x0 + W * 0.66, y0 + H * 0.24); g.stroke(); g.strokeStyle = '#e8e6de'; g.lineWidth = 3; g.beginPath(); g.moveTo(x0 - 20, y0 + H * 0.82 + 33); g.quadraticCurveTo(x0 + W * 0.8 + 34, y0 + H * 0.8 + 30, x0 + W * 0.66 + 32, y0 + H * 0.24); g.stroke();
      for (const [x, y, c] of [[0.34, 0.76, '#c9342c'], [0.6, 0.6, '#e8e6de']]) { const X = x0 + W * x, Y = y0 + H * y; g.fillStyle = '#15171b'; g.fillRect(X - 24, Y + 2, 48, 9); g.fillStyle = c; g.fillRect(X - 25, Y - 10, 50, 15); g.fillRect(X - 14, Y - 21, 26, 12); g.fillStyle = '#27333f'; g.fillRect(X - 10, Y - 19, 18, 8); }
      g.fillStyle = '#141a26'; g.fillRect(x0, y0, 84, H); for (let i = 0; i < 8; i++) { g.fillStyle = ['#c9342c', '#e8b52c', '#2f6fc4'][i % 3]; g.fillRect(x0 + 8, y0 + 10 + i * 22, 8, 14); g.fillStyle = '#e8e6de'; g.fillRect(x0 + 22, y0 + 13 + i * 22, 24 + (i * 13) % 20, 8); g.fillRect(x0 + 60, y0 + 13 + i * 22, 18, 8); } });
  }

  /* ---------- where things go ---------- */
  const SIDE = { L: 1, R: -1, X: 0 };
  const lines = (w) => (LAYOUT[w.t.def.id] || { lines: [] }).lines;
  // how far back each word reaches from where it starts, for keeping the ground
  const DEPTH = { bank: (o) => 17, wood: (o) => o.deep, row: () => 5, hedge: () => 2, cars: (o) => (o.rows || 1) * 12 - 6 + (o.rise ? 8 : 0), awnings: (o) => (o.rows || 1) * 8, lorries: () => 4, homes: (o) => (o.rows || 1) * 10, vans: () => 6, marquee: () => 12, bales: (o) => o.deep, tower: () => 4, tractor: () => 5, screen: () => 6, marshal: () => 4, poles: () => 1, flags: () => 1 };
  // the ground each landmark keeps to itself, metres round its middle
  const SPACE = { church: 40, windmill: 13, farm: 30, castle: 32, engine: 17 };
  // is a spot within `r` metres of a line of sight to a landmark?
  const inView = (w, x, z, r) => w.gaps.some(([x0, z0, x1, z1]) => { const a = x1 - x0, b = z1 - z0, u = clamp(((x - x0) * a + (z - z0) * b) / (a * a + b * b), 0, 1); return Math.hypot(x0 + a * u - x, z0 + b * u - z) < r; });
  function plan(w) {
    const t = w.t, n = t.n;
    w.boardZones = [];
    if (w.pl.rail === 'concrete') { w.held = []; for (const sec of w.sec) sec.pic.quad = (...args) => w.held.push([sec, args]); }
    for (const [what, side, from, to, off, o] of lines(w)) {
      const sd = SIDE[side]; if (what === 'boards') w.boardZones.push([sd, from, to]);
      if (!DEPTH[what] || !sd) continue;
      const deep = DEPTH[what](o || {}), a = to == null ? from - 3 : from, b = to == null ? from + 3 : to, wd = sd > 0 ? t.wl : t.wr, rad = clamp(deep / 2, 2, 6);
      for (let s = a; s <= b + 0.1; s += rad * 1.4) { const i = Math.round(s / t.ds) % n; for (let d = off + Math.min(rad, deep / 2); d <= off + deep; d += rad * 1.4) { const p = w.at(i, (wd[i] + d) * sd); w.solids.push([p[0], p[2], rad]); } }
    }
    const lay = LAYOUT[t.def.id] || {}; w.gaps = []; w.marks = [];
    for (const k in SPACE) if (lay[k]) { w.solids.push([lay[k][0], lay[k][1], SPACE[k]]); w.marks.push([lay[k][0], lay[k][1], SPACE[k]]); }
    for (const [u, k] of lay.views || []) { const i = Math.round(u * n) % n, x = t.px[i], z = t.pz[i], [a, b] = lay[k], m = Math.ceil(Math.hypot(a - x, b - z) / 12); w.gaps.push([x, z, a, b]); for (let q = 0; q < m; q++) w.solids.push([lerp(x, a, q / m), lerp(z, b, q / m), 9]); }
    const E = LAYOUT[t.def.id] || {}; // nothing may stand between the road at `sight` and the chapel
    // the red gate stands free: no tree from the barrier to 14 m behind it
    if (t.def.id === 'momiji') for (let s2 = 1746; s2 <= 1770; s2 += 6) { const i = Math.round(s2 / t.ds) % n; for (const d of [5, 11]) { const lat = t.wl[i] + d; w.solids.push([t.px[i] + t.tz[i] * lat, t.pz[i] - t.tx[i] * lat, 5]); } }
    if (E.sight) { const i = Math.round(E.sight / t.ds) % n; for (let u = 0.12; u < 1; u += 0.07) w.solids.push([lerp(t.px[i], E.chapel[0], u), lerp(t.pz[i], E.chapel[1], u), 11]); }
    if (E.sight2) { const i = Math.round(E.sight2 / t.ds) % n; for (let u = 0.3; u < 1; u += 0.06) w.solids.push([lerp(t.px[i], E.pagoda[0], u), lerp(t.pz[i], E.pagoda[1], u), 9]); }
    for (const [at2, r] of [[E.pagoda, 42], [E.chapel, 24], [E.dome, 22], [E.water, 8]]) if (at2) w.solids.push([at2[0], at2[1], r]);
  }

  /* ---------- building ---------- */
  /* adverts on a street circuit's concrete wall. The wall's foot leans in and the wall is built in short straight pieces,
   * so a flat board laid from end to end sinks into it. plan() holds the pictures back; seat() draws each advert on the
   * upright face, a little proud of it, cut where the wall itself turns, and every other picture as it was asked for. */
  function seat(w, kit) {
    if (!w.held) return;
    const t = w.t, n = t.n, ads = new Set([0, 1, 2, 3, 4, 5, 6, 7].map((k) => kit.CELL['ad' + k]));
    for (const [sec] of w.held) delete sec.pic.quad;
    const boards = [];
    // the sample beside a point on the wall, and which side of the road it is on
    const find = (p) => { let m = 1e12, i = 0; for (let k = 0; k < n; k++) { const q = (t.px[k] - p[0]) * (t.px[k] - p[0]) + (t.pz[k] - p[2]) * (t.pz[k] - p[2]); if (q < m) { m = q; i = k; } } return [i, Math.sign((p[0] - t.px[i]) * t.tz[i] - (p[2] - t.pz[i]) * t.tx[i])]; };
    for (const [sec, args] of w.held) {
      const [a, b, , , col, , U] = args;
      if (!ads.has(U)) { sec.pic.quad(...args); continue; }
      const [ia, sd] = find(a), [ib] = find(b), i0 = sd > 0 ? ia : ib, len = (((sd > 0 ? ib : ia) - i0) % n + n) % n, wd = sd > 0 ? t.wl : t.wr, V = w.railAt[sd].concat(n);
      if (!len) { sec.pic.quad(...args); continue; } // not along the wall: the end of the pit building
      // a point on the wall at sample m: between the two places where the wall has its own corners
      const P = (m, out, y) => { const q = m % n; let j = 0; while (V[j + 1] <= q) j++; const at = (v) => w.at(v, (wd[v % n] + out) * sd, y), u = (q - V[j]) / (V[j + 1] - V[j]), A = at(V[j]), B = at(V[j + 1]); return [lerp(A[0], B[0], u), lerp(A[1], B[1], u), lerp(A[2], B[2], u)]; };
      const straight = (s, e) => { const A = P(s, 0, 0), B = P(e, 0, 0), dx = B[0] - A[0], dz = B[2] - A[2], l = Math.hypot(dx, dz) || 1; for (let m = s + 1; m < e; m++) if (V.includes(m % n)) { const q = P(m, 0, 0), f = ((m - s) / (e - s)); if (Math.abs((q[0] - A[0]) * dz - (q[2] - A[2]) * dx) / l > 0.02 || Math.abs(q[1] - lerp(A[1], B[1], f)) > 0.02) return false; } return true; };
      const cuts = [];
      for (let s = i0, e; s < i0 + len; s = e) { e = s + 1; while (e < i0 + len && straight(s, e + 1)) e++; cuts.push([s, e]); }
      boards.push({ sec, col, U, sd, i0, len, P, cuts });
    }
    // no more triangles than one flat board each: where the wall bends too much for the spare ones, an advert is left out
    let spare = boards.length;
    for (const { sec, col, U, sd, i0, len, P, cuts } of boards.slice().sort((x, y) => x.cuts.length - y.cuts.length)) {
      if (cuts.length > spare) continue;
      spare -= cuts.length;
      for (const [s, e] of cuts) {
        const f0 = (s - i0) / len, f1 = (e - i0) / len, s0 = sd > 0 ? f0 : 1 - f1, s1 = sd > 0 ? f1 : 1 - f0, uv = [lerp(U[0], U[2], s0), U[1], lerp(U[0], U[2], s1), U[3]];
        const A = P(s, 0.017, 0.36), B = P(e, 0.017, 0.36), C2 = P(e, 0.083, 0.985), D = P(s, 0.083, 0.985), k = s % n, nn = [-sd * t.tz[k], 0.1, sd * t.tx[k]];
        if (sd > 0) sec.pic.quad(A, B, C2, D, col, nn, uv); else sec.pic.quad(B, A, D, C2, col, nn, uv);
      }
    }
    w.held = null;
  }

  function build(w, kit) {
    const L = LAYOUT[w.t.def.id]; if (!L) return;
    const t = w.t, n = t.n, ds = t.ds, tier = w.tier, low = !tier, li = w.night ? 1.4 : 1, F = { heap: new kit.Heap(), flag: new kit.Heap(), sway: [] };
    const C = (hex, k) => rgb(hex).map((v) => v * (k || 1) * li), I = (s) => ((Math.round(s / ds) % n) + n) % n, W = (sd) => (sd > 0 ? t.wl : t.wr);
    // the road, then the verge strip, then the land: the ground as drawn, `o` metres behind the barrier
    const ground = (i, sd, o) => { const wd = W(sd)[i], ex = (sd > 0 ? w.el : w.er)[i], lat = wd + o, p = w.at(i, lat * sd), m = lerp(wd, ex, 0.6); if (lat <= wd + 0.25) return p; if (lat >= ex) { p[1] = w.foot(p[0], p[2]); return p; } const a = w.at(i, (wd + 0.25) * sd)[1], q = w.at(i, m * sd), mid = lerp(q[1], w.height(q[0], q[2]), 0.55), e = w.at(i, ex * sd), end = w.height(e[0], e[2]) - 0.25; p[1] = lat < m ? lerp(a, mid, clamp((lat - wd - 0.25) / Math.max(0.1, m - wd - 0.25), 0, 1)) : lerp(mid, end, (lat - m) / Math.max(0.1, ex - m)); return p; };
    // is a point clear of every part of the circuit: beyond the barrier there, by `gap`?
    const grid = new Map(); for (let i = 0; i < n; i += 2) { const k = Math.floor(t.px[i] / 48) * 4096 + Math.floor(t.pz[i] / 48); let l = grid.get(k); if (!l) grid.set(k, l = []); l.push(i); }
    const clear = (x, z, gap) => { const a = Math.floor(x / 48), b = Math.floor(z / 48); for (let q = -1; q <= 1; q++) for (let e = -1; e <= 1; e++) for (const i of grid.get((a + q) * 4096 + b + e) || []) { const dx = x - t.px[i], dz = z - t.pz[i]; if (Math.abs(dx * t.tx[i] + dz * t.tz[i]) > 4.5) continue; const lat = dx * t.tz[i] - dz * t.tx[i]; if (lat < t.wl[i] + gap && lat > -t.wr[i] - gap) return false; } return true; };
    // a flat picture or colour with its own shade at the foot and the top
    const quad2 = (h, a, b, c, d, c0, c1, nn, uv) => { const q = uv || [0, 0, 1, 1], A = h.v(a, nn, c0, q[0], 1 - q[3]), B = h.v(b, nn, c0, q[2], 1 - q[3]), D = h.v(c, nn, c1, q[2], 1 - q[1]), E = h.v(d, nn, c1, q[0], 1 - q[1]); h.tri(A, B, D); h.tri(A, D, E); };
    // an upright card from the sheet: foot p, width, height, facing [x, z]
    const card = (h, p, wide, high, f, cell, c, c0) => { const rx = f[1] * wide / 2, rz = -f[0] * wide / 2, a = [p[0] - rx, p[1], p[2] - rz], b = [p[0] + rx, p[1], p[2] + rz]; quad2(h, a, b, [b[0], b[1] + high, b[2]], [a[0], a[1] + high, a[2]], c0 || c, c, [f[0], 0, f[1]], w.cell(cell)); };
    // towards the road from side sd at i, turned `turn` radians towards the oncoming cars
    const facing = (i, sd, turn) => { const c = Math.cos(turn), s = Math.sin(turn); return [-sd * t.tz[i] * c - t.tx[i] * s, sd * t.tx[i] * c - t.tz[i] * s]; };
    // a soft dark patch lying under something: half length along f, half width across it
    const patch = (h, x, z, f, hl, hw, y) => { const P = (a, b) => { const px = x + f[0] * a * hl - f[1] * b * hw, pz = z + f[1] * a * hl + f[0] * b * hw; return [px, (y == null ? w.foot(px, pz) : y) + 0.08, pz]; }; h.quad(P(-1.35, -1.35), P(1.35, -1.35), P(1.35, 1.35), P(-1.35, 1.35), [1, 1, 1], [0, 1, 0]); };
    // a box standing at p, turned to f: half width, height, half length
    const box = (s, p, wd, h, dp, f, col, top) => s.solid.box(p[0], p[1], p[2], wd, h, dp, f, col, top);
    // local points of something standing at p and facing f: (across, up, along)
    const local = (p, f) => (a, b, c) => [p[0] - f[1] * a + f[0] * c, p[1] + b, p[2] + f[0] * a + f[1] * c];
    const white = () => [li, li, li];
    // for something lined up with f, which of its sides (+1 or -1 across) is towards the road
    const inner = (f, road) => (road[1] * f[0] - road[0] * f[1] > 0 ? 1 : -1);
    // a length along one side, from..to metres, cut into pieces of about `len`
    const pieces = (from, to, len, fn) => { const m = Math.max(1, Math.round((to - from) / len)), step = (to - from) / m; for (let q = 0; q < m; q++) fn(I(from + q * step), I(from + (q + 1) * step), q, m, from + q * step); };

    /* a solid with sloping ends seen from the side: [rear, nose] at the foot and at the top, half width; `side` the colour of the sides and ends */
    const prism = (h, P, b0, b1, y0, y1, hw, side, top, hw1) => { const v = hw1 || hw, a = P(-hw, y0, b0[0]), b = P(hw, y0, b0[0]), c = P(hw, y0, b0[1]), d = P(-hw, y0, b0[1]), e = P(-v, y1, b1[0]), f = P(v, y1, b1[0]), g = P(v, y1, b1[1]), k = P(-v, y1, b1[1]), o = P(0, (y0 + y1) / 2, (b0[0] + b0[1]) / 2); for (const [q0, q1, q2, q3, col] of [[a, b, f, e, side], [b, c, g, f, side], [c, d, k, g, side], [d, a, e, k, side], [e, f, g, k, top]]) { const m = [(q0[0] + q1[0] + q2[0] + q3[0]) / 4 - o[0], (q0[1] + q1[1] + q2[1] + q3[1]) / 4 - o[1], (q0[2] + q1[2] + q2[2] + q3[2]) / 4 - o[2]], u = [q1[0] - q0[0], q1[1] - q0[1], q1[2] - q0[2]], z = [q3[0] - q0[0], q3[1] - q0[1], q3[2] - q0[2]]; let nn = [u[1] * z[2] - u[2] * z[1], u[2] * z[0] - u[0] * z[2], u[0] * z[1] - u[1] * z[0]]; const l = (Math.hypot(...nn) || 1) * (nn[0] * m[0] + nn[1] * m[1] + nn[2] * m[2] < 0 ? -1 : 1); nn = nn.map((x) => x / l); h.quad(q0, q1, q2, q3, col, nn); } };
    // a wheel as a flat six-sided face, on the side `a` of a vehicle
    const wheel = (h, P, a, c, rad, f) => { const n2 = [-f[1] * Math.sign(a), 0, f[0] * Math.sign(a)], col = C('#17181b'), pt = (k) => P(a, rad + Math.sin(k / 6 * TAU) * rad, c + Math.cos(k / 6 * TAU) * rad); h.quad(pt(0), pt(1), pt(2), pt(3), col, n2); h.quad(pt(3), pt(4), pt(5), pt(0), col, n2); };
    const PAINT = ['#e8e8e4', '#e8e8e4', '#a9adb1', '#6f7479', '#1d1f23', '#27375c', '#7a2320'];
    // a parked car, nose along f: a hatch, an estate or now and then a van. `stripe` for the one under an awning
    const car = (s, p, f, r, stripe, slope) => { const Q = local(p, f), P = (a, b, c) => { const q = Q(a, b, c); q[1] -= (slope || 0) * c; return q; }, van = !stripe && r() < 0.083, est = r() < 0.4, len = van ? 2.6 : est ? 2.3 : 2.0, col = C(stripe ? ['#b3261e', '#1f4a94', '#e8e8e4', '#e8b52c'][r() * 4 | 0] : PAINT[r() * PAINT.length | 0]), glass = C('#222b34'), hw = van ? 1.05 : 0.86, h = s.solid;
      if (van) { prism(h, P, [-len, len], [-len, len - 0.15], 0.35, 1.45, hw, col, col); prism(h, P, [-len + 0.02, len - 0.16], [-len + 0.02, len - 0.75], 1.45, 2.2, hw, glass, col); prism(h, P, [-len + 0.03, len - 1.7], [-len + 0.03, len - 1.7], 1.46, 2.19, hw + 0.01, col, col); }
      else { prism(h, P, [-len, len], [-len + 0.1, len - 0.3], 0.3, 0.9, hw, col, col); prism(h, P, [-len + 0.12, 0.75], [-len + (est ? 0.22 : 0.5), 0.05], 0.9, 1.45, hw - 0.04, glass, col, hw - 0.17); }
      for (const a of [-1, 1]) for (const c of [-len + 0.65, len - 0.7]) wheel(h, P, a * (hw + 0.015), c, 0.32, f);
      if (stripe) h.quad(P(-0.22, 0.95, -len + 0.2), P(0.22, 0.95, -len + 0.2), P(0.22, 0.915, len - 0.35), P(-0.22, 0.915, len - 0.35), C('#f1efe8'), [0, 1, 0]);
      if (!slope) patch(s.shade, p[0], p[2], f, len, hw + 0.15);
    };
    // earth raised behind the barrier. PR: [metres back, height above the road at the barrier; null is down to the land],
    // tapering to nothing over 8 m at both ends. Returns (metres round the lap, metres back, height) -> a point on it
    function mound(sd, from, to, off, PR, shades, worn, legs) {
      const taper = (s) => smooth(from, from + 8, s) * (1 - smooth(to - 8, to, s)), leg = (s) => legs.some((b) => Math.abs(s - b) < 2.2);
      const pt = (s, back, up) => { const i = I(s), g = ground(i, sd, off + back); if (up == null) { g[1] -= 0.15; return g; } g[1] = Math.max(g[1] + 0.04, w.at(i, (W(sd)[i] + off) * sd)[1] + up * taper(s)) + (up < 0 ? up : 0); return g; };
      const trod = (x, z, k) => { const c = w.gcol(x, z), d = rgb('#a39a62'); return [lerp(c[0], d[0], k), lerp(c[1], d[1], k), lerp(c[2], d[2], k)]; };
      pieces(from, to, 4, (i0, i1, q, m, s) => { const s1 = s + (to - from) / m, h = w.secOf(i0).grass, mid = (s + s1) / 2, row = (ss) => PR.map(([back, up], k) => { const u = up != null && leg(mid) && k < 2 ? -0.1 : up, p = pt(ss, back, u), shade = shades[k]; return h.v(p, [-sd * t.tz[I(ss)] * (k < PR.length - 2 ? 0.35 : 0), 0.93, sd * t.tx[I(ss)] * (k < PR.length - 2 ? 0.35 : 0)], trod(p[0], p[2], worn).map((v) => v * shade), p[0] / 5, p[2] / 5); }), A = row(s), B = row(s1); for (let k = 0; k < PR.length - 1; k++) { h.tri(A[k], A[k + 1], B[k + 1]); h.tri(A[k], B[k + 1], B[k]); } });
      return pt;
    }
    // where the legs of the footbridges stand, in metres round the lap
    function bridges() { return (w.pl.bridge || []).map((f) => f * t.L).concat(lines(w).filter((l) => l[0] === 'bridge').map((l) => l[2])); }
    // every tyre wall gets a catch fence just behind it, 12 m past each end, unless a netted bank is there already
    function tyreFences() {
      if (t.def.street || t.def.oval) return;
      for (const sd of [1, -1]) {
        const g = sd > 0 ? t.gl : t.gr, mark = new Uint8Array(n), past = Math.round(12 / ds);
        for (let i = 0; i < n; i++) if (g[i] && t.corners.some((c) => c.sg !== sd && c.R < 130 && (i - c.a + n) % n < (c.b - c.a + n) % n + 14)) for (let q = -past; q <= past; q++) mark[(i + q + n) % n] = 1;
        for (const [what, side, from, to, off, o] of lines(w)) if (what === 'bank' && SIDE[side] === sd && o && o.net) for (let s = from; s <= to; s += ds) mark[I(s)] = 0;
        const start = mark.indexOf(0); if (start < 0) continue;
        for (let k = 1, a = -1; k <= n; k++) { const on = k < n && mark[(start + k) % n]; if (on && a < 0) a = k; else if (!on && a >= 0) { if ((k - a) * ds > 6) WORDS.fence(sd, (start + a) * ds, (start + k) * ds, 0.5, bridges(), 1); a = -1; } }
      }
    }
    // a feather flag or any cloth: two or more quads whose far edge sways
    const cloth = (pts, weights, col) => { const h = F.flag, ids = pts.map((p, k) => { F.sway.push(weights[k]); return h.v(p, [0, 1, 0], col); }); for (let k = 1; k + 1 < ids.length; k++) h.i.push(ids[0], ids[k], ids[k + 1]); };

    const WORDS = {
      /* a grass bank behind the barrier with groups of people in rows up it, a few umbrellas and flags on sticks */
      bank(sd, from, to, off, o, r) {
        const PR = [[0, -0.12], [2.5, 0.9], [6, 2.2], [10, 3.2], [12.5, 3.3], [17, null]], bridge = bridges(), pt = mound(sd, from, to, off, PR, [0.86, 0.95, 1.04, 1.08, 1.06, 0.92], 0.33, bridge);
        // people: a slot every 3.4 m in each of five rows, bunched by a slow wave so there are gaps
        const rise = (back) => { let k = 1; while (PR[k][0] < back) k++; return lerp(Math.max(0, PR[k - 1][1]), PR[k][1], (back - PR[k - 1][0]) / (PR[k][0] - PR[k - 1][0])); };
        [2, 3.6, 5.8, 8.4, 11].forEach((back, row) => {
          for (let s = from + 5 + r() * 2 + row * 0.7; s < to - 5; s += 3.3 + r() * 0.5) {
            const bunch = Math.sin(s * 0.13 + row * 2.1) * 0.22 + Math.sin(s * 0.047 + row) * 0.16;
            if (r() > (o.crowd + bunch) * (low ? 0.5 : 1)) continue;
            const i = I(s), jit = (r() - 0.5) * 0.7, p = pt(s, back + jit, rise(back + jit)), f = facing(i, sd, 0.61); p[1] -= 0.14;
            const lone = r() < 0.07, chairs = !lone && row < 2 && r() < 0.35, k = 0.9 + r() * 0.16;
            if (!clear(p[0], p[2], 1)) continue;
            if (lone) card(w.secOf(i).tree, p, 1.55, 1.95, f, 'photographer', C('#ffffff', k));
            else card(w.secOf(i).tree, p, r() < 0.5 ? 3.2 : -3.2, 2.0, f, chairs ? 'chairs' + (r() * 2 | 0) : 'group' + (r() * 8 | 0), C('#ffffff', k));
          }
        });
        for (let s = from + 14; s < to - 10; s += 25) {
          const i = I(s + r() * 6), back = 5 + r() * 6, p = pt(i * ds, back, rise(back)), sec = w.secOf(i), f = [t.tx[i], t.tz[i]];
          box(sec, p, 0.035, 3.6, 0.035, f, C('#8b929b'));
          const top = p[1] + 3.6, c = C(r() < 0.5 ? w.pl.kerb[0] : '#e9e7df'); cloth([[p[0], top, p[2]], [p[0] - f[0] * 1.3, top - 0.1, p[2] - f[1] * 1.3], [p[0] - f[0] * 1.25, top - 0.8, p[2] - f[1] * 1.25], [p[0], top - 0.8, p[2]]], [0, 1, 1, 0], c);
          if (!low) for (let u = 0; u < 2; u++) { const i2 = I(s + 8 + r() * 12), b2 = 4 + r() * 7, q = pt(i2 * ds, b2, rise(b2)), col = C(pick(r, ['#8c2a2a', '#2a4a7c', '#2f5c46', '#d8d4c4', '#c7a13c'])), tip = [q[0], q[1] + 2.35, q[2]], h = w.secOf(i2).solid; box(w.secOf(i2), q, 0.025, 2.3, 0.025, f, C('#c4c6c8')); for (let k = 0; k < 6; k++) { const a = k / 6 * TAU, b = (k + 1) / 6 * TAU, P = (an) => [q[0] + Math.cos(an) * 0.95, q[1] + 1.92, q[2] + Math.sin(an) * 0.95]; h.quad(tip, P(a), P(b), tip, col.map((v) => v * (k % 2 ? 1 : 0.86)), [Math.cos(a) * 0.4, 0.9, Math.sin(a) * 0.4]); } }
        }
        if (o.net) WORDS.fence(sd, from + 1, to - 1, 0.9, bridge);
      },
      /* the catch fence: posts every 4 m and a net you can see through, its top leaning to the road, `back` metres behind
       * the barrier. With `boards`, advert boards hang on it, three together and then a gap */
      fence(sd, from, to, back, gaps, boards) {
        let ad = 0;
        pieces(from, to, 4, (i0, i1, q, m, s) => {
          if (gaps.some((b) => Math.abs(s + 2 - b) < 4)) return;
          const at = (i, lean, y) => { const p = w.at(i, (W(sd)[i] + back - lean) * sd); p[1] += y; return p; }, nn = [-sd * t.tz[i0], 0.2, sd * t.tx[i0]], h = w.secOf(i0).net, grey = C('#aab1b7'), len = ((i1 - i0 + n) % n) * ds / 2.4;
          h.quad(at(i0, 0, 0.15), at(i1, 0, 0.15), at(i1, 0, 2.75), at(i0, 0, 2.75), grey, nn, [0, 0, len, 1]);
          h.quad(at(i0, 0, 2.75), at(i1, 0, 2.75), at(i1, 0.5, 3.2), at(i0, 0.5, 3.2), grey, nn, [0, 0, len, 0.2]);
          if (boards && q % 8 < 3) { const a = at(i0, 0.07, 1.05), b = at(i1, 0.07, 1.05), A = at(i0, 0.07, 1.95), B = at(i1, 0.07, 1.95), U = kit.CELL['ad' + [1, 2, 4, 0, 6][ad++ % 5]], c = [0.95 * li, 0.95 * li, 0.95 * li]; if (sd > 0) w.secOf(i0).pic.quad(a, b, B, A, c, nn, U); else w.secOf(i0).pic.quad(b, a, A, B, c, nn, U); }
          if (low) return;
          const s2 = w.secOf(i0).solid, a = at(i0, 0, 0), b = at(i0, 0, 2.75), c = at(i0, 0.5, 3.2), post = C('#6e757c');
          for (const [ux, uz, nx, nz] of [[t.tx[i0], t.tz[i0], -sd * t.tz[i0], sd * t.tx[i0]], [-t.tz[i0], t.tx[i0], -t.tx[i0], -t.tz[i0]]]) { const e = (p, k) => [p[0] + ux * 0.045 * k, p[1], p[2] + uz * 0.045 * k]; s2.quad(e(a, -1), e(a, 1), e(b, 1), e(b, -1), post, [nx, 0, nz]); }
          s2.quad(b, [b[0] + t.tx[i0] * 0.08, b[1], b[2] + t.tz[i0] * 0.08], [c[0] + t.tx[i0] * 0.08, c[1], c[2] + t.tz[i0] * 0.08], c, post, nn);
        });
      },
      hedge(sd, from, to, off, o, r) {
        const U = w.cell('hedge'), um = (U[0] + U[2]) / 2, H = o.h, top = (s) => H + Math.sin(s * 0.71) * 0.13 + Math.sin(s * 0.27 + 2) * 0.12;
        let s = from, half = 0;
        while (s < to - 1) {
          const bend = Math.abs(t.k[I(s + 3)]) > 1 / 120, len = Math.min(to - s, bend ? 4 : 8), i = I(s), j = I(s + len), h = w.secOf(i).tree;
          const u0 = bend ? (half ? um : U[0]) : U[0], u1 = bend ? (half ? U[2] : um) : U[2]; half ^= 1;
          const P = (ii, ss, back, y) => { const p = ground(ii, sd, off + back); p[1] += y < 0.2 ? y - 0.1 : y; return p; };
          const uv = [u0, U[1], u1, U[3]], nn = [-sd * t.tz[i], 0.2, sd * t.tx[i]];
          quad2(h, P(i, s, 0, 0), P(j, s + len, 0, 0), P(j, s + len, 0, top(s + len)), P(i, s, 0, top(s)), C('#ffffff', 0.62), C('#ffffff', 1.06), nn, uv);
          quad2(h, P(i, s, 1.4, 0), P(j, s + len, 1.4, 0), P(j, s + len, 1.4, top(s + len)), P(i, s, 1.4, top(s)), C('#ffffff', 0.55), C('#ffffff', 0.85), [-nn[0], 0.2, -nn[2]], uv);
          const band = [u0, lerp(U[1], U[3], 0.34), u1, lerp(U[1], U[3], 0.72)];
          quad2(h, P(i, s, 0, top(s) - 0.16), P(j, s + len, 0, top(s + len) - 0.16), P(j, s + len, 1.4, top(s + len) - 0.16), P(i, s, 1.4, top(s) - 0.16), C('#ffffff', 1.05), C('#ffffff', 0.92), [0, 1, 0], band);
          for (const [end, ii, ss] of [[s === from, i, s], [s + len >= to - 1, j, s + len]]) if (end) quad2(h, P(ii, ss, -0.1, 0), P(ii, ss, 1.5, 0), P(ii, ss, 1.4, top(ss) - 0.05), P(ii, ss, 0, top(ss) - 0.05), C('#ffffff', 0.55), C('#ffffff', 0.9), [-t.tx[ii], 0, -t.tz[ii]], [U[0], U[1], lerp(U[0], U[2], 0.2), U[3]]);
          s += len;
        }
      },
      /* a wall of leaves along the first line, then clumps of five to twelve trees, tallest in the middle. A wood that
       * starts 20 m back or more stands behind a bank or a car park and is the skyline, so its trees are tall */
      wood(sd, from, to, off, o, r) {
        const kinds = L.trees || { main: ['oak', 'oak', 'oak', 'ash', 'ash'], edge: 'hawthorn', light: 'birch' }, far = off >= 20, front = Math.max(Math.round(o.n / (low ? 6 : 3)), Math.round((to - from) / (low ? 9 : 7))), main = () => pick(r, kinds.main);
        const tree = (s, back, kind, size, shade) => { const i = I(s), p = ground(i, sd, back); if (clear(p[0], p[2], 2) && !inView(w, p[0], p[2], 8)) w.plant(p[0], p[2], i, false, r, { kind, size: far && kind !== 'hawthorn' && kinds.main[0] === 'oak' ? (12 + r() * 5) / w.tall[kind] : size, shade, y: p[1] - 0.25 }); };
        for (let k = 0; k < front; k++) tree(from + (k + 0.5 + (r() - 0.5) * 0.4) * (to - from) / front, off + 0.8 + r() * 3.2, r() < 0.2 && kinds.light === 'birch' ? 'birch' : main(), 0.78 + r() * 0.3, k % 3 === 0);
        let left = Math.max(0, Math.round((o.n - front) * (low ? 0.4 : 1))); const clumps = Math.max(1, Math.round(left / 8)), each = left / clumps;
        for (let c = 0; c < clumps && left > 0; c++) {
          const s = from + (c + 0.2 + r() * 0.6) * (to - from) / clumps, back = off + 5 + r() * Math.max(1, o.deep - 7), m = c === clumps - 1 ? left : Math.min(left, Math.round(each * (0.7 + r() * 0.6))), most = main(); left -= m;
          for (let k = 0; k < m; k++) {
            const d = k ? Math.sqrt(r()) * 8 : 0, a = r() * TAU, kind = d > 5.5 ? (r() < 0.6 ? kinds.edge : kinds.light) : r() < 0.72 ? most : r() < 0.5 ? kinds.main[0] : kinds.light;
            tree(s + Math.cos(a) * d * 1.3, clamp(back + Math.sin(a) * d, off + 4, off + o.deep), kinds.back && back > off + o.deep * 0.55 ? kinds.back : kind, 1.12 - d / 8 * 0.3 + (r() - 0.5) * 0.16, k % 2 === 0);
          }
        }
        for (let s = from; s < to; s += (low ? 4 : 2.3) + r() * 1.6) { const i = I(s), back = off + (r() < 0.8 ? r() * 2.2 : r() * o.deep), p = ground(i, sd, back + 0.6); if (!clear(p[0], p[2], 0.6)) continue; const h = 1.4 + r() * 1.8; card(w.secOf(i).tree, [p[0], p[1] - 0.15, p[2]], h * (1.1 + r() * 0.3), h, facing(i, sd, 0.5 + r() * 0.5), 'bush' + (r() * 4 | 0), C('#ffffff', 0.86 + r() * 0.2), C('#ffffff', 0.6)); }
        if (!low) WORDS.verge(sd, from, to, off + 0.8, 'grass', 0.8, r);
      },
      row(sd, from, to, off, o, r) {
        for (let s = from; s <= to; s += o.every * (0.67 + r() * 0.66)) {
          const i = I(s), p = ground(i, sd, off + 2); if (!clear(p[0], p[2], 1.5) || inView(w, p[0], p[2], 7)) continue;
          w.plant(p[0], p[2], i, false, r, { kind: o.tree, size: 0.75 + r() * 0.5, shade: 1, y: p[1] - 0.2 });
          // long soft bands of shade across the road from a row on the sun's side; never more than a third darker
          if (o.shade && !low) shadeAcross(i, s, sd);
        }
      },
      // a strip of long grass or flowers along a length, `o` behind the barrier
      verge(sd, from, to, off, cell, high, r) {
        const U = w.cell(cell); pieces(from, to, 6, (i0, i1) => { const a = ground(i0, sd, off), b = ground(i1, sd, off), h = high * (0.75 + r() * 0.4), k = 0.9 + r() * 0.2; a[1] -= 0.06; b[1] -= 0.06; quad2(w.secOf(i0).tree, a, b, [b[0], b[1] + h, b[2]], [a[0], a[1] + h, a[2]], C('#ffffff', 0.8 * k), C('#ffffff', k), [-sd * t.tz[i0], 0.4, sd * t.tx[i0]], U); });
      },
      flags(sd, from, to, off, o, r) {
        if (low && t.def.oval) return;
        let k = 0;
        for (let s = from; s <= to; s += low && t.def.oval ? 45 : 9) {
          const i = I(s), p = ground(i, sd, off), sec = w.secOf(i), col = C(k++ % 2 ? '#f0eee6' : w.pl.kerb[0]), f = [t.tx[i], t.tz[i]], lean = (r() - 0.5) * 0.1;
          box(sec, p, 0.03, 4.2, 0.03, f, C('#d0d3d6'));
          // the cloth of a feather flag trails back from its pole, curved at the top
          const P = (u, y) => [p[0] - f[0] * u + lean * y * f[1], p[1] + y, p[2] - f[1] * u - lean * y * f[0]];
          cloth([P(0.02, 0.9), P(0.62, 1.15), P(0.86, 2.6), P(0.9, 3.5), P(0.62, 4.1), P(0.02, 4.2)], [0, 0.7, 0.9, 1, 0.6, 0], col);
        }
      },
      // advert boards end to end on the rail; rails() in world.js leaves these lengths alone
      boards(sd, from, to) {
        if (low && t.def.oval) return;
        let k = 0;
        pieces(from, to, 12, (i0, i1, q) => {
          const armco = w.pl.rail === 'armco' || (t.def.oval && sd > 0), y0 = armco ? 0.9 : 0.16, y1 = armco ? 1.75 : 0.98, o0 = armco ? 0.16 : -0.02, o1 = armco ? 0.16 : 0.05, a = w.at(i0, (W(sd)[i0] + o0) * sd, y0), b = w.at(i1, (W(sd)[i1] + o0) * sd, y0), A = w.at(i0, (W(sd)[i0] + o1) * sd, y1), B = w.at(i1, (W(sd)[i1] + o1) * sd, y1), nn = [-sd * t.tz[i0], 0.1, sd * t.tx[i0]], U = kit.CELL['ad' + [1, 2, 4][k++ % 3]], c = [0.95 * li, 0.95 * li, 0.95 * li];
          if (w.pl.rail === 'wall' && !armco) w.advert(w.secOf(i0).pic, sd, i0, (i1 - i0 + n) % n, U, c);
          else if (sd > 0) w.secOf(i0).pic.quad(a, b, B, A, c, nn, U); else w.secOf(i0).pic.quad(b, a, A, B, c, nn, U);
        });
      },
      // people standing behind the barrier in two loose rows
      crowd(sd, from, to, off, o, r) { for (const back of [0.5, 2.4]) for (let s = from + 1.6 + back; s < to - 1; s += 4) { if (r() > (low ? 0.05 : 0.75)) continue; const i = I(s), p = ground(i, sd, off + back + r() * 0.5); if (!clear(p[0], p[2], 0.5)) continue; p[1] -= 0.08; card(w.secOf(i).tree, p, r() < 0.5 ? 3.2 : -3.2, 2.0, facing(i, sd, 0.61), 'group' + (r() * 8 | 0), C('#ffffff', 0.9 + r() * 0.15)); } },
      marshal(sd, s, to, off, o, r) {
        if (low && (t.def.oval || t.def.street)) return;
        const i = I(s), sec = w.secOf(i), p = ground(i, sd, off + 1.2), f = [t.tx[i], t.tz[i]], road = facing(i, sd, 0), P = local([p[0], p[1], p[2]], f), steel = C('#8b929b'), h = sec.solid;
        for (const a of [-1.1, 1.1]) for (const c of [-0.8, 0.8]) box(sec, P(a * sd, 0, c), 0.05, 3.3, 0.05, f, steel);
        box(sec, P(0, 0.8, 0), 0.95, 0.12, 1.25, f, C('#6d5a44'), C('#8a7458'));
        // the orange roof, and the plain white board on its road edge
        const roof = C('#e8701c', 1.1); prism(h, P, [-1.4, 1.4], [-1.25, 1.25], 3.3, 3.5, 1.05, roof, roof);
        const toRoad = inner(f, road), e = 0.95 * toRoad;
        h.quad(P(e, 1.45, -1.2), P(e, 1.45, 1.2), P(e, 1.85, 1.2), P(e, 1.85, -1.2), C('#f2f1ea'), [road[0], 0, road[1]]);
        h.quad(P(e, 1.42, -1.2), P(e, 1.42, 1.2), P(e, 1.45, 1.2), P(e, 1.45, -1.2), steel, [road[0], 0, road[1]]);
        if (!low) for (const c of [-1.35, -1.6]) box(sec, P(e * 0.8, 0, c), 0.11, 0.6, 0.11, f, C('#c5241d'), C('#17181b'));
        const face = facing(i, sd, 0.6), k = r() * 4 | 0;
        card(sec.tree, P(0.1 * toRoad, 0.92, -0.45), 1.6, 2.0, face, 'marshal' + k, C('#ffffff', 1.1));
        card(sec.tree, P(0.3 * toRoad, 0.92, 0.6), 1.6, 2.0, face, 'marshal' + (k + 1) % 4, C('#ffffff', 1.1));
        const hand = P(e, 2.2, 0.95), tip = P(e * 1.05, 3.05, 1.35); h.quad(hand, [hand[0] + f[0] * 0.04, hand[1], hand[2] + f[1] * 0.04], [tip[0] + f[0] * 0.04, tip[1], tip[2] + f[1] * 0.04], tip, C('#2a2c31'), [road[0], 0, road[1]]);
        const fc = C(r() < 0.5 ? '#f2c118' : '#2f8a4a', 1.1); cloth([tip, [tip[0] - f[0] * 0.9, tip[1] - 0.05, tip[2] - f[1] * 0.9], [tip[0] - f[0] * 0.95, tip[1] - 0.65, tip[2] - f[1] * 0.95], [tip[0] - f[0] * 0.1, tip[1] - 0.6, tip[2] - f[1] * 0.1]], [0, 1, 1, 0.1], fc);
        patch(sec.shade, p[0], p[2], f, 1.5, 1.2);
      },
      // parked cars with their noses to the track, rows 12 m apart, every fourth space two people in chairs. With `rise`
      // the ground climbs under them so the back rows show over the tyre wall
      cars(sd, from, to, off, o, r) {
        const rows = low && t.def.oval ? 1 : o.rows || 1, rise = o.rise || 0, deep = 2.3 + (rows - 1) * 12;
        const pt = rise ? mound(sd, from, to, off, [[0, -0.12], [2.3, 0.02], [deep, rise], [deep + 2.8, rise], [deep + 7.8, null]], [0.86, 0.97, 1.05, 1.02, 0.92], 0.12, []) : null;
        for (let row = 0; row < rows; row++) {
          const up = rows > 1 ? rise * row / (rows - 1) : 0, slope = rise && rows > 1 ? rise / ((rows - 1) * 12) * (row === 0 || row === rows - 1 ? 0.5 : 1) : 0; let k = row;
          for (let s = from + (rise ? 5 : 1.3); s < to - (rise ? 4 : 0); s += 2.6) {
            const i = I(s), back = 2.3 + row * 12 + (r() - 0.5) * 0.5, p = pt ? pt(s, back, up) : ground(i, sd, off + back); k++;
            if ((low && k % (t.def.oval ? 24 : 3)) || !clear(p[0], p[2], 2.6)) continue;
            if (k % 4 === 3) card(w.secOf(i).tree, [p[0], p[1] - 0.08, p[2]], r() < 0.5 ? 2.8 : -2.8, 1.8, facing(i, sd, 0.5), 'chairs' + (r() * 2 | 0), C('#ffffff', 0.9 + r() * 0.15));
            else car(w.secOf(i), p, facing(i, sd, (r() - 0.5) * 0.08), r, 0, slope);
          }
        }
      },
      // team awnings: a roof on thin legs, half of them with a racing hatch and two mechanics under it
      awnings(sd, from, to, off, o, r) {
        for (let row = 0; row < (o.rows || 1); row++) for (let s = from + 3 + row * 3; s < to - 2; s += 7.4 + r() * 1.6) {
          const i = I(s), p = ground(i, sd, off + 1.5 + row * 8); if (r() < 0.12 || !clear(p[0], p[2], 3)) continue;
          const sec = w.secOf(i), f = [t.tx[i], t.tz[i]], P = local(p, f), road = facing(i, sd, 0), col = C(pick(r, ['#a82a22', '#21386b', '#ecebe4', '#ecebe4'])), h = sec.solid;
          for (const a of [-1.5, 1.5]) for (const c of [-3, 3]) if (!low) box(sec, P(a, 0, c), 0.04, 2.45, 0.04, f, C('#b9bec3'));
          const peak = P(0, 2.95, 0), E = [P(-1.6, 2.4, -3.1), P(1.6, 2.4, -3.1), P(1.6, 2.4, 3.1), P(-1.6, 2.4, 3.1)];
          for (let k = 0; k < 4; k++) { const a = E[k], b = E[(k + 1) % 4], mx = (a[0] + b[0]) / 2 - p[0], mz = (a[2] + b[2]) / 2 - p[2], l = Math.hypot(mx, mz) || 1; h.quad(a, b, peak, peak, col.map((v) => v * (k % 2 ? 0.92 : 1)), [mx / l * 0.4, 0.9, mz / l * 0.4]); h.quad(a, b, [b[0], b[1] - 0.22, b[2]], [a[0], a[1] - 0.22, a[2]], col.map((v) => v * 0.8), [mx / l, 0.1, mz / l]); }
          if (r() < 0.55) { car(sec, p, r() < 0.5 ? road : [-road[0], -road[1]], r, 1); card(sec.tree, P(0.2, 0, -2.2), 3.0, 1.9, facing(i, sd, 0.4), 'mechanics', white()); }
          else card(sec.tree, P(0.3, 0, (r() - 0.5) * 2), 3.2, 2.0, facing(i, sd, 0.5), r() < 0.5 ? 'chairs' + (r() * 2 | 0) : 'group' + (r() * 8 | 0), white());
          patch(sec.shade, p[0], p[2], f, 3, 1.6);
        }
      },
      lorries(sd, from, to, off, o, r) {
        let k = r() * 8 | 0;
        for (let s = from + 9; s <= to - 7; s += 19) {
          const i = I(s), p = ground(i, sd, off + 1.3); if (!clear(p[0], p[2], 1.4)) continue;
          const sec = w.secOf(i), f = [t.tx[i], t.tz[i]], P = local(p, f), h = sec.solid, ad = kit.CELL['ad' + k++ % 8], body = C('#dddcd6'), cab = C(pick(r, ['#8c2a22', '#213a66', '#2c2f35', '#e3e1da']));
          prism(h, P, [-8.3, 5.3], [-8.3, 5.3], 1.2, 4.0, 1.27, body, body); prism(h, P, [-8.0, 5.0], [-8.0, 5.0], 0.75, 1.2, 0.9, C('#33363b'), C('#33363b'));
          prism(h, P, [5.8, 8.1], [5.8, 8.1], 0.55, 2.1, 1.25, cab, cab); prism(h, P, [5.82, 8.08], [5.82, 7.7], 2.1, 3.4, 1.24, C('#26313c'), cab); prism(h, P, [5.8, 7.0], [5.8, 7.0], 2.11, 3.41, 1.26, cab, cab);
          for (const a of [-1.3, 1.3]) { for (const c of [-6.6, -5.3, -4.0, 6.5]) wheel(h, P, a, c, 0.55, f); const nn = [-f[1] * Math.sign(a), 0, f[0] * Math.sign(a)], U = a > 0 ? ad : [ad[2], ad[1], ad[0], ad[3]]; sec.pic.quad(P(a * 1.005, 2.0, -7.2), P(a * 1.005, 2.0, 4.2), P(a * 1.005, 3.3, 4.2), P(a * 1.005, 3.3, -7.2), white(), nn, U); }
          patch(sec.shade, p[0], p[2], f, 8, 1.5);
        }
      },
      homes(sd, from, to, off, o, r) {
        for (let row = 0; row < (low ? 1 : o.rows || 1); row++) for (let s = from + 4; s < to - 3; s += 9 + r() * 3) {
          const i = I(s), p = ground(i, sd, off + 2 + row * 10); if (r() < (low ? 0.94 : 0.2) || !clear(p[0], p[2], 3.6)) continue;
          const sec = w.secOf(i), f = [t.tx[i], t.tz[i]], P = local(p, f), h = sec.solid, col = C(pick(r, ['#e9e7df', '#dcd8cb', '#c9ccd0'])), road = facing(i, sd, 0), e = inner(f, road);
          prism(h, P, [-3.5, 3.5], [-3.5, 3.0], 0.55, 3.0, 1.15, col, col); for (const a of [-1.17, 1.17]) { for (const c of [-2.4, 2.2]) wheel(h, P, a, c, 0.36, f); h.quad(P(a, 1.7, -2.6), P(a, 1.7, -0.6), P(a, 2.35, -0.6), P(a, 2.35, -2.6), C('#27323d'), [-f[1] * Math.sign(a), 0, f[0] * Math.sign(a)]); }
          h.quad(P(1.15 * e, 2.6, -1.5), P(1.15 * e, 2.6, 2.5), P(3.1 * e, 2.15, 2.5), P(3.1 * e, 2.15, -1.5), C(pick(r, ['#a82a22', '#21386b', '#3f6d4f'])), [0, 1, 0]);
          card(sec.tree, P(2.4 * e, 0, 0.6), 3.2, 2.0, facing(i, sd, 0.4), 'chairs' + (r() * 2 | 0), white()); patch(sec.shade, p[0], p[2], f, 3.5, 1.4);
        }
      },
      // food vans with the hatch open towards the track and a short queue
      vans(sd, from, to, off, o, r) {
        for (let q = 0; q < o.n; q++) {
          const s = from + (q + 0.5) * (to - from) / o.n + (r() - 0.5) * 5, i = I(s), p = ground(i, sd, off + 2.5); if (!clear(p[0], p[2], 2.6)) continue;
          const sec = w.secOf(i), f = [t.tx[i], t.tz[i]], P = local(p, f), h = sec.solid, road = facing(i, sd, 0), e = inner(f, road), col = C(['#d9d3c2', '#8c2a22', '#2f5c46', '#e0b23a'][q % 4]), nn = [road[0], 0, road[1]];
          prism(h, P, [-2.5, 2.5], [-2.5, 2.2], 0.4, 2.7, 1.1, col, col); for (const c of [-1.7, 1.7]) wheel(h, P, e * 1.12, c, 0.34, f);
          h.quad(P(e * 1.11, 1.15, -1.8), P(e * 1.11, 1.15, 1.3), P(e * 1.11, 2.15, 1.3), P(e * 1.11, 2.15, -1.8), C('#1a1c20'), nn);
          h.quad(P(e * 1.12, 2.18, -1.85), P(e * 1.12, 2.18, 1.35), P(e * 2.1, 2.55, 1.35), P(e * 2.1, 2.55, -1.85), C('#e9e7df'), [0, 1, 0]);
          h.quad(P(e * 1.12, 1.1, -1.85), P(e * 1.12, 1.1, 1.35), P(e * 1.45, 1.1, 1.35), P(e * 1.45, 1.1, -1.85), C('#8b929b'), [0, 1, 0]);
          card(sec.tree, P(e * 2.0, 0, -0.2), 3.2, 2.0, facing(i, sd, 0.75), 'group' + (r() * 8 | 0), white()); patch(sec.shade, p[0], p[2], f, 2.5, 1.3);
        }
      },
      marquee(sd, from, to, off, o, r) {
        const n2 = o.n || 1, len = (to - from) / n2;
        for (let q = 0; q < n2; q++) {
          const s = from + (q + 0.5) * len, i = I(s), p = ground(i, sd, off + 5.5); if (!clear(p[0], p[2], 6)) continue;
          const sec = w.secOf(i), f = [t.tx[i], t.tz[i]], P = local(p, f), h = sec.solid, road = facing(i, sd, 0), e = inner(f, road), hl = Math.min(10, len / 2 - 0.5), wall = C('#e7e5dc'), roof = C('#f1efe8');
          for (const a of [-5, 5]) h.quad(P(a, -0.3, -hl), P(a, -0.3, hl), P(a, 3, hl), P(a, 3, -hl), a * e > 0 ? wall : wall.map((v) => v * 0.85), [-f[1] * Math.sign(a), 0, f[0] * Math.sign(a)]);
          for (const c of [-hl, hl]) { const nn = [f[0] * Math.sign(c), 0, f[1] * Math.sign(c)]; h.quad(P(-5, -0.3, c), P(5, -0.3, c), P(5, 3, c), P(-5, 3, c), wall, nn); h.quad(P(-5, 3, c), P(5, 3, c), P(0, 5.5, c), P(0, 5.5, c), wall, nn); }
          for (const a of [-1, 1]) h.quad(P(a * 5.3, 2.85, -hl - 0.3), P(a * 5.3, 2.85, hl + 0.3), P(0, 5.55, hl + 0.3), P(0, 5.55, -hl - 0.3), roof, [-f[1] * a * 0.45, 0.89, f[0] * a * 0.45]);
          // dark doorways along the side that faces the track
          for (let c = -hl + 1.2; c < hl - 2; c += 4) h.quad(P(e * 5.02, 0, c), P(e * 5.02, 0, c + 2), P(e * 5.02, 2.4, c + 2), P(e * 5.02, 2.4, c), C('#4a4d52'), [road[0], 0, road[1]]);
          card(sec.tree, P(e * 6.2, 0, (r() - 0.5) * hl), 3.2, 2.0, facing(i, sd, 0.6), 'group' + (r() * 8 | 0), white()); patch(sec.shade, p[0], p[2], f, hl, 5.3);
        }
      },
      // a yellow telehandler with its boom up
      tractor(sd, s, to, off, o, r) {
        if (low && t.def.oval) return;
        const i = I(s), p = ground(i, sd, off + 1.6); if (!clear(p[0], p[2], 1.2)) return;
        const sec = w.secOf(i), a = r() - 0.5, f = [t.tx[i] * Math.cos(a) - t.tz[i] * Math.sin(a), t.tz[i] * Math.cos(a) + t.tx[i] * Math.sin(a)], P = local(p, f), h = sec.solid, y = C('#d9a81c'), dk = C('#22252a');
        prism(h, P, [-2.45, 2.0], [-2.35, 1.8], 0.65, 1.45, 0.85, y, y); prism(h, P, [-0.9, 0.7], [-0.75, 0.45], 1.45, 2.5, 0.55, C('#2a3540'), y);
        for (const u of [-1.02, 1.02]) for (const c of [-1.55, 1.3]) { wheel(h, P, u * 1.13, c, 0.66, f); prism(h, P, [c - 0.46, c + 0.46], [c - 0.46, c + 0.46], 0.2, 1.12, 0.14, dk, dk); wheel(h, P, u * 1.14, c, 0.24, f); }
        prism(h, (u, v, c) => P(u - 0.55, v, c), [-2.2, -1.8], [1.9, 2.3], 1.45, 3.3, 0.17, y, y); prism(h, (u, v, c) => P(u - 0.55, v, c), [1.95, 2.35], [1.95, 2.35], 2.55, 3.35, 0.14, dk, dk);
        prism(h, (u, v, c) => P(u - 0.55, v, c), [2.2, 3.2], [2.2, 3.2], 2.45, 2.57, 0.5, dk, dk); patch(sec.shade, p[0], p[2], f, 2.3, 1.2);
      },
      // a scaffold camera tower with white canvas round the top
      tower(sd, s, to, off, o, r) {
        const i = I(s), p = ground(i, sd, off + 1.4); if (!clear(p[0], p[2], 1.3)) return;
        const sec = w.secOf(i), f = [t.tx[i], t.tz[i]], P = local(p, f), h = sec.solid, steel = C('#8b929b'), road = facing(i, sd, 0);
        for (const a of [-1.2, 1.2]) for (const c of [-1.2, 1.2]) box(sec, P(a, -0.3, c), 0.06, 8.4, 0.06, f, steel);
        for (const [a0, c0, a1, c1] of [[-1.2, -1.2, 1.2, -1.2], [1.2, -1.2, 1.2, 1.2], [1.2, 1.2, -1.2, 1.2], [-1.2, 1.2, -1.2, -1.2]]) { const nn = [-f[1] * (a0 + a1) / 2.4 + f[0] * (c0 + c1) / 2.4, 0, f[0] * (a0 + a1) / 2.4 + f[1] * (c0 + c1) / 2.4]; for (let k = 0; k < 3; k++) { const y0 = k * 2.3, y1 = y0 + 2.3, u = k % 2 ? [a1, c1, a0, c0] : [a0, c0, a1, c1]; h.quad(P(u[0], y0, u[1]), P(u[0], y0 + 0.08, u[1]), P(u[2], y1, u[3]), P(u[2], y1 - 0.08, u[3]), steel, nn); h.quad(P(a0, y1, c0), P(a1, y1, c1), P(a1, y1 + 0.06, c1), P(a0, y1 + 0.06, c0), steel, nn); }
          h.quad(P(a0, 7.1, c0), P(a1, 7.1, c1), P(a1, 8.0, c1), P(a0, 8.0, c0), C('#e9e7df'), nn); }
        box(sec, P(0, 6.95, 0), 1.3, 0.15, 1.3, f, steel, C('#6d5a44'));
        const fc = facing(i, sd, 0.7); card(sec.tree, P(inner(f, road) * 0.5, 7.1, 0), 1.6, 2.0, fc, 'cameraman', white()); patch(sec.shade, p[0], p[2], f, 1.6, 1.6);
      },
      // a big screen on a trailer, facing back up the road
      screen(sd, s, to, off, o, r) {
        if (low && t.def.oval) return;
        const i = I(s), p = ground(i, sd, off + 2); if (!clear(p[0], p[2], 4)) return;
        const sec = w.secOf(i), f = facing(i, sd, 1.15), side = [-f[1], f[0]], P = local(p, f), h = sec.solid, dk = C('#17191d');
        box(sec, P(0, 0.5, 0), 3.0, 0.8, 1.3, f, C('#3a3e45')); for (const a of [-2.4, 2.4]) { box(sec, P(a, 1.3, -0.3), 0.18, 4.3, 0.18, f, dk); wheel(h, (u, v, c) => [p[0] + f[0] * u - side[0] * c, p[1] + v, p[2] + f[1] * u - side[1] * c], 1.35, a * 0.7, 0.5, [side[0], side[1]]); }
        box(sec, P(0, 5.5, -0.3), 4.25, 4.95, 0.2, f, dk);
        const nn = [f[0], 0, f[1]], U = w.cell('screen'); sec.tree.quad(P(4.0, 5.75, -0.06), P(-4.0, 5.75, -0.06), P(-4.0, 10.2, -0.06), P(4.0, 10.2, -0.06), [1.25 * li, 1.25 * li, 1.25 * li], nn, U); patch(sec.shade, p[0], p[2], side, 3.2, 1.5);
      },
      // round hay bales lying in the field
      bales(sd, from, to, off, o, r) {
        for (let q = 0; q < o.n; q++) {
          const i = I(lerp(from, to, r())), p = ground(i, sd, off + Math.pow(r(), 1.4) * o.deep); if (!clear(p[0], p[2], 1.5)) continue;
          const sec = w.secOf(i), a = r() * PI, f = [Math.cos(a), Math.sin(a)], P = local(p, f), h = sec.solid, straw = C('#b79a55'), end = C('#8f7640'), R = 0.75, at = (k, c) => P(Math.cos(k / 8 * TAU) * R, R - 0.06 + Math.sin(k / 8 * TAU) * R, c);
          for (let k = 0; k < 8; k++) { const m = (k + 0.5) / 8 * TAU; h.quad(at(k, -0.6), at(k + 1, -0.6), at(k + 1, 0.6), at(k, 0.6), straw.map((v) => v * (k % 2 ? 0.93 : 1.04)), [-f[1] * Math.cos(m), Math.sin(m), f[0] * Math.cos(m)]); }
          for (const c of [-0.6, 0.6]) for (let k = 0; k < 8; k += 2) h.quad(P(0, R - 0.06, c), at(k, c), at(k + 1, c), at(k + 2, c), end, [f[0] * Math.sign(c), 0, f[1] * Math.sign(c)]);
          patch(sec.shade, p[0], p[2], f, 0.7, 0.8);
        }
      },
      // tall grey masts with two horn speakers
      poles(sd, from, to, off, o, r) {
        if (low && t.def.oval) return;
        for (let s = from; s <= to; s += 30) {
          const i = I(s), p = ground(i, sd, off), sec = w.secOf(i), f = [t.tx[i], t.tz[i]], road = facing(i, sd, 0), P = local(p, f), c = C('#7b838b');
          box(sec, p, 0.07, 9, 0.07, f, c);
          if (!low) for (const q of [-1, 1]) { const at = (u, y, v) => [p[0] + f[0] * q * u + road[0] * v, p[1] + y, p[2] + f[1] * q * u + road[1] * v], A = at(0.08, 7.5, 0), h = sec.solid, col = C('#c9cdd0'), m = [at(0.62, 7.78, 0), at(0.62, 7.5, 0.28), at(0.62, 7.22, 0), at(0.62, 7.5, -0.28)]; for (let k = 0; k < 4; k++) h.quad(A, m[k], m[(k + 1) % 4], A, col.map((v) => v * (1 - k * 0.1)), [f[0] * q * 0.5, k < 2 ? 0.6 : -0.6, f[1] * q * 0.5]); h.quad(m[0], m[1], m[2], m[3], C('#7d838a'), [f[0] * q, 0, f[1] * q]); }
        }
      },
      // red and white snow poles, left out on the inside of bends
      stakes(sd, from, to, off, o) {
        for (let s = from; s <= to; s += o.every * (low ? 2 : 1)) {
          const i = I(s); if (t.k[i] * sd > 1 / 200) continue; const p = ground(i, sd, off), sec = w.secOf(i), nn = facing(i, sd, 0.6), x = -nn[1] * 0.05, z = nn[0] * 0.05;
          for (let k = 0; k < 3; k++) { const y0 = p[1] - 0.1 + k * 0.75, y1 = y0 + 0.75; sec.solid.quad([p[0] - x, y0, p[2] - z], [p[0] + x, y0, p[2] + z], [p[0] + x, y1, p[2] + z], [p[0] - x, y1, p[2] - z], C(k % 2 ? '#f0eee6' : '#c4281e'), [nn[0], 0.2, nn[1]]); }
        }
      },
      // bare rock on the uphill side: one connected face pushed about by noise, stepping back in ledges, a painted rock
      // picture over it, scree at the foot, spruces and grass along the top
      cliff(sd, from, to, off, o, r) {
        const nz = w.noise, ds = t.ds, NC = Math.ceil((to - from) / (low ? 3.2 : 0.95)), NR = low ? 3 : 10, h = new kit.Heap();
        if (!w.M.rock) {
          const g = kit.canvas(512, 512), q = MK.rand(57), TONE = ['#8b867b', '#7d786e', '#99927f', '#6f6b63'], wave = (x, p) => Math.sin(x / 512 * TAU * 2 + p) * 7 + Math.sin(x / 512 * TAU * 5 + p * 3) * 5 + Math.sin(x / 512 * TAU * 13 + p * 7) * 2.5;
          const layers = []; for (let y = 0; y < 512;) { let t2 = 22 + q() * 38 | 0; if (512 - y - t2 < 22) t2 = 512 - y; layers.push([y, t2, TONE[q() * 4 | 0], q() * TAU]); y += t2; }
          const edge = (l) => layers[l % layers.length], line = (y, p, col, wide) => { for (const dy of [-512, 0, 512]) { g.strokeStyle = col; g.lineWidth = wide; g.beginPath(); for (let x = 0; x <= 512; x += 8) g[x ? 'lineTo' : 'moveTo'](x, y + dy + wave(x, p)); g.stroke(); } };
          g.fillStyle = TONE[0]; g.fillRect(0, 0, 512, 512);
          layers.forEach(([y, t2, col, p], l) => { const nx = edge(l + 1); for (const dy of [-512, 0, 512]) { g.fillStyle = col; g.beginPath(); for (let x = 0; x <= 512; x += 8) g[x ? 'lineTo' : 'moveTo'](x, y + dy + wave(x, p)); for (let x = 512; x >= 0; x -= 8) g.lineTo(x, y + t2 + dy + wave(x, nx[3]) + 1); g.fill(); } });
          for (let i = 0; i < 2600; i++) { g.fillStyle = q() < 0.5 ? 'rgba(40,36,30,' + q() * 0.22 + ')' : 'rgba(240,234,215,' + q() * 0.18 + ')'; g.fillRect(q() * 512, q() * 512, 1 + q() * 4, 1 + q() * 3); }
          for (const [y, t2, , p] of layers) { line(y + 4, p, 'rgba(48,44,38,0.55)', 3); line(y + 1, p, 'rgba(232,226,208,0.32)', 2);
            for (let k = 0; k < 9; k++) { const x = q() * 500 + 6, y0 = y + 6 + wave(x, p), len = (t2 - 10) * (0.4 + q() * 0.6); g.strokeStyle = 'rgba(45,40,34,' + (0.35 + q() * 0.35) + ')'; g.lineWidth = 1 + q() * 1.6; g.beginPath(); g.moveTo(x, y0); g.lineTo(x + q() * 6 - 3, y0 + len * 0.5); g.lineTo(x + q() * 8 - 4, y0 + len); g.stroke(); } }
          for (let i = 0; i < 26; i++) { const x = 20 + q() * 470, y = 20 + q() * 470, col = q() < 0.5 ? '176,146,62' : '122,136,104'; for (let k = 0; k < 22; k++) { g.fillStyle = 'rgba(' + col + ',' + (0.15 + q() * 0.3) + ')'; g.beginPath(); g.arc(x + (q() - 0.5) * 26, y + (q() - 0.5) * 16, 1 + q() * 3.5, 0, TAU); g.fill(); } }
          const map = kit.tex(g); w.M.rock = new T.MeshLambertMaterial({ vertexColors: true, map }); w.own.push(map, w.M.rock);
        }
        const place = (s, dep, y) => { const f = s / ds, i0 = Math.floor(f), u = f - i0, a = ground(((i0 % n) + n) % n, sd, off + dep), b = ground((((i0 + 1) % n) + n) % n, sd, off + dep); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + y, lerp(a[2], b[2], u)]; };
        const fade = (s) => smooth(from, from + 14, s) * (1 - smooth(to - 14, to, s)), tall = (s) => fade(s) * (6.4 + nz(s / 23, 5, 0.3) * 1.6) + 0.2;
        // how far back the face stands at height y: rough in three sizes, and back a step every 2 to 3 m
        const rough = (s, y) => clamp(nz(s / 12, y / 12, sd * 3.1) * 1.8 + nz(s / 4, y / 4, 7.7) * 0.95 + nz(s / 1.2, y / 1.2, 13.3) * 0.28, -1.5, 1.5);
        const depth = (s, y) => { let d = 0.5 + rough(s, y); for (let k = 1; k <= 3; k++) { const at = k * 2.4 + nz(s / 9, k * 3.7, 2.2) * 0.9; d += (0.6 + nz(s / 15, k * 9.1, 4) * 0.25) * smooth(at - 0.2, at + 0.15, y); } return Math.max(-1.3, d); };
        const P = [], D = [];
        for (let c = 0; c <= NC; c++) { const s = lerp(from, to, c / NC), hi = tall(s), col = [], dc = []; for (let k = 0; k <= NR; k++) { const y = hi * k / NR + (k === NR ? nz(s / 2.3, 1.5, 8) * 0.6 * fade(s) : 0), d = depth(s, y); col.push(place(s, d, k ? y : -0.4)); dc.push(d); } P.push(col); D.push(dc); }
        const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], ids = P.map((col, c) => col.map((p, k) => {
          const s = lerp(from, to, c / NC), i = I(s), u = sub(P[Math.min(NC, c + 1)][k], P[Math.max(0, c - 1)][k]), v = sub(col[Math.min(NR, k + 1)], col[Math.max(0, k - 1)]);
          let m = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = (Math.hypot(...m) || 1) * (m[0] * -sd * t.tz[i] + m[2] * sd * t.tx[i] + m[1] * 0.3 < 0 ? -1 : 1); m = m.map((q) => q / l);
          const y = tall(s) * k / NR, shade = clamp(0.84 - rough(s, y) * 0.26, 0.6, 1.02) * (y < 0.8 ? 0.8 + y * 0.25 : 1) * (sd < 0 ? 0.86 : 1) * li;
          return h.v(p, m, [shade, shade, shade], s / 8, (y + D[c][k] * 0.7) / 8);
        }));
        for (let c = 0; c < NC; c++) for (let k = 0; k < NR; k++) { h.tri(ids[c][k], ids[c + 1][k], ids[c + 1][k + 1]); h.tri(ids[c][k], ids[c + 1][k + 1], ids[c][k + 1]); }
        const mesh = h.mesh(w.M.rock); mesh.receiveShadow = !low; w.own.push(mesh.geometry); w.scene.add(mesh);
        // the grassy top, running back down into the hill
        const back = (c) => { const s = lerp(from, to, c / NC), d = D[c][NR], hi = tall(s), top = P[c][NR]; return low ? [top, place(s, d + 4, hi * 0.5), place(s, d + 8, -0.6)] : [top, place(s, d + 1.6, hi + 0.35), place(s, d + 4.5, hi * 0.45), place(s, d + 8, -0.6)]; };
        for (let c = 0, a = back(0); c < NC; c++) { const b = back(c + 1), sec = w.secOf(I(lerp(from, to, c / NC))); for (let k = 0; k < a.length - 1; k++) sec.grass.quad(a[k], b[k], b[k + 1], a[k + 1], w.gcol(a[k][0], a[k][2]), [0, 1, 0]); a = b; }
        // ragged tufts over the edge
        if (!low) for (let c = 1; c < NC; c++) { if (r() < 0.55) continue; const i = I(lerp(from, to, c / NC)), p = P[c][NR], out = facing(i, sd, (r() - 0.5) * 0.8), wd = 0.6 + r() * 0.6; const U = w.cell('grass'), du = (U[2] - U[0]) / 9, u0 = U[0] + du * (r() * 8 | 0), x = p[0] + out[0] * 0.3, z = p[2] + out[1] * 0.3, rx = out[1] * wd / 2, rz = -out[0] * wd / 2, top = p[1] + 0.04, low2 = top - 0.35 - r() * 0.45, tip = C('#d0e08c'), root = C('#b4c670');
          // upside down, so the blades hang
          quad2(w.secOf(i).tree, [x - rx, low2, z - rz], [x + rx, low2, z + rz], [x + rx, top, z + rz], [x - rx, top, z - rz], tip, root, [out[0], 0, out[1]], [u0, U[3], u0 + du, U[1]]); }
        // spruces set back from the edge, bushes between them
        for (let s = from + 9; s < to - 7; s += low ? 14 : 5 + r() * 4) { const i = I(s), hi = tall(s), d = depth(s, hi) + 1.2 + r() * 2, p = place(s, d, 0); w.plant(p[0], p[2], i, false, r, { kind: 'pine', size: (2.2 + r() * 3.6) / w.tall.pine, y: p[1] + hi, shade: false }); if (!low) { const q = place(s + 3, d - 0.5, 0); w.plant(q[0], q[2], i, false, r, { kind: 'hawthorn', size: (0.8 + r() * 0.8) / w.tall.hawthorn, y: q[1] + tall(s + 3), shade: false }); } }
        if (low) return;
        // scree at the foot, with loose stones
        const grit = C('#9a948a'), stones = [1, 2].map((i) => MK.rock(i, { w: 0.9, h: 0.6, d: 0.8, c: '#80796e', lite: true })), M = new T.Matrix4(), Q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
        const slope = (s) => { const hi = Math.min(1.5, tall(s) * 0.5) * (0.8 + nz(s / 5, 3, 3) * 0.35), d = depth(s, hi); return [place(s, Math.max(-1.6, d - 1.9), -0.15), place(s, d + 0.15, hi)]; };
        for (let s = from, a = slope(from); s < to; s += 2.4) { const e = Math.min(to, s + 2.4), b = slope(e), i = I(s), sec = w.secOf(i), nn = [-sd * t.tz[i] * 0.6, 0.8, sd * t.tx[i] * 0.6], V = [a[0], b[0], b[1], a[1]], id = V.map((p) => sec.gravel.v(p, nn, grit, p[0] / 3, p[2] / 3)); sec.gravel.tri(id[0], id[1], id[2]); sec.gravel.tri(id[0], id[2], id[3]); a = b;
          if (r() < 0.6) { const p = place(s + r() * 2, Math.max(-1.35, depth(s, 0.5) - 1.5 - r() * 0.4), 0), k = 0.35 + r() * 0.5; M.compose(new T.Vector3(p[0], p[1] - 0.08, p[2]), Q.setFromAxisAngle(up, r() * TAU), new T.Vector3(k, k, k)); sec.solid.geo(stones[r() * 2 | 0], M); } }
      },
      rocks(sd, from, to, off, o, r) {
        const rk = [1, 2, 3].map((i) => MK.rock(i, { w: 2.6, h: 1.8, d: 2.2, c: '#8f877a', lite: true })), M = new T.Matrix4(), Q = new T.Quaternion(), up = new T.Vector3(0, 1, 0);
        for (let q = 0; q < o.n; q++) { const i = I(lerp(from, to, (q + r()) / o.n)), p = ground(i, sd, off + 1 + r() * o.deep), k = 0.5 + r() * 0.9; if (!clear(p[0], p[2], 0.8)) continue; M.compose(new T.Vector3(p[0], p[1] - 0.35, p[2]), Q.setFromAxisAngle(up, r() * TAU), new T.Vector3(k, k, k)); w.secOf(i).solid.geo(rk[q % 3], M); }
      },
      // tall sand hills: overlapping humps, steep towards the road, with fans of marram grass thick on the crests
      dunes(sd, from, to, off, o, r) {
        const humps = []; for (let s = from; s < to; s += 4 + r() * 2.5) humps.push([s, 3 + r() * 1.5, 2.5 + r() * 2, o.deep * (0.28 + r() * 0.3)]);
        const sun = w.sdir, pale = C('#e0d0a4'), dark = C('#bda97c'); let prev = null;
        for (let s = from; ; s += low ? 6 : 2.5) {
          const ss = Math.min(s, to), i = I(ss), e = smooth(from, from + 9, ss) * (1 - smooth(to - 9, to, ss));
          let h = 0.6, at = o.deep * 0.4, sum = 0, wsum = 0.001;
          for (const [c, half, hi, back] of humps) { const d = Math.abs(ss - c) / (half + 0.8); if (d >= 1) continue; const q = Math.cos(d * PI / 2); h = Math.max(h, hi * (0.35 + 0.65 * q)); sum += back * q; wsum += q; }
          if (wsum > 0.05) at = sum / wsum; h *= e;
          const row = [[0, -0.12], [at * 0.55, h * 0.55], [at, h], [at + (o.deep - at) * 0.5, h * 0.55], [o.deep, -0.3]].map(([b, y]) => { const p = ground(i, sd, off + b); p[1] += y; return p; });
          if (prev) { const sec = w.secOf(i), road = [sd * t.tz[i], -sd * t.tx[i]];
            for (let k = 0; k < 4; k++) { const side = k < 2 ? 1 : -1, n3 = [road[0] * side * (k === 1 ? 0.35 : 0.55), 0.82, road[1] * side * (k === 1 ? 0.35 : 0.55)], col = n3[0] * sun[0] + n3[2] * sun[2] > 0 ? pale : dark, v = sec.grass.p.length / 3; sec.grass.quad(prev[k], row[k], row[k + 1], prev[k + 1], col, n3); for (let q = 0; q < 4; q++) { sec.grass.u[(v + q) * 2] = sec.grass.p[(v + q) * 3] / 5; sec.grass.u[(v + q) * 2 + 1] = sec.grass.p[(v + q) * 3 + 2] / 5; } } }
          // tufts: four in five on the crest, the rest down the slope
          for (let q = 0; q < (low ? 2 : 3) && e > 0.3; q++) { const k = r() < 0.8 ? 2 : 1, a = row[k], b = row[k - 1], u = r() * (k === 2 ? 0.25 : 0.9), p = [lerp(a[0], b[0], u) + (r() - 0.5) * 2, lerp(a[1], b[1], u) - 0.2, lerp(a[2], b[2], u) + (r() - 0.5) * 2]; if (!clear(p[0], p[2], 0.4)) continue; const size = 0.9 + r() * 0.4; card(w.secOf(i).tree, p, size * 1.25, size, facing(i, sd, 0.3 + r() * 0.7), 'own0', white(), C('#ffffff', 0.78)); }
          prev = row; if (ss >= to) break;
        }
      },
      gorse(sd, from, to, off, o, r) {
        for (let q = 0; q < o.n * (low ? 2 : 4); q++) { const i = I(lerp(from, to, r())), p = ground(i, sd, off + Math.pow(r(), 1.5) * o.deep); if (!clear(p[0], p[2], 1)) continue; const h = 0.6 + r() * 0.45; card(w.secOf(i).tree, [p[0], p[1] - 0.12, p[2]], h * 2, h, facing(i, sd, 0.2 + r()), 'bush' + (r() * 4 | 0), C('#ffffff', 0.95 + r() * 0.15), C('#ffffff', 0.7)); }
      },
      // a thicket of thin green canes with leaves at the top
      bamboo(sd, from, to, off, o, r) {
        for (let q = 0; q < (to - from) * o.deep / (low ? 6 : 2.6); q++) {
          const i = I(lerp(from, to, r())), back = off + r() * o.deep, p = ground(i, sd, back); if (!clear(p[0], p[2], 0.5)) continue;
          const nn = facing(i, sd, 0.5), h = 5 + r() * 3, lean = (r() - 0.5) * 0.7, x = -nn[1] * 0.06, z = nn[0] * 0.06, c = C(pick(r, ['#6f8a3a', '#85993f', '#5c7a36']));
          w.secOf(i).solid.quad([p[0] - x, p[1] - 0.2, p[2] - z], [p[0] + x, p[1] - 0.2, p[2] + z], [p[0] + x + lean, p[1] + h, p[2] + z], [p[0] - x + lean, p[1] + h, p[2] - z], c, [nn[0], 0.2, nn[1]]);
          if (q % 2) card(w.secOf(i).tree, [p[0] + lean * 0.8, p[1] + h - 2.2, p[2]], 2.2, 2.6, nn, 'flowers', C('#9ab85a'), C('#c8dc7a'));
        }
      },
      // stone lanterns at the roadside and strings of red paper ones above
      lanterns(sd, from, to, off, o) {
        for (let s = from; s <= to; s += o.every) {
          const i = I(s), p = ground(i, sd, off), sec = w.secOf(i), f = [t.tx[i], t.tz[i]], stone = C('#9a958a');
          box(sec, p, 0.16, 0.9, 0.16, f, stone); box(sec, [p[0], p[1] + 0.9, p[2]], 0.34, 0.14, 0.34, f, stone); box(sec, [p[0], p[1] + 1.04, p[2]], 0.22, 0.4, 0.22, f, [3.2, 2.2, 0.9]); box(sec, [p[0], p[1] + 1.44, p[2]], 0.42, 0.16, 0.42, f, stone);
          if (s + o.every > to) continue;
          const q = ground(I(s + o.every), sd, off), at = (u, y) => [lerp(p[0], q[0], u), lerp(p[1], q[1], u) + y - Math.sin(u * PI) * 0.35, lerp(p[2], q[2], u)];
          box(sec, p, 0.05, 3.6, 0.05, f, C('#3a342c'));
          for (let k = 0; k < 4; k++) sec.solid.quad(at(k / 4, 3.6), at((k + 1) / 4, 3.6), at((k + 1) / 4, 3.63), at(k / 4, 3.63), C('#2a2622'), [-sd * t.tz[i], 0, sd * t.tx[i]]);
          for (const u of [0.2, 0.5, 0.8]) box(sec, at(u, 3.14), 0.17, 0.42, 0.17, f, [2.6, 0.55, 0.3], C('#2a2622'));
        }
      },
      // light masts high above an oval, outside it
      masts(sd, from, to, off, o) {
        for (let s = from + 40; s < to; s += o.every * (low ? 2 : 1)) {
          const i = I(s), p = ground(i, sd, off); if (!clear(p[0], p[2], 2)) continue;
          const sec = w.secOf(i), f = [t.tx[i], t.tz[i]], road = facing(i, sd, 0), P = local(p, road), dk = C('#2c2f35');
          box(sec, p, 0.32, 27, 0.32, f, C('#6b7078')); const h = sec.solid, nn = [road[0], 0, road[1]];
          h.quad(P(-2.6, 26.2, 0.4), P(2.6, 26.2, 0.4), P(2.6, 28.4, 0.4), P(-2.6, 28.4, 0.4), dk, nn);
          for (let k = 0; k < 8; k++) { const a = -2.3 + (k % 4) * 1.2, y = 26.5 + (k >> 2) * 0.95; h.quad(P(a, y, 0.45), P(a + 0.95, y, 0.45), P(a + 0.95, y + 0.65, 0.45), P(a, y + 0.65, 0.45), [2.8, 2.5, 1.9], nn); }
        }
      },
      // yachts moored stern on along the quay, masts over the wall
      yachts(sd, from, to, off, o, r) {
        if (low) return;
        for (let s = from + 3; s < to; s += low ? 35 : 7) {
          const i = I(s), len = 6 + r() * 5, a = w.at(i, (W(sd)[i] + 2) * sd), out = facing(i, sd, 0), f = [-out[0], -out[1]]; let d = 0; while (w.pl.sea && d < off + 30 && w.pl.sea(a[0] + f[0] * d, a[2] + f[1] * d) < 2) d += 3; const x = a[0] + f[0] * (d + len), z = a[2] + f[1] * (d + len), y = (w.pl.seaY || 0) - 0.2;
          if (!w.pl.sea || w.pl.sea(x, z) < 2) continue;
          const sec = w.secOf(i), P = local([x, y, z], f), h = sec.solid, white2 = C('#f3f2ec'), hull = C(r() < 0.7 ? '#f3f2ec' : '#22365c'), bw = len * 0.24;
          prism(h, P, [-len * 0.92, len * 0.55], [-len, len * 0.8], 0, 1.5, bw, hull, white2); prism(h, P, [len * 0.55, len * 0.6], [len * 0.8, len * 1.04], 0, 1.5, bw * 0.8, hull, white2, 0.15);
          if (r() < 0.5) { prism(h, P, [-len * 0.5, len * 0.25], [-len * 0.45, len * 0.05], 1.5, 2.8, bw * 0.75, C('#27323d'), white2); prism(h, P, [-len * 0.4, len * 0.05], [-len * 0.38, -len * 0.08], 2.8, 3.6, bw * 0.55, white2, white2); }
          else { prism(h, P, [-len * 0.45, len * 0.2], [-len * 0.38, len * 0.08], 1.5, 2.1, bw * 0.6, white2, white2); const mh = 12 + r() * 6; box(sec, P(0, 1.5, 0), 0.09, mh, 0.09, f, C('#d9dde0')); h.quad(P(0, 3, 0), P(0, 3.3, -len * 0.8), P(0, 3.45, -len * 0.8), P(0, 3.15, 0), white2, [f[1], 0, -f[0]]); }
        }
      },
      // iron street lamps and planters of pink flowers
      lamps(sd, from, to, off, o, r) {
        if (low) return;
        for (let s = from; s <= to; s += low ? 50 : 25) {
          const i = I(s), p = ground(i, sd, off), sec = w.secOf(i), f = [t.tx[i], t.tz[i]], road = facing(i, sd, 0), P = local(p, road), iron = C('#24272c');
          box(sec, p, 0.07, 5, 0.07, f, iron); box(sec, P(0, 4.85, 0.3), 0.06, 0.06, 0.4, road, iron); box(sec, P(0, 4.55, 0.65), 0.18, 0.34, 0.18, road, [2.2, 2.0, 1.5], iron);
          const q = ground(I(s + 6), sd, off + 0.1); if (low) continue; box(sec, q, 0.3, 0.6, 1.0, f, C('#a9755a')); card(sec.tree, [q[0], q[1] + 0.45, q[2]], 2.0, 0.65, road, 'bush' + (r() * 4 | 0), [1.7 * li, 0.75 * li, 1.05 * li]);
        }
      },
      // a lit row of shop windows along a barrier, with a dim storey above
      shops(sd, from, to, off, o, r) {
        pieces(from, to, low ? 12 : 6, (i0, i1) => {
          const sec = w.secOf(i0), at = (i, y, o2) => { const p = w.at(i, (W(sd)[i] + 1.6 - (o2 || 0)) * sd); p[1] += y; return p; }, nn = [-sd * t.tz[i0], 0, sd * t.tx[i0]], h = sec.solid, warm = pick(r, [[1.7, 1.1, 0.5], [1.3, 1.15, 0.8], [0.6, 0.9, 1.2]]), mix2 = (u, y, o2) => { const a = at(i0, y, o2), b = at(i1, y, o2); return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)]; };
          h.quad(mix2(0, -0.2), mix2(1, -0.2), mix2(1, 4), mix2(0, 4), C('#262a33'), nn);
          for (const [u0, u1] of low ? [[0.07, 0.93]] : [[0.07, 0.46], [0.54, 0.93]]) {
            const P = [mix2(u0, 0.5, 0.04), mix2(u1, 0.5, 0.04), mix2(u1, 2.9, 0.04), mix2(u0, 2.9, 0.04)];
            if (!w.M.shop) { h.quad(P[0], P[1], P[2], P[3], warm, nn); continue; }
            // painted shopfronts: cell 1 is the teal one, cell 3 is shut for the night
            const q = r(), k = q < 0.2 ? 3 : q < 0.45 ? 1 : [0, 2, 4][r() * 3 | 0]; sec.shop.quad(P[0], P[1], P[2], P[3], [1, 1, 1], nn, [k / 5 + 0.002, 0, (k + 1) / 5 - 0.002, 1]);
          }
          if (low) return;
          h.quad(mix2(0.04, 3.05, 0.5), mix2(0.96, 3.05, 0.5), mix2(0.96, 3.4, 0.04), mix2(0.04, 3.4, 0.04), C(pick(r, ['#8c2a3a', '#1f5c66', '#5a3a78', '#8a5a20'])), [nn[0] * 0.5, 0.8, nn[2] * 0.5]);
          if (r() < 0.35) { const u = 0.15 + r() * 0.6, neon = pick(r, [[0.2, 3.4, 3.0], [3.4, 0.3, 2.4], [3.6, 2.0, 0.2]]); h.quad(mix2(u, 4.45, 0.05), mix2(u + 0.22, 4.45, 0.05), mix2(u + 0.22, 4.75, 0.05), mix2(u, 4.75, 0.05), neon, nn); h.quad(mix2(u + 0.04, 5.15, 0.06), mix2(u + 0.17, 5.15, 0.06), mix2(u + 0.17, 5.45, 0.06), mix2(u + 0.04, 5.45, 0.06), neon, nn); h.quad(mix2(u - 0.03, 4.1, 0), mix2(u + 0.25, 4.1, 0), mix2(u + 0.25, 5.8, 0), mix2(u - 0.03, 5.8, 0), C('#1a1d25'), nn); }
        });
      },
      // a lighting truss over the road
      truss(sd, s) {
        if (low && (this.count = (this.count || 0) + 1) % 3 !== 1) return;
        const i = I(s), a = w.at(i, t.wl[i] + 0.9), b = w.at(i, -t.wr[i] - 0.9), y = Math.max(a[1], b[1], w.at(i, 0)[1]) + 6.4, f = [t.tx[i], t.tz[i]], mx = (a[0] + b[0]) / 2, mz = (a[2] + b[2]) / 2, half = Math.hypot(a[0] - b[0], a[2] - b[2]) / 2, sec = w.secOf(i), steel = C('#5a626c'), rt = [-f[1], f[0]];
        for (const p of [a, b]) box(sec, [p[0], p[1] - 0.3, p[2]], 0.16, y - p[1] + 0.9, 0.16, f, steel);
        for (const dy of [0, 0.6]) sec.solid.box(mx, y + dy, mz, half, 0.09, 0.12, f, steel);
        for (let u = -half + 1.2; u < half - 0.6; u += low ? 4.8 : 2.4) { const x = mx + rt[0] * u, z = mz + rt[1] * u; sec.solid.box(x, y + 0.08, z, 0.05, 0.55, 0.05, f, steel); sec.solid.box(x, y - 0.24, z, 0.34, 0.24, 0.2, f, [5, 5.2, 5.6]); }
      },
      // two groups of people on the footbridge that world.js puts up from PLACES
      bridge(sd, s, to, off, o, r) {
        if (!(w.pl.bridge || []).some((f) => Math.abs(f * t.L - s) < 10)) return; // no deck, no people in the air
        const i = I(s), a = w.at(i, t.wl[i] + 1.2), b = w.at(i, -t.wr[i] - 1.2), y = Math.max(a[1], b[1], w.at(i, 0)[1]) + 6.0, f = [-t.tx[i], -t.tz[i]];
        for (const lat of [-7.5, -3.5, 3.5, 8]) { const p = w.at(i, lat + (r() - 0.5)); p[1] = y; card(w.secOf(i).tree, p, r() < 0.5 ? 3.2 : -3.2, 2.0, f, 'group' + (r() * 8 | 0), white()); }
      }
    };

    // a soft band thrown over the road by a tree on side sd: across it in four steps, paler at both edges
    function shadeAcross(i, s, sd) {
      const dx = -w.sdir[0], dz = -w.sdir[2], across = sd * (dx * t.tz[i] - dz * t.tx[i]) * -1; if (across < 0.2) return;
      const h = w.secOf(i).shade, hw = t.hw[i], run = (dx * t.tx[i] + dz * t.tz[i]) / across * 0.6, U = [0.12, 0.42, 0.5, 0.5, 0.2], n2 = [0, 1, 0], one = [1, 1, 1];
      const P = (k, along) => { const lat = hw - k * hw / 2, p = w.at(I(s + (hw - lat) * run + along), lat * sd, 0.025); return p; };
      for (let k = 0; k < 4; k++) for (const [e0, e1, v0, v1] of [[-2.1, 0, 0.01, 0.23], [0, 2.1, 0.23, 0.01]]) { const A = h.v(P(k, e0), n2, one, U[k], v0), B = h.v(P(k + 1, e0), n2, one, U[k + 1], v0), Cc = h.v(P(k + 1, e1), n2, one, U[k + 1], v1), D = h.v(P(k, e1), n2, one, U[k], v1); h.tri(A, B, Cc); h.tri(A, Cc, D); }
    }

    /* what belongs to one circuit only */
    var EXTRA = {
      tern() {
        const h = w.secOf(0).solid, r = MK.rand(61), sea = w.pl.sea, y = w.pl.seaY + 0.06, [x0, x1, z0, z1] = w.box, foam = [1.5, 1.55, 1.6];
        // a broken white line where the sea meets the sand
        for (let x = x0 - 60; x < x1 + 60; x += 7) for (let z = z0 - 160; z < z1 + 60; z += 7) { if (Math.abs(sea(x, z)) > 3.5 || r() < 0.4) continue; const gx = sea(x + 2, z) - sea(x - 2, z), gz = sea(x, z + 2) - sea(x, z - 2), l = Math.hypot(gx, gz) || 1, ax = -gz / l * 3.4, az = gx / l * 3.4, bx = gx / l * 0.7, bz = gz / l * 0.7; if (w.near(x, z) < t.def.wall + 1) continue; h.quad([x - ax - bx, y, z - az - bz], [x + ax - bx, y, z + az - bz], [x + ax + bx, y, z + az + bz], [x - ax + bx, y, z - az + bz], foam, [0, 1, 0]); }
        for (let k = 0, i = 0; k < 8 && i < 900; i++) { const x = 130 + k * 75 + r() * 50, z = -292 - 150 - r() * 250; if (sea(x, z) < 70) continue; k++; const s = 8 + r() * 3; h.quad([x, y + 1, z], [x + s * 0.7, y + 1, z], [x + s * 0.1, y + 1 + s * 1.7, z], [x, y + 1 + s * 1.7, z], [1.4, 1.4, 1.4], [0.3, 0.2, 1]); h.quad([x - s * 0.5, y, z], [x + s * 0.9, y, z], [x + s * 0.7, y + 1, z], [x - s * 0.3, y + 1, z], C('#27394e'), [0, 0.3, 1]); }
        // three wind turbines inland, their blades turning
        const white2 = C('#e9edf0'); let sails = null;
        for (const [x, z] of L.turbines) {
          const foot = w.foot(x, z) - 1, mast = new kit.Heap(); for (let k = 0; k < 8; k++) { const a = k / 8 * TAU, b = (k + 1) / 8 * TAU, P = (q, hy, rr) => [x + Math.cos(q) * rr, hy, z + Math.sin(q) * rr]; mast.quad(P(a, foot, 2.2), P(b, foot, 2.2), P(b, foot + 80, 1.1), P(a, foot + 80, 1.1), white2, [Math.cos(a), 0, Math.sin(a)]); }
          mast.box(x, foot + 79, z + 0.5, 1.4, 2.4, 3, [0, 1], white2);
          const blades = new kit.Heap(); for (let k = 0; k < 3; k++) { const a = k / 3 * TAU, c = Math.cos(a), sn = Math.sin(a), P = (u, v) => [c * u - sn * v, sn * u + c * v, 0]; blades.quad(P(1, -1.2), P(9, -3.4), P(37, -0.5), P(1, 1.8), white2, [0, 0, -1]); const D = (u, d) => [c * u, sn * u, d]; blades.quad(D(1, -1.2), D(9, -2.6), D(37, -0.4), D(1, 1.4), white2, [-sn, c, 0]); }
          // half the haze of everything else, so they can still be picked out
          if (!sails) { sails = w.M.solid.clone(); sails.side = T.DoubleSide; sails.onBeforeCompile = (sh) => { sh.fragmentShader = sh.fragmentShader.replace('#include <fog_fragment>', 'gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, 0.5 * smoothstep(fogNear, fogFar, vFogDepth));'); }; w.own.push(sails); }
          const a = mast.mesh(sails), b = blades.mesh(sails); b.matrixAutoUpdate = true; w.scene.add(a, b); const face = Math.atan2((w.box[0] + w.box[1]) / 2 - x, (w.box[2] + w.box[3]) / 2 - z) + 0.61; b.rotation.order = 'YXZ'; b.rotation.y = face + PI; b.position.set(x + Math.sin(face) * 3, foot + 80.2, z + Math.cos(face) * 3); w.own.push(a.geometry, b.geometry); (w.spin = w.spin || []).push(b);
        }
      },
      momiji() {
        // a five-storey pagoda on a rise: off-white walls, vermilion posts and rails, dark roofs turned up at the corners
        const [x, z] = L.pagoda, h = w.secOf(0).solid, f = [0, -1], wall = C('#b8a98e'), red = C('#9c3b26'), dark = C('#33383a'), y0 = w.foot(x, z) + 5;
        const roof = (y, a, b, hi) => { for (const [ax, az] of [[0, 1], [1, 0], [0, -1], [-1, 0]]) { const P = (u, rr, yy) => [x + ax * rr + az * u, yy, z + az * rr - ax * u], nn = [ax * 0.5, 0.85, az * 0.5]; for (const q of [-1, 1]) { h.quad(P(q * a, a, y + 0.75), P(0, a, y), P(0, b, y + hi), P(q * b, b, y + hi), dark, nn); h.quad(P(q * a, a, y + 0.75), P(0, a, y), P(0, a, y - 0.55), P(q * a, a, y + 0.2), dark, [ax, 0.1, az]); } } };
        h.box(x, y0 - 14, z, 8.5, 14.4, 8.5, f, C('#6a6258'));
        for (let k = 0; k < 5; k++) {
          const y = y0 + k * 4.8, out = 8.2 - k * 0.9, a = out * 0.7; h.box(x, y, z, a, 3, a, f, wall);
          for (const u of [-1, 1]) for (const v of [-1, 1]) h.box(x + u * a, y, z + v * a, 0.34, 3, 0.34, f, red);
          h.box(x, y + 0.7, z, a + 0.18, 0.3, a + 0.18, f, red);
          roof(y + 3, out, Math.max(0.4, a - 0.9), 2);
        }
        h.box(x, y0 + 24.6, z, 0.3, 5.4, 0.3, f, C('#8a6f34'));
      },
      corvo() {
        const r = MK.rand(67), h = w.secOf(0).solid, stone = C('#f4efe2'), slate = C('#4a4f58'), wd = C('#7a5a38');
        const spot = (i, gap) => { for (let d = 14; d < 90; d += 6) for (const sd of [1, -1]) { const p = w.at(i, (W(sd)[i] + d) * sd); if (clear(p[0], p[2], gap) && w.near(p[0], p[2]) > W(sd)[i] + gap) return { p: [p[0], w.foot(p[0], p[2]) - 0.6, p[2]], sd }; } return null; };
        const house = (p, f, wx, hi, dp, wall, roof) => { h.box(p[0], p[1] - 2, p[2], wx, hi + 2, dp, f, wall); const rx = -f[1], rz = f[0], P = (a, b, y) => [p[0] + rx * a + f[0] * b, p[1] + y, p[2] + rz * a + f[1] * b]; for (const q of [1, -1]) h.quad(P(-wx - 0.5, q * (dp + 0.5), hi - 0.2), P(wx + 0.5, q * (dp + 0.5), hi - 0.2), P(wx + 0.5, 0, hi + dp * 0.8), P(-wx - 0.5, 0, hi + dp * 0.8), roof, [f[0] * q * 0.6, 0.8, f[1] * q * 0.6]); for (const e of [1, -1]) h.quad(P(wx * e, -dp, hi), P(wx * e, dp, hi), P(wx * e, 0, hi + dp * 0.8), P(wx * e, 0, hi + dp * 0.8), wall, [rx * e, 0, rz * e]); };
        // the chapel with its bell gable at the top of the climb
        { // the chapel on a grass knoll, white with a red-brown pointed tower
          const [x, z] = L.chapel, g = w.secOf(0).grass, base = w.foot(x, z), y = base + 5, f = [-0.65, -0.76], white3 = C('#f4f1e8'), tile = C('#8f3f2a'), dk = C('#33302c'), m = 10;
          for (let k = 0; k < m; k++) { const P = (j, rr, yy) => [x + Math.cos(j / m * TAU) * rr, yy, z + Math.sin(j / m * TAU) * rr], A = P(k, 22, w.foot(x + Math.cos(k / m * TAU) * 22, z + Math.sin(k / m * TAU) * 22) - 1), B = P(k + 1, 22, w.foot(x + Math.cos((k + 1) / m * TAU) * 22, z + Math.sin((k + 1) / m * TAU) * 22) - 1); g.quad(A, B, P(k + 1, 11, y), P(k, 11, y), w.gcol(A[0], A[2]), [Math.cos((k + 0.5) / m * TAU) * 0.4, 0.9, Math.sin((k + 0.5) / m * TAU) * 0.4]); g.quad(P(k, 11, y), P(k + 1, 11, y), [x, y + 0.3, z], [x, y + 0.3, z], w.gcol(x, z), [0, 1, 0]); }
          const rx = -f[1], rz = f[0], P = (a, b, yy) => [x + rx * a + f[0] * b, y + yy, z + rz * a + f[1] * b];
          house([x - f[0] * 3, y, z - f[1] * 3], f, 4, 6.5, 5, white3, tile);
          const tx = x + f[0] * 4, tz = z + f[1] * 4; h.box(tx, y - 1, tz, 2.4, 15, 2.4, f, white3);
          for (let q = 0; q < 4; q++) { const C4 = [[-2.8, -2.8], [2.8, -2.8], [2.8, 2.8], [-2.8, 2.8]], a = C4[q], b = C4[(q + 1) % 4], at3 = (c, yy) => [tx + rx * c[0] + f[0] * c[1], y + yy, tz + rz * c[0] + f[1] * c[1]], nx = (a[0] + b[0]) / 5.6, nz = (a[1] + b[1]) / 5.6, apex = [tx, y + 24, tz]; h.quad(at3(a, 13.8), at3(b, 13.8), apex, apex, tile, [rx * nx + f[0] * nz, 0.3, rz * nx + f[1] * nz]); }
          h.box(tx + f[0] * 2.45, y + 9.5, tz + f[1] * 2.45, 0.9, 2.4, 0.05, f, dk); h.box(x + f[0] * 6.45, y, z + f[1] * 6.45, 0.9, 2.6, 0.05, f, dk);
        }
        for (const u of [0.12, 0.3, 0.55, 0.78, 0.9]) { const b = spot(Math.round(n * u), 7); if (b) house(b.p, facing(Math.round(n * u), b.sd, 0.7), 3.6, 3.2, 2.8, wd, C('#5a4a3a')); }
        // cows on a meadow, at two places
        for (const u of [0.34, 0.62]) for (let k = 0; k < 7; k++) { const i = Math.round(n * u) + k * 5, sd = -1, p = ground(i % n, sd, 12 + r() * 14); if (clear(p[0], p[2], 2)) card(w.secOf(i % n).tree, [p[0], p[1] - 0.1, p[2]], (r() < 0.5 ? -1 : 1) * 4.6, 2.9, facing(i % n, sd, 0.3 + r() * 0.5), 'own0', white()); }
      },
      copperhead() {
        const h = w.secOf(0).solid, r = MK.rand(71), [x0, x1, z0, z1] = w.box, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, f = [t.tx[0], t.tz[0]], black = C('#17181b'), amber = [3.2, 2.0, 0.3], wood = C('#6b5036');
        // the scoring tower in the infield, across from the line
        const p = w.at(0, -(t.wr[0] + 24)), road = facing(0, -1, 0), P = local([p[0], p[1], p[2]], road); h.box(p[0], p[1] - 2, p[2], 1.5, 28, 1.5, road, black);
        for (let k = 0; k < 8; k++) { const y = 8 + k * 2.1, wx = 0.5 + r() * 0.8; h.quad(P(-wx, y, 1.55), P(wx, y, 1.55), P(wx, y + 0.9, 1.55), P(-wx, y + 0.9, 1.55), amber, [road[0], 0, road[1]]); }
        // a water tower
        const [x, z] = L.water, y = w.foot(x, z); for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) h.box(x + a * 3, y - 1, z + b * 3, 0.25, 21, 0.25, f, C('#8a8f94')); h.box(x, y + 19.5, z, 4.2, 6.5, 4.2, f, C('#c9c2b0')); h.box(x, y + 26, z, 2.6, 2, 2.6, f, C('#a8402c'));
        // telegraph poles running off to the horizon
        for (let k = 0; k < (low ? 0 : 24); k++) { const px = x1 + 70 + k * 34, pz = mz - 80 - k * 16, py = w.foot(px, pz); h.box(px, py - 1, pz, 0.18, 9, 0.18, f, wood); h.box(px, py + 7.4, pz, 1.1, 0.14, 0.14, [0.43, 0.9], wood); }
        // flat-topped hills far off: four shapes with a crooked outline, rubble at the foot, three bands of rock and a ledge
        {
          const haze = rgb('#d3bcb6'), BAND = [rgb('#a9603f'), rgb('#c98a5e'), rgb('#dcae82')], SH = [[34, 62, 0.7], [120, 46, 0.82], [70, 34, 0.62], [105, 70, 0.55]], m = low ? 5 : 14, sides = low ? 5 : 16;
          let last = -1;
          for (let k = 0; k < m; k++) {
            const a = k / m * TAU + r() * 0.3, d = 900 + r() * 420, cx = mx + Math.cos(a) * d, cz = mz + Math.sin(a) * d; let s = r() * 4 | 0; if (s === last || (k === m - 1 && s === 0)) s = (s + 1) % 4; last = s;
            const [R, H, top] = SH[s], wob = Array.from({ length: sides }, () => 0.82 + r() * 0.36), step = 0.7 + r() * 0.2, far = smooth(850, 1350, d) * 0.55, tone = (c) => mix(c, haze, far);
            const Q = (j, rr, yy) => { const q = j % sides, an = q / sides * TAU; return [cx + Math.cos(an) * rr * wob[q], yy, cz + Math.sin(an) * rr * wob[q] * (s === 1 ? 0.55 : 1)]; };
            const ring = (r0, y0, r1, y1, col, ny, from, to) => { for (let j = from; j < to; j++) h.quad(Q(j, r0, y0), Q(j + 1, r0, y0), Q(j + 1, r1, y1), Q(j, r1, y1), tone(col.map((v) => v * (0.93 + 0.12 * ((j * 7) % 3) / 2))), [Math.cos((j + 0.5) / sides * TAU), ny, Math.sin((j + 0.5) / sides * TAU)]); };
            if (low) { ring(R, -8, R * top, H, BAND[1], 0.4, 0, sides); ring(R * top, H, 0, H, BAND[2], 1, 0, sides); continue; }
            ring(R * 1.45, -8, R * 1.04, H * 0.24, rgb('#b98a64'), 0.9, 0, sides); // rubble
            const mid = lerp(1, top, 0.45), hi = mid - 0.04;
            ring(R * 1.04, H * 0.24, R * mid, H * 0.55, BAND[0], 0.25, 0, sides); ring(R * mid, H * 0.55, R * hi, H * step, BAND[2], 0.25, 0, sides);
            // one side steps back
            const cut = sides * 0.4 | 0;
            ring(R * hi, H * step, R * hi * 0.78, H * step, BAND[2], 1, 0, cut); ring(R * hi * 0.78, H * step, R * top * 0.74, H, BAND[1], 0.25, 0, cut); ring(R * hi, H * step, R * top, H, BAND[1], 0.25, cut, sides);
            for (let j = 0; j < sides; j++) { const r0 = j < cut ? R * top * 0.74 : R * top, r1 = (j + 1) % sides < cut ? R * top * 0.74 : R * top; h.quad(Q(j, r0, H), Q(j + 1, r1, H), [cx, H, cz], [cx, H, cz], tone(rgb('#b97a52')), [0, 1, 0]); }
          }
        }
        // the desert inside the oval: dry scrub and a few tall cactus behind the barrier
        if (!low) {
          const green = C('#5f7a45');
          for (let k = 0, done = 0; k < 90 && done < 25; k++) {
            const i = Math.round(k * 37.3 + 11) % n, tall = done % 3 === 2, p = ground(i, 1, 2.5 + r() * (tall ? 4 : 14)); if (!clear(p[0], p[2], 1)) continue; done++;
            const sec = w.secOf(i);
            if (!tall) { const s = 0.6 + r() * 0.6; card(sec.tree, [p[0], p[1] - 0.08, p[2]], s * 1.6, s, facing(i, 1, 0.4), 'bush' + (r() * 4 | 0), white()); continue; }
            const g = [t.tx[i], t.tz[i]], hi = 4 + r(), arm = (side, y) => { const x = p[0] + g[0] * side * 0.7, z = p[2] + g[1] * side * 0.7; sec.solid.box(p[0] + g[0] * side * 0.45, p[1] + y, p[2] + g[1] * side * 0.45, 0.2, 0.36, 0.2, g, green); sec.solid.box(x, p[1] + y, z, 0.2, 1.6, 0.2, g, green); };
            sec.solid.box(p[0], p[1] - 0.2, p[2], 0.3, hi, 0.3, g, green); arm(1, hi * 0.4); arm(-1, hi * 0.55);
          }
        }
        // long pale tyre scuffs on the outside wall, out of the turns: two or three thin lines that run out to nothing
        for (let i = 0; i < n && !low; i += 9) { if (Math.abs(t.k[i]) < 1 / 900 || r() < 0.45) continue; const len = 4 + r() * 5 | 0, y0 = 0.3 + r() * 0.25, sd = t.k[i] > 0 ? -1 : 1, scuff = C('#9d968a'); for (let j = 0, many = 2 + (r() * 2 | 0); j < many; j++) { const skip = j * (r() * 2 | 0); for (let q = 0; q < len; q++) { const a = (i + skip + q) % n, b = (a + 1) % n, at = (m, hh) => { const v = w.at(m, (W(sd)[m] - 0.03) * sd); v[1] += hh; return v; }, ha = 0.05 * Math.sin(PI * q / len), hb = 0.05 * Math.sin(PI * (q + 1) / len), yy = y0 + j * 0.1; w.secOf(a).solid.quad(at(a, yy - ha / 2), at(b, yy - hb / 2), at(b, yy + hb / 2), at(a, yy + ha / 2), scuff, [-sd * t.tz[a], 0, sd * t.tx[a]]); } } }
      },
      selvo() {
        // a domed church with its bell tower on the hill behind the town, and the green harbour light
        const h = w.secOf(0).solid, [x, z] = L.dome, y = w.foot(x, z) - 2, f = [0, -1], wall = C('#efe6d2'), tile = C('#b5603c'), dark = C('#4a4038');
        h.box(x, y, z, 11, 14, 8, f, wall);
        if (!low) { // the nave under the dome, with its own roof and door
          const nx = x - 16, roofC = C('#a85a3a'); h.box(nx, y, z, 8, 9, 10, f, wall);
          for (const q of [1, -1]) h.quad([nx - 8.6, y + 8.8, z + q * 10.6], [nx + 8, y + 8.8, z + q * 10.6], [nx + 8, y + 13.5, z], [nx - 8.6, y + 13.5, z], roofC, [0, 0.9, q * 0.45]);
          h.quad([nx - 8, y + 9, z - 10], [nx - 8, y + 9, z + 10], [nx - 8, y + 13.4, z], [nx - 8, y + 13.4, z], wall, [-1, 0, 0]);
          h.quad([nx - 8.06, y, z - 1.6], [nx - 8.06, y, z + 1.6], [nx - 8.06, y + 5, z + 1.6], [nx - 8.06, y + 5, z - 1.6], dark, [-1, 0, 0]);
        }
        for (let j = 0; j < 4; j++) { const R = [7, 6.6, 5, 2.6, 0.3], Y = [14, 17.5, 20.6, 22.8, 23.6]; for (let k = 0, m = low ? 6 : 10; k < m; k++) { const P = (jj, kk) => [x + Math.cos(kk / m * TAU) * R[jj], y + Y[jj], z + Math.sin(kk / m * TAU) * R[jj]], a = (k + 0.5) / m * TAU; h.quad(P(j, k), P(j, k + 1), P(j + 1, k + 1), P(j + 1, k), tile, [Math.cos(a), 0.3 + j * 0.3, Math.sin(a)]); } }
        h.box(x + 14, y, z, 3, 26, 3, f, wall); for (const [a, b] of [[0, -3.05], [-3.05, 0], [3.05, 0]]) h.box(x + 14 + a, y + 20, z + b, a ? 0.05 : 1, 3.4, a ? 1 : 0.05, f, dark); h.box(x + 14, y + 26, z, 3.4, 0.8, 3.4, f, wall); h.box(x + 14, y + 26.8, z, 1.8, 3, 1.8, f, tile);
        // strings of little flags across the street, high over the cars
        if (!low) for (const m of [60, 210, 400, 560, 830, 1100, 1270, 1450, 1690]) { const i = I(m), a = w.at(i, t.wl[i] + 0.8), b = w.at(i, -t.wr[i] - 0.8), sec = w.secOf(i), nn = [-t.tx[i], 0, -t.tz[i]], P = (u, dy) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u) + 7 - Math.sin(u * PI) * 0.9 + dy, lerp(a[2], b[2], u)]; for (let k = 0; k < 14; k++) { const u = k / 14; sec.solid.quad(P(u, 0), P(u + 1 / 14, 0), P(u + 1 / 14, 0.04), P(u, 0.04), C('#3a3f47'), nn); sec.solid.quad(P(u + 0.01, 0), P(u + 0.055, 0), P(u + 0.033, -0.5), P(u + 0.033, -0.5), C(['#c8322c', '#f4f1e8', '#27457a', '#2f8f5c'][k % 4]), nn); } }
        const sea = w.pl.sea; for (let q = 0; q < 400; q++) { const gx = w.box[1] * 0.5 - q * 3 % 200, gz = w.box[2] - 60 - (q % 7) * 8; if (!sea || sea(gx, gz) < 20 || w.near(gx, gz) < 30) continue; h.box(gx, w.pl.seaY - 0.5, gz, 3, 2, 3, f, C('#8f877a')); h.box(gx, w.pl.seaY + 1.5, gz, 0.8, 5, 0.8, f, C('#2f8f5c')); h.box(gx, w.pl.seaY + 6.5, gz, 0.7, 0.9, 0.7, f, [0.6, 3.2, 1.4]); break; }
      },
      quay() {
        // palms behind the fence, each lit by a lamp at its foot
        if (!low) [[1, 314], [-1, 348], [1, 2428], [-1, 2405], [1, 388], [-1, 426], [1, 2462], [-1, 2495], [-1, 700], [-1, 768], [-1, 1170], [1, 1352], [1, 2900], [-1, 3225]].forEach(([sd, m], k) => {
          const i = I(m), p = ground(i, sd, 3.4); if (!clear(p[0], p[2], 0.8)) return; const sec = w.secOf(i), f = facing(i, sd, 0.45), hi = 7 + (k % 3), top = [2.2, 2.5, 1.9], foot = [5.5, 4.2, 2.4];
          card(sec.tree, [p[0], p[1] - 0.15, p[2]], hi * 0.75, hi, f, 'tree' + (k % 4), top, foot); card(sec.tree, [p[0], p[1] - 0.15, p[2]], hi * 0.75, hi, [-f[1], f[0]], 'tree' + (k % 4), top, foot);
          sec.solid.box(p[0], p[1], p[2], 0.3, 0.25, 0.3, f, [3.4, 2.6, 1.3]);
        });
        const h = w.secOf(0).solid, [x, z] = L.wheel, R = 38, y = w.foot(x, z) + R + 4, f = [0, 1], steel = C('#5a626c');
        for (const s of [-1, 1]) { h.quad([x + 2, y - R - 5, z + s * 14], [x + 2, y - R - 5, z + s * 12], [x + 2, y, z - s * 0.5], [x + 2, y, z + s * 1.5], steel, [-1, 0, 0]); }
        // a lamp far off: on Low only the side that faces the circuit is drawn (the wheel's to the west, the bridge's to the south)
        const glow = ([px, py, pz], s2, hi, c, west) => { if (!low) return h.box(px, py, pz, s2, hi, s2, f, c); const q = (a, b) => (west ? [px - s2, py + b, pz + a] : [px + a, py + b, pz + s2]); h.quad(q(-s2, 0), q(s2, 0), q(s2, hi), q(-s2, hi), c, west ? [-1, 0, 0] : [0, 0, 1]); };
        const lamps = [[4, 0.8, 2.6], [0.4, 3.6, 3.6], [4.2, 2.6, 0.5]];
        for (let k = 0, m = low ? 18 : 36; k < m; k++) { const a = k / m * TAU, b = (k + 1) / m * TAU, P = (q, rr) => [x, y + Math.sin(q) * rr, z + Math.cos(q) * rr]; h.quad(P(a, R - 1.2), P(b, R - 1.2), P(b, R), P(a, R), steel, [-1, 0, 0]); const L2 = P(a, R + 0.3); glow(L2, 1.5, 2.6, lamps[(k >> 1) % 3], 1); if (k % 3 === 0) h.quad(P(a - 0.008, 1), P(a + 0.008, 1), P(a + 0.002, R), P(a - 0.002, R), steel, [-1, 0, 0]); if (k % 4 === 0) { const c = P(a, R - 1.5); glow([c[0], c[1] - 1.8, c[2]], 1.3, 1.6, [2.4, 2.1, 1.4], 1); } }
        // a cable bridge far off, drawn in two lines of lamps
        const bz = w.box[2] - 640, dot = (px, py, s2) => glow([px, py, bz], s2, s2 * 1.4, [3.4, 3.0, 2.0]);
        for (let px = -520; px <= 520; px += low ? 104 : 16) { dot(px, 16, 1.1); dot(px, 24 + 62 * Math.pow(Math.min(1, Math.abs(Math.abs(px) - 230) / 230), 2) * (Math.abs(px) < 230 ? 0 : 1) + (Math.abs(px) < 230 ? 62 * Math.pow(Math.abs(px) / 230, 2) : 0), 0.9); }
        for (const s of [-230, 230]) h.box(s, w.pl.seaY, bz, 2.5, 90, 2.5, f, C('#3a4252'));
      }
    };

    lines(w).forEach(([what, side, from, to, off, o], k) => { if (WORDS[what]) WORDS[what](SIDE[side], from, to, off, o || {}, MK.rand(911 + k * 131)); });
    for (const f of w.pl.bridge || []) if (!lines(w).some((l) => l[0] === 'bridge' && Math.abs(l[2] - f * t.L) < 10)) WORDS.bridge(0, f * t.L, null, 0, {}, MK.rand(f * 1000 | 0));
    tyreFences(); if (!low) homesteads(); marks(); if (!L.flat) horizon(); landmarks(); if (EXTRA[t.def.id]) EXTRA[t.def.id](); seat(w, kit);
    if (!low) { const r = MK.rand(52); for (const sd of [1, -1]) for (let s = 0; s < t.L - 6; s += t.def.id === 'aldermoor' ? 9 : 6) { const i = I(s); if (lines(w).some((l) => SIDE[l[1]] === sd && (l[0] === 'bank' || l[0] === 'hedge' || l[0] === 'dunes') && s + 6 > l[2] && s < l[3])) continue; if (!clear(...((p) => [p[0], p[2]])(ground(i, sd, 0.6)), 0.3)) continue; WORDS.verge(sd, s, s + 6, 0.55, r() < 0.16 ? 'flowers' : 'grass', 0.62, r); } }
    for (const [h, mat, name] of [[F.heap, w.M.solid, 'far'], [F.flag, null, 'flags']]) {
      let m = mat;
      if (name === 'flags') {
        m = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide, color: w.night ? '#6a6a72' : '#d8d8d8' }); const u = w.wind = { value: 0 };
        m.onBeforeCompile = (s) => { s.uniforms.wind = u; s.vertexShader = 'attribute float sway;\nuniform float wind;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat ph = wind * 4.2 + position.x * 0.9 + position.z * 0.7 + position.y * 2.0;\ntransformed.x += sin(ph) * 0.16 * sway; transformed.z += cos(ph * 0.83) * 0.16 * sway; transformed.y += sin(ph * 1.3) * 0.04 * sway;'); };
        w.own.push(m);
      }
      const me = h.mesh(m); if (!me) continue;
      if (name === 'flags') me.geometry.setAttribute('sway', new T.BufferAttribute(new Float32Array(F.sway), 1));
      me.matrixAutoUpdate = false; w.scene.add(me); w.own.push(me.geometry);
    }

    /* rubber laid down where people brake, and smears on the kerbs where they run wide */
    function marks() {
      if (low) return;
      const r = MK.rand(77), dark = (h, P, a0, a1) => { const A = h.v(P[0], [0, 1, 0], [1, 1, 1], a0, 0.5), B = h.v(P[1], [0, 1, 0], [1, 1, 1], a0, 0.5), Cc = h.v(P[2], [0, 1, 0], [1, 1, 1], a1, 0.5), D = h.v(P[3], [0, 1, 0], [1, 1, 1], a1, 0.5); h.tri(A, B, Cc); h.tri(A, Cc, D); };
      for (const c of t.corners) {
        if (c.R >= 100) continue; const start = c.a * ds - 10;
        for (let m = 0; m < 2; m++) {
          const len = 14 + r() * 22, from = start - len - r() * 14, off = (r() - 0.5) * 1.8, slide = r() < 0.34;
          for (const tr of [-0.75, 0.75]) for (let s = from; s < from + len; s += 4) {
            const line = (ss) => { const i = I(ss), q = clamp((ss - from) / len, 0, 1); return clamp(t.ln[i] + off + tr + (slide ? -c.sg * q * q * 3.2 : 0), -t.hw[i] + 0.3, t.hw[i] - 0.3); };
            const s1 = Math.min(from + len, s + 4), a = line(s), b = line(s1), P = [w.at(I(s), a - 0.14, 0.02), w.at(I(s), a + 0.14, 0.02), w.at(I(s1), b + 0.14, 0.02), w.at(I(s1), b - 0.14, 0.02)];
            dark(w.secOf(I(s)).shade, P, s === from ? 0.06 : 0.15, s1 >= from + len ? 0.08 : 0.15);
          }
        }
        // the outer half of the exit kerb
        const out = -c.sg; for (let s = c.b * ds - 6; s < c.b * ds + 10; s += 4) { const i = I(s), j = I(s + 4), k = out > 0 ? t.kl : t.kr; if (!k[i] || !k[j]) continue; const P = [w.at(i, (t.hw[i] + 0.55) * out, 0.085), w.at(i, (t.hw[i] + 1.15) * out, 0.095), w.at(j, (t.hw[j] + 1.15) * out, 0.095), w.at(j, (t.hw[j] + 0.55) * out, 0.085)]; dark(w.secOf(i).shade, P, 0.12 + r() * 0.08, 0.12); }
      }
    }
    /* woods all the way round, so no skyline is bare: each strip stands where the land looks highest from the road, so no
     * hill hides it, and a paler second ring stands behind */
    function horizon() {
      const [x0, x1, z0, z1] = w.box, h = new kit.Heap(), r = MK.rand(31), U = w.cell('treeline'), flip = [U[2], U[1], U[0], U[3]];
      const nearest = (x, z) => { let m = 1e12, y = 0; for (const p of w.pts) { const d = (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z); if (d < m) { m = d; y = p[2]; } } return [Math.sqrt(m), y]; };
      const strip = (x, z, f, hi, c) => {
        if (w.pl.sea && (w.pl.sea(x, z) > -20 || w.pl.sea(x - f[0] * 160, z - f[1] * 160) > -20)) return;
        // lower round a landmark and along the lines of sight to it, so it stays in view
        for (const [a, b, q] of w.marks) { const d = Math.hypot(x - a, z - b); if (d < q + 12) return; if (d < q + 70) hi = Math.min(hi, 7); }
        if (inView(w, x, z, 46)) hi = Math.min(hi, 5);
        const rx = -f[1] * 40, rz = f[0] * 40, a = [x - rx, w.foot(x - rx, z - rz) - 1.5, z - rz], b = [x + rx, w.foot(x + rx, z + rz) - 1.5, z + rz];
        if (w.pl.peaks && (Math.max(a[1], b[1]) + hi > 104 || Math.abs(a[1] - b[1]) > 9)) return;
        if (L.chapel && Math.hypot(x - L.chapel[0], z - L.chapel[1]) < 130) return;
        h.quad(a, b, [b[0], b[1] + hi, b[2]], [a[0], a[1] + hi, a[2]], c, [f[0], 0, f[1]], r() < 0.5 ? U : flip);
      };
      // [start of the side, along it, outwards]
      for (const [ox, oz, ax, az, len] of [[x0 - 150, z0, 1, 0, x1 - x0 + 300], [x0 - 150, z1, 1, 0, x1 - x0 + 300], [x0, z0 - 150, 0, 1, z1 - z0 + 300], [x1, z0 - 150, 0, 1, z1 - z0 + 300]]) {
        const out = ax ? [0, oz === z0 ? -1 : 1] : [ox === x0 ? -1 : 1, 0], f = [-out[0], -out[1]];
        for (let u = 30; u < len; u += 60) {
          let best = null, score = -1e9;
          for (let d = 90; d <= 230; d += 14) { const x = ox + ax * u + out[0] * d, z = oz + az * u + out[1] * d, [dist, y] = nearest(x, z); if (dist < 80) continue; const q = (w.foot(x, z) + 8 - y) / dist; if (q > score) { score = q; best = [x, z]; } }
          if (best && r() < 0.95) strip(best[0], best[1], f, 13 + r() * 7, white());
          const x = ox + ax * u + out[0] * 240, z = oz + az * u + out[1] * 240; if (!low && r() < 0.9 && nearest(x, z)[0] > 120) strip(x, z, f, 14 + r() * 6, [1.25 * li, 1.3 * li, 1.5 * li]);
        }
      }
      if (L.crests) { // bare hill tops between the stretches of road
        const done = [];
        for (let x = x0 + 30; x < x1; x += 34) for (let z = z0 + 30; z < z1; z += 34) { const [dist, y] = nearest(x, z), hy = w.foot(x, z); if (dist < 62 || hy - y < 6 || done.some((p) => Math.hypot(p[0] - x, p[1] - z) < 55) || !clear(x, z, 20)) continue; if ([[30, 0], [-30, 0], [0, 30], [0, -30]].filter(([a, b]) => w.foot(x + a, z + b) > hy + 1).length > 1) continue; done.push([x, z]); let p = w.pts[0], m = 1e12; for (const q of w.pts) { const d = (q[0] - x) * (q[0] - x) + (q[1] - z) * (q[1] - z); if (d < m) { m = d; p = q; } } const d = Math.sqrt(m) || 1; strip(x, z, [(p[0] - x) / d, (p[1] - z) / d], 11 + r() * 5, white()); }
      }
      const me = h.mesh(w.M.tree); if (me) { w.scene.add(me); w.own.push(me.geometry); }
    }
    /* each house gets bushes along its front and tall trees against its sides and back, so it belongs to the ground */
    function homesteads() {
      const r = MK.rand(83);
      for (const [x, z, wd, dp, f] of w.homes || []) {
        let i = 0, m = 1e12; for (const p of w.pts) { const d = (p[0] - x) * (p[0] - x) + (p[1] - z) * (p[1] - z); if (d < m) { m = d; i = p[3]; } }
        const at = (a, b) => [x - f[1] * a + f[0] * b, z + f[0] * a + f[1] * b];
        for (let a = -wd - 1; a <= wd + 1; a += 2.1) { const p = at(a, dp + 2.2 + r() * 0.6); if (!clear(p[0], p[1], 1)) continue; const hi = 1.3 + r() * 0.7; card(w.secOf(i).tree, [p[0], w.foot(p[0], p[1]) - 0.2, p[1]], 2.6, hi, f, 'bush' + (r() * 4 | 0), white(), C('#ffffff', 0.6)); }
        for (const [a, b] of [[-wd - 3, 0], [wd + 3.5, -1], [-wd * 0.6, -dp - 4], [wd * 0.7, -dp - 5], [wd + 4, dp - 1]].slice(0, 3 + (r() * 3 | 0))) { const p = at(a, b), kind = r() < 0.6 ? 'oak' : 'ash'; if (clear(p[0], p[1], 3)) w.plant(p[0], p[1], i, false, r, { kind, size: (9 + r() * 5) / w.tall[kind], shade: 1 }); }
      }
    }
    function landmarks() {
      const h = F.heap, r = MK.rand(64), stone = C('#a89f8c'), slate = C('#4a5058');
      const house = (d, hx, hz, wd, dp, hi, wall, roof, rise = 2.4) => { const hy = w.foot(hx, hz) - 0.5, Q = local([hx, hy, hz], d); h.box(hx, hy - 1.5, hz, wd, hi + 1.5, dp, d, wall, wall); for (const q of [1, -1]) h.quad(Q(-wd - 0.3, hi - 0.2, q * (dp + 0.4)), Q(wd + 0.3, hi - 0.2, q * (dp + 0.4)), Q(wd + 0.3, hi + rise, 0), Q(-wd - 0.3, hi + rise, 0), roof, [d[0] * q * 0.6, 0.8, d[1] * q * 0.6]); for (const q of [1, -1]) h.quad(Q(q * wd, hi, dp), Q(q * wd, hi, -dp), Q(q * wd, hi + rise - 0.1, 0), Q(q * wd, hi + rise - 0.1, 0), wall, [-d[1] * q, 0, d[0] * q]); return Q; };
      const panes = (Q, d, wd, dp) => { for (let u = -wd + 1; u < wd - 0.8; u += 2.2) h.quad(Q(u, 1.3, dp + 0.03), Q(u + 0.9, 1.3, dp + 0.03), Q(u + 0.9, 2.6, dp + 0.03), Q(u, 2.6, dp + 0.03), C('#33404c'), [d[0], 0, d[1]]); };
      const cottage = (d, hx, hz) => { const wd = 3.5 + r() * 1.5; panes(house(d, hx, hz, wd, 3, 3.6 + r(), C(pick(r, ['#d9d2bd', '#b5654a', '#c9b893'])), C(pick(r, ['#6d4a3c', '#4a5058', '#8a4a38']))), d, wd, 3); };
      // a round tower: [height, radius] rings from the foot up, a colour for each length between them
      const round = (x, y, z, rings, cols, seg = 10) => { for (let j = 0; j < rings.length - 1; j++) for (let k = 0; k < seg; k++) { const P = (q, [yy, rr]) => [x + Math.cos(q / seg * TAU) * rr, y + yy, z + Math.sin(q / seg * TAU) * rr], m = (k + 0.5) / seg * TAU, [a, b] = [rings[j], rings[j + 1]]; h.quad(P(k, a), P(k + 1, a), P(k + 1, b), P(k, b), cols[j], [Math.cos(m), (a[1] - b[1]) / Math.max(0.1, b[0] - a[0]), Math.sin(m)]); } };
      const unit = ([, , a, b]) => { const l = Math.hypot(a, b); return [a / l, b / l]; };
      if (L.church) {
        const [x, z] = L.church, y = w.foot(x, z) - 0.6, d = unit(L.church), P = local([x, y, z], d);
        h.box(x, y, z, 2.5, 16, 2.5, d, stone, stone);
        const tip = P(0, 24, 0), E = [P(-2.7, 16, -2.7), P(2.7, 16, -2.7), P(2.7, 16, 2.7), P(-2.7, 16, 2.7)];
        for (let k = 0; k < 4; k++) { const a = E[k], b = E[(k + 1) % 4], mx = (a[0] + b[0]) / 2 - x, mz = (a[2] + b[2]) / 2 - z, l = Math.hypot(mx, mz); h.quad(a, b, tip, tip, slate, [mx / l * 0.9, 0.35, mz / l * 0.9]); }
        for (const [a, c] of [[0, 2.52], [0, -2.52], [2.52, 0], [-2.52, 0]]) { const nn = [-d[1] * Math.sign(a) + d[0] * Math.sign(c), 0, d[0] * Math.sign(a) + d[1] * Math.sign(c)], q = a ? [[a, -0.6], [a, 0.6]] : [[-0.6, c], [0.6, c]]; h.quad(P(q[0][0], 11.5, q[0][1]), P(q[1][0], 11.5, q[1][1]), P(q[1][0], 13.8, q[1][1]), P(q[0][0], 13.8, q[0][1]), C('#26292e'), nn); }
        const nave = P(8, 0, 0); panes(house(d, nave[0], nave[2], 5.5, 3.5, 6, stone, slate), d, 5.5, 3.5);
        for (const [dx, dz] of [[-16, -6], [-26, 8], [22, -10], [32, 5], [-9, -20]]) { const p = P(dx, 0, -dz); cottage(d, p[0], p[2]); }
      }
      if (L.farm) { // a red barn with white-framed doors, a long shed, the farmhouse and two silos
        const [x, z] = L.farm, d = unit(L.farm), P = local([x, 0, z], d), at = (a, b) => { const p = P(a, 0, b); return [p[0], p[2]]; }, steel = C('#b9c2bf'), pale = C('#d5dbd8');
        const Q = house(d, ...at(0, 0), 9, 6, 6, C('#7d3a2c'), C('#55504c'), 4.6), nn = [d[0], 0, d[1]];
        h.quad(Q(-2.6, 0, 6.05), Q(2.6, 0, 6.05), Q(2.6, 5, 6.05), Q(-2.6, 5, 6.05), C('#e6e0d2'), nn); h.quad(Q(-2.1, 0, 6.1), Q(2.1, 0, 6.1), Q(2.1, 4.5, 6.1), Q(-2.1, 4.5, 6.1), C('#3a2320'), nn);
        house(d, ...at(-18, -5), 7, 4, 3.4, C('#8d8f86'), C('#6f7a72'), 1.6); cottage(d, ...at(20, 4));
        for (const [a, b, hi] of [[-10.5, -8, 15], [-4.5, -9.5, 13]]) { const [sx, sz] = at(a, b); round(sx, w.foot(sx, sz) - 1, sz, [[0, 2.7], [hi * 0.45, 2.7], [hi * 0.5, 2.7], [hi, 2.7], [hi + 1.6, 1.7], [hi + 2.2, 0.1]], [steel, pale, steel, pale, pale]); }
      }
      if (L.windmill) { // a white tower mill; its sails turn with the wind
        const [x, z] = L.windmill, y = w.foot(x, z) - 1, a = Math.atan2(0.53, 0.85) + 0.35, f = [Math.sin(a), Math.cos(a)], P = local([x, y, z], f), white2 = C('#e9e6dc'), dark2 = C('#3b3f42'), cream = C('#d8cfb8');
        round(x, y, z, [[0, 4.6], [2.2, 4.3], [16, 2.9], [16.5, 3.3], [18.4, 2.7], [20, 0.1]], [C('#8b6a55'), white2, dark2, dark2, dark2]);
        for (const yy of [6, 11]) { const o = lerp(4.4, 2.95, yy / 16) + 0.05; h.quad(P(-0.6, yy, o), P(0.6, yy, o), P(0.6, yy + 1.7, o - 0.16), P(-0.6, yy + 1.7, o - 0.16), dark2, [f[0], 0, f[1]]); }
        h.quad(P(-0.9, 1, 4.6), P(0.9, 1, 4.6), P(0.9, 3.4, 4.35), P(-0.9, 3.4, 4.35), C('#2f5a46'), [f[0], 0, f[1]]);
        const sails = new kit.Heap(), nn = [0, 0, 1], two = w.M.solid.clone(); two.side = T.DoubleSide; w.own.push(two);
        for (let k = 0; k < 4; k++) { const c = Math.cos(k * PI / 2), sn = Math.sin(k * PI / 2), S = (u, v, o = 0) => [c * u - sn * v, sn * u + c * v, o]; sails.quad(S(0.2, -0.22, 0.05), S(11.6, -0.14, 0.05), S(11.6, 0.14, 0.05), S(0.2, 0.22, 0.05), dark2, nn); sails.quad(S(2.4, 0.14), S(11.4, 0.14), S(11.4, 2.1), S(2.4, 2.1), cream, nn); for (let u = 2.4; u < 11.5; u += 1.8) sails.quad(S(u - 0.07, 0.1, 0.04), S(u + 0.07, 0.1, 0.04), S(u + 0.07, 2.15, 0.04), S(u - 0.07, 2.15, 0.04), dark2, nn); }
        const m = sails.mesh(two), hub = P(0, 17.4, 4); m.matrixAutoUpdate = true; m.position.set(hub[0], hub[1], hub[2]); m.rotation.order = 'YXZ'; m.rotation.set(0, a, 0.4); w.scene.add(m); w.own.push(m.geometry); (w.spin = w.spin || []).push(m);
        const back = P(0, 17.1, 2.2); h.box(back[0], back[1], back[2], 0.3, 0.6, 1.9, f, dark2);
      }
      if (L.castle) { // a ruined keep with one tall turret, broken walls either side and the stump of a round tower
        const [x, z] = L.castle, d = unit(L.castle), P = local([x, 0, z], d), wall = C('#9a927f'), wall2 = C('#877f6e'), hole = C('#2a2a28'), y = w.foot(x, z) - 2.5, nn = (a, b) => [-d[1] * a + d[0] * b, 0, d[0] * a + d[1] * b];
        const block = (a, b, wd, dp, foot, hi, col) => { const p = P(a, 0, b); h.box(p[0], foot, p[2], wd, hi, dp, d, col, wall); };
        block(0, 0, 7, 7, y, 21, wall); block(-6.2, -6.2, 2.4, 2.4, y, 28, wall2); for (const [a, b] of [[-7.9, -7.9], [-4.5, -7.9], [-7.9, -4.5], [-4.5, -4.5]]) block(a, b, 0.7, 0.7, y + 28, 1.5, wall2);
        for (let u = -5.6; u < 7; u += 3.5) for (const q of [1, -1]) { if (r() < 0.75) block(u, q * 6.5, 0.9, 0.5, y + 21, 1.2 + r() * 0.5, wall); if (r() < 0.75) block(q * 6.5, u, 0.5, 0.9, y + 21, 1.2 + r() * 0.5, wall); }
        for (const q of [1, -1]) for (const [u, v, hh] of [[-3.4, 6, 3], [3.2, 6, 3], [0, 12, 3.4], [-3.6, 15.5, 2.2], [3.8, 16, 2.2]]) { const F1 = (a, yy) => { const p = P(a, 0, q * 7.05); return [p[0], y + yy, p[2]]; }, F2 = (a, yy) => { const p = P(q * 7.05, 0, a); return [p[0], y + yy, p[2]]; }; h.quad(F1(u - 0.6, v), F1(u + 0.6, v), F1(u + 0.6, v + hh), F1(u - 0.6, v + hh), hole, nn(0, q)); h.quad(F2(u - 0.6, v), F2(u + 0.6, v), F2(u + 0.6, v + hh), F2(u - 0.6, v + hh), hole, nn(q, 0)); }
        for (const [a, b, wd, dp, hi] of [[-11, 6, 4, 1, 9], [-18, 6.4, 3, 1, 6.5], [-23, 6, 2, 1, 3.5], [11.5, 6, 4.5, 1, 8], [19, 5.6, 3, 1, 10.5], [24, 2, 1, 5, 7], [24, -7, 1, 3.4, 4]]) { const p = P(a, 0, b); block(a, b, wd, dp, w.foot(p[0], p[2]) - 2, hi + 2, r() < 0.5 ? wall : wall2); }
        const p = P(-27, 0, 3), fy = w.foot(p[0], p[2]) - 2; round(p[0], fy, p[2], [[0, 4.4], [12, 4]], [wall2], 9); for (const [k, hi] of [[1, 3], [2, 5], [3, 2.5], [6, 1.5]]) { const a = (k + 0.5) / 9 * TAU, b = [p[0] + Math.cos(a) * 3.6, p[2] + Math.sin(a) * 3.6]; h.box(b[0], fy + 11.8, b[1], 1.3, hi, 0.4, [Math.cos(a), Math.sin(a)], wall2, wall); }
        const top = P(-6.2, 0, -6.2); h.box(top[0], y + 28, top[2], 0.1, 7, 0.1, d, C('#d0d3d6')); h.quad([top[0], y + 32.6, top[2]], [top[0] - d[1] * 4, y + 32.3, top[2] + d[0] * 4], [top[0] - d[1] * 4, y + 34.5, top[2] + d[0] * 4], [top[0], y + 34.8, top[2]], C('#b8322a'), nn(0, 1));
      }
      if (L.engine) { // the shell of an old mine's engine house and its tall chimney
        const [x, z] = L.engine, d = unit(L.engine), wall = C('#8f8778'), brick = C('#8a4f3a'), hole = C('#26292a'), Q = house(d, x, z, 4.2, 6, 13, wall, C('#5a5a58'), 3.2), nn = [d[0], 0, d[1]];
        for (const [v, hh] of [[1, 4.5], [8, 3.4]]) h.quad(Q(-1.1, v, 6.05), Q(1.1, v, 6.05), Q(1.1, v + hh, 6.05), Q(-1.1, v + hh, 6.05), hole, nn);
        for (const q of [1, -1]) for (const v of [2, 8]) h.quad(Q(q * 4.25, v, -1), Q(q * 4.25, v, 1), Q(q * 4.25, v + 3, 1), Q(q * 4.25, v + 3, -1), hole, [-d[1] * q, 0, d[0] * q]);
        const c = Q(9.5, 0, -2); round(c[0], w.foot(c[0], c[2]) - 2, c[2], [[0, 2.7], [17, 2.1], [29, 1.7], [29.4, 2.1], [30.6, 2]], [wall, brick, brick, brick], 9);
        const low2 = Q(-9, 0, 1); house(d, low2[0], low2[2], 4, 3.4, 4, wall, C('#5a5a58'), 1.8);
      }
      if (L.airship) { const [x, y, z, K, turn] = L.airship, ca = Math.cos(turn), sa = Math.sin(turn), V = (u, v, o) => [u * ca - o * sa, v, u * sa + o * ca], X = (u, v, o) => { const p = V(u, v, o); return [x + p[0], y + p[1], z + p[2]]; }, white2 = C('#eceae4'), band = C('#2b55a0'), R = [0.3, 3, 4.6, 5.4, 5.5, 5.1, 4.1, 2.6, 0.3].map((v) => v * K), seg = 12, at = (a, b, c) => X(a * K, b * K, c * K);
        for (let j = 0; j < R.length - 1; j++) for (let k = 0; k < seg; k++) { const P = (jj, kk) => X((jj * 5 - 20) * K, Math.sin(kk / seg * TAU) * R[jj], Math.cos(kk / seg * TAU) * R[jj]), a = (k + 0.5) / seg * TAU; h.quad(P(j, k), P(j + 1, k), P(j + 1, k + 1), P(j, k + 1), k === 0 || k === 5 ? band : white2, V((j - 3.5) / 8, Math.sin(a), Math.cos(a))); }
        for (const [dy, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) h.quad(at(-20, dy, dz), at(-16.5, dy * 2.2, dz * 2.2), at(-19, dy * 4.2, dz * 4.2), at(-21, dy * 4, dz * 4), band, V(0, dz ? 1 : 0, dy ? 1 : 0));
        const g = X(0.7 * K, -6.7 * K, 0); h.box(g[0], g[1], g[2], 1.2 * K, 1.6 * K, 4 * K, [ca, sa], C('#33363b')); }
      for (const [x, y, z, a, b] of L.balloons || []) {
        const prof = [[1.2, 4], [4.2, 7], [7.6, 11], [9, 15], [8.4, 19], [6, 23], [3, 25.4], [0.01, 26]], seg = 12, ca = rgb(a), cb = rgb(b);
        for (let k = 0; k < seg; k++) for (let j = 0; j < prof.length - 1; j++) { const P = (kk, jj) => [x + Math.cos(kk / seg * TAU) * prof[jj][0], y + prof[jj][1], z + Math.sin(kk / seg * TAU) * prof[jj][0]], m = (k + 0.5) / seg * TAU; h.quad(P(k, j), P(k + 1, j), P(k + 1, j + 1), P(k, j + 1), k % 2 ? ca : cb, [Math.cos(m), (j - 2.5) / 4, Math.sin(m)]); }
        h.box(x, y, z, 1.1, 1.5, 1.1, [1, 0], C('#6b4c2e'), C('#3c2a18'));
        for (const [ax, az] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) h.quad([x + ax, y + 1.5, z + az], [x + ax + 0.12, y + 1.5, z + az], [x + ax * 0.9 + 0.12, y + 4.2, z + az * 0.9], [x + ax * 0.9, y + 4.2, z + az * 0.9], C('#2b2b2b'), [ax, 0, az]);
      }
    }
  }

  const calm = () => window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  FP.Trackside = {
    LAYOUT, CELLS, seats, plan, paint, build,
    update(w, dt) { if (!w.wind || !w.tier) return; if (w.still == null) w.still = calm(); if (!w.still) { w.wind.value += dt; for (const m of w.spin || []) m.rotation.z += dt * 0.7; } }
  };
})();
