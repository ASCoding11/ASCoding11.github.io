/*
 * 12. Safe Deposit, the third heist: Walter's own key is in box 219. Whatever the plan, Bastion were parked outside before anybody went in. Then the bridge, where
 * nobody tells the player that they can turn round (nothing here may hint at it). How to write: the top of js/talk.js.
 * Flags: loud clever quiet · fenn odell nell (the friend) · turned (by themselves, before Jonah did) · gusbridge (mission 6, saved).
 */
RP.Talk.write('safe-deposit', `
== open story
dov: Don't say my name. I'm in Portugal.
  > No digas mi nombre. Estoy en Portugal.
mara: You're on Wall Street, Dov.
  > Estás en Wall Street, Dov.
dov: This is a mustache.
  > Esto es un bigote.
mara: I can see that.
  > Ya lo veo.
dov: Is it good?
  > ¿Quedó bien?
[wait 0.8]
mara: It's upside down.
  > Está al revés.
[wait 0.6]
mara: Key two-one-nine. What does it open?
  > La llave dos diecinueve. ¿Qué abre?
dov: A box in the vault, at the back. I signed your father in. Eleven times. He always asked if I liked my job.
  > Una caja en la bóveda, al fondo. Yo registraba a tu papá. Once veces. Siempre me preguntaba si me gustaba mi trabajo.
mara: What did you say?
  > ¿Qué le decías?
dov: I said it was indoors.
  > Que era bajo techo.

== seeguard chat
dov: That's Harold. Nineteen years, same sandwich. If you smile at Harold he thinks something's wrong.
  > Ese es Harold. Diecinueve años, el mismo sándwich. Si le sonríes, piensa que algo anda mal.
== seevault chat
dov: Two keys to a box. Yours, and the bank's. The bank's is on the manager's belt. Under the manager.
  > Dos llaves por caja. La tuya y la del banco. La del banco va en el cinturón del gerente. Debajo del gerente.
== seewall chat
mara: What's in there?
  > ¿Qué hay ahí adentro?
dov: Lockers. A broom. Then a wall. Then boxes two hundred to... oh, no.
  > Casilleros. Una escoba. Luego una pared. Luego las cajas de la doscientos a la... ay, no.
== seeall chat
dov: I gave them nineteen years. I'd like to rob it politely.
  > Les di diecinueve años. Quisiera robarles con educación.

# --- the board, in the diner
== plan story
nell: Who's robbing what, and have they eaten?
  > ¿Quién va a robar qué, y ya comieron?
? 0
- Loud: masks, at opening time -> goloud
  > A lo bruto: con máscaras, al abrir
- Clever: rent the box next to it -> goclever
  > Con maña: rentar la caja de al lado
- Quiet: through the wall, on a Sunday -> goquiet
  > En silencio: por la pared, en domingo

== goloud
[do plan loud]
jonah: I've got the masks.
  > Ya tengo las máscaras.
[wait 0.8]
mara: Those are ducks.
  > Esos son patos.
jonah: They only had ducks.
  > Solo había patos.

== goclever
[do plan clever]
mara: I rent two-twenty. They leave me alone with it. It's next to two-nineteen.
  > Rento la doscientos veinte. Me dejan sola con ella. Está junto a la doscientos diecinueve.
jonah: What do you put in it?
  > ¿Y qué guardas ahí?
mara: The lid of two-nineteen.
  > La tapa de la doscientos diecinueve.

== goquiet
[do plan quiet]
mara: Every train shakes that street. We dig when it shakes, and stop when it stops.
  > Cada tren hace temblar esa calle. Picamos cuando tiembla y paramos cuando para.
jonah: What if I sneeze?
  > ¿Y si estornudo?
mara: Sneeze with the train.
  > Estornuda con el tren.

== friend story
mara: One person outside. Who?
  > Alguien afuera. ¿Quién?
? 0
- Fenn: more time before the alarm -> withfenn
  > Fenn: más tiempo antes de la alarma
- Odell: a better car, close by -> withodell
  > Odell: un mejor auto, cerca
- Nell: she'll keep the guards busy -> withnell
  > Nell: ella entretiene a los guardias

== withfenn
[do friend fenn]
fenn radio: Bank alarms are very lonely. I'll talk to it.
  > Las alarmas de banco se sienten muy solas. Yo le platico.

== withodell
[do friend odell]
odell: I'll wait outside. ... Wall Street, is it? Right.
  > Yo espero afuera. ... ¿Wall Street, dices? Bueno.
jonah: No cushion this time?
  > ¿Esta vez no llevas cojín?
odell: Forgot it.
  > Se me olvidó.

== withnell
[do friend nell]
nell: I'll open an account. For my cat. I'll have questions.
  > Voy a abrir una cuenta. Para mi gato. Con muchas preguntas.
jonah: You don't have a cat.
  > No tienes gato.
nell: That'll be one of the questions.
  > Esa va a ser una de las preguntas.

# --- in
== loudin story
jonah: This is a robbery! Everybody be comfortable!
  > ¡Esto es un robo! ¡Pónganse cómodos!
clerk: Is that a duck?
  > ¿Eso es un pato?
jonah: It's a SERIOUS duck!
  > ¡Es un pato MUY SERIO!
mara: Nobody look at the ducks. Look at the floor. It's a nice floor.
  > Nadie mire a los patos. Miren el piso. Es un piso muy bonito.

== cleverin story
clerk: Box two hundred and twenty, ma'am. And what will you be keeping with us?
  > Caja doscientos veinte, señora. ¿Y qué va a guardar con nosotros?
? 12
- Something my father left me -> father
  > Algo que me dejó mi papá
- That's private -> private
  > Eso es privado
* A sandwich -> sandwich
  > Un sándwich
[wait 0.5]
clerk: I'll leave you alone with it.
  > La dejo a solas con ella.

== father
[do time 25]
clerk: ... Take as long as you need, dear.
  > ... Tómese todo el tiempo que necesite.
mara: Thank you.
  > Gracias.
== private
clerk: It always is, ma'am.
  > Siempre lo es, señora.
== sandwich
[do time -10]
clerk: ... Harold will be SO interested.
  > ... A Harold le va a ENCANTAR.

== quietin story
jonah: How will I know when it's the train?
  > ¿Cómo sé cuándo es el tren?
mara: You'll be able to feel your teeth.
  > Vas a sentir los dientes.

== brick1 chat
jonah: Hello, wall.
  > Hola, pared.
== brick2 chat
jonah: Nineteen twenty-two. Somebody's written their name on this one.
  > Mil novecientos veintidós. Alguien escribió su nombre en este ladrillo.
mara: Put it back after.
  > Luego lo pones en su lugar.
== brick3 chat
mara: I can see boxes.
  > Ya veo cajas.

== toosoon bark any cool=4
mara: Not without the train!
  > ¡Sin el tren no!
== toosoon~2
mara: Jonah. That was just you. That was ALL you.
  > Jonah. Eso fuiste tú. TODO eso fuiste tú.
== heard chat
guard: Is there somebody in the wall?
  > ¿Hay alguien en la pared?
jonah: ... No?
  > ... ¿No?

# --- the box
== vault chat
mara: Two-nineteen is ours. Everything else is just money.
  > La doscientos diecinueve es nuestra. Todo lo demás es solo dinero.
jonah: "Just" money.
  > «Solo» dinero.
== late bark any cool=12
mara: That's enough. Two-nineteen, Jonah.
  > Ya basta. La doscientos diecinueve, Jonah.
== late~2
fenn radio: Something's stirring. Finish up.
  > Algo se está moviendo. Terminen ya.
== shut chat
mara: Leave the rest. Get the box.
  > Deja lo demás. Ve por la caja.

== found story
mara: A key. Long. Steel. He cut this himself.
  > Una llave. Larga. De acero. La cortó él mismo.
jonah: And a photo.
  > Y una foto.
[wait 1.4]
jonah: It's us. In the back of the car.
  > Somos nosotros. En el asiento de atrás del auto.
mara: You've got ice cream on your ear.
  > Tienes helado en la oreja.
jonah: You put it there.
  > Tú me lo pusiste.
[wait 1.6]
fenn radio: Don't come out.
  > No salgan.
mara: What did we trip?
  > ¿Qué activamos?
fenn radio: Nothing. There are nine Bastion vans outside. They were parked before you went in.
  > Nada. Hay nueve camionetas de Bastion afuera. Ya estaban ahí antes de que entraran.
[wait 1.4]
mara: Say that again.
  > Repite eso.

== found~2 story
fenn radio: Nine vans. Parked before you went in.
  > Nueve camionetas. Desde antes de que entraran.

== front story
jonah: The front? There are nine vans at the front!
  > ¿Por el frente? ¡En el frente hay nueve camionetas!
mara: Then they won't expect the front.
  > Entonces no esperan que salgamos por el frente.
== back story
mara: Back door. Low and quick.
  > Puerta de atrás. Agachados y rápido.
jonah: I'm always low. You're always quick.
  > Yo siempre agachado. Tú siempre rápida.
== coal story
jonah: What's this for?
  > ¿Y esto para qué es?
mara: Coal.
  > Para el carbón.
jonah: ... My good jacket.
  > ... Mi chamarra buena.

== fight1 chat
stroud loud: Please be advised that you were expected.
  > Se les informa que los estábamos esperando.
mara: The subway stairs. End of the street. Go!
  > Las escaleras del metro. Al final de la calle. ¡Corre!
== fight2 chat
jonah: There's more of them!
  > ¡Hay más!
mara: I can count!
  > ¡Sé contar!

# --- the throw
== throw story
mara: Jonah! Catch!
  > ¡Jonah! ¡Atrápala!
jonah: What? What is— got it! I've got it!
  > ¿Qué? ¿Qué es...? ¡La tengo! ¡La tengo!
mara: The car's behind you! Drive!
  > ¡El auto está detrás de ti! ¡Maneja!
jonah: Get in, then!
  > ¡Pues súbete!
mara: There's nine men between me and in!
  > ¡Hay nueve hombres entre el auto y yo!

== go story
mara radio: You've got the key. Go. Go, Jonah. That's—
  > Tienes la llave. Vete. Vete, Jonah. Eso es...
[wait 2.5]
jonah: Mara?
  > ¿Mara?

== easy1 chat
jonah: Clear road.
  > Camino libre.
[wait 1.5]
jonah: Good. That's good.
  > Bien. Qué bien.
== easy2 chat
stroud radio: All units, stand down. We have one of them.
  > A todas las unidades, retírense. Tenemos a uno de los dos.
[wait 1]
stroud radio: One is enough.
  > Con uno basta.
== easy3 chat
jonah: She said go.
  > Dijo que me fuera.
[wait 1.6]
jonah: She said it twice.
  > Lo dijo dos veces.

== turned story
jonah: Sorry! Sorry! Wrong way! I know! Sorry!
  > ¡Perdón! ¡Perdón! ¡Voy al revés! ¡Ya sé! ¡Perdón!

== twice story
jonah: No.
  > No.
[wait 1.4]
jonah: No, not twice.
  > No, dos veces no.

== back1 chat
stroud loud: Please be advised that you are going the wrong way.
  > Se le informa que va en sentido contrario.
jonah: First time you've been wrong all day!
  > ¡Es lo primero que dices mal hoy!

== ret1 chat
jonah: Mara. If you can hear this, I'm coming back.
  > Mara. Si me oyes, voy de regreso.
[wait 1]
jonah: If you can't hear this, I'm still coming back.
  > Si no me oyes, voy de regreso igual.
== ret2 chat
odell phone: You're on the scanner. It says you're going the wrong way.
  > Estás en el escáner. Dice que vas en sentido contrario.
jonah: I was. I turned around.
  > Iba. Ya di la vuelta.
[wait 0.8]
odell phone: ... Good boy.
  > ... Bien hecho, muchacho.
== ret3 chat
guard radio: She's on the steps. She's got a fire extinguisher.
  > Está en la escalinata. Tiene un extintor.
stroud radio: How many of you are there?
  > ¿Cuántos son ustedes?
guard radio: Five. Two of us can see.
  > Cinco. Dos todavía vemos.
== ret4 chat
jonah: Six years ago I kept driving.
  > Hace seis años seguí manejando.
[wait 1.2]
jonah: Nice straight road, that was, too.
  > Esa también era una linda recta.

== told story
! Mara holds the guards off with a fire extinguisher. Jonah came back for her.
  > Mara detiene a los guardias con un extintor. Jonah volvió por ella.
mara: Nobody come any closer! It's loaded!
  > ¡Que nadie se acerque! ¡Está cargado!
guard: It's a fire extinguisher!
  > ¡Es un extintor!
mara: It's a LOADED fire extinguisher!
  > ¡Es un extintor CARGADO!
[wait 1.2]
mara: ... I told you to go.
  > ... Te dije que te fueras.
jonah: I know. I heard.
  > Ya sé. Te oí.
[wait 0.8]
jonah: Get in.
  > Súbete.

== honest story
marlow radio: All cars. The driver went west. I'm sure of it.
  > Todas las unidades. El conductor se fue al oeste. Estoy segura.
marlow radio: I know his face. He was very honest with me once.
  > Conozco su cara. Una vez fue muy honesto conmigo.
jonah: ... We're going east.
  > ... Vamos al este.
mara: Then thank her and drive.
  > Pues dale las gracias y maneja.

== off1 chat
{?gusbridge} jonah: Gus says this road holds anything, if you don't stop.
  > Gus dice que esta autopista aguanta lo que sea, si no te paras.
{?gusbridge} mara: Who's Gus?
  > ¿Quién es Gus?
{?gusbridge} jonah: He's married to a bridge.
  > Está casado con un puente.
{?!gusbridge} jonah: Don't look back. I'm going to not stop.
  > No mires atrás. No voy a frenar.
{?!gusbridge} mara: At all?
  > ¿Para nada?
{?!gusbridge} jonah: It's the whole plan.
  > Ese es todo el plan.
== off2 chat
jonah: Did you put the pin back in that thing?
  > ¿Le volviste a poner el seguro a esa cosa?
mara: ... There was a pin?
  > ... ¿Tenía seguro?
== off3 chat
jonah: How long would you have waited?
  > ¿Cuánto ibas a esperar?
mara: For what?
  > ¿Qué cosa?
jonah: Me.
  > A mí.
[wait 1.2]
mara: I had a fire extinguisher, Jonah. I was busy.
  > Tenía un extintor, Jonah. Estaba ocupada.
== off4 chat
mara: Eleven minutes.
  > Once minutos.
jonah: What?
  > ¿Qué?
mara: That's how long I'd have waited. I'd decided on eleven.
  > Eso iba a esperar. Había decidido que once.
== off5 chat
jonah: They were already there. Before the alarm.
  > Ya estaban ahí. Antes de la alarma.
mara: Drive now. Think later.
  > Ahora maneja. Luego piensas.
[wait 1.4]
jonah: I can do both.
  > Puedo hacer las dos cosas.
mara: You can't. You drift.
  > No puedes. Te vas de lado.

== gap1 chat
stroud radio: You're now going the right way. That isn't permitted either.
  > Ahora va en el sentido correcto. Eso tampoco está permitido.
mara: Vans. Three. Across the road.
  > Camionetas. Tres. Atravesadas.
jonah: They've left a gap.
  > Dejaron un hueco.
mara: They've left a gap for a bicycle.
  > Dejaron un hueco para una bicicleta.
== gap2 chat
mara: You breathed in.
  > Metiste la panza.
jonah: So did the car.
  > El auto también.
== gaphit chat
mara: That was a van.
  > Eso era una camioneta.
jonah: That was only the edge of a van.
  > Era nomás la orilla de una camioneta.

== end story
mara: You had the key and an empty road.
  > Tenías la llave y una autopista vacía.
jonah: It was a really good road.
  > Era una autopista buenísima.
[wait 1.6]
mara: They were parked before we went in, Jonah.
  > Ya estaban estacionados cuando entramos, Jonah.
jonah: Maybe Hale guessed.
  > A lo mejor Hale adivinó.
mara: The street, the day and the hour.
  > La calle, el día y la hora.
[wait 1.4]
jonah: So who knew?
  > Entonces, ¿quién sabía?
[wait 2]
mara: Everybody we like.
  > Todos los que queremos.
`);
