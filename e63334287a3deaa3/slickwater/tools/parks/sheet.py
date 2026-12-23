"""All baked parks as flat pictures on a few sheets, to look them over quickly:  python3 -B -I tools/parks/sheet.py assets/parks out.jpg [id ...]   (24 to a sheet)"""
import sys, json, os
from PIL import Image, ImageDraw
D, out = sys.argv[1:3]; ids = sys.argv[3:] or sorted(json.load(open(D + '/index.json')))
C = dict(lawn='#7fa34c', wood_='#5c7a3c', bed='#40662f', hexa='#a9a9a6', blue='#8f99a0', gravel='#cdbb93', conc='#c0bcb4', asph='#77787a', pave='#b3ada1', pale='#c9c2b4', dark='#8a8885', wood='#a98358', dirt='#8f7250', setts='#8b8781', brick='#b06a4e', sand='#e4d29b', turf='#4c9a3e', play='#c56a45', track='#b5493a', court='#4f86a0', water='#4d8fd0')
N = 340; W = 6
for s in range(0, len(ids), 24):
    I = Image.new('RGB', (N * W, N * 4), '#222')
    for i, id in enumerate(ids[s:s + 24]):
        J = json.load(open(f'{D}/{id}.json')); b = J['b']; k = (N - 20) / max(b[2] - b[0], b[3] - b[1]) / 100; im = Image.new('RGB', (N - 4, N - 4), '#333'); d = ImageDraw.Draw(im); P = lambda q: [v * k + (14 if j & 1 else 4) for j, v in enumerate(q)]
        for g in sorted(J['g'], key=lambda g: -abs(sum(g[2][i] * g[2][(i + 3) % len(g[2])] - g[2][(i + 2) % len(g[2])] * g[2][i + 1] for i in range(0, len(g[2]), 2)))):
            d.polygon(P(g[2]), fill=C.get(g[0], '#f0f'))
        for g in J['g']:
            for h in g[3:]:
                pass
        for l in J['l']: d.line(P(l[4]), fill={'wall': '#fff', 'hedge': '#0a0', 'kerb': '#ddd', 'bal': '#fff', 'link': '#f55'}.get(l[0], '#000'), width=2 if l[0] in ('wall', 'bal', 'iron') else 1)
        for t in J['t']: x, y = P(t[1:3]); r = max(1, 160 * k); d.ellipse([x - r, y - r, x + r, y + r], outline='#0f4', width=1)
        for e in J['e']: x, y = P(e[:2]); d.point([x, y], fill='#f80'); d.point([x + 1, y], fill='#f80')
        L = J['p'].get('lamp', []);
        for j in range(0, len(L), 3): x, y = P(L[j:j + 2]); d.rectangle([x - 1, y - 1, x + 1, y + 1], fill='#ff0')
        d.text((3, 1), f'{id} {b[2]-b[0]}x{b[3]-b[1]} @{b[0]},{b[1]}', fill='#fff'); I.paste(im, (i % W * N + 2, i // W * N + 2))
    I.save(out.replace('.jpg', f'{s // 24}.jpg'), quality=88)
