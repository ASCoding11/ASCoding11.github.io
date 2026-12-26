/*
 * 15. The Viewing: Madame Ottoline Lift, of Zurich, looks at a ninety-four million dollar floor with nine dollars. How to write: the top of js/talk.js.
 * Hale is charming all the way through; he has known since the lobby. Mara does Jonah's trick with the names, badly. Marlow says what the ending needs.
 * Flags: smooth (Jonah drove well) · said (she told him what she thinks) · seven (found everything).
 */
RP.Talk.write('the-viewing', `
== open story
jonah: So who are you?
  > ¿Y tú quién eres?
mara: Madame Ottoline Elevata. Of Zurich.
  > Madame Ottoline Elevata. De Zúrich.
jonah: ... Elevata.
  > ... Elevata. Como un ascensor.
mara: I panicked. There was an elevator.
  > Me puse nerviosa. Había un ascensor.
jonah: It's harder than it looks, isn't it?
  > Es más difícil de lo que parece, ¿verdad?
[wait 0.8]
jonah: And who am I?
  > ¿Y yo quién soy?
mara: My driver. Mister Parking.
  > Mi chofer. El señor Parking.
jonah: That's TERRIBLE.
  > Eso es HORRIBLE.
[wait 1]
dov: How much is the apartment?
  > ¿Cuánto cuesta el departamento?
fenn radio: Ninety-four million.
  > Noventa y cuatro millones.
dov: And how much have we got?
  > ¿Y cuánto tenemos?
mara: Nine dollars.
  > Nueve dólares.
dov: I'm her banker. I'm her banker. Oh, dear.
  > Soy su banquero. Soy su banquero. Ay, Dios.

== drivewell chat
mara: Gently. Rich people never brake.
  > Con suavidad. La gente rica nunca frena.
jonah: What do they do?
  > ¿Qué hace?
mara: They arrive.
  > Llega.

== meet story
{?smooth} hale: Madame Elevata. What a graceful arrival. Corwin Hale.
  > Madame Elevata. Qué llegada tan elegante. Corwin Hale.
{?!smooth} hale: Madame Elevata. What an... energetic arrival. Corwin Hale.
  > Madame Elevata. Qué llegada tan... enérgica. Corwin Hale.
hale: May I offer you something? Water? Coffee? A building?
  > ¿Le ofrezco algo? ¿Agua? ¿Café? ¿Un edificio?
mara: The building.
  > El edificio.
hale: Wonderful. And what is it you do, Madame Elevata?
  > Maravilloso. ¿Y a qué se dedica, Madame Elevata?
? 12
- Nothing. It's exhausting -> nothing
  > A nada. Es agotador
- I own some hills -> hills
  > Tengo unas montañas
* I'm in elevators -> inlifts
  > Me dedico a los ascensores
hale: Do look around. I'll be right beside you. All the time.
  > Mire con confianza. Yo voy a estar a su lado. Todo el tiempo.

== nothing
[do believe 15]
hale: Oh, I do sympathize.
  > Ay, cómo la comprendo.
== hills
[do believe 10]
hale: Which ones?
  > ¿Cuáles?
mara: The ones at the back.
  > Las de atrás.
== inlifts
[do caught]
hale: Madame Elevata is in elevators. ... Of course she is.
  > Madame Elevata, de los ascensores. ... Pero claro.

# --- reasons for him to look the other way
== faint story
dov: Is it warm? It's warm. I'm going to have to—
  > ¿Hace calor? Hace calor. Voy a tener que...
hale: Good heavens. Somebody bring a chair. Bring him two.
  > Válgame. Que alguien traiga una silla. Tráiganle dos.
== park story
stroud radio: Sir, please be advised that madame's driver has parked in the fountain.
  > Señor, se le informa que el chofer de madame se estacionó en la fuente.
hale: ... In it?
  > ... ¿Dentro?
stroud radio: Substantially.
  > En gran parte.
== plumb story
mara: I'd like to see the plumbing.
  > Quisiera ver la plomería.
hale: Nobody has ever asked. It's magnificent. Look up. No, further up.
  > Nunca me lo habían pedido. Es magnífica. Mire arriba. No, más arriba.

== watching bark any cool=4
hale: Lost something, Madame?
  > ¿Perdió algo, Madame?
== watching~2
hale: That's only a closet, Madame.
  > Eso es solo un armario, Madame.
== watching~3
hale: You're very thorough. For Zurich.
  > Es usted muy minuciosa. Para ser de Zúrich.
== backagain bark any cool=6
hale: There. Where were we?
  > Listo. ¿En qué estábamos?
== backagain~2
hale: Forgive me. You have my full attention again.
  > Disculpe. Ya tiene otra vez toda mi atención.

== seelift chat
mara: Third elevator. There's no button for ninety-four. There's a keyhole.
  > Tercer ascensor. No hay botón para el noventa y cuatro. Hay una cerradura.
== seeguards chat
mara: They change at four. All of them at once. Somebody was saving on forms.
  > Cambian de turno a las cuatro. Todos a la vez. Alguien quiso ahorrar formatos.
== seecradle chat
mara: Window cleaners' cradle. Two ropes. One of them looks tired.
  > La canastilla de los limpiavidrios. Dos cuerdas. Una se ve cansada.
== seenext chat
mara: The Quiet Room's next to a broom closet. Dad would've loved that.
  > El Cuarto Silencioso está junto al armario de las escobas. A papá le habría encantado.
== seepower chat
mara: Its own cable, thick as my arm. Stone cold. Until ten past four.
  > Su propio cable, grueso como mi brazo. Helado. Hasta las cuatro y diez.
== seestairs chat
mara: Service stairs. Ninety-four floors of them. ... No.
  > Escalera de servicio. Noventa y cuatro pisos. ... No.
== seedesk chat
mara: Stroud's desk. A whole pad of form nines. Blank. Thank you, Stroud.
  > El escritorio de Stroud. Un bloc entero de formatos nueve. En blanco. Gracias, Stroud.

# --- the top. The one place where he says who he is
== terrace story
! Hale keeps the bridges shut because streets beside a shut bridge are cheap. Then he buys them.
  > Hale mantiene cerrados los puentes porque así las calles de al lado salen baratas. Luego las compra.
! Walter built the vault door for him, and cried when it shut.
  > Walter le hizo la puerta de la bóveda, y lloró cuando se cerró.
hale: All of New York. I find people look kinder from up here.
  > Todo Nueva York. Desde aquí arriba la gente me parece más amable.
mara: You can't see their faces.
  > No se les ve la cara.
hale: No.
  > No.
[wait 1.2]
mara: And the bridges?
  > ¿Y los puentes?
hale: Being inspected. A street beside a shut bridge costs half as much. Isn't that interesting?
  > En inspección. Una calle junto a un puente cerrado cuesta la mitad. ¿No le parece interesante?
mara: When do they open?
  > ¿Cuándo los abren?
hale: When I've finished shopping.
  > Cuando termine de comprar.
[wait 1.4]
mara: I hear you have a door that can't be opened.
  > Dicen que tiene una puerta que no se puede abrir.
hale: I do. A craftsman made it. Came every day in an old green car. When it shut for the first time, he cried.
  > Así es. La hizo un artesano. Venía todos los días en un auto verde viejo. Cuando se cerró por primera vez, lloró.
[wait 1.2]
hale: I thought that was charming.
  > Me pareció encantador.
[wait 1.8]
? 0
- He sounds like a professional -> pro
  > Suena como un profesional
- He sounds like somebody's father -> father
  > Suena como el papá de alguien
- You're a very small man in a very tall building -> sayit
  > Usted es un hombre muy pequeño en un edificio muy alto

== pro
hale: He was. I paid him less than he asked. He said thank you.
  > Lo era. Le pagué menos de lo que pidió. Me dio las gracias.
== father
hale: I suppose he must have been. One forgets.
  > Supongo que sí. Uno lo olvida.
== sayit
[do sayit]
hale: ...
  > ...
[wait 1.2]
hale: Do you know, nobody's said a true thing to me in eleven years.
  > ¿Sabe? En once años nadie me había dicho una verdad.
mara: You should get out more.
  > Debería salir más.

== knew story
! Hale knew who Mara was from the start. He wants to see his door opened, and he invites her to try.
  > Hale supo desde el principio quién era Mara. Quiere ver su puerta abierta y la invita a intentarlo.
hale: Going down, Madame Elevata. You'll like this part. It's an elevator.
  > Bajamos, Madame Elevata. Esta parte le va a gustar. Es un ascensor.
[wait 1.6]
hale: Nine dollars, isn't it? In the account.
  > Son nueve dólares, ¿verdad? En la cuenta.
[wait 1.4]
mara: When did you know?
  > ¿Cuándo lo supo?
hale: In the lobby. You looked at my locks before you looked at my chandelier.
  > En el vestíbulo. Miró mis cerraduras antes que mi candelabro.
mara: Then why show me around?
  > ¿Y entonces por qué me enseñó todo?
hale: Because I've never seen it opened. Do come. I mean it. I'd make coffee.
  > Porque nunca la he visto abierta. Vengan. Se lo digo en serio. Yo hago el café.

# --- forty people who have been told to let her
== walk1 chat
stroud loud: Please be advised that madame is leaving. Nobody is to help her.
  > Se les informa que madame se retira. Nadie la va a ayudar.
== marlow story
marlow: Nice coat.
  > Bonito abrigo.
mara: It's rented.
  > Es rentado.
marlow: So is everything in here. I'm off duty. I came for the coffee. It's very good, and I hate that.
  > Aquí todo es rentado. No estoy de turno. Vine por el café. Es muy bueno, y me da coraje.
[wait 1]
marlow: You know what I've never had? One piece of paper with his name on it that he can't explain.
  > ¿Sabe qué no he tenido nunca? Un solo papel con su nombre que él no pueda explicar.
mara: That's a shame.
  > Qué lástima.
marlow: Forty would be nicer. Good evening, Madame.
  > Cuarenta serían mejor. Buenas noches, Madame.
== norun bark any cool=5
guard: No running, ma'am. It's marble.
  > No corra, señora. Es mármol.
== norun~2
guard: Slowly, please. He's watching. He's enjoying it.
  > Despacio, por favor. Está mirando. Lo está disfrutando.

# --- the diner, the notebook and the salt
== board story
! The vault has power for one minute, at ten past four. Two locks have to turn together.
  > La bóveda tiene luz un minuto, a las cuatro y diez. Dos cerraduras deben girar juntas.
! Walter built that door for Mara and Jonah.
  > Walter hizo esa puerta para Mara y Jonah.
mara: The salt's the guards.
  > La sal son los guardias.
jonah: What's the pepper?
  > ¿Y la pimienta?
nell: The pepper's pepper. Put it back.
  > La pimienta es pimienta. Ponla en su lugar.
[wait 0.6]
{?seven} fenn: Seven things. That's everything there was. I'm a little afraid of you.
  > Siete cosas. Es todo lo que había. Me das un poco de miedo.
{?!seven} fenn: It's enough. It isn't everything, but it's enough.
  > Alcanza. No es todo, pero alcanza.
mara: Ten past four. It wakes for one minute. Two locks, thirty feet apart, and they have to turn together.
  > Cuatro y diez. Despierta un minuto. Dos cerraduras, a nueve metros, y tienen que girar juntas.
[wait 1]
jonah: He built a door that takes two people.
  > Hizo una puerta que necesita dos personas.
[wait 1.6]
mara: No. He built a door that takes us.
  > No. Hizo una puerta que nos necesita a nosotros.
`);
