/*
 * Wet Paint: what is where in each picture (WP.PARTS), so that a copy with a clearly wrong colour can be described: "The sky is
 * the wrong colour." For each picture on offer (ids from js/art.js) a few points, across and down from its top left corner (0 to 1), and
 * what is there. js/paint.js names a shape by the point that falls inside it; a shape without one is "The top", "The left side"
 * and so on, so a new picture works without a line in here.
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, L = window.BackRoomLang;
  WP.PARTS = {
    librarian: [[0.5, 0.25, 'The face'], [0.6, 0.78, 'The coat'], [0.18, 0.72, 'The sleeve'], [0.8, 0.12, 'The curtain'], [0.12, 0.15, 'The background'], [0.25, 0.92, 'The paper']],
    reader: [[0.5, 0.65, 'The dress'], [0.5, 0.4, 'The collar'], [0.75, 0.58, 'The cushion'], [0.12, 0.2, 'The wall'], [0.4, 0.22, 'The face'], [0.15, 0.55, 'The book']],
    ermine: [[0.55, 0.25, 'The face'], [0.15, 0.2, 'The background'], [0.85, 0.15, 'The background'], [0.78, 0.55, 'The sleeve'], [0.4, 0.7, 'The ermine']],
    napoleon: [[0.15, 0.12, 'The sky'], [0.5, 0.25, 'The cloak'], [0.3, 0.55, 'The horse'], [0.7, 0.55, 'The horse'], [0.5, 0.95, 'The ground']],
    turban: [[0.55, 0.2, 'The turban'], [0.38, 0.5, 'The face'], [0.5, 0.85, 'The coat'], [0.08, 0.5, 'The background']],
    vgself: [[0.5, 0.25, 'The face'], [0.5, 0.92, 'The coat'], [0.12, 0.15, 'The background'], [0.9, 0.3, 'The background'], [0.4, 0.55, 'The beard']],
    gothic: [[0.5, 0.08, 'The sky'], [0.72, 0.2, 'The face'], [0.2, 0.42, 'The face'], [0.2, 0.75, 'The dress'], [0.85, 0.75, 'The jacket'], [0.4, 0.35, 'The house']],
    milkmaid: [[0.8, 0.25, 'The wall'], [0.5, 0.75, 'The apron'], [0.2, 0.3, 'The window side'], [0.25, 0.68, 'The bread'], [0.8, 0.92, 'The floor']],
    manuel: [[0.48, 0.6, 'The suit'], [0.55, 0.2, 'The wall'], [0.1, 0.4, 'The wall'], [0.5, 0.9, 'The floor']],
    mona: [[0.45, 0.2, 'The face'], [0.45, 0.48, 'The neck'], [0.8, 0.1, 'The sky'], [0.85, 0.35, 'The landscape'], [0.5, 0.7, 'The dress'], [0.5, 0.88, 'The folded hands']],
    pearl: [[0.35, 0.5, 'The face'], [0.5, 0.25, 'The scarf'], [0.1, 0.2, 'The background'], [0.9, 0.2, 'The background'], [0.5, 0.88, 'The coat']],
    scream: [[0.5, 0.12, 'The sky'], [0.8, 0.4, 'The water'], [0.15, 0.6, 'The bridge'], [0.5, 0.85, 'The bridge']],
    blueboy: [[0.45, 0.33, 'The suit'], [0.42, 0.17, 'The face'], [0.1, 0.15, 'The sky'], [0.9, 0.3, 'The sky'], [0.5, 0.65, 'The suit'], [0.5, 0.97, 'The ground']],
    cards: [[0.6, 0.15, 'The wall'], [0.9, 0.2, 'The curtain'], [0.15, 0.65, 'The jacket'], [0.8, 0.7, 'The jacket'], [0.5, 0.75, 'The table']],
    impression: [[0.8, 0.08, 'The sky'], [0.5, 0.5, 'The water'], [0.45, 0.72, 'The boat'], [0.6, 0.55, 'The reflection']],
    sunflowers: [[0.1, 0.15, 'The background'], [0.9, 0.7, 'The background'], [0.5, 0.45, 'The bunch of flowers'], [0.1, 0.92, 'The table'], [0.5, 0.88, 'The vase']],
    gleaners: [[0.5, 0.08, 'The sky'], [0.3, 0.4, 'The field'], [0.5, 0.9, 'The ground'], [0.35, 0.5, 'The dress']],
    wanderer: [[0.5, 0.15, 'The sky'], [0.5, 0.5, 'The coat'], [0.5, 0.92, 'The rock'], [0.8, 0.6, 'The mist'], [0.1, 0.65, 'The mist']],
    starry: [[0.15, 0.15, 'The sky'], [0.9, 0.12, 'The moon'], [0.2, 0.7, 'The tree'], [0.6, 0.9, 'The village'], [0.55, 0.5, 'The sky']],
    irises: [[0.1, 0.2, 'The background'], [0.9, 0.7, 'The background'], [0.5, 0.45, 'The bunch of flowers'], [0.1, 0.92, 'The table'], [0.9, 0.95, 'The table']],
    kiss: [[0.5, 0.4, 'The cloak'], [0.1, 0.2, 'The background'], [0.95, 0.5, 'The background'], [0.35, 0.9, 'The meadow'], [0.58, 0.13, 'The face']],
    redfuji: [[0.75, 0.6, 'The mountain'], [0.8, 0.1, 'The sky'], [0.1, 0.3, 'The sky'], [0.2, 0.92, 'The forest'], [0.75, 0.25, 'The mountain top']],
    parasol: [[0.4, 0.08, 'The parasol'], [0.55, 0.45, 'The dress'], [0.1, 0.1, 'The sky'], [0.9, 0.3, 'The sky'], [0.5, 0.95, 'The grass']],
    stacks: [[0.5, 0.12, 'The sky'], [0.7, 0.5, 'The haystack'], [0.2, 0.92, 'The field'], [0.8, 0.95, 'The field']],
    wheat: [[0.5, 0.1, 'The sky'], [0.3, 0.45, 'The sky'], [0.86, 0.45, 'The tree'], [0.3, 0.88, 'The wheat'], [0.5, 0.65, 'The line of hills']],
    rhone: [[0.45, 0.25, 'The sky'], [0.1, 0.1, 'The sky'], [0.1, 0.6, 'The river'], [0.55, 0.6, 'The reflection'], [0.6, 0.95, 'The river bank']],
    unicorn: [[0.5, 0.55, 'The unicorn'], [0.3, 0.7, 'The fence'], [0.1, 0.3, 'The meadow'], [0.5, 0.95, 'The meadow']],
    rhino: [[0.35, 0.35, 'The rhino'], [0.3, 0.75, 'The rhino'], [0.7, 0.4, 'The rhino'], [0.9, 0.9, 'The paper'], [0.85, 0.08, 'The paper']],
    bricks: [[0.6, 0.5, 'The background'], [0.1, 0.1, 'The background'], [0.78, 0.18, 'The builder']],
    circles: [[0.1, 0.1, 'The background'], [0.5, 0.9, 'The background'], [0.68, 0.32, 'The big circle'], [0.8, 0.7, 'The small circle']],
    yellowcow: [[0.4, 0.45, 'The cow'], [0.2, 0.08, 'The sky'], [0.8, 0.8, 'The ground'], [0.2, 0.88, 'The bush']],
    bedroom: [[0.3, 0.25, 'The wall'], [0.65, 0.55, 'The bed'], [0.3, 0.9, 'The floor'], [0.1, 0.65, 'The chair'], [0.55, 0.48, 'The blanket']],
    murnau: [[0.7, 0.7, 'The road'], [0.6, 0.25, 'The mountain range'], [0.1, 0.4, 'The house'], [0.15, 0.85, 'The house']],
    fishmagic: [[0.5, 0.5, 'The background'], [0.08, 0.3, 'The curtain'], [0.74, 0.42, 'The fish']],
    lozenge: [[0.3, 0.35, 'The yellow corner'], [0.85, 0.55, 'The blue corner'], [0.35, 0.55, 'The black square'], [0.5, 0.3, 'The white part'], [0.05, 0.05, 'The background']],
    adele: [[0.62, 0.12, 'The face'], [0.1, 0.15, 'The background'], [0.95, 0.4, 'The background'], [0.5, 0.65, 'The dress'], [0.55, 0.05, 'The hair']],
    helmet: [[0.42, 0.25, 'The helmet'], [0.45, 0.47, 'The face'], [0.1, 0.2, 'The background'], [0.9, 0.3, 'The background'], [0.5, 0.75, 'The armour']]
  };
  var es = 'The face:La cara|The coat:El abrigo|The sleeve:La manga|The curtain:La cortina|The background:El fondo|The paper:El papel|The dress:El vestido|The collar:El cuello|The cushion:El coj\u00edn|The wall:La pared|The book:El libro|' +
    'The ermine:El armi\u00f1o|The sky:El cielo|The cloak:La capa|The horse:El caballo|The ground:El suelo|The turban:El turbante|The beard:La barba|The jacket:La chaqueta|The house:La casa|The apron:El delantal|The window side:El lado de la ventana|' +
    'The bread:El pan|The floor:El piso|The suit:El traje|The neck:El escote|The landscape:El paisaje|The folded hands:La zona de las manos|The scarf:El pa\u00f1uelo|The water:El agua|The bridge:El puente|The table:La mesa|The boat:El bote|The reflection:El reflejo|' +
    'The bunch of flowers:El ramo de flores|The vase:El jarr\u00f3n|The field:El campo|The rock:La roca|The mist:La niebla|The moon:La luna|The tree:El \u00e1rbol|The village:El pueblo|The meadow:El prado|The mountain:La monta\u00f1a|The forest:El bosque|' +
    'The mountain top:La cima|The parasol:La sombrilla|The grass:La hierba|The haystack:El pajar|The wheat:El trigo|The line of hills:La l\u00ednea de colinas|The river:El r\u00edo|The river bank:La orilla|The unicorn:El unicornio|The fence:La cerca|The rhino:El rinoceronte|' +
    'The builder:El alba\u00f1il|The big circle:El c\u00edrculo grande|The small circle:El c\u00edrculo peque\u00f1o|The cow:La vaca|The bush:El arbusto|The bed:La cama|The chair:La silla|The blanket:La manta|The road:El camino|The mountain range:La cadena de monta\u00f1as|The fish:El pez|' +
    'The yellow corner:La esquina amarilla|The blue corner:La esquina azul|The black square:El cuadrado negro|The white part:La parte blanca|The hair:El pelo|The helmet:El casco|The armour:La armadura|' +
    'The top:La parte de arriba|The bottom:La parte de abajo|The left side:El lado izquierdo|The right side:El lado derecho|The middle:El centro', say = {};
  es.split('|').forEach(function (q) { q = q.split(':'); say[q[0]] = q[1]; }); if (L && L.add) L.add(say);
})();
