/*
 * Say Squish!: the page. Runs the round (core.js), draws it (draw.js), reads the thumbs, shows the photos.
 */
(function () {
  'use strict';
  var SQ = window.SQ, D = window.SQDraw, W = window.SQWords, C = D.C, $ = function (id) { return document.getElementById(id); }, cv = $('view'), c = cv.getContext('2d'), clamp = SQ.clamp;
  var S = null, V = null, me = 0, view = { x: 0, U: 60, W: 1, H: 1, y: 1, dpr: 1 }, now = 0, last = 0, acc = 0, fx = [], calm = matchMedia('(prefers-reduced-motion: reduce)').matches, shake = 0;
  var BOTS = ['Mop', 'Fig', 'Gus', 'Dot', 'Tuna', 'Wanda', 'Biscuit', 'Kev'];
  function put(e, t) { if (e.__t !== t) { e.__t = t; e.textContent = t; } }

  // ------------------------------------------------------------------ thumbs and keys
  var stick = { id: null, x: 0, y: 0, mx: 0, my: 0 }, keys = {}, hopT = 0, hops = 0;
  function hopNow() { hopT = 0.16; hops++; }
  function input() { var kx = (keys.ArrowRight || keys.KeyD ? 1 : 0) - (keys.ArrowLeft || keys.KeyA ? 1 : 0), kz = (keys.ArrowUp || keys.KeyW ? 1 : 0) - (keys.ArrowDown || keys.KeyS ? 1 : 0), k = Math.hypot(kx, kz) || 1; return { mx: kx ? kx / k : stick.mx, mz: kz ? kz / k : kx ? 0 : stick.my, hop: hopT > 0 }; }
  function put0(x, y) { var e = $('stick'); e.hidden = false; e.style.left = x + 'px'; e.style.top = y + 'px'; e.firstChild.style.transform = ''; }
  cv.addEventListener('pointerdown', function (e) { if (!V) return; if (stick.id !== null) { hopNow(); return; } stick.id = e.pointerId; stick.x = e.clientX; stick.y = e.clientY; stick.mx = stick.my = 0; put0(e.clientX, e.clientY); try { cv.setPointerCapture(e.pointerId); } catch (_) {} });
  cv.addEventListener('pointermove', function (e) {
    if (e.pointerId !== stick.id) return; var dx = e.clientX - stick.x, dy = e.clientY - stick.y, d = Math.hypot(dx, dy), R = 44; if (d > R * 1.5) { stick.x += dx * (1 - R * 1.5 / d); stick.y += dy * (1 - R * 1.5 / d); dx = e.clientX - stick.x; dy = e.clientY - stick.y; d = Math.hypot(dx, dy); put0(stick.x, stick.y); }
    var k = d < 9 ? 0 : Math.min(1, d / R); stick.mx = d ? dx / d * k : 0; stick.my = d ? -dy / d * k : 0; $('stick').firstChild.style.transform = 'translate(' + (d ? dx / d * Math.min(d, R) : 0) + 'px,' + (d ? dy / d * Math.min(d, R) : 0) + 'px)';
  });
  function up(e) { if (e.pointerId !== stick.id) return; stick.id = null; stick.mx = stick.my = 0; $('stick').hidden = true; } cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
  $('hop').addEventListener('pointerdown', function (e) { e.preventDefault(); hopNow(); $('hop').classList.add('down'); }); ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { $('hop').addEventListener(n, function () { $('hop').classList.remove('down'); }); });
  addEventListener('keydown', function (e) { if (e.target.tagName === 'INPUT') return; if (!e.repeat && (e.code === 'Space' || e.code === 'Enter' && V)) { if (V) { hopNow(); e.preventDefault(); } } keys[e.code] = true; if (/^Arrow/.test(e.code) && V) e.preventDefault(); });
  addEventListener('keyup', function (e) { keys[e.code] = false; }); addEventListener('blur', function () { keys = {}; }); document.addEventListener('contextmenu', function (e) { if (V) e.preventDefault(); });

  // ------------------------------------------------------------------ size
  function size() {
    var w = innerWidth, h = innerHeight, d = Math.min(2, devicePixelRatio || 1), n = V ? V.n : 8, wide = 1.1 + 0.16 * n + 1.5; view.W = w; view.H = h; view.dpr = d; cv.width = Math.round(w * d); cv.height = Math.round(h * d);
    view.U = Math.min(w / wide, (h - 290) / 3.9); view.y = Math.round(h - Math.max(170, (h - 120 - view.U * 3.9) * 0.62 + 60)); $('me').style.top = view.y + 26 + 'px'; $('count').style.top = Math.max(118, view.y - view.U * 4.3) + 'px';
  }
  addEventListener('resize', size);

  // ------------------------------------------------------------------ a round
  function start() {
    var n = 8, looks = [0, 1, 2, 3, 4, 5, 6, 7], bots = looks.map(function (i) { return i ? 0.5 : null; }); S = SQ.newRound({ n: n, seed: (Math.random() * 4e9) >>> 0, bots: bots });
    V = { n: n, ps: S.ps, looks: looks, names: ['You'].concat(BOTS), half: S.half, star: S.star, frame: S.frame, used: {} }; S.ps.forEach(function (p) { p.step = 0; p.jig = 0; p.vj = 0; }); fx = []; me = 0; view.x = 0; size(); chips(); $('menu').hidden = $('end').hidden = true; $('hud').hidden = false; $('card').hidden = true; acc = 0; say('Photographer', 'Everybody squeeze in!');
  }
  function say(who, t) { put($('sayWho'), who); if ($('sayWhat').__t !== t) { put($('sayWhat'), t); var e = $('say'); e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } }
  function chips() {
    var box = $('chips'); box.textContent = ''; V.chips = V.looks.map(function (l, i) { var e = document.createElement('div'), k = document.createElement('canvas'), b = document.createElement('span'); e.className = 'chip' + (i === me ? ' me' : ''); k.width = 92; k.height = 74; D.portrait(k.getContext('2d'), l, 46, 104, 70, { smile: 0.7 }); b.textContent = '0'; e.append(k, b); box.append(e); return { e: e, b: b }; });
  }
  function scores() { var top = Math.max.apply(null, S.ps.map(function (p) { return p.sum; })); V.chips.forEach(function (q, i) { put(q.b, String(S.ps[i].sum)); q.e.classList.toggle('top', top > 0 && S.ps[i].sum === top); }); }
  function word(t, p, col) { if (fx.filter(function (q) { return q.k === 'w'; }).length > 1) return; fx.push({ k: 'w', t: t, x: p.x, y: p.y + 1.5, z: p.z, a: 0, life: 0.7, r: (Math.random() - 0.5) * 0.4, c: col || C.paper }); }
  function puff(p, n, col) { for (var i = 0; i < n; i++) { var a = Math.random() * 6.28; fx.push({ k: 'p', x: p.x, y: p.y + 0.06, z: p.z, vx: Math.cos(a) * 1.6, vy: 0.6 + Math.random(), vz: Math.sin(a) * 0.8, a: 0, life: 0.35 + Math.random() * 0.25, c: col || C.paper, r: 0.06 + Math.random() * 0.08 }); } }
  function event(e) {
    var p = S.ps[e.p]; if (e.k === 'hop') { p.vj -= 5; puff(p, 3); } else if (e.k === 'land') { p.vj += 9; puff(p, 5); }
    else if (e.k === 'flat') { word('SQUISH', p, C.star); puff(p, 8); if (e.p === me || e.by === me) shake = 1; } else if (e.k === 'bonk') { p.vj += 7; if (e.v > 0.85 || e.p === me || e.by === me) word('BONK', p); if (e.p === me || e.by === me) shake = Math.max(shake, 0.6); } else if (e.k === 'bump') { p.vj += 2.5; S.ps[e.by].vj += 2.5; }
    else if (e.k === 'off') word('WAAAH', { x: p.x - p.side * 0.6, y: 0.4, z: p.z }); else if (e.k === 'snap') snapped(); else if (e.k === 'go') { $('card').hidden = true; }
  }
  // ------------------------------------------------------------------ the photo
  var LINES = ['Everybody squeeze in!', 'Lovely. Now over here!', 'Hmm. Try this side.', 'Hold on, wrong lens. There!', 'Closer! Closer than that!', 'Last one. Make it count!'];
  function snapped() {
    var pic = S.pics[S.pics.length - 1], shot = D.photo(pic, V.looks, V.half, 720), box = $('pic'), cap = W.caption(pic, S.seed % 97 + S.shot, V.used); box.textContent = ''; box.append(shot); pic.canvas = shot;
    if (!calm) { $('flash').style.transition = 'none'; $('flash').style.opacity = 0.95; requestAnimationFrame(function () { requestAnimationFrame(function () { $('flash').style.transition = 'opacity .45s'; $('flash').style.opacity = 0; }); }); }
    $('cap').textContent = cap.t.replace('{a}', V.names[cap.a] || '').replace('{b}', V.names[cap.b] || ''); $('card').hidden = true; void $('card').offsetWidth; $('card').hidden = false; put($('count'), '');
    var r = pic.rows[me], e = document.createElement('div'), sm = document.createElement('small'); e.className = 'pt' + (r.star ? ' star' : !r.pts ? ' zero' : ''); e.textContent = r.pts ? '+' + r.pts : '0'; sm.textContent = W.tag(pic.at[me], r); e.append(sm); box.parentNode.querySelectorAll('.pt').forEach(function (q) { q.remove(); }); box.parentNode.append(e);
    var ord = pic.rows.map(function (r, i) { return i; }).sort(function (a, b) { return pic.rows[a].pts - pic.rows[b].pts; }); ord.forEach(function (i, n) { var b = document.createElement('i'), q = pic.rows[i]; b.textContent = q.pts ? '+' + q.pts : '0'; b.className = q.star ? 'star' : q.pts ? '' : 'zero'; b.style.animationDelay = 0.9 + n * 0.09 + 's'; V.chips[i].e.append(b); setTimeout(function () { b.remove(); }, 3300); });
    setTimeout(scores, 1700); say('', 'Got it!');
  }

  // ------------------------------------------------------------------ every frame
  var counted = 0, liveT = 0;
  function tick(dt) {
    hopT = Math.max(0, hopT - dt); acc = Math.min(0.1, acc + dt); while (acc >= SQ.DT) { acc -= SQ.DT; SQ.step(S, [input()]); if (S.ev.length) S.ev.slice().forEach(event); if (S.ph === 'over') { over(); return; } }
    V.star = S.star; var ps = S.ps; ps.forEach(function (p) { p.step += Math.hypot(p.vx, p.vz) * dt * 5.2; p.vj += (-160 * p.jig - 9 * p.vj) * dt; p.jig = clamp(p.jig + p.vj * dt, -1, 1); });
    if (S.ph === 'go') {
      var n = Math.ceil(S.t); if (n <= 3 && n !== counted) { counted = n; put($('count'), n ? String(n) : ''); var e = $('count'); e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } if (n > 3) { counted = 0; put($('count'), ''); }
      if (S.t < 1.15) say('Photographer', 'Say SQUISH!'); else if (S.t < 3) say('Photographer', 'Ready…'); else say('Photographer', LINES[Math.min(S.shot, S.shots - 1) === S.shots - 1 ? 5 : S.shot % 5]);
    } else if (S.ph === 'show') counted = 0;
    liveT -= dt; if (liveT <= 0) { liveT = 0.12; live(); }
  }
  function live() {
    var p = S.ps[me], os = S.ps.map(SQ.outline), r = SQ.look(S.ps, os, me, S.frame), t, k = 'ok', sc = r.see * (0.5 + 0.5 * p.smile); if (S.ph === 'show') { return; }
    if (p.off) { t = 'You fell off!'; k = 'gone'; } else if (r.out > 0.6) { t = p.z > 0 && Math.abs(p.x - S.frame.x) < S.frame.w / 2 ? 'Wrong row!' : 'Get in the frame!'; k = 'gone'; } else if (r.see < 0.35 && r.by >= 0) { t = 'Hidden behind ' + V.names[r.by]; k = 'bad'; } else if (p.held > SQ.F.tired) { t = 'Cheeks tired! Wiggle!'; k = 'bad'; } else if (p.smile > 0.9) t = 'Perfect. Hold it!'; else t = 'Hold still to smile'; put($('meTxt'), t); $('me').className = k; $('meBar').style.width = Math.round(sc * 100) + '%'; $('hop').classList.toggle('wait', p.cd > 0 && !p.air);
  }
  function draw(dt) {
    var U = view.U, i, f = S ? S.frame : null, want = f ? f.x : 0; view.x += (want - view.x) * Math.min(1, dt * 7); shake = Math.max(0, shake - dt * 4); var sx = calm ? 0 : Math.sin(now * 61) * shake * shake * 5;
    c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); c.fillStyle = C.wall; c.fillRect(0, 0, view.W, view.y - U * 1.4); c.fillStyle = C.floorL; c.fillRect(0, view.y - U * 1.4, view.W, view.H);
    var o = { x: view.x + sx / U, y: view.y, U: U, W: view.W, H: view.H, t: now }, m = D.scene(c, V, o);
    fx = fx.filter(function (q) { q.a += dt; if (q.a > q.life) return false; if (q.k === 'p') { q.x += q.vx * dt; q.z += q.vz * dt; q.y = Math.max(0.03, q.y + q.vy * dt); q.vy -= 5 * dt; } else q.y += dt * 1.1; var s = SQ.project(q.x, q.y, q.z), k = 1 - q.a / q.life; c.save(); c.translate(m.X(s.x), m.Y(s.y)); if (q.k === 'p') { c.globalAlpha = k * 0.8; c.fillStyle = q.c; D.ell(c, 0, 0, q.r * U * (1.4 - k * 0.4), q.r * U * (1.4 - k * 0.4)); c.fill(); } else { c.rotate(q.r); var g = Math.min(1, q.a * 9) * (0.9 + 0.1 * k); c.scale(g, g); c.globalAlpha = Math.min(1, k * 3); c.font = '400 ' + Math.round(U * 0.36) + 'px "Titan One",sans-serif'; c.textAlign = 'center'; c.lineJoin = 'round'; c.lineWidth = U * 0.12; c.strokeStyle = C.ink; c.strokeText(q.t, 0, 0); c.fillStyle = q.c; c.fillText(q.t, 0, 0); } c.restore(); return true; });
    // the star's place, hanging over the crowd, and you
    if (S && S.ph !== 'show') {
      var q = SQ.project(S.star.x, 0, S.star.z), x = m.X(q.x), y = m.Y(q.y + 2.05 * q.s) + Math.sin(now * 3) * U * 0.05, on = SQ.onStar(S); c.strokeStyle = C.star; c.lineWidth = 3; c.setLineDash([3, 7]); c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y + U * 0.2); c.lineTo(x, m.Y(q.y)); c.globalAlpha = 0.75; c.stroke(); c.setLineDash([]); c.globalAlpha = 1; D.star(c, x, y, U * (0.3 + 0.03 * Math.sin(now * 6)), Math.sin(now * 2) * 0.2); c.fillStyle = C.star; c.lineJoin = 'round'; c.lineWidth = 3; c.strokeStyle = C.ink; c.fill(); c.stroke(); c.fillStyle = C.ink; c.font = '400 ' + Math.round(U * 0.2) + 'px "Titan One",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('x2', x, y + 1); c.textBaseline = 'alphabetic';
      var p = S.ps[me], a = SQ.project(p.x, p.y + (p.flat > 0 ? 0.8 : 1.62), p.z), ax = m.X(a.x), ay = m.Y(a.y) + Math.sin(now * 7) * 3, L = 26, off = ax < L || ax > view.W - L; if (!p.off) { ax = clamp(ax, L, view.W - L); c.save(); c.translate(ax, ay); if (off) c.rotate(ax < view.W / 2 ? Math.PI / 2 : -Math.PI / 2); c.beginPath(); c.moveTo(-11, -13); c.lineTo(11, -13); c.lineTo(0, 5); c.closePath(); c.fillStyle = '#fff'; c.strokeStyle = C.ink; c.lineWidth = 3; c.lineJoin = 'round'; c.stroke(); c.fill(); c.restore(); }
    }
    // the viewfinder
    if (f) {
      var x0 = m.X(f.x - f.w / 2), x1 = m.X(f.x + f.w / 2), y0 = m.Y(f.y + f.h / 2), y1 = m.Y(f.y - f.h / 2), late = S.ph === 'go' ? clamp((3.2 - S.t) / 2, 0, 1) : 0, b = 26; c.fillStyle = 'rgba(43,33,64,' + (0.26 + 0.3 * late) + ')'; c.beginPath(); c.rect(0, 0, view.W, view.H); c.rect(x0, y1, x1 - x0, y0 - y1); c.fill('evenodd');
      c.lineCap = c.lineJoin = 'round'; for (i = 0; i < 2; i++) { c.lineWidth = i ? 5 : 10; c.strokeStyle = i ? '#fff' : C.ink; c.beginPath(); [[x0, y0, 1, 1], [x1, y0, -1, 1], [x1, y1, -1, -1], [x0, y1, 1, -1]].forEach(function (k) { c.moveTo(k[0] + k[2] * b, k[1]); c.lineTo(k[0], k[1]); c.lineTo(k[0], k[1] + k[3] * b); }); c.stroke(); }
    }
  }
  function over() { var l = S.ps.slice().sort(function (a, b) { return b.sum - a.sum; }); $('hud').hidden = $('card').hidden = true; $('end').hidden = false; $('endT').textContent = l[0].i === me ? 'You win!' : V.names[l[0].i] + ' wins!'; $('endL').textContent = l.map(function (p, i) { return (i + 1) + '. ' + V.names[p.i] + ' ' + p.sum; }).join('   '); V = null; S = null; }
  function frame(t) { requestAnimationFrame(frame); var dt = Math.min(0.05, (t - last) / 1000 || 0); last = t; now += dt; if (S) tick(dt); if (V) draw(dt); else if (!V) idle(); }
  function idle() { c.setTransform(view.dpr, 0, 0, view.dpr, 0, 0); c.fillStyle = C.slate; c.fillRect(0, 0, view.W, view.H); }
  $('solo').onclick = start; $('again').onclick = start; size(); requestAnimationFrame(frame);
  window.__sq = { get S() { return S; }, get V() { return V; }, view: view, start: start };
})();
