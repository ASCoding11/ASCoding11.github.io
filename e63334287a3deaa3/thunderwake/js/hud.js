/*
 * What is on the glass (TW.Hud): bone, wool and one cold light. Words are in the page, the rest is drawn on one canvas.
 *   health   a calendar stave cut in bone, its notches going dark          lightning  three little hammer pendants that light
 *   belt     a plaited band that fills with weld yellow                    reticle    a ring that tightens as the arm goes back
 *
 *   Hud.goal(text, {n, of} | null) · Hud.mark(id, pos | fn, {label, kind, r}) · Hud.unmark(id) · Hud.tip(text, seconds) (keys as {jump})
 *   Hud.toast(text, small) · Hud.card(small, big, seconds) · Hud.boss(foe | null, name) · Hud.bars(on) · Hud.on
 *   Hud.gauge({ label, k, warn } | null)   a bar of the chapter's own: manners, the rope, the wind
 *   Hud.press(action | null, text, k)      one big key in the middle: hold on, let go, one more step
 */
(function () {
  'use strict';
  var T3 = THREE, M = TW.M, G = TW.G, Cam = TW.Cam, V3 = T3.Vector3, H = TW.Hud = { on: false, k: 1, marks: {}, foes: true };
  var IV = '#efe4cf', ICE = '#bcd9ff', GOLD = '#e0a83a', ORG = '#e0a83a', RED = '#d8502f', INK = '#0d0f12', TAU = Math.PI * 2, F1 = 'Grenze,Georgia,serif', F2 = '"Alegreya Sans","Gill Sans",sans-serif';
  var cv, g, W = 0, HH = 0, S = 1, U = 1, root, el = {}, t = 0, v = new V3(), v2 = new V3(), hitT = 9, hitK = 0, killT = 9, dmg = [], hpShow = 1, beltShow = 0, boss = null, bossHp = 1, chT = 9, noT = 9, fullT = 9, gau = null, prs = null;
  TW.T = TW.t;
  var KEYS = { kbm: { move: 'W A S D', sprint: 'Shift', jump: 'Space', dodge: 'C', fire: 'Left click', aim: 'Right click', bolt: 'F', whirl: 'Q', slam: 'V', belt: 'R', hold: 'Hold left click', use: 'E', objective: 'Tab', look: 'Mouse' }, pad: { move: 'Left stick', sprint: 'L3', jump: 'A', dodge: 'B', fire: 'X', aim: 'RT', bolt: 'Y', whirl: 'LT', slam: 'RB', belt: 'LB', hold: 'Hold X', use: 'Y', objective: 'D-pad down', look: 'Right stick' }, touch: { move: 'Stick', sprint: 'Push the stick far', jump: 'Jump', dodge: 'Dodge', fire: 'Strike', aim: 'Throw', bolt: 'Bolt', whirl: 'Whirl', slam: 'Slam', belt: 'Belt', hold: 'Hold Strike', use: 'Use', objective: 'Goal', look: 'Drag' } };
  H.key = function (a) { return TW.T((KEYS[TW.In.dev === 'kbm' && TW.touch ? 'touch' : TW.In.dev] || KEYS.kbm)[a] || a); };
  function keyed(s) { return TW.T(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\{(\w+)\}/g, function (m, a) { return '<kbd>' + H.key(a) + '</kbd>'; }); }

  H.init = function (host) {
    root = host; host.innerHTML = '<canvas id="hcv" aria-hidden="true"></canvas><div id="hbarT" class="hbar"></div><div id="hbarB" class="hbar"></div><div id="goal"><i></i><b></b><span></span></div><div id="prompt" hidden><svg viewBox="0 0 44 44"><circle cx="22" cy="22" r="19"></circle><circle class="a" cx="22" cy="22" r="19"></circle></svg><kbd></kbd><span></span></div><div id="tip"></div><div id="toasts"></div><div id="card"><small></small><b></b><i></i></div><div id="subs" aria-live="polite"><b></b><span></span></div><div id="bossn"></div><div id="purse"><i></i><b></b></div><div id="verse"></div><div id="skip"></div><div id="slide" aria-live="polite"><b></b><p></p><p></p><span></span><i></i></div><div id="run"><b></b><span></span></div>';
    cv = host.querySelector('#hcv'); g = cv.getContext('2d'); ['goal', 'prompt', 'tip', 'toasts', 'card', 'subs', 'bossn', 'purse', 'verse', 'run', 'skip', 'slide'].forEach(function (k) { el[k] = host.querySelector('#' + k); });
    TW.on('hit', function (f, d) { hitT = 0; hitK = Math.min(1.5, .7 + d / 90); }); TW.on('ko', function () { killT = 0; }); TW.on('hurt', function (d, h) { if (h && h.dir) dmg.push({ x: h.dir.x, z: h.dir.z, t: 0, k: Math.min(1, .35 + d / 40) }); }); TW.on('charge', function () { chT = 0; }); TW.on('noCharge', function () { noT = 0; }); TW.on('beltFull', function () { fullT = 0; }); TW.on('begin', function () { dmg.length = 0; hpShow = 1; cN = 0; purse = TW.save.silver; });
    // blows landed one after another without taking one: ten or more are worth a little silver
    TW.on('hit', function (f, d, h) { if (f.friend || !(f.kind in TW.Foes.KINDS) || h.kind === 'fall') return; if (G.time - cL < .03) { cL = G.time; return; } cN++; cL = G.time; cT = 3.2; cP = 1; }); TW.on('hurt', function () { cEnd(0); });
    TW.on('slip', function () { H.word('Slipped'); }); TW.on('finish', function () { H.word('Finished'); }); TW.on('crashed', function () { H.word('Head first'); }); TW.on('hotStrike', function () { H.word('Caught it hot'); });
  };
  var pale = null;   // the look the words were last fitted to: over snow and a white sky they stand on dark plates (#hud.pale in game.css)
  H.show = function (on) { H.on = on; if (root) root.classList.toggle('on', on); };
  H.clear = function () { H.marks = {}; boss = null; root && root.classList.remove('boss'); el.bossn.textContent = ''; H.goal(null); H.tip(null); el.toasts.innerHTML = ''; el.card.classList.remove('on'); H.bars(false); H.sub(null); gau = prs = null; H.count = null; H.over = null; H.foes = true; vT = 0; el.verse.classList.remove('on'); cN = 0; cT = 0; cW = 0; el.run.classList.remove('on'); };
  var cN = 0, cL = -9, cT = 0, cP = 0, cW = 0, purse = 0; function cEnd(pay) { if (pay && cN >= 10 && TW.Runes) { var n = Math.floor(cN / 5) * 2; TW.Runes.give(n); el.run.children[1].textContent = TW.T('+{n} silver', { n: n }); cW = 1.6; } cN = 0; cT = 0; }
  H.word = function (s) { if (!el.run) return; el.run.children[1].textContent = TW.T(s); cW = 1.3; el.run.children[1].classList.remove('pop'); void el.run.offsetWidth; el.run.children[1].classList.add('pop'); };
  function streaks(real) { if (cT > 0 && !G.paused) { cT -= real * G.scale; if (cT <= 0) cEnd(1); } cP = Math.max(0, cP - real * 5); cW -= real; var b = el.run.children[0], s = cN > 2 ? 'x' + cN : ''; if (b._s !== s) { b._s = s; b.textContent = s; } b.style.transform = 'scale(' + (1 + cP * .22).toFixed(3) + ')'; el.run.classList.toggle('w', cW > 0); el.run.classList.toggle('on', (cN > 2 || cW > 0) && !G.cine); var n = TW.save.silver; if (Math.abs(purse - n) > .5) purse = M.damp(purse, n, 5, real); else purse = n; var t_ = String(Math.round(purse)); if (el.purse._s !== t_) { el.purse._s = t_; el.purse.children[1].textContent = t_; } el.purse.classList.toggle('on', TW.Runes && (TW.Runes.show > 0 || G.paused)); }
  var vT = 0; H.verse = function (s) { el.verse.innerHTML = TW.T(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>'); el.verse.classList.add('on'); vT = 7 + s.length * .02; };
  H.gauge = function (o) { gau = o; }; H.press = function (a, s, k) { H.pressing = a; H.pressText = s; H.pressK = k; prs = a ? { a: a, s: s, k: k == null ? 0 : k, t: prs && prs.a === a ? prs.t : 0 } : null; };
  H.goal = function (s, n) { var G_ = el.goal; if (!G_) return; if (!s) { G_.classList.remove('on'); H.goalText = null; return; } if (s !== H.goalText) { G_.classList.remove('new'); void G_.offsetWidth; G_.classList.add('new'); if (TW.Audio) TW.Audio.play('goal', { vol: .5 }); } H.goalText = s; G_.classList.add('on'); G_.querySelector('b').textContent = TW.T(s); G_.querySelector('span').textContent = n ? n.n + ' / ' + n.of : ''; };
  H.mark = function (id, pos, o) { H.marks[id] = Object.assign({ pos: pos, t: 0, k: 0 }, o); }; H.unmark = function (id) { delete H.marks[id]; };
  var tipT = 0; H.tip = function (s, sec, until) { var e = el.tip; if (!e) return; if (!s) { e.classList.remove('on'); tipT = 0; H.tipNow = null; return; } e.innerHTML = keyed(s); e.classList.add('on'); tipT = sec || 6; H.tipNow = s; H.tipDone = until || null; if (TW.Audio) TW.Audio.play('uiTick', { vol: .4 }); };
  H.toast = function (s, small) { var last = el.toasts.lastChild, tx = TW.T(s); if (last && last.textContent === tx && !last.classList.contains('out')) return; var d = document.createElement('div'); d.textContent = TW.T(s); if (small) d.className = 'sm'; el.toasts.appendChild(d); while (el.toasts.children.length > 3) el.toasts.firstChild.remove(); setTimeout(function () { d.classList.add('out'); }, 2100); setTimeout(function () { d.remove(); }, 2700); };
  var cardT = 0; H.card = function (a, b, sec, c) { var e = el.card; e.children[0].textContent = TW.T(a || ''); e.children[1].textContent = TW.T(b || ''); e.children[2].textContent = TW.T(c || ''); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); cardT = sec || 4; };
  H.sub = function (who, text, col) { var e = el.subs; if (!e) return; if (!who && !text) { e.classList.remove('on'); return; } if (!TW.settings.subtitles) return; e.children[0].textContent = who || ''; e.children[0].style.color = col || GOLD; e.children[1].textContent = text; e.classList.add('on'); };
  H.boss = function (f, name) { boss = f; root.classList.toggle('boss', !!f); bossHp = 1; el.bossn.textContent = f ? TW.T(name || '') : ''; };
  H.job = function (on) { if (root) root.classList.toggle('job', !!on); };
  H.bars = function (on) { if (root) root.classList.toggle('cine', !!on); if (!on && el.skip) H.skipHint(false); };
  // a scene can be skipped: the word for it in the lower bar. And the slide a skipped scene leaves: a title and what matters, over the picture as it stood
  var hint = null; H.skipHint = function (on) { var k = on ? TW.In.dev + TW.T('Skip') : ''; if (k === hint) return; hint = k; el.skip.classList.toggle('on', !!on); if (on) el.skip.innerHTML = '<kbd>' + H.key('jump') + '</kbd> ' + TW.T('Skip'); };
  H.slide = function (r, len) { var e = el.slide, c = e.children; e.classList.remove('off'); e.classList.toggle('on', !!r); if (!r) return; el.card.classList.remove('on'); cardT = 0; for (var i = 0; i < 3; i++) c[i].textContent = TW.T(r[i] || ''); c[3].innerHTML = '<kbd>' + H.key('jump') + '</kbd> ' + TW.T('Go on'); c[4].style.animation = 'none'; void e.offsetWidth; c[4].style.animation = 'slideT ' + len.toFixed(1) + 's linear forwards'; };
  H.slideOff = function () { el.slide.classList.add('off'); };

  // ---------------------------------------------------------------- drawing
  function size() { var w = window.innerWidth, h = window.innerHeight, s = Math.min(window.devicePixelRatio || 1, TW.R.q && TW.R.q.small ? 1.5 : 2); if (w === W && h === HH && s === S) return; W = w; HH = h; S = s; cv.width = Math.round(w * s); cv.height = Math.round(h * s); cv.style.width = w + 'px'; cv.style.height = h + 'px'; U = M.clamp(Math.min(w / 1280, h / 720), .62, 1.5); }
  function col(c, a) { g.globalAlpha = Math.max(0, Math.min(1, a)); g.strokeStyle = g.fillStyle = c; }
  function line(x0, y0, x1, y1, w) { g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); }
  function arc(x, y, r, a, b, w) { if (b <= a) return; g.lineWidth = w; g.beginPath(); g.arc(x, y, r, a, b); g.stroke(); }
  function text(s, x, y, px, font, al, wt) { g.font = (wt || 600) + ' ' + px.toFixed(1) + 'px ' + (font || F2); g.textAlign = al || 'left'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
  function poly(p, fill, w) { g.beginPath(); for (var i = 0; i < p.length; i += 2) i ? g.lineTo(p[i], p[i + 1]) : g.moveTo(p[i], p[i + 1]); g.closePath(); if (fill) g.fill(); else { g.lineWidth = w || 1.5; g.stroke(); } }
  // where a point in the world is on the glass: v.x, v.y in page pixels, v.z < 0 behind the eye
  function proj(p, out) { out.copy(p).applyMatrix4(TW.R.camera.matrixWorldInverse); var behind = out.z > -.05, z = Math.max(.05, Math.abs(out.z)), e = TW.R.camera.projectionMatrix.elements, x = out.x * e[0] / z, y = out.y * e[5] / z; if (behind) { x = -x; y = -y; if (Math.abs(x) + Math.abs(y) < 1.6) y = -1.6; } out.x = (x * .5 + .5) * W; out.y = (.5 - y * .5) * HH; out.z = behind ? -1 : z; return out; }
  H.proj = proj;

  H.frame = function (real) {
    if (!g) return; if (pale !== TW.R.atmosName) { pale = TW.R.atmosName; root.classList.toggle('pale', pale === 'whiteout' || pale === 'pewter'); } size(); t += real; hitT += real; killT += real; chT += real; noT += real; fullT += real; if (tipT > 0) { tipT -= real; if (tipT <= 0 || H.tipDone && H.tipDone()) H.tip(null); } if (cardT > 0) { cardT -= real; if (cardT <= 0) el.card.classList.remove('on'); }
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); if (H.count != null || el._c) { el._c = H.count != null; el.goal.querySelector('span').textContent = H.count == null ? '' : String(Math.max(0, Math.ceil(H.count))); el.goal.classList.toggle('hurry', H.count != null && H.count < 11); }
    if (vT > 0) { vT -= real; if (vT <= 0) el.verse.classList.remove('on'); } streaks(real); var P = G.player; prompt(); g.setTransform(S, 0, 0, S, 0, 0); g.lineCap = 'round'; g.lineJoin = 'round'; if (prs && !G.paused) press(real); if (!H.on || !P || G.cine) { H.k = 0; g.globalAlpha = 1; return; } H.k = M.approach(H.k, 1, 3, real);
    hpShow = M.damp(hpShow, P.hp / P.hpMax, 6, real); beltShow = M.damp(beltShow, P.belt || 0, 8, real); marks(P); if (H.foes) foes(P, H.k); self(P, H.k); if (!P.noReticle) reticle(P, H.k); hurts(P, real); if (boss) bossbar(real); if (gau) gauge(H.k); g.globalAlpha = 1;
  };

  var FIN = { pos: new V3(), label: 'Finish it' };
  function prompt() {
    var u = TW.Use && TW.Use.near, e = el.prompt, fk = !u && G.player && G.player.finF; if (fk) { FIN.pos.copy(fk.aim); u = FIN; } if (!u || !H.on || G.cine || G.paused || G.player && G.player.frozen) { if (!e.hidden) e.hidden = true; return; } if (e.hidden) e.hidden = false; var lab = TW.T(typeof u.label === 'function' ? u.label() : u.label), k = H.key('use'); if (e._l !== lab + k) { e._l = lab + k; e.children[1].textContent = k; e.children[2].textContent = lab; e.classList.toggle('hold', !!u.hold); }
    e.querySelector('.a').style.strokeDashoffset = 119.4 * (1 - TW.Use.k); proj(u.pos, v); var x = M.clamp(v.x, W * .2, W * .8), y = M.clamp(v.y, HH * .22, HH * .74); if (v.z < 0) { x = W / 2; y = HH * .66; } e.style.transform = 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)';
  }

  // places to go: a small lozenge, as carvers fill a gap with, and the distance under it
  function marks(P) {
    for (var id in H.marks) {
      var m = H.marks[id], p = typeof m.pos === 'function' ? m.pos() : m.pos; if (!p) continue; m.k = M.approach(m.k, 1, 3, 1 / 60); proj(p, v); var mx = 58 * U, my = 74 * U, x = v.x, y = v.y - (m.up == null ? 0 : m.up), off = v.z < 0 || x < mx || x > W - mx || y < my || y > HH - my, a = .95 * m.k, c = m.col || (m.kind === 'foe' ? RED : GOLD), s = 8 * U;
      if (off) { var dx = x - W / 2, dy = y - HH / 2, k = Math.min((W / 2 - mx) / Math.max(1, Math.abs(dx)), (HH / 2 - my) / Math.max(1, Math.abs(dy))); x = W / 2 + dx * k; y = HH / 2 + dy * k; col(c, a); g.save(); g.translate(x, y); g.rotate(Math.atan2(dy, dx) + Math.PI / 2); poly([0, -s * 1.7, s, s * .6, 0, s * .1, -s, s * .6], true); g.restore(); }
      else { var bob = Math.sin(t * 3) * 1.5 * U; var yy = y - s * .7 + bob; col(INK, a * .6); poly([x, yy - s * 1.35, x + s * 1.15, yy, x, yy + s * 1.35, x - s * 1.15, yy], true); col(c, a); poly([x, yy - s, x + s * .8, yy, x, yy + s, x - s * .8, yy], false, 2 * U); poly([x, yy - s * .4, x + s * .32, yy, x, yy + s * .4, x - s * .32, yy], true); }
      var d = p.distanceTo(P.cpos); if (d > (m.near || 6) && !m.plain) { col(IV, a * .9); text(Math.round(d) + ' m', x, y + 15 * U, 14 * U, F2, 'center', 600); } if (m.label && !off) { col(c, a); text(TW.T(m.label), x, y - s * 1.5 - 11 * U, 14 * U, F2, 'center', 700); }
    }
  }
  function hurts(P, real) { var cx = W / 2, cy = HH / 2, R0 = Math.min(W, HH) * .33; for (var i = dmg.length - 1; i >= 0; i--) { var d = dmg[i]; d.t += real; if (d.t > 1.1) { dmg.splice(i, 1); continue; } var a = Math.atan2(-(d.x * Cam.right.x + d.z * Cam.right.z), -(d.x * Math.sin(Cam.yaw) + d.z * Math.cos(Cam.yaw))) - Math.PI / 2; col(RED, d.k * (1 - d.t / 1.1)); for (var j = 0; j < 3; j++) arc(cx, cy, R0 + j * 6 * U, a - .26 + j * .06, a + .26 - j * .06, (3.4 - j) * U); } }
  function hitmark(x, y, r) { if (hitT < .16) { var k = 1 - hitT / .16, q = r + 5 * U + (1 - k) * 4 * U, e = q + 7 * U * hitK; col(killT < .3 ? RED : IV, k); for (var i = 0; i < 4; i++) { var a = Math.PI / 4 + i * Math.PI / 2; line(x + Math.cos(a) * q, y + Math.sin(a) * q, x + Math.cos(a) * e, y + Math.sin(a) * e, 2.2 * U); } } }
  // a stave of bone from x to x + w, cut into n notches; k of it still pale, k2 a moment ago
  function stave(x, y, w, h, n, k, k2, c, a) {
    var p = [x - 7 * U, y, x, y - h / 2 - 2 * U, x + w, y - h / 2 - 2 * U, x + w + 7 * U, y, x + w, y + h / 2 + 2 * U, x, y + h / 2 + 2 * U]; col(INK, .62 * a); poly(p, true); col(IV, .20 * a); poly(p, false, 1.2 * U);
    if (k2 > k) { col(RED, .8 * a); g.fillRect(x, y - h / 2, w * k2, h); } col(c, .95 * a); g.fillRect(x, y - h / 2, w * k, h); col(INK, .75 * a); for (var i = 1; i < n; i++) { var q = x + w * i / n; line(q, y - h / 2, q - (i % 2 ? h * .5 : -h * .5), y + h / 2, 1.5 * U); }
  }
  function bossbar(real) { var w = Math.min(W * .44, 560), x = W / 2 - w / 2, y = Math.max(46 * U, 41), k = M.sat(boss.hpK != null ? (typeof boss.hpK === 'function' ? boss.hpK() : boss.hpK) : boss.hp / (boss.hpMax || boss.max)); bossHp = M.damp(bossHp, k, 3, real); stave(x, y, w, 8 * U, 16, k, bossHp, IV, H.k); }

  // ---------------------------------------------------------------- his own: bottom left
  function pend(x, y, s, f, hot, a) { // one hammer pendant, hung from its ring
    g.beginPath(); g.moveTo(x - s * .16, y - s * .62); g.lineTo(x - s * .16, y - s * .02); g.quadraticCurveTo(x - s * .5, y, x - s * .72, y + s * .16); g.lineTo(x - s * .62, y + s * .46); g.quadraticCurveTo(x - s * .3, y + s * .42, x, y + s * .66); g.quadraticCurveTo(x + s * .3, y + s * .42, x + s * .62, y + s * .46); g.lineTo(x + s * .72, y + s * .16); g.quadraticCurveTo(x + s * .5, y, x + s * .16, y - s * .02); g.lineTo(x + s * .16, y - s * .62); g.closePath();
    col(INK, .62 * a); g.fill(); if (f > 0) { g.save(); g.clip(); col(f >= 1 ? ICE : '#6f93c4', (f >= 1 ? 1 : .55) * a); g.fillRect(x - s, y + s * .66 - s * 1.28 * f, s * 2, s * 1.28 * f); g.restore(); } col(hot ? '#ffffff' : f >= 1 ? ICE : IV, (f >= 1 ? 1 : .5) * a); g.lineWidth = 1.5 * U; if (f >= 1) { g.shadowColor = '#7fb4ff'; g.shadowBlur = 9 * S; } g.stroke(); g.shadowBlur = 0; arc(x, y - s * .80, s * .17, 0, TAU, 1.5 * U);
  }
  function self(P, k) {
    var touch = TW.In.dev === 'touch' || TW.touch, por = W < HH, x = touch ? 26 * U + 10 : 46 * U, y = touch ? (por ? 118 * U + 30 : 92 * U + 14) : HH - 48 * U, w = (touch ? 160 : 216) * U, low = hpShow < .3; if (touch && el.goal && H.goalText) y = Math.max(y, el.goal.offsetTop + el.goal.offsetHeight + 34 * U);
    stave(x, y, w, 11 * U, 13, P.hp / P.hpMax, hpShow, low && Math.sin(t * 9) > 0 ? RED : IV, k * (P.hp < P.hpMax || G.time - (P._showT || 0) < 6 ? 1 : .72)); var h = P.hammer, sy = touch ? 30 * U : -34 * U;
    if (h && P.armName === 'hammer' && (P.can.bolt || P.can.whirl)) for (var i = 0; i < TW.TUNING.hammer.charges; i++) pend(x + 9 * U + i * 29 * U + (noT < .3 ? Math.sin(noT * 60) * 3 : 0), y + sy, 13 * U, M.sat(h.n - i), chT < .35 && Math.floor(h.n) === i + 1, k);
    if (P.can.belt) { var bx = x + (touch ? 0 : (17 + 29 * TW.TUNING.hammer.charges) * U), by = y + sy + (touch ? 28 * U : 4 * U), bw = 104 * U, on = P.beltT > 0, full = P.belt >= 1 && !on; col(INK, .55 * k); g.lineWidth = 11 * U; line(bx + 4 * U, by, bx + bw, by, 12 * U); for (var j = 0; j < 9; j++) { var q = (j + .5) / 9, lit = beltShow > j / 9 + .02, xx = bx + 4 * U + q * (bw - 6 * U); col(lit ? on ? '#ffd27a' : GOLD : IV, (lit ? full ? .75 + .25 * Math.sin(t * 7 - j * .6) : .95 : .22) * k); line(xx - 5 * U, by + 4 * U, xx + 5 * U, by - 4 * U, 3 * U); if (lit) line(xx - 5 * U, by - 4 * U, xx - 1.5 * U, by - 1.2 * U, 3 * U); } if (full && !touch) { col(GOLD, k * (fullT < .4 ? 1 : .9)); text(H.key('belt'), bx + bw + 14 * U, by + 1, 18 * U, F2, 'left', 800); } }
  }
  function gauge(k) { var w = Math.min(W * .4, 380 * U), x = W / 2 - w / 2, y = HH - (TW.touch ? 26 : 40) * U, c = gau.k < (gau.warn == null ? .3 : gau.warn) && Math.sin(t * 9) > 0 ? RED : gau.col || GOLD; stave(x, y, w, 9 * U, 11, M.sat(gau.k), 0, c, k); if (gau.label) { col(IV, .9 * k); text(TW.T(gau.label), W / 2, y - 18 * U, 17 * U, F2, 'center', 700); } }
  // one key, big, in the middle of the picture
  function press(real) {
    prs.t += real; var a = M.sat(prs.t * 3), x = W * .64, y = HH * .60, r = 34 * U, key = H.key(prs.a), kk = typeof prs.k === 'function' ? prs.k() : prs.k; col(INK, .6 * a); g.beginPath(); g.arc(x, y, r + 5 * U, 0, TAU); g.fill(); col(IV, .35 * a); arc(x, y, r, 0, TAU, 3 * U); if (kk > 0) { col(GOLD, a); arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + TAU * M.sat(kk), 5 * U); } col(IV, a); var px = key.length > 2 ? 15 * U : 30 * U, ws = key.split(' '); g.font = '800 ' + px + 'px ' + F2; if (ws.length > 1 && key.length > 7) { text(ws[0], x, y - px * .5, px, F2, 'center', 800); text(ws.slice(1).join(' '), x, y + px * .6, px, F2, 'center', 800); } else text(key, x, y + 1, px, F2, 'center', 800); if (prs.s) { g.shadowColor = '#000'; g.shadowBlur = 8 * S; text(TW.T(prs.s), x, y + r + 24 * U, 21 * U, F2, 'center', 700); g.shadowBlur = 0; }
  }

  // ---------------------------------------------------------------- where it will go, and where it is
  function reticle(P, k) {
    var C = TW.Combat, s = P.S, x = W / 2, y = HH / 2, fl = P.flyer && P.flyer(), on = C.aim.foe && C.aim.foe.alive, aim = s.wind > .13, a = aim ? 1 : s.fightT > 0 || on ? .8 : .42; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 4 * S; col(on ? RED : IV, a * k); g.beginPath(); g.arc(x, y, 1.9 * U, 0, TAU); g.fill();
    if (aim) { var r = M.lerp(30, 11, M.smooth(s.draw)) * U; col(s.draw >= 1 ? ICE : IV, k); for (var i = 0; i < 4; i++) { var b = Math.PI / 4 + i * Math.PI / 2; arc(x, y, r, b - .55, b + .55, (s.draw >= 1 ? 3 : 2) * U); } } g.shadowBlur = 0; hitmark(x, y, 9 * U);
    if (fl && fl.o.keep && !P.home() && fl.st !== 'away') { proj(fl.p, v2); var out = v2.z < 0 || v2.x < 30 || v2.x > W - 30 || v2.y < 30 || v2.y > HH - 30, d = fl.p.distanceTo(P.cpos); if (out) { var ang = Math.atan2(v2.y - y, v2.x - x), q = Math.min(W, HH) * .34; col(ICE, .85 * k); g.save(); g.translate(x + Math.cos(ang) * q, y + Math.sin(ang) * q); g.rotate(ang); poly([9 * U, 0, -4 * U, 7 * U, -1 * U, 0, -4 * U, -7 * U], true); g.restore(); } else if (fl.st === 'stuck' || fl.st === 'pin') { var rr = (13 + 3 * Math.sin(t * 6)) * U; col(ICE, .7 * k); arc(v2.x, v2.y, rr, -.9, .9, 2 * U); arc(v2.x, v2.y, rr, Math.PI - .9, Math.PI + .9, 2 * U); }
      if ((fl.st === 'stuck' || fl.st === 'pin') && fl.t > 1.2 && d > 3 && !TW.touch) { col(IV, .75 * k); text(H.key('aim'), x, y + 34 * U, 15 * U, F2, 'center', 700); } }
    if (P.axe && P.armName === 'axe' && (P.axe.st === 'stuck' || P.axe.st === 'fall')) { proj(P.axe.p, v2); if (v2.z > 0) { col(IV, .9 * k); poly([v2.x - 6 * U, v2.y - 26 * U, v2.x + 6 * U, v2.y - 26 * U, v2.x, v2.y - 16 * U], true); } }
  }
  // who has just been hit, and who is behind you with something raised
  function foes(P, k) {
    var cx = W / 2, cy = HH / 2, n = 0; for (var i = 0; i < G.foes.length; i++) {
      var f = G.foes[i]; if (!f.alive || f.ghost || f === boss) continue; var b = f.big || 1; v.copy(f.c); v.y += (f.half || .5) * 1.0 + .62 * b; proj(v, v2); var on = v2.z > 0 && v2.x > 0 && v2.x < W && v2.y > 0 && v2.y < HH;
      if (on) { if ((f.hitAgo == null ? 9 : f.hitAgo) < 2.5 && f.hpMax) { var w = (38 + 22 * b) * U, al = k * Math.min(1, (2.5 - f.hitAgo) * 3), h = 4 * U; col(INK, .65 * al); g.fillRect(v2.x - w / 2 - 2, v2.y - 2, w + 4, h + 4); col(f.pinT > 0 || f.ward ? ICE : f.kneel > 0 ? GOLD : IV, al); g.fillRect(v2.x - w / 2, v2.y, w * M.sat(f.hp / f.hpMax), h); } continue; }
      if (!f.att && !f.rush && !(f.fuse > 0) || n++ > 3 || f.c.distanceTo(P.cpos) > 26) continue; var a = Math.atan2(v2.y - cy, v2.x - cx), q = Math.min(W, HH) * .37; col(RED, k * .9); g.save(); g.translate(cx + Math.cos(a) * q, cy + Math.sin(a) * q); g.rotate(a); poly([10 * U, 0, -5 * U, 8 * U, -5 * U, -8 * U], true); g.restore();
    }
  }
})();
