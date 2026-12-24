/* Swaphop: the course and the movement, with no drawing in it, so tests/course.mjs can run it on its own (window.SH).
   A block is a box: x, z its middle, y its top, w × h × d its size, and a kind:
     solid  always there      A orange, solid while S.side is 0      B blue, solid while S.side is 1
     kill   sends you back    cp a checkpoint pad                    end the finish
   Every jump turns S.side over. mv: { ax, amp, per, ph } makes a block slide; where it is depends on the time alone.
   ROUTE is the way through, block by block: the test bot follows it, so keep it right when changing the course. */
(function () {
  'use strict';
  const P = { RUN: 7, ACC: 60, AIR: 26, STOP: 70, G: 27, JUMP: 9.7, FALL: 24, COYOTE: 0.1, BUFFER: 0.12, HW: 0.32, H: 1.65, DT: 1 / 120 };
  const BLOCKS = [], ROUTE = [], PADS = [];
  let ex = 0, ey = 0, ez = 0;                              // the far edge of the last block: the next is measured from it

  function put(kind, o) { const b = Object.assign({ kind, x: 0, y: 0, z: 0, w: 3, h: 1, d: 3, i: BLOCKS.length, skip: false }, o); b.x0 = b.x; b.z0 = b.z; b.y0 = b.y; BLOCKS.push(b); return b; }
  // the next block on the way: gap from the last one's edge, dx sideways, dy up
  function next(kind, gap, o) { o = o || {}; const d = o.d || 3, b = put(kind, Object.assign({}, o, { x: ex + (o.dx || 0), y: ey + (o.dy || 0), z: ez + gap + d / 2, d })); ex = b.x; ey = b.y; ez = b.z + d / 2; ROUTE.push(b); return b; }
  function pad(name, tip, col) { const b = next('cp', PADS.length ? 2.6 : 0, { w: 7, d: 6, dx: -ex, col }); b.stage = PADS.length; b.name = name; b.tip = tip; PADS.push(b); return b; }
  // a red brick standing on a block: sx, sz from its middle
  function kill(on, sx, sz, w, d, h, mv) { return put('kill', { x: on.x + sx, y: on.y + h, z: on.z + sz, w, h, d, mv }); }

  pad('Warm up', 'Get to the finish. Watch the gaps.', 0x39c05a);
  next('solid', 2.4, { col: 0xf4ead2 }); next('solid', 2.6, { col: 0x18b5a4, dx: 1.5 }); next('solid', 2.8, { col: 0x9a6bff, dx: -2, dy: 0.6 }); next('solid', 2.8, { col: 0xf4ead2, dx: 0.5, dy: 0.6 });

  pad('Swap', 'Every jump swaps the orange and blue blocks.', 0x39c05a);
  next('B', 2.4, { w: 4, d: 4 }); next('A', 2.4, { w: 4, d: 4 }); next('B', 2.6, { dx: 1.5 }); next('A', 2.6, { dx: -2 }); next('B', 2.8, { dy: 0.6 });

  pad('Red bricks', 'Red sends you back to the last green pad.', 0x39c05a);
  let b = next('solid', 2.4, { w: 6, d: 4, col: 0xf4ead2 }); kill(b, 1.6, 0, 2.8, 1, 1.6); b.aim = -1.6;
  b = next('A', 2.4, { w: 6, d: 4 }); kill(b, -1.6, 0, 2.8, 1, 1.6); b.aim = 1.6;
  b = next('B', 2.4, { w: 6, d: 4 }); kill(b, 1.6, 0, 2.8, 1, 1.6); b.aim = -1.6;
  next('solid', 2.6, { w: 3, d: 6, col: 0x9a6bff });

  pad('Two hops', 'The next block is orange. Which jump makes it solid?', 0x39c05a);
  next('A', 2.4, { w: 4 }); next('solid', 2.4, { col: 0x18b5a4, w: 4, d: 4 }); next('B', 2.4, { dx: 1 }); next('solid', 2.6, { col: 0xf4ead2, w: 4, d: 4, dx: -1 }); next('B', 2.6, { dy: 0.6 });

  pad('Sliders', 'Moving blocks swap too. Time it.', 0x39c05a);
  next('solid', 2.4, { col: 0x9a6bff, w: 4, mv: { ax: 'x', amp: 2.6, per: 4.6, ph: 0 } }); next('A', 2.4, { w: 4, mv: { ax: 'x', amp: 2.2, per: 4.6, ph: 0.25 } });
  next('solid', 2.4, { col: 0xf4ead2, w: 4, d: 4 }); next('A', 2.4, { w: 4, mv: { ax: 'x', amp: 2.6, per: 4, ph: 0.5 } });

  pad('Up and out', 'Last climb. Do not stop to think.', 0x39c05a);
  for (let i = 0; i < 6; i++) next(i % 2 ? 'A' : 'B', 1.7, { dx: [1.6, 1.2, -1.6, -2.2, 1, 1][i], dy: 1, w: 3.4 });
  b = next('solid', 2.2, { w: 7, d: 7, col: 0x18b5a4 }); kill(b, 0, 0, 1.6, 1, 1.3, { ax: 'x', amp: 2.4, per: 3, ph: 0 }); b.cross = true;
  const END = next('end', 2.4, { w: 7, d: 7, dy: 0.4, col: 0xffc414 });

  const S = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, on: null, side: 0, t: 0, run: 0, going: false, falls: 0, pad: 0, best: 0, coy: 0, buf: 0, held: false, won: false, ev: [] };
  const inp = { x: 0, z: 0, jump: false };                 // the way to go (world axes, length up to 1) and the jump button
  function place(b, t) { if (!b.mv) return; const o = Math.sin((t / b.mv.per + b.mv.ph) * Math.PI * 2) * b.mv.amp; b[b.mv.ax] = b[b.mv.ax + '0'] + o; }
  const there = b => b.kind === 'A' ? S.side === 0 : b.kind === 'B' ? S.side === 1 : true;
  const hit = (b, x, y, z) => x + P.HW > b.x - b.w / 2 && x - P.HW < b.x + b.w / 2 && z + P.HW > b.z - b.d / 2 && z - P.HW < b.z + b.d / 2 && y < b.y && y + P.H > b.y - b.h;
  const wall = (x, y, z) => { for (const b of BLOCKS) if (b.kind !== 'kill' && !b.skip && there(b) && hit(b, x, y, z)) return b; return null; };

  function spawn(i) { const p = PADS[i]; Object.assign(S, { x: p.x, y: p.y, z: p.z - 1.5, vx: 0, vy: 0, vz: 0, on: p, side: 0, coy: 0, buf: 0, pad: i }); for (const b of BLOCKS) b.skip = false; S.ev.push({ type: 'spawn' }); }
  function reset() { Object.assign(S, { run: 0, going: false, falls: 0, won: false }); spawn(0); }
  function die() { S.falls++; S.ev.push({ type: 'die', x: S.x, y: S.y, z: S.z }); spawn(S.pad); }

  function step() {
    const dt = P.DT; S.t += dt;
    for (const b of BLOCKS) if (b.mv) { const ox = b.x, oz = b.z; place(b, S.t); if (S.on === b) { S.x += b.x - ox; S.z += b.z - oz; } }
    if (S.won) return;
    if (!S.going && (inp.x || inp.z || inp.jump)) S.going = true; if (S.going) S.run += dt;
    // running: straight to the wanted speed on the ground, gently in the air
    const wx = inp.x * P.RUN, wz = inp.z * P.RUN, dx = wx - S.vx, dz = wz - S.vz, d = Math.hypot(dx, dz), a = (S.on ? (inp.x || inp.z ? P.ACC : P.STOP) : P.AIR) * dt, k = d > a ? a / d : 1; S.vx += dx * k; S.vz += dz * k;
    // jumping: a press just before landing or just after an edge still counts; letting go early makes a smaller jump
    if (inp.jump && !S.held) S.buf = P.BUFFER; else S.buf -= dt; S.coy = S.on ? P.COYOTE : S.coy - dt;
    if (S.buf > 0 && S.coy > 0) {
      S.vy = P.JUMP; S.on = null; S.buf = S.coy = 0; S.side = 1 - S.side; S.ev.push({ type: 'jump' });
      for (const b of BLOCKS) if ((b.kind === 'A' || b.kind === 'B') && there(b) && hit(b, S.x, S.y, S.z)) b.skip = true;   // it came back around you: you can leave it
    }
    if (!inp.jump && S.held && S.vy > 4) S.vy = 4; S.held = inp.jump;
    S.vy = Math.max(-P.FALL, S.vy - P.G * dt);
    let b;
    if ((b = wall(S.x + S.vx * dt, S.y + 0.001, S.z))) S.vx = 0; else S.x += S.vx * dt;
    if ((b = wall(S.x, S.y + 0.001, S.z + S.vz * dt))) S.vz = 0; else S.z += S.vz * dt;
    const ny = S.y + S.vy * dt, was = S.on; b = wall(S.x, ny, S.z); S.on = null;
    if (b) { if (S.vy <= 0 && S.y >= b.y - 0.3) { S.y = b.y; S.on = b; if (!was) S.ev.push({ type: 'land', v: -S.vy }); } S.vy = 0; } else S.y = ny;
    for (const q of BLOCKS) { if (q.skip && !hit(q, S.x, S.y, S.z)) q.skip = false; if (q.kind === 'kill' && hit(q, S.x, S.y, S.z)) return die(); }
    if (S.on && S.on.kind === 'cp' && S.on.stage > S.pad) { S.pad = S.on.stage; S.side = 0; S.ev.push({ type: 'pad' }); }
    if (S.on && S.on.kind === 'end') { S.won = true; S.vx = S.vz = 0; S.ev.push({ type: 'win' }); }
    if (S.y < PADS[S.pad].y - 9) die();
  }
  window.SH = { P, BLOCKS, ROUTE, PADS, END, S, inp, step, reset, spawn, there, place };
  reset(); S.ev.length = 0;
})();
