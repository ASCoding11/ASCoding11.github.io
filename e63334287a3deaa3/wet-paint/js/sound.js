/*
 * Wet Paint: the sounds (WP.sound), all made here with Web Audio: no files. Plucked strings and soft wood, like a
 * tiptoe tune: small sounds for small sins, a low brass stab when somebody sees you.
 *
 *   WP.sound.play('swap')      brush (one stroke), pencil, pick (at a lock), swap, got (a thief by the collar), oops (the wrong person, and everybody runs),
 *                              look (a guard wonders), seen, found (a fake is noticed), lost, caught, away, bark (the dog of js/twists.js), tap
 *   WP.sound.chase(true)       the running tune, until chase(false)
 *   WP.sound.music(true)       the quiet tune under everything else, until music(false). It makes way for the chase
 *   WP.sound.step(floor, vol, pan)   one footfall on a floor of js/map.js ('marble', 'carpet'...): how loud (0 to 1), and from the left (-1) or right (1)
 *   WP.sound.pause(true)       hold the tune while the map has the game stopped, until pause(false)
 *   WP.sound.mute([on])        off or on; remembered in localStorage 'wetpaint:mute'. Returns the setting.
 * Nothing sounds before the player's first press (browsers do not allow it) or while the tab is hidden.
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, KEY = 'wetpaint:mute', AC = window.AudioContext || window.webkitAudioContext, ctx = null, out = null, noise = null, off = false, chasing = false, paused = false, beat = 0, nextBeat = 0, bed = false, bar = 0, nextNote = 0;
  try { off = localStorage.getItem(KEY) === '1'; } catch (e) {}

  function go(p) { if (p && p.catch) p.catch(function () {}); }
  function wake() {
    if (!AC) return false;
    if (!ctx) {
      try { ctx = new AC(); } catch (e) { AC = null; return false; }
      var squash = ctx.createDynamicsCompressor(); out = ctx.createGain(); out.gain.value = off ? 0 : 0.55; out.connect(squash); squash.connect(ctx.destination);
      noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate); var d = noise.getChannelData(0), i; for (i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    if (ctx.state !== 'running' && ctx.state !== 'closed' && !document.hidden) go(ctx.resume()); return true;      // (an iPhone says 'interrupted' after a call)
  }
  ['pointerdown', 'keydown'].forEach(function (n) { window.addEventListener(n, wake, true); });
  document.addEventListener('visibilitychange', function () { if (ctx) { go(document.hidden ? ctx.suspend() : ctx.resume()); } });

  // one note: a frequency, when, how long, how loud, the shape of the wave, and where it slides to
  function note(f, at, len, vol, type, to) {
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = type || 'triangle'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + len); o.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.03);
  }
  // footfalls: a heel and a brush of sole. [how deep the heel, how loud, how bright the sole, how loud, how long]
  var HARD = [210, 0.5, 2400, 0.95, 0.05], WOOD = [150, 0.7, 950, 0.95, 0.06], SOFT = [110, 0.4, 480, 0.8, 0.09], ROUGH = [140, 0.4, 1600, 0.9, 0.07];
  var FLOOR = { herringbone: WOOD, walnut: WOOD, carpet: SOFT, moss: SOFT, tarmac: ROUGH, concrete: ROUGH, paving: ROUGH };
  function footfall(floor, vol, pan) {
    var k = FLOOR[floor] || HARD, v = 0.9 + Math.random() * 0.2, was = out, p = null; if (pan && ctx.createStereoPanner) { p = ctx.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)); p.connect(out); out = p; }
    note(k[0] * v, 0, 0.07, Math.max(0.0002, k[1] * vol), 'sine', k[0] * v * 0.55); hush(0.004, k[4], k[3] * vol, k[2] * v, k[2] * v * 0.7); out = was; if (p) setTimeout(function () { p.disconnect(); }, 400);
  }
  function pluck(f, at, vol) { note(f, at, 0.34, vol, 'triangle'); note(f * 2, at, 0.12, vol * 0.35, 'sine'); }
  function brass(f, at, len, vol, to) {
    var o = ctx.createOscillator(), l = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at; o.type = 'sawtooth'; o.frequency.setValueAtTime(f, t); if (to) o.frequency.linearRampToValueAtTime(to, t + len);
    l.type = 'lowpass'; l.frequency.setValueAtTime(f * 2, t); l.frequency.linearRampToValueAtTime(f * 5, t + 0.06); l.frequency.linearRampToValueAtTime(f * 2, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + 0.03); g.gain.setValueAtTime(vol, t + len * 0.6); g.gain.linearRampToValueAtTime(0.0001, t + len); o.connect(l); l.connect(g); g.connect(out); o.start(t); o.stop(t + len + 0.03);
  }
  function hush(at, len, vol, freq, to) {              // a brush of filtered noise
    var s = ctx.createBufferSource(), l = ctx.createBiquadFilter(), g = ctx.createGain(), t = ctx.currentTime + at; s.buffer = noise; l.type = 'bandpass'; l.Q.value = 0.8; l.frequency.setValueAtTime(freq, t); l.frequency.exponentialRampToValueAtTime(to || freq, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + len * 0.35); g.gain.linearRampToValueAtTime(0.0001, t + len); s.connect(l); l.connect(g); g.connect(out); s.start(t, Math.random() * 0.5, len + 0.03);
  }
  var SOUNDS = {
    tap: function () { pluck(523, 0, 0.16); },
    brush: function () { hush(0, 0.2, 0.16, 1500, 2600); },
    pencil: function () { hush(0, 0.1, 0.1, 4200, 5600); hush(0.11, 0.08, 0.07, 5200, 3900); },
    pick: function () { note(1760, 0, 0.05, 0.1, 'square', 1400); note(2093, 0.13, 0.04, 0.07, 'square', 1760); },
    got: function () { [262, 330, 392, 523].forEach(function (f, i) { brass(f, i * 0.1, i > 2 ? 0.5 : 0.12, 0.13); }); },
    oops: function () { brass(196, 0, 0.2, 0.18); brass(185, 0.22, 0.5, 0.18, 139); for (var i = 0; i < 9; i++) { note(620 + Math.random() * 500, 0.3 + Math.random() * 0.5, 0.18, 0.05, 'triangle', 900 + Math.random() * 500); hush(0.4 + i * 0.12, 0.06, 0.08, 320, 200); } },
    swap: function () { hush(0, 0.26, 0.2, 2600, 900); [392, 523, 659].forEach(function (f, i) { pluck(f, 0.05 + i * 0.075, 0.26); }); },
    near: function () { [0, 0.2, 0.55, 0.75].forEach(function (t) { note(165, t, 0.1, 0.3, 'sine', 90); hush(t + 0.01, 0.05, 0.22, 1500, 900); }); },
    look: function () { pluck(330, 0, 0.24); pluck(440, 0.11, 0.24); },
    seen: function () { brass(147, 0, 0.42, 0.2); brass(156, 0, 0.42, 0.16); note(988, 0, 0.16, 0.1, 'square', 1175); },
    found: function () { for (var i = 0; i < 6; i++) { note(i % 2 ? 988 : 1319, i * 0.13, 0.16, 0.13, 'triangle'); } },
    bark: function () { [0, 0.24, 0.62, 0.86].forEach(function (t) { brass(330, t, 0.07, 0.2, 190); hush(t, 0.09, 0.22, 900, 420); note(420, t, 0.08, 0.14, 'square', 210); }); },
    lost: function () { [440, 392, 330].forEach(function (f, i) { pluck(f, i * 0.12, 0.2); }); },
    caught: function () { [[233, 0], [220, 0.26], [208, 0.52]].forEach(function (n) { brass(n[0], n[1], 0.24, 0.18); }); brass(196, 0.78, 0.9, 0.2, 165); },
    away: function () { [392, 494, 587, 784, 988].forEach(function (f, i) { pluck(f, i * 0.09, 0.26); }); [392, 494, 587, 784].forEach(function (f) { note(f, 0.5, 0.9, 0.09, 'triangle'); }); }
  };
  var BASS = [110, 0, 131, 110, 147, 0, 131, 123, 110, 0, 131, 110, 165, 147, 131, 123];       // the running tune: tiptoe bass with a tick on the off beat
  // the quiet tune: eight slow bars, a low note on the first beat and a few plucks above it, never quite the same twice, then a rest: 40 s in all
  var BARS = [[110, [220, 262, 330, 392]], [87.3, [220, 262, 349, 440]], [130.8, [196, 262, 330, 392]], [98, [196, 247, 294, 370]],
    [73.4, [220, 294, 349, 440]], [98, [196, 247, 294, 392]], [87.3, [175, 262, 330, 440]], [82.4, [208, 247, 330, 415]]], STEP = 0.42;
  function quiet() {
    if (nextNote < ctx.currentTime) nextNote = ctx.currentTime + 0.8;
    while (nextNote < ctx.currentTime + 0.3) {
      var at = nextNote - ctx.currentTime, i = bar % 8, b = BARS[Math.floor(bar / 8) % 12 % 8], rest = Math.floor(bar / 32) % 3 === 2;
      if (i === 0 && !rest) { note(b[0], at, 1.5, 0.075, 'sine'); note(b[0] * 2, at, 0.9, 0.02, 'triangle'); } if (!rest && (i === 2 || i === 5 || Math.random() < 0.28) && i) pluck(b[1][Math.floor(Math.random() * 4)], at, 0.045 + Math.random() * 0.02);
      bar++; nextNote += STEP;
    }
  }
  setInterval(function () {
    if (bed && !chasing && !paused && !off && ctx && ctx.state === 'running') quiet(); else nextNote = 0;
    if (!chasing || paused || off || !ctx || ctx.state !== 'running') return; var step = 0.165; if (nextBeat < ctx.currentTime) nextBeat = ctx.currentTime + 0.05;
    while (nextBeat < ctx.currentTime + 0.25) { var f = BASS[beat % BASS.length], at = nextBeat - ctx.currentTime; if (f) pluck(f, at, 0.3); if (beat % 2) hush(at, 0.04, 0.08, 6000); beat++; nextBeat += step; }
  }, 90);
  WP.sound = {
    play: function (n) { if (!off && ctx && ctx.state === 'running' && SOUNDS[n]) SOUNDS[n](); },
    chase: function (on) { if (on && !chasing) beat = 0; chasing = on; },
    music: function (on) { bed = !!on; },
    step: function (floor, vol, pan) { if (!off && !paused && vol > 0.02 && ctx && ctx.state === 'running') footfall(floor, vol, pan || 0); },
    pause: function (on) { paused = !!on; },
    mute: function (on) { if (on !== undefined) { off = !!on; try { if (off) localStorage.setItem(KEY, '1'); else localStorage.removeItem(KEY); } catch (e) {} if (out) out.gain.value = off ? 0 : 0.55; } return off; }
  };
})();
