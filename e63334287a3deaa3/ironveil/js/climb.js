/* climb.js: the hands that take hold when you climb or vault (campaign only, looks only).
   A climb puts both hands on the edge; a vault plants the left one on top and keeps the gun hand free.
   Each hand is fixed to a point of the wall, not to the view, so it stays put while you go past it. */
(() => {
  'use strict';
  const MO = window.MO, C = MO.climb = { on: 0, gun: 0, hands: null };
  const V3 = THREE.Vector3, Q4 = THREE.Quaternion, ease = MO.smoother, sat = MO.sat;
  const IN = 0.13, OUT = 0.16, BACK = 0.3, EDGE = 0.44, LOW = 0.74;           // seconds to reach, to let go, and to bring the hand back to the gun; how far ahead of you the near edge is when you take off
  const eul = (() => { const e = new THREE.Euler(); return (q, x, y, z) => q.setFromEuler(e.set(x, y, z, 'YXZ')); })();
  const p = new V3(), q = new Q4(), rest = new V3(), restQ = new Q4();
  let S = null, seen = null, off = null;

  // on a vault the left hand leaves the gun: the gun's own one is hidden for as long as this one is out
  /* where the gun's own left hand is, as the eye has it: the middle of the third of its points furthest forward (so not the sleeve), found once for each gun.
     The hand on the wall leaves from there and comes home to there, so the one taking over from the other can't be seen */
  const gunHand = new Map(), PALM = new THREE.Vector3(-0.004, -0.016, -0.018);      // (PALM: from the middle of the flat hand to its own point)
  function atGun(M, o) {
    let c = gunHand.get(M); const l = M.lhand; l.updateWorldMatrix(true, true);
    if (!c) { const v = []; const inv = l.matrixWorld.clone().invert(); c = new THREE.Vector3();
      l.traverse((m) => { const a = m.geometry && m.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i += 7) v.push(new THREE.Vector3().fromBufferAttribute(a, i).applyMatrix4(m.matrixWorld).applyMatrix4(inv)); });
      v.sort((a, b) => a.z - b.z); v.length = Math.max(1, Math.round(v.length / 3)); for (const p of v) c.addScaledVector(p, 1 / v.length); gunHand.set(M, c); }
    return S.root.worldToLocal(l.localToWorld(o.copy(c)));
  }
  function free(M) { if (off && off !== M) off.lhand.visible = true; off = M; if (M) M.lhand.visible = false; }

  function make() {
    const H = MO.gunModel.buildPalms(), root = new THREE.Group();
    root.add(H.rhand); root.add(H.lhand); root.visible = false; MO.R.camera.add(root);
    S = { root: root, h: [{ g: H.rhand, m: 1 }, { g: H.lhand, m: -1 }] }; C.hands = S.h;
  }

  // where each hand goes, once, as the move starts
  function begin(m) {
    seen = m; C.on = 1; C.gun = m.vault ? 1 : 0;
    let dx = m.x1 - m.x0, dz = m.z1 - m.z0; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
    const vault = m.vault, on = EDGE + (vault ? 0.13 : 0.035);
    for (const h of S.h) {
      const side = h.m * (vault ? 0.17 : 0.2);
      h.use = !vault || h.m < 0; h.k = 0; h.out = 0; h.g.visible = false;
      h.at = h.at || new V3(); h.p = h.p || new V3(); h.q = h.q || new Q4(); h.at.set(m.x0 + dx * on - dz * side, m.top, m.z0 + dz * on + dx * side);
      h.yaw = Math.atan2(-dx, -dz);                                // the way you are going, whatever way you look
    }
  }

  function stop() { C.on = 0; C.gun = 0; free(null); if (S) S.root.visible = false; }
  // the hands are built when a mission starts, behind the loading screen, not at the first wall
  function ready() { if (!S && !C.bad) { try { make(); } catch (e) { C.bad = 1; (MO.errors = MO.errors || []).push('climb: ' + e.message); } } return !!S; }
  C.reset = () => { seen = null; stop(); ready(); };

  C.update = (dt) => {
    const P = MO.player, m = P.man;
    if (m && m !== seen && ready()) begin(m);
    if (!C.on) return;
    const busy = !P.alive || MO.R.hideWeapon || MO.actions.throwT >= 0;
    if (busy) { stop(); return; }
    const cam = MO.R.camera; cam.updateMatrixWorld();
    const k = Math.tan(cam.fov * Math.PI / 360) / Math.tan(MO.R.wcam.fov * Math.PI / 360);
    let any = false; const half = Math.tan(cam.fov * Math.PI / 360), vault = seen && seen.vault;
    for (const h of S.h) {
      if (!h.use) continue;
      p.copy(h.at); const over = cam.position.y - h.at.y;
      cam.worldToLocal(p); const near = -p.z;
      if (vault) p.y = Math.min(p.y + 0.6, Math.max(p.y, -LOW * half * near));      // a low wall's top is under your view: the hand comes up to the foot of it
      if (!m || h.out || near < (vault ? 0.3 : 0.1)) h.out += dt / (vault ? BACK : OUT);      // past it, or the move is over: let go
      h.k = Math.min(1, h.k + dt / IN);
      const a = ease(sat(h.k)) * (1 - ease(sat(h.out)));
      if (h.out >= 1) { h.g.visible = false; continue; }
      any = true; h.g.visible = true;
      p.z *= k;
      // the wrist comes up as your shoulder rises over the hand
      const tilt = vault ? 0.12 : MO.lerp(-0.1, 0.8, sat((over + 0.1) / 0.8));
      eul(q, -tilt, h.yaw - h.m * (vault ? 0.3 : -0.14), 0);
      q.premultiply(restQ.setFromRotationMatrix(cam.matrixWorld).invert());
      if (vault) { atGun(MO.weapon.model, rest).add(PALM); eul(restQ, 0.35, -0.5, -0.5); } else { rest.set(h.m * 0.34, -0.5, -0.34); eul(restQ, 0.5, h.m * 0.3, 0); }      // from the gun, or from below
      // once it lets go it comes back from where you last saw it, not from the wall behind you
      if (h.out) { p.copy(h.p); q.copy(h.q); } else { h.p.copy(p); h.q.copy(q); }
      h.g.position.lerpVectors(rest, p, a); h.g.quaternion.slerpQuaternions(restQ, q, a);
    }
    S.root.visible = any; free(any && vault ? MO.weapon.model : null);
    if (!any && !m && P.handsK < 0.02) stop();
  };
})();
