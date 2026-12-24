# Draws the eight number fonts Sudoku's Locker can put on the board and the number keys, and writes them to digits.js.
#   python3 -m venv v && v/bin/pip install fonttools shapely brotli && v/bin/python make-digits.py
# Every number is drawn here: a pen (round, a slanted marker, a flat nib or a square pixel) moved along a line, nothing taken from any
# typeface. Each font holds only 1 to 9, all the same width. Two of them carry a second colour (a COLR table): the
# white inside a neon tube and the gold edge of the gilded ones; the rest of a number always takes the page's own colour, so the puzzle's
# numbers, yours and the wrong ones look as different as ever.
import base64, io, math
from fontTools.colorLib.builder import buildCOLR, buildCPAL
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen
from shapely.affinity import affine_transform, translate
from shapely.geometry import LineString, MultiPoint, Point, Polygon, box
from shapely.geometry.polygon import orient
from shapely.ops import unary_union

W, H = 600, 730   # how wide a number's space is, and how tall it stands


def arc(cx, cy, rx, ry, a, b, n=40):
    return [(cx + rx * math.cos(math.radians(a + (b - a) * i / n)), cy + ry * math.sin(math.radians(a + (b - a) * i / n))) for i in range(n + 1)]


def bez(p, q, r, s, n=26):
    return [tuple((1 - t) ** 3 * p[k] + 3 * (1 - t) ** 2 * t * q[k] + 3 * (1 - t) * t * t * r[k] + t ** 3 * s[k] for k in (0, 1)) for t in (i / n for i in range(n + 1))]


def smooth(P, n=14):   # a curve through every point
    Q = [P[0]] + list(P) + [P[-1]]; out = []
    for i in range(1, len(Q) - 2):
        a, b, c, d = Q[i - 1:i + 3]
        for j in range(n):
            t = j / n
            out.append(tuple(0.5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3) for k in (0, 1)))
    return out + [Q[-2]]


# the lines a pen follows, in a box 1 wide and 1 tall, y up
SIX = [bez((0.80, 1.0), (0.42, 0.86), (0.0, 0.62), (0.0, 0.31)) + arc(0.5, 0.31, 0.5, 0.31, 180, 540, 60)[1:]]
LINES = {
    1: [[(0.16, 0.77), (0.56, 1.0), (0.56, 0.0)]],
    2: [arc(0.5, 0.71, 0.47, 0.29, 168, -28) + bez((0.915, 0.574), (0.80, 0.40), (0.30, 0.22), (0.02, 0.0))[1:] + [(1.0, 0.0)]],
    3: [arc(0.47, 0.755, 0.43, 0.245, 150, -90), arc(0.47, 0.265, 0.5, 0.265, 88, -148)],
    4: [[(0.70, 0.0), (0.70, 1.0), (0.0, 0.27), (1.0, 0.27)]],
    5: [[(0.90, 1.0), (0.17, 1.0), (0.10, 0.52)] + arc(0.47, 0.31, 0.5, 0.31, 138, -146)[0:]],
    6: SIX,
    7: [[(0.0, 1.0), (1.0, 1.0)] + bez((1.0, 1.0), (0.66, 0.66), (0.42, 0.36), (0.36, 0.0))[1:]],
    8: [arc(0.5, 0.765, 0.41, 0.235, -90, 270, 60), arc(0.5, 0.27, 0.5, 0.27, 90, 450, 60)],
    9: [[(1 - x, 1 - y) for x, y in SIX[0]]],
}
SCHOOL = {**LINES,   # as first written at school: an open four, straight backs
    4: [[(0.30, 1.0), (0.02, 0.36), (1.0, 0.36)], [(0.70, 0.72), (0.70, 0.0)]],
    7: [[(0.0, 1.0), (1.0, 1.0), (0.32, 0.0)]],
    9: [arc(0.48, 0.69, 0.46, 0.31, 0, 360, 60), [(0.94, 1.0), (0.94, 0.0)]],
    1: [[(0.24, 0.80), (0.54, 1.0), (0.54, 0.0)]],
}
HAND = {   # quickly, by hand
    1: [smooth([(0.30, 0.74), (0.46, 0.86), (0.60, 1.0)]) + smooth([(0.60, 1.0), (0.55, 0.62), (0.47, 0.30), (0.44, 0.0)])[1:]],
    2: [smooth([(0.10, 0.76), (0.22, 0.93), (0.50, 1.0), (0.80, 0.88), (0.80, 0.64), (0.55, 0.36), (0.22, 0.10), (0.06, 0.03), (0.14, 0.14), (0.36, 0.10), (0.66, 0.01), (0.96, 0.10)])],
    3: [smooth([(0.14, 0.90), (0.42, 1.0), (0.76, 0.92), (0.78, 0.72), (0.56, 0.57), (0.38, 0.53)]) + smooth([(0.38, 0.53), (0.66, 0.52), (0.88, 0.34), (0.74, 0.08), (0.40, -0.01), (0.06, 0.13)])[1:]],
    4: [smooth([(0.36, 1.0), (0.24, 0.72), (0.05, 0.40), (0.10, 0.34)]) + smooth([(0.10, 0.34), (0.50, 0.36), (0.98, 0.42)])[1:], smooth([(0.76, 0.80), (0.68, 0.44), (0.58, 0.0)])],
    5: [smooth([(0.30, 0.95), (0.24, 0.74), (0.17, 0.56)]) + smooth([(0.17, 0.56), (0.42, 0.64), (0.76, 0.54), (0.84, 0.28), (0.60, 0.04), (0.28, 0.0), (0.04, 0.10)])[1:], smooth([(0.28, 0.96), (0.58, 0.95), (0.94, 1.0)])],
    6: [smooth([(0.76, 1.0), (0.44, 0.80), (0.16, 0.50), (0.08, 0.22), (0.26, 0.02), (0.58, 0.02), (0.82, 0.20), (0.74, 0.42), (0.48, 0.46), (0.22, 0.34), (0.12, 0.20)])],
    7: [smooth([(0.08, 0.93), (0.40, 0.96), (0.92, 0.99)]) + smooth([(0.92, 0.99), (0.66, 0.60), (0.46, 0.28), (0.38, 0.0)])[1:], smooth([(0.28, 0.48), (0.54, 0.50), (0.82, 0.54)])],
    8: [smooth([(0.80, 0.86), (0.56, 1.0), (0.26, 0.92), (0.24, 0.70), (0.50, 0.53), (0.78, 0.34), (0.76, 0.08), (0.44, -0.01), (0.14, 0.12), (0.18, 0.34), (0.48, 0.52), (0.76, 0.68), (0.80, 0.86)])],
    9: [smooth([(0.80, 0.84), (0.56, 1.0), (0.24, 0.90), (0.14, 0.68), (0.34, 0.52), (0.62, 0.58), (0.80, 0.78), (0.84, 0.90)]) + smooth([(0.84, 0.90), (0.78, 0.56), (0.68, 0.26), (0.58, 0.0)])[1:]],
}
MARKER = {**LINES, 1: [[(0.22, 0.74), (0.58, 1.0), (0.54, 0.0)]], 4: [[(0.42, 1.0), (0.02, 0.32), (1.0, 0.36)], [(0.76, 0.66), (0.70, 0.0)]], 7: [[(0.0, 0.98), (1.0, 1.0), (0.40, 0.0)]]}
PIXELS = {1: '00100 01100 10100 00100 00100 00100 11111', 2: '01110 10001 00001 00010 00100 01000 11111', 3: '11110 00001 00001 01110 00001 00001 11110', 4: '00010 00110 01010 10010 11111 00010 00010', 5: '11111 10000 11110 00001 00001 10001 01110',
          6: '00110 01000 10000 11110 10001 10001 01110', 7: '11111 00001 00010 00100 01000 01000 01000', 8: '01110 10001 10001 01110 10001 10001 01110', 9: '01110 10001 10001 01111 00001 00010 01100'}


def fit(line, w, ex, ey, slant=0.0):   # a line from the unit box to a number w wide whose ink, ex and ey beyond the line, stands exactly H tall
    x0 = (W - w) / 2 + ex; return [(x0 + x * (w - 2 * ex) + (y - 0.5) * H * slant, ey + y * (H - 2 * ey)) for x, y in line]


def pen(lines, r, cap=1):
    return unary_union([LineString(l).buffer(r, cap_style=cap, join_style=1, quad_segs=14) for l in lines])


def nib(lines, shape):   # a flat pen: the shape swept along each line without turning
    out = []
    for l in lines:
        for a, b in zip(l, l[1:]):
            out.append(MultiPoint([(a[0] + x, a[1] + y) for x, y in shape] + [(b[0] + x, b[1] + y) for x, y in shape]).convex_hull)
    return unary_union(out)


def oval(rx, ry, turn=0.0, n=28):
    c, s = math.cos(turn), math.sin(turn); return [(rx * math.cos(t) * c - ry * math.sin(t) * s, rx * math.cos(t) * s + ry * math.sin(t) * c) for t in (i / n * math.tau for i in range(n))]


def book(thick, thin, w, slab, ball):   # a book number: thick up and down, thin across, with feet and round ends
    shape = oval(thick, thin); g = {}
    for d in range(1, 10):
        L = [fit(l, w, thick, thin) for l in LINES[d]]
        if d == 1: L = [[(W / 2, H - thin), (W / 2, thin)]]
        if d == 4: L = [fit(l, w, thick, thin) for l in [[(0.66, 0.0), (0.66, 1.0)], [(0.62, 0.98), (0.0, 0.29), (1.0, 0.29)]]]
        s = nib(L, shape); x0, x1 = (W - w) / 2, (W + w) / 2; add = []
        if d == 1: add = [box(W / 2 - 165, 0, W / 2 + 165, slab), Polygon([(W / 2 - 165, H * 0.80), (W / 2 - 165, H * 0.80 + slab * 0.8), (W / 2 + thick * 0.6, H), (W / 2, H * 0.86)])]
        if d == 4: add = [box(x0 + w * 0.42, 0, x1 - w * 0.02, slab)]
        if d == 2: add = [box(x0 + 8, 0, x1, slab), Polygon([(x1 - slab, 0), (x1, 0), (x1, slab * 2.7), (x1 - slab * 0.8, slab * 2.7)])]
        if d == 7: add = [box(x0, H - slab, x1, H), Polygon([(x0, H), (x0 + slab, H), (x0 + slab * 0.8, H - slab * 2.7), (x0, H - slab * 2.7)])]
        if d == 5: add = [box(x0 + w * 0.12, H - slab * 1.15, x1 - w * 0.07, H)]
        if ball:
            for i, (l, e) in enumerate(((L[0], 0), (L[-1], -1))):
                if (d, i) in ((2, 0), (3, 0), (3, 1), (5, 1), (6, 0), (9, 1)):
                    x, y = l[e] if (d, i) not in ((9, 1),) else l[0]
                    if d == 9: x, y = L[0][0]
                    add.append(Point(x, min(H - ball, max(ball, y))).buffer(ball, quad_segs=14))
        g[d] = unary_union([s] + add).intersection(box(0, 0, W, H))
    return g


def style(n):
    """[ (layers of numbers, their colours or None for the page's own) ], the plain shape first"""
    if n == 1: return [({d: pen([fit(l, 430, 46, 46) for l in SCHOOL[d]], 46, 2) for d in SCHOOL}, None)]
    if n == 2: return [({d: nib([fit(l, 450, 46, 41, 0.10) for l in HAND[d]], oval(48, 34, 0.8)) for d in HAND}, None)]
    if n == 3: return [({d: pen([fit(l, 500, 80, 80) for l in LINES[d]], 80) for d in LINES}, None)]
    if n == 4:
        t = math.radians(32); u, v = (math.cos(t), math.sin(t)), (-math.sin(t), math.cos(t)); q = [(a * 70 * u[0] + b * 30 * v[0], a * 70 * u[1] + b * 30 * v[1]) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1))]
        return [({d: nib([fit(l, 500, 80, 70, 0.04) for l in MARKER[d]], q).buffer(8, quad_segs=5) for d in MARKER}, None)]
    if n == 5: return [(book(62, 27, 460, 62, 0), None)]
    if n == 6:
        k = H / 7; return [({d: unary_union([box(W / 2 + (i - 2.5) * k, H - (j + 1) * k, W / 2 + (i - 1.5) * k, H - j * k) for j, r in enumerate(P.split()) for i, c in enumerate(r) if c == '1']) for d, P in PIXELS.items()}, None)]
    if n == 7:
        L = {d: [fit(l, 464, 55, 55) for l in LINES[d]] for d in LINES}; tube = {d: pen(L[d], 55) for d in L}
        return [(tube, None), ({d: pen(L[d], 10) for d in L}, '#ffffffd0')]
    G = book(66, 17, 480, 34, 58); return [(G, None), ({d: g.buffer(36, quad_segs=8) for d, g in G.items()}, '#6e4704ff'), ({d: g.buffer(25, quad_segs=8) for d, g in G.items()}, '#ffcb4dff'), ({d: translate(g, -9, 11).buffer(17, quad_segs=8).intersection(g.buffer(25, quad_segs=8)) for d, g in G.items()}, '#fff2bdff'), (G, None)]


def glyph(shape):
    p = TTGlyphPen(None)
    for g in getattr(shape.simplify(0.9), 'geoms', [shape.simplify(0.9)]):
        g = orient(g, -1)
        for ring in [g.exterior] + list(g.interiors):
            pts = [(round(x), round(y)) for x, y in ring.coords[:-1]]
            pts = [q for i, q in enumerate(pts) if q != pts[i - 1]]
            if len(pts) < 3: continue
            p.moveTo(pts[0])
            for q in pts[1:]: p.lineTo(q)
            p.closePath()
    return p.glyph()


def font(n):
    L = style(n); names, G, M = ['.notdef'], {'.notdef': TTGlyphPen(None).glyph()}, {'.notdef': (W, 0)}; layers = {}; pal = [c for _, c in L[1:] if c]
    for i, (g, c) in enumerate(L):
        for d in range(1, 10):
            k = f'n{d}' + (f'.{i}' if i else ''); names.append(k); G[k] = glyph(g[d]); M[k] = (W, 0)
    # (the layers of a two-colour number, back to front. The page's colour is number 0xFFFF)
    if len(L) > 1:
        for d in range(1, 10): layers[f'n{d}'] = ([(f'n{d}', 0xFFFF)] if n == 7 else []) + [(f'n{d}.{i}', pal.index(c) if c else 0xFFFF) for i, (_, c) in enumerate(L) if i]
    b = FontBuilder(1000, isTTF=True); b.setupGlyphOrder(names); b.setupCharacterMap({48 + d: f'n{d}' for d in range(1, 10)}); b.setupGlyf(G); b.setupHorizontalMetrics({k: (W, b.font['glyf'][k].xMin if hasattr(b.font['glyf'][k], 'xMin') else 0) for k in names})
    b.setupHorizontalHeader(ascent=950, descent=-220); b.setupNameTable({'familyName': f'Sudoku Digits {n}', 'styleName': 'Regular'}); b.setupOS2(sTypoAscender=950, sTypoDescender=-220, usWinAscent=950, usWinDescent=220); b.setupPost(keepGlyphNames=False)
    if layers:
        b.font['COLR'] = buildCOLR(layers, version=0); b.font['CPAL'] = buildCPAL([[tuple(int(c[i:i + 2], 16) / 255 for i in (1, 3, 5, 7)) for c in pal]])
    b.font.flavor = 'woff2'; f = io.BytesIO(); b.font.save(f); return f.getvalue()


if __name__ == '__main__':
    F = [font(n) for n in range(1, 9)]
    open('digits.js', 'w').write("// Sudoku's own number fonts, 1 to 9 only (woff2), drawn by make-digits.py: change them there, not here. Used by locker.js.\nwindow.SudokuDigits = [null,\n" + ',\n'.join("  '" + base64.b64encode(f).decode() + "'" for f in F) + '\n];\n')
    print([len(f) for f in F])
