// Heartwood in Spanish (see the comment at the top of ../lang.js). English → Spanish, in our own words.
// Text that changes every frame (the goal pill, labels over the camp, toasts) is put together by js/game.js with
// BackRoomLang.t(), so every one of those strings is here too.
(function () {
  if (!window.BackRoomLang) return;
  BackRoomLang.add({
    // title card
    'Heartwood': 'Heartwood', 'The lumber camp': 'El aserradero del bosque', 'Chop. Carry. Cash in.': 'Tala. Carga. Cobra.',
    'Walk up to a tree': 'Acércate a un árbol', 'Take logs to the sawmill': 'Lleva los troncos al aserradero',
    'Sell the planks': 'Vende los tablones', 'Build your camp': 'Arma tu campamento',
    "Your axe swings by itself. Stand on the yellow pads to build things and hire helpers who keep the camp going, even while you're away.":
      'Tu hacha golpea sola. Párate en las placas amarillas para construir y contratar ayudantes que mantienen el campamento andando, incluso cuando no estás.',
    'or the arrow keys to walk': 'o las flechas para caminar', 'Drag anywhere to walk': 'Arrastra en cualquier lado para caminar',
    'Play': 'Jugar',

    // top bar and buttons
    'Back to the Back Room': 'Volver al Back Room', 'Sound on or off': 'Sonido sí o no', 'Settings': 'Ajustes', 'Shop': 'Tienda',
    'Get cash': 'Conseguir dinero', '2x boost': 'Impulso 2x', 'Close': 'Cerrar', 'Done': 'Listo',

    // the goal pill and the tutorial
    'Bring the logs to the sawmill': 'Lleva los troncos al aserradero', 'Pick up the planks': 'Recoge los tablones',
    'Sell the planks at the market': 'Vende los tablones en el mercado', 'Collect your money': 'Recoge tu dinero',
    'Stand on a yellow pad to build': 'Párate en una placa amarilla para construir',
    'Next: {n}': 'Siguiente: {n}', 'Ready! Stand on its pad': '¡Listo! Párate en su placa', '{m} to go': 'Faltan {m}',
    'Keep the camp growing': 'Sigue haciendo crecer el campamento', 'Visit the Legacy stone': 'Visita la piedra del Legado',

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
    'Pine': 'Pino', 'Oak': 'Roble', 'Maple': 'Arce', 'Redwood': 'Secuoya', 'Logs': 'Troncos',
    'Sawmill': 'Aserradero', 'Workshop': 'Taller', 'Market': 'Mercado',

    // toasts
    '{a} is open!': '¡Ya puedes entrar a {a}!', 'A lumberjack joined your camp!': '¡Un leñador se sumó a tu campamento!',
    'A carrier joined your camp!': '¡Un cargador se sumó a tu campamento!', 'A cashier joined your camp!': '¡Un cajero se sumó a tu campamento!',
    '{n}: level {l}': '{n}: nivel {l}', '{n}: done!': '{n}: ¡listo!', '2x sales boost on!': '¡Ventas x2 activadas!',
    'A new camp, with +{n} Legacy!': '¡Un campamento nuevo, con +{n} de Legado!',

    // welcome back
    'Welcome back!': '¡Bienvenido de vuelta!', 'Collect': 'Cobrar', 'You were away for {t}.': 'Estuviste fuera {t}.',
    'Your helpers kept the camp going at {p}%.': 'Tus ayudantes mantuvieron el campamento al {p}%.',

    // Legacy
    'Plant a Legacy forest': 'Planta un bosque de Legado', 'Start a new camp': 'Empezar un campamento nuevo',
    'Start a fresh camp with the forest you have grown inside you: every sale pays more, for good.':
      'Empieza un campamento nuevo con el bosque que llevas dentro: cada venta paga más, para siempre.',
    'Your cash, pads and helpers start over. Legacy, passes and boosts stay.':
      'Tu dinero, tus placas y tus ayudantes vuelven a empezar. El Legado, los pases y los impulsos se quedan.',
    'Income +{a}% now, +{b}% after.': 'Ingresos +{a}% ahora, +{b}% después.',
    'Earn {m} in one camp to plant a Legacy forest': 'Gana {m} en un campamento para plantar un bosque de Legado',
    'Legacy at {m} earned this run': 'Legado al ganar {m} en esta partida', 'Legacy: {n} points, income +{p}%': 'Legado: {n} puntos, ingresos +{p}%',
    'A fresh start': 'Un nuevo comienzo',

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
    'Full screen': 'Pantalla completa'
  });
})();
