"""The last ordinary buildings of downtown -> rows of downtownoffice.js: what kind of front a house gets, from its year, use and height in the City's tax lots (PLUTO) and, where a flight
saw the wall in the sun, from the colour measured there. Everything else about the front is our guess.   python3 -I rest.py <left.json>   (prints  name|x|z|row)
left.json: [size, x, z, height, area, address, year, class, "SUN colour7 colour6 ..." or "shade ..." or "unseen"] per building"""
import json, sys, re, hashlib
FAM = [('cream|buff|travertine|champagne|beige|irontan', '#c0b299'), ('white|marble', '#cdcac0'), ('limestone|precast|limegrey|limedark|concrete', '#bab6a8'), ('^sandstone|terratan|ochre|paintyellow|tan|gold', '#b39a78'),
       ('orangered|salmon|red|corten|brownstone', '#92695a'), ('brown|bronze', '#8d7763'), ('pink', '#bfa595'), ('green', '#9aa6a0'), ('black|deepblue|blue|granite', '#6b7376')]
BY = {'glass': ['#8b9aa0', '#6f7d84', '#9aa7a9'], 'stone': ['#bdb29c', '#b3a78f', '#c5bfb0'], 'brick': ['#a08672', '#957468', '#b09a80'], 'flats': ['#a68c78', '#9c7a6c', '#b5a58f'], 'white': ['#c4c1b6', '#b8b1a2', '#a9a89f'], 'deck': ['#b4b0a4']}
HAND = {'52 BEEKMAN STREET': ('white', '#b7a58d'), '411 PEARL STREET': ('slit', '#a08a74'), '56 GREENWICH STREET': ('deck', '#b4b0a4'), '25 WEST STREET': ('deck', '#b4b0a4'), '71 WEST STREET': ('brick', '#a98f74'), '50 BROAD STREET': ('stone', '#c6baa1'),
        '126 NASSAU ST': ('glass', '#8d8c84'), '291 BROADWAY': ('stone', '#c0baaa'), '343 BROADWAY': ('flats', '#b9ab95'), '345 SOUTH END AVENUE': ('flats', '#94826f'), '80 GOLD STREET': ('flats', '#9b8a7a')}
SKIP = ('2 BROADWAY', '310 GREENWICH STREET', '17 BATTERY PLACE', '20 MADISON STREET', '25 JAMES STREET', '24 JAMES STREET', '185 PARK ROW', '128 PARK ROW')   # (another part's, or fine as it is)
if __name__ == '__main__':
    seen = {}
    for size, x, z, h, area, adr, year, cl, look in json.load(open(sys.argv[1])):
        if adr in SKIP or area < 150 or h > 4 * area ** .5 + 60 and area < 200 or z < 4478 or (round(x), round(z)) in ((123, 5127), (491, 5839)): continue
        y = int(float(year or 0)); c = (cl or '?')[0]; H = int(hashlib.md5(('%s%.0f' % (adr, x)).encode()).hexdigest()[:6], 16)
        k = 'deck' if c == 'G' else 'glass' if y >= 1995 and (c == 'H' or h > 90) else 'flats' if y >= 1965 and c in 'DRCSBA' else 'white' if y >= 1946 else 'stone' if c in 'OHN' or h > 55 else 'brick'
        w = next((q for m, q in FAM if re.search(m, look[4:].split()[0] if look[4:].strip() else '')), None) if look.startswith('SUN') else None; how = 'colour seen' if w else 'guess'
        w = w or BY[k][H % len(BY[k])]
        if adr in HAND: k, w = HAND[adr]
        n = re.sub(r'[^a-z]', '', re.sub(r'\b(STREET|AVENUE|PLACE|ST)\b', '', adr).lower())[:10] or 'lot'; n += re.match(r'\d*', adr)[0]; seen[n] = seen.get(n, 0) + 1
        if seen[n] > 1: n += 'n%d' % seen[n]
        print('%s|%.1f|%.1f|%s: rest(\'%s\', \'%s\', %d),   // %s, %s: %s' % (n, x, z, n, k, w, h, adr.title() if adr != '?' else 'no lot', y or 'year unknown', how))
