/*
 * Back Room Leaderboards: miles across all games (the "miles with us" of miles.js: play time plus points for wins and
 * bests), and each game's own boards (hours played, Elo, kills, best single rounds, Slipstream course records and fastest
 * laps per track…).
 *
 * Loaded like feedback.js: a <script defer> in the <head> of the Back Room page and the phone page, and by the home
 * page's reveal(). It adds a "Leaderboards" section under the games and reads nothing until that section is near the
 * screen (or someone picks a board), then reads rooms/lb-all/players once (Refresh reads it again). The last read is kept
 * on the device for 5 minutes and shared by every page and game panel (nodes()), with the player's own node read fresh.
 *
 * The data is written by stats.js inside each game: rooms/lb-all/players/<uid> =
 *   { n, c, x, z, h, ts, v: 1 or 2, st, g: { <game folder>: { s: seconds played, <stat>: number } }, … }
 * (v 2 adds q, lg, al and to; see stats.js). One person, two accounts: an anonymous account whose owner merged it into a
 * Google account says so in its own node (to: <uid>), and the Google node lists it (al: { <uid>: ms }) once it has taken
 * its hours in. Only when both agree is the anonymous entry left out (so nobody can hide someone else's); the admin page
 * can also merge two entries it judges to be one person (a signed `a`, below), which shows them as one row: per game the
 * hours and counts each account earned added back, and the better bests (see fold).
 * Every value is self-reported by the player's own browser, so everything is checked here before it's shown:
 * nodes that are too big, too old, from the future or the wrong shape are skipped, play time can't exceed 24 hours for
 * every day since the boards started (EPOCH), counts can't grow faster than RATE allows for the time played in that game,
 * each stat has a sane range (Elo 100–3000, a lap no quicker than its track allows, and so on), a best single round can't
 * beat the all-time count it's part of (le), and a course record can't beat that track's fastest lap times the laps. Slipstream's
 * lap and race records have a season (SLIP_SEASON): only the current season's names are read, so a reset wipes them for everyone. Names are cleaned and
 * always shown as text. It signs in through party.js (window.Party), so "You" is the same person as in the panels above.
 *
 * Ranked | Unranked | Total: a filter on every game's score boards (not Miles or a game's play time, which no mode
 * changes). stats.js keeps what a player scores with a game's switch on Unranked apart from the rest, in the node's gu
 * ({ <game folder>: { <stat>: number } }, the same names as g, no seconds and no Elo). parse checks it exactly like g
 * (the same ranges, rates against the same play time, le and K/D) into the row's gu, and modeRows makes the Unranked and
 * Total copies of the rows the boards are then drawn from (Total: running counts added up, bests the better, K/D again
 * from the added counts). Everything else (miles, tier badges, #1 tags, the ace, mini badges, Aisles, the admin page)
 * still reads the rows' own g, so it only ever counts ranked play. The filter starts on Ranked on every visit.
 *
 * To add a board for a game: give the game a row in GAMES (folder, name, and its stats: key, label, format, unit, range,
 * for running counts a RATE per second played, for a best single round the all-time count it can't exceed), and make
 * sure stats.js publishes that key (README: stats.js).
 *
 * The admin page (d06440218d1813a3/) reads the same nodes and loads this file with data-lib: it then only exposes the
 * checks, the games table and the formatters as window.BackRoomBoards and adds nothing to the page.
 *
 * Hours resets: the admin page can set someone's play time back to zero. Totals only ever grow (stats.js adds each device's
 * new seconds and never lowers a total), so a reset is a zero point instead: the seconds each game had at that moment, which are
 * subtracted from then on. Resets live at rooms/lb-rs/players/<the admin's uid> as { n, c, x, z, h, ts, v: 1, r, sig },
 * where r is the JSON of { <uid>: { t: when, b: { <game folder>: seconds }, h: 1, a: <uid> } } (no b: no reset; h: 1, the account is
 * removed from the boards altogether, for fake or junk accounts; a: the same person as that account, shown as one row with it)
 * and sig is
 * an ECDSA P-256 / SHA-256 signature of r by the admin key (adminkey.js; the same key pair as the ECDH one there). Anyone
 * can write a node there, so only nodes whose signature checks out count; for each uid the latest t wins.
 * Renames show live: social.js and party.js fire `backroom:name` ({ uid, n, mine }) when you rename yourself or when
 * someone's Online name changes, and the row for that uid takes the new name (cleaned and masked like any other) without
 * a new read. Your own rename also fixes n on your entry (social.js), so the next read has it too.
 * Rows show each player's avatar (avatar.js) and status tier badge (miles.js, worked out from the same checked node)
 * when those scripts are here. Whoever is first on the Miles board gets a "#1 all time" or "#1 this week" tag by that
 * badge wherever it is drawn (miles.js): after every read, tops() (the rank 1 rows of both spans) is handed to
 * BackRoomMiles.setTops; and when a badge is drawn elsewhere on the page before the boards were read, miles.js asks
 * for that read early (readTops), which the section then reuses for FRESH instead of reading again when it's scrolled to.
 * The same answer carries the Slipstream ace (ace(), below tops()): whoever leads the most Slipstream tracks, 3 or more,
 * worked out from the same rows; miles.js draws it as an earned award, and Slipstream's time boards say who holds it.
 * And Top Cracker (cracker(), after ace()), the second earned award: whoever has the most all-time Shell Crackers kills,
 * 25 or more, from the Kills board's own rows; Shell Crackers' Kills board says who holds it.
 * And the mini badges (topBoards() and gameTops(), after cracker()): whoever is first on each game's main board, with a
 * floor; miles.js draws a small shield per game, and that board says who holds it. One player holds at most 3 (capTops():
 * the first three in GAMES order; the rest are held by nobody), and the board says so.
 *
 * Miles board (the first board, 'all'): This week or All time (a toggle, This week unless this browser picked All time:
 * localStorage 'lb:span'; it also switches each game's play-time board, shown in miles). All time ranks by BackRoomMiles.of(node).miles, the
 * number behind the tier badge. This week is miles from play time only (miles.js's HOUR per hour), from the per-day history
 * d that stats.js keeps (seconds per game per local day, YYYYMMDD by the player's own browser): the dates from this week's
 * Monday to today, by the viewer's clock (the week starts on Monday, so the board empties at midnight on Sunday night),
 * plus tomorrow for someone in a time zone ahead. Wins and bests have no date, so they
 * only count in All time. Each day is checked like the hours (24 hours a day at most, games the boards know, at most
 * DAY_GAMES of them, plus d's '_': that day's time in games past stats.js's first eight, all together), each game's week
 * is no more than its all-time hours, and after an hours reset only the days from the reset's date count (and still no
 * more than the hours since the reset, so a reset zeroes the week too). The week is parse's wk ({ <game>: seconds, _ }),
 * week (seconds) and wtop (the game played most this week). weekOf also keeps dy ({ YYYYMMDD: seconds }, the same checks)
 * for every day from last week's Monday on, which the weekly Aisle contest uses (aisles.js).
 */
(function () {
  'use strict';
  var me = document.currentScript;
  if (document.getElementById('leaderboards')) return;
  // Game mode: stats.js loads this file inside a game page with data-game="<folder>" when its Leaderboard button is first
  // pressed. The same section is then built inside a panel over the page instead of in the page, fixed to that game (no
  // game picker; its boards, tracks and This week / All time work as usual), signed in through stats.js's connection
  // (BackRoomStats.conn) instead of party.js, and read when the panel is opened. BackRoomBoards.open(onClose) and
  // .close() show and hide it. The view is remembered per game ('lb:view:<folder>').
  var GAME = me && me.getAttribute('data-game') || '';
  if (!/^[a-z0-9-]{1,30}$/.test(GAME)) GAME = '';

  var PATH = 'rooms/lb-all/players', RS_PATH = 'rooms/lb-rs/players', RESETS = {}, SHOW_HIDDEN = false;
  // STALE: an entry nobody has updated for 180 days is skipped before anything else is read from it (entries are never
  // removed from the database, so this is what keeps old ones cheap to parse: a timestamp check, no JSON.stringify or
  // stats; they are still downloaded).
  // Spanish (lang.js): this script's words.
  var asLib = !!(document.currentScript && document.currentScript.hasAttribute('data-lib'));
  (function es(n) {
    if (!window.BackRoomLang) { if (n < 100) setTimeout(function () { es(n + 1); }, 100); return; }
    // Two tab names that mean something else on a game's own page (Slipstream's results and its number fonts), so a page
    // that only borrows this script (data-lib) keeps its own Spanish for them.
    if (!asLib) BackRoomLang.add({ 'Classic': 'Clásico', 'Finished': 'Terminados' });
    BackRoomLang.add({
      'Most miles flown across the Back Room, and the best in each game.': 'Las millas más voladas en The Back Room, y lo mejor de cada juego.',
      '{game} leaderboard': 'Tabla de posiciones de {game}', // the panel's title inside a game; the name stays as it is
      'Daily Puzzles': 'Puzles diarios', 'Players': 'Jugadores', 'Leaderboard type': 'Tipo de tabla', 'Aisle board': 'Tabla de Aisles', 'Aisle Miles': 'Millas de Aisles', 'Aisle Elo': 'Elo de Aisles', 'Schools': 'Escuelas',
      'Ranked': 'Con ranking', 'Unranked': 'Sin ranking', 'Total': 'Total', 'Match type': 'Tipo de partida',
      'Ranked: scores from ranked play. Badges and titles go by these boards.': 'Con ranking: puntajes de partidas con ranking. Las insignias y los títulos se deciden con estas tablas.',
      'Unranked: scores from play with a game’s switch on Unranked, counted since December 2026. Elo is never unranked.': 'Sin ranking: puntajes de partidas con el interruptor del juego en Sin ranking, contados desde diciembre de 2026. El Elo nunca es sin ranking.',
      'Total: ranked and unranked play together. Counts are added up and bests take the better of the two.': 'Total: partidas con y sin ranking juntas. Los conteos se suman y los récords toman el mejor de los dos.',
      'Nobody has an unranked score here yet. Set the game to Unranked and play to be the first.': 'Nadie tiene un puntaje sin ranking aquí todavía. Pon el juego en Sin ranking y juega para ser el primero.',
      'Elo only moves in ranked matches, so it has no unranked board.': 'El Elo solo cambia en partidas con ranking, así que no tiene tabla sin ranking.',
      'Refresh': 'Actualizar', 'Board': 'Tabla', 'Track': 'Pista', 'Time span': 'Período', 'This week': 'Esta semana', 'All time': 'Histórico',
      'Miles (all games)': 'Millas (todos los juegos)', 'Miles · all games · this week': 'Millas · todos los juegos · esta semana', 'Miles · all games · all time': 'Millas · todos los juegos · histórico',
      'The boards load when you scroll down to them.': 'Las tablas cargan cuando bajas hasta ellas.',
      'Every lap counts, corner cuts included. Clean lap has the times with no cut.': 'Cuenta cada vuelta, incluso con curvas cortadas. Vuelta limpia tiene los tiempos sin cortes.',
      'Race times include any track-cut penalties (+2.5 s each).': 'Los tiempos de carrera incluyen las penalizaciones por cortar pista (+2,5 s cada una).',
      'This week counts miles from play time since Monday. Wins and bests count in All time.': 'Esta semana cuenta millas por tiempo de juego desde el lunes. Las victorias y récords cuentan en Histórico.',
      'All time: miles from time spent playing plus points for wins and bests, the same miles as each player’s status tier.': 'Histórico: millas por el tiempo que pasas jugando más puntos por victorias y récords, las mismas millas que el nivel de cada jugador.',
      'This week counts miles from play time in this game since Monday.': 'Esta semana cuenta millas por tiempo de juego en este juego desde el lunes.',
      'All time: miles from time spent playing this game.': 'Histórico: millas por el tiempo que pasas jugando este juego.',
      'Play time counts while a game is open and you’re playing. Scores are reported by each player’s own browser, so they’re for bragging rights, not prizes.':
        'El tiempo de juego cuenta mientras un juego está abierto y estás jugando. Los puntajes los informa el navegador de cada jugador, así que son para presumir, no para premios.',
      'Season {n}: Slipstream’s lap and race records were reset on {d}, after track fixes and gentler barriers made older times unfair to compare. Times set before then no longer count. Elo and play time were kept.':
        'Temporada {n}: los récords de vuelta y carrera de Slipstream se reiniciaron el {d}, después de que arreglos de pista y barreras más suaves hicieran injusto comparar con tiempos viejos. Los tiempos anteriores ya no cuentan. Se mantuvieron el Elo y el tiempo de juego.',
      'Refreshing…': 'Actualizando…', 'Loading the leaderboards…': 'Cargando las tablas…',
      'The leaderboards need the Party panel, which didn’t load. Reload the page to try again.': 'Las tablas necesitan el panel de Grupo, que no cargó. Recarga la página para reintentar.',
      'Couldn’t reach the leaderboards. If you’re on a school or work network it may be blocking the game database.': 'No se pudo llegar a las tablas. Si estás en la red de la escuela o del trabajo, puede que bloquee la base de datos del juego.',
      'Tracks with times': 'Pistas con tiempos', 'No times yet this season': 'Todavía no hay tiempos esta temporada', 'no times yet': 'sin tiempos todavía',
      '· {n} driver': '· {n} piloto', '· {n} drivers': '· {n} pilotos', 'Miles from play time': 'Millas por tiempo de juego', 'Miles': 'Millas', 'Fastest lap · every track': 'Vuelta más rápida · todas las pistas', 'All tracks': 'Todas las pistas',
      'Fastest lap': 'Vuelta más rápida', 'Clean lap': 'Vuelta limpia', 'Fastest clean lap': 'Vuelta limpia más rápida', 'Most: {n}': 'Más: {n}',
      'Clean times: no corner was cut on': 'Tiempos limpios: no se cortó ninguna curva en', 'any lap of the race.': 'ninguna vuelta de la carrera.', 'the lap.': 'la vuelta.',
      // Board names (game names stay in English).
      'Best score': 'Mejor puntaje', 'Best streak': 'Mejor racha', 'Daily wins': 'Victorias diarias', 'Best daily streak': 'Mejor racha diaria', 'Fewest guesses': 'Menos intentos',
      'Fewest guesses (daily)': 'Menos intentos (diario)', 'Fewest guesses in a daily win': 'Menos intentos en una victoria diaria', 'Match wins': 'Partidas ganadas',
      'Online match wins': 'Partidas en línea ganadas', 'Online wins': 'Victorias en línea', 'Round wins': 'Rondas ganadas', 'Rounds won': 'Rondas ganadas', 'Races won': 'Carreras ganadas',
      'Most kills in a match': 'Más bajas en una partida', 'Kills (all time)': 'Bajas (histórico)', 'Kills counted for K/D': 'Bajas para K/D', 'K/D (all time)': 'K/D (histórico)',
      'Most wrecks in a round': 'Más choques en una ronda', 'Wrecks (all time)': 'Choques (histórico)', 'Wrecks counted for K/D': 'Choques para K/D', 'Times wrecked': 'Veces chocado',
      'Most knockouts in a match': 'Más derribos en una partida', 'Knockouts (all time)': 'Derribos (histórico)', 'Knockouts': 'Derribos', 'Best match': 'Mejor partida', 'Best placing': 'Mejor puesto', 'Matches played': 'Partidas jugadas', 'Touches (all time)': 'Toques (histórico)',
      'Longest touch streak': 'Racha de toques más larga', 'Most goals in a match': 'Más goles en una partida', 'Goals (all time)': 'Goles (histórico)', 'Longest snake': 'Serpiente más larga',
      'Cut-offs (all time)': 'Cortes (histórico)', 'Best Daily score': 'Mejor puntaje diario', 'Best Daily streak': 'Mejor racha diaria', 'Biggest pot (practice)': 'Bote más grande (práctica)',
      'Hands played (practice)': 'Manos jugadas (práctica)', 'Most hiders found in a round': 'Más escondidos encontrados en una ronda', 'Hiders found (all time)': 'Escondidos encontrados (histórico)',
      'Rounds stayed hidden': 'Rondas sin ser encontrado', 'Fastest tower': 'Torre más rápida', 'Fastest obby (all 49 stages)': 'Obby más rápido (las 49 etapas)', 'Fastest obby': 'Obby más rápido',
      'Towers climbed': 'Torres escaladas', 'Fastest full run (all 25 levels)': 'Recorrido completo más rápido (los 25 niveles)', 'Fastest full run': 'Recorrido completo más rápido',
      'Most stars': 'Más estrellas', 'Levels cleared (all time)': 'Niveles superados (histórico)', 'Levels cleared': 'Niveles superados', 'Best height': 'Mayor altura',
      'Fastest to the Crown (3000 m)': 'Más rápido a la Corona (3000 m)', 'The Crown': 'La Corona',
      'Fastest from the Crown gate to the Lodestar (6000 m)': 'Más rápido de la puerta de la Corona a la Estrella Guía (6000 m)', 'The Lodestar': 'La Estrella Guía', 'Fastest to the old summit (1000 m)': 'Más rápido a la vieja cumbre (1000 m)', 'Old summit': 'Vieja cumbre',
      'Longest run (classic Rollaway)': 'Carrera más larga (Rollaway clásico)', 'Best score (classic Rollaway)': 'Mejor puntaje (Rollaway clásico)', 'Classic score': 'Puntaje clásico',
      'Longest Endless run': 'Carrera infinita más larga', 'Best Endless score': 'Mejor puntaje en Infinito', 'Medals (of 72)': 'Medallas (de 72)', 'Power crystals collected': 'Cristales de poder juntados', 'Runs (all time)': 'Carreras (histórico)',
      'Most props found in a round': 'Más objetos encontrados en una ronda', 'Longest survival as a prop': 'Más tiempo sobreviviendo como objeto', 'Props found (all time)': 'Objetos encontrados (histórico)',
      'Most crowns in a row': 'Más coronas seguidas', 'Shows played': 'Shows jugados', 'Answers given (all time)': 'Respuestas dadas (histórico)', 'Longest answer streak': 'Racha de respuestas más larga',
      'Fastest typing (words per minute)': 'Escritura más rápida (palabras por minuto)', 'Races finished': 'Carreras terminadas',
      'Lines cleared (all time)': 'Líneas borradas (histórico)', 'Biggest tile': 'Ficha más grande', 'Most lines': 'Más líneas', 'Watermelons grown (all time)': 'Sandías logradas (histórico)',
      'Most waves held': 'Más oleadas aguantadas', 'Wins against bots': 'Victorias contra bots', 'Bot wins': 'Victorias vs. bots',
      'Dunks against bots (all time)': 'Volcadas contra bots (histórico)', 'Dunks': 'Volcadas', 'Most shots in a row (practice)': 'Más tiros seguidos (práctica)',
      'Practice streak': 'Racha de práctica', 'Most wins in a row against bots (Normal or harder)': 'Más victorias seguidas contra bots (Normal o más)', 'Win streak': 'Racha de victorias', 'Tanks knocked out against bots (all time)': 'Tanques eliminados contra bots (histórico)', 'Knockouts': 'Eliminaciones', 'Toughest bot beaten (1 Easy to 4 Expert)': 'Bot más difícil vencido (1 Fácil a 4 Experto)', 'Daily puzzles finished': 'Puzles diarios terminados', 'Best daily streak (any puzzle)': 'Mejor racha diaria (cualquier puzle)',
      'Best run': 'Mejor partida', 'Best daily course run': 'Mejor recorrido del día', 'Daily best': 'Récord del día', 'Online rounds won (all time)': 'Rondas en línea ganadas (histórico)', 'Rounds won against bots (all time)': 'Rondas ganadas contra bots (histórico)',
      'Bouts won against bots (all time)': 'Asaltos ganados contra bots (histórico)', 'Bouts won': 'Asaltos ganados', 'Most wins in a row (Normal or harder)': 'Más victorias seguidas (Normal o más difícil)',
      'Goals against bots (all time)': 'Goles contra bots (histórico)', 'Goals': 'Goles', 'Most wins in a row against bots': 'Más victorias seguidas contra bots',
      'Spike winners against bots (all time)': 'Remates ganadores contra bots (histórico)', 'Spike winners': 'Remates ganadores',
      'Perfect days': 'Días perfectos', 'Perfect days (no mistakes)': 'Días perfectos (sin errores)', 'Clean daily solves': 'Resueltos limpios diarios', 'Daily clues solved': 'Pistas diarias resueltas',
      'No hints': 'Sin pistas', 'Solved with no hints': 'Resuelto sin pistas', 'Daily puzzles solved': 'Puzles diarios resueltos', 'Best practice rating': 'Mejor puntuación de práctica', 'Practice rating': 'Puntuación de práctica', 'Spotless dailies': 'Diarios impecables', 'Guesses to spare': 'Intentos de sobra', 'Mistakes to spare': 'Errores de sobra',
      // A game's main board: who holds its mini badge (miles.js). Names and values are filled in as they are.
      '{who}, with {v}.': '{who}, con {v}.', '{who}, with {v} each.': '{who}, con {v} cada uno.',
      '{who}, with {v} on {b}.': '{who}, con {v} en {b}.', '{who}, with {v} each on {b}.': '{who}, con {v} cada uno en {b}.',
      'unclaimed.': 'sin dueño.', '{n} players share the top, so {b} decides: {v}.': '{n} jugadores comparten el primer puesto, así que decide {b}: {v}.',
      'Whoever is first on this board holds its badge.': 'Quien esté primero en esta tabla tiene su insignia.',
      'Whoever is first on this board holds its badge (at least {m}).': 'Quien esté primero en esta tabla tiene su insignia (al menos {m}).',
      'Whoever is first on this board holds its badge (at most {m}).': 'Quien esté primero en esta tabla tiene su insignia (como máximo {m}).',
      'Whoever is first on {b} holds its badge; while nobody is on it, the next of these with anyone on it counts: {l}.': 'Quien esté primero en {b} tiene su insignia; mientras nadie esté en esa tabla, cuenta la primera de estas que tenga a alguien: {l}.',
      'Top player in {g}:': 'Mejor jugador en {g}:',
      // The cap (capTops): a leader past their games that count. Game names stay in English.
      'You already hold {c} badges ({l}), the most one player can hold, so this one doesn’t count for you and nobody else gets it.': 'Ya tienes {c} insignias ({l}), el máximo para un jugador, así que esta no te cuenta y nadie más la recibe.',
      '{n} already holds {c} badges ({l}), the most one player can hold, so this one doesn’t count for them and nobody else gets it.': '{n} ya tiene {c} insignias ({l}), el máximo para un jugador, así que esta no le cuenta y nadie más la recibe.',
      'This is one of the {c} that count for you: {l}.': 'Esta es una de las {c} que te cuentan: {l}.',
      'You can still pick its badge to show by your name in place of another: open You at the top of the Online panel.': 'Igual puedes elegir que su insignia se vea junto a tu nombre en lugar de otra: abre Tú, arriba del panel En línea.',
      'Best Open Season score': 'Mejor puntaje en Temporada abierta', 'Open Season': 'Temporada abierta', 'Stars (of 60)': 'Estrellas (de 60)', 'Longest clean shot': 'Tiro limpio más largo', 'Longest shot': 'Tiro más largo', 'Animals taken (all time)': 'Animales cazados (histórico)', 'Animals': 'Animales', 'Hunts finished (all time)': 'Cacerías terminadas (histórico)', 'Hunts': 'Cacerías',
      'Par days': 'Días en par', 'Par days (no hints)': 'Días en par (sin pistas)', 'Perfect routes': 'Rutas perfectas', 'Most entries found': 'Más respuestas encontradas',
      // The names, values and sentences that used to stay in English.
      'unclaimed. Nobody leads {n} tracks yet. It goes to whoever holds the fastest lap on the most tracks, {m} or more.': 'sin dueño. Nadie lidera {n} pistas todavía. Se lo lleva quien tenga la vuelta más rápida en más pistas, {m} o más.',
      '{who}, leading {n} tracks. It goes to whoever holds the fastest lap on the most tracks, {m} or more.': '{who} lidera {n} pistas. Se lo lleva quien tenga la vuelta más rápida en más pistas, {m} o más.',
      '{who}, leading {n} tracks each. It goes to whoever holds the fastest lap on the most tracks, {m} or more.': '{who} lideran {n} pistas cada uno. Se lo lleva quien tenga la vuelta más rápida en más pistas, {m} o más.',
      'unclaimed. Nobody has {n} kills yet. It goes to whoever has the most Shell Crackers kills of all time, {m} or more.': 'sin dueño. Nadie tiene {n} bajas todavía. Se lo lleva quien tenga más bajas en Shell Crackers en total, {m} o más.',
      '{who}, with {n} kills. It goes to whoever has the most Shell Crackers kills of all time, {m} or more.': '{who}, con {n} bajas. Se lo lleva quien tenga más bajas en Shell Crackers en total, {m} o más.',
      '{who}, with {n} kills each. It goes to whoever has the most Shell Crackers kills of all time, {m} or more.': '{who}, con {n} bajas cada uno. Se lo lleva quien tenga más bajas en Shell Crackers en total, {m} o más.',
      'Slipstream ace:': 'As de Slipstream:',
      'Deaths': 'Muertes', 'Best 9-hole card (fewest strokes)': 'Mejor tarjeta de 9 hoyos (menos golpes)', 'Holes in one': 'Hoyos en uno',
      'Holes played': 'Hoyos jugados', 'Online round wins': 'Rondas en línea ganadas', 'Best daily hole streak': 'Mejor racha del hoyo diario',
      'Wins': 'Victorias', 'Stars (of {n})': 'Estrellas (de {n})', 'Levels escaped (of {n})': 'Niveles escapados (de {n})',
      'Fastest total (World {n})': 'Total más rápido (Mundo {n})', 'Escapes': 'Escapes', 'Longest Endless run · {c}': 'Carrera infinita más larga · {c}',
      'Levels cleared (of {n})': 'Niveles superados (de {n})', 'Longest run': 'Carrera más larga', 'Medals (of {n})': 'Medallas (de {n})',
      'Gold medals or better (of {n})': 'Medallas de oro o mejores (de {n})', 'Gold discs (of {n})': 'Discos de oro (de {n})',
      'Clears (all time)': 'Niveles superados (histórico)', 'Crowns': 'Coronas', 'Deepest daily dive': 'Buceo diario más profundo',
      'Daily dives': 'Buceos diarios', 'Blowfish Brawl wins': 'Victorias en Blowfish Brawl', 'Best score (Classic)': 'Mejor puntaje (Clásico)',
      'Best score (Mega {n})': 'Mejor puntaje (Mega {n})', 'Best score (College)': 'Mejor puntaje (Universidades)',
      'Best score (Dessert)': 'Mejor puntaje (Postres)', 'Best score (Sand)': 'Mejor puntaje (Arena)', 'Biggest tile (Classic)': 'Ficha más grande (Clásico)',
      'Most lines in a game (Classic)': 'Más líneas en una partida (Clásico)', 'Fastest escape (Normal or Hard)': 'Escape más rápido (Normal o Difícil)',
      'Escapes (all time)': 'Escapes (histórico)', 'Teammates pulled out (all time)': 'Compañeros rescatados (histórico)',
      'Best chain': 'Mejor cadena', 'Places with gold (of 6)': 'Lugares con oro (de 6)', 'Online battles won (all time)': 'Batallas en línea ganadas (histórico)',
      'Battles won': 'Batallas ganadas', 'Runs finished (all time)': 'Carreras terminadas (histórico)',
      'Matches won (all time)': 'Partidas ganadas (histórico)', 'Beds broken (all time)': 'Camas rotas (histórico)',
      'Final knockouts (all time)': 'Eliminaciones finales (histórico)', 'Gloomwardens beaten (all time)': 'Gloomwardens vencidos (histórico)',
      'Wins against the computer': 'Victorias contra la computadora', 'Touchdowns (all time)': 'Touchdowns (histórico)',
      'Toughest level beaten (1 Rookie to 3 All-Star)': 'Nivel más difícil superado (de 1 Novato a 3 Estrella)',
      'Threes made (all time)': 'Triples anotados (histórico)', 'Dunks (all time)': 'Volcadas (histórico)',
      'Goals scored (all time)': 'Goles marcados (histórico)',
      'Toughest level beaten (1 Amateur to 3 World Class)': 'Nivel más difícil superado (de 1 Aficionado a 3 Clase mundial)',
      'Furthest night survived': 'Noche más lejana superada', 'Nights survived (all time)': 'Noches superadas (histórico)',
      'Birdies or better (all time)': 'Birdies o mejores (histórico)', 'Rounds finished (all time)': 'Rondas terminadas (histórico)',
      'Fastest clean daily solve': 'Resuelto limpio diario más rápido', 'Fastest Easy (no hints)': 'Fácil más rápido (sin pistas)',
      'Fastest Medium (no hints)': 'Medio más rápido (sin pistas)', 'Fastest Hard (no hints)': 'Difícil más rápido (sin pistas)',
      'Most guesses to spare (of {n})': 'Más intentos de sobra (de {n})', 'Most squares filled (of {n})': 'Más casillas completadas (de {n})',
      'Daily wins (6+ squares)': 'Victorias diarias (6 casillas o más)', 'Most mistakes to spare (of {n})': 'Más errores de sobra (de {n})',
      'Best daily run (of {n})': 'Mejor racha diaria (de {n})', 'Best unlimited streak': 'Mejor racha ilimitada',
      'Daily wins (5+)': 'Victorias diarias (5 o más)', 'Daily wins (half or more)': 'Victorias diarias (la mitad o más)', 'Best card': 'Mejor tarjeta',
      'Touches': 'Toques', 'Levels escaped': 'Niveles escapados', 'Fastest total': 'Total más rápido', 'World {n} total': 'Total del mundo {n}',
      'Levels': 'Niveles', 'Crystals': 'Cristales', 'Runs': 'Carreras', 'Distance': 'Distancia', 'Medals': 'Medallas', 'Golds': 'Oros',
      'Discs': 'Discos', 'Clears': 'Superados', 'Answers': 'Respuestas', 'College': 'Universidades', 'Dessert': 'Postres', 'Sand': 'Arena',
      'Watermelons': 'Sandías', 'Fastest escape': 'Escape más rápido', 'Rescues': 'Rescates', 'Beds broken': 'Camas rotas',
      'Final KOs': 'Eliminaciones finales', 'Touchdowns': 'Touchdowns', 'Threes': 'Triples', 'Furthest night': 'Noche más lejana',
      'Nights survived': 'Noches superadas', 'Stars': 'Estrellas', 'Birdies': 'Birdies', 'Rounds': 'Rondas', 'Streak': 'Racha',
      'Fastest': 'Más rápido', 'Fastest Easy': 'Fácil más rápido', 'Fastest Medium': 'Medio más rápido', 'Fastest Hard': 'Difícil más rápido',
      'Squares': 'Casillas', 'Unlimited streak': 'Racha ilimitada', 'Found': 'Encontradas',
      'Best run': 'Mejor bajada', 'Farthest run (m)': 'Bajada más larga (m)', 'Farthest (m)': 'Más larga (m)', 'Best single trick': 'Mejor truco individual',
      'Best trick': 'Mejor truco', 'Flips landed (all time)': 'Volteretas logradas (histórico)', 'Flips': 'Volteretas',
      'Course record · {t} · {n} lap': 'Récord del circuito · {t} · {n} vuelta', 'Course record · {t} · {n} laps': 'Récord del circuito · {t} · {n} vueltas',
      'Clean course record · {t} · {n} lap': 'Récord limpio del circuito · {t} · {n} vuelta',
      'Clean course record · {t} · {n} laps': 'Récord limpio del circuito · {t} · {n} vueltas', 'Fastest lap · {t}': 'Vuelta más rápida · {t}',
      'Fastest clean lap · {t}': 'Vuelta limpia más rápida · {t}', '{n}-lap record': 'Récord a {n} vueltas', '{n}-lap clean': 'Limpio a {n} vueltas',
      '· this week': '· esta semana', '· all time': '· histórico', '· unranked': '· sin ranking', '· ranked + unranked': '· con y sin ranking',
      'Fastest lap on {h} of {t} tracks so far this season. Pick a track for its full board.': 'Hay vuelta más rápida en {h} de {t} pistas en lo que va de la temporada. Elegí una pista para ver su tabla completa.',
      'No lap times on any track yet this season. Race to set the first.': 'Todavía no hay tiempos en ninguna pista esta temporada. Corré para marcar el primero.',
      'Nobody has played {g} this week yet. Pick All time to see everyone.': 'Nadie jugó a {g} esta semana todavía. Elegí Histórico para ver a todos.',
      'Nobody has played this week yet. Play any game for a minute to get on it.': 'Nadie jugó esta semana todavía. Jugá un minuto a cualquier juego para aparecer.',
      'Nobody’s on the board yet. Play any game for a minute to get on it.': 'Todavía no hay nadie en la tabla. Jugá un minuto a cualquier juego para aparecer.',
      'No clean {n}-lap race at {t} yet this season. Drive one without cutting a corner to set it.': 'Todavía no hay una carrera limpia de {n} vueltas en {t} esta temporada. Hacé una sin cortar curvas para marcarla.',
      'No clean lap at {t} yet this season. Drive one without cutting a corner to set it.': 'Todavía no hay una vuelta limpia en {t} esta temporada. Hacé una sin cortar curvas para marcarla.',
      'No course record at {t} over {n} lap yet this season. Finish a race of that length there to set one.': 'Todavía no hay récord en {t} a {n} vuelta esta temporada. Terminá una carrera de esa distancia ahí para marcarlo.',
      'No course record at {t} over {n} laps yet this season. Finish a race of that length there to set one.': 'Todavía no hay récord en {t} a {n} vueltas esta temporada. Terminá una carrera de esa distancia ahí para marcarlo.',
      'No lap times at {t} yet this season. Race there to set one.': 'Todavía no hay tiempos en {t} esta temporada. Corré ahí para marcar uno.',
      'Nobody has a score here yet. Play {g} to be the first.': 'Nadie tiene un puntaje acá todavía. Jugá a {g} para ser el primero.',
      '{n} player.': '{n} jugador.', '{n} players.': '{n} jugadores.',
      '{n} player. You’re not on this board yet.': '{n} jugador. Todavía no estás en esta tabla.',
      '{n} players. You’re not on this board yet.': '{n} jugadores. Todavía no estás en esta tabla.', '{n} player. You’re #{r}.': '{n} jugador. Sos el #{r}.',
      '{n} players. You’re #{r}.': '{n} jugadores. Sos el #{r}.', 'Loading the Aisles…': 'Cargando los Aisles…',
      'Loading the schools…': 'Cargando las escuelas…'
    });
  })(0);
  var TOP = 25, MAX_NODES = 20000, NODE_MAX = 20000, MAX_STATS = 240, STALE = 180 * 86400000;
  var EPOCH = Date.UTC(2026, 9, 21);            // the day stats.js started counting
  var WEEK_DAYS = 7, DAY_GAMES = 12, DAY_REST = '_';   // This week: the most dates (Monday to Sunday); games a day accepted (stats.js keeps 8); d's other-games key
  var NAME_MAX = 14;

  // Stat formats: n (a count), elo, time (seconds to the millisecond, lower wins), dur (seconds, higher wins), m (metres), days, chips.
  // low: 1 ranks a count lowest first (fewest guesses); the key must be in stats.js's LOWER too, so devices merge to the smaller.
  // u: the unit a count is shown with ('kill' → '12 kills'). lo/hi: the sane range (anything outside is dropped).
  // rate: most per second played in that game (running counts only; rateOf: 'daily' uses the seconds of every game in the
  // Daily Puzzles group together). le: a best single round, which can't be more than
  // this all-time count (and is dropped without it). sum: 1 marks a running count without a rate (one that only goes up as
  // you play: hands, towers, crowns…), so an admin merge of two devices adds it up like the counts with a rate. hide: checked and kept (the admin page shows it) but not a board.
  // gone: 1 on a game's row: an archived game (README: Archived Back Room games). Its numbers are still checked and still
  // count toward hours and miles, and its own page still shows its boards, but it is left out of the Board menu here and
  // has no mini badge (topBoards), so no weekly title either. Take the flag off to bring the game back.
  // kd: a ratio worked out here from two checked counts, kills / max(1, deaths) to 2 decimals and at most `hi`, ranked
  // only with at least `min` kills; the node's own kd is never read. Its kills are `kdkills`, counted from the same
  // moment as deaths (so kills from before deaths were counted can't inflate it), and no more than the all-time count.
  // Boards show in this order, after Hours.
  var GAMES = [
    { d: 'rumble-karts', n: 'Rumble Karts', st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'rwrecks', l: 'Most wrecks in a round', f: 'n', u: 'wreck', hi: 60, le: 'wrecks' },
      { k: 'wrecks', l: 'Wrecks (all time)', f: 'n', u: 'wreck', rate: 0.5 },
      { k: 'kdkills', l: 'Wrecks counted for K/D', f: 'n', u: 'wreck', rate: 0.5, le: 'wrecks', hide: true },
      { k: 'deaths', l: 'Times wrecked', f: 'n', u: 'time', rate: 0.5, hide: true },
      { k: 'kd', l: 'K/D (all time)', chip: 'K/D', f: 'kd', kd: ['kdkills', 'deaths'], min: 20, hi: 100 },
      { k: 'wins', l: 'Round wins', f: 'n', u: 'win', rate: 1 / 60 }] },
    { d: 'shell-crackers', n: 'Shell Crackers', st: [
      { k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'mkills', l: 'Most kills in a match', f: 'n', u: 'kill', hi: 30, le: 'kills' },
      { k: 'kills', l: 'Kills (all time)', f: 'n', u: 'kill', rate: 0.5 },
      { k: 'kdkills', l: 'Kills counted for K/D', f: 'n', u: 'kill', rate: 0.5, le: 'kills', hide: true },
      { k: 'deaths', l: 'Deaths', f: 'n', u: 'death', rate: 0.5, hide: true },
      { k: 'kd', l: 'K/D (all time)', chip: 'K/D', f: 'kd', kd: ['kdkills', 'deaths'], min: 20, hi: 100 }] },
    { d: 'blockstorm', n: 'Blockstorm', st: [
      { k: 'mkills', l: 'Most kills in a match', f: 'n', u: 'kill', hi: 150, le: 'kills' },
      { k: 'kills', l: 'Kills (all time)', f: 'n', u: 'kill', rate: 0.5 },
      { k: 'kdkills', l: 'Kills counted for K/D', f: 'n', u: 'kill', rate: 0.5, le: 'kills', hide: true },
      { k: 'deaths', l: 'Deaths', f: 'n', u: 'death', rate: 0.5, hide: true },
      { k: 'kd', l: 'K/D (all time)', chip: 'K/D', f: 'kd', kd: ['kdkills', 'deaths'], min: 20, hi: 100 },
      { k: 'wins', l: 'Online match wins', f: 'n', u: 'win', rate: 1 / 60 }] },
    { d: 'sky-duel', n: 'Sky Duel', st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'mkills', l: 'Most kills in a match', f: 'n', u: 'kill', hi: 60, le: 'kills' },
      { k: 'kills', l: 'Kills (all time)', f: 'n', u: 'kill', rate: 0.5 },
      { k: 'kdkills', l: 'Kills counted for K/D', f: 'n', u: 'kill', rate: 0.5, le: 'kills', hide: true },
      { k: 'deaths', l: 'Deaths', f: 'n', u: 'death', rate: 0.5, hide: true },
      { k: 'kd', l: 'K/D (all time)', chip: 'K/D', f: 'kd', kd: ['kdkills', 'deaths'], min: 20, hi: 100 },
      { k: 'wins', l: 'Online match wins', f: 'n', u: 'win', rate: 1 / 60 }] },
    { d: 'kerfuffle', n: 'Smash Dudes', st: [{ k: 'wins', l: 'Online match wins', f: 'n', u: 'win', rate: 1 / 60 },
      { k: 'mkos', l: 'Most knockouts in a match', chip: 'Best match', f: 'n', u: 'knockout', hi: 15, le: 'kos' },
      { k: 'kos', l: 'Knockouts (all time)', chip: 'Knockouts', f: 'n', u: 'knockout', rate: 0.5 }] },
    { d: 'putterby', n: 'Putt Putt', st: [
      { k: 'card9', l: 'Best 9-hole card (fewest strokes)', chip: 'Best card', f: 'n', u: 'stroke', low: 1, lo: 9, hi: 72 },
      { k: 'aces', l: 'Holes in one', f: 'n', u: 'ace', rate: 0.25 },
      { k: 'holes', l: 'Holes played', f: 'n', u: 'hole', rate: 0.3 },
      { k: 'wins', l: 'Online round wins', f: 'n', u: 'win', rate: 1 / 60 },
      { k: 'dstreak', l: 'Best daily hole streak', f: 'days', hi: 3650 }] },
    { d: 'backrooms-1v1', n: 'Backrooms 1v1–4v4', st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'mkills', l: 'Most kills in a match', f: 'n', u: 'kill', hi: 80, le: 'kills' },
      { k: 'kills', l: 'Kills (all time)', f: 'n', u: 'kill', rate: 0.5 },
      { k: 'kdkills', l: 'Kills counted for K/D', f: 'n', u: 'kill', rate: 0.5, le: 'kills', hide: true },
      { k: 'deaths', l: 'Deaths', f: 'n', u: 'death', rate: 0.5, hide: true },
      { k: 'kd', l: 'K/D (all time)', chip: 'K/D', f: 'kd', kd: ['kdkills', 'deaths'], min: 20, hi: 100 },
      { k: 'wins', l: 'Match wins', f: 'n', u: 'win', rate: 1 / 20 }] },
    { d: 'drop-zone', n: 'Battle Royale', st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'wins', l: 'Wins', f: 'n', u: 'win', rate: 1 / 120 },
      { k: 'kills', l: 'Most knockouts in a match', f: 'n', u: 'knockout', hi: 29 },
      { k: 'place', l: 'Best placing', chip: 'Best placing', f: 'n', lo: 1, hi: 30, low: 1 },
      { k: 'matches', l: 'Matches played', f: 'n', u: 'match', rate: 1 / 60 }] },
    { d: 'lunge-line', n: 'Lokop', st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'wins', l: 'Online wins', f: 'n', u: 'win', rate: 1 / 45 },
      { k: 'kills', l: 'Touches (all time)', chip: 'Touches', f: 'n', u: 'touch', rate: 1 },
      { k: 'streak', l: 'Longest touch streak', chip: 'Best streak', f: 'n', u: 'touch', hi: 500, le: 'kills' }] },
    { d: 'slipstream', n: 'Slipstream', laps: true, st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 }] },
    { d: 'boostball', n: 'Boostball', st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'mgoals', l: 'Most goals in a match', f: 'n', u: 'goal', hi: 40, le: 'goals' },
      { k: 'goals', l: 'Goals (all time)', f: 'n', u: 'goal', rate: 0.2 },
      { k: 'wins', l: 'Match wins', f: 'n', u: 'win', rate: 1 / 30 }] },
    { d: 'coil', n: 'Slither Snake', st: [{ k: 'best', l: 'Longest snake', f: 'n', hi: 100000 }, { k: 'kills', l: 'Cut-offs (all time)', f: 'n', u: 'cut-off', rate: 0.5 }] },
    { d: 'trivium', n: 'Trivium', st: [{ k: 'daily', l: 'Best Daily score', f: 'n', u: 'pt', hi: 20000 }, { k: 'streak', l: 'Best Daily streak', f: 'days', hi: 3650 }] },
    { d: 'showdown', n: 'Showdown', st: [{ k: 'pot', l: 'Biggest pot (practice)', f: 'chips', hi: 1e7 }, { k: 'hands', l: 'Hands played (practice)', f: 'n', u: 'hand', hi: 1e7, sum: 1 }] },
    { d: 'chromaflage', n: 'Chromaflage', st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'rfound', l: 'Most hiders found in a round', f: 'n', u: 'hider', hi: 7, le: 'found' },
      { k: 'found', l: 'Hiders found (all time)', f: 'n', u: 'hider', rate: 0.2 },
      { k: 'hidden', l: 'Rounds stayed hidden', f: 'n', u: 'round', rate: 1 / 20 }] },
    { d: 'spire', n: 'Spire', st: [
      { k: 'tower', l: 'Fastest tower', f: 'time', lo: 20, hi: 36000 },
      { k: 'obby', l: 'Fastest obby (all 49 stages)', chip: 'Fastest obby', f: 'time', lo: 120, hi: 360000 },
      { k: 'towers', l: 'Towers climbed', f: 'n', u: 'tower', hi: 1e6, sum: 1 }] },
    { d: 'turbo-trail', n: 'Turbo Trail', st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'obby', l: 'Fastest full run (all 25 levels)', chip: 'Fastest full run', f: 'time', lo: 150, hi: 360000 },
      { k: 'stars', l: 'Most stars', f: 'n', u: 'star', hi: 75 },
      { k: 'levels', l: 'Levels cleared (all time)', chip: 'Levels cleared', f: 'n', u: 'level', rate: 1 / 4 },
      { k: 'wins', l: 'Races won', f: 'n', u: 'win', rate: 1 / 30 }] },
    { d: 'escapade', n: 'Escapade', st: [
      { k: 'stars', l: 'Stars (of 144)', f: 'n', u: 'star', hi: 144 },
      { k: 'cleared', l: 'Levels escaped (of 48)', chip: 'Levels escaped', f: 'n', u: 'level', hi: 48 },
      { k: 'total', l: 'Fastest total (World 1)', chip: 'Fastest total', f: 'time', lo: 60, hi: 36000 },
      { k: 'total-w2', l: 'Fastest total (World 2)', chip: 'World 2 total', f: 'time', lo: 90, hi: 36000 },
      { k: 'total-w3', l: 'Fastest total (World 3)', chip: 'World 3 total', f: 'time', lo: 120, hi: 36000 },
      { k: 'total-w4', l: 'Fastest total (World 4)', chip: 'World 4 total', f: 'time', lo: 90, hi: 36000 },
      { k: 'total-w5', l: 'Fastest total (World 5)', chip: 'World 5 total', f: 'time', lo: 90, hi: 36000 },
      { k: 'total-w6', l: 'Fastest total (World 6)', chip: 'World 6 total', f: 'time', lo: 90, hi: 36000 },
      { k: 'escapes', l: 'Escapes', f: 'n', u: 'escape', rate: 1 / 8 }] },
    { d: 'updraft', n: 'Updraft', st: [{ k: 'summit3', l: 'Fastest from the Crown gate to the Lodestar (6000 m)', chip: 'The Lodestar', f: 'time', lo: 400, hi: 1e7 }, { k: 'summit2', l: 'Fastest to the Crown (3000 m)', chip: 'The Crown', f: 'time', lo: 400, hi: 1e7 }, { k: 'summit', l: 'Fastest to the old summit (1000 m)', chip: 'Old summit', f: 'time', lo: 120, hi: 1e7 }, { k: 'height', l: 'Best height', f: 'm', hi: 6005 }] },
    { d: 'asteroid-run', n: 'Asteroid Run', st: [
      { k: 'distance', l: 'Longest Endless run', chip: 'Endless', f: 'm', hi: 100000 },
      { k: 'dist-pip', l: 'Longest Endless run · Pip', chip: 'Pip', f: 'm', hi: 100000 },
      { k: 'dist-brick', l: 'Longest Endless run · Brick', chip: 'Brick', f: 'm', hi: 100000 },
      { k: 'dist-vex', l: 'Longest Endless run · Vex', chip: 'Vex', f: 'm', hi: 100000 },
      { k: 'dist-moppet', l: 'Longest Endless run · Moppet', chip: 'Moppet', f: 'm', hi: 100000 },
      { k: 'dist-twitch', l: 'Longest Endless run · Twitch', chip: 'Twitch', f: 'm', hi: 100000 },
      { k: 'dist-wisp', l: 'Longest Endless run · Wisp', chip: 'Wisp', f: 'm', hi: 100000 },
      { k: 'dist-clink', l: 'Longest Endless run · Clink', chip: 'Clink', f: 'm', hi: 100000 },
      { k: 'dist-spool', l: 'Longest Endless run · Spool', chip: 'Spool', f: 'm', hi: 100000 },
      { k: 'levels', l: 'Levels cleared (of 57)', chip: 'Levels', f: 'n', u: 'level', hi: 57 },
      { k: 'crystals', l: 'Power crystals collected', chip: 'Crystals', f: 'n', u: 'crystal', hi: 100000, sum: 1 },
      { k: 'runs', l: 'Runs (all time)', chip: 'Runs', f: 'n', u: 'run', rate: 1 / 8 }] },
    // Sloped (formerly Rollaway; folder and stat names unchanged): od-distance and od-score are the steep, fast track
    // from November 2026; distance and score stay as the classic Rollaway boards, no longer raised
    { d: 'rollaway', n: 'Sloped', st: [
      { k: 'od-distance', l: 'Longest run', chip: 'Distance', f: 'm', hi: 100000 },
      { k: 'od-score', l: 'Best score', chip: 'Score', f: 'n', u: 'pt', hi: 1e7 },
      { k: 'runs', l: 'Runs (all time)', chip: 'Runs', f: 'n', u: 'run', rate: 1 / 5 },
      { k: 'distance', l: 'Longest run (classic Rollaway)', chip: 'Classic', f: 'm', hi: 100000 },
      { k: 'score', l: 'Best score (classic Rollaway)', chip: 'Classic score', f: 'n', u: 'pt', hi: 1e7 }] },
    { d: 'rampline', n: 'Rampline', st: [
      { k: 'medals', l: 'Medals (of 120)', chip: 'Medals', f: 'n', u: 'medal', hi: 120 },
      { k: 'golds', l: 'Gold medals or better (of 30)', chip: 'Golds', f: 'n', u: 'gold', hi: 30 },
      { k: 'r2-first-gear', l: '1. First Gear', chip: 'First Gear', f: 'time', lo: 20.8, hi: 3600 },
      { k: 'r2-elbow-room', l: '2. Elbow Room', chip: 'Elbow Room', f: 'time', lo: 21.9, hi: 3600 },
      { k: 'r2-brake-check', l: '3. Brake Check', chip: 'Brake Check', f: 'time', lo: 23, hi: 3600 },
      { k: 'r2-hill-hop', l: '4. Hill Hop', chip: 'Hill Hop', f: 'time', lo: 19.3, hi: 3600 },
      { k: 'r2-paperclip', l: '5. Paperclip', chip: 'Paperclip', f: 'time', lo: 21.9, hi: 3600 },
      { k: 'r2-sunday-drive', l: '6. Sunday Drive', chip: 'Sunday Drive', f: 'time', lo: 20.7, hi: 3600 },
      { k: 'r2-kicker', l: '7. Kicker', chip: 'Kicker', f: 'time', lo: 25.1, hi: 3600 },
      { k: 'r2-banking-hours', l: '8. Banking Hours', chip: 'Banking Hours', f: 'time', lo: 20.8, hi: 3600 },
      { k: 'r2-mind-the-gap', l: '9. Mind the Gap', chip: 'Mind the Gap', f: 'time', lo: 21.9, hi: 3600 },
      { k: 'r2-two-storey', l: '10. Two Storey', chip: 'Two Storey', f: 'time', lo: 21.5, hi: 3600 },
      { k: 'r2-pinch-point', l: '11. Pinch Point', chip: 'Pinch Point', f: 'time', lo: 20.1, hi: 3600 },
      { k: 'r2-switchback', l: '12. Switchback', chip: 'Switchback', f: 'time', lo: 25.7, hi: 3600 },
      { k: 'r2-rollercoaster', l: '13. Rollercoaster', chip: 'Rollercoaster', f: 'time', lo: 22.6, hi: 3600 },
      { k: 'r2-boost-alley', l: '14. Boost Alley', chip: 'Boost Alley', f: 'time', lo: 25.8, hi: 3600 },
      { k: 'r2-loop-the-loop', l: '15. Loop the Loop', chip: 'Loop the Loop', f: 'time', lo: 26.5, hi: 3600 },
      { k: 'r2-sidewall', l: '16. Sidewall', chip: 'Sidewall', f: 'time', lo: 24.1, hi: 3600 },
      { k: 'r2-big-air', l: '17. Big Air', chip: 'Big Air', f: 'time', lo: 32.4, hi: 3600 },
      { k: 'r2-twin-loops', l: '18. Twin Loops', chip: 'Twin Loops', f: 'time', lo: 24, hi: 3600 },
      { k: 'r2-high-wire', l: '19. High Wire', chip: 'High Wire', f: 'time', lo: 19.3, hi: 3600 },
      { k: 'r2-ring-road', l: '20. Ring Road', chip: 'Ring Road', f: 'time', lo: 21.7, hi: 3600 },
      { k: 'r2-drift-king', l: '21. Drift King', chip: 'Drift King', f: 'time', lo: 28.2, hi: 3600 },
      { k: 'r2-sky-bridge', l: '22. Sky Bridge', chip: 'Sky Bridge', f: 'time', lo: 21.8, hi: 3600 },
      { k: 'r2-needle', l: '23. Thread the Needle', chip: 'Thread the Needle', f: 'time', lo: 32.1, hi: 3600 },
      { k: 'r2-corkscrew-hill', l: '24. Corkscrew Hill', chip: 'Corkscrew Hill', f: 'time', lo: 29.5, hi: 3600 },
      { k: 'r2-gauntlet', l: '25. Gauntlet', chip: 'Gauntlet', f: 'time', lo: 32.8, hi: 3600 },
      { k: 'r2-skyline', l: '26. Skyline', chip: 'Skyline', f: 'time', lo: 27.8, hi: 3600 },
      { k: 'r2-grand-tour', l: '27. Grand Tour', chip: 'Grand Tour', f: 'time', lo: 31.3, hi: 3600 },
      { k: 'r2-freefall', l: '28. Freefall', chip: 'Freefall', f: 'time', lo: 38.7, hi: 3600 },
      { k: 'r2-afterburner', l: '29. Afterburner', chip: 'Afterburner', f: 'time', lo: 29.9, hi: 3600 },
      { k: 'r2-final-exam', l: '30. Final Exam', chip: 'Final Exam', f: 'time', lo: 34.8, hi: 3600 }] },
    { d: 'flipline', n: 'Flip Rider', st: [
      { k: 'distance', l: 'Longest Endless run', chip: 'Endless', f: 'm', hi: 100000 },
      { k: 'score', l: 'Best Endless score', chip: 'Score', f: 'n', u: 'pt', hi: 1e7 },
      { k: 'medals', l: 'Medals (of 72)', chip: 'Medals', f: 'n', u: 'medal', hi: 72 },
      { k: 'runs', l: 'Runs (all time)', chip: 'Runs', f: 'n', u: 'run', rate: 1 / 8 }] },
    { d: 'tidewick', n: 'Tidewick', gone: 1, st: [{ k: 'score', l: 'Best score', f: 'n', u: 'pt', hi: 999999 }] },
    { d: 'beatvault', n: 'Geometry Run', st: [{ k: 'levels', l: 'Levels cleared (of 6)', chip: 'Levels', f: 'n', u: 'level', hi: 6 },
      { k: 'keys', l: 'Gold discs (of 18)', chip: 'Discs', f: 'n', u: 'disc', hi: 18 },
      { k: 'clears', l: 'Clears (all time)', chip: 'Clears', f: 'n', u: 'clear', rate: 1 / 60 }] },
    { d: 'halfsky', n: 'Halfsky', st: [{ k: 'levels', l: 'Levels cleared (of 6)', chip: 'Levels', f: 'n', u: 'level', hi: 6 },
      { k: 'endless', l: 'Longest Endless run', chip: 'Endless', f: 'm', hi: 100000 },
      { k: 'clears', l: 'Clears (all time)', chip: 'Clears', f: 'n', u: 'clear', rate: 1 / 60 }] },
    { d: 'odd-one-out', n: 'Props vs Hunters', st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'rfound', l: 'Most props found in a round', f: 'n', u: 'prop', hi: 15, le: 'found' },
      { k: 'survive', l: 'Longest survival as a prop', f: 'dur', hi: 900 },
      { k: 'found', l: 'Props found (all time)', f: 'n', u: 'prop', rate: 0.5 },
      { k: 'wins', l: 'Rounds won', f: 'n', u: 'round', rate: 1 / 20 }] },
    { d: 'tumble-trials', n: 'Tumble Trials', st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'crowns', l: 'Crowns', f: 'n', u: 'crown', hi: 1e5, sum: 1 },
      { k: 'crownrun', l: 'Most crowns in a row', f: 'n', u: 'crown', hi: 1000, le: 'crowns' },
      { k: 'shows', l: 'Shows played', f: 'n', u: 'show', hi: 1e6, sum: 1 }] },
    { d: 'deepword', n: 'Deepword', st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'depth', l: 'Deepest daily dive', f: 'm', hi: 10935 },
      { k: 'dives', l: 'Daily dives', f: 'n', u: 'dive', rate: 1 / 30 },
      { k: 'brawlwins', l: 'Blowfish Brawl wins', f: 'n', u: 'win', rate: 1 / 30 }] },
    { d: 'puffer-party', n: 'Puffer Party', st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'wins', l: 'Online wins', f: 'n', u: 'win', rate: 1 / 45 },
      { k: 'answers', l: 'Answers given (all time)', chip: 'Answers', f: 'n', u: 'answer', rate: 1 / 2 },
      { k: 'streak', l: 'Longest answer streak', chip: 'Best streak', f: 'n', u: 'answer', hi: 1000, le: 'answers' }] },
    // Road Rascals: best and daily are rows hopped in one run (a hop takes an eighth of a second, and the courses get hard long
    // before the limit here); wins are online rounds with another person in them, botwins rounds against Normal or Hard bots.
    // The quickest round takes over 15 seconds.
    { d: 'roadhop', n: 'Road Rascals', st: [
      { k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'best', l: 'Best run', chip: 'Best run', f: 'n', u: 'row', hi: 5000 },
      { k: 'daily', l: 'Best daily course run', chip: 'Daily best', f: 'n', u: 'row', hi: 5000 },
      { k: 'wins', l: 'Online rounds won (all time)', chip: 'Online wins', f: 'n', u: 'win', rate: 1 / 15 },
      { k: 'botwins', l: 'Rounds won against bots (all time)', chip: 'Bot wins', f: 'n', u: 'win', rate: 1 / 15 }] },
    { d: 'keyed-up', n: 'Keyed Up', st: [{ k: 'wpm', l: 'Fastest typing (words per minute)', chip: 'Fastest', f: 'n', lo: 1, hi: 260 },
      { k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'wins', l: 'Online wins', f: 'n', u: 'win', rate: 1 / 15 },
      { k: 'races', l: 'Races finished', f: 'n', u: 'race', rate: 1 / 8 }] },
    { d: 'gridpop', n: 'Gridpop', st: [{ k: 'score', l: 'Best score', f: 'n', u: 'pt', hi: 1e8 }, { k: 'lines', l: 'Lines cleared (all time)', f: 'n', u: 'line', rate: 2 }] },
    { d: '2048', n: '2048', st: [{ k: 'best', l: 'Best score (Classic)', chip: 'Classic', f: 'n', u: 'pt', hi: 4000000 }, { k: 'tile', l: 'Biggest tile (Classic)', chip: 'Biggest tile', f: 'n', hi: 131072 },
      { k: 'best-mega', l: 'Best score (Mega 6 × 6)', chip: 'Mega', f: 'n', u: 'pt', hi: 1e10 }, { k: 'best-college', l: 'Best score (College)', chip: 'College', f: 'n', u: 'pt', hi: 4000000 },
      { k: 'best-dessert', l: 'Best score (Dessert)', chip: 'Dessert', f: 'n', u: 'pt', hi: 4000000 }] },
    { d: 'stackfall', n: 'Stackfall', st: [{ k: 'classic', l: 'Best score (Classic)', chip: 'Classic', f: 'n', u: 'pt', hi: 1e8 }, { k: 'sand', l: 'Best score (Sand)', chip: 'Sand', f: 'n', u: 'pt', hi: 1e8 }, { k: 'lines', l: 'Most lines in a game (Classic)', chip: 'Most lines', f: 'n', u: 'line', hi: 100000 }] },
    { d: 'melon-merge', n: 'Melon Merge', st: [{ k: 'score', l: 'Best score', f: 'n', u: 'pt', hi: 1e7 }, { k: 'melons', l: 'Watermelons grown (all time)', chip: 'Watermelons', f: 'n', u: 'watermelon', rate: 0.05 }] },
    { d: 'patchwork-tower', n: 'Patchwork Tower', gone: 1, st: [{ k: 'score', l: 'Best score', f: 'n', u: 'pt', hi: 9999999 }] },
    { d: 'flickerwood', n: 'Flickerwood', gone: 1, st: [{ k: 'score', l: 'Best score', f: 'n', u: 'pt', hi: 9999999 }] },
    { d: 'hush-pools', n: 'Dark Splash', st: [{ k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'fastest', l: 'Fastest escape (Normal or Hard)', chip: 'Fastest escape', f: 'time', lo: 45, hi: 36000 },
      { k: 'escapes', l: 'Escapes (all time)', chip: 'Escapes', f: 'n', u: 'escape', rate: 1 / 60 },
      { k: 'revives', l: 'Teammates pulled out (all time)', chip: 'Rescues', f: 'n', u: 'rescue', rate: 1 / 8 }] },
    // Bed Battles: a match takes several minutes, so a win per 2 minutes played at most; beds and final knockouts are capped generously.
    { d: 'bunkfall', n: 'Bed Battles', st: [
      { k: 'wins', l: 'Matches won (all time)', chip: 'Wins', f: 'n', u: 'win', rate: 1 / 120 },
      { k: 'beds', l: 'Beds broken (all time)', chip: 'Beds broken', f: 'n', u: 'bed', rate: 1 / 20 },
      { k: 'finals', l: 'Final knockouts (all time)', chip: 'Final KOs', f: 'n', u: 'final knockout', rate: 1 / 10 }] },
    // Slide Squad: a run is two minutes and a battle three; an online battle needs a real opponent to move the Elo.
    { d: 'drift', n: 'Slide Squad', st: [
      { k: 'elo', l: 'Elo', f: 'elo', lo: 100, hi: 3000 },
      { k: 'chain', l: 'Best chain', chip: 'Best chain', f: 'n', hi: 2000000 },
      { k: 'golds', l: 'Places with gold (of 6)', chip: 'Golds', f: 'n', hi: 6 },
      { k: 'wins', l: 'Online battles won (all time)', chip: 'Battles won', f: 'n', u: 'win', rate: 1 / 150 },
      { k: 'runs', l: 'Runs finished (all time)', chip: 'Runs', f: 'n', u: 'run', rate: 1 / 100 }] },
    { d: 'lanternhold', n: 'Tower Defense', st: [{ k: 'wave', l: 'Most waves held', f: 'n', u: 'wave', hi: 1000 },
      { k: 'bosses', l: 'Gloomwardens beaten (all time)', chip: 'Gloomwardens', f: 'n', u: 'Gloomwarden', rate: 1 / 60 }] },
    // Rimshot counts only games against the bot: in a 2-player game two people share one browser, so a result isn't one account's.
    // A match lasts a minute or more, hence a win per 45 seconds played at most; beat is the hardest bot level beaten.
    { d: 'rimshot', n: 'Rimshot', st: [
      { k: 'wins', l: 'Wins against bots', chip: 'Bot wins', f: 'n', u: 'win', rate: 1 / 45 },
      { k: 'dunks', l: 'Dunks against bots (all time)', chip: 'Dunks', f: 'n', u: 'dunk', rate: 0.5 },
      { k: 'streak', l: 'Most shots in a row (practice)', chip: 'Practice streak', f: 'n', u: 'shot', hi: 1000 },
      { k: 'beat', l: 'Toughest bot beaten (1 Easy to 4 Expert)', f: 'n', lo: 1, hi: 4, hide: true }] },
    // Tank Duel also counts only games against the bot (two people share one browser in 2 Players). A match is at least
    // three rounds of 3.5 s or more each, hence a win per 10 seconds played at most; kos are tanks knocked out (one per
    // round at most); streak is the longest run of match wins against Normal or harder.
    { d: 'tread-duel', n: 'Tank Duel', st: [
      { k: 'wins', l: 'Wins against bots', chip: 'Bot wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Most wins in a row against bots (Normal or harder)', chip: 'Win streak', f: 'n', u: 'win', hi: 1000 },
      { k: 'kos', l: 'Tanks knocked out against bots (all time)', chip: 'Knockouts', f: 'n', u: 'knockout', rate: 0.3 },
      { k: 'beat', l: 'Toughest bot beaten (1 Easy to 4 Expert)', f: 'n', lo: 1, hi: 4, hide: true }] },
    // Sumo Duel counts only games against the bot, for the same reason. The quickest possible match (first to 2, two instant
    // ringouts) still takes about 10 seconds and a bout about 4, hence the rates; streak only counts Normal or harder.
    { d: 'ringout', n: 'Sumo Duel', st: [
      { k: 'wins', l: 'Wins against bots', chip: 'Bot wins', f: 'n', u: 'win', rate: 1 / 8 },
      { k: 'bouts', l: 'Bouts won against bots (all time)', chip: 'Bouts won', f: 'n', u: 'bout', rate: 1 / 3 },
      { k: 'streak', l: 'Most wins in a row (Normal or harder)', chip: 'Win streak', f: 'n', u: 'win', hi: 1000 },
      { k: 'beat', l: 'Toughest bot beaten (1 Easy to 4 Expert)', f: 'n', lo: 1, hi: 4, hide: true }] },
    // Glidepuck counts only games against the bot, like Rimshot. A match to 7 takes about two minutes between bots, and even
    // a quick 5-0 over Easy takes well over 30 s, so a win per 30 s played at most and a goal per 4 s; streak is the most
    // wins in a row against any bot level.
    { d: 'glidepuck', n: 'Glidepuck', st: [
      { k: 'wins', l: 'Wins against bots', chip: 'Bot wins', f: 'n', u: 'win', rate: 1 / 30 },
      { k: 'goals', l: 'Goals against bots (all time)', chip: 'Goals', f: 'n', u: 'goal', rate: 0.25 },
      { k: 'streak', l: 'Most wins in a row against bots', chip: 'Win streak', f: 'n', u: 'win', hi: 1000 },
      { k: 'beat', l: 'Toughest bot beaten (1 Easy to 4 Expert)', f: 'n', lo: 1, hi: 4, hide: true }] },
    // Sandspike counts only games against the bot, like Rimshot. A quick match (to 7) takes well over a minute, hence a win
    // per 60 seconds played at most; streak is wins in a row against Normal or harder; beat is the hardest level beaten.
    { d: 'sandspike', n: 'Sandspike', st: [
      { k: 'wins', l: 'Wins against bots', chip: 'Bot wins', f: 'n', u: 'win', rate: 1 / 60 },
      { k: 'streak', l: 'Most wins in a row against bots', chip: 'Win streak', f: 'n', u: 'win', hi: 1000 },
      { k: 'kills', l: 'Spike winners against bots (all time)', chip: 'Spike winners', f: 'n', u: 'spike winner', rate: 0.25 },
      { k: 'beat', l: 'Toughest bot beaten (1 Easy to 4 Expert)', f: 'n', lo: 1, hi: 4, hide: true }] },
    // Blitzline counts only games against the computer. The shortest game (3-minute quarters) takes well over three minutes,
    // hence a win per 180 s played at most; a touchdown takes at least a few seconds of play, and beat is the hardest level beaten.
    { d: 'blitzline', n: 'Blitzline', st: [
      { k: 'wins', l: 'Wins against the computer', chip: 'Wins', f: 'n', u: 'win', rate: 1 / 180 },
      { k: 'tds', l: 'Touchdowns (all time)', chip: 'Touchdowns', f: 'n', u: 'touchdown', rate: 1 / 8 },
      { k: 'beat', l: 'Toughest level beaten (1 Rookie to 3 All-Star)', f: 'n', lo: 1, hi: 3, hide: true }] },
    // Fastbreak: a game is four quarters of at least a minute each, hence a win per 240 s played at most; threes and dunks
    // are counted for your team against the computer.
    { d: 'fastbreak', n: 'Fastbreak', st: [
      { k: 'wins', l: 'Wins against the computer', chip: 'Wins', f: 'n', u: 'win', rate: 1 / 240 },
      { k: 'threes', l: 'Threes made (all time)', chip: 'Threes', f: 'n', u: 'three', rate: 1 / 4 },
      { k: 'dunks', l: 'Dunks (all time)', chip: 'Dunks', f: 'n', u: 'dunk', rate: 1 / 4 },
      { k: 'beat', l: 'Toughest level beaten (1 Rookie to 3 All-Star)', f: 'n', lo: 1, hi: 3, hide: true }] },
    // Pitchside: a match is two halves of at least two minutes each, hence a win per 240 s played at most; goals are your
    // team's against the computer.
    { d: 'pitchside', n: 'Pitchside', st: [
      { k: 'wins', l: 'Wins against the computer', chip: 'Wins', f: 'n', u: 'win', rate: 1 / 240 },
      { k: 'goals', l: 'Goals scored (all time)', chip: 'Goals', f: 'n', u: 'goal', rate: 1 / 6 },
      { k: 'beat', l: 'Toughest level beaten (1 Amateur to 3 World Class)', f: 'n', lo: 1, hi: 3, hide: true }] },
    // Stringwatch: night is the furthest night survived (1 to 5, 6 for the Encore); a night takes 4.5 minutes of play, hence
    // a survived night per 270 seconds played at most.
    { d: 'stringwatch', n: 'Stringwatch', st: [
      { k: 'night', l: 'Furthest night survived', chip: 'Furthest night', f: 'n', u: 'night', lo: 1, hi: 6 },
      { k: 'nights', l: 'Nights survived (all time)', chip: 'Nights survived', f: 'n', u: 'night', rate: 1 / 270 }] },
    // Powder Flip: one run, one life. Skilled test skiers score about 75,000 in 5 km and 155,000 at most; the ceilings leave
    // room for a very long clean run. A flip takes 0.84 s in the air, plus the ride to the next jump.
    { d: 'ski', n: 'Powder Flip', st: [
      { k: 'score', l: 'Best run', chip: 'Best run', f: 'n', hi: 5000000 },
      { k: 'dist', l: 'Farthest run (m)', chip: 'Farthest (m)', f: 'n', hi: 100000 },
      { k: 'trick', l: 'Best single trick', chip: 'Best trick', f: 'n', hi: 100000 },
      { k: 'flips', l: 'Flips landed (all time)', chip: 'Flips', f: 'n', u: 'flip', rate: 1 / 2 }] },
    // Long Hunt: open is the best Open Season score (always three minutes long), far the longest heart, head or bird shot; the land
    // ends at 600 m. A bolt takes at least 0.7 s, and the quickest hunt about ten seconds with its walk to the hide.
    { d: 'longhunt', n: 'Long Hunt', st: [
      { k: 'open', l: 'Best Open Season score', chip: 'Open Season', f: 'n', hi: 60000 },
      { k: 'stars', l: 'Stars (of 60)', chip: 'Stars', f: 'n', u: 'star', hi: 60 },
      { k: 'far', l: 'Longest clean shot', chip: 'Longest shot', f: 'm', hi: 620 },
      { k: 'taken', l: 'Animals taken (all time)', chip: 'Animals', f: 'n', u: 'animal', rate: 1 / 2 },
      { k: 'hunts', l: 'Hunts finished (all time)', chip: 'Hunts', f: 'n', u: 'hunt', rate: 1 / 10 }] },
    // Golf Tour: birdies counts holes finished under par (with skips the quickest hole takes about 30 seconds); rounds counts
    // finished rounds of any length, and the shortest (Quick 3) takes at least a minute and a half.
    { d: 'fairwild', n: 'Golf Tour', st: [
      { k: 'birdies', l: 'Birdies or better (all time)', chip: 'Birdies', f: 'n', u: 'birdie', rate: 1 / 30 },
      { k: 'rounds', l: 'Rounds finished (all time)', chip: 'Rounds', f: 'n', u: 'round', rate: 1 / 90 }] },
    // Daily Puzzles: grp puts them in their own group in the Board menu. The hub's `done` (one per puzzle finished, counted
    // on the hub page) is checked against the time played in every daily game together (rateOf), as the hub itself is only
    // open for a few seconds between puzzles.
    { d: 'daily', n: 'Daily Puzzles', grp: 'Daily Puzzles', st: [
      { k: 'streak', l: 'Best daily streak (any puzzle)', chip: 'Streak', f: 'days', hi: 3660 },
      { k: 'done', l: 'Daily puzzles finished', chip: 'Finished', f: 'n', u: 'puzzle', rate: 1 / 10, rateOf: 'daily' }] },
    { d: 'hunch', n: 'Hunch', grp: 'Daily Puzzles', st: [
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'fewest', l: 'Fewest guesses in a daily win', chip: 'Fewest guesses', f: 'n', u: 'guess', lo: 1, hi: 6, low: 1 }] },
    { d: 'fourcast', n: 'Fourcast', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'fewest', l: 'Fewest guesses in a daily win', chip: 'Fewest guesses', f: 'n', u: 'guess', lo: 4, hi: 9, low: 1 }] },
    { d: 'quartets', n: 'Quartets', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'perfect', l: 'Perfect days (no mistakes)', chip: 'Perfect days', f: 'n', u: 'day', rate: 1 / 10 }] },
    { d: 'crosslet', n: 'Crosslet', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'wins', l: 'Clean daily solves', f: 'n', u: 'solve', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'fastest', l: 'Fastest clean daily solve', chip: 'Fastest', f: 'time', lo: 5, hi: 36000 }] },
    { d: 'sleight', n: 'Sleight', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'wins', l: 'Daily clues solved', f: 'n', u: 'clue', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'clean', l: 'Solved with no hints', chip: 'No hints', f: 'n', u: 'clue', rate: 1 / 10 }] },
    { d: 'nearword', n: 'Nearword', grp: 'Daily Puzzles', st: [
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'guesses', l: 'Fewest guesses (daily)', chip: 'Fewest guesses', f: 'n', u: 'guess', lo: 1, hi: 2000, low: 1 }] },
    { d: 'warmer', n: 'Warmer', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'guesses', l: 'Fewest guesses (daily)', chip: 'Fewest guesses', f: 'n', u: 'guess', lo: 1, hi: 2000, low: 1 }] },
    { d: 'hotspot', n: 'Hotspot', grp: 'Daily Puzzles', st: [
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'guesses', l: 'Fewest guesses (daily)', chip: 'Fewest guesses', f: 'n', u: 'guess', lo: 1, hi: 230, low: 1 }] },
    { d: 'outline', n: 'Outline', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'tries', l: 'Fewest guesses (daily)', chip: 'Fewest guesses', f: 'n', u: 'guess', lo: 1, hi: 6, low: 1 }] },
    { d: 'unfurl', n: 'Unfurl', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'tries', l: 'Fewest guesses (daily)', chip: 'Fewest guesses', f: 'n', u: 'guess', lo: 1, hi: 6, low: 1 }] },
    { d: 'overland', n: 'Overland', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'perfect', l: 'Perfect routes', chip: 'Perfect routes', f: 'n', u: 'route', rate: 1 / 10 }] },
    { d: 'ninefold', n: 'Sudoku', grp: 'Daily Puzzles', st: [
      { k: 'wins', l: 'Daily puzzles solved', f: 'n', u: 'puzzle', rate: 1 / 5 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'fast-easy', l: 'Fastest Easy (no hints)', chip: 'Fastest Easy', f: 'time', lo: 30, hi: 36000 },
      { k: 'fast-medium', l: 'Fastest Medium (no hints)', chip: 'Fastest Medium', f: 'time', lo: 60, hi: 36000 },
      { k: 'fast-hard', l: 'Fastest Hard (no hints)', chip: 'Fastest Hard', f: 'time', lo: 90, hi: 36000 }] },
    { d: 'forkful', n: 'Forkful', grp: 'Daily Puzzles', st: [
      { k: 'wins', l: 'Daily puzzles solved', f: 'n', u: 'puzzle', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'rating', l: 'Best practice rating', chip: 'Practice rating', f: 'n', lo: 400, hi: 3200 },
      { k: 'perfect', l: 'Spotless dailies', chip: 'Spotless dailies', f: 'n', u: 'day', rate: 1 / 10 }] },
    { d: 'poopdle', n: 'Poopdle', grp: 'Daily Puzzles', st: [
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 },
      { k: 'perfect', l: 'Par days (no hints)', chip: 'Par days', f: 'n', u: 'day', rate: 1 / 10 }] },
    { d: 'deadline-day', n: 'Deadline Day', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'spare', l: 'Most guesses to spare (of 6)', chip: 'Guesses to spare', f: 'n', hi: 6 },
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 }] },
    { d: 'journeyman', n: 'Journeyman', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'spare', l: 'Most guesses to spare (of 6)', chip: 'Guesses to spare', f: 'n', hi: 6 },
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 }] },
    { d: 'scout-report', n: 'Scout Report', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'spare', l: 'Most guesses to spare (of 8)', chip: 'Guesses to spare', f: 'n', hi: 8 },
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 }] },
    { d: 'crossbar', n: 'Crossbar', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'cells', l: 'Most squares filled (of 9)', chip: 'Squares', f: 'n', hi: 9 },
      { k: 'wins', l: 'Daily wins (6+ squares)', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 }] },
    { d: 'teamsheet', n: 'Teamsheet', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'spare', l: 'Most guesses to spare (of 5)', chip: 'Guesses to spare', f: 'n', hi: 5 },
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 }] },
    { d: 'back-four', n: 'Back Four', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'clean', l: 'Most mistakes to spare (of 4)', chip: 'Mistakes to spare', f: 'n', hi: 4 },
      { k: 'wins', l: 'Daily wins', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 }] },
    { d: 'stat-duel', n: 'Stat Duel', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'run', l: 'Best daily run (of 10)', chip: 'Daily run', f: 'n', hi: 10 },
      { k: 'streakbest', l: 'Best unlimited streak', chip: 'Unlimited streak', f: 'n', hi: 500 },
      { k: 'wins', l: 'Daily wins (5+)', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 }] },
    { d: 'top-bins', n: 'Top Bins', grp: 'Daily Puzzles', gone: 1, st: [
      { k: 'found', l: 'Most entries found', chip: 'Found', f: 'n', hi: 10 },
      { k: 'wins', l: 'Daily wins (half or more)', f: 'n', u: 'win', rate: 1 / 10 },
      { k: 'streak', l: 'Best daily streak', f: 'days', hi: 3660 }] }
  ];
  // Slipstream circuits: short name and the quickest lap we accept, the track's length (as the game builds it) at 120 m/s,
  // the game's hard speed cap (VMAX 92 m/s × 1.3, which boost and DRS can't pass), so no real lap can be that quick: the
  // best real laps average 60–80 m/s. A course record (rec:<track>:<laps>) is the full race time, track-cut penalties
  // included, of a race that ran every lap.
  var TRACKS = {
    'au-1953': ['Melbourne', 43], 'cn-2004': ['Shanghai', 45], 'bh-2002': ['Bahrain', 45], 'sa-2021': ['Jeddah', 51], 'us-2022': ['Miami', 45],
    'ca-1978': ['Montréal', 36], 'mc-1929': ['Monaco', 27], 'es-1991': ['Barcelona', 38], 'at-1969': ['Spielberg', 35], 'gb-1948': ['Silverstone', 48],
    'be-1925': ['Spa', 58], 'hu-1986': ['Budapest', 36], 'nl-1948': ['Zandvoort', 35], 'it-1922': ['Monza', 48], 'es-2026': ['Madrid', 45],
    'az-2016': ['Baku', 49], 'sg-2008': ['Singapore', 41], 'us-2012': ['Austin', 45], 'mx-1962': ['Mexico City', 35], 'br-1940': ['São Paulo', 35],
    'us-2023': ['Las Vegas', 51], 'qa-2004': ['Lusail', 45], 'ae-2009': ['Abu Dhabi', 44], 'lakeside': ['Lakeside', 33], 'harbour': ['Harbour', 29], 'mesa': ['Mesa', 32]
  };
  var TRACK_IDS = Object.keys(TRACKS), STD_LAPS = [3, 5, 10];   // the race lengths the game offers
  // Laps with a corner cut count for the fastest lap too, and a cut can skip a good part of a lap, so a real cut lap can
  // be quicker than the floor above. The floor for fastest laps and course records is therefore CUT_FLOOR of it: it
  // still throws out impossible times, but never a real lap, cut or not. (The clean boards keep their own checks.)
  var CUT_FLOOR = 0.5;
  // Slipstream's record season. Its lap and race records were reset for everyone on 17 November 2026 (the tracks had been
  // fixed and barrier touches made gentler, so older times no longer compared). stats.js stores the records with the
  // season in the name ('lap:s2:<track>', 'rec:s2:<track>:<laps>', and clap: / crec: the same way) and parse() below reads
  // ONLY this season's, handing them on under the plain names ('lap:<track>'…), so every board, the track counts,
  // miles.js and the admin page see this season and nothing older. TO RESET AGAIN: raise SLIP_SEASON by one here and
  // SEASON.slipstream to the same number in stats.js, and put the new date in SLIP_RESET (README: stats.js).
  var SLIP_SEASON = 2, SLIP_RESET = '17 November 2026';
  var SLIP_NAME = new RegExp('^(c?(?:lap|rec)):s' + SLIP_SEASON + ':(.+)$');
  // stats.js writes the season and this file reads it, so the two numbers must match: warn in the console if they don't
  // (checked whenever the boards are read, on a page that has stats.js).
  function seasonCheck() {
    try {
      var S = window.BackRoomStats || window.BackRoomStatsLib, n = S && S.seasons && S.seasons.slipstream;
      if (n && n !== SLIP_SEASON) console.warn('Leaderboards: Slipstream record season is ' + SLIP_SEASON + ' in leaderboard.js but ' + n + ' in stats.js. Set both to the same number (README: stats.js).');
    } catch (e) {}
  }
  var BY = Object.create(null); GAMES.forEach(function (g) { BY[g.d] = g; });

  // ---------------- Helpers ----------------
  function ls(k, v) {
    try {
      if (v === undefined) return localStorage.getItem(k);
      if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v);
    } catch (e) { return null; }
  }
  function num(v) { var n = typeof v === 'number' ? v : NaN; return isFinite(n) ? n : NaN; }
  // Rude words in names are masked by the shared name filter (/namefilter.js) when the page has loaded it.
  function byFilter(v) { return window.NameFilter ? window.NameFilter.clean(v) : v; }
  function cleanName(s) { return byFilter(String(s == null ? '' : s).replace(/[<>\u0000-\u001f\u007f​-‏‪-‮⁦-⁩]/g, '').replace(/\s+/g, ' ').trim().slice(0, NAME_MAX)); }
  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; } return h; }
  // The same seat social.js (Online) shows, worked out from the uid, so nobody can claim someone else's.
  function seatOf(uid) { var h = hash('seat:' + uid); return (1 + h % 40) + 'ABCDEF'.charAt(Math.floor(h / 40) % 6); }
  // The same short word filter as social.js (ROT13 so the source doesn't spell them out).
  var BAD = ['shpx', 'fuvg', 'ovgpu', 'phag', 'fyhg', 'juber', 'avtt', 'snttbg', 'ergneq', 'nffubyr', 'onfgneq', 'gjng', 'jnax'].map(function (w) {
    return w.replace(/[a-z]/g, function (c) { return String.fromCharCode((c.charCodeAt(0) - 84) % 26 + 97); });
  });
  var BAD_RE = new RegExp('(^|[^a-z])(' + BAD.join('|') + ')[a-z]*', 'g');
  var LEET = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '@': 'a', '$': 's', '!': 'i', '|': 'l' };
  function mask(s) {
    s = String(s);
    var low = s.toLowerCase(), norm = '';
    for (var i = 0; i < low.length; i++) norm += low.charAt(i).length === s.charAt(i).length && LEET[low.charAt(i)] || low.charAt(i);
    if (norm.length !== s.length) return s;
    var out = s, m; BAD_RE.lastIndex = 0;
    while ((m = BAD_RE.exec(norm))) {
      var st = m.index + m[1].length, len = m[0].length - m[1].length;
      out = out.slice(0, st + 1) + new Array(len).join('*') + out.slice(st + len);
    }
    return out;
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function fmtN(v) { try { return window.BackRoomLang ? BackRoomLang.num(Math.round(v)) : Math.round(v).toLocaleString('en-US'); } catch (e) { return String(Math.round(v)); } }
  function fmtHours(s) { return s < 3600 ? Math.max(1, Math.round(s / 60)) + ' min' : (s / 3600).toFixed(s < 360000 ? 1 : 0) + ' h'; }
  function fmtTime(s, ms) {
    var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, sec = s - Math.floor(s / 60) * 60;
    var ss = ms ? sec.toFixed(3) : sec.toFixed(s < 600 ? 1 : 0);
    if (parseFloat(ss) < 10) ss = '0' + ss;
    return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + ss;
  }
  function fmtDur(s) { s = Math.round(s); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
  // The Spanish for what a board counts, one and many ("1 victoria", "5 victorias"). A value also goes inside whole sentences,
  // so fmt() writes it in the page's language itself instead of leaving it to lang.js. A unit missing here stays in English.
  var UNIT_ES = {
    win: ['victoria', 'victorias'], pt: ['pt', 'pts'], kill: ['baja', 'bajas'], guess: ['intento', 'intentos'], level: ['nivel', 'niveles'],
    knockout: ['eliminación', 'eliminaciones'], 'final knockout': ['eliminación final', 'eliminaciones finales'], goal: ['gol', 'goles'],
    death: ['muerte', 'muertes'], wreck: ['choque', 'choques'], star: ['estrella', 'estrellas'], run: ['carrera', 'carreras'], race: ['carrera', 'carreras'],
    round: ['ronda', 'rondas'], row: ['fila', 'filas'], puzzle: ['puzle', 'puzles'], day: ['día', 'días'], touch: ['toque', 'toques'], prop: ['objeto', 'objetos'],
    night: ['noche', 'noches'], medal: ['medalla', 'medallas'], line: ['línea', 'líneas'], hider: ['escondido', 'escondidos'],
    escape: ['escape', 'escapes'], dunk: ['volcada', 'volcadas'], crown: ['corona', 'coronas'], clue: ['pista', 'pistas'],
    clear: ['superado', 'superados'], answer: ['respuesta', 'respuestas'], wave: ['oleada', 'oleadas'], watermelon: ['sandía', 'sandías'],
    tower: ['torre', 'torres'], touchdown: ['touchdown', 'touchdowns'], time: ['vez', 'veces'], three: ['triple', 'triples'],
    stroke: ['golpe', 'golpes'], 'spike winner': ['remate ganador', 'remates ganadores'], solve: ['resuelto', 'resueltos'],
    show: ['show', 'shows'], shot: ['tiro', 'tiros'], route: ['ruta', 'rutas'], rescue: ['rescate', 'rescates'], match: ['partida', 'partidas'],
    hunt: ['cacería', 'cacerías'], hole: ['hoyo', 'hoyos'], hand: ['mano', 'manos'], gold: ['oro', 'oros'], dive: ['buceo', 'buceos'],
    disc: ['disco', 'discos'], 'cut-off': ['corte', 'cortes'], crystal: ['cristal', 'cristales'], bout: ['asalto', 'asaltos'],
    birdie: ['birdie', 'birdies'], bed: ['cama', 'camas'], animal: ['animal', 'animales'], ace: ['hoyo en uno', 'hoyos en uno'],
    Gloomwarden: ['Gloomwarden', 'Gloomwardens'], chip: ['ficha', 'fichas'], flip: ['voltereta', 'volteretas']
  };
  function isEs() { try { return !!window.BackRoomLang && BackRoomLang.get() === 'es'; } catch (e) { return false; } }
  function unitEs(u, v) { return isEs() && UNIT_ES[u] ? UNIT_ES[u][Math.round(v) === 1 ? 0 : 1] : ''; }
  function fmt(st, v) {
    var es = unitEs(st.u || (st.f === 'days' ? 'day' : st.f === 'chips' ? 'chip' : ''), v);
    if (st.f === 'lap' || st.f === 'time') return fmtTime(v, true);
    if (st.f === 'kd') return v.toFixed(2);
    if (st.f === 'dur') return fmtDur(v);
    if (st.f === 'm') return fmtN(v) + ' m';
    if (es && (st.f === 'days' || st.f === 'chips')) return fmtN(v) + ' ' + es;
    if (st.f === 'days') return fmtN(v) + (Math.round(v) === 1 ? ' day' : ' days');
    if (st.f === 'chips') return fmtN(v) + ' chips';
    if (st.u) return fmtN(v) + ' ' + (es || st.u) + (es ? '' : Math.round(v) === 1 ? '' : /(s|sh|ch|x)$/.test(st.u) ? 'es' : 's');   // 2 guesses
    return fmtN(v);
  }
  function low(st) { return st.f === 'time' || st.f === 'lap' || st.low === 1; }

  // ---------------- Reading the boards ----------------
  // One player's node, checked field by field. Returns null for anything stale or malformed.
  function okUid(u) { return typeof u === 'string' && /^[A-Za-z0-9_-]{6,128}$/.test(u); }
  // Seconds played in all the Daily Puzzles games together (each capped like any game's hours), for rateOf: 'daily'.
  function dailySecs(g, cap) {
    var t = 0;
    GAMES.forEach(function (m) { if (m.grp !== 'Daily Puzzles') return; var o = g[m.d], x = o && typeof o === 'object' ? Math.floor(num(o.s)) : 0; if (x > 0 && x <= cap) t += x; });
    return t;
  }
  // This week, from the node's per-day history (see the top of this file). since: an hours reset's time, or 0.
  function dayKey(d) { return String(d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate()); }
  function dayAgo(now, n) { var d = new Date(now); d.setDate(d.getDate() - n); return dayKey(d); }
  // The week starts on Monday: how many days back this week's Monday is (0 on a Monday, 6 on a Sunday), by the viewer's clock.
  function sinceMonday(now) { return (new Date(now).getDay() + 6) % 7; }
  function realDay(k) { return dayKey(new Date(+k.slice(0, 4), +k.slice(4, 6) - 1, +k.slice(6, 8))) === k; }
  // Also dy: { YYYYMMDD: seconds } for every checked day from LAST week's Monday on (the same checks), for the weekly Aisle
  // contest (aisles.js), which only counts a member's days from the day they joined.
  function weekOf(p, src, now, since) {
    var wk = {}, dy = {}, back = Math.min(sinceMonday(now), WEEK_DAYS - 1), lo = dayAgo(now, back), lo2 = dayAgo(now, back + 7), hi = dayAgo(now, -1);
    if (since > 0) { var sd = dayKey(new Date(since)); if (sd > lo) lo = sd; if (sd > lo2) lo2 = sd; }
    if (src && typeof src === 'object' && !Array.isArray(src)) Object.keys(src).slice(0, 40).forEach(function (k) {
      var g = src[k], tot = 0, m = 0, cur = k >= lo;
      if (!/^\d{8}$/.test(k) || k < lo2 || k > hi || !realDay(k) || !g || typeof g !== 'object' || Array.isArray(g)) return;
      Object.keys(g).slice(0, 40).forEach(function (gk) {
        var r = gk === DAY_REST;
        if (tot >= 86400 || (!r && (!p.g[gk] || m >= DAY_GAMES))) return;
        var x = Math.min(Math.floor(num(g[gk])), 86400 - tot); if (!(x > 0)) return;
        if (cur) wk[gk] = (wk[gk] || 0) + x;
        tot += x; if (!r) m++;
      });
      if (tot > 0) dy[k] = tot;
    });
    p.dy = dy;
    weekSum(p, wk);
  }
  // The week's caps and totals: a game's week no more than its hours, the whole week no more than all the hours.
  function weekSum(p, wk) {
    var t = 0; p.wtop = ''; var topS = 0;
    Object.keys(wk).forEach(function (gk) {
      if (gk !== DAY_REST) { wk[gk] = Math.min(wk[gk], p.g[gk] ? p.g[gk].s : 0); if (wk[gk] > topS) { topS = wk[gk]; p.wtop = BY[gk].n; } }
      if (wk[gk] > 0) t += wk[gk]; else delete wk[gk];
    });
    p.wk = wk; p.week = Math.min(t, p.total);
  }
  // One game's stats as a node gives them (src: the game's entry under g, or under gu for unranked play; sk: its keys),
  // checked. s: the seconds played in the game and ds: in the Daily Puzzles together, for the rates.
  // Games whose rating board only takes a rating the game server signed once the players' pages agreed on the results (elo.js
  // sg, stats.js sg). None yet: with SIGNED empty every board works as before. SIGN_KEY is the server's public key (its /key).
  // vouch(nodes) checks the signatures, each one once, so wait for it before parse().
  var SIGNED = {}, SIGN_KEY = null, SEALS = new Map(), sealKey = null;
  function sealOf(v, g) { var t = v && v.sg && typeof v.sg === 'object' ? v.sg[g] : null; return typeof t === 'string' && t.length < 900 ? t : ''; }
  // One call at a time, so that none goes on while another is still checking the same ones.
  var sealing = Promise.resolve();
  function vouch(all) { return sealing = sealing.catch(function () {}).then(function () { return checkSeals(all); }); }
  async function checkSeals(all) {
    var todo = [];
    for (var g in SIGNED) for (var u in all || {}) { var t = sealOf(all[u], g); if (t && !SEALS.has(t)) { SEALS.set(t, null); todo.push(t); } }
    if (!todo.length) return;
    try { sealKey = sealKey || await crypto.subtle.importKey('jwk', SIGN_KEY, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']); }
    catch (e) { todo.forEach(function (t) { SEALS.delete(t); }); return; }
    var bytes = function (b) { return Uint8Array.from(atob(b.replace(/-/g, '+').replace(/_/g, '/')), function (c) { return c.charCodeAt(0); }); };
    await Promise.all(todo.map(async function (t) {
      try {
        var p = t.split('.'); if (p.length !== 3 || p[0] !== 'v1') return;
        if (!await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, sealKey, bytes(p[2]), new TextEncoder().encode('v1.' + p[1]))) return;
        SEALS.set(t, JSON.parse(new TextDecoder().decode(bytes(p[1]))));
      } catch (e) {}
    }));
  }
  function signedElo(v, uid, g) {
    var m = SEALS.get(sealOf(v, g));
    return m && m.u === uid && m.k === g && m.r >= 100 && m.r <= 3000 ? Math.round(m.r) : 0;
  }
  function checkStats(meta, src, sk, s, ds) {
    var o = { s: s };
    meta.st.forEach(function (st) {
      var x = num(src[st.k]);
      if (!(x > 0) || x < (st.lo || 0) || x > (st.hi || 1e6)) return;
      if (st.rate) { var rs = st.rateOf ? ds : s; x = Math.floor(x); if (x > st.rate * rs + 5) x = Math.floor(st.rate * rs + 5); if (!(x > 0)) return; }
      if (st.le || st.f === 'dur') { x = Math.floor(x); if (!(x > 0)) return; }   // whole rounds and seconds, so equal shows as a tie
      o[st.k] = x;
    });
    // A best single round can't beat the all-time count it's part of (and needs one).
    meta.st.forEach(function (st) { if (st.le && o[st.k] != null) { if (o[st.le] > 0) o[st.k] = Math.min(o[st.k], o[st.le]); else delete o[st.k]; } });
    // K/D from the checked counts (never from the node itself), with enough kills, capped at hi.
    meta.st.forEach(function (st) {
      if (!st.kd) return;
      var k = o[st.kd[0]] || 0, d = o[st.kd[1]] || 0;
      delete o[st.k];
      if (k >= st.min) o[st.k] = Math.min(st.hi, Math.round(k / Math.max(1, d) * 100) / 100);
    });
    if (meta.laps) {
      // This season's records only, under their names without the season ('lap:s2:monza' is read as 'lap:monza'). A
      // time from before the last reset (no season in its name, or another season) is never read.
      var cur = {};
      sk.forEach(function (k) { var m = SLIP_NAME.exec(k); if (m) cur[m[1] + ':' + m[2]] = src[k]; });
      sk = Object.keys(cur); src = cur;
      sk.forEach(function (k) {
        var m = /^lap:([a-z0-9-]{1,20})$/.exec(k), t = m && TRACKS[m[1]], x = num(src[k]);
        if (t && x >= t[1] * CUT_FLOOR && x <= 900) o[k] = x;
      });
      // Course records: 1–20 laps, no quicker than the track allows, and no quicker than this driver's own fastest lap
      // there times the laps (every lap of a race also counts as a lap, so a record with no lap time is dropped).
      sk.forEach(function (k) {
        var m = /^rec:([a-z0-9-]{1,20}):([1-9]|1[0-9]|20)$/.exec(k), t = m && TRACKS[m[1]], x = num(src[k]);
        var n = m ? +m[2] : 0, lap = m ? o['lap:' + m[1]] : 0;
        if (t && lap > 0 && x >= t[1] * CUT_FLOOR * n && x >= (lap - 0.001) * n && x <= 900 * n) o[k] = x;
      });
      // The clean twins (no corner cut): a clean lap can't beat the driver's own fastest lap there, and a clean course
      // record can't beat their course record over the same laps (every clean lap or race also counts for those).
      sk.forEach(function (k) {
        var m = /^clap:([a-z0-9-]{1,20})$/.exec(k), t = m && TRACKS[m[1]], x = num(src[k]), lap = m ? o['lap:' + m[1]] : 0;
        if (t && lap > 0 && x >= lap - 0.001 && x <= 900) o[k] = x;
      });
      sk.forEach(function (k) {
        var m = /^crec:([a-z0-9-]{1,20}):([1-9]|1[0-9]|20)$/.exec(k), x = num(src[k]), rec = m ? o['rec:' + m[1] + ':' + m[2]] : 0;
        if (m && rec > 0 && x >= rec - 0.001 && x <= 900 * +m[2]) o[k] = x;
      });
    }
    return o;
  }
  function parse(uid, v, now) {
    if (!okUid(uid) || !v || typeof v !== 'object' || Array.isArray(v)) return null;
    var ts = num(v.ts);
    if (!(ts >= EPOCH - 86400000) || ts > now + 600000 || now - ts > STALE) return null;
    var size; try { size = JSON.stringify(v).length; } catch (e) { return null; }
    if (size > NODE_MAX || !v.g || typeof v.g !== 'object' || Array.isArray(v.g)) return null;
    var cap = Math.max(86400, (now - EPOCH) / 1000 + 86400);   // 24 hours a day since the boards started
    var p = { uid: uid, n: mask(cleanName(v.n)) || 'Player', seat: seatOf(uid), total: 0, top: '', topS: 0, g: {} };
    // For admin merges (fold): a version-2 node's legacy time per game (lg, from before batches, which may overlap between
    // accounts used in one browser) and the devices that have added time to it (q's keys; a browser's game counts are
    // shared by every account used in it).
    p.v2 = v.v === 2;
    if (p.v2 && v.lg && typeof v.lg === 'object' && !Array.isArray(v.lg)) {
      p.lg = {}; Object.keys(v.lg).slice(0, 160).forEach(function (k) { var x = Math.floor(num(v.lg[k])); if (BY[k] && x > 0) p.lg[k] = x; });
    }
    // Miles kept from before Slipstream's records reset (stats.js sx): only miles.js reads it; no board shows these times.
    // A lap is checked like any lap (no quicker than its track allows); the record count is capped like the records.
    if (v.sx && typeof v.sx === 'object' && v.sx.slipstream && typeof v.sx.slipstream === 'object') {
      var sxe = v.sx.slipstream, sl = {}, sr = Math.floor(num(sxe.r));
      if (sxe.l && typeof sxe.l === 'object') Object.keys(sxe.l).slice(0, 60).forEach(function (t) { var tt = TRACKS[t], x = num(sxe.l[t]); if (tt && x >= tt[1] && x <= 900) sl[t] = x; });
      if (Object.keys(sl).length || sr > 0) p.sx = { l: sl, r: sr > 0 ? Math.min(sr, TRACK_IDS.length * STD_LAPS.length) : 0 };
    }
    // A node not written since the reset still has the old names (stats.js folds them into sx at its next write): count
    // them the same way now, so those miles never disappear in between.
    var sgo = v.g && typeof v.g === 'object' && v.g.slipstream;
    if (sgo && typeof sgo === 'object') {
      var ol = {}, orc = 0;
      Object.keys(sgo).slice(0, 400).forEach(function (k) {
        var m = /^(lap|rec):(?:s(\d{1,2}):)?([a-z0-9-]{1,20})(?::(\d{1,3}))?$/.exec(k), x = num(sgo[k]);
        if (!m || (+m[2] || 1) >= SLIP_SEASON || !(x > 0)) return;
        var tt = TRACKS[m[3]];
        if (m[1] === 'lap' && !m[4] && tt && x >= tt[1] && x <= 900) { if (!(ol[m[3]] > 0) || x < ol[m[3]]) ol[m[3]] = x; }
        else if (m[1] === 'rec' && m[4] && tt) orc++;
      });
      if (Object.keys(ol).length || orc) {
        var px = p.sx || (p.sx = { l: {}, r: 0 });
        Object.keys(ol).forEach(function (t) { if (!(px.l[t] > 0) || ol[t] < px.l[t]) px.l[t] = ol[t]; });
        px.r = Math.max(px.r, Math.min(orc, TRACK_IDS.length * STD_LAPS.length));
      }
    }
    if (v.q && typeof v.q === 'object' && !Array.isArray(v.q)) {
      var dv = Object.keys(v.q).filter(function (k) { return /^[A-Za-z0-9_-]{1,64}$/.test(k); }).slice(0, 16);
      if (dv.length) { p.dev = {}; dv.forEach(function (k) { p.dev[k] = 1; }); }
    }
    // Merged accounts (stats.js): the one this was merged into, by its owner, and the ones merged into this.
    if (okUid(v.to) && v.to !== uid) p.to = v.to;
    if (v.al && typeof v.al === 'object' && !Array.isArray(v.al)) {
      var al = Object.keys(v.al).filter(function (u) { return okUid(u) && u !== uid && num(v.al[u]) > 0; }).slice(0, 8);
      if (al.length) { p.al = {}; al.forEach(function (u) { p.al[u] = 1; }); }
    }
    var keys = Object.keys(v.g); if (keys.length > 160) return null;   // stats.js keeps at most 160 games (MAX_GAMES)
    var ds = dailySecs(v.g, cap), ugu = v.gu && typeof v.gu === 'object' && !Array.isArray(v.gu) ? v.gu : null;
    for (var i = 0; i < keys.length; i++) {
      var meta = BY[keys[i]], src = v.g[keys[i]];
      if (!meta || !src || typeof src !== 'object' || Array.isArray(src)) continue;
      var sk = Object.keys(src); if (sk.length > MAX_STATS) return null;
      var s = Math.floor(num(src.s));
      if (!(s > 0)) s = 0;
      if (s > cap) return null;
      var o = checkStats(meta, src, sk, s, ds);
      if (SIGNED[keys[i]]) { var se = signedElo(v, uid, keys[i]); if (se) o.elo = se; else delete o.elo; }
      // The same stats from unranked play (stats.js gu), checked the same way against the same play time. Never a rating.
      var us = ugu ? ugu[keys[i]] : null;
      if (us && typeof us === 'object' && !Array.isArray(us)) {
        var uk = Object.keys(us);
        if (uk.length <= MAX_STATS) { var uo = checkStats(meta, us, uk, s, ds); delete uo.s; delete uo.elo; if (Object.keys(uo).length) (p.gu || (p.gu = {}))[keys[i]] = uo; }
      }
      p.g[keys[i]] = o; p.total += s;
      if (s > p.topS) { p.topS = s; p.top = meta.n; }
    }
    if (p.total > cap) return null;
    // An hours reset: count from the zero point (personal bests stay; the checks above used the full totals).
    var rs = RESETS[uid];
    if (rs && rs.m > 0) p.am = rs.m;                            // Avis miles granted (signed), added by miles.js
    // Removed from the boards by the admin (fake or junk accounts). The admin page still sees them, marked, to undo it.
    if (rs && rs.h) { if (!SHOW_HIDDEN) return null; p.hidden = rs.t; }
    if (rs && rs.b) {
      p.reset = rs.t; p.total = 0; p.top = ''; p.topS = 0;
      Object.keys(p.g).forEach(function (k) {
        var o = p.g[k]; o.s = Math.max(0, o.s - (rs.b[k] || 0)); p.total += o.s;
        if (o.s > p.topS) { p.topS = o.s; p.top = BY[k].n; }
      });
    }
    weekOf(p, v.d, now, rs && rs.b ? rs.t : 0);
    return p;
  }

  // One row per person where that's proven: an entry whose owner merged it into another (its to, and the other's al) is left
  // out (the other already has its hours); an entry the admin merged into another (a signed a) is folded into it, adding back
  // what each account earned on its own, the way stats.js merges an account at a Google sign-in:
  //  - hours: each node's time from batches only ever counts play under that account, so it adds up; legacy time (lg, from
  //    before batches, shared by every account used in one browser) counts once, the larger. A node from before version 2
  //    has no lg, so all its time counts as legacy (the old rule: the larger).
  //  - running counts (a stat with a rate, or sum: 1: kills, wins, goals, hands…): added up when the two accounts never shared
  //    a device (q), since each browser keeps its own counts and publishes them under whichever account it uses; the larger
  //    when they did or either can't say (an older node without q). K/D is worked out again from the merged counts.
  //  - bests (Elo, best scores, fastest times, laps, "of N" collections): the better.
  //  - this week: added up for two version-2 nodes (each counts its own play), else the larger.
  // Left-out entries are kept, marked with `into`, only when hidden ones are shown (the admin page). One step only: an entry
  // that is itself merged into another isn't a target.
  function better(st, a, b) { return !(a > 0) ? b : !(b > 0) ? a : low(st) ? Math.min(a, b) : Math.max(a, b); }
  function running(st) { return !!(st && (st.rate || st.sum) && !st.kd); }
  function apart(t, p) { if (!t.dev || !p.dev) return false; for (var k in p.dev) if (t.dev[k]) return false; return true; }
  // One game's stats o merged into to: running counts added up when add says so, everything else the better; then K/D
  // from the merged counts (as parse does), and a best round can't be more than its all-time count.
  function foldStats(to, o, meta, add) {
    Object.keys(o).forEach(function (sk) {
      if (sk === 's') return;
      var st = meta && meta.st.filter(function (x) { return x.k === sk; })[0];
      if (add && running(st) && to[sk] > 0 && o[sk] > 0) { to[sk] = Math.min(st.hi || 1e6, to[sk] + o[sk]); return; }
      to[sk] = better(st || { f: /^c?(lap|rec):/.test(sk) ? 'lap' : 'n' }, to[sk], o[sk]);
    });
    if (meta) meta.st.forEach(function (st) {
      if (st.le && to[st.k] != null && to[st.le] > 0) to[st.k] = Math.min(to[st.k], to[st.le]);
      if (!st.kd) return;
      var kk = to[st.kd[0]] || 0, dd = to[st.kd[1]] || 0;
      delete to[st.k];
      if (kk >= st.min) to[st.k] = Math.min(st.hi, Math.round(kk / Math.max(1, dd) * 100) / 100);
    });
  }
  // Ranked | Unranked | Total (the filter on a game's score boards): the rows as that mode sees them. 'r' is the rows
  // themselves (ranked scores: what miles, badges and titles use, and all this file showed before the filter). 'u' and
  // 't' are copies with each game's scores swapped for the unranked ones (gu), or for both together (counts added up,
  // bests the better, K/D worked out again; the rating is ranked only). Play time is the same in every mode. Each copy
  // keeps its row as `base`, for anything that must stay ranked (the tier badge).
  function modeRows(list, mode) {
    if (mode !== 'u' && mode !== 't') return list;
    return list.map(function (p) {
      var q = Object.create(p), g = {};
      Object.keys(p.g).forEach(function (k) {
        var u = p.gu && p.gu[k], o = { s: p.g[k].s };
        if (mode === 't') Object.keys(p.g[k]).forEach(function (sk) { o[sk] = p.g[k][sk]; });
        if (u && mode === 't') foldStats(o, u, BY[k], true);
        else if (u) Object.keys(u).forEach(function (sk) { o[sk] = u[sk]; });
        g[k] = o;
      });
      q.g = g; q.base = p;
      return q;
    });
  }
  function fold(t, p) {
    var add = apart(t, p), tlg = t.v2 ? (t.lg || {}) : null, plg = p.v2 ? (p.lg || {}) : null, lg = {};
    var sum = (t.wadd != null ? t.wadd : t.v2) && p.v2; t.wadd = sum;   // this week: added up only while every node is version 2
    Object.keys(p.g).forEach(function (k) {
      var o = p.g[k], to = t.g[k] || (t.g[k] = { s: 0 }), meta = BY[k];
      var ts = to.s, ps = o.s, tl = tlg ? Math.min(ts, tlg[k] || 0) : ts, pl = plg ? Math.min(ps, plg[k] || 0) : ps;
      to.s = ts + (ps - pl) + Math.max(0, pl - tl);
      if (Math.max(tl, pl) > 0) lg[k] = Math.max(tl, pl);
      foldStats(to, o, meta, add);
    });
    // Their unranked stats, the same way.
    if (p.gu) { var tu = t.gu || (t.gu = {}); Object.keys(p.gu).forEach(function (k) { foldStats(tu[k] || (tu[k] = {}), p.gu[k], BY[k], add); }); }
    // The merged entry's legacy time, so the next account folded into it overlaps with the right amount. It stays a
    // version-2 entry only if both were.
    Object.keys(t.g).forEach(function (k) { if (!lg[k]) { var x = tlg ? Math.min(t.g[k].s, tlg[k] || 0) : t.g[k].s; if (x > 0) lg[k] = x; } });
    t.lg = lg; t.v2 = true;
    if (p.dev) { t.dev = t.dev || {}; Object.keys(p.dev).forEach(function (k) { t.dev[k] = 1; }); }
    if (p.am > 0) t.am = (t.am || 0) + p.am;                   // Avis miles: each account's grants are separate, so they add
    // Kept Slipstream miles (sx): the quicker lap per track, the larger record count.
    if (p.sx) {
      var tx = t.sx || (t.sx = { l: {}, r: 0 });
      Object.keys(p.sx.l).forEach(function (k) { if (!(tx.l[k] > 0) || p.sx.l[k] < tx.l[k]) tx.l[k] = p.sx.l[k]; });
      if (p.sx.r > tx.r) tx.r = p.sx.r;
    }
    t.total = 0; t.top = ''; t.topS = 0;
    Object.keys(t.g).forEach(function (k) { var s = t.g[k].s; t.total += s; if (s > t.topS) { t.topS = s; t.top = BY[k].n; } });
    var wk = t.wk || {};
    Object.keys(p.wk || {}).forEach(function (k) { wk[k] = sum ? (wk[k] || 0) + p.wk[k] : Math.max(wk[k] || 0, p.wk[k]); });
    weekSum(t, wk);
    var dy = t.dy || (t.dy = {});
    Object.keys(p.dy || {}).forEach(function (k) { dy[k] = Math.min(86400, sum ? (dy[k] || 0) + p.dy[k] : Math.max(dy[k] || 0, p.dy[k])); });
  }
  function collapse(list) {
    var by = {};
    list.forEach(function (p) { by[p.uid] = p; });
    function target(p) {
      var t = p.to && by[p.to];
      if (t && t.al && t.al[p.uid] && !t.to) return { t: t, own: true };
      var a = RESETS[p.uid] && RESETS[p.uid].a, ta = a && by[a];
      if (ta && ta !== p && !ta.to && !(RESETS[ta.uid] && RESETS[ta.uid].a)) return { t: ta, own: false };
      return null;
    }
    return list.filter(function (p) {
      var m = target(p);
      if (!m) return true;
      if (!m.own) fold(m.t, p);
      p.into = m.t.uid; p.intoOwn = m.own;
      return SHOW_HIDDEN;
    });
  }

  // ---------------- Hours resets (signed by the admin key) ----------------
  function loadKey() {
    if (window.BackRoomAdminKey) return Promise.resolve(window.BackRoomAdminKey);
    return new Promise(function (res) {
      var s = document.createElement('script'); s.src = '/e63334287a3deaa3/adminkey.js';
      s.onload = function () { res(window.BackRoomAdminKey || null); }; s.onerror = function () { res(null); };
      document.head.appendChild(s);
    });
  }
  function unb64(t) { var s = atob(t), u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  // The reset nodes' value -> { uid: { t, b } } for the resets in force, keeping only nodes signed by the admin key.
  async function checkResets(val) {
    var out = {}, K = await loadKey();
    if (!K || !window.crypto || !crypto.subtle || !val || typeof val !== 'object') return out;
    var pub = await crypto.subtle.importKey('jwk', { kty: 'EC', crv: 'P-256', x: K.pub.x, y: K.pub.y, ext: true }, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    var latest = {};
    var keys = Object.keys(val).slice(0, 20);
    for (var i = 0; i < keys.length; i++) {
      var v = val[keys[i]];
      if (!v || typeof v.r !== 'string' || typeof v.sig !== 'string' || v.r.length > 60000 || v.sig.length > 200) continue;
      var ok = false;
      try { ok = await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, pub, unb64(v.sig), new TextEncoder().encode(v.r)); } catch (e) { ok = false; }
      if (!ok) continue;
      var m; try { m = JSON.parse(v.r); } catch (e) { continue; }
      if (!m || typeof m !== 'object' || Array.isArray(m)) continue;
      Object.keys(m).forEach(function (u) {
        var e = m[u], t = e && num(e.t);
        if (!okUid(u) || !(t > 0) || (latest[u] && latest[u].t >= t)) return;
        var b = null;
        if (e.b && typeof e.b === 'object' && !Array.isArray(e.b)) { b = {}; Object.keys(e.b).forEach(function (k) { var x = Math.floor(num(e.b[k])); if (BY[k] && x > 0) b[k] = x; }); }
        latest[u] = { t: t, b: b, h: e.h === 1, a: okUid(e.a) && e.a !== u ? e.a : '' };
        // Avis miles (avismiles.js): m the bonus miles granted in all, mt the time of the last claim decided, mr 1 if it
        // was approved, 0 if not. Only the admin key can sign these, so nobody can grant themselves miles.
        var am = Math.floor(num(e.m)), amt = num(e.mt);
        if (am > 0) latest[u].m = Math.min(am, 1e6);
        if (amt > 0) { latest[u].mt = amt; latest[u].mr = e.mr === 1 ? 1 : 0; }
      });
    }
    return latest;
  }
  // Read and check the resets with a database connection; on any failure keep the ones we had.
  function readResets(db) {
    return db.ref(RS_PATH).once('value').then(function (s) { return checkResets(s.val()); }).then(function (r) { RESETS = r; return r; }, function () { return RESETS; });
  }

  // Slipstream: how many drivers have a time on each track, the tracks in that order (then the game's), and which race
  // lengths each track has a course record for.
  function trackStats(people) {
    var c = {}, laps = {};
    people.forEach(function (p) {
      var o = p.g.slipstream; if (!o) return;
      var seen = {};
      Object.keys(o).forEach(function (k) {
        var m = /^c?(?:lap|rec):([a-z0-9-]+)(?::(\d+))?$/.exec(k); if (!m || !TRACKS[m[1]]) return;
        if (!seen[m[1]]) { seen[m[1]] = 1; c[m[1]] = (c[m[1]] || 0) + 1; }
        if (m[2]) (laps[m[1]] || (laps[m[1]] = {}))[m[2]] = 1;
      });
    });
    var order = TRACK_IDS.slice().sort(function (a, b) { return (c[b] || 0) - (c[a] || 0) || TRACK_IDS.indexOf(a) - TRACK_IDS.indexOf(b); });
    return { order: order, count: c, laps: laps };
  }
  // The boards a game has: its play time (shown in miles), then its stats. Slipstream: every track's fastest lap at a glance, then the chosen
  // track's course records (3, 5 and 10 laps, the lengths the game offers, plus any other length someone has a record for)
  // and its fastest lap.
  function boardsFor(d, people, track) {
    var meta = BY[d]; if (!meta) return [];
    // The play-time board (key 's', seconds played) is shown in miles, never as hours: only the admin page shows hours.
    var out = [{ k: 's', l: 'Miles from play time', chip: 'Miles', f: 'hours' }];
    if (!meta.laps) return out.concat(meta.st.filter(function (st) { return !st.hide; }));
    var ts = trackStats(people), t = TRACKS[track] ? track : ts.order[0], nm = TRACKS[t][0];
    // Every track at once: the fastest lap on each (and who set it), "no times yet" where nobody has one.
    out.push({ k: 'laps', id: 'laps', l: 'Fastest lap · every track', chip: 'All tracks', f: 'lap', all: true });
    var laps = STD_LAPS.slice();
    Object.keys(ts.laps[t] || {}).forEach(function (n) { n = +n; if (laps.indexOf(n) < 0) laps.push(n); });
    laps.sort(function (a, b) { return a - b; }).forEach(function (n) {
      var ln = n + (n === 1 ? ' lap' : ' laps');
      out.push({ k: 'rec:' + t + ':' + n, id: 'rec' + n, l: 'Course record · ' + nm + ' · ' + ln, chip: n + '-lap record', f: 'lap', laps: n, track: nm });
      out.push({ k: 'crec:' + t + ':' + n, id: 'crec' + n, l: 'Clean course record · ' + nm + ' · ' + ln, chip: n + '-lap clean', f: 'lap', laps: n, track: nm, cleanB: 1 });
    });
    out.push({ k: 'lap:' + t, id: 'lap', l: 'Fastest lap · ' + nm, chip: 'Fastest lap', f: 'lap', track: nm });
    out.push({ k: 'clap:' + t, id: 'clap', l: 'Fastest clean lap · ' + nm, chip: 'Clean lap', f: 'lap', track: nm, cleanB: 1 });
    meta.st.forEach(function (st) { if (!st.hide) out.push(st); });   // its other boards (Elo), after the times
    return out;
  }
  // Slipstream's every-track board: one row per track, tracks with times first (most drivers first, as in the Track menu),
  // each with its fastest lap and who set it; a track nobody has lapped yet is kept, with no time.
  function trackRows(people) {
    var ts = trackStats(people);
    return ts.order.map(function (id) {
      var best = null, v = 0;
      people.forEach(function (p) {
        var o = p.g.slipstream, x = o ? o['lap:' + id] : 0;
        if (x > 0 && (!best || x < v || (x === v && (p.n < best.n || (p.n === best.n && p.uid < best.uid))))) { best = p; v = x; }
      });
      return { t: id, name: TRACKS[id][0], p: best, v: v, n: ts.count[id] || 0 };
    });
  }
  // Miles for the Miles board: this week's from play time (miles.js's HOUR an hour), all time the same number as the tier
  // badge (BackRoomMiles.of). Without miles.js (it can load after this file) all time is play time only until it arrives.
  function milesOf(p, span) {
    var M = window.BackRoomMiles, per = (M && M.HOUR) || 100;
    if (span === 'week') return Math.floor((p.week || 0) / 3600 * per);
    if (M) { try { var r = M.of(p); if (r && r.ok) return r.miles; } catch (e) {} }
    return Math.floor(p.total / 3600 * per);
  }
  // Rows for one board, best first, with shared ranks for ties. view.span: 'week' or 'all', for Miles and Hours boards.
  function rows(view, people) {
    var list = [], wk = view.span === 'week';
    people.forEach(function (p) {
      var v, extra = '';
      if (view.g === 'all') { v = milesOf(p, view.span); var tp = wk ? p.wtop : p.top; extra = tp ? 'Most: ' + tp : ''; }
      else if (!view.st && wk) v = p.wk ? p.wk[view.g] : NaN;
      else { var o = p.g[view.g]; v = o ? o[view.st ? view.st.k : 's'] : NaN; }
      if (v > 0) list.push({ p: p, v: v, extra: extra });
    });
    var st = view.st, asc = st && low(st);
    list.sort(function (a, b) { return (asc ? a.v - b.v : b.v - a.v) || (a.p.n < b.p.n ? -1 : a.p.n > b.p.n ? 1 : (a.p.uid < b.p.uid ? -1 : 1)); });
    for (var i = 0; i < list.length; i++) list[i].rank = i && list[i].v === list[i - 1].v ? list[i - 1].rank : i + 1;
    return list;
  }

  // The Slipstream ace: an award nobody hands out. It goes to whoever leads the most Slipstream tracks, and only while
  // they lead ACE_MIN or more at once, so it changes hands as records fall and nobody holds it when nobody leads that many.
  // Leading a track means holding its fastest lap this season: the driver the every-track board names for it (trackRows,
  // so the same checked nodes and the same season; merged accounts are one driver, removed ones never count). One record
  // per track, so the number is tracks led. Course records and clean laps don't count: a track has one of those for every
  // race length, so one driver could reach the minimum on a single track, and every record needs a lap time there anyway.
  // A tie for most (at ACE_MIN or more): everyone tied holds it, as with the #1 tags.
  // people: a collapsed list; all: the list before collapse, to add the other accounts of a holder (as tops does).
  // -> { n: tracks the holders lead (0 when unclaimed), who: the holders' entries, by name, ids: their uids and their
  //      other accounts', best: the most tracks anyone leads (under ACE_MIN when unclaimed), min: ACE_MIN }
  var ACE_MIN = 3;
  function ace(people, all) {
    var list = (people || []).filter(function (p) { return p && !p.hidden && !p.into; });
    var led = {}, out = { n: 0, who: [], ids: [], best: 0, min: ACE_MIN };
    trackRows(list).forEach(function (r) { if (r.p) led[r.p.uid] = (led[r.p.uid] || 0) + 1; });
    Object.keys(led).forEach(function (u) { if (led[u] > out.best) out.best = led[u]; });
    if (out.best < ACE_MIN) return out;
    out.n = out.best;
    out.who = list.filter(function (p) { return led[p.uid] === out.n; }).sort(function (a, b) { return a.n < b.n ? -1 : a.n > b.n ? 1 : a.uid < b.uid ? -1 : 1; });
    out.ids = out.who.map(function (p) { return p.uid; });
    (all || []).forEach(function (p) { if (p && p.into && !p.hidden && out.ids.indexOf(p.into) >= 0 && out.ids.indexOf(p.uid) < 0) out.ids.push(p.uid); });
    return out;
  }
  // The line Slipstream's time boards carry about it. me(uid): whether that is the viewer.
  function aceLine(a, me) {
    var rule = ' It goes to whoever holds the fastest lap on the most tracks, ' + ACE_MIN + ' or more.';
    if (!a || !a.n) return 'unclaimed. Nobody leads ' + ACE_MIN + ' tracks yet.' + rule;
    var names = a.who.map(function (p) { return p.n + (me && me(p.uid) ? (isEs() ? ' (tú)' : ' (you)') : ''); });
    var who = names.length > 1 ? names.slice(0, -1).join(', ') + (isEs() ? ' y ' : ' and ') + names[names.length - 1] : names[0];
    return who + ', leading ' + a.n + ' tracks' + (names.length > 1 ? ' each' : '') + '.' + rule;
  }
  // Top Cracker: the second earned award, built like the ace. It goes to whoever has the most Shell Crackers kills of all
  // time, the board's own Kills (all time) rows (rows(), so the same checked counts, merged accounts as one player with
  // their kills added as collapse adds them, removed ones never), and only with CRACK_MIN or more, so it isn't handed out
  // for a handful. A tie for most: everyone tied holds it.
  // -> { n: the holders' kills (0 when unclaimed), who, ids, best, min: CRACK_MIN }, as ace() gives.
  var CRACK_MIN = 25;
  function cracker(people, all) {
    var list = (people || []).filter(function (p) { return p && !p.hidden && !p.into; });
    var st = null; (BY['shell-crackers'] ? BY['shell-crackers'].st : []).forEach(function (s) { if (s.k === 'kills') st = s; });
    var out = { n: 0, who: [], ids: [], best: 0, min: CRACK_MIN };
    if (!st) return out;
    var r = rows({ g: 'shell-crackers', st: st }, list);
    if (!r.length) return out;
    out.best = Math.floor(r[0].v);
    if (out.best < CRACK_MIN) return out;
    out.n = out.best;
    out.who = r.filter(function (x) { return x.rank === 1; }).map(function (x) { return x.p; }).sort(function (a, b) { return a.n < b.n ? -1 : a.n > b.n ? 1 : a.uid < b.uid ? -1 : 1; });
    out.ids = out.who.map(function (p) { return p.uid; });
    (all || []).forEach(function (p) { if (p && p.into && !p.hidden && out.ids.indexOf(p.into) >= 0 && out.ids.indexOf(p.uid) < 0) out.ids.push(p.uid); });
    return out;
  }
  // The line Shell Crackers' Kills board carries about it. me(uid): whether that is the viewer.
  function crackerLine(a, me) {
    var rule = ' It goes to whoever has the most Shell Crackers kills of all time, ' + CRACK_MIN + ' or more.';
    if (!a || !a.n) return 'unclaimed. Nobody has ' + CRACK_MIN + ' kills yet.' + rule;
    var names = a.who.map(function (p) { return p.n + (me && me(p.uid) ? (isEs() ? ' (tú)' : ' (you)') : ''); });
    var who = names.length > 1 ? names.slice(0, -1).join(', ') + (isEs() ? ' y ' : ' and ') + names[names.length - 1] : names[0];
    return who + ', with ' + fmtN(a.n) + ' kills' + (names.length > 1 ? ' each' : '') + '.' + rule;
  }
  // ---- Top player in a game: a mini badge for whoever is first on each game's main board ----
  // Every game in GAMES gets one (miles.js draws it as a small shield after every other badge), held by whoever rows()
  // ranks 1 on that game's main board: the same checked nodes, merged accounts as one player, removed ones never, and
  // everyone tied for first. The main board is the game's Elo board where it has one, else its first board that isn't
  // hidden, unless TOP_PICK names another; TOP_MODES gives a game more than one (Stackfall: Classic and Sand). Shell Crackers
  // and Slipstream have none: Top Cracker and the Slipstream ace are their badges (TOP_SKIP). A floor (TOP_MIN, or for
  // times and other lowest-first boards TOP_MAX) keeps it from being handed out for nothing: an Elo leader must be above
  // the starting rating, 1,000 (a rating is only published after a rated match, so that also means they have played);
  // anything else needs at least 1 unless listed. A new game in GAMES gets a badge by these defaults with no change here;
  // its name comes from GAMES's n, so a renamed game carries its badge's name with it.
  var TOP_SKIP = { 'shell-crackers': 1, slipstream: 1 };
  var TOP_MODES = { stackfall: ['classic', 'sand'] };
  // The daily puzzles rank by their best daily streak (winning every day in a row), not by wins (days played) or fewest
  // guesses (ties at the minimum); the rest pick the board that says "best", not a count that only grows with play.
  var TOP_PICK = { roadhop: 'best', blockstorm: 'mkills', beatvault: 'keys', halfsky: 'endless', 'stat-duel': 'streak', rimshot: 'streak', 'tread-duel': 'streak', ringout: 'streak', glidepuck: 'streak', sandspike: 'streak' };
  ['daily', 'hunch', 'fourcast', 'quartets', 'crosslet', 'sleight', 'nearword', 'warmer', 'hotspot', 'outline', 'unfurl', 'overland', 'ninefold', 'poopdle', 'forkful',
    'deadline-day', 'journeyman', 'scout-report', 'crossbar', 'teamsheet', 'back-four', 'top-bins'].forEach(function (d) { TOP_PICK[d] = 'streak'; });
  var ELO_START = 1000;
  var TOP_MIN = { roadhop: 50, blockstorm: 5, coil: 300, ski: 3000, trivium: 3000, showdown: 1000, escapade: 10, 'asteroid-run': 500, rollaway: 200,
    rampline: 5, flipline: 200, tidewick: 1000, longhunt: 1000, beatvault: 3, halfsky: 300, gridpop: 1000, '2048': 2000, stackfall: 1000, 'stackfall:sand': 1000,
    'melon-merge': 1000, 'patchwork-tower': 1000, flickerwood: 1000, lanternhold: 5, 'stat-duel': 3, rimshot: 10, 'tread-duel': 3, ringout: 3, glidepuck: 3, sandspike: 3 };
  // Lowest first: the fastest tower must be under 10 minutes (where its miles start); a Putt Putt card at most 36 strokes,
  // par (27) plus one a hole.
  var TOP_MAX = { spire: 600, putterby: 36 };
  var TOP_STREAK = 3;             // a daily streak: 3 days in a row or more
  var TOP_IDS = 12;               // uids kept per game in the answer (ties and merged accounts), so it stays small
  // -> [{ id: 'coil' or 'stackfall:sand', d, st, name: 'Stackfall (Sand)', min, max }] in GAMES order.
  // Fallback boards: a game may list boards used, in order, only while the board before has no qualifying holder (Updraft:
  // the Lodestar time while nobody has one, then the Crown, then the old summit). Used nowhere else for now.
  var TOP_FALLBACK = { updraft: ['summit2', 'summit'] };
  // A board with a cap ("of 144") where more than TIE_MANY players are tied at the cap: the game's uncapped best board named
  // here decides among them (Escapade: the fastest World 1 total). Without one here they all share it, as any tie does.
  var TOP_TIE = { escapade: 'total' }, TIE_MANY = 5;
  var topB0 = null;   // GAMES never changes on a page, so the list is worked out once
  function topFloor(id, st) {
    var f = { st: st, min: 1, max: 0 };
    if (st.f === 'elo') f.min = ELO_START + 1;
    else if (st.f === 'days') f.min = TOP_STREAK;
    var k = id + (TOP_MIN[id + '.' + st.k] != null ? '.' + st.k : '');
    if (TOP_MIN[k] != null) f.min = TOP_MIN[k];
    if (low(st)) { f.min = 0; f.max = TOP_MAX[k] || 0; }
    return f;
  }
  // -> [{ id: 'coil' or 'stackfall:sand', d, st, name: 'Stackfall (Sand)', min, max, boards: [{ st, min, max }: the main
  //      board, then any fallbacks], tie: a tie-break stat or null }] in GAMES order.
  function topBoards() {
    if (topB0) return topB0;
    var out = topB0 = [];
    GAMES.forEach(function (g) {
      if (TOP_SKIP[g.d] || g.gone) return;
      var vis = g.st.filter(function (s) { return !s.hide; }), keys = TOP_MODES[g.d];
      function stat(k) { return vis.filter(function (s) { return s.k === k; })[0] || null; }
      if (!keys) { var k = TOP_PICK[g.d]; keys = [k && stat(k) ? k : stat('elo') ? 'elo' : vis[0] && vis[0].k]; }
      keys.forEach(function (k, i) {
        var st = stat(k); if (!st) return;
        var id = i ? g.d + ':' + k : g.d, f = topFloor(id, st);
        var b = { id: id, d: g.d, st: st, name: g.n + (TOP_MODES[g.d] ? ' (' + (st.chip || st.l) + ')' : ''), min: f.min, max: f.max, boards: [f], tie: null };
        (i ? [] : TOP_FALLBACK[g.d] || []).forEach(function (fk) { var fs = stat(fk); if (fs) b.boards.push(topFloor(id, fs)); });
        if (!i && TOP_TIE[g.d] && stat(TOP_TIE[g.d])) b.tie = stat(TOP_TIE[g.d]);
        out.push(b);
      });
    });
    return out;
  }
  function topName(id) { var b = topBoards().filter(function (x) { return x.id === id; })[0]; return b ? b.name : ''; }
  // Who leads each board. people: a collapsed list; all: the list before collapse (merged accounts, as ace() and cracker()).
  // -> [{ b: the board, st: the board it went by (b.st, or a fallback), n: the leader's value there (0 when unclaimed),
  //      who: the holders, ids: their uids and merged accounts, tie: { st, v, n } when a tie-break decided }]
  function gameTops(people, all, only) {
    var list = (people || []).filter(function (p) { return p && !p.hidden && !p.into; });
    return (only ? [only] : topBoards()).map(function (b) {
      var out = { b: b, st: b.st, n: 0, who: [], ids: [], tie: null };
      for (var i = 0; i < b.boards.length; i++) {
        var f = b.boards[i], r = rows({ g: b.d, st: f.st }, list);
        if (!r.length) continue;
        var v = r[0].v;
        if ((f.min && !(v >= f.min)) || (f.max && !(v <= f.max))) continue;
        var who = r.filter(function (x) { return x.rank === 1; }).map(function (x) { return x.p; });
        // Too many tied at the board's cap: the tie-break board decides among them (only those with a value there).
        if (b.tie && i === 0 && who.length > TIE_MANY && f.st.hi && v >= f.st.hi) {
          var tr = rows({ g: b.d, st: b.tie }, who);
          if (tr.length) { out.tie = { st: b.tie, v: tr[0].v, n: who.length }; who = tr.filter(function (x) { return x.rank === 1; }).map(function (x) { return x.p; }); }
        }
        out.st = f.st; out.n = v;
        out.who = who.sort(function (a, c) { return a.n < c.n ? -1 : a.n > c.n ? 1 : a.uid < c.uid ? -1 : 1; });
        out.ids = out.who.map(function (p) { return p.uid; });
        (all || []).forEach(function (p) { if (p && p.into && !p.hidden && out.ids.indexOf(p.into) >= 0 && out.ids.indexOf(p.uid) < 0) out.ids.push(p.uid); });
        out.ids = out.ids.slice(0, TOP_IDS);
        return out;
      }
      return out;
    });
  }
  // ---- The cap: one player's top spot counts in at most TITLE_CAP games ----
  // The boards never change for this: whoever is first is still listed first, on every board. But being top player (the
  // mini badge here, and wallet.js's weekly title payout) counts for one player in at most TITLE_CAP games. Which ones, for
  // someone first in more: the first TITLE_CAP of them in the Leaderboards' own game order (GAMES above, the order of the
  // Board menu), so the answer depends only on who is first where, never on the time, the viewer or the order of a read,
  // and is the same on every page and at every load. (Nothing records how long a top spot has been held, so "held longest"
  // could not be worked out.) A game counts once (Stackfall's two boards take one place, and both count if it is in). The
  // games past the cap count for NOBODY: the badge does not pass down to second place, and someone tied for first there
  // keeps theirs by their own count. An archived game (gone: 1) never counts and never takes a place. Merged accounts are
  // one player.
  // capTops(gameTops(people, all), all) adds to each entry: cut (the uids, merged accounts included, whose top spot does
  // not count there), cutWho (those players) and keep (ids without cut), and returns { list, held: { uid: [the games that
  // count for them, at most TITLE_CAP] }, over: { uid: 1 for anyone first in more than that } }.
  var TITLE_CAP = 3;
  function capTops(list, all) {
    var held = {}, over = {};
    (list || []).forEach(function (t) {
      t.cut = []; t.cutWho = []; t.keep = t.ids.slice();
      var g = BY[t.b.d];
      if (!t.n) return;
      if (g && g.gone) { t.keep = []; return; }
      t.who.forEach(function (p) {
        var h = held[p.uid] || (held[p.uid] = []);
        if (h.indexOf(t.b.d) >= 0) return;
        if (h.length < TITLE_CAP) { h.push(t.b.d); return; }
        over[p.uid] = 1; t.cut.push(p.uid); t.cutWho.push(p);
      });
      if (!t.cut.length) return;
      (all || []).forEach(function (p) { if (p && p.into && t.cut.indexOf(p.into) >= 0 && t.cut.indexOf(p.uid) < 0) t.cut.push(p.uid); });
      t.keep = t.ids.filter(function (u) { return t.cut.indexOf(u) < 0; });
    });
    return { list: list || [], held: held, over: over };
  }
  // Every game's leaders with the cap worked out, kept until the next read (draw() asks at every board change).
  var capMemo = null;
  function cappedTops(people, all) {
    if (capMemo && capMemo.p === people && capMemo.a === all) return capMemo.v;
    var list = (people || []).filter(function (p) { return p && !p.hidden && !p.into; });
    capMemo = { p: people, a: all, v: capTops(gameTops(list, all), all) };
    return capMemo.v;
  }
  // For wallet.js's weekly titles: the games (folders) a player is first in -> the ones that are paid, by the same rule.
  function capGames(ds) {
    var out = [];
    GAMES.forEach(function (g) { if (!g.gone && (ds || []).indexOf(g.d) >= 0) out.push(g.d); });
    return out.slice(0, TITLE_CAP);
  }
  function gameNames(ds) { return (ds || []).map(function (d) { return BY[d] ? BY[d].n : d; }).join(', '); }
  // The line a game's main board (and its fallbacks) carries about its badge. me(uid): whether that is the viewer.
  // st: the board being shown, for its floor. cap: capTops's answer, when t is one of its entries: a leader over the cap
  // is still named (the board is theirs), with a sentence saying this one does not count and which games do.
  function fmtTop(st, v) { return st.f === 'elo' ? fmtN(v) + ' Elo' : fmt(st, v); }
  // -> sentences, each its own text node so the Spanish (lang.js) can translate each one.
  function gameTopLine(t, me, st, cap) {
    var b = t.b, f = b.boards.filter(function (x) { return x.st === (st || b.st); })[0] || b.boards[0], out = [];
    var lim = f.max ? ' (at most ' + fmtTop(f.st, f.max) + ')' : f.min ? ' (at least ' + fmtTop(f.st, f.min) + ')' : '';
    // A board's name inside a sentence: in Spanish already (lang.js translates whole text nodes, not words inside them).
    function inLang(c) { try { return window.BackRoomLang && BackRoomLang.t ? BackRoomLang.t(c) : c; } catch (e) { return c; } }
    function chipOf(x) { return inLang(x.chip || x.l); }
    if (!t.n) out.push('unclaimed.');
    else {
      var names = t.who.map(function (p) { return p.n + (me && me(p.uid) ? (isEs() ? ' (tú)' : ' (you)') : ''); });
      var who = names.length > 1 ? names.slice(0, -1).join(', ') + (isEs() ? ' y ' : ' and ') + names[names.length - 1] : names[0];
      out.push(who + ', with ' + fmtTop(t.st, t.n) + (names.length > 1 ? ' each' : '') + (t.st !== b.st ? ' on ' + chipOf(t.st) : '') + '.');
      if (t.tie) out.push(t.tie.n + ' players share the top, so ' + inLang(t.tie.st.l) + ' decides: ' + fmtTop(t.tie.st, t.tie.v) + '.');
    }
    if (b.boards.length > 1) out.push('Whoever is first on ' + chipOf(b.st) + ' holds its badge; while nobody is on it, the next of these with anyone on it counts: ' + b.boards.slice(1).map(function (x) { return chipOf(x.st); }).join(', ') + '.');
    else out.push('Whoever is first on this board holds its badge' + lim + '.');
    if (cap && t.n) {
      (t.cutWho || []).forEach(function (p) {
        var l = gameNames(cap.held[p.uid]);
        out.push(me && me(p.uid) ? 'You already hold ' + TITLE_CAP + ' badges (' + l + '), the most one player can hold, so this one doesn’t count for you and nobody else gets it.'
          : p.n + ' already holds ' + TITLE_CAP + ' badges (' + l + '), the most one player can hold, so this one doesn’t count for them and nobody else gets it.');
        // The badge picker (miles.js) can still show it by their name in place of another; only the display changes.
        if (me && me(p.uid)) out.push('You can still pick its badge to show by your name in place of another: open You at the top of the Online panel.');
      });
      t.who.forEach(function (p) { if (me && me(p.uid) && cap.over[p.uid] && t.cut.indexOf(p.uid) < 0) out.push('This is one of the ' + TITLE_CAP + ' that count for you: ' + gameNames(cap.held[p.uid]) + '.'); });
    }
    return out;
  }
  // Who is first, second and third on the Miles board, for the "#1 all time" / "#2 this week" … tags miles.js puts by
  // tier badges: the uids rows() ranks 1, 2 and 3 for each span, so the same checked nodes, the same week and the same tie rule as the board (a tie for
  // first: every tied player, and allTie / weekTie say so). people: a collapsed list. all: the list before collapse, to
  // add the entries shown as one row with a leader (the same person's other account). An empty board: an empty list.
  // ace, aceN: the Slipstream ace's uids and how many tracks they lead (ace() above; [] and 0 when it is unclaimed).
  // crack, crackN: Top Cracker's uids and their all-time Shell Crackers kills (cracker() above; [] and 0 when unclaimed).
  function tops(people, all) {
    // all / week: the uids ranked 1; all2, all3, week2, week3: the uids ranked 2 and 3 (silver and bronze). The ranks
    // are the board's own, so after a tie for first the next row is rank 3 and nobody is second, as the board shows it.
    var out = { all: [], week: [], allTie: false, weekTie: false, all2: [], all3: [], week2: [], week3: [] };
    var list = (people || []).filter(function (p) { return p && !p.hidden && !p.into; });
    ['all', 'week'].forEach(function (span) {
      var r = rows({ g: 'all', span: span }, list);
      [1, 2, 3].forEach(function (place) {
        var ids = [];
        for (var i = 0; i < r.length && r[i].rank <= place; i++) if (r[i].rank === place) ids.push(r[i].p.uid);
        if (place === 1) out[span + 'Tie'] = ids.length > 1;
        (all || []).forEach(function (p) { if (p && p.into && !p.hidden && ids.indexOf(p.into) >= 0 && ids.indexOf(p.uid) < 0) ids.push(p.uid); });
        out[span + (place === 1 ? '' : place)] = ids;
      });
    });
    var a = ace(list, all); out.ace = a.ids; out.aceN = a.n;
    var c = cracker(list, all); out.crack = c.ids; out.crackN = c.n;
    // mini: [[board id, [uid…]], …] in GAMES order, only the boards someone holds (see gameTops), after the cap (capTops):
    // a leader past their TITLE_CAP games is left out of that board's holders, and a board with nobody left is left out.
    var capped = capTops(gameTops(list, all), all).list;
    out.mini = capped.filter(function (t) { return t.n && t.keep.length; }).map(function (t) { return [t.b.id, t.keep]; });
    // miniAll: the same before the cap (every leader, archived games left out), so a player first in more than
    // TITLE_CAP games can pick which of their shields show (miles.js picker). Only the display reads it: who counts for
    // the cap (and wallet.js's weekly titles) is unchanged.
    out.miniAll = capped.filter(function (t) { var g = BY[t.b.d]; return t.n && t.ids.length && !(g && g.gone); }).map(function (t) { return [t.b.id, t.ids.slice()]; });
    return out;
  }
  // The same from raw nodes, for the admin page (which also lists removed and merged accounts): read here as the boards
  // read them, without those, so its tags are the boards' too.
  function topsOf(val, now) {
    var sh = SHOW_HIDDEN, out = [], keys = val && typeof val === 'object' ? Object.keys(val) : [];
    SHOW_HIDDEN = false;
    try {
      for (var i = 0; i < keys.length && out.length < MAX_NODES; i++) { var p = parse(keys[i], val[keys[i]], now); if (p) out.push(p); }
      return tops(collapse(out), out);
    } finally { SHOW_HIDDEN = sh; }
  }

  // For the admin page: the same checks and names, so what it shows is what the boards would show. With data-lib, that's all.
  window.BackRoomBoards = { rows: rows, tops: tops, topsOf: topsOf, ace: ace, ACE_MIN: ACE_MIN, cracker: cracker, CRACK_MIN: CRACK_MIN, topBoards: topBoards, topName: topName, gameTops: gameTops, TITLE_CAP: TITLE_CAP, capTops: capTops, capGames: capGames, RS_PATH: RS_PATH, readResets: readResets, get resets() { return RESETS; }, showHidden: function (v) { SHOW_HIDDEN = !!v; }, parse: parse, vouch: vouch, collapse: collapse, GAMES: GAMES, BY: BY, TRACKS: TRACKS, SLIP_SEASON: SLIP_SEASON, SLIP_RESET: SLIP_RESET, trackRows: trackRows, EPOCH: EPOCH, PATH: PATH, MAX_NODES: MAX_NODES, NODE_MAX: NODE_MAX, fmt: fmt, fmtHours: fmtHours, cleanName: cleanName, mask: mask, seatOf: seatOf };
  if (me && me.hasAttribute('data-lib')) return;

  // ---------------- Styles ----------------
  var css = document.createElement('style');
  css.textContent =
    '#leaderboards{padding-top:32px}' +
    '.lbd{background:var(--panel);border:1px solid var(--line);border-radius:14px;padding:18px 20px 16px;display:grid;gap:12px;min-width:0;color:var(--ink)}' +
    '.lbd-top{display:flex;align-items:center;gap:8px 14px;flex-wrap:wrap}.lbd-b[hidden]{display:none}' +
    '.lbd h2{margin:0;font-family:var(--display,var(--f-d,sans-serif));font-weight:800;font-size:28px;line-height:1;letter-spacing:.02em;text-transform:uppercase;color:var(--ink)}' +
    '.lbd-sub{margin:0;color:var(--ink-2);font-size:15px;flex:1 1 260px;min-width:0}' +
    '.lbd-b{font:inherit;font-family:var(--body,var(--f-b,sans-serif));font-size:14px;font-weight:600;color:var(--ink);background:var(--panel-2);border:1px solid var(--line);border-radius:8px;min-height:36px;padding:6px 12px;cursor:pointer;white-space:nowrap}' +
    '.lbd-b:hover{border-color:var(--ink-2)}.lbd-b[disabled]{opacity:.5;cursor:default}' +
    '.lbd-ctl{display:flex;flex-wrap:wrap;gap:8px 12px;align-items:center}' +
    '.lbd-ctl label{display:flex;align-items:center;gap:8px;font-family:var(--mono,var(--f-m,monospace));font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-2);min-width:0;flex:1 1 260px;max-width:420px}' +
    '.lbd select{flex:1;min-width:0;font:inherit;font-family:var(--body,var(--f-b,sans-serif));font-size:16px;font-weight:400;letter-spacing:0;text-transform:none;color:var(--ink);background:var(--panel-2);border:1px solid var(--line);border-radius:8px;padding:7px 10px;min-height:40px}' +
    '.lbd select:focus{border-color:var(--accent);outline:none}' +
    '.lbd-chips{display:flex;flex-wrap:wrap;gap:8px}' +
    '.lbd-chips:empty{display:none}' +
    '.lbd-chips button{font:inherit;font-family:var(--body,var(--f-b,sans-serif));font-size:14px;font-weight:600;color:var(--ink);background:var(--panel-2);border:1px solid var(--line);border-radius:999px;padding:6px 14px;cursor:pointer;min-height:36px}' +
    '.lbd-chips button:hover{border-color:var(--ink-2)}' +
    '.lbd-chips button[aria-pressed="true"]{border-color:var(--accent);background:var(--accent);color:var(--accent-ink)}' +
    '.lbd-chips button{max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.lbd-ctl label[hidden]{display:none}' +
    '.lbd-h{margin:2px 0 0;font-family:var(--mono,var(--f-m,monospace));font-size:12px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--ink-2)}' +
    '.lbd-list{list-style:none;margin:0;padding:0;display:grid;gap:6px}' +
    '.lbd-r{display:grid;grid-template-columns:2.6em minmax(0,1fr) auto;align-items:center;gap:10px;background:var(--panel-2);border:1px solid var(--line);border-radius:10px;padding:7px 12px;min-width:0}' +
    '.lbd-r.av{grid-template-columns:2.6em 30px minmax(0,1fr) auto}' +
    '.lbd-ex .bra-tier,.lbd-ex .bra-tw{margin-right:6px;vertical-align:-1px}.lbd-ex .bra-tw .bra-tier{margin-right:0}' +
    '.lbd-r.me{border-color:var(--accent);background:color-mix(in srgb,var(--accent) 14%,var(--panel))}' +
    // Your own row on a name tile (avatar.js) keeps the tile's colour; a ring in the page's accent still marks it as yours.
    '.lbd-r.me.bra-nt{box-shadow:0 0 0 2px var(--accent)}' +
    '.lbd-rk{font-family:var(--mono,var(--f-m,monospace));font-size:14px;font-weight:600;color:var(--ink-2);text-align:right}' +
    '.lbd-r:nth-child(-n+3) .lbd-rk{color:var(--accent)}' +
    '.lbd-who{display:grid;min-width:0;line-height:1.3}' +
    '.lbd-nm{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-weight:600}' +
    '.lbd-nm small{font-family:var(--mono,var(--f-m,monospace));font-size:12px;font-weight:600;color:var(--accent)}' +
    '.lbd-you{display:inline-block;margin-left:6px;font-family:var(--mono,var(--f-m,monospace));font-size:10px;font-weight:600;letter-spacing:.08em;text-transform:uppercase;color:var(--accent-ink);background:var(--accent);border-radius:4px;padding:1px 5px;vertical-align:2px}' +
    '.lbd-ex{font-family:var(--mono,var(--f-m,monospace));font-size:11px;font-weight:600;letter-spacing:.04em;text-transform:uppercase;color:var(--ink-2);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' +
    '.lbd-v{font-family:var(--mono,var(--f-m,monospace));font-size:15px;font-weight:600;text-align:right;white-space:nowrap}' +
    // This week / All time: one pill split in two.
    '.lbd-span{display:inline-flex;flex:none;gap:2px;padding:2px;border:1px solid var(--line);border-radius:999px;background:var(--panel-2)}.lbd-span[hidden]{display:none}' +
    '.lbd-span button{font:inherit;font-family:var(--body,var(--f-b,sans-serif));font-size:14px;font-weight:600;color:var(--ink-2);background:transparent;border:0;border-radius:999px;padding:5px 14px;min-height:32px;cursor:pointer;white-space:nowrap}' +
    '.lbd-span button:hover{color:var(--ink)}.lbd-span button[aria-pressed="true"]{background:var(--accent);color:var(--accent-ink)}' +
    // Players | Aisles: the same pill, a little larger, on its own row.
    '.lbd-tabs{justify-self:start}.lbd-tabs button{font-size:15px;padding:6px 18px;min-height:36px}' +
    '.lbd-gap{text-align:center;color:var(--ink-2);font-size:14px;line-height:1;padding:2px 0;letter-spacing:.3em}' +
    '.lbd-r.trk{grid-template-columns:minmax(0,1fr) auto;cursor:pointer}.lbd-r.trk:hover{border-color:var(--ink-2)}' +
    '.lbd-r.trk .lbd-nm{font-weight:700}.lbd-r.trk .lbd-ex{text-transform:none;letter-spacing:0;font-size:12px}' +
    '.lbd-r.none .lbd-v{color:var(--ink-2);font-weight:400;font-size:13px}' +
    '.lbd-msg,.lbd-note{margin:0;font-size:14px;color:var(--ink-2);overflow-wrap:anywhere}' +
    '.lbd-msg:empty{display:none}.lbd-msg.err{color:var(--down,#B42318)}' +
    '.lbd-note{font-size:13px}' +
    // Slipstream's time boards: who holds the Slipstream ace award, under the board's heading (Shell Crackers' Kills board: Top Cracker).
    '.lbd-ace{margin:-4px 0 0;font-size:13px;color:var(--ink-2);overflow-wrap:anywhere}.lbd-ace[hidden]{display:none}.lbd-ace b{color:var(--ink);font-weight:700}' +
    '@media (max-width:600px){.lbd{padding:14px}.lbd-sub{font-size:14px;order:3;flex-basis:100%}.lbd-top > .lbd-b{margin-left:auto}.lbd-top > .lbd-b+.lbd-b{margin-left:0}.lbd-ctl label{max-width:none}.lbd-ctl label span{display:none}.lbd-chips{gap:6px}.lbd-chips button{font-size:13px;padding:5px 11px;min-height:34px}.lbd-r{gap:8px;padding:7px 10px;grid-template-columns:2.2em minmax(0,1fr) auto}.lbd-r.av{grid-template-columns:2.2em 28px minmax(0,1fr) auto}.lbd-v{font-size:14px}.lbd-span button{font-size:13px;padding:5px 12px}}' +
    '@media (max-width:420px){.lbd h2{font-size:24px}}';
  document.head.appendChild(css);

  // ---------------- Section ----------------
  var sec = el('section'); sec.id = 'leaderboards'; sec.setAttribute('aria-label', 'Leaderboards');
  var box = el('div', 'lbd');
  var top = el('div', 'lbd-top');
  var $refresh = el('button', 'lbd-b', 'Refresh'); $refresh.type = 'button';
  // Badges: miles.js's list of every badge and how to get it (shown once miles.js has loaded).
  var $badges = el('button', 'lbd-b lbd-bg', 'Badges'); $badges.type = 'button'; $badges.hidden = true;
  $badges.addEventListener('click', function () { if (window.BackRoomMiles && BackRoomMiles.guide) BackRoomMiles.guide(); });
  function badgesReady() { $badges.hidden = !(window.BackRoomMiles && BackRoomMiles.guide); }
  document.addEventListener('backroom:miles', badgesReady); badgesReady();
  top.append(el('h2', '', 'Leaderboards'), el('p', 'lbd-sub', 'Most miles flown across the Back Room, and the best in each game.'), $badges, $refresh);
  var ctl = el('div', 'lbd-ctl');
  var lbl = el('label'); lbl.append(el('span', '', 'Board'));
  var $sel = el('select'); $sel.setAttribute('aria-label', 'Leaderboard');
  $sel.append(new Option('Miles (all games)', 'all'));
  // Games without a grp first, under "Games", then each group (Daily Puzzles) as its own optgroup, in GAMES order.
  var groups = {}, gorder = [];
  GAMES.forEach(function (g) { if (g.gone && g.d !== GAME) return; var k = g.grp || 'Games'; if (!groups[k]) { groups[k] = el('optgroup'); groups[k].label = k; gorder.push(k); } groups[k].append(new Option(g.n, g.d)); });
  gorder.forEach(function (k) { $sel.append(groups[k]); });
  // The Aisle boards (aisles.js draws them from these same rows), not in a game's own panel. They have their own tab,
  // Players | Aisles, above the controls (the hub only): Players shows the Board menu, Aisles shows Aisle Miles | Aisle Elo.
  var AISLE = GAME ? {} : { 'aisle-miles': 'Aisle Miles', 'aisle-elo': 'Aisle Elo' };
  // The School board (school.js draws it from these same rows, like the Aisle boards): a third tab, Schools.
  var SCHOOLB = GAME ? {} : { 'school-miles': 'School Miles' };
  // Which tab a view belongs to: 'aisles', 'schools' or '' (Players).
  function tabOf(g) { return AISLE[g] ? 'aisles' : SCHOOLB[g] ? 'schools' : ''; }
  var $tabs = el('div', 'lbd-span lbd-tabs'); $tabs.setAttribute('role', 'group'); $tabs.setAttribute('aria-label', 'Leaderboard type');
  [['players', 'Players'], ['aisles', 'Aisles'], ['schools', 'Schools']].forEach(function (x) { var b = el('button', '', x[1]); b.type = 'button'; b.setAttribute('data-tab', x[0]); $tabs.append(b); });
  var $abd = el('div', 'lbd-span'); $abd.setAttribute('role', 'group'); $abd.setAttribute('aria-label', 'Aisle board');
  Object.keys(AISLE).forEach(function (k) { var b = el('button', '', AISLE[k]); b.type = 'button'; b.setAttribute('data-a', k); $abd.append(b); });
  $tabs.hidden = $abd.hidden = !!GAME;
  lbl.append($sel); ctl.append(lbl, $abd);
  // Slipstream only: which track's course records and fastest lap to show.
  var tlbl = el('label'); tlbl.append(el('span', '', 'Track')); tlbl.hidden = true;
  var $trk = el('select'); $trk.setAttribute('aria-label', 'Track');
  tlbl.append($trk); ctl.append(tlbl);
  // The Miles board and each game's play-time board (in miles): this week or all time.
  var $span = el('div', 'lbd-span'); $span.setAttribute('role', 'group'); $span.setAttribute('aria-label', 'Time span');
  [['week', 'This week'], ['all', 'All time']].forEach(function (x) { var b = el('button', '', x[1]); b.type = 'button'; b.setAttribute('data-s', x[0]); $span.append(b); });
  ctl.append($span);
  // A game's score boards: scores from ranked play, unranked play, or both together (see modeRows).
  var $mode = el('div', 'lbd-span lbd-mode'); $mode.setAttribute('role', 'group'); $mode.setAttribute('aria-label', 'Match type'); $mode.hidden = true;
  [['r', 'Ranked'], ['u', 'Unranked'], ['t', 'Total']].forEach(function (x) { var b = el('button', '', x[1]); b.type = 'button'; b.setAttribute('data-m', x[0]); $mode.append(b); });
  ctl.append($mode);
  var $chips = el('div', 'lbd-chips'); $chips.setAttribute('role', 'group'); $chips.setAttribute('aria-label', 'Board');
  var $h = el('h3', 'lbd-h');
  var $list = el('ol', 'lbd-list'); $list.setAttribute('aria-label', 'Leaderboard');
  var $msg = el('p', 'lbd-msg'); $msg.setAttribute('role', 'status'); $msg.setAttribute('aria-live', 'polite');
  var $note = el('p', 'lbd-note', 'Play time counts while a game is open and you’re playing. Scores are reported by each player’s own browser, so they’re for bragging rights, not prizes.');
  // Slipstream's course-record boards only: what the time includes.
  var $rule = el('p', 'lbd-note', 'Race times include any track-cut penalties (+2.5 s each).'); $rule.hidden = true;
  // Slipstream's time boards only: the records were reset, and when (SLIP_RESET).
  var $season = el('p', 'lbd-note', 'Season ' + SLIP_SEASON + ': Slipstream’s lap and race records were reset on ' + SLIP_RESET + ', after track fixes and gentler barriers made older times unfair to compare. Times set before then no longer count. Elo and play time were kept.'); $season.hidden = true;
  // What This week / All time counts, on the boards with the toggle.
  var $spanNote = el('p', 'lbd-note'); $spanNote.hidden = true;
  // What Ranked / Unranked / Total shows, on the boards with that filter.
  var $modeNote = el('p', 'lbd-note'); $modeNote.hidden = true;
  // Slipstream's time boards only: who holds the Slipstream ace (see ace) and the rule, or that it is unclaimed. Shell
  // Crackers' Kills (all time) board: the same for Top Cracker (see cracker).
  var $ace = el('p', 'lbd-ace'); $ace.hidden = true;
  box.append(top, $tabs, ctl, $chips, $h, $ace, $list, $msg, $rule, $season, $spanNote, $modeNote, $note);
  sec.append(box);

  // Game mode: the panel. Its own colours and type, since a game page has none of the hub's CSS variables.
  var modal = null, onClose = null, $close = null;
  if (GAME) {
    lbl.hidden = !!BY[GAME];
    top.querySelector('h2').textContent = BY[GAME] ? BY[GAME].n + ' leaderboard' : 'Leaderboards';
    top.querySelector('.lbd-sub').textContent = BY[GAME] ? '' : 'Most miles flown across the Back Room, and the best in each game.';
    $close = el('button', 'lbd-b', 'Close'); $close.type = 'button'; top.append($close);
    modal = el('div', 'lbd-modal'); modal.hidden = true; modal.setAttribute('role', 'dialog'); modal.setAttribute('aria-modal', 'true');
    modal.setAttribute('aria-label', top.querySelector('h2').textContent); modal.setAttribute('data-no-ad-refresh', '');
    css.textContent += '.lbd-modal{position:fixed;inset:0;z-index:2147482000;overflow:auto;-webkit-overflow-scrolling:touch;background:rgba(12,14,20,.62);padding:max(14px,env(safe-area-inset-top,0px)) 12px 24px;' +
      '--panel:#fffdf8;--panel-2:#f4efe4;--line:#d8d0bf;--ink:#1c1b19;--ink-2:#5d584e;--accent:#1f3a5f;--accent-ink:#fff;--down:#b42318;' +
      '--display:Georgia,"Times New Roman",serif;--body:system-ui,-apple-system,"Segoe UI",sans-serif;--mono:ui-monospace,SFMono-Regular,Menlo,Consolas,monospace;' +
      'font:16px/1.45 system-ui,-apple-system,"Segoe UI",sans-serif;color:#1c1b19;text-align:left;user-select:text;-webkit-user-select:text;cursor:auto}' +
      '.lbd-modal[hidden]{display:none}.lbd-modal #leaderboards{padding:0;max-width:720px;margin:0 auto}.lbd-modal .lbd{box-shadow:0 18px 60px rgba(0,0,0,.4)}' +
      '.lbd-modal .lbd h2{text-transform:none;letter-spacing:0;font-size:24px;flex:1 1 auto}.lbd-modal .lbd-sub:empty{display:none}.lbd-modal .lbd-ctl label[hidden]{display:none}' +
      '.lbd-modal button:focus-visible,.lbd-modal select:focus-visible{outline:2px solid var(--accent);outline-offset:2px}';
    modal.append(sec);
    // keys and presses inside the panel stay in it, so the game underneath doesn't act on them
    ['keydown', 'keyup', 'keypress', 'pointerdown', 'mousedown', 'touchstart', 'wheel', 'click', 'contextmenu'].forEach(function (t) {
      modal.addEventListener(t, function (e) {
        if (t === 'pointerdown' && e.target === modal) closeModal();
        e.stopPropagation();
      });
    });
    $close.addEventListener('click', function () { closeModal(); });
    // Escape closes it; caught on the window first, since a game may swallow the key before it reaches the panel
    window.addEventListener('keydown', function (e) { if (!modal.hidden && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeModal(); } }, true);
  }
  function openModal(cb) {
    if (!modal) return;
    onClose = typeof cb === 'function' ? cb : null;
    if (!modal.parentNode) document.body.appendChild(modal);
    try { if (document.pointerLockElement) document.exitPointerLock(); } catch (e) {}
    modal.hidden = false; modal.scrollTop = 0;
    try { $close.focus(); } catch (e) {}
    if (!people) load(); else if (Date.now() - lastLoad > 60000) { lastLoad = 0; load(); }
  }
  function closeModal() { if (!modal || modal.hidden) return; modal.hidden = true; var cb = onClose; onClose = null; if (cb) try { cb(); } catch (e) {} }

  function place() {
    var games = document.querySelector('section[aria-label="Games"]'), lists = document.getElementById('lists');
    var after = games || lists, foot = document.querySelector('.wrap > footer') || document.querySelector('footer');
    if (after && after.parentNode) after.parentNode.insertBefore(sec, after.nextSibling);
    else if (foot && foot.parentNode) foot.parentNode.insertBefore(sec, foot);
    else document.body.appendChild(sec);
    if (lists && !games) sec.style.paddingTop = '22px';
  }
  if (!GAME) place();
  function say(t, err) { $msg.textContent = t || ''; $msg.classList.toggle('err', !!err); }

  // ---------------- State ----------------
  // g: 'all' or a game folder. b: the board (its stat key, 's' for hours, or for Slipstream 'laps' (every track), 'rec3', 'rec5'… or 'lap'),
  // '' for the game's first board that has anyone on it. t: the Slipstream track.
  var view = { g: 'all', b: 's', t: '' }, lastPlayers = { g: 'all', b: 's', t: '' };
  var VIEW_KEY = GAME ? 'lb:view:' + GAME : 'lb:view';
  try {
    var sv = JSON.parse(ls(VIEW_KEY) || 'null');
    if (sv && (sv.g === 'all' || BY[sv.g] || tabOf(sv.g))) view = { g: sv.g, b: typeof sv.b === 'string' ? sv.b.slice(0, 40) : 's', t: typeof sv.t === 'string' && TRACKS[sv.t] ? sv.t : '' };
    // The player board open before the Aisles tab, so pressing Players goes back to it.
    var pv = sv && sv.p;
    if (pv && (pv.g === 'all' || BY[pv.g])) lastPlayers = { g: pv.g, b: typeof pv.b === 'string' ? pv.b.slice(0, 40) : 's', t: typeof pv.t === 'string' && TRACKS[pv.t] ? pv.t : '' };
  } catch (e) {}
  // a board remembered from before its game was archived: back to Miles (the game's own page still opens its own)
  if (BY[view.g] && BY[view.g].gone && view.g !== GAME) view = { g: 'all', b: 's', t: '' };
  if (BY[lastPlayers.g] && BY[lastPlayers.g].gone && lastPlayers.g !== GAME) lastPlayers = { g: 'all', b: 's', t: '' };
  if (GAME && BY[GAME] && view.g !== GAME) view = { g: GAME, b: '', t: '' };
  $sel.value = view.g;
  view.span = ls('lb:span') === 'all' ? 'all' : 'week';   // This week unless this browser picked All time
  view.mode = 'r';                                        // Ranked on every visit: the boards that count
  var people = null, myUid = '', loading = false, lastLoad = 0;
  // The rows the current board is drawn from: people itself, or its Unranked or Total copies (made once per read).
  var shown = [], modes = { src: null };
  function peopleFor(mode) {
    if (!people || (mode !== 'u' && mode !== 't')) return people;
    if (modes.src !== people) modes = { src: people };
    return modes[mode] || (modes[mode] = modeRows(people, mode));
  }
  // everyone: the entries before collapse (for tops). FRESH: how long a read that miles.js asked for early stands in for
  // the section's own first read.
  var everyone = null, pushing = false, FRESH = 5 * 60000;
  // Tell miles.js who is first on the Miles board, from the rows just read (see tops).
  function pushTops() {
    var M = window.BackRoomMiles; if (!M || !M.setTops || !people) return;
    pushing = true; try { M.setTops(tops(people, everyone)); } catch (e) {} pushing = false;
  }
  // The nodes as read -> people: each one checked, then one row per person.
  function take(val, now) {
    var out = [], keys = Object.keys(val);
    // MAX_NODES counts players shown, not nodes read: stale nodes (which pile up, as nothing removes them) cost one
    // comparison each in parse and mustn't crowd out current players further down the list.
    // av: the player's edited avatar as a code; avatar.js checks it and draws their own avatar if it's anything else.
    var BA = window.BackRoomAvatar && window.BackRoomAvatar.learn ? window.BackRoomAvatar : null;
    for (var i = 0; i < keys.length && out.length < MAX_NODES; i++) {
      var p = null; try { p = parse(keys[i], val[keys[i]], now); } catch (e) {} if (!p) continue;
      out.push(p);
      if (BA && typeof val[keys[i]].av === 'string') { try { BA.learn(keys[i], val[keys[i]].av); } catch (e) {} }
      // nt: the colour of their name tile, checked by avatar.js the same way (row() paints it).
      if (BA && BA.learnTile && typeof val[keys[i]].nt === 'string') { try { BA.learnTile(keys[i], val[keys[i]].nt); } catch (e) {} }
      // bp: which of their badges they picked to show; miles.js checks it, and only ever shows badges they hold.
      if (typeof val[keys[i]].bp === 'string' && window.BackRoomMiles && BackRoomMiles.learnPick) { try { BackRoomMiles.learnPick(keys[i], val[keys[i]].bp); } catch (e) {} }
    }
    people = collapse(out); everyone = out; lastLoad = Date.now();
    pushTops();
    seasonCheck();
    try { document.dispatchEvent(new CustomEvent('backroom:boards')); } catch (e) {}   // aisles.js: merged accounts, Aisle boards
  }

  function waitParty() {
    return new Promise(function (res) {
      var n = 0;
      (function t() { if (window.Party && window.Party.boot) return res(window.Party); if (++n > 150) return res(null); setTimeout(t, 100); })();
    });
  }
  function timeout(p, ms) { var t; return Promise.race([p, new Promise(function (_, rej) { t = setTimeout(function () { rej(new Error('timeout')); }, ms); })]).finally(function () { clearTimeout(t); }); }

  // Everyone's nodes in one go are the site's biggest download, and it grows with every player. So the last one is kept on
  // the device (Cache Storage 'lb-nodes', without the boxes only the admin page can open) and stands in for FRESH on every
  // page: the hub, the phone page and each game's own panel. The player's own node is always read again, so a new best
  // shows at once. Refresh (force) always downloads. Gives { t: when it was downloaded, v: the nodes }.
  var COPY = 'lb-nodes', COPY_KEY = '/__lb-nodes';
  async function nodes(db, uids, force) {
    var c = null, now = Date.now();
    if (!force) try {
      c = await (await (await caches.open(COPY)).match(COPY_KEY)).json();
      if (!(c.t <= now && now - c.t < FRESH && c.v && typeof c.v === 'object')) c = null;
    } catch (e) { c = null; }   // nothing kept, or no Cache Storage here
    if (c) {
      await Promise.all(uids.map(function (u) {
        return db.ref(PATH + '/' + u).once('value').then(function (s) { var v = s.val(); if (v) c.v[u] = v; else delete c.v[u]; });
      }));
      return c;
    }
    c = { t: now, v: (await db.ref(PATH).once('value')).val() || {} };
    keep(c);
    return c;
  }
  async function keep(c) {
    try {
      var out = {};
      Object.keys(c.v).forEach(function (u) { var n = c.v[u]; if (n && typeof n === 'object') { n = Object.assign({}, n); delete n.ge; delete n.ac; } out[u] = n; });
      await (await caches.open(COPY)).put(COPY_KEY, new Response(JSON.stringify({ t: c.t, v: out })));
    } catch (e) {}
  }

  async function load(force) {
    if (loading || Date.now() - lastLoad < 8000) return;
    loading = true; $refresh.disabled = true; say(people ? 'Refreshing…' : 'Loading the leaderboards…');
    try {
      var P, b;
      if (GAME) {
        // in a game page: the connection stats.js already has (the game's own sign-in, or its own)
        var c = window.BackRoomStats && BackRoomStats.conn ? await timeout(BackRoomStats.conn(), 25000) : null;
        if (!c) throw new Error('timeout');
        P = { now: c.now }; b = { uid: c.uid(), db: c.db };
      } else {
        P = await waitParty();
        if (!P) throw new Error('The leaderboards need the Party panel, which didn’t load. Reload the page to try again.');
        b = await P.boot();
      }
      myUid = b.uid;
      var mine = [myUid, ls('lbs:uid')].filter(function (u, i, a) { return typeof u === 'string' && /^[\w-]{1,128}$/.test(u) && a.indexOf(u) === i; });
      var got = (await timeout(Promise.all([nodes(b.db, mine, force), readResets(b.db)]), 15000))[0];
      await vouch(got.v);
      take(got.v, P.now ? P.now() : Date.now());
      lastLoad = got.t;
      say('');
    } catch (e) {
      say(e && e.message && e.message !== 'timeout' && !/network-request-failed/.test(e.code || e.message) ? e.message : 'Couldn’t reach the leaderboards. If you’re on a school or work network it may be blocking the game database.', true);
    } finally {
      loading = false; $refresh.disabled = false; draw();
    }
  }
  function isMe(uid) { return uid === myUid || uid === ls('lbs:uid'); }
  // miles.js, when a tier badge is drawn somewhere on the page and it has no recent answer for who is first: read the
  // boards now (the same read as the section's own), or hand over the answer again if they were read a moment ago.
  // aisles.js: the checked, merged rows (people) and every entry before merging (all), for the Aisle boards and page.
  window.BackRoomBoards.data = function () { return people ? { people: people, all: everyone, me: myUid } : null; };
  document.addEventListener('backroom:aisles', function () { if (AISLE[view.g]) draw(); });
  document.addEventListener('backroom:schools', function () { if (SCHOOLB[view.g]) draw(); });
  window.BackRoomBoards.readTops = function () { if (people && Date.now() - lastLoad < FRESH) pushTops(); else load(); };

  // ---------------- Drawing ----------------
  function bid(b) { return b.id || b.k; }
  function chip(b) {
    var c = el('button', '', b.chip || b.l); c.type = 'button'; c.title = b.l;
    c.setAttribute('data-b', bid(b)); c.setAttribute('aria-pressed', String(bid(b) === view.b));
    return c;
  }
  // The track menu: tracks with times first (most drivers first, with the count), then the rest.
  var trkSig = '';
  function fillTracks() {
    var ts = trackStats(shown), sig = JSON.stringify(ts.count);
    // The first pick is the track most people have a time on, so it waits for the data (before that, the first track
    // in the list would be chosen and kept, even once the boards had loaded).
    if (!TRACKS[view.t] && people) view.t = ts.order[0];
    if (sig !== trkSig) {
      trkSig = sig; $trk.textContent = '';
      var withT = el('optgroup'), without = el('optgroup');
      withT.label = 'Tracks with times'; without.label = people ? 'No times yet this season' : 'Tracks';
      ts.order.forEach(function (id) {
        var n = ts.count[id] || 0;
        (n ? withT : without).append(new Option(TRACKS[id][0] + (n ? ' · ' + n + (n === 1 ? ' driver' : ' drivers') : ''), id));
      });
      if (withT.children.length) $trk.append(withT);
      if (without.children.length) $trk.append(without);
    }
    $trk.value = view.t;
  }
  // Someone is on this board.
  function filled(b) { return !!b.all || shown.some(function (p) { var o = p.g[view.g]; return o && o[b.k] > 0; }); }
  function row(r) {
    var li = el('li', 'lbd-r' + (isMe(r.p.uid) ? ' me' : ''));
    var who = el('span', 'lbd-who'), nm = el('span', 'lbd-nm');
    nm.append(r.p.n + ' ', el('small', '', '· ' + r.p.seat)); nm.setAttribute('data-aisle-u', r.p.uid);   // aisles.js puts the Aisle tag in front
    if (isMe(r.p.uid)) nm.append(el('b', 'lbd-you', 'You'));
    who.append(nm);
    // The status tier (miles.js) from this same checked node, then "Most: <game>" on the Miles board.
    var ex = el('span', 'lbd-ex'), badge = null;
    if (window.BackRoomMiles) { try { badge = BackRoomMiles.badge(BackRoomMiles.of(r.p.base || r.p)); } catch (e) { badge = null; } }   // (always from the ranked row)
    if (badge) ex.append(badge);
    if (r.extra) ex.append(r.extra);
    if (badge || r.extra) who.append(ex);
    li.append(el('span', 'lbd-rk', String(r.rank)));
    if (window.BackRoomAvatar) { try { li.append(BackRoomAvatar.el(r.p.uid, 30)); li.classList.add('av'); } catch (e) {} }
    li.append(who, el('span', 'lbd-v', r.fmt));
    // The row takes the colour of the player's name tile (avatar.js), if they chose one.
    if (window.BackRoomAvatar && BackRoomAvatar.paint) { try { BackRoomAvatar.paint(li, r.p.uid); } catch (e) {} }
    return li;
  }
  function trackRow(r) {
    var me = r.p && isMe(r.p.uid);
    var li = el('li', 'lbd-r trk' + (me ? ' me' : '') + (r.p ? '' : ' none'));
    li.setAttribute('data-t', r.t); li.title = (isEs() ? 'Ver ' : 'Show ') + r.name;
    var who = el('span', 'lbd-who'), nm = el('span', 'lbd-nm', r.name);
    who.append(nm);
    if (r.p) {
      var ex = el('span', 'lbd-ex'); ex.append(r.p.n + ' ', el('small', '', '· ' + r.p.seat));
      if (me) ex.append(el('b', 'lbd-you', 'You'));
      ex.append(' · ' + r.n + (r.n === 1 ? ' driver' : ' drivers'));
      who.append(ex);
    }
    li.append(who, el('span', 'lbd-v', r.p ? fmtTime(r.v, true) : 'no times yet'));
    return li;
  }
  // picked: a board was chosen on this page by hand, so an empty one is left alone; a remembered or default board with
  // nobody on it gives way to the game's first board that has someone.
  var picked = false;
  function draw() {
    $chips.textContent = '';
    $list.classList.remove('ais-lb');
    var tab = tabOf(view.g), onAisles = tab === 'aisles';
    if (!GAME) {
      lbl.hidden = !!tab; $abd.hidden = !onAisles;
      Array.prototype.forEach.call($tabs.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-tab') === (tab || 'players'))); });
      Array.prototype.forEach.call($abd.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-a') === view.g)); });
    }
    if (onAisles) {   // an Aisle board: aisles.js fills the heading, list, note and message
      tlbl.hidden = $span.hidden = $rule.hidden = $season.hidden = $ace.hidden = $mode.hidden = $modeNote.hidden = true; $list.textContent = ''; $spanNote.hidden = true;
      if (window.BackRoomAisles && BackRoomAisles.board) BackRoomAisles.board({ g: view.g, list: $list, h: $h, chips: $chips, note: $spanNote, say: say });
      else { $h.textContent = AISLE[view.g]; say('Loading the Aisles…'); }
      return;
    }
    if (tab === 'schools') {   // the School board: school.js fills the heading, list, note and message
      tlbl.hidden = $span.hidden = $rule.hidden = $season.hidden = $ace.hidden = $mode.hidden = $modeNote.hidden = true; $list.textContent = ''; $spanNote.hidden = true;
      if (window.BackRoomSchool && BackRoomSchool.board) BackRoomSchool.board({ g: view.g, list: $list, h: $h, chips: $chips, note: $spanNote, say: say });
      else { $h.textContent = SCHOOLB[view.g]; say('Loading the schools…'); }
      return;
    }
    var slip = view.g !== 'all' && BY[view.g].laps;
    // The rows this board is drawn from: a game's boards follow the Ranked | Unranked | Total filter (play time is the
    // same in all three); Miles is always the ranked rows.
    var md = view.g === 'all' ? 'r' : view.mode;
    shown = peopleFor(md) || [];
    tlbl.hidden = !slip;
    if (slip) fillTracks();
    var boards = view.g === 'all' ? [] : boardsFor(view.g, shown, view.t);
    var st = null;
    for (var i = 0; i < boards.length; i++) if (bid(boards[i]) === view.b) st = boards[i];
    if (st && people && !picked && st.k !== 's' && !filled(st)) st = null;
    // No board picked yet (a game was just chosen, or the remembered one is empty): the first one with anyone on it
    // (Slipstream: every track's fastest lap), else the first after Hours.
    if (view.g !== 'all' && !st) {
      if (!people) st = boards[1] || boards[0];
      else { st = boards.slice(1).filter(filled)[0] || boards[1] || boards[0]; view.b = bid(st); }
    }
    boards.forEach(function (b) { $chips.append(chip(b)); });
    view.st = st && st.k !== 's' ? st : null;
    $rule.hidden = !(view.st && (view.st.laps || view.st.cleanB || view.st.id === 'lap'));
    $rule.textContent = view.st && view.st.cleanB ? 'Clean times: no corner was cut on ' + (view.st.laps ? 'any lap of the race.' : 'the lap.') : view.st && view.st.laps ? 'Race times include any track-cut penalties (+2.5 s each).' : 'Every lap counts, corner cuts included. Clean lap has the times with no cut.';
    $season.hidden = !(slip && view.st && (view.st.all || view.st.track));   // the lap and record boards, not Hours or Elo
    // Shell Crackers' Kills (all time) board: the same line for Top Cracker (cracker), which that board decides.
    var crackB = view.g === 'shell-crackers' && view.st && view.st.k === 'kills';
    // A game's main board (topBoards): who holds that game's mini badge, the same kind of line.
    var topB = !crackB && $season.hidden && view.st ? topBoards().filter(function (b) { return b.d === view.g && b.boards.some(function (f) { return f.st.k === view.st.k; }); })[0] : null;
    // The filter shows on score boards only (not Miles or a game's play time, which no mode changes).
    var scores = !!view.st;
    $mode.hidden = !scores; $modeNote.hidden = !scores;
    if (!scores) md = 'r';
    [].forEach.call($mode.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-m') === md)); });
    $modeNote.textContent = md === 'u' ? 'Unranked: scores from play with a game’s switch on Unranked, counted since December 2026. Elo is never unranked.'
      : md === 't' ? 'Total: ranked and unranked play together. Counts are added up and bests take the better of the two.'
      : 'Ranked: scores from ranked play. Badges and titles go by these boards.';
    // (the badge lines below are decided by the ranked boards, so they only show there)
    $ace.hidden = ($season.hidden && !crackB && !topB) || !people || md !== 'r';
    if (!$ace.hidden) {
      $ace.textContent = '';
      if (crackB) $ace.append(el('b', '', 'Top Cracker: '), crackerLine(cracker(people, everyone), isMe));
      else if (topB) { $ace.append(el('b', '', 'Top player in ' + topB.name + ':')); var capd = cappedTops(people, everyone); gameTopLine(capd.list.filter(function (t) { return t.b === topB; })[0] || gameTops(people, everyone, topB)[0], isMe, view.st, capd).forEach(function (x) { $ace.append(' ', el('span', '', x)); }); }
      else $ace.append(el('b', '', 'Slipstream ace: '), aceLine(ace(people, everyone), isMe));
    }
    var miles = view.g === 'all', spans = miles || !view.st, wk = spans && view.span === 'week';
    $span.hidden = !spans;
    [].forEach.call($span.children, function (b) { b.setAttribute('aria-pressed', String(b.getAttribute('data-s') === view.span)); });
    $spanNote.hidden = !spans;
    $spanNote.textContent = !spans ? '' : miles
      ? (wk ? 'This week counts miles from play time since Monday. Wins and bests count in All time.'
        : 'All time: miles from time spent playing plus points for wins and bests, the same miles as each player’s status tier.')
      : (wk ? 'This week counts miles from play time in this game since Monday.' : 'All time: miles from time spent playing this game.');
    if (!$spanNote.textContent) $spanNote.hidden = true;
    var end = spans ? (wk ? ' · this week' : ' · all time') : md === 'u' ? ' · unranked' : md === 't' ? ' · ranked + unranked' : '';
    if (miles) $h.textContent = 'Miles · all games' + end;
    else {   // Each part is its own piece of text, so lang.js can translate the board's name and the ending and leave the game's name alone.
      var gn = el('span', '', BY[view.g].n); if (view.g !== 'daily') gn.setAttribute('data-noi18n', ''); // Daily Puzzles is a plain name with its own Spanish
      $h.replaceChildren(gn, document.createTextNode(' · '), document.createTextNode(st.l), document.createTextNode(end));
    }
    $list.textContent = '';
    if (!people) return;
    if (view.st && view.st.all) {
      var trs = trackRows(shown), have = trs.filter(function (r) { return r.p; }).length;
      trs.forEach(function (r) { $list.append(trackRow(r)); });
      say(have ? 'Fastest lap on ' + have + ' of ' + trs.length + ' tracks so far this season. Pick a track for its full board.' : 'No lap times on any track yet this season. Race to set the first.');
      return;
    }
    var list = rows(view, shown), hours = !view.st;
    list.forEach(function (r) {
      if (miles) r.fmt = fmtN(r.v) + ' mi';
      // A game's play-time board: its seconds as miles (miles.js's HOUR an hour), in the same order. Players never see hours.
      else r.fmt = hours ? fmtN(Math.floor(r.v / 3600 * ((window.BackRoomMiles && BackRoomMiles.HOUR) || 100))) + ' mi' : fmt(view.st, r.v);
    });
    var mine = -1; for (var j = 0; j < list.length; j++) if (isMe(list[j].p.uid)) { mine = j; break; }
    list.slice(0, TOP).forEach(function (r) { $list.append(row(r)); });
    if (mine >= TOP) { var gap = el('li', 'lbd-gap', '···'); gap.setAttribute('aria-hidden', 'true'); $list.append(gap, row(list[mine])); }
    if (!list.length) say(miles ? (wk ? 'Nobody has played this week yet. Play any game for a minute to get on it.' : 'Nobody’s on the board yet. Play any game for a minute to get on it.')
      : wk ? 'Nobody has played ' + BY[view.g].n + ' this week yet. Pick All time to see everyone.'
      : md === 'u' && view.st && view.st.f === 'elo' ? 'Elo only moves in ranked matches, so it has no unranked board.'
      : md === 'u' ? 'Nobody has an unranked score here yet. Set the game to Unranked and play to be the first.'
      : view.st && view.st.cleanB ? 'No clean ' + (view.st.laps ? view.st.laps + '-lap race' : 'lap') + ' at ' + view.st.track + ' yet this season. Drive one without cutting a corner to set it.'
      : view.st && view.st.laps ? 'No course record at ' + view.st.track + ' over ' + view.st.laps + (view.st.laps === 1 ? ' lap' : ' laps') + ' yet this season. Finish a race of that length there to set one.'
      : view.st && view.st.track ? 'No lap times at ' + view.st.track + ' yet this season. Race there to set one.'
      : 'Nobody has a score here yet. Play ' + BY[view.g].n + ' to be the first.');
    else if (mine < 0 && myUid) say(list.length + (list.length === 1 ? ' player' : ' players') + '. You’re not on this board yet.');
    else say(list.length + (list.length === 1 ? ' player' : ' players') + (mine >= 0 ? '. You’re #' + list[mine].rank + '.' : '.'));
  }
  function save() {
    if (!tabOf(view.g)) lastPlayers = { g: view.g, b: view.b, t: view.t || '' };
    ls(VIEW_KEY, JSON.stringify({ g: view.g, b: view.b, t: view.t || '', p: lastPlayers }));
  }
  // Players | Aisles | Schools, and Aisle Miles | Aisle Elo.
  $tabs.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-tab]'); if (!b) return;
    var to = b.getAttribute('data-tab'); if (to === 'players') to = '';
    if (to === tabOf(view.g)) return;
    save();
    if (to === 'aisles') { view.g = ls('lb:aisle') === 'aisle-elo' ? 'aisle-elo' : 'aisle-miles'; view.b = ''; view.t = ''; }
    else if (to === 'schools') { view.g = 'school-miles'; view.b = ''; view.t = ''; }
    else { view.g = lastPlayers.g; view.b = lastPlayers.b; view.t = lastPlayers.t; $sel.value = view.g; picked = false; }
    save(); draw();
  });
  $abd.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-a]'); if (!b || !AISLE[b.getAttribute('data-a')]) return;
    view.g = b.getAttribute('data-a'); ls('lb:aisle', view.g); save(); draw();
  });

  $sel.addEventListener('change', function () { view.g = $sel.value === 'all' || BY[$sel.value] || AISLE[$sel.value] ? $sel.value : 'all'; view.b = view.g === 'all' ? 's' : ''; save(); draw(); if (!people) load(); });
  $trk.addEventListener('change', function () { if (TRACKS[$trk.value]) { view.t = $trk.value; if (view.b === 'laps') view.b = 'lap'; picked = true; save(); draw(); } });
  $span.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-s]'); if (!b) return;
    view.span = b.getAttribute('data-s') === 'all' ? 'all' : 'week'; ls('lb:span', view.span); draw();
  });
  $mode.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-m]'); if (!b) return;
    var m = b.getAttribute('data-m'); view.mode = m === 'u' || m === 't' ? m : 'r';
    picked = true;                                         // stay on this board, even where the new mode has nobody on it
    draw();
  });
  $chips.addEventListener('click', function (e) {
    var b = e.target.closest('button[data-b]'); if (!b) return;
    view.b = b.getAttribute('data-b'); picked = true; save(); draw();
  });
  // A track on the every-track board opens that track's fastest-lap board.
  $list.addEventListener('click', function (e) {
    var li = e.target.closest('li[data-t]'); if (!li || !TRACKS[li.getAttribute('data-t')]) return;
    view.t = li.getAttribute('data-t'); view.b = 'lap'; picked = true; save(); draw();
  });
  $refresh.addEventListener('click', function () { lastLoad = 0; load(true); });
  // avatar.js and miles.js may load after the boards were drawn (the home page loads them alongside this file).
  document.addEventListener('backroom:avatar', function () { if (people) draw(); });
  // A change of language: the mini-badge line names boards inside a sentence, so it is drawn again in the new language.
  document.addEventListener('backroom:lang', function () { if (people) draw(); });   // the values and the top-player lines are written in the page's language
  // The same event with detail.tops says who is first changed (the "#1" tags): redraw, unless it is our own answer.
  document.addEventListener('backroom:miles', function (e) {
    if (!people || !e.detail || e.detail.uid || pushing) return;
    if (!e.detail.tops) pushTops();   // miles.js has just arrived: all-time miles now include wins and bests
    draw();
  });

  // A rename (ours, or someone's Online name changing): rename their row now rather than at the next read.
  var nameT = 0;
  document.addEventListener('backroom:name', function (e) {
    var d = e.detail; if (!people || !d || typeof d.uid !== 'string' || !d.uid) return;
    var n = mask(cleanName(d.n)) || 'Player', hit = false;
    people.forEach(function (p) { if ((p.uid === d.uid || (d.mine && isMe(p.uid))) && p.n !== n) { p.n = n; hit = true; } });
    if (hit) { clearTimeout(nameT); nameT = setTimeout(draw, 50); }
  });

  // Read nothing until the section is near the screen.
  if (GAME) { draw(); window.BackRoomBoards.open = openModal; window.BackRoomBoards.close = closeModal; }
  else { draw(); say('The boards load when you scroll down to them.'); }
  if (GAME) { /* read when the panel opens */ }
  else if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      if (es.some(function (x) { return x.isIntersecting; })) { io.disconnect(); if (!people || Date.now() - lastLoad > FRESH) load(); }
    }, { rootMargin: '200px 0px' });
    io.observe(sec);
  } else load();
  // A badge was drawn before this file had loaded (the home page loads the scripts in any order): miles.js asks now.
  try { if (window.BackRoomMiles && BackRoomMiles.needTops) BackRoomMiles.needTops(); } catch (e) {}

  // Test hook for the automated checks; harmless in normal play.
  if (navigator.webdriver) window.__lb = { get people() { return people; }, peopleFor: peopleFor, modeRows: modeRows, $mode: $mode, $modeNote: $modeNote, get view() { return view; }, get myUid() { return myUid; }, parse: parse, collapse: collapse, rows: rows, milesOf: milesOf, $span: $span, trackRows: trackRows, boardsFor: boardsFor, fmt: fmt, BY: BY, load: function () { lastLoad = 0; return load(); }, draw: draw, set top(n) { TOP = n; }, setResets: function (r) { RESETS = r || {}; }, PATH: PATH, EPOCH: EPOCH,
    feed: function (val, now) { take(val || {}, now || Date.now()); say(''); draw(); }, tops: tops, ace: ace, aceLine: aceLine, cracker: cracker, crackerLine: crackerLine, gameTops: gameTops, gameTopLine: gameTopLine, capTops: capTops, topBoards: topBoards, $ace: $ace, get lastLoad() { return lastLoad; }, set lastLoad(t) { lastLoad = t; } };
})();
