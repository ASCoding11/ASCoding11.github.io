/*
 * What is on the glass (SR.Hud). Three displays for three bodies, drawn on one canvas, with words in the page:
 *   Kittiwake  a weather chart: isobars for the hull, upright bars for the storm charge, wind barbs on the compass
 *   the Kettle a brass pressure gauge with the hull as a ring of plates round it
 *   on foot    almost nothing: how much light is on you, and who is getting suspicious
 *
 *   Hud.goal(text, {n, of} | null) · Hud.mark(id, pos | fn, {label, kind, r}) · Hud.unmark(id) · Hud.tip(text, seconds) (keys as {jump})
 *   Hud.toast(text, small) · Hud.card(small, big, seconds) · Hud.boss(foe | null, name, phases) · Hud.boot(seconds) · Hud.bars(on) · Hud.on
 */
(function () {
  'use strict';
  var T3 = THREE, M = SR.M, G = SR.G, Cam = SR.Cam, V3 = T3.Vector3, H = SR.Hud = { on: false, k: 1, bootT: 9, marks: {}, warn: 0 };
  var IV = '#f6eddc', ICE = '#a9dcec', GOLD = '#ffc65c', ORG = '#ff7434', RED = '#ff4a38', TAU = Math.PI * 2, F1 = '"Big Shoulders Display",Impact,sans-serif', F2 = '"Barlow Condensed","Arial Narrow",sans-serif';
  var cv, g, W = 0, HH = 0, S = 1, U = 1, root, el = {}, t = 0, v = new V3(), v2 = new V3(), hitT = 9, hitK = 0, killT = 9, dmg = [], sway = { x: 0, y: 0, a: 0, b: 0 }, hpShow = 1, boss = null, bossHp = 1, gust = 0, catchT = 9;
  SR.T = SR.t;
  var KEYS = { kbm: { move: 'W A S D', sprint: 'Shift', jump: 'Space', crouch: 'C', fire: 'Left click', aim: 'Right click', sprat: 'Q', beam: 'F', melee: 'V', storm: 'R', use: 'E', objective: 'Tab', look: 'Mouse' }, pad: { move: 'Left stick', sprint: 'L3', jump: 'A', crouch: 'B', fire: 'RT', aim: 'LT', sprat: 'LB', beam: 'RB', melee: 'X', storm: 'Y', use: 'Y', objective: 'D-pad', look: 'Right stick' }, touch: { move: 'Stick', sprint: 'Push the stick far', jump: 'Up', crouch: 'Down', fire: 'Blast', aim: 'Heavy', sprat: 'Sprats', beam: 'Light', melee: 'Punch', storm: 'Catch', use: 'Use', look: 'Drag', objective: 'Flag' } };
  var KET = { fire: 'Ram', aim: 'Rivets', sprat: 'Hook', beam: 'Boil', melee: 'Slam', jump: 'Hop', crouch: 'Duck' };
  H.key = function (a, kind) { var d = SR.In.dev, P = kind ? { kind: kind } : G.player; if (d === 'touch' && kind && a === 'jump' && kind === 'foot') return SR.T('Roll'); if (d === 'touch' && SR.Build && SR.Build.cur && a === 'fire') return SR.T('Press'); if (d === 'touch' && P && P.kind !== 'bird' && KET[a]) return SR.T(P.kind === 'foot' && a === 'fire' ? 'Throw' : KET[a]); return SR.T((KEYS[d] || KEYS.kbm)[a] || a); };
  function keyed(s) { return SR.T(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\{(\w+)\}/g, function (m, a) { return '<kbd>' + H.key(a) + '</kbd>'; }); }

  H.init = function (host) {
    root = host; host.innerHTML = '<canvas id="hcv" aria-hidden="true"></canvas><div id="hbarT" class="hbar"></div><div id="hbarB" class="hbar"></div><div id="goal"><i></i><b></b><span></span></div><div id="prompt" hidden><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"></circle><circle class="a" cx="22" cy="22" r="19"></circle></svg><kbd></kbd><span></span></div><div id="tip"></div><div id="toasts"></div><div id="card"><small></small><b></b><i></i></div><div id="subs" aria-live="polite"><b></b><span></span></div><div id="bossn"></div>';
    cv = host.querySelector('#hcv'); g = cv.getContext('2d'); ['goal', 'prompt', 'tip', 'toasts', 'card', 'subs', 'bossn'].forEach(function (k) { el[k] = host.querySelector('#' + k); });
    SR.on('hit', function (f, d, h) { hitT = h && h.tick && hitT < .1 ? hitT : 0; hitK = h && h.blocked ? .3 : M.clamp(.7 + (d || 0) / 50, .7, 1.8); }); SR.on('ko', function (f) { if (f && !f.byWreck) killT = 0; }); SR.on('hurt', function (d, h) { if (h && h.dir) dmg.push({ x: h.dir.x, z: h.dir.z, t: 0, k: Math.min(1, .35 + d / 40) }); gust = 1; }); SR.on('stormCatch', function () { catchT = 0; }); SR.on('begin', function () { dmg.length = 0; hpShow = 1; });
  };
  H.show = function (on) { H.on = on; if (root) root.classList.toggle('on', on); };
  H.clear = function () { H.marks = {}; boss = null; el.bossn.textContent = ''; H.goal(null); H.tip(null); el.toasts.innerHTML = ''; el.card.classList.remove('on'); H.bars(false); H.sub(null); H.warn = 0; };
  H.goal = function (s, n) { var G_ = el.goal; if (!G_) return; if (!s) { G_.classList.remove('on'); H.goalText = null; return; } if (s !== H.goalText) { G_.classList.remove('new'); void G_.offsetWidth; G_.classList.add('new'); if (SR.Audio) SR.Audio.play('goal', { vol: .5 }); } H.goalText = s; G_.classList.add('on'); G_.querySelector('b').textContent = SR.T(s); G_.querySelector('span').textContent = n ? n.n + ' / ' + n.of : ''; };
  H.mark = function (id, pos, o) { H.marks[id] = Object.assign({ pos: pos, t: 0, k: 0 }, o); }; H.unmark = function (id) { delete H.marks[id]; };
  var tipT = 0; H.tip = function (s, sec, until) { var e = el.tip; if (!e) return; if (!s) { e.classList.remove('on'); tipT = 0; H.tipNow = null; return; } e.innerHTML = keyed(s); e.classList.add('on'); tipT = sec || 6; H.tipNow = s; H.tipDone = until || null; if (SR.Audio) SR.Audio.play('uiTick', { vol: .4 }); };
  H.toast = function (s, small) { var d = document.createElement('div'); d.textContent = SR.T(s); if (small) d.className = 'sm'; el.toasts.appendChild(d); while (el.toasts.children.length > 3) el.toasts.firstChild.remove(); setTimeout(function () { d.classList.add('out'); }, 2100); setTimeout(function () { d.remove(); }, 2700); };
  var cardT = 0; H.card = function (a, b, sec, c) { var e = el.card; e.children[0].textContent = SR.T(a || ''); e.children[1].textContent = SR.T(b || ''); e.children[2].textContent = SR.T(c || ''); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); cardT = sec || 4; };
  H.sub = function (who, text, col) { var e = el.subs; if (!e) return; if (!who && !text) { e.classList.remove('on'); return; } if (!SR.settings.subtitles) return; e.children[0].textContent = who || ''; e.children[0].style.color = col || GOLD; e.children[1].textContent = text; e.classList.add('on'); };
  H.boss = function (f, name) { boss = f; bossHp = 1; el.bossn.textContent = f ? SR.T(name || '') : ''; };
  H.boot = function (sec) { H.bootT = 0; H.bootD = sec || 2.6; };
  H.job = function (on) { if (root) root.classList.toggle('job', !!on); };
  H.bars = function (on) { if (root) root.classList.toggle('cine', !!on); };

  // ---------------------------------------------------------------- drawing
  function size() { var w = window.innerWidth, h = window.innerHeight, s = Math.min(window.devicePixelRatio || 1, SR.R.q && SR.R.q.small ? 1.5 : 2); if (w === W && h === HH && s === S) return; W = w; HH = h; S = s; cv.width = Math.round(w * s); cv.height = Math.round(h * s); cv.style.width = w + 'px'; cv.style.height = h + 'px'; U = M.clamp(Math.min(w / 1280, h / 720), .62, 1.5); }
  function col(c, a) { g.globalAlpha = Math.max(0, Math.min(1, a)); g.strokeStyle = g.fillStyle = c; }
  function line(x0, y0, x1, y1, w) { g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  function arc(x, y, r, a, b, w) { if (b <= a) return; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); }
  function text(s, x, y, px, font, al, wt) { g.font = (wt || 600) + ' ' + px.toFixed(1) + 'px ' + (font || F2); g.textAlign = al || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
  function poly(p, fill, w) { g.beginPath(); for (var i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.closePath(); if (fill) g.fill(); else { g.lineWidth = w || 1.5; g.stroke(); } }
  // where a point in the world is on the glass: v.x, v.y in page pixels, v.z < 0 behind the eye
  function proj(p, out) { out.copy(p).applyMatrix4(SR.R.camera.matrixWorldInverse); var behind = out.z > -.05, z = Math.max(.05, Math.abs(out.z)), e = SR.R.camera.projectionMatrix.elements, x = out.x * e[0] / z, y = out.y * e[5] / z; if (behind) { x = -x; y = -y; if (Math.abs(x) + Math.abs(y) < 1.6) y = -1.6; } out.x = (x * .5 + .5) * W; out.y = (.5 - y * .5) * HH; out.z = behind ? -1 : z; return out; }
  H.proj = proj;

  H.frame = function (real, dt) {
    if (!g) return; size(); t += real; hitT += real; killT += real; catchT += real; H.bootT += real; if (tipT > 0) { tipT -= real; if (tipT <= 0 || H.tipDone && H.tipDone()) H.tip(null); } if (cardT > 0) { cardT -= real; if (cardT <= 0) el.card.classList.remove('on'); } gust = Math.max(0, gust - real * 3);
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); if (H.count != null || el._c) { var c0 = H.count == null ? '' : String(Math.max(0, Math.ceil(H.count))); el._c = H.count != null; el.goal.querySelector('span').textContent = c0; el.goal.classList.toggle('hurry', H.count != null && H.count < 11); } var P = G.player; prompt(); if (H.over && P && H.on) { g.setTransform(S, 0, 0, S, 0, 0); H.over(g, W, HH, U); g.globalAlpha = 1; return; } if (!H.on || !P || G.cine) { H.k = 0; return; } H.k = M.approach(H.k, P.tether ? .35 : 1, 3, real); g.setTransform(S, 0, 0, S, 0, 0); g.lineCap = 'butt'; g.lineJoin = 'miter';
    // the glass lags a little behind the head
    sway.a = M.damp(sway.a, M.clamp(-SR.In.look.x * 260, -26, 26), 7, real); sway.b = M.damp(sway.b, M.clamp(SR.In.look.y * 260, -20, 20) + (P.v ? M.clamp(P.v.y * .25, -9, 9) : 0), 7, real); if (!SR.settings.shake) sway.a = sway.b = 0;
    var kl = (P.kind === 'kettle' ? 'ket ' : '') + (boss ? 'bos' : ''); if (kl !== H.kl) { H.kl = kl; root.classList.toggle('ket', P.kind === 'kettle'); root.classList.toggle('bos', !!boss); } hpShow = M.damp(hpShow, P.hp / P.hpMax, 6, real); marks(P); if (P.kind === 'bird') bird(P, real); else if (P.kind === 'kettle') kettle(P, real); else foot(P, real); hurts(P, real); if (boss) bossbar(real); g.globalAlpha = 1;
  };

  function prompt() {
    var u = SR.Use && SR.Use.near, e = el.prompt; if (!u || !H.on || G.cine || G.paused || G.player && G.player.frozen) { if (!e.hidden) e.hidden = true; return; } if (e.hidden) e.hidden = false; var lab = SR.T(typeof u.label === 'function' ? u.label() : u.label), k = H.key('use'); if (e._l !== lab + k) { e._l = lab + k; e.children[1].textContent = k; e.children[2].textContent = lab; e.classList.toggle('hold', !!u.hold); }
    e.querySelector('.a').style.strokeDashoffset = 119.4 * (1 - SR.Use.k); proj(u.pos, v); var x = M.clamp(v.x, W * .2, W * .8), y = M.clamp(v.y, HH * .22, HH * .74); if (v.z < 0) { x = W / 2; y = HH * .66; } e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
  }

  // places to go: a small storm-warning cone (a triangle, the way harbours hoist them) with the distance under it
  function marks(P) {
    for (var id in H.marks) {
      var m = H.marks[id], p = typeof m.pos === 'function' ? m.pos() : m.pos; if (!p) continue; m.k = M.approach(m.k, 1, 3, 1 / 60); proj(p, v); var mx = 58 * U, my = 74 * U, x = v.x, y = v.y - (m.up == null ? 0 : m.up), off = v.z < 0 || x < mx || x > W - mx || y < my || y > HH - my, a = .95 * m.k, c = m.col || (m.kind === 'foe' ? RED : GOLD), s = 8 * U;
      if (off) { var dx = x - W / 2, dy = y - HH / 2, k = Math.min((W / 2 - mx) / Math.max(1, Math.abs(dx)), (HH / 2 - my) / Math.max(1, Math.abs(dy))); x = W / 2 + dx * k; y = HH / 2 + dy * k; col(c, a); g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx) + Math.PI / 2); poly([0, -s * 1.7, s, s * .6, 0, s * .1, -s, s * .6], true); g.restore(); }
      else { var bob = Math.sin(t * 3) * 1.5 * U; col('#0b1216', a * .5); poly([x - s - 2, y - s * 1.5 + bob - 2, x + s + 2, y - s * 1.5 + bob - 2, x, y + s * .25 + bob + 3], true); col(c, a); poly([x - s, y - s * 1.5 + bob, x + s, y - s * 1.5 + bob, x, y + s * .15 + bob], true); }
      var d = p.distanceTo(P.cpos); if (d > (m.near || 6)) { col(IV, a * .9); text(Math.round(d) + ' m', x, y + 15 * U, 14 * U, F2, 'center', 600); } if (m.label && !off) { col(c, a); text(SR.T(m.label), x, y - s * 1.5 - 11 * U, 14 * U, F2, 'center', 700); }
    }
  }
  function hurts(P, real) { var cx = W / 2, cy = HH / 2, R0 = Math.min(W, HH) * .33; for (var i = dmg.length - 1; i >= 0; i--) { var d = dmg[i]; d.t += real; if (d.t > 1.1) { dmg.splice(i, 1); continue; } var a = Math.atan2(-(d.x * Cam.right.x + d.z * Cam.right.z), -(d.x * Math.sin(Cam.yaw) + d.z * Math.cos(Cam.yaw))) - Math.PI / 2; col(RED, d.k * (1 - d.t / 1.1)); for (var j = 0; j < 3; j++) arc(cx, cy, R0 + j * 6 * U, a - .26 + j * .06, a + .26 - j * .06, (3.4 - j) * U); } }
  function hitmark(x, y, r) { if (hitT < .16) { var k = 1 - hitT / .16, q = r + 7 * U + (1 - k) * 4 * U, e = q + 7 * U * hitK; col(killT < .3 ? ORG : IV, k); for (var i = 0; i < 4; i++) { var a = Math.PI / 4 + i * Math.PI / 2; line(x + Math.cos(a) * q, y + Math.sin(a) * q, x + Math.cos(a) * e, y + Math.sin(a) * e, 2.2 * U); } } }
  function bossbar(real) { var w = Math.min(W * .46, 620), x = W / 2 - w / 2, y = 34 * U + (W < 760 ? 30 : 0), k = M.sat(boss.hpK != null ? (typeof boss.hpK === 'function' ? boss.hpK() : boss.hpK) : boss.hp / boss.hpMax); bossHp = M.damp(bossHp, k, 3, real); var n = boss.phases || 1; col('#0a1013', .62); g.fillRect(x - 3, y - 3, w + 6, 13); col(IV, .35); g.fillRect(x, y, w * bossHp, 7); col(RED, 1); g.fillRect(x, y, w * k, 7); col('#0a1013', .9); for (var i = 1; i < n; i++) g.fillRect(x + w * i / n - 1.5, y - 1, 3, 9); }

  // ---------------------------------------------------------------- Kittiwake: the weather chart
  function boot(a, b) { return H.bootT > (H.bootD || 0) ? 1 : M.smooth(M.inv(a, b, H.bootT / H.bootD)); }
  function bird(P, real) {
    var cx = W / 2 + sway.a, cy = HH / 2 + sway.b, k = H.k, C = SR.Combat, R = Math.min(W * .30, HH * .40), low = hpShow < .3, S_ = P.S, j = gust && SR.settings.shake ? (Math.random() - .5) * 7 * gust : 0; cx += j;
    // hull: four isobars on the left that break up as it falls
    var b1 = boot(.05, .45), n = 4; for (var i = 0; i < n; i++) { var on = M.sat(hpShow * n - i), r = R + i * 7 * U, half = (.50 - i * .055) * b1, c = low ? RED : IV; col(IV, .16 * k); arc(cx, cy, r, Math.PI - half, Math.PI + half, 1.2 * U); col(c, (low ? .65 + .35 * Math.sin(t * 9) : .85) * k); arc(cx, cy, r, Math.PI + half - 2 * half * on, Math.PI + half, (2.6 - i * .35) * U); }
    var lx = cx - (R + 40 * U), la = b1 * k; col(low ? RED : IV, .95 * la); text(Math.round(P.hp), lx, cy - 3 * U, 25 * U, F1, 'right', 700); col(ICE, .75 * la); text(SR.T('HULL'), lx, cy + 15 * U, 12.5 * U, F2, 'right', 600);
    // storm charge: three upright bars on the right
    var b2 = boot(.2, .6), bx = cx + R + 6 * U, max = P.chargeMax || 3, bh = 30 * U; for (i = 0; i < max; i++) { var f = M.sat(P.charge - i), y0 = cy + (max / 2 - i) * (bh + 6 * U) - 3 * U, xx = bx - Math.pow((i + .5 - max / 2) / max * 2, 2) * 12 * U; col(ICE, .22 * k * b2); g.fillRect(xx, y0 - bh, 7 * U, bh); col(f >= 1 ? GOLD : ICE, (f >= 1 ? .95 : .6) * k * b2); g.fillRect(xx, y0 - bh * f, 7 * U, bh * f); if (catchT < .7) { col('#ffffff', (1 - catchT / .7) * k); g.fillRect(xx - 3, y0 - bh, 13 * U, bh); } }
    col(GOLD, .9 * k * b2); text(SR.T('CHARGE'), bx + 20 * U, cy + 15 * U, 12.5 * U, F2, 'left', 600); text(P.charge.toFixed(1), bx + 20 * U, cy - 3 * U, 25 * U, F1, 'left', 700);
    compass(P, cx, 30 * U + sway.b * .5, boot(.35, .75) * k);
    // speed and height, along the bottom like a tide table
    var b3 = boot(.45, .85) * k, sp = P.v.length() * 1.944, by = HH - 50 * U + sway.b, hs = Math.max(0, P.height); if (W > 620) { col(IV, .95 * b3); text(Math.round(sp), cx - 118 * U, by, 27 * U, F1, 'right', 700); text(Math.round(hs), cx + 118 * U, by, 27 * U, F1, 'left', 700); col(ICE, .75 * b3); text(SR.T('KNOTS'), cx - 118 * U, by + 18 * U, 12 * U, F2, 'right', 600); text(SR.T('METRES UP'), cx + 118 * U, by + 18 * U, 12 * U, F2, 'left', 600); }
    // sprats: the shoal, as little fish
    var sn = SR.TUNING.fly.spratMax, rdy = P.spratT <= 0 ? 1 : 1 - Math.min(1, P.spratT / SR.TUNING.fly.spratCool); if (P.can && P.can.sprat !== false && SR.In.dev !== 'touch') for (i = 0; i < sn; i++) { var x = cx + (i - (sn - 1) / 2) * 11 * U, up = rdy * sn > i; col(up ? (rdy >= 1 ? GOLD : ICE) : IV, (up ? .9 : .22) * b3); poly([x - 3 * U, by, x, by - 5 * U, x + 3 * U, by, x + 1 * U, by + 5 * U, x + 3 * U, by + 8 * U, x - 3 * U, by + 8 * U, x - 1 * U, by + 5 * U], true); }
    if (SR.In.dev !== 'touch' && W > 900) keys([['fire', 'Blast', 1, P.can.fire !== false], ['aim', 'Heavy blast', 1, P.can.fire !== false], ['sprat', 'Sprats', rdy, P.can.sprat !== false], ['beam', 'Big Light', P.charge >= 1 ? 1 : P.charge, P.can.beam !== false], ['melee', P.height > 6 ? 'Dive strike' : 'Punch', 1, P.can.melee !== false], ['storm', 'Catch the storm', P.stormT <= 0 ? 1 : 1 - Math.min(1, P.stormT / SR.TUNING.fly.stormT), P.can.storm !== false && G.level && G.level.storm]], b3);
    foes(P, k); rockets(P, k, real); reticle(P, cx - sway.a * .75 - j, cy - sway.b * .75, real, k);
    if (P.fast > .4) { col(ICE, .13 * P.fast * k); for (i = 0; i < 3; i++) arc(cx, cy, R * (1.18 + i * .13) + ((t * 60 + i * 20) % 20) * U, .2, Math.PI - .2, 1); }
  }
  function compass(P, cx, y, a) {
    if (a <= 0) return; var span = 1.15, w = Math.min(W * .34, 430 * U), h0 = Cam.yaw, i; col(IV, .5 * a); line(cx - w / 2, y + 12 * U, cx + w / 2, y + 12 * U, 1); for (i = 0; i < 24; i++) { var ang = i * TAU / 24, d = M.wrap(h0 - ang); if (Math.abs(d) > span / 2) continue; var x = cx + d / span * w, f = 1 - Math.pow(Math.abs(d) / span * 2, 3), big = i % 6 === 0; col(big ? IV : ICE, a * f * (big ? .95 : .5)); line(x, y + 12 * U, x, y + (big ? 3 : 7) * U, 1.4); if (big) text(SR.T(['N', 'E', 'S', 'W'][i / 6]), x, y - 6 * U, 15 * U, F1, 'center', 700); }
    for (var id in H.marks) { var m = H.marks[id], p = typeof m.pos === 'function' ? m.pos() : m.pos; if (!p) continue; d = M.clamp(M.wrap(h0 - Math.atan2(p.x - P.pos.x, p.z - P.pos.z)), -span / 2, span / 2); col(m.col || GOLD, a); x = cx + d / span * w; poly([x - 5 * U, y + 15 * U, x + 5 * U, y + 15 * U, x, y + 22 * U], true); }
    // the wind, as a barb: a stick with feathers for its strength
    var wi = SR.FX.wind || v2.set(3, 0, 1), sp = Math.hypot(wi.x, wi.z), wa = Math.atan2(wi.x, wi.z) - h0, bx = cx + w / 2 + 30 * U; if (W > 760) { g.save(); g.translate(bx, y + 6 * U); g.rotate(-wa); col(ICE, .85 * a); line(0, 12 * U, 0, -12 * U, 1.5); for (i = 0; i < Math.min(4, 1 + sp / 4); i++) line(0, -12 * U + i * 5 * U, 8 * U, -15 * U + i * 5 * U, 1.5); g.beginPath(); g.arc(0, 12 * U, 2.4 * U, 0, TAU); g.fill(); g.restore(); }
  }
  function reticle(P, x, y, real, k) {
    var C = SR.Combat, S_ = P.S, on = C.aim.foe && C.aim.foe.alive, c = on ? ORG : IV, h = P.heat || 0, r = (9 + 7 * h) * U; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 3 * S; col(c, .95 * k); g.beginPath(); g.arc(x, y, 1.7 * U, 0, TAU); g.fill();
    // two prongs a side, like the fork over each fist
    for (var s = -1; s < 2; s += 2) { line(x + s * r, y - 4 * U, x + s * (r + 9 * U), y - 4 * U, 1.8 * U); line(x + s * r, y + 4 * U, x + s * (r + 9 * U), y + 4 * U, 1.8 * U); } g.shadowBlur = 0;
    var hv = S_.coil > .08 ? S_.coil / SR.TUNING.fly.heavyT : 0; if (hv > 0) { col(hv >= 1 ? GOLD : ICE, k); arc(x, y, 24 * U, -Math.PI / 2, -Math.PI / 2 + TAU * M.sat(hv), 3 * U); } if (h > .55) { col(h > .85 ? RED : ORG, k * .8); arc(x, y, 24 * U, Math.PI * .5 - h * 1.1, Math.PI * .5 + h * 1.1, 2.4 * U); }
    var L = P.locks; if (L && L.length) L.forEach(function (l, i) { var f = l.foe || l, p = f.aim || f.c; if (!p || f.alive === false) return; proj(p, v2); if (v2.z < 0) return; var q = 11 * U; col(GOLD, k); g.save(); g.translate(v2.x, v2.y); g.rotate(t * 1.6 + i); poly([0, -q, q, 0, 0, q, -q, 0], false, 1.8 * U); g.restore(); });
    if (L && L.length) { col(GOLD, k); text(L.length + ' / ' + SR.TUNING.fly.spratMax, x, y + 40 * U, 17 * U, F1, 'center', 700); }
    if (boss && boss.tied > 0) { col(GOLD, 1); arc(x, y, 40 * U, -Math.PI / 2, -Math.PI / 2 + TAU * M.sat(boss.tied), 5 * U); }
    if (SR.In.dev !== 'touch' && P.charge < 1 && P.stormT <= 0 && !(S_.storm > 0) && P.can.storm !== false && G.level && G.level.storm) { col(GOLD, k * (.7 + .3 * Math.sin(t * 8))); text(H.key('storm') + '  ' + SR.T('Raise a fist: catch it'), x, y + 62 * U, 17 * U, F2, 'center', 700); } hitmark(x, y, r);
  }
  // rockets on their way: a red chevron round the sight that closes in as they do, a diamond on the ones in view. A dash shakes them off, a bolt bursts them
  var pipT = 0; function rockets(P, k, real) {
    var L = SR.Combat.missiles, cx = W / 2, cy = HH / 2, near = 1e9, n = 0; pipT -= real;
    for (var i = 0; i < L.length; i++) {
      var m = L[i]; if (m.mine || m.foe !== P || m.t < .35) continue; var d = m.p.distanceTo(P.cpos); if (d > 220) continue; n++; near = Math.min(near, d); proj(m.p, v2); var in_ = v2.z > 0 && v2.x > 0 && v2.x < W && v2.y > 0 && v2.y < HH, u = M.sat(d / 110), a = Math.atan2(v2.y - cy, v2.x - cx), q = (74 + 80 * u) * U; col(RED, k * (.62 + .38 * Math.sin(t * (12 + 24 * (1 - u)) + i)));
      if (in_) { var s = M.clamp(260 * U / Math.max(4, v2.z), 5 * U, 13 * U); poly([v2.x, v2.y - s, v2.x + s, v2.y, v2.x, v2.y + s, v2.x - s, v2.y], false, 2 * U); }
      g.save(); g.translate(cx + Math.cos(a) * q, cy + Math.sin(a) * q); g.rotate(a); g.lineWidth = 3 * U; g.beginPath(); g.moveTo(-3 * U, -9 * U); g.lineTo(5 * U, 0); g.lineTo(-3 * U, 9 * U); g.stroke(); g.restore();
    }
    if (!n) return; if (near < 130 && pipT <= 0) { pipT = M.clamp(near / 260, .09, .4); if (SR.Audio) SR.Audio.play('lock', { rate: .62, vol: .5 }); }
    if (near < 95) { g.shadowColor = 'rgba(0,0,0,.8)'; g.shadowBlur = 5 * S; col('#ffb09a', k * (P.dashCool <= 0 ? 1 : .5)); text(SR.T('Rockets: dash to shake them'), cx, cy - 168 * U, 18 * U, F2, 'center', 700); g.shadowBlur = 0; }
  }
  // brackets on whoever matters, arrows to whoever is behind you
  function foes(P, k) {
    var n = 0, cx = W / 2, cy = HH / 2; for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f.ghost || f.quiet) continue; var p = f.aim || f.c, d = p.distanceTo(P.cpos); if (d > 700) continue; proj(p, v2); var off = v2.z < 0 || v2.x < 0 || v2.x > W || v2.y < 0 || v2.y > HH, hot = f === SR.Combat.aim.foe || f.hurtT < 2;
      if (off) { if (d > 260 || n++ > 5) continue; var a = Math.atan2(v2.y - cy, v2.x - cx), q = Math.min(W, HH) * .40; col(f.alarm > 0 ? RED : ORG, k * .7); g.save(); g.translate(cx + Math.cos(a) * q * 1.12, cy + Math.sin(a) * q); g.rotate(a); poly([7 * U, 0, -4 * U, 6 * U, -4 * U, -6 * U], true); g.restore(); continue; }
      var s = M.clamp(620 * U * (f.r || 1) / Math.max(4, v2.z) * 1.25, 9 * U, 90 * U), e = s * .38; col(hot ? ORG : IV, k * (hot ? .95 : d < 220 ? .42 : .25)); g.lineWidth = (hot ? 2 : 1.3) * U; g.beginPath(); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { g.moveTo(v2.x + c[0] * s, v2.y + c[1] * (s - e)); g.lineTo(v2.x + c[0] * s, v2.y + c[1] * s); g.lineTo(v2.x + c[0] * (s - e), v2.y + c[1] * s); }); g.stroke();
      if (hot && f.hpMax && f !== boss) { var w = Math.max(30 * U, s * 1.4); col('#0a1013', .6 * k); g.fillRect(v2.x - w / 2, v2.y - s - 10 * U, w, 4 * U); col(ORG, k); g.fillRect(v2.x - w / 2, v2.y - s - 10 * U, w * M.sat(f.hp / f.hpMax), 4 * U); }
    }
  }
  // what each key does, quietly, bottom right
  function keys(l, a) { var y = HH - 30 * U, x = W - 30 * U; for (var i = l.length - 1; i >= 0; i--) { var e = l[i]; if (!e[3]) continue; var r = e[2]; col(IV, a * (r >= 1 ? .85 : .35)); text(SR.T(e[1]), x - 78 * U, y, 15 * U, F2, 'right', 600); var kx = x - 70 * U, kw = 70 * U; col(r >= 1 ? GOLD : IV, a * (r >= 1 ? .9 : .35)); g.lineWidth = 1.2; g.strokeRect(kx, y - 9 * U, kw, 18 * U); if (r > 0 && r < 1) { col(ICE, a * .35); g.fillRect(kx, y - 9 * U, kw * r, 18 * U); } col(r >= 1 ? GOLD : IV, a * (r >= 1 ? 1 : .5)); text(H.key(e[0]), kx + kw / 2, y + .5, 13 * U, F2, 'center', 700); y -= 23 * U; } }

  // ---------------------------------------------------------------- the Kettle: a brass gauge
  function kettle(P, real) {
    var k = H.k, R = 62 * U, small = SR.In.dev === 'touch' || W < 760, x = small ? 74 * U + 6 : 98 * U, y = small ? 86 * U + 44 : HH - 96 * U, s = P.steam, i, j = s > .97 ? (Math.random() - .5) * 2.4 : 0; x += j;
    var gr = g.createRadialGradient(x - R * .3, y - R * .4, R * .1, x, y, R * 1.05); gr.addColorStop(0, '#2b231a'); gr.addColorStop(.82, '#15110d'); gr.addColorStop(1, '#0b0907'); g.globalAlpha = .86 * k; g.fillStyle = gr; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); var br = g.createLinearGradient(x, y - R, x, y + R); br.addColorStop(0, '#f0c06a'); br.addColorStop(.5, '#9a6a2c'); br.addColorStop(1, '#d9a24e'); g.strokeStyle = br; g.lineWidth = 5 * U; g.globalAlpha = k; g.beginPath(); g.arc(x, y, R, 0, TAU); g.stroke();
    var a0 = Math.PI * .75, a1 = Math.PI * 2.25; for (i = 0; i <= 20; i++) { var a = a0 + (a1 - a0) * i / 20, big = i % 5 === 0; col(i >= 9 ? GOLD : IV, k * (big ? 1 : .55)); line(x + Math.cos(a) * R * (big ? .70 : .77), y + Math.sin(a) * R * (big ? .70 : .77), x + Math.cos(a) * R * .85, y + Math.sin(a) * R * .85, (big ? 2.4 : 1.3) * U); } col(ORG, k * .9); arc(x, y, R * .90, a0 + (a1 - a0) * .45, a1, 3 * U);
    a = a0 + (a1 - a0) * s; g.strokeStyle = '#ff7434'; g.globalAlpha = k; g.lineCap = 'round'; line(x - Math.cos(a) * R * .16, y - Math.sin(a) * R * .16, x + Math.cos(a) * R * .74, y + Math.sin(a) * R * .74, 3.4 * U); g.lineCap = 'butt'; g.fillStyle = '#d9a24e'; g.beginPath(); g.arc(x, y, 6 * U, 0, TAU); g.fill(); col(IV, k * .85); text(SR.T('STEAM'), x, y + R * .52, 13 * U, F2, 'center', 700);
    // the hull: a ring of plates round the gauge that drop off one by one
    var n = 12, low = hpShow < .3; for (i = 0; i < n; i++) { var on = M.sat(hpShow * n - i), b = a0 + (a1 - a0) * i / n + .03, c = a0 + (a1 - a0) * (i + 1) / n - .03; col(IV, .18 * k); arc(x, y, R + 11 * U, b, c, 7 * U); if (on > 0) { col(low ? RED : IV, k * (low ? .65 + .35 * Math.sin(t * 9) : .95)); arc(x, y, R + 11 * U, b, b + (c - b) * on, 7 * U); } }
    if (!small) { col(IV, k); text(Math.round(P.hp), x + R + 30 * U, y - 6 * U, 30 * U, F1, 'left', 700); col(GOLD, k * .85); text(SR.T('HULL'), x + R + 30 * U, y + 15 * U, 13 * U, F2, 'left', 600); keys([['fire', 'Ram', 1, P.can.punch], ['aim', 'Rivets', P.S.jam > 0 ? .3 : 1 - P.heat * .99 > .02 ? 1 : 0, P.can.rivet], ['sprat', 'Hook', P.S.hookCool <= 0 ? 1 : 1 - P.S.hookCool / 1.4, P.can.hook], ['beam', 'Boil Over', s >= .45 ? 1 : s / .45, P.can.boil], ['melee', 'Slam', 1, P.can.slam], ['sprint', 'Charge', s > .08 ? 1 : .2, P.can.charge]], k); }
    var cx = W / 2, cy = HH / 2, on_ = SR.Combat.aim.foe && SR.Combat.aim.foe.alive, h = P.heat; g.shadowColor = 'rgba(0,0,0,.55)'; g.shadowBlur = 3 * S; col(on_ ? ORG : IV, .92 * k); for (i = 0; i < 4; i++) { a = i * Math.PI / 2; var q = (7 + 6 * h) * U; line(cx + Math.cos(a) * q, cy + Math.sin(a) * q, cx + Math.cos(a) * (q + 7 * U), cy + Math.sin(a) * (q + 7 * U), 2.4 * U); } g.shadowBlur = 0; if (h > .3 || P.S.jam > 0) { col(P.S.jam > 0 ? RED : ORG, k * .85); arc(cx, cy, 25 * U, Math.PI * .5 - h * 1.2, Math.PI * .5 + h * 1.2, 3 * U); } hitmark(cx, cy, 8 * U); arrows(P, k);
  }
  function arrows(P, k) { var cx = W / 2, cy = HH / 2, n = 0; for (var i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || f.ghost || f.gm && f.gm !== 'chase') continue; var d = f.c.distanceTo(P.cpos); if (d > 26) continue; proj(f.c, v2); if (v2.z > 0 && v2.x > 0 && v2.x < W) { if (f.hurtT < 1.6 && f.hpMax > 60 && f !== boss) { v.copy(f.c); v.y += (f.half || 1) + .35; proj(v, v2); var w = 46 * U; col('#0a1013', .6 * k); g.fillRect(v2.x - w / 2, v2.y, w, 4 * U); col(ORG, k); g.fillRect(v2.x - w / 2, v2.y, w * M.sat(f.hp / f.hpMax), 4 * U); } continue; } if (n++ > 4) continue; var a = Math.atan2(v2.y - cy, v2.x - cx), q = Math.min(W, HH) * .36; col(ORG, k * .75); g.save(); g.translate(cx + Math.cos(a) * q * 1.15, cy + Math.sin(a) * q); g.rotate(a); poly([8 * U, 0, -4 * U, 6 * U, -4 * U, -6 * U], true); g.restore(); } }

  // ---------------------------------------------------------------- on foot: the lamp, and the eyes
  var eyes = 0; function foot(P, real) {
    var k = H.k, x = W / 2, y = HH - (SR.In.dev === 'touch' ? W < 620 ? 192 : 26 : 46 * U), l = P.unseen ? 0 : P.lit, i, cx = W / 2, cy = HH / 2, top = 0;
    // who is getting suspicious, and which way they are
    for (i = 0; i < G.foes.length; i++) { var f = G.foes[i]; if (!f.alive || !f.gm || !(f.see > .02 || f.gm !== 'round')) continue; var d = Math.hypot(f.pos.x - P.pos.x, f.pos.z - P.pos.z); if (d > 26) continue; var a = Math.atan2(f.pos.x - P.pos.x, f.pos.z - P.pos.z) - Cam.yaw, s = f.gm === 'chase' ? 1 : f.see, q = Math.min(W, HH) * .27, c = f.gm === 'chase' ? RED : s > .5 ? ORG : IV; a = -Math.PI / 2 - a; top = Math.max(top, s); col(c, k * .25); arc(cx, cy, q, a - .17, a + .17, 6 * U); col(c, k * .95); arc(cx, cy, q, a - .17 * s, a + .17 * s, 6 * U); if (f.gm === 'hm' || f.gm === 'look') { v.copy(f.pos); v.y += 2.05; proj(v, v2); if (v2.z > 0) { col(GOLD, k); text('?', v2.x, v2.y, 26 * U, F1, 'center', 800); } } else if (f.gm === 'chase') { v.copy(f.pos); v.y += 2.05; proj(v, v2); if (v2.z > 0) { col(RED, k); text('!', v2.x, v2.y, 30 * U, F1, 'center', 800); } } }
    eyes = M.damp(eyes, SR.Guard && SR.Guard.on && !SR.Guard.calm && G.foes.length ? 1 : 0, 4, real); if (eyes > .02) { var r = 13 * U, al = k * eyes; col('#0a1013', .5 * al); g.beginPath(); g.arc(x, y, r + 7 * U, 0, TAU); g.fill(); col(l > .55 ? GOLD : IV, al * (.35 + .65 * l)); g.beginPath(); g.arc(x, y, r * (.35 + .5 * l), 0, TAU); g.fill(); col(l > .55 ? GOLD : IV, al * .9); arc(x, y, r, 0, TAU, 1.6 * U); for (i = 0; i < 8; i++) { a = i / 8 * TAU; if (l > .12 + i * .1) line(x + Math.cos(a) * (r + 3 * U), y + Math.sin(a) * (r + 3 * U), x + Math.cos(a) * (r + 7 * U), y + Math.sin(a) * (r + 7 * U), 1.8 * U); } col(IV, al * .8); text(SR.T(P.unseen ? 'Hidden' : l < .3 ? 'In the dark' : l < .6 ? 'Half lit' : 'In the light'), x + r + 14 * U, y, 15 * U, F2, 'left', 600); if (P.crouch) text(SR.T('Crouched'), x - r - 14 * U, y, 15 * U, F2, 'right', 600); }
    if (P.S.aim > .3) { g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 3; col(IV, k * P.S.aim); arc(cx, cy, 5 * U, 0, TAU, 1.6 * U); g.shadowBlur = 0; }
  }
})();
