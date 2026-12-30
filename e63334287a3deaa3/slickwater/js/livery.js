/*
 * Whose van is that: the names of firms on the sides of the box trucks and vans, driving and parked. Every firm is made up, the numbers are 555 ones.
 * One picture with all of them (drawn here, once), one draw call: a panel for each side of each truck and van and a smaller one on its back. Which firm it is follows from
 * the number plate (h.num), so it is the same one when you come back. Some keep the plain sides they have: a third of the vans are just white vans,
 * and one truck in five is a Holloway mover (tools/cars/kinds/heavy.mjs). A van that somebody owns or a mission uses stays plain.
 *   RP.Livery.of(h)   the firm of a car's handle (RP.Cars.add), or -1
 */
(function () {
  'use strict';
  const T = THREE, C = RP.Cars, MOST = 160, FAR = 165, X = RP.Livery = { n: 0 }, BW = 1024, BH = 420, VW = 512, VH = 168, SIZE = 2048;
  const BOX = [
    ['#1f6b3c', '#f4efdc', 'KESSLER', '& DAUGHTERS', 'Fruit · Greens · Good eggs', 'crate'], ['#16365c', '#f3f5f4', 'NORTH PIER', 'FISH CO.', 'On ice since four this morning', 'wave'],
    ['#f2c118', '#a81e22', 'BIG ANGIE’S', 'MATTRESS BARN', 'Lie down. You’ll buy one.', 'burst'], ['#dfeaf0', '#24507a', 'Tidewater', 'LINEN SERVICE', 'Tablecloths, towels, no questions', 'fold'],
    ['#eef6f9', '#0b7fae', 'POLAR BLOCK', 'ICE & COLD', 'Cubes · Crushed · Dry', 'ice'], ['#5a3420', '#f3dfb7', 'Morning Loaf', 'BAKERY', 'Rye, rolls and seeded', 'wheat'],
    ['#e06a1b', '#17181a', 'PLUMBLINE', 'BUILDERS’ SUPPLY', 'Pipe · Board · Bags of everything', 'level'], ['#ecebe6', '#7a1f2b', 'Ostrander Bros.', 'PIANO MOVERS', 'Mind the fourth step', 'keys']];
  const VAN = [['MANCUSO', 'PLUMBING & HEATING', '212-555-0142'], ['BRIGHTWELL', 'ELECTRIC', 'Licensed · 212-555-0117'], ['OLD HARBOR', 'LOCK & KEY', 'Day and night · 212-555-0168'], ['Petal & Stem', 'FLOWERS DELIVERED', '212-555-0126'],
    ['QUICK FERRET', 'COURIERS', 'Under the bridge, over the top'], ['COOL UNCLE', 'AIR CONDITIONING', '212-555-0190'], ['Spotless & Son', 'WINDOW CLEANERS', 'Floors 2 to 60'], ['THIRD RAIL', 'CATERING', 'Hot food, no shocks']];
  const LIGHT = ['#1b2f55', '#8d1b1c', '#1c5a37', '#1a1b1d', '#b4540f'], DARK = ['#f1efe8', '#f0c74a', '#dfe7ea'];
  let mesh = null, rect = null;

  function fit(c, t, face, px, w) { do c.font = face.replace('$', px); while (c.measureText(t).width > w && (px -= 2) > 10); }
  const BLACK = '900 $px "Arial Black", "Helvetica Neue", Arial, sans-serif', SERIF = 'italic 700 $px Georgia, "Times New Roman", serif', PLAIN = '700 $px Arial, Helvetica, sans-serif', face = t => /[a-z]/.test(t) ? SERIF : BLACK;
  const mark = {   // a drawing on the left, 300 by 300 round the middle
    crate: c => { c.lineWidth = 16; c.strokeRect(-110, -20, 220, 130); c.beginPath(); c.moveTo(-110, 45); c.lineTo(110, 45); c.stroke(); [[-65, -55], [0, -80], [65, -55]].forEach(p => { c.beginPath(); c.arc(p[0], p[1], 38, 0, 7); c.fill(); }); },
    wave: c => { c.beginPath(); c.ellipse(-15, -30, 100, 46, 0, 0, 7); c.moveTo(70, -30); c.lineTo(130, -80); c.lineTo(130, 20); c.fill(); c.lineWidth = 14; for (let k = 0; k < 2; k++) { c.beginPath(); for (let x = -130; x <= 130; x += 5) c.lineTo(x, 65 + k * 38 + Math.sin(x / 21) * 12); c.stroke(); } },
    burst: c => { c.beginPath(); for (let i = 0; i < 28; i++) { const r = i % 2 ? 92 : 138, a = i / 14 * Math.PI; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); c.fillStyle = '#f7f1dc'; fit(c, 'SALE', BLACK, 60, 150); c.fillText('SALE', 0, 4); },
    fold: c => { for (let i = 0; i < 4; i++) { c.globalAlpha = 1 - i * 0.18; c.beginPath(); c.roundRect(-110 + i * 6, 60 - i * 50, 220 - i * 12, 38, 16); c.fill(); } c.globalAlpha = 1; },
    ice: c => { c.lineWidth = 15; for (let i = 0; i < 6; i++) { c.save(); c.rotate(i * Math.PI / 3); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -128); c.moveTo(-34, -112); c.lineTo(0, -78); c.lineTo(34, -112); c.stroke(); c.restore(); } },
    wheat: c => { c.lineWidth = 9; [-0.35, 0, 0.35].forEach(a => { c.save(); c.translate(0, 110); c.rotate(a); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -210); c.stroke(); for (let i = 0; i < 5; i++) [-1, 1].forEach(s => { c.beginPath(); c.ellipse(s * 15, -100 - i * 26, 10, 19, s * 0.5, 0, 7); c.fill(); }); c.restore(); }); },
    level: c => { c.lineWidth = 14; c.strokeRect(-125, -36, 250, 72); c.beginPath(); c.roundRect(-52, -20, 104, 40, 20); c.stroke(); c.beginPath(); c.arc(8, 0, 13, 0, 7); c.fill(); c.beginPath(); c.moveTo(0, 60); c.lineTo(0, 120); c.stroke(); c.beginPath(); c.moveTo(-20, 105); c.lineTo(20, 105); c.lineTo(0, 140); c.fill(); },
    keys: (c, bg) => { c.fillRect(-126, -80, 252, 165); c.fillStyle = bg; for (let i = 0; i < 7; i++) c.fillRect(-120 + i * 34.7, -74, 31, 153); c.fillStyle = '#7a1f2b'; [0, 1, 3, 4, 5].forEach(i => c.fillRect(-96 + i * 34.7, -74, 19, 92)); }
  };
  function draw() {
    const e = document.createElement('canvas'), low = RP.R.qname === 'low' ? 0.5 : 1; e.width = e.height = SIZE * low; const c = e.getContext('2d'); c.scale(low, low); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    BOX.forEach((b, i) => {
      c.save(); c.translate(i % 2 * BW, (i >> 1) * BH); c.beginPath(); c.rect(0, 0, BW, BH); c.clip(); c.fillStyle = b[0]; c.fillRect(0, 0, BW, BH); c.fillStyle = c.strokeStyle = b[1]; if (i % 3 === 0) { c.fillRect(0, BH - 34, BW, 14); c.fillRect(0, 20, BW, 14); } else if (i % 3 === 1) c.fillRect(0, BH - 52, BW, 52);
      c.save(); c.translate(178, 190); c.scale(0.92, 0.92); mark[b[5]](c, b[0]); c.restore(); c.fillStyle = b[1]; fit(c, b[2], face(b[2]), 124, 620); c.fillText(b[2], 672, 118); fit(c, b[3], BLACK, 72, 600); c.fillText(b[3], 672, 222); fit(c, b[4], PLAIN, 40, 600); c.fillText(b[4], 672, 300);
      if (i % 3 === 1) { c.fillStyle = b[0]; c.font = PLAIN.replace('$', 32); c.fillText('NEW YORK, N.Y.     212-555-01' + (30 + i * 7), BW / 2, BH - 25); }
      c.globalAlpha = 0.16; c.fillStyle = '#4a4238'; for (let k = 0; k < 9; k++) c.fillRect(k * BW / 9 - 1.5, 0, 3, BH);   // (the sheets it is made of, and years of rain)
      const g = c.createLinearGradient(0, 0, 0, BH); g.addColorStop(0, 'rgba(60,52,44,0.16)'); g.addColorStop(0.12, 'rgba(60,52,44,0.02)'); g.addColorStop(0.75, 'rgba(60,52,44,0.03)'); g.addColorStop(1, 'rgba(60,52,44,0.34)'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(0, 0, BW, BH); c.restore();
    });
    VAN.forEach((v, i) => { c.save(); c.translate(i % 4 * VW + VW / 2, BH * 4 + (i >> 2) * VH); c.fillStyle = '#fff'; fit(c, v[0], face(v[0]), 78, VW - 24); c.fillText(v[0], 0, 48); fit(c, v[1], BLACK, 38, VW - 30); c.fillText(v[1], 0, 103); fit(c, v[2], PLAIN, 27, VW - 60); c.fillText(v[2], 0, 143); c.restore(); });
    const t = new T.CanvasTexture(e); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; if (RP.Squeeze) RP.Squeeze.settle(t, 'a'); return t;
  }
  function make() {
    const g = new T.PlaneGeometry(1, 1), m = new T.MeshStandardMaterial({ map: draw(), roughness: 0.5, metalness: 0, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    rect = new T.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); g.setAttribute('aRect', rect);
    m.onBeforeCompile = s => { s.vertexShader = 'attribute vec4 aRect;\n' + s.vertexShader.replace('#include <uv_vertex>', '#include <uv_vertex>\n  vMapUv = aRect.xy + uv * aRect.zw;'); }; m.customProgramCacheKey = () => 'livery';
    mesh = new T.InstancedMesh(g, m, MOST); mesh.frustumCulled = false; mesh.receiveShadow = true; mesh.count = 0; mesh.setColorAt(0, new T.Color(1, 1, 1)); RP.R.scene.add(mesh);
  }
  X.of = function (h) { if (h.plain) return -1; const k = (h.num * 7919 + 13) % 1000; return h.kind === 'boxtruck' ? k < 200 ? -1 : k % BOX.length : k < 340 ? -1 : k % VAN.length; };
  const m4 = new T.Matrix4(), col = new T.Color(), WHITE = new T.Color(1, 1, 1);
  // the panel on side s of each, in the car's own metres: its middle, along (to the right as you read), up, out
  function panel(x, y, zc, l, h, lean) { return [1, -1].map(s => new T.Matrix4().set(0, -s * lean, s, s * x, 0, h, 0, y, -s * l, 0, 0, zc, 0, 0, 0, 1)); }
  const AT = { boxtruck: panel(1.2365, 2.15, -1.42, 5.10, 2.16, 0), van: panel(0.984, 1.80, -1.92, 1.96, 0.643, 0.054) };
  // the roll-up door of a truck: the firm's name again, cut out of the side's picture
  const BACK = new T.Matrix4().set(-2.08, 0, 0, 0, 0, 0.72, 0, 2.52, 0, 0, -1, -4.108, 0, 0, 0, 1), NAME = [352 / SIZE, 46 / SIZE, 640 / SIZE, 222 / SIZE];
  // the back doors of a van, between the handles and the number plate: the name and the trade across both
  const DOORS = new T.Matrix4().set(-1.04, 0, 0, 0, 0, 0.25, 0, 0.965, 0, 0, -1, -3.112, 0, 0, 0, 1), TITLE = 128 / VH;
  let ink = new Map(); function inkOf(h) { const key = h.hex + h.num; let c = ink.get(key); if (!c) { if (ink.size > 400) ink.clear(); const b = RP.col(h.hex || '#888888'), L = b.r * 0.3 + b.g * 0.6 + b.b * 0.1 > 0.18 ? LIGHT : DARK; ink.set(key, c = RP.col(L[h.num % L.length])); } return c; }
  RP.sys.add('livery', { order: 41.2, clear: function () { if (mesh) mesh.count = 0; }, frame: function () {
    const L = C.haul; if (!L.length) { if (mesh) mesh.count = 0; return; } const cam = RP.R.camera.position; let n = 0; if (X.n++ % 30 === 0) for (const v of RP.Vehicles.list) if (v.h && (v.keep || v.mission || v.mine)) v.h.plain = true;
    for (let i = 0; i < L.length && n < MOST - 2; i++) {
      const h = L[i]; if (h.lvl >= 4 || !AT[h.kind]) continue; const e = h.m.elements, dx = e[12] - cam.x, dz = e[14] - cam.z; if (dx * dx + dz * dz > FAR * FAR) continue; const f = X.of(h); if (f < 0) continue; if (!mesh) make();
      const box = h.kind === 'boxtruck', u = (box ? f % 2 * BW : f % 4 * VW) / SIZE, v = (box ? (f >> 1) * BH : BH * 4 + (f >> 2) * VH) / SIZE, w = (box ? BW : VW) / SIZE, t = (box ? BH : VH) / SIZE;
      for (let s = 0; s < 2; s++) { m4.multiplyMatrices(h.m, AT[h.kind][s]); mesh.setMatrixAt(n, m4); rect.setXYZW(n, u + 0.001, 1 - v - t + 0.001, w - 0.002, t - 0.002); mesh.setColorAt(n, box ? WHITE : inkOf(h)); n++; }
      if (box && n < MOST) { m4.multiplyMatrices(h.m, BACK); mesh.setMatrixAt(n, m4); rect.setXYZW(n, u + NAME[0], 1 - v - NAME[1] - NAME[3], NAME[2], NAME[3]); mesh.setColorAt(n, WHITE); n++; }
      if (!box) { m4.multiplyMatrices(h.m, DOORS); mesh.setMatrixAt(n, m4); rect.setXYZW(n, u + 0.001, 1 - v - t * TITLE + 0.001, w - 0.002, t * TITLE - 0.002); mesh.setColorAt(n, inkOf(h)); n++; }
    }
    if (mesh) { mesh.count = n; mesh.visible = n > 0; if (n) { mesh.instanceMatrix.needsUpdate = rect.needsUpdate = mesh.instanceColor.needsUpdate = true; } }
  } });
})();
