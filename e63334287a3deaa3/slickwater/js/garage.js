/*
 * The player's own cars and what they wear (RP.Garage): paint, livery and horn from the shop's catalogue (../shop/catalog/slickwater.js, by
 * slot and number) and the ones earned by playing (from 61). The drawings and tunes are the first version's (locker.js), ours.
 * Looks only: nothing here changes how a car drives.
 *
 *   .LOOKS               { paint: [{ no, name, rarity, desc }], livery: [...], horn: [...] }; number 0 is the car as it came
 *   .own(v)              this car is yours from now on (six at most; false when full) · .cars() → [{ kind, hex, paint, livery, horn }] (a copy)
 *   .let(i)              you give one up · .bring(i, x, z, yaw) → v   puts one of yours down
 *   .wear(i, slot, no)   and it is saved; the car in the street changes with it. false: may() says no
 *   .may(slot, no)       may this player wear it? The wardrobe's side replaces it (shop, captains); until then only number 0. Asked again
 *                        whenever a car is dressed, so what isn't allowed is never seen or heard; .again() after the answer has changed
 *   .try(v, look)        shows { paint, livery, horn } on any car without saving; .try(null) ends it
 *   .hear(no)            plays a horn, for choosing · .look(v) what a car wears now
 * One car is dressed at a time: the one being tried, else the one you drive, else the nearest of yours. js/cars.js draws it (C.dress).
 */
(function () {
  'use strict';
  const T = THREE, C = RP.Cars, V = RP.Vehicles, P = RP.Parked, M = RP.M, G = RP.Garage = {}, SLOTS = ['paint', 'livery', 'horn'], FULL = 6, ZERO = { paint: 0, livery: 0, horn: 0 };
  const LOOKS = {
    paint: [
      { no: 1, name: 'Taffy Pink', rarity: 'common', desc: 'A clean, glossy candy pink. No car in town comes in it.' },
      { no: 2, name: 'Ruby Velvet', rarity: 'uncommon', desc: 'Deep ruby red that turns rosy where the light skims it.' },
      { no: 3, name: 'Lilac Flake', rarity: 'rare', desc: 'Metallic lilac with bright flakes that glitter up close.' },
      { no: 4, name: 'Aurora Chameleon', rarity: 'epic', desc: 'Shifts from green to blue to violet as the car turns.' },
      { no: 5, name: 'Golden Hour Gleam', rarity: 'legendary', desc: 'Flaked gold that sinks into sunset orange, with a gleam that sweeps along the car.' },
      { no: 61, name: 'Tide Fade', rarity: 'rare', desc: 'Sand on top, sea at the sills, and a line of foam that moves between them.' },
      { no: 62, name: 'Midnight Shift', rarity: 'epic', desc: 'Deep violet with twinkling stars.' }
    ],
    livery: [
      { no: 1, name: 'Twin Racing Stripes', rarity: 'common', desc: 'Two stripes from nose to tail and a thin one along each side: cream, or coral on a pale car.' },
      { no: 2, name: 'Harbor Waves', rarity: 'uncommon', desc: 'Two rows of breaking waves along the sides, with more rolling in at each end.' },
      { no: 3, name: 'Tiger Sprint', rarity: 'rare', desc: 'Tiger stripes over the whole car, with a pale belly. Covers the paint.' },
      { no: 4, name: 'Neon Grid Wrap', rarity: 'epic', desc: 'A glowing cyan grid with striped pink suns, and a pulse that runs along the car. Covers the paint.' },
      { no: 5, name: 'Golden Crown Wrap', rarity: 'legendary', desc: 'Crimson with real gold shine: crowns on the hood, roof and tail, and laurels down the doors. Covers the paint.' },
      { no: 61, name: 'Clean Sheet', rarity: 'rare', desc: 'Checks from the tail that break up toward the nose, and a coral edge at the back.' },
      { no: 62, name: 'Signal Flags', rarity: 'epic', desc: 'Harbor signal flags along both sides, over the roof and across the tail.' }
    ],
    horn: [
      { no: 1, name: 'Slide Whistle', rarity: 'common', desc: 'A swoop up, then a swoop down.' },
      { no: 2, name: 'Bicycle Bell', rarity: 'uncommon', desc: 'Ring-ring, ring-ring, on a bright little bell.' },
      { no: 3, name: 'Steel Drum', rarity: 'rare', desc: 'A sunny little run of notes on a steel drum.' },
      { no: 4, name: 'Fairground Organ', rarity: 'epic', desc: 'A five-note tune on steam organ pipes, with chords underneath.' },
      { no: 5, name: 'Grand Fanfare', rarity: 'legendary', desc: 'Royal trumpets in harmony, with drums and a big last chord.' },
      { no: 61, name: 'Ferry Whistle', rarity: 'epic', desc: 'A steam whistle: one short, one long.' }
    ]
  };

  G.LOOKS = LOOKS;
  const PAINT = {
    1: { a: '#f27fb2', metal: 0.15, rough: 0.3 },
    2: { a: '#a80f30', b: '#f0506a', shift: 0.55, wave: 0.12, metal: 0.45, rough: 0.42 },
    3: { a: '#a088e4', b: '#ffe6fb', shift: 0.4, wave: 0.1, flake: 0.9, metal: 0.7, rough: 0.3 },
    4: { a: '#10c08a', b: '#8a35f0', c: '#2b6cff', shift: 1, wave: 0.42, fade: 0.55, flake: 0.35, metal: 0.55, rough: 0.2 },
    5: { a: '#ff9a12', b: '#ffd070', c: '#ff3318', shift: 0.3, wave: 0.1, fade: 0.95, flake: 0.6, metal: 0.5, rough: 0.16, fx: [0, 1, 0] },
    61: { a: '#e8be68', c: '#12889c', b: '#ffeab8', shift: 0.25, metal: 0.25, rough: 0.3, fx: [0, 0, 1] },
    62: { a: '#3b2a96', b: '#9a4fe0', shift: 0.6, wave: 0.15, metal: 0.55, rough: 0.25, fx: [1, 0, 0] }
  };


  // ---- a livery is painted in metres on one square: the side (z along the car, y up) above, the top (z, x) below
  const SPAN = 8;   // (further than any car's end)
  const poly = (g, pts, col) => { g.fillStyle = col; g.beginPath(); pts.forEach((p, i) => (i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1]))); g.closePath(); g.fill(); };
  const rect = (g, x0, y0, x1, y1, col) => { g.fillStyle = col; g.fillRect(Math.min(x0, x1), Math.min(y0, y1), Math.abs(x1 - x0), Math.abs(y1 - y0)); };
  const all = (g, col) => rect(g, -SPAN, -SPAN, SPAN, SPAN, col);
  // the crown, its foot at (z, 0) and its points toward the nose
  function crown(g, z, s, col, gem) {
    poly(g, [[z, -s * 0.5], [z, s * 0.5], [z + s * 0.78, s * 0.62], [z + s * 0.38, s * 0.29], [z + s, 0], [z + s * 0.38, -s * 0.29], [z + s * 0.78, -s * 0.62]], col);
    [[0.86, 0.62], [1.08, 0], [0.86, -0.62]].forEach((q) => { g.fillStyle = col; g.beginPath(); g.arc(z + s * q[0], s * q[1], s * 0.1, 0, 7); g.fill(); }); rect(g, z - s * 0.2, -s * 0.5, z - s * 0.07, s * 0.5, col);
    [-0.3, 0, 0.3].forEach((y) => { g.fillStyle = gem; g.beginPath(); g.arc(z + s * 0.17, s * y, s * 0.075, 0, 7); g.fill(); });
  }
  const wavy = (g, z0, z1, y, amp, len, ph, down, col) => { g.fillStyle = col; g.beginPath(); g.moveTo(z0, down); for (let z = z0; z <= z1 + 0.001; z += 0.04) { const t = ((z / len + ph) % 1 + 1) % 1; g.lineTo(z, y + amp * (t < 0.62 ? Math.pow(t / 0.62, 1.8) : 1 - (t - 0.62) / 0.38)); } g.lineTo(z1, down); g.closePath(); g.fill(); };
  const FLAGS = [
    (g, x, y, s) => { rect(g, x, y, x + s, y + s, '#f6f1e4'); rect(g, x + s * 0.36, y, x + s * 0.64, y + s, '#2f6fd0'); rect(g, x, y + s * 0.36, x + s, y + s * 0.64, '#2f6fd0'); },
    (g, x, y, s) => { rect(g, x, y, x + s, y + s, '#ffc93c'); poly(g, [[x, y], [x + s, y + s], [x, y + s]], '#e2402f'); },
    (g, x, y, s) => { rect(g, x, y, x + s, y + s, '#1f93a0'); rect(g, x + s * 0.27, y + s * 0.27, x + s * 0.73, y + s * 0.73, '#f6f1e4'); },
    (g, x, y, s) => { rect(g, x, y, x + s, y + s, '#f6f1e4'); rect(g, x, y, x + s / 2, y + s / 2, '#e2402f'); rect(g, x + s / 2, y + s / 2, x + s, y + s, '#e2402f'); },
    (g, x, y, s) => { for (let i = 0; i < 4; i++) rect(g, x + s * i / 4, y, x + s * (i + 1) / 4, y + s, i % 2 ? '#ffc93c' : '#2a4fa8'); }
  ];
  const flag = (g, i, x, y, s) => { rect(g, x - 0.025, y - 0.025, x + s + 0.025, y + s + 0.025, '#14202a'); FLAGS[i % 5](g, x, y, s); };
  const checks = (g, d, y0, rows, s) => { for (let i = 0; i < 26; i++) for (let j = 0; j < rows; j++) { const z = -d.hl + i * s; if (z > 1.1 || (z > -0.25 && (i * 7 + j * 5) % 9 < (z + 0.25) * 6)) continue; rect(g, z, y0 + j * s, z + s + 0.002, y0 + (j + 1) * s + 0.002, (i + j) % 2 ? '#1a1d22' : '#f6f1e4'); } };
  /* side(g, d) and top(g, d): d = { L length, W width, H height, hl half the length, sill, belt (top of the flat side), pale (the car's own paint is) }.
     glow: how much the bright parts shine; metal: how metallic the bright parts are; drift: a pulse runs along the car */
  const LIVERY = {
    1: { side(g, d) { rect(g, -3, d.sill + 0.13, 3, d.sill + 0.2, '#14202a'); rect(g, -3, d.sill + 0.145, 3, d.sill + 0.185, d.pale ? '#e2502c' : '#f6f1e4'); },
      top(g, d) { for (let s = -1; s <= 1; s += 2) { rect(g, -3, s * 0.07, 3, s * 0.4, '#14202a'); rect(g, -3, s * 0.1, 3, s * 0.37, d.pale ? '#e2502c' : '#f6f1e4'); } } },
    2: { side(g, d) { const h = d.belt - d.sill; wavy(g, -3, 3, d.sill + h * 0.5, 0.2, 0.86, 0.2, 0, '#f6f1e4'); wavy(g, -3, 3, d.sill + h * 0.42, 0.2, 0.86, 0.2, 0, '#5fc6c4'); wavy(g, -3, 3, d.sill + h * 0.2, 0.18, 0.7, 0.55, 0, '#f6f1e4'); wavy(g, -3, 3, d.sill + h * 0.13, 0.18, 0.7, 0.55, 0, '#1f7f8c'); },
      top(g, d) { for (let e = -1; e <= 1; e += 2) [[1.12, '#f6f1e4', 0], [1.05, '#5fc6c4', 0], [0.7, '#f6f1e4', 0.5], [0.63, '#1f7f8c', 0.5]].forEach((q) => { g.fillStyle = q[1]; g.beginPath(); g.moveTo(e * 3, -2); for (let x = -1.4; x <= 1.4; x += 0.03) g.lineTo(e * (d.hl - q[0] - 0.17 * Math.abs(Math.sin((x / 0.5 + q[2]) * Math.PI))), x); g.lineTo(e * 3, 2); g.closePath(); g.fill(); }); } },
    3: { side(g, d) { all(g, '#f28a24'); const h = d.belt - d.sill; g.fillStyle = '#ffe6b8'; g.beginPath(); g.moveTo(-3, 0); for (let z = -3; z <= 3; z += 0.1) g.lineTo(z, d.sill + h * (0.2 + 0.07 * Math.sin(z * 4))); g.lineTo(3, 0); g.fill();
        for (let i = 0; i < 16; i++) { const z = -2.8 + i * 0.37, up = i % 2, l = h * (0.62 + 0.2 * Math.sin(i * 2.3)), y0 = up ? d.belt + 0.06 : d.sill - 0.02, k = up ? -1 : 1; g.fillStyle = '#1e1712'; g.beginPath(); g.moveTo(z - 0.075, y0); g.quadraticCurveTo(z + 0.02, y0 + k * l * 0.5, z + 0.2, y0 + k * l); g.quadraticCurveTo(z + 0.13, y0 + k * l * 0.42, z + 0.085, y0); g.closePath(); g.fill(); }
        if (d.H > 2) for (let i = 0; i < 16; i++) { const z = -2.8 + i * 0.37; g.fillStyle = '#1e1712'; g.beginPath(); g.moveTo(z, d.H); g.quadraticCurveTo(z + 0.04, d.H - 0.5, z + 0.24, d.H - 0.8 - 0.2 * (i % 2)); g.quadraticCurveTo(z + 0.2, d.H - 0.4, z + 0.16, d.H); g.fill(); } },
      top(g) { all(g, '#f28a24'); for (let s = -1; s <= 1; s += 2) for (let i = 0; i < 18; i++) { const z = -3 + i * 0.35, l = 0.62 + 0.22 * Math.sin(i * 1.9); g.fillStyle = '#1e1712'; g.beginPath(); g.moveTo(z - 0.08, s * 1.05); g.quadraticCurveTo(z, s * (1.05 - l * 0.6), z + 0.17, s * (1.05 - l * 1.25)); g.quadraticCurveTo(z + 0.12, s * (1.05 - l * 0.5), z + 0.08, s * 1.05); g.closePath(); g.fill(); } } },
    4: { glow: 1, drift: 1,
      side(g, d) { all(g, '#231a5c'); const h = d.belt - d.sill; for (let z = -4; z < 4; z += 0.3) { g.strokeStyle = '#45f0ff'; g.lineWidth = 0.022; g.beginPath(); g.moveTo(z, d.sill - 0.1); g.lineTo(z + 0.35, d.sill + h * 0.62); g.stroke(); } for (let i = 0; i < 4; i++) { const y = d.sill + h * 0.62 * (1 - Math.pow(1 - i / 3, 1.6)); rect(g, -3, y - 0.011, 3, y + 0.011, '#45f0ff'); } rect(g, -3, d.sill + h * 0.66, 3, d.sill + h * 0.76, '#ff4fb8'); if (d.H > 2) { rect(g, -3, 1.3, 3, 1.34, '#45f0ff'); rect(g, -3, 1.45, 3, 1.53, '#ff4fb8'); } },
      top(g, d) { all(g, '#231a5c'); for (let x = -1.2; x <= 1.21; x += 0.24) rect(g, -3, x - 0.012, 3, x + 0.012, '#45f0ff'); for (let z = -3; z <= 3; z += 0.24) rect(g, z - 0.012, -2, z + 0.012, 2, '#45f0ff');
        // a striped sun on the bonnet, one on the roof and one going down over the tail
        [[d.hl - 0.78, 0.5], [-d.hl + 0.12, 0.62], [-0.35, 0.36]].forEach((q) => { g.save(); g.beginPath(); g.arc(q[0], 0, q[1] + 0.07, 0, 7); g.fillStyle = '#231a5c'; g.fill(); g.beginPath(); g.arc(q[0], 0, q[1], 0, 7); g.clip(); rect(g, q[0] - 1, -1, q[0] + 1, 1, '#ff4fb8'); rect(g, q[0] + q[1] * 0.35, -1, q[0] + 1, 1, '#ffb347'); for (let i = 0; i < 5; i++) rect(g, q[0] - q[1] + i * q[1] * 0.27, -1, q[0] - q[1] + i * q[1] * 0.27 + q[1] * (0.17 - i * 0.025), 1, '#231a5c'); g.restore(); }); } },
    5: { metal: 1, glow: 0.28, drift: 1,
      side(g, d) { all(g, '#7a1230'); const h = d.belt - d.sill, G = '#ffc93c', y = d.sill + h * 0.55; rect(g, -3, 0, 3, d.sill + h * 0.2, G); rect(g, -3, d.sill + h * 0.25, 3, d.sill + h * 0.29, G); rect(g, -3, d.belt - 0.075, 3, d.belt - 0.035, G);
        // a laurel branch along the doors
        g.strokeStyle = G; g.lineWidth = 0.022; g.beginPath(); g.moveTo(-1.5, y); g.lineTo(1.5, y); g.stroke(); for (let i = 0; i < 14; i++) for (let s = -1; s <= 1; s += 2) { g.save(); g.translate(-1.45 + i * 0.2, y); g.rotate(s * 0.62); g.fillStyle = G; g.beginPath(); g.ellipse(0.085, 0, 0.088, 0.032, 0, 0, 7); g.fill(); g.restore(); }
        if (d.H > 2) { g.save(); g.translate(-0.6, 1.4); g.rotate(Math.PI / 2); crown(g, 0, 0.55, G, '#ff3f6a'); g.restore(); for (let z = -2.6; z < 2.6; z += 0.4) poly(g, [[z, 2.12], [z + 0.1, 2.2], [z + 0.2, 2.12], [z + 0.1, 2.04]], G); } },
      top(g, d) { all(g, '#7a1230'); const G = '#ffc93c'; for (let z = -3; z < 3; z += 0.36) for (let x = -1.26; x < 1.3; x += 0.36) poly(g, [[z, x], [z + 0.05, x + 0.05], [z + 0.1, x], [z + 0.05, x - 0.05]], '#a02848'); for (let s = -1; s <= 1; s += 2) { rect(g, -3, s * 0.72, 3, s * 0.78, G); rect(g, -3, s * 0.64, 3, s * 0.665, G); }
        [[d.hl - 1.02, 0.62], [-0.75, 0.52], [-d.hl + 0.14, 0.42]].forEach((q) => { g.fillStyle = '#7a1230'; g.fillRect(q[0] - q[1] * 0.25, -q[1] * 0.75, q[1] * 1.5, q[1] * 1.5); crown(g, q[0], q[1], G, '#ff3f6a'); }); } },
    61: { side(g, d) { checks(g, d, d.sill - 0.03, 12, (d.belt - d.sill + 0.06) / 4); }, top(g, d) { checks(g, d, -1.05, 10, 0.21); rect(g, -3, -2, -d.hl + 0.1, 2, '#ff7a59'); } },
    62: { side(g, d) { const h = d.belt - d.sill, s = h * 0.62, y = d.sill + h * 0.2, n = Math.floor((d.L - 0.5) / (s + 0.09)); for (let i = 0; i < n; i++) flag(g, i, -n * (s + 0.09) / 2 + i * (s + 0.09), y, s); if (d.H > 2) for (let i = 0; i < 5; i++) flag(g, i + 2, -2.1 + i * 0.66, 1.42, 0.55); },
      top(g, d) { const s = 0.34; [-d.hl + 0.1, -0.52, d.hl - 0.62].forEach((z, k) => { for (let i = -2; i <= 2; i++) flag(g, i + 2 + k * 2, z, i * 0.4 - s / 2, s); }); } }
  };

  function dims(K) { const H = K.H, tall = H > 2; return { L: K.L, W: K.W, H: H, hl: K.L / 2, belt: tall ? 1.15 : H * 0.63, sill: tall ? 0.36 : 0.2 }; }
  const maps = {};
  function map(no, kind, pale) {
    const key = no + kind + (pale ? 'p' : ''); if (maps[key]) return maps[key]; for (const k in maps) { maps[k].t.dispose(); delete maps[k]; }   // (one at a time is all there is to see)
    const K = C.kinds[kind], d = Object.assign(dims(K), { pale: pale }), up = Math.max(1.6, K.H + 0.1), half = K.W / 2 + 0.1, gap = 0.1, span = Math.max(K.L + 0.3, up + gap + half * 2), px = RP.R.qname === 'low' ? 512 : 1024, k = px / span, cv = document.createElement('canvas'), L = LIVERY[no], g = cv.getContext('2d'); cv.width = cv.height = px;
    g.save(); g.beginPath(); g.rect(0, 0, px, (up + gap / 2) * k); g.clip(); g.setTransform(k, 0, 0, -k, px / 2, up * k); L.side(g, d); g.restore();
    g.save(); g.beginPath(); g.rect(0, (up + gap / 2) * k, px, px); g.clip(); g.setTransform(k, 0, 0, k, px / 2, (up + gap + half) * k); L.top(g, d); g.restore();
    const t = new T.CanvasTexture(cv); t.premultiplyAlpha = true; t.anisotropy = 4; return maps[key] = { t: t, span: span, up: up, mid: up + gap + half, d: d };
  }

  // ------------------------------------------------------------------ horns: short tunes on oscillators, HORN[no](context, node, time, level)
  let last = null;                                   // the horn still sounding: pressing again cuts it off
  function voice(c, d, t, lp) {
    if (last && last.c === c) { try { last.g.gain.cancelScheduledValues(t); last.g.gain.setTargetAtTime(0, t, 0.012); } catch (e) {} }
    const g = c.createGain(), f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = lp; f.connect(g); g.connect(d); last = { c: c, g: g }; return f;
  }
  function note(c, d, t, type, f0, dur, amp, o) {
    o = o || {}; const s = c.createOscillator(), e = c.createGain(), at = o.at || 0.01, rel = o.rel || 0.04, end = t + dur + rel * 6; s.type = type; s.frequency.setValueAtTime(f0, t); if (o.to) s.frequency.exponentialRampToValueAtTime(o.to, t + (o.glide || dur)); if (o.det) s.detune.value = o.det;
    if (o.vib) { const l = c.createOscillator(), k = c.createGain(); l.frequency.value = 6; k.gain.value = o.vib; l.connect(k); k.connect(s.detune); l.start(t); l.stop(end); }
    e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(amp, t + at); if (o.decay) e.gain.setTargetAtTime(0, t + at, o.decay); else { e.gain.setValueAtTime(amp, t + dur); e.gain.setTargetAtTime(0, t + dur, rel); }
    s.connect(e); e.connect(d); s.start(t); s.stop(end); return end;
  }
  function hiss(c, d, t, f0, dur, amp, q) {
    const n = Math.floor(c.sampleRate * dur), b = c.createBuffer(1, n, c.sampleRate), v = b.getChannelData(0); for (let i = 0; i < n; i++) v[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(), f = c.createBiquadFilter(), e = c.createGain(); s.buffer = b; f.type = 'bandpass'; f.frequency.value = f0; f.Q.value = q || 1; e.gain.setValueAtTime(0, t); e.gain.linearRampToValueAtTime(amp, t + 0.02); e.gain.setValueAtTime(amp, t + dur * 0.6); e.gain.linearRampToValueAtTime(0, t + dur); s.connect(f); f.connect(e); e.connect(d); s.start(t); return t + dur;
  }
  const HORN = {
    0(c, d, t, a) { const f = voice(c, d, t, 2200); note(c, f, t, 'square', 440, 0.32, 0.11 * a); return note(c, f, t, 'sawtooth', 554, 0.32, 0.11 * a, { det: 6 }); },
    1(c, d, t, a) { const f = voice(c, d, t, 6000); let e = 0; [[0, 560, 1500, 0.3], [0.36, 1500, 480, 0.34]].forEach((n) => { e = note(c, f, t + n[0], 'sine', n[1], n[3], 0.2 * a, { to: n[2], glide: n[3] * 0.9, at: 0.03, rel: 0.04 }); note(c, f, t + n[0], 'triangle', n[1] * 2, n[3], 0.035 * a, { to: n[2] * 2, glide: n[3] * 0.9, at: 0.03, rel: 0.04 }); hiss(c, f, t + n[0], 2600, n[3], 0.03 * a, 0.8); }); return e; },
    2(c, d, t, a) { const f = voice(c, d, t, 9000); let e = 0; [0, 0.13, 0.42, 0.55].forEach((q, i) => { [[1, 0.17], [2.41, 0.1], [3.9, 0.06]].forEach((h) => { e = Math.max(e, note(c, f, t + q, 'sine', 2093 * h[0], 0.02, h[1] * a * (i % 2 ? 0.8 : 1), { at: 0.002, decay: 0.1, rel: 0.12 })); }); }); return e; },
    3(c, d, t, a) { a *= 0.8; const f = voice(c, d, t, 7000); let e = 0; [[0, 784, 1], [0.14, 659, 0.8], [0.28, 784, 0.9], [0.42, 1047, 1], [0.64, 880, 0.85], [0.78, 1047, 1]].forEach((n) => { [[1, 0.2, 0.3], [2.01, 0.12, 0.2], [3.02, 0.05, 0.1], [4.1, 0.03, 0.05]].forEach((h) => { e = Math.max(e, note(c, f, t + n[0], 'sine', n[1] * h[0], 0.04, h[1] * n[2] * a, { at: 0.003, decay: h[2], rel: 0.1 })); }); }); [[0, 262], [0.42, 349], [0.78, 262]].forEach((q) => note(c, f, t + q[0], 'triangle', q[1], 0.05, 0.1 * a, { at: 0.004, decay: 0.2, rel: 0.1 })); return e; },
    4(c, d, t, a) { const f = voice(c, d, t, 3800); let e = 0; [[0, 523, 0.11], [0.13, 659, 0.11], [0.26, 784, 0.11], [0.39, 659, 0.11], [0.52, 1047, 0.42]].forEach((n, i) => { [[1, 0.1], [2, 0.06], [3, 0.03], [0.5, 0.06]].forEach((h) => { e = Math.max(e, note(c, f, t + n[0], h[0] === 1 ? 'square' : 'sine', n[1] * h[0], n[2], h[1] * a, { at: 0.012, rel: 0.02, vib: i === 4 ? 22 : 0 })); }); }); [[0, 131], [0.26, 147], [0.52, 131]].forEach((q, i) => { [1, 1.26, 1.5].forEach((v) => note(c, f, t + q[0], 'triangle', q[1] * v, i === 2 ? 0.42 : 0.16, 0.06 * a, { rel: 0.03 })); }); return e; },
    5(c, d, t, a) { const f = voice(c, d, t, 3000); let e = 0; const br = (q, v, l, k) => { note(c, f, t + q, 'sawtooth', v, l, 0.07 * a * k, { at: 0.02, rel: 0.035, vib: l > 0.3 ? 12 : 0 }); e = Math.max(e, note(c, f, t + q, 'square', v, l, 0.035 * a * k, { at: 0.02, rel: 0.035, det: -8 })); };
      [[0, 392, 0.09], [0.12, 392, 0.05], [0.2, 392, 0.05], [0.28, 523, 0.16], [0.47, 659, 0.16]].forEach((n) => { br(n[0], n[1], n[2], 1); br(n[0], n[1] * 0.75, n[2], 0.7); }); [[784, 1], [659, 0.8], [523, 0.8], [262, 0.8]].forEach((n) => br(0.66, n[0], 0.5, n[1])); [0, 0.66].forEach((q) => note(c, f, t + q, 'sine', 98, 0.05, 0.22 * a, { to: 65, decay: 0.09, rel: 0.1 })); return e; },
    61(c, d, t, a) { const f = voice(c, d, t, 3400); let e = 0; [[0, 0.16], [0.26, 0.62]].forEach((n) => { [[587, 0.13], [740, 0.11], [880, 0.09]].forEach((h) => { e = Math.max(e, note(c, f, t + n[0], 'triangle', h[0] * 0.94, n[1], h[1] * a, { to: h[0], glide: 0.07, at: 0.03, rel: 0.05, vib: 10 })); }); hiss(c, f, t + n[0], 1900, n[1] + 0.08, 0.13 * a, 0.8); }); return e; }
  };

  function tune(no, pos) {
    const A = RP.Audio; if (!HORN[no] || !A || !A.ok || !A.ctx || !A.out) return false; const c = A.ctx; HORN[no](c, A.out(pos || null, pos ? 1.6 : 1, pos ? 0.4 : 0, pos ? { bus: 'cars', ref: 7 } : { bus: 'ui' }), c.currentTime + 0.01, 1); return true;
  }
  G.hear = function (no) { return tune(no, null); };

  // ------------------------------------------------------------------ yours
  function owned() { return P.mine(); }
  function clean(o) { const l = {}; SLOTS.forEach(function (s) { const n = o && o[s] | 0; l[s] = n && LOOKS[s].some(function (i) { return i.no === n; }) && G.may(s, n) ? n : 0; }); return l; }
  G.may = function (slot, no) { return !no; };
  G.cars = function () { return owned().map(function (o) { return Object.assign({ kind: o.kind, hex: o.hex }, ZERO, { paint: o.paint | 0, livery: o.livery | 0, horn: o.horn | 0 }); }); };
  G.own = function (v) { if (!v || v.dead || v.mission || v.mine || v.ty.water || v.ty.air || owned().length >= FULL) return false; P.keep(v); return true; };
  G.let = function (i) { const L = owned(); if (!L[i]) return false; L.splice(i, 1); V.list.forEach(function (v) { if (v.mine === i + 1) { v.mine = 0; v.keep = false; } else if (v.mine > i + 1) v.mine--; }); RP.writeSave(); return true; };
  G.bring = function (i, x, z, yaw) { return P.bring(i, x, z, yaw); };
  G.wear = function (i, slot, no) { const o = owned()[i]; no = no | 0; if (!o || SLOTS.indexOf(slot) < 0 || no && (!LOOKS[slot].some(function (q) { return q.no === no; }) || !G.may(slot, no))) return false; if (no) o[slot] = no; else delete o[slot]; RP.writeSave(); G.again(); return true; };
  let trial = null, on = null, sig = '', wait = 0;
  G.try = function (v, look) { trial = v ? { v: v, look: Object.assign({}, ZERO, look) } : null; G.again(); };
  G.look = function (v) { return trial && trial.v === v ? trial.look : v && v.mine ? clean(owned()[v.mine - 1]) : ZERO; };
  G.again = function () { wait = 0; sig = ''; };
  function one() {   // whose turn it is
    if (trial) { if (V.list.indexOf(trial.v) >= 0) return trial.v; trial = null; } const p = RP.G.player; if (p && p.vehicle && p.vehicle.mine) return p.vehicle; let best = null, bd = 1e9; const f = RP.G.focus; if (f) V.list.forEach(function (v) { if (!v.mine) return; const l = G.look(v); if (!l.paint && !l.livery) return; const d = Math.hypot(v.pos.x - f.x, v.pos.z - f.z); if (d < bd) { bd = d; best = v; } }); return best;
  }
  const lin = function (h) { const c = RP.col(h); return [c.r, c.g, c.b]; };
  function dress() {
    const v = one(), l = v ? G.look(v) : ZERO, has = v && v.h && !v.dead && (l.paint || l.livery), s = has ? v.uid + '|' + v.h.i + '|' + v.hex + '|' + l.paint + '|' + l.livery : ''; if (s === sig && on === (has ? v : null)) return; sig = s; on = has ? v : null; if (has) G.dress(v.h, l); else C.dress(null);
  }
  G.dress = function (h, l) {   // (a car of js/cars.js as it is drawn: tests/cars.html)
    const p = PAINT[l.paint], q = LIVERY[l.livery], base = lin(p ? p.a : h.hex || '#888888'), m = q ? map(l.livery, h.kind, base[1] > 0.42) : null, fx = p && p.fx || [0, 0, 0], d = dims(h.K);
    C.dress(h, { a: base, b: lin(p && p.b || '#ffffff'), c: lin(p && p.c || '#ffffff'), k: p ? [p.shift || 0, p.wave || 0, p.fade || 0, p.flake || 0] : [0, 0, 0, 0], fx: [fx[0], fx[1], fx[2], q && q.drift ? 1 : 0], dim: [d.L, d.H, d.sill, d.belt], surf: p ? [Math.min(0.55, p.metal || 0), p.rough || 0.3] : [-1, 0], map: m && m.t, uv: m ? [m.span, m.up, m.mid] : [1, 1, 1], lay: q ? [1, q.glow || 0, q.metal || 0] : [0, 0, 0] });
  };
  RP.sys.add('garage', { order: 34, init: function () {
    const A = RP.Audio, old = A && A.horn; if (old) A.horn = function (pos, len, twice) { for (let i = 0; i < V.list.length; i++) { const v = V.list[i]; if (v.pos === pos && (v.mine || trial && trial.v === v)) { const n = G.look(v).horn; if (n && tune(n, pos)) return; } } return old.call(A, pos, len, twice); };   // (js/phone.js blows it)
  }, clear: function () { trial = null; on = null; sig = ''; C.dress(null); }, frame: function (dt) { if ((wait -= dt) <= 0 || trial) { wait = 0.25; dress(); } } });
})();
