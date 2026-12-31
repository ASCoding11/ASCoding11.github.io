// The shop: nobody sees it but who may; its button in the title's menu and in Pause; its look hangs in the wardrobe.   OUT=/tmp/s_ node tests/play.js tests/screens/shop.js
const is = (n, ok, x) => log((ok ? 'ok   ' : 'BAD  ') + n + (x == null ? '' : '  ' + JSON.stringify(x)));
await p.waitForFunction(() => window.GameShop && window.BackRoomCaptains, null, { timeout: 20000 }).catch(() => 0); await p.waitForTimeout(1500);
is('it is here', await ev(() => !!window.GameShop)); is('nobody else sees a trace of it', await ev(() => !document.getElementById('gameShopBtn') && !RP.Locker.shop()));
await ev(() => { BackRoomCaptains.captain = () => true; }); await p.waitForTimeout(2500);
is('a captain has the button under Controls', await ev(() => { const b = document.getElementById('gameShopBtn'), c = document.getElementById('btnControls'); if (!b) return false; const r = b.getBoundingClientRect(); return b.previousElementSibling === c && r.width > 40 && r.bottom <= innerHeight && r.right <= innerWidth; }));
is('nothing in the menu falls off the screen', await ev(() => [...document.querySelectorAll('.title .menu .btn')].every(b => { const r = b.getBoundingClientRect(); return !r.width || r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth; }))); await shot('title');
await ev(async () => { await __RP__.start('new'); if (RP.Run.cur) RP.Run.quit(); await __RP__.go(662, 1660, 3.6); RP.HUD.cardT = 0.01; __RP__.sim(20); RP.Game.pause(true); });
is('Pause has it too', await ev(() => { const r = document.getElementById('pShop').getBoundingClientRect(), q = document.getElementById('pQuit').getBoundingClientRect(); return r.width > 40 && q.bottom <= innerHeight; })); await shot('pause');
await ev(() => document.getElementById('pShop').click()); await p.waitForTimeout(2500); is('it opens over the game', await ev(() => GameShop.isOpen() && RP.G.paused)); await shot('open');
await ev(() => GameShop.close()); is('and closes back to Pause', await ev(() => !document.getElementById('pause').hidden && RP.G.paused));
is('Wear it puts it on', await ev(() => !document.dispatchEvent(new CustomEvent('gameshop:wear', { detail: { id: 'sl-mask-knotted-bandana' }, cancelable: true })) && RP.G.player.actor.worn.mask === 'scarf' && RP.G.player.actor.worn.color === '#2f8f95'));
await ev(() => { RP.Locker.open('pause'); }); is('it hangs in the wardrobe, worn', await ev(() => (document.querySelector('[data-r=mask] [data-v=bandana]') || { getAttribute() {} }).getAttribute('aria-pressed') === 'true'));
await ev(() => new Promise(r => requestAnimationFrame(() => { __RP__.step(2); requestAnimationFrame(r); }))); await shot('worn');
is('something not drawn here is left to the shop', await ev(() => document.dispatchEvent(new CustomEvent('gameshop:wear', { detail: { id: 'sl-outfit-bike-courier' }, cancelable: true }))));
await ev(() => { BackRoomCaptains.captain = () => false; document.querySelector('#wearDone').click(); RP.Locker.open('pause'); });
is('who may not wear it has it neither hanging nor on', await ev(() => { RP.Locker.person(RP.G.player.actor); return !document.querySelector('[data-r=mask] [data-v=bandana]') && !RP.G.player.actor.worn.mask; }));
