/*
 * Idle Mine Tycoon's dig on the screen (#dig, over the whole mine; the rules are in dig.js, the bones in bones.js).
 *   var dv = MLDigView({ core: function, money, L, party, kick, cine, calm, save, closed })
 *   dv.open()  dv.close()  dv.isOpen()  dv.frame(dt)   once a frame while it is open; it drives core.dig.step
 *   dv.event(e)                                        the core's events dug, bang, bit, bone
 *   dv.cave(c, x, y, w, h, t, name)                    the cave with its skeleton, for the row under the mine too
 *   dv.of(r, name)                                     what a bone or a creature of round r is called: "Skull", "Skull of gold"
 *
 * THE PICTURE. The cave with the skeleton, a strip with the bone looked for and the lamp, and the patch of rock. A phone held
 * upright has them one under the other; sideways and on a computer the patch stands to the right. The patch is drawn once on a
 * canvas of its own and again only when a tile changes; if it does not fit, it slides along with the digger.
 *
 * Where the patch is, digjobs.js draws the other two jobs, cleaning a bone and fitting one together, and takes the hand there.
 *
 * STEERING. Tap or click where to go, or hold and pull; the arrow keys and WASD drive tile by tile. Escape closes.
 */
(function () {
  'use strict';
  var A = window.MLArt, B = window.MLBones, D = window.MLData, AU = window.MLAudio, Dig = window.MLDig, G = D.DIG, PARTS = G.parts, HERD = G.list.length * PARTS;
  var SHINE = [['#fff4d9', '#ffe14a', '#fff'], ['#ffcf33', '#fff3b0', '#ffa91f'], ['#aef1ff', '#fff', '#7fd4ff']];   // of a bone, of gold, of crystal: what flies when a piece is found, and the flecks in the rock
  var HEAT = ['#5a6a8a', '#58b7ff', '#7de0c0', '#ffd21f', '#ff9a2e', '#ff4f5e'], WORD = ['', 'Cold', 'Cool', 'Warm', 'Hot', 'Right beside it!'];
  window.MLDigView = function (h) {
    var L = h.L, q = function (s) { return document.querySelector(s); }, el = q('#dig'), cv = q('#digC'), g = cv.getContext('2d'), pc = document.createElement('canvas'), pg = pc.getContext('2d');
    var api = {}, on = false, t = 0, W = 0, H = 0, dpr = 1, R = {}, dirty = true, cam = 0, keys = [], down = false, finger = null, goal = null, bitsFx = [], blast = null, win = null, look = -1, lampWas = 0, shakeT = 0, roar = 0, drill = 0, no = 0, texts = '', cardKey = '', known = {};
    var jv = window.MLDigJobs({ g: g, R: R, L: L, dig: dig, calm: h.calm, spray: spray, pal: pal, time: function () { return t; } });
    function dig() { return h.core().dig; }
    function money() { return Math.round((dig().mult() - 1) * 100); }
    api.of = function (r, name) { var o = G.rounds[r].of; return o ? L(o, { b: L(name) }) : L(name); };

    // ---------------------------------------------------------------- where everything goes
    function layout() {
      W = innerWidth; H = innerHeight; dpr = Math.min(h.sharp ? h.sharp() : 2, window.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      var top = q('#digTop'), side = W > H * 1.05, y0, x0, s, left, foot = parseFloat(getComputedStyle(el).paddingBottom) || 0;
      top.style.top = '';
      if (side) {
        left = Math.max(270, Math.min(W * 0.36, 500)); s = Math.min((W - left - 34) / G.w, (H - 16 - foot) / G.h); if (s < 28) s = Math.min((W - left - 34) / G.w, 32);
        x0 = Math.max(8, (W - left - s * G.w - 20) / 2); top.style.left = x0 + 'px'; top.style.width = left + 'px'; y0 = top.offsetTop + top.offsetHeight + 8;
        var room = H - y0 - 66 - foot, ch = Math.min(room, left * 0.66), dy = Math.max(0, (room - ch) / 2 - 6);   // the three stand together, in the middle
        top.style.top = top.offsetTop + dy + 'px'; R.cave = { x: x0, y: y0 + dy, w: left, h: ch }; R.strip = { x: x0, y: y0 + dy + ch + 6, w: left, h: 50 };
        var ph = Math.min(H - 16 - foot, s * G.h); R.rock = { x: x0 + left + 18, y: (H - foot - ph) / 2, w: s * G.w, h: ph };
      } else {
        top.style.left = '6px'; top.style.width = (W - 12) + 'px'; y0 = top.offsetTop + top.offsetHeight + 6; var free = H - y0 - 54 - foot - 6;
        s = Math.min((W - 12) / G.w, (free - 104) / G.h); if (s < 25) s = Math.min((W - 12) / G.w, 29);
        var rh = Math.min(s * G.h, free - 104), c2 = Math.min(230, free - rh); R.cave = { x: 6, y: y0, w: W - 12, h: c2 }; R.strip = { x: 6, y: y0 + c2 + 4, w: W - 12, h: 46 };
        R.rock = { x: (W - s * G.w) / 2, y: y0 + c2 + 54, w: s * G.w, h: rh };
      }
      R.s = s; dirty = true; texts = '';
      var c = R.cave, bl = q('#digL'), br = q('#digR'), cy = c.y + c.h / 2 - 22; bl.style.left = c.x + 6 + 'px'; br.style.left = c.x + c.w - 50 + 'px'; bl.style.top = br.style.top = cy + 'px';
      var hint = q('#digHint'); hint.style.left = c.x + 56 + 'px'; hint.style.width = c.w - 112 + 'px'; hint.style.top = c.y + 6 + 'px';
      var card = q('#digCard'); card.style.left = R.rock.x + R.rock.w / 2 + 'px'; card.style.top = R.rock.y + R.rock.h / 2 + 'px'; card.style.maxWidth = Math.min(360, R.rock.w - 16) + 'px';
    }

    // ---------------------------------------------------------------- the patch of rock
    function pal() { var n = dig().now(), k = n ? n.c : Dig.creature(Math.max(0, dig().dug() - 1)); return D.MINES[G.list[k].mine]; }
    function drawPatch() {
      var s = R.s, M = pal(), p = M.pal, x, y, k; dirty = false;
      pc.width = Math.round(G.w * s * dpr); pc.height = Math.round(G.h * s * dpr); pg.setTransform(dpr, 0, 0, dpr, 0, 0);
      pg.fillStyle = pg.createPattern(A.rockTile(p, M.id), 'repeat'); pg.fillRect(0, 0, G.w * s, G.h * s);
      if (!dig().now()) { pg.fillStyle = 'rgba(20,10,34,.45)'; pg.fillRect(0, 0, G.w * s, G.h * s); return; }
      dig().site();
      // deeper down there are flecks of what lies there in the rock
      var rd = dig().now().round; if (rd) for (k = 0; k < 90; k++) { var u = (k * 0.6180339 + 0.13) % 1, v = (k * 0.7548777 + 0.4) % 1, z = 1.4 + (k * 7 % 5) * 0.5; if (v * G.h < 1.1) continue; pg.save(); pg.translate(u * G.w * s, v * G.h * s); pg.rotate(k); pg.globalAlpha = 0.85; pg.fillStyle = SHINE[rd][k % 3]; pg.fillRect(-z, -z, z * 2, z * 2); pg.restore(); }
      function each(fn) { for (y = 0; y < G.h; y++) for (x = 0; x < G.w; x++) fn(dig().tile(x, y), x * s, y * s); }
      function is(X, Y) { return X >= 0 && Y >= 0 && X < G.w && Y < G.h && dig().tile(X, Y) === Dig.OPEN; }
      each(function (v, X, Y) {
        if (v === Dig.STONE) {
          A.rr(pg, X + 1, Y + 1, s - 2, s - 2, s * 0.22); pg.fillStyle = '#8f93ab'; pg.fill(); pg.lineWidth = 2; pg.strokeStyle = 'rgba(42,24,64,.8)'; pg.stroke();
          pg.fillStyle = '#b9bdd2'; A.rr(pg, X + s * 0.16, Y + s * 0.14, s * 0.46, s * 0.16, s * 0.08); pg.fill();
          pg.strokeStyle = '#646882'; pg.lineWidth = 2; pg.beginPath(); pg.moveTo(X + s * 0.3, Y + s * 0.78); pg.lineTo(X + s * 0.48, Y + s * 0.56); pg.lineTo(X + s * 0.74, Y + s * 0.62); pg.stroke();
        }
      });
      // the tunnels: an ink line round all of them together, then the dark floor over it
      for (k = 0; k < 2; k++) each(function (v, X, Y) {
        if (v !== Dig.OPEN) return; var i = Math.round(X / s), j = Math.round(Y / s);
        pg.fillStyle = k ? A.shade(p.tunnel, -0.25) : A.INK; var o = k ? 0 : 2.5; A.rr(pg, X - o, Y - o, s + 2 * o, s + 2 * o, s * 0.34); pg.fill();
        if (is(i + 1, j)) pg.fillRect(X + s * 0.5, Y - o, s, s + 2 * o); if (is(i, j + 1)) pg.fillRect(X - o, Y + s * 0.5, s + 2 * o, s);
      });
      each(function (v, X, Y) {
        var cx = X + s / 2, cy = Y + s / 2;
        if (v === Dig.BOULDER) {
          pg.beginPath(); pg.moveTo(X + s * 0.04, cy + s * 0.12); pg.lineTo(X + s * 0.16, Y + s * 0.16); pg.lineTo(cx, Y); pg.lineTo(X + s * 0.88, Y + s * 0.14); pg.lineTo(X + s, cy + s * 0.1); pg.lineTo(X + s * 0.86, Y + s * 0.94); pg.lineTo(X + s * 0.2, Y + s * 0.98); pg.closePath();
          pg.fillStyle = '#3d3a52'; pg.fill(); pg.lineJoin = 'round'; pg.lineWidth = 3; pg.strokeStyle = A.INK; pg.stroke();
          pg.fillStyle = '#5d5a78'; pg.beginPath(); pg.moveTo(X + s * 0.22, Y + s * 0.3); pg.lineTo(cx, Y + s * 0.12); pg.lineTo(X + s * 0.7, Y + s * 0.24); pg.lineTo(X + s * 0.42, Y + s * 0.46); pg.closePath(); pg.fill();
        } else if (v === Dig.BANG) {
          A.circ(pg, cx, cy, s * 0.42); pg.fillStyle = '#7a2230'; pg.fill(); pg.lineWidth = 3; pg.strokeStyle = A.INK; pg.stroke();
          pg.strokeStyle = '#ffb21f'; pg.lineWidth = Math.max(2, s * 0.09); pg.lineCap = 'round'; pg.beginPath();
          for (var a = 0; a < 5; a++) { var u = a * 1.257 - 0.6; pg.moveTo(cx + Math.cos(u) * s * 0.08, cy + Math.sin(u) * s * 0.08); pg.lineTo(cx + Math.cos(u + 0.3) * s * 0.2, cy + Math.sin(u + 0.3) * s * 0.2); pg.lineTo(cx + Math.cos(u) * s * 0.33, cy + Math.sin(u) * s * 0.33); } pg.stroke();
        }
      });
    }
    // the digger, its middle on (0, 0), driving right: a small yellow machine with tracks, a cab, a lamp and a big drill
    function digger(s, cut, lamp) {
      var u = s / 40, wob = cut && !h.calm() ? Math.sin(t * 60) * 0.7 : 0; g.save(); g.scale(u, u); g.translate(0, wob);
      A.rr(g, -19, 8, 31, 11, 5.5); g.fillStyle = '#4a3a5e'; g.fill(); g.lineWidth = 3; g.strokeStyle = A.INK; g.stroke();
      for (var i = 0; i < 3; i++) { A.circ(g, -13 + i * 9.5, 13.5, 2.6); g.fillStyle = '#b8b0cc'; g.fill(); }
      g.beginPath(); g.moveTo(9, -10); g.lineTo(27, 0); g.lineTo(9, 10); g.closePath(); g.fillStyle = '#d9e4f2'; g.fill(); g.stroke();
      g.save(); g.clip(); g.strokeStyle = '#8a97b0'; g.lineWidth = 3; var o = (t * (cut ? 40 : 6)) % 8; for (i = -1; i < 5; i++) { g.beginPath(); g.moveTo(5 + i * 8 + o, -14); g.lineTo(1 + i * 8 + o, 14); g.stroke(); } g.restore();
      A.rr(g, -18, -9, 29, 19, 6); g.fillStyle = '#ffc62e'; g.fill(); g.lineWidth = 3; g.strokeStyle = A.INK; g.stroke(); g.fillStyle = '#f59e0b'; g.fillRect(-16, 4, 25, 4);
      A.rr(g, -14, -20, 17, 15, 5); g.fillStyle = '#bfeeff'; g.fill(); g.stroke(); A.circ(g, -5, -11, 5); g.fillStyle = '#ffd2a8'; g.fill(); g.lineWidth = 2; g.stroke();
      g.beginPath(); g.arc(-5, -13, 6, Math.PI, 0); g.closePath(); g.fillStyle = '#ff8a3d'; g.fill(); g.stroke();
      A.circ(g, 7, -14, 4.6); g.fillStyle = HEAT[lamp]; g.fill(); g.lineWidth = 2.5; g.stroke(); g.restore();
    }
    function spray(x, y, cols, n, v) { if (h.calm()) return; for (var i = 0; i < n; i++) { var a = Math.random() * 6.3, s = v * (0.3 + Math.random()); bitsFx.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: 0, life: 0.3 + Math.random() * 0.4, c: cols[i % cols.length], s: 2 + Math.random() * 4 }); } if (bitsFx.length > 160) bitsFx.splice(0, bitsFx.length - 160); }
    function at(d) { var x = d.x, y = d.y; if (d.to) { x += (d.to[0] - x) * d.p; y += (d.to[1] - y) * d.p; } return [x, y]; }

    // ---------------------------------------------------------------- the cave
    // k: which creature, have: what its bones are made of (made), o as in MLBones.draw, and o.jump: 0..1 when it roars
    function cave(c, x, y, w, ht, k, have, o) {
      var p = D.MINES[G.list[k].mine].pal, i;
      c.save(); A.rr(c, x, y, w, ht, 18); var gr = c.createLinearGradient(0, y, 0, y + ht); gr.addColorStop(0, '#2b1c44'); gr.addColorStop(1, A.shade(p.tunnel, -0.35)); c.fillStyle = gr; c.fill(); c.save(); c.clip();
      c.fillStyle = 'rgba(255,255,255,.05)'; for (i = 0; i < 7; i++) { c.beginPath(); c.moveTo(x + w * (i / 7), y); c.lineTo(x + w * ((i + 0.5) / 7), y + ht * (0.1 + 0.09 * ((i * 5) % 3))); c.lineTo(x + w * ((i + 1) / 7), y); c.fill(); }
      [0.14, 0.86].forEach(function (u) { var l = c.createRadialGradient(x + w * u, y + 14, 2, x + w * u, y + 14, ht * 0.9); l.addColorStop(0, 'rgba(255,214,120,.5)'); l.addColorStop(1, 'rgba(255,214,120,0)'); c.fillStyle = l; c.fillRect(x, y, w, ht); c.fillStyle = '#ffe9a0'; A.circ(c, x + w * u, y + 12, 5); c.fill(); });
      var fl = y + ht - (o.floor || Math.max(10, ht * 0.09)); c.fillStyle = A.shade(p.dirt, -0.35); c.fillRect(x, fl, w, ht); c.fillStyle = 'rgba(0,0,0,.25)'; c.beginPath(); c.ellipse(x + w / 2, fl + 3, w * 0.3, 5, 0, 0, 7); c.fill();
      var s = Math.min((w - (o.side || 0) * 2 - 16) / (B.W + 16), (fl - y - 8) / (B.H + 22)), j = o.jump || 0;
      c.translate(x + w / 2, fl + 2 - Math.sin(j * Math.PI) * 14); c.scale(s * (1 + 0.06 * Math.sin(j * Math.PI)), s * (1 + 0.06 * Math.sin(j * Math.PI))); c.translate(-B.W / 2, -B.H); B.draw(c, k, have, o); c.restore();
      A.rr(c, x, y, w, ht, 18); c.lineWidth = 3; c.strokeStyle = A.INK; c.stroke(); c.restore();
      return { s: s, x: x + w / 2 - B.W / 2 * s, y: fl + 2 - B.H * s };
    }
    // what each bone of creature k is made of once n bones are up in all: 0 not up, else 1 + the round it is from
    function made(k, n) { var m = []; for (var i = 0; i < PARTS; i++) m.push(Math.max(0, Math.floor((n - 1 - k * PARTS - i) / HERD) + 1)); return m; }
    function whole(k) { return made(k, dig().dug()).every(Boolean); }
    function current() { var n = dig().now(); return n ? n.c : Dig.creature(Math.max(0, dig().dug() - 1)); }
    api.cave = function (c, x, y, w, ht, time) { var k = current(); return cave(c, x, y, w, ht, k, made(k, dig().dug()), { t: time, move: whole(k) && !h.calm() ? 1 : 0, floor: 30 }); };

    // ---------------------------------------------------------------- one frame
    api.frame = function (dt) {
      if (!on) return; t += dt; var d = dig(), now = d.now(), i;
      if (!win && now && now.job !== 'dig') d.step(dt);
      else if (!win && now) {
        var kd = keys[keys.length - 1], me = d.digger();
        if (kd && !d.going()) d.go(me.x + kd[0], me.y + kd[1]);   // a key held down: the next tile
        d.step(dt); if (!d.going()) goal = null;
      }
      now = d.now(); draw(dt, now); words(now, dt);
    };
    function draw(dt, now) {
      var d = dig(), s = R.s, i, other = !!now && now.job !== 'dig'; if (dirty && !other) drawPatch();
      g.setTransform(dpr, 0, 0, dpr, 0, 0); g.fillStyle = '#1d1230'; g.fillRect(0, 0, W, H);
      shakeT = Math.max(0, shakeT - dt * 2.5); roar = Math.max(0, roar - dt * 1.4); no = Math.max(0, no - dt * 3); var sh = h.calm() ? 0 : shakeT * shakeT * 8;
      // the cave
      var k = win ? win.c : look >= 0 ? look : current(), m = made(k, win ? win.t < 2.1 ? win.n - 1 : win.n : d.dug()), n = m[0] ? m.filter(function (v) { return v === m[0]; }).length : 0, c = R.cave;   // (n: how many it has of the round it is in)
      R.sk = cave(g, c.x, c.y, c.w, c.h, k, m, { t: t, move: m.every(Boolean) && !h.calm() ? 1 : 0, jump: roar, side: 46, floor: 24 });
      A.text(g, api.of(Math.max(0, m[0] - 1), G.list[k].name) + '  ' + n + '/' + PARTS, c.x + c.w / 2, c.y + c.h - 11, 15, n === PARTS ? '#ffe14a' : '#fff');
      strip(now); if (other) { jv.draw(dt, now); sparks(dt); } else rock(dt, now, sh); if (win) drawWin(dt);
    }
    // how big a line may be to stay within max: px, or less
    function fit(s, px, max) { g.font = '700 ' + px + 'px Fredoka,ui-rounded,system-ui,sans-serif'; return Math.min(px, px * max / Math.max(1, g.measureText(s).width)); }
    function strip(now) {
      var r = R.strip, cy = r.y + r.h / 2, k = win ? win.c : now ? now.c : current(), part = win ? win.part : now ? now.part : -1, rd = win ? win.round : now ? now.round : 0, got = win ? G.bits : now ? now.got : 0, i;
      A.rr(g, r.x, r.y, r.w, r.h, 15); g.fillStyle = '#fff'; g.fill(); g.lineWidth = 3; g.strokeStyle = A.INK; g.stroke();
      if (part < 0) { A.plainText(g, L('The lamp is off'), r.x + r.w / 2, cy, 16, '#7a6a92'); return; }
      // the bone looked for: faint, and whole again piece by piece
      g.save(); g.translate(r.x + 28, cy); g.globalAlpha = 0.22; B.part(g, k, part, r.h - 12, rd); g.globalAlpha = 1; g.beginPath(); g.rect(-30, r.h / 2 - r.h * got / G.bits, 60, r.h); g.clip(); B.part(g, k, part, r.h - 12, rd); g.restore();
      var nm = api.of(rd, G.list[k].bones[part]), todo = win || now.job === 'dig' ? '' : now.job === 'clean' ? L('Clean it') : L('Put it together'), side = 112; if (todo) { fit(todo, 15, 1); side = g.measureText(todo).width + 24; }
      if (fit(nm, 15, r.w - 54 - side) < 12) nm = L(G.list[k].bones[part]);   // no room to say what of: the picture beside it does
      A.plainText(g, nm, r.x + 54, cy - 8, fit(nm, 15, r.w - 54 - side), A.INK, 'left'); A.plainText(g, now && now.job === 'clean' ? L('{n} of {t} clean', { n: got, t: G.bits }) : L('{n} of {t} pieces', { n: got, t: G.bits }), r.x + 54, cy + 10, 13, '#7a6a92', 'left', 600);
      // the other jobs: what to do, in words
      if (todo) { A.plainText(g, todo, r.x + r.w - 14, r.w < 340 ? cy : cy - 8, 15, A.INK, 'right'); if (r.w >= 340) A.plainText(g, now.job === 'clean' ? L('Rub the dirt, tap the lumps') : L('Tap to turn, drag to its place'), r.x + r.w - 14, cy + 10, 12.5, '#7a6a92', 'right', 600); lampWas = 0; return; }
      // the lamp: how many lights are on, their colour, and the word
      var l = win ? 0 : dig().lamp(), x1 = r.x + r.w - 14; for (i = 5; i > 0; i--) { A.circ(g, x1 - 6 - (5 - i) * 19, cy - 8, i <= l ? 7.5 : 6); g.fillStyle = i <= l ? HEAT[l] : '#e4dcef'; g.fill(); g.lineWidth = 2.5; g.strokeStyle = A.INK; g.stroke(); }
      if (l) A.plainText(g, L(WORD[l]), x1, cy + 12, 14, A.INK, 'right');
      if (l !== lampWas) { if (l && lampWas && l !== lampWas) AU.play('lamp', l / 5); lampWas = l; }
    }
    function rock(dt, now, sh) {
      var d = dig(), s = R.s, r = R.rock, i, full = G.h * s, me = now ? d.digger() : null, p = me ? at(me) : [G.w / 2, 0];
      var want = Math.max(0, Math.min(full - r.h, (p[1] + 0.5) * s - r.h * 0.45)); cam += (want - cam) * (win ? 0 : Math.min(1, dt * 7));
      g.save(); A.rr(g, r.x, r.y, r.w, r.h, 14); g.save(); g.clip(); g.translate(r.x + Math.sin(t * 61) * sh, r.y - cam + Math.sin(t * 53) * sh); g.drawImage(pc, 0, 0, G.w * s, full);
      if (now) {
        var S0 = d.site(), lamp = d.lamp(), px = (p[0] + 0.5) * s, py = (p[1] + 0.5) * s;
        for (var y = 0; y < G.h; y++) for (var x = 0; x < G.w; x++) if (d.tile(x, y) === Dig.BANG) { g.globalAlpha = h.calm() ? 0.3 : 0.2 + 0.2 * Math.sin(t * 5 + x); A.circ(g, (x + 0.5) * s, (y + 0.5) * s, s * 0.6); g.fillStyle = '#ffb21f'; g.fill(); g.globalAlpha = 1; }
        // right beside it: the squares it can be in
        if (lamp === 5 && !me.to && !win) { g.lineWidth = 3; g.strokeStyle = '#fff'; g.globalAlpha = h.calm() ? 1 : 0.8 + 0.2 * Math.sin(t * 7); d.beside().forEach(function (b) { A.rr(g, b[0] * s + 2, b[1] * s + 2, s - 4, s - 4, s * 0.26); g.fillStyle = 'rgba(255,79,94,.5)'; g.fill(); g.stroke(); }); g.globalAlpha = 1; }
        // the cut the drill is making
        if (me.to && me.cut) { g.fillStyle = A.shade(pal().pal.tunnel, -0.25); g.beginPath(); g.moveTo((me.x + 0.5) * s, (me.y + 0.5) * s); A.circ(g, (me.x + 0.5 + (me.to[0] - me.x) * me.p) * s, (me.y + 0.5 + (me.to[1] - me.y) * me.p) * s, s * 0.46); g.fill(); drill -= dt; if (drill <= 0) { drill = 0.11; AU.play('drill', d.tile(me.to[0], me.to[1]) === Dig.STONE ? 1 : 0); spray((me.x + 0.5 + me.face[0] * (0.5 + me.p * 0.9)) * s, (me.y + 0.5 + me.face[1] * (0.5 + me.p * 0.9)) * s, [pal().pal.rock[1], pal().pal.rock[3], '#fff'], 3, 90); } }
        // pieces a blast has laid bare
        S0.bits.forEach(function (b, j) { if (d.found(j) || d.tile(b[0], b[1]) !== Dig.OPEN) return; g.save(); g.translate((b[0] + 0.5) * s, (b[1] + 0.5) * s); B.chip(g, j, s * 0.9, now.round); g.restore(); });
        if (goal && !win) { var u = h.calm() ? 0.5 : (t * 1.6) % 1; g.globalAlpha = 0.9 - u * 0.7; g.strokeStyle = '#fff'; g.lineWidth = 3; A.circ(g, (goal[0] + 0.5) * s, (goal[1] + 0.5) * s, s * (0.25 + u * 0.3)); g.stroke(); g.globalAlpha = 1; }
        var gl = g.createRadialGradient(px, py, 2, px, py, s * (1.2 + lamp * 0.35)); gl.addColorStop(0, HEAT[lamp]); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.globalAlpha = 0.3 + lamp * 0.07; g.fillStyle = gl; g.fillRect(px - s * 3, py - s * 3, s * 6, s * 6); g.globalAlpha = 1;
        g.save(); g.translate(px + Math.sin(no * 20) * 4 * no, py); var f = me.face; if (f[0] < 0) g.scale(-1, 1); else if (f[1]) g.rotate(f[1] * Math.PI / 2); digger(s * 1.02, me.cut, lamp); g.restore();
      }
      if (blast) { blast.t += dt; var b = blast.t / 0.45; if (b >= 1) blast = null; else { g.globalAlpha = 1 - b; g.strokeStyle = '#ffe14a'; g.lineWidth = 8 * (1 - b) + 2; A.circ(g, blast.x, blast.y, s * (0.5 + b * 1.6)); g.stroke(); g.globalAlpha = 1; } }
      sparks(dt);
      g.restore(); A.rr(g, r.x, r.y, r.w, r.h, 14); g.lineWidth = 3; g.strokeStyle = A.INK; g.stroke(); g.restore();
    }
    function sparks(dt) {
      for (var i = bitsFx.length - 1; i >= 0; i--) { var q0 = bitsFx[i]; q0.t += dt; if (q0.t > q0.life) { bitsFx.splice(i, 1); continue; } q0.vy += 260 * dt; q0.x += q0.vx * dt; q0.y += q0.vy * dt; g.globalAlpha = 1 - q0.t / q0.life; g.fillStyle = q0.c; g.fillRect(q0.x - q0.s / 2, q0.y - q0.s / 2, q0.s, q0.s); } g.globalAlpha = 1;
    }
    // a bone is whole: it comes together over the patch, and flies up to its place
    function drawWin(dt) {
      var was = win.t; win.t += dt; var r = R.rock, cx = r.x + r.w / 2, foot = win.cash ? 90 : 62, size = Math.min(r.w * 0.62, r.h * 0.5, 230, r.h - foot - 20), bx = B.box(win.c, win.part), s1 = R.sk.s, tx = R.sk.x + bx.x * s1, ty = R.sk.y + bx.y * s1, cy = Math.min(r.y + r.h * 0.42, r.y + r.h - foot - size / 2 - 4), full = Math.max(bx.w, bx.h, 40) * s1;
      if (was < 2.1) {
        var u = Math.max(0, Math.min(1, (win.t - 1.55) / 0.55)), e = u * u * (3 - 2 * u), pop = Math.min(1, win.t / 0.25), z = (0.3 + 0.7 * pop) * (1 + 0.12 * Math.sin(pop * Math.PI));
        g.save(); A.rr(g, r.x, r.y, r.w, r.h, 14); g.clip(); g.globalAlpha = (1 - e) * pop * 0.82; g.fillStyle = '#1d1230'; g.fillRect(r.x, r.y, r.w, r.h);
        if (!h.calm()) { g.translate(cx, cy); g.rotate(t * 0.4); g.globalAlpha = 0.2 * (1 - e) * pop; g.fillStyle = '#ffe14a'; for (var i = 0; i < 10; i++) { g.rotate(Math.PI / 5); g.beginPath(); g.moveTo(0, 0); g.lineTo(size * 1.4, -size * 0.16); g.lineTo(size * 1.4, size * 0.16); g.closePath(); g.fill(); } } g.restore();
        if (u < 1) { var ny = Math.min(cy + size * 0.62, r.y + r.h - foot + 16), l1 = api.of(win.round, G.list[win.c].bones[win.part]), l2 = L('+{p}% on every sale, for good', { p: Math.round(G.rounds[win.round].per * 100) }); g.globalAlpha = 1 - e; A.text(g, l1, cx, ny, fit(l1, 30, r.w - 20), '#ffe14a'); A.text(g, l2, cx, ny + 30, fit(l2, 16, r.w - 20), '#fff'); if (win.cash) A.text(g, '+' + h.money(win.cash), cx, ny + 56, 22, '#8dff9a'); g.globalAlpha = 1; }
        g.save(); g.translate(cx + (tx - cx) * e, cy + (ty - cy) * e); B.part(g, win.c, win.part, (size + (full - size) * e) * z, win.round); g.restore();
      }
      if (was < 2.1 && win.t >= 2.1) { AU.play('chunk', 0.2); AU.play(win.whole ? 'welcome' : 'big'); h.party(win.whole ? 90 : 26, tx, ty); shakeT = 0.5; if (win.whole) roarNow(); }
      if (win.whole && was < 2.5 && win.t >= 2.5) h.cine(L('Every bone in place'), api.of(win.round, G.list[win.c].name), win.all ? L('All six stand again. Tap one to make it roar.') : win.herd ? L(win.round ? 'Six creatures of gold. And far below, something sparkles.' : 'All six stand again. And far below, something shines.') : L('Tap it to make it roar.'), { sm: true, sec: 2.6 });
      if (win.t > (win.whole ? 4.6 : 2.6)) { look = win.whole && !dig().now() ? win.c : -1; win = null; }
    }
    function roarNow() { roar = 1; shakeT = Math.max(shakeT, 0.6); AU.play('roar', (look >= 0 ? look : current()) / 6); }

    // ---------------------------------------------------------------- the words on the page itself
    function words(now, dt) {
      var pay = L('Every sale +{p}%', { p: money() }), hint = '', d = dig(); if (pay !== texts) { texts = pay; q('#digPay').textContent = pay; q('#digT').textContent = L('The dig'); el.setAttribute('aria-label', L('The dig')); var tb = q('#digTop'); if (tb.scrollWidth > tb.clientWidth) q('#digPay').textContent = '+' + money() + '%'; }   // (a phone on its side has room for the number alone)
      if (now && !win && !now.got && now.n === 0) hint = L('Tap the rock to dig there. The closer you are to a piece of bone, the hotter your lamp gets.');
      else if (now && !win && !now.got && now.n && now.n % HERD === 0) hint = L(now.round > 1 ? 'Crystal! The whole herd once more: +{p}% a bone, and cash on top.' : 'Gold! The whole herd once more: +{p}% a bone, and cash on top.', { p: Math.round(G.rounds[now.round].per * 100) });
      // each of the other two says how, the first time after the page opened
      else if (now && !win && now.job === 'fit' && jv.turnFirst(dt || 0)) hint = L('Right place, wrong way round: tap it to turn it.');
      else if (now && !win && !now.got && !known[now.job] && now.job === 'clean') hint = L('This one is stuck in a block. Rub the dirt away and tap the hard lumps.');
      else if (now && !win && !known[now.job] && now.job === 'fit') hint = L('This one is in pieces. Tap a piece to turn it, drag it to where it belongs.');
      else if (now && !win && !now.got && now.job === 'dig' && now.n >= PARTS && now.n < PARTS + 3) hint = L('Rocks that glow blow a big hole. Boulders never budge: dig around them.');
      var he = q('#digHint'); if (he.textContent !== hint) { he.textContent = hint; } he.hidden = !hint;
      var key = !now && !win ? d.dug() >= d.all ? 'all' : 'wait' : ''; if (key + L('The dig') !== cardKey) {
        cardKey = key + L('The dig'); var ce = q('#digCard'); ce.hidden = !key;
        if (key) { q('#digCardT').textContent = key === 'all' ? L('All six stand again') : L('That was the last bone for now'); q('#digCardS').textContent = key === 'all' ? L('Look at them with the arrows, and tap one to make it roar.') : L('More turn up while you play or are away. They wait for you.'); q('#digBack').textContent = L('Back to the mine'); }
      }
    }

    // ---------------------------------------------------------------- what happens down there
    api.event = function (e) {
      if (!on) return; var bn = dig().now(); if (e.k === 'bit') AU.play('bit', e.got / e.of);
      if (e.k !== 'bone' && (e.k === 'turn' || (bn && bn.job !== 'dig'))) { if (e.k === 'bang') shakeT = 0.8; jv.event(e); return; }
      var s = R.s, x = (e.x + 0.5) * s, y = (e.y + 0.5) * s, p = pal().pal;
      if (e.k === 'dug') { dirty = true; spray(x, y, e.was === Dig.STONE ? ['#8f93ab', '#b9bdd2'] : [p.rock[1], p.rock[2], p.rock[3]], e.blast ? 7 : 5, e.blast ? 260 : 110); if (!e.blast) AU.play('chunk', e.was === Dig.STONE ? 0 : 0.6); }
      else if (e.k === 'bang') { blast = { x: x, y: y, t: 0 }; shakeT = 1; AU.play('bang'); spray(x, y, ['#ffe14a', '#ff8a1f', '#fff'], 26, 320); }
      else if (e.k === 'bit') { spray(x, y, SHINE[bn ? bn.round : 0], 16, 200); }
      else if (e.k === 'bone') { known[Dig.job(e.n - 1)] = true; jv.reset(); bitsFx = []; win = { c: e.c, part: e.part, round: e.round, cash: e.cash, n: e.n, t: 0, whole: e.whole, herd: e.herd, all: e.all }; look = -1; goal = null; keys = []; down = false; dirty = true; cam = 0; AU.play('trophy'); h.save(); }
    };

    // ---------------------------------------------------------------- hands
    function tile(e) { var r = R.rock; return [Math.floor((e.clientX - r.x) / R.s), Math.floor((e.clientY - r.y + cam) / R.s)]; }
    function inside(e, r) { return e.clientX >= r.x && e.clientX <= r.x + r.w && e.clientY >= r.y && e.clientY <= r.y + r.h; }
    function point(e) {
      var a = tile(e); if (a[0] < 0 || a[0] >= G.w || a[1] < 0 || a[1] >= G.h) return; if (goal && goal[0] === a[0] && goal[1] === a[1]) return;
      dig().go(a[0], a[1]); goal = a; if (!dig().going()) { goal = null; var m = dig().digger(); if (m.x !== a[0] || m.y !== a[1]) no = 1; }
    }
    // one finger at a time: a second one on the screen neither moves nor drops what the first one has
    function other(e) { return down && e.pointerId !== finger; }
    cv.addEventListener('pointerdown', function (e) {
      if (other(e) && !e.isPrimary) return; finger = e.pointerId;
      if (win) { if (win.t > 0.4 && win.t < 1.55) win.t = 1.55; return; }
      if (inside(e, R.rock) && dig().now() && dig().now().job !== 'dig') { down = true; if (cv.setPointerCapture) try { cv.setPointerCapture(e.pointerId); } catch (x) {} jv.down(e); }
      else if (inside(e, R.rock) && dig().now()) { down = true; goal = null; if (cv.setPointerCapture) try { cv.setPointerCapture(e.pointerId); } catch (x) {} point(e); }
      else if (inside(e, R.cave)) { var k = look >= 0 ? look : current(); if (whole(k)) { if (roar < 0.4) roarNow(); } else AU.play('pick', 0.5); }
    });
    cv.addEventListener('pointermove', function (e) { if (!down || other(e) || win || !dig().now()) return; if (dig().now().job !== 'dig') jv.move(e); else point(e); });
    ['pointerup', 'pointercancel'].forEach(function (ev) { cv.addEventListener(ev, function (e) { if (other(e)) return; down = false; jv.up(ev === 'pointercancel'); }); });
    function turn(by) { AU.play('click'); var k = look >= 0 ? look : current(); look = (k + by + G.list.length) % G.list.length; roar = 0; }
    q('#digL').addEventListener('click', function () { turn(-1); }); q('#digR').addEventListener('click', function () { turn(1); });
    q('#digX').addEventListener('click', function () { AU.play('click'); api.close(); }); q('#digBack').addEventListener('click', function () { AU.play('click'); api.close(); });
    var KEY = { arrowup: [0, -1], w: [0, -1], arrowdown: [0, 1], s: [0, 1], arrowleft: [-1, 0], a: [-1, 0], arrowright: [1, 0], d: [1, 0] };
    function dirOf(e) { return KEY[window.Tycoon.letter(e, 'wasdm')]; }   // m is the sound's, in game.js
    // game.js sends every key here while the dig is open; true: it was for the dig
    api.key = function (e) { if (e.key === 'Escape') { api.close(); return true; } var k = dirOf(e), jb = dig().now(); if (jb && jb.job !== 'dig' && !win) { var on2 = document.activeElement; if (e.key === 'Enter' || e.key === ' ') { if (on2 && on2.tagName === 'BUTTON') return false; k = 'do'; } if (!k) return false; if (on2 !== el) el.focus({ preventScroll: true }); if (!e.repeat) jv.key(k); return true; } if (!k) return false; if (!e.repeat && !win) { keys = keys.filter(function (x) { return x !== k; }); keys.push(k); goal = null; if (dig().now()) { var m = dig().digger(); dig().go(m.x + k[0], m.y + k[1]); if (!dig().going()) no = 1; } } return true; };
    addEventListener('keyup', function (e) { var k = dirOf(e); if (k) jv.key(null); if (k) keys = keys.filter(function (x) { return x[0] !== k[0] || x[1] !== k[1]; }); });
    addEventListener('blur', function () { keys = []; down = false; jv.key(null); jv.up(true); });
    window.Tycoon.cmdKey(function () { keys = []; jv.key(null); });

    var back = null;
    api.open = function () {
      if (on || !dig().open() || !h.core().S.dig) return false; on = true; back = document.activeElement; el.hidden = false; document.body.classList.add('digging'); win = null; look = -1; keys = []; goal = null; bitsFx = []; cam = 0; jv.reset(); lampWas = 0; texts = ''; cardKey = '?';
      layout(); words(dig().now()); var fb = dig().now(); (fb && fb.job !== 'dig' ? el : q('#digX')).focus({ preventScroll: true }); return true;
    };
    api.close = function () { if (!on) return; on = false; el.hidden = true; document.body.classList.remove('digging'); dig().go(null); h.save(); if (back && back.focus) try { back.focus({ preventScroll: true }); } catch (e) {} if (h.closed) h.closed(); };
    api.isOpen = function () { return on; };
    api.resize = function () { if (on) layout(); };
    api.busy = function () { return !!win; };
    api.rect = function () { return R; }; api.jobs = jv;
    return api;
  };
})();
