/* WWII: Frontline: three jobs a soldier of theirs can have in the campaign (December 2026), each with a tell to learn and an
   answer to it. Nobody hits harder and there are no more men than before: they are given to men who come anyway.
     officer    the man in the pale peaked cap with a radio on his back (their only cap). Stays behind the others and blows a whistle;
                each time, one rifleman near him breaks cover and comes at you. Bring him down and everyone within 30 m
                loses heart for a few seconds: they duck and do not shoot.
     grenadier  the man in the gas mask with the big pack (their only gas mask). In the campaign nobody else throws. He stands up
                and holds the grenade over his head for a second first: hit him then and he drops it at his own feet. After that second he
                throws, also at a man he can see, or puts it away if he cannot reach him.
     runner     where a mission calls for help the first time you are seen, one man now has to run and fetch it (MO.jobs.run).
                He does not shoot, and a red mark shows him. Stop him and that help never comes.
   Which missions have which: MIX. Warzone does not load this file, and enemy.js works without it. */
(function () {
  'use strict';
  const MO = window.MO, JB = MO.jobs = {}, T = (s, o) => MO.T(s, o);
  const MIX = { nightdrop: { nade: 4 }, bridge: { nade: 5, officer: 3 }, railyard: { officer: 2 }, clocktower: { nade: 4, officer: 3 },
    battery: { nade: 5 }, crossroads: { nade: 4, officer: 3 }, chateau: { officer: 2 }, radiomast: { nade: 4, officer: 3 } };      // one in how many: of the riflemen, of the men with submachine guns
  const CAP = 0, GAS = 1;      // gear.js KITS: s[0], r[1]
  const N = JB.N = { every: [8, 5], rush: 5, heart: 30, daze: 4.5, wind: 1.0, again: 5, late: 45 };
  let n = { r: 0, s: 0 }, told = {}, run = null, el = null;
  const say = (k, text) => { if (told[k]) return; told[k] = 1; MO.hud.msg(T(text)); };
  /* the runner's mark: where it is on the HUD and how wide, or null, so that hud.js prints no goal over it */
  JB.mark = null; const hide = () => { JB.mark = null; if (el) el.style.display = 'none'; };
  JB.reset = () => { n = { r: 0, s: 0 }; run = null; hide(); };
  JB.fresh = () => { told = {}; JB.reset(); };
  const mix = () => { const d = MO.missions && MO.missions.current; return (d && MIX[d.id]) || {}; };
  const alive = (job) => MO.enemies.list.filter((s) => s.alive && s.job === job).length;

  /* a new man: his job, and the kit that goes with it (enemy.js, before and after his figure is made) */
  JB.give = (s, o) => {
    if (s.kind !== 'r' && s.kind !== 's') return; const X = mix(), free = !s.mg && !o.plain && !o.actor && !o.focus && o.perch === undefined; s.nade = 0;
    if (free) { const k = ++n[s.kind], e = s.kind === 'r' ? X.nade : X.officer;
      if (e && k % e === (e >> 1) && alive(s.kind === 'r' ? 'nade' : 'officer') < (s.kind === 'r' ? 2 : 1)) s.job = s.kind === 'r' ? 'nade' : 'officer'; }
    if (s.job === 'nade') s.nade = 2; if (s.job === 'officer') s.whistleT = 3 + Math.random() * 3;
    if (MO.gear.force) return;      // (a test chose the kit)
    MO.gear.force = s.kind === 'r' ? { r: s.job ? GAS : [0, 2, 3][(Math.random() * 3) | 0] } : { s: s.job ? CAP : 1 }; s.forced = true;
  };
  JB.given = (s) => { if (s.forced) { MO.gear.force = null; s.forced = false; } if (s.job === 'officer') JB.cap(s); };
  /* his peaked cap, over the soft one: wide and pale, so it reads at 30 m at night where a helmet is a dark dot */
  let capG = null, capM = null;
  JB.cap = (s) => {
    if (!capG) { capM = [0x9a9c8c, 0x23241f].map((c, i) => new THREE.MeshStandardMaterial({ color: c, roughness: i ? 0.35 : 0.9, emissive: c, emissiveIntensity: i ? 0 : 0.05 }));
      const top = new THREE.CylinderGeometry(0.168, 0.122, 0.065, 20), band = new THREE.CylinderGeometry(0.124, 0.12, 0.045, 20), peak = new THREE.CylinderGeometry(0.13, 0.13, 0.008, 20, 1, false, -1.05, 2.1);
      top.scale(0.94, 1, 1.08); top.rotateX(-0.12); top.translate(0, 0.055, 0.005); peak.scale(0.95, 1, 1.45); peak.rotateX(0.3); peak.translate(0, -0.03, 0.012); capG = [[top, 0], [band, 1], [peak, 1]]; }
    const g = s.capM = new THREE.Group(); for (const [q, m] of capG) { const h = new THREE.Mesh(q, capM[m]); h.castShadow = false; g.add(h); } g.position.set(0, 0.225, 0.015); s.b.head.add(g); };

  /* every frame, after he has decided and before he walks: true when his job has decided for him (o.aim, o.run, o.face, o.crouch) */
  JB.tick = (s, dt, d, o) => {
    const P = MO.player, t = MO.time;
    if (s.runTo) { if (s.downT >= 0) return false; s.cover = null; s.mk = null; s.repath -= dt; if (!s.path || s.repath <= 0) s.goTo(s.runTo.x, s.runTo.z); o.run = true; o.aim = false; return true; }
    if (s.dazeT > t) { s.cover = null; s.path = null; s.mk = null; o.aim = false; o.crouch = true; return true; }
    /* his second is over. He was hidden from you and has thrown it already, or he can see you now: then he throws it at you. Too near, too far, a wall in the way,
       hit in the legs or another man's grenade in the air: he puts it away and fights on (until December 2026 he stood there with his arm up for as long as he saw you) */
    if (s.windT && t >= s.windT) { if (!(s.los && P.alive && s.nade > 0 && s.downT < 0 && t > MO.enemies.nadeAt && s.lob(P.pos.x, P.pos.z)) && s.windT) { s.windT = 0; s.noLosT = 0; if (s.nade > 0) MO.enemies.nadeAt = Math.max(MO.enemies.nadeAt, t + N.again); } }
    if (s.windT) { s.path = null; s.mk = null; o.aim = false; o.face = Math.atan2(s.seen.x - s.x, s.seen.z - s.z); return true; }
    if (s.state !== 'combat' || !P.alive) return false;
    if (s.rushT > t) { s.cover = null; if (d > 8 && !s.path) s.goTo(P.pos.x, P.pos.z); if (d <= 8) s.rushT = 0; }
    if (s.job === 'officer') { s.whistleT -= dt; if (s.whistleT <= 0 && MO.mission.state === 'play') { s.whistleT = N.every[0] + Math.random() * N.every[1]; const m = near(s, 25).filter((q) => q.kind === 'r' && !q.job && !q.hold && !q.runTo && q.perch === undefined && q.downT < 0)[0];
      if (m) { MO.audio && MO.audio.play('whistle', { x: s.x, y: 1.6, z: s.z, vol: 0.6 }); if (MO.tells) MO.tells.point(s); m.rushT = t + N.rush; m.cover = null; m.path = null; if (s.los) say('officer', 'Officer: he is the one in the cap'); } } }
    return false;
  };
  const near = (s, r) => MO.enemies.list.filter((q) => q !== s && q.alive && q.state === 'combat' && Math.hypot(q.x - s.x, q.z - s.z) < r).sort((a, b) => Math.hypot(a.x - s.x, a.z - s.z) - Math.hypot(b.x - s.x, b.z - s.z));

  /* the grenadier: enemy.js asks here when it would let one go. False: not yet, he is holding it up */
  JB.wind = (s) => { if (!s.windT) { s.windT = MO.time + N.wind; s.cover = null; MO.audio && MO.audio.play('nade_pin', { x: s.x, y: 1.8, z: s.z, vol: 1 }); if (s.los || MO.phys.los(s.x, 1.7, s.z, MO.player.pos.x, MO.player.pos.y + 1.5, MO.player.pos.z)) say('nade', 'Grenadier: shoot him before he throws'); return false; }
    if (MO.time < s.windT) return false; s.windT = 0; return true; };
  /* after his pose: the arm up, with the grenade in it */
  JB.posed = (s) => { const up = s.windT ? 1 : 0; s.armK = MO.damp(s.armK || 0, up, 14, 0.016); if (s.armK < 0.02) { if (s.nadeM) s.nadeM.visible = false; return; }
    if (!s.nadeM) { const g = s.nadeM = new THREE.Mesh(JB.geo || (JB.geo = new THREE.SphereGeometry(0.06, 10, 8)), JB.mat || (JB.mat = new THREE.MeshStandardMaterial({ color: 0x4a5330, emissive: 0x3a2408, roughness: 0.7 }))); g.position.set(0, -0.08, 0.02); s.b.lHa.add(g); }
    s.nadeM.visible = true; E.set(-2.85, 0, 0.12); Q.setFromEuler(E); s.b.lUp.quaternion.slerp(Q, s.armK); E.set(-0.35, 0, 0); Q.setFromEuler(E); s.b.lFo.quaternion.slerp(Q, s.armK); };
  const E = new THREE.Euler(), Q = new THREE.Quaternion();
  /* the grenade and the cap on a figure behind the loading screen (main.js), so their shader is there: until 25 December 2026 the first grenade held up
     stalled the picture for as long as it took to build, just when you had a second to shoot him */
  JB.show = (s) => { s.windT = 1; s.armK = 1; JB.posed(s); s.windT = 0; JB.cap(s); };

  /* a man is down */
  JB.fell = (s) => {
    if (s.windT) { s.windT = 0; s.nade = 0; if (s.nadeM) s.nadeM.visible = false; MO.actions.launch(s.x, s.y + 1.2, s.z, 0, 0.5, 0, 1.5, true); }
    if (s.job === 'officer') { const l = near(s, N.heart); for (const q of l) if (!q.hold && !q.runTo) { q.dazeT = MO.time + N.daze * (0.8 + Math.random() * 0.4); q.rushT = 0; q.windT = 0; } if (l.length) MO.hud.msg(T('Officer down: they have lost heart')); }
    if (run && run.s === s) stopped();
  };

  /* help has to be fetched. gates: where it comes from; then(): send it. The nearest man who can go, goes; with nobody to
     send, it comes at once, as it always did. If he cannot get there in 45 s it comes anyway. */
  JB.run = (gates, then) => {
    const P = MO.player; let best = null, bg = null, bd = 1e9;
    for (const s of MO.enemies.list) { if (!s.alive || s.hold || s.job || s.perch !== undefined || s.focus || s.downT >= 0 || Math.hypot(s.x - P.pos.x, s.z - P.pos.z) < 9) continue;
      for (const g of gates) { const l = Math.hypot(g.x - s.x, g.z - s.z); if (l < 14 || l > 75 || l >= bd) continue; bd = l; best = s; bg = g; } }
    if (!best) { then(); MO.hud.wave(T('Reinforcements')); return false; }
    best.job = 'runner'; best.nade = 0; best.runTo = { x: bg.x, z: bg.z }; best.path = null; best.cover = null; best.state = 'combat'; run = { s: best, then: then, t: 0 };
    MO.audio && MO.audio.play('whistle', { x: best.x, y: 1.6, z: best.z, vol: 0.8 }); MO.hud.msg(T('Stop the runner: he is going for help')); return true;
  };
  function stopped() { run = null; hide(); MO.hud.msg(T('Runner stopped: no help is coming')); }
  const v = new THREE.Vector3();
  JB.update = (dt) => {
    if (!run) return; const s = run.s; run.t += dt;
    if (!s.alive || MO.enemies.list.indexOf(s) < 0) { run = null; hide(); return; }
    if (s.downT >= 0) { s.runTo = null; s.job = ''; stopped(); return; }
    if (Math.hypot(s.x - s.runTo.x, s.z - s.runTo.z) < 3 || run.t > N.late) { const f = run.then; run = null; s.runTo = null; s.job = ''; hide(); f(); MO.hud.wave(T('Reinforcements')); return; }
    if (!el) { el = document.createElement('div'); el.className = 'h-mark runner'; el.innerHTML = '<b></b><i></i>'; document.getElementById('h-ping').parentNode.appendChild(el); }
    const K = MO.uiK || 1;      // (the HUD is scaled as a whole: its own pixels are K screen pixels)
    v.set(s.x, s.y + 2.1, s.z).project(MO.R.camera);
    if (v.z > 1 || Math.abs(v.x) > 1.02 || Math.abs(v.y) > 1.02) { hide(); return; }
    const w = T('Runner'), x = (v.x * 0.5 + 0.5) * MO.R.vw / K, y = (-v.y * 0.5 + 0.5) * MO.R.vh / K, tw = 21 + w.length * 9.5; el.style.display = ''; if (el.firstChild.textContent !== w) el.firstChild.textContent = w; el.style.transform = 'translate(' + x.toFixed(1) + 'px,' + (y - 30).toFixed(1) + 'px) translateX(-9px)';
    JB.mark = { x: x - 9 + tw / 2, y: y - 21, w: tw };
  };
  JB.running = () => run && run.s;
})();
