/*
 * Idle Woodshop Tycoon's looks: outfits, pets and paint for the camp, tried on, bought and put on in the shop panel. See
 * ../../tycoon-looks.js, which fetches this file only for a player who may see them. Looks only: nothing here changes what the
 * camp earns. The ones with a price are the items of ../../shop/catalog/heartwood.js (same id and name); the ones with `earn`
 * are never sold. `draw` is what world.js setLooks hands to models.js: person (worker), pet (pet) or the buildings'
 * colours (theme).
 */
(function () {
  'use strict';
  var W = window.Heartwood && window.Heartwood.world; if (!W || !window.TycoonLooks) return;
  function lodge(core) { return core.padLv('lodge'); }
  var LOOKS = [
    // ---- outfits
    { id: 'hw-worker-green-overalls', slot: 'worker', name: 'Green Overalls', desc: 'Green dungarees over a yellow shirt, with a straw hat.', c: ['#2fa84f', '#ffd76a'],
      draw: { shirt: '#ffd23f', stripe: '#d99a1a', pants: '#2fa84f', bib: '#2fa84f', hat: '#f2cf7a', cuff: '#c0392b', hatKind: 'ranger', beard: '', boots: '#7a4a24' } },
    { id: 'hw-worker-forest-ranger-outfit', slot: 'worker', name: 'Forest Ranger Outfit', desc: 'A wide hat, a pressed khaki shirt and a gold badge.', c: ['#5f7a3a', '#e8d29a'],
      draw: { shirt: '#e0c78a', plaid: false, pants: '#4f6b33', hat: '#5f7a3a', cuff: '#ffd23f', hatKind: 'ranger', beard: '#7a4524', badge: '#ffd23f', pack: '#4f6b33', boots: '#4a2f1a' } },
    { id: 'hw-worker-moonlit-woodsman', slot: 'worker', name: 'Moonlit Woodsman', desc: 'A midnight cloak that glows softly, clasped with a moon.', c: ['#2b2f7a', '#a9c4ff'],
      draw: { shirt: '#4a5bd0', plaid: false, pants: '#23265c', hat: '#5f7bff', cuff: '#dbe6ff', beard: '#dfe6f5', hair: '#dfe6f5', cape: '#3a45b8', badge: '#eaf2ff', glow: '#1a2478', pack: '#23265c', boots: '#161838' } },
    { id: 'hw-worker-golden-timber-master', slot: 'worker', name: 'Golden Timber Master', desc: 'A crown of gold, a golden coat and a red cape.', c: ['#ffc93c', '#c0392b'],
      draw: { shirt: '#ffc93c', plaid: false, pants: '#7a2a22', hat: '#ffd23f', hatKind: 'crown', beard: '#5a3a10', cape: '#d8322f', badge: '#ffffff', glow: '#5a3c00', pack: '#7a2a22', boots: '#ffc93c' } },
    { id: 'hw-worker-camp-founder', slot: 'worker', name: 'Camp Founder', desc: 'A violet Legacy shirt and hat, for someone who started over and came back bigger.', c: ['#8a5cff', '#ffffff'],
      earn: { txt: 'Start a new camp with Legacy.', done: function (c) { return c.S.prestiges > 0; } },
      draw: { shirt: '#8a5cff', stripe: '#4a2fb0', pants: '#2b2d42', hat: '#8a5cff', cuff: '#ffd23f', hatKind: 'ranger', beard: '#7a4524', badge: '#ffd23f' } },
    // ---- pets
    { id: 'hw-pet-woodland-beaver', slot: 'pet', name: 'Woodland Beaver', desc: 'Buck teeth, a flat tail and strong opinions about trees.', c: ['#8a5a32', '#e2b98a'], draw: { c: '#8a5a32', belly: '#e2b98a', ear: 'round', tail: 'flat', tip: '#4a2f1c', teeth: true, size: 1.35 } },
    { id: 'hw-pet-pine-fox', slot: 'pet', name: 'Pine Fox', desc: 'Orange, quick, with a white-tipped tail.', c: ['#ff7a2f', '#fff3e0'], draw: { c: '#ff7a2f', belly: '#fff3e0', ear: 'point', tail: 'bushy', tip: '#ffffff', long: 0.28, size: 1.35 } },
    { id: 'hw-pet-moonlight-wolf-pup', slot: 'pet', name: 'Moonlight Wolf Pup', desc: 'Silver-blue fur that glows a little.', c: ['#7d9bff', '#e6eeff'], draw: { c: '#7d9bff', belly: '#eef4ff', ear: 'point', tail: 'bushy', tip: '#ffffff', long: 0.32, glow: '#22308a', size: 1.5 } },
    { id: 'hw-pet-golden-antler-stag', slot: 'pet', name: 'Golden Antler Stag', desc: 'A proud stag with antlers of gold.', c: ['#a8683a', '#ffc93c'], draw: { c: '#a8683a', belly: '#f3dcb8', ear: 'round', tail: 'stub', antlers: '#ffc93c', long: 0.62, size: 1.45 } },
    { id: 'hw-pet-little-squirrel', slot: 'pet', name: 'Little Squirrel', desc: 'It moved in when the woods got big enough.', c: ['#d9663a', '#ffe3c2'],
      earn: { txt: 'Open the Giant Redwoods.', done: function (c) { return c.padDone('redwoods'); } }, draw: { c: '#d9663a', belly: '#ffe3c2', ear: 'point', tail: 'curl', size: 1.15 } },
    // ---- the camp's buildings
    { id: 'hw-theme-autumn-grove', slot: 'theme', name: 'Autumn Grove', desc: 'Burnt orange, plum and gold for every building.', c: ['#d9622b', '#7a2f4a'],
      draw: { wall1: '#d9622b', roof1: '#7a2f4a', door1: '#5a2036', wall2: '#e0a030', roof2: '#a8372c', door2: '#7a4a14', trim: '#fff0d6', van: '#c9463a', vanTrim: '#7a2f4a', cab: '#e0a030', stripe: '#d9622b', stripe2: '#a8372c', wood: '#8b4a2a', panel: '#e0a030', sign: '#ffcf6a' } },
    { id: 'hw-theme-snowy-lodge', slot: 'theme', name: 'Snowy Lodge', desc: 'Log-brown walls under thick white snow.', c: ['#8a5a38', '#ffffff'],
      draw: { wall1: '#8a5a38', roof1: '#3f6d8f', door1: '#4a2c1a', wall2: '#6d7f96', roof2: '#3f6d8f', door2: '#33445a', trim: '#eaf6ff', van: '#4f8fc0', vanTrim: '#eaf6ff', cab: '#33658a', stripe: '#6fb4e0', stripe2: '#6fb4e0', wood: '#8a5a38', panel: '#4f8fc0', sign: '#ffffff', snow: '#ffffff' } },
    { id: 'hw-theme-starlit-treehouse', slot: 'theme', name: 'Starlit Treehouse', desc: 'Violet walls, midnight roofs and strings of warm lights.', c: ['#6a4fc8', '#ffe28a'],
      draw: { wall1: '#6a4fc8', roof1: '#2b2f7a', door1: '#ffcf6a', wall2: '#4a5bd0', roof2: '#3a2878', door2: '#ffcf6a', trim: '#c9b6ff', van: '#5a43b0', vanTrim: '#2b2f7a', cab: '#8a6cf0', stripe: '#8a6cf0', stripe2: '#8a6cf0', wood: '#3a2878', panel: '#8a6cf0', sign: '#ffe28a', lamp: '#ffe28a' } },
    { id: 'hw-theme-lodge-keeper', slot: 'theme', name: 'Lodge Keeper', desc: 'Log walls and green roofs, to match the Great Lodge.', c: ['#a8632e', '#2f8f5b'],
      earn: { txt: 'Build 3 floors of the Great Lodge.', done: function (c) { return lodge(c) >= 3; } },
      draw: { wall1: '#a8632e', roof1: '#2f8f5b', door1: '#5a3216', wall2: '#b9743a', roof2: '#2f8f5b', door2: '#5a3216', trim: '#fff3d6', van: '#2f8f5b', vanTrim: '#a8632e', cab: '#b9743a', stripe: '#2f8f5b', stripe2: '#2f8f5b', wood: '#a8632e', panel: '#2f8f5b', sign: '#ffe89a', lamp: '#ffe89a' } }
  ];
  TycoonLooks.register({
    game: 'heartwood', slots: [['worker', 'Outfits', 'shirt'], ['pet', 'Pets', 'paw'], ['theme', 'Camp colours', 'house']], looks: LOOKS,
    clear: ['#hTL>*,#hTR>*,#hAds>*,#getCash,#buyNow', '#goal,#keys'],   // what the "Trying on" bar keeps off (tycoon-looks.js place)
    apply: function (w) { W.setLooks({ worker: w.worker && w.worker.draw, pet: w.pet && w.pet.draw, theme: w.theme && w.theme.draw }); }
  });
  if (window.BackRoomLang) BackRoomLang.add({
    'Outfits': 'Ropa', 'Pets': 'Mascotas', 'Camp colours': 'Colores del campamento',
    'Green Overalls': 'Overol verde', 'Green dungarees over a yellow shirt, with a straw hat.': 'Un overol verde sobre una camisa amarilla, con sombrero de paja.',
    'Forest Ranger Outfit': 'Guardabosques', 'A wide hat, a pressed khaki shirt and a gold badge.': 'Un sombrero ancho, una camisa caqui bien planchada y una placa dorada.',
    'Moonlit Woodsman': 'Leñador de luna', 'A midnight cloak that glows softly, clasped with a moon.': 'Una capa de medianoche que brilla suave, con un broche de luna.',
    'Golden Timber Master': 'Maestro maderero dorado', 'A crown of gold, a golden coat and a red cape.': 'Una corona de oro, un abrigo dorado y una capa roja.',
    'Camp Founder': 'Fundador del campamento', 'A violet Legacy shirt and hat, for someone who started over and came back bigger.': 'Camisa y sombrero violetas de Legado, para quien empezó de nuevo y volvió más grande.', 'Start a new camp with Legacy.': 'Empieza un campamento nuevo con Legado.',
    'Woodland Beaver': 'Castor del bosque', 'Buck teeth, a flat tail and strong opinions about trees.': 'Dientes grandes, cola plana y opiniones firmes sobre los árboles.',
    'Pine Fox': 'Zorro del pinar', 'Orange, quick, with a white-tipped tail.': 'Naranja, rápido y con la punta de la cola blanca.',
    'Moonlight Wolf Pup': 'Lobezno de luna', 'Silver-blue fur that glows a little.': 'Pelaje azul plateado que brilla un poco.',
    'Golden Antler Stag': 'Ciervo de astas doradas', 'A proud stag with antlers of gold.': 'Un ciervo orgulloso con astas de oro.',
    'Little Squirrel': 'Ardillita', 'It moved in when the woods got big enough.': 'Se mudó aquí cuando el bosque creció lo suficiente.', 'Open the Giant Redwoods.': 'Abre las Secuoyas gigantes.',
    'Autumn Grove': 'Arboleda de otoño', 'Burnt orange, plum and gold for every building.': 'Naranja tostado, ciruela y oro en cada edificio.',
    'Snowy Lodge': 'Refugio nevado', 'Log-brown walls under thick white snow.': 'Paredes de troncos bajo una capa gruesa de nieve.',
    'Starlit Treehouse': 'Casa del árbol estrellada', 'Violet walls, midnight roofs and strings of warm lights.': 'Paredes violetas, techos de medianoche y tiras de luces cálidas.',
    'Lodge Keeper': 'Guardián del refugio', 'Log walls and green roofs, to match the Great Lodge.': 'Paredes de troncos y techos verdes, a juego con el Gran Refugio.', 'Build 3 floors of the Great Lodge.': 'Construye 3 pisos del Gran Refugio.'
  });
})();
