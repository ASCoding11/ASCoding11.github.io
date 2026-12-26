"""The measured back wings, courts and steps for Midtown East's rows above 42nd Street: runs villages/shapes.py, as it is, over the lines of mideast-rows.js north of z 232 and all of mideast-plain.js
(south of it: eastside/shapes.py).
    python3 -B tools/landmarks/mideastshapes.py [--dry]        after mideastrows.py or mideastplain.py; again and again does no harm"""
import os
H = os.path.dirname(os.path.abspath(__file__)); F = os.path.join(H, 'villages', 'shapes.py'); t = open(F).read()
def sub(a, b):
    global t; assert t.count(a) == 1, a; t = t.replace(a, b)
sub('B = bld(900, 3450, 2400)', 'B = bld(1300, -500, 1150)'); sub("FILES = 'villagerows', 'villageblocksdata', 'villageplain', 'villageplainwest', 'villagedata'", "FILES = 'mideast-rows', 'mideast-plain'")
sub("    if not kind: return r\n", "    if not kind or r[2] >= 232: return r\n")
exec(compile(t, F, 'exec'), {'__file__': F, '__name__': '__main__'})
