"""The measured back wings, courts and steps for the East Side's rows: runs ../villages/shapes.py, as it is, over mideast-rows.js (only 14th to 42nd Street east of Fifth) and eastsiderows.js.
    python3 -B tools/landmarks/eastside/shapes.py [--dry]        after mideastrows.py or low.py; again and again does no harm"""
import os
H = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(H, '..', 'villages', 'shapes.py'); t = open(F).read()
def sub(a, b):
    global t; assert t.count(a) == 1, a; t = t.replace(a, b)
sub('B = bld(900, 3450, 2400)', 'B = bld(1250, 1350, 1500)'); sub("FILES = 'villagerows', 'villageblocksdata', 'villageplain', 'villageplainwest', 'villagedata'", "FILES = 'mideast-rows', 'eastsiderows'")
sub("    if not kind: return r\n", "    if not kind or not (590 < r[1] < 2050 and 232 < r[2] < 2470): return r\n")
exec(compile(t, F, 'exec'), {'__file__': F, '__name__': '__main__'})
