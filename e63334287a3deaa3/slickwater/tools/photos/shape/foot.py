# the City's buildings (all.pkl) with their outlines where they belong: its table of footprints lies .93 m beside its own 3D model, the curbs and the laser scan (FOOT in tools/city/common.py)
import os, sys, pickle; sys.path.append(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..', 'city'))
from common import FOOT; from shapely import affinity
def move(P): return affinity.translate(P, *FOOT)
def table(f):
    A = pickle.load(open(f, 'rb'))
    for o in A: o['poly'] = move(o['poly'])
    return A
