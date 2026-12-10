// Glidepuck in Spanish (see the comment at the top of ../lang.js). English → Spanish, in our own words.
// The help text is split around its bold words, so each piece is translated to read right when the pieces are put
// back together. Words drawn on the table (GOAL!, Play it!, ...) go through BackRoomLang.t() in the game.
(function () {
  if (!window.BackRoomLang) return;
  BackRoomLang.add({
    // page and top bar
    'Glidepuck: an air hockey table seen from above': 'Glidepuck: una mesa de hockey de aire vista desde arriba',
    'Back to the Back Room': 'Volver al Back Room', 'Back': 'Volver', 'Pause': 'Pausa', 'Pause (Esc)': 'Pausa (Esc)', 'Sound (M)': 'Sonido (M)', 'Sound on or off': 'Sonido sí o no',
    // menu
    'Air hockey for two: bank it off the rails and slide it into the slot.': 'Hockey de aire para dos: rebótalo en las bandas y mételo en la ranura.',
    'Vs Bot': 'Contra un bot', 'Four levels, from a gentle rally to a wall.': 'Cuatro niveles, desde un peloteo tranquilo hasta una pared.',
    'Bot level': 'Nivel del bot', 'Easy': 'Fácil', 'Normal': 'Normal', 'Hard': 'Difícil', 'Expert': 'Experto', 'Play': 'Jugar',
    '2 Players': '2 jugadores', 'Same keyboard (WASD vs arrows) or two controllers.': 'El mismo teclado (WASD contra flechas) o dos mandos.',
    'Lay the phone or tablet flat between you. Each of you drags in your own half.': 'Dejen el celular o la tableta acostado entre los dos. Cada uno arrastra en su mitad.',
    'Match': 'Partido', 'First to 7': 'A 7 goles', 'Quick: to 5': 'Rápido: a 5', 'Table': 'Mesa', 'Classic': 'Clásica', 'Ice': 'Hielo', 'Sunset': 'Atardecer',
    'How to play': 'Cómo jugar', 'Change keys': 'Cambiar teclas',
    'No games against {l} yet': 'Todavía no jugaste contra {l}', 'Record vs {l}: {w}–{o}': 'Historial contra {l}: {w}–{o}',
    // how to play (pieces around the bold words)
    "Knock the puck into the other player's slot. A goal counts once the puck is": 'Mete el disco en la ranura del otro jugador. El gol vale cuando el disco entra',
    'all the way in': 'del todo',
    'Move fast into the puck to shoot hard.': 'Golpea el disco en movimiento para tirar fuerte.',
    "A mallet hit passes on the mallet's speed; a mallet standing still just blocks.": 'El golpe le pasa al disco la velocidad del mazo; un mazo quieto solo bloquea.',
    'Bounce it off the side rails for': 'Rebótalo en las bandas para hacer', 'bank shots': 'tiros de banda', 'around the other mallet.': 'que esquiven el otro mazo.',
    'Your mallet stays in': 'Tu mazo se queda en', 'your own half': 'tu mitad', '. Whoever lets in a goal gets the puck next.': '. Quien recibe un gol saca el disco después.',
    "Don't sit on it: a puck left on one side for": 'No te quedes con él: un disco que pasa', '8 seconds': '8 segundos',
    'goes to the other player, after a warning.': 'en un lado pasa al otro jugador, después de un aviso.',
    'Player 1 (left)': 'Jugador 1 (izquierda)', 'Player 2 (right)': 'Jugador 2 (derecha)', 'Both': 'Ambos', 'Controller': 'Mando', 'Mouse': 'Mouse',
    'Move the mallet': 'Mover el mazo', 'Against the bot, the mallet follows the pointer': 'Contra el bot, el mazo sigue al puntero',
    'Pause · sound': 'Pausa · sonido', 'Left stick or d-pad moves, Start pauses': 'Palanca izquierda o cruceta para moverse, Start para pausar',
    "Against the bot, either player's keys work.": 'Contra el bot, sirven las teclas de cualquiera de los dos jugadores.',
    'Drag your mallet': 'Arrastra tu mazo',
    'with a finger. With two players, lay the screen flat between you: each drags in their own half, and your score faces you.': 'con un dedo. Con dos jugadores, dejen la pantalla acostada entre los dos: cada uno arrastra en su mitad y su marcador mira hacia cada uno.',
    'Got it': 'Entendido',
    // pause and results
    'Paused': 'En pausa', 'Resume': 'Seguir', 'Restart': 'Reiniciar', 'Menu': 'Menú', 'Sound: on': 'Sonido: sí', 'Sound: off': 'Sonido: no',
    'Rematch': 'Revancha', 'You win!': '¡Ganaste!', 'The bot wins': 'Gana el bot', '{p} wins!': '¡Gana {p}!', 'First win against {l}!': '¡Primera victoria contra {l}!',
    '{n} wins in a row': '{n} victorias seguidas', 'You': 'Tú', 'Bot': 'Bot', 'Goals': 'Goles', 'Hard shots': 'Tiros fuertes', 'Saves': 'Atajadas',
    'Hardest hit': 'Golpe más fuerte', '{n} km/h': '{n} km/h', 'Match time': 'Duración',
    // on the table
    'GOAL!': '¡GOL!', 'BOT SCORES': 'GOL DEL BOT', 'Your puck': 'Tu disco', 'Match point': 'Punto de partido',
    'Play it!': '¡Juégalo!', '3 seconds before it goes across': '3 segundos antes de que pase al otro lado', 'Too slow!': '¡Muy lento!', 'The puck goes across': 'El disco pasa al otro lado',
    'YOU WIN!': '¡GANASTE!', 'GAME': 'FIN', 'P{n} WINS!': '¡GANA P{n}!', 'Drag in your half': 'Arrastra en tu mitad', 'First to {n}': 'A {n} goles',
    'Bot: {l}': 'Bot: {l}', 'WASD vs arrows': 'WASD contra flechas', 'Drag your mallet with a finger': 'Arrastra tu mazo con un dedo',
    'Move with {k}, or use the mouse': 'Muévete con {k} o usa el mouse',
    // controls panel (../keybinds.js)
    'Player 1, and you against the bot': 'Jugador 1, y tú contra el bot', 'Player 2, and you against the bot': 'Jugador 2, y tú contra el bot',
    'Up': 'Arriba', 'Down': 'Abajo', 'Left': 'Izquierda', 'Right': 'Derecha', 'Sound on / off': 'Sonido sí / no'
  });
})();
