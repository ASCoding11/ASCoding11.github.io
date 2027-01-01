/*
 * Powder Flip: the core. The mountain, the skiing, the tricks and the score, with no page, clock, drawing or Math.random in it,
 * so node can run it (tests/core.test.js). The game (game.js) steps it 120 times a second and draws what it says.
 *
 *   const M = new PF.Mountain(seed, { first: true });   the mountain, laid down a module at a time as you go
 *   const S = PF.newRun(M);                              a run on it
 *   PF.step(S, { x: -1..1, y: -1..1, j: bool });         one step of PF.DT; x steers or spins, y: + up arrow (tuck, front flip),
 *                                                        - down arrow (brake, backflip), j the one button (tuck and load, let go
 *                                                        to jump, hold in the air to grab)
 *   S.ev                                                 what happened this step, for sounds, words and particles
 *
 * Units are metres and seconds. d is the way down the mountain, x is across it (+ is the skier's right), y is up.
 * heading h is 0 straight down and + to the right.
 */
(function (root) {
  'use strict';
  // ---------- the same sums in every browser ----------
  // browsers round sin, exp and the like differently in the last digit, and over a whole run that grows into another fall and another
  // score. A daily run is ridden again in other people's browsers before its score is shown, so here these are made from + - * / and
  // sqrt alone, which all browsers work out alike. (Everything in this file says Math and gets these.)
  const Math = (() => {
    const N = root.Math, fl = N.floor, sq = N.sqrt, M = {}; for (const k of ['PI', 'abs', 'floor', 'imul', 'max', 'min', 'round', 'sign', 'sqrt']) M[k] = N[k];
    const Q1 = 1.57079632673412561417, Q2 = 6.07710050650619224932e-11, LH = 6.93147180369123816490e-1, LL = 1.90821492927058770002e-10;
    const ks = (x) => { const z = x * x; return x + x * z * (-1.66666666666666324348e-1 + z * (8.33333333332248946124e-3 + z * (-1.98412698298579493134e-4 + z * (2.75573137070700676789e-6 + z * (-2.50507602534068634195e-8 + z * 1.58969099521155010221e-10))))); };
    const kc = (x) => { const z = x * x; return 1 - 0.5 * z + z * z * (4.16666666666666019037e-2 + z * (-1.38888888888741095749e-3 + z * (2.48015872894767294178e-5 + z * (-2.75573143513906633035e-7 + z * (2.08757232129817482790e-9 + z * -1.13596475577881948265e-11))))); };
    const turn = (x, o) => { const k = fl(x / (Q1 + Q2) + 0.5), y = x - k * Q1 - k * Q2, q = (((k + o) % 4) + 4) % 4, v = q % 2 ? kc(y) : ks(y); return q > 1 ? -v : v; };
    M.sin = (x) => turn(x, 0); M.cos = (x) => turn(x, 1);
    M.atan = (x) => {
      const a = x < 0 ? -x : x; let b = 0, y = a; if (!(a <= 1e18)) { if (a !== a) return a; b = M.PI / 2; y = 0; } else if (a > 2.4375) { b = M.PI / 2; y = -1 / a; } else if (a > 0.4375) { b = M.PI / 4; y = (a - 1) / (a + 1); }
      const z = y * y, s = z * (3.33333333333329318027e-1 + z * (-1.99999999998764832476e-1 + z * (1.42857142725034663711e-1 + z * (-1.11111104054623557880e-1 + z * (9.09088713343650656196e-2 + z * (-7.69187620504482999495e-2 + z * (6.66107313738753120669e-2 + z * (-5.83357013379057348645e-2 + z * (4.97687799461593236017e-2 + z * (-3.65315727442169155270e-2 + z * 1.62858201153657823623e-2)))))))))), r = b + (y - y * s); return x < 0 ? -r : r;
    };
    M.atan2 = (y, x) => x > 0 ? M.atan(y / x) : x < 0 ? M.atan(y / x) + (y < 0 ? -M.PI : M.PI) : y > 0 ? M.PI / 2 : y < 0 ? -M.PI / 2 : 0;
    M.hypot = (x, y) => sq(x * x + y * y);
    M.exp = (x) => { const k = fl(x / (LH + LL) + 0.5), h = x - k * LH, l = k * LL, r = h - l, z = r * r, c = r - z * (1.66666666666666019037e-1 + z * (-2.77777777770155933842e-3 + z * (6.61375632143793436117e-5 + z * (-1.65339022054652515390e-6 + z * 4.13813679705723846039e-8)))); let y = 1 - ((l - r * c / (2 - c)) - h); for (let i = k; i > 0 && y < 1e300; i--) y *= 2; for (let i = k; i < 0 && y > 0; i++) y *= 0.5; return y; };
    const log = (x) => { let k = 0; while (x < 0.7071067811865476) { x *= 2; k--; } while (x > 1.4142135623730951) { x *= 0.5; k++; } const f = x - 1, s = f / (2 + f), z = s * s; return k * LH + (k * LL + 2 * s + s * z * (6.666666666666735130e-1 + z * (3.999999999940941908e-1 + z * (2.857142874366239149e-1 + z * (2.222219843214978396e-1 + z * (1.818357216161805012e-1 + z * (1.531383769920937332e-1 + z * 1.479819860511658591e-1))))))); };
    M.pow = (x, y) => x > 0 ? M.exp(y * log(x)) : 0; // (only ever asked for 0 to 1 here)
    return M;
  })();
  const PF = {}, PI = Math.PI, TAU = PI * 2, DEG = 180 / PI;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (a) => { a = (a + PI) % TAU; if (a < 0) a += TAU; return a - PI; };
  function rng(seed) { let s = seed >>> 0 || 1; return () => { s = (s + 0x6D2B79F5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
  function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  Object.assign(PF, { clamp, lerp, smooth, wrap, rng, hashStr, DEG });

  // ---------- numbers to tune ----------
  const G = 9.81, DT = 1 / 120;
  const P = PF.P = {
    MU: 0.035, MU_ICE: 0.008, K: 0.0052, K_TUCK: 0.0031, GA: 12.2,     // friction, and air drag standing and tucked
    TURN: 2.15, TURN_V: 24, GRIP: 7.5, GRIP_ICE: 2.6, SKID: 0.62, // carving
    POP: 2.5, POP_LOAD: 1.4, POP_LIP: 0.9, LOAD_T: 0.4,       // the jump: a tap, a full load, right at the lip
    SPIN: 510 / DEG, FLIP: 430 / DEG, ROT_IN: 5.5, ROT_OUT: 6.5, // turning in the air
    CLEAN_F: 24 / DEG, CLEAN_S: 27 / DEG, CRASH_F: 58 / DEG, CRASH_S: 62 / DEG,
    COMBO: 5.5, MULT_MAX: 10
  };
  PF.DT = DT; PF.G = G;

  // ---------- the places, in the order you ski them ----------
  // grade: how steep; w: half the width; bk: how the sides rise; rd: 1 where they fall away instead; rough: bumps in the snow
  const PLACES = PF.PLACES = [
    { id: 'ridge', n: 'Sunrise Ridge', len: 470, grade: 0.34, w: 22, bk: 0.5, rd: 0.7, rough: 0.6, ice: 0 },
    { id: 'bowl', n: 'Powder Bowls', len: 640, grade: 0.36, w: 34, bk: 0.72, rd: 0, rough: 1.0, ice: 0 },
    { id: 'pines', n: 'Whisper Pines', len: 640, grade: 0.34, w: 27, bk: 0.42, rd: 0, rough: 0.8, ice: 0 },
    { id: 'lake', n: 'Glass Lake', len: 380, grade: 0.17, w: 34, bk: 0.4, rd: 0, rough: 0.05, ice: 1 },
    { id: 'cave', n: 'Blue Cave', len: 420, grade: 0.30, w: 19, bk: 1.5, rd: 0, rough: 0.35, ice: 0.35 },
    { id: 'village', n: 'Lantern Village', len: 640, grade: 0.37, w: 27, bk: 0.4, rd: 0, rough: 0.35, ice: 0 },
    { id: 'night', n: 'Northern Lights', len: 660, grade: 0.38, w: 30, bk: 0.6, rd: 0, rough: 0.8, ice: 0 }
  ];
  // what each place can lay down, and how often
  const MIX = {
    ridge: { kick: 4, roll: 3, drop: 2, weave: 2, twin: 2 },
    bowl: { kick: 4, roll: 3, drop: 3, weave: 2, twin: 3, split: 2 },
    pines: { kick: 3, log: 4, weave: 4, split: 3, twin: 2 },
    lake: { ridge: 4, gap: 3, weave: 2, rail: 2 },
    cave: { kick: 3, rail: 3, weave: 3, roll: 2 },
    village: { roof: 5, rail: 4, kick: 3, twin: 2 },
    night: { kick: 4, twin: 3, drop: 3, split: 2, log: 2, gap: 2 }
  };
  const KICK = PF.KICK = { // length, height, width, metres kept clear to land in
    s: { L: 7, H: 1.75, w: 6.5, land: 74 }, m: { L: 10, H: 3.3, w: 7.5, land: 116 }, l: { L: 14, H: 5.0, w: 9, land: 160 }
  };

  const FREE = PF.FREE = 160;

  class Mountain {
    constructor(seed, o) {
      this.seed = seed >>> 0; this.o = o || {}; this.r = rng(this.seed); this.n0 = (this.seed * 7919) & 0xffff;
      this.Y = [0]; this.gr = [0.34]; this.C = [0]; this.W = [14]; this.L = [0];       // per metre: height, grade, centre, half width, the safe line
      this.bk = [1.35]; this.rd = [0]; this.ro = [0]; this.ice = [0]; this.cv = [0];  // sides, ridge, bumps, ice, cave
      this.mods = []; this.places = []; this.feats = []; this.bf = []; this.solids = []; this.bs = []; this.zones = []; this.bells = [];
      this.end = 0; this.safe = 0; this.pi = -1; this.pEnd = 0; this.off = 0; this.offT = 0; this.kn = 0;
      const r = this.r; this.ph = [r() * TAU, r() * TAU, r() * TAU]; this.amp = [15 + r() * 9, 5 + r() * 4];
      this.sfK = 0; this.sfF = null;
      this.ensure(400);
    }
    diff(d) { return this.o.first && d < 900 ? 0 : clamp((d - 250) / 5200, 0, 1); }
    ensure(d) { if (!this.gh) while (this.safe < d) this.work(1e9); }
    // nobody can steer in the air, and two bounces in a row can carry you past any landing strip. So two skiers who only follow the
    // safe line, one relaxed and one in a tuck, ride everything first, and what they're carried into is taken away before anyone sees it:
    // a tree or rock on the spot; for a cabin or a crevasse both ride the stretch again without it.
    // The game calls work() with a small number every frame, so the riding never makes a hitch; the mountain comes out the same either way
    work(n) {
      const to = this.end - 70; if (this.safe >= to) return this.addModule();
      this.gh = true; this.gs = this.gs || [0, 1].map((k) => { const S = PF.newRun(this); S.ghost = k + 1; return S; });
      this.g0 = this.g0 || this.gs.map(copyRun); // where they stood when this stretch began
      for (const S of this.gs) while (S.d < to && n-- > 0) {
        const I = PF.bot(S, 0); if (S.ghost > 1 && !S.rail) I.j = S.g || S.ld.t > 0.35; PF.step(S, I);
        if (S.over && S.hitF) { this.remove(S.hitF); this.gs = this.g0.map(copyRun); this.gh = false; return; }
        if (S.over) { S.over = false; S.d += 24; S.x = this.at(this.L, S.d); S.y = this.surface(S.x, S.d); S.g = true; S.v = 14; S.h = S.va = this.dirAt(S.d); S.rail = null; S.spin = S.flip = S.vy = 0; }
      }
      this.gh = false; if (this.gs[0].d >= to && this.gs[1].d >= to) { this.safe = to; this.g0 = null; }
    }
    remove(f) { const cut = (q) => { const i = q ? q.indexOf(f) : -1; if (i >= 0) q.splice(i, 1); }; cut(this.feats); this.bf.forEach(cut); }

    // ---- laying the mountain down ----
    addModule() {
      const r = this.r, d0 = this.end, D = this.diff(d0);
      if (d0 >= this.pEnd) { this.pi++; const p = PLACES[this.pi % 7]; this.pEnd = d0 + p.len * (this.pi >= 7 ? 0.85 : 1); this.places.push({ i: this.pi % 7, d0, lap: Math.floor(this.pi / 7) }); this.used = {}; this.count = 0; }
      const pl = PLACES[this.pi % 7], mix = MIX[pl.id];
      let kind;
      if (d0 === 0) kind = 'start';
      else if (this.o.first && this.kn < 3) kind = ['kick', 'roll', 'kick'][this.kn++];
      else {
        let sum = 0; const w = {}; for (const k in mix) { w[k] = mix[k] / (1 + 2.5 * (this.used[k] || 0)); if (k === this.last) w[k] *= 0.25; sum += w[k]; }
        let q = r() * sum; for (const k in w) { q -= w[k]; if (q <= 0) { kind = k; break; } } kind = kind || 'kick';
        if (this.count > 0 && this.last === 'weave' && kind === 'weave') kind = 'kick';
      }
      this.used[kind] = (this.used[kind] || 0) + 1; this.last = kind; this.count++;
      const m = { k: kind, d0, pl: this.pi % 7 }; this.mods.push(m);
      this['m_' + kind](m, d0, D, pl);
      m.d1 = this.end;
      this.scatter(m, D, pl);
    }
    // extend the ground: len metres at a grade (relative to the place's own), the safe line easing to off
    lay(len, dg, off, pl) {
      const D = this.diff(this.end), g1 = Math.max(0.1, pl.grade * (this.o.first && this.end < 700 ? 0.85 : 1) + D * 0.075 * (pl.id === 'lake' ? 0.4 : 1) + dg);
      const w1 = pl.w * lerp(1, 0.84, D), n = Math.round(len);
      if (off != null) this.offT = clamp(off, -w1 + 7, w1 - 7);
      let i = this.end, v = this.lv || 0;
      for (let k = 0; k < n; k++) {
        const g0 = this.gr[i], g = g0 + clamp((g1 - g0) * 0.075, -0.012, 0.012); i++;
        this.gr[i] = g; this.Y[i] = this.Y[i - 1] - (g0 + g) / 2;
        const e = smooth(60, 420, i), s = this.ph;
        this.C[i] = e * (this.amp[0] * Math.sin(i * TAU / 760 + s[0]) + this.amp[1] * Math.sin(i * TAU / 410 + s[1]) - 0);
        const t = 0.03, f = (a, b) => a + (b - a) * t;
        this.W[i] = f(this.W[i - 1], w1); this.bk[i] = f(this.bk[i - 1], pl.bk); this.rd[i] = f(this.rd[i - 1], pl.rd); this.ro[i] = f(this.ro[i - 1], pl.rough); this.ice[i] = this.ice[i - 1] + (pl.ice - this.ice[i - 1]) * 0.09;
        this.cv[i] = f(this.cv[i - 1], pl.id === 'cave' ? 1 : 0);
        // the safe line: a soft spring, never sharper than a gentle carve
        v += ((this.offT - this.off) * 0.0022 - v * 0.085); v = clamp(v, -0.26, 0.26); this.off += v; this.L[i] = this.C[i] + this.off;
      }
      this.lv = v; this.end = i;
    }
    put(f) { this.feats.push(f); const a = Math.floor((f.d - (f.back || 0) - 2) / 32), b = Math.floor((f.d + (f.fwd || 0) + 2) / 32); for (let i = Math.max(0, a); i <= b; i++) (this.bf[i] = this.bf[i] || []).push(f); return f; }
    solid(o) { this.solids.push(o); const i = Math.max(0, Math.floor(o.d / 16)); (this.bs[i] = this.bs[i] || []).push(o); return o; }
    dirAt(d) { const i = clamp(Math.round(d), 1, this.end - 1), a = Math.max(0, i - 6), b = Math.min(this.end, i + 6); return Math.atan((this.L[b] - this.L[a]) / (b - a)); }
    clear(x, d, a, len, w0, k) { this.zones.push({ x, d, s: Math.sin(a), c: Math.cos(a), len, w0, k }); }
    // a built kicker whose lip is at (x, d); where it throws you is kept clear
    kicker(x, d, size, o) {
      const q = KICK[size], a = o && o.a != null ? o.a : this.dirAt(d);
      const f = this.put(Object.assign({ t: 'k', size, x, d, a, s: Math.sin(a), c: Math.cos(a), L: q.L, H: q.H, w: q.w, back: q.L + 6, fwd: 6 }, o));
      this.clear(x - f.s * 34, d - f.c * 34, a, 34, q.w / 2 + 2.2, 0); this.clear(x, d, a, q.land + (o && o.far || 0), q.w / 2 + 2.5, 0.075);
      return f;
    }
    bell(k, at) { // a bell hung over a kicker's flight: only a real jump reaches it
      const l = at || (k.size === 'l' ? 34 : 24), d = k.d + l * k.c, x = k.x + l * k.s; this.need = 1;
      this.bells.push({ x, d, a: k.a, y: null, k, l }); return this.bells[this.bells.length - 1];
    }
    size(D, up) { const q = this.r() + (up || 0); return q < lerp(0.42, 0.12, D) ? 's' : q < lerp(0.93, 0.62, D) ? 'm' : 'l'; }

    // the start: a steep chute between high sides, opening onto the ridge. Nothing to hit for the first FREE metres, however you steer
    m_start(m, d0, D, pl) { this.lay(112, 0, 0, Object.assign({}, pl, { w: 14, bk: 1.35, rd: 0, rough: 0.6, grade: 0.52 })); this.lay(38, -0.02, 0, pl); m.free = 1; }
    m_kick(m, d0, D, pl) {
      const r = this.r, first = this.o.first && d0 < 700, sz = first ? 's' : this.size(D, pl.id === 'cave' ? -0.3 : 0), q = KICK[sz], off = first ? 0 : (r() - 0.5) * 22;
      this.lay(34 + q.L, -0.04, off, pl); const d = this.end; this.lay(12, -0.02, null, pl); this.lay(q.land - 34, sz === 's' ? 0.07 : 0.12, null, pl); this.lay(26, 0, null, pl);
      const k = this.kicker(this.L[d], d, sz); if (!first && sz !== 's' && r() < 0.3 && pl.id !== 'cave') this.bell(k);
      m.dens = 0.7;
    }
    m_twin(m, d0, D, pl) { // two kickers side by side: the big one asks more
      const r = this.r, sg = r() < 0.5 ? -1 : 1, hi = D > 0.35 && r() < 0.55 ? 'l' : 'm', lo = hi === 'l' ? 'm' : 's';
      this.lay(52, -0.04, sg * 8, pl); const d = this.end; this.lay(12, -0.02, null, pl); this.lay(KICK[hi].land - 34, 0.12, null, pl); this.lay(24, 0, null, pl);
      const a = Math.atan((this.C[d + 6] - this.C[d - 6]) / 12), x = this.L[d];
      this.kicker(x, d, lo); const k = this.kicker(x - sg * (KICK[hi].w / 2 + KICK[lo].w / 2 + 4.5), d + 4, hi, { a: a - sg * 0.03 }); if (r() < 0.5) this.bell(k);
      m.dens = 0.5;
    }
    m_roll(m, d0, D, pl) { // two or three natural rolls: small air, quick tricks
      const r = this.r, n = 2 + (r() < 0.5 ? 1 : 0); this.lay(24, 0, (r() - 0.5) * 20, pl);
      for (let i = 0; i < n; i++) {
        const d = this.end + 14, H = lerp(1.35, 1.9, r()) * lerp(1, 1.15, D); this.lay(46, 0.03, null, pl);
        this.put({ t: 'w', x: this.L[d], d, a: 0, L: 13, H, w: 13 + r() * 6, back: 14, fwd: 14 }); this.clear(this.L[d], d, this.dirAt(d), 64, 6.5, 0.08);
      }
      this.lay(20, 0, null, pl); m.dens = 0.7;
    }
    m_drop(m, d0, D, pl) { // a wind lip you float off
      const r = this.r, H = lerp(2.6, 4.6, r()) * lerp(0.9, 1.25, D); this.lay(44, -0.05, (r() - 0.5) * 24, pl); const d = this.end;
      this.lay(76, 0.11, null, pl); this.lay(20, 0, null, pl);
      this.put({ t: 'c', x: this.L[d], d, a: 0, H, w: 11 + r() * 7, back: 24, fwd: 74 }); this.clear(this.L[d], d, this.dirAt(d), 140, 7.5, 0.08); m.dens = 0.7;
    }
    m_weave(m, d0, D, pl) { // trees or rocks to carve through
      const r = this.r, n = 2 + (r() < 0.5 ? 1 : 0); let s = r() < 0.5 ? -1 : 1; for (let i = 0; i < n; i++) { this.lay(44, 0, s * lerp(7, 13, r()), pl); s = -s; } m.dens = 1.5;
    }
    m_split(m, d0, D, pl) { // an island of trees or rocks: the easy way round, or the side with the jump
      const r = this.r, sg = r() < 0.5 ? -1 : 1, sz = this.size(D, 0.15);
      this.lay(46, 0, sg * 13, pl); const a = this.end; this.lay(20, -0.03, null, pl); const d = this.end; this.lay(KICK[sz].land - 20, 0.1, null, pl); this.lay(30, 0, null, pl);
      const x = this.L[d] - sg * (KICK[sz].w / 2 + 13), k = this.kicker(x, d, sz, { a: Math.atan((this.C[d + 8] - this.C[d - 8]) / 16) + sg * 0.05 }); if (r() < 0.75) this.bell(k);
      this.isl = sg; this.island(a + 2, d + 10, D, pl); m.dens = 0.6;
    }
    island(a, b, D, pl) { for (let d = a; d < b; d += 4.6) { const x = this.L[Math.round(d)] - this.isl * 8.5 + (this.r() - 0.5) * 3; this.tryObj(x, d + this.r() * 2, pl, 3.6); } }
    m_log(m, d0, D, pl) { this.rails(m, D, pl, 'log', 1 + (this.r() < 0.3 + D * 0.4 ? 1 : 0)); }
    m_rail(m, d0, D, pl) { this.rails(m, D, pl, pl.id === 'cave' || pl.id === 'lake' ? 'ice' : 'rail', 1 + (this.r() < 0.4 + D * 0.4 ? 1 : 0)); }
    rails(m, D, pl, kind, n) {
      const r = this.r; let s = r() < 0.5 ? -1 : 1;
      for (let i = 0; i < n; i++) {
        this.lay(i ? 20 : 36, 0, s * lerp(3, 11, r()), pl); s = -s; const d = this.end, L = Math.round(lerp(15, 27, r())), far = 52; this.lay(L + 8, 0.02, null, pl); this.lay(far - 18, 0.05, null, pl);
        const x = this.L[d], a = this.dirAt(d); this.rail(x, d, a, L, kind);
        this.clear(x - Math.sin(a) * 30, d - 30, a, 30 + L + 4, 4.6, 0); this.clear(x, d, a, L + far, 4.6, 0.05);
      }
      this.lay(12, 0, null, pl); m.dens = 0.9;
    }
    // a rail, log or ice pipe with a little snow ramp up to it, so riding straight at it works too
    rail(x, d, a, L, kind) {
      const s = Math.sin(a), c = Math.cos(a), h = 0.95, y0 = this.height(x, d) + h; let y1 = this.height(x + s * L, d + c * L) + h + 0.35, up = 0;
      for (let l = 0; l <= L; l += 1.5) up = Math.max(up, this.height(x + s * l, d + c * l) + 0.6 - lerp(y0, y1, l / L));
      this.put({ t: 'k', size: 'r', x: x - s * 1.7, d: d - c * 1.7, a, s, c, L: 4.2, H: 1.12 + up * 0.6, w: 3, back: 7, fwd: 3 });
      return this.put({ t: 'r', kind, x, d, a, s, c, L, y0: y0 + up, y1: y1 + up, back: 1, fwd: L + 2 });
    }
    m_ridge(m, d0, D, pl) { // pushed-up ice: small kickers across the lake
      const r = this.r; for (let i = 0; i < 2; i++) { this.lay(38, 0, (r() - 0.5) * 34, pl); const d = this.end; this.lay(58, 0.03, null, pl); this.kicker(this.L[d], d, r() < 0.35 + D * 0.4 ? 'm' : 's', { ice: 1 }); } m.dens = 0.8;
    }
    m_gap(m, d0, D, pl) { // a crevasse with a lip on it. The safe line goes round; over the top pays
      const r = this.r, sg = r() < 0.5 ? -1 : 1; this.lay(58, 0, sg * 15, pl); const d = this.end; this.lay(20, 0.03, null, pl); this.lay(66, 0.05, null, pl);
      const w = 12, x = this.L[d + 6] - sg * (w + 6.5), a = 0, k = this.kicker(x, d, 'm', { a, ice: pl.id === 'lake' ? 1 : 0 });
      this.put({ t: 'g', x, d: d + 2.4, a, s: Math.sin(a), c: Math.cos(a), w, L: lerp(6, 9.5, r()), back: 2, fwd: 14, k }); this.clear(x, d - 4, 0, 30, w + 2, 0); m.dens = 0.4;
    }
    m_roof(m, d0, D, pl) { // cabins dug into the hill: ski over the roof and off the far eave
      const r = this.r; let s = r() < 0.5 ? -1 : 1; const n = r() < 0.45 ? 2 : 1;
      for (let i = 0; i < n; i++) {
        this.lay(i ? 26 : 40, 0.02, s * lerp(4, 10, r()), pl); const d = this.end, x = this.L[d], L = lerp(12, 16, r()), W = lerp(9, 11.5, r()); s = -s; this.lay(84, 0.08, null, pl);
        const a = this.dirAt(d), sn = Math.sin(a), c = Math.cos(a), y0 = this.height(x, d) + 0.12, y1 = this.height(x + sn * L, d + c * L);
        this.put({ t: 'h', x, d, a, s: sn, c, L, w: W, y0, sl: Math.min(0.16, (y0 - y1 - 2.6) / L), back: 6, fwd: L + 3 });
        this.clear(x - sn * 30, d - 30, a, 30, W / 2, 0); this.clear(x, d, a, L + 62, W / 2 + 2.5, 0.06);
      }
      this.lay(18, 0, null, pl); m.dens = 0.6;
    }

    // ---- trees, rocks and the rest, never on the safe line or in a landing ----
    blocked(x, d, pad) {
      for (let i = this.zones.length - 1; i >= 0; i--) { const z = this.zones[i], dx = x - z.x, dd = d - z.d; if (dd < -4 || dd > z.len + 40) { if (dd > 400) break; continue; } const l = dx * z.s + dd * z.c, m = Math.abs(dx * z.c - dd * z.s); if (l > -3 && l < z.len + (z.k ? 32 : 0) && m < z.w0 + z.k * Math.min(l, z.len) + pad) return true; }
      return false;
    }
    near(x, d, r2) { const b = Math.floor(d / 16); for (let i = b - 1; i <= b + 1; i++) { const q = this.bs[i]; if (q) for (const o of q) { const a = o.x - x, c = o.d - d; if (a * a + c * c < r2) return true; } } return false; }
    tryObj(x, d, pl, gap, bank) {
      const i = Math.round(d); if (i < 1 || i > this.end) return null; const D = this.diff(d), u = x - this.C[i], keep = lerp(5.4, 3.9, D);
      if (Math.abs(x - this.L[i]) < keep || this.blocked(x, d, 1.2) || this.near(x, d, gap * gap)) return null;
      const r = this.r, id = pl.id, out = Math.abs(u) > this.W[i] + 1; if (d < FREE && Math.abs(u) < this.W[i] + 10.4) return null; let k = 't', s = lerp(0.72, 1.35, r()) * (d < FREE ? 1.4 : 1), R = 0.42, h = 7;
      if (id === 'bowl' || id === 'ridge') { if (r() < (d < FREE ? 0.3 : out ? (id === 'ridge' ? 0.4 : 0.75) : 0.8)) k = 'k'; }
      else if (id === 'night') { if (r() < 0.18) k = 'k'; }
      else if (id === 'pines') { if (r() < 0.08) k = 'k'; }
      else if (id === 'lake') { k = out ? 't' : 'i'; }
      else if (id === 'cave') k = out ? 'i' : 'p';
      else if (id === 'village') k = 't';
      if (k === 'k') { s = lerp(0.7, 1.5, r()) * (out ? 1.5 : 1); R = 0.95 * s; h = 1.35 * s; } else if (k === 'i') { s = lerp(0.8, 1.5, r()); R = 0.7 * s; h = 2 * s; } else if (k === 'p') { s = lerp(0.8, 1.3, r()); R = 0.85 * s; h = 30; } else { R *= Math.sqrt(s); h *= s; }
      return this.solid({ k, x, d, s, R, h, y: this.height(x, d), a: r() * TAU, v: r(), out });
    }
    scatter(m, D, pl) {
      const r = this.r, id = pl.id, len = m.d1 - m.d0;
      if (!m.free) {
        const dens = { ridge: 0.028, bowl: 0.032, pines: 0.1, lake: 0.03, cave: 0.04, village: 0.03, night: 0.06 }[id] * (m.dens || 1) * lerp(0.55, 1.35, D) * (this.o.first && m.d0 < 800 ? 0.35 : 1);
        for (let i = Math.round(len * dens * 2.2); i > 0; i--) { const d = m.d0 + r() * len, j = Math.round(d); this.tryObj(this.C[j] + (r() * 2 - 1) * this.W[j], d, pl, id === 'pines' ? 5.5 : 8); }
      }
      // the sides: what makes each place look like itself
      const side = { ridge: 0.42, bowl: 0.09, pines: 0.95, lake: 0.5, cave: 0.22, village: 0.38, night: 0.62 }[id];
      for (let i = Math.round(len * (m.free ? 1.7 : side)); i > 0; i--) { const d = m.d0 + r() * len, j = Math.round(d), sg = r() < 0.5 ? -1 : 1; this.tryObj(this.C[j] + sg * (this.W[j] + 1.5 + Math.pow(r(), 1.4) * (m.free ? 40 : id === 'ridge' ? 20 : id === 'cave' ? 5 : 48)), d, pl, id === 'bowl' ? 7 : 3.4); }
      if (id === 'village') for (let d = m.d0 + 9; d < m.d1 - 9; d += 19 + r() * 6) for (const sg of [-1, 1]) { // houses along the street
        const j = Math.round(d), x = this.C[j] + sg * (this.W[j] + 8 + r() * 5); if (r() < 0.8 && !this.blocked(x, d, 7)) { let ok = true; for (const o of this.near2(x, d, 8)) o.gone = 1; if (ok) this.solid({ k: 'c', x, d, s: lerp(0.9, 1.25, r()), R: 4.6, h: 9, y: this.height(x, d), a: sg * -0.12 + (r() - 0.5) * 0.3, v: r(), out: true, sg }); } }
      for (const b of this.bells) if (b.y == null) { const k = b.k, t0 = this.height(k.x, k.d) + k.H, sl = 1.8 * k.H / k.L - this.gr[Math.round(k.d)], v = Math.sqrt(1 / (1 + sl * sl)) * (pl.id === 'lake' ? 17 : 22), t = b.l / v; b.y = t0 + sl * b.l - G / 2 * t * t + 2.6 + 3.2 * t; }
    }
    near2(x, d, rr) { const b = Math.floor(d / 16), out = []; for (let i = b - 1; i <= b + 1; i++) { const q = this.bs[i]; if (q) for (const o of q) { const a = o.x - x, c = o.d - d; if (a * a + c * c < rr * rr) out.push(o); } } return out; }

    // ---- the shape of the ground ----
    hash(i, j) { let h = Math.imul(i + this.n0, 374761393) + Math.imul(j, 668265263) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
    noise(x, y) { const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * u * (u * (u * 6 - 15) + 10); v = v * v * v * (v * (v * 6 - 15) + 10); const a = this.hash(i, j), b = this.hash(i + 1, j), c = this.hash(i, j + 1), d = this.hash(i + 1, j + 1); return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1; }
    at(A, d) { const i = clamp(Math.floor(d), 0, A.length - 2), t = clamp(d - i, 0, 1); return A[i] + (A[i + 1] - A[i]) * t; }
    // the snow without anything built on it (the ground mesh is made from this)
    height(x, d) {
      const n = this.Y.length - 2, i = d < 0 ? 0 : d > n ? n : Math.floor(d), t = d - i, tc = clamp(t, 0, 1), I = i + 1;
      let y = this.Y[i] - (this.gr[i] * t + (this.gr[I] - this.gr[i]) * t * t / 2);
      const mix = (A) => A[i] + (A[I] - A[i]) * tc, u = x - mix(this.C), w = mix(this.W), q = Math.abs(u) - w, ro = mix(this.ro);
      y += ro * (0.85 * this.noise(x / 31, d / 31) + 0.2 * this.noise(x / 12.5 + 40, d / 12.5));
      y += 0.0016 * u * u * (1 - mix(this.ice)) * (1 - mix(this.rd));            // a shallow dish that brings you back to the middle
      if (q > 0) {
        y += mix(this.bk) * q * q / (q + 9);
        const rd = mix(this.rd); if (rd > 0.01 && q > 9) { const f = q - 9; y -= rd * 1.75 * f * f / (f + 7); }
        if (q > 8) { const k = Math.min(1, (q - 8) / 30); y += k * (1 - 0.6 * rd) * (9 * this.noise(x / 37 + 9, d / 41) + 4 * Math.abs(this.noise(x / 17, d / 19 + 7))); }
      }
      const b = this.bf[d < 0 ? 0 : d >> 5];
      if (b) for (let k = 0; k < b.length; k++) {
        const f = b[k];
        if (f.t === 'w') { const l = d - f.d, m = Math.abs(x - f.x); if (l > -f.L && l < f.L && m < f.w) y += f.H * (0.5 + 0.5 * Math.cos(PI * l / f.L)) * smooth(f.w, f.w * 0.45, m); }
        else if (f.t === 'c') {
          const l = d - f.d, m = Math.abs(x - f.x) + 1.5 * this.noise(d / 9, 3); if (l > -22 && l < 74 && m < f.w) {
            const e = smooth(f.w, f.w * 0.6, m); if (l <= 0) { const s = (l + 22) / 22; y += e * f.H * 0.42 * s * s; } else y += e * (f.H * 0.42 - f.H * 1.42 * smooth(0, 3.4, l) + f.H * smooth(6, 74, l));
          }
        } else if (f.t === 'g') { const l = (x - f.x) * f.s + (d - f.d) * f.c, m = Math.abs((x - f.x) * f.c - (d - f.d) * f.s); if (l > 0 && l < f.L && m < f.w) y -= 15 * smooth(f.w, f.w - 3, m) * smooth(0, 0.7, l) * smooth(f.L, f.L - 0.7, l); }
      }
      return y;
    }
    // what your skis stand on: the snow, a kicker or a roof. Sets sfK (0 snow, 1 kicker, 2 roof) and sfF
    surface(x, d) {
      let y = this.height(x, d); this.sfK = 0; this.sfF = null; const b = this.bf[d < 0 ? 0 : d >> 5];
      if (b) for (let k = 0; k < b.length; k++) {
        const f = b[k];
        if (f.t === 'k') { const dx = x - f.x, dd = d - f.d, l = dx * f.s + dd * f.c; if (l > -f.L && l <= 0) { const m = Math.abs(dx * f.c - dd * f.s); if (m < f.w / 2 + 0.35) { const t = (l + f.L) / f.L, z = y + f.H * Math.pow(t, 1.8) * smooth(f.w / 2 + 0.35, f.w / 2 - 0.25, m); if (z > y + 0.004) { y = z; this.sfK = 1; this.sfF = f; } } } }
        else if (f.t === 'h') { const dx = x - f.x, dd = d - f.d, l = dx * f.s + dd * f.c, m = Math.abs(dx * f.c - dd * f.s); if (l > -5 && l < f.L && m < f.w / 2) { const z = l < 0 ? f.y0 + (this.height(f.x - f.s * 5, f.d - f.c * 5) - f.y0) * (-l / 5) - 0.02 * m : f.y0 - l * f.sl - 0.06 * m; if (z > y) { y = z; this.sfK = 2; this.sfF = f; } } }
      }
      return y;
    }
    placeAt(d) { let q = this.places[0]; for (const p of this.places) if (p.d0 <= d) q = p; return q; }
  }
  PF.Mountain = Mountain;

  // ---------- a run ----------
  PF.newRun = function (M, o) {
    const S = { M, o: o || {}, t: 0, x: o && o.at || 0, d: 6, y: 0, v: 7, va: 0, h: 0, vy: 0, vx: 0, vd: 0, g: true, edge: 0, load: 0, held: false, crouch: 0, sw: 0, sq: 0, skid: 0,
      air: 0, spin: 0, flip: 0, ws: 0, wf: 0, pit: 0, pit0: 0, aT: 0, hi: 0, y0: 0, grab: null, grabT: 0, grabs: {}, lastGrab: '', near: 0, ld: { t: 0, x: 0, d: 0, y: 0, p: 0 }, pk: 0, popT: 9,
      rail: null, railT: 0, railL: 0, wob: 0, over: false, why: '', score: 0, tricks: 0, mult: 1, mT: 0, hist: {}, best: { n: '', p: 0 }, dist: 0, top: 0, bells: 0, slide: 0, maxMult: 1, place: 0, lap: 0, ev: [], n: 0, clean: 0, hop: true, combo: 0, flips: 0 };
    S.y = M.surface(S.x, S.d); return S;
  };
  const near = (a, m) => a - Math.round(a / m) * m;
  // the slope under your skis. On a ramp or a roof it only looks back: ahead of its last step is the drop behind the edge, and that would throw you down it
  function grad(M, x, d, k) { const e = 0.35, y = M.surface(x, d), f = M.sfK ? 0 : e; k.x = (M.surface(x + e, d) - M.surface(x - e, d)) / (2 * e); k.d = ((f ? M.surface(x, d + f) : y) - M.surface(x, d - e)) / (f + e); return k; }
  const gk = { x: 0, d: 0 };

  // a copy of a run that can be ridden on by itself
  function copyRun(S) { return Object.assign({}, S, { ld: Object.assign({}, S.ld), hist: Object.assign({}, S.hist), grabs: Object.assign({}, S.grabs), best: Object.assign({}, S.best), ev: [] }); }
  function fall(S, why, f) { if (S.over) return; S.over = true; S.why = why; S.hitF = f || null; // f: the cabin or crevasse
    S.ev.push({ t: 'fall', why, v: S.v }); }
  PF.fall = fall;
  function launch(S, pop) {
    S.g = false; S.air = 0; S.spin = S.flip = S.ws = S.wf = 0; S.grab = null; S.grabT = 0; S.grabs = {}; S.y0 = S.y; S.hi = 0; S.hop = true; S.near = 0; S.pk = 0; S.gap = null; S.landIn = 9; S.pit0 = Math.atan2(S.vy, Math.max(4, S.vh)); S.pit = S.pit0; S.swIn = S.sw; S.lc = 0;
    S.kx = pop ? 0 : Math.sign(S.ix || 0); S.ky = pop ? 0 : Math.sign(S.iy || 0); // still carving, tucking or braking as the snow drops away: not a trick until you press again
    S.ev.push({ t: 'air', pop: pop || 0 });
  }
  // where you'll come down if you do nothing: the ring on the snow, and what the landing help lines you up with
  function predict(S) {
    const M = S.M; let x = S.x, y = S.y, d = S.d, vy = S.vy, t = 0; const h = 0.05;
    for (let i = 0; i < 110; i++) { vy -= P.GA * h; x += S.vx * h; d += S.vd * h; y += vy * h; t += h; M.ensure(d + 60); const gy = M.surface(x, d); if (y <= gy) { const L = S.ld; L.x = x; L.d = d; L.y = gy; L.t = t; grad(M, x, d, gk); L.p = Math.atan((gk.x * S.vx + gk.d * S.vd) / Math.max(3, Math.hypot(S.vx, S.vd))); return; } }
    S.ld.t = 5.5;
  }
  PF.lined = function (S) { // 0 = no good, 1 = you'd wobble, 2 = lined up
    const f = Math.abs(near(S.flip, TAU)), s = Math.abs(near(S.spin, PI)); return f < P.CLEAN_F && s < P.CLEAN_S ? 2 : f < P.CRASH_F && s < P.CRASH_S ? 1 : 0;
  };

  // ---- naming and scoring a jump ----
  const SPINP = [0, 120, 300, 560, 900, 1320, 1820, 2400, 3060, 3800], FLIPP = [0, 450, 1250, 2500, 4300, 6600];
  PF.judge = function (S) {
    const sp = Math.round(Math.abs(S.spin) / PI), fl = Math.round(Math.abs(S.flip) / TAU), front = S.flip > 0; const gs = Object.keys(S.grabs).filter((k) => S.grabs[k] > 0.22);
    let gt = 0; for (const k of gs) gt += S.grabs[k];
    const mul = ['', '', 'Double ', 'Triple ', 'Quad ', 'Quint '][Math.min(5, fl)]; let n = '';
    if (fl && sp >= 2) n = mul + (front ? 'Front Cork ' : 'Cork ') + sp * 180; else if (fl) n = mul + (front ? 'Frontflip' : 'Backflip') + (sp ? ' 180' : ''); else if (sp) n = String(sp * 180);
    let p = SPINP[Math.min(9, sp)] + FLIPP[Math.min(5, fl)] * (front ? 1.1 : 1); if (fl && sp >= 2) p *= 1.5;
    const real = p > 0 || gs.length > 0; if (gs.length) { n = (n ? n + ' ' : '') + gs.join(' + '); p += gs.length * 110 + gt * 190; }
    if (real && S.swIn) { n = 'Switch ' + n; p *= 1.15; }
    p += S.air * 45 + Math.max(0, S.hi) * 8; return { n, p, real, sp, fl, front, gs, gt, sw: S.swIn };
  };
  function award(S, n, p, key, q) { // q: 2 stomped, 1 clean, 0 sketchy
    const seen = S.hist[key] || 0, rep = [1, 0.7, 0.5, 0.35, 0.25][Math.min(4, Math.round(seen))]; for (const k in S.hist) if (k !== key) S.hist[k] = Math.max(0, S.hist[k] - 0.25); S.hist[key] = seen + 1;
    const qm = [0.5, 1, 1.25][q], pts = Math.max(5, Math.round(p * rep * qm * S.mult / 5) * 5), m = S.mult;
    S.score += pts; S.tricks++; if (q) S.clean++; if (pts > S.best.p) S.best = { n, p: pts };
    S.mT = P.COMBO; S.combo++; if (q && rep > 0.3) S.mult = Math.min(P.MULT_MAX, S.mult + 1); S.maxMult = Math.max(S.maxMult, S.mult);
    return { pts, rep, m };
  }
  function land(S, gy, kind, f) {
    const M = S.M, fe = Math.abs(near(S.flip, TAU)), se = Math.abs(near(S.spin, PI)), big = S.air > 0.42 || Math.abs(S.flip) > 0.9 || Math.abs(S.spin) > 0.9;
    grad(M, S.x, S.d, gk); const vh = Math.hypot(S.vx, S.vd) || 1, dx = S.vx / vh, dd = S.vd / vh, m = gk.x * dx + gk.d * dd, q = Math.sqrt(1 + m * m), into = Math.max(0, vh * m - S.vy) / q;
    if (big && (fe > P.CRASH_F || (se > P.CRASH_S && S.d >= FREE))) { // sideways at the very start is only a wobble
      const left = near(S.flip, TAU), full = Math.abs(S.flip); S.y = gy; S.into = into;
      return fall(S, fe > P.CRASH_F ? (full > PI * 0.35 && Math.sign(left) === -Math.sign(S.flip) ? 'under' : 'over') : 'side');
    }
    const qual = !big ? 1 : fe < P.CLEAN_F * 0.45 && se < P.CLEAN_S * 0.45 ? 2 : fe < P.CLEAN_F && se < P.CLEAN_S ? 1 : 0;
    const j = PF.judge(S);
    S.g = true; S.y = gy; S.v = Math.max(5, (vh + S.vy * m) / q * (qual ? 1 : 0.8) * 0.985); S.va = Math.atan2(S.vx, S.vd); S.h = S.va + clamp(near(S.spin, PI), -0.5, 0.5) * 0.35; S.sq = clamp(into / 13, 0.12, 1); S.lc = 0;
    if (Math.round(S.spin / PI) % 2) S.sw = S.sw ? 0 : 1;
    S.spin0 = near(S.spin, PI); S.flip0 = near(S.flip, TAU); S.edge *= 0.3; S.load = 0;
    if (!qual) S.wob = 0.95;
    if (big && S.air > 0.42) {
      if (j.real) { const a = award(S, j.n, j.p, j.fl + '|' + (j.fl ? (j.front ? 'f' : 'b') : '') + '|' + j.sp + '|' + (j.fl || j.sp ? '' : j.gs.join()), qual); S.flips += j.fl; S.ev.push({ t: 'land', q: qual, n: j.n, pts: a.pts, rep: a.rep, m: a.m, into, air: S.air, j, kind, hi: S.hi }); }
      else { const p = Math.round(S.air * 8) * 5; S.score += p; S.ev.push({ t: 'land', q: qual, n: '', pts: p, rep: 1, m: 1, into, air: S.air, j, kind, hi: S.hi }); }
    } else S.ev.push({ t: 'touch', into, kind });
    S.air = 0; S.spin = S.flip = 0;
  }

  function hits(S) { // trees, rocks, houses
    const M = S.M, b = S.d / 16 | 0;
    for (let i = b - 1; i <= b + 1; i++) {
      const q = M.bs[i]; if (!q) continue;
      for (let k = 0; k < q.length; k++) {
        const o = q[k]; if (o.gone) continue; const dx = S.x - o.x, dd = S.d - o.d, R = o.R + 0.28;
        if (dx > 7 || dx < -7 || dd > 7 || dd < -7) continue;
        const r2 = dx * dx + dd * dd; if (r2 > (R + 1.5) * (R + 1.5) || S.y > o.y + o.h - 0.15) continue;
        if (S.ghost) { if (r2 < (R + 0.4) * (R + 0.4) || o.k === 'c') o.gone = 1; continue; }
        if (o.k === 'c') { const c = Math.cos(o.a), s = Math.sin(o.a), lx = Math.abs(dx * c - dd * s), ld = Math.abs(dx * s + dd * c); if (lx < 3.6 * o.s && ld < 4.2 * o.s) return fall(S, 'house'); continue; }
        if (r2 < R * R) {
          const side = Math.abs(dx * Math.cos(S.va) - dd * Math.sin(S.va)); // how far off-centre the hit is: a brush only wobbles you
          if (side > R * 0.72 && S.wob <= 0 && o.k !== 'p') { const sg = Math.sign(dx * Math.cos(S.va) - dd * Math.sin(S.va)) || 1; S.wob = 1; S.v *= 0.78; S.va += sg * 0.12; S.h += sg * 0.12; S.x += sg * 0.25; S.mult = 1; S.mT = 0; o.hit = 1; S.ev.push({ t: 'clip', k: o.k }); return; }
          if (o.hit && S.wob > 0) continue;
          return fall(S, { t: 'tree', k: 'rock', i: 'ice', p: 'ice' }[o.k]);
        }
        if (!o.seen && r2 < (R + 0.95) * (R + 0.95) && S.v > 14 && dd > -0.3) { o.seen = 1; const p = 25 * S.mult; S.score += p; if (S.mT > 0) S.mT = Math.min(P.COMBO, S.mT + 1.2); S.ev.push({ t: 'close', pts: p }); }
      }
    }
  }

  PF.step = function (S, I) {
    S.ev.length = 0; if (S.over) return; const M = S.M, dt = DT; S.t += dt; S.n++; M.ensure(S.d + 420);
    const j = !!I.j, ix = clamp(I.x || 0, -1, 1), iy = clamp(I.y || 0, -1, 1), up = !j && S.held; S.held = j; S.popT += dt;
    if (S.wob > 0) S.wob = Math.max(0, S.wob - dt); S.sq *= 1 - 4.2 * dt;

    if (S.rail) {
      // ---- sliding a rail or log ----
      const r = S.rail, sl = (r.y1 - r.y0) / r.L; S.v = Math.max(8, S.v + (-G * sl * 0.9 - 0.02 * G - P.K * 0.7 * S.v * S.v) * dt); S.railL += S.v * dt / Math.sqrt(1 + sl * sl); S.railT += dt; S.air += dt; S.slide += S.v * dt;
      S.x = r.x + r.s * S.railL; S.d = r.d + r.c * S.railL; S.y = lerp(r.y0, r.y1, S.railL / r.L); S.va = r.a; S.h = r.a; S.vh = S.v; S.vx = S.v * r.s; S.vd = S.v * r.c; S.vy = S.v * sl;
      S.edge += (ix - S.edge) * 6 * dt; S.load = j ? Math.min(1, S.load + dt / P.LOAD_T) : up ? S.load : 0; S.crouch += ((j ? 1 : 0.35) - S.crouch) * 9 * dt;
      const end = S.railL >= r.L - 0.05;
      if (up || end) {
        const p = (r.kind === 'log' ? 170 : 210) + S.railT * 210 + (S.railIn || 0), nm = { log: 'Log Slide', rail: 'Rail Slide', ice: 'Ice Slide' }[r.kind], a = award(S, nm, p, 'rail', 1);
        S.ev.push({ t: 'grind', n: nm, pts: a.pts, m: a.m, rep: a.rep, T: S.railT, len: S.railL }); S.rail = null; S.vy += up ? P.POP + P.POP_LOAD * S.load : 1.2; S.load = 0; launch(S, up ? 1 : 0); S.railOff = 0.35; predict(S);
      }
      finish(S); return;
    }

    if (S.g) {
      // ---- on the snow ----
      S.ix = Math.abs(ix) > 0.12 ? ix : 0; S.iy = Math.abs(iy) > 0.3 ? iy : 0; const ice = M.at(M.ice, S.d), wb = S.wob > 0 ? 0.55 : 1, st = ix * wb; S.edge += (st - S.edge) * Math.min(1, dt * (Math.abs(st) > Math.abs(S.edge) ? 8.5 : 10));
      const brake = iy < -0.35 && !j ? -iy : 0, tuck = j || iy > 0.35;
      S.h += S.edge * P.TURN / (1 + S.v / P.TURN_V) * dt;
      if (Math.abs(ix) < 0.08) S.h += (Math.atan(M.at(M.C, S.d + 8) / 8 - M.at(M.C, S.d) / 8) - S.h) * 1.25 * dt;
      S.h = clamp(S.h, -1.22, 1.22);
      const a = wrap(S.h - S.va), grip = lerp(P.GRIP, P.GRIP_ICE, ice) * (brake ? 0.8 : 1); S.va += a * (1 - Math.exp(-grip * dt)); S.skid = a;
      grad(M, S.x, S.d, gk); const sn = Math.sin(S.va), cs = Math.cos(S.va), m = gk.x * sn + gk.d * cs, sd = gk.x * cs - gk.d * sn, q = Math.sqrt(1 + m * m), k = tuck ? P.K_TUCK : P.K;
      let acc = -G * m / q - lerp(P.MU, P.MU_ICE, ice) * G - k * S.v * S.v * (ice > 0.5 ? 0.62 : 1) - brake * 7.5 * smooth(5, 10, S.v);
      if (!brake && S.v < 13) acc += (13 - S.v) * 0.6; // pushing off with the poles, so a slow patch never drags
      S.v = Math.max(4.5, S.v + acc * dt); S.v *= 1 - P.SKID * Math.abs(Math.sin(a)) * dt;
      S.va -= clamp(G * sd / Math.max(6, S.v), -1.6, 1.6) * 0.3 * dt;                                     // a side slope pulls you down it
      const u = S.x - M.at(M.C, S.d), w = M.at(M.W, S.d), o = Math.abs(u) - w - (S.d < FREE ? 2 : 11); if (o > 0) { S.va -= Math.sign(u) * o * 0.3 * dt; S.h -= Math.sign(u) * o * 0.3 * dt; if (o > (S.d < FREE ? 5 : 9)) S.x -= Math.sign(u) * (o - (S.d < FREE ? 5 : 9)); }
      S.vh = S.v / q; S.vx = Math.sin(S.va) * S.vh; S.vd = Math.cos(S.va) * S.vh; const vy0 = S.v * m / q; S.vy = vy0;
      const wasK = M.surface(S.x, S.d) && M.sfK === 1 ? M.sfF : null;
      S.x += S.vx * dt; S.d += S.vd * dt;
      S.load = tuck && j ? Math.min(1, S.load + dt / P.LOAD_T) : up ? S.load : 0; S.crouch += ((tuck ? 1 : 0) - S.crouch) * 10 * dt; S.brake = brake;
      if (S.mT > 0) { S.mT -= dt; if (S.mT <= 0) { S.mT = 0; if (S.mult > 1) S.ev.push({ t: 'lost', m: S.mult }); S.mult = 1; S.combo = 0; } }
      const gy = M.surface(S.x, S.d), by = S.y + vy0 * dt - G * dt * dt / 2;
      if (up) {
        let lip = 0; if (wasK && wasK.size !== 'r') { const l = (S.x - wasK.x) * wasK.s + (S.d - wasK.d) * wasK.c; lip = l > -S.v * 0.17 - 0.4 ? 1 : 0; }
        const p = P.POP + P.POP_LOAD * S.load + lip * P.POP_LIP; S.y = Math.max(by, gy) + 0.02; S.vy = vy0 + p; S.load = 0; S.popT = 0; launch(S, 1 + lip); if (lip) S.ev.push({ t: 'lip' }); predict(S);
      } else if (gy > S.y + 0.75 && M.sfK === 2) return fall(S, 'house', M.sfF);
      else if (gy > S.y + 0.6 && M.sfK === 1) { S.x -= S.vx * dt * 2; S.va *= 0.5; S.y = M.surface(S.x, S.d); }
      else {
        let go = gy < by - 0.035; // the ground dropped away (a lip)
        if (!go && M.sfK !== 1) { const T = 0.13, ay = M.surface(S.x + S.vx * T, S.d + S.vd * T); go = S.y + vy0 * T - G * T * T / 2 - ay > 0.1 && S.v > 7; } // over the back of a roll
        if (go) { S.y = Math.max(gy, by); S.vy = vy0 - G * dt; S.lc = S.load; launch(S, 0); predict(S); } else S.y = gy;
      }
      if (S.g) S.pit = Math.atan(m);
    } else {
      // ---- in the air ----
      S.air += dt; const dr = 1 - 0.018 * dt; S.vx *= dr; S.vd *= dr; S.vy -= P.GA * dt; S.x += S.vx * dt; S.d += S.vd * dt; S.y += S.vy * dt; S.vh = Math.hypot(S.vx, S.vd); S.v = Math.hypot(S.vh, S.vy);
      { const u = S.x - M.at(M.C, S.d), w = M.at(M.W, S.d), o = Math.abs(u) - w - (S.d < FREE ? 2 : 11); if (o > 0) { if (S.vx * u > 0) S.vx *= 1 - 2.5 * dt; S.vx -= Math.sign(u) * o * 0.9 * dt; if (o > (S.d < FREE ? 5 : 9)) S.x -= Math.sign(u) * (o - (S.d < FREE ? 5 : 9)); } }
      if (up && S.lc >= 0 && S.air < 0.13 && S.popT > 0.3) { S.vy += P.POP + P.POP_LOAD * S.lc; S.popT = 0; S.ev.push({ t: 'lip' }); } // let go just after the lip: still counts
      if (S.n % 6 === 0 || S.landIn > 8) predict(S); S.landIn = S.ld.t; S.ld.t = Math.max(0, S.ld.t - dt);
      const tl = S.ld.t, grabbing = j && S.air > 0.2; if (S.kx && (ix * S.kx < 0.12 || tl + S.air > 1.05)) S.kx = 0; if (S.ky && iy * S.ky < 0.3) S.ky = 0; const jx = S.kx ? 0 : ix, jy = S.ky || (tl + S.air < 0.8 && Math.abs(S.flip) < 0.4) ? 0 : iy; // (no flip fits in a hop that short)
      const k = grabbing ? 1.08 : 1, tS = jx * P.SPIN * k, tF = jy * P.FLIP * k * (Math.abs(ix) > 0.3 ? 0.94 : 1);
      // hold to turn; let go and you slow down and are eased onto the nearest good landing
      const help = S.o.gentle ? 1.5 : 1, ease = (rot, ww, tgt, mod, lim, mx) => {
        if (Math.abs(tgt) > 0.05) return ww + (tgt - ww) * Math.min(1, P.ROT_IN * dt);
        const e = -near(rot, mod); let w2 = ww * (1 - Math.min(1, P.ROT_OUT * dt)); if (Math.abs(e) < lim) { const want = clamp(e * 6, -mx, mx) * help; w2 += (want - w2) * Math.min(1, (tl < 0.5 ? 9 : 5) * dt); } return w2;
      };
      S.ws = ease(S.spin, S.ws, Math.abs(jx) > 0.12 ? tS : 0, PI, 74 / DEG, 190 / DEG); S.wf = ease(S.flip, S.wf, Math.abs(jy) > 0.3 ? tF : 0, TAU, 95 / DEG, 200 / DEG);
      S.spin += S.ws * dt; S.flip += S.wf * dt; S.pit += (S.ld.p - S.pit) * Math.min(1, 2.4 * dt); S.edge *= 1 - 4 * dt; S.crouch += ((Math.abs(iy) > 0.3 ? 0.85 : grabbing ? 0.7 : 0.2) - S.crouch) * 7 * dt;
      if (grabbing) {
        if (!S.grab) { S.grab = iy > 0.3 ? 'Nose' : iy < -0.3 ? 'Tail' : ix < -0.3 ? 'Japan' : ix > 0.3 ? 'Safety' : 'Mute'; S.ev.push({ t: 'grab', k: S.grab }); } S.grabs[S.grab] = (S.grabs[S.grab] || 0) + dt; S.grabT += dt;
      } else if (S.grab) S.grab = null;
      const hs = Math.floor((Math.abs(S.spin) + 0.35) / PI) + 2 * Math.floor((Math.abs(S.flip) + 0.5) / TAU); if (hs > S.near) { S.near = hs; S.ev.push({ t: 'rot', n: hs }); }
      const gy = M.surface(S.x, S.d), sk = M.sfK, sf = M.sfF; S.hi = Math.max(S.hi, S.y - gy);
      if (S.railOff > 0) S.railOff -= dt;
      for (const f of (M.bf[S.d >> 5] || [])) if (f.t === 'g') { const l = (S.x - f.x) * f.s + (S.d - f.d) * f.c; if (l > 0 && l < f.L && Math.abs(S.x - f.x) < f.w) S.gap = f; } // over a crevasse: it pays when you land
      // onto a rail
      if (S.vy < 3 && !(S.railOff > 0)) {
        const b = M.bf[S.d >> 5]; if (b) for (const r of b) if (r.t === 'r') {
          const dx = S.x - r.x, dd = S.d - r.d, l = dx * r.s + dd * r.c, mm = dx * r.c - dd * r.s; if (l < -0.6 || l > r.L - 1.5 || Math.abs(mm) > 1.05) continue; const ry = lerp(r.y0, r.y1, l / r.L);
          if (S.y < ry + 0.12 && S.y > ry - 0.75) {
            if (Math.abs(near(S.flip, TAU)) > P.CRASH_F) return fall(S, 'under');
            const js = PF.judge(S); S.railIn = js.real ? js.p : 0; if (js.sp % 2) S.sw = S.sw ? 0 : 1; S.rail = r; S.railL = Math.max(0, l); S.railT = 0; S.v = Math.max(9, S.vh); S.slip = Math.abs(Math.sin(S.spin)) > 0.4 ? 1 : 0; S.spin = S.flip = S.ws = S.wf = 0; S.grab = null; S.sq = 0.3; S.load = 0;
            S.ev.push({ t: 'rail', k: r.kind }); finish(S); return;
          }
        }
      }
      if (S.y <= gy) {
        if (gy - S.y > 0.9 + Math.max(0, -S.vy) * dt * 2) { if (sk === 2) return fall(S, 'house', sf); const pit = M.bf[S.d >> 5]; if (pit) for (const f of pit) if (f.t === 'g') { const l = (S.x - f.x) * f.s + (S.d - f.d) * f.c; if (l > -1 && l < f.L + 1.5) return fall(S, 'gap', f); } }
        if (sk === 0) { const pit = M.bf[S.d >> 5]; if (pit) for (const f of pit) if (f.t === 'g') { const l = (S.x - f.x) * f.s + (S.d - f.d) * f.c, mm = Math.abs((S.x - f.x) * f.c - (S.d - f.d) * f.s); if (l > 0.3 && l < f.L - 0.2 && mm < f.w - 1.5) return fall(S, 'gap', f); } }
        if (S.gap && !S.ghost && !S.gap.done) { const f = S.gap, l = (S.x - f.x) * f.s + (S.d - f.d) * f.c; if (l >= f.L - 0.2) { f.done = 1; const p = 200 * S.mult; S.score += p; S.ev.push({ t: 'gapped', pts: p }); } }
        land(S, gy, sk, sf); if (S.over) return;
      }
    }
    if (S.wob <= 0 || !S.g) S.wobbling = false;
    hits(S); if (S.over) return;
    finish(S);
  };
  function finish(S) {
    const M = S.M; if (S.v > S.top) S.top = S.v; const di = Math.max(S.dist, S.d - 6); if (Math.floor(di) > Math.floor(S.dist)) S.score += Math.floor(di) - Math.floor(S.dist); S.dist = di;
    if (!S.ghost) for (let i = M.bells.length - 1; i >= 0; i--) { const b = M.bells[i]; if (b.d < S.d - 60) break; if (b.rung || Math.abs(b.d - S.d) > 1.2) continue; const m = Math.abs((S.x - b.x) * Math.cos(b.a)), dy = S.y + 1 - b.y; if (m < 3 && dy > -3 && dy < 3) { b.rung = 1; S.bells++; const p = 250 * S.mult; S.score += p; if (S.mT > 0) S.mT = P.COMBO; S.ev.push({ t: 'bell', pts: p }); } }
    const p = M.placeAt(S.d); if (p.d0 !== S.pd) { S.pd = p.d0; S.place = p.i; S.lap = p.lap; S.seen = (S.seen || 0) + 1; S.ev.push({ t: 'place', i: p.i, lap: p.lap, first: S.seen === 1 }); }
  }

  // ---------- a skier that plays by itself: for the tests, and behind the menu ----------
  // skill 0 follows the safe line and never tries a trick; more skill, more rotation for the time it has in the air
  PF.bot = function (S, skill, B) {
    const M = S.M, I = { x: 0, y: 0, j: false }; B = B || {};
    if (S.rail) { I.j = S.railL < S.rail.L - 1.2; return I; }
    if (S.g) {
      const la = clamp(S.v * 0.62, 7, 20), tx = M.at(M.L, S.d + la), want = Math.atan2(tx - S.x, la); I.x = clamp(wrap(want - S.h) * 3.4 - 0, -1, 1); if (Math.abs(I.x) < 0.09) I.x = I.x < 0 ? -0.09 : 0.09;
      if (skill > 0) { M.surface(S.x + S.vx * 0.1, S.d + S.vd * 0.1); const nx = M.sfK; B.k = nx === 1 ? 1 : B.k ? 2 : 0; I.j = nx === 1 || (S.load > 0 && nx === 1); } B.plan = null; return I;
    }
    if (skill > 0 && S.air > 0.08) {
      if (!B.plan) { const T = S.ld.t + S.air, f = Math.floor((T - 0.35) * skill * 1.02 / 1.05), sp = Math.floor((T - 0.3) * skill * 2.1); const q = ((S.n * 2654435761) >>> 0) / 4294967296; B.plan = q < 0.45 && f > 0 ? { f: f * (q < 0.2 ? 1 : -1), s: 0 } : q < 0.7 && f > 0 && T > 1.7 ? { f: -Math.max(1, f - 1), s: 2 } : { f: 0, s: sp * (q < 0.85 ? 1 : -1) }; B.g = q > 0.3; }
      const p = B.plan, rf = p.f * TAU - S.flip, rs = p.s * PI - S.spin; if (Math.abs(rf) > 1.15 && Math.sign(rf) === Math.sign(p.f)) I.y = Math.sign(rf); if (Math.abs(rs) > 1.1 && Math.sign(rs) === Math.sign(p.s)) I.x = Math.sign(rs); I.j = B.g && S.ld.t > 0.35;
    }
    return I;
  };

  // ---------- a run written down, and ridden again ----------
  // A daily run sends what was pressed along with its score, and whoever opens the ranking rides it again on that day's mountain: the
  // score shows only if it comes out the same (board.js, check.js). VER goes up with any change here that changes what a run does:
  // core.test.js says when. Runs written down by another version can't be checked, so they leave the ranking.
  const VER = PF.VER = 1, ABC = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz-_', IDX = {}; for (let i = 0; i < 64; i++) IDX[ABC[i]] = i;
  // where you start on a daily mountain: a little to the side, and a different spot for each player, so a run copied from someone else soon goes wrong
  PF.spot = (day, uid) => uid ? (PF.hashStr('start ' + day + ' ' + uid) / 4294967296 - 0.5) * 6 : 0;
  PF.TAPE_STEPS = 120 * 60 * 40; PF.TAPE_MAX = 900000; // forty minutes of riding; letters
  const six = (v) => { v = Math.round(clamp(+v || 0, -1, 1) * 16); return v === 0 ? 0 : v / 16; };
  // the presses as they're ridden: a stick or a thumb is read to a sixteenth, so what is written down is exactly what was ridden
  PF.tidy = (I, O) => { O.x = six(I.x); O.y = six(I.y); O.j = !!I.j; return O; };
  // each stretch of the same presses is two letters for what is held and then how many steps, five bits a letter
  PF.Tape = class {
    constructor() { this.s = VER + '.'; this.c = -1; this.n = 0; this.steps = 0; }
    add(I) { const c = ((I.x * 16 + 16) * 33 + I.y * 16 + 16) * 2 + (I.j ? 1 : 0); this.steps++; if (c === this.c) { this.n++; return; } this.s = this.all(); this.c = c; this.n = 1; }
    text() { const t = this.all(); return this.steps > PF.TAPE_STEPS || t.length > PF.TAPE_MAX ? '' : t; } // ('' for a run too long to check)
    all() { if (!this.n) return this.s; let o = this.s + ABC[this.c >> 6] + ABC[this.c & 63], n = this.n; while (n > 31) { o += ABC[32 + (n & 31)]; n >>>= 5; } return o + ABC[n]; }
  };
  // rides a tape: work(n) goes n steps and is true once it's done; then r is what the run came to, or null if the tape is no good
  PF.Replay = class {
    constructor(seed, tape, at) { this.r = null; this.i = 0; this.left = 0; this.n = 0; this.I = { x: 0, y: 0, j: false }; this.t = typeof tape === 'string' && tape.length <= PF.TAPE_MAX && tape.startsWith(VER + '.') ? tape.slice((VER + '.').length) : ''; this.done = !this.t; if (!this.done) this.S = PF.newRun(new PF.Mountain(seed, { first: false }), { gentle: false, at }); }
    next() {
      const t = this.t, a = IDX[t[this.i++]], b = IDX[t[this.i++]], c = a * 64 + b; if (!(c < 2178)) return false; let n = 0, k = 1, q;
      do { q = IDX[t[this.i++]]; if (q === undefined || k > 1e6) return false; n += (q & 31) * k; k *= 32; } while (q > 31);
      const s = c >> 1, I = this.I; I.x = (Math.floor(s / 33) - 16) / 16; I.y = (s % 33 - 16) / 16; I.j = !!(c & 1); this.left = n; return n > 0;
    }
    work(n) {
      const S = this.S; while (!this.done && n-- > 0) {
        if (!this.left) { if (this.i >= this.t.length) { this.end(); break; } if (!this.next() || S.over || this.n + this.left > PF.TAPE_STEPS) { this.done = true; break; } } // (nothing is pressed after the fall)
        PF.step(S, this.I); this.left--; this.n++; if (S.over && this.left) this.done = true;
      }
      return this.done;
    }
    end() { const S = this.S; this.done = true; this.r = { s: Math.round(S.score), m: Math.round(S.dist) }; }
  };

  root.PF = PF; if (typeof module !== 'undefined') module.exports = PF;
})(typeof window !== 'undefined' ? window : globalThis);
