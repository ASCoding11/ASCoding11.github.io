/* Five strangers (js/story/strangers.js), each only possible where they stand. How to write: the top of js/talk.js.
   {?her} is Mara, {?!her} is Jonah: either of the two may be the one who stops. */
RP.Talk.write('stranger-pages', `
== open story
bernard: Grab it! Grab the... no. That one's in the Hudson.
  > ¡Agárrala! ¡Agarra la...! No. Esa ya va por el Hudson.
{?her} mara: What was it?
  > ¿Qué era?
{?!her} jonah: Was that important?
  > ¿Era importante?
bernard: My novel. Three hundred pages. Nineteen years. I opened the folder to check something.
  > Mi novela. Trescientas páginas. Diecinueve años. Abrí la carpeta para revisar algo.
{?her} mara: At the windiest corner in New York.
  > En la esquina con más viento de Nueva York.
{?!her} jonah: ... Here? It's famous for the wind.
  > ... ¿Aquí? Es famosa por el viento.
bernard: I know that NOW.
  > AHORA ya lo sé.
bernard: They lie down between gusts. Please. Any of them.
  > Entre ráfaga y ráfaga se quedan quietas. Por favor. Las que sean.

== p1
{?her} mara: Page one. "It was raining on the Duke."
  > Página uno. «Llovía sobre el duque».
{?!her} jonah: Page one! "It was raining on the Duke."
  > ¡Página uno! «Llovía sobre el duque».
== p2
{?her} mara: "'Not again,' said the horse."
  > «—Otra vez no —dijo el caballo».
{?!her} jonah: "'Not again,' said the horse." Hey, there's a horse!
  > «—Otra vez no —dijo el caballo». ¡Mira, hay un caballo!
== p3
{?her} mara: "He opened the letter. It was raining in the letter, too."
  > «Abrió la carta. En la carta también llovía».
{?!her} jonah: "He opened the letter. It was raining in the letter, too."
  > «Abrió la carta. En la carta también llovía».
== p4
{?her} mara: "She had the eyes of a woman with eyes." ... Bernard.
  > «Tenía los ojos de una mujer con ojos». ... Bernard.
{?!her} jonah: "She had the eyes of a woman with eyes." That's true, though.
  > «Tenía los ojos de una mujer con ojos». Bueno, es verdad.
== p5
{?her} mara: "'Are you dead?' asked the Duke. 'A little,' said the butler."
  > «—¿Está usted muerto? —preguntó el duque. —Un poco —dijo el mayordomo».
{?!her} jonah: "'Are you dead?' asked the Duke. 'A little,' said the butler."
  > «—¿Está usted muerto? —preguntó el duque. —Un poco —dijo el mayordomo».
== p6
{?her} mara: "Chapter forty. More rain."
  > «Capítulo cuarenta. Más lluvia».
{?!her} jonah: "Chapter forty. More rain." That's the whole page.
  > «Capítulo cuarenta. Más lluvia». Es toda la página.
== p7
{?her} mara: "The horse had known all along."
  > «El caballo lo había sabido siempre».
{?!her} jonah: "The horse had known all along." The HORSE!
  > «El caballo lo había sabido siempre». ¡El CABALLO!
== p8
{?her} mara: "And it stopped raining."
  > «Y dejó de llover».
{?!her} jonah: "And it stopped raining." ... Aw.
  > «Y dejó de llover». ... Ay.

== end story
bernard: How many?
  > ¿Cuántas?
{?her} mara: Eight.
  > Ocho.
{?!her} jonah: Eight! Out of... Eight.
  > ¡Ocho! De... Ocho.
bernard: Eight. Read them to me. All of it.
  > Ocho. Léemelas. Todo.
{?her} mara: Rain, horse, letter, woman, butler, rain, horse. It stops raining.
  > Lluvia, caballo, carta, mujer, mayordomo, lluvia, caballo. Deja de llover.
{?!her} jonah: It's raining, there's a horse, a letter, a lady, the butler's a bit dead, the horse knew. It stops.
  > Llueve, hay un caballo, una carta, una señora, el mayordomo está algo muerto, el caballo sabía. Escampa.
[wait 1.6]
bernard: ... That's better.
  > ... Así está mejor.
{?her} mara: It's a lot better.
  > Está mucho mejor.
{?!her} jonah: I'd read that. I just did!
  > Yo lo leería. ¡Lo acabo de leer!
bernard: Nineteen years. All it needed was an editor with no hands.
  > Diecinueve años. Solo le hacía falta un editor sin manos.
bernard: What did the horse know?
  > ¿Qué era lo que sabía el caballo?
{?her} mara: You wrote it.
  > Lo escribiste tú.
{?!her} jonah: You don't know?
  > ¿No lo sabes?
bernard: It was on page two hundred and eleven.
  > Estaba en la página doscientos once.
`);

RP.Talk.write('stranger-corner', `
== open story
milton: Excuse me. What street is this?
  > Disculpa. ¿Qué calle es esta?
{?her} mara: West Fourth.
  > La Cuatro Oeste.
{?!her} jonah: West Fourth!
  > ¡La Cuatro Oeste!
milton: And that one?
  > ¿Y esa?
{?her} mara: West Tenth.
  > La Diez Oeste.
{?!her} jonah: That's West Tenth.
  > Esa es la Diez Oeste.
milton: You see, you say that like it's fine. They're numbers. They're parallel. They can't MEET.
  > ¿Ves?, lo dices como si nada. Son números. Son paralelas. No se pueden CRUZAR.
{?her} mara: They do in the Village.
  > En el Village sí.
{?!her} jonah: It's the Village. You just have to let it happen.
  > Es el Village. Hay que dejarse llevar.
milton: I tune pianos. I have a piano at West Fourth and West Twelfth. The lady has been waiting since Tuesday.
  > Afino pianos. Tengo un piano en la Cuatro Oeste y la Doce Oeste. La señora espera desde el martes.
{?her} mara: ... It's two blocks. Come on.
  > ... Son dos cuadras. Vamos.
{?!her} jonah: I'll walk you. It's two blocks.
  > Te acompaño. Son dos cuadras.

== walk1 chat
milton: How long have you known about this?
  > ¿Desde cuándo sabes esto?
{?her} mara: The street? Always.
  > ¿Lo de la calle? Desde siempre.
{?!her} jonah: My dad showed me. He said they'd bent it so nobody could follow him home.
  > Me lo enseñó mi papá. Decía que la torcieron para que nadie lo siguiera a casa.
milton: And nobody's told anyone.
  > Y nadie ha avisado.
== walk2 chat
milton: That sign says West Eleventh.
  > Ese letrero dice Once Oeste.
{?her} mara: Good. That's after Ten.
  > Bien. Va después del Diez.
{?!her} jonah: See? Ten, then eleven! It's helping you!
  > ¿Ves? ¡Diez y luego once! ¡Te está ayudando!
milton: It's trying to get me to relax.
  > Quiere que me confíe.
== walk3 chat
milton: I've crossed West Fourth nine times since Tuesday. Once I met myself.
  > He cruzado la Cuatro Oeste nueve veces desde el martes. Una vez me encontré conmigo mismo.
{?her} mara: Was it a window?
  > ¿Era un vidrio?
{?!her} jonah: What'd you say?
  > ¿Y qué le dijiste?
milton: ... I asked him the way.
  > ... Le pregunté por dónde era.
== lag bark cool=9
milton: Slower! If I lose you, that's it for me!
  > ¡Más despacio! ¡Si te pierdo, hasta aquí llegué!

== end story
milton: West Fourth. And... West Twelfth. It's real. It's a real corner.
  > Cuatro Oeste. Y... Doce Oeste. Existe. Es una esquina de verdad.
{?her} mara: Go tune your piano.
  > Ve a afinar tu piano.
{?!her} jonah: You did it! Go, go! She's waiting!
  > ¡Lo lograste! ¡Corre! ¡Te está esperando!
[wait 1]
milton: There's a note on the door.
  > Hay una nota en la puerta.
milton: "Gave up. Moved the piano to my sister's. Waverly Place and Waverly Place."
  > «Me cansé. Llevé el piano a casa de mi hermana. Waverly Place y Waverly Place».
[wait 1.8]
milton: ... That's one street.
  > ... Esa es una sola calle.
{?her} mara: Not in the Village.
  > En el Village no.
{?!her} jonah: ... So, funny thing about Waverly Place.
  > ... Fíjate que Waverly Place tiene lo suyo.
milton: I'm going home. I live on Thirty-Fourth Street. It crosses NOTHING it shouldn't.
  > Me voy a mi casa. Vivo en la calle Treinta y Cuatro. No cruza NADA que no deba.
`);

RP.Talk.write('stranger-space', `
== open story
alma: You. Do you drive, or do you just own a jacket?
  > Tú. ¿Manejas, o nada más tienes chamarra?
{?her} mara: I can drive.
  > Sé manejar.
{?!her} jonah: I drive. I really, really drive.
  > Manejo. De verdad, de verdad manejo.
alma: That space. There. I've been watching it since Thursday, and he's finally gone.
  > Ese lugar. Ahí. Lo vigilo desde el jueves y por fin se fue.
alma: The sweeper comes in a minute and a half. If I'm not in it, somebody from New Jersey will be.
  > La barredora pasa en minuto y medio. Si no estoy yo ahí, estará alguien de Nueva Jersey.
{?her} mara: Why don't you park it?
  > ¿Por qué no lo estacionas tú?
{?!her} jonah: You don't want to do it yourself?
  > ¿No quieres hacerlo tú?
alma: I don't drive, dear. I park.
  > Yo no manejo, corazón. Yo estaciono.

== in story
alma: Pull up beside the one in front, then back in. Mirrors are for looking in.
  > Ponte junto al de adelante y entra en reversa. Los espejos son para mirar.
== talk1 chat
alma: My husband got this car into a space on this street in 1998. It was beautiful.
  > Mi esposo metió este coche en un lugar de esta calle en 1998. Fue hermoso.
alma: We walked everywhere for eleven months.
  > Anduvimos once meses a pie.
== tap bark cool=6
alma: That wasn't a bump. That was a hello.
  > Eso no fue un golpe. Fue un saludo.
== tap~2
alma: That's what they're FOR, dear. They're called bumpers.
  > Para eso SON, corazón. Por algo se llaman defensas.
== late bark
alma: I can hear the brushes. Can you hear the brushes?
  > Oigo los cepillos. ¿Tú oyes los cepillos?
== crooked bark cool=8
alma: That's not parked. That's abandoned.
  > Eso no está estacionado. Eso está abandonado.

== end story
alma: Stop. Don't touch it. Don't breathe on it.
  > Quieto. No lo toques. Ni le respires.
[wait 1.4]
alma: Look at that. That's good until Tuesday.
  > Mira nada más. Eso aguanta hasta el martes.
{?her} mara: And on Tuesday?
  > ¿Y el martes?
{?!her} jonah: Where are you going to go in it?
  > ¿Y adónde vas a ir?
{?her} alma: On Tuesday I sit in it from eight to nine thirty and hate everyone.
  > El martes me siento ahí de ocho a nueve y media y odio a todo el mundo.
{?!her} alma: GO? In THAT space?
  > ¿IR? ¿Con ESE lugar?
[wait 0.8]
alma: What's that paper on the tree?
  > ¿Qué es ese papel en el árbol?
{?her} mara: "No parking Monday. Movie shoot."
  > «Prohibido estacionarse el lunes. Filmación».
{?!her} jonah: Oh, no. "No parking Monday. Movie shoot."
  > Ay, no. «Prohibido estacionarse el lunes. Filmación».
[wait 1.6]
alma: ... I'll need you on Monday.
  > ... Te voy a necesitar el lunes.
`);

RP.Talk.write('stranger-crown', `
== open story
lou: Stop that lady! That lady's got my crown!
  > ¡Paren a esa señora! ¡Esa señora trae mi corona!
{?her} mara: ... What lady?
  > ... ¿Qué señora?
{?!her} jonah: Which lady?
  > ¿Cuál señora?
lou: The Statue of Liberty! I'M the Statue of Liberty! He's the OTHER Statue of Liberty!
  > ¡La Estatua de la Libertad! ¡YO soy la Estatua de la Libertad! ¡Él es la OTRA!
{?her} mara: He's a man in a black T-shirt.
  > Es un hombre de camiseta negra.
{?!her} jonah: The guy running? With the pointy bag?
  > ¿El que va corriendo? ¿Con la bolsa picuda?
lou: Well, sure, NOW he is! Go!
  > ¡Pues claro, AHORA sí! ¡Corre!

== run1 chat
stan: I've got a permit! I've got a permit and a bad hip!
  > ¡Tengo permiso! ¡Tengo permiso y mal la cadera!
== run2 chat
stan: Give me your tired! I'M tired!
  > ¡Denme a sus cansados! ¡YO estoy cansado!
== far bark cool=9
lou phone: He's getting away! She's getting away!
  > ¡Se escapa! ¡Ella se escapa!

== caught story
stan: Okay! Okay. Whoo. Careful with the points.
  > ¡Ya! Ya. Uf. Cuidado con los picos.
{?her} mara: It's a foam crown.
  > Es una corona de esponja.
{?!her} jonah: Buddy. It's a foam crown.
  > Amigo. Es una corona de esponja.
stan: It's THE foam crown. I made it. I lent it to Lou in 2011, for one weekend.
  > Es LA corona de esponja. Yo la hice. Se la presté a Lou en 2011, por un fin de semana.
stan: Now he's got the corner by the steps, and I'm outside a bank on Eighth. Nobody hugs Liberty outside a bank.
  > Ahora él tiene la esquina de las gradas y yo estoy afuera de un banco. Nadie abraza a la Libertad en un banco.
? 0
- Lou gets it back -> lou
  > Es de Lou
- Split the day -> split
  > Repártanse el día

== lou
{?her} mara: That was a long weekend. It's his now.
  > Qué fin de semana tan largo. Ya es suya.
{?!her} jonah: I'm sorry. I told him I'd bring it.
  > Perdón. Le dije que se la llevaría.
stan: ... Tell him the left point's glued.
  > ... Dile que el pico izquierdo está pegado.
[do lou]
== split
{?her} mara: He gets mornings. You get the lights.
  > Él, las mañanas. Tú, las luces.
{?!her} jonah: What if he does mornings, and you do nights? She's got a flashlight. She's better at night!
  > ¿Y si él va en la mañana y tú en la noche? Trae antorcha. ¡De noche se ve mejor!
stan: ... She IS better at night.
  > ... De noche SÍ se ve mejor.
[do split]

== end story
lou: I ran... I ran the whole... whoo.
  > Corrí... corrí todo el... uf.
{?split} lou: Mornings? With the SCHOOL groups?
  > ¿Las mañanas? ¿Con los grupos de ESCUELA?
{?split her} mara: Or he takes it home.
  > O se la lleva a su casa.
{?split !her} jonah: He made it, Lou.
  > Él la hizo, Lou.
{?split} lou: ... He put a little L inside. He always knew I'd have it.
  > ... Le puso una L adentro. Siempre supo que sería mía.
{?split her} mara: L for Liberty.
  > L de Libertad.
{?split !her} jonah: That's for Liberty, Lou.
  > Es por Libertad, Lou.
{?!split} lou: There she is. Did he say anything?
  > Ahí está. ¿Te dijo algo?
{?!split her} mara: The left point's glued.
  > El pico izquierdo está pegado.
{?!split !her} jonah: He said watch the left point.
  > Que cuides el pico izquierdo.
{?!split} lou: ... I broke that in 2011. I never told him.
  > ... La rompí en 2011. Nunca le dije.
{?!split} lou: I'm going to go find him. Hold my flashlight.
  > Voy a buscarlo. Tenme la antorcha.
{?!split her} mara: No.
  > No.
{?!split !her} jonah: Really? Can I?
  > ¿En serio? ¿Puedo?
`);

RP.Talk.write('stranger-kneel', `
== open story
theo: You've got a phone. Good. In one minute I'm going to propose on that bridge.
  > Tienes teléfono. Bien. En un minuto le voy a pedir matrimonio en ese puente.
{?her} mara: Congratulations. Who are you?
  > Felicidades. ¿Quién eres?
{?!her} jonah: Oh, wow! Hi! Congratulations!
  > ¡Órale! ¡Hola! ¡Felicidades!
theo: Theo. Stand by the tree. She can't see you. Take ONE picture when I kneel. My knee's good for four seconds.
  > Theo. Ponte junto al árbol. Que no te vea. Toma UNA foto cuando me arrodille. La rodilla me aguanta cuatro segundos.
{?her} mara: And if I miss it?
  > ¿Y si se me va?
{?!her} jonah: What if I blink?
  > ¿Y si parpadeo?
theo: Then I've got one more knee.
  > Me queda la otra rodilla.

== bridge story
ruth: You've gone quiet. You're never quiet.
  > Estás muy callado. Nunca estás callado.
theo: It's a quiet bridge.
  > Es un puente callado.
ruth: There's a man with an accordion.
  > Hay un señor con un acordeón.
[wait 1.5]
[do kneel]
ruth: Theo? What are you doing?
  > ¿Theo? ¿Qué haces?
theo: Shoe.
  > El zapato.
[do up]
ruth: Those are slip-ons.
  > Esos no tienen agujetas.
[wait 1.2]
theo: Ruth, do you remember what you said to me here? The first time?
  > Ruth, ¿te acuerdas de lo que me dijiste aquí? ¿La primera vez?
ruth: "You're standing on my coat."
  > «Estás parado en mi abrigo».
[do kneel]
[wait 0.6]
theo: ... Dropped a button.
  > ... Se me cayó un botón.
[do up]
ruth: Are you all right? Is it the soup?
  > ¿Estás bien? ¿Es la sopa?
theo: It isn't the soup. It's... I should have done this right. The first time.
  > No es la sopa. Es que... debí hacer esto bien. La primera vez.
[wait 0.5]
[do real]
theo: Ruth.
  > Ruth.
[wait 3.4]
[do past]
theo: Ow. Ow ow ow.
  > Ay. Ay ay ay.
ruth: Theo. We've been married for thirty-one years.
  > Theo. Llevamos treinta y un años casados.
theo: I asked you in a parking garage.
  > Te lo pedí en un estacionamiento.
ruth: It was raining. It was a NICE parking garage.
  > Estaba lloviendo. Era un estacionamiento BONITO.
theo: Is that a yes?
  > ¿Eso es un sí?
ruth: Help me get him up, somebody. Yes. Yes, you old fool.
  > Que alguien me ayude a levantarlo. Sí. Sí, viejo tonto.

== seen bark cool=8
ruth: Is that person taking a picture of us?
  > ¿Esa persona nos está tomando una foto?

== end story
theo: Did you get it?
  > ¿La tomaste?
{?good her} mara: Got it.
  > La tomé.
{?good !her} jonah: I got it. I got it! Look at her FACE!
  > La tomé. ¡La tomé! ¡Mira su CARA!
{?good} ruth: Oh, Theo. You look like you're looking for a contact lens.
  > Ay, Theo. Parece que estás buscando un lente de contacto.
{?good} theo: I'm going to frame it.
  > La voy a enmarcar.
{?!good her} mara: I got a shoe. And a very nice tree.
  > Tengo un zapato. Y un árbol muy bonito.
{?!good !her} jonah: I got... your ear. It's a good ear.
  > Tengo... tu oreja. Es una buena oreja.
{?!good} theo: Thirty-one years.
  > Treinta y un años.
{?!good} ruth: Good. Then we'll have to come back.
  > Qué bueno. Entonces tendremos que volver.
[wait 0.8]
ruth: You can let go of the tree now, dear.
  > Ya puedes soltar el árbol, corazón.
`);
