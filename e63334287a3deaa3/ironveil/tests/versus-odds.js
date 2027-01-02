/* WWII Frontline: Crossroads: HOW MUCH THE PLAYER MATTERS against the computer's soldiers (js/bots.js TB.level, TB.mates). Whole matches, played by a
   CLUMSY PLAYER or by one who does nothing, on a clock of the test's own: the page's time, timers and frames are stepped 33 ms at a time as fast as
   the machine goes, so the numbers are in game time and do not depend on how fast it is. Nothing is drawn. The room is kept inside the page.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/versus-odds.js              the check: a few matches of each kind, loose limits (about 9 minutes)
     ... versus-odds.js --measure --n 20 --lv 0,1,2 --who clumsy,idle --size 4 [--mode hold] [--map hamlet]      the numbers, no limits
     with --measure: --seed N the same dice to begin with (whole matches still drift apart, so compare many of them, not one with one); --nades the player throws his grenades at men 10 to 22 m off, and the throws, kills a throw and
     seconds the other side spend running near one are told; --who none bots against bots, you nowhere in it (for --lv, --size: the sides are even)
   THE CLUMSY PLAYER (SK below): sees what is in front of him within 45 m, takes 0.35 to 0.5 s to notice it, turns slowly, holds his aim well off the man
   and lets it wander, fires in bursts, never takes cover, never uses the rifle or a grenade. When hit from out of sight he turns that way after as
   long. His aim was set so that one against one he does about as the reviewer's beginner did on 23 December 2026 (3 to 12 on Regular, 5 to 4 on Easy). */
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const argv = process.argv.slice(2), opt = (n, d) => { const i = argv.indexOf('--' + n); return i >= 0 ? argv[i + 1] : d; }, measure = argv.includes('--measure');
const BASE = process.env.BASE || 'http://localhost:8765', DB = require('./fakedb.js')();
const SK = { fov: 0.75, see: 45, react: [0.35, 0.5], turn: 3.2, off: +opt('off', 0.22), wander: 0.45, burst: 0.55, rest: 0.4, tol: 0.09 };

/* the page's clock, and the room, in the page itself */
function clock() {
  const real = performance.now.bind(performance), date0 = Date.now(), V = window.__V = { on: false, t: 0, q: [], raf: [], n: 1 };
  const rST = window.setTimeout.bind(window), rSI = window.setInterval.bind(window), rCT = window.clearTimeout.bind(window), rAF = window.requestAnimationFrame.bind(window);
  performance.now = () => (V.on ? V.t : real()); const D = Date.now.bind(Date); Date.now = () => (V.on ? Math.round(V.d0 + V.t) : D());
  window.setTimeout = (f, ms, ...a) => { if (!V.on) return rST(f, ms, ...a); const id = 1e9 + V.n++; V.q.push({ id: id, t: V.t + (+ms || 0), f: () => f(...a) }); return id; };
  window.setInterval = (f, ms, ...a) => { if (!V.on) return rSI(f, ms, ...a); const id = 1e9 + V.n++; V.q.push({ id: id, t: V.t + ms, f: () => f(...a), every: ms }); return id; };
  window.clearTimeout = window.clearInterval = (id) => { if (id >= 1e9) V.q = V.q.filter((x) => x.id !== id); else rCT(id); };
  window.requestAnimationFrame = (f) => { V.raf.push(f); if (!V.on) rAF((t) => { if (V.on) return; const i = V.raf.indexOf(f); if (i >= 0) { V.raf.splice(i, 1); f(t); } }); return 1; };
  V.go = () => { V.t = V.fixed ? 1e6 : real(); V.d0 = V.fixed ? 1.7e12 : D() - V.t; V.on = true; };
  V.step = async (ms) => { V.t += ms; for (const x of V.q.filter((x) => x.t <= V.t).sort((a, b) => a.t - b.t)) { if (V.q.indexOf(x) < 0) continue; if (x.every) x.t = V.t + x.every; else V.q.splice(V.q.indexOf(x), 1); x.f(); } const L = V.raf; V.raf = []; for (const f of L) f(V.t); for (let i = 0; i < 6; i++) await null; };
  const tree = {}; window.__dbAll = () => Promise.resolve(tree); window.__dbGone = () => Promise.resolve();
  window.__dbPut = (ops) => { window.__dbIn(ops.map(([p, v]) => [p, v && v['.sv'] ? Date.now() : v])); return Promise.resolve(); };
}
/* the clumsy player: takes over the input each frame */
function installPlayer(SK) {
  const P = MO.player, I = MO.input, W = MO.weapon, B = window.__p = { path: null, t: 0, tgt: null, seen: 0, need: 0, ex: 0, ey: 0, wT: 0, fT: 0, go: null, goT: 0, look: 0, turnTo: null, turnT: 0 }, rnd = (a) => a[0] + Math.random() * (a[1] - a[0]), g = () => (Math.random() + Math.random() + Math.random() - 1.5) / 0.75 * 0.75;
  MO.on('hurt', (n, x, z) => { if (B.tgt || B.turnTo) return; B.turnTo = { x: x, z: z }; B.turnT = rnd(SK.react); });
  const poll = I.poll; I.poll = (dt) => { poll(dt); I.mx = I.my = 0; I.fire = I.aim = I.sprint = I.crouch = false; if (!P.alive || MO.mp.state !== 'match' || window.__idle) { B.tgt = null; B.path = null; B.go = null; B.lob = null; return; }
    const ex = P.pos.x, ez = P.pos.z, ey = P.pos.y + 1.6, off = (s) => MO.angDiff(P.yaw, Math.atan2(-(s.x - ex), -(s.z - ez)));
    if ((B.look -= dt) <= 0) { B.look = 0.12; let b = null, bd = SK.see; for (const s of MO.enemies.list) { if (!s.alive) continue; const d = Math.hypot(s.x - ex, s.z - ez), w = s === B.tgt ? d * 0.6 : d; if (w >= bd || Math.abs(off(s)) > (s === B.tgt ? 1.4 : SK.fov) || !MO.phys.los(ex, ey, ez, s.x, s.y + 1.25, s.z)) continue; bd = w; b = s; }
      if (b !== B.tgt) { B.tgt = b; B.seen = 0; B.need = rnd(SK.react); B.wT = 0; } }
    const turn = (yaw, v) => { P.yaw += MO.clamp(MO.angDiff(P.yaw, yaw), -v * dt, v * dt); };
    /* --nades: a grenade at a man he sees 10 to 22 m off. He stands and keeps his aim on the spot until it has left his hand */
    if (window.__nades) { B.lobT = (B.lobT || 0) - dt; const q = B.tgt;
      if (!B.lob && q && q.alive && B.seen > B.need && B.lobT <= 0 && W.nades > 0 && !W.reloading && MO.actions.throwT < 0) { const d = Math.hypot(q.x - ex, q.z - ez);
        if (d >= 10 && d <= 22) { let pt = 0, best = 1e9; for (let a = -0.3; a <= 0.6; a += 0.02) { const vy = 13 * Math.sin(a) + 13 * MO.clamp(0.25 - Math.sin(a) * 0.3, 0.05, 0.35), far = 13 * Math.cos(a) * (vy + Math.sqrt(vy * vy + 2 * 9.8 * 1.6)) / 9.8, miss = Math.abs(far - d * 0.85); if (miss < best) { best = miss; pt = a; } }      // (short of him: it bounces on)
          B.lob = { yaw: Math.atan2(-(q.x - ex), -(q.z - ez)) + g() * SK.off * 0.5, pt: pt, t: 3, out: false }; B.lobT = 4; } }
      const L = B.lob; if (L) { turn(L.yaw, SK.turn); P.pitch += MO.clamp(L.pt - P.pitch, -SK.turn * dt, SK.turn * dt); const busy = MO.actions.throwT >= 0;
        if (!L.out && Math.abs(MO.angDiff(P.yaw, L.yaw)) < 0.1 && Math.abs(P.pitch - L.pt) < 0.05) { I.nadeP = true; L.out = true; } else if (L.out && !busy || (L.t -= dt) <= 0 && !busy) B.lob = null; if (B.lob) return; } }
    const s = B.tgt; if (s && s.alive) { B.turnTo = null; B.path = null; B.seen += dt; if (B.seen > B.need) { if ((B.wT -= dt) <= 0) { B.wT = SK.wander; B.ex = g() * SK.off; B.ey = g() * SK.off * 0.6; B.side = Math.random() < 0.3 ? 0 : Math.random() < 0.5 ? -1 : 1; }
        const d = Math.hypot(s.x - ex, s.z - ez), yaw = Math.atan2(-(s.x - ex), -(s.z - ez)) + B.ex, pt = Math.atan2(s.y + 1.2 - ey, d) + B.ey; turn(yaw, SK.turn); P.pitch += MO.clamp(pt - P.pitch, -SK.turn * dt, SK.turn * dt);
        I.aim = d > 18; I.mx = B.side || 0; I.my = d > 25 ? 0.7 : 0; B.fT -= dt; if (B.fT < -SK.rest) B.fT = SK.burst; I.fire = B.fT > 0 && Math.abs(MO.angDiff(P.yaw, yaw)) < SK.tol; } return; }
    if (B.turnTo) { if ((B.turnT -= dt) <= 0) { const y = Math.atan2(-(B.turnTo.x - ex), -(B.turnTo.z - ez)); turn(y, SK.turn); if (Math.abs(MO.angDiff(P.yaw, y)) < 0.2 || B.turnT < -2) B.turnTo = null; } return; }
    /* nobody in sight: towards the fight, as the radar and the sound of it say, or to the ring that is not his side's */
    B.goT -= dt; if (!B.path || !B.path.length || B.goT <= 0) { B.goT = 5; let q = null, bd = 1e9; const H = MO.mp.hold; if (H && H.on()) { for (const p of H.pts) { const d = Math.hypot(p.x - ex, p.z - ez) + (p.o === MO.mp.me.tm ? 60 : 0) + Math.random() * 20; if (d < bd) { bd = d; q = { x: p.x + g() * 4, z: p.z + g() * 4 }; } } if (q && Math.hypot(q.x - ex, q.z - ez) < 5) { B.path = null; turn(P.yaw + 1, 1); B.goT = 0; return; } }
        else for (const s of MO.enemies.list) { if (!s.alive) continue; const d = Math.hypot(s.x - ex, s.z - ez) * (0.7 + Math.random() * 0.6); if (d < bd) { bd = d; q = { x: s.x + g() * 14, z: s.z + g() * 14 }; } }
      q = q || { x: g() * 10, z: g() * 10 }; B.path = MO.phys.path(ex, ez, MO.clamp(q.x, -70, 70), MO.clamp(q.z, -74, 74)) || null; }
    const n = B.path && B.path[0]; if (!n) return; if (Math.hypot(n.x - ex, n.z - ez) < 0.6) { B.path.shift(); return; } const y = Math.atan2(-(n.x - ex), -(n.z - ez)); turn(y, 5); P.pitch *= 0.9; if (Math.abs(MO.angDiff(P.yaw, y)) < 0.7) { I.my = 1; I.sprint = B.path.length > 6; } };
}
/* one match, from the room's Start to the last screen */
async function match([idle, back, seed]) {
  const V = window.__V, up = async (f, s) => { for (let i = 0; i < s * 30; i++) { if (f()) return true; await V.step(33); if (i % 300 === 299) await new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); }); } return false; };
  window.__idle = idle; if (back) document.getElementById('mp-back').click(); await up(() => MO.mp.state === 'lobby', 20); await up(() => false, 1); if (seed != null) { let a = seed >>> 0; window.__rng = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  const G = window.__nades; if (G) G.thrown = G.kills = G.run = 0; document.getElementById('mp-start').click(); if (!await up(() => MO.mp.state === 'match', 20)) return { err: 'no start' };
  const t0 = V.t; let quiet = 0, longest = 0, alive = 0, was = false, fresh = 0; const walk = [], H = MO.mp.hold, empty = [0, 0, 0], spell = [0, 0, 0], sn = new Map(), at = new Map(); let falls = 0, pile = 0; if (!await up(() => { const P = MO.player;
    /* the bots shooting at him: how often three or more were, in the last 2 s before he fell (TB.crowd) */
    for (const b of MO.mp.bots.list) { const o = sn.get(b.uid); if (o !== undefined && o !== b.sn && b.foe === MO.mp.net.uid) at.set(b.uid, V.t); sn.set(b.uid, b.sn); } if (was && !P.alive) { falls++; let n = 0; for (const t of at.values()) if (V.t - t < 2000) n++; if (n > 2) pile++; at.clear(); }
    if (G) { const N = MO.actions.nades.filter((q) => q.on && (!q.by || q.by === MO.mp.net.uid)); if (N.length) for (const b of MO.mp.bots.list) if (b.up && b.tm !== MO.mp.me.tm && b.sp > 4 && N.some((q) => Math.hypot(q.p.x - b.x, q.p.z - b.z) < 8)) G.run += 0.033; }      // (seen from outside, so that it reads the same on the code from before)
    if (H && H.on()) H.pts.forEach((p, i) => { spell[i] = p.o < 0 && !p.n[0] && !p.n[1] ? spell[i] + 0.033 : 0; empty[i] = Math.max(empty[i], spell[i]); }); if (P.alive) { alive += 0.033; const near = MO.enemies.list.some((s) => s.alive && MO.phys.los(P.pos.x, 1.6, P.pos.z, s.x, 1.4, s.z)); if (!was) fresh = V.t; was = true; if (near && fresh) { walk.push((V.t - fresh) / 1000); fresh = 0; } quiet = near ? 0 : quiet + 0.033; longest = Math.max(longest, quiet); } else was = false; return MO.mp.state === 'over'; }, 700)) return { err: 'no end' };
  const sc = MO.mp._.sc(), me = MO.mp.me; return { a: sc[me.tm], b: sc[1 - me.tm], k: me.k, d: me.d, bk: me.bk, falls: falls, pile: pile, s: Math.round((V.t - t0) / 1000), longest: Math.round(longest), empty: H && H.on() ? empty.map(Math.round) : null, walk: walk.reduce((a, q) => a + q, 0) / Math.max(1, walk.length), thrown: G ? G.thrown : 0, boomed: G ? G.kills : 0, ran: G ? G.run : 0 };
}
const open = async (browser, o) => {
  const p = await (await browser.newContext({ serviceWorkers: 'block', viewport: { width: 240, height: 150 } })).newPage(); p.errs = []; p.on('pageerror', (e) => p.errs.push(String(e.stack || e).slice(0, 300)));
  await p.addInitScript(require('./online.js'));
  await p.addInitScript(clock); if (o.seed != null) await p.addInitScript(() => { let a = 1; const first = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; Math.random = () => (window.__rng || first)(); window.__V.fixed = true; });      // (before the page's scripts: some keep Math.random for themselves)
  await p.addInitScript(([db, o]) => { sessionStorage.setItem('ironveil:preview', '1'); localStorage.setItem('ironveil:terms', '1'); localStorage.setItem('ironveil:mpbots', '1'); localStorage.setItem('ironveil:mpbotlv', String(o.lv)); localStorage.setItem('ironveil:mpsize', String(o.size)); localStorage.setItem('ironveil:mpmode', o.mode || 'tdm'); localStorage.setItem('ironveil:mprecord', '{"v":1,"m":9,"p":900}');
    localStorage.setItem('ironveil:save', JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0 }, missions: {}, hintsSeen: { hold: 1 }, seen: {} }));
    const auth = { currentUser: { uid: 'ua' }, onAuthStateChanged: (cb) => { setTimeout(cb, 0); return () => {}; }, signInAnonymously: () => Promise.resolve() }; window.firebase = { apps: [1], initializeApp: () => {}, auth: () => auth, database: () => (window.__db = window.__db || (0, eval)(db)) }; }, [DB.script, o]);
  await p.route('**/netrelay-config.js', (r) => r.fulfill({ contentType: 'text/javascript', body: 'window.RELAY_ROOMS = () => false;' })); await p.route(/fonts\.(googleapis|gstatic)\.com/, (r) => r.abort());
  await p.goto(BASE + '/e63334287a3deaa3/warzone/?map=' + (o.map || 'crossroads')); await p.waitForFunction(() => window.__ready, null, { timeout: 300000 });
  await p.evaluate(([SK, tune]) => { for (const k in tune) { const B = MO.TUNE.bots; if (k === 'level') tune.level.forEach((q, i) => Object.assign(B.level[i], q)); else B[k] = tune[k]; } MO.R.render = () => {}; MO.mp._.TV.afk = 1e9; __V.go(); document.getElementById('mp-go').click(); }, [SK, JSON.parse(opt('tune', '{}'))]); await p.evaluate(installPlayer, SK);
  if (o.nades) await p.evaluate(() => { const G = window.__nades = { thrown: 0, kills: 0, run: 0 }, boom = MO.mp.boom, standing = () => MO.mp.bots.list.filter((b) => b.up && b.tm !== MO.mp.me.tm).length; MO.on('nade', () => G.thrown++); MO.mp.boom = (n, x, y, z) => { const was = standing(); boom(n, x, y, z); if (!n.by || n.by === MO.mp.net.uid) G.kills += was - standing(); }; });
  /* --who none: while the computer's soldiers are worked out you are on neither side and can't be seen or hurt, so both sides are filled with them alike */
  if (o.who === 'none') await p.evaluate(() => { const bots = MO.mp.bots, update = bots.update; bots.update = (dt) => { const me = MO.mp.me, tm = me.tm; me.tm = -1; MO.mp._.protect(1e9); try { update(dt); } finally { me.tm = tm; } }; });
  return p; };
const mean = (L, f) => L.reduce((a, q) => a + f(q), 0) / Math.max(1, L.length), LV = ['Easy', 'Regular', 'Hard'];
const run = async (browser, o, n) => { const p = await open(browser, o), L = []; for (let i = 0; i < n; i++) { const r = await p.evaluate(match, [o.who === 'idle' || o.who === 'none', i > 0, o.seed != null ? o.seed + i : null]); if (r.err) throw new Error(r.err + ' ' + p.errs.join()); L.push(r); } if (p.errs.length) throw new Error(p.errs.join('\n')); await p.context().close();
  return { n: n, win: mean(L, (q) => (q.a > q.b ? 1 : 0)), a: mean(L, (q) => q.a), b: mean(L, (q) => q.b), k: mean(L, (q) => q.k), d: mean(L, (q) => q.d), share: mean(L, (q) => q.k) / Math.max(1, mean(L, (q) => q.a)), s: mean(L, (q) => q.s), quiet: mean(L, (q) => q.longest), walk: mean(L, (q) => q.walk), pile: mean(L, (q) => q.pile) / Math.max(0.01, mean(L, (q) => q.falls)), empty: L[0].empty && [0, 1, 2].map((i) => L.map((q) => q.empty[i]).sort((a, b) => b - a)), all: L.map((q) => q.a + '-' + q.b).join(' '), thrown: mean(L, (q) => q.thrown), boomed: mean(L, (q) => q.boomed), ran: mean(L, (q) => q.ran) }; };
const say = (o, r) => console.log([(o.size + 'v' + o.size), o.mode === 'hold' ? 'hold' : 'tdm', o.map || 'crossroads', LV[o.lv].padEnd(7), o.who.padEnd(6), 'won ' + Math.round(r.win * 100) + '%', 'score ' + r.a.toFixed(1) + '-' + r.b.toFixed(1), 'own ' + r.k.toFixed(1) + (o.mode === 'hold' ? '' : ' (' + Math.round(r.share * 100) + '%)') + ', fell ' + r.d.toFixed(1), Math.round(r.s) + ' s', 'longest quiet ' + Math.round(r.quiet) + ' s', 'first of them in sight ' + r.walk.toFixed(1) + ' s after coming in', o.size > 2 && o.who === 'clumsy' ? 'three or more shooting at him as he fell ' + Math.round(r.pile * 100) + '%' : '', r.empty ? 'A, B, C nobody\'s and empty for at most ' + r.empty.map((q) => q[0]).join(', ') + ' s (over 45 s in ' + r.empty.reduce((a, q) => a + q.filter((t) => t > 45).length, 0) + ' of ' + 3 * r.n + ')' : '', o.nades ? 'grenades thrown ' + r.thrown.toFixed(1) + ', kills a throw ' + (r.boomed / Math.max(0.01, r.thrown)).toFixed(2) + ', the other side ran near one ' + r.ran.toFixed(1) + ' s' : '', measure ? '[' + r.all + ']' : ''].join('  '));
module.exports = { open, match, run };
if (require.main === module) (async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  if (measure) { const L = []; for (const size of opt('size', '4').split(',')) for (const who of opt('who', 'clumsy,idle').split(',')) for (const lv of opt('lv', '0,1,2').split(',')) L.push({ size: +size, who, lv: +lv, mode: opt('mode', ''), map: opt('map', 'crossroads'), nades: argv.includes('--nades'), seed: opt('seed') === undefined ? null : +opt('seed') });
    const work = async () => { while (L.length) { const o = L.shift(); say(o, await run(browser, o, +opt('n', 20))); } }; await Promise.all(Array.from({ length: +opt('pages', 3) }, work)); await browser.close(); return; }
  /* THE CHECK: a few matches of each kind, with limits loose enough not to fail by chance (what 20 a kind gave is in the README). On the main of
     23 December 2026 the first three fail: doing nothing won 100% on Easy and lost only 23 to 29 on Regular, and the player had 11% of his side's kills. */
  console.log('WWII Frontline: Crossroads, how much the player matters'); let failed = 0; const check = (ok, what, more) => { console.log((ok ? '  ok   ' : '  FAIL ') + what + (ok || !more ? '' : '  ' + JSON.stringify(more))); if (!ok) failed++; };
  const KINDS = [[{ size: 4, who: 'idle', lv: 0 }, 4], [{ size: 4, who: 'idle', lv: 1 }, 4], [{ size: 4, who: 'clumsy', lv: 0 }, 12], [{ size: 4, who: 'clumsy', lv: 2 }, 16], [{ size: 1, who: 'clumsy', lv: 1 }, 6], [{ size: 1, who: 'clumsy', lv: 0 }, 10], [{ size: 1, who: 'clumsy', lv: 2 }, 10],
    [{ size: 4, who: 'clumsy', lv: 0, mode: 'hold', map: 'hamlet' }, 8], [{ size: 4, who: 'clumsy', lv: 2, mode: 'hold', map: 'hamlet' }, 8], [{ size: 2, who: 'clumsy', lv: 1 }, 14], [{ size: 3, who: 'clumsy', lv: 1 }, 10], [{ size: 1, who: 'clumsy', lv: 0, mode: 'hold' }, 12]], R = []; const L = KINDS.map((k, i) => [i, ...k]);
  await Promise.all([0, 1, 2].map(async () => { while (L.length) { const [i, o, n] = L.shift(); R[i] = await run(browser, o, n); say(o, R[i]); } }));
  check(R[0].win === 0 && R[0].a < R[0].b * 0.8, 'doing nothing loses clearly on Easy: ' + R[0].all); check(R[1].win === 0 && R[1].a < R[1].b * 0.7, 'and on Regular: ' + R[1].all);
  /* His share is 30 to 33% on Easy (2 January 2027: 30 matches on each of four versions since 24 December), close to the limit, and a dozen matches swing by
     3 points either way. So a short run under the limit is no answer yet: 28 more are played and ALL of them are counted. The limit stays where it was */
  const own = []; for (const i of [2, 3]) { let k = R[i].k * R[i].n, a = R[i].a * R[i].n, n = R[i].n; if (k / a < 0.28) { const o = KINDS[i][0], m = await run(browser, o, 28); say(o, m); k += m.k * m.n; a += m.a * m.n; n += m.n; } own.push({ share: k / a, n: n }); }
  check(own.every((q) => q.share >= 0.28), 'a clumsy beginner has about a third or more of his side\'s kills (' + own.map((q) => Math.round(q.share * 100) + '% of ' + q.n + ' matches').join(', ') + ')');
  check(R[2].win >= 0.33 && R[3].win <= 0.67 && R[2].a / R[2].b > R[3].a / R[3].b, 'he does better on Easy than on Hard: ' + R[2].all + ' / ' + R[3].all); check(R[3].a > R[3].b * 0.45, 'and Hard is no rout'); check(R[4].a > R[4].b * 0.5, 'one against one on Regular he is in the match: ' + R[4].all);
  /* the order of the levels where aim alone did not make one (23 December 2026, 20 a kind on main: one against one Easy 45%, Regular 50%, Hard 25%;
     Strongpoints Easy 67%, Regular 50%, Hard 67%), by the points and not by who won, which swings less from one short run to the next.
     These three are a guard only: runs this short pass on main too. What fails there is in versus-level.js (what they do) and versus-hold.js (the empty place); the levels themselves were set with --measure --n 40) */
  const lead = (q) => (q.a - q.b) / (q.a + q.b); check(lead(R[5]) > lead(R[6]) + 0.08, 'one against one, Easy is easier than Hard: ' + R[5].all + ' / ' + R[6].all);
  check(lead(R[7]) > lead(R[8]) + 0.08, 'and in Strongpoints too: ' + R[7].all + ' / ' + R[8].all);
  const long = [7, 8].reduce((n, i) => n + (R[i].empty || []).reduce((a, q) => a + q.filter((t) => t > 60).length, 0), 0); check(R[7].empty && long <= 5, 'no place in Strongpoints stands empty for more than a minute (5 in 48 at most)', [7, 8].map((i) => R[i].empty));
  /* 25 December 2026. On main before it: half his falls came with three or more shooting at him, and two and three a side on Regular ended 14.8 to 19.1 and 19.8 to 24.7 (24 matches each) */
  const pile = [2, 3, 10].reduce((a, i) => a + R[i].pile, 0) / 3; check(pile < 0.37, 'seldom three or more shooting at him at once: ' + Math.round(pile * 100) + '% of his falls');
  /* and the same here: three a side is about 22 to 23 (2 January 2027, 40 matches), but ten matches gave 19.0 to 23.8 once. A short run under the limit gets 30 more, ALL counted, same limit */
  const near = []; for (const i of [9, 10]) { let a = R[i].a * R[i].n, b = R[i].b * R[i].n, n = R[i].n; if (a <= b * 0.8) { const o = KINDS[i][0], m = await run(browser, o, 30); say(o, m); a += m.a * m.n; b += m.b * m.n; n += m.n; } near.push({ a: a / n, b: b / n, n: n }); }
  check(near.every((q) => q.a > q.b * 0.8), 'two and three a side on Regular he is in the match: ' + near.map((q) => q.a.toFixed(1) + ' to ' + q.b.toFixed(1) + ' in ' + q.n + ' matches').join(', '));
  check(R[11].a > R[11].b * 0.85, 'one against one in Strongpoints on Easy too (before: 122 to 161): ' + R[11].all);
  await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('Error: ' + (e && e.stack || e)); process.exit(1); });
