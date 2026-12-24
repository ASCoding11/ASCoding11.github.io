"""East River Park, drawn by hand for bake.py (hand='riverpark'). Down to z 3490 (north of the rebuilding of 2025) as it lay in New York State's air photos of 2018 and 2024:
courts, playground, two diamonds, the track, the wood, the ball fields. Below that as it is rebuilt: paths and field from OpenStreetMap (May 2026), the lawn, courts and seating after
the City's plan of what is open. Everything in the world's metres. lay() gives back ground, places to play, fences, trees and where none may stand."""
import math, numpy as np
import shapely, shapely.geometry as sg, shapely.ops as so, shapely.affinity as sa
CUT = 3490
def P(*a): return sg.Polygon([(a[i], a[i + 1]) for i in range(0, len(a), 2)]).buffer(0)
def soft(g, r=3): return g.buffer(-r).buffer(2 * r).buffer(-r)
def way(w, *a): return sg.LineString([(a[i], a[i + 1]) for i in range(0, len(a), 2)]).buffer(w / 2)
def disc(x, z, r, b=None): g = sg.Point(x, z).buffer(1, 24); return sa.scale(g, r, b or r)
def rect(x, z, hl, hw, deg): return sa.translate(sa.rotate(sg.box(-hl, -hw, hl, hw), -deg, origin=(0, 0)), x, z)      # deg: as the game turns, the long side's
def play(L, F, what, m, x, z, hl, hw, deg, rim=1.6):
    if rim: L.append((9, 0, 'asph' if rim > 0 else m, rect(x, z, hl + abs(rim), hw + abs(rim), deg)))
    L.append((10, 0, m, rect(x, z, hl, hw, deg))); F.append([what, x, z, deg, hl, hw])
def fence(E, g, h=3.0, every=46):                                    # chain link round a field, with openings
    b = g.exterior; n = max(2, round(b.length / every)); E.append(('link', h, b.difference(so.unary_union([b.interpolate((i + 0.5) / n, normalized=True).buffer(2.4) for i in range(n)]))))
def diamond(F, hx, hz, tx, tz, s=22, what='softball'):                # home plate, and a point the outfield lies toward
    l = math.hypot(tx - hx, tz - hz); dx, dz = (tx - hx) / l, (tz - hz) / l; c, k = (dx + dz) / 2 ** .5, (dx - dz) / 2 ** .5; q = s - 5
    F.append([what, hx + q * c + q * k, hz - q * k + q * c, math.degrees(math.atan2(k, c)), s, s])

def lay(O, LAND, W):
    L, F, N, T, E = [], [], [], [], []; shore = LAND.boundary; x0, z0, x1, z1 = O.bounds
    west = O.difference(sa.translate(O, 8.5, 0)).difference(shore.buffer(13)); espl = shore.buffer(11).intersection(O)
    up = lambda g: g.intersection(sg.box(0, 0, 9e3, CUT)); down = lambda g: g.intersection(sg.box(0, CUT, 9e3, 9e3))
    A = lambda m, g, t=7: L.append((t, 0, m, g))
    if z0 < CUT - 1:
        N += [rect(2796, 3032, 24, 8.5, -72), rect(2775, 2784.5, 7.5, 5.5, 18)]      # the track house and the comfort station: the City's
        A('lawn', up(O.difference(west).difference(espl)), 5); A('asph', up(west), 6)
        # E 12th Street to E 10th: a strip of shrubs, courts for basketball in a ring of bushes, the big playground under its trees
        A('bed', soft(P(2727, 2560, 2734, 2557, 2744, 2580, 2745, 2600, 2741, 2612, 2733, 2606, 2729, 2585), 1.5)); A('hexa', P(2728, 2613, 2752, 2611, 2763, 2606, 2786, 2660, 2776, 2650, 2757, 2627, 2735, 2632)); A('asph', P(2737, 2632, 2766, 2630, 2783, 2668, 2786, 2690, 2742, 2690))
        A('bed', P(2735, 2634, 2743, 2627, 2757, 2627, 2766, 2633, 2770, 2650, 2779, 2668, 2776, 2673, 2764, 2650, 2761, 2636, 2745, 2635, 2741, 2648, 2739, 2676, 2735, 2676), 8)
        play(L, F, 'basketball', 'court', 2754.6, 2648.4, 6.6, 7.6, -73, 0); play(L, F, 'basketball', 'court', 2763.2, 2670.6, 14, 7.6, -73, 0)
        yard = soft(P(2743, 2684, 2783, 2684, 2801, 2716, 2803, 2745, 2797, 2762, 2783, 2769, 2765, 2769, 2750, 2762, 2744, 2745), 5); A('bed', yard.buffer(3.6), 7); A('asph', yard, 8); A('hexa', way(4, 2778, 2688, 2786, 2700, 2803, 2730), 7)
        A('bed', P(2784, 2678, 2788, 2679, 2794, 2700, 2790, 2702, 2785, 2692)); A('play', soft(P(2758, 2712, 2776, 2709, 2795, 2726, 2797, 2748, 2782, 2762, 2766, 2756, 2756, 2736), 4), 9)
        A('track', P(2777, 2713, 2789, 2711, 2793, 2724, 2781, 2728), 10); A('court', P(2750, 2751, 2766, 2760, 2762, 2768, 2749, 2762), 10); F += [['playground', 2783, 2742, 60, 14, 9.5], ['playground', 2766, 2738, 70, 11, 7], ['handball', 2785, 2719.6, 13, 7, 6]]
        A('hexa', P(2745, 2770, 2756, 2768, 2768, 2773, 2790, 2772, 2806, 2752, 2814, 2752, 2799, 2768, 2806, 2780, 2790, 2783, 2766, 2788, 2746, 2794), 7); A('bed', P(2799, 2768, 2811, 2752, 2820, 2778, 2807, 2779), 8); A('lawn', soft(P(2745, 2769, 2756, 2770, 2766, 2777, 2760, 2783, 2745, 2788), 1), 8)
        # two diamonds nose to tail in one field
        f = P(2750, 2801, 2787, 2788, 2806, 2782, 2813, 2804, 2843, 2872, 2840, 2881, 2812, 2893, 2776, 2898, 2771, 2888, 2750, 2834); A('lawn', f, 8); N.append(f); fence(E, f); A('dirt', disc(2799.5, 2801.5, 17).union(P(2789, 2788, 2807, 2783, 2813, 2801, 2799, 2806)).intersection(f), 9); A('dirt', disc(2784.5, 2879, 18.4).union(P(2771, 2884, 2777, 2897, 2796, 2893, 2784, 2872)).intersection(f), 9)
        diamond(F, 2805.5, 2788, 2790, 2822); diamond(F, 2776.5, 2892.5, 2798, 2858); A('conc', P(2763, 2871, 2766, 2870, 2773, 2891, 2770, 2893), 9); A('conc', P(2783, 2901, 2811, 2892, 2814, 2898, 2786, 2907), 9); A('hexa', P(2750, 2902, 2784, 2903, 2843, 2884, 2850, 2893, 2857, 2920, 2800, 2920, 2752, 2919), 7); A('bed', P(2852, 2888, 2857, 2888, 2868, 2912, 2866, 2920, 2857, 2908), 8)
        # gardens of the neighbours, and the track with its field
        A('asph', P(2757, 2919, 2800, 2919, 2806, 2932, 2794, 2950, 2790, 2980, 2776, 2985, 2768, 2950), 7)
        for i in range(5): A('bed', P(*[v for u, w in ((0, 0), (9, -2.6), (11, 2.4), (2, 5)) for v in (2771 + i * 2.2 + u, 2927 + i * 11 + w)]), 8)
        oval = sg.LineString([(2839, 2970), (2868, 3059)]); A('asph', P(2788, 2985, 2805, 2975, 2829, 3084, 2812, 3074), 7); A('track', oval.buffer(38), 9); inner = oval.buffer(29); A('turf', inner, 10); A('wline', so.unary_union([oval.buffer(29.1 + i * 1.45).exterior.buffer(0.045) for i in range(7)]).union(way(0.1, 2830, 3070, 2838.4, 3067.3)), 10.5); N.append(oval.buffer(40)); fence(E, oval.buffer(39.4), 1.2, 60); A('track', P(2806, 2953, 2846, 2943, 2850, 2957, 2826, 2965, 2826, 2972, 2806, 2978).intersection(inner), 11); A('track', way(1.4, 2851, 3085, 2891, 3069).union(way(1.4, 2849, 3081, 2889, 3065)), 11); A('sand', rect(2892.5, 3064.5, 4.2, 1.7, 22).union(rect(2848, 3084.6, 4.2, 1.7, 22)).intersection(inner), 12)
        F.append(['soccer', 2851.5, 3010, -72, 40, 25])
        # the wood with its tables, and a way through it
        A('asph', P(2836, 3146, 2862, 3138, 2900, 3127, 2917, 3117, 2923, 3121, 2920, 3129, 2902, 3134, 2864, 3145, 2838, 3154), 8); A('asph', P(2834, 3107, 2850, 3112, 2851, 3127, 2838, 3130), 8); T += [('wood', P(2822, 3096, 2850, 3103, 2880, 3099, 2906, 3084, 2909, 3118, 2868, 3134, 2834, 3143, 2826, 3118).difference(oval.buffer(41)), 6.4)]
        # field 6: a diamond at one end and one of coloured turf at the other
        f = P(2905, 3157, 2921, 3157, 2938, 3163, 2944, 3170, 2957, 3216, 2975, 3277, 2982, 3300, 2998, 3353, 2942, 3371, 2933, 3346, 2919, 3331, 2914, 3325, 2924, 3306, 2913, 3262, 2902, 3258, 2878, 3254, 2871, 3236, 2885, 3193, 2896, 3184); A('turf', f, 8); N.append(f); fence(E, f); A('dirt', disc(2909.5, 3226, 24.5, 27).union(P(2874, 3240, 2880, 3252, 2903, 3254, 2890, 3205)).intersection(f), 9)
        A('dirt', disc(2944, 3321, 23.5).intersection(P(2916, 3333, 2934, 3298, 2990, 3300, 2972, 3352, 2940, 3346)).difference(rect(2938, 3324, 11, 11, 20)), 9); diamond(F, 2878.5, 3246, 2909, 3222, 23, 'baseball'); diamond(F, 2922.5, 3331.5, 2946, 3320, 20)
        A('asph', way(5, 2856, 3214, 2852, 3190, 2861, 3168, 2882, 3154, 2908, 3147, 2932, 3149, 2948, 3160, 2955, 3185), 8); A('brick', way(4, 2884, 3192, 2872, 3232, 2877, 3252, 2908, 3258, 2914, 3266, 2921, 3300, 2911, 3325, 2917, 3339, 2934, 3348), 7.5); A('asph', way(6, 2949, 3172, 2962, 3216, 2980, 3278, 2987, 3300, 3001, 3348), 7)
        # fields 3 and 4
        f = P(2942, 3373, 2999, 3355, 3007, 3372, 3017, 3412, 3028, 3449, 3026, 3472, 3015, 3483, 3001, 3486, 2972, 3486, 2969, 3464, 2948, 3403); A('lawn', f, 8); N.append(f); fence(E, f); A('dirt', disc(2966, 3390, 15).union(P(2943, 3378, 2968, 3374, 2966, 3390, 2950, 3396)).intersection(f), 9); A('dirt', disc(2987, 3466, 16.4).union(P(2972, 3470, 2973, 3484, 2992, 3484, 2990, 3466)).intersection(f), 9)
        diamond(F, 2947.5, 3379.5, 2990, 3406, 20); diamond(F, 2975.5, 3481.5, 2997, 3440, 20); A('brick', way(5, 2939, 3376, 2947, 3400), 7.5); A('brick', way(4, 2967, 3466, 2970, 3484), 7.5)
        q = []                                                       # planes on both sides of the walk by the highway (not where the footbridges come down)
        for z in np.arange(max(z0, 2562), min(z1, CUT) - 3, 9.6):
            g = O.intersection(sg.LineString([(x0 - 9, z), (x1 + 9, z)])); g = g if g.is_empty else g.bounds
            if g and not (2715 < z < 2768 or 3080 < z < 3130): q += [(g[0] + 4.6, z), (g[0] + 11.6, z + 3)]
        T += [('at', q, 0)]; T += [('row', up(O).difference(espl).difference(west).buffer(-2), 11)]; T += [('row', yard.buffer(-1), 9)]
    if z1 > CUT + 1:
        k = [(sg.LineString(w), t) for w, t, i in W if t.get('highway') in ('footway', 'cycleway', 'path') and len(w) > 1 and w[:, 0].min() > 2990 and w[:, 1].min() > 3548 and w[:, 1].max() < 4346 and O.buffer(2).intersects(sg.LineString(w))]
        ways = [(g, 5.2 if t['highway'] == 'cycleway' else 4.2) for g, t in k] + [(sg.LineString([(3024, 3628), (3012, 3600), (3006, 3582)]), 3.2), (sg.LineString([(2978, 3494), (2994, 3491), (3030, 3489)]), 5), (sg.LineString([(3066, 3873), (3057, 3905), (3063, 3940), (3080, 3962)]), 4.4), (sg.LineString([(3066, 3873), (3076, 3852), (3090, 3846)]), 4)]
        pave = so.unary_union([g.buffer(w / 2) for g, w in ways]); A('lawn', down(O), 5); A('conc', down(west), 6); inn = down(O).difference(west).difference(espl)
        A('bed', soft(pave.buffer(7.5).intersection(inn), 1).difference(so.unary_union([disc(x, z, 13) for x, z in ((3000, 3690), (3062, 3700), (3046, 3800), (3112, 3900), (3052, 3990), (3136, 4040), (3060, 4190), (3120, 4180))])), 6)
        A('hexa', down(espl), 8); A('hexa', pave.intersection(O), 8)
        for x, z, m in ((3004, 3538, -1), (3031, 3660, 1)):          # twice six courts for tennis, three and three
            A('court', rect(x, z, 27, 38, 16 if m < 0 else 10), 9); N.append(rect(x, z, 28, 39, 16 if m < 0 else 10)); fence(E, N[-1]); d = 16 if m < 0 else 10; s, c = math.sin(math.radians(d)), math.cos(math.radians(d))
            for e in (-1, 1): F.append(['tennis', x + e * 18.4 * s, z + e * 18.4 * c, d, 25.5, 17.6])
        A('turf', soft(P(3030, 3704, 3062, 3697, 3077, 3712, 3078, 3730, 3066, 3740, 3048, 3732, 3036, 3720), 4), 9); N.append(P(3028, 3702, 3062, 3695, 3080, 3712, 3078, 3732, 3066, 3742, 3044, 3732))
        b = rect(3038, 3829, 14.6, 19.6, 9); A('conc', b.buffer(4), 8.5); A('play', b, 9); N.append(b.buffer(5)); fence(E, b.buffer(1.2, join_style='mitre'), 3, 30)
        for e in (-9.7, 9.7):                                        # blue, light blue under the baskets, the key in maroon, a yellow middle
            mv = lambda q: sa.translate(sa.rotate(q, -9, origin=(0, 0)), 3038 + e * .156, 3829 + e * .988); A('yline', mv(disc(0, 0, 1.8)), 11)
            for u in (-1, 1): A('ice', mv(disc(u * 11.4, 0, 6.4).intersection(sg.box(-13, -7.5, 13, 7.5))), 10); A('brick', mv(sg.box(min(u * 7.2, u * 13), -2.45, max(u * 7.2, u * 13), 2.45)), 11)
        F.append(['basketball', 3038 - 9.7 * .156, 3829 - 9.7 * .988, 9, 14.4, 8.6]); F.append(['basketball', 3038 + 9.7 * .156, 3829 + 9.7 * .988, 9, 14.4, 8.6])
        g = soft(P(3070, 3858, 3086, 3850, 3098, 3862, 3110, 3905, 3110, 3938, 3099, 3950, 3084, 3944, 3070, 3920, 3065, 3890), 6); A('lawn', g, 9); N.append(g)
        A('conc', so.unary_union([disc(3074, 3782, 5), disc(3088, 3796, 5), disc(3076, 3806, 4.5)]), 8); A('gravel', disc(3088, 3985, 5, 8), 9)
        f = [sg.Polygon(w) for w, t, i in W if t.get('landuse') == 'recreation_ground' and 3040 < w[:, 0].min() < 3070 and 4020 < w[:, 1].min() < 4045]
        for q in f: A('hexa', q.buffer(2.4), 8); A('turf', q.buffer(-0.4), 9); N.append(q)
        diamond(F, 3065.5, 4043.5, 3096, 4078, 21); diamond(F, 3090, 4150, 3098, 4110, 21); F.append(['soccer', 3096, 4089, 91, 43.6, 24.2])
        N.append(disc(3096, 4230, 46, 44)); A('hexa', disc(3113, 4222, 19.6).union(sg.box(3113, 4196, 3150, 4248)).intersection(O), 8); T += [('young', inn.union(down(espl).difference(shore.buffer(8))).difference(pave.buffer(1.4)), 9.5)]
    L = [(a, b, m, g.intersection(O)) for a, b, m, g in L]; return [e for e in L if not e[3].is_empty], F, so.unary_union(N or [sg.Polygon()]), T, [(k, h, g.intersection(O.buffer(-1))) for k, h, g in E]
