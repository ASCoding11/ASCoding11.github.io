/* Crosswind instruments: faces and screens drawn on canvases. CW.Gauges.make(kind, size) -> { texture, canvas, draw(craft, sim, force) }.
   The unmoving part of a dial is painted once; needles go over it, only when a reading has changed, at most 30 times a second
   (10 for the slower ones). CW.Gauges.mark(name, value|null) puts the magenta chevron at a target: 'ias' m/s, 'alt' m,
   'hdg' rad, 'vs' m/s, 'power' 0..1. */
(function () {
  'use strict';
  const G = CW.Gauges = {};
  const PI = Math.PI, D = CW.DEG, { clamp, lerp } = CW;
  const WHITE = '#f4f4ee', FACE = '#101214', MAG = '#ff3fc4', GREEN = '#35e06a', CYAN = '#38d6ff', AMBER = '#ffb52e', RED = '#ff3b30', SKY = '#1b76c9', SOIL = '#8a5a2b';
  const marks = {};
  G.mark = (name, value) => { marks[name] = value == null ? null : value; };
  const F = (px, w) => (w || 700) + ' ' + px + 'px B612,Verdana,sans-serif';
  const kt = v => CW.kt(v), ft = v => CW.ft(v), fpm = v => CW.fpm(v);

  // ---------------------------------------------------------------- drawing helpers, in a 200 x 200 dial
  const text = (x, s, px, py, size, col, align) => { x.font = F(size); x.fillStyle = col || WHITE; x.textAlign = align || 'center'; x.textBaseline = 'middle'; x.fillText(s, px, py); };
  const line = (x, a, b, c, d, col, w) => { x.strokeStyle = col || WHITE; x.lineWidth = w || 2; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); };
  const spoke = (x, ang, r0, r1, col, w) => { const s = Math.sin(ang), c = -Math.cos(ang); line(x, 100 + s * r0, 100 + c * r0, 100 + s * r1, 100 + c * r1, col, w); };
  const arc = (x, a0, a1, r, col, w) => { x.strokeStyle = col; x.lineWidth = w; x.beginPath(); x.arc(100, 100, r, a0 - PI / 2, a1 - PI / 2); x.stroke(); };
  function face(x) { x.fillStyle = FACE; x.beginPath(); x.arc(100, 100, 100, 0, PI * 2); x.fill(); }
  function needle(x, ang, len, w, col, tail) {
    x.save(); x.translate(100, 100); x.rotate(ang); x.fillStyle = 'rgba(0,0,0,.45)'; const t = tail == null ? 18 : tail;
    for (const [dx, c] of [[3, 'rgba(0,0,0,.45)'], [0, col || WHITE]]) { x.fillStyle = c; x.beginPath(); x.moveTo(dx - w, t); x.lineTo(dx - w * 0.75, -len * 0.72); x.lineTo(dx, -len); x.lineTo(dx + w * 0.75, -len * 0.72); x.lineTo(dx + w, t); x.fill(); }
    x.fillStyle = '#2a2d31'; x.beginPath(); x.arc(0, 0, 8, 0, PI * 2); x.fill(); x.restore();
  }
  const bug = (x, ang, r) => { x.save(); x.translate(100, 100); x.rotate(ang); x.fillStyle = MAG; x.beginPath(); x.moveTo(0, -r + 14); x.lineTo(-9, -r); x.lineTo(9, -r); x.fill(); x.restore(); };
  const scale = (x, from, to, major, minor, angle, label, size) => {
    for (let v = from; v <= to + 1e-6; v += minor) spoke(x, angle(v), 86, 94, WHITE, 1.6);
    for (let v = from; v <= to + 1e-6; v += major) { const a = angle(v); spoke(x, a, 79, 94, WHITE, 3.4); const s = label(v); if (s !== '') text(x, s, 100 + Math.sin(a) * 63, 100 - Math.cos(a) * 63, size || 17); }
  };
  const ap = {};
  const approach = (craft, sim) => sim.tuned ? CW.nav.approach(craft.pos, sim.tuned, ap) : null;

  // ---------------------------------------------------------------- the round dials: { bg(x, craft id), key(craft, sim) -> number, fg(x, craft, sim) }
  const ASI = { primer: { max: 200, white: [40, 85], green: [48, 129], yellow: [129, 163] }, tussock: { max: 160, white: [37, 74], green: [41, 105], yellow: [105, 133] }, isobar: { max: 400 } };
  const asiAng = (v, m) => (20 + clamp(v, 0, m) / m * 320) * D;
  const hash = (a, b, c, d) => ((a * 8191 + b) * 131 + c) * 67 + (d || 0);
  const R = Math.round;
  const KINDS = {
    asi: {
      bg(x, id) { const s = ASI[id], a = v => asiAng(v, s.max); face(x); if (s.white) { arc(x, a(s.white[0]), a(s.white[1]), 83, WHITE, 6); arc(x, a(s.green[0]), a(s.green[1]), 90, '#2fb457', 7); arc(x, a(s.yellow[0]), a(s.yellow[1]), 90, '#f2c31a', 7); spoke(x, a(s.yellow[1]), 76, 97, RED, 5); }
        scale(x, 20, s.max, 20, 10, a, v => v % 40 === 0 ? v : '', 19); text(x, 'AIRSPEED', 100, 68, 11); text(x, 'KNOTS', 100, 136, 12); },
      key: c => R(kt(c.out.ias) * 4) * 1000 + R(kt(marks.ias || 0)),
      fg(x, c) { const s = ASI[c.id]; if (marks.ias != null) bug(x, asiAng(kt(marks.ias), s.max), 99); needle(x, asiAng(kt(c.out.ias), s.max), 82, 4); }
    },
    att: {
      bg(x) { face(x); },
      key: c => hash(R(c.out.pitch / D * 4), R(c.out.bank / D * 2), 0),
      fg(x, c) {
        const p = clamp(c.out.pitch / D, -60, 60), b = c.out.bank;
        x.save(); x.beginPath(); x.arc(100, 100, 92, 0, PI * 2); x.clip(); x.translate(100, 100); x.rotate(-b); x.translate(0, p * 2.4);
        x.fillStyle = SKY; x.fillRect(-200, -300, 400, 300); x.fillStyle = SOIL; x.fillRect(-200, 0, 400, 300); line(x, -200, 0, 200, 0, WHITE, 3);
        for (let q = -30; q <= 30; q += 5) if (q) { const w = q % 10 ? 12 : 28; line(x, -w, -q * 2.4, w, -q * 2.4, WHITE, 2); if (q % 10 === 0) { text(x, Math.abs(q), -42, -q * 2.4, 11); text(x, Math.abs(q), 42, -q * 2.4, 11); } }
        x.restore();
        // the roll ring and its pointer
        x.save(); x.translate(100, 100); x.rotate(-b); for (const q of [-60, -45, -30, -20, -10, 0, 10, 20, 30, 45, 60]) { const a = q * D, l = q % 30 ? 8 : 14; line(x, Math.sin(a) * (92 - l), -Math.cos(a) * (92 - l), Math.sin(a) * 92, -Math.cos(a) * 92, WHITE, q ? 2.2 : 4); } x.restore();
        x.fillStyle = '#ff9a1f'; x.beginPath(); x.moveTo(100, 24); x.lineTo(92, 40); x.lineTo(108, 40); x.fill();
        x.strokeStyle = '#111'; x.lineWidth = 10; for (let k = 0; k < 2; k++) { x.beginPath(); x.moveTo(46, 100); x.lineTo(80, 100); x.lineTo(100, 112); x.lineTo(120, 100); x.lineTo(154, 100); x.stroke(); x.strokeStyle = '#ffb52e'; x.lineWidth = 6; }
        x.fillStyle = '#ffb52e'; x.beginPath(); x.arc(100, 100, 4, 0, PI * 2); x.fill();
      }
    },
    alt: {
      bg(x) { face(x); scale(x, 0, 9, 1, 0.2, v => v * 36 * D, v => v === 10 ? '' : (v > 9.5 ? '' : R(v)), 21); text(x, 'ALT', 100, 70, 12); text(x, 'FEET', 100, 134, 11); x.fillStyle = '#000'; x.fillRect(122, 90, 38, 20); text(x, '29.92', 141, 101, 11); },
      key: c => R(ft(c.out.alt) / 5) * 100000 + R(ft(marks.alt || 0) / 10),
      fg(x, c) { const h = ft(c.out.alt); if (marks.alt != null) bug(x, (ft(marks.alt) % 1000) * 0.36 * D, 99); needle(x, h * 0.0036 * D, 50, 2.5, WHITE, 8); needle(x, h * 0.036 * D, 56, 7, WHITE, 14); needle(x, h * 0.36 * D, 86, 3.5); }
    },
    vsi: {
      bg(x) { face(x); const a = v => (270 + v * 0.085) * D; scale(x, -2000, 2000, 500, 100, a, v => Math.abs(v) % 1000 === 0 || Math.abs(v) === 500 ? String(Math.abs(v) / 100) : '', 19); text(x, 'VERTICAL SPEED', 112, 72, 9); text(x, '100 FT/MIN', 112, 128, 9); text(x, 'UP', 62, 76, 11); text(x, 'DN', 62, 124, 11); },
      key: c => R(fpm(c.out.vs) / 20) * 10000 + R(fpm(marks.vs || 0) / 50),
      fg(x, c) { if (marks.vs != null) bug(x, (270 + clamp(fpm(marks.vs), -2000, 2000) * 0.085) * D, 99); needle(x, (270 + clamp(fpm(c.out.vs), -2000, 2000) * 0.085) * D, 82, 4); }
    },
    tc: {
      bg(x) { face(x); for (const q of [-110, -90, 90, 110]) spoke(x, q * D, 78, 94, WHITE, 4); text(x, 'L', 30, 148, 14); text(x, 'R', 170, 148, 14); text(x, '2 MIN', 100, 180, 11); text(x, 'TURN COORDINATOR', 100, 44, 9);
        x.strokeStyle = '#d8dccc'; x.lineWidth = 24; x.lineCap = 'round'; x.beginPath(); x.arc(100, 32, 112, PI / 2 - 0.3, PI / 2 + 0.3); x.stroke(); line(x, 88, 133, 88, 156, '#111', 3); line(x, 112, 133, 112, 156, '#111', 3); },
      key: c => hash(R(c.out.turn / D * 8), R(c.out.ball * 40), 0),
      fg(x, c) {
        const b = clamp(c.out.ball, -1, 1) * 0.24; x.fillStyle = '#0d0e10'; x.beginPath(); x.arc(100 + Math.sin(b) * 112, 32 + Math.cos(b) * 112, 10.5, 0, PI * 2); x.fill();
        x.save(); x.translate(100, 100); x.rotate(clamp(c.out.turn / (3 * D), -1.8, 1.8) * 20 * D); line(x, -68, 0, 68, 0, WHITE, 7); line(x, 0, -20, 0, 4, WHITE, 5); line(x, -16, -16, 16, -16, WHITE, 4); x.fillStyle = WHITE; x.beginPath(); x.arc(0, 0, 9, 0, PI * 2); x.fill(); x.restore();
      }
    },
    hdg: {
      bg(x) { face(x); },
      key: c => R(c.out.hdg / D * 2) * 1000 + (marks.hdg == null ? 999 : R(marks.hdg / D)),
      fg(x, c) {
        x.save(); x.translate(100, 100); x.rotate(-c.out.hdg); x.translate(-100, -100);
        for (let q = 0; q < 360; q += 5) spoke(x, q * D, q % 10 ? 87 : 81, 95, WHITE, q % 10 ? 1.6 : 2.6);
        for (let q = 0; q < 360; q += 30) { x.save(); x.translate(100, 100); x.rotate(q * D); text(x, q % 90 ? q / 10 : 'NESW'[q / 90], 0, -66, q % 90 ? 17 : 21); x.restore(); }
        if (marks.hdg != null) bug(x, marks.hdg, 99);
        x.restore();
        x.strokeStyle = '#ffb52e'; x.lineWidth = 4; x.beginPath(); x.moveTo(100, 56); x.lineTo(100, 140); x.moveTo(72, 100); x.lineTo(128, 100); x.moveTo(86, 130); x.lineTo(114, 130); x.stroke(); spoke(x, 0, 80, 98, '#ffb52e', 5);
      }
    },
    clock: {
      bg(x) { face(x); scale(x, 0, 11, 3, 1, v => v * 30 * D, v => v || 12, 20); },
      key: (c, s) => R(CW.wx.hour * 3600 + s.t),
      fg(x, c, s) { const t = CW.wx.hour * 3600 + s.t; needle(x, t / 43200 * PI * 2, 48, 6, WHITE, 10); needle(x, t / 3600 * PI * 2, 76, 4); needle(x, t / 60 * PI * 2, 82, 1.5, RED); }
    },
    fuel: {
      bg(x) { face(x); for (const [cx, t] of [[55, 'FUEL'], [145, 'OIL °C']]) { for (let i = 0; i <= 4; i++) { const a = (-60 + i * 30) * D; line(x, cx + Math.sin(a) * 34, 120 - Math.cos(a) * 34, cx + Math.sin(a) * 42, 120 - Math.cos(a) * 42, WHITE, 3); } text(x, t, cx, 142, 13); }
        text(x, 'E', 20, 112, 14); text(x, 'F', 90, 112, 14); line(x, 140, 80, 162, 85, '#2fb457', 5); },
      key: c => R(fuelFrac(c) * 100) * 1000 + R(c.out.oilT),
      fg(x, c) { for (const [cx, f] of [[55, fuelFrac(c)], [145, clamp((c.out.oilT - 20) / 110, 0, 1)]]) { const a = (-60 + f * 120) * D; line(x, cx, 120, cx + Math.sin(a) * 38, 120 - Math.cos(a) * 38, '#fff', 4); x.fillStyle = '#444'; x.beginPath(); x.arc(cx, 120, 6, 0, PI * 2); x.fill(); } }
    },
    rpm: {
      bg(x) { face(x); const a = v => (-135 + v / 3500 * 270) * D; arc(x, a(2100), a(2700), 90, '#2fb457', 7); spoke(x, a(2700), 76, 97, RED, 5); scale(x, 0, 3500, 500, 100, a, v => v / 100, 19); text(x, 'RPM x100', 100, 140, 13); },
      key: c => R(c.out.rpm[0] / 10) * 1000 + R((marks.power || 0) * 100),
      fg(x, c) { const a = v => (-135 + clamp(v, 0, 3500) / 3500 * 270) * D; if (marks.power != null) bug(x, a(lerp(c.spec.rpmIdle, c.spec.rpmMax, marks.power)), 99); needle(x, a(c.out.rpm[0]), 82, 4.5); }
    },
    nav1: { bg(x) { cdi(x, true); }, key: navKey, fg(x, c, s) { cdiNeedles(x, c, s, true); } },
    nav2: { bg(x) { cdi(x, false); }, key: navKey, fg(x, c, s) { cdiNeedles(x, c, s, false); } },
    compass: {
      bg(x) { x.fillStyle = '#0c0d0e'; x.fillRect(0, 0, 200, 200); },
      key: c => R(c.out.hdg / D),
      fg(x, c) { const h = c.out.hdg / D; for (let q = -45; q <= 45; q += 5) { const v = Math.round(h / 5) * 5 + q, px = 100 + (v - h) * 2.6, w = ((v % 360) + 360) % 360; line(x, px, 78, px, w % 10 ? 92 : 100, WHITE, 3); if (w % 30 === 0) text(x, w % 90 ? w / 10 : 'NESW'[w / 90], px, 128, 34); } line(x, 100, 60, 100, 150, '#ffb52e', 4); }
    },
    gps: {
      bg(x) { x.fillStyle = '#000'; x.fillRect(0, 0, 200, 200); },
      key: c => hash(R(c.pos.x / 60), R(c.pos.z / 60), R(c.out.hdg / D / 2), R(kt(c.out.gs))),
      fg(x, c, s) { mapView(x, c, s, 100, 106, 200 / 12000, 0, 0, 200, 200);
        x.fillStyle = 'rgba(0,0,0,.75)'; x.fillRect(0, 0, 200, 30); x.fillRect(0, 174, 200, 26); text(x, s.tuned ? CW.FIELDS[s.tuned.field].code + ' ' + s.tuned.id : '', 8, 16, 17, GREEN, 'left');
        if (s.tuned) text(x, CW.nm(Math.hypot(s.tuned.x - c.pos.x, s.tuned.z - c.pos.z)).toFixed(1) + ' NM', 192, 16, 17, WHITE, 'right');
        text(x, 'GS ' + R(kt(c.out.gs)) + '   TRK ' + CW.hdg3(c.out.track), 100, 188, 15, MAG); }
    },
    radio: {
      bg(x) { x.fillStyle = '#17181a'; x.fillRect(0, 0, 200, 200); },
      key: (c, s) => s.tuned ? s.tuned.field.length * 100 + +s.tuned.id : 0,
      fg(x, c, s) { const rows = [['COM', '118.40', '121.90'], ['NAV', s.tuned && s.tuned.freq || '113.00', '110.30'], ['XPDR', '7000', 'ALT']]; rows.forEach((r, i) => { const y = 8 + i * 64; x.fillStyle = '#050607'; x.fillRect(8, y, 184, 52); text(x, r[0], 14, y + 11, 13, '#9aa3ab', 'left'); text(x, r[1], 14, y + 36, 27, GREEN, 'left'); text(x, r[2], 186, y + 36, 22, WHITE, 'right'); }); }
    }
  };
  function navKey(c, s) { const a = approach(c, s); return a ? hash(R(a.loc / D * 20), R(a.gs / D * 60), a.ok ? 1 : 0, s.tuned.id.charCodeAt(1) + s.tuned.field.length * 100) : 0; }
  function cdi(x, gs) {
    face(x); arc(x, 0, PI * 2, 90, '#777', 1.5); for (let q = 0; q < 360; q += 10) spoke(x, q * D, 86, 95, WHITE, q % 30 ? 1.5 : 3);
    for (let i = -5; i <= 5; i++) if (i) { x.strokeStyle = WHITE; x.lineWidth = 2; x.beginPath(); x.arc(100 + i * 11, 100, 3, 0, PI * 2); x.stroke(); if (gs) { x.beginPath(); x.arc(100, 100 + i * 11, 3, 0, PI * 2); x.stroke(); } }
    text(x, gs ? 'NAV 1  GS' : 'NAV 2', 100, 26, 11);
  }
  function cdiNeedles(x, c, s, gs) {
    const a = approach(c, s), ok = !!(a && a.ok), lx = ok ? clamp(a.loc / (2.5 * D), -1, 1) * 55 : 0, gy = ok ? -clamp(a.gs / (0.7 * D), -1, 1) * 55 : 0;
    line(x, 100 + lx, 36, 100 + lx, 164, WHITE, 4); if (gs) line(x, 36, 100 + gy, 164, 100 + gy, WHITE, 4);
    if (!ok) { x.fillStyle = '#c4261d'; x.fillRect(116, 44, 40, 18); text(x, 'NAV', 136, 54, 12); if (gs) { x.fillRect(44, 138, 30, 18); text(x, 'GS', 59, 148, 12); } }
  }
  function fuelFrac(c) { const cap = c.spec.fuelCap || (CW.AIRCRAFT && CW.AIRCRAFT[c.id] && CW.AIRCRAFT[c.id].fuelCap) || { primer: 144, tussock: 96, isobar: 15000 }[c.id]; return clamp(c.fuel / cap, 0, 1); }

  // a moving map, the aircraft's track up: sea, coast, lakes, roads, runways and the line to the runway the guide is on
  function mapView(x, c, s, cx, cy, k, clipX, clipY, w, h) {
    x.save(); x.beginPath(); x.rect(clipX, clipY, w, h); x.clip(); x.fillStyle = '#0b2440'; x.fillRect(clipX, clipY, w, h); x.translate(cx, cy); x.rotate(-c.out.hdg); x.scale(k, k); x.translate(-c.pos.x, -c.pos.z);
    const path = pts => { x.beginPath(); for (let i = 0; i < pts.length; i++) i ? x.lineTo(pts[i][0], pts[i][1]) : x.moveTo(pts[i][0], pts[i][1]); };
    x.fillStyle = '#35432c'; path(CW.LAND.coast); x.fill(); for (const i of CW.LAND.isles) { path(i.pts); x.fill(); }
    x.fillStyle = '#0b2440'; for (const l of CW.LAND.lakes) { x.beginPath(); x.ellipse(l.x, l.z, l.rx, l.rz, l.rot, 0, PI * 2); x.fill(); }
    x.strokeStyle = '#8a8f86'; x.lineWidth = 1.5 / k; for (const r of CW.LAND.roads) { path(r.pts); x.stroke(); }
    for (const id of CW.FIELD_IDS) { const f = CW.FIELDS[id], a = f.ends[0], b = f.ends[1]; x.strokeStyle = '#fff'; x.lineWidth = Math.max(f.wid, 3.5 / k); x.beginPath(); x.moveTo(a.x, a.z); x.lineTo(b.x, b.z); x.stroke(); }
    const e = s.tuned; if (e) { x.strokeStyle = MAG; x.lineWidth = 2 / k; x.setLineDash([9 / k, 6 / k]); x.beginPath(); x.moveTo(e.x, e.z); x.lineTo(e.x - Math.sin(e.hdg) * 14000, e.z + Math.cos(e.hdg) * 14000); x.stroke(); x.setLineDash([]); }
    x.restore();
    x.strokeStyle = '#ffd21f'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy - 10); x.lineTo(cx, cy + 10); x.moveTo(cx - 11, cy); x.lineTo(cx + 11, cy); x.moveTo(cx - 5, cy + 9); x.lineTo(cx + 5, cy + 9); x.stroke();
  }

  // ---------------------------------------------------------------- the airliner's screens, 512 square
  function tape(x, x0, w, val, per, step, major, markV, side) {
    const y = v => 230 - (v - val) * per;
    x.save(); x.beginPath(); x.rect(x0, 70, w, 320); x.clip(); x.fillStyle = '#3b424a'; x.fillRect(x0, 70, w, 320);
    for (let v = Math.floor((val - 170 / per) / step) * step; v <= val + 170 / per; v += step) { if (v < 0 && side < 0) continue; const py = y(v); line(x, side < 0 ? x0 + w - 12 : x0, py, side < 0 ? x0 + w : x0 + 12, py, WHITE, 3); if (Math.round(v) % major === 0) text(x, major >= 500 ? Math.round(v / 100) : Math.round(v), side < 0 ? x0 + w - 18 : x0 + 18, py, 22, WHITE, side < 0 ? 'right' : 'left'); }
    if (markV != null) { const py = clamp(y(markV), 76, 384); x.strokeStyle = MAG; x.lineWidth = 4; x.beginPath(); const e = side < 0 ? x0 + w - 2 : x0 + 2, d = side < 0 ? -1 : 1; x.moveTo(e, py); x.lineTo(e + d * 16, py - 10); x.lineTo(e + d * 16, py + 10); x.closePath(); x.stroke(); }
    x.restore();
  }
  const apText = s => { if (!s.ap || !s.ap.on) return ''; const m = s.ap.mode || {}; return typeof m === 'string' ? m.toUpperCase() : m.nav ? String(m.nav).toUpperCase() : 'HDG  ALT'; };
  const target = (s, k) => s.ap && s.ap.on && s.ap.mode && s.ap.mode[k] != null ? s.ap.mode[k] : marks[k === 'spd' ? 'ias' : k];
  KINDS.pfd = {
    size: 512,
    bg(x) { x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); },
    key(c, s) { const o = c.out, a = approach(c, s); return hash(R(o.pitch / D * 5), R(o.bank / D * 3), R(kt(o.ias) * 4), R(ft(o.alt) / 3)) + hash(R(o.hdg / D * 2), R(fpm(o.vs) / 40), a && a.ok ? R(a.loc / D * 20) * 200 + R(a.gs / D * 60) : 0, (o.warn ? 1 : 0) + (s.ap && s.ap.on ? 2 : 0) + R(ft(o.agl) / 5) * 4) * 1e-9 + R(kt(target(s, 'spd') || 0)) * 1e7 + R(ft(target(s, 'alt') || 0)); },
    fg(x, c, s) {
      const o = c.out, p = clamp(o.pitch / D, -60, 60), b = o.bank, cx = 236, cy = 230, per = 6.4;
      x.save(); x.beginPath(); x.moveTo(108, 130); x.quadraticCurveTo(cx, 40, 364, 130); x.lineTo(364, 330); x.quadraticCurveTo(cx, 420, 108, 330); x.closePath(); x.clip();
      x.translate(cx, cy); x.rotate(-b); x.translate(0, p * per); x.fillStyle = SKY; x.fillRect(-500, -800, 1000, 800); x.fillStyle = '#7a4a21'; x.fillRect(-500, 0, 1000, 800); line(x, -500, 0, 500, 0, WHITE, 3);
      for (let q = -40; q <= 40; q += 2.5) if (q) { const w = q % 10 === 0 ? 50 : q % 5 === 0 ? 26 : 10; line(x, -w, -q * per, w, -q * per, WHITE, 2); if (q % 10 === 0) { text(x, Math.abs(q), -70, -q * per, 19); text(x, Math.abs(q), 70, -q * per, 19); } }
      x.restore();
      x.save(); x.translate(cx, cy); for (const q of [-45, -30, -20, -10, 0, 10, 20, 30, 45]) { const a = q * D; line(x, Math.sin(a) * 146, -Math.cos(a) * 146, Math.sin(a) * (q % 30 ? 156 : 162), -Math.cos(a) * (q % 30 ? 156 : 162), q ? WHITE : AMBER, q ? 2.5 : 5); }
      x.rotate(-b); x.fillStyle = AMBER; x.beginPath(); x.moveTo(0, -144); x.lineTo(-11, -126); x.lineTo(11, -126); x.fill(); x.fillRect(-12 + clamp(o.ball, -1, 1) * 22, -124, 24, 6); x.restore();
      // the little aeroplane
      x.fillStyle = '#000'; x.strokeStyle = '#ffd21f'; x.lineWidth = 3; for (const m of [-1, 1]) { x.beginPath(); x.moveTo(cx + m * 100, cy - 5); x.lineTo(cx + m * 52, cy - 5); x.lineTo(cx + m * 52, cy + 18); x.lineTo(cx + m * 62, cy + 18); x.lineTo(cx + m * 62, cy + 5); x.lineTo(cx + m * 100, cy + 5); x.closePath(); x.fill(); x.stroke(); } x.fillRect(cx - 5, cy - 5, 10, 10); x.strokeRect(cx - 5, cy - 5, 10, 10);
      // speed, height, climb
      const v = Math.max(30, kt(o.ias)), h = ft(o.alt), sm = target(s, 'spd'), am = target(s, 'alt');
      tape(x, 12, 72, v, 3.8, 10, 20, sm != null ? kt(sm) : null, -1);
      const vfe = c.spec.vfe[c.controls.flaps] || c.spec.v.ne, top = 230 - (kt(vfe) - v) * 3.8; if (top > 70) { x.fillStyle = RED; for (let y = top; y > 70; y -= 18) x.fillRect(86, Math.max(70, y - 9), 8, Math.min(9, y - 70)); }
      const low = 230 - (kt(c.spec.v.s0) - v) * 3.8; if (!o.onGround && low < 390) { x.fillStyle = RED; x.fillRect(86, Math.max(70, low), 8, 390 - Math.max(70, low)); }
      x.fillStyle = '#000'; x.fillRect(8, 210, 74, 40); line(x, 82, 230, 104, 230, '#ffd21f', 5); text(x, R(kt(o.ias)), 76, 232, 34, o.warn ? RED : GREEN, 'right');
      tape(x, 380, 82, h, 0.34, 100, 500, am != null ? ft(am) : null, 1);
      x.fillStyle = '#000'; x.fillRect(378, 208, 92, 44); x.strokeStyle = AMBER; x.lineWidth = 2; x.strokeRect(378, 208, 92, 44); text(x, R(h / 10) * 10, 464, 232, 30, GREEN, 'right');
      x.fillStyle = '#2b3138'; x.fillRect(474, 96, 34, 268); const vy = clamp(fpm(o.vs) / 2500, -1, 1) * 120; line(x, 512, 230, 478, 230 - vy, GREEN, 4); for (const q of [-120, -60, 0, 60, 120]) line(x, 476, 230 + q, 484, 230 + q, WHITE, 2); if (Math.abs(fpm(o.vs)) > 200) text(x, R(Math.abs(fpm(o.vs)) / 100), 492, o.vs > 0 ? 84 : 378, 20, GREEN);
      if (am != null) text(x, R(ft(am) / 100) * 100, 420, 52, 24, MAG);
      if (sm != null) text(x, R(kt(sm)), 48, 52, 24, MAG);
      // the modes
      line(x, 100, 4, 100, 40, '#666'); line(x, 250, 4, 250, 40, '#666'); line(x, 390, 4, 390, 40, '#666'); const t = apText(s); text(x, t ? 'SPEED' : 'MAN', 50, 22, 19, t ? GREEN : WHITE); text(x, t || 'THR', 175, 22, 19, GREEN); text(x, s.ap && s.ap.on ? 'AP1' : 'FD', 450, 22, 19, WHITE);
      // heading tape
      x.save(); x.beginPath(); x.rect(96, 438, 280, 74); x.clip(); x.fillStyle = '#3b424a'; x.fillRect(96, 438, 280, 74); const hd = o.hdg / D, hm = target(s, 'hdg');
      for (let q = Math.floor(hd / 5) * 5 - 30; q <= hd + 30; q += 5) { const px = cx + (q - hd) * 6, w = ((q % 360) + 360) % 360; line(x, px, 438, px, w % 10 ? 448 : 456, WHITE, 2); if (w % 10 === 0) text(x, w / 10, px, 476, w % 30 ? 18 : 24); }
      if (hm != null) { const px = cx + CW.wrap(hm - o.hdg) / D * 6; x.fillStyle = MAG; x.beginPath(); x.moveTo(clamp(px, 102, 370), 454); x.lineTo(clamp(px, 102, 370) - 10, 438); x.lineTo(clamp(px, 102, 370) + 10, 438); x.fill(); }
      x.restore(); line(x, cx, 424, cx, 460, '#ffd21f', 5);
      const agl = ft(o.agl); if (!o.onGround && agl < 2500) text(x, R(agl < 50 ? agl : agl / 10) * (agl < 50 ? 1 : 10), cx, 366, 30, agl < 100 ? AMBER : GREEN);
      const a = approach(c, s);
      if (a && a.ok) {
        for (const q of [-2, -1, 1, 2]) { x.strokeStyle = WHITE; x.lineWidth = 2; x.beginPath(); x.arc(cx + q * 46, 405, 5, 0, PI * 2); x.stroke(); x.beginPath(); x.arc(370, cy + q * 46, 5, 0, PI * 2); x.stroke(); }
        line(x, cx, 395, cx, 415, AMBER, 3); line(x, 362, cy, 378, cy, AMBER, 4);
        const dm = (px, py, wide) => { x.fillStyle = MAG; x.beginPath(); x.moveTo(px - (wide ? 14 : 8), py); x.lineTo(px, py - (wide ? 8 : 14)); x.lineTo(px + (wide ? 14 : 8), py); x.lineTo(px, py + (wide ? 8 : 14)); x.fill(); };
        dm(cx + clamp(a.loc / (2.5 * D), -1, 1) * 92, 405, true); dm(370, cy - clamp(a.gs / (0.7 * D), -1, 1) * 92, false);
        text(x, s.tuned.freq || '', 20, 450, 18, WHITE, 'left'); text(x, CW.nm(Math.max(0, a.dist)).toFixed(1) + ' NM', 20, 478, 18, WHITE, 'left');
      }
      if (o.warn) text(x, 'STALL', cx, 110, 38, RED);
    }
  };
  KINDS.nd = {
    size: 512, slow: true,
    bg(x) { x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); },
    key: (c, s) => hash(R(c.pos.x / 80), R(c.pos.z / 80), R(c.out.hdg / D), R(kt(c.out.gs))) + (s.tuned ? s.tuned.field.length + +s.tuned.id * 7 : 0),
    fg(x, c, s) {
      const cx = 256, cy = 360, r = 270, k = r / 14816;      // 8 NM to the arc
      mapView(x, c, s, cx, cy, k, 0, 0, 512, 512);
      x.fillStyle = 'rgba(0,0,0,.45)'; x.fillRect(0, 0, 512, 512);
      for (const q of [0.5, 1]) { x.strokeStyle = q < 1 ? '#8b939b' : WHITE; x.lineWidth = q < 1 ? 1.5 : 3; x.setLineDash(q < 1 ? [6, 8] : []); x.beginPath(); x.arc(cx, cy, r * q, PI, PI * 2); x.stroke(); } x.setLineDash([]); text(x, '4', cx - 140, cy - 6, 18, CYAN);
      x.save(); x.translate(cx, cy); x.rotate(-c.out.hdg); for (let q = 0; q < 360; q += 10) { x.save(); x.rotate(q * D); line(x, 0, -r, 0, -r - (q % 30 ? 8 : 14), WHITE, 2); if (q % 30 === 0) text(x, q / 10, 0, -r - 30, 22); x.restore(); }
      if (marks.hdg != null) { x.rotate(marks.hdg); x.fillStyle = MAG; x.beginPath(); x.moveTo(0, -r); x.lineTo(-10, -r - 18); x.lineTo(10, -r - 18); x.fill(); } x.restore();
      line(x, cx, cy - r - 16, cx, cy - r + 12, '#ffd21f', 4);
      x.fillStyle = '#000'; x.fillRect(0, 0, 150, 66); x.fillRect(362, 0, 150, 66);
      text(x, 'GS ' + R(kt(c.out.gs)) + '  TAS ' + R(kt(c.out.tas)), 8, 18, 19, WHITE, 'left'); text(x, CW.hdg3(CW.wx.from) + '/' + R(kt(CW.wx.wind)), 8, 46, 19, GREEN, 'left');
      const e = s.tuned; if (e) { text(x, CW.FIELDS[e.field].code + e.id, 504, 18, 21, WHITE, 'right'); text(x, CW.nm(Math.hypot(e.x - c.pos.x, e.z - c.pos.z)).toFixed(1) + ' NM', 504, 46, 19, GREEN, 'right'); }
    }
  };
  function n1Dial(x, cx, cy, n1, run) {
    const a0 = PI * 0.9, a = a0 + clamp(n1, 0, 1.1) * PI * 1.25; x.lineWidth = 4; x.strokeStyle = WHITE; x.beginPath(); x.arc(cx, cy, 70, a0, a0 + PI * 1.25); x.stroke(); x.strokeStyle = RED; x.lineWidth = 8; x.beginPath(); x.arc(cx, cy, 70, a0 + PI * 1.25, a0 + PI * 1.36); x.stroke();
    x.fillStyle = 'rgba(90,100,110,.55)'; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, 66, a0, a); x.fill(); line(x, cx, cy, cx + Math.cos(a) * 78, cy + Math.sin(a) * 78, GREEN, 5);
    for (let i = 2; i <= 10; i += 2) { const t = a0 + i / 10 * PI * 1.25; line(x, cx + Math.cos(t) * 62, cy + Math.sin(t) * 62, cx + Math.cos(t) * 70, cy + Math.sin(t) * 70, WHITE, 3); if (i % 4 === 2) text(x, i, cx + Math.cos(t) * 48, cy + Math.sin(t) * 48, 17); }
    x.strokeStyle = '#778'; x.lineWidth = 2; x.strokeRect(cx - 6, cy + 14, 80, 32); text(x, run === false ? 'OFF' : (n1 * 100).toFixed(1), cx + 70, cy + 31, 24, run === false ? AMBER : GREEN, 'right');
  }
  KINDS.ewd = {
    size: 512, slow: true,
    bg(x) { x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); text(x, 'N1', 256, 100, 22); text(x, '%', 256, 126, 18, CYAN); text(x, 'EGT', 256, 222, 20); text(x, '°C', 256, 246, 18, CYAN); text(x, 'FF', 256, 282, 20); text(x, 'KG/H', 256, 304, 16, CYAN); line(x, 10, 362, 502, 362, '#aaa', 3); },
    key: c => hash(R(c.out.n1[0] * 500), R(c.out.n1[1] * 500), R(c.fuel / 20), R(c.out.flapDeg * 2) + c.controls.flaps * 100 + (c.out.gearPos > 0.99 ? 1000 : 0) + (c.out.spoiler > 0.05 ? 2000 : 0) + (c.controls.parkBrake ? 4000 : 0)) + (c.controls.reverse ? 0.5 : 0),
    fg(x, c) {
      const o = c.out;
      for (let i = 0; i < 2; i++) { const cx = i ? 390 : 122; n1Dial(x, cx, 110, o.n1[i], o.engines[i]); text(x, R(o.engines[i] ? 320 + o.n1[i] * 480 : 20), cx, 234, 28, GREEN); text(x, R((o.flow ? o.flow / 2 * 3600 : 300 + o.n1[i] * o.n1[i] * 2600) / 20) * 20, cx, 292, 28, GREEN); if (c.controls.reverse) text(x, 'REV', cx, 60, 24, GREEN); }
      text(x, 'FOB ' + R(c.fuel / 10) * 10 + ' KG', 24, 340, 22, GREEN, 'left');
      // flaps and slats, drawn as a wing
      const f = o.flapDeg / 40, sl = Math.min(1, o.flapDeg / 18);
      x.fillStyle = WHITE; x.beginPath(); x.moveTo(310, 396); x.quadraticCurveTo(340, 376, 400, 392); x.lineTo(310, 402); x.fill();
      for (const i of [0.25, 0.5, 0.75, 1]) { x.fillStyle = '#666'; x.fillRect(408 + i * 60, 388 + i * 30, 7, 5); x.fillRect(296 - i * 44, 394 + i * 22, 7, 5); }
      line(x, 406 + f * 60, 392 + f * 30, 424 + f * 68, 396 + f * 40, GREEN, 8); line(x, 304 - sl * 30, 398 + sl * 16, 284 - sl * 34, 408 + sl * 22, GREEN, 8);
      text(x, c.spec.flapNames[c.controls.flaps], 358, 436, 28, GREEN); text(x, 'FLAP', 358, 468, 18);
      let y = 390; const memo = (t, col) => { text(x, t, 20, y, 20, col, 'left'); y += 28; };
      if (o.gearPos > 0.99) memo('LDG GEAR DN', GREEN); if (o.spoiler > 0.05) memo('SPD BRK', GREEN); if (c.controls.parkBrake) memo('PARK BRK', GREEN); if (!o.engines[0] || !o.engines[1]) memo('ENG OFF', AMBER);
    }
  };
  KINDS.sd = {
    size: 512, slow: true,
    bg(x) { x.fillStyle = '#000'; x.fillRect(0, 0, 512, 512); text(x, 'WHEEL', 16, 26, 24, WHITE, 'left'); line(x, 16, 40, 100, 40, WHITE, 2); text(x, 'F/CTL', 16, 214, 24, WHITE, 'left'); line(x, 16, 228, 92, 228, WHITE, 2); line(x, 10, 444, 502, 444, '#aaa', 3);
      x.strokeStyle = '#99a'; x.lineWidth = 3; x.beginPath(); x.moveTo(256, 232); x.lineTo(256, 430); x.moveTo(70, 340); x.lineTo(256, 292); x.lineTo(442, 340); x.moveTo(200, 424); x.lineTo(256, 404); x.lineTo(312, 424); x.stroke(); },
    key: c => hash(R(c.out.gearPos * 20), R(c.out.spoiler * 20), R(c.out.ail * 20) * 100 + R(c.out.elev * 20), R(c.out.rud * 20) * 100 + R(c.controls.trim * 40) + R(CW.wx.hour * 60) * 10000),
    fg(x, c) {
      const o = c.out, down = o.gearPos > 0.99, moving = o.gearPos > 0.01 && !down;
      for (const [px, py] of [[256, 70], [130, 130], [382, 130]]) { x.strokeStyle = down ? GREEN : moving ? RED : '#556'; x.lineWidth = 5; x.beginPath(); x.moveTo(px - 30, py - 18); x.lineTo(px + 30, py - 18); x.lineTo(px, py + 28); x.closePath(); x.stroke(); text(x, down ? 'DN' : moving ? '...' : 'UP', px, py - 4, 16, down ? GREEN : moving ? RED : '#889'); }
      for (const m of [-1, 1]) { for (let i = 0; i < 3; i++) { const px = 256 + m * (60 + i * 40), py = 300 + i * 10; line(x, px - 14, py, px + 14, py, GREEN, 3); if (o.spoiler > 0.05) { line(x, px, py, px, py - 26, GREEN, 4); line(x, px, py - 28, px - 6, py - 16, GREEN, 3); line(x, px, py - 28, px + 6, py - 16, GREEN, 3); } }
        const ax = 256 + m * 196; line(x, ax, 326, ax, 390, WHITE, 2); const ay = 358 + clamp(o.ail * m, -1, 1) * 30; x.fillStyle = GREEN; x.beginPath(); x.moveTo(ax, ay); x.lineTo(ax - m * 16, ay - 9); x.lineTo(ax - m * 16, ay + 9); x.fill();
        const ex = 256 + m * 50; line(x, ex, 374, ex, 430, WHITE, 2); const ey = 402 - o.elev * 26; x.beginPath(); x.moveTo(ex, ey); x.lineTo(ex - m * 14, ey - 8); x.lineTo(ex - m * 14, ey + 8); x.fill(); }
      line(x, 226, 436, 286, 436, WHITE, 2); line(x, 256 + o.rud * 28, 420, 256 + o.rud * 28, 436, GREEN, 6);
      text(x, 'TRIM ' + (c.controls.trim >= 0 ? 'UP ' : 'DN ') + Math.abs(c.controls.trim * 10).toFixed(1), 256, 262, 20, GREEN);
      const t = (CW.wx.hour * 60) | 0; text(x, 'TAT +12 °C', 20, 476, 20, GREEN, 'left'); text(x, String(t / 60 | 0).padStart(2, '0') + ':' + String(t % 60).padStart(2, '0'), 256, 476, 24, GREEN); text(x, 'GW ' + R(c.mass / 100) * 100, 492, 476, 20, GREEN, 'right');
    }
  };
  // the autopilot's windows along the glareshield
  KINDS.fcu = {
    size: 1024, h: 128, slow: true,
    bg(x) { x.fillStyle = '#222933'; x.fillRect(0, 0, 1024, 128); ['SPD', 'HDG', 'ALT', 'V/S'].forEach((t, i) => { const px = 120 + i * 230; text(x, t, px, 18, 22); x.fillStyle = '#12100c'; x.fillRect(px - 82, 34, 164, 56); x.fillStyle = '#22262d'; x.beginPath(); x.arc(px, 112, 14, 0, PI * 2); x.fill(); }); },
    key: (c, s) => hash(R(kt(target(s, 'spd') || 0)), R((target(s, 'hdg') || 0) / D), R(ft(target(s, 'alt') || 0)), R(fpm(target(s, 'vs') || 0) / 50) + (s.ap && s.ap.on ? 10000 : 0)),
    fg(x, c, s) { const v = k => target(s, k); const vals = [v('spd') != null ? R(kt(v('spd'))) : '---', v('hdg') != null ? CW.hdg3(v('hdg')) : '---', v('alt') != null ? R(ft(v('alt')) / 100) * 100 : '-----', v('vs') != null ? (v('vs') >= 0 ? '+' : '') + R(fpm(v('vs')) / 100) * 100 : '-----']; vals.forEach((t, i) => text(x, t, 120 + i * 230, 63, 38, '#ffcf8a'));
      if (s.ap && s.ap.on) { x.fillStyle = GREEN; x.fillRect(970, 40, 30, 8); } text(x, 'AP', 985, 70, 22); }
  };

  G.make = function (kind, size) {
    const k = KINDS[kind], w = size || k.size || 256, h = k.h ? Math.round(w * k.h / k.size) : w, base = k.size || 200;
    const cv = document.createElement('canvas'), x = cv.getContext('2d'); cv.width = w; cv.height = h;
    const texture = CW.tex(cv); let back = null, last = NaN, when = -1e9, id = null; const gap = k.slow ? 100 : 33;
    return {
      kind, canvas: cv, texture,
      draw(craft, sim, force) {
        if (!craft) return false;
        const now = performance.now(); if (!force && now - when < gap && id === craft.id) return false;
        const key = k.key(craft, sim); if (!force && key === last && id === craft.id) return false;
        if (id !== craft.id || !back) { id = craft.id; back = back || document.createElement('canvas'); back.width = w; back.height = h; const b = back.getContext('2d'); b.setTransform(w / base, 0, 0, w / base, 0, 0); b.lineCap = 'butt'; k.bg(b, id); }
        last = key; when = now;
        x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, w, h); x.drawImage(back, 0, 0); x.setTransform(w / base, 0, 0, w / base, 0, 0); k.fg(x, craft, sim); texture.needsUpdate = true; return true;
      },
      dispose() { texture.dispose(); }
    };
  };
})();
