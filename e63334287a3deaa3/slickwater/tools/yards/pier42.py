"""
Pier 42's park and Corlears Hook's edge as they are since the rebuilding (OpenStreetMap still has the bare pier): gardens between winding paths, places to play, green courts.
Paths, beds and lawns are traced by eye from New York State's aerial photograph of 2024 (tools/photos/airbox.py), +-1.5 m; outlines of the land and the courts stay the map's.

    python3 -B tools/yards/pier42.py > js/sets/pier42data.js        (needs shapely)
"""
import json, os
import shapely.geometry as sg, shapely.ops as so
HERE = os.path.dirname(os.path.abspath(__file__)); J = json.load(open(os.path.join(HERE, '../../assets/parks/pier42.json'))); B = J['b']
def ring(q): return [(q[i] / 100 + B[0], q[i + 1] / 100 + B[1]) for i in range(0, len(q), 2)]
def P(l): return sg.Polygon(l).buffer(0)
old = [(g[0], P(ring(g[2])).difference(so.unary_union([P(ring(h)) for h in g[3:]])) if len(g) > 3 else P(ring(g[2]))) for g in J['g']]
land = so.unary_union([p.buffer(0.02) for _, p in old]).buffer(-0.02)
WAYS = []
def path(w, *l):
    WAYS.append([w] + [round(v, 1) for q in l for v in q]); return sg.LineString(l).buffer(w / 2, join_style=1, quad_segs=3)
# the garden: from the fence beside the drive to the field and the courts; then along the water up to the ferry
garden = P([(2646, 4570), (2700, 4531), (2752, 4495), (2822, 4447), (2880, 4408), (2926, 4376), (2952, 4345), (2982, 4311), (2992, 4318), (3004, 4326), (3018, 4340), (3013, 4343.5), (2986, 4362), (2966, 4376), (2947, 4393), (2938, 4401), (2912, 4419), (2893, 4437), (2884, 4441), (2872, 4452), (2791, 4510), (2741, 4545), (2722, 4557), (2692, 4576), (2654, 4577)])
# the pound of the story (js/sets/pound.js) reaches farther north than the real lot, and its cars leave right across the garden's west end: the garden keeps off both
import math
def pound(u, v, c=math.cos(0.6323), s=math.sin(0.6323)): return (2667.4 + u * c + v * s, 4600.2 + v * c - u * s)
garden = garden.difference(P([pound(-4, -18.5), pound(64.5, -18.5), pound(64.5, 60), pound(-4, 60)])).difference(P([pound(-40, -60), pound(27.5, -60), pound(27.5, -10), pound(-40, -10)]))
paths = so.unary_union([
    path(4.2, (2679, 4549.5), (2690, 4551.5), (2701, 4545), (2712, 4543.5), (2724, 4548), (2737, 4545.5), (2747, 4532), (2751, 4520), (2755.5, 4510), (2767, 4500), (2782, 4491.5), (2795, 4481), (2807, 4472), (2827, 4466.5), (2845, 4462), (2857, 4455), (2866, 4446), (2873, 4434), (2886, 4427.5), (2896, 4428.5), (2914, 4425), (2930, 4414), (2939, 4402), (2932, 4390.5), (2945, 4372), (2960, 4356), (2975, 4342), (2988, 4330), (3000, 4330), (3012, 4337), (3019, 4344)),
    path(2.6, (2701, 4545), (2715, 4535), (2735, 4523.5), (2751, 4515)), path(2.6, (2741, 4498), (2747, 4508), (2746, 4518)),
    path(2.4, (2827.5, 4466), (2834, 4455.5), (2847, 4452.5), (2855.5, 4455)), path(2.4, (2846, 4453), (2849, 4443.5), (2860, 4437), (2873, 4433.5)), path(3, (2873, 4434), (2879, 4422), (2889, 4417.5), (2900, 4410), (2914, 4397.5), (2925, 4391.5), (2933, 4390)),
    path(3, (2921, 4385), (2932, 4390.5), (2944, 4398)), path(3, (2981, 4318), (2988, 4330)), path(2.8, (2896, 4429), (2893, 4437), (2887, 4446)), path(3.4, (2866, 4446), (2873, 4453)), path(2.4, (2790, 4484), (2795, 4481))])
plaza = P([(2678, 4551), (2690, 4545), (2700, 4543), (2697, 4550), (2688, 4555)])
spots = so.unary_union([sg.Point(x, z).buffer(r, quad_segs=3) for x, z, r in [(2686, 4548.6, 1.6), (2692.6, 4546.6, 1.7)]])
def blob(*l): return so.unary_union([sg.Point(x, z).buffer(r, quad_segs=6) for x, z, r in l]).buffer(3, quad_segs=5).buffer(-3, quad_segs=5)
water = blob((2760, 4523, 5.5), (2766, 4517, 6.5), (2770, 4511, 5)); slide = blob((2800, 4487, 5), (2808, 4482, 6.5), (2817, 4477.5, 5.5), (2825, 4475.5, 4.5)); climb = blob((2781, 4504, 6), (2786, 4500, 6)); sand = blob((2773, 4508, 5), (2778, 4503, 5), (2794, 4495, 4)).difference(climb.buffer(0.3))
play = so.unary_union([water, slide, climb, sand]).buffer(1.6)
meadow = so.unary_union([P([(2884, 4424), (2894, 4414), (2916, 4397), (2930, 4393), (2937, 4402), (2927, 4413), (2908, 4423)]), P([(2935, 4391), (2963, 4356), (2984, 4334), (2998, 4332), (3012, 4342), (2985, 4362), (2964, 4377), (2947, 4392)]), P([(2716, 4550), (2742, 4526), (2747, 4525), (2744, 4533), (2736, 4543)]), P([(2790, 4497), (2796, 4490), (2803, 4491), (2799, 4499), (2793, 4500)])])
house = [P([(2708, 4537), (2720, 4529), (2727, 4522), (2731, 4527), (2712, 4541)])]
courts = so.unary_union([p for n, p in old if n in ('track', 'court', 'turf')]); deck = land.difference(courts)
G = garden.intersection(deck).difference(so.unary_union([paths, play, plaza.difference(spots)] + house).buffer(0)); hard = deck.difference(G).difference(so.unary_union([water, slide, climb, sand]))
out = []
def put(name, g, least=1.2):
    g = g.simplify(0.06).buffer(0)
    for q in getattr(g, 'geoms', [g]):
        if q.geom_type != 'Polygon' or q.area < least: continue
        out.append([name, 0] + [[v for x, z in list(r.coords)[:-1] for v in (round((x - B[0]) * 100), round((z - B[1]) * 100))] for r in [q.exterior] + list(q.interiors)])
for n, p in old:
    if n == 'track' or n == 'court': put('court', p)
    elif n == 'turf': put('turf', p)
put('lawn', G.intersection(meadow)); put('bed', G.difference(meadow)); put('play', slide); put('play', water); put('court', climb); put('sand', sand); put('conc', hard, 0.3)
print('// written by tools/yards/pier42.py: the ground of Pier 42\'s park, [material, height, outline, holes ...] in centimeters from the corner of assets/parks/pier42.json\nRP.PIER42 = ' + json.dumps(out, separators=(',', ':')) + ';\n// its paths: [width, x, z, x, z ...] in meters of the city\nRP.PIER42.ways = ' + json.dumps(WAYS, separators=(',', ':')) + ';')
import sys; print({k: round(sum(P(ring(g[2])).area for g in out if g[0] == k)) for k in set(g[0] for g in out)}, len(out), file=sys.stderr)
