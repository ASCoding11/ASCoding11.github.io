/* Cab fares and Nell's deliveries (js/story/errands.js). Three scenes each: <id> they get in (or Nell hands it over), <id>-m on the way, <id>-z there, when it
   went well. The shared ones for when it didn't are at the end. A fare has one wish and one story; a delivery has one odd thing. How to write: the top of js/talk.js. */
RP.Talk.write('errands', `
== f-duck chat
fare: Quickly, please. I've left a duck in the bath.
  > Rápido, por favor. Dejé un pato en la tina.
== f-duck-m chat
fare: It's a real duck. People always ask.
  > Es un pato de verdad. Siempre preguntan.
fare: He turns the tap on. He's never once turned it off.
  > Él abre la llave. Nunca, ni una vez, la ha cerrado.
== f-duck-z chat
fare: No water under the door! You're a hero. He'll never know.
  > ¡No sale agua por debajo de la puerta! Eres un héroe. Él nunca lo sabrá.

== f-soup chat
fare: Gently, please. This is a full bowl of soup and I have no lid.
  > Con cuidado, por favor. Traigo un plato lleno de sopa y sin tapa.
== f-soup-m chat
fare: It's for my sister. We haven't spoken since March. It was about soup.
  > Es para mi hermana. No nos hablamos desde marzo. Fue por una sopa.
== f-soup-z chat
fare: Not a drop. If she shuts the door I'm eating it in your cab.
  > Ni una gota. Si me cierra la puerta, me la como en tu taxi.

== f-late chat
fare: I'm getting married in ten minutes. Not to rush you.
  > Me caso en diez minutos. No es por presionar.
== f-late-m chat
fare: I said I'd never be late for anything important. She laughed for a whole minute.
  > Le prometí que nunca llegaría tarde a algo importante. Se rio un minuto entero.
== f-late-z chat
fare: On time! She's going to think it's somebody else!
  > ¡A tiempo! ¡Va a pensar que soy otro!

== f-cello chat
fare: Mind the bumps. The cello's older than the country.
  > Cuidado con los baches. El chelo es más viejo que el país.
== f-cello-m chat
fare: I don't play it. I only carry it. The player takes the bus.
  > Yo no lo toco. Solo lo cargo. El músico se va en autobús.
== f-cello-z chat
fare: Not a scratch. He'll say it's out of tune. He says that to everyone.
  > Ni un rasguño. Va a decir que está desafinado. Se lo dice a todos.

== f-spy chat
fare: Follow that car.
  > Siga a ese carro.
[wait 1.4]
fare: No, sorry. I've always wanted to say it. Just take me home, but fast.
  > No, perdón. Siempre quise decirlo. Lléveme a mi casa, pero rápido.
== f-spy-m chat
fare: Could you look in the mirror a little? As if we're being followed?
  > ¿Podría mirar un poco el espejo? ¿Como si nos siguieran?
== f-spy-z chat
fare: We lost them. Whoever they were. Best Tuesday of my life.
  > Los perdimos. Sean quienes sean. El mejor martes de mi vida.

== f-nap chat
fare: Wake me when we're there. I haven't slept since we had the twins.
  > Despiérteme al llegar. No duermo desde que nacieron los gemelos.
== f-nap-m chat
fare: No... you put the horse back... it's your turn...
  > No... tú guarda el caballo... te toca a ti...
== f-nap-z chat
fare: Are we there? I dreamed I was asleep. It was wonderful.
  > ¿Ya llegamos? Soñé que dormía. Fue maravilloso.

== f-plant chat
fare: Both of us, please. The tree's with me. He doesn't like corners.
  > Los dos, por favor. El árbol viene conmigo. No le gustan las curvas.
== f-plant-m chat
fare: He's called Gerald. He was going to be thrown out. So was I, in a way.
  > Se llama Gerardo. Lo iban a tirar. A mí también, en cierto modo.
== f-plant-z chat
fare: Look, Gerald. A window.
  > Mira, Gerardo. Una ventana.

== f-exam chat
fare: My exam's started. Drive like you've never passed one.
  > Ya empezó mi examen. Maneja como si nunca hubieras pasado uno.
== f-exam-m chat
fare: What's the capital of Australia? Don't tell me. No, tell me. No!
  > ¿Cuál es la capital de Australia? No me digas. No, dime. ¡No!
== f-exam-z chat
fare: Four minutes left! I only know four minutes' worth!
  > ¡Quedan cuatro minutos! ¡Solo sé lo que cabe en cuatro minutos!

== f-hiccup chat
fare: I've had hiccups — hic — for nine days. The doctor said, take a fast cab.
  > Llevo nueve días — hip — con hipo. El doctor dijo: toma un taxi rápido.
== f-hiccup-m chat
fare: Nothing yet. — Hic. — Could you take a corner as if you hate it?
  > Todavía nada. — Hip. — ¿Podrías tomar una curva como si la odiaras?
== f-hiccup-z chat
fare: They've gone. They've GONE. ... It's very quiet, isn't it?
  > Se me quitó. ¡Se me QUITÓ! ... Qué silencio, ¿no?

== f-eggs chat
fare: Four dozen eggs, one omelette contest. Please don't start it in here.
  > Cuatro docenas de huevos, un concurso de omelettes. No lo empecemos aquí, por favor.
== f-eggs-m chat
fare: Last year I came second. To a man with a hat. It was the hat.
  > El año pasado quedé en segundo. Me ganó uno con gorro. Fue por el gorro.
== f-eggs-z chat
fare: Forty-eight! All forty-eight! And this year, look: I've got a hat.
  > ¡Cuarenta y ocho! ¡Los cuarenta y ocho! Y este año, mira: traigo gorro.

== f-lost chat
fare: I've lived here for thirty years and I don't know where I am. Don't tell anyone.
  > Llevo treinta años aquí y no sé dónde estoy. No se lo digas a nadie.
== f-lost-m chat
fare: I told a tourist the way this morning. They seemed so happy. They'll be in the sea.
  > Hoy en la mañana le di indicaciones a un turista. Se veía contento. Ya debe estar en el mar.
== f-lost-z chat
fare: Oh, it's HERE! I've been walking around it since Sunday.
  > ¡Ah, es AQUÍ! Llevo dándole vueltas desde el domingo.

== f-hale chat
fare: Smoothly, please. I have eleven letters to hand out and none of them is nice.
  > Con suavidad, por favor. Tengo que entregar once cartas y ninguna es buena.
== f-hale-m chat
fare: Rent. I only carry them. That's what I tell my mother.
  > Son de la renta. Yo solo las llevo. Eso le digo a mi mamá.
== f-hale-z chat
fare: You know what? Take me around the block. I think I might lose these.
  > ¿Sabes qué? Dale la vuelta a la cuadra. Creo que se me van a perder.

== d-soup chat
nell: Soup. It's hot now. Keep it that way.
  > Sopa. Ahora está caliente. Que siga así.
== d-soup-m chat
nell phone: He's called twice. He says his spoon's getting cold.
  > Ya llamó dos veces. Dice que se le está enfriando la cuchara.
== d-soup-z chat
buyer: Still steaming! Tell Nell I'm sorry about what I said about the bread.
  > ¡Todavía echa humo! Dile a Nell que perdón por lo que dije del pan.

== d-lobster chat
nell: This is Kevin. He's a lobster, he's alive, and he's retiring. Don't shake him.
  > Este es Kevin. Es una langosta, está vivo y se jubila. No lo sacudas.
== d-lobster-m chat
nell phone: Is he all right? Hum something. He likes a tune.
  > ¿Está bien? Tararéale algo. Le gusta la música.
== d-lobster-z chat
buyer: Kevin! Oh, he's lovely. He's got a tank with a castle. I've only got a sofa.
  > ¡Kevin! Ay, qué lindo. Tiene pecera con castillo. Yo nomás tengo un sofá.

== d-wasps chat
nell: It's a wasp nest. For a school. It's asleep. I'd keep it asleep.
  > Es un nido de avispas. Para una escuela. Está dormido. Yo lo dejaría dormido.
== d-wasps-m chat
nell phone: If it hums, slow down. If it stops humming, I'd get out.
  > Si zumba, ve más despacio. Si deja de zumbar, yo me bajaba.
== d-wasps-z chat
buyer: Perfect. The children are thrilled. I'm going to stand over there.
  > Perfecto. Los niños están felices. Yo me voy a parar por allá.

== d-cake chat
nell: Birthday cake. The candles are lit. Don't ask, she wants it lit.
  > Pastel de cumpleaños. Las velas van prendidas. No preguntes, ella las quiere prendidas.
== d-cake-m chat
nell phone: There's ninety-one of them. Drive fast, it's mostly candle.
  > Son noventa y una. Apúrate, que ya es casi pura vela.
== d-cake-z chat
buyer: Mom! It's here! Mom, stand back! Mom, blow!
  > ¡Mamá! ¡Ya llegó! ¡Mamá, hazte para atrás! ¡Mamá, sopla!

== d-teeth chat
nell: Mr Pavone left his teeth in the pie. He's giving a speech.
  > El señor Pavone dejó los dientes en el pay. Y va a dar un discurso.
== d-teeth-m chat
nell phone: He's started. It sounds like a man in a drain. Hurry.
  > Ya empezó. Suena como un señor en una coladera. Apúrate.
== d-teeth-z chat
buyer: Fank you. ... Thank you. As I was saying, everybody.
  > Grafias. ... Gracias. Como les iba diciendo a todos.

== d-ice chat
nell: It's a swan made of ice. It was a swan. Get it there while it's still a duck.
  > Es un cisne de hielo. Era un cisne. Llévalo mientras todavía sea un pato.
== d-ice-m chat
nell phone: What is it now? ... A pigeon's fine. They'll say it's modern.
  > ¿Ahora qué parece? ... Una paloma está bien. Dirán que es arte moderno.
== d-ice-z chat
buyer: What a beautiful... what a beautiful bird.
  > Qué hermosa... qué hermosa ave.

== d-glass chat
nell: Forty glasses for a wedding. They want thirty-nine back, so you've got one spare.
  > Cuarenta copas para una boda. Tienen que devolver treinta y nueve, así que te sobra una.
== d-glass-m chat
nell phone: I can hear them. I'm on the phone and I can hear them.
  > Las oigo. Estoy al teléfono y las oigo.
== d-glass-z chat
buyer: Forty! We only expected thirty-one. We know how Nell drives.
  > ¡Cuarenta! Esperábamos treinta y una. Ya sabemos cómo maneja Nell.

== d-note chat
nell: Just this envelope. And run. It says yes.
  > Nomás este sobre. Y corre. Adentro dice que sí.
== d-note-m chat
nell phone: He asked her on Monday. She's been thinking. He's been sitting on a step.
  > Él le preguntó el lunes. Ella lo ha estado pensando. Él lleva sentado en un escalón.
== d-note-z chat
buyer: Is it...? It's a yes. IT'S A YES! Sorry. Do you want a sandwich? It's a yes!
  > ¿Es...? Es un sí. ¡ES UN SÍ! Perdón. ¿Quieres un sándwich? ¡Es un sí!

== rough chat cool=9
fare: Was that a road? Was any of that a road?
  > ¿Eso era una calle? ¿Algo de eso era una calle?
== rough~2
fare: Ow. I'm taking that off the tip.
  > Ay. Eso te lo descuento de la propina.
== rough~3
fare: I've still got one good knee. I'd like to keep it.
  > Todavía me queda una rodilla buena. Quisiera conservarla.

== badfare chat
fare: Well. We're here. Most of us.
  > Bueno. Ya llegamos. Casi enteros.
== badfare~2
fare: Thank you. I'll be walking from now on. Everywhere.
  > Gracias. De ahora en adelante voy a caminar. A todas partes.
== baddrop chat
buyer: Is it supposed to look like that?
  > ¿Se supone que debe verse así?
== baddrop~2
buyer: Oh. Well. It's the thought, isn't it. Was there a thought?
  > Ah. Bueno. La intención es lo que cuenta. ¿Hubo intención?
== gone chat
fare: I'll get out here. No, no. Here is fine. It's fine!
  > Aquí me bajo. No, no. Aquí está bien. ¡Está bien!
`);
