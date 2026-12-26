/* WWII: Ironwing films. Each mission opens with a short film, as in WWII: Frontline: the chart of the Kalder Sea with the leg you
   are about to fly, then shots of the mission's own world, between two black bars, with the narrator's
   lines under the picture and the place and time over it. The world in a film is alive but its clock is stopped: ships
   sail, aircraft fly and your own aircraft holds its deck or flies straight on, while the mission's script waits
   (main.js steps it that way, and only while the world is in the picture: under the chart nothing moves or is
   drawn). The last shot ends at the game's own camera behind your aircraft, so the film hands over to play without a
   cut. js/films.js holds the films; this file plays them.

   A shot: { t: seconds,
     chart: { from, to, via: [...], title, kicker, foe: true (their move, drawn in red), done: [places behind you],
              mark: [place, when 0..1, 'text'], names: { place: 'label for this chart' } }      the chart, not the world
     at: 'player' | 'carrier' | a unit's tag | [x, y, z] | fn(M) giving a unit or a point       what the shot is about
     cam: [right, up, ahead, right2, up2, ahead2]   where the camera is from there, in metres, in that thing's own
                                                    heading (a point's heading is north); it drifts to the second three
     look: [right, up, ahead, ...]                  what it looks at, the same way (left out: the thing itself)
     fov: degrees or [from, to]; ease: true for a move that arrives, else a steady drift
     toPlayer: true                                 the move ends at the game's camera behind your aircraft
     slug: 'place and time' (typed over the picture); cap: 'line' or [[at seconds, 'line', 'who'], ...]
     fadeIn, fadeOut: seconds from and to black
     on(S), tick(S, k, dt, t), off(S)               the shot's own script; S.v is the film's own notes }
   Skip: the Skip button, or one press of Space, Enter or Esc (not in the first half second: that may be the key that
   launched the mission). A skipped film goes to one slide: the chart's heading, its line and the line of one more shot (the
   second, or shots[film.say]). The same press, or a few seconds, and play begins. A film plays by itself the first time its mission is started (the save remembers: seen) and again
   from the briefing (Watch the film). ?cine plays it every time and ?nocine never; under ?test films are off unless
   ?cine is given. */
(function () {
  'use strict';
  const C = IW.cine = { on: false }, $ = IW.$, V3 = THREE.Vector3, Q = THREE.Quaternion, UP = new V3(0, 1, 0), lerp = IW.lerp;
  const sat = v => IW.clamp(v, 0, 1), smooth = k => k * k * k * (k * (k * 6 - 15) + 10);
  let film = null, si = -1, st = 0, done = null, S = null, el = null, capKey = '', age = 0, slideT = 0, slideA = 0, fov0 = 62, id = null;

  function dom() {
    if (el) return el;
    el = { box: $('cine'), cap: $('cCap'), who: $('cWho'), txt: $('cTx'), slug: $('cSlug'), skip: $('cSkip'), black: $('cBlack'), chart: $('cChart'), slide: $('cSlide') };
    el.skip.addEventListener('click', e => { e.preventDefault(); if (C.on) C.skip(); });
    addEventListener('keydown', e => { if (!C.on || (e.code !== 'Space' && e.code !== 'Enter')) return; e.preventDefault(); if (!e.repeat) C.key(e.code); });
    return el;
  }
  // a skip key: the first press brings the slide, the next begins play (and is then ignored until it is let go)
  C.key = function (code) { if (!C.on || (slideT > 0 ? slideA < 0.3 : age < 0.5)) return; if (slideT > 0) IW.input.swallow(code); C.skip(); };
  // the slide a skipped film goes to: long enough to read, and the thin line under it says how long
  function slide() {
    const ch = film.shots[0].chart || {}, L = [0, film.say || 1].map(i => film.shots[i] && film.shots[i].cap).filter(c => typeof c === 'string').map(c => IW.t(c)), c = el.slide.children;
    slideT = 3 + L.join('').length * 0.05; slideA = 0; caption('', ''); slug(''); el.chart.classList.remove('on'); el.black.style.opacity = 1; el.skip.lastChild.textContent = IW.t('Go on');
    c[0].textContent = ch.kicker ? IW.t(ch.kicker) : ''; c[1].textContent = ch.title ? IW.t(ch.title) : ''; c[2].textContent = L[0] || ''; c[3].textContent = L[1] || '';
    el.slide.style.setProperty('--s', slideT.toFixed(1) + 's'); el.slide.classList.add('on');
  }
  function caption(who, text) {
    const k = who + '|' + text; if (k === capKey) return; capKey = k;
    if (!text) { el.cap.classList.remove('on'); return; }
    el.who.textContent = who ? IW.t(who) : ''; el.who.hidden = !who; el.txt.textContent = IW.t(text);
    el.cap.classList.remove('on'); void el.cap.offsetWidth; el.cap.classList.add('on');
  }
  function slug(text) { el.slug.textContent = text ? IW.t(text) : ''; el.slug.classList.remove('on'); if (text) { void el.slug.offsetWidth; el.slug.classList.add('on'); } }

  // ---------------------------------------------------------------- the chart of the Kalder Sea
  /* A naval chart on a dark table: a grid, the islands with a depth line around each, the places of the campaign, and a
     track that draws itself from where you were to where you are going. Positions are fractions of the sheet (x across
     to the east, y down to the south). Nothing on it is a real place. */
  const PLACES = {
    south: [0.07, 0.94, ''], sea: [0.19, 0.8, ''], atoll: [0.3, 0.63, 'Kestrel Field'], flot: [0.33, 0.47, ''], tern: [0.4, 0.31, 'Tern Rock'],
    fleet: [0.47, 0.74, ''], reef: [0.65, 0.52, 'Kalder Reef'], lane: [0.84, 0.33, 'The tanker lane'], west: [0.015, 0.56, ''],
    skarn: [0.56, 0.15, 'Skarn Island'], anchorage: [0.71, 0.06, 'The anchorage'], open: [0.25, 0.12, '']
  };
  // the islands: [x, y, radius, seed, stretch, turn]; the named ones sit under their places
  const ISLES = [[0.3, 0.63, 0.03, 5, 1.5, 0.4], [0.4, 0.31, 0.018, 9, 1, 0], [0.65, 0.52, 0.036, 11, 1.3, 1.1], [0.56, 0.135, 0.062, 31, 1.7, 0.15], [0.74, 0.05, 0.034, 44, 2, -0.3],
    [0.2, 0.52, 0.012, 8, 1, 0], [0.52, 0.42, 0.01, 13, 1, 0], [0.78, 0.66, 0.016, 17, 1.4, 2], [0.88, 0.2, 0.02, 23, 1.2, 1], [0.12, 0.3, 0.014, 27, 1.3, 0.6], [0.44, 0.9, 0.011, 33, 1, 0], [0.9, 0.84, 0.022, 37, 1.6, 0.9], [0.68, 0.3, 0.008, 41, 1, 0]];
  const INK = '228,224,210', BRASS = '216,172,78', DANGER = '212,80,58';
  function isle(g, X, Y, s, I, grow) {
    const [x, y, r, seed, st, turn] = I, n = 40, c = Math.cos(turn), sn = Math.sin(turn);
    g.beginPath();
    for (let i = 0; i <= n; i++) {
      const a = i / n * Math.PI * 2, rr = (r + grow) * (0.72 + 0.56 * IW.fbm(Math.cos(a) * 1.3 + 4, Math.sin(a) * 1.3 + 4, seed, 3)), px = Math.cos(a) * rr * st, py = Math.sin(a) * rr;
      const qx = X(x) + (px * c - py * sn) * s, qy = Y(y) + (px * sn + py * c) * s;
      if (i) g.lineTo(qx, qy); else g.moveTo(qx, qy);
    }
    g.closePath();
  }
  function drawChart(m, k, time, cap) {
    const cv = el.chart, dpr = Math.min(window.devicePixelRatio || 1, 2), W = cv.clientWidth, H = cv.clientHeight; if (!W || !H) return;
    if (cv.width !== Math.round(W * dpr) || cv.height !== Math.round(H * dpr)) { cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); }
    // the sheet sits between the heading above it and the caption under it, inside the two black bars
    const g = cv.getContext('2d'), short = H <= 460, cb = H * (short ? 0.09 : 0.11), u0 = Math.max(0.6, Math.min(W * 0.84, H) / 900), head = short ? 52 : 64 * u0;
    // under it, room for the caption: two lines of it, or on a short screen one line unless one of this shot's lines will wrap
    let foot = 94;
    if (short) {
      const cs = getComputedStyle(el.cap), wide = Math.min(780, W * 0.86) - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight); let two = false;
      g.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
      for (const q of (typeof cap === 'string' ? [[0, cap]] : cap || [])) if (g.measureText(IW.t(q[1])).width > wide * 0.97) two = true;
      foot = two ? 71 : 50;
    }
    const P = p => (Array.isArray(p) ? p : PLACES[p]), a = P(m.from), b = P(m.to), pts = [a].concat((m.via || []).map(P), [b]).filter(Boolean);
    const AR = 0.54, room = H - 2 * cb - head - foot;
    let s = Math.max(120, Math.min(W * 0.88, room / AR)), win = 1, wy = 0;
    if (short && pts.length) {
      // a short screen (a phone on its side) shows only the part of the sheet this leg crosses, as large as fits:
      // win is the share of the sheet's height in view, wy where that window starts
      let y0 = 1, y1 = 0; for (const q of pts.concat(m.mark ? [P(m.mark[0])] : [])) { y0 = Math.min(y0, q[1]); y1 = Math.max(y1, q[1]); }
      const need = Math.min(1, Math.max(0.5, y1 - y0 + 0.24));
      s = Math.max(120, Math.min(W * 0.9, room / (need * AR))); win = Math.min(1, room / (s * AR)); wy = IW.clamp((y0 + y1) / 2 - win / 2, 0, 1 - win);
    }
    const ox = (W - s) / 2, T0 = cb + head + Math.max(0, (room - s * AR * win) / 2), T1 = T0 + s * AR * win;      // the frame's top and bottom
    const X = x => ox + x * s, Y = y => T0 + (y - wy) * s * AR, u = Math.max(0.6, s / 900), px = (n, least) => Math.round(Math.max(short ? least || 0 : 0, n * u)), inY = y => y > T0 - 0.5 && y < T1 + 0.5;
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#070b0f'; g.fillRect(0, 0, W, H);
    const gr = g.createRadialGradient(W / 2, H / 2, s * 0.1, W / 2, H / 2, s * 0.75); gr.addColorStop(0, 'rgba(28,44,58,.6)'); gr.addColorStop(1, 'rgba(7,11,15,0)'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
    // grid, and the ticks of a chart's border
    g.lineWidth = 1; g.strokeStyle = 'rgba(' + INK + ',.06)'; g.beginPath();
    for (let i = 0; i <= 20; i++) { g.moveTo(X(i / 20), T0); g.lineTo(X(i / 20), T1); } for (let j = 0; j <= 12; j++) { const y = Y(j / 12); if (!inY(y)) continue; g.moveTo(X(0), y); g.lineTo(X(1), y); } g.stroke();
    g.strokeStyle = 'rgba(' + INK + ',.3)'; g.beginPath();
    for (let i = 0; i <= 100; i++) { const L = (i % 5 ? 4 : 8) * u; g.moveTo(X(i / 100), T0); g.lineTo(X(i / 100), T0 - L); g.moveTo(X(i / 100), T1); g.lineTo(X(i / 100), T1 + L); }
    for (let j = 0; j <= 60; j++) { const L = (j % 5 ? 4 : 8) * u, y = Y(j / 60); if (!inY(y)) continue; g.moveTo(X(0), y); g.lineTo(X(0) - L, y); g.moveTo(X(1), y); g.lineTo(X(1) + L, y); }
    g.stroke(); g.strokeRect(X(0), T0, s, T1 - T0);
    // the islands: a depth line around each, then the land
    g.lineJoin = 'round'; g.lineCap = 'round';
    g.save(); g.beginPath(); g.rect(X(0), T0, s, T1 - T0); g.clip();
    g.strokeStyle = 'rgba(120,160,185,.22)'; g.lineWidth = 1 * u; g.setLineDash([3 * u, 4 * u]); for (const I of ISLES) { isle(g, X, Y, s, I, 0.014); g.stroke(); } g.setLineDash([]);
    for (const I of ISLES) { isle(g, X, Y, s, I, 0); g.fillStyle = 'rgba(' + INK + ',.1)'; g.fill(); g.strokeStyle = 'rgba(' + INK + ',.72)'; g.lineWidth = 1.6 * u; g.stroke(); }
    // the Narrows: the cut into Skarn from the south
    g.strokeStyle = 'rgba(120,160,185,.75)'; g.lineWidth = 1.6 * u; g.beginPath(); g.moveTo(X(0.555), Y(0.215)); g.quadraticCurveTo(X(0.548), Y(0.17), X(0.566), Y(0.125)); g.stroke();
    g.restore();
    g.textAlign = 'center'; g.fillStyle = 'rgba(' + INK + ',.2)'; g.font = '600 ' + px(15, 11) + 'px "Barlow Condensed", "Arial Narrow", sans-serif';
    if (wy + win > 0.999) g.fillText(IW.t('The Kalder Sea').toUpperCase().split(' ').map(w => [...w].join(' ')).join('   '), X(0.5), T1 - 0.015 * s * AR - 4 * u);      // (the sea's name is on the sheet's lower edge)
    // north
    { const x = X(0.045), y = T0 + 0.16 * s * AR, r = 15 * u; g.strokeStyle = 'rgba(' + INK + ',.45)'; g.lineWidth = 1.2 * u; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.moveTo(x, y + r * 1.2); g.lineTo(x, y - r * 1.5); g.moveTo(x - r * 0.35, y - r * 0.9); g.lineTo(x, y - r * 1.5); g.lineTo(x + r * 0.35, y - r * 0.9); g.stroke(); g.fillStyle = 'rgba(' + INK + ',.6)'; g.font = '600 ' + px(12, 10) + 'px "Barlow Condensed", "Arial Narrow", sans-serif'; g.fillText('N', x, y - r * 1.75); }
    // the places: a diamond each, filled if it is behind you (in a window on the sheet, only those wholly inside it)
    const was = m.done || [], names = m.names || {}, lf = px(14, 11), labels = [];
    g.font = '500 ' + lf + 'px "Barlow Condensed", "Arial Narrow", sans-serif';
    for (const pid in PLACES) {
      const p = PLACES[pid], label = names[pid] !== undefined ? names[pid] : p[2]; if (!label) continue;
      const x = X(p[0]), y = Y(p[1]), r = 5 * u, w = was.indexOf(pid) >= 0, now = pid === m.to;
      if (win < 1 && (y - r < T0 + 2 || y + r + 16 * u + 5 > T1)) continue;
      g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + r, y); g.lineTo(x, y + r); g.lineTo(x - r, y); g.closePath();
      g.fillStyle = 'rgba(' + (w ? INK + ',.8' : '7,11,15,1') + ')'; g.fill(); g.lineWidth = 1.5 * u; g.strokeStyle = 'rgba(' + (now ? BRASS : INK) + ',.9)'; g.stroke();
      labels.push([IW.t(label), x, y + r + 16 * u, now]);
    }
    // the track: drawn from one to the other as the shot goes on, a head on its end; a mark where something happens
    const kk = smooth(sat((k - 0.1) / 0.6)), col = m.foe ? DANGER : BRASS;
    if (a && b) {
      let L = 0; const seg = [];
      for (let i = 0; i < pts.length - 1; i++) { const d = Math.hypot(X(pts[i + 1][0]) - X(pts[i][0]), Y(pts[i + 1][1]) - Y(pts[i][1])); seg.push(d); L += d; }
      let left = L * kk, hx = X(a[0]), hy = Y(a[1]), ang = 0;
      g.strokeStyle = 'rgba(' + col + ',.95)'; g.lineWidth = 2.4 * u; g.setLineDash([9 * u, 6 * u]); g.beginPath(); g.moveTo(hx, hy);
      for (let i = 0; i < seg.length && left > 0; i++) { const f = Math.min(1, left / seg[i]), x0 = X(pts[i][0]), y0 = Y(pts[i][1]), x1 = X(pts[i + 1][0]), y1 = Y(pts[i + 1][1]); hx = lerp(x0, x1, f); hy = lerp(y0, y1, f); ang = Math.atan2(y1 - y0, x1 - x0); g.lineTo(hx, hy); left -= seg[i]; }
      g.stroke(); g.setLineDash([]);
      if (kk > 0.01) { g.save(); g.translate(hx, hy); g.rotate(ang); g.fillStyle = 'rgba(' + col + ',1)'; g.beginPath(); g.moveTo(10 * u, 0); g.lineTo(-6 * u, -6 * u); g.lineTo(-2 * u, 0); g.lineTo(-6 * u, 6 * u); g.closePath(); g.fill(); g.restore(); }
      if (kk >= 0.999) { const pu = 0.5 + 0.5 * Math.sin(time * 5); g.strokeStyle = 'rgba(' + col + ',' + (0.25 + 0.5 * pu) + ')'; g.lineWidth = 1.5 * u; g.beginPath(); g.arc(X(b[0]), Y(b[1]), (11 + 5 * pu) * u, 0, Math.PI * 2); g.stroke(); }
    }
    // the places' names, over the track, each on a dark edge so that a line passing behind does not strike it out
    g.lineJoin = 'round'; g.lineWidth = 4 * u; g.strokeStyle = 'rgba(7,11,15,.82)';
    for (const [t, x, y, now] of labels) { g.strokeText(t, x, y); g.fillStyle = 'rgba(' + (now ? BRASS + ',1' : INK + ',.78') + ')'; g.fillText(t, x, y); }
    if (m.mark) {
      const q = P(m.mark[0]);
      if (kk >= m.mark[1]) {
        const x = X(q[0]), y = Y(q[1]); g.strokeStyle = 'rgba(' + DANGER + ',.95)'; g.lineWidth = 2 * u; g.beginPath();
        for (let i = 0; i < 8; i++) { const an = i / 8 * Math.PI * 2, r0 = 5 * u, r1 = (i % 2 ? 10 : 14) * u; g.moveTo(x + Math.cos(an) * r0, y + Math.sin(an) * r0); g.lineTo(x + Math.cos(an) * r1, y + Math.sin(an) * r1); }
        // its words go on the side the track does not come in from (or, away from the track's end, the side with more room)
        let side = q[0] > 0.7 ? -1 : 1; if (q === b && pts.length > 1) side = pts[pts.length - 2][0] > q[0] ? -1 : 1;
        g.stroke(); g.fillStyle = 'rgba(' + DANGER + ',1)'; g.textAlign = side < 0 ? 'right' : 'left'; g.lineWidth = 4 * u; g.strokeStyle = 'rgba(7,11,15,.82)';
        g.strokeText(IW.t(m.mark[2]), x + side * 20 * u, y + 5 * u); g.fillText(IW.t(m.mark[2]), x + side * 20 * u, y + 5 * u); g.textAlign = 'center';
      }
    }
    // the sheet's heading, over its top left corner: what this leg is
    g.textAlign = 'left'; g.fillStyle = 'rgba(' + BRASS + ',1)'; g.font = '600 ' + px(13, 10) + 'px "Barlow Condensed", "Arial Narrow", sans-serif';
    if (m.kicker) g.fillText(IW.t(m.kicker).toUpperCase().split('').join(' '), X(0), T0 - 46 * u);
    if (m.title) {
      const tt = IW.t(m.title).toUpperCase(); let fs = px(34, 22); const face = 'px "Big Shoulders Stencil Display", Impact, sans-serif';
      g.fillStyle = 'rgba(201,185,147,1)'; g.font = '800 ' + fs + face; const tw = g.measureText(tt).width, room = W - X(0) - 12;
      if (tw > room) { fs = Math.max(14, Math.floor(fs * room / tw)); g.font = '800 ' + fs + face; }
      g.fillText(tt, X(0), T0 - 13 * u);
    }
  }
  C.drawChart = (m, k, cap) => { dom(); drawChart(m, k, 0, cap); };   // (for the tests)

  // ---------------------------------------------------------------- what a shot is about, and its frame
  const aPos = new V3(), aF = new V3(), aR = new V3(), camP = new V3(), lookP = new V3(), gP = new V3(), gQ = new Q(), fQ = new Q(), m4 = new THREE.Matrix4();
  function anchor(sh) {
    let a = sh.at === undefined ? 'player' : sh.at; const M = IW.mission, U = IW.units, P = IW.player;
    if (typeof a === 'function') { try { a = a(M); } catch (e) { a = null; } }
    if (a === 'player' || a == null) { aPos.copy(P.render); P.fwd(aF); }
    else if (Array.isArray(a)) { aPos.set(a[0], a[1], a[2]); aF.set(0, 0, 1); }
    else {
      const e = typeof a === 'string' ? (U.byTag(a).find(x => x.alive !== false) || U.byTag(a)[0]) : a;
      if (!e) { aPos.copy(P.render); P.fwd(aF); }
      else { const m = e.model, p = e.isVector3 ? e : m && m.root ? m.root.position : m && m.position ? m.position : e.pos; aPos.copy(p); if (e.dir) aF.copy(e.dir); else aF.set(0, 0, 1); }
    }
    aF.y = 0; if (aF.lengthSq() < 1e-6) aF.set(0, 0, 1); aF.normalize(); aR.crossVectors(aF, UP);
  }
  const rel = (out, a, k) => { const n = a.length >= 6, x = n ? lerp(a[0], a[3], k) : a[0], y = n ? lerp(a[1], a[4], k) : a[1], z = n ? lerp(a[2], a[5], k) : a[2]; return out.copy(aPos).addScaledVector(aR, x).addScaledVector(aF, z).setY(aPos.y + y); };

  // ---------------------------------------------------------------- playing a film
  /* should this mission's film play by itself now? (the first time it is started; force: asked for from the briefing) */
  C.wanted = function (def, force) {
    const f = IW.films && IW.films[def.id]; if (!f) return null;
    if (force) return f; if (IW.params.has('nocine')) return null; if (IW.params.has('cine')) return f; if (IW.test) return null;
    return IW.save.seen && IW.save.seen[def.id] ? null : f;
  };
  C.play = function (f, onEnd) {
    dom(); const M = IW.mission, cam = IW.world.camera;
    film = typeof f === 'function' ? f(M) : f; done = onEnd || null; S = { v: {}, M, U: IW.units, P: IW.player, W: IW.world }; si = -1; st = 0; C.on = true; capKey = ''; age = slideT = 0; id = M.def && M.def.id;
    fov0 = cam.fov; IW.player.hold = IW.player.fwd().clone(); IW.player.holdY = IW.player.pos.y;      // the aircraft flies itself straight and level (flight.js) until play begins
    el.box.classList.add('on'); el.slide.classList.remove('on'); el.skip.lastChild.textContent = IW.t('Skip'); el.black.style.opacity = 1; el.cap.classList.remove('on'); el.slug.classList.remove('on'); el.chart.classList.remove('on');
    next();
  };
  function next() {
    const prev = film.shots[si]; if (prev && prev.off) { try { prev.off(S); } catch (e) { console.error(e); } }
    si++; st = 0; if (si >= film.shots.length) { C.stop(false); return; }
    const sh = film.shots[si]; el.chart.classList.toggle('on', !!sh.chart); if (sh.slug !== undefined) slug(sh.slug); if (!sh.cap) caption('', '');
    if (sh.on) { try { sh.on(S, sh); } catch (e) { console.error(e); } }
  }
  C.skip = function () { if (!C.on) return; if (slideT > 0) C.stop(true); else slide(); };
  C.stop = function (skipped) {
    if (!C.on) return; C.on = false; slideT = 0; const cb = done; done = null; S = null; IW.player.hold = null;
    el.box.classList.remove('on'); el.slide.classList.remove('on'); el.chart.classList.remove('on'); el.black.style.opacity = 0; capKey = '';
    const cam = IW.world.camera; cam.fov = fov0; cam.updateProjectionMatrix();
    if (id) { (IW.save.seen = IW.save.seen || {})[id] = 1; IW.persist(); }
    if (cb) cb(skipped);
  };
  /* once a frame, after the aircraft and ships have been placed for drawing: put the camera where the shot wants it */
  C.update = function (dt) {
    if (!C.on) return; age += dt; if (slideT > 0) { slideA += dt; slideT -= dt; if (slideT <= 0) C.stop(true); return; }
    const sh = film.shots[si], cam = IW.world.camera, P = IW.player;
    st += dt;
    const k = sat(st / sh.t), ke = sh.ease || sh.toPlayer ? smooth(k) : k;
    let f = 1; if (sh.fadeIn) f = Math.min(f, sat(st / sh.fadeIn)); if (sh.fadeOut) f = Math.min(f, sat((sh.t - st) / sh.fadeOut));
    el.black.style.opacity = (1 - f).toFixed(3);
    if (sh.chart) drawChart(sh.chart, k, IW.time, sh.cap);
    else {
      anchor(sh); rel(camP, sh.cam || [0, 30, -80], ke); if (sh.look) rel(lookP, sh.look, ke); else lookP.copy(aPos);
      const gy = Math.max(0, IW.world.groundAt(camP.x, camP.z)) + 2.5; if (camP.y < gy) camP.y = gy;
      let fv = Array.isArray(sh.fov) ? lerp(sh.fov[0], sh.fov[1], ke) : sh.fov || 50;
      if (sh.toPlayer) {
        // the game's own camera, as it will be at the first frame of play; the shot's camera eases onto it
        IW.camera.frame(dt); gP.copy(cam.position); gQ.copy(cam.quaternion);
        cam.up.set(0, 1, 0); cam.position.copy(camP); cam.lookAt(lookP); fQ.copy(cam.quaternion);
        cam.position.lerpVectors(camP, gP, ke); cam.quaternion.copy(fQ).slerp(gQ, ke);
        fv = lerp(fv, IW.TUNING.cam.fov + IW.TUNING.cam.fovBoost * sat((P.speed - 100) / 100), ke);
      } else { cam.up.set(0, 1, 0); cam.position.copy(camP); cam.lookAt(lookP); }
      if (Math.abs(cam.fov - fv) > 0.01) { cam.fov = fv; cam.updateProjectionMatrix(); }
    }
    if (sh.cap) { const list = typeof sh.cap === 'string' ? [[0.4, sh.cap]] : sh.cap; let cur = null; for (const q of list) if (st >= q[0]) cur = q; if (cur && st > sh.t - 0.25 && !sh.capHold) cur = null; caption(cur ? cur[2] || '' : '', cur ? cur[1] : ''); }
    if (sh.tick) { try { sh.tick(S, k, dt, st); } catch (e) { console.error(e); sh.tick = null; } }
    if (st >= sh.t) next();
  };
  C.length = f => f.shots.reduce((s, q) => s + q.t, 0);   // seconds
  C.world = () => C.on && !!film && !!film.shots[si] && !film.shots[si].chart && slideT <= 0;   // is the world in the picture? (while the chart or the slide is up it is neither stepped nor drawn)
  C.shot = () => si;                                      // (for the tests)
})();
