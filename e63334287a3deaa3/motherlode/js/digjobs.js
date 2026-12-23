/*
 * The two other jobs of the dig, as you see and do them (dig.js has their rules, digview.js the screen round them): cleaning a
 * bone out of its block, and fitting a broken one together. Both sit where the patch of rock is.
 *   var jv = MLDigJobs({ g, R, L, dig: function, calm, spray, pal, time: function })
 *   jv.draw(dt, now)  jv.down(e) jv.move(e) jv.up()  jv.key(name) -> true if it was for a job  jv.event(e)  jv.reset()
 *
 * CLEANING. Hold and rub: the brush follows. Tap a lump. Keys: the arrows move the brush, Space knocks the nearest lump.
 * FITTING. The bone is drawn once and cut into seven pieces of about the same weight, so every bone makes its own puzzle. A tap
 * turns a piece, a drag carries it; dropped anywhere else it goes back to its place on the bench. After two wrong tries its home
 * lights up. Keys: left and right choose a piece, up and down turn it, Enter or Space puts it in.
 */
(function () {
  'use strict';
  var A = window.MLArt, B = window.MLBones, D = window.MLData, AU = window.MLAudio, Dig = window.MLDig, G = D.DIG, K = G.clean, N = G.bits;
  window.MLDigJobs = function (h) {
    var g = h.g, R = h.R, L = h.L, api = {}, bone = null, rub = 0, shine = [], F = null, drag = null, sel = -1, keyAt = null, press = null, cut = null;
    function rnd(s) { return function () { s = (s * 16807 + 11) % 2147483647; return s / 2147483647; }; }
    function bench() { var r = R.rock, p = h.pal().pal; g.fillStyle = g.createPattern(A.rockTile(p, h.pal().id), 'repeat'); g.fillRect(r.x, r.y, r.w, r.h); g.fillStyle = 'rgba(20,10,34,.55)'; g.fillRect(r.x, r.y, r.w, r.h); }
    // bone (k, i) on a canvas of its own that fits w x h; tall: its long side stands up, else it lies down
    function picture(k, i, w, ht, tall, id) {
      var bx = B.box(k, i), turn = tall ? bx.w > bx.h : bx.h > bx.w, bw = turn ? bx.h : bx.w, bh = turn ? bx.w : bx.h, s = Math.min(w / bw, ht / bh), q = Math.min(2, window.devicePixelRatio || 1);
      var c = document.createElement('canvas'), x; c.width = Math.ceil(w * q); c.height = Math.ceil(ht * q); x = c.getContext('2d', { willReadFrequently: true }); x.scale(q, q); x.translate(w / 2, ht / 2); if (turn) x.rotate(-Math.PI / 2);
      B.part(x, k, i, s * Math.max(bx.w, bx.h, 40) * 0.96); return { id: id, c: c, w: w, h: ht, q: q, bw: bw * s, bh: bh * s };
    }

    // ---------------------------------------------------------------- cleaning
    function spot() { var r = R.rock, s = Math.min(r.w / K.w, r.h / K.h); return { s: s, x: r.x + (r.w - s * K.w) / 2, y: r.y + (r.h - s * K.h) / 2 }; }
    function cleaning(dt, now) {
      var b = h.dig().block(), o = spot(), s = o.s, w = s * K.w, ht = s * K.h, i, x, y, u, r = rnd(now.n + 3), t = h.time(), jx = [], jy = [];
      if (keyAt) { var kd = keyAt; b.to = [Math.max(0, Math.min(K.w, b.x + kd[0] * 1.5)), Math.max(0, Math.min(K.h, b.y + kd[1] * 1.5))]; }
      var id = 'c' + now.n + '|' + Math.round(w); if (!bone || bone.id !== id) bone = picture(now.c, now.part, w - 14, ht - 14, true, id);
      bench(); g.save(); g.translate(o.x, o.y); A.rr(g, 1, 1, w - 2, ht - 2, s * 0.5); g.fillStyle = A.shade(h.pal().pal.tunnel, -0.2); g.fill(); g.lineWidth = 3; g.strokeStyle = A.INK; g.stroke();
      g.drawImage(bone.c, 7, 7, bone.w, bone.h);
      for (i = 0; i < K.w * K.h; i++) { jx.push(((i % K.w) + 0.5 + (r() - 0.5) * 0.3) * s); jy.push((Math.floor(i / K.w) + 0.5 + (r() - 0.5) * 0.3) * s); }
      g.save(); A.rr(g, 1, 1, w - 2, ht - 2, s * 0.5); g.clip();
      // the dirt: an ink line round all of it together, then sand, then mud; a cell gets smaller as it wears
      for (u = 0; u < 3; u++) { g.fillStyle = ['#2a1840', '#e9c47c', '#a06b3c'][u]; g.beginPath(); for (i = 0; i < jx.length; i++) { var v = b.t[i]; if (!v || (u === 2 && v !== Dig.MUD)) continue; var z = v >= Dig.LUMP ? 1 : b.hp[i] / K.hp[v], q = s * (0.34 + 0.46 * z) + (u ? 0 : 2.5); g.moveTo(jx[i] + q, jy[i]); g.arc(jx[i], jy[i], q, 0, 7); } g.fill(); }
      for (i = 0; i < jx.length; i++) if (b.t[i]) { g.fillStyle = b.t[i] === Dig.MUD ? '#84532c' : '#d3a75c'; g.beginPath(); g.arc(jx[i] + s * 0.2, jy[i] + s * 0.16, s * 0.07, 0, 7); g.arc(jx[i] - s * 0.22, jy[i] - s * 0.1, s * 0.05, 0, 7); g.fill(); }
      for (i = 0; i < jx.length; i++) if (b.t[i] >= Dig.LUMP) lump(jx[i], jy[i], s, b.t[i], b.hp[i], t + i);
      shine = shine.filter(function (f) { f.t += dt * 1.6; if (f.t >= 1) return false; g.globalAlpha = 0.6 * (1 - f.t); g.fillStyle = '#fff4c0'; g.fillRect(0, f.k * 2 * s, w, 2 * s); g.globalAlpha = 1; return true; });
      g.restore();
      if (b.to) { rub -= dt; if (rub <= 0 && Math.hypot(b.to[0] - b.x, b.to[1] - b.y) > 0.05) { rub = 0.12; AU.play('brush'); if (!h.calm()) h.spray(o.x + b.x * s, o.y + b.y * s, ['#e9c47c', '#d3a75c', '#fff'], 2, 90); } }
      if (b.to || sel === -2) broom(b.x * s, b.y * s, s); g.restore();
    }
    function lump(x, y, s, v, hp, t) {
      var q = s * 0.62; g.save(); g.translate(x, y);
      if (v === Dig.BLAST) { g.globalAlpha = h.calm() ? 0.45 : 0.4 + 0.25 * Math.sin(t * 5); g.fillStyle = '#ffb21f'; g.beginPath(); g.arc(0, 0, s, 0, 7); g.fill(); g.globalAlpha = 1; }
      g.beginPath(); g.moveTo(-q, q * 0.2); g.lineTo(-q * 0.66, -q * 0.7); g.lineTo(0, -q); g.lineTo(q * 0.8, -q * 0.6); g.lineTo(q, q * 0.3); g.lineTo(q * 0.5, q * 0.9); g.lineTo(-q * 0.6, q * 0.85); g.closePath();
      g.fillStyle = v === Dig.BLAST ? '#7a2230' : '#7d8099'; g.fill(); g.lineJoin = 'round'; g.lineWidth = 3; g.strokeStyle = A.INK; g.stroke();
      if (v === Dig.LUMP) { g.fillStyle = '#aeb2c8'; g.beginPath(); g.moveTo(-q * 0.5, -q * 0.4); g.lineTo(0, -q * 0.74); g.lineTo(q * 0.4, -q * 0.5); g.lineTo(-q * 0.1, -q * 0.12); g.closePath(); g.fill(); }
      g.strokeStyle = v === Dig.BLAST ? '#ffb21f' : A.INK; g.lineWidth = 2.5; g.beginPath(); var c = v === Dig.BLAST ? 3 : K.hp[Dig.LUMP] - hp;
      for (var a = 0; a < c; a++) { var u = a * 2.1 + 0.5; g.moveTo(0, 0); g.lineTo(Math.cos(u) * q * 0.4, Math.sin(u + 0.3) * q * 0.4); g.lineTo(Math.cos(u + 0.2) * q * 0.8, Math.sin(u) * q * 0.75); } g.stroke(); g.restore();
    }
    function broom(x, y, s) {
      var u = Math.max(0.8, s / 30); g.save(); g.translate(x, y); g.scale(u, u); g.rotate(0.5 + (h.calm() ? 0 : Math.sin(h.time() * 22) * 0.08)); g.lineWidth = 3; g.strokeStyle = A.INK;
      A.rr(g, -5, -62, 10, 36, 5); g.fillStyle = '#e0483e'; g.fill(); g.stroke(); A.rr(g, -14, -30, 28, 12, 4); g.fillStyle = '#ffc62e'; g.fill(); g.stroke();
      g.beginPath(); g.moveTo(-13, -18); g.lineTo(-17, 6); g.lineTo(17, 6); g.lineTo(13, -18); g.closePath(); g.fillStyle = '#fff1d0'; g.fill(); g.stroke(); g.lineWidth = 2; g.beginPath(); [-7, 0, 7].forEach(function (i) { g.moveTo(i, -14); g.lineTo(i * 1.25, 4); }); g.stroke(); g.restore();
    }

    // ---------------------------------------------------------------- fitting
    // the seven pieces: the heaviest one is halved, across its long side and a little askew, until there are seven
    function pieces(now, w, ht, id) {
      var p = picture(now.c, now.part, w, ht, false, id), cw = p.c.width, ch = p.c.height, im = p.c.getContext('2d').getImageData(0, 0, cw, ch), lab = new Int8Array(cw * ch).fill(-1), i, k, r = rnd(now.n * 97 + 5), P = [];
      function box(k) { var o = { x0: 1e9, x1: 0, y0: 1e9, y1: 0, m: 0 }; for (var i = 0; i < lab.length; i++) if (lab[i] === k) { var x = i % cw, y = (i / cw) | 0; o.m++; if (x < o.x0) o.x0 = x; if (x > o.x1) o.x1 = x; if (y < o.y0) o.y0 = y; if (y > o.y1) o.y1 = y; } return o; }
      for (i = 0; i < lab.length; i++) if (im.data[i * 4 + 3] > 60) lab[i] = 0;
      P.push(box(0));
      while (P.length < N) {
        for (k = 0, i = 1; i < P.length; i++) if (P[i].m > P[k].m) k = i;
        var o = P[k], wide = o.x1 - o.x0 >= o.y1 - o.y0, tilt = (r() - 0.5) * 0.5, tooth = 5 * p.q, cx = (o.x0 + o.x1) / 2, cy = (o.y0 + o.y1) / 2, hist = [], off = 4096, sum = 0, at = 0;
        var side = function (x, y) { var a = wide ? x - cx : y - cy, b = wide ? y - cy : x - cx; return a + b * tilt + Math.abs(((b / tooth) % 4 + 4) % 4 - 2) * tooth * 0.6; };
        for (i = 0; i < lab.length; i++) if (lab[i] === k) { var v = Math.round(side(i % cw, (i / cw) | 0)) + off; hist[v] = (hist[v] || 0) + 1; }
        for (i = 0; i < hist.length; i++) { sum += hist[i] || 0; if (sum >= o.m / 2) { at = i - off; break; } }
        for (i = 0; i < lab.length; i++) if (lab[i] === k && side(i % cw, (i / cw) | 0) > at) lab[i] = P.length;
        P[k] = box(k); P.push(box(P.length));
      }
      return { id: id, whole: p, now: now.n, miss: {}, p: P.map(function (o, k) {
        var e = Math.ceil(3 * p.q), pw = o.x1 - o.x0 + 1 + 2 * e, ph = o.y1 - o.y0 + 1 + 2 * e, c = document.createElement('canvas'), c2 = document.createElement('canvas'); c.width = c2.width = pw; c.height = c2.height = ph;
        var x = c.getContext('2d'), d = x.createImageData(pw, ph), X, Y; for (Y = o.y0; Y <= o.y1; Y++) for (X = o.x0; X <= o.x1; X++) if (lab[Y * cw + X] === k) { var a = (Y * cw + X) * 4, b = ((Y - o.y0 + e) * pw + X - o.x0 + e) * 4; for (i = 0; i < 4; i++) d.data[b + i] = im.data[a + i]; }
        x.putImageData(d, 0, 0); var y = c2.getContext('2d'); for (i = 0; i < 12; i++) y.drawImage(c, Math.cos(i * Math.PI / 6) * 2.4 * p.q, Math.sin(i * Math.PI / 6) * 2.4 * p.q); y.globalCompositeOperation = 'source-in'; y.fillStyle = A.INK; y.fillRect(0, 0, pw, ph); y.globalCompositeOperation = 'source-over'; y.drawImage(c, 0, 0);
        return { c: c2, w: pw / p.q, h: ph / p.q, hx: (o.x0 + o.x1 + 1) / 2 / p.q - w / 2, hy: (o.y0 + o.y1 + 1) / 2 / p.q - ht / 2, spin: 0, x: null, y: null, s: 1 };
      }) };
    }
    // where the outline is, and the seven places on the bench under it
    function plan() {
      var r = R.rock, bh = Math.min(r.h * 0.46, r.w * 0.8), y0 = r.y + 10 + bh + 10, ty = r.y + r.h - y0 - 8;
      return { x: r.x + r.w / 2, y: r.y + 10 + bh / 2, w: r.w - 28, h: bh, slot: function (i) { var top = i < 4; return { x: r.x + 8 + (r.w - 16) * ((top ? i : i - 4 + 0.5) + 0.5) / 4, y: y0 + ty * (top ? 0.25 : 0.75) }; }, sw: (r.w - 16) / 4 - 6, sh: ty / 2 - 4 };
    }
    function fitting(dt, now) {
      var d = h.dig(), T = d.pieces(), o = plan(), r = R.rock, id = 'f' + now.n + '|' + Math.round(o.w) + '|' + Math.round(o.h), i, k, big = 0, t = h.time();
      if (!F || F.id !== id) { F = pieces(now, o.w, o.h, id); drag = null; F.p.forEach(function (p, k) { big = Math.max(big, p.w / o.sw, p.h / o.sh, p.w / o.sh, p.h / o.sw); p.spin = T[k]; }); F.small = Math.min(1, 1 / big); F.order = []; for (i = 0; i < N; i++) F.order.push(i); var q = rnd(now.n * 31 + 9); for (i = N - 1; i > 0; i--) { k = Math.floor(q() * (i + 1)); var a = F.order[i]; F.order[i] = F.order[k]; F.order[k] = a; } }
      bench(); A.rr(g, r.x + 6, r.y + 6, r.w - 12, o.h + 8, 14); g.fillStyle = 'rgba(255,244,217,.1)'; g.fill();
      // the outline; the first two creatures show the cracks in it too
      if (now.c < 2) F.p.forEach(function (p, k) { if (d.found(k)) return; g.globalAlpha = 0.3; g.drawImage(p.c, o.x + p.hx - p.w / 2, o.y + p.hy - p.h / 2, p.w, p.h); });
      else { g.globalAlpha = 0.24; g.drawImage(F.whole.c, o.x - o.w / 2, o.y - o.h / 2, o.w, o.h); } g.globalAlpha = 1;
      var ease = Math.min(1, dt * 14), held = drag && drag.moved ? drag.k : -1;
      function one(k) {
        var p = F.p[k], home = d.found(k), sl = o.slot(F.order.indexOf(k)), x = home ? o.x + p.hx : k === held ? drag.x : sl.x, y = home ? o.y + p.hy : k === held ? drag.y : sl.y, s = home || k === held ? 1 : F.small;
        if (p.x === null) { p.x = x; p.y = y; p.s = s; } var e = k === held ? 1 : ease; p.x += (x - p.x) * e; p.y += (y - p.y) * e; p.s += (s - p.s) * ease; var df = ((home ? 0 : T[k]) - p.spin + 6) % 4 - 2; p.spin = (p.spin + df * ease + 4) % 4;
        if (!home && k !== held) { A.rr(g, sl.x - o.sw / 2, sl.y - o.sh / 2, o.sw, o.sh, 12); g.fillStyle = 'rgba(255,255,255,.08)'; g.fill(); if (k === sel) { g.lineWidth = 3; g.strokeStyle = '#ffe14a'; g.stroke(); } }
        g.save(); g.translate(p.x, p.y); if (p.no > 0) { p.no -= dt * 3; g.translate(Math.sin(p.no * 20) * 4, 0); } g.rotate(-p.spin * Math.PI / 2); g.scale(p.s, p.s);
        if (k === held) { g.globalAlpha = 0.3; g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(0, 0, Math.max(p.w, p.h) * 0.6, 0, 7); g.fill(); g.globalAlpha = 1; }
        g.drawImage(p.c, -p.w / 2, -p.h / 2, p.w, p.h); g.restore();
      }
      for (k = 0; k < N; k++) if (d.found(k)) one(k);
      // after two wrong tries: this is where it goes
      for (k = 0; k < N; k++) if (!d.found(k) && F.miss[k] >= 2 && (k === held || held < 0)) { var p = F.p[k]; g.save(); g.globalAlpha = h.calm() ? 0.4 : 0.35 + 0.2 * Math.sin(t * 6); g.translate(o.x + p.hx, o.y + p.hy); g.fillStyle = '#ffe14a'; g.beginPath(); g.arc(0, 0, Math.max(p.w, p.h) * 0.5 + 6, 0, 7); g.fill(); g.globalAlpha = 0.8; g.drawImage(p.c, -p.w / 2, -p.h / 2, p.w, p.h); g.restore(); }
      for (k = 0; k < N; k++) if (!d.found(k) && k !== held) one(k); if (held >= 0) one(held);
    }
    function drop(k, x, y) {
      var d = h.dig(), p = F.p[k], o = plan(), far = Math.hypot(x - o.x - p.hx, y - o.y - p.hy), near = Math.max(24, Math.min(46, Math.max(p.w, p.h) * 0.45));
      if (far < near && d.put(k)) return; if (y < o.y + o.h / 2) { p.no = 1; AU.play('error'); if (far >= near) F.miss[k] = (F.miss[k] || 0) + 1; else cut = { k: k, t: 0 }; }
    }

    // ---------------------------------------------------------------- one frame, and hands
    function job() { var n = h.dig().now(); return n ? n.job : ''; }
    api.draw = function (dt, now) { g.save(); var r = R.rock; A.rr(g, r.x, r.y, r.w, r.h, 14); g.save(); g.clip(); if (now.job === 'clean') cleaning(dt, now); else fitting(dt, now); g.restore(); A.rr(g, r.x, r.y, r.w, r.h, 14); g.lineWidth = 3; g.strokeStyle = A.INK; g.stroke(); g.restore(); };
    api.down = function (e) {
      if (job() === 'clean') { var o = spot(), x = (e.clientX - o.x) / o.s, y = (e.clientY - o.y) / o.s; if (h.dig().hit(x, y)) return; sel = -1; press = true; h.dig().brush(x, y, true); return; }
      if (!F) return; var pl = plan(), k, b = -1, m = 1e9; for (k = 0; k < N; k++) { if (h.dig().found(k)) continue; var s = pl.slot(F.order.indexOf(k)), dx = Math.abs(e.clientX - s.x), dy = Math.abs(e.clientY - s.y); if (dx < pl.sw / 2 + 4 && dy < pl.sh / 2 + 4 && dx + dy < m) { m = dx + dy; b = k; } }
      if (b >= 0) { drag = { k: b, x0: e.clientX, y0: e.clientY, lift: e.pointerType === 'touch' ? 30 : 0, moved: false }; sel = -1; AU.play('click'); }
    };
    api.move = function (e) {
      if (press && job() === 'clean') { var o = spot(); h.dig().brush((e.clientX - o.x) / o.s, (e.clientY - o.y) / o.s); return; }
      if (!drag) return; if (Math.hypot(e.clientX - drag.x0, e.clientY - drag.y0) > 8) drag.moved = true; drag.x = e.clientX; drag.y = e.clientY - drag.lift;
    };
    api.up = function (gone) { if (press) { press = null; h.dig().brush(null); } var a = drag; drag = null; if (!a || !F || gone || h.dig().found(a.k)) return; if (!a.moved) h.dig().turn(a.k); else drop(a.k, a.x, a.y); };
    // k: an arrow as [x, y], or 'do' for Enter and Space; null: every arrow is up again
    api.key = function (k) {
      if (!k) { if (keyAt) { keyAt = null; h.dig().brush(null); } return true; }
      if (job() === 'clean') { var b = h.dig().block(); sel = -2; if (k === 'do') { if (!h.dig().hit(b.x, b.y)) AU.play('error'); } else keyAt = k; return true; }
      if (!F) return true; var d = h.dig(), left = F.order.filter(function (i) { return !d.found(i); }), at = left.indexOf(sel);
      if (k === 'do') { if (at >= 0 && !d.put(sel)) { F.p[sel].no = 1; AU.play('error'); } else if (at >= 0) sel = left[(at + 1) % left.length]; return true; }
      if (at < 0) sel = left[0]; else if (k[0]) sel = left[(at + k[0] + left.length) % left.length]; else for (var n = k[1] < 0 ? 1 : 3; n--;) d.turn(sel); return true;
    };
    // where on the screen something of the core's happened; also the sounds of these two jobs
    api.event = function (e) {
      if (e.k === 'turn') { AU.play('whoosh'); return; }
      if (e.k === 'bit' && e.x < 0) { var pl = plan(), p = F && F.p[e.i]; if (p) h.spray(pl.x + p.hx, pl.y + p.hy, ['#fff4d9', '#ffe14a', '#fff'], 16, 200); AU.play('chunk', 0.4); return; }
      var o = spot(), x = o.x + (e.x + 0.5) * o.s, y = o.y + (e.y + 0.5) * o.s;
      if (e.k === 'knock') { AU.play('chunk', 0.2 + 0.2 * e.left); h.spray(x, y, ['#7d8099', '#aeb2c8', '#fff'], 7, 170); }
      else if (e.k === 'clean') { if (e.was >= Dig.LUMP) h.spray(x, y, ['#7d8099', '#aeb2c8'], 8, 200); }
      else if (e.k === 'bang') { AU.play('bang'); h.spray(x, y, ['#ffe14a', '#ff8a1f', '#fff'], 26, 320); }
      else if (e.k === 'bit') { shine.push({ k: e.i, t: 0 }); h.spray(x, y, ['#fff4d9', '#ffe14a', '#fff'], 16, 220); }
    };
    // the piece was over its place but the wrong way round: true once
    api.turnFirst = function (dt) { if (!cut) return false; cut.t += dt; if (cut.t > 3) cut = null; return true; };
    api.reset = function () { bone = F = drag = press = keyAt = cut = null; sel = -1; shine = []; };
    api.at = function (k) { var p = F && F.p[k], o = plan(), s = p && o.slot(F.order.indexOf(k)); return p ? { x: s.x, y: s.y, hx: o.x + p.hx, hy: o.y + p.hy, w: p.w, h: p.h } : null; };   // for tests
    api.cell = function (x, y) { var o = spot(); return { x: o.x + x * o.s, y: o.y + y * o.s }; };
    return api;
  };
})();
