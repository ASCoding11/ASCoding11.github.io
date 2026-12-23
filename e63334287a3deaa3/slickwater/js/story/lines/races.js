/* The four races (js/story/races.js). Fenn does the commentary. open: at the line · go · way1-3: on the way · ahead, behind: when the lead changes · won.
   Either of the two may be driving, so neither of them speaks. How to write: the top of js/talk.js. */
RP.Talk.write('race-pete', `
== open story
pete: Hi! It's Pete. From the van. I'm not chasing you. I'm next to you.
  > ¡Hola! Soy Pete. El de la camioneta. No te estoy persiguiendo. Estoy a tu lado.
fenn radio: Union Square to Columbus Circle. No rules. Pete's asked if there are any forms. There aren't.
  > De Union Square a Columbus Circle. Sin reglas. Pete preguntó si hay formularios. No hay.
== go bark once
fenn radio: And they're off. Pete's checking his mirrors. Pete's still checking his mirrors.
  > Y arrancan. Pete revisa los espejos. Pete sigue revisando los espejos.
== way1 chat
pete phone: This is my wife's car. She said have fun. She said it like a warning.
  > Este es el auto de mi esposa. Me dijo que me divirtiera. Me lo dijo como advertencia.
== way2 chat
fenn radio: Pete's just let a bus out. You can't teach that.
  > Pete acaba de darle el paso a un autobús. Eso no se enseña.
== way3 chat
pete phone: In the van I get to say things out of the speaker. I miss the speaker.
  > En la camioneta puedo decir cosas por el altavoz. Extraño el altavoz.
== way4 chat
pete phone: If I win, can you not tell the captain? If I lose, can you not tell the captain?
  > Si gano, ¿me haces el favor de no decirle al capitán? Si pierdo, tampoco.
== ahead bark any cool=14
fenn radio: You're in front. He's waving. He's just pleased to be here.
  > Vas adelante. Te está saludando. Está feliz de estar aquí.
== ahead~2
pete phone: Oh, well done! I mean, oh no!
  > ¡Ay, muy bien! Digo... ¡ay, no!
== ahead~3
fenn radio: You've got Pete behind you. You always do. This time he's enjoying it.
  > Traes a Pete detrás. Siempre lo traes. Pero esta vez se está divirtiendo.
== behind bark any cool=14
pete phone: I'm winning! Is this what it's like? It's very windy!
  > ¡Voy ganando! ¿Así se siente? ¡Hace mucho viento!
== behind~2
fenn radio: Pete's in front. I'm going to say that again, for the tape. Pete's in front.
  > Pete va adelante. Lo repito para que quede grabado. Pete va adelante.
== behind~3
pete phone: You're behind me! I keep wanting to pull over and let you catch me!
  > ¡Vienes detrás de mí! ¡Me dan ganas de orillarme para que me alcances!
== won story
pete: Second! I've never been second!
  > ¡Segundo! ¡Nunca había quedado en segundo lugar!
fenn radio: There were two of you, Pete.
  > Eran dos, Pete.
pete: Second!
  > ¡Segundo!
`);

RP.Talk.write('race-river', `
== open story
crew: You're the one who borrowed our truck.
  > Tú eres quien nos pidió prestado el camión.
pete: You borrowed their truck? You borrow EVERYBODY'S trucks!
  > ¿Les pediste el camión? ¡Le pides el camión a TODOS!
fenn radio: Meatpacking to the Battery. River road or avenues. I've bet a sandwich on the avenues.
  > De Meatpacking al Battery. Por el río o por las avenidas. Yo aposté un sándwich a las avenidas.
== go bark once
crew: Collection day!
  > ¡Día de recolección!
== way1 chat
fenn radio: The garbage truck's doing sixty. Things are coming off it. Don't be behind it.
  > El camión de basura va a cien. Se le caen cosas. No vayas detrás.
== way2 chat
crew phone: We do this route at five every morning. We know every light on it.
  > Hacemos esta ruta todos los días a las cinco. Nos sabemos cada semáforo.
== way3 chat
pete phone: Something just landed on my hood. I think it's a chair.
  > Algo me cayó en el capó. Creo que es una silla.
== way4 chat
fenn radio: The crew have stopped for a mattress. No. They've got it. They barely stopped.
  > La cuadrilla se paró por un colchón. No. Ya lo tienen. Casi ni se pararon.
== ahead bark any cool=14
crew phone: Look at that! They can drive it when it's empty, too!
  > ¡Mira nada más! ¡También sabe manejar cuando no trae basura!
== ahead~2
fenn radio: You're in front. It smells better there, I'd think.
  > Vas adelante. Ahí ha de oler mejor, me imagino.
== ahead~3
pete phone: You're in front! I can't see! There's a rug on my windshield!
  > ¡Vas adelante! ¡No veo nada! ¡Traigo una alfombra en el parabrisas!
== behind bark any cool=14
fenn radio: You're behind a garbage truck. Most people are, most mornings. It's not usually a race.
  > Vas detrás de un camión de basura. A casi todos les pasa por la mañana. Normalmente no es una carrera.
== behind~2
crew phone: See you Tuesday!
  > ¡Nos vemos el martes!
== behind~3
fenn radio: You're losing. My sandwich is losing. I'm taking this personally.
  > Vas perdiendo. Mi sándwich va perdiendo. Me lo estoy tomando personal.
== won story
crew: Fair's fair. That's the best anybody's ever done with us behind them.
  > Lo justo es justo. Nadie lo había hecho tan bien con nosotros detrás.
pete: Has anybody seen my bumper?
  > ¿Alguien ha visto mi parachoques?
crew: That's ours now, buddy. It was on the street.
  > Ya es nuestro, amigo. Estaba en la calle.
`);

RP.Talk.write('race-dov', `
== open story
dov: I've read the manual. All of it. There's a chapter on mats.
  > Ya leí el manual. Completo. Hay un capítulo sobre los tapetes.
fenn radio: Guggenheim to Grand Central. Dov, do you know where the gas is?
  > Del Guggenheim a Grand Central. Dov, ¿sabes dónde está el acelerador?
dov: On the right. I intend to stand on it.
  > A la derecha. Pienso pararme encima.
== go bark once
dov phone: OH! Oh, it's very responsive!
  > ¡AY! ¡Ay, responde muy bien!
== way1 chat
fenn radio: Dov is using his turn signals. In a race. He's thanked two people.
  > Dov está usando las direccionales. En una carrera. Ya le dio las gracias a dos personas.
== way2 chat
dov phone: Do you know how long I've spent at red lights? I worked it out. It's a summer.
  > ¿Sabes cuánto tiempo he pasado en semáforos? Hice la cuenta. Es un verano entero.
== way3 chat
dov phone: I had nineteen years of lunch at my desk. And the whole time, there were CARS!
  > Diecinueve años almorcé en mi escritorio. ¡Y todo ese tiempo existían los AUTOS!
== way4 chat
fenn radio: He's asked me to stop saying "accountant". He says today he's a driver.
  > Me pidió que ya no le diga «contador». Dice que hoy es piloto.
== ahead bark any cool=14
dov phone: You go ahead. I'm just going to scream for a moment.
  > Pasa, pasa. Yo solo voy a gritar un momento.
== ahead~2
fenn radio: You've passed him. He said "good afternoon". I heard it on three channels.
  > Lo rebasaste. Te dijo «buenas tardes». Lo oí en tres canales.
== ahead~3
fenn radio: Dov's behind you. He's checking his chart. He's turned it the other way up.
  > Dov viene detrás. Está revisando su gráfica. Ya le dio la vuelta.
== behind bark any cool=14
fenn radio: You're losing to an accountant.
  > Te está ganando un contador.
== behind~2
dov phone: Sorry! Excuse me! Sorry! I'm overtaking!
  > ¡Perdón! ¡Con permiso! ¡Perdón! ¡Voy a rebasar!
== behind~3
dov phone: I'm in front! Is that allowed? Nobody's stopping me!
  > ¡Voy adelante! ¿Se puede? ¡Nadie me detiene!
== won story
dov: Eleven miles an hour faster than anything I've ever done.
  > Dieciocho kilómetros por hora más rápido que cualquier cosa que haya hecho.
fenn radio: Are you all right, Dov?
  > ¿Estás bien, Dov?
dov: I can't feel my hands. It's marvelous. When's the next one?
  > No siento las manos. Es maravilloso. ¿Cuándo es la próxima?
`);

RP.Talk.write('race-all', `
== open story
fenn radio: St. Marks to Federal Hall. The streets get older and narrower and then they stop making sense.
  > De St. Marks a Federal Hall. Las calles se hacen más viejas y más angostas, y luego dejan de tener sentido.
dov: I've made everyone a map.
  > Les hice un mapa a todos.
crew: He's laminated it.
  > Lo plastificó.
pete: I'm going to frame mine.
  > Yo voy a enmarcar el mío.
== go bark once
fenn radio: That's it, they've gone! Would everybody south of Houston please move their car.
  > ¡Listo, arrancaron! Todos los que estén al sur de Houston, por favor muevan su auto.
== way1 chat
pete phone: Dov's just gone past me. He's eating an apple.
  > Dov acaba de rebasarme. Va comiéndose una manzana.
== way2 chat
fenn radio: There's people on the sidewalk with signs. One says "Dov". One says "Where's my trash can".
  > Hay gente en la acera con letreros. Uno dice «Dov». Otro dice «¿Dónde está mi bote?».
== way3 chat
crew phone: We used to think this job was quiet.
  > Antes creíamos que este trabajo era tranquilo.
== way4 chat
dov phone: This street was a cow path, you know! I read that! It explains the corners!
  > ¡Esta calle era un camino de vacas, eh! ¡Lo leí! ¡Eso explica las curvas!
== ahead bark any cool=14
fenn radio: You're in front. Everyone I sold a ticket to is furious.
  > Vas adelante. Todos los que me compraron boleto están furiosos.
== ahead~2
dov phone: Very nicely done! I've written it down!
  > ¡Muy bien hecho! ¡Ya lo anoté!
== ahead~3
crew phone: Hey, no fair! You've got a small one!
  > ¡Oye, no se vale! ¡El tuyo es chiquito!
== behind bark any cool=14
fenn radio: You're not in front. I'm not going to say who is. It's embarrassing.
  > No vas adelante. No voy a decir quién va. Da pena.
== behind~2
pete phone: Is it still a race if I'm enjoying it?
  > ¿Sigue siendo carrera si me estoy divirtiendo?
== behind~3
fenn radio: You're behind. There's still a lot of old street left. Use some of it.
  > Vas detrás. Todavía queda mucha calle vieja. Usa un poco.
== won story
fenn radio: And that's the winner. I'd like to thank the city, which didn't know.
  > Y ya tenemos quien ganó. Quiero agradecerle a la ciudad, que no sabía nada.
pete: Same time next week?
  > ¿A la misma hora la próxima semana?
dov: I've already made the map.
  > Ya hice el mapa.
`);
