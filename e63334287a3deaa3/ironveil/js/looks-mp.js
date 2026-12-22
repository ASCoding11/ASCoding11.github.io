/* WWII Frontline: Warzone: THE LOOKS EVERYONE SEES. The outfits, calling cards and emblems of its Locker, listed and drawn here, on top of
   looks.js (which has the weapon camos, charms, sleeves and tracers of both games, the rules every look keeps, and how to
   add one). Loaded only in Warzone, straight after looks.js.

   - an outfit keeps its side's own camouflage uniform, helmet shape and pack, so friend and enemy still read apart by
     colour and outline, and none of its pieces may be darker than the plain soldier's (tests/locker.js measures it): it can
     only make a player easier to see. Name colours, radar and hits come from the side, never from what is worn.

   ONLINE. A player's node carries `ck`, three base-36 characters: outfit, card and emblem, each the item's `no`
   (0 = none), sent only when something is worn. Older pages ignore it; here anything malformed or unknown is the plain look.

   Earned looks count this browser's finished matches (localStorage 'ironveil:mptally', kept by mp.js's over()): m matches,
   w wins, k fights won, h of them by a headshot, a and b matches won for Able and for Baker. */
(function () {
  'use strict';
  const MO = window.MO, PI = Math.PI, L = MO.looks; if (!L || !L.ITEMS) return;
  L.SLOTS.unshift(['outfit', 'Outfits'], ['card', 'Calling cards'], ['emblem', 'Emblems']);
  const add = L.add, star = L.star, C = 'common', U = 'uncommon', R = 'rare', E = 'epic', G = 'legendary', EN = 'earned';
  const tally = () => { try { const t = JSON.parse(localStorage.getItem('ironveil:mptally') || '{}'); return t && typeof t === 'object' ? t : {}; } catch (e) { return {}; } };
  const tot = (k, n) => [Math.min(n, Math.max(0, tally()[k] | 0)), n];

  /* ------------------------------------------------------------------ outfits (Warzone). Laid over a plain kit of the side he is on
     (gear.js: KITS), as [on ours, on theirs]: only colours and what is on the face, never the uniform, the helmet's shape or
     the pack. Every colour is at least as light as the one it replaces. */
  const OUT = {
    scarf: { cover: 0x6a6a4e, face: 'scarf', eyes: 'glasses', bala: 0xc8322a, lens: 0x5a697e },
    signal: { cover: 0x7c7a5c, gear: 0x7c7455, face: 'scarf', eyes: 'goggles', bala: 0x3c78c8, lens: 0xd8dde4, mic: 1 },
    white: { cover: 0xdcdcd4, gear: 0xb4b4ac, hard: 0x8a8c8a, face: 'bala', eyes: 'goggles', bala: 0xe4e4de, lens: 0x6c8098, boot: 0x8a8880 },
    courier: { cover: 0xc2a468, gear: 0xa88a54, hard: 0x6a5238, face: 'scarf', eyes: 'goggles', bala: 0xe8b23c, lens: 0xe08a2a, boot: 0x6a4a2c },
    steel: { cover: 0xb4bcc6, gear: 0x7e858e, hard: 0x9aa2ac, face: 'scarf', eyes: 'glasses', bala: 0xa02c28, lens: 0xc4ccd6, boot: 0x50545a },
    sunburst: { cover: 0xe8b43c, gear: 0xd8d2bc, hard: 0xc89434, face: 'scarf', eyes: 'goggles', bala: 0xf4efe0, lens: 0xffc850, boot: 0x8a5a2c },
    hamlet: { cover: 0x8fa05c, gear: 0x8c8258, hard: 0x7a5a38, face: 'scarf', eyes: 'glasses', bala: 0xe88a34, lens: 0x5a697e, boot: 0x5a4028 }
  };

  /* ------------------------------------------------------------------ calling cards: a strip 4 wide by 1 high (drawn at 512 x 128) and emblems (128 x 128) */
  const W4 = 512, H4 = 128, grad = (g, x0, y0, x1, y1, ...cs) => { const q = g.createLinearGradient(x0, y0, x1, y1); cs.forEach((c, i) => q.addColorStop(i / (cs.length - 1), c)); return q; };
  const rays = (g, x, y, n, r, a, b) => { g.save(); g.translate(x, y); for (let i = 0; i < n; i++) { g.fillStyle = i % 2 ? a : b; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, r, i / n * 6.2832, (i + 1) / n * 6.2832); g.fill(); } g.restore(); };
  const hills = (g, y, amp, col, s) => { g.fillStyle = col; g.beginPath(); g.moveTo(0, H4); for (let x = 0; x <= W4; x += 8) g.lineTo(x, y + Math.sin(x * 0.012 + s) * amp + Math.sin(x * 0.031 + s * 2) * amp * 0.5); g.lineTo(W4, H4); g.fill(); };
  const plane = (g, x, y, s, a, col) => { g.save(); g.translate(x, y); g.rotate(a); g.scale(s, s); g.fillStyle = col; g.beginPath(); g.ellipse(0, 0, 26, 3.6, 0, 0, 6.3); g.fill(); g.beginPath(); g.moveTo(9, 0); g.lineTo(-1, -30); g.lineTo(-8, -30); g.lineTo(-4, 0); g.lineTo(-8, 30); g.lineTo(-1, 30); g.fill(); g.beginPath(); g.moveTo(-19, 0); g.lineTo(-25, -10); g.lineTo(-29, -10); g.lineTo(-27, 10); g.lineTo(-25, 10); g.fill(); g.restore(); };
  const chute = (g, x, y, s, col) => { g.save(); g.translate(x, y); g.scale(s, s); g.fillStyle = col; g.beginPath(); g.arc(0, 0, 14, PI, 0); g.quadraticCurveTo(10, -3, 7, 0); g.quadraticCurveTo(3, -3, 0, 0); g.quadraticCurveTo(-3, -3, -7, 0); g.quadraticCurveTo(-10, -3, -14, 0); g.fill(); g.strokeStyle = col; g.lineWidth = 0.9; for (const q of [-13, -6, 6, 13]) { g.beginPath(); g.moveTo(q, 0); g.lineTo(0, 17); g.stroke(); } g.beginPath(); g.ellipse(0, 20, 2, 4, 0, 0, 6.3); g.fill(); g.restore(); };
  const CARD = {
    map: (g) => { g.fillStyle = '#d8c9a0'; g.fillRect(0, 0, W4, H4); g.strokeStyle = 'rgba(96,120,72,.55)'; for (let k = 0; k < 9; k++) { g.lineWidth = k % 3 ? 1 : 2; g.beginPath(); for (let a = 0; a <= 6.3; a += 0.1) { const r = 22 + k * 17 + Math.sin(a * 3 + k * 0.3) * 9; g.lineTo(330 + Math.cos(a) * r * 1.7, 60 + Math.sin(a) * r * 0.8); } g.stroke(); } g.strokeStyle = '#7a93a8'; g.lineWidth = 7; g.beginPath(); g.moveTo(0, 96); g.bezierCurveTo(120, 40, 190, 128, 300, 92); g.bezierCurveTo(400, 60, 430, 100, 512, 74); g.stroke(); g.strokeStyle = '#a8322a'; g.lineWidth = 4; g.setLineDash([12, 8]); g.beginPath(); g.moveTo(140, 20); g.quadraticCurveTo(250, 24, 372, 52); g.stroke(); g.setLineDash([]); g.lineWidth = 5; g.beginPath(); g.moveTo(366, 46); g.lineTo(386, 66); g.moveTo(386, 46); g.lineTo(366, 66); g.stroke(); g.strokeStyle = 'rgba(80,60,30,.25)'; g.lineWidth = 2; for (const x of [128, 256, 384]) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H4); g.stroke(); } },
    canvas: (g) => { g.fillStyle = '#6d6a49'; g.fillRect(0, 0, W4, H4); g.globalAlpha = 0.16; g.fillStyle = '#000'; for (let x = 0; x < W4; x += 4) g.fillRect(x, 0, 1.6, H4); for (let y = 0; y < H4; y += 4) g.fillRect(0, y, W4, 1.6); g.globalAlpha = 1; for (const [x, c] of [[300, '#d9ad4e'], [342, '#e8e3d6'], [384, '#d9ad4e']]) { g.fillStyle = c; g.beginPath(); g.moveTo(x, 0); g.lineTo(x + 26, 0); g.lineTo(x - 14, H4); g.lineTo(x - 40, H4); g.fill(); } g.strokeStyle = 'rgba(230,220,190,.55)'; g.lineWidth = 2; g.setLineDash([9, 6]); g.strokeRect(7, 7, W4 - 14, H4 - 14); g.setLineDash([]); },
    notebook: (g) => { g.fillStyle = '#ece4cc'; g.fillRect(0, 0, W4, H4); g.strokeStyle = 'rgba(80,120,170,.45)'; g.lineWidth = 1.5; for (let y = 20; y < H4; y += 18) { g.beginPath(); g.moveTo(0, y); g.lineTo(W4, y); g.stroke(); } g.strokeStyle = 'rgba(190,60,50,.6)'; g.beginPath(); g.moveTo(120, 0); g.lineTo(120, H4); g.stroke(); g.strokeStyle = '#3a3a48'; g.lineWidth = 2.6; g.lineCap = 'round'; g.beginPath(); g.moveTo(300, 104); g.lineTo(300, 56); g.lineTo(322, 34); g.lineTo(344, 56); g.lineTo(344, 104); g.moveTo(344, 66); g.lineTo(430, 66); g.lineTo(430, 104); g.moveTo(284, 104); g.lineTo(452, 104); g.moveTo(322, 34); g.lineTo(322, 16); g.moveTo(360, 80); g.lineTo(376, 80); g.lineTo(376, 104); g.moveTo(396, 78); g.rect(396, 76, 16, 12); g.stroke(); g.fillStyle = 'rgba(120,70,30,.16)'; g.beginPath(); g.arc(214, 86, 34, 0, 6.3); g.arc(214, 86, 28, 0, 6.3, true); g.fill(); },
    tinstar: (g) => { g.fillStyle = grad(g, 0, 0, W4, H4, '#4d6a86', '#2a3e55'); g.fillRect(0, 0, W4, H4); g.fillStyle = grad(g, 300, 0, 460, H4, '#f4f6f8', '#98a4b0', '#e4e9ee'); g.save(); g.translate(384, 66); star(g, 54, 5, 0.42); g.restore(); g.strokeStyle = 'rgba(20,30,44,.6)'; g.lineWidth = 2; for (let i = 0; i < 5; i++) { const a = -PI / 2 + i * PI * 0.4; g.beginPath(); g.moveTo(384, 66); g.lineTo(384 + Math.cos(a) * 52, 66 + Math.sin(a) * 52); g.stroke(); } g.fillStyle = 'rgba(255,255,255,.12)'; for (let i = 0; i < 5; i++) g.fillRect(0, 14 + i * 24, 290 - i * 30, 6); },
    dawn: (g) => { g.fillStyle = grad(g, 0, 0, 0, H4, '#27406b', '#c8655a', '#f7c069'); g.fillRect(0, 0, W4, H4); g.fillStyle = '#fff0c0'; g.beginPath(); g.arc(372, 98, 26, 0, 6.3); g.fill(); hills(g, 104, 7, '#3a2c44', 1); hills(g, 116, 5, '#1c1826', 3); plane(g, 236, 44, 0.8, -0.12, '#1d2338'); plane(g, 176, 66, 0.6, -0.12, '#1d2338'); plane(g, 300, 28, 0.6, -0.12, '#1d2338'); },
    bugle: (g) => { g.fillStyle = '#7a1f22'; g.fillRect(0, 0, W4, H4); g.globalAlpha = 0.25; rays(g, 384, 64, 28, 420, '#000', 'rgba(0,0,0,0)'); g.globalAlpha = 1; g.strokeStyle = grad(g, 0, 30, 0, 100, '#ffe39a', '#c8922e', '#ffe39a'); g.lineWidth = 9; g.lineCap = 'round'; g.beginPath(); g.moveTo(262, 58); g.lineTo(420, 58); g.moveTo(400, 58); g.arc(400, 74, 16, -PI / 2, PI / 2); g.lineTo(320, 90); g.arc(320, 74, 16, PI / 2, -PI / 2); g.stroke(); g.fillStyle = '#eebf55'; g.beginPath(); g.moveTo(416, 53); g.quadraticCurveTo(452, 50, 476, 26); g.lineTo(476, 90); g.quadraticCurveTo(452, 66, 416, 63); g.fill(); g.fillRect(248, 50, 14, 16); g.strokeStyle = '#d9ad4e'; g.lineWidth = 3; g.strokeRect(6, 6, W4 - 12, H4 - 12); },
    wings: (g) => { g.fillStyle = grad(g, 0, 0, 0, H4, '#12223f', '#31558c'); g.fillRect(0, 0, W4, H4); g.fillStyle = 'rgba(255,255,255,.1)'; for (const [x, y, r] of [[60, 104, 34], [110, 112, 44], [180, 118, 36], [440, 116, 44], [490, 106, 38]]) { g.beginPath(); g.arc(x, y, r, 0, 6.3); g.fill(); } g.save(); g.translate(340, 60); g.fillStyle = grad(g, 0, -30, 0, 40, '#ffffff', '#93a5bb'); for (const s of [-1, 1]) for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(s * 14, -10 + i * 7); g.quadraticCurveTo(s * (90 - i * 9), -34 + i * 13, s * (138 - i * 17), -18 + i * 12); g.quadraticCurveTo(s * (80 - i * 9), -8 + i * 10, s * 14, -4 + i * 7); g.fill(); } g.fillStyle = '#d9ad4e'; g.beginPath(); g.arc(0, 4, 21, 0, 6.3); g.fill(); g.fillStyle = '#12223f'; star(g, 15, 5, 0.42); g.restore(); },
    laurel: (g) => { g.fillStyle = grad(g, 0, 0, W4, H4, '#0c0d10', '#2a2415', '#0c0d10'); g.fillRect(0, 0, W4, H4); g.globalAlpha = 0.16; rays(g, 384, 64, 40, 460, '#ffcf5c', 'rgba(0,0,0,0)'); g.globalAlpha = 1; laurel(g, 384, 62, 50, grad(g, 330, 10, 440, 118, '#fff0b0', '#d49a2a', '#ffe08a')); g.fillStyle = '#f0c45a'; g.save(); g.translate(384, 60); star(g, 22, 5, 0.42); g.restore(); g.strokeStyle = grad(g, 0, 0, W4, 0, '#7a5614', '#ffe08a', '#7a5614'); g.lineWidth = 5; g.strokeRect(5, 5, W4 - 10, H4 - 10); },
    longnight: (g) => { g.fillStyle = grad(g, 0, 0, 0, H4, '#060a16', '#1c2f52'); g.fillRect(0, 0, W4, H4); const r = MO.rng(5); g.fillStyle = '#fff'; for (let i = 0; i < 90; i++) { g.globalAlpha = r(); g.fillRect(r() * W4, r() * 90, 1.6, 1.6); } g.globalAlpha = 1; g.fillStyle = '#f2ecd0'; g.beginPath(); g.arc(410, 40, 24, 0, 6.3); g.fill(); g.fillStyle = '#0c1428'; g.beginPath(); g.arc(400, 34, 21, 0, 6.3); g.fill(); hills(g, 106, 6, '#0a0f1c', 2); for (const [x, y, s] of [[200, 40, 1.1], [262, 64, 0.85], [312, 30, 0.7], [150, 74, 0.65]]) chute(g, x, y, s, '#c8d2e4'); g.fillStyle = '#ffb84a'; g.fillRect(352, 100, 5, 6); },
    crossroads: (g) => { g.fillStyle = grad(g, 0, 0, 0, H4, '#8aa0a4', '#c9c0a0'); g.fillRect(0, 0, W4, H4); hills(g, 96, 6, '#5d6a45', 0.5); g.fillStyle = '#4a3726'; g.fillRect(376, 14, 9, 112); const arm = (y, d, c) => { g.fillStyle = c; g.beginPath(); g.moveTo(380 - d * 8, y); g.lineTo(380 + d * 84, y); g.lineTo(380 + d * 100, y + 11); g.lineTo(380 + d * 84, y + 22); g.lineTo(380 - d * 8, y + 22); g.fill(); g.fillStyle = 'rgba(40,30,20,.7)'; g.fillRect(Math.min(380 + d * 14, 380 + d * 70), y + 9, 56, 4); }; arm(22, 1, '#e8e0c8'); arm(50, -1, '#d9cba4'); g.fillStyle = '#39452b'; for (const x of [40, 90, 150, 214, 258]) { g.beginPath(); g.arc(x, 96, 22, 0, 6.3); g.fill(); } },
    ironring: (g) => { g.fillStyle = '#26282b'; g.fillRect(0, 0, W4, H4); g.fillStyle = '#34373b'; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) g.fillRect(i * 62 + (j % 2) * 31 - 31, j * 44 + 2, 58, 40); g.strokeStyle = grad(g, 330, 10, 440, 118, '#ffb46a', '#c23a1c', '#ff9a4a'); g.lineWidth = 11; g.beginPath(); g.arc(384, 64, 42, 0, 6.3); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(384, 64, 26, 0, 6.3); g.stroke(); g.lineWidth = 5; for (let i = 0; i < 4; i++) { const a = i * PI / 2; g.beginPath(); g.moveTo(384 + Math.cos(a) * 14, 64 + Math.sin(a) * 14); g.lineTo(384 + Math.cos(a) * 58, 64 + Math.sin(a) * 58); g.stroke(); } }
  };
  function laurel(g, x, y, r, col) { g.save(); g.translate(x, y); g.strokeStyle = g.fillStyle = col; g.lineWidth = r * 0.06; for (const s of [-1, 1]) { g.beginPath(); g.arc(0, 0, r, PI / 2, PI / 2 + s * 2.35, s < 0); g.stroke(); for (let i = 0; i < 9; i++) { const a = PI / 2 + s * (0.25 + i * 0.245); for (const o of [-1, 1]) { g.save(); g.translate(Math.cos(a) * (r + o * r * 0.13), Math.sin(a) * (r + o * r * 0.13)); g.rotate(a + s * PI / 2 - o * s * 0.5); g.beginPath(); g.ellipse(0, 0, r * 0.17, r * 0.065, 0, 0, 6.3); g.fill(); g.restore(); } } } g.restore(); }
  const disc = (g, a, b) => { g.fillStyle = b; g.beginPath(); g.arc(64, 64, 60, 0, 6.3); g.fill(); g.fillStyle = a; g.beginPath(); g.arc(64, 64, 54, 0, 6.3); g.fill(); };
  const shield = (g, a, b) => { const p = (k) => { g.beginPath(); g.moveTo(64 - 50 * k, 64 - 52 * k); g.quadraticCurveTo(64, 64 - 40 * k, 64 + 50 * k, 64 - 52 * k); g.quadraticCurveTo(64 + 54 * k, 64 + 30 * k, 64, 64 + 58 * k); g.quadraticCurveTo(64 - 54 * k, 64 + 30 * k, 64 - 50 * k, 64 - 52 * k); g.fill(); }; g.fillStyle = b; p(1); g.fillStyle = a; p(0.88); };
  const at = (g, x, y, a, f) => { g.save(); g.translate(x, y); g.rotate(a || 0); f(g); g.restore(); };
  const EMB = {
    star: (g) => { disc(g, '#4a5230', '#e8e3d6'); g.fillStyle = '#f2eee0'; at(g, 64, 66, 0, () => star(g, 44, 5, 0.4)); },
    compass: (g) => { disc(g, '#1f3550', '#c9d3dd'); g.strokeStyle = '#c9d3dd'; g.lineWidth = 2; for (let i = 0; i < 16; i++) at(g, 64, 64, i * PI / 8, () => { g.beginPath(); g.moveTo(0, -48); g.lineTo(0, i % 4 ? -42 : -36); g.stroke(); }); for (let i = 0; i < 4; i++) at(g, 64, 64, i * PI / 2, () => { g.fillStyle = i ? '#c9d3dd' : '#d8433a'; g.beginPath(); g.moveTo(0, -36); g.lineTo(9, 0); g.lineTo(0, 0); g.fill(); g.fillStyle = i ? '#7f91a5' : '#8f241e'; g.beginPath(); g.moveTo(0, -36); g.lineTo(-9, 0); g.lineTo(0, 0); g.fill(); }); },
    oak: (g) => { shield(g, '#e4d6ae', '#4a3a20'); g.fillStyle = '#4f7434'; at(g, 64, 58, 0.35, () => { g.beginPath(); g.moveTo(0, 46); for (const s of [1, -1]) for (let i = 0; i < 4; i++) { const k = s > 0 ? i : 3 - i, y = 28 - k * 18, w = 26 - Math.abs(k - 1.4) * 5; g.quadraticCurveTo(s * w * 1.5, y + (s > 0 ? 6 : -10), s * 9, y - (s > 0 ? 9 : -9)); if (s > 0 && i === 3) g.quadraticCurveTo(0, -50, -8, -34); } g.closePath(); g.fill(); g.strokeStyle = '#2c4a1c'; g.lineWidth = 3; g.beginPath(); g.moveTo(0, 50); g.lineTo(0, -32); g.stroke(); }); },
    wheat: (g) => { disc(g, '#7a2a22', '#e8c25a'); g.fillStyle = g.strokeStyle = '#f0cc66'; g.lineWidth = 3; for (const a of [-0.5, -0.22, 0, 0.22, 0.5]) at(g, 64, 96, a, () => { g.beginPath(); g.moveTo(0, 4); g.lineTo(0, -44); g.stroke(); for (let i = 0; i < 5; i++) for (const s of [-1, 1]) { g.beginPath(); g.ellipse(s * 4.5, -36 - i * 7, 2.8, 6, s * 0.5, 0, 6.3); g.fill(); } }); g.fillStyle = '#d8433a'; g.fillRect(46, 78, 36, 8); },
    wingshield: (g) => { g.fillStyle = '#dfe6ee'; for (const s of [-1, 1]) for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(64 + s * 12, 36 + i * 9); g.quadraticCurveTo(64 + s * (50 - i * 4), 14 + i * 14, 64 + s * (62 - i * 8), 26 + i * 14); g.quadraticCurveTo(64 + s * (40 - i * 4), 42 + i * 9, 64 + s * 12, 44 + i * 9); g.fill(); } g.save(); g.translate(64, 70); g.scale(0.56, 0.62); g.translate(-64, -64); shield(g, '#2b5c9a', '#f0c45a'); g.fillStyle = '#f0c45a'; at(g, 64, 62, 0, () => star(g, 32, 5, 0.42)); g.restore(); },
    lantern: (g) => { disc(g, '#101828', '#aeb9c6'); g.globalAlpha = 0.5; const q = g.createRadialGradient(64, 70, 4, 64, 70, 50); q.addColorStop(0, '#ffc85a'); q.addColorStop(1, 'rgba(255,180,60,0)'); g.fillStyle = q; g.beginPath(); g.arc(64, 70, 50, 0, 6.3); g.fill(); g.globalAlpha = 1; g.strokeStyle = '#e4eaf0'; g.lineWidth = 5; g.beginPath(); g.arc(64, 36, 13, PI, 0); g.stroke(); g.fillStyle = '#e4eaf0'; g.fillRect(44, 38, 40, 8); g.fillRect(42, 92, 44, 9); g.fillStyle = '#fff2c4'; g.fillRect(50, 48, 28, 42); g.fillStyle = '#ff9a30'; g.beginPath(); g.moveTo(64, 54); g.quadraticCurveTo(76, 74, 64, 86); g.quadraticCurveTo(52, 74, 64, 54); g.fill(); g.strokeStyle = '#e4eaf0'; g.lineWidth = 4; g.strokeRect(48, 46, 32, 46); },
    sunburst: (g) => { g.fillStyle = '#e8a82c'; for (let i = 0; i < 16; i++) at(g, 64, 64, i * PI / 8, () => { g.fillStyle = i % 2 ? '#ffdf80' : '#d8901c'; g.beginPath(); g.moveTo(-9, -30); g.lineTo(0, i % 2 ? -54 : -62); g.lineTo(9, -30); g.fill(); }); g.fillStyle = grad(g, 30, 30, 98, 98, '#fff3c0', '#e0a02a'); g.beginPath(); g.arc(64, 64, 32, 0, 6.3); g.fill(); g.strokeStyle = '#9a6412'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#9a6412'; at(g, 64, 66, 0, () => star(g, 21, 5, 0.42)); },
    pair: (g) => { disc(g, '#e8e3d6', '#14161a'); g.save(); g.beginPath(); g.arc(64, 64, 54, 0, 6.3); g.clip(); g.fillStyle = '#2f6aa8'; g.fillRect(0, 0, 64, 128); g.fillStyle = '#c04a34'; g.fillRect(64, 0, 64, 128); g.restore(); g.fillStyle = '#fff'; at(g, 38, 66, 0, () => star(g, 21, 5, 0.42)); at(g, 90, 66, 0, () => star(g, 21, 5, 0.42)); g.fillRect(62, 10, 4, 108); },
    marksman: (g) => { disc(g, '#1a1c1f', '#d9ad4e'); g.strokeStyle = '#d9ad4e'; g.lineWidth = 5; g.beginPath(); g.arc(64, 64, 34, 0, 6.3); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(64, 64, 18, 0, 6.3); g.stroke(); for (let i = 0; i < 4; i++) at(g, 64, 64, i * PI / 2, () => { g.beginPath(); g.moveTo(0, -48); g.lineTo(0, -24); g.stroke(); }); g.fillStyle = '#e0503a'; g.beginPath(); g.arc(64, 64, 7, 0, 6.3); g.fill(); },
    fifty: (g) => { shield(g, '#17233c', '#dfe6ee'); laurel(g, 64, 60, 32, '#f0c45a'); g.fillStyle = '#fff'; g.font = '900 30px Impact, "Arial Narrow", sans-serif'; g.textAlign = 'center'; g.fillText('50', 64, 70); }
  };
  const pics = {};
  /* a canvas with card or emblem `key` on it (a fresh copy each time, so it can sit in more than one place) */
  L.pic = (slot, look) => { const F = slot === 'card' ? CARD : EMB, f = F[look]; if (!f) return null; const c = document.createElement('canvas'); c.width = slot === 'card' ? W4 : 128; c.height = 128; const g = c.getContext('2d'), k = slot + look;
    if (!pics[k]) { const s = document.createElement('canvas'); s.width = c.width; s.height = 128; f(s.getContext('2d')); pics[k] = s; } g.drawImage(pics[k], 0, 0); c.className = slot === 'card' ? 'lk-pc' : 'lk-pe'; c.setAttribute('aria-hidden', 'true'); return c; };

  add('warzone', 'outfit', [
    ['Red Scarf', C, 'A red scarf over nose and mouth, and clear glasses.', 'scarf'],
    ['Signal Corps', U, 'A blue scarf, silver goggles and pale webbing.', 'signal'],
    ['Winter Whitewash', U, 'A white helmet cover, white webbing and a white hood.', 'white'],
    ['Dawn Courier', R, 'Sand-coloured kit, a yellow scarf and amber goggles.', 'courier'],
    ['Steel Helm Veteran', E, 'A bare steel helmet, grey webbing and a dark red scarf.', 'steel'],
    ['Sunburst Commander', G, 'A gold helmet, cream webbing with gold fittings and a white scarf.', 'sunburst']], 1);
  add('warzone', 'outfit', [['Hamlet Guard', EN, 'An orange scarf, moss-green helmet cover and tan leather.', () => tot('w', 25), 'Win 25 matches.', 'hamlet']], 20);
  add('warzone', 'card', [
    ['Paper Map', C, 'A creased map with the way in marked in red.', 'map'],
    ['Canvas Stripe', C, 'Stitched tent canvas with painted stripes.', 'canvas'],
    ['Field Notebook', U, 'A pencil sketch of the church, and a coffee ring.', 'notebook'],
    ['Tin Star', U, 'A bright tin star on blue.', 'tinstar'],
    ['Dawn Patrol', R, 'Three aircraft over the hills at sunrise.', 'dawn'],
    ['Brass Bugle', R, 'A brass bugle on dark red.', 'bugle'],
    ['Silver Wings', E, 'Silver wings round a gold star.', 'wings'],
    ['Golden Laurel', G, 'A gold laurel and star on black.', 'laurel']], 1);
  add('warzone', 'card', [
    ['Crossroads', EN, 'The signpost in the middle of the hamlet.', () => tot('m', 20), 'Finish 20 matches.', 'crossroads'],
    ['Long Night', EN, 'Parachutes coming down past the moon.', () => tot('w', 10), 'Win 10 matches.', 'longnight'],
    ['Iron Ring', EN, 'A hot iron ring on dark plate.', () => tot('k', 250), 'Win 250 fights.', 'ironring']], 20);
  add('warzone', 'emblem', [
    ['Plain Star', C, 'A white star on olive.', 'star'],
    ['Compass', C, 'A compass rose with a red north.', 'compass'],
    ['Oak Branch', U, 'An oak leaf on a cream shield.', 'oak'],
    ['Wheat Sheaf', R, 'A tied sheaf of wheat on dark red.', 'wheat'],
    ['Winged Shield', R, 'A blue shield with silver wings.', 'wingshield'],
    ['Silver Lantern', E, 'A silver lantern, lit.', 'lantern'],
    ['Golden Sunburst', G, 'A gold sun with a star in it.', 'sunburst']], 1);
  add('warzone', 'emblem', [
    ['Able and Baker', EN, 'Two stars, one for each side.', () => { const t = tally(); return [Math.min(5, t.a | 0) + Math.min(5, t.b | 0), 10]; }, 'Win five matches for Able and five for Baker.', 'pair'],
    ['Steady Hand', EN, 'A gold target with a red middle.', () => tot('h', 50), 'Win 50 fights with a headshot.', 'marksman'],
    ['Fifty Wins', EN, 'A laurel round the number 50.', () => tot('w', 50), 'Win 50 matches.', 'fifty']], 20);

  /* ------------------------------------------------------------------ the wire (Warzone): outfit, card, emblem */
  const WIRE = ['outfit', 'card', 'emblem'];
  L.wire = (w) => { const s = WIRE.map((k) => (w[k] ? w[k].no : 0).toString(36)).join(''); return s === '000' ? '' : s; };
  L.read = (ck) => { const o = {}; if (typeof ck !== 'string' || !/^[0-9a-z]{3}$/.test(ck)) return o; WIRE.forEach((k, i) => { const it = L.byNo(k, parseInt(ck[i], 36)); if (it) o[k] = it; }); return o; };
  /* an outfit's kit for a figure of that kind: its side's own (loadout `i`), these colours over it. gear.js asks (G.kit) for indices from 100 */
  L.OUT = OUT;
  const kits = {};
  L.outKit = (kind, i) => { const it = L.byNo('outfit', i - 100), o = it && OUT[it.look], base = MO.gear.KITS[kind]; if (!o || !base) return null; return kits[kind + i] || (kits[kind + i] = Object.assign({}, base[kind === 's' ? 1 : 0], { up: 0, paint: 0, nvg: 0 }, o)); };
  /* a player's card, his emblem on it (or on its own), for the lobby, the table and "Killed by": null when he wears neither */
  L.plate = (w) => { const c = w.card && L.pic('card', w.card.look), e = w.emblem && L.pic('emblem', w.emblem.look); if (!c && !e) return null; const d = document.createElement('span'); d.className = 'lk-plate' + (c ? '' : ' bare'); if (c) d.appendChild(c); if (e) d.appendChild(e); return d; };
  const css = document.createElement('style'); css.textContent = `
.lk-plate{position:relative;display:inline-block;flex:none;width:88px;height:22px;vertical-align:middle}.lk-plate canvas{display:block}.lk-plate .lk-pc{width:100%;height:100%}
.lk-plate .lk-pe{position:absolute;left:2px;top:50%;height:112%;width:auto;transform:translateY(-50%)}.lk-plate.bare{width:24px}.mp-r .lk-plate{order:0}
#mp-dead .lk-plate{display:block;width:240px;height:60px;margin:10px auto 0}#mp-dead .lk-plate.bare{width:60px}#mp-dead .lk-plate.bare .lk-pe{left:0}
.lk-show{position:absolute;left:0;right:0;top:calc(var(--gt) + 8px);bottom:190px;display:flex;align-items:center;justify-content:center;pointer-events:none}.lk-show .lk-plate{width:min(520px,86%);height:auto;aspect-ratio:4/1}.lk-show .lk-plate.bare{width:min(190px,40%);aspect-ratio:1}.lk-show .lk-plate.bare .lk-pe{left:0;width:100%;height:100%}
@media (max-height:460px){.lk-show{bottom:120px}}
@media (max-width:640px) and (orientation:portrait){.lk-show{bottom:130px}}
@media (max-width:900px) and (max-height:460px){#mp-dead .lk-plate{width:176px;height:44px}.mp-r .lk-plate{width:72px;height:18px}.mp-r .lk-plate.bare{width:20px}}
`; document.head.appendChild(css);
  /* the pictures in the Locker's list: a card or emblem as it is, an outfit as a head and shoulders in its colours */
  const hex = (n) => '#' + n.toString(16).padStart(6, '0');
  L.swatchMp = (it, c, g) => { const W = c.width, H = c.height; if (it.slot === 'card') { g.drawImage(L.pic('card', it.look), 0, (H - W / 4) / 2, W, W / 4); return; } if (it.slot === 'emblem') { g.drawImage(L.pic('emblem', it.look), (W - 104) / 2, 4, 104, 104); return; }
    const o = Object.assign({}, MO.gear.KITS.f[0], OUT[it.look]), x = W / 2; g.fillStyle = '#4c4a38'; g.beginPath(); g.moveTo(x - 72, H); g.quadraticCurveTo(x - 66, 78, x - 26, 74); g.lineTo(x + 26, 74); g.quadraticCurveTo(x + 66, 78, x + 72, H); g.fill();      // the uniform stays his side's
    g.fillStyle = hex(o.gear); g.fillRect(x - 44, 74, 15, 38); g.fillRect(x + 29, 74, 15, 38); g.fillRect(x - 34, 96, 68, 16); g.fillStyle = '#9a6a4c'; g.fillRect(x - 22, 34, 44, 28); g.fillStyle = hex(o.bala); g.beginPath(); g.moveTo(x - 25, 50); g.lineTo(x + 25, 50); g.lineTo(x + 27, 76); g.quadraticCurveTo(x, 90, x - 27, 76); g.fill(); if (o.face === 'bala') g.fillRect(x - 24, 34, 48, 8);
    g.fillStyle = o.eyes === 'goggles' ? hex(o.hard) : '#2a2a28'; g.fillRect(x - 24, 38, 48, o.eyes === 'goggles' ? 14 : 3); g.fillStyle = hex(o.lens); g.fillRect(x - 20, 40, 18, 10); g.fillRect(x + 2, 40, 18, 10);
    g.fillStyle = hex(o.cover); g.beginPath(); g.moveTo(x - 34, 40); g.quadraticCurveTo(x - 32, 4, x, 4); g.quadraticCurveTo(x + 32, 4, x + 34, 40); g.quadraticCurveTo(x, 28, x - 34, 40); g.fill(); g.fillStyle = 'rgba(255,255,255,.16)'; g.beginPath(); g.ellipse(x - 10, 16, 14, 6, -0.3, 0, 6.3); g.fill(); };
})();
