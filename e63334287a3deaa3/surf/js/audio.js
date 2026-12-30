/*
 * Greenroom: every sound, made in code. A sea that is different at each beach, the breaking lip you can judge with your eyes shut, water under
 * the board, the hollow inside of a barrel, the hush of an air, going under when you fall, and quiet music whose layers arrive with the multiplier.
 *
 * Nobody has tuned this by ear yet, so every number worth turning is in the tables below. Gains are 0 to 1, times are seconds, pitches are Hz.
 */
(function () {
  'use strict';
  const SF = window.SF = window.SF || {};

  // ---------- the tables ----------
  const MIX = {
    out: 1.15, sfx: 1, music: 0.68,        // everything, all sounds, all music (the player's own sliders multiply the last two)
    water: 2.6,                            // extra push for every one-shot made of white or crackling noise: spray, slaps, swishes
    comp: [-12, 8, 4, 0.004, 0.22],        // compressor: threshold dB, knee, ratio, attack, release
    ceil: 0.93,                            // nothing ever leaves louder than this
    cap: [12, 26, 44],                     // most one-shot voices at once, for small, normal and important sounds
    into: { lip: 12, land: 14 }, heavy: 0.85,   // m/s that count as a full hit; a landing harder than this share of it always splashes
    title: 0.35                            // how loud the wave and board are if somebody is surfing behind the title
  };
  // The sea at each beach. key: the music's home note. body/hiss: how bright the deep part and the fizz are, and how loud. wide: how far apart its two
  // sides sit. per: shortest and longest time between waves washing in. deep: how much it breathes. lip: brightness of the breaking wave. cliff: echo.
  const SEA = [
    { key: 146.83, bpm: 76, minor: 0, body: 520, bodyG: 0.24, hiss: 2400, hissG: 0.085, wide: 0.95, per: [7, 12], deep: 0.75, lip: 0.95, cliff: 0.03, bird: 'gull', every: [14, 30], birdG: 0.022 },
    { key: 164.81, bpm: 84, minor: 0, body: 760, bodyG: 0.17, hiss: 5000, hissG: 0.170, wide: 0.80, per: [4, 8], deep: 0.60, lip: 1.20, cliff: 0.02, bird: 'chirp', every: [6, 15], birdG: 0.020 },
    { key: 123.47, bpm: 70, minor: 1, body: 400, bodyG: 0.30, hiss: 1700, hissG: 0.080, wide: 0.45, per: [5, 9], deep: 0.55, lip: 0.85, cliff: 0.20, bird: 'gull', every: [5, 13], birdG: 0.040, bell: 0.050 },
    { key: 130.81, bpm: 78, minor: 0, body: 470, bodyG: 0.27, hiss: 2000, hissG: 0.070, wide: 0.75, per: [6, 11], deep: 0.65, lip: 0.90, cliff: 0.05, bird: 'tern', every: [12, 26], birdG: 0.018 },
    { key: 110.00, bpm: 64, minor: 1, body: 300, bodyG: 0.38, hiss: 1300, hissG: 0.055, wide: 0.90, per: [9, 16], deep: 0.80, lip: 1.00, cliff: 0.08 }
  ];
  const BELL = { every: [7, 16], f: 466, parts: [[1, 1, 3.2], [2.41, 0.5, 2], [3.9, 0.22, 1.1], [0.5, 0.5, 3.6]], pan: -0.6 };
  // The breaking lip. Each pair is [foam far away, foam on your heels].
  const LIP = {
    gap: [2, 26], curve: 2.7, pan: [0.7, 0.2],   // metres that count as "on you" and "far", how late the loudness comes; it slides in from the wave's side as it catches up
    low: [0.04, 0.42], lowF: [130, 420],   // the rumble
    mid: [0.045, 0.90], midF: [380, 1150], // the roar
    hi: [0.004, 0.24], hiF: [2400, 5600],  // the hiss
    chase: 260,                            // the roar's pitch lifts by up to this much while the foam is gaining
    over: 0.10, size: [0.85, 1.1],         // extra hiss from above once the lip starts to throw (S.b past 3); a small wave and a big one
    growl: 0.50, growlF: [80, 170],        // S.danger: a low growl underneath, even inside the barrel
    flut: 0.38, flutHz: 6.3,               // S.danger: the roar churns
    lift: 0.6, air: 0.5, end: 0.5, fade: 2.4         // share of it as a wave comes up behind you; while you are in the air; once the wave is over
  };
  const BOARD = {
    v: [3, 14], hiss: [0.012, 0.12], hissF: [1200, 3900],                                                       // water running past, slow and fast
    edge: 0.4, tear: 0.50, tearF: [1300, 3300], tearRate: [0.75, 1.5],                                          // the rail ripping: starts at this much S.edge
    chop: 8.5, chopEvery: [0.22, 1.1], chopG: 0.5,                                                              // slaps on chop above this speed
    stroke: [1.15, 0.52], strokeG: 1, trickle: 0.16, stallG: 0.14, trickleF: 950                                // seconds between splashes, lazy and flat out, only if core gives no S.strk; a hand in the water
  };
  const TUBE = { lp: 1250, music: 950, roar: 0.55, roarF: [84, 126], wob: 0.23, send: 0.55, musicSend: 0.22, echo: [[0.0191, 0.62, -0.7], [0.0307, 0.56, 0.7]], echoF: 1500, drips: 5, into: 0.22, out: 0.07 };
  const AIR = { lp: 2100, music: 1400, sea: 0.5, wind: [0.05, 0.17], windF: [280, 720], ride: 0.05 };           // wind in the air by speed, and a little while riding
  const UNDER = { at: 0.16, len: 2.1, lp: 270, music: 230, musicG: 0.55, rumble: 0.45, rumbleF: 170, bubbles: 15, beats: [0.5, 1.5] };
  const TONE = { open: 19000, music: 9000, idle: 2600, sea: 0.75 };                                             // filters wide open; music on menus; the sea bed while riding
  const MAJ = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26, 28], MIN = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27, 29];
  const RISE = { oct: 24, g: 0.085, len: 0.5, fifth: 0.045 };                                                   // the note a trick scores: one step up the scale for each multiplier

  /* One-shots. Each is a stack of layers: `n` is noise through that kind of filter, `o` is a tone of that shape. f to `to`: pitch from and to. q: how narrow.
     a: fade in. len: how long. at: when. g: how loud. b: which noise ('white' by default, 'brown' is deep, 'gran' crackles). d: a step of the beach's
     scale, s: semitones from its home note, up two octaves with `d` (these stay in tune with the music). near: not muffled by barrel or water.
     gap: shortest time between two of the same. pri: 0 small, 1 normal, 2 always heard. */
  const SND = {
    click: { pri: 2, gap: 0.03, v: [{ o: 'sine', f: 660, len: 0.07, g: 0.05 }] },
    now: { pri: 1, gap: 0.8, v: [{ o: 'sine', d: 5, a: 0.03, len: 0.35, g: 0.05 }] },
    stroke: { pri: 1, gap: 0.2, v: [{ n: 'bandpass', f: 700, to: 1700, q: 0.8, a: 0.09, len: 0.34, g: 0.15 }, { n: 'lowpass', f: 420, to: 160, q: 0.7, b: 'brown', a: 0.02, len: 0.22, g: 0.22 }, { n: 'bandpass', f: 2300, to: 900, q: 1.6, b: 'gran', at: 0.16, len: 0.3, g: 0.12 }] },
    pop: { pri: 2, gap: 0.3, v: [
      { o: 'sine', f: 120, to: 62, len: 0.1, g: 0.26 }, { n: 'bandpass', f: 850, to: 500, q: 1, len: 0.06, g: 0.2 }, { o: 'sine', f: 132, to: 66, at: 0.06, len: 0.1, g: 0.22 },
      { o: 'sine', f: 108, to: 50, at: 0.33, len: 0.15, g: 0.36 }, { n: 'lowpass', f: 900, to: 300, q: 0.7, at: 0.33, len: 0.1, g: 0.3 }, { o: 'sine', f: 122, to: 54, at: 0.42, len: 0.13, g: 0.3 }, { n: 'lowpass', f: 1000, to: 350, q: 0.7, at: 0.42, len: 0.09, g: 0.24 },
      { n: 'bandpass', f: 450, to: 2500, q: 0.8, a: 0.42, len: 0.85, g: 0.15 }] },
    popbad: { pri: 1, gap: 0.3, v: [{ n: 'lowpass', f: 1900, to: 500, q: 0.7, at: 0.36, a: 0.02, len: 0.45, g: 0.26 }] },
    chime: { pri: 2, gap: 0.12, v: [{ o: 'sine', d: 7, len: 0.55, g: 0.045 }, { o: 'sine', d: 10, at: 0.05, len: 0.8, g: 0.032 }] },
    miss: { pri: 1, gap: 1, v: [{ n: 'lowpass', f: 1100, to: 180, q: 0.6, a: 0.45, len: 1.5, g: 0.28 }, { o: 'triangle', d: 3, at: 0.1, len: 0.6, g: 0.045 }, { o: 'triangle', d: 1, at: 0.34, len: 0.9, g: 0.045 }] },
    lip: { pri: 1, gap: 0.16, v: [{ n: 'bandpass', f: 650, to: 3600, q: 0.8, a: 0.07, len: 0.34, g: 0.5 }, { n: 'highpass', f: 2600, q: 0.7, at: 0.06, len: 0.07, g: 0.42 }, { o: 'sine', f: 165, to: 58, at: 0.055, len: 0.17, g: 0.34 }, { n: 'bandpass', f: 5200, to: 2400, q: 0.6, at: 0.1, a: 0.06, len: 0.8, g: 0.15 }] },
    air: { pri: 1, gap: 0.2, v: [{ n: 'bandpass', f: 480, to: 1700, q: 0.8, a: 0.09, len: 0.45, g: 0.32 }, { n: 'highpass', f: 3000, q: 0.7, a: 0.01, len: 0.18, g: 0.16 }, { n: 'bandpass', f: 3400, to: 1800, q: 1.2, b: 'gran', at: 0.22, a: 0.05, len: 0.6, g: 0.1 }] },
    rot: { pri: 1, gap: 0.05, v: [{ o: 'sine', s: 19, len: 0.12, g: 0.05 }] },
    grab: { pri: 1, gap: 0.1, v: [{ n: 'bandpass', f: 1900, to: 1100, q: 2.2, len: 0.07, g: 0.5 }, { o: 'sine', f: 240, to: 130, len: 0.06, g: 0.12 }] },
    slap: { pri: 2, gap: 0.12, v: [{ n: 'bandpass', f: 1500, to: 800, q: 0.9, len: 0.08, g: 0.55 }, { o: 'sine', f: 150, to: 50, len: 0.24, g: 0.55 }, { n: 'lowpass', f: 3400, to: 600, q: 0.6, at: 0.02, a: 0.02, len: 0.6, g: 0.28 }] },
    splash: { pri: 2, gap: 0.12, v: [{ n: 'lowpass', f: 420, to: 110, q: 0.7, b: 'brown', len: 0.9, g: 0.6 }, { n: 'bandpass', f: 2100, to: 600, q: 0.5, a: 0.04, len: 1.15, g: 0.34 }, { n: 'bandpass', f: 3000, to: 1500, q: 1.2, b: 'gran', at: 0.25, a: 0.1, len: 0.9, g: 0.14 }] },
    turn: { pri: 1, gap: 0.2, v: [{ n: 'bandpass', f: 700, to: 1700, q: 0.7, a: 0.2, len: 0.8, g: 0.24 }] },
    snap: { pri: 1, gap: 0.2, v: [{ n: 'bandpass', f: 1300, to: 4200, q: 0.7, a: 0.05, len: 0.5, g: 0.36 }, { n: 'highpass', f: 4200, q: 0.6, at: 0.1, a: 0.1, len: 0.9, g: 0.1 }] },
    carve: { pri: 1, gap: 0.2, v: [{ n: 'bandpass', f: 900, to: 2700, q: 0.7, a: 0.26, len: 1, g: 0.28 }] },
    round: { pri: 1, gap: 0.2, v: [{ n: 'bandpass', f: 900, to: 2600, q: 0.7, a: 0.2, len: 0.7, g: 0.28 }, { n: 'bandpass', f: 1200, to: 3600, q: 0.7, at: 0.36, a: 0.1, len: 0.7, g: 0.28 }] },
    floater: { pri: 1, gap: 0.2, v: [{ n: 'bandpass', f: 2600, to: 1500, q: 0.7, b: 'gran', a: 0.15, len: 0.9, g: 0.36 }, { n: 'lowpass', f: 500, to: 200, q: 0.7, b: 'brown', a: 0.1, len: 0.6, g: 0.3 }] },
    tubed: { pri: 2, gap: 0.3, v: [{ o: 'triangle', d: 0, a: 0.02, len: 1.6, g: 0.05 }, { o: 'sine', d: 3, at: 0.07, len: 1.5, g: 0.05 }, { o: 'sine', d: 5, at: 0.14, len: 1.5, g: 0.045 }, { o: 'sine', d: 7, at: 0.21, len: 1.7, g: 0.035 }] },
    in: { pri: 2, gap: 0.4, v: [{ n: 'lowpass', f: 3000, to: 240, q: 0.8, a: 0.14, len: 0.75, g: 0.34 }, { o: 'sine', f: 96, to: 46, a: 0.09, len: 0.95, g: 0.4, near: 1 }] },
    spit: { pri: 2, gap: 0.5, v: [{ n: 'lowpass', f: 7000, to: 900, q: 0.5, a: 0.03, len: 1.3, g: 0.75, near: 1 }, { n: 'lowpass', f: 520, to: 110, q: 0.7, b: 'brown', a: 0.02, len: 0.95, g: 0.75, near: 1 }, { n: 'highpass', f: 4800, q: 0.6, at: 0.12, a: 0.2, len: 1.8, g: 0.17, near: 1 }, { o: 'sine', f: 74, to: 38, len: 0.5, g: 0.45, near: 1 }] },
    foam: { pri: 1, gap: 0.28, v: [{ n: 'lowpass', f: 300, to: 130, q: 0.7, b: 'brown', a: 0.04, len: 0.8, g: 0.7 }, { n: 'bandpass', f: 1900, to: 1000, q: 0.7, b: 'gran', a: 0.04, len: 0.7, g: 0.34 }] },
    chop: { pri: 0, gap: 0.09, v: [{ o: 'sine', f: 170, to: 90, len: 0.07, g: 0.2 }, { n: 'bandpass', f: 1000, to: 600, q: 1, len: 0.05, g: 0.24 }] },
    drip: { pri: 0, gap: 0.04, v: [{ o: 'sine', f: 900, to: 1750, len: 0.07, g: 0.05 }] },
    fall: { pri: 2, gap: 0.5, v: [{ o: 'sine', f: 86, to: 30, len: 0.55, g: 0.8, near: 1 }, { n: 'lowpass', f: 3000, to: 260, q: 0.6, len: 0.8, g: 0.7, near: 1 }, { n: 'lowpass', f: 380, to: 80, q: 0.7, b: 'brown', len: 1.5, g: 0.7, near: 1 }] },
    falldeep: { pri: 2, gap: 0.5, v: [{ n: 'lowpass', f: 700, to: 120, q: 0.7, b: 'brown', a: 0.06, len: 1.7, g: 0.6, near: 1 }] },
    falllip: { pri: 2, gap: 0.5, v: [{ n: 'highpass', f: 1800, q: 0.7, len: 0.09, g: 0.55, near: 1 }, { o: 'sine', f: 130, to: 40, at: 0.05, len: 0.35, g: 0.6, near: 1 }] },
    fallslap: { pri: 2, gap: 0.5, v: [{ n: 'bandpass', f: 1300, to: 700, q: 0.9, len: 0.1, g: 0.7, near: 1 }] },
    bubble: { pri: 1, gap: 0.02, v: [{ o: 'sine', f: 300, to: 540, a: 0.012, len: 0.1, g: 0.075, near: 1 }] },
    heart: { pri: 2, gap: 0.4, v: [{ o: 'sine', f: 62, to: 40, a: 0.012, len: 0.2, g: 0.62, near: 1 }, { o: 'sine', f: 56, to: 36, at: 0.25, a: 0.012, len: 0.24, g: 0.45, near: 1 }] },
    surface: { pri: 2, gap: 0.5, v: [{ n: 'bandpass', f: 700, to: 3600, q: 0.6, a: 0.12, len: 0.6, g: 0.36, near: 1 }, { n: 'bandpass', f: 2600, to: 1300, q: 1.2, b: 'gran', at: 0.25, a: 0.08, len: 1, g: 0.16, near: 1 }, { o: 'triangle', d: 2, at: 0.3, len: 1.3, g: 0.05 }, { o: 'triangle', d: 0, at: 0.62, len: 1.8, g: 0.05 }] },
    goal: { pri: 2, gap: 0.3, v: [{ o: 'triangle', d: 5, len: 0.5, g: 0.065 }, { o: 'triangle', d: 7, at: 0.08, len: 0.5, g: 0.065 }, { o: 'triangle', d: 8, at: 0.16, len: 0.5, g: 0.065 }, { o: 'triangle', d: 10, at: 0.24, len: 0.7, g: 0.065 }] },
    end: { pri: 1, gap: 1, v: [{ o: 'sine', d: 5, len: 1.4, g: 0.04 }, { o: 'sine', d: 3, at: 0.18, len: 1.5, g: 0.04 }, { o: 'triangle', d: 0, at: 0.36, len: 2.2, g: 0.045 }] },
    next: { pri: 1, gap: 1, v: [{ n: 'lowpass', f: 260, to: 700, q: 0.6, b: 'brown', a: 1, len: 2.4, g: 0.35 }, { o: 'triangle', d: 0, at: 0.5, len: 1.2, g: 0.045 }, { o: 'sine', d: 3, at: 0.68, len: 1.4, g: 0.04 }] },
    // A section is coming. Barrel falls and is hollow, ramp climbs like the ramp does, the rest are single quiet notes. A plain wall says nothing.
    secbarrel: { pri: 2, gap: 0.5, v: [{ o: 'sine', s: 12, to: 5, a: 0.05, len: 0.9, g: 0.12 }, { o: 'sine', s: 31, to: 24, a: 0.05, len: 0.7, g: 0.032 }] },
    secramp: { pri: 2, gap: 0.5, v: [{ o: 'triangle', s: 12, to: 24, a: 0.04, len: 0.6, g: 0.10 }] },
    secbowl: { pri: 1, gap: 0.5, v: [{ o: 'sine', s: 17, a: 0.04, len: 0.5, g: 0.05 }] },
    secrace: { pri: 1, gap: 0.5, v: [{ o: 'triangle', s: 19, len: 0.16, g: 0.055 }, { o: 'triangle', s: 19, at: 0.15, len: 0.2, g: 0.055 }] },
    secfat: { pri: 1, gap: 0.5, v: [{ o: 'sine', s: 7, a: 0.08, len: 0.7, g: 0.06 }] },
    secend: { pri: 1, gap: 0.5, v: [{ o: 'sine', s: 12, len: 0.4, g: 0.05 }, { o: 'sine', s: 7, at: 0.2, len: 0.7, g: 0.05 }] }
  };
  // which one-shot a scored move uses, and how loud
  const MOVE = { 'Bottom turn': ['turn', 1], Snap: ['snap', 1], 'Off the lip': ['snap', 1.15], Carve: ['carve', 1], Cutback: ['carve', 1.1], Roundhouse: ['round', 1], Floater: ['floater', 1], Barrel: ['tubed', 1], 'Foam climb': ['foam', 0.6] };
  /* The music: slow warm chords two bars each, a nylon string picked over them, and a second guitar with tremolo that answers. Everything is in semitones
     from the beach's home note, five notes a chord, low to high. A tune is 8 chords, then round again. */
  const MUS = {
    major: [[0, 7, 11, 14, 16], [5, 9, 12, 16, 19], [-3, 4, 12, 14, 19], [2, 9, 12, 16, 17], [0, 7, 14, 16, 19], [5, 12, 14, 16, 21], [4, 7, 12, 14, 19], [7, 12, 14, 17, 21]],
    minor: [[0, 7, 10, 14, 15], [-4, 3, 7, 10, 12], [5, 8, 12, 14, 19], [3, 7, 10, 14, 17], [0, 7, 12, 14, 15], [5, 9, 12, 15, 19], [-4, 3, 10, 12, 15], [-2, 5, 10, 12, 17]],
    pick: [[0, -1, 2, 3, 1, -1, 4, 2, 0, -1, 3, 1, 2, 4, -1, 3], [0, 2, -1, 4, 3, -1, 1, 2, 0, -1, 4, 3, -1, 2, 1, -1]],   // which note of the chord on each half beat, -1 is a rest
    reply: { 2: [[6, 8], [8, 7], [11, 5], [14, 6]], 6: [[4, 7], [6, 8], [9, 10], [12, 8], [14, 7]], 7: [[6, 6], [10, 5]] },   // chord number: [half beat, step of the scale]
    swing: 0.14, loose: 0.007,                                                                        // how late the off beats fall, and how unevenly a hand plays
    pad: 0.032, padF: 760, line: 0.22, bass: 0.24, shake: 0.035, kick: 0.3, reply2: 0.10,
    on: { bass: 1.7, full: 2.4, shake: 3.2, reply: 4, kick: 4.6, high: 5.8 }, warm: 0.9,              // the multiplier each layer waits for, and how slowly they come and go
    trem: [5.1, 0.45], echo: [0.34, 0.26]                                                             // tremolo speed and depth; echo feedback and level
  };

  const STRING = { at: 0.22, soft: 1.25, nail: 0.12 };                                              // where along it the finger plucks, how round it sounds, how much nail

  // ---------- the machine ----------
  const num = (x, d) => (typeof x === 'number' && isFinite(x) ? x : d), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), lerp = (a, b, k) => a + (b - a) * k, mix = (p, k) => p[0] + (p[1] - p[0]) * k;
  const glide = (a, b, k) => a * Math.pow(b / a, k), ease = (k) => { k = clamp(k, 0, 1); return k * k * (3 - 2 * k); }, rnd = (p) => p[0] + (p[1] - p[0]) * Math.random();
  let ac = null, B = {}, P = {}, buf = {}, str = [], held = false, holdT = 0, vol = { music: 0.7, sfx: 0.9 };
  let place = 0, under = -1, sink = -1, skim = -1, fell = null, fellT = 0, gap0 = null, chase = 0, heat = 1, ends = [], last = {}, clock = 0, side = 1, hand0 = -1;
  let wait = { bird: 5, bell: 4, chop: 0.4, stroke: 0.1 };
  const wash = [{ p: 0.1, per: 8, size: 0.8 }, { p: 0.55, per: 9.5, size: 0.7 }];
  const safe = (f) => function () { try { return f.apply(null, arguments); } catch (e) { A.err = e; } };

  const A = SF.Audio = {
    err: null, get ready() { return !!ac; }, get voices() { prune(); return ends.length; },
    // the first tap or key; safe to call on every one
    start: safe(() => {
      if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return; ac = new C(); try { build(); } catch (e) { ac = null; throw e; } if (held) B.gate.gain.value = 0; }
      if (!held && ac.state !== 'running') wake();
    }),
    volume: safe((v) => { v = v || {}; vol = { music: clamp(num(v.music, vol.music), 0, 1), sfx: clamp(num(v.sfx, vol.sfx), 0, 1) }; if (ac) { to(P.sfx, vol.sfx * MIX.sfx, 0.05); to(P.ui, vol.sfx * MIX.sfx, 0.05); to(P.mus, vol.music * MIX.music, 0.05); } }),
    // paused or hidden: everything fades and stops where it is, and carries on from there afterwards
    hold: safe((h) => {
      h = !!h; if (h === held) return; held = h; if (!ac) return; clearTimeout(holdT);
      if (h) { to(P.gate, 0, 0.03); sleep(160); } else { wake(); to(P.gate, 1, 0.05); }
    }),
    tick: safe((S, mode, dt) => { if (ac && !held && ac.state === 'running') frame(S && typeof S === 'object' ? S : null, mode, clamp(num(dt, 0.016), 0, 0.1)); }),
    event: safe((e, S) => { if (ac && !held && e) happen(e, S && typeof S === 'object' ? S : null); }),
    // buttons still click while the rest is held
    click: safe(() => { if (!ac) return; if (held) { clearTimeout(holdT); to(P.gate, 0, 0.001); wake(); sleep(260); } play('click', { bus: 'ui', ui: 1 }); }),
    goal: safe(() => play('goal'))
  };
  function wake() { const p = ac.resume(); if (p && p.catch) p.catch(() => {}); }
  function sleep(ms) { holdT = setTimeout(() => { if (held && ac) { const p = ac.suspend(); if (p && p.catch) p.catch(() => {}); } }, ms); }

  const gain = (g, dest) => { const n = ac.createGain(); n.gain.value = g; if (dest) n.connect(dest); return n; };
  const filt = (type, f, q, dest) => { const n = ac.createBiquadFilter(); n.type = type; n.frequency.value = f; n.Q.value = q; try { n.frequency.automationRate = 'k-rate'; } catch (e) { /* older browsers */ } if (dest) n.connect(dest); return n; };
  const panner = (p, dest) => { if (!ac.createStereoPanner) return gain(1, dest); const n = ac.createStereoPanner(); n.pan.value = p; n.connect(dest); return n; };
  // steer a knob, but only when it has really moved, so the browser isn't sent thousands of orders a minute
  function to(p, x, tc) { if (!p || !isFinite(x)) return; if (p.sfWant !== undefined && Math.abs(p.sfWant - x) <= Math.abs(x) * 0.004 + 1e-5) return; p.sfWant = x; p.setTargetAtTime(x, ac.currentTime, tc || 0.05); }

  function build() {
    const sr = ac.sampleRate; noises(sr); str = [110, 220, 440].map((f) => string(f, 2.4, sr));
    // out: compressor, then a soft ceiling
    const comp = ac.createDynamicsCompressor(), cl = ac.createWaveShaper(), C = MIX.comp, n = 2049, cv = new Float32Array(n), knee = MIX.ceil * 0.8;
    comp.threshold.value = C[0]; comp.knee.value = C[1]; comp.ratio.value = C[2]; comp.attack.value = C[3]; comp.release.value = C[4];
    for (let i = 0; i < n; i++) { const x = (i / (n - 1)) * 2 - 1, a = Math.abs(x); cv[i] = Math.sign(x) * (a < knee ? a : knee + (MIX.ceil - knee) * (1 - Math.exp(-(a - knee) / (MIX.ceil - knee)))); }
    cl.curve = cv; comp.connect(cl); cl.connect(ac.destination); B.comp = comp;
    B.out = gain(MIX.out, comp); B.gate = gain(1, B.out); P.gate = B.gate.gain; B.ui = gain(0, B.out); P.ui = B.ui.gain;
    B.sfx = gain(0, B.gate); P.sfx = B.sfx.gain;
    // world goes through one filter (barrel, air, under water); near skips it
    B.near = gain(1, B.sfx); const wl = B.wl = filt('lowpass', TONE.open, 0.5, B.sfx); P.wl = wl.frequency; B.world = gain(1, wl); B.fx = gain(1, B.world);
    const cd = ac.createDelay(1), cf = filt('lowpass', 1500, 0.5, B.world); cd.delayTime.value = 0.31; B.cliff = gain(0, cd); P.cliff = B.cliff.gain; B.fx.connect(B.cliff); cd.connect(cf);
    // music
    B.mlp = filt('lowpass', TONE.idle, 0.4); P.mlp = B.mlp.frequency; B.mg = gain(1, B.gate); P.mg = B.mg.gain; B.mlp.connect(B.mg); B.mus = gain(0, B.mlp); P.mus = B.mus.gain;
    const dl = ac.createDelay(1.5), fb = gain(MUS.echo[0], dl); dl.delayTime.value = 0.6; dl.connect(fb); dl.connect(gain(MUS.echo[1], B.mus)); B.echo = dl; P.echo = dl.delayTime;
    const tr = gain(1 - MUS.trem[1] / 2, B.mus), lfo = ac.createOscillator(); lfo.frequency.value = MUS.trem[0]; lfo.connect(gain(MUS.trem[1] / 2, tr.gain)); lfo.start(); B.trem = gain(1, tr); B.trem.connect(dl);
    // the barrel's walls: two short ringing echoes, one each side, fed only when the lip is over you
    B.ts = gain(0); P.ts = B.ts.gain; wl.connect(B.ts); B.tm = gain(0); P.tm = B.tm.gain; B.mg.connect(B.tm);
    for (const [d, f, p] of TUBE.echo) { const e = ac.createDelay(0.2), l = filt('lowpass', TUBE.echoF, 0.4), g = gain(f, e); e.delayTime.value = d; B.ts.connect(e); B.tm.connect(e); e.connect(l); l.connect(g); l.connect(panner(p, B.sfx)); }
    // everything that never stops: one looped noise each, silent until frame() turns it up
    const loop = (b) => { const s = ac.createBufferSource(); s.buffer = buf[b]; s.loop = true; s.start(0, Math.random() * buf[b].duration); return s; };
    const tap = (src, name, type, f, q, dest) => { const g = gain(0, dest), F = filt(type, f, q, g); src.connect(F); P[name] = g.gain; P[name + 'F'] = F.frequency; };
    for (const k of [0, 1]) { const s = loop('pink'), pn = panner(0, B.world); P['side' + k] = pn.pan; tap(s, 'body' + k, 'lowpass', 400, 0.5, pn); tap(s, 'hiss' + k, 'bandpass', 3000, 0.5, pn); }
    const lp = panner(0, B.world), ls = gain(1, lp), br = loop('brown'), pk = loop('pink'), fl = ac.createOscillator(); P.lipPan = lp.pan;
    tap(br, 'low', 'lowpass', 150, 0.6, ls); tap(pk, 'mid', 'bandpass', 500, 0.6, ls); tap(pk, 'hi', 'highpass', 3000, 0.5, ls); fl.frequency.value = LIP.flutHz; const fg = gain(0, ls.gain); P.flut = fg.gain; fl.connect(fg); fl.start();
    const deep = loop('brown'); tap(deep, 'growl', 'lowpass', 80, 1.2, B.near); tap(deep, 'roar', 'bandpass', 85, 1.6, B.near); tap(deep, 'rum', 'lowpass', UNDER.rumbleF, 0.9, B.near);
    tap(loop('pink'), 'wind', 'bandpass', 400, 0.8, B.world); tap(loop('white'), 'run', 'bandpass', 1500, 0.6, B.world);
    const g1 = loop('gran'), g2 = loop('gran'); tap(g1, 'tear', 'bandpass', 2000, 0.8, B.world); P.tearR = g1.playbackRate; tap(g2, 'trick', 'bandpass', BOARD.trickleF, 1.6, B.world); g2.playbackRate.value = 0.42;
    A.volume(vol); M.next = ac.currentTime + 0.1; ends = []; last = {};
  }
  // white, pink (like surf, without the rumble), brown (deep) and grains (tearing, trickling). The end is folded into the start so the loops have no seam.
  function noises(sr) {
    const make = (name, secs, fn) => {
      const n = Math.floor(sr * secs), x = Math.floor(sr * 0.25), raw = new Float32Array(n + x); fn(raw); let top = 0; const b = ac.createBuffer(1, n, sr), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) { const k = i < x ? i / x : 1; d[i] = k < 1 ? raw[i] * Math.sqrt(k) + raw[n + i] * Math.sqrt(1 - k) : raw[i]; top += d[i] * d[i]; }
      top = 0.25 / Math.sqrt(top / n || 1); for (let i = 0; i < n; i++) d[i] = clamp(d[i] * top, -1, 1); buf[name] = b;   // all four equally loud
    }, w = () => Math.random() * 2 - 1;
    make('white', 3, (d) => { for (let i = 0; i < d.length; i++) d[i] = w(); });
    make('pink', 7.3, (d) => { let a = 0, b = 0, c = 0, m = 0; const cut = 1 - Math.exp(-6.283 * 95 / sr); for (let i = 0; i < d.length; i++) { const x = w(); a = 0.99765 * a + x * 0.099; b = 0.963 * b + x * 0.2965; c = 0.57 * c + x * 1.0527; const y = a + b + c + x * 0.1848; m += (y - m) * cut; d[i] = y - m; } });
    make('brown', 6.1, (d) => { let a = 0, m = 0; const low = 1 - Math.exp(-6.283 * 38 / sr); for (let i = 0; i < d.length; i++) { a = a * 0.9965 + w() * 0.06; m += (a - m) * low; d[i] = a - m; } });
    make('gran', 4.7, (d) => { let e = 0, left = 0; for (let i = 0; i < d.length; i++) { if (left-- <= 0) { e = Math.max(e, Math.pow(Math.random(), 2.2) * 1.4); left = sr * (0.004 + Math.random() * 0.026); } e *= 1 - 95 / sr; d[i] = w() * (0.1 + e); } });
  }
  // a plucked nylon string: the shape a finger leaves it in goes round and round a loop, a little duller each time
  function string(f, secs, sr) {
    const N = Math.round(sr / f - 0.5), n = Math.floor(sr * secs), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), keep = Math.pow(0.001, 1 / (f * secs * 1.05)); let top = 0;
    for (let h = 1; h <= 24 && h * f < sr * 0.3; h++) { const a = Math.sin(h * Math.PI * STRING.at) / Math.pow(h, STRING.soft), ph = h * h * 1.7; for (let i = 0; i < N; i++) d[i] += a * Math.sin(6.28318530718 * h * i / N + ph); }
    for (let i = 0; i < N; i++) d[i] += (Math.random() * 2 - 1) * STRING.nail;
    for (let i = N; i < n; i++) d[i] = keep * 0.5 * (d[i - N] + (i > N ? d[i - N - 1] : 0));
    for (let i = 0; i < n; i++) top = Math.max(top, Math.abs(d[i])); for (let i = 0; i < n; i++) d[i] *= (0.9 / top) * Math.min(1, i / (sr * 0.002)) * Math.min(1, (n - i) / (sr * 0.05));
    return { f: sr / (N + 0.5), b };
  }

  // ---------- one-shots ----------
  function prune() { const t = ac ? ac.currentTime : 0; if (ends.length) ends = ends.filter((x) => x > t); }
  const tuned = (L, end) => { const c = SEA[place], sc = c.minor ? MIN : MAJ; return L.s !== undefined ? c.key * Math.pow(2, (end ? L.to : L.s) / 12) : c.key * 2 * Math.pow(2, sc[clamp(L.d | 0, 0, 12)] / 12); };
  // o: g louder, p higher, pan, at later, bus
  function play(name, o) {
    const D = SND[name]; o = o || {}; if (!ac || !D || (held && !o.ui) || vol.sfx <= 0.004) return; const t = ac.currentTime; if (last[name] !== undefined && t - last[name] < D.gap) return;
    prune(); if (ends.length + D.v.length > MIX.cap[D.pri]) return; last[name] = t; for (const L of D.v) layer(L, t + (o.at || 0) + (L.at || 0), num(o.g, 1), num(o.p, 1), num(o.pan, 0), o.bus);
  }
  function layer(L, t, g, p, pan, bus) {
    let G = L.g * g; const len = L.len, a = gain(0), stop = t + len + 0.03, tune = L.d !== undefined || L.s !== undefined; if (!(G > 0.0006)) return; let s, F = null, pn = null, head = a;
    if (L.n) {
      s = ac.createBufferSource(); s.buffer = buf[L.b || 'white']; s.loop = true; F = ac.createBiquadFilter(); F.type = L.n; F.Q.value = L.q || 0.7; const top = ac.sampleRate * 0.45; F.frequency.setValueAtTime(Math.min(top, L.f * p), t); if (L.to) F.frequency.exponentialRampToValueAtTime(Math.min(top, L.to * p), t + len); s.connect(F); F.connect(a); if (L.b !== 'brown') G *= MIX.water;
    } else {
      s = ac.createOscillator(); s.type = L.o; const f = tune ? tuned(L) : L.f; s.frequency.setValueAtTime(f * p, t); if (L.to !== undefined) s.frequency.exponentialRampToValueAtTime((tune ? tuned(L, 1) : L.to) * p, t + len * (tune ? 0.6 : 1)); s.connect(a);
    }
    a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(G, t + (L.a || 0.004)); a.gain.exponentialRampToValueAtTime(0.0004, t + len);
    if (Math.abs(pan) > 0.04 && ac.createStereoPanner) { pn = ac.createStereoPanner(); pn.pan.value = clamp(pan, -1, 1); a.connect(pn); head = pn; }
    head.connect(B[bus] || (L.near || tune ? B.near : B.fx)); run(s, t, stop, [a, F, pn], L.n ? Math.random() * 2.5 : undefined);
    ends.push(stop);
  }
  function run(s, t, stop, rest, off) { if (off === undefined) s.start(t); else s.start(t, off); s.stop(stop); s.onended = () => { s.disconnect(); for (const n of rest) if (n) n.disconnect(); }; }
  const vary = (k) => 1 + (Math.random() * 2 - 1) * k;
  // the note a trick scores: a step up the scale for each multiplier, quieter for one you have just done
  function trick(m, k) {
    const c = SEA[place], sc = c.minor ? MIN : MAJ, f = c.key * Math.pow(2, (RISE.oct + sc[clamp(Math.round(num(m, 1)) - 1, 0, 9)]) / 12); prune(); if (ends.length + 2 > MIX.cap[2]) return; const t = ac.currentTime; if (t - (last.trick || -1) < 0.06) return; last.trick = t;
    layer({ o: 'triangle', f, len: RISE.len, g: RISE.g, near: 1 }, t, k, 1, 0); layer({ o: 'sine', f: f * 1.5, len: RISE.len * 1.2, g: RISE.fifth, near: 1 }, t + 0.07, k, 1, 0);
  }
  // birds, far off. One tone whose pitch and loudness are drawn as a string of cries
  function bird(kind, g) {
    prune(); if (ends.length > MIX.cap[0]) return; const o = ac.createOscillator(), F = ac.createBiquadFilter(), a = gain(0), pn = panner(Math.random() * 1.7 - 0.85, B.world); let t = ac.currentTime + 0.02; F.type = 'bandpass'; a.gain.setValueAtTime(0, t);
    if (kind === 'gull') { o.type = 'sawtooth'; F.frequency.value = 1900; F.Q.value = 2.2; const n = 2 + Math.floor(Math.random() * 4), f = 780 * vary(0.12); for (let i = 0; i < n; i++) { const l = 0.36 - i * 0.03, k = g * (1 - i * 0.14); o.frequency.setValueAtTime(f, t); o.frequency.linearRampToValueAtTime(f * 1.55, t + 0.07); o.frequency.exponentialRampToValueAtTime(f * 0.92, t + l); a.gain.setValueAtTime(0.0002, t); a.gain.linearRampToValueAtTime(k, t + 0.05); a.gain.exponentialRampToValueAtTime(0.0002, t + l); t += l + 0.05 + Math.random() * 0.08; } }
    else if (kind === 'tern') { o.type = 'sawtooth'; F.frequency.value = 2600; F.Q.value = 3; const n = 1 + Math.floor(Math.random() * 3), f = 1500 * vary(0.1); for (let i = 0; i < n; i++) { o.frequency.setValueAtTime(f * 1.25, t); o.frequency.exponentialRampToValueAtTime(f * 0.8, t + 0.15); a.gain.setValueAtTime(0.0002, t); a.gain.linearRampToValueAtTime(g, t + 0.02); a.gain.exponentialRampToValueAtTime(0.0002, t + 0.16); t += 0.24 + Math.random() * 0.3; } }
    else { o.type = 'sine'; F.frequency.value = 2900; F.Q.value = 0.5; const n = 3 + Math.floor(Math.random() * 4), f = 2300 * vary(0.15); for (let i = 0; i < n; i++) { const l = 0.07 + Math.random() * 0.1, e = f * (1 + Math.floor(Math.random() * 4) * 0.09); o.frequency.setValueAtTime(e, t); o.frequency.exponentialRampToValueAtTime(e * (i % 2 ? 0.86 : 1.18), t + l); a.gain.setValueAtTime(0.0002, t); a.gain.linearRampToValueAtTime(g, t + 0.015); a.gain.exponentialRampToValueAtTime(0.0002, t + l); t += l + 0.04 + Math.random() * 0.07; } }
    o.connect(F); F.connect(a); a.connect(pn); run(o, ac.currentTime, t + 0.05, [F, a, pn]); ends.push(t);
  }
  // the buoy, tipping one way and then the other
  function bell(g) { prune(); if (ends.length > MIX.cap[0]) return; const f = BELL.f * vary(0.004), two = 0.7 + Math.random() * 0.9; for (const [r, k, l] of BELL.parts) { layer({ o: 'sine', f: f * r, len: l, g: g * k }, ac.currentTime + 0.01, 1, 1, BELL.pan); if (r !== 0.5) layer({ o: 'sine', f: f * r * 1.003, len: l * 0.8, g: g * k * 0.55 }, ac.currentTime + two, 1, 1, BELL.pan); } }

  // ---------- things that happen ----------
  function dunk(k) { sink = -1; skim = 0; play('fall', { g: 0.7 + 0.35 * clamp(k, 0, 1.3), p: vary(0.05) }); } // the body hits the water: the heavy splash
  function happen(e, S) {
    if (e.t === 'next' && num(e.place, -1) >= 0) place = clamp(e.place | 0, 0, 4); else spot(S);
    const dir = S && S.W && S.W.dir < 0 ? -1 : 1, q = num(e.q, 1), m = num(e.m, S ? num(S.mult, 1) : 1), old = num(e.rep, 1) < 1, v = vary(0.05), into = clamp(num(e.into, 5) / (e.t === 'lip' ? MIX.into.lip : MIX.into.land), 0.2, 1.15);
    switch (e.t) {
      case 'pop': play('pop', { p: v }); if (q >= 2) play('chime', { at: 0.42 }); else if (q < 1) play('popbad'); break;
      case 'ready': play('now'); break;
      case 'miss': play('miss'); break;
      case 'move': { const M = MOVE[e.n] || MOVE.Carve; play(M[0], { g: M[1] * (q < 1 ? 0.7 : 1), p: v, pan: 0.3 * dir }); trick(m, (old ? 0.45 : 1) * (q < 1 ? 0.7 : 1)); if (q >= 2) play('chime', { at: 0.09, g: old ? 0.5 : 1 }); break; }
      case 'lip': play('lip', { g: 0.45 + 0.55 * into, p: v, pan: 0.3 * dir }); break;
      case 'air': play('air', { g: 0.7 + 0.3 * clamp(num(e.pop, 1), 0, 1.5), p: v }); break;
      case 'rot': play('rot', { p: Math.pow(2, Math.min(num(e.n, 1) - 1, 8) * 2 / 12) }); break;
      case 'grab': play('grab', { p: v }); break;
      case 'land': play('slap', { g: 0.35 + 0.65 * into, p: v * (1.1 - 0.2 * into) }); if (q < 1 || into > MIX.heavy) play('splash', { g: q < 1 ? 0.55 + 0.45 * into : 0.4, p: v }); if (num(e.pts, 1) > 0 && q >= 0) trick(m, old ? 0.45 : 1); if (q >= 2) play('chime', { at: 0.08 }); break;
      case 'in': play('in'); break;
      case 'spit': play('spit', { p: v }); break;
      case 'foam': play('foam', { p: v, pan: 0.35 * dir }); break;
      case 'sec': play('sec' + e.k); break;
      case 'end': play('end'); break;
      case 'next': play('next'); break;
      case 'fall': play(e.why === 'deep' ? 'falldeep' : e.why === 'lip' ? 'falllip' : 'fallslap'); sink = 0; under = skim = -1; fell = S; fellT = S ? num(S.T, 0) : 0; break; // the splash waits until the body gets to the water
      case 'body': if (sink >= 0) dunk(num(e.into, 1)); else if (under >= 0 || skim >= 0) play('splash', { g: 0.3 + 0.3 * clamp(num(e.into, 1), 0, 1.3), p: 0.9 + 0.2 * Math.random() }); break;
      case 'under': if (sink >= 0) dunk(1); if (skim >= 0) { skim = -1; under = 0; } break; // the sea closes over
      default:                                                                                         // a new kind of event is simply silent
    }
  }
  function spot(S) { if (S && S.W) place = clamp(num(S.W.place, place) | 0, 0, SEA.length - 1); }

  // ---------- every frame ----------
  function frame(S, mode, dt) {
    spot(S); clock += dt; const c = SEA[place], play1 = !!S && mode === 'play' && !S.over, amt = play1 ? 1 : S && mode === 'title' && !S.over ? MIX.title : 0, how = amt ? S.mode : '', dir = S && S.W && S.W.dir < 0 ? -1 : 1;
    const v = num(S && S.v, 0), fast = clamp((v - BOARD.v[0]) / (BOARD.v[1] - BOARD.v[0]), 0, 1.15), air = how === 'air', tube = amt ? clamp(num(S.tube, 0), 0, 1) : 0, danger = amt && how !== 'paddle' ? clamp(num(S.danger, 0), 0, 1) : 0;

    // falling: in the air until the body hits (View says when, 2.2 s at the most), then skimming over the top until you sink, then under water until you come up or start again
    if (sink >= 0 || skim >= 0) { if (mode === 'title' || (play1 && (S !== fell || num(S.T, 0) < fellT))) { sink = skim = -1; fell = null; } else if (sink >= 0) { if ((sink += dt) > 2.2) dunk(1); } else if ((skim += dt) > 1.6) { skim = -1; under = 0; } }
    if (under >= 0) {
      if (!fell && S) { fell = S; fellT = num(S.T, 0); }
      if (mode === 'title' || (play1 && (S !== fell || num(S.T, 0) < fellT))) { under = -1; fell = null; }
      else {
        const was = under; under += dt; if (under > UNDER.at + 0.1 && Math.random() < dt * UNDER.bubbles * (1 - under / UNDER.len * 0.7)) play('bubble', { p: 0.7 + Math.random() * 2.1, g: 0.4 + Math.random() * 0.8, pan: Math.random() * 1.4 - 0.7 });
        for (const b of UNDER.beats) if (was < b && under >= b) play('heart'); if (under >= UNDER.len) { under = -1; fell = null; play('surface'); }
      }
    }
    const wet = under >= UNDER.at;

    // the bed: two sides that wash in at their own uneven pace, the fizz following the body
    for (let k = 0; k < 2; k++) {
      const w = wash[k]; w.p += dt / w.per; if (w.p >= 1) { w.p -= 1; w.per = rnd(c.per); w.size = 0.4 + 0.6 * Math.random(); }
      const env = (p) => w.size * (p <= 0 ? 0 : p < 0.36 ? ease(p / 0.36) : 1 - ease((p - 0.36) / 0.64)), bed = (play1 ? TONE.sea : 1) * (air ? AIR.sea : 1) * (1 - 0.35 * tube);
      to(P['body' + k], c.bodyG * bed * (1 - c.deep + c.deep * env(w.p)), 0.25); to(P['hiss' + k], c.hissG * bed * (1 - c.deep + c.deep * 1.25 * env(w.p - 0.15)), 0.25); to(P['body' + k + 'F'], c.body * (0.8 + 0.5 * env(w.p)), 0.4); to(P['hiss' + k + 'F'], c.hiss, 0.6); to(P['side' + k], (k ? 1 : -1) * c.wide * (1 - 0.7 * tube), 0.3);
    }
    to(P.cliff, c.cliff, 0.5);
    if (mode !== 'pause' && !wet) {
      if (c.bird && (wait.bird -= dt) <= 0) { wait.bird = rnd(c.every); bird(c.bird, c.birdG); }
      if (c.bell && (wait.bell -= dt) <= 0) { wait.bell = rnd(BELL.every); bell(c.bell); }
    }

    // the breaking lip: how close the foam is, and whether it is gaining
    const gap = num(S && S.gap, LIP.gap[1]); if (gap0 !== null && dt > 0 && play1) chase += (clamp((gap0 - gap) / dt / 5, -0.4, 1) - chase) * Math.min(1, dt * 4); else chase = 0; gap0 = play1 ? gap : null;
    let k = clamp((LIP.gap[1] - gap) / (LIP.gap[1] - LIP.gap[0]), 0, 1), loud = amt; if (how === 'paddle') k = LIP.lift * clamp(Math.max(num(S.lift, 0), num(S.q, -0.6) + 0.6), 0, 1); else if (how === 'pop') k = Math.max(k * 0.8, LIP.lift * 0.8); else if (how === 'out') loud *= LIP.end * clamp(1 - num(S.tm, 0) / LIP.fade, 0, 1);
    if (air) loud *= LIP.air; const kk = Math.pow(k, LIP.curve), surge = mix(LIP.size, clamp((num(S && S.H, 3) - 1.5) / 2.8, 0, 1)) + 0.13 * Math.sin(clock * 1.7) * Math.sin(clock * 0.61 + 1);
    to(P.low, loud * mix(LIP.low, kk) * surge, 0.12); to(P.mid, loud * mix(LIP.mid, kk) * surge, 0.12); to(P.hi, loud * (mix(LIP.hi, kk) + LIP.over * ease((num(S && S.b, 0) - 2.7) / 1.4)) * c.lip * (1 - 0.5 * tube), 0.12);
    to(P.lowF, glide(LIP.lowF[0], LIP.lowF[1], k), 0.15); to(P.midF, glide(LIP.midF[0], LIP.midF[1], k) * c.lip + LIP.chase * Math.max(0, chase) * k, 0.15); to(P.hiF, glide(LIP.hiF[1], LIP.hiF[0], k), 0.15);
    to(P.lipPan, dir * mix(LIP.pan, k), 0.2); to(P.flut, LIP.flut * danger, 0.12); to(P.growl, amt * LIP.growl * danger * danger, 0.1); to(P.growlF, mix(LIP.growlF, danger), 0.15);

    // the board
    const on = how === 'ride' || how === 'pop' || how === 'out', edge = Math.abs(num(S && S.edge, 0)), bite = on ? ease((edge - BOARD.edge) / (1 - BOARD.edge)) * clamp(fast + 0.25, 0, 1) : 0;
    to(P.run, on ? amt * mix(BOARD.hiss, fast * fast) : 0, 0.07); to(P.runF, glide(BOARD.hissF[0], BOARD.hissF[1], clamp(fast, 0, 1)), 0.12);
    to(P.tear, amt * BOARD.tear * bite, bite ? 0.035 : 0.07); to(P.tearF, mix(BOARD.tearF, clamp(edge * 0.6 + fast * 0.4, 0, 1)), 0.08); to(P.tearR, mix(BOARD.tearRate, clamp(fast, 0, 1)), 0.1);
    const pad = how === 'paddle' ? clamp(num(S.pad, 0), 0, 1) : 0, hand = how === 'ride' ? clamp(num(S.stall, 0), 0, 1) : 0; to(P.trick, amt * (how === 'paddle' ? BOARD.trickle * (0.3 + 0.7 * pad) : BOARD.stallG * hand), 0.12);
    // a splash as each hand goes in: S.strk passes a whole number for the left and a half for the right, the same count the surfer's arms follow
    const dip = (s) => { side = s; if (pad > 0.08) play('stroke', { g: amt * BOARD.strokeG * (0.55 + 0.45 * pad), p: vary(0.12), pan: side * 0.4 }); }, count = how === 'paddle' ? num(S.strk, -1) : -1;
    if (count >= 0) { const h = Math.floor(count * 2); if (hand0 >= 0 && h > hand0) dip(h % 2 ? 1 : -1); hand0 = h; }
    else { hand0 = -1; if (pad <= 0.08) wait.stroke = 0.05; else if ((wait.stroke -= dt) <= 0) { wait.stroke = Math.max(0.05, wait.stroke + lerp(BOARD.stroke[0], BOARD.stroke[1], pad)); dip(-side); } }
    const wob = clamp(num(S && S.wob, 0), 0, 1); if (on && (v > BOARD.chop || wob > 0.3)) { wait.chop -= dt * (1 + 2 * wob); if (wait.chop <= 0) { wait.chop = rnd(BOARD.chopEvery) * (1.5 - 0.7 * clamp(fast, 0, 1)); play('chop', { g: amt * BOARD.chopG * (0.4 + 0.6 * Math.random()) * (0.6 + 0.6 * fast) * (1 + wob), p: vary(0.25) }); } }

    // wind
    const rush = clamp(v / 14, 0, 1) * 0.7 + clamp((Math.abs(num(S && S.ws, 0)) + Math.abs(num(S && S.wf, 0))) / 12, 0, 1) * 0.3; to(P.wind, air ? amt * mix(AIR.wind, rush) : amt && how !== 'paddle' ? AIR.ride * fast * fast * (1 - tube) : 0, air ? 0.1 : 0.15); to(P.windF, mix(AIR.windF, rush), 0.15);

    // inside the barrel
    to(P.roar, amt * TUBE.roar * tube, tube ? 0.15 : 0.1); to(P.roarF, lerp(TUBE.roarF[0], TUBE.roarF[1], 0.5 + 0.5 * Math.sin(clock * TUBE.wob * 6.28)), 0.2); const ring = ease(tube * 1.3); to(P.ts, TUBE.send * ring, ring ? 0.15 : 0.04); to(P.tm, TUBE.musicSend * ring, ring ? 0.15 : 0.04);
    if (tube > 0.3 && Math.random() < dt * TUBE.drips * tube) play('drip', { p: 0.7 + Math.random() * 1.1, g: amt * (0.4 + Math.random() * 0.9), pan: Math.random() * 1.6 - 0.8 });
    to(P.rum, wet ? UNDER.rumble * (0.75 + 0.25 * Math.sin(clock * 5.1)) * clamp((UNDER.len - under) * 2.5, 0, 1) : 0, wet ? 0.12 : 0.1);

    // the filters over everything: the lowest one asked for wins
    const wl = wet ? UNDER.lp : Math.min(air ? AIR.lp : TONE.open, glide(TONE.open, TUBE.lp, ease(tube))), ml = wet ? UNDER.music : Math.min(!play1 ? TONE.idle : air ? AIR.music : TONE.music, glide(TONE.music, TUBE.music, ease(tube)));
    const tc = wet ? 0.05 : wl < (P.wl.sfWant || TONE.open) ? (air ? 0.09 : TUBE.into) : TUBE.out; to(P.wl, wl, tc); to(P.mlp, ml, wet ? 0.08 : play1 ? tc + 0.05 : 0.3); to(P.mg, wet ? UNDER.musicG : mode === 'pause' ? 0.5 : 1, 0.15);

    heat += (clamp(play1 ? num(S.mult, 1) : 1, 1, 12) - heat) * (1 - Math.exp(-dt / MUS.warm)); music(ac.currentTime);
  }

  // ---------- the music ----------
  const M = { next: 0, step: 0, c: SEA[0] };
  function pluck(f, t, g, len, bus) {
    let s = str[0]; for (const x of str) if (Math.abs(Math.log(x.f / f)) < Math.abs(Math.log(s.f / f))) s = x; const o = ac.createBufferSource(), a = ac.createGain(); o.buffer = s.b; o.playbackRate.value = f / s.f;
    a.gain.setValueAtTime(g, t); a.gain.setValueAtTime(g, t + len * 0.6); a.gain.linearRampToValueAtTime(0, t + len); o.connect(a); a.connect(bus || B.mus); if (!bus) a.connect(B.echo); run(o, t, t + len + 0.02, [a]);
  }
  // a chord held for two bars: a soft reed and its slightly sharp twin on each note, through one filter
  function chord(fs, t, len) {
    const F = filt('lowpass', MUS.padF * 0.6, 0.4, B.mus), a = gain(0, F), o2 = gain(0.2, a); F.frequency.setValueAtTime(MUS.padF * 0.6, t); F.frequency.linearRampToValueAtTime(MUS.padF, t + len * 0.5); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(MUS.pad, t + len * 0.35); a.gain.setValueAtTime(MUS.pad, t + len * 0.75); a.gain.linearRampToValueAtTime(0, t + len * 1.15);
    fs.forEach((f, i) => { const o = ac.createOscillator(), w = ac.createOscillator(); o.type = 'triangle'; w.type = 'sawtooth'; o.frequency.value = f; w.frequency.value = f * 1.004; o.connect(a); w.connect(o2); run(o, t, t + len * 1.18, i ? [] : [a, o2, F]); run(w, t, t + len * 1.18, []); });
  }
  function shake(t, g) { const s = ac.createBufferSource(), F = filt('highpass', 6200, 0.7), a = gain(0, B.mus); s.buffer = buf.white; s.connect(F); F.connect(a); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(g, t + 0.018); a.gain.exponentialRampToValueAtTime(0.0004, t + 0.085); run(s, t, t + 0.1, [F, a], Math.random() * 2.5); }
  function kick(t) { const o = ac.createOscillator(), a = gain(0, B.mus); o.frequency.setValueAtTime(105, t); o.frequency.exponentialRampToValueAtTime(43, t + 0.11); a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(MUS.kick, t + 0.004); a.gain.exponentialRampToValueAtTime(0.0008, t + 0.24); o.connect(a); run(o, t, t + 0.26, [a]); }
  // notes are booked a quarter of a second ahead on the sound card's own clock, so a slow frame never trips the beat
  function music(now) {
    if (vol.music <= 0.01) { M.next = now + 0.1; return; } if (M.next < now) M.next = now + 0.03; const on = MUS.on;
    while (M.next < now + 0.25) {
      const b = M.step % 128, i = b % 16, ci = b >> 4; if (i === 0) M.c = SEA[place]; const c = M.c, E = 30 / c.bpm, st = (n) => c.key * Math.pow(2, n / 12), ch = (c.minor ? MUS.minor : MUS.major)[ci], sc = c.minor ? MIN : MAJ, h = heat, t = M.next + (b % 2 ? MUS.swing * E : 0) + Math.random() * MUS.loose, beat = i % 4 === 0;
      if (i === 0) { to(P.echo, E * 3 / 2, 0.2); chord(ch.slice(0, 4).map((n) => st(n + (n < 3 ? 12 : 0))), t, 16 * E); }
      const p = MUS.pick[ci % 2][i]; if (p >= 0 && (b % 2 === 0 || h > on.full)) pluck(st(ch[p] + 12), t, MUS.line * (beat ? 1 : 0.68) * (0.72 + 0.28 * clamp(h / 3, 0, 1)) * vary(0.1), 1.9);
      let root = ch[0] - 12; if (st(root) > 100) root -= 12; else if (st(root) < 52) root += 12; if (h > on.bass && (i === 0 || i === 8 || (h > on.shake && (i === 6 || i === 13)))) pluck(st(i === 13 ? root + 7 : root), t, MUS.bass * (i === 0 ? 1 : 0.8), 1.7, B.mus);
      if (h > on.shake) shake(t, MUS.shake * (i % 4 === 2 ? 1.5 : b % 2 ? 0.6 : 0.9) * vary(0.15)); if (h > on.kick && (i === 0 || i === 7 || i === 8)) kick(t);
      if (h > on.reply && MUS.reply[ci]) for (const [s, d] of MUS.reply[ci]) if (s === i) pluck(st(sc[d] + 12), t, MUS.reply2, 2.2, B.trem);
      if (h > on.high && i % 4 === 3) pluck(st(ch[4 - (i >> 2) % 3] + 24), t, MUS.line * 0.3, 1.5);
      M.step++; M.next += E;
    }
  }
})();
