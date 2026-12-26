/* Nobody Home: four favours after the last mission (js/story/papers.js). Four envelopes came back, and Nell knows where the people are instead.
   How to write: the top of js/talk.js. {?her} is Mara, {?!her} is Jonah. Nobody here is grateful in the way you'd expect. */
RP.Talk.write('paper-bees', `
== open story
nell phone: Four envelopes came back, hon. Nobody home. First one's Bea Castellan, West 22nd Street, the roof.
  > Volvieron cuatro sobres, corazón. No había nadie. El primero es de Bea Castellan, calle 22 Oeste, la azotea.
{?her} mara: She lives on the roof?
  > ¿Vive en la azotea?
{?!her} jonah: The roof? What does she do on the roof?
  > ¿En la azotea? ¿Qué hace en la azotea?
nell phone: She doesn't. Ten thousand others do. Look under the High Line.
  > Ella no. Otros diez mil sí. Busca debajo del High Line.
== word story
bea: Are you the city? If you're the city, that's a birdhouse.
  > ¿Vienes de parte de la ciudad? Si vienes de la ciudad, eso es una casa para pájaros.
{?her} mara: It's humming.
  > Está zumbando.
{?!her} jonah: It's humming at me.
  > Me está zumbando.
bea: He threw my bees off their roof in March. They've been staying up there, in the garden. Illegally.
  > En marzo echó a mis abejas de su azotea. Se han estado quedando allá arriba, en el jardín. Sin permiso.
bea: The gardeners want them gone by lunch. My knee's bad, it's two blocks, and you've got such nice slow hands.
  > Los jardineros las quieren fuera antes del almuerzo. Tengo mal la rodilla, son dos cuadras, y tú tienes manos tan tranquilas.
{?her} mara: What happens if I hurry?
  > ¿Qué pasa si me apuro?
{?!her} jonah: What if I run?
  > ¿Y si corro?
bea: Nobody's ever told me. They were busy.
  > Nadie me lo ha contado. Estaban ocupados.
== walk1 chat
{?her} mara: It's warm. The box is warm.
  > Está tibia. La caja está tibia.
{?!her} jonah: It's warm. Why is it warm? It's like carrying a cat.
  > Está tibia. ¿Por qué está tibia? Es como cargar un gato.
bea phone: That's them being happy. If it gets hot, that's them being something else.
  > Así están contentas. Si se calienta, es que ya están de otra cosa.
== walk2 chat
bea phone: Trains used to run there. Straight through the buildings, with the meat. Now it's got lavender.
  > Antes por ahí pasaban trenes. Atravesaban los edificios, con la carne. Ahora hay lavanda.
{?her} mara: It's a better neighbor than most.
  > Es mejor vecina que muchas.
{?!her} jonah: I'd have kept one train. For the kids.
  > Yo habría dejado un tren. Para los niños.
== mad bark any cool=6
bea phone: I can hear them from here. Slower!
  > ¡Las oigo desde aquí! ¡Más despacio!
== mad~2
bea phone: That's not a hum. That's an opinion. Walk!
  > Eso no es un zumbido. Es una opinión. ¡Camina!
== out story
{?her} mara: Bea. The lid's moving.
  > Bea. Se está moviendo la tapa.
{?!her} jonah: Bea? The lid's doing something. Bea. BEA.
  > ¿Bea? La tapa está haciendo algo. Bea. BEA.
bea phone: Oh, that's the queen. She wants to see the place. Is she on you?
  > Ah, es la reina. Quiere ver el lugar. ¿La tienes encima?
{?her} mara: They're all on me.
  > Las tengo a todas encima.
{?!her} jonah: I'm wearing them.
  > Las traigo puestas.
bea phone: Wonderful. Don't move. Not even to be frightened.
  > Qué maravilla. No te muevas. Ni siquiera para asustarte.
== moved bark any cool=5
bea phone: You moved! I heard you move! Start again. Be a tree.
  > ¡Te moviste! ¡Te oí! Otra vez. Tú eres un árbol.
== moved~2
bea phone: What did I say about trees?
  > ¿Qué te dije de los árboles?
== off story
{?her} mara: They're leaving. All together. Toward the window over the avenue.
  > Se van. Todas juntas. Hacia la ventana que da a la avenida.
{?!her} jonah: They're going! Bye! They're heading for the big window over the avenue!
  > ¡Se van! ¡Adiós! ¡Van hacia la ventana grande de la avenida!
bea phone: They've seen something they like. Follow them. I'm coming up. I'll bring the knee.
  > Vieron algo que les gustó. Síguelas. Ya subo. Llevo la rodilla.
== end story
bea: Look at them. Front row. They've never had a view.
  > Míralas. Primera fila. Nunca habían tenido vista.
{?her} mara: This is for you. The roof on 22nd Street. It's yours again. It says so on the paper.
  > Esto es tuyo. La azotea de la 22. Vuelve a ser tuya. Lo dice el papel.
{?!her} jonah: I've got your roof here. In an envelope. It's yours again.
  > Aquí traigo tu azotea. En un sobre. Vuelve a ser tuya.
bea: Oh. Well, now I don't know what to tell them.
  > Ay. Pues ahora no sé qué decirles.
? 12
- Take them home -> home
  > Llévatelas a casa
* Leave them here -> stay
  > Déjalas aquí
bea: Here. It's from last summer. Don't put it in tea. It's better than tea.
  > Ten. Es del verano pasado. No se la pongas al té. Es mejor que el té.
== home
bea: You're right. It's rude to move into a window. Come on, girls. We've got a key.
  > Tienes razón. Es de mala educación mudarse a una ventana. Vamos, chicas. Tenemos llave.
== stay
bea: Then I'll be needing the roof for myself. I've always wanted to live up there. Quietly.
  > Entonces la azotea me la quedo yo. Siempre quise vivir ahí. En silencio.
`);
RP.Talk.write('paper-taxi', `
== open story
nell phone: Second envelope. Ines Varga. She's an interpreter. She went to work on Monday.
  > Segundo sobre. Ines Varga. Es intérprete. Se fue a trabajar el lunes.
{?her} mara: It's Thursday.
  > Es jueves.
{?!her} jonah: What day's today?
  > ¿Qué día es hoy?
nell phone: That's what her landlady said. She's outside the UN, with a taxi. The taxi isn't moving.
  > Eso mismo dijo su casera. Está afuera de la ONU, con un taxi. El taxi no se mueve.
== word story
ines: Do you have a voice? I've lost mine. Three days. Two ambassadors. One taxi.
  > ¿Tienes voz? Yo perdí la mía. Tres días. Dos embajadores. Un taxi.
ines: Each of them says he was in it first. The driver went for coffee. On Tuesday.
  > Cada uno dice que se subió primero. El taxista fue por un café. El martes.
{?her} mara: I don't speak... what do they speak?
  > Yo no hablo... ¿qué hablan ellos?
{?!her} jonah: I don't speak anything. I do a bit of diner.
  > Yo no hablo nada. Un poco de cafetería.
ines: I write it down. You say it louder. Say it nicer, if you can. I always do.
  > Yo lo apunto. Tú lo dices más fuerte. Dilo más bonito, si puedes. Yo siempre lo hago.
== round story
vell: Brasta! Olk dovrin petta tol!
  > ¡Brasta! ¡Olk dovrin petta tol!
ines: He says: "Tell that goat to get out of my taxi."
  > Dice: «Dile a esa cabra que se baje de mi taxi».
? 12
- He admires your beard, sir -> beard
  > Admira su barba, señor
- He says you're a goat -> goat
  > Dice que usted es una cabra
* He says good morning -> morning
  > Dice que buenos días
osk: Sulimi! Vento, vento parasholo.
  > ¡Sulimi! Vento, vento parasholo.
ines: He says: "I'd sooner walk home. It's across an ocean."
  > Dice: «Antes me voy a pie a mi casa. Queda cruzando un océano».
? 12
- He'd like to share it -> share
  > Le gustaría compartirlo
- He says he'd rather swim -> swim
  > Dice que prefiere nadar
* He's thinking about it -> think
  > Lo está pensando
ines: Now they're both looking at you. That's further than I got on Wednesday.
  > Ahora los dos te están mirando. Yo no llegué a tanto el miércoles.
{?her} mara: Gentlemen. I'm going to drive this taxi. You can be in it or not.
  > Señores. Voy a manejar este taxi. Pueden ir en él o no.
{?!her} jonah: Okay! Who wants to just... go somewhere? In the taxi? Together?
  > ¡Bueno! ¿Y si vamos... a algún lado? ¿En el taxi? ¿Juntos?
== beard
[do nice]
ines: Oh, that's good. He grew it for that.
  > Ay, qué buena. Se la dejó crecer para eso.
== goat
ines: ... You translated it. Nobody translates it.
  > ... Lo tradujiste. Eso nunca se traduce.
== morning
[do nice]
ines: It hasn't been morning for hours. But it's a start.
  > Hace horas que dejó de ser de mañana. Pero es un comienzo.
== share
[do nice]
ines: He didn't say that. Look at him. He's not denying it.
  > No dijo eso. Míralo. No lo está negando.
== swim
ines: He can't swim. They both know he can't swim.
  > No sabe nadar. Los dos saben que no sabe nadar.
== think
[do nice]
ines: That's what I put when I need the bathroom.
  > Eso digo yo cuando necesito ir al baño.
== ride1 chat
vell: Petta tol.
  > Petta tol.
osk: Parasholo.
  > Parasholo.
ines: I'm not writing that down.
  > Eso no lo voy a apuntar.
== ride2 story
vell: You missed the turn for 49th Street.
  > Se pasó la vuelta de la calle 49.
osk: He did not. It's one-way.
  > No se la pasó. Es de un solo sentido.
[wait 1.4]
{?her} mara: You speak English.
  > Hablan inglés.
{?!her} jonah: ... Was that English? Did you both just do English?
  > ... ¿Eso fue inglés? ¿Acaban de hablar inglés los dos?
vell: Of course we speak English. We went to the same school.
  > Claro que hablamos inglés. Fuimos a la misma escuela.
ines: Three DAYS.
  > Tres DÍAS.
osk: If we speak English, the meeting's over in an hour, and they send us home.
  > Si hablamos inglés, la reunión se acaba en una hora, y nos mandan a casa.
vell: To different homes. It's a long way, to see a friend.
  > A casas distintas. Queda muy lejos, para ver a un amigo.
== ride3 chat
osk: Every winter we skated here. He falls down. It's very good for peace.
  > Cada invierno patinábamos aquí. Él se cae. Es buenísimo para la paz.
vell: I fall down for diplomatic reasons.
  > Me caigo por razones diplomáticas.
== ride4 chat
ines: Yesterday you called his country a puddle.
  > Ayer dijiste que su país es un charco.
vell: It is a lovely puddle. I go there every summer.
  > Es un charco precioso. Voy todos los veranos.
== ride5 chat
osk: Who is winning, in the newspapers?
  > ¿Quién va ganando, según los periódicos?
ines: The taxi. It's made eleven hundred dollars.
  > El taxi. Lleva mil cien dólares.
== rough bark any cool=8
vell: That was a declaration of war.
  > Eso fue una declaración de guerra.
== rough~2
osk: I would like to lodge a complaint. In two languages.
  > Quisiera presentar una queja. En dos idiomas.
== end story
ines: They've gone in. They're holding hands. He's already fallen down.
  > Ya entraron. Van de la mano. Ya se cayó uno.
{?her} mara: This is yours. Your apartment. Nobody can put your rent up again.
  > Esto es tuyo. Tu departamento. Nadie te puede volver a subir la renta.
{?!her} jonah: Oh! Envelope! It's your apartment. You own it. You could go and sleep in it.
  > ¡Ah! ¡El sobre! Es tu departamento. Es tuyo. Podrías ir a dormir ahí.
[wait 1]
ines: I'd like to say something. But I've got no voice, and I'd only make it nicer than it is.
  > Quisiera decir algo. Pero no tengo voz, y solo lo diría más bonito de lo que es.
{?her} mara: Make it nicer.
  > Dilo más bonito.
{?!her} jonah: What would you say?
  > ¿Qué dirías?
ines: "He says good morning."
  > «Dice que buenos días».
`);
RP.Talk.write('paper-bus', `
== open story
nell phone: Third one. Dot Wasik. She shows people New York from the top of a bus. Columbus Circle.
  > El tercero. Dot Wasik. Le enseña Nueva York a la gente desde arriba de un autobús. Columbus Circle.
{?her} mara: Then she's at work. That's allowed.
  > Entonces está trabajando. Eso se vale.
{?!her} jonah: So I just give it to her?
  > ¿O sea que solo se lo doy?
nell phone: You'd think so.
  > Eso pensaría uno.
== word story
dot: Can you drive a bus?
  > ¿Sabes manejar un autobús?
{?her} mara: No.
  > No.
{?!her} jonah: Is it like a car?
  > ¿Es como un auto?
dot: It's like a car with a house on it. My driver got his own apartment back this week. He's asleep in it.
  > Es como un auto con una casa encima. Mi chofer recuperó su departamento esta semana. Está dormido en él.
{?her} mara: ... That might be my fault.
  > ... Eso puede ser culpa mía.
{?!her} jonah: Oh, no. That was us. I mean, good! But that was us.
  > Ay, no. Fuimos nosotros. O sea, ¡qué bien! Pero fuimos nosotros.
dot: Then it's your bus. I've got fourteen people up there with ice cream. Drive like you love them.
  > Entonces el autobús es tuyo. Tengo a catorce personas arriba con helado. Maneja como si las quisieras.
== tour1 story
dot loud: Good afternoon, and welcome to New York! Everything on your left is old. Everything on your right is rent.
  > ¡Buenas tardes y bienvenidos a Nueva York! Todo lo de la izquierda es viejo. Todo lo de la derecha es renta.
stroud loud: That is not accurate.
  > Eso no es exacto.
dot loud: ... Who said that?
  > ... ¿Quién dijo eso?
== tour2 story
dot loud: That's Carnegie Hall. A man once asked how to get there. The answer was practice. He missed the bus.
  > Ese es el Carnegie Hall. Un señor preguntó cómo se llega. Le dijeron: practicando. Perdió el autobús.
stroud loud: It opened in 1891. It has two thousand, eight hundred and four seats. In the big one.
  > Abrió en 1891. Tiene dos mil ochocientos cuatro asientos. En la sala grande.
dot: There's a woman up there with a clipboard. She's had one ticket since Monday. She won't get off.
  > Hay una mujer arriba con una tabla y papeles. Subió con un boleto el lunes. No se baja.
{?her} mara: Gray hair? Very straight?
  > ¿Pelo gris? ¿Muy derecha?
{?!her} jonah: Does she look like she'd arrest a sandwich?
  > ¿Tiene cara de detener a un sándwich?
dot: You know her?
  > ¿La conoces?
{?her} mara: She threw me off a building.
  > Me echó de un edificio.
{?!her} jonah: She evicted my dad's bear.
  > Desalojó al oso de mi papá.
== stop story
dot: I can't do Times Square with her up there. She's counting the light bulbs. What do I do?
  > No puedo con Times Square si ella está arriba. Está contando los focos. ¿Qué hago?
? 14
- Give her the microphone -> mic
  > Dale el micrófono
- Tell her it's the last stop -> last
  > Dile que es la última parada
* Ask her why she's here -> why
  > Pregúntale por qué está aquí
== mic
[do mic]
stroud loud: This is... on? Good afternoon. On your left: a building. It has been paid for. By the people in it.
  > ¿Esto está... prendido? Buenas tardes. A su izquierda: un edificio. Está pagado. Por la gente que vive en él.
dot: Listen to that. They're clapping. They never clap for the left.
  > Oye eso. Están aplaudiendo. Nunca aplauden el lado izquierdo.
== last
stroud loud: It is the ninth stop. There are eleven. I have the leaflet.
  > Es la novena parada. Son once. Tengo el folleto.
dot: She's got the leaflet. ... You know what? Let her read it out.
  > Tiene el folleto. ... ¿Sabes qué? Que lo lea en voz alta.
[do mic]
== why
dot: She says she worked here for twenty years, and she only ever looked at the doors.
  > Dice que trabajó aquí veinte años, y que nunca miró más que las puertas.
[wait 0.8]
dot: Well, now I've got to give her the microphone. Look what you did.
  > Bueno, ahora tengo que darle el micrófono. Mira lo que hiciste.
[do mic]
== tour3 story
stroud loud: Ahead: Madison Square Garden. It is not on Madison. It is not square. It is not a garden.
  > Al frente: Madison Square Garden. No está en Madison. No es cuadrado. No es un jardín.
stroud loud: I have written to them.
  > Les he escrito.
dot: I've done this for nineteen years, and that's the best one anybody's ever done.
  > Llevo diecinueve años en esto, y es la mejor que ha dicho nadie.
== tour4 chat
dot loud: Any questions so far? ... Yes, ma'am. No, ma'am, that's not included. That's a pigeon.
  > ¿Alguna pregunta? ... Sí, señora. No, señora, eso no viene incluido. Es una paloma.
== tour5 chat
stroud loud: On your right: a hot dog stand. Its permit is in order. I checked it from here.
  > A su derecha: un puesto de hot dogs. Tiene el permiso en regla. Lo revisé desde aquí.
dot: They want her picture. They've stopped taking pictures of the buildings.
  > Quieren una foto de ella. Ya no les toman fotos a los edificios.
== tour6 chat
stroud loud: On your left: a door I once closed. It appears to be open. Good.
  > A su izquierda: una puerta que yo cerré. Parece que está abierta. Bien.
== rough bark any cool=8
dot loud: And on your right, that was a corner!
  > Y a su derecha, ¡eso fue una esquina!
== rough~2
dot loud: If you've lost an ice cream, look at the person in front of you!
  > ¡Si perdió su helado, mire a la persona de adelante!
== rough~3
stroud loud: That was nine degrees more than necessary.
  > Fueron nueve grados más de lo necesario.
== end story
dot: She wants the job. She's asked if there's a uniform.
  > Quiere el trabajo. Preguntó si hay uniforme.
{?her} mara: Is there?
  > ¿Hay?
{?!her} jonah: Please say there's a uniform.
  > Por favor, di que hay uniforme.
dot: There's a hat. She's wearing it. She asked for a form, so she could sign for the hat.
  > Hay un sombrero. Ya lo trae puesto. Pidió un formulario, para firmar por el sombrero.
{?her} mara: This is for you. It's your building. The deed.
  > Esto es para ti. Es tu edificio. El título.
{?!her} jonah: And this is for you! I nearly forgot. It's your building.
  > ¡Y esto es para ti! Casi se me olvida. Es tu edificio.
dot: Well, look at that. ... Is it on the left or on the right?
  > Mira nada más. ... ¿Queda a la izquierda o a la derecha?
`);
RP.Talk.write('paper-ferry', `
== open story
nell phone: Last one. Amos Teller. Runs the elevator in the Woolworth Building. Lives on Staten Island.
  > El último. Amos Teller. Maneja el elevador del edificio Woolworth. Vive en Staten Island.
{?her} mara: And he's never home?
  > ¿Y nunca está en casa?
{?!her} jonah: So he's on Staten Island?
  > ¿Entonces está en Staten Island?
nell phone: He goes for the five-thirty boat every night. He's not caught it once.
  > Todas las tardes va al barco de las cinco y media. No lo ha alcanzado ni una vez.
== word story
amos: Going down? Sorry. Habit. I can't stop. I've got a boat.
  > ¿Bajan? Perdón. La costumbre. No puedo parar. Tengo un barco.
{?her} mara: The five-thirty. I've got a car.
  > El de las cinco y media. Tengo auto.
{?!her} jonah: I heard! I'll drive you! Tonight you're catching it!
  > ¡Ya me contaron! ¡Yo lo llevo! ¡Hoy sí lo alcanza!
amos: That's what the last fellow said. Nice fellow. He missed it too.
  > Eso dijo el último. Buen muchacho. También lo perdió.
== ride1 chat
amos: Thirty-one years. I know everybody by their floor. I couldn't tell you a single name.
  > Treinta y un años. Conozco a todos por su piso. No sabría decirte un solo nombre.
== ride2 chat
{?her} mara: You could take the six o'clock.
  > Podría tomar el de las seis.
{?!her} jonah: What about the six o'clock?
  > ¿Y el de las seis?
amos: I do. Every night. But you've got to aim at something.
  > Lo tomo. Todas las noches. Pero hay que apuntarle a algo.
== see1 story
amos: Oh! That's Nineteen! Look at her, with that stroller, and all those steps. Pull over.
  > ¡Ah! ¡Es la del Diecinueve! Mírala, con esa carriola y tantos escalones. Párate.
{?her} mara: You've got a boat.
  > Tiene un barco.
{?!her} jonah: The boat, Amos!
  > ¡El barco, Amos!
amos: There's always a boat.
  > Siempre hay un barco.
== help1 story
amos: Up we go. There. ... She says thank you. She says it's my knees she worries about.
  > Arriba. Listo. ... Dice que gracias. Dice que le preocupan mis rodillas.
== pass1 chat
amos: ... No, no. You're right. We've got a boat.
  > ... No, no. Tienes razón. Tenemos un barco.
== see2 story
amos: That's Forty! He's dropped his papers. All of them. Look at that. In this wind.
  > ¡Es el del Cuarenta! Se le cayeron los papeles. Todos. Mira eso. Con este viento.
== help2 story
amos: Got them. Forty's a lawyer. He cried a little. It was mostly invoices.
  > Los junté. El del Cuarenta es abogado. Lloró un poco. Eran casi puras facturas.
== pass2 chat
amos: He'll manage. He's got long arms, Forty.
  > Se las arregla. Tiene los brazos largos, el del Cuarenta.
== hurry chat
{?her} mara: Two minutes. Hold on to something.
  > Dos minutos. Agárrese de algo.
{?!her} jonah: Two minutes! We can do two minutes!
  > ¡Dos minutos! ¡En dos minutos llegamos!
amos: You're very kind. You drive like Twenty-Six.
  > Qué amable. Manejas como el del Veintiséis.
== end story
{?both her} mara: It's five thirty-six. It's gone. I'm sorry, Amos.
  > Son las cinco y treinta y seis. Se fue. Lo siento, Amos.
{?both !her} jonah: It's five thirty-six. Oh, Amos. I'm so sorry.
  > Son las cinco y treinta y seis. Ay, Amos. Cuánto lo siento.
{?both} [wait 1]
{?both} amos: ... It's still there.
  > ... Todavía está ahí.
{?both} captain loud: Is that Amos? Nineteen rang me. And Forty. We're holding the boat! Thirty-one years you've held the door!
  > ¿Es Amos? Me llamó la del Diecinueve. Y el del Cuarenta. ¡Estamos esperando! ¡Treinta y un años lleva usted deteniendo la puerta!
{?!both} amos: Well, look at that. Five twenty-nine. I've never seen it from the front.
  > Mira nada más. Cinco y veintinueve. Nunca lo había visto de frente.
{?!both} amos: Funny. Nobody said good night to me today.
  > Qué raro. Hoy nadie me dijo buenas noches.
{?her} mara: This is yours. Your house. He'd bought the loan. Now nobody has.
  > Esto es suyo. Su casa. Él había comprado la deuda. Ahora no la tiene nadie.
{?!her} jonah: Here. It's your house. All of it. Even the bit with the porch.
  > Tenga. Es su casa. Toda. Hasta la parte del porche.
amos: I'll have to see what it looks like in daylight.
  > Voy a tener que ver cómo se ve de día.
{?both} amos: Good night, Ground Floor.
  > Buenas noches, Planta Baja.
`);
