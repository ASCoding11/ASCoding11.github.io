// Stringwatch in Spanish (see the comment at the top of ../lang.js). English → Spanish, in our own words.
// The puppets' names (Vell, Pirouette, Gully, the Prompter → el Apuntador) and the theatre's name stay as they are.
(function () {
  if (!window.BackRoomLang) return;
  BackRoomLang.add({
    // page and top bar
    'Stringwatch: the projection booth of the Halloway Marionette Theatre': 'Stringwatch: la cabina de proyección del Teatro de Marionetas Halloway',
    'Back to the Back Room': 'Volver al Back Room', 'How to play': 'Cómo jugar', 'Sound (M)': 'Sonido (M)', 'Sound on or off': 'Sonido sí o no',
    'Pause (Esc)': 'Pausa (Esc)', 'Pause': 'Pausa',
    // title
    'The Halloway Marionette Theatre · night watch': 'Teatro de Marionetas Halloway · guardia nocturna',
    'The theatre closed in 1962. The puppets never left. Sit in the old projection booth from midnight to six, watch the cameras, drop the shutters, and keep the power on until dawn.':
      'El teatro cerró en 1962. Las marionetas nunca se fueron. Quédate en la vieja cabina de proyección de medianoche a las seis, vigila las cámaras, baja las persianas y mantén la energía hasta el amanecer.',
    'Pick a night': 'Elige una noche', 'Clock in': 'Fichar', 'Opening the booth…': 'Abriendo la cabina…', 'Clock in · Night {n}': 'Fichar · Noche {n}', 'Clock in · Encore': 'Fichar · Bis',
    'Encore': 'Bis', 'Night {n}': 'Noche {n}',
    'Calm mode (no shaking or lunges)': 'Modo tranquilo (sin sacudidas ni sustos de cerca)',
    'Sound captions': 'Subtítulos de sonidos', 'Footsteps, close': 'Pasos, cerca', 'Footsteps, far off': 'Pasos, a lo lejos', 'Little bells above': 'Cascabeles arriba', 'Dragging': 'Algo se arrastra', 'Ticking': 'Tictac',
    'Bang. It gave up.': 'Golpe. Se rindió.', 'Bang above. It gave up.': 'Golpe arriba. Se rindió.',
    'Six hours. Four puppets. One battery.': 'Seis horas. Cuatro marionetas. Una batería.',
    'Furthest night survived: {n}': 'Noche más lejana superada: {n}', 'You survived the Encore.': 'Sobreviviste al Bis.',
    '— Marsh, the last watchman': '— Marsh, el último vigilante',
    // HUD and controls
    'Power': 'Energía', 'Power use': 'Consumo', 'Light': 'Luz', 'Shutter': 'Persiana', 'Vent': 'Rejilla', 'Crank': 'Manivela', 'Cameras': 'Cámaras',
    'Left hall light (hold)': 'Luz del pasillo izquierdo (mantener)', 'Right hall light (hold)': 'Luz del pasillo derecho (mantener)',
    'Look, or pick a camera': 'Mirar o elegir cámara', 'Left light (hold)': 'Luz izquierda (mantener)', 'Right light (hold)': 'Luz derecha (mantener)', 'Crank (hold)': 'Manivela (mantener)', 'Lights up (CAM 8)': 'Luces (CAM 8)',
    'Left shutter': 'Persiana izquierda', 'Right shutter': 'Persiana derecha', 'Vent cover': 'Tapa de la rejilla', 'Crank the generator (hold)': 'Gira la manivela del generador (mantener)',
    'Camera map': 'Mapa de cámaras', 'NO SIGNAL': 'SIN SEÑAL', 'Lights up': 'Luces', '(L)': '(L)',
    'YOU': 'TÚ',   // your spot on the camera map
    // the camera buttons' names for screen readers
    'CAM 1 Stage': 'CAM 1 Escenario', 'CAM 2 Stalls': 'CAM 2 Platea', 'CAM 3 West Hall': 'CAM 3 Pasillo oeste', 'CAM 4 East Hall': 'CAM 4 Pasillo este',
    'CAM 5 Dressing Room': 'CAM 5 Camerino', 'CAM 6 Wings': 'CAM 6 Bastidores', 'CAM 7 Fly Loft': 'CAM 7 Peine', 'CAM 8 Prompt Box': 'CAM 8 Concha del apuntador',
    '12 AM': '12 AM', 'Stage': 'Escenario', 'Stalls': 'Platea', 'West Hall': 'Pasillo oeste', 'East Hall': 'Pasillo este', 'Dressing Room': 'Camerino',
    'Wings': 'Bastidores', 'Fly Loft': 'Peine', 'Prompt Box': 'Concha del apuntador',
    'Hold Light to check each doorway.': 'Mantén Luz para revisar cada puerta.',
    'Cranking… they can hear it.': 'Girando la manivela… te oyen.',
    'The power is out.': 'Se cortó la luz.',
    // notes
    'Welcome to the booth. The power runs off the old house battery and it won\'t last if you\'re careless. Hold a light to check a doorway. If someone\'s standing there, drop the shutter until you hear them give up. Vell walks the west hall. He won\'t move while you watch him on the cameras.':
      'Bienvenido a la cabina. La energía sale de la vieja batería del teatro y no durará si te descuidas. Mantén una luz para revisar una puerta. Si hay alguien parado ahí, baja la persiana hasta que oigas que se rinde. Vell recorre el pasillo oeste. No se mueve mientras lo miras por las cámaras.',
    'Pirouette is out of her dressing room now: east hall, right door. She\'s light on her feet and can skip a room. If you hear little bells in the ceiling, that\'s Gully in the vent over the desk. Close it.':
      'Pirouette ya salió de su camerino: pasillo este, puerta derecha. Es ágil y puede saltarse una sala. Si oyes cascabeles en el techo, es Gully en la rejilla sobre el escritorio. Ciérrala.',
    'Don\'t forget the Prompter under the stage. Check CAM 8. When his curtain moves, give him the Lights up. If the box is empty, shut the door on whichever side you hear dragging. Fast.':
      'No te olvides del Apuntador bajo el escenario. Revisa la CAM 8. Cuando se mueva su cortina, dale Luces. Si la concha está vacía, cierra la puerta del lado donde oigas arrastrarse algo. Rápido.',
    'The battery runs down quicker these nights. The hand crank on the desk works, but it\'s loud, and they all hear it. Crank when the halls are quiet.':
      'Estas noches la batería se gasta más rápido. La manivela del escritorio funciona, pero hace ruido y todos la oyen. Gírala cuando los pasillos estén tranquilos.',
    'Last night of the week. Whatever happens, stay in the booth until six. Morning puts them back on their strings.':
      'Última noche de la semana. Pase lo que pase, quédate en la cabina hasta las seis. La mañana los vuelve a colgar de sus hilos.',
    'Encore. Everyone, all at once, from the first minute. I never made it to six on one of these. Maybe you will.':
      'Bis. Todos a la vez, desde el primer minuto. Yo nunca llegué a las seis en una de estas. Quizás tú sí.',
    // pause and results
    'Paused': 'En pausa', 'The clock has stopped. So have they.': 'El reloj se detuvo. Ellos también.', 'Back to the booth': 'Volver a la cabina',
    'Restart night': 'Reiniciar la noche', 'Leave': 'Salir', 'Next night': 'Siguiente noche', 'Try again': 'Intentar de nuevo', 'Main menu': 'Menú principal',
    'Play the Encore': 'Jugar el Bis', 'Night {n} survived': 'Noche {n} superada', 'Encore survived': 'Bis superado', 'Caught': 'Atrapado',
    'Power left: {p}%': 'Energía restante: {p}%',
    'The week is over. Morning puts them back on their strings. One more night is waiting, if you dare: the Encore.': 'Terminó la semana. La mañana los vuelve a colgar de sus hilos. Queda una noche más, si te atreves: el Bis.',
    'Nobody has ever stayed for the whole Encore. Until now.': 'Nadie se había quedado todo el Bis. Hasta ahora.',
    'Morning puts them back on their strings. Same time tomorrow.': 'La mañana los vuelve a colgar de sus hilos. Mañana a la misma hora.',
    'Ringmaster Vell came through the left door.': 'El maestro de ceremonias Vell entró por la puerta izquierda.',
    'Hold the left light now and then. When he is in the doorway, drop the left shutter until you hear him bang and leave. Watching him on CAM 3 keeps him still.':
      'Enciende la luz izquierda de vez en cuando. Si está en la puerta, baja la persiana izquierda hasta que lo oigas golpear e irse. Mirarlo en la CAM 3 lo mantiene quieto.',
    'Pirouette danced in through the right door.': 'Pirouette entró bailando por la puerta derecha.',
    'She can skip a room, so check the right doorway even when CAM 4 looked empty a moment ago.': 'Puede saltarse una sala, así que revisa la puerta derecha aunque la CAM 4 pareciera vacía hace un momento.',
    'Gully dropped out of the vent.': 'Gully cayó de la rejilla.',
    'Little bells in the ceiling mean he is in the vent over the desk. Close it until they stop.': 'Los cascabeles en el techo significan que está en la rejilla sobre el escritorio. Ciérrala hasta que paren.',
    'The Prompter came up from under the stage.': 'El Apuntador subió desde debajo del escenario.',
    'Give him Lights up on CAM 8 whenever his curtain opens. If the box is empty, shut the side you hear dragging.': 'Dale Luces en la CAM 8 cada vez que se abra su cortina. Si la concha está vacía, cierra el lado donde oigas arrastrarse algo.',
    'The power ran out.': 'Se acabó la energía.',
    'Each thing you switch on adds to the drain. Use the crank when the halls are quiet, and keep shutters down only while someone is there.':
      'Cada cosa que enciendes gasta más. Usa la manivela cuando los pasillos estén tranquilos y deja las persianas bajas solo mientras haya alguien.',
    // how to play
    'Survive from 12 AM to 6 AM (about four and a half minutes). Four puppets roam the theatre. Each comes for you a different way. Everything you switch on drains the battery, so use only what you need.':
      'Sobrevive de las 12 AM a las 6 AM (unos cuatro minutos y medio). Cuatro marionetas rondan el teatro. Cada una viene por ti de otra forma. Todo lo que enciendes gasta batería, así que usa solo lo necesario.',
    'The booth': 'La cabina', 'Hold to light the left or right doorway': 'Mantén para iluminar la puerta izquierda o derecha',
    'Drop or raise the left or right shutter': 'Baja o sube la persiana izquierda o derecha', 'Close or open the vent above the desk': 'Cierra o abre la rejilla sobre el escritorio',
    'Cameras up or down;': 'Cámaras arriba o abajo;', 'or': 'o', 'pick one': 'elige una', 'Hold to crank the generator': 'Mantén para girar la manivela del generador',
    '/ mouse': '/ ratón', 'Look around (move the mouse to the edge of the screen)': 'Mira alrededor (lleva el ratón al borde de la pantalla)', 'Pause, sound': 'Pausa, sonido',
    'Drag': 'Arrastra', 'Look left and right': 'Mira a izquierda y derecha', 'Hold to turn and light that doorway': 'Mantén para girarte e iluminar esa puerta', 'Tap to drop or raise it': 'Toca para bajarla o subirla',
    'Vent · Crank · Cameras': 'Rejilla · Manivela · Cámaras', 'Close the vent, hold to crank, open the cameras': 'Cierra la rejilla, mantén para girar la manivela, abre las cámaras',
    'The company': 'La compañía', 'Ringmaster Vell': 'El maestro de ceremonias Vell', 'The Prompter': 'El Apuntador',
    'Walks the west hall to your left door. He will not move while you watch him on a camera.': 'Recorre el pasillo oeste hasta tu puerta izquierda. No se mueve mientras lo miras por una cámara.',
    'Dances the east hall to your right door. Also holds still when watched, but she can leap two rooms at once.': 'Baila por el pasillo este hasta tu puerta derecha. También se queda quieta si la miras, pero puede saltar dos salas de una vez.',
    'Crawls through the fly loft to the vent over your desk. Listen for little bells, then close the vent.': 'Se arrastra por el peine hasta la rejilla sobre tu escritorio. Escucha los cascabeles y cierra la rejilla.',
    'Hides in the prompt box under the stage (CAM 8). Hit Lights up when his curtain moves. If the box is empty, he\'s coming: shut the side you hear dragging.':
      'Se esconde en la concha bajo el escenario (CAM 8). Pulsa Luces cuando se mueva su cortina. Si la concha está vacía, viene hacia ti: cierra el lado donde oigas arrastrarse algo.',
    'Staying alive': 'Seguir con vida',
    'If a light shows someone in a doorway, drop that shutter and wait for the bang that means they gave up. The crank on the desk recharges the battery, but the noise makes every puppet restless and your hands are too busy for the cameras. If the power runs out, pray for six o\'clock.':
      'Si una luz muestra a alguien en una puerta, baja esa persiana y espera el golpe que significa que se rindió. La manivela del escritorio recarga la batería, pero el ruido pone inquietas a todas las marionetas y tus manos están demasiado ocupadas para las cámaras. Si se acaba la energía, reza por que lleguen las seis.',
    'Got it': 'Entendido',
    'Night note': 'Nota de la noche', 'Result': 'Resultado',
    // painted on the theatre's papers, signs and labels (SW.words in surfaces.js)
    'MARIONETTE THEATRE': 'TEATRO DE MARIONETAS', 'NIGHTLY AT EIGHT': 'TODAS LAS NOCHES A LAS OCHO',
    'and his Circus of Strings': 'y su Circo de Hilos', 'the Dancer Who Never Tires': 'la Bailarina Incansable', 'the Fool in the Rafters': 'el Bufón de las Vigas',
    'SEASON OF 1961': 'TEMPORADA DE 1961', 'LAST WEEK · 1962': 'ÚLTIMA SEMANA · 1962',
    'NIGHT LOG': 'REGISTRO NOCTURNO', '12:40 vell, west': '12:40 vell, oeste', '1:15 bells in vent': '1:15 cascabeles', '2:02 left shutter': '2:02 persiana izq.',
    '2:41 battery 38': '2:41 batería 38', '3:30 curtain open': '3:30 telón abierto', '4:10 dragging, R': '4:10 arrastre, der.',
    'STAGE': 'ESCENARIO', 'STALLS': 'PLATEA', 'WEST': 'OESTE', 'EAST': 'ESTE', 'BOOTH': 'CABINA', 'THE HALLOWAY  PLAN': 'PLANO DEL HALLOWAY',
    'Welcome to the booth.': 'Esta es tu cabina.', 'The power runs off the': 'La energía viene de la', 'old house battery and': 'vieja batería del teatro', 'it won\u2019t last if you\u2019re': 'y no dura si la gastas',
    'careless. Hold a light': 'sin cuidado. Mantén una', 'to check a doorway.': 'luz para ver cada puerta.',
    'BATTERY': 'BATERÍA', 'HOUSE SUPPLY': 'RED DEL TEATRO', 'LEFT SHUTTER': 'PERSIANA IZQ.', 'RIGHT SHUTTER': 'PERSIANA DER.', 'VENT': 'REJILLA', 'HOUSE BATTERY': 'BATERÍA', 'NO SMOKING': 'NO FUMAR',
    'REEL 1': 'ROLLO 1', 'REEL 2': 'ROLLO 2', 'REEL 5': 'ROLLO 5', 'SPARE': 'REPUESTO', 'DO NOT RUN': 'NO PROYECTAR',
    'WEST HALL': 'PASILLO OESTE', 'ADMIT ONE': 'ENTRADA', 'TICKETS': 'ENTRADAS'
  });
})();
