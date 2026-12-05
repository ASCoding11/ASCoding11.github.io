// Rimshot in Spanish (see the comment at the top of ../lang.js). English → Spanish, in our own words.
// The players' names (Juno, Otis, ...) are invented and stay as they are. The help text is split around its bold
// words, so each piece is translated to read right when the pieces are put back together.
(function () {
  if (!window.BackRoomLang) return;
  BackRoomLang.add({
    // page and top bar
    'Rimshot: a one-on-one basketball court': 'Rimshot: una cancha de básquet uno contra uno',
    'Back to the Back Room': 'Volver al Back Room', 'Pause (Esc)': 'Pausa (Esc)', 'Sound (M)': 'Sonido (M)', 'Sound on or off': 'Sonido sí o no',
    'Made': 'Encestados', 'Streak': 'Racha',
    // menu
    'One hoop, one minute, one-on-one streetball. Play a bot or a friend on the same keyboard.': 'Un aro, un minuto, básquet callejero uno contra uno. Juega contra un bot o contra un amigo en el mismo teclado.',
    'Vs Bot': 'Contra un bot', 'Four levels, from a warm-up to a wall.': 'Cuatro niveles, desde un calentamiento hasta una pared.',
    'Bot level': 'Nivel del bot', 'Easy': 'Fácil', 'Normal': 'Normal', 'Hard': 'Difícil', 'Expert': 'Experto',
    '2 Players': '2 jugadores', 'Same keyboard (WASD vs arrows), or two controllers.': 'El mismo teclado (WASD contra flechas) o dos mandos.',
    'Needs a keyboard or two controllers.': 'Hace falta un teclado o dos mandos.',
    'Shoot around with no clock. The ball comes back to you.': 'Tira al aro sin reloj. La pelota vuelve sola a tus manos.',
    'Length': 'Duración', 'Court': 'Cancha', 'Rooftop': 'Azotea', 'Park': 'Parque', 'Gym': 'Gimnasio',
    'Gold ball': 'Pelota dorada', 'Take it back': 'Llevarla atrás', 'How to play': 'Cómo jugar', 'Change keys': 'Cambiar teclas',
    'No games against {l} yet': 'Todavía no jugaste contra {l}', 'Record vs {l}: {w}–{o}': 'Historial contra {l}: {w}–{o}',
    'Best streak: {n} in a row': 'Mejor racha: {n} seguidos',
    // picking players
    'Pick your baller': 'Elige a tu jugador', 'Pick your ballers': 'Elijan a sus jugadores',
    'Picking…': 'Eligiendo…', 'Ready!': '¡Listo!', 'Random': 'Al azar', 'Bot': 'Bot', 'Bot: {l}': 'Bot: {l}',
    'Jet': 'Cohete', 'The Wall': 'El Muro', 'Splash': 'Tiradora', 'Hops': 'Resorte', 'Handles': 'Manejo', 'Glue': 'Comodín',
    'Bulldozer': 'Aplanadora', 'Spark': 'Chispa',
    'SPD': 'VEL', 'JMP': 'SAL', 'SHT': 'TIR', 'HND': 'MAN', 'DEF': 'DEF',
    '{a} to pick, {s} to play. Or click a card.': '{a} para elegir, {s} para jugar. O haz clic en una carta.',
    'Click the BOT slot to choose who you play.': 'Haz clic en el lugar del BOT para elegir contra quién juegas.',
    'P1: {a} to pick, {s} when ready. P2: {b} to pick, {t} when ready. Or click a card for each.': 'P1: {a} para elegir, {s} al estar listo. P2: {b} para elegir, {t} al estar listo. O hagan clic en una carta cada uno.',
    // how to play (pieces around the bold words)
    'Score more than the other player before the clock runs out. Inside the arc is': 'Anota más que el otro jugador antes de que se acabe el reloj. Dentro del arco vale',
    ', from behind it': ', desde atrás del arco',
    'Hold Shoot to jump, let go at the top.': 'Mantén Tirar para saltar y suelta arriba de todo.',
    'The meter turns green at the top of your jump: a green release goes in unless a hand is in your face.': 'El medidor se pone verde en lo más alto del salto: un tiro en verde entra, salvo que tengas una mano en la cara.',
    'Run at the rim and press Shoot to': 'Corre hacia el aro y pulsa Tirar para', 'lay it up': 'hacer una bandeja', ', or': ', o', 'dunk': 'volcarla',
    'from further out when you are moving fast. Good jumpers dunk from further away.': 'desde más lejos si vas rápido. Los que saltan mucho la vuelcan desde más lejos.',
    'On defence,': 'En defensa,', 'jump to block': 'salta para tapar',
    'while the ball is still rising. Touch it on the way down over the rim and the basket counts.': 'mientras la pelota todavía sube. Si la tocas cuando ya baja sobre el aro, el tanto vale igual.',
    'Steal': 'Robar',
    'swipes at the ball: time it while the ball is down by the floor, away from their hand. With the ball, the same key is a': 'manotea la pelota: hazlo cuando la pelota está abajo, cerca del piso y lejos de su mano. Con la pelota, la misma tecla es un',
    'pump fake': 'finta de tiro',
    'Double-tap a direction to': 'Toca dos veces una dirección para', 'dash': 'hacer un sprint',
    '. Running into a set defender slows you down.': '. Chocar contra un defensor bien parado te frena.',
    'Baskets, blocks and steals fill your': 'Los tantos, tapones y robos llenan tu', 'Heat': 'Fuego',
    ". When it's full, Heat with the ball is an ankle-breaker crossover and a hot shot; on defence it's a lunge that takes the ball.": '. Cuando está lleno, con la pelota el Fuego es un crossover que rompe tobillos y un tiro caliente; en defensa es una estirada que se lleva la pelota.',
    'After a basket the other player checks the ball up top. After a steal or a rebound,': 'Después de un tanto, el otro jugador saca desde arriba. Después de un robo o un rebote,',
    'take it back': 'llévala atrás',
    'behind the arc before you can score. 12-second shot clock. Halfway through comes the': 'del arco antes de poder anotar. Reloj de tiro de 12 segundos. A mitad del partido llega la',
    '(the next basket counts double), and a tie goes to': '(el siguiente tanto vale doble), y un empate se define por', 'sudden death': 'muerte súbita',
    'Player 1': 'Jugador 1', 'Player 2': 'Jugador 2', 'Both': 'Ambos', 'Controller': 'Mando',
    'Move (double-tap: dash)': 'Moverse (dos toques: sprint)', 'Shoot (hold, let go at the top) · jump to block': 'Tirar (mantén y suelta arriba) · saltar para tapar',
    'Shoot · jump to block': 'Tirar · saltar para tapar', 'Steal · pump fake': 'Robar · finta', 'Dash · Heat move': 'Sprint · jugada de Fuego',
    'Pause · sound': 'Pausa · sonido', 'Stick or d-pad, A shoot, X steal, B or RB dash, Y Heat': 'Palanca o cruceta, A tirar, X robar, B o RB sprint, Y Fuego',
    "Against a bot or in practice, either player's keys work.": 'Contra un bot o en práctica, sirven las teclas de cualquiera de los dos jugadores.',
    'move (double-tap to dash).': 'moverse (dos toques: sprint).', ': hold and let go at the top.': ': mantén y suelta arriba de todo.',
    'swipes, or fakes when you have the ball.': 'manotea, o hace una finta si tienes la pelota.', 'lights up when your meter is full.': 'se enciende cuando tu medidor está lleno.',
    'Got it': 'Entendido',
    // pause and results
    'Paused': 'En pausa', 'Restart': 'Reiniciar', 'Sound: on': 'Sonido: sí', 'Sound: off': 'Sonido: no',
    'Rematch': 'Revancha', 'Change ballers': 'Cambiar jugadores',
    'You win!': '¡Ganaste!', 'The bot wins': 'Gana el bot', '{p} wins!': '¡Gana {p}!', 'First win against {l}!': '¡Primera victoria contra {l}!',
    'You': 'Tú', 'Points': 'Puntos', 'Field goals': 'Tiros de campo', 'Threes': 'Triples', 'Dunks': 'Volcadas', 'Blocks': 'Tapones',
    'Steals': 'Robos', 'Rebounds': 'Rebotes', 'Green releases': 'Tiros en verde',
    // during a match (score bug, banners and words over the court)
    'VS': 'VS', '{s} seconds · Bot: {l}': '{s} segundos · Bot: {l}', '{s} seconds · first to the buzzer': '{s} segundos · hasta la bocina',
    'Gold ball ×2': 'Pelota dorada ×2', 'Sudden death': 'Muerte súbita',
    'Hold SHOOT, let go at the top of the jump': 'Mantén TIRAR y suelta en lo más alto del salto', 'Hold {k}, let go at the top of the jump': 'Mantén {k} y suelta en lo más alto del salto',
    'SHOOT': 'TIRAR', 'JUMP': 'SALTAR', 'STEAL': 'ROBAR', 'FAKE': 'FINTA', 'DASH': 'SPRINT', 'HEAT': 'FUEGO', 'YOU': 'TÚ', 'BOT': 'BOT',
    'PERFECT': 'PERFECTO', 'GOOD': 'BIEN', 'EARLY': 'ANTES', 'LATE': 'TARDE',
    'SWISH!': '¡LIMPIO!', 'BANK!': '¡TABLERO!', 'SLAM!': '¡VOLCADA!', 'BUZZER BEATER!': '¡SOBRE LA BOCINA!', 'GAME!': '¡PARTIDO!',
    'BLOCKED!': '¡TAPÓN!', 'STOLEN!': '¡ROBADA!', 'ANKLES!': '¡TOBILLOS!', 'FAKED OUT!': '¡ENGAÑADO!', 'DENIED!': '¡NEGADO!',
    'LOCKDOWN!': '¡CANDADO!', 'HEAT!': '¡FUEGO!', 'GOALTEND': 'INTERFERENCIA', 'GOALTENDING': 'INTERFERENCIA', 'NO BASKET': 'NO VALE',
    'TAKE IT BACK': 'LLÉVALA ATRÁS', 'Take it back first': 'Primero llévala atrás', 'SHOT CLOCK': 'RELOJ DE TIRO', 'TIME!': '¡TIEMPO!',
    'GOLD BALL': 'PELOTA DORADA', 'The next basket counts double': 'El siguiente tanto vale doble',
    'SUDDEN DEATH': 'MUERTE SÚBITA', 'Next basket wins': 'El siguiente tanto gana', '{n} IN A ROW': '{n} SEGUIDOS',
    'New best streak: {n}': '¡Nueva mejor racha: {n}!',
    // controls panel (../keybinds.js)
    'Player 1, and you when playing alone': 'Jugador 1, y tú cuando juegas solo', 'Player 2, and you when playing alone': 'Jugador 2, y tú cuando juegas solo',
    'Left': 'Izquierda', 'Right': 'Derecha', 'Shoot (hold) / jump': 'Tirar (mantén) / saltar', 'Steal / pump fake': 'Robar / finta',
    'Dash': 'Sprint', 'Heat move': 'Jugada de Fuego', 'Sound on / off': 'Sonido sí / no'
  });
})();
