/* 4. Slow Tail. The worst tail in New York follows Jonah about, and Fenn listens. How to write: the top of js/talk.js. */
RP.Talk.write('slow-tail', `
== open story
odell phone: Don't look around. Gray van, across the street. He's been there since breakfast.
  > No voltees. Camioneta gris, enfrente. Está ahí desde el desayuno.
jonah: I'm not looking.
  > No estoy mirando.
[wait 0.5]
jonah: He waved.
  > Me saludó.
odell phone: That's Bastion. They want to know where that loan book went.
  > Es de Bastion. Quieren saber adónde fue a parar ese libro de préstamos.
{?named} odell phone: They've got our name, too. Somebody spelled it for them.
  > Y tienen nuestro apellido. Alguien se lo deletreó.
{?named} jonah: He had a form. He was having a bad day.
  > Tenía un formulario. Estaba teniendo un mal día.
jonah: I can lose him in two streets.
  > Lo pierdo en dos cuadras.
odell phone: You could. Don't. I know a kid who'd like to meet his radio.
  > Podrías. No lo hagas. Conozco a alguien muy joven que quiere conocer su radio.
[do go]

== open~2 story
odell phone: Van's still there. Slowly, this time.
  > La camioneta sigue ahí. Despacio, esta vez.
[do go]

== fenn story
fenn radio: Hi. Don't say my name on this, it's an open channel.
  > Hola. No digas mi nombre por aquí, es un canal abierto.
jonah: I don't know your name.
  > No sé tu nombre.
fenn radio: It's Fenn.
  > Es Fenn.
[wait 0.6]
fenn radio: That was a test. We both failed.
  > Era una prueba. Reprobamos los dos.
fenn radio: I've got ears in three places. Bring him past each one and keep him there a while.
  > Tengo oídos en tres lugares. Pásalo por cada uno y mantenlo ahí un ratito.
jonah: How long's a while?
  > ¿Cuánto es un ratito?
fenn radio: Till I say. He talks to himself. It helps.
  > Hasta que yo diga. Habla solo. Eso ayuda.

== pete chat any cool=32
pete radio: Subject is turning left. I'm turning left. This is going great.
  > El sujeto dobla a la izquierda. Yo doblo a la izquierda. Esto va buenísimo.
== pete~2
pete radio: He's stopped at the light. I'm three cars back. Like in the video.
  > Se detuvo en el semáforo. Voy tres autos atrás. Como en el video.
== pete~3
pete radio: I don't think he's seen me. He's very calm. He seems nice.
  > No creo que me haya visto. Está muy tranquilo. Parece buena gente.
== pete~4
stroud radio: Unit nine, stop narrating.
  > Unidad nueve, deje de narrar.
pete radio: Unit nine is stopping narrating.
  > La unidad nueve está dejando de narrar.

== pete~5
pete radio: If I solve this I'm getting my own chair.
  > Si resuelvo esto me van a dar mi propia silla.
== pete~6
pete radio: He's looking at a building. I'm looking at the building. It's a good building.
  > Está mirando un edificio. Yo miro el edificio. Es un buen edificio.
== pete~7
pete radio: Does anyone know if I left my lunch at base? It's got my name on it. It's a wrap.
  > ¿Alguien sabe si dejé mi almuerzo en la base? Tiene mi nombre. Es un burrito.
stroud radio: Unit nine.
  > Unidad nueve.
== pete~8
pete radio: We've been past this shop before. He must be lost. Poor man.
  > Ya pasamos por esta tienda. Debe de estar perdido. Pobre hombre.

== stall chat any cool=10
pete radio: I've stalled. No, no, no. Please don't go.
  > Se me apagó. No, no, no. Por favor no se vaya.
jonah: Take your time, buddy.
  > Tómate tu tiempo, amigo.
== stall~2
pete radio: There's a duck. There's a duck in the road. Subject is getting away from the duck.
  > Hay un pato. Hay un pato en la calle. El sujeto se aleja del pato.
== stall~3
pete radio: Which one was he? They're all driving.
  > ¿Cuál era? Todos van manejando.

== losing bark any cool=26
fenn radio: You're losing him. I know. I know. Slow down.
  > Lo estás perdiendo. Ya sé. Ya sé. Más despacio.
== losing~2
odell phone: You've gone and lost him, haven't you? Go back.
  > Ya lo perdiste, ¿verdad? Regresa.

== lost story
pete radio: I've lost him. I'm near a... shop. With a door.
  > Lo perdí. Estoy cerca de una... tienda. Con puerta.
fenn radio: He's three streets from me and he's got a snack. Go and find him before he finds me.
  > Está a tres calles de mí y trae algo de comer. Encuéntralo antes de que me encuentre a mí.
== lost~2
pete radio: He's gone again. It's my fault. I looked at a dog.
  > Se fue otra vez. Es mi culpa. Miré a un perro.

== found bark any
pete radio: Oh, thank goodness.
  > Ay, gracias al cielo.
== found~2
pete radio: Subject reacquired! He came back! He actually came back!
  > ¡Sujeto recuperado! ¡Volvió! ¡De verdad volvió!

== near0 chat
fenn radio: That's the park done. It's on the sled dog. He's ordering lunch. On the emergency channel.
  > Listo el parque. Lo puse en el perro de trineo. Está pidiendo el almuerzo. Por el canal de emergencias.
== near1 chat
fenn radio: That's the bridge. I've got their code now. They change it every week. To the next number.
  > Listo el puente. Ya tengo su clave. La cambian cada semana. Al número siguiente.
== near2 chat
fenn radio: That's the gate. Eight streets meet there. He's asked the office which one's forward.
  > Lista la puerta. Ahí se juntan ocho calles. Le preguntó a la oficina cuál es para adelante.
== spot3 story
fenn radio: Three. I'm in. I can hear all of Bastion. It's so sad in here.
  > Tres. Ya entré. Oigo a todo Bastion. Qué triste es esto.
stroud radio: All units. The driver has been in Chinatown for an hour. He's meeting someone.
  > A todas las unidades. El chofer lleva una hora en Chinatown. Se está viendo con alguien.
stroud radio: Roof, corner of Bayard. Bring them in. Politely. Form one.
  > Azotea, esquina de Bayard. Tráiganlos. Con cortesía. Formulario uno.
[wait 0.5]
jonah: Fenn, where are you?
  > Fenn, ¿dónde estás?
fenn radio: ... On a roof at the corner of Bayard.
  > ... En una azotea en la esquina de Bayard.

== guns story
odell phone: Look in the glovebox.
  > Mira en la guantera.
jonah: It's a sandwich.
  > Hay un sándwich.
odell phone: Under the sandwich.
  > Debajo del sándwich.
[wait 0.7]
jonah: Odell.
  > Odell.
odell phone: You don't have to use it. Your father never did. He had better hands than you.
  > No tienes que usarla. Tu padre nunca la usó. Tenía mejores manos que tú.
[do gun]

== stairs chat
{?named} fenn radio: They've sent an extra one, for a Quill. That's you. Sorry.
  > Mandaron a uno más, por un Quill. Ese eres tú. Perdón.
fenn radio: Two of them on the stairs. The rest are further up, having noodles. Fuse box is by the trash cans.
  > Dos en la escalera. Los demás más arriba, comiendo fideos. La caja de fusibles está junto a la basura.
fenn radio: So's the fire escape.
  > Y la escalera de incendios.
fenn radio: Or the front door. If you're the front door type.
  > O la puerta principal. Si eres de los de la puerta principal.

== more bark
guard: What's going on down there? I'd just got the chopsticks working!
  > ¿Qué pasa allá abajo? ¡Ya les había agarrado el modo a los palillos!

== dark bark once
bastion radio: Lights are out. Is that form six? Has anyone got a form six?
  > Se fue la luz. ¿Ese es el formulario seis? ¿Alguien trae un formulario seis?

== hurt bark any cool=8
guard: Ow! That's coming out of my break!
  > ¡Ay! ¡Eso me lo van a descontar del descanso!
== hurt~2
guard: I'm sitting down! I've sat down!
  > ¡Me siento! ¡Ya me senté!
== hurt~3
guard: Not the knee! That's my good knee!
  > ¡La rodilla no! ¡Es mi rodilla buena!
== hurt~4
guard: Please be advised that that hurt!
  > ¡Se le informa que eso dolió!

== empty story
jonah: Fenn? Your chair's still warm.
  > ¿Fenn? Tu silla todavía está tibia.
fenn radio: I can see you. Look up.
  > Yo sí te veo. Mira para arriba.
[wait 0.7]
fenn radio: Not that up. The other up.
  > Ese arriba no. El otro arriba.
jonah: Are you in the water tank?
  > ¿Estás en el tanque de agua?
fenn radio: It's been dry since 1987. It's the best reception in Chinatown.
  > Está seco desde 1987. Tiene la mejor recepción de Chinatown.

== roof story
fenn wall: Who is it?
  > ¿Quién es?
jonah: Who do you think?
  > ¿Tú quién crees?
[do out]
[wait 0.8]
fenn: You're taller on the radio.
  > Eres más alto por radio.
[wait 0.6]
[do pete]
pete: Found you! I followed you up the stairs. You didn't see me at all!
  > ¡Te encontré! Te seguí por la escalera. ¡Ni cuenta te diste!
jonah: Hi, Pete.
  > Hola, Pete.
pete: Subject is on a roof. I'm on a roof. This is where I call it in, I think.
  > El sujeto está en una azotea. Yo estoy en una azotea. Creo que aquí es donde lo reporto.
? 12
- Sit down, Pete. Have some noodles. -> noodles
  > Siéntate, Pete. Come unos fideos.
- Want to see inside a water tank? -> intank
  > ¿Quieres ver un tanque de agua por dentro?
* There's a duck on the stairs. -> stairduck
  > Hay un pato en la escalera.
[wait 0.8]
fenn: Their big van's at Pier 36. With the big radio in it. With that I'd hear them breathe.
  > Su camioneta grande está en el muelle 36. Con la radio grande adentro. Con esa los oiría respirar.
jonah: Do you want to hear them breathe?
  > ¿Quieres oírlos respirar?
fenn: Professionally.
  > Profesionalmente.

== drive chat
fenn radio: Are you the brother or the sister?
  > ¿Eres el hermano o la hermana?
jonah: You've seen me. We talked. On a roof.
  > Ya me viste. Hablamos. En una azotea.
fenn radio: I was looking at the radio.
  > Yo estaba mirando la radio.
[wait 1.2]
jonah: How do you know Odell?
  > ¿De dónde conoces a Odell?
fenn radio: He fixed my mom's car and she couldn't pay. So he said I could answer his phone for a day.
  > Le arregló el auto a mi mamá y ella no podía pagar. Me dijo que contestara su teléfono un día.
jonah: When was that?
  > ¿Cuándo fue eso?
fenn radio: Four years ago. Nobody's told me to stop.
  > Hace cuatro años. Nadie me ha dicho que pare.

== drive2 chat
jonah: What's it like? Listening to everybody?
  > ¿Cómo es eso de escuchar a todo el mundo?
fenn radio: Mostly people asking where they parked.
  > Casi todos preguntan dónde se estacionaron.
[wait 1]
fenn radio: Your dad used to call the taxi channel at night. He'd say "Quill, nothing to report."
  > Tu papá llamaba de noche al canal de los taxis. Decía: «Quill, sin novedad».
jonah: Who was he reporting to?
  > ¿A quién le reportaba?
fenn radio: I think he just liked it when somebody said goodnight.
  > Creo que le gustaba que alguien le dijera buenas noches.
== drive3 chat
jonah: What do you do when you're not doing this?
  > ¿Y qué haces cuando no estás haciendo esto?
fenn radio: This.
  > Esto.
[wait 1.4]
fenn radio: I have a plant.
  > Tengo una planta.

== yard story
jonah: Big gate. Six of them. Van's at the back.
  > Portón grande. Son seis. La camioneta está al fondo.
fenn radio: You could ram it. You could climb it. Or you could be Pete.
  > Puedes embestirlo. Puedes treparlo. O puedes ser Pete.
? 0
{?petefriend} - Ask Pete -> petedoes
  > Pídeselo a Pete
- Be Pete -> aspete
  > Ser Pete
* Do it my way -> myway
  > Hacerlo a mi manera

== noodles story
[save petefriend]
fenn: There's a spare fork.
  > Hay un tenedor de más.
pete: Nobody at work ever asks me to sit down. I've got a box.
  > En el trabajo nadie me dice que me siente. Tengo una caja.
[wait 0.8]
pete: I'm going to tell them I lost you. I'm good at that part.
  > Les voy a decir que te perdí. Esa parte me sale bien.

== intank story
pete: Is it nice in there?
  > ¿Está bonito ahí adentro?
fenn: Say hello to it.
  > Dile hola.
[do gone]
[wait 0.8]
pete loud: Hello? Hello! HELLO! It's me!
  > ¿Hola? ¡Hola! ¡HOLA! ¡Soy yo!
jonah: Do we lock it?
  > ¿Le ponemos seguro?
fenn: Give him ten minutes. He's making friends.
  > Dale diez minutos. Está haciendo amigos.

== stairduck story
pete: WHERE?
  > ¿DÓNDE?
[do gone]
[wait 1]
fenn: There's no duck.
  > No hay ningún pato.
jonah: There's always a duck. He just has to look.
  > Siempre hay un pato. Nada más tiene que buscarlo.

== petedoes story
pete radio: Hi! It's Pete! It really is Pete, this time. My friend's borrowing the van.
  > ¡Hola! ¡Soy Pete! Esta vez sí soy Pete. Mi amigo se lleva la camioneta prestada.
bastion radio: Which form is that?
  > ¿Qué formulario es ese?
pete radio: It's... the friend one.
  > Es... el de amigos.
[wait 0.8]
bastion radio: I didn't know we had one. Open the gate for Pete's friend.
  > No sabía que teníamos uno. Ábranle al amigo de Pete.
[do gate]

== myway
jonah: I'll think of something. I usually do it first and think of it after.
  > Algo se me ocurrirá. Normalmente lo hago primero y se me ocurre después.

== aspete
jonah radio: Hello. This is Unit... nine. I'm bringing my van in. No. I'm taking my van out.
  > Hola. Aquí la unidad... nueve. Vengo a dejar mi camioneta. No. Vengo a llevármela.
bastion radio: Pete? You sound different.
  > ¿Pete? Te oyes distinto.
? 9
- "I've got a cold" -> cold
  > "Estoy resfriado"
- "I saw a duck" -> duck
  > "Vi un pato"
* "I'm being promoted" -> promo
  > "Me van a ascender"
== cold
bastion radio: You said that on Monday. What's the word of the day?
  > Eso dijiste el lunes. ¿Cuál es la palabra del día?
jonah: Is it... "van"?
  > ¿Es... "camioneta"?
[wait 0.8]
bastion radio: No. Hey. No.
  > No. Oye. No.
[do alarm]
== duck
bastion radio: Oh, that's Pete. Open the gate for Pete.
  > Ah, sí es Pete. Ábranle el portón a Pete.
[do gate]
== promo
bastion radio: ... Pete? No. That's not Pete.
  > ... ¿Pete? No. Ese no es Pete.
[do alarm]

== away chat
stroud radio: Who has the van?
  > ¿Quién tiene la camioneta?
pete radio: I thought I had the van.
  > Creí que la tenía yo.
stroud radio: Please be advised, Unit nine, that I am taking a moment.
  > Se le informa, unidad nueve, que voy a tomarme un momento.

== end story
! Fenn is with them now. She has Bastion's big radio, so they can listen in.
  > Fenn ya está con ellos. Tiene la radio grande de Bastion, así que pueden escuchar todo.
jonah: Three breakfasts?
  > ¿Tres desayunos?
fenn: I don't go out much.
  > No salgo mucho.
nell: Leave them be. Eat your toast, hon.
  > No les molestes. Cómete el pan, tesoro.
[wait 0.6]
fenn: Your sister's nice.
  > Tu hermana es amable.
jonah: She said something nice?
  > ¿Dijo algo amable?
fenn: She said "accurate".
  > Dijo "precisión".
[wait 0.7]
jonah: No, that's nice. That's very nice. She's never called me that.
  > No, eso es amable. Es muy amable. A mí nunca me lo ha dicho.
[do end]
`);
