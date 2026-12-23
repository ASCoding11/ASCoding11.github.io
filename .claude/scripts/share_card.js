#!/usr/bin/env node
/*
 * Draws logo/share-card.jpg (1200 x 630), the picture messaging apps and social sites show when someone sends a
 * link to the home page (og:image in index.html). Run from the repo root: node .claude/scripts/share_card.js
 *
 * Change SLATS to swap a game: the picture, the point in it to centre on (in its own 1920 x 1200 pixels) and how much
 * to scale it. Use released games only: no secret games or admin-only previews. If the picture changes a lot, save it
 * under a new file name (and update index.html), because apps remember a picture by its address.
 */
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '../..'), BR = 'e63334287a3deaa3/';
const W = 1200, H = 630, SKEW = 96, GAP = 7;
const SLATS = [
  // picture, focus x, focus y, scale, width of the slat, lean
  [BR + 'shell-crackers/preview.jpg', 928, 700, .47, 222],
  [BR + 'slipstream/preview.jpg', 1010, 720, .57, 206],
  [BR + 'fastbreak/preview.jpg', 1235, 520, .52, 200],
  [BR + 'tumble-trials/preview.jpg', 800, 800, .60, 196],
  [BR + 'boostball/preview.jpg', 1590, 790, .48, 208],
  ['docket/preview.jpg', 1462, 440, .82, 260, true],   // true: lean the picture with its slat, so its columns fit
];
const FOCUS_Y = 205;   // where each focus point lands: above the wordmark
const uri = (f, t) => `data:${t};base64,` + fs.readFileSync(path.join(ROOT, f)).toString('base64');

let x = -74, defs = '', slats = '';
SLATS.forEach(([src, fx, fy, s, w, lean], i) => {
  // Each slat leans right at the top; x is its left edge at the bottom
  const edge = x + SKEW * (1 - FOCUS_Y / H);
  const cx = edge + (Math.min(edge + w - GAP, W) - Math.max(edge, 0)) / 2 + Math.max(0, -edge);
  defs += `<clipPath id="c${i}"><path d="M${x + SKEW} 0H${x + SKEW + w - GAP}L${x + w - GAP} ${H}H${x}Z"/></clipPath>`;
  slats += `<g clip-path="url(#c${i})"><image href="${uri(src, 'image/jpeg')}" x="${cx - fx * s}" y="${FOCUS_Y - fy * s}" width="${1920 * s}" height="${1200 * s}"${lean ? ` transform="matrix(1 0 ${-SKEW / H} 1 ${SKEW / H * FOCUS_Y} 0)" style="filter:brightness(1.45) saturate(1.25)"` : ''}/></g>`;
  x += w;
});
// The home page's airflow lines, faint, behind the wordmark
let lines = '';
for (let i = 0; i < 13; i++) {
  const y = 415 + i * 18, a = 10 + i;
  lines += `<path d="M0 ${y}C260 ${y - a} 420 ${y + a * 1.4} 640 ${y}S1000 ${y - a * 1.6} 1200 ${y - a}" stroke="url(#flow)" stroke-opacity="${.16 + .02 * (i % 4)}"/>`;
}
const html = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter+Tight:wght@600;700&display=block">
<style>
*{margin:0;box-sizing:border-box}body{width:${W}px;height:${H}px;background:#08090B;overflow:hidden;position:relative;font-family:"Inter Tight";color:#F2F3F5}
svg{position:absolute;inset:0}
.lock{position:absolute;left:0;right:0;bottom:82px;display:flex;justify-content:center;align-items:center;gap:26px}
.lock img{height:158px}.lock b{font-weight:700;font-size:178px;line-height:1;letter-spacing:-.055em;padding-right:.05em}
p{position:absolute;left:0;right:0;bottom:30px;text-align:center;font-weight:600;font-size:35px;line-height:1.2;letter-spacing:-.015em}
i{font-style:normal;color:#EF9438;margin:0 .35em}
</style>
<svg width="${W}" height="${H}" fill="none"><defs>${defs}
<linearGradient id="fade" x1="0" y1="0" x2="0" y2="1"><stop offset=".40" stop-color="#08090B" stop-opacity="0"/><stop offset=".57" stop-color="#08090B" stop-opacity=".86"/><stop offset=".66" stop-color="#08090B"/></linearGradient>
<radialGradient id="mar" cx="0" cy="1" r=".6"><stop stop-color="#74140D" stop-opacity=".6"/><stop offset="1" stop-color="#74140D" stop-opacity="0"/></radialGradient>
<radialGradient id="ora" cx="1" cy="1" r=".55"><stop stop-color="#EF9438" stop-opacity=".26"/><stop offset="1" stop-color="#EF9438" stop-opacity="0"/></radialGradient>
<linearGradient id="flow"><stop stop-color="#C2362B"/><stop offset=".5" stop-color="#fff"/><stop offset="1" stop-color="#EF9438"/></linearGradient></defs>
${slats}<path fill="url(#fade)" d="M0 0H${W}V${H}H0z"/><path fill="url(#mar)" d="M0 0H${W}V${H}H0z"/><path fill="url(#ora)" d="M0 0H${W}V${H}H0z"/>${lines}</svg>
<div class="lock"><img src="${uri('logo/as-logo-dark-mode.svg', 'image/svg+xml')}"><b>ASCoding</b></div>
<p>Free games<i>/</i>Study tools<i>/</i>Engineering</p>`;

(async () => {
  const b = await chromium.launch();
  const p = await b.newPage({ viewport: { width: W, height: H } });
  await p.setContent(html, { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  if (!await p.evaluate(() => [...document.fonts].some(f => f.family.includes('Inter Tight') && f.status === 'loaded'))) throw new Error('Inter Tight did not load');
  await p.screenshot({ path: path.join(ROOT, 'logo/share-card.jpg'), type: 'jpeg', quality: 90 });
  await b.close();
})().catch(e => { console.error(e); process.exit(1); });
