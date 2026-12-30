/*
 * 7. Keep It Running: Dov hands in his notice. How to write: the top of js/talk.js.
 * Flags: chair (his chair is in the car) · jacket, tie, shirt (what he has taken off).
 */
RP.Talk.write('keep-it-running', `
== open story
nell phone: My cousin Dov. He's an accountant at Hale's bank. He's giving notice at noon.
  > Mi primo Dov. Es contador en el banco de Hale. A mediodía renuncia.
jonah: And he needs a ride home.
  > Y necesita que lo lleve a casa.
nell phone: He said "keep it running". He's never asked for anything with an engine before.
  > Dijo que lo dejes andando. Nunca había pedido nada con motor.

== officer story
officer: You can't stop here.
  > Aquí no se puede parar.
jonah: I'm not stopped. I'm between moving.
  > No estoy parado. Estoy entre un movimiento y otro.
? 14
- I'm picking up my cousin. It's his last day -> kind
  > Vengo por mi primo. Es su último día
- Offer a doughnut -> doughnut
  > Ofrecerle una dona
* Go around the block -> block
  > Dar la vuelta a la manzana

== kind
officer: Retiring?
  > ¿Se jubila?
jonah: Sort of all at once.
  > Más o menos. De golpe.
officer: Good for him. Five minutes.
  > Qué bueno. Cinco minutos.

== doughnut
officer: Is that a bribe?
  > ¿Eso es un soborno?
jonah: It's jelly.
  > Es de mermelada.
officer: ... Five minutes.
  > ... Cinco minutos.

== block
jonah: I'm going, I'm going. Look at me go.
  > Ya me voy, ya me voy. Mire cómo me voy.
[do block]

== chair story
[do smash]
[wait 0.8]
jonah: That was a chair.
  > Eso fue una silla.
officer: That was the third floor.
  > Eso fue el tercer piso.
[wait 0.6]
dov: Hello! Jonah? Hello. I've given my notice. Could we go? Sort of now.
  > ¡Hola! ¿Jonah? Hola. Ya presenté mi renuncia. ¿Nos vamos? Más bien ya.

== intheback story
jonah: How did they take it?
  > ¿Cómo lo tomaron?
dov: They asked for it in writing. So I wrote it on the chair.
  > La pidieron por escrito. Así que la escribí en la silla.
{?chair} dov: Oh! You got it. That's my chair. It does this. Look.
  > ¡Ay! La trajiste. Es mi silla. Hace esto. Mira.
{?!chair} dov: I do miss the chair. It had a lever.
  > Extraño la silla. Tenía una palanca.

== crimes story
jonah: What's in the box?
  > ¿Qué hay en la caja?
dov: Everything I've done wrong. In order. Smallest first, so you'd get to know me.
  > Todo lo que hice mal. En orden. De menor a mayor, para que me vayas conociendo.
dov: One. A stapler.
  > Uno. Una engrapadora.
[wait 1.2]
dov: Two. I signed for a parking lot that was, on inspection, a church.
  > Dos. Autoricé un estacionamiento que, visto en persona, era una iglesia.
jonah: Dov, hold on to something.
  > Dov, agárrate de algo.
dov: I'm holding the box.
  > Estoy agarrando la caja.
[wait 1.2]
dov: Three. I wrote "miscellaneous" next to nine million dollars.
  > Tres. Puse «varios» junto a nueve millones de dólares.
jonah: And nobody asked?
  > ¿Y nadie preguntó?
dov: Somebody did. He got a lovely going-away party.
  > Uno preguntó. Le hicieron una fiesta de despedida preciosa.

== crimes2 chat
dov: Four. I once told Mr. Hale his tie was nice.
  > Cuatro. Una vez le dije al señor Hale que su corbata era bonita.
jonah: That's not a crime, Dov.
  > Eso no es un delito, Dov.
dov: You haven't seen the tie.
  > No has visto la corbata.
== notyet chat
dov: Don't stop here! They're RIGHT behind us!
  > ¡Aquí no pares! ¡Vienen PEGADOS!
jonah: Then where?
  > ¿Entonces dónde?
dov: I don't know! Around! People go AROUND!
  > ¡No sé! ¡Da la vuelta! ¡La gente da la VUELTA!

== crimes3 chat
dov: Five. This is a different pen from the one I signed out.
  > Cinco. Esta pluma no es la misma que saqué del almacén.
[wait 0.8]
dov: I feel wonderful. Is this what it's always like?
  > Me siento de maravilla. ¿Siempre es así?
jonah: No. Usually there's nobody reading.
  > No. Casi nunca viene alguien leyendo.

== ouch bark any cool=9
dov: I have a form for this!
  > ¡Tengo un formulario para esto!
== ouch~2
dov: Was that ours? Was that our door?
  > ¿Eso era nuestro? ¿Era nuestra puerta?
== ouch~3
dov: I'd like to withdraw my notice!
  > ¡Quisiera retirar mi renuncia!

== swap story
jonah: They know the car, they know your suit, and they know there's two of us.
  > Conocen el auto, conocen tu traje y saben que somos dos.
dov: That's everything about us.
  > Eso es todo sobre nosotros.
jonah: So we stop being it. Pickup's under there. Jacket off.
  > Pues dejamos de serlo. La camioneta está ahí abajo. Quítate el saco.
[do jacket]
dov: Jacket. Yes. That's... that's freeing, actually. Tie?
  > El saco. Sí. Es... es liberador, la verdad. ¿La corbata?
? 9
- That's plenty -> plenty
  > Con eso basta
* Tie too -> tie
  > La corbata también

== plenty
dov: I've got a vest with a pattern. It's quite cheerful.
  > Traigo un chaleco con dibujos. Es bastante alegre.
jonah: Keep the tie on, Dov.
  > Déjate la corbata, Dov.

== tie
[do tie]
dov: Tie! Gone! Do you know I've worn that since the interview? Shoes?
  > ¡La corbata! ¡Fuera! ¿Sabes que la uso desde la entrevista? ¿Zapatos?
jonah: No.
  > No.
dov: One shoe?
  > ¿Un zapato?
jonah: Get in the truck, Dov.
  > Súbete a la camioneta, Dov.

== quietride chat
dov: This is a very dull car.
  > Este auto es muy aburrido.
jonah: That's the best thing about it.
  > Es lo mejor que tiene.
dov: I was a very dull man, until about twelve.
  > Yo era un hombre muy aburrido, hasta como a las doce.
== quietride2 chat
dov: Do I need a new name?
  > ¿Necesito otro nombre?
jonah: Do you want one?
  > ¿Quieres uno?
dov: I've always liked "Dov".
  > Siempre me gustó «Dov».

== walk story
jonah: Two officers, by the fish stall. We walk past. We're two men who like fish.
  > Dos agentes, junto al puesto de pescado. Pasamos caminando. Somos dos hombres a los que les gusta el pescado.
dov: I'm allergic.
  > Soy alérgico.
jonah: Then you're brave.
  > Entonces eres valiente.

== hum story
[wait 0.5]
dov (humming): Hm hm hmmm.
  > Mm mm mmm.
jonah: Dov. Why are you humming?
  > Dov. ¿Por qué tarareas?
dov: People who hum haven't done anything.
  > La gente que tararea no ha hecho nada.
? 8
- Hum with him -> humtoo
  > Tararear con él
* Tell him to stop -> stop
  > Decirle que pare

== humtoo
jonah: Hm hm hmmm.
  > Mm mm mmm.
officer: Afternoon, gentlemen.
  > Buenas tardes, señores.
dov: Isn't it!
  > ¡Vaya que sí!

== stop
dov: Now I've stopped it looks worse.
  > Ahora que paré se ve peor.
officer: ... You all right, sir?
  > ... ¿Está bien, señor?
dov: Fish!
  > ¡Pescado!
[wait 0.7]
officer: ... Right.
  > ... Claro.

== spotted story
officer: Hold on. You two. Stop there!
  > Un momento. Ustedes dos. ¡Alto ahí!
dov: We've been observed!
  > ¡Nos observaron!

== end story
! Dov found a form. Hale has insured one room, on floor 94 of his tower, for nothing.
  > Dov encontró un formulario. Hale aseguró un cuarto, en el piso 94 de su torre, por nada.
! You only do that when you don't want anyone to come and look.
  > Eso solo se hace cuando no quieres que nadie venga a ver.
dov: That's a lovely big black swan.
  > Qué cisne negro tan bonito y tan grande.
jonah: That's a ship, Dov.
  > Eso es un barco, Dov.
dov: I left my glasses on the desk.
  > Dejé los lentes en el escritorio.
[wait 0.8]
jonah: What's the last thing in the box?
  > ¿Qué es lo último que hay en la caja?
dov: An insurance form. One room, on the ninety-fourth floor of Hale's tower. Insured for nothing.
  > Una póliza. Un cuarto en el piso noventa y cuatro de la torre de Hale. Asegurado en cero.
jonah: So it's empty.
  > Entonces está vacío.
dov: People insure empty rooms for a little bit. In case of damp. Nobody insures one for nothing.
  > Los cuartos vacíos se aseguran por poquito. Por la humedad. Nadie asegura uno en cero.
[wait 0.8]
dov: You only write nothing when you don't want anyone to come and look.
  > Solo pones cero cuando no quieres que nadie vaya a ver.
[wait 0.6]
jonah: You're all right, Dov.
  > Eres buena gente, Dov.
dov: I'm unemployed!
  > ¡Soy desempleado!
`);
