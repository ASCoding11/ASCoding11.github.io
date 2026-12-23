/* Grand Burglary in Spanish (the Back Room's lang.js: see its notes). English -> Spanish, in our own words. Loaded right
   after lang.js, before the game's own scripts. Every word the game shows goes through SW.T (core.js), which uses this
   list and fills in the {name} parts. The game's name, people's names and the makes of car (Pip, Marlow, Drayman,
   Loadstar, Skimmer) stay as they are. Spanish is "tú", neutral Latin American. tests/es-check.js fails when a string has no entry. */
(function () {
  if (!window.BackRoomLang) return;
  BackRoomLang.add({
    'Car': 'Auto',
    // ---------------- title, menus, settings ----------------
    'Preview build': 'Versión de prueba', 'Back Room': 'Back Room', 'Play': 'Jugar', 'Continue': 'Continuar', 'Resume': 'Seguir', 'Paused': 'En pausa', 'Settings': 'Ajustes', 'Back': 'Volver', 'Done': 'Listo',
    'A sunlit harbor town, a ring of borrowed keys, and a Harbor Patrol that never takes the afternoon off.': 'Un puerto lleno de sol, un manojo de llaves prestadas y una Patrulla del Puerto que nunca se toma la tarde libre.',
    'How to play': 'Cómo se juega', 'Quit to title': 'Salir al inicio', 'Give up this job': 'Abandonar este trabajo', 'Jobs': 'Trabajos', 'Job': 'Trabajo',
    'Graphics quality': 'Calidad gráfica', 'Auto': 'Auto', 'Low': 'Baja', 'High': 'Alta', 'Quality changes apply when you reload the page.': 'Los cambios de calidad se aplican al recargar la página.',
    'Look sensitivity': 'Sensibilidad de la vista', 'Volume': 'Volumen', 'Music': 'Música', 'Radio': 'Radio', 'Brine': 'Brine', 'Bilge': 'Bilge', 'Ferry': 'Ferry', 'Radio Brine': 'Radio Brine', 'The Bilge': 'The Bilge', 'Night Ferry': 'Night Ferry', 'Radio: {s}': 'Radio: {s}', 'Radio off': 'Radio apagada',
    'R changes the radio station.': 'La R cambia la emisora de radio.', 'Pick a radio station in Settings.': 'Elige una emisora de radio en Ajustes.', 'Invert look up and down': 'Invertir la vista vertical', 'Camera further back': 'Cámara más lejos',
    'Reduce motion and flashes': 'Reducir movimiento y destellos', 'On': 'Sí', 'Off': 'No', 'Language': 'Idioma',
    'The new language applies when you reload the page.': 'El nuevo idioma se aplica al recargar la página.',
    // ---------------- how to play ----------------
    'Left thumb': 'Pulgar izquierdo', 'Right thumb': 'Pulgar derecho', 'Buttons': 'Botones', 'Top': 'Arriba',
    'Drag anywhere on the left to walk or steer.': 'Arrastra en cualquier parte de la izquierda para caminar o girar.', 'Drag on the right half to look around.': 'Arrastra en la mitad derecha para mirar alrededor.',
    'Run and Drive on foot; Gas, Brake, Handbrake, Horn and Exit in a car.': 'A pie: Correr y Subir. En el auto: Acelerar, Frenar, Freno de mano, Bocina y Bajar.', 'Map and Pause.': 'Mapa y Pausa.',
    'Walk, or drive and steer': 'Caminar, o conducir y girar', 'Mouse': 'Ratón', 'Look around (click the view first)': 'Mirar alrededor (primero haz clic en la vista)', 'Shift': 'Shift', 'Space': 'Espacio', 'Esc': 'Esc',
    'Run': 'Correr', 'Get in or out of a car': 'Subir o bajar de un auto', 'Handbrake': 'Freno de mano', 'Horn, camera, radio': 'Bocina, cámara, radio', 'City map, pause': 'Mapa de la ciudad, pausa',
    'Walk up to any car and get in. Parked ones are quieter to take.': 'Acércate a cualquier auto y súbete. Los estacionados llaman menos la atención.',
    'Coral diamonds on the map start jobs. Finish them for cash.': 'Los rombos coral del mapa son trabajos. Termínalos y cobra.',
    "Spend it in the teal bay at Odell's Garage: resprays, wheels, horns and cars. The first car is free.": 'Gástalo en el puesto turquesa del Taller de Odell: pintura, ruedas, bocinas y autos. El primer auto es gratis.',
    'If someone sees you break the rules and calls it in, your HEAT goes up and the Harbor Patrol comes looking.': 'Si alguien te ve romper las reglas y avisa, sube tu ALERTA y la Patrulla del Puerto sale a buscarte.',
    'To lose them, get out of the red ring and stay out of sight until the HEAT meter empties.': 'Para perderlos, sal del círculo rojo y que no te vean hasta que se vacíe la ALERTA.',
    // ---------------- buttons on a touch screen ----------------
    'Drive': 'Subir', 'Gas': 'Acelerar', 'Brake': 'Frenar', 'Exit': 'Bajar', 'Horn': 'Bocina', 'Map': 'Mapa', 'Pause': 'Pausa',
    'Tap DRIVE': 'Toca SUBIR', 'Press E to drive': 'Pulsa E para subir', 'Turn your phone sideways': 'Pon el teléfono de lado', 'Grand Burglary plays in landscape.': 'Grand Burglary se juega en horizontal.',
    // ---------------- the HUD and the map ----------------
    'HEAT': 'ALERTA', 'Heat level {n} of {m}': 'Nivel de alerta {n} de {m}', 'SEARCHING': 'BUSCANDO', 'PURSUIT': 'PERSECUCIÓN', 'REPORTED': 'AVISADOS', 'CAUGHT': 'ATRAPADO', 'Hemmed in! Go': '¡Te cierran! Sal', 'Cornered! Run': '¡Te rodean! Corre', 'km/h': 'km/h',
    'Condition of the car': 'Estado del auto', 'Health': 'Salud', 'Now entering': 'Llegando a', 'Tip': 'Consejo', 'Tap to close': 'Toca para cerrar', 'M or Esc to close': 'M o Esc para cerrar',
    'You': 'Tú', 'Objective': 'Objetivo', 'Place': 'Lugar', 'Your garage': 'Tu taller', 'Patrol search': 'Zona de búsqueda',
    'Spotted by the Harbor Patrol': 'La Patrulla del Puerto te vio', 'You lost them': 'Los perdiste', 'New job': 'Nuevo trabajo', 'Job from {who}': 'Trabajo de {who}', 'for {g}': 'para {g}',
    'Stop here to start {t}': 'Detente aquí para empezar {t}', 'Stop here to try {t} again': 'Detente aquí para volver a intentar {t}',
    'The Docks': 'Los Muelles', 'Midtown': 'El Centro', 'Old Quarter': 'Barrio Viejo', 'Gull Heights': 'Altos de la Gaviota', 'Tern Park': 'Parque Charrán', 'Slickwater': 'Slickwater',
    'Pier 4': 'Muelle 4', "Odell's Garage": 'Taller de Odell', 'The Brine Diner': 'Cafetería La Salmuera', 'Harbor Patrol Depot': 'Cuartel de la Patrulla', 'Gull Lookout': 'Mirador de la Gaviota',
    // ---------------- caught, knocked out, a job over ----------------
    'Run to ground': 'Sin escapatoria', 'Caught by the Harbor Patrol': 'Te atrapó la Patrulla del Puerto', 'Out cold': 'Fuera de combate', 'Knocked out': 'Te desmayaste',
    'They write you a fine, take it out of your cash and let you go from the Patrol Depot with a warning.': 'Te ponen una multa, la descuentan de tu dinero y te sueltan en el Cuartel con una advertencia.',
    'You come round on a bench by the pier with a sore head and a fuzzy memory of the last few minutes.': 'Despiertas en un banco junto al muelle, con dolor de cabeza y sin recordar bien los últimos minutos.',
    'Job done': 'Trabajo hecho', 'Done again, half pay': 'Hecho otra vez, media paga', 'Job failed': 'Trabajo fallido', '{t} done': '{t}: hecho', 'Nicely done.': 'Bien hecho.',
    'You earned {cash}.': 'Ganaste {cash}.', 'You earned {cash}, with a {bonus} bonus.': 'Ganaste {cash}, con {bonus} de extra.', 'Time {t}. Your best yet!': 'Tiempo {t}. ¡Tu mejor marca!', 'Time {t}. Best {b}.': 'Tiempo {t}. Mejor {b}.',
    'Try it again from its marker on the map.': 'Inténtalo otra vez desde su marca en el mapa.', 'Mission failed': 'Trabajo fallido', 'Mission abandoned': 'Trabajo abandonado', 'Something went wrong': 'Algo salió mal',
    'The Harbor Patrol caught you': 'Te atrapó la Patrulla del Puerto', 'You were knocked out': 'Te desmayaste',
    // ---------------- the Jobs list ----------------
    'Do {t} first.': 'Primero haz {t}.', 'For {g}. Delivered {n}, best pay {c}.': 'Para {g}. Entregados: {n}. Mejor paga: {c}.', 'For {g}. As many as you like, and the pay goes up.': 'Para {g}. Todos los que quieras, y la paga va subiendo.',
    'For {g}. You are on it.': 'Para {g}. Estás en ello.', 'For {g}. Best time {t}.': 'Para {g}. Mejor tiempo: {t}.', 'For {g}. Its ring is on the map.': 'Para {g}. Su aro está en el mapa.',
    'Play hot': 'Jugar en alerta', 'Hot: {t}.': 'En alerta: {t}.', 'Done hot, full pay': 'Hecho en alerta, paga entera', 'Hot run: the Patrol is after you already': 'En alerta: la Patrulla ya va por ti', 'You lost them. It still counts as a hot run': 'Los perdiste. Sigue contando como en alerta',
    'Play hot: the Patrol is after you from the start. Full pay, and its own best time.': 'Jugar en alerta: la Patrulla te persigue desde el principio. Paga entera y mejor tiempo aparte.',
    'Play again': 'Jugar otra vez', 'Try again': 'Reintentar', 'Start over': 'Empezar de nuevo', 'Playing a finished job again pays half, plus any bonus.': 'Repetir un trabajo terminado paga la mitad, más los extras.',
    // ---------------- the garage ----------------
    'Resprays': 'Pintura', 'Wheels': 'Ruedas', 'Horns': 'Bocinas', 'Cars': 'Autos', 'Drive off': 'Salir', 'As it came': 'Como vino', 'Its own horn': 'La suya', 'On your car': 'En tu auto', 'Yours': 'Tuyo', 'Press again to buy': 'Pulsa otra vez para comprar',
    'Not enough cash. Car orders pay well.': 'No te alcanza. Los encargos de autos pagan bien.', 'It shows on your own car, whichever one that is.': 'Se ve en tu propio auto, sea cual sea.', 'Press one to hear it.': 'Pulsa una para oírla.',
    'The car you pick waits for you at Pier 4, and wears everything you have bought.': 'El auto que elijas te espera en el Muelle 4, con todo lo que hayas comprado puesto.', 'Odell has mended your car.': 'Odell arregló tu auto.',
    'That little Pip on the forecourt is yours now. It always was too honest for me.': 'Ese Pip chiquito de la entrada ahora es tuyo. Siempre fue demasiado honrado para mí.', 'Stop in the teal bay whenever you want it painted.': 'Detente en el puesto turquesa cuando quieras pintarlo.',
    'Ferry White': 'Blanco Ferry', 'Tar Black': 'Negro Brea', 'Moss': 'Musgo', 'Low Tide': 'Marea Baja', 'Signal Coral': 'Coral Señal', 'Quay Yellow': 'Amarillo Muelle', 'Plum Dusk': 'Atardecer Ciruela', 'Copper Kettle': 'Tetera de Cobre',
    'Painted White': 'Pintadas de blanco', 'Soot': 'Hollín', 'Brass': 'Latón', 'Coral Dish': 'Plato Coral', 'Sea Glass': 'Vidrio de Mar', 'Two Tone': 'Dos Tonos', 'Ship Coming In': 'Barco a la Vista', 'Quack': 'Cuac', 'Shave and a Haircut': 'Una copita de ojén',
    // ---------------- tips ----------------
    'Click the view to look around. W A S D to walk, Shift to run.': 'Haz clic en la vista para mirar. W A S D para caminar, Shift para correr.', 'Drag on the left to walk, on the right to look around.': 'Arrastra a la izquierda para caminar y a la derecha para mirar.',
    'Stand in the coral ring to start a job. On the map, jobs are coral diamonds.': 'Párate en el aro coral para empezar un trabajo. En el mapa son rombos coral.',
    'The Harbor Patrol is after you. Get out of the red ring on the map and stay out of sight.': 'La Patrulla del Puerto te busca. Sal del círculo rojo del mapa y que no te vean.', 'They lost sight of you. Stay hidden until the HEAT bar runs out.': 'Te perdieron de vista. Escóndete hasta que se vacíe la ALERTA.',
    'W to drive, S to brake and reverse, A and D to steer. Space is the handbrake.': 'W para avanzar, S para frenar y retroceder, A y D para girar. Espacio es el freno de mano.', 'Hold Gas to drive and steer with your left thumb. Brake also reverses.': 'Mantén Acelerar y gira con el pulgar izquierdo. Frenar también retrocede.',
    'This car is badly damaged and losing power. Take another one.': 'Este auto está muy dañado y pierde fuerza. Toma otro.', 'M opens the map of the whole city.': 'M abre el mapa de toda la ciudad.', 'The map button shows the whole city.': 'El botón del mapa muestra toda la ciudad.',
    'C moves the camera further back.': 'C aleja la cámara.', 'Careful. A harder knock than that gets reported.': 'Cuidado. Si es más fuerte que eso, alguien avisa.',
    // ---------------- jobs: words several of them use ----------------
    'Lose the Harbor Patrol': 'Pierde a la Patrulla del Puerto', "Bring the {car} to Odell's Garage": 'Lleva el {car} al Taller de Odell', 'You left the car behind': 'Dejaste el auto atrás', 'The car is gone': 'El auto ya no está', 'Get back in the van': 'Vuelve a la furgoneta', 'Get back in a car': 'Vuelve a un auto',
    // ---------------- 1 Borrowed Time ----------------
    'Borrowed Time': 'Tiempo Prestado', 'A rival crew left my coupe in a dock yard. Bring it home to my garage. That one, not another.': 'Otra banda dejó mi cupé en un patio del muelle. Tráelo a mi taller. Ese, no otro.',
    'Find the coupe in the dock yard': 'Busca el cupé en el patio del muelle', 'Somebody tipped off the Harbor Patrol. Shake them!': 'Alguien avisó a la Patrulla del Puerto. ¡Piérdelos!', "Take the coupe to Odell's Garage": 'Lleva el cupé al Taller de Odell', "Deliver the coupe to Odell's Garage": 'Entrega el cupé en el Taller de Odell',
    'Get back in the coupe': 'Vuelve al cupé', "That's not my coupe. Go get it.": 'Ese no es mi cupé. Ve por él.', "Don't leave my coupe out there.": 'No dejes mi cupé tirado por ahí.', 'Clean. Now bring it to the garage.': 'Limpio. Ahora tráelo al taller.',
    'Not with the Patrol behind you. Lose them first.': 'No con la Patrulla detrás. Piérdelos primero.', 'Not a scratch. Well, a few. Thanks.': 'Ni un rasguño. Bueno, unos pocos. Gracias.', 'The coupe is gone': 'El cupé ya no está', 'The coupe never showed': 'El cupé nunca apareció',
    // ---------------- 2 Lunch Rush ----------------
    'Lunch Rush': 'Hora del Almuerzo', 'Three lunches, a clock for each. Hot pays full, cold pays half. There is soup.': 'Tres almuerzos, un reloj para cada uno. Caliente se paga entero; frío, la mitad. Hay sopa.',
    'Deliver lunch {n} of 3 in {d}': 'Entrega el almuerzo {n} de 3 en {d}', 'Careful! That was the soup.': '¡Cuidado! Esa era la sopa.', 'One down. Next one, quick.': 'Uno menos. El siguiente, rápido.', 'Last one. Go!': 'El último. ¡Vamos!',
    'All hot, not a drop spilled. Bonus!': 'Todo caliente y ni una gota derramada. ¡Extra!', 'All hot. Bit of soup on the seats, so no bonus.': 'Todo caliente. Hay sopa en los asientos, así que sin extra.', 'All delivered. Cold ones pay half.': 'Todo entregado. Los fríos se pagan a la mitad.',
    'Cold: half pay. Take lunch {n} of 3 to {d}': 'Frío: mitad de paga. Lleva el almuerzo {n} de 3 a {d}', 'That one is cold. Half pay. Take it anyway.': 'Ese ya está frío. Mitad de paga. Llévalo igual.', 'Cold lunches: {n} of 3, half pay each.': 'Almuerzos fríos: {n} de 3, a mitad de paga cada uno.', 'No orders today': 'Hoy no hay pedidos',
    // ---------------- 3 Wedding Cake ----------------
    'Wedding Cake': 'Pastel de Bodas', 'Three tiers and two sugar doves for a wedding in Tern Park. It is in the van. Hard corners and hard braking will ruin it.': 'Tres pisos y dos palomas de azúcar para una boda en el Parque Charrán. Está en la furgoneta. Las curvas y los frenazos lo arruinan.',
    'Get in the white van': 'Sube a la furgoneta blanca', 'Cake': 'Pastel', 'The cake is in the van, love.': 'El pastel está en la furgoneta, cariño.', 'You cannot leave a cake in the sun!': '¡No se deja un pastel al sol!',
    'I can hear it sliding from here. Slower on the corners!': 'Lo oigo resbalar desde aquí. ¡Más despacio en las curvas!', 'The cake is a pudding': 'El pastel es un budín', 'The van is gone': 'La furgoneta ya no está', 'The van never showed': 'La furgoneta nunca apareció',
    'Ah. The van. I may have forgotten to ask its owner. They are looking round the diner. Slip away, gently!': 'Ah. La furgoneta. Quizá olvidé pedirle permiso al dueño. Están buscando cerca de la cafetería. ¡Escápate, con cuidado!',
    'Somebody has seen the van again. Out of that circle, and stay out of their sight!': 'Alguien volvió a ver la furgoneta. ¡Sal de ese círculo y que no te vean!', 'They have seen the van! Lose them, and mind the cake': '¡Vieron la furgoneta! Piérdelos y cuida el pastel', 'Get out of the search area unseen': 'Sal de la zona de búsqueda sin que te vean',
    'Take the cake to the wedding in Tern Park': 'Lleva el pastel a la boda en el Parque Charrán', 'Both doves still on top. You are a marvel.': 'Las dos palomas siguen arriba. Eres una maravilla.', 'A little lean to it. They will think it is modern.': 'Quedó un poco torcido. Pensarán que es moderno.', 'We will call it a trifle.': 'Diremos que es un postre en capas.',
    // ---------------- 4 Slow Tail ----------------
    'Slow Tail': 'Sombra Lenta', 'Fenn has something of mine, and I want to know where he sleeps. Yellow Marlow, just up the road. Follow him. Do not let him see you.': 'Fenn tiene algo mío y quiero saber dónde duerme. Marlow amarillo, aquí cerca. Síguelo. Que no te vea.',
    'Distance': 'Distancia', 'Get behind the yellow Marlow': 'Ponte detrás del Marlow amarillo', 'Get in a car. Fenn is about to leave': 'Súbete a un auto. Fenn está por irse', 'Suspicion': 'Sospecha', 'Fenn saw you': 'Fenn te vio', 'Fenn got away': 'Fenn se escapó', 'Fenn never showed': 'Fenn nunca apareció',
    'There he goes. Three or four lengths back, and hands off the horn.': 'Ahí va. Tres o cuatro autos atrás, y ni toques la bocina.', 'He keeps looking in his mirror. Drop back.': 'No deja de mirar el espejo. Aléjate un poco.', 'You lost him': 'Lo perdiste', 'You are losing him. Catch up!': '¡Se te escapa! Alcánzalo',
    'Too close. Drop back': 'Demasiado cerca. Aléjate', 'Follow Fenn. Keep your distance': 'Sigue a Fenn. Guarda distancia', 'He has stopped. Hang back and watch where he goes.': 'Se detuvo. Quédate atrás y mira adónde va.', 'Stay back and watch': 'Quédate atrás y observa',
    'Gull Lookout. So that is where my gull went. Now slip away before he comes out.': 'El Mirador de la Gaviota. Así que ahí fue a parar mi gaviota. Vete antes de que salga.', 'Leave without a fuss': 'Vete sin hacer ruido', 'Did you just honk at him?': '¿Acabas de tocarle la bocina?', 'You ran into the man you were following': 'Chocaste con el hombre al que seguías',
    // ---------------- 5 The Golden Gull ----------------
    'The Golden Gull': 'La Gaviota de Oro', 'My gull is in the court of that villa, on a stand, showing off. Fetch it back. On foot, and quietly.': 'Mi gaviota está en el patio de esa villa, en un pedestal, presumiendo. Tráela. A pie y sin ruido.',
    'One guard walks the front garden, one walks round the house. The back wall has a gap, on the next street. Stay out of their light.': 'Un guardia recorre el jardín y otro rodea la casa. El muro de atrás tiene un hueco, en la otra calle. No entres en su luz.',
    'Take the golden gull from the court': 'Toma la gaviota de oro del patio', 'Lifting the gull: hold still': 'Levantando la gaviota: quieto', 'Heavier than it looks, is it not? Now out, the way you like.': 'Pesa más de lo que parece, ¿no? Ahora sal por donde quieras.', 'Get out without being seen': 'Sal sin que te vean',
    'Not a peep. Take it to the ferry hut at Pier 4.': 'Ni un ruido. Llévala a la caseta del ferry, en el Muelle 4.', 'Take the gull to Pier 4': 'Lleva la gaviota al Muelle 4', 'Hello, old bird. I won her fair and square, you know. Mostly.': 'Hola, vieja amiga. La gané limpiamente, ¿sabes? Casi.',
    'Noticed': 'Te notan', 'A guard saw you': 'Te vio un guardia', 'They have called it in. Run!': 'Ya avisaron. ¡Corre!', 'They saw your face. Shake them off, then finish it.': 'Te vieron la cara. Piérdelos y luego termina.',
    // ---------------- 6 Shopping List ----------------
    'Shopping List': 'Lista de Compras', 'Three cars, three streets, one buyer who is always early. Bring them here one at a time. The clock is running.': 'Tres autos, tres calles y un comprador que siempre llega temprano. Tráelos de a uno. El reloj corre.',
    'Fetch the {car}, {n} of 3': 'Busca el {car}, {n} de 3', 'The buyer has gone': 'El comprador se fue', 'The cars never showed': 'Los autos nunca aparecieron', 'Lovely. Your own car is out front. Next one!': 'Precioso. Tu auto está afuera. ¡El siguiente!',
    'I will hammer that out. Your own car is out front. Next one!': 'Eso lo arreglo a martillazos. Tu auto está afuera. ¡El siguiente!', 'Three for three and not a scratch. I could cry.': 'Tres de tres y ni un rasguño. Casi lloro.', 'That is the list. Buyer is on the phone already.': 'Esa es la lista. El comprador ya está al teléfono.',
    // ---------------- 7 Keep It Running ----------------
    'Keep It Running': 'Motor en Marcha', 'My cousin Dov is collecting an old debt in Midtown. He goes in polite and comes out running. Take my blue Skimmer, and keep the engine on.': 'Mi primo Dov va a cobrar una vieja deuda en El Centro. Entra muy educado y sale corriendo. Llévate mi Skimmer azul y no apagues el motor.',
    'Get a car, then pick up Dov outside the Exchange': 'Consigue un auto y recoge a Dov frente a la Bolsa', 'Pull up outside the Exchange and wait for Dov': 'Para frente a la Bolsa y espera a Dov', 'Lose the Harbor Patrol before you go near Dov': 'Pierde a la Patrulla antes de acercarte a Dov',
    'That is my lift! Do not go anywhere!': '¡Ese es mi transporte! ¡No te muevas!', 'Wait for Dov to get in': 'Espera a que suba Dov', 'You left without Dov': 'Te fuiste sin Dov', 'Nobody came': 'No vino nadie', 'The second car is gone': 'El segundo auto ya no está',
    'Go, go, go! There is a white Drayman waiting for us. They will be looking for this one.': '¡Vamos, vamos! Nos espera un Drayman blanco. Van a buscar este auto.', 'Swap to the white Drayman': 'Cambia al Drayman blanco', 'Get out of their sight, then swap cars': 'Que no te vean, y luego cambia de auto',
    'And just like that, we are two people in a truck.': 'Y así, sin más, somos dos personas en una camioneta.', 'They watched us do that! Drive!': '¡Nos vieron hacerlo! ¡Arranca!', 'Drop Dov at Pier 4': 'Deja a Dov en el Muelle 4', 'Tell Nell the debt is settled. And that I am moving to the islands.': 'Dile a Nell que la deuda está saldada. Y que me mudo a las islas.',
    // ---------------- 8 Evidence ----------------
    'Evidence': 'Pruebas', 'The Patrol has my ledger in the yard behind their depot. Every name is in it, and one of them is yours.': 'La Patrulla tiene mi libro de cuentas en el patio de su cuartel. Ahí están todos los nombres, y uno es el tuyo.',
    'There is a side gate in the west wall. Old lock. Three of them walk the yard, and the cage is at the back.': 'Hay una puerta lateral en el muro oeste. Cerradura vieja. Tres de ellos rondan el patio, y la jaula está al fondo.',
    'Pick the lock on the side gate': 'Abre la cerradura de la puerta lateral', 'Picking the lock: hold still': 'Abriendo la cerradura: quieto', 'That is the easy part. Mind the lights.': 'Esa es la parte fácil. Cuidado con las luces.', 'Take the ledger from the evidence cage': 'Saca el libro de la jaula de pruebas',
    'Opening the cage: hold still': 'Abriendo la jaula: quieto', 'That is the one. Do not read it. Just bring it out.': 'Ese es. No lo leas. Solo sácalo.', 'Clean as a whistle. Nell has the oven on.': 'Limpio como un silbido. Nell ya tiene el horno prendido.', 'Take the ledger to The Brine Diner': 'Lleva el libro a la Cafetería La Salmuera',
    'In it goes. Ledger pie. Nobody ever has to know who we are.': 'Y adentro. Pastel de libro. Nadie tiene por qué saber quiénes somos.',
    // ---------------- car orders ----------------
    'Car Order': 'Encargo de Auto', 'I have a buyer for a {car}. ${n} if you bring it whole.': 'Tengo comprador para un {car}. ${n} si lo traes entero.', 'Bring Odell a {car}: there is one near you': 'Tráele a Odell un {car}: hay uno cerca', 'Find a {car}. Try {d}': 'Busca un {car}. Prueba en {d}', 'Find a {car}': 'Busca un {car}',
    "Not your own one. Somebody else's.": 'El tuyo no. El de otra persona.', 'The buyer went elsewhere': 'El comprador se fue a otro lado', 'Look at that. Not a mark on it.': 'Mira eso. Ni una marca.', 'It will polish out.': 'Con un pulido sale.', 'I said a car. This is a kit.': 'Pedí un auto. Esto es un rompecabezas.',
    // ---------------- the page before the game opens ----------------
    'Not available yet': 'Todavía no está disponible', 'This game is still being made.': 'Este juego todavía se está haciendo.', 'Back to the Back Room': 'Volver al Back Room'
  });
})();
