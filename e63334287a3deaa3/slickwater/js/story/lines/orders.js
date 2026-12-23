/* Car orders for Odell (js/story/orders.js). Two scenes each: <id> on the telephone when you've got one, <id>-z at the garage when it went well. The shared ones for
   when it didn't are at the end. Only Odell speaks: either of the two may be driving. How to write: the top of js/talk.js. */
RP.Talk.write('orders', `
== hatch chat
odell phone: That'll do her. She's not fussy. She's in the back room with a cup of tea, practicing her face.
  > Le va a servir. No es exigente. Está atrás con un té, ensayando la cara.
== hatch-z chat
odell: It isn't even the same color. She says he'll never notice. She says that's the whole trouble.
  > Ni siquiera es del mismo color. Dice que él no se va a dar cuenta. Dice que ese es justo el problema.

== kids chat
odell phone: Mind the potholes. The little one's drawn a picture of it already. With no dents.
  > Cuidado con los baches. La más chiquita ya lo dibujó. Sin golpes.
== kids-z chat
odell: They've named it. It's called Greg. I don't get a say.
  > Ya le pusieron nombre. Se llama Greg. A mí no me preguntaron.

== fifty chat
odell phone: He's rung the bell twice already. He's wearing driving gloves. In my garage.
  > Ya tocó el timbre dos veces. Trae guantes de manejar. En mi taller.
== fifty-z chat
odell: Forty-nine and eleven hours. Look at him go. ... He's stalled it.
  > Cuarenta y nueve años y once horas. Míralo cómo sale. ... Se le apagó.

== mud chat
odell phone: Has it got mud on it? If it hasn't, find a puddle. I'm serious. He's an accountant.
  > ¿Tiene lodo? Si no, busca un charco. Es en serio. Es contador.
== mud-z chat
odell: He wants to know where the hay goes. I said the front seat.
  > Quiere saber dónde va el heno. Le dije que en el asiento de adelante.

== dog chat
odell phone: Check the back seat. Is there a dog? Check again.
  > Revisa el asiento de atrás. ¿Hay un perro? Revisa otra vez.
== dog-z chat
odell: Not a scratch, and no dog. You'd be amazed how rarely I get both.
  > Ni un rayón y ningún perro. No sabes lo raro que es que me traigan las dos cosas.

== trumpet chat
odell phone: Is that it I can hear? I'm four blocks from anywhere. That's beautiful.
  > ¿Eso que oigo es el auto? Estoy a cuatro cuadras de todo. Qué belleza.
== trumpet-z chat
odell: He's gone to park it under the kid's window. I feel bad for about a minute, usually.
  > Se fue a estacionarlo bajo la ventana del niño. Normalmente me siento mal como un minuto.

== dull chat
odell phone: What's it like? No, don't tell me. If you can remember it, it's no good.
  > ¿Cómo es? No, no me digas. Si te acuerdas, no sirve.
== dull-z chat
odell: Perfect. I looked straight at it and thought about lunch.
  > Perfecto. Lo miré de frente y me puse a pensar en el almuerzo.

== prom chat
odell phone: Slow on the corners. They've left a corsage here for you. For the chauffeur. That's you.
  > Despacio en las esquinas. Te dejaron una flor aquí. Para el chofer. O sea, tú.
== prom-z chat
odell: Look at that shine. I put a dollar in every ashtray, so they'll think the car likes them.
  > Mira ese brillo. Puse un dólar en cada cenicero, para que crean que le caen bien al auto.

== band chat
odell phone: The drummer's sitting on my workbench. He's drumming on it. Please hurry.
  > El baterista está sentado en mi mesa de trabajo. Está tocándola. Por favor, apúrate.
== band-z chat
odell: They've put me on the guest list. All of me. Plus one.
  > Me pusieron en la lista de invitados. Con todo y acompañante.

== moving chat
odell phone: Go easy. There's a lamp in it already. It's come a long way, that lamp.
  > Con cuidado. Ya trae una lámpara adentro. Esa lámpara viene de lejos.
== moving-z chat
odell: She's changed her mind again. Now HE'S moving in with HER. Same truck.
  > Cambió de idea otra vez. Ahora ÉL se muda con ELLA. El mismo camión.

== middle chat
odell phone: Is it a car, or more so? ... That's what I thought.
  > ¿Es un auto, o más que un auto? ... Eso pensé.
== middle-z chat
odell: He walked around it three times. Then he said "yes, but less". I'm keeping his deposit.
  > Le dio tres vueltas. Y luego dijo «sí, pero menos». Me quedo con su anticipo.

# --- when it didn't go so well
== late chat
odell: You just missed him. He took a cab. I'll find it a home, but not at that price.
  > Se acaba de ir. Tomó un taxi. Le voy a encontrar dueño, pero no a ese precio.
== late~2
odell: It's a lovely car. It was a lovely car ten minutes ago, too.
  > Es un auto precioso. Hace diez minutos también era precioso.
== dented chat
odell: I said not a mark on it. That's more mark than car.
  > Dije que sin una marca. Esto es más marca que auto.
== dented~2
odell: It'll polish out. The front will. I don't know what we do about the back.
  > Con cera se quita. Lo de adelante. Lo de atrás, no sé.
== behind chat
odell phone: You've got company. Lose them first. I've just mopped.
  > Vienes acompañado. Piérdelos primero. Acabo de trapear.
== behind~2
odell phone: Go around the block till they get bored. They do get bored.
  > Da vueltas a la cuadra hasta que se aburran. Sí se aburren.
`);
