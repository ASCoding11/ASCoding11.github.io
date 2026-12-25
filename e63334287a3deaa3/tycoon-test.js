// Tests for tycoon.js (the tycoon games' shared economy helpers) and for how tycoon-shop.js sells things. Run: node e63334287a3deaa3/tycoon-test.js
'use strict';
const T = require('./tycoon.js');
let fails = 0, n = 0;
function ok(cond, msg) { n++; if (!cond) { fails++; console.log('FAIL', msg); } }
function near(a, b, msg) { ok(Math.abs(a - b) <= Math.abs(b) * 1e-9 + 1e-9, msg + ' (' + a + ' vs ' + b + ')'); }

// how far a wheel event zooms: a mouse's notch about 10%, a trackpad's small steps by their size
near(Math.round(T.zoomBy({ deltaY: 100 }) * 100), 110, 'a mouse notch out'); near(Math.round(T.zoomBy({ deltaY: -100 }) * 100), 91, 'a mouse notch in');
near(Math.round(T.zoomBy({ deltaY: 3, deltaMode: 1 }) * 100), 110, 'a notch counted in lines'); ok(T.zoomBy({ deltaY: 4 }) < 1.01, 'a small trackpad step is small');
ok(T.zoomBy({ deltaY: 9999 }) < 1.13 && T.zoomBy({}) === 1, 'no jump, however fast'); ok(T.zoomBy({ deltaY: -4, ctrlKey: true }) < 0.97, 'a pinch moves more');
ok(T.combo({ metaKey: true }) && T.combo({ ctrlKey: true }) && !T.combo({ metaKey: false, ctrlKey: false }), 'a letter with Cmd or Ctrl is the browser\'s');
// a letter the game does not read counts by its place on the keyboard
ok([['w', 'KeyW', 'w'], ['W', 'KeyW', 'w'], ['z', 'KeyW', 'w'], ['q', 'KeyA', 'a'], ['m', 'Semicolon', 'm'], ['ц', 'KeyW', 'w'], ['∑', 'KeyW', 'w'], ['e', 'KeyD', 'e'], ['p', 'KeyP', 'p'], ['ArrowUp', 'ArrowUp', 'arrowup'], [' ', 'Space', ' ']]
  .every(function (c) { return T.letter({ key: c[0], code: c[1] }, 'wasdem') === c[2]; }) && T.letter({ key: 'w' }, 'w') === 'w' && T.letter({}, 'w') === '', 'WASD keep their places on every keyboard');

// formatting
ok(T.fmt(0) === '0', 'fmt 0');
ok(T.fmt(999) === '999', 'fmt 999');
ok(T.fmt(1000) === '1K', 'fmt 1K');
ok(T.fmt(1250) === '1.25K', 'fmt 1.25K');
ok(T.fmt(1e6) === '1M', 'fmt 1M');
ok(T.fmt(1e9) === '1B', 'fmt 1B');
ok(T.fmt(1e12) === '1T', 'fmt 1T');
ok(T.fmt(1e15) === '1aa', 'fmt 1aa');
ok(T.fmt(140e6) === '140M', 'fmt 140M keeps its zero');
ok(T.fmt(100e3) === '100K' && T.fmt(200e9) === '200B' && T.fmt(10e3) === '10K' && T.fmt(20.04e3) === '20K', 'fmt whole numbers keep their zeros');
ok(T.fmt(-150e6) === '-150M', 'fmt negative');
ok(T.fmt(1e18) === '1ab', 'fmt 1ab');
ok(T.fmt(1e21) === '1ac', 'fmt 1ac');
ok(T.fmt(999999) === '1M', 'fmt rounds up into the next suffix');
ok(T.fmt(NaN) === '0' && T.fmt(Infinity) === '0', 'fmt bad numbers');
ok(T.fmt(2.5) === '2.5' && T.fmt(12.34) === '12.3', 'fmt small decimals');
T.sci = true; ok(T.fmt(1.234e15) === '1.23e15', 'fmt scientific'); T.sci = false;
ok(T.money(1500) === '$1.5K', 'money');
ok(T.safe(-3) === 0 && T.safe(NaN) === 0 && T.safe(5) === 5, 'safe');
ok(T.time(3725) === '1h 02m' && T.time(65) === '1m 05s' && T.time(9) === '9s', 'time');

// costs
near(T.cost(10, 1.1, 1), 10, 'cost L1');
near(T.cost(10, 1.1, 3), 10 * 1.21, 'cost L3');
let sum = 0; for (let i = 0; i < 25; i++) sum += T.cost(4, 1.15, 7 + i);
near(T.bulk(4, 1.15, 7, 25), sum, 'bulk = sum of single prices');
near(T.bulk(5, 1, 3, 4), 20, 'bulk with growth 1');
ok(T.bulk(5, 1.1, 1, 0) === 0, 'bulk 0');
for (const cash of [0, 9, 10, 55, 1234.5, 1e9]) {
  const m = T.maxBuy(10, 1.12, 4, cash);
  ok(T.bulk(10, 1.12, 4, m) <= cash + 1e-9, 'maxBuy affordable at ' + cash);
  ok(T.bulk(10, 1.12, 4, m + 1) > cash, 'maxBuy is the most at ' + cash);
}
ok(T.maxBuy(10, 1.12, 1, 1e12, 5) === 5, 'maxBuy capped');
ok(T.maxBuy(10, 1, 1, 35) === 3, 'maxBuy growth 1');
ok(T.next(9, [10, 25]) === 10 && T.next(10, [10, 25]) === 25 && T.next(30, [10, 25]) === 0, 'next milestone');
ok(T.passed(25, [10, 25, 50]) === 2, 'passed milestones');
ok(T.qty('next', 1, 1.1, 7, 0, 100, [10, 25]) === 3, 'qty next');
ok(T.qty(100, 1, 1.1, 7, 0, 50, [10]) === 43, 'qty capped by max level');
ok(T.qty('max', 1, 1.1, 7, 0, 50) === 1, 'qty max shows at least one');
ok(T.qty(10, 1, 1.1, 50, 1e9, 50) === 0, 'qty at max level');

// prestige
ok(T.prestige(1e6) === 10 && T.prestige(4e6) === 20 && T.prestige(25e6) === 50 && T.prestige(1e9) === 316, 'prestige');
ok(T.prestige(-5) === 0 && T.prestige(NaN) === 0, 'prestige bad');

// offline
ok(T.away(1000, 1000 + 3600e3) === 3600, 'away 1h');
ok(T.away(1000, 1000 + 90000e3) === 86400, 'away capped');
ok(T.away(5000, 1000) === 0, 'away clock back');
ok(T.away(0, 1000) === 0, 'away never seen');

// stepping: same number of steps whatever the frame rate
for (const fps of [20, 60, 144]) {
  let steps = 0; const tick = T.stepper(0.1, () => steps++);
  for (let i = 0; i < fps * 10; i++) tick(1 / fps);
  ok(Math.abs(steps - 100) <= 1, 'stepper ' + fps + ' fps -> ' + steps);
}

// saving (with a fake localStorage)
const mem = {};
globalThis.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); }, removeItem: k => { delete mem[k]; } };
const s = T.store('t:test', 2, (o, v) => { if (v < 2) o.cash = (o.money || 0); return o; });
ok(s.load() === null, 'empty load');
s.save({ cash: 5 }); s.save({ cash: 7 });
ok(s.load().cash === 7, 'save/load');
ok(JSON.parse(mem['t:test:bak']).cash === 5, 'backup kept');
mem['t:test'] = '{broken';
ok(s.load().cash === 5, 'falls back to backup');
mem['t:test'] = JSON.stringify({ v: 1, money: 42 });
ok(s.load().cash === 42 && s.load().v === 2, 'migrates old save');
// old games: what is wiped can be brought back for 30 days, and bringing one back keeps the game it replaces
{
  const o = T.store('t:old', 1), real = Date.now; o.save({ cash: 700 });
  ok(o.shelve(700) === true, 'a game goes on the shelf'); o.wipe(); ok(o.load() === null && o.shelf().length === 1 && o.shelf()[0].m === 700, 'wiping leaves the shelf alone');
  o.save({ cash: 3 }); const id = o.shelf()[0].id, back = o.swap(id, 3);
  ok(back && back.cash === 700 && o.load().cash === 700, 'the old game is back'); ok(o.shelf().length === 1 && o.shelf()[0].m === 3 && mem['t:old:bak'] === undefined, 'and the one played since is on the shelf');
  ok(o.swap('nobody', 5) === null && o.load().cash === 700 && o.shelf().length === 1, 'an unknown one changes nothing');
  o.save({ cash: 0 }); ok(o.shelve(0) === false && o.shelf().length === 1, 'a game that earned nothing pushes nobody off');
  [1, 2, 3, 4].forEach(n => { o.save({ cash: n }); o.shelve(n * 10); }); ok(o.shelf().map(e => e.m).join() === '40,30,20', 'the last three stay');
  ok((T.oldGames(o, 'b').match(/data-old=/g) || []).length === 3, 'one button each'); Date.now = () => real() + 31 * 864e5; ok(o.shelf().length === 0 && T.oldGames(o) === '', 'gone after 30 days'); Date.now = real;
  mem['t:old:old'] = '{broken'; ok(o.shelf().length === 0 && o.shelve(5) === true, 'a broken shelf is an empty one');
  const set = localStorage.setItem; let room = 1; localStorage.setItem = (k, v) => { if (/:old$/.test(k) && JSON.parse(v).length > room) throw new Error('full'); set(k, v); };
  ok(o.shelve(6) && o.shelf().length === 1 && o.shelf()[0].m === 6, 'no room: the oldest goes first'); room = 0; const live = mem['t:old']; ok(o.swap(o.shelf()[0].id, 9) === null && mem['t:old'] === live, 'no room at all: the game being played stays'); localStorage.setItem = set;
  const fs = require('fs'), rd = f => fs.readFileSync(require('path').join(__dirname, f), 'utf8');
  Object.keys(T.OLD_ES).forEach(k => { const v = x => (x.match(/\{\w\}/g) || []).sort().join(); ok(v(k) === v(T.OLD_ES[k]) && !/ podés | tenés /.test(T.OLD_ES[k]), 'Spanish: ' + k); });
  // every game asks with Cancel and "Delete my save", the second half of a double tap does not answer, and the old game goes on the shelf first
  [['motherlode', "q('#rYes')"], ['heartwood', "$('wpYes').addEventListener"], ['gearhead', "$('dYes').onclick"]].forEach(([g, yes]) => { const js = rd(g + '/js/game.js'), at = js.slice(js.indexOf(yes), js.indexOf(yes) + 300);
    ok(js.includes(yes) && /e\.timeStamp - \w+ < 500\) return/.test(at), g + ': the second half of a double tap answers nothing'); ok(js.includes("T.say('Delete my save')") && js.includes('T.startOver(') && js.includes('T.oldGames(store'), g + ': the question, and the way back');
    const w = rd(g + (g === 'gearhead' ? '/js/core.js' : '/js/game.js')).split('store.wipe();').slice(0, -1).filter(x => !/\['Reset', function \(\) \{ $/.test(x)); ok(w.length >= 1 && w.every(x => /shelve\(/.test(x.slice(-90))), g + ': no wipe without the shelf'); });
}
const code = s.exportText({ cash: 9, name: 'ñ' });
ok(s.importText(code).cash === 9 && s.importText(code).name === 'ñ', 'export/import');
ok(s.importText('not a save') === null, 'import rejects junk');
s.wipe(); ok(s.load() === null, 'wipe');

// one tab at a time: the tab opened last owns the save, an older one can never write over it again
{
  const A = T.store('t:tabs', 1); let quiet = 0;
  ok(T.oneTab(A, () => quiet++) === true, 'oneTab starts');
  ok(A.save({ cash: 5 }) === true && A.load().cash === 5, 'the only tab saves as before');
  const before = JSON.parse(mem['t:tabs']);
  ok(Object.keys(before).sort().join() === 'cash,savedAt,v', 'the save keeps its format');
  const B = T.store('t:tabs', 1); T.oneTab(B);
  ok(B.save({ cash: 70e6 }) === true, 'the newer tab saves');
  const D1 = T.store('t:tabs2', 1); T.oneTab(D1); mem['t:tabs2:tab'] = 'someone else';
  ok(T.tabOk() === false && T.stale === true, 'tabOk looks again right now'); T.stale = false;
  ok(A.save({ cash: 6 }) === false && A.save({ cash: 7 }) === false, 'the older tab does not');
  ok(B.load().cash === 70e6 && quiet === 1 && T.stale === true, 'newest progress kept, the older tab told once');
  ok(B.save({ cash: 71e6 }) === true && B.load().cash === 71e6, 'the newer tab carries on');
  T.stale = false;
  const C = T.store('t:tabs', 1); T.oneTab(C);                 // "Play here": the older tab reloads and takes over
  ok(C.load().cash === 71e6 && C.save({ cash: 72e6 }) === true && B.save({ cash: 1 }) === false && C.load().cash === 72e6, 'Play here takes over with the newest save');
  T.stale = false;
  const real = globalThis.localStorage;
  globalThis.localStorage = { getItem: () => null, setItem: () => { throw new Error('full'); }, removeItem: () => {} };
  const F = T.store('t:full', 1); ok(T.oneTab(F) === false && F.save({ cash: 1 }) === false && T.stale === false, 'blocked or full storage: no guard, no crash');
  globalThis.localStorage = real;
}

// ---- a game's own save number (Idle Mine Tycoon writes v 3 into a version 1 store)
{
  const seen = [], V = T.store('t:ver', 1, (o, v) => { seen.push(v); return o; });
  V.save({ v: 3, cash: 1 }); ok(V.load().v === 3 && JSON.parse(mem['t:ver']).v === 3, 'the store keeps a game\u2019s own higher version');
  ok(V.importText(V.exportText({ v: 3, cash: 1 })).v === 3, 'and so does the save text');
  mem['t:ver'] = JSON.stringify({ v: 1, cash: 2, gid: 'x' }); ok(V.load().v === 1 && V.load().gid === 'x', 'a save already written with v 1 loads as it is');
  V.save({ cash: 3 }); ok(V.load().v === 1, 'no number of its own: the store\u2019s');
  for (const bad of ['9', NaN, Infinity, null, -2]) { V.save({ v: bad, cash: 4 }); ok(V.load().v === 1, 'a broken version (' + bad + ') becomes the store\u2019s'); }
  ok(seen.length === 0, 'none of these is migrated'); mem['t:ver'] = JSON.stringify({ cash: 5 }); V.load(); ok(seen.join() === '0', 'a save from before versions still is');
  const V2 = T.store('t:ver', 2, (o, v) => { o.from = v; return o; }); mem['t:ver'] = JSON.stringify({ v: 1, cash: 6 });
  const up = V2.load(); ok(up.from === 1 && up.v === 2, 'and a lower one is migrated and moves up');
}

// ---- the shop (tycoon-shop.js) in a pretend page: what a button shows is what a tap buys
async function shopTests() {
  const fs = require('fs'), vm = require('vm'), path = require('path');
  const dir = __dirname, src = fs.readFileSync(path.join(dir, 'tycoon-shop.js'), 'utf8');
  function page(server, income, ls, game, more) {
    const listeners = {}, mk = () => ({ style: {}, children: [], attrs: {}, on: {}, innerHTML: '', parentNode: null, textContent: '',
      setAttribute(k, v) { this.attrs[k] = v; }, getAttribute(k) { return this.attrs[k]; }, addEventListener(t, f) { (this.on[t] = this.on[t] || []).push(f); },
      appendChild(c) { c.parentNode = this; this.children.push(c); }, removeChild(c) { c.parentNode = null; this.children = this.children.filter(x => x !== c); }, remove() {}, querySelector(q) { return q === '#ts-msg' && /id="ts-msg"/.test(this.innerHTML) ? this.msg || (this.msg = mk()) : null; }, querySelectorAll: () => [] });
    const body = mk(), made = [];
    const document = { readyState: 'complete', visibilityState: 'visible', head: mk(), body, createElement: () => { const e = mk(); made.push(e); return e; }, getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, dispatchEvent() {} };
    const win = { document, navigator: { webdriver: true }, location: { hostname: 'localhost' }, localStorage: ls !== undefined ? ls : { getItem: () => null, setItem() {}, removeItem() {} }, addEventListener() {}, CustomEvent: function () {},
      setTimeout: () => 0, clearTimeout() {}, setInterval: () => 0, console, clock: 0, Date: { now: () => Date.now() + win.clock }, Tycoon: T, BackRoomWallet: { PAYMENTS: { enabled: true } }, Store: { user: async () => ({ getIdToken: async () => 't' }) },
      fetch: async (u, o) => { const r = server(o.body ? JSON.parse(o.body) : null); return { ok: r.status === 200, status: r.status, json: async () => r.body }; } };
    win.window = win;
    vm.runInContext(src, vm.createContext(win), { filename: 'tycoon-shop.js' });
    const done = new Set(), core = { cash: 0, got: [], cashFor: s => income.v * s, grant(c) { core.cash += c; core.got.push(c); }, addBoost() {}, setPerks() {}, redeem(id, fn) { if (done.has(id)) return false; done.add(id); fn(); return true; } };
    Object.assign(core, more); win.TycoonShop.attach({ game: game || 'heartwood', core, toast() {} });
    const panel = () => made.find(e => e.className === 'ts-ov');
    return { win, core, html: () => panel().innerHTML, tap: (a, k) => panel().on.click[0]({ target: { closest: q => q === '[data-a]' && ({ getAttribute: x => x === 'data-a' ? a : k }) } }), msg: () => (panel().msg || {}).textContent };
  }
  const settle = async () => { for (let i = 0; i < 30; i++) await null; await new Promise(r => setImmediate(r)); };
  function wallet(opts) {   // a small copy of the server: it refuses a price it was not shown, like functions/_wallet.js
    const w = Object.assign({ bal: 5000, grants: [], n: 0, log: [], prices: { cash5: 23, cash15: 63, cash60: 221, cash240: 680 }, live: null }, opts);
    const st = () => Object.assign({ balance: w.bal, owned: [], grants: w.grants.slice(), captain: false }, w.live ? { prices: w.live } : {});
    w.answer = b => {
      if (!b) return { status: 200, body: st() };
      if (b.claim) { w.grants = w.grants.filter(g => b.claim.indexOf(g.id) < 0); return { status: 200, body: { state: st() } }; }
      if (b.expect !== w.prices[b.what]) return { status: 409, body: { reason: 'price', error: 'price', prices: w.live } };
      w.bal -= w.prices[b.what]; w.grants.push({ id: 'g' + (++w.n), g: b.game, k: b.what }); w.log.push(b.what);
      if (w.drop) { w.drop = false; throw new Error('connection lost'); }
      return { status: 200, body: { state: st() } };
    };
    return w;
  }
  {
    const inc = { v: 26.25 }, w = wallet(), P = page(w.answer, inc); let built = 0;
    P.win.TycoonShop.quickBuy(9600, 'Hire a lumberjack #2', () => built++); await settle();
    ok(/Cash Crate: \+\$23.6K/.test(P.html()) && /Buy for 63 mangos/.test(P.html()), 'Buy now shows the crate, its cash and its price');
    inc.v = 6.5625;      // the line empties while the card is open: a crate is worth a quarter now, and only a truck would cover it
    P.win.TycoonShop._test.adopt({ balance: w.bal, owned: [], grants: [] });
    ok(/Cash Crate: \+\$23.6K/.test(P.html()) && /Buy for 63 mangos/.test(P.html()), 'the card keeps its offer');
    P.tap('qbuy'); await settle();
    ok(w.log.join() === 'cash15' && 5000 - w.bal === 63, 'the tap buys the pack on the button at its price (' + w.log + ' for ' + (5000 - w.bal) + ')');
    ok(P.core.got.join() === '23625' && built === 1, 'and pays the cash it showed (' + P.core.got + ')');
    ok(w.grants.length === 0, 'the grant is claimed');
  }
  {
    const inc = { v: 100 }, w = wallet(), P = page(w.answer, inc);
    P.win.TycoonShop.open('cash'); await settle();
    P.tap('buy', 'prod:cash5'); inc.v = 10; P.tap('buy', 'prod:cash5'); await settle();
    ok(P.core.got.join() === '30000', 'the full shop pays what its Confirm button showed too (' + P.core.got + ')');
    inc.v = 1000; P.tap('buy', 'prod:cash5'); await settle(); inc.v = 5000; P.tap('buy', 'prod:cash5'); await settle();
    ok(P.core.got[1] === 1500000, 'income that went up pays more, never less (' + P.core.got[1] + ')');
  }
  {   // income that goes up and down while the panel is read: the figure stays, and only a real rise moves it
    const inc = { v: 100 }, w = wallet(), P = page(w.answer, inc), again = () => { P.win.TycoonShop._test.adopt({ balance: w.bal, owned: [], grants: [] }); return P.html(); };
    P.win.TycoonShop.open('cash'); await settle(); ok(/Worth \$30K right now/.test(P.html()), 'a bag is 5 minutes of income');
    for (const v of [70, 104, 40, 109, 0]) { inc.v = v; ok(/Worth \$30K right now/.test(again()), 'still $30K at ' + v + ' a second'); }
    inc.v = 60; P.tap('buy', 'prod:cash5'); inc.v = 30; P.tap('buy', 'prod:cash5'); await settle(); ok(P.core.got.join() === '30000', 'and that is what it pays (' + P.core.got + ')');
    inc.v = 150; ok(/Worth \$45K right now/.test(again()), 'worth half as much again: it says so');
    P.win.TycoonShop.close(); inc.v = 50; P.win.TycoonShop.open('cash'); await settle(); ok(/Worth \$15K right now/.test(P.html()), 'opened again later: today\u2019s figure');
    // a bigger pack is never worse value a minute than the next one up costs, and never dearer a minute than a boost of the same cash
    const C = P.win.TycoonShop.CATALOG.PRODUCTS.filter(p => p.cash), per = C.map(p => p.cash / p.usd);
    ok(C.every((p, i) => !i || p.usd > C[i - 1].usd && p.cash > C[i - 1].cash), 'cash packs go up in price and in cash');
    ok(per.every((v, i) => !i || v > per[i - 1]), 'and each bigger one is better value (' + per.map(v => v.toFixed(1)) + ' min a dollar)');
  }
  {
    const inc = { v: 26.25 }, w = wallet(), P = page(w.answer, inc);
    P.win.TycoonShop.quickBuy(9600, 'Pad', () => {}); await settle();
    w.live = { k: 'prices', usd: { 'ty:cash15': 1.98 } }; w.prices.cash15 = 238;      // an owner raises the price while the card is open
    P.tap('qbuy'); await settle();
    ok(w.bal === 5000 && /Buy for 14 emeralds/.test(P.html()), 'a raised price is drawn, not charged');
    P.tap('qbuy'); await settle(); ok(w.bal === 5000, 'a tap already on its way does nothing');
    P.win.clock = 2000; P.tap('qbuy'); await settle();
    ok(w.bal === 5000 - 238, 'and the new price is charged once it has been seen');
  }
  {
    const inc = { v: 26.25 }, w = wallet({ bal: 32 }), P = page(w.answer, inc);      // 1 emerald and 15 mangos: too little for a crate
    P.win.TycoonShop.quickBuy(9600, 'Pad', () => {}); await settle();
    ok(/Get emeralds<\/a>/.test(P.html()) && !/data-a="qbuy"/.test(P.html()) && /It costs 63 mangos and you have 1 emerald 15 mangos\./.test(P.html()), 'too few emeralds: Buy now offers emeralds, and says 1 emerald');
    w.bal = 63; P.win.TycoonShop._test.adopt({ balance: w.bal, owned: [], grants: [] });
    ok(/Buy for 63 mangos/.test(P.html()) && !/Get emeralds/.test(P.html()), 'and the Buy button is back once there are enough');
    w.answer = null; const X = wallet({ bal: 63 }), Y = page(b => b && b.what ? { status: 402, body: { reason: 'funds', error: 'x', need: 31, balance: 32 } } : X.answer(b), inc);
    Y.win.TycoonShop.quickBuy(9600, 'Pad', () => {}); await settle(); Y.tap('qbuy'); await settle();
    ok(/Get emeralds<\/a>/.test(Y.html()) && /You need 1 emerald 14 mangos more\./.test(Y.msg()), 'the same when only the server knows: ' + Y.msg());
    P.win.TycoonShop._test.adopt({ balance: 18, owned: [], grants: [] }); ok(/you have 1 emerald 1 mango\./.test(P.html()), 'one of each');
    P.win.TycoonShop._test.adopt({ balance: 3, owned: [], grants: [] }); ok(/you have 3 mangos\./.test(P.html()), 'and no "0 emeralds" in front of mangos');
    P.win.TycoonShop._test.adopt({ balance: 0, captain: true, owned: [], grants: [] }); ok(/data-a="qbuy"/.test(P.html()), 'a captain, who pays nothing, always gets the Buy button');
  }
  {   // signed out: the card shows the pack and its price, and its button signs in (it can't buy, or send anyone for emeralds first)
    const inc = { v: 26.25 }, w = wallet(), P = page(w.answer, inc), u = P.win.Store.user; let asked = 0; P.win.Store.user = async () => null; P.win.Store.signIn = async () => { asked++; P.win.Store.user = u; };
    await settle(); P.win.TycoonShop.quickBuy(9600, 'Pad', () => {}); await settle();
    ok(/Cash Crate/.test(P.html()) && /It costs 63 mangos\./.test(P.html()) && /Sign in to buy/.test(P.html()) && !/data-a="qbuy"|Get emeralds|class="ts-bal"/.test(P.html()), 'signed out: Buy now asks for a sign-in');
    P.tap('signin'); await settle(); ok(asked === 1 && w.bal === 5000 && w.log.length === 0 && /Buy for 63 mangos/.test(P.html()), 'and then sells, at a tap of its own');
  }
  {   // a foreman who spends cash while the card is open (Idle Garage and Idle Mine Tycoon): the item paid for is always bought
    const mk = (game, live) => {
      const S = { cash: 10000 }, cost = 30000, w = wallet(), inc = { v: 26.25 };
      const P = page(w.answer, inc, undefined, game, { S, grant(c) { S.cash += c; } }), r = { w, P, S, built: 0 };
      P.win.TycoonShop.quickBuy(live ? () => cost - S.cash : cost - S.cash, 'Pad', () => { if (S.cash >= cost) { S.cash -= cost; r.built++; } });
      return r;
    };
    for (const live of [false, true]) {
      const n = live ? ' (short as a function)' : '', A = mk('gearhead', live); await settle(); ok(/Cash Crate: \+\$23.6K/.test(A.P.html()), 'short by $20K: the crate' + n);
      A.S.cash -= 5000; A.P.tap('qbuy'); await settle();
      ok(A.built === 1 && A.w.log.join() === 'cash15' && A.S.cash < 1, 'the foreman spent $5K: the pack is topped up, the pad is bought' + n);
      const B = mk('motherlode', live); await settle(); B.S.cash = 0; B.P.tap('qbuy'); await settle();
      ok(B.w.bal === 5000 && B.built === 0 && /You need \$30K more/.test(B.P.html()) && /Cash Truck/.test(B.P.html()), 'he spent $10K: the bigger pack is offered, nothing is charged' + n);
      ok(/cash changed/.test(B.P.msg()), 'and the card says why' + n); B.P.tap('qbuy'); await settle(); ok(B.w.bal === 5000, 'a tap already on its way does nothing' + n);
      B.P.win.clock = 2000; B.P.tap('qbuy'); await settle(); ok(B.built === 1 && 5000 - B.w.bal === 221, 'the next tap buys what it shows' + n);
      const C = mk('gearhead', live); await settle(); const ans = C.w.answer; C.P.win.fetch = async (u, o) => { const b = o.body && JSON.parse(o.body), r = ans(b); if (b && b.what) C.S.cash = 0; return { ok: true, status: 200, json: async () => r.body }; };
      C.P.tap('qbuy'); await settle(); ok(C.built === 1 && 5000 - C.w.bal === 63, 'he spent it while the purchase was on its way: topped up' + n);
    }
    const w = wallet(), P = page(w.answer, { v: 26.25 }); let left = 9600; P.win.TycoonShop.quickBuy(() => left, 'Pad', () => {}); await settle();
    for (const odd of [Infinity, NaN, -5]) { left = odd; P.win.TycoonShop.quickBuy(() => 9600, 'Pad', () => {}); }
    left = 9600; P.win.TycoonShop.quickBuy(() => left, 'Pad', () => {}); await settle(); left = Infinity; P.tap('qbuy'); await settle();
    ok(P.core.got.join() === '23625', 'a pad that is gone by then changes nothing (' + P.core.got + ')');
    left = NaN; ok(P.win.TycoonShop.quickBuy(() => left, 'Pad', () => {}) === false, 'and nothing missing opens no card');
  }
  {   // the words fit the game and the player
    const html = async (game, more) => { const P = page(wallet().answer, { v: 1 }, undefined, game, more); P.win.TycoonShop.open(''); await settle(); return P.html(); };
    const away = (e, c) => ({ offlineEff: () => e, offlineCap: () => c * 3600 });
    ok(/100% instead of 50%, for up to 6 hours instead of 3\./.test(await html('heartwood', away(0.5, 3))), 'Idle Pro: 50% and 3 h without upgrades');
    ok(/100% instead of 80%, for up to 6 hours instead of 3\./.test(await html('gearhead', away(0.8, 3))), 'Idle Pro: the player\u2019s own rate');
    ok(/100% instead of 50%, for up to 10 hours instead of 3\. Every sale pays 25% more too\./.test(await html('motherlode', away(0.5, 3))), 'Idle Pro in the Mine: a whole night, and 25% on every sale');
    ['heartwood', 'motherlode', 'gearhead'].forEach(g => { const O = require('./' + g + '/js/data.js').OFFLINE, h = ((O.perkCap || O.pro) - O.cap) / 3600, m = new RegExp(g + ': \\{ h: (\\d+)').exec(src); ok(h === (m ? +m[1] : 3), g + ': Idle Pro says the hours the game gives'); });
    ok(/the full 100%, for up to 6 hours instead of 3\./.test(await html('gearhead', away(1, 3))), 'Idle Pro: only the hours when the rate is full already');
    ok(/for up to 12 hours instead of 5\./.test(await html('motherlode', away(0.5, 5))), 'Idle Pro: the hours Star Powers add');
    const g = await html('gearhead'), m = await html('motherlode');
    ok(/Every job and every sale pays double for 2 hours\. Stacks with 2x Profits\. It keeps counting down while you are away\./.test(g) && !/All income|very employee/.test(g), 'boosts and Turbo Crew say what they do in the Garage');
    // a step up is sold only on top of the one below it: on its own it is the same thing for more money
    for (const game of ['heartwood', 'motherlode', 'gearhead']) {
      const asked = [], P = page(b => { if (b && b.what) asked.push(b.what); return wallet().answer(b); }, { v: 1 }, undefined, game), own = ids => { P.win.TycoonShop._test.adopt({ balance: 5000, owned: ids.map(i => 'ty:' + game + ':' + i), grants: [] }); return P.html(); };
      P.win.TycoonShop.open(''); await settle();
      const buys = h => ['x2', 'crew1', 'crew2', 'crew3', 'mega'].filter(i => h.indexOf('data-k="pass:' + i + '"') >= 0).join();
      let h = own([]); ok(buys(h) === 'x2,crew1' && /Get 2x Profits first/.test(h) && /Get Extra Hands I first/.test(h) && /Get Extra Hands II first/.test(h), game + ': Mega Profits and Extra Hands II and III wait for the one below (' + buys(h) + ')');
      for (const i of ['mega', 'crew3']) { P.tap('buy', 'pass:' + i); P.tap('buy', 'pass:' + i); } await settle(); ok(!asked.length, game + ': a tap on them buys nothing (' + asked + ')');
      ok(buys(own(['x2', 'crew1'])) === 'crew2,mega' && buys(own(['x2', 'crew1', 'crew2'])) === 'crew3,mega', game + ': and each opens with it');
      h = own(['mega', 'crew3']); ok(buys(h) === 'x2,crew1' && !/Get 2x Profits first/.test(h) && (h.match(/>Owned</g) || []).length === 2, game + ': one that is owned already stays owned');
    }
    for (const h of [m, await html('heartwood')]) ok(/Every sale pays double for 10 minutes\. It keeps counting down while you are away\.</.test(h) && !/Every job/.test(h), 'and so do boosts in the other two games');
  }
  {
    const mem2 = {}, ls = { getItem: k => (k in mem2 ? mem2[k] : null), setItem: (k, v) => { mem2[k] = String(v); }, removeItem: k => { delete mem2[k]; } };
    const w = wallet({ drop: true }), P = page(w.answer, { v: 26.25 }, ls);
    P.win.TycoonShop.quickBuy(9600, 'Pad', () => {}); await settle(); P.tap('qbuy'); await settle();
    ok(P.core.got.length === 0 && w.grants.length === 1, 'the connection drops after paying');
    const Q = page(w.answer, { v: 0.5 }, ls); Q.win.TycoonShop._test.adopt({ balance: w.bal, owned: [], grants: w.grants.slice() }); await settle();
    ok(Q.core.got.join() === '23625', 'the next visit still pays the amount shown (' + Q.core.got + ')');
    const tabOk = T.tabOk; T.tabOk = () => false; const w2 = wallet({ grants: [{ id: 'x1', g: 'heartwood', k: 'cash5' }] }), R = page(w2.answer, { v: 1 });
    R.win.TycoonShop._test.adopt({ balance: 1, owned: [], grants: w2.grants.slice() }); await settle();
    ok(R.core.got.length === 0 && w2.grants.length === 1, 'a tab another one has replaced leaves the purchase for that one'); T.tabOk = tabOk;
  }
  {
    const P = page(wallet().answer, { v: 1 }), C = P.win.TycoonShop.CATALOG;
    Object.keys(C.PASSES).forEach(g => { const c = C.PASSES[g].filter(p => /^crew/.test(p.id)); ok(c.length === 3 && c.every(p => (g === 'heartwood' ? /One more lumberjack in every area/.test(p.desc) && /20% more/.test(p.desc) : g === 'motherlode' ? /One more miner in every shaft/.test(p.desc) && /15% more/.test(p.desc) : /One more helper of every kind/.test(p.desc) && /35% more/.test(p.desc)) && !/every helper|\bfree\b/i.test(p.desc)), g + ': Extra Hands says who it adds and what it costs'); });
    // nothing you pay for is called free: every text with that word in the shop is about captains, and in the games about ads or the crew Stars bring
    { const fs = require('fs'), rd = f => fs.readFileSync(require('path').join(__dirname, f), 'utf8'), said = t => [...t.replace(/^\s*(\/\/|\*).*$/gm, '').matchAll(/'((?:[^'\\\n]|\\.)*)'/g)].map(m => m[1]).filter(x => /\bfree\b|gratis/i.test(x));
      const bad = said(rd('tycoon-shop.js')).filter(x => !/captain|capitán|account|cuenta/i.test(x)); ['motherlode', 'gearhead', 'heartwood'].forEach(g => ['js/game.js', 'es.js'].forEach(f => bad.push(...said(rd(g + '/' + f)).filter(x => /extra|helper|ayudante|\+/i.test(x)))));
      ok(!bad.length, 'a pass is never called free' + (bad.length ? ': ' + bad.slice(0, 3).join(' | ') : '')); }
    const ctx = { document: { createElement: () => ({}), addEventListener() {}, querySelectorAll: () => [] }, navigator: {}, location: { hostname: 'localhost' }, addEventListener() {}, setInterval: () => 0, setTimeout: () => 0, clearTimeout() {} };
    const w = ctx.window = Object.create(ctx, { localStorage: { get() { throw new Error('denied'); } } });   // what a browser with site data blocked does
    vm.runInContext(src, vm.createContext(ctx)); ok(typeof w.TycoonShop.perksNow === 'function' && w.TycoonShop.perksNow('heartwood').x2 === false, 'blocked storage: the shop still loads');
    const none = page(wallet().answer, { v: 1 }, null); ok(typeof none.win.TycoonShop.attach === 'function' && none.win.TycoonShop.perksNow('motherlode').auto === false, 'so does a browser with no storage at all');
    ok(!C.PASSES.gearhead.some(p => p.id === 'car'), 'the Founder\u2019s Car is not sold: a look comes only out of the drops');
    ok(page(wallet().answer, 0, { getItem: () => JSON.stringify({ owned: ['ty:gearhead:car'] }), setItem() {}, removeItem() {} }, 'gearhead').win.TycoonShop.perksNow('gearhead').car === true && w.TycoonShop.perksNow('gearhead').car === false, 'who has the old pass keeps the car');
    ok(!/exclusive|Never sold/i.test(src) && /l: Founder Car /.test(require('fs').readFileSync(require('path').join(__dirname, 'shop/catalog/gearhead.js'), 'utf8')), 'a Legendary in the catalogue, and nothing calls itself exclusive');
    ok(!C.PASSES.motherlode.some(p => /hauler|warehouse|surface store|shaft bin/.test(p.desc)) && /coffee/.test(C.PASSES.motherlode.find(p => p.id === 'auto').desc), 'the Mine\u2019s passes use its own words, and Auto-Run says nobody stops for coffee');
  }
  {   // the part each pass adds to every sale: its text says the same number as the game uses, in both languages
    const es = {}, win = { document: { createElement: () => ({}), addEventListener() {}, querySelectorAll: () => [] }, navigator: {}, location: { hostname: 'localhost' }, addEventListener() {}, setInterval: () => 0, setTimeout: () => 0, clearTimeout() {}, BackRoomLang: { add: o => Object.assign(es, o) } };
    win.window = win; vm.runInContext(src, vm.createContext(win)); const C = win.TycoonShop.CATALOG;
    const FLAT = { heartwood: { auto: 'tip', storage: 'yards' }, motherlode: { auto: 'auto', lift: 'lift', storage: 'bins', offline: 'pro' }, gearhead: { auto: 'auto', speed: 'speed', vip: 'vip' } };
    Object.keys(FLAT).forEach(g => {
      const PK = require('./' + g + '/js/data.js').PERK, f = Object.assign({ crew1: 'hands', crew2: 'hands', crew3: 'hands' }, FLAT[g]), x2 = C.PASSES[g].find(p => p.id === 'x2');
      Object.keys(f).forEach(id => { const p = C.PASSES[g].find(x => x.id === id), pct = Math.round(PK[f[id]] * 100 - 100) + '%', sp = es[p.desc] || '';
        ok(new RegExp(' ' + pct + '( more)?( too)?\\.$').test(p.desc), g + ' ' + id + ': the text says ' + pct); ok(sp.includes(' ' + pct + ' '), g + ' ' + id + ': so does the Spanish');
        ok(PK[f[id]] < 2 && p.rbx < x2.rbx, g + ' ' + id + ': costs less than 2x Profits and pays less'); });
      // the Woodshop's Auto-Collect and the Mine's Auto-Run cost two thirds of 2x Profits, so they pay close to two thirds of what it adds (measured in shop/PRICING.md)
      if (g !== 'gearhead') { const p = C.PASSES[g].find(x => x.id === 'auto'); ok((PK[f.auto] - 1) / p.rbx >= 0.85 / x2.rbx, g + ': ' + p.name + ' is worth its price next to 2x Profits'); }
      // the Garage's Auto-Collect costs more than Turbo Crew and pays as much; more would finish the game too fast with every pass
      else ok(PK.auto >= PK.speed && PK.auto >= 1.4, g + ': Auto-Collect is worth its price next to Turbo Crew');
    });
  }
}

// ---- sound that comes back, and turning the phone: tycoon.js in a page made of plain objects, with its own clock
{
  const vm = require('vm'), src = require('fs').readFileSync(__dirname + '/tycoon.js', 'utf8');
  function page(o) {
    let now = 0; const due = [], on = {}, add = to => (k, f) => { (on[to + k] = on[to + k] || []).push(f); };
    const win = { innerWidth: 390, innerHeight: 664, addEventListener: add('w:'), document: { hidden: false, addEventListener: add('d:') }, visualViewport: { addEventListener: add('v:') } };
    vm.runInContext(src, vm.createContext({ window: win, setTimeout: (f, ms) => { const t = { at: now + ms, f }; due.push(t); return t; }, clearTimeout: t => { const i = due.indexOf(t); if (i >= 0) due.splice(i, 1); } }));
    const P = { win, T: win.Tycoon, fire: k => (on[k] || []).forEach(f => f({})), ctx: null, made: 0, quiet: false, log: [],
      go: ms => { const end = now + ms; for (;;) { due.sort((a, b) => a.at - b.at); if (!due.length || due[0].at > end) break; const t = due.shift(); if (P.ctx && P.ctx.state === 'running' && !P.ctx.froze) P.ctx.currentTime += (t.at - now) / 1000; now = t.at; t.f(); } if (P.ctx && P.ctx.state === 'running' && !P.ctx.froze) P.ctx.currentTime += (end - now) / 1000; now = end; } };
    const act = { then(f) { f(); return act; }, catch() { return act; } };
    P.start = () => { P.made++; P.ctx = { state: o && o.born || 'running', currentTime: 0, froze: false, refuse: false,
      suspend() { P.log.push('suspend'); if (this.state !== 'interrupted') this.state = 'suspended'; return act; }, resume() { P.log.push('resume'); if (!this.refuse) { this.state = 'running'; this.froze = false; } return act; } }; };
    P.snd = P.T.sound({ ctx: () => P.ctx, start: P.start, quiet: () => P.quiet }); return P;
  }
  let p = page(); p.fire('d:visibilitychange'); p.go(3000); ok(!p.made, 'sound: nothing starts before a tap');
  p.fire('w:pointerdown'); p.fire('w:pointerup'); p.fire('w:click'); ok(p.made === 1 && p.ctx.state === 'running', 'sound: the first tap starts it, once');
  p.win.document.hidden = true; p.fire('d:visibilitychange'); ok(p.ctx.state === 'suspended', 'sound: it stops while the page is hidden'); p.go(5000); p.fire('w:pointerdown'); ok(p.ctx.state === 'suspended', 'sound: and stays stopped');
  p.win.document.hidden = false; p.fire('d:visibilitychange'); ok(p.ctx.state === 'running', 'sound: it is back when the page is');
  // an iPhone's "interrupted": a call, Siri, another app. Asked too early it says no; it is asked again, and inside the next tap
  p.ctx.state = 'interrupted'; p.ctx.refuse = true; p.fire('d:visibilitychange'); p.go(200); ok(p.ctx.state === 'interrupted', 'sound: too early'); p.ctx.refuse = false; p.go(200); ok(p.ctx.state === 'running', 'sound: asked again a moment later');
  p.ctx.state = 'interrupted'; p.ctx.refuse = true; p.fire('w:focus'); p.go(9000); p.ctx.refuse = false; p.fire('w:touchend'); ok(p.ctx.state === 'running', 'sound: and at the next tap');
  // it says it runs and its clock stands still
  p.go(2000); p.ctx.froze = true; p.log.length = 0; p.fire('w:focus'); p.go(1000); ok(p.log.join().startsWith('suspend,resume') && !p.ctx.froze, 'sound: one that only says it runs is started again (' + p.log + ')');
  p.go(3000); p.log.length = 0; for (let i = 0; i < 30; i++) { p.fire('w:pointerdown'); p.go(50); p.fire('w:pointerup'); p.fire('w:click'); p.go(200); } ok(!p.log.length, 'sound: tapping away never touches one that is fine');
  p.quiet = true; p.snd.check(); ok(p.ctx.state === 'suspended', 'sound: quiet while an ad plays'); p.fire('w:click'); ok(p.ctx.state === 'suspended', 'sound: a tap on the ad does not start it'); p.quiet = false; p.snd.check(); ok(p.ctx.state === 'running', 'sound: and back after it');
  p.T.stale = true; p.snd.check(); p.fire('w:pointerdown'); ok(p.ctx.state === 'suspended', 'sound: a tab that was taken over stays quiet');
  for (const g of ['motherlode', 'heartwood', 'gearhead']) { const G = require('fs').readFileSync(__dirname + '/' + g + '/js/game.js', 'utf8'), A = require('fs').readFileSync(__dirname + '/' + g + '/js/audio.js', 'utf8');
    ok(/T\.sound\(\{ ctx: \w+\.ctx, start: \w+\.\w+, quiet:/.test(G) && !/ctx\.(resume|suspend)\(/.test(A), g + ': its sound is looked after by tycoon.js'); ok(/T\.onSize\(/.test(G) && !/addEventListener\('resize'/.test(G), g + ': so is turning the phone'); }

  // turning: the first resize still has the old height, the right one comes without a word
  p = page(); const sizes = []; p.T.onSize(() => sizes.push(p.win.innerWidth + 'x' + p.win.innerHeight)); p.win.innerWidth = 844; p.fire('w:resize'); p.go(250); p.win.innerHeight = 342; p.go(3000); ok(sizes.join() === '844x664,844x342', 'turning: looked at again until the size is right (' + sizes + ')');
  p.fire('w:orientationchange'); p.go(3000); p.fire('v:resize'); ok(sizes.length === 2, 'turning: nothing is drawn again for the same size');
  ok(p.T.low(), 'low: a phone sideways'); p.win.innerWidth = 320; p.win.innerHeight = 460; ok(!p.T.low(), 'low: not a short phone held upright'); p.win.innerWidth = 1366; p.win.innerHeight = 700; ok(!p.T.low(), 'low: not a laptop');
}

// hidden things are not placed; the ones that show are always where three.js would have put them (one number stands for a matrix)
{ const T = require('./tycoon.js'), M = v => ({ v: v || 0, copy(m) { this.v = m.v; }, multiplyMatrices(a, b) { this.v = a.v + b.v; } });
  class O3 { constructor(x) { this.x = x || 0; this.visible = this.matrixAutoUpdate = this.matrixWorldAutoUpdate = true; this.matrix = M(); this.matrixWorld = M(); this.children = []; this.parent = null; this.n = 0; }
    add(o) { o.parent = this; this.children.push(o); return o; } updateMatrix() { this.n++; this.matrix.v = this.x; this.matrixWorldNeedsUpdate = true; } updateMatrixWorld() { throw new Error('three.js did it itself'); } }
  class Scene extends O3 {} class Cam extends O3 { updateMatrixWorld(force) { this.own = force; } }
  const s = new Scene(), a = s.add(new O3(5)), b = a.add(new O3(2)), c = b.add(new O3(1)), cam = s.add(new Cam(3)), still = b.add(new O3(4)); still.matrixAutoUpdate = false; still.matrix.v = 4; T.skipHidden(s); s.updateMatrixWorld();
  ok(c.matrixWorld.v === 8 && still.matrixWorld.v === 11 && cam.own === true, 'hidden: what shows is placed, a camera in its own way');
  b.visible = false; a.x = 50; const was = c.n; s.updateMatrixWorld(); ok(a.matrixWorld.v === 50 && c.n === was, 'hidden: what is hidden costs nothing');
  b.visible = true; s.updateMatrixWorld(); ok(c.matrixWorld.v === 53 && still.matrixWorld.v === 56, 'hidden: and it is in its new place in the frame it comes back');
  for (const f of ['heartwood/js/world.js', 'gearhead/js/game.js']) ok(/skipHidden\(scene\)/.test(require('fs').readFileSync(__dirname + '/' + f, 'utf8')), 'hidden: ' + f); }

// the mixer: often-played sounds get quieter and never stack, the music dips and comes back, the sliders are squared
{
  const P = () => ({ value: 1, log: [], setTargetAtTime(v, t) { this.log.push([v, t]); }, cancelScheduledValues() {} }), N = () => ({ gain: P(), connect() {} });
  const c = { currentTime: 10, destination: {}, createGain: N, createDynamicsCompressor: () => Object.assign(N(), { threshold: P(), knee: P(), ratio: P(), attack: P(), release: P() }) }, m = T.mix(c, { sfx: 2, music: 3, amb: 0.5 });
  m.set(0.5, 0.2); ok(Math.abs(m.sfx.gain.log[0][0] - 0.5) < 1e-9 && Math.abs(m.music.gain.log[0][0] - 0.12) < 1e-9 && Math.abs(m.amb.gain.log[0][0] - 0.125) < 1e-9, 'sliders squared, times the game\'s own level');
  const first = m.again('chop', 0.05, 0.3); ok(first >= 0.85 && first <= 1.15, 'the first at full volume'); c.currentTime += 0.02; ok(m.again('chop', 0.05, 0.3) === 0, 'one right on top of it is left out');
  let last; for (let i = 0; i < 30; i++) { c.currentTime += 0.1; last = m.again('chop', 0.05, 0.3); } ok(last >= 0.25 && last <= 0.35, 'ten a second: a murmur'); ok(m.again('till', 0.05, 0.3) >= 0.85, 'another sound is not held back by it');
  ok(Math.abs(Math.log2(m.bend)) <= 1 / 36 + 1e-9, 'the pitch moves by a third of a semitone at most'); c.currentTime += 8; ok(m.again('chop', 0.05, 0.3) >= 0.84, 'after a pause full again');
}

['motherlode', 'heartwood', 'gearhead'].forEach(g => { const s = require('fs').readFileSync(__dirname + '/' + g + '/js/audio.js', 'utf8'); ok(/window\.Tycoon\.mix\(ctx, \{ sfx/.test(s) && !/createDynamicsCompressor|connect\(ctx\.destination/.test(s), g + ' plays through the shared mixer only'); });

shopTests().catch(e => { fails++; n++; console.log('FAIL shop tests threw', e); }).then(() => {
console.log(fails ? fails + ' of ' + n + ' tycoon tests failed' : 'all ' + n + ' tycoon tests passed');
process.exit(fails ? 1 : 0);
});
