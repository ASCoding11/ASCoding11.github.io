"""Where everything on the coast is: outlines, heights, streets and the named places. No meshes here, so the parts agree with each other.
Land is on +Z, the open sea on -Z. Metres, sea level 0."""
import math
import numpy as np
from land import *

BOUNDS = dict(x0=-1500, x1=1500, z0=-1650, z1=1350)
# ---------------------------------------------------------------- the mainland's edge, west to east
COAST = [(-2950, 560), (-2760, 330), (-2560, 250), (-2380, 330), (-2260, 520), (-2140, 760), (-1960, 850), (-1800, 770), (-1650, 830), (-1500, 742), (-1400, 700), (-1310, 768), (-1225, 858), (-1130, 806), (-1045, 748), (-975, 728), (-925, 706), (-872, 700), (-826, 722), (-782, 772), (-745, 832), (-690, 866), (-632, 858), (-590, 808), (-545, 752), (-486, 712), (-425, 688), (-352, 678), (-288, 700), (-232, 748), (-172, 792), (-118, 774), (-62, 722), (4, 690), (62, 670), (122, 660), (182, 640), (236, 618), (276, 606), (306, 622), (320, 652), (330, 690), (356, 712), (384, 720), (480, 720), (512, 710), (540, 686), (548, 654), (562, 622), (604, 602), (652, 610), (704, 640), (762, 654), (822, 642), (878, 690), (926, 766), (984, 806), (1040, 762), (1098, 704), (1168, 674), (1240, 690), (1312, 742), (1380, 792), (1450, 760), (1545, 700), (1660, 690), (1800, 776), (1980, 830), (2140, 720), (2260, 470), (2420, 300), (2620, 260), (2800, 400), (2950, 620)]
# height of the moor behind the edge, and of the edge itself, along x
MOOR = [(-2950, 82), (-2560, 96), (-2140, 74), (-1800, 70), (-1500, 74), (-1310, 66), (-1225, 50), (-1130, 60), (-925, 66), (-800, 60), (-690, 40), (-590, 58), (-425, 74), (-288, 70), (-172, 50), (-62, 58), (122, 60), (236, 48), (300, 40), (430, 40), (560, 42), (652, 56), (822, 58), (930, 38), (1040, 50), (1168, 72), (1312, 60), (1500, 62), (1800, 70), (2140, 80), (2560, 104), (2950, 88)]
COVES = [(-1225, 858, 60), (-690, 866, 78), (-172, 792, 46), (946, 780, 66)]   # x, z, half width: low ground behind, a beach in front
HX, HZ = 430., 640.                              # the middle of Porthveor's harbour
LEVELS = [8.6, 14.2, 20., 26., 32.]              # its streets, one above another
QUAY = 3.2
# the quay's edge over the water, and the line of the buildings behind it
QEDGE = [(322, 654), (334, 676), (354, 694), (381, 702), (482, 702), (509, 693), (530, 672), (538, 652)]
QBACK = [(312, 664), (322, 688), (346, 708), (377, 718.5), (486, 718.5), (517, 707), (541, 682), (548, 660)]
SQUARE = (415, 719, 457, 752)                    # x0, z0, x1, z1


def moor(x): return np.interp(x, [a for a, _ in MOOR], [b for _, b in MOOR]).astype(f4)
def polar(x, z): dx, dz = np.asarray(x) - HX, np.asarray(z) - HZ; return np.hypot(dx, dz), np.arctan2(dx, dz)
def rise0(t): return 118 + 15 * step(.45, 1.0, np.abs(t))      # how far from the harbour the ground begins to climb
def slope(t): return .212 + .34 * step(.62, 1.30, np.abs(t))
def valley(x, z):
    """The ground of the town before it was cut into terraces, and the way round the harbour."""
    r, t = polar(x, z); q = np.maximum(0, r - rise0(t)); return QUAY + q * slope(t) * (1 - np.exp(-q / 6.)), r, t
def ground(x, z):
    """The town's ground, with a flat for each street."""
    g, r, t = valley(x, z); o = g.copy() if hasattr(g, 'copy') else np.array(g); w = 1 - step(.95, 1.2, np.abs(t)); lv = [QUAY] + LEVELS + [40.]
    for a, b in zip(lv[:-1], lv[1:]):
        lo, hi = a + 2.35, b - 1.15; m = (g >= a - 1.15) & (g < b - 1.15); f = np.where(g < lo, a, a + (b - a) * step(0, 1, (g - lo) / (hi - lo))); o = np.where(m, f, o)
    return (g * (1 - w) + o * w).astype(f4)
def at_level(L, t):
    """The point on the raw slope at height L in direction t from the harbour (where a street runs)."""
    lo, hi = 60., 420.
    for _ in range(40):
        r = (lo + hi) / 2; g = float(valley(HX + r * math.sin(t), HZ + r * math.cos(t))[0]); lo, hi = (r, hi) if g < L else (lo, r)
    return HX + r * math.sin(t), HZ + r * math.cos(t)
def onquay(x, z, r=0):
    """Is this where the quay and the ground behind it are?"""
    d, t = polar(x, z); return bool(abs(float(t)) < 1.5 and z > np.interp(x, [a for a, _ in QEDGE], [b for _, b in QEDGE]) - 1 - r * .6 and QEDGE[0][0] - r < x < QEDGE[-1][0] + r and float(d) < 330)
def townmask(x, z): r, t = polar(x, z); return (1 - step(250, 330, r)) * (1 - step(1.15, 1.75, np.abs(t)))


# ---------------------------------------------------------------- islands
PENNY = (-300., 120.)
PENNY_LINE = [(88, 2), (80, 30), (52, 52), (14, 60), (-26, 62), (-62, 50), (-84, 22), (-88, -8), (-70, -36), (-46, -47), (-30, -56), (-17, -58), (-12, -46), (-11, -33), (11, -33), (12, -48), (18, -60), (36, -58), (54, -44), (76, -26)]
FLOOR = 4.6                                      # the boathouse floor
BH = dict(x0=-305.5, x1=-294.5, z0=62.6, z1=82.6, y=FLOOR, eave=5.0, ridge=9.4)   # the room inside
TOWER = (-332., 130., 23.6)
SISTERS = [(-180, -180, 21, 52), (-120, -262, 23, 65), (-58, -206, 18, 42)]       # x, z, radius, height
NEEDLE = dict(x=-420., z=-330., yaw=math.atan2(-300, -100), H=55, hole=(15, 35))   # yaw: the way through
MERRIN = (-820., -250.)
GANNET = (150., -470.)
ENGINE = (150., -1150.)
MASTS = [(ENGINE[0] + 125 * math.sin(a), ENGINE[1] + 125 * math.cos(a)) for a in (math.radians(180), math.radians(60), math.radians(-60))]
WHEAL = (-900., 760.)
# single rocks that stand in the sea: x, z, radius, height, which model, turn
SKERRIES = [(-470, -96, 13, 15, 0, .3), (-566, -430, 18, 26, 1, 1.9), (66, -52, 11, 12, 2, .8), (268, -262, 17, 31, 3, 2.4), (392, -150, 14, 17, 0, 4.1), (338, 62, 10, 9, 2, 5.2), (-112, 336, 13, 14, 1, .2), (118, 306, 16, 22, 3, 1.1), (236, 430, 11, 12, 2, 2.9), (-628, 268, 18, 27, 1, 3.6), (-716, 60, 14, 17, 0, 2.2), (-1016, 118, 20, 38, 3, 4.4), (-1190, -70, 16, 21, 1, 5.0), (-1256, 312, 21, 43, 3, .6), (-268, -628, 17, 30, 1, 2.7), (424, -652, 19, 33, 3, 3.3), (664, -306, 15, 23, 0, 1.5), (862, -88, 18, 34, 3, 5.6), (992, 206, 22, 46, 1, 1.3), (1190, -246, 13, 18, 2, 4.0), (1112, 432, 17, 30, 3, 2.0), (-58, -826, 15, 22, 0, 5.5), (352, -902, 16, 28, 1, .9), (-352, -962, 13, 16, 2, 1.7), (-1130, -520, 18, 31, 3, 2.9), (-820, -640, 14, 19, 0, 3.1), (720, 120, 12, 13, 2, .1), (560, 236, 13, 16, 0, 5.9), (-470, 470, 12, 13, 2, 3.9), (-30, 520, 11, 10, 2, 1.0), (1290, 80, 16, 25, 1, 4.7)]
TEETH = [(646, 474, 7, 13), (668, 463, 6, 9), (688, 455, 8, 17), (712, 447, 7, 12), (736, 440, 8, 19), (760, 429, 6, 10), (652, 506, 7, 10), (676, 497, 8, 15), (701, 489, 6, 8), (727, 480, 8, 14), (752, 470, 7, 11), (776, 462, 5, 7)]


# ---------------------------------------------------------------- the rock's own shape, as fields
def plan_main():
    def fn(x, z):
        q = np.stack([x, 0 * x, z], -1); c = curve(COAST, 6, False); k = 1 - .92 * (1 - step(120, 175, np.hypot(x - HX, z - HZ))); x = x + k * (15 * fbm3(q / 88, 301, 3) + 4 * fbm3(q / 21, 311, 2)); z = z + k * (15 * fbm3(q / 88, 302, 3) + 4 * fbm3(q / 21, 312, 2)); return sdpoly(x, z, np.vstack([c, [(3400, 700), (3400, 3300), (-3400, 3300), (-3400, 700)]]))
    return Grid2.of(fn, -3000, 3000, 160, 2600, 4.)
