/*
 * 8. Evidence: Jonah tries to get arrested, talks to Sergeant Boyle and to Marlow, while Mara goes in by the roof. How to write: the top of js/talk.js.
 * Marlow: [do true] is a true thing told, [do lie] a false one. Flags: true1 to true3 decide what she gives back.
 */
RP.Talk.write('evidence', `
== open story
fenn radio: Your dad's notebook is in the evidence cage on 35th Street. Second floor. Between a trumpet and a wig.
  > La libreta de tu papá está en la jaula de evidencias de la calle 35. Segundo piso. Entre una trompeta y una peluca.
mara phone: I'll take the roof. You take the front.
  > Yo voy por el techo. Tú por el frente.
jonah: How do I get in at the front?
  > ¿Y cómo entro por el frente?
mara phone: Be yourself.
  > Sé tú mismo.
[wait 0.5]
jonah: Officer! I'd like to be arrested, please.
  > ¡Agente! Quisiera que me arrestaran, por favor.
officer: My shift ends in eight minutes, sir. I'd really like you not to be.
  > Mi turno termina en ocho minutos, señor. Le agradecería mucho que no.

== honk bark any cool=5
officer: Yes, it's a horn. Well done.
  > Sí, es una bocina. Muy bien.
== honk~2
officer: That's a warning. A tired one.
  > Es una advertencia. Muy cansada.

== dance bark any cool=6
officer: ... That's not illegal. It's not good, but it's not illegal.
  > ... Eso no es ilegal. No está bien hecho, pero no es ilegal.
== dance~2
officer: Is he all right? Is this for something?
  > ¿Está bien? ¿Es para algo?

== lean bark any cool=6
officer: Don't lean on the car, sir. ... He's still leaning.
  > No se recargue en el auto, señor. ... Sigue recargado.

== hydrant bark once
officer: Sir! That's city water! ... I'm soaked. I'm not even mad. I'm just wet.
  > ¡Señor! ¡Esa agua es de la ciudad! ... Estoy empapado. Ni enojado estoy. Solo mojado.

== insult bark once
jonah: Your car's got a silly face!
  > ¡Su auto tiene cara de tonto!
officer: ... My wife says that.
  > ... Eso dice mi esposa.

== hat story
officer: My HAT.
  > ¡Mi GORRA!
jonah: It suits me.
  > Me queda bien.
officer: Right. That's it. Hands. That was my dad's hat.
  > Bueno. Se acabó. Las manos. Esa gorra era de mi papá.

== arrested story
officer: Fine. FINE. You win. Get in the car. Mind your head.
  > Está bien. ¡ESTÁ BIEN! Ganó. Súbase al auto. Cuidado con la cabeza.
jonah: Thank you.
  > Gracias.
officer: Don't thank me.
  > No me dé las gracias.

# --- booking
== booking story
! Jonah got himself arrested, so that Mara can get into the precinct for Walter's notebook.
  > Jonah se dejó arrestar para que Mara pueda entrar a la comisaría por el cuaderno de Walter.
boyle: Name.
  > Nombre.
jonah: ...
  > ...
boyle: It's the first box. It's usually the easy one.
  > Es la primera casilla. Casi siempre es la fácil.
? 9
- Hydrant. Doctor Hydrant -> hydrantname
  > Hydrant. Doctor Hydrant
- Stairs. Philip Stairs -> stairsname
  > Escalera. Felipe Escalera
* Jonah Quill -> realname
  > Jonah Quill
boyle: Any belongings?
  > ¿Pertenencias?
jonah: Half a sandwich.
  > Medio sándwich.
boyle: That's a form fourteen. "Perishable." Is it ham?
  > Eso es un formulario catorce. «Perecedero». ¿Es de jamón?
jonah: It was.
  > Era.

== hydrantname
boyle: We've had you. Building inspector. Medical man too, it says.
  > Ya lo tenemos. Inspector de edificios. Y también médico, dice aquí.
jonah: I'm very tired.
  > Estoy muy cansado.

== stairsname
boyle: S, T, A...
  > E, S, C...
jonah: As in "up the".
  > Como las de «súbale por la».
boyle: We had a Mr. Vestibule in on Tuesday.
  > El martes tuvimos a un tal señor Vestíbulo.

== realname
boyle: Quill. Like the feather. There's a note by that. "Tell Marlow, whatever the hour."
  > Quill. Como la pluma. Aquí hay una nota. «Avisen a Marlow, a la hora que sea».
[do lift]

# --- Mara
== insidetip story
fenn radio: They heard your feet. Sneak the whole way. If one looks up, stop. He'll blame the pipes.
  > Oyeron tus pasos. Ve agachada todo el camino. Si alguien mira, quieta. Le echará la culpa a las tuberías.
== inside story
mara: Roof door's open. There's a man asleep on a bench and a man asleep at a desk.
  > La puerta de la azotea está abierta. Hay un hombre dormido en una banca y otro dormido en un escritorio.
fenn radio: Which one's under arrest?
  > ¿Cuál está arrestado?
mara: Hard to say.
  > Difícil saberlo.
fenn radio: Nobody in there's a villain, by the way. They're just at work.
  > Ahí nadie es villano, por cierto. Solo están trabajando.

== shh bark any cool=8
officer: Hello? Is that the pipes?
  > ¿Hola? ¿Son las tuberías?
== shh~2
officer: If that's the ghost again, I'm on my break.
  > Si es otra vez el fantasma, estoy en mi descanso.

== cage story
mara: Trumpet. Wig. Notebook.
  > Trompeta. Peluca. Libreta.
[wait 0.6]
mara: It's got his thumb on the cover. In oil.
  > Tiene su pulgar en la tapa. En aceite.
fenn radio: You all right?
  > ¿Todo bien?
mara: It's a notebook, Fenn.
  > Es una libreta, Fenn.

# --- Marlow
== marlow1 story
! Detective Marlow asks the questions. She can tell that he wanted to be arrested.
  > La detective Marlow hace las preguntas. Se da cuenta de que él quería que lo arrestaran.
marlow: Coffee? It's terrible.
  > ¿Café? Está horrible.
jonah: Then why offer it?
  > ¿Entonces para qué lo ofrece?
marlow: People tell you things when they're holding something hot.
  > La gente cuenta cosas cuando tiene algo caliente en las manos.
[wait 0.5]
marlow: You weren't arrested today. You applied.
  > A usted hoy no lo arrestaron. Hizo una solicitud.
? 14
- True: I needed to get in here -> t1
  > Verdad: necesitaba entrar aquí
- False: it was a dare -> l1
  > Mentira: fue una apuesta
* Say nothing -> n1
  > No decir nada

== t1
[do true]
jonah: I wanted to be in here. I can't tell you why.
  > Quería estar aquí adentro. No le puedo decir por qué.
marlow: That's the first straight thing anybody's said in this room since Monday.
  > Es lo primero honesto que alguien dice en este cuarto desde el lunes.

== l1
[do lie]
jonah: It was a dare.
  > Fue una apuesta.
marlow: Who dared you?
  > ¿Con quién?
jonah: ... Philip Stairs.
  > ... Con Felipe Escalera.

== n1
marlow: You're better at that than I expected.
  > Eso le sale mejor de lo que esperaba.

== marlow2 story
marlow: The auction house. A gull went missing. Mr. Hale says he isn't upset, in four separate letters.
  > La casa de subastas. Se perdió una gaviota. El señor Hale dice que no está molesto, en cuatro cartas distintas.
marlow: Did he own it?
  > ¿Era de él?
? 14
- True: it was Odell's, before cards -> t2
  > Verdad: era de Odell, antes de las cartas
- False: what gull? -> l2
  > Mentira: ¿cuál gaviota?
* Say nothing -> n2
  > No decir nada

== t2
[do true]
jonah: It belonged to a friend. He lost it at cards.
  > Era de un amigo. La perdió a las cartas.
marlow: Thank you. That's the first thing that's fitted.
  > Gracias. Es lo primero que encaja.
marlow: I'll give you one back. Bastion's lawyers knew my case before my own captain did.
  > Le doy una a cambio. Los abogados de Bastion conocían mi caso antes que mi propio capitán.

== l2
[do lie]
jonah: What gull?
  > ¿Cuál gaviota?
marlow: There's a brass feather on your shoe.
  > Tiene una pluma de latón en el zapato.

== n2
marlow: You looked at the door. Your father used to look at the hinges.
  > Miró la puerta. Su padre miraba las bisagras.

== marlow3 story
marlow: Six years ago there was a car outside the Harcourt building. Then there wasn't. I never found who drove it.
  > Hace seis años había un auto afuera del edificio Harcourt. Luego ya no. Nunca supe quién lo manejaba.
? 0
- True: it was me -> t3
  > Verdad: era yo
- False: no idea -> l3
  > Mentira: ni idea
- Say nothing -> n3
  > No decir nada

== t3
[do true]
[wait 1]
jonah: It was me.
  > Era yo.
[wait 1]
marlow: I know. I wanted to see if you did.
  > Ya sé. Quería ver si usted también.

== l3
[do lie]
jonah: No idea.
  > Ni idea.
marlow: No. That's what she said.
  > No. Eso dijo ella.

== n3
[wait 1.6]
marlow: No. She did that too.
  > No. Ella hizo lo mismo.

== marlow4 story
! Mara was asked for fourteen months who drove the car that night. She never said it was Jonah.
  > A Mara le preguntaron catorce meses quién manejaba esa noche. Nunca dijo que era Jonah.
! Marlow leaves him alone for ten minutes.
  > Marlow lo deja solo diez minutos.
marlow: Your sister never said a word. Fourteen months. I asked her every way there is.
  > Su hermana nunca dijo una palabra. Catorce meses. Se lo pregunté de todas las formas que hay.
marlow: She never said who was driving.
  > Nunca dijo quién manejaba.
[wait 1.5]
marlow: Drink that. I'll be ten minutes. I'm always ten minutes.
  > Tómese eso. Vuelvo en diez minutos. Siempre son diez minutos.

# --- the cell
== cell story
! Mara has the notebook and the keys. She lets Jonah out.
  > Mara tiene el cuaderno y las llaves. Saca a Jonah.
jonah: Hi.
  > Hola.
mara: I've got it.
  > Ya la tengo.
jonah: And the keys?
  > ¿Y las llaves?
mara: And the keys.
  > Y las llaves.
[wait 1.4]
jonah: You could leave me here.
  > Podrías dejarme aquí.
mara: I could.
  > Podría.
[wait 1.2]
mara: One.
  > Uno.
[wait 0.8]
mara: Two.
  > Dos.
[wait 0.8]
mara: Three.
  > Tres.
jonah: Mara, what happens at five?
  > Mara, ¿qué pasa en el cinco?
mara: Four.
  > Cuatro.
[wait 1.6]
mara: Five.
  > Cinco.
[do unlock]
[wait 0.6]
jonah: She told me. That you never said.
  > Me lo contó. Que nunca dijiste nada.
mara: Walk, Jonah.
  > Camina, Jonah.

# --- out
== garage story
fenn radio: Patrol car by the ramp. Keys are in the visor. They're all in the visor. I've been so worried about them.
  > Patrulla junto a la rampa. Las llaves están en la visera. Todas están en la visera. Me quitan el sueño.
mara: Drive like you're bored.
  > Maneja como si te aburrieras.
jonah: I've never done that.
  > Nunca lo he hecho.
mara: The Duchess is in Hell's Kitchen. Forty-Sixth Street. Nobody there looks up from the menu.
  > La Duquesa está en Hell's Kitchen. Calle 46. Allá nadie levanta la vista del menú.

== wave bark any cool=8
officer: Night, Ed!
  > ¡Buenas noches, Ed!
== wave~2
officer: You off, Ed?
  > ¿Ya te vas, Ed?

== radio story
scanner: Car twelve, you're moving. Is that you, Ed?
  > Unidad doce, van en movimiento. ¿Eres tú, Ed?
? 10
- Yes -> ed
  > Sí
- It's Ed's cousin -> cousin
  > Soy el primo de Ed
* Hand it to Mara -> maraed
  > Pasárselo a Mara

== ed
jonah radio: Yep.
  > Sí.
scanner: You sound awful, Ed.
  > Te oyes muy mal, Ed.
jonah radio: It's the coffee.
  > Es el café.
scanner: Oh, Ed. Go home.
  > Ay, Ed. Vete a tu casa.

== cousin
jonah radio: Ed's cousin.
  > El primo de Ed.
scanner: Ed's an orphan.
  > Ed es huérfano.
[do blown]

== maraed
mara radio: Ed's asleep. I'm driving him home. He's been like this since the hat.
  > Ed se durmió. Lo llevo a su casa. Está así desde lo de la gorra.
scanner: Oh, that poor man.
  > Ay, pobre hombre.

# --- the notebook
== out1 chat
mara: You can stop driving like Ed.
  > Ya puedes dejar de manejar como Ed.
jonah: I like driving like Ed. Nobody honks.
  > Me gusta manejar como Ed. Nadie te pita.
== out2 chat
jonah: She offered me a cookie. Marlow.
  > Me ofreció una galleta. Marlow.
mara: Did you take it?
  > ¿La agarraste?
jonah: It was a trap.
  > Era una trampa.
[wait 1]
jonah: I took two.
  > Agarré dos.

== end story
! The notebook shows a door with two locks, thirty feet apart. It takes two people.
  > El cuaderno muestra una puerta con dos cerraduras, a nueve metros. Se necesitan dos personas.
! The last page is a clock at ten past four. Walter fixed the clock in his car at that time on purpose.
  > La última página es un reloj a las cuatro y diez. Walter dejó el de su auto en esa hora a propósito.
jonah: She's got a ticket! I was in a CELL, and SHE got a ticket!
  > ¡Le pusieron una multa! ¡Yo en una CELDA, y la multa es para ELLA!
[do ticket]
mara: Who signed it?
  > ¿Quién la firmó?
[wait 0.6]
jonah: ... Ed.
  > ... Ed.
mara: He's good.
  > Es bueno.
[wait 0.8]
[do book]
mara: A door. Two locks, thirty feet apart. You'd need two people.
  > Una puerta. Dos cerraduras, a nueve metros una de otra. Hacen falta dos personas.
[do both]
jonah: At the same time?
  > ¿Al mismo tiempo?
mara: He's written "together", and underlined it. He never underlined anything.
  > Escribió «juntos» y lo subrayó. Él nunca subrayaba nada.
[wait 0.8]
jonah: What's on the last page?
  > ¿Qué hay en la última página?
mara: A clock. Ten past four.
  > Un reloj. Las cuatro y diez.
[wait 1.4]
[do torch]
[wait 1]
mara: Jonah. It isn't stuck.
  > Jonah. No está descompuesto.
jonah: What isn't?
  > ¿Qué cosa?
[do face]
mara: The clock in the car. He soldered it.
  > El reloj del auto. Lo soldó.
`);
