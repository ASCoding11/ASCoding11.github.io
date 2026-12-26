// The pictures of the street cameras in Three Stories (assets/story/cctv/<camera><place>.jpg), staged and taken in the game itself.
// Needs a web server on the repo's root (see tests/play.js):   OUT=<folder>/ W=640 H=400 Q=high node tests/play.js tools/story/cctv.js
// Then: python3 tools/story/cctv.py <folder>   (gray, darker at the edges, small)
const PLACE = { A: 'tompkins', B: 'seaport', C: 'littleItaly' }, JOBS = [['A', [1, 3, 4]], ['B', [1, 2, 3, 4]], ['C', [2, 4]]];
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit();
  const s = document.createElement('style'); s.textContent = '#fade{opacity:0!important} body>*:not(canvas):not(:has(canvas)){visibility:hidden!important} #hud,#hud *{visibility:hidden!important}'; document.head.appendChild(s);
  await RP.Chars.need('nym21', 'sentry', 'nym02', 'nym06', 'nym12'); window.EYE = null; RP.sys.add('cctvshoot', { order: 999, frame: () => { if (!EYE) return; RP.R.camera.near = 0.1; const c = RP.R.camera; c.position.set(EYE[0], EYE[1], EYE[2]); c.lookAt(EYE[3], EYE[4], EYE[5]); c.fov = 58; c.updateProjectionMatrix(); c.updateMatrixWorld(true); } }); });
for (const [k, cams] of JOBS) {
  await ev(async n => { const c = RP.Story.curb(n); await __RP__.go(c.x, c.z, 0); RP.Clock.set(18.6); for (let i = 0; i < 6; i++) __RP__.sim(60); }, PLACE[k]);
  for (const cam of cams) {
    log(k + cam, await ev(async ([n, cam]) => {
      const K = RP.Story, c = K.curb(n), s = Math.sin(c.yaw), q = Math.cos(c.yaw), P = RP.G.player, y = RP.W.ground(c.x, c.z, 1.4).y;
      let R = 0; for (; R < 9; R += 0.1) if (RP.City.kind(c.x + s * 4 - q * R, c.z + q * 4 + s * R) !== 0) break;   // r: metres past the edge of the sidewalk
      const post = (f, r, turn) => { r += R; const x = c.x + s * f - q * r, z = c.z + q * f + s * r; return { x, z, y: RP.W.ground(x, z, y + 1.4).y, yaw: c.yaw + (turn || 0) }; };
      (window.SET || []).forEach(o => o()); window.SET = []; RP.Vehicles.list.slice().forEach(u => { if (Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 17) RP.Vehicles.remove(u); });
      const van = (type, f, r, turn, stripe) => { const at = post(f, r, turn), v = RP.Vehicles.spawn(type, at.x, at.z, at.yaw, '#8d9094', at.y); v.keep = true; v.spot = at; SET.push(() => RP.Vehicles.remove(v)); return v; };
      const man = (body, f, r, turn) => { const at = post(f, r, turn), e = RP.AI.spawnCiv(at, { kind: 'guest', body, wander: 0 }); SET.push(() => { e.pos.y -= 300; e.actor && (e.actor.root.visible = false); }); return e; };
      const thing = (f, r, h, list) => { const at = post(f, r), g = new THREE.Group(); list.forEach(l => { const m = new THREE.Mesh(l[0], new THREE.MeshStandardMaterial({ color: l[1], roughness: 0.8 })); m.position.set(l[2], l[3], l[4]); if (l[5]) m.scale.set(...l[5]); m.castShadow = true; g.add(m); }); g.position.set(at.x, at.y + h, at.z); g.rotation.y = c.yaw; RP.R.scene.add(g); SET.push(() => RP.R.scene.remove(g)); return g; };
      const B = (x, y, z) => new THREE.BoxGeometry(x, y, z), I = Math.PI; let v;
      if (cam === 1) { v = van('van', 4, -1.3, 0); thing(4, 0.7, 0, [[new THREE.CylinderGeometry(0.13, 0.16, 0.7, 12), '#a02018', 0, 0.35, 0], [new THREE.SphereGeometry(0.15, 12, 8), '#a02018', 0, 0.74, 0]]);
        const g = thing(-1.6, 0.9, 0.75, [[B(0.85, 0.35, 2), '#7a5a38', 0, 0, 0], [B(0.2, 0.6, 2), '#6d5032', -0.4, 0.35, 0], [B(0.85, 0.55, 0.22), '#6d5032', 0, 0.12, 1], [B(0.85, 0.55, 0.22), '#6d5032', 0, 0.12, -1]]); g.rotation.x = 0.28; man('nym21', -3.1, 0.9, 0); man('nym21', -0.1, 0.9, I); }
      if (cam === 2) { v = van('van', 5.4, -1.3, 0); const g = thing(0.6, 1.5, 0, [[new THREE.SphereGeometry(0.34, 16, 12), '#17181b', 0, 0.42, 0, [1, 1.15, 0.45]], [new THREE.SphereGeometry(0.26, 16, 12), '#17181b', 0, 0.92, 0, [1, 1, 0.5]], [B(0.12, 0.6, 0.12), '#17181b', 0, 1.35, 0]]); g.rotation.z = 0.1; g.rotation.y += I / 2; man('sentry', 0, 2.2, 0.8); man('sentry', 1.7, 1.6, -I / 2); man('sentry', 0.4, 0.6, I / 2); man('sentry', 2.6, 0.7, I); }
      if (cam === 3) { v = van('van', 3.4, -2.2, -0.5); man('nym12', 9, 2.6, 2.6); }
      if (cam === 4) { v = van('bastionVan', 4, -1.25, 0); man('sentry', 0.4, 0.6, 0.6); }
      const e = post(-7, 3.4), l = post(3, -0.6); EYE = [e.x, e.y + 4.2, e.z, l.x, l.y + 0.7, l.z]; const w = post(-16, 3); P.pos.set(w.x, w.y, w.z); P.actor && (P.actor.root.visible = false);
      RP.Traffic && RP.Traffic.clearNear && RP.Traffic.clearNear(c.x, c.z, 40); for (let i = 0; i < 3; i++) __RP__.sim(20); RP.Vehicles.list.slice().forEach(u => { if (u !== v && Math.hypot(u.pos.x - c.x, u.pos.z - c.z) < 15) RP.Vehicles.remove(u); }); K.put(v, v.spot); v.pitch = v.roll = 0; __RP__.sim(4); __RP__.step(1); return [v.type || v.kind, v.pos.x | 0, v.pos.z | 0].join(' ');
    }, [PLACE[k], cam])); await shot('cam' + cam + k);
  }
}
