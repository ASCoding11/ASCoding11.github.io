/* WWII: Frontline, the campaign only: the hands that do the work while you hold E at an objective.

   Until 28 December 2026 the only thing that moved was the bar on the screen: the gun stayed up in both hands while the
   charge planted itself. Now the gun goes down on its sling and the hands do the job, along the same 2.4 seconds the bar
   takes: a block of explosive gets its time pencil screwed in, the safety pin comes out and the block is pushed home; the
   bridge's wires are cut one at a time; plans are rolled, tied and put away; a flare's cap comes off and its cord is pulled.

   mission.js says what is being worked on (M.workT) and how far it has got (M.workK, 0 to 1): this file only shows it and
   changes nothing about how long it takes. A target says which job with `work` ('cut', 'papers', 'flare'; none = a charge).
   The hands wait while they are wanted for something else (a reload, a throw, a knife, the other gun), and let go of E and
   the gun is back up in a fifth of a second. Everything is in the camera's space, in metres. */
(() => {
  'use strict';
  const MO = window.MO, WK = MO.work = { u: 0, k: 0, kind: '', on: false }, PI = Math.PI;
  const VO = { layer: 1, cast: false, receive: false, ao: false }, IN = 0.24, OUT = 0.2;
  const ease = MO.smoother, sat = MO.sat, V3 = THREE.Vector3, Q4 = THREE.Quaternion;
  const eul = (x, y, z) => new Q4().setFromEuler(new THREE.Euler(x || 0, y || 0, z || 0, 'YXZ'));
  const K = (t, x, y, z, rx, ry, rz) => ({ t: t, p: new V3(x, y, z), q: eul(rx, ry, rz) });
  function part(parent, fn) { const g = new THREE.Group(), b = new MO.Builder(); fn(b); b.build(g, VO); parent.add(g); return g; }
  /* put o where the keys say at time t */
  function track(o, keys, t) {
    let i = 0; while (i < keys.length - 2 && t > keys[i + 1].t) i++;
    const a = keys[i], b = keys[i + 1], k = ease(sat((t - a.t) / (b.t - a.t)));
    o.position.lerpVectors(a.p, b.p, k); o.quaternion.slerpQuaternions(a.q, b.q, k);
  }
  const seg = (k, a, b) => ease(sat((k - a) / (b - a)));      // 0 before a, 1 after b, eased between
  const p1 = new V3(), q3 = new V3(), q1 = new Q4(), q2 = new Q4(), AX = new V3(0, 1, 0), AZ = new V3(0, 0, 1);
  const ROUT = K(0, 0.3, -0.46, -0.3, 0.3, -0.3, 0.3), LOUT = K(0, -0.32, -0.44, -0.3, 0.3, 0.3, -0.3);
  /* the left hand on the thing the right one holds: `y` up its length, turned `a` about it; w = how much of it is that and not the hand's own keys */
  function onto(l, r, y, a, flip, w, ox, oz) {
    p1.set(ox || 0, y, oz || 0).applyQuaternion(r.quaternion).add(r.position);
    q1.copy(r.quaternion); if (flip) q1.multiply(q2.setFromAxisAngle(AZ, PI)); q1.multiply(q2.setFromAxisAngle(AX, a));
    l.position.lerp(p1, w); l.quaternion.slerp(q1, w);
  }
  /* a strip bent round a circle of radius r in the plane across Y: a band, a turn of cord */
  function ring(b, mat, r, y, t, col) { b.add(new THREE.TorusGeometry(r, t, 5, 22), mat, MO.xf(0, y, 0, PI / 2, 0, 0), col); }

  const KINDS = {
    /* a half-pound block in its waxed card with tin ends, and the pencil that sets it off */
    charge: {
      wide: true,
      build(S) {
        const TOP = 0.088, H = 0.15;
        S.block = part(S.r, (b) => {
          b.box('paint_olive', 0.045, H, 0.045, 0, TOP - H / 2, 0, { ch: 0.003, col: [2.5, 2.1, 1.15] });
          for (const y of [TOP - 0.003, TOP - H + 0.003]) b.box('steel_dark', 0.0466, 0.008, 0.0466, 0, y, 0, { ch: 0.002, col: 2.2 });
          b.box('paint_olive', 0.0456, 0.012, 0.0456, 0, TOP - 0.022, 0, { ch: 0.002, col: [0.35, 0.33, 0.25] });      // the printed band
          b.cyl('steel_dark', 0.0072, 0.0072, 0.006, 0, TOP + 0.003, 0, { seg: 12, col: 1.6 });      // the well the pencil goes in
        });
        const pencil = (b, y) => {
          b.cyl('brass', 0.0036, 0.0036, 0.034, 0, y + 0.017, 0, { seg: 10 }); b.cyl('paint_olive', 0.0041, 0.0041, 0.036, 0, y + 0.052, 0, { seg: 10, col: [3, 1.5, 0.9] });
          b.cyl('steel_dark', 0.0044, 0.0044, 0.004, 0, y + 0.036, 0, { seg: 10, col: 2 });
        };
        S.pen = part(S.block, (b) => pencil(b, 0)); S.pen.position.y = TOP;
        S.lpen = part(S.l, (b) => pencil(b, 0)); S.lpen.rotation.z = PI; S.lpen.position.y = 0.052;      // the same one, still in the left hand
        const pin = (b) => { b.cyl('steel_dark', 0.0011, 0.0011, 0.03, 0, 0.012, 0, { seg: 6, col: 3 }); b.add(new THREE.TorusGeometry(0.0095, 0.0012, 5, 16), 'steel_dark', MO.xf(0, 0.036, 0), 3); };
        S.lpin = part(S.l, pin); S.top = TOP;
      },
      R: [K(0, 0.11, -0.2, -0.36, 0.1, -0.35, 0.8), K(0.13, 0.06, -0.105, -0.38, 0.12, -0.3, 1.05), K(0.3, 0.056, -0.1, -0.378, 0.1, -0.28, 1.08), K(0.52, 0.06, -0.102, -0.38, 0.13, -0.3, 1.04),
        K(0.6, 0.064, -0.1, -0.38, 0.12, -0.3, 1.02), K(0.74, 0.056, -0.096, -0.36, 0.05, -0.25, 0.8), K(0.8, 0.05, -0.09, -0.33, 0.05, -0.2, 0.62), K(0.91, 0.03, -0.12, -0.5, -0.35, -0.1, 0.4), K(1, 0.05, -0.42, -0.46, -0.5, -0.1, 0.4)],
      L: [K(0, -0.24, -0.26, -0.33, 0.3, 0.4, -0.9), K(0.16, -0.14, -0.1, -0.36, 0.2, 0.3, -1.3), K(0.66, -0.15, -0.07, -0.34, 0.1, 0.4, -1.2), K(0.8, -0.27, -0.3, -0.3, 0.3, 0.5, -0.8), K(1, -0.3, -0.46, -0.3, 0.3, 0.5, -0.8)],
      pose(S, k) {
        // the pencil goes in, then two turns of the wrist (the hand slips back between them), then the pin comes out along its length
        const w = seg(k, 0.12, 0.24) * (1 - seg(k, 0.6, 0.7)), t1 = seg(k, 0.29, 0.37), b1 = seg(k, 0.375, 0.41), t2 = seg(k, 0.415, 0.5), pull = seg(k, 0.56, 0.64);
        onto(S.l, S.r, S.top + 0.056 + 0.03 * (1 - seg(k, 0.2, 0.29)) + 0.05 * pull, S.turn - 0.45 + 0.8 * t1 - 0.8 * b1 + 0.8 * t2 - 0.25 * pull, true, w);
        const inn = k >= 0.29; S.lpen.visible = !inn; S.pen.visible = inn; S.pen.rotation.y = -(t1 + t2) * 0.8; S.lpin.visible = k > 0.52;
      }
    },
    /* the plans: turned up into a roll like a blind, a band pushed on, and down inside the jacket */
    papers: {
      wide: true, lwide: true,
      build(S) {
        S.roll = part(S.r, (b) => {
          b.cyl('paper', 0.0285, 0.0285, 0.36, 0, 0.115, 0, { seg: 22 });
          for (const y of [-0.0655, 0.2955]) for (const r of [0.024, 0.017, 0.01]) b.add(new THREE.TorusGeometry(r, 0.0009, 4, 22), 'paper', MO.xf(0, y, 0, PI / 2, 0, 0), 0.35);      // the turns, seen from the end
        });
        S.band = part(S.r, (b) => ring(b, 'leather', 0.0288, 0.125, 0.003, [1.5, 0.35, 0.3]));
        S.sheet = part(S.root, (b) => {      // hangs a metre long: `pose` says how much of it is left
          b.box('paper', 0.33, 1, 0.0008, 0, -0.5, 0, { col: 1.06 });
          const ink = (x, y, w, h, c) => b.box('paint_dark', w, h, 0.0003, x, y, 0.0006, { col: c || [0.5, 0.7, 1.4] });
          for (const y of [-0.12, -0.9]) ink(0, y, 0.28, 0.006); for (const x of [-0.14, 0.14]) ink(x, -0.51, 0.0016, 0.78);
          ink(-0.05, -0.3, 0.12, 0.006); ink(-0.05, -0.62, 0.12, 0.006); ink(-0.11, -0.46, 0.0016, 0.32); ink(0.01, -0.46, 0.0016, 0.32); ink(0.06, -0.5, 0.1, 0.005); ink(0.075, -0.72, 0.0016, 0.3); ink(-0.02, -0.76, 0.18, 0.005);
          ink(0.1, -0.82, 0.05, 0.02, [1.6, 0.4, 0.3]);
        });
      },
      R: [K(0, 0.17, -0.2575, -0.465, 0.2, 0, 1.5), K(0.12, 0.125, -0.12, -0.55, 0.1, 0.05, 1.5), K(0.62, 0.125, -0.115, -0.55, 0.1, 0.05, 1.52), K(0.78, 0.11, -0.115, -0.53, 0.1, 0, 1.42), K(0.88, 0.1, -0.165, -0.49, 0.1, 0, 0.9), K(1, 0.05, -0.4575, -0.335, 0.3, 0, 0.35)],
      L: [K(0, -0.2, -0.3175, -0.445, 0.2, 0, -1.5), K(0.8, -0.2, -0.155, -0.51, 0.1, 0.2, -1.3), K(0.92, -0.22, -0.375, -0.43, 0.2, 0.3, -1), K(1, -0.26, -0.4775, -0.365, 0.2, 0.3, -1)],
      pose(S, k) {
        // three turns of both wrists, the fingers slipping back between them; the sheet comes up by what each turn takes
        let up = 0, w = 0;
        for (let i = 0; i < 3; i++) { const a = 0.13 + i * 0.155, t = seg(k, a, a + 0.1); up += t; w += t - (i < 2 ? seg(k, a + 0.105, a + 0.15) : seg(k, 0.6, 0.66)); }
        const len = 0.33 * (1 - up / 3); S.sheet.visible = len > 0.004; S.sheet.scale.set(1, Math.max(0.004, len), 1);
        p1.set(0, 0.115, 0).applyQuaternion(S.r.quaternion).add(S.r.position); S.sheet.position.set(p1.x, p1.y, p1.z - 0.0285); S.sheet.quaternion.setFromAxisAngle(AZ, Math.atan2(-S.r.position.y + p1.y, -(S.r.position.x - p1.x)) + PI);
        S.r.quaternion.multiply(q1.setFromAxisAngle(AX, -0.75 * w)); S.roll.rotation.y = 0;
        // the band is in the left hand: along to the middle with it, and back without
        const mid = seg(k, 0.63, 0.7) * (1 - seg(k, 0.72, 0.8)); S.band.visible = k > 0.7;
        onto(S.l, S.r, 0.23 - 0.105 * mid, S.turn, true, 1 - seg(k, 0.76, 0.86));
      }
    },
    /* a signal rocket in its tube: the cap off the top, the toggle off its clip, up at the sky, and one hard pull */
    flare: {
      wide: true,
      build(S) {
        S.tube = part(S.r, (b) => {
          b.cyl('paint_grey', 0.0285, 0.0285, 0.27, 0, 0.055, 0, { seg: 22, col: [1.5, 1.5, 1.45] }); b.cyl('paper', 0.0289, 0.0289, 0.05, 0, 0.12, 0, { seg: 22, col: 0.9 });
          for (const y of [-0.078, 0.188]) b.cyl('steel_dark', 0.0297, 0.0297, 0.006, 0, y, 0, { seg: 22, col: 1.8 });
          b.cyl('steel_dark', 0.024, 0.024, 0.002, 0, 0.1905, 0, { seg: 20, col: 0.3 });      // down the mouth of it
        });
        const cap = (b, y) => { b.cyl('paint_red', 0.0305, 0.0305, 0.03, 0, y, 0, { seg: 22, col: 1.1 }); b.cyl('steel_dark', 0.007, 0.007, 0.03, 0, y + 0.03, 0, { seg: 12, col: 2 }); };
        S.cap = part(S.r, (b) => cap(b, 0.186)); S.lcap = part(S.l, (b) => cap(b, -0.036)); S.lcap.rotation.z = PI;
        S.tog = part(S.root, (b) => b.cyl('leather', 0.0068, 0.0068, 0.05, 0, 0, 0, { seg: 12, col: [1.6, 1.2, 0.7] }));
        S.cord = part(S.root, (b) => b.cyl('canvas', 0.0016, 0.0016, 1, 0, 0.5, 0, { seg: 6, col: 1.6 }));
      },
      R: [K(0, 0.16, -0.36, -0.46, 0.1, -0.3, 0.4), K(0.12, 0.1, -0.165, -0.56, 0.1, -0.3, 0.42), K(0.42, 0.105, -0.165, -0.56, 0.1, -0.3, 0.38), K(0.6, 0.11, -0.12, -0.58, -0.05, -0.3, 0.24), K(0.8, 0.115, -0.045, -0.6, -0.2, -0.3, 0.16), K(0.9, 0.115, -0.04, -0.6, -0.2, -0.3, 0.16), K(1, 0.115, -0.025, -0.58, -0.12, -0.3, 0.16)],
      L: [K(0, -0.22, -0.4, -0.44, 0.2, 0.3, -1), K(0.34, -0.17, -0.04, -0.52, 0.2, 0.3, -1.3), K(0.46, -0.32, -0.38, -0.44, 0.2, 0.3, -1.2), K(0.62, 0.02, -0.27, -0.54, 0.1, 0.2, -1.35), K(0.88, 0.05, -0.2, -0.56, 0.1, 0.2, -1.4), K(0.98, -0.03, -0.36, -0.47, 0.1, 0.2, -1.2), K(1, -0.03, -0.38, -0.47, 0.1, 0.2, -1.2)],
      pose(S, k) {
        const w = seg(k, 0.08, 0.19) * (1 - seg(k, 0.27, 0.35)), off = k >= 0.27, tw = seg(k, 0.2, 0.26);
        onto(S.l, S.r, 0.222 + 0.05 * (1 - seg(k, 0.1, 0.19)) + 0.07 * seg(k, 0.27, 0.32), S.turn - 0.4 + 0.7 * tw, true, w);
        S.cap.visible = !off; S.lcap.visible = off && k < 0.47; S.cap.rotation.y = -0.7 * tw;
        // the toggle hangs from the foot of the tube until the hand has it
        const got = seg(k, 0.56, 0.64); p1.set(0, -0.081, 0).applyQuaternion(S.r.quaternion).add(S.r.position);
        S.tog.position.set(p1.x, p1.y - 0.07, p1.z).lerp(S.l.position, got); S.tog.quaternion.setFromAxisAngle(AZ, PI / 2).slerp(S.l.quaternion, got);
        const d = q3.copy(S.tog.position).sub(p1), L = d.length() || 1; S.cord.position.copy(p1); S.cord.scale.set(1, L, 1); S.cord.quaternion.setFromUnitVectors(AX, d.multiplyScalar(1 / L));
      }
    },
    /* the bridge's firing wires: bunched in the left hand, and the pliers through them one at a time */
    cut: {
      wide: false, AT: [0.27, 0.58, 0.9],
      build(S) {
        const PIV = 0.075; S.half = [];
        for (const s of [-1, 1]) {
          const g = part(S.r, (b) => {
            b.cyl('rubber', 0.0052, 0.0046, 0.125, 0.0056 * s, -0.085, 0, { seg: 10, col: [2.6, 0.7, 0.5] }); b.cyl('steel', 0.0042, 0.0046, 0.026, 0.004 * s, -0.012, 0, { seg: 10, rz: 0.18 * s });
            b.cyl('steel', 0.0095, 0.0095, 0.0045, 0, 0, 0.0024 * s, { seg: 16 , rx: PI / 2 }); b.box('steel', 0.0068, 0.034, 0.008, -0.0036 * s, 0.021, 0, { ch: 0.0015 });
          });
          g.position.y = PIV; S.half.push(g);
        }
        // wire bends: out of the hand it arches over and falls away to the charge, and the cut ends hang below the fist, each a little differently
        const SKIN = ['paint_red', 'rubber', 'paint_blue'], TINT = [1.3, 1.6, 1.8], ARCH = [
          [[0, 0, 0], [0, 0.016, -0.002], [0.001, 0.034, -0.031], [0.011, 0.038, -0.09], [0.033, 0.017, -0.167], [0.068, -0.017, -0.242], [0.102, -0.048, -0.296]],
          [[0, 0, 0], [0, 0.016, -0.002], [0.002, 0.04, -0.031], [0.018, 0.051, -0.089], [0.045, 0.032, -0.165], [0.077, -0.003, -0.24], [0.109, -0.045, -0.295]],
          [[0, 0, 0], [0, 0.016, -0.002], [0.01, 0.034, -0.029], [0.034, 0.044, -0.086], [0.067, 0.028, -0.161], [0.097, -0.008, -0.236], [0.116, -0.041, -0.293]]
        ];
        S.held = part(S.l, (b) => { for (let i = 0; i < 3; i++) {
          const x = (i - 1) * 0.0046, z = 0.002 * (i % 2), o = i - 1;
          b.add(MO.tube([[x, 0.09, z], [x, 0.03, z], [x, -0.04, z], [x + 0.012 + 0.006 * o, -0.1, z + 0.006], [x + 0.055 + 0.018 * o, -0.19, 0.02 - 0.008 * o], [x + 0.13 + 0.03 * o, -0.3, 0.03]], 0.0018, 7), SKIN[i], null, TINT[i]);
          b.cyl('brass', 0.0008, 0.0008, 0.004, x, 0.0915, z, { seg: 5 });
        } });
        S.top = [0, 1, 2].map((i) => {
          const g = part(S.l, (b) => { b.add(MO.tube(ARCH[i], 0.0018, 7), SKIN[i], null, TINT[i]); });
          g.position.set((i - 1) * 0.0046, 0.0905, 0.002 * (i % 2)); return g;
        });
      },
      R: [K(0, 0.24, -0.26, -0.33, 0.1, -0.2, 0.9), K(0.16, 0.13, -0.085, -0.37, 0.05, -0.2, 1.15), K(1, 0.13, -0.085, -0.37, 0.05, -0.2, 1.15)],
      L: [K(0, -0.16, -0.32, -0.36, 0.1, 0.2, -0.3), K(0.14, -0.07, -0.13, -0.39, 0.1, 0.15, -0.5), K(0.93, -0.066, -0.125, -0.39, 0.1, 0.15, -0.46), K(1, -0.09, -0.16, -0.38, 0.15, 0.15, -0.4)],
      pose(S, k) {
        let near = 0, shut = 0;
        this.AT.forEach((t, i) => {
          near = Math.max(near, seg(k, t - 0.12, t - 0.04) * (1 - seg(k, t + 0.015, t + 0.07))); shut = Math.max(shut, seg(k, t - 0.03, t) * (1 - seg(k, t + 0.02, t + 0.07)));
          // cut: the far end jumps back the way it was pulled from, and is gone
          const f = sat((k - t) / 0.07), g = S.top[i]; g.visible = f < 1; g.rotation.set(-0.35 * Math.sqrt(f), 0, (-0.1 - 0.12 * i) * Math.sqrt(f)); g.position.set((i - 1) * 0.0046 + 0.05 * f * f, 0.0905 - 0.03 * f * f, 0.002 * (i % 2) - 0.19 * f * f);
        });
        p1.set(0, 0.0905, 0).applyQuaternion(S.l.quaternion).add(S.l.position); q3.set(0, 0.104, 0).applyQuaternion(S.r.quaternion); p1.sub(q3);      // where the hand is when the jaws are on the wires
        S.r.position.lerp(p1, near * 0.999); S.half[0].rotation.z = -0.17 * (1 - shut); S.half[1].rotation.z = 0.17 * (1 - shut);
      }
    }
  };

  const SETS = WK.sets = {};
  function make(kind) {
    const D = KINDS[kind], H = MO.gunModel.buildFists(D.wide, !!D.lwide), S = { D: D, root: new THREE.Group(), r: H.rhand, l: H.lhand, turn: 0.4 };
    S.root.add(S.r); S.root.add(S.l); D.build(S); S.root.visible = false; MO.R.camera.add(S.root); return S;
  }
  /* at a mission's start and at every checkpoint: the hands empty, and the sets this mission's jobs need built while it loads */
  WK.reset = () => {
    drop();
    for (const t of MO.level.targets || []) { const n = t.work || 'charge'; if (KINDS[n] && !(n in SETS)) try { SETS[n] = make(n); } catch (e) { MO.errors.push('working hands: ' + (e && e.message || e)); SETS[n] = null; } }
  };
  function drop() { if (WK.u > 0) MO.weapon.stowK = 0; for (const n in SETS) if (SETS[n]) SETS[n].root.visible = false; WK.u = 0; WK.k = 0; WK.on = false; WK.kind = ''; }
  /* after weapon.js and actions.js have had their turn this frame */
  WK.update = (dt) => {
    const M = MO.mission, W = MO.weapon, P = MO.player, t = M.workT, thr = MO.actions.throwT >= 0;
    if (!P.alive || MO.R.hideWeapon) { if (WK.u > 0) drop(); return; }
    const free = !thr && !W.reloading && W.canThrow();
    if (t && free) { const n = t.work || 'charge'; if (n !== WK.kind && WK.u <= 0) WK.kind = n; WK.on = n === WK.kind && !!SETS[n]; if (WK.on) WK.k = M.workK; }
    else {
      if (WK.on && !t && M.workDone) WK.k = 1;      // finished, not let go: the hands are already on their way down
      WK.on = false;
    }
    if (!WK.on && WK.u <= 0) return;
    WK.u = WK.on ? Math.min(1, WK.u + dt / IN) : Math.max(0, WK.u - dt / OUT);
    const S = SETS[WK.kind], u = ease(WK.u);
    if (!S || WK.u <= 0) { const s = thr ? W.stowK : 0; drop(); W.stowK = s; return; }
    W.stowK = thr ? Math.max(W.stowK, u) : u;
    S.root.visible = true; track(S.r, S.D.R, WK.k); track(S.l, S.D.L, WK.k); S.D.pose(S, WK.k);
    if (u < 1) { S.r.position.lerp(ROUT.p, 1 - u); S.l.position.lerp(LOUT.p, 1 - u); }
  };
})();
