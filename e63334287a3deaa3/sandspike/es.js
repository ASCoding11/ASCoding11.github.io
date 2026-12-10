// Sandspike in Spanish (see the comment at the top of ../lang.js). English → Spanish, in our own words.
// The players' names (Lani, Bram, ...) are invented and stay as they are. The help text is split around its bold
// words, so each piece is translated to read right when the pieces are put back together.
(function () {
  if (!window.BackRoomLang) return;
  BackRoomLang.add({
    // page and top bar
    'Sandspike: a one-on-one beach volleyball court': 'Sandspike: una cancha de vóley de playa uno contra uno',
    'Back to the Back Room': 'Volver al Back Room', 'Back': 'Volver', 'Pause': 'Pausa', 'Pause (Esc)': 'Pausa (Esc)', 'Sound (M)': 'Sonido (M)', 'Sound on or off': 'Sonido sí o no',
    // menu
    'One-on-one beach volleyball. Bump, set, jump and spike it past a bot or a friend on the same keyboard.': 'Vóley de playa uno contra uno. Recibe, arma, salta y remata para superar a un bot o a un amigo en el mismo teclado.',
    'Vs Bot': 'Contra un bot', 'Four levels, from a lazy lob to a wall at the net.': 'Cuatro niveles, desde un globito perezoso hasta una pared en la red.',
    'Bot level': 'Nivel del bot', 'Easy': 'Fácil', 'Normal': 'Normal', 'Hard': 'Difícil', 'Expert': 'Experto', 'Play': 'Jugar',
    '2 Players': '2 jugadores', 'Same keyboard (WASD against the arrows), or two controllers.': 'El mismo teclado (WASD contra las flechas) o dos mandos.',
    'Needs a keyboard or two controllers.': 'Hace falta un teclado o dos mandos.',
    'Match': 'Partido', 'Match length': 'Duración del partido', 'Quick · to 7': 'Rápido · a 7', 'Standard · to 15': 'Normal · a 15',
    'Beach': 'Playa', 'Noon': 'Mediodía', 'Sunset': 'Atardecer', 'Night': 'Noche',
    'How to play': 'Cómo jugar', 'Change keys': 'Cambiar teclas', 'Crowd and waves': 'Público y olas',
    'No games against {l} yet': 'Todavía no jugaste contra {l}', 'Record vs {l}: {w}–{o}': 'Historial contra {l}: {w}–{o}',
    'Player 1': 'Jugador 1', 'Player 2': 'Jugador 2', 'Move': 'Moverse', 'Jump': 'Saltar', 'Hit': 'Golpe',
    // picking players
    'Pick your player': 'Elige a tu jugador', 'Pick your players': 'Elijan a sus jugadores',
    'Picking…': 'Eligiendo…', 'Ready!': '¡Listo!', 'Random': 'Al azar', 'BOT': 'BOT', 'Bot': 'Bot', 'Bot: {l}': 'Bot: {l}',
    'Quick feet': 'Pies rápidos', 'Heavy hitter': 'Pegada fuerte', 'Sky high': 'Por las nubes', 'Steady': 'Seguro', 'Digger': 'Defensora',
    'SPD': 'VEL', 'JMP': 'SAL', 'POW': 'POT', 'CTL': 'CTR',
    '{a} to pick, {s} to play. Or click a card.': '{a} para elegir, {s} para jugar. O haz clic en una carta.',
    'Click the BOT slot to choose who you play.': 'Haz clic en el lugar del BOT para elegir contra quién juegas.',
    'P1: {a} to pick, {s} when ready. P2: {b} to pick, {t} when ready. Or click a card for each.': 'P1: {a} para elegir, {s} al estar listo. P2: {b} para elegir, {t} al estar listo. O hagan clic en una carta cada uno.',
    // keys (../keybinds.js)
    'Player 1, and you when playing alone': 'Jugador 1, y tú cuando juegas solo', 'Player 2, and you when playing alone': 'Jugador 2, y tú cuando juegas solo',
    'Left': 'Izquierda', 'Right': 'Derecha', 'Hit (hold to serve)': 'Golpe (mantén para sacar)', 'Sound on / off': 'Sonido sí / no',
    // how to play (split around the bold words)
    'Make the ball land on the other side. If it lands on your side, or': 'Haz que la pelota caiga del otro lado. Si cae de tu lado, o si',
    'your touch sends it out': 'tu toque la manda afuera',
    ', they score. Whoever wins the rally serves next.': ', el otro suma el punto. Quien gana el punto saca a continuación.',
    'Serve:': 'Saque:',
    'hold Hit to power up, let go to serve. Too little and it hits the net, too much and it flies long. Jump before you let go for a fast': 'mantén Golpe para cargar y suelta para sacar. Con poca fuerza pega en la red, con demasiada se va larga. Salta antes de soltar para un rápido',
    'jump serve': 'saque en salto',
    'Hit on the sand': 'Golpe en la arena',
    'is a bump: high and soft, to the front of your court. Hold toward the net to': 'es una recepción: alta y suave, hacia el frente de tu cancha. Mantén hacia la red para',
    'bump it over': 'pasarla al otro lado',
    'Hold back and Hit': 'Mantén hacia atrás y Golpe',
    'to set the ball up for yourself, then jump near the net and Hit to': 'para armarte la pelota a ti mismo; luego salta cerca de la red y pulsa Golpe para',
    'spike': 'rematar',
    'Aim a spike with left and right:': 'Apunta el remate con izquierda y derecha:',
    'toward the net': 'hacia la red', 'is short and sharp,': 'sale corto y picado,', 'nothing': 'sin dirección', 'is deep,': 'sale largo,', 'back': 'hacia atrás',
    'is a soft tip over the net.': 'es un toque suave por encima de la red.',
    'Running at a low ball? Hit to': '¿Corres hacia una pelota baja? Pulsa Golpe para',
    'dive': 'lanzarte',
    'for it. You save it, but it takes a moment to get up.': 'por ella. La salvas, pero tardas un momento en levantarte.',
    'Up to': 'Hasta',
    'three touches': 'tres toques',
    'a side, and you may touch it more than once in a row. The shadow on the sand shows where the ball will land.': 'por lado, y puedes tocarla más de una vez seguida. La sombra en la arena muestra dónde va a caer la pelota.',
    'Both': 'Los dos', 'Pause · sound': 'Pausa · sonido', 'Controller': 'Mando',
    'Stick or d-pad to move, A to jump, X or B to hit': 'Stick o cruceta para moverte, A para saltar, X o B para golpear',
    "Against the bot, either player's keys work.": 'Contra el bot sirven las teclas de cualquiera de los dos jugadores.',
    'move.': 'te mueven.', 'JUMP': 'SALTO', 'jumps.': 'salta.', 'HIT': 'GOLPE',
    'hits: hold it to power a serve, and hold the arrow away from the net as you tap it to set.': 'golpea: mantenlo para cargar el saque, y mantén la flecha contraria a la red mientras lo tocas para armar.',
    'Got it': 'Entendido',
    // pause and results
    'Paused': 'En pausa', 'Resume': 'Seguir', 'Restart': 'Reiniciar', 'Menu': 'Menú', 'Sound: on': 'Sonido: sí', 'Sound: off': 'Sonido: no',
    'Rematch': 'Revancha', 'Change players': 'Cambiar jugadores',
    'You win!': '¡Ganaste!', 'The bot wins': 'Gana el bot', '{p} wins!': '¡Gana {p}!', 'You': 'Tú',
    'First win against {l}!': '¡Primera victoria contra {l}!', '{n} wins in a row': '{n} victorias seguidas',
    'Points': 'Puntos', 'Spike winners': 'Remates ganadores', 'Aces': 'Aces', 'Digs': 'Defensas', 'Spikes': 'Remates', 'Errors': 'Errores',
    'Longest rally': 'Punto más largo', '{n} touches': '{n} toques',
    // in play
    'VS': 'VS', 'First to {n} · Bot: {l}': 'A {n} puntos · Bot: {l}', 'First to {n}, win by 2': 'A {n} puntos, ganando por 2',
    'TO {n}': 'A {n}', 'MATCH POINT': 'PUNTO DE PARTIDO', 'WIN BY 2': 'GANAR POR 2', 'GAME!': '¡PARTIDO!',
    'Hold {k} to serve': 'Mantén {k} para sacar',
    'DIG!': '¡DEFENSA!', '4 TOUCHES': '4 TOQUES', 'OUT!': '¡AFUERA!', 'ACE!': '¡ACE!', 'KILL!': '¡PUNTO!', 'NICE TIP!': '¡QUÉ TOQUE!', 'NET!': '¡RED!'
  });
})();
