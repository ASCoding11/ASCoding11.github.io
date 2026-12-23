"""Writes credits/rooms.md from what surfs.py and props.json use."""
import json, os, re
H = os.path.dirname(os.path.abspath(__file__)); s = open(H + '/surfs.py').read(); g = {}; exec(s[s.index('PH = {'):s.index('SIZE = {')], g); P = json.load(open(H + '/props.json'))
o = ['# Credits: rooms', '', 'Every scanned surface and thing in the rooms is CC0 (public domain) from Poly Haven: free to use, change and share, no credit asked. Thank you anyway. Surfaces not listed were made for the game.', '', '| Surface | From |', '|---|---|'] + [f'| {k} | [{v}](https://polyhaven.com/a/{v}) |' for k, v in g['PH'].items()] + ['', '## Things', '']
for p, L in P.items(): o.append(f'- **{p}**: ' + ', '.join(f'[{m[0]}](https://polyhaven.com/a/{m[0]})' for m in L))
o += ['', '## Letters', '', 'Signs, papers and posters are drawn with fonts from Google Fonts, all under the SIL Open Font Licence: Abril Fatface, Alfa Slab One, Anton, Archivo Black, Bebas Neue, Caveat, Courier Prime, Limelight, Lobster, Monoton, Oswald, Pacifico, Permanent Marker, Playfair Display, Roboto Condensed, Special Elite. The shops, people and posters are invented.', '']
open(H + '/../../credits/rooms.md', 'w').write('\n'.join(o))
