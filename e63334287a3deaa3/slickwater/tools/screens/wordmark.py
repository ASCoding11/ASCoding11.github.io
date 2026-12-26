"""The wordmark (assets/screens/wordmark.svg): GRAND BURGLARY set tight in Jost SemiBold (SIL Open Font Licence), turned into
outlines, with the bowl of the first word's d made into the dial of a safe.   python3 wordmark.py Jost-600.ttf > ../../assets/screens/wordmark.svg
Both words are one shape in currentColor (class w); the dial's index is class i, the lamp colour."""
import sys, math
from fontTools.ttLib import TTFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
f = TTFont(sys.argv[1]); gs = f.getGlyphSet(); cm = f.getBestCmap(); K = f['head'].unitsPerEm / 1000
TRACK = -20 * K; KERN = {'ry': 26, 'rg': 8, 'ra': 4}; out = []; lines = [('Grand', 0), ('Burglary', 812 * K)]; dial = None; right = 0
for word, dy in lines:
    x = 0
    for i, c in enumerate(word):
        g = cm[ord(c)]; b = BoundsPen(gs); gs[g].draw(b)
        if i == 0: x = -b.bounds[0]
        if c == 'd':                                             # bowl: a disc as big as the a's; stem: a plain bar
            a = BoundsPen(gs); gs[cm[ord('a')]].draw(a); ax0, ay0, ax1, ay1 = a.bounds; r = (ay1 - ay0) / 2; cy = dy - (ay0 + ay1) / 2; cx = x + b.bounds[0] + r; dial = (cx, cy, r)
            stem = 122 * K; X = x + b.bounds[2] - stem; out.append(f'M{X:.0f} {dy:.0f}V{dy - b.bounds[3]:.0f}H{X + stem:.0f}V{dy:.0f}Z')
        else:
            p = SVGPathPen(gs, ntos=lambda v: f'{v:.0f}'); gs[g].draw(TransformPen(p, (1, 0, 0, -1, x, dy))); out.append(p.getCommands())
        x += gs[g].width + TRACK + KERN.get(word[i:i + 2], 0) * K; right = max(right, x)
cx, cy, r = dial; n = 40; t = ''
for i in range(n):
    if i == 0: continue
    a = math.radians(i * 360 / n - 90); l = .30 if i % 5 == 0 else .17; t += f'M{cx + math.cos(a) * r * .93:.0f} {cy + math.sin(a) * r * .93:.0f}L{cx + math.cos(a) * r * (.93 - l):.0f} {cy + math.sin(a) * r * (.93 - l):.0f}'
top = -760 * K; h = 812 * K + 256 * K - top; w = right + 60 * K
print(f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-6 {top:.0f} {w:.0f} {h:.0f}" role="img" aria-label="Grand Burglary"><defs><mask id="gbd" maskUnits="userSpaceOnUse" x="{cx-r-9:.0f}" y="{cy-r-9:.0f}" width="{2*r+18:.0f}" height="{2*r+18:.0f}"><circle cx="{cx:.0f}" cy="{cy:.0f}" r="{r:.0f}" fill="#fff"/><path d="{t}" stroke="#000" stroke-width="{r*.055:.0f}"/><circle cx="{cx:.0f}" cy="{cy:.0f}" r="{r*.5:.0f}" fill="none" stroke="#000" stroke-width="{r*.05:.0f}"/><path d="M{cx:.0f} {cy-r*.62:.0f}L{cx-r*.17:.0f} {cy-r*1.02:.0f}H{cx+r*.17:.0f}Z" fill="#000"/></mask></defs><path class="w" fill="currentColor" d="{"".join(out)}"/><circle class="w" fill="currentColor" cx="{cx:.0f}" cy="{cy:.0f}" r="{r:.0f}" mask="url(#gbd)"/><path class="i" fill="#ff9a3c" d="M{cx:.0f} {cy-r*.66:.0f}L{cx-r*.13:.0f} {cy-r*.97:.0f}H{cx+r*.13:.0f}Z"/></svg>')
