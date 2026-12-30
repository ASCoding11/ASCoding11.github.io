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
    'Vs Bot': 'Contra un bot', 'Bot ladder': 'Escalera de bots', 'Eight rivals, each with their own way of playing.': 'Ocho rivales, cada uno con su manera de jugar.', 'Rivals': 'Rivales',
    'Practice': 'Práctica', 'Ten pucks past a moving keeper, or fifteen shots to keep out.': 'Diez discos contra un portero que se mueve, o quince tiros que atajar.', 'Shooting': 'Tiros', 'Saving': 'Atajadas', 'Four levels, from a gentle rally to a wall.': 'Cuatro niveles, desde un peloteo tranquilo hasta una pared.',
    'Bot level': 'Nivel del bot', 'Easy': 'Fácil', 'Normal': 'Normal', 'Hard': 'Difícil', 'Expert': 'Experto', 'Play': 'Jugar',
    '2 Players': '2 jugadores', 'Same keyboard (WASD vs arrows) or two controllers.': 'El mismo teclado (WASD contra flechas) o dos mandos.',
    'Lay the phone or tablet flat between you. Each of you drags in your own half.': 'Dejen el celular o la tableta acostado entre los dos. Cada uno arrastra en su mitad.',
    'Match': 'Partido', 'First to 7': 'A 7 goles', 'Quick: to 5': 'Rápido: a 5', 'Games': 'Juegos', 'Games in a match': 'Juegos por partido', 'Best of 3': 'Mejor de 3', 'Best of 5': 'Mejor de 5', 'Best of 7': 'Mejor de 7',
    'Change ends': 'Cambio de lado', 'Change ends after each game': 'Cambiar de lado después de cada juego', 'On': 'Sí', 'Off': 'No', 'Table': 'Mesa', 'Classic': 'Clásica', 'Ice': 'Hielo', 'Sunset': 'Atardecer',
    'How to play': 'Cómo jugar', 'Change keys': 'Cambiar teclas',
    'No games against {l} yet': 'Todavía no jugaste contra {l}', 'Record vs {l}: {w}–{o}': 'Historial contra {l}: {w}–{o}',
    // how to play (pieces around the bold words)
    "Knock the puck into the other player's slot. A goal counts once the puck is": 'Mete el disco en la ranura del otro jugador. El gol vale cuando el disco entra',
    'all the way in': 'del todo',
    'Move fast into the puck to shoot hard.': 'Golpea el disco en movimiento para tirar fuerte.',
    "A mallet hit passes on the mallet's speed; a mallet standing still just blocks.": 'El golpe le pasa al disco la velocidad del mazo; un mazo quieto solo bloquea.',
    'Bounce it off the side rails for': 'Rebótalo en las bandas para hacer', 'bank shots': 'tiros de banda', 'around the other mallet.': 'que esquiven el otro mazo.',
    'Your mallet stays in': 'Tu mazo se queda en', 'your own half': 'tu mitad', '. Whoever lets in a goal gets the puck next, and an own goal counts for the other player.': '. Quien recibe un gol saca el disco después, y un autogol cuenta para el otro jugador.',
    'A match opens with a': 'El partido empieza con un', 'face-off': 'saque neutral', ': get to the puck, wait for it to drop, then hit it first.': ': acércate al disco, espera a que lo suelten y pégale antes que el otro.',
    "Don't sit on it: you have": 'No te quedes con él: tienes', '7 seconds': '7 segundos',
    'to send the puck over the centre line, or the other player gets it.': 'para pasar el disco por la línea central, o se lo queda el otro jugador.',
    'In a best of 3, 5 or 7 you change ends after each game (Change ends on the menu turns that off). Upright on a phone you always keep the bottom.': 'Al mejor de 3, 5 o 7 cambian de lado después de cada juego (Cambio de lado en el menú lo apaga). Con el celular derecho, siempre te quedas abajo.',
    // the bot ladder (the rivals' names stay as they are)
    'Beat a rival to meet the next. Games go to 7, and the last one plays best of three.': 'Gánale a un rival para conocer al siguiente. Los juegos son a 7, y el último se juega al mejor de tres.',
    'Beginner': 'Principiante', 'Blocker': 'Muro', 'Bank shots': 'Tiros de banda', 'Hard hitter': 'Pegada fuerte', 'All-rounder': 'Completo', 'Locked': 'Cerrado',
    'Friendly, and a little slow to react.': 'Amable y un poco lento para reaccionar.', 'Parks in front of the slot and rarely swings hard.': 'Se planta delante de la ranura y casi nunca pega fuerte.',
    'Nearly every shot comes off a side rail.': 'Casi todos sus tiros vienen de una banda.', 'Steps out and swings at everything, leaving room behind.': 'Sale a pegarle a todo y deja espacio atrás.',
    'Quicker hands, a deeper guard and long rallies.': 'Manos más rápidas, defensa más atrás y peloteos largos.', 'Lines up each bank, and few of them miss.': 'Apunta cada tiro de banda, y pocos fallan.',
    'The hardest swing on the ladder, and quick to use it.': 'La pegada más fuerte de la escalera, y la usa rápido.', 'Blocks, banks and hits. Best of three.': 'Bloquea, tira de banda y pega. Al mejor de tres.',
    'Next: {p}': 'Sigue: {p}', 'All {n} rivals beaten': 'Venciste a los {n} rivales', '{n} of {of} rivals beaten': '{n} de {of} rivales vencidos', 'You beat {p}!': '¡Venciste a {p}!', 'That\u2019s the whole ladder beaten!': '¡Venciste a toda la escalera!',
    'Player 1 (left)': 'Jugador 1 (izquierda)', 'Player 2 (right)': 'Jugador 2 (derecha)', 'Both': 'Ambos', 'Controller': 'Mando', 'Mouse': 'Mouse',
    'Move the mallet': 'Mover el mazo', 'Against the bot, the mallet follows the pointer': 'Contra el bot, el mazo sigue al puntero',
    'Skip the replay': 'Saltar la repetición', 'Pause · sound': 'Pausa · sonido', 'Left stick or d-pad moves, Start pauses': 'Palanca izquierda o cruceta para moverse, Start para pausar',
    "Against the bot, either player's keys work.": 'Contra el bot, sirven las teclas de cualquiera de los dos jugadores.',
    'Drag your mallet': 'Arrastra tu mazo',
    'with a finger. With two players, lay the screen flat between you: each drags in their own half, and your score faces you.': 'con un dedo. Con dos jugadores, dejen la pantalla acostada entre los dos: cada uno arrastra en su mitad y su marcador mira hacia cada uno.',
    'Got it': 'Entendido',
    // pause and results
    'Paused': 'En pausa', 'Resume': 'Seguir', 'Restart': 'Reiniciar', 'Menu': 'Menú', 'Sound: on': 'Sonido: sí', 'Sound: off': 'Sonido: no',
    'Rematch': 'Revancha', 'You win!': '¡Ganaste!', 'The bot wins': 'Gana el bot', '{p} wins!': '¡Gana {p}!', 'First win against {l}!': '¡Primera victoria contra {l}!',
    '{n} wins in a row': '{n} victorias seguidas', 'You': 'Tú', 'Bot': 'Bot', 'Goals': 'Goles', 'Hard shots': 'Tiros fuertes', 'Saves': 'Atajadas',
    'Shots on goal': 'Tiros a la ranura', 'Goals off a rail': 'Goles de banda', 'Own goals': 'Autogoles', 'Fastest shot': 'Tiro más rápido', 'Average shot': 'Tiro medio',
    'Points': 'Puntos', '{a} of {b}': '{a} de {b}', 'Off a rail': 'De banda', 'Again': 'Otra vez', 'New best!': '¡Nuevo récord!', 'Best: {n}': 'Récord: {n}', '{n} points for the next star': '{n} puntos para la próxima estrella', 'All three stars': 'Las tres estrellas', '{n} km/h': '{n} km/h', 'Match time': 'Duración',
    // on the table
    'GOAL!': '¡GOL!', 'BOT SCORES': 'GOL DEL BOT', 'Your puck': 'Tu disco', 'Match point': 'Punto de partido',
    'Play it!': '¡Juégalo!', '3 seconds before it goes across': '3 segundos antes de que pase al otro lado', 'Too slow!': '¡Muy lento!', 'The puck goes across': 'El disco pasa al otro lado',
    'YOU WIN!': '¡GANASTE!', 'GAME': 'FIN', 'P{n} WINS!': '¡GANA P{n}!', 'Drag in your half': 'Arrastra en tu mitad', 'First to {n}': 'A {n} goles',
    'Bot: {l}': 'Bot: {l}', 'Two controllers': 'Dos mandos', 'Drag your mallet with a finger': 'Arrastra tu mazo con un dedo', 'Move your mallet with the left stick': 'Mueve tu mazo con la palanca izquierda',
    'BANK SHOT!': '¡DE BANDA!', 'Own goal': 'Autogol', 'Game point': 'Punto de juego', 'Best of {n}': 'Mejor de {n}', 'Game {n}': 'Juego {n}', 'Game {n} of {of}': 'Juego {n} de {of}',
    'Your game!': '¡Juego para ti!', 'Game to {p}': 'Juego para {p}', '{a} \u2013 {b} in games': '{a} \u2013 {b} en juegos', 'P{n} starts': 'Saca P{n}', '{n} starts': 'Saca {n}',
    'Face-off': 'Saque neutral', 'Hit it when it drops': 'Pégale cuando lo suelten', 'GO!': '¡YA!', 'The winning goal again': 'Otra vez el gol ganador',
    'Now run into the puck: the faster you move, the harder the shot': 'Ahora choca el disco: cuanto más rápido vas, más fuerte sale', 'Get it into the slot at the other end. The side rails help': 'Mételo en la ranura del otro lado. Las bandas ayudan',
    'Puck {n} of {of}': 'Disco {n} de {of}', 'Goal 1 point, off a rail 2': 'Gol 1 punto, de banda 2', 'Keep them out: 1 point each': 'Que no entren: 1 punto cada uno',
    'Saved!': '¡Atajada!', 'Goal against': 'Gol en contra', 'Bank shot: 2 points': 'De banda: 2 puntos', 'Goal: 1 point': 'Gol: 1 punto', 'Blocked': 'Bloqueado', 'Missed': 'Fuera',
    'Move with {k}, or use the mouse': 'Muévete con {k} o usa el mouse',
    // online 1v1
    'Online 1v1': '1v1 en línea', 'Play a friend on another device: pick a room code, then send them the invite link.': 'Juega con un amigo en otro dispositivo: elige un código de sala y mándale el enlace de invitación.',
    'Your name': 'Tu nombre', 'Room code': 'Código de sala', 'Play in room': 'Jugar en la sala', 'Room': 'Sala', 'Copy invite link': 'Copiar enlace de invitación', 'Leave room': 'Salir de la sala',
    "Online, you always defend the bottom of your own screen (the left when it's sideways).": 'En línea, siempre defiendes la parte de abajo de tu pantalla (la izquierda si está de costado).',
    'Couldn\u2019t reach the game database. If you\u2019re on a school or work network it may be blocking it; try another network, or play the bot.': 'No se pudo conectar con la base de datos del juego. Si estás en la red de una escuela o un trabajo, puede que la bloquee; prueba otra red o juega contra el bot.',
    'Could not reach the game server. Check your connection, or play the bot.': 'No se pudo conectar con el servidor del juego. Revisa tu conexión o juega contra el bot.',
    'Signing in to the game server timed out. Check your connection, or play the bot.': 'Entrar al servidor del juego tardó demasiado. Revisa tu conexión o juega contra el bot.',
    'That room already has two players. Try another code.': 'Esa sala ya tiene dos jugadores. Prueba otro código.', 'The database rules blocked the game ({e}).': 'Las reglas de la base de datos bloquearon el juego ({e}).',
    '{n} left the match': '{n} dejó el partido', 'Waiting for {n} to come back… {s}': 'Esperando a que vuelva {n}… {s}', '{n} is back': '{n} ha vuelto',
    'This match can’t go on. You can start a new one here.': 'Este partido no puede seguir. Puedes empezar otro aquí.',
    'The connection was gone too long, so the match is over.': 'La conexión se perdió demasiado tiempo y el partido terminó.', '{n} is still in a match. Yours starts after it.': '{n} sigue en un partido. El tuyo empieza después.', 'vs {n}': 'contra {n}', 'Waiting for {n} to press Rematch\u2026': 'Esperando a que {n} pulse Revancha\u2026',
    'Joining gk-{c}\u2026': 'Entrando a gk-{c}\u2026', 'host': 'anfitrión', 'guest': 'invitado', 'you': 'tú', 'Starting\u2026': 'Empezando\u2026',
    'Waiting for a friend. Send them the invite link, or the room code {c}.': 'Esperando a un amigo. Mándale el enlace de invitación o el código de sala {c}.',
    'Invite link copied: {l}': 'Enlace de invitación copiado: {l}', 'You were invited to room gk-{c}. Press Play in room to join.': 'Te invitaron a la sala gk-{c}. Pulsa Jugar en la sala para entrar.',
    '{n} SCORES': '¡GOL DE {n}!', 'Rematch starts when you both press it.': 'La revancha empieza cuando los dos la pulsen.',
    // controls panel (../keybinds.js)
    'Player 1, and you against the bot': 'Jugador 1, y tú contra el bot', 'Player 2, and you against the bot': 'Jugador 2, y tú contra el bot',
    'Up': 'Arriba', 'Down': 'Abajo', 'Left': 'Izquierda', 'Right': 'Derecha', 'Sound on / off': 'Sonido sí / no'
  });
})();
