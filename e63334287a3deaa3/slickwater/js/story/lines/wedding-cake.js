/*
 * 3. Wedding Cake. A cake across the Village, then a speech by the wrong best man. How to write: the top of js/talk.js.
 * The speech: rounds say1 to say6, played one after another while Mara is at the lock. [do room 20] warms the room, [do room -15] loses it.
 */
RP.Talk.write('wedding-cake', `
== open story
nell: Four tiers. Lemon, vanilla, lemon, and one that's just plaster to hold it up.
  > Cuatro pisos. Limón, vainilla, limón, y uno que es puro yeso para sostenerlo.
jonah: Which one's plaster?
  > ¿Cuál es el de yeso?
nell: The one they'll cut for the photograph. Mara, in the back with it.
  > El que van a cortar para la foto. Mara, tú atrás, con el pastel.
mara: In the back. With no window.
  > Atrás. Sin ventana.
nell: You two have got twenty minutes and a wall between you. It's more than I'd hoped for.
  > Tienen veinte minutos y una pared de por medio. Es más de lo que esperaba.
[do go]

== open~2 story
nell: Same cake. Don't ask how. Go.
  > El mismo pastel. No preguntes cómo. Vayan.
[do go]

== ride story
mara: Left turn. You could have said "left turn".
  > Vuelta a la izquierda. Podías haber dicho "vuelta a la izquierda".
jonah: Left turn.
  > Vuelta a la izquierda.
mara: Thank you.
  > Gracias.
[wait 1.5]
jonah: So what have you been up to?
  > ¿Y qué has hecho?
mara: Since when?
  > ¿Desde cuándo?
jonah: ... Since the last time.
  > ... Desde la última vez.
mara: Fourteen months of it, I did a lot of reading.
  > Catorce meses de ese tiempo leí mucho.
[wait 1.6]
jonah: I wrote to you.
  > Te escribí.
mara: I know. I sent them back.
  > Ya sé. Las devolví.
jonah: I thought maybe the address was wrong.
  > Pensé que a lo mejor la dirección estaba mal.
mara: It was a prison, Jonah. They're good with addresses.
  > Era una cárcel, Jonah. Son buenos con las direcciones.
[wait 1.2]
jonah: How's the cake?
  > ¿Cómo va el pastel?
mara: Better than this conversation.
  > Mejor que esta conversación.

== slide bark any cool=8
mara: Sliding. It's sliding. I'm hugging a cake.
  > Se resbala. Se está resbalando. Estoy abrazando un pastel.
== slide~2
mara: That was a dove. We had two doves.
  > Esa era una paloma. Teníamos dos palomas.
== slide~3
mara: I'm wearing the third tier.
  > Llevo puesto el tercer piso.
== slide~4
mara: Is it raining sugar where you are?
  > ¿Donde estás también llueve azúcar?

== neat bark any cool=30
mara: That was smooth. Who are you?
  > Eso estuvo suave. ¿Quién eres?
== neat~2
mara: Not a crumb. Keep doing whatever that is.
  > Ni una migaja. Sigue haciendo eso, sea lo que sea.

== van story
scanner radio: White bakery van, reported stolen by a bakery.
  > Camioneta blanca de panadería, reportada como robada por una panadería.
jonah: Nell. Whose van is this?
  > Nell. ¿De quién es esta camioneta?
nell phone: I left a note.
  > Les dejé una nota.
mara: Lose them. Gently.
  > Piérdelos. Con suavidad.
jonah: You can't lose people gently!
  > ¡No se puede perder a la gente con suavidad!
mara: You'd be surprised.
  > Te sorprendería.

== decoy story
scanner radio: White bakery van, reported stolen by a bakery. We have it on Canal Street, going the wrong way.
  > Camioneta blanca de panadería, robada a una panadería. La tenemos en Canal, en sentido contrario.
jonah: That's not us.
  > Esos no somos nosotros.
mara: That's Winnie's nephew.
  > Es el sobrino de Winnie.
scanner radio: Driver says he's never baked anything in his life.
  > El chofer dice que no ha horneado nada en su vida.

== arrive story
mara: That's his case. Under the top table, with the chain on.
  > Ese es su maletín. Bajo la mesa principal, con la cadena puesta.
jonah: And that's the cake table, right next to it. We carry it in, you drop a fork.
  > Y esa es la mesa del pastel, justo al lado. Lo llevamos, se te cae un tenedor.
mara: I need three minutes and nobody looking at me.
  > Necesito tres minutos y que nadie me mire.
{?ruined} guest: Is that... the cake?
  > ¿Ese es... el pastel?
{?ruined} jonah: It's modern.
  > Es moderno.

== mistake story
guest: There you are! Everybody, he's here! The best man!
  > ¡Ahí estás! ¡Todos, ya llegó! ¡El padrino!
jonah: No, I'm the c—
  > No, soy el del p...
guest: Speech! Speech!
  > ¡Que hable! ¡Que hable!
mara radio: Jonah. They're all looking at you.
  > Jonah. Todos te están mirando.
jonah: I can see that!
  > ¡Ya lo veo!
mara radio: So keep them there.
  > Pues que sigan así.
{?bestcards} jonah: Wait. I've got his cards. From the barber.
  > Espera. Tengo sus tarjetas. Las de la peluquera.
{?bestcards} mara radio: Are they any good?
  > ¿Sirven?
{?bestcards} jonah: They're numbered.
  > Están numeradas.
[do speech]

# --- the speech
== say1 story
jonah: Hello. Hi. For those who don't know me, that's... good. That's everyone.
  > Hola. Buenas. Para los que no me conocen, o sea... qué bien. O sea, todos.
? 9
- (Kind) "Look at the two of them" -> k1
  > (Tierno) "Mírenlos a los dos"
- (Risky) "I've known Prentiss for years" -> r1
  > (Arriesgado) "Conozco a Prentiss desde hace años"
* (Fish) "This reminds me of a fish" -> f1
  > (Pez) "Esto me recuerda a un pez"

== k1
jonah: Look at the two of them. She looks happy, and he looks... next to her.
  > Mírenlos a los dos. Ella se ve feliz, y él se ve... al lado de ella.
[do room 14]
== r1
jonah: I've known Prentiss since school. We called him...
  > Conozco a Prentiss desde la escuela. Le decíamos...
? 7
- "Lucky" -> r1a
  > "Suertudo"
- "The defendant" -> r1b
  > "El acusado"
* "...Prentiss" -> r1c
  > "...Prentiss"
== r1a
jonah: Lucky. We called him Lucky. And today, for the first time, I see why.
  > Suertudo. Le decíamos Suertudo. Y hoy, por primera vez, entiendo por qué.
guest: Awww!
  > ¡Ayyy!
[do room 26]
== r1b
jonah: The Defendant.
  > El Acusado.
philippa: Ha! ... Why?
  > ¡Ja! ... ¿Por qué?
jonah: He was very... defended.
  > Es que era muy... defendido.
[do room 30]
== r1c
jonah: We called him Prentiss. It was a small school.
  > Le decíamos Prentiss. Era una escuela chica.
[do room -8]
== f1
jonah: When I was nine I caught a fish. This big. And I named it after my sister.
  > A los nueve años pesqué un pez. Así de grande. Y le puse el nombre de mi hermana.
mara radio: What?
  > ¿Qué?
jonah: Because it looked at me like I'd done something.
  > Porque me miraba como si yo hubiera hecho algo.
[do room 24]
[set fish]

== say2 story
jonah: Now, marriage. What is marriage?
  > Ahora bien, el matrimonio. ¿Qué es el matrimonio?
? 9
- (Kind) "Turning up" -> k2
  > (Tierno) "Llegar"
- (Risky) "A contract" -> r2
  > (Arriesgado) "Un contrato"
{?bestcards} - (His card) "Card one: a joke" -> card1
  > (Su tarjeta) "Tarjeta uno: un chiste"
* "It's a question I ask you" -> x2
  > "Es una pregunta que les hago"
== card1
jonah: "Marriage is a contract, so Prentiss made her sign it twice. Pause for laugh."
  > "El matrimonio es un contrato, así que Prentiss la hizo firmar dos veces. Pausa para risas."
[wait 1]
guest: Ha! He read the pause!
  > ¡Ja! ¡Leyó la pausa!
[do room 38]
== k2
jonah: It's turning up. That's all. You can be late. But you turn up.
  > Es llegar. Nada más. Puedes llegar tarde. Pero llegas.
[wait 0.9]
mara radio: ... Keep talking.
  > ... Sigue hablando.
[do room 18]
[set turnup]
== r2
jonah: It's a contract! And who here has actually read theirs? Hands up?
  > ¡Es un contrato! ¿Y quién de aquí leyó el suyo? ¿A ver esas manos?
cole: As a lawyer, I'd advise—
  > Como abogado, les aconsejo...
philippa: Prentiss, put your hand down.
  > Prentiss, baja la mano.
[do room 28]
== x2
guest: Love?
  > ¿Amor?
jonah: Love! Yes. Somebody's been before.
  > ¡Amor! Sí. Alguien ya estuvo en una de estas.
[do room 6]

== say3 story
jonah: And Philippa. Philippa...
  > Y Philippa. Philippa...
? 8
- (Kind) "You deserve someone wonderful" -> k3
  > (Tierno) "Te mereces a alguien maravilloso"
- (Risky) "Blink twice if you need help" -> r3
  > (Arriesgado) "Parpadea dos veces si necesitas ayuda"
{?bestcards} - (His card) "Card four: the bachelor party" -> card4
  > (Su tarjeta) "Tarjeta cuatro: la despedida"
* "What a dress" -> x3
  > "Qué vestido"
== card4
jonah: "The bachelor party." And then it's all crossed out. In a lawyer's pen.
  > "La despedida de soltero." Y todo lo demás está tachado. Con pluma de abogado.
philippa: Crossed out by who?
  > ¿Tachado por quién?
cole: Legal reasons.
  > Motivos legales.
[do room 40]
== k3
jonah: You deserve someone wonderful. And I hope he's... I hope you've told him that.
  > Te mereces a alguien maravilloso. Y espero que él... espero que se lo hayas dicho.
[do room 16]
== r3
jonah: Philippa, blink twice if you need help.
  > Philippa, parpadea dos veces si necesitas ayuda.
[wait 1]
philippa: It's the pollen!
  > ¡Es el polen!
[do room 32]
[set blink]
== x3
jonah: What a dress! It's so... all of it's there.
  > ¡Qué vestido! Es tan... está completo.
[do room -6]

== say4 story
cole: Who invited this man?
  > ¿Quién invitó a este hombre?
? 7
- (Risky) "You did, on Tuesday, crying" -> r4
  > (Arriesgado) "Tú, el martes, llorando"
{?fish} - (Fish) "Back to the fish" -> f4
  > (Pez) "Volviendo al pez"
{?!fish} - (Fish) "This reminds me of a fish" -> f1
  > (Pez) "Esto me recuerda a un pez"
* (Kind) "A friend" -> k4
  > (Tierno) "Un amigo"
== r4
jonah: You did! On the phone, on Tuesday! Crying! And I said, Prentiss, let it out!
  > ¡Tú! ¡Por teléfono, el martes! ¡Llorando! Y te dije: Prentiss, ¡desahógate!
philippa: You cried?
  > ¿Lloraste?
cole: I had— yes. A little.
  > Yo... sí. Un poquito.
guest: Awww!
  > ¡Ayyy!
[do room 34]
== f4
jonah: So I'm holding this fish. And I think, do I keep you, or do I let you go?
  > Entonces tengo el pez en las manos. Y pienso: ¿me lo quedo o lo suelto?
[wait 0.8]
jonah: And I let go. And I've regretted it for six years.
  > Y lo solté. Y llevo seis años arrepentido.
[wait 1.4]
guest: You said you were nine.
  > Dijiste que tenías nueve años.
jonah: It's a long story.
  > Es una historia larga.
[do room 30]
[set fishdone]
== k4
jonah: A friend. Everyone here's a friend. Turn to the person next to you. Not you two.
  > Un amigo. Aquí todos somos amigos. Miren al de al lado. Ustedes dos no.
[do room 10]

== say5 story
mara radio: It's stiff, this lock. Give me thirty seconds.
  > Está dura, esta cerradura. Dame treinta segundos.
jonah: Thirty seconds! That's how long I've got left. Of... feelings.
  > ¡Treinta segundos! Es lo que me queda. De... sentimientos.
? 8
- (Risky) Sing -> sing
  > (Arriesgado) Cantar
- (Kind) Raise a glass -> toast
  > (Tierno) Alzar la copa
* Stand there -> stand
  > Quedarse ahí parado
== sing
jonah: Laaa... laaa... everyone! You all know it! It goes like this, and then it does that!
  > Laaa... laaa... ¡todos! ¡Se la saben! ¡Va así, y luego va así!
guest: Laaa?
  > ¿Laaa?
[do room 34]
== toast
jonah: So raise a glass. To people who are stuck with each other.
  > Así que alcen la copa. Por la gente que no tiene más remedio que aguantarse.
[wait 0.8]
mara radio: ... Very funny.
  > ... Muy gracioso.
[do room 22]
== stand
[wait 1.6]
guest: Is he all right?
  > ¿Está bien?
[do room -10]

== more any
jonah: And another thing! Cake. We've all seen it. Isn't it... still there?
  > ¡Y otra cosa! El pastel. Todos lo vimos. ¿No está... ahí todavía?
[do room 12]
== more~2
jonah: Let's hear it for the chairs! Who did the chairs?
  > ¡Un aplauso para las sillas! ¿Quién puso las sillas?
guest: My cousin!
  > ¡Mi primo!
jonah: Stand up, chair cousin!
  > ¡De pie, primo de las sillas!
[do room 16]
== more~3
jonah: I'd like to read a poem. I don't have one. Imagine it.
  > Quisiera leer un poema. No traigo. Imagínenlo.
[do room 14]

== more~4
jonah: Somebody here has the same tie as me. You. Sir. We should talk after.
  > Alguien aquí trae la misma corbata que yo. Usted. Señor. Hablamos al rato.
guest: You're not wearing a tie.
  > No traes corbata.
[do room 18]
== more~5
jonah: Prentiss, what's your favorite thing about Philippa? Quick!
  > Prentiss, ¿qué es lo que más te gusta de Philippa? ¡Rápido!
cole: Her... organisation.
  > Su... organización.
philippa: Prentiss.
  > Prentiss.
[do room 26]

== pin1 bark once
mara radio: One.
  > Uno.
== pin2 bark once
mara radio: Two. This is good steel.
  > Dos. Es buen acero.
== pin3 story once
mara radio: Three. It's open. I've got the book.
  > Tres. Abierto. Tengo el libro.

== drift bark any cool=16
mara radio: Heads are turning. Say something. Anything.
  > Están volteando. Di algo. Lo que sea.
== drift~2
mara radio: A waiter's looking at my feet, Jonah.
  > Un mesero me está mirando los pies, Jonah.
== drift~3
mara radio: You're losing them. Do the fish.
  > Los estás perdiendo. El pez, cuenta lo del pez.

== drift~4
mara radio: Your audience is looking at the pigeons.
  > Tu público está mirando a las palomas.
== drift~5
mara radio: Jonah. Louder.
  > Jonah. Más fuerte.

== caught story
cole: Excuse me! That woman has her arm in my briefcase!
  > ¡Disculpen! ¡Esa mujer tiene el brazo en mi maletín!
mara radio: Time to go.
  > Hora de irnos.
jonah: To the happy couple!
  > ¡Por los novios!
[do run]

== bestman story
{?!bestcards} bestman: Sorry I'm late, the bathroom door... I'm the best man.
  > Perdón por la demora, la puerta del baño... Soy el padrino.
{?bestcards} bestman: Sorry! There was a towel. It was very warm. I'm the best man. She only did half.
  > ¡Perdón! Había una toalla. Muy calientita. Soy el padrino. Solo me afeitó la mitad.
[wait 1.1]
guest: Then who's that?
  > ¿Entonces quién es ese?
jonah: And that's my time!
  > ¡Y hasta aquí llegué!
[do run]

== car chat
jonah: That one! It's got ribbons!
  > ¡Ese! ¡Tiene moños!
mara: That's the wedding car.
  > Ese es el auto de los novios.
jonah: Then they won't be needing it!
  > ¡Entonces no lo van a necesitar!

== cans chat
scanner radio: Follow the tins. You can hear them from the bridge.
  > Sigan las latas. Se oyen desde el puente.
mara: There are eleven cans on this car.
  > Este auto trae once latas.
jonah: Is that bad luck?
  > ¿Es de mala suerte?
mara: It is now. Curb, or I climb out.
  > Ahora sí. O un bordillo, o me trepo yo.

== cansoff chat
mara: That's the last one. Listen.
  > Esa era la última. Escucha.
[wait 1.4]
jonah: That's a nice quiet car.
  > Qué auto tan silencioso.

== cole1 story
cole phone: This is the groom. You have my car, my best man's speech, and my wife's something blue.
  > Habla el novio. Tienen mi auto, el discurso de mi padrino y el algo azul de mi esposa.
{?gotbook} cole phone: And you've had your arm in my briefcase. Great Jones Street. Bring it all back.
  > Y metieron el brazo en mi maletín. Great Jones Street. Devuélvanme todo.
{?!gotbook} cole phone: And a page of my catalog. Great Jones Street. Bring it all back.
  > Y una hoja de mi catálogo. Great Jones Street. Devuélvanme todo.
jonah: Or you'll call the police?
  > ¿O llamas a la policía?
cole phone: ... I'd rather not have them read it.
  > ... Prefiero que ellos no lo lean.
mara: He's sending somebody. He can find this car anywhere. It's got a bow on it.
  > Va a mandar a alguien. Este auto lo encuentra donde sea. Trae un moño.
jonah: So we go and say no in person.
  > Entonces vamos y le decimos que no en persona.

== cole2 chat
mara: Look in the glovebox. I want to know who we're dealing with.
  > Mira en la guantera. Quiero saber con quién tratamos.
jonah: Mints. Confetti. A list of nice things to say to Philippa. There's two.
  > Mentas. Confeti. Una lista de cosas lindas para decirle a Philippa. Son dos.
mara: Under that.
  > Debajo.
[wait 0.8]
jonah: ... Who brings THAT to a wedding?
  > ... ¿Quién lleva ESO a una boda?
mara: A man with a two-line list.
  > Un hombre con una lista de dos cosas.

== men story
usher: Mr. Cole says hand it over, please. We've got cars parked at the church. I mean, at the arch.
  > El señor Cole dice que lo entreguen, por favor. Dejamos los autos en la iglesia. Digo, en el arco.
jonah: Are you the ushers?
  > ¿Ustedes son los que acomodan a los invitados?
usher: We're the ushers AND the lawyers' security. It's a small wedding.
  > Acomodamos Y cuidamos a los abogados. Es una boda chica.
? 10
- Give them the box on the back seat -> box
  > Darles la caja del asiento de atrás
- "It's under the top table" -> table
  > "Está debajo de la mesa principal"
* "Bride's side or groom's?" -> side
  > "¿De parte de la novia o del novio?"
== box
jonah: Here. That's everything. Don't shake it.
  > Tomen. Es todo. No la sacudan.
[wait 1.2]
[do look]
usher: This is cake.
  > Esto es pastel.
[do look2]
usher2: Is it the lemon?
  > ¿Es el de limón?
usher: Sit down, Gerald.
  > Siéntate, Gerald.
usher2: I AM sitting down.
  > YA me senté.
[do eats]
== table
mara: It's where he left it. Under the top table. By the feet.
  > Está donde lo dejó. Debajo de la mesa principal. Junto a los pies.
usher: Gerald, go and look.
  > Gerald, ve a ver.
[do look2]
usher2: It's six blocks!
  > ¡Son seis cuadras!
[do goes]
== side
[do look]
usher: ... Groom's.
  > ... Del novio.
jonah: Shame. The bride's side was lovely.
  > Lástima. Los de la novia eran un encanto.
[do all]

== fight bark once
usher: Right. Ushers! ... Ush!
  > Bueno. ¡Acomodadores! ... ¡A acomodar!
== back bark once
usher2: It is NOT under the table!
  > ¡NO está debajo de la mesa!
== sit bark any cool=7
usher: I'm down! I'm sitting down! This is a rental suit!
  > ¡Ya, ya! ¡Me siento! ¡El traje es rentado!
== sit~2
usher: Ow! I've still got to do the parking!
  > ¡Ay! ¡Y todavía me toca estacionar autos!
== sit~3
usher: Fine! Keep it! He never even learned our names!
  > ¡Está bien! ¡Quédenselo! ¡Ni se aprendió nuestros nombres!

== end story
! The briefcase holds the papers of forty buildings, and a catalog for an auction.
  > En el maletín están los papeles de cuarenta edificios y el catálogo de una subasta.
! Lot 47 is a brass gull. It was Odell's, and Walter had it open a week before Odell lost it.
  > El lote 47 es una gaviota de latón. Era de Odell, y Walter la abrió una semana antes de que la perdiera.
{?geraldate} usher2: It IS the lemon. Good luck with everything.
  > SÍ es el de limón. Que les vaya muy bien.
jonah: Put it back in the glovebox?
  > ¿La dejo otra vez en la guantera?
mara: Keep the mints.
  > Quédate con las mentas.
[wait 1]
mara: Forty buildings. All with one L.
  > Cuarenta edificios. Todos con una sola ele.
jonah: And what's this? It's a catalogue.
  > ¿Y esto? Es un catálogo.
mara: An auction. He's put a circle around lot forty-seven. "A gilded gull."
  > Una subasta. Marcó el lote cuarenta y siete. "Una gaviota dorada".
[wait 0.8]
odell phone: Say that again.
  > Repite eso.
mara: A gull. About so big. Ugly.
  > Una gaviota. Más o menos así. Fea.
odell phone: That's my gull. ... Walter had the base off that gull, the week before I lost her.
  > Esa es mi gaviota. ... Walter le quitó la base a esa gaviota la semana antes de que yo la perdiera.
jonah: Lost her how?
  > ¿La perdiste cómo?
odell phone: Fairly.
  > Limpiamente.
[do end]

== endlost story
jonah: Put it back in the glovebox?
  > ¿La dejo otra vez en la guantera?
mara: Keep the mints.
  > Quédate con las mentas.
[wait 1]
mara: I had it. I had my hand on it.
  > Lo tenía. Lo tenía en la mano.
jonah: What did you get?
  > ¿Qué sacaste?
mara: This. It was sticking out. It's a catalogue. He's put a circle around a seagull.
  > Esto. Sobresalía. Es un catálogo. Marcó una gaviota.
[wait 0.8]
odell phone: What sort of seagull?
  > ¿Qué clase de gaviota?
[do end]
`);
