import sys, io, contextlib, collections
sys.path.insert(0, '/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/tools/landmarks')
src = open('/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/tools/landmarks/plain.py').read()
sys.argv = ['plain.py', sys.argv[1]]
g = {'__file__': '/home/user/ASCoding11.github.io/e63334287a3deaa3/slickwater/tools/landmarks/plain.py', '__name__': 'x'}
b = io.StringIO()
with contextlib.redirect_stdout(b): exec(compile(src, 'plain.py', 'exec'), g)
rows = g['rows']
Z = [('W 42-59, 5 Av-8 Av', -277, 583, -1130, 237), ('W 42-59, 8 Av-river', -1700, -277, -1130, 237), ('E 42-59, 5 Av-Lex', 583, 1050, -1130, 237), ('E 42-59, Lex-river', 1050, 2050, -1130, 237),
 ('W 34-42, 5 Av-8 Av', -277, 583, 237, 877), ('W 34-42, 8 Av-river', -1700, -277, 237, 877), ('E 34-42, 5 Av-3 Av', 583, 1190, 237, 877), ('E 34-42, 3 Av-river', 1190, 2050, 237, 877),
 ('W 23-34, 5 Av-7 Av', -2, 583, 877, 1745), ('W 23-34, 7 Av-9 Av', -550, -2, 877, 1745), ('W 23-34, 9 Av-river', -1700, -550, 877, 1745), ('E 23-34, 5 Av-3 Av', 583, 1190, 877, 1745), ('E 23-34, 3 Av-river', 1190, 2050, 877, 1745),
 ('W 14-23, 5 Av-7 Av', -2, 583, 1745, 2456), ('W 14-23, 7 Av-9 Av', -550, -2, 1745, 2456), ('W 14-23, 9 Av-river', -1700, -550, 1745, 2456), ('E 14-23, 5 Av-3 Av', 583, 1190, 1745, 2456), ('E 14-23, 3 Av-river', 1190, 2400, 1745, 2456),
 ('W Village (Houston-14, W of 6 Av)', -1500, 273, 2456, 3500), ('Village (Houston-14, 6 Av-3 Av)', 273, 1190, 2456, 3500), ('East Village (3 Av-river)', 1190, 2700, 2456, 3500),
 ('Hudson Sq (Canal-Houston, W of 6 Av)', -1500, 480, 3500, 4480), ('SoHo/Nolita (6 Av-Bowery)', 480, 1300, 3500, 4480), ('Lower East Side N (Bowery-river, to 4480)', 1300, 2700, 3500, 4480), ('Tribeca (W of Broadway, to 5100)', -600, 800, 4480, 5100), ('Civic/Chinatown (Broadway-Bowery..)', 800, 1450, 4480, 5250), ('LES S/Two Bridges', 1450, 2700, 4480, 5300), ('Tribeca S/WTC/BPC (W of Broadway, S of 5100)', -600, 720, 5100, 6700), ('Financial Dist. (E of Broadway)', 720, 1700, 5250, 6700)]
tot = collections.OrderedDict((z[0], [0, 0, collections.Counter(), 0]) for z in Z); rest = [0, 0]
for r in rows:
    for z in Z:
        if z[1] <= r[2] < z[2] and z[3] <= r[3] < z[4]: a = tot[z[0]]; break
    else: a = None; rest[0] += r[4]; rest[1] += 0 if r[7] else r[4]
    if a is not None:
        a[0] += r[4]
        if not r[7]: a[1] += r[4]; a[2][r[0]] += r[4]; a[3] += 1
for k, a in tot.items(): print('%-48s %5.1f of %5.1f km  %3.0f%%  %4d houses  %s' % (k, a[1] / 1000, a[0] / 1000, 100 * a[1] / max(1, a[0]), a[3], ', '.join('%s %.0f' % (n, m) for n, m in a[2].most_common(7))))
print('rest', rest)
