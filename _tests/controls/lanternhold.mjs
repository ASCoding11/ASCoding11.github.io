// Tower Defense: a new solo game on Meadow Bend, before the first wave. There is nobody to walk around: what the stick moves is a pointer on the board
const pad = (t, o) => t.eval(o => __pad.set(o || {}), o), press = async (t, o) => { await pad(t, o); await t.run(60); await pad(t); await t.run(60); };
const towers = t => t.eval(() => [...__lh.S.towers.values()].map(w => [w.k, w.gx, w.gz]));
// where a tile is on the screen
const at = (t, gx, gz) => t.eval(([x, z]) => { const v = new THREE.Vector3(__lh.wx(x), 0, __lh.wz(z)).project(__lh.camera); return [(v.x + 1) / 2 * innerWidth, (1 - v.y) / 2 * innerHeight]; }, [gx, gz]);
// a grass tile near the middle; what it is tried with is sold again
const free = async t => { for (const x of [10, 9, 11, 8, 12]) for (const z of [6, 5, 7, 4, 8]) if (await t.eval(([x, z]) => { const r = __lh.build('bolt', x, z); if (r) return false; const w = [...__lh.S.towers.values()].find(w => w.gx === x && w.gz === z); __lh.act(__lh.S, 'me', { k: 's', id: w.id }); __lh.S.money.set('me', 5000); return true; }, [x, z])) return [x, z]; };
export default {
  ready: () => window.__lh && window.__pad && !document.querySelector('#menu').hidden,
  begin: async t => { await t.press('#soloBtn'); await t.run(300); await t.eval(() => { __lh.S.money.set('me', 5000); }); },
  home: () => { const G = __lh.G; G.hover = { x: __lh.wx(10), z: __lh.wz(6), gx: 10, gz: 6 }; },
  playing: () => __lh.G.mode === 'solo' && !__lh.G.paused && document.querySelector('#pause').hidden && !document.querySelector('#hud').hidden,
  resume: t => t.press('#pResume'),
  pause: { shown: () => !document.querySelector('#pause').hidden },
  pos: () => { const h = __lh.G.hover; return h ? [h.x, h.z] : [0, 0]; },
  moving: () => { const h = __lh.G.hover, a = h ? h.x + h.z : 0, b = window.__was; window.__was = a; return b !== undefined && Math.abs(a - b) > 0.02; },
  acts: {
    'picking a tower': { key: 'Digit2', touch: '.tb[data-k="cannon"]', pad: 'rb', seen: () => __lh.G.placing, reset: () => { __lh.G.placing = null; } },
    'the speed': { key: 'KeyF', touch: '#bSpeed', pad: 'lt', seen: () => __lh.S.sp, reset: () => {} }
  },
  touch: { buttons: ['.tb[data-k="bolt"]', '.tb[data-k="frost"]', '.tb[data-k="lens"]', '#bSpeed', '#bMenu', '#bSend'] },
  pad: { first: '#soloBtn', settle: 300 },
  also: {
    'keys on any keyboard, and shortcuts left alone': { sizes: ['computer'], run: async (t, s) => {
      await s.begin(t); const cdp = await t.ctx.newCDPSession(t.page), tap = async (code, key, modifiers = 0) => { for (const type of ['keyDown', 'keyUp']) await cdp.send('Input.dispatchKeyEvent', { type, code, key, modifiers }); await t.run(60); }, placing = () => t.eval(() => __lh.G.placing), sp = () => t.eval(() => __lh.S.sp);
      await tap('Digit3', '"'); t.same(await placing(), 'frost', 'the 3 key on a French keyboard'); await tap('Digit3', '"'); t.same(await placing(), null, 'the 3 key again');
      const a = await sp(); await tap('KeyY', 'f'); t.check(await sp() !== a, 'the key with F printed on it does not change the speed on another layout');
      for (const [m, n] of [[2, 'Ctrl'], [4, 'Cmd']]) { const b = await sp(); await tap('KeyF', 'f', m); t.same(await sp(), b, `${n}+F changes the speed`); await tap('Digit2', '2', m); t.same(await placing(), null, `${n}+2 picks a tower`); }
      // Shift keeps the tower in hand; let go in another window, the page never hears of it
      const [x, z] = await free(t), p = await at(t, x, z), q = await at(t, x, z + 1); await t.page.keyboard.down('Shift'); await t.eval(() => { __clk.away(true); __clk.deaf(true); }); await t.page.keyboard.up('Shift'); await t.eval(() => { __clk.deaf(false); __clk.away(false); }); await t.run(200); if (await t.eval(s.pause.shown)) await s.resume(t);
      await t.press('.tb[data-k="bolt"]'); await t.page.mouse.move(...p); await t.run(60); await t.page.mouse.down(); await t.page.mouse.up(); await t.run(100); t.same((await towers(t)).length, 1, 'towers after a click'); t.same(await placing(), null, 'a tower stays in hand after Shift was let go in another window');
    } },
    'the mouse after a tap on a touch screen': { sizes: ['computer'], run: async (t, s) => {
      await s.begin(t); const [x, z] = await free(t), p = await at(t, x, z), touch = () => t.eval(() => document.body.classList.contains('touch'));
      await t.eval(() => document.querySelector('#view').dispatchEvent(new PointerEvent('pointerdown', { pointerId: 77, pointerType: 'touch', clientX: 5, clientY: 300, bubbles: true }))); await t.eval(() => document.querySelector('#view').dispatchEvent(new PointerEvent('pointerup', { pointerId: 77, pointerType: 'touch', clientX: 5, clientY: 300, bubbles: true }))); t.check(await touch(), 'a tap does not switch to touch');
      await t.page.keyboard.press('Digit1'); await t.page.mouse.move(p[0] - 9, p[1]); await t.page.mouse.move(...p); await t.run(80); t.check(!await touch(), 'the touch layout stays on over the mouse'); t.same(await t.eval(() => [__lh.G.hover.gx, __lh.G.hover.gz]), [x, z], 'the tile under the mouse'); t.check(/Click/.test(await t.eval(() => document.querySelector('#hint').textContent)), 'the note still talks about tapping');
    } },
    'several fingers': { sizes: ['phone', 'sideways'], run: async (t, s) => {
      await s.begin(t); const cdp = await t.ctx.newCDPSession(t.page), ids = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y, id]) => ({ x, y, id })) });
      const [x, z] = await free(t), p = await at(t, x, z), b = await t.mid('.tb[data-k="spark"]'), sp = await t.mid('#bSpeed');
      // one thumb holds the board, the other presses
      await ids('touchStart', [[...p, 1]]); await t.run(60); await ids('touchStart', [[...p, 1], [...b, 2]]); await t.run(60); t.same(await t.eval(() => __lh.G.placing), 'spark', 'picking a tower while a thumb rests on the board'); await ids('touchEnd', [[...p, 1]]); await t.run(60); const w = await t.eval(() => __lh.S.sp);
      await ids('touchStart', [[...p, 1], [...sp, 3]]); await t.run(60); await ids('touchEnd', [[...p, 1]]); await t.run(60); t.check(await t.eval(() => __lh.S.sp) !== w, 'the speed does not change while a thumb rests on the board'); await ids('touchEnd', []); await t.run(500); t.check(await t.eval(() => __lh.S.sp) !== w, 'the speed changed twice for one tap'); await t.eval(() => { __lh.G.placing && document.querySelector('.tb.on, .tb[data-k="' + __lh.G.placing + '"]').click(); }); await t.run(60);
      // two fingers zoom; the one that stays goes on moving the board
      const c = [p[0], p[1]]; await ids('touchStart', [[c[0] - 30, c[1], 1], [c[0] + 30, c[1], 2]]); for (let i = 1; i < 6; i++) { await ids('touchMove', [[c[0] - 30 - i * 14, c[1], 1], [c[0] + 30 + i * 14, c[1], 2]]); await t.run(30); } t.check(await t.eval(() => __lh.G.zoom > 1.5), 'two fingers do not zoom'); await ids('touchEnd', [[c[0] - 100, c[1], 1]]); await t.run(60);
      const a = await t.eval(() => [__lh.G.pan.x, __lh.G.pan.z]); for (let i = 1; i < 6; i++) { await ids('touchMove', [[c[0] - 100 + i * 14, c[1] + i * 10, 1]]); await t.run(30); } const d = await t.eval(() => [__lh.G.pan.x, __lh.G.pan.z]); await ids('touchEnd', []); t.check(Math.hypot(a[0] - d[0], a[1] - d[1]) > 1, 'the finger that stays after a zoom does nothing');
    } },
    'dragging a tower onto the board': { sizes: ['phone', 'sideways'], run: async (t, s) => {
      await s.begin(t); const [x, z] = await free(t); await t.run(400); const p = await at(t, x, z), b = await t.mid('.tb[data-k="cannon"]'), to = [p[0], p[1] + 46];
      const slide = async () => { await t.finger('touchStart', [b]); for (let i = 1; i <= 8; i++) { await t.finger('touchMove', [[b[0] + (to[0] - b[0]) * i / 8, b[1] + (to[1] - b[1]) * i / 8]]); await t.run(30); } await t.page.waitForTimeout(80); /* (the browser itself hands on a sliding finger) */ await t.run(60); };
      await slide(); t.same(await t.eval(() => { const g = __lh.G.ghostAt; return g && [g.gx, g.gz]; }), [x, z], 'where the tower shows under the finger'); await t.picture('drag'); await t.finger('touchEnd'); await t.run(100); t.same(await towers(t), [['cannon', x, z]], 'the tower built where the finger lifts');
      // back over the buttons: nothing is built
      await slide(); await t.finger('touchMove', [b]); await t.page.waitForTimeout(80); await t.run(60); await t.finger('touchEnd'); await t.run(100); t.same((await towers(t)).length, 1, 'towers after a drag that went back');
      // the old way: tap the button, tap the tile, tap it again
      await t.eval(() => { __lh.G.placing && document.querySelector('.tb[data-k="' + __lh.G.placing + '"]').click(); }); const q = await at(t, x, z); await t.eval(() => { __lh.S.towers.clear(); }); await t.run(60); const tap = async m => { await t.finger('touchStart', [m]); await t.run(40); await t.finger('touchEnd'); await t.run(100); }; await tap(b); await tap(q); t.same((await towers(t)).length, 0, 'towers after the first tap on a tile'); await tap(q); t.same(await towers(t), [['cannon', x, z]], 'the tower after the second tap');
      // sell it again: only when the finger lifts on the button
      await tap(q); const sell = await t.mid('#bSell'); await t.finger('touchStart', [sell]); await t.run(40); await t.finger('touchMove', [[sell[0], sell[1] - 120]]); await t.run(40); await t.finger('touchEnd'); await t.run(80); t.same((await towers(t)).length, 1, 'sold although the finger slid away'); await tap(sell); t.same((await towers(t)).length, 0, 'the Sell button');
    } },
    'a controller does the whole job': { sizes: ['computer'], run: async (t, s) => {
      await s.begin(t); await t.eval(() => __pad.plug('ps')); await press(t, { ls: 1 }); const [x, z] = await free(t), see = f => t.eval(f), hint = () => see(() => { const h = document.querySelector('#hint'); return h.hidden ? '' : h.textContent; });
      await t.eval(([x, z]) => { const L = __lh; L.G.hover = { x: L.wx(x), z: L.wz(z), gx: x, gz: z }; }, [x, z]); await press(t, { rb: 1 }); t.same(await see(() => __lh.G.placing), 'bolt', 'R1: the first tower'); await press(t, { rb: 1 }); t.same(await see(() => __lh.G.placing), 'cannon', 'R1: the next tower'); t.check(/✕/.test(await hint()) && /○/.test(await hint()), 'the note does not name ✕ and ○: ' + await hint());
      await press(t, { a: 1 }); t.same(await towers(t), [['cannon', x, z]], '✕ builds'); await press(t, { a: 1 }); t.check(await see(() => __lh.G.sel != null), '✕ on a tower does not pick it'); await t.run(120); await t.picture('pad-tower');
      const lv = () => see(() => [...__lh.S.towers.values()][0].lv), mode = () => see(() => [...__lh.S.towers.values()][0].mode); await press(t, { x: 1 }); t.same(await lv(), 2, 'the level after □'); const m = await mode(); await press(t, { y: 1 }); t.check(await mode() !== m, '△ does not change the aim');
      await press(t, { b: 1 }); t.same(await see(() => __lh.G.sel), null, '○ lets go of the tower'); await press(t, { view: 1 }); t.same((await towers(t)).length, 1, 'Create sells a tower that is not picked'); await press(t, { a: 1 }); await press(t, { view: 1 }); t.same((await towers(t)).length, 0, 'Create sells');
      // the D-pad: one tile a press, and it goes on while it is held
      const cell = () => see(() => [__lh.G.hover.gx, __lh.G.hover.gz]), c = await cell(); await press(t, { right: 1 }); t.same(await cell(), [c[0] + 1, c[1]], 'a tile to the right'); await press(t, { up: 1 }); t.same(await cell(), [c[0] + 1, c[1] - 1], 'a tile up'); await pad(t, { left: 1 }); await t.run(900); await pad(t); t.check((await cell())[0] < c[0] - 2, 'holding the D-pad does not go on'); await t.run(60);
      await pad(t, { lx: -1 }); await t.run(3000); await pad(t); await t.run(60); t.same((await cell())[0], 0, 'the pointer leaves the board'); t.same(await see(() => __lh.G.hover.x === __lh.wx(__lh.G.hover.gx)), true, 'it rests in the middle of a tile');
      await pad(t, { ry: -1 }); await t.run(700); await pad(t); t.check(await see(() => __lh.G.zoom > 1.5), 'the right stick does not zoom in'); await press(t, { rt: 1 }); t.same(await see(() => __lh.S.ph), 'wave', 'R2 sends the wave');
    } },
    'nothing covers the gold': { sizes: ['phone', 'sideways'], run: async (t, s) => {
      const cdp = await t.ctx.newCDPSession(t.page); await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: t.size === 'phone' ? { top: 47, bottom: 34, left: 0, right: 0 } : { top: 0, bottom: 21, left: 47, right: 47 } });
      await s.begin(t); await t.eval(() => { __lh.S.money.set('me', 12620); }); await t.run(300); t.same(await t.eval(() => { const r = q => document.querySelector(q).getBoundingClientRect(), w = r('#waveBox'); return ['#pLives', '#pWave', '#pMoney', '#bSpeed', '#bMenu'].filter(q => { const a = r(q); return Math.min(a.right, w.right) - Math.max(a.left, w.left) > 0 && Math.min(a.bottom, w.bottom) - Math.max(a.top, w.top) > 0; }); }), [], 'under the wave box');
    } },
    'giving gold while it changes': { sizes: ['computer'], run: async (t, s) => {
      await s.begin(t); await t.eval(() => { const { G, Net } = __lh; Net.uid = 'me'; Net.others.set('you', { n: 'Ada', c: '#5ec8ff', j: 2, snaps: [], ts: 0 }); G.mode = 'online'; G.host = true; G.hostUid = 'me'; Net.live = () => true; Net.upd = () => {}; G.S.pl = ['me', 'you']; G.S.money.set('you', 10); Net.refs = null; });
      await t.run(200); const b = await t.mid('#team [data-give]'); await t.page.mouse.move(...b); await t.page.mouse.down(); await t.eval(() => { __lh.S.money.set('me', 4000); }); await t.run(200); await t.page.mouse.up(); await t.run(100); t.same(await t.eval(() => [__lh.S.money.get('me'), __lh.S.money.get('you')]), [3950, 60], 'the gold after a click on +50 while a kill paid out');
      await t.run(200); await t.eval(() => { __lh.S.money.set('you', 777); }); await t.run(200); t.check(/777/.test(await t.eval(() => document.querySelector('#team').textContent)), "the team list shows a teammate's old gold");
    } }
  },
  breaks: [
    { name: 'Shift stays down', find: 'Controls.letGo(()=>{G.keyShift=false;', put: 'Controls.letGo(()=>{', test: 'keys on any keyboard, and shortcuts left alone' },
    { name: 'shortcuts play the game', find: '||e.ctrlKey||e.metaKey||e.altKey)return;', put: ')return;', test: 'keys on any keyboard, and shortcuts left alone' },
    { name: 'a tap switches the mouse off', find: "if(e.pointerType==='mouse'&&touchUI)setTouchUI(false);", put: '', test: 'the mouse after a tap on a touch screen' },
    { name: 'only the first finger presses', find: 'if(now&&!b.disabled)b.click();', put: '', test: 'several fingers' },
    { name: 'a finger that lets go builds nothing', find: "if(f.at&&G.placing===f.b.dataset.k)tapCell(f.at,false);return", put: 'return', test: 'dragging a tower onto the board' },
    { name: 'the team list is made again all the time', find: 'if(key===teamKey&&el.children.length===S.pl.length)', put: 'if(false)', test: 'giving gold while it changes' },
    { name: 'the wave box lies on the gold', find: 'left:calc(242px + env(safe-area-inset-left))', put: 'left:calc(180px + env(safe-area-inset-left))', test: 'nothing covers the gold', size: 'sideways' },
    { name: 'the D-pad steps once', find: 'if(PC.step&&(PC.t-=dt)<=0)', put: 'if(false)', test: 'a controller does the whole job' }
  ]
};
