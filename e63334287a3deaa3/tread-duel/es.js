// Tread Duel in Spanish (see the comment at the top of ../lang.js). English → Spanish, in our own words.
// The help text is split around its bold words, so each piece is translated to read right when the pieces are put
// back together.
(function () {
  if (!window.BackRoomLang) return;
  BackRoomLang.add({
    // page and top bar
    'Tread Duel: two tanks in a walled arena, seen from above': 'Tread Duel: dos tanques en una arena con muros, vista desde arriba',
    'Back to the Back Room': 'Volver al Back Room', 'Back': 'Volver', 'Pause': 'Pausa', 'Pause (Esc)': 'Pausa (Esc)', 'Sound (M)': 'Sonido (M)', 'Sound on or off': 'Sonido sí o no',
    'FIRE': 'FUEGO', 'USE': 'USAR',
    // menu
    'Two tanks, one arena, shells that bounce. Take on a bot or a friend on the same keyboard.': 'Dos tanques, una arena y proyectiles que rebotan. Enfréntate a un bot o a un amigo en el mismo teclado.',
    'Vs Bot': 'Contra un bot', 'Four levels, from a sleepy patrol to a sharpshooter.': 'Cuatro niveles, desde una patrulla dormida hasta un francotirador.',
    'Bot level': 'Nivel del bot', 'Easy': 'Fácil', 'Normal': 'Normal', 'Hard': 'Difícil', 'Expert': 'Experto',
    '2 Players': '2 jugadores', 'Same keyboard (WASD vs arrows), or two controllers.': 'El mismo teclado (WASD contra flechas) o dos mandos.',
    'Needs a keyboard or two controllers.': 'Hace falta un teclado o dos mandos.',
    'First to win the set number of rounds takes the match.': 'Gana la partida quien primero gane las rondas elegidas.',
    'Play': 'Jugar', 'Arena': 'Arena', 'Previous arena': 'Arena anterior', 'Next arena': 'Arena siguiente',
    'Rounds to win': 'Rondas para ganar', 'Pickups': 'Objetos', 'How to play': 'Cómo jugar', 'Change keys': 'Cambiar teclas',
    'No games against {l} yet': 'Todavía no jugaste contra {l}', 'Record vs {l}: {w}–{o}': 'Historial contra {l}: {w}–{o}',
    'Mixed (new each round)': 'Mezcla (una por ronda)',
    // arenas
    'Dust Depot': 'Depósito Polvoriento', 'Frozen Lake': 'Lago Helado', 'Hedge Garden': 'Jardín de Setos', 'Crate Roof': 'Azotea de Cajas',
    'Kiln Yard': 'Patio de Hornos', 'Canal Docks': 'Muelles del Canal',
    // help
    'One hit knocks a tank out': 'Un solo impacto deja fuera a un tanque', 'and wins the round. First to the set number of rounds takes the match.': 'y gana la ronda. Quien primero llegue a las rondas elegidas gana la partida.',
    'Your gun points the way your tank faces.': 'Tu cañón apunta hacia donde mira tu tanque.', 'Turn, drive, fire.': 'Gira, avanza, dispara.',
    'Shells': 'Los proyectiles', 'bounce off walls twice': 'rebotan dos veces en los muros', ', then burst. Bank them round corners, but watch out:': ' y luego estallan. Úsalos para doblar esquinas, pero cuidado:',
    'your own shells can hit you': 'tus propios proyectiles pueden darte',
    'You can have': 'Puedes tener', 'three shells': 'tres proyectiles', 'out at once. Two shells that meet knock each other out.': 'en el aire a la vez. Dos proyectiles que chocan se anulan.',
    "Crates break with one shot. Tanks can't cross water, but shells fly over it. Ice is slippery.": 'Las cajas se rompen de un disparo. Los tanques no cruzan el agua, pero los proyectiles pasan por encima. El hielo resbala.',
    'With Pickups on:': 'Con los objetos activados:', 'Rush': 'Turbo', 'makes your shells faster for a while,': 'hace más rápidos tus proyectiles un rato,',
    'Shield': 'Escudo', 'takes one hit for you, and a': 'aguanta un impacto por ti, y una', 'Mine': 'Mina',
    'goes down behind you and arms after a moment. Grab one by driving over it, then use it when you like.': 'queda detrás de ti y se activa al momento. Recoge uno pasando por encima y úsalo cuando quieras.',
    'Player 1': 'Jugador 1', 'Player 2': 'Jugador 2', 'Both': 'Los dos',
    'Drive and turn': 'Avanzar y girar', 'Drive and turn (or I J K L)': 'Avanzar y girar (o I J K L)', 'Fire': 'Disparar', 'Use your pickup': 'Usar tu objeto',
    'Pause · sound': 'Pausa · sonido', 'Controller': 'Mando',
    'Stick: point and drive. D-pad: turn and drive. A fire, B or X pickup': 'Palanca: apunta y avanza. Cruceta: gira y avanza. A dispara, B o X usa el objeto',
    "Against a bot, either player's keys work.": 'Contra un bot sirven las teclas de cualquiera de los dos jugadores.',
    'Push the stick': 'Empuja la palanca', 'the way you want to go: the tank turns that way and drives.': 'hacia donde quieras ir: el tanque gira hacia allí y avanza.',
    'shoots straight ahead.': 'dispara de frente.', "lights up when you're carrying a pickup.": 'se enciende cuando llevas un objeto.',
    'Got it': 'Entendido',
    // pause
    'Paused': 'Pausa', 'drive': 'avanzar', 'fire': 'disparar', 'pickup': 'objeto',
    'Resume': 'Seguir', 'Restart': 'Reiniciar', 'Menu': 'Menú', 'Sound: on': 'Sonido: sí', 'Sound: off': 'Sonido: no',
    // keys panel
    'Player 1, and you against a bot': 'Jugador 1, y tú contra un bot', 'Player 2, and you against a bot': 'Jugador 2, y tú contra un bot',
    'Forward': 'Adelante', 'Turn left': 'Girar a la izquierda', 'Turn right': 'Girar a la derecha', 'Use pickup': 'Usar objeto', 'Sound on / off': 'Sonido sí / no',
    // in play
    'You': 'Tú', 'Bot': 'Bot', 'Round {n}': 'Ronda {n}', 'ROUND {n}': 'RONDA {n}', '{s}s left': 'quedan {s} s', 'Match point': 'Punto de partido',
    'GO!': '¡YA!', 'Round to you!': '¡Ronda para ti!', 'The bot takes it': 'El bot se la lleva', '{p} scores': '{p} suma',
    'Hit by their own shell': 'Le dio su propio proyectil', 'DRAW': 'EMPATE', 'Both tanks knocked out': 'Los dos tanques quedaron fuera',
    'TIME!': '¡TIEMPO!', 'Nobody scores this round': 'Nadie suma en esta ronda',
    // results
    'You win!': '¡Ganaste!', 'The bot wins': 'Gana el bot', '{p} wins!': '¡Gana {p}!', 'First win against {l}!': '¡Primera victoria contra {l}!',
    '{n} wins in a row': '{n} victorias seguidas',
    'Rounds won': 'Rondas ganadas', 'Shots fired': 'Disparos', 'Hits': 'Impactos', 'Bank shots': 'Impactos de rebote', 'Hit yourself': 'Te diste a ti', 'Pickups used': 'Objetos usados',
    'Rematch': 'Revancha', 'Turn your phone sideways for a bigger arena': 'Gira el teléfono de lado para ver la arena más grande'
  });
})();
