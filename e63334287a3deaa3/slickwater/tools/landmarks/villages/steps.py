"""The measured masses of some big buildings villages*.js draws by hand: every part from the ground up, [height, outline], higher ones first -> js/city/landmarks/villagesteps.js (V.STEPS; V.steps
in villageshapes.js builds them in the walls their landmark names). Levels less than 1.6 m apart become one.   python3 -B tools/landmarks/villages/steps.py"""
import sys, os, json, contextlib, io
H0 = os.path.dirname(os.path.abspath(__file__)); f = os.path.join(H0, 'shapes.py'); g = {'__file__': f, '__name__': 'shapes'}; sys.argv = ['shapes', '--dry']
exec(compile(open(f).read().split('for f in FILES:\n')[0], f, 'exec'), g)   # (its reading of the tiles, without its work on the lists)
import shapely, shapely.geometry as sg
AT = {'westbeth': (-590.8, 3038.6), 'kimmel': (601.3, 3233.3), 'bowery335': (1280.0, 3339.2), 'rivington107': (1866.1, 3805.3), 'hollandPlaza': (286.6, 4211.0)}
def parts(q, step=1.6, least=20):
    L = sorted(g['levels'](q), key=lambda a: -a[0]); C = []
    for y, p in L:
        if C and C[-1][0] - y < step: C[-1][1].append((y, p))
        else: C.append([y, [(y, p)]])
    have, out = sg.Polygon(), []
    for _, l in C:
        y = sum(y * p.area for y, p in l) / sum(p.area for y, p in l); u = g['grow'](g['grow'](shapely.union_all([g['grow'](p, .06) for _, p in l]), .5), -.5).difference(have); u = g['grow'](g['grow'](u, -.6), .6)
        for p in g['solid'](u):
            if p.area > least: out.append([round(y, 1), g['ring'](p, .5, 26)]); have = have.union(p)
    return out
if __name__ == '__main__':
    O = {}
    for k, at in AT.items(): O[k] = parts(min(g['B'], key=lambda q: abs(q[1][0] - at[0]) + abs(q[1][1] - at[1]))); print(k, [(o[0], round(g['poly'](o[1]).area)) for o in O[k]])
    open(os.path.join(H0, '../../../js/city/landmarks/villagesteps.js'), 'w').write("/* Made by tools/landmarks/villages/steps.py from the shapes the laser scan of 2017 measured. Don't edit. */\nRP.Villages.STEPS = {\n" + ',\n'.join('  ' + k + ': ' + json.dumps(v, separators=(',', ':')) for k, v in O.items()) + '\n};\n')
