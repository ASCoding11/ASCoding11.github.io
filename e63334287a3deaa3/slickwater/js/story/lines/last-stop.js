/*
 * 11. Last Stop: Fenn is locked in the signal cabin of a closed station, with every lamp in the place on one board. How to write: the top of js/talk.js.
 * Nobody agreed on a password. Whatever is rude about Jonah works. The end of act two: ten past four was never a broken clock.
 */
RP.Talk.write('last-stop', `
== open story
fenn radio: I'm under City Hall. In the oldest station in the city. It's shut.
  > Estoy debajo del Ayuntamiento. En la estación más vieja de la ciudad. Está cerrada.
jonah: Then what are you doing in it?
  > ¿Y entonces qué haces ahí?
fenn radio: Hale's tower gets its power through here. I came to read his meter. Then Stroud came to read me.
  > La torre de Hale recibe la luz por aquí. Vine a leerle el medidor. Luego vino Stroud a leerme a mí.
mara: How many with him?
  > ¿Cuántos trae?
fenn radio: Five. And he's brought a folding table.
  > Cinco. Y trajo una mesa plegable.
[wait 0.6]
mara: Stay where you are.
  > No te muevas de ahí.
fenn radio: I'm locked in a closet, Mara. That's the whole plan.
  > Estoy bajo llave en un armario, Mara. Ese es todo el plan.

== open~2 story
fenn radio: Still in the closet. No rush.
  > Sigo en el armario. Sin prisa.

== grate chat
fenn radio: Two of them on the stairs. There's an air grating in the park. Nobody ever looks at a grating.
  > Hay dos en las escaleras. En el parque hay una rejilla de ventilación. Nadie mira nunca una rejilla.

== round chat
jonah: What do the trains do, after the last stop?
  > ¿Qué hacen los trenes después de la última parada?
mara: They go around and come back.
  > Dan la vuelta y regresan.
jonah: Around what?
  > ¿La vuelta a qué?
[wait 1.2]
mara: ... Oh, that's good. Don't be smug.
  > ... Ah, está bien pensado. No te pongas insoportable.

== bystairs story
jonah: Hello! Is this the way to the trains?
  > ¡Hola! ¿Por aquí se va a los trenes?
guard: This station closed in nineteen forty-five.
  > Esta estación cerró en mil novecientos cuarenta y cinco.
jonah: I've been waiting ages.
  > Con razón tardan tanto.

== bygrate story
jonah: It's dark down there.
  > Está oscuro allá abajo.
mara: That's why we like it.
  > Por eso nos gusta.
jonah: That's why YOU like it.
  > Por eso te gusta a TI.

== bytrain story
jonah: He said everybody off.
  > Dijo que bajáramos todos.
mara: Sit still. Look like luggage.
  > No te muevas. Pon cara de maleta.
[wait 2]
jonah: ... Mara. Look at it. It's got chandeliers.
  > ... Mara. Mira eso. Tiene candelabros.
mara: Dad always said it did.
  > Papá siempre decía que sí.
jonah: I thought that was one of his.
  > Creí que era uno de sus cuentos.

# --- the lamps
== lamps story
fenn radio: I've got every lamp down there on one board. Ask for dark and I'll give you dark.
  > Tengo todas las lámparas en un tablero. Pide oscuridad y te doy oscuridad.
mara: For how long?
  > ¿Cuánto dura?
fenn radio: Ten seconds. Then it trips, and you get five of very bright.
  > Diez segundos. Luego se bota y te tocan cinco de mucha luz.
jonah: So she sneaks in the dark, and I hit people in the light.
  > Entonces ella se cuela en lo oscuro y yo pego en lo claro.
mara: So, our childhood.
  > O sea, nuestra infancia.

[wait 0.5]
fenn radio: One thing. My door's on the same board. Two breakers hold it shut, one at each end of the platform.
  > Una cosa. Mi puerta va en el mismo tablero. La cierran dos interruptores, uno en cada punta del andén.
mara: Of course they are.
  > Claro que sí.

== pull1 chat
fenn radio: That's one. Something in here just hummed at me.
  > Va uno. Algo aquí adentro me zumbó.
mara: Good hum or bad hum?
  > ¿Zumbido bueno o malo?
fenn radio: I've only met it once.
  > Apenas lo conozco.

== pull2 chat
fenn radio: That's the door. Come and get me. Don't knock, I'm jumpy.
  > Esa es la puerta. Vengan por mí. No toquen, ando de nervios.

== lamps~2 story
fenn radio: Ten of dark, five of bright. Same as before. Say when.
  > Diez de oscuridad, cinco de luz. Igual que antes. Tú dices.

== askm bark any cool=3
mara: Dark, please.
  > Oscuridad, por favor.
== askm~2
mara: Fenn. Now.
  > Fenn. Ahora.
== askm~3
mara: Lights out.
  > Apaga.

== askj bark any cool=3
jonah: Dark! Dark dark dark!
  > ¡Oscuridad! ¡Ya, ya, ya!
== askj~2
jonah: Goodnight, everyone!
  > ¡Buenas noches a todos!

== trips bark any cool=9
fenn radio: It's going. Be furniture.
  > Ya se bota. Hagan de mueble.
== trips~2
fenn radio: Bright in two. Stand behind something.
  > Luz en dos. Escóndanse detrás de algo.
== trips~3
fenn radio: Here it comes. Sorry about your eyes.
  > Ahí viene. Perdón por los ojos.

== gdark bark any cool=11
guard: Form eleven! Loss of light!
  > ¡Formato once! ¡Pérdida de luz!
== gdark~2
guard: Is it the bulb? Who's got the bulb?
  > ¿Es el foco? ¿Quién trae el foco?
== gdark~3
guard: Nobody move! ... Who moved?
  > ¡Que nadie se mueva! ... ¿Quién se movió?
== gdark~4
guard: I don't like this one, Kevin.
  > Este turno no me gusta, Kevin.

== spotted chat once
stroud loud: Please be advised that you have been seen. You may be seen again.
  > Se les informa que han sido vistos. Podrían volver a serlo.

== table chat once
jonah: He's got a tablecloth on it.
  > Le puso mantel.
mara: Leave the table alone.
  > Deja la mesa en paz.

# --- the cabin
== door1 story
jonah: Fenn! It's us!
  > ¡Fenn! ¡Somos nosotros!
fenn: Password.
  > Contraseña.
mara: We never agreed a password.
  > Nunca acordamos una contraseña.
fenn: That's exactly what Bastion would say.
  > Justo eso diría Bastion.
? 12
- Ten past four -> wrongtime
  > Las cuatro y diez
- Please -> wrongplease
  > Por favor
* It's Mara, and the other one -> right1
  > Soy Mara, y el otro

== door2 story
? 12
- Nell sent soup -> wrongsoup
  > Nell mandó sopa
- Open the door, Fenn -> wrongopen
  > Abre la puerta, Fenn
* Jonah got lost in an elevator once -> right2
  > Jonah se perdió una vez en un ascensor

== door3 story
fenn: Last go. Think about who's standing next to you.
  > Última oportunidad. Piensa en quién está a tu lado.
? 12
- Jonah is afraid of geese -> right3
  > Jonah les tiene miedo a los gansos
* Jonah failed his driving test. Four times -> right4
  > Jonah reprobó el examen de manejo. Cuatro veces

== wrongtime
fenn: Too good. Someone smart would try that.
  > Demasiado buena. Alguien listo probaría esa.
== wrongplease
fenn: Now I know you're not Mara.
  > Ahora sé que no eres Mara.
== wrongsoup
[wait 0.8]
fenn: ... What kind?
  > ... ¿De qué?
mara: Fenn.
  > Fenn.
fenn: No. Has to be the password.
  > No. Tiene que ser la contraseña.
== wrongopen
fenn: You'd be amazed how many people try that one.
  > No te imaginas cuánta gente prueba con esa.

== right1
[do opened]
jonah: "The other one"?
  > ¿«El otro»?
fenn: That's Mara all right.
  > Sí, esa es Mara.
== right2
[do opened]
fenn: Correct.
  > Correcto.
jonah: It had two doors! Nobody said it had two doors!
  > ¡Tenía dos puertas! ¡Nadie me dijo que tenía dos puertas!
== right3
[do opened]
fenn: Correct.
  > Correcto.
jonah: They've got teeth on their TONGUES, Fenn.
  > Tienen dientes en la LENGUA, Fenn.
== right4
[do opened]
fenn: Correct.
  > Correcto.
jonah: Three! The fourth one I was early!
  > ¡Tres! ¡La cuarta llegué temprano!

# --- the train
== train story
stroud loud: Please be advised that this platform is closed. It has been closed since nineteen forty-five.
  > Se les informa que este andén está cerrado. Está cerrado desde mil novecientos cuarenta y cinco.
fenn: There's a train coming around. It doesn't stop. If it's between us and him, that's ninety seconds.
  > Viene un tren dando la vuelta. No para. Si queda entre él y nosotros, son noventa segundos.
mara: Other side of the track. Now.
  > Al otro lado de la vía. Ya.
jonah: Nobody should ever do this.
  > Esto no lo debe hacer nadie nunca.
mara: Nobody. Run.
  > Nadie. Corre.

== across story
jonah: He's waving a form at the train.
  > Le está enseñando un formato al tren.
fenn: Which one?
  > ¿Cuál?
jonah: All of them, I think.
  > Creo que todos.

== late story
mara: It's gone past. They're coming over.
  > Ya pasó. Vienen para acá.
fenn: That was the ninety seconds. We've got none now.
  > Esos eran los noventa segundos. Ya no tenemos ninguno.

== tunnel1 chat
jonah: So that's what you look like.
  > Así que así te ves.
fenn: Don't describe me to anybody.
  > No me describas con nadie.
jonah: You're smaller than your voice.
  > Eres más chico que tu voz.
fenn: Everyone's smaller than my voice.
  > Todo el mundo es más chico que mi voz.

== tunnel2 chat
fenn: Is it always this much running?
  > ¿Siempre se corre tanto?
mara: Yes.
  > Sí.
fenn: You sound so calm on the radio.
  > En el radio suenan tan tranquilos.
mara: I turn it off to breathe.
  > Lo apago para respirar.

== end story
! Fenn read the power meter. The vault on floor 94 wakes up once a night, for one minute, at ten past four.
  > Fenn leyó el medidor. La bóveda del piso 94 despierta una vez cada noche, un minuto, a las cuatro y diez.
! That is the time on the clock in Walter's car. He left it there for them to see.
  > Es la hora del reloj en el auto de Walter. La dejó ahí para que la vieran.
jonah: Evening. Lovely evening. Mind the soot.
  > Buenas noches. Qué linda noche. Cuidado con el hollín.
someone: Is the train delayed?
  > ¿Viene retrasado el tren?
fenn: Since nineteen forty-five.
  > Desde mil novecientos cuarenta y cinco.
[wait 0.8]
stroud radio: Please be advised that this is not over.
  > Se les informa que esto no ha terminado.
[wait 1.2]
stroud radio: That's not a form. That's just me.
  > Eso no es un formato. Eso lo digo yo.
[wait 1.4]
fenn: I read his meter, by the way.
  > Por cierto, le leí el medidor.
mara: And?
  > ¿Y?
fenn: The vault on ninety-four sleeps all day. No power at all. Then once a night it wakes up, for one minute.
  > La bóveda del noventa y cuatro duerme todo el día. Sin nada de luz. Y una vez cada noche despierta, un minuto.
jonah: When?
  > ¿A qué hora?
fenn: Ten past four.
  > A las cuatro y diez.
[wait 2.4]
mara: He didn't break that clock.
  > Él no descompuso ese reloj.
[wait 1]
jonah: Odell's tried to fix it eleven times.
  > Odell lo ha querido arreglar once veces.
mara: He left it where we'd look at it. Every day. For six years.
  > Lo dejó donde lo viéramos. Todos los días. Seis años.
`);
