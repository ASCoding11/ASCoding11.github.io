/* WWII Frontline: Crossroads: the computer's soldiers get away from a live grenade (js/bots.js duck). One page, on the clock of versus-odds.js: a real match
   against bots, a real grenade in MO.actions.nades, and the bots' own update. You are safe and idle, and every bot but the one looked at is down.
   On the code from before it, the first two checks (both levels) and the one he hears must fail, and the rest pass. With the site served:
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/versus-nades.js        (CHROME=/path/to/chrome) */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const { open } = require('./versus-odds.js');
let bad = 0; const check = (ok, name, x) => { if (!ok) bad++; console.log((ok ? '  ok   ' : '  FAIL ') + name + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };

/* into a match, and the tools the checks use (in the page) */
async function set() {
  const V = window.__V, up = async (f, s) => { for (let i = 0; i < s * 30; i++) { if (f()) return true; await V.step(33); } return false; };
  window.__idle = true; await up(() => MO.mp.state === 'lobby', 20); await up(() => false, 1); document.getElementById('mp-start').click(); if (!await up(() => MO.mp.state === 'match', 20)) throw new Error('no start');
  const B = MO.mp.bots, ph = MO.phys, foe = () => B.list.find((b) => b.tm !== MO.mp.me.tm); await up(() => false, 2); await up(() => foe() && foe().up, 20); MO.mp._.protect(1e9);      // (after you have come in, which sets it)
  /* the widest open ground: the same place every time */
  let at = null; for (let x = -60; x <= 60; x += 3) for (let z = -64; z <= 64; z += 3) { let r = 13; for (let k = 0; k < 24 && (!at || r > at.r); k++) { const a = k / 24 * 6.283; let q = 0; while (q < r && ph.walkable(x + Math.sin(a) * q, z + Math.cos(a) * q)) q += 0.5; r = Math.min(r, q); } if (!at || r > at.r) at = { x: x, z: z, r: r }; }
  const no = foe().i, N = window.N = { at: at, pin: true,
    bot: () => B.list.find((b) => b.i === no),
    /* a man at the middle of the ground, looking along `yaw`, with nothing to do */
    put(yaw) { MO.actions.reset(); for (const q of B.list) if (q.i !== no) { q.up = false; q.backT = 1e9; } const b = N.bot(); Object.assign(b, { x: at.x, z: at.z, y: 0, yaw: yaw, hp: 100, up: true, safeT: 0, hurtT: 9, foe: '', path: null, lookT: 0, seenT: -99, hideT: 0 }); if (b.nades) { b.nades.length = 0; b.to = ''; } N.pin = true; return b; },
    /* a grenade lying d metres off, `off` radians round from where he looks; `by` whose it is */
    drop(off, d, by) { const b = N.bot(), a = b.yaw + off, n = MO.actions.launch(at.x - Math.sin(a) * d, 0.05, at.z - Math.cos(a) * d, 0, 0, 0, 3.2, false); n.by = by || MO.mp.net.uid; return n; },
    /* one frame. A man with nothing to do is held where he is (his own walk would take him out of it by luck), but not once he is running from a grenade */
    async frame() { const b = N.bot(); if (N.pin && b && b.up && !b.to) { b.path = [{ x: b.x, z: b.z }]; b.pathT = 1e9; } await V.step(33); },
    async burst(L) { let far = 0, knew = false; for (let i = 0; i < 150 && L.some((n) => n.on); i++) { await N.frame(); const b = N.bot(); far = Math.max(far, Math.hypot(b.x - at.x, b.z - at.z)); knew = knew || !!(b.nades && b.nades.length); } for (let i = 0; i < 3; i++) await N.frame(); const b = N.bot(); return { up: b.up, hp: Math.round(b.hp), far: +far.toFixed(1), knew: knew }; },
    rows() { const out = []; (function find(o) { if (!o || typeof o !== 'object') return; if (o.b && o.bc) out.push(...Object.values(o.b)); else Object.values(o).forEach(find); })(N.tree); return out; } };
  N.tree = await window.__dbAll(); return at.r;
}
const six = async (two) => { const L = []; for (let k = 0; k < 6; k++) { N.put(k * 1.047); const g = two ? [N.drop(1.15, 1.6), N.drop(-1.15, 1.6)] : [N.drop(0, 1.5)]; L.push(await N.burst(g)); } return L; };
const still = async (cases) => { const L = []; for (const c of cases) { const b = N.put(0.4), mate = MO.mp.bots.list.find((q) => q.tm === b.tm && q !== b); L.push(await N.burst([N.drop(c.off, c.d, c.own ? mate.uid : '')])); } return L; };

(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  console.log('WWII Frontline: Crossroads, getting away from a grenade');
  for (const [lv, name] of [[1, 'Regular'], [2, 'Hard'], [0, 'Easy']]) {
    const p = await open(browser, { size: 2, lv: lv }), r = await p.evaluate(set); if (r < 10) throw new Error('no open ground: ' + r);
    if (lv) {
      const one = await p.evaluate(six, false); check(one.filter((q) => q.up).length >= 5, name + ': a grenade he sees 1.5 m off, six ways: ' + one.filter((q) => q.up).length + ' of 6 get away', one);
      const two = await p.evaluate(six, true); check(two.filter((q) => q.up).length >= 4, name + ': two, one either side: ' + two.filter((q) => q.up).length + ' of 6 get away', two);
    }
    if (lv === 1) {
      const own = await p.evaluate(still, [{ off: 0, d: 1.5, own: true }]); check(own[0].up && own[0].far < 0.3, 'his own side\'s grenade: he carries on', own);
      const un = await p.evaluate(still, [{ off: Math.PI, d: 1.5 }, { off: 0, d: 7.5 }]); check(un.every((q) => q.far < 0.3 && !q.knew), 'one behind him that has not bounced, or one 7.5 m off: he carries on', un);
      const heard = await p.evaluate(async () => { const b = N.put(0.4), n = N.drop(Math.PI, 2.5); n.bounces = 1; return N.burst([n]); }); check(heard.up && heard.far > 2, 'one behind him that he hears bounce: he gets away', heard);
      const after = await p.evaluate(async () => { N.put(0); await N.burst([N.drop(0, 1.5)]); const b = N.bot(); if (!b.up) { N.put(0); await N.burst([N.drop(0, 5.5)]); } N.pin = false; const s = { x: N.bot().x, z: N.bot().z }; let ok = false; for (let i = 0; i < 90 && !ok; i++) { await N.frame(); const q = N.bot(); ok = Math.hypot(q.x - s.x, q.z - s.z) > 1; } return { up: N.bot().up, ok: ok }; });
      check(after.up && after.ok, 'afterwards he goes on: walking again within 3 s', after);
      const judge = await p.evaluate(async () => { N.put(0); N.drop(0, 4.5); for (let i = 0; i < 36; i++) await N.frame(); const rows = N.rows(); N.pin = false; const net = MO.mp.net, was0 = net.judge; MO.mp.bots.list = []; net.judge = () => false; await N.frame(); net.judge = was0;      // (as on a page that has just become the judge: no bots of its own, only the last rows)
        for (let i = 0; i < 45 && !N.bot(); i++) await N.frame(); const b = N.bot(); if (!b) return { err: 'not taken over' }; const was = { x: b.x, z: b.z, up: b.up }; let far = 0; for (let i = 0; i < 90; i++) { await N.frame(); far = Math.max(far, Math.hypot(N.bot().x - was.x, N.bot().z - was.z)); } return { up: was.up, far: +far.toFixed(1), rows: rows }; });
      check(judge.up && judge.far > 0.5, 'a new page takes them over while he runs: he moves within 3 s', { up: judge.up, far: judge.far, err: judge.err });
      check(judge.rows && judge.rows.length > 0 && judge.rows.every((q) => q.length === 17 && q.every((v) => typeof v === 'number')), 'what is sent of a bot: the same 17 numbers', judge.rows);
    }
    if (lv === 0) { const e = await p.evaluate(still, [{ off: 0, d: 1.5 }]); check(!e[0].up && e[0].far < 0.3, 'Easy: he never moves for one', e); }
    check(!p.errs.length, name + ': no script errors', p.errs); await p.context().close();
  }
  await browser.close(); console.log(bad ? bad + ' FAILED' : 'all passed'); process.exit(bad ? 1 : 0);
})().catch((e) => { console.log('Error: ' + (e && e.stack || e)); process.exit(1); });
