/*
 * Idle Garage Tycoon's looks: outfits, pets and colours for the garage, tried on, bought and put on in the shop panel. See
 * ../../tycoon-looks.js, which fetches this file only for a player who may see them. Looks only: nothing here changes what the
 * garage earns. They are the items of ../../shop/catalog/gearhead.js (same id and
 * name), but for one marked `hid`. `draw` is what game.js setLooks hands on: M.person (worker), M.pet (pet), world.setTheme (theme), core.lookCar (car).
 */
(function () {
  'use strict';
  var GH = window.Gearhead; if (!GH || !GH.setLooks || !window.TycoonLooks) return;
  var LOOKS = [
    // ---- outfits
    { id: 'gh-worker-racing-jacket-set', slot: 'worker', name: 'Racing Jacket Set', desc: 'A blue race jacket with a white stripe, and a cap to match.', c: ['#1f6bff', '#ffffff'],
      draw: { shirt: 0x1f6bff, stripe: 0xffffff, sleeve: 0xffffff, pants: 0x23283f, hat: 0x1f6bff, badge: 0xffffff, boots: 0xf3efe6 } },
    { id: 'gh-worker-candy-pit-crew-suit', slot: 'worker', name: 'Candy Pit Crew Suit', desc: 'A pink and mint race suit with a helmet, visor up.', c: ['#ff5fa8', '#3fe0c0'],
      draw: { shirt: 0xff5fa8, stripe: 0x3fe0c0, sleeve: 0x3fe0c0, pants: 0xff5fa8, hat: 0xff5fa8, hatKind: 'helmet', boots: 0xffffff } },
    { id: 'gh-worker-neon-turbo-suit', slot: 'worker', name: 'Neon Turbo Suit', desc: 'A midnight suit with bright cyan lines that glow after dark and before it.', c: ['#1b2a5a', '#3de0d0'],
      draw: { shirt: 0x1b2a5a, stripe: 0x20f0e0, sleeve: 0x20f0e0, pants: 0x141c40, glow: 0x101a48, hat: 0x1b2a5a, hatKind: 'helmet', boots: 0x20f0e0 } },
    { id: 'gh-worker-golden-chief-mechanic', slot: 'worker', name: 'Golden Chief Mechanic', desc: 'A gold work suit, a red cape and a crown. You own the place.', c: ['#ffc93c', '#c0203c'],
      draw: { shirt: 0xffc93c, stripe: 0xffffff, sleeve: 0xffffff, pants: 0xd99a10, hat: 0xffc21f, hatKind: 'crown', cape: 0xd01f3c, boots: 0x7a2a22 } },
    { id: 'gh-worker-company-founder', slot: 'worker', name: 'Company Founder', desc: 'A violet jacket and a gold badge, like the ones from opening day.', c: ['#8a5cff', '#ffd21f'],
      draw: { shirt: 0x8a5cff, stripe: 0xffd21f, sleeve: 0xffd21f, pants: 0x2b2d42, hat: 0x8a5cff, badge: 0xffd21f } },
    // ---- pets
    { id: 'gh-pet-garage-cat', slot: 'pet', name: 'Garage Cat', desc: 'Orange stripes, white socks, naps on warm bonnets.', c: ['#ff9a3c', '#fff3e0'], draw: { c: 0xff9a3c, belly: 0xfff3e0, stripes: 0xd9661a, tip: 0xfff3e0, ear: 'point', tail: 'thin', size: 1.35 } },
    { id: 'gh-pet-spanner-pup', slot: 'pet', name: 'Spanner Pup', desc: 'Floppy ears and a nose for lost bolts.', c: ['#c98a4b', '#6b3f1d'], draw: { c: 0xc98a4b, belly: 0xfff0d8, tip: 0x6b3f1d, ear: 'flop', tail: 'thin', long: 0.26, size: 1.4 } },
    { id: 'gh-pet-turbo-fox', slot: 'pet', name: 'Turbo Fox', desc: 'Red, quick, with a big white-tipped tail.', c: ['#ff4a2f', '#ffffff'], draw: { c: 0xff4a2f, belly: 0xfff3e0, tip: 0xffffff, ear: 'point', tail: 'bushy', long: 0.3, size: 1.4 } },
    { id: 'gh-pet-chrome-robot-pup', slot: 'pet', name: 'Chrome Robot Pup', desc: 'Built from spare parts, with bright blue eyes.', c: ['#c8d6ea', '#20d0ff'], draw: { c: 0xc8d6ea, belly: 0x2f5bff, tip: 0x20d0ff, robot: true, tail: 'thin', long: 0.26, size: 1.45 } },
    { id: 'gh-pet-gear-hamster', slot: 'pet', name: 'Gear Hamster', desc: 'Small, round and happiest inside a wheel.', c: ['#e0a860', '#ffffff'], draw: { c: 0xe0a860, belly: 0xffffff, tip: 0xffffff, ear: 'round', tail: 'stub', long: 0.12, size: 1.35 } },
    // ---- a car: it only looks different. It drives like the best car you own (core.driveStats) and counts for nothing
    { id: 'gh-car-founder-car', slot: 'car', name: 'Founder Car', desc: 'Gold and black, with light strips and tail fins. It drives like the best car you own.', c: ['#14161d', '#ffc828'], draw: true },
    // ---- the garage's colours
    { id: 'gh-theme-checker-flag-garage', slot: 'theme', name: 'Checker Flag Garage', desc: 'White walls, a black roof and a checkered strip along the front.', c: ['#ffffff', '#15161f'],
      draw: { wall: 0xffffff, roof: 0x22242f, trim: 0xff3d4e, sign: '#15161f', ink: '#ffffff', band: 'check' } },
    { id: 'gh-theme-candy-garage', slot: 'theme', name: 'Candy Garage', desc: 'Pink and mint, with a striped awning over every bay.', c: ['#ffb8d8', '#2fd8c0'],
      draw: { wall: 0xffc4de, roof: 0xff5fa8, trim: 0x2fd8c0, sign: '#ff5fa8', ink: '#ffffff', band: 'awning' } },
    { id: 'gh-theme-neon-night-garage', slot: 'theme', name: 'Neon Night Garage', desc: 'Midnight walls lit by cyan and pink tubes.', c: ['#2a2550', '#00e5ff'],
      draw: { wall: 0x3a3272, roof: 0x1b1738, trim: 0x00e5ff, glow: 0xff3df0, sign: '#17142e', ink: '#00e5ff', band: 'neon' } },
    { id: 'gh-theme-ridge-finisher-garage', hid: 1, slot: 'theme', name: 'Ridge Finisher Garage', desc: 'Racing red and gold, with a gold cup on the roof.', c: ['#a3203f', '#ffc21f'],
      draw: { wall: 0xb8283f, roof: 0x5a1226, trim: 0xffc21f, sign: '#5a1226', ink: '#ffd21f', band: 'gold' } }
  ];
  TycoonLooks.register({
    game: 'gearhead', slots: [['worker', 'Outfits', 'shirt'], ['pet', 'Pets', 'paw'], ['theme', 'Garage colours', 'house'],
      ['car', 'Cars', 'car', { 'Wear': 'Bring it here', 'Take off': 'Put it away', 'Try on': 'Try it out', 'Trying on': 'Trying out', 'Wearing': 'Your car', 'Keep it on': 'Keep it' }]], looks: LOOKS,
    clear: ['#tStick,.tb,#hTL>*,#hTR>*,#pCash,#pAdW', '#obj,#goal,#guide,#pTxt,#speedo,#raceHud>*'],   // what the "Trying on" bar keeps off (tycoon-looks.js place)
    apply: function (w) { GH.setLooks({ worker: w.worker && w.worker.draw, pet: w.pet && w.pet.draw, theme: w.theme && w.theme.draw, car: !!w.car }); }
  });
  if (window.BackRoomLang) BackRoomLang.add({
    'Cars': 'Autos', 'Bring it here': 'Traerlo', 'Put it away': 'Guardarlo', 'Try it out': 'Probarlo', 'Trying out': 'Probando', 'Your car': 'Tu auto', 'Keep it': 'Quedármelo',
    'Founder Car': 'Auto del fundador', 'Gold and black, with light strips and tail fins. It drives like the best car you own.': 'Dorado y negro, con tiras de luz y aletas. Corre como el mejor auto que tienes.',
    'Outfits': 'Ropa', 'Pets': 'Mascotas', 'Garage colours': 'Colores del taller',
    'Racing Jacket Set': 'Chaqueta de carreras', 'A blue race jacket with a white stripe, and a cap to match.': 'Una chaqueta de carreras azul con franja blanca y una gorra a juego.',
    'Candy Pit Crew Suit': 'Mono de boxes caramelo', 'A pink and mint race suit with a helmet, visor up.': 'Un mono de carreras rosa y menta con casco y la visera levantada.',
    'Neon Turbo Suit': 'Mono Turbo neón', 'A midnight suit with bright cyan lines that glow after dark and before it.': 'Un mono azul medianoche con líneas cian que brillan de noche y de día.',
    'Golden Chief Mechanic': 'Jefe mecánico dorado', 'A gold work suit, a red cape and a crown. You own the place.': 'Un mono dorado, una capa roja y una corona. Aquí mandas tú.',
    'Company Founder': 'Fundador de la empresa', 'A violet jacket and a gold badge, like the ones from opening day.': 'Una chaqueta violeta y una insignia dorada, como las del día de la apertura.',
    'Garage Cat': 'Gato del taller', 'Orange stripes, white socks, naps on warm bonnets.': 'Rayas naranjas, calcetines blancos y siestas sobre capós calientes.',
    'Spanner Pup': 'Cachorro llave', 'Floppy ears and a nose for lost bolts.': 'Orejas caídas y buen olfato para los tornillos perdidos.',
    'Turbo Fox': 'Zorro Turbo', 'Red, quick, with a big white-tipped tail.': 'Rojo, rápido y con una gran cola de punta blanca.',
    'Chrome Robot Pup': 'Cachorro robot cromado', 'Built from spare parts, with bright blue eyes.': 'Hecho con piezas de repuesto y con ojos azules brillantes.',
    'Gear Hamster': 'Hámster engranaje', 'Small, round and happiest inside a wheel.': 'Pequeño, redondo y feliz dentro de una rueda.',
    'Checker Flag Garage': 'Taller de bandera a cuadros', 'White walls, a black roof and a checkered strip along the front.': 'Paredes blancas, techo negro y una franja a cuadros al frente.',
    'Candy Garage': 'Taller caramelo', 'Pink and mint, with a striped awning over every bay.': 'Rosa y menta, con un toldo a rayas sobre cada puesto.',
    'Neon Night Garage': 'Taller de noche neón', 'Midnight walls lit by cyan and pink tubes.': 'Paredes de medianoche iluminadas por tubos cian y rosa.',
    'Ridge Finisher Garage': 'Taller del Circuito Ridge', 'Racing red and gold, with a gold cup on the roof.': 'Rojo de carreras y oro, con una copa dorada en el techo.'
  });
})();
