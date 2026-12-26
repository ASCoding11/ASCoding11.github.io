/*
 * 6. Shopping List: a taxi with a man in it, a rubbish truck with a crew, an armored van with a fence, and milk. How to write: the top of js/talk.js.
 * Saved for later: gusbridge (he told you about the raised road; mission 12), crewfed / crewrobbed (mission 10).
 */
RP.Talk.write('shopping-list', `
== open story
nell: It was in with his receipts. "Taxi. Something armored. Garbage truck. Milk. And a minute."
  > Estaba con sus recibos. «Taxi. Algo blindado. Camión de basura. Leche. Y un minuto».
jonah: Is that a plan or a week?
  > ¿Eso es un plan o una semana?
mara: It's what he thought he'd need and never went and got.
  > Es lo que creyó que iba a necesitar y nunca fue a buscar.
jonah: A minute of what?
  > ¿Un minuto de qué?
nell: It just says a minute, hon. He never got the milk either.
  > Nada más dice un minuto, mi vida. La leche tampoco la trajo.
[wait 0.5]
odell phone: There's a taxi outside Nell's with its engine running. I'm only mentioning it.
  > Hay un taxi afuera de lo de Nell con el motor andando. Yo nomás lo menciono.

== gus story
gus: Airport.
  > Al aeropuerto.
jonah: ... Hello.
  > ... Hola.
gus: You're not the same fella.
  > Tú no eres el mismo señor.
jonah: Shift change.
  > Cambio de turno.
gus: My flight's at four. My daughter's getting an award. For accounting. Don't laugh.
  > Mi vuelo es a las cuatro. A mi hija le dan un premio. De contabilidad. No te rías.
jonah: I'm not laughing.
  > No me río.
gus: You can laugh a little.
  > Puedes reírte un poquito.

== gus2 story
gus: You brake late. I like that. Shows you trust the thing.
  > Frenas tarde. Me gusta. Se ve que confías en la máquina.
? 14
- Ask what he does -> gusjob
  > Preguntarle a qué se dedica
- Put him out here, politely -> gusout
  > Bajarlo aquí, con educación
* Keep driving -> gusjob
  > Seguir manejando

== gusjob
gus: I inspect the bridges. All of them. Forty years. On Friday they retired me.
  > Yo inspecciono los puentes. Todos. Cuarenta años. El viernes me jubilaron.
gus: On Monday they shut every one. For inspection. So who's inspecting them?
  > El lunes los cerraron todos. Por inspección. ¿Y quién los inspecciona?
jonah: What's wrong with them?
  > ¿Qué tienen?
gus: Nothing! I know every rivet! It's that raised road by the river I'd worry about.
  > ¡Nada! ¡Conozco cada remache! La que me preocupa es la autopista elevada del río.
gus: It'll hold anything, if you don't stop. I wrote that down in 1988. Nobody's ever read it.
  > Aguanta lo que sea, si no te paras. Lo escribí en 1988. Nadie lo ha leído nunca.
[save gusbridge]

== gusout
jonah: Sir, this taxi's being... inspected.
  > Señor, este taxi está en... inspección.
gus: By who?
  > ¿De quién?
jonah: By me. Later.
  > Mía. Más tarde.
gus: I inspected things for forty years. That's not how we said it.
  > Yo inspeccioné cosas cuarenta años. No se decía así.
[do out]

== gusend story
gus: This isn't the airport.
  > Esto no es el aeropuerto.
jonah: No. But there's a boat from right there. The bridges are shut.
  > No. Pero de ahí mismo sale un barco. Los puentes están cerrados.
gus: Don't you talk to me about the bridges.
  > A mí no me hables de los puentes.
gus: What do I owe you?
  > ¿Cuánto te debo?
jonah: Tell her congratulations.
  > Felicítela de mi parte.

== between chat
mara phone: Who was the man in the back?
  > ¿Quién era el señor de atrás?
jonah: Gus. Bridges. His daughter's won an award.
  > Gus. Puentes. A su hija le dieron un premio.
mara phone: You stole a taxi and got to know the passenger.
  > Te robaste un taxi y te hiciste amigo del pasajero.
jonah: He started it.
  > Empezó él.
== between2 chat
jonah: There's garbage on every corner. How do I find one truck?
  > Hay basura en cada esquina. ¿Cómo encuentro un solo camión?
mara phone: Look for the corners with no garbage.
  > Busca las esquinas sin basura.
== between3 chat
nell phone: They'll be hungry, that crew. They start at five.
  > Esa cuadrilla ha de tener hambre. Empiezan a las cinco.
jonah: Are you telling me how to rob them?
  > ¿Me estás diciendo cómo robarles?
nell phone: I'm telling you they like the pastrami.
  > Te estoy diciendo que les gusta el pastrami.

== crew story
crew: Morning. That couch outside the library. Is it yours?
  > Buenas. Ese sofá afuera de la biblioteca. ¿Es tuyo?
jonah: No.
  > No.
crew: Pity. It's been there two years. We think it's overdue.
  > Lástima. Lleva dos años ahí. Creemos que lo tenían que devolver.
? 0
- Offer them Nell's lunch for the truck -> lunch
  > Ofrecerles el almuerzo de Nell por el camión
- Say the truck's been recalled -> recall
  > Decir que el camión tiene un defecto de fábrica
- Just get in and go -> grabit
  > Subirte y arrancar

== lunch
jonah: What would you want for a loan of the truck?
  > ¿Qué pedirían por prestarme el camión?
crew: What've you got?
  > ¿Qué traes?
jonah: Three of Nell Haskins's pies.
  > Tres pays de Nell Haskins.
[wait 0.8]
crew: Clutch sticks in second. Don't use the back while it's humming.
  > El embrague se atora en segunda. No uses la parte de atrás cuando zumba.
[save crewfed]
[do given]

== recall
jonah: Recall. It's the... lifter. They fall off.
  > Aviso de fábrica. Es el... ascensor. Se caen.
crew: It's held on with my belt.
  > Está amarrado con mi cinturón.
jonah: That's exactly what they said.
  > Eso mismo dijeron.
crew: ... Can I have my belt?
  > ... ¿Me das mi cinturón?
[do given]

== grabit
crew: Hey! HEY! That's full!
  > ¡Oye! ¡OYE! ¡Va lleno!
[save crewrobbed]
[do taken]

== truckride chat
jonah: It handles like a building.
  > Se maneja como un edificio.
odell phone: Did you get the milk?
  > ¿Trajiste la leche?
jonah: I'm in a garbage truck, Odell.
  > Voy en un camión de basura, Odell.
odell phone: There's stores.
  > Hay tiendas.
[wait 1.4]
mara phone: What would he want a garbage truck for?
  > ¿Para qué querría él un camión de basura?
jonah: Nobody stops one. Nobody even looks at one.
  > Nadie los para. Nadie siquiera los mira.
mara phone: ... That's pretty smart.
  > ... Eso es bastante listo.
jonah: Me or him?
  > ¿Yo o él?
mara phone: I'll think about it.
  > Lo voy a pensar.

# --- "and a minute": the loft behind the clock of Grand Central (js/rooms/high.js) and Ida, who has kept one for him
== clock story
odell phone: "And a minute." I know what that is, now. It's six feet long and it's made of brass.
  > «Y un minuto». Ya sé qué es. Mide casi dos metros y es de bronce.
jonah: A minute hand?
  > ¿Un minutero?
odell phone: There's a spare one behind the big clock. He went up there once and asked for it.
  > Hay uno de repuesto detrás del reloj grande. Una vez subió a pedirlo.
jonah: He asked?
  > ¿Lo pidió?
odell phone: I know. I was worried about him too.
  > Ya sé. A mí también me preocupó.

== ida story
ida: You're late.
  > Llegas tarde.
jonah: ... For what?
  > ... ¿A qué?
ida: Nobody climbs up here but the repairman. I called him in 1988.
  > Aquí nadie sube más que el del taller. Lo llamé en 1988.
? 12
- Say you're the repairman -> idafix
  > Decir que eres el del taller
- Say you came to borrow a minute -> idaask
  > Decir que vienes a pedir un minuto prestado
* Say nothing and look at the brass hand -> idalook
  > No decir nada y mirar la manecilla
jonah: What did he want it for?
  > ¿Para qué la quería?
ida: Every train downstairs leaves one minute late. On purpose. So people make it.
  > Allá abajo, todos los trenes salen un minuto tarde. A propósito. Para que la gente alcance.
ida: He said he'd been one minute short his whole life, and he'd heard we had extra.
  > Dijo que toda la vida le había faltado un minuto, y que había oído que aquí sobraban.
[wait 0.8]
jonah: Did you give it to him?
  > ¿Se lo dio?
ida: I said come back when you need it. I've polished it every Friday since.
  > Le dije: vuelve cuando lo necesites. Desde entonces la pulo todos los viernes.
ida: Open the window for me, down in the six. My knees don't do it anymore. Then it's yours.
  > Ábreme la ventana, la que está en el seis. Mis rodillas ya no pueden. Y es tuya.

== idafix
jonah: That's me. Sorry. Traffic.
  > Soy yo. Perdón. El tráfico.
ida: With that face? You're Walter's boy. He told me the same lie, on the same spot.
  > ¿Con esa cara? Eres el hijo de Walter. Me dijo la misma mentira, ahí mismo.

== idaask
jonah: I came to borrow a minute.
  > Vengo a pedir un minuto prestado.
ida: ... That's just how he said it. You're Walter's boy.
  > ... Así mismo lo dijo él. Tú eres el hijo de Walter.

== idalook
ida: Everybody looks at it. Only one man ever asked. You've got his ears.
  > Todos la miran. Solo un hombre la pidió. Tienes sus orejas.

== idaview story
[wait 1.2]
jonah: ... That's the whole of Park Avenue.
  > ... Se ve toda la Avenida Park.
ida: Forty-four years. Everybody down there thinks they're late.
  > Cuarenta y cuatro años. Todos allá abajo creen que llegan tarde.
ida: Mind my milk, on the ledge. Coldest spot in the building.
  > Cuidado con mi leche, en la cornisa. Es el lugar más frío del edificio.

== idamilk bark once
ida: Take it. I always end up drinking it alone.
  > Llévatela. Siempre termino tomándomela sola.

== minute story
jonah: It's heavier than it looks.
  > Pesa más de lo que parece.
ida: A minute always is.
  > Un minuto siempre pesa más.
[wait 0.6]
ida: He isn't coming back for it himself, is he?
  > Él ya no va a venir por ella, ¿verdad?
jonah: No. He'd have been late, anyway.
  > No. De todos modos habría llegado tarde.
ida: Tell him it was ready.
  > Dile que estaba lista.

== milk bark once
someone: Just the milk?
  > ¿Nada más la leche?
== yard story
mara: Six guards, one fence, one armored van. It's in the corner with its nose out.
  > Seis guardias, una reja, un camión blindado. Está en la esquina, de frente.
fenn radio: I can be Bastion. I've got their voice. It's mostly sighing.
  > Puedo ser Bastion. Ya me sé su voz. Casi todo es suspirar.
? 0
- Let Fenn order it out -> order
  > Que Fenn mande sacarlo
- I'll walk in and start it -> sneak
  > Entro caminando y lo arranco
- Straight through the fence -> smash
  > Directo por la reja

== order
fenn radio: Yard, this is Control. *Sigh.* Bring out the armored. Form nine.
  > Patio, aquí Control. *Suspiro.* Saquen el blindado. Formulario nueve.
bastion radio: What's form nine?
  > ¿Qué es el formulario nueve?
fenn radio: It's the one you should've had before I called.
  > El que ya deberían tener antes de que yo llamara.
bastion radio: ... Bringing it out now.
  > ... Ya va para allá.
[do ordered]

== sneak
mara: They look left when the ferry goes past. All of them. I've been counting.
  > Miran a la izquierda cuando pasa el ferry. Todos. Los estuve contando.
jonah phone: How often's the ferry?
  > ¿Cada cuánto pasa el ferry?
mara: Not often enough.
  > No tan seguido.

== smash
mara: That's a Jonah answer.
  > Esa es una respuesta de Jonah.
jonah phone: Thank you!
  > ¡Gracias!
mara: It was an observation.
  > Era una observación.
[do loudly]

== got story
mara: It's got a seat like a church bench and no mirrors.
  > Tiene un asiento de banca de iglesia y no tiene espejos.
odell phone: What's it got in the back?
  > ¿Qué trae atrás?
mara: Forms.
  > Formularios.

# --- the bank that takes her for its pickup: Fenn hears it, he waves, you stop or you don't
== bank1 chat
fenn phone: Mara? There's a bank on the scanner. Their pickup's late.
  > ¿Mara? Hay un banco en la radio. Su camioneta de valores no llega.
mara: Why are you telling me?
  > ¿Y por qué me lo cuentas?
fenn phone: What are you driving?
  > ¿Qué vas manejando?
mara: ... Oh, no.
  > ... Ay, no.
fenn phone: He's on the sidewalk, just ahead. He's got four bags. He's waving.
  > Está en la acera, más adelante. Trae cuatro bolsas. Te está haciendo señas.
== bank2 story
clerk: FINALLY! Four bags. Sign here, here, and here.
  > ¡POR FIN! Cuatro bolsas. Firme aquí, aquí y aquí.
? 9
- Sign -> banksign
  > Firmar
* We're full -> bankno
  > Vamos llenos
== banksign
mara: There.
  > Listo.
clerk: This just says "Walter".
  > Aquí nada más dice «Walter».
mara: That's what they call me.
  > Así me dicen.
[do signed]
clerk: Well, have a good day, Walter!
  > ¡Pues que tenga buen día, Walter!
== bankno
mara: Not today. We're full.
  > Hoy no. Vamos llenos.
clerk: But it's MONEY!
  > ¡Pero es DINERO!
mara: Everybody says that.
  > Todos dicen eso.
== bankpast chat
fenn phone: He's running after you. With the bags. He's actually really fast.
  > Va corriendo detrás de ti. Con las bolsas. Es bastante rápido.
== bankafter chat
fenn phone: Bastion's counting its vans. They've counted twice.
  > Bastion está contando sus camionetas. Ya las contaron dos veces.
mara: And?
  > ¿Y?
fenn phone: They're one short, both times.
  > Les falta una, las dos veces.
[do counted]

== home1 chat
jonah phone: You got the radio on?
  > ¿Traes la radio prendida?
mara: It's armored. It doesn't have a radio. It has a slot.
  > Está blindado. No tiene radio. Tiene una ranura.
[wait 1]
jonah phone: He used to sing in the car. Remember?
  > Él cantaba en el auto. ¿Te acuerdas?
mara: One song.
  > Una canción.
jonah phone: Half of one.
  > Media canción.
mara: The same half.
  > Siempre la misma mitad.

== home2 chat
jonah phone: Do you know the other half?
  > ¿Te sabes la otra mitad?
mara: I looked it up, once. It's not as good.
  > La busqué una vez. No es tan buena.

== home3 chat
jonah phone: What's it like to drive?
  > ¿Y qué tal se maneja?
mara: Like moving a bank.
  > Como mudar un banco.
[wait 1]
mara: A man at the lights just saluted me.
  > Un señor en el semáforo me hizo un saludo militar.
jonah phone: What did you do?
  > ¿Y qué hiciste?
mara: I saluted. What was I going to do?
  > Lo saludé. ¿Qué iba a hacer?
== home4 chat
odell phone: Somebody just called asking for their van.
  > Llamó alguien preguntando por su camioneta.
mara: What did you say?
  > ¿Qué le dijiste?
odell phone: I said what van. He said the gray one. I said define gray.
  > Le dije: ¿qué camioneta? Dijo: la gris. Le dije: defina gris.
[wait 0.8]
odell phone: He's gone to look it up.
  > Fue a buscarlo en el diccionario.

== end story
! They have the taxi, the armored truck and the garbage truck from Walter's list.
  > Ya tienen el taxi, el blindado y el camión de basura de la lista de Walter.
! It was a list for a robbery. He was going to do it alone, so he never did it.
  > Era la lista para un robo. Lo iba a hacer solo, y por eso nunca lo hizo.
odell: Taxi. Armored. Garbage. That's three things I'll have to deny knowing about.
  > Taxi. Blindado. Basura. Tres cosas que voy a tener que negar.
{?milk} jonah: And milk.
  > Y leche.
{?milk} odell: ... Two percent. Good boy.
  > ... Semidescremada. Buen muchacho.
{?!milk} odell: Where's the milk?
  > ¿Y la leche?
{?!milk} jonah: ... Traffic.
  > ... Tráfico.
mara: And what is THAT?
  > ¿Y ESO qué es?
jonah: A minute. A lady in a clock was keeping it for him.
  > Un minuto. Se lo guardaba una señora en un reloj.
[wait 0.8]
mara: He wrote a shopping list for a robbery, and he never did it. He never told us either.
  > Escribió la lista de compras de un robo que nunca hizo. Y nunca nos dijo.
nell: He was going to do it alone, hon. That's why he never did it.
  > Iba a hacerlo solo, mi vida. Por eso nunca lo hizo.
`);
