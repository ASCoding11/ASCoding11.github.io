/*
 * Explore: the Statue of Liberty and Liberty Island in New York Harbor (see explore/ in README.md).
 *
 * Metres east (x) and north (y) of a point under the statue. Directions are compass degrees: 0 north, 90 east.
 * For each sight: x, y, r: how close you have to come for its card; z: [from, to], the heights of your eyes that count
 * (more than one pair is fine); small: it wins over bigger ones round it; pin: where the map marks it, if not at x, y; go: where the map puts you [x, y, direction, tilt, height];
 * fly: the tour's flight past it, as points [x, y, height above the ground] to fly through and to look at.
 * lifts: doors that take you up or down inside her: at [x, y, how near, height of the floor], to: [[name, ...go], ...].
 *
 * Every fact here was checked against a published page in December 2026 (listed in README.md); the words are our own.
 */
(function (G) {
  'use strict';
  const EX = G.EX, WL = -5.64, RAD = Math.PI / 180, frame = (ox, oy, deg) => { const s = Math.sin(deg * RAD), c = Math.cos(deg * RAD); return (x, z) => [ox - c * x + s * z, oy + s * x + c * z]; };
  // metres to the right of someone facing her, and towards them, from the middle of the pedestal; and the same for the museum's great stair (landmarks.js, around.js)
  const S = frame(-3.69, 5.07, 146.7), M = frame(-133.5, 177.7, 123), FACE = 146.7;
  const ROOF = 7.16, ONE = 11.11, TWO = 14.31, DECK = 36.11, HEEL = 42.61, CROWN = HEEL + 31.40, TORCH = HEEL + 41.14;      // heights you can stand at
  const crown = S(0.3, 0.9), torch = S(-4.74, 6.53), hall = M(14.5, -8), old = M(15.4, -6.2), at45 = [torch[0] + 1.54 * Math.sin(48 * RAD), torch[1] + 1.54 * Math.cos(48 * RAD)];
  const toDeck = ['Balcony', ...S(0, 7.45), FACE, 4, DECK], toCrown = ['Crown', ...S(0.3, 2.0), FACE, -9, CROWN], toTorch = ['Torch', ...at45, 48, -5, TORCH], toDoor = ['Front door', ...S(0, 11.4), FACE, 2, TWO];

  // the boats: along a line on the map at so many metres a second. The ferry goes round and round between the island and the Battery, past her face on the way in, as they do; the orange boat goes over to Staten Island and back
  const RUN = [[250, -170], [60, -196], [-160, -156], [-335, -30], [-405, 150], [-330, 335], [-60, 410], [420, 590], [1100, 930], [1900, 1380], [2360, 1500], [2440, 1330], [2150, 1090], [1450, 640], [720, 90]];
  const OVER = [[2650, 1080], [2250, 500], [1700, -300], [1150, -1700], [500, -3600], [-500, -5400], [-1350, -6500]];
  function live(W, T) {
    const K = EX.surf, V3 = T.Vector3, line = (p, closed) => { const c = new T.CatmullRomCurve3(p.map(q => new V3(q[0], 0, -q[1])), closed, 'centripetal'); c.arcLengthDivisions = 600; return { c, l: c.getLength() }; }, a = line(RUN, true), b = line(OVER, false), p = new V3(), d = new V3(), one = new V3(1, 1, 1), q = new T.Quaternion(), e = new T.Euler(0, 0, 0, 'YXZ');
    const put = (id, x, z, dx, dz, t, k) => { e.set(0.006 * k * Math.sin(t * 0.7 + x), Math.atan2(-dz, dx), 0.005 * k * Math.sin(t * 0.53)); q.setFromEuler(e); p.set(x, WL + 0.05 * k * Math.sin(t * 0.61), z); (W.movers[id] || []).forEach(m => { m.matrix.compose(p, q, one); m.matrixWorldNeedsUpdate = true; }); };
    const wake = K.uWake.value, head = W.scene.getObjectByName('front:headsolid'), room = W.scene.getObjectByName('front:crownsolid'), rb = K.U.uRmB.value[0], low = rb.x;
    return t => {
      let u = (t * 4.6 / a.l) % 1; a.c.getPointAt(u, p); a.c.getTangentAt(u, d); let x = p.x, z = p.z; if (wake) wake[0].set(x, z, d.x * 4.6, d.z * 4.6); put('ferry', x, z, d.x, d.z, t, 1);
      const rest = 90, leg = b.l / 7.4 + rest, n = (t + 190) / leg, back = Math.floor(n) % 2, s = Math.min(1, (n % 1) * leg / (leg - rest)), w = s * s * s * (s * (6 * s - 15) + 10) * 0.15 + s * 0.85, g = s < 1 ? 7.4 : 0; u = back ? 1 - w : w; b.c.getPointAt(u, p); b.c.getTangentAt(u, d); if (back) d.negate(); x = p.x; z = p.z; if (wake) wake[1].set(x, z, d.x * g, d.z * g); put('orange', x, z, d.x, d.z, t, 0.4);
      put('docked', -267.5, -59.5, -0.544, -0.839, t, 0.7);
      // the room in the crown and the top of her head take turns
      const c = W.camera.position, inn = c.y > CROWN && c.y < CROWN + 2.6 && Math.hypot(c.x - crown[0], -c.z - crown[1]) < 2.7; if (head) head.visible = !inn; if (room) room.visible = inn; rb.x = inn ? low : 1e6;
    };
  }

  EX.place = {
    id: 'statue-of-liberty', name: 'Statue of Liberty', short: 'Statue of Liberty', lat: 40.6892, noon: 0.96, hours: 10.25, dir: '/explore/statue-of-liberty/', sets: ['landmarks.js', 'inside.js', 'around.js', 'skyline.js'],
    far: 12000, haze: [0.075, 0.1], paving: [0.74, 0.80, 0.86], mirror: true, sea: true, statues: true, start: [...S(-7, 76), 323, 26], map: [-68, 68, 330], live,
    surfaces: ['patina', 'ashlar', 'pale', 'smooth', 'steel', 'rubble'], without: ['sand', 'clap', 'shingle', 'schist', 'brown'],
    close: [[...crown, 2.6, CROWN, CROWN + 3], [...torch, 2.2, TORCH, TORCH + 3]],      // tight places: the camera may come nearer to things here
    // the crown room (kept first, for live), the hall with the first torch, and the floodlights that come on at dusk
    rooms: [
      { disc: [...crown, 3.0], h: [CROWN - 6.6, CROWN + 3], dark: 0.34, way: S(0.3, 3.2), reach: 5, lamp: [...S(0.3, 0.7), CROWN + 2.55, 1.0, 3.4] },
      { disc: [...hall, 7.6], h: [-1, 5.05], dark: 0.55, way: M(24, -3), reach: 12, lamp: [...old, 4.7, 1.3, 8] },
      { disc: [-3.69, 5.07, 16], h: [TWO - 0.5, HEEL + 48], flood: [0.30, 0.95], reach: 5 },
      { disc: [-3.69, 5.07, 53], h: [-1.6, TWO], flood: [0.18, 0.7], reach: 7 },
      { disc: [...torch, 2.6], h: [HEEL + 40, HEEL + 48], flood: [0.75, 1], reach: 0.8 },
      { disc: [...M(0, -10), 32], h: [-1.6, 9], flood: [0.10, 0.5], reach: 10 }
    ],
    seasons: [{ id: 'autumn', name: 'Autumn', decl: -9, noon: 0.70 }, { id: 'spring', name: 'Spring', decl: 5 }, { id: 'summer', name: 'Summer', decl: 21 }],
    opening: [
      { from: [[-86, -64, 74], [-64, -76, 80], [-36, -84, 82]], at: [[8, 18, 70], [12, 22, 72], [16, 26, 72]], secs: 24 },
      { from: [[172, -208, 12], [84, -196, 20], [-24, -172, 34]], at: [[-4, 5, 52], [-4, 5, 58], [-4, 5, 62]], secs: 26 },
      { from: [[-420, -190, 30], [-330, -210, 26], [-220, -200, 22]], at: [[0, 20, 46], [0, 20, 50], [0, 14, 54]], secs: 26 }
    ],
    lifts: [
      ...[[0, 11.1], [0, -11.1], [11.1, 0], [-11.1, 0]].map(q => ({ at: [...S(...q), 2.6, TWO], to: [toDeck, toCrown, toTorch] })),
      { at: [...S(0, -36.4), 2.4, -0.5], to: [toDeck, toCrown, toTorch] },
      ...[[0, 7.5], [0, -7.5], [7.5, 0], [-7.5, 0]].map(q => ({ at: [...S(...q), 1.7, DECK], to: [toCrown, toTorch, toDoor] })),
      { at: [...S(0.3, 1.4), 2.4, CROWN], to: [toTorch, toDeck, toDoor] },
      { at: [...torch, 2.4, TORCH], to: [toCrown, toDeck, toDoor] }
    ],
    sights: [
      { id: 'lady', name: 'Statue of Liberty', by: '1886. Frédéric-Auguste Bartholdi; ironwork by Gustave Eiffel', x: -3.7, y: 5.1, r: 62, z: [-10, 13, 46, 125], pin: S(0, 19), go: [...S(15, 75), 334, 26], fly: { from: [[96, -92, 6], [62, -58, 22], [44, -26, 58]], at: [[-4, 5, 40], [-4, 5, 52], [-4, 5, 66]], secs: 14 },
        text: 'She is 151 feet from her heel to the tip of the torch. Her skin is copper, only as thick as two pennies, hung on an iron skeleton, and in a strong wind she sways about three inches. France gave her as a present. She came over in 1885 in pieces, and turned green all by herself.' },
      { id: 'fort', name: 'Fort Wood', by: '1811. U.S. Army', x: 38, y: -4, r: 34, z: [-10, 13], go: [66, -16, 291, 7], fly: { from: [[98, -14, 5], [80, -34, 15], [44, -60, 36]], at: [[24, -2, 5], [8, 2, 6], [-4, 5, 7]] },
        text: 'The star under her feet is a real fort with eleven points, built to guard the harbor before anybody had thought of a statue. It is named for Eleazer Wood, an officer killed in the War of 1812. Soldiers lived on the island until 1937, half a century after she moved in.' },
      { id: 'pedestal', name: 'The pedestal', by: '1886. Richard Morris Hunt', x: -3.7, y: 5.1, r: 34, z: [13, 46], pin: S(13, -17), go: [...S(2.2, 11.9), 263, 13, TWO], fly: { from: [[50, 0, 15], [38, -22, 24], [18, -32, 36]], at: [[-4, 5, 22], [-4, 5, 28], [-4, 5, 34]] },
        text: 'Count the round shields: there are forty. Behind the granite is solid concrete that goes 53 feet into the ground. America had to pay for this part, and Joseph Pulitzer got the money by asking the readers of his newspaper. The doors take you up to the balcony, the crown and the torch.' },
      { id: 'crown', name: 'Inside the crown', short: 'Crown', by: 'Twenty-five windows, seven rays', x: crown[0], y: crown[1], r: 3, small: true, z: [CROWN, CROWN + 3], pin: S(20, 4), go: toCrown.slice(1), fly: { from: [[26, -34, 74], [18, -22, 76], [9, -15, 77]], at: [[-3, 4, 74], [-3, 4, 75], [-3, 4, 75.5]] },
        text: 'For real you would have climbed 162 steps from the top of the pedestal to stand here, on a spiral stair inside her robes. Look down on the left for the tablet. It says July 4, 1776, in Roman numerals. The seven rays over your head make a halo.' },
      { id: 'torch', name: 'The torch', short: 'Torch', by: '1986. A copy of the first one, in gold leaf', x: torch[0], y: torch[1], r: 3, small: true, z: [TORCH, TORCH + 3], pin: S(-28, -10), go: toTorch.slice(1), fly: { from: [[-34, -22, 84], [-22, -26, 90], [-6, -22, 92]], at: [[-3, 3, 84], [-2, 2, 86], [-2, 2, 86]] },
        text: 'The way up here has been shut to visitors since July 30, 1916. That night saboteurs blew up a depot full of ammunition across the water, at Black Tom, and the blast pushed her arm against her crown. You can stay as long as you like.' },
      { id: 'museum', name: 'Statue of Liberty Museum', short: 'Museum', by: '2019. FXCollaborative', x: -133.5, y: 177.7, r: 34, go: [...M(0, 23), 303, 5], fly: { from: [[...M(14, 34), 4], [...M(2, 22), 7], [...M(-8, 4), 13]], at: [[...M(0, -14), 4], [...M(0, -20), 5], [...M(4, -30), 5]] },
        text: 'Climb the big stair and you are on the roof, which is planted like a meadow. Turn round at the top for the best seat on the island. The real museum has a full-size copy of her face, so that you can look her in the eye. Her nose is four and a half feet long.' },
      { id: 'first', name: 'The first torch', short: 'First torch', by: '1876. Bartholdi; up on her arm until 1984', x: old[0], y: old[1], r: 9, z: [-3, 4.4], go: [...M(11.6, 0.4), 330, 6, -0.3], fly: { from: [[...M(22, 14), 2.6], [...M(16, 7), 2.4], [...M(12, 1), 2]], at: [[...old, 2.4], [...old, 2.6], [...old, 2.8]] },
        text: 'This is the oldest part of her, and it weighs 3,600 pounds. Over the years most of the copper in the flame was swapped for colored glass so that more light would shine out. The rain got in and ruined it. In 1984 it came down, and a new one was made the way Bartholdi first drew it.' },
      { id: 'plaza', name: 'Flag Plaza', by: '1930s. National Park Service', x: -101, y: 154, r: 28, go: [-79, 121, 326, 17], fly: { from: [[-60, 88, 5], [-76, 114, 8], [-92, 132, 16]], at: [[-100, 152, 8], [-101, 154, 12], [-101, 154, 18]] },
        text: 'When the army left, the island was laid out like a formal garden, with two straight walks that meet at this circle. The dock was moved to the far side at the same time, so that every boat has to sail past her face before anyone can get off.' },
      { id: 'garden', name: 'Sculpture Garden', by: 'Five people who made her happen', x: 54.3, y: 69.9, r: 22, go: [56.6, 63.4, 338, 1], fly: { from: [[67, 58, 3.6], [59, 62, 2.4], [50, 65, 2.2]], at: [[54, 70, 1.4], [54, 70, 1.6], [54.5, 70, 1.6]] },
        text: 'Édouard de Laboulaye had the idea, in 1865. Bartholdi designed her, Eiffel worked out how to hold her up, and Pulitzer raised the money for the pedestal. Emma Lazarus wrote the poem about her that everyone knows, and it is on a plaque inside.' },
      { id: 'harbor', name: 'The view of Manhattan', short: 'Manhattan view', by: 'New York Harbor', x: 46, y: 103, r: 26, go: [45.5, 104.5, 45, 2], fly: { from: [[38, 97, 4], [48, 106, 9], [70, 124, 28]], at: [[2642, 2649, 60], [2642, 2649, 90], [2642, 2649, 120]], secs: 13 },
        text: 'The tallest tower is One World Trade Center. It is 1,776 feet high on purpose, for the year on her tablet. The four copper domes on the left are Ellis Island, where 12 million people came into the country. On the right is the Brooklyn Bridge, three years older than she is.' }
    ]
  };
})(window);
