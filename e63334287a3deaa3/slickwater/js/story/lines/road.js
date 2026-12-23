/* Alone at the wheel (js/story/sights.js): what a Quill says to nobody on a long drive in a mission, when it has been quiet for more than half a minute. One scene at a time, each once until
   all have been said. j is Jonah, who talks to the car. m is Mara, who counts. Somebody may be sitting next to them; nobody answers. They must fit any street, any hour and any mission. */
RP.Talk.write('road', `
== j1 chat
jonah: You're doing great.
  > Lo estás haciendo muy bien.
jonah: That's not me. That's the car. I was talking to the car.
  > No yo. El carro. Le hablaba al carro.
== j2 chat
jonah: Nobody parks like that. That's a cry for help.
  > Nadie se estaciona así. Eso es un grito de auxilio.
== j3 chat
jonah: If I ever get a house, it's getting a driveway.
  > Si algún día tengo casa, va a tener entrada para el carro.
[wait 1]
jonah: Just the driveway, maybe. House later.
  > O nomás la entrada. La casa, después.
== j4 chat
jonah: Every light. Every single light. They know me.
  > Todos los semáforos. Todos. Ya me conocen.
== j5 chat
jonah: Dad used to say left lane, right lane, it doesn't matter.
  > Papá decía: carril izquierdo, carril derecho, da igual.
jonah: Then he'd pick the right one. Every time. And not say anything.
  > Y siempre escogía el bueno. Siempre. Y no decía nada.
== j6 chat
jonah: What's that rattle?
  > ¿Qué es ese ruidito?
[wait 2]
jonah: It stopped. That's worse.
  > Ya paró. Eso es peor.
== j7 chat
jonah: I'd be a good cab driver.
  > Yo sería buen taxista.
jonah: I'd be a terrible cab driver. I'd never let anybody out. I'd be in the middle of a story.
  > Sería un taxista pésimo. No dejaría bajar a nadie. Estaría a mitad de una historia.
== j8 chat
jonah: I'm Captain... Fire Escape. No. Detective... Awning.
  > Soy el capitán... Escalera. No. El detective... Toldo.
jonah: Detective Awning. That's good. Keep that.
  > Detective Toldo. Ese está bueno. Ese lo guardo.
== j9 chat
jonah: Ten and two. Ten and two.
  > Diez y diez. Diez y diez.
[wait 1.5]
jonah: Nobody does ten and two.
  > Nadie maneja a las diez y diez.
== j10 chat
jonah: I had a hot dog on this corner once. Or one just like it.
  > Una vez me comí un hot dog en esta esquina. O en una igualita.
jonah: The corner. Not the hot dog. There was nothing like that hot dog.
  > La esquina. No el hot dog. Como ese hot dog no hubo otro.

== m1 chat
mara: Eleven potholes since the last light.
  > Once baches desde el último semáforo.
[wait 1.2]
mara: Twelve.
  > Doce.
== m2 chat
mara: That man's lost his keys. Left pocket.
  > Ese señor perdió las llaves. Bolsillo izquierdo.
[wait 1.5]
mara: It's always the left pocket.
  > Siempre es el izquierdo.
== m3 chat
mara: Four cameras on that corner. Two of them work.
  > Cuatro cámaras en esa esquina. Dos funcionan.
== m4 chat
mara: If everybody left one car length, nobody would ever have to stop.
  > Si todos dejaran un carro de distancia, nadie tendría que parar nunca.
mara: I've done the math. I've got nobody to show it to.
  > Hice las cuentas. No tengo a quién enseñárselas.
== m5 chat
mara: Somebody's honking. It isn't helping. It's helping them.
  > Alguien está tocando el claxon. No ayuda. Le ayuda a él.
== m6 chat
mara: A six-pin lock. On a flower shop.
  > Una cerradura de seis pernos. En una florería.
[wait 1.5]
mara: What kind of flowers?
  > ¿Pues qué flores venden?
== m7 chat
mara: Dad never used his turn signal. He said it was nobody's business.
  > Papá nunca ponía la direccional. Decía que a nadie le importaba.
== m8 chat
mara: I like this part.
  > Esta parte me gusta.
[wait 1.5]
mara: Nobody tell Jonah I said that.
  > Que nadie le diga a Jonah.
== m9 chat
mara: I told them nine minutes. It was always going to be twelve.
  > Les dije nueve minutos. Siempre iban a ser doce.
== m10 chat
mara: Twenty seconds to cross at that light. An old lady needs twenty-four.
  > Veinte segundos para cruzar en ese semáforo. Una viejita necesita veinticuatro.
mara: Somebody should write to somebody. I wrote to somebody.
  > Alguien debería escribirle a alguien. Yo le escribí a alguien.
`);
