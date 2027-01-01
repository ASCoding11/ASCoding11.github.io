/*
 * 16. The Quiet Room, the last heist. How to write: the top of js/talk.js.
 * The room: Hale is nearly right about them. The boxes: each is a building somebody lives in, and nobody tells you what to take. The end pays off the bridge
 * (mission 1), the clock Odell put back, the belt (mission 10) and the tin (mission 8).
 * Flags: f_lift f_guards f_desk f_power f_stairs f_next f_cradle (found in 15) · uplift upout upfront · fire block form · dncradle dnshaft dnfront · kitup kitdown · all most few rich
 */
RP.Talk.write('the-quiet-room', `
== plan story
mara: Up, in, down. Up first.
  > Subir, entrar, bajar. Primero subir.
? 0
{?f_lift} - The service elevator. We're cleaners -> plift
  > El ascensor de servicio. Somos de limpieza
{?f_cradle} - Up the outside -> pout
  > Por afuera
- The front door -> pfront
  > Por la puerta principal
[go plan2]
== plift
[do up lift]
jonah: Do I have to actually clean?
  > ¿De verdad tengo que limpiar?
nell: It wouldn't kill you.
  > No te vas a morir.
== pout
[do up out]
jonah: Outside. Of the building. The outside of it.
  > Afuera. Del edificio. Por la parte de afuera.
mara: Only the last eleven floors.
  > Solo los últimos once pisos.
jonah: Those are the WORST ones.
  > Esos son los PEORES.
== pfront
[do up front]
jonah: Finally. A door.
  > Por fin. Una puerta.

== plan2 story
mara: Now they need a reason to be somewhere else.
  > Ahora necesitan un motivo para estar en otra parte.
? 0
{?f_power} - Fenn. A fire on forty -> pfire
  > Fenn. Un incendio en el cuarenta
- The whole block. For a viewing -> pblock
  > Toda la cuadra. Quieren ver el departamento
{?f_desk} - A form nine, for Stroud -> pform
  > Un formato nueve, para Stroud
[go plan3]
== pfire
[do why fire]
fenn: Not a real one. A very convincing beep.
  > No de verdad. Un pitido muy convincente.
== pblock
[do why block]
nell: Ninety people with folding chairs at three in the morning. Leave it with me.
  > Noventa personas con sillas plegables a las tres de la mañana. Déjamelo a mí.
== pform
[do why form]
odell: I'll need a good pen.
  > Voy a necesitar una buena pluma.

== plan3 story
mara: And down.
  > Y para bajar.
? 0
{?f_cradle} - The window cleaners' cradle -> dcradle
  > La canastilla de los limpiavidrios
{?f_lift} - The elevator shaft, with Dov on the brake -> dshaft
  > El cubo del ascensor, con Dov en el freno
- The front door. With the lights on -> dfront
  > La puerta principal. Con las luces prendidas
[go planend]
== dcradle
[do down cradle]
jonah: Two ropes. And you said one looked tired.
  > Dos cuerdas. Y dijiste que una se veía cansada.
== dshaft
[do down shaft]
dov: I pull it, it stops. I let go, it... also stops, in a way.
  > La jalo y para. La suelto y... también para, en cierto modo.
== dfront
[do down front]
mara: He told us to come. It'd be rude to leave by the window.
  > Él nos invitó. Sería grosero salir por la ventana.
== planend story
odell: Take the Duchess. She's running. I sold the good tools.
  > Llévense a la Duquesa. Ya camina. Vendí las herramientas buenas.
[wait 1]
odell: I put the clock back in. As it was.
  > Le volví a poner el reloj. Tal como estaba.

== drive story
jonah: Mara. If it's empty.
  > Mara. Si está vacío.
mara: It isn't.
  > No está vacío.
jonah: No, but if it is.
  > No, pero si lo está.
[wait 1.2]
mara: Then we'll have had a nice drive.
  > Entonces habremos dado un buen paseo.
== drive2 chat
jonah: What's the first thing you'll do? After.
  > ¿Qué es lo primero que vas a hacer? Después.
mara: Sleep. You?
  > Dormir. ¿Y tú?
jonah: Pay Nell.
  > Pagarle a Nell.
[wait 1]
mara: Nobody's ever paid Nell.
  > A Nell nunca le ha pagado nadie.
jonah: I know. I want to see her face.
  > Ya sé. Quiero verle la cara.
== drive3 chat
fenn radio: I've got the tower on screen. There's one light on, right at the top.
  > Tengo la torre en pantalla. Hay una luz prendida, hasta arriba.
mara: He's waiting up.
  > Nos está esperando despierto.
fenn radio: He's got two cups out. That's either lovely or awful.
  > Sacó dos tazas. Eso es encantador o es terrible.
== drive4 chat
jonah: Do you think he knew? Dad. That it'd be us?
  > ¿Tú crees que papá sabía? ¿Que íbamos a ser nosotros?
mara: You were nine. You were scared of elevators.
  > Tenías nueve años. Te daban miedo los ascensores.
jonah: I'm STILL scared of elevators.
  > TODAVÍA me dan miedo los ascensores.
[wait 1]
mara: Then no. I think he hoped.
  > Entonces no. Creo que tenía la esperanza.
== drive5 chat
dov: May I ask something? What if I need the bathroom?
  > ¿Puedo preguntar algo? ¿Y si tengo que ir al baño?
mara: When?
  > ¿Cuándo?
dov: Generally. From now on.
  > En general. De aquí en adelante.
== drive6 chat
mara: Say it back to me.
  > Repítemelo.
jonah: You turn yours. I turn mine. Nobody lets go.
  > Tú giras la tuya. Yo giro la mía. Nadie suelta.
mara: And if somebody comes in?
  > ¿Y si entra alguien?
jonah: Nobody lets go.
  > Nadie suelta.
mara: And if it's me they've got hold of?
  > ¿Y si me agarran a mí?
[wait 1.6]
jonah: ... Nobody lets go.
  > ... Nadie suelta.
mara: Good.
  > Bien.

== kitup chat
{?uplift} jonah: Overalls. Mine says "Brenda".
  > Overoles. El mío dice «Brenda».
{?upout} jonah: Gloves. And I got us a thermos. It's Nell's soup. Obviously.
  > Guantes. Y traje un termo. Es la sopa de Nell. Obvio.
{?upfront} jonah: Two trash can lids. Don't laugh. They're good lids.
  > Dos tapas de basura. No te rías. Son buenas tapas.
== kitdown chat
{?dncradle} mara: One new rope. That's fifty per cent new ropes.
  > Una cuerda nueva. Es decir, cincuenta por ciento de cuerdas nuevas.
{?dnshaft} mara: Brake pads. Dov, they're for the ELEVATOR. No, not a car. The elevator.
  > Balatas. Dov, son para el ASCENSOR. No, no para un auto. Para el ascensor.
{?dnfront} mara: Forty umbrellas. Trust me.
  > Cuarenta paraguas. Confía en mí.

# --- 2:40, across the street
== sandwich story
! They wait outside the tower until it is time.
  > Esperan afuera de la torre hasta que sea la hora.
{?fire} ! Fenn has sent eleven guards to a fire that isn't there.
  > Fenn mandó a once guardias a un incendio que no existe.
{?block} ! The whole block has come to keep the guards busy.
  > Vino toda la cuadra a mantener ocupados a los guardias.
{?form} ! Stroud got a form that tells him to stand down, and he obeys it.
  > A Stroud le llegó un formulario que le ordena retirarse, y obedece.
nell: Cheese. Cheese. Jonah, yours is cheese.
  > Queso. Queso. Jonah, el tuyo es de queso.
[wait 1.4]
nell: Your father did this street once. Forgot his sandwich. Came all the way back for it.
  > Tu papá trabajó en esta calle una vez. Se le olvidó el sándwich. Regresó hasta la casa por él.
jonah: What happened?
  > ¿Y qué pasó?
nell: He got away with it. They were looking for a man in a hurry.
  > Se salió con la suya. Estaban buscando a un hombre con prisa.
[wait 1.2]
{?fire} fenn radio: Forty is on fire. It isn't. But they've sent eleven people to look.
  > El cuarenta se incendia. No es cierto. Pero mandaron a once personas a ver.
{?block} nell: And here's the block. Good evening, all! Bring your chairs!
  > Y ahí viene la cuadra. ¡Buenas noches a todos! ¡Traigan sus sillas!
{?block} stroud loud: Ma'am, the viewing was Sunday. Ma'am. MA'AM. Please put down the casserole.
  > Señora, la visita fue el domingo. Señora. SEÑORA. Baje esa cacerola.
{?form} stroud radio: Form nine. "Stand down." Signed. Stamped. ... It's perfect. Stand down. It's beautiful.
  > Formato nueve. «Retírense». Firmado. Sellado. ... Es perfecto. Retírense. Es hermoso.

# --- up in the lift, as cleaners. Three stops
== lift1 story
guard: Evening. You're new.
  > Buenas. Son nuevos.
? 7
- We're the night windows -> liftok
  > Somos los de los vidrios de noche
- We're old, we just moisturise -> liftok2
  > Somos viejos, pero nos ponemos crema
* Are we? -> liftbad
  > ¿Ah, sí?
== liftok
guard: At night? You can't see them at night.
  > ¿De noche? De noche no se ven.
jonah: That's how you know they're clean.
  > Así se sabe que están limpios.
== liftok2
guard: What do you use?
  > ¿Cuál usan?
mara: Bleach.
  > Cloro.
== liftbad
[do noise 1]
guard: ... You are, yes.
  > ... Sí, lo son.
== lift2 story
guard: Which floor?
  > ¿Qué piso?
? 7
- Which one's dirtiest? -> lift2a
  > ¿Cuál está más sucio?
- Ninety-four -> lift2b
  > El noventa y cuatro
* The... up one -> liftbad2
  > El de... arriba
== lift2a
guard: Sixty. They had a birthday. There's cake in the printer.
  > El sesenta. Hubo cumpleaños. Hay pastel en la impresora.
== lift2b
guard: Nobody cleans ninety-four. He does it himself. With a little brush.
  > Nadie limpia el noventa y cuatro. Lo limpia él. Con una escobita.
== liftbad2
[do noise 1]
guard: They're all up from here, hon.
  > De aquí todos son arriba, señora.
== lift3 story
mara: Don't look at the camera.
  > No mires la cámara.
jonah: I'm not. I'm mopping it.
  > No la miro. La estoy trapeando.
fenn radio: I can't see anything but suds. Well done.
  > No veo más que espuma. Bien hecho.

# --- up the outside
== out1 story
jonah: Don't look down.
  > No mires abajo.
mara: I'm not looking down. I'm looking at you not looking down.
  > No miro abajo. Te miro a ti no mirando abajo.
== gust bark any cool=5
jonah: Hold on! Hold on hold on hold on!
  > ¡Agárrate! ¡Agárrate agárrate agárrate!
== gust~2
mara: It's only wind!
  > ¡Es solo viento!
== gust~3
jonah: I can see our DINER from here!
  > ¡Desde aquí se ve nuestra FONDA!
== out2 chat
mara: There's a man in there eating a yogurt.
  > Ahí adentro hay un señor comiéndose un yogur.
jonah: Wave.
  > Salúdalo.
[wait 1]
mara: He waved back.
  > Me devolvió el saludo.

# --- up through the front
== front1 story
guard: We're closed!
  > ¡Está cerrado!
jonah: That's all right. We're not staying.
  > No hay problema. No nos vamos a quedar.
== front2 story
mara: Elevator. Now. Top.
  > Ascensor. Ya. Hasta arriba.
jonah: It's playing music. Why is it playing music?
  > Tiene musiquita. ¿Por qué tiene musiquita?

# --- ninety-four. The only place in the game with no music
== shoes chat
mara (whisper): Shoes.
  > Zapatos.
jonah (whisper): What about them?
  > ¿Qué tienen?
mara (whisper): Off.
  > Fuera.
[wait 0.8]
mara (whisper): Jonah. Your sock's got a hole.
  > Jonah. Tienes un hoyo en el calcetín.
jonah (whisper): It's for ventilation.
  > Es para la ventilación.
== shh bark any cool=4
mara (whisper): Slower.
  > Más lento.
== shh~2
jonah (whisper): I'm being a CLOUD.
  > Estoy siendo una NUBE.

== four story
! Hale is waiting at the door with coffee. He won't call anyone. He wants to see it open.
  > Hale espera junto a la puerta con café. No va a llamar a nadie. Quiere verla abierta.
! Both locks must be held until it opens. Everyone he tried it with let go.
  > Hay que sostener las dos cerraduras hasta que abra. Todos los que probó soltaron.
hale: Two coffees. I did say.
  > Dos cafés. Se los dije.
[wait 1.4]
hale: Please. I won't call anyone. Not yet. I've waited eleven years to see it open.
  > Por favor. No voy a llamar a nadie. Todavía no. Llevo once años esperando verla abierta.
jonah: You're not going to stop us?
  > ¿No nos va a detener?
hale: I won't need to. Two locks. Thirty feet. Both turned, both held, for as long as it takes.
  > No hará falta. Dos cerraduras. Nueve metros. Las dos giradas, las dos sostenidas, lo que tarde.
hale: I had two of my best men try. Then two brothers. Then a husband and wife.
  > Lo intentaron dos de mis mejores hombres. Luego dos hermanos. Luego un matrimonio.
[wait 1]
hale: One of them always lets go, you see. Something comes through the door, and one of them lets go.
  > Uno siempre suelta. Algo entra por la puerta, y uno de los dos suelta.
[wait 1.4]
? 0
- He built it for us -> forus
  > La hizo para nosotros
- You never tried it yourself? -> yourself
  > ¿Usted nunca lo intentó?
- Your coffee's getting cold -> cold
  > Se le enfría el café
== forus
hale: I know who built it, Miss Quill. I looked him up this week. I never knew he had anyone.
  > Ya sé quién la hizo, señorita Quill. Lo busqué esta semana. No sabía que tenía a alguien.
== yourself
hale: With whom?
  > ¿Con quién?
== cold
hale: So it is.
  > Es cierto.
== four2 story
! At ten past four you both turn your lock. Whatever comes through the door, hold on.
  > A las cuatro y diez cada quien gira su cerradura. Entre lo que entre por la puerta, no sueltes.
[wait 0.8]
jonah: Three minutes past. Do you have the key?
  > Cuatro y tres. ¿Tienes la llave?
mara: I've got the key. You have the drawing?
  > Tengo la llave. ¿Tienes el dibujo?
jonah: I've got the drawing.
  > Tengo el dibujo.
[wait 1.6]
jonah: Mara. If somebody comes through that door—
  > Mara. Si alguien entra por esa puerta...
mara: Hold on.
  > Aguanta.
jonah: But if they—
  > Pero si...
mara: Just hold on.
  > Tú aguanta.

== wake story
fenn radio: Ten past. It's awake.
  > Cuatro y diez. Despertó.
== turn1 chat
jonah: Mine's turned! It's turned!
  > ¡La mía giró! ¡Ya giró!
== turn2 story
hale: And here they come.
  > Y ahí vienen.
mara: Jonah, there's four of them.
  > Jonah, son cuatro.
jonah: I know! I've got it! Turn yours!
  > ¡Ya sé! ¡Yo aguanto! ¡Gira la tuya!
== turn3 story
jonah: They've got hold of my coat!
  > ¡Me agarraron del abrigo!
mara: Take the coat off!
  > ¡Quítate el abrigo!
jonah: I can't, I'd have to LET GO!
  > ¡No puedo, tendría que SOLTAR!
== letgo bark any cool=5
hale: There. You see?
  > Ahí está. ¿Lo ven?
== letgo~2
mara: Again! It's all right! Again!
  > ¡Otra vez! ¡No importa! ¡Otra vez!
== opened story
[wait 1.6]
hale: ... Oh.
  > ... Oh.
[wait 1.6]
hale: They held.
  > Aguantaron.

# --- inside. Each load of deeds is a street
== inside story
jonah: It's small.
  > Es chiquito.
[wait 1.2]
mara: Two hundred and twelve. It says who lives in every one.
  > Doscientas doce. Cada una dice quién vive ahí.
jonah: And that's money.
  > Y eso es dinero.
mara: Yes.
  > Sí.
fenn radio: Eight armfuls. That's all you've got time for. I'm not saying of what.
  > Ocho cargas. No les da tiempo de más. No digo de qué.
== box1 chat
mara: Madison Street, under the bridge. "Garage, one family." And the diner.
  > Madison Street, debajo del puente. «Taller, una familia.» Y la fonda.
== box2 chat
jonah: Orchard Street. "Third floor, Mrs. Abello, and a parrot."
  > Orchard Street. «Tercer piso, la señora Abello, y un perico.»
== box3 chat
mara: The Bowery. "Six flats. A piano nobody can get out."
  > El Bowery. «Seis departamentos. Un piano que nadie puede sacar.»
== box4 chat
jonah: 116th Street. "Barber, ground floor. Has been told twice."
  > Calle 116. «Peluquero, planta baja. Ya se le avisó dos veces.»
== box5 chat
mara: Mott Street. "Eleven people. Elevator broken since spring."
  > Mott Street. «Once personas. Ascensor descompuesto desde la primavera.»
== box6 chat
jonah: Amsterdam Avenue. "School. Very small."
  > Amsterdam Avenue. «Escuela. Muy pequeña.»
== box7 chat
mara: Bleecker Street. "He says his wife planted the tree."
  > Bleecker Street. «Dice que su esposa plantó el árbol.»
== box8 chat
jonah: That's the last of them. That's everybody.
  > Es la última. Ya están todos.
== cash bark any cool=3
jonah: That's a lot of money.
  > Es mucho dinero.
== cash~2
mara: Heavy, isn't it?
  > Pesa, ¿verdad?
== cash~3
jonah: I'm not saying anything.
  > Yo no digo nada.
== door story
mara: Jonah. The inside of the door.
  > Jonah. La puerta, por dentro.
[wait 1.4]
jonah: "Told you it took two."
  > «Les dije que hacían falta dos.»
[wait 2.4]
mara: He did it with a nail. You can see where it slipped.
  > Lo hizo con un clavo. Se ve dónde se le resbaló.
[wait 1.6]
jonah: We could leave him here. On the shelf. He'd like it.
  > Podríamos dejarlo aquí. En la repisa. Le gustaría.
[wait 1.4]
mara: ... Belt on, Dad.
  > ... Ponte el cinturón, papá.

# --- down
== cradle1 story
jonah: It's going down on my side!
  > ¡Se va de mi lado!
mara: Then let some out on MINE!
  > ¡Entonces suelta del MÍO!
== cradle2 chat
[wait 1]
jonah: Look. The sun's coming up.
  > Mira. Está saliendo el sol.
mara: Rope, Jonah.
  > La cuerda, Jonah.
== tilt bark any cool=4
jonah: Tilting! We're tilting!
  > ¡Se ladea! ¡Nos ladeamos!
== tilt~2
mara: Other rope! The OTHER other rope!
  > ¡La otra cuerda! ¡La OTRA otra cuerda!
== yoghurt chat
mara: It's yogurt man. He's got a second one.
  > Es el del yogur. Ya va por el segundo.
== shaft1 story
dov radio: Ready when you are. Is it the red one?
  > Listo cuando digan. ¿Es la roja?
mara: Is WHAT the red one?
  > ¿QUÉ es la roja?
dov radio: Too late, I've—
  > Ya es tarde, ya la...
== brake bark any cool=2
mara: DOV! BRAKE!
  > ¡DOV! ¡FRENO!
== brakelate bark any cool=2
dov radio: Sorry! I was reading the label!
  > ¡Perdón! ¡Estaba leyendo la etiqueta!
== shaft2 chat
jonah: That's thirty. I left my stomach on sixty.
  > Vamos en el treinta. Dejé el estómago en el sesenta.
== lobby1 story
stroud loud: This is a controlled exit. Form an orderly line and be apprehended.
  > Esta es una salida controlada. Formen una fila y déjense detener.
jonah: What if we don't?
  > ¿Y si no?
stroud loud: ... There isn't a page for that.
  > ... Para eso no hay página.

== lobbytip story
jonah: Not across the middle this time. Desk first. We let them come to us.
  > Esta vez no por el centro. Primero el mostrador. Que vengan ellos.

# --- the street, and the bridge
== street story
! Marlow stops them and finds the papers with Hale's name on. He is on his way to the airport.
  > Marlow los detiene y encuentra los papeles con el nombre de Hale. Él va camino al aeropuerto.
! She only has one car, so she goes after him.
  > Solo tiene un auto, así que va tras él.
marlow: Hands where I can... what's this?
  > Las manos donde... ¿qué es esto?
mara: Forty pieces of paper. With his name on.
  > Cuarenta papeles. Con su nombre.
[wait 1.6]
marlow: He's just gone past me. In a very quick car. To the airport.
  > Acaba de pasar. En un auto muy rápido. Al aeropuerto.
jonah: And we're going very slowly. South.
  > Y nosotros vamos muy despacio. Al sur.
[wait 2]
marlow: ... I've only got the one car.
  > ... Solo tengo un auto.
== dawn story
[wait 2]
jonah: Is that the clock?
  > ¿Ese es el reloj?
[wait 1.6]
mara: Odell shut the door too hard.
  > Odell cerró la puerta muy fuerte.
[wait 1]
jonah: It's going.
  > Está andando.
[wait 3]
jonah: Where to?
  > ¿A dónde?
[wait 1.8]
mara: ... Go around again.
  > ... Da otra vuelta.

# --- the next day
== tin story
! It is over. Marlow brings Walter's tin back to the diner.
  > Se acabó. Marlow devuelve la lata de Walter a la cafetería.
marlow: One of everything. And this is yours.
  > Uno de cada cosa. Y esto es de ustedes.
[wait 1.2]
nell: Is that...?
  > ¿Ese es...?
marlow: It was on a shelf in a crime scene. This isn't evidence. It's coffee.
  > Estaba en la repisa de una escena del crimen. Esto no es evidencia. Es café.
[wait 1.8]
{?tapelent} marlow: And your tape. I said I'd give it back. Let it run on after he stops.
  > Y su cinta. Dije que la devolvía. Déjenla correr cuando él termine.
{?tapelent} jonah: Why? What's he do?
  > ¿Por qué? ¿Qué hace?
{?tapelent} marlow: He never found the button. There's eleven minutes of him humming.
  > Nunca encontró el botón. Hay once minutos de él tarareando.
{?tapelent} [wait 2]
{?all} nell: About your bill.
  > Sobre tu cuenta.
{?all} jonah: How much is it?
  > ¿Cuánto es?
{?all} nell: What bill?
  > ¿Cuál cuenta?
{?most} nell: There's a light on over the barber's. First time since spring.
  > Hay luz en la peluquería. Por primera vez desde la primavera.
{?most} jonah: Is there still a bill?
  > ¿Todavía hay cuenta?
{?most} nell: There's always a bill, sweetheart.
  > Siempre hay cuenta, corazón.
{?few} nell: That's four hundred and twelve dollars. I've itemized it.
  > Son cuatrocientos doce dólares. Va desglosada.
{?few} jonah: You never itemize it.
  > Tú nunca la desglosas.
{?few} nell: Well. You can afford it.
  > Bueno. Ahora puedes pagarla.
`);
