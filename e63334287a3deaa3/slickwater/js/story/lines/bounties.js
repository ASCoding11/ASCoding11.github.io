/* The four bounties (js/story/bounties.js): people who owe Nell's block, brought in alive and embarrassed. How to write: the top of js/talk.js.
   Either of the two may be doing it: {?her} is Mara, {?!her} is Jonah. open: Nell by phone · word: the first words · then his own kind of trouble · ride1-3 · end. */
RP.Talk.write('bounty-soup', `
== open story
nell phone: That's him, hon. Leonard. He ordered forty soups for his birthday, and then he moved.
  > Es él, corazón. Leonard. Pidió cuarenta sopas para su cumpleaños y luego se mudó.
nell phone: Don't hurt him. I just want him in my kitchen, feeling awful.
  > No lo lastimes. Nomás lo quiero en mi cocina, sintiéndose fatal.
== word story
{?her} mara: Leonard. Forty soups.
  > Leonard. Cuarenta sopas.
{?!her} jonah: Hi! Leonard? It's about some soup.
  > ¡Hola! ¿Leonard? Es sobre una sopa.
leonard: Oh, no. Oh, no no no. I'm running! This is me running!
  > Ay, no. Ay, no no no. ¡Voy a correr! ¡Ya estoy corriendo!
== walk story
leonard: You'll never catch me! I ran track!
  > ¡Nunca me vas a alcanzar! ¡Yo corría en la escuela!
{?her} mara: When?
  > ¿Cuándo?
{?!her} jonah: I'm walking, Leonard. I'm walking next to you.
  > Voy caminando, Leonard. Voy caminando a tu lado.
leonard: ... 1987.
  > ... En 1987.
[wait 3]
leonard: How's she... whoo... how is she?
  > ¿Y ella... uf... cómo está?
{?her} mara: She'd like to be paid.
  > Quisiera que le pagaran.
{?!her} jonah: She made extra croutons, Leonard. By hand.
  > Hizo crutones de más, Leonard. A mano.
leonard: I was going to pay! Then it got late to pay! Then it got too late to say it was late!
  > ¡Iba a pagar! ¡Luego se hizo tarde! ¡Luego era muy tarde para decir que era tarde!
[wait 3]
leonard: Is that a hill? Nobody said there was a hill.
  > ¿Eso es una subida? Nadie me avisó que había subida.
{?her} mara: It's a curb cut.
  > Es una rampa de la acera.
{?!her} jonah: It's flat, buddy. You're just tired.
  > Está plano, amigo. Estás cansado, nada más.
leonard: Okay. Okay. Time out. I'm caught. You got me.
  > Ya. Ya. Tiempo. Me atrapaste.
{?her} mara: I've been standing here a while.
  > Llevo un rato aquí parada.
{?!her} jonah: That was great. Really good effort.
  > Estuviste muy bien. Buen esfuerzo.
== ride1 chat
leonard: It was a really good soup, you know.
  > La sopa estaba buenísima, ¿sabes?
{?her} mara: Tell her that. Lead with that.
  > Díselo a ella. Empieza por ahí.
{?!her} jonah: Oh, I know. I grew up in that soup.
  > Ya sé. Yo crecí en esa sopa.
== ride2 chat
leonard: Only six people came. To the party. I had thirty-four soups left.
  > Solo vinieron seis. A la fiesta. Me sobraron treinta y cuatro sopas.
[wait 1]
{?her} mara: ... What did you do with them?
  > ... ¿Y qué hiciste con ellas?
{?!her} jonah: ... Aw, Leonard.
  > ... Ay, Leonard.
leonard: I ate them. It took a month. I didn't move. I was just ashamed.
  > Me las comí. Me tomó un mes. No me mudé. Nomás me dio vergüenza.
== ride3 chat
leonard: Do you think she'd let me work it off? I can do napkins. I do a swan.
  > ¿Tú crees que me deje pagarlo trabajando? Sé doblar servilletas. Hago un cisne.
== end story
nell: Leonard.
  > Leonard.
leonard: It was the best soup I ever had thirty-four times.
  > Es la mejor sopa que he comido treinta y cuatro veces.
nell: Thirty-four? How many came, hon?
  > ¿Treinta y cuatro? ¿Cuántos fueron, corazón?
leonard: Six. Counting me.
  > Seis. Contándome a mí.
nell: ... Sink's in the back. You're off Sundays. Next year you have it here.
  > ... El fregadero está atrás. Descansas los domingos. El otro año la haces aquí.
`);

RP.Talk.write('bounty-umbrellas', `
== open story
nell phone: See the fellow with the hatchback? My umbrella stand's been empty since March.
  > ¿Ves al señor del hatchback? Mi paragüero está vacío desde marzo.
nell phone: He takes them on Monday. He sells them back to my customers when it rains. The SAME ones, hon.
  > Se los lleva el lunes. Y cuando llueve se los vende a mis clientes. Los MISMOS, corazón.
== word story
{?her} mara: Nice umbrella. It says "Nell's" on it.
  > Bonito paraguas. Dice «Nell's».
{?!her} jonah: Hey, that one's mine! I left that at the diner in 2019!
  > ¡Oye, ese es mío! ¡Lo dejé en la cafetería en 2019!
skip: They're vintage! I have an appointment! Goodbye!
  > ¡Son de colección! ¡Tengo una cita! ¡Adiós!
== flee chat
skip phone: You can stop following me! I found your number on the handle!
  > ¡Ya deja de seguirme! ¡Encontré tu número en el mango!
{?her} mara: You're using your turn signal.
  > Vas usando la direccional.
{?!her} jonah: You're signaling! In a getaway!
  > ¡Vas poniendo la direccional! ¡En una fuga!
skip phone: I'm a thief, not an animal!
  > ¡Soy ladrón, no un animal!
== flee2 chat
skip phone: There's three hundred of them back here! If I brake, I'm a hedgehog!
  > ¡Traigo trescientos aquí atrás! ¡Si freno, quedo como erizo!
== flee3 chat
skip phone: Can we agree on a right turn here? I'd like to get in the right lane.
  > ¿Quedamos en dar vuelta a la derecha aquí? Quisiera cambiarme de carril con tiempo.
{?her} mara: Go ahead.
  > Adelante.
{?!her} jonah: Oh, sure. After you.
  > Ah, claro. Pasa.
== flee4 chat
skip phone: Just so you know, this is the most anyone's ever wanted one.
  > Solo para que sepas: nadie había querido tanto un paraguas.
== lost bark any cool=10
skip phone: Hello? I'm at the light. I thought you were behind me.
  > ¿Hola? Estoy en el semáforo. Pensé que venías detrás.
== lost~2
skip phone: Are you still coming? I can circle the block.
  > ¿Todavía vienes? Puedo darle la vuelta a la cuadra.
== caught story
skip: All right! ALL RIGHT! One of them's opened!
  > ¡Está bien! ¡ESTÁ BIEN! ¡Se abrió uno!
{?her} mara: Bring them. All of them.
  > Tráelos. Todos.
{?!her} jonah: Hop in. Bring mine. It's the one with ducks.
  > Súbete. Trae el mío. El de los patitos.
== ride1 chat
skip: It started with one. I forgot mine, so I took somebody's. Everybody does that.
  > Empezó con uno. Olvidé el mío y tomé el de alguien. Todos lo hacen.
{?her} mara: Everybody stops at one.
  > Todos se detienen en uno.
{?!her} jonah: And then you did it two hundred and ninety-nine more times.
  > Y luego lo hiciste doscientas noventa y nueve veces más.
== ride2 chat
skip: Do you know the hardest thing about umbrellas? Sunshine.
  > ¿Sabes qué es lo más difícil de los paraguas? El sol.
== ride3 chat
skip: Is she the kind who shouts?
  > ¿Es de las que gritan?
{?her} mara: No.
  > No.
{?!her} jonah: No. You'll wish she was.
  > No. Vas a desear que lo fuera.
skip: Oh, that's worse.
  > Ay, eso es peor.
== end story
nell: Is it raining, hon?
  > ¿Está lloviendo, corazón?
skip: No, ma'am.
  > No, señora.
nell: Then you've got time. They all go back. There's names on most of them. And addresses.
  > Entonces tienes tiempo. Los devuelves todos. Casi todos tienen nombre. Y dirección.
skip: There's one from Ohio.
  > Hay uno de Ohio.
nell: Then you'd better pack a lunch.
  > Entonces llévate algo de comer.
`);

RP.Talk.write('bounty-chairs', `
== open story
nell phone: Eleven folding chairs. I borrowed them from the church for your dad's funeral. Ray said he'd take them back.
  > Once sillas plegables. Me las prestó la iglesia para el funeral de tu papá. Ray dijo que las devolvía.
nell phone: He's got a rug down, hon. He's got price tags.
  > Puso una alfombra, corazón. Les puso precio.
== word story
ray: Welcome, welcome. Folding chairs. Mid-century. One careful owner.
  > Pase, pase. Sillas plegables. De mediados de siglo. Un solo dueño, muy cuidadoso.
{?her} mara: How much?
  > ¿Cuánto?
{?!her} jonah: They're... they're regular chairs. How much?
  > Son... son sillas normales. ¿Cuánto?
ray: Two hundred. Each. A great man had his farewell in these. Walter Quill. The safecracker.
  > Doscientos. Cada una. Aquí despidieron a un grande. Walter Quill. El de las cajas fuertes.
? 10
- He was my father -> father
  > Era mi papá
- Which one did he sit in? -> sat
  > ¿En cuál se sentó él?
* I'll take all eleven -> all
  > Me llevo las once
{?her} mara: Fold them, Ray. You're coming with them.
  > Dóblalas, Ray. Tú vienes con ellas.
{?!her} jonah: Get the rug, Ray. There's somebody who'd like a word.
  > Trae la alfombra, Ray. Alguien quiere hablar contigo.
== father
[wait 1.2]
ray: ... Which one were you?
  > ... ¿Cuál eras tú?
{?her} mara: The one standing at the back.
  > La que estaba de pie, al fondo.
{?!her} jonah: The late one.
  > El que llegó tarde.
ray: I was in the third row. I cried on this one. I was going to charge extra.
  > Yo estaba en la tercera fila. En esta lloré. La iba a cobrar más cara.
== sat
ray: Well, he... this one. The good one.
  > Pues él... en esta. La buena.
{?her} mara: He was in a box, Ray. At the front.
  > Estaba en una caja, Ray. Al frente.
{?!her} jonah: He was the only one there lying down, Ray.
  > Era el único que estaba acostado, Ray.
ray: ... It's a very good chair, though.
  > ... Pero es muy buena silla.
== all
ray: All eleven! Finally, somebody with an eye! Cash?
  > ¡Las once! ¡Por fin alguien con buen ojo! ¿Efectivo?
{?her} mara: Nell's paying.
  > Paga Nell.
{?!her} jonah: Put it on Nell's tab.
  > Ponlo en la cuenta de Nell.
ray: ... Oh. Nell's Nell?
  > ... Ah. ¿Nell, la de Nell's?
== ride1 chat
ray: I sold one. To a man from Connecticut. He wept.
  > Vendí una. A un señor de Connecticut. Lloró.
{?her} mara: Then there were twelve.
  > Entonces eran doce.
{?!her} jonah: But I counted eleven.
  > Pero conté once.
ray: I put in one from my kitchen. To keep the set.
  > Puse una de mi cocina. Para no romper el juego.
== ride2 chat
ray: He got me out of a bank once, your dad. I was the customer. The door jammed.
  > Tu papá me sacó de un banco una vez. Yo era cliente. Se atoró la puerta.
[wait 0.8]
ray: He said, "Don't tell anyone I did it for free."
  > Me dijo: «No le digas a nadie que lo hice gratis».
== ride3 chat
ray: Is the church going to be mad?
  > ¿Se van a enojar en la iglesia?
{?her} mara: They have to forgive you. It's their whole business.
  > Tienen que perdonarte. A eso se dedican.
{?!her} jonah: They've got to forgive you. I'd be more worried about Nell.
  > Ellos tienen que perdonarte. A mí me preocuparía más Nell.
== end story
nell: Ray. You sat in one of those chairs and ate four of my sandwiches.
  > Ray. Te sentaste en una de esas sillas y te comiste cuatro de mis sándwiches.
ray: Five. I was grieving.
  > Cinco. Estaba de luto.
nell: They've got a christening on Sunday. A hundred chairs. You're putting them out.
  > El domingo hay bautizo. Cien sillas. Las acomodas tú.
ray: And back?
  > ¿Y las recojo?
nell: And BACK, Ray. That's the whole thing about chairs.
  > Y las DEVUELVES, Ray. De eso se tratan las sillas.
`);

RP.Talk.write('bounty-tenor', `
== open story
nell phone: Enzo. He lives over the bakery. He sings, hon. Three in the morning. Every morning.
  > Enzo. Vive arriba de la panadería. Canta, corazón. A las tres de la mañana. Todas las mañanas.
nell phone: The block's owed about two years of sleep. Go gently. He's sensitive, and he's enormous when he's upset.
  > Le debe a la cuadra como dos años de sueño. Con cuidado. Es sensible, y cuando se altera es inmenso.
== word story
enzo: You have come about the singing.
  > Vienes por lo del canto.
{?her} mara: It's three in the morning, Enzo.
  > Son las tres de la mañana, Enzo.
{?!her} jonah: It's more about the hour.
  > Es más bien por la hora.
enzo: That is when the note comes! One note! Two years I wait for her! Drive me. Gently. I will be calm.
  > ¡A esa hora llega la nota! ¡Una sola! ¡Dos años esperándola! Llévame. Suave. Voy a estar tranquilo.
== ride1 chat
enzo: Laaa... no. Do you hear? She was there. She is shy.
  > Laaa... no. ¿Oíste? Ahí estaba. Es tímida.
{?her} mara: I heard a truck.
  > Yo oí un camión.
{?!her} jonah: That was pretty close! I think! I don't know anything about it!
  > ¡Estuvo cerca! ¡Creo! ¡Yo no sé nada de esto!
== ride2 chat
enzo: My mother sang to me this song in a car like this. Not this color.
  > Mi madre me cantaba esta canción en un auto como este. No de este color.
[wait 1]
enzo: "The ferry's gone, the bread is warm..." La, LAAA... No.
  > «Se fue el transbordador, el pan está tibio...» La, LAAA... No.
== ride3 chat
enzo: Why three? The bread goes in at three. The oven warms my floor. I feel I am home.
  > ¿Por qué a las tres? A las tres entra el pan. El horno calienta mi piso. Siento que estoy en casa.
{?her} mara: ... That's a better reason than I was expecting.
  > ... Es mejor razón de la que esperaba.
{?!her} jonah: Well, now I don't want to tell you off.
  > Bueno, ahora ya no quiero regañarte.
== rough bark any cool=17
enzo: NO! She was RIGHT there!
  > ¡NO! ¡Ahí ESTABA!
== rough~2
enzo: The lungs! You have shaken the lungs!
  > ¡Los pulmones! ¡Me sacudiste los pulmones!
== rough~3
enzo: In Napoli, the taxi driver would weep.
  > En Nápoles, el taxista ya estaría llorando.
== rough~4
enzo: She has gone back down. She is behind the liver.
  > Se volvió a bajar. Está detrás del hígado.
== spent chat
enzo: It is finished. I am a bag of soup with a hat.
  > Se acabó. Soy una bolsa de sopa con sombrero.
== note story
enzo: Wait. Wait. Do not breathe.
  > Espera. Espera. No respires.
[wait 1.4]
enzo loud: LAAAAAAAAAAAA!
  > ¡LAAAAAAAAAAAA!
[wait 1.6]
{?her} mara: ... Okay.
  > ... Bueno.
{?!her} jonah: ... I've got something in my eye. Both of them.
  > ... Se me metió algo en el ojo. En los dos.
== end story
nell: So you're the one.
  > Así que eres tú.
{?note} enzo: I found her, signora! In the car! I need never do it again!
  > ¡La encontré, signora! ¡En el auto! ¡No tengo que hacerlo nunca más!
{?note} nell: ... I heard it from here, hon. Two forks bent. Come and do it Fridays. At SEVEN.
  > ... La oí desde aquí, corazón. Se doblaron dos tenedores. Ven los viernes. A las SIETE.
{?!note} enzo: Not today. She does not like potholes.
  > Hoy no. No le gustan los baches.
{?!note} nell: Then you'll look for her here, Fridays at seven. With a mattress on the wall.
  > Entonces la buscas aquí, los viernes a las siete. Con un colchón en la pared.
enzo: There will be soup?
  > ¿Habrá sopa?
nell: There's always soup.
  > Siempre hay sopa.
`);
