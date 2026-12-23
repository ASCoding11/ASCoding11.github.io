/*
 * Powder Flip: the skier. A person from ../modelkit.js in ski clothes, posed every frame from what the core says is happening:
 * leaning into turns, soaking up bumps, tucking, winding up, grabbing a ski, and coming apart in a fall. Looks only.
 */
(function () {
  'use strict';
  const PF = window.PF, T = window.THREE, MK = window.MK, { clamp, lerp, smooth } = PF, PI = Math.PI, TAU = PI * 2;

  // who you can be, what they wear, what's on their feet. Earned by playing (game.js, LEVELS)
  PF.RIDERS = [
    { id: 'juno', n: 'Juno', h: 1.70, skin: '#a86b48', hair: { style: 'pony', color: '#2a1a14' }, build: { shoulder: 0.93, waist: 0.92, hip: 1.02 } },
    { id: 'anders', n: 'Anders', h: 1.84, skin: '#e2b08e', hair: { style: 'short', color: '#a8713a' }, face: { beard: 0.7 }, build: { shoulder: 1.05 } },
    { id: 'mako', n: 'Mako', h: 1.76, skin: '#d9a57c', hair: { style: 'short', color: '#17141a' }, build: {} },
    { id: 'oluchi', n: 'Oluchi', h: 1.74, skin: '#6b4230', hair: { style: 'bun', color: '#1a1212' }, build: { shoulder: 0.95, waist: 0.94 } }
  ];
  PF.OUTFITS = [
    { id: 'ember', n: 'Ember', jacket: '#ff6a2c', arm: '#e4501c', pants: '#1f2d4d', helmet: '#f4efe6', lens: '#ffb03a', glove: '#1f2d4d', pack: '#1f2d4d' },
    { id: 'pine', n: 'Pine', jacket: '#2f6f5a', arm: '#24594a', pants: '#d9b98a', helmet: '#24443c', lens: '#ffd36a', glove: '#d9b98a', pack: '#d9b98a' },
    { id: 'berry', n: 'Berry', jacket: '#b52a55', arm: '#8f1f47', pants: '#2b2f45', helmet: '#f2c9cf', lens: '#7fe0ff', glove: '#f2c9cf', pack: '#2b2f45' },
    { id: 'glacier', n: 'Glacier', jacket: '#1f8fb5', arm: '#157096', pants: '#22324a', helmet: '#ffcf4a', lens: '#ff7a4a', glove: '#ffcf4a', pack: '#ffcf4a' },
    { id: 'lantern', n: 'Lantern', jacket: '#f2b632', arm: '#d99a1c', pants: '#3c2a4f', helmet: '#3c2a4f', lens: '#ff8f6a', glove: '#3c2a4f', pack: '#3c2a4f' },
    { id: 'aurora', n: 'Aurora', jacket: '#3a2f7a', arm: '#2bbf9a', pants: '#191a38', helmet: '#2bbf9a', lens: '#c78bff', glove: '#2bbf9a', pack: '#191a38' }
  ];
  PF.SKIS = [
    { id: 'first', n: 'First Tracks', c: '#ff5a26', d: '#1f2d4d', base: '#f4efe6' }, { id: 'larch', n: 'Larch', c: '#d9a35a', d: '#6b4630', base: '#f4efe6' }, { id: 'tide', n: 'Icefall', c: '#7fd4ea', d: '#17587a', base: '#ffffff' },
    { id: 'magpie', n: 'Magpie', c: '#f4f4f6', d: '#16181f', base: '#2f6fd0' }, { id: 'sundog', n: 'Sundog', c: '#ffcf4a', d: '#e4501c', base: '#fff2cf' }, { id: 'north', n: 'North', c: '#2bbf9a', d: '#3a2f7a', base: '#c9fff0' }
  ];

  function ski(k) { // twin tips, waisted, with a stripe
    const P = [], C = [], I = [], n = 30, L = 1.74, a = MK.rgb(k.c), b = MK.rgb(k.d), u = MK.rgb(k.base);
    for (let i = 0; i <= n; i++) {
      const t = i / n * 2 - 1, z = t * L / 2, w = 0.052 * (1 + 0.24 * t * t) * Math.sqrt(Math.max(0.02, 1 - Math.pow(Math.abs(t), 9))), up = 0.17 * Math.pow(clamp((Math.abs(t) - 0.70) / 0.30, 0, 1), 1.9), c = Math.abs(t) > 0.8 ? b : a;
      for (const [x, y, q] of [[-w, 0, u], [-w, 0.018, c], [-w * 0.3, 0.021, c], [-w * 0.3, 0.0212, b], [w * 0.3, 0.0212, b], [w * 0.3, 0.021, c], [w, 0.018, c], [w, 0, u]]) { P.push(x, y + up, z); C.push(q[0], q[1], q[2]); }
      if (i < n) for (let j = 0; j < 8; j++) { const e = i * 8 + j, f = i * 8 + (j + 1) % 8; I.push(e, e + 8, f, f, e + 8, f + 8); }
    }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); const s = new Float32Array(P.length); for (let i = 0; i < s.length; i += 3) s[i] = 0.32; g.setAttribute('surf', new T.BufferAttribute(s, 3)); g.setIndex(I); g.computeVertexNormals();
    return MK.join([g, MK.paint(MK.at(MK.box(0.075, 0.035, 0.1, 0.012, 1), 0, 0.035, 0.11), '#22252e', { r: 0.4 }), MK.paint(MK.at(MK.box(0.075, 0.06, 0.09, 0.014, 1), 0, 0.045, -0.17), '#22252e', { r: 0.4 })]);
  }
  const pole = () => MK.join([MK.paint(MK.turn([[0.008, -1.02], [0.009, 0.06], [0, 0.07]], 6), '#2a3040', { r: 0.35 }), MK.paint(MK.turn([[0.016, -0.06], [0.018, 0.05], [0.01, 0.08], [0, 0.085]], 7), '#16181f', { r: 0.8 }), MK.paint(MK.at(MK.turn([[0, -0.012], [0.045, -0.006], [0.045, 0.004], [0, 0.012]], 9), 0, -0.93, 0), '#ff5a26', { r: 0.7 })]);

  const KEYS = ['ll', 'lk', 'rl', 'rk', 'lz', 'rz', 'ly', 'ry', 'sx', 'sy', 'sz', 'cx', 'cy', 'cz', 'nx', 'ny', 'nz', 'la', 'lo', 'le', 'ra', 'ro', 're', 'hz', 'hy', 'lt', 'rt'];
  class Skier {
    constructor(scene, kit, q) {
      this.scene = scene; this.q = q; this.R = new T.Group(); this.I = new T.Group(); this.F = new T.Group(); this.F.rotation.y = PI; this.R.add(this.I); this.I.add(this.F); scene.add(this.R); this.mat = PF.propMat({ hero: true, rim: 1.0 }); this.c = {}; KEYS.forEach((k) => { this.c[k] = 0; }); this.c.lean = this.c.com = this.c.tilt = 0; this.P = {}; this.t = 0; this.wear(kit);
    }
    wear(k) {
      if (this.rig) { this.F.remove(this.rig.g); this.rig.dispose(); this.sg.dispose(); this.pg.dispose(); this.skis.forEach((s) => s.parent && s.parent.remove(s)); }
      const r = PF.RIDERS[k.r] || PF.RIDERS[0], o = PF.OUTFITS[k.o] || PF.OUTFITS[0], s = PF.SKIS[k.s] || PF.SKIS[0];
      const rig = this.rig = MK.human({ h: r.h, detail: this.q > 0 ? 2 : 1, skin: r.skin, hair: r.hair, build: Object.assign({ foot: 1.12, leg: 1.12, arm: 1.12 }, r.build), face: Object.assign({}, r.face), mat: this.mat,
        top: { kind: 'long', c: o.jacket, sleeve: o.arm, trim: o.pants, cuff: o.pants, tuck: false }, bottom: { kind: 'pants', c: o.pants }, gloves: o.glove, shoes: { c: '#2a2e3a', sole: '#14161c', trim: o.jacket, high: 1.6, soleH: 0.016 },
        torso: (q) => { q.forEach((v, i) => { const g = i > 1 && i < 8 ? 1.12 : 1.04; v.w *= g; v.f *= g * 1.04; v.b *= g * 1.05; }); },
        extra: (add, J) => {
          const hy = J.head * 1, H = r.h; // helmet, goggles, a small pack
          add(MK.paint(MK.at(MK.blob(18, 12, (d) => { const cut = d[1] < -0.22 && d[2] > 0.15 ? 0.86 : 1; return [d[0] * 0.106 * cut, Math.max(-0.062, d[1] * 0.112), d[2] * 0.126 * cut]; }), 0, hy + 0.028, -0.012), (x, y, z) => Math.abs(x) < 0.017 && y > hy + 0.05 ? MK.rgb(o.jacket) : MK.rgb(o.helmet), { r: 0.3 }), 'head');
          add(MK.paint(MK.at(MK.box(0.196, 0.018, 0.05, 0.008, 1), 0, hy + 0.05, 0.088), '#1a1d26', { r: 0.6 }), 'head');
          add(MK.paint(MK.at(MK.blob(16, 8, (d) => [d[0] * 0.092, d[1] * 0.041, d[2] * 0.05 - d[0] * d[0] * 0.05]), 0, hy + 0.012, 0.083), '#1a1d26', { r: 0.6 }), 'head');
          add(MK.paint(MK.at(MK.blob(16, 8, (d) => [d[0] * 0.081, d[1] * 0.032, d[2] * 0.056 - d[0] * d[0] * 0.05]), 0, hy + 0.012, 0.086), o.lens, { r: 0.06, m: 1 }), 'head');
          add(MK.paint(MK.at(MK.box(0.225, 0.035, 0.225, 0.015, 1), 0, hy + 0.014, -0.012), '#20232e', { r: 0.8 }), 'head');
          add(MK.paint(MK.at(MK.ball(0.082, 0.046, 0.082, 12), 0, J.neck + 0.005, 0.012), o.arm, { r: 0.9 }), 'neck');
          add(MK.paint(MK.at(MK.box(0.255, 0.34, 0.12, 0.05, 2), 0, J.chest + 0.09 * H * 0.5, -0.165), o.pack, { r: 0.85 }), 'chest'); add(MK.paint(MK.at(MK.box(0.2, 0.13, 0.05, 0.02, 1), 0, J.chest + 0.01, -0.236), o.arm, { r: 0.85 }), 'chest');
          for (const s of [-1, 1]) add(MK.paint(MK.at(MK.box(0.032, 0.3, 0.02, 0.008, 1), s * 0.085, J.chest + 0.085, 0.135, 0.09), o.pack, { r: 0.8 }), 'chest');
          for (const s of [-1, 1]) add(MK.paint(MK.at(MK.loft([{ y: 0.05, w: 0.062, f: 0.078, b: 0.07, n: 2.6 }, { y: 0.17, w: 0.058, f: 0.066, b: 0.066, n: 2.6 }, { y: 0.29, w: 0.062, f: 0.068, b: 0.074, n: 2.6 }], { seg: 12, sub: 1 }), s * J.hipX, 0, 0), '#2f3443', { r: 0.45 }), s > 0 ? 'ftL' : 'ftR');
        } });
      this.F.add(rig.g); this.sg = ski(s); this.pg = pole(); this.skis = ['ftL', 'ftR'].map((b, i) => { const m = new T.Mesh(this.sg, this.mat); m.frustumCulled = false; rig.B[b].add(m); m.position.set(0, -rig.J.ankle * rig.H - 0.028, 0.03); return m; }); this.poles = [true, false].map((l) => { const m = new T.Mesh(this.pg, this.mat); m.frustumCulled = false; const h = rig.hand(l); h.add(m); m.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), new T.Vector3(l ? 0.10 : -0.10, 0.60, -0.80).normalize()); return m; }); rig.mesh.frustumCulled = false; this.loose = null; this.down = 0;
    }
    reset() { this.down = 0; if (this.loose) { this.skis.forEach((m, i) => { this.scene.remove(m); this.rig.B[i ? 'ftR' : 'ftL'].add(m); m.position.set(0, -this.rig.J.ankle * this.rig.H - 0.028, 0.03); m.rotation.set(0, 0, 0); m.quaternion.identity(); }); this.loose = null; } this.R.quaternion.identity(); this.c.com = 0; this.c.lean = 0; this.I.quaternion.identity(); }
    // S: the run, a: how far between steps, dt: seconds since the last picture
    update(S, dt, x, y, d) {
      this.t += dt; const c = this.c, p = this.P, t = this.t; for (const k of KEYS) p[k] = 0;
      if (this.down) return this.tumble(S, dt);
      const air = !S.g && !S.rail, e = S.edge, sp = clamp(S.v / 28, 0, 1.2), cr = clamp(S.crouch * 0.72 + S.sq * 0.95, 0, 1), rb = S.g ? Math.sin(t * 17) * 0.02 * sp + Math.sin(t * 29) * 0.012 * sp : 0, wb = S.wob > 0 ? Math.sin(t * 21) * S.wob : 0; let rate = 13, com = 0, lean = 0, tilt = 0;
      const legs = (bend, fw) => { p.ll = p.rl = lerp(0.42, 1.62, bend) + (fw || 0); p.lk = p.rk = lerp(0.86, 2.12, bend); };
      if (S.g || S.rail) {
        const load = S.held ? S.load : 0; legs(clamp(0.27 + cr * 0.52 + load * 0.16 + Math.abs(e) * 0.12 + rb, 0, 1)); const tk = S.crouch;
        p.sx = lerp(0.36, 0.66, tk) + S.sq * 0.3; p.cx = lerp(0.2, 0.5, tk); p.nx = -lerp(0.25, 0.86, tk) - S.sq * 0.12; p.la = p.ra = lerp(0.62, 0.72, tk); p.le = p.re = lerp(1.0, 1.75, tk); p.lo = p.ro = lerp(0.52, 0.12, tk);
        lean = e * lerp(0.36, 0.66, sp) + clamp(S.skid * 0.4, -0.2, 0.2); p.sz = -e * 0.14; p.cz = -e * 0.16; p.cy = e * 0.22; p.sy = e * 0.1; p.ny = -e * 0.5; p.nz = -e * 0.05; p.lk += Math.max(0, -e) * 0.5; p.ll += Math.max(0, -e) * 0.38; p.rk += Math.max(0, e) * 0.5; p.rl += Math.max(0, e) * 0.38; // the inside knee bends
        p.la += Math.max(0, e) * 0.5; p.ra += Math.max(0, -e) * 0.5; p.lo += Math.max(0, -e) * 0.25; p.ro += Math.max(0, e) * 0.25;
        const br = S.brake || 0; if (br && !S.rail) { p.lz = p.rz = 0.24 * br; p.ly = p.ry = -0.30 * br; p.sx -= 0.1 * br; }
        if (S.wob > 0) { lean += wb * 0.24; p.lo += 0.9 * S.wob + wb * 0.4; p.ro += 0.9 * S.wob - wb * 0.4; p.sz += wb * 0.25; p.la -= 0.3 * S.wob; p.ra += 0.3 * S.wob; }
        if (S.rail) { legs(0.34); p.lo = p.ro = 1.15 + Math.sin(t * 6) * 0.12; p.la = p.ra = 0.35; p.le = p.re = 0.5; lean = Math.sin(t * 5) * 0.06 + e * 0.1; p.sy = p.cy = -0.4 * (this.side || 1); p.ny = 0.6 * (this.side || 1); rate = 10; }
        if (S.sw) p.ny += 0.9 * (e < -0.05 ? -1 : 1);
      } else {
        com = 1; const F = clamp(Math.abs(S.wf) / 6, 0, 1), W = clamp(S.ws / 8, -1, 1), rise = clamp(S.vy - S.vd * -0.3, 0, 6) / 6, reach = smooth(0.42, 0.08, S.ld.t) * (1 - F), g = S.grab;
        legs(lerp(lerp(0.32, 0.78, F), 0.14, reach) * (S.air < 0.16 ? S.air / 0.16 : 1), F * 0.25); p.sx = lerp(0.2, 0.5, F); p.cx = lerp(0.12, 0.42, F); p.nx = S.wf < -1 ? 0.42 : S.wf > 1 ? -0.1 - F * 0.2 : -0.28; if (S.wf < -1) { p.nx = 0.35 * 0 - 0.55; p.sx = 0.16; p.cx = 0.08; }
        p.la = p.ra = lerp(0.55, 0.95, F) - rise * 0.1; p.lo = p.ro = lerp(lerp(0.85, 0.25, F), 0.7, reach); p.le = p.re = lerp(0.7, 1.35, F);
        const A = Math.abs(W); p.cy = -W * 0.55; p.sy = -W * 0.3; p.ny = -W * 0.7; if (W > 0) { p.la += 0.6 * A; p.lo -= 0.35 * A; p.ra -= 0.5 * A; } else { p.ra += 0.6 * A; p.ro -= 0.35 * A; p.la -= 0.5 * A; } // wound up, looking where the spin goes
        tilt = (F > 0.3 ? 0.55 : 0.24) * W * smooth(0.12, 0.6, S.ld.t);
        if (g) { legs(0.96, 0.12); p.sx = 0.58; p.cx = 0.42; p.nx = -0.5; rate = 16; if (g === 'Tail') { p.ll -= 0.5; p.rl -= 0.5; p.sx = 0.3; p.cx = 0.1; } if (g === 'Japan') { p.lz = -0.1; p.rz = 0.5; } if (g === 'Safety') { p.lz = 0.45; } }
        lean = wb * 0.2;
      }
      const k = 1 - Math.exp(-rate * dt); for (const q of KEYS) c[q] += (p[q] - c[q]) * k; c.lean += (lean - c.lean) * (1 - Math.exp(-11 * dt)); c.com += (com - c.com) * (1 - Math.exp(-(com ? 20 : 26) * dt)); c.tilt += (tilt - c.tilt) * (1 - Math.exp(-6 * dt)); this.apply();
      // where the body is: on its skis on the snow, turning round its middle in the air
      const mid = 0.92, R = this.R, sw = (S.sw ? PI : 0) + (S.rail && S.slip ? PI / 2 : 0) , yaw = air ? S.va + (S.h - S.va) * 0 : S.h, face = air ? S.spin : 0; this.fs = this.fs || 0; const gs = S.g && S.spin0 ? S.spin0 * Math.exp(-(S.sinceLand = (S.sinceLand || 0) + dt) * 9) : 0; if (!S.g) S.sinceLand = 0; this.rs = lerp(this.rs || 0, S.rail && S.slip ? PI / 2 : 0, 1 - Math.exp(-14 * dt));
      const fl = air ? S.flip : S.g && S.flip0 ? S.flip0 * Math.exp(-S.sinceLand * 10) : 0; R.position.set(x, y + mid * c.com + 0.035, -d); R.rotation.set(0, 0, 0);
      Q.setFromAxisAngle(Yx, -yaw); q2.setFromAxisAngle(Zx, -c.tilt); Q.multiply(q2); q2.setFromAxisAngle(Xx, S.pit - fl); Q.multiply(q2); q2.setFromAxisAngle(Yx, -(face + gs)); Q.multiply(q2); q2.setFromAxisAngle(Zx, -c.lean); Q.multiply(q2); q2.setFromAxisAngle(Yx, -((S.sw ? PI : 0) + this.rs)); Q.multiply(q2); R.quaternion.copy(Q); this.I.position.y = -mid * c.com; R.updateMatrixWorld(true);
      if (S.grab && air) { const l = S.grab === 'Mute' || S.grab === 'Nose' || S.grab === 'Tail', B = this.rig.B, ft = l ? B[S.grab === 'Mute' ? 'ftR' : 'ftL'] : B[S.grab === 'Japan' ? 'ftL' : 'ftR'], oz = S.grab === 'Nose' ? 0.5 : S.grab === 'Tail' ? -0.42 : S.grab === 'Japan' ? -0.12 : 0.14; V.set((l ? 1 : -1) * (S.grab === 'Mute' ? 0.05 : 0.09), -0.08, oz); ft.localToWorld(V); this.gw = Math.min(1, (this.gw || 0) + dt * 6); MK.reach(this.rig, l, V, this.gw, 0.7); } else this.gw = 0;
    }
    apply() { const c = this.c, P = {}, rig = this.rig; for (const k of KEYS) P[k] = c[k]; P.lf = c.lk - c.ll; P.rf = c.rk - c.rl; MK.pose(rig, P); const z = (a, b) => Math.sin(a) * rig.thigh - Math.sin(b - a) * rig.shin; rig.g.position.z = -(z(c.ll, c.lk) + z(c.rl, c.rk)) / 2 + 0.02; rig.B.shL.rotation.y = c.lt; rig.B.shR.rotation.y = -c.rt; }
    // ---- a fall: skis come off, the body goes over and over, and comes to rest in the snow ----
    fall(S) {
      this.down = 1; this.v = new T.Vector3(S.vx * 0.62, Math.max(1.8, S.vy * -0.12 + 2.6), -S.vd * 0.62); if (/tree|rock|ice|house/.test(S.why)) { this.v.multiplyScalar(0.34); this.v.y = 2.6; this.v.x += (Math.random() - 0.5) * 3; } if (S.why === 'gap') this.v.set(0, -3, -S.vd * 0.1);
      this.w = new T.Vector3(-(3 + S.v * 0.26), (Math.random() - 0.5) * 5, (Math.random() - 0.5) * 5); this.p = this.R.position.clone(); if (this.c.com < 0.5) this.p.y += 0.7; this.c.com = 1; this.I.position.y = -0.92; this.rest = 0; this.tt = 0;
      this.R.updateMatrixWorld(true); this.loose = this.skis.map((m, i) => { const q = new T.Vector3(), r = new T.Quaternion(); m.getWorldPosition(q); m.getWorldQuaternion(r); m.parent.remove(m); this.scene.add(m); m.position.copy(q); m.quaternion.copy(r); return { v: new T.Vector3(this.v.x + (i ? 2.5 : -2.5) + (Math.random() - 0.5) * 3, 4 + Math.random() * 3.5, this.v.z * (1.1 + Math.random() * 0.4)), w: new T.Vector3((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 10, (Math.random() - 0.5) * 14), on: 0 }; });
    }
    tumble(S, dt) {
      const M = S.M, c = this.c, P = this.P, v = this.v, p = this.p; this.tt += dt; v.y -= 9.8 * dt; p.addScaledVector(v, dt); const gy = M.surface(p.x, -p.z) + 0.34; this.hit = 0;
      if (p.y < gy) { const inn = -v.y; p.y = gy; if (inn > 1.2) { this.hit = inn; v.y = inn * 0.32; this.w.multiplyScalar(0.8); } else v.y = 0; const f = Math.exp(-2.6 * dt) * (inn > 1.2 ? 0.8 : 1); v.x *= f; v.z *= f; if (v.length() < 2.2) this.rest += dt; }
      const go = Math.max(0, 1 - this.rest * 2.4), sp = this.w.length() * go; if (sp > 0.01) { V.copy(this.w).normalize(); q2.setFromAxisAngle(V, sp * dt); this.R.quaternion.premultiply(q2); }
      if (this.rest > 0) { Q.setFromAxisAngle(Yx, 0.7); q2.setFromAxisAngle(Xx, -PI / 2 + 0.16); Q.multiply(q2); this.R.quaternion.slerp(Q, 1 - Math.exp(-5 * dt)); p.y = Math.max(p.y - dt * 0.1, gy - 0.16); }
      const n = (k) => Math.sin(this.tt * (7 + k * 1.7) + k * 2.1) * go; P.ll = 0.7 + n(1) * 0.7; P.rl = 0.5 + n(2) * 0.8; P.lk = 0.9 + n(3) * 0.7; P.rk = 0.7 + n(4) * 0.6; P.la = 0.8 + n(5) * 1.3; P.ra = 0.9 + n(6) * 1.3; P.lo = 1.0 + n(7) * 0.5; P.ro = 1.0 + n(8) * 0.5; P.le = 0.6 + n(9) * 0.4; P.re = 0.5 + n(2) * 0.4; P.sx = 0.2 + n(3) * 0.35; P.cx = 0.1 + n(5) * 0.2; P.cy = n(6) * 0.4; P.nx = n(8) * 0.3; const k = 1 - Math.exp(-9 * dt); for (const q of KEYS) c[q] += (P[q] - c[q]) * k; this.apply();
      this.R.position.copy(p); this.I.position.y = -0.92; if (this.loose) this.skis.forEach((m, i) => { const l = this.loose[i]; if (l.on) return; l.v.y -= 9.8 * dt; m.position.addScaledVector(l.v, dt); const s = l.w.length(); V.copy(l.w).normalize(); q2.setFromAxisAngle(V, s * dt); m.quaternion.premultiply(q2); const g = M.surface(m.position.x, -m.position.z) + 0.03; if (m.position.y < g) { m.position.y = g; if (l.v.y > -3.5) { l.on = 1; if (i) { m.quaternion.setFromAxisAngle(Xx, 1.15); m.position.y += 0.35; } } else { l.v.multiplyScalar(0.5); l.v.y = Math.abs(l.v.y) * 0.5; l.w.multiplyScalar(0.6); } } });
      this.R.updateMatrixWorld(true);
    }
  }
  const Xx = new T.Vector3(1, 0, 0), Yx = new T.Vector3(0, 1, 0), Zx = new T.Vector3(0, 0, 1), Q = new T.Quaternion(), q2 = new T.Quaternion(), V = new T.Vector3();
  PF.Skier = Skier;

  // the skier's own shadow: a small picture of them from the sun, laid on the snow by the snow shader
  PF.Shadow = class {
    constructor(r, n) { this.r = r; this.rt = new T.WebGLRenderTarget(n, n, { minFilter: T.LinearFilter, magFilter: T.LinearFilter }); this.cam = new T.OrthographicCamera(-3.4, 3.4, 3.4, -3.4, 0.1, 60); this.sc = new T.Scene(); this.sc.background = null; const mk = (sk) => new T.ShaderMaterial({ vertexShader: '#include <skinning_pars_vertex>\nvoid main() { vec3 transformed = position;\n#include <skinbase_vertex>\n#include <skinning_vertex>\ngl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(transformed, 1.0); }', fragmentShader: 'void main() { gl_FragColor = vec4(1.0); }', side: T.DoubleSide }); this.m = mk(); PF.U.uSkT.value = this.rt.texture; this.cc = new T.Color(); }
    draw(sk, scene) {
      const U = PF.U, p = sk.R.position, c = this.cam, s = U.uSun.value; c.position.set(p.x + s.x * 20, p.y + s.y * 20, p.z + s.z * 20); c.lookAt(p); c.updateMatrixWorld(); U.uSkM.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse);
      const r = this.r, par = sk.R.parent, was = r.getRenderTarget(), a = r.getClearAlpha(); r.getClearColor(this.cc); const list = []; const add = (o) => { list.push([o, o.parent]); this.sc.add(o); }; add(sk.R); if (sk.loose) sk.skis.forEach(add); this.sc.overrideMaterial = this.m; r.setRenderTarget(this.rt); r.setClearColor(0, 0); r.clear(); r.render(this.sc, c); this.sc.overrideMaterial = null; for (const [o, q] of list) q.add(o); r.setRenderTarget(was); r.setClearColor(this.cc, a);
    }
  };
})();
