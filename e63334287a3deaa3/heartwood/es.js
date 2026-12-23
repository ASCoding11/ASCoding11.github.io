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
    "Your axe swings by itself. Stand on the yellow pads to build things and hire helpers who keep the camp going, even while you're away.":
      'Tu hacha golpea sola. Párate en las placas amarillas para construir y contratar ayudantes que mantienen el campamento andando, incluso cuando no estás.',
    'or the arrow keys to walk': 'o las flechas para caminar', 'Drag anywhere to walk': 'Arrastra en cualquier lado para caminar',
    'Play': 'Jugar',

    // top bar and buttons
    'Back to the Back Room': 'Volver al Back Room', 'Sound on or off': 'Sonido sí o no', 'Sound on or off (M)': 'Sonido sí o no (M)', 'On': 'Sí', 'Off': 'No', 'Settings': 'Ajustes', 'Shop': 'Tienda',
    'Get cash': 'Conseguir dinero', '2x boost': 'Impulso 2x', 'Close': 'Cerrar', 'Done': 'Listo',

    // the goal pill and the tutorial
    'Bring the logs to the sawmill': 'Lleva los troncos al aserradero', 'Pick up the planks': 'Recoge los tablones', 'Chop until your arms are full': 'Tala hasta llenarte los brazos',
    'Sell the planks at the market': 'Vende los tablones en el mercado', 'Collect your money': 'Recoge tu dinero',
    'Stand on a yellow pad to build': 'Párate en una placa amarilla para construir',
    'Next: {n}': 'Siguiente: {n}', 'Then: {n}': 'Después: {n}', 'Ready! Stand on its pad': '¡Listo! Párate en su placa', 'Step off, then back on': 'Sal de la placa y vuelve a pisarla', '{m} to go': 'Faltan {m}',
    'Order for {w}': 'Pedido para {w}', 'Order for {w} done: +{m}': 'Pedido para {w} listo: +{m}',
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
    'The Great Lodge stands!': '¡El Gran Refugio está en pie!', 'Great Lodge: floor {n}': 'Gran Refugio: piso {n}',
    'Every sale pays {p}% more now, for good': 'Ahora cada venta paga un {p}% más, para siempre',

    // toasts
    '{a} is open!': '¡Ya puedes entrar a {a}!', 'A lumberjack joined your camp!': '¡Un leñador se sumó a tu campamento!',
    'A carrier joined your camp!': '¡Un cargador se sumó a tu campamento!', 'A cashier joined your camp!': '¡Un cajero se sumó a tu campamento!',
    '{n}: level {l}': '{n}: nivel {l}', '{n}: done!': '{n}: ¡listo!', '2x sales boost on!': '¡Ventas x2 activadas!',

    // welcome back
    'Welcome back!': '¡Bienvenido de vuelta!', 'Collect': 'Cobrar', 'You were away for {t}.': 'Estuviste fuera {t}.',
    'Your helpers kept the camp going at {p}%.': 'Tus ayudantes mantuvieron el campamento al {p}%.',

    // Legacy
    'Start a new camp': 'Empezar un campamento nuevo', 'Purple button under your cash: +{p}% sales': 'Botón morado bajo tu dinero: +{p}% en ventas',
    'New camp: +{p}%': 'Nuevo: +{p}%', 'Legacy {n}': 'Legado {n}', 'Legacy {p}%': 'Legado {p}%',
    'Start a fresh camp and keep what this one taught you: every sale pays more, for good.':
      'Empieza un campamento nuevo y quédate con lo que este te enseñó: cada venta paga más, para siempre.',
    'Sales now': 'Ventas ahora', 'In a new camp': 'En un campamento nuevo',
    'You also get {n} seeds for the upgrades below.': 'También recibes {n} semillas para las mejoras de abajo.',
    'Your cash, pads and helpers start over. Legacy, seeds, upgrades, passes and boosts stay.':
      'Tu dinero, tus placas y tus ayudantes vuelven a empezar. El Legado, las semillas, las mejoras, los pases y los impulsos se quedan.',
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
    'Head start': 'Ventaja inicial', 'A new camp begins with {v} in cash': 'Un campamento nuevo empieza con {v} en dinero',
    'Old friends': 'Viejos amigos', 'A new camp begins with helpers already hired': 'Un campamento nuevo empieza con ayudantes ya contratados',
    'Strong arms': 'Brazos fuertes', 'Your axe hits 50% harder and you carry 4 more': 'Tu hacha pega 50% más fuerte y cargas 4 más',
    'Seasoned crew': 'Equipo con oficio', 'Helpers work 20% faster': 'Los ayudantes trabajan 20% más rápido',
    'Deep roots': 'Raíces hondas', 'Trees grow back 20% faster': 'Los árboles vuelven a crecer 20% más rápido',
    'Word of mouth': 'De boca en boca', 'Customers arrive 20% sooner': 'Los clientes llegan 20% antes',
    'Good name': 'Buena fama', 'Everything sells for 25% more': 'Todo se vende 25% más caro',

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
    'This deletes your whole camp, Legacy too. Click again to confirm.': 'Esto borra todo tu campamento, también el Legado. Haz clic otra vez para confirmar.',
    'Full screen': 'Pantalla completa',

    // what a pad does (game.js DOES)
    '{n} more trees to cut': '{n} árboles más para talar', 'You carry {n} more': 'Cargas {n} más', 'Your axe hits {n}% harder': 'Tu hacha pega un {n}% más fuerte',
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
    'Stand at the counter to serve customers': 'Párate en el mostrador para atender a los clientes', 'Serve customers': 'Atiende clientes',
    'Serve': 'Atender', 'TIMBER!': '¡ÁRBOL VA!', 'Stock {n}': 'Stock {n}', 'Serving speed': 'Atención rápida', 'Bigger sign': 'Letrero más grande', 'Advertising': 'Publicidad',
    'Serving customers': 'Atendiendo clientes', 'Waiting: the shelf is full': 'Esperando: el estante está lleno',

    // rewarded ads (tycoon-ads.js)
    'Collect!': '¡Recoge!', 'Level {l}!': '¡Nivel {l}!', '+1 helper': '+1 ayudante', 'Buy now': 'Comprar ya',
    'YOUR GEAR': 'TUS HERRAMIENTAS', 'SHOP': 'TIENDA', 'CREW': 'EQUIPO',
    'Free cash': 'Dinero gratis', '2x for 3 min': '2x por 3 min', 'AD': 'ANUNCIO', 'Watch ad: +25%': 'Ver anuncio: +25%',
    'Watch an ad for free cash': 'Ver un anuncio para dinero gratis', 'Watch an ad: 2x for 3 minutes': 'Ver un anuncio: 2x por 3 minutos'
  });
})();
