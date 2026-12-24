// A bot runs the whole course with the game's real movement, starting at 24 different moments, so no change to the course can
// make it impossible. Also checks the rules. No browser:   node e63334287a3deaa3/swaphop/tests/course.mjs
import assert from 'node:assert/strict'; import fs from 'node:fs'; import vm from 'node:vm';
const code = fs.readFileSync(new URL('../core.js', import.meta.url), 'utf8');
const make = () => { const w = {}; vm.runInNewContext(code, { window: w }); return w.SH; };

function play(delay, limit = 150) {
  const G = make(), { S, inp, P, ROUTE, BLOCKS } = G, until = f => { for (let i = 0; i < 120 * 12; i++) { if (f()) return true; G.step(); S.ev.length = 0; } return false; };
  for (let i = 0; i < delay * 120; i++) G.step(); S.going = false; S.run = 0;
  const go = (x, z) => { const dx = x - S.x, dz = z - S.z, d = Math.hypot(dx, dz); if (d < 0.12) { inp.x = inp.z = 0; return true; } const k = Math.min(1, d / 0.6) / d; inp.x = dx * k; inp.z = dz * k; return false; };
  for (let i = 0; i + 1 < ROUTE.length; i++) {
    const a = ROUTE[i], b = ROUTE[i + 1], f0 = S.falls, want = b.kind === 'A' ? 0 : b.kind === 'B' ? 1 : -1, where = `block ${i + 1} (${b.kind}, after pad ${S.pad + 1})`;
    if (want >= 0 && (1 - S.side) !== want) {               // one extra hop on the spot first
      assert.ok(a.kind !== 'A' && a.kind !== 'B', where + ' needs an extra hop from a block that would vanish');
      inp.x = inp.z = 0; inp.jump = true; G.step(); assert.ok(until(() => { if (S.vy < 0) inp.jump = false; return S.on; }), where); inp.jump = false;
    }
    if (a.cross) { const k = BLOCKS.find(q => q.kind === 'kill' && q.mv); go(a.x, a.z - 2.6); assert.ok(until(() => (go(a.x - 2.8, a.z - 2.6), Math.abs(S.x - (a.x - 2.8)) < 0.2 && k.x > a.x + 1)), where + ' crossing'); assert.ok(until(() => go(a.x - 2.8, a.z + 2.4)), where + ' crossing'); }
    const lane = () => a.x + (a.aim || 0), edge = () => a.z + a.d / 2 - 0.15;
    assert.ok(until(() => go(lane(), a.z + a.d / 2 - 1.3)) || S.falls > f0, where + ': no run-up');
    if (b.mv) assert.ok(until(() => { go(lane(), a.z + a.d / 2 - 1.3); const at = { ...b }; G.place(at, S.t + 0.75); return Math.abs(at.x - S.x) < 1; }), where + ': never lines up');
    let up = false; const landed = until(() => {
      if (S.falls > f0) return true; const tx = b.x + (b.aim || 0), dx = up ? tx - S.x : 0, dz = b.z - (b.cross ? 2.5 : 0) - S.z, d = Math.hypot(dx, dz) || 1; inp.x = dx / d * Math.min(1, d); inp.z = dz / d * Math.min(1, d);
      if (S.z > edge() && !up) { up = true; inp.jump = true; } if (up && S.vy < 0) inp.jump = false; return up && S.on === b; });
    inp.jump = false; assert.ok(landed && S.falls === f0, `${where}: missed it, started at ${delay}s`);
    if (S.run > limit) assert.fail('too slow');
  }
  assert.ok(S.won, 'reached the finish'); return S.run;
}
const times = []; for (let i = 0; i < 24; i++) times.push(play(i * 0.37));
console.log(`ok  the course can be finished without a fall from 24 starts, in ${Math.min(...times).toFixed(1)} to ${Math.max(...times).toFixed(1)} s`);

{ const G = make(), { S, inp } = G; inp.jump = true; G.step(); assert.equal(S.side, 1); for (let i = 0; i < 200; i++) G.step(); assert.equal(S.side, 1, 'holding jump must not keep jumping'); console.log('ok  a jump swaps the sides once'); }
{ const G = make(), { S, inp } = G; inp.z = 1; for (let i = 0; i < 400; i++) G.step(); assert.ok(S.falls >= 1); assert.equal(S.pad, 0); assert.equal(S.side, 0); console.log('ok  walking off the edge sends you back to the pad'); }
{ const G = make(), { S, ROUTE, P } = G;                    // no swap block can be skipped by one long jump over it
  const air = 2 * P.JUMP / P.G + 0.1, far = P.RUN * air; ROUTE.forEach((a, i) => { const c = ROUTE[i + 2]; if (!c || !/^[AB]$/.test(ROUTE[i + 1].kind)) return; const gap = (c.z - c.d / 2) - (a.z + a.d / 2) - 2 * P.HW; assert.ok(gap > far * 0.98, `block ${i + 1} can be jumped over: ${gap.toFixed(2)} against ${far.toFixed(2)}`); }); console.log('ok  no swap block can be jumped over'); }
{ const G = make(), { S, inp, BLOCKS } = G, b = BLOCKS.find(q => q.kind === 'B'); Object.assign(S, { x: b.x, y: b.y - 0.5, z: b.z, vy: 0, on: G.PADS[0], coy: 0.1 }); inp.jump = true; G.step(); assert.ok(b.skip, 'caught inside'); for (let i = 0; i < 60; i++) G.step(); assert.ok(Number.isFinite(S.y)); console.log('ok  a block that comes back around you lets you out'); }
