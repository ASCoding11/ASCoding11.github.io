/*
 * Wet Paint: the job (WP.heist): the rules of a round, for either side.
 *
 * THE THIEF has a list of three pictures, from three different rooms, picked anew each round. For each one:
 *   1. SKETCH it: stand in front and hold the action key (F or Space; a button on a phone) for SKETCH seconds.
 *   2. PAINT the copy, anywhere, at the easel (js/paint.js). It is best done where no guard comes by: the round goes on meanwhile.
 *   3. SWAP it: hold the key at the picture for SWAP seconds, with nobody else looking. The fake is still wet: how long it
 *      holds depends on how good it is (js/fake.js). When it runs, whoever sees it raises the alarm.
 *   4. GET IT OUT: the original goes in a tube on your back; the front steps and the loading yard are the ways out.
 * w.step: 0 to 3 is how many of these are done; 4: out of the building.
 *
 * THREE ARRESTS. The guards have three between them, and every one counts, right or wrong. Take the wrong person and
 * everybody nearby runs (crowd.panic). When a thief is caught, what is on their back goes back on the wall and they are
 * locked in the Security Office, until they pick the lock. The third arrest ends it, with the thief caught for good: the
 * guards never spend it on a visitor. The cell is in the middle of the staff rooms, so
 * whoever picks the lock has SLIP seconds to walk out: until then, or until they reach the public rooms, being there and
 * being known is no reason to stop them (hands on a picture, painting and running still are).
 *
 * THE COMPUTER'S GUARDS see SIGHT metres, in front of them, and not through walls or tall furniture. What they mind: hands
 * on a picture, somebody painting or drawing, running, and strangers in the staff rooms. Each minds a little more every
 * moment (g.sus, 0 to 1) and forgets again: past WONDER they stop and come over for a look, at 1 they give chase. Lose them
 * and they hurry to where they last saw you and go after your doubles, one of whom they may well arrest. Meanwhile (and,
 * more gently, ever after an alarm) your face alone is enough, unless you are IN THE CROWD: walking or standing close to
 * two or more visitors. mode: 'round' (on js/crowd.js's timetable), 'look', 'chase', 'search', 'nab'.
 *
 * THE GUARD'S SIDE: the player is the guard, two of the computer's thieves are among the visitors (js/rogues.js), after the
 * same three pictures. Hold the action key close to somebody to arrest them. Win by catching both before the museum shuts. What the player knows about each thief is a file of up to three clues (js/clues.js), on the screen under the card.
 *
 * THE TWIST (js/twists.js): after a player's first two rounds, one thing about the museum is different in each, told on the card and as the round starts.
 *
 * ONLINE (js/online.js) the same steps are played by people on both sides: job.join(r) starts such a round with r, its side of
 * things (`net` in here; null in a round for one). There are no computer guards or thieves then, everything that counts goes through r (r.did(),
 * r.arrest()), and what comes back, from anybody, is put into job.wanted by js/online.js. Everything else here runs in this browser only. Stored: the best time for all three, localStorage 'wetpaint:best' (seconds), the guard's quickest
 * case, 'wetpaint:best-guard', and the side last played, 'wetpaint:side'.
 *
 *   var job = WP.heist(o)      js/museum.js hands over the player, the crowd, the scene and a few functions
 *   job.step(dt)               after the crowd has moved
 *   job.pose                   null, or { anim, yaw }: what the player is doing instead of walking (and they cannot walk meanwhile)
 *   job.gear                   { tube, pad, easel }: what the player has on them (js/gear.js)
 *   job.pen                    null, or [x0, z0, x1, z1]: locked in, no further than this
 *   job.card                   true while the list or the result covers the screen: no controls
 *   job.marks(g, X, Z, r)      draw the works and the ways out on a map (X and Z turn metres into its pixels)
 *   job.faked(p)               is that picture ours?
 */
(function () {
  'use strict';
  if (window.WP_LOCKED) return;
  var WP = window.WP, T = THREE, MAP = WP.MAP, ART = WP.ART, Fake = WP.Fake, L = window.BackRoomLang, PI = Math.PI;
  var SKETCH = 1.6, SWAP = 2.5, RUNS = 45, SIGHT = 8.5, WONDER = 0.4, CHASE = 3.08, MELT = 1.4, FACES = 1.1, HURRY = 2.31, HEAT = 11, LOCK = 4, GRAB = 0.55, ARRESTS = 3, SLIP = 5, CLOSE_BY = 8.5, BESIDE = 0.6, POOR = 0.8, CHECK = 14;      // BESIDE: a guard who is right beside you takes this much longer to start, for every metre nearer than 4.5
  // the four levels of each side; winning one opens the next. short: guards off duty (of the 7 in
  // js/museum.js); dry: how long fakes last, times the usual (they have to run now and then, or a good likeness is worth nothing); far: pictures a long way apart; shuts: seconds until
  // the museum closes; sight: how far guards see; doors: guards stop at the way out, and do not follow outside; tip: least seconds between radio calls; on the guard's side also gap: seconds with nothing to act on before somebody has something to say; more: seconds between clues otherwise; notice: seconds a picture's alarm rings before it is swapped; renew: a lost room is called in again; run, wind, nerves: how fast and how long thieves run, and seconds between looks over the shoulder; shy: some visitors look over theirs, too; quick: how long the thieves take over things; mix: how many pots of a copy have to be mixed, and how far apart the shades are (js/paint.js); for a thief, mild: running alone never starts a chase, the guard only comes over; hear: how far off guards hear somebody run (noisy()); for one who is chased, start: the guard's moment of surprise; reel: how long one stands there after you tore loose, once a chase; hold: how long a door you shut stays shut; slips: how often one of their copies has a colour wrong
  var LEVELS = {
    thief: [{ name: 'Quiet morning', what: 'One guard is off sick.', short: 4, mild: true, doors: true, start: 1.3, hold: 7, reel: 2 }, { name: 'Busy afternoon', what: 'Guards hear you run, and paint runs sooner.', short: 3, hear: 6.5, dry: 0.8, doors: true, mix: { n: 1, step: 14 }, start: 1.2, hold: 6, reel: 1.8 },
      { name: 'Early closing', what: 'Paintings far apart, runny paint, 8 minutes.', far: true, shuts: 480, short: 1, hear: 6.5, dry: 0.6, mix: { n: 2, step: 12 }, start: 1.1, hold: 5, reel: 1.6 }, { name: 'Sharp eyes', what: 'Guards everywhere, runny paint, 7 minutes.', far: true, shuts: 420, sight: 10, hear: 7, dry: 0.5, mix: { n: 2, step: 10 }, start: 1, hold: 4, reel: 1.4 }],
    guard: [{ name: 'Quiet morning', what: 'One thief. A ! marks them when you see them at it.', show: true, thieves: 1, fumble: 1.6, tip: 35, slips: 0.35, shuts: 480, gap: 8, more: 25, notice: 6, renew: true, run: 3.41, wind: 16, nerves: 4 }, { name: 'Busy afternoon', what: 'Two thieves. A ! still marks them. Fewer radio calls.', show: true, tip: 80, quick: 0.4, wet: 22, shuts: 480, gap: 8, more: 45, notice: 4, renew: true, run: 3.74, wind: 24, nerves: 9, shy: 0.24 },
      { name: 'Radio silence', what: 'No ! marks and no radio. Visitors forget sooner.', tip: 1e9, quick: 1, wet: 40, recall: 45, shuts: 480, gap: 8, more: 25, notice: 3, run: 3.52, wind: 18, nerves: 4, shy: 0.24 }, { name: 'Old hands', what: 'No radio, and a new disguise after every picture.', tip: 1e9, quick: 0.25, wet: 10, recall: 35, disguise: true, shuts: 480, gap: 8, more: 40, notice: 2, run: 3.63, wind: 20, nerves: 6, shy: 0.24 }]
  };
  // THE COLLECTOR: once the last level is won, each round of it comes with somebody's wish. Nothing to win but the count ('favours' in 'wetpaint:levels', optional)
  var WISHES = [{ id: 'fine', what: 'every copy 90% or better' }, { id: 'quiet', what: 'no fake may be noticed' }, { id: 'calm', what: 'never run' }, { id: 'unseen', what: 'no guard may chase you' }, { id: 'quick', what: 'be out in 4 minutes' }],
    ORDERS = [{ id: 'sure', what: 'arrest nobody by mistake' }, { id: 'swift', what: 'both caught within 3 minutes' }, { id: 'whole', what: 'no picture may get out' }];      // what the director asks of a guard
  var $ = function (id) { return document.getElementById(id); };
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function wrap(a) { while (a > PI) a -= 2 * PI; while (a < -PI) a += 2 * PI; return a; }
  function lin(hex) { return new T.Color(hex).convertSRGBToLinear(); }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function say(e, text) { if (e.__said !== text) { e.__said = text; e.textContent = text; } }       // English in; lang.js puts it into Spanish
  function icon(name) { var s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), u = document.createElementNS('http://www.w3.org/2000/svg', 'use'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true'); u.setAttribute('href', '#i-' + name); s.appendChild(u); return s; }
  // 'wetpaint:levels': the best time on each level of each side (0: not won yet) and the level last picked. Anything damaged counts as not won
  function levels() {
    var o = {}, q = {}; try { q = JSON.parse(stored('wetpaint:levels')) || {}; } catch (e) {} o.kept = LEVELS.guard.map(function (_, i) { return Array.isArray(q.kept) && q.kept[i] === 1 ? 1 : 0; });      // kept: the guard's levels that ended at closing time with nothing stolen and one of the two caught: won, without a time
   
    ['thief', 'guard'].forEach(function (s) { var a = Array.isArray(q[s]) ? q[s] : [], old = parseFloat(stored(s === 'thief' ? 'wetpaint:best' : 'wetpaint:best-guard')); o[s] = LEVELS[s].map(function (_, i) { return typeof a[i] === 'number' && a[i] > 0 && isFinite(a[i]) ? a[i] : 0; }); o[s + 'Old'] = old > 0 && isFinite(old); o[s + 'At'] = typeof q[s + 'At'] === 'number' && LEVELS[s][q[s + 'At']] && unlocked(o, s, q[s + 'At']) ? q[s + 'At'] : 0; });
    var had = q.did && typeof q.did === 'object' ? q.did : {}; o.did = { t: some(had.t, WP.twist.ALL), g: some(had.g, WP.twist.ALL), w: some(had.w, WISHES.concat(ORDERS)) }; o.thiefRounds = typeof q.thiefRounds === 'number' && q.thiefRounds > 0 && isFinite(q.thiefRounds) ? Math.floor(q.thiefRounds) : 0;      // did: the twists won with as a thief and as a guard, and the wishes granted, by id
    o.favours = typeof q.favours === 'number' && q.favours > 0 && isFinite(q.favours) ? Math.floor(q.favours) : 0; o.guardRounds = typeof q.guardRounds === 'number' && q.guardRounds > 0 && isFinite(q.guardRounds) ? Math.floor(q.guardRounds) : 0; return o;      // rounds played alone as the guard, up to 9 (the ? of the first two)
  }
  function some(a, all) { return Array.isArray(a) ? all.map(function (q) { return q.id; }).filter(function (id) { return a.indexOf(id) >= 0; }) : []; }
  function unlocked(o, s, i) { return !i || o[s][i - 1] > 0 || (s === 'guard' && o.kept[i - 1] > 0) || o[s][i] > 0 || (i === 1 && o[s + 'Old']); }      // whoever had won before there were levels starts with two
  function stored(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) {} return null; }

  L.add({
    'The paint is running. Get out before somebody sees it!': 'La pintura chorrea. ¡Sal antes de que alguien lo vea!', 'A fake has been noticed! From now on guards who come close know your face.': '¡Descubrieron una copia! Desde ahora los guardias que se acerquen conocen tu cara.', 'They know your face: keep your distance, or stand with two visitors.': 'Conocen tu cara: mantén la distancia o quédate con dos visitantes.',
    'The director asks: {x}.': 'La directora pide: {x}.', 'The director is delighted.': 'La directora está encantada.', 'The director had asked: {x}.': 'La directora había pedido: {x}.', 'arrest nobody by mistake': 'no detener a nadie por error', 'both caught within 3 minutes': 'atrapar a los dos en 3 minutos', 'no picture may get out': 'que no salga ningún cuadro',
    'Today': 'Hoy', 'Round of the day': 'Ronda del día', 'The round of the day: the same for everybody.': 'La ronda del día: la misma para todos.', '{n} days in a row.': '{n} días seguidos.', 'Best today: {t}.': 'Mejor de hoy: {t}.', 'Best today': 'Mejor de hoy', '{n} of {m} done': '{n} de {m} hechos', 'win level 1 first': 'primero gana el nivel 1',
    'A collector asks: {x}.': 'Un coleccionista pide: {x}.', 'Wishes granted: {n}.': 'Deseos cumplidos: {n}.', 'The collector is delighted.': 'El coleccionista está encantado.', 'The collector had asked: {x}.': 'El coleccionista había pedido: {x}.', 'every copy 90% or better': 'cada copia, al 90% o más', 'no fake may be noticed': 'que nadie descubra una copia', 'never run': 'no correr nunca', 'no guard may chase you': 'que ningún guardia te persiga', 'be out in 4 minutes': 'salir en 4 minutos',
    'A painting was stolen before you started work!': '¡Robaron un cuadro antes de que empezaras!', 'This one was gone before you started. What hangs there is a wet fake: that is what to look for.': 'Este ya no estaba cuando empezaste. Lo que cuelga es una copia fresca: fíjate en eso.', 'Go and see what they left': 'Ve a ver qué dejó',
    'With friends': 'Con amigos', 'Thieves caught': 'Ladrones atrapados', 'Find the thief': 'Encuentra al ladrón', 'Find the thieves': 'Encuentra a los ladrones', 'A painting is gone!': '¡Falta un cuadro!', 'Stop whoever is carrying it out.': 'Detén a quien lo esté sacando.',
    'It is a fake!': '\u00a1Es una copia!', 'Nothing left to steal': 'No queda nada por robar', 'Your friends are carrying the rest out.': 'Tus amigos están sacando el resto.', 'A guard can see you': 'Un guardia te ve', 'Stop, and act like a visitor': 'Para y actúa como un visitante', 'Leave the room': 'Salir de la sala',
    'Thief': 'Ladrón', 'Guard': 'Guardia', 'Which side are you on?': '¿De qué lado estás?',
    'Steal these 3 paintings': 'Roba estos 3 cuadros', 'Swap each one for a fake you paint yourself. Act like a visitor.': 'Cambia cada uno por una copia que pintas tú. Actúa como un visitante.',
    'Protect these 3 paintings': 'Protege estos 3 cuadros', 'Two of the visitors are thieves. 3 arrests for both: one mistake at most.': 'Dos de los visitantes son ladrones. 3 arrestos para los dos: solo un error.',
    'Sketch': 'Dibuja', 'Paint': 'Pinta', 'Swap': 'Cambia', 'Escape': 'Escapa', 'Play': 'Jugar', 'Play again': 'Jugar otra vez', 'Other paintings': 'Otros cuadros', 'Same paintings': 'Los mismos cuadros', 'Just explore': 'Solo explorar', 'Change character': 'Cambiar personaje', 'Change uniform': 'Cambiar uniforme',
    'Stand at a painting and hold': 'Ponte ante un cuadro y mantén', 'Stand at a painting and hold the button': 'Ponte ante un cuadro y mantén el botón', 'Hang your fake when nobody is looking': 'Cuelga tu copia cuando nadie mire', 'Follow the arrows out of the museum': 'Sigue las flechas hasta la salida',
    'Listen': 'Escucha', 'Go to people with a speech bubble': 'Ve con quien tenga un globo', 'Careful': 'Cuidado', 'Who draws, paints or runs?': '¿Quién dibuja, pinta o corre?', 'Get close and hold': 'Acércate y mantén', 'Get close and hold the button': 'Acércate y mantén el botón', 'Only 3 arrests: see them do it first': 'Solo 3 arrestos: espera a ver algo raro',
    'Step {n} of 4': 'Paso {n} de 4', 'Go and sketch this': 'Ve a dibujar este', 'Hang your fake here': 'Cuelga tu copia aquí', 'Get out!': '¡Sal de aquí!', 'Follow the arrows to the front steps.': 'Sigue las flechas hasta la escalinata.',
    'Press F when no guard is near.': 'Pulsa F cuando no haya guardias cerca.', 'Tap the brush when no guard is near.': 'Toca el pincel cuando no haya guardias cerca.', 'You are locked in': 'Estás encerrado', 'Hold F at a cell door.': 'Mantén F ante una puerta de la celda.', 'Hold the button at a cell door.': 'Mantén el botón ante una puerta de la celda.',
    'Find the two thieves': 'Encuentra a los dos ladrones', 'Visitors never draw, paint, run or go into staff rooms.': 'Los visitantes nunca dibujan, pintan, corren ni entran en zonas del personal.', 'Thieves draw a picture first, and come back later to swap it.': 'Los ladrones primero dibujan un cuadro y luego vuelven a cambiarlo.', 'Stop that one!': '¡Detén a ese!', 'drawing': 'dibujando', 'painting': 'pintando', 'hands on a painting': 'manos en un cuadro', 'in a staff room': 'en zona del personal', 'running': 'corriendo', 'Somebody is stealing this!': '¡Alguien está robando este!', 'Not here: a guard can see you': 'Aquí no: te ve un guardia',
    'Sound on': 'Con sonido', 'Sound off': 'Sin sonido',
    'walk': 'caminar', 'run': 'correr', 'look': 'mirar', 'map and pause': 'mapa y pausa',
    'Watch for drawing, painting, hands on a picture, or running.': 'Fíjate en quien dibuje, pinte, toque un cuadro o corra.',
    'Sketch it': 'Dibújalo', 'Paint it': 'Píntalo', 'Swap it': 'Cámbialo', 'Get it out': 'Sácalo', 'Out': 'Afuera', 'Stolen': 'Robado', 'It’s a fake!': '¡Es una copia!',
    'Paint your copy': 'Pinta tu copia', 'Paint your copies': 'Pinta tus copias', 'Hold to sketch': 'Mantén para dibujar', 'Hold to swap in your fake': 'Mantén para poner tu copia', 'Somebody is looking at it': 'Alguien lo está mirando', 'Hold to leave with {n} of 3': 'Mantén para irte con {n} de 3', 'Hold to pick the lock': 'Mantén para forzar la cerradura', 'Hold to arrest: {n}': 'Mantén para arrestar: {n}', 'Hold to arrest': 'Mantén para arrestar',
    'They let you go': 'Te dejan ir', 'Back to the other visitors': 'Vuelve con los demás visitantes', 'A guard is watching you': 'Un guardia te está mirando', 'Run!': '¡Corre!', 'They are looking for you': 'Te están buscando', 'Hidden in the crowd': 'Escondido entre la gente',
    'No running in here': 'Aquí no se corre', 'Staff only': 'Solo personal', 'Hands off the pictures': 'No toques los cuadros', 'You can\u2019t paint in here': 'Aquí no se puede pintar', 'What are you drawing?': '¿Qué dibujas?', 'Step away from that door': 'Aléjate de esa puerta', 'They know your face': 'Conocen tu cara', 'Get out of sight': 'Que no te vean', 'Get through a door, or in among visitors': 'Pasa una puerta o métete entre la gente', 'Shut the door': 'Cierra la puerta', 'Shut the door behind you': 'Cierra la puerta al pasar', 'You tore loose! Keep running!': '¡Te soltaste! ¡Sigue corriendo!', 'That door will hold them for a moment.': 'Esa puerta los frena un momento.', 'Stay close to the visitors': 'Quédate cerca de los visitantes',
    'Sketched. Now paint it in a quiet corner.': 'Listo el dibujo. Ahora píntalo en un rincón tranquilo.', 'Sketched. On to the next one, or paint this one now.': 'Listo el dibujo. Ve por el siguiente o pinta este ahora.', 'That will do. Now swap it.': 'Con eso basta. Ahora cámbialo.', 'That will do. Now the next one.': 'Con eso basta. Ahora el siguiente.', 'Got it. The fake is wet: don’t hang about.': 'Listo. La copia está fresca: no te demores.', 'That’s all three. Get out!': 'Ya están las tres. ¡Sal de ahí!', 'One picture is out of the building.': 'Ya hay un cuadro afuera.', 'Two pictures are out of the building.': 'Ya hay dos cuadros afuera.', 'The paint is running': 'La pintura está chorreando', 'A fake has been noticed!': '¡Descubrieron una copia!',
    'Give up this round?': '¿Dejar esta ronda?',
    'You lost them': 'Los perdiste', 'They stop at the doors.': 'Se quedan en la puerta.', 'A guard is close': 'Hay un guardia cerca', 'Fold it away, or be quick': 'Guárdalo o date prisa', 'You got away!': '¡Te escapaste!', 'They arrested the wrong person!': '¡Arrestaron a la persona equivocada!', 'Locked in. Pick the lock.': 'Te encerraron. Fuerza la cerradura.', 'You are out. Nobody stops you on the way back.': 'Estás fuera. Nadie te para en el camino de vuelta.',
    'Got one. The other is still in here.': 'Uno menos. El otro sigue aquí.', 'That was a visitor! Many wear the same. See them do it first.': '¡Era un visitante! Muchos visten igual. Primero atrápalo en el acto.', 'That was a visitor! Plenty of them carry a tube.': '¡Era un visitante! Muchos llevan un tubo.', 'That was a visitor!': '¡Era un visitante!', 'A picture has left the building.': 'Un cuadro salió del edificio.', 'Radio: hands on a picture!': 'Radio: ¡alguien toca un cuadro!',
    'Check this room': 'Revisa esta sala',
    'Radio, {room}: someone is painting.': 'Radio, {room}: alguien está pintando.', 'Radio, {room}: someone is drawing.': 'Radio, {room}: alguien está dibujando.',
    'Level': 'Nivel', 'Level {n}': 'Nivel {n}', 'locked': 'bloqueado', 'best {t}': 'mejor {t}', 'not won yet': 'sin ganar', 'Level {n} is open.': 'Se abrió el nivel {n}.', 'Next level': 'Siguiente nivel', 'Shuts': 'Cierra',
    'Quiet morning': 'Mañana tranquila', 'One guard is off sick.': 'Un guardia está enfermo.', 'Busy afternoon': 'Tarde movida', 'Guards hear you run, and paint runs sooner.': 'Los guardias te oyen correr, y la pintura chorrea antes.', 'A guard heard you run and comes to look. Walk!': 'Un guardia te oyó correr y viene a mirar. ¡Camina!', 'They heard you run again. Now they know your face.': 'Te oyeron correr otra vez. Ya conocen tu cara.', 'They heard you run!': '¡Te oyeron correr!', 'A guard goes to look at your copy.': 'Un guardia va a mirar tu copia.', 'A guard looked closely: that copy is too rough!': 'Un guardia miró de cerca: ¡esa copia es muy tosca!',
    'Early closing': 'Cierre temprano', 'Paintings far apart, runny paint, 8 minutes.': 'Cuadros muy separados, pintura líquida, 8 minutos.', 'Sharp eyes': 'Vista de lince', 'Guards everywhere, runny paint, 7 minutes.': 'Guardias por todas partes, pintura líquida, 7 minutos.',
    'One thief. A ! marks them when you see them at it.': 'Un ladrón. Un ! lo marca cuando lo ves en acción.', 'Two thieves. A ! still marks them. Fewer radio calls.': 'Dos ladrones. El ! aún los marca. Menos avisos por radio.', 'Radio silence': 'Radio en silencio', 'No ! marks and no radio. Visitors forget sooner.': 'Sin marcas ! y sin radio. Los visitantes olvidan antes.', 'Old hands': 'Manos expertas', 'No radio, and a new disguise after every picture.': 'Sin radio, y un disfraz nuevo después de cada cuadro.', 'A picture has left the building. The thief is changing into a new disguise.': 'Un cuadro salió del edificio. El ladrón se está cambiando de disfraz.',
    '\u201c{look}. I saw them at it.\u201d': '\u201c{look}. Vi lo que hacía.\u201d', '\u201cFrom {from} to {room}, just now.\u201d': '\u201cDe {from} a {room}, ahora mismo.\u201d', '\u201cIn {room}, just now.\u201d': '\u201cEn {room}, ahora mismo.\u201d', '\u201cThey keep looking over their shoulder.\u201d': '\u201cMira hacia atrás todo el rato.\u201d', 'Looks back': 'Mira atrás', '\u201cThey leave wet footprints.\u201d': '\u201cDeja huellas de pintura.\u201d', 'Wet prints': 'Huellas', '\u201cThey are back at the same painting.\u201d': '\u201cHa vuelto al mismo cuadro.\u201d', 'Same painting': 'Mismo cuadro', '\u201cThey carry a tube, and nobody else like them there does.\u201d': '\u201cLleva un tubo, y allí nadie vestido igual lo lleva.\u201d', 'Has a tube': 'Lleva un tubo', 'Radio': 'Radio', 'Camera': 'Cámara', 'Follow the clues': 'Sigue las pistas', 'Only the thief fits all three. Arrest them!': 'Solo el ladrón cumple las tres. ¡Detenlo!', '{room}: see who does something odd.': '{room}: mira quién hace algo raro.', '{room}. Only the thief there fits all three.': '{room}. Allí solo el ladrón cumple las tres.', 'Go and arrest them': 'Ve a detenerlo', 'That one is here': 'Está aquí', 'Act like a visitor': 'Actúa como un visitante', 'Or paint the one you have': 'O pinta el que ya tienes', 'Or paint the ones you have': 'O pinta los que ya tienes', 'Ask the people with a speech bubble.': 'Pregunta a quien tenga un globo.', 'Alarm! A painting is on its way out: {room}.': '¡Alarma! Un cuadro está saliendo: {room}.', 'Alarm, {room}: somebody is too close to a painting.': 'Alarma, {room}: alguien está muy cerca de un cuadro.', 'The museum shut before you caught the thief. {n} of the three pictures got out.': 'El museo cerró antes de que atraparas al ladrón. Salieron {n} de los tres cuadros.', 'The museum shut before you caught them both. {n} of the three pictures got out.': 'El museo cerró antes de que atraparas a los dos. Salieron {n} de los tres cuadros.',
    'Closing time': 'Hora de cerrar', 'The museum shut with you still inside. You had {n} of the three.': 'El museo cerró contigo adentro. Tenías {n} de las tres.', 'The museum shuts in one minute.': 'El museo cierra en un minuto.',
    'A guard saw your hands on a picture.': 'Un guardia te vio tocando un cuadro.', 'A guard saw you painting.': 'Un guardia te vio pintando.', 'A guard saw you in the staff rooms.': 'Un guardia te vio en las salas del personal.', 'A guard saw you running.': 'Un guardia te vio corriendo.', 'A guard saw you drawing.': 'Un guardia te vio dibujando.', 'Somebody noticed a fake, and then a guard knew your face.': 'Alguien descubrió una copia y después un guardia reconoció tu cara.', 'A guard knew your face from before.': 'Un guardia ya conocía tu cara.',
    'Somebody saw something. Walk up to them.': 'Alguien vio algo. Acércate.', 'Look for': 'Busca', 'Blue tee': 'Camiseta azul', 'Red hoodie': 'Sudadera roja', 'White tee': 'Camiseta blanca',
    '\u201c{look}, drawing in {room}.\u201d': '\u201c{look}, dibujaba en {room}.\u201d', '\u201c{look}, hands on a painting in {room}.\u201d': '\u201c{look}, con las manos en un cuadro en {room}.\u201d', '\u201c{look}, painting in {room}.\u201d': '\u201c{look}, pintaba en {room}.\u201d', '\u201c{look}, back at the same painting in {room}.\u201d': '\u201c{look}, otra vez ante el mismo cuadro en {room}.\u201d',
    'Arrests left': 'Arrestos',
    'Away clean': 'Golpe perfecto', 'You got away': 'Te escapaste', 'Caught!': '¡Te atraparon!', 'All three, and nobody noticed a thing.': 'Las tres, y nadie notó nada.', 'All three. They know by now, but you are gone.': 'Las tres. Ya lo saben, pero tú ya no estás.',
    'You left with {n} of the three.': 'Te fuiste con {n} de las tres.', 'That was their last arrest. You had {n} of the three.': 'Era su último arresto. Tenías {n} de las tres.',
    'Case closed': 'Caso cerrado', 'Out of arrests': 'Sin arrestos', 'They got away': 'Se escaparon', 'Both thieves, and all three pictures are here.': 'Los dos ladrones, y los tres cuadros siguen aquí.', 'Both thieves. {n} of the three pictures got out first.': 'Los dos ladrones. Antes salieron {n} de los tres cuadros.', 'There was still a thief in the building. Wait until you see them at it.': 'Todavía quedaba un ladrón en el edificio. Espera a verlo en acción.', 'All three pictures are gone. Thieves wait until you look away.': 'Los tres cuadros desaparecieron. Los ladrones esperan a que mires a otro lado.',
    'Radio: a thief is running! {look} \u2192 {room}': 'Radio: ¡un ladrón huye! {look} \u2192 {room}', 'A guard shouts: stop, thief! {look} \u2192 {room}': 'Un guardia grita: ¡alto, ladrón! {look} \u2192 {room}', 'Find the other thief': 'Encuentra al otro ladrón', 'More clues will come. Keep your eyes open.': 'Vendrán más pistas. Abre bien los ojos.', 'You caught one of the two.': 'Atrapaste a uno de los dos.', 'All three. They know your face by now, but you are gone.': 'Las tres. Ya conocen tu cara, pero tú ya no estás.', 'Take it outside': 'Sácalo afuera', 'Take them outside': 'Sácalos afuera', 'Follow the arrows, then come back for the rest.': 'Sigue las flechas y vuelve por el resto.', 'Bank it, or go on': 'Sácalo, o sigue', 'Bank them, or go on': 'Sácalos, o sigue', 'The arrows lead to the next painting.': 'Las flechas llevan al siguiente cuadro.', 'Or paint the next one in a quiet corner.': 'O pinta el siguiente en un rincón tranquilo.', 'Somebody': 'Alguien', 'A thief ran this way!': '¡Un ladrón huyó por aquí!', 'leaving wet footprints': 'deja huellas de pintura',
    'Catch them by closing': 'Atrápalo a tiempo', 'Catch both by closing': 'Atrápalos a tiempo', 'won': 'superado', 'All three are safe': 'Los tres están a salvo', 'Closing time: nothing got out, and one of the two is in the cell.': 'Hora de cerrar: no salió nada y uno de los dos está en la celda.', 'All three are safe, but the thief got away. Catch them before closing.': 'Los tres están a salvo, pero el ladrón escapó. Atrápalo antes del cierre.', 'All three are safe, but both thieves got away. Catch them before closing.': 'Los tres están a salvo, pero los dos ladrones escaparon. Atrápalos antes del cierre.',
    'One of the visitors is a thief, after these 3 paintings.': 'Uno de los visitantes es un ladrón y quiere estos 3 cuadros.', 'Two of the visitors are thieves, after these 3 paintings. 3 arrests: one mistake at most.': 'Dos de los visitantes son ladrones y quieren estos 3 cuadros. 3 arrestos: solo un error.',
    'One of the visitors is a thief. Catch them.': 'Uno de los visitantes es un ladrón. Atrápalo.', 'Find the thief': 'Encuentra al ladrón',
    'The thief is caught, and all three pictures are here.': 'El ladrón está detenido y los tres cuadros siguen aquí.', 'The thief is caught. {n} of the three pictures got out first.': 'El ladrón está detenido. Antes salieron {n} de los tres cuadros.',
    'Visitors never draw. That is the thief: hold {key} beside them!': 'Los visitantes nunca dibujan. ¡Es el ladrón! Mantén {key} a su lado.', 'Visitors never paint. That is the thief: hold {key} beside them!': 'Los visitantes nunca pintan. ¡Es el ladrón! Mantén {key} a su lado.', 'Visitors never touch the pictures. That is the thief!': 'Los visitantes nunca tocan los cuadros. ¡Es el ladrón!', 'Visitors never go in there. That is the thief!': 'Los visitantes nunca entran ahí. ¡Es el ladrón!', 'Visitors never run. That is the thief: go!': 'Los visitantes nunca corren. ¡Es el ladrón, ve!', 'Wet paint on their shoes. That is the thief!': 'Lleva pintura fresca en los zapatos. ¡Es el ladrón!', 'the hand button': 'el botón de la mano',
    'Time': 'Tiempo', 'Best for all three': 'Mejor con las tres', 'Quickest case': 'Caso más rápido', 'New best': 'Nuevo récord', 'Fakes noticed': 'Copias descubiertas', 'Pictures stolen': 'Cuadros robados', 'Your fake: {n}%': 'Tu copia: {n}\u00a0%', 'Their fake: {n}%': 'Su copia: {n}\u00a0%', 'Yours. Still wet.': 'Es tuya. Todavía está fresca.',
    'Swap the picture': 'Cambiar el cuadro', 'Leave the museum': 'Salir del museo', 'mouse': 'ratón', 'New game': 'Juego nuevo', 'The game': 'El juego', 'Watch': 'Vigila', 'Arrest': 'Detén'
  });
  var STEPS = [['pencil', 'Sketch it'], ['brush', 'Paint it'], ['swap', 'Swap it'], ['out', 'Get it out'], ['tick', 'Out']];

  WP.heist = function (o) {
    var world = o.world, crowd = o.crowd, pos = o.pos, floor = crowd.floor, side = stored('wetpaint:side') === 'guard' ? 'guard' : 'thief';
    var job = { pose: null, gear: { tube: false, pad: false, easel: false }, pen: null, card: false, state: 'list', wanted: [], fakes: [], time: 0, arrests: ARRESTS, clues: [], known: [], heard: null }, saved = levels(), lvl = saved[side + 'At'], rules = LEVELS[side][lvl];
    var guards = [], net = null; roster();
    function roster() { guards.length = 0; crowd.people.forEach(function (p) { if (p.guard && !p.net) guards.push({ p: p, i: guards.length, sus: 0, mode: 'round', why: '', sees: false, lost: 0, wait: 0, stops: [], path: null, k: 0, gx: 0, gz: 0, ask: 0, vx: 0, vz: 0 }); }); }
    // who has eyes for a thief: the computer's guards, or the people playing guards
    function watching(far) { far *= dim(pos.x, pos.z); return net ? crowd.people.some(function (p) { return p.net && p.guard && sees(p, pos.x, pos.z, far, 1.05) > 0; }) : guards.some(function (g) { return !g.p.gone && sees(g.p, pos.x, pos.z, far, 1.05) > 0; }); }
    var heat = 0, wary = false, last = { x: 0, z: 0, vx: 0, vz: 0 }, blend = false, act = '', brush = 0, over = 0, next = null, painting = false, slip = 0, closeTo = null, closeFor = 0, ring = [], halos = [], doors = WP.doors(o.scene), arm = null, torn = false, wish = null, broke = {}, taught1 = {}, first = null, rogues = null, prints = null;       // act: 'swap', 'sketch', 'paint' or 'lock' while the hands are at it

    // ------------------------------------------------------------------ the list
    // is someone at `at` close enough to put their hands on it? How far off they are, or 99
    function within(p, at) { var rx = at.x - p.x, rz = at.z - p.z, off = rx * p.nx + rz * p.nz, side = Math.abs(rx * p.nz - rz * p.nx); return off > 0.15 && off < 2.9 && side < p.w / 2 + 0.75 ? off + side : 99; }
    // works fit to steal: named, public, not too wide to roll up, with somewhere to stand right in front
    var fit = world.pictures.filter(function (p) { var d = ART.WORKS[p.id]; return d.copy && !MAP.room[p.room].staff && !MAP.room[p.room].out && d.w <= 1.75 && d.w >= 0.55 && d.h <= 1.7 && floor.places.some(function (q) { return q.work === p.id && !q.shut && within(p, q) < 2.7; }); });
    function pick(roll) {
      var got = [], tries = 0, p, gap = (roll ? LEVELS.thief[day.level] : rules).far ? 330 : 60; roll = roll || Math.random; while (got.length < 3 && tries++ < 900) { if (tries === 600) gap = 60; if (tries % 40 === 0) got = []; p = fit[Math.floor(roll() * fit.length)]; if (!got.some(function (q) { return q.room === p.room || (q.x - p.x) * (q.x - p.x) + (q.z - p.z) * (q.z - p.z) < gap; })) got.push(p); }
      return got;
    }
    var FACE = { kiss: 0, adele: 0, cards: 0, scream: 0.6 };             // how far down a tall picture its small copy looks (0 top, 1 bottom)
    function thumb(id, w, h, copy) {                    // the picture (or somebody's copy of it), painted small, to fill w × h (a tall one keeps its top: that is where the faces are)
      var d = ART.WORKS[id], c = document.createElement('canvas'), dpr = Math.min(window.devicePixelRatio || 1, 2), k = Math.max(w / d.w, h / d.h) * dpr, pw = Math.round(d.w * k), ph = Math.round(d.h * k), s = document.createElement('canvas');
      s.width = pw; s.height = ph; c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); function put() { if (copy) s.getContext('2d').drawImage(WP.easel.look(copy, pw, ph), 0, 0); else ART.draw(id, s.getContext('2d'), pw, ph); c.getContext('2d').drawImage(s, (c.width - pw) / 2, (c.height - ph) * (FACE[id] === undefined ? 0.12 : FACE[id])); } put(); if (!copy && !ART.loaded(id)) ART.when(id, put); c.style.width = w + 'px'; c.style.height = h + 'px'; return c;
    }
    var title = ART.title;
    // a picture on a card: the frame, and its name with a line under it. At the end (whose: what to call its painter's copy, '{n}' for how alike) a
    // picture that was swapped shows the fake that hung there, with the real one small in the corner
    function shown(w, cls, whose) {
      var f = el('figure', cls), pic = el('div', 'pic'), c = el('figcaption'), t = el('b', '', title(w.id)), fake = whose && w.step >= 3 && w.copy && w.copy.like > 0, r = el('span', '', fake ? L.t(whose).replace('{n}', Math.floor(w.copy.like * 100 + 0.001)) : MAP.room[w.p.room].name), real, d; t.setAttribute('data-noi18n', '');
      if (fake) { f.className += ' fake'; r.setAttribute('data-noi18n', ''); pic.appendChild(thumb(w.id, 240, 180, w.copy)); d = ART.WORKS[w.id]; real = el('i'); real.style.setProperty('--w', Math.round(Math.min(42, 36 * d.w / d.h))); real.appendChild(thumb(w.id, 100, Math.round(100 * d.h / d.w))); pic.appendChild(real); } else { if (!w.big) w.big = thumb(w.id, 240, 180); pic.appendChild(w.big); } f.appendChild(pic); c.appendChild(t); c.appendChild(r); f.appendChild(c); return f;
    }

    // ------------------------------------------------------------------ marks in the museum: a glow round each work on the list, a ring at each way out
    function glowTexture() {
      var c = document.createElement('canvas'), g; c.width = c.height = 128; g = c.getContext('2d'); g.strokeStyle = '#ffd98a'; g.lineJoin = 'round'; [[26, 0.1], [18, 0.16], [10, 0.3], [4, 0.9]].forEach(function (q) { g.globalAlpha = q[1]; g.lineWidth = q[0]; g.strokeRect(18, 18, 92, 92); }); return new T.CanvasTexture(c);
    }
    function ringTexture() {
      var c = document.createElement('canvas'), g, i; c.width = c.height = 256; g = c.getContext('2d'); g.strokeStyle = MAP.PAL.brass; g.lineWidth = 14; g.setLineDash([46, 24]); g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.setLineDash([]); g.lineWidth = 16; g.lineCap = g.lineJoin = 'round';
      for (i = 0; i < 2; i++) { g.beginPath(); g.moveTo(84, 146 - i * 42 + 10); g.lineTo(128, 104 - i * 42 + 10); g.lineTo(172, 146 - i * 42 + 10); g.stroke(); } return new T.CanvasTexture(c);
    }
    var glowT = glowTexture(), ringT = ringTexture(), OUT = [{ room: 'steps', x: 22.5, z: 36.3, a: PI }, { room: 'yard', x: 8.6, z: -3.4, a: 0 }];
    OUT.forEach(function (q) { var c = floor.near(q.x, q.z, q.room, 2.5), m; if (c >= 0) { q.x = MAP.x0 + (c % MAP.W + 0.5) * MAP.CELL; q.z = MAP.z0 + (Math.floor(c / MAP.W) + 0.5) * MAP.CELL; } m = new T.Mesh(new T.PlaneGeometry(2.3, 2.3), new T.MeshBasicMaterial({ map: ringT, transparent: true, depthWrite: false })); m.rotation.x = -PI / 2; m.rotation.z = q.a; m.position.set(q.x, 0.045, q.z); m.renderOrder = 1.6; m.visible = false; o.scene.add(m); ring.push(m); });
    function halo(p) {
      var d = ART.WORKS[p.id], m = new T.Mesh(new T.PlaneGeometry(p.w * 1.39 + 0.02, (d.h + p.w - d.w) * 1.39 + 0.02), new T.MeshBasicMaterial({ map: glowT, transparent: true, depthWrite: false, opacity: 0.8 })); m.position.set(p.x + p.nx * 0.013, p.y, p.z + p.nz * 0.013); m.rotation.y = Math.atan2(p.nx, p.nz); m.renderOrder = 1.2; o.scene.add(m); return m;
    }

    // ------------------------------------------------------------------ starting, ending
    function calm() { guards.forEach(function (g) { g.sus = 0; g.stops = []; g.path = null; g.why = ''; g.sees = false; if (g.mode !== 'round') { if (g.who) { crowd.back(g.who); g.who = null; } g.mode = 'round'; if (!g.p.gone) crowd.back(g.p); } }); heat = 0; crowd.gawp(null); WP.sound.chase(false); }
    function clear() {
      glides = []; calm(); wary = false; doors.free(); arm = null; torn = false; broke = {}; first = null; if (book) { book.free(); book = null; } if (rogues && !net) { rogues.free(); rogues = null; } if (nabbed) { crowd.back(nabbed.p); nabbed = null; } grip = null; WP.easel.shut(); painting = false; unlock(); job.fakes.forEach(function (f) { f.free(); }); halos.forEach(function (m) { o.scene.remove(m); m.geometry.dispose(); m.material.dispose(); }); halos = []; ring.forEach(function (m) { m.visible = false; });
      job.fakes = []; job.arrests = ARRESTS; loud = dashed = hush = 0; job.pose = task = null; act = ''; out = 0; over = slip = closeFor = 0; closeTo = null; picking = 0; next = null; hold = null; letGo = null; job.clues = []; spots = []; taught = {}; if (prints) prints.clear(); job.known = []; job.heard = null; job.asked = false; job.tip = null; job.gave = ''; busy = 0; job.time = 0; job.by = null; job.gear.tube = job.gear.pad = job.gear.easel = false;
    }
    function work(p) { return { p: p, id: p.id, step: 0, copy: null, fake: null, prog: 0, drawn: 0 }; }
    // the sketches of the three are worked out while the list is on the screen, one at a time
    // fewer colours on the first levels of the thief (HELP in js/paint.js); everything else, an online round too, has all six
    function pots() { return !net && side === 'thief' ? WP.easel.pots(at()) : 6; }
    function stale(w) { return !w.copy || (!w.copy.like && w.copy.most !== pots()); }
    function prepare() { var w = job.wanted.filter(stale)[0]; if (w && (job.state === 'list' || job.state === 'on')) { ART.when(w.id, function () { if (stale(w)) w.copy = WP.easel.copy(w.id, pots()); setTimeout(prepare, 60); }); } }
    function copyOf(w) { if (!stale(w)) return w.copy; var c = WP.easel.copy(w.id, pots()); if (ART.loaded(w.id)) w.copy = c; return c; }       // before its picture has arrived there is nothing to copy yet: don't keep that one
    // ---- the twist of this round (js/twists.js): `twist`, or null. turn(id, seed) sets the museum up for it, and puts right what the last one changed
    var twist = null, dog = null, signs = [], drawn = '', TURNS = 25;
    WP.twist.pictures = world.pictures;
    function turn(id, seed) {
      var ids = job.wanted.map(function (w) { return w.id; }), was = !net && twist && twist.id, key; if (dog) dog.free(); dog = null; signs.forEach(function (s) { s.free(); }); signs = []; if (seed === undefined) seed = Math.floor(Math.random() * 1e6);
      twist = job.twist = id && ids.length === 3 ? WP.twist.make(id, ids, seed) || (id === 'closed' ? WP.twist.make(day && !net ? (seed % 2 ? 'free' : 'dark') : was === 'dark' ? 'free' : 'dark', ids, seed) : null) : null; world.dark(twist && twist.dark); WP.easel.lasts = twist ? twist.holds : 1;
      if (twist && twist.dog) dog = WP.Dog(o.scene, kennel(twist.room, seed));
      if (twist && twist.shut) MAP.room[twist.shut].doors.forEach(function (d) { var R = MAP.room[twist.shut], s = d.ew ? (d.z > R.cz ? 1 : -1) : d.x > R.cx ? 1 : -1, e = d.w / 2 - 0.34; signs.push(WP.Sign(o.scene, d.ew ? d.x - e : d.x + s * 0.62, d.ew ? d.z + s * 0.62 : d.z - e, d.ew ? 0 : PI / 2, L.t('Closed today'))); });
      if (twist && twist.id === 'free') signs.push(WP.Sign(o.scene, 19.9, 34.6, 0, L.t('Free entry')));
      if (net) return; key = JSON.stringify(twist && twist.crowd || ''); if (key === (drawn || '""')) return; drawn = key; crowd.open(crew(o.people())); roster();
    }
    function crew(q) { var c = twist && twist.crowd, k, r = {}; for (k in q) r[k] = q[k]; if (c) for (k in c) r[k] = c[k]; r.party = c && c.party ? { room: c.party.room, share: c.party.share } : null; if (c && c.more) r.visitors = Math.round(r.visitors * c.more); return r; }
    // the dog's blanket: by a wall near one of the room's doorways, out of everybody's way
    function kennel(id, seed) {
      var R = MAP.room[id], doors = R.doors.filter(function (d) { return !d.staff; }), d = doors[seed % doors.length], best = null, bs = -1e9, x, z, s, i; function solid(x, z) { return MAP.blocked(x, z) ? 1 : 0; }
      for (z = R.r[1] + 0.6; z < R.r[3] - 0.5; z += 0.25) for (x = R.r[0] + 0.6; x < R.r[2] - 0.5; x += 0.25) {
        s = Math.sqrt((x - d.x) * (x - d.x) + (z - d.z) * (z - d.z)); if (s < d.w / 2 + 0.7 || s > 5 || solid(x, z)) continue; s = -Math.abs(s - 2.2); for (i = 0; i < 8; i++) { if (solid(x + Math.sin(i * PI / 4) * 0.5, z + Math.cos(i * PI / 4) * 0.5)) { s = -99; break; } if (solid(x + Math.sin(i * PI / 4) * 0.8, z + Math.cos(i * PI / 4) * 0.8)) s += 1; } if (s < -50) continue;
        floor.places.concat(floor.posts).forEach(function (q) { var e = Math.sqrt((q.x - x) * (q.x - x) + (q.z - z) * (q.z - z)); if (q.room === id && e < 1) s -= (1 - e) * 5; }); if (s > bs) { bs = s; best = { x: x, z: z }; }
      }
      best = best || { x: R.cx, z: R.cz }; best.a = Math.atan2(R.cx - best.x, R.cz - best.z); return best;
    }
    // it wakes when anybody runs close by, and everybody hears it: a guard comes to see
    function kennels(dt) {
      if (!dog) return; dog.group.visible = !!world.shown[twist.room]; dog.step(dt); var dx = pos.x - dog.x, dz = pos.z - dog.z, d = Math.sqrt(dx * dx + dz * dz), me, who; if (d < 0.62 && d > 0.01) MAP.move(pos, dx / d * (0.62 - d), dz / d * (0.62 - d), o.radius());
      if (job.state !== 'on' || dog.awake > 0 || (dog.rest = (dog.rest || 0) - dt) > 0) return; me = o.speed() > 2.53 && woken(pos); who = me ? null : crowd.people.filter(function (p) { return !p.gone && p.ctl && p.go > 2.53 && woken(p); })[0]; if (!me && !who) return;
      dog.awake = 3.4; dog.rest = TURNS; toast('The dog is barking in the {room}!', true, MAP.room[twist.room].name); WP.sound.play('bark'); if (net) return; if (side === 'thief' ? me : !me && rogues.of(who)) send(dog.x, dog.z, 1); if (side === 'guard' && !me) job.tip = { room: twist.room, x: dog.x, z: dog.z, till: job.time + 12 };
    }
    function woken(p) { return (p.x - dog.x) * (p.x - dog.x) + (p.z - dog.z) * (p.z - dog.z) < 16 && line(p.x, p.z, dog.x, dog.z); }
    function dim(x, z) { var R = twist && twist.dark ? MAP.at(x, z) : null; return R && R.id === twist.dark ? WP.twist.DIM : 1; }
    function lasting(t) { return t * (twist ? twist.holds : 1) * (rules.dry || 1); }
    function tell(more) { if (!twist) return false; toast('Go!'); toastEl.__said = ''; toastEl.textContent = (more ? L.t(more) + ' ' : '') + twist.line(); toastFor = 6; return true; }
    // ---- the round of the day (js/daily.js): `day` is its plan while that is what the card shows
    var day = null; function any(l) { return l[Math.floor(Math.random() * l.length)]; } function at() { return day ? day.level : lvl; }
    function only(w) { return !job.wish || w.id === job.wish; }
    function daily(on) { day = on ? WP.daily.plan(LEVELS.thief.length, { thief: WISHES, guard: ORDERS }) : null; rules = LEVELS[side][at()]; }
    function list(again) { if (net) part(); if (day) daily(true); var was = job.wanted; clear(); job.wanted = again ? was.map(function (w) { return work(w.p); }) : pick(day && day.roll()).map(work); if (day) wish = day.wish; else if (!again || !wish) wish = { thief: any(WISHES.filter(only)) || any(WISHES), guard: any(ORDERS.filter(only)) || any(ORDERS) }; if (day) turn(day.twist, day.seed); else turn(WP.twist.green() ? '' : WP.twist.pick(twist && twist.id)); job.state = 'list'; o.put(22.5, 35.1, PI); openList(); hud(); setTimeout(prepare, 250); }
    function start() {
      clear(); job.wanted = job.wanted.map(function (w) { var n = work(w.p); n.copy = w.copy && !w.copy.like ? w.copy : null; return n; }); job.state = 'on'; shut(); world.ready(job.wanted.map(function (w) { return w.p.room; })); stored('wetpaint:side', side); o.become(side);
      guards.forEach(function (g, i) { crowd.gone(g.p, side === 'guard' ? i > 1 : i >= guards.length - (rules.short || 0)); });                    // on the guards' side you take somebody's place
      if (side === 'thief') { saved.thiefRounds++; keep(); job.wanted.forEach(function (w) { halos.push(w.halo = halo(w.p)); }); o.put(22.5, 35.1, PI); }
      else { o.put(22.5, 31.2, PI); rogues = WP.rogues({ level: rules, job: job, crowd: crowd, world: world, floor: floor, pos: pos, o: o, go: go, walk: walk, face: face, line: line, sees: sees, watched: watched, within: within, OUT: OUT, hang: hang, putBack: putBack, copyOf: copyOf, guards: guards, shut: twist ? twist.shut : '', slow: twist ? twist.hang : 1, prints: prints = prints || WP.prints(o.scene), radio: tellAll, tip: tip, clue: function (p, t) { return !!book && seek(p, book.files[t.i]); }, warn: function (w, q) { if (book) book.warn(w, q); }, help: help, hunted: function (t) { return !!book && book.known(t) > 1; }, forget: forget, gone: stolen, hud: hud });
        book = WP.casebook({ job: job, crowd: crowd, list: rogues.list, pos: pos, line: line, level: rules, prints: prints, spots: function () { return spots; }, ask: seek, radio: phoned, alarm: beep }); saved.guardRounds++; keep(); if (at() === 0 && saved.guardRounds === 1) first = { at: 7 }; }
      WP.twist.count(); WP.sound.play('swap'); hud(); if (!tell() && side === 'guard') toast('Watch for drawing, painting, hands on a picture, or running.'); o.go();
    }
    // ---- an online round: r = { side, look, ids: the three, shuts, at: [x, z, yaw], crowd: what WP.crowd's open() wants }
    function join(r) {
      clear(); day = null; net = r; side = r.side; rules = { shuts: r.shuts }; job.wanted = r.ids.map(function (id) { return work(world.pictures.filter(function (p) { return p.id === id; })[0]); }); turn(r.tw, r.crowd.seed); drawn = '*'; crowd.open(crew(r.crowd)); roster(); job.state = 'on'; world.ready(job.wanted.map(function (w) { return w.p.room; })); o.become(side, r.look);
      if (side === 'thief') job.wanted.forEach(function (w) { halos.push(w.halo = halo(w.p)); }); else rogues = r.rogues; o.put(r.at[0], r.at[1], r.at[2]); ask(false); hud(); setTimeout(prepare, 250);
    }
    // back to a museum of one's own
    function part() { clear(); day = null; rogues = null; net = null; side = stored('wetpaint:side') === 'guard' ? 'guard' : 'thief'; lvl = saved[side + 'At']; rules = LEVELS[side][lvl]; drawn = '*'; turn(''); o.become('thief'); ask(false); }
    // somebody has you by the collar
    function grabbed(p) { o.closeMap(); end('nabbed', 2.2, { anim: 'caught', yaw: Math.atan2(p.x - pos.x, p.z - pos.z) }); next = lockUp; hud(); WP.sound.play('caught'); }
    function wander() { clear(); job.state = 'free'; job.wanted = []; turn(''); shut(); guards.forEach(function (g) { crowd.gone(g.p, false); }); o.become('thief'); o.put(22.5, 31.2, PI); hud(); o.go(); }
    function count(step) { return job.wanted.filter(function (w) { return w.step === step; }).length; }
    function got() { return count(3) + count(4); }
    function end(state, wait, pose) { job.state = state; over = wait; next = openEnd; job.pose = pose || null; WP.easel.shut(); WP.sound.chase(false); guards.forEach(function (g) { if (!pose || pose.anim !== 'caught') g.sus = 0; }); }
    function away() { job.wanted.forEach(function (w) { if (w.step === 3) w.step = 4; }); job.gear.tube = false; end('away', 1.5, { anim: 'cheer', yaw: null }); toast('You got away!'); WP.sound.play('away'); if (WP.locker) WP.locker.away(o.scene, pos); }
    function caught(g) {
      var pose = { anim: 'caught', yaw: Math.atan2(g.p.x - pos.x, g.p.z - pos.z) }; job.arrests--; job.by = g; end(job.arrests > 0 ? 'nabbed' : 'caught', 2.2, pose); if (job.arrests > 0) next = lockUp; hud();
      g.p.ctl.face = Math.atan2(pos.x - g.p.x, pos.z - g.p.z); g.p.go = 0; g.p.ctl.anim = 'reach'; WP.sound.play('caught'); toast('Caught!', true);
    }

    // ------------------------------------------------------------------ the Security Office: bars across both doors while somebody is locked in
    var bars = null, GATES = [{ x: 21.25, z: 4.375, a: 0 }, { x: 18.125, z: 2.25, a: PI / 2 }], picking = 0, CELL = WP.CELL = [18.75, 0.75, 24.5, 3.85];
    function barsUp(on) {
      if (on && !bars) {
        var steel = WP.Figure.soft({ color: lin('#8b96a3'), gloss: 0.5 }), rod = new T.CylinderGeometry(0.026, 0.026, 1.98, 12), rail = new T.CylinderGeometry(0.032, 0.032, 1.5, 12).rotateZ(PI / 2), box = new T.BoxGeometry(0.16, 0.2, 0.09);
        bars = GATES.map(function (q) { var g = new T.Group(), i; function add(geo, m, x, y) { var k = new T.Mesh(geo, m); k.position.set(x, y, 0); g.add(k); } for (i = 0; i < 8; i++) add(rod, steel, -0.66 + i * 0.1886, 1); [0.25, 1.05, 1.8].forEach(function (y) { add(rail, steel, 0, y); }); add(box, steel, 0.5, 1.05); g.position.set(q.x, 0.03, q.z); g.rotation.y = q.a; o.scene.add(g); return g; });
      }
      if (bars) bars.forEach(function (g) { g.visible = on; });
    }
    function unlock() { job.pen = null; picking = 0; barsUp(false); }
    // online, when an arrest turns out not to have been one: back to where you stood, as if it had not happened
    function release(p) { if (job.state === 'nabbed') { next = null; over = 0; job.state = 'on'; job.pose = null; } else if (job.pen) unlock(); else return; fade(); if (p) o.put(p[0], p[1], p[2] || 0); hud(); if (!WP.easel.on) o.go(); }
    function putBack(w) { if (w.fake) { w.fake.free(); job.fakes.splice(job.fakes.indexOf(w.fake), 1); w.fake = null; } w.prog = 0; w.copy = null; copyOf(w); w.step = 1; }
    function lockUp() {
      fade(); if (!net) job.wanted.forEach(function (w) { if (w.step === 3) putBack(w); }); calm(); wary = true; job.state = 'on'; job.pose = null; job.by = null; o.keys.act = false; job.pen = CELL; picking = 0; barsUp(true); o.put(21.4, 2.95, 0.05); toast('Locked in. Pick the lock.', true); hud(); if (!WP.easel.on) o.go();
    }
    var fadeEl = $('fade'); function fade() { fadeEl.classList.add('on'); void fadeEl.offsetWidth; setTimeout(function () { fadeEl.classList.remove('on'); }, 160); }

    // ------------------------------------------------------------------ what a guard can see
    function wall(x, z) { var c = MAP.cj(z) * MAP.W + MAP.ci(x); return MAP.kind[c] === 1 || MAP.high[c] > 1.25; }
    function line(x, z, tx, tz) { if (doors.cut(x, z, tx, tz)) return false; var dx = tx - x, dz = tz - z, n = Math.ceil(Math.sqrt(dx * dx + dz * dz) / 0.16), i; for (i = 2; i < n - 1; i++) if (wall(x + dx * i / n, z + dz * i / n)) return false; return true; }
    function sees(p, x, z, far, half) { var dx = x - p.x, dz = z - p.z, d = Math.sqrt(dx * dx + dz * dz); if (d > far) return 0; if (Math.abs(wrap(Math.atan2(dx, dz) - p.yaw)) > half && d > 0.9) return 0; return line(p.x, p.z, x, z) ? clamp(1.2 - d / far, 0.2, 1) : 0; }
    // (2.1 m; alone on a phone 2.65 m: with 32 visitors where a computer has 58, two of them stood that close to each other three times less often)
    function inCrowd() { var i, p, n = 0, dx, dz; if (act || side === 'guard' || o.speed() > 2.2) return false; for (i = 0; i < crowd.people.length; i++) { p = crowd.people[i]; if (p.guard || p.gone) continue; dx = p.x - pos.x; dz = p.z - pos.z; if (dx * dx + dz * dz < (o.few && !net ? 7 : 4.4) && line(p.x, p.z, pos.x, pos.z)) n++; } return n > 1; }

    // ------------------------------------------------------------------ guards off their rounds
    function go(g, tx, tz, speed, dt, kind) {                 // towards (tx, tz): straight if the floor is clear, round things if not. Returns how far there is to go, as the crow flies
      var p = g.p, dx, dz, d, x = tx, z = tz, q; kind = kind || 'guard'; g.ask -= dt;
      if (floor.straight(kind, p.x, p.z, tx, tz)) g.path = null;
      else {
        if (g.ask <= 0 && (!g.path || (g.gx - tx) * (g.gx - tx) + (g.gz - tz) * (g.gz - tz) > 1)) { q = floor.route(kind, p.x, p.z, tx, tz); g.path = q && q.pts; g.k = 1; g.gx = tx; g.gz = tz; g.ask = 0.45; }
        if (g.path) { while (g.k < g.path.length - 1 && ((g.path[g.k][0] - p.x) * (g.path[g.k][0] - p.x) + (g.path[g.k][1] - p.z) * (g.path[g.k][1] - p.z) < 0.12 || floor.straight(kind, p.x, p.z, g.path[g.k + 1][0], g.path[g.k + 1][1]))) g.k++; q = g.path[Math.min(g.k, g.path.length - 1)]; if (q) { x = q[0]; z = q[1]; } }
      }
      dx = x - p.x; dz = z - p.z; d = Math.sqrt(dx * dx + dz * dz) || 1e-6; walk(g, dx / d * speed * Math.min(1, d / 0.25), dz / d * speed * Math.min(1, d / 0.25), dt);
      dx = tx - p.x; dz = tz - p.z; return Math.sqrt(dx * dx + dz * dz);
    }
    function walk(g, vx, vz, dt) {
      var p = g.p, k = 1 - Math.exp(-dt * 8), x = p.x, z = p.z; g.vx += (vx - g.vx) * k; g.vz += (vz - g.vz) * k; MAP.move(p, g.vx * dt, g.vz * dt, 0.3); if (p.guard) doors.stop(p, { x: x, z: z });
      guards.forEach(function (h) { if (h === g || h.p.gone) return; var dx = p.x - h.p.x, dz = p.z - h.p.z, d = Math.sqrt(dx * dx + dz * dz) || 0.01; if (d < 0.76) MAP.move(p, dx / d * (0.76 - d) * 0.5, dz / d * (0.76 - d) * 0.5, 0.3); });
      p.go += (Math.sqrt((p.x - x) * (p.x - x) + (p.z - z) * (p.z - z)) / Math.max(dt, 1e-4) - p.go) * k; if (p.go > 0.3) face(g, Math.atan2(g.vx, g.vz), dt);
    }
    function face(g, a, dt) { if (g.p.ctl) g.p.ctl.face = null; g.p.yaw = wrap(g.p.yaw + clamp(wrap(a - g.p.yaw) * (1 - Math.exp(-dt * 10)), -8 * dt, 8 * dt)); }
    // (their speed is kept, but never more than a run: somebody just put in another place, js/crowd.js, seems to have flown there, and slid on for ten metres)
    function set(g, mode) { if (g.mode === mode) return; if (g.mode === 'round') { crowd.take(g.p); g.vx = clamp(g.p.vx || 0, -3.3, 3.3); g.vz = clamp(g.p.vz || 0, -3.3, 3.3); } g.mode = mode; g.path = null; g.ask = 0; g.wait = 0; g.p.ctl.anim = null; if (mode === 'round') { g.stops = []; g.sus = Math.min(g.sus, 0.2); crowd.back(g.p); } }
    function spot(g) {                                  // that is the one!
      broke.unseen = true; if (heat <= 0) job.gave = g.why === 'They know your face' && !job.fakes.some(function (f) { return f.noticed; }) ? 'known' : g.why;      // what started this chase, for the card at the end
      if (g.mode !== 'chase') { WP.sound.play('seen'); set(g, 'chase'); g.wait = (rules.start || 1) + clamp(4.5 - Math.sqrt(near(g)), 0, 3.5) * BESIDE; }
      g.sus = 1; g.lost = 0; heat = HEAT; WP.easel.shut(); radio(g, wary ? 9 : 1);
    }
    // the others hear of it: the n nearest hurry to where you were last seen
    function radio(g, n) {
      n -= guards.filter(function (h) { return h !== g && (h.mode === 'search' || h.mode === 'chase'); }).length;
      if (n > 0) guards.filter(function (h) { return !h.p.gone && (h.mode === 'round' || h.mode === 'look'); }).sort(function (a, b) { return near(a) - near(b); }).slice(0, n).forEach(function (h) { hunt(h, false); });
    }
    function near(h) { return (h.p.x - pos.x) * (h.p.x - pos.x) + (h.p.z - pos.z) * (h.p.z - pos.z); }
    function hunt(g, own) {                             // to where you were last seen, then your doubles, then a couple of corners nearby
      var ax = last.x + (own ? last.vx * 1.2 : 0), az = last.z + (own ? last.vz * 1.2 : 0), twins, posts, held = []; set(g, 'search'); guards.forEach(function (h) { if (h !== g && h.mode === 'search') h.stops.forEach(function (q) { held.push(q.who || q); }); });
      // somewhere no other guard who is searching has on their list comes first
      function taken(q) { return held.some(function (h) { return h === q || (h.x === q.x && h.z === q.z); }) ? 1 : 0; }
      if (!floor.straight('guard', last.x, last.z, ax, az)) { ax = last.x; az = last.z; }
      twins = crowd.people.filter(function (p) { return p.id === o.who() && !p.gone && (p.x - ax) * (p.x - ax) + (p.z - az) * (p.z - az) < 90; }).sort(function (a, b) { return Math.abs(a.x - ax) + Math.abs(a.z - az) - Math.abs(b.x - ax) - Math.abs(b.z - az); }).sort(function (a, b) { return taken(a) - taken(b); }).slice(0, own ? 2 : 1);
      posts = floor.posts.filter(function (q) { var d = (q.x - ax) * (q.x - ax) + (q.z - az) * (q.z - az); return d > 9 && d < 220; }).sort(function () { return Math.random() - 0.5; }).sort(function (a, b) { return taken(a) - taken(b); }).slice(0, 2);
      g.stops = (blend && twins.length ? [] : [{ x: ax, z: az, t: 1.6 }]).concat(twins.map(function (p) { return { who: p, t: 1.5 }; }), posts.map(function (q) { return { x: q.x, z: q.z, t: 1.6 }; })); g.wait = 0;
    }
    // a double by the collar. Never with their last arrest: that one they keep for somebody they are sure of
    function nab(g, p) {
      job.arrests--; heat = 0; crowd.take(p); p.flee = null; p.go = 0; p.ctl.face = Math.atan2(g.p.x - p.x, g.p.z - p.z); p.ctl.anim = 'caught'; set(g, 'nab'); g.who = p; g.sus = 0; g.p.ctl.anim = 'reach';
      guards.forEach(function (h) { h.sus = 0; if (h !== g && h.mode !== 'round') set(h, 'round'); }); crowd.panic(p.x, p.z, 15, p); toast('They arrested the wrong person!'); WP.sound.play('oops'); hud();
    }

    function outside() { var R = o.room(); return !net && !!rules.doors && !!R && !!R.out; }
    // what about you would bother a guard who can see you, from v away: [how fast they make up their mind, why]
    function bother(v, d) {
      var R = o.room();
      if (job.pen) return act === 'lock' ? [0.5, 'Step away from that door'] : null;
      if (act === 'swap') return [1.1, 'Hands off the pictures'];
      if (act === 'paint') return [0.6, 'You can\u2019t paint in here'];
      if ((slip > 0 && act !== 'sketch') || outside()) return null;      // just out of the cell, or past the doors on the first levels
      if (heat > 0 && !blend) return [0.9, 'They know your face'];
      if (heat > 0 && d < 1.3) return [0.3, 'They know your face'];
      if (R && R.staff) return [0.55, 'Staff only'];
      if (R && twist && twist.shut === R.id) return [0.4, 'This room is closed'];
      if (o.speed() > 2.53 && crowd.wild <= 0) return [0.38, 'No running in here'];
      if (act === 'sketch') return [0.24, 'What are you drawing?'];
      if (wary && !blend && d < 4.5) return [0.25, 'They know your face'];
      return null;
    }
    // the first hand on somebody who runs only gets a sleeve: they reel, and whoever is close behind them stops too. Once in each chase
    function tear(g) { torn = true; guards.forEach(function (h) { if (h === g || (h.mode === 'chase' && near(h) < 9)) h.wait = rules.reel || 1.5; }); toast('You tore loose! Keep running!', true); WP.sound.play('swap'); }
    function mind(g, dt) {
      if (g.p.gone) return; if (g.mode === 'nab') { g.wait += dt; walk(g, 0, 0, dt); face(g, Math.atan2(g.who.x - g.p.x, g.who.z - g.p.z), dt); if (g.wait > 2.6) { crowd.back(g.who); g.who = null; set(g, 'round'); } return; }
      var p = g.p, v = sees(p, pos.x, pos.z, (g.mode === 'chase' ? 15 : rules.sight || SIGHT) * dim(pos.x, pos.z), g.mode === 'chase' ? 2.2 : 1.05), d = Math.sqrt(near(g)), b = v ? bother(v, d) : null, s; g.sees = v > 0;
      if (outside() && (g.mode === 'chase' || g.mode === 'search')) { if (heat > 0) { heat = 0; toast('They stop at the doors.'); WP.sound.play('lost'); } g.sus = 0; set(g, 'round'); return; }
      if (g.mode === 'chase') {
        if (v && blend && d > MELT) v = 0;                                // among the visitors, and not close enough to be sure which one is you
        if (v) { g.lost = 0; last.x = pos.x; last.z = pos.z; last.vx = o.vel.x; last.vz = o.vel.z; heat = HEAT; } else g.lost += dt;
        if (v && d < o.radius() + 0.36 + 0.13 && g.wait <= 0) { if (!torn && o.speed() > 1) tear(g); else caught(g); return; }
        if (g.lost > 0.9) { if (!guards.some(function (h) { return h !== g && h.mode === 'chase'; })) WP.sound.play('lost'); g.sus = 0.5; hunt(g, true); return; }
        if (g.wait > 0) { g.wait -= dt; walk(g, 0, 0, dt); face(g, Math.atan2(last.x - p.x, last.z - p.z), dt); return; }        // a moment to take it in: your head start
        s = g.lost > 0 ? { x: last.x + last.vx * g.lost, z: last.z + last.vz * g.lost } : pos; go(g, s.x, s.z, blend ? FACES : CHASE, dt); return;
      }
      g.sus = b ? Math.min(1, g.sus + b[0] * v * dt) : Math.max(0, g.sus - (g.mode === 'look' ? 0.22 : 0.3) * dt); g.minds = !!b; if (b) g.why = b[1];
      if (g.sus >= 1 && rules.mild && b && b[1] === 'No running in here') g.sus = 0.95;
      if (g.sus >= 1 && job.pen) { g.sus = 0.3; picking = 0; act = ''; WP.sound.play('look'); return; }                             // behind bars all they can do is shout
      if (g.sus >= 1) { last.x = pos.x; last.z = pos.z; last.vx = o.vel.x; last.vz = o.vel.z; spot(g); return; }
      // just out of the cell nobody stops you: a guard who stands there gets out of your way, so that it shows
      if (slip > 0 && !net && g.mode === 'round' && !job.pen && near(g) < 4 && (p.go || 0) < 0.3) { g.idle = (g.idle || 0) + dt; if (g.idle > 0.7) { g.idle = -6; crowd.take(p); crowd.back(p); } }
      if (g.mode === 'round') { if (g.sus > WONDER && !job.pen) { set(g, 'look'); WP.sound.play('look'); g.at = { x: pos.x, z: pos.z }; } return; }
      if (g.mode === 'look') {                           // stop, stare, then stroll over
        if (v) { g.at.x = pos.x; g.at.z = pos.z; } g.wait += dt; s = Math.atan2(g.at.x - p.x, g.at.z - p.z);
        if (g.wait < 0.9 || (g.at.x - p.x) * (g.at.x - p.x) + (g.at.z - p.z) * (g.at.z - p.z) < 3.2) { walk(g, 0, 0, dt); face(g, s, dt); } else go(g, g.at.x, g.at.z, WP.PACE * 0.9, dt);
        if ((g.sus < 0.06 && !(g.heard > job.time)) || g.wait > 14) set(g, 'round'); return;
      }
      search(g, dt);
    }
    // running where a guard can hear or see it: they come to look, every time. The second time in a round they know your face, and each time after that they are
    // quicker to make up their mind
    // on the first level only somebody in the same room, and not in the first CALM rounds as a thief
    var loud = 0, dashed = 0, hush = 0, CALM = 2;
    function noisy(dt) {
      var ears = rules.hear || 0, new_ = !ears && saved.thiefRounds > CALM; if ((!ears && !new_) || net || side !== 'thief') return; if (o.speed() <= 2.53 || heat > 0 || crowd.wild > 0 || job.pen || slip > 0 || outside()) { dashed = Math.max(0, dashed - dt); return; }
      dashed += dt; if (dashed < 0.6 || job.time < hush) return; var R = o.room(), g = guards.filter(function (g) { if (g.p.gone || (g.mode !== 'round' && g.mode !== 'look')) return false; var Q = MAP.at(g.p.x, g.p.z), here = !!Q && !!R && Q.id === R.id; return new_ ? here : g.sees || (near(g) < ears * ears && (here || line(g.p.x, g.p.z, pos.x, pos.z))); }).sort(function (a, b) { return near(a) - near(b); })[0]; if (!g) return;
      loud++; dashed = 0; hush = job.time + 7; set(g, 'look'); g.wait = 0; g.why = 'No running in here'; g.at = { x: pos.x, z: pos.z }; g.heard = job.time + 7; g.sus = Math.max(g.sus, Math.min(0.85, 0.3 + 0.15 * loud)); WP.sound.play('look'); if (loud === 2 && !rules.mild) wary = true;
      toast(loud === 1 || (loud === 2 && rules.mild) ? 'A guard heard you run and comes to look. Walk!' : loud === 2 ? 'They heard you run again. Now they know your face.' : 'They heard you run!', true); hud();
    }
    function search(g, dt) {                             // from stop to stop
      var p = g.p, q = g.stops[0], d; if (!q || (heat <= 0 && !q.fake)) { set(g, 'round'); return; }
      if (q.who) { q.x = q.who.x; q.z = q.who.z; } d = Math.sqrt((q.x - p.x) * (q.x - p.x) + (q.z - p.z) * (q.z - p.z));
      if (d > (q.who || q.fake ? 1.3 : 0.5) && !g.wait) { g.stuck = (g.stuck || 0) + dt; go(g, q.x, q.z, q.calm === undefined ? HURRY : WP.PACE, dt); if (g.stuck > (q.calm === undefined ? 14 : 40)) { g.stops.shift(); g.stuck = 0; } return; }
      g.stuck = 0; if (!g.wait) g.base = q.who || q.fake ? Math.atan2(q.x - p.x, q.z - p.z) : p.yaw; g.wait += dt; walk(g, 0, 0, dt); face(g, q.calm !== undefined ? q.calm : g.base + (q.who ? 0 : 1.1 * Math.sin(g.wait * 3.2)), dt);
      if (g.wait > q.t) { g.wait = 0; g.stops.shift(); if (q.who && !g.sees && heat > 0 && !q.who.gone && d < 2.4 && job.arrests > 1 && Math.random() < 0.45) nab(g, q.who); }
    }

    // ------------------------------------------------------------------ the fakes: wet, wetter, noticed
    function drying(dt) {
      job.fakes.forEach(function (f) {
        if (!f.done) return; f.group.visible = world.seen(f.p); if (net) f.age = net.age(f); else f.age += dt; var k = (f.age - f.holds) / RUNS, was = f.k; f.wet(k); if (was === 0 && f.k > 0 && side === 'thief') { toast('The paint is running', true); once('run', 'The paint is running. Get out before somebody sees it!'); hud(); }
        check(f); colours(f, dt); if (f.noticed || f.k < 0.1 || (net && side === 'thief')) return; var x = f.p.x + f.p.nx * 0.2, z = f.p.z + f.p.nz * 0.2, on = (net && sees({ x: pos.x, z: pos.z, yaw: o.facing() }, x, z, 6.5, 1.0) > 0) || guards.some(function (g) { return !g.p.gone && sees(g.p, x, z, 6.5, 1.0) > 0; }) || crowd.people.some(function (p) { return !p.guard && !p.walk && !p.ctl && p.leg.place.work === f.p.id && Math.abs(p.x - p.leg.place.x) + Math.abs(p.z - p.leg.place.z) < 0.8; });
        f.seen = on ? f.seen + dt : Math.max(0, f.seen - dt); if (f.seen > 1.6) alarm(f);
      });
    }
    // a copy with something clearly the wrong colour (f.flaw): a guard who has it in front of them for a while, close by, sees that, long before it runs.
    // Visitors don't: they have never seen the original. A guard who plays walks up to it and looks
    // From the thief's second level on (rules.hear) a guard walks over to each new copy once, CHECK seconds after it was hung, and an unfinished one that isn't even POOR good is noticed, too
    var CLOSE = 5.5, LONG = 1.8, GLANCE = 1.1;
    function check(f) {
      if (f.checked || !rules.hear || net || side !== 'thief' || f.noticed || f.k > 0 || f.age < CHECK || heat > 0) return; f.checked = true; var x = f.p.x + f.p.nx * 1.6, z = f.p.z + f.p.nz * 1.6, g = guards.filter(function (g) { return !g.p.gone && g.mode === 'round'; }).sort(function (a, b) { return Math.abs(a.p.x - x) + Math.abs(a.p.z - z) - Math.abs(b.p.x - x) - Math.abs(b.p.z - z); })[0]; if (!g) return;
      set(g, 'search'); g.stops = [{ x: x, z: z, t: 3, fake: true, calm: Math.atan2(-f.p.nx, -f.p.nz) }]; toast('A guard goes to look at your copy.');
    }
    function colours(f, dt) {
      if ((!f.flaw && !f.poor) || f.noticed || (net && side === 'thief')) return; var x = f.p.x + f.p.nx * 0.2, z = f.p.z + f.p.nz * 0.2, on = side === 'guard' ? sees({ x: pos.x, z: pos.z, yaw: o.facing() }, x, z, CLOSE, 0.6) > 0.3 : guards.some(function (g) { return !g.p.gone && g.mode !== 'chase' && sees(g.p, x, z, CLOSE, 0.75) > 0; });
      f.eyed = on ? f.eyed + dt : Math.max(0, f.eyed - dt * 0.5); if (f.eyed > (side === 'guard' ? GLANCE : LONG)) alarm(f);
    }
    // tell the player, and what gave it away if it wasn't the running paint
    function noted(f) { toast('A fake has been noticed!', true); if (!net && side === 'thief') once('fake', 'A fake has been noticed! From now on guards who come close know your face.'); if (f && f.flaw && f.k < 0.1) { toastEl.__said = ''; toastEl.textContent = WP.easel.flaw(f.flaw) + ' ' + L.t('It is a fake!'); toastFor = 5; } else if (f && f.poor && f.k < 0.1) toast('A guard looked closely: that copy is too rough!', true); }
    function send(x, z, n) { guards.filter(function (g) { return !g.p.gone && (g.mode === 'round' || g.mode === 'look'); }).sort(function (a, b) { return Math.abs(a.p.x - x) + Math.abs(a.p.z - z) - Math.abs(b.p.x - x) - Math.abs(b.p.z - z); }).slice(0, n).forEach(function (g) { set(g, 'search'); g.stops = [{ x: x, z: z, t: 4, fake: true }]; }); }
    function alarm(f) { if (net) { f.noticed = true; net.did('nt', job.wanted.filter(function (w) { return w.fake === f; })[0]); return; } f.noticed = true; wary = true; noted(f); WP.sound.play('found'); send(f.p.x + f.p.nx * 1.3, f.p.z + f.p.nz * 1.3, 2); hud(); }
    function hang(w) { w.fake = new Fake(o.scene, w.p, net ? net.seed(w) : 7 + Math.floor(Math.random() * 1e6), copyOf(w), side === 'thief' && WP.locker ? WP.locker.paint : null, world.lit(w.p.room)); w.fake.holds = lasting(w.fake.holds); w.fake.poor = !net && side === 'thief' && !!rules.hear && WP.easel.rough(copyOf(w), POOR); job.fakes.push(w.fake); return w.fake; }

    // ------------------------------------------------------------------ the thief's hands
    function target() {
      var best = null, bd = 9, R = o.room(); job.wanted.forEach(function (w) { var d = w.step > 2 || !R || R.id !== w.p.room ? 99 : within(w.p, pos); if (d < bd) { bd = d; best = w; } }); return best;
    }
    function looks(p, w) { return !p.guard && !p.walk && !p.ctl && p.leg.place.work === w.id && Math.abs(p.x - p.leg.place.x) + Math.abs(p.z - p.leg.place.z) < 0.9; }
    function watched(w, but) { return crowd.people.some(function (p) { return p !== but && looks(p, w); }); }
    // stand beside somebody with your fake ready, and in a few seconds they have seen enough and walk on (their timetable alone can keep them there for half a
    // minute). With friends nobody is in the way, since everybody has to have the same visitors: whoever is near is a witness instead (js/online.js)
    var MANNERS = 4, crowded = 0;
    function move(w, dt) { if (!w || w.step !== 2 || w.prog || !watched(w)) { crowded = 0; return; } if ((crowded += dt) < MANNERS) return; crowded = 0; crowd.people.forEach(function (p) { if (!looks(p, w)) return; crowd.floor.places.forEach(function (q) { if (q.work === w.id && p.lately.indexOf(q.n) < 0) p.lately.push(q.n); }); crowd.take(p); crowd.back(p); }); }       // and not straight back to the same painting
    var task = null, out = 0; function atExit(q) { return (pos.x - q.x) * (pos.x - q.x) + (pos.z - q.z) * (pos.z - q.z) <= 1.7; }
    function facing(p) { return Math.atan2(-p.nx, -p.nz); }
    // how many originals are in your own tube
    function mine() { return net ? net.mine() : count(3); }
    function scratch(dt, name, every) { brush -= dt; if (brush <= 0) { brush = every; WP.sound.play(name); } }
    // somebody is after you, and you are at a doorway: shut it. Asked for a little early, it waits until you are through
    function doorway(tap, dt) {
      var after = net ? [] : guards.filter(function (g) { return g.mode === 'chase'; }).map(function (g) { return g.p; }), q = after.length ? doors.offer(pos, after) : null, on = after.length && !q ? doors.ahead(pos, o.vel) : null;
      if (arm && ((arm.t -= dt) < 0 || !after.length)) arm = null; if (tap && (q || on)) arm = { d: q || on, t: 2.5 };
      if (q && arm && arm.d === q) { arm = null; doors.shut(q, rules.hold || 6); WP.sound.play('caught'); toast('That door will hold them for a moment.'); return null; }
      return q || on ? { icon: 'shut', label: q ? 'Shut the door' : 'Shut the door behind you', k: arm ? 1 : 0 } : null;
    }
    function hands(dt) {
      var w = target(), n = mine(), i, q, d, down = o.keys.act, tap = o.keys.tap || down, todo = job.wanted.filter(function (v) { return v.step === 1 && ART.loaded(v.id) && !(net && net.busy(v)); }); task = null; o.keys.tap = false; job.pose = null; act = ''; job.gear.pad = false; job.gear.easel = painting; job.gear.tube = n > 0;       // tap: a quick press is never lost, however slow the frames
      if (!painting && !job.pen && (q = doorway(tap, dt))) { task = q; settle(null, dt); return; }
      if (painting) { act = 'paint'; job.pose = { anim: 'kneel', yaw: null }; settle(null, dt); return; }
      if (job.pen) {
        q = GATES.filter(function (g) { return (pos.x - g.x) * (pos.x - g.x) + (pos.z - g.z) * (pos.z - g.z) < 2.6; })[0]; if (!q) { picking = 0; return; }
        if (down) { picking += dt / (net ? net.LOCK : LOCK); act = 'lock'; job.pose = { anim: 'reach', yaw: Math.atan2(q.x - pos.x, q.z - pos.z) }; scratch(dt, 'pick', 0.55); } else picking = Math.max(0, picking - dt / (net ? net.LOCK : LOCK)); task = { icon: 'lock', label: 'Hold to pick the lock', k: picking };
        if (picking >= 1 && net) { unlock(); o.keys.act = false; job.pose = task = null; act = ''; fade(); net.freed(); return; }
        if (picking >= 1) { unlock(); slip = SLIP; guards.forEach(function (g) { g.idle = g.sus = 0; if (g.mode === 'look') set(g, 'round'); }); o.keys.act = false; job.pose = task = null; act = ''; toast('You are out. Nobody stops you on the way back.'); WP.sound.play('swap'); } return;
      }
      if (n) for (i = 0; i < OUT.length; i++) {
        q = OUT[i]; if ((pos.x - q.x) * (pos.x - q.x) + (pos.z - q.z) * (pos.z - q.z) > 1.7) continue; if (net) { net.did('ou'); job.gear.tube = false; return; }
        job.wanted.forEach(function (v) { if (v.step === 3) { v.step = 4; } }); job.gear.tube = false; if (count(4) === 3) { away(); return; }
        d = count(4); toast(d === 1 ? 'One picture is out of the building.' : 'Two pictures are out of the building.'); WP.sound.play('swap'); hud(); n = 0; break;
      }
      if (w && w.step === 0) {
        task = { icon: 'pencil', label: 'Hold to sketch', k: w.drawn }; if (down) { act = 'sketch'; w.drawn += dt / SKETCH; job.gear.pad = true; job.pose = { anim: 'sketch', yaw: facing(w.p) }; scratch(dt, 'pencil', 0.24); }
        if (w.drawn >= 1 && ART.loaded(w.id)) { if (net) net.did('sk', w); w.step = 1; copyOf(w); o.keys.act = false; job.pose = task = null; act = ''; toast(stage() ? 'Sketched. Now paint it in a quiet corner.' : 'Sketched. On to the next one, or paint this one now.'); WP.sound.play('tap'); hud(); }
      } else if (w && w.step === 2) {
        if (!net) move(w, dt); task = { icon: 'swap', label: 'Hold to swap in your fake', k: w.prog }; if (!net && !w.prog && watched(w)) { task.label = 'Somebody is looking at it'; task.no = true; }
        else if (down) { if (!w.fake) hang(w); act = 'swap'; w.prog += dt / SWAP / (twist ? twist.hang : 1); scratch(dt, 'brush', 0.42); job.pose = { anim: 'reach', yaw: facing(w.p) }; }
      } else if (todo.length && !(!net && count(4) && OUT.some(atExit))) { task = { icon: 'brush', label: !net && stage() === 0 ? todo.length > 1 ? 'Or paint the ones you have' : 'Or paint the one you have' : todo.length > 1 ? 'Paint your copies' : 'Paint your copy', k: 0 }; if (watching(rules.sight || SIGHT)) { task.label = 'Not here: a guard can see you'; task.no = true; } else if (tap) { o.keys.act = false; easel(todo); return; } }
      settle(w, dt);
      if (w && w.prog >= 1 && w.step === 2) {
        w.step = 3; w.fake.done = true; if (net) net.did('sw', w); act = ''; job.pose = task = null; o.keys.act = false; fly(w); w.halo.visible = false; WP.sound.play('swap'); toast((net ? mine() : got()) === 3 ? 'That\u2019s all three. Get out!' : 'Got it. The fake is wet: don\u2019t hang about.'); hud();
      }
      for (i = 0; i < OUT.length; i++) {               // enough for today? The way out takes you with fewer, too, and there it comes before the painting
        q = OUT[i]; ring[i].visible = (net ? mine() : got()) > 0 && !!world.shown[q.room]; if (net || !count(4) || task || !atExit(q)) continue;
        out = down ? out + dt : 0; task = { icon: 'out', label: 'Hold to leave with {n} of 3', n: count(4), k: out / 0.9 }; if (out > 0.9) { away(); return; }
      }
    }
    // let go, and the fake rolls back up
    function settle(w, dt) { job.wanted.forEach(function (v) { if (v.step !== 2 || !v.fake) return; if (!(act === 'swap' && v === w)) v.prog = net ? net.prog(v, dt) : Math.max(0, v.prog - dt / SWAP * 1.6); v.fake.show(v.prog); v.fake.group.visible = world.seen(v.p); }); }
    function easel(todo) {
      painting = true; toastFor = 0; toastEl.classList.remove('on'); o.stop(); o.aside(true); hud();
      WP.easel.lasts = lasting(1); WP.easel.open(todo.map(copyOf), { level: net ? 2 : at(), mix: net ? null : rules.mix, poor: !net && rules.hear ? POOR : 0, done: function (c) { job.wanted.forEach(function (w) { if (w.copy === c && w.step === 1) { if (net) net.painted(w); w.step = 2; } }); toast(stage() === 1 ? 'That will do. Now the next one.' : 'That will do. Now swap it.'); WP.sound.play('swap'); hud(); }, close: function () { painting = false; o.aside(false); hud(); if (!job.card && job.state === 'on') o.go(); } });
    }
    // the original, rolled up, flies into your tube
    var flying = null;
    function fly(w) { var f = w.fake, r = f.roll; r.visible = true; r.updateWorldMatrix(true, false); r.matrixWorld.decompose(r.position, r.quaternion, r.scale); f.group.remove(r); o.scene.add(r); flying = { m: r, t: 0, x: r.position.x, y: r.position.y, z: r.position.z }; }
    function flight(dt) { var f = flying, k; if (!f) return; f.t += dt / 0.5; k = Math.min(1, f.t); k = k * k * (3 - 2 * k); f.m.position.set(f.x + (pos.x - f.x) * k, f.y + (0.75 - f.y) * k + Math.sin(k * PI) * 0.25, f.z + (pos.z - f.z) * k); f.m.rotation.set(0, 0, k * 4.5); f.m.scale.setScalar(1 - k * 0.75); if (f.t >= 1) { o.scene.remove(f.m); f.m.geometry.dispose(); flying = null; } }

    // ------------------------------------------------------------------ the guard's hands: somebody with a ! over them, or else somebody running, or else the nearest person in front of you, never through a wall. While anybody has a !,
    // nobody without one is offered: it would be the wrong one. (Keeping hold of the first one, or taking the one nearest the middle of the screen, was tried: more wrong arrests, tests/guards.js)
    var hold = null, busy = 0, nabbed = null, grip = null, letGo = null;           // letGo: who was being held and got away with the button still down. It takes hold of them again, or of somebody with a !, but of nobody else until it is let go
    function marked(p) { return spots.some(function (s) { return s.p === p; }); }
    // does something the player has been told rule this one out, for every thief still about?
    function odd(p) { return !!book && book.files.every(function (f) { return f.t.caught || book.fits(p, f) < 0; }); }
    function reach(p) { return !(p.guard || p.gone || p.sit > 0.3 || (p.ctl && p.ctl.anim === 'caught') || (p.trip && p.trip.held > crowd.time()) || p.jailed); }
    var FACED = 0.8;      // somebody who isn't doing anything odd is only offered when the guard faces them, or the prompt would come up for everybody who walks by
    function suspect() {
      var a = o.facing(), fx = Math.sin(a), fz = Math.cos(a), best = null, bd = 9, easy;
      crowd.people.forEach(function (p) {
        if (!reach(p)) return; var dx = p.x - pos.x, dz = p.z - pos.z, d = Math.sqrt(dx * dx + dz * dz), look, hot; if (d > (hold && hold.p === p ? 2.1 : 1.45)) return; look = d ? (dx * fx + dz * fz) / d : 1; hot = marked(p); easy = net || hot || (hold && hold.p === p) || (telltale(p) === 'running' && !odd(p));
        if ((easy ? d > 0.8 && look < 0.35 : look < FACED) || (spots.length && !hot) || !line(pos.x, pos.z, p.x, p.z)) return; d -= (hold && hold.p === p ? 1 : 0) + (hot ? 4 : !net && telltale(p) === 'running' && !odd(p) ? 2 : 0) - (book && odd(p) ? 1.5 : 0); if (d < bd) { bd = d; best = p; }
      }); return best;
    }
    function dealt() { if (!nabbed) return; var h = nabbed; nabbed = null; if (h.thief) rogues.lock(h.thief); else crowd.back(h.p); }          // whoever is being held: a thief to the cell, a visitor back to the visit
    // an arm's length between the two, so that nobody stands in anybody and the hand gets to the collar: whoever has room behind them steps
    // back, or you step in. A quick step (glides, in job.step), not from one frame to the next
    var glides = [];
    function apart(p) {
      var dx = p.x - pos.x, dz = p.z - pos.z, d = Math.sqrt(dx * dx + dz * dz), m = 0.95 - d, k; if (d < 0.05) { dx = Math.sin(o.facing()); dz = Math.cos(o.facing()); } else { dx /= d; dz /= d; }
      function free(x, z) { for (k = 0; k < 8; k++) if (MAP.blocked(x + Math.sin(k * PI / 4) * 0.3, z + Math.cos(k * PI / 4) * 0.3)) return false; return true; }
      if (m > 0 && free(p.x + dx * m, p.z + dz * m)) glides.push({ q: p, x: dx * m, z: dz * m }); else if (free(pos.x - dx * m, pos.z - dz * m)) glides.push({ q: pos, x: -dx * m, z: -dz * m });
    }
    function collar(dt) {
      job.pose = null; task = null; if (nabbed) { nabbed.t -= dt; if (nabbed.t <= 0) dealt(); }
      if (busy > 0) { busy -= dt; job.pose = { anim: 'reach', two: !net, yaw: grip ? Math.atan2(grip.x - pos.x, grip.z - pos.z) : nabbed ? Math.atan2(nabbed.p.x - pos.x, nabbed.p.z - pos.z) : null }; return; }
      var p = suspect(); if (!o.keys.act) letGo = null; else if (hold && hold.k > 0 && hold.p !== p) letGo = hold.p; if (!p) { hold = null; return; } if (!hold || hold.p !== p) hold = { p: p, k: 0 }; hold.k = o.keys.act && (!letGo || letGo === p || marked(p)) ? hold.k + dt / GRAB : 0; task = { icon: 'hand', label: LOOKS[p.id] ? 'Hold to arrest: {n}' : 'Hold to arrest', n: LOOKS[p.id] && L.t(LOOKS[p.id]), k: hold.k }; if (hold.k < 1) return;
      if (net) { hold = null; task = null; o.keys.act = false; busy = 1.1; grip = p; net.arrest(p); return; }
      var r = rogues.of(p), left; hold = null; task = null; o.keys.act = false; busy = 1.1; job.arrests--; crowd.take(p); p.flee = null; p.go = 0; p.pad = p.easel = false; p.ctl.face = Math.atan2(pos.x - p.x, pos.z - p.z); p.ctl.anim = 'caught'; dealt(); apart(p); nabbed = { p: p, t: 2.4, thief: r };
      if (r) { left = rogues.catch(r); WP.sound.play('got'); if (job.tip && job.tip.who === p) job.tip = null; if (!left) { end('won', 2, { anim: 'reach', two: true, yaw: Math.atan2(p.x - pos.x, p.z - pos.z) }); hud(); return; } forget(); toast('Got one. The other is still in here.'); }
      else { toast(job.known.indexOf(p.id) >= 0 ? 'That was a visitor! Many wear the same. See them do it first.' : p.tube ? 'That was a visitor! Plenty of them carry a tube.' : 'That was a visitor!', true); WP.sound.play('oops'); crowd.panic(p.x, p.z, 15, p); rogues.scare(p.x, p.z, 15); }
      hud(); if (job.arrests < 1) end('lost', 2.2);
    }
    // What gives a thief away, as somebody can see it: visitors never do any of this. On the first two levels (rules.show) whoever you see at it gets
    // a ! over their head and a line on the card for a few seconds, so a new guard learns what to look for. No help on the others, or with friends
    var book = null, spots = [], SPOT = 3.5, taught = {};
    // the first time in a round that you see each of them, one line about it (the first level only: it is the lesson)
    var LESSON = { drawing: 'Visitors never draw. That is the thief: hold {key} beside them!', painting: 'Visitors never paint. That is the thief: hold {key} beside them!', 'hands on a painting': 'Visitors never touch the pictures. That is the thief!', 'in a staff room': 'Visitors never go in there. That is the thief!', running: 'Visitors never run. That is the thief: go!', 'leaving wet footprints': 'Wet paint on their shoes. That is the thief!' };
    function lesson(why) { if (taught[why] || toastFor > 2.4) return; taught[why] = 1; toast(L.t(LESSON[why]).replace('{key}', document.body.classList.contains('touch') ? L.t('the hand button') : 'F')); }
    function telltale(p) {
      if (p.guard || p.gone || p.jailed || p.flee || (p.ctl && p.ctl.anim === 'caught')) return ''; var R = MAP.at(p.x, p.z);
      return p.pad ? 'drawing' : p.easel ? 'painting' : p.ctl && p.ctl.anim === 'reach' ? 'hands on a painting' : R && R.staff ? 'in a staff room' : p.ctl && p.go > 2.64 && !(crowd.wild > 0) ? 'running' : rogues && rogues.wet && rogues.wet(p) ? 'leaving wet footprints' : '';
    }
    function spotting() {
      spots = spots.filter(function (s) { return job.time < s.till && !s.p.jailed && !s.p.gone && !(s.p.ctl && s.p.ctl.anim === 'caught'); }); if (!rules.show || net) return; var eye = { x: pos.x, z: pos.z, yaw: o.facing() };
      crowd.people.forEach(function (p) { var why = telltale(p), s; if (!why || !sees(eye, p.x, p.z, 13 * dim(p.x, p.z), 0.85)) return; s = spots.filter(function (q) { return q.p === p; })[0]; if (!s) { if (spots.length > 1) return; spots.push(s = { p: p }); WP.sound.play('look'); } if (rules.thieves === 1) lesson(why); s.why = why; s.till = job.time + SPOT; });
    }
    // another guard saw hands on a picture. By then the thief is running (js/rogues.js), so the call is about where to: that room is on the card and the map for a while
    function tellAll(w, p, q) {
      w.told = true; send(w.p.x + w.p.nx * 1.3, w.p.z + w.p.nz * 1.3, 1); ran(p, q); hud();
    }
    function ran(p, q) {
      var R = MAP.room[q.room] || MAP.at(q.x, q.z); WP.sound.play('found'); if (!R) return;
      job.tip = { at: job.time, room: R.id, x: R.cx, z: R.cz, till: job.time + FLED, fled: LOOKS[p.id] || '', who: p }; toast(L.t(rules.renew || net ? 'Radio: a thief is running! {look} \u2192 {room}' : 'A guard shouts: stop, thief! {look} \u2192 {room}').replace('{look}', L.t(LOOKS[p.id] || 'Somebody')).replace('{room}', L.t(R.name)), true);
    }
    // somebody has seen something: which room, on the radio and on the map for a while
    function tip(R, what) { if (job.tip && job.tip.fled && job.tip.till > job.time) return; job.tip = { at: job.time, room: R.id, x: R.cx, z: R.cz, till: job.time + 20 }; toast(what === 'paint' ? 'Radio, {room}: someone is painting.' : 'Radio, {room}: someone is drawing.', false, R.name); WP.sound.play('look'); }
    // a new guard's very first round: one picture was swapped before they came on duty, and nothing could have stopped it. The card sends them to the fake, which is already running, so they have
    // seen what it is all about before the thief they can still catch gets to work
    function early() {
      if (first.w) { var w = first.w, dx = pos.x - w.p.x, dz = pos.z - w.p.z; if (!first.seen && dx * dx + dz * dz < 20 && line(pos.x, pos.z, w.p.x + w.p.nx * 0.4, w.p.z + w.p.nz * 0.4)) { first.seen = true; if (job.tip === first.tip) job.tip = null; toast('This one was gone before you started. What hangs there is a wet fake: that is what to look for.', true); toastFor = 6; } return; }
      if (job.time < first.at) return; var free = job.wanted.filter(function (w) { return !w.step && ART.loaded(w.id) && !rogues.list.some(function (t) { return t.w === w; }); }), c = floor.on('visitor', pos.x, pos.z), q; if (!free.length) { first = null; return; }
      q = free.sort(function (a, b) { return floor.field('visitor', stand(a))[c] - floor.field('visitor', stand(b))[c]; })[0]; copyOf(q); WP.easel.auto(q.copy, 0.95, 0.03); hang(q); q.fake.show(1); q.fake.roll.visible = false; q.fake.done = q.fake.noticed = true; q.fake.age = q.fake.holds + RUNS * 0.45; q.step = 4; q.told = true; first.w = q;
      first.tip = job.tip = { room: q.p.room, x: q.p.x, z: q.p.z, till: job.time + 45, gone: true, mid: stand(q) }; toast('A painting was stolen before you started work!', true); WP.sound.play('found'); hud();
    }
    // ---- witnesses. A visitor who saw something waits for you to come by, for as long as they remember it: walk up and they tell you what
    // the person was wearing (three sorts of visitor, nineteen or so of each, so it is never one name). What you know stays on the card, top left
    // FRESH: how long a call or a witness's room counts as news. After that the card stops sending you there
    // FLED: how long the card and the map show where a thief ran
    var FRESH = 25, FLED = 12; var LOOKS = { milo: 'Blue tee', dev: 'Red hoodie', sam: 'White tee' }, REMEMBER = 70, EARSHOT = 2.8;
    var SAYS = { swap: '\u201c{look}, hands on a painting in {room}.\u201d', sketch: '\u201c{look}, drawing in {room}.\u201d', paint: '\u201c{look}, painting in {room}.\u201d', back: '\u201c{look}, back at the same painting in {room}.\u201d' };
    function told(t, c) { return L.t(t).replace('{look}', L.t(LOOKS[c.id])).replace('{room}', L.t(c.room)); }
    // ---- alone as the guard: js/clues.js decides what they can say
    function seek(p, f) {
      if (job.clues.length > 1 || job.clues.some(function (c) { return c.p === p || c.file === f; }) || !book.next(f)) return false;
      job.clues.push({ p: p, id: f.t.p.id, file: f, t: job.time }); if (!job.asked) { job.asked = true; toast('Somebody saw something. Walk up to them.'); } WP.sound.play('tap'); return true;
    }
    var DEED = { glance: ['\u201cThey keep looking over their shoulder.\u201d', 'Looks back'], prints: ['\u201cThey leave wet footprints.\u201d', 'Wet prints'], back: ['\u201cThey are back at the same painting.\u201d', 'Same painting'], tube: ['\u201cThey carry a tube, and nobody else like them there does.\u201d', 'Has a tube'] };
    function line3(f, n) {
      var w = f.where; return n === 'look' ? L.t('\u201c{look}. I saw them at it.\u201d').replace('{look}', L.t(LOOKS[f.t.p.id])) : n === 'where' ? L.t(w.from ? '\u201cFrom {from} to {room}, just now.\u201d' : '\u201cIn {room}, just now.\u201d').replace('{from}', w.from ? L.t(MAP.room[w.from].name) : '').replace('{room}', L.t(MAP.room[w.room].name)) : L.t(DEED[f.deed.what][0]);
    }
    function heard(f, n, radio) { if (!n) return; if (n === 'where' || (n === 'deed' && f.where && !f.where.gone)) job.tip = null;      // the newest thing known wins: an older call to another room is over
      if (n === 'look' && job.known.indexOf(f.t.p.id) < 0) job.known.push(f.t.p.id); toastEl.__said = ''; toast('x'); toastEl.__said = ''; toastEl.textContent = (radio ? L.t(rules.renew ? 'Radio' : 'Camera') + ': ' : '') + line3(f, n); toastFor = 4.5; WP.sound.play('look'); }
    function phoned(n, f) { heard(f, n, true); }
    // the picture's own alarm: somebody stands too close to it, or is carrying it to the doors
    function beep(w, q) { var R = q ? MAP.room[q.room] : MAP.room[w.p.room]; if (!(job.tip && job.tip.fled && job.tip.till > job.time)) job.tip = { at: job.time, room: R.id, x: q ? q.x : w.p.x, z: q ? q.z : w.p.z, till: job.time + 14 }; toast(q ? 'Alarm! A painting is on its way out: {room}.' : 'Alarm, {room}: somebody is too close to a painting.', true, R.name); WP.sound.play('found'); }
    // another guard near somebody who runs: into their way, which costs them a moment, and the room goes out on the radio
    var HELP = 9, BLOCK = 1.15, LOST = 13;
    function help(t, dt) {
      guards.forEach(function (g) {
        if (g.p.gone || g.mode === 'help') return; var d = Math.sqrt((g.p.x - t.p.x) * (g.p.x - t.p.x) + (g.p.z - t.p.z) * (g.p.z - t.p.z)); if (d > HELP || (d > 3 && !sees(g.p, t.p.x, t.p.z, HELP, 1.3)) || !line(g.p.x, g.p.z, t.p.x, t.p.z)) return;
        set(g, 'help'); g.after = t; g.rest = 0; if (!t.called) { t.called = true; ran(t.p, t.to); }
      });
    }
    function helping(g, dt) {
      var t = g.after, p = g.p, d = Math.sqrt((p.x - t.p.x) * (p.x - t.p.x) + (p.z - t.p.z) * (p.z - t.p.z)); g.rest -= dt; if (t.caught || t.plan !== 'flee' || d > LOST) { set(g, 'round'); return; }
      if (d < BLOCK) { walk(g, 0, 0, dt); if (g.rest <= 0) { g.rest = 7; t.slow = 1.3; } return; } if (g.rest > 5) { walk(g, 0, 0, dt); face(g, Math.atan2(t.p.x - p.x, t.p.z - p.z), dt); return; } go(g, t.p.x + t.vx * 0.4, t.p.z + t.vz * 0.4, CHASE, dt);
    }
    function witness(p, id, what, R) {
      if (!LOOKS[id] || job.clues.length > 1 || job.clues.some(function (c) { return c.p === p; })) return false;
      job.clues.push({ p: p, id: id, what: what, room: R.name, at: R.id, t: job.time }); if (!job.asked) { job.asked = true; toast('Somebody saw something. Walk up to them.'); } WP.sound.play('tap'); return true;
    }
    function listen() {
      job.clues = job.clues.filter(function (c) {
        if (job.time - c.t > (rules.recall || REMEMBER) || c.p.gone || c.p.ctl || c.p.flee) return false; var dx = c.p.x - pos.x, dz = c.p.z - pos.z;
        if (dx * dx + dz * dz > EARSHOT * EARSHOT || !line(c.p.x, c.p.z, pos.x, pos.z)) return true;
        if (c.file) { var n = book.tell(c.file); if (n) heard(c.file, n); else if (c.file.look) heard(c.file, c.file.deed && !c.file.deed.gone ? 'deed' : c.file.where && !c.file.where.gone ? 'where' : 'look'); return false; }
        c.heard = job.time; job.heard = c; if (!net && job.tip && !(job.tip.at > c.t)) job.tip = null; if (job.known.indexOf(c.id) < 0) job.known.push(c.id); toast(told(SAYS[c.what], c)); WP.sound.play('look'); return false;
      });
    }
    // one thief caught: forget whatever was only about them
    function forget() {
      function out(id) { return rogues.list.some(function (t) { return !t.caught && t.p.id === id; }); }
      job.known = job.known.filter(out); job.clues = job.clues.filter(function (c) { return out(c.id); }); if (job.heard && !out(job.heard.id)) job.heard = null;
    }
    function stolen() { hud(); if (count(4) === 3) { WP.sound.play('lost'); end('lost', 1.6); } else { toast(rogues && rules.disguise ? 'A picture has left the building. The thief is changing into a new disguise.' : 'A picture has left the building.', true); WP.sound.play('lost'); } }

    // ------------------------------------------------------------------ one step
    job.step = function (dt) {
      if (dt <= 0) return; glides = glides.filter(function (g) { var k = Math.min(1 - Math.exp(-dt * 13), 1.9 * dt / (Math.sqrt(g.x * g.x + g.z * g.z) + 1e-6)), x = g.x * k, z = g.z * k; g.q.x += x; g.q.z += z; g.x -= x; g.z -= z; return Math.abs(g.x) + Math.abs(g.z) > 0.004; }); flight(dt); if (WP.locker) WP.locker.step(dt); if (net) { job.time = net.time(); net.step(dt); if (!net) return; } kennels(dt); drying(job.state === 'on' ? dt : 0);
      if (net && job.state === 'on') {
        if (side === 'guard') { collar(dt); listen(); settle(null, dt); } else { hands(dt); halos.forEach(function (m, i) { m.material.opacity = 0.62 + 0.3 * Math.sin(job.time * 3); m.visible = job.wanted[i].step < 3 && world.seen(job.wanted[i].p); }); }
      } else if (job.state === 'on' && side === 'guard') { job.time += dt; if (first) early(); collar(dt); listen(); spotting(); if (job.state === 'on') { rogues.step(dt); guards.forEach(function (g) { if (g.mode === 'search') search(g, dt); else if (g.mode === 'help') helping(g, dt); }); if (book && job.state === 'on') book.step(dt); if (job.state === 'on' && rules.shuts && job.time >= rules.shuts) { WP.sound.play('lost'); end('shut', 1.4); } } crowd.gawp(null); }
      else if (job.state === 'on') {
        job.time += dt; doors.step(dt, crowd.people, function (id) { return !!world.shown[id]; }); blend = inCrowd(); if (o.speed() > 2.53) broke.calm = true; if (rules.shuts && job.time >= rules.shuts) { WP.sound.play('lost'); end('shut', 1.4); } else hands(dt); if (slip > 0) { if (heat > 0) slip = 0; else if (o.room() && !o.room().staff) slip -= dt; }
        if (job.state === 'on') { noisy(dt); guards.forEach(function (g) { if (job.state === 'on') mind(g, dt); }); if (heat > 0 && !guards.some(function (g) { return g.mode === 'chase'; })) { heat -= dt; if (heat <= 0) { torn = false; guards.forEach(function (g) { if (g.mode === 'search') set(g, 'round'); }); toast('You lost them'); } } }
        var on = guards.some(function (g) { return g.mode === 'chase'; }); crowd.gawp(on || o.speed() > 2.86 ? pos : null); WP.sound.chase(on && job.state === 'on'); halos.forEach(function (m, i) { m.material.opacity = 0.62 + 0.3 * Math.sin(job.time * 3); m.visible = job.wanted[i].step < 3 && world.seen(job.wanted[i].p); });
      } else if (over > 0) {
        guards.forEach(function (g) { if (g.p.ctl && !g.p.gone) walk(g, 0, 0, dt); }); if (job.by) face(job.by, Math.atan2(pos.x - job.by.p.x, pos.z - job.by.p.z), dt);
        over -= dt; if (over <= 0) { var f = next; next = null; f(); }
      }
      if (bars && bars[0].visible) bars.forEach(function (b, i) { var q = GATES[i]; b.position.y = 0.03 + (guards.some(function (g) { return !g.p.gone && Math.abs(g.p.x - q.x) + Math.abs(g.p.z - q.z) < 1.5; }) ? 1.9 : 0); });       // up it goes for a guard
      screen(dt);
    };
    job.faked = function (p) { return side === 'thief' && job.fakes.some(function (f) { return f.done && f.p === p; }); };

    // ------------------------------------------------------------------ on the screen
    var hudEl = $('job'), chips = [], pill = $('watch'), pillT = $('watchT'), pillW = $('watchW'), pillB = $('watchB'), doEl = $('do'), doT = $('doT'), doB = $('doB'), btn = $('doBtn'), use = $('doUse'), toastEl = $('toast'), toastFor = 0, badges = [], V = new T.Vector3();
    guards.forEach(function () { var b = el('i', 'badge'); b.setAttribute('data-noi18n', ''); $('badges').appendChild(b); badges.push(b); });
    // what something means, the first time it happens on a visit, until the last level has been won
    function once(k, t) { if (taught1[k] || net || side !== 'thief' || saved.thief[3] > 0) return false; taught1[k] = true; toast(t, true); toastFor = 5.5; return true; }
    function toast(t, bad, room) { say(toastEl, t); if (room) { toastEl.__said = ''; toastEl.textContent = L.t(t).replace('{room}', L.t(room)); } toastEl.classList.toggle('bad', !!bad); toastEl.classList.add('on'); toastFor = 3.4; }
    // top left: what to do next (a card), then the three pictures, small, with how far each has got, and how many arrests are left
    var aimEl = el('div', 'goal'), aimPic = el('span', 'gpic'), aimN = el('span', 'gstep'), aimT = el('b'), aimS = el('span', 'gsub'), aimW = null, filesEl = el('div', 'files'), aimKey = '', guide = WP.guide({ scene: o.scene, camera: o.camera, view: o.view, floor: floor, pos: pos });
    (function () { var t = el('span', 'gtxt'); aimS.setAttribute('data-noi18n', ''); aimN.setAttribute('data-noi18n', ''); t.appendChild(aimN); t.appendChild(aimT); t.appendChild(aimS); aimEl.appendChild(aimPic); aimEl.appendChild(t); })();
    if (window.ResizeObserver) new ResizeObserver(function () { document.body.style.setProperty('--hud', Math.ceil(hudEl.getBoundingClientRect().bottom) + 'px'); under(); }).observe(hudEl);      // on a phone, messages go below it (wp.css)
    function under() { document.body.style.setProperty('--pill', pill.offsetTop + pill.offsetHeight + 'px'); }
    if (window.ResizeObserver) new ResizeObserver(under).observe(pill);      // and below the pill while it is up, however many lines it takes
    function hud() {
      hudEl.hidden = job.state !== 'on' && job.state !== 'nabbed'; aimKey = ''; if (hudEl.hidden) { guide.to(null); return; } while (hudEl.firstChild) hudEl.removeChild(hudEl.firstChild); chips = []; var a, b, row = el('div', 'chips3'); filesEl.setAttribute('data-noi18n', ''); if (side === 'guard') hudEl.appendChild(aimEl), hudEl.appendChild(filesEl); else hudEl.appendChild(aimEl);
      job.wanted.forEach(function (w) {
        var c = el('div', 'chip'), pic = el('span', 'pic'), mine = side === 'thief', bad = !!(w.fake && w.fake.noticed), s = STEPS[w.step];
        if (!w.thumb) w.thumb = thumb(w.id, 56, 56); c.setAttribute('role', 'img'); c.setAttribute('aria-label', title(w.id)); pic.appendChild(w.thumb); pic.appendChild(el('i', 'dry')); if (mine) { b = el('i', 'step'); b.appendChild(icon(s[0])); pic.appendChild(b); }
        c.appendChild(pic); c.classList.toggle(mine ? 'got' : 'lost', w.step === 4); c.classList.toggle('hung', mine && w.step > 2); c.classList.toggle('bad', bad || (!mine && !!w.told)); row.appendChild(c); chips.push({ el: c, dry: pic.querySelector('.dry'), at: -1 });
      });
      a = el('div', 'cuffs'); if (net) { a.classList.add('both'); pips(a, 'Thieves caught', net.caught(), net.need, 'nab'); } pips(a, 'Arrests left', job.arrests, ARRESTS, 'on'); row.appendChild(a); hudEl.appendChild(row); lead(false);
    }
    function pips(a, name, n, of, cls) { var b = el('span', 'pips'), i; a.appendChild(el('span', '', name)); b.setAttribute('role', 'img'); b.setAttribute('aria-label', n + ' / ' + of); if (of > 4) b.appendChild(el('b', '', n + ' / ' + of)); else for (i = 0; i < of; i++) b.appendChild(el('i', i < n ? cls : '')); a.appendChild(b); }
    // where to stand for a picture, and which of the wanted ones to send the player to: all the sketches first, then the painting, then the swaps
    function stand(w) { if (!w.spot) w.spot = floor.places.filter(function (q) { return q.work === w.id && !q.shut; }).sort(function (a, b) { return within(w.p, a) - within(w.p, b); })[0]; return w.spot; }
    // which step the card and the arrows send you to: all three pictures together (sketch, sketch, sketch, paint ...), until you start
    // doing them one by one; then it is what your furthest one needs, so nobody with a fresh fake in hand is told to go and sketch
    function stage() { var lo = 9, hi = -1; if (net) return net.next(); job.wanted.forEach(function (w) { if (w.step < 4) { lo = Math.min(lo, w.step); hi = Math.max(hi, w.step); } }); return hi < 0 ? 3 : hi === 3 && count(2) ? 2 : hi - lo > 1 ? hi : lo; }
    function nearest(step) { var c = floor.on('visitor', pos.x, pos.z), best = null, bd = 1e9; job.wanted.forEach(function (w) { if (w.step !== step) return; var d = floor.field('visitor', stand(w))[c]; if (!best || d < bd) { bd = d; best = w; } }); return best; }
    function middle(q) { return floor.places.filter(function (p) { return p.room === q.room && !p.shut; }).sort(function (a, b) { return Math.hypot(a.x - q.x, a.z - q.z) - Math.hypot(b.x - q.x, b.z - q.z); })[0]; }      // somewhere to stand near the middle of a room
    var onTo = null;      // the next one to fetch while a picture is already in the tube: the same one until it is sketched, whichever is nearer
    function wearing() { return job.known.map(function (id) { return L.t(LOOKS[id]); }).join(' + '); }
    function lead(chase) {
      var thief = side === 'thief', touch = document.body.classList.contains('touch'), s = 5, w = null, key, t, sub, pic, k, n, rest, hurry, to = null, call = null, at, b;
      if (job.pen) { s = 0; t = 'You are locked in'; sub = touch ? 'Hold the button at a cell door.' : 'Hold F at a cell door.'; pic = 'lock'; }
      else if (!thief && spots.length) { t = 'Stop that one!'; sub = spots.map(function (q) { return (LOOKS[q.p.id] ? L.t(LOOKS[q.p.id]) + ', ' : '') + L.t(q.why); }).join(' + '); pic = 'hand'; }
      else if (!thief) { w = null; call = job.tip && job.tip.till > job.time ? job.tip : null; t = call ? (call.fled ? 'A thief ran this way!' : call.gone ? 'Go and see what they left' : 'Check this room') : job.heard ? 'Look for' : book && (k = book.best()) ? 'Follow the clues' : rules.thieves === 1 ? 'Find the thief' : rogues && rogues.list.some(function (q) { return q.caught; }) ? 'Find the other thief' : 'Find the two thieves'; at = !call && !job.heard && book && k && k.f.where && !k.f.where.gone ? MAP.room[k.f.where.room] : null; if (at && k.n > 2) t = o.room() === at ? 'That one is here' : 'Go and arrest them'; sub = call ? MAP.room[call.room].name : job.heard ? wearing() + (job.known.length > 1 || job.time - job.heard.heard > FRESH * 2 ? '' : ' \u00b7 ' + L.t(job.heard.room)) : book && k ? k.n > 2 && !at ? 'Only the thief fits all three. Arrest them!' : at ? k.n > 2 ? at === o.room() ? 'Only the thief fits all three. Arrest them!' : L.t('{room}. Only the thief there fits all three.').replace('{room}', L.t(at.name)) : L.t('{room}: see who does something odd.').replace('{room}', L.t(at.name)) : job.clues.length ? 'Ask the people with a speech bubble.' : 'More clues will come. Keep your eyes open.' : job.time % 40 > 22 ? 'Thieves draw a picture first, and come back later to swap it.' : 'Visitors never draw, paint, run or go into staff rooms.'; pic = 'hand';
        if (net && !call && !job.heard) { t = net.lost() ? 'A painting is gone!' : net.thieves > 1 ? 'Find the thieves' : 'Find the thief'; if (net.lost()) { sub = 'Stop whoever is carrying it out.'; pic = 'out'; } } }
      else if (net && net.next() > 3) { s = 4; t = 'Nothing left to steal'; sub = 'Your friends are carrying the rest out.'; pic = 'out'; }
      else {
        s = Math.min(3, stage()); n = count(3); rest = !net && n + count(4) < 3; hurry = wary || heat > 0 || job.fakes.some(function (f) { return f.k > 0 || f.noticed; }); k = target(); w = s === 1 || s === 3 ? null : k && k.step === s ? k : aimW && aimW.step === s && job.wanted.indexOf(aimW) >= 0 ? aimW : nearest(s);
        t = ['Go and sketch this', 'Paint your copies', 'Hang your fake here', rest ? hurry ? n > 1 ? 'Take them outside' : 'Take it outside' : n > 1 ? 'Bank them, or go on' : 'Bank it, or go on' : 'Get out!'][s]; sub = s === 1 ? (touch ? 'Tap the brush when no guard is near.' : 'Press F when no guard is near.') : s === 3 ? rest ? hurry ? 'Follow the arrows, then come back for the rest.' : count(0) ? 'The arrows lead to the next painting.' : 'Or paint the next one in a quiet corner.' : 'Follow the arrows to the front steps.' : ''; pic = STEPS[s === 3 ? 3 : s][0];
      }
      aimW = w; key = s + t + (!thief && (job.heard || spots.length || at) ? sub + wearing() : '') + (w ? w.id : call ? call.room + call.till : '') + touch + L.get();
      if (key !== aimKey) {
        aimKey = key; say(aimT, t); aimS.textContent = (!thief && call && call.fled ? L.t(call.fled) + ' \u2192 ' : '') + L.t(w ? MAP.room[w.p.room].name : sub) + (!thief && job.heard && call && !call.fled ? ' \u00b7 ' + L.t('Look for') + ': ' + wearing() : ''); aimN.textContent = thief && !job.pen && s < 4 ? L.t('Step {n} of 4').replace('{n}', s + 1) : ''; while (aimPic.firstChild) aimPic.removeChild(aimPic.firstChild);
        if (w) { if (!w.goal) w.goal = thumb(w.id, 72, 72); aimPic.appendChild(w.goal); } else aimPic.appendChild(icon(pic)); aimPic.classList.toggle('sym', !w); aimEl.classList.remove('new'); void aimEl.offsetWidth; aimEl.classList.add('new');
      }
      if (!chase && !painting && !job.pen && !job.card) {
        if (w) { k = stand(w); to = { key: 'w' + w.id + s, x: k.x, z: k.z, place: k, at: [w.p.x, w.p.y + ART.WORKS[w.id].h / 2 + 0.34, w.p.z], icon: thief ? STEPS[s][0] : 'hand' }; }
        else if (!thief && !call && book && (k = book.best()) && k.f.where && !k.f.where.gone) { b = k.f.where; k = b.mid || (b.mid = middle({ room: b.room, x: MAP.room[b.room].cx, z: MAP.room[b.room].cz })); if (k) to = { key: 'c' + b.room, x: k.x, z: k.z, place: k, at: [k.x, 1.9, k.z], icon: 'hand' }; }
        else if (call) { k = call.mid || (call.mid = middle(call)); if (k) to = { key: 'r' + call.room, x: k.x, z: k.z, place: k, at: [k.x, 1.9, k.z], icon: 'hand' }; }
        else if (thief && s === 3 && rest && !hurry && count(0)) { w = onTo = onTo && onTo.step === 0 && job.wanted.indexOf(onTo) >= 0 ? onTo : nearest(0); k = stand(w); to = { key: 'w' + w.id + 0, x: k.x, z: k.z, place: k, at: [w.p.x, w.p.y + ART.WORKS[w.id].h / 2 + 0.34, w.p.z], icon: STEPS[0][0] }; }
        else if (thief && s === 3) to = { key: 'out', x: OUT[0].x, z: OUT[0].z, at: [OUT[0].x, 1.5, OUT[0].z], icon: 'out' };
      }
      guide.to(to); files();
    }
    // what you know, thief by thief: it stays there, and what no longer holds is crossed out before it goes
    function files() {
      var on = book && job.state === 'on' ? book.files.filter(function (f) { return !f.t.caught && (f.look || f.where || f.deed); }) : [], key = on.map(function (f) { return [f.look && f.t.p.id, f.where && f.where.room + !!f.where.gone, f.deed && f.deed.what + !!f.deed.gone].join(); }).join('|') + L.get(); if (key === filesEl.__k) return; filesEl.__k = key; while (filesEl.firstChild) filesEl.removeChild(filesEl.firstChild); filesEl.hidden = !on.length;
      on.forEach(function (f) { var r = el('div'); if (f.look) r.appendChild(el('span', '', L.t(LOOKS[f.t.p.id]))); if (f.where) r.appendChild(el(f.where.gone ? 's' : 'span', '', L.t(MAP.room[f.where.room].name))); if (f.deed) r.appendChild(el(f.deed.gone ? 's' : 'span', '', L.t(DEED[f.deed.what][1]))); for (var i = r.childNodes.length - 1; i > 0; i--) r.insertBefore(document.createTextNode(' '), r.childNodes[i]); filesEl.appendChild(r); });
    }
    var asks = [0, 1].map(function () { var b = el('i', 'badge ask', '\u2026'); b.setAttribute('data-noi18n', ''); $('badges').appendChild(b); return b; });
    // who still fits two clues: only on the first level, in the first two rounds as the guard, to show how the clues work
    var maybe = [0, 1, 2].map(function () { var b = el('i', 'badge ask may', '?'); b.setAttribute('data-noi18n', ''); $('badges').appendChild(b); return b; });
    var caughtAt = [0, 1].map(function () { var b = el('i', 'badge hot', '!'); b.setAttribute('data-noi18n', ''); $('badges').appendChild(b); return b; });
    // the person the guard has by the collar: a hand over their head and a ring round their feet, so it is plain who it will be
    var grab = el('i', 'badge grab'), foot = new T.Mesh(new T.RingGeometry(0.4, 0.52, 40), new T.MeshBasicMaterial({ color: 0xffc62e, transparent: true, depthWrite: false })); grab.appendChild(icon('hand')); $('badges').appendChild(grab); foot.rotation.x = -PI / 2; foot.renderOrder = 1.7; foot.visible = false; o.scene.add(foot);
    // the nearest guard in this room, or coming this way from the next
    function walkingUp(dt) {
      var best = null, bd = CLOSE_BY, R = o.room(); guards.forEach(function (g) { var d = Math.sqrt(near(g)), in_ = MAP.at(g.p.x, g.p.z) === R, by = ((g.was || d) - d) / Math.max(dt, 1e-3); g.was = d; g.nears = (g.nears || 0) + (clamp(by, -3, 3) - (g.nears || 0)) * Math.min(1, dt * 4); if (!g.p.gone && d < bd && (in_ || (d < 6.5 && g.nears > 0.4))) { bd = d; best = g; } }); return best;
    }
    var edge = $('near'); function sideOf(p) { V.set(p.x, 1, p.z).applyMatrix4(o.camera.matrixWorldInverse); return Math.abs(V.x) > Math.abs(V.z) * 0.6 ? (V.x > 0 ? 'right' : 'left') : V.z < 0 ? 'top' : 'bottom'; }
    // a mark over somebody's head, or at the edge of the screen on their side
    var mark = { x: 0, y: 0 };
    function pin(b, p, size, up) {
      var cam = o.camera, x, y, off, a; V.set(p.x, up || 1.95, p.z).applyMatrix4(cam.matrixWorldInverse); off = V.z > -0.2; V.applyMatrix4(cam.projectionMatrix); x = V.x; y = -V.y; if (off) { x = -x; y = 1; }
      off = off || Math.abs(x) > 0.94 || y < -0.9 || y > 0.9; if (off) { a = Math.max(Math.abs(x) / Math.min(0.9, 1 - 2 * ((o.view.in || 0) + 24) / o.view.w), Math.abs(y) / 0.62, 1e-6); x /= a; y /= a; }
      a = 24 * size; mark.x = (x + 1) * o.view.w / 2; mark.y = (y + 1) * o.view.h / 2; var wide = a, tall = a;
      if (b.classList.contains('tag')) { if (!b.__wide) b.__wide = b.offsetWidth / 2; wide = Math.max(a, b.__wide * size); tall = 14 * size; mark.x = clamp(mark.x, wide + 6, o.view.w - wide - 6); }        // a friend's name (js/online.js)
      WP.keep(mark, wide, tall, wide, tall + (b.__far ? 26 : 0), !off, WP.keep.pin);
      b.style.transform = 'translate(' + mark.x.toFixed(1) + 'px,' + mark.y.toFixed(1) + 'px) translate(-50%,-50%) scale(' + size.toFixed(2) + ')'; if (b.__off !== off) { b.__off = off; b.classList.toggle('off', off); }
    }
    function screen(dt) {
      var on = job.state === 'on', thief = side === 'thief', best = null, chase = false, i, g, b, x, y, z, off, cam = o.camera, W = o.view.w, H = o.view.h, a;
      x = on && rules.shuts ? clock(Math.max(0, Math.ceil(rules.shuts - job.time))) : ''; if (shutsIn.__x !== x) { shutsIn.__x = x; shutsIn.hidden = !x; shutsIn.textContent = x ? L.t('Shuts') + ' ' + x : ''; shutsIn.classList.toggle('soon', rules.shuts - job.time < 60); if (x === '1:00') toast('The museum shuts in one minute.', true); }
      if (toastFor > 0 && (toastFor -= dt) <= 0) toastEl.classList.remove('on');
      if (thief) job.wanted.forEach(function (w, n) { var c = chips[n]; if (!c || w.step < 3 || !w.fake) return; x = Math.round(clamp(1 - w.fake.age / (w.fake.holds + RUNS * 0.1), 0, 1) * 50); if (x !== c.at) { c.at = x; c.dry.style.transform = 'scaleX(' + x / 50 + ')'; c.el.classList.toggle('runs', x === 0); } });
      for (i = 0; i < 2; i++) {                           // the visitors with something to tell; two the same way share one mark
        g = on && !thief && !job.card && job.clues[i]; b = asks[i]; if (b.__on !== !!g) { b.__on = !!g; b.classList.toggle('on', !!g); } if (!g) continue; z = Math.round(Math.hypot(g.p.x - pos.x, g.p.z - pos.z)); z = z > 4 ? z + ' m' : ''; if (b.__far !== z) { b.__far = z; b.setAttribute('data-far', z); } pin(b, g.p, 0.85); if (!i) { x = mark.x; y = mark.y; } else { z = Math.abs(mark.x - x) < 40 && Math.abs(mark.y - y) < 40; if (b.__same !== z) { b.__same = z; b.classList.toggle('same', z); } }
      }
      z = on && book && !job.card && at() === 0 && saved.guardRounds < 3 && !spots.length && (g = book.best()) && g.n > 1 ? crowd.people.filter(function (p) { return p.shown && book.fits(p, g.f) >= g.n && line(pos.x, pos.z, p.x, p.z); }) : [];
      for (i = 0; i < 3; i++) { g = z[i]; g = g && g !== (hold && hold.p) ? g : null; b = maybe[i]; if (b.__on !== !!g) { b.__on = !!g; b.classList.toggle('on', !!g); } if (g) pin(b, g, 0.8, (g.fig ? g.fig.height : 1.5) + 0.4); }
      g = on && !thief && !job.card && !!hold && task && task.icon === 'hand' && hold.p; if (grab.__on !== !!g) { grab.__on = !!g; grab.classList.toggle('on', !!g); } foot.visible = !!g; if (g) { foot.position.set(g.x, 0.055, g.z); pin(grab, g, 0.9, (g.fig ? g.fig.height : 1.5) + 0.22); }
      for (i = 0; i < 2; i++) { g = on && !thief && !job.card && spots[i]; b = caughtAt[i]; g = g && g.p !== (hold && hold.p) ? g.p : null; if (b.__on !== !!g) { b.__on = !!g; b.classList.toggle('on', !!g); } if (g) pin(b, g, 1, (g.fig ? g.fig.height : 1.5) + 0.45); }
      for (i = 0; i < guards.length; i++) {
        g = guards[i]; b = badges[i]; if (g.mode === 'chase') chase = true; if (!best || g.sus > best.sus) best = g;
        z = thief && !g.p.gone && ((on && (g.mode === 'chase' || g.sus > 0.08 || (g.mode === 'search' && g.p.shown))) || g === job.by);
        if (b.__on !== z) { b.__on = z; b.classList.toggle('on', z); } if (!z) continue;
        x = g.mode === 'chase' || g === job.by ? '!' : '?'; if (b.__x !== x) { b.__x = x; b.textContent = x; b.classList.toggle('hot', x === '!'); }
        pin(b, g.p, 0.75 + 0.35 * g.sus);
      }
      if (on) lead(chase); else guide.to(null); guide.step(dt);
      // one line at the top: only when somebody minds
      x = !on || !thief ? '' : chase ? 'Run!' : best && best.sus > 0.08 && best.sees ? 'A guard is watching you' : heat > 0 ? (blend ? 'Hidden in the crowd' : 'They are looking for you') : best && best.sus > 0.08 ? 'A guard is watching you' : '';
      z = !x ? '' : chase ? 'Get through a door, or in among visitors' : x === 'A guard is watching you' ? best.minds ? best.why : 'Act like a visitor' : 'Stay close to the visitors';
      if (!x && on && thief && !net && slip > 0 && !job.pen && guards.some(function (g) { return !g.p.gone && near(g) < 36 && line(g.p.x, g.p.z, pos.x, pos.z); })) { x = 'They let you go'; z = 'Back to the other visitors'; }
      // painting, you cannot see who walks up: say so before they can see you, with a mark on the edge of the screen on their side
      g = on && thief && !net && painting ? walkingUp(dt) : null; if (g && !closeTo && closeFor <= 0) WP.sound.play('near'); if (g) closeFor = 3; else closeFor -= dt; closeTo = g;
      y = g ? sideOf(g.p) : ''; if (edge.__s !== y) { edge.__s = y; edge.className = y; } if (g && !x) { x = 'A guard is close'; z = 'Fold it away, or be quick'; }
      if (net) { chase = on && thief && !!act && act !== 'lock' && watching(11); x = chase ? 'A guard can see you' : ''; z = x ? 'Stop, and act like a visitor' : ''; }
      if (pill.__x !== x) { pill.__x = x; pill.classList.toggle('on', !!x); pill.classList.toggle('hot', chase); pill.classList.toggle('safe', x === 'Hidden in the crowd' || x === 'They let you go'); if (x) say(pillT, x); } if (x && z) say(pillW, z); if (z === 'They know your face') once('face', 'They know your face: keep your distance, or stand with two visitors.');
      if (x) { y = chase ? 1 : x === 'A guard is watching you' ? best.sus : x === 'A guard is close' ? 1 - Math.sqrt(near(g)) / CLOSE_BY * 0.9 : heat / HEAT; pillB.style.transform = 'scaleX(' + y.toFixed(3) + ')'; }
      // the action: a key and a line on a computer, a round button on a phone
      var t = on ? task : null; if (!!t !== doEl.__on) { doEl.__on = !!t; doEl.classList.toggle('on', !!t); btn.classList.toggle('on', !!t); document.body.classList.toggle('doing', !!t); }
      if (t) { say(doT, t.n ? t.label.replace('{n}', t.n) : t.label); doEl.classList.toggle('no', !!t.no); btn.classList.toggle('no', !!t.no); if (btn.__i !== t.icon) { btn.__i = t.icon; use.setAttribute('href', '#i-' + t.icon); } if (btn.__l !== t.label + t.n) { btn.__l = t.label + t.n; btn.setAttribute('aria-label', L.t(t.label).replace('{n}', t.n || '')); } x = Math.round(Math.min(1, t.k || 0) * 100); if (x !== doEl.__k) { doEl.__k = x; doB.style.transform = 'scaleX(' + x / 100 + ')'; btn.style.setProperty('--k', x); } }
      if (net) net.tags(pin);
    }

    // ---- the button on a phone
    function press(on) { return function (e) { e.preventDefault(); o.keys.act = on; if (on) o.keys.tap = true; if (on && btn.setPointerCapture) try { btn.setPointerCapture(e.pointerId); } catch (err) {} btn.classList.toggle('down', on); }; }
    btn.addEventListener('pointerdown', press(true)); ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(function (n) { btn.addEventListener(n, press(false)); }); btn.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    // ------------------------------------------------------------------ the cards
    var lvls = $('levels'), lvlT = $('lvlT'), shutsIn = $('shutsIn'), opened = false;
    function level(i) { lvl = saved[side + 'At'] = i; rules = LEVELS[side][i]; keep(); }
    // what is stored may be further on than this page, when the game is open in two tabs: whatever was won there stays
    function keep() {
      var was = levels(), less = function (s) { return saved[s].map(function (t, i) { var q = was[s][i]; return t && q ? Math.min(t, q) : t || q; }); }, both = function (k) { return saved.did[k].concat(was.did[k].filter(function (id) { return saved.did[k].indexOf(id) < 0; })); }, most = function (k) { return Math.max(saved[k], was[k]); };
      stored('wetpaint:levels', JSON.stringify({ thief: less('thief'), guard: less('guard'), thiefAt: saved.thiefAt, guardAt: saved.guardAt, guardRounds: Math.min(9, most('guardRounds')), thiefRounds: Math.min(9, most('thiefRounds')), did: { t: both('t'), g: both('g'), w: both('w') }, kept: saved.kept.map(function (v, i) { return v || was.kept[i]; }), favours: most('favours') || undefined }));
    }
    function won(s, i) { return saved[s][i] > 0 || (s === 'guard' && saved.kept[i] > 0); }
    function asked() { return !net && !!wish && (day || (lvl === LEVELS[side].length - 1 && won(side, lvl))) && wish[side]; }
    function granted() { var w = wish[side]; return w.id === 'sure' ? job.arrests === ARRESTS - rogues.list.filter(function (q) { return q.caught; }).length : w.id === 'swift' ? job.time <= 180 : w.id === 'whole' ? !count(4) : w.id === 'fine' ? job.wanted.every(function (w) { return w.copy && w.copy.like >= 0.9; }) : w.id === 'quiet' ? !job.fakes.some(function (f) { return f.noticed; }) : w.id === 'quick' ? job.time <= 240 : !broke[w.id]; }
    // one count for everything there is to do: the levels and the twists on both sides, and the wishes
    function did() { var n = saved.did.t.length + saved.did.g.length + saved.did.w.length; ['thief', 'guard'].forEach(function (s) { LEVELS[s].forEach(function (_, i) { if (won(s, i)) n++; }); }); return n; }
    function ofAll(t) { return L.t(t).replace('{n}', did()).replace('{m}', LEVELS.thief.length + LEVELS.guard.length + 2 * WP.twist.ALL.length + WISHES.length + ORDERS.length); }
    function tally() { var t = WP.daily.streak(); $('doneN').textContent = did() ? ofAll('{n} of {m} done') : ''; $('rowN').textContent = t > 1 ? L.t('{n} days in a row.').replace('{n}', t).replace(/\.$/, '') : ''; }
    function note(k, id) { if (saved.did[k].indexOf(id) < 0) saved.did[k].push(id); }
    function steps() {                                  // one button a level: its number, and your best time or a lock
      while (lvls.firstChild) lvls.removeChild(lvls.firstChild);
      LEVELS[side].forEach(function (q, i) {
        var b = el('button'), ok = unlocked(saved, side, i), t = saved[side][i], s = el('span', '', ok && t ? clock(t) : won(side, i) ? '\u2713' : ''); b.type = 'button'; b.disabled = !ok; b.setAttribute('aria-pressed', !day && i === lvl); b.appendChild(el('b', '', String(i + 1))); s.setAttribute('data-noi18n', ''); if (!ok) s.appendChild(icon('shut')); b.appendChild(s);
        b.setAttribute('aria-label', L.t('Level {n}').replace('{n}', i + 1) + ', ' + L.t(q.name) + ', ' + (!ok ? L.t('locked') : t ? L.t('best {t}').replace('{t}', clock(t)) : won(side, i) ? L.t('won') : L.t('not won yet')));
        b.addEventListener('click', function () { if (i === lvl && !day) return; WP.sound.play('tap'); var far = rules.far, was = day; day = null; level(i); if (was || !far !== !rules.far) list(); else { words(); prepare(); } lvls.children[i].focus({ preventScroll: true }); }); lvls.appendChild(b);
      });
      var b = el('button', 'day'), free = won(side, 0) || won(side, 1), s = el('span', 'txt', L.t('Today')), t = free && WP.daily.rec(side, day && day.day), a = asked(), ask2 = a && L.t(side === 'thief' ? 'A collector asks: {x}.' : 'The director asks: {x}.').replace('{x}', L.t(a.what)); b.type = 'button'; b.disabled = !free; b.setAttribute('aria-pressed', !!day); b.appendChild(icon(free ? 'day' : 'shut')); s.setAttribute('data-noi18n', ''); b.appendChild(s); if (free && WP.daily.done(side, day && day.day)) { s = el('span', '', '\u2713'); s.setAttribute('data-noi18n', ''); b.appendChild(s); }
      b.setAttribute('aria-label', L.t('Round of the day') + (!free ? ', ' + L.t('win level 1 first') : WP.daily.done(side, day && day.day) ? ', ' + L.t('won') : '')); b.addEventListener('click', function () { if (day) return; WP.sound.play('tap'); day = true; list(); lvls.lastChild.focus({ preventScroll: true }); }); lvls.appendChild(b); tally(); $('other').hidden = !!day;
      lvlT.__said = ''; say(lvlT, day ? L.t(rules.name) + '. ' + ask2 + (t ? ' ' + L.t('Best today: {t}.').replace('{t}', clock(t)) : '') : ask2 ? ask2 : L.t(rules.name) + '. ' + L.t(rules.what));
    }
    var card = $('jobCard'), top = card, pics = $('cardPics'), sides = [$('sideThief'), $('sideGuard')];
    function open(which) { shut(); top = which || card; job.card = true; top.hidden = false; document.body.classList.add('carded'); o.stop(); hudEl.hidden = true; pill.classList.remove('on'); pill.__x = ''; doEl.classList.remove('on'); btn.classList.remove('on'); doEl.__on = false; document.body.classList.remove('doing'); toastEl.classList.remove('on'); badges.forEach(function (b) { b.classList.remove('on'); b.__on = false; }); }
    function shut() { job.card = false; top.hidden = true; document.body.classList.remove('carded'); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); }
    function fill(end) {
      while (pics.firstChild) pics.removeChild(pics.firstChild);
      job.wanted.forEach(function (w) { pics.appendChild(shown(w, end ? ((w.step === 4) === (side === 'thief') ? 'got' : 'not') : '', end ? side === 'thief' ? 'Your fake: {n}%' : 'Their fake: {n}%' : '')); });
    }
    // what started the chase that ended it
    var GAVE = { 'Hands off the pictures': 'A guard saw your hands on a picture.', 'You can\u2019t paint in here': 'A guard saw you painting.', 'Staff only': 'A guard saw you in the staff rooms.', 'This room is closed': 'A guard saw you in the closed room.', 'No running in here': 'A guard saw you running.', 'What are you drawing?': 'A guard saw you drawing.', 'They know your face': 'Somebody noticed a fake, and then a guard knew your face.', known: 'A guard knew your face from before.' };
    function clock(t) { t = Math.floor(t); return Math.floor(t / 60) + ':' + (t % 60 < 10 ? '0' : '') + t % 60; }
    function words() {                                  // the list, told to a thief or to a guard
      var thief = side === 'thief'; card.className = 'list ' + side + (day ? ' day' : '') + (asked() ? ' asks' : ''); say($('cardT'), thief ? 'Steal these 3 paintings' : rules.thieves === 1 ? 'Catch them by closing' : 'Catch both by closing'); say($('cardS'), thief ? 'Swap each one for a fake you paint yourself. Act like a visitor.' : rules.thieves === 1 ? 'One of the visitors is a thief, after these 3 paintings.' : 'Two of the visitors are thieves, after these 3 paintings. 3 arrests: one mistake at most.'); if (day) say($('cardS'), 'The round of the day: the same for everybody.'); say($('go'), 'Play'); say($('other'), 'Other paintings'); say($('looks'), thief ? 'Change character' : 'Change uniform');
      sides[0].setAttribute('aria-pressed', thief); sides[1].setAttribute('aria-pressed', !thief); steps(); today(true); fits();
    }
    function today(on) { var t = $('twist'); t.hidden = !on || !twist; if (twist) t.textContent = twist.line(); }
    function openList() { open(); words(); fill(false); fits(); $('go').focus({ preventScroll: true }); }
    sides.forEach(function (b, i) { b.addEventListener('click', function () { WP.sound.play('tap'); var was = side, far = rules.far; side = i ? 'guard' : 'thief'; if (was !== side) { lvl = saved[side + 'At']; if (day && !won(side, 0) && !won(side, 1)) { day = null; far = -1; } rules = LEVELS[side][at()]; } if (job.state === 'list') { if (far === -1 || (!day && !far !== !rules.far)) list(); else { words(); prepare(); } } }); });
    function best(key) { var v = parseFloat(stored(key)); return v > 0 && isFinite(v) ? v : 0; }        // a damaged time counts as none
    var ending = null;                                  // says how it ended, again, when the language changes
    function openEnd() {
      var thief = side === 'thief', n = count(4), seen = job.fakes.filter(function (f) { return f.noticed; }).length, safe = !thief && job.state === 'shut' && !n, one = !thief && rogues && rogues.list.length > 1 && rogues.list.some(function (q) { return q.caught; }), held = safe && one, ok = job.state === 'away' || job.state === 'won' || held, key = thief ? 'wetpaint:best' : 'wetpaint:best-guard', all = ok && !held && (thief ? n === 3 : true), old = best(key), was = day ? WP.daily.rec(side, day.day) : saved[side][lvl], run_ = WP.daily.done(side, day && day.day), ask1 = (all || held) && asked(), rec = all && (!was || job.time < was), on = got(), t, s; calm(); job.pose = null;
      if (all && (!old || job.time < old)) stored(key, job.time.toFixed(1)); opened = false; if (day && (all || held)) WP.daily.won(side, all ? job.time : 0, day.day); if ((all || held) && twist) note(thief ? 't' : 'g', twist.id); if (!day && (rec || held)) { opened = lvl < 3 && !unlocked(saved, side, lvl + 1); if (rec) saved[side][lvl] = Math.round(job.time * 10) / 10; else saved.kept[lvl] = 1; level(lvl); } open(); today(false); card.className = (ok || safe ? 'end ' : 'end bad ') + side + (day ? ' day' : '');
      if (held) { t = 'All three are safe'; s = 'Closing time: nothing got out, and one of the two is in the cell.'; } else if (safe) { t = 'Closing time'; s = rules.thieves === 1 ? 'All three are safe, but the thief got away. Catch them before closing.' : 'All three are safe, but both thieves got away. Catch them before closing.'; } else if (job.state === 'shut' && !thief) { t = 'Closing time'; s = rules.thieves === 1 ? 'The museum shut before you caught the thief. {n} of the three pictures got out.' : 'The museum shut before you caught them both. {n} of the three pictures got out.'; } else if (job.state === 'shut') { t = 'Closing time'; s = 'The museum shut with you still inside. You had {n} of the three.'; n = on; } else if (thief) { t = !ok ? 'Caught!' : all && !seen && !wary ? 'Away clean' : 'You got away'; s = !ok ? 'That was their last arrest. You had {n} of the three.' : all ? (seen ? 'All three. They know by now, but you are gone.' : wary ? 'All three. They know your face by now, but you are gone.' : 'All three, and nobody noticed a thing.') : 'You left with {n} of the three.'; n = ok ? n : on; }
      else { t = ok ? 'Case closed' : n === 3 ? 'They got away' : 'Out of arrests'; s = ok ? (rules.thieves === 1 ? (n ? 'The thief is caught. {n} of the three pictures got out first.' : 'The thief is caught, and all three pictures are here.') : n ? 'Both thieves. {n} of the three pictures got out first.' : 'Both thieves, and all three pictures are here.') : n === 3 ? 'All three pictures are gone. Thieves wait until you look away.' : 'There was still a thief in the building. Wait until you see them at it.'; }
      var good = ask1 && granted(); if (good) { saved.favours++; note('w', ask1.id); } if (all || held) keep(); tally(); var row = day && (all || held) && !run_ ? WP.daily.streak() : 0; if (ok) one = false; say($('cardT'), t); var gave = job.state === 'caught' && GAVE[job.gave], up = opened && lvl + 2; ending = function () { $('cardS').__said = ''; say($('cardS'), (gave ? L.t(gave) + ' ' : '') + L.t(s).replace('{n}', n) + (one ? ' ' + L.t('You caught one of the two.') : '') + (up ? ' ' + L.t('Level {n} is open.').replace('{n}', up) : '') + (!ask1 ? '' : ' ' + (good ? L.t(thief ? 'The collector is delighted.' : 'The director is delighted.') + ' ' + L.t('Wishes granted: {n}.').replace('{n}', saved.favours) : L.t(thief ? 'The collector had asked: {x}.' : 'The director had asked: {x}.').replace('{x}', L.t(ask1.what)))) + (row > 1 ? ' ' + L.t('{n} days in a row.').replace('{n}', row) : '')); }; ending(); fill(true);
      $('sTime').textContent = clock(job.time); say($('sWhat'), thief ? 'Fakes noticed' : 'Pictures stolen'); $('sSeen').textContent = thief ? seen : count(4); $('other').hidden = !!day; say($('sBestT'), day ? 'Best today' : thief ? 'Best for all three' : 'Quickest case'); $('sBest').textContent = rec ? clock(job.time) : was ? clock(was) : '\u2013'; $('sNew').hidden = !rec; say($('go'), opened ? 'Next level' : 'Play again'); say($('other'), 'Same paintings'); $('go').focus({ preventScroll: true });
      if (WP.locker) WP.locker.done({ side: side, ok: ok, ids: thief ? job.wanted.filter(function (w) { return w.step === 4; }).map(function (w) { return w.id; }) : [] });
    }
    $('go').addEventListener('click', function () { WP.sound.play('tap'); if (job.state === 'list') start(); else { if (opened) level(lvl + 1); opened = false; list(); } });
    $('other').addEventListener('click', function () { WP.sound.play('tap'); if (job.state === 'list') { list(); return; } list(true); start(); });
    // the rules on a phone's start card can always be read above Play, which stays in view: when they don't fit, the pictures get flatter (wp.css, .snug, upright only), and if that is not enough only the headings stay (.tight)
    var cardFoot = card.querySelector('footer'), sized = 0;
    function cutOff() { var h = card.querySelector('.how.' + side); return !!h && h.offsetHeight > 0 && h.getBoundingClientRect().bottom + card.scrollTop + cardFoot.parentNode.scrollTop > cardFoot.getBoundingClientRect().top + 1; }
    function fits() { sized = 0; if (!cardFoot) return; card.classList.remove('snug', 'tight'); if ((window.innerWidth > 760 && window.innerHeight > 520) || !card.classList.contains('list')) return; if (cutOff()) card.classList.add('snug'); if (cutOff()) card.classList.add('tight'); }
    if (window.ResizeObserver) { var watchCard = new ResizeObserver(function () { if (!sized) sized = requestAnimationFrame(fits); }); [card].concat(Array.prototype.slice.call(cardFoot.parentNode.children)).forEach(function (e) { watchCard.observe(e); }); }
    $('browse').addEventListener('click', wander);
    var mutes = document.querySelectorAll('[data-mute]'); function muted() { Array.prototype.forEach.call(mutes, function (m) { say(m, WP.sound.mute() ? 'Sound off' : 'Sound on'); m.setAttribute('aria-pressed', WP.sound.mute() ? 'false' : 'true'); }); }
    Array.prototype.forEach.call(mutes, function (m) { m.addEventListener('click', function () { WP.sound.mute(!WP.sound.mute()); muted(); WP.sound.play('tap'); }); }); muted();
    // leaving a round half-way asks once more; closing the map forgets the question
    var leave = $('newJob'), sure = false; function ask(on) { sure = on; say(leave, on ? 'Give up this round?' : net ? 'Leave the room' : 'New game'); }
    leave.addEventListener('click', function () { if ((job.state === 'on' || job.state === 'nabbed') && !sure) { ask(true); return; } ask(false); o.closeMap(); if (net) net.quit(); else list(); });
    $('friends').addEventListener('click', function () { WP.sound.play('tap'); WP.online.open(); });
    job.mapShut = function () { ask(false); };
    document.addEventListener('backroom:lang', function () { hud(); if (job.card) { var end = /\bend\b/.test(card.className); fill(end); if (end) ending(); else words(); steps(); today(!end && job.state === 'list'); } });

    // ------------------------------------------------------------------ on the map
    job.marks = function (g, X, Z, r) {
      if (job.state !== 'on') return; var P = MAP.PAL, q = job.tip;
      if (q && q.till > job.time) { g.fillStyle = 'rgba(181,70,63,.45)'; g.strokeStyle = '#b5463f'; g.lineWidth = r * 0.6; g.beginPath(); g.arc(X(q.x), Z(q.z), r * 3.4, 0, 2 * PI); g.fill(); g.stroke(); }
      job.wanted.forEach(function (w) { var x = X(w.p.x + w.p.nx * 0.5), y = Z(w.p.z + w.p.nz * 0.5), s = r * 1.25, done = side === 'thief' ? w.step > 2 : w.step === 4; g.lineWidth = r * 0.45; g.strokeStyle = P.ink; g.fillStyle = done ? P.paper : (w.fake && w.fake.noticed) || w.told ? '#b5463f' : P.brassLight; g.beginPath(); g.rect(x - s, y - s, 2 * s, 2 * s); g.fill(); g.stroke(); if (done && side === 'guard') { g.strokeStyle = '#b5463f'; g.beginPath(); g.moveTo(x - s * 0.5, y - s * 0.5); g.lineTo(x + s * 0.5, y + s * 0.5); g.moveTo(x + s * 0.5, y - s * 0.5); g.lineTo(x - s * 0.5, y + s * 0.5); g.stroke(); } else if (done) { g.beginPath(); g.moveTo(x - s * 0.5, y); g.lineTo(x - s * 0.1, y + s * 0.45); g.lineTo(x + s * 0.55, y - s * 0.45); g.stroke(); } });
      if (side === 'guard' && !net) job.clues.forEach(function (c) { g.fillStyle = P.paper; g.strokeStyle = P.ink; g.lineWidth = r * 0.45; g.beginPath(); g.arc(X(c.p.x), Z(c.p.z), r * 1.1, 0, 2 * PI); g.fill(); g.stroke(); });      // who has something to tell
      if (net) net.marks(g, X, Z, r);
      if (got() || side === 'guard') OUT.forEach(function (q) { var x = X(q.x), y = Z(q.z), s = r * 1.5, d = q.room === 'yard' ? -1 : 1; g.fillStyle = P.brass; g.strokeStyle = P.ink; g.lineWidth = r * 0.4; g.beginPath(); g.moveTo(x - s, y - d * s * 0.6); g.lineTo(x + s, y - d * s * 0.6); g.lineTo(x, y + d * s); g.closePath(); g.fill(); g.stroke(); });
    };
    job.doors = doors; job.start = start; job.turn = turn; job.today = tell; job.lasting = lasting; job.dog = function () { return dog; }; job.list = list; job.wander = wander; job.guards = guards; job.OUT = OUT; job.LOOKS = LOOKS; job.fit = fit; job.hud = hud; job.alarm = alarm; job.toast = toast; job.noted = noted; job.barsUp = barsUp;
    job.side = function (s) { if (s) { side = s; if (job.state === 'list') words(); } return side; }; job.rogues = function () { return rogues; }; job.nab = nab; job.caught = caught; job.hang = hang;
    job.join = join; job.part = part; job.grabbed = grabbed; job.lockUp = lockUp; job.let = release; job.putBack = putBack; job.open = open; job.shut = shut; job.thumb = thumb; job.shown = shown; job.pick = pick; job.witness = witness; job.forget = function () { job.known = []; job.clues = []; job.heard = null; }; job.tell = tip; job.line = line; job.go = o.go; job.put = o.put; job.become = o.become; job.fade = fade;
    job.near = function () { var w = side === 'thief' && !job.card && !job.pen && target(); return w ? w.p : null; };       // the work the button is about, for the label
    job.act = function () { return act; }; job.at = function () { return act === 'swap' || act === 'sketch' ? job.wanted.indexOf(target()) : act === 'paint' ? job.wanted.filter(function (w) { return w.copy && w.copy === WP.easel.now(); }).map(function (w) { return job.wanted.indexOf(w); })[0] : -1; };
    job.finish = function () { o.closeMap(); end('done', 0, null); next = null; hud(); };
    Object.defineProperty(job, 'net', { get: function () { return net; } });
    Object.defineProperty(job, 'rules', { get: function () { return rules; } });
    Object.defineProperty(job, 'book', { get: function () { return book; } });
    Object.defineProperty(job, 'prints', { get: function () { return prints; } });
    job.end = end; job.saved = saved; job.wish = '';      // for tests; wish: the id of the only one to be asked for
    Object.defineProperty(job, 'spots', { get: function () { return spots; } }); Object.defineProperty(job, 'hands', { get: function () { return hold && hold.p; } });      // for tests: who is marked, and who the prompt names
    job.info = function () { return { state: job.state, side: side, got: got(), out: count(4), steps: job.wanted.map(function (w) { return w.step; }).join(''), arrests: job.arrests, heat: heat, wary: wary, blend: blend, time: job.time, act: act, pen: !!job.pen, task: task && task.label, guards: guards.map(function (g) { return g.p.gone ? 'gone' : g.mode + ':' + g.sus.toFixed(2); }) }; };
    return job;
  };
})();
