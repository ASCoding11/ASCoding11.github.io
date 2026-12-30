/* WWII: Ironwing HUD: one 2D canvas drawn every frame (gun cross, mouse-aim circle, lead marker, bomb impact ring, target
   brackets, objective markers with edge arrows, compass tape, radar, instruments, weapons, landing aid, warnings)
   plus a few DOM lines (objectives, radio subtitles, kill feed, toasts, prompts). Colour is never the only cue:
   enemies are brackets with a letter, friends are dots, objectives are diamonds. */
(function () {
  'use strict';
  const H = IW.hud = {}, $ = IW.$, V3 = THREE.Vector3, deg = IW.deg, T = (s, v) => IW.t(s, v);      // (canvas words are never seen by lang.js: each goes through T)
  let cv, g, Wd = 0, Ht = 0, k = 1, dpr = 1, band = null, hitT = 0, hitBig = false, killT = 0, hurtK = 0, toastT = 0, subT = 0, target = null, tgtLock = 0;
  const COL = { ink: '#e4e0d2', dim: 'rgba(228,224,210,.55)', brass: '#d8ac4e', foe: '#ff8a5c', ally: '#7fc4ff', warn: '#f0c84a', danger: '#e2553e', good: '#9fdc8a' };
  H.init = function () { cv = $('hudc'); g = cv.getContext('2d'); H.resize(); };
  H.resize = function () {
    if (!cv) return; dpr = Math.min(IW.touch && !(IW.S.quality | 0) ? 1.5 : 2, devicePixelRatio || 1); Wd = innerWidth; Ht = innerHeight;
    cv.width = Wd * dpr; cv.height = Ht * dpr; k = IW.clamp(Math.min(Wd, Ht) / 760, 0.62, 1.25); band = null; pauseX = 0; boxes = press = null; keepClear();
    document.documentElement.style.setProperty('--rad', Math.ceil(216 * k) + 'px');      // (where the radar and the line under it end: the kill feed starts there. At a fixed place it lay over the lower third of the radar on a big screen)
    document.documentElement.style.setProperty('--pn', Math.ceil(214 * k) + 'px');      // (the instruments panel's far side, for the prompt between the two)
  };
  H.show = on => { $('hud').hidden = !on; cv.style.display = on ? '' : 'none'; if (!on) { $('dmg').style.opacity = 0; } };
  H.reset = function () { H.rearms = false; target = null; hitT = killT = hurtK = toastT = 0; $('feed').innerHTML = ''; $('sub').hidden = true; $('prompt').hidden = true; $('toast').className = ''; keepClear(); };
  let told = '';      // the message that is up
  H.toast = function (t, s) { const e = $('toast'); told = t; e.textContent = T(IW.words(t)); e.className = 'on'; toastT = s || 1.8; keepClear(); };
  let said = null;      // the radio line that is up, as it was written, so that changing the language changes it too
  const radio = () => { $('subWho').textContent = T(said[0]); return $('subTx').textContent = T(IW.words(said[1])); };
  H.retell = function () { if (said && !$('sub').hidden) { radio(); keepClear(); } };
  H.say = function (who, text, dur) { said = [who, text]; text = radio(); $('sub').hidden = false; subT = dur || Math.max(3.5, text.length * 0.065); IW.audio.radio(); keepClear(); };
  /* the radio line, the toast and the flashing warnings never lie over each other: each stays at its own place unless the one above reaches down into it, and then it sits
     just under that one. Worked out when one of them appears, changes or goes, never once a frame; clearY is where the
     lowest of them ends, for the warnings drawn on the canvas. */
  let clearY = 0;
  const upright = () => IW.touch && Ht > Wd;      // a phone held upright: the words start under the objectives and the radar, which take the whole top there
  // where the gun sight rests in level flight; and, held upright, where words of height h may start so as not to lie on it: they go on below it
  const sightY = () => Ht * (upright() ? 0.412 : IW.touch ? 0.515 : 0.509), past = (y, h) => { const s = sightY(), m = 11 * k + 5; return upright() && y + h > s - m && y < s + m ? s + m : y; };
  function keepClear() {
    const s = $('sub'); let b = 0; s.style.top = '';
    if (upright()) { b = Math.max($('objList').getBoundingClientRect().bottom, radarAt().low) + 8; s.style.top = Math.round(b) + 'px'; }
    if (!s.hidden) b = s.getBoundingClientRect().bottom + 6;
    const e = $('toast');
    if (e.className === 'on') {      // (a toast that is fading out stays where it is)
      e.style.top = ''; const r = e.getBoundingClientRect(), at = past(Math.max(b, r.top), r.height);
      if (r.top < at) { b = at; e.style.top = Math.round(b - (e.offsetParent ? e.offsetParent.getBoundingClientRect().top : 0)) + 'px'; b += r.height + 4; } else b = r.bottom + 4;
    }
    clearY = b; boxes = null; words = ['sub', 'toast'].map(id => [$(id), $(id).getBoundingClientRect()]); if (IW.touch) faint();
  }
  // pulled up hard, the sight climbs over whatever is written there: by touch those words go faint until it has passed
  let words = [], sight = null;
  function faint() { for (const [e, r] of words) { const on = !!sight && r.width > 0 && sight.x > r.left - 14 * k && sight.x < r.right + 14 * k && sight.y > r.top - 14 * k && sight.y < r.bottom + 14 * k; if (e.hasAttribute('data-faint') !== on) e.toggleAttribute('data-faint', on); } }
  H.feed = function (text, ally) { const f = $('feed'), d = document.createElement('div'); d.textContent = text; if (ally) d.className = 'ally'; f.prepend(d); while (f.children.length > 5) f.lastChild.remove(); boxes = null; setTimeout(() => { d.remove(); boxes = null; }, 6000); };
  H.hitMarker = function (big) { hitT = big ? 0.35 : 0.14; hitBig = !!big; };
  H.killMark = function () { killT = 0.6; };
  H.hurt = function (a) { hurtK = Math.min(1, hurtK + a); };
  // on its way home for good: its raid is over, or it has been called off. Nothing on the screen sends you after it any more (it stays on the radar)
  const fled = e => !!(e.quit || e.raid && e.raid.over && (e.st === 'egress' || e.lame));
  const inbound = e => !!(e.raid && e.role !== 'fighter' && e.payload > 0);      // a bomber on its way in: the lead mark goes to it before a fighter as near your nose
  H.nextTarget = function () {
    const P = IW.player, L = IW.units.planes.filter(e => e.alive && e.team !== 'blue' && !fled(e)).sort((a, b) => a.pos.distanceTo(P.pos) - b.pos.distanceTo(P.pos));
    if (!L.length) { target = null; return; }
    const i = L.indexOf(target); target = L[(i + 1) % L.length]; tgtLock = 4;
  };
  const line = o => T(o.text) + (o.count && o.state === 'active' ? ' · ' + T(o.count()) : '') + (o.optional ? ' ' + T('(bonus)') : '');
  H.objectives = function () {
    const M = IW.mission, list = $('objList'); if (!list) return;
    list.innerHTML = '';
    for (const o of M.objs) {
      if (o.state === 'done' && !o.optional && M.objs.filter(x => x.state === 'done').indexOf(o) < M.objs.filter(x => x.state === 'done').length - 2) continue;
      const d = document.createElement('div'); d.className = 'o' + (o.state === 'done' ? ' done' : o.state === 'failed' ? ' failed' : '') + (o.optional ? ' opt' : '') + (o.isNew ? ' new' : '');
      d.innerHTML = '<i></i><span></span>'; d.lastChild.textContent = line(o);
      o.isNew = false; o._el = d; list.appendChild(d);
    }
    if (upright()) keepClear();
  };
  let objT = 0;
  function refreshCounts() { for (const o of IW.mission.objs) if (o._el && o.count && o.state === 'active') o._el.lastChild.textContent = line(o); }

  // ---------------------------------------------------------------- projection
  const pv = new V3();
  function proj(p) { pv.copy(p).project(IW.world.camera); const behind = pv.z > 1; return { x: (pv.x * 0.5 + 0.5) * Wd, y: (-pv.y * 0.5 + 0.5) * Ht, behind, on: !behind && pv.x > -1 && pv.x < 1 && pv.y > -1 && pv.y < 1 }; }
  function edge(p, pad) {
    // a point to an arrow on the screen edge: direction in camera space
    const cam = IW.world.camera; pv.copy(p).applyMatrix4(cam.matrixWorldInverse);
    let ang = Math.atan2(-pv.y, pv.x); if (pv.z > 0 && Math.abs(pv.x) < 1e-3 && Math.abs(pv.y) < 1e-3) ang = Math.PI / 2;
    // in from the edge, along its own line, until it lies on nothing that is written or pressed; where the whole line is taken, along the nearest one that is not
    const cx = Wd / 2, cy = Ht / 2, rx = Wd / 2 - pad, ry = Ht / 2 - pad, B = taken(), m = 13 * k; let first = null;
    for (let i = 0; i < 25; i++) {
      const a = ang + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.12, c = Math.cos(a), s = Math.sin(a), t = Math.min(rx / Math.abs(c || 1e-6), ry / Math.abs(s || 1e-6));
      for (let u = 1; u > 0.45; u -= 0.05) {
        const x = cx + c * t * u, y = cy + s * t * u, lx = x - Math.cos(ang) * 22 * k, ly = y - Math.sin(ang) * 22 * k, w = 22 * Math.max(1, k); if (!first) first = { x, y: Math.max(y, 70 * k), ang };
        if (!B.some(b => x + m > b[0] && x - m < b[2] && y + m > b[1] && y - m < b[3] || lx + w > b[0] && lx - w < b[2] && ly + 6 > b[1] && ly - 10 < b[3])) return { x, y, ang };      // (the arrow, and the distance written on its inner side)
      }
    }
    return first;
  }
  /* where an arrow may not lie: the panels, the compass, the radar, the lists, the words, by touch every control, and your own aircraft. Worked out again when the window, the
     words or the orders change and otherwise twice a second, only while there is an arrow to place; the aircraft's place is asked for each time. */
  let boxes = null; const mine = new V3();
  function taken() {
    if (!boxes) {
      const touch = IW.touch, D = touch && dash(), M = IW.mission, n = M.wards && M.wards.length || 0, r = radarAt(), q = 5 * k, at = id => { const e = $(id), b = e && !e.hidden && e.getBoundingClientRect(); return b && b.width ? [b.left - q, b.top - q - (id === 'tThr' ? 16 : 0), b.right + q, b.bottom + q] : null; };      // (the throttle's name stands above it)
      boxes = [[r.cx - r.R - q, r.cy - r.R - q, r.cx + r.R + q, Math.max(r.low, r.cy + r.R + 18 * k)], [Wd / 2 - 155 * k, 0, Wd / 2 + 155 * k, 50 * k], at('objList'), at('sub'), at('prompt')];
      if (touch) { boxes.push([D.x - q, D.y - q, D.x + D.w + q, Ht], ...['tStick', 'tThr', 'tFire', 'tBomb', 'tRkt', 'tGear', 'tLand', 'tPause'].map(at)); if ((n || M.site) && !upright()) boxes.push([Wd / 2 + 160 * k, 0, Wd / 2 + (n ? 250 + n * 13 : 300) * k, (M.wardNeed ? 50 : 36) * k]); }
      else boxes.push(...plates());
      boxes = boxes.filter(Boolean);
    }
    const a = own(); return a ? boxes.concat([a]) : boxes;
  }
  // on a computer: the instruments, the weapons, the escort list or the field's bar, and the kill feed
  function plates() {
    const M = IW.mission, n = M.wards && M.wards.length || 0, q = 5 * k, L = [[22 * k - q, Ht - 134 * k - q, 212 * k + q, Ht], [Wd - 192 * k - q, Ht - 126 * k - q, Wd, Ht]], f = $('feed').getBoundingClientRect();
    if (n || M.site) L.push([22 * k - q, Ht * 0.4 - 22 * k - q, 198 * k + q, Ht * 0.4 + (n ? 6 + (n + (M.wardNeed ? 1 : 0)) * 20 : 40) * k + q]);
    if (f.height) L.push([f.left - q, f.top - q, f.right + q, f.bottom + q]); return L;
  }
  function own() {      // your own aircraft on the screen
    const P = IW.player, a = proj(P.render), b = proj(mine.set(6.5, 0, 0).applyQuaternion(IW.world.camera.quaternion).add(P.render)), w = Math.min(Wd * 0.18, Math.abs(b.x - a.x));
    return a.on ? [a.x - w, a.y - w * 0.6, a.x + w, a.y + w * 0.6] : null;
  }
  // the smallest letters: 11 px on a phone, whose HUD is drawn at 0.62 of a computer's; 13 px on a computer, less only in a window too low for it
  const px = size => Math.max(IW.touch ? 11 : IW.clamp(Math.round(15 * k), 10, 13), Math.round(size * k));
  const txt = (t, x, y, size, col, align, bold) => { g.font = `${bold ? 700 : 600} ${px(size)}px "Barlow Condensed", "Arial Narrow", sans-serif`; g.textAlign = align || 'left'; if (col === COL.brass) { g.strokeStyle = EDGE; g.lineWidth = 3; g.lineJoin = 'round'; g.strokeText(t, x, y); } g.fillStyle = col; g.fillText(t, x, y); };
  // the marks drawn in brass get a dark edge of their own: gold on an orange sky, or beside the sun, could not be read
  const EDGE = 'rgba(8,12,16,.78)', inked = (col, lw) => { g.strokeStyle = EDGE; g.lineWidth = lw + 2.6; g.stroke(); g.strokeStyle = col; g.lineWidth = lw; g.stroke(); };
  const LOW = () => IW.touch && !(IW.S.quality | 0), shadow = on => { if (LOW()) return;      // (a blur under every mark is too much for a weak phone)
    g.shadowColor = on ? 'rgba(0,0,0,.7)' : 'transparent'; g.shadowBlur = on ? 4 : 0; };
  const fmtD = d => d >= 1000 ? (d / 1000).toFixed(d < 10000 ? 1 : 0) + ' km' : Math.round(d) + ' m';

  // ---------------------------------------------------------------- the frame
  H.frame = function (dt) {
    const P = IW.player, M = IW.mission, W = IW.world;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, Wd, Ht);
    if ((objT -= dt) <= 0) { objT = 0.5; refreshCounts(); boxes = press = null; }
    if (toastT > 0 && (toastT -= dt) <= 0) { $('toast').className = ''; keepClear(); }
    if (subT > 0 && (subT -= dt) <= 0) { $('sub').hidden = true; keepClear(); }
    hitT -= dt; killT -= dt; tgtLock -= dt;      // (in seconds: counted by the frame, they lasted twice as long on a computer at 30 frames a second)
    hurtK = Math.max(0, hurtK - dt * 1.2); $('dmg').style.opacity = Math.min(0.9, hurtK + (P.alive && P.hp < 30 ? 0.25 + Math.sin(IW.time * 5) * 0.1 : 0));
    if (!P.alive && P.state === 'dead') { prompt(null); return; }
    shadow(true);
    level(P, dt);
    markers(P, M);
    wards(M); site(M, dt);
    reticles(P, dt);
    instruments(P);
    weapons(P);
    compass(P);
    radar(P);
    landing(P);
    warnings(P);
    prompts(P);
    shadow(false);
  };

  /* inside a cloud there is nothing to see but grey: a line across the screen then shows where the horizon is, with its two ends turned down towards the sea.
     It comes up as the cloud closes round you and goes again outside (asked of the cloud itself four times a second). */
  let misty = 0, mistT = 0, mistK = 0;
  function level(P, dt) {
    const cam = W().camera; if ((mistT -= dt) <= 0) { mistT = 0.25; misty = P.state === 'fly' && !P.grounded && W().cloudAt(cam.position) > 0.08 ? 1 : 0; }
    mistK = IW.clamp(mistK + (misty ? dt : -dt) * 2.5, 0, 1); if (mistK < 0.02) return;
    const f = cam.getWorldDirection(new V3()), yaw = Math.atan2(f.x, f.z), at = d => { const a = yaw + d * deg; return proj(new V3(Math.sin(a) * 9000, 0, Math.cos(a) * 9000).add(cam.position)); }; if (Math.abs(f.y) > 0.85) return;
    g.globalAlpha = mistK; g.beginPath();
    for (const s of [1, -1]) { const a = at(6 * s), b = at((upright() ? 13 : 26) * s); if (a.behind || b.behind) continue; const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, n = 9 * k * s; g.moveTo(a.x, a.y); g.lineTo(b.x, b.y); g.lineTo(b.x + dy / l * n, b.y - dx / l * n); }
    inked(COL.ink, 2); g.globalAlpha = 1;
  }
  function reticles(P, dt) {
    const f = P.fwd(), C = IW.TUNING.guns.converge;
    const gc = proj(P.render.clone().addScaledVector(f, C)); sight = gc.on && P.state === 'fly' && !P.grounded ? gc : null; if (IW.touch) faint();
    const s = 11 * k;
    if (gc.on) { g.beginPath(); g.moveTo(gc.x - s, gc.y); g.lineTo(gc.x - s * 0.35, gc.y); g.moveTo(gc.x + s * 0.35, gc.y); g.lineTo(gc.x + s, gc.y); g.moveTo(gc.x, gc.y - s); g.lineTo(gc.x, gc.y - s * 0.35); g.moveTo(gc.x, gc.y + s * 0.35); g.lineTo(gc.x, gc.y + s); inked(COL.ink, 1.6); g.fillStyle = COL.ink; g.fillRect(gc.x - 1, gc.y - 1, 2, 2); }
    // mouse aim: where you are steering
    if (!IW.touch && IW.S.control !== 'direct' && P.state === 'fly') {
      const a = proj(P.render.clone().addScaledVector(IW.camera.aim, 1500));
      if (a.on) { g.beginPath(); g.arc(a.x, a.y, 9 * k, 0, Math.PI * 2); inked(COL.ink, 1.4); if (gc.on && Math.hypot(a.x - gc.x, a.y - gc.y) > 30 * k) { g.setLineDash([3, 5]); g.strokeStyle = 'rgba(228,224,210,.25)'; g.beginPath(); g.moveTo(gc.x, gc.y); g.lineTo(a.x, a.y); g.stroke(); g.setLineDash([]); } }
    }
    // the target: auto-pick the enemy aircraft nearest the nose (T cycles)
    if (target && fled(target)) target = null;
    if (!target || !target.alive || (tgtLock <= 0 && Math.random() < dt * 6)) {
      const off = e => e.pos.clone().sub(P.pos).normalize().angleTo(f) - (inbound(e) ? 0.2 : 0); let best = target && target.alive ? target : null, bs = best ? off(best) + 0.05 : 0.6;
      for (const e of IW.units.planes) { if (!e.alive || e.team === 'blue' || e.isPlayer || fled(e)) continue; const d = e.pos.distanceTo(P.pos); if (d > 3000) continue; const a = off(e); if (a < bs) { bs = a; best = e; } }
      target = best;
    }
    if (target && target.alive) {
      const d = target.pos.distanceTo(P.pos);
      if (d < 2500) {
        const t = IW.intercept(P.pos, target.pos, target.vel.clone().sub(P.vel), IW.TUNING.guns.speed);
        if (t) {
          const lead = target.pos.clone().addScaledVector(target.vel.clone().sub(P.vel), t).add(P.vel.clone().multiplyScalar(0)); lead.y += 0.5 * IW.TUNING.g * t * t;
          const l = proj(P.render.clone().add(lead.sub(P.pos)));
          if (l.on) { const inRange = d < 800; g.strokeStyle = inRange ? COL.foe : 'rgba(255,138,92,.6)'; g.lineWidth = 2; const r = 7 * k; g.beginPath(); g.arc(l.x, l.y, r, 0, Math.PI * 2); g.stroke(); g.beginPath(); g.moveTo(l.x - r * 1.8, l.y); g.lineTo(l.x - r, l.y); g.moveTo(l.x + r, l.y); g.lineTo(l.x + r * 1.8, l.y); g.stroke(); }
        }
      }
    }
    // hit and kill feedback at the centre of the gun cross
    if (hitT > 0 && gc.on) { const r = (hitBig ? 15 : 9) * k; g.strokeStyle = hitBig ? COL.brass : COL.ink; g.lineWidth = 2; g.beginPath(); for (const [sx, sy] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { g.moveTo(gc.x + sx * r * 0.45, gc.y + sy * r * 0.45); g.lineTo(gc.x + sx * r, gc.y + sy * r); } g.stroke(); }
    if (killT > 0 && gc.on) { txt(T('DOWN'), gc.x, gc.y - 26 * k, 18, COL.brass, 'center', true); }
    // rocket mark: where a rocket fired now would hit, while there is something in front to fire at
    if (P.rockets > 0 && !P.grounded && P.state === 'fly') {
      const near = e => { if (!e.alive || e.team === 'blue') return false; const d = e.pos.distanceTo(P.pos); return d < 1400 && e.pos.clone().sub(P.pos).dot(f) > d * 0.8; };
      const r = IW.units.structures.some(near) || IW.units.ships.some(near) ? IW.combat.predictRocket(P) : null, p = r && proj(r.p);
      if (p && p.on) { const on = r.hit && r.hit.team !== 'blue', q = (on ? 9 : 7) * k; g.strokeStyle = on ? COL.brass : 'rgba(228,224,210,.85)'; g.lineWidth = on ? 2.6 : 1.8; g.beginPath(); for (const x of [-1, 1]) { g.moveTo(p.x + x * q * 1.5, p.y - q * 1.1); g.lineTo(p.x + x * q * 0.55, p.y); g.lineTo(p.x + x * q * 1.5, p.y + q * 1.1); } if (on) inked(COL.brass, 2.6); else g.stroke(); g.fillStyle = g.strokeStyle; g.fillRect(p.x - k, p.y - k, 2 * k, 2 * k); }
    }
    // bomb ring: where a bomb dropped now would land
    if (P.bombs > 0 && !P.grounded && P.state === 'fly') {
      const b = IW.combat.predictBomb(P);
      if (b && b.t < 18) {
        const p = proj(b.show), size = IW.clamp(900 / Math.max(80, b.show.distanceTo(W().camera.position)), 6, 30) * k;
        if (p.on) { g.strokeStyle = b.ship && b.ship.team !== 'blue' ? COL.brass : 'rgba(228,224,210,.8)'; g.lineWidth = b.ship ? 2.5 : 1.6; g.beginPath(); g.arc(p.x, p.y, size, 0, Math.PI * 2); if (b.ship && b.ship.team !== 'blue') inked(COL.brass, 2.5); else g.stroke(); g.beginPath(); g.moveTo(p.x - size * 0.4, p.y); g.lineTo(p.x + size * 0.4, p.y); g.moveTo(p.x, p.y - size * 0.4); g.lineTo(p.x, p.y + size * 0.4); g.stroke(); if (gc.on) { g.setLineDash([2, 6]); g.strokeStyle = 'rgba(228,224,210,.3)'; g.beginPath(); g.moveTo(gc.x, gc.y); g.lineTo(p.x, p.y); g.stroke(); g.setLineDash([]); } txt(b.t.toFixed(1) + ' s', p.x + size + 6, p.y + 5, 13, COL.dim); }
      }
    }
  }
  const W = () => IW.world;
  function bracket(x, y, s, col, letter, lw) {
    const c = s * 0.4; g.beginPath();
    for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { g.moveTo(x + sx * s, y + sy * (s - c)); g.lineTo(x + sx * s, y + sy * s); g.lineTo(x + sx * (s - c), y + sy * s); }
    if (col === COL.brass) inked(col, lw || 1.6); else { g.strokeStyle = col; g.lineWidth = lw || 1.6; g.stroke(); } if (letter) txt(letter, x, y - s - 4, 12, col, 'center', true);
  }
  function diamond(x, y, s, col, fill) { g.beginPath(); g.moveTo(x, y - s); g.lineTo(x + s, y); g.lineTo(x, y + s); g.lineTo(x - s, y); g.closePath(); if (s > 5) inked(col, 2); else { g.strokeStyle = col; g.lineWidth = 2; g.stroke(); } if (fill) { g.fillStyle = fill; g.fill(); } }      // (the small ones are the radar's)
  function arrow(e, col, label) {
    g.save(); g.translate(e.x, e.y); g.rotate(e.ang); g.fillStyle = col; g.beginPath(); g.moveTo(10 * k, 0); g.lineTo(-6 * k, -7 * k); g.lineTo(-3 * k, 0); g.lineTo(-6 * k, 7 * k); g.closePath(); if (col === COL.brass) { g.strokeStyle = EDGE; g.lineWidth = 3; g.stroke(); } g.fill(); g.restore();
    if (label) txt(label, e.x - Math.cos(e.ang) * 22 * k, e.y - Math.sin(e.ang) * 22 * k + 4, 12, col, 'center');
  }
  const LETTER = { raider: 'F', fighter: 'F', bomber: 'B', torpedo: 'T', dive: 'D', jet: 'J', scout: 'S', destroyer: 'DD', cruiser: 'CA', carrier: 'CV', tanker: 'AO' };
  // the nearest of a kind: how far and, on a base with several kinds of target, what it is. From far off, or all behind you, they
  // stand close together: a line that would lie over one already there is left out
  const clearOf = (lines, x, y, w) => !lines.some(l => Math.abs(l[1] - y) < 16 * Math.max(1, k) && Math.abs(l[0] - x) < w + l[2]) && lines.push([x, y, w]);
  function name(t, d, p, lines) {
    const s = (t.isGround && d < 4000 ? T(IW.mission.nameOf(t)) + ' ' : '') + fmtD(d), y = p.y + 20 * k, w = s.length * 4 * Math.max(1, k) + 4; if ((IW.touch || !under(p.x, y, w)) && clearOf(lines, p.x, y, w)) txt(s, p.x, y, 12, COL.brass, 'center');
  }
  const under = (x, y, w) => !IW.touch && hidden().some(b => x + w > b[0] && x - w < b[2] && y > b[1] && y - px(11) < b[3]) || words.some(([e, r]) => r.width > 0 && !e.hidden && (e.id !== 'toast' || e.className) && x + w > r.left && x - w < r.right && y + 3 > r.top && y - px(11) < r.bottom);      // (a name that the radio line would cut through is left out: its dot is enough)
  /* a mark under the stick or a button is under a thumb as well: by touch it goes, like one that is off the screen, to the nearest free place on its line, as an arrow */
  const PRESS = ['tStick', 'tThr', 'tFire', 'tBomb', 'tRkt', 'tGear', 'tLand']; let press = null;
  /* on a computer the same goes for a mark behind the radar or one of the panels: they are half clear, and names and rings showed through the figures */
  const hidden = () => { if (!boxes) { shut = null; taken(); } if (!shut) { const r = radarAt(); shut = plates().concat([[r.cx - r.R, r.cy - r.R, r.cx + r.R, r.cy + r.R + 16 * k]]); } return shut; }; let shut = null;
  function pressed(p) {
    if (!IW.touch) return hidden().some(b => p.x > b[0] && p.x < b[2] && p.y > b[1] && p.y < b[3]); if (!press) press = PRESS.map(id => $(id).getBoundingClientRect()).filter(b => b.width);
    const m = 8 * k; return press.some(b => p.x > b.left - m && p.x < b.right + m && p.y > b.top - m && p.y < b.bottom + m);
  }
  // a ring or a landing mark (a place, not something to shoot at) that would lie on your own aircraft stands just over it
  function overMe(p) { const b = own(), x = b && p.x > b[0] && p.x < b[2] && p.y > b[1] && p.y < b[3]; return x ? { x: p.x, y: b[1] - 6 * k, up: true } : p; }
  function markers(P, M) {
    const cam = W().camera.position, objs = new Set(), lines = [];
    // objective markers
    for (const o of M.objs) {
      if (o.state !== 'active' || !o.marker) continue;
      let m = o.marker(); if (!m) continue; if (!Array.isArray(m)) m = [m];
      let near = null, nd = 1e12; for (const t of m) { const d = (t.pos || t).distanceTo(P.pos); if (d < nd) { nd = d; near = t; } }
      const told = target && target.alive && m.includes(target) && proj(target.pos).on;      // your target is one of them and in sight: its own number, under its bracket, is the only one
      for (const t of m) {
        const pos = t.pos ? t.pos : t; if (t.pos) objs.add(t);
        let p = proj(t.isShip ? pos.clone().setY(t.deckY + 6) : pos); const d = pos.distanceTo(P.pos);
        if (p.on && !pressed(p)) { if (!t.pos) p = overMe(p); diamond(p.x, p.y, 7 * k, COL.brass); if (t === near && !told) name(t, d, p.up ? { x: p.x, y: p.y - 30 * k } : p, lines); }
        else if (t === near) { const e = edge(pos, 40 * k); arrow(e, COL.brass, clearOf(lines, e.x - Math.cos(e.ang) * 22 * k, e.y - Math.sin(e.ang) * 22 * k + 4, 28 * Math.max(1, k)) && fmtD(d)); }
      }
    }
    // the leader of a raid on its way in: a second diamond round the first, and the word
    for (const o of new Set(IW.units.planes.map(e => inbound(e) && e.raid))) { const e = o && o.lead(), p = e && proj(e.pos); if (p && p.on && !pressed(p)) { diamond(p.x, p.y, 13 * k, COL.brass); txt(T('LEADER'), p.x, p.y - (o.lead() === target ? 30 : 18) * k, 12, COL.brass, 'center', true); } }
    // aircraft and ships
    for (const e of IW.units.planes) {
      if (e.isPlayer || !e.alive) continue;
      const d = e.pos.distanceTo(cam); const foe = e.team !== 'blue';
      if (d > (foe ? 7000 : 3500) || fled(e)) continue;
      const p = proj(e.pos); if (!p.on || pressed(p)) { if (foe && d < 1200 && e.tgt === P || p.on && e === target) arrow(edge(e.pos, 30 * k), COL.foe, ''); continue; }
      if (foe) { const s = IW.clamp(2600 / d, 6, 18) * k; bracket(p.x, p.y, s, e.lame ? COL.brass : e === target ? COL.foe : 'rgba(255,138,92,.75)', d < 2500 || e === target ? LETTER[e.jet ? 'jet' : e.role === 'fighter' ? 'raider' : e.role] || '' : '', e === target ? 2.2 : 1.4); if (e === target) txt(fmtD(e.pos.distanceTo(P.pos)), p.x, p.y + 26 * k, 12, COL.foe, 'center'); }
      else { g.fillStyle = COL.ally; g.beginPath(); g.arc(p.x, p.y, 3 * k, 0, 7); g.fill(); if (d < 1500 && e.name && !under(p.x, p.y - 8 * k, 26)) txt(T(e.name), p.x, p.y - 8 * k, 11, COL.ally, 'center'); }
    }
    for (const s of IW.units.ships) {
      if (!s.alive) continue; const d = s.pos.distanceTo(cam); if (d < 600 || d > 16000 || objs.has(s)) continue;
      const p = proj(s.pos.clone().setY(s.deckY + 8)); if (!p.on || pressed(p)) continue;
      const foe = s.team !== 'blue'; txt(LETTER[s.kind] || '', p.x, p.y, 12, foe ? COL.foe : COL.ally, 'center', true);
    }
  }
  function panel(x, y, w, h) { g.fillStyle = 'rgba(8,12,16,.42)'; g.fillRect(x, y, w, h); }
  // the aircraft this mission asks you to keep alive (M.ward): a row each with its airframe on a computer, a row of
  // pips beside the compass on a phone. State is written out, never colour alone.
  let wardN = 0; const sore = new Map(), stung = e => { const s = sore.get(e) || [e.hp, -9]; if (e.hp < s[0] - 0.5) s[1] = IW.time; s[0] = e.hp; sore.set(e, s); return IW.time - s[1] < 1.6 && (IW.time * 5 | 0) % 2 === 0; };      // (stung: he has just been hit, and his row says so)
  function wards(M) {
    const L = M.wards, n = L ? L.length : 0; if (n !== wardN) { wardN = n; if (upright()) keepClear(); }      // (upright, the words start under this list)
    if (!n) return;
    const title = T(M.wardTitle || 'Escort').toUpperCase(), need = M.wardNeed ? T(M.wardNeed) : '';
    if (IW.touch) {
      let x0 = Wd / 2 + 170 * k, y = 22 * k; g.font = `600 ${px(11)}px "Barlow Condensed", "Arial Narrow", sans-serif`; const tw = g.measureText(title).width + 8 * k;
      if (upright()) { const r = radarAt(); x0 = r.cx + r.R - tw - L.length * 13 * k + 4 * k; y = r.low - (need ? 23 : 7) * k; }      // under the radar there
      txt(title, x0, y + 4 * k, 11, COL.dim);
      L.forEach((e, i) => {      // (a pip empties from the top as he is hit)
        const up = e.alive && !e.falling, h = up ? Math.max(0, e.hp / e.maxHp) : 0, x = x0 + tw + i * 13 * k; g.fillStyle = 'rgba(228,224,210,.25)'; if ((up || e.arrived) && !e.arrived) g.fillRect(x, y - 7 * k, 9 * k, 13 * k);
        g.fillStyle = e.arrived ? COL.good : !up || stung(e) ? COL.danger : h > 0.5 ? COL.ally : COL.warn; const f = e.arrived ? 1 : Math.max(0.15, h); if (up || e.arrived) g.fillRect(x, y + (6 - 13 * f) * k, 9 * k, 13 * f * k); else g.fillRect(x, y - 1 * k, 9 * k, 2 * k);
      });
      if (need) txt(need, x0 + tw + (upright() ? n * 13 * k - 4 * k : 0), y + 21 * k, 11, COL.ink, upright() ? 'right' : 'left');
      return;
    }
    const x = 22 * k, y0 = Ht * 0.4, w = 176 * k, rh = 20 * k;
    panel(x, y0 - 22 * k, w, 28 * k + (L.length + (need ? 1 : 0)) * rh); if (need) txt(need, x + 10 * k, y0 + 16 * k + n * rh, 12, COL.brass);
    txt(title, x + 10 * k, y0 - 5 * k, 12, COL.brass, 'left', true);
    L.forEach((e, i) => {
      const y = y0 + 16 * k + i * rh, up = e.alive && !e.falling, h = up ? Math.max(0, e.hp / e.maxHp) : 0;
      txt(T(e.name || 'Aircraft'), x + 10 * k, y, 14, e.arrived ? COL.good : up ? COL.ink : COL.dim);
      if (e.arrived) txt(T('LANDED'), x + w - 10 * k, y, 11, COL.good, 'right', true);
      else if (!up) txt(T('LOST'), x + w - 10 * k, y, 11, COL.danger, 'right', true);
      else { const bw = 58 * k, bx = x + w - 10 * k - bw; if (stung(e)) txt(T('HIT'), bx - 6 * k, y, 11, COL.danger, 'right', true); g.fillStyle = 'rgba(228,224,210,.15)'; g.fillRect(bx, y - 8 * k, bw, 6 * k); g.fillStyle = h > 0.5 ? COL.good : h > 0.25 ? COL.warn : COL.danger; g.fillRect(bx, y - 8 * k, bw * h, 6 * k); }
    });
  }
  /* the field or the ship you are holding (M.site): how much of it is left, with a mark at what it is lost under, and on a computer a pip for each of
     its buildings (whole, hit, gone). It turns red for a moment when a load of bombs has landed. By touch: the bar and the figure, where the escort list goes. */
  let siteWas = 1, siteT = 0, siteOn = false;
  function site(M, dt) {
    const S = M.site; if (!!S !== siteOn) { siteOn = !!S; siteWas = 1; siteT = 0; if (upright()) keepClear(); } if (!S) return;
    const v = IW.clamp(S.left(), 0, 1), pc = Math.round(v * 100) + '%'; if (v < siteWas - 0.004) siteT = 2.5; siteWas = v; siteT = Math.max(0, siteT - dt);
    const col = v - S.floor < 0.12 ? COL.danger : v < 0.7 ? COL.warn : COL.good, hot = siteT > 0 && (siteT * 5 | 0) % 2;
    const bar = (x, y, w, h) => { g.fillStyle = 'rgba(228,224,210,.18)'; g.fillRect(x, y, w, h); g.fillStyle = hot ? COL.danger : col; g.fillRect(x, y, w * v, h); if (S.floor) { g.fillStyle = COL.ink; g.fillRect(x + w * S.floor - 0.75, y - 3 * k, 1.5, h + 6 * k); } };
    if (IW.touch) {
      const w = 62 * k, title = T(S.short).toUpperCase(); g.font = `600 ${px(11)}px "Barlow Condensed", "Arial Narrow", sans-serif`; const tw = g.measureText(title).width + 7 * k, pw = g.measureText('100%').width + 6 * k;
      let x = Wd / 2 + 170 * k, y = 22 * k; if (upright()) { const r = radarAt(); x = r.cx + r.R - tw - w - pw; y = r.low - 7 * k; }
      g.fillStyle = 'rgba(8,12,16,.42)'; g.fillRect(x - 5 * k, y - 10 * k, tw + w + pw + 9 * k, 19 * k); txt(title, x, y + 4 * k, 11, COL.ink); bar(x + tw, y - 4 * k, w, 7 * k); txt(pc, x + tw + w + 6 * k, y + 4 * k, 11, hot ? COL.danger : COL.ink, 'left', true); return;
    }
    const x = 22 * k, y0 = Ht * 0.4, w = 176 * k, L = S.parts || [], n = L.length;
    panel(x, y0 - 22 * k, w, (n ? 62 : 44) * k); txt(T(S.title).toUpperCase(), x + 10 * k, y0 - 5 * k, 12, COL.brass, 'left', true); txt(pc, x + w - 10 * k, y0 - 4 * k, 16, hot ? COL.danger : COL.ink, 'right', true);
    bar(x + 10 * k, y0 + 7 * k, w - 20 * k, 7 * k);
    L.forEach((e, i) => { const h = e.alive ? e.hp / e.maxHp : 0, px_ = x + 10 * k + i * 19.8 * k, py = y0 + 24 * k; g.fillStyle = h > 0.85 ? COL.ally : h > 0 ? COL.warn : 'rgba(226,85,62,.75)'; if (h > 0) g.fillRect(px_, py, 14 * k, 8 * k); else g.fillRect(px_, py + 6 * k, 14 * k, 2 * k); });
  }
  /* on a touch screen there is one small panel at the bottom, in the room between the throttle and the bomb button: speed, height, rounds, the airframe. (The
     throttle's bar shows the throttle, and the two weapon buttons carry what is left on them.) Upright it sits above the throttle and those buttons, beside Land
     and Gear, with the last messages over it. The room is measured once and again after a resize. */
  function dash() {
    const tall = upright(), h = 84 * k;
    if (!band) {
      const at = id => $(id).getBoundingClientRect(), a = at('tThr'), b = at('tBomb'); if (a.width && b.width) band = tall ? [at('tGear').right + 6, Wd - 10, Math.min(b.top, a.top - 20) - 6 - h] : [a.right + 4, b.left - 4, a.bottom - h];      // (level with the foot of the throttle: the strip under it is the prompt's)
      if (band) $('feed').style.bottom = tall ? Math.round($('feed').offsetParent.getBoundingClientRect().bottom - band[2] + 8) + 'px' : '';
    }
    const L = band ? band[0] : 0, R = band ? band[1] : Wd, w = Math.min(250 * k, R - L);
    return { x: IW.clamp((Wd - w) / 2, L, Math.max(L, R - w)), w, y: band ? band[2] : Ht - h - 10 * k };
  }
  function strip(P) {
    const D = dash(), { x, y, w } = D, p = 9 * k, top = IW.mission.ceil, alt = height(P), x2 = x + w * 0.36, r = x + w - p, hp = Math.max(0, P.hp) / IW.TUNING.fighter.hp, bw = w - 2 * p; panel(x, y, w, 84 * k);
    txt('km/h', x + p, y + 17 * k, 11, COL.dim); txt(Math.round(dial(P) * 3.6) + '', x + p, y + 44 * k, 28, P.speed < 45 && !P.grounded ? COL.warn : COL.ink, 'left', true);
    txt(T('ALT') + (top ? ' / ' + top : ' m'), x2, y + 17 * k, 11, COL.dim); txt(alt + '', x2, y + 44 * k, 28, alt < 100 && P.vel.y < -10 || top && alt > top - 40 ? COL.warn : COL.ink, 'left', true);
    txt(T('GUNS'), r, y + 17 * k, 11, COL.dim, 'right'); txt(P.ammo + '', r, y + 44 * k, 22, P.ammo < 200 ? COL.warn : COL.ink, 'right', true);
    g.fillStyle = 'rgba(228,224,210,.15)'; g.fillRect(x + p, y + 52 * k, bw, 7 * k); g.fillStyle = hp > 0.5 ? COL.good : hp > 0.25 ? COL.warn : COL.danger; g.fillRect(x + p, y + 52 * k, bw * hp, 7 * k);
    txt(T('AIRFRAME'), x + p, y + 76 * k, 10, COL.dim); txt(T(P.gear > 0.5 ? (P.gear < 1 ? 'GEAR …' : 'GEAR DN') : 'GEAR UP'), r, y + 76 * k, 10, P.gear > 0.5 ? COL.good : COL.dim, 'right');
  }
  // the height over what is under you; while a mission sets a ceiling (M.ceil: the Narrows) the height above the sea, which is what the ceiling is told in, with the ceiling beside it
  const height = P => Math.max(0, Math.round(P.pos.y - (IW.mission.ceil ? 0 : Math.max(0, W().landAt(P.pos.x, P.pos.z)))));
  /* on a ship the speed is told over the deck: she does some 40 km/h herself, and that on the dial of an aircraft standing still
     looks like a fault. In the two seconds after the launch it goes over to the speed through the air. */
  let lead = 0, leadT = 0;
  function dial(P) {
    if (!P.grounded && P.state !== 'rearm') return P.speed - lead * IW.clamp(1 - (IW.time - leadT) / 2, 0, 1);
    const v = P.deck ? P.vel.distanceTo(P.deck.vel) : P.speed; lead = Math.max(0, P.speed - v); leadT = IW.time; return v;
  }
  function instruments(P) {
    if (IW.touch) return strip(P);
    const w = 190 * k, h = 112 * k, x = 22 * k, y = Ht - h - 22 * k, x2 = x + 100 * k; panel(x, y, w, h);
    const top = IW.mission.ceil, sp = Math.round(dial(P) * 3.6), alt = height(P), vs = P.vel.y;
    txt(T('SPD'), x + 10 * k, y + 18 * k, 12, COL.dim); txt(sp + '', x + 10 * k, y + 48 * k, 30, P.speed < 45 && !P.grounded ? COL.warn : COL.ink, 'left', true); txt('km/h', x + 10 * k, y + 62 * k, 11, COL.dim);
    txt(T('ALT') + (top ? ' / ' + top : ''), x2, y + 18 * k, 12, COL.dim); txt(alt + '', x2, y + 48 * k, 30, alt < 100 && vs < -10 || top && alt > top - 40 ? COL.warn : COL.ink, 'left', true); txt('m  ' + (vs >= 0 ? '+' : '') + vs.toFixed(0), x2, y + 62 * k, 11, COL.dim);
    // throttle bar
    const by = y + 74 * k, bw = w - 20 * k; g.fillStyle = 'rgba(228,224,210,.15)'; g.fillRect(x + 10 * k, by, bw, 6 * k); g.fillStyle = COL.brass; g.fillRect(x + 10 * k, by, bw * P.throttle, 6 * k);
    txt(T('THR') + ' ' + Math.round(P.throttle * 100) + '%', x + 10 * k, by + 22 * k, 12, COL.dim);
    txt(T(P.gear > 0.5 ? (P.gear < 1 ? 'GEAR …' : 'GEAR DN') : 'GEAR UP'), x + 76 * k, by + 22 * k, 12, P.gear > 0.5 ? COL.good : COL.dim);
    txt(T('FLP') + ' ' + Math.round(P.flaps * 100), x + 140 * k, by + 22 * k, 12, P.flaps > 0.05 ? COL.good : COL.dim);
    txt(P.gload.toFixed(1) + ' G', x + w - 10 * k, y + 18 * k, 12, P.gload > 6 ? COL.warn : COL.dim, 'right');
  }
  function weapons(P) {
    if (IW.touch) return;      // (on the one panel and the buttons)
    const w = 170 * k, h = 104 * k, x = Wd - w - 22 * k, y = Ht - h - 22 * k;
    panel(x, y, w, h);
    txt(T('GUNS'), x + 10 * k, y + 20 * k, 12, COL.dim); txt(P.ammo + '', x + w - 10 * k, y + 22 * k, 20, P.ammo < 200 ? COL.warn : COL.ink, 'right', true);
    txt(T('BOMBS'), x + 10 * k, y + 42 * k, 12, COL.dim); for (let i = 0; i < P.loadout.bombs; i++) { g.fillStyle = i < P.bombs ? COL.ink : 'rgba(228,224,210,.2)'; g.beginPath(); g.ellipse(x + w - 16 * k - i * 16 * k, y + 37 * k, 5 * k, 3.5 * k, 0, 0, 7); g.fill(); }
    txt(T('ROCKETS'), x + 10 * k, y + 62 * k, 12, COL.dim); txt(P.rockets + '/' + P.loadout.rockets, x + w - 10 * k, y + 63 * k, 15, COL.ink, 'right', true);
    // airframe
    const hp = Math.max(0, P.hp) / IW.TUNING.fighter.hp, bw = w - 20 * k, by = y + 76 * k;
    g.fillStyle = 'rgba(228,224,210,.15)'; g.fillRect(x + 10 * k, by, bw, 7 * k); g.fillStyle = hp > 0.5 ? COL.good : hp > 0.25 ? COL.warn : COL.danger; g.fillRect(x + 10 * k, by, bw * hp, 7 * k);
    txt(T('AIRFRAME'), x + 10 * k, by + 19 * k, 10, COL.dim);
  }
  function compass(P) {
    const w8 = document.documentElement.lang === 'es' ? 'O' : 'W';      // west
    const f = P.fwd(), hd = ((Math.atan2(f.x, f.z) / deg) % 360 + 360) % 360;   // 0 = north (+Z), 90 = west (+X) in this world
    const heading = (360 - hd) % 360, cx = Wd / 2, y = 22 * k + (IW.touch ? 0 : 0), w = 300 * k;
    g.save(); g.beginPath(); g.rect(cx - w / 2, y - 14 * k, w, 38 * k); g.clip();
    // a dark strip behind it, like the panels', fading out at both ends: on a bright sky the pale figures could not be read
    const strip = g.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0), DK = 'rgba(8,12,16,'; strip.addColorStop(0, DK + '0)'); strip.addColorStop(0.2, DK + '.42)'); strip.addColorStop(0.8, DK + '.42)'); strip.addColorStop(1, DK + '0)'); g.fillStyle = strip; g.fillRect(cx - w / 2, y - 14 * k, w, 38 * k);
    for (let a = -60; a <= 60; a += 5) {
      const v = Math.round(heading / 5) * 5 + a, dx = (v - heading) * w / 120, x = cx + dx, m = ((v % 360) + 360) % 360;
      g.strokeStyle = COL.dim; g.lineWidth = 1; g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + (m % 15 === 0 ? 9 : 5) * k); g.stroke();
      if (m % 45 === 0) txt({ 0: 'N', 45: 'NE', 90: 'E', 135: 'SE', 180: 'S', 225: 'S' + w8, 270: w8, 315: 'N' + w8 }[m], x, y + 22 * k, 13, m % 90 ? COL.dim : COL.ink, 'center', true);
      else if (m % 15 === 0) txt(String(m).padStart(3, '0'), x, y + 21 * k, 10, COL.dim, 'center');
    }
    g.restore();
    g.fillStyle = COL.brass; g.beginPath(); g.moveTo(cx, y + 11 * k); g.lineTo(cx - 5 * k, y + 17 * k); g.lineTo(cx + 5 * k, y + 17 * k); g.fill();
    txt(String(Math.round(heading) % 360).padStart(3, '0'), cx, y - 2 * k, 13, COL.ink, 'center', true);
  }
  H.heading = function (v) { return ((360 - Math.atan2(v.x, v.z) / deg) % 360 + 360) % 360; };
  // where the radar is: beside the Pause button on a phone, under it when the phone is upright. low: where it and what hangs under it end
  let pauseX = 0;      // where the Pause button begins, which keeps off a notch
  function radarAt() {
    if (IW.touch && !pauseX) pauseX = $('tPause').getBoundingClientRect().left;
    const R = 66 * k; if (!upright()) return { R, cx: IW.touch ? (pauseX || Wd - 56) - 8 - R : Wd - R - 22 * k, cy: R + 62 * k, low: 0 };
    const cy = $('tPause').getBoundingClientRect().bottom + 6 + R, L = IW.mission.wards; return { R, cx: Wd - R - 14, cy, low: cy + R + (L && L.length ? IW.mission.wardNeed ? 50 : 34 : IW.mission.site ? 34 : 16) * k };
  }
  function radar(P) {
    const { R, cx, cy } = radarAt(), range = 7000;
    g.fillStyle = 'rgba(8,12,16,.45)'; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.strokeStyle = 'rgba(228,224,210,.25)'; g.lineWidth = 1; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.arc(cx, cy, R / 2, 0, 7); g.stroke();
    const f = P.fwd(), yaw = Math.atan2(f.x, f.z);
    const map = p => { const dx = p.x - P.pos.x, dz = p.z - P.pos.z, c = Math.cos(yaw), s = Math.sin(yaw); const lx = dx * c - dz * s, lz = dx * s + dz * c; const d = Math.hypot(lx, lz); const kk = Math.min(1, d / range) * R / Math.max(1, d); return [cx - lx * kk, cy - lz * kk, d > range]; };
    // islands at their true place and size, cut off at the rim (a big island beyond range shows only the shore that is inside it)
    g.save(); g.beginPath(); g.arc(cx, cy, R, 0, 7); g.clip(); g.fillStyle = 'rgba(160,170,120,.35)';
    { const c = Math.cos(yaw), s = Math.sin(yaw), q = R / range; for (const I of W().islands) { const dx = I.x - P.pos.x, dz = I.z - P.pos.z, r = I.r * q; if (Math.hypot(dx, dz) * q > R + r) continue; g.beginPath(); g.arc(cx - (dx * c - dz * s) * q, cy - (dx * s + dz * c) * q, Math.max(2, r), 0, 7); g.fill(); } }
    g.restore();
    for (const s of IW.units.ships) { if (!s.alive) continue; const [x, y, out] = map(s.pos); g.fillStyle = s.team === 'blue' ? COL.ally : COL.foe; g.globalAlpha = out ? 0.5 : 1; g.fillRect(x - 3 * k, y - 2 * k, 6 * k, 4 * k); g.globalAlpha = 1; }
    for (const e of IW.units.planes) { if (e.isPlayer || !e.alive) continue; const [x, y, out] = map(e.pos); if (out) continue; g.fillStyle = e.team === 'blue' ? COL.ally : COL.foe; g.beginPath(); if (e.team === 'blue') g.arc(x, y, 2.2 * k, 0, 7); else { g.moveTo(x, y - 3 * k); g.lineTo(x + 3 * k, y + 3 * k); g.lineTo(x - 3 * k, y + 3 * k); } g.fill(); }
    for (const o of IW.mission.objs) { if (o.state !== 'active' || !o.marker) continue; let m = o.marker(); if (!m) continue; if (!Array.isArray(m)) m = [m]; for (const t of m) { const [x, y] = map(t.pos || t); diamond(x, y, 3.5 * k, COL.brass); } }
    g.fillStyle = COL.ink; g.beginPath(); g.moveTo(cx, cy - 5 * k); g.lineTo(cx + 4 * k, cy + 4 * k); g.lineTo(cx - 4 * k, cy + 4 * k); g.fill();
    shadow(true); txt('7 km', cx, cy + R + 14 * k, 10, COL.ink, 'center'); shadow(false);
  }
  // landing aid: glide slope and line-up dots when you come in behind a friendly deck with the gear down
  function landing(P) {
    if (P.gear < 0.5 || P.grounded || P.state !== 'fly') return;
    for (const d of IW.units.decks()) {
      const l = d.toLocal(P.pos), td = d.touchdown(); const dz = td.z - l.z; if (dz < 100 || dz > 4000 || Math.abs(l.x) > 600) continue;
      const want = d.y + 2 + dz * Math.tan(3.5 * deg), err = (l.y - want) / Math.max(10, dz * 0.04), lat = l.x / Math.max(10, dz * 0.04);
      const s = 48 * k, b = IW.touch && dash();      // on a phone it stands on the panels, at the left, clear of the buttons and the words
      const cx = b ? (upright() ? 14 + s + 12 * k : (band ? band[0] : 0) + s + 6) : Wd / 2 + 150 * k, cy = b ? b.y - s - 24 * k : Ht / 2;
      g.strokeStyle = 'rgba(228,224,210,.4)'; g.lineWidth = 1; g.strokeRect(cx - s, cy - s, s * 2, s * 2); g.beginPath(); g.moveTo(cx - s, cy); g.lineTo(cx + s, cy); g.moveTo(cx, cy - s); g.lineTo(cx, cy + s); g.stroke();
      const ey = cy + IW.clamp(err, -1, 1) * s, ex = cx - IW.clamp(lat, -1, 1) * s;
      const good = Math.abs(err) < 0.25 && Math.abs(lat) < 0.25;
      g.fillStyle = good ? COL.good : COL.warn; g.beginPath(); g.arc(ex, ey, 5 * k, 0, 7); g.fill();
      txt(T(err > 0.3 ? 'HIGH' : err < -0.3 ? 'LOW' : 'ON SLOPE'), cx, cy + s + 16 * k, 12, good ? COL.good : COL.warn, 'center', true);
      const rel = P.vel.clone().sub(d.vel).length() * 3.6; txt(Math.round(rel) + ' km/h', cx, cy - s - 6 * k, 12, rel > 220 ? COL.warn : COL.ink, 'center');
      break;
    }
  }
  function warnings(P) {
    const msgs = [];
    if (P.stalled) msgs.push(['STALL', COL.danger]);
    if (P.pullUp()) msgs.push(['PULL UP', COL.danger]);
    if (P.alive && P.hp < 30) msgs.push(['DAMAGED', COL.warn]);
    if (P.alive && IW.mission.alert) msgs.push([IW.mission.alert, COL.warn]);      // a mission's own warning (the radar ceiling in the Narrows)
    else if (P.alive && IW.mission.far) msgs.push(['RETURN TO THE FIGHT', COL.warn]);
    const top = () => Math.max(Ht * 0.36, clearY + 2 + px(22)), step = Math.max(24 * k, px(22) + 3), t = $('toast');   // under the radio line and what hangs below it, on a short screen
    if (IW.touch) {      // a phone held sideways has little room above the gun sight (upright they go on below it): if the words would reach it, the message makes way, then DAMAGED does until there is room, which the airframe bar shows as well
      const over = () => !upright() && msgs.length && top() + (msgs.length - 1) * step > sightY() - 11 * k - 4;
      if (t.className === 'on' && over()) { t.className = 'on give'; keepClear(); } else if (t.className === 'on give' && !msgs.length) { t.className = 'on'; keepClear(); }
      const hurt = msgs.findIndex(m => m[0] === 'DAMAGED'); if (hurt >= 0 && over()) msgs.splice(hurt, 1);
    }
    const y0 = past(top() - px(22), (msgs.length - 1) * step + px(22)) + px(22), hid = IW.touch && sight && Math.abs(sight.x - Wd / 2) < 80 * k && sight.y > y0 - px(22) - 11 * k && sight.y < y0 + (msgs.length - 1) * step + 11 * k; if (hid) g.globalAlpha = 0.3;
    msgs.forEach(([m, c], i) => { if ((IW.time * 3 | 0) % 2 || m !== 'STALL') txt(T(m), Wd / 2, y0 + i * step, 22, c, 'center', true); }); g.globalAlpha = 1;
  }
  let rearmBar = false;
  let asked = '';
  function prompt(key, text, bar) {
    const e = $('prompt'), say = text ? key + '|' + T(text) + '|' + (bar == null ? '' : Math.round(bar * 100)) : ''; if (say === asked && e.hidden === !text) return; asked = say;      // (written only when it changes, not every frame)
    if (!text) { e.hidden = true; return; }
    e.hidden = false; $('promptKey').hidden = !key; $('promptKey').textContent = key || ''; $('promptTx').textContent = T(text);
    $('promptBar').hidden = bar == null; if (bar != null) $('promptBar').firstChild.style.width = Math.round(bar * 100) + '%';
  }
  let upOnce = false;      // the wheels have been up since the last take-off
  function prompts(P) {
    const touch = IW.touch; H.rearms = false;
    if (P.state === 'rearm') return prompt(null, 'Refuel, rearm, repair', P.rearmT / IW.TUNING.rearm);
    if (P.state === 'autoland') return prompt(touch ? '' : 'L', touch ? 'Landing for you. Tap Land to take over' : 'Landing for you. Press to take over');
    // (how fast she rolls over the deck: the ship itself does 12 m/s)
    if (P.grounded && !P.landed && P.throttle < 0.9 && P.speed - (P.deck ? P.deck.vel.length() : 0) < 6) return prompt(touch ? '' : 'W', touch ? 'Push the throttle bar up to launch' : 'Full throttle to launch');
    if (P.grounded && P.landed && !P.arrest && P.deck && P.deck.wires && P.speed > 34 && P.deck.toLocal(P.pos).z > P.deck.wires[1]) return prompt(null, 'Missed the wires: full throttle, go round');
    if (P.grounded && P.landed && !P.arrest && P.deck && !P.deck.wires && P.speed > 2 && P.throttle > 0.03) return prompt(touch ? '' : 'S', touch ? 'Pull the throttle bar all the way down to brake' : 'Hold to close the throttle and brake');
    if (P.grounded && P.speed > 20 && P.speed < 40) return prompt(null, 'Keep her straight…');
    const home = IW.mission.objs.some(o => o.id === 'land' && o.state === 'active'), raise = () => prompt(touch ? '' : 'G', touch ? 'Tap Gear to raise it' : 'Raise the gear');
    if (P.grounded) { if (!P.landed) upOnce = false; } else if (P.gear < 0.5) upOnce = true;
    if (P.launched && !home && !P.low()) return raise();      // just off the deck: the wheels first, never the way straight back down
    const d = P.state === 'fly' && P.canAutoland();
    if (d && d !== 'enemy' && !P.launched && P.ammo <= 0 && !P.bombs && P.gearWant < 0.5 && !home) { H.rearms = true; return toastT > 0 && told === P.REARM ? prompt(null) : prompt(touch ? '' : 'L', touch ? 'Out of rounds: hold Land to land and rearm' : 'Out of rounds: hold to land and rearm'); }      // (first the message in the middle, then this until you do it: never both at once)
    if (d && d !== 'enemy' && (P.gear > 0.5 && !P.launched && upOnce || home)) return prompt(touch ? '' : 'L', T(touch ? 'Hold Land to auto-land on {deck}' : 'Hold to auto-land on {deck}', { deck: T(d.name || 'the deck') }));
    if (!P.grounded && P.gear > 0.9 && (P.pos.y > 150 || !upOnce && !P.launched) && !home) return raise();
    if (rocketTime(P)) return prompt(touch ? '' : 'R', touch ? 'Rockets: tap Rkt when the two small arrows turn gold' : 'Rockets: fire when the two small arrows turn gold');
    prompt(null);
  }
  // rockets are taught where they first matter: in Dawn Strike (def.teach), until it has been won once, with an enemy ship close in
  // front of you, until you fire one
  function rocketTime(P) {
    const M = IW.mission; if (!M.def || M.def.teach !== 'rockets' || !P.rockets || M.stats.rockets || (IW.save.missions[M.def.id] || {}).done) return false;
    const f = P.fwd(); return IW.units.ships.some(s => { if (!s.alive || s.team === 'blue') return false; const d = s.pos.distanceTo(P.pos); return d > 250 && d < 1500 && s.pos.clone().sub(P.pos).dot(f) > d * 0.9; });
  }
})();
