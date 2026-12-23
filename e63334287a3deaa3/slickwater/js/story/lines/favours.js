/* Marlow's three favours (js/story/favours.js). She can't ask a Quill for anything, so she loses files on benches. How to write: the top of js/talk.js.
   {?her} is Mara, {?!her} is Jonah. Marlow never says please; she says what she isn't doing. What you tell her is up to you, and she can tell. */
RP.Talk.write('favour-stamp', `
== open story
marlow phone: I'm not calling you. I've dialed a wrong number, and I'm too tired to hang up.
  > No te estoy llamando. Marqué mal, y estoy demasiado cansada para colgar.
marlow phone: I've left a file on a bench by City Hall. Very careless. It's about a man who knows my face.
  > Dejé una carpeta en una banca junto al ayuntamiento. Qué descuido. Es sobre un hombre que conoce mi cara.
== file story
{?her} mara: "Abel Finch. Notary." Four hundred leases stamped in one afternoon. By hand.
  > «Abel Finch. Notario». Cuatrocientos contratos sellados en una tarde. A mano.
{?!her} jonah: "Abel Finch. Notary." He stamped four hundred leases in one afternoon. His poor wrist.
  > «Abel Finch. Notario». Selló cuatrocientos contratos en una tarde. Pobre muñeca.
marlow phone: He walks to the bank at this hour, with an envelope. I'd love to know what's in it. I'm not asking.
  > A esta hora camina al banco, con un sobre. Me encantaría saber qué lleva. No te lo estoy pidiendo.
== turn bark any cool=2
finch: Hello? ... Is that a shoe?
  > ¿Hola? ... ¿Eso fue un zapato?
== turn~2
finch: I know somebody's there. I'm a notary. I notice things.
  > Sé que hay alguien. Soy notario. Me fijo en las cosas.
== turn~3
finch: ... Just a mailbox. It's just a mailbox, Abel.
  > ... Es un buzón. Es solo un buzón, Abel.
== turn~4
finch: If you're from the building company, I'm out!
  > ¡Si vienen de la constructora, no estoy!
== walk1 chat
finch: "Dear City Records. My name is Abel Finch, and I'm a coward with a stamp."
  > «Estimado Registro de la Ciudad: Me llamo Abel Finch y soy un cobarde con un sello».
[wait 1]
finch: No. Too strong. "I'm a man with a stamp, who has been cowardly."
  > No. Muy fuerte. «Soy un hombre con un sello que ha sido cobarde».
== walk2 chat
finch: "Four hundred people signed on the same day, with the same pen. I thought it was a very popular pen."
  > «Cuatrocientas personas firmaron el mismo día, con la misma pluma. Pensé que era una pluma muy querida».
== walk3 chat
finch: You drop it in the slot. That's all. You've mailed things before, Abel. You mailed a ham once.
  > La echas en la ranura y ya. Has mandado cosas antes, Abel. Una vez mandaste un jamón.
== stop story
finch: I can't do it. I've walked here every day for three weeks, and I can't put it in the box.
  > No puedo. Llevo tres semanas viniendo todos los días, y no puedo echarlo al buzón.
[wait 0.8]
finch: You can come out. I've known since the corner. It's nice to have the company.
  > Ya puedes salir. Lo sé desde la esquina. Se agradece la compañía.
{?her} mara: What's in the envelope, Mr. Finch?
  > ¿Qué hay en el sobre, señor Finch?
{?!her} jonah: Hi. Sorry. What's in the envelope?
  > Hola. Perdón. ¿Qué hay en el sobre?
finch: Everything. Are you police?
  > Todo. ¿Eres policía?
? 10
- No. A lot of not police -> nope
  > No. Para nada policía
- Somebody who'd read it -> reader
  > Alguien que sí lo leería
* I can mail it for you -> mail
  > Yo te lo puedo mandar
finch: Here. Take it. Oh, that's light. I thought it would feel heavier to give away.
  > Toma. Llévatelo. Ay, qué ligero. Pensé que pesaría más regalarlo.
== nope
finch: Oh, thank goodness. I'd have confessed to things I haven't done.
  > Ay, qué alivio. Habría confesado hasta lo que no hice.
== reader
finch: Page three is very sad. Page four has a drawing. I was on hold.
  > La página tres es muy triste. La cuatro tiene un dibujo. Me tenían en espera.
== mail
finch: Would you? It's got a stamp on. It's the only honest one I've used all year.
  > ¿De verdad? Ya tiene estampilla. Es la única honesta que he usado en todo el año.
== back1 chat
{?her} mara: He signed his own name at the bottom. Twice. Then he notarized it.
  > Firmó con su nombre, abajo. Dos veces. Y luego lo certificó.
{?!her} jonah: He notarized his own confession. That's so thorough.
  > Certificó su propia confesión. Qué hombre tan cumplido.
== end story
marlow: Nice evening. I'm sitting on a bench. I'm not meeting anybody.
  > Linda noche. Estoy sentada en una banca. No estoy esperando a nadie.
{?her} mara: Somebody left an envelope.
  > Alguien dejó un sobre.
{?!her} jonah: Look at that! An envelope! On a bench!
  > ¡Mira nada más! ¡Un sobre! ¡En una banca!
marlow: Did he hand it over, or did it fall into your pocket?
  > ¿Te lo dio él, o se te cayó al bolsillo?
? 10
- He gave it to me. He's sorry -> gave
  > Me lo dio. Está arrepentido
- He was on his way to mail it -> mailing
  > Iba a mandarlo por correo
* It's just an envelope -> just
  > Es un sobre y ya
marlow: There's a tip line, for the public. It pays six hundred dollars. You're the public, tonight.
  > Hay una línea de denuncias, para el público. Paga seiscientos dólares. Esta noche, tú eres el público.
== gave
[do told]
marlow: Then he'll be a witness, and not a suspect. That's four years of his life you just gave back.
  > Entonces será testigo, y no sospechoso. Acabas de devolverle cuatro años de vida.
== mailing
[do told]
marlow: Three weeks, I watched him at that mailbox. I was rooting for him.
  > Tres semanas lo vi frente a ese buzón. Yo le iba a él.
== just
marlow: It is. And you're just somebody on a bench. You're worse at this than your sister.
  > Claro. Y tú eres alguien en una banca, nada más. Se te da peor que a tu familia.
`);

RP.Talk.write('favour-tow', `
== open story
marlow phone: Hypothetically. A detective parks badly, one time, and her car is towed.
  > Un caso hipotético. Una detective se estaciona mal, una vez, y se llevan su carro.
marlow phone: She can't report it. She'd be the one taking the report. And there's a file on the seat.
  > No puede denunciarlo. La denuncia la tomaría ella. Y hay una carpeta en el asiento.
{?her} mara: How many tickets?
  > ¿Cuántas multas?
{?!her} jonah: One time?
  > ¿Una vez?
marlow phone: ... Eleven. It's a gray sedan. It smells of coffee. I was never on this line.
  > ... Once. Es un sedán gris. Huele a café. Yo nunca estuve en esta línea.
== pete story
pete: Oh! Hi! It's you! You're the ones who took the green one!
  > ¡Ah! ¡Hola! ¡Eres tú! ¡Ustedes se llevaron el verde!
pete: They moved me to days after that. It's great. I see the sun.
  > Después de eso me pasaron al turno de día. Es buenísimo. Veo el sol.
? 12
- I'd like to steal the gray one -> honest
  > Quisiera robarme el gris
- I've come for my car -> mine
  > Vengo por mi carro
* What gray car? -> what
  > ¿Cuál carro gris?
== honest
pete: Okay! Is there a form? There should be a form. Hang on. "Reason for... removal."
  > ¡Bueno! ¿Hay formulario? Debería haber. A ver. «Motivo del... retiro».
{?her} mara: "Personal."
  > «Personal».
{?!her} jonah: Put "it was time."
  > Pon «ya era hora».
pete: That's really good. I'll get the gate. I won't look. I'm looking a little. Okay, go.
  > Muy bueno. Yo abro. No voy a mirar. Estoy mirando un poquito. Bueno, ya, ve.
[do nice]
== mine
pete: Oh, great! What's the name?
  > ¡Ah, qué bien! ¿A nombre de quién?
{?her} mara: Marlow.
  > Marlow.
{?!her} jonah: Mar... low? Marlow. I'm Marlow.
  > Mar... ¿low? Marlow. Yo soy Marlow.
pete: There's eleven tickets on it, Ms. Marlow. I have to ring the bell for those. It's a rule. Sorry!
  > Tiene once multas, señora Marlow. Tengo que tocar la campana. Es la regla. ¡Perdón!
[do bell]
== what
pete: The gray one! Behind me! With the coffee cups! ... Why are you looking at it like that?
  > ¡El gris! ¡Atrás de mí! ¡El de los vasos de café! ... ¿Por qué lo miras así?
pete: Oh. OH. Okay. I'll count to ten, and then I've got to ring the bell.
  > Ah. AH. Bueno. Cuento hasta diez, y luego tengo que tocar la campana.
[do bell]
== inside chat
{?her} mara: Nineteen coffee cups. A blanket. One shoe. She lives in here.
  > Diecinueve vasos de café. Una cobija. Un zapato. Aquí vive.
{?!her} jonah: There's a blanket. And a toothbrush. Aw. She lives in this car.
  > Hay una cobija. Y un cepillo de dientes. Ay. Vive en este carro.
== seat story
{?her} mara: The file's on the seat. It doesn't say Hale. It says Quill.
  > La carpeta está en el asiento. No dice Hale. Dice Quill.
{?!her} jonah: The file's here. It doesn't say Hale on it. It says... it's us. It says Quill.
  > Aquí está la carpeta. No dice Hale. Dice... somos nosotros. Dice Quill.
? 12
- Read it -> read
  > Leerla
* Leave it closed -> closed
  > Dejarla cerrada
== read
[do read]
{?her} mara: "M. Quill. Knows who was driving. Won't say. I'd want her on my side of a table."
  > «M. Quill. Sabe quién manejaba. No lo dice. La querría de mi lado de la mesa».
{?!her} jonah: "J. Quill. Was driving. Everybody knows. I think he'd like to be asked."
  > «J. Quill. Manejaba él. Todos lo saben. Creo que quisiera que se lo preguntaran».
[wait 1.5]
{?her} mara: ... She has very neat handwriting.
  > ... Tiene muy bonita letra.
{?!her} jonah: ... Huh.
  > ... Mira nada más.
== closed
{?her} mara: If she wanted me to read it, she'd have left it on a bench.
  > Si quisiera que la leyera, la habría dejado en una banca.
{?!her} jonah: Nope. Not looking. I'm looking at the road. It's a great road.
  > No. No la miro. Miro la calle. Qué buena calle.
== tail1 chat
{?her} mara: The brakes squeak. The radio's stuck on the weather. This car's a cry for help.
  > Rechinan los frenos. El radio solo da el clima. Este carro pide ayuda.
{?!her} jonah: The radio only gets the weather! She knows every weather!
  > ¡El radio solo da el clima! ¡Se sabe todos los climas!
== tail2 chat
marlow phone: Hypothetically, how does it sound? In second gear?
  > Hipotéticamente, ¿cómo suena? ¿En segunda?
{?her} mara: Like a cat in a mailbox.
  > Como un gato en un buzón.
{?!her} jonah: Like it's sad, but it's still going.
  > Como que está triste, pero sigue.
marlow phone: ... Good. Then it's fine.
  > ... Bien. Entonces está perfecto.
== end story
marlow: That's a coincidence. I've got one just like it.
  > Qué coincidencia. Yo tengo uno igualito.
{?her} mara: You should get the brakes done.
  > Deberías arreglar los frenos.
{?!her} jonah: I threw out the cups. Not the one with the pen in it. That looked important.
  > Tiré los vasos. El de la pluma no. Se veía importante.
marlow: There was a file on the seat.
  > Había una carpeta en el asiento.
? 10
- I read it -> did
  > La leí
* It's still closed -> didnt
  > Sigue cerrada
marlow: The tip line's open. It seems somebody has found a stolen car. Seven hundred dollars.
  > La línea de denuncias está abierta. Parece que alguien encontró un carro robado. Setecientos dólares.
== did
{?read} [do told]
{?read} marlow: I know. I'd have read mine. ... I meant it as a compliment.
  > Ya sé. Yo habría leído la mía. ... Era un cumplido.
{?!read} marlow: No, you didn't. There's a hair across the flap. Why would you tell me that you did?
  > No la leíste. Hay un cabello en la solapa. ¿Por qué me dices que sí?
== didnt
{?!read} [do told]
{?!read} marlow: ... So it is. You're a strange family.
  > ... Pues sí. Qué familia tan rara.
{?read} marlow: There was a hair across the flap. There isn't now. It's all right. It's a nice change to be lied to politely.
  > Había un cabello en la solapa. Ya no está. No pasa nada. Es lindo que te mientan con educación.
`);

RP.Talk.write('favour-door', `
== open story
marlow phone: I'm talking to my plant. A man called Cyril opened the door at one of Hale's buildings for forty-one years.
  > Estoy hablando con mi planta. Un señor llamado Cyril abrió la puerta en un edificio de Hale por cuarenta y un años.
marlow phone: He'll talk to me. But there's a gray van on his street. If it follows a police car, he stops talking.
  > Él hablaría conmigo. Pero hay una camioneta gris en su calle. Si ve una patrulla, él ya no habla.
marlow phone: He's seventy-eight. He's got a bad heart and beautiful manners. That's all, plant.
  > Tiene setenta y ocho. Mal del corazón y unos modales preciosos. Eso es todo, planta.
== word story
cyril: Good evening. You'll be the car.
  > Buenas noches. Tú has de ser el auto.
{?her} mara: I'll get the door, sir.
  > Yo le abro, señor.
{?!her} jonah: Here, let me get the door.
  > Permítame, yo le abro.
cyril: ... Do you know, nobody ever has.
  > ... ¿Sabes? Nadie lo había hecho nunca.
== ride1 chat
cyril: Is somebody following us? It doesn't matter. I only ask to make conversation.
  > ¿Alguien nos sigue? No importa. Pregunto por platicar.
{?her} mara: No, sir. It's the scenic route.
  > No, señor. Es la ruta bonita.
{?!her} jonah: No! No. It's just a really popular road.
  > ¡No! No. Es que esta calle es muy popular.
== ride2 chat
cyril: Forty-one years. I said "good morning" two hundred thousand times. I meant it about half.
  > Cuarenta y un años. Dije «buenos días» doscientas mil veces. La mitad, de corazón.
[wait 1]
cyril: Then one Monday there was a new lock, and forty families were standing on my carpet.
  > Y un lunes había otra cerradura, y cuarenta familias paradas en mi alfombra.
== ride3 chat
cyril: I had a list. Everyone's name, and what floor. So I could greet them. He told me to throw it away.
  > Yo tenía una lista. El nombre de todos, y su piso. Para saludarlos. Él me dijo que la tirara.
{?her} mara: And did you?
  > ¿Y la tiró?
{?!her} jonah: You kept it. Please say you kept it.
  > La guardó. Dígame que la guardó.
cyril: It's in my hat.
  > La traigo en el sombrero.
== rough bark any cool=14
cyril: Oh! Oh, my. No, no. I'm quite all right.
  > ¡Ay! Ay, caray. No, no. Estoy bien.
== rough~2
cyril: The elevator used to do that. In 1978.
  > El elevador hacía eso. En 1978.
== shake chat
{?her} mara: And there they go.
  > Y ahí se van.
{?!her} jonah: Bye, van. Bye.
  > Adiós, camioneta. Adiós.
== again bark any cool=5
cyril: There's a gray van behind us. I mention it only in passing.
  > Hay una camioneta gris atrás. Lo menciono de pasada.
== shake2 chat
cyril: Did we lose them? I didn't want to say. You were trying so hard.
  > ¿Los perdimos? No quise decir nada. Le ponías tantas ganas.
{?her} mara: How long have you known?
  > ¿Desde cuándo lo sabe?
{?!her} jonah: You knew?
  > ¿Usted sabía?
cyril: Forty-one years at a door. You learn who's coming, and who's waiting.
  > Cuarenta y un años en una puerta. Uno aprende quién llega y quién está esperando.
== end story
marlow: Mr. Cyril. Good evening. I'll get the door.
  > Señor Cyril. Buenas noches. Yo le abro.
cyril: Twice in one night. I'll have to sit down.
  > Dos veces en una noche. Me voy a tener que sentar.
[wait 0.6]
marlow: And you'd be the driver. What did he tell you?
  > Y tú serías quien maneja. ¿Qué te contó?
? 12
- There's a list, in his hat -> hat
  > Hay una lista, en su sombrero
- That's for him to tell you -> his
  > Eso le toca contarlo a él
* Nothing. We talked about doors -> doors
  > Nada. Hablamos de puertas
marlow: The tip line pays eight hundred for a safe witness. Go home. I was never on this bench.
  > La línea paga ochocientos por un testigo a salvo. Vete a casa. Yo nunca estuve en esta banca.
== hat
[do told]
cyril: Forty families, Detective. With their floors. I'd like to say good morning to them again.
  > Cuarenta familias, detective. Con su piso. Quisiera volver a darles los buenos días.
== his
[do told]
marlow: ... That's the right answer. I'd have given it a B if you'd told me.
  > ... Esa es la respuesta correcta. Si me lo decías, te ponía siete.
== doors
marlow: You talked about doors for ten minutes. With a doorman. That, I believe.
  > Hablaron de puertas diez minutos. Con un portero. Eso sí te lo creo.
`);
