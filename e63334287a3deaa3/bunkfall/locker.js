/*
 * Bed Battles' Locker: how its looks are drawn. Who may see it, what is owned, the odds and the screen are ../lockerkit.js; the
 * names and rarities are ../shop/catalog/bunkfall.js (a look's number is its place in that list). Fetched by ../gameshop.js
 * (data-looks) for someone who may see it; it hooks in through window.BedLooks (set up in pix.js), which sleepers.js, isles.js
 * and index.html ask before they draw a player, a blade, a bed or an island.
 *
 * LOOKS ONLY, and in this game you have to read other players at a glance, so:
 *   - every outfit is the plain figure's size, wears the team's icon on its back and has its hat, cape or sleeves in the team's
 *     colour; none of it is a breastplate, and bought armour is drawn over it, so who has what armour shows as ever
 *   - every blade keeps its guard, pommel and cutting edge in what it is really made of (stick, flint, steel, moonstone)
 *   - every bed stays inside its two cells, no taller than the plain one, with the team's colour and icon on it
 *   - an island look repaints a home island's own blocks and plants, never a block anyone can place, stand behind or break
 *   - a knockout effect is over in two seconds, and a dance starts when the match has ended
 * All of it is boxes and pictures at 16 pixels to a block, like everything else here.
 */
(function () {
  'use strict';
  const LK = window.BedLooks, T3 = window.THREE, MK = window.MK, BF = window.__BF; if (!window.BackRoomLockerKit || !LK || !BF || !LK.game) return;
  const { TEAMS, SL, IS, GR, PK, GY, B } = BF, GAME = LK.game, PI = Math.PI, TAU = PI * 2, sin = Math.sin, cos = Math.cos, abs = Math.abs, floor = Math.floor, max = Math.max, min = Math.min, hex2 = (v) => Math.round(max(0, min(1, v)) * 255).toString(16).padStart(2, '0'), mix = (a, b, t) => { const p = MK.rgb(a), q = MK.rgb(b); return '#' + p.map((v, i) => hex2(v + (q[i] - v) * t)).join(''); };
  const CREAM = '#fff1dc', INK = '#241d42', GOLD = '#dba53c', GOLDL = '#ffe9a8', GOLDD = '#9c6a1e', clamp = (x, a, b) => max(a, min(b, x)), rng = (s) => () => (s = s * 16807 % 2147483647) / 2147483647;
  const HUES = ['#f4504e', '#ff9a3c', '#ffd94a', '#5fd46a', '#4aa8ff', '#a56bff'];
  let KIT = null;

  // a picture sheet of its own, made the first time it is needed, so the game's own sheet never fills up
  let sheet = null; const LP = () => sheet || (sheet = window.BBPix({ THREE: T3, MK }));
  const patch = (t, x, y) => SL.patch(t, floor(x), floor(y)), box = (...a) => LP().box(...a), join = PK.join, speck = PK.speck, hash = PK.hash, cache = new Map(), once = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };
  /*
   * art(p, o): how a box is painted. o.f, o.k, o.s: rows of letters for the front, the back and the sides (their front edge at the left), each a
   * colour of p; '.' and what isn't drawn is o.base. o.t, o.b: top and bottom. A colour may be a function of (x, y, face). o.icon: the team
   * whose icon goes on the back. o.k0: how uneven the cloth is.
   */
  const art = (p, o) => (f, x, y, w, h) => {
    if (o.icon != null && f === 'k') { const q = patch(o.icon, x - (o.ix || 0), y - (o.iy == null ? 1 : o.iy)); if (q) return q; }
    const side = f === 'l' || f === 'r', rows = o[f] || (side && o.s), xx = f === 'r' && !o.r ? w - 1 - x : x, ch = rows && typeof rows !== 'string' && rows[y] && rows[y][xx];
    let c = ch && ch !== '.' ? p[ch] : (f === 't' || f === 'b') && typeof o[f] === 'string' ? o[f] : o.base; if (typeof c === 'function') c = c(xx, y, f, w, h);
    return typeof c === 'string' && c.length === 7 ? speck(c, x, y, o.k0 == null ? 0.05 : o.k0, o.n || 1) : c;
  };
  const flat = (c, k) => (f, x, y) => speck(c, x, y, k == null ? 0.05 : k, 3), up = (c, a) => mix(c, '#ffffff', a), down = (c, a) => mix(c, '#1a1030', a);

  // ---------------------------------------------------------------- outfits
  // Six joints, as in sleepers.js: 0 the body (8 x 9 x 5, from the hips up), 1 the head (10 x 9 x 9), 2 and 3 the arms (3 x 9 x 4,
  // hanging from 1 to -8), 4 and 5 the legs (4 x 8 x 4, down to -8). The head itself, with its face and hair, is the player's own.
  const SK = SL.SKIN;
  function maker(no, t, L) {
    const G = [], bones = [], id = 'o' + no + 't' + t, skin = SK[L.skin]; let n = 0;
    const c = { t, T: TEAMS[t], C: TEAMS[t].col, D: TEAMS[t].dark, L, skin, G, bones, pat: (x, y) => SL.pat(t, x, y),
      add(bone, w, h, d, x, y, z, paint, o) { o = o || {}; G.push(box(w, h, d, x, y, z, paint, Object.assign({}, o, typeof paint === 'string' ? null : { key: id + (o.key || 'n' + n) + (o.skin ? 's' + L.skin : '') }))); bones.push(bone); n++; },
      put(bone, g) { G.push(g); bones.push(bone); },
      both(fn) { for (const s of [-1, 1]) fn(s, s < 0 ? 0 : 1); },
      body(p, o) { c.add(0, 8, 9, 5, 0, 0, 0, art(p, Object.assign({ icon: t }, o)), { key: 'body' }); },
      // o.bare: how many rows of the arm, from the bottom, are the player's own skin (2: just the hand); o.glove: a colour instead
      arms(p, o) { const bare = o.bare == null ? 2 : o.bare, a = art(p, o); c.both((s, i) => c.add(2 + i, 3, 9, 4, s * 0.6, -8, 0, (f, x, y, w, h) => { const e = f === 'b' ? 0 : f === 't' ? 99 : h - 1 - y; return e < bare ? (o.glove ? speck(o.glove, x, y, 0.06) : speck(e || x % 2 === 0 ? skin : mix(skin, '#6a2f4a', 0.16), x, y, 0.03)) : a(f, x, y, w, h); }, { key: 'arm', skin: 1 })); },
      legs(p, o) { const bare = o.bare || [9, 9], a = art(p, o); c.both((s, i) => c.add(4 + i, 4, 8, 4, 0, -8, 0, (f, x, y, w, h) => f !== 't' && f !== 'b' && y >= bare[0] && y <= bare[1] ? speck(skin, x, y, 0.035) : a(f, x, y, w, h), { key: 'leg', skin: 1 })); },
      shoes(p, o, tall) { const a = art(p, o); c.both((s, i) => { c.add(4 + i, 4, 2, 5, 0, -8, -0.4, a, { key: 'shoe', grow: 0.35 }); if (tall) c.add(4 + i, 4, tall, 4, 0, -6, 0, art(p, Object.assign({}, o, { f: o.uf, k: null, s: o.us, base: o.ub || o.base })), { key: 'boot', grow: 0.3 }); }); }
    }; return c;
  }
  const SHOE = ['....', 'dddd'], shoe = (c, col, sole, lace) => c.shoes({ d: sole, l: lace || sole }, { base: col, f: lace ? ['.ll.', 'dddd'] : SHOE, k: SHOE, s: ['.....', 'ddddd'], b: sole });
  const OUT = [null,
    // 1 Camp Counselor: a khaki vest over the team's shirt, a neckerchief, and a wide hat
    (c) => {
      const K = '#c8a86c', KD = '#9d7f48';
      c.body({ k: K, d: KD, C: c.C, D: c.D, w: CREAM, b: '#6b4a2c', r: '#e9c25a' }, { base: K, f: ['CDCCCCDC', '.CDCCDC.', '..CDDC..', '.d.CC.d.', 'dd.DD.dd', 'd..rr..d', '........', 'bbbrrbbb', 'dddddddd'], s: ['.....', '.....', '.....', '.ddd.', '.d.d.', '.ddd.', '.....', 'bbbbb', 'ddddd'], t: c.C });
      c.arms({ C: c.C, D: c.D, w: CREAM }, { base: c.C, bare: 4, f: ['...', '...', '...', '...', 'www'], k: ['...', '...', '...', '...', 'www'], s: ['....', '.ww.', '.ww.', '....', 'wwww'] });
      c.legs({ k: KD, w: CREAM, C: c.C }, { base: KD, bare: [3, 4], f: ['....', '....', '....', '', '', 'CCCC', 'wwww', 'wwww'], k: ['....', '....', '....', '', '', 'CCCC', 'wwww', 'wwww'], s: ['....', '....', '....', '', '', 'CCCC', 'wwww', 'wwww'] }); shoe(c, '#6b4a2c', '#3f2a1a', '#e9c25a');
      c.add(0, 9, 2, 6, 0, 7.6, 0, art({ C: c.C, D: c.D }, { base: c.C, f: ['.D.DD.D..', '..DCCD...'], k: ['.........', '..DCCCD..'], t: c.C }), { grow: 0.1 }); c.add(0, 1, 1, 1, 0, 6.6, -2.9, '#e9c25a');
      const H = '#b98f52', F = flat(H, 0.07); c.add(1, 15, 1, 14, 0, 7.6, 0, (f, x, y, w, h) => f === 't' && (x === 0 || y === 0 || x === w - 1 || y === h - 1) ? down(H, 0.22) : F(f, x, y)); c.add(1, 10, 2, 9, 0, 8.6, 0, flat(c.C), { grow: 0.35 }); c.add(1, 9, 2, 8, 0, 10.6, 0, F); c.add(1, 5, 1, 5, 0, 12.2, 0, F, { grow: 0.3 }); c.add(1, 2, 2, 1, 0, 8.4, -5.1, '#e9c25a');
    },
    // 2 Builder Overalls: denim over the team's pajama shirt, a tool belt and a hard hat
    (c) => {
      const J = '#4a6896', JD = '#33496e', p = { P: (x, y) => c.pat(x, y), j: J, d: JD, y: '#e2c067', w: '#dfe6ee', b: '#8a5a30' };
      c.body(p, { base: J, f: ['jPPPPPPj', 'jPPPPPPj', 'yjjjjjjy', 'jjjjjjjj', 'jjddddjj', 'jjdwwdjj', 'jjddddjj', 'bbbyybbb', 'bbbbbbbb'], k: ['jPPPPPPj', 'PjPPPPjP', 'PPjPPjPP', 'PPPjjPPP', 'jjjjjjjj', 'jjjjjjjj', 'jjjjjjjj', 'bbbbbbbb', 'bbbbbbbb'], s: ['PPPPP', 'PPPPP', 'PPPPP', 'PPPPP', 'jjjjj', 'jjjjj', 'jjjjj', 'bbbbb', 'bbbbb'], t: c.C, icon: null });
      c.add(0, 5, 5, 0.6, 0, 3.6, 2.7, (f, x, y) => f === 'k' ? patch(c.t, x + 1, y + 1) || CREAM : CREAM); c.add(0, 2, 4, 3, 4.6, -2.4, 0, art({ y: '#e2c067' }, { base: '#8a5a30', s: ['yyy', '...', '...', '...'] })); c.add(0, 1, 5, 1, -4.6, -3.4, -0.6, '#9a6c40'); c.add(0, 1, 2, 3, -4.6, 0.6, -0.6, '#c3cad6');
      c.arms(p, { base: (x, y) => c.pat(x + 1, y), bare: 3, glove: '#d1a05c', f: ['...', '...', '...', '...', '...', 'www'], k: ['...', '...', '...', '...', '...', 'www'], s: ['....', '....', '....', '....', '....', 'wwww'] });
      c.legs(p, { base: J, f: ['....', '....', '.dd.', '.dd.', '....', 'yyyy'], k: ['.dd.', '....', '....', '....', '....', 'yyyy'], s: ['.dd.', '.dd.', '....', '....', '....', 'yyyy'] }); shoe(c, '#8a5a30', '#4c3019', '#e2c067');
      const H = c.C; c.add(1, 12, 1, 12, 0, 7.4, -0.8, flat(c.D)); c.add(1, 11, 3, 10, 0, 8.4, 0, art({ w: '#ffffff' }, { base: H, f: ['....www....', '....www....', '....www....'], k: ['....www....', '....www....', '....www....'], t: H })); c.add(1, 8, 1, 7, 0, 11.4, 0, flat(up(H, 0.12))); c.add(1, 3, 1, 10, 0, 11.9, 0, flat('#ffffff', 0.03)); c.add(1, 3, 2, 1, 0, 9, -5.4, '#ffe9a0', { glow: 1.35 });
    },
    // 3 Hiking Gear: a fleece, a beanie, and a pack with a bedroll on it
    (c) => {
      const Z = down(c.C, 0.14), G = '#6e6a58', p = { d: c.D, z: '#e8ecf2', w: CREAM, o: Z, g: '#55513f', r: '#e9c25a', b: '#4a3626' };
      c.body(p, { base: c.C, f: ['wwdzzdww', 'ooozzooo', '...zz...', '...zd...', '...zz...', '.dd.zdd.', '...dz...', '...zz...', 'dddddddd'], s: ['wwwww', '.....', '.....', '.....', '.....', '.....', '.....', '.....', 'ddddd'], t: c.C });
      c.both((s) => { c.add(0, 1, 9, 6, s * 2.9, 0.2, 0, flat('#4a3626')); });
      c.add(0, 8, 8, 4, 0, 0.4, 4.4, art({ d: '#3d5a44', r: '#e9c25a', l: '#5f8563' }, { base: '#4c7055', k: ['dddddddd', '........', '........', '........', '........', '........', '........', 'dddddddd'], s: ['dddd', '....', '.dd.', '.rr.', '.dd.', '....', '....', 'dddd'], t: '#5f8563', icon: c.t, iy: 0.5 })); c.add(0, 10, 3, 3, 0, 8.4, 4.2, art({ C: c.C, w: CREAM }, { base: c.C, k: ['..w....w..', '..w....w..', '..w....w..'], s: ['www', 'wCw', 'www'], t: c.C })); c.add(0, 1, 6, 1, 4.9, 0.6, 5, '#b98d58');
      c.arms(p, { base: c.C, f: ['', '', 'www', '', '', '', 'ddd'], k: ['', '', 'www', '', '', '', 'ddd'], s: ['', '', 'wwww', '', '', '', 'dddd'] });
      c.legs(p, { base: G, f: ['....', '....', '....', 'gggg', '....', '....', 'wwww'], k: ['....', '....', '....', 'gggg', '....', '....', 'wwww'], s: ['....', '.gg.', '.gg.', 'gggg', '....', '....', 'wwww'] }); shoe(c, '#7d5230', '#3a271a', '#f4504e');
      const knit = (f, x, y) => speck((x + y) % 2 ? c.C : up(c.C, 0.2), x, y, 0.05); c.add(1, 10, 2, 9, 0, 7.4, 0, (f, x, y) => speck(x % 2 ? CREAM : mix(CREAM, c.C, 0.25), x, y, 0.04), { grow: 0.8 }); c.add(1, 10, 2, 9, 0, 9.4, 0, (f, x, y) => f === 't' ? knit(f, x, y) : y ? c.D : knit(f, x, y), { grow: 0.3 }); c.add(1, 8, 1, 7, 0, 11.4, 0, knit); c.add(1, 3, 2.4, 3, 0, 11.6, 0, flat(CREAM, 0.09));
    },
    // 4 Cozy Pajamas: a bear, all the way up to the ears
    (c) => {
      const F = c.C, FL = up(c.C, 0.18), fur = (x, y) => (x * 3 + y * 5) % 7 === 0 ? FL : (x * 5 + y * 3) % 11 === 0 ? down(c.C, 0.1) : F, p = { w: CREAM, b: mix(CREAM, c.C, 0.14), z: c.D };
      c.body(p, { base: fur, f: ['.wwzzww.', '.wwzzww.', 'wwbzzbww', 'wwwzzwww', 'wbwzzwbw', 'wwwzzwww', 'wwwzzwww', '.wbzzbw.', '..wwww..'], icon: c.t, t: F });
      c.arms(p, { base: fur, glove: c.D, f: ['...', '...', '...', '...', '...', '...', 'www'], k: ['...', '...', '...', '...', '...', '...', 'www'], s: ['....', '....', '....', '....', '....', '....', 'wwww'] }); c.legs(p, { base: fur }); c.shoes({ w: CREAM, p: '#ffb3a8' }, { base: c.D, f: ['w.w.', 'wwww'], k: ['....', '....'], s: ['.....', '.....'], b: CREAM });
      c.add(0, 3, 3, 2, 0, -1.6, 3.2, flat(CREAM, 0.08));
      const h = (f, x, y) => speck(fur(x, y), x, y, 0.06); c.add(1, 10, 2, 9, 0, 8.6, 0, h, { grow: 0.8 }); c.add(1, 10, 9, 1, 0, 0, 4.9, h, { grow: 0.8 }); c.both((s) => { c.add(1, 1, 9, 6, s * 5.3, 0, 1.4, h, { grow: 0.45 }); c.add(1, 3.4, 3.4, 2, s * 4.2, 10.2, -0.6, (f, x, y, w) => f === 'f' && y > 0 && x > 0 && x < w - 1 ? '#ffb3a8' : h(f, x, y)); });
      c.add(1, 10, 1, 1, 0, 8, -4.8, flat(CREAM, 0.06), { grow: 0.3 }); c.both((s) => c.add(1, 1, 8, 1, s * 5.2, 0, -2.2, flat(CREAM, 0.06), { grow: 0.3 }));
    },
    // 5 Sky Pilot: a sheepskin jacket, a leather cap with goggles, and a scarf in the wind
    (c) => {
      const J = '#7a4a2c', p = { l: '#94613b', d: '#55311b', w: CREAM, W: '#e6d6ba', g: GOLD, k: '#2c2430', C: c.C, D: c.D };
      c.body(p, { base: J, f: ['wwWkkWww', 'wWl.d.Ww', '...ld...', '.g.ld...', '...ld...', '...ld...', '.dd..dd.', 'dddggddd', 'wWwWwWwW'], s: ['wwwww', '.....', '.....', '..d..', '..d..', '..d..', '.....', 'ddddd', 'WwWwW'], t: CREAM });
      c.arms(p, { base: J, f: ['...', '.l.', 'CCC', 'CCC', '...', '...', 'wWw'], k: ['...', '...', 'CCC', 'CCC', '...', '...', 'WwW'], s: ['....', '....', 'CCCC', 'CCCC', '....', '....', 'wWwW'], bare: 2, glove: '#4a3020' });
      c.legs(p, { base: c.C, f: ['....', '....', '....', 'DDDD', 'kkkk', 'kkkk', 'kkkk'], k: ['....', '....', '....', 'DDDD', 'kkkk', 'kkkk', 'kkkk'], s: ['.DD.', '.DD.', '....', 'DDDD', 'kgkk', 'kkkk', 'kkkk'] }); shoe(c, '#3a2f3c', '#1f1822', GOLD);
      const sc = (f, x, y) => speck((f === 'k' || f === 'f' ? y : x) % 4 < 2 ? c.C : CREAM, x, y, 0.04); c.add(0, 9, 2, 6, 0, 7.7, 0, (f, x, y) => speck(x % 4 < 2 ? c.C : CREAM, x, y, 0.04), { grow: 0.35 }); c.add(0, 2, 9, 1, -4.4, 0, 3.4, sc); c.add(0, 2, 6, 1, -4.9, 2.6, 4.5, sc);
      const cap = flat(J, 0.08); c.add(1, 10, 3, 9, 0, 7.2, 0, cap, { grow: 0.6 }); c.add(1, 8, 1.6, 7, 0, 10.6, 0, cap); c.add(1, 10, 6, 4, 0, 1.6, 2.6, art({ w: CREAM }, { base: J, s: ['....', '....', '....', '....', '....', 'wwww'], k: ['..........', '..........', '..........', '..........', '..........', 'wwwwwwwwww'] }), { grow: 0.55 }); c.both((s) => c.add(1, 1, 7, 4, s * 5.3, 0.4, -0.6, art({ w: CREAM, C: c.C }, { base: J, s: ['....', '.CC.', 'CCCC', 'CCCC', '.CC.', '....', 'wwww'] }), { grow: 0.3 }));
      c.add(1, 11, 1, 10, 0, 8.6, 0, flat('#2c2430', 0.05), { grow: 0.35 }); c.both((s) => c.add(1, 4, 3, 1.4, s * 2.4, 7.8, -5.4, art({ l: '#cfeaf6', s: '#ffffff', b: '#7fb6cf' }, { base: GOLD, f: ['.sl.', '.lb.', '....'], t: GOLDL })));
    },
    // 6 Cloud Jumper: a white jump suit with cloud cuffs, a parachute and its straps
    (c) => {
      const W = '#f1f6fb', S = '#cfe0ee', p = { s: S, C: c.C, D: c.D, g: '#8f97a6', G: '#5a6270', w: '#ffffff' };
      c.body(p, { base: W, f: ['CC.ss.CC', 'DC.ss.CD', '.CC..CC.', '..gCCg..', 'ssgCCgss', '..CggC..', '.CC..CC.', 'CC....CC', 'CDDDDDDC'], s: ['C...C', '.....', '.....', 'ssss.', '.....', '.....', '.ssss', '.....', 'CCCCC'], t: W });
      c.add(0, 8, 8, 3, 0, 0.6, 3.9, art(p, { base: c.C, k: ['DDDDDDDD', '........', '........', '........', '........', '........', '........', 'DDDDDDDD'], s: ['DDD', '...', 'www', '...', '...', 'www', '...', 'DDD'], t: up(c.C, 0.2), icon: c.t, iy: 0.5 })); c.add(0, 1, 2, 1, 4.4, 3.4, -2.4, '#ff5a4e');
      c.arms(p, { base: c.C, f: ['www'], k: ['www'], s: ['wwww', '', '.ww.'] }); c.both((s, i) => c.add(2 + i, 3, 2, 4, s * 0.6, -6, 0, flat('#ffffff', 0.07), { grow: 0.8 }));
      c.legs(p, { base: W, f: ['....', '....', 'CCCC', '....', 'ssss'], k: ['....', '....', 'CCCC', '....', 'ssss'], s: ['.CC.', '.CC.', 'CCCC', '....', 'ssss'] }); shoe(c, '#dfe9f2', '#9db4c8'); c.both((s, i) => { c.add(4 + i, 5, 2, 5.6, 0, -8, -0.4, (f, x, y) => y ? '#ffffff' : speck('#ffffff', x, y, 0.08), { grow: 0.45 }); });
      c.add(1, 10, 3, 9, 0, 8, 0, art(p, { base: W, f: ['....CC....', '....CC....', 'ssssCCssss'], k: ['....CC....', '....CC....', 'ssssCCssss'], s: ['.........', '..CCCCC..', 'sssssssss'], t: W }), { grow: 0.75 }); c.add(1, 8, 1.4, 7, 0, 11.6, 0, flat(W, 0.04)); c.add(1, 3, 1, 9, 0, 12.2, 0, flat(c.C)); c.add(1, 10, 2, 1, 0, 8.4, -5.4, (f, x, y) => y ? '#7fb6cf' : x % 5 < 2 ? '#ffffff' : '#bfe4f4');
      c.both((s) => c.add(1, 1.4, 4, 4, s * 5.4, 4.6, 0, flat(c.C), { grow: 0.2 })); c.add(1, 10, 8, 1, 0, 0.6, 4.8, art(p, { base: W, k: ['..........', '..........', '..........', '..........', '..........', '..........', '..........', 'CCCCCCCCCC'] }), { grow: 0.6 });
    },
    // 7 Tin Helmet Hero: a saucepan, a blanket for a cape, and a wooden spoon
    (c) => {
      const S = '#b9905c', p = { P: (x, y) => c.pat(x, y), d: '#8d6a3e', r: '#e8dcc0', R: '#b9a57c', C: c.C, D: c.D, y: '#f0cf5a' };
      c.body(p, { base: S, f: ['PP....PP', 'P.d..d.P', '...yy...', '.yyyyyy.', '..yyyy..', '..y..y..', '.dd..dd.', 'rRrrRrrR', 'd..dd..d'], s: ['.....', '..d..', '.....', '.d...', '.....', '...d.', '.....', 'rRrrR', 'd..d.'], t: S, icon: null });
      c.arms(p, { base: (x, y) => c.pat(x + 1, y), f: ['', '', '', '', '', '', 'rRr'], k: ['', '', '', '', '', '', 'RrR'], s: ['', '', '', '', '', '', 'rRrR'] }); c.legs(p, { base: (x, y) => c.pat(x + 2, y + 1), f: ['', '', '', '.dd.'] }); shoe(c, '#5b6b3c', '#37431f');
      c.both((s, i) => c.add(4 + i, 4, 3, 4, 0, -6, 0, flat('#5b6b3c', 0.06), { grow: 0.3 }));
      const cape = (f, x, y, w, h) => { if (f !== 'k') return SL.pat(c.t, x + 1, y); if (y === h - 1 || x === 0 || x === w - 1) return CREAM; const q = patch(c.t, x - 2, y - 2); return q || SL.pat(c.t, x, y); }; c.add(0, 11, 14, 1, 0, -5.4, 3.6, cape); c.add(0, 10, 2, 6, 0, 7.8, 0, (f, x, y) => SL.pat(c.t, x, y + 1), { grow: 0.2 }); c.add(0, 2, 2, 1, 0, 7.2, -3.6, '#e8dcc0');
      const tin = (f, x, y, w, h) => f === 't' ? speck(x === 0 || y === 0 ? '#e9eef4' : '#c0c8d2', x, y, 0.06) : x === 1 || x === 2 ? '#f2f6fa' : y === h - 1 ? '#8b94a1' : speck(x > w - 3 ? '#98a2af' : '#b9c1cc', x, y, 0.05); c.add(1, 11, 4, 10, 0, 8, 0, tin, { grow: 0.4 }); c.add(1, 12, 1, 11, 0, 7.4, 0, flat('#dfe5ec', 0.04), { grow: 0.4 }); c.add(1, 2, 1, 7, 0, 10, 7.6, flat('#3a3440', 0.05)); c.add(1, 2, 2, 1, 0, 9.4, 11, '#8b94a1'); c.add(1, 11, 1, 10, 0, 9, 0, flat(c.C), { grow: 0.55 });
    },
    // 8 Jungle Scout: leaves for a cape, a bush hat with a feather, binoculars
    (c) => {
      const K = '#6b7a3f', p = { d: '#4a5829', l: '#86a04c', C: c.C, D: c.D, b: '#5a3c24', y: '#e2c067', k: '#2c2a30', g: '#a9d5e8' };
      c.body(p, { base: K, f: ['.d.CC.d.', '..DCCD..', 'bkkbbkkb', 'bkgkkgkb', 'kkkbbkkk', '.d....d.', '...l....', 'bbbyybbb', '.d..l.d.'], s: ['.d...', '...l.', '.....', '.l.d.', '.....', '..d..', '.....', 'bbbbb', '.d..l'], t: K, icon: null });
      c.arms(p, { base: c.C, f: ['DDD', '...', '...', 'lld', '...', '...', 'ddd'], k: ['DDD', '...', '...', 'dll', '...', '...', 'ddd'], s: ['DDDD', '....', '....', 'ldll', '....', '....', 'dddd']}); c.legs(p, { base: '#5a5236', f: ['....', '....', '.dd.', '.dd.', '....', 'bbbb', 'bbbb'], k: ['....', '....', '....', '....', '....', 'bbbb', 'bbbb'], s: ['....', '.dd.', '.dd.', '....', '....', 'bbbb', 'bbbb'] }); shoe(c, '#5a3c24', '#2f1f12', '#e2c067');
      const leaf = ['#5e8a34', '#4c7429', '#76a544', '#3d5f22']; let i = 0; for (const [x, y, w, h] of [[-3.6, 5.4, 4, 4], [3.6, 5.2, 4, 4], [0, 5.8, 4, 4], [-2.4, 2, 5, 5], [2.6, 1.8, 5, 5], [-3.6, -1.6, 4, 5], [3.4, -1.8, 4, 5], [0, -2.6, 5, 5]]) { const q = leaf[i % 4], z = 3 + (i % 3) * 0.45; c.add(0, w, h, 1, x, y, z, (f, a, b, W, H) => a === floor(W / 2) ? up(q, 0.22) : speck((a + b) % 3 === 0 ? down(q, 0.14) : q, a, b, 0.07)); i++; }
      c.add(0, 7, 7, 0.6, 0, 1, 4.6, (f, x, y) => f === 'k' ? patch(c.t, x, y) || '#4c7429' : '#4c7429');
      const H = flat('#7d6a42', 0.08); c.add(1, 14, 1, 13, 0, 7.6, 0, (f, x, y, w, h) => (x < 2 || x > w - 3) && f === 't' ? speck('#6a5936', x, y, 0.07) : H(f, x, y)); c.add(1, 10, 2, 9, 0, 8.6, 0, flat(c.C), { grow: 0.35 }); c.add(1, 9, 2, 8, 0, 10.6, 0, H); c.add(1, 1, 5, 2, 5.6, 8.6, 1.2, (f, x, y) => y % 2 ? c.C : up(c.C, 0.35)); c.add(1, 3, 1, 3, -4.6, 8.8, -4.2, '#76a544'); c.both((s) => c.add(1, 1, 1, 9, s * 7, 8.4, 0, H));
    },
    // 9 Crystal Guard: a dark tunic with crystals grown on it, glowing in the team's colour
    (c) => {
      const N = '#3a3358', g = up(c.C, 0.45), g2 = up(c.C, 0.12), p = { d: '#2a2444', l: '#524a78', g, h: '#ffffff', C: c.C, D: c.D, s: '#cfd3e6' };
      c.body(p, { base: N, f: ['CCdggdCC', 'lCCggCCl', '.lCCCCl.', '..lCCl..', '...gg...', '..ghCg..', '...gg...', 'ssssssss', '.dCCCCd.'], s: ['.....', '.l...', '.....', '...l.', '.....', '.l...', '.....', 'sssss', '.d.d.'], t: N });
      c.arms(p, { base: c.C, f: ['ddd', '.g.', '...', '...', '.g.', '...', 'ddd'], k: ['ddd', '...', '.g.', '...', '...', '...', 'ddd'], s: ['dddd', '....', '.gg.', '....', '....', '.g..', 'dddd'] }); c.legs(p, { base: N, f: ['....', '....', '....', 'llll', '.gg.', '....', 'CCCC'], k: ['....', '....', '....', 'llll', '....', '....', 'CCCC'], s: ['....', '.l..', '....', 'llll', '.gg.', '....', 'CCCC'] }); shoe(c, '#2a2444', '#17122c', g);
      const shard = (b, x, y, z, w, h, k) => { const q = (f, a, d, W, H) => f === 't' ? '#ffffff' : a === 0 ? up(g, 0.4) : a === W - 1 && W > 1 ? g2 : d > H - 2 ? c.C : g; c.add(b, w, h, w, x, y, z, q, { glow: 1.18, key: 'sh' + w + 'x' + h }); if (k) c.add(b, max(1, w - 1), 1, max(1, w - 1), x, y + h, z, '#ffffff', { glow: 1.2 }); };
      shard(0, -4.2, 5, 3.4, 2, 5, 1); shard(0, 4.2, 4.6, 3.4, 2, 4, 1); shard(0, -4.4, 1.6, 3, 1, 3, 1); shard(0, 4.4, 1, 3, 1, 3, 1); shard(0, 0, 8.2, 3.6, 2, 2, 1);
      c.add(1, 10, 2, 9, 0, 7.6, 0, art(p, { base: '#cfd3e6', f: ['.C..gg..C.', '.C..gg..C.'], k: ['.C..CC..C.', '.C..CC..C.'], s: ['..C..C..C', '..C..C..C'], t: '#8d86b4' }), { grow: 0.8 }); c.add(1, 9, 1, 8, 0, 9.4, 0, flat(N)); shard(1, 0, 9.8, -4, 2, 3, 1); shard(1, -3, 9.8, -3.8, 2, 2, 1); shard(1, 3, 9.8, -3.8, 2, 2, 1); shard(1, -4.4, 9.8, 0, 2, 2, 1); shard(1, 4.4, 9.8, 0, 2, 2, 1); shard(1, 0, 9.8, 3.6, 2, 2, 1); shard(1, 0.6, 9.8, 0, 2, 2.6, 0);
    },
    // 10 Storm Rider: a rain cape, lightning down the sleeves, and a small thundercloud for a hat
    (c) => {
      const N = '#3c4660', Y = '#fff09a', p = { d: '#2b3348', l: '#54607e', y: Y, C: c.C, D: c.D, w: '#eef3fa' };
      c.body(p, { base: N, f: ['CC.dd.CC', '...yy...', '..yy....', '.yyyy...', '...yy...', '..yy....', '..y.....', 'DDDDDDDD', '.d.d.d.d'], s: ['.....', '.l...', '.....', '...l.', '.....', '.l...', '.....', 'DDDDD', 'd.d.d'], t: N, icon: null });
      c.arms(p, { base: c.C, f: ['...', '.y.', 'yy.', 'yyy', '.yy', '.y.', 'ddd'], k: ['...', '...', '...', '...', '...', '...', 'ddd'], s: ['....', '....', 'DDDD', '....', '....', '....', 'dddd'] }); c.legs(p, { base: N, f: ['....', '....', '....', '....', 'dddd', 'dddd', 'yddd'], k: ['....', '....', '....', '....', 'dddd', 'dddd', 'dddd'], s: ['.l..', '.l..', '....', '....', 'dddd', 'dyyd', 'dddd'] }); shoe(c, '#2b3348', '#fff09a', Y);
      const cape = (f, x, y, w, h) => { if (f !== 'k') return speck(c.D, x, y, 0.05); const e = h - 1 - y; if (e < 2 && (x + e) % 4 === 0) return Y; const q = patch(c.t, x - 2, y - 2); return q || speck(y > h - 5 ? c.D : c.C, x, y, 0.06); }; c.add(0, 11, 13, 1, 0, -4.6, 3.6, cape); c.add(0, 10, 2, 6.4, 0, 7.6, 0, flat('#8d9ab4', 0.1), { grow: 0.4 });
      const cl = (k) => (f, x, y) => speck(f === 't' ? '#c3cee2' : y > k ? '#707d9c' : '#96a4c0', x, y, 0.09); c.add(1, 12, 3, 11, 0, 7.8, 0, cl(1)); c.add(1, 9, 3, 8, -0.8, 10, 0.4, cl(1)); c.add(1, 5, 2, 5, -1.6, 11.8, 0.6, cl(0)); c.add(1, 4, 3, 5, 5.2, 8.6, -1, cl(1)); c.add(1, 4, 3, 5, -5.2, 8.2, 1.4, cl(1));
      const bolt = (x, y, z) => { c.add(1, 2, 2, 1, x, y, z, Y, { glow: 1.4 }); c.add(1, 2, 2, 1, x + 1, y - 1.6, z, Y, { glow: 1.4 }); c.add(1, 1, 2, 1, x + 0.2, y - 3.2, z, Y, { glow: 1.4 }); }; bolt(5.4, 6.6, -5.4); c.add(1, 1, 2, 1, -5.8, 6.4, 5, '#9fd8f4', { glow: 1.2 }); c.add(1, 1, 2, 1, -2, 5.8, 6, '#9fd8f4', { glow: 1.2 });
    },
    // 11 Cove Captain: a long coat with brass buttons, a three-cornered hat and somebody on the shoulder
    (c) => {
      const p = { w: '#fbf6ea', W: '#d9d0bd', g: GOLD, G: GOLDL, D: c.D, d: down(c.D, 0.25), k: '#2b2230', b: '#5a3a26', r: '#3a2f4a' };
      c.body(p, { base: c.C, f: ['DDwwwwDD', 'gDwWWwDg', '.DwwwwD.', 'g.wWWw.g', '.DwwwwD.', 'g.wWWw.g', 'kkkGGkkk', '.D.gg.D.', 'gD.kk.Dg'], s: ['DDDDD', '.....', '.....', '.....', '.....', '.....', 'kkkkk', '.....', 'ggggg'], t: c.D });
      c.arms(p, { base: c.C, f: ['ggg', '...', '...', '...', 'DDD', 'gDg', 'www'], k: ['ggg', '...', '...', '...', 'DDD', 'DgD', 'www'], s: ['gGgg', '....', '....', '....', 'DDDD', 'DgDg', 'wwww'] }); c.both((s, i) => { c.add(4 + i, 4, 5, 4, 0, -5, 0, art(p, { base: c.C, f: i ? ['....', '....', '....', '....', 'gggg'] : ['....', '....', '....', '....', 'gggg'], k: ['....', '....', '....', '....', 'gggg'], s: ['....', '....', '....', '....', 'gggg'], t: c.C }), { grow: 0.5, key: 'tail' }); });
      c.legs(p, { base: '#efe6d2', f: ['r.r.', 'r.r.', 'r.r.', 'r.r.', 'r.r.', 'kkkk', 'kkkk'], k: ['r.r.', 'r.r.', 'r.r.', 'r.r.', 'r.r.', 'kkkk', 'kkkk'], s: ['r.r.', 'r.r.', 'r.r.', 'r.r.', 'r.r.', 'kkkk', 'kkkk'] }); shoe(c, '#2b2230', '#151019', GOLD);
      c.add(0, 4, 3, 1, 0, 6.4, -3, (f, x, y) => (x + y) % 2 ? '#ffffff' : '#e4dcca');
      const H = '#33283c', h = (f, x, y, w, k) => f !== 't' && f !== 'b' && y === 0 ? c.C : speck(H, x, y, 0.07); c.add(1, 10, 3, 9, 0, 8.4, 0.4, flat(H, 0.07)); c.add(1, 14, 3, 1.4, 0, 7.8, -4.6, (f, x, y, w) => y === 0 ? GOLD : f === 'f' ? (patch(c.t, x - 3.5 | 0, -9) || (x > 5 && x < 8 && y === 1 ? '#ffffff' : speck(H, x, y, 0.07))) : H); c.add(1, 1.4, 3, 9, 6.6, 7.8, 0.4, h); c.add(1, 1.4, 3, 9, -6.6, 7.8, 0.4, h); c.add(1, 9, 3, 1.4, 0, 7.8, 5.6, h); c.add(1, 4, 1.4, 4, 0, 11.2, 0.6, flat(H, 0.07));
      c.add(1, 1, 3, 5, 4.8, 10.2, 1.6, (f, x, y) => y ? c.C : up(c.C, 0.4)); c.add(1, 1, 2, 2, 4.8, 10, 4.8, c.C);
      const F = up(c.C, 0.22); c.add(0, 2, 3.4, 2.4, -5.6, 9.2, 1.2, (f, x, y) => y > 1 && f !== 'f' ? c.D : speck(F, x, y, 0.08)); c.add(0, 2, 2, 2, -5.6, 12.2, 0.6, (f, x, y) => (f === 'l' || f === 'r') && y === 0 ? (x === 0 ? '#ffffff' : INK) : F); c.add(0, 1, 1, 1, -5.6, 12.4, -0.8, '#ffb347'); c.add(0, 1.4, 3, 1, -5.6, 6.8, 2.6, c.D);
    },
    // 12 Cosmic Wizard: a robe of night sky with a planet on it, and a bent hat
    (c) => {
      const N = '#26224e', S = (x, y) => { const h = hash(x, y, 4); return h > 0.93 ? '#fff6c8' : h > 0.88 ? '#9fb2ff' : h < 0.2 ? '#322c66' : N; }, p = { C: c.C, D: c.D, g: GOLD, G: GOLDL, r: up(c.C, 0.4), n: '#1b1838', w: '#ffffff' };
      c.body(p, { base: S, f: ['CC.gg.CC', '.CCggCC.', '..CCCC..', '...rr..w', 'r.rCCr..', '.rCCrr..', '..rCC..r', 'gggggggg', '..CCCC..'], s: ['.....', '.....', '.....', '.....', '.....', '.....', '.....', 'ggggg', '.....'], t: N });
      c.arms(p, { base: S, f: ['CCC'], k: ['CCC'], s: ['CCCC'] }); c.both((s, i) => c.add(2 + i, 3, 4, 5, s * 0.6, -6.6, 0, art(p, { base: c.C, f: ['...', '...', '...', 'ggg'], k: ['...', '...', '...', 'ggg'], s: ['.....', '..r..', '.....', 'ggggg'], b: p.n }), { grow: 0.45, key: 'cuff' }));
      c.both((s, i) => c.add(4 + i, 4, 8, 5, 0, -7.4, 0, art(p, { base: S, f: ['....', '....', '....', '....', '....', '....', 'CCCC', 'gggg'], k: ['....', '....', '....', '....', '....', '....', 'CCCC', 'gggg'], s: ['.....', '.....', '.....', '.....', '.....', '.....', 'CCCCC', 'ggggg'], t: N, b: p.n }), { grow: 0.2, key: 'robe' })); shoe(c, c.D, p.n);
      const hat = (f, x, y) => { const q = S(x + 3, y + 7); return speck(q, x, y, 0.04); }; c.add(1, 15, 1, 14, 0, 7.4, 0, (f, x, y, w, h) => f === 't' && x > 0 && y > 0 && x < w - 1 && y < h - 1 ? hat(f, x, y) : c.C); c.add(1, 10, 2, 9, 0, 8.4, 0, art(p, { base: c.C, f: ['....gg....', '....gg....'], t: N }), { grow: 0.4 }); c.add(1, 8, 2, 8, 0.4, 10.4, 0.2, hat); c.add(1, 5, 1.6, 5, 1.4, 12.2, 0.6, hat); c.add(1, 3, 1.6, 3, 4, 12.4, 0.8, hat); c.add(1, 2, 2, 2, 6, 11, 0.8, '#fff3b0', { glow: 1.3 });
      c.add(0, 1, 1, 1, 0, 9.2, -3.2, '#fff3b0', { glow: 1.3 });
    },
    // 13 Phoenix Wings: flames in the team's own colour, a crest, and wings folded behind
    (c) => {
      const a = c.D, b = c.C, d = up(c.C, 0.4), e = '#fff4cf', R = [e, d, b, a], fire = (hi) => (x, y, f, w, h) => { const q = (y + (hash(x, 3, 9) * 2.4 | 0) - hi) / 2.4; return R[clamp(floor(q), 0, 3)]; }, p = { a, b, d, e, g: GOLD, G: GOLDL, k: down(c.D, 0.35) };
      c.body(p, { base: b, f: ['aabGGbaa', 'aabeebaa', 'abdeedba', 'bdeeeedb', 'abdeedba', 'aabeebaa', 'gggGGggg', 'kakkkkak', 'aabkkbaa'], s: ['aaaaa', 'aabaa', 'abbba', 'bbdbb', 'abbba', 'aabaa', 'ggggg', 'kakak', 'aabaa'], t: a });
      c.arms(p, { base: fire(5), f: ['aaa', 'aba', 'bbb', 'bdb', 'ddd', 'ded', 'ggg'], k: ['aaa', 'aba', 'bbb', 'bdb', 'ddd', 'ded', 'ggg'], s: ['aaaa', 'aaba', 'abbb', 'bbdb', 'dbdd', 'dded', 'gggg'] }); c.legs(p, { base: a, f: ['kkkk', 'aaaa', 'aaba', 'abab', 'bbbb', 'bdbd', 'dede'], k: ['kkkk', 'aaaa', 'aaba', 'abab', 'bbbb', 'bdbd', 'dede'], s: ['kkkk', 'aaaa', 'abaa', 'baba', 'bbbb', 'dbdb', 'eded'] }); shoe(c, GOLD, '#8a5a1c');
      const feather = (n) => (f, x, y, w, h) => { const q = h - 1 - y; return q < 1 ? e : q < 3 ? (x % 2 ? e : d) : q < h * 0.55 ? (x % 3 ? d : b) : speck(x % 3 ? b : a, x, y, 0.05); };
      c.both((s) => { c.add(0, 2, 12, 1, s * 4.4, -3, 3.4, feather(0), { key: 'w1' }); c.add(0, 2, 12, 1, s * 5.8, -1.2, 4.2, feather(1), { key: 'w2' }); c.add(0, 2, 10, 1, s * 7.2, 1.6, 5, feather(2), { key: 'w3' }); c.add(0, 7, 2, 1.6, s * 4.2, 10, 4.2, art(p, { base: a, f: ['bbbbbbb'], k: ['bdbbbdb'] }), { key: 'w4' }); });
      c.add(0, 7, 7, 0.6, 0, 1.2, 3, (f, x, y) => f === 'k' ? patch(c.t, x, y) || a : a); c.add(0, 2, 6, 0.8, 0, -5, 3, feather(0)); 
      c.add(1, 10, 2, 9, 0, 8, 0, art(p, { base: b, f: ['aaaGGaaa', 'aabbbbbbaa'], k: ['aaaaaaaaaa', 'aabbbbbbaa'], t: a }), { grow: 0.6 }); c.add(1, 10, 1, 9, 0, 7.4, 0, flat(GOLD), { grow: 0.7 }); [[0, 4.4, -3.4], [0, 4, -1], [0, 3.4, 1.4]].forEach(([x, h, z], i) => c.add(1, 1, h, 2, x, 10, z, (f, X, y) => y < 1 ? e : y < 2 ? d : b)); c.both((s) => { c.add(1, 1, 3, 2, s * 2.4, 10, -2, (f, x, y) => y < 1 ? e : d); c.add(1, 1, 3.4, 4, s * 5.8, 6.6, 1.4, (f, x, y) => y < 1 ? e : y < 2 ? d : b); });
    },
    // 14 Aurora Guardian: the northern lights on a night-blue cloak, in the team's colour, with antlers of light
    (c) => {
      const N = '#1c2447', l1 = up(c.C, 0.15), l2 = up(c.C, 0.45), l3 = '#ffffff', bands = (sc) => (x, y, f, w, h) => { const q = y - (h * 0.42 + sin((x + (f === 'k' ? 0 : 5)) * 0.9) * 1.5) | 0; return q === 0 ? l3 : q === 1 || q === -1 ? l2 : q === 2 || q === -2 ? l1 : q === 3 || q === 4 ? mix(N, c.C, 0.45) : hash(x, y, 8) > 0.93 ? '#dfe8ff' : N; }, p = { N, n: '#121833', l: l1, L: l2, w: l3, C: c.C, D: c.D, s: '#cfd8ec' };
      c.body(p, { base: N, f: ['ss....ss', '.ss..ss.', '..sLLs..', '..LwwL..', '..LwwL..', '...LL...', 'l......l', 'CCLLLLCC', '.lCllCl.'], s: ['sssss', '.....', '.l...', '..l..', '.L.l.', '..l..', '.....', 'CCCCC', '.l.l.'], t: N, icon: null });
      c.arms(p, { base: c.C, f: ['sss', 'lll', '...', 'LlL', '...', '...', 'sss'], k: ['sss', 'lll', '...', 'lLl', '...', '...', 'sss'], s: ['ssss', 'llll', '....', 'LlLl', '....', '....', 'ssss'] }); c.legs(p, { base: N, f: ['....', '....', '....', '....', 'l..l', 'LllL', 'wLLw'], k: ['....', '....', '....', '....', 'l..l', 'LllL', 'wLLw'], s: ['....', '....', '....', '....', '.l..', 'lLll', 'LwLL'] }); shoe(c, '#2a3564', l2);
      const cloak = (f, x, y, w, h) => { if (f !== 'k') return N; const q = patch(c.t, x - 2, y - 1); return q || bands(1)(x, y - 4, 'k', w, h); }; c.add(0, 11, 15, 1, 0, -6.6, 3.6, cloak, { glow: 1.15 }); c.add(0, 11, 2, 6.6, 0, 7.6, 0, (f, x, y) => speck(y ? '#e3ebf8' : '#ffffff', x, y, 0.07), { grow: 0.35 }); c.add(0, 2, 2, 1, 0, 7.4, -4, l2, { glow: 1.25 });
      c.add(1, 10, 3, 9, 0, 7.4, 0, art(p, { base: N, f: ['..........', 'LLlLLLLlLL', '.l.l..l.l.'], k: ['..........', 'LLlLLLLlLL', '.l.l..l.l.'], s: ['.........', 'LlLLLlLLL', '..l...l..'], t: '#2a3564' }), { grow: 0.7, glow: 1.1 }); c.add(1, 7, 1.4, 6, 0, 10.8, 0.4, flat('#2a3564')); c.add(1, 2, 2, 1, 0, 8.6, -5.4, l3, { glow: 1.3 });
      c.both((s) => { const t = (x, y, w, h) => c.add(1, w, h, 1, s * x, y, -0.6, l2, { glow: 1.3 }); t(3, 10.6, 1, 2.6); t(4.6, 12, 3, 1); t(6, 12, 1, 2.4); t(3, 13, 1, 1.4); t(4.6, 10.8, 1, 1.2); });
    },
    // 15 Skyforged Champion: a winged helm, a plume and a long tabard with the team's icon large on the front
    (c) => {
      const W = '#fbf7ec', WD = '#ddd3bd', p = { w: W, W: WD, g: GOLD, G: GOLDL, q: GOLDD, C: c.C, D: c.D };
      const tab = (f, x, y, w, h) => { if (f !== 'f') return f === 'k' ? c.C : GOLD; if (x === 0 || x === w - 1 || y === h - 1) return GOLD; const r = patch(c.t, x - 1, y - 2); return r === CREAM ? W : r || (y > h - 5 ? speck(c.C, x, y, 0.05) : W); };
      c.body(p, { base: W, f: ['gGWWWWGg', 'gg.WW.gg', '........', '........', '........', '........', '........', 'gGgGGgGg', '........'], s: ['gGgGg', '.....', '.W...', '...W.', '.W...', '...W.', '.....', 'gGgGg', '.....'], t: GOLD, icon: null });
      c.add(0, 7, 13, 0.7, 0, -5, -3, tab); c.add(0, 9, 1, 6, 0, 1, 0, (f, x, y) => x % 3 === 1 ? GOLDL : GOLD, { grow: 0.2 });
      c.arms(p, { base: c.C, f: ['gGg', '...', '...', 'www', '...', '...', 'gGg'], k: ['gGg', '...', '...', 'www', '...', '...', 'gGg'], s: ['gGgg', '....', '....', 'wwww', '....', '....', 'gGgg'] }); c.legs(p, { base: W, f: ['....', '....', 'WWWW', '....', 'gGGg', 'gGGg', 'gGGg'], k: ['....', '....', 'WWWW', '....', 'gGGg', 'gggg', 'gggg'], s: ['....', '....', 'WWWW', '....', 'gGgg', 'gggg', 'gggg'] }); shoe(c, GOLD, GOLDD, c.C); c.both((s, i) => { c.add(4 + i, 0.8, 3, 3, s * 2.6, -7, 1.6, (f, x, y) => y ? W : '#ffffff'); });
      const cape = (f, x, y, w, h) => { if (f !== 'k') return c.D; if (x === 0 || x === w - 1 || y === h - 1) return x % 2 || y % 2 ? GOLD : GOLDL; return patch(c.t, x - 2, y - 2) || speck(y % 4 === 0 && y > 9 ? c.D : c.C, x, y, 0.05); }; c.add(0, 11, 15, 1, 0, -6.6, 3.6, cape); c.both((s) => c.add(0, 2, 2, 1, s * 3.6, 7.2, -3.2, GOLDL));
      const helm = (f, x, y, w, h) => f === 't' ? speck(GOLDL, x, y, 0.05) : y === h - 1 ? GOLDD : x === (f === 'f' || f === 'k' ? 4 : 2) ? GOLDL : speck(GOLD, x, y, 0.06); c.add(1, 10, 3.6, 9, 0, 7.6, 0, helm, { grow: 0.75 }); c.add(1, 2, 4, 1, 0, 5.4, -5.2, (f, x, y) => y > 2 ? GOLDD : GOLDL); c.both((s) => { c.add(1, 1, 7, 4, s * 5.3, 1, -1.6, (f, x, y, w, h) => y === h - 1 || x === 0 ? GOLDD : GOLD, { grow: 0.35 }); c.add(1, 1, 5, 5, s * 6.6, 7.4, 1, (f, x, y) => y < 2 ? '#ffffff' : (x + y) % 2 ? W : WD); c.add(1, 1, 4, 4, s * 7.4, 9.4, 2, (f, x, y) => y < 1 ? '#ffffff' : W); }); c.add(1, 10, 8, 1, 0, 0.4, 4.7, (f, x, y) => y > 6 ? GOLDD : speck(GOLD, x, y, 0.06), { grow: 0.6 });
      c.add(1, 2, 2.4, 9, 0, 11.4, 0.6, (f, x, y) => y === 0 ? up(c.C, 0.4) : c.C); c.add(1, 2, 6, 2, 0, 7, 6, (f, x, y) => y > 4 ? c.D : c.C);
    }
  ];
  const outfit = (no, t, L) => once('out' + [no, t, L.skin].join(), () => { const c = maker(no, t, L); OUT[no](c); const g = join(c.G, c.bones); g.boundingSphere = new T3.Sphere(new T3.Vector3(0, 0.95, 0), 1.7); return g; });
  // your own sleeve in first person: the outfit's arm, long enough to run out of the picture (like SL.fist, whose hand is at the origin too)
  const sleeve = (no, t, L) => once('fist' + [no, t, L.skin].join(), () => {
    const c = maker(no, t, L), arm = []; c.add = (bone, w, h, d, x, y, z, paint, o) => { if (bone === 3) arm.push([w, h, d, x - 0.6, y, z, paint, o || {}]); }; OUT[no](c);
    const G = arm.map(([w, h, d, x, y, z, paint, o], i) => box(w + 1, i ? h : 14, d, x, i ? y + 6 : -2, z, typeof paint === 'string' ? paint : (f, X, Y, W, H) => i ? paint(f, X, Y, W, H) : paint(f, min(X, f === 'l' || f === 'r' ? 3 : 2), f === 't' || f === 'b' ? Y : Y < 6 ? Y % 5 + 1 : Y - 5, W, f === 't' || f === 'b' ? H : 9), { grow: o.grow, glow: o.glow, key: 'fp' + [no, t, L.skin, i].join('_') }));
    return MK.at(join(G), 0, 0, 0, PI / 2 + 0.55, 0, -0.42, 0.62);
  });
  LK.dress = (e, lk) => {
    if (!KIT) return; const k = KIT.parse(lk), u = e.av.userData; e.look = k; u.sword = k.sword;
    if (k.outfit) u.wear(outfit(k.outfit, e.team, u.look), LP().mat, LP().hurt); else u.wear();
  };
  LK.fist = (e) => e.look && e.look.outfit ? [sleeve(e.look.outfit, e.team, e.av.userData.look), LP().mat] : null;

  // ---------------------------------------------------------------- blades
  // The plain blade's picture (gear.js) with another blade in it. Rows 1 to 9 from the tip down, each starting on the cutting edge; a number
  // in front moves a row that many pixels to the right. e, g, G, p are always the real blade's own metal; the rest is the look's.
  const TIER = [{ e: '#e6c48e', g: '#b98a50', G: '#8a5f34', p: '#d9b077', o: '#4a2f1c' }, { e: '#b9bcc6', g: '#8d9099', G: '#5f626d', p: '#b4b6bd', o: '#26272f' }, { e: '#ffffff', g: '#e3e8f1', G: '#98a2b6', p: '#ffffff', o: '#2c3242' }, { e: '#d8fff7', g: '#5fe0d0', G: '#2ba39f', p: '#d8fff7', o: '#0f3a43' }];
  const HILT = [[2, 7, 'gg'], [2, 8, 'Ggg'], [3, 9, 'Ggg'], [4, 10, 'Ggg'], [5, 11, 'Ggg'], [6, 12, 'Ggg'], [7, 13, 'Gg'], [4, 11, 'w'], [3, 12, 'wW'], [2, 13, 'wW'], [1, 14, 'gp']];
  const SWORD = [null,
    { r: ['1e', 'ea', 'eab', 'eabc', 'ebac', 'eabc', 'ekab', 'eabc', '2ac'], x: [[10, 9, 'L'], [11, 8, 'Ll'], [10, 10, 'l']], p: { a: '#cb9b5d', b: '#ab7a42', c: '#80562f', k: '#6b4526', L: '#8cc152', l: '#5f8f35', w: '#6f4a2a', W: '#523418' } },
    { r: ['', '1eab', '1eaac', 'eabac', 'eaabc', '1ebac', 'eaabm', 'ebabmM', '2ab'], x: [[11, 1, 'a']], p: { a: '#a2a29c', b: '#86867f', c: '#63635f', m: '#7ea04a', M: '#5c7a34', w: '#6b5a48', W: '#4b3f32' }, th: 1.9 },
    { r: ['1e', '1e', '1eb', '1eb', '1eb', '1eb', '1eb', '1eb', '2b'], x: [[14, 0, 'e'], [0, 14, 'pg'], [0, 15, 'ge'], [1, 13, 'e'], [2, 15, 'G']], p: { b: '#8f98a8', w: '#c9cfda', W: '#7f8797' }, hilt: [[4, 8, 'g'], [4, 9, 'Gg'], [5, 10, 'Gg'], [6, 11, 'G'], [4, 11, 'w'], [3, 12, 'wW'], [2, 13, 'wW'], [1, 14, 'pp']] },
    { r: ['1e', 'ea', 'eab', 'nnnn', 'eabc', 'eabc', 'nnnn', 'eabc', '2bc'], x: [[13, 6, 'L'], [13, 5, 'LL'], [12, 7, 'l'], [7, 3, 'L'], [7, 4, 'Ll']], p: { a: '#b7d672', b: '#8fb84e', c: '#648a34', n: '#e8efb4', L: '#6fae3c', l: '#4f8429', w: '#d9c78a', W: '#a8955a' } },
    { r: ['-1eaa', '-1eaab', '-1eabb', '-1eabv', 'eabb', 'eabc', '1eabc', '1eabc', '3bc'], x: [[10, 0, 'ea'], [9, 12, 'g'], [9, 11, 'g'], [5, 14, 'gg'], [4, 15, 'g'], [3, 15, 'G'], [7, 14, 'g']], p: { a: '#f0a466', b: '#cf7a3e', c: '#94502a', v: '#6fbfa2', w: '#3f5f56', W: '#2b443d' } },
    { r: ['1e', 'eh', 'eha', 'ehab', 'eabc', 'ehab', 'eahb', 'eabc', '2bc'], x: [[13, 3, 'h'], [12, 6, 'h']], p: { h: '#d2ffd9', a: '#55d882', b: '#1fa65a', c: '#0f7340', w: '#e9c25a', W: '#a87a26' }, glow: 'h' },
    { r: ['errw', 'ewrr', 'ewwr', 'errw', 'erwwr', 'ewwrr', 'ewrrw', 'errww', '2wr'], x: [[10, 0, 'ewwr'], [9, 1, 'rr'], [8, 2, 'erw'], [8, 3, 'ww'], [9, 4, '.']], p: { w: '#fffaf2', r: '#e8364a', W: '#c9203a' }, th: 1.7 },
    { r: ['1h', 'eh', 'ehi', 'ehij', '-1hehij', 'ehhi', 'eihij', 'ehij', '2ij'], x: [[13, 4, 'h'], [14, 3, 'h'], [6, 4, 'h'], [5, 3, 'h'], [12, 8, 'hi'], [13, 7, 'h']], p: { h: '#ffffff', i: '#a9e4fb', j: '#5cb4e4', w: '#7fa8c8', W: '#53799a' }, glow: 'hi' },
    { r: ['1f', 'ef', 'ebf', 'ebfk', 'efkb', 'ekbf', 'ebfk', 'efkb', '2kb'], x: [[12, 0, 'y'], [11, 1, 'fy'], [10, 2, 'f'], [8, 3, 'y'], [8, 4, 'f'], [5, 5, 'y'], [5, 6, 'ff'], [13, 5, 'f']], p: { b: '#3a2c36', k: '#251a24', f: '#ff7a2e', y: '#ffd968', w: '#5a3a34', W: '#3a2420' }, glow: 'fy' },
    { r: ['1y', '-1yyy', 'eyy', '1eyyy', '2yy', '-1eyyy', '1eyy', '2yyy', '2yy'], x: [[8, 8, 'cc'], [9, 9, 'ccC'], [8, 10, 'cCC'], [2, 6, 'cc'], [1, 7, 'c'], [4, 6, 'cc'], [4, 5, 'c'], [3, 7, 'cc'], [8, 11, 'CC'], [9, 12, 'C']], p: { y: '#fff3a0', c: '#e6edf8', C: '#9fadc8', w: '#4a5570', W: '#323b52' }, glow: 'y' },
    { r: ['1e', 'en', 'eun', 'esun', 'eunv', 'enus', 'eunv', 'esnu', '2un'], x: [[8, 9, 'q'], [9, 8, 'qq'], [10, 7, 'q'], [4, 5, 'qq'], [3, 6, 'q'], [13, 6, 's'], [7, 2, 's']], p: { n: '#352a78', u: '#5a43b8', v: '#1f1a4c', s: '#fff6c8', q: '#f59ad8', w: '#8f7bf0', W: '#5b48b8' }, glow: 'sq' },
    { r: ['1e', 'er', 'erR', 'eqqq', 'eyYy', 'ennn', 'ebBb', 'evVv', '2vV'], x: [[12, 7, 'h'], [13, 3, 'h'], [14, 5, 'h'], [6, 3, 'h'], [10, 1, 'h']], p: { h: '#ffffff', r: '#ff6a68', R: '#e8403f', q: '#ffa544', y: '#ffe25a', Y: '#ffd02e', n: '#62dc78', b: '#5ab6ff', B: '#2f8fee', v: '#b680ff', V: '#8a4cf0', w: '#ffffff', W: '#cfd6ea' }, glow: 'hrRqyYnbBvV' }
  ];
  function picture(no) {
    return once('pic' + no, () => {
      const S = SWORD[no], g = Array.from({ length: 16 }, () => Array(16).fill('.')), put = (x, y, s) => { for (let i = 0; i < s.length; i++) if (y >= 0 && y < 16 && x + i >= 0 && x + i < 16 && s[i] !== '.') g[y][x + i] = s[i]; };
      S.r.forEach((q, i) => { const m = /^(-?\d*)(.*)$/.exec(q); put(13 - i + (+m[1] || 0), i + 1, m[2]); }); for (const [x, y, s] of S.hilt || HILT) put(x, y, s); for (const [x, y, s] of S.x || []) put(x, y, s);
      const full = (x, y) => y >= 0 && y < 16 && x >= 0 && x < 16 && g[y][x] !== '.' && g[y][x] !== 'o'; for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) if (g[y][x] === '.' && (full(x - 1, y) || full(x + 1, y) || full(x, y - 1) || full(x, y + 1))) g[y][x] = 'o';
      return g.map((r) => r.join(''));
    });
  }
  const swordGeo = (no, tier, lit) => once(['sw', no, tier, lit ? 1 : 0].join(), () => {
    const S = SWORD[no], gl = S.glow || '', P = Object.assign({ w: '#6f4a2a', W: '#523418' }, S.p, TIER[tier]), s = 0.04, rows = picture(no).map((r) => r.replace(/[^.]/g, (q) => gl.includes(q) === lit ? q : '.')); const g = PK.slab(rows, P, s, s * (S.th || 1.25) * (lit ? 1.02 : 1));
    MK.at(g, -3 * s, -3 * s, 0); MK.at(g, 0, 0, 0, 0, 0, PI / 4); MK.at(g, 0, 0, 0, 0, -PI / 2, 0); g.computeBoundingSphere(); return g;
  });
  LK.sword = (g, no, tier) => { g.add(new T3.Mesh(swordGeo(no, tier, false), PK.mat)); if (SWORD[no].glow) g.add(new T3.Mesh(swordGeo(no, tier, true), PK.glow)); };

  // ---------------------------------------------------------------- beds
  // As isles.js lays them: along x, foot at -16 and head at 16, 16 wide, at most 17 high, 16 pixels to a block.
  const wood = (c, upr) => (f, x, y) => { const a = upr ? x : y, b = upr ? y : x; return a % 4 === 3 ? mix(c, '#3a2418', 0.32) : speck(c, a, (b >> 2) + a * 3, 0.09); };
  function bedKit(t) {
    const G = [], T = TEAMS[t], c = { t, T, C: T.col, D: T.dark, G, b: (...a) => { G.push(box(...a)); return c; }, pat: (f, x, y) => SL.pat(t, x, f === 't' ? y : y + 1), two: (fn) => { fn(-1); fn(1); },
      // a board at the head or foot with the team's icon in the middle: rim and field are colours or paints
      board: (rim, field, py) => (f, x, y, w, h) => { const P = (q) => typeof q === 'function' ? q(f, x, y, w, h) : speck(q, x, y, 0.08); if (f !== 'l' && f !== 'r') return P(rim); if (x < 2 || x > w - 3 || y < 2 || y > h - 3) return P(rim); return (h > 10 && patch(t, x - floor((w - 7) / 2), y - (py == null ? 3 : py))) || P(field); } }; return c;
  }
  const white = (f, x, y) => speck('#fbf6f0', x, y, 0.035);
  const BED = [null,
    // 1 Camp Cot: canvas on crossed legs, a quilted sleeping bag, a lantern
    (c) => {
      const L = wood('#a87c4a', true); for (const x of [-11, 11]) c.two((s) => { c.b(2, 7, 2, x - 2 * s, 0, s * 5, L).b(2, 7, 2, x + 2 * s, 0, s * 4, L); }); c.two((s) => c.b(32, 2, 2, 0, 6, s * 7, wood('#b98d58'))); c.b(30, 1.4, 13, 0, 6.4, 0, (f, x, y) => speck('#8d9a6a', x, y, 0.07));
      c.b(27, 4, 12, -1.5, 7.8, 0, (f, x, y, w, h) => { if (f === 't') { const q = patch(c.t, y - 3, 21 - x - 9); if (q) return q; } return (f === 't' ? x % 6 === 0 : f === 'l' || f === 'r' ? false : x % 6 === 0) ? c.D : speck(c.C, x, y, 0.05); }).b(7, 1, 12, 9, 11.4, 0, (f, x, y) => speck(CREAM, x, y, 0.06), { grow: 0.15 }).b(6, 3, 9, 12, 10.4, 0, white).b(3, 3, 12, -14, 7.6, 0, (f, x, y) => c.pat(f, x, y));
      c.b(3, 1, 3, -14, 10.6, 0, '#4a3428').b(2, 3, 2, -14, 11.6, 0, '#ffe08a', { glow: 1.45 }).b(3, 1, 3, -14, 14.6, 0, '#4a3428').b(1, 1, 1, -14, 15.6, 0, '#4a3428');
    },
    // 2 Hay Bale: two bales, rope, and a blanket thrown over
    (c) => {
      const H = ['#e0b950', '#cfa53f', '#efcf72', '#b98d30'], hay = (f, x, y) => H[(hash(x >> 1, y, 5) * 4) | 0]; c.b(15, 8, 15, -8, 0, 0, hay).b(15, 8, 15, 8, 0, 0, hay).b(4, 7, 15, 13.6, 8, 0, hay).b(3, 2, 14, 13.6, 15, 0, hay);
      for (const x of [-12, -4, 4, 12]) c.b(1, 8, 15, x, 0, 0, '#8a5a30', { grow: 0.3 }); c.b(17, 3, 15.4, -5, 6, 0, (f, x, y) => c.pat(f, x, y), { grow: 0.5 }).b(4, 3, 15.4, 5.6, 6, 0, (f, x, y) => speck(CREAM, x, y, 0.05), { grow: 0.6 }).b(5, 3, 11, 9, 8.6, 0, (f, x, y) => x % 4 === 0 ? '#d9c08c' : speck('#efdcb0', x, y, 0.07));
      c.b(1, 7, 7, 11.4, 8.4, 0, (f, x, y) => patch(c.t, x, y) || H[1]); let r = rng(77); for (let i = 0; i < 12; i++) c.b(1, 1 + r() * 2.4, 1, -14 + r() * 28, 8, (r() < 0.5 ? -1 : 1) * (7 + r() * 0.6), H[i % 3]);
    },
    // 3 Pillow Pile: nothing but pillows
    (c) => {
      const pil = (col, w, h, d, x, y, z, icon) => { const e = down(col, 0.12), q = up(col, 0.25); c.b(w, h, d, x, y, z, (f, a, b, W, H) => { if (icon && f === 't') { const r = patch(c.t, b - floor((H - 7) / 2), W - 1 - a - floor((W - 7) / 2)); if (r) return r; } return a === 0 || b === 0 || a === W - 1 || b === H - 1 ? e : (a === 1 && b === 1) ? q : speck(col, a, b, 0.05); }); };
      const w = '#fbf4ea', l = up(c.C, 0.3); pil(c.C, 15, 4, 15, -8.3, 0, 0); pil(w, 15, 4, 15, 8.3, 0, 0); pil(w, 11, 3, 14, -10, 4, 0); pil(c.C, 10, 3, 14, 1, 4, 0); pil(l, 9, 3, 14, 11, 4, 0); pil(c.C, 15, 3, 13, -6, 7, 0, true); pil(w, 9, 3, 12, 7, 7, 0); pil(c.D, 4, 7, 14, 13.4, 7, 0); pil(l, 6, 3, 11, 9.4, 10, 0); pil(w, 3, 6, 9, 12.6, 11, 0); pil(c.C, 4, 4, 6, -14, 7, 4); pil(l, 4, 3, 6, -14, 7, -4);
    },
    // 4 Plain Wool: big stitches on three blocks of wool, and a ball of yarn
    (c) => {
      const wl = (col) => (f, x, y) => { const q = (x + (y >> 1) * 2) % 4; return y % 2 === 0 ? (q < 2 ? up(col, 0.14) : col) : (q < 2 ? down(col, 0.07) : col); }, W = '#f2ebe0'; c.b(30, 6, 16, -1, 0, 0, wl(W)).b(20, 4, 16, -6, 6, 0, wl(c.C)).b(3, 4, 16, 5.4, 6, 0, wl(c.D)).b(9, 3, 16, 11.4, 6, 0, wl(W)).b(6, 3, 11, 11, 9, 0, wl('#ffffff')).b(2, 15, 16, 15, 0, 0, (f, x, y) => (f === 'l' || f === 'r') && patch(c.t, x - 4, y - 1) || wl(c.C)(f, x, y));
      for (let i = 0; i < 5; i++) c.b(3, 1, 1, -13.6 + i * 4, 9.4, -8.1, c.D).b(3, 1, 1, -13.6 + i * 4, 9.4, 8.1, c.D); const y = (f, x, v) => (x + v) % 3 === 0 ? down(c.C, 0.2) : (x + v) % 3 === 1 ? up(c.C, 0.2) : c.C; c.b(5, 5, 5, -12, 10, 3, y).b(4, 6, 4, -12, 9.5, 3, y).b(1, 9, 1, -11, 9, 5, '#d9b077').b(1, 8, 1, -13, 9.5, 5.4, '#d9b077').b(1, 1, 5, -9, 10, 0, c.C);
    },
    // 5 Cloud Mattress: puffs of cloud holding up a sky-coloured quilt
    (c) => {
      const cl = (f, x, y) => speck(f === 't' ? '#ffffff' : '#edf4fd', x, y, 0.05), r = rng(31); for (const [x, z, w, d, y, h] of [[-11, -4, 10, 9, 0, 6], [-11, 4, 9, 8, 0.6, 6], [0, -4.4, 12, 7, 0.4, 6], [1, 4.2, 12, 7.4, 0, 6], [11, -4, 9, 8, 0.4, 7], [11, 4, 10, 8, 0, 7]]) c.b(w, h, d, x, y, z, cl);
      c.b(18, 4, 14, -5.6, 5, 0, (f, x, y, w, h) => f === 't' && x % 6 === 3 && y % 6 === 3 ? '#ffffff' : (x + y) % 6 === 0 ? up(c.C, 0.3) : speck(c.C, x, y, 0.05)).b(4, 4.4, 14.4, 5, 5, 0, (f, x, y) => speck('#ffffff', x, y, 0.04)); c.b(6, 4, 12, 10.6, 7, 0, cl).b(5, 2, 9, 10.6, 11, 0, cl); c.b(3, 12, 14, 14.4, 3, 0, cl).b(3, 3, 9, 14.4, 14, 0, cl).b(1, 7, 7, 12.6, 9, 0, (f, x, y) => patch(c.t, x, y) || '#ffffff');
      for (let i = 0; i < 5; i++) c.b(1, 1.6, 1, -13 + i * 6.4 + r() * 2, 0.2, (i % 2 ? 1 : -1) * 7.6, up(c.C, 0.35)); c.b(4, 3, 4, -14, 6, -5, cl).b(4, 3, 4, -14, 6, 5, cl);
    },
    // 6 Picnic Blanket: checks, a basket for a headboard and lunch
    (c) => {
      const ck = (x, y) => { const a = (x >> 1) % 2, b = (y >> 1) % 2; return a && b ? c.C : a || b ? mix(CREAM, c.C, 0.5) : CREAM; }, wk = (f, x, y) => (x + y * 2) % 4 < 2 ? speck('#c08d4e', x, y, 0.06) : speck('#96683a', x, y, 0.06), gr = (f, x, y) => speck((x * 3 + y) % 5 ? '#6ba33f' : '#84bd4c', x, y, 0.06);
      c.b(32, 5, 16, 0, 0, 0, gr).b(27, 1.4, 15.4, -2, 5, 0, (f, x, y) => ck(x, y), { grow: 0.3 }); for (let i = 0; i < 9; i++) c.b(1, 2, 1, -14 + i * 3, 3, (i % 2 ? 1 : -1) * 8, CREAM);
      c.b(5, 9, 14, 13, 5, 0, wk).b(6, 2, 15, 13, 12.4, 0, (f, x, y) => c.pat(f, x, y)).b(1, 7, 7, 10.2, 5.4, 0, (f, x, y) => patch(c.t, x, y) || '#96683a').b(1, 3, 1, 13, 13.6, -6, '#96683a').b(1, 3, 1, 13, 13.6, 6, '#96683a').b(1, 1, 13, 13, 16, 0, '#b98d58');
      c.b(6, 0.6, 6, -9, 6.4, -2.6, '#ffffff').b(4, 1.4, 4, -9, 7, -2.6, (f, x, y) => y === 1 && f !== 't' ? '#f3d49c' : '#d28f42').b(2, 1, 4, -9, 8.4, -2.6, '#7fbf4a').b(3, 3, 3, -4, 6.4, 3.4, '#f0483c').b(1, 1, 1, -4, 9.4, 3.4, '#5f8f35').b(9, 2, 2, 2.4, 6.4, -3, (f, x, y) => x % 3 === 1 && f === 't' ? '#f7dca2' : '#d9a052').b(2, 4, 2, 3, 6.4, 4, '#8fd0e8').b(2, 1, 2, 3, 10.4, 4, '#f4f7fb');
    },
    // 7 Pillow Fort: cushions for walls, a blanket for a roof, lights and a flag
    (c) => {
      const cu = (col) => (f, x, y, w, h) => x === 0 || y === 0 || x === w - 1 || y === h - 1 ? down(col, 0.14) : speck(col, x, y, 0.05), w = '#f6ecdc', l = up(c.C, 0.28); c.b(30, 4, 14, 0, 0, 0, cu(w)); c.b(17, 2.4, 13, -6, 4, 0, (f, x, y) => c.pat(f, x, y)); c.b(6, 3, 10, 11, 4, 0, white);
      c.two((s) => { c.b(9, 9, 2, 10.6, 3, s * 7, cu(s < 0 ? c.C : l)); c.b(9, 5, 2, 0.6, 1, s * 7, cu(s < 0 ? w : c.C)); c.b(9, 4, 2, -9.6, 1, s * 7, cu(s < 0 ? l : w)); }); c.b(2, 13, 12, 15, 0, 0, c.board(cu(c.D), c.C, 2)); c.b(2, 6, 14, -15, 0, 0, cu(c.C));
      c.b(13, 1.4, 16, 9.4, 12, 0, (f, x, y) => c.pat(f, x, y), { grow: 0.1 }).b(1, 2.4, 16, 2.8, 10, 0, (f, x, y) => y > 1 && x % 4 < 2 ? c.D : CREAM); for (let i = 0; i < 5; i++) c.b(1, 1, 1, 2, 9.4 - (i % 2) * 0.8, -6 + i * 3, ['#ffe9a0', '#ffd0a0', '#fff6d8'][i % 3], { glow: 1.4 }); c.b(1, 3.6, 1, 14.4, 13.4, 6, '#9a6c40').b(1, 2, 3, 14.4, 15, 4, c.C);
    },
    // 8 Candy Bed: striped posts, a wafer frame, marshmallows, icing with sprinkles
    (c) => {
      const cane = (f, x, y) => (y + x) % 4 < 2 ? c.C : '#fffaf2', wf = (f, x, y) => x % 3 === 0 || y % 3 === 0 ? '#c98f4c' : speck('#e9bd7c', x, y, 0.05), ice = (f, x, y) => { const h = hash(x, y, 12); return f === 't' && h > 0.87 ? [c.D, '#fff2a8', '#8fdca0', '#ffffff'][(h * 1000 | 0) % 4] : speck('#ffd3e0', x, y, 0.03); };
      for (const x of [-14.4, 14.4]) c.two((s) => { c.b(3, x > 0 ? 14 : 9, 3, x, 0, s * 6.4, cane).b(3.6, 2, 3.6, x, x > 0 ? 14 : 9, s * 6.4, (f, a, b) => a === 0 && b === 0 ? '#ffffff' : c.C); }); c.b(28, 4, 13, 0, 2, 0, wf).b(27, 3, 13, 0, 6, 0, white).b(17, 4, 14, -5, 5.6, 0, ice).b(4, 4.4, 14.4, 5, 5.4, 0, (f, x, y) => c.pat(f, x, y));
      for (const z of [-3.6, 3.6]) c.b(6, 4, 6, 10, 9, z, (f, x, y) => speck(f === 't' ? '#ffffff' : '#fdeef2', x, y, 0.03)); c.b(1.4, 11, 11, 14.6, 4, 0, c.board(cane, '#ffd3e0', 2)).b(1.4, 4, 10, -14.6, 3, 0, wf); for (let i = 0; i < 4; i++) c.b(2, 2, 2, -11 + i * 4, 9.4, i % 2 ? 4 : -4, [c.C, '#8fdca0', '#fff2a8', c.D][i]); for (let i = 0; i < 6; i++) c.b(1.6, 1.4 + (i % 2) * 1.4, 0.8, -12 + i * 3, 4.4 - (i % 2) * 1.4, -7.3, '#ffd3e0').b(1.6, 1.4 + (i % 2) * 1.4, 0.8, -12 + i * 3, 4.4 - (i % 2) * 1.4, 7.3, '#ffd3e0');
    },
    // 9 Treehouse Nest: twigs all round, leaves, two eggs and a small bird
    (c) => {
      const tw = ['#8a6239', '#6f4b29', '#a37a49', '#5c3d20'], r = rng(9), wl = wood('#7a5532', true); c.b(28, 3, 13, 0, 0, 0, wl).b(28, 3, 12, 0, 3, 0, (f, x, y) => speck('#d8c08a', x, y, 0.1)); for (let i = 0; i < 34; i++) { const a = i / 34 * TAU, x = cos(a) * 13.4, z = sin(a) * 6.4, al = abs(cos(a)) < 0.75; c.b(al ? 7 : 2, 1.4, al ? 2 : 5, clamp(x, -13, 13), 1 + r() * 6.4, clamp(z, -6.6, 6.6), tw[i % 4]); }
      c.b(16, 2.6, 11.4, -4.4, 6, 0, (f, x, y) => c.pat(f, x, y)).b(5, 3, 9, 9.4, 6, 0, white); const eg = (f, x, y) => hash(x, y, 3) > 0.78 ? '#7fa8a8' : '#cfe8e2'; c.b(3, 4, 3, -12, 6, 2, eg).b(3, 4, 3, -11.6, 6, -2, eg);
      const lf = (f, x, y) => speck((x + y) % 3 ? '#5a9545' : '#75b254', x, y, 0.07); c.b(3, 12, 3, 14.4, 0, -5, wl).b(3, 14, 3, 14.4, 0, 5, wl).b(2, 2, 12, 14.4, 9, 0, wl).b(1, 7, 7, 13, 5.4, 0, (f, x, y) => patch(c.t, x, y) || '#6f4b29').b(4, 4, 5, 14, 12, -5, lf).b(3, 3, 6, 14.4, 14, 4, lf).b(4, 2, 4, 13.6, 11, 5.6, lf).b(2, 2, 2, -14.6, 5, 6, lf).b(2, 2, 2, -14, 5, -6, lf);
      c.b(2, 2, 3, 14, 11, 0, c.C).b(2, 2, 2, 14, 12.6, -1, (f, x, y) => (f === 'l' || f === 'r') && y === 0 && x === 1 ? INK : up(c.C, 0.25)).b(1, 1, 1, 14, 12.8, -2.4, '#ffb347');
    },
    // 10 Crystal Canopy: crystals grown at the corners and over the pillow, lit in the team's colour
    (c) => {
      const g = up(c.C, 0.5), g2 = up(c.C, 0.18), S = '#4a4468', st = (f, x, y) => speck(S, x, y, 0.12), sh = (w, h, x, y, z) => c.b(w, h, w, x, y, z, (f, a, b, W, H) => f === 't' ? '#ffffff' : a === 0 ? up(g, 0.4) : a === W - 1 ? g2 : b > H - 2 ? c.C : g, { glow: 1.15 });
      c.b(31, 4, 15, 0, 0, 0, st).b(28, 3, 14, 0, 4, 0, white).b(17, 3.4, 14.6, -5.4, 4.2, 0, (f, x, y) => c.pat(f, x, y)).b(4, 3.6, 14.8, 5, 4.2, 0, (f, x, y) => speck('#efeaff', x, y, 0.04)).b(6, 3, 11, 10, 7, 0, white);
      c.b(2, 11, 15, 14.8, 0, 0, c.board(st, down(c.C, 0.35), 2)); c.two((s) => { sh(3, 15, 14.4, 0, s * 6.4); sh(2, 9, 11.8, 2, s * 7); sh(2, 6, 9.4, 2, s * 7.2); sh(3, 9, -14.4, 0, s * 6.4); sh(2, 6, -11.6, 0, s * 7.2); }); c.two((s) => { c.b(3, 2, 4, 14.4, 13.4, s * 3.6, (f, x, y) => y ? g2 : g, { glow: 1.15 }); }); c.b(3, 2, 5, 14.4, 14.8, 0, (f, x, y) => y ? g : '#ffffff', { glow: 1.2 }); sh(1, 3, 12.4, 12, 3); sh(1, 3, 12.4, 12, -3); sh(2, 4, 13.4, 10.6, 0);
    },
    // 11 Royal Four Poster: turned posts, a scalloped rail and curtains tied back
    (c) => {
      const W = '#5b2f2a', wd = wood(W, true), gd = (f, x, y) => speck((x + y) % 3 ? GOLD : GOLDL, x, y, 0.06); for (const x of [-14.6, 14.6]) c.two((s) => { c.b(2, 14, 2, x, 0, s * 6.8, wd).b(3, 1, 3, x, 4, s * 6.8, gd).b(3, 1, 3, x, 10, s * 6.8, gd).b(2, 2, 2, x, 15, s * 6.8, GOLDL); c.b(3, 5, 3, x - Math.sign(x) * 0.6, 8.6, s * 6.2, (f, a, b) => b === 4 ? GOLD : speck(a % 2 ? c.C : c.D, a, b, 0.05)); });
      c.b(29, 4, 14, 0, 2, 0, (f, x, y) => y === 0 ? GOLD : wood(W)(f, x, y)).b(28, 3, 13.4, 0, 6, 0, white).b(18, 3.6, 14.4, -5, 5.8, 0, (f, x, y, w, h) => f !== 't' && y === h - 1 ? GOLD : f === 't' && (y === 0 || y === h - 1) ? GOLD : c.pat(f, x, y)).b(3, 4, 14.6, 5.4, 5.8, 0, (f, x, y) => (x * 5 + y * 3) % 7 === 0 ? INK : '#ffffff').b(5, 3, 6, 10.6, 9, -3.2, white).b(5, 3, 6, 10.6, 9, 3.2, white).b(3, 2, 4, 9, 11, 0, c.C);
      c.b(2, 14, 13, 14.8, 0, 0, c.board(gd, c.D, 4)); const rail = (w, d, x, z) => { c.b(w, 1, d, x, 14.4, z, gd); const n = max(w, d) / 4 | 0; for (let i = 0; i < n; i++) c.b(w > d ? 3 : 1, 2 + (i % 2), w > d ? 1 : 3, w > d ? x - w / 2 + 2 + i * 4 : x, 12.4 - (i % 2), w > d ? z : z - d / 2 + 2 + i * 4, i % 2 ? c.D : c.C); }; c.two((s) => rail(29, 1.4, 0, s * 6.8)); rail(1.4, 13, -14.6, 0); c.b(1.4, 1, 13, 14.6, 14.4, 0, gd).b(2, 2, 5, 14.6, 15, 0, GOLDL).b(2, 1, 1, 14.6, 16.6, 0, c.C);
    },
    // 12 Rainbow Dream Bed: an arch of six colours, a cloud, a quilt with stars that glow
    (c) => {
      const cl = (f, x, y) => speck(f === 't' ? '#ffffff' : '#f0ecff', x, y, 0.045); c.b(30, 5, 14, 0, 0, 0, cl).b(9, 4, 16, -9, 0.6, 0, cl).b(9, 4, 16, 7, 0, 0, cl); c.b(18, 3.6, 14.6, -5, 5, 0, (f, x, y) => { const h = hash(x, y, 21); return h > 0.93 ? '#ffffff' : (x + y) % 9 === 0 ? up(c.C, 0.25) : speck(c.C, x, y, 0.05); }).b(3, 4, 14.8, 5.4, 5, 0, cl).b(5, 3, 11, 10, 5.6, 0, cl);
      for (const [x, z] of [[-10, -3], [-5, 3], [-1, -4], [-12, 4]]) { c.b(3, 0.6, 1, x, 8.6, z, '#fff6b8', { glow: 1.35 }); c.b(1, 0.6, 3, x, 8.6, z, '#fff6b8', { glow: 1.35 }); }
      HUES.forEach((q, i) => { const R = 8 - i, h = 9 + (6 - i) * 1.25; c.two((s) => c.b(2, h - 1.2, 1, 14.4, 0, s * (R - 0.5), q, { glow: 1.08 })); c.b(2, 1.2, max(1, R * 2 - 1), 14.4, h - 1.2, 0, q, { glow: 1.08 }); }); c.b(1, 7, 7, 13.2, 2, 0, (f, x, y) => patch(c.t, x, y) || CREAM).b(1, 7, 7, 15.4, 2.6, 0, (f, x, y) => patch(c.t, x, y) || CREAM); c.two((s) => c.b(5, 4, 5, 13, 0, s * 5.8, cl)); c.b(4, 3, 4, -14, 4.4, 5, cl).b(4, 3, 4, -14, 4.4, -5, cl);
    }
  ];
  const bedGeo = (no, t) => once('bed' + no + t, () => { const c = bedKit(t); BED[no](c); return join(c.G); });
  // ---------------------------------------------------------------- the last player who knocked someone out: what goes up
  // One pool of little shapes for the match and one for the Locker. A shape's `at(k, a)` says where it is k (0 to 1) through its life, a seconds in:
  // [x, y, z, size (or [w, h, d]), turn x, y, z, colour]. Nothing here is sent or waited for.
  const five = ['..x..', '..x..', 'xxxxx', '.xxx.', 'x...x'], four = ['..x..', '..x..', 'xxxxx', '..x..', '..x..'], leafy = ['...xx', '.xxxx', 'xxxx.', 'xxx..', 'x....'], plume = ['..x', '.xx', '.xx', 'xx.', 'xx.', 'x..'];
  const shape = (rows) => once('shape' + rows.join(), () => { const s = 0.2, g = PK.slab(rows, { x: '#ffffff' }, s, s); return MK.at(g, -rows[0].length * s / 2, -rows.length * s / 2, 0); });
  function Sparks(scene) {
    const mat = new T3.MeshBasicMaterial({ vertexColors: false }), KIND = { box: [new T3.BoxGeometry(1, 1, 1), 260], star: [shape(five), 40], glint: [shape(four), 110], leaf: [shape(leafy), 44], plume: [shape(plume), 30] }, pool = {}, live = [];
    const mesh = (k) => { if (pool[k]) return pool[k]; const [g, n] = KIND[k], m = new T3.InstancedMesh(g, mat, n); m.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3); m.frustumCulled = false; m.count = 0; scene.add(m); return (pool[k] = m); };
    const M = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(), P = new T3.Vector3(), Z = new T3.Vector3(), C = new T3.Color();
    return {
      live, add(kind, x, y, z, life, delay, at) { mesh(kind); live.push({ kind, x, y, z, life, a: -delay, at }); },
      clear() { live.length = 0; for (const k in pool) pool[k].count = 0; },
      tick(dt) {
        const n = {}; for (const k in pool) n[k] = 0;
        for (let i = live.length - 1; i >= 0; i--) if ((live[i].a += dt) >= live[i].life) live.splice(i, 1);
        for (const p of live) {
          if (p.a < 0) continue; const m = pool[p.kind], j = n[p.kind]; if (j >= KIND[p.kind][1]) continue; const q = p.at(p.a / p.life, p.a); if (!q) continue; const s = q[3];
          if (s.length) Z.set(s[0], s[1], s[2]); else Z.set(s, s, s); if (Z.x <= 0) continue; M.compose(P.set(p.x + q[0], p.y + q[1], p.z + q[2]), Q.setFromEuler(E.set(q[4] || 0, q[5] || 0, q[6] || 0)), Z); m.setMatrixAt(j, M); C.set(q[7]); m.instanceColor.setXYZ(j, C.r, C.g, C.b); n[p.kind] = j + 1;
        }
        for (const k in pool) { const m = pool[k]; m.count = n[k]; if (n[k]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } }
      }
    };
  }
  const ease = (k) => 1 - (1 - k) * (1 - k), pop = (k, a, b) => k < a ? k / a : k > b ? (1 - k) / (1 - b) : 1, pickc = (a, r) => a[(r() * a.length) | 0];
  // o: add(kind, life, delay, at), r: random numbers of its own, few: half as many on Fast graphics
  const KO = [null,
    // 1 Puff of Smoke
    (o, r) => { for (let i = 0; i < 18; i++) { const a = r() * TAU, d = 0.15 + r() * 0.45, h = 0.2 + r() * 1.2, s = 0.26 + r() * 0.26, q = pickc(['#c9c6d2', '#a5a2b2', '#e4e2ea', '#8a8798'], r); o.add('box', 0.9 + r() * 0.6, r() * 0.12, (k) => [cos(a) * d * (1 + k), h + k * 1.3, sin(a) * d * (1 + k), s * pop(k, 0.2, 0.45) * (1 + k * 0.5), 0, a + k, 0, q]); }
      for (let i = 0; i < 14; i++) { const a = i / 14 * TAU, q = i % 2 ? '#d8d5e0' : '#b3b0c0'; o.add('box', 0.6, 0, (k) => [cos(a) * (0.3 + ease(k) * 1.3), 0.12, sin(a) * (0.3 + ease(k) * 1.3), 0.24 * (1 - k), 0, a, 0, q]); } },
    // 2 Soft Poof: a pillow bursts
    (o, r) => { for (let i = 0; i < 26; i++) { const a = r() * TAU, d = 0.5 + r() * 1.1, h = 1.2 + r() * 1.1, w = r() * 6, s = 0.2 + r() * 0.12, q = pickc(['#ffffff', '#fff1dc', '#f3e6f4'], r); o.add('plume', 1.7 + r() * 0.3, 0, (k, t) => { const u = min(1, t * 3.4); return [cos(a) * d * ease(u) + sin(t * 4 + w) * 0.16, 0.8 + h * ease(u) - max(0, t - 0.3) * 0.95, sin(a) * d * ease(u) + cos(t * 3.4 + w) * 0.16, s * pop(k, 0.06, 0.82), sin(t * 4 + w) * 0.7, a + t, cos(t * 3 + w) * 0.8, q]; }); }
      for (let i = 0; i < 10; i++) { const a = r() * TAU, y = r() * 1.2, s = 0.3 + r() * 0.2; o.add('box', 0.45, 0, (k) => [cos(a) * k * 0.9, 0.4 + y, sin(a) * k * 0.9, s * (1 - k), 0, a, 0, '#fff6ea']); } },
    // 3 Sparkle Pop
    (o, r) => { const c = ['#ffffff', '#fff3b0', '#ffd6f0', '#c9f4ff']; for (let i = 0; i < 26; i++) { const a = i * 2.39996, v = 1 - 2 * (i + 0.5) / 26, h = Math.sqrt(1 - v * v), R = 0.9 + r() * 0.5, q = c[i % 4], w = r() * TAU; o.add('glint', 0.75 + r() * 0.6, 0.02 * (i % 5), (k, t) => [cos(a) * h * R * ease(min(1, k * 2)), 0.95 + v * R * ease(min(1, k * 2)), sin(a) * h * R * ease(min(1, k * 2)), 0.44 * abs(sin(k * PI * 2.5 + 0.3)) * (1 - k * 0.5), 0, w + t * 2, t * 1.5, q]); }
      o.add('glint', 0.4, 0, (k) => [0, 0.95, 0, 1.3 * sin(k * PI), 0, k * 2, 0, '#ffffff']); o.add('glint', 0.4, 0, (k) => [0, 0.95, 0, 1.3 * sin(k * PI), 0, k * 2 + PI / 2, 0, '#ffffff']); },
    // 4 Star Burst
    (o, r) => { for (let i = 0; i < 16; i++) { const b = i % 2, a = i / 16 * TAU, q = ['#ffd94a', '#ffffff', '#ffb03c', '#fff3a8'][i % 4], v = b ? 1.9 : 2.7, up = b ? 3.6 : 2.2; o.add('star', 1.15, 0, (k, t) => [cos(a) * v * t, 0.8 + up * t - 3.4 * t * t, sin(a) * v * t, 0.42 * pop(k, 0.12, 0.7), 0, -a + PI / 2, t * (b ? 7 : -7), q]); }
      for (let i = 0; i < 18; i++) { const a = r() * TAU, v = 1 + r() * 2.4, u = 1 + r() * 3, q = i % 2 ? '#ffe9a0' : '#ff9a3c'; o.add('box', 0.6 + r() * 0.3, 0.05, (k, t) => [cos(a) * v * t, 0.8 + u * t - 4 * t * t, sin(a) * v * t, 0.13 * (1 - k), t * 6, a, 0, q]); } },
    // 5 Leaf Swirl
    (o, r) => { for (let i = 0; i < 40; i++) { const f = i / 40, a = f * TAU * 3, q = pickc(['#6fae3c', '#8cc152', '#e6a13a', '#d9702c', '#4c8a34'], r), s = 0.24 + r() * 0.14; o.add('leaf', 1.35, f * 0.45, (k, t) => { const R = 0.35 + k * 1.05, A = a + t * 7.5; return [cos(A) * R, 0.1 + ease(k) * 2.5, sin(A) * R, s * pop(k, 0.1, 0.78), t * 5 + i, -A, t * 3, q]; }); } },
    // 6 Rainbow Ribbon: it arches over from one side to the other, and runs out the way it came
    (o, r) => { const w = r() * PI; for (let b = 0; b < 6; b++) for (let i = 0; i < 18; i++) { const f = (i + 0.5) / 18, R = 1.65 - b * 0.13, a = f * PI, q = HUES[b]; o.add('box', 1.15, f * 0.5 + b * 0.02, (k) => { const s = min(1, k * 9) * min(1, (1 - k) * 7), x = -cos(a) * R; return [x * cos(w), sin(a) * R + 0.02, -x * sin(w), [0.12 * s, 0.31 * s * (R / 1.65), 0.2 * s], 0, w, a - PI, q]; }); }
      for (let i = 0; i < 14; i++) { const f = i / 14 * PI, x = -cos(f) * 1.7, y = sin(f) * 1.7, u = r(); o.add('glint', 0.6, 0.15 + i * 0.035, (k) => [x * cos(w), y + 0.15 + k * 0.4 * u, -x * sin(w), 0.2 * sin(k * PI), 0, w + k * 3, 0, '#ffffff']); } },
    // 7 Balloon Burst
    (o, r) => { for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r(), d = i ? 0.75 : 0, x = cos(a) * d, z = sin(a) * d, q = HUES[(i * 5) % 6], v = 1.2 + r() * 0.5, end = 0.95 + i * 0.13, w = r() * 6, at = (t) => [x * (1 + t * 0.3) + sin(t * 3 + w) * 0.08, 0.7 + v * t, z * (1 + t * 0.3)]; const go = (s, dy) => (k, t) => { const p = at(t), g = min(1, t * 5); return [p[0], p[1] + dy * g, p[2], s.map((e) => e * g), 0, w, 0, dy < -0.3 ? '#e8e2d4' : dy < 0 ? down(q, 0.2) : dy > 0.16 ? up(q, 0.4) : q]; };
      o.add('box', end, 0, go([0.4, 0.46, 0.4], 0)); o.add('box', end, 0, go([0.28, 0.12, 0.28], 0.25)); o.add('box', end, 0, go([0.1, 0.08, 0.1], -0.27)); o.add('box', end, 0, go([0.03, 0.42, 0.03], -0.5)); const p = at(end); for (let j = 0; j < 7; j++) { const b = r() * TAU, u = r() * 2 - 0.4, m = 1.4 + r(); o.add('box', 0.45, end, (k, t) => [p[0] + cos(b) * m * t, p[1] + u * t - 3 * t * t, p[2] + sin(b) * m * t, [0.16 * (1 - k), 0.05, 0.12 * (1 - k)], t * 9, b, t * 7, j % 3 ? q : '#ffffff']); } } },
    // 8 Comet Crash
    (o, r) => { const w = r() * TAU, X = cos(w), Z = sin(w), fall = 0.42, path = (t) => { const q = 1 - t / fall; return [X * q * 5.5, 0.4 + q * 7, Z * q * 5.5]; }; o.add('box', fall, 0, (k, t) => [...path(t), 0.55, t * 9, t * 7, 0, '#ffffff']); for (let i = 0; i < 26; i++) { const l = 0.012 + i * 0.011, j = r() - 0.5, m = r() - 0.5, q = ['#ffffff', '#c9f0ff', '#7fd0ff', '#4a9cf0', '#7f6bff'][min(4, i / 5 | 0)]; o.add('box', fall + l, 0, (k, t) => { if (t < l) return null; const p = path(t - l); return [p[0] + j * 0.02 * i, p[1] + m * 0.02 * i, p[2], 0.46 * (1 - i / 30), t * 8 + i, 0, i, q]; }); }
      for (let i = 0; i < 28; i++) { const a = i / 28 * TAU, q = i % 2 ? '#9fe0ff' : '#ffffff'; o.add('box', 0.55, fall, (k) => [cos(a) * (0.3 + ease(k) * 1.9), 0.1 + sin(k * PI) * 0.12, sin(a) * (0.3 + ease(k) * 1.9), [0.16 * (1 - k), 0.3 * (1 - k), 0.3 * (1 - k)], 0, -a, 0, q]); }
      for (let i = 0; i < 26; i++) { const a = r() * TAU, v = 0.8 + r() * 2.6, u = 2.4 + r() * 3.4, q = pickc(['#ffd968', '#9fe0ff', '#ffffff', '#b99cff'], r); o.add('box', 0.8 + r() * 0.4, fall, (k, t) => [cos(a) * v * t, max(0.06, 0.2 + u * t - 6 * t * t), sin(a) * v * t, 0.17 * (1 - k), t * 7, a, t * 5, q]); } },
    // 9 Skyfall Fireworks
    (o, r) => { for (let n = 0; n < 3; n++) { const a = n / 3 * TAU + r(), x = cos(a) * 0.9, z = sin(a) * 0.9, H = 3 + n * 0.7, up1 = 0.42, dl = n * 0.2, q = [HUES[0], '#ffd94a', HUES[4]][n], q2 = ['#ffd0a0', '#ffffff', '#c9b0ff'][n]; for (let i = 0; i < 6; i++) o.add('box', up1 + i * 0.03, dl, (k, t) => { const f = (t - i * 0.03) / up1; return f < 0 ? null : [x * f, 0.3 + H * ease(f), z * f, 0.15 - i * 0.02, 0, t * 9, 0, i ? '#ffe9a0' : '#ffffff']; });
      for (let i = 0; i < 34; i++) { const b = i * 2.39996, v = 1 - 2 * (i + 0.5) / 34, h = Math.sqrt(1 - v * v), m = 2 + (i % 2) * 0.5; o.add('box', 1 + r() * 0.2, dl + up1, (k, t) => { const e = (1 - Math.exp(-3.4 * t)) / 3.4 * 2.1; return [x + cos(b) * h * m * e, 0.3 + H + v * m * e - 1.25 * t * t, z + sin(b) * h * m * e, 0.15 * (1 - k * k) * (k > 0.6 && (t * 24 | 0) % 2 ? 0.4 : 1), 0, b, t * 4, i % 3 ? q : q2]; }); } } },
    // 10 Glitter Storm
    (o, r) => { const c = ['#ffe07a', '#ffffff', '#ff9ad2', '#8fe4ff', '#ffc24a', '#c9a0ff']; for (let i = 0; i < 104; i++) { const f = i / 104, a0 = i * 2.39996, q = c[i % 6], w = r() * 6, out = 1 + r() * 1.6; o.add(i % 3 ? 'box' : 'glint', 1.75 - f * 0.25, f * 0.2, (k, t) => { const y = ((f + t * 0.75) % 1) * 2.7, R = (0.28 + y * 0.42) * min(1, t * 4), A = a0 + t * (9 - y * 1.6), b = max(0, k - 0.74) / 0.26, e = ease(b) * out, tw = 0.5 + 0.5 * abs(sin(t * 13 + w)); return [cos(A) * (R + e), 0.1 + y + b * 0.5, sin(A) * (R + e), (i % 3 ? 0.1 : 0.2) * tw * (1 - b), w, A, t * 5, q]; }); } }
  ];
  const launch = (S, no, x, y, z, seed, few) => { let i = 0; KO[no]({ add(kind, life, delay, at) { if (few && (i++ & 1) && kind !== 'star') return; S.add(kind, x, y, z, life, delay, at); } }, rng(seed)); };
  let sparks = null, seedN = 7;
  LK.ko = (e) => {
    const k = e.koBy && e.koBy.look; if (!k || !k.kill) return false; sparks = sparks || Sparks(BF.scene);
    launch(sparks, k.kill, e.pos.x, max(e.pos.y, GY - 3), e.pos.z, 1000 + (seedN = seedN * 31 % 9973), !GAME.S.gfx); GAME.sfx('poof', e.pos); return true;
  };

  // ---------------------------------------------------------------- victory dances
  // A dance says, b beats in (two a second), how the figure stands: the joints as in drawEnt() (radians), and x, y, z, turn for all of it.
  const S1 = 1 / 16, beat = (b, n) => floor(b) % n, hopp = (b) => abs(sin(b * PI)), sq = (v) => Math.sign(v) * Math.pow(abs(v), 0.35);
  const DANCE = [null,
    // 1 Block Shuffle: square corners, arms like levers
    (b) => { const n = beat(b, 8), f = min(1, (b % 1) * 5), path = [[0, 0], [0.45, 0], [0.45, -0.4], [0, -0.4], [0, 0], [-0.45, 0], [-0.45, -0.4], [0, -0.4]], p = path[n], q = path[(n + 1) % 8], a = n % 2; return { x: mix1(p[0], q[0], f), z: mix1(p[1], q[1], f), y: 0.05 * (1 - f), turn: [0, 0.4, 0, -0.4][n % 4] * f, arms: [[a ? 1.57 : 0, 0, a ? 0 : -1.2], [a ? 0 : 1.57, 0, a ? 1.2 : 0]], legs: [[a ? 0.5 * (1 - f) : 0, 0], [a ? 0 : 0.5 * (1 - f), 0]], head: [0, a ? 0.5 : -0.5, 0], body: [0, a ? 0.12 : -0.12, 0] }; },
    // 2 Happy Hop
    (b) => { const h = hopp(b), s = sin(b * PI); return { y: h * 0.42, arms: [[2.7 - h * 0.4, 0, -0.35 - h * 0.3], [2.7 - h * 0.4, 0, 0.35 + h * 0.3]], legs: [[h * 0.7, -0.12], [h * 0.35 + s * 0.2, 0.12]], head: [-0.25 * h, s * 0.35, s * 0.12], body: [0, s * 0.25, 0], sq: 1 - (1 - h) * 0.07 }; },
    // 3 Side Step: two one way, two the other, a clap on every other beat
    (b) => { const m = (b % 4) / 4, x = (m < 0.5 ? m * 4 - 1 : 3 - m * 4) * 0.7, w = sin(b * TAU / 2), d = m < 0.5 ? 1 : -1, clap = pow01(1 - abs((b % 2) - 1) * 3); return { x, y: abs(w) * 0.06, turn: d * 0.25, arms: [[1.25, -0.25 - clap * 0.35, -0.5 + clap * 0.5], [1.25, 0.25 + clap * 0.35, 0.5 - clap * 0.5]], legs: [[w * 0.12, -0.1 - max(0, w * d) * 0.45], [-w * 0.12, 0.1 + max(0, -w * d) * 0.45]], head: [0, -d * 0.3, w * 0.12], body: [0, 0, w * 0.1] }; },
    // 4 Builder Boogie: hammer, hammer, saw, saw
    (b) => { const n = beat(b, 8), f = b % 1, s = sin(b * PI); if (n < 4) { const d = f < 0.45 ? f / 0.45 : 1 - (f - 0.45) / 0.55, hit = 2.5 - 1.7 * (1 - d) * (f > 0.2 ? 1 : 0.4); return { y: hopp(b) * 0.06, arms: [[0.7, 0, -0.75], [hit, 0, -0.15]], legs: [[0.25, -0.12], [-0.25 + 0.2 * d, 0.12]], head: [0.3 * (1 - d), 0.25, 0], body: [0.2 * (1 - d), 0.25, s * 0.06], turn: 0.35 }; } const w = sin(b * TAU); return { y: abs(s) * 0.05, turn: -0.4, arms: [[1.1 + w * 0.5, 0, 0.1], [1.2 - w * 0.5, 0, 0]], legs: [[0.35, -0.1], [-0.35, 0.1]], head: [0.15, w * 0.15, 0], body: [0.22, w * 0.28, 0] }; },
    // 5 Cloud Hop: long floating jumps, arms like wings
    (b) => { const m = (b % 3) / 3, h = sin(m * PI), fl = sin(b * PI * 2.2); return { y: h * 1.05, x: sin(floor(b / 3) * 2.1 + m * 0.9) * 0.35, puff: m, arms: [[0.2, 0, -1.45 - fl * 0.35 * h], [0.2, 0, 1.45 + fl * 0.35 * h]], legs: [[0.75 * h, -0.05], [-0.45 * h, 0.05]], head: [-0.3 * h, 0, 0], body: [-0.12 * h, 0, fl * 0.05], sq: 1 - pow01(1 - h * 5) * 0.12, turn: m * 0.8 - 0.4 }; },
    // 6 Sky Spin: round and round, then a finger to the sky
    (b) => { const m = b % 8; if (m < 5.4) { const k = m / 5.4, w = k * k * (3 - 2 * k) * TAU * 4; return { turn: w, y: sin(k * PI) * 0.45, arms: [[0, 0, -1.55 - k * 0.9], [0, 0, 1.55 + k * 0.9]], legs: [[0.15, -0.1], [-0.15 - 0.5 * sin(k * PI), 0.1]], head: [-0.2, 0, 0], body: [0, 0, 0.06] }; } const k = min(1, (m - 5.4) * 3), s = sin(b * PI); return { arms: [[0.5, 0, -0.8], [2.95, 0, 0.35 * k]], legs: [[0.1, -0.22 * k], [-0.1, 0.22 * k]], head: [-0.45 * k, -0.3 * k, 0], body: [-0.05, 0, -0.1 * k + s * 0.03], y: 0 }; },
    // 7 Drum Roll Dance: a drum of your own
    (b) => { const m = b % 8, s = sin(b * PI); if (m < 6) { const v = m < 4 ? 2 : 4, l = sin(b * PI * v); return { prop: 'drum', y: hopp(b) * 0.04, arms: [[1.05 + max(0, l) * 0.75, -0.32, 0], [1.05 + max(0, -l) * 0.75, 0.32, 0]], legs: [[s * 0.14, -0.08], [-s * 0.14, 0.08]], head: [0.15 + hopp(b) * 0.2, s * 0.25, 0], body: [0.1, s * 0.12, 0] }; } const k = min(1, (m - 6) * 5); return { prop: 'drum', hit: k, y: sin(min(1, (m - 6) / 1.1) * PI) * 0.5, arms: [[2.6, 0, -0.5 * k], [2.6, 0, 0.5 * k]], legs: [[0.6 * sin(min(1, (m - 6) / 1.1) * PI), -0.25], [0.6 * sin(min(1, (m - 6) / 1.1) * PI), 0.25]], head: [-0.35 * k, 0, 0], body: [-0.12, 0, 0] }; },
    // 8 Rocket Twirl: crouch, shake, go
    (b) => { const m = b % 6; if (m < 1.6) { const k = m / 1.6, j = sin(b * 40) * 0.02 * k; return { x: j, y: -0.14 * k, crouch: k, arms: [[-0.7 * k, 0, -0.15], [-0.7 * k, 0, 0.15]], legs: [[0.75 * k, 0], [0.75 * k, 0]], head: [-0.25 * k, 0, 0], body: [0.45 * k, 0, 0], flame: k * 0.4 }; } if (m < 4.6) { const k = (m - 1.6) / 3, h = sin(k * PI); return { y: h * 1.9, turn: k * TAU * 3, arms: [[k < 0.55 ? 3.05 : 2.2, 0, -0.1 - max(0, k - 0.55) * 2], [k < 0.55 ? 3.05 : 2.2, 0, 0.1 + max(0, k - 0.55) * 2]], legs: [[0.05, -0.03], [-0.05, 0.03]], head: [-0.4, 0, 0], body: [0, 0, 0], flame: k < 0.5 ? 1 : max(0, 1 - (k - 0.5) * 3) }; } const k = min(1, (m - 4.6) * 4); return { y: -0.1 * (1 - abs(1 - k)), arms: [[1.4, 0, -1.2 * k], [1.4, 0, 1.2 * k]], legs: [[0.3, -0.18], [0.3, 0.18]], head: [-0.15, 0, 0], body: [0.15, 0, 0] }; },
    // 9 Bed Bounce: higher and higher on a bed, and over
    (b) => { const n = beat(b / 1.5, 4), m = (b / 1.5) % 1, H = [0.55, 0.8, 1, 1.35][n], h = 4 * m * (1 - m), over = n === 3 ? -(m * m * (3 - 2 * m)) * TAU : 0; return { prop: 'bed', dent: pow01(1 - h * 4), y: 0.62 + h * H, flip: over, arms: n === 1 ? [[1.5, 0, -0.2], [1.5, 0, 0.2]] : [[2.4 * h + 0.3, 0, -0.5], [2.4 * h + 0.3, 0, 0.5]], legs: n === 1 ? [[1.35 * h, -0.45 * h], [1.35 * h, 0.45 * h]] : n === 3 ? [[1.2 * h, 0], [1.2 * h, 0]] : [[0.5 * h, -0.1], [-0.4 * h, 0.1]], head: [-0.2 * h, 0, 0], body: [n === 1 ? 0.35 * h : 0, 0, 0] }; },
    // 10 Rainbow Stomp: every stomp lights a ring of the floor
    (b) => { const n = beat(b, 4), f = b % 1, l = n % 2, up1 = f < 0.6 ? sin(f / 0.6 * PI) : 0, s = l ? 1 : -1; return { prop: 'floor', y: 0.06 + (f > 0.55 && f < 0.7 ? -0.03 : 0), x: s * 0.1, turn: n > 1 ? s * 0.35 : 0, arms: [[l ? 1.2 : 0.6 + up1 * 1.7, 0, -0.7 - up1 * 0.4], [l ? 0.6 + up1 * 1.7 : 1.2, 0, 0.7 + up1 * 0.4]], legs: [[l ? 0 : up1 * 1.25, -0.1], [l ? up1 * 1.25 : 0, 0.1]], head: [0.12 - up1 * 0.3, s * 0.2, 0], body: [0.06, s * 0.12, s * -0.08] }; }
  ];
  function mix1(a, b, t) { return a + (b - a) * t; } function pow01(v) { return clamp(v, 0, 1); }
  // puts a figure (sleepers.js) into a pose, at a place facing `yaw`
  function pose(av, q, x, y, z, yaw) {
    const u = av.userData, cr = q.crouch || 0, leg = (0.5 - cr * 0.12) * (q.sq || 1); av.rotation.order = 'YXZ'; av.position.set(x + (q.x || 0) * cos(yaw) + (q.z || 0) * sin(yaw), y + (q.y || 0), z - (q.x || 0) * sin(yaw) + (q.z || 0) * cos(yaw)); av.rotation.set(0, yaw + (q.turn || 0), 0);
    if (q.flip) { av.rotation.x = q.flip; const k = 0.95; av.position.y += k * (1 - cos(q.flip)); av.position.x += sin(yaw) * -k * sin(q.flip); av.position.z += cos(yaw) * -k * sin(q.flip); }
    u.body.position.y = leg; u.body.rotation.set(-q.body[0], q.body[1], q.body[2]); u.body.scale.set(1, q.sq || 1, 1); u.head.rotation.set(-q.head[0], q.head[1], q.head[2]); [0, 1].forEach((i) => { u.arms[i].rotation.set(q.arms[i][0], q.arms[i][1], q.arms[i][2]); u.legs[i].position.y = leg; u.legs[i].scale.y = leg / 0.5; u.legs[i].rotation.set(q.legs[i][0], 0, q.legs[i][1]); });
    u.hand.visible = false; u.blob.visible = !q.prop || q.prop === 'drum'; u.blob.position.y = 0.02 - (q.y || 0); if (u.red) u.hurt(u.red = false);
  }
  // what a dance brings along: a drum, a bed or a floor of lights, on the spot where they dance
  function dancer(scene, sp) {
    let g = null, name = '', tiles = null, bed = null, puffed = 0, flamed = 0; const drum = (t) => once('drum' + t, () => { const T = TEAMS[t]; return join([box(9, 7, 9, 0, 3, 0, (f, x, y, w, h) => f === 't' ? (x === 0 || y === 0 || x === w - 1 || y === h - 1 ? '#c9b48e' : '#fff8ea') : y === 0 || y === h - 1 ? GOLD : (x + y) % 4 === 0 ? CREAM : T.col), ...[[-3, -3], [3, -3], [0, 3.4]].map(([x, z]) => box(1, 3.4, 1, x, 0, z, '#7a5434'))]); });
    return {
      clear() { if (g) { scene.remove(g); g = null; } name = ''; tiles = bed = null; },
      step(q, b, t, no, x, y, z, yaw) {
        if ((q.prop || '') !== name) { this.clear(); name = q.prop || ''; if (name) { g = new T3.Group(); scene.add(g); if (name === 'drum') { const m = new T3.Mesh(drum(t), LP().mat); m.position.set(0, 0, -0.62); g.add(m); } if (name === 'bed') { bed = no ? new T3.Mesh(bedGeo(no, t), LP().mat) : new T3.Mesh(plainBed(t).geometry, PK.mat); g.add(bed); } if (name === 'floor') { tiles = new T3.InstancedMesh(new T3.BoxGeometry(0.46, 0.06, 0.46), new T3.MeshBasicMaterial(), 49); tiles.instanceColor = new T3.InstancedBufferAttribute(new Float32Array(147), 3); const M = new T3.Matrix4(); for (let i = 0; i < 49; i++) tiles.setMatrixAt(i, M.setPosition((i % 7 - 3) * 0.5, 0.03, (floor(i / 7) - 3) * 0.5)); g.add(tiles); } } }
        if (g) { g.position.set(x, y, z); g.rotation.y = yaw; }
        if (bed) { bed.scale.y = 1 - 0.14 * (q.dent || 0); }
        if (tiles) { const C = new T3.Color(), f = b % 1, n = floor(b), r = f > 0.6 ? (f - 0.6) * 8 : f * 5 + 3.2, k = f > 0.6 ? n + 1 : n; for (let i = 0; i < 49; i++) { const d = Math.hypot(i % 7 - 3, floor(i / 7) - 3), on = clamp(1 - abs(d - r) * 0.8, 0, 1); C.set(mix(mix('#2a2450', '#3a3168', (i % 2)), HUES[(k + floor(d + 0.5)) % 6], max(on, d < r ? 0.72 : 0.16))); tiles.instanceColor.setXYZ(i, C.r, C.g, C.b); } tiles.instanceColor.needsUpdate = true; }
        if (q.puff != null && sp) { const n = floor(b / 3); if (n !== puffed) { puffed = n; const r = rng(500 + n), X = x, Z = z; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, s = 0.22 + r() * 0.12; sp.add('box', 0.6, 0, X, y, Z); const p = sp.live[sp.live.length - 1]; p.x = X; p.y = y; p.z = Z; p.life = 0.6; p.a = 0; p.at = (k) => [cos(a) * (0.25 + ease(k) * 0.8), 0.12, sin(a) * (0.25 + ease(k) * 0.8), s * (1 - k), 0, a, 0, i % 2 ? '#ffffff' : '#dfe9f8']; } } }
        if (q.flame > 0.2 && sp) { const n = floor(b * 14); if (n !== flamed) { flamed = n; const r = rng(900 + n), Y = y + (q.y || 0); for (let i = 0; i < 2; i++) { const dx = (r() - 0.5) * 0.4, dz = (r() - 0.5) * 0.4, c = ['#fff3b0', '#ffb43c', '#ff6a3c'][(r() * 3) | 0]; sp.add('box', x, Y + 0.05, z, 0.45, 0, (k, a) => [dx * (1 + k * 2), -a * 1.6 < -(Y - y) ? -(Y - y) + 0.02 : -a * 1.6, dz * (1 + k * 2), 0.2 * (1 - k), a * 5, a * 4, 0, c]); } } }
      }
    };
  }
  const plainBed = (t) => once('plain' + t, () => { const g = IS.bed(t); return g.children[0]; });

  // ---------------------------------------------------------------- islands
  // A look repaints the blocks an island is grown from (never one that somebody can place), swaps its plants, and adds one small thing
  // to look at and a little weather. Its pictures go under the game's own on a taller copy of the block sheet: tileUV() in index.html
  // counts on past 15 into the new rows, eight to an island: top, side, dirt, stone, leaves, bark, log end, second top (or top of the leaves).
  const mot = (c, n, k, clump) => { const q = k == null ? 1 : k, cl = clump == null ? 0.5 : clump, r = [down(c, 0.24 * q), down(c, 0.11 * q), c, up(c, 0.1 * q), up(c, 0.22 * q)]; return (x, y) => { const v = hash(x & 15, y & 15, n) * (1 - cl) + hash((x & 15) >> 1, (y & 15) >> 1, n + 7) * cl; return r[v < 0.2 ? 0 : v < 0.37 ? 1 : v < 0.64 ? 2 : v < 0.82 ? 3 : 4]; }; };
  const HANG = [3, 4, 3, 2, 3, 5, 4, 3, 2, 3, 4, 3, 3, 5, 3, 2], fringe = (top, under, add) => (x, y) => { const h = HANG[x] + (add || 0); return y < h - 1 ? top(x, y) : y === h - 1 ? down(top(x, y), 0.2) : under(x, y); };
  const dots = (base, list) => (x, y) => { for (const [rows, X, Y, p] of list) { const r = rows[y - Y], c = r && r[x - X]; if (c && c !== '.') return p[c]; } return base(x, y); };   // small pictures laid on a tile
  const bark = (c, d) => (x, y) => { const k = hash(x, y >> 2, 3) * 0.5 + hash(x, 1, 5) * 0.5; return k < 0.3 ? d : k < 0.45 ? mix(c, d, 0.5) : k > 0.75 ? up(c, 0.14) : c; }, ends = (rim, a, b) => (x, y) => { const d = max(abs(x - 7.5), abs(y - 7.5)); return d > 6.5 ? speck(rim, x, y, 0.12) : floor(d) % 2 ? a : speck(b, x, y, 0.05); };
  const layers = (cols, wob) => (x, y) => { const q = y + (hash(x >> 2, 3, 11) * (wob || 1.4) | 0); return speck(cols[(q >> 1) % cols.length], x, y, 0.08); };
  const DAISY = ['.w.', 'wyw', '.w.'], SPOT = ['aa', 'aa'], PLUS = ['.a.', 'aba', '.a.'];
  const THEME = [null,
    // 1 Grassy Meadow: clover and daisies underfoot, wild flowers, a tree in blossom, a beehive
    { tiles() { const g = mot('#5fae3e', 1), d = mot('#94653f', 2), p = { w: '#ffffff', y: '#ffd23f', a: '#8fd45c', b: '#4a9331', c: '#c9f08a' }, cl = ['.a.', 'aca', '.b.'], lf = mot('#5a9c41', 3, 1.3); return [dots(g, [[DAISY, 2, 3, p], [cl, 10, 1, p], [cl, 6, 10, p]]), fringe(dots(g, [[['w', 'y'], 4, 1, p]]), dots(d, [[['aa'], 9, 11, { a: '#c9a27a' }], [['aa', 'a.'], 3, 13, { a: '#c9a27a' }]]), 1), d, mot('#8d929b', 4, 1, 0.6), dots(lf, [[PLUS, 2, 2, { a: '#ffd9ea', b: '#ffe9a0' }], [PLUS, 9, 5, { a: '#ffffff', b: '#ffd23f' }], [PLUS, 4, 10, { a: '#ffc4de', b: '#ffe9a0' }], [SPOT, 12, 12, { a: '#ffd9ea' }]]), bark('#7f5a3c', '#5a3d28'), ends('#7f5a3c', '#c79a62', '#e2bd85'), dots(g, [[cl, 3, 8, p], [DAISY, 9, 10, p], [['a', 'b'], 12, 4, p]])]; },
      grow: (h, h3, P) => h < 0.26 ? [P.grass[(h3 * 2) | 0], 0.06] : h > 0.36 && h < 0.56 ? [P.bloom[(h3 * 5) | 0], 0.04] : null },
    // 2 Sandy Shore: rippled sand, shells, starfish, a palm-green tree, a sandcastle, gulls
    { tiles() { const s = mot('#ead4a0', 5, 0.7), rip = (x, y) => (y + (sin(x * 0.8) * 1.2 | 0)) % 5 === 0 ? '#dcc18a' : s(x, y), p = { a: '#ffffff', b: '#f0b7a6', c: '#c98f7a' }; return [dots(rip, [[['.a.', 'aba', 'bcb'], 10, 9, p], [['ab'], 3, 3, p]]), fringe(rip, layers(['#dcbc84', '#d1ac72', '#e2c793', '#c89f66'])), layers(['#d3ae74', '#c59a62', '#dbba83']), dots(mot('#b9a78c', 6, 1, 0.6), [[['.ab', 'aab', 'bbc'], 5, 6, { a: '#e9ddc4', b: '#d6c5a6', c: '#96866e' }]]), (x, y) => (x + y) % 5 === 0 ? '#4f8a34' : (x + y) % 5 === 2 ? '#a6d25a' : mot('#74b244', 7)(x, y), (x, y) => y % 4 === 3 ? '#7d5a38' : y % 4 === 0 ? '#c39c68' : speck('#a87f50', x, y, 0.1), ends('#9b7447', '#d0ad75', '#e6cb97'), rip]; },
      grow: (h, h3, P) => h < 0.12 ? [P.dune[(h3 * 2) | 0], 0.07] : h > 0.5 && h < 0.58 ? [P.shore[(h3 * 3) | 0], 0] : null },
    // 3 Snowy Peak: deep snow, icy rock, a pine with snow on it, a small snowman, falling snow
    { tiles() { const s = mot('#eef4fb', 8, 0.55), d = mot('#7d6a66', 9), i = { a: '#bfe6f7', b: '#8cc7e6', w: '#ffffff' }, pine = (x, y) => (x * 3 + y * 5) % 7 < 2 ? '#24513f' : (x + y * 3) % 7 === 3 ? '#5b9a72' : speck('#377257', x, y, 0.1); return [dots(s, [[['w.', '.w'], 4, 5, { w: '#ffffff' }], [['aaa'], 9, 11, { a: '#d3e2f3' }], [['aa'], 2, 13, { a: '#d3e2f3' }]]), fringe(s, d, 2), d, dots(mot('#8a99ad', 10, 1, 0.6), [[['..a', '.ab', 'ab.', 'b..'], 3, 3, i], [['.a', 'ab', 'b.'], 10, 9, i]]), dots(pine, [[['www', '.w.'], 2, 4, i], [['.ww', 'ww.'], 9, 10, i]]), bark('#6a4e3e', '#46322a'), ends('#6a4e3e', '#c0a07a', '#dcc29c'), s]; }, leafTop: true,
      grow: (h, h3, P) => h < 0.07 ? [P.snow[0], 0] : h > 0.5 && h < 0.56 ? [P.snow[1], 0.02] : h > 0.9 && h < 0.94 ? [P.snow[2], 0] : null },
    // 4 Autumn Grove: gold grass under fallen leaves, mushrooms, a red and orange tree, a pumpkin
    { tiles() { const g = mot('#b8963f', 11), d = mot('#7d5234', 12), p = { r: '#c4482e', o: '#e8892f', y: '#f2c04a', d: '#8f3322' }, a = ['r.', 'rr'], b = ['.o', 'oo'], c = ['y'], lf = (x, y) => { const v = hash(x >> 1, y >> 1, 31) * 0.6 + hash(x, y, 32) * 0.4; return v < 0.24 ? '#8f3322' : v < 0.42 ? '#c4482e' : v < 0.66 ? '#e2762c' : v < 0.82 ? '#ee9f38' : '#f7cb5c'; }; return [dots(g, [[a, 2, 2, p], [b, 9, 4, p], [c, 6, 8, p], [a, 11, 11, p], [b, 3, 12, p]]), fringe(dots(g, [[c, 3, 0, p], [['rr'], 10, 1, p]]), dots(d, [[b, 5, 9, p], [c, 12, 12, p]])), d, dots(mot('#8c8680', 13, 1, 0.6), [[['mm.', 'mmm', '.m.'], 3, 1, { m: '#a08f45' }], [['mm', '.m'], 11, 8, { m: '#a08f45' }]]), lf, bark('#6b4a35', '#472e22'), ends('#6b4a35', '#c99a5e', '#e0b980'), dots(g, [[b, 4, 5, p], [c, 12, 2, p], [a, 7, 12, p], [c, 1, 10, p]])]; },
      grow: (h, h3, P) => h < 0.13 ? [P.fall[0], 0.05] : h > 0.4 && h < 0.5 ? [P.fall[1 + ((h3 * 2) | 0)], 0] : h > 0.93 && h < 0.96 ? [P.fall[3], 0] : null },
    // 5 Candy Cloud: pink icing over sponge and chocolate, a candy-floss tree on a striped trunk, lollipops, little clouds below
    { tiles() { const ic = mot('#ffc3dc', 14, 0.5), sp = ['#7fd6ff', '#fff08a', '#a9f0b0', '#ffffff', '#ff8fb8'], spr = (x, y) => { const q = hash(x, y, 41); return q > 0.9 ? sp[(q * 1000 | 0) % 5] : ic(x, y); }, cake = (x, y) => y % 8 === 5 || y % 8 === 6 ? (y % 8 === 5 ? '#fff4e4' : '#f7dcc4') : speck(hash(x, y, 42) > 0.88 ? '#cf9a52' : '#edc078', x, y, 0.07), ch = (x, y) => { const a = x & 7, b = y & 7; return a === 7 || b === 7 ? '#4a2a20' : a === 0 || b === 0 ? '#8f5f47' : speck('#6f4433', x, y, 0.06); }; return [spr, (x, y) => { const h = [6, 7, 7, 5, 4, 4, 6, 8, 8, 6, 4, 5, 7, 6, 4, 5][x]; return y < h - 1 ? spr(x, y) : y === h - 1 ? '#ee9cc0' : cake(x, y); }, cake, ch, (x, y) => { const v = (sin(x * 0.9 + y * 0.5) + sin(y * 0.9 - x * 0.35)) / 2; return speck(v > 0.35 ? '#ffe6f3' : v < -0.35 ? '#f59cc8' : '#ffbfdf', x, y, 0.05); }, (x, y) => (x + y) % 8 < 4 ? '#fffaf4' : speck('#ee5a7c', x, y, 0.05), ends('#fff0f4', '#f59cc8', '#fffaf4'), spr]; },
      grow: (h, h3, P) => h < 0.09 ? [P.candy[(h3 * 2) | 0], 0.03] : h > 0.44 && h < 0.53 ? [P.candy[2 + ((h3 * 2) | 0)], 0] : null },
    // 6 Desert Mesa: baked red rock in bands, cactus, dry grass, a stack of stones, blowing sand
    { tiles() { const t = mot('#d08a56', 15, 0.8), cr = { a: '#a8623a', b: '#e2a673' }, band = layers(['#c9723f', '#b05c36', '#dba06a', '#a3502f', '#e6bd8a', '#bd6a40'], 1.2); return [dots(t, [[['a..', 'aa.', '.aa'], 3, 4, cr], [['.a', 'aa', 'a.'], 11, 9, cr], [['bb'], 8, 2, cr]]), (x, y) => y < 3 + (hash(x, 1, 6) * 2 | 0) ? t(x, y) : band(x, y), band, layers(['#96492e', '#7f3c2a', '#ab6040', '#6e3326'], 1.6), (x, y) => (x + y * 2) % 6 < 2 ? '#6f7d42' : speck('#93a05a', x, y, 0.1), bark('#8a5a42', '#5f3a2c'), ends('#8a5a42', '#c08a5e', '#d9ae80'), dots(t, [[['aa.', '.aa'], 8, 5, cr], [['b'], 3, 11, cr], [['bb'], 12, 13, cr]])]; },
      grow: (h, h3, P) => h < 0.07 ? [P.mesa[0], 0.06] : h > 0.45 && h < 0.51 ? [P.mesa[1 + ((h3 * 2) | 0)], 0] : h > 0.93 && h < 0.955 ? [P.mesa[3], 0] : null },
    // 7 Crystal Reef: the sea bed, with coral instead of flowers, a clam with a pearl, bubbles and a school of fish
    { tiles() { const s = mot('#c9dccb', 16, 0.6), k = mot('#5d8fa3', 17), p = { a: '#eef7e6', b: '#9cc4bd', c: '#d98ab8', d: '#8a5fb0', e: '#ffd7ec' }, rip = (x, y) => (x + y * 2 + (sin(y * 0.9) * 2 | 0)) % 9 === 0 ? '#a9cbc2' : s(x, y), co = (x, y) => { const v = hash(x >> 1, y >> 1, 51) * 0.5 + hash(x, y, 52) * 0.5; return v < 0.25 ? '#8a3f7c' : v < 0.45 ? '#b55c9c' : v < 0.75 ? '#d481b6' : '#f3b6d8'; }; return [dots(rip, [[['.a', 'aa'], 4, 10, p], [['c.c', '.c.'], 10, 3, p]]), fringe(rip, dots(k, [[['c.c', 'ccc', '.c.'], 2, 9, p], [['dd', 'dd'], 11, 11, p]])), k, dots(mot('#44708c', 18, 1, 0.6), [[['bb', 'bb'], 4, 4, p], [['c.c', '.c.'], 10, 10, p]]), co, (x, y) => (x * 2 + y) % 7 === 0 ? '#c9a3b8' : speck('#efd9df', x, y, 0.08), ends('#e2c3d0', '#c98fb0', '#f4dfe6'), dots(rip, [[['.e.', 'ece', '.e.'], 9, 9, p]])]; },
      grow: (h, h3, P) => h < 0.13 ? [P.reef[0], 0.11] : h > 0.4 && h < 0.54 ? [P.reef[1 + ((h3 * 3) | 0)], 0.015] : null },
    // 8 Aurora Skies: dark moss with points of light, rock with veins of it, flowers that glow, and the northern lights over the island
    { tiles() { const g = mot('#35558a', 19, 0.9), d = mot('#333a6e', 20), p = { a: '#9dffd9', b: '#5fe0b4', v: '#c9a6ff' }, lf = (x, y) => { const v = hash(x >> 1, y >> 1, 61) * 0.5 + hash(x, y, 62) * 0.5; return v < 0.28 ? '#3a3580' : v < 0.52 ? '#5a4fb0' : v < 0.8 ? '#7f73d8' : '#8ff0d2'; }; return [dots(g, [[['a'], 3, 4, p], [['.b.', 'bab', '.b.'], 9, 9, p], [['v'], 13, 2, p]]), fringe(dots(g, [[['a'], 5, 1, p], [['v'], 12, 0, p]]), d), d, dots(mot('#2c3160', 21, 1, 0.6), [[['..a', '.ab', 'ab.', 'b..', 'ab.', '.b.'], 3, 2, p], [['v.', 'vv', '.v'], 11, 9, p]]), lf, (x, y) => hash(x >> 1, y, 63) > 0.86 ? '#46508a' : speck('#ccd6ee', x, y, 0.06), ends('#b4c0de', '#8fa0cc', '#e4eaf8'), dots(g, [[['b'], 11, 5, p], [['a', 'b'], 5, 11, p]])]; },
      grow: (h, h3, P) => h < 0.13 ? [P.glow[0], 0.05] : h > 0.42 && h < 0.52 ? [P.glow[1 + ((h3 * 3) | 0)], 0.03] : null }
  ];
  const COLS = 8, CELL = 32, OLD = 64, TALL = OLD + CELL * 8, FIRST = 16; let bigSheet = null;
  function tilesUp() {   // the taller sheet, painted once, for whoever sees an island look first
    if (bigSheet) return bigSheet; const c = document.createElement('canvas'); c.width = COLS * CELL; c.height = TALL; const g = c.getContext('2d'); g.drawImage(BF.atlasCanvas, 0, 0);
    for (let n = 1; n < THEME.length; n++) THEME[n].tiles().forEach((fn, k) => { const im = g.createImageData(CELL, CELL), px = []; for (let i = 0; i < 256; i++) px.push(MK.rgb(fn(i & 15, i >> 4))); for (let y = 0; y < CELL; y++) for (let x = 0; x < CELL; x++) { const q = px[((y + 8) & 15) * 16 + ((x + 8) & 15)], o = (y * CELL + x) * 4; im.data[o] = q[0] * 255; im.data[o + 1] = q[1] * 255; im.data[o + 2] = q[2] * 255; im.data[o + 3] = 255; } g.putImageData(im, k * CELL, OLD + (n - 1) * CELL); });
    const t = new T3.CanvasTexture(c); t.anisotropy = 4; t.magFilter = T3.NearestFilter; t.minFilter = T3.LinearMipmapLinearFilter; t.colorSpace = BF.atlas.colorSpace; t.repeat.set(1, OLD / TALL); t.offset.set(0, 1 - OLD / TALL); IS.blockMat.map = t; return (bigSheet = t);
  }
  const TI = THEME.map((q, n) => { if (!n) return null; const b = FIRST + (n - 1) * COLS; return { turf: [b, b + 1, b + 2], turf2: [b + 7, b + 1, b + 2], loam: [b + 2, b + 2, b + 2], rock: [b + 3, b + 3, b + 3], leaf: [q.leafTop ? b + 7 : b + 4, b + 4, b + 4], trunk: [b + 6, b + 5, b + 6] }; });
  const facesOf = (n, t, x, z) => { const q = TI[n]; return t === B.TURF ? (hash(x, z, 77) < 0.45 && !THEME[n].leafTop ? q.turf2 : q.turf) : t === B.LOAM ? q.loam : t === B.ROCK ? q.rock : t === B.LEAF ? q.leaf : t === B.TRUNK ? q.trunk : null; };
  const ISLE = [0, 0, 0, 0], homeOf = (x, z) => { for (let t = 0; t < 4; t++) if (ISLE[t] && abs(x - TEAMS[t].cx) < 12 && abs(z - TEAMS[t].cz) < 12) return t; return -1; };
  LK.tiles = (t, x, z) => { const h = homeOf(x, z); return h < 0 ? null : facesOf(ISLE[h], t, x, z); };
  LK.grow = (x, z, h, h3) => { const t = homeOf(x, z); return t < 0 ? null : THEME[ISLE[t]].grow(h, h3, plants()) || [null, 0]; };

  // what grows there: crossed pictures, like the game's own plants
  const plants = () => once('plants', () => {
    const p = (rows, pal, s) => IS.plant(rows, pal, s || 0.8), gr = { l: '#7fc24a', h: '#b5e070', b: '#5fa238', d: '#417a28' }, stem = '#4f8f34', leafs = { s: stem, S: '#77b84c' };
    const tall = ['....h.......', '....h....l..', '.l..l....l..', '.l..lb..ll.h', '.lb.lb..lb.l', '..b.bb.hbb.l', '..b.bb.lb.lb', '..bbbbbbb.b.', '...bdbbdbbb.', '...dbbdbbd..'], low = ['............', '......h..l..', '.h..l.l..l..', '.l..l.lb.lb.', '.lb.bblb.b..', '..b.bbbbbb..', '..bdbbdbb...', '...dbbdbd...'];
    const cup = ['..aaa...', '.aabaa..', '.abeba..', '.aabaa..', '..aaa...', '...s....', '.S.s.S..', '.SSsSS..', '..SsS...', '...s....'], spike = ['...a....', '..aba...', '..aba...', '..bab...', '.ababa..', '..bab...', '...s....', '.S.s....', '.SSsS...', '...sS...'], two = ['.aa.....', 'aeea....', '.aa..bb.', '..s.beeb', '..s..bb.', '..s..s..', '..sS.s..', '..sSSs..', '...Ss...', '...s....'], bell = ['...sss..', '..s..as.', '..s.aaa.', '..s.aea.', '..s.....', '.Ss.....', '.SsS....', '..sSS...', '..s.....', '..s.....'];
    const F = (rows, a, b, e, s) => p(rows, Object.assign({ a, b, e }, s || leafs));
    return {
      grass: [p(tall, gr, 0.9), p(low, gr)], bloom: [F(cup, '#ffffff', '#fff3c4', '#ffce3a'), F(spike, '#7d8df0', '#aebcff', '#ffffff'), F(two, '#ffffff', '#ff9ac4', '#ffd23f'), F(cup, '#ff8fb0', '#ffc2d4', '#fff0a8'), F(bell, '#8f7bf0', '#8f7bf0', '#e4dcff')],
      dune: [p(tall, { l: '#c5c878', h: '#e4e0a0', b: '#a3ac5c', d: '#7f8a48' }, 0.9), p(low, { l: '#b7c070', h: '#dcdc98', b: '#96a454', d: '#768646' })], shore: [p(['...ww...', '..wpwp..', '.wpwpwp.', '.pwpwpw.', '..pwpw..', '...dd...'], { w: '#fff6ec', p: '#f4b8a4', d: '#c98f7a' }, 0.7), p(['...oo...', '...oo...', 'oo.ol.oo', '.oolloo.', '..olloo.', '..oo.oo.', '.oo...oo'], { o: '#e8804a', l: '#ffb07c' }, 0.6), p(['..........', '.wWwwWww..', 'wwWwwWwwwW', '.WWWWWWWW.'], { w: '#d9c3a0', W: '#a98f6b' }, 0.8)],
      snow: [p(['...ww...', '..wggw..', '..gGgg..', '.wwggww.', '.gGgggG.', 'wwggggww', 'gGggGggg', '...bb...', '...bb...'], { w: '#ffffff', g: '#3f7d60', G: '#2b5a46', b: '#6a4e3e' }, 1), p(['..w....w..', '..b.w..b..', '...bb.b...', '.w..bb..w.', '..b.b..b..', '...bbbb...', '....bb....', '....bb....'], { w: '#ffffff', b: '#7a5c4a' }, 0.9), p(['....h....', '...hl....', '...hlb.h.', '.h.hlb.hl', '.hlhlbhlb', '.hbhlbhlb', '..bbbbbb.'], { h: '#f2fcff', l: '#b4e4f8', b: '#7cc0e4' }, 0.7)],
      fall: [p(tall, { l: '#d8a544', h: '#f2d078', b: '#b3802e', d: '#855c22' }, 0.9), p(['....r.....', '..o.rr.y..', '.oo.ro.yy.', 'yoorrooyro', 'royyoorryo'], { r: '#c4482e', o: '#ea8c32', y: '#f5c650' }, 0.8), p(['..cccc..', '.cclccc.', 'ccccclcc', 'dddddddd', '...ww...', '...ww...', '...wk...'], { c: '#a8693c', l: '#d49a62', d: '#7a4726', w: '#f3e3c8', k: '#cdb79a' }, 0.7), p(['....ss...', '..oos.oo.', '.oOoooOoo', 'ooOooOooo', 'ooOooOooo', '.oOooOoo.', '..oo.oo..'], { o: '#ee8a2e', O: '#c9661f', s: '#5f8a34' }, 0.75)],
      candy: [p(['..rrrr..', '.rwwwwr.', 'rwwrrwwr', 'rwrwrwrr', 'rwrrwwrr', '.rwwrrr.', '..rrrr..', '...ww...', '...ww...', '...ww...', '...ww...'], { r: '#f0588a', w: '#ffffff' }, 0.8), p(['..bbbb..', '.bwwwwb.', 'bwwbbwwb', 'bwbwbwbb', 'bwbbwwbb', '.bwwbbb.', '..bbbb..', '...ww...', '...ww...', '...ww...', '...ww...'], { b: '#58b4ee', w: '#ffffff' }, 0.8), p(['...gg...', '..gwgg..', '..ggwg..', '.gwgggg.', '.gggwgg.', 'ggwggggg', 'wgwgwgwg'], { g: '#7fdc9a', w: '#eafff0' }, 0.6), p(['.rwr....', 'rw.wr...', 'w...r...', '....w...', '....r...', '....w...', '....r...', '....w...'], { r: '#ee5a7c', w: '#fffaf4' }, 0.8)],
      mesa: [p(low, { l: '#d8b46a', h: '#f0d594', b: '#b08a48', d: '#80602e' }), p(['....p.....', '...gGg....', '...gGg.gg.', '.g.gGg.gG.', 'gG.gGg.gG.', 'gG.gGgggG.', 'gGggGgGG..', '.GGgGg....', '...gGg....', '...gGg....'], { g: '#7fae5c', G: '#55803e', p: '#ff8fb0' }, 0.95), p(['....pp....', '...pyyp...', '..gGgGgG..', '.gGgGgGgG.', '.GgGgGgGg.', '.gGgGgGgG.', '..gGgGgG..'], { g: '#86b060', G: '#587f40', p: '#ffb0c8', y: '#ffe07a' }, 0.75), p(['......s...', '.....ss...', '..s.sSs...', '.sSsSSSs..', 'sSSSsSSSs.'], { s: '#c98a62', S: '#9a5a3c' }, 0.7)],
      reef: [p(['.g......g.', '.gG....gG.', '..g..g..g.', '..Gg.gG.G.', '...g..g.g.', '.g.G.gG.g.', '.gG..g..G.', '..g.Gg.g..', '..Gg.g.G..', '...g.Gg...', '...G.g....'], { g: '#6cc48a', G: '#3c8f6e' }, 1), p(['p.p..p.p..', 'p.pp.p.pp.', '.pp.pp.p.p', 'p.p.p.pp.p', '.ppPp.p.p.', '..pPpPpp..', '...PPP....', '....P.....'], { p: '#f58fc4', P: '#b8508f' }, 0.95), p(['.hh...hh..', '.oO...oO..', '.oO.hhoO..', '.oO.oOoO.h', '.oO.oOoO.o', '..ooOOoOOo', '...oOOOOo.', '....oOO...'], { o: '#ffb26a', O: '#d97f3e', h: '#ffe0b0' }, 0.85), p(['v.v.v.v.v', '.v.v.v.v.', '.vVvVvVv.', '..VvVvV..', '...VVV...'], { v: '#b79cff', V: '#7a5cc8' }, 0.8)],
      glow: [p(tall, { l: '#5a86c4', h: '#9dffd9', b: '#44689f', d: '#2f4878' }, 0.9), F(bell, '#7dffd0', '#7dffd0', '#ffffff', { s: '#5a6fb4', S: '#7d92d4' }), F(cup, '#a884ff', '#d9c6ff', '#ffffff', { s: '#5a6fb4', S: '#7d92d4' }), p(['..cccc..', '.cwccwc.', 'ccccwccc', 'bbbbbbbb', '...ss...', '...ss...', '...ss...'], { c: '#54d6e8', w: '#ffffff', b: '#a8fff0', s: '#c4cff0' }, 0.7)]
    };
  });

  // one small thing to look at on each: no wider and no taller than a block, at the edge of the island, and gone the moment somebody builds there
  const PROP = [null,
    (b) => { const h = (f, x, y) => y % 3 === 2 ? '#c58a2c' : speck('#eab54a', x, y, 0.06); b(12, 2, 12, 0, 0, 0, (f, x, y) => speck('#9a6f45', x, y, 0.1)); b(10, 4, 10, 0, 2, 0, h); b(8, 4, 8, 0, 6, 0, h); b(5, 3, 5, 0, 10, 0, h); b(3, 2, 1, 0, 3, -5.2, '#4a2f1c'); for (const [x, y, z] of [[-5, 8, -4], [5, 11, -2], [1, 14, 3]]) { b(2, 1.4, 1.4, x, y, z, (f, X) => X ? '#2f2420' : '#ffd23f'); b(1, 0.5, 2.6, x, y + 1.4, z, '#ffffff'); } },
    (b) => { const s = (f, x, y) => speck('#e2c588', x, y, 0.1), c = (f, x, y, w) => y === 0 && f !== 't' && x % 2 ? '#c9a562' : s(f, x, y); b(14, 5, 14, 0, 0, 0, s); for (const x of [-5.4, 5.4]) for (const z of [-5.4, 5.4]) { b(4, 9, 4, x, 0, z, c); b(2, 2, 2, x, 9, z, s); } b(6, 11, 6, 0, 0, 0, c); b(3, 4, 0.8, 0, 0, -7.2, '#a98348'); b(1, 5, 1, 0, 11, 0, '#8a5a30'); b(3, 2, 0.6, 1.6, 13.6, 0, '#4fa8e0'); b(3, 1, 3, 6, 0, -8.6, '#ff9ab0'); },
    (b) => { const s = (f, x, y) => speck('#ffffff', x, y, 0.045); b(10, 7, 10, 0, 0, 0, s, { grow: 0.4 }); b(7, 6, 7, 0, 7, 0, s, { grow: 0.3 }); for (const x of [-1.6, 1.6]) b(1, 1, 0.6, x, 10, -3.9, INK); b(1, 1, 3, 0, 8.8, -5, '#ff9a3c'); b(8, 1.6, 8, 0, 6.6, 0, '#4a86d8'); b(2, 4, 1, 2.6, 3.4, -5.4, '#4a86d8'); for (const y of [2, 4.4]) b(1, 1, 0.6, 0, y, -5.5, INK); b(5, 0.8, 1, 7, 5, 0, '#7a5c4a'); b(5, 0.8, 1, -7, 5, 0, '#7a5c4a'); b(8, 1, 8, 0, 13.2, 0, '#33405e'); b(5, 3, 5, 0, 14, 0, '#33405e'); },
    (b) => { const o = (f, x, y, w) => f === 't' ? '#d9762a' : x % 3 === 0 ? '#c9621f' : speck('#ef8b30', x, y, 0.05), face = (f, x, y, w, h) => { if (f === 'f') { const X = x < 7 ? x : 13 - x; if (y > 1 && y < 5 && X > 1 && X < 5 && X - 1 <= y) return '#ffe07a'; if (y > 5 && y < 9 && X > 1 && !(y === 6 && X % 3 === 0) && !(y === 8 && X < 4)) return '#ffe07a'; } return o(f, x, y, w); }; b(14, 10, 12, 0, 0, 0, face); b(12, 9, 14, 0, 0.5, 0.6, o); b(3, 3, 3, 0, 10, 0, '#5f8a34'); b(4, 1, 2, 3, 10.4, 1, '#7fae44'); },
    (b) => { const swirl = (f, x, y, w, h) => { if (f !== 'f' && f !== 'k') return '#e8487a'; const a = Math.atan2(y - 5.5, x - 5.5), r = Math.hypot(x - 5.5, y - 5.5); return (floor((a + r * 0.75) / TAU * 4 + 40) % 2) ? '#ffffff' : '#f0588a'; }; b(1.6, 8, 1.6, 0, 0, 0, '#fffaf4'); b(12, 8, 2, 0, 8, 0, (f, x, y, w, h) => swirl(f, x, y + 2, w, h)); b(8, 12, 2, 0, 6, 0, (f, x, y, w, h) => swirl(f, x + 2, y, w, h), { grow: 0.02 }); b(5, 3, 1, 0, 4.6, -0.8, '#58b4ee'); b(4, 3, 4, 5, 0, 3, '#7fdc9a'); b(3, 2, 3, -5, 0, 2, '#ffd94a'); },
    (b) => { const r = (c) => (f, x, y) => speck(c, x, y, 0.09); b(12, 4, 11, 0, 0, 0, r('#a3543a')); b(10, 3, 9, 0.6, 4, 0, r('#c4764c')); b(8, 3, 7, -0.8, 7, 0.4, r('#dba06a')); b(5, 3, 5, 0.4, 10, 0, r('#b5613e')); b(3, 2, 3, 0, 13, 0, r('#e6bd8a')); b(3, 6, 3, 8, 0, 3, (f, x) => x % 2 ? '#55803e' : '#7fae5c'); b(2, 1, 2, 8, 6, 3, '#ff8fb0'); },
    (b) => { const s = (f, x, y) => f === 't' || f === 'b' ? speck('#d9a4c4', x, y, 0.06) : x % 3 === 0 ? '#a8638f' : speck('#c987b0', x, y, 0.06); b(14, 3, 10, 0, 0, 0, s); b(12, 1, 8, 0, 3, 0, '#ffe4f0'); for (let i = 0; i < 4; i++) b(14 - i, 2.6, 2, 0, 3.6 + i * 2.2, 3.4 + i * 0.9, s); b(12, 7, 0.8, 0, 4, 2.6, '#ffe4f0'); b(4, 4, 4, 0, 4, -0.6, (f, x, y) => x + y < 3 ? '#ffffff' : '#e4f4ff', { glow: 1.25 }); },
    (b) => { const c = (h) => (f, x, y, w, H) => f === 't' ? '#ffffff' : y > H - 3 ? '#4a6fc8' : x === 0 ? '#d6fff0' : h; b(12, 2, 11, 0, 0, 0, (f, x, y) => speck('#2c3160', x, y, 0.1)); b(4, 12, 4, 0, 2, 0, c('#7dffd0'), { glow: 1.25 }); b(3, 8, 3, 3.6, 1.6, 1, c('#a884ff'), { glow: 1.25 }); b(3, 6, 3, -3.4, 1.6, 1.4, c('#58d0f0'), { glow: 1.25 }); b(2, 4, 2, 1, 1.6, -4, c('#c9a6ff'), { glow: 1.25 }); }
  ];
  const propGeo = (n) => once('prop' + n, () => { const G = []; PROP[n]((w, h, d, x, y, z, p, o) => G.push(box(w, h, d, x, y, z, p, o))); return join(G); });

  // the weather of an island, all of it one instanced mesh: where each piece is follows from the time alone. fn(i, t) -> [x, y, z, w, h, d, turn x, turn y, turn z] round the middle of the island, or null
  const wrap = (v, m) => ((v % m) + m) % m, H = (i, k) => hash(i, k, 91), R0 = 8.6;
  const AIR = [null,
    { n: 14, col: (i) => ['#ffffff', '#ffd94a', '#8fb8ff', '#ffb0d0', '#ffffff', '#ffd94a', '#c9a6ff'][i >> 1], at(i, t) { const b = i >> 1, s = i & 1 ? 1 : -1, a = t * (0.25 + H(b, 1) * 0.2) + b * 2.1, r = 3 + H(b, 2) * 4 + sin(t * 0.9 + b) * 0.8, fl = sin(t * 13 + b * 2) * 0.9, y = 0.9 + H(b, 3) * 1.3 + sin(t * 1.7 + b * 3) * 0.35, h = -a, x = cos(a) * r, z = sin(a) * r, w = 0.09; return [x + cos(h) * w * s * cos(fl), y + abs(sin(fl)) * w, z - sin(h) * w * s * cos(fl), 0.17, 0.02, 0.2, 0, h, fl * s]; } },
    { n: 15, col: (i) => i % 3 ? '#e9eef6' : '#ffffff', at(i, t) { const b = floor(i / 3), k = i % 3, a = t * (0.22 + b * 0.03) + b * 1.35, r = 7 + b * 1.1, fl = sin(t * 3.4 + b) * 0.5 * max(0, sin(t * 0.5 + b * 2) + 0.4), h = -a + PI / 2 + PI / 2, x = cos(a) * r, z = sin(a) * r, y = 13 + b * 0.9 + sin(t * 0.6 + b) * 0.6; if (!k) return [x, y, z, 0.18, 0.16, 0.6, 0, h, 0]; const s = k === 1 ? 1 : -1; return [x + cos(h) * 0.42 * s, y + abs(fl) * 0.2 + 0.05, z - sin(h) * 0.42 * s, 0.75, 0.05, 0.26, 0, h, fl * s]; } },
    { n: 90, col: () => '#ffffff', at(i, t) { const v = 0.8 + H(i, 1) * 0.7, y = 8.5 - wrap(t * v + H(i, 2) * 9, 9), a = H(i, 3) * TAU, r = Math.sqrt(H(i, 4)) * R0, s = 0.05 + H(i, 5) * 0.05; return y < 0 ? null : [cos(a) * r + sin(t * 0.8 + i) * 0.3, y, sin(a) * r + cos(t * 0.7 + i * 2) * 0.3, s, s, s, 0, 0, 0]; } },
    { n: 34, col: (i) => ['#c4482e', '#ea8c32', '#f5c650', '#d9702c'][i % 4], at(i, t) { const v = 0.55 + H(i, 1) * 0.4, y = 6.5 - wrap(t * v + H(i, 2) * 7, 7), a = H(i, 3) * TAU, r = Math.sqrt(H(i, 4)) * R0; return y < 0 ? null : [cos(a) * r + sin(t * 1.3 + i) * 0.6, y, sin(a) * r + cos(t * 1.1 + i * 2) * 0.6, 0.15, 0.02, 0.13, sin(t * 2.2 + i) * 0.9, t * 0.8 + i, cos(t * 1.9 + i) * 0.8]; } },
    { n: 21, col: (i) => i % 3 ? '#ffffff' : '#ffe3f0', at(i, t) { const b = floor(i / 3), k = i % 3, a = b / 7 * TAU + t * 0.03, r = 10.3 + H(b, 1) * 1.6, y = -3.6 - H(b, 2) * 2.4 + sin(t * 0.5 + b) * 0.25, s = 0.8 + H(b, 3) * 0.5; return [cos(a) * r + (k - 1) * 0.9 * s, y + (k === 1 ? 0.25 : 0), sin(a) * r + (k - 1) * 0.3, [1.5, 1.9, 1.3][k] * s, [0.7, 1.05, 0.6][k] * s, 1.3 * s, 0, 0, 0]; } },
    { n: 40, col: (i) => i % 3 ? '#e8b888' : '#f6d9b0', at(i, t) { const v = 1.6 + H(i, 1) * 1.6, x = wrap(t * v + H(i, 2) * 18, 18) - 9, z = (H(i, 3) - 0.5) * 16 + sin(t + i) * 0.2; if (x * x + z * z > 72) return null; const s = 0.05 + H(i, 4) * 0.04; return [x, 0.08 + H(i, 5) * H(i, 6) * 1.5 + abs(sin(t * 1.4 + i)) * 0.12, z, s * 2.6, s, s, 0, 0, 0]; } },
    { n: 54, col: (i) => i < 36 ? (i % 3 ? '#d6f4ff' : '#ffffff') : (i & 1) ? '#ffd23f' : ['#ff9a5c', '#ffd23f', '#7fb4ff'][(i >> 1) % 3], at(i, t) { if (i < 36) { const v = 0.55 + H(i, 1) * 0.5, y = wrap(t * v + H(i, 2) * 7, 7), a = H(i, 3) * TAU, r = Math.sqrt(H(i, 4)) * 7.6, s = (0.06 + H(i, 5) * 0.08) * min(1, (7 - y) * 2); return [cos(a) * r + sin(t * 2 + i) * 0.14, y, sin(a) * r + cos(t * 1.8 + i) * 0.14, s, s, s, 0, 0, 0]; } const b = (i - 36) >> 1, tail = i & 1, a = t * 0.42 + b * 0.2 + (b % 3) * 0.06, r = 6 + (b % 3) * 0.55, y = 4.6 + sin(t * 0.7 + b * 0.6) * 0.35 + (b % 2) * 0.4, q = a - tail * 0.045 * 1, w = sin(t * 9 + b) * 0.35; return tail ? [cos(q - 0.02) * r, y, sin(q - 0.02) * r, 0.03, 0.2, 0.16, 0, -a + w, 0] : [cos(a) * r, y, sin(a) * r, 0.1, 0.22, 0.42, 0, -a, 0]; } },
    { n: 40, col: (i) => ['#9dffd9', '#ffffff', '#c9a6ff', '#7dffd0'][i % 4], at(i, t) { const v = 0.2 + H(i, 1) * 0.2, k = wrap(t * v + H(i, 2) * 4, 4) / 4, a = H(i, 3) * TAU, r = Math.sqrt(H(i, 4)) * 7.6, s = 0.075 * sin(k * PI) * (0.6 + 0.4 * sin(t * 3 + i)); return [cos(a) * r + sin(t * 0.6 + i) * 0.4, 0.1 + k * 3.6, sin(a) * r + cos(t * 0.5 + i) * 0.4, s, s, s, 0, t + i, 0]; } }
  ];
  const airMat = () => once('airMat', () => new T3.MeshBasicMaterial({ color: '#ffffff' })), airBox = () => once('airBox', () => new T3.BoxGeometry(1, 1, 1));
  function airMesh(n, few) {
    const A = AIR[n], N = few && A.n > 30 && n !== 7 ? A.n >> 1 : A.n, m = new T3.InstancedMesh(airBox(), airMat(), N), M = new T3.Matrix4(), Q = new T3.Quaternion(), E = new T3.Euler(0, 0, 0, 'YXZ'), P = new T3.Vector3(), Z = new T3.Vector3(), C = new T3.Color(); m.frustumCulled = false; m.instanceMatrix.setUsage(T3.DynamicDrawUsage); for (let i = 0; i < N; i++) m.setColorAt(i, C.set(A.col(i)));
    m.userData.run = (t) => { for (let i = 0; i < N; i++) { const q = A.at(i, t); if (q) M.compose(P.set(q[0], q[1], q[2]), Q.setFromEuler(E.set(q[6], q[7], q[8])), Z.set(q[3], q[4], q[5])); else M.makeScale(0, 0, 0); m.setMatrixAt(i, M); } m.instanceMatrix.needsUpdate = true; }; return m;
  }
  // the northern lights: three curtains of upright strips, bright along the hem and gone at the top, that wander slowly
  const uSky = { value: 0 }, skyMat = () => once('skyMat', () => { const m = new T3.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T3.DoubleSide, blending: T3.AdditiveBlending, fog: false }); m.onBeforeCompile = (s) => { s.uniforms.uT = uSky; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 strip; uniform float uT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n { float a = strip.x * 0.55 + strip.y; transformed.z += sin(a + uT * 0.35) * 1.5 + sin(a * 0.37 - uT * 0.21) * 1.3; transformed.y += sin(a * 0.6 + uT * 0.5) * 0.45; }').replace('#include <color_vertex>', '#include <color_vertex>\n vColor.rgb *= 0.62 + 0.38 * sin(strip.x * 0.9 + strip.y * 2.0 + uT * 1.1);'); }; m.customProgramCacheKey = () => 'bblights'; return m; });
  const skyGeo = () => once('skyGeo', () => {
    const P = [], C = [], S = [], I = []; [[-4.2, 0, '#5dffbe', '#6a7cff'], [0.6, 2.1, '#7dffd8', '#b070ff'], [4.4, 4.4, '#52f0ff', '#8f6bff']].forEach(([z, ph, lo, hi]) => { const a = MK.rgb(lo), b = MK.rgb(hi); for (let i = 0; i < 40; i++) { const x = -10 + i * 0.5, tall = 3 + hash(i, z, 5) * 2.6, edge = min(1, min(i + 1, 40 - i) / 7); [[0, 0], [0.16, 0.55], [0.55, 0.34], [1, 0]].forEach(([f, k], j) => { for (const s of [0, 0.5]) { P.push(x + s, f * tall, z); S.push(i * 0.5, ph); const q = min(1, f * 1.4); C.push(...a.map((v, n) => (v + (b[n] - v) * q) * k * edge * 0.72)); } if (j) { const o = P.length / 3 - 4; I.push(o, o + 1, o + 3, o, o + 3, o + 2); } }); } });
    const g = new T3.BufferGeometry(); g.setAttribute('position', new T3.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T3.Float32BufferAttribute(C, 3)); g.setAttribute('strip', new T3.Float32BufferAttribute(S, 2)); g.setIndex(I); return g;
  });

  // who wears what: a team's bed and island follow one of its players (with two on a team, the one whose name on the list comes first)
  const SCENE = [null, null, null, null];
  LK.world = (list) => {
    if (!KIT) return; const isle = [0, 0, 0, 0], bed = [0, 0, 0, 0]; for (const [, t, w] of list.slice().sort((a, b) => (String(a[0]) < String(b[0]) ? -1 : 1))) { const k = KIT.parse(w); isle[t] = isle[t] || k.island; bed[t] = bed[t] || k.bed; }
    for (let t = 0; t < 4; t++) {
      const m = BF.bedMeshes[t] && BF.bedMeshes[t].children[0]; if (m) { const u = m.userData; if (!u.plain) u.plain = [m.geometry, m.material]; m.geometry = bed[t] ? bedGeo(bed[t], t) : u.plain[0]; m.material = bed[t] ? LP().mat : u.plain[1]; }
      ISLE[t] = isle[t]; scenery(t, isle[t]);
    }
    if (isle.some(Boolean)) tilesUp();
  };
  function scenery(t, n) {
    const s = SCENE[t]; if (s && s.n !== n) { BF.scene.remove(s.g); if (s.air) s.air.dispose(); SCENE[t] = null; } if (!n) return; const T = TEAMS[t], X = T.cx + 0.5, Z = T.cz + 0.5, px = floor(T.cx - T.sx * 4 - T.ox * 3) + 0.5, pz = floor(T.cz - T.sz * 4 - T.oz * 3) + 0.5; IS.keepBare(px, pz, 0.8);
    if (SCENE[t]) return; const g = new T3.Group(), prop = new T3.Mesh(propGeo(n), LP().mat), air = airMesh(n, !BF.HI); prop.position.set(px, GY, pz); prop.rotation.y = Math.atan2(px - X, pz - Z); prop.castShadow = prop.receiveShadow = BF.HI; air.position.set(X, GY, Z); g.add(prop, air); if (n === 8) { const q = new T3.Mesh(skyGeo(), skyMat()); q.position.set(X, GY + 15, Z); q.rotation.y = Math.atan2(T.ox, T.oz); q.renderOrder = 12; q.frustumCulled = false; g.add(q); }
    BF.scene.add(g); SCENE[t] = { n, g, prop, air, px, pz, X, Z };
  }
  function weather(t, cam) { uSky.value = t % 3600; for (const s of SCENE) { if (!s) continue; s.prop.visible = !BF.get(floor(s.px), GY, floor(s.pz)); const near = Math.hypot(cam.position.x - s.X, cam.position.z - s.Z) < 64; if ((s.air.visible = near)) s.air.userData.run(t); } }

  // ---------------------------------------------------------------- the end of a match
  // The winners who wear a dance do it on their home island, with the camera in front of them, before the results come up.
  let DN = null; const free = (x, y, z) => !BF.get(x, y, z);
  function stageAt(t, n) {   // a clear bit of ground, 3 x 3 and four high, away from the furniture; and the side with the most room for the camera
    const T = TEAMS[t], K = [[(T.bed[0] + T.bed2[0]) / 2 + 0.5, (T.bed[1] + T.bed2[1]) / 2 + 0.5, 2.6], [T.stall[0], T.stall[1], 2.9], [T.gen[0] + 0.5, T.gen[1] + 0.5, 2.4]], ok = (x, z) => { for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) { if (!BF.get(x + i, GY - 1, z + k)) return false; for (let y = 0; y < 4; y++) if (!free(x + i, GY + y, z + k)) return false; } return K.every(([a, b, r]) => Math.hypot(x + 0.5 - a, z + 0.5 - b) > r); };
    let best = null; for (let x = T.cx - 8; x <= T.cx + 8; x++) for (let z = T.cz - 8; z <= T.cz + 8; z++) { if (!ok(x, z)) continue; const d = Math.hypot(x - T.cx, z - T.cz);
      for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, far = 4.2 + n * 0.5; let room = 0; for (let r = 1; r <= far + 0.6; r += 0.5) { const X = floor(x + 0.5 + sin(a) * r), Z = floor(z + 0.5 + cos(a) * r), Y = GY + r / far * 1.5; if (!free(X, floor(Y), Z) || !free(X, floor(Y + 0.6), Z) || K.some(([u, v, q]) => Math.hypot(x + 0.5 + sin(a) * r - u, z + 0.5 + cos(a) * r - v) < q - (r > 1.5 ? 0.3 : 1))) break; room = r; }
        const s = min(room, far) * 3 - d * 0.35 + (sin(a) * T.ox + cos(a) * T.oz) * -0.6 - (room < 2.8 ? 50 : 0); if (!best || s > best.s) best = { s, x: x + 0.5, z: z + 0.5, a, far: min(far, max(2.6, room - 0.2)) }; } }
    return best && best.s > -20 ? best : null;
  }
  LK.end = (w, skip) => {
    if (!KIT || w < 0) return 0; const team = [...GAME.ents.values()].filter((e) => e.team === w), who = team.filter((e) => e.look && e.look.dance); if (!who.length) return 0; const at = stageAt(w, team.length); if (!at) return 0;
    team.sort((a, b) => (b.look && b.look.dance ? 1 : 0) - (a.look && a.look.dance ? 1 : 0)); const L = { at, t: 0, tall: who.some((e) => e.look.dance === 8 || e.look.dance === 9), who: new Map() }; team.forEach((e, i) => { const o = i ? (i % 2 ? 1 : -1) * 1.5 * ((i + 1) >> 1) : 0, off = team.length % 2 ? 0 : -0.75; L.who.set(e, { no: e.look && e.look.dance || 0, x: at.x + cos(at.a) * (o + off), z: at.z - sin(at.a) * (o + off), D: dancer(BF.scene, sparks || (sparks = Sparks(BF.scene))), bed: e.look && e.look.bed || 0 }); });
    DN = LK.dancing = L; const go = () => { if (DN !== L || L.t < 0.45) return; off(); skip(); }, off = () => { removeEventListener('pointerdown', go, true); removeEventListener('keydown', go, true); }; addEventListener('pointerdown', go, true); addEventListener('keydown', go, true); L.off = off; return 4200;
  };
  const CHEER = (b) => { const h = hopp(b); return { y: h * 0.12, arms: [[2.6, 0, -0.3 - h * 0.2], [2.6, 0, 0.3 + h * 0.2]], legs: [[0, -0.08], [0, 0.08]], head: [-0.15, 0, 0], body: [0, 0, 0] }; };
  LK.dance = (e) => {
    const d = DN && DN.who.get(e); if (!d) return false; const b = DN.t * 2, q = d.no ? DANCE[d.no](b) : CHEER(b), av = e.av, yaw = DN.at.a + PI; av.visible = true; e.dieT = 0; pose(av, q, d.x, GY, d.z, yaw); d.D.step(q, b, e.team, d.bed, d.x, GY, d.z, yaw); return true;
  };
  function finish() { if (!DN) return; DN.off(); for (const d of DN.who.values()) d.D.clear(); DN = LK.dancing = null; if (sparks) sparks.clear(); BF.camera.fov = 74; BF.camera.updateProjectionMatrix(); }
  let mode = '';
  LK.tick = (dt, t) => {
    const G = GAME.G, cam = BF.camera; if (DN && G.mode !== 'over') finish(); if (G.mode !== mode) { mode = G.mode; if (sparks && mode !== 'over') sparks.clear(); }
    if (DN) { DN.t += dt; const a = DN.at, k = ease(min(1, DN.t / 0.7)), far = a.far * (1.25 - 0.25 * k), up1 = DN.tall ? 0.5 : 0; cam.position.set(a.x + sin(a.a) * far, GY + 1.75, a.z + cos(a.a) * far); cam.lookAt(a.x, GY + 1.05 + up1, a.z); const f = clamp((54 + up1 * 24) / min(1, cam.aspect * 1.05), 54, 86); if (abs(cam.fov - f) > 0.01) { cam.fov = f; cam.updateProjectionMatrix(); } }
    if (sparks) sparks.tick(dt); weather(t, cam);
  };

  // ---------------------------------------------------------------- the preview
  let S3 = null; const TIERS = 2;   // blades are shown in steel
  // a small island of its own, five blocks to the rim, built out of the same faces as buildChunk() in index.html
  const miniIsle = (n) => once('mini' + n, () => {
    if (n) tilesUp(); const V = new Map(), put = (x, y, z, t) => V.set(x + ',' + y + ',' + z, t), at = (x, y, z) => V.get(x + ',' + y + ',' + z) || 0, OLDF = { [B.TURF]: [0, 1, 2], [B.LOAM]: [2, 2, 2], [B.ROCK]: [3, 3, 3], [B.LEAF]: [12, 12, 12], [B.TRUNK]: [14, 13, 14] };
    for (let x = -6; x <= 6; x++) for (let z = -6; z <= 6; z++) { const d = Math.hypot(x, z), a = Math.atan2(z, x), rr = 5.2 + sin(a * 3 + 1) * 0.6 + sin(a * 5 + 2) * 0.35; if (d > rr) continue; put(x, -1, z, B.TURF); const dep = 2 + floor(Math.pow(1 - d / (rr + 0.5), 0.75) * 5 + hash(x, z, 3) * 1.5); for (let j = 1; j <= dep; j++) put(x, -1 - j, z, j <= 2 ? B.LOAM : B.ROCK); }
    for (let y = 0; y < 3; y++) put(-3, y, 2, B.TRUNK); for (let x = -2; x <= 2; x++) for (let y = -1; y <= 2; y++) for (let z = -2; z <= 2; z++) if (x * x + y * y * 1.6 + z * z <= 5.2 && !at(x - 3, 3 + y, z + 2)) put(x - 3, 3 + y, z + 2, B.LEAF);
    const P = [], N = [], C = [], U = [], I = [], E = [], L = [], K = [], AX = [[1, 0, 0], [0, 1, 0], [0, 0, 1]], CO = { 1: [[0, 0], [1, 0], [1, 1], [0, 1]], '-1': [[0, 0], [0, 1], [1, 1], [1, 0]] }, uv = (i, u, v) => [((i % 8) * 32 + 8 + u * 16) / 256, 1 - ((floor(i / 8) * 32 + 8 + (1 - v) * 16) / 64)];
    for (const [k, t] of V) { const [x, y, z] = k.split(',').map(Number), tf = n ? facesOf(n, t, x, z) : OLDF[t]; for (let a = 0; a < 3; a++) for (const s of [1, -1]) {
      const m = AX[a], b = AX[(a + 1) % 3], c = AX[(a + 2) % 3], ox = x + m[0] * s, oy = y + m[1] * s, oz = z + m[2] * s; if (at(ox, oy, oz)) continue; const o = P.length / 3, side = a === 1 ? (s > 0 ? 1 : 0.7) : a === 0 ? 0.96 : 0.88, e = (d, w) => at(ox + d[0] * w, oy + d[1] * w, oz + d[2] * w) || at(x + d[0] * w, y + d[1] * w, z + d[2] * w) ? 0 : 1, ed = [e(b, -1), e(b, 1), e(c, -1), e(c, 1)];
      for (const [cb, cc] of CO[s]) { const up1 = s > 0 ? 1 : 0; P.push(x + m[0] * up1 + b[0] * cb + c[0] * cc - 0.5, y + m[1] * up1 + b[1] * cb + c[1] * cc, z + m[2] * up1 + b[2] * cb + c[2] * cc - 0.5); N.push(m[0] * s, m[1] * s, m[2] * s); const db = cb ? 1 : -1, dc = cc ? 1 : -1, q = (i, j) => at(ox + b[0] * db * i + c[0] * dc * j, oy + b[1] * db * i + c[1] * dc * j, oz + b[2] * db * i + c[2] * dc * j) ? 1 : 0, g = max([1, 0.84, 0.68, 0.5][q(1, 0) + q(0, 1) + q(1, 1)], t === B.LEAF ? 0.62 : 0) * side; C.push(g, g, g); U.push(...(a === 2 ? uv(tf[a === 1 ? (s > 0 ? 0 : 2) : 1], cb, cc) : uv(tf[a === 1 ? (s > 0 ? 0 : 2) : 1], cc, cb))); E.push(...ed); L.push(cb, cc); K.push(IS.kindOf(t)); }
      I.push(o, o + 1, o + 2, o, o + 2, o + 3); } }
    const g = new T3.BufferGeometry(), A = (k, a, m) => g.setAttribute(k, new T3.Float32BufferAttribute(a, m)); A('position', P, 3); A('normal', N, 3); A('color', C, 3); A('uv', U, 2); A('edge', E, 4); A('cell', L, 2); A('kind', K, 1); g.setIndex(I);
    // plants, on the free tops
    const p = [], nn = [], u = [], w = []; if (n) for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { if (at(x, -1, z) !== B.TURF || at(x, 0, z) || (abs(x - 3) < 2 && abs(z - 2) < 2) || (z < 0 && z > -4 && abs(x) < 3)) continue; const h = hash(x * 3 + 2, z * 7, 13), q = THEME[n].grow(h, hash(z * 5, x * 3 + 1, 17), plants()); if (!q || !q[0]) continue; const S = q[0]; for (let i = 0; i < S.n; i++) { p.push(S.p[i * 3] + x, S.p[i * 3 + 1], S.p[i * 3 + 2] + z); nn.push(0, 1, 0); w.push(S.p[i * 3 + 1] > 0.1 ? q[1] : 0); } u.push(...S.u); }
    const d = new T3.BufferGeometry(); if (p.length) { d.setAttribute('position', new T3.Float32BufferAttribute(p, 3)); d.setAttribute('normal', new T3.Float32BufferAttribute(nn, 3)); d.setAttribute('uv', new T3.Float32BufferAttribute(u, 2)); d.setAttribute('sway', new T3.Float32BufferAttribute(w, 1)); } return [g, p.length ? d : null];
  });
  const plantMat = () => { let m = null; BF.scene.traverse((o) => { if (o.material && o.material.customProgramCacheKey && o.material.customProgramCacheKey() === 'bbplant') m = o.material; }); return m; };
  const deck = (r, cols) => once('deck' + r + cols, () => join([box(r * 2, 2, r * 2, 0, -2, 0, (f, x, y) => f !== 't' ? speck(cols[1], x, y, 0.08) : speck((floor(x / 8) + floor(y / 8)) % 2 ? cols[0] : cols[2], x, y, 0.05))]));
  const stage = {
    thumbYaw: 0.5, sway: { sword: 0.6, kill: 0.35, dance: 0.4 },
    setup(r) {
      r.outputColorSpace = BF.renderer.outputColorSpace; r.toneMapping = BF.renderer.toneMapping; const s = new T3.Scene(), cam = new T3.PerspectiveCamera(30, 1, 0.05, 200); BF.scene.children.forEach((o) => { if (o.isHemisphereLight) s.add(new T3.HemisphereLight(o.color, o.groundColor, o.intensity)); }); const sun = new T3.DirectionalLight('#fff0d2', 0.5); sun.position.set(-0.5, 0.9, 0.8); s.add(sun); S3 = { s, cam, g: null, t: 0, last: 0, sp: Sparks(s), run: null };
    },
    show(k, slot) {
      const p = S3, no = k[slot]; if (p.g) p.s.remove(p.g); if (p.D) p.D.clear(); p.sp.clear(); p.D = p.run = p.air = p.sky = null; p.no = no; p.slot = slot; p.t = 0; p.k = k; const g = p.g = new T3.Group(), t = p.team = GAME.me ? GAME.me.team : 0; p.s.add(g);
      const person = (team, id, o) => { const av = BF.makeAvatar(team, id); av.userData.sword = o.sword || 0; if (o.outfit) av.userData.wear(outfit(o.outfit, team, av.userData.look), LP().mat, LP().hurt); av.traverse((q) => { q.frustumCulled = false; }); return av; }, mine = () => person(t, GAME.S.name, k), floor1 = (r) => g.add(new T3.Mesh(deck(r, ['#7f8fbf', '#4a5688', '#93a3d2']), LP().mat));
      if (slot === 'outfit') { const a = p.av = mine(); BF.setHeld(a, 'blade', TIERS, t); g.add(a); floor1(12); }
      if (slot === 'bed') { g.add(no ? new T3.Mesh(bedGeo(no, t), LP().mat) : new T3.Mesh(plainBed(t).geometry, PK.mat)); floor1(20); }
      if (slot === 'sword') { const q = new T3.Group(), b = BF.itemMesh('blade', TIERS, t, no); b.scale.setScalar(1.9); b.rotation.set(0, PI / 2, 0); b.position.y = -0.42; q.add(b); g.add(q); }
      if (slot === 'kill') { const a = p.av = person((t + 2) % 4, 'Pillow', {}); g.add(a); floor1(24); p.seen = -1; }
      if (slot === 'dance') { p.av = mine(); g.add(p.av); p.D = dancer(g, p.sp); floor1(30); }
      if (slot === 'island') { const [a, b] = miniIsle(no); g.add(new T3.Mesh(a, IS.blockMat)); if (b) g.add(new T3.Mesh(b, plantMat())); const bd = k.bed ? new T3.Mesh(bedGeo(k.bed, t), LP().mat) : new T3.Mesh(plainBed(t).geometry, PK.mat); bd.position.set(0.2, 0, -2); bd.rotation.y = PI; g.add(bd); if (no) { const q = new T3.Mesh(propGeo(no), LP().mat); q.position.set(3, 0, 2); q.rotation.y = 2.4; g.add(q); p.air = airMesh(no, false); p.air.scale.setScalar(0.62); g.add(p.air); if (no === 8) { const l = new T3.Mesh(skyGeo(), skyMat()); l.position.set(0, 5.2, -1.5); l.scale.setScalar(0.62); g.add(l); } } }
    },
    draw(r, slot, yaw, aspect, thumb) {
      const p = S3, c = p.cam, no = p.no; let dt = 1 / 60; if (!thumb) { const n = performance.now(); dt = min(0.05, (n - (p.last || n)) / 1000); p.last = n; } p.t += dt; const t = p.t, wide = min(1, aspect);
      const fit = (fov, d, h, y, turn) => { c.fov = min(86, 2 * Math.atan(Math.tan(fov * PI / 360) / max(0.42, wide)) * 180 / PI); c.aspect = aspect; c.position.set(0, h, d); c.lookAt(0, y, 0); c.updateProjectionMatrix(); p.g.rotation.y = yaw + (turn || 0); };
      if (slot === 'outfit') { const u = p.av.userData, s = sin(t * 1.8); u.body.rotation.set(0, 0, 0); u.head.rotation.set(0, sin(t * 0.7) * 0.18, 0); u.arms[0].rotation.set(0.06 * s, 0, -0.1); u.arms[1].rotation.set(0.3 + 0.05 * s, 0, 0.08); u.blob.visible = false; if (thumb) fit(25, 4.2, 1.75, 1.2, PI - 0.05); else fit(31, 4.6, 1.75, 0.98, PI - 0.1); }
      if (slot === 'bed') fit(thumb ? 27 : 29, 4.6, 2.1, 0.42, PI + 0.55);
      if (slot === 'sword') { fit(thumb ? 31 : 33, 3, 0.2, 0.13, -0.4); p.g.children[0].position.y = thumb ? 0 : sin(t * 1.5) * 0.03; p.g.children[0].rotation.set(0, 0, 0); }
      if (slot === 'kill') { const LEN = 3.1, POP = 0.62, run = (T) => { const u = p.av.userData, m = T % LEN, f = min(1, m / 0.4); p.av.visible = m < POP; p.av.rotation.order = 'YXZ'; p.av.rotation.set(m < POP ? f * f * PI / 2 : 0, PI, 0); p.av.position.set(0, f * f * 0.16, 0); u.blob.visible = false; const red = m > 0.02 && m < POP; if (u.red !== red) u.hurt(u.red = red); const n = floor(T / LEN); if (m >= POP && p.seen !== n) { p.seen = n; if (no) launch(p.sp, no, 0, 0, 0, 4000 + n * 7, false); else plainPuff(p.sp, (p.team + 2) % 4, n); } };
        const AT = [0, 0.3, 0.36, 0.42, 0.36, 0.8, 0.66, 0.8, 0.52, 0.98, 0.85][no]; if (thumb) { p.sp.clear(); p.seen = -1; run(POP); p.sp.tick(AT || 0.3); } else { run(t); p.sp.tick(dt); } fit(thumb ? 38 : 41, no === 9 ? 8.4 : 6.6, 2.1, no === 9 ? 2.0 : 1.15, 0); }
      if (slot === 'dance') { const BEAT = [0, 1.3, 0.5, 0.6, 0.35, 1.5, 2.3, 7.0, 3.3, 5.3, 0.3][no], b = thumb ? BEAT || 0 : t * 2, q = no ? DANCE[no](b) : { arms: [[0, 0, -0.06], [0, 0, 0.06]], legs: [[0, 0], [0, 0]], head: [0, sin(t) * 0.2, 0], body: [0, 0, 0] }; if (thumb && p.D) { p.D.clear(); p.sp.clear(); } pose(p.av, q, 0, 0, 0, PI); p.D.step(q, b, p.team, p.k.bed, 0, 0, 0, PI); p.av.userData.blob.visible = false; if (thumb) p.sp.tick(0.12); else p.sp.tick(dt); fit((thumb ? 27 : 33) + (no === 8 || no === 9 ? 10 : 0), 6.4, 2.0, no === 8 ? 1.65 : no === 9 ? 1.45 : no === 10 || !no ? 1.0 : 1.2, thumb ? -0.35 : -0.5); }
      if (slot === 'island') { if (p.air) p.air.userData.run(thumb ? 5 : t + 5); uSky.value = t; fit(thumb ? 33 : 37, 17, no === 8 ? 5.4 : 7.2, no === 8 ? 2.4 : 0.1, 0.25); IS.uT.value = performance.now() / 1000 % 3600; }
      r.render(p.s, c);
    },
    free() { if (S3 && S3.D) S3.D.clear(); S3 = null; }
  };

  // the game's own puff, for the preview of the plain one
  const plainPuff = (S, t, n) => { const r = rng(300 + n); for (let i = 0; i < 34; i++) { const a = r() * TAU, v = 1 + r() * 2.4, u = 1.4 + r() * 2.6, s = 0.08 + r() * 0.08, q = i < 16 ? TEAMS[t].col : '#fff6ea'; S.add('box', 0, 0.5, 0, 0.5 + r() * 0.35, 0, (k, T) => [cos(a) * v * T, max(-0.45, u * T - 5 * T * T), sin(a) * v * T, s * (1 - k * 0.6), 0, a, 0, q]); } };

  // ---------------------------------------------------------------- words
  const DESC = {
    outfit: ['A wide hat, a neckerchief and a pocket for everything.', 'Denim, a full tool belt and a hard hat with a lamp.', 'Boots, a big pack and a rolled-up blanket on top.', 'A bear, from the ears on the hood down to the tail.', 'Goggles, a leather jacket and a scarf in the wind.', 'A white jump suit with mittens and boots like cloud, and a parachute.', 'A cooking pot for a helmet, a blanket for a cape and a wooden spoon.', 'A bush hat with a feather, binoculars and a cape made of leaves.', 'Crystals grew on it, and they glow in your team’s colour.', 'A rain cape, and a small thundercloud that follows you.', 'A long coat, a three-cornered hat and a parrot.', 'A robe cut from the night sky, and a hat that has given up standing.', 'Flames from collar to boots, and wings folded behind you.', 'The northern lights move down the cloak. The antlers are light.', 'A winged golden helm, a plume, and your team’s sign on the front.'],
    bed: ['Canvas on crossed legs, a sleeping bag and a lantern.', 'Two bales and a blanket. It pricks a bit.', 'No bed at all. Only pillows.', 'Big stitches, and the yarn that was left over.', 'Puffs of cloud under a quilt the colour of your team.', 'A checked cloth on the grass, with lunch still on it.', 'Cushions for walls, a blanket for a roof, lights and a flag.', 'Striped posts, a wafer frame and icing with sprinkles.', 'Twigs, two eggs and a small bird that watches you sleep.', 'Crystals grew at the corners and met over the pillow.', 'Four turned posts, gold scallops and curtains tied back.', 'An arch of six colours over a cloud, and stars on the quilt.'],
    sword: ['Cut from a branch. Two leaves are still on it.', 'Chipped stone with moss in the cracks.', 'Long, thin and very straight.', 'Three joints of bamboo and a few leaves.', 'A curved copper blade with a green edge of age.', 'Cut like a gem, and it catches the light.', 'Peppermint stripes with a hook at the end.', 'Ice that never melts, with frost growing off it.', 'Dark steel with fire running through the cracks.', 'Lightning, held in place by a small grey cloud.', 'A piece of the night, with a planet going round it.', 'Every colour, from the tip to the guard, and all of them glow.'],
    kill: ['Grey smoke rolls up and a ring runs out.', 'A pillow bursts, and the feathers take their time.', 'White, gold and pink, all round.', 'Eight stars out and eight stars up.', 'Forty leaves wind up into the air.', 'Six colours arch over and run out the way they came.', 'Seven balloons go up. None of them make it.', 'It falls from high up and leaves a blue ring.', 'Three rockets, three colours.', 'A column of glitter that spins, then lets go.'],
    dance: ['Square steps and arms like levers.', 'Up, up and up again, both hands high.', 'Two left, two right, and a clap.', 'Hammer, hammer, saw, saw.', 'Long, floating jumps with a puff at every landing.', 'Four times round, then one finger to the sky.', 'You brought your own drum.', 'Crouch, shake, and off you go.', 'Higher and higher on your own bed, and then right over.', 'Every stomp sends a ring of colour across the floor.'],
    island: ['Clover, daisies, wild flowers and a beehive.', 'Sand with shells in it, and gulls overhead.', 'Deep snow, a white pine and somebody with a carrot nose.', 'Red and gold leaves, falling all day.', 'Pink icing over sponge and chocolate, with a candy-floss tree.', 'Red rock in bands, cactus and sand on the wind.', 'The bottom of the sea: coral, bubbles and a school of fish.', 'Glowing moss and flowers under the northern lights.']
  };
  const ES = {
    'Outfits': 'Trajes', 'Pajamas': 'Pijama', 'Your team’s pajamas and nightcap.': 'El pijama y el gorro de dormir de tu equipo.', 'Beds': 'Camas', 'Your team’s bed': 'La cama de tu equipo', 'Wood, white sheets and your team’s quilt.': 'Madera, sábanas blancas y la colcha de tu equipo.', 'Swords': 'Espadas', 'The game’s blade': 'La espada del juego', 'Stick, flint, steel or moonstone, as you buy them.': 'Palo, sílex, acero o piedra lunar, según la compres.', 'Bonks': 'Golpes', 'A puff': 'Una nubecita', 'A puff in their team’s colour.': 'Una nubecita del color de su equipo.', 'Dances': 'Bailes', 'No dance': 'Sin baile', 'Straight to the results.': 'Directo a los resultados.', 'Islands': 'Islas', 'Green island': 'Isla verde', 'Grass, flowers and one tree.': 'Césped, flores y un árbol.',
    'Camp Counselor': 'Monitor de campamento', 'Builder Overalls': 'Overol de constructor', 'Hiking Gear': 'Equipo de senderismo', 'Cozy Pajamas': 'Pijama calentito', 'Sky Pilot': 'Piloto del cielo', 'Cloud Jumper': 'Saltanubes', 'Tin Helmet Hero': 'Héroe de hojalata', 'Jungle Scout': 'Explorador de la selva', 'Crystal Guard': 'Guardián de cristal', 'Storm Rider': 'Jinete de tormentas', 'Cove Captain': 'Capitán de la cala', 'Cosmic Wizard': 'Mago cósmico', 'Phoenix Wings': 'Alas de fénix', 'Aurora Guardian': 'Guardián de la aurora', 'Skyforged Champion': 'Campeón forjado en el cielo',
    'Camp Cot': 'Catre de campamento', 'Hay Bale': 'Paca de heno', 'Pillow Pile': 'Montón de almohadas', 'Plain Wool': 'Lana sencilla', 'Cloud Mattress': 'Colchón de nubes', 'Picnic Blanket': 'Mantel de pícnic', 'Pillow Fort': 'Fuerte de almohadas', 'Candy Bed': 'Cama de caramelo', 'Treehouse Nest': 'Nido en el árbol', 'Crystal Canopy': 'Dosel de cristal', 'Royal Four Poster': 'Cama real de cuatro postes', 'Rainbow Dream Bed': 'Cama del sueño arcoíris',
    'Oak Blade': 'Espada de roble', 'Stone Edge': 'Filo de piedra', 'Iron Pin': 'Aguja de hierro', 'Bamboo Blade': 'Espada de bambú', 'Copper Saber': 'Sable de cobre', 'Emerald Edge': 'Filo esmeralda', 'Candy Cane Blade': 'Espada de bastón de caramelo', 'Ice Crystal Blade': 'Espada de cristal de hielo', 'Ember Edge': 'Filo de brasas', 'Storm Cloud Blade': 'Espada de tormenta', 'Cosmic Edge': 'Filo cósmico', 'Rainbow Prism Blade': 'Espada prisma arcoíris',
    'Puff of Smoke': 'Nube de humo', 'Soft Poof': 'Estallido de plumas', 'Sparkle Pop': 'Chispas', 'Star Burst': 'Estallido de estrellas', 'Leaf Swirl': 'Remolino de hojas', 'Rainbow Ribbon': 'Cinta arcoíris', 'Balloon Burst': 'Globos que estallan', 'Comet Crash': 'Choque de cometa', 'Skyfall Fireworks': 'Fuegos artificiales', 'Glitter Storm': 'Tormenta de brillantina',
    'Block Shuffle': 'Paso de bloques', 'Happy Hop': 'Saltito feliz', 'Side Step': 'Paso lateral', 'Builder Boogie': 'Boogie del constructor', 'Cloud Hop': 'Salto de nube', 'Sky Spin': 'Giro al cielo', 'Drum Roll Dance': 'Redoble de tambor', 'Rocket Twirl': 'Giro cohete', 'Bed Bounce': 'Rebote en la cama', 'Rainbow Stomp': 'Pisotón arcoíris',
    'Grassy Meadow': 'Prado florido', 'Sandy Shore': 'Orilla de arena', 'Snowy Peak': 'Pico nevado', 'Autumn Grove': 'Bosque de otoño', 'Candy Cloud': 'Nube de caramelo', 'Desert Mesa': 'Meseta del desierto', 'Crystal Reef': 'Arrecife de cristal', 'Aurora Skies': 'Cielos de aurora'
  };
  const ESD = {
    outfit: ['Un sombrero ancho, un pañuelo y un bolsillo para cada cosa.', 'Mezclilla, un cinturón con herramientas y un casco con lámpara.', 'Botas, una mochila grande y una manta enrollada encima.', 'Un oso, desde las orejas de la capucha hasta la cola.', 'Gafas, chaqueta de cuero y una bufanda al viento.', 'Un traje blanco con guantes y botas de nube, y un paracaídas.', 'Una olla por casco, una manta por capa y una cuchara de madera.', 'Un sombrero con pluma, binoculares y una capa de hojas.', 'Le crecieron cristales, y brillan del color de tu equipo.', 'Una capa de lluvia y una pequeña tormenta que te sigue.', 'Un abrigo largo, un sombrero de tres picos y un loro.', 'Una túnica hecha de noche y un sombrero que ya no se tiene en pie.', 'Llamas del cuello a las botas y alas plegadas a la espalda.', 'La aurora baja por la capa. Las astas son de luz.', 'Un casco dorado con alas, un penacho y el signo de tu equipo delante.'],
    bed: ['Lona sobre patas cruzadas, un saco de dormir y un farol.', 'Dos pacas y una manta. Pincha un poco.', 'No hay cama. Solo almohadas.', 'Puntos grandes y el ovillo que sobró.', 'Bolas de nube bajo una colcha del color de tu equipo.', 'Un mantel a cuadros sobre el césped, con el almuerzo puesto.', 'Paredes de cojines, techo de manta, luces y una bandera.', 'Postes a rayas, un marco de barquillo y glaseado con chispas.', 'Ramitas, dos huevos y un pajarito que te mira dormir.', 'Crecieron cristales en las esquinas y se juntaron sobre la almohada.', 'Cuatro postes torneados, ondas de oro y cortinas recogidas.', 'Un arco de seis colores sobre una nube y estrellas en la colcha.'],
    sword: ['Cortada de una rama. Aún le quedan dos hojas.', 'Piedra tallada con musgo en las grietas.', 'Larga, fina y muy recta.', 'Tres nudos de bambú y unas hojas.', 'Una hoja curva de cobre con el borde verde de los años.', 'Tallada como una gema, y atrapa la luz.', 'Rayas de menta con un gancho en la punta.', 'Hielo que nunca se derrite, con escarcha alrededor.', 'Acero oscuro con fuego en las grietas.', 'Un rayo sujeto por una nubecita gris.', 'Un trozo de noche con un planeta que le da vueltas.', 'Todos los colores, de la punta a la guarda, y todos brillan.'],
    kill: ['Sube humo gris y un anillo se abre.', 'Estalla una almohada, y las plumas no tienen prisa.', 'Blanco, dorado y rosa, por todos lados.', 'Ocho estrellas hacia fuera y ocho hacia arriba.', 'Cuarenta hojas suben en espiral.', 'Seis colores hacen un arco y se van por donde vinieron.', 'Suben siete globos. Ninguno llega.', 'Cae desde muy alto y deja un anillo azul.', 'Tres cohetes, tres colores.', 'Una columna de brillantina que gira y se suelta.'],
    dance: ['Pasos cuadrados y brazos como palancas.', 'Arriba, arriba y otra vez arriba, con las manos en alto.', 'Dos a la izquierda, dos a la derecha y una palmada.', 'Martillo, martillo, sierra, sierra.', 'Saltos largos que flotan, con una nubecita al caer.', 'Cuatro vueltas y un dedo al cielo.', 'Te trajiste tu propio tambor.', 'Agacharse, temblar y despegar.', 'Cada vez más alto en tu propia cama, y al final una voltereta.', 'Cada pisotón manda un aro de color por el suelo.'],
    island: ['Tréboles, margaritas, flores silvestres y una colmena.', 'Arena con conchas y gaviotas por encima.', 'Nieve profunda, un pino blanco y alguien con nariz de zanahoria.', 'Hojas rojas y doradas que caen todo el día.', 'Glaseado rosa sobre bizcocho y chocolate, con un árbol de algodón de azúcar.', 'Roca roja a franjas, cactus y arena en el viento.', 'El fondo del mar: coral, burbujas y un banco de peces.', 'Musgo y flores que brillan bajo la aurora.']
  };
  for (const s in DESC) DESC[s].forEach((d, i) => { ES[d] = ESD[s][i]; });

  const kit = BackRoomLockerKit.create({
    game: 'bunkfall', store: 'bunkfall:locker', THREE: () => T3, stage, desc: DESC, es: ES, changed() { if (KIT) GAME.again(); },
    slots: [
      { id: 'outfit', key: 'o', label: 'Outfits', plain: 'Pajamas', plainDesc: 'Your team’s pajamas and nightcap.' },
      { id: 'bed', key: 'b', label: 'Beds', plain: 'Your team’s bed', plainDesc: 'Wood, white sheets and your team’s quilt.' },
      { id: 'sword', key: 's', label: 'Swords', plain: 'The game’s blade', plainDesc: 'Stick, flint, steel or moonstone, as you buy them.' },
      { id: 'kill', key: 'k', label: 'Bonks', plain: 'A puff', plainDesc: 'A puff in their team’s colour.' },
      { id: 'dance', key: 'd', label: 'Dances', plain: 'No dance', plainDesc: 'Straight to the results.' },
      { id: 'island', key: 'i', label: 'Islands', plain: 'Green island', plainDesc: 'Grass, flowers and one tree.' }
    ],
    theme: { title: "'Fredoka','Nunito',system-ui,sans-serif", font: "'Nunito',system-ui,-apple-system,'Segoe UI',sans-serif", bg: 'rgba(28,24,56,.82)', panel: '#fff6ea', tile: '#ffffff', ink: '#1c1838', dim: '#5c5478', line: 'rgba(28,24,56,.22)', acc: '#ff6f5e', 'acc-ink': '#1c1838', r: '14px', stage: 'linear-gradient(#5a9fe6,#a9d4f4 62%,#d6ebf8)' },
    button(open) { const m = document.getElementById('sMenu'), b = document.createElement('button'), at = document.getElementById('bHow') || m.querySelector('.btn:last-of-type'); b.type = 'button'; b.id = 'lockBtn'; b.className = 'btn'; b.textContent = 'Locker'; b.addEventListener('click', open); at.after(b); const st = document.createElement('style'); st.textContent = '#lockBtn{flex:1 1 0}@media (max-width:480px){#bOnline,#bHow{flex:1 1 40%!important}#lockBtn{flex:1 1 60%}}'; document.head.appendChild(st); return b; }
  });
  KIT = kit; LK.wire = () => KIT.wire(); if (KIT.wire()) GAME.again(); if (navigator.webdriver) { LK.kit = kit; LK.__t = { stageAt, Sparks, launch, DANCE, KO, BED, OUT, SWORD, THEME, stage, LP }; }
})();
