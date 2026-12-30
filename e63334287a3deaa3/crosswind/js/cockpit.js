/* Crosswind cockpits, in the aircraft's own body axes and at true scale: panel and glareshield, live instruments, the
   controls that move as the pilot's inputs do, window frames, the lining, and rain on the glass.
   CW.Cockpit.build(id) -> { root, zoom { yaw, pitch, fov }, update(craft, sim, dt), dispose() } */
(function () {
  'use strict';
  const C = CW.Cockpit = {};
  const PI = Math.PI, D = CW.DEG, { clamp, lerp } = CW;

  C.build = function (id) {
    const { grid, rod, box, ball, lathe, solid, paint } = CW.Planes.geo;
    const S = CW.SPEC[id], e = S.eye, low = CW.S.quality === 0, own = [], keep = x => { own.push(x); return x; }, root = new THREE.Group();
    const trim = keep(solid({ side: THREE.DoubleSide })), moving = [], gauges = [], lit = [], panelMats = [];
    const fixed = [];                                    // everything that never moves ends up in one mesh
    const add = (g, m, to) => { const o = new THREE.Mesh(keep(g), m); o.receiveShadow = true; o.castShadow = true; (to || root).add(o); return o; };
    const Y = dy => e.y + dy, pz = e.z - 0.70;            // heights are told from the eye; the panel's face is 70 cm ahead of it
    const V = (x, y, z) => new THREE.Vector3(x, y, z);
    // a moving part: parts merged round its own pivot
    const part = (pos, list, parent) => { const g = new THREE.Group(); g.position.set(...pos); (parent || root).add(g); add(MK.join(list), trim, g); return g; };
    const tube = (pts, r, col, o) => paint(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => V(...p))), Math.max(8, pts.length * 8), r, 8), col, (o && o.r) || 0.6, (o && o.m) || 0);
    // a flat four-sided piece
    const quad = (a, b, c, d, col, r) => paint(grid([[a, b], [d, c]], [0, 0, 1]), col, r == null ? 0.85 : r);

    // ---- a painted flat face: x0..x1 and y0..y1 (body metres) at depth z; art(ctx, X, Yc, ppm)
    function face(x0, x1, y0, y1, z, ppm, art, rough) {
      const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = Math.round((x1 - x0) * ppm); cv.height = Math.round((y1 - y0) * ppm);
      art(x, v => (v - x0) * ppm, v => (y1 - v) * ppm, ppm);
      const tex = keep(CW.tex(cv)), m = keep(new THREE.MeshStandardMaterial({ map: tex, roughness: rough || 0.75, metalness: 0.05, emissive: 0x000000, emissiveMap: tex, alphaTest: 0.5 }));
      panelMats.push(m); const o = add(new THREE.PlaneGeometry(x1 - x0, y1 - y0), m); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, z); o.castShadow = false; return o;
    }
    const label = (x, s, px, py, size, col, align) => { x.fillStyle = col || '#1c1e20'; x.font = '700 ' + size + 'px B612,Verdana,sans-serif'; x.textAlign = align || 'center'; x.textBaseline = 'middle'; x.fillText(s, px, py); };
    const screw = (x, px, py, r) => { x.fillStyle = '#4a4d50'; x.beginPath(); x.arc(px, py, r, 0, PI * 2); x.fill(); x.strokeStyle = '#c9cbc8'; x.lineWidth = r * 0.35; x.beginPath(); x.moveTo(px - r * 0.6, py - r * 0.6); x.lineTo(px + r * 0.6, py + r * 0.6); x.stroke(); };
    const rnd = CW.rand(17);
    const grain = (x, w, h, n) => { for (let i = 0; i < n; i++) { x.fillStyle = rnd() < 0.5 ? 'rgba(0,0,0,.07)' : 'rgba(255,255,255,.07)'; x.fillRect(rnd() * w, rnd() * h, 2, 2); } };

    // ---- glass in front of the dials: a faint slanting sheen
    const gc = document.createElement('canvas'); gc.width = gc.height = 128; const gx = gc.getContext('2d'), gr = gx.createLinearGradient(0, 0, 128, 128);
    gr.addColorStop(0, 'rgba(190,215,255,.28)'); gr.addColorStop(0.38, 'rgba(190,215,255,.05)'); gr.addColorStop(0.55, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(255,255,255,.04)'); gx.fillStyle = gr; gx.fillRect(0, 0, 128, 128);
    const sheen = keep(new THREE.MeshBasicMaterial({ map: keep(CW.tex(gc)), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0.45 })), sheens = [];

    // a round instrument of radius r at (x, y): the live face, a bezel, and its glass
    function dial(kind, x, y, r, z) {
      const g = CW.Gauges.make(kind, low ? 192 : 256); z = z == null ? pz : z; keep(g);
      const m = keep(new THREE.MeshBasicMaterial({ map: g.texture })); lit.push(m); gauges.push(g);
      const o = add(new THREE.CircleGeometry(r, 40), m); o.position.set(x, y, z + 0.004); o.castShadow = o.receiveShadow = false;
      fixed.push(paint(new THREE.TorusGeometry(r + 0.0025, 0.0042, 8, 40), '#17181a', 0.35, 0.4).translate(x, y, z + 0.005));
      sheens.push(new THREE.CircleGeometry(r, 32).translate(x, y, z + 0.0075));
      return o;
    }
    // a screen w by h; the same gauge may be shown twice
    function screen(g, x, y, w, h, z, bezel) {
      let m = g.mat; if (!m) { m = g.mat = keep(new THREE.MeshBasicMaterial({ map: g.texture })); lit.push(m); gauges.push(g); keep(g); }
      const o = add(new THREE.PlaneGeometry(w, h), m); o.position.set(x, y, z + 0.006); o.castShadow = o.receiveShadow = false;
      if (bezel !== false) for (const [bw, bh, bx, by] of [[w + 0.024, 0.012, 0, h / 2 + 0.006], [w + 0.024, 0.012, 0, -h / 2 - 0.006], [0.012, h, w / 2 + 0.006, 0], [0.012, h, -w / 2 - 0.006, 0]]) fixed.push(box(bw, bh, 0.012, x + bx, y + by, z + 0.006, '#1a1c1f', { round: 0.003, r: 0.45 }));
      sheens.push(new THREE.PlaneGeometry(w, h).translate(x, y, z + 0.009));
      return o;
    }
    const make = (kind, size) => CW.Gauges.make(kind, low ? size / 2 : size);
    // the glareshield: a padded hood from the panel's top edge forward
    function shield(w, top, deep, col, drop) {
      const rows = [], n = 20;
      for (let i = 0; i <= n; i++) { const u = i / n * 2 - 1, x = u * w / 2, sag = -Math.pow(Math.abs(u), 4) * (drop || 0.02);
        rows.push([[x, Y(top) - 0.03 + sag, pz + 0.004], [x, Y(top) - 0.022 + sag, pz + 0.042], [x, Y(top) - 0.008 + sag, pz + 0.052], [x, Y(top) + sag, pz + 0.03], [x, Y(top) - 0.004 + sag, pz - 0.08], [x, Y(top) - 0.03 + sag, pz - deep]]); }
      fixed.push(paint(grid(rows, [0, 1, 0]), col, 0.95));
    }
    const pedals = (x, y, z) => (low ? [] : [-0.11, 0.11]).map(dx => { const g = part([x + dx, y, z], [box(0.075, 0.12, 0.02, 0, 0, 0, '#2a2c2f', { r: 0.5, m: 0.6 }), rod([0, -0.02, -0.01], [0, -0.14, -0.12], 0.012, '#55585c', { m: 0.8, r: 0.4 })]); moving.push({ g, f: c => { g.position.z = z - c.yaw * (dx < 0 ? -0.06 : 0.06); } }); return g; });
    const knob = (x, y, col, f) => { const g = part([x, y, pz], [rod([0, 0, -0.02], [0, 0, 0.055], 0.006, '#c4c8cc', { m: 0.9, r: 0.25 }), lathe([[0, 0.085], [0.012, 0.084], [0.019, 0.076], [0.02, 0.062], [0.013, 0.055], [0.008, 0.05]], 20, 0, 0, 0, col, 0.35)]); moving.push({ g, f: c => { g.position.z = pz + f(c) * 0.06 - 0.03; } }); };
    const wheel = (x, y, z, r, col) => { const list = [paint(new THREE.TorusGeometry(r, 0.018, 10, 36).rotateY(PI / 2), '#1b1c1e', 0.7), box(0.02, 2 * r, 0.014, 0, 0, 0, col, { round: 0.004 }), box(0.02, 0.014, 2 * r, 0, 0, 0, col, { round: 0.004 })]; for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; list.push(box(0.042, 0.012, 0.012, 0, Math.sin(a) * (r + 0.012), Math.cos(a) * (r + 0.012), '#c9cbc7', { round: 0.002 })); } const g = part([x, y, z], list); moving.push({ g, f: c => { g.rotation.x = c.trim * 4; } }); };

    let zoom;
    if (id === 'primer') {
      const x0 = e.x, r = 0.0425, top = -0.132;
      face(-0.6, 0.6, Y(-0.68), Y(-0.165), pz, low ? 700 : 1400, (x, X, Yc, k) => {
        x.fillStyle = '#a9a596'; x.fillRect(0, 0, X(0.6), Yc(Y(-0.68))); grain(x, X(0.6), Yc(Y(-0.68)), 9000);
        x.fillStyle = '#2c2f33'; x.beginPath(); x.roundRect(X(x0 - 0.225), Yc(Y(-0.166)), 0.485 * k, 0.19 * k, 0.012 * k); x.fill();
        for (const px of [-0.585, -0.45, -0.13, 0.16, 0.45, 0.585]) for (const py of [-0.185, -0.5]) screw(x, X(px), Yc(Y(py)), 0.0045 * k);
        // the switch row and the lower strip
        x.fillStyle = '#3b3e42'; x.fillRect(X(-0.6), Yc(Y(-0.455)), 1.2 * k, 0.09 * k);
        ['MASTER', 'AVIONICS', 'FUEL PUMP', 'BCN', 'LAND', 'TAXI', 'NAV', 'STROBE', 'PITOT'].forEach((t, i) => { const px = -0.53 + i * 0.044; x.fillStyle = '#d9d9d2'; x.fillRect(X(px) - 0.009 * k, Yc(Y(-0.48)), 0.018 * k, 0.03 * k); x.fillStyle = i < 2 ? '#c4261d' : '#222'; x.fillRect(X(px) - 0.009 * k, Yc(Y(-0.48)), 0.018 * k, 0.012 * k); label(x, t, X(px), Yc(Y(-0.468)), 0.0075 * k, '#eee'); });
        label(x, 'THROTTLE', X(-0.025), Yc(Y(-0.447)), 0.011 * k); label(x, 'MIXTURE', X(0.06), Yc(Y(-0.43)), 0.011 * k);
        label(x, 'FLAPS', X(0.2), Yc(Y(-0.43)), 0.011 * k); x.fillStyle = '#222'; x.fillRect(X(0.16), Yc(Y(-0.445)), 0.008 * k, 0.11 * k); S.flapNames.forEach((t, i) => label(x, t, X(0.2), Yc(Y(-0.45 - i * 0.033)), 0.012 * k));
        label(x, S.reg, X(x0 - 0.188), Yc(Y(-0.342)), 0.011 * k, '#e8e8e0'); label(x, 'NO SMOKING', X(0.27), Yc(Y(-0.192)), 0.01 * k); label(x, 'NORMAL CATEGORY', X(0.27), Yc(Y(-0.21)), 0.01 * k);
        for (let px = -0.56; px < 0.6; px += 0.112) { screw(x, X(px), Yc(Y(-0.172)), 0.0035 * k); screw(x, X(px), Yc(Y(-0.447)), 0.0035 * k); }
        x.strokeStyle = 'rgba(60,56,46,.55)'; x.lineWidth = 0.0025 * k; for (const px of [-0.5, -0.04, 0.165, 0.56]) { x.beginPath(); x.moveTo(X(px), 0); x.lineTo(X(px), Yc(Y(-0.455))); x.stroke(); }
        for (let i = 0; i < 260; i++) { const px = rnd() * X(0.6), py = rnd() * Yc(Y(-0.455)); x.fillStyle = rnd() < 0.5 ? 'rgba(70,62,48,.22)' : 'rgba(255,252,240,.3)'; x.fillRect(px, py, 2 + rnd() * 0.012 * k, 1 + rnd() * 2); }
        x.strokeStyle = '#77746a'; x.lineWidth = 0.004 * k; x.strokeRect(X(0.22), Yc(Y(-0.23)), 0.31 * k, 0.18 * k); x.fillStyle = '#4a4d50'; x.fillRect(X(0.35), Yc(Y(-0.25)), 0.05 * k, 0.012 * k);
      });
      dial('asi', x0 - 0.096, Y(-0.222), r); dial('att', x0, Y(-0.222), r); dial('alt', x0 + 0.096, Y(-0.222), r);
      dial('tc', x0 - 0.096, Y(-0.317), r); dial('hdg', x0, Y(-0.317), r); dial('vsi', x0 + 0.096, Y(-0.317), r);
      dial('clock', x0 - 0.19, Y(-0.21), 0.028); dial('fuel', x0 - 0.19, Y(-0.29), 0.034);
      dial('nav1', x0 + 0.19, Y(-0.214), 0.039); dial('nav2', x0 + 0.19, Y(-0.31), 0.039); dial('rpm', x0 + 0.215, Y(-0.395), 0.039);
      screen(make('gps', 512), 0.085, Y(-0.248), 0.14, 0.14, pz + 0.006); screen(make('radio', 256), 0.085, Y(-0.375), 0.14, 0.09, pz + 0.006);
      shield(1.22, top, 0.27, '#44474a', 0.03);
      // the compass hanging in the windscreen
      { const g = make('compass', 192); fixed.push(rod([0, Y(0.3), e.z - 0.55], [0, Y(0.19), e.z - 0.6], 0.006, '#222'), box(0.085, 0.055, 0.05, 0, Y(0.17), e.z - 0.63, '#1a1b1d')); screen(g, 0, Y(0.17), 0.062, 0.036, e.z - 0.606, false); }
      // the windscreen posts, the roof, the doors and their window frames
      const LINE = '#b3b0a5', W = 0.6;
      for (const s of [-1, 1]) {
        fixed.push(rod([s * W, Y(top - 0.02), e.z - 0.64], [s * 0.56, Y(0.4), e.z - 0.22], 0.015, LINE, { r: 0.85 }),
          tube([[s * 0.56, Y(0.4), e.z - 0.22], [s * 0.6, Y(0.4), e.z + 0.2], [s * 0.57, Y(0.37), e.z + 0.75]], 0.022, LINE),
          rod([s * W, Y(-0.135), pz + 0.02], [s * W, Y(-0.135), e.z + 0.85], 0.016, '#4a4c4e', { r: 0.9 }),
          rod([s * 0.61, Y(-0.13), e.z + 0.2], [s * 0.575, Y(0.39), e.z + 0.24], 0.022, LINE),
          quad([s * W, Y(-0.12), pz - 0.05], [s * W, Y(-0.12), e.z + 0.9], [s * 0.56, Y(-0.95), e.z + 0.9], [s * 0.54, Y(-0.95), pz - 0.05], '#9a968a'),
          box(0.035, 0.05, 0.42, s * 0.575, Y(-0.33), e.z - 0.02, '#5c5f63', { round: 0.012 }), box(0.03, 0.024, 0.09, s * 0.57, Y(-0.21), e.z - 0.36, '#2a2c2f'));
      }
      fixed.push(quad([-0.56, Y(0.4), e.z - 0.2], [0.56, Y(0.4), e.z - 0.2], [0.55, Y(0.38), e.z + 0.9], [-0.55, Y(0.38), e.z + 0.9], '#d5d2c6'),
        rod([-0.56, Y(0.4), e.z - 0.22], [0.56, Y(0.4), e.z - 0.22], 0.024, LINE),
        quad([-0.6, Y(-0.66), pz - 0.01], [0.6, Y(-0.66), pz - 0.01], [0.56, Y(-0.95), pz - 0.2], [-0.56, Y(-0.95), pz - 0.2], '#33363a'),
        quad([-0.56, Y(-0.95), pz - 0.2], [0.56, Y(-0.95), pz - 0.2], [0.56, Y(-0.95), e.z + 1], [-0.56, Y(-0.95), e.z + 1], '#2b2d30'),
        quad([-0.6, Y(-0.95), e.z + 0.9], [0.6, Y(-0.95), e.z + 0.9], [0.56, Y(-0.15), e.z + 0.95], [-0.56, Y(-0.15), e.z + 0.95], '#77746a'),
        // the other seat
        box(0.42, 0.62, 0.13, -x0, Y(-0.45), e.z + 0.28, '#4a515a', { rx: -0.12 }), box(0.44, 0.11, 0.44, -x0, Y(-0.72), e.z + 0.06, '#4a515a'), box(0.3, 0.05, 0.56, 0, Y(-0.72), pz + 0.34, '#3b3e42', { round: 0.012 }));
      // the pilot's knees
      for (const dx of [-0.11, 0.11]) fixed.push(rod([x0 + dx * 0.7, Y(-0.74), e.z + 0.02], [x0 + dx * 1.3, Y(-0.6), e.z - 0.36], 0.07, '#31404f', { r2: 0.055, r: 0.95 }), rod([x0 + dx * 1.3, Y(-0.6), e.z - 0.36], [x0 + dx, Y(-0.9), pz + 0.12], 0.052, '#31404f', { r2: 0.04, r: 0.95 }));
      // yokes
      for (const x of [x0, -x0]) {
        const col = part([x, Y(-0.405), pz], [rod([0, 0, -0.02], [0, 0, 0.09], 0.015, '#4a4d52', { m: 0.3, r: 0.45 })]);
        const horns = part([0, 0, 0.1], [tube([[-0.135, 0.075, 0.012], [-0.142, 0.015, 0], [-0.11, -0.028, 0], [-0.045, -0.026, 0], [0, -0.004, 0], [0.045, -0.026, 0], [0.11, -0.028, 0], [0.142, 0.015, 0], [0.135, 0.075, 0.012]], 0.016, '#202225', { r: 0.55 }),
          box(0.07, 0.045, 0.03, 0, -0.005, 0.004, '#2c2f33'), ball(0.005, 0.005, 0.004, -0.135, 0.075, 0.03, '#c4261d'), ball(0.022, 0.032, 0.026, -0.14, 0.02, 0.004, '#16171a', { r: 0.7 }), ball(0.022, 0.032, 0.026, 0.14, 0.02, 0.004, '#16171a', { r: 0.7 })], col);
        horns.scale.x = 0.85;
        moving.push({ g: col, f: c => { col.position.z = pz - c.pitch * 0.055; horns.rotation.z = -c.roll * 1.1; } });
      }
      knob(-0.025, Y(-0.465), '#161719', c => 1 - c.throttle); knob(0.06, Y(-0.465), '#b5261e', () => 0.1);
      { const g = part([0.166, Y(-0.45), pz + 0.02], [box(0.05, 0.012, 0.02, 0.008, 0, 0, '#e8e8e0', { round: 0.004 })]); moving.push({ g, f: c => { g.position.y = Y(-0.45 - c.flaps * 0.033); } }); }
      wheel(0.02, Y(-0.66), pz + 0.16, 0.085, '#3b3e42'); pedals(x0, Y(-0.82), pz - 0.06); pedals(-x0, Y(-0.82), pz - 0.06);
      zoom = { yaw: 0, pitch: -Math.atan(0.262 / 0.70), fov: 22 };
    } else if (id === 'tussock') {
      const r = 0.0405, top = -0.145, TUBE = '#3d5a46';
      face(-0.36, 0.36, Y(-0.46), Y(-0.172), pz, low ? 800 : 1600, (x, X, Yc, k) => {
        x.fillStyle = '#4c7a5e'; x.fillRect(0, 0, X(0.36), Yc(Y(-0.46))); grain(x, X(0.36), Yc(Y(-0.46)), 8000);
        for (let i = 0; i < 520; i++) { x.fillStyle = 'rgba(190,195,185,' + (0.2 + rnd() * 0.5) + ')'; const side = rnd() * 4 | 0, px = side < 2 ? rnd() * X(0.36) : side === 2 ? rnd() * 0.01 * k : X(0.36) - rnd() * 0.01 * k, py = side >= 2 ? rnd() * Yc(Y(-0.46)) : side ? rnd() * 0.008 * k : Yc(Y(-0.46)) - rnd() * 0.008 * k; x.fillRect(px, py, 1 + rnd() * 5, 1 + rnd() * 2); }
        for (const px of [-0.345, -0.115, 0.115, 0.345]) for (const py of [-0.184, -0.44]) screw(x, X(px), Yc(Y(py)), 0.0045 * k);
        ['AIRSPEED', '', '', '', '', ''].length; label(x, S.reg, X(-0.24), Yc(Y(-0.31)), 0.018 * k, '#efe6cf'); label(x, 'MAGS   OFF R L BOTH', X(-0.22), Yc(Y(-0.38)), 0.01 * k, '#efe6cf'); x.fillStyle = '#1b1c1e'; x.beginPath(); x.arc(X(-0.22), Yc(Y(-0.35)), 0.016 * k, 0, PI * 2); x.fill(); x.fillStyle = '#c9cbc7'; x.fillRect(X(-0.222), Yc(Y(-0.337)), 0.004 * k, 0.016 * k);
        label(x, 'NO AEROBATICS', X(0.12), Yc(Y(-0.39)), 0.01 * k, '#efe6cf');
      });
      ['asi', 'att', 'alt', 'vsi', 'tc', 'rpm'].forEach((kind, i) => dial(kind, -0.234 + i * 0.0936, Y(-0.22), r));
      dial('fuel', 0, Y(-0.322), 0.037); dial('hdg', -0.105, Y(-0.322), 0.037);
      screen(make('gps', 512), 0.21, Y(-0.325), 0.092, 0.092, pz + 0.02); fixed.push(rod([0.3, Y(-0.34), pz], [0.245, Y(-0.33), pz + 0.015], 0.008, '#222'));
      shield(0.74, top, 0.2, '#424942', 0.025);
      { const g = make('compass', 192); fixed.push(rod([0, Y(0.33), e.z - 0.46], [0, Y(0.23), e.z - 0.5], 0.005, '#222'), box(0.075, 0.048, 0.045, 0, Y(0.212), e.z - 0.525, '#1a1b1d')); screen(g, 0, Y(0.212), 0.056, 0.031, e.z - 0.502, false); }
      for (const s of [-1, 1]) {
        fixed.push(rod([s * 0.37, Y(top - 0.02), e.z - 0.62], [s * 0.36, Y(0.36), e.z - 0.22], 0.014, TUBE),
          rod([s * 0.36, Y(0.36), e.z - 0.22], [s * 0.37, Y(0.36), e.z + 0.75], 0.016, TUBE), rod([s * 0.39, Y(-0.33), pz - 0.05], [s * 0.39, Y(-0.33), e.z + 0.8], 0.016, TUBE),
          rod([s * 0.39, Y(-0.33), e.z + 0.12], [s * 0.36, Y(0.36), e.z + 0.14], 0.014, TUBE), rod([s * 0.39, Y(-0.33), e.z - 0.4], [s * 0.38, Y(-0.9), e.z - 0.1], 0.014, TUBE), rod([s * 0.36, Y(0.36), e.z - 0.22], [0, Y(0.37), e.z + 0.14], 0.012, TUBE),
          quad([s * 0.39, Y(-0.33), pz - 0.05], [s * 0.39, Y(-0.33), e.z + 0.9], [s * 0.36, Y(-0.95), e.z + 0.9], [s * 0.36, Y(-0.95), pz - 0.05], '#4c6655'),
          rod([s * 0.37, Y(top - 0.02), e.z - 0.62], [s * 0.39, Y(-0.33), pz - 0.05], 0.014, TUBE));
      }
      fixed.push(rod([-0.36, Y(0.36), e.z - 0.22], [0.36, Y(0.36), e.z - 0.22], 0.016, TUBE), rod([-0.36, Y(0.36), e.z + 0.14], [0.36, Y(0.36), e.z + 0.14], 0.014, TUBE),
        quad([-0.37, Y(0.37), e.z + 0.45], [0.37, Y(0.37), e.z + 0.45], [0.36, Y(0.3), e.z + 1], [-0.36, Y(0.3), e.z + 1], '#d9d0b6'),
        quad([-0.37, Y(-0.46), pz], [0.37, Y(-0.46), pz], [0.36, Y(-0.95), pz - 0.2], [-0.36, Y(-0.95), pz - 0.2], '#2f3a32'),
        quad([-0.36, Y(-0.95), pz - 0.2], [0.36, Y(-0.95), pz - 0.2], [0.36, Y(-0.95), e.z + 1], [-0.36, Y(-0.95), e.z + 1], '#5a4a34'),
        box(0.4, 0.5, 0.08, 0, Y(-0.45), e.z + 0.75, '#56533f'));
      for (const dx of [-0.11, 0.11]) fixed.push(rod([dx * 0.7, Y(-0.74), e.z + 0.05], [dx * 1.5, Y(-0.58), e.z - 0.32], 0.07, '#4a4336', { r2: 0.055, r: 0.95 }), rod([dx * 1.5, Y(-0.58), e.z - 0.32], [dx * 1.2, Y(-0.9), pz + 0.05], 0.052, '#4a4336', { r2: 0.04, r: 0.95 }));
      { const g = part([0, Y(-0.85), pz + 0.2], [rod([0, 0, 0], [0, 0.45, 0.03], 0.012, '#8d9296', { m: 0.7, r: 0.4 }), rod([0, 0.44, 0.03], [0, 0.555, 0.036], 0.019, '#17181a', { r: 0.9 }), ball(0.02, 0.017, 0.02, 0, 0.558, 0.036, '#17181a'), ball(0.006, 0.005, 0.006, 0.008, 0.574, 0.04, '#c4261d')]); moving.push({ g, f: c => { g.rotation.x = c.pitch * 0.28; g.rotation.z = -c.roll * 0.3; } }); }
      { const g = part([-0.355, Y(-0.4), e.z - 0.36], [rod([0, 0, 0], [0.02, 0.12, 0], 0.008, '#b9bdc1', { m: 0.9, r: 0.3 }), ball(0.024, 0.024, 0.024, 0.022, 0.135, 0, '#161719')]); moving.push({ g, f: c => { g.rotation.x = 0.6 - c.throttle * 1.2; } }); fixed.push(box(0.03, 0.05, 0.22, -0.375, Y(-0.41), e.z - 0.36, '#2c2f2c')); }
      { const g = part([-0.34, Y(-0.9), e.z - 0.1], [rod([0, 0, 0], [0, 0.34, -0.1], 0.012, '#8d9296', { m: 0.8, r: 0.35 }), rod([0, 0.33, -0.097], [0, 0.42, -0.125], 0.017, '#17181a')]); moving.push({ g, f: c => { g.rotation.x = c.flaps * 0.35; } }); }
      wheel(-0.33, Y(-0.55), e.z - 0.05, 0.06, '#56533f'); pedals(0, Y(-0.82), pz - 0.06);
      zoom = { yaw: 0, pitch: -Math.atan(0.25 / 0.70), fov: 32 };
    } else {
      const BLUE = '#56657c', top = -0.128, x0 = e.x;
      face(-0.95, 0.95, Y(-0.66), Y(-0.18), pz, low ? 500 : 1000, (x, X, Yc, k) => {
        x.fillStyle = BLUE; x.fillRect(0, 0, X(0.95), Yc(Y(-0.66))); grain(x, X(0.95), Yc(Y(-0.66)), 9000);
        x.strokeStyle = 'rgba(20,25,35,.55)'; x.lineWidth = 0.003 * k; for (const px of [-0.67, -0.245, -0.11, 0.11, 0.245, 0.67]) { x.beginPath(); x.moveTo(X(px), 0); x.lineTo(X(px), Yc(Y(-0.66))); x.stroke(); }
        for (let px = -0.92; px < 0.94; px += 0.115) for (const py of [-0.19, -0.43]) screw(x, X(px), Yc(Y(py)), 0.0035 * k);
        label(x, 'LDG GEAR', X(0.175), Yc(Y(-0.205)), 0.014 * k, '#fff'); label(x, 'UP', X(0.205), Yc(Y(-0.25)), 0.012 * k, '#fff'); label(x, 'DOWN', X(0.21), Yc(Y(-0.38)), 0.012 * k, '#fff'); x.fillStyle = '#14161a'; x.fillRect(X(0.165), Yc(Y(-0.23)), 0.018 * k, 0.17 * k);
        label(x, 'STBY', X(-0.178), Yc(Y(-0.205)), 0.012 * k, '#fff'); label(x, S.reg, X(-0.168), Yc(Y(-0.425)), 0.015 * k, '#fff'); label(x, 'AUTO BRK   LO  MED  MAX', X(0.175), Yc(Y(-0.43)), 0.01 * k, '#fff'); for (let i = 0; i < 3; i++) { x.fillStyle = '#14161a'; x.fillRect(X(0.135 + i * 0.033), Yc(Y(-0.445)), 0.026 * k, 0.022 * k); }
        for (const px of [-0.82, 0.82]) { x.fillStyle = '#1d222b'; x.fillRect(X(px - 0.03), Yc(Y(-0.255)), 0.06 * k, 0.065 * k); label(x, 'CHRONO', X(px), Yc(Y(-0.24)), 0.012 * k, '#fff'); }
      });
      const pfd = make('pfd', 512), nd = make('nd', 512), ewd = make('ewd', 512), sd = make('sd', 512), w = 0.224, y = Y(-0.322);
      screen(pfd, x0 - 0.05, y, w, w, pz); screen(nd, x0 + 0.195, y, w, w, pz); screen(ewd, 0, y, w, w, pz); screen(sd, 0, Y(-0.575), w, w, pz);
      screen(nd, -x0 - 0.195, y, w, w, pz); screen(pfd, -x0 + 0.05, y, w, w, pz);
      dial('att', -0.174, Y(-0.262), 0.033); dial('alt', -0.174, Y(-0.35), 0.033);
      for (const s of [-1, 1]) dial('clock', s * 0.82, Y(-0.29), 0.016);
      shield(1.9, top, 0.36, '#454e5d', 0.04);
      // the autopilot's panel on the glareshield's face
      fixed.push(box(0.62, 0.075, 0.05, 0, Y(top - 0.028), pz + 0.045, '#343d4b', { round: 0.008 })); screen(make('fcu', 1024), 0, Y(top - 0.028), 0.56, 0.07, pz + 0.067, false);
      const g = part([0.175, Y(-0.31), pz + 0.01], [rod([0, 0, 0], [0, 0, 0.06], 0.008, '#c4c8cc', { m: 0.9 }), lathe([[0, 0.085], [0.016, 0.083], [0.022, 0.07], [0.012, 0.058]], 20, 0, 0, 0, '#e9ebe6', 0.4)]); moving.push({ g, f: (c, o) => { g.position.y = Y(-0.36 + 0.09 * (1 - c.gear)); } });
      // the windscreen: two big panes between a centre post and the corner posts, a header over them, then the side windows
      const FR = '#5b6472', H = 0.215, hz = e.z - 0.58;
      for (const s of [-1, 1]) {
        fixed.push(rod([s * 0.99, Y(top - 0.04), pz - 0.02], [s * 0.86, Y(H), hz], 0.022, FR, { sz: 1.3 }),
          rod([s * 0.86, Y(H), hz], [s * 0.45, Y(H + 0.022), hz - 0.03], 0.02, FR), rod([s * 0.45, Y(H + 0.022), hz - 0.03], [0, Y(H + 0.03), hz - 0.04], 0.02, FR),
          rod([s * 0.86, Y(H), hz], [s * 1.08, Y(H + 0.04), e.z + 0.15], 0.024, FR), rod([s * 1.22, Y(-0.17), e.z - 0.2], [s * 1.08, Y(H + 0.04), e.z - 0.12], 0.02, FR),
          rod([s * 1.24, Y(-0.18), pz - 0.05], [s * 1.26, Y(-0.18), e.z + 0.6], 0.03, FR),
          quad([s * 1.25, Y(-0.18), pz - 0.1], [s * 1.27, Y(-0.18), e.z + 0.8], [s * 1.15, Y(-1.05), e.z + 0.8], [s * 1.1, Y(-1.05), pz - 0.1], '#6b7688'),
          quad([s * 1.08, Y(H + 0.04), e.z + 0.15], [s * 1.27, Y(-0.18), e.z + 0.45], [s * 1.2, Y(-0.18), e.z + 0.8], [s * 0.9, Y(0.45), e.z + 0.8], '#8b94a3'),
          // side console
          box(0.24, 0.1, 0.8, s * 1.1, Y(-0.55), e.z - 0.2, '#4a5466', { round: 0.02 }));
      }
      fixed.push(rod([0, Y(top - 0.05), pz - 0.3], [0, Y(H + 0.03), hz - 0.04], 0.016, FR, { sz: 1.6 }),
        quad([-0.86, Y(H + 0.01), hz], [0.86, Y(H + 0.01), hz], [1.0, Y(0.5), e.z + 0.2], [-1.0, Y(0.5), e.z + 0.2], '#4a5363'),
        quad([-1.0, Y(0.5), e.z + 0.2], [1.0, Y(0.5), e.z + 0.2], [0.9, Y(0.55), e.z + 0.8], [-0.9, Y(0.55), e.z + 0.8], '#5d6879'),
        quad([-1.15, Y(-0.66), pz - 0.01], [1.15, Y(-0.66), pz - 0.01], [1.1, Y(-1.05), pz - 0.25], [-1.1, Y(-1.05), pz - 0.25], '#3a414d'),
        quad([-1.15, Y(-1.05), pz - 0.25], [1.15, Y(-1.05), pz - 0.25], [1.15, Y(-1.05), e.z + 0.9], [-1.15, Y(-1.05), e.z + 0.9], '#34383f'),
        box(0.48, 0.2, 0.75, 0, Y(-0.72), pz + 0.4, '#4a5466', { round: 0.02 }), box(0.46, 0.72, 0.14, -x0, Y(-0.52), e.z + 0.3, '#3a4250', { rx: -0.12 }));
      // the overhead panel's buttons
      { const list = []; for (let i = 0; i < 9; i++) for (let j = 0; j < 7; j++) { const on = rnd() < 0.18; list.push(box(0.034, 0.008, 0.034, -0.36 + i * 0.09, Y(0.33) + j * 0.028, e.z - 0.34 + j * 0.085, on ? '#7fd8a0' : '#20252e', { round: 0.002, e: on ? 0.6 : 0 })); } fixed.push(...list); }
      for (const dx of [-0.11, 0.11]) fixed.push(rod([x0 + dx, Y(-0.82), e.z + 0.02], [x0 + dx * 1.3, Y(-0.72), e.z - 0.38], 0.072, '#1f2740', { r2: 0.058, r: 0.95 }));
      // the sidestick on the left wall, the thrust levers, speedbrake, flap lever and trim wheels
      { const g2 = part([-1.04, Y(-0.5), e.z - 0.36], [rod([0, 0, 0], [0, 0.07, -0.005], 0.012, '#222'), rod([0, 0.06, -0.004], [0.012, 0.18, -0.012], 0.024, '#15161a', { r: 0.8 }), ball(0.028, 0.022, 0.03, 0.012, 0.185, -0.012, '#15161a'), ball(0.008, 0.008, 0.008, 0.03, 0.195, 0.004, '#c4261d')]); moving.push({ g: g2, f: c => { g2.rotation.x = c.pitch * 0.25; g2.rotation.z = -c.roll * 0.25; } }); }
      for (const s of [-1, 1]) { const t = part([s * 0.038, Y(-0.66), pz + 0.42], [box(0.022, 0.17, 0.028, 0, 0.085, 0, '#c4c8cc', { m: 0.7, r: 0.35 }), box(0.052, 0.05, 0.075, 0, 0.19, 0, '#dfe2df', { round: 0.016 }), box(0.012, 0.022, 0.02, s * 0.034, 0.19, 0, '#c4261d')]); moving.push({ g: t, f: c => { t.rotation.x = 0.55 - c.throttle * 1.1 + (c.reverse ? 0.3 : 0); } }); }
      { const t = part([-0.14, Y(-0.67), pz + 0.45], [box(0.014, 0.1, 0.016, 0, 0.05, 0, '#c4c8cc', { m: 0.7 }), box(0.055, 0.03, 0.035, 0, 0.11, 0, '#e9ebe6')]); moving.push({ g: t, f: c => { t.rotation.x = -0.35 + c.spoilers * 0.9; } }); }
      { const t = part([0.14, Y(-0.62), pz + 0.4], [box(0.014, 0.075, 0.016, 0, 0.035, 0, '#c4c8cc', { m: 0.7 }), box(0.05, 0.035, 0.03, 0, 0.085, 0, '#e9ebe6')]); moving.push({ g: t, f: c => { t.position.z = pz + 0.3 + c.flaps * 0.07; } }); }
      for (const s of [-1, 1]) wheel(s * 0.215, Y(-0.7), pz + 0.34, 0.085, '#e9ebe6');
      pedals(x0, Y(-0.9), pz - 0.1); pedals(-x0, Y(-0.9), pz - 0.1);
      zoom = { yaw: 0.07, pitch: -Math.atan(0.322 / 0.70), fov: 25 };
    }
    { const o = add(MK.join(fixed), trim); o.name = 'fixed'; }
    if (!low) { let n = 0; for (const g of sheens) n += g.attributes.position.count; const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), idx = []; let v = 0;
      for (const g of sheens) { pos.set(g.attributes.position.array, v * 3); uv.set(g.attributes.uv.array, v * 2); for (const i of g.index.array) idx.push(i + v); v += g.attributes.position.count; g.dispose(); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); g.setIndex(idx); const o = add(g, sheen); o.castShadow = o.receiveShadow = false; o.renderOrder = 2; }

    // ---- rain on the windscreen: drops and runs, sliding back with speed
    const rc = document.createElement('canvas'); rc.width = rc.height = 512; const rx = rc.getContext('2d');
    for (let i = 0; i < 520; i++) { const px = rnd() * 512, py = rnd() * 512, r = 1 + rnd() * rnd() * 5; rx.fillStyle = 'rgba(215,230,240,.35)'; rx.beginPath(); rx.ellipse(px, py, r * 0.8, r, 0, 0, PI * 2); rx.fill(); rx.fillStyle = 'rgba(255,255,255,.75)'; rx.fillRect(px - r * 0.4, py - r * 0.6, Math.max(1, r * 0.4), Math.max(1, r * 0.4));
      if (r > 3.2) { const g = rx.createLinearGradient(0, py, 0, py + 70); g.addColorStop(0, 'rgba(215,230,240,0)'); g.addColorStop(1, 'rgba(215,230,240,.25)'); rx.fillStyle = g; rx.fillRect(px - 1, py - 70, 2, 70); } }
    const rainTex = keep(CW.tex(rc)); rainTex.wrapS = rainTex.wrapT = THREE.RepeatWrapping; rainTex.repeat.set(2, 1);
    const rainMat = keep(new THREE.MeshBasicMaterial({ map: rainTex, transparent: true, depthWrite: false, opacity: 0, side: THREE.DoubleSide }));
    const half = S.jet ? 1.1 : id === 'primer' ? 0.58 : 0.37, rows = [];
    for (const [yy, zz, v] of [[Y(-0.16), pz - 0.22, 0], [Y(0.09), e.z - 0.62, 0.55], [Y(0.215), e.z - 0.57, 1]]) { const row = []; for (let i = 0; i <= 8; i++) { const u = i / 8 * 2 - 1; row.push([u * half, yy, zz + u * u * 0.1, i / 8, v]); } rows.push(row); }
    const rain = add(grid(rows, [0, 0, 1]), rainMat); rain.castShadow = rain.receiveShadow = false; rain.visible = false; rain.renderOrder = 3;

    const sun = { dir: {} };
    let night = -1;
    return {
      root, zoom,
      update(craft, sim, dt) {
        if (!craft) return;
        const c = craft.controls, o = craft.out;
        for (const m of moving) m.f(c, o);
        for (const g of gauges) g.draw(craft, sim);
        CW.sunAt(CW.wx.hour, sun);
        const n = sun.moon ? 1 : 1 - CW.smooth(0.0, 0.16, sun.el);
        if (Math.abs(n - night) > 0.01) {                  // the panel lights: warm white, dim
          night = n;
          for (const m of lit) m.color.setRGB(lerp(1.5, 0.55, n), lerp(1.5, 0.48, n), lerp(1.5, 0.36, n));
          for (const m of panelMats) m.emissive.setRGB(lerp(0.75, 0.09, n), lerp(0.66, 0.07, n), lerp(0.55, 0.045, n));      // by day, the light that bounces round a cabin
          trim.userData.glow.value.setRGB(lerp(0.55, 0.018, n), lerp(0.5, 0.014, n), lerp(0.44, 0.01, n)); sheen.opacity = lerp(0.45, 0.08, n);
        }
        const wet = CW.wx.rain;
        rain.visible = wet > 0.02;
        if (rain.visible) { rainMat.opacity = Math.min(0.75, wet); rainTex.offset.y = (rainTex.offset.y - dt * (0.03 + o.ias * 0.012)) % 1; }
      },
      dispose() { for (const x of own) x.dispose(); root.clear(); }
    };
  };
})();
