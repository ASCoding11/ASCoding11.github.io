/* WWII: Ironwing main: boot, the fixed-timestep loop with interpolation (60 Hz, at most 6 steps a frame, dt capped at 0.1 s),
   the app state (menu / loading / film / play / paused / results), the title backdrop and the test hooks
   (window.__IW__ with ?test). In 'film' the mission's world runs with its clock stopped while js/cine.js holds the
   camera: ships sail and aircraft fly, but the mission's script does not move on. */
(function () {
  'use strict';
  const $ = IW.$, W = IW.world, T = IW.TUNING, UI = IW.menus, M = IW.mission, P = IW.player, U = IW.units, V3 = THREE.Vector3;
  IW.time = 0;
  let state = 'boot';
  IW.playing = () => state === 'play';
  IW.state = () => state;
  // the loading screen (../loadscreen.js, opened in index.html): the next stage, once its line is really on screen
  const L = window.LoadScreen, stage = txt => { L.step(txt); return L.painted(); };

  // ---------------------------------------------------------------- the title backdrop: the Resolute at sea, her fighters circling
  let orbit = 0;
  function backdrop() {
    U.remove(); IW.combat.clear(); IW.fx.clear(); W.reset(); M.def = null; M.objs = [];
    W.setMood('sunset');
    const cv = U.spawnShip({ kind: 'carrier', team: 'blue', pos: new V3(0, 0, 0), heading: 0.3, speed: 9, turn: 0, tag: 'carrier' });
    U.spawnShip({ kind: 'destroyer', team: 'blue', pos: new V3(700, 0, -500), heading: 0.3, speed: 9, turn: 0 });
    W.addIsland({ x: -2600, z: 5200, r: 900, h: 120, seed: 3 });
    for (let i = 0; i < 3; i++) U.spawnPlane({ kind: 'fighter', team: 'blue', role: 'drone', pos: new V3(Math.cos(i * 2.1) * 700, 260 + i * 30, Math.sin(i * 2.1) * 700), dir: new V3(-Math.sin(i * 2.1), 0, Math.cos(i * 2.1)), home: cv.pos, ring: 650 + i * 60, alt: 260 + i * 30, droneSpeed: 85 });
    P.model.root.visible = false; P.alive = false; P.state = 'menu';
    UI.backdropShip = cv;
  }
  function backdropCam(dt) {
    const cv = UI.backdropShip; if (!cv) return; orbit += dt * 0.025;
    const c = cv.model.position, cam = W.camera;
    cam.position.set(c.x + Math.sin(orbit) * 360, 70 + Math.sin(orbit * 0.7) * 20, c.z + Math.cos(orbit) * 360);
    cam.up.set(0, 1, 0); cam.lookAt(c.x, 30, c.z);
  }

  async function boot() {
    IW.applyName();
    W.init($('view'));
    await IW.art.load();
    IW.fx.init(); IW.hud.init(); P.create(); UI.applySettings();
    await stage('Putting the fleet to sea…');
    backdrop();
    await stage('Warming the engines…');
    backdropCam(0); W.frame(0, W.camera.position); IW.fx.warm(); W.warmShaders();
    state = 'menu';
    if (UI.needsGate()) UI.show('gate'); else UI.title();
    IW.booted = true; IW.art.loadRest().then(() => IW.lockerSync());
    requestAnimationFrame(frame); L.done();
  }

  // ---------------------------------------------------------------- app control
  const app = IW.app = { orbit: backdropCam };
  app.start = async function (id, cp, fromSave, o) {
    const def = IW.missions.byId[id]; if (!def) return;
    if (!IW.unlocked(id)) { UI.campaign(); return; }
    state = 'loading'; UI.show('loading'); IW.hud.show(false);
    await L.again({ line: def.title, say: IW.art.all ? 'Laying out the sea…' : 'Rolling the aircraft out…', steps: IW.art.all ? 2 : 3 });
    if (!IW.art.all) { await IW.art.loadRest(); await stage('Laying out the sea…'); }
    let data = null; ending = null;
    if (cp && fromSave && IW.save.cp && IW.save.cp.mission === id) { data = IW.save.cp.data; M.setDiff(IW.save.cp.diff); }
    else if (cp && M.cpData && M.def === def) { data = M.cpData; }
    else { M.setDiff(IW.save.diff | 0); cp = 0; if (o && o.air) data = { air: true }; }
    // (a checkpoint you already had stays until this flight reaches one of its own: a look at the film or a restart used to throw it away)
    M.load(def, cp || 0, data);
    await stage('Starting engines…');
    IW.camera.frame(1 / 60); W.frame(0, P.render); IW.fx.warm(); W.warmShaders();
    await L.done();
    if (!def.endless && !def.daily) IW.save.last = id; IW.persist();
    // the opening film: the first time a mission is started from its beginning, or when asked for (Watch the film)
    const film = !cp && IW.cine.wanted(def, o && o.film);
    if (film) { UI.hideAll(); IW.input.clear(); acc = 0; state = 'film'; IW.cine.play(film, () => play()); }
    else play();
  };
  app.continueGame = function () {
    const cp = IW.missions.cp();
    if (cp) { app.start(cp.mission, cp.idx, true); return; }
    // no checkpoint: the briefing of the mission you are on (core.js picks it), or the flight plan once all are flown
    if (IW.missions.list.every(d => (IW.save.missions[d.id] || {}).done)) UI.campaign(); else UI.briefing(IW.missions.pick());
  };
  app.retry = function (fromCp, deck) { const d = M.def; if (!d) return UI.campaign(); app.start(d.id, fromCp ? M.cp : 0, false, { air: !fromCp && !deck && M.failed }); };      // (Restart after a failure begins in the air, or on the deck if you never left it; Restart in the pause menu begins at the beginning)
  function play() {
    UI.hideAll(); IW.hud.reset(); IW.hud.show(true); IW.hud.objectives();
    state = 'play'; document.body.classList.add('playing'); IW.input.clear(); acc = 0; IW.touchUI.reset();
    $('fade').style.opacity = 0;
    if (M.opening) { const s = M.opening; M.opening = null; IW.hud.say(s[0], s[1], s[2]); }      // the line said while the mission was being set up
    IW.camera.reset(); IW.input.settle(250);      // play begins looking straight ahead, whatever the mouse or a finger did before it
    if (!IW.touch) IW.input.requestLock();
  }
  app.pause = function () {
    if (state !== 'play') return;
    state = 'paused'; IW.input.clear(); IW.touchUI.reset();      // (a finger the phone never says was lifted)
    IW.input.unlock(); IW.audio.silence();
    const a = M.objs.filter(o => o.state === 'active' && !o.optional)[0];
    $('pauseObj').textContent = a ? a.text : ''; $('pCp').hidden = !M.cp;
    UI.show('pause');
  };
  app.resume = function () { if (state !== 'paused' || W.lost) return; UI.hideAll(); state = 'play'; document.body.classList.add('playing'); acc = 0; if (ending && ending.due) { finish(); return; } if (!IW.touch) IW.input.requestLock(); };
  app.toMenu = function () { state = 'menu'; ending = null; $('fade').style.opacity = 0; IW.hud.show(false); IW.input.unlock(); IW.audio.silence(); backdrop(); };
  app.quit = function () { M.bank(); app.toMenu(); UI.campaign(); };
  IW.on('escape', () => {
    if (state === 'film') { IW.cine.key(); return; }
    if (state === 'play') app.pause();
    else if (state === 'paused' && UI.cur === 'pause') app.resume();
    else if (UI.cur === 'settings' || UI.cur === 'controls') UI.show(UI.back || 'title');
    else if (UI.cur === 'briefing') UI.show('campaign');
    else if (UI.cur === 'campaign' || UI.cur === 'story') UI.show('title');
  });
  IW.on('pausekey', () => { if (state === 'paused' && UI.cur === 'pause') app.resume(); });      // (P again: it resumes, as Esc does)
  // the graphics card was reset: the game waits in the pause menu, and carries on once the picture is back (world.js)
  IW.on('gfxlost', () => { app.pause(); $('pResume').disabled = true; });
  IW.on('gfxback', () => { $('pResume').disabled = false; });
  IW.on('lostlock', () => { if (state === 'play' && !IW.touch && !IW.test) app.pause(); });
  // the results or the failed screen, a moment after the mission ends. Paused in that moment, it waits and comes on Resume
  let ending = null;
  function finish() {
    const e = ending; if (!e || !e.due || state !== 'play') return; ending = null; if (e.def !== M.def || !(M.finished || M.failed)) return;
    state = 'results'; IW.hud.show(false); IW.input.unlock(); IW.audio.silence(); e.show();
  }
  const end = (ms, show) => { const e = ending = { def: M.def, show, due: false }; setTimeout(() => { e.due = true; finish(); }, ms); };
  IW.on('missionComplete', r => end(1500, () => UI.results(r)));
  IW.on('missionFailed', why => end(2200, () => UI.failed(why)));
  document.addEventListener('visibilitychange', () => { if (document.hidden && state === 'play' && !IW.test) app.pause(); if (document.hidden && state === 'film') IW.audio.silence(); });

  // ---------------------------------------------------------------- the loop
  const STEP = T.step;
  let acc = 0, last = 0, alpha = 0, loopPaused = false;
  function simulate(dt) {
    IW.time += dt;
    IW.input.beginStep();
    if (IW.input.pressed('mute')) IW.audio.toggleMute();
    if (IW.input.pressed('pause')) { app.pause(); return; }
    P.step(dt);
    U.step(dt);
    IW.combat.step(dt);
    M.step(dt);
  }
  function render(dt) {
    const I = IW.input;
    if (I.dx || I.dy) { IW.camera.mouse(I.dx, I.dy); I.dx = I.dy = 0; }
    P.frame(alpha, dt);
    U.frame(alpha, dt);
    IW.camera.frame(dt);
    IW.combat.frame();
    IW.fx.frame(dt);
    if (IW.locker) IW.locker.frame(dt);
    W.frame(dt, P.render);
    IW.hud.frame(IW.touchUI.blocked ? 0 : dt);      // (under the "turn your phone" card the first order waits as well)
    IW.touchUI.frame();
    W.draw(dt);
  }
  // a film: the world moves (ships, aircraft, your own aircraft holding its deck or its course), the mission's clock and
  // script do not, and the camera is the film's
  function filmStep(dt) { IW.time += dt; P.step(dt); U.step(dt); IW.combat.step(dt); }
  function filmRender(dt) {
    P.frame(alpha, dt); U.frame(alpha, dt);
    IW.cine.update(dt);
    if (state !== 'film' || !IW.cine.world()) return;      // the film ended in that call (play has begun: the next frame is the game's), or the chart covers the picture
    if (IW.locker) IW.locker.frame(dt);
    IW.combat.frame(); IW.fx.frame(dt); W.frame(dt, W.camera.position); W.draw(dt);
  }
  function frame(now) {
    requestAnimationFrame(frame);
    if (loopPaused) return;
    const dt = Math.min(0.1, (now - (last || now)) / 1000); last = now;
    IW.music.frame(); if (W.lost) return;      // (no picture: a film, and everything else, waits for it)
    if (state === 'play') {
      acc += IW.touchUI.blocked ? 0 : dt; let n = 0;
      while (acc >= STEP && n < 6) { simulate(STEP); acc -= STEP; n++; if (state !== 'play') break; }
      if (n === 6) acc = 0;
      alpha = acc / STEP;
      render(dt);
    } else if (state === 'film') {
      acc += dt; let n = 0;
      if (!IW.cine.world()) acc = 0;      // the chart is up: the world waits
      while (acc >= STEP && n < 6) { filmStep(STEP); acc -= STEP; n++; }
      if (n === 6) acc = 0;
      alpha = acc / STEP;
      filmRender(dt);
    } else if (state === 'menu' || state === 'results' || state === 'paused') {
      if (state !== 'paused') { IW.time += dt; U.step(Math.min(dt, 0.05)); IW.combat.step(Math.min(dt, 0.05)); }
      U.frame(1, dt);
      if (state === 'menu' && !(IW.locker && IW.locker.stage(dt))) backdropCam(dt);
      IW.combat.frame(); IW.fx.frame(state === 'paused' ? 0 : dt); W.frame(state === 'paused' ? 0 : dt, W.camera.position);
      W.draw(dt);
    }
  }

  // ---------------------------------------------------------------- test hooks (?test)
  if (IW.test) {
    window.__IW__ = {
      IW, state: () => state,
      pauseLoop(on) { loopPaused = on; },
      step(n) { for (let i = 0; i < (n || 1); i++) { if (state !== 'play') break; simulate(STEP); } alpha = 1; },
      render(dt) { render(dt || STEP); },
      press(a, on) { IW.input.sim(a, on); },
      stick(x, y) { IW.input.stick.x = x; IW.input.stick.y = y; IW.input.stick.active = !!(x || y); },
      aim(x, y, z) { IW.camera.aim.set(x, y, z).normalize(); },
      start: (id, cp, o) => app.start(id, cp || 0, false, o),
      film: { step(n) { for (let i = 0; i < (n || 1); i++) { if (state !== 'film') break; filmStep(STEP); } alpha = 1; }, render(dt) { if (state === 'film') filmRender(dt == null ? STEP : dt); }, shot: () => IW.cine.shot() },
      kill(tag) { for (const e of U.targets.slice()) if (e.alive && !e.isPlayer && e.team === 'red' && (!tag || e.tag === tag)) { e.damage(1e6, P, 'bomb', e.pos); } },
      god(on) { P._god = on; },
      teleport(x, y, z, dx, dy, dz, sp) { P.place({ pos: new V3(x, y, z), dir: new V3(dx, dy, dz), speed: sp }); },
      info() { const r = W.renderer.info, si = IW.R.sceneInfo; return { calls: si.calls, tris: si.triangles, geos: r.memory.geometries, tex: r.memory.textures, planes: U.planes.length, ships: U.ships.length, bullets: IW.combat.bullets.length, smoke: IW.fx.smoke.n, fire: IW.fx.fire.n }; },
      snapshot() {
        return { state, mission: M.def && M.def.id, time: +M.time.toFixed(1), cp: M.cp,
          p: { x: +P.pos.x.toFixed(1), y: +P.pos.y.toFixed(1), z: +P.pos.z.toFixed(1), speed: +(P.speed * 3.6).toFixed(0), hp: Math.round(P.hp), state: P.state, grounded: P.grounded, gear: P.gear, thr: +P.throttle.toFixed(2), aoa: +(P.aoa / IW.deg).toFixed(1), alive: P.alive, bombs: P.bombs, rockets: P.rockets, ammo: P.ammo },
          objs: M.objs.map(o => o.id + ':' + o.state), done: M.finished, failed: M.failed, why: M.failReason, stats: M.stats,
          enemies: U.planes.filter(e => !e.isPlayer && e.team === 'red').map(e => e.role + ':' + (e.alive ? 'up' : 'down') + ':' + e.st) };
      }
    };
    const dmg0 = P.damage; P.damage = function (a, f, how) { if (P._god) return; return dmg0.call(P, a, f, how); };
  }
  addEventListener('error', e => { if (IW.test) IW.err('Error: ' + e.message + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno); });
  boot().catch(e => { IW.err(IW.GAME_NAME + ' could not start: ' + e.message); console.error(e); L.fail(); });
})();
