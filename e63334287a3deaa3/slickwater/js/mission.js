/* Slickwater: the mission runner. Missions are data plus three functions (missions/*.js register them):
     SW.missions.register({ id, title, giver, brief, start: placeName or { x, z }, requires: id or null, reward,
                            setup(ctx), step(dt, ctx), cleanup(ctx), on: { eventName(ctx, a, b, c) } })
   A mission is started from its marker in the world: a coral ring on the ground with a turning chevron above it.
   The player stops inside the ring (on foot or in a car, slower than T.startSpeed) for T.startHold seconds.
   While one is active, its step runs every fixed step and its objective is drawn as a translucent coral beacon.

   ctx (one per run):
     ctx.objective(text, x, z, r)  set the objective (x = null for one with no place, like "Lose the Harbor Patrol")
     ctx.done(extra)               finish; extra $ (a bonus) is added to def.reward
     ctx.fail(why)                 fail; the marker comes back at once, no other penalty
     ctx.spawnCar(type, x, z, yaw, opts)   a car removed at cleanup unless the player is in it (null without vehicles)
     ctx.say(who, line)            a short line of dialogue (SW.hud.say, else a toast)
     ctx.timer(secs, quiet)        { left, total, done, add(s) } counted down by the runner. The HUD shows it in the
                                   objective plate (SW.mission.clock) unless quiet is true
     ctx.at(x, z, r)               the player (on foot or in a car) is within r of the point
     ctx.inCar(veh)                the player is driving veh;  ctx.speed() the player's speed in m/s
     ctx.scripted(fn)              runs fn with crimes not counting (SW.heat.suppress around it)
     ctx.suppress(on)              the same, held until turned off; the runner always turns it off at the end
     ctx.state                     the mission's own variables;  ctx.time  seconds since start
     ctx.phase(name)               set (or with no argument read) the phase; tests follow SW.mission.phase
   Events: mission:start (def), mission:objective (def, objective), mission:phase (def, name), mission:say (who, line),
   mission:done (def, { reward (the bonus included), bonus, time, best (true for a new best time), bestTime }), mission:fail (def, why), cash (amount, total). */
(function () {
  'use strict';
  const SW = window.SW;
  const T = SW.TUNING.mission = { startR: 4, startSpeed: 2, startHold: 0.7, rearm: 2, chevronY: 7, chevronSpin: 0.9, beaconH: 90, beaconOpacity: 0.4, ringOpacity: 0.85 };
  // startR m (ring radius), startSpeed m/s, startHold s stopped in the ring, rearm m outside the ring before it can start again,
  // chevronY m, chevronSpin rad/s, beaconH m, opacities 0..1

  const defs = [], byId = {};
  const MS = SW.missions = { list: defs, register: null, get: (id) => byId[id] || null };
  const M = SW.mission = { active: null, objective: null, phase: '', list: defs, start: null, fail: null, abandon: null, available: null, ctx: null,
    clock: null };                  // clock: the running timer the HUD shows, or null

  // ---- the player, read defensively (player.js and vehicle.js may be missing)
  const P = () => SW.player || null;
  function playerSpeed() {
    const p = P(); if (!p) return 0;
    if (p.mode === 'car' && p.vehicle) return Math.abs(p.vehicle.speed || 0);
    const v = p.vel; return v ? Math.sqrt(v.x * v.x + v.z * v.z) : 0;
  }
  function playerXZ() { const p = P(); if (!p) return null; const v = p.mode === 'car' && p.vehicle && p.vehicle.pos ? p.vehicle.pos : p.pos; return v || null; }
  function startPoint(def) {
    const s = def.start; if (!s) return null;
    if (typeof s === 'string') return SW.city.places[s] || null;
    return s;
  }
  function doneId(id) { const m = SW.save.missions[id]; return !!(m && m.done); }
  function canStart(def) { return !def.requires || doneId(def.requires); }

  // ---- event forwarding: a def's on handlers run only while it is the active mission (there is no SW.off)
  const hooked = {};
  function hook(name) {
    if (hooked[name]) return; hooked[name] = true;
    SW.on(name, (a, b, c) => { const d = M.active; if (d && d.on && d.on[name] && M.ctx) { try { d.on[name](M.ctx, a, b, c); } catch (e) { report(d, e); } } });
  }
  MS.register = (def) => {
    if (!def || !def.id || byId[def.id]) return null;
    def.requires = def.requires || null; def.reward = def.reward || 0;
    defs.push(def); byId[def.id] = def;
    if (def.on) for (const k in def.on) hook(k);
    dirty = true; return def;
  };

  // ---- heat suppression, owned per run so it is always restored
  let suppressed = false;
  function suppress(on) {
    on = !!on; if (on === suppressed) return; suppressed = on;
    if (SW.heat && SW.heat.suppress) { try { SW.heat.suppress(on); } catch (e) {} }
  }

  // ---- a run
  let cars = [], timers = [], errored = false;
  function report(def, e) {
    if (!errored) { errored = true; SW.errors.push('mission ' + (def && def.id) + ': ' + (e && e.stack || e)); console.error(e); }
  }
  function makeCtx(def) {
    const ctx = {
      def: def, state: {}, time: 0,
      objective(text, x, z, r) {
        const o = M.objective;
        if (text == null) { if (o) { M.objective = null; SW.emit('mission:objective', def, null); } return; }
        x = x == null ? null : x; z = z == null ? null : z; r = r || 6;
        if (o && o.text === text && o.x === x && o.z === z && o.r === r) return;
        M.objective = { text: text, x: x, z: z, r: r };
        SW.emit('mission:objective', def, M.objective);
      },
      done(extra) { finish(def, 'done', extra || 0); },
      fail(why) { finish(def, 'fail', why || 'Mission failed'); },
      spawnCar(type, x, z, yaw, opts) {
        if (!SW.vehicles || !SW.vehicles.spawn) return null;
        const o = Object.assign({ driver: null, sim: 'parked', owner: 'mission' }, opts || {});
        let v = null; try { v = SW.vehicles.spawn(type, x, z, yaw || 0, o); } catch (e) { report(def, e); }
        if (v) cars.push(v);
        return v;
      },
      say(who, line) {
        SW.emit('mission:say', who, line);
        const h = SW.hud; if (!h) return;
        if (h.say) h.say(who, line); else if (h.toast) h.toast(who ? who + ': ' + line : line, 4);
      },
      timer(secs, quiet) { const t = { total: secs, left: secs, done: false, quiet: !!quiet, add(s) { this.left += s; this.total += s; if (this.left > 0) this.done = false; } }; timers.push(t); if (!quiet) M.clock = t; return t; },
      at(x, z, r) { const p = playerXZ(); return !!p && SW.dist2(p.x, p.z, x, z) <= r * r; },
      inCar(veh) { const p = P(); return !!(veh && p && p.mode === 'car' && p.vehicle === veh); },
      speed: playerSpeed,
      alive(veh) { return !!(veh && (!SW.vehicles || !SW.vehicles.list || SW.vehicles.list.indexOf(veh) >= 0)); },
      scripted(fn) { const was = suppressed; suppress(true); try { return fn(); } finally { suppress(was); } },
      suppress: suppress,
      phase(name) {
        if (name === undefined) return M.phase;
        if (M.phase !== name) { M.phase = name; SW.emit('mission:phase', def, name); }
        return name;
      }
    };
    return ctx;
  }
  function teardown(def) {
    const ctx = M.ctx;
    if (def.cleanup && ctx) { try { def.cleanup(ctx); } catch (e) { report(def, e); } }
    const p = P();
    for (let i = 0; i < cars.length; i++) {
      const v = cars[i];
      if (p && p.vehicle === v) { if (v.owner === 'mission') v.owner = null; continue; }    // the player keeps the car they sit in
      if (SW.vehicles && SW.vehicles.remove) { try { SW.vehicles.remove(v); } catch (e) {} }
    }
    cars = []; timers = []; M.clock = null;
    suppress(false);
    M.active = null; M.ctx = null; M.objective = null;
    dirty = true; disarmAll();
  }
  function finish(def, kind, arg) {
    if (M.active !== def) return;
    const ctx = M.ctx, time = Math.round((ctx ? ctx.time : 0) * 10) / 10;
    if (kind === 'done') {
      const bonus = arg | 0, reward = (def.reward | 0) + bonus;
      teardown(def); M.phase = 'done';
      const rec = SW.save.missions[def.id] || {};
      const was = typeof rec.best === 'number' && rec.best > 0 ? rec.best : 0, best = was ? Math.min(was, time) : time;
      SW.save.missions[def.id] = { done: true, best: best };
      SW.save.cash = (SW.save.cash | 0) + reward;
      const p = P(); if (p) p.cash = (p.cash | 0) + reward;
      SW.store();
      SW.emit('mission:done', def, { reward: reward, bonus: bonus, time: time, best: was > 0 && time < was, bestTime: best });
      SW.emit('cash', reward, p ? p.cash : SW.save.cash);
      if (SW.hud && SW.hud.banner) SW.hud.banner(SW.T('{t} done', { t: def.title }), '+$' + reward);
    } else {
      teardown(def); M.phase = 'failed';
      SW.emit('mission:fail', def, arg);
      if (SW.hud && SW.hud.banner) SW.hud.banner(SW.T('Mission failed'), arg);
    }
  }

  M.start = (id) => {
    const def = byId[id];
    if (!def || M.active || !canStart(def)) return false;
    errored = false; cars = []; timers = []; M.clock = null; suppress(false);
    M.active = def; M.objective = null; M.phase = 'setup';
    const ctx = M.ctx = makeCtx(def);
    hidePrompt();
    SW.emit('mission:start', def);
    if (SW.hud && SW.hud.banner) SW.hud.banner(def.title, def.giver ? SW.T('for {g}', { g: def.giver }) : '');
    if (def.brief) ctx.say(def.giver || '', SW.T(def.brief));
    if (def.setup) { try { def.setup(ctx); } catch (e) { report(def, e); if (M.active === def) finish(def, 'fail', SW.T('Something went wrong')); return false; } }
    return M.active === def || M.phase === 'done';
  };
  M.fail = (why) => { if (M.active) finish(M.active, 'fail', why || SW.T('Mission failed')); };
  M.abandon = () => { if (M.active) finish(M.active, 'fail', SW.T('Mission abandoned')); };
  let avail = [], dirty = true;
  M.available = () => { refresh(); return avail.slice(); };
  function refresh() {
    if (!dirty) return; dirty = false; avail.length = 0;
    if (M.active) return;
    for (let i = 0; i < defs.length; i++) { const d = defs[i]; if (!doneId(d.id) && canStart(d) && startPoint(d)) avail.push(d); }
  }

  // ---- world markers (pooled; shared materials from SW.R.mat)
  let root = null, ringGeo = null, chevGeo = null, colGeo = null, matRing = null, matChev = null, matCol = null;
  const pool = [];                  // start markers: { g, ring, chev, def, armed, hold, inside }
  let beacon = null, beaconRing = null, spin = 0;
  function materials() {
    const glow = SW.lin(SW.PAL.accent, 0.8);
    matRing = SW.R.mat('accent', { emissive: glow, transparent: true, opacity: T.ringOpacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
    matChev = SW.R.mat('accent', { emissive: glow, fog: false });
    matCol = SW.R.mat('accent', { emissive: glow, transparent: true, opacity: T.beaconOpacity, depthWrite: false, fog: false, side: THREE.DoubleSide });
  }
  function geometry() {
    ringGeo = new THREE.RingGeometry(0.8, 1, 48); ringGeo.rotateX(-Math.PI / 2);
    const s = new THREE.Shape();                                     // a downward chevron, 2.4 m wide
    s.moveTo(-1.2, 1.2); s.lineTo(-0.55, 1.2); s.lineTo(0, 0.35); s.lineTo(0.55, 1.2); s.lineTo(1.2, 1.2); s.lineTo(0, -0.5); s.closePath();
    chevGeo = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false }); chevGeo.translate(0, 0, -0.175);
    colGeo = new THREE.CylinderGeometry(1, 1, 1, 24, 1, true); colGeo.translate(0, 0.5, 0);
  }
  function markerFor(k) {
    while (pool.length <= k) {
      const g = new THREE.Group(), ring = new THREE.Mesh(ringGeo, matRing), chev = new THREE.Mesh(chevGeo, matChev);
      ring.position.y = 0.06; ring.scale.set(T.startR, 1, T.startR); ring.renderOrder = 1;
      chev.position.y = T.chevronY; chev.scale.setScalar(1.4); chev.castShadow = false;
      g.add(ring); g.add(chev); g.visible = false; root.add(g);
      pool.push({ g: g, ring: ring, chev: chev, def: null, armed: false, hold: 0, inside: false });
    }
    return pool[k];
  }
  function layout() {
    if (!root) return;
    refresh();
    for (let k = 0; k < pool.length; k++) { pool[k].def = null; pool[k].g.visible = false; }
    for (let k = 0; k < avail.length; k++) {
      const m = markerFor(k), sp = startPoint(avail[k]);
      if (m.def !== avail[k]) { m.def = avail[k]; m.hold = 0; }
      m.g.position.set(sp.x, 0, sp.z); m.g.visible = true;
    }
  }
  function disarmAll() { for (let k = 0; k < pool.length; k++) { pool[k].armed = false; pool[k].hold = 0; } }

  let prompting = null;
  function setPrompt(text) { if (prompting === text) return; prompting = text; if (SW.hud && SW.hud.prompt) SW.hud.prompt(text); }
  function hidePrompt() { if (prompting !== null) setPrompt(null); }

  // ---- checking the start rings, each fixed step
  function checkStarts(dt) {
    const p = playerXZ(); if (!p || !SW.player) return;
    const R2 = T.startR * T.startR, A2 = (T.startR + T.rearm) * (T.startR + T.rearm), spd = playerSpeed();
    let inAny = null;
    for (let k = 0; k < pool.length; k++) {
      const m = pool[k]; if (!m.def || !m.g.visible) continue;
      const d2 = SW.dist2(p.x, p.z, m.g.position.x, m.g.position.z);
      if (!m.armed) { if (d2 > A2) m.armed = true; continue; }          // must come from outside: no restart while standing in it
      if (d2 > R2) { m.hold = 0; continue; }
      inAny = m;
      if (spd < T.startSpeed) m.hold += dt; else m.hold = 0;
      if (m.hold >= T.startHold) { m.hold = 0; M.start(m.def.id); return; }
    }
    if (inAny) setPrompt(SW.T('Stop here to start {t}', { t: inAny.def.title })); else hidePrompt();
  }

  SW.on('state', (s) => {
    if (!M.active) return;
    if (s === 'caught') M.fail(SW.T('The Harbor Patrol caught you'));
    else if (s === 'down') M.fail(SW.T('You were knocked out'));
  });

  SW.system({
    name: 'mission', order: 60,
    init() {
      root = new THREE.Group(); root.name = 'missions'; SW.R.scene.add(root);
      materials(); geometry();
      beacon = new THREE.Mesh(colGeo, matCol); beacon.renderOrder = 2; beacon.visible = false; root.add(beacon);
      beaconRing = new THREE.Mesh(ringGeo, matRing); beaconRing.position.y = 0.07; beaconRing.renderOrder = 1; beaconRing.visible = false; root.add(beaconRing);
      dirty = true; layout(); disarmAll();
    },
    reset() {
      if (M.active) { const d = M.active; teardown(d); }
      M.phase = ''; suppress(false); hidePrompt();
      dirty = true; layout(); disarmAll();
    },
    step(dt) {
      const def = M.active;
      if (!def) { if (dirty) layout(); checkStarts(dt); return; }
      const ctx = M.ctx; ctx.time += dt;
      for (let i = 0; i < timers.length; i++) { const t = timers[i]; if (t.done) continue; t.left -= dt; if (t.left <= 0) { t.left = 0; t.done = true; } }
      if (def.step) { try { def.step(dt, ctx); } catch (e) { report(def, e); finish(def, 'fail', SW.T('Something went wrong')); } }
      if (dirty && !M.active) layout();
    },
    frame(dt) {
      if (!root) return;
      if (dirty) layout();
      spin += dt;
      const show = !M.active;
      for (let k = 0; k < pool.length; k++) {
        const m = pool[k]; m.g.visible = show && !!m.def;
        if (m.g.visible) { m.chev.rotation.y = spin * T.chevronSpin; m.chev.position.y = T.chevronY + Math.sin(spin * 1.6 + k) * 0.35; }
      }
      const o = M.objective, on = !!(M.active && o && o.x != null);
      beacon.visible = beaconRing.visible = on;
      if (on) {
        const r = o.r || 6, cr = Math.min(r, 6) * 0.45;
        beacon.position.set(o.x, 0, o.z); beacon.scale.set(cr, T.beaconH, cr);
        beaconRing.position.set(o.x, 0.07, o.z); beaconRing.scale.set(r, 1, r);
      }
    }
  });
})();
