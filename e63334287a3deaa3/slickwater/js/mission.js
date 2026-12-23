/* Slickwater: the mission runner. Missions are data plus three functions (missions/*.js register them):
     SW.missions.register({ id, title, giver, brief, start: placeName or { x, z }, requires: id, [ids] or null, reward,
                            again: what a replay pays (without it, half the reward), medals: [gold, silver, bronze] times in s (or noMedal: why there is none), hot: true if it can be played hot, 
                            no: its place in the Jobs list, repeat: true for a job that never runs out,
                            setup(ctx), step(dt, ctx), cleanup(ctx), on: { eventName(ctx, a, b, c) } })
   A mission is started from its marker in the world: a coral ring on the ground with a turning chevron above it.
   The player stops inside the ring (on foot or in a car, slower than T.startSpeed) for T.startHold seconds.
   While one is active, its step runs every fixed step and its objective is drawn as a translucent coral beacon.

   ctx (one per run):
     ctx.objective(text, x, z, r)  set the objective (x = null for one with no place, like "Lose the Harbor Patrol")
     ctx.done(extra)               finish; extra $ (a bonus) is added to def.reward, or { pay, bonus } to replace the reward,
                                   or { share, bonus, note }: that share of the reward (a replay still halves it), and a line for the result card
     ctx.gauge(label, v, bad)      a bar under the objective, v 0..1 (bad: 1 when full is trouble); gauge(null) takes it away
     ctx.hold(label, x, z, r, s)   true once the player has stood still in the circle, on foot, for s seconds; shows as the
                                   gauge. For locks and for lifting things: no extra key, no extra touch button
     ctx.actor(o), ctx.guard(o), ctx.thing(kind, x, y, z)   from actors.js, taken away again at the end
     ctx.gate(shut)                the side gate of the impound yard; shut again at the end
     ctx.patrol(n)                 somebody has called it in: heat goes up to at least n where the player is
     ctx.patrol(n, x, z)           the same, but all they were told is the car and that it was at x, z: they comb the streets round there
     ctx.own(fn)                   run fn at the end, however the run ends
     ctx.fail(why)                 fail; the marker comes back at once, no other penalty
     ctx.spawnCar(type, x, z, yaw, opts)   a car removed at cleanup unless the player is in it (null without vehicles)
     ctx.say(who, line)            a short line of dialogue (SW.hud.say, else a toast)
     ctx.timer(secs, quiet)        { left, total, done, held, add(s), set(s) } counted down by the runner unless held. The HUD shows it in the
                                   objective plate (SW.mission.clock) unless quiet is true
     ctx.at(x, z, r)               the player (on foot or in a car) is within r of the point
     ctx.inCar(veh)                the player is driving veh;  ctx.speed() the player's speed in m/s
     ctx.scripted(fn)              runs fn with crimes not counting (SW.heat.suppress around it)
     ctx.suppress(on)              the same, held until turned off; the runner always turns it off at the end
     ctx.state                     the mission's own variables;  ctx.time  seconds since start
     ctx.phase(name)               set (or with no argument read) the phase; tests follow SW.mission.phase
   Events: mission:start (def), mission:objective (def, objective), mission:phase (def, name), mission:say (who, line),
   mission:done (def, { reward (the bonus included), bonus, time, best (true for a new best time), bestTime, replay, hot, note }), mission:fail (def, why), cash (amount, total).
   A finished job can be played again from the Jobs list (SW.mission.replay): it pays half its reward (T.replayPay; `again` for the two burglaries) plus any
   bonus, or all of it on a hot run (replay(id, true), jobs with hot: true), so replays are for the time and new jobs for the money. When two jobs start at one place only the first shows. */
(function () {
  'use strict';
  const SW = window.SW;
  const T = SW.TUNING.mission = { startR: 4, startSpeed: 2, startHold: 0.7, rearm: 2, chevronY: 7, chevronSpin: 0.9, beaconH: 90, beaconOpacity: 0.4, ringOpacity: 0.85, replayPay: 0.5, hotLevel: 2, hotTip: 1, holdV: 0.35, goldPay: 0.25 };
  // startR m (ring radius), startSpeed m/s, startHold s stopped in the ring, rearm m outside the ring before it can start again,
  // chevronY m, chevronSpin rad/s, beaconH m, opacities 0..1, replayPay share of the reward, hotLevel the heat a hot run starts with, hotTip s the caller can still see the player, holdV m/s that still counts as standing still, goldPay share of the reward the first gold time on a job pays

  const defs = [], byId = {};
  const MS = SW.missions = { list: defs, register: null, get: (id) => byId[id] || null };
  const M = SW.mission = { active: null, objective: null, phase: '', list: defs, start: null, fail: null, abandon: null, available: null, ctx: null,
    clock: null, gauge: null, replay: null, replaying: false, hot: false, status: null, lost: null, known: null, retry: null };      // clock: the running timer the HUD shows, or null; gauge: { label, v, bad } or null; lost: { id, hot } of the job a catch or a knockout ended, for the "Try again" on that card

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
  function canStart(def) { return !def.requires || (Array.isArray(def.requires) ? def.requires.every(doneId) : doneId(def.requires)); }

  // ---- event forwarding: a def's on handlers run only while it is the active mission (there is no SW.off)
  const hooked = {};
  function hook(name) {
    if (hooked[name]) return; hooked[name] = true;
    SW.on(name, (a, b, c) => { const d = M.active; if (d && d.on && d.on[name] && M.ctx) { try { d.on[name](M.ctx, a, b, c); } catch (e) { report(d, e); } } });
  }
  MS.register = (def) => {
    if (!def || !def.id || byId[def.id]) return null;
    def.requires = def.requires || null; def.reward = def.reward || 0;
    defs.push(def); byId[def.id] = def; defs.sort((a, b) => (a.no || 50) - (b.no || 50));      // no: the place in the Jobs list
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
  let cars = [], timers = [], ends = [], errored = false, holdKey = '', holdT = 0;
  const gauge = { label: '', v: 0, bad: 0 }, tried = {};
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
      own(fn) { ends.push(fn); },
      gauge(label, v, bad) { if (label == null) { M.gauge = null; return; } gauge.label = label; gauge.v = SW.sat(v); gauge.bad = bad ? 1 : 0; M.gauge = gauge; },
      hold(label, x, z, r, secs) {
        const key = Math.round(x * 10) + ',' + Math.round(z * 10), p = P(), still = !!p && p.mode === 'foot' && !p.tumbling && playerSpeed() < T.holdV && ctx.at(x, z, r);
        if (holdKey !== key) { holdKey = key; holdT = 0; }
        holdT = still ? holdT + SW.TUNING.step : Math.max(0, holdT - 2 * SW.TUNING.step);
        ctx.gauge(label, holdT / secs, 0); if (holdT < secs) return false;
        holdKey = ''; holdT = 0; return true;
      },
      actor(o) { const A = SW.actors; if (!A) return null; const a = A.add(o); ends.push(() => A.remove(a)); return a; },
      guard(o) { const A = SW.actors; if (!A) return null; const a = A.guard(o); ends.push(() => A.remove(a)); return a; },
      thing(kind, x, y, z) { const A = SW.actors; if (!A) return null; const t = A.thing(kind, x, y, z); ends.push(() => A.drop(t)); return t; },
      gate(shut) { const g = SW.actors && SW.actors.setGate; if (!g) return; g(!!shut); if (!shut) ends.push(() => g(true)); },
      patrol(n, x, z) { const H = SW.heat, p = playerXZ(), said = x !== undefined; if (H && H.add && p && (H.level | 0) < n) H.add(n - (H.level | 0), said ? x : p.x, said ? z : p.z, said); },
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
      timer(secs, quiet) { const t = { total: secs, left: secs, done: false, held: false, quiet: !!quiet, add(s) { this.left += s; this.total += s; if (this.left > 0) this.done = false; }, set(s) { this.left = this.total = s; this.done = false; } }; timers.push(t); if (!quiet) M.clock = t; return t; },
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
    for (let i = 0; i < ends.length; i++) { try { ends[i](); } catch (e) { report(def, e); } }
    cars = []; timers = []; ends = []; M.clock = null; M.gauge = null; holdKey = ''; holdT = 0;
    suppress(false);
    M.active = null; M.ctx = null; M.objective = null;
    dirty = true; disarmAll();
  }
  function finish(def, kind, arg) {
    if (M.active !== def) return;
    const ctx = M.ctx, time = Math.round((ctx ? ctx.time : 0) * 10) / 10;
    if (kind === 'done') {
      const own = arg && typeof arg === 'object', bonus = (own ? arg.bonus : arg) | 0, base = own && arg.share == null ? arg.pay | 0 : (M.replaying && !M.hot ? M.againPay(def) : def.reward | 0) * (own ? arg.share : 1);
      const reward = Math.round(base) + bonus, again = M.replaying, hot = M.hot;
      quiet = 6; teardown(def); M.phase = 'done'; M.replaying = M.hot = false; delete SW.save.left;
      const cool = M.best(def), hots = M.best(def, true), was = hot ? hots : cool, best = was ? Math.min(was, time) : time;
      const prize = !hot && M.medal(def, time) === 3 && !paid(def) ? M.prize(def) : 0, sum = reward + prize; if (prize) pay(def);
      const rec = SW.save.missions[def.id] = { done: true, best: hot ? cool : best }, h = hot ? best : hots; if (h) rec.hot = h;      // hot: the best time of a hot run, there only once one has been finished
      SW.save.cash = (SW.save.cash | 0) + sum;
      const p = P(); if (p) p.cash = (p.cash | 0) + sum;
      SW.store();
      SW.emit('mission:done', def, { reward: reward, bonus: bonus, time: time, best: was > 0 && time < was, bestTime: best, replay: again, hot: hot, medal: hot ? 0 : M.medal(def, time), prize: prize, note: (own && arg.note) || '' });
      SW.emit('cash', sum, p ? p.cash : SW.save.cash);
      if (SW.hud && SW.hud.banner) SW.hud.banner(SW.T('{t} done', { t: def.title }), '+$' + sum);
    } else {
      M.lost = SW.state === 'caught' || SW.state === 'down' ? { id: def.id, hot: M.hot } : null;
      teardown(def); M.phase = 'failed'; tried[def.id] = 1; M.replaying = M.hot = false; leave(null);
      SW.emit('mission:fail', def, arg);
      if (SW.hud && SW.hud.banner) SW.hud.banner(SW.T('Mission failed'), arg);
    }
  }

  const leave = (o) => { if (!o && !SW.save.left) return; if (o) SW.save.left = o; else delete SW.save.left; SW.store(); };
  SW.on('game:start', () => leave(null));      // offered once: the title has said so (hud.js)
  M.start = (id) => {
    const def = byId[id];
    if (!def || M.active || !canStart(def)) return false;
    errored = false; cars = []; timers = []; ends = []; M.clock = null; M.gauge = null; holdKey = ''; holdT = 0; suppress(false);
    M.active = def; M.objective = null; M.phase = 'setup';
    const ctx = M.ctx = makeCtx(def);
    hidePrompt(); hush();
    SW.emit('mission:start', def);
    if (SW.hud && SW.hud.banner) SW.hud.banner(def.title, def.giver ? SW.T('for {g}', { g: def.giver }) : '');
    if (def.brief) ctx.say(def.giver || '', SW.T(def.brief));
    if (def.setup) { try { def.setup(ctx); } catch (e) { report(def, e); if (M.active === def) finish(def, 'fail', SW.T('Something went wrong')); return false; } }
    if (M.active === def) leave({ id: def.id, hot: M.hot });
    return M.active === def || M.phase === 'done';
  };
  M.fail = (why) => { if (M.active) finish(M.active, 'fail', why || SW.T('Mission failed')); };
  /* A job again, from the Jobs list: a finished one (half pay), or one that went wrong (full pay). Whatever is going on stops, the heat is dropped, and the player stands at the
     start of the job with their own car (if they have one) beside them. */
  M.replay = (id, hot) => {
    const def = byId[id]; return (hot ? M.canHot(def) : M.canReplay(def)) && begin(def, hot);
  };
  /* The job that was being played when the player was caught or knocked out, or when the page was closed (o: { id, hot }), from its start: any job, car
     orders and jobs never finished too. M.known: its def if it can still be started. */
  M.known = (o) => { const def = o && byId[o.id]; return def && canStart(def) && startPoint(def) ? def : null; };
  M.retry = (o) => { const def = M.known(o); return !!def && begin(def, !!o.hot && M.canHot(def)); };
  function begin(def, hot) {
    const id = def.id, p = P(); if (SW.state !== 'play' || !p) return false;
    if (M.active) { teardown(M.active); M.replaying = M.hot = false; }
    if (SW.heat && SW.heat.clear) SW.heat.clear();
    const sp = startPoint(def), site = (SW.sites && typeof def.start === 'string' && SW.sites[def.start]) || null, st = (site && site.stand) || { x: sp.x, z: sp.z, yaw: 0 };
    if (p.place) p.place(st.x, st.z, st.yaw); if (typeof p.health === 'number') p.health = SW.TUNING.player.health;
    if (SW.garage && site && site.car) SW.garage.bring(site.car.x, site.car.z, site.car.yaw);
    M.replaying = doneId(id); M.hot = !!hot; if (!M.start(id)) { M.replaying = M.hot = false; return false; }
    if (hot && M.active === def && SW.heat && SW.heat.add) { SW.heat.easy = 0; const at = playerXZ(); SW.heat.add(T.hotLevel, at.x, at.z, T.hotTip); if (SW.hud && SW.hud.toast) SW.hud.toast(SW.T('Hot run: the Patrol is looking for you already'), 5); }
    return true;
  }
  /* What playing a finished job again pays, without its bonus: half its reward, or `again` where a job names its own (the two burglaries, which would
     otherwise pay far more for the time they take than anything else). */
  M.againPay = (def) => (def.again == null ? Math.round((def.reward | 0) * T.replayPay) : def.again);
  /* A hot run: a finished job again with the Patrol looking for the player from the first second (as if somebody had phoned it in: they know the area,
     not the car), for the full pay and a best time of its own. Only jobs marked
     hot: true, where a chase at the start makes sense (DESIGN.md says why the others are not). Shaking them off early is fair play: the run stays hot. */
  M.canHot = (def) => !!def && !!def.hot && doneId(def.id);
  M.best = (def, hot) => { const r = SW.save.missions[def.id], t = r && r[hot ? 'hot' : 'best']; return typeof t === 'number' && isFinite(t) && t > 0 ? t : 0; };
  /* Medals: on the time of an ordinary run, first or replayed; a hot run has a best time of its own and earns none. The best time decides which one a job
     shows, so nothing about medals is saved but SW.save.gold[id]: its first gold has paid its prize. The flag, the time and the cash are one write,
     so no reload and no second tab can keep the money without the flag. */
  M.medal = (def, time) => { const m = def.medals; if (!m || !(time > 0)) return 0; return time <= m[0] ? 3 : time <= m[1] ? 2 : time <= m[2] ? 1 : 0; };
  M.held = (def) => (doneId(def.id) ? M.medal(def, M.best(def)) : 0);
  M.prize = (def) => (def.medals ? Math.round((def.reward | 0) * T.goldPay / 5) * 5 : 0);
  /* The next medal up from the best time: { medal, time, prize } (prize only while it is still to be paid), or null. */
  M.next = (def) => { const h = M.held(def); return !def.medals || h === 3 ? null : { medal: h + 1, time: def.medals[2 - h], prize: h === 2 && !paid(def) ? M.prize(def) : 0 }; };
  function paid(def) { return !!SW.save.gold && Object.prototype.hasOwnProperty.call(SW.save.gold, def.id); }
  function pay(def) { if (!SW.save.gold) SW.save.gold = {}; SW.save.gold[def.id] = 1; }
  /* Gold times from before there were medals: paid once, together, at the first quiet moment. */
  function mend() { const G = SW.save.gold; if (!G || !G['?']) return; delete G['?']; defs.forEach((d) => { if (M.held(d) === 3) pay(d); }); }      // a damaged list (core.js): never pay twice
  let owed = true, quiet = 1.5;
  function settle(dt) {
    if (!owed || (quiet -= dt) > 0) return; owed = false;
    const L = defs.filter((d) => M.held(d) === 3 && !paid(d)); if (!L.length) return;
    let sum = 0; L.forEach((d) => { pay(d); sum += M.prize(d); }); const p = P(); SW.save.cash = (SW.save.cash | 0) + sum; if (p) p.cash = (p.cash | 0) + sum; SW.store();
    SW.emit('cash', sum, p ? p.cash : SW.save.cash);
    if (SW.hud && SW.hud.toast) SW.hud.toast(L.length > 1 ? SW.T('You already had {n} gold times. Their prizes, paid once: ${c}', { n: L.length, c: sum }) : SW.T('You already had a gold time on {t}. Its prize, paid once: ${c}', { t: SW.T(L[0].title), c: sum }), 8);
  }
  /* Done before, tried and failed since the page was opened, or going on now (that starts it over). */
  M.canReplay = (def) => !!def && !def.repeat && canStart(def) && (doneId(def.id) || !!tried[def.id] || M.active === def);
  /* What the Jobs list shows for a job: 'done', 'open', or 'locked'; repeat jobs are 'open' for good. */
  M.status = (def) => (doneId(def.id) && !def.repeat ? 'done' : canStart(def) ? 'open' : 'locked');
  M.missing = (def) => (def.requires ? [].concat(def.requires).filter((id) => !doneId(id)).map((id) => (byId[id] ? byId[id].title : id)) : []);
  const hush = () => { if (SW.hud && SW.hud.hush) SW.hud.hush(); };       // drops what the last job still had to say
  M.abandon = () => { if (!M.active) return; hush(); finish(M.active, 'fail', SW.T('Mission abandoned')); };
  let avail = [], dirty = true;
  M.available = () => { refresh(); return avail.slice(); };
  function refresh() {
    if (!dirty) return; dirty = false; avail.length = 0;
    if (M.active) return;
    for (let i = 0; i < defs.length; i++) {
      const d = defs[i], s = startPoint(d); if ((doneId(d.id) && !d.repeat) || !canStart(d) || !s) continue;
      let taken = false; for (let k = 0; k < avail.length; k++) { const o = startPoint(avail[k]); if (SW.dist2(o.x, o.z, s.x, s.z) < 1) taken = true; }
      if (!taken) avail.push(d);
    }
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
      const g = new THREE.Group(), ring = new THREE.Object3D(), chev = new THREE.Object3D();
      ring.position.y = 0.06; ring.scale.set(T.startR, 1, T.startR); ring.renderOrder = 1;
      chev.position.y = T.chevronY; chev.scale.setScalar(1.4);
      g.add(ring); g.add(chev); g.visible = false; root.add(g);
      pool.push({ g: g, ring: ring, chev: chev, def: null, armed: false, hold: 0, inside: false });
    }
    return pool[k];
  }
  /* However many start markers there are, their rings are one draw call and their chevrons another. */
  const all = [];
  function drawMarkers() {
    if (!all.length) for (const q of [[ringGeo, matRing, 'ring'], [chevGeo, matChev, 'chev']]) { const o = new THREE.InstancedMesh(q[0], q[1], 16); o.frustumCulled = false; o.renderOrder = q[2] === 'ring' ? 1 : 0; o.userData.part = q[2]; root.add(o); all.push(o); }
    for (const o of all) { let n = 0; for (let k = 0; k < pool.length && n < 16; k++) { const m = pool[k]; if (!m.g.visible) continue; m.g.updateMatrixWorld(true); o.setMatrixAt(n++, m[o.userData.part].matrixWorld); } o.count = n; o.visible = n > 0; if (n) o.instanceMatrix.needsUpdate = true; }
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
    if (inAny) setPrompt(SW.T(tried[inAny.def.id] ? 'Stop here to try {t} again' : 'Stop here to start {t}', { t: SW.T(inAny.def.title) })); else hidePrompt();
  }

  SW.on('state', (s) => {
    if (s === 'caught' || s === 'down') M.lost = null;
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
      dirty = true; layout(); disarmAll(); mend();
    },
    reset() {
      if (M.active) { const d = M.active; teardown(d); }
      M.phase = ''; M.replaying = M.hot = false; suppress(false); hidePrompt(); owed = true; quiet = 1.5;
      dirty = true; layout(); disarmAll();
    },
    step(dt) {
      const def = M.active;
      if (!def) { if (dirty) layout(); settle(dt); checkStarts(dt); return; }
      const ctx = M.ctx; ctx.time += dt;
      for (let i = 0; i < timers.length; i++) { const t = timers[i]; if (t.done || t.held) continue; t.left -= dt; if (t.left <= 0) { t.left = 0; t.done = true; } }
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
      drawMarkers();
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
