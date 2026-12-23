/* Agent 00X in Spanish (the Back Room's lang.js: see its notes). English -> Spanish, in our own words. Loaded right after
   lang.js, before the game's own scripts. The page's own text is translated by lang.js as it appears; the HUD, and every
   sentence put together in code, goes through RP.t (core.js) with its {parts}. "Tú", neutral Latin American.
   Stay as they are: the game, Halcyon, the Lantern Bureau, Amalfi's places, and the names of guns and cars. Only plain
   things (a bat, a grenade, a launch) have a Spanish name. Nothing translated is ever saved or compared: ids and English are.
   tests/es-check.js fails when a string has no entry. The Locker's looks have their Spanish in ../locker.js. */
(function () {
  if (!window.BackRoomLang) return;
  BackRoomLang.add({
    // ---------------- title, loading, first note ----------------
    'Loading': 'Cargando', 'Loading people and places': 'Cargando personajes y lugares', 'Building the coast': 'Construyendo la costa',
    'This device could not start 3D graphics (WebGL).': 'Este dispositivo no pudo iniciar los gráficos 3D (WebGL).',
    'Something failed to load: {e}. Try reloading the page.': 'Algo no se pudo cargar: {e}. Prueba a recargar la página.',
    'Not available yet.': 'Todavía no está disponible.', 'Back to the site': 'Volver al sitio',
    'Before you play': 'Antes de jugar', 'Got it': 'Entendido',
    'Agent 00X is a spy action game. You fight armed guards of an invented criminal company with guns, fists and explosives; people fall down when they are hit, without blood or gore (a Blood setting exists and is off). Bystanders can\'t be hurt: they run for cover.':
      'Agent 00X es un juego de acción y espías. Te enfrentas a los guardias armados de una empresa criminal inventada con armas, puños y explosivos; la gente cae al recibir un golpe, sin sangre ni escenas crudas (hay un ajuste de sangre y viene apagado). A los transeúntes no se les puede hacer daño: corren a ponerse a salvo.',
    'Places are real (Amalfi, on Italy\'s coast), rebuilt by hand. Every person, company, weapon and name in the story is made up.':
      'Los lugares son reales (Amalfi, en la costa de Italia), reconstruidos a mano. Todas las personas, empresas, armas y nombres de la historia son inventados.',
    'A Lantern Bureau file': 'Expediente Lantern Bureau', 'Agent': 'Agent',
    'Amalfi, late summer. A fixer for the Halcyon Group is laundering money through a villa above the sea. Get in, get the ledger, get out.':
      'Amalfi, fin del verano. Un hombre de confianza de Halcyon Group lava dinero en una villa frente al mar. Entra, toma el libro de cuentas y sal.',
    'Story missions': 'Misiones', 'Free roam': 'Modo libre', 'Settings': 'Ajustes', 'Controls': 'Controles', 'Back Room': 'Back Room', 'Back': 'Volver', 'Done': 'Listo',
    'Continue: {title}': 'Continuar: {title}',

    // ---------------- extra goals (goals.js) ----------------
    'Extra goals': 'Metas extra', 'Extra goal': 'Meta extra', 'New': 'Nueva', 'Achieved': 'Cumplida', 'Possible': 'Posible', 'Lost': 'Perdida', 'Goal earned: {g}': 'Meta cumplida: {g}', 'Goal lost: {g}': 'Meta perdida: {g}',
    'Stand among the party guests unseen.': 'Mézclate con los invitados sin que te vean.', 'Stand among the party guests unseen, before you take the ledger.': 'Mézclate con los invitados sin que te vean, antes de tomar el libro de cuentas.', 'Leave with the ledger without taking down a guard.': 'Sal con el libro de cuentas sin derribar a ningún guardia.', 'Raise the alarm, then lose them before you leave.': 'Haz saltar la alarma y piérdelos antes de salir.',
    'Fire no gun but a pistol.': 'No dispares más que pistolas.', 'Knock down two guards with one grenade.': 'Tumba a dos guardias con una sola granada.', 'Take down three guards by hand, up close.': 'Derriba a tres guardias cuerpo a cuerpo.',
    'Reach the sea without firing a shot.': 'Llega al mar sin disparar ni un tiro.', 'Shoot down the helicopter.': 'Derriba el helicóptero.', 'Drive into the next town in a Halcyon saloon.': 'Llega al pueblo vecino en un sedán de Halcyon.',
    'Take down guards with six kinds of weapon.': 'Derriba guardias con seis tipos de arma.', 'Clear the villa of guards without an alarm.': 'Deja la villa sin guardias y sin alarma.',
    'Finish without a dent in the car.': 'Termina sin una sola abolladura.', 'Hold three waves without first aid or armour.': 'Resiste tres oleadas sin botiquines ni blindaje.', 'Get all three cases without an alarm.': 'Consigue los tres maletines sin alarma.',

    // ---------------- missions and jobs: the list ----------------
    'Missions': 'Misiones', 'Mission {n}': 'Misión {n}', 'Open world': 'Mundo abierto', 'Jobs': 'Trabajos', 'Job': 'Trabajo', 'Play them again for a better medal': 'Repítelos para conseguir una medalla mejor',
    'Completed': 'Completada', 'Ghost': 'Fantasma', 'Best {v}': 'Récord {v}', 'Next medal: {v}': 'Próxima medalla: {v}',
    'Gold': 'Oro', 'Silver': 'Plata', 'Bronze': 'Bronce', '{medal} at {n}': '{medal} con {n}', 'Finish the job': 'Termina el trabajo',
    '{n} wave': '{n} oleada', '{n} waves': '{n} oleadas',
    // 1
    'Lemon Light': 'Luz de limón', 'Villa Calcara, Amalfi · dusk': 'Villa Calcara, Amalfi · anochecer',
    'Halcyon Group\'s fixer is hosting a party on the terrace of Villa Calcara. His ledger of payments sits in the study. Slip in from the lemon terraces, take it, and leave by the cliff steps. Going unseen earns the Ghost rating.':
      'El hombre de confianza de Halcyon Group da una fiesta en la terraza de Villa Calcara. Su libro de pagos está en el estudio. Cuélate por los limoneros, tómalo y vete por la escalera del acantilado. Si nadie te ve, te llevas el rango Fantasma.',
    'Get into Villa Calcara': 'Entra en Villa Calcara',
    'Climb the low garden wall above the lemon grove, or use the service gate in it. C to sneak.': 'Trepa el muro bajo del jardín, arriba de los limoneros, o usa su puerta de servicio. C para ir con sigilo.',
    'Climb the low garden wall above the lemon grove, or use the service gate in it. Click the right stick to sneak.': 'Trepa el muro bajo del jardín, arriba de los limoneros, o usa su puerta de servicio. Pulsa la palanca derecha para ir con sigilo.',
    'Climb the low garden wall above the lemon grove, or use the service gate in it. Sneak keeps you quiet.': 'Trepa el muro bajo del jardín, arriba de los limoneros, o usa su puerta de servicio. Con Sigilo no haces ruido.',
    'There is a suppressor on the ground near you. With it on the pistol, only the closest guards hear a shot.': 'Hay un silenciador en el suelo, cerca de ti. Con él en la pistola, solo te oyen los guardias más cercanos.',
    'They can\'t see through smoke. Throw it, then cross.': 'No ven a través del humo. Lánzalo y cruza.',
    'Find the ledger in the study': 'Busca el libro en el estudio', 'The study is in the north-west corner of the house.': 'El estudio está en la esquina noroeste de la casa.', 'Take the ledger': 'Tomar el libro',
    'Get out by the cliff steps': 'Sal por la escalera del acantilado', 'The steps go down from the west end of the terrace to the landing.': 'La escalera baja desde el lado oeste de la terraza hasta el embarcadero.',
    'Ghost (never seen)': 'Fantasma (nadie te vio)', 'Takedowns': 'Noqueados', 'Time': 'Tiempo',
    // 2
    'Saint\'s Square': 'La plaza del santo', 'Piazza Duomo, Amalfi · late afternoon': 'Piazza Duomo, Amalfi · última hora de la tarde',
    'Your contact is pinned down in the cathedral porch at the top of the steps, and Halcyon\'s men hold the square. Come in through the Porta della Marina, clear the piazza, and get to the porch. Use the fountain, the stall and the van for cover.':
      'Tu contacto está atrapado en el pórtico de la catedral, en lo alto de la escalinata, y los hombres de Halcyon controlan la plaza. Entra por la Porta della Marina, despeja la plaza y llega al pórtico. Cúbrete tras la fuente, el puesto y la camioneta.',
    'Go through the Porta della Marina': 'Cruza la Porta della Marina', 'Halcyon\'s men are waiting in the piazza.': 'Los hombres de Halcyon esperan en la plaza.',
    'Clear the piazza': 'Despeja la plaza', 'Wave 1 of 3': 'Oleada 1 de 3', 'More of them from the main street': 'Llegan más por la calle principal', 'Wave 2 of 3 · watch the cathedral porch': 'Oleada 2 de 3 · ojo con el pórtico de la catedral', 'Wave {n} of 3 · {k} left': 'Oleada {n} de 3 · quedan {k}',
    'The elite squad holds the steps': 'La escuadra de élite controla la escalinata', 'Wave 3 of 3': 'Oleada 3 de 3', 'Reach your contact in the cathedral porch': 'Llega hasta tu contacto en el pórtico de la catedral',
    'Accuracy': 'Precisión', 'Defeated': 'Derrotados',
    // 3
    'Coast Road': 'Ruta de la costa', 'Amalfi to the far town · early evening': 'De Amalfi al pueblo vecino · atardecer',
    'You have the ledger and Halcyon knows it. A Brezza Spider is waiting on the waterfront: take the coast road east, through the tunnels and over the viaduct, down into the next town, and out to sea on the launch at its pier. Their saloons will be on your tail and they have a helicopter.':
      'Tienes el libro y Halcyon lo sabe. Un Brezza Spider te espera en el paseo marítimo: toma la ruta de la costa hacia el este, pasa los túneles y el viaducto, baja al pueblo vecino y sal al mar en la lancha de su muelle. Tendrás sus sedanes pisándote los talones, y también traen un helicóptero.',
    'Take the Brezza Spider': 'Toma el Brezza Spider',
    'Any car will do. E by the door. W and S drive, A and D steer, Space is the handbrake.': 'Sirve cualquier auto. E junto a la puerta. W y S para conducir, A y D para girar, Espacio es el freno de mano.',
    'Any car will do. Y by the door. The left stick drives and steers, A is the handbrake.': 'Sirve cualquier auto. Y junto a la puerta. Conduces y giras con la palanca izquierda, A es el freno de mano.',
    'Any car will do. Tap Drive by the door. The left thumb steers; Go and Brake are on the right.': 'Sirve cualquier auto. Toca Conducir junto a la puerta. Giras con el pulgar izquierdo; Acelerar y Frenar están a la derecha.',
    'Take the coast road east': 'Toma la ruta de la costa hacia el este', 'Through the first tunnel to the belvedere': 'Por el primer túnel hasta el mirador',
    'Keep going: over the viaduct': 'Sigue: cruza el viaducto', 'They have called in the helicopter': 'Han pedido el helicóptero',
    'Through the second tunnel and down into the town': 'Pasa el segundo túnel y baja al pueblo', 'Follow the street down to the piazzetta': 'Sigue la calle hasta la plazoleta',
    'Get down to the pier': 'Baja hasta el muelle', 'The stair lane by the piazzetta leads to the church and the beach. The launch is at the gangway.': 'La callejuela con escalones junto a la plazoleta lleva a la iglesia y a la playa. La lancha está en la pasarela.',
    'Head out to sea': 'Sal a mar abierto', 'South, away from the coast': 'Al sur, lejos de la costa',
    'That car is finished. Get out and take another.': 'Ese auto ya no anda. Baja y toma otro.',
    'We have left you another car on the road. The marker shows where.': 'Te dejamos otro auto en la ruta. El marcador indica dónde.',
    'He is on the coast road, heading east!': '¡Va por la ruta de la costa, hacia el este!', 'Second car, close up on him!': '¡Segundo auto, acérquense!', 'Run him off the road!': '¡Sáquenlo del camino!',
    // free roam
    'Free Roam': 'Modo libre', 'Amalfi · afternoon': 'Amalfi · tarde',
    'The whole town and every weapon. Halcyon\'s guards hold the villa, the harbour, the piazza and the coast road: take them all down, any way you like (a marker leads to the nearest). Start trouble and the alert level climbs; break line of sight and stay out of the search circle to shake them off.':
      'Todo el pueblo y todas las armas. Los guardias de Halcyon controlan la villa, el puerto, la plaza y la ruta de la costa: derrótalos a todos como prefieras (un marcador te lleva al más cercano). Si armas lío, sube el nivel de alerta; piérdelos de vista y no pises el círculo de búsqueda para librarte de ellos.',
    'Clear Halcyon out of Amalfi': 'Echa a Halcyon de Amalfi', 'The marker leads to the nearest of them': 'El marcador te lleva al más cercano', '{n} of {m} guards down': '{n} de {m} guardias derrotados', 'Guards down': 'Guardias derrotados',

    // ---------------- the five jobs ----------------
    'Road run': 'Contrarreloj', 'Harbour Sprint': 'Sprint del puerto', 'Amalfi to the viaduct': 'De Amalfi al viaducto',
    'An empty road, a Brezza Spider and nobody chasing you. Climb from the waterfront, through the first tunnel and past the belvedere, and stop the clock at the viaduct.':
      'Una ruta vacía, un Brezza Spider y nadie que te persiga. Sube desde el paseo marítimo, cruza el primer túnel, deja atrás el mirador y detén el reloj en el viaducto.',
    'Get in the Spider': 'Sube al Spider', 'Drive through every gate': 'Pasa por todas las puertas', 'The gold flags are next': 'Las banderas doradas son las siguientes',
    'E by the door. W and S drive, A and D steer, Space is the handbrake. The clock starts when you get in.': 'E junto a la puerta. W y S para conducir, A y D para girar, Espacio es el freno de mano. El reloj empieza cuando subes.',
    'Y by the door. The left stick drives and steers, A is the handbrake. The clock starts when you get in.': 'Y junto a la puerta. Conduces y giras con la palanca izquierda, A es el freno de mano. El reloj empieza cuando subes.',
    'Tap Drive by the door. The left thumb steers; Go and Brake are on the right. The clock starts when you get in.': 'Toca Conducir junto a la puerta. Giras con el pulgar izquierdo; Acelerar y Frenar están a la derecha. El reloj empieza cuando subes.',
    '{n} of {m} gates': '{n} de {m} puertas',
    'The High Road': 'La ruta alta', 'Viaduct to the far piazzetta': 'Del viaducto a la plazoleta vecina',
    'Over the viaduct, through the second tunnel and down the hairpins into the next town, in the evening traffic.': 'Cruza el viaducto y el segundo túnel, y baja las curvas cerradas hasta el pueblo vecino, con el tráfico del atardecer.',
    'Boat run': 'Contrarreloj en lancha', 'Launch Circuit': 'Circuito en lancha', 'Amalfi harbour and bay': 'Puerto y bahía de Amalfi',
    'Take the launch from the pier, out round the buoys in the bay and back past the harbour mouth. The hull slides: turn early.': 'Toma la lancha del muelle, rodea las boyas de la bahía y vuelve por la entrada del puerto. El casco patina: gira con tiempo.',
    'Take the launch at the pier': 'Toma la lancha del muelle', 'Steer between the buoys': 'Pasa entre las boyas', 'The gold pair is next': 'El par dorado es el siguiente', '{n} of {m} pairs': '{n} de {m} pares',
    'E beside it. The clock starts when you are aboard.': 'E a su lado. El reloj empieza cuando estás a bordo.', 'Y beside it. The clock starts when you are aboard.': 'Y a su lado. El reloj empieza cuando estás a bordo.', 'Tap Drive beside it. The clock starts when you are aboard.': 'Toca Conducir a su lado. El reloj empieza cuando estás a bordo.',
    'Stand': 'Resistencia', 'Hold the Square': 'Defiende la plaza', 'Piazza Duomo, Amalfi': 'Piazza Duomo, Amalfi', 'Overrun': 'Te superaron',
    'Halcyon wants the piazza back and will keep sending men until it has it. See how many waves you can hold. Armour, health and ammunition come between waves.': 'Halcyon quiere recuperar la plaza y mandará hombres hasta conseguirlo. A ver cuántas oleadas aguantas. Entre una y otra llegan blindaje, salud y munición.',
    'Hold the square': 'Defiende la plaza', 'Find cover. They are on their way.': 'Cúbrete. Ya vienen.', 'Wave {n}: {m} of them': 'Oleada {n}: son {m}', 'Wave {n} held. Pick up what you need.': 'Oleada {n} superada. Recoge lo que necesites.',
    '{n} wave held': '{n} oleada superada', '{n} waves held': '{n} oleadas superadas', '{n} left · {goal}': 'Quedan {n} · {goal}', 'Next wave in {n}': 'Próxima oleada en {n}', 'Waves held': 'Oleadas superadas', 'Medal': 'Medalla', 'Best': 'Récord',
    'Recovery': 'Recuperación', 'Three Cases': 'Tres maletines', 'Pier, upper street and villa road': 'Muelle, calle alta y camino de la villa',
    'Halcyon has split the money between three cases: one on the pier, one up the main street and one below the villa. Get all three in any order, quietly or not, then leave on the launch.': 'Halcyon repartió el dinero en tres maletines: uno en el muelle, otro calle arriba y otro debajo de la villa. Consigue los tres en el orden que quieras, con o sin ruido, y vete en la lancha.',
    'Find the three cases': 'Busca los tres maletines', 'In any order. The marker leads to the nearest.': 'En cualquier orden. El marcador te lleva al más cercano.', '{n} of 3': '{n} de 3', 'Leave on the launch': 'Vete en la lancha', 'It is at the pier': 'Está en el muelle',

    // ---------------- results and pause ----------------
    'Mission complete': 'Misión completada', 'Mission failed': 'Misión fallida', 'Job done': 'Trabajo hecho', 'Job failed': 'Trabajo fallido', 'Car wrecked': 'Auto destrozado', 'Launch wrecked': 'Lancha destrozada',
    'Hard knocks finish a car. Brake before the bends and leave room to pass.': 'Los golpes fuertes acaban con el auto. Frena antes de las curvas y deja espacio al adelantar.',
    'The launch is your way out. Keep the shooting away from it.': 'La lancha es tu salida. Mantén los disparos lejos de ella.',
    'Ease off near the rocks, the piers and the other boats.': 'Afloja cerca de las rocas, los muelles y los otros barcos.',
    'Yes': 'Sí', 'No': 'No',
    'Play again': 'Jugar otra vez', 'Retry': 'Reintentar', 'Retry from checkpoint': 'Reintentar desde el punto de control', 'Next mission': 'Siguiente misión', 'Title': 'Inicio',
    'Back on your feet': 'De nuevo en pie', 'Back on dry land': 'De vuelta en tierra', 'The current turns you back': 'La corriente te devuelve', 'Nothing for you out that way': 'Por ahí no hay nada para ti', 'The guards you took down stay down.': 'Los guardias que derrotaste siguen fuera de combate.',
    'Paused': 'En pausa', 'Resume': 'Seguir', 'Restart from checkpoint': 'Volver al punto de control', 'Quit to title': 'Salir al inicio', 'Restart mission': 'Reiniciar misión', 'Go back': 'Volver',
    'Quit to the title? Your progress in this mission will be lost.': '¿Salir al inicio? Perderás tu progreso en esta misión.', 'Start again from the beginning? Your progress in this mission will be lost.': '¿Empezar otra vez desde el principio? Perderás tu progreso en esta misión.', 'Checkpoint': 'Punto de control',

    // ---------------- settings ----------------
    'Language': 'Idioma', 'Graphics': 'Gráficos', 'Low (Chromebooks, phones)': 'Bajos (Chromebook, móvil)', 'Medium': 'Medios', 'High': 'Altos', 'The new graphics setting is applied when you press Done: the page reloads.': 'Los gráficos nuevos se aplican al pulsar Listo: la página se recarga.',
    'Difficulty': 'Dificultad', 'Easy': 'Fácil', 'Normal': 'Normal', 'Hard': 'Difícil',
    'Aim assist': 'Ayuda al apuntar', 'Full': 'Completa', 'Partial': 'Parcial', 'Light': 'Ligera', 'Off': 'Apagada',
    'Aiming at a guard locks on and follows them. Look away to let go; flick to switch to the next one.': 'Al apuntar a un guardia, la mira se fija en él y lo sigue. Mira a otro lado para soltarlo; un giro rápido cambia al siguiente.',
    'Aiming at a guard brings the crosshair onto them, then the view is all yours.': 'Al apuntar a un guardia, la mira va hacia él; después la vista es toda tuya.',
    'Never moves your view to a guard when you aim. It only steadies the last bit of the way onto them.': 'Al apuntar nunca te mueve la vista hacia un guardia. Solo estabiliza el último tramo hasta él.',
    'No help at all: every shot goes exactly where you point.': 'Sin ninguna ayuda: cada tiro va exactamente a donde apuntas.',
    'Look speed': 'Velocidad de la vista', 'Look speed while aiming': 'Velocidad al apuntar', 'Invert look up and down': 'Invertir la vista vertical', 'Field of view': 'Campo de visión', 'Volume': 'Volumen', 'Music': 'Música', 'Subtitles': 'Subtítulos', 'Camera shake': 'Sacudida de cámara', 'Vibration': 'Vibración', 'Blood effects': 'Efectos de sangre',

    // ---------------- controls ----------------
    'Keyboard and mouse': 'Teclado y mouse', 'Controller': 'Control', 'Touch': 'Pantalla táctil', 'Mouse': 'Mouse', 'Right mouse or Shift': 'Clic derecho o Shift', 'Left mouse': 'Clic izquierdo', 'Space': 'Espacio', 'Click': 'Clic', 'C or Ctrl': 'C o Ctrl',
    'Move. Tap W twice and hold it to sprint; hold Alt to walk': 'Moverte. Pulsa W dos veces y mantenla para correr a fondo; mantén Alt para caminar',
    'Look. Aiming turns you the way you look': 'Mirar. Al apuntar te giras hacia donde miras',
    'Aim while held. A quick tap of the right button keeps you aiming until the next one, so a trackpad works too': 'Apuntar mientras lo mantienes. Con un clic derecho rápido sigues apuntando hasta el siguiente, así que también sirve un trackpad',
    'Fire. With fists or a melee weapon, strike': 'Disparar. Con los puños o un arma de mano, golpear',
    'Jump, vault, climb a ledge. Dodge in a fist fight, roll while aiming and moving': 'Saltar, pasar por encima, trepar a una cornisa. Esquivar en una pelea a puños, rodar si apuntas en movimiento',
    'Jump, vault, climb. Dodge in a fist fight, roll while aiming and moving. Handbrake in a car': 'Saltar, pasar por encima, trepar. Esquivar en una pelea a puños, rodar si apuntas en movimiento. Freno de mano en un auto',
    'Jump, vault, climb. Dodge in a fist fight, roll while aiming and moving': 'Saltar, pasar por encima, trepar. Esquivar en una pelea a puños, rodar si apuntas en movimiento',
    'Sneak: slower and quieter. Come up behind a guard who hasn\'t seen you to take them down': 'Sigilo: más lento y más silencioso. Acércate por detrás a un guardia que no te haya visto para noquearlo',
    'Take cover, leave cover. In cover, aim to lean out or fire blind without aiming': 'Cubrirte o salir de la cobertura. Cubierto, apunta para asomarte o dispara a ciegas sin apuntar',
    'Reload. With a full magazine, hit with the gun': 'Recargar. Con el cargador lleno, golpear con el arma', 'Hit with whatever is in your hands': 'Golpear con lo que tengas en las manos',
    'Throw to where you look. Hold it to see the way first: let go to throw, R puts it away. With a sticky charge out, G sets it off': 'Lanzar hacia donde miras. Mantenla para ver antes el recorrido: suelta para lanzar, R para guardar. Con una carga adhesiva puesta, G la detona',
    'Scroll': 'Rueda del mouse', 'Next weapon': 'Arma siguiente', '1 to 8': '1 a 8',
    'The slices of the weapon wheel, clockwise from the top. The same number again takes the next one in that slice': 'Las secciones de la rueda de armas, desde arriba y hacia la derecha. El mismo número otra vez toma la siguiente de esa sección',
    'Let go to throw': 'Suelta para lanzar', 'Too close to you': 'Demasiado cerca de ti', 'Put it away': 'Guardar', 'No room to throw here': 'Aquí no hay espacio para lanzar', 'You need both hands for that one': 'Esa necesita las dos manos',
    'Hold for the weapon wheel: point at a slice, scroll for others in it, let go to take it. Time slows': 'Mantén para abrir la rueda de armas: apunta a una sección, usa la rueda del mouse para ver sus otras armas y suelta para elegir. El tiempo va más lento',
    'Last weapon': 'Arma anterior', 'Drop the weapon in your hands': 'Soltar el arma que llevas en las manos', 'Use, pick up, or swap for the gun on the ground': 'Usar, recoger o cambiar por el arma del suelo',
    'Get in or out of a car or boat. W and S drive, A and D steer, Space is the handbrake. Pistols and SMGs fire from the wheel': 'Subir o bajar de un auto o una lancha. W y S para conducir, A y D para girar, Espacio es el freno de mano. Al volante puedes disparar pistolas y subfusiles',
    'First person on or off': 'Primera persona sí o no', 'Pause': 'Pausa',
    'Left stick': 'Palanca izquierda', 'Right stick': 'Palanca derecha', 'D-pad': 'Cruceta', 'Start': 'Start',
    'Move. Click it to sprint': 'Moverte. Púlsala para correr a fondo', 'Look. Click it to sneak': 'Mirar. Púlsala para el sigilo', 'Aim': 'Apuntar', 'Fire, or strike': 'Disparar o golpear', 'Reload': 'Recargar', 'Use, pick up, get in or out': 'Usar, recoger, subir o bajar',
    'Take cover, leave cover': 'Cubrirte o salir de la cobertura', 'Hold for the weapon wheel': 'Mantén para abrir la rueda de armas', 'Up: last weapon. Down: throw (hold it to see the way first). Left: drop. Right: first person': 'Arriba: arma anterior. Abajo: lanzar (mantén para ver antes el recorrido). Izquierda: soltar. Derecha: primera persona',
    'Pause. In menus, the d-pad moves, A chooses, B goes back': 'Pausa. En los menús, la cruceta mueve, A elige y B vuelve',
    'Left thumb': 'Pulgar izquierdo', 'Right thumb': 'Pulgar derecho', 'The gun': 'El arma', 'In a car': 'En un auto',
    'Move: the stick appears where you touch. Push past its ring to sprint': 'Moverte: la palanca aparece donde tocas. Pasa su círculo para correr a fondo', 'Drag to look. A drag that starts on Fire, Aim or Throw looks as well': 'Arrastra para mirar. También funciona si empiezas en Disparar, Apuntar o Lanzar',
    'Aim: tap on, tap off': 'Apuntar: un toque para empezar, otro para dejarlo', 'Throw to where you look. Hold it and drag to see the way first, let go to throw': 'Lanzar hacia donde miras. Mantén y arrastra para ver antes el recorrido, suelta para lanzar', 'Tap it to see everything you carry': 'Tócala para ver todo lo que llevas', 'The left thumb steers; Go, Brake and Slide are on the right': 'Giras con el pulgar izquierdo; Acelerar, Frenar y Derrapar están a la derecha',
    // the phone buttons
    'Fire': 'Disparar', 'Jump': 'Saltar', 'Cover': 'Cubrirse', 'Hit': 'Golpear', 'Throw': 'Lanzar', 'Sneak': 'Sigilo', 'Go': 'Acelerar', 'Brake': 'Frenar', 'Slide': 'Derrapar', 'Weapons': 'Armas',

    // ---------------- HUD ----------------
    'New objective': 'Nuevo objetivo', 'Sneaking': 'En sigilo', 'Alert': 'Alerta', 'Searching': 'Te buscan', 'You lost them': 'Los perdiste', 'kn': 'nudos', 'km/h': 'km/h',
    'Takedown': 'Noquear', 'Get out': 'Bajar', 'Leave cover': 'Salir de la cobertura', 'Vault': 'Saltar por encima',
    'No cover nearby': 'No hay dónde cubrirse', 'Out of ammo': 'Sin munición', 'Counter': 'Contraataque', 'Get alongside a quay first': 'Primero acércate a un muelle', 'Flooded': 'Motor inundado', 'Hold a gun it fits first': 'Primero empuña un arma compatible',
    'Drive the {v}': 'Conducir: {v}', 'Take the {v}': 'Tomar: {v}', 'The {v} is finished': '{v}: fuera de servicio',
    'Picked up {w}': 'Recogiste: {w}', 'Dropped {w}': 'Soltaste: {w}', 'Pick up {w}': 'Recoger: {w}', 'Swap {a} for {b}': 'Cambiar {a} por {b}', 'Drop the {w}': 'Soltar: {w}', '{w} ready': 'Listo: {w}', '+ {w}': '+ {w}', '+ {w} ammo': '+ Munición: {w}', '{m} fitted to {w}': '{m}: montado en {w}',
    '+ Health': '+ Salud', '+ Armour': '+ Blindaje', '+ Ammo': '+ Munición',
    'No frag grenades left': 'No quedan granadas', 'No sticky charges left': 'No quedan cargas adhesivas', 'No smoke canisters left': 'No quedan botes de humo', 'No throwables left': 'No queda nada que lanzar',
    // vehicles with a plain name
    'Halcyon saloon': 'Sedán de Halcyon', 'Marea launch': 'Lancha Marea',

    // ---------------- weapons ----------------
    'Melee': 'Cuerpo a cuerpo', 'Pistols': 'Pistolas', 'SMG': 'Subfusiles', 'Rifles': 'Rifles', 'Shotguns': 'Escopetas', 'Sniper': 'Precisión', 'Heavy': 'Pesadas', 'Throwables': 'Arrojadizas',
    'Fists': 'Puños', 'Folding Knife': 'Navaja', 'Slugger Bat': 'Bate', 'Pry Bar': 'Palanca de hierro', 'Claw Hammer': 'Martillo', 'Nine Iron': 'Palo de golf', 'Cane Knife': 'Machete', 'Frag Grenade': 'Granada', 'Sticky Charge': 'Carga adhesiva', 'Smoke Canister': 'Bote de humo',
    'Suppressor': 'Silenciador', 'Extended magazine': 'Cargador ampliado', 'Marksman scope': 'Mira de tirador', 'Foregrip': 'Empuñadura delantera',
    'None': 'Nada', 'Damage': 'Daño', 'Reach': 'Alcance', 'Speed': 'Rapidez', 'Radius': 'Radio', 'Fire rate': 'Cadencia', 'Range': 'Distancia', 'Scroll for the next': 'Rueda del mouse: siguiente', 'Close': 'Cerrar',

    // ---------------- what the guards say ----------------
    'Radio': 'Radio', 'Sentry': 'Centinela', 'Enforcer': 'Matón', 'Elite': 'Élite', 'Marksman': 'Tirador',
    'Seen! Stop the guard before the alarm goes out': '¡Te vieron! Detén al guardia antes de que dé la alarma',
    'Contact: You took your time. Come on, there is a way out through the crypt.': 'Contacto: Te tomaste tu tiempo. Vamos, hay una salida por la cripta.',
    'Tip: guards are much slower to notice you when you sneak, and quicker when you aim a gun.': 'Consejo: si vas agachado, los guardias tardan mucho más en notarte. Si apuntas un arma, mucho menos.',
    'Tip: the first guard to see you needs a moment to call it in. Stop him in time and nobody else will know.': 'Consejo: el primer guardia que te ve tarda un momento en dar el aviso. Detenlo a tiempo y nadie más se enterará.',
    'Tip: guards can\'t see through leaves or smoke. Neither can you, so check the small map.': 'Consejo: los guardias no ven a través de las hojas ni del humo. Tú tampoco, así que mira el mapa pequeño.',
    'Tip: shoot from cover, then duck back to reload. Your armour does not stop everything.': 'Consejo: dispara desde la cobertura y vuelve a esconderte para recargar. El blindaje no lo detiene todo.',
    'Tip: a grenade moves men who will not leave their cover.': 'Consejo: una granada hace salir a los que no dejan su cobertura.',
    'Tip: first aid and armour lie at the edges of the square.': 'Consejo: hay botiquines y blindaje en los bordes de la plaza.',
    'Tip: ease off before the bends. A scrape along the wall costs less than a crash.': 'Consejo: suelta el acelerador antes de las curvas. Rozar el muro cuesta menos que chocar.',
    'Tip: you can shoot from the car. Aim for the driver.': 'Consejo: puedes disparar desde el auto. Apunta al conductor.',
    'Tip: if the car is finished, keep moving. Another one will be left on the road.': 'Consejo: si el auto ya no anda, sigue adelante. Te dejarán otro en la carretera.',
    'Who is that over there?': '¿Quién anda ahí?', 'You there! Stay where you are.': '¡Oye, tú! Quédate donde estás.', 'Somebody by the {p}...': 'Alguien se movió hacia {p}...',
    'Intruder! By the {p}!': '¡Intruso! ¡Hacia {p}!', 'Contact, contact!': '¡Contacto, contacto!', 'Hey! Stop right there!': '¡Oye! ¡Quieto ahí!', 'Over there! By the {p}!': '¡Por allá! ¡Hacia {p}!',
    'There they are!': '¡Ahí está!', 'Found them! By the {p}!': '¡Lo encontré! ¡Hacia {p}!', 'Got eyes on them again!': '¡Ya lo veo otra vez!',
    'Did you hear that?': '¿Oíste eso?', 'Something by the {p}...': 'Algo se movió hacia {p}...', 'Who\'s there?': '¿Quién está ahí?',
    'Shots fired!': '¡Disparos!', 'Somebody\'s shooting at us!': '¡Nos están disparando!', 'Where did that come from?': '¿De dónde vino eso?',
    'Copy, on my way!': '¡Recibido, voy para allá!', 'Hold on, I\'m coming!': '¡Aguanta, ya voy!', 'Copy. Watching this side.': 'Recibido. Vigilo este lado.', 'Understood. Nobody gets past me.': 'Entendido. De aquí no pasa nadie.',
    'Going to take a look.': 'Voy a echar un vistazo.', 'I\'ll check it out.': 'Voy a ver qué es.', 'Hold on. Something moved.': 'Un momento. Algo se movió.',
    'Must have been nothing.': 'No habrá sido nada.', 'All quiet. Back to it.': 'Todo tranquilo. A lo nuestro.', 'Just the wind.': 'Solo era el viento.',
    'Lost visual.': 'Lo perdí de vista.', 'Where did they go?': '¿Adónde se fue?', 'Spread out, find them.': 'Sepárense y búsquenlo.',
    'Nothing here. Moving on.': 'Aquí no hay nada. Sigo.', 'Clear. Next one.': 'Despejado. El siguiente.', 'Come out. We know you\'re here.': 'Sal de ahí. Sabemos que estás aquí.', 'Check behind everything.': 'Miren detrás de todo.',
    'They\'re long gone.': 'Ya se nos escapó.', 'Nobody here. Eyes open, everyone.': 'Aquí no hay nadie. Ojos abiertos, todos.',
    'Someone\'s down over there!': '¡Hay alguien tirado allá!', 'Hey, are you all right?': 'Oye, ¿estás bien?', 'What happened to them?': '¿Qué le pasó?',
    'Control, we have an intruder!': '¡Control, tenemos un intruso!', 'Control, we need people here!': '¡Control, manden gente aquí!',
    'Man down!': '¡Hombre caído!', 'We lost one!': '¡Perdimos a uno!',
    'Reloading!': '¡Recargando!', 'Changing mag!': '¡Cambio cargador!', 'I\'m empty, cover me!': '¡Sin balas, cúbranme!',
    'Grenade out!': '¡Va granada!', 'Flush them!': '¡Háganlo salir!', 'Frag going over!': '¡Granada por arriba!', 'Grenade! Move!': '¡Granada! ¡Muévanse!', 'Get away from it!': '¡Aléjense de ahí!',
    'Get to cover!': '¡A cubierto!', 'Stay behind something!': '¡No se queden al descubierto!',
    'Moving round the side.': 'Voy por el costado.', 'I\'ll go wide.': 'Doy un rodeo.', 'Keep them busy, I\'m going round.': 'Distráiganlo, yo doy la vuelta.',
    'Moving up!': '¡Avanzo!', 'Pushing in!': '¡Voy por él!', 'Cover me, I\'m going in!': '¡Cúbranme, voy a entrar!', 'They\'re hiding. Go in and get them.': 'Está escondido. Vayan por él.', 'Moving in. Watch the corners.': 'Avanzamos. Cuidado con las esquinas.',
    'I\'m pinned!': '¡No puedo moverme!', 'Keeping my head down!': '¡No puedo asomarme!', 'They\'ve got my range!': '¡Me tiene en la mira!',
    'I\'m hit!': '¡Me dieron!', 'I\'m hurt, falling back!': '¡Estoy herido, retrocedo!',
    'Fists? Fine by me.': '¿A puños? Por mí, perfecto.', 'Come on, then!': '¡Vamos, ven!', 'No gun? Bad idea.': '¿Sin arma? Mala idea.', 'Strike': 'Golpear', 'Dodge': 'Esquivar',
    'Lining up the shot.': 'Preparo el tiro.', 'I\'ve got them in my sights.': 'Lo tengo en la mira.', 'They\'re down. It\'s over.': 'Cayó. Se acabó.', 'Got them. Call it in.': 'Lo tenemos. Avisen.',
    'Control to all teams: intruder on the grounds.': 'Control a todos los equipos: hay un intruso.', 'All units, the {p}. Converge.': 'A todas las unidades: vayan hacia {p}.', 'Bringing in the response team. Hold them there.': 'Enviamos al equipo de respuesta. Reténganlo ahí.',
    'Send the elite squad. Now.': 'Manden a la escuadra de élite. Ya.', 'Every team we have, move. Do not let them reach the harbour.': 'Todos los equipos, muévanse. Que no llegue al puerto.',
    'Control: we have lost them. Search the area.': 'Control: los perdimos. Registren la zona.', 'Control: sweep the area, stay sharp.': 'Control: registren la zona, ojos abiertos.', 'Control: all clear, back to posts.': 'Control: todo despejado, a sus puestos.',
    'Team in position.': 'Equipo en posición.', 'Response team arriving.': 'Llega el equipo de respuesta.', 'Second squad on site.': 'Segunda escuadra en el lugar.', 'Elite squad deployed.': 'Escuadra de élite desplegada.',
    'Air unit inbound. Keep him pinned.': 'Unidad aérea en camino. No lo dejen moverse.', 'We have lost the air unit!': '¡Perdimos la unidad aérea!', 'Air unit breaking off.': 'La unidad aérea se retira.',
    // the places they name (each comes after "hacia")
    // the full map
    'Map': 'Mapa', 'You': 'Tú', 'Goal': 'Objetivo', 'Way out': 'Salida', 'Guard in sight': 'Guardia a la vista', 'Where you last saw one': 'Donde viste uno por última vez', 'Zoom in': 'Acercar', 'Zoom out': 'Alejar', 'Back to you': 'Volver a ti',
    'Map: streets, rooms, your goal and the guards you have seen': 'Mapa: calles, habitaciones, tu objetivo y los guardias que ya viste', 'Tap the small map for the whole one': 'Toca el mapa pequeño para ver el mapa completo',
    'Piazza': 'Plaza', 'Cathedral': 'Catedral', 'Waterfront': 'Paseo marítimo', 'Harbour': 'Puerto', 'Lemon terraces': 'Limoneros', 'Main street': 'Calle principal', 'Watchtower': 'Torre de vigilancia', 'First tunnel': 'Primer túnel', 'Belvedere': 'Mirador', 'Lemon farm': 'Finca de limones', 'Viaduct': 'Viaducto', 'Cove': 'Caleta',
    'Bus stop': 'Parada del autobús', 'Second tunnel': 'Segundo túnel', 'Top road': 'Ruta alta', 'Piazzetta': 'Plazoleta', 'Church square': 'Plaza de la iglesia', 'Beach': 'Playa', 'Study': 'Estudio', 'Villa gate': 'Entrada de la villa', 'Service gate': 'Puerta de servicio', 'Cliff steps': 'Escalera del acantilado',
    'town': 'el pueblo', 'piazza': 'la plaza', 'cathedral steps': 'la escalinata de la catedral', 'waterfront': 'el paseo marítimo', 'harbour': 'el puerto', 'villa terrace': 'la terraza de la villa', 'villa gate': 'la entrada de la villa', 'lemon terraces': 'los limoneros', 'main street': 'la calle principal',
    'watchtower': 'la torre de vigilancia', 'villa': 'la villa', 'first tunnel': 'el primer túnel', 'belvedere': 'el mirador', 'lemon farm': 'la finca de limones', 'viaduct': 'el viaducto', 'cove': 'la caleta', 'bus stop': 'la parada del autobús', 'second tunnel': 'el segundo túnel', 'top road': 'la ruta alta',
    'piazzetta': 'la plazoleta', 'church square': 'la plaza de la iglesia', 'beach': 'la playa'
  });
})();
