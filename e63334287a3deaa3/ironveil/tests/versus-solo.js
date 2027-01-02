/* WWII Frontline: Crossroads as a visitor gets it while online play is off (window.WZ_ONLINE false in ../index.html): a fresh browser, signed out, no flags set.
   Nothing asks for the database or the game server, no control is left over that does nothing, and whole matches run against the computer's soldiers: both modes,
   both maps, play again, change the match, leave. An invite link says friends come later. Computer size.
     BASE=http://localhost:8765 node e63334287a3deaa3/ironveil/tests/versus-solo.js      (SHOTS=<folder> also takes pictures) */
const { chromium } = require('playwright');
const BASE = process.env.BASE || 'http://localhost:8765', PAGE = BASE + '/e63334287a3deaa3/warzone/';
let failed = 0; const check = (ok, s, x) => { if (!ok) failed++; console.log((ok ? '  ok   ' : '  FAIL ') + s + (ok || x === undefined ? '' : ': ' + JSON.stringify(x))); };
(async () => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--no-sandbox'] }), errs = [], out = [], own = [];
  const open = async (path, ls) => {
    const p = await (await browser.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.setDefaultTimeout(120000); p.on('pageerror', (e) => errs.push(String(e.stack || e).slice(0, 300)));
    p.on('websocket', (w) => out.push(w.url())); p.on('request', (r) => (r.url().startsWith(BASE) || /^(data|blob):/.test(r.url()) ? own : out).push(r.url())); await p.route((u) => !u.href.startsWith(BASE), (r) => r.abort());
    await p.addInitScript((ls) => { if (!localStorage.getItem('ironveil:save')) for (const k in ls) localStorage.setItem(k, ls[k]); }, Object.assign({ 'ironveil:save': JSON.stringify({ v: 2, settings: { quality: 'low', vol: 0 }, missions: {}, hintsSeen: {}, last: null }) }, ls));
    await p.goto(path); await p.waitForFunction(() => window.__ready); return p; };
  const until = (p, f, a) => p.waitForFunction(f, a, { timeout: 90000, polling: 100 }).then(() => true, () => false), state = (p, s) => until(p, (s) => MO.mp.state === s, s), press = (p, id) => p.evaluate((id) => document.getElementById(id).click(), id);
  const shot = async (p, n) => { if (process.env.SHOTS) await p.screenshot({ path: process.env.SHOTS + '/' + n + '.png', timeout: 60000 }); };
  const words = (p, sel) => p.evaluate((sel) => document.querySelector(sel).innerText.replace(/\s+/g, ' '), sel), buttons = (p, sel) => p.evaluate((sel) => [...document.querySelectorAll(sel + ' button')].filter((b) => b.offsetWidth > 0).map((b) => b.id || b.textContent.trim()), sel);
  const who = (p) => p.evaluate(() => ({ bots: MO.mp.bots.list.length, sides: [0, 1].map((t) => MO.mp.bots.list.filter((b) => b.tm === t).length), others: MO.mp._.others.size, net: [...document.querySelectorAll('#mp-net')].some((e) => e.offsetWidth > 0) }));
  /* a match to its end, with its clock cut short once it is under way; the picture is not drawn, which makes it quick */
  const toEnd = async (p) => { await p.evaluate(() => { MO.R.render = () => {}; __mo.step(200); for (let i = 0; i < 30; i++) __mo.step(60); }); const mid = await who(p); await p.evaluate(() => { MO.mp._.TV.time = 1; if (MO.TUNE.hold) MO.TUNE.hold.time = 1; }); let over = false;
    for (let i = 0; i < 40 && !over; i++) { over = await p.evaluate(() => { __mo.step(10); return MO.mp.state === 'over'; }); if (!over) await p.waitForTimeout(250); } return { mid, over }; };
  console.log('WWII Frontline: Crossroads, as a visitor gets it with online play off');

  const a = await open(PAGE); check(await a.evaluate(() => window.WZ_ONLINE === false && !window.IV_LOCKED), 'a signed-out visitor gets in, and online play is off');
  /* the name on the loading screen wears a speckled mask, which cuts off whatever is outside the title's own box
     (the screen may have finished and gone by now, so it is put back while it is measured) */
  const title = []; for (const width of [1728, 1280]) { await a.setViewportSize({ width, height: 720 }); title.push(await a.evaluate(() => { const b = document.querySelector('#boot'), e = b.querySelector('.boot-mark'), was = b.style.cssText; b.style.setProperty('display', 'block', 'important'); const r = [e.scrollWidth, e.clientWidth]; b.style.cssText = was; return r; })); }
  check(title.every(([need, has]) => has > 0 && need <= has), 'the whole name shows on the loading screen: the longest word needs ' + title.map(([need, has]) => need + ' and has ' + has).join(', '));
  const notice = await a.evaluate(() => { const b = document.getElementById('b-accept'); return !!b && b.offsetWidth > 0; }); check(notice, 'the notice about what is in the game comes first'); if (notice) await a.click('#b-accept');
  check(await until(a, () => document.getElementById('mp-go').offsetWidth > 0), 'then the first screen'); await shot(a, 'solo-first');
  let w = await words(a, '#mp-join'); check(!/room|code|online|friend|connect/i.test(w), 'it says nothing of rooms, codes or friends', w); check((await buttons(a, '#mp-join')).includes('mp-go') && !(await buttons(a, '#mp-join')).some((b) => /quick|code|copy/.test(b)), 'and has no button for them', await buttons(a, '#mp-join'));
  await a.click('#mp-go'); check(await state(a, 'lobby'), 'Set up a match opens the match screen'); await shot(a, 'solo-lobby'); w = await words(a, '#mp-lobby'); check(!/room|\bcode\b|\bhost\b|friend|online|waiting/i.test(w), 'nothing of them there either', w);
  let b = await buttons(a, '#mp-lobby'); check(!b.some((x) => ['mp-copy', 'mp-bt0', 'mp-even'].includes(x)) && ['mp-start', 'mp-mode', 'mp-map', 'mp-swap', 'mp-leave', 'mp-bt1', 'mp-bt2', 'mp-bt3', 'mp-sz1', 'mp-sz4'].every((x) => b.includes(x)), 'only the buttons that do something', b);
  /* each of them changes something on the screen */
  const dead = []; for (const id of ['mp-mode', 'mp-mode', 'mp-bt3', 'mp-bt1', 'mp-bt2', 'mp-sz1', 'mp-sz2', 'mp-sz3', 'mp-sz4', 'mp-r2', 'mp-r1', 'mp-swap', 'mp-swap']) { const look = () => a.evaluate(() => document.getElementById('mp-lobby').innerHTML), was = await look(); await press(a, id); await a.waitForTimeout(60); if (await look() === was) dead.push(id); } check(!dead.length, 'and each of them does', dead);
  check(await a.evaluate(() => !document.getElementById('mp-start').disabled), 'Start is ready at once'); await a.click('#mp-start'); check(await state(a, 'match'), 'the match starts'); await shot(a, 'solo-match');
  let r = await toEnd(a); check(r.mid.bots === 7 && r.mid.sides.slice().sort().join() === '3,4' && !r.mid.others && !r.mid.net, 'four a side: you and seven of the computer\'s', r.mid); check(r.over, 'it runs to its end'); await shot(a, 'solo-over');
  w = await words(a, '#mp-over'); check(!/room|friend|waiting|host/i.test(w), 'the score table says nothing of rooms or friends', w); b = await buttons(a, '#mp-over'); check(b.includes('mp-again') && b.includes('mp-back'), 'with Play again and Change the match', b);
  await a.evaluate(() => { MO.mp._.TV.time = 480; }); await press(a, 'mp-again'); check(await state(a, 'match'), 'Play again starts another'); r = await toEnd(a); check(r.over && r.mid.bots === 7, 'which runs to its end too', r);
  // a match won on kills, not by the clock: the winning kill is the last thing in it, and it has to be on the table as well (the limit is cut to one, and you stand still, so a computer soldier gets it)
  await a.evaluate(() => { MO.mp._.TV.time = 480; window.__lim = MO.mp._.TV.limits; MO.mp._.TV.limits = [0, 1, 1, 1, 1]; }); await press(a, 'mp-again'); await state(a, 'match');
  let won = false; for (const t = Date.now(); Date.now() - t < 120000 && !won;) { won = await a.evaluate(() => { MO.R.render = () => {}; __mo.step(10); return MO.mp.state === 'over'; }); if (!won) await a.waitForTimeout(100); }
  const sums = await a.evaluate(() => { MO.mp._.TV.limits = window.__lim; return [...document.querySelectorAll('#mp-over .mp-col')].map((c) => [+/(\d+)\s*$/.exec(c.querySelector('h3').textContent)[1], [...c.querySelectorAll('.mp-r:not(.hd)')].reduce((n, r) => n + +r.querySelector('em').textContent, 0)]); });
  check(won && sums.length === 2 && sums[0][0] + sums[1][0] === 1 && sums.every((q) => q[0] === q[1]), 'a match won on kills: each side\'s kills on the score table add up to its score', { won, sums });
  await press(a, 'mp-back'); check(await state(a, 'lobby'), 'Change the match leads back'); await a.evaluate(() => { MO.mp._.TV.time = 480; if (MO.TUNE.hold) MO.TUNE.hold.time = 540; }); await press(a, 'mp-mode'); await press(a, 'mp-sz2'); await press(a, 'mp-start'); check(await state(a, 'match'), 'Strongpoints starts, two a side');
  r = await toEnd(a); check(r.mid.bots === 3 && r.over, 'and runs to its end', r); await press(a, 'mp-back'); await state(a, 'lobby'); const map = await a.evaluate(() => MO.mp._.map && document.getElementById('mp-map-l').textContent); await Promise.all([a.waitForNavigation(), press(a, 'mp-map')]); await a.waitForFunction(() => window.__ready);
  check(await state(a, 'lobby') && (await a.evaluate(() => document.getElementById('mp-map-l').textContent)) !== map, 'the other map loads and you are back at the match screen', map); check(!/#/.test(a.url()), 'with no code in the address', a.url());
  await press(a, 'mp-start'); check(await state(a, 'match'), 'a match starts there'); r = await toEnd(a); check(r.over && r.mid.bots === 3 && !r.mid.others, 'and runs to its end', r); await press(a, 'mp-back'); await state(a, 'lobby'); await press(a, 'mp-leave'); check(await state(a, 'join'), 'Leave goes to the first screen'); await a.context().close();

  /* changing your mind: a match quit in its first seconds is over, and doesn't keep the match screen or pull you back in */
  const q = await open(PAGE, { 'ironveil:terms': '1' }); await q.click('#mp-go'); await state(q, 'lobby'); await press(q, 'mp-start'); await state(q, 'match'); await press(q, 'b-quit'); await state(q, 'lobby'); await q.waitForTimeout(600); w = await words(q, '#mp-lobby'); b = await buttons(q, '#mp-lobby');
  check(!/going on in this room/i.test(w) && ['mp-start', 'mp-mode', 'mp-map', 'mp-bt1', 'mp-sz1'].every((x) => b.includes(x)), 'quitting a match right after its start leaves the whole match screen to use', [w, b]);
  await press(q, 'mp-start'); await state(q, 'match'); await press(q, 'b-quit'); await state(q, 'lobby'); await press(q, 'mp-leave'); await state(q, 'join'); await press(q, 'mp-go'); await state(q, 'lobby'); await q.waitForTimeout(1500); check(await q.evaluate(() => MO.mp.state) === 'lobby', 'and leaving, then setting up again, does not drop you back into it');
  check(await q.evaluate(() => !['jobs', 'nerve', 'flank', 'drill', 'tells', 'work', 'climb', 'blast'].some((f) => document.querySelector('script[src*="js/' + f + '.js"]'))), "none of the campaign's own soldier and explosion scripts are loaded"); await q.context().close();

  const c = await open(PAGE + '#mo-4821', { 'ironveil:terms': '1' }); w = await words(c, '#mp-join'); check(/Playing with friends is not open yet/.test(w) && !/#/.test(c.url()), 'an old invite link says friends come later, and what you can do now', [w, c.url()]); await shot(c, 'solo-invite');
  await c.click('#mp-go'); check(await state(c, 'lobby'), 'and you can play from there');
  /* a gun with nothing left for it: the pull that clicks brings up the other one, and with both empty it says where more is; only while online play is off. Past eight pouches the furthest makes way */
  await press(c, 'mp-start'); await state(c, 'match'); await until(c, () => !MO.R.hideWeapon);      // (the gun is out of sight, and deaf to the trigger, for the first half second)
  const dry = await c.evaluate(() => { const W = MO.weapon, o = {}, says = [], msg = MO.hud.msg; MO.hud.msg = (t) => { if (/ammunition/i.test(t)) says.push(t); msg(t); }; MO.R.render = () => {};
    const safe = () => { MO.player.hp = 100; }, run = (n) => { for (let i = 0; i < n; i++) { safe(); W.update(1 / 60); } }, pull = (n) => { for (let i = 0; i < n; i++) { MO.input.fire = true; run(1); MO.input.fire = false; run(1); } };
    const empty = (k) => { W.swap(k); run(60); W.ammo = 0; W.reserve = 0; }, name = () => MO.T(W.name); __mo.step(5); run(60);
    empty(0); o.first = name(); pull(1); run(60); o.then = name(); o.left = W.ammo; o.quiet = says.length;
    window.WZ_ONLINE = true; empty(0); pull(1); run(60); o.online = name(); window.WZ_ONLINE = false; pull(1); run(60);
    empty(1); empty(0); says.length = 0; pull(4); run(60); o.none = name(); o.says = says.slice(); MO.hud.msg = msg;
    const P = MO.player.pos, add = MO.R.scene.children.length; for (let i = 0; i < 8; i++) MO.enemies.drop(P.x + 30 + i, P.z); MO.enemies.drop(P.x + 8, P.z); o.near = MO.R.scene.children.filter((m) => m.visible && Math.abs(m.position.x - P.x - 8) < 0.6 && Math.abs(m.position.z - P.z) < 0.6 && m.position.y < 0.3).length; return o; });
  check(dry.then !== dry.first && dry.left > 0 && !dry.quiet, 'a gun with nothing left for it: the pull that clicks brings up the other one', dry); check(dry.online === dry.first, 'with online play on it only clicks, as before', dry.online);
  check(dry.none === dry.first && dry.says.length === 1 && /fallen leave some/.test(dry.says[0]), 'nothing in either: it stays up and says where more is', dry.says); check(dry.near === 1, 'the ninth pouch lies where its man fell', dry.near); await c.context().close();
  const d = await open(PAGE, { 'ironveil:terms': '1', 'lang:v1': 'es' }); w = await words(d, '#mp-join'); check(/Preparar una partida/i.test(w) && !/Set up|computer|challenge|match/i.test(w), 'in Spanish the first screen is Spanish', w); await d.click('#mp-go'); await state(d, 'lobby'); w = await words(d, '#mp-lobby'); check(!/Start|Computer|ready|Change|Leave|rifle/i.test(w), 'and so is the match screen', w); await shot(d, 'solo-es'); await d.context().close();

  /* on the live site every page also counts its visitors (analytics/tracker.js and Cloudflare's own counter, both off on a local copy) */
  const counts = (u) => /^https:\/\/(www\.)?ascoding11\.(com|github\.io)$/.test(BASE) && /^https:\/\/(static\.cloudflareinsights\.com\/beacon\.min\.js|firestore\.googleapis\.com\/v1\/projects\/rumblekarts\/databases\/\(default\)\/documents\/pv[\/?])/.test(u);
  out.splice(0, out.length, ...out.filter((u) => !/^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(u) && !counts(u))); check(!out.length, 'nothing is asked of any other site but the two fonts: no database, no game server', out.slice(0, 5)); check(!own.some((u) => /colyseus|netrelay|firebase/.test(u)), 'and the scripts for them are not loaded', own.filter((u) => /colyseus|netrelay|firebase/.test(u)));
  check(!errs.length, 'no errors', errs); await browser.close(); console.log(failed ? failed + ' failed' : 'all passed'); process.exit(failed ? 1 : 0);
})().catch((e) => { console.log('  FAIL ' + String(e.stack || e).slice(0, 600)); process.exit(1); });
