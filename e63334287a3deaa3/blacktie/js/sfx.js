/* Agent 00X: what every sound is made of (RP.Sfx). Each recipe sums a few layers: real recordings, cut by
 * tools/sfx/build.py into assets/sfx.mp3 and asked for by name with k.rec('gun.rifle.1'), and made ones on top (the crack
 * and the low thump of a shot, a catch snapping over, an engine). Nothing here plays anything: js/sfxworker.js runs the
 * recipes off the main thread at start-up and js/audio.js plays the results.
 *
 *   S(name, options, recipe(k, v))    v = which variant; returns one Float32Array, or [left, right]
 * Options: vars (variants), prio (0..3: what gives way when too much sounds at once), vol (its level in the mix), jit
 * (random pitch, +-), ref / roll (distance at which it starts to fall away, and how fast), lpd (distance at which the air
 * has taken half its top), max (not started beyond this many metres), sos (arrives late, at the speed of sound), peak,
 * div (made at 44100 / div), fi / fo (fades), loop, rev (share sent to the room's echo), loud (how loud it is made, in dB over
 * its loudest 50 ms, so that vol alone sets the mix; peak is its ceiling).
 * If the recordings can't be had, k.rec gives the made stand-in passed as its second argument (or silence). */
(function () {
  'use strict';
  const W = typeof window !== 'undefined' ? window : globalThis;
  const RP = W.RP = W.RP || {}, D = RP.DSP.D, Kit = RP.DSP.Kit, clamp = RP.DSP.clamp, TAU = Math.PI * 2;
  const SR = 44100, defs = {}, order = [];
  let bank = null;

  function S(name, o, fn) {
    defs[name] = Object.assign({ name: name, vars: 3, prio: 1, vol: 1, jit: 0.03, ref: 3, roll: 1, lpd: 40, max: 90, peak: 0.9, div: 1, rev: 0.25, fn: fn }, o);
    order.push(name);
  }
  const pick = (list, v) => list[v % list.length];
  // the kit, with every made layer let go at its end instead of stopping dead
  function kit(seed) {
    const k = Kit(SR, seed);
    ['nz', 'th', 'mo'].forEach((f) => { const g = k[f]; k[f] = function () { const b = g.apply(null, arguments); return D.fade(b, 0, Math.min(k.n(0.05), b.length >> 2)); }; });
    return k;
  }

  // ------------------------------------------------------------------ guns
  /* One line per gun. b = the recording that is its voice (more than one only if they are the same gun), rate = its speed, b2 / g2 /
   * r2 = others laid under it, how loud and at what speed, hold / tau = how long the body stands before it dies away,
   * crack / snap = the bright front, t0..thump = the falling thump under it, low = a dull shove of air, drive = how hard it is
   * pushed (dense, not louder), pf / pd = where it is lifted to cut through on small speakers, lo = the thump's share, mech = [what, when, how loud]: the action, heard only by whoever holds it. */
  const GUNS = {
    pistol:   { vol: 0.86, pf: 1500, pd: 5, lo: 0.42, b: ['gun.pistol.3'], b2: ['gun.pistol.1', 'gun.pistol.4', 'gun.pistol.2'], g2: 0.6, r2: 1, rate: 1.05, len: 0.34, hold: 0.03, tau: 0.062, hp: 2600, crack: 0.75, snapF: 3000, snap: 0.5, t0: 215, t1: 74, tf: 0.02, tt: 0.05, thump: 0.6, lowF: 420, low: 0.7, drive: 1.9, mech: [['slide', 0.028, 0.3]] },
    revolver: { vol: 1.2, pf: 2100, pd: 4, lo: 0.6, b: ['gun.magnum.1'], b2: ['gun.big.2', 'gun.big.1'], g2: 0.5, r2: 0.95, rate: 0.98, len: 0.5, hold: 0.05, tau: 0.11, hp: 2200, crack: 0.9, snapF: 2400, snap: 0.55, t0: 170, t1: 50, tf: 0.03, tt: 0.1, thump: 1.05, lowF: 330, low: 0.7, drive: 2.4, mech: [['click', 0.09, 0.1]] },
    smg:      { vol: 0.72, pf: 2500, pd: 5, lo: 0.34, b: ['gun.smg.1', 'gun.smg.3', 'gun.smg.2'], b2: null, g2: 0, r2: 1, rate: 1.04, len: 0.24, hold: 0.022, tau: 0.045, hp: 2900, crack: 0.6, snapF: 2700, snap: 0.45, t0: 205, t1: 84, tf: 0.016, tt: 0.036, thump: 0.8, lowF: 460, low: 0.4, drive: 1.8, mech: [['bolt', 0.026, 0.34], ['bolt', 0.052, 0.2]] },
    rifle:    { vol: 1, pf: 3000, pd: 8, lo: 0.42, b: ['gun.rifle.1', 'gun.rifle.2', 'gun.rifle.3'], b2: ['gun.rifle.4'], g2: 0.7, r2: 1, rate: 1, len: 0.34, hold: 0.032, tau: 0.06, hp: 2400, crack: 1, snapF: 3300, snap: 0.6, t0: 180, t1: 60, tf: 0.024, tt: 0.045, thump: 0.62, lowF: 380, low: 0.95, drive: 2.2, mech: [['bolt', 0.03, 0.3], ['bolt', 0.064, 0.18]] },
    rifle2:   { vol: 1.12, pf: 1700, pd: 6, lo: 0.55, b: ['gun.battle.1'], b2: ['gun.battle.2', 'gun.rifle.4'], g2: 0.5, r2: 0.9, rate: 0.95, len: 0.4, hold: 0.04, tau: 0.075, hp: 2100, crack: 0.95, snapF: 2700, snap: 0.6, t0: 160, t1: 50, tf: 0.03, tt: 0.076, thump: 0.85, lowF: 330, low: 0.95, drive: 2.4, mech: [['bolt', 0.036, 0.3], ['bolt', 0.078, 0.2]] },
    shotgun:  { vol: 1.26, pf: 1300, pd: 4, lo: 0.66, b: ['gun.shot.1'], b2: ['gun.shot.2', 'gun.shot.3'], g2: 0.5, r2: 0.95, rate: 0.97, len: 0.56, hold: 0.05, tau: 0.11, hp: 1900, crack: 0.75, snapF: 1900, snap: 0.6, t0: 145, t1: 42, tf: 0.036, tt: 0.12, thump: 1.2, lowF: 290, low: 0.95, drive: 2.7, mech: [] },
    shotgun2: { vol: 1.38, pf: 1000, pd: 4, lo: 0.72, b: ['gun.shot.2'], b2: ['gun.shot.1', 'gun.big.3'], g2: 0.5, r2: 0.9, rate: 0.88, len: 0.62, hold: 0.055, tau: 0.13, hp: 1700, crack: 0.75, snapF: 1700, snap: 0.6, t0: 135, t1: 38, tf: 0.04, tt: 0.14, thump: 1.3, lowF: 260, low: 1.05, drive: 2.9, mech: [] },
    sniper:   { vol: 1.4, pf: 2300, pd: 6, lo: 0.6, b: ['gun.big.1'], b2: ['gun.big.2', 'gun.big.3'], g2: 0.7, r2: 0.95, rate: 0.96, len: 0.62, hold: 0.055, tau: 0.14, hp: 2300, crack: 1.25, snapF: 2600, snap: 0.75, t0: 150, t1: 38, tf: 0.036, tt: 0.13, thump: 0.95, lowF: 280, low: 1.15, drive: 2.8, mech: [] },
    mg:       { vol: 1, pf: 1500, pd: 9, lo: 0.52, b: ['gun.mg.1', 'gun.mg.2', 'gun.mg.3'], b2: ['gun.rifle.1', 'gun.rifle.3', 'gun.rifle.2'], g2: 1.1, r2: 0.84, rate: 1, len: 0.36, hold: 0.034, tau: 0.062, hp: 2100, crack: 0.95, snapF: 2500, snap: 0.6, t0: 155, t1: 52, tf: 0.026, tt: 0.066, thump: 0.8, lowF: 330, low: 1, drive: 2.5, mech: [['bolt', 0.03, 0.42], ['bolt', 0.058, 0.28]] }
  };
  // a dull blow: mostly noise round the note, only a little of the note itself (a clean falling tone sounds like a drum machine)
  function slam(k, f0, f1, tau) {
    const b = k.buf(Math.min(0.9, tau * 7 + 0.03));
    k.add(b, k.nz(0.6, 'bp', k.j(f1 * 1.9), 0.9, tau * 0.8, 0.0006), 1); k.add(b, k.nz(0.6, 'lp', f1 * 1.3, 0.8, tau, 0.001), 0.7); k.add(b, k.th(0.6, f0, f1, 0.012, tau * 0.8), 0.3);
    return D.norm(b);
  }
  // struck metal: a catch, a bolt, a magazine seating. Partials of a small steel part, a tick of noise, a knock under it
  function clack(k, f, tau, low) {
    const b = k.buf(0.16);
    k.add(b, k.metal(0.15, f, [1, 1.58, 2.41, 3.3, 4.6, 6.1], tau * 0.7, 0.3), 0.5);
    k.add(b, k.nz(0.03, 'bp', f * 2.2, 0.8, 0.003), 0.8); k.add(b, k.nz(0.06, 'bp', f * 0.9, 0.7, 0.006), 0.6);
    if (low) k.add(b, slam(k, low * 1.4, low, 0.018), 0.7);
    return D.norm(b);
  }
  // a click cut from a recording (a camera's film lever, a vice, karabiners), or a made one
  function tick(k, name, rate, f) { const r = k.rec(name); return r ? D.norm(D.rate(r, k.j(rate || 1, 0.03))) : clack(k, f || 2200, 0.008); }
  function scrape(k, sec, f0, f1, q) { const b = k.noise(sec); k.sweep(b, 'bp', f0, f1, q || 1.2); D.fade(b, k.n(sec * 0.3), k.n(sec * 0.3)); return D.norm(b); }

  function body(k, g, v) {                                                 // the recorded middle of the shot, held and let go
    let b = k.rec(pick(g.b, v));
    if (b) {
      b = D.norm(D.rate(b, g.rate * k.j(1, 0.025))); const c = g.b2 && k.rec(pick(g.b2, v));       // always the same gun, with another under it that changes
      if (c) { const o = k.buf(g.len); k.add(o, b, 1); k.add(o, D.norm(D.rate(c, g.r2 * k.j(1, 0.025))), g.g2); b = o; }
    } else { b = k.buf(g.len); k.add(b, k.nz(0.35, 'bp', k.j(900), 0.7, g.tau * 0.6, 0.0004), 1); k.add(b, k.nz(0.35, 'bp', k.j(420), 0.8, g.tau, 0.0004), 0.85); }
    const h = k.n(g.hold), kd = Math.exp(-1 / (g.tau * SR));
    let e = 1; for (let i = 0; i < b.length; i++) { b[i] *= e; if (i > h) e *= kd; }
    return D.norm(k.hp(b, 75, 0.7));
  }
  function shot(k, g, v) {
    const hi = k.buf(g.len), lo = k.buf(g.len);
    k.add(hi, body(k, g, v), 1);
    k.add(hi, k.nz(0.02, 'hp', k.j(g.hp), 0.7, 0.0013), g.crack);
    k.add(hi, k.nz(0.06, 'bp', k.j(g.snapF), 0.6, 0.006), g.snap);
    k.add(lo, k.th(Math.min(g.len, 0.5), k.j(g.t0, 0.04), k.j(g.t1, 0.04), g.tf, g.tt), g.thump);
    k.add(lo, k.nz(Math.min(g.len, 0.4), 'lp', k.j(g.lowF), 0.7, g.tt * 0.8, 0.0015), g.low);
    k.pk(hi, g.pf, 0.6, g.pd); k.pk(hi, 6500, 0.6, g.pd * 0.5);
    k.clip(D.norm(hi), g.drive); k.clip(D.norm(lo), g.drive * 0.8);         // driven apart, so the thump thickens without flattening the crack on top of it
    return [hi, lo];
  }
  Object.keys(GUNS).forEach((id) => {
    const g = GUNS[id], big = g.thump > 1.15;
    // in your own hands: wide, heavy, with the action working
    S('own.' + id, { vars: id === 'rifle' || id === 'mg' || id === 'pistol' ? 4 : 3, prio: 3, loud: -9, vol: g.vol, jit: 0.018, peak: 0.95, rev: 0.12 }, (k, v) => {
      const p = shot(k, g, v), m = D.mix(p[0], p[1], g.lo * 1.15, 0);
      const s = body(k, g, v + 1); k.hp(s, 420); k.lp(s, 7000);              // the first echo, left and right not alike
      g.mech.forEach((q) => { const c = k.rec(q[0] === 'slide' ? pick(['click.3', 'click.2'], v) : q[0] === 'click' ? 'click.5' : pick(['click.1', 'clang.1', 'click.4'], v)); k.add(m, c ? D.norm(D.rate(c, k.j(q[0] === 'bolt' ? 0.92 : 1.05, 0.04))) : clack(k, k.j(1800), 0.01), q[2], q[1]); });
      const L = m.slice(), R = m.slice();
      k.add(L, s, 0.24, 0.0085); k.add(R, s, -0.2, 0.0125); k.add(L, s, -0.09, 0.027); k.add(R, s, 0.11, 0.023);
      return [L, R];
    });
    // somebody else's, close by
    S('gun.' + id, { vars: 3, prio: 2, loud: -9, vol: g.vol, jit: 0.03, ref: big ? 9 : 7, roll: 1, lpd: 34, max: 170, peak: 0.95, sos: true, rev: 0.3 }, (k, v) => {
      const p = shot(k, g, v); return D.mix(p[0], p[1], g.lo * 0.8, 0);
    });
  });
  // the pistol with its silencer on: a cough of gas, and the slide, which is now the loudest part
  const quiet = (k, v) => {
    const b = k.buf(0.26);
    k.add(b, k.nz(0.12, 'bp', k.j(1500), 0.5, 0.02, 0.0012), 1); k.add(b, k.nz(0.2, 'lp', k.j(520), 0.7, 0.034, 0.002), 0.8);
    k.add(b, k.th(0.12, 170, 78, 0.02, 0.03), 0.6); k.add(b, k.nz(0.02, 'hp', 3000, 0.7, 0.0015), 0.18);
    k.add(b, tick(k, pick(['click.3', 'click.2', 'click.4'], v), 1.02), 0.34, 0.02); k.add(b, tick(k, pick(['click.1', 'click.3'], v), 1.1), 0.2, 0.058);
    return b;
  };
  S('own.quiet', { vars: 4, prio: 3, vol: 0.42, jit: 0.02, peak: 0.9, rev: 0.12 }, (k, v) => { const b = quiet(k, v), L = b.slice(), R = b.slice(), s = k.nz(0.16, 'bp', 1100, 0.6, 0.03, 0.004); k.add(L, s, 0.12, 0.009); k.add(R, s, -0.12, 0.013); return [L, R]; });
  S('gun.quiet', { vars: 3, prio: 2, vol: 0.42, ref: 3, lpd: 20, max: 40, peak: 0.9 }, quiet);
  // the grenade gun's hollow knock, and the rocket leaving: a bang, then the motor tearing away
  const thoonk = (k) => {
    const b = k.buf(0.5);
    k.add(b, k.th(0.4, 240, 88, 0.03, 0.05), 0.7); k.add(b, k.nz(0.3, 'bp', k.j(340), 1.6, 0.05, 0.001), 0.9); k.add(b, k.nz(0.3, 'lp', 900, 0.8, 0.045, 0.001), 1); const g = k.rec('gun.shot.3'); if (g) k.add(b, D.rate(g, 0.7), 0.5);
    k.add(b, k.nz(0.02, 'hp', 2200, 0.7, 0.0018), 0.35); k.add(b, clack(k, k.j(1500), 0.012, 180), 0.3, 0.07);
    return k.clip(D.norm(b), 1.8);
  };
  S('own.gl', { prio: 3, loud: -9, vol: 0.85, peak: 0.95, rev: 0.15 }, thoonk);
  S('gun.gl', { prio: 2, loud: -9, vol: 0.85, ref: 7, lpd: 34, max: 170, sos: true, peak: 0.95 }, thoonk);
  const rocket = (k, v) => {
    const b = k.buf(1.5), w = k.noise(1.5), h = k.rec('gun.shot.2');
    k.sweep(w, 'bp', 2600, 500, 0.5); k.env(w, [[0, 0], [0.02, 1], [0.35, 0.75], [1.5, 0]]);
    if (h) k.add(b, D.rate(h, 0.8), 0.9); k.add(b, k.th(0.5, 130, 40, 0.05, 0.13), 1);
    k.add(b, D.norm(w), 0.75); const r = k.noise(1.4); k.lp(r, 300); k.env(r, [[0, 0], [0.03, 1], [1.4, 0]]); k.add(b, D.norm(r), 0.6);
    return k.clip(D.norm(b), 2);
  };
  S('own.rl', { vars: 2, prio: 3, loud: -9, vol: 1.25, peak: 0.95, fo: 0.3, rev: 0.15 }, rocket);
  S('gun.rl', { vars: 2, prio: 2, loud: -9, vol: 1.25, ref: 9, lpd: 40, max: 220, sos: true, peak: 0.95, fo: 0.3 }, rocket);
  S('motor', { vars: 1, prio: 2, vol: 0.5, ref: 4, max: 160, loop: true, div: 2, peak: 0.8 }, (k) => {           // the rocket in flight
    const b = k.noise(1.1); k.bp(b, 700, 0.5); k.add(b, k.grains(1.1, 400, 2), 1.2); return D.loopify(k.lp(b, 5000), k.n(0.9));
  });

  // the same shots from far off: no crack left, a dull knock and its echo coming back off the hills
  const FAR = { light: [['far.crack.1', 1.12], ['far.crack.2', 1.15], ['far.crack.1', 1.2]], rifle: [['far.crack.3', 1], ['far.crack.2', 0.97], ['far.crack.1', 1]], heavy: [['far.boom.1', 1], ['far.boom.3', 0.9], ['far.boom.2', 0.85]] };
  Object.keys(FAR).forEach((id) => {
    S('far.' + id, { vars: 3, prio: 1, vol: 0.9, jit: 0.03, ref: 34, roll: 1, lpd: 130, max: 330, sos: true, div: 2, peak: 0.9, rev: 0, fo: 0.2 }, (k, v) => {
      const f = pick(FAR[id], v), heavy = id === 'heavy', b = k.buf(heavy ? 1.7 : 1.1);
      const r = k.rec(f[0]); if (r) k.add(b, D.rate(r, f[1]), 0.9); else k.add(b, k.nz(1, 'lp', 900, 0.7, 0.14, 0.002), 0.9);
      k.add(b, slam(k, heavy ? 120 : 170, heavy ? 56 : 90, heavy ? 0.09 : 0.045), heavy ? 0.6 : 0.4);
      k.add(b, k.nz(0.3, 'bp', heavy ? 500 : 800, 0.7, 0.02, 0.002), 0.4);
      return k.lp(b, heavy ? 2600 : 3600, 0.6);
    });
  });
  // how a shot rolls on. Your own in stereo (two recordings, or one early on one side), everybody else's in mono
  const TAIL = { open: ['tail.open.1', 'tail.open.2', 'tail.open.3'], street: ['tail.street.1', 'tail.street.2'], room: ['tail.room.1', 'tail.room.2'], hall: ['boom.1', 'boom.1'] };
  Object.keys(TAIL).forEach((id) => {
    const len = { open: 1.75, street: 1.3, room: 0.62, hall: 2.4 }[id], tau = { open: 0.5, street: 0.32, room: 0.13, hall: 0.7 }[id], top = { open: 3800, street: 5200, room: 6500, hall: 3400 }[id];
    const side = (k, v) => {
      const b = k.buf(len); let r = k.rec(pick(TAIL[id], v));
      if (r) { if (id === 'hall') { r = r.slice(k.n(0.09)); k.hp(r, 90); } k.add(b, D.norm(D.rate(r, k.j(1, 0.03))), 1); }
      const n = k.noise(len); k.env(n, [[0, 0], [0.012, 1], [len, 1]]); k.dec(n, tau * 0.55, 0); k.sweep(n, 'lp', top, 420, 0.7, tau); k.hp(n, 120);
      k.add(b, D.norm(n), r ? 0.35 : 1);
      if (id === 'street') [0.075, 0.13, 0.215, 0.31].forEach((t, i) => { const s = k.nz(0.12, 'bp', 1000 - i * 130, 0.6, 0.02, 0.002); k.add(b, s, 0.5 / (1 + i * 0.7), k.j(t, 0.12)); });      // the fronts of the houses answering
      if (id === 'room') [0.011, 0.019, 0.031, 0.047].forEach((t, i) => k.add(b, k.nz(0.06, 'bp', 1300 - i * 160, 0.6, 0.012, 0.001), 0.5 / (1 + i * 0.5), k.j(t, 0.15)));
      k.env(b, [[0, 0], [0.018, 1], [len * 0.45, 0.85], [len, 0]]);
      return k.lp(k.hp(b, 70), top);
    };
    S('tail.' + id, { vars: id === 'open' ? 3 : 2, prio: 2, vol: 0.5, jit: 0.03, peak: 0.9, div: 1, rev: 0, fo: 0.2 }, (k, v) => [side(k, v), side(k, v + 1)]);
    S('echo.' + id, { vars: 2, prio: 1, vol: 0.4, jit: 0.04, ref: id === 'room' ? 6 : 16, lpd: 90, max: 200, sos: true, peak: 0.9, div: 2, rev: 0, fo: 0.2 }, side);
  });

  // ------------------------------------------------------------------ the gun in the hand
  const H = (name, o, fn) => S(name, Object.assign({ vars: 3, prio: 2, vol: 0.5, ref: 2, lpd: 18, max: 26, jit: 0.04, peak: 0.85, rev: 0.12 }, o), fn);
  H('dry', { vol: 0.45 }, (k, v) => { const b = k.buf(0.16); k.add(b, tick(k, pick(['click.5', 'click.4', 'click.6'], v), 1.1), 1); k.add(b, k.th(0.05, 260, 180, 0.01, 0.012), 0.35); return b; });
  H('magOut', {}, (k, v) => {
    const b = k.buf(0.4); k.add(b, tick(k, pick(['click.6', 'click.2'], v), 1), 0.6);
    k.add(b, scrape(k, 0.12, 2300, 1400), 0.22, 0.035); k.add(b, tick(k, pick(['clip.1', 'clip.3', 'clip.2'], v), 0.9), 0.55, 0.12); k.add(b, clack(k, k.j(820), 0.018, 170), 0.5, 0.135); return b;
  });
  H('magIn', { vol: 0.6 }, (k, v) => {
    const b = k.buf(0.42); k.add(b, scrape(k, 0.09, 1400, 2500), 0.2);
    k.add(b, tick(k, pick(['clip.2', 'clip.1', 'clip.2'], v), 0.85), 0.5, 0.085); k.add(b, clack(k, k.j(900), 0.02, 150), 0.85, 0.09); k.add(b, tick(k, pick(['click.5', 'click.1'], v), 1), 0.5, 0.15); return b;
  });
  H('slide', { vol: 0.6 }, (k, v) => {
    const b = k.buf(0.4); k.add(b, scrape(k, 0.08, 1700, 2900, 2), 0.25); k.add(b, tick(k, pick(['click.3', 'click.1'], v), 0.95), 0.6, 0.075);
    k.add(b, clack(k, k.j(1500), 0.012, 210), 0.8, 0.185); k.add(b, tick(k, 'clang.1', 1.25), 0.45, 0.187); return b;
  });
  H('bolt', { vol: 0.65 }, (k, v) => {
    const b = k.buf(0.5); k.add(b, tick(k, pick(['click.2', 'click.4'], v), 0.9), 0.4); k.add(b, scrape(k, 0.1, 1500, 2600, 2), 0.28, 0.02);
    k.add(b, clack(k, k.j(1250), 0.013, 190), 0.7, 0.105); k.add(b, scrape(k, 0.06, 2600, 1700, 2), 0.22, 0.2); k.add(b, clack(k, k.j(1020), 0.018, 150), 1, 0.255); k.add(b, tick(k, 'clang.1', 1.05), 0.55, 0.257); return b;
  });
  H('shell', { vol: 0.5 }, (k, v) => { const b = k.buf(0.3); k.add(b, scrape(k, 0.09, 900, 1900), 0.3); k.add(b, tick(k, pick(['click.1', 'click.6', 'click.4'], v), 0.85), 0.8, 0.085); k.add(b, k.th(0.06, 240, 150, 0.01, 0.014), 0.45, 0.085); return b; });
  H('pump', { vol: 0.75 }, (k, v) => {
    const b = k.buf(0.5); k.add(b, scrape(k, 0.09, 700, 1700, 0.9), 0.4); k.add(b, clack(k, k.j(760), 0.016, 170), 0.85, 0.08); k.add(b, tick(k, pick(['click.4', 'click.1'], v), 0.8), 0.5, 0.08);
    k.add(b, scrape(k, 0.08, 1700, 800, 0.9), 0.36, 0.19); k.add(b, clack(k, k.j(620), 0.02, 130), 1, 0.27); k.add(b, tick(k, 'clang.1', 0.9), 0.5, 0.272); return b;
  });
  H('open', { vol: 0.55 }, (k, v) => { const b = k.buf(0.3); k.add(b, tick(k, pick(['click.5', 'click.6'], v), 0.85), 0.8); k.add(b, clack(k, k.j(980), 0.02, 160), 0.7, 0.05); k.add(b, tick(k, 'clip.3', 1.05), 0.35, 0.09); return b; });
  H('close', { vol: 0.6 }, (k, v) => { const b = k.buf(0.26); k.add(b, clack(k, k.j(880), 0.018, 140), 1); k.add(b, tick(k, pick(['clang.1', 'click.5'], v), 1), 0.7, 0.003); return b; });
  H('pin', { vol: 0.5 }, (k, v) => { const b = k.buf(0.34); k.add(b, tick(k, pick(['clip.2', 'clip.1'], v), 1.5), 0.7); k.add(b, k.metal(0.28, k.j(3900, 0.04), [1, 1.51, 2.3], 0.05, 0.6), 0.3, 0.02); k.add(b, tick(k, 'click.4', 1.2), 0.6, 0.14); return b; });
  H('holster', { vol: 0.4 }, (k, v) => { const b = k.buf(0.34), c = k.noise(0.3); k.bp(c, k.j(900), 0.6); k.env(c, [[0, 0], [0.05, 1], [0.12, 0.35], [0.2, 0.7], [0.3, 0]]); k.add(b, D.norm(c), 0.7); k.add(b, tick(k, pick(['click.6', 'clip.3'], v), 0.8), 0.35, 0.15); return b; });
  H('brass', { vars: 4, prio: 0, vol: 0.28, ref: 1.6, max: 12, peak: 0.8 }, (k, v) => { const r = k.rec('shell.' + (1 + v % 4)); return r ? r : k.metal(0.3, k.j(4700), [1, 1.34, 1.9, 2.6], 0.05); });
  H('clink', { prio: 1, vol: 0.45, max: 30 }, (k, v) => { const b = k.buf(0.3); k.add(b, tick(k, pick(['clip.1', 'clip.3', 'clang.1'], v), 0.85), 1); k.add(b, k.th(0.08, 300, 180, 0.01, 0.02), 0.4); return b; });     // a grenade or a dropped gun on the paving

  // ------------------------------------------------------------------ what a round hits
  const I = (name, o, fn) => S(name, Object.assign({ vars: 4, prio: 1, vol: 0.55, ref: 3.5, lpd: 40, max: 95, jit: 0.06, peak: 0.9, rev: 0.3 }, o), fn);
  const grit = (k, sec, rate, f, tau) => { const g = k.grains(sec, rate, 2.2); k.dec(g, tau, 0.002); k.bp(g, f, 0.6); return D.norm(g); };       // crumbs coming down
  I('hit.stone', {}, (k, v) => { const b = k.buf(0.5); k.add(b, k.rec('hit.stone.' + (1 + v % 4), () => k.nz(0.05, 'hp', 2400, 0.7, 0.004)), 0.9); k.add(b, k.nz(0.06, 'bp', k.j(2300), 0.7, 0.008), 0.8); k.add(b, slam(k, 300, 120, 0.02), 0.6); k.add(b, grit(k, 0.45, 260, 3300, 0.13), 0.45, 0.02); return b; });
  I('hit.plaster', { vol: 0.5 }, (k, v) => { const b = k.buf(0.6), r = k.rec('step.gravel.' + (2 + v % 2)); k.add(b, k.nz(0.08, 'bp', k.j(1100), 0.6, 0.016), 1); k.add(b, slam(k, 230, 95, 0.026), 0.7); k.add(b, grit(k, 0.55, 420, 2300, 0.16), 0.5, 0.02); if (r) k.add(b, D.rate(r, 1.25), 0.3, 0.05); return b; });
  I('hit.metal', { vol: 0.6 }, (k, v) => { const b = k.buf(0.8); k.add(b, k.rec(pick(['hit.metal.1', 'hit.metal.2', 'hit.metal.4', 'hit.metal.3'], v), () => k.metal(0.6, k.j(900), [1, 1.6, 2.4, 3.7], 0.09)), 0.85); k.add(b, k.nz(0.03, 'hp', 2600, 0.7, 0.003), 0.7); k.add(b, slam(k, 340, 150, 0.018), 0.4); return b; });
  I('hit.car', { vol: 0.6 }, (k, v) => { const b = k.buf(0.6); k.add(b, k.rec(pick(['hit.sheet.1', 'hit.sheet.2', 'hit.metal.5', 'hit.sheet.1'], v), () => k.metal(0.5, k.j(420), [1, 1.7, 2.3, 3.4], 0.07)), 0.8); k.add(b, k.nz(0.04, 'bp', 2700, 0.6, 0.005), 0.7); k.add(b, slam(k, 260, 95, 0.03), 0.6); return k.env(b, [[0, 1], [0.2, 0.6], [0.6, 0]]); });
  I('hit.wood', {}, (k, v) => { const b = k.buf(0.4); k.add(b, k.rec('hit.wood.' + (1 + v % 4), () => k.metal(0.3, k.j(420), [1, 1.9, 2.8], 0.02)), 0.9); k.add(b, k.nz(0.05, 'bp', k.j(1700), 0.7, 0.007), 0.6); k.add(b, slam(k, 240, 110, 0.024), 0.5); k.add(b, grit(k, 0.35, 150, 2600, 0.08), 0.3, 0.03); return b; });
  I('hit.dirt', { vol: 0.5 }, (k, v) => { const b = k.buf(0.6); k.add(b, slam(k, 200, 70, 0.034), 1); k.add(b, k.nz(0.2, 'lp', k.j(900), 0.7, 0.03, 0.001), 0.8); const r = k.rec('step.earth.' + (1 + v % 5)); if (r) k.add(b, D.rate(r, 0.9), 0.5, 0.03); k.add(b, grit(k, 0.5, 200, 1500, 0.14), 0.4, 0.05); return b; });
  I('hit.sand', { vol: 0.45 }, (k) => { const b = k.buf(0.5); k.add(b, slam(k, 170, 70, 0.028), 0.8); const s = k.noise(0.4); k.bp(s, 2600, 0.5); k.dec(s, 0.07, 0.006); k.add(b, D.norm(s), 0.6); return b; });
  I('hit.cloth', { vol: 0.35, max: 40 }, (k) => { const b = k.buf(0.3); k.add(b, k.nz(0.2, 'bp', k.j(700), 0.6, 0.03, 0.003), 1); k.add(b, slam(k, 150, 80, 0.03), 0.6); return b; });
  I('hit.leaf', { vol: 0.35, max: 50 }, (k) => { const b = k.noise(0.4); k.bp(b, k.j(3800), 0.5); D.mul(b, D.map(k.grains(0.4, 300, 1.5), (x) => 0.3 + Math.abs(x))); return k.dec(b, 0.09, 0.004); });
  I('hit.flesh', { prio: 2, vol: 0.6, ref: 4, max: 60 }, (k, v) => { const b = k.buf(0.3); k.add(b, k.nz(0.1, 'bp', k.j(620), 0.7, 0.018, 0.0006), 1); k.add(b, slam(k, 180, 74, 0.034), 0.9); k.add(b, k.nz(0.03, 'hp', 2400, 0.7, 0.003), 0.35); const r = k.rec('fall.1'); if (r) k.add(b, D.rate(r, 1.7 + 0.15 * (v % 3)), 0.35); return b; });
  I('hit.water', { vol: 0.5 }, (k, v) => { const b = k.buf(0.8); k.add(b, k.rec('splash.small.' + (1 + v % 3), () => k.nz(0.5, 'bp', 1500, 0.5, 0.1, 0.01)), 1); k.add(b, k.nz(0.03, 'hp', 1800, 0.7, 0.004), 0.3); return b; });
  I('hit.glass', { vol: 0.5 }, (k, v) => { const b = k.buf(0.7); k.add(b, k.rec('glass.small.' + (1 + v % 2), () => k.metal(0.5, k.j(3600), [1, 1.37, 1.9, 2.6], 0.05)), 1); return b; });
  S('glass', { vars: 4, prio: 2, vol: 0.8, ref: 6, lpd: 60, max: 120, jit: 0.05, peak: 0.95, rev: 0.35, fo: 0.2 }, (k, v) => { const b = k.buf(1.5); k.add(b, k.rec('glass.' + (1 + v % 4), () => k.metal(0.8, k.j(3200), [1, 1.37, 1.9, 2.6], 0.1)), 1); k.add(b, k.nz(0.04, 'hp', 2200, 0.7, 0.005), 0.5); k.add(b, slam(k, 260, 120, 0.02), 0.3); return b; });
  // a round skipping off stone or steel: the spin-down everybody knows
  I('rico', { vars: 5, vol: 0.32, max: 60, peak: 0.8 }, (k, v) => {
    const len = 0.34 + 0.09 * (v % 3), n = k.n(len), f0 = k.r(2600, 4300), f1 = f0 * k.r(0.38, 0.55), b = new Float32Array(n), w = k.r(38, 70); let ph = 0;
    for (let i = 0; i < n; i++) { const u = i / n, f = f0 + (f1 - f0) * Math.pow(u, 0.7); ph += TAU * f / SR; b[i] = (Math.sin(ph) + 0.35 * Math.sin(2.01 * ph)) * (0.65 + 0.35 * Math.sin(TAU * w * i / SR)); }
    const s = k.noise(len); k.bp(s, f0 * 0.8, 1.4); k.add(b, D.norm(s), 0.35); return k.dec(b, len * 0.3, 0.003);
  });
  // a round going past your head: the snap comes first, then what is left of it tearing by
  S('whiz', { vars: 5, prio: 2, vol: 0.7, jit: 0.06, ref: 2.2, lpd: 60, max: 30, peak: 0.95, rev: 0.2 }, (k, v) => {
    const b = k.buf(0.36), w = k.noise(0.3); k.sweep(w, 'bp', k.r(3600, 5200), k.r(900, 1400), 1.1, 0.07); k.env(w, [[0, 0.3], [0.03, 1], [0.3, 0]]); k.dec(w, 0.07, 0.002);
    k.add(b, k.nz(0.02, 'hp', 1900, 0.7, 0.0018), v % 5 === 4 ? 0.3 : 1); k.add(b, k.nz(0.04, 'bp', k.j(1500), 0.8, 0.005), 0.5); k.add(b, D.norm(w), 0.6, 0.004); return b;
  });

  // ------------------------------------------------------------------ bodies and blows
  const B = (name, o, fn) => S(name, Object.assign({ vars: 4, prio: 2, vol: 0.7, ref: 3, lpd: 30, max: 40, jit: 0.06, peak: 0.92, rev: 0.25 }, o), fn);
  B('punch', {}, (k, v) => { const b = k.buf(0.3), r = k.rec('thump.' + (1 + v % 2)); k.add(b, k.nz(0.05, 'bp', k.j(1500), 0.6, 0.007), 0.8); k.add(b, k.nz(0.12, 'bp', k.j(480), 0.7, 0.024), 0.9); k.add(b, slam(k, 210, 72, 0.045), 1); if (r) k.add(b, D.rate(r, 1.5), 0.4); return k.clip(D.norm(b), 1.8); });
  B('punch.hard', { vol: 0.9 }, (k, v) => { const b = k.buf(0.42), r = k.rec('thump.' + (3 + v % 2)); k.add(b, k.nz(0.05, 'bp', k.j(1800), 0.6, 0.007), 0.9); k.add(b, k.nz(0.16, 'bp', k.j(420), 0.7, 0.034), 1); k.add(b, slam(k, 190, 54, 0.07), 1.2); if (r) k.add(b, D.rate(r, 1.35), 0.5); const w = k.rec('hit.wood.4'); if (w) k.add(b, D.rate(w, 0.8), 0.25); return k.clip(D.norm(b), 2.2); });
  B('block', { vol: 0.6 }, (k, v) => { const b = k.buf(0.3); k.add(b, k.nz(0.08, 'bp', k.j(850), 0.7, 0.014), 1); k.add(b, slam(k, 230, 110, 0.03), 0.8); if (v & 1) k.add(b, tick(k, 'clip.3', 0.8), 0.3); return b; });
  B('slash', { vol: 0.6 }, (k) => { const b = k.buf(0.3), s = k.noise(0.12); k.sweep(s, 'bp', 5200, 1800, 1); D.fade(s, k.n(0.012), k.n(0.07)); k.add(b, D.norm(s), 0.8); k.add(b, k.nz(0.1, 'bp', 700, 0.7, 0.022), 0.7, 0.02); return b; });
  B('swing', { vars: 3, prio: 1, vol: 0.35, max: 14 }, (k, v) => k.rec('swing.' + (1 + v % 3), () => { const s = k.noise(0.25); k.sweep(s, 'bp', 600, 1500, 0.8); D.fade(s, k.n(0.1), k.n(0.1)); return s; }));
  B('fall', { vars: 3, vol: 0.7, max: 45 }, (k, v) => { const b = k.buf(0.7), r = k.rec('fall.1'), t = k.rec('thump.' + (1 + v % 4)); if (r) k.add(b, D.rate(r, 0.92 + 0.06 * v), 1); k.add(b, slam(k, 120, 48, 0.07), r ? 0.5 : 1); if (t) k.add(b, D.rate(t, 0.95), 0.35, 0.09); const c = k.noise(0.4); k.bp(c, 900, 0.5); k.dec(c, 0.08, 0.02); k.add(b, D.norm(c), 0.22, 0.02); return b; });
  B('thud', { vars: 3, vol: 0.8 }, (k, v) => { const b = k.buf(0.5), r = k.rec(pick(['thump.3', 'fall.1', 'thump.4'], v)); if (r) k.add(b, r, 0.8); k.add(b, slam(k, 110, 44, 0.08), 0.9); k.add(b, k.nz(0.1, 'lp', 700, 0.7, 0.02), 0.4); return b; });
  // you, hit: felt more than heard
  B('ouch', { vars: 3, prio: 3, vol: 0.55, max: 9 }, (k) => { const b = k.buf(0.3); k.add(b, k.nz(0.1, 'bp', k.j(500), 0.7, 0.02), 1); k.add(b, slam(k, 150, 58, 0.06), 1.1); k.add(b, k.nz(0.03, 'hp', 2000, 0.7, 0.004), 0.3); return k.clip(D.norm(b), 1.6); });

  // ------------------------------------------------------------------ voices: struck, going down, running away
  const V = (name, list, o) => S(name, Object.assign({ vars: list.length, prio: 2, vol: 0.6, ref: 4.5, lpd: 45, max: 60, jit: 0.02, peak: 0.9, rev: 0.35 }, o), (k, v) => {
    const r = k.rec(list[v]); if (!r) return k.buf(0.02);                     // no made voices: silence is better
    return k.hp(o && o.raw ? r : D.squash(r, 0.3, 2.2, 0.004, 0.08, SR), 110);
  });
  V('hurt', ['hurt.a.1', 'hurt.a.2', 'hurt.a.3', 'hurt.a.4', 'hurt.a.5']);
  V('down', ['down.a.1', 'down.c.1', 'down.a.2', 'down.c.2', 'down.a.3', 'down.c.3', 'down.c.4'], { vol: 0.7 });
  V('mine', ['hurt.b.1', 'hurt.b.2', 'hurt.b.3', 'hurt.b.4', 'hurt.b.5'], { prio: 3, vol: 0.4, max: 9 });      // the agent's own voice, nobody else's
  V('mine.down', ['down.b.1', 'down.b.2'], { prio: 3, vol: 0.55, max: 9 });
  V('scream', ['scream.1', 'scream.2', 'scream.3'], { prio: 1, vol: 0.42, ref: 7, max: 90, jit: 0.05, raw: true });

  // ------------------------------------------------------------------ steps
  const F = (name, clips, o, extra) => S(name, Object.assign({ vars: clips.length, prio: 1, vol: 0.4, ref: 2.4, lpd: 26, max: 34, jit: 0.05, peak: 0.85, rev: 0.22 }, o), (k, v) => {
    let r = k.rec(clips[v]); r = r ? D.rate(r, (o.rate || 1) * k.j(1, 0.03)) : (() => { const b = k.buf(0.2); k.add(b, k.nz(0.05, 'bp', 1500, 0.6, 0.01), 0.7); k.add(b, k.th(0.1, 170, 85, 0.012, 0.02), 1); return b; })();
    D.squash(r, 0.35, 2, 0.001, 0.05, SR); if (extra) r = extra(k, r, v) || r;
    return r;
  });
  const run = (p, n) => Array.from({ length: n }, (_, i) => p + '.' + (i + 1));
  const heel = (g, f0, f1) => (k, b) => { k.add(b, slam(k, f0 || 150, f1 || 78, 0.02), g); };                      // the weight behind the shoe: the recordings are light
  F('step.stone', run('step.stone', 8), { rate: 0.96 }, heel(0.35));
  F('step.boot', run('step.boot', 6), { vol: 0.5, rate: 0.93 }, heel(0.45, 130, 66));
  F('step.wood', run('step.wood', 6), { vol: 0.45 }, heel(0.5, 180, 92));
  F('step.earth', run('step.earth', 5), { vol: 0.42 }, heel(0.4, 120, 62));
  F('step.grass', run('step.earth', 5), { vol: 0.36 }, (k, b) => { const s = k.noise(0.24); k.bp(s, k.j(3400), 0.5); k.env(s, [[0, 0], [0.05, 1], [0.12, 0.35], [0.24, 0]]); k.lp(b, 1500); k.add(b, D.norm(s), 0.3); });
  F('step.gravel', run('step.gravel', 5), { vol: 0.4 }, heel(0.25, 130, 70));
  F('step.metal', ['step.metal.1', 'hit.sheet.1', 'step.metal.1', 'hit.sheet.2'], { vol: 0.42 }, (k, b, v) => { if (v & 1) { k.lp(b, 1800); k.dec(b, 0.05, 0.002); } k.add(b, slam(k, 190, 96, 0.026), 0.4); });
  F('step.water', run('step.water', 4), { vol: 0.45 });
  F('step.cloth', run('step.earth', 5), { vol: 0.24 }, (k, b) => { k.lp(b, 700); k.add(b, slam(k, 120, 66, 0.026), 0.5); });
  // clothes and straps moving with a quick turn, a crouch, a landing
  S('rustle', { vars: 4, prio: 0, vol: 0.16, ref: 1.6, max: 10, peak: 0.8, div: 2, rev: 0.1 }, (k) => { const len = k.r(0.18, 0.3), b = k.noise(len); k.bp(b, k.j(2300), 0.5); k.env(b, [[0, 0], [len * 0.3, 1], [len * 0.55, 0.4], [len * 0.7, 0.7], [len, 0]]); return b; });

  // ------------------------------------------------------------------ explosions
  const blast = (k, v, len) => {
    const b = k.buf(len), hi = k.buf(len), r = k.rec('boom.1'), s = k.rec(pick(['gun.big.3', 'gun.shot.1'], v));
    k.add(hi, k.nz(0.03, 'hp', 1500, 0.7, 0.003), 1); k.add(hi, k.nz(0.5, 'bp', k.j(620), 0.5, 0.075, 0.001), 1); if (s) k.add(hi, D.rate(s, 0.66), 0.7);
    if (r) k.add(hi, D.rate(r, 0.78 + 0.07 * (v % 3)), 0.8);
    k.add(b, k.th(Math.min(len, 1.4), k.j(105), 27, 0.09, 0.32, 0.001), 1.25); const n = k.noise(len); k.sweep(n, 'lp', 1100, 90, 0.7, 0.22); k.env(n, [[0, 0], [0.006, 1], [len, 1]]); k.dec(n, 0.34, 0); k.add(b, D.norm(n), 1);
    k.clip(D.norm(hi), 2.6); k.clip(D.norm(b), 2.2);
    return D.norm(D.mix(b, hi, 0.72, 0));
  };
  const rubble = (k, sec) => {                                             // what went up coming down
    const b = k.buf(sec); let i;
    for (i = 0; i < 26; i++) { const t = 0.28 + Math.pow(k.rnd(), 0.7) * (sec - 0.7), r = k.rec(pick(['hit.stone.1', 'hit.stone.2', 'hit.stone.3', 'hit.wood.4', 'hit.stone.4', 'step.gravel.2'], (k.rnd() * 6) | 0)); if (r) k.add(b, D.rate(r, k.r(0.55, 1.15)), k.r(0.15, 0.7) * (1 - 0.6 * t / sec), t); }
    k.add(b, grit(k, sec, 170, 2100, sec * 0.35), 0.4, 0.15); return b;
  };
  S('boom', { vars: 3, prio: 3, loud: -8, vol: 1.5, ref: 11, roll: 1, lpd: 70, max: 420, jit: 0.04, sos: true, peak: 0.98, fo: 0.5, rev: 0.3 }, (k, v) => { const b = blast(k, v, 2.3); k.add(b, rubble(k, 2.2), 0.2); return b; });
  S('boom.far', { vars: 2, prio: 2, loud: -10, vol: 1.2, ref: 50, roll: 1, lpd: 200, max: 700, sos: true, div: 2, peak: 0.95, fo: 0.8, rev: 0 }, (k, v) => { const b = blast(k, v, 2.8), r = k.rec(pick(['far.boom.4', 'far.boom.1'], v)); k.lp(b, 420); D.norm(b); const n = k.noise(2.8); k.lp(n, 260); k.env(n, [[0, 0], [0.05, 1], [0.5, 0.55], [2.8, 0]]); k.add(b, D.norm(n), 0.6); if (r) k.add(b, D.rate(r, 0.8), 0.7, 0.05); return k.lp(b, 1600); });
  S('puff', { vars: 2, prio: 2, vol: 0.6, ref: 5, max: 70, peak: 0.85, fo: 0.4 }, (k) => { const b = k.buf(2.2), h = k.noise(2.2); k.add(b, k.th(0.2, 220, 90, 0.02, 0.05), 0.8); k.add(b, k.nz(0.08, 'bp', 900, 0.7, 0.014), 0.8); k.bp(h, 3600, 0.45); k.env(h, [[0, 0], [0.05, 1], [0.7, 0.6], [2.2, 0]]); k.add(b, D.norm(h), 0.42); return b; });
  // ears ringing after one too near
  S('ring', { vars: 1, prio: 3, vol: 0.2, max: 9, div: 2, peak: 0.8, fo: 1.6, rev: 0 }, (k) => { const b = k.buf(3.4); D.addSine(b, TAU * 5200 / k.sr, 0, 0.6); D.addSine(b, TAU * 5230 / k.sr, 1, 0.4); return k.env(b, [[0, 0], [0.08, 1], [0.8, 0.7], [3.4, 0]]); });

  // ------------------------------------------------------------------ on the screen: short, dry, quiet
  const U = (name, o, fn) => S(name, Object.assign({ vars: 1, prio: 3, vol: 0.3, jit: 0, peak: 0.8, max: 1e9, rev: 0, ui: true }, o), fn);
  U('ui.tick', { vol: 0.16 }, (k) => { const b = k.buf(0.05); k.add(b, k.metal(0.04, 1900, [1, 2.3], 0.005, 0.6), 1); k.add(b, k.nz(0.01, 'hp', 3000, 0.7, 0.001), 0.4); return b; });
  U('ui.ok', { vol: 0.24 }, (k) => { const b = k.buf(0.3); k.add(b, k.metal(0.2, 740, [1, 2, 3.01], 0.05, 0.9), 0.7); k.add(b, k.metal(0.2, 1110, [1, 2, 3.01], 0.06, 0.9), 0.8, 0.07); return b; });
  U('ui.hit', { vars: 3, vol: 0.32, jit: 0.03 }, (k) => { const b = k.buf(0.07); k.add(b, k.metal(0.05, k.j(2300, 0.04), [1, 1.5, 2.2], 0.006, 0.6), 1); k.add(b, k.nz(0.02, 'hp', 2800, 0.7, 0.0016), 0.6); k.add(b, k.th(0.04, 340, 200, 0.008, 0.008), 0.4); return b; });
  U('ui.head', { vars: 2, vol: 0.38, jit: 0.02 }, (k) => { const b = k.buf(0.16); k.add(b, k.metal(0.12, k.j(3300, 0.03), [1, 1.5, 2.2], 0.02, 0.5), 1); k.add(b, k.nz(0.02, 'hp', 3000, 0.7, 0.0016), 0.7); k.add(b, k.th(0.06, 300, 150, 0.012, 0.014), 0.6); return b; });
  U('ui.kill', { vars: 2, vol: 0.42, jit: 0.02 }, (k) => { const b = k.buf(0.24); k.add(b, k.th(0.16, 230, 88, 0.024, 0.04), 1); k.add(b, k.metal(0.06, k.j(1900, 0.03), [1, 1.5, 2.2], 0.009, 0.6), 0.7); k.add(b, k.metal(0.08, k.j(2600, 0.03), [1, 1.5, 2.2], 0.012, 0.6), 0.6, 0.07); return b; });
  U('ui.alert', { vol: 0.42 }, (k) => { const b = k.buf(0.7); [0, 0.13].forEach((t, i) => { k.add(b, k.metal(0.5, i ? 233 : 196, [1, 2, 3, 4.1, 5.3], 0.16, 0.5), 0.8, t); k.add(b, k.nz(0.05, 'bp', 1200, 0.6, 0.01), 0.3, t); }); return k.lp(b, 3200); });
  U('ui.objective', { vol: 0.3 }, (k) => { const b = k.buf(1.1); [[587, 0], [880, 0.12]].forEach((q) => k.add(b, k.metal(0.95, q[0], [1, 2, 3, 4.2], 0.24, 1.1), 0.8, q[1])); return b; });
  U('ui.glint', { vol: 0.26 }, (k) => { const b = k.buf(0.6); k.add(b, k.metal(0.55, 3520, [1, 1.5, 2.01], 0.16, 0.8), 1); return k.env(b, [[0, 0], [0.03, 1], [0.6, 0]]); });
  U('radio.on', { vars: 2, vol: 0.2 }, (k) => { const b = k.buf(0.26), n = k.noise(0.22); k.bp(n, 1700, 0.9); k.env(n, [[0, 0], [0.01, 1], [0.05, 0.5], [0.22, 0]]); k.add(b, tick(k, 'click.5', 1.3), 0.7); k.add(b, D.norm(n), 0.6, 0.02); return k.clip(k.bp(b, 1500, 0.6), 2); });
  U('radio.off', { vars: 2, vol: 0.2 }, (k) => { const b = k.buf(0.3), n = k.noise(0.12); k.bp(n, 1900, 0.8); k.dec(n, 0.03, 0.002); k.add(b, D.norm(n), 0.8); k.add(b, tick(k, 'click.4', 1.2), 0.6, 0.1); return k.clip(k.bp(b, 1600, 0.6), 2); });

  // ------------------------------------------------------------------ cars, the launch, the helicopter
  /* An engine, four loops, each at one steady note (hz = how often it fires a second); js/audio.js plays the two nearest and
   * bends them to the speed it needs. rec = [recording, its own note]: a real engine whose note build.py has straightened. Under
   * and over it lies a made one: cyl cylinders, each a little early or late and a little louder or softer than the next, always the
   * same way (which is what gives an engine its own beat), ringing in the exhaust (pipe = its resonances), with a hiss of intake
   * and valve gear on top. made = how much of that. */
  const ENG = {
    city:    { cyl: 4, loops: [[30, 'eng.idle.1', 30], [66, 'eng.load.1', 64], [98, 'eng.load.2', 88], [148, 'eng.load.4', 135]], uneven: 0.12, pipe: [[190, 2.4, 0.8], [420, 2.2, 1], [900, 1.8, 0.8], [1900, 1.5, 0.45]], air: 0.35, tick: 0.35, made: 0.55, drive: 1.6, top: 6500, lift: [1500, 5] },
    spider:  { cyl: 6, loops: [[43, 'eng.idle.2', 41], [70, 'eng.load.1', 64], [118, 'eng.load.3', 110], [185, 'eng.load.4', 135]], uneven: 0.08, pipe: [[120, 2.6, 0.8], [260, 2.4, 1], [560, 2.2, 1], [1150, 1.8, 0.8], [2500, 1.5, 0.45]], air: 0.35, tick: 0.2, made: 0.75, drive: 2.6, top: 8000, lift: [1200, 6] },
    berlina: { cyl: 8, loops: [[39, 'eng.off.1', 41], [60, 'eng.load.1', 64], [84, 'eng.load.2', 88], [122, 'eng.load.4', 135]], uneven: 0.16, pipe: [[80, 2.6, 1], [165, 2.6, 1], [350, 2.2, 0.8], [780, 1.8, 0.45]], air: 0.25, tick: 0.12, made: 0.5, drive: 2, top: 5200, lift: [800, 4] },
    boat:    { cyl: 6, loops: [[34, 'eng.off.1', 41], [46, 'eng.launch', 48], [72, 'eng.launch', 48], [100, 'eng.load.3', 110]], uneven: 0.2, pipe: [[70, 2.6, 1.1], [150, 2.6, 1], [320, 2, 0.9], [860, 1.6, 0.5]], air: 0.3, tick: 0.2, made: 0.6, drive: 2.2, top: 5000, lift: [700, 4] }
  };
  Object.keys(ENG).forEach((id) => {
    const e = ENG[id];
    S('eng.' + id, { vars: 4, prio: 2, vol: 0.5, ref: 5, roll: 1.1, lpd: 45, max: 90, loop: true, div: 2, peak: 0.85, rev: 0.1 }, (k, v) => {
      const hz = e.loops[v][0], r = k.rec(e.loops[v][1]), per = SR / hz, x = k.n(0.18), real = r ? D.norm(D.rate(r, hz / e.loops[v][2])) : null;
      const m = Math.max(2, Math.floor((real ? Math.min(real.length, k.n(2)) - x : k.n(1.3)) / per / e.cyl)) * e.cyl, n = Math.round(m * per), p = new Float32Array(n), air = new Float32Array(n), off = [], amp = [];
      for (let c = 0; c < e.cyl; c++) { off.push((k.rnd() - 0.5) * e.uneven); amp.push(1 - e.uneven * k.rnd() * 1.6); }
      const w = Math.max(4, Math.round(SR * 0.0009)), tail = Math.round(SR * 0.0035), an = Math.round(Math.min(SR * 0.012, per));
      for (let f = 0; f < m; f++) {
        const c = f % e.cyl, at = Math.round((f + off[c] + (k.rnd() - 0.5) * 0.03) * per), a = amp[c] * (1 + (k.rnd() - 0.5) * 0.4);
        for (let i = 0; i < w + tail; i++) p[(at + i + n) % n] += a * (i < w ? Math.sin(Math.PI * i / w) : -0.32 * Math.exp(-(i - w) / (tail * 0.35)));
        for (let i = 0; i < an; i++) air[(at + i + n) % n] += a * (k.rnd() * 2 - 1) * Math.exp(-i / (an * 0.3));
      }
      const b = new Float32Array(n), add = (y, g) => D.mix(b, D.norm(y), g, 0);
      e.pipe.forEach((q) => add(D.biquadLoop(p.slice(), 'bp', q[0] * k.j(1, 0.03), q[1], 0, SR), q[2]));
      add(D.biquadLoop(air.slice(), 'bp', 1500, 0.5, 0, SR), e.air); add(D.biquadLoop(air, 'hp', 3000, 0.7, 0, SR), e.tick * 0.5);
      k.clip(D.norm(b), e.drive);
      if (real) { const l = D.loopify(real.subarray(0, n + x), n); D.biquadLoop(l, 'pk', e.lift[0], 0.5, e.lift[1], SR); D.norm(l); for (let i = 0; i < n; i++) b[i] = l[i] + b[i] * e.made; k.clip(D.norm(b), 1.4); }
      return D.biquadLoop(D.biquadLoop(b, 'lp', e.top, 0.6, 0, SR), 'hp', 38, 0.7, 0, SR);
    });
  });
  RP.EngineNotes = Object.keys(ENG).reduce((o, id) => { o[id] = ENG[id].loops.map((l) => l[0]); return o; }, {});
  const L = (name, o, fn) => S(name, Object.assign({ vars: 1, prio: 1, vol: 0.4, jit: 0, ref: 5, lpd: 60, max: 90, loop: true, div: 2, peak: 0.8, rev: 0 }, o), fn);
  const bed = (clip, alt) => (k) => { const r = k.rec(clip, alt); return D.loopify(r, r.length - k.n(Math.min(1.2, r.length / SR * 0.25))); };
  L('squeal', { vol: 0.42, max: 70 }, (k) => {                                 // rubber giving way: it sticks and slips several hundred times a second, never quite evenly
    const len = 1.5, n = k.n(len + 0.4), b = new Float32Array(n), w = D.biquad(k.noise(len + 0.4), 'lp', 9, 0.7, 0, SR), w2 = D.biquad(k.noise(len + 0.4), 'lp', 45, 0.7, 0, SR); D.norm(w); D.norm(w2);
    [[760, 1, 1], [1015, 0.7, 1.06], [1390, 0.4, 0.95]].forEach((q, j) => { let ph = j; for (let i = 0; i < n; i++) { ph += TAU * q[0] * (1 + 0.07 * w[i] * q[2] + 0.03 * w2[i]) / SR; b[i] += q[1] * Math.sin(ph + 0.9 * Math.sin(ph) + 0.5 * Math.sin(2 * ph)) * (0.7 + 0.3 * w2[(i + j * 3000) % n]); } });
    const h = k.noise(len + 0.4); k.bp(h, 1500, 0.8); k.add(D.norm(b), D.norm(h), 0.55); k.hp(b, 420); return D.loopify(k.clip(D.norm(b), 1.8), k.n(len));
  });
  L('road', { vol: 0.34, max: 60 }, (k) => { const b = k.noise(1.6), g = k.grains(1.6, 90, 1.6); k.lp(b, 420); k.lp(b, 700); k.bp(g, 260, 0.8); k.add(b, D.norm(g), 0.8 * D.peak(b)); return D.loopify(b, k.n(1.3)); });
  L('rush', { vol: 0.32, max: 20 }, (k) => { const b = k.noise(2), a = k.noise(2); k.bp(b, 520, 0.4); k.bp(a, 1700, 0.5); k.add(b, a, 0.35); return D.loopify(b, k.n(1.6)); });                       // air past an open car
  L('wash', { vol: 0.4, max: 80 }, (k) => { const s = k.rec('bed.sea.rock'); if (!s) { const n = k.noise(2); k.bp(n, 900, 0.4); return D.loopify(n, k.n(1.6)); } const b = s.slice(k.n(1.8), k.n(4.6)); D.squash(b, 0.12, 4, 0.02, 0.2, SR); return D.loopify(k.hp(b, 240), k.n(2.2)); });     // water torn up by a bow and a screw
  L('scrub', { vol: 0.5, max: 60 }, (k) => { const b = k.noise(1.1), g = k.grains(1.1, 260, 1.3), m = k.metal(1.1, 380, [1, 1.7, 2.6, 3.9], 0.4); k.bp(b, 2100, 0.7); k.bp(g, 1300, 0.7); k.add(b, D.norm(g), 0.8); D.mul(m, k.lp(k.noise(1.1), 60)); k.add(b, D.norm(m), 0.35); return D.loopify(b, k.n(0.9)); });      // bodywork along a wall
  L('rotor', { vol: 0.85, ref: 16, lpd: 120, max: 420 }, (k) => { const b = bed('rotor', () => { const n = k.noise(2.5); k.lp(n, 500); for (let i = 0; i < n.length; i++) { const u = (i / SR * 9) % 1; n[i] *= 0.25 + 0.75 * Math.exp(-u * 5); } return n; })(k), w = k.noise(b.length / SR); k.bp(w, 2300, 6); D.fade(w, 200, 200); D.mix(b, D.norm(w), 0.05, 0); return b; });
  L('alarm', { vol: 0.4, ref: 14, lpd: 140, max: 260 }, (k) => { const n = k.n(1.8), b = new Float32Array(n); let ph = 0; for (let i = 0; i < n; i++) { const u = i / n, f = 560 + 190 * (0.5 - 0.5 * Math.cos(TAU * u)); ph += f / SR; const x = ph % 1; b[i] = (x < 0.5 ? 1 : -1) * 0.5 + (x * 2 - 1) * 0.5; } k.bp(b, 1000, 0.6); return k.clip(D.norm(b), 1.5); });
  // horns: they start and stop with the hand, so they are loops too. [recording, speed]
  const HORN = { city: ['horn.1', 1.12], spider: ['horn.2', 1.05], berlina: ['horn.3', 0.94], boat: ['horn.2', 0.5] };
  Object.keys(HORN).forEach((id) => L('horn.' + id, { vol: 0.5, prio: 2, ref: 7, lpd: 90, max: 130, rev: 0.4 }, (k) => {
    let r = k.rec(HORN[id][0]); if (r) { r = D.rate(r, HORN[id][1]); return D.loopify(r, r.length - k.n(0.35)); }
    const b = new Float32Array(k.n(1)); [415, 498].forEach((q, j) => { for (let h = 1; h < 12; h++) D.addSine(b, TAU * q * h / SR, j + h, 1 / h); }); return D.norm(b);
  }));
  const C = (name, o, fn) => S(name, Object.assign({ vars: 3, prio: 2, vol: 0.7, ref: 6, lpd: 60, max: 110, jit: 0.05, peak: 0.95, rev: 0.3 }, o), fn);
  C('crash', { vars: 4, vol: 0.95 }, (k, v) => {
    const b = k.buf(1.1), s = k.rec('hit.sheet.' + (1 + v % 2)), m = k.rec('hit.metal.' + (4 + v % 2)), t = k.rec('thump.' + (3 + v % 2)), g = k.rec('glass.' + (1 + v % 4));
    k.add(b, slam(k, 150, 46, 0.09), 1); k.add(b, k.nz(0.3, 'bp', k.j(620), 0.5, 0.05, 0.001), 1); if (t) k.add(b, t, 0.7); if (s) { k.add(b, D.rate(s, 0.62), 0.8); k.add(b, D.rate(s, 0.85), 0.4, 0.06); } if (m) k.add(b, D.rate(m, 0.7), 0.5, 0.02);
    k.clip(D.norm(b), 2); if (g) k.add(b, g, 0.3, 0.03); k.add(b, grit(k, 0.9, 160, 2600, 0.25), 0.2, 0.08); return b;
  });
  C('bump', { vars: 3, vol: 0.6 }, (k, v) => { const b = k.buf(0.5), t = k.rec(pick(['thump.1', 'thump.3', 'door.shut.1'], v)); k.add(b, slam(k, 130, 52, 0.06), 1); if (t) k.add(b, t, 0.8); k.add(b, k.nz(0.1, 'bp', 700, 0.6, 0.02), 0.5); return b; });
  C('door.open', { vars: 2, vol: 0.4, ref: 3, max: 30 }, (k, v) => { const b = k.buf(0.45); k.add(b, k.rec('door.open.1', () => clack(k, 700, 0.02, 120)), 0.9); k.add(b, tick(k, pick(['click.6', 'click.2'], v), 0.7), 0.4); return b; });
  C('door.shut', { vars: 2, vol: 0.55, ref: 3, max: 40 }, (k, v) => { const b = k.buf(0.5); k.add(b, k.rec('door.shut.' + (1 + v % 2), () => clack(k, 420, 0.03, 90)), 1); k.add(b, slam(k, 120, 56, 0.04), 0.5); return b; });
  C('starter', { vars: 1, vol: 0.45, ref: 3, max: 30, peak: 0.85, fo: 0.5 }, (k) => k.rec('car.start', () => { const b = k.buf(0.8), n = k.noise(0.6); k.bp(n, 1100, 0.7); for (let i = 0; i < n.length; i++) n[i] *= 0.55 + 0.45 * Math.sin(TAU * 9 * i / SR); D.fade(n, 300, 3000); k.add(b, D.norm(n), 0.7); k.add(b, slam(k, 140, 60, 0.07), 0.8, 0.45); return b; }));
  C('splash', { vars: 3, vol: 0.75, ref: 5, max: 90, fo: 0.4 }, (k, v) => { const b = k.buf(1.6), r = k.rec('splash.big.1', () => k.nz(1.4, 'bp', 900, 0.4, 0.25, 0.01)), s = k.rec('splash.small.' + (1 + v % 3)); if (s) k.add(b, D.rate(s, 0.72 + 0.05 * v), 1); k.add(b, D.rate(r, 0.94 + 0.07 * v), 0.6); const w = k.rec('splash.pour'); if (w) k.add(b, D.rate(w.subarray(k.n(0.5)), 1), 0.45, 0.06); k.add(b, slam(k, 120, 50, 0.07), 0.4); return b; });
  C('stroke', { vars: 3, prio: 1, vol: 0.34, ref: 3, max: 40, fo: 0.15 }, (k, v) => k.rec('stroke.' + (1 + v), () => k.nz(0.35, 'bp', 1100, 0.4, 0.1, 0.03)));       // swimming

  // ------------------------------------------------------------------ the place itself
  const A = (name, clip, o, extra) => L(name, Object.assign({ vol: 0.3, prio: 0, div: 1, max: 1e9 }, o), (k) => { let b = bed(clip, () => { const n = k.noise(4); k.lp(n, 700); return n; })(k); if (extra) b = extra(k, b) || b; return b; });
  A('bed.sea', 'bed.sea.calm', { div: 2 }); A('bed.surf', 'bed.sea.rock', { div: 2 }); A('bed.harbour', 'bed.harbour', { div: 2 });
  A('bed.cicada', 'bed.cicada.1', {}); A('bed.cicada2', 'bed.cicada.2', {}); A('bed.cricket', 'bed.cricket', {}); A('bed.party', 'bed.party', { div: 2 });
  L('bed.wind', { vol: 0.3, prio: 0, max: 1e9, div: 2 }, (k) => { const len = 7, b = k.noise(len + 1), a = k.noise(len + 1); k.lp(b, 260); k.lp(b, 420); k.bp(a, 700, 0.8); k.add(b, a, 0.18 * D.peak(b)); for (let i = 0; i < b.length; i++) { const t = i / SR; b[i] *= 0.62 + 0.24 * Math.sin(TAU * t / len) + 0.14 * Math.sin(TAU * 3 * t / len + 1); } return D.loopify(b, k.n(len)); });
  const O = (name, clips, o) => S(name, Object.assign({ vars: clips.length, prio: 0, vol: 0.3, ref: 20, lpd: 220, max: 600, jit: 0.02, peak: 0.85, rev: 0.2, fo: 0.4 }, o), (k, v) => k.rec(clips[v], () => k.buf(0.02)));
  O('bell', ['bell.1', 'bell.2'], { vol: 0.4, ref: 34, div: 2, jit: 0.004, fo: 1.2 }); O('swift', ['swift.1', 'swift.2'], { vol: 0.22 }); O('gull', ['gull.1', 'gull.2'], { vol: 0.24 });

  // ------------------------------------------------------------------ rendering
  function clipOf(name) { if (!bank) return null; const c = bank.clips[name]; if (!c) return null; const a = Math.round((c[0] + bank.shift) * SR), n = Math.round(c[1] * SR); return a >= 0 && a + n <= bank.pcm.length + 64 ? bank.pcm.slice(a, a + n) : null; }
  function render(name, v) {
    const d = defs[name], k = kit(D.hash(name + '#' + v));
    k.rec = (clip, alt) => { const c = clipOf(clip); if (!c && clip && bank && !bank.clips[clip]) throw new Error('no clip ' + clip); return c || (alt ? alt() : null); };
    let out = d.fn(k, v); if (!Array.isArray(out)) out = [out];
    const sr = SR / d.div;
    if (d.div > 1) out = out.map((b) => { const lp = d.loop ? D.biquadLoop : D.biquad; lp(b, 'lp', sr * 0.43, 0.54, 0, SR); lp(b, 'lp', sr * 0.43, 1.31, 0, SR); const n = Math.floor(b.length / d.div), o = new Float32Array(n); for (let i = 0; i < n; i++) o[i] = b[i * d.div]; return o; });
    if (!d.loop) out.forEach((b) => { D.biquad(b, 'hp', 22, 0.7, 0, sr); D.fade(b, d.fi ? Math.round(d.fi * sr) : 0, Math.round((d.fo || Math.min(0.03, b.length / sr * 0.2)) * sr)); });
    // every variant equally loud (over 50 ms; 400 for loops), then the few peaks that stick out bent back under the ceiling
    const l = Math.max.apply(null, out.map((b) => D.loud(b, d.loop ? 0.4 : 0.05, sr))), g = Math.pow(10, ((d.loud === undefined ? (d.loop ? -20 : -13) : d.loud) - l) / 20), knee = d.peak * 0.62, room = d.peak - knee;
    if (l > -90) out.forEach((b) => { for (let i = 0; i < b.length; i++) { const x = b[i] * g, a = x < 0 ? -x : x; b[i] = a <= knee ? x : (x < 0 ? -1 : 1) * (knee + room * Math.tanh((a - knee) / room)); } });
    return { ch: out, sr: sr, loop: !!d.loop };
  }
  // the recordings: samples at 44100 and the table that says where each clip lies. The click at `mark` says how much silence the decoder put in front
  function setBank(pcm, table) {
    if (!pcm) { bank = null; return; }
    let at = -1; const to = Math.min(pcm.length, Math.round(0.28 * SR));
    for (let i = 0, m = 0; i < to; i++) { const a = Math.abs(pcm[i]); if (a > m) { m = a; at = i; } }
    bank = { pcm: pcm, clips: table.clips, shift: at / SR - table.mark };
  }
  RP.Sfx = { defs: defs, order: order, render: render, setBank: setBank, SR: SR, shift: () => (bank ? bank.shift : 0) };
})();
