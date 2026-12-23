// A test player who moves about the city: Fly.to(x, z) swings there down the streets, Fly.wander() goes round and round, Fly.stop()
window.Fly = (function () {
  var B = { on: false, goal: null, wp: null, hd: [0, 1], n: {} }, C = TL.City, sg = Math.sign;
  B.to = function (x, z, y) { B.goal = { x: x, z: z, y: y }; B.on = true; B.wp = null; }; B.wander = function () { B.goal = null; B.on = true; B.wp = null; }; B.stop = function () { B.on = false; TL.In.fake = null; };
  function near(b) { return [Math.round(b.c.x / C.CX), Math.round(b.c.z / C.CZ)]; }
  window.__bot = function (dt) {
    if (window.__bot2) window.__bot2(dt); if (!B.on) return; var P = TL.G.player; if (!P || !P.b) return; var b = P.b, L = C.cur, k = TL.In.fake = {}, w = B.wp, x = b.c.x, z = b.c.z; if (!w) { w = near(b); B.at = w; w = B.wp = w; }
    var X = B.wp[0] * C.CX, Z = B.wp[1] * C.CZ, d = Math.hypot(X - x, Z - z); if (d < 24) { var i = B.wp[0], j = B.wp[1], o = [[0, 1], [1, 0], [0, -1], [-1, 0]].filter(function (q) { return i + q[0] > L.i0 && i + q[0] < L.i0 + L.nx && j + q[1] > L.j0 && j + q[1] < L.j0 + L.nz && !(q[0] === -B.hd[0] && q[1] === -B.hd[1]); }), q;
      if (B.goal) { o.sort(function (a, c) { function s(v) { return Math.hypot((i + v[0]) * C.CX - B.goal.x, (j + v[1]) * C.CZ - B.goal.z); } return s(a) - s(c); }); q = o[0]; if (Math.hypot(B.goal.x - x, B.goal.z - z) < 75) q = null; } else q = Math.random() < .6 && o.some(function (v) { return v[0] === B.hd[0] && v[1] === B.hd[1]; }) ? B.hd : o[Math.floor(Math.random() * o.length)]; if (q) { B.hd = q; B.wp = [i + q[0], j + q[1]]; } }
    var gx = B.wp[0] * C.CX, gz = B.wp[1] * C.CZ; if (B.goal && Math.hypot(B.goal.x - x, B.goal.z - z) < 75) { gx = B.goal.x; gz = B.goal.z; if (Math.hypot(gx - x, gz - z) < (B.near || 6)) { B.on = false; TL.In.fake = null; return; } }
    var a = Math.atan2(gx - x, gz - z), e = TL.M.wrap(a - TL.Cam.yaw); k.up = true; k.look = [-TL.M.clamp(e, -.06, .06), 0]; k.sprint = true; if (b.mode === 'ground' && b.t > .2) k.jump = Math.floor(TL.G.time * 60) % 8 === 0; if (b.mode === 'wall' && b.t > .8) k.jump = Math.floor(TL.G.time * 60) % 8 === 0; if (B.style) B.style(k, b);
  };
  return B;
})();
