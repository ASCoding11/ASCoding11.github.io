/* Slickwater: music. Played by code on the Web Audio clock, like every other sound: no files. Every tune was written for
   this game. All five live in the notes of C major / A minor, the key audio.js's own cues are in, so a cue never clashes.

   What plays (scene()):
     title, garage, on foot, driving   the radio station (settings.radio: 'brine' 'bilge' 'ferry' or 'off'), with drums and the
                                       full bass only in a car
     a job                             'job', a sneaking groove. R (or Settings) during a job puts the station on instead
     HEAT                              'chase', in four strengths: searching or in pursuit, at heat 1 or 2
     job done, caught, knocked out     the band stops for audio.js's stinger, then plays a two second ending after it
     paused, map, hidden tab           held; soft under the map; it plays on in the garage and in Settings, to hear the slider
   A tune is SONGS[id]: chords, melodies and patterns. section(id, i) turns them into notes, 8 bars at a time and always the
   same for the same i: a melody comes back changed, and solos are made up from the chords. Band plays notes on any clock.
   A change of tune waits for the beat (into a chase, up a strength) or the bar (everything else). Times and levels are in T.

   SW.music = { frame, wants() (audio.js: keep the clock running in pause), next() (the radio key), section, Band, SONGS,
     STATIONS, now, booked, live, bus }. Settings: music 0..1 (squared into gain; 0 or Volume 0: no work at all), radio. */
(function () {
  'use strict';
  const SW = window.SW;
  const T = SW.TUNING.music = {
    ahead: 0.4,               // s, how far notes are booked before they sound
    level: 0.44,              // linear gain with the slider at 1
    eq: [60, 1800, 5],        // Hz, Hz, dB: less rumble and more sparkle, so that it sits above the engine and not in it
    easeT: 4,                 // s out of sight before a chase calms down
    chaseMin: 6,              // s a chase tune plays at least
    carT: 1.2,                // s in or out of a car before the band changes
    breath: 1.3,              // s of rest after a chase, for the "you lost them" cue
    duck: { cue: 0.4, talk: 0.62, map: 0.45 },      // gain under a cue, while someone's words are up, behind the map
    endAt: 1.3                // s after the stinger starts that the band's ending does
  };
  const hz = (n) => 440 * Math.pow(2, (n - 69) / 12);

  // ================================================================ the tunes
  const QUAL = { '': [0, 4, 7], m: [0, 3, 7], 6: [0, 4, 7, 9], m6: [0, 3, 7, 9], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], maj7: [0, 4, 7, 11], 9: [0, 4, 7, 10, 2], m9: [0, 3, 7, 10, 2], add9: [0, 4, 7, 2], sus: [0, 5, 7] };
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, SCALE = [0, 2, 4, 5, 7, 9, 11];
  const CH = {}; const chord = (s) => CH[s] || (CH[s] = { name: s, root: PC[s[0]], tones: QUAL[s.slice(1)].map((t) => (t + PC[s[0]]) % 12) });
  const inKey = (n, c) => SCALE.indexOf(n % 12) >= 0 || c.tones.indexOf(n % 12) >= 0;
  /* Parts: p patch or b drum, l layer (0 chords, 1 bass, 2 tune, 3 light percussion, 4 drums, 5 extra), v level, pan.
     Melodies: a bar is a list of [sixteenth, MIDI note, length]. Basses: [sixteenth, what, length], what = r root, 5 fifth,
     3 third, 7 top of the chord, o octave, a step into the next root. Drums: x hard, o normal, - soft. Sections: c chords, a bar each,
     m melody (or 'solo', or none), g comping parts, d drum pattern (none = no drums), t bars before the drums come in. */
  const DR = { kick: ['kick', 0.62, 0], snare: ['snare', 0.42, 0.05], rim: ['rim', 0.26, 0.2], hat: ['hat', 0.19, 0.3], open: ['open', 0.18, 0.3], tom: ['tom', 0.4, -0.25], crash: ['crash', 0.28, -0.2] };
  const kit = (o, loud) => { for (const k in DR) if (!o[k]) o[k] = { b: DR[k][0], l: 4, v: DR[k][1] * loud, pan: DR[k][2] }; return o; };
  const M_BRINE = {
    A: [[[4, 76, 2], [6, 79, 2], [8, 81, 3], [11, 79, 3]], [[2, 76, 2], [4, 74, 2], [6, 76, 6]], [[4, 76, 2], [6, 79, 2], [8, 84, 3], [11, 81, 3]], [[2, 79, 2], [4, 76, 2], [6, 79, 6]],
      [[0, 77, 3], [3, 81, 3], [6, 79, 2], [8, 77, 4], [12, 74, 4]], [[0, 74, 3], [3, 77, 3], [6, 76, 2], [8, 74, 4], [12, 71, 4]], [[0, 72, 3], [3, 76, 3], [6, 79, 6]], []],
    B: [[[4, 76, 2], [6, 79, 2], [8, 81, 3], [11, 79, 3]], [[2, 79, 2], [4, 76, 2], [6, 83, 6]], [[4, 81, 2], [6, 79, 2], [8, 77, 3], [11, 76, 3]], [[2, 72, 2], [4, 76, 2], [6, 81, 6]],
      [[0, 81, 3], [3, 77, 3], [6, 79, 2], [8, 81, 4], [12, 77, 4]], [[0, 79, 3], [3, 74, 3], [6, 76, 2], [8, 77, 4], [12, 74, 4]], [[0, 76, 2], [2, 74, 2], [4, 72, 8]], []],
    C: [[[0, 84, 6], [6, 81, 2], [8, 79, 7]], [[0, 80, 6], [6, 77, 2], [8, 74, 7]], [[0, 79, 6], [6, 76, 2], [8, 74, 7]], [[0, 73, 6], [6, 76, 2], [8, 79, 7]],
      [[0, 81, 4], [4, 77, 4], [8, 74, 4], [12, 77, 4]], [[0, 79, 3], [3, 77, 3], [6, 74, 8]], [[0, 72, 10]], [[8, 72, 2], [10, 74, 2], [12, 76, 2], [14, 79, 2]]]
  };
  const M_BILGE = {
    A: [[[0, 74, 2], [3, 77, 1], [4, 79, 2], [7, 77, 1], [10, 74, 3]], [[6, 72, 2], [8, 74, 4]], [[0, 74, 2], [3, 77, 1], [4, 79, 2], [7, 81, 1], [10, 83, 3]], [[6, 81, 2], [8, 79, 4]],
      [[0, 74, 2], [3, 77, 1], [4, 79, 2], [7, 77, 1], [10, 74, 3]], [[2, 72, 2], [4, 69, 2], [6, 72, 2], [8, 74, 4]], [[0, 83, 2], [3, 81, 1], [4, 79, 2], [7, 77, 1], [10, 79, 3]], [[8, 76, 2], [10, 73, 2], [12, 69, 3]]],
    B: [[[0, 81, 6], [6, 79, 2], [8, 76, 6]], [[0, 79, 6], [6, 76, 2], [8, 74, 6]], [[0, 76, 4], [6, 79, 2], [8, 84, 6]], [[4, 81, 2], [6, 79, 2], [8, 76, 6]],
      [[0, 81, 6], [6, 84, 2], [8, 81, 6]], [[0, 83, 6], [6, 79, 2], [8, 76, 6]], [[0, 77, 3], [3, 76, 3], [6, 74, 2], [8, 72, 3], [11, 74, 5]], [[0, 73, 4], [4, 76, 4], [8, 79, 6]]]
  };
  const M_FERRY = {
    A: [[[0, 76, 6], [6, 81, 6], [12, 79, 4]], [[0, 76, 12]], [[0, 74, 6], [6, 79, 6], [12, 81, 4]], [[0, 83, 12]], [[0, 84, 6], [6, 83, 2], [8, 81, 8]], [[4, 79, 4], [8, 76, 8]], [[0, 79, 6], [6, 76, 6], [12, 74, 4]], [[0, 71, 10]]],
    B: [[[0, 77, 8], [8, 81, 8]], [[0, 84, 6], [6, 81, 2], [8, 77, 8]], [[0, 76, 8], [8, 81, 8]], [[0, 79, 6], [6, 77, 2], [8, 72, 8]], [[0, 74, 4], [4, 76, 4], [8, 79, 8]], [[0, 84, 6], [6, 79, 10]], [[0, 83, 6], [6, 81, 2], [8, 79, 8]], [[0, 74, 12]]]
  };
  const M_JOB = {
    A: [[[2, 69, 1], [4, 72, 1], [6, 76, 2], [11, 74, 1], [12, 72, 2]], [[6, 69, 1], [8, 67, 1], [10, 69, 3]], [[2, 69, 1], [4, 74, 1], [6, 77, 2], [11, 76, 1], [12, 74, 2]], [[6, 72, 1], [8, 69, 1], [10, 74, 3]],
      [[2, 69, 1], [4, 72, 1], [6, 76, 2], [11, 74, 1], [12, 72, 2]], [[4, 79, 1], [6, 76, 1], [8, 74, 1], [10, 76, 3]], [[0, 77, 2], [4, 76, 2], [8, 74, 2], [12, 72, 2]], [[0, 71, 2], [4, 68, 2], [8, 71, 2], [10, 74, 2], [12, 76, 3]]],
    B: [[[0, 81, 3], [6, 79, 2], [8, 76, 3]], [[4, 74, 2], [6, 76, 2], [8, 79, 4]], [[0, 79, 3], [6, 76, 2], [8, 74, 3]], [[4, 72, 2], [6, 74, 2], [8, 76, 4]], [[0, 81, 3], [6, 84, 2], [8, 81, 3]], [[4, 79, 2], [6, 81, 2], [8, 83, 4]], [[0, 80, 2], [3, 83, 2], [6, 86, 2], [10, 83, 3]], [[0, 80, 2], [3, 76, 2], [6, 74, 2], [10, 71, 3]]]
  };
  const M_CHASE = {
    A: [[[0, 81, 3], [3, 84, 3], [6, 83, 2], [8, 81, 4], [12, 76, 4]], [[0, 79, 3], [3, 76, 3], [6, 74, 2], [8, 76, 6]], [[0, 77, 3], [3, 81, 3], [6, 79, 2], [8, 77, 4], [12, 74, 4]], [[0, 77, 3], [3, 76, 3], [6, 72, 2], [8, 74, 6]],
      [[0, 84, 3], [3, 81, 3], [6, 77, 2], [8, 81, 6]], [[0, 83, 3], [3, 79, 3], [6, 74, 2], [8, 79, 6]], [[0, 81, 2], [2, 83, 2], [4, 84, 2], [6, 88, 6], [12, 86, 2], [14, 84, 2]], [[0, 83, 4], [4, 80, 4], [8, 76, 5]]],
    B: [[[0, 74, 2], [2, 77, 2], [4, 81, 4], [10, 81, 2], [12, 77, 4]], [[0, 74, 6], [8, 77, 2], [10, 76, 2], [12, 74, 4]], [[0, 72, 2], [2, 76, 2], [4, 81, 4], [10, 81, 2], [12, 76, 4]], [[0, 72, 6], [8, 76, 2], [10, 74, 2], [12, 72, 4]],
      [[0, 77, 2], [2, 81, 2], [4, 84, 4], [10, 84, 2], [12, 81, 4]], [[0, 77, 6], [8, 81, 2], [10, 79, 2], [12, 77, 4]], [[0, 76, 4], [4, 80, 4], [8, 83, 4], [12, 86, 4]], [[0, 88, 6], [8, 83, 2], [10, 80, 2], [12, 76, 3]]]
  };
  const SONGS = {
    // Radio Brine: sunny surf with a whistled tune. Also the title's music
    brine: {
      bpm: 108, swing: 0.08, trim: 1, center: 66, leads: ['whistle', 'vibes', 'twang'], solo: ['twang', 'vibes'], low: 69, high: 86,
      parts: kit({ uke: { p: 'uke', l: 0, v: 0.158, pan: -0.3 }, pad: { p: 'pad', l: 0, v: 0.053, pan: 0.15 }, bass: { p: 'bass', l: 1, v: 0.209, pan: 0 }, whistle: { p: 'whistle', l: 2, v: 0.234, pan: 0.1 }, vibes: { p: 'vibes', l: 2, v: 0.36, pan: 0.25 }, twang: { p: 'twang', l: 2, v: 0.306, pan: 0.2 },
        shaker: { b: 'shaker', l: 3, v: 0.23, pan: 0.35 }, conga: { b: 'conga', l: 3, v: 0.23, pan: -0.35 } }, 0.85),
      form: ['I', 'A', 'A2', 'K', 'B', 'A', 'S', 'B', 'K', 'S', 'A2'],
      sec: { I: { c: '| C6 C6 Am7 Am7 Dm7 G7 C6 G7', g: ['uke'] }, A: { c: '| C6 C6 Am7 Am7 Dm7 G7 C6 G7', m: 'A', g: ['uke'], d: 0 }, A2: { c: '| C6 Em7 Fmaj7 Fmaj7 Dm7 G7 C6 C6', m: 'B', g: ['uke'], d: 1 },
        B: { c: '| Fmaj7 Fm6 Em7 A7 Dm7 G7 C6 C7', m: 'C', g: ['uke', 'pad'], d: 2 }, K: { c: '| Am7 D9 Am7 D9 F6 F6 Gsus G7', g: ['uke', 'pad'], d: 1, t: 4 }, S: { c: '| C6 Em7 Fmaj7 Fm6 Em7 A7 Dm7 G7', m: 'solo', g: ['uke'], d: 0 } },
      mel: M_BRINE, comp: { uke: [[[2, 1], [6, 2], [10, 1], [14, 2]], [[2, 1], [5, 1], [8, 1], [11, 1], [14, 2]], [[0, 2], [3, 1], [6, 2], [10, 1], [12, 1], [14, 1]]], pad: [[[0, 15]]] },
      bass: [[[0, 'r', 5], [6, '5', 2], [8, 'r', 5], [14, 'a', 2]], [[0, 'r', 3], [3, 'r', 3], [6, 'o', 2], [8, '5', 4], [12, '3', 2], [14, 'a', 2]], [[0, 'r', 6], [6, 'r', 2], [10, '5', 2], [12, 'o', 2], [14, 'a', 2]]],
      drum: [{ kick: 'x.....o.o.......', snare: '....x.......x...', hat: 'o.-.o.-.o.-.o.-.' }, { kick: 'x.....o...o.....', snare: '....x..-....x.-.', hat: 'o-o-o-o-o-o-o-o-' }, { kick: 'x.......x.o.....', rim: '...o..o....o....', snare: '............o...', hat: 'o.o.o.o.o.o.o.o.' }],
      perc: [{ shaker: '--o---o---o---o-' }, { shaker: '--o---o---o---o-', conga: '......o...o..o..' }], rhythm: [[[0, 3], [3, 3], [6, 4], [12, 3]], [[2, 2], [4, 2], [6, 6]], [[0, 2], [2, 2], [4, 4], [8, 2], [10, 4]], [[4, 3], [7, 3], [10, 5]]]
    },
    // The Bilge: dockside funk, brass and a busy bass
    bilge: {
      bpm: 98, swing: 0.2, trim: 1.12, center: 64, leads: ['brass', 'clav', 'brass'], solo: ['vibes', 'clav'], low: 67, high: 86,
      parts: kit({ clav2: { p: 'clav', l: 0, v: 0.114, pan: -0.35 }, ep: { p: 'ep', l: 0, v: 0.095, pan: 0.25 }, bass: { p: 'slap', l: 1, v: 0.211, pan: 0 }, brass: { p: 'brass', l: 2, v: 0.24, pan: 0.15 }, clav: { p: 'clav', l: 2, v: 0.34, pan: 0.2 }, vibes: { p: 'vibes', l: 2, v: 0.38, pan: 0.25 },
        shaker: { b: 'shaker', l: 3, v: 0.207, pan: 0.35 }, conga: { b: 'conga', l: 3, v: 0.23, pan: -0.35 } }, 0.72),
      form: ['I', 'A', 'A', 'B', 'K', 'S', 'A', 'B', 'K', 'S', 'B'],
      sec: { I: { c: '| Dm9 Dm9 G9 G9 Dm9 Dm9 G9 A7', g: ['clav2'], d: 0, t: 4 }, A: { c: '| Dm9 Dm9 G9 G9 Dm9 Dm9 G9 A7', m: 'A', g: ['clav2'], d: 0 }, B: { c: '| Fmaj7 Em7 Am7 Am7 Fmaj7 Em7 Dm7 A7', m: 'B', g: ['ep'], d: 1 },
        K: { c: '| Dm9 Dm9 Dm9 Dm9 G9 G9 G9 A7', g: [], d: 2 }, S: { c: '| Dm9 G9 Cmaj7 Fmaj7 Dm9 G9 Em7 A7', m: 'solo', g: ['clav2', 'ep'], d: 1 } },
      mel: M_BILGE, comp: { clav2: [[[2, 1], [5, 1], [7, 1], [10, 1], [13, 1]], [[4, 1], [6, 1], [7, 1], [11, 1], [14, 1]], [[1, 1], [2, 1], [6, 1], [9, 1], [10, 1], [14, 1]]], ep: [[[0, 6], [10, 5]], [[0, 3], [6, 8]], [[2, 5], [8, 7]]] },
      bass: [[[0, 'r', 2], [3, 'r', 1], [6, 'o', 1], [7, '7', 1], [10, 'r', 2], [13, '5', 1], [14, 'a', 2]], [[0, 'r', 3], [4, 'o', 1], [6, 'r', 1], [8, '7', 2], [11, '5', 1], [12, 'r', 2], [15, 'a', 1]], [[0, 'r', 2], [2, 'r', 1], [5, '5', 1], [7, 'o', 2], [10, '7', 1], [11, '5', 1], [14, 'a', 2]]],
      drum: [{ kick: 'x..o......o..o..', snare: '....x..-.-..x..-', hat: 'o-o-o-o-o-o-o-o-' }, { kick: 'x.....o...o.....', snare: '....x..-....x...', hat: 'o.o.o.o.o.o.o.o.', open: '..............o.' }, { kick: 'x..o..o...o.....', snare: '....x..-.-..x.-.', hat: 'o-oo-oo-o-oo-oo-' }],
      perc: [{ conga: '..o..o.o..o..oo.' }, { shaker: 'o-o-o-o-o-o-o-o-', conga: '......oo......o.' }], rhythm: [[[0, 2], [3, 1], [4, 2], [8, 2], [11, 3]], [[2, 1], [3, 1], [5, 3], [10, 4]], [[0, 1], [2, 1], [3, 1], [6, 4], [12, 2]], [[4, 2], [7, 1], [8, 6]]]
    },
    // Night Ferry: slow lights on the water, synths
    ferry: {
      bpm: 92, swing: 0, trim: 1.3, center: 62, leads: ['synth', 'glass', 'synth'], solo: ['glass', 'synth'], low: 67, high: 86,
      parts: kit({ pad: { p: 'pad', l: 0, v: 0.075, pan: -0.1 }, arp: { p: 'glass', l: 0, v: 0.085, pan: -0.35, ar: 1 }, bass: { p: 'sbass', l: 1, v: 0.198, pan: 0 }, synth: { p: 'synth', l: 2, v: 0.19, pan: 0.1 }, glass: { p: 'glass', l: 2, v: 0.3, pan: 0.25 },
        shaker: { b: 'shaker', l: 3, v: 0.172, pan: 0.35 }, snap: { b: 'snap', l: 3, v: 0.149, pan: -0.2 } }, 0.62),
      form: ['I', 'A', 'B', 'A', 'K', 'S', 'B', 'K', 'A', 'S'],
      sec: { I: { c: '| Fmaj7 Fmaj7 G6 G6 Am7 Am7 Em7 Em7', g: ['pad', 'arp'], d: 0, t: 4 }, A: { c: '| Fmaj7 Fmaj7 G6 G6 Am7 Am7 Em7 Em7', m: 'A', g: ['pad', 'arp'], d: 0 }, B: { c: '| Dm7 Dm7 Fmaj7 Fmaj7 Cadd9 Cadd9 G6 G6', m: 'B', g: ['pad', 'arp'], d: 1 },
        K: { c: '| Am9 Am9 Fmaj7 Fmaj7 Dm7 Dm7 Gsus G', g: ['pad', 'arp'], d: 2, t: 4 }, S: { c: '| Fmaj7 G6 Am7 Em7 Fmaj7 G6 Cadd9 G6', m: 'solo', g: ['pad', 'arp'], d: 1 } },
      mel: M_FERRY, comp: { pad: [[[0, 16]]], arp: [[[0, 2], [3, 2], [6, 2], [8, 2], [11, 2], [14, 2]], [[2, 2], [4, 2], [6, 2], [10, 2], [12, 2], [14, 2]], [[0, 2], [2, 2], [6, 2], [8, 2], [10, 2], [14, 2]]] },
      bass: [[[0, 'r', 2], [2, 'r', 2], [6, 'r', 2], [8, 'r', 2], [10, 'o', 2], [14, '5', 2]], [[0, 'r', 6], [6, 'o', 2], [8, 'r', 5], [14, 'a', 2]], [[0, 'r', 2], [4, 'r', 2], [6, '5', 2], [8, 'r', 2], [12, 'r', 2], [14, 'o', 2]]],
      drum: [{ kick: 'x...o...o...o...', snare: '....o.......o...', hat: '..o...o...o...o.' }, { kick: 'x...o...o...o.o.', snare: '....o.......o..-', hat: '..o-..o-..o-..o-' }, { kick: 'x.......o.o.....', rim: '....o..o....o...', hat: 'o-o-o-o-o-o-o-o-' }],
      perc: [{ shaker: 'o-o-o-o-o-o-o-o-' }, { snap: '....o.......o...', shaker: '..o...o...o...o.' }], rhythm: [[[0, 6], [6, 6], [12, 4]], [[0, 4], [4, 4], [8, 8]], [[0, 3], [3, 3], [6, 10]], [[4, 4], [8, 6], [14, 2]]]
    },
    // a job: on tiptoe
    job: {
      bpm: 116, swing: 0.14, trim: 1.05, center: 62, leads: ['vibes', 'clav', 'vibes'], solo: ['clav', 'vibes'], low: 64, high: 84,
      parts: kit({ mar: { p: 'marimba', l: 0, v: 0.163, pan: -0.35, ar: 1 }, ep: { p: 'ep', l: 0, v: 0.125, pan: 0.3 }, bass: { p: 'bass', l: 1, v: 0.223, pan: 0 }, vibes: { p: 'vibes', l: 2, v: 0.304, pan: 0.15 }, clav: { p: 'clav', l: 2, v: 0.246, pan: 0.2 },
        snap: { b: 'snap', l: 3, v: 0.299, pan: 0.25 }, shaker: { b: 'shaker', l: 3, v: 0.196, pan: -0.3 } }, 0.82),
      form: ['I', 'A', 'B', 'K', 'A', 'S', 'B', 'K', 'S'],
      sec: { I: { c: '| Am7 Am7 Am7 Am7 Dm7 Dm7 Am7 E7', g: ['mar'], d: 0, t: 4 }, A: { c: '| Am7 Am7 Dm7 Dm7 Am7 Am7 Dm7 E7', m: 'A', g: ['mar'], d: 0 }, B: { c: '| Fmaj7 G6 Em7 Am7 Fmaj7 G6 E7 E7', m: 'B', g: ['ep'], d: 1 },
        K: { c: '| Am7 Am7 D9 D9 Fmaj7 Fmaj7 E7 E7', g: ['mar', 'ep'], d: 2, t: 4 }, S: { c: '| Am7 D9 Am7 D9 Fmaj7 G6 Am7 E7', m: 'solo', g: ['mar'], d: 1 } },
      mel: M_JOB, comp: { mar: [[[0, 1], [3, 1], [6, 1], [8, 1], [11, 1], [14, 1]], [[2, 1], [4, 1], [7, 1], [10, 1], [12, 1], [15, 1]], [[0, 1], [2, 1], [5, 1], [8, 1], [10, 1], [13, 1]]], ep: [[[2, 2], [8, 5]], [[0, 2], [6, 5], [14, 1]], [[4, 3], [10, 4]]] },
      bass: [[[0, 'r', 1], [3, '5', 1], [4, 'o', 1], [8, 'r', 1], [11, '7', 1], [12, '5', 1], [14, 'a', 1]], [[0, 'r', 1], [4, 'r', 1], [6, 'o', 1], [8, '7', 1], [10, '5', 1], [14, 'a', 1]], [[0, 'r', 2], [6, 'r', 1], [7, 'o', 1], [10, '5', 1], [12, '3', 1], [14, 'a', 1]]],
      drum: [{ kick: 'x.......o.......', hat: 'o.-.o.-.o.-.o.-.' }, { kick: 'x.....o.o.......', rim: '....o.......o..-', hat: 'o-o-o-o-o-o-o-o-' }, { kick: 'x..o....o.......', rim: '....o..o....o...', hat: 'o.o.o.o.o.o.o.o.' }],
      perc: [{ snap: '....o.......o...' }, { snap: '....o.......o...', shaker: '--o---o---o---o-' }], rhythm: [[[2, 1], [4, 1], [6, 2], [10, 2]], [[0, 1], [3, 1], [6, 1], [8, 3]], [[4, 1], [6, 1], [8, 1], [10, 1], [12, 2]], [[0, 2], [6, 3], [12, 2]]]
    },
    // a chase: surf guitar at full tilt; layer 5 is heat 2
    chase: {
      bpm: 152, swing: 0, trim: 1, center: 64, leads: ['twang', 'brass', 'twang'], solo: ['organ2', 'twang'], low: 69, high: 88, harm: 'lead2',
      parts: kit({ pad: { p: 'pad', l: 0, v: 0.09, pan: 0.1 }, bass: { p: 'bass', l: 1, v: 0.192, pan: 0 }, twang: { p: 'twang', l: 2, v: 0.333, pan: 0.15 }, brass: { p: 'brass', l: 2, v: 0.21, pan: 0.15 }, organ2: { p: 'organ', l: 2, v: 0.175, pan: 0.2 },
        chug: { p: 'chug', l: 4, v: 0.115, pan: -0.35 }, hat: { b: 'hat', l: 3, v: 0.218, pan: 0.3 }, tick: { b: 'rim', l: 3, v: 0.138, pan: -0.3 },
        lead2: { p: 'brass', l: 5, v: 0.106, pan: -0.3 }, organ: { p: 'organ', l: 5, v: 0.088, pan: -0.15 }, tamb: { b: 'tamb', l: 5, v: 0.188, pan: 0.4 }, tom2: { b: 'tom', l: 5, v: 0.325, pan: -0.3 } }, 0.74),
      form: ['A', 'B', 'K', 'A', 'S', 'C', 'B', 'K', 'S', 'C'],
      sec: { A: { c: '| Am Am Dm Dm F G Am E7', m: 'A', g: ['pad', 'chug', 'organ'], d: 0 }, B: { c: '| Dm Dm Am Am F F E7 E7', m: 'B', g: ['pad', 'chug', 'organ'], d: 1 }, K: { c: '| Am Am Dm Dm Am Am F E7', g: ['pad', 'chug', 'organ'], d: 2 },
        C: { c: '| F G C Am F G E7 E7', m: 'solo', g: ['pad', 'chug', 'organ'], d: 1 }, S: { c: '| Am Dm G C F Dm E7 E7', m: 'solo', g: ['pad', 'chug', 'organ'], d: 0 } },
      mel: M_CHASE, comp: { pad: [[[0, 16]]], chug: [[[0, 1], [2, 1], [3, 1], [6, 1], [8, 1], [10, 1], [11, 1], [14, 1]], [[0, 1], [2, 1], [4, 2], [8, 1], [10, 1], [12, 2]], [[0, 2], [3, 2], [6, 1], [8, 1], [9, 1], [10, 1], [12, 1], [14, 1]]], organ: [[[4, 1], [12, 1]], [[2, 1], [6, 1], [10, 1], [14, 1]], [[0, 2], [6, 2], [12, 2]]] },
      bass: [[[0, 'r', 2], [2, 'r', 2], [4, 'r', 2], [6, '5', 2], [8, 'r', 2], [10, 'r', 2], [12, 'o', 2], [14, 'a', 2]], [[0, 'r', 2], [2, 'o', 2], [4, 'r', 2], [6, 'o', 2], [8, '5', 2], [10, 'o', 2], [12, 'r', 2], [14, 'a', 2]], [[0, 'r', 2], [2, 'r', 2], [4, '3', 2], [6, 'r', 2], [8, '5', 2], [10, 'r', 2], [12, '3', 2], [14, 'a', 2]]],
      drum: [{ kick: 'x.....o.x.......', snare: '....x.......x...' }, { kick: 'x.....o.x.o.....', snare: '....x.x.....x...' }, { kick: 'x...x...x...x...', snare: '....x..-....x.x.' }],
      perc: [{ hat: 'x.o.x.o.x.o.x.o.', tick: '......o.......o.', tamb: 'o-o-o-o-o-o-o-o-' }, { hat: 'x-o-x-o-x-o-x-o-', tick: '......o.......o.', tamb: '..o...o...o...o.', tom2: '..........o.oo..' }], rhythm: [[[0, 3], [3, 3], [6, 2], [8, 4], [12, 4]], [[0, 2], [2, 2], [4, 4], [10, 6]], [[0, 1], [2, 1], [4, 1], [6, 2], [8, 6]], [[2, 2], [4, 2], [6, 2], [8, 2], [10, 5]]]
    }
  };
  // how loud each layer is in each scene
  const MIX = { foot: [1, 0.65, 0.8, 0.8, 0, 0], car: [1, 1, 1, 1, 1, 0], job: [1, 1, 1, 1, 1, 0], search1: [1, 0.75, 0, 0.9, 0, 0], search2: [1, 0.9, 0, 1, 0.45, 0], chase1: [0.7, 0.95, 1, 1, 0.9, 0], chase2: [0.7, 1, 1, 1, 1, 1] };
  const STATIONS = [['brine', 'Radio Brine'], ['bilge', 'The Bilge'], ['ferry', 'Night Ferry'], ['off', '']];
  /* The endings, after audio.js's own stinger and in its key: [sixteenth at 120 a minute, part of ENDP, note, length, level].
     Done: up to C and a tip of the hat. Caught: four steps down to A, and a small question. */
  const ENDP = { bass: { p: 'bass', l: 0, v: 0.4, pan: 0 }, uke: { p: 'uke', l: 0, v: 0.2, pan: -0.25 }, vibes: { p: 'vibes', l: 0, v: 0.22, pan: 0.2 }, brass: { p: 'brass', l: 0, v: 0.12, pan: 0.1 }, kick: { b: 'kick', l: 0, v: 0.5, pan: 0 }, snare: { b: 'snare', l: 0, v: 0.3, pan: 0 }, crash: { b: 'crash', l: 0, v: 0.2, pan: 0 } };
  const END = {
    done: [[0, 'bass', 43, 2, 1], [2, 'bass', 45, 2, 1], [4, 'bass', 47, 2, 1], [6, 'bass', 48, 4, 1], [6, 'kick', 0, 1, 1], [6, 'uke', 64, 3, 1], [6, 'uke', 67, 3, 1], [6, 'uke', 69, 3, 1], [8, 'vibes', 76, 1, 0.8], [9, 'vibes', 79, 1, 0.8], [10, 'vibes', 81, 3, 1], [12, 'snare', 0, 1, 0.6], [14, 'bass', 43, 1, 0.9], [15, 'snare', 0, 1, 0.8],
      [16, 'bass', 36, 7, 1], [16, 'kick', 0, 1, 1], [16, 'crash', 0, 1, 0.8], [16, 'uke', 64, 7, 1], [16, 'uke', 67, 7, 1], [16, 'uke', 72, 7, 1], [16, 'vibes', 84, 7, 1]],
    lost: [[0, 'bass', 52, 2, 1], [0, 'brass', 64, 2, 0.8], [3, 'bass', 50, 2, 1], [3, 'brass', 62, 2, 0.8], [6, 'bass', 48, 2, 1], [6, 'brass', 60, 2, 0.8], [9, 'bass', 47, 3, 1], [9, 'brass', 59, 3, 0.8], [13, 'bass', 45, 7, 1], [13, 'brass', 57, 5, 0.7], [13, 'kick', 0, 1, 0.7], [18, 'vibes', 72, 1, 0.6], [20, 'vibes', 76, 4, 0.7]]
  };
  const ENDSTEP = 60 / 120 / 4, ENDLEN = 26;

  // ================================================================ from a tune to notes
  /* section(id, i): section i of a tune since its start, as { name, bars: [8 x { c: chord, ev: [{ k, part, n, d, v }] }] }.
     k sixteenth 0..15, n MIDI note (0 for drums), d length in sixteenths, v 0..1. */
  const HIT = { x: 1, o: 0.72, '-': 0.34 };
  function near(pc, c) { let n = Math.floor(c / 12) * 12 + pc; while (n < c - 6) n += 12; while (n > c + 5) n -= 12; return n; }
  function voicing(c, center) { const t = c.tones.length > 3 ? c.tones.slice(1, 4) : c.tones, v = t.map((pc) => near(pc, center)); return v.sort((a, b) => a - b); }
  function nudge(n, dir, c) { do n += dir; while (!inKey(n, c)); return n; }                       // the next note of the key
  function toChord(n, c) { for (let d = 0; d < 7; d++) { if (c.tones.indexOf((n + d) % 12) >= 0) return n + d; if (c.tones.indexOf((n - d + 120) % 12) >= 0) return n - d; } return n; }
  function solo(S, cs, r) {                                                                        // a rhythm said, answered, said again and turned; strong beats land on the chord
    const R = S.rhythm, a = Math.floor(r() * R.length), b = (a + 1 + Math.floor(r() * (R.length - 1))) % R.length, d = (b + 1) % R.length, plan = [a, b, a, -1, a, b, d, r() < 0.5 ? -1 : b];
    let n = near(cs[0].tones[1], (S.low + S.high) / 2), dir = r() < 0.5 ? 1 : -1;
    return cs.map((c, i) => (plan[i] < 0 ? [] : R[plan[i]].map((q, j) => {
      if (n > S.high - 4) dir = -1; else if (n < S.low + 3) dir = 1; else if (r() < 0.3) dir = -dir;
      const leap = r() < 0.25 ? 2 : 1; for (let s = 0; s < leap; s++) n = nudge(n, dir, c);
      if (!j || q[1] > 2 || q[0] % 8 === 0) { const m = toChord(n + dir, c); n = m; }
      while (n > S.high) n -= 12; while (n < S.low) n += 12;
      return [q[0], n, q[1]];
    })));
  }
  function vary(bars, cs, r, hi) {                                                                     // a tune coming back: a few notes turned, split or left out, never the first bar
    return bars.map((bar, i) => {
      const c = cs[i], out = [];
      bar.forEach((q, j) => {
        const p = r(); if (!i) { out.push(q); return; }
        if (p < 0.16 && q[2] >= 4) { const h = q[2] >> 1; out.push([q[0], q[1], h - 1], [q[0] + h - 1, nudge(q[1], r() < 0.5 ? 1 : -1, c), 1], [q[0] + h, q[1], q[2] - h]); }
        else if (p < 0.34 && j) { const m = toChord(q[1] + (r() < 0.5 ? 4 : -4), c); out.push([q[0], m > hi ? toChord(q[1] - 4, c) : m, q[2]]); }
        else if (p < 0.42 && j && q[2] < 3) return; else out.push(q);
      });
      if (!bar.length && r() < 0.7) { const v = voicing(c, 74), up = r() < 0.5; [8, 10, 12].forEach((k, j) => out.push([k, v[up ? j : 2 - j], 2])); }      // an answer in the empty bar
      return out;
    });
  }
  const strHash = (s) => { let h = 7; for (let i = 0; i < s.length; i++) h = Math.imul(h, 31) + s.charCodeAt(i) | 0; return h; };
  function section(id, i) {
    const S = SONGS[id], F = S.form.length, name = S.form[i % F], sec = S.sec[name], r = SW.rng(strHash(id) + i * 7919), cs = sec.c.split(' ').slice(1).map(chord), next = chord(S.sec[S.form[(i + 1) % F]].c.split(' ')[1]);
    let been = 0; for (let j = 0; j < i % F; j++) if (S.form[j] === name) been++; if (i >= F) been += 1 + Math.floor(i / F);
    const pick = (a) => a[Math.floor(r() * a.length)], drums = sec.d === undefined ? null : [S.drum[sec.d], pick(S.drum)], bassA = pick(S.bass), bassB = pick(S.bass), perc = pick(S.perc);
    const lead = sec.m === 'solo' ? pick(S.solo) : S.leads[been % S.leads.length], comps = (sec.g || []).map((g) => [g, pick(S.comp[g]), pick(S.comp[g])]);
    const mel = !sec.m ? null : sec.m === 'solo' ? solo(S, cs, r) : been ? vary(S.mel[sec.m], cs, r, S.high) : S.mel[sec.m];
    const bars = cs.map((c, b) => {
      const ev = [], add = (k, part, n, d, v) => { ev.push({ k: k, part: part, n: n, d: d, v: v * (0.92 + 0.16 * r()) }); }, nc = cs[b + 1] || next, root = 36 + c.root;
      const pat = (o, skip) => { for (const p in o) for (let k = 0; k < 16; k++) { const h = HIT[o[p][k]]; if (h && !(skip && skip(p, k))) add(k, p, 0, 1, h); } };
      // chords: struck together, or one note after another where the part says so (ar)
      comps.forEach((q) => {
        const pt = S.parts[q[0]], v = voicing(c, S.center + (pt.ar ? 7 : 0)), P = q[b % 4 === 3 ? 2 : 1], turn = Math.floor(r() * 3);
        P.forEach((h, j) => { if (pt.ar) add(h[0], q[0], v[(j + turn + (j > 2 ? 1 : 0)) % v.length] + (j === 3 ? 12 : 0), h[1], j ? 0.75 : 1); else v.forEach((n) => add(h[0], q[0], n, h[1], h[0] % 8 ? 0.85 : 1)); });
      });
      // the bass
      (b % 4 === 3 ? bassB : bassA).forEach((h) => {
        const w = h[1]; let n = root;
        if (w === 'o') n = root + 12; else if (w === '5') n = root + (c.tones[2] - c.root + 12) % 12; else if (w === '3') n = root + (c.tones[1] - c.root + 12) % 12; else if (w === '7') n = root + (c.tones[3] === undefined ? 12 : (c.tones[3] - c.root + 12) % 12);
        else if (w === 'a') { const g = 36 + nc.root; n = nc.root === c.root ? root + (c.tones[2] - c.root + 12) % 12 : nudge(g, g > root ? -1 : 1, nc); }
        add(h[0], 'bass', n, h[2], h[0] ? 0.85 : 1);
      });
      // the tune, and at heat 2 a second voice under it
      if (mel) mel[b].forEach((q) => { add(q[0], lead, q[1], q[2], q[0] % 4 ? 0.85 : 1); if (S.harm) { let h = q[1] - 3; while (c.tones.indexOf(h % 12) < 0) h--; add(q[0], S.harm, h, q[2], 0.8); } });
      // drums, with a small fill every fourth bar and a bigger one before the next section
      pat(perc);
      if (drums && b >= (sec.t || 0)) {
        const fill = b === 7 ? 8 + 2 * Math.floor(r() * 3) : b === 3 ? 13 : 16; pat(drums[b % 4 === 3 ? 1 : 0], (p, k) => k >= fill && p !== 'hat');
        for (let k = fill; k < 16; k++) if (r() < 0.72) add(k, r() < 0.5 ? 'snare' : 'tom', 0, 1, 0.4 + 0.5 * (k - fill + 1) / (16 - fill));
        if (b === (sec.t || 0) && i) add(0, 'crash', 0, 1, 0.8);
      }
      return { c: c, ev: ev };
    });
    return { name: name, lead: mel ? lead : null, bars: bars };
  }

  // ================================================================ the band
  /* Patches: o waves [form, times the pitch, level]; f filter [opening Hz, resting Hz, s
     between], q; a attack s, h time constant of the fall s, s level it falls to, r release s; w share sent to the room and the
     echo; vib cents. */
  const PATCH = {
    uke: { o: [['triangle', 1, 0.8], ['sawtooth', 2, 0.2]], f: [5000, 2000, 0.08], a: 0.003, h: 0.16, s: 0, r: 0.05, w: 0.25 },
    pad: { o: [['sawtooth', 1.003, 0.5], ['sawtooth', 0.997, 0.5]], f: [500, 900, 0.7], a: 0.35, h: 1, s: 1, r: 0.4, w: 0.4 },
    bass: { o: [['triangle', 1, 0.8], ['sawtooth', 1, 0.3]], f: [1100, 520, 0.09], a: 0.005, h: 0.5, s: 0.3, r: 0.05, w: 0 },
    slap: { o: [['sawtooth', 1, 0.5], ['triangle', 1, 0.6]], f: [2400, 480, 0.05], q: 2, a: 0.003, h: 0.35, s: 0.2, r: 0.04, w: 0 },
    sbass: { o: [['sawtooth', 1, 0.5], ['square', 0.5, 0.35]], f: [900, 420, 0.12], a: 0.006, h: 0.6, s: 0.4, r: 0.06, w: 0 },
    whistle: { o: [['sine', 1, 1], ['sine', 2, 0.12]], f: [6000, 6000, 1], a: 0.035, h: 1, s: 0.8, r: 0.07, w: 0.45, vib: 22, scoop: 1 },
    vibes: { o: [['sine', 1, 0.9], ['sine', 4, 0.18]], f: [7000, 3000, 0.1], a: 0.003, h: 0.32, s: 0, r: 0.25, w: 0.35 },
    marimba: { o: [['sine', 1, 1], ['sine', 4, 0.16]], f: [5000, 2500, 0.05], a: 0.002, h: 0.11, s: 0, r: 0.08, w: 0.2 },
    glass: { o: [['triangle', 1, 0.8], ['sine', 3, 0.14]], f: [5000, 1800, 0.15], a: 0.004, h: 0.25, s: 0, r: 0.2, w: 0.5 },
    twang: { o: [['sawtooth', 1, 0.5], ['square', 1, 0.26]], f: [5200, 2400, 0.14], q: 1.4, a: 0.003, h: 0.5, s: 0.15, r: 0.07, w: 0.5, vib: 14 },
    chug: { o: [['sawtooth', 1, 0.6]], f: [1900, 700, 0.04], a: 0.003, h: 0.09, s: 0, r: 0.03, w: 0.12 },
    clav: { o: [['square', 1, 0.5], ['sawtooth', 1, 0.3]], f: [3800, 1100, 0.05], q: 3, a: 0.002, h: 0.13, s: 0.05, r: 0.03, w: 0.15 },
    ep: { o: [['sine', 1, 0.8], ['triangle', 2, 0.14]], f: [3000, 1500, 0.2], a: 0.006, h: 0.6, s: 0.2, r: 0.18, w: 0.25 },
    brass: { o: [['sawtooth', 1.003, 0.5], ['sawtooth', 0.997, 0.5]], f: [700, 2300, 0.05], a: 0.018, h: 0.5, s: 0.6, r: 0.06, w: 0.3 },
    synth: { o: [['sawtooth', 1.004, 0.5], ['sawtooth', 0.996, 0.5]], f: [900, 2000, 0.12], a: 0.03, h: 1, s: 0.7, r: 0.22, w: 0.5, vib: 9 },
    organ: { o: [['square', 1, 0.4], ['sine', 2, 0.4]], f: [2200, 2200, 1], a: 0.008, h: 1, s: 1, r: 0.04, w: 0.2 }
  };
  /* Oscillators are what music costs, so a patch's waves in step with each other (1, 2, 4 times the pitch) are added up into
     one wave form beforehand and played by one oscillator. Only the pairs a hair out of tune stay two (one on Low). */
  const WAVE = { sine: (n) => (n === 1 ? 1 : 0), triangle: (n) => (n % 2 ? (n % 4 === 1 ? 8 : -8) / (Math.PI * Math.PI * n * n) : 0), sawtooth: (n) => (n % 2 ? 2 : -2) / (Math.PI * n), square: (n) => (n % 2 ? 4 / (Math.PI * n) : 0) };
  let wavesOf = null, waves = null;
  function wave(ctx, name) {
    if (wavesOf !== ctx) { wavesOf = ctx; waves = {}; } if (waves[name]) return waves[name]; const O = PATCH[name].o, base = Math.min.apply(null, O.map((w) => w[1])), N = 48;
    if (O.length > 1 && O[1][0] === O[0][0] && O[0][0] === 'sawtooth') return (waves[name] = { mul: O.map((w) => w[1]), type: 'sawtooth', v: O[0][2] });
    const re = new Float32Array(N + 1), im = new Float32Array(N + 1); O.forEach((w) => { const m = Math.round(w[1] / base); for (let n = 1; n * m <= N; n++) im[n * m] += w[2] * WAVE[w[0]](n); });
    return (waves[name] = { mul: [base], wave: ctx.createPeriodicWave(re, im, { disableNormalization: true }), v: 1 });
  }
  let drumsOf = null, drums = null;
  function makeDrums(ctx) {                                                                         // each drum once, as a short sound worked out by hand; under 10 ms in all
    if (drumsOf === ctx) return drums; const sr = ctx.sampleRate, rn = SW.rng(99), D = {};
    const mk = (name, len, f) => { const b = ctx.createBuffer(1, Math.ceil(len * sr), sr), d = b.getChannelData(0), N = d.length; let hp = 0, last = 0; for (let i = 0; i < N; i++) { const t = i / sr, w = rn() * 2 - 1; hp = 0.72 * (hp + w - last); last = w; d[i] = f(t, w, hp) * Math.min(1, (N - i) / (0.01 * sr)); } D[name] = b; };
    const S = Math.sin, X = Math.exp, P = 2 * Math.PI, on = (t) => Math.min(1, t / 0.0015);
    mk('kick', 0.3, (t, w) => on(t) * (S(P * (52 * t + 3.4 * (1 - X(-t * 32)))) * X(-t * 13) + 0.12 * w * X(-t * 260)));
    mk('snare', 0.22, (t, w, h) => on(t) * (0.7 * h * X(-t * 21) + 0.45 * S(P * (185 * t + 0.6 * (1 - X(-t * 60)))) * X(-t * 26)));
    mk('hat', 0.07, (t, w, h) => on(t) * h * X(-t * 75)); mk('open', 0.28, (t, w, h) => on(t) * h * X(-t * 15)); mk('crash', 1.1, (t, w, h) => on(t) * h * (0.7 * X(-t * 3.6) + 0.3 * X(-t * 20)));
    mk('shaker', 0.09, (t, w, h) => Math.min(1, t / 0.018) * h * X(-t * 48)); mk('tamb', 0.12, (t, w, h) => on(t) * (0.6 * h + 0.25 * S(P * 7100 * t) + 0.15 * S(P * 8900 * t)) * X(-t * 38));
    mk('rim', 0.07, (t, w) => on(t) * (0.8 * S(P * 1720 * t) + 0.3 * S(P * 830 * t) + 0.1 * w) * X(-t * 85)); mk('snap', 0.12, (t, w, h) => on(t) * (0.7 * h + 0.6 * S(P * 1350 * t)) * (X(-t * 60) + 0.5 * X(-Math.abs(t - 0.012) * 300)));
    mk('tom', 0.3, (t, w) => on(t) * (S(P * (104 * t + 1.5 * (1 - X(-t * 24)))) * X(-t * 12) + 0.08 * w * X(-t * 90))); mk('conga', 0.2, (t) => on(t) * S(P * (228 * t + 0.5 * (1 - X(-t * 50)))) * X(-t * 22));
    drumsOf = ctx; return (drums = D);
  }
  const gainNode = (ctx, v, to) => { const g = ctx.createGain(); g.gain.value = v; if (to) g.connect(to); return g; };
  const slow = (p) => { try { p.automationRate = 'k-rate'; } catch (e) {} };                          // worked out every 128 samples, not every one: half the cost of a note
  let live = 0;
  function Band(ctx, parts, dest, room) {
    const D = makeDrums(ctx), layers = [0, 1, 2, 3, 4, 5].map(() => gainNode(ctx, 0, dest)), out = {}, ended = () => { live--; };
    const wet = room ? layers.map((g) => { const s = gainNode(ctx, 1, room); g.wet = s; return s; }) : null;
    for (const k in parts) { const p = parts[k], pn = ctx.createStereoPanner ? ctx.createStereoPanner() : ctx.createGain(); if (pn.pan) pn.pan.value = p.pan; pn.connect(layers[p.l]); out[k] = pn; if (wet && p.p && PATCH[p.p].w) { const s = gainNode(ctx, PATCH[p.p].w, layers[p.l].wetIn || (layers[p.l].wetIn = gainNode(ctx, 1, null))); pn.connect(s); } }
    if (wet) layers.forEach((g, i) => { if (g.wetIn) g.wetIn.connect(wet[i]); });
    function note(name, t, n, len, v) {
      const pt = parts[name]; if (!pt) return; v *= pt.v;
      if (pt.b) {
        const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = D[pt.b]; if (pt.b === 'tom') s.playbackRate.value = 1 + ((t * 977) % 1) * 0.5; else if (pt.b === 'conga') s.playbackRate.value = (t * 977) % 1 < 0.5 ? 1 : 1.32;
        g.gain.value = v; s.connect(g); g.connect(out[name]); live++; s.onended = ended; s.start(t); return;
      }
      const P = PATCH[pt.p], f = hz(n), q = ctx.createBiquadFilter(), g = ctx.createGain(), e = t + Math.max(len, P.a + 0.02), end = e + P.r * 5, low = !!SW.low, W = wave(ctx, pt.p), cnt = low ? 1 : W.mul.length; let vb = null; v *= W.v;
      q.type = 'lowpass'; q.Q.value = P.q || 0.6; slow(q.frequency); q.frequency.setValueAtTime(P.f[0], t); q.frequency.setTargetAtTime(P.f[1], t + P.a, P.f[2]);
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + P.a); g.gain.setTargetAtTime(v * P.s, t + P.a, P.h); g.gain.setTargetAtTime(0, e, P.r);
      if (P.vib && len > 0.3 && !low) { vb = ctx.createOscillator(); vb.frequency.value = 5.4; const vg = ctx.createGain(); vg.gain.setValueAtTime(0, t); vg.gain.linearRampToValueAtTime(P.vib, t + Math.min(0.45, len)); vb.connect(vg); vb.start(t); vb.stop(end); vb.to = vg; live++; vb.onended = ended; }
      for (let i = 0; i < cnt; i++) {
        const o = ctx.createOscillator(), h = f * W.mul[i]; if (W.wave) o.setPeriodicWave(W.wave); else o.type = W.type; if (P.scoop) { o.frequency.setValueAtTime(h * 0.965, t); o.frequency.setTargetAtTime(h, t, 0.022); } else o.frequency.value = h;
        if (vb) { slow(o.detune); vb.to.connect(o.detune); } o.connect(q); live++; o.onended = ended; o.start(t); o.stop(end);
      }
      q.connect(g); g.connect(out[name]);
    }
    function level(l, v, t, tc) { layers[l].gain.setTargetAtTime(v, t, tc); }
    return { note: note, level: level, layers: layers, off() { layers.forEach((g) => { g.disconnect(); if (g.wet) g.wet.disconnect(); }); } };
  }
  function makeRoom(ctx, dest) {                                                                    // a small bright room with an echo in it: one for the whole game, none on Low
    const sr = ctx.sampleRate, b = ctx.createBuffer(2, Math.floor(sr * 0.9), sr), r = SW.rng(5), c = ctx.createConvolver(), inp = gainNode(ctx, 1), d = ctx.createDelay(1), fb = gainNode(ctx, 0.3, d), lp = ctx.createBiquadFilter(); let y = 0;
    for (let k = 0; k < 2; k++) { const x = b.getChannelData(k); for (let i = 0; i < x.length; i++) { y += 0.5 * ((r() * 2 - 1) - y); x[i] = y * Math.exp(-5.2 * i / sr) * Math.min(1, i / (0.004 * sr)); } }
    c.buffer = b; inp.connect(c); c.connect(gainNode(ctx, 0.5, dest)); lp.type = 'lowpass'; lp.frequency.value = 2400; d.delayTime.value = 0.31; inp.connect(d); d.connect(lp); lp.connect(fb); lp.connect(gainNode(ctx, 0.28, dest)); return inp;
  }

  // ================================================================ what should be playing
  const M = SW.music = { now: null, mix: null, booked: 0, bus: null, section: section, Band: Band, makeRoom: makeRoom, SONGS: SONGS, MIX: MIX, STATIONS: STATIONS, PATCH: PATCH, END: END, ENDP: ENDP, chord: chord, SCALE: SCALE, TUNING: T, next: tune, wants: wants, log: null };
  Object.defineProperty(M, 'live', { get: () => live });
  const num = (v, d) => (typeof v === 'number' && v === v ? SW.sat(v) : d);
  const station = () => { const s = SW.settings.radio; return s === 'off' || s === 'bilge' || s === 'ferry' ? s : 'brine'; };
  const volume = M.volume = () => { if (!(num(SW.settings.vol, 0.8) > 0)) return 0; const v = num(SW.settings.music, 0.7); return v * v * T.level; };
  const heat = () => (SW.heat ? SW.heat.level | 0 : 0);
  let ctx = null, duckG = null, room = null, cur = null, set = -1, duckSet = -1, seenT = 9, chaseT = 0, carT = 0, car = false, own = false, cueTo = -1, rest = -1, ending = null;
  let warm = [];
  const dying = [], pos = {} /* sixteenths into each tune; the first time, half its opening */, W = { song: null, mix: 'foot' };
  const screen = () => (SW.hud && SW.hud.screen ? SW.hud.screen() : null);
  function wants() { if (SW.state !== 'pause') return false; const s = screen(); return (s === 'garage' || s === 'settings') && volume() > 0 && station() !== 'off'; }
  // fills W: which tune (null = none) and how full a band
  function scene(dt, t) {
    const s = SW.state, st = station(), calm = st === 'off' ? null : st; W.mix = 'foot';
    if (s === 'title') { W.song = calm; return; }
    if (s === 'pause') { W.song = calm; W.mix = screen() === 'garage' ? 'foot' : 'car'; return; }      // only when wants()
    if (s !== 'play') { W.song = null; return; }
    const H = SW.heat, lvl = heat(), P = SW.player, inCar = !!(P && P.mode === 'car');
    if (inCar === car) carT = 0; else if ((carT += dt) > T.carT) { car = inCar; carT = 0; }
    if (lvl > 0) {
      if (H.state === 'pursuit') seenT = 0; else seenT += dt; chaseT += dt; rest = -1;
      W.song = 'chase'; W.mix = (seenT < T.easeT ? 'chase' : 'search') + (lvl > 1 ? 2 : 1); return;
    }
    if (cur && cur.id === 'chase' && chaseT < T.chaseMin) { chaseT += dt; W.song = 'chase'; W.mix = 'search1'; return; }
    if (cur && cur.id === 'chase') rest = t + T.breath; else chaseT = 0;
    seenT = 9;
    if (t < rest) { W.song = null; return; }
    W.song = SW.mission && SW.mission.active && !own ? 'job' : calm; W.mix = W.song === 'job' ? 'job' : car ? 'car' : 'foot';
  }
  function tune(step) {                                                                              // the radio key
    const i = STATIONS.findIndex((q) => q[0] === station()), q = STATIONS[(i + (step || 1)) % STATIONS.length];
    SW.settings.radio = q[0]; own = true; SW.store(); SW.emit('settings', 'radio', q[0]); if (SW.hud && SW.hud.toast) SW.hud.toast(q[1] ? SW.T('Radio: {s}', { s: SW.T(q[1]) }) : SW.T('Radio off'), 2.2);
  }

  // ================================================================ playing it
  function build(c) {
    ctx = c; for (const k in pos) delete pos[k]; warm = Object.keys(PATCH); cur = ending = null; dying.length = 0; room = null; live = 0; set = duckSet = -1; rest = cueTo = -1;
    M.bus = gainNode(ctx, 0, SW.audio.out);
    const lo = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter(); lo.type = 'highpass'; lo.frequency.value = T.eq[0]; lo.Q.value = 0.6; hi.type = 'highshelf'; hi.frequency.value = T.eq[1]; hi.gain.value = T.eq[2]; lo.connect(hi); hi.connect(M.bus);
    duckG = gainNode(ctx, 1, lo);
  }
  function drop(run, t, tc) { run.g.gain.cancelScheduledValues(t); run.g.gain.setTargetAtTime(0, t, tc); dying.push({ run: run, at: t + tc * 7 + 1.5 }); }
  function sweep(t) { for (let i = dying.length - 1; i >= 0; i--) if (t > dying[i].at) { dying[i].run.band.off(); dying[i].run.g.disconnect(); dying.splice(i, 1); } }
  function start(id, mix, t, tc) {
    const S = SONGS[id], n = pos[id] !== undefined ? pos[id] : id === 'chase' ? 0 : 64, run = { id: id, S: S, n: n, step: 60 / S.bpm / 4, mix: mix, sec: null, si: -1, g: gainNode(ctx, 0, duckG), band: null };
    if (!room && !SW.low) room = makeRoom(ctx, duckG);
    run.band = Band(ctx, S.parts, run.g, SW.low ? null : room); run.first = true;
    /* the room is shared, so its share of a tune is not under run.g: Band's own sends (off() lets go of them) fade with the layers */
    run.g.gain.setTargetAtTime(S.trim, t, tc); MIX[mix].forEach((v, l) => lay(run, l, v, t, 0.005));
    if (M.log) M.log.push([t, 'start', id, mix, n]); return run;
  }
  function lay(run, l, v, t, tc) { run.band.level(l, v, t, tc); const w = run.band.layers[l].wet; if (w) w.gain.setTargetAtTime(v * run.S.trim, t, tc); }
  function leave(run, t, tc) {
    drop(run, t, tc); run.band.layers.forEach((g) => { if (g.wet) g.wet.gain.setTargetAtTime(0, t, tc); });
    pos[run.id] = Math.ceil(run.n / 128) * 128;                                                      // next time it goes on from the next section, not from the top
    if (M.log) M.log.push([t, 'stop', run.id]);
  }
  const RISE = { foot: 0, car: 1, search1: 0, search2: 1, chase1: 2, chase2: 3, job: 0 };
  function book(run, t) {
    const k = run.n % 16, bar = Math.floor(run.n / 16), si = bar >> 3; if (si !== run.si) { run.si = si; run.sec = section(run.id, si); }
    const ev = run.sec.bars[bar % 8].ev, mix = MIX[run.mix], sw = k % 2 ? run.S.swing * run.step : 0;
    if (run.first) { run.first = false; if (run.id === 'chase') run.band.note('crash', t, 0, 1, 1); }
    for (let i = 0; i < ev.length; i++) { const e = ev[i]; if (e.k !== k || !(mix[run.S.parts[e.part].l] > 0)) continue; run.band.note(e.part, t + sw, e.n, e.d * run.step * 0.94, e.v); M.booked++; }
    run.n++;
  }
  function stopAll(tc) { const t = ctx.currentTime; if (cur) { leave(cur, t, tc); cur = null; } if (ending) { drop(ending, t, tc); ending = null; } M.now = null; }
  function finish(kind) {                                                                            // job done, or caught: the band stops, lets the stinger speak, and signs off
    if (!ctx || SW.audio.ctx !== ctx || !volume() || !cur || heat() > 0 && kind === 'done') return;
    const t = ctx.currentTime, at = t + T.endAt; stopAll(0.06);
    ending = { g: gainNode(ctx, 1, duckG), band: null }; ending.band = Band(ctx, ENDP, ending.g, null); ending.band.level(0, 1, t, 0.001); ending.until = rest = at + ENDLEN * ENDSTEP;
    END[kind].forEach((q) => { ending.band.note(q[1], at + q[0] * ENDSTEP, q[2], q[3] * ENDSTEP * 0.94, q[4]); M.booked++; }); if (M.log) M.log.push([at, 'end', kind]);
  }
  function cue(secs) { if (ctx) cueTo = Math.max(cueTo, ctx.currentTime + secs); }
  function frame(dt) {
    const A = SW.audio; if (!A || !A.ctx || !A.out) return;
    const v = volume(), off = typeof A.ctx.startRendering === 'function';
    if (!v) { if (ctx === A.ctx) { if (cur || ending) stopAll(0.03); if (set !== 0) { set = 0; M.bus.gain.setTargetAtTime(0, ctx.currentTime, 0.03); } if (dying.length) sweep(ctx.currentTime); } return; }
    if (document.hidden || (!off && A.ctx.state !== 'running')) return;
    if (ctx !== A.ctx) build(A.ctx);
    const t = ctx.currentTime, held = SW.state === 'boot' || (SW.state === 'pause' && !wants());
    if (dying.length) sweep(t); if (ending && t > ending.until) { drop(ending, t, 0.05); ending = null; }
    if (set !== v) { set = v; M.bus.gain.setTargetAtTime(v, t, 0.05); }
    if (warm.length) wave(ctx, warm.pop());                                                          // one wave form a frame, so that no tune starts with all of them
    const D = T.duck, dk = held ? 0 : Math.min(t < cueTo ? D.cue : 1, SW.hud && SW.hud.mapOpen && SW.hud.mapOpen() ? D.map : 1, SW.hud && SW.hud.talking && SW.hud.talking() ? D.talk : 1);
    if (dk !== duckSet) { duckG.gain.setTargetAtTime(dk, t, dk < duckSet ? 0.04 : 0.3); duckSet = dk; }
    if (held) return;                                                                                // the place in the tune is kept
    scene(dt, t);
    if (ending && W.song && t < ending.until) { if (W.song === 'chase' || SW.state === 'title') { drop(ending, t, 0.05); ending = null; } }
    if (!cur) { if (!W.song) { M.now = null; return; } cur = start(W.song, W.mix, t + 0.08, W.song === 'chase' ? 0.01 : 0.25); cur.next = t + 0.08; }
    if (cur.next < t) { const late = Math.ceil((t - cur.next) / cur.step); cur.n += late; cur.next += late * cur.step; }      // after a stall: go on where the tune would be by now
    while (cur.next < t + T.ahead) {
      const k = cur.n % 16, at = cur.next;
      if (W.song !== cur.id ? (W.song === 'chase' || cur.id === 'chase' || !W.song ? k % 4 === 0 : k === 0) : false) {
        leave(cur, at, W.song ? 0.22 : 0.3); if (!W.song) { cur = null; M.now = null; return; }
        cur = start(W.song, W.mix, at, W.song === 'chase' ? 0.01 : 0.25); cur.next = at;
      } else if (W.song === cur.id && W.mix !== cur.mix && (RISE[W.mix] > RISE[cur.mix] ? k % 4 === 0 : k === 0)) {
        const up = RISE[W.mix] > RISE[cur.mix]; cur.mix = W.mix; MIX[cur.mix].forEach((x, l) => lay(cur, l, x, at, up ? 0.03 : 0.35)); if (M.log) M.log.push([at, 'mix', cur.id, W.mix]);
      }
      book(cur, cur.next); cur.next += cur.step;
    }
    M.now = cur.id; M.mix = cur.mix;
  }
  M.frame = frame;
  SW.on('heat:change', (l, was) => { if (l > was) cue(0.5); }); SW.on('heat:lost', () => cue(1)); SW.on('mission:objective', (d, o) => { if (o) cue(0.45); });
  SW.on('mission:start', () => { own = false; rest = -1; if (ending) { drop(ending, ctx.currentTime, 0.05); ending = null; } });
  SW.on('mission:done', () => { cue(1.1); finish('done'); }); SW.on('mission:fail', () => cue(1.1));
  SW.on('state', (s) => { if (s === 'caught' || s === 'down') finish('lost'); });
  SW.on('settings', (k) => { if (k === 'radio' && SW.mission && SW.mission.active) own = true; });
  SW.system({ name: 'music', order: 91, frame: frame, reset() { chaseT = 0; seenT = 9; carT = 0; car = false; own = false; rest = -1; }, step() { if (SW.input.pressed('radio')) tune(); } });
})();
