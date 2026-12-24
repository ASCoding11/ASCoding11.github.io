"""Kittiwake, the flying rig. An original design: a small white gull in armour. Ivory shell with ink-dipped tips, orange
edges, a beak of a brow over one wrap-round visor, and a lighthouse lens standing upright in the breastbone behind a turning
shade.   PEOPLE_RAW=<raw> python kittiwake.py <out dir>"""
import sys
import hs
from hs import *
from body import J, load


def build(detail):
    hs.DETAIL = detail; hs.SEED[0] = 0; R = Rig('kittiwake'); L = lambda *a: [(x, y) for x, y in a]
    # ------------------------------------------------ surfaces, all measured to clear the body by a finger
    W = frame((0, 0, 0))
    U = Loft(W, [dict(t=.80, w=.165, f=.118, k=.088, n=2.3), dict(t=.86, w=.180, f=.137, k=.112, n=2.3), dict(t=.92, w=.182, f=.146, k=.120, n=2.4), dict(t=.98, w=.172, f=.149, k=.116, n=2.4), dict(t=1.05, w=.160, f=.155, k=.098, n=2.4), dict(t=1.12, w=.157, f=.156, k=.096, n=2.4), dict(t=1.20, w=.160, f=.156, k=.108, n=2.4), dict(t=1.30, w=.172, f=.155, k=.128, n=2.5), dict(t=1.40, w=.185, f=.140, k=.130, n=2.6), dict(t=1.47, w=.165, f=.105, k=.118, n=2.4), dict(t=1.52, w=.110, f=.085, k=.098, n=2.1), dict(t=1.56, w=.082, f=.080, k=.080, n=2)])
    C = Loft(W, [dict(t=1.16, w=.160, f=.163, k=.108, n=2.5), dict(t=1.22, w=.170, f=.176, k=.124, n=2.5), dict(t=1.30, w=.186, f=.190, k=.142, n=2.5), dict(t=1.37, w=.198, f=.186, k=.150, n=2.5), dict(t=1.43, w=.196, f=.156, k=.142, n=2.5), dict(t=1.475, w=.170, f=.122, k=.126, n=2.4), dict(t=1.51, w=.128, f=.103, k=.108, n=2.2)], bumps=[(34, 1.385, 26, .040, .007), (-34, 1.385, 26, .040, .007), (140, 1.37, 20, .06, .010), (-140, 1.37, 20, .06, .010)])

    # ------------------------------------------------ breastbone: the lamp and its shade
    lz = .176; lamp = frame((0, 1.325, lz - .012)); brass = frame((0, 1.325 - .076, lz - .012))
    p = R.plate('core', 'spine_03', (0, 1.325, lz)); half = lambda w, h, s=1: [(w * math.sin(a) * (1 if True else 1), (h - w) * (1 if math.cos(a) > 0 else -1) + w * math.cos(a)) for a in np.radians(np.arange(0, 360, 15))]
    F = frame((0, 1.325, lz - .016)); ring = half(.049, .108); hole = half(.036, .094)
    # what it sits in is a plate of its own: that stays behind, empty, when the lamp is torn out
    so = R.plate('socket', 'spine_03', (0, 1.325, lz)); so.add(prism(ring, .034, F, UNDER, r=.0, b=.003, holes=[hole], back=False), prism(half(.0535, .1125), .020, F, TRIM, r=0, b=.0015, holes=[half(.047, .106)], back=False))
    # the dark behind it: a flat plate the front half of the lamp stands out of, and the shell round its back
    so.add(prism(half(.040, .098), .004, frame((0, 1.325, lz - .0195)), DARK, r=.0, b=.0, back=False), lathe([(0, -.098), (.037, -.096), (.037, .096), (0, .098)], frame((0, 1.325, lz - .0165)), DARK, (14, 8)[detail], .002, arc=(90, 270)))
    n = (8, 4)[detail]; prof = [(0, -.066)]
    for i in range(n): y0 = -.066 + .132 * i / n; d = .132 / n; prof += [(.0185, y0 + d * .06), (.0245, y0 + d * .5), (.0185, y0 + d * .94)]
    p.add(lathe(prof + [(0, .066)], lamp, LENS, (15, 9)[detail], .0004))
    for s in (-1, 1): p.add(lathe([(0, 0), (.027, 0), (.027, .008), (.018, .013), (0, .013)], frame((0, 1.325 + s * .066, lz - .012), (0, s, 0)), BRASS, None, .0012))
    # shade: two curved leaves that turn round the lamp
    for s, nm in ((1, 'l'), (-1, 'r')):
        q = R.plate('shade_' + nm, 'spine_03', (0, 1.325, lz - .012), axis=[0, 1, 0], open=1.25 * s); S = Loft(frame((0, 1.325, lz - .012)), [dict(t=-.09, w=.0315, f=.0315, k=.0315), dict(t=.09, w=.0315, f=.0315, k=.0315)])
        a, b = (8, 92) if s > 0 else (-92, -8); q.add(panel(S, L((a, -.074), (b, -.074), (b, .074), (a, .074)), h=.0025, b=.0008, d=.001, r=.003, zone=SHELL))
        if not detail:
            for y in (-.045, 0, .045): q.add(panel(S, L((a + 10 * (s > 0), y - .010), (b - 10 * (s < 0), y - .010), (b - 10 * (s < 0), y + .010), (a + 10 * (s > 0), y + .010)), h=.0045, b=.0008, d=.0, r=.003, zone=SHELL))

    # ------------------------------------------------ chest: two white wings spread from the lamp to the shoulders
    p = R.plate('chest_l', 'spine_03', (.09, 1.35, .17)); wing = L(*spline([(17, 1.424), (27, 1.441), (42, 1.458), (60, 1.470)], 5), (72, 1.448), (77, 1.405), *spline([(74, 1.368), (58, 1.334), (40, 1.292), (27, 1.248), (18, 1.216)], 5), (16.5, 1.30))
    tip = [[(62, 1.50), (56, 1.40), (47, 1.20)]]
    p.add(panel(C, wing, h=.0075, b=.0022, d=.012, zone=RIM, r=.008, grow=.0028), )
    w = Polygon(wing); inner = w.intersection(Polygon([(0, 1.1), (42.6, 1.1), (53.6, 1.40), (60.4, 1.6), (0, 1.6)])); outer = w.intersection(Polygon([(100, 1.1), (44.6, 1.1), (55.4, 1.40), (62.2, 1.6), (100, 1.6)]))
    p.add(panel(C, inner, h=.0125, b=.0026, d=.004, r=.007, pillow=.002, pw=.03, seams=[[(10, 1.262), (30, 1.330), (44, 1.372), (80, 1.42)]]), panel(C, outer, h=.0115, b=.0024, d=.004, r=.006, zone=UNDER, pillow=.002))
    for a, y in ((21, 1.240), (66, 1.385), (54, 1.455)): q, nn = C.at([(a, y)], .0145); p.add(bolt(q[0], nn[0], .0042, .002, STEEL))
    # ribs: intake grille under each wing
    p = R.plate('rib_l', 'spine_02', (.10, 1.22, .14)); p.add(panel(U, L((20, 1.225), (34, 1.262), (50, 1.312), (70, 1.352), (92, 1.362), (96, 1.290), (84, 1.236), (56, 1.196), (20, 1.172)), h=.010, b=.0024, d=.010, zone=UNDER, r=.008, pillow=.004, pw=.03, seams=[[(36, 1.1), (52, 1.24), (100, 1.31)]]))
    p.add(slats(U, (52, 1.262, 74, 1.306), 6, h=.0165, zone=STEEL, along=0, fill=.45, base=.0)); p.add(panel(U, L((66, 1.216), (88, 1.250), (92, 1.284), (70, 1.236)), h=.0165, b=.002, d=.002, zone=TRIM, r=.003))
    # collar
    p = R.plate('collar', 'spine_03', (0, 1.50, 0)); N = Loft(W, [dict(t=1.44, w=.128, f=.104, k=.116, n=2.2), dict(t=1.49, w=.104, f=.096, k=.104, n=2.1), dict(t=1.545, w=.092, f=.092, k=.092)])
    for a, b in ((-58, 58), (62, 178), (182, 298)): p.add(panel(N, L((a, 1.474), (b, 1.474), (b, 1.532), (a, 1.532)), h=.009, b=.002, d=.004, zone=UNDER, r=.006), panel(N, L((a + 3, 1.519), (b - 3, 1.519), (b - 3, 1.527), (a + 3, 1.527)), h=.0105, b=.0008, d=.0, zone=TRIM, r=.002))

    # ------------------------------------------------ belly: three chevrons, the lowest on the hips
    for i, (y0, y1, jn, a) in enumerate(((1.158, 1.222, 'spine_02', 17), (1.092, 1.150, 'spine_02', 20), (1.030, 1.084, 'spine_01', 22))):
        p = R.plate('belly%d' % i, jn, (0, (y0 + y1) / 2, .15)); d = .010
        p.add(panel(U, L((-a, y1), (0, y1 - d), (a, y1), (a + 3, (y0 + y1) / 2 + .004), (a - 2, y0 + d), (0, y0 - .004), (-a + 2, y0 + d), (-a - 3, (y0 + y1) / 2 + .004)), h=.011, b=.0022, d=.010, zone=SHELL, r=.006, pillow=.002))
        if i < 2: p.add(panel(U, L((-3.2, y0 + .010), (0, y0 + .006), (3.2, y0 + .010), (3.2, y1 - .016), (0, y1 - .020), (-3.2, y1 - .016)), h=.0145, b=.0012, d=0, zone=UNDER, r=.003))
        q = R.plate('flank%d_l' % i, jn, (.13, (y0 + y1) / 2, .08)); e = .004
        q.add(panel(U, L((a + 6.5, y1 - .003), (62, y1 + .010), (100, y1 + .016), (100, y0 + .014), (62, y0 + .008), (a + 4, y0 + .012), (a + 7.5, (y0 + y1) / 2 + .004)), h=.0065, b=.002, d=.008, zone=UNDER, r=.006))
        if i != 1: q.add(panel(U, L((66, y1 - .004), (94, y1 + .001), (94, y1 - .005), (66, y1 - .010)), h=.0075, b=.0008, d=0, zone=TRIM, r=.002))
        q = R.plate('small%d' % i, jn, (0, (y0 + y1) / 2, -.10)); q.add(panel(U, L((106, y1 + .014), (254, y1 + .014), (254, y0 + .012), (106, y0 + .012)), h=.0065, b=.002, d=.008, zone=UNDER, r=.006, seams=[[(140, 0), (140, 3)], [(220, 0), (220, 3)]]))

    # ------------------------------------------------ belt and hips
    p = R.plate('belt', 'pelvis', (0, .99, 0)); p.add(panel(U, L((-88, .972), (88, .972), (88, 1.020), (-88, 1.020)), h=.0085, b=.002, d=.006, zone=UNDER, r=.005), panel(U, L((92, .972), (268, .972), (268, 1.020), (92, 1.020)), h=.0085, b=.002, d=.006, zone=UNDER, r=.005))
    p.add(panel(U, L((-15, .962), (15, .962), (19, .996), (15, 1.028), (-15, 1.028), (-19, .996)), h=.016, b=.003, d=.0, zone=STEEL, r=.005), panel(U, L((-10, .970), (10, .970), (13, .996), (10, 1.020), (-10, 1.020), (-13, .996)), h=.019, b=.0015, d=0, zone=UNDER, r=.004), panel(U, L((-2, .978), (2, .978), (2, 1.012), (-2, 1.012)), h=.021, b=.001, d=0, zone=TRIM, r=.002))
    for a in (38, 60, 120, 150):
        for s in (-1, 1): p.add(panel(U, L((s * a - 6, .977), (s * a + 6, .977), (s * a + 6, 1.015), (s * a - 6, 1.015)), h=.0125, b=.002, d=0, zone=(DARK if a < 100 else UNDER), r=.004))
    p = R.plate('prow', 'pelvis', (0, .95, .14)); p.add(panel(U, L((-24, .962), (24, .962), (18, .900), (9, .842), (0, .822), (-9, .842), (-18, .900)), h=.011, b=.0024, d=.012, zone=SHELL, r=.010, pillow=.004, pw=.03), panel(U, L((-24, .962), (24, .962), (18, .900), (9, .842), (0, .822), (-9, .842), (-18, .900)), h=.006, b=.0015, d=.012, zone=RIM, r=.010, grow=.0026))
    p.add(panel(U, L((-6, .950), (6, .950), (0, .885)), h=.0165, b=.0012, d=0, zone=UNDER, r=.004))
    H = Loft(W, [dict(t=.76, w=.196, f=.142, k=.125, n=2.3), dict(t=.86, w=.200, f=.152, k=.132, n=2.4), dict(t=.94, w=.194, f=.156, k=.130, n=2.4), dict(t=.99, w=.180, f=.155, k=.124, n=2.4)])
    for i, (o, base, z) in enumerate(((L((50, .966), (84, .972), (118, .962), (121, .925), *spline([(112, .892), (92, .862), (70, .856)], 4), (54, .888), (47, .930)), .0085, SHELL), (L((62, .905), (114, .905), (118, .870), *spline([(108, .826), (90, .790), (76, .778)], 4), (64, .806), (57, .860)), .0, SHELL))):
        p = R.plate('hip%d_l' % i, 'pelvis', (.17, .97, .02), joint2='thigh_l', k=(.35, .62)[i]); p.add(panel(H, o, h=.0085, b=.0024, d=.008, zone=z, r=.010, base=base, pillow=.003, pw=.025), panel(H, o, h=.0040, b=.0015, d=.006, zone=RIM, r=.010, base=base, grow=.0026))
        if i == 0: p.add(panel(H, L((76, .952), (96, .952), (91, .885), (82, .885)), h=.0125, b=.0014, d=0, zone=UNDER, r=.005, base=base)); q, nn = H.at([(60, .948), (109, .946)], base + .0105); [p.add(bolt(a, b, .005, .0025)) for a, b in zip(q, nn)]
    p = R.plate('seat_l', 'pelvis', (.08, .92, -.12), joint2='thigh_l', k=.35); p.add(panel(U, L((128, .960), (177, .960), (177, .905), (168, .850), (148, .822), (130, .850)), h=.009, b=.0024, d=.010, zone=UNDER, r=.012, pillow=.004, pw=.03))

    # ------------------------------------------------ back: shoulder blades, spine lamp stack, pods and vanes
    p = R.plate('back_l', 'spine_03', (.10, 1.38, -.13)); bl = L((164, 1.476), (136, 1.482), (112, 1.462), (100, 1.420), (104, 1.350), (118, 1.292), (140, 1.250), (164, 1.236)); p.add(panel(C, bl, h=.0095, b=.0026, d=.010, zone=SHELL, r=.010, pillow=.003, pw=.03, seams=[[(98, 1.33), (134, 1.352), (150, 1.30), (156, 1.2)]]), panel(C, bl, h=.0045, b=.0015, d=.010, zone=RIM, r=.010, grow=.0026))
    p = R.plate('spine', 'spine_03', (0, 1.32, -.14)); sp = L((-18, 1.170), (18, 1.170), (16, 1.485), (-16, 1.485)); S = Loft(W, [dict(t=1.10, w=.16, f=.15, k=.104, n=2.4), dict(t=1.20, w=.165, f=.15, k=.124, n=2.5), dict(t=1.32, w=.18, f=.15, k=.152, n=2.5), dict(t=1.42, w=.18, f=.15, k=.150, n=2.5), dict(t=1.50, w=.15, f=.12, k=.122, n=2.3)])
    B = lambda pts: [(180 - a, y) for a, y in pts]; p.add(panel(S, B(sp), h=.014, b=.003, d=.02, zone=UNDER, r=.008))
    for i in range(3):
        y0 = 1.196 + i * .088; p.add(panel(S, B(L((-7.5, y0 - .004), (7.5, y0 - .004), (7.5, y0 + .078), (-7.5, y0 + .078))), h=.0165, b=.0015, d=0, zone=STEEL, r=.006)); m = panel(S, B(L((-5, y0 + .002), (5, y0 + .002), (5, y0 + .072), (-5, y0 + .072))), h=.0195, b=.0016, d=0, zone=CHARGE, r=.006); m.e = (i + (m.v[:, 1] - m.v[:, 1].min()) / np.ptp(m.v[:, 1])) / 3 * .97; p.add(m)
    pc = V(.122, 1.352, -.232); pd = unit(V(.10, 1, -.16)); PF = frame(pc, pd, (0, 0, -1))
    p = R.plate('pod_l', 'spine_03', (.105, 1.36, -.17), axis=[1, 0, 0]); r0 = .058
    p.add(lathe([(.034, .118), (.050, .138), (.0585, .130), (.0625, .100), (.0635, .040)], PF, SHELL, None, .002), lathe([(.0635, .037), (.066, .035), (.066, .020), (.0635, .018)], PF, TRIM, None, .0012), lathe([(.0635, .016), (.0625, -.040), (.055, -.085), (.047, -.104)], PF, UNDER, None, .002), lathe([(.047, -.106), (.049, -.110), (.043, -.150), (.038, -.150), (.034, -.108)], PF, STEEL, None, .0015), lathe([(.034, .118), (.036, .070)], PF, DARK, None, 0), lathe([(0, -.112), (.034, -.112)], PF, SPARK, None, 0).spin(np.eye(3)))
    p.add(lathe([(.014, .072), (.013, .096), (.007, .110), (0, .114)], PF, STEEL, 14, .001))
    for i in range((11, 6)[detail]):
        a = 2 * math.pi * i / (11, 6)[detail]; u, w2 = PF[:, 0] * math.cos(a) + PF[:, 2] * math.sin(a), -PF[:, 0] * math.sin(a) + PF[:, 2] * math.cos(a); o = pc + pd * .084; p.add(prism([(.012, -.006), (.036, -.010), (.036, .010), (.012, .006)], .0016, np.column_stack([u, unit(w2 * .75 + pd * .66), np.cross(u, unit(w2 * .75 + pd * .66)), o]), STEEL, r=.001, b=.0004, back=True))
    p.add(tube([(.055, 1.375, -.135), (.075, 1.372, -.170), (.095, 1.362, -.200)], .017, UNDER, seg=(10, 6)[detail], n=5), tube([(.060, 1.300, -.130), (.090, 1.270, -.190), (.115, 1.276, -.225)], .0075, RUBBER, n=6), panel(Loft(PF, [dict(t=-.2, w=.0632, f=.0632, k=.0632), dict(t=.2, w=.0632, f=.0632, k=.0632)]), L((-40, .046), (60, .046), (60, .092), (-40, .092)), h=.0035, b=.001, d=0, zone=SHELL, r=.006))
    # two folding vanes a side: hang down the back on foot, open into short wings in the air
    hinge = V(.182, 1.415, -.222)
    for i, (ln, wd, dz, out) in enumerate(((.560, .098, -.010, .16), (.430, .082, -.026, .05))):
        q = R.plate('vane%d_l' % i, 'spine_03', hinge + V(0, 0, dz), axis=[0, 0, 1], open=(1.62, 1.12)[i]); dn = unit(V(out, -1, 0)); VF = np.column_stack([unit(np.cross(dn, (0, 0, -1))) * -1, dn, V(0, 0, -1), hinge + V(0, 0, dz)])
        if np.linalg.det(VF[:, :3]) < 0: VF[:, 0] *= -1
        s = np.sign(VF[0, 0]); f = lambda a, b: (a * s, b)
        lead = [f(.030, -.018), f(.038, .10), f(.036, ln * .55), f(.018, ln * .86), f(-.012, ln)]; trail = [f(-wd * .62, ln * .80), f(-wd * .92, ln * .52), f(-wd * .90, ln * .24), f(-wd * .42, .030), f(-.028, -.018)]; full = Polygon(spline(lead, 4) + spline(trail, 4))
        a = full.intersection(Polygon([f(-.2, -.1), f(.2, -.1), f(.2, ln * .60), f(-.2, ln * .50)])); c = full.intersection(Polygon([f(-.2, ln * .508), f(.2, ln * .608), f(.2, ln * .650), f(-.2, ln * .550)])); b = full.intersection(Polygon([f(-.2, ln * .558), f(.2, ln * .658), f(.2, 1), f(-.2, 1)]))
        q.add(prism(list(a.exterior.coords)[:-1], .0085, VF, SHELL, r=.004, b=.0026), prism(list(c.exterior.coords)[:-1], .0082, VF, TRIM, r=.002, b=.0016), prism(list(b.exterior.coords)[:-1], .0080, VF, DARK, r=.004, b=.0026)); tr = full.buffer(.0022, join_style=2); q.add(prism(list(tr.exterior.coords)[:-1], .0035, np.column_stack([VF[:, :3], VF[:, 3] + VF[:, 2] * .0025]), RIM, r=.004, b=.001))
        q.add(lathe([(0, -.004), (.024, -.004), (.024, .012), (.015, .016), (0, .016)], frame(hinge + V(0, 0, dz), (0, 0, -1), (0, 1, 0)), STEEL, None, .0015)); q.add(prism([f(-.010, .05), f(.012, .05), f(.012, ln * .44), f(-.004, ln * .40)], .0018, np.column_stack([VF[:, :3], VF[:, 3] + VF[:, 2] * .0085]), UNDER, r=.003, b=.0008, back=False))

    # ------------------------------------------------ shoulder: three feathers, each lapping the next
    A0, A1 = J['upperarm_l'], J['lowerarm_l']; ax = unit(A1 - A0); out = unit(V(1, .8, 0) - ax * ax.dot(V(1, .8, 0))); AF = np.column_stack([np.cross(ax, out), ax, out, A0])
    P_ = Loft(AF, [dict(t=-.098, w=.018, f=.016, k=.02), dict(t=-.088, w=.044, f=.036, k=.05), dict(t=-.065, w=.069, f=.056, k=.07), dict(t=-.035, w=.086, f=.072, k=.08), dict(t=.005, w=.093, f=.080, k=.08), dict(t=.05, w=.091, f=.080, k=.08), dict(t=.10, w=.084, f=.074, k=.075), dict(t=.16, w=.076, f=.066, k=.07), dict(t=.20, w=.071, f=.060, k=.07)])
    fe = lambda a, t0, t1, t2, bk: L((-a + 14, t0), (a - 6, t0), (a, (t0 + t1) / 2), *spline([(a - 4, t1), (30, t1 + .012), (0, t1 + .020), (-34, t1 + bk), (-a, t1 + bk * .5)], 4), (-a - 2, (t0 + t1) / 2))
    for i, (a, t0, t1, bk, base, z) in enumerate(((84, -.094, .022, .034, .013, SHELL), (86, .000, .078, .040, .0065, SHELL), (80, .055, .132, .044, .0, UNDER))):
        p = R.plate('feather%d_l' % i, 'clavicle_l', tuple(A0), joint2='upperarm_l', k=(.45, .68, .9)[i]); o = fe(a, t0, t1, 0, bk); p.add(panel(P_, o, h=.009, b=.0024, d=.006, zone=z, r=.010, base=base, pillow=.0025, pw=.025), panel(P_, o, h=.0045, b=.0015, d=.004, zone=(RIM, RIM, TRIM)[i], r=.010, base=base, grow=(.0028, .0028, .010)[i]))
        if i == 0:
            p.add(panel(P_, L((-10, -.050), (12, -.050), (10, .010), (-6, .014)), h=.0125, b=.0015, d=0, zone=UNDER, r=.006, base=base)); q, nn = P_.at([(44, -.045), (-44, -.045)], base + .0105); [p.add(bolt(x, y, .0052, .0028)) for x, y in zip(q, nn)]
    # sprats: a hatch on the shoulder blade that lifts to show the tubes
    p = R.plate('sprat_l', 'spine_03', (.135, 1.462, -.065), axis=[1, 0, 0], open=-.95); SF = frame((.135, 1.470, -.105), (.12, .96, -.26), (0, .26, .96)); p.add(box(.070, .030, .080, SF, UNDER, r=.006, b=.003))
    for i in range(6): p.add(lathe([(.0085, .015), (.0105, .015), (.0105, .021), (.0085, .021), (.0080, .012), (0, .012)], np.column_stack([SF[:, :3], put(SF, ((i % 3 - 1) * .0225, 0, (i // 3 - .5) * .036))]), [STEEL, STEEL, STEEL, DARK, TRIM], (12, 7)[detail], .0006))

    # ------------------------------------------------ arm
    UA = Loft(AF, [dict(t=.08, w=.066, f=.046, k=.095), dict(t=.14, w=.062, f=.042, k=.088), dict(t=.20, w=.058, f=.040, k=.078), dict(t=.27, w=.055, f=.044, k=.070)])
    p = R.plate('uparm_l', 'upperarm_l', tuple(A0)); p.add(panel(UA, L((-72, .115), (72, .115), (78, .180), (52, .236), (0, .248), (-52, .236), (-78, .180)), h=.010, b=.0024, d=.008, zone=SHELL, r=.010, pillow=.002), panel(UA, L((-20, .180), (20, .180), (14, .234), (-14, .234)), h=.0135, b=.0014, d=0, zone=UNDER, r=.005)); p.add(panel(UA, L((86, .120), (274, .120), (270, .215), (90, .215)), h=.007, b=.002, d=.006, zone=UNDER, r=.010))
    B0, B1 = J['lowerarm_l'], J['hand_l']; bx = unit(B1 - B0); bo = unit(V(1, .8, 0) - bx * bx.dot(V(1, .8, 0))); BF = np.column_stack([np.cross(bx, bo), bx, bo, B0]); LB = np.linalg.norm(B1 - B0)
    p = R.plate('elbow_l', 'lowerarm_l', tuple(B0), joint2='upperarm_l', k=.5); EF = frame(B0 + bo * .024, bo, bx); p.add(lathe([(.040, -.012), (.041, .006), (.033, .018), (.018, .024), (0, .025)], EF, [UNDER, SHELL, SHELL, STEEL], (18, 10)[detail], .002))
    G = Loft(BF, [dict(t=-.012, w=.060, v=.060, f=.048, k=.066, n=2.4), dict(t=.03, w=.068, v=.067, f=.058, k=.073, n=2.5), dict(t=.08, w=.069, v=.070, f=.062, k=.071, n=2.5), dict(t=.14, w=.062, v=.066, f=.058, k=.062, n=2.5), dict(t=.20, w=.054, v=.058, f=.050, k=.052, n=2.4), dict(t=.25, w=.047, v=.051, f=.043, k=.044, n=2.3), dict(t=.275, w=.045, v=.048, f=.041, k=.043, n=2.2)])
    p = R.plate('fore_l', 'lowerarm_l', tuple(B0 + bx * .13)); main = L((17, .040), (17, .205), (62, .188), (112, .150), (118, .040), (92, .004), (40, -.010)); two = [(-a, t) for a, t in main][::-1]
    for o in (main, two): p.add(panel(G, o, h=.0095, b=.0026, d=.008, zone=SHELL, r=.008, pillow=.003, pw=.025), panel(G, o, h=.0050, b=.0015, d=.008, zone=RIM, r=.008, grow=.0026))
    p.add(panel(G, L((17, .2125), (17, .262), (178, .262), (178, .158), (121, .156), (64, .196)), h=.0085, b=.0024, d=.008, zone=UNDER, r=.006), panel(G, L((-17, .2125), (-64, .196), (-121, .156), (-178, .158), (-178, .262), (-17, .262)), h=.0085, b=.0024, d=.008, zone=UNDER, r=.006), panel(G, L((124, .042), (236, .042), (236, .150), (124, .150)), h=.0070, b=.0022, d=.008, zone=UNDER, r=.008))
    p.add(panel(G, L((-13.5, .030), (13.5, .030), (13.5, .258), (-13.5, .258)), h=.0030, b=.001, d=.004, zone=DARK, r=.004)); p.add(panel(G, L((40, .060), (74, .054), (80, .120), (44, .134)), h=.0150, b=.0016, d=0, zone=UNDER, r=.006)); p.add(slats(G, (46, .072, 72, .116), (5, 3)[detail], h=.0172, zone=STEEL, along=1, fill=.45))
    q, nn = G.at([(26, .022), (-26, .022), (26, .190), (-26, .190), (100, .030), (-100, .030)], .0125); [p.add(bolt(x, y, .0045, .0022)) for x, y in zip(q, nn)]
    # the spark fork: lies in its channel, folds over the fist
    wr = B0 + bx * .252 + bo * .054
    for s, nm in ((1, 'a'), (-1, 'b')):
        q = R.plate('fork%s_l' % nm, 'lowerarm_l', tuple(wr), axis=[float(x) for x in np.cross(bx, bo)], open=2.98, joint2='hand_l', k=0); sd = BF[:, 0] * s; o = wr + sd * .0098; pts = [o - bx * .004, o - bx * .05 + sd * .002, o - bx * .115 + sd * .0025, o - bx * .165 - sd * .001, o - bx * .196 - sd * .0045]
        q.add(tube(pts, [.0062, .0060, .0052, .0040, .0016], STEEL, seg=(10, 5)[detail], n=5, flat=.8, up=tuple(bo), wear=.4), tube([pts[0] + bx * .006, pts[0] - bx * .020], .0085, BRASS, seg=(12, 6)[detail], smooth=False, wear=.4))
        if not detail: q.add([tube([o - bx * (.034 + i * .009) + sd * .001, o - bx * (.039 + i * .009) + sd * .0012], .0086, SPARK if i % 2 else COPPER, seg=10, smooth=False) for i in range(4)])
    p = R.plate('knuckle_l', 'lowerarm_l', tuple(wr)); p.add(tube([wr - BF[:, 0] * .022, wr + BF[:, 0] * .022], .0085, STEEL, seg=(12, 6)[detail], smooth=False, wear=.4))

    # ------------------------------------------------ hand: a plate on the back of it and one on every finger bone
    HM = load()['joints']; Hh = HM['hand_l']; hy = unit(Hh[:3, 1]); mid = (J['middle_01_l'] + J['ring_01_l']) / 2; hy = unit(mid - B1); across = unit(J['index_01_l'] - J['pinky_01_l']); hn = unit(np.cross(hy, across)); hn = hn if hn.dot(V(1, .6, 0)) > 0 else -hn; HF = np.column_stack([np.cross(hy, hn), hy, hn, B1 + hn * .017]); xs = np.sign(across.dot(HF[:, 0]))
    p = R.plate('hand_l', 'hand_l', tuple(B1)); f = lambda a, b: (a * xs, b); PL = Plane(HF, bend=2.2); p.add(panel(PL, [f(-.030, .012), f(.026, .012), f(.041, .040), f(.043, .070), f(-.041, .068), f(-.040, .036)], h=.0085, b=.002, d=.010, zone=UNDER, r=.007), panel(PL, [f(-.018, .020), f(.018, .020), f(.030, .058), f(-.026, .056)], h=.0125, b=.0016, d=0, zone=SHELL, r=.006))
    for nm, r0 in (('index', .0115), ('middle', .012), ('ring', .0115), ('pinky', .0105), ('thumb', .0125)):
        chain = [J['%s_0%d_l' % (nm, i)] for i in (1, 2, 3)] + [J[nm + '_04_leaf_l']]
        for i in ((0, 1, 2) if nm != 'thumb' else (1, 2)):
            a, b = chain[i], chain[i + 1]; d = unit(b - a); ln = np.linalg.norm(b - a); n0 = hn if nm != 'thumb' else unit(hn * .3 + V(.2, .2, 1)); n0 = unit(n0 - d * n0.dot(d)); FF = np.column_stack([np.cross(d, n0), d, n0, a]); r1 = r0 * (1, .93, .86)[i]; S2 = Loft(FF, [dict(t=-.004, w=r1, f=r1, k=r1), dict(t=ln + .004, w=r1 * .95, f=r1 * .95, k=r1)])
            q = R.plate('%s%d_l' % (nm, i), '%s_0%d_l' % (nm, i + 1), tuple(a)); q.add(panel(S2, L((-68, .001), (68, .001), (62, ln - .0015), (-62, ln - .0015)), h=.0034, b=.0010, d=.003, zone=(SHELL if i == 0 else UNDER), r=.0025))

    # ------------------------------------------------ leg
    T0, T1, T2 = J['thigh_l'], J['calf_l'], J['foot_l']; tx = unit(T1 - T0); tf = unit(V(0, 0, 1) - tx * tx[2]); TF = np.column_stack([np.cross(tx, tf), tx, tf, T0]) # +90 is the inside of the left leg
    TH = Loft(TF, [dict(t=.02, w=.090, v=.106, f=.132, k=.112, n=2.2), dict(t=.09, w=.090, v=.106, f=.130, k=.088, n=2.2), dict(t=.16, w=.090, v=.101, f=.122, k=.084, n=2.2), dict(t=.23, w=.088, v=.090, f=.110, k=.082, n=2.2), dict(t=.30, w=.080, v=.076, f=.096, k=.074, n=2.2), dict(t=.37, w=.070, v=.066, f=.086, k=.070, n=2.2)], bumps=[(-30, .15, 30, .07, .008)])
    p = R.plate('thigh_l', 'thigh_l', tuple(T0)); front = L((30, .128), (8, .092), (-22, .074), (-50, .086), (-64, .120), (-60, .200), (-48, .280), *spline([(-34, .326), (-12, .346), (8, .346), (26, .330)], 4), (31, .250), (33, .180))
    p.add(panel(TH, front, h=.0110, b=.0026, d=.010, zone=SHELL, r=.012, pillow=.003, pw=.03, seams=[[(60, .205), (12, .232), (-18, .214), (-46, .160), (-90, .06)]]), panel(TH, front, h=.0060, b=.0015, d=.010, zone=RIM, r=.012, grow=.0028), panel(TH, L((-71, .092), (-104, .100), (-150, .110), (-176, .140), (-176, .285), (-140, .306), (-90, .314), (-56, .318), (-60, .260), (-71, .190)), h=.0070, b=.0022, d=.008, zone=UNDER, r=.012, pillow=.002, seams=[[(-108, 0), (-112, .5)]]), panel(TH, L((40, .165), (100, .160), (140, .165), (178, .150), (178, .285), (130, .306), (37, .312)), h=.0060, b=.0022, d=.008, zone=UNDER, r=.012))
    p.add(panel(TH, L((-90, .150), (-79, .150), (-73, .285), (-81, .285)), h=.0085, b=.001, d=0, zone=TRIM, r=.003), panel(TH, L((-30, .246), (0, .266), (-2, .312), (-24, .298)), h=.0165, b=.0014, d=0, zone=UNDER, r=.005)); q, nn = TH.at([(20, .134), (-54, .126), (22, .312), (-40, .286)], .0135); [p.add(bolt(x, y, .005, .0024)) for x, y in zip(q, nn)]
    CL = np.linalg.norm(T2 - T1); cx = unit(T2 - T1); cf = unit(V(0, 0, 1) - cx * cx[2]); CF = np.column_stack([np.cross(cx, cf), cx, cf, T1])
    KN = Loft(CF, [dict(t=-.075, w=.064, v=.064, f=.074, k=.06, n=2.3), dict(t=-.03, w=.069, v=.069, f=.082, k=.07, n=2.4), dict(t=.02, w=.068, v=.068, f=.080, k=.07, n=2.4), dict(t=.07, w=.066, v=.066, f=.070, k=.07, n=2.3)])
    p = R.plate('knee_l', 'calf_l', tuple(T1), joint2='thigh_l', k=.35); cap = L((-40, -.046), (-15, -.060), (0, -.078), (15, -.060), (40, -.046), (49, -.006), (34, .036), (0, .074), (-34, .036), (-49, -.006)); keel = lambda q: .015 * np.exp(-np.abs(q[:, 0]) / 13) * ease((q[:, 1] + .080) / .03) * ease((.078 - q[:, 1]) / .05)
    p.add(panel(KN, cap, h=.0105, b=.003, d=.010, zone=SHELL, r=.006, puff=keel), panel(KN, cap, h=.0055, b=.0015, d=.010, zone=RIM, r=.006, grow=.003), panel(KN, L((-30, .008), (-12, .020), (-10, .034), (-24, .026)), h=.0165, b=.0012, d=0, zone=UNDER, r=.003), panel(KN, L((30, .008), (12, .020), (10, .034), (24, .026)), h=.0165, b=.0012, d=0, zone=UNDER, r=.003))
    for s in (-1, 1): p.add(lathe([(.021, -.004), (.021, .006), (.013, .010), (0, .010)], frame(T1 + CF[:, 0] * s * .069, CF[:, 0] * s, cx), STEEL, (18, 9)[detail], .0014))
    SH = Loft(CF, [dict(t=.03, w=.066, v=.068, f=.066, k=.076, n=2.3), dict(t=.09, w=.069, v=.073, f=.066, k=.086, n=2.3), dict(t=.15, w=.070, v=.073, f=.062, k=.092, n=2.3), dict(t=.21, w=.064, v=.063, f=.052, k=.088, n=2.3), dict(t=.27, w=.053, v=.053, f=.044, k=.078, n=2.2), dict(t=.33, w=.046, v=.047, f=.043, k=.064, n=2.1), dict(t=.37, w=.045, v=.046, f=.050, k=.054, n=2.0)])
    p = R.plate('shin_l', 'calf_l', tuple(T1 + cx * .18)); sh = L((-48, .080), (-24, .064), (0, .076), (24, .064), (48, .080), (55, .160), (47, .250), (34, .318), (0, .340), (-34, .318), (-47, .250), (-55, .160)); ridge = lambda q: .010 * np.exp(-.5 * (q[:, 0] / 9) ** 2) * ease((q[:, 1] - .07) / .05) * ease((.34 - q[:, 1]) / .05)
    p.add(panel(SH, sh, h=.0105, b=.0026, d=.010, zone=SHELL, r=.010, puff=ridge, seams=[[(-80, .235), (-24, .262), (0, .276), (24, .262), (80, .235)]]), panel(SH, sh, h=.0055, b=.0015, d=.010, zone=RIM, r=.010, grow=.0026)); q, nn = SH.at([(37, .092), (-37, .092), (33, .296), (-33, .296)], .0125); [p.add(bolt(x, y, .0046, .0024)) for x, y in zip(q, nn)]
    # calf: two flaps that open for the leg jets, with the jet behind them
    p = R.plate('calf_l', 'calf_l', tuple(T1 + cx * .15)); [p.add(panel(SH, L((s * 54, .096), (s * 79, .096), (s * 79, .250), (s * 50, .268), (s * 61, .165)), h=.0075, b=.002, d=.006, zone=UNDER, r=.006)) for s in (-1, 1)]; p.add(panel(SH, L((80, .060), (280, .060), (280, .085), (80, .085)), h=.0080, b=.002, d=.006, zone=UNDER, r=.006), panel(SH, L((72, .262), (150, .272), (210, .272), (288, .262), (294, .330), (66, .330)), h=.0075, b=.002, d=.006, zone=UNDER, r=.008), panel(SH, L((104, .094), (256, .094), (256, .256), (104, .256)), h=.0010, b=.0008, d=.004, zone=DARK, r=.006)); p.add(slats(SH, (124, .115, 236, .240), (5, 3)[detail], h=.0042, zone=SPARK, along=1, fill=.42))
    for s, nm in ((1, 'in'), (-1, 'out')):
        a0, a1 = (84, 178) if s > 0 else (276, 182); hp, _ = SH.at([(a0, .17)], .003); q = R.plate('flap%s_l' % nm, 'calf_l', tuple(hp[0]), axis=[float(x) for x in cx * (-s)], open=.62); o = L((a0, .092), (a1, .092), (a1, .238), (a1 - s * 18, .256), (a0, .256)); q.add(panel(SH, o, h=.0100, b=.0024, d=.003, zone=SHELL, r=.008, pillow=.003, pw=.025), panel(SH, L((a0 + s * 26, .120), (a1 - s * 16, .120), (a1 - s * 16, .200), (a0 + s * 26, .222)), h=.0145, b=.0014, d=0, zone=UNDER, r=.006))
    p = R.plate('ankle_l', 'calf_l', tuple(T2), joint2='foot_l', k=.5); p.add(panel(SH, L((-118, .338), (118, .338), (118, .368), (-118, .368)), h=.006, b=.0018, d=.005, zone=UNDER, r=.006))
    for s in (-1, 1): p.add(lathe([(.024, -.004), (.024, .007), (.015, .011), (0, .011)], frame(T2 + V(s * .050, .006, -.004), (s, 0, 0), (0, 1, 0)), STEEL, (18, 9)[detail], .0014))
    # boot: the foot points a little outward; build it along its own line
    fo = V(.117, 0, -.030); fd = unit(V(J['ball_l'][0] - .117, 0, J['ball_l'][2] + .015)); BT = np.column_stack([np.cross(V(0, 1, 0), fd), V(0, 1, 0), fd, fo]); lay = np.column_stack([BT[:, 0] * -1, fd, V(0, 1, 0), fo]); sole = lambda k=0.: [(-.040 - k, -.062), (-.044 - k, -.02), (-.040 - k, .05), (-.054 - k, .115), (-.052 - k, .175), (-.030, .222 + k), (.012, .228 + k), (.044 + k, .190), (.052 + k, .120), (.040 + k, .05), (.044 + k, -.02), (.040 + k, -.062), (0, -.078 - k)]
    up = lambda h: np.column_stack([lay[:, :3], fo + V(0, h, 0)]); so = Polygon(spline(sole(.004), (3, 1)[detail], True)); heel = so.intersection(Polygon([(-1, -1), (1, -1), (1, .118), (-1, .118)])); toe = so.intersection(Polygon([(-1, .121), (1, .121), (1, 1), (-1, 1)]))
    BU = Loft(np.column_stack([BT[:, 0], fd, V(0, 1, 0), fo + V(0, .0, 0)]), [dict(t=-.075, w=.030, f=.062, k=.03, n=2.6), dict(t=-.060, w=.042, f=.098, k=.03, n=2.5), dict(t=-.02, w=.048, f=.112, k=.03, n=2.4), dict(t=.04, w=.048, f=.108, k=.03, n=2.4), dict(t=.09, w=.052, f=.086, k=.03, n=2.4), dict(t=.14, w=.057, f=.068, k=.03, n=2.5), dict(t=.19, w=.052, f=.055, k=.03, n=2.5), dict(t=.222, w=.034, f=.038, k=.03, n=2.5)])
    p = R.plate('boot_l', 'foot_l', tuple(T2)); p.add(prism(list(heel.exterior.coords)[:-1], .022, up(-.030), RUBBER, r=.004, b=.003), prism(list(heel.buffer(-.003).exterior.coords)[:-1], .014, up(-.010), UNDER, r=.004, b=.002)); p.add(panel(BU, L((-86, .015), (86, .015), (86, .114), (40, .122), (0, .126), (-40, .122), (-86, .114)), h=.0085, b=.0024, d=.010, zone=SHELL, r=.010, pillow=.002), panel(BU, L((-86, -.066), (86, -.066), (86, .010), (-86, .010)), h=.0070, b=.0024, d=.010, zone=UNDER, r=.012)); p.add(panel(BU, L((-16, .040), (16, .040), (12, .112), (-12, .112)), h=.0125, b=.0014, d=0, zone=UNDER, r=.004))
    HC = Loft(np.column_stack([BT[:, :3], fo + fd * -.018]), [dict(t=-.01, w=.046, f=.05, k=.060, n=2.2), dict(t=.05, w=.046, f=.05, k=.058, n=2.2), dict(t=.11, w=.044, f=.05, k=.052, n=2.2)]); hc = L((84, .012), (276, .012), (276, .070), (235, .098), (180, .112), (125, .098), (84, .070)); p.add(panel(HC, hc, h=.0085, b=.0024, d=.006, zone=SHELL, r=.010), panel(HC, hc, h=.0042, b=.0012, d=.006, zone=RIM, r=.010, grow=.0024), panel(HC, L((168, .026), (192, .026), (188, .088), (172, .088)), h=.0125, b=.0014, d=0, zone=UNDER, r=.004))
    p.add(lathe([(0, .004), (.024, .004), (.027, -.004), (.030, -.004), (.030, .012)], np.column_stack([BT[:, :3], fo + V(0, -.032, 0) + fd * -.022]), [SPARK, STEEL, STEEL, STEEL], (18, 9)[detail], .001))
    p = R.plate('toe_l', 'ball_l', tuple(J['ball_l'])); p.add(prism(list(toe.exterior.coords)[:-1], .022, up(-.030), RUBBER, r=.004, b=.003), prism(list(toe.buffer(-.003).exterior.coords)[:-1], .014, up(-.010), UNDER, r=.004, b=.002)); tc = L((-88, .130), (-40, .138), (0, .142), (40, .138), (88, .130), (88, .205), (40, .224), (-40, .224), (-88, .205)); p.add(panel(BU, tc, h=.0085, b=.0024, d=.012, zone=SHELL, r=.008, pillow=.002), panel(BU, tc, h=.0040, b=.0012, d=.012, zone=RIM, r=.008, grow=.0022)); p.add(lathe([(0, .004), (.017, .004), (.020, -.004), (.023, -.004), (.023, .012)], np.column_stack([BT[:, :3], fo + V(0, -.032, 0) + fd * .155]), [SPARK, STEEL, STEEL, STEEL], (16, 8)[detail], .001))

    # ------------------------------------------------ helmet
    hc = (0, 1.690, .012); beak = lambda q: .030 * np.exp(-.5 * ((q[:, 0] - 20) / 13) ** 2 - .5 * (q[:, 1] / 25) ** 2) + .005 * np.exp(-.5 * (q[:, 1] / 7) ** 2) * ease((q[:, 0] - 14) / 20)
    HD = Cap(hc, [(-85, .118, .070, 2.2), (-65, .143, .074, 2.3), (-45, .166, .082, 2.4), (-22, .170, .098, 2.4), (0, .168, .110, 2.3), (22, .160, .117, 2.3), (45, .147, .120, 2.2), (90, .140, .119, 2.1), (135, .145, .117, 2.1), (180, .142, .113, 2.1), (212, .140, .102, 2.1), (240, .142, .088, 2.1), (262, .136, .080, 2.1)])
    ear = (.118, 1.690, .008); p = R.plate('helm', 'Head', ear and (0, 1.69, .0))
    side = L((44, 20), (60, 17), (90, 15), (130, 13), (170, 10), (196, 6), (205, 20), (206, 46), (196, 66), (150, 74), (90, 74), (52, 70), (38, 52)); m = panel(HD, side, h=.0085, b=.0024, d=.008, zone=SHELL, r=.008, seams=[[(30, 47), (70, 50), (120, 46), (170, 44), (230, 40)]]); p.add(m, m.mirror())
    m = panel(HD, L((44, 20), (60, 17), (90, 15), (130, 13), (170, 10), (196, 6), (205, 20), (206, 46), (196, 66), (150, 74), (90, 74), (52, 70), (38, 52)), h=.0040, b=.0012, d=.006, zone=UNDER, r=.008, grow=.004); p.add(m, m.mirror())
    tail = lambda q: .016 * np.exp(-.5 * ((q[:, 0] - 168) / 22) ** 2) * np.exp(-.5 * (q[:, 1] / 7) ** 2) + .005 * np.exp(-.5 * (q[:, 1] / 5) ** 2)
    p.add(panel(HD, L((62, -13), (90, -11), (130, -9), (170, -6), (196, -1.5), (196, 1.5), (170, 6), (130, 9), (90, 11), (62, 13)), h=.0110, b=.0022, d=.010, zone=TRIM, r=.004, puff=tail))
    nape = L((212, -44), (212, 44), (238, 48), (252, 30), (252, -30), (238, -48)); p.add(panel(HD, nape, h=.0060, b=.002, d=.006, zone=UNDER, r=.008, seams=[[(224, -90), (224, 90)], [(238, -90), (238, 90)]]))
    for s in (1, -1): # ears: a round housing with a little weather vane on it
        EF = frame((s * .106, 1.690, .008), (s, 0, 0), (0, 1, 0)); p.add(lathe([(.040, -.010), (.040, .010), (.034, .016), (.027, .016), (.025, .012), (0, .012)], EF, [UNDER, UNDER, STEEL, DARK, UNDER], (28, 12)[detail], .0014), lathe([(.012, .012), (.012, .021), (.006, .024), (0, .024)], EF, TRIM, (14, 8)[detail], .001))
        p.add(prism([(-.010 * s * -1, .0), (.012 * s * -1, .0), (.040 * s * -1, .062), (.030 * s * -1, .066)][::1], .004, np.column_stack([V(0, 0, -1) * (1 if s > 0 else -1) * -1 * 1, V(0, 1, 0), np.cross(V(0, 0, -1) * (1 if s > 0 else -1) * -1, V(0, 1, 0)), V(s * .120, 1.694, -.012)]), DARK, r=.002, b=.0012))
    p = R.plate('brow', 'Head', (0, 1.700, .000), axis=[1, 0, 0], open=-1.05); br = L((21, 0), *spline([(20, 12), (17.5, 30), (16, 50), (15, 66)], 4), (24, 74), (36, 68), (42, 50), (46, 20), (59, 13), (59, -13), (46, -20), (42, -50), (36, -68), (24, -74), *spline([(15, -66), (16, -50), (17.5, -30), (20, -12)], 4)); p.add(panel(HD, br, h=.0100, b=.0024, d=.010, zone=SHELL, r=.005, puff=beak, step=(.014, .014) if not detail else (.035, .035)), panel(HD, br, h=.0055, b=.0012, d=.010, zone=RIM, r=.005, grow=.0026, puff=beak, step=(.03, .03)))
    vis = L(*spline([(-13, 0), (-12, 18), (-7, 38), (0, 56), (6, 72)], 4), (15, 74), *spline([(17, 60), (20, 30), (24, 0), (20, -30), (17, -60)], 4), (15, -74), *spline([(6, -72), (0, -56), (-7, -38), (-12, -18)], 4)); p.add(panel(HD, vis, h=.0010, b=.001, d=.006, zone=GLASS, r=.004, step=(.012, .012) if not detail else (.03, .03)))
    p = R.plate('cheek_l', 'Head', (.10, 1.66, .02), axis=[0, 0, 1], open=.35); ch = L((-17, 19), (-12, 38), (-4.5, 57), (1, 72), (-14, 78), (-40, 76), (-60, 62), (-62, 36), (-50, 23), (-32, 17)); p.add(panel(HD, ch, h=.0090, b=.0024, d=.008, zone=SHELL, r=.008, pillow=.002, seams=[[(8, 44), (-12, 47), (-34, 45), (-50, 48), (-80, 58)]]), panel(HD, ch, h=.0045, b=.0012, d=.008, zone=RIM, r=.008, grow=.0024))
    p = R.plate('chin', 'Head', (0, 1.60, .10), axis=[1, 0, 0], open=.5); p.add(panel(HD, L((-17.5, 0), (-18, 14), (-32, 12), (-50, 18), (-62, 24), (-66, 0), (-62, -24), (-50, -18), (-32, -12), (-18, -14)), h=.0065, b=.002, d=.008, zone=UNDER, r=.006)); p.add(slats(HD, (-46, -9, -27, 9), (4, 2)[detail], h=.0090, zone=STEEL, along=0, fill=.5))
    R.mirror(); return R


if __name__ == '__main__':
    b = load(); lods = [build(0), build(1)]
    save(sys.argv[1], 'kittiwake', lods, extra=dict(lift=.030), body=(b['pos'], b['idx']))
