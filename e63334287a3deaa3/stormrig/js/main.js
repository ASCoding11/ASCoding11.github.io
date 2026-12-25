/*
 * The running game (SR.Main): the frame loop, starting and stopping levels, pause, and small scripts for chapters.
 *
 * A level is { people: [names], rigs: [names], atmos, water: {...} | null, storm: bool, build(L) (may return a promise), begin(L), step(dt),
 * draw(dt), end() }. Levels are built and torn down inside the page, so sound and the locked mouse survive from one chapter to the next.
 *
 * SR.run(function* () { yield 1.5; yield function () { return done; }; yield SR.say('tern', '...'); }) runs a chapter's
 * story as a script: a number waits that many seconds, a function waits until it says so, a thing with .done waits for it.
 */
(function () {
  'use strict';
  var T = THREE, M = SR.M, R = SR.R, G = SR.G, H = SR.Main = { fps: 60, ms: 0 }, scripts = [], STEP = SR.STEP;

  // ------------------------------------------------------------------ scripts
  SR.run = function (fn, tag) { var s = { g: fn(), w: 0, tag: tag || '', done: false, stop: function () { this.done = true; } }; scripts.push(s); return s; };
  SR.stopScripts = function (tag) { scripts.forEach(function (s) { if (!tag || s.tag === tag) s.done = true; }); };
  SR.after = function (t, f) { return SR.run(function* () { yield t; f(); }, 'after'); };
  function stepScripts(dt) {
    for (var i = 0; i < scripts.length; i++) {
      var s = scripts[i], n = 0; if (s.done) continue;
      while (n++ < 20) { var w = s.w; if (typeof w === 'number') { w -= dt; s.w = w; if (w > 0) break; dt = dt; } else if (typeof w === 'function') { if (!w(dt)) break; } else if (w && w.done === false) break; var r; try { r = s.g.next(w); } catch (e) { s.done = true; if (s.tag && s.tag !== 'after') H.lost = true; throw e; } if (r.done) { s.done = true; break; } s.w = r.value == null ? 0 : r.value; if (typeof s.w === 'number' && s.w <= 0) s.w = 1e-6; }
    }
    scripts = scripts.filter(function (s) { return !s.done; });
  }

  // ------------------------------------------------------------------ the loop
  // A fault in the code, in the middle of play: mostly the next picture goes well again and nobody notices. If none of them does for a second, or if it was the
  // story's own script that broke (H.lost), nothing would ever happen again: then a page comes up that leads back to the last save point (SR.Menu.jammed)
  var last = 0, acc = 0, raf = 0, hudT = 0, jam = 0;
  function frame(now) {
    raf = requestAnimationFrame(frame); var t0 = performance.now(), real = Math.min(.1, (now - last) / 1000 || 0), ok = false; last = now; if (document.hidden) return; H.real = real; H.fps = M.damp(H.fps, 1 / Math.max(.001, real), 2, real); try { SR.In.update(real); tick(real); ok = true; } finally { jam = ok && !H.lost ? Math.max(0, jam - real) : jam + real; if (jam > 1.1) SR.Menu.jammed(); }
    H.ms = M.damp(H.ms, performance.now() - t0, 3, real);
  }
  function tick(real) {
    var L = G.level, In = SR.In; if (In.take('pause')) SR.emit('pauseKey'); if (SR.Menu && SR.Menu.frame) SR.Menu.frame(real); if (SR.touch) SR.Touch.frame(real); if (!L || !G.running) { In.clearEdges(); return; }
    // slow motion eases back by itself; a hitstop all but stops the world for a few frames
    var sc = 1, page = SR.sliding && !G.paused; if (SR.sliding && G.paused) SR.sliding.t = 0; if (page) { SR.slideFrame(real); In.clearEdges(); acc = 0; } if (G.paused || page) sc = 0; else { if (G.slowT > 0) { G.slowT -= real; var u = M.sat(G.slowT / Math.min(.35, G.slowD)); sc = M.lerp(1, G.slowK, M.smooth(u)); } if (G.hit > 0) { G.hit -= real; sc *= .04; } } G.scale = sc;
    var dt = real * sc; if (SR.Build && SR.Build.cur && !G.paused) SR.Build.frame(real); if (!G.paused && !page) { SR.Cam.turn(In.look, real); acc += dt; var n = 0; while (acc >= STEP && n++ < 8) { step(STEP); acc -= STEP; In.clearEdges(); } if (n > 8) acc = 0; }
    draw(acc / STEP, dt, real);
  }
  // Between two steps. What a step moves by hand (a door, a crate on its rope, a gun knocked out of a hand) is drawn between where it was and where it is:
  // SR.glide(object), once; spin: it tumbles, and nobody reads its rotation. A step finds it where the last one left it, and whoever sets it while a
  // picture is drawn has the last word
  var glides = [];
  SR.glide = function (o, spin) {
    if (o && !glides.some(function (e) { return e.o === o; })) { var p = o.position, r = o.rotation, q = o.quaternion; glides.push({ o: o, spin: !!spin, a: p.clone(), b: p.clone(), d: p.clone(), ra: r.clone(), rb: r.clone(), rd: r.clone(), qa: q.clone(), qb: q.clone(), qd: q.clone(), f: false }); } return o;
  };
  function glideIn() { for (var i = 0; i < glides.length; i++) { var e = glides[i], o = e.o; if (o.position.equals(e.d)) o.position.copy(e.b); if (e.spin) { if (o.quaternion.equals(e.qd)) o.quaternion.copy(e.qb); e.qa.copy(o.quaternion); } else { if (o.rotation.equals(e.rd)) o.rotation.copy(e.rb); e.ra.copy(o.rotation); } e.a.copy(o.position); } }
  function glideOut() { for (var i = 0; i < glides.length; i++) { var e = glides[i], o = e.o; e.f = true; e.b.copy(o.position); if (e.spin) e.qb.copy(o.quaternion); else e.rb.copy(o.rotation); if (e.a.distanceToSquared(e.b) > 6) { e.a.copy(e.b); e.qa.copy(e.qb); e.ra.copy(e.rb); } } }
  function turn(a, b, al) { var d = M.wrap(b - a); return Math.abs(d) > .8 ? b : a + d * al; }
  function glide(al) {
    for (var i = glides.length - 1; i >= 0; i--) {
      var e = glides[i], o = e.o; if (!o.parent) { glides.splice(i, 1); continue; }
      if (e.f || o.position.equals(e.d)) o.position.lerpVectors(e.a, e.b, al); else { e.a.copy(o.position); e.b.copy(o.position); } e.d.copy(o.position);
      if (e.spin) { if (e.f || o.quaternion.equals(e.qd)) o.quaternion.slerpQuaternions(e.qa, e.qb, al); else { e.qa.copy(o.quaternion); e.qb.copy(o.quaternion); } e.qd.copy(o.quaternion); }
      else { if (e.f || o.rotation.equals(e.rd)) { if (!e.ra.equals(e.rb) || !o.rotation.equals(e.rb)) o.rotation.set(turn(e.ra.x, e.rb.x, al), turn(e.ra.y, e.rb.y, al), turn(e.ra.z, e.rb.z, al), e.rb.order); } else { e.ra.copy(o.rotation); e.rb.copy(o.rotation); } e.rd.copy(o.rotation); }
      e.f = false;
    }
  }
  function step(dt) {
    var L = G.level, i, l; G.drawing = false; glideIn(); G.time += dt; if (G.player) G.player.step(dt); for (l = G.actors, i = 0; i < l.length; i++) if (l[i].step && !l[i].gone) l[i].step(dt); if (l.some(gone)) { G.actors = l.filter(kept); G.foes = G.foes.filter(kept); }
    SR.Combat.step(dt); if (SR.Foes) SR.Foes.stepLoose(dt); if (SR.Rag) { SR.Rag.keep(); SR.Rag.update(dt); } stepScripts(dt); if (L.step) L.step(dt); if (SR.Way) SR.Way.step(dt); glideOut();
  }
  function gone(a) { return a.gone; } function kept(a) { return !a.gone; }
  function draw(al, dt, real) {
    var L = G.level, P = G.player, l = G.actors, i; G.drawing = true; G.al = al; glide(al); if (SR.Rag) SR.Rag.blend(al); if (P) P.draw(al, dt, real); for (i = 0; i < l.length; i++) if (l[i].draw) l[i].draw(al, dt); if (L.draw) L.draw(dt, real, al);
    if (P) { SR.Cam.frame(real * (G.scale < .1 ? .25 : 1), P); R.followSun(P.cpos); R.shadowSpan(P.height > 60 ? 104 : P.height > 14 ? 52 : 26); } if (SR.Water) SR.Water.update(dt); if (SR.W.nav) SR.W.navWarm(1); R.hurt = Math.max(0, R.hurt - real * 1.6); R.low = M.damp(R.low, P && !P.dead ? M.sat(1 - P.hp / P.hpMax / .35) * .8 : P && P.dead ? 1 : 0, 3, real); SR.FX.update(dt, real); if (SR.storyFrame) SR.storyFrame(G.paused ? 0 : real); if (SR.Audio) SR.Audio.frame(real); if (SR.Hud) SR.Hud.frame(real, dt); R.draw(real);
  }
  H.step = step; H.tick = tick; H.advance = function (s) { for (var t = 0; t < s - 1e-6; t += 1 / 60) { SR.In.update(1 / 60); tick(1 / 60); } };
  H.go = function () { if (!raf) { last = performance.now(); raf = requestAnimationFrame(frame); } }; H.halt = function () { cancelAnimationFrame(raf); raf = 0; };

  // ------------------------------------------------------------------ levels
  H.clear = function () {
    var L = G.level; G.running = false; H.lost = false; jam = 0; SR.emit('levelClear'); SR.stopScripts(); scripts = []; glides = []; if (L && L.end) L.end(); G.actors.forEach(function (a) { if (a.dispose) a.dispose(); }); if (G.player) G.player.dispose(); G.player = null; G.actors = []; G.foes = []; G.allies = []; if (L && L.root) { R.scene.remove(L.root); var free = function (o) { if (o.isBatchedMesh) ['_matricesTexture', '_indirectTexture', '_colorsTexture'].forEach(function (k) { if (o[k]) o[k].dispose(); }); if (o.isLight) o.dispose(); if (o.isMesh || o.isPoints) { if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); var m = o.material; if (m && !m.userData.keep) (Array.isArray(m) ? m : [m]).forEach(function (x) { x.dispose(); }); } }; L.root.traverse(free); for (var t in L.lv && L.lv.tpl) L.lv.tpl[t].traverse(free); }
    G.level = null; SR.Combat.clear(); if (SR.Foes) SR.Foes.clearLoose(); SR.FX.clear(); if (SR.Water) SR.Water.clear(); R.setVolume(null); SR.Cam.cine = null; SR.Cam.camMode = null; SR.Cam.trauma = 0; SR.Cam.sideK = null; SR.Cam.distK = 1; R.speed = R.charge = R.low = R.hurt = 0; if (SR.Audio) SR.Audio.clear(); if (R.post) R.post.fin.uniforms.uFade.value = 0; if (SR.Use) SR.Use.clear();
  };
  // start(level, options, progress(0..1)): everything it needs is fetched, it is built, its shaders are made, and it begins
  H.start = function (L, opts, prog) {
    prog = prog || function () {}; hold(true); G.paused = true; H.clear(); G.level = L; L.opts = opts || {}; L.root = new T.Group(); R.scene.add(L.root); var a = 0, b = 0, c = 0, say = function () { prog(.05 + .4 * a + .2 * b + .25 * c); };
    return Promise.all([SR.Chars.load(['kitsuit'].concat(L.people || []), function (x) { a = x; say(); }), SR.Suit.load(L.rigs || [], function (x) { b = x; say(); }), L.assets ? L.assets(function (x) { c = x; say(); }) : null]).then(function () { a = b = c = 1; say(); return pause(); })
      .then(function () { R.setAtmos(L.atmos || 'home'); SR.W.reset(L.bounds || { x0: -200, x1: 200, z0: -200, z1: 200 }); return L.build(L); }).then(function () { prog(.93); return pause(); }).then(function () { for (var k in L.dyn) if (L.dyn[k] && L.dyn[k].isObject3D) SR.glide(L.dyn[k]); if (L.water) SR.Water.build(L.water); H.asked = false; if (L.begin) L.begin(L); if (!H.asked && H.fadeV > 0) SR.fade(0, .7); G.time = 0; acc = 0; G.hit = 0; G.slowT = 0; SR.In.reset(); draw(1, 1 / 60, 1 / 60); return R.warm(L); }).then(function () { prog(1); return pause(); })
      .then(function () { G.running = true; G.paused = false; H.go(); SR.emit('begin', L); hold(false); return L; }, function (e) { hold(false); throw e; });
  };
  // ../autores.js must not take the frames of loading for a slow computer, and begin every chapter blurred
  function hold(on) { var a = window.AutoRes; if (a && a.hold) a.hold(on); }
  function pause() { return new Promise(function (ok) { setTimeout(ok, 30); }); }
  H.pause = function (on) { G.paused = on; if (!on) { SR.In.reset(); SR.In.lock(); } SR.emit('pause', on); };
  // the picture to black and back (0..1 over seconds of real time). A level that starts in black, after a fall, comes up by itself unless it asks for something else
  SR.fade = function (to, dur) { H.asked = true; var u = R.post && R.post.fin.uniforms.uFade, el = document.getElementById('fade'), f = { done: false }, from = H.fadeV || 0, t = 0; if (H._fade) { H._fade(); H._f.done = true; } H._f = f;   // (whoever waited for the one before need not wait for ever)
     H._fade = SR.on('drawn', function (real) { t += real; var k = Math.min(1, t / (dur || .5)); H.fadeV = from + (to - from) * k; if (el) el.style.opacity = H.fadeV; if (k >= 1) { f.done = true; if (H._fade) { H._fade(); H._fade = null; } } }); return f; };
  var d0 = R.draw; R.draw = function (dt) { SR.emit('drawn', dt); d0(dt); };
})();
