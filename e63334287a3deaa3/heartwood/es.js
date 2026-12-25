// Idle Woodshop Tycoon in Spanish (see the comment at the top of ../lang.js). English → Spanish, in our own words.
// Text that changes every frame (the goal pill, labels over the camp, toasts) is put together by js/game.js with
// BackRoomLang.t(), so every one of those strings is here too.
(function () {
  if (!window.BackRoomLang) return;
  BackRoomLang.add({
    // title card
    'Idle Woodshop Tycoon': 'Idle Woodshop Tycoon', 'The lumber camp': 'El aserradero del bosque', 'Chop. Carry. Cash in.': 'Tala. Carga. Cobra.',
    'Walk up to a tree': 'Acércate a un árbol', 'Take logs to the sawmill': 'Lleva los troncos al aserradero',
    'Sell the planks': 'Vende los tablones', 'Build your camp': 'Arma tu campamento',
    "Your axe swings by itself. Build things and hire helpers on the yellow pads. They keep the camp going, even while you're away.":
      'Tu hacha golpea sola. En las placas amarillas construyes cosas y contratas ayudantes. Ellos mantienen el campamento andando, incluso cuando no estás.',
    'or the arrow keys to walk': 'o las flechas para caminar', 'Drag anywhere to walk': 'Arrastra en cualquier lado para caminar',
    'Play': 'Jugar',

    // top bar and buttons
    'Back to the Back Room': 'Volver al Back Room', 'Sound on or off': 'Sonido sí o no', 'Sound on or off (M)': 'Sonido sí o no (M)', 'On': 'Sí', 'Off': 'No', 'Settings': 'Ajustes', 'Shop': 'Tienda',
    'Get cash': 'Conseguir dinero', '2x boost': 'Potenciador 2x', 'Close': 'Cerrar', 'Done': 'Listo',

    // the goal pill and the tutorial
    'Bring the logs to the sawmill': 'Lleva los troncos al aserradero', 'Pick up the planks': 'Recoge los tablones', 'Chop until your arms are full': 'Tala hasta llenarte los brazos',
    'Sell the planks at the market': 'Vende los tablones en el mercado', 'Collect your money': 'Recoge tu dinero',
    'Go to the yellow pad': 'Ve a la placa amarilla',
    'Next: {n}': 'Siguiente: {n}', 'Then: {n}': 'Después: {n}', 'Ready! Go to its pad': '¡Listo! Ve a su placa', 'Ready! Stand still on its pad': '¡Listo! Quédate quieto en su placa', 'Tap the button to buy it': 'Toca el botón para comprarlo', 'Press E to buy it': 'Pulsa E para comprarlo', '{m} to go': 'Faltan {m}',
    // the button of the pad you stand on
    'Buy · {m}': 'Comprar · {m}', 'Put in {m} ({p}%)': 'Poner {m} ({p}%)', 'All your cash. Then {m} to go': 'Todo tu dinero. Después faltan {m}',
    'New: pads wait for you': 'Nuevo: las placas te esperan',
    'Standing on a pad no longer takes your money. Press E when you want to buy. What you already put in is still there': 'Pisar una placa ya no se lleva tu dinero. Pulsa E cuando quieras comprar. Lo que ya pusiste sigue ahí',
    'Standing on a pad no longer takes your money. Tap the button when you want to buy. What you already put in is still there': 'Pisar una placa ya no se lleva tu dinero. Toca el botón cuando quieras comprar. Lo que ya pusiste sigue ahí',
    'Order for {w}': 'Pedido para {w}', 'Order for {w} done: +{m}': 'Pedido para {w} listo: +{m}',
    'Order for {w} done, a bit late: +{m}': 'Pedido para {w} listo, un poco tarde: +{m}',
    // choosing the next big order
    'Who is next? The more you help a shop, the more it pays': '¿Quién sigue? Cuanto más le ayudas, más paga', '{n} chairs': '{n} sillas', '{n} planks': '{n} tablones', '{n} of anything': '{n} de lo que sea', '{n} pieces in {t}': '{n} piezas en {t}', 'late: {m}': 'tarde: {m}',
    '{w} put up a sign for you by the bridge!': '¡{w} te puso un letrero junto al puente!', '{w} made your sign by the bridge even better!': '¡{w} mejoró tu letrero junto al puente!',
    'the school': 'la escuela', 'the bakery': 'la panadería', 'the boat yard': 'el astillero', 'the farm': 'la granja', 'the hotel': 'el hotel', 'the fire station': 'los bomberos', 'the library': 'la biblioteca', 'the music shop': 'la tienda de música',
    'Keep the camp growing': 'Sigue haciendo crecer el campamento',

    // labels over the camp
    'Lv {n}': 'Nv {n}', 'MAX': 'MÁX', '{m}/s': '{m}/s', '{x}x sales': 'ventas x{x}',
    'Logs in': 'Entran troncos', 'Planks': 'Tablones', 'Planks in': 'Entran tablones', 'Furniture': 'Muebles',
    'Sell': 'Vender', 'Cash': 'Dinero', 'Legacy': 'Legado', 'Legacy: +{n}': 'Legado: +{n}',

    // pads, places and things (js/data.js)
    'More trees': 'Más árboles', 'Backpack': 'Mochila', 'Axe': 'Hacha', 'Boots': 'Botas', 'Hire a lumberjack': 'Contratar leñador',
    'Saw speed': 'Sierra rápida', 'Hire a carrier': 'Contratar cargador', 'Hire a cashier': 'Contratar cajero',
    'Prices': 'Precios', 'Crew training': 'Entrenar equipo', 'Open the Oak Forest': 'Abrir el Bosque de Robles',
    'Build the workshop': 'Construir el taller', 'Workshop speed': 'Taller rápido', 'Open the Autumn Hills': 'Abrir las Colinas de Otoño',
    'Open the Giant Redwoods': 'Abrir las Secuoyas Gigantes',
    'Sunny Meadow': 'Prado Soleado', 'Oak Forest': 'Bosque de Robles', 'Autumn Hills': 'Colinas de Otoño', 'Giant Redwoods': 'Secuoyas Gigantes',
    'Pine': 'Pino', 'Oak': 'Roble', 'Maple': 'Arce', 'Redwood': 'Secuoya', 'Cherry': 'Cerezo', 'Golden': 'Dorado', 'Plant cherry trees': 'Planta cerezos', 'Plant golden trees': 'Planta árboles dorados', 'Logs': 'Troncos',
    'Sawmill': 'Aserradero', 'Workshop': 'Taller', 'Market': 'Mercado',
    'Tree nursery': 'Vivero de árboles', 'Drying kiln': 'Secadero de madera', 'Carving bench': 'Banco de tallado', 'Great Lodge': 'Gran Refugio',
    'Tree nursery: every level, trees grow back faster': 'Vivero: con cada nivel, los árboles vuelven a crecer más rápido',
    'Drying kiln: every level, everything sells for more': 'Secadero: con cada nivel, todo se vende más caro',
    'Carving bench: every level, furniture sells for more': 'Banco de tallado: con cada nivel, los muebles se venden más caros',
    'The Great Lodge stands!': '¡El Gran Refugio está en pie!', 'Great Lodge: walls for {r}': 'Gran Refugio: paredes para {r}', 'Great Lodge: windows for {r}': 'Gran Refugio: ventanas para {r}', 'Great Lodge: {r} is open!': 'Gran Refugio: ¡ya abre {r}!',
    'the kitchen': 'la cocina', 'the library': 'la biblioteca', 'the music room': 'la sala de música', 'the toy room': 'la sala de juguetes', 'the flower room': 'la sala de flores', 'the star room': 'la sala de estrellas', 'the boat room': 'la sala de barcos', 'the bell room': 'la sala de la campana',
    'Every sale pays {p}% more now, for good': 'Ahora cada venta paga un {p}% más, para siempre',

    // toasts
    '{a} is open!': '¡Ya puedes entrar a {a}!', 'A lumberjack joined your camp!': '¡Un leñador se sumó a tu campamento!',
    'A carrier joined your camp!': '¡Un cargador se sumó a tu campamento!', 'A cashier joined your camp!': '¡Un cajero se sumó a tu campamento!',
    '{n}: level {l}': '{n}: nivel {l}', '{n}: done!': '{n}: ¡listo!', '2x sales boost on!': '¡Ventas x2 activadas!',

    // welcome back
    'Welcome back!': '¡Bienvenido de vuelta!', 'Collect': 'Cobrar', 'You were away for {t}.': 'Estuviste fuera {t}.',
    'Your helpers kept the camp going at {p}%.': 'Tus ayudantes mantuvieron el campamento al {p}%.',

    // Legacy
    'Time for a new camp!': '¡Hora de un campamento nuevo!', 'Purple button under your cash: start fresh, and everything sells for {x}x': 'Botón morado bajo tu dinero: empiezas de cero y todo se vende a x{x}',
    'Treehouse: {p}': 'Casa del árbol: {p}', '{p}: {a}/{b} logs': '{p}: {a}/{b} troncos', 'Treehouse {a}/{b}: more pieces tomorrow': 'Casa del árbol {a}/{b}: mañana, más piezas', 'Treehouse: +{p}% on every sale': 'Casa del árbol: +{p}% en cada venta',
    // the camp badges (js/badges.js)
    'Camp badges': 'Insignias del campamento', 'Badges': 'Insignias', 'Camp badges (B)': 'Insignias del campamento (B)',
    'Every new level pays cash and 1% more on every sale, for good. All your badges: +{p}% now': 'Cada nivel nuevo da dinero y un 1% más en cada venta, para siempre. Todas tus insignias: +{p}% ahora',
    'Timber!': '¡Árbol va!', 'Trees you felled': 'Árboles que talaste', 'Log hauler': 'Porteador', 'Logs you brought in': 'Troncos que llevaste', 'Good service': 'Buen servicio', 'Customers you served': 'Clientes que atendiste',
    'Big orders': 'Grandes pedidos', 'Big orders finished': 'Grandes pedidos hechos', 'Rise and shine': 'Arriba, dormilones', 'Helpers you woke up': 'Ayudantes que despertaste', 'Job well done': 'Trabajo bien hecho', "Today's jobs done": 'Tareas de hoy hechas',
    'House builder': 'Constructor', 'Treehouse pieces built': 'Piezas de la casa del árbol', 'All aboard': 'Todos a bordo', 'Boats you loaded': 'Barcos que cargaste', 'Giant feller': 'Leñador de gigantes', 'Giant trees cut': 'Árboles gigantes talados',
    'River catcher': 'Pescador de troncos', 'Logs caught in the river': 'Troncos pescados en el río', 'Fresh start': 'Nuevo comienzo', 'New camps started': 'Campamentos nuevos', 'Lodge keeper': 'Posadero', 'Great Lodge parts built': 'Partes del Gran Refugio',
    '{n} badge levels!': '¡{n} niveles de insignias!', 'Your first camp badge!': '¡Tu primera insignia!', '{b}: every sale pays 1% more. All badges are in the crew panel': '{b}: cada venta paga un 1% más. Todas las insignias están en el panel del equipo',
    'Badge {b}, level {n}: +{m} and 1% more on every sale': 'Insignia {b}, nivel {n}: +{m} y un 1% más en cada venta',
    // the river boat and its presents (js/boat.js, js/gifts.js)
    'A boat on the river!': '¡Un barco en el río!', 'It waits at the landing in the Autumn Hills. Fill it and it brings your camp a present': 'Espera en el muelle de las Colinas de Otoño. Llénalo y traerá un regalo para tu campamento',
    'Boat for {w}': 'Barco para {w}', 'The boat takes {w}': 'El barco lleva {w}', 'planks': 'tablones', 'chairs': 'sillas',
    'All aboard! It comes back with a present from {w}': '¡Todo a bordo! Volverá con un regalo de {w}', 'The boat is back with a present from {w}!': '¡El barco ha vuelto con un regalo de {w}!',
    'A present from {w}': 'Un regalo de {w}', 'Take your present!': '¡Recoge tu regalo!', 'Back with a present in {n} min': 'Vuelve con un regalo en {n} min', 'Your present: {n}': 'Tu regalo: {n}',
    'Go and see it! With your presents, every sale pays {p}% more, for good': '¡Ve a verlo! Con tus regalos, cada venta paga un {p}% más, para siempre',
    'That was the last one! With all your presents, every sale pays {p}% more, for good': '¡Ese era el último! Con todos tus regalos, cada venta paga un {p}% más, para siempre',
    'The boat trades now!': '¡Ahora el barco comercia!', 'Every load brings a chest of cash and a flag. All {n} flags: every sale pays {p}% more, for good': 'Cada carga trae un cofre de dinero y una bandera. Con las {n} banderas, cada venta paga un {p}% más, para siempre',
    'A chest from {w}': 'Un cofre de {w}', 'Take your chest!': '¡Recoge tu cofre!', 'Back with a chest in {n} min': 'Vuelve con un cofre en {n} min', 'All {n} flags are up!': '¡Las {n} banderas están izadas!', 'Flags: {a} of {b}': 'Banderas: {a} de {b}',
    'All aboard! It comes back with a chest from {w}': '¡Todo a bordo! Volverá con un cofre de {w}', 'The boat is back with a chest from {w}!': '¡El barco ha vuelto con un cofre de {w}!', 'Every sale pays {p}% more, for good': 'Cada venta paga un {p}% más, para siempre',
    'Your camp badges: +{p}% on every sale': 'Tus insignias: +{p}% en cada venta',
    'Your presents from the boat: +{p}% on every sale': 'Tus regalos del barco: +{p}% en cada venta',
    'Hopscotch': 'Rayuela', 'Bread oven': 'Horno de pan', 'Rowing boat': 'Barca de remos', 'Three hens': 'Tres gallinas', 'Fountain': 'Fuente', 'Fire bell': 'Campana de bomberos', 'Book box': 'Buzón de libros', 'Big drum': 'Tambor grande',
    'School flag': 'Bandera de la escuela', 'Cookie stall': 'Puesto de galletas', 'Sailing boat': 'Velero', 'Two sheep': 'Dos ovejas', 'Party lights': 'Luces de fiesta', 'Jumping sheet': 'Lona para saltar', 'Reading corner': 'Rincón de lectura', 'Wind chimes': 'Campanas de viento',
    'Seesaw': 'Balancín', 'Giant cake': 'Tarta gigante', 'Lighthouse': 'Faro', 'Giant pumpkin': 'Calabaza gigante', 'Hot-air balloon': 'Globo aerostático', 'Little fire engine': 'Camioncito de bomberos', 'Stone owl': 'Búho de piedra', 'Bandstand': 'Quiosco de música',
    'Build a treehouse!': '¡Construye una casa del árbol!', 'By the old maple in the Autumn Hills. Every piece is a different job': 'Junto al arce viejo de las Colinas de Otoño. Cada pieza es un trabajo distinto',
    'Make over: {p}': 'Renueva: {p}', 'Made over {a}/{b}: another piece tomorrow': 'Renovadas {a}/{b}: mañana, otra pieza', 'Make your treehouse over!': '¡Renueva tu casa del árbol!',
    'A piece a day, in any color you like. Each hangs a lantern in the tree': 'Una pieza al día, del color que quieras. Cada una cuelga un farolito en el árbol',
    'Treehouse pieces to make over: {n}': 'Piezas de la casa del árbol por renovar: {n}', '{n}: made over!': '{n}: ¡a estrenar!', 'The old maple is in bloom!': '¡El arce viejo está en flor!',
    'New treehouse pieces to build: {n}': 'Piezas nuevas para la casa del árbol: {n}', 'The treehouse is finished!': '¡La casa del árbol está terminada!', 'Stand at the foot of the ladder and hold on!': '¡Ponte al pie de la escalera y agárrate!',
    'Floor': 'Suelo', 'Ladder': 'Escalera', 'Railing': 'Barandilla', 'Walls': 'Paredes', 'Front door': 'Puerta', 'Roof': 'Tejado', 'Swing': 'Columpio', 'Lanterns': 'Farolillos', 'Lookout': 'Mirador', 'Zip line': 'Tirolina', 'Slide': 'Tobogán',
    'Flower boxes': 'Jardineras', 'Flag': 'Bandera', 'Rope bridge': 'Puente de cuerda', 'Little hut': 'Cabañita', 'Hammock': 'Hamaca', 'Bell': 'Campana', 'Telescope': 'Telescopio', 'Bird house': 'Casita de pájaros', 'Climbing net': 'Red para trepar', 'Weather vane': 'Veleta', 'Star on top': 'Estrella en lo alto',
    'Start a new camp': 'Empezar un campamento nuevo',
    'A new camp earns ×{x}': 'Un campamento nuevo gana ×{x}', 'You keep your treehouse and presents. Stand on the star': 'Te quedas con tu casa del árbol y tus regalos. Ponte en la estrella',
    'You keep your treehouse. Stand on the star': 'Te quedas con tu casa del árbol. Ponte en la estrella', 'Everything sells for more. Stand on the star': 'Todo se vende más caro. Ponte en la estrella',
    'New camp: ×{x}': 'Nuevo: ×{x}', 'New camp: sales ×{x}': 'Campamento nuevo: ventas ×{x}',
    'It takes about {a} to {b} minutes of play until you sell as much as now. Then you go further.': 'Tardarás de {a} a {b} minutos de juego en vender tanto como ahora. Después llegarás más lejos.',
    'Buy {n} small upgrades': 'Compra {n} mejoras pequeñas', '{n} upgrades bought!': '¡{n} mejoras compradas!', 'Legacy {n}': 'Legado {n}', 'Legacy {p}%': 'Legado {p}%',
    'Start a fresh camp and keep what this one taught you: every sale pays more, for good.':
      'Empieza un campamento nuevo y quédate con lo que este te enseñó: cada venta paga más, para siempre.',
    'Sales now': 'Ventas ahora', 'In a new camp': 'En un campamento nuevo',
    'You also get {n} seeds for the upgrades below.': 'También recibes {n} semillas para las mejoras de abajo.',
    // the question before a new camp starts
    'Start a new camp now?': '¿Empezar un campamento nuevo ahora?', 'Not yet': 'Todavía no', 'You keep': 'Te quedas con', 'You start over': 'Empiezas de cero',
    'Legacy, seeds and their upgrades': 'El Legado, las semillas y sus mejoras', 'Your treehouse: +{p}% on every sale': 'Tu casa del árbol: +{p}% en cada venta', 'Your Great Lodge: +{p}% on every sale': 'Tu Gran Refugio: +{p}% en cada venta',
    "Today's jobs and boosts": 'Las tareas de hoy y los potenciadores', 'Your boosts': 'Tus potenciadores', 'What you bought in the shop': 'Lo que compraste en la tienda',
    'Your cash: {m}': 'Tu dinero: {m}', 'Every other pad and building': 'Todas las demás placas y edificios', 'Every helper and their training': 'Todos los ayudantes y su entrenamiento',
    'Logs, planks and furniture': 'Troncos, tablones y muebles', "The Makers' House and who lives in it": 'La Casa de los Artesanos y quienes viven en ella',
    'Tip: the longer this camp runs, the more Legacy it gives.': 'Consejo: mientras más dure este campamento, más Legado da.',
    'Earn {m} in one camp and you can start a new one with Legacy: every sale pays more, for good.':
      'Gana {m} en un campamento y podrás empezar uno nuevo con Legado: cada venta paga más, para siempre.',
    '{a} of {b} earned in this camp': '{a} de {b} ganados en este campamento',
    'Camp {n}. This camp: {a}. The one before: {b}.': 'Campamento {n}. Este campamento: {a}. El anterior: {b}.',
    'Legacy upgrades': 'Mejoras de Legado',
    'Every Legacy point you earn is also a seed. Spending seeds never lowers your Legacy.':
      'Cada punto de Legado que ganas también es una semilla. Gastar semillas nunca baja tu Legado.',
    'A new camp!': '¡Un campamento nuevo!', 'Everything sells for {x}x now': 'Ahora todo se vende a x{x}',
    'Legacy at {m} earned this run': 'Legado al ganar {m} en esta partida', 'Legacy: {n} points, income +{p}%': 'Legado: {n} puntos, ingresos +{p}%',
    'A fresh start': 'Un nuevo comienzo',
    'Head start': 'Ventaja inicial', 'You get {v} now, and in every new camp': 'Recibes {v} ahora, y en cada campamento nuevo',
    'Old friends': 'Viejos amigos', 'A lumberjack, a carrier, a cashier: one more each level, now and in every new camp': 'Un leñador, un cargador, un cajero: uno más con cada nivel, ahora y en cada campamento nuevo',
    'Strong arms': 'Brazos fuertes', 'Your axe hits 50% harder and you carry 4 more': 'Tu hacha pega 50% más fuerte y cargas 4 más',
    'Seasoned crew': 'Equipo con oficio', 'Helpers work 20% faster': 'Los ayudantes trabajan 20% más rápido',
    'Deep roots': 'Raíces hondas', 'Trees grow back 20% faster': 'Los árboles vuelven a crecer 20% más rápido',
    'Word of mouth': 'De boca en boca', 'Customers arrive 20% sooner': 'Los clientes llegan 20% antes',
    'Good name': 'Buena fama', 'Everything sells for 25% more': 'Todo se vende 25% más caro',

    // over the river: the giant trees and the log run (js/river.js, js/bank.js)
    'Bridge over the river': 'Puente sobre el río', 'Log run': 'Bajada de troncos', 'Cross the river and grow giant trees': 'Cruza el río y cultiva árboles gigantes', 'Ring the bell, then catch the logs from the bridge': 'Toca la campana y atrapa los troncos desde el puente',
    'The bridge is open!': '¡El puente está abierto!', 'Cross the river and plant a giant tree. It grows even while you are away': 'Cruza el río y planta un árbol gigante. Crece incluso cuando no estás', 'The log run is ready!': '¡La bajada de troncos está lista!',
    'The bridge, the giant trees and the log run': 'El puente, los árboles gigantes y la bajada de troncos', 'The bridge and the giant trees': 'El puente y los árboles gigantes', 'The signs from the shops you helped': 'Los letreros de los negocios que ayudaste',
    '{n} giant trees are ready to cut': 'Hay {n} árboles gigantes listos para talar', 'A giant tree is ready to cut': 'Hay un árbol gigante listo para talar', 'Log run: ring the bell over the river': 'Bajada de troncos: toca la campana al otro lado del río', 'Room to plant a giant tree': 'Hay sitio para plantar un árbol gigante',
    'Plant a giant tree': 'Planta un árbol gigante', 'Plant a giant tree. Which seed?': 'Planta un árbol gigante. ¿Qué semilla?', 'Chop it!': '¡Tálalo!', '{n} min': '{n} min', 'Quick seed': 'Semilla rápida', 'Big seed': 'Semilla grande', 'Sleepy seed': 'Semilla dormilona', 'A new kind!': '¡Uno nuevo!', 'Kinds: {a}/{b}': 'Tipos: {a}/{b}',
    'New: {n}!': 'Nuevo: ¡{n}!', 'You have seen {a} of {b} giant trees': 'Has visto {a} de {b} árboles gigantes', 'That was the last one: you have seen all {n} giant trees!': '¡Ese era el último: ya viste los {n} árboles gigantes!',
    'Apple tree': 'Manzano', 'Lemon tree': 'Limonero', 'Pom-pom tree': 'Árbol de pompones', 'Umbrella tree': 'Árbol paraguas', 'Beach palm': 'Palmera de playa', 'Lollipop tree': 'Árbol de paletas', 'Cloud tree': 'Árbol nube', 'Rainbow tree': 'Árbol arcoíris',
    'Lantern fir': 'Abeto de farolillos', 'Weeping willow': 'Sauce llorón', 'Mushroom tree': 'Árbol seta', 'Balloon tree': 'Árbol de globos', 'Zigzag tree': 'Árbol en zigzag', 'Flower cactus': 'Cactus florido', 'Donut tree': 'Árbol de donas', 'Snowflake tree': 'Árbol copo de nieve',
    'Moon tree': 'Árbol luna', 'Lava tree': 'Árbol de lava', 'Candy cane tree': 'Árbol de bastones de caramelo', 'Coin tree': 'Árbol de monedas', 'Crystal tree': 'Árbol de cristal', 'Firework tree': 'Árbol de fuegos artificiales', 'Peacock tree': 'Árbol pavo real', 'Royal tree': 'Árbol real',
    'Next log run in {t}': 'Próxima bajada en {t}', 'Ring the bell': 'Toca la campana', 'Catch the logs: up to {m}': 'Atrapa los troncos: hasta {m}', 'Log run: {a} of {b} caught, +{m}': 'Bajada de troncos: {a} de {b}, +{m}',
    'Well done! Next time something new comes down the river': '¡Bien hecho! La próxima vez bajará algo nuevo por el río', 'Stand on the ring that lights up': 'Ponte en el círculo que se ilumina',
    'Catch the logs': 'Atrapa los troncos', 'New: faster logs': 'Nuevo: troncos más rápidos', 'New: golden logs count as three': 'Nuevo: los troncos dorados valen por tres', 'New: two at once. Stand between them': 'Nuevo: dos a la vez. Ponte entre los dos', 'New: ducks. Let them swim by': 'Nuevo: patos. Déjalos pasar',
    'New: logs that change lanes': 'Nuevo: troncos que cambian de carril', 'New: white water, very fast': 'Nuevo: aguas bravas, muy rápidas', 'New: everything at once': 'Nuevo: todo a la vez',

    // the Makers' House (js/data.js MAKERS)
    "Makers' House": 'Casa de los Artesanos', 'One more floor: you choose who moves in and what they are good at': 'Un piso más: tú eliges quién se muda y qué se le da bien',
    "Makers' House: choose who moves in": 'Casa de los Artesanos: elige quién se muda', "The Makers' House stands!": '¡La Casa de los Artesanos está en pie!', "The Makers' House has a new floor!": '¡La Casa de los Artesanos tiene un piso nuevo!',
    'Who moves in?': '¿Quién se muda?', 'Decide later': 'Decidir después', 'Move in': 'Que se mude', 'The {n} moved in!': '¡{n}: ya vive aquí!', 'Lives here': 'Vive aquí',
    'Floor {n} is ready. Choose one: they stay until you start a new camp.': 'El piso {n} está listo. Elige a uno: se queda hasta que empieces un campamento nuevo.',
    'Carver': 'Tallador', 'Furniture sells for {v}% more': 'Los muebles se venden un {v}% más caros', 'Right now furniture is {p}% of what you sell': 'Ahora los muebles son el {p}% de lo que vendes',
    'Fiddler': 'Violinista', 'Customers you serve yourself pay {v}% more': 'Los clientes que atiendes tú pagan un {v}% más', 'Right now you serve {p} of every 100 customers': 'Ahora atiendes a {p} de cada 100 clientes',
    'Night guard': 'Guardia nocturno', 'You earn {v}% more while you are away': 'Ganas un {v}% más mientras no estás', 'Right now you earn {p}% of normal while away': 'Ahora ganas el {p}% de lo normal mientras no estás',
    'Gardener': 'Jardinero', 'Trees grow back twice as fast': 'Los árboles vuelven a crecer el doble de rápido', 'Right now {a} of your {b} trees are growing back': 'Ahora {a} de tus {b} árboles están volviendo a crecer',
    'Clerk': 'Encargado de pedidos', 'Big orders pay double': 'Los pedidos grandes pagan el doble', 'Your order pays {a}. With the Clerk: {b}': 'Tu pedido paga {a}. Con el encargado: {b}',

    // the treehouse: a different job for each piece
    'Pick a paint': 'Elige una pintura', '{p}: pick a paint': '{p}: elige una pintura', '{p}: {a}/{b} {w}': '{p}: {a}/{b} {w}', '{p}: {a}/{b} planks': '{p}: {a}/{b} tablones', '{p}: {a}/{b} chairs': '{p}: {a}/{b} sillas', '{p}: {a}/{b} nails': '{p}: {a}/{b} clavos', '{p}: {a}/{b} painted': '{p}: {a}/{b} pintados',
    'Pink': 'Rosa', 'Yellow': 'Amarillo', 'Sky blue': 'Celeste', 'Purple': 'Morado', 'Red': 'Rojo', 'Orange': 'Naranja',
    'This piece takes logs': 'Esta pieza lleva troncos', 'This piece takes {w}': 'Esta pieza lleva {w}', 'This piece takes planks': 'Esta pieza lleva tablones', 'This piece takes chairs': 'Esta pieza lleva sillas',
    'Take these logs to the sawmill': 'Lleva estos troncos al aserradero', 'Take these planks to the workshop, or to Serve': 'Lleva estos tablones al taller, o a Atender', 'Take these chairs to Serve': 'Lleva estas sillas a Atender',

    // the far lands and what sells
    'Open Frost Ridge': 'Abrir la Cresta Helada', 'Open Ember Canyon': 'Abrir el Cañón de Brasas', 'Plant starwood trees': 'Planta árboles estelares',
    'Frost Ridge': 'Cresta Helada', 'Ember Canyon': 'Cañón de Brasas', 'Frostwood': 'Madera helada', 'Emberwood': 'Madera de brasa', 'Starwood': 'Madera estelar',
    'New wood: {w}!': '¡Madera nueva: {w}!', '{w} sells for {x}x {o}': '{w} vale {x} veces lo que {o}', '{n}: all the way up!': '{n}: ¡al máximo!',
    'What is selling': 'Qué se está vendiendo',
    'Customers ask for your newest wood most, and the whole camp works on the best wood first.':
      'Los clientes piden sobre todo tu madera más nueva, y todo el campamento trabaja primero con la mejor madera.',

    // settings
    'Graphics': 'Gráficos', 'Low': 'Bajos', 'Medium': 'Medios', 'High': 'Altos', 'Sound effects': 'Efectos de sonido', 'Music': 'Música',
    'Big numbers': 'Números grandes', 'Language': 'Idioma', 'Save': 'Partida', 'Save text': 'Texto de la partida',
    'Your camp saves itself every few seconds in this browser. Copy the save text to keep it or move it to another browser.':
      'Tu campamento se guarda solo cada pocos segundos en este navegador. Copia el texto de la partida para guardarlo o pasarlo a otro navegador.',
    'Copy save text': 'Copiar texto de la partida', 'Load save text': 'Cargar texto de la partida', 'Load this save': 'Cargar esta partida',
    'Paste a save text, then load it.': 'Pega un texto de partida y después cárgalo.', 'Save loaded': 'Partida cargada',
    'Save text copied': 'Texto de la partida copiado', 'That save text could not be read.': 'No se pudo leer ese texto de partida.',
    'Start over': 'Empezar de cero', 'Reset everything': 'Borrar todo',
    'Your whole camp goes: your cash, every building and helper, your Legacy, the treehouse and your presents.': 'Se borra todo tu campamento: tu dinero, los edificios y ayudantes, tu Legado, la casa del árbol y tus regalos.',
    'Full screen': 'Pantalla completa',

    // what a pad does (game.js DOES)
    'Plants {n} new trees': 'Planta {n} árboles nuevos', 'You carry {n} more': 'Cargas {n} más', 'Your axe hits {n}% harder': 'Tu hacha pega un {n}% más fuerte',
    'You walk {n}% faster': 'Caminas un {n}% más rápido', 'Planks come out {n}% faster': 'Los tablones salen un {n}% más rápido', 'Furniture comes out {n}% faster': 'Los muebles salen un {n}% más rápido',
    'Customers are served {n}% faster': 'Se atiende un {n}% más rápido', '{n}% more customers and a longer line': '{n}% más clientes y una fila más larga', '{n}% more customers and bigger orders': '{n}% más clientes y pedidos más grandes',
    'Every sale pays {n}% more': 'Cada venta paga un {n}% más', 'Furniture sells for {n}% more': 'Los muebles se venden un {n}% más caros', 'Trees grow back {n}% faster': 'Los árboles vuelven a crecer un {n}% más rápido',
    'Every sale pays {n}% more, in every camp': 'Cada venta paga un {n}% más, en todos los campamentos', 'Helpers work {n}% faster and carry {m} more': 'Los ayudantes trabajan un {n}% más rápido y cargan {m} más',
    'Helpers carry {n} more': 'Los ayudantes cargan {n} más', 'Helpers slack off less often': 'Los ayudantes flojean menos', 'Chops trees and brings the logs': 'Tala árboles y trae los troncos',
    'Carries planks and furniture for you': 'Lleva los tablones y los muebles por ti', 'Serves the line and collects the money': 'Atiende la fila y cobra el dinero',
    'Sawmill {n}% faster, and planks pay {m}% more': 'Aserradero un {n}% más rápido y los tablones pagan un {m}% más', 'Workshop {n}% faster, and furniture pays {m}% more': 'Taller un {n}% más rápido y los muebles pagan un {m}% más',
    'Wakes up helpers who slack off': 'Despierta a los ayudantes que flojean', 'Carries {n} times as much as a carrier': 'Carga {n} veces más que un cargador', 'Makes furniture: it sells for {n}x as much as planks': 'Hace muebles: se venden {n} veces más caros que los tablones',
    // helpers, slacking and the Crew panel
    'Crew backpacks': 'Mochilas del equipo', 'Hire a sawyer': 'Contratar aserrador', 'Coffee stand': 'Puesto de café',
    'Hire a forklift driver': 'Contratar montacarguista', 'Hire a carpenter': 'Contratar carpintero', 'Hire a foreman': 'Contratar capataz',
    'A sawyer joined your camp: the sawmill runs faster!': '¡Un aserrador se sumó a tu campamento: el aserradero va más rápido!',
    'A carpenter joined your camp: the workshop runs faster!': '¡Un carpintero se sumó a tu campamento: el taller va más rápido!',
    'A forklift driver joined your camp!': '¡Un montacarguista se sumó a tu campamento!',
    'A foreman joined your camp: no more slacking!': '¡Un capataz se sumó a tu campamento: se acabó la flojera!',
    'Coffee stand open: helpers take proper breaks now': 'Puesto de café abierto: ahora los ayudantes toman descansos de verdad',
    'A helper is slacking! Walk next to them to wake them up.': '¡Un ayudante está flojeando! Camina a su lado para despertarlo.',
    'Back to work!': '¡A trabajar!',
    'Crew': 'Equipo', 'Crew (C)': 'Equipo (C)', 'Your crew': 'Tu equipo', 'Hire': 'Contratar', 'Upgrade': 'Mejorar', 'Build': 'Construir',
    'Lumberjack': 'Leñador', 'Carrier': 'Cargador', 'Forklift driver': 'Montacarguista', 'Cashier': 'Cajero', 'Foreman': 'Capataz',
    'Sawyer': 'Aserrador', 'Carpenter': 'Carpintero',
    'Napping': 'Durmiendo la siesta', 'On the phone': 'Con el celular', 'Leaning on the axe': 'Apoyado en el hacha', 'Coffee break': 'Pausa para el café',
    'Keeping an eye out': 'Vigilando', 'Waking someone up': 'Despertando a alguien', 'At the register': 'En la caja',
    'Running the machine': 'Manejando la máquina', 'Walking': 'Caminando', 'Chopping': 'Talando', 'Carrying': 'Cargando', 'Waiting for work': 'Esperando trabajo',
    '{n} slacking! Walk next to them to wake them up.': '¡{n} flojeando! Camina a su lado para despertarlos.',
    'Everyone is working. Hire more helpers on the yellow pads, or here.': 'Todos están trabajando. Contrata más ayudantes en las placas amarillas, o aquí.',
    'No helpers yet. Hire your first lumberjack on a yellow pad.': 'Todavía no hay ayudantes. Contrata a tu primer leñador en una placa amarilla.',
    'Helpers slack off now and then: walk next to them to wake them up. A coffee stand makes it rarer, and a foreman wakes them for you. Slacking never cuts what you earn while away.':
      'De vez en cuando los ayudantes flojean: camina a su lado para despertarlos. Un puesto de café lo hace más raro, y un capataz los despierta por ti. La flojera nunca baja lo que ganas mientras no estás.',
    'Counted: {t} ({h} h max).': 'Contado: {t} (máx. {h} h).',

    // the counter and its customers
    'Customers are waiting!': '¡Hay clientes esperando!', 'Stand at the counter to serve them. Later on a cashier can do it': 'Párate en el mostrador para atenderlos. Más adelante lo hará un cajero', 'Step closer': 'Acércate más',
    'Stand at the counter to serve customers': 'Párate en el mostrador para atender a los clientes', 'Serve customers': 'Atiende clientes',
    'Serve': 'Atender', 'TIMBER!': '¡ÁRBOL VA!', 'Stock {n}': 'Stock {n}', 'Serving speed': 'Atención rápida', 'Bigger sign': 'Letrero más grande', 'Advertising': 'Publicidad',
    'Serving customers': 'Atendiendo clientes', 'Waiting: the shelf is full': 'Esperando: el estante está lleno',

    // rewarded ads (tycoon-ads.js)
    'Collect!': '¡Recoge!', 'Level {l}!': '¡Nivel {l}!', '+1 helper': '+1 ayudante', 'Buy now': 'Comprar ya',
    'YOUR GEAR': 'TUS HERRAMIENTAS', 'SHOP': 'TIENDA', 'CREW': 'EQUIPO',
    '2x for 3 min': '2x por 3 min', 'AD': 'ANUNCIO', 'Watch ad: +25%': 'Ver anuncio: +25%',
    'Watch an ad: 2x for 3 minutes': 'Ver un anuncio: 2x por 3 minutos',

    // today's jobs (js/jobs.js; the words every tycoon game shares are in ../tycoon-jobs.js)
    "Today's jobs (J)": 'Tareas de hoy (J)', 'Open': 'Abrir',
    'pine trees': 'pinos', 'oak trees': 'robles', 'maple trees': 'arces', 'cherry trees': 'cerezos', 'redwood trees': 'secuoyas', 'golden trees': 'árboles dorados', 'frostwood trees': 'árboles helados', 'emberwood trees': 'árboles de brasa', 'starwood trees': 'árboles estelares',
    'pine logs': 'troncos de pino', 'oak logs': 'troncos de roble', 'maple logs': 'troncos de arce', 'cherry logs': 'troncos de cerezo', 'redwood logs': 'troncos de secuoya', 'golden logs': 'troncos dorados', 'frostwood logs': 'troncos helados', 'emberwood logs': 'troncos de brasa', 'starwood logs': 'troncos estelares',
    'Fell {n} {w}': 'Tala {n} {w}', 'With your own axe. The trees your lumberjacks fell do not count.': 'Con tu propia hacha. Los que talan tus leñadores no cuentan.',
    'Fell {n} trees yourself': 'Tala {n} árboles con tu hacha', 'Any wood. Empty your arms at the sawmill when they are full.': 'De cualquier madera. Cuando tengas los brazos llenos, descarga en el aserradero.',
    'Fell {p} trees of each of {n} woods': 'Tala {p} árboles de {n} maderas distintas', 'Pick the woods you like, and fell enough of each with your own axe.': 'Elige las maderas que quieras y tala con tu hacha los que hagan falta de cada una.',
    'Fell {n} trees within {q} seconds': 'Tala {n} árboles en {q} segundos', 'Start with empty arms and trees that stand close together. You can try as often as you like.': 'Empieza con los brazos vacíos y donde haya árboles juntos. Puedes intentarlo las veces que quieras.',
    'Take {n} logs to the sawmill': 'Lleva {n} troncos al aserradero', 'Any wood, carried by you. What your helpers bring does not count.': 'De cualquier madera, cargados por ti. Lo que llevan tus ayudantes no cuenta.',
    'Take {n} {w} to the sawmill': 'Lleva {n} {w} al aserradero', 'Fell the trees, pick up the logs and carry them across the camp yourself.': 'Tala los árboles, recoge los troncos y crúzalos tú por el campamento.',
    'Take {n} full stacks to the sawmill': 'Lleva {n} cargas completas al aserradero', 'Fill your arms with logs until no more fit, then walk to the sawmill.': 'Llénate los brazos de troncos hasta que no quepan más y ve al aserradero.',
    'Take {n} full stacks in a row': 'Lleva {n} cargas completas seguidas', 'To the sawmill, each one within {s} seconds of the last. Too slow and the count starts again.': 'Al aserradero, cada una antes de {s} segundos de la anterior. Si tardas más, la cuenta empieza de nuevo.',
    'Take {n} planks to the workshop': 'Lleva {n} tablones al taller', 'Pick them up beside the sawmill and drop them off at the workshop yourself.': 'Recógelos junto al aserradero y déjalos tú en el taller.',
    'Serve {n} customers from your arms': 'Atiende a {n} clientes con lo que cargas', 'Carry planks or furniture to the counter and stand there. A customer counts when nothing they take comes off the shelf.': 'Lleva tablones o muebles al mostrador y quédate ahí. Un cliente cuenta si nada de lo que se lleva sale del estante.',
    'Sell {n} pieces from your own arms': 'Vende {n} piezas de tus brazos', 'Pick up planks or furniture and stand at the counter with them.': 'Recoge tablones o muebles y párate con ellos en el mostrador.',
    'Sell {n} pieces of furniture by hand': 'Vende {n} muebles en mano', 'Pick up furniture at the workshop, carry it to the counter and stand there with it.': 'Recoge muebles en el taller, llévalos al mostrador y quédate ahí con ellos.',
    'Fell {p} trees in each of {n} areas': 'Tala {p} árboles en cada una de {n} zonas', 'A walk round the whole camp with your axe. Every area with trees you can cut.': 'Una vuelta por todo el campamento con tu hacha: cada zona con árboles que puedas talar.',
    'Fell a tree in all {n} areas within {q} seconds': 'Tala un árbol en cada una de {n} zonas en {q} segundos', 'Start with empty arms and work out the best way round. You can try as often as you like.': 'Empieza con los brazos vacíos y busca el mejor recorrido. Puedes intentarlo las veces que quieras.',
    '+1 Legacy seed': '+1 semilla de Legado', '+{n} Legacy seeds': '+{n} semillas de Legado'
  });
})();
