/* WWII: Frontline: cutscenes. Each mission opens with a short film of how you came to be standing where it starts
   (story.js holds the films and the words; this file plays them). A film is a list of shots, played in the mission's own
   world with the game's own figures, props and effects, between two black bars, with the narrator's lines under the
   picture and the place and time over it. The last shot ends at your own eyes, so the film hands over to play without a cut.

   A shot: { t: seconds,
     cam: [x, y, z, x2, y2, z2]     where the camera is, and where it drifts to by the end (the second three are optional)
     look: [x, y, z, x2, y2, z2]    what it looks at, the same way
     fov: degrees or [from, to]; roll: [from, to] radians; ease: true to ease in and out (a move that arrives), else a steady drift
     toPlayer: true                 the move ends at the player's eyes at the start point, looking the way he faces
     map: {...}                     not the world but the campaign map, drawn on a canvas (drawMap below)
     slug: 'place and time'         typed out in the top bar
     cap: 'line' or [[at, 'line', 'who'], ...]      what is said, and when (seconds into the shot); who: a speaker's name, or none for the narrator
     squad: true to show the men who start the mission beside you (hidden until then)
     fadeIn, fadeOut: seconds from and to black; black: true for no picture at all (a hit, a pause)
     on(S, shot), tick(S, k, dt, t), off(S)       the shot's own script: S is the stage (below), k how far through it is (0 to 1), t seconds into it }
   The stage gives a shot what it needs and takes all of it away when the film ends or is skipped:
     S.actor(kind, x, z, h, o)      a figure ('f' ours, 'r' and 's' theirs, 'c' Marcel), standing; o.crouch
     S.go(a, [[x, z], ...], speed, o)     send him along those points (the last one found by the path grid); o.face, o.crouch at the end
     S.prop(fn(builder), o)         a thing built from parts, a group to move; S.add(object3d) for anything else
     S.sfx(name, opts), S.loop(name) (a running sound: {set(x, y, z, vol, rate)}), S.v: the film's own notes
   Skip: the Skip button, or one press of Space or Enter (an owner's wish, 25 December 2026; it took two before). It goes
   to one plain slide with the three things that matter (MO.story.briefs in story.js: what happened, why it matters, what
   to do), and Space, Enter, a click or the button again starts the mission. The slide waits for you. A film plays by itself the first time a mission is started (the save remembers: seen), and again from the
   Story screen; ?cine plays it every time and ?nocine never (the tests use that). */
(function () {
  'use strict';
  const MO = window.MO, C = MO.cine = { on: false, films: {} }, PI = Math.PI;
  const $ = (id) => document.getElementById(id), lerp = MO.lerp;
  let film = null, src = null, si = -1, st = 0, done = null, S = null, el = null, capKey = '', slideT = -1, fov0 = 74, mapK = -1, lockSeen = false, far0 = -1;

  // ---------------------------------------------------------------------------------------------------- the stage
  class Stage {
    constructor() { this.actors = []; this.things = []; this.loops = []; this.v = {}; }
    actor(kind, x, z, h, o) { const a = MO.enemies.actor(kind, x, z); a.h = h || 0; a.cine = { pts: null, i: 0, sp: 0, face: h || 0, crouch: !!(o && o.crouch) }; a.y = MO.phys.floor(x, 0, z, 0.2); this.actors.push(a); MO.enemies.drive(a, 0.016, x, z, 0, a.h, false, a.cine.crouch, 0); return a; }
    go(a, pts, sp, o) { o = o || {}; const out = []; let x = a.x, z = a.z;
      for (const p of pts) { const w = o.straight ? null : MO.phys.path(x, z, p[0], p[1]); if (w && w.length) for (const q of w) out.push([q.x, q.z]); out.push(p); x = p[0]; z = p[1]; }
      a.cine.pts = out; a.cine.i = 0; a.cine.sp = sp || 1.6; a.cine.endFace = o.face; a.cine.endCrouch = o.crouch; if (o.crouch === false) a.cine.crouch = false; return a; }
    prop(fn, o) { const PR = MO.props, keep = ['lights', 'fires', 'burning', 'scorch', 'wear', 'craters', 'dry'].map((k) => [k, PR[k] ? PR[k].length : 0]);
      const g = new THREE.Group(), b = new MO.Builder(); fn(b); b.build(g, Object.assign({ dynamic: true, ao: false, receive: false }, o || {}));
      for (const q of keep) if (PR[q[0]]) PR[q[0]].length = q[1];      // (a prop builder may list a lamp or a fire for the level: the film's copy is not the level's)
      MO.R.scene.add(g); this.things.push(g); return g; }
    add(o) { MO.R.scene.add(o); this.things.push(o); return o; }
    sfx(name, o) { if (MO.audio && MO.audio.ready) MO.audio.play(name, o || {}); }
    loop(name) { const A = MO.audio; if (!A || !A.ready || !A.loop) return { set() {}, stop() {} }; let l = null; try { l = A.loop(name); } catch (e) {} if (!l) return { set() {}, stop() {} }; this.loops.push(l); return l; }
    step(dt) { const EN = MO.enemies;
      for (const a of this.actors) { MO.enemies.bandSize(a); const c = a.cine; let tx = a.x, tz = a.z, sp = 0, face = c.face;
        if (c.pts && c.i < c.pts.length) { const p = c.pts[c.i]; tx = p[0]; tz = p[1]; const d = Math.hypot(tx - a.x, tz - a.z); if (d < 0.35) { c.i++; if (c.i >= c.pts.length) { if (c.endFace !== undefined) c.face = c.endFace; if (c.endCrouch !== undefined) c.crouch = c.endCrouch; } } else { sp = c.sp; face = Math.atan2(tx - a.x, tz - a.z); c.face = face; } }
        EN.drive(a, dt, tx, tz, sp, face, false, c.crouch && sp < 0.1, 0); }
      for (const f of MO.squad.list) if (f.alive && f.group && f.group.visible) { EN.bandSize(f); EN.drive(f, dt, f.x, f.z, 0, f.h, false, false, 0); } }
    drop(list) { for (const a of list) { const i = this.actors.indexOf(a); if (i >= 0) { this.actors.splice(i, 1); try { a.remove(); } catch (e) {} } } }
    squad(on) { for (const f of MO.squad.list) if (f.group) f.group.visible = on; }      // the men who start the mission beside you: out of the picture until a shot wants them
    clear() { this.squad(true); for (const a of this.actors) { try { a.remove(); } catch (e) {} } this.actors.length = 0;
      for (const g of this.things) { MO.R.scene.remove(g); g.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.userData && o.userData.ownMat && o.material) o.material.dispose(); }); } this.things.length = 0;
      for (const l of this.loops) { try { l.stop(); } catch (e) {} } this.loops.length = 0; }
  }

  // ---------------------------------------------------------------------------------------------------- the page's part
  function dom() {
    if (el) return el;
    el = { box: $('cine'), cap: $('c-cap'), who: $('c-who'), txt: $('c-txt'), slug: $('c-slug'), skip: $('c-skip'), black: $('c-black'), map: $('c-map'), brief: $('c-brief'), bk: $('c-bk'), bt: $('c-bt'), bl: $('c-bl') };
    el.skip.addEventListener('click', (e) => { e.preventDefault(); if (C.on) C.skip(); });
    addEventListener('keydown', (e) => { if (!C.on) return; if (e.code !== 'Space' && e.code !== 'Enter') return; e.preventDefault();
      if (!e.repeat) C.skip(); });      // (a key held down is one press: it must not run on through the slide)
    addEventListener('mousedown', (e) => { if (C.on && slideT >= 0 && !MO.touch && e.button === 0 && !el.skip.contains(e.target)) C.skip(); });      // (the mouse is held by the game, so it cannot reach the button; after the canvas's own listener, so the click is not also a shot)
    return el;
  }
  function caption(who, text) { const k = who + '|' + text; if (k === capKey) return; capKey = k;
    if (!text) { el.cap.classList.remove('on'); return; }
    el.who.textContent = who ? MO.T(who) : ''; el.who.hidden = !who; el.txt.textContent = MO.T(text); el.cap.classList.remove('on'); void el.cap.offsetWidth; el.cap.classList.add('on'); }
  function slug(text) { el.slug.textContent = text ? MO.T(text) : ''; el.slug.classList.remove('on'); if (text) { void el.slug.offsetWidth; el.slug.classList.add('on'); } }

  // ---------------------------------------------------------------------------------------------------- the campaign map
  /* A map table: a dark sheet with a grid, a coast (the sea hatched), rivers, the places of the campaign, and a route that
     draws itself from where you were to where you are going. m: { sheet: one of SHEETS, from, to (place ids or [x, y]),
     done: [ids already behind you], title, note }. Positions are fractions of the sheet (x across, y down). */
  const SHEETS = {
    channel: { coast: [[[0, 0.2], [0.12, 0.17], [0.22, 0.22], [0.36, 0.16], [0.5, 0.2], [0.62, 0.15], [0.78, 0.2], [1, 0.14]], [[0, 0.7], [0.14, 0.66], [0.2, 0.56], [0.27, 0.6], [0.3, 0.7], [0.44, 0.73], [0.6, 0.69], [0.74, 0.72], [0.86, 0.66], [1, 0.7]]], seaY: [0.2, 0.68],
      names: [[0.62, 0.09, 'ENGLAND'], [0.3, 0.42, 'THE CHANNEL'], [0.2, 0.9, 'NORMANDY']], rivers: [],
      places: { airfield: [0.3, 0.1, 'Airfield'], coast: [0.52, 0.66, ''], nightdrop: [0.58, 0.82, 'The hamlet'], dz: [0.74, 0.86, 'Drop zone'] } },
    normandy: { coast: [[[0, 0.2], [0.1, 0.17], [0.22, 0.21], [0.34, 0.15], [0.5, 0.18], [0.64, 0.13], [0.8, 0.17], [0.9, 0.11], [1, 0.14]]], seaY: [0, 0.16],
      names: [[0.2, 0.08, 'THE CHANNEL'], [0.14, 0.9, 'NORMANDY']], rivers: [[[0.4, 0.17], [0.43, 0.3], [0.4, 0.42], [0.45, 0.55], [0.42, 0.7], [0.47, 0.84], [0.44, 1]], [[0.45, 0.55], [0.56, 0.6], [0.66, 0.57], [0.8, 0.62], [1, 0.58]]],
      places: { nightdrop: [0.27, 0.4, 'The hamlet'], bridge: [0.41, 0.46, 'The bridge'], railyard: [0.6, 0.66, 'Rail yard'], clocktower: [0.73, 0.5, 'Market town'], battery: [0.78, 0.2, 'The battery'], sea: [0.9, 0.06, ''],
        crossroads: [0.56, 0.4, 'Les Quatre-Chemins'], chateau: [0.67, 0.84, 'Château de Mérival'], beach: [0.5, 0.21, 'The beaches'] } },
    ardennes: { coast: [], seaY: null, forest: true, front: [[0.62, 0], [0.56, 0.16], [0.63, 0.3], [0.5, 0.44], [0.55, 0.6], [0.44, 0.76], [0.5, 1]],
      names: [[0.2, 0.1, 'BELGIUM'], [0.24, 0.9, 'THE ARDENNES']], rivers: [[[0, 0.36], [0.16, 0.4], [0.3, 0.34], [0.42, 0.4], [0.52, 0.36]]],
      places: { lines: [0.3, 0.56, 'Our lines'], radiomast: [0.72, 0.42, 'Signals compound'], guns: [0.86, 0.66, 'Their guns'] } }
  };
  const INK = '232,227,214', BRASS = '217,173,78', DANGER = '224,80,58';
  function drawMap(m, k, time) {
    const cv = el.map, dpr = Math.min(window.devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    const g = cv.getContext('2d'), sh = SHEETS[m.sheet], cb = H * (H <= 460 ? 0.09 : 0.11), u0 = Math.max(1, Math.min(W * 0.84, H) / 900), head = 62 * u0, foot = 64,      // (the sheet sits between the heading above it and the caption under it, inside the two black bars)
      s = Math.max(120, Math.min(W * 0.84, (H - 2 * cb - head - foot) / 0.62)), ox = (W - s) / 2, oy = cb + head + Math.max(0, (H - 2 * cb - head - foot - s * 0.62) / 2), X = (x) => ox + x * s, Y = (y) => oy + y * s * 0.62, u = Math.max(1, s / 900);
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#07090b'; g.fillRect(0, 0, W, H);
    const gr = g.createRadialGradient(W / 2, H / 2, s * 0.1, W / 2, H / 2, s * 0.75); gr.addColorStop(0, 'rgba(40,46,44,.55)'); gr.addColorStop(1, 'rgba(7,9,11,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    g.lineWidth = 1; g.strokeStyle = 'rgba(' + INK + ',.06)'; g.beginPath(); for (let i = 0; i <= 20; i++) { g.moveTo(X(i / 20), Y(0)); g.lineTo(X(i / 20), Y(1)); } for (let j = 0; j <= 12; j++) { g.moveTo(X(0), Y(j / 12)); g.lineTo(X(1), Y(j / 12)); } g.stroke();
    const line = (pts, n) => { g.beginPath(); pts.forEach((p, i) => { if (n !== undefined && i > n) return; if (i) g.lineTo(X(p[0]), Y(p[1])); else g.moveTo(X(p[0]), Y(p[1])); }); };
    // the sea: short strokes between the shores (or above the one shore)
    if (sh.seaY) { g.strokeStyle = 'rgba(' + INK + ',.1)'; g.beginPath(); const shore = (c, x) => { for (let i = 0; i < c.length - 1; i++) if (x >= c[i][0] && x <= c[i + 1][0]) return lerp(c[i][1], c[i + 1][1], (x - c[i][0]) / (c[i + 1][0] - c[i][0])); return c[0][1]; };
      for (let i = 0; i < 46; i++) for (let j = 0; j < 30; j++) { const x = (i + 0.5 * (j % 2)) / 46, y = j / 30, a = sh.coast.length > 1 ? shore(sh.coast[0], x) + 0.02 : 0, b = shore(sh.coast[sh.coast.length - 1], x) - 0.02; if (y > a && y < b) { g.moveTo(X(x), Y(y)); g.lineTo(X(x + 0.011), Y(y)); } } g.stroke(); }
    if (sh.forest) { g.fillStyle = 'rgba(' + INK + ',.09)'; for (let i = 0; i < 520; i++) { const x = MO.hash2(i, 7), y = MO.hash2(i, 31), r = (1.4 + MO.hash2(i, 53) * 1.8) * u; if (MO.vnoise(x * 5, y * 5) > 0.42) { g.beginPath(); g.moveTo(X(x), Y(y) - r * 1.6); g.lineTo(X(x) - r, Y(y) + r); g.lineTo(X(x) + r, Y(y) + r); g.fill(); } } }
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.strokeStyle = 'rgba(' + INK + ',.75)'; g.lineWidth = 2 * u; for (const c of sh.coast) { line(c); g.stroke(); }
    g.strokeStyle = 'rgba(120,150,170,.5)'; g.lineWidth = 1.4 * u; for (const r of sh.rivers) { line(r); g.stroke(); }
    if (sh.front) { g.strokeStyle = 'rgba(' + DANGER + ',.7)'; g.lineWidth = 2.2 * u; g.setLineDash([10 * u, 7 * u]); line(sh.front); g.stroke(); g.setLineDash([]); }
    g.textAlign = 'center'; g.fillStyle = 'rgba(' + INK + ',.22)'; g.font = '600 ' + Math.round(15 * u) + 'px Oswald, "Arial Narrow", sans-serif';
    for (const n of sh.names) { const t = MO.T(n[2]).split('').join('  '); g.fillText(t, X(n[0]), Y(n[1])); }
    // the places: a diamond each, filled if it is behind you
    const P = (id) => (Array.isArray(id) ? id : sh.places[id]), doneIds = m.done || [];
    g.font = '500 ' + Math.round(13 * u) + 'px "Barlow Condensed", "Arial Narrow", sans-serif';
    for (const id in sh.places) { const p = sh.places[id]; if (!p[2]) continue; const x = X(p[0]), y = Y(p[1]), r = 5 * u, was = doneIds.indexOf(id) >= 0, now = id === m.to, shown = was || now || id === m.from || (m.show || []).indexOf(id) >= 0; if (!shown) continue;
      g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath();
      g.fillStyle = 'rgba(' + (was ? INK + ',.75' : '7,9,11,1') + ')'; g.fill(); g.lineWidth = 1.5 * u; g.strokeStyle = 'rgba(' + (now ? BRASS : INK) + ',.9)'; g.stroke();
      g.fillStyle = 'rgba(' + (now ? BRASS + ',1' : INK + ',.7') + ')'; g.fillText(MO.T(p[2]), x, y + r + 15 * u); }
    // the route: drawn from one to the other as the shot goes on, a head on its end; a mark where something happened on the way
    const a = P(m.from), b = P(m.to), via = (m.via || []).map(P), pts = [a].concat(via, [b]), kk = MO.smoother(MO.sat((k - 0.12) / 0.62));
    if (a && b) { let L = 0; const seg = []; for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(X(pts[i + 1][0]) - X(pts[i][0]), Y(pts[i + 1][1]) - Y(pts[i][1])); seg.push(d); L += d; }
      let left = L * kk, hx = X(a[0]), hy = Y(a[1]), ang = 0; g.strokeStyle = 'rgba(' + BRASS + ',.95)'; g.lineWidth = 2.4 * u; g.setLineDash([9 * u, 6 * u]); g.beginPath(); g.moveTo(hx, hy);
      for (let i = 0; i < seg.length && left > 0; i++) { const f = Math.min(1, left / seg[i]), x0 = X(pts[i][0]), y0 = Y(pts[i][1]), x1 = X(pts[i + 1][0]), y1 = Y(pts[i + 1][1]); hx = lerp(x0, x1, f); hy = lerp(y0, y1, f); ang = Math.atan2(y1 - y0, x1 - x0); g.lineTo(hx, hy); left -= seg[i]; }
      g.stroke(); g.setLineDash([]);
      if (kk > 0.01) { g.save(); g.translate(hx, hy); g.rotate(ang); g.fillStyle = 'rgba(' + BRASS + ',1)'; g.beginPath(); g.moveTo(9 * u, 0); g.lineTo(-6 * u, -6 * u); g.lineTo(-2 * u, 0); g.lineTo(-6 * u, 6 * u); g.closePath(); g.fill(); g.restore(); }
      if (kk >= 0.999) { const pu = 0.5 + 0.5 * Math.sin(time * 5); g.strokeStyle = 'rgba(' + BRASS + ',' + (0.25 + 0.5 * pu) + ')'; g.lineWidth = 1.5 * u; g.beginPath(); g.arc(X(b[0]), Y(b[1]), (11 + 5 * pu) * u, 0, PI * 2); g.stroke(); }
      if (m.mark) { const q = P(m.mark[0]), on = kk >= m.mark[1]; if (on) { const x = X(q[0]), y = Y(q[1]); g.strokeStyle = 'rgba(' + DANGER + ',.95)'; g.lineWidth = 2 * u; g.beginPath(); for (let i = 0; i < 8; i++) { const an = i / 8 * PI * 2, r0 = 5 * u, r1 = (i % 2 ? 10 : 14) * u; g.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); g.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); } g.stroke();
        g.fillStyle = 'rgba(' + DANGER + ',1)'; g.textAlign = 'left'; g.fillText(MO.T(m.mark[2]), x + 20 * u, y + 4 * u); g.textAlign = 'center'; } } }
    // the sheet's heading, over its top left corner: what this leg is
    g.textAlign = 'left'; g.fillStyle = 'rgba(' + BRASS + ',1)'; g.font = '500 ' + Math.round(12 * u) + 'px Oswald, "Arial Narrow", sans-serif'; if (m.kicker) g.fillText(MO.T(m.kicker).toUpperCase().split('').join(' '), X(0), Y(0) - 44 * u);
    g.fillStyle = 'rgba(' + INK + ',.95)'; if (m.title) { const tt = MO.T(m.title).toUpperCase(); let fs = Math.round(30 * u); g.font = fs + 'px "Black Ops One", Impact, sans-serif'; const tw = g.measureText(tt).width, room = W - X(0) - 12; if (tw > room) { fs = Math.max(14, Math.floor(fs * room / tw)); g.font = fs + 'px "Black Ops One", Impact, sans-serif'; } g.fillText(tt, X(0), Y(0) - 12 * u); }
  }

  // ---------------------------------------------------------------------------------------------------- playing a film
  C.film = (id, f) => { C.films[id] = f; };
  /* should this mission's film play by itself now? (the first time it is started; force: asked for from the Story screen) */
  C.wanted = (def, force) => { const f = C.films[def.id]; if (!f) return null; if (force) return f; if (MO.params.has('nocine')) return null; return MO.params.has('cine') || !(MO.save.seen && MO.save.seen[def.id]) ? f : null; };
  C.play = (f, onEnd) => {
    dom(); src = f; film = typeof f === 'function' ? f(MO.level) : f; done = onEnd || null; S = new Stage(); si = -1; st = 0; C.on = true; capKey = ''; slideT = -1; mapK = -1; lockSeen = false;
    fov0 = MO.R.camera.fov; el.box.classList.add('on'); el.brief.classList.remove('on'); el.skip.lastChild.textContent = MO.T('Skip'); el.black.style.opacity = 1; el.cap.classList.remove('on'); el.slug.classList.remove('on'); el.map.classList.remove('on');
    // the light that picks far men out for you in a fight on Low (sky.js) made them white as bones in a film, where nobody has to be spotted
    if (far0 < 0) far0 = MO.shared.uFar.value; MO.shared.uFar.value = Math.min(far0, 2.5);
    S.squad(false); MO.R.hideWeapon = true; if (MO.audio && MO.audio.ready) MO.audio.setIntensity(film.music === undefined ? 0.4 : film.music);
    next();
  };
  function next() {
    const prev = film.shots[si]; if (prev && prev.off) { try { prev.off(S); } catch (e) { MO.errors.push('cine off: ' + e.message); } }
    si++; st = 0; if (si >= film.shots.length) { C.stop(false); return; }
    const sh = film.shots[si]; el.map.classList.toggle('on', !!sh.map); if (sh.squad !== undefined) S.squad(!!sh.squad); if (sh.slug !== undefined) slug(sh.slug); if (!sh.cap) caption('', '');
    if (sh.on) { try { sh.on(S, sh); } catch (e) { MO.errors.push('cine on: ' + (e && e.message || e)); } }
  }
  /* out of the film and onto its slide; a second press, a moment later at the soonest, starts the mission. A film with no slide just ends */
  C.skip = () => { if (!C.on) return; if (slideT >= 0) { if (slideT > 0.3) C.stop(true); return; }
    const id = Object.keys(C.films).find((k) => C.films[k] === src), b = MO.story && MO.story.briefs[id]; if (!b) { C.stop(true); return; }
    strike(); slideT = 0; caption('', ''); slug(''); el.map.classList.remove('on'); el.black.style.opacity = 1; MO.fx.shake = 0;
    el.bk.textContent = MO.T(b.when || MO.missions.current.stamp); el.bt.textContent = MO.T(b.title); el.bl.textContent = '';
    b.lines.forEach((l, i) => { const q = document.createElement('p'); q.textContent = MO.T(l); if (i === b.lines.length - 1 && id !== 'end') q.className = 'do'; el.bl.appendChild(q); });
    el.brief.classList.add('on'); el.skip.lastChild.textContent = MO.T(id === 'end' ? 'Continue' : 'Start the mission');
    const s0 = MO.level.spawn, yaw = s0.yaw || 0, cam = MO.R.camera; cam.fov = fov0; cam.updateProjectionMatrix(); cam.position.set(s0.x, (s0.y || 0) + 1.66, s0.z); cam.lookAt(s0.x - Math.sin(yaw) * 20, (s0.y || 0) + 1.66, s0.z - Math.cos(yaw) * 20); MO.player.pos.set(s0.x, 0, s0.z); };      // (behind the slide the camera already stands where you start, so the first look round is ready)
  /* the film's own things out of the world; skipped in the middle of a shot, that shot first puts back what it changed */
  function strike(cut) { if (far0 >= 0) { MO.shared.uFar.value = far0; far0 = -1; } const cur = cut !== false && film && film.shots[si]; if (cur && cur.off && S) { try { cur.off(S); } catch (e) { MO.errors.push('cine off: ' + e.message); } } if (S) S.clear(); S = null; }
  C.stop = (skipped) => {
    if (!C.on) return; C.on = false; const cb = done, id = MO.missions.current.id; done = null;
    strike(!!skipped); slideT = -1; el.box.classList.remove('on'); el.brief.classList.remove('on'); el.map.classList.remove('on'); el.black.style.opacity = 0; capKey = '';
    const cam = MO.R.camera; cam.fov = fov0; cam.updateProjectionMatrix(); MO.fx.shake = 0;
    (MO.save.seen = MO.save.seen || {})[id] = 1; MO.store();
    C.lostMouse = lockSeen && !MO.touch && !MO.input.padOn() && !MO.input.locked;      // the player let the mouse go during the film (Esc): main.js pauses, so that Resume takes it back
    if (cb) cb(skipped);
  };
  const v3 = (a, o, k) => (a.length >= 6 ? [lerp(a[0], a[3], k), lerp(a[1], a[4], k), lerp(a[2], a[5], k)] : [a[0], a[1], a[2]]);
  C.update = (dt) => {
    if (!C.on) return; if (MO.input.locked) lockSeen = true;
    if (slideT >= 0) { slideT += dt; return; }
    if (st >= film.shots[si].t) { next(); if (!C.on) return; }      // (the cut comes first: at the end of a frame, the next shot's men and props were drawn once from where the last one stood)
    const sh = film.shots[si], cam = MO.R.camera, P = MO.player; st += dt;
    const k = MO.sat(st / sh.t), ke = sh.ease ? MO.smoother(k) : k;
    // the picture: from and to black
    let f = 1; if (sh.fadeIn) f = Math.min(f, MO.sat(st / sh.fadeIn)); if (sh.fadeOut) f = Math.min(f, MO.sat((sh.t - st) / sh.fadeOut)); if (sh.black) f = 0;
    el.black.style.opacity = (1 - f).toFixed(3);
    if (sh.map) { const q = Math.round(k * 400); mapK = q; drawMap(sh.map, k, MO.time); }
    else if (sh.cam) {
      let c = v3(sh.cam, 0, ke), l = v3(sh.look, 0, ke);
      if (sh.toPlayer) { const s0 = MO.level.spawn, yaw = s0.yaw || 0, ex = s0.x, ey = (s0.y || 0) + 1.66, ez = s0.z, a = [sh.cam[0], sh.cam[1], sh.cam[2]], b = [sh.look[0], sh.look[1], sh.look[2]];
        c = [lerp(a[0], ex, ke), lerp(a[1], ey, ke), lerp(a[2], ez, ke)]; l = [lerp(b[0], ex - Math.sin(yaw) * 20, ke), lerp(b[1], ey, ke), lerp(b[2], ez - Math.cos(yaw) * 20, ke)]; }
      cam.position.set(c[0], c[1], c[2]); cam.lookAt(l[0], l[1], l[2]);
      if (sh.roll) cam.rotateZ(lerp(sh.roll[0], sh.roll[1], ke));
      const fv = sh.toPlayer ? lerp(Array.isArray(sh.fov) ? sh.fov[0] : sh.fov || 50, fov0, ke) : Array.isArray(sh.fov) ? lerp(sh.fov[0], sh.fov[1], ke) : sh.fov || 50;
      if (Math.abs(cam.fov - fv) > 0.01) { cam.fov = fv; cam.updateProjectionMatrix(); }
      P.pos.set(c[0], 0, c[2]);      // (the lamps, the rain's shelter and the sound follow where the camera is)
    }
    // what is said
    if (sh.cap) { const list = typeof sh.cap === 'string' ? [[0.5, sh.cap]] : sh.cap; let cur = null; for (const q of list) if (st >= q[0]) cur = q; if (cur && st > sh.t - 0.25 && !sh.capHold) cur = null; caption(cur ? cur[2] || '' : '', cur ? cur[1] : ''); }
    if (sh.tick) { try { sh.tick(S, k, dt, st); } catch (e) { MO.errors.push('cine tick: ' + (e && e.message || e)); sh.tick = null; } }
    S.step(dt);
  };
  /* for the tests and the Story screen: every film's length in seconds */
  C.stage = () => S;      // (for the tests)
  C.length = (f) => f.shots.reduce((s, q) => s + q.t, 0);
})();
