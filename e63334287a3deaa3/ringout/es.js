// Sumo Duel in Spanish (see the comment at the top of ../lang.js). English → Spanish, in our own words.
// The wrestlers' names (Moss, Rhubarb, ...) are invented and stay as they are. The help text is split around its bold
// words, so each piece is translated to read right when the pieces are put back together.
(function () {
  if (!window.BackRoomLang) return;
  BackRoomLang.add({
    // page and top bar
    'Sumo Duel: a round ring seen from above with two wrestlers': 'Sumo Duel: un círculo visto desde arriba con dos luchadores',
    'Back to the Back Room': 'Volver al Back Room', 'Back': 'Volver', 'Pause': 'Pausa', 'Pause (Esc)': 'Pausa (Esc)', 'Sound (M)': 'Sonido (M)', 'Sound on or off': 'Sonido sí o no',
    'SHOVE': 'EMPUJA', 'BRACE': 'FIRME', 'STEP': 'SALTO',
    // menu
    'Two heavyweights, one round ring. Push the other one out. Play a bot, a friend on the same keyboard, or a friend online.': 'Dos pesos pesados, un círculo. Saca al otro. Juega contra un bot, contra un amigo en el mismo teclado o contra un amigo en línea.',
    'Vs Bot': 'Contra un bot', 'Four levels, from a pushover to a brick wall.': 'Cuatro niveles, desde un blandito hasta una pared de ladrillos.',
    'Bot level': 'Nivel del bot', 'Easy': 'Fácil', 'Normal': 'Normal', 'Hard': 'Difícil', 'Expert': 'Experto', 'Play': 'Jugar',
    '2 Players': '2 jugadores', 'Same keyboard (WASD against the arrows), or two controllers.': 'El mismo teclado (WASD contra las flechas) o dos mandos.',
    'Needs a keyboard or two controllers.': 'Hace falta un teclado o dos mandos.',
    'Match': 'Partida', 'Match length': 'Duración de la partida', 'First to 3': 'Al mejor de 3', 'Quick: first to 2': 'Rápida: al mejor de 2',
    'Ring': 'Círculo', 'Courtyard': 'Patio', 'Ice Floe': 'Témpano', 'Rooftop': 'Azotea',
    'How to play': 'Cómo jugar', 'Change keys': 'Cambiar teclas',
    'No matches against {l} yet': 'Todavía no jugaste contra {l}', 'Record vs {l}: {w}–{o}': 'Historial contra {l}: {w}–{o}',
    'Best run: {n} wins': 'Mejor racha: {n} victorias',
    // keys (menu and pause)
    'Player 1': 'Jugador 1', 'Player 2': 'Jugador 2', 'Move': 'Moverse', 'Move (or I J K L)': 'Moverse (o I J K L)',
    'Shove': 'Empujar', 'Brace (hold)': 'Plantarse (mantén)', 'Sidestep': 'Esquivar',
    // picking wrestlers
    'Pick your wrestler': 'Elige a tu luchador', 'Pick your wrestlers': 'Elijan a sus luchadores',
    'Picking…': 'Eligiendo…', 'Ready!': '¡Listo!', 'Random': 'Al azar', 'Bot': 'Bot', 'Bot: {l}': 'Bot: {l}', 'BOT': 'BOT',
    'The Boulder': 'La Roca', 'Battering Ram': 'El Ariete', 'Brawler': 'Peleador', 'Grinder': 'Incansable', 'Slippery': 'Escurridiza', 'Quickstep': 'Pies Ligeros',
    'WGT': 'PES', 'PWR': 'FUE', 'SPD': 'VEL', 'AGI': 'AGI', 'STA': 'AGU',
    '{a} to pick, {s} to play. Or click a card.': '{a} para elegir, {s} para jugar. O haz clic en una carta.',
    'Click the BOT slot to choose who you face.': 'Haz clic en el lugar del BOT para elegir contra quién luchas.',
    'P1: {a} to pick, {s} when ready. P2: {b} to pick, {t} when ready. Or click a card for each.': 'P1: {a} para elegir, {s} al estar listo. P2: {b} para elegir, {t} al estar listo. O hagan clic en una carta cada uno.',
    // how to play (pieces around the bold words)
    'Push the other wrestler out of the ring:': 'Saca al otro luchador del círculo:',
    'a bout is lost when your middle crosses the edge': 'pierdes el asalto cuando tu centro pasa el borde',
    '. Win 3 bouts (or 2 in a quick match).': '. Gana 3 asaltos (o 2 en una partida rápida).',
    ": a short wind-up, then a big push. Watch for the other wrestler's wind-up: they lean back and pull their arms in.": ': una preparación corta y después un gran empujón. Mira cuando el otro se prepara: se echa hacia atrás y recoge los brazos.',
    'Brace': 'Plantarse',
    "(hold): plant your feet. A shove into your front bounces off and leaves the shover wobbling. You can't move, it drains stamina, and a shove from the side still moves you.": '(mantén): clava los pies. Un empujón de frente rebota y deja tambaleando al que empujó. No te puedes mover, gasta aguante, y un empujón de costado igual te mueve.',
    ': a quick hop to one side. Time it on their wind-up and they rush past you toward the edge. Hop too early and they shove you as you land.': ': un saltito rápido hacia un lado. Hazlo cuando el otro se prepara y pasará de largo hacia el borde. Si saltas demasiado pronto, te empuja cuando caes.',
    'beats a sidestep that comes too early,': 'le gana a una esquiva demasiado temprana,',
    'beats Shove, and a': 'le gana a Empujar, y', 'gets you round to the side of a Brace.': 'te lleva al costado de quien se planta.',
    'Near the edge you': 'Cerca del borde te', 'teeter': 'tambaleas', '. Push back toward the middle, fast, to stay in.': '. Empuja hacia el centro, rápido, para seguir dentro.',
    'Every move costs': 'Cada movimiento gasta', 'stamina': 'aguante',
    '(the bar under your name). Tired wrestlers push softer, hop shorter and brace weaker. It comes back while you walk.': '(la barra bajo tu nombre). Un luchador cansado empuja más suave, salta más corto y se planta más débil. Se recupera mientras caminas.',
    'A long bout makes the ring close in.': 'Si un asalto se alarga, el círculo se cierra.',
    "Against the bot, either player's keys work.": 'Contra el bot, sirven las teclas de cualquiera de los dos jugadores.',
    'Stick': 'Joystick', 'to move,': 'para moverte,', 'to push, hold': 'para empujar, mantén', ', and': ', y',
    'to hop sideways (toward the side you push the stick, or toward the middle).': 'para saltar de costado (hacia donde inclinas el joystick, o hacia el centro).',
    'Got it': 'Entendido',
    // pause and results
    'Paused': 'En pausa', 'Resume': 'Seguir', 'Restart': 'Reiniciar', 'Menu': 'Menú', 'Sound: on': 'Sonido: sí', 'Sound: off': 'Sonido: no',
    'Rematch': 'Revancha', 'Change wrestlers': 'Cambiar luchadores',
    'You win!': '¡Ganaste!', 'The bot wins': 'Gana el bot', '{p} wins!': '¡Gana {p}!', 'First win against {l}!': '¡Primera victoria contra {l}!',
    'You': 'Tú', 'Bouts won': 'Asaltos ganados', 'Shoves': 'Empujones', 'Shoves that landed': 'Empujones que pegaron',
    'Bounced off a brace': 'Rebotes contra alguien plantado', 'Dodges': 'Esquivas', 'Saved at the edge': 'Salvadas en el borde',
    // during a match (score bug, banners and words over the ring)
    'VS': 'VS', 'Bout {n}': 'Asalto {n}', 'Closing in': 'Se cierra', 'First to {n}': 'Al mejor de {n}', 'Deciding bout': 'Asalto decisivo',
    'PUSH!': '¡A EMPUJAR!', 'ROUND THE SIDE!': '¡POR EL COSTADO!', 'BOUNCED!': '¡REBOTÓ!', 'CLASH!': '¡CHOQUE!', 'DODGED!': '¡ESQUIVADO!',
    'SAVED!': '¡SALVADO!', 'RINGOUT!': '¡FUERA!', 'TIME!': '¡TIEMPO!', 'PUSH BACK!': '¡EMPUJA AL CENTRO!',
    'Push the stick toward the middle!': '¡Inclina el joystick hacia el centro!', 'The ring is closing in!': '¡El círculo se cierra!',
    // online
    'Online': 'En línea', '1 v 1 with a friend anywhere: make a room and share its code.': '1 contra 1 con un amigo donde sea: crea una sala y comparte su código.',
    'Your name': 'Tu nombre', 'Room code': 'Código de sala', 'Play in room': 'Jugar en la sala', 'Online room': 'Sala en línea', 'Invite link': 'Enlace de invitación',
    'Copy link': 'Copiar enlace', 'Invite link copied': 'Enlace copiado', 'Previous wrestler': 'Luchador anterior', 'Next wrestler': 'Luchador siguiente',
    'Ready': 'Listo', 'Not ready': 'No estoy listo', 'Leave room': 'Salir de la sala', 'Room {r}': 'Sala {r}', 'you': 'tú', 'Waiting…': 'Esperando…',
    'Send them the link or the room code': 'Mándale el enlace o el código de la sala', 'Ring: {r} · First to {n}': 'Círculo: {r} · Al mejor de {n}',
    'you pick these on the menu, as the host': 'los eliges tú en el menú, porque abriste la sala', 'the host picks these': 'los elige quien abrió la sala',
    'Nobody else here yet. Send a friend the link, or the code {r}.': 'Todavía no hay nadie más. Mándale a un amigo el enlace o el código {r}.',
    'Waiting for {n} to be ready…': 'Esperando a que {n} esté listo…', 'Joining room {r}…': 'Entrando a la sala {r}…',
    'You were invited to room {r}. Press Play in room to join.': 'Te invitaron a la sala {r}. Pulsa Jugar en la sala para entrar.',
    'Your opponent left the room.': 'Tu rival salió de la sala.', 'You are {p}': 'Eres {p}', 'Rematch (ready)': 'Revancha (listo)', 'Still playing': 'La partida sigue',
    'Couldn\u2019t reach the game server. A school or work network may be blocking it; try another network, or play the bot.': 'No se pudo conectar con el servidor del juego. Puede que la red de la escuela o del trabajo lo bloquee; prueba otra red o juega contra el bot.',
    'That room already has two wrestlers in it. Try another code.': 'Esa sala ya tiene dos luchadores. Prueba otro código.',
    // controls panel (../keybinds.js)
    'Player 1, and you when playing alone': 'Jugador 1, y tú cuando juegas solo', 'Player 2, and you when playing alone': 'Jugador 2, y tú cuando juegas solo',
    'Up': 'Arriba', 'Left': 'Izquierda', 'Down': 'Abajo', 'Right': 'Derecha', 'Sound on / off': 'Sonido sí / no'
  });
})();
