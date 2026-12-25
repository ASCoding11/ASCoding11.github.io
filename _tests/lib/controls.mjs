// What every action game's controls have to do. A game's own file (_tests/controls/<folder>.mjs) only says where to look:
//   ready, flags            as in _tests/games/
//   begin(t)                from the menu into play, with nothing around that can hurt the player; must work at every size
//   playing()               true while the game listens to the player
//   pos()                   where the player is, [x, y] on the ground (or anything that changes when they move)
//   home()                  put the player back in a safe place with room to run (where there is little of it)
//   moving()                how fast they are going right now (0 when they stand)
//   view()                  which way they look (a number), when the game has a free camera
//   keys: { go: 'KeyW' }    the key that moves you
//   acts: { name: { key | mouse | touch | pad, seen(), reset(), frames, rest } }   an action, every way to do it, and a number or word that changes when
//                           it happens. frames: how many it may take from the press (1: the very next one; `frames` beside `acts` is for all of them)
//   touch: { stick, look, buttons: [] }                            selectors; stick and buttons as the player sees them
//            float: true        the stick is wherever the thumb lands in that box (then `stick` is the box, and only its middle counts for the notch)
//            hold: '#right'     no stick: the button that moves you while it is held
//            words: ['#tip']    lines of text that must not lie on the buttons
//            area: true         that is no button but the whole screen: you go where the finger is
//            field()            [left, top, right, bottom] of the playing field on the canvas: nothing may cover it
//   pad: { first, start, look }                                    first: the button a menu starts on. start: how many times down to it (0)
//   two: { begin(t), pos(), go: [,], acts: { name: { pad, seen(i) } } }      two players at one screen, each with a controller: pos() is [[x, y], [x, y]]
//   also: { name: async (t, s) => {} }                         checks for a fault only this game had; { sizes: ['phone'], run } for one with fingers
//   pause: { shown() }                                             true while the pause menu is up
// (functions that take `t` run in the test, the others in the page)
import { Stop } from './play.mjs';
const FRAME = 1000 / 60;
// two quick taps, then two fingers moving apart: the page itself stays where it is
async function pageStays(t, W, [x, y]) {
  await t.run(300); const p0 = [x, Math.min(W[1] - 40, y)]; for (let i = 0; i < 2; i++) { await t.finger('touchStart', [p0]); await t.run(30); await t.finger('touchEnd'); await t.run(60); }
  const [mx, my] = [W[0] / 2, W[1] / 2]; await t.finger('touchStart', [[mx - 30, my], [mx + 30, my]]); for (let i = 1; i < 6; i++) { await t.finger('touchMove', [[mx - 30 - i * 12, my], [mx + 30 + i * 12, my]]); await t.run(30); } await t.finger('touchEnd'); await t.run(100);
  const z = await t.eval(() => [visualViewport.scale, scrollX, scrollY, Math.round(visualViewport.offsetTop)]); t.same(z, [1, 0, 0, 0], 'the page zoomed or scrolled (scale, across, down)');
}
const insets = { phone: { top: 47, bottom: 34, left: 0, right: 0 }, sideways: { top: 0, bottom: 21, left: 47, right: 47 } };
const pad = (t, o) => t.eval(o => __pad.set(o), o || {});
const speed = (t, s) => t.eval(s.moving);
// how many frames until `seen` changes, after `doIt`
async function frames(t, seen, doIt, max = 40) {
  const a = JSON.stringify(await t.eval(seen)); await doIt();
  for (let i = 1; i <= max; i++) { await t.run(FRAME); if (JSON.stringify(await t.eval(seen)) !== a) return i; }
  return Infinity;
}
async function quick(t, name, how, a, down, up) {
  await home(t, t.S); if (a.reset) await t.eval(a.reset); await t.run(a.rest || 900); const n = await frames(t, a.seen, down); await t.run(FRAME * 2); await up(); t.notes.push(`${name} ${n === Infinity ? 'never' : n}`);
  const most = a.frames || t.S.frames || 1; t.check(n <= most, n === Infinity ? `${name} does nothing (${how})` : `${name} takes ${n} frames from the press (${how}), ${most} at most`);
}
// lift one finger of several (touchEnd names the finger that goes up)
const lift = (t, id, [x, y]) => t.cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [{ x, y, id }] });
const home = (t, s) => s.home && t.eval(s.home);   // back to a safe place, with room to run
const still = async (t, s, words) => { await t.run(1100); if (s.edge) { await home(t, s); await t.run(200); } const a = await t.eval(s.pos); await t.run(300); const b = await t.eval(s.pos), d = Math.hypot(...a.map((v, i) => v - b[i])); t.check(d < 0.06 * (s.scale || 1), `${words}: still moving (${d.toFixed(2)} in 0.3 s)`); };
const moves = async (t, s, words, ms = 500) => { await home(t, s); const a = await t.eval(s.pos); await t.run(ms); const b = await t.eval(s.pos), d = Math.hypot(...a.map((v, i) => v - b[i])); return t.check(d > 0.25 * (s.scale || 1), `${words}: did not move (${d.toFixed(2)})`); };

// through the menus with the D-pad, as a player does it, until the button is lit; then A
export async function padTo(t, sel) {
  for (let n = 0; n < 40; n++) {
    const d = await t.eval(q => {
      const e = [...document.querySelectorAll(q)].find(e => e.getBoundingClientRect().width > 4), a = document.querySelector('.pad-at'); if (!e) return 'gone'; if (!a) return 'down'; if (e === a || e.contains(a)) return '';
      const p = a.getBoundingClientRect(), r = e.getBoundingClientRect(), dx = r.left + r.width / 2 - p.left - p.width / 2, dy = r.top + r.height / 2 - p.top - p.height / 2, over = r.left < p.right && r.right > p.left, beside = r.top < p.bottom && r.bottom > p.top;
      return beside && !over ? (dx > 0 ? 'right' : 'left') : over || Math.abs(dy) > 60 ? (dy > 0 ? 'down' : 'up') : dx > 0 ? 'right' : 'left';
    }, sel);
    if (d === 'gone') { await t.run(100); continue; }
    if (!d) { await pad(t, { a: 1 }); await t.run(60); await pad(t); await t.run(60); return true; }
    const was = await t.eval(() => { const e = document.querySelector('.pad-at'); return e && e.outerHTML.slice(0, 200); }); await pad(t, { [d]: 1 }); await t.run(60); await pad(t); await t.run(60);
    if (n > 4 && was === await t.eval(() => { const e = document.querySelector('.pad-at'); return e && e.outerHTML.slice(0, 200); })) { const o = { up: 'left', down: 'right', left: 'up', right: 'down' }[d]; await pad(t, { [o]: 1 }); await t.run(60); await pad(t); await t.run(60); }
  }
  t.bad(`the D-pad never gets to ${sel}`); throw new Stop(sel);
}
export const CHECKS = [
  { kind: 'keys', name: 'keys', sizes: ['computer'], needs: s => s.keys, run: async (t, s) => {
    await s.begin(t); const k = s.keys.go, K = t.page.keyboard;
    await K.down(k); await moves(t, s, 'holding the key'); await K.up(k); await still(t, s, 'after letting go');
    // another tab while the key is down: the page never hears it come up
    await K.down(k); await t.run(400); await t.eval(() => { __clk.away(true); __clk.deaf(true); }); await t.run(300); await K.up(k).catch(() => {}); await t.eval(() => { __clk.deaf(false); __clk.away(false); });
    if (await t.eval(s.pause.shown)) await s.resume(t); await t.needs(s.playing, 3000, 'it did not come back from the other tab'); await still(t, s, 'a key held while leaving for another tab');
    // Cmd + the key on a Mac: the letter's own keyup never comes
    await t.eval(k => { const say = (type, code, key, metaKey) => (document.activeElement || document.body).dispatchEvent(new KeyboardEvent(type, { code, key, metaKey, bubbles: true, cancelable: true })); say('keydown', 'MetaLeft', 'Meta', true); say('keydown', k, k.slice(-1).toLowerCase(), true); say('keyup', 'MetaLeft', 'Meta', false); }, k);
    if (await t.eval(s.pause.shown)) await s.resume(t); await still(t, s, 'a key pressed together with Cmd');
    // a French keyboard: the key where W is says "z"
    const cdp = await t.ctx.newCDPSession(t.page), ev = type => cdp.send('Input.dispatchKeyEvent', { type, code: k, key: 'é', windowsVirtualKeyCode: 90 });
    await ev('keyDown'); await moves(t, s, 'the same key on another keyboard layout'); await ev('keyUp'); await still(t, s, 'after letting go of it');
    await t.eval(() => { sessionStorage.__fr = 1; }); await t.load(true); await t.run(300); const words = () => (document.body.innerText.match(/\b(WASD|ZQSD)\b/g) || []).join(' ');
    t.check(!/WASD/.test(await t.eval(words)), 'the menu says WASD on a keyboard that has ZQSD there'); await s.begin(t); t.check(!/WASD/.test(await t.eval(words)), 'the game says WASD on a keyboard that has ZQSD there');
  } },
  { kind: 'keys', name: 'press to action', sizes: ['computer'], run: async (t, s) => {
    await s.begin(t);
    if (s.keys) await quick(t, 'moving', 'key', { seen: s.moving, frames: s.keys.frames }, () => t.page.keyboard.down(s.keys.go), () => t.page.keyboard.up(s.keys.go));
    for (const [n, a] of Object.entries(s.acts || {})) {
      if (a.key) await quick(t, n, 'key', a, () => t.page.keyboard.down(a.key), () => t.page.keyboard.up(a.key));
      if (a.mouse) await quick(t, n, 'mouse', a, () => t.page.mouse.down({ button: a.mouse }), () => t.page.mouse.up({ button: a.mouse }));
    }
  } },
  { kind: 'pad', name: 'controller: plug in and play', sizes: ['computer'], needs: s => s.pad, run: async (t, s) => {
    const p = s.pad;
    // the menu: the first press shows where you are, the next one presses it
    await t.eval(() => __pad.plug('xbox')); await t.run(100); await pad(t, { a: 1 }); await t.run(60); await pad(t); await t.run(60);
    const at = () => { const e = document.querySelector('.pad-at'); return e ? (e.id ? '#' + e.id : e.textContent.trim().slice(0, 24)) : ''; };
    t.need(await t.eval(at), 'the controller did not light anything up in the menu'); t.check(!(await t.eval(s.playing)), 'picking up the controller already pressed a button');
    if (p.first) t.same(await t.eval(at), p.first, 'where the menu starts'); await t.picture('pad-menu');
    const seen = new Set([await t.eval(at)]); for (const d of ['down', 'down', 'right', 'up', 'left']) { await pad(t, { [d]: 1 }); await t.run(60); await pad(t); await t.run(60); seen.add(await t.eval(at)); }
    t.check(seen.size > 1, 'the D-pad does not move through the menu');
    await t.load(true); await t.eval(() => __pad.plug('xbox')); await pad(t, { b: 1 }); await t.run(60); await pad(t); await t.run(60);
    await s.begin(t, 'pad'); t.need(await t.until(s.playing, 8000), 'A on the controller does not start the game'); await t.run(p.settle || 600);
    // playing: drift, moving, looking
    await pad(t, { lx: 0.12, ly: -0.1, rx: 0.1, ry: 0.12 }); const v0 = s.view && await t.eval(s.view); await still(t, s, 'a worn stick that rests a little off the middle');
    if (s.view) t.check(Math.abs(await t.eval(s.view) - v0) < 0.002, 'a worn stick turns the view');
    await pad(t, p.go || { ly: -1 }); await moves(t, s, 'the left stick'); await pad(t); await still(t, s, 'after letting go of the stick');
    if (s.view && p.look !== false) { const a = await t.eval(s.view); await pad(t, { rx: 0.8 }); await t.run(300); await pad(t); const b = await t.eval(s.view); t.check(Math.abs(b - a) > 0.15, 'the right stick does not turn the view'); }
    if (p.go !== false && s.moving) await quick(t, 'moving', 'stick', { seen: s.moving, frames: s.keys && s.keys.frames }, () => pad(t, p.go || { ly: -1 }), () => pad(t));
    for (const [n, a] of Object.entries(s.acts || {})) if (a.pad) await quick(t, n, 'controller', a, () => pad(t, { [a.pad]: 1 }), () => pad(t));
    await t.picture('pad-play');
    // pause, and back
    t.check(await t.eval(s.playing), 'it stopped playing by itself'); await pad(t, { menu: 1 }); await t.run(60); await pad(t); t.need(await t.until(s.pause.shown, 1500), 'the Menu button does not pause'); await t.run(200); await t.picture('pad-pause');
    // a window that opens on top: A must not press the button hidden under it
    await t.eval(() => { const d = document.createElement('div'); d.id = '__over'; d.style.cssText = 'position:fixed;inset:0;z-index:2147483000;background:#000;display:grid;place-items:center'; d.innerHTML = '<button type="button" id="__top">Top</button>'; (document.querySelector('dialog[open]') || document.body).appendChild(d); });
    await pad(t, { a: 1 }); await t.run(60); await pad(t); await t.run(200); t.same(await t.eval(at), '#__top', 'with a window on top, the controller is on'); t.check(await t.eval(s.pause.shown), 'A pressed a button that is hidden under another window'); await t.eval(() => document.querySelector('#__over').remove()); await t.run(300);
    await pad(t, { menu: 1 }); await t.run(60); await pad(t); t.check(await t.until(s.playing, 1500), 'the Menu button does not go on again');
    await pad(t, { menu: 1 }); await t.run(60); await pad(t); await t.until(s.pause.shown, 1500); await t.run(150); await pad(t, { a: 1 }); await t.run(60); await pad(t); t.check(await t.until(s.playing, 1500), 'A on the first button of the pause menu does not go on');
    await pad(t, { menu: 1 }); await t.run(60); await pad(t); await t.until(s.pause.shown, 1500); await t.run(150); await pad(t, { b: 1 }); await t.run(60); await pad(t); t.check(await t.until(s.playing, 1500), 'B does not close the pause menu');
  } },
  { kind: 'pad', name: 'controller: unplugged', sizes: ['computer'], needs: s => s.pad, run: async (t, s) => {
    await t.eval(() => __pad.plug('ps')); await pad(t, { b: 1 }); await t.run(60); await pad(t); await t.run(60); await s.begin(t, 'pad'); await t.until(s.playing, 8000); await t.run(s.pad.settle || 600);
    const words = () => [...document.querySelectorAll('[data-pad-list]')].map(e => e.textContent).join(' '), press = async k => { await pad(t, { [k]: 1 }); await t.run(60); await pad(t); await t.run(200); };
    if (!(await t.eval(() => document.querySelector('[data-pad-list]')))) { await press('menu'); const l = await t.eval(words); t.check(/R2|✕|△|○|□/.test(l), 'no list of buttons in the pause menu'); }   // a menu the game writes when it opens
    const l = await t.eval(words); t.check(/R2|✕|△|○|□/.test(l) && !/\bRT\b/.test(l), 'the list of buttons does not use the names on a PlayStation controller: ' + l.slice(0, 80)); if (await t.eval(s.pause.shown)) await s.resume(t);
    await pad(t, s.pad.go || { ly: -1 }); await t.run(300); await t.eval(() => __pad.unplug()); t.check(await t.until(s.pause.shown, 600), 'pulling the controller out does not pause'); await t.run(300);
    if (await t.eval(s.pause.shown)) await s.resume(t); await still(t, s, 'the stick was held when the controller was pulled out');
  } },
  { kind: 'pad', name: 'two controllers', sizes: ['computer'], needs: s => s.two, run: async (t, s) => {
    const T = s.two, set = (o, i) => t.eval(([o, i]) => __pad.set(o, i), [o || {}, i]); await t.eval(() => { __pad.plug('xbox', 0); __pad.plug('ps', 1); }); await T.begin(t); await t.run(400);
    const go = i => (T.go || [])[i] || s.pad.go || { ly: -1 }, far = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])), names = ['the first controller', 'the second controller'];
    for (const i of [0, 1]) {
      await home(t, s); await t.run(300); const a = await t.eval(T.pos); await set(go(i), i); await t.run(450); const b = await t.eval(T.pos); await set({}, i); await t.run(500);
      t.check(far(a[i], b[i]) > 0.25 * (s.scale || 1), `${names[i]} does not move player ${i + 1}`); t.check(far(a[1 - i], b[1 - i]) < 0.1 * (s.scale || 1), `${names[i]} also moves the other player`);
      for (const [n, q] of Object.entries(T.acts || {})) { await home(t, s); await t.run(600); const w = JSON.stringify([await t.eval(q.seen, 0), await t.eval(q.seen, 1)].map(String)), W = JSON.parse(w); await set({ [q.pad]: 1 }, i); await t.run(FRAME * (q.frames || 1)); const x = [String(await t.eval(q.seen, 0)), String(await t.eval(q.seen, 1))]; await set({}, i); await t.run(200);
        t.check(x[i] !== W[i], `${n} does nothing on ${names[i]}`); t.check(x[1 - i] === W[1 - i], `${n} on ${names[i]} is also player ${2 - i}'s`); }
    }
    for (const i of [1, 0]) { await t.eval(i => __pad.unplug(i), i); t.check(await t.until(s.pause.shown, 600), `pulling out ${names[i]} does not pause`); await t.eval(i => __pad.plug('xbox', i), i); await t.run(100); await s.resume(t); await t.until(s.playing, 1500); await set({ x: 1 }, 0); await t.run(60); await set({}, 0); await t.run(200); }
  } },
  { kind: 'touch', name: 'thumbs', sizes: ['phone', 'sideways'], needs: s => s.touch, run: async (t, s) => {
    const T = s.touch; t.cdp ||= await t.ctx.newCDPSession(t.page); await t.cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: insets[t.size] }); await s.begin(t); await t.run(400);
    // where things are: clear of the notch and the home bar, big enough, not on top of each other, within a thumb's reach
    const box = await t.eval(l => { const one = q => { const e = document.querySelector(q); if (!e) return [q]; const b = e.getBoundingClientRect(); return [q, b.left, b.top, b.right, b.bottom, !e.checkVisibility || e.checkVisibility({ opacityProperty: true, visibilityProperty: true }), parseFloat(getComputedStyle(e).borderTopLeftRadius) >= (/%/.test(getComputedStyle(e).borderTopLeftRadius) ? 45 : b.width * 0.45) && Math.abs(b.width - b.height) < 4, more(e)]; }; const more = e => ['::before', '::after'].reduce((m, p) => { const c = getComputedStyle(e, p), n = k => Math.max(0, -parseFloat(c[k]) || 0); return c.content === 'none' || c.position !== 'absolute' ? m : [Math.max(m[0], n('left') + n('right')), Math.max(m[1], n('top') + n('bottom'))]; }, [0, 0]);   // (a larger, invisible area round it counts)
      return l.map(one); }, [T.stick || T.hold, ...T.buttons, ...(T.words || [])].filter(Boolean));
    const W = await t.eval(() => [innerWidth, innerHeight]), I = insets[t.size], on = box.filter(b => b[5] && b[3] - b[1] > 4); t.check(on.length > 1, 'no touch controls on the screen');
    for (const [q, l, u, r, d, , , [mx, my]] of on) {
      if (T.float && q === T.stick || T.area && q === T.hold) continue;
      const over = Math.max(I.left - l, I.top - u, r - (W[0] - I.right), d - (W[1] - I.bottom)); t.check(over <= 1, `${q} is ${Math.round(over)} px under the notch or the home bar`);
      if (!(T.words || []).includes(q)) t.check(Math.min(r - l + mx, d - u + my) >= 39.5, `${q} is only ${Math.round(Math.min(r - l + mx, d - u + my))} px wide`);
    }
    for (let i = 0; i < on.length; i++) for (let k = i + 1; k < on.length; k++) { const a = on[i], b = on[k], x = Math.min(a[3], b[3]) - Math.max(a[1], b[1]), y = Math.min(a[4], b[4]) - Math.max(a[2], b[2]); const far = T.area && a[0] === (T.stick || T.hold) || a[6] && b[6] && Math.hypot((a[1] + a[3] - b[1] - b[3]) / 2, (a[2] + a[4] - b[2] - b[4]) / 2) > (a[3] - a[1] + b[3] - b[1]) / 2 - 3; t.check(far || !(x > 3 && y > 3), `${a[0]} and ${b[0]} are on top of each other (${Math.round(x)} × ${Math.round(y)} px)`); }
    if (T.field) {   // what is drawn on the canvas: not under a button, the notch or the home bar
      const [l, u, r, d] = await t.eval(T.field), over = Math.max(I.left - l, I.top - u, r - (W[0] - I.right), d - (W[1] - I.bottom)); t.check(over <= 1, `the playing field is ${Math.round(over)} px under the notch or the home bar`);
      for (const [q, a, b, c, e] of on) if (q !== T.hold) { const x = Math.min(r, c) - Math.max(l, a), y = Math.min(d, e) - Math.max(u, b); t.check(!(x > 1 && y > 1), `${q} covers ${Math.round(y)} px of the playing field`); }
    }
    const main = T.stick || T.hold; if (!main) return pageStays(t, W, [W[0] / 2, W[1] * 0.7]);
    const [sx, sy] = await t.mid(main), zone = on.find(b => b[0] === main), R = T.hold ? 0 : T.float ? 45 : (zone[3] - zone[1]) / 2, go = T.go || [0, -1];
    const down = async p => { if (T.float) { await t.finger('touchStart', [[sx, sy]]); await t.run(17); await t.finger('touchMove', [p]); } else await t.finger('touchStart', [p]); };
    // a thumb that lands beside the stick, and one that slides far off it
    if (T.float) for (const [fx, fy] of [[0.3, 0.3], [0.7, 0.7], [0.4, 0.8]]) {
      const p = [Math.max(I.left + 20, zone[1] + (zone[3] - zone[1]) * fx), Math.min(W[1] - I.bottom - 20, zone[2] + (zone[4] - zone[2]) * fy)];
      if (T.area && on.some(b => b[0] !== main && p[0] > b[1] - 5 && p[0] < b[3] + 5 && p[1] > b[2] - 5 && p[1] < b[4] + 5)) continue;   // that is a button there, not the field
      await t.finger('touchStart', [p]); await t.run(34); await t.finger('touchMove', [[p[0] + go[0] * R, p[1] + go[1] * R]]); await moves(t, s, `a thumb that lands ${fx * 100}% across and ${fy * 100}% down the stick's side`); await t.finger('touchEnd'); await still(t, s, 'after lifting it'); await home(t, s);
    } else if (T.stick) { await t.finger('touchStart', [[sx + go[0] * (R + 14), sy + go[1] * (R + 14)]]); await t.run(34); await moves(t, s, 'a thumb that lands 14 px outside the stick'); await t.finger('touchEnd'); await still(t, s, 'after lifting it'); }
    if (T.pair) {   // two arrows: one thumb slides from one to the other
      const [l, r] = [await t.mid(T.pair[0]), await t.mid(T.pair[1])], side = async (p, w, words) => { await t.page.waitForTimeout(80); await t.run(200);   /* (the browser itself hands on a sliding finger) */ await home(t, s); const a = await t.eval(s.pos); await t.run(120); t.check((await t.eval(s.pos))[0] * w > a[0] * w + 0.05, words); };
      await t.finger('touchStart', [l]); await side(l, -1, `${T.pair[0]} does not go left`); await t.finger('touchMove', [r]); await side(r, 1, `sliding from ${T.pair[0]} to ${T.pair[1]} does not turn round`); await t.finger('touchMove', [l]); await side(l, -1, 'sliding back does not turn round'); await t.finger('touchEnd'); await still(t, s, 'after lifting it');
    }
    if (T.hold) { await down([sx, sy]); await moves(t, s, `holding ${T.hold}`); await t.finger('touchEnd'); await still(t, s, 'after lifting it'); }
    else { await t.finger('touchStart', [[sx, sy]]); for (const k of [0.5, 1, 2, 2.6]) { await t.finger('touchMove', [[Math.max(4, sx + go[0] * R * k), Math.max(4, sy + go[1] * R * k)]]); await t.run(34); } await t.run(500); await moves(t, s, 'the thumb slid far off the stick'); await t.finger('touchEnd'); await still(t, s, 'after lifting it'); }
    // several fingers: move, turn, press. Lifting one leaves the others
    const st = [sx + go[0] * R * 0.9, sy + go[1] * R * 0.9];
    if (T.look) {
      const [lx, ly] = T.lookAt ? await t.eval(T.lookAt) : [W[0] * 0.62, W[1] * 0.3], v = await t.eval(s.view);
      await down(st); await t.run(50); await t.finger('touchStart', [st, [lx, ly]]); for (let i = 1; i <= 6; i++) { await t.finger('touchMove', [st, [lx + i * 9, ly]]); await t.run(34); }
      t.check(Math.abs(await t.eval(s.view) - v) > 0.05, 'turning the view does not work while the other thumb moves'); await moves(t, s, 'moving while the other thumb turns');
      await lift(t, 1, [lx + 54, ly]); await t.run(350); await moves(t, s, 'moving after the other thumb is lifted'); await t.finger('touchEnd'); await still(t, s, 'after lifting both');
    }
    for (const [n, a] of Object.entries(s.acts || {}).filter(([, a]) => a.touch).slice(0, 2)) {
      await home(t, s); if (a.reset) await t.eval(a.reset); const b = await t.mid(a.touch); await down(st); await t.run(a.rest || 300); const w = JSON.stringify(await t.eval(a.seen)); await t.finger('touchStart', [st, b]); await t.run(120);
      t.check(JSON.stringify(await t.eval(a.seen)) !== w, `${n} does nothing while the other thumb moves`); await moves(t, s, `moving while pressing ${n}`); await lift(t, 1, b); await t.run(350); await moves(t, s, `moving after letting go of ${n}`); await t.finger('touchEnd'); await t.run(500);
    }
    // the page itself stays where it is
    await pageStays(t, W, [sx, sy]);
  } },
  { kind: 'touch', name: 'tap to action', sizes: ['phone'], needs: s => s.touch, run: async (t, s) => {
    await s.begin(t); const T = s.touch;
    if (T.stick) { const [x, y] = await t.mid(T.stick), go = T.go || [0, -1]; await quick(t, 'moving', 'stick', { seen: s.moving, frames: s.keys && s.keys.frames }, async () => { if (T.float) await t.finger('touchStart', [[x, y]]); await t.finger(T.float ? 'touchMove' : 'touchStart', [[x + go[0] * 40, y + go[1] * 40]]); }, () => t.finger('touchEnd')); }
    if (T.hold) { const p = await t.mid(T.hold); await quick(t, 'moving', 'touch', { seen: s.moving, frames: s.keys && s.keys.frames }, () => t.finger('touchStart', [p]), () => t.finger('touchEnd')); }
    for (const [n, a] of Object.entries(s.acts || {})) if (a.touch) { const p = await t.mid(a.touch); await quick(t, n, 'touch', a, () => t.finger('touchStart', [p]), () => t.finger('touchEnd')); }
  } }
];
