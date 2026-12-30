/* WWII: Frontline: core. The MO namespace, maths, seeded random and noise, events, settings and the save.
   Everything in the game (models, textures, sound) is made in code at start-up; nothing is downloaded but three.js. */
(function () {
  'use strict';
  const MO = window.MO = { GAME_NAME: 'WWII: Frontline' };
  const P = MO.params = new URLSearchParams(location.search);

  // ---- maths
  MO.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  MO.sat = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
  MO.lerp = (a, b, t) => a + (b - a) * t;
  MO.smooth = (a, b, x) => { const t = MO.sat((x - a) / (b - a)); return t * t * (3 - 2 * t); };
  MO.smoother = (t) => { t = MO.sat(t); return t * t * t * (t * (t * 6 - 15) + 10); };
  MO.damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt));          // frame-rate independent ease
  /* a follows b at rate ka while b itself fades at rate kb (a shot's kick, and the view behind it): the exact step, for any length of frame, then b's own.
     Two damps one after the other look the same and are not: the longer the frame, the further a goes. g: how much of b it feels. */
  MO.chase = (a, b, ka, kb, dt, g) => { const ea = Math.exp(-ka * dt), eb = Math.exp(-kb * dt); return a * ea + b * g * ka / (ka - kb) * (eb - ea); };
  MO.angDiff = (a, b) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return d; };
  MO.rng = (seed) => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
  MO.hash2 = (x, y) => { let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263)) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  MO.vnoise = (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), fx = x - xi, fy = y - yi, u = fx * fx * (3 - 2 * fx), v = fy * fy * (3 - 2 * fy);
    return MO.lerp(MO.lerp(MO.hash2(xi, yi), MO.hash2(xi + 1, yi), u), MO.lerp(MO.hash2(xi, yi + 1), MO.hash2(xi + 1, yi + 1), u), v);
  };
  MO.fbm = (x, y, o) => { let a = 0.5, s = 0; for (let i = 0; i < (o || 4); i++) { s += a * MO.vnoise(x, y); x = x * 2.03 + 17.1; y = y * 2.03 + 9.7; a *= 0.5; } return s; };
  // a damped spring stepped in 8 ms slices so long frames stay stable
  MO.spring = (k, c) => ({ x: 0, v: 0, k: k, c: c });
  MO.springStep = (s, target, dt) => { const n = dt > 0.012 ? Math.ceil(dt / 0.008) : 1, h = dt / n; for (let i = 0; i < n; i++) { s.v += ((target - s.x) * s.k - s.v * s.c) * h; s.x += s.v * h; } return s.x; };
  // colours are written as sRGB hex and used in linear light (the game does its own tone mapping)
  MO.lin = (hex, mul) => { const c = new THREE.Color(hex), f = (v) => Math.pow(v, 2.2) * (mul || 1); return new THREE.Color(f(c.r), f(c.g), f(c.b)); };

  // ---- events
  const subs = {};
  MO.on = (n, f) => { (subs[n] = subs[n] || []).push(f); };
  MO.emit = (n, a, b, c) => { const l = subs[n]; if (l) for (let i = 0; i < l.length; i++) l[i](a, b, c); };

  // ---- words (English in the code; Spanish in es.js through the Back Room's lang.js)
  MO.T = (en, vars) => (window.BackRoomLang ? BackRoomLang.t(en, vars) : en.replace(/\{(\w+)\}/g, (m, k) => (vars && k in vars ? vars[k] : m)));

  // ---- settings and save. localStorage 'ironveil:save' = {v: 2, settings, missions: {id: {done, best, time, vet}}, hintsSeen: {id: count}, seen: {id: 1}}
  const KEY = 'ironveil:save';
  const calm = !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  const DEF = { quality: 'auto', sens: 1, aimSens: 1, invertY: false, vol: 0.8, fov: 74, blood: false, keys: /Mac/i.test(navigator.platform || navigator.userAgent) ? 'mac' : 'classic', autoReload: true, aimTap: false, diff: 'regular',
    shake: calm ? 'off' : 'full', flash: calm, music: 0.8, bright: 1, vibe: true, hints: true, help: true };      // (someone whose system asks for reduced motion starts with no camera shake and softer flashes; blood is off until it is asked for, and whoever has a save keeps what it says)
  const S = MO.save = { v: 2, settings: Object.assign({}, DEF), missions: {}, hintsSeen: {}, seen: {} };      // seen: the missions whose opening film has played (cine.js); hintsSeen: control hints already learnt (hud.js); last: the mission to open on next time (missions.js); cp: the last checkpoint reached (mission.js, since 22 December 2026); rst: when the story was last reset (MO.store)
  try {
    const j = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (j && j.v === 2) { Object.assign(S.settings, j.settings); S.missions = j.missions || {}; S.hintsSeen = j.hintsSeen || {}; if (j.seen && typeof j.seen === 'object') S.seen = j.seen; if (typeof j.last === 'string') S.last = j.last; if (j.cp && typeof j.cp === 'object') S.cp = j.cp; if (j.rst > 0) S.rst = +j.rst; }
    else if (j && j.settings) {            // v1 (the old game): keep the options that still mean the same thing
      if (typeof j.settings.sens === 'number') S.settings.sens = MO.clamp(j.settings.sens, 0.2, 3);
      if (typeof j.settings.blood === 'boolean') S.settings.blood = j.settings.blood;
    }
  } catch (e) {}
  /* what was saved is only as good as what wrote it: anything of the wrong kind or out of range goes back to how it starts
     (one bad number in the look speed or the field of view used to leave the game unplayable until the save was cleared) */
  { const s = S.settings, num = (k, a, b) => { s[k] = Number.isFinite(s[k]) ? MO.clamp(s[k], a, b) : DEF[k]; }, one = (k, l) => { if (l.indexOf(s[k]) < 0) s[k] = DEF[k]; };
    num('sens', 0.2, 3); num('aimSens', 0.4, 1.6); num('fov', 60, 95); num('vol', 0, 1); num('music', 0, 1); num('bright', 0.6, 1.6);
    one('quality', ['auto', 'low', 'medium', 'high']); one('keys', ['mac', 'classic']); one('diff', ['recruit', 'regular', 'veteran']); one('shake', ['full', 'half', 'off']);
    for (const k in DEF) if (typeof DEF[k] === 'boolean' && typeof s[k] !== 'boolean') s[k] = DEF[k];
    for (const k of ['missions', 'hintsSeen', 'seen']) if (!S[k] || typeof S[k] !== 'object') S[k] = {}; }
  MO.settings = S.settings;
  /* Difficulty (Settings): how well the enemy shoots and how often his grenades come (diffK), how much a hit hurts you
     (hurtK), how many may shoot at you at once (tokens), the moment after a hit when the next does not count (guard, seconds;
     blasts and other heavy hits always count) and whether one hit that would kill you from a healthy start leaves you
     alive instead, once until you heal (save). Until December 2026: recruit 0.65 and 0.7, regular 1 and 1, veteran 1.3
     and 1.2, three at once, no guard and no save, with a sharper-eyed enemy (enemy.js): players found Regular impossible. */
  MO.applyDiff = () => { const d = { recruit: [0.6, 0.65, 2, 0.8, 1], regular: [1, 1, 2, 0.45, 1], veteran: [1.35, 1.25, 3, 0.15, 0] }[S.settings.diff] || [1, 1, 2, 0.45, 1];
    MO.diffK = d[0]; MO.hurtK = d[1]; MO.diffTokens = d[2]; MO.guardT = d[3]; MO.saveOnce = !!d[4]; };
  MO.applyDiff();
  /* comfort (Settings): how much the camera shakes (shakeK) and how bright the flashes of gunfire and blasts are (flashK) */
  MO.applyFeel = () => { const k = { full: 1, half: 0.5, off: 0 }[S.settings.shake]; MO.shakeK = k === undefined ? 1 : k; MO.flashK = S.settings.flash ? 0.35 : 1; };
  MO.applyFeel();
  /* Two tabs open (or this one left open since yesterday): what the other one has finished meanwhile is kept, and its checkpoint unless this tab has reached or
     used one of its own since it last wrote. over: starting over, which keeps nothing */
  let cpWas = JSON.stringify(S.cp);
  MO.store = (over) => {
    try {
      const j = over === true ? null : JSON.parse(localStorage.getItem(KEY) || 'null');
      if (j && j.v === 2 && j.rst > (S.rst || 0)) { S.missions = {}; S.seen = {}; delete S.cp; cpWas = undefined; S.rst = j.rst; }      // the story was reset in the other tab: what this one still holds is from before that
      if (j && j.v === 2 && !(S.rst > (j.rst || 0))) {
        for (const id in j.missions || {}) { const a = j.missions[id], b = S.missions[id]; if (!a || typeof a !== 'object') continue; if (!b) { S.missions[id] = a; continue; }
          if (a.done) b.done = true; if (a.vet) b.vet = a.vet; if (a.best > (b.best || 0)) b.best = a.best; if (a.time && !(b.time <= a.time)) b.time = a.time; }
        for (const id in j.seen || {}) S.seen[id] = S.seen[id] || j.seen[id];
        if (JSON.stringify(S.cp) === cpWas) { if (j.cp && typeof j.cp === 'object') S.cp = j.cp; else delete S.cp; }
        else if (!S.cp && j.cp && typeof j.cp === 'object' && JSON.stringify(j.cp) !== cpWas) S.cp = j.cp;      // (this tab finished with its own: the one the other tab has made since is not that one)
      }
    } catch (e) {}
    try { localStorage.setItem(KEY, JSON.stringify(S)); cpWas = JSON.stringify(S.cp); } catch (e) {}      // (cpWas last: when the browser has no room, the checkpoint in hand is still newer than the stored one)
  };
  /* Fingers or a mouse. A laptop with a touch screen (many school Chromebooks) has both, so having a touch screen is not enough: the page goes by what the
     device mainly points with, and input.js changes over at the first real touch, mouse movement or key press. canTouch: it could be touched at all;
     startTouch: how it was when the page opened (render.js chooses the graphics by it, once) */
  MO.canTouch = ('ontouchstart' in window || navigator.maxTouchPoints > 0) && !P.has('notouch');
  MO.touch = MO.startTouch = MO.canTouch && (!window.matchMedia || matchMedia('(pointer: coarse)').matches || matchMedia('(pointer)').media === 'not all');
  MO.errors = [];
  window.addEventListener('error', (e) => { MO.errors.push(String(e.message || e)); });
})();
