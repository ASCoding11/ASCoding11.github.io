/*
 * Greenroom: the picture. Owns the scene, the camera and the wave you see, puts the surfer on it, and turns what the core says happened into spray and shake.
 *
 *   V = new SF.View(canvas, q)   q: 0 Low, 1 Medium, 2 High
 *   V.wave(W) a new wave   V.update(S, dt, mode, a) then V.render()   V.event(e, S)   V.wear(kit)   V.size()   V.calm (less camera movement)   V.side (menus: leave room)
 * The camera works in the wave's own directions (x along it, s toward the beach, y up) and is turned into the world at the end.
 */
(function () {
  'use strict';
  const SF = window.SF, T = window.THREE, { clamp, lerp, smooth } = SF;
  const ease = (r, dt) => 1 - Math.exp(-r * dt);

  SF.View = class {
    constructor(canvas, q) {
      this.q = q; SF.low = q < 1; const R = this.R = new T.WebGLRenderer({ canvas, antialias: q === 1, alpha: false, powerPreference: 'high-performance', stencil: false }); R.outputColorSpace = T.LinearSRGBColorSpace; R.toneMapping = T.NoToneMapping; R.autoClear = true; R.info.autoReset = true;
      SF.makeTextures(q > 1 ? Math.min(8, R.capabilities.getMaxAnisotropy()) : q > 0 ? 4 : 1); SF.U.uSkT.value = null; SF.U.uSkOn.value = 0;
      this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(62, 16 / 9, 0.12, 6500); this.sky = SF.sky(q); this.scene.add(this.sky); this.ocean = new SF.Ocean(this.scene, q); this.post = q > 1 ? new SF.Post(R) : null; this.calm = false; this.side = 0; this.kit = { r: 0, o: 0, b: 0 }; this.surfer = null; this.land = null; this.landId = '';
      this.shake = 0; this.wet = 0; this.time = 0; this.c = null; this.size();
    }
    wear(kit) { this.kit = Object.assign({}, kit); if (!this.surfer && SF.Surfer) { this.surfer = new SF.Surfer(this.scene, this.kit, this.q); if (SF.Shadow && this.q > 0 && !this.shadow) this.shadow = new SF.Shadow(this.R, this.surfer); } else if (this.surfer) this.surfer.wear(this.kit); }
    size() {
      const w = innerWidth, h = innerHeight, d = window.devicePixelRatio || 1; this.R.setPixelRatio(this.q > 1 ? Math.min(d, 1.75) : this.q > 0 ? Math.min(d, 1.25) : Math.min(d, 1) * 0.8); this.R.setSize(w, h, false); this.w = w; this.h = h; this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
    }
    wave(W) {
      this.W = W; this.ocean.wave(W); SF.setLight(W.place, null, 0, W.dir); this.c = null; this.time = 0; this.dead = 0; this.cut = 0; this.wet = 0; this.inn = 0; this.pk = 1; const id = W.place + '|' + W.dir;
      if (SF.Land && id !== this.landId) { if (this.land) this.land.dispose(); this.land = new SF.Land(this.scene, W.place, W.dir, this.q, W.seed); this.landId = id; } if (this.surfer) this.surfer.reset();
    }
    toWorld(x, s, y, o) { return o.set(-this.W.dir * s, y, -x); }

    // ---- where to look from ----
    camera(S, t, dt, mode, at) {
      const W = this.W, D = W.dir, x = -at.p[2], s = -D * at.p[0], y = at.p[1], H = W.at(W.H, x), snap = !this.c, c = this.c || (this.c = { x, s, y, bx: -5, bs: 2.4, by: 1.5, lx: 4, ls: 0, ly: 0.4, fov: 62, roll: 0, k: 0, sp: 0 }), k = snap ? 1e3 : 1, calm = this.calm ? 0.35 : 1, P = [0, 0, 0];
      const air = S.mode === 'air', lying = S.mode === 'paddle', out = S.mode === 'out', sp = clamp((S.v - 6) / 8, 0, 1); c.sp += (sp - c.sp) * ease(2 * k, dt);
      // follow the board: tight along the wave, softer up and down it, so you see the rider move on the face
      c.x += (x - c.x) * ease(16 * k, dt); c.s += (s - c.s) * ease((air ? 5 : 6) * k, dt); c.y += (y - c.y) * ease((air ? 3.4 : 5) * k, dt);
      let bx, bs, by, lx, ls, ly, fov; const hol = W.at(W.hol, x), tube = S.over || air || mode === 'title' ? 0 : S.tube > 0.3 || (c.k > 0.5 && S.tube > 0.1) || (hol > 0.62 && S.b > 3.3 && S.b < 6 && S.q < 0.85 && Math.abs(S.psi) < 0.9) ? 1 : 0; c.g = (c.g || 0) + (tube - (c.g || 0)) * ease(9, dt); c.k += (c.g - c.k) * ease(8, dt); if (c.k < 0.003) c.k = 0; /* two eases: it sets off gently as well as stopping gently */ this.pk += ((lying ? 1 - 0.85 * S.limb : 0) - this.pk) * ease(snap ? 1e3 : 2.6, dt);
      if (mode === 'title') { // from the channel, looking back at the rider with the wave breaking behind
        const w = Math.sin(this.time * 0.13) * 0.5 + 0.5; bx = lerp(8.5, 5.5, w); bs = lerp(5.4, 7.2, w); by = lerp(0.5, 1.5, w); lx = -2.2; ls = -0.2; ly = 0.75; fov = 50; const wy = SF.height(W, t, c.x + bx, c.s + bs); by = Math.max(by, wy + 0.55 - c.y);
      } else {
        bx = -(3.9 + 0.9 * c.sp + (air ? 0.9 : 0)); bs = 1.6 + 0.45 * c.sp; by = 1.15 + (air ? 0.55 : 0) - 0.10 * c.y; lx = 5; ls = -0.15; ly = 0.42; fov = 61 + 10 * c.sp * calm;
        // when the lip is coming down behind you it would hide you, so the camera comes round to the side and looks in from the beach
        if (!lying) { const e = clamp(W.curl(t + 0.15) - c.x, bx, 0.3), k = clamp((e - bx) / 4.6, 0, 1) * (1 - 0.6 * smooth(0.76, 0.95, hol)); bx = lerp(bx, e, 1 - 0.6 * smooth(0.76, 0.95, hol)); bs = lerp(bs, 5.4, k); by = lerp(by, 1.0, k); lx = lerp(lx, 2.6, k); ls = lerp(ls, -0.5, k); }
        // lying on the board: turned round toward the sea, to watch it come
        const p = this.pk; bx = lerp(bx, -3.5, p); bs = lerp(bs, 2.5, p); by = lerp(by, 1.15, p); lx = lerp(lx, 1.9, p); ls = lerp(ls, -4.0, p); ly = lerp(ly, 0.6, p); fov = lerp(fov, 60, p);
        if (out) { bx -= clamp(S.tm, 0, 2) * 1.2; by += clamp(S.tm, 0, 2) * 0.7; }
        if (c.k > 0.01) { // inside the barrel, behind the rider, looking out
          const T0 = W.tau(t, c.x), open = W.at(W.op, c.x), bk = clamp((open - 0.22 - T0) * S.P, 1.25, 2.7), X2 = c.x - bk, H2 = W.at(W.H, X2), o2 = W.at(W.off, X2), cs = o2 + 0.46 * H2, cy = Math.max(0.40 * H2, 0), kk = smooth(0, 1, c.k);
          bx = lerp(bx, -bk, kk); bs = lerp(bs, cs - c.s + 0.12, kk); by = lerp(by, cy - c.y + 0.05, kk); lx = lerp(lx, 6, kk); ls = lerp(ls, 0.30 * H - (c.s - W.at(W.off, c.x)) * 0.6, kk); ly = lerp(ly, 0.20 * H - c.y * 0.75, kk); fov = lerp(fov, 82, kk);
        }
      }
      if (S.over) { const d = this.dead + this.cut; bx = lerp(bx, -4.4, smooth(0, 1.2, d)); bs = lerp(bs, this.cut ? 9.5 : 4.6, smooth(0, 1.2, d)); by = lerp(by, this.cut ? 2.6 : 2.1, smooth(0, 1.2, d)); lx = lerp(lx, 1, smooth(0, 1, d)); ly = 0.3; fov = 58; }
      const r = (snap ? 1e3 : mode === 'title' ? 1.6 : c.k > 0.05 ? 8 : 3.6); c.bx += (bx - c.bx) * ease(r, dt); c.bs += (bs - c.bs) * ease(r, dt); c.by += (by - c.by) * ease(r, dt); c.lx += (lx - c.lx) * ease(r, dt); c.ls += (ls - c.ls) * ease(r, dt); c.ly += (ly - c.ly) * ease(r, dt); c.fov += (fov - c.fov) * ease(snap ? 1e3 : 3, dt);
      let X = c.x + c.bx, s2 = c.s + c.bs, y2 = c.y + c.by;
      { // never behind the falling lip: out past the furthest it reaches where the camera is, a little sooner than it gets there
        let need = 0; for (const e of [0, 0.35]) { const b = W.b(t + e, X); if (b > 3 && b < 7) for (let i = 7; i < 13; i++) { SF.point(W, t + e, X, i / 16, P); if (P[2] > 0.4) need = Math.max(need, P[1] + 1.0 - s2); } } need = clamp(need, 0, 7) * (1 - smooth(0.05, 0.6, c.k)); c.out = c.out == null || snap ? need : c.out + (need - c.out) * ease(need > c.out ? 11 : 1.8, dt); s2 += c.out * (1 - smooth(0.05, 0.6, c.k)); }
      if (c.k < 0.3) { const h = SF.height(W, t, X, s2); c.f = c.f == null || snap ? h : c.f + (h - c.f) * ease(9, dt); const lo = Math.max(h + 0.35, c.f + 0.55); if (y2 < lo && (lo < c.y + 5 || S.over)) y2 = lo; }
      if (dt > 0) this.shake *= Math.exp(-5 * dt); const q = this.shake * calm, n = (i) => Math.sin(this.time * (31 + i * 7.3) + i * 2) * q, hum = 0.012 * c.sp * calm; const cam = this.cam; this.toWorld(X + n(1) * 0.08, s2 + n(2) * 0.08, y2 + n(3) * 0.10 + Math.sin(this.time * 23) * hum * 0.4, cam.position);
      const L = this.toWorld(c.x + c.lx, c.s + c.ls, c.y + c.ly, this.L || (this.L = new T.Vector3())); cam.up.set(0, 1, 0); cam.lookAt(L); if (!snap && dt > 0) { const want = this.q0 = (this.q0 || new T.Quaternion()).copy(cam.quaternion), max = 2.6 * dt; cam.quaternion.copy(c.q).rotateTowards(want, Math.min(max, c.q.angleTo(want) * ease(26, dt))); } (c.q = c.q || new T.Quaternion()).copy(cam.quaternion); const roll = mode === 'title' ? 0 : (-S.edge * D * 0.055 * c.sp - D * 0.02) * calm * (lying ? 0 : 1); c.roll += (roll - c.roll) * ease(4, dt); cam.rotateZ(c.roll + n(4) * 0.006); const asp = this.w / this.h, F = asp < 1.5 ? clamp(c.fov * (1 + (1.5 - asp) * 0.35), 40, 96) : c.fov; cam.fov = F;
      if (this.side && asp > 1.1) cam.setViewOffset(this.w, this.h, this.w * -0.17, 0, this.w, this.h); else if (cam.view) cam.clearViewOffset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); SF.U.uPx.value = this.R.getDrawingBufferSize(this.sz || (this.sz = new T.Vector2())).y / (2 * Math.tan(F * Math.PI / 360));
    }

    update(S, dt, mode, a) {
      if (!this.W) return; this.time += dt; const U = SF.U; U.uT.value += dt; if (S.over) { this.dead += dt; if (!this.met && this.dead > 1.6) this.onBody(1); if (this.sunk < 0 && this.dead > 1.8) this.onUnder(); } else { this.dead = 0; this.sunk = -1; this.met = false; } const e = (a || 0) * SF.DT, t = this.t = S.t + (S.over ? this.dead : e), W = this.W;
      const at = this.at = SF.where(S); if (!S.over && S.mode !== 'paddle') { at.p[2] -= (S.vx || 0) * e; if (S.mode === 'air') { at.p[1] += S.vy * e; at.p[0] -= W.dir * S.vs * e; } }
      const x = -at.p[2]; this.inn = (this.inn || 0) + ((S.over ? 0 : S.tube) - (this.inn || 0)) * ease(6, dt); U.uIn.value = this.inn;
      this.camera(S, t, dt, mode, at); const B = this.ocean.u; this.hole = (this.hole || 1) + ((S.mode === 'air' ? 0.55 : 1) - (this.hole || 1)) * ease(5, dt); B.uBoard.value.set(at.p[0], at.p[1], at.p[2], S.mode === 'air' || S.over ? 0 : 1); B.uBoardF.value.set(at.f[0], at.f[1], at.f[2]); B.uCut.value.set(at.p[0] + at.n[0] * 0.8, at.p[1] + at.n[1] * 0.8, at.p[2] + at.n[2] * 0.8, mode === 'title' || S.over ? 0 : this.hole);
      if (this.surfer) this.surfer.update(S, dt, at, this); this.ocean.update(S, t, dt, this.cam, at, x); this.sky.position.copy(this.cam.position); if (SF.skyU) SF.skyU.uDrift.value += dt * 0.0011;
      if (this.land) this.land.update(x, W.c * t, dt, this.cam); if (this.shadow) this.shadow.update(at, this.R);
      this.wet *= Math.exp(-(S.tube > 0.5 ? 0.9 : 1.5) * dt); this.blur = this.calm || mode === 'title' ? 0 : smooth(9.5, 15, S.v) * (S.over ? 0 : 1) + (S.boost > 0 ? 0.6 : 0); this.under = S.over && this.sunk >= 0 ? 0.42 * smooth(0.05, 0.25, this.dead - this.sunk) * smooth(0.8, 0.4, this.dead - this.sunk) : 0;
    }
    onBody(k) { this.met = true; if (this.heard) this.heard(k); } // the falling body meets the water: the splash starts here, not when the board lets go
    onUnder() { if (this.sunk < 0) { this.sunk = this.dead; if (this.gone) this.gone(); } } // the waist is a hand deep: only now the wash over the picture, as you can skim down the face in plain sight first
    event(e, S) {
      if (!this.at) return; const o = this.ocean, at = SF.where(S); if (this.surfer && this.surfer.event) this.surfer.event(e, S);
      if (e.t === 'land') { o.burst('splash', S, at, 0.6 + e.into * 0.08); this.shake = Math.max(this.shake, 0.5 + e.into * 0.08); } else if (e.t === 'lip') { o.burst('lip', S, at, clamp(e.into / 7, 0.4, 1.3)); this.shake = Math.max(this.shake, 0.35); } else if (e.t === 'spit') { o.burst('spit', S, at); this.wet = 1; this.shake = 1; }
      else if (e.t === 'in') this.wet = Math.max(this.wet, 0.55); else if (e.t === 'foam') { o.burst('splash', S, at, 0.35); this.shake = Math.max(this.shake, 0.6); } else if (e.t === 'air') o.burst('lip', S, at, 0.6); else if (e.t === 'fall') { /* no burst here: the board's own spray is still in the air, and the splash comes when the body lands */ this.shake = 1.6; this.wet = 1; if (this.surfer) this.surfer.fall(S); if (this.c && this.c.k > 0.25) { this.c = null; this.cut = 1.2; } } // a fall in the barrel cuts to the view from outside: there is no way out through the water
    }
    render() { if (!this.W) return; if (this.shadow) this.shadow.render(); if (this.post) this.post.render(this.scene, this.cam, this.blur, this.wet, this.under); else { this.R.setRenderTarget(null); this.R.render(this.scene, this.cam); } }
    dispose() { for (const k of ['ocean', 'land', 'surfer', 'shadow']) if (this[k] && this[k].dispose) this[k].dispose(); if (this.post) this.post.free(); this.R.dispose(); }
  };
})();
