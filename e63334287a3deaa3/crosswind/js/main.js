/* Crosswind main: starting up, the states, the fixed-step loop with interpolation, the cameras, pausing and the test hooks.
   States: boot, menu, loading, play, paused, report. CW.sim is the flight in hand; CW.app is what menus and modes call.
   Order of a step (120 a second): input, autopilot, craft, mode. Order of a frame: poses, camera, aircraft model, cockpit, world, HUD, sound, draw. */
(function () {
  'use strict';
  const $ = CW.$, T = CW.TUNING, C = T.cam, V3 = THREE.Vector3, Q4 = THREE.Quaternion, L = window.LoadScreen, { clamp, damp, wrap, DEG } = CW;
  let state = 'boot', last = 0, acc = 0, alpha = 0, frozen = false, lost = false;
  CW.state = () => state;
  function go(s) { if (s === state) return; const from = state; state = s; document.body.dataset.state = s; CW.emit('state', { from, to: s }); }

  /* the flight in hand. pose: where the aircraft is drawn (between two steps). t: s of flight. craft null: only the menu's backdrop.
     tuned: the runway end the landing guide is set to, or null */
  const sim = CW.sim = { opts: null, craft: null, spec: null, ap: null, model: null, cockpit: null, t: 0, rate: 1, view: 'cockpit', tuned: null, field: null, end: null, dead: null, pose: { pos: new V3(), quat: new Q4() }, built: '' };
  const prev = { pos: new V3(), quat: new Q4() }, now = { pos: new V3(), quat: new Q4() };
  // what the ground, the air and things in the way are, for the flight model
  const env = CW.env = { ground: (x, z, out) => CW.World.ground(x, z, out), wind: (x, y, z, t, out) => CW.Air.wind(x, y, z, t, out), obstacle: (x, y, z) => CW.World.obstacle(x, y, z) };

  // ---------------------------------------------------------------- cameras. cam sees the world; inner sees the cockpit, from the aircraft's own middle, so nothing trembles far from 0, 0
  const cam = CW.camera = new THREE.PerspectiveCamera(56, 1, 1, C.far), inner = CW.innerCamera = new THREE.PerspectiveCamera(56, 1, C.inner[0], C.inner[1]);
  const look = CW.look = { yaw: 0, pitch: 0, dist: 1, zoom: 0, tYaw: 0, tPitch: 0 };       // where the pilot looks; dist: how far out the chase camera is drawn back
  const vc = { yaw: 0, pitch: 0, roll: 0, sway: new V3(), shake: 0, spot: new V3(), spotOk: false, orbit: 0, fov: 56 };
  const v1 = new V3(), v2 = new V3(), v3 = new V3(), q1 = new Q4(), e1 = new THREE.Euler(0, 0, 0, 'YXZ'), gr = {}, UP = new V3(0, 1, 0);
  const inside = () => sim.view === 'cockpit' && !sim.dead && !!sim.craft;
  CW.inside = inside;
  const ground = (x, z) => { CW.World.ground(x, z, gr); return gr.h; };
  function setView(v) {
    if (CW.VIEWS.indexOf(v) < 0) return; sim.view = v; look.tYaw = look.tPitch = look.yaw = look.pitch = 0; look.dist = 1; vc.spotOk = false; snapChase(); dress(); CW.emit('view', { view: v });
  }
  // the outside model goes into the cockpit's own pass when seen from inside (its wings and nose; the body is the cockpit's)
  function dress() {
    const m = sim.model, k = sim.cockpit, i = inside(); if (!m) return; const to = i ? CW.World.inner : CW.World.scene;
    if (m.root.parent !== to) to.add(m.root); m.setInside(i); if (k) { if (i && k.root.parent !== CW.World.inner) CW.World.inner.add(k.root); k.root.visible = i; }
  }
  function snapChase() { e1.setFromQuaternion(now.quat); vc.yaw = e1.y; vc.pitch = e1.x; vc.roll = e1.z; vc.sway.set(0, 0, 0); }
  function steerLook(dt) {
    const k = CW.input.look; if (k.dx || k.dy) { const s = C.look * CW.S.lookSens * (inside() ? 0.7 : 1); look.tYaw -= k.dx * s; look.tPitch -= k.dy * s; k.dx = k.dy = 0; }
    if (k.wheel) { look.dist = clamp(look.dist * Math.exp(k.wheel * 0.0012), 0.5, 4); k.wheel = 0; }
    if (inside()) look.tYaw = clamp(look.tYaw, -C.lookMax[0], C.lookMax[0]); look.tPitch = clamp(look.tPitch, -C.lookMax[1], C.lookMax[1]);
    look.yaw = damp(look.yaw, look.tYaw, 18, dt); look.pitch = damp(look.pitch, look.tPitch, 18, dt); look.zoom = damp(look.zoom, CW.input.held('zoom') || k.zoom ? 1 : 0, 9, dt);
  }
  function cameras(dt) {
    const P = sim.pose.pos, Q = sim.pose.quat, s = sim.spec, c = sim.craft, o = c && c.out; let fov = CW.S.fov;
    steerLook(dt);
    if (state === 'menu' || !c) {      // the title: slowly round the aircraft that stands there, in the part of the picture the sheet leaves free, with sky over it
      const el = document.querySelector('#screens > .screen'), sw = el ? el.getBoundingClientRect() : null, f = sw && sw.left < 2 && sw.width < innerWidth * 0.75 ? sw.right / innerWidth : 0;
      fov = 40; const tv = Math.tan(fov * DEG / 2), th = tv * cam.aspect, wide = Math.max(s.len, s.span) * 0.56;
      vc.orbit += dt * 0.05; const r = Math.max(s.len * 1.35, wide / ((1 - f) * th * 0.92) + wide * 0.4); e1.setFromQuaternion(Q); const a = e1.y + 0.7 + Math.sin(vc.orbit) * 0.4;
      cam.position.set(P.x - Math.sin(a) * r, 0, P.z - Math.cos(a) * r); cam.position.y = Math.max(ground(cam.position.x, cam.position.z) + 1.4, P.y + s.len * 0.1); cam.up.copy(UP);
      v1.copy(P); cam.lookAt(v1); e1.setFromQuaternion(cam.quaternion); e1.set(e1.x + Math.atan(tv * 0.3), e1.y + Math.atan(f * th), 0); cam.quaternion.setFromEuler(e1);
    } else if (inside()) {
      // the head: a little against the push of the seat, and a tremor when the air or the ground is rough
      const calm = CW.S.calm, g = calm ? 0 : clamp((o.g - 1) * -0.012, -C.head, C.head), side = calm ? 0 : clamp((o.ball || 0) * 0.02, -C.head, C.head);
      vc.sway.y = damp(vc.sway.y, g, 5, dt); vc.sway.x = damp(vc.sway.x, side, 5, dt); vc.shake = calm ? 0 : clamp(o.shake || 0, 0, 1) * 0.004;
      const w = sim.t * 60, z = look.zoom * look.zoom * (3 - 2 * look.zoom);
      v1.set(s.eye.x + vc.sway.x + Math.sin(w * 1.13) * vc.shake * 0.5, s.eye.y + vc.sway.y + Math.sin(w) * vc.shake, s.eye.z).applyQuaternion(Q);
      const pz = sim.cockpit && sim.cockpit.zoom;      // where the panel zoom looks: { yaw, pitch, fov }
      e1.set(CW.lerp(C.sit + look.pitch, pz ? pz.pitch : -0.35, z), CW.lerp(look.yaw, pz ? pz.yaw : 0, z), 0); q1.setFromEuler(e1);
      cam.quaternion.copy(Q).multiply(q1); cam.position.copy(P).add(v1); inner.position.copy(v1); inner.quaternion.copy(cam.quaternion); fov = CW.lerp(fov, pz ? pz.fov : C.zoomFov, z);
    } else if (sim.view === 'chase' || sim.view === 'cockpit') {
      const ch = s.jet ? C.chase.jet : C.chase.prop, k = 1 - Math.exp(-C.chase.lag * dt); e1.setFromQuaternion(Q);
      vc.yaw += wrap(e1.y - vc.yaw) * k; vc.pitch += (clamp(e1.x, -1.2, 1.2) - vc.pitch) * k; vc.roll += wrap(e1.z - vc.roll) * k;
      e1.set(clamp(vc.pitch * 0.7 + look.pitch, -1.4, 1.4), vc.yaw + look.yaw, 0); q1.setFromEuler(e1);
      v1.set(0, s.len * ch[1], s.len * ch[0]).multiplyScalar(look.dist).applyQuaternion(q1); cam.position.copy(P).add(v1);
      cam.position.y = Math.max(cam.position.y, ground(cam.position.x, cam.position.z) + 1.4);
      v2.set(0, 0, -s.len).applyQuaternion(q1); v3.copy(P).add(v2); cam.up.set(0, 1, 0); cam.lookAt(v3); cam.rotateZ(clamp(vc.roll, -1.4, 1.4) * C.chase.bank);
    } else if (sim.view === 'wing') {
      const eye = sim.model.wingEye || { x: -0.09 * s.span - 0.4, y: s.wingY > 0 ? 0.25 : 1.6, z: s.jet ? 6.5 : 1.6 };
      cam.position.copy(v1.set(eye.x, eye.y, eye.z)).applyQuaternion(Q).add(P);
      e1.set(-0.12 + look.pitch, 0.95 + look.yaw, 0); cam.quaternion.copy(Q).multiply(q1.setFromEuler(e1)); fov = 58;
    } else {
      // tower: the nearest field's, while it is within 6 km; otherwise, and for the fly-by, a spot ahead of the aircraft, chosen again once it has gone past
      let at = null; if (sim.view === 'tower') { let b = 6000; for (const id of CW.FIELD_IDS) { const f = CW.FIELDS[id], d = Math.hypot(P.x - f.x, P.z - f.z); if (d < b) { b = d; at = f; } } }
      if (at) { vc.spot.set(at.tower.x, 0, at.tower.z); vc.spot.y = ground(at.tower.x, at.tower.z) + at.tower.h + 3; vc.spotOk = false; } else pickSpot(P, s, c);
      cam.position.copy(vc.spot); cam.up.copy(UP); cam.lookAt(P); const d = cam.position.distanceTo(P); fov = clamp(2 * Math.atan(s.len * 2 / Math.max(1, d) / Math.max(1, cam.aspect)) / DEG, 3, 62) / look.dist;
    }
    if (sim.free) { const f = sim.free; cam.position.set(f.pos[0], f.pos[1], f.pos[2]); cam.up.copy(UP); if (f.at) cam.lookAt(f.at[0], f.at[1], f.at[2]); fov = f.fov || 56; }      // (tests)
    const high = cam.position.y - Math.max(0, ground(cam.position.x, cam.position.z)), near = clamp(high * 0.3, C.near[0], inside() ? C.near[1] : Math.min(C.near[1], s.len * 0.25));
    cam.near = near; cam.far = C.far; cam.fov = inner.fov = fov; cam.updateProjectionMatrix(); inner.updateProjectionMatrix(); cam.updateMatrixWorld(); inner.updateMatrixWorld();
  }
  function pickSpot(P, s, c) {
    v1.set(c.vel.x, 0, c.vel.z); const sp = v1.length(); if (sp < 3) { v1.set(0, 0, -1).applyQuaternion(sim.pose.quat); v1.y = 0; } v1.normalize();
    v2.subVectors(vc.spot, P); const past = v2.dot(v1) < -Math.max(120, sp * 2.5) || v2.length() > Math.max(900, sp * 12); if (vc.spotOk && !past) return;
    const a = Math.max(60, sp * 4); vc.spot.copy(P).addScaledVector(v1, a); const off = Math.max(14, s.len * 1.3) + a * 0.06; vc.spot.x += -v1.z * off; vc.spot.z += v1.x * off;
    const h = Math.max(0, ground(vc.spot.x, vc.spot.z)); vc.spot.y = Math.max(h + 2, h < P.y - 140 ? P.y - 18 : h + 2); vc.spotOk = true;
  }

  // ---------------------------------------------------------------- starting a flight
  const stage = txt => { L.step(txt); return L.painted(); };
  // the model and the cockpit of an aircraft: the last one's are thrown away when it changes
  function build(id, withCockpit) {
    if (sim.built !== id) { if (sim.model) { sim.model.root.removeFromParent(); sim.model.dispose(); } if (sim.cockpit) { sim.cockpit.root.removeFromParent(); sim.cockpit.dispose(); sim.cockpit = null; } sim.model = CW.Planes.build(id); sim.built = id; }
    if (withCockpit && !sim.cockpit) sim.cockpit = CW.Cockpit.build(id);
    sim.spec = CW.SPEC[id];
  }
  const app = CW.app = {};
  /* o: see "Options of a flight" in the plan. Fills in what is missing, so CW.app.start({}) is a flight */
  function complete(o) {
    o = Object.assign({ mode: 'free', craft: 'primer', field: 'alder', start: 'runway' }, o || {}); if (!CW.SPEC[o.craft]) o.craft = 'primer'; if (!CW.FIELDS[o.field]) o.field = 'alder';
    if (!o.assist) o.assist = CW.S.assist; if (!o.weather) o.weather = 'scattered'; if (o.time == null) o.time = 'day'; if (o.seed == null) o.seed = 1; return o;
  }
  let busy = null, starting = 0;
  app.start = function (o) {
    const d = o && o.mode && o.mode !== 'free' && CW.flights.options ? Object.assign({}, CW.flights.options(o.mode, o.id), o) : o;
    return busy = (busy || Promise.resolve()).catch(() => 0).then(() => begin(complete(d))).catch(e => { CW.err('start: ' + e.message); console.error(e); go('menu'); CW.menus.show('title'); L.done(); throw e; });
  };
  async function begin(o) {
    const n = ++starting, first = !sim.opts; go('loading'); CW.menus.hide(); CW.hud.show(false); CW.touch.show(false); CW.audio.silence(); $('fade').classList.add('on');
    if (first || !sim.warm || !sim.warm[o.craft]) await L.again({ line: CW.SPEC[o.craft].name, say: 'Setting out the airfield', steps: 1 });
    if (n !== starting) return;
    CW.setWeather({ weather: o.weather, time: o.time, wind: o.wind, turb: o.turb, base: o.base, vis: o.vis, cover: o.cover, rain: o.rain, seed: o.seed });
    build(o.craft, true); const at = CW.place(o); await CW.World.ready(at);
    CW.World.mapImage(); place(o, at); (sim.warm || (sim.warm = {}))[o.craft] = 1;
    frameOnce(1 / 60); if (CW.World.warm) await CW.World.warm(cam, inner);
    // the picture is clear before the clock starts
    $('fade').classList.remove('on'); await L.done(); await new Promise(r => setTimeout(r, 170)); if (n === starting) play();
  }
  function place(o, at) {
    const c = CW.Craft(o.craft, { assist: o.assist, seed: o.seed }); if (at.ground) at.y = ground(at.x, at.z) + sim.spec.cgH;
    sim.opts = o; sim.craft = c; sim.t = 0; sim.rate = 1; sim.dead = null; sim.field = at.field; sim.end = at.end; sim.free = null; sim.said = false; acc = 0;
    c.reset(at, env); if (o.fuel != null) c.fuel = o.fuel; if (o.cold && c.setEngine) c.setEngine(false);
    sim.chock = at.ground && !!at.field.rise; if (sim.chock) c.controls.parkBrake = true;      // on a sloping strip the brake holds it until there is power
    sim.ap = CW.Auto(c); sim.tuned = at.end.oneWay ? CW.FIELDS[at.field.id].ends[0] : at.end;
    now.pos.copy(c.pos); now.quat.copy(c.quat); prev.pos.copy(now.pos); prev.quat.copy(now.quat); sim.pose.pos.copy(now.pos); sim.pose.quat.copy(now.quat);
    CW.input.reset(c); setView(o.view || CW.S.view); CW.flights.begin(sim); CW.hud.reset(); app.rate(1); CW.audio.reset && CW.audio.reset(sim); CW.emit('begin', { mode: o.mode, id: o.id || null, craft: o.craft, field: o.field });
  }
  // going to 'play' can pause at once (a phone held upright): then the pause menu has the screen, and Resume comes back here
  function play() { go('play'); if (state !== 'play') return; last = 0; acc = 0; CW.input.clear(); CW.hud.show(true); CW.touch.show(CW.isTouch); upright(); if (lost || document.hidden && !CW.testing) app.pause(); $('view').focus({ preventScroll: true }); }
  app.pause = function () { if (state !== 'play') return; go('paused'); CW.input.clear(); CW.touch.show(false); CW.audio.silence(); CW.menus.show('pause'); };
  app.resume = function () { if (state !== 'paused' || lost) return; CW.menus.hide(); play(); };
  app.restart = () => app.start(sim.opts);
  app.menu = function (screen) { CW.flights.end(); standing(); go('menu'); CW.hud.show(false); CW.touch.show(false); CW.audio.silence(); CW.menus.show(screen || 'title'); };
  // the title's picture: an aircraft standing on a field. o: { craft, field, weather, time }; also called as the free flight screen changes its choices
  app.preview = function (o) {
    if (state !== 'menu' && state !== 'boot') return Promise.resolve(); o = Object.assign({ craft: 'primer', field: 'alder', weather: 'scattered', time: 'day' }, o || {});
    if (CW.CRAFT_IDS.indexOf(o.craft) < 0) o.craft = 'primer'; if (CW.FIELD_IDS.indexOf(o.field) < 0) o.field = 'alder';      // a save can name one this version does not have
    CW.setWeather(o); build(o.craft, false); const at = CW.place({ craft: o.craft, field: o.field, start: 'park' }), n = ++starting;
    return CW.World.ready(at).then(() => { if (n === starting) stand(at); });
  };
  function stand(at) { at.y = ground(at.x, at.z) + sim.spec.cgH; e1.set(at.pitch, -at.hdg, 0); sim.craft = null; sim.dead = null; sim.pose.pos.set(at.x, at.y, at.z); sim.pose.quat.setFromEuler(e1); sim.model.still(); dress(); if (sim.cockpit) sim.cockpit.root.visible = false; }
  function standing() { const o = sim.opts || {}; stand(CW.place({ craft: sim.built, field: sim.field ? sim.field.id : o.field, start: 'park' })); }
  // a mode says it is over (js/flights.js): r is the result the report shows
  CW.on('modeEnd', r => { if (state !== 'play' && state !== 'paused') return; sim.result = r; sim.said = true; go('report'); CW.input.clear(); CW.hud.show(false); CW.touch.show(false); CW.audio.silence(); CW.menus.show('report', r); });
  CW.on('crash', e => { if (sim.dead || !sim.craft) return; sim.dead = { why: e.why, t: sim.t }; sim.ap.off(); app.rate(1); vc.spotOk = false; dress();
    const s = sim.spec.jet ? 3 : 1, P = sim.craft.pos; if (e.why === 'water') { CW.World.fx('spray', P, null, 3 * s); CW.World.fx('spray', P, null, 5 * s); } else { CW.World.fx('crash', P, null, 2 * s); for (let n = 0; n < 4; n++) CW.World.fx('smoke', P, null, 2 * s); } });
  // tyre smoke or dust where the main wheels touch, and time back to normal for the roll-out
  CW.on('touchdown', () => {
    if (!sim.craft || sim.dead) return; if (sim.rate > 1) app.rate(1); const c = sim.craft; if (c.out.gs < 12) return;
    const hard = c.out.surface === 'asphalt'; for (const w of sim.spec.gear) if (w.main) { v1.set(w.x || 0, w.y + 0.1, w.z || 0).applyQuaternion(c.quat).add(c.pos); CW.World.fx(hard ? 'tyre' : 'dust', v1, c.vel, sim.spec.jet ? 2 : 1); }
  });
  // Help changed during a flight counts from the next start, and Restart is one
  CW.on('settings', e => { if (e.key === 'assist' && sim.opts) sim.opts.assist = CW.S.assist; });
  app.rate = r => { sim.rate = r; CW.emit('rate', { rate: r }); };
  CW.on('action', a => {
    const id = a.id;
    if (id === 'pause') { if (state === 'play') app.pause(); else if (state === 'paused' && CW.menus.cur === 'pause') app.resume(); return; }
    if (state !== 'play') return;
    if (id === 'view') setView(CW.VIEWS[(CW.VIEWS.indexOf(sim.view) + 1) % CW.VIEWS.length]); else if (/^view\d$/.test(id)) setView(CW.VIEWS[+id[4] - 1]);
    else if (id === 'lookReset') { look.tYaw = look.tPitch = 0; look.dist = 1; }
    else if (id === 'rate' && (sim.rate > 1 || !sim.craft.out.onGround && !sim.dead && sim.opts.mode === 'free')) app.rate(sim.rate >= 4 || sim.craft.out.onGround ? 1 : sim.rate * 2);
    else if (id === 'mute') { CW.set('mute', !CW.S.mute); CW.hud.say(CW.t(CW.S.mute ? 'Sound off' : 'Sound on')); }
    else if (id === 'nav' && !CW.flights.set()) { const all = []; for (const f of CW.FIELD_IDS) for (const e of CW.FIELDS[f].ends) if (!e.oneWay) all.push(e); sim.tuned = all[(all.indexOf(sim.tuned) + 1) % all.length]; CW.emit('tuned', { field: sim.tuned.field, end: sim.tuned.id }); }
  });

  // ---------------------------------------------------------------- the loop
  function step() {
    const c = sim.craft, dt = T.step; prev.pos.copy(now.pos); prev.quat.copy(now.quat);
    CW.input.step(dt, c); if (sim.ap.on) sim.ap.step(dt);
    if (sim.chock && (c.controls.throttle > 0.3 || !c.controls.parkBrake)) { sim.chock = false; c.controls.parkBrake = false; }
    c.step(dt, env); sim.t += dt; now.pos.copy(c.pos); now.quat.copy(c.quat);
    CW.flights.step(dt, sim);
    const far = Math.hypot(now.pos.x, now.pos.z); if (far > T.edge !== !!sim.out) { sim.out = far > T.edge; CW.emit('edge', { out: sim.out }); } if (far > T.edgeHard && !sim.dead) c.crash('lost');
    // nobody ended it (a mode with no report of its own): the report comes all the same
    if (sim.dead && !sim.said && sim.t - sim.dead.t > C.crashHold + 1) CW.emit('modeEnd', { mode: sim.opts.mode, id: sim.opts.id || null, passed: false, crashed: sim.dead.why, grade: 'E', score: 0, stars: 0, landing: null, lines: [] });
  }
  function draw(dt) {
    const c = sim.craft; if (!sim.model) return;
    if (c) { sim.pose.pos.lerpVectors(prev.pos, now.pos, alpha); sim.pose.quat.slerpQuaternions(prev.quat, now.quat, alpha); }
    cameras(dt); const i = inside(), P = sim.pose.pos, Q = sim.pose.quat, m = sim.model;
    if (i) m.root.position.set(0, 0, 0); else m.root.position.copy(P); m.root.quaternion.copy(Q); m.update(c, dt);
    if (i && sim.cockpit) { sim.cockpit.root.quaternion.copy(Q); sim.cockpit.update(c, sim, dt); }
    CW.World.update(dt, cam, P); if (c && state !== 'report') CW.hud.frame(dt, sim); CW.touch.frame(dt, sim); CW.audio.frame(dt, sim);
    CW.World.render(dt, cam, i ? inner : null);
  }
  const frameOnce = dt => { alpha = 1; draw(dt); };
  function frame(t) {
    requestAnimationFrame(frame); if (frozen || lost) return;
    const dt = Math.min(T.maxDt, Math.max(0, (t - (last || t)) / 1000)); last = t; CW.input.frame(dt);
    if (state === 'play') { acc += dt * sim.rate; while (acc >= T.step && state === 'play') { step(); acc -= T.step; } alpha = clamp(acc / T.step, 0, 1); draw(dt); }
    else if (state === 'menu' || state === 'paused' || state === 'report') { draw(state === 'menu' ? dt : 0); if (CW.booted) CW.World.mapWork(4); }
  }

  // ---------------------------------------------------------------- the page: size, hidden, upright, the graphics card
  function resize() { const w = innerWidth, h = innerHeight; cam.aspect = inner.aspect = w / Math.max(1, h); CW.World.resize(w, h); CW.hud.resize(w, h); CW.emit('resize', { w, h }); upright(); }
  // a phone held upright: the flight waits under a card that says so; menus work upright
  function upright() { const r = $('rotate'), up = CW.isTouch && innerHeight > innerWidth && (state === 'play' || state === 'paused'); if (up && state === 'play') app.pause(); if (up) $('rotateTx').textContent = CW.t('Turn your phone sideways to fly.'); r.hidden = !up; }
  // The Leaderboard button (stats.js) is put in #board once, but the title is drawn again each time it opens, so #board is moved into each new one.
  const board = document.getElementById('board'), screens = document.getElementById('screens');
  if (board) new MutationObserver(() => { const b = screens.querySelector('#title .body'); if (b && board.parentNode !== b) { b.append(board); board.hidden = false; } }).observe(screens, { childList: true, subtree: true });
  addEventListener('resize', resize); CW.on('state', () => upright());
  document.addEventListener('visibilitychange', () => { if (document.hidden) { app.pause(); CW.audio.silence(); } last = 0; });
  addEventListener('blur', () => CW.input.clear());
  addEventListener('error', e => { if (e.message) CW.err('Error: ' + e.message + ' ' + (e.filename || '').split('/').pop() + ':' + e.lineno); });
  addEventListener('unhandledrejection', e => CW.err('Promise: ' + (e.reason && e.reason.message || e.reason)));
  $('view').addEventListener('webglcontextlost', e => { e.preventDefault(); lost = true; app.pause(); $('gfx').textContent = CW.t('The graphics stopped. The flight waits until they are back.'); $('gfx').hidden = false; CW.emit('gfx', { ok: false }); });
  $('view').addEventListener('webglcontextrestored', () => setTimeout(() => {      // after three.js has set itself up again: its own listener comes later than this one
    lost = false; last = 0; $('gfx').hidden = true; if (CW.World.renderer) CW.Sky.rebake(); CW.emit('gfx', { ok: true });
  }, 0));

  async function boot() {
    document.title = CW.NAME; await CW.fonts;
    await stage('Building the coast'); await CW.World.init($('view'), k => L.part(k));
    CW.input.init(); CW.touch.init(); CW.hud.init(); CW.audio.init(); CW.flights.init(); CW.menus.init(); resize();
    await stage('Opening the hangar'); await app.preview(CW.save.last || {});
    await stage('Setting out the airfield'); frameOnce(0); if (CW.World.warm) await CW.World.warm(cam, null);
    go('menu'); CW.menus.show('title'); requestAnimationFrame(frame); await L.done(); CW.booted = true; CW.emit('booted', {});
  }

  // ---------------------------------------------------------------- hooks for tests (?test)
  if (CW.testing) {
    CW.log = []; const r3 = v => ({ x: v.x, y: v.y, z: v.z }), flat = o => { const r = {}; for (const k in o) { const v = o[k]; r[k] = Array.isArray(v) ? v.slice() : v && typeof v === 'object' ? flat(v) : v; } return r; };
    let forced = null, inStep = null;
    CW.test = {
      ready: () => CW.booted ? Promise.resolve() : new Promise(r => CW.on('booted', r)),
      start: async o => { o = Object.assign({}, o); if (o.lang && window.BackRoomLang) BackRoomLang.set(o.lang); if (o.tier != null) CW.S.quality = o.tier; await CW.test.ready(); await app.start(o); return CW.test.state(); },
      freeze: on => { frozen = on !== false; last = 0; },            // the page's own clock stops, so only step() moves time
      step: s => { for (let n = Math.round(s / T.step); n > 0 && state === 'play'; n--) step(); alpha = 1; if (sim.craft && state === 'play') CW.hud.frame(s, sim); return sim.t; },
      render: dt => { frameOnce(dt || 1 / 60); },
      // the pilot's own controls, before the assists: { pitch, roll, yaw, throttle, brake: -1..1 or 0..1; flaps, gear, trim, spoilers, reverse }
      input: c => { forced = Object.assign(forced || {}, c); if (!inStep) { inStep = CW.input.step; CW.input.step = (dt, craft) => inStep.call(CW.input, dt, craft, forced); } }, release: () => { forced = null; if (inStep) { CW.input.step = inStep; inStep = null; } },
      act: id => CW.emit('action', { id }),
      autopilot: (on, target) => { if (on === false) sim.ap.off(); else sim.ap.engage(target || {}); return sim.ap; },
      seed: n => CW.setWeather({ seed: n }), setWind: w => CW.setWeather({ wind: w }), setTime: t => CW.setWeather({ time: t }), setWeather: id => CW.setWeather({ weather: id }), failEngine: n => sim.craft.failEngine(n || 0),
      camera: (view, o) => { o = o || {}; if (view === 'free') sim.free = o; else { sim.free = null; setView(view); look.tYaw = look.yaw = o.yaw || 0; look.tPitch = look.pitch = o.pitch || 0; look.zoom = o.zoom || 0; } },
      state: () => { const c = sim.craft, w = {}, g = {}; if (!c) return { state, time: 0, craft: null, screen: CW.menus.cur }; CW.Air.wind(c.pos.x, c.pos.y, c.pos.z, sim.t, w); const e = sim.tuned; CW.nav.approach(c.pos, e, g);
        return { state, screen: CW.menus.cur, time: sim.t, paused: state === 'paused', mode: sim.opts.mode, id: sim.opts.id || null, view: sim.view, phase: CW.flights.phase ? flat(CW.flights.phase()) : null, result: state === 'report' ? flat(sim.result) : null, crashed: sim.dead ? sim.dead.why : null,
          craft: { id: c.id, pos: r3(c.pos), quat: { x: c.quat.x, y: c.quat.y, z: c.quat.z, w: c.quat.w }, vel: r3(c.vel), omega: r3(c.omega), controls: flat(c.controls), out: flat(c.out), mass: c.mass, fuel: c.fuel },
          wind: { x: w.x, y: w.y, z: w.z }, ap: { on: sim.ap.on }, runway: { field: e.field, end: e.id, toThr: g.toThr, across: g.across, heightAbove: c.pos.y - e.elev }, ils: { ok: g.ok, loc: g.loc, gs: g.gs } }; },
      info: () => Object.assign({ tier: CW.S.quality, dom: document.getElementsByTagName('*').length, audio: CW.audio.count ? CW.audio.count() : 0 }, CW.World.info()),
      events: () => CW.log.splice(0), errors: () => CW.errors.slice(),
      list: () => ({ craft: CW.CRAFT_IDS.slice(), fields: CW.FIELD_IDS.map(id => ({ id, ends: CW.FIELDS[id].ends.map(e => ({ id: e.id, ils: e.ils, oneWay: e.oneWay })) })), lessons: (CW.LESSONS || []).map(l => l.id), challenges: (CW.CHALLENGES || []).map(l => l.id), views: CW.VIEWS.slice(), tiers: CW.BUDGET.map((b, i) => i), weather: Object.keys(CW.WEATHER), times: Object.keys(CW.HOURS) }),
      strings: () => CW.STRINGS(), save: () => JSON.parse(JSON.stringify(CW.save)), reset: () => CW.resetSave(true), sim
    };
  }
  boot().catch(e => { CW.err('boot: ' + e.message); console.error(e); L.fail(); });
})();
