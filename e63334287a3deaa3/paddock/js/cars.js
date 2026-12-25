/*
 * Full Paddock: every maker, model, class and number. Cars carry real
 * maker and model names, an owner decision (December 2026): names only, no logos, badges, real liveries, sponsors or
 * drivers. They are written here and nowhere else: change one and it changes everywhere (menus, races, results). The bodies are in shapes.js under the same id; how the numbers become driving is in core.js.
 *
 * The line above each car says where its figures came from: power, torque, weight, gears, wheelbase and top speed.
 * Weight is the published kerb weight plus 75 kg of driver. What makers don't publish is our estimate: centre of gravity,
 * downforce, brakes, roll stiffness, gear ratios and, unless noted, the redline and the weight split.
 *
 * A car: id (never change it: saves use it), mk maker, n model, y year, c class, price in credits (0: not sold),
 *   dt drive: FF front engine front drive, FR front/rear, MR middle/rear, RR rear/rear, AW all four (aw: share to the front)
 *   m kg with driver, f share of the weight on the front wheels, wb wheelbase, tk track, cg centre of gravity height
 *   hp at rp, nm at rt, red redline, gears, vmax km/h the gearing is cut for, v1 km/h in first, shift seconds a change
 *   pull launch grip, 1 if left out: set so 0-100 km/h, before QUICK, comes within half a second of the published time (fades out by 150 km/h)
 *   lag turbo spool seconds (0: none), bst share of the torque that waits for the turbo
 *   tyre grade 0..5 (TYRES below), cd drag area, dn downforce area [front, rear], br brake strength in g
 *   rs front share of the roll stiffness (more: safer, pushes wide), lsd 0..1, lock steering degrees, r wheel radius
 *   snd sound: { cyl, uneven 0..1, deep 0..1, rasp 0..1, whine 0..1, ev }
 *
 * Those are the real car's numbers, and what the menus and the ratings use. On a circuit every car is quicker than that:
 * QUICK, under the list, says by how much.
 */
(function (root) {
  'use strict';
  const MAKERS = {
    m1: { n: 'Toyota', from: 'Japan' }, m2: { n: 'Honda', from: 'Japan' }, m3: { n: 'Mazda', from: 'Japan' }, m4: { n: 'Subaru', from: 'Japan' }, m5: { n: 'Nissan', from: 'Japan' }, m6: { n: 'Tesla', from: 'United States' }, m7: { n: 'Chevrolet', from: 'United States' }, m8: { n: 'Dodge', from: 'United States' }, m9: { n: 'BMW', from: 'Germany' }, m10: { n: 'Porsche', from: 'Germany' }, m11: { n: 'Ferrari', from: 'Italy' }, m12: { n: 'Lamborghini', from: 'Italy' }, m13: { n: 'Tatuus', from: 'Italy' }, m14: { n: 'Jaguar', from: 'Britain' }, m15: { n: 'Lotus', from: 'Britain' }, m16: { n: 'Peugeot', from: 'France' }, m17: { n: 'Bugatti', from: 'France' }
  };
  const CLASSES = [
    { id: 'town', n: 'Town', about: 'Everyday cars. Small numbers, honest manners, and more fun than they look.' },
    { id: 'hot', n: 'Hot hatch & roadster', about: 'Light cars with just enough power. The best place to learn.' },
    { id: 'saloon', n: 'Saloon', about: 'Four doors, real pace, and a lot of weight to stop.' },
    { id: 'nineties', n: 'Nineties', about: 'Turbo coupes that wait, then don’t.' },
    { id: 'muscle', n: 'Muscle', about: 'Big engines and long bonnets. Be gentle with the throttle.' },
    { id: 'exotic', n: 'Exotic', about: 'Engines behind you and more grip than most roads need.' },
    { id: 'race', n: 'Race car', about: 'Slick tyres and wings. They want to be driven fast.' },
    { id: 'single', n: 'Single-seater', about: 'Open wheels, almost no weight, very late braking.' }
  ];
  const TYRES = [
    { n: 'Economy', mu: 0.96, peak: 9.0, C: 1.32 }, { n: 'Road', mu: 1.06, peak: 8.4, C: 1.36 }, { n: 'Sport', mu: 1.17, peak: 7.8, C: 1.40 },
    { n: 'Track day', mu: 1.29, peak: 7.2, C: 1.44 }, { n: 'Slick', mu: 1.46, peak: 6.4, C: 1.50 }, { n: 'Soft slick', mu: 1.62, peak: 5.8, C: 1.54 }
  ];
  const CARS = [
    // ---------------- Town
    // from https://www.auto-data.net/en/toyota-yaris-iii-facelift-2014-1.33-dual-vvt-i-99hp-24133
    { id: 'pim', mk: 'm1', n: 'Yaris 1.3', y: 2016, c: 'town', price: 0, dt: 'FF', m: 1115, f: 0.62, wb: 2.51, tk: 1.48, cg: 0.54, hp: 98, rp: 6000, nm: 125, rt: 4000, red: 6500, gears: 6, vmax: 178, v1: 48, shift: 0.30, tyre: 0, cd: 0.66, dn: [0, 0], br: 0.98, rs: 0.62, lsd: 0.05, lock: 36, r: 0.30, snd: { cyl: 4, uneven: 0.1, deep: 0.25, rasp: 0.2 }, paint: '#d9e2e8', about: 'The sensible little hatchback half the world learned to drive in. Slow, light and impossible to dislike.' },
    // from https://www.auto-data.net/en/toyota-corolla-xii-e210-usa-2.0-169hp-37865 (top speed not published there: ours)
    { id: 'marlo', mk: 'm1', n: 'Corolla 2.0 SE', y: 2020, c: 'town', price: 9500, dt: 'FF', m: 1461, f: 0.60, wb: 2.70, tk: 1.54, cg: 0.55, hp: 169, rp: 6600, nm: 205, rt: 4400, red: 6700, gears: 6, vmax: 212, v1: 52, shift: 0.26, tyre: 1, cd: 0.68, dn: [0, 0], br: 1.0, rs: 0.62, lsd: 0.05, lock: 36, r: 0.33, snd: { cyl: 4, uneven: 0.1, deep: 0.35, rasp: 0.15 }, paint: '#8d2f33', about: 'A family saloon that starts every morning. Push it and the front tyres tell you first.' },
    // from https://www.evspecifications.com/en/model/6d235e (both motors added up; other sources say less)
    { id: 'sola', mk: 'm6', n: 'Model 3 Long Range', y: 2019, c: 'town', price: 24000, dt: 'AW', aw: 0.45, m: 1922, f: 0.48, wb: 2.875, tk: 1.60, cg: 0.45, hp: 425, rp: 9000, nm: 545, rt: 1000, red: 16500, gears: 1, vmax: 233, v1: 233, shift: 0, tyre: 1, cd: 0.52, dn: [0, 0], br: 1.0, rs: 0.58, lsd: 0.2, lock: 36, r: 0.35, snd: { ev: 1, cyl: 6 }, paint: '#e8ecef', about: 'The electric family car. All its shove from the first metre, no gears, and nearly two tonnes to slow down.' },
    // ---------------- Hot hatch & roadster
    // from https://type-r-owners.co.uk/ep3.html (weight from a search summary)
    { id: 'pimr', mk: 'm2', n: 'Civic Type R', y: 2001, c: 'hot', price: 17500, dt: 'FF', m: 1265, f: 0.62, wb: 2.57, tk: 1.54, cg: 0.50, hp: 212, rp: 8000, nm: 202, rt: 7000, red: 8400, gears: 6, vmax: 238, v1: 58, shift: 0.22, tyre: 2, cd: 0.67, dn: [0.02, 0.10], br: 1.08, rs: 0.52, lsd: 0.5, lock: 35, r: 0.315, snd: { cyl: 4, uneven: 0.05, deep: 0.25, rasp: 0.55 }, paint: '#f2f2ee', about: 'A tall little hatch with a race engine’s appetite. Revs to eight thousand and turns in on its toes; lift off and the tail helps.' },
    // from https://www.auto-data.net/en/peugeot-205-i-20a-c-facelift-1987-3-door-1.9-gti-130hp-5662 (torque: 164 Nm in two others, 175 here)
    { id: 'ciel', mk: 'm16', n: '205 GTI 1.9', y: 1991, c: 'hot', price: 12500, dt: 'FF', m: 955, f: 0.63, wb: 2.42, tk: 1.42, cg: 0.50, hp: 128, rp: 6000, nm: 164, rt: 4750, red: 6600, gears: 5, vmax: 208, v1: 54, shift: 0.26, tyre: 1, cd: 0.62, dn: [0, 0.03], br: 1.02, rs: 0.48, lsd: 0.15, lock: 36, r: 0.29, snd: { cyl: 4, uneven: 0.12, deep: 0.2, rasp: 0.5 }, paint: '#c81e2a', about: 'Boxy, French and barely heavier than its driver’s excuses. Lifts a back wheel when it is happy.' },
    // from https://www.carspecs.us/cars/1996/mazda/mx-5-miata
    { id: 'wren', mk: 'm3', n: 'MX-5 1.8', y: 1996, c: 'hot', price: 15000, dt: 'FR', m: 1115, f: 0.51, wb: 2.266, tk: 1.42, cg: 0.45, hp: 133, rp: 6500, nm: 155, rt: 5500, red: 7000, gears: 5, vmax: 200, v1: 52, shift: 0.24, tyre: 1, cd: 0.62, dn: [0, 0], br: 1.04, rs: 0.55, lsd: 0.45, lock: 38, r: 0.295, snd: { cyl: 4, uneven: 0.1, deep: 0.3, rasp: 0.4 }, paint: '#1f5b43', about: 'A little open two-seater, balanced like a pencil on a finger. Teaches you everything, politely.' },
    // ---------------- Saloon
    // from https://www.auto-data.net/en/bmw-m3-g80-competition-3.0-510hp-steptronic-41302 (held to 250 km/h, like the real one)
    { id: 'k4', mk: 'm9', n: 'M3 Competition', y: 2021, c: 'saloon', price: 46000, dt: 'FR', m: 1805, f: 0.52, wb: 2.857, tk: 1.62, cg: 0.50, hp: 503, rp: 6250, nm: 650, rt: 4000, red: 7200, gears: 8, vmax: 250, v1: 62, shift: 0.12, pull: 1.4, lag: 0.35, bst: 0.35, tyre: 2, cd: 0.70, dn: [0.02, 0.08], br: 1.12, rs: 0.57, lsd: 0.6, lock: 36, r: 0.345, snd: { cyl: 6, uneven: 0.05, deep: 0.4, rasp: 0.55 }, paint: '#2b4f9e', about: 'The German sports saloon: rear-wheel drive, six cylinders, twin turbos, room for the shopping.' },
    // from https://221616.com/catalog/subaru/imprezawrx/200008_200211/4502729 (top speed: ours)
    { id: 'raijin', mk: 'm4', n: 'Impreza WRX STI', y: 2001, c: 'saloon', price: 34000, dt: 'AW', aw: 0.42, m: 1505, f: 0.59, wb: 2.525, tk: 1.54, cg: 0.49, hp: 276, rp: 6400, nm: 373, rt: 4000, red: 7400, gears: 6, vmax: 250, v1: 54, shift: 0.18, lag: 0.6, bst: 0.5, tyre: 2, cd: 0.72, dn: [0.06, 0.20], br: 1.12, rs: 0.50, lsd: 0.75, lock: 36, r: 0.32, snd: { cyl: 4, uneven: 0.75, deep: 0.45, rasp: 0.4 }, paint: '#1d56c4', about: 'A rally car with four doors and number plates. Grips in the rain when nothing else will.' },
    // from https://www.ultimatespecs.com/car-specs/Tesla/108327/Tesla-Model-S-P100D.html (power is disputed: 605 to 762)
    { id: 'volt', mk: 'm6', n: 'Model S P100D', y: 2017, c: 'saloon', price: 62000, dt: 'AW', aw: 0.42, m: 2295, f: 0.48, wb: 2.96, tk: 1.68, cg: 0.44, hp: 690, rp: 9500, nm: 967, rt: 1000, red: 18600, gears: 1, vmax: 250, v1: 250, shift: 0, tyre: 2, cd: 0.54, dn: [0.02, 0.08], br: 1.14, rs: 0.56, lsd: 0.5, lock: 36, r: 0.355, snd: { ev: 1, cyl: 6 }, paint: '#3c4249', about: 'Silent, heavy and quicker to a hundred than most of the Exotic class. Corners are where it pays the bill.' },
    // ---------------- Nineties
    // from https://www.auto-data.net/en/toyota-supra-iv-a80-3.0i-24v-t-turbo-330hp-3454 (wheelbase, redline: supercars.net)
    { id: 'kitsune', mk: 'm1', n: 'Supra Turbo', y: 1994, c: 'nineties', price: 28000, dt: 'FR', m: 1645, f: 0.53, wb: 2.55, tk: 1.52, cg: 0.47, hp: 325, rp: 5600, nm: 440, rt: 4800, red: 6800, gears: 6, vmax: 252, v1: 60, shift: 0.24, pull: 1.3, lag: 0.95, bst: 0.55, tyre: 2, cd: 0.66, dn: [0.02, 0.12], br: 1.08, rs: 0.56, lsd: 0.55, lock: 38, r: 0.32, snd: { cyl: 6, uneven: 0.04, deep: 0.45, rasp: 0.35 }, paint: '#e88a1a', about: 'A straight-six coupe whose two turbos wake up one after the other. Nothing, nothing, something, everything.' },
    // from https://www.auto-data.net/en/nissan-skyline-gt-r-x-r34-2.6-i-24v-turbo-4wd-280hp-360
    { id: 'godai', mk: 'm5', n: 'Skyline GT-R V-Spec', y: 1999, c: 'nineties', price: 38000, dt: 'AW', aw: 0.28, m: 1635, f: 0.55, wb: 2.67, tk: 1.52, cg: 0.48, hp: 276, rp: 6800, nm: 392, rt: 4400, red: 8000, gears: 6, vmax: 250, v1: 56, shift: 0.22, lag: 0.5, bst: 0.45, tyre: 2, cd: 0.70, dn: [0.04, 0.16], br: 1.12, rs: 0.50, lsd: 0.7, lock: 37, r: 0.325, snd: { cyl: 6, uneven: 0.05, deep: 0.35, rasp: 0.55 }, paint: '#5b6270', about: 'Square shoulders, two turbos and four driven wheels. The poster on the bedroom wall.' },
    // from https://www.supercars.net/blog/?p=209257
    { id: 'senko', mk: 'm3', n: 'RX-7', y: 1993, c: 'nineties', price: 26000, dt: 'FR', m: 1346, f: 0.50, wb: 2.426, tk: 1.47, cg: 0.44, hp: 255, rp: 6500, nm: 294, rt: 5000, red: 8000, gears: 5, vmax: 252, v1: 60, shift: 0.24, pull: 1.25, lag: 0.55, bst: 0.42, tyre: 2, cd: 0.60, dn: [0.02, 0.06], br: 1.08, rs: 0.56, lsd: 0.6, lock: 38, r: 0.315, snd: { cyl: 3, uneven: 0.0, deep: 0.15, rasp: 0.8 }, paint: '#f3c51d', about: 'A smooth, singing engine pushed far back in a very light coupe. Beautifully balanced, briefly forgiving.' },
    // ---------------- Muscle
    // from https://www.supercars.net/blog/1969-chevrolet-camaro-zl1-copo-9560/ (430 is the maker’s rating; the page puts the real figure at 500)
    { id: 'marsh', mk: 'm7', n: 'Camaro ZL1 427', y: 1969, c: 'muscle', price: 32000, dt: 'FR', m: 1573, f: 0.56, wb: 2.743, tk: 1.52, cg: 0.54, hp: 430, rp: 5200, nm: 610, rt: 4400, red: 6200, gears: 4, vmax: 233, v1: 78, shift: 0.34, pull: 1.1, tyre: 1, cd: 0.82, dn: [0, 0], br: 0.92, rs: 0.58, lsd: 0.4, lock: 38, r: 0.345, snd: { cyl: 8, uneven: 0.65, deep: 0.9, rasp: 0.25 }, paint: '#c2541b', about: 'Seven litres, drum-like brakes and a bonnet you could land on. Brake early. Earlier.' },
    // from https://www.auto-data.net/en/chevrolet-camaro-vi-facelift-2018-zl1-6.2-v8-660hp-automatic-35711
    { id: 'marsh2', mk: 'm7', n: 'Camaro ZL1', y: 2021, c: 'muscle', price: 52000, dt: 'FR', m: 1864, f: 0.54, wb: 2.81, tk: 1.64, cg: 0.51, hp: 650, rp: 6400, nm: 881, rt: 3600, red: 7000, gears: 10, vmax: 318, v1: 64, shift: 0.12, pull: 1.45, tyre: 2, cd: 0.80, dn: [0.05, 0.14], br: 1.12, rs: 0.57, lsd: 0.6, lock: 36, r: 0.36, snd: { cyl: 8, uneven: 0.6, deep: 0.8, rasp: 0.4, whine: 0.7 }, paint: '#e8b90f', about: 'The old name with a supercharger on top. It would rather be going sideways; that part is up to you.' },
    // from https://en.wikipedia.org/wiki/Dodge_Ram_SRT-10
    { id: 'ranch', mk: 'm8', n: 'Ram SRT-10', y: 2004, c: 'muscle', price: 27000, dt: 'FR', m: 2402, f: 0.58, wb: 3.061, tk: 1.70, cg: 0.66, hp: 500, rp: 5600, nm: 712, rt: 4200, red: 6200, gears: 6, vmax: 250, v1: 66, shift: 0.26, pull: 1.18, tyre: 2, cd: 1.08, dn: [0, 0.02], br: 0.98, rs: 0.62, lsd: 0.4, lock: 37, r: 0.38, snd: { cyl: 10, uneven: 0.35, deep: 0.85, rasp: 0.35 }, paint: '#a8181f', about: 'A pickup truck with a supercar’s engine. Nobody asked for it, and everyone wanted one.' },
    // ---------------- Exotic
    // from https://sbraceengineering.co.uk/ferrari-specialists/ferrari-models-2010-to-2019/ferrari-458-speciale/
    { id: 'v8', mk: 'm11', n: '458 Speciale', y: 2014, c: 'exotic', price: 120000, dt: 'MR', m: 1470, f: 0.42, wb: 2.65, tk: 1.64, cg: 0.42, hp: 597, rp: 9000, nm: 540, rt: 6000, red: 9100, gears: 7, vmax: 328, v1: 72, shift: 0.06, pull: 1.45, tyre: 3, cd: 0.68, dn: [0.20, 0.36], br: 1.24, rs: 0.60, lsd: 0.7, lock: 34, r: 0.345, snd: { cyl: 8, uneven: 0.0, deep: 0.15, rasp: 0.95 }, paint: '#c70f1b', about: 'The red Italian one. The engine sits behind your ears and screams to nine thousand.' },
    // from https://www.auto-data.net/en/porsche-911-991-ii-gt3-4.0-500hp-pdk-29522
    { id: 'heck', mk: 'm10', n: '911 GT3', y: 2018, c: 'exotic', price: 98000, dt: 'RR', m: 1505, f: 0.39, wb: 2.457, tk: 1.58, cg: 0.45, hp: 493, rp: 8250, nm: 460, rt: 6000, red: 9000, gears: 7, vmax: 318, v1: 70, shift: 0.07, pull: 1.3, tyre: 3, cd: 0.68, dn: [0.12, 0.34], br: 1.26, rs: 0.66, lsd: 0.6, lock: 35, r: 0.35, snd: { cyl: 6, uneven: 0.3, deep: 0.35, rasp: 0.85 }, paint: '#7f8a93', about: 'The engine hangs out behind the back wheels. Brake in a straight line, wait, then use all of it.' },
    // from https://www.auto-data.net/en/compare&carId1=30149&carId2=&carId3= (1,382 kg there is dry; ours adds fluids; top speed: ours)
    { id: 'toro', mk: 'm12', n: 'Huracán Performante', y: 2018, c: 'exotic', price: 135000, dt: 'AW', aw: 0.32, m: 1595, f: 0.43, wb: 2.62, tk: 1.67, cg: 0.42, hp: 631, rp: 8000, nm: 600, rt: 6500, red: 8600, gears: 7, vmax: 325, v1: 74, shift: 0.06, tyre: 3, cd: 0.72, dn: [0.22, 0.40], br: 1.24, rs: 0.55, lsd: 0.65, lock: 34, r: 0.35, snd: { cyl: 10, uneven: 0.1, deep: 0.3, rasp: 0.9 }, paint: '#8fc31f', about: 'All angles, ten cylinders and four driven wheels. Louder than it is wide, and it is very wide.' },
    // from https://www.auto-data.net/en/jaguar-e-type-4.2-series-1-265hp-152
    { id: 'heir', mk: 'm14', n: 'E-Type 4.2', y: 1964, c: 'exotic', price: 88000, dt: 'FR', m: 1218, f: 0.51, wb: 2.438, tk: 1.38, cg: 0.47, hp: 265, rp: 5400, nm: 384, rt: 4000, red: 5600, gears: 4, vmax: 242, v1: 80, shift: 0.30, pull: 0.8, tyre: 1, cd: 0.60, dn: [0, 0], br: 0.94, rs: 0.54, lsd: 0.4, lock: 38, r: 0.33, snd: { cyl: 6, uneven: 0.08, deep: 0.55, rasp: 0.5 }, paint: '#9fb4bd', about: 'A sixties grand tourer on skinny tyres. Slides early, slides slowly, looks wonderful doing it.' },
    // from https://bugattirevue.com/revue56/chiron-specs-uk.pdf
    { id: 'nuage', mk: 'm17', n: 'Chiron', y: 2017, c: 'exotic', price: 320000, dt: 'AW', aw: 0.36, m: 2070, f: 0.43, wb: 2.711, tk: 1.70, cg: 0.40, hp: 1479, rp: 6700, nm: 1600, rt: 4000, red: 7100, gears: 7, vmax: 420, v1: 92, shift: 0.05, pull: 1.32, lag: 0.35, bst: 0.4, tyre: 3, cd: 0.70, dn: [0.40, 0.70], br: 1.30, rs: 0.57, lsd: 0.8, lock: 32, r: 0.355, snd: { cyl: 8, uneven: 0.05, deep: 0.45, rasp: 0.75, whine: 0.35 }, paint: '#1c2f5c', about: 'The hypercar. Sixteen cylinders, four turbos and close to fifteen hundred horsepower, in two tonnes of car. Everything arrives early.' },
    // ---------------- Race car
    // from https://www.wsr-racing.com/cars (power), en.wikipedia.org/wiki/Next_Generation_Touring_Car (class rules; torque, speeds: ours)
    { id: 'tour', mk: 'm9', n: '330i Race Car', y: 2019, c: 'race', price: 95000, dt: 'FR', m: 1300, f: 0.52, wb: 2.851, tk: 1.68, cg: 0.42, hp: 350, rp: 7000, nm: 430, rt: 5000, red: 7600, gears: 6, vmax: 262, v1: 84, shift: 0.06, tyre: 4, cd: 0.78, dn: [0.42, 0.62], br: 1.42, rs: 0.56, lsd: 0.7, lock: 30, r: 0.335, snd: { cyl: 4, uneven: 0.1, deep: 0.35, rasp: 0.7, whine: 0.5 }, race: true, paint: '#f4f4f0', about: 'A family saloon with everything comfortable thrown out. Close racing, big kerbs.' },
    // from https://www.simracing.wiki/Ferrari_488_GT3_Evo_2020_(iRacing) (a weak source; organisers trim the real power race by race)
    { id: 'gt', mk: 'm11', n: '488 GT3 Evo', y: 2020, c: 'race', price: 210000, dt: 'MR', m: 1340, f: 0.43, wb: 2.71, tk: 1.72, cg: 0.38, hp: 590, rp: 7000, nm: 600, rt: 6000, red: 8000, gears: 6, vmax: 292, v1: 98, shift: 0.05, tyre: 4, cd: 0.94, dn: [1.05, 1.55], br: 1.55, rs: 0.58, lsd: 0.8, lock: 28, r: 0.35, snd: { cyl: 8, uneven: 0.0, deep: 0.3, rasp: 0.9, whine: 0.5 }, race: true, paint: '#c70f1b', about: 'A grand touring racer: slicks, a big wing, and brakes that will surprise you every time.' },
    // from https://en.wikipedia.org/wiki/Next_Gen_(NASCAR) (torque from a search summary; revs, top speed: ours)
    { id: 'stock', mk: 'm7', n: 'Camaro Stock Car', y: 2022, c: 'race', price: 160000, dt: 'FR', m: 1542, f: 0.51, wb: 2.794, tk: 1.62, cg: 0.42, hp: 670, rp: 8600, nm: 719, rt: 6400, red: 9200, gears: 5, vmax: 325, v1: 128, shift: 0.16, tyre: 4, cd: 0.92, dn: [0.42, 0.70], br: 1.20, rs: 0.62, lsd: 1, lock: 26, r: 0.355, snd: { cyl: 8, uneven: 0.45, deep: 0.8, rasp: 0.6 }, race: true, paint: '#f0b51c', about: 'The stock car: a tube frame, a V8 and a steel-hard body. Built to run inches from a wall at 300.' },
    // from https://media.toyota.co.uk/toyota-gazoo-racing-introduces-the-gr010-hybrid-hypercar/ (torque, wheelbase: ours)
    { id: 'proto', mk: 'm1', n: 'GR010 Hybrid', y: 2021, c: 'race', price: 380000, dt: 'AW', aw: 0.2, m: 1120, f: 0.47, wb: 3.05, tk: 1.68, cg: 0.32, hp: 671, rp: 8000, nm: 720, rt: 5500, red: 8600, gears: 7, vmax: 335, v1: 112, shift: 0.04, tyre: 4, cd: 0.88, dn: [1.75, 2.15], br: 1.75, rs: 0.58, lsd: 0.8, lock: 26, r: 0.35, snd: { cyl: 6, uneven: 0.2, deep: 0.35, rasp: 0.75, whine: 0.6 }, race: true, paint: '#0f6fc6', about: 'Built for one race that lasts a day and a night. Low, wide, and planted at speed.' },
    // ---------------- Single-seater
    // from https://www.hitechgp.co.uk/british-f4, fiaformula4.com/technical (weight)
    { id: 'junior', mk: 'm13', n: 'T-421', y: 2022, c: 'single', price: 60000, dt: 'MR', m: 605, f: 0.45, wb: 2.8, tk: 1.52, cg: 0.32, hp: 175, rp: 5500, nm: 270, rt: 4000, red: 6300, gears: 6, vmax: 248, v1: 84, shift: 0.06, tyre: 4, cd: 0.60, dn: [0.80, 1.05], br: 1.5, rs: 0.56, lsd: 0.5, lock: 26, r: 0.29, snd: { cyl: 4, uneven: 0.1, deep: 0.3, rasp: 0.6, whine: 0.3 }, race: true, paint: '#f4f4f0', about: 'Every racing driver’s first proper racing car. Little power, so never waste any.' },
    // from https://en.wikipedia.org/wiki/Lotus_49, lotuscars.com (power; torque, top speed: ours)
    { id: 'cigar', mk: 'm15', n: '49', y: 1967, c: 'single', price: 74000, dt: 'MR', m: 585, f: 0.42, wb: 2.413, tk: 1.50, cg: 0.36, hp: 400, rp: 9000, nm: 335, rt: 7000, red: 9600, gears: 5, vmax: 280, v1: 98, shift: 0.18, tyre: 3, cd: 0.52, dn: [0, 0], br: 1.25, rs: 0.56, lsd: 0.6, lock: 32, r: 0.33, snd: { cyl: 8, uneven: 0.0, deep: 0.3, rasp: 0.9 }, race: true, paint: '#1c4a38', about: 'A cigar with an engine tied on. No wings, no belts to speak of, four-wheel drifts at 200.' },
    // from https://en.wikipedia.org/wiki/Ferrari_SF-24 (weight; power has never been published, 1,000 is the usual guess)
    { id: 'gp', mk: 'm11', n: 'SF-24', y: 2024, c: 'single', price: 650000, dt: 'MR', m: 800, f: 0.46, wb: 3.55, tk: 1.62, cg: 0.28, hp: 1000, rp: 11000, nm: 720, rt: 8500, red: 12000, gears: 8, vmax: 338, v1: 104, shift: 0.03, pull: 1.22, tyre: 5, cd: 1.12, dn: [2.15, 2.70], br: 2.3, rs: 0.58, lsd: 0.8, lock: 22, r: 0.36, snd: { cyl: 6, uneven: 0.0, deep: 0.25, rasp: 1.0, whine: 0.6 }, race: true, paint: '#c70f1b', about: 'The fastest thing here. The quicker you go, the harder it holds the road, so slow down and it lets go.' }
  ];
  /* How much quicker than the real thing each car is on a circuit: [engine, grip, air], 1 being the real car. In order of rating:
   * the slowest gain most, the fastest least, so everything is good fun and the order of the cars never changes. FP.spec in core.js puts it on
   * the car, for the player, rivals, licences and online alike; ratings, prices and event caps still come from the real
   * numbers. The numbers fall down the list but for marsh2, nuage, stock and gt, set so the order to 100 km/h holds as well.
   * air (1 if left out) is how hard the air holds it back: small touches that keep the order on the Copperhead oval, where only top speed counts.
   * Run tests/speed-check.js, core-check.js and licence-check.js after a change. */
  const QUICK = {
    pim: [1.57, 1.246], marlo: [1.45, 1.221], wren: [1.45, 1.220, 1.01], ciel: [1.43, 1.217, 0.97], heir: [1.34, 1.192, 1.06], marsh: [1.32, 1.188, 1.01], sola: [1.30, 1.182, 1.04],
    pimr: [1.29, 1.178], senko: [1.27, 1.173], ranch: [1.27, 1.173], kitsune: [1.26, 1.171, 1.01], godai: [1.26, 1.170, 1.01], raijin: [1.26, 1.168, 1.01], k4: [1.24, 1.161, 0.99],
    marsh2: [1.20, 1.150], volt: [1.22, 1.152, 0.97], heck: [1.19, 1.131], cigar: [1.18, 1.128], v8: [1.18, 1.125], toro: [1.18, 1.119, 1.06], nuage: [1.23, 1.090, 1.30],
    tour: [1.15, 1.103], stock: [1.15, 1.105], junior: [1.11, 1.087, 0.87], gt: [1.13, 1.087], proto: [1.10, 1.080, 0.93], gp: [1.10, 1.080]
  };
  const by = {}; for (const c of CARS) by[c.id] = c;
  const FP = root.FP = root.FP || {};
  Object.assign(FP, { MAKERS, CLASSES, TYRES, CARS, QUICK, carOf: (id) => by[id] || CARS[0], hasCar: (id) => !!by[id], fullName: (c) => MAKERS[c.mk].n + ' ' + c.n });
  if (typeof module !== 'undefined') module.exports = FP;
})(typeof window !== 'undefined' ? window : globalThis);
