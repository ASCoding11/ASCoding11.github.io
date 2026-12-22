/*
 * Wet Paint: the paintings in the museum (WP.PAINTINGS). Real ones, every one of them in the public domain; where each picture
 * file came from is in CREDITS.md. js/art.js turns this list into works to hang, js/props.js says where they hang.
 *
 *   id: [title, title in Spanish, who made it, when, width and height on the wall in metres, frame, 1 = easy to copy]
 *
 * The picture is art/<id>.webp, already cropped to the painting itself. Only the ones marked 1 can be on a thief's list: they
 * have big, clear shapes, so a copy made at the easel (js/paint.js) looks like something. To add a painting: save its picture
 * there (about 400 pixels a metre is plenty), add a line here and to CREDITS.md, and hang it in js/props.js.
 */
(function () {
  'use strict';
  var WP = window.WP = window.WP || {}, L = window.BackRoomLang;
  WP.PAINTINGS = {
    // Entrance Hall, cloakroom
    wave: ['The Great Wave', 'La gran ola', 'Hokusai', 'c. 1831', 1.6, 1.08, 'wood', 1],
    paris: ['Paris Street; Rainy Day', 'Calle de París, día lluvioso', 'Gustave Caillebotte', '1877', 1.4, 1.09, 'gold'],
    jatte: ['A Sunday on La Grande Jatte', 'Tarde de domingo en la Grande Jatte', 'Georges Seurat', '1884–86', 2, 1.32, 'gold'],
    mother: ['Whistler’s Mother', 'La madre de Whistler', 'James McNeill Whistler', '1871', 0.95, 0.85, 'wood'],
    // Café
    dogs: ['A Friend in Need', 'Un amigo en apuros', 'C. M. Coolidge', '1903', 1.2, 0.85, 'wood'],
    apples: ['The Basket of Apples', 'El cesto de manzanas', 'Paul Cézanne', 'c. 1893', 1.13, 0.9, 'wood', 1],
    zurbaran: ['Flowers and Fruit in a Bowl', 'Flores y frutas en un frutero', 'Juan de Zurbarán', 'c. 1645', 1.1, 0.83, 'wood'],
    // Reading Room
    librarian: ['The Librarian', 'El bibliotecario', 'Giuseppe Arcimboldo', 'c. 1566', 0.81, 1.1, 'wood', 1],
    reader: ['Young Girl Reading', 'Joven leyendo', 'Jean-Honoré Fragonard', 'c. 1769', 1.15, 1.45, 'gold', 1],
    astronomer: ['The Astronomer', 'El astrónomo', 'Johannes Vermeer', '1668', 0.95, 1.08, 'wood'],
    // Portrait Gallery
    mona: ['Mona Lisa', 'La Gioconda', 'Leonardo da Vinci', 'c. 1503', 1.01, 1.5, 'gold', 1],
    pearl: ['Girl with a Pearl Earring', 'La joven de la perla', 'Johannes Vermeer', 'c. 1665', 1.15, 1.35, 'gold', 1],
    scream: ['The Scream', 'El grito', 'Edvard Munch', '1893', 1.05, 1.3, 'wood', 1],
    ermine: ['Lady with an Ermine', 'La dama del armiño', 'Leonardo da Vinci', 'c. 1490', 0.97, 1.3, 'gold', 1],
    cavalier: ['The Laughing Cavalier', 'El caballero sonriente', 'Frans Hals', '1624', 1.1, 1.34, 'gold'],
    napoleon: ['Napoleon Crossing the Alps', 'Napoleón cruzando los Alpes', 'Jacques-Louis David', '1801', 1.15, 1.4, 'gold', 1],
    turban: ['Man in a Red Turban', 'Hombre con turbante rojo', 'Jan van Eyck', '1433', 0.95, 1.3, 'gold', 1],
    vgself: ['Self-Portrait', 'Autorretrato', 'Vincent van Gogh', '1887', 1.1, 1.39, 'gold', 1],
    gothic: ['American Gothic', 'Gótico americano', 'Grant Wood', '1930', 1.15, 1.39, 'gold', 1],
    arnolfini: ['The Arnolfini Portrait', 'El matrimonio Arnolfini', 'Jan van Eyck', '1434', 0.88, 1.2, 'wood'],
    rembrandt: ['Self-Portrait', 'Autorretrato', 'Rembrandt', '1660', 1.1, 1.35, 'gold'],
    milkmaid: ['The Milkmaid', 'La lechera', 'Johannes Vermeer', 'c. 1658', 1.1, 1.23, 'gold', 1],
    manuel: ['Boy in Red', 'Niño de rojo', 'Francisco de Goya', '1787', 0.9, 1.22, 'wood', 1],
    henry: ['King Henry VIII', 'El rey Enrique VIII', 'after Hans Holbein', '1537', 0.69, 1.25, 'wood'],
    blueboy: ['The Blue Boy', 'El muchacho azul', 'Thomas Gainsborough', '1770', 0.83, 1.22, 'wood', 1],
    // Grand Gallery
    delaware: ['Washington Crossing the Delaware', 'Washington cruzando el Delaware', 'Emanuel Leutze', '1851', 2.6, 1.55, 'gold'],
    cards: ['The Card Players', 'Los jugadores de cartas', 'Paul Cézanne', '1890–92', 1.35, 1.07, 'gold', 1],
    impression: ['Impression, Sunrise', 'Impresión, sol naciente', 'Claude Monet', '1872', 1.55, 1.2, 'gold', 1],
    sunflowers: ['Sunflowers', 'Los girasoles', 'Vincent van Gogh', '1888', 1.13, 1.42, 'gold', 1],
    ninth: ['The Ninth Wave', 'La novena ola', 'Ivan Aivazovsky', '1850', 2, 1.34, 'gold'],
    temeraire: ['The Fighting Temeraire', 'El «Temerario»', 'J. M. W. Turner', '1839', 1.75, 1.3, 'gold'],
    nightwatch: ['The Night Watch', 'La ronda de noche', 'Rembrandt', '1642', 1.91, 1.55, 'gold'],
    gleaners: ['The Gleaners', 'Las espigadoras', 'Jean-François Millet', '1857', 1.5, 1.12, 'gold', 1],
    wanderer: ['Wanderer above the Sea of Fog', 'El caminante sobre el mar de nubes', 'Caspar David Friedrich', '1818', 1.08, 1.38, 'gold', 1],
    meninas: ['Las Meninas', 'Las meninas', 'Diego Velázquez', '1656', 1.29, 1.48, 'gold'],
    boating: ['Luncheon of the Boating Party', 'El almuerzo de los remeros', 'Pierre-Auguste Renoir', '1881', 1.96, 1.45, 'gold'],
    starry: ['The Starry Night', 'La noche estrellada', 'Vincent van Gogh', '1889', 1.75, 1.39, 'gold', 1],
    hunters: ['The Hunters in the Snow', 'Los cazadores en la nieve', 'Pieter Bruegel the Elder', '1565', 1.65, 1.17, 'gold'],
    irises: ['Irises', 'Lirios', 'Vincent van Gogh', '1890', 1.35, 1.07, 'gold', 1],
    galette: ['Dance at the Moulin de la Galette', 'Baile en el Moulin de la Galette', 'Pierre-Auguste Renoir', '1876', 1.74, 1.3, 'gold'],
    gypsy: ['The Sleeping Gypsy', 'La gitana dormida', 'Henri Rousseau', '1897', 1.85, 1.18, 'gold', 1],
    tiger: ['Tiger in a Tropical Storm', 'Tigre en una tormenta tropical', 'Henri Rousseau', '1891', 1.75, 1.4, 'gold'],
    kiss: ['The Kiss', 'El beso', 'Gustav Klimt', '1908', 1.4, 1.4, 'gold', 1],
    babel: ['The Tower of Babel', 'La torre de Babel', 'Pieter Bruegel the Elder', '1563', 1.9, 1.39, 'gold'],
    wedding: ['The Peasant Wedding', 'La boda campesina', 'Pieter Bruegel the Elder', '1567', 1.75, 1.21, 'gold'],
    // Landscape Room
    haywain: ['The Hay Wain', 'El carro de heno', 'John Constable', '1821', 1.7, 1.17, 'wood'],
    redfuji: ['Red Fuji', 'Fuji rojo', 'Hokusai', 'c. 1831', 1.05, 0.7, 'wood', 1],
    parasol: ['Woman with a Parasol', 'Mujer con sombrilla', 'Claude Monet', '1875', 1.2, 1.49, 'wood', 1],
    agapanthus: ['Water Lilies', 'Nenúfares', 'Claude Monet', '1915–26', 3.65, 1.7, 'wood'],
    sierra: ['Among the Sierra Nevada', 'En Sierra Nevada, California', 'Albert Bierstadt', '1868', 1.8, 1.08, 'wood'],
    stacks: ['Haystacks', 'Almiares', 'Claude Monet', '1891', 1.6, 0.95, 'wood', 1],
    wheat: ['Wheat Field with Cypresses', 'Campo de trigo con cipreses', 'Vincent van Gogh', '1889', 1.35, 1.06, 'wood', 1],
    rhone: ['Starry Night over the Rhône', 'Noche estrellada sobre el Ródano', 'Vincent van Gogh', '1888', 1.2, 0.93, 'wood', 1],
    // Sculpture Court
    supper: ['The Last Supper', 'La última cena', 'Leonardo da Vinci', '1498', 2.64, 1.32, 'gold'],
    korin: ['Irises at Yatsuhashi', 'Lirios en Yatsuhashi', 'Ogata Kōrin', 'c. 1710', 2.4, 1.11, 'black'],
    unicorn: ['The Unicorn Rests in a Garden', 'El unicornio en el jardín', 'Flemish weavers', 'c. 1500', 1.12, 1.6, 'wood', 1],
    craftsmen: ['Craftsmen at Work', 'Artesanos trabajando', 'Egypt, tomb of Nebamun', 'c. 1350 BC', 2.8, 0.92, 'stone'],
    // Antiquities
    chairdog: ['A Good Dog', 'Un buen perro', 'Egypt, tomb of Nebamun', 'c. 1460 BC', 1.45, 1.2, 'stone', 1],
    ortelius: ['Map of the World', 'Mapa del mundo', 'Abraham Ortelius', '1570', 1.9, 1.29, 'wood'],
    marsh: ['Hunting in the Marshes', 'Caza en las marismas', 'Egypt, tomb of Menna', 'c. 1370 BC', 1.8, 0.97, 'stone'],
    rhino: ['The Rhinoceros', 'El rinoceronte', 'Albrecht Dürer', '1515', 1.35, 1.04, 'black', 1],
    cartamarina: ['Map of the Northern Seas', 'Mapa de los mares del norte', 'Olaus Magnus', '1539', 1.55, 1.15, 'wood'],
    bricks: ['The Brickmakers', 'Los ladrilleros', 'Egypt, tomb of Rekhmire', 'c. 1450 BC', 1.35, 0.95, 'stone', 1],
    // Jewel Room
    elizabeth: ['Queen Elizabeth I', 'La reina Isabel I', 'Isaac Oliver', 'c. 1600', 1.02, 1.5, 'gold'],
    adele: ['The Woman in Gold', 'La dama de oro', 'Gustav Klimt', '1907', 1.25, 1.25, 'gold', 1],
    moneylender: ['The Moneylender and His Wife', 'El cambista y su mujer', 'Quentin Matsys', '1514', 0.95, 1, 'gold'],
    helmet: ['The Man with the Golden Helmet', 'El hombre del casco de oro', 'Rembrandt’s workshop', 'c. 1650', 0.93, 1.25, 'gold', 1],
    // Modern Wing
    circles: ['Several Circles', 'Varios círculos', 'Wassily Kandinsky', '1926', 1.39, 1.42, 'black', 1],
    mill: ['The Bewitched Mill', 'El molino encantado', 'Franz Marc', '1913', 0.98, 1.45, 'white'],
    comp8: ['Composition 8', 'Composición 8', 'Wassily Kandinsky', '1923', 1.7, 1.18, 'black'],
    yellowcow: ['The Yellow Cow', 'La vaca amarilla', 'Franz Marc', '1911', 1.4, 1.05, 'white', 1],
    bedroom: ['The Bedroom', 'El dormitorio en Arlés', 'Vincent van Gogh', '1889', 1.2, 0.94, 'white', 1],
    blacksquare: ['Black Square', 'Cuadrado negro', 'Kazimir Malevich', '1915', 1.05, 1.05, 'white', 1],
    yrb: ['Yellow-Red-Blue', 'Amarillo-rojo-azul', 'Wassily Kandinsky', '1925', 1.8, 1.14, 'white'],
    improv30: ['Improvisation 30', 'Improvisación 30', 'Wassily Kandinsky', '1913', 1.39, 1.4, 'black'],
    murnau: ['Houses at Murnau', 'Casas en Murnau', 'Wassily Kandinsky', '1909', 1.45, 1.12, 'black', 1],
    fishmagic: ['Fish Magic', 'La magia de los peces', 'Paul Klee', '1925', 1.55, 1.22, 'white', 1],
    lozenge: ['Lozenge Composition', 'Composición en rombo', 'Piet Mondrian', '1921', 1.1, 1.1, 'black', 1],
    bluehorse: ['The Large Blue Horses', 'Los grandes caballos azules', 'Franz Marc', '1911', 1.45, 0.83, 'black', 1],
    mondrian: ['Red, Blue and Yellow', 'Rojo, azul y amarillo', 'Piet Mondrian', '1930', 1.28, 1.3, 'black', 1],
    // Behind the scenes
    gulf: ['The Gulf Stream', 'La corriente del Golfo', 'Winslow Homer', '1899', 1.6, 0.96, 'bare']
  };
  if (L) L.add({
    'Pieter Bruegel the Elder': 'Pieter Brueghel el Viejo', 'after Hans Holbein': 'según Hans Holbein', 'Rembrandt’s workshop': 'taller de Rembrandt', 'Flemish weavers': 'tejedores flamencos',
    'Egypt, tomb of Nebamun': 'Egipto, tumba de Nebamun', 'Egypt, tomb of Menna': 'Egipto, tumba de Menna', 'Egypt, tomb of Rekhmire': 'Egipto, tumba de Rejmira',
    'Masterpieces': 'Obras maestras', 'Eighty famous paintings': 'Ochenta cuadros famosos', 'Look closer': 'Mira de cerca', 'Open every day': 'Abierto todos los días', 'Take one home': 'Llévate uno', 'Posters and tubes': 'Afiches y tubos'
  });
})();
