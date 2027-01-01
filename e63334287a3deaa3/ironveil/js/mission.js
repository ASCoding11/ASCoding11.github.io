/* WWII: Frontline: the mission runner. The mission file (MO.missions.current) gives the map, the targets and the script
   hooks; this runs the parts every mission shares: planting charges (stand at a target, look at it, hold E for
   2.4 s, with nothing solid between you and it; the fuse burns 6 s), the blast, checkpoints after each blast, the way out, music intensity, the heartbeat,
   death, failing, and the graded debrief. A target marked `instant` has no fuse or blast: it is done the moment the
   hold completes (cutting wires). A mission's script can also make a checkpoint itself (M.checkpoint) and end the
   mission itself (M.complete). Each new checkpoint is announced on the HUD a moment after it is made. */
(function () {
  'use strict';
  const MO = window.MO, M = MO.mission = { state: 'boot', time: 0, retries: 0, done: 0, opt: 0 }, T = MO.T;
  const HOLD = 2.4, FUSE = 6;
  let prog = 0, active = null, fuses = [], cp = null, exitOn = false, tickT = 0, introT = 0, heartT = 0, st = {}, failLine = '', cpT = 0;
  const fwd = new THREE.Vector3(), RH = {};
  const D = () => MO.missions.current;
  /* nothing solid between an eye at x, ey, z and the target, so a charge cannot be set through a wall from outside
     (you must also be standing level with it: not in the river under a charge on the bridge). What the target itself
     is made of, or is fixed to, does not count. */
  const clear = M.clear = (t, x, ey, z) => { const ty = (t.y0 || 0) + (t.k.h ? t.k.h / 2 : 0.9), dx = t.x - x, dy = ty - ey, dz = t.z - z, l = Math.hypot(dx, dy, dz);
    if (l < 0.7 || !MO.phys.ray(x, ey, z, dx / l, dy / l, dz / l, l - 0.6, RH, true)) return true;
    const b = RH.box; return !!b && (b === t.box || (t.x > b.minX - 0.05 && t.x < b.maxX + 0.05 && t.z > b.minZ - 0.05 && t.z < b.maxZ + 0.05 && ty > b.minY && ty < b.maxY)); };

  M.say = (who, text, dur) => { for (const f of MO.squad.list) if (!f.alive && who.indexOf(f.name) >= 0) return;      // a man who is down says nothing over the radio
    MO.hud.say(T(who), T(text), dur); };
  M.openExit = () => { exitOn = true; setObjective(); };
  M.exitOpen = () => exitOn;
  M.state_ = () => st;
  /* the noise of a blast: everyone in the area comes, sirens, a banner */
  M.alarm = (t) => { const P = MO.player; MO.enemies.shout(t.x, t.z, 200, P.pos.x, P.pos.z); MO.audio.play('alarm', { x: t.x + 20, y: 4, z: t.z - 20, vol: 0.8 }); MO.hud.wave(T('Reinforcements')); MO.audio.play('objective', { vol: 0.7, delay: 1.2 }); };
  M.fail = (line) => { if (M.state !== 'play' && M.state !== 'intro') return; failLine = line; MO.player.god = false; MO.player.damage(9999, MO.player.pos.x, MO.player.pos.z); };
  /* (a mark reads its target's place as it draws, so it follows a target that moves: mission 7's tanks) */
  const LATER = 24;      // m: a target whose turn has not come (t.later, its mission's say) has no marker until you are this near; it is on the map all along, and can be done early as ever
  function setObjective() {
    const o = D().objective(M), tg = MO.level.targets;
    MO.hud.objective(T('Objective'), T(exitOn ? (D().exitTitle || o.title) : o.title), o.done || 0, o.total || 0, o.count ? T(o.count) : '');
    MO.hud.setMarks(tg.map((t) => ({ get x() { return t.x; }, get z() { return t.z; }, y: t.my, label: T(t.label), opt: t.optional, get hide() { return t.planted || (t.hidden && t.hidden(M)) || (t.later && t.later(M) && Math.hypot(t.x - MO.player.pos.x, t.z - MO.player.pos.z) > LATER); } }))
      .concat([{ x: MO.level.exit.x, z: MO.level.exit.z, y: 1.8 + (MO.level.exit.y || 0), label: T(D().exitLabel || 'Exit'), exit: true, get hide() { return !exitOn; } }])
      .concat(D().marks ? D().marks(M) : []));       // a mission's own markers (a supply point)
  }
  M.objective = setObjective;
  /* the side an attack comes from while you hold a place (a mission's marks): red, and with no distance, because it is where to look and not
     somewhere to go. (Until December 2026 only the radio said it, once, and a player who missed the line was shot from behind.) */
  M.foeSide = (x, z, on) => ({ x: x, z: z, y: 5, label: T('Enemy attack'), col: '#ff7a5f', foe: true, get hide() { return !on(M.state_()); } });
  /* men down, rounds fired and rounds that hit, over the whole mission: this life's and every one before it (until December 2026 the last
     screen and the grade counted only the last life, so dying wiped out bad shooting) */
  let before = [0, 0, 0], resumed = null, sure = 0; const downs = new Set();      // sure: the men down as the last checkpoint was made. Those after it stand up again when you fall, so they are not counted twice (until 24 December 2026 they were); downs: the posts emptied since, for the few whose men stay down
  MO.on('kill', (s) => { if (s.post) { downs.add(s.post.x + ',' + s.post.z); keepDowns(); } });
  M.tally = () => ({ k: before[0] + MO.enemies.kills, s: before[1] + MO.player.shots, h: before[2] + MO.player.hits });
  /* (re)start: from the top, or from the last checkpoint */
  M.begin = (fromCp) => {
    down = false; const L = MO.level, P = MO.player, def = D(); if (MO.save.last !== def.id) { MO.save.last = def.id; MO.store(); }      // (Play again after a finish: come back to this one)
    if (fromCp && !MO.mp) { const g = M.tally(); before = [sure, g.s, g.h]; } else { before = [0, 0, 0]; sure = fell = 0; }      // (what you did before you fell counts at the end, as the time does)
    if (MO.service) MO.service.start(!fromCp ? 'top' : resumed ? 'save' : 'cp');
    if (resumed && fromCp) { before = resumed; sure = before[0]; fell = 0; } resumed = null;
    MO.enemies.clear(); MO.squad.clear(); fuses.length = 0; prog = 0; active = null; exitOn = false; M.done = 0; M.opt = 0; failLine = ''; cpT = 0;
    if (!fromCp) cp = null;
    for (const t of L.targets) { const was = !!(cp && cp.ids.indexOf(t.id) >= 0); t.planted = was;
      if (was) { if (t.optional) M.opt++; else M.done++; if (!t.destroyed) { t.k.blow(true); t.destroyed = true; } } else if (t.destroyed) { t.k.mend(); t.destroyed = false; } }
    st = cp ? Object.assign({}, cp.st) : {};
    if (!fromCp) { M.time = 0; M.retries = 0; P.reset(L.spawn); } else { P.reset(cp ? cp.pos : L.spawn); M.retries++; }
    MO.weapon.reset(); MO.actions.reset(); MO.work && MO.work.reset(); MO.climb && MO.climb.reset(); MO.hud.clock(''); MO.hud.escort('');
    for (const p of L.posts) { if (def.skipPost && def.skipPost(p, st)) continue; if (cp && L.targets.some((t) => t.planted && Math.hypot(t.x - p.x, t.z - p.z) < 16)) continue; if (Math.hypot(p.x - P.pos.x, (p.perch || 0) - P.pos.y, p.z - P.pos.z) < 14) continue; downs.delete(p.x + ',' + p.z); MO.enemies.spawn(p.k, p.x, p.z, p); }      // (skipPost: a mission leaves out the posts of parts already behind you)
    if (fromCp) for (const p of L.posts) if (downs.has(p.x + ',' + p.z) && !(def.skipPost && def.skipPost(p, st))) { sure++; before[0]++; } downs.clear();      // (he fell after the checkpoint and nobody takes his post again: he counts)
    if (def.onBegin) def.onBegin(M, st, !!cp);
    if (def.exitWhen ? def.exitWhen(M) : M.done >= L.targets.filter((t) => !t.optional).length) exitOn = true;
    setObjective(); MO.level.relight();
    MO.input.reset(); MO.R.hideWeapon = false; P.shots = P.hits = 0;
    if (fromCp) keep();      // (the retry and the time spent are kept too)
  };
  M.intro = () => { const def = D(); M.state = 'intro'; introT = 4.2; document.getElementById('i-a').textContent = T(def.title); document.getElementById('i-b').textContent = T(def.stamp);
    const s = document.getElementById('intro'); s.classList.remove('on'); void s.offsetWidth; s.classList.add('on'); MO.audio.play('mission_start', { vol: 0.8 }); MO.audio.setRain(1); MO.audio.setMusic(true);
    if (def.intro) def.intro(M); };

  /* a checkpoint: what is done so far, where to come back in, and the mission's own state */
  let fell = 0;      // how often you have fallen since the last checkpoint (a mission's cpHint: what it tells somebody who keeps falling at the same place)
  M.fell = () => fell;
  M.checkpoint = (pos) => { fell = 0; sure = M.tally().k; downs.clear(); cp = { ids: MO.level.targets.filter((q) => q.planted && q.destroyed).map((q) => q.id), pos: pos, st: Object.assign({}, st) }; cpT = 1.8; if (!MO.mp) MO.player.mend(); keep(); };      // (a moment later the HUD says so)
  /* the last checkpoint is also kept in the save (`cp`), so a reload, a closed lid or Quit does not lose the mission: the
     title then offers Continue. One is kept, whichever mission it is from; the next one made replaces it, and finishing
     that mission or resetting the story clears it. saved(): it, if it is for this mission and in one piece; resume():
     take it up again (main.js then begins from it). A mission's own state `st` must stay plain numbers, words and flags */
  let mine = '', down = false;      // mine: the checkpoint in the save as this tab last wrote or took it up; down: you have fallen and are not back in yet
  function keep() { if (MO.mp || !cp) return; const g = M.tally(); g.k = sure; MO.save.cp = { id: D().id, ids: cp.ids, pos: cp.pos, st: cp.st, time: Math.round(M.time * 10) / 10, retries: M.retries + (down ? 1 : 0), tl: Object.values(g) }; if (downs.size) MO.save.cp.dn = [...downs]; mine = JSON.stringify(MO.save.cp); MO.store(); }      // (a retry more while you are down: your own charge makes its checkpoint after you fall)
  /* a fall is kept at once, as Try again would keep it, so that Quit and Continue do not undo it; but another tab that has gone further meanwhile, or finished, keeps its own */
  function keepFall() { if (MO.mp || !cp) return; MO.store(); if (JSON.stringify(MO.save.cp) === mine) keep(); }
  /* the posts emptied since the checkpoint go in the save too (`dn`), and nothing else does: a man right beside it does not stand up again, so he has to
     count after Continue as he does after Try again. Until January 2027 closing the page lost him. A save without `dn` is from before that */
  function keepDowns() { if (MO.mp || !cp) return; MO.store(); if (JSON.stringify(MO.save.cp) !== mine) return; MO.save.cp.dn = [...downs]; mine = JSON.stringify(MO.save.cp); MO.store(); }
  M.saved = () => { const c = MO.save.cp, n = Number.isFinite, p = c && c.pos; return !MO.mp && c && c.id === D().id && Array.isArray(c.ids) && p && n(p.x) && n(p.z) && n(p.yaw) && (p.y === undefined || n(p.y)) && c.st && typeof c.st === 'object' ? c : null; };
  M.resume = () => { const c = M.saved(); if (!c) return false; mine = JSON.stringify(c); cp = { ids: c.ids.slice(), pos: Object.assign({}, c.pos), st: Object.assign({}, c.st) }; downs.clear(); for (const d of Array.isArray(c.dn) ? c.dn : []) downs.add(d); M.time = Math.max(0, +c.time || 0); M.retries = Math.max(0, +c.retries || 0) - 1; resumed = [0, 1, 2].map((i) => Math.max(0, Math.floor(+(Array.isArray(c.tl) ? c.tl[i] : 0)) || 0)); return true; };      // (one less: begin counts coming back in as a retry, and this is not one)
  /* a target is dealt with: count it, make a checkpoint, tell the mission */
  function finish(t) {
    const def = D(); t.k.blow(false); t.destroyed = true;
    if (t.optional) M.opt++; else M.done++;
    M.checkpoint(t.cp || { x: t.x + (t.x > 0 ? -9 : 9), z: t.z + 1, yaw: 0 });
    if (def.onBlow) def.onBlow(M, t, st);
    if (cp) { cp.st = Object.assign({}, st); keep(); }
    setObjective();
  }
  function blow(t) {
    const P = MO.player, A = MO.audio;
    MO.fx.explosion(t.x, 0.6, t.z, t.big || 1.2); A.play('explosion', { x: t.x, y: 1, z: t.z, vol: 1 });
    const d = Math.hypot(t.x - P.pos.x, t.z - P.pos.z); if (d < 7.5) P.damage(130 * (1 - d / 7.5), t.x, t.z, 'blast');
    for (const s of MO.enemies.list) { const ds = Math.hypot(s.x - t.x, s.z - t.z); if (s.alive && ds < 5) s.hit(200, false, s.x - t.x, s.z - t.z, false, { x: t.x, y: 0.6, z: t.z, f: 5 + 4 * (1 - ds / 5), kind: 'blast' }); }
    finish(t);
  }
  M.update = (dt) => {
    const P = MO.player, L = MO.level, I = MO.input, A = MO.audio, def = D();
    if (M.state === 'intro') { introT -= dt; if (introT <= 0) { M.state = 'play'; document.getElementById('intro').classList.remove('on'); } }
    if (M.state !== 'play' && M.state !== 'intro') return;
    M.time += dt;
    if (cpT > 0) { cpT -= dt; if (cpT <= 0 && P.alive) MO.hud.msg(T('Checkpoint')); }
    // --- planting
    let near = null, best = 2.6; P.forward(fwd);
    for (const t of L.targets) { if (t.planted || (t.locked && t.locked(M))) continue; const dx = t.x - P.pos.x, dz = t.z - P.pos.z, d = Math.hypot(dx, dz); if (d < (t.reach || best) && (d < 1.1 || (dx * fwd.x + dz * fwd.z) / d > 0.45) && Math.abs(P.pos.y - (t.y0 || 0)) < 0.3 && clear(t, P.pos.x, P.pos.y + P.eye, P.pos.z)) { best = d; near = t; } }
    if (near !== active) { active = near; prog = 0; }
    M.workT = active && P.alive && I.use ? active : null; M.workDone = false;      // (work.js: what the hands are doing)
    if (active && P.alive) {
      if (I.use) { prog += dt / HOLD; tickT -= dt; if (tickT <= 0) { tickT = 0.16; A.play('plant_tick', { vol: 0.6 }); } } else prog = Math.max(0, prog - dt * 1.6);
      MO.hud.prompt(T(active.verb || 'Hold to plant the charge'), MO.sat(prog)); M.workK = MO.sat(prog);
      if (prog >= 1) { const t = active; t.planted = true; prog = 0; active = null; M.workT = null; M.workDone = true; A.play('plant_done', { vol: 0.9 });
        if (t.instant) { if (t.doneMsg) MO.hud.msg(T(t.doneMsg)); finish(t); }
        else { fuses.push({ t: t, f: t.fuse || FUSE }); A.play('fuse', { x: t.x, y: 1, z: t.z }); MO.hud.msg(T('Charge set. Get clear!')); setObjective(); } }
    } else MO.hud.prompt('', 0);
    // --- fuses
    let ft = 0;
    for (let i = fuses.length - 1; i >= 0; i--) { const f = fuses[i]; f.f -= dt; ft = Math.max(ft, f.f); if (f.f <= 0) { fuses.splice(i, 1); blow(f.t); } }
    MO.hud.fuse(ft);
    if (def.update) def.update(M, dt, st);
    if (def.ambient) def.ambient(M, dt, st);
    // --- the way out
    if (exitOn && !def.exitHold && P.alive && Math.hypot(L.exit.x - P.pos.x, L.exit.z - P.pos.z) < 2.8) M.complete();      // exitHold: the mission's script ends it (a place to hold)
    // --- mood: music follows the fight; a heartbeat when badly hurt
    A.setIntensity(MO.enemies.inCombat > 0 ? MO.clamp(0.45 + MO.enemies.inCombat * 0.14, 0, 1) : MO.enemies.alerted ? 0.3 : 0.12);
    if (P.alive && P.hp < 40) { heartT -= dt; if (heartT <= 0) { heartT = 0.75; A.play('heartbeat', { vol: 0.8 }); } }
  };
  M.complete = () => {
    if (M.state === 'done') return; M.state = 'done'; const def = D(), tl = M.tally(), acc = tl.s ? tl.h / tl.s : 0, par = def.par || [300, 450];
    const pts = (M.time < par[0] ? 2 : M.time < par[1] ? 1 : 0) + (acc >= 0.45 ? 2 : acc >= 0.28 ? 1 : 0) + (M.retries === 0 ? 1 : 0);
    const grade = ['Ragged', 'Loud', 'Steady', 'Clean', 'Sharp', 'Textbook'][pts];
    const sv = MO.save.missions[def.id] || {}; sv.done = true; sv.best = Math.max(sv.best || 0, pts); sv.time = sv.time ? Math.min(sv.time, Math.round(M.time)) : Math.round(M.time); MO.save.missions[def.id] = sv; delete MO.save.last; if (MO.save.cp && MO.save.cp.id === def.id) delete MO.save.cp; MO.store();      // (finished: next time, open on the next one not yet beaten)
    if (MO.service) { MO.service.finish(pts, acc); MO.service.results(document.getElementById('rc-done')); }
    const $ = (id) => document.getElementById(id), mm = Math.floor(M.time / 60), ss = Math.floor(M.time % 60);
    $('g-line').textContent = T(def.doneLine); $('g-grade').textContent = T(grade);
    $('g-of').textContent = T('Grade {n} of 6', { n: pts + 1 }) + (pts < 5 ? '. ' + T('For the top grade: under {t}, {a}% accuracy or better, and no retries.', { t: Math.floor(par[0] / 60) + ':' + String(par[0] % 60).padStart(2, '0'), a: 45 }) : '');
     $('g-l1').textContent = T('Time'); $('g-time').textContent = mm + ':' + (ss < 10 ? '0' : '') + ss; $('g-l2').textContent = T('Accuracy'); $('g-acc').textContent = Math.round(acc * 100) + '%';
    $('g-l3').textContent = T('Enemies down'); $('g-kills').textContent = tl.k; $('g-l4').textContent = T('Retries'); $('g-tries').textContent = M.retries;
    const next = MO.missions.list.find((d) => d.num === def.num + 1); $('b-next').hidden = !next; if (next) $('b-next').textContent = T('Next: {t}', { t: T(next.title) });
    MO.audio.play('mission_done', { vol: 0.9 }); MO.audio.setIntensity(0); MO.emit('state', 'done');
  };
  /* what killed you, first on the death screen (23 December 2026; before it said only where you come back in) */
  const BY = { r: 'A rifleman shot you from {d} m away, {w}.', s: 'A man with a submachine gun shot you from {d} m away, {w}.', mg: 'The machine gun got you, from {d} m away, {w}.', nade: 'A grenade got you.', own: 'Your own grenade got you.', blast: 'You were too close to the blast.',
    tank: 'A tank shell got you.', tankmg: 'The tank\'s machine gun got you, from {d} m away, {w}.', crush: 'The tank ran you down.', mortar: 'A mortar bomb got you.', shell: 'A shell came down too close to you.' };
  const killer = () => { const P = MO.player, b = P.by; return b && BY[b.how] ? T(BY[b.how], { d: Math.max(1, Math.round(Math.hypot(b.x - P.pos.x, b.z - P.pos.z))), w: T(P.sideOf(b.x, b.z)) }) + ' ' : ''; };      // (and from which side, as you were facing: where to look when you come back in)
  MO.on('dead', () => { if (MO.mp || (M.state !== 'play' && M.state !== 'intro')) return;      // (Versus has its own: you come back in a few seconds, mp.js)
    M.state = 'dead'; down = true; keepFall(); MO.audio.play('mission_fail', { vol: 0.8 }); MO.audio.setIntensity(0);
    document.getElementById('d-head').textContent = T(failLine ? 'Mission failed' : 'Killed in action');      // (Marcel shot, or the clock run out: nobody killed you)
    const def = D(); document.getElementById('d-line').textContent = failLine ? T(failLine) + ' ' : killer();
    fell = failLine ? 0 : fell + 1; const tip = fell >= 2 && def.cpHint; document.getElementById('d-line').textContent += (tip ? T(tip) + ' ' : '') + (cp ? T(def.cpLine) : T(def.startLine));
    { const easy = !failLine && MO.settings.diff === 'regular' && (fell >= 2 || M.retries >= 2); document.getElementById('d-easy').hidden = document.getElementById('b-easy').hidden = !easy; }      // (the second time at the same place, or the third in all: Recruit, one press away. Until 24 December 2026 nothing said it was there)
    setTimeout(() => { if (M.state === 'dead') MO.emit('state', 'dead'); }, 1500); });      // (only if you are still down: never put the death screen over a mission that has started again)
  M.hasCp = () => !!cp;
})();
