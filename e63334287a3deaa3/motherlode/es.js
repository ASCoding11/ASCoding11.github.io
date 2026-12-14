// Motherlode in Spanish (see the comment at the top of ../lang.js). English → Spanish, in our own words.
// The mines and ores are translated too; the game's name stays as it is.
(function () {
  if (!window.BackRoomLang) return;
  BackRoomLang.add({
    // page and HUD
    'A bright idle mining tycoon: tap your miners, run the lift, sell the ore, hire managers and dig ever deeper.': 'Un magnate minero colorido: toca a tus mineros, maneja el ascensor, vende el mineral, contrata gerentes y cava cada vez más hondo.',
    'The mine, drawn side-on: tap a miner to dig, tap a level button to upgrade': 'La mina vista de costado: toca a un minero para cavar y un botón de nivel para mejorar',
    'Get cash': 'Conseguir dinero', 'Settings': 'Ajustes', 'Stars': 'Estrellas', 'Mines': 'Minas', 'Trophies': 'Trofeos', 'Shop': 'Tienda', 'Close': 'Cerrar',
    'x{m} income': 'ingresos x{m}',
    // the mine
    'LV': 'NV', 'TAP!': '¡TOCA!', 'HIRE': 'CONTRATAR', 'FULL': 'LLENO', 'LIFT': 'ASCENSOR', 'WAREHOUSE': 'DEPÓSITO', 'Too slow!': '¡Muy lento!',
    'BUILD SHAFT {n}': 'CONSTRUIR POZO {n}', 'Dig!': '¡Cava!', 'Hurry!': '¡Rápido!', 'Faster!': '¡Más rápido!',
    'Shaft {n}': 'Pozo {n}', 'The lift': 'El ascensor', 'The warehouse': 'El depósito',
    // juice and messages
    'Output x2!': '¡Producción x2!', 'Load x2!': '¡Carga x2!', '{n} reached level {l}': '{n} llegó al nivel {l}',
    'Shaft {n} is open!': '¡El pozo {n} está abierto!', 'Tap the miner to start digging.': 'Toca al minero para empezar a cavar.',
    'Manager hired!': '¡Gerente contratado!', 'Shaft {n} now digs by itself, even while you’re away.': 'El pozo {n} ahora cava solo, incluso cuando no estás.',
    '+50% load, and a power to use.': '+50% de carga y un poder para usar.',
    'Goal done!': '¡Meta cumplida!', 'Trophy: {n}': 'Trofeo: {n}', '+2% income for good': '+2% de ingresos para siempre',
    'Not enough cash': 'Falta dinero', 'You need {c} more.': 'Te faltan {c}.',
    'Welcome to Motherlode!': '¡Bienvenido a Motherlode!', 'Tap the miner to dig. Every tap pays!': 'Toca al minero para cavar. ¡Cada toque paga!',
    // panel
    '{o} · {d} m deep': '{o} · {d} m de profundidad', 'Brings ore up from every shaft': 'Sube el mineral de todos los pozos', 'Carries ore to the truck and sells it': 'Lleva el mineral al camión y lo vende',
    'Level {n}': 'Nivel {n}', 'Level {n}:': 'Nivel {n}:', 'output x2': 'producción x2', 'load x2': 'carga x2', 'Top level': 'Nivel máximo', 'Max': 'Máx',
    'Output': 'Producción', 'Miners': 'Mineros', 'Crate holds': 'El cajón guarda', 'Load per trip': 'Carga por viaje', 'Speed': 'Velocidad', 'Moves about': 'Mueve unos',
    'Workers': 'Trabajadores', 'Each carries': 'Cada uno lleva', 'Sells about': 'Vende unos', 'Upgrade x{n}': 'Mejorar x{n}', '{c} more': 'faltan {c}',
    'Shaft manager': 'Gerente del pozo', 'Lift boss': 'Jefe del ascensor', 'Warehouse boss': 'Jefe del depósito',
    'Dig Rush': 'Fiebre de cavar', 'Express': 'Exprés', 'Hustle': 'A toda prisa',
    'Digs for you, even while you’re away. No more tapping!': 'Cava por ti, incluso cuando no estás. ¡Se acabó tocar!',
    '+50% load and a speed power.': '+50% de carga y un poder de velocidad.', 'Hire': 'Contratar',
    'On: {s}': 'Activo: {s}', 'Rest: {s}': 'Descanso: {s}', 'Ready!': '¡Listo!', '{p}: double speed for 30 s.': '{p}: el doble de rápido durante 30 s.',
    'No manager yet: the miners only dig when you tap them.': 'Todavía sin gerente: los mineros solo cavan cuando los tocas.',
    'The shafts are the slowest part of this mine: upgrading them earns more right away.': 'Los pozos son lo más lento de esta mina: mejorarlos da más dinero enseguida.',
    'This is the slowest part of the mine: upgrade it first!': 'Esto es lo más lento de la mina: ¡mejóralo primero!',
    // mines
    'You are here': 'Estás aquí', 'Go there': 'Ir allí', 'Open for {c}': 'Abrir por {c}', 'Open {n} first': 'Primero abre {n}',
    '{n} of {t} shafts · {r}': '{n} de {t} pozos · {r}', 'Ore worth {x} times more': 'Mineral que vale {x} veces más',
    'Every open mine keeps digging while you look at another one. Cash is shared.': 'Cada mina abierta sigue cavando mientras miras otra. El dinero es compartido.',
    '{n} is open!': '¡{n} está abierta!', 'A whole new mine. Ore here is worth far more.': 'Una mina nueva. Aquí el mineral vale mucho más.',
    'Sunny Hollow': 'Hondonada Soleada', 'Ruby Ridge': 'Cresta Rubí', 'Frostfang Peak': 'Pico Colmillo Helado',
    // ores
    'Coal': 'Carbón', 'Copper': 'Cobre', 'Iron': 'Hierro', 'Silver': 'Plata', 'Gold': 'Oro', 'Ruby': 'Rubí', 'Emerald': 'Esmeralda', 'Diamond': 'Diamante',
    // goals
    'Reward: {c}': 'Premio: {c}',
    'Tap the miner to dig': 'Toca al minero para cavar', 'Sell your first ore': 'Vende tu primer mineral', 'Upgrade Shaft 1': 'Mejora el pozo 1',
    'Get Shaft 1 to level 5': 'Lleva el pozo 1 al nivel 5', 'Hire a manager for Shaft 1': 'Contrata un gerente para el pozo 1', 'Upgrade the lift': 'Mejora el ascensor',
    'Upgrade the warehouse': 'Mejora el depósito', 'Shaft 1 to level 10: output x2': 'Pozo 1 al nivel 10: producción x2', 'Build Shaft 2': 'Construye el pozo 2',
    'Hire a manager for Shaft 2': 'Contrata un gerente para el pozo 2', 'Earn $5K in all': 'Gana $5K en total', 'Build Shaft 3': 'Construye el pozo 3',
    'Use a manager’s power': 'Usa el poder de un gerente', 'Get the lift to level 25': 'Lleva el ascensor al nivel 25', 'Build Shaft 4': 'Construye el pozo 4',
    'Earn $1M in all': 'Gana $1M en total', 'Build Shaft 5': 'Construye el pozo 5', 'Open Ruby Ridge': 'Abre Cresta Rubí', 'Cash in for Stars': 'Canjea por Estrellas',
    'Earn {c} in all': 'Gana {c} en total',
    // trophies
    'Each trophy adds 2% to all your income, for good. You have {n}: +{p}%.': 'Cada trofeo suma un 2% a todos tus ingresos, para siempre. Tienes {n}: +{p}%.',
    'Tap happy': 'Dedo feliz', 'Tap 100 times': 'Toca 100 veces', 'Pickaxe pro': 'Experto del pico', 'Tap 1,000 times': 'Toca 1000 veces',
    'Going down': 'Para abajo', 'Build 3 shafts in a mine': 'Construye 3 pozos en una mina', 'Deep diver': 'Buzo profundo', 'Build 6 shafts in a mine': 'Construye 6 pozos en una mina',
    'Rock bottom': 'Hasta el fondo', 'Build every shaft in a mine': 'Construye todos los pozos de una mina', 'Fifty up': 'Cincuenta arriba', 'Any shaft to level 50': 'Un pozo al nivel 50',
    'Century': 'Centenario', 'Any shaft to level 100': 'Un pozo al nivel 100', 'Bosses': 'Jefazos', 'Hire 5 managers': 'Contrata 5 gerentes',
    'First grand': 'Primeros mil', 'Earn $1K': 'Gana $1K', 'Millionaire': 'Millonario', 'Earn $1M': 'Gana $1M', 'Billionaire': 'Milmillonario', 'Earn $1B': 'Gana $1B',
    'Trillionaire': 'Billonario', 'Earn $1T': 'Gana $1T', 'Red rocks': 'Rocas rojas', 'Ice cold': 'Helado', 'Open Frostfang Peak': 'Abre Pico Colmillo Helado',
    'Fresh start': 'Nuevo comienzo', 'Cash in for Stars once': 'Canjea por Estrellas una vez', 'Power hour': 'Hora del poder', 'Use manager powers 10 times': 'Usa poderes de gerente 10 veces',
    // stars
    'Every Star adds 10% to all your income, for good. Yours: +{p}%.': 'Cada Estrella suma un 10% a todos tus ingresos, para siempre. Las tuyas: +{p}%.',
    'Cash in now for {n} Stars': 'Canjea ahora por {n} Estrellas',
    'Stars come from what you earn (not bought cash). Cashing in starts every mine again from Shaft 1, and keeps your Stars, trophies, goals and boosts.': 'Las Estrellas salen de lo que ganas (no del dinero comprado). Canjear empieza cada mina de nuevo desde el pozo 1 y guarda tus Estrellas, trofeos, metas y potenciadores.',
    'Cash in for {n} ⭐': 'Canjear por {n} ⭐', 'Earn more first (at least {n} Stars)': 'Primero gana más (al menos {n} Estrellas)',
    'Sure? Tap again to cash in': '¿Seguro? Toca otra vez para canjear', '+{n} Stars!': '¡+{n} Estrellas!', 'Everything earns {p}% more now.': 'Ahora todo gana un {p}% más.',
    // settings
    'Sound': 'Sonido', 'Music': 'Música', 'Graphics': 'Gráficos', 'Low': 'Bajos', 'Medium': 'Medios', 'High': 'Altos', 'Numbers': 'Números', 'Language': 'Idioma',
    'Save code': 'Código de guardado', 'Copy this code to move your mine to another browser, or paste a code and load it.': 'Copia este código para llevar tu mina a otro navegador, o pega un código y cárgalo.',
    'Show my code': 'Ver mi código', 'Load this code': 'Cargar este código', 'Start over': 'Empezar de nuevo', 'Sure? Everything goes. Tap again.': '¿Seguro? Se borra todo. Toca otra vez.',
    'That code didn’t work': 'Ese código no funcionó', 'Check you copied all of it.': 'Revisa que lo copiaste entero.', 'Save loaded': 'Partida cargada', 'A fresh start': 'Un comienzo nuevo',
    // welcome back
    'Welcome back': 'Bienvenido de nuevo', 'Welcome back! You were away for {t}.': '¡Bienvenido de nuevo! Estuviste fuera {t}.', 'Your managers kept digging:': 'Tus gerentes siguieron cavando:',
    'Idle Pro: away earnings at 100%, up to 48 hours.': 'Idle Pro: ganancias en ausencia al 100%, hasta 48 horas.',
    'Away earnings are 50% of what the managed shafts make, up to 24 hours.': 'Las ganancias en ausencia son el 50% de lo que hacen los pozos con gerente, hasta 24 horas.',
    'Collect!': '¡Cobrar!'
  });
})();
