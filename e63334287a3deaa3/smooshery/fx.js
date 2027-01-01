/* Smooshery: the clay being smooshed (drawn on a canvas over the table) and every sound. Nothing here knows the rules of the game.
   window.SmooshFX = { lumps, crumbs, rays, clear, resize, busy }   window.SmooshSound = { pick, put, squish, pop, thud, chime, big, hint, on } */
window.SmooshFX = (() => {
  const over = document.getElementById('fx'), under = document.createElement('canvas');
  under.id = 'under'; over.before(under);
  const A = over.getContext('2d'), B = under.getContext('2d'), calm = matchMedia('(prefers-reduced-motion: reduce)');
  let W = 0, H = 0, D = 1, list = [], raf = 0, last = 0;
  const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);

  function resize() {
    const r = over.parentElement.getBoundingClientRect(); W = r.width; H = r.height; D = Math.min(2, devicePixelRatio || 1);
    for (const q of [over, under]) { q.width = Math.round(W * D); q.height = Math.round(H * D); }
  }
  function wipe() { for (const g of [A, B]) { g.setTransform(D, 0, 0, D, 0, 0); g.clearRect(0, 0, W, H); } }
  function frame(now) {
    const dt = Math.min(50, now - last); last = now; wipe();
    list = list.filter(f => { f.t += dt; const p = clamp(f.t / f.ms, 0, 1); f.draw(p, dt / 1000); if (p >= 1) { f.end && f.end(); return false; } return true; });
    raf = list.length ? requestAnimationFrame(frame) : 0; if (!raf) wipe();
  }
  function add(f) { f.t = 0; list.push(f); if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }

  // one lump of clay: a soft outline, the second colour folded in as it is kneaded, then the same lamp as everything else
  function lump(g, x, y, r, { sx = 1, sy = 1, rot = 0, cols, twist = 0, seed = 0, wob = 0 }) {
    const path = new Path2D(), n = 40;
    for (let i = 0; i <= n; i++) {
      const a = i / n * 2 * Math.PI, q = r * (1 + .045 * Math.sin(3 * a + seed) + .035 * Math.sin(5 * a - seed * 2) + wob * Math.sin(2 * a + seed * 3)), u = q * Math.cos(a) * sx, v = q * Math.sin(a) * sy;
      const px = x + u * Math.cos(rot) - v * Math.sin(rot), py = y + u * Math.sin(rot) + v * Math.cos(rot); i ? path.lineTo(px, py) : path.moveTo(px, py);
    }
    g.save(); g.shadowColor = 'rgba(24,42,42,.36)'; g.shadowBlur = r * .3 * D; g.shadowOffsetX = r * .08 * D; g.shadowOffsetY = r * .2 * D; g.fillStyle = cols[0]; g.fill(path); g.restore();
    g.save(); g.clip(path);
    if (cols.length > 1) {
      g.lineCap = 'round';
      for (let k = 0; k < 4; k++) {
        g.strokeStyle = cols[1 + k % (cols.length - 1)]; g.beginPath();
        for (let i = 0; i <= 16; i++) { const d = i / 16, a = k * Math.PI / 2 + d * twist + rot; g.lineTo(x + Math.cos(a) * d * r * 1.35, y + Math.sin(a) * d * r * 1.35); }
        g.lineWidth = r * (.46 - .05 * Math.min(4, twist)); g.stroke();
      }
    }
    const l = g.createLinearGradient(x - r * .8, y - r, x + r * .7, y + r); l.addColorStop(0, 'rgba(255,250,235,.5)'); l.addColorStop(.42, 'rgba(255,250,235,0)'); l.addColorStop(.6, 'rgba(70,38,16,0)'); l.addColorStop(1, 'rgba(70,38,16,.42)');
    g.fillStyle = l; g.fillRect(x - r * 2, y - r * 2, r * 4, r * 4);
    g.strokeStyle = 'rgba(70,38,16,.2)'; g.lineWidth = r * .16; g.translate(-r * .05, -r * .07); g.stroke(path); g.translate(r * .05, r * .07);   // the far edge turns away from the lamp
    g.strokeStyle = 'rgba(70,38,16,.13)'; g.lineWidth = Math.max(1, r * .035); g.lineCap = 'round';                                              // a thumb print
    for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + r * .12 * sx, y + r * .1 * sy, r * (.12 + k * .1), rot - 2.5, rot - .5); g.stroke(); }
    g.restore();
  }

  /* Two things become one: they slap together, get kneaded, and end(x, y) is called when the new one should spring out. */
  function lumps(a, b, colsA, colsB, r, ms, end) {
    const cx = (a.x + b.x * 2) / 3, cy = (a.y + b.y * 2) / 3, dir = Math.atan2(b.y - a.y, b.x - a.x), seed = rnd(0, 6), mix = [colsA[0], colsB[0], colsB[1], colsA[1]];
    if (calm.matches) { setTimeout(end, 60); return; }
    add({ ms, end, draw(p) {
      if (p < .34) {
        const q = ease(p / .34), gap = 1 - q, sq = 1 + .3 * q;
        lump(A, a.x + (cx - a.x) * q - Math.cos(dir) * r * .25 * q, a.y + (cy - a.y) * q - Math.sin(dir) * r * .25 * q, r * (.72 + .05 * gap), { sx: 1 / sq, sy: sq, rot: dir, cols: [colsA[0]], seed });
        lump(A, b.x + (cx - b.x) * q + Math.cos(dir) * r * .25 * q, b.y + (cy - b.y) * q + Math.sin(dir) * r * .25 * q, r * (.72 + .05 * gap), { sx: 1 / sq, sy: sq, rot: dir, cols: [colsB[0]], seed: seed + 2 });
      } else {
        const q = (p - .34) / .66, k = Math.sin(q * Math.PI * 3.5) * .26 * (1 - q * .7), shrink = q > .82 ? 1 - (q - .82) * 1.5 : 1;
        lump(A, cx, cy, r * .9 * shrink, { sx: 1 - k, sy: 1 + k, rot: dir + q * 1.1, cols: mix, twist: q * 4.6, seed: seed + q * 2, wob: .05 * (1 - q) });
      }
    } });
  }
  // bits of clay thrown out of the middle; the fan shape of each throw and the fall are all one burst
  function crumbs(x, y, cols, n, r, power = 1) {
    if (calm.matches) return;
    const bits = Array.from({ length: n }, (_, i) => { const a = i / n * 2 * Math.PI + rnd(-.3, .3), v = rnd(2.2, 4.6) * r * power; return { x: x + Math.cos(a) * r * .5, y: y + Math.sin(a) * r * .5, vx: Math.cos(a) * v, vy: Math.sin(a) * v - r * 1.2, s: rnd(.05, .13) * r, c: cols[i % cols.length], w: rnd(.7, 1.3) }; });
    add({ ms: 620 * (power > 1 ? 1.7 : 1), draw(p, dt) {
      for (const b of bits) {
        b.vy += r * 11 * dt; b.vx *= 1 - 2.2 * dt; b.vy *= 1 - 1.4 * dt; b.x += b.vx * dt; b.y += b.vy * dt; const s = b.s * (p > .7 ? 1 - (p - .7) / .3 : 1); if (s <= .2) continue;
        A.fillStyle = 'rgba(24,42,42,.25)'; A.beginPath(); A.ellipse(b.x + s * .5, b.y + s * .8, s, s, 0, 0, 7); A.fill();
        A.fillStyle = b.c; A.beginPath(); A.ellipse(b.x, b.y, s * b.w, s / b.w, b.vx * .01, 0, 7); A.fill();
        A.fillStyle = 'rgba(255,250,235,.45)'; A.beginPath(); A.arc(b.x - s * .3, b.y - s * .35, s * .32, 0, 7); A.fill();
      }
    } });
  }
  // paper rays behind a brand new thing
  function rays(x, y, r, col) {
    if (calm.matches) return;
    add({ ms: 1500, draw(p) {
      const o = p < .15 ? p / .15 : p > .6 ? 1 - (p - .6) / .4 : 1, R = r * (1.1 + 1.25 * (1 - Math.pow(1 - Math.min(1, p * 3), 3)));
      B.save(); B.translate(x, y); B.rotate(p * .9); B.globalAlpha = .6 * o; B.fillStyle = col;
      for (let i = 0; i < 12; i++) { B.rotate(Math.PI / 6); B.beginPath(); B.moveTo(-r * .06, 0); B.lineTo(-r * .2, -R * (i % 2 ? .82 : 1)); B.quadraticCurveTo(0, -R * (i % 2 ? .9 : 1.08), r * .2, -R * (i % 2 ? .82 : 1)); B.lineTo(r * .06, 0); B.fill(); }
      B.restore();
    } });
  }
  function clear() { const l = list; list = []; l.forEach(f => f.end && f.end()); if (raf) cancelAnimationFrame(raf); raf = 0; wipe(); }
  resize();
  return { lumps, crumbs, rays, clear, resize, busy: () => list.length };
})();

window.SmooshSound = (() => {
  let ac = null, out = null, noise = null, on = true;
  function wake() {
    if (!on) return null;
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createDynamicsCompressor(); const v = ac.createGain(); v.gain.value = .5; out.connect(v); v.connect(ac.destination);
        noise = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noise.getChannelData(0); let b = 0; for (let i = 0; i < d.length; i++) { b = b * .96 + (Math.random() * 2 - 1) * .2; d[i] = b * 1.6; }
      }
      if (ac.state !== 'running') ac.resume().catch(() => {});
      return ac;
    } catch (e) { return null; }
  }
  const env = (g, t, peak, a, d) => { g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(.0001, t + a + d); };
  function tone(f0, f1, at, a, d, peak, type = 'sine') { const t = ac.currentTime + at, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + a + d * .8); env(g, t, peak, a, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + .05); }
  function wet(at, d, f0, f1, peak, q = 5) { const t = ac.currentTime + at, s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; b.type = 'bandpass'; b.Q.value = q; b.frequency.setValueAtTime(f0, t); b.frequency.exponentialRampToValueAtTime(f1, t + d); env(g, t, peak, d * .25, d * .75); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random() * .4); s.stop(t + d + .05); }
  const play = f => (...a) => { if (on && !document.hidden && wake()) f(...a); };
  const bell = (f, at, v = .2) => { tone(f, f, at, .006, .7, v); tone(f * 2.76, f * 2.76, at, .004, .22, v * .3); tone(f * .5, f * .5, at, .01, .4, v * .35, 'triangle'); };
  return {
    pick: play(() => { wet(0, .07, 500, 1100, .5); tone(260, 340, 0, .006, .06, .12); }),
    put: play(() => { wet(0, .09, 700, 260, .7); tone(150, 95, 0, .004, .09, .3); }),
    squish: play(ms => { const s = ms / 1000; wet(0, s * .42, 300, 900, 1.5, 3); wet(s * .36, s * .34, 1000, 320, 1.5, 4); wet(s * .66, s * .32, 380, 1500, 1.1, 5); tone(150, 80, s * .3, .01, .16, .4); }),
    pop: play((n = 0) => { tone(260 + n * 18, 720 + n * 30, 0, .005, .1, .5); tone(900, 1300, .03, .003, .05, .08); }),
    thud: play(() => { tone(135, 58, 0, .004, .2, .7); wet(0, .12, 320, 140, .9, 2); tone(112, 52, .11, .004, .13, .3); }),
    chime: play(() => { [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => bell(f, .06 + i * .075, .19)); }),
    hint: play(() => { bell(880, 0, .14); bell(1174.66, .09, .14); }),
    big: play(() => { [392, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => bell(f, i * .1, .2)); [523.25, 659.25, 783.99].forEach(f => tone(f, f, .66, .02, 1.1, .11, 'triangle')); }),
    wake, set on(v) { on = v; if (!v && ac) ac.suspend().catch(() => {}); }, get on() { return on; }
  };
})();
