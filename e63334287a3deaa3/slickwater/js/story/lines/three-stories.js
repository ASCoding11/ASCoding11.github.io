/*
 * 13. Three Stories: somebody told Bastion. Mara gives three friends three addresses. How to write: the top of js/talk.js.
 * It is always Odell; the player finds it out. Jonah says nothing in 'garage', and that is on purpose: don't give him a line.
 * Flags: toldA toldB toldC (an address already given away) · A Tompkins Square, B the Seaport, C Little Italy.
 */
RP.Talk.write('three-stories', `
== open story
! Somebody told Bastion about the bank. Only six people knew.
  > Alguien le contó a Bastion lo del banco. Solo lo sabían seis personas.
! Mara gives each of them a different address. Where Bastion turns up shows who it was.
  > Mara le da a cada uno una dirección distinta. Donde aparezca Bastion, se sabrá quién fue.
mara: Six people knew. Two of them are us. One's Fenn.
  > Lo sabían seis personas. Dos somos nosotros. Una es Fenn.
fenn radio: I don't talk to people. This is already a lot.
  > Yo no hablo con la gente. Esto ya es mucho.
jonah: It's not Nell.
  > No es Nell.
mara: I know.
  > Ya sé.
jonah: It's not Dov. He'd have fainted.
  > No es Dov. Se habría desmayado.
mara: I know.
  > Ya sé.
jonah: So it's nobody! Good. Breakfast.
  > ¡Entonces no es nadie! Qué bien. A desayunar.
[wait 1.2]
mara: I'm giving each of them a different address. Then we see which one Bastion turn up at.
  > Le voy a dar a cada quien una dirección distinta. Luego vemos a cuál llega Bastion.
jonah: That's horrible.
  > Eso es horrible.
mara: Yes.
  > Sí.

# --- three conversations. Same lie, three people
== dov1 story
mara: There's a meeting tonight, Dov. Somebody's selling plans of the tower.
  > Hay una reunión esta noche, Dov. Alguien vende los planos de la torre.
dov: Don't tell me where. I'm a terrible person to tell.
  > No me digas dónde. Soy la peor persona para decirle algo.
? 0
{?!toldA} - Tompkins Square -> dovA
  > Tompkins Square
{?!toldB} - The Seaport -> dovB
  > El Seaport
{?!toldC} - Little Italy -> dovC
  > Little Italy
dov: Well, now I've gone clammy. Is that suspicious? That's suspicious.
  > Pues ya me sudan las manos. ¿Eso es sospechoso? Eso es sospechoso.
? 10
- You're always clammy, Dov -> dovkind
  > Siempre te sudan, Dov
- Why? Have you done something? -> dovsharp
  > ¿Por qué? ¿Hiciste algo?
* Drink your tea -> dovtea
  > Tómate tu té
== dovA
[do tell dov-A]
== dovB
[do tell dov-B]
== dovC
[do tell dov-C]
== dovkind
dov: That's the nicest thing anyone's said about it.
  > Es lo más lindo que me han dicho al respecto.
== dovsharp
[do sharp]
dov: I took a stapler! In two thousand and nine! I've been waiting for someone to ask!
  > ¡Me llevé una engrapadora! ¡En dos mil nueve! ¡Llevo años esperando que alguien pregunte!
== dovtea
dov: It's soup.
  > Es sopa.

== nell1 story
nell: Eggs. Sit.
  > Huevos. Siéntate.
mara: There's a meeting tonight. Somebody's selling plans of the tower.
  > Hay una reunión esta noche. Alguien vende los planos de la torre.
nell: Mm-hm. Where?
  > Ajá. ¿Dónde?
? 0
{?!toldA} - Tompkins Square -> nellA
  > Tompkins Square
{?!toldB} - The Seaport -> nellB
  > El Seaport
{?!toldC} - Little Italy -> nellC
  > Little Italy
[wait 1.4]
nell: You're asking me THAT? In MY diner?
  > ¿ESO me preguntas? ¿En MI cafetería?
mara: I didn't ask anything.
  > No pregunté nada.
nell: No. You told me. Very carefully.
  > No. Me lo contaste. Con mucho cuidado.
? 10
- I'm sorry, Nell -> nellsorry
  > Perdón, Nell
- I have to be sure of everyone -> nellsharp
  > Tengo que estar segura de todos
* Eat the eggs -> nelleggs
  > Comerse los huevos
== nellA
[do tell nell-A]
== nellB
[do tell nell-B]
== nellC
[do tell nell-C]
== nellsorry
nell: Don't be sorry. Be right. And finish those.
  > No pidas perdón. Ten razón. Y acábate eso.
== nellsharp
[do sharp]
nell: Then be sure. ... Eggs, four dollars.
  > Pues asegúrate. ... Huevos, cuatro dólares.
== nelleggs
nell: That's better. You think worse when you're empty.
  > Eso. Con el estómago vacío piensas peor.

== odell1 story
mara: There's a meeting tonight, Odell. Somebody's selling plans of the tower.
  > Hay una reunión esta noche, Odell. Alguien vende los planos de la torre.
odell: Where?
  > ¿Dónde?
? 0
{?!toldA} - Tompkins Square -> odellA
  > Tompkins Square
{?!toldB} - The Seaport -> odellB
  > El Seaport
{?!toldC} - Little Italy -> odellC
  > Little Italy
odell: Right.
  > Bueno.
[wait 1.8]
? 10
- Are you all right? -> odellfine
  > ¿Estás bien?
- You haven't complained about anything -> odellsharp
  > No te has quejado de nada
* Goodnight, Odell -> odellnight
  > Buenas noches, Odell
== odellA
[do tell odell-A]
== odellB
[do tell odell-B]
== odellC
[do tell odell-C]
== odellfine
odell: Knees.
  > Las rodillas.
== odellsharp
[do sharp]
odell: ... Coffee's cold. There you are.
  > ... El café está frío. Ahí tienes.
== odellnight
odell: Goodnight, kid.
  > Buenas noches, hija.

# --- the cameras. Bastion park properly; nobody else in New York does
== watch story
fenn radio: I've got a street camera on each. It's not good television.
  > Tengo una cámara en cada calle. No es buena televisión.
mara: What are we looking for?
  > ¿Qué buscamos?
fenn radio: Bastion do everything by the form. Think how a form would park.
  > Bastion hace todo según el formato. Piensa cómo se estacionaría un formato.
== placeA chat
fenn radio: Tompkins Square.
  > Tompkins Square.
== placeB chat
fenn radio: The Seaport.
  > El Seaport.
== placeC chat
fenn radio: Little Italy.
  > Little Italy.
== cam1 story
fenn radio: Gray van. White stripe. Two men in it. He's stopped on a fire hydrant.
  > Camioneta gris. Raya blanca. Dos hombres. Se paró frente a un hidrante.
? 9
- That's them -> wrong1
  > Son ellos
* Not them -> next1
  > No son ellos
== wrong1
[do wrong]
fenn radio: They're delivering a sofa. Badly.
  > Están entregando un sofá. Muy mal.
== next1
fenn radio: Agreed. Bastion wouldn't dream of it.
  > De acuerdo. Bastion ni en sueños.
== cam2 story
fenn radio: Gray van. Four men, all in black. They've got... a cello.
  > Camioneta gris. Cuatro hombres, todos de negro. Traen... un violonchelo.
? 9
- That's them -> wrong2
  > Son ellos
* Not them -> next2
  > No son ellos
== wrong2
[do wrong]
fenn radio: They've started playing. It's pretty good.
  > Empezaron a tocar. No lo hacen mal.
== next2
fenn radio: It could be a big gun in a cello case. No. It's a cello.
  > Podría ser un arma en un estuche. No. Es un violonchelo.
== cam3 story
fenn radio: Gray van, white stripe. He's parked across two spaces and he's gone for a coffee.
  > Camioneta gris, raya blanca. Se estacionó en dos lugares y se fue por un café.
? 9
- That's them -> wrong3
  > Son ellos
* Not them -> next3
  > No son ellos
== wrong3
[do wrong]
fenn radio: He's a plumber. He's crying. I'm going to look away.
  > Es plomero. Está llorando. Voy a mirar para otro lado.
== next3
fenn radio: No. He's a plumber. You can tell by the sadness.
  > No. Es plomero. Se nota por la tristeza.
== cam4 story
fenn radio: Gray van. He's parking. He's got out to look. He's got back in. He's straightened it.
  > Camioneta gris. Se está estacionando. Se bajó a ver. Se volvió a subir. La enderezó.
? 9
- That's them -> right4
  > Son ellos
* Not them -> slow4
  > No son ellos
== right4
[wait 1]
fenn radio: Yes. That's them.
  > Sí. Son ellos.
== slow4
[do wrong]
fenn radio: Mara. He's measuring the curb.
  > Mara. Está midiendo la banqueta.
== known story
[wait 1.4]
jonah: Whose address was that?
  > ¿De quién era esa dirección?
[wait 2]
mara: I need to see it.
  > Necesito verlo.

== drive1 chat
jonah phone: You could've got them mixed up. The addresses.
  > A lo mejor confundiste las direcciones.
mara: I didn't.
  > No.
jonah phone: You could've, though.
  > Pero a lo mejor sí.

== drive2 chat
mara: Who taught you to drive?
  > ¿Quién te enseñó a manejar?
jonah phone: Odell.
  > Odell.
mara: Who picked you up from school?
  > ¿Quién te recogía de la escuela?
jonah phone: ... Odell. In the tow truck.
  > ... Odell. En la grúa.
== drive3 chat
jonah phone: What if you just didn't look?
  > ¿Y si mejor no miras?
[wait 1.2]
mara: Then I'd know anyway. And he'd know I knew.
  > Lo sabría de todos modos. Y él sabría que lo sé.
== drive4 chat
fenn radio: They're still there. They've put out cones.
  > Siguen ahí. Pusieron conos.
== drive5 chat
fenn radio: You didn't give me an address.
  > A mí no me diste ninguna dirección.
mara: You don't talk to people, Fenn.
  > Tú no hablas con la gente, Fenn.
[wait 1]
fenn radio: I was still a little hurt.
  > Igual me dolió un poquito.

# --- the captain, waiting for a meeting that was never going to happen
== waiting chat
captain: Any sign? The meeting was at nine.
  > ¿Nada? La reunión era a las nueve.
guard: Maybe they're late.
  > A lo mejor vienen tarde.
captain: Then I'll have to redo the form.
  > Entonces tendré que rehacer el formato.
== wait2 chat
captain: Has the office called?
  > ¿Llamaron de la oficina?
guard: You've got the phone, sir.
  > El teléfono lo tiene usted, señor.
captain: I know I've got the phone. It's in my back pocket. I can't feel it there.
  > Ya sé que lo tengo yo. Está en mi bolsillo de atrás. Ahí no lo siento.
== wait3 chat
guard: What do burglars look like, sir?
  > ¿Cómo son los ladrones, señor?
captain: You can't see any, can you?
  > No ve ninguno, ¿verdad?
guard: No, sir.
  > No, señor.
captain: Like that.
  > Pues así.

== talk1 story
captain: This street's closed, ma'am.
  > Esta calle está cerrada, señora.
? 9
- I'm your relief -> relief
  > Soy su relevo
- I'm from Forms -> forms
  > Vengo de Formatos
* I live here -> live
  > Aquí vivo
== relief
captain: Nobody told me about a relief.
  > Nadie me avisó de ningún relevo.
[go talk2]
== forms
captain: ... From FORMS?
  > ... ¿De FORMATOS?
[go talk2]
== live
[do blown]
captain: No you don't. I've got a list.
  > No es cierto. Tengo una lista.
== talk2 story
? 9
- Nobody told you. That's what my report's about -> goodreport
  > Nadie le avisó. De eso trata mi informe
- Ring Stroud, then -> goodring
  > Pues llame a Stroud
* Is that a cello? -> badcello
  > ¿Eso es un violonchelo?
== goodreport
captain: Oh no.
  > Ay, no.
mara: Phone, please. For the report.
  > El teléfono, por favor. Para el informe.
[do phone]
captain: Will it say I was polite?
  > ¿Va a decir que fui amable?
== goodring
captain: I will.
  > Eso voy a hacer.
mara: Not on that. That's the one we're worried about. Give it here.
  > Con ese no. Ese es el que nos preocupa. Démelo.
[do phone]
captain: ... Worried how?
  > ... ¿Preocupa cómo?
== badcello
[do blown]
captain: Where? ... Hey. HEY!
  > ¿Dónde? ... Oiga. ¡OIGA!

== calls story
mara: It's one number. The same one, over and over.
  > Es un solo número. El mismo, una y otra vez.
jonah phone: Whose?
  > ¿De quién?
mara: Fridays. Nine o'clock. It goes back four months.
  > Los viernes. A las nueve. Desde hace cuatro meses.
[wait 1.6]
mara: It's the garage, Jonah.
  > Es el garaje, Jonah.
[wait 1.2]
jonah phone: Lots of people use that phone.
  > Mucha gente usa ese teléfono.
mara: Jonah.
  > Jonah.
jonah phone: There's a man who comes in about the drains.
  > Hay un señor que viene por lo del drenaje.
mara: Jonah.
  > Jonah.

# --- the garage. Slow. Nobody is funny on purpose
== garage story
! It was Odell. Hale bought the debt on his garage, and he had to tell them things for four months.
  > Fue Odell. Hale compró la deuda del taller, y él tuvo que contarles cosas durante cuatro meses.
! He told them about the bank too.
  > También les contó lo del banco.
odell: You've come about the phone.
  > Vienes por lo del teléfono.
[wait 2]
odell: They bought the note on this place. The whole debt.
  > Compraron la deuda del garaje. Completa.
[wait 0.8]
odell: Four months I've been telling them small things. I thought, small things.
  > Llevo cuatro meses contándoles cosas chicas. Pensé: son cosas chicas.
mara: The bank wasn't small.
  > Lo del banco no era chico.
odell: No.
  > No.
[wait 2]
odell: I told them the bank. And then I sat in here and I listened to it on the radio.
  > Les conté lo del banco. Y luego me senté aquí a escucharlo por el radio.
? 0
- Sit down -> sit
  > Sentarse
- Walk out -> walk
  > Irse
- What did you tell them about the tower? -> tower
  > ¿Qué les contaste de la torre?
== sit
[do sit]
[wait 3]
mara: This seat's freezing.
  > Este asiento está helado.
odell: It's always been freezing. I keep meaning to do something about it.
  > Siempre ha estado helado. Siempre digo que lo voy a arreglar.
[go after]
== walk
[do walk]
[wait 2]
odell: There's oil on the step. Mind how you go.
  > Hay aceite en el escalón. Fíjate dónde pisas.
[wait 1.6]
[go after]
== tower
odell: Nothing. Nobody asked me about the tower.
  > Nada. Nadie me preguntó por la torre.
[wait 1.4]
odell: And I wouldn't have.
  > Y no lo habría contado.
[wait 1]
[go after]
== after story
odell: I'm sorry, Mara.
  > Perdóname, Mara.
[wait 2.4]
mara: He's never heard you say that. Neither have I.
  > Él nunca te había oído decir eso. Yo tampoco.
{?samecut} mara: He kept his hair the same for six years, so I'd know him. Did you know that?
  > Seis años se cortó el pelo igual para que yo lo reconociera. ¿Lo sabías?
{?samecut} odell: I drove him there.
  > Yo lo llevaba.
[wait 1.4]
odell: Jonah?
  > ¿Jonah?
[wait 4]
mara: Friday, nine o'clock, you call them. Same as always. You tell them what I tell you.
  > El viernes a las nueve los llamas. Igual que siempre. Les cuentas lo que yo te diga.
[wait 1.6]
odell: Right.
  > Bueno.
`);
