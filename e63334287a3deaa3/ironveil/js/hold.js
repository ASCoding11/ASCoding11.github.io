/* WWII Frontline: Crossroads: STRONGPOINTS, the second kind of match (js/mp.js and js/bots.js load before this; Warzone only).

   Three places on the map, A, B and C. A side takes one by standing in its ring with nobody of the other side there, and every few seconds each
   place it holds is worth a point. First to TH.goal, or the most when time is up. Kills count in the table and not in the score. You come back at your own
   end, as in Team Deathmatch, and the ends change over every match.
   WHERE IT TRAVELS: `round.md` is 'hold', and such a round stands at rooms/<room>/round/hold/<map> and not where the other kind does; the host's
   entry says `mp: '<map>+hold'`. So a page opened before there was a second kind never sees the match, and tells its player to reload (the words it
   already has for a map it doesn't know). New pages say `hv: 1`, so the host is told who has an old one.
   ONE PAGE KEEPS THE PLACES: the judge's (mp.js), like the score and the bots. It writes them on its own entry, `pl` = [[owner, how far], ...] (owner -1
   nobody's, 0 or 1 a side's; how far -1 to 1, side 0's end is -1) and `plc` its time, twice a second and when one changes hands. Everybody draws them from
   that, and the next judge goes on from the last he was sent. The score can't run ahead of the clock: mp.js nextStep.
   The numbers are in MO.TUNE.hold. */
(function () {
  'use strict';
  const MO = window.MO, MP = MO && MO.mp; if (!MP || !MP.forBots) return;
  const X = MP.forBots, Net = MP.net, clamp = MO.clamp, T = (s, v) => MO.T(s, v), $ = (id) => document.getElementById(id), r2 = (v) => Math.round(v * 100) / 100;
  const TH = MO.TUNE.hold, NAMES = ['A', 'B', 'C'];
  /* where they are: about as far on foot from the one end as from the other (measured from the start places: 83 and 86 m, 91 and 86, 88 and 90 at the
     crossroads; 103 and 96, 79 and 79, 111 and 111 in the hamlet), open ground with cover about it */
  const SPOTS = { crossroads: [[-36, 0], [-6, 4], [30, 0]], hamlet: [[-42, 12], [-6, -2], [30, -12]] }[X.map];
  const H = MP.hold = { r: TH.r, pts: SPOTS.map((p, i) => ({ i: i, x: p[0], z: p[1], o: -1, c: 0, n: [0, 0] })), took: 0 };
  let roundId = '', tick = 0, sentAt = 0, seenC = 0, was = [], drawnKey = '', strip = null, rings = null, marks = [];
  const on = H.on = () => { const r = X.round(); return !!(r && r.md === 'hold'); };
  H.held = (t) => H.pts.filter((p) => p.o === t).length;
  let heldAt = -1e9, howT = 0; const siege = [0, 0, 0], paid = [0, 0, 0]; H.kept = 0;      // siege: when one of theirs was last in a ring of ours that he stands in; paid: when he was last paid for holding it
  H.reset = (id) => { roundId = id || ''; for (const p of H.pts) { p.o = -1; p.c = 0; p.n = [0, 0]; } was = H.pts.map(() => -1); tick = -1; seenC = 0; H.took = H.kept = 0; siege.fill(0); paid.fill(-1e9); howT = 0; drawnKey = ''; };

  /* the start places of the two ends, so that both walk about as far to the three places: the nearer end goes without its nearest ones. (By the
     other mode's own places one end walked 6 to 14 m less, and bots starting there won 60 to 75 matches in 100.) Worked out once. */
  let even = null; H.starts = () => {
    if (even) return even; const len = (s, p) => { const q = MO.phys.path(s.x, s.z, p.x, p.z); if (!q || !q.length) return 200; let l = 0, x = s.x, z = s.z; for (const e of q) { l += Math.hypot(e.x - x, e.z - z); x = e.x; z = e.z; } return l; };
    const E = X.SP.map((L) => L.map((s) => ({ s: s, d: H.pts.reduce((a, p) => a + len(s, p), 0) / H.pts.length })).sort((a, b) => a.d - b.d)), mean = (L) => L.reduce((a, q) => a + q.d, 0) / L.length;
    for (;;) { const m = E.map(mean), t = m[0] + TH.fair[X.map] < m[1] ? 0 : 1, gap = Math.abs(m[0] + TH.fair[X.map] - m[1]); if (gap < 0.7 || E[t].length <= 14) break; E[t].shift(); }
    H.walk = E.map((L) => [L.length, Math.round(mean(L) * 10) / 10]); return (even = E.map((L) => L.map((q) => q.s)));
  };

  /* the judge: who stands where, what that does, and the points */
  function men() {
    const L = [], P = MO.player; if (MP.state === 'match' && P.alive) L.push({ tm: MP.me.tm, x: P.pos.x, y: P.pos.y, z: P.pos.z });
    for (const o of Net.others.values()) { const s = X.inMatch(o) && Net.live(o) && (o.f & 16) && o.snaps[o.snaps.length - 1]; if (s) L.push({ tm: o.tm, x: s.x, y: s.y, z: s.z }); }
    if (MP.bots) for (const b of MP.bots.list) if (b.up) L.push(b); return L;
  }
  function judge(dt) {
    const L = men(); let turned = false;
    for (const p of H.pts) { p.n = [0, 0]; if (!(p.t0 >= 0)) p.t0 = MO.time; for (const m of L) if ((m.tm === 0 || m.tm === 1) && Math.hypot(m.x - p.x, m.z - p.z) < TH.r && Math.abs(m.y) < 4) p.n[m.tm]++;
      const a = p.n[0], b = p.n[1], o = p.o; if (a || b || o >= 0) p.t0 = MO.time; if (a && b) continue;      // (both sides are in it: nothing moves until one is out)
      if (a || b) { const to = a ? -1 : 1, v = dt / TH.take * (1 + TH.more * (Math.min(a + b, 3) - 1)) * (H.held(a ? 0 : 1) ? 1 : TH.none); p.c = clamp(p.c + to * v, -1, 1); }
      else { const home = o < 0 ? 0 : o ? 1 : -1, v = dt / TH.back; p.c += clamp(home - p.c, -v, v); }
      if (p.o === 0 && p.c >= 0 || p.o === 1 && p.c <= 0) p.o = -1; if (p.c <= -0.999) p.o = 0; else if (p.c >= 0.999) p.o = 1; if (p.o !== o) { turned = true; if (o >= 0) lost[o][p.i] = MO.time; } }
    const r = X.round(), k = Math.floor((Net.now() - r.t0) / 1000 / TH.every); if (tick < 0) tick = k;      // (a judge who has just taken over begins from now)
    if (k > tick) { const n = Math.min(3, k - tick); tick = k; X.points([H.held(0) * n, H.held(1) * n]); }
    const now = performance.now(); if (turned || now - sentAt > TH.send) { sentAt = now; seenC = Math.round(Net.now()); Net.upd({ pl: H.pts.map((p) => [p.o, r2(p.c)]), plc: seenC }); }
  }
  /* the judge's word, on everybody else's page (mp.js onNode) */
  H.take = (L, t) => { if (!on() || !(t > seenC)) return; seenC = t; H.pts.forEach((p, i) => { const q = L[i]; if (!Array.isArray(q)) return; p.o = q[0] === 0 || q[0] === 1 ? q[0] : -1; p.c = clamp(+q[1] || 0, -1, 1); }); };

  /* where a bot goes when nobody is in sight (bots.js plan): to the place its side needs most, not too far; and it stays in one until it is taken */
  /* a place nobody holds and none of his side is going to is taken by the nearest of them who isn't busy taking one (place A at the hamlet stood empty for up to
     two minutes). By level (bots.js B.ways), for the side with no people in it: `alone`, never two of them to the same place;
     `pairs`, two go together; `back`, they come back for one just lost. */
  H.empty = () => H.pts.some((p) => p.o < 0 && !p.n[0] && !p.n[1]);
  /* bound for an empty place and in a fight: which way on. Round the houses, by the path grid (a straight line ran him into a wall at the hamlet). While everybody is
     in a fight nobody would be sent, so a place that has stood empty for TH.leave seconds is also taken on by the nearest of each side, as he shoots. */
  const bare = (p) => p.o < 0 && !p.n[0] && !p.n[1];
  H.pull = (b) => { let p = b.goal >= 0 && H.pts[b.goal]; if (!p || !bare(p)) { const far = (q, m) => Math.hypot(m.x - q.x, m.z - q.z); p = H.pts.find((q) => bare(q) && MO.time - q.t0 > TH.leave && !MP.bots.list.some((m) => m !== b && m.up && m.tm === b.tm && far(q, m) < far(q, b))); if (!p) return null; b.goal = p.i; }
    if (b.wayI !== p.i || !(MO.time < b.wayT)) { b.wayI = p.i; b.wayT = MO.time + 2.5; b.way = MO.phys.path(b.x, b.z, p.x, p.z) || []; } while (b.way.length > 1 && Math.hypot(b.way[0].x - b.x, b.way[0].z - b.z) < 0.6) b.way.shift();
    const q = b.way[0] || p, x = q.x - b.x, z = q.z - b.z, l = Math.hypot(x, z) || 1; return { x: x / l, z: z / l, side: b.way.length > 1 ? 0.15 : 0.5 }; };
  const lost = [[-1e9, -1e9, -1e9], [-1e9, -1e9, -1e9]];
  H.goal = (b, mates) => {
    const inside = (p, m) => Math.hypot((m || b).x - p.x, (m || b).z - p.z) < TH.r, full = (p, t) => p.o === (t === undefined ? b.tm : t) && Math.abs(p.c) > 0.98; let best = null, bs = 1e9; const behind = H.held(b.tm) < H.held(1 - b.tm);      // (the side with fewer goes for one of them together, and the other spreads out: one at a time against men who are waiting is how a match runs away)
    const Y = MP.bots.ways(b), M = mates.filter((m) => m !== b && m.up && m.tm === b.tm), busy = (m) => m.goal >= 0 && !full(H.pts[m.goal]) || H.pts.some((p) => inside(p, m) && !full(p)), to = (p) => M.filter((m) => m.goal === p.i).length;
    best = H.pts.find((p) => inside(p) && !full(p)) || null;
    if (!best) { let d0 = 1e9; for (const p of H.pts) { if (p.o >= 0 || p.n[b.tm]) continue; const d = Math.hypot(b.x - p.x, b.z - p.z), far = (m) => Math.hypot(m.x - p.x, m.z - p.z); if (d < d0 && !M.some((m) => !m.foe && (m.goal === p.i ? far(m) < d + 12 : !busy(m) && far(m) < d))) { d0 = d; best = p; } } }      // (one on his way there counts only while he is nearer and not in a fight)
    if (!best) { for (const p of H.pts) { const n = to(p); if (Y.alone && n && !full(p) && best && H.held(b.tm)) continue; let s = Math.hypot(b.x - p.x, b.z - p.z) + Math.random() * 18; if (full(p)) s += 40; else if (p.o === b.tm) s -= 25; if (Y.back && !full(p) && MO.time - lost[b.tm][p.i] < Y.back) s -= 30;
        s += Y.pairs && !full(p) ? (n === 1 ? -30 : n > 1 ? 24 * (n - 1) : 0) : n * (behind ? -14 : 24); if (s < bs) { bs = s; best = p; } } }
    b.goal = best.i; for (let i = 0; i < 8; i++) { const a = Math.random() * 6.283, r = Math.sqrt(Math.random()) * TH.r * 0.75, x = best.x + Math.cos(a) * r, z = best.z + Math.sin(a) * r; if (MO.phys.walkable(x, z)) return { x: x, z: z }; }
    return { x: best.x, z: best.z };
  };

  /* what you see: the three letters under the score, the same over the places and on the round map, and a ring on the ground */
  const side = (o) => (o < 0 ? '' : o === MP.me.tm ? 'f' : 'e'), COL = { '': [0.8, 0.77, 0.7], f: [0.16, 0.5, 1.0], e: [1.0, 0.17, 0.03] }, HEX = { '': '#cfc7b2', f: '#8cc8ff', e: '#ff9d86' };
  function build() {
    strip = document.createElement('div'); strip.id = 'mp-pl'; strip.setAttribute('data-noi18n', ''); strip.innerHTML = NAMES.map((n) => '<span><i></i><b>' + n + '</b></span>').join(''); $('hud').appendChild(strip);
    rings = H.pts.map((p) => { const g = new THREE.RingGeometry(TH.r - 0.16, TH.r, 72).rotateX(-Math.PI / 2), m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.55, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }));
      m.position.set(p.x, 0.05, p.z); m.renderOrder = 2; m.castShadow = m.receiveShadow = false; m.name = 'strongpoint'; MO.R.scene.add(m); return m; });
  }
  H.marks = () => { if (!on()) return []; marks = H.pts.map((p) => ({ x: p.x, z: p.z, y: 2.6, label: NAMES[p.i], get cls() { return side(p.o); }, get col() { return HEX[side(p.o)]; } })); return marks; };
  function draw() {
    if (!strip) build(); strip.classList.add('on'); const P = MO.player, me = MP.me.tm; let here = -1; for (const p of H.pts) if (P.alive && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < TH.r) here = p.i;
    const key = H.pts.map((p) => p.o + ':' + Math.round(p.c * 25)).join() + here + me; if (key === drawnKey) return; drawnKey = key;
    H.pts.forEach((p, i) => { const e = strip.children[i], mine = me ? p.c : -p.c; e.className = side(p.o) + (i === here ? ' in' : ''); const f = e.firstChild; f.className = mine >= 0 ? 'f' : 'e'; f.style.height = Math.round(Math.abs(p.c) * 100) + '%'; rings[i].material.color.setRGB(...COL[side(p.o)]); rings[i].visible = true; });
  }
  H.hide = () => { if (!strip) return; strip.classList.remove('on'); for (const m of rings) m.visible = false; drawnKey = ''; };
  H.update = (dt, live) => {
    const r = X.round(); if (!on() || r.st !== 'play') { H.hide(); return; } if (r.id !== roundId) H.reset(r.id);
    if (live && Net.judge()) judge(Math.min(dt, 0.5)); else tick = -1;
    H.pts.forEach((p, i) => { if (p.o === was[i]) return; const o = p.o, b = was[i]; was[i] = o; if (o < 0) return; const us = o === MP.me.tm, P = MO.player, there = us && P.alive && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < TH.r;
      if (there) { H.took++; } MO.hud.msg((there ? T('You took {p}', { p: NAMES[i] }) + '  +' + MP.record.PTS.take : '') || T(us ? 'Your side holds {p}' : 'They took {p}', { p: NAMES[i] })); if (MO.audio.ready) MO.audio.play(us ? 'objective' : 'ui_click', { vol: us ? 0.6 : 0.9 }); void b; });
    { const P = MO.player, now = performance.now(); if (live && P.alive && now - heldAt > 7000 && H.pts.some((p) => p.o !== MP.me.tm && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < TH.r && MO.enemies.list.some((s) => s.alive && Math.hypot(s.x - p.x, s.z - p.z) < TH.r))) { heldAt = now; MO.hud.msg(T('One of theirs is in the ring')); }
      // a place of ours he stands in while one of theirs is in it, and it is clear again and still ours a second later: he held it
      H.pts.forEach((p, i) => { if (!live || !P.alive || p.o !== MP.me.tm || Math.hypot(P.pos.x - p.x, P.pos.z - p.z) >= TH.r) { siege[i] = 0; return; }
        if (MO.enemies.list.some((s) => s.alive && Math.hypot(s.x - p.x, s.z - p.z) < TH.r)) siege[i] = now; else if (siege[i] && now - siege[i] > 1000) { siege[i] = 0; if (now - paid[i] > 15000) { paid[i] = now; H.kept++; MO.hud.msg(T('You held {p}', { p: NAMES[i] }) + '  +' + MP.record.PTS.held); } } });
      // the first match of this kind he ever plays: how it goes, in three lines, for ten seconds
      const how = $('mp-how'); if (how) { if (live && P.alive && !howT && !(MO.save.hintsSeen.hold > 0)) { howT = now; MO.save.hintsSeen.hold = 1; MO.store(); how.textContent = ''; for (const l of [T('Stand in a ring to take it.'), T('One of theirs in it holds you up.'), T('Each place you hold scores. First to {n} wins.', { n: r.lim || TH.goal })]) { const e = document.createElement('div'); e.textContent = l; how.appendChild(e); } } how.classList.toggle('on', howT > 0 && now - howT < 10000); } }
    draw();
  };
})();
