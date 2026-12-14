// Heartwood in Spanish (see the comment at the top of ../lang.js). English → Spanish, in our own words.
// The customers' names (Harbour Builders, ...) are invented and stay as they are.
(function () {
  if (!window.BackRoomLang) return;
  BackRoomLang.add({
    // page, top bar, title card
    'The forest camp': 'El campamento del bosque', 'Sound on or off': 'Sonido sí o no', 'Back to the Back Room': 'Volver al Back Room',
    'Departments': 'Departamentos', 'Close': 'Cerrar', 'Turn left': 'Girar a la izquierda', 'Turn right': 'Girar a la derecha',
    'Zoom in': 'Acercar', 'Zoom out': 'Alejar', 'Back to the camp': 'Volver al campamento', 'Save text': 'Texto de la partida',
    'Heartwood': 'Heartwood', 'A forestry tycoon': 'Un magnate de la madera',
    'Start with one axe and one pine tree. Chop it, sell the logs, hire a crew, and grow a timber company that runs itself: lumberjacks, trucks, a sawmill and a workshop, over three forests.':
      'Empiezas con un hacha y un pino. Tálalo, vende los troncos, contrata un equipo y haz crecer una maderera que funciona sola: leñadores, camiones, un aserradero y un taller, en tres bosques.',
    'Click': 'Haz clic en', 'Tap': 'Toca',
    'a tree to walk over and chop it. Hold to keep chopping.': 'un árbol para ir hasta él y talarlo. Mantén pulsado para seguir talando.',
    'Pick up the logs and take them to the yard to sell them.': 'Recoge los troncos y llévalos al corralón para venderlos.',
    "Spend the money on the dock at the bottom: crews, haulage, the sawmill. The red dot shows what's holding the camp back.":
      'Gasta el dinero en la barra de abajo: equipos, transporte, el aserradero. El punto rojo muestra qué frena al campamento.',
    'Drag to move the camera, right-drag or Q and E to turn it, the wheel to zoom.': 'Arrastra para mover la cámara, arrastra con el botón derecho o usa Q y E para girarla, y la rueda para acercar.',
    'Start': 'Empezar', 'Next': 'Siguiente', 'Chop': 'Talar', '$0.00 a second': '$0.00 por segundo', '{m} a second': '{m} por segundo',

    // welcome back, settings
    'Welcome back': 'Bienvenido de vuelta', 'Collect': 'Cobrar', 'You were away for {t}.': 'Estuviste fuera {t}.',
    'Your managed departments kept working at {p}% while you were gone.': 'Tus departamentos con gerente siguieron trabajando al {p}% mientras no estabas.',
    'Nothing was earned: only departments with a manager keep working while you are away. Hire managers in each department panel.':
      'No ganaste nada: solo los departamentos con gerente trabajan mientras no estás. Contrata gerentes en el panel de cada departamento.',
    'Settings': 'Ajustes', 'Shop': 'Tienda', 'Done': 'Listo', 'Graphics': 'Gráficos', 'Low': 'Bajos', 'Medium': 'Medios', 'High': 'Altos',
    'Sound effects': 'Efectos de sonido', 'Music': 'Música', 'Big numbers': 'Números grandes', 'Language': 'Idioma', 'Save': 'Partida',
    'Your camp saves itself every few seconds in this browser. Copy the save text to keep it or move it to another browser.':
      'Tu campamento se guarda solo cada pocos segundos en este navegador. Copia el texto de la partida para guardarlo o pasarlo a otro navegador.',
    'Copy save text': 'Copiar texto de la partida', 'Load save text': 'Cargar texto de la partida', 'Full screen': 'Pantalla completa',
    'Load this save': 'Cargar esta partida', 'Start over': 'Empezar de nuevo', 'Reset everything': 'Borrar todo',
    'Save text copied': 'Texto de la partida copiado', 'Paste a save text, then load it.': 'Pega un texto de partida y luego cárgalo.',
    'That save text could not be read.': 'No se pudo leer ese texto de partida.', 'Save loaded': 'Partida cargada',
    'This deletes your whole company, Legacy too. Click again to confirm.': 'Esto borra toda tu empresa, también el Legado. Pulsa otra vez para confirmar.',
    'A fresh start': 'Un nuevo comienzo',

    // the world, hints and tooltips
    '/s': '/s', '+{n} logs': '+{n} troncos', '{n} logs for sale': '{n} troncos a la venta',
    'Your arms are full: take the logs to the yard': 'Tienes los brazos llenos: lleva los troncos al corralón',
    '{tree} is too hard for your {tool}. You need the {need}.': '{tree} es demasiado duro para tu {tool}. Necesitas: {need}.',
    'That tree is still growing': 'Ese árbol todavía está creciendo', '{tree} sapling: {p}% grown': 'Brote de {tree}: {p}% crecido',
    'click to chop': 'clic para talar', 'needs the {tool}': 'necesita: {tool}', '{n} logs · click to pick up': '{n} troncos · clic para recoger',
    'click to sell your logs': 'clic para vender tus troncos', 'Forest pile: {n} logs': 'Pila del bosque: {n} troncos',
    'Your cabin': 'Tu cabaña', 'You': 'Tú',
    'Click the pine tree to walk over and chop it': 'Haz clic en el pino para ir hasta él y talarlo',
    'Tap the pine tree to walk over and chop it': 'Toca el pino para ir hasta él y talarlo',
    'Keep tapping the tree (or hold) to chop it down': 'Sigue tocando el árbol (o mantén pulsado) hasta derribarlo',
    'Keep clicking the tree (or hold the button) to chop it down': 'Sigue haciendo clic en el árbol (o mantén el botón) hasta derribarlo',
    'Click the yard to sell your logs': 'Haz clic en el corralón para vender tus troncos', 'Tap the yard to sell your logs': 'Toca el corralón para vender tus troncos',
    'Click the logs to pick them up': 'Haz clic en los troncos para recogerlos', 'Tap the logs to pick them up': 'Toca los troncos para recogerlos',
    'You can afford a better axe: open Tools': 'Te alcanza para un hacha mejor: abre Herramientas',
    'Hire a lumberjack: open Lumberjacks': 'Contrata un leñador: abre Leñadores',
    'Hire a hauler: open Haulage, so the logs reach the yard without you': 'Contrata un transportista: abre Transporte, así los troncos llegan al corralón sin ti',
    'Your lumberjack stacks logs on the forest pile. Keep chopping to save up for a hauler.': 'Tu leñador apila troncos en la pila del bosque. Sigue talando para juntar para un transportista.',
    'The camp runs itself now. The red dot on the dock shows what is holding it back.': 'El campamento ya funciona solo. El punto rojo de la barra muestra qué lo frena.',
    'Grow the company as big as you like': 'Haz crecer la empresa todo lo que quieras',
    'Earnings ×{m}': 'Ganancias ×{m}', 'Earnings ×2': 'Ganancias ×2',

    // events and toasts
    'Timber!': '¡Árbol va!', 'Rare find: <b>{tree}</b>! It paid {m} on the spot.': '¡Hallazgo raro: <b>{tree}</b>! Pagó {m} en el acto.',
    'New in the journal: <b>{tree}</b>': 'Nuevo en el diario: <b>{tree}</b>',
    '<b>{d}</b> level {n}: milestone! Twice as fast.': '<b>{d}</b> nivel {n}: ¡hito! El doble de rápido.',
    'Your first lumberjack is on the way': 'Tu primer leñador está en camino', 'A hauler starts carrying logs to the yard': 'Un transportista empieza a llevar troncos al corralón',
    'The sawmill is going up': 'Se está levantando el aserradero', 'The workshop is going up': 'Se está levantando el taller',
    'Planters start a nursery': 'Los plantadores arman un vivero', 'Built: <b>{b}</b>': 'Construido: <b>{b}</b>',
    'New tool: <b>{tool}</b>': 'Herramienta nueva: <b>{tool}</b>', 'Hired: <b>{m}</b>': 'Contratado: <b>{m}</b>',
    'Contract done for <b>{c}</b>: +{m}': 'Contrato cumplido para <b>{c}</b>: +{m}', 'Done: {o} <b>+{m}</b>': 'Hecho: {o} <b>+{m}</b>',
    'Achievement: <b>{a}</b> · prices +1%': 'Logro: <b>{a}</b> · precios +1%', 'A boost has run out': 'Se terminó un impulso',
    'Welcome to <b>{r}</b>': 'Bienvenido a <b>{r}</b>',

    // department panels
    'level {n}': 'nivel {n}', 'Not started': 'Sin empezar', 'Locked: {why}': 'Bloqueado: {why}',
    'Lumberjacks': 'Leñadores', 'Felling power': 'Fuerza de tala', 'hits/s each': 'golpes/s cada uno', 'Forest pile': 'Pila del bosque',
    'Vehicles': 'Vehículos', 'Each load': 'Cada carga', 'logs': 'troncos', 'Trip': 'Viaje', 'In the yard': 'En el corralón',
    'Price boost': 'Aumento de precio', 'Logs waiting': 'Troncos esperando', 'Planks waiting': 'Tablones esperando', 'Tree spots': 'Lugares para árboles',
    'Regrowth': 'Rebrote', 'Logs per tree': 'Troncos por árbol', 'Can handle': 'Puede manejar', 'Doing now': 'Haciendo ahora',
    'This is the bottleneck.': 'Este es el cuello de botella.', 'The whole camp moves at its pace: upgrade it first.': 'Todo el campamento va a su ritmo: mejóralo primero.',
    'Holding the camp back now:': 'Lo que frena al campamento ahora:', 'Routing': 'Reparto', 'Automatic': 'Automático', 'Fixed share': 'Parte fija',
    'The haulers keep about 20 seconds of sawing waiting at the mill and take the rest to the yard as logs.':
      'Los transportistas dejan unos 20 segundos de aserrado esperando en el aserradero y llevan el resto al corralón como troncos.',
    'The mill keeps the workshop stocked and sends the other planks to the yard.': 'El aserradero mantiene surtido el taller y manda los demás tablones al corralón.',
    'Share of the logs sent to the mill:': 'Parte de los troncos que va al aserradero:', 'Share of the planks sent to the workshop:': 'Parte de los tablones que va al taller:',
    'Upgrade': 'Mejorar', 'Level {a} → {b}': 'Nivel {a} → {b}', 'Start the {d}': 'Empezar: {d}',
    'You have {c}: {need} more to go.': 'Tienes {c}: te faltan {need}.', 'Milestones: each doubles the speed': 'Hitos: cada uno duplica la velocidad',
    'One more lumberjack every 5 levels (up to 10).': 'Un leñador más cada 5 niveles (hasta 10).',
    'Another vehicle at 25, 100 and 400. Bigger vehicles at 10, 25, 50, 100 and 200.': 'Otro vehículo en 25, 100 y 400. Vehículos más grandes en 10, 25, 50, 100 y 200.',
    'More tree spots at 10, 25, 50 and 100.': 'Más lugares para árboles en 10, 25, 50 y 100.', 'A bigger yard at 10, 25, 50 and 100.': 'Un corralón más grande en 10, 25, 50 y 100.',
    'A second saw line at 25, an automated mill at 100.': 'Una segunda línea de sierra en 25, un aserradero automático en 100.',
    'A furniture factory at 25.': 'Una fábrica de muebles en 25.', 'Manager': 'Gerente',
    'Keeps this department working while you are away, +10% always, and: {a} for {s} s.': 'Mantiene este departamento trabajando mientras no estás, +10% siempre, y además: {a} durante {s} s.',
    'Go': 'Usar', 'Hire': 'Contratar', 'Start the department to hire its manager.': 'Empieza el departamento para contratar a su gerente.', 'Show me': 'Mostrar',
    'Haulage level 5 first': 'Primero Transporte nivel 5', 'Sawmill level 10 first': 'Primero Aserradero nivel 10', 'Hire a lumberjack first': 'Primero contrata un leñador',
    'Build the dirt road first': 'Primero construye el camino de tierra', 'Haulage level 1 first': 'Primero Transporte nivel 1',
    'Lumberjacks level 5 first': 'Primero Leñadores nivel 5', 'Forestry level 5 first': 'Primero Forestación nivel 5',
    'Lumber yard level 25 first': 'Primero Corralón nivel 25', 'Lumber yard level 50 first': 'Primero Corralón nivel 50',

    // tools, builds, contracts
    'Tools': 'Herramientas', 'Your own tool. Your lumberjacks get the same kit, so a better tool speeds up the whole crew too.':
      'Tu propia herramienta. Tus leñadores usan el mismo equipo, así que una herramienta mejor acelera a todo el equipo.',
    'Golden axe': 'Hacha dorada', 'your own hits do double damage': 'tus golpes hacen el doble de daño', 'Buy the {tool}': 'Comprar: {tool}',
    '{d} damage every {s} s': '{d} de daño cada {s} s', 'You have the best tool there is.': 'Tienes la mejor herramienta que existe.',
    'Every tool': 'Todas las herramientas', 'can cut {list}': 'corta {list}', 'You carry up to {n} logs at a time; each new tool adds 2.': 'Llevas hasta {n} troncos a la vez; cada herramienta nueva suma 2.',
    'Builds': 'Obras', 'One-off buildings for this forest. Each one does one thing for good.': 'Edificios únicos para este bosque. Cada uno hace una cosa para siempre.',
    'Company': 'Empresa', '{a} for {s} s, in every forest.': '{a} durante {s} s, en todos los bosques.',
    'Contracts': 'Contratos', '{n} finished': '{n} cumplidos',
    'Customers who want a batch of one thing. Everything your yard sells counts toward them, and each one pays a bonus when it is done.':
      'Clientes que quieren un lote de una sola cosa. Todo lo que vende tu corralón cuenta, y cada uno paga un extra al cumplirse.',
    '{sp} logs': 'Troncos de {sp}', '{sp} planks': 'Tablones de {sp}', 'Sell {n} {what} in {r}': 'Vende {n} × {what} en {r}',
    'Swap': 'Cambiar', 'You can swap a contract again in': 'Podrás cambiar un contrato otra vez en',

    // journal and achievements
    'Journal': 'Diario', '{a} of {b} found': '{a} de {b} encontrados', 'Trees': 'Árboles', 'Achievements': 'Logros',
    'Every tree that grows back has a chance to be rare. Odds, for each regrown tree:': 'Cada árbol que vuelve a crecer puede salir raro. Probabilidad, por cada árbol que rebrota:',
    '1 in {n} · pays {m}× its logs when felled': '1 en {n} · paga {m}× sus troncos al talarlo',
    "Finish a forest's page for a lasting price bonus: +2% for every species, +5% for every golden-bark, +8% for every ancient.":
      'Completa la página de un bosque para un aumento de precios permanente: +2% por cada especie, +5% por cada corteza dorada, +8% por cada ancestral.',
    'Now: ×{m}': 'Ahora: ×{m}', 'a log': 'el tronco', 'not found yet': 'sin encontrar todavía',
    'Each achievement adds 1% to every price, for good.': 'Cada logro suma 1% a todos los precios, para siempre.',

    // stats
    'Stats': 'Datos', 'What each department could move, and what it is moving now. The red row is the bottleneck.':
      'Lo que cada departamento podría mover y lo que mueve ahora. La fila roja es el cuello de botella.',
    'Can': 'Puede', 'Now': 'Ahora', 'Piles': 'Pilas', 'Logs at the mill': 'Troncos en el aserradero', 'Planks at the workshop': 'Tablones en el taller',
    'In the yard, for sale': 'En el corralón, a la venta', 'Earning now': 'Ganando ahora', 'This run': 'Esta partida', 'All time': 'En total',
    'Trees felled': 'Árboles talados', 'By your own hand': 'Con tus propias manos', 'Played': 'Tiempo jugado',

    // legacy
    'Legacy': 'Legado', '{n} points to spend': '{n} puntos para gastar',
    'Restructure the company: sell everything and start again from one axe, with Legacy points that make every future run faster.':
      'Reestructura la empresa: vende todo y empieza otra vez con un hacha, con puntos de Legado que hacen más rápida cada partida futura.',
    'This run has earned': 'Esta partida ganó', 'Legacy points now': 'Puntos de Legado ahora',
    "Points = 10 × the square root of this run's earnings in millions. You need at least 10 (a $1M run).":
      'Puntos = 10 × la raíz cuadrada de lo ganado en esta partida, en millones. Necesitas al menos 10 (una partida de $1M).',
    'Resets:': 'Se reinicia:', 'cash, departments, builds, managers, forests opened, contracts': 'dinero, departamentos, obras, gerentes, bosques abiertos, contratos',
    'Keeps:': 'Se mantiene:', 'Legacy points and upgrades, journal, achievements, lifetime earnings, settings, bought boosts':
      'puntos y mejoras de Legado, diario, logros, ganancias totales, ajustes, impulsos comprados',
    'Sure? Click again to restructure': '¿Seguro? Pulsa otra vez para reestructurar', 'Restructure for {n} points': 'Reestructurar por {n} puntos',
    'Legacy upgrades': 'Mejoras de Legado', 'pts': 'pts', 'A new start, with <b>{n} Legacy points</b> to spend': 'Un nuevo comienzo, con <b>{n} puntos de Legado</b> para gastar',

    // map
    'Map': 'Mapa', 'Every forest you open keeps working while you look at another one.': 'Cada bosque que abres sigue trabajando mientras miras otro.',
    'You are here.': 'Estás aquí.', 'Go there': 'Ir allí', 'earned': 'ganado', 'Open it': 'Abrirlo', 'prices there ×{m}': 'precios allí ×{m}',

    // trees, rare trees, products
    'Pine': 'Pino', 'Birch': 'Abedul', 'Oak': 'Roble', 'Maple': 'Arce', 'Cedar': 'Cedro', 'Walnut': 'Nogal', 'Redwood': 'Secuoya',
    'Ironbark': 'Corteza de hierro', 'Elderwood': 'Madera anciana', 'Golden-bark': 'Corteza dorada', 'Ancient': 'Ancestral',
    'Crates': 'Cajones', 'Flooring': 'Pisos de madera', 'Furniture': 'Muebles', 'Fine furniture': 'Muebles finos', 'Shingles': 'Tejas de madera',
    'Cabinets': 'Gabinetes', 'Beams': 'Vigas', 'Engineered timber': 'Madera técnica', 'Heirloom pieces': 'Piezas de herencia',

    // tools
    'Basic axe': 'Hacha básica', 'Reinforced axe': 'Hacha reforzada', 'Steel axe': 'Hacha de acero', 'Logging axe': 'Hacha de leñador',
    'Chainsaw': 'Motosierra', 'Industrial chainsaw': 'Motosierra industrial', 'Racing chainsaw': 'Motosierra de carrera',
    'Compact harvester': 'Cosechadora compacta', 'Forestry harvester': 'Cosechadora forestal', 'Autonomous harvester': 'Cosechadora autónoma',

    // departments, their units and stages
    'Forestry': 'Forestación', 'growth': 'crecimiento', 'trees': 'árboles',
    'Planters and a nursery: trees grow back faster, more of them, and each gives more logs.': 'Plantadores y un vivero: los árboles vuelven a crecer más rápido, hay más y cada uno da más troncos.',
    'Lumberjack': 'Leñador', 'Lumberjacks walk to ripe trees and fell them. More levels: harder hits, faster walking, more crew.':
      'Los leñadores van hasta los árboles maduros y los talan. Más niveles: golpes más fuertes, pasos más rápidos, más gente.',
    'Haulage': 'Transporte', 'Moves logs from the forest pile to the mill and the yard. Wheelbarrow, cart, pickup, logging truck.':
      'Lleva troncos de la pila del bosque al aserradero y al corralón. Carretilla, carro, camioneta, camión maderero.',
    'Sawmill': 'Aserradero', 'Saws logs into planks: two planks per log, each worth as much as the log, so sawn wood sells for twice as much.':
      'Corta troncos en tablones: dos tablones por tronco, cada uno vale lo mismo que el tronco, así que la madera aserrada se vende al doble.',
    'Workshop': 'Taller', 'planks': 'tablones', 'Turns four planks into one finished piece: crates, flooring, furniture. Twice the planks’ value.':
      'Convierte cuatro tablones en una pieza terminada: cajones, pisos, muebles. El doble del valor de los tablones.',
    'Lumber yard': 'Corralón', 'loads': 'cargas', 'Sells what reaches the yard: raw logs, planks and goods. Capacity is in log loads a second.':
      'Vende lo que llega al corralón: troncos, tablones y productos. La capacidad se mide en cargas de troncos por segundo.',
    'Wheelbarrow': 'Carretilla', 'Handcart': 'Carro de mano', 'Pickup truck': 'Camioneta', 'Logging truck': 'Camión maderero',
    'Log trailer rig': 'Camión con acoplado', 'Freight train': 'Tren de carga', 'Roadside stand': 'Puesto al costado del camino',
    'Lumber store': 'Maderera', 'Warehouse': 'Depósito', 'Distribution depot': 'Centro de distribución', 'Export terminal': 'Terminal de exportación',
    'Bench saw': 'Sierra de banco', 'Twin saw line': 'Línea de sierra doble', 'Automated mill': 'Aserradero automático',
    'Furniture factory': 'Fábrica de muebles', 'Design studio': 'Estudio de diseño', 'Logging crew': 'Cuadrilla de tala',
    'Harvester crew': 'Cuadrilla con cosechadoras', 'Planter': 'Plantador', 'Nursery': 'Vivero', 'Tree farm': 'Granja de árboles',

    // builds
    'Tool shed': 'Galpón de herramientas', 'Tools cost 10% less': 'Las herramientas cuestan 10% menos',
    'Storage yard': 'Playa de acopio', 'Every log pile and stack holds twice as much': 'Cada pila de troncos y de tablones guarda el doble',
    'Dirt road': 'Camino de tierra', 'Haulage trips 25% faster': 'Viajes de transporte 25% más rápidos',
    'Bunkhouse': 'Barracón', 'One more lumberjack on the crew': 'Un leñador más en el equipo',
    'Greenhouse': 'Invernadero', 'Trees grow back 50% faster': 'Los árboles vuelven a crecer 50% más rápido',
    'Gravel road': 'Camino de ripio', 'Haulage trips 50% faster again': 'Viajes de transporte otro 50% más rápidos',
    'Company office': 'Oficina de la empresa', 'Everything sells for 10% more': 'Todo se vende 10% más caro',
    'Rail siding': 'Desvío ferroviario', 'The yard can sell twice as much': 'El corralón puede vender el doble',
    'Log flume': 'Canal de troncos', 'Logs float down to the mill: haulage twice as fast': 'Los troncos bajan flotando al aserradero: transporte el doble de rápido',

    // managers
    'The Forester': 'La guardabosques', 'Double felling speed': 'Tala al doble de velocidad', 'The Botanist': 'El botánico', 'Trees grow 4× as fast': 'Los árboles crecen 4× más rápido',
    'The Logistics Chief': 'La jefa de logística', 'Triple haulage': 'Transporte triple', 'The Mill Master': 'El maestro aserrador', 'Double sawing speed': 'Aserrado al doble de velocidad',
    'The Industrial Engineer': 'La ingeniera industrial', 'Double workshop output': 'El taller produce el doble', 'The Sales Director': 'El director de ventas', 'Prices +50%': 'Precios +50%',
    'The Accountant': 'La contadora', 'Upgrades 40% off': 'Mejoras con 40% de descuento',

    // forests
    'Pinewood Valley': 'Valle de los Pinos', 'A sunny valley of pine, birch and oak. Where it all starts.': 'Un valle soleado de pinos, abedules y robles. Donde empieza todo.',
    'Amberfall Hills': 'Colinas de Ámbar', 'Autumn hills of maple, cedar and walnut. Steep tracks slow every haul: build the flume.':
      'Colinas otoñales de arces, cedros y nogales. Las cuestas frenan cada viaje: construye el canal.',
    'Giantwood Reach': 'Bosque de Gigantes', 'Misty giants hundreds of years old. Chainsaws only, and they grow back slowly: forestry is everything.':
      'Gigantes entre la niebla con cientos de años. Solo motosierras, y vuelven a crecer despacio: la forestación lo es todo.',

    // legacy upgrades
    'Deep roots': 'Raíces profundas', 'Trees grow 20% faster': 'Los árboles crecen 20% más rápido',
    'Heartwood seed': 'Semilla de duramen', 'Every tree gives 10% more logs': 'Cada árbol da 10% más troncos',
    'Good name': 'Buen nombre', 'Old roads': 'Caminos viejos', 'Haulage 15% faster': 'Transporte 15% más rápido',
    'Family tools': 'Herramientas de familia', 'Start with the next tool already bought': 'Empiezas con la siguiente herramienta ya comprada',
    'Loyal crews': 'Equipos leales', 'Each region opens with Lumberjacks, Haulage and Yard at +5 levels': 'Cada región abre con Leñadores, Transporte y Corralón a +5 niveles',
    'Night shift': 'Turno noche', 'Offline earnings +10% efficiency': 'Ganancias sin conexión con +10% de eficiencia',
    'Thrift': 'Ahorro', 'Department upgrades 4% cheaper': 'Mejoras de departamento 4% más baratas',
    'Seasoned chiefs': 'Jefes con experiencia', 'Manager abilities last 25% longer': 'Las habilidades de los gerentes duran 25% más',
    'Company colours': 'Colores de la empresa', 'Green and gold banners and roofs at every camp': 'Banderas y techos verdes y dorados en cada campamento',

    // objectives
    'Chop down the pine tree by the cabin': 'Tala el pino junto a la cabaña', 'Take the logs to the yard and sell them': 'Lleva los troncos al corralón y véndelos',
    'Buy the Reinforced axe': 'Compra el hacha reforzada', 'Hire a lumberjack': 'Contrata un leñador', 'Hire a hauler with a wheelbarrow': 'Contrata un transportista con carretilla',
    'Upgrade the Lumber yard to level 5': 'Sube el Corralón a nivel 5', 'Plant faster: start Forestry': 'Planta más rápido: empieza Forestación',
    'Build the storage yard': 'Construye la playa de acopio', 'Lumberjacks to level 10: a second lumberjack joins': 'Leñadores a nivel 10: se suma un segundo leñador',
    'Hire your first manager': 'Contrata a tu primer gerente', 'Use a manager’s ability': 'Usa la habilidad de un gerente', 'Build the sawmill': 'Construye el aserradero',
    'Finish a contract': 'Cumple un contrato', 'Sawmill to level 10': 'Aserradero a nivel 10', 'Open the workshop': 'Abre el taller',
    'Open Amberfall Hills': 'Abre las Colinas de Ámbar', 'Find a rare tree': 'Encuentra un árbol raro', 'Earn $1M this run': 'Gana $1M en esta partida',
    'Restructure the company for Legacy points': 'Reestructura la empresa para ganar puntos de Legado', 'Open Giantwood Reach': 'Abre el Bosque de Gigantes',
    'Fill every page of the journal': 'Completa todas las páginas del diario',

    // achievements
    'First sale': 'Primera venta', 'Sell your first log': 'Vende tu primer tronco', 'Employer': 'Empleador', 'Hire your first lumberjack': 'Contrata a tu primer leñador',
    'Runs itself': 'Funciona sola', 'Have lumberjacks, haulage and a manager in one region': 'Ten leñadores, transporte y un gerente en una región',
    'Four figures': 'Cuatro cifras', 'Earn $1,000': 'Gana $1,000', 'Planks!': '¡Tablones!', 'Build a sawmill': 'Construye un aserradero',
    'Buy a chainsaw': 'Compra una motosierra', 'Heavy metal': 'Metal pesado', 'Buy a harvester': 'Compra una cosechadora',
    'Millionaire': 'Millonario', 'Earn $1M': 'Gana $1M', 'Timber baron': 'Barón de la madera', 'Earn $1B': 'Gana $1B',
    'Over the hill': 'Al otro lado de la colina', 'Open a second region': 'Abre una segunda región', 'Lucky strike': 'Golpe de suerte', 'Fell a rare tree': 'Tala un árbol raro',
    'Old soul': 'Alma vieja', 'Fell an Ancient tree': 'Tala un árbol ancestral', 'Field guide': 'Guía de campo', 'Find every species in a region': 'Encuentra todas las especies de una región',
    'Reliable': 'Confiable', 'Finish 10 contracts': 'Cumple 10 contratos', 'Well run': 'Bien manejado', 'Get any department to level 50': 'Lleva un departamento a nivel 50',
    'Industrial': 'Industrial', 'Get any department to level 100': 'Lleva un departamento a nivel 100', 'Full board': 'Directorio completo',
    'Hire all six managers in one region': 'Contrata a los seis gerentes en una región', 'Restructure the company once': 'Reestructura la empresa una vez',
    'A thousand trees': 'Mil árboles', 'Fell 1,000 trees': 'Tala 1,000 árboles', 'Among giants': 'Entre gigantes'
  });
})();
