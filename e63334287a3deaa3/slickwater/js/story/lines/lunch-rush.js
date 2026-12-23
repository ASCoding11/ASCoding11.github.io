/* 2. Lunch Rush. Mara walks into three offices behind a bag of soup. How to write: the top of js/talk.js. */
RP.Talk.write('lunch-rush', `
== open story
nell: Three lunches. Back door. The hot one's the soup, so it's all the hot one.
  > Tres almuerzos. Por atrás. La caliente es la sopa, o sea que todo está caliente.
mara: I said I'd help you with the lease, Nell. Not lunch.
  > Dije que te ayudaba con el contrato, Nell. No con el almuerzo.
nell: This is the lease. You want to know who bought your father's loan?
  > Esto es el contrato. ¿Quieres saber quién compró la deuda de tu padre?
nell: The office that sold it. The office that filed it. The lawyer who signed it.
  > La oficina que la vendió. La que la archivó. El abogado que la firmó.
mara: They all ordered soup.
  > Todos pidieron sopa.
nell: They all order soup. In thirty years, nobody's ever asked the soup for its name.
  > Todos piden sopa. En treinta años nadie le ha preguntado el nombre a la sopa.
[do go]

== open~2 story
nell: Three lunches, back door, and mind the soup.
  > Tres almuerzos, por atrás, y cuidado con la sopa.
[do go]

== ride chat
nell phone: How's the bike?
  > ¿Qué tal la bici?
mara: It's electric. It's cheating.
  > Es eléctrica. Es trampa.
nell phone: It's fourteen lunches a day in August, that's what it is. Have you talked to him?
  > Son catorce almuerzos al día en agosto, eso es. ¿Hablaste con él?
mara: I'm in traffic.
  > Estoy en el tráfico.
nell phone: You sound just like him.
  > Suenas igualita a él.

== mid1 chat
nell phone: He kept your room, by the way.
  > Te guardó tu cuarto, por cierto.
mara: I didn't ask.
  > No pregunté.
nell phone: He kept it full of tires. But he kept it.
  > Lo tenía lleno de llantas. Pero te lo guardó.
[wait 1.2]
mara: Winter tires?
  > ¿Llantas de invierno?
nell phone: All kinds, hon.
  > De todo tipo, mi vida.
== mid1b chat
nell phone: Is it still hot?
  > ¿Sigue caliente?
mara: It's soup, Nell. It's been four minutes.
  > Es sopa, Nell. Han pasado cuatro minutos.
nell phone: I'm not asking you. I'm asking the soup.
  > No te pregunto a ti. Le pregunto a la sopa.

== mid2 chat
nell phone: What have you been doing for money, all this time?
  > ¿Y de qué has vivido todo este tiempo?
mara: People lose their keys at two in the morning. I let them back in.
  > La gente pierde las llaves a las dos de la mañana. Yo les abro.
nell phone: Legally?
  > ¿Legalmente?
mara: It's their house, Nell.
  > Es su casa, Nell.
[wait 1.2]
nell phone: Your dad would've liked that.
  > A tu papá le habría gustado eso.
mara: He'd have said I was charging too little.
  > Habría dicho que cobro muy poco.

== soup bark any cool=20
nell phone: Was that the soup? That was the soup.
  > ¿Esa fue la sopa? Esa fue la sopa.
== soup~2
nell phone: They can drink it with a straw, I suppose.
  > Bueno, se la pueden tomar con popote.

== cold bark once
nell phone: That one'll be cold by now. They'll live. The tip won't.
  > Esa ya estará fría. Sobrevivirán. La propina no.

# --- one: the loan office, Chinatown
== loan story
mara: Second floor. Lights on, nobody home.
  > Segundo piso. Luces prendidas, nadie en casa.
nell phone: They'll be at their meeting. They have it at the bar.
  > Estarán en su reunión. La hacen en el bar.
mara: So who's the soup for?
  > ¿Y para quién es la sopa?
nell phone: The door, hon. Knock, wait, look patient. Then do what your father taught you.
  > Para la puerta, linda. Toca, espera, pon cara de paciencia. Y luego lo que te enseñó tu padre.

== lock bark once
mara: Four pins and a prayer. Dad did these with his eyes shut to show off.
  > Cuatro pernos y una oración. Papá las abría con los ojos cerrados, para presumir.

== loanbook story
mara: Here. Quill Garage. Sold in March, with nine others. Same street, same week.
  > Aquí. Taller Quill. Vendida en marzo, con otras nueve. La misma calle, la misma semana.
nell phone: Sold to who?
  > ¿Vendida a quién?
mara: "Assigned to M.H." That's a person or a very small country.
  > "Cedida a M.H." O es una persona o es un país muy chico.
nell phone: Any others you know?
  > ¿Alguna otra que conozcas?
[wait 0.7]
mara: Haskins. Diner and three floors over.
  > Haskins. Cafetería y tres pisos arriba.
[wait 1.2]
nell phone: Well. Next one's getting cold.
  > Bueno. La siguiente se enfría.

== ride2 story
nell phone: You went quiet.
  > Te quedaste callada.
mara: You didn't tell me they'd bought yours.
  > No me dijiste que también compraron la tuya.
nell phone: I was going to. I was going to bake something first.
  > Te lo iba a decir. Primero iba a hornear algo.
mara: How long do you have?
  > ¿Cuánto tiempo tienes?
nell phone: Same as Odell. End of the month. They're very tidy.
  > Lo mismo que Odell. Fin de mes. Son muy ordenados.
[wait 1.4]
nell phone: Your father used to say every lock's a question.
  > Tu padre decía que toda cerradura es una pregunta.
mara: He said every lock's a door that's been hurt.
  > Decía que toda cerradura es una puerta a la que lastimaron.
nell phone: That was after the wine.
  > Eso era después del vino.
[wait 1.8]
nell phone: He kept your chair, you know. At the counter. Six years I've been telling people it's broken.
  > Te guardó la silla, ¿sabes? En la barra. Seis años llevo diciéndole a la gente que está rota.
[wait 1.6]
mara: I'm on my way to City Hall.
  > Voy camino al Ayuntamiento.

# --- two: the records office
== records story
guard: Visitors need a pass.
  > Los visitantes necesitan un pase.
mara: It's lunch.
  > Es el almuerzo.
guard: Lunch needs a pass.
  > El almuerzo necesita un pase.
? 9
- It's for the man on three who shouts -> shouts
  > Es para el del tres, el que grita
- You keep it, then. It's hot soup -> keep
  > Quédesela usted. Es sopa caliente
* Where do I get a pass? -> form
  > ¿Dónde consigo un pase?

== shouts
guard: Hendricks? Oh, no. No, you go right up. Tell him I was very quick.
  > ¿Hendricks? Uy, no. No, suba nomás. Dígale que fui muy rápido.
[set pass]
[do pass]

== keep
guard: I can't accept... is that the chicken one?
  > No puedo aceptar... ¿es la de pollo?
mara: It's the chicken one.
  > Es la de pollo.
guard: Five minutes. I didn't see you. I was having soup.
  > Cinco minutos. Yo no la vi. Estaba tomando sopa.
[set pass]
[set nosoup]
[do pass]

== form
guard: From the pass office.
  > En la oficina de pases.
mara: Where's that?
  > ¿Dónde queda?
guard: Inside.
  > Adentro.
[wait 0.5]
mara: Right. There'll be a window.
  > Claro. Habrá una ventana.
[do nopass]

== windowin chat once
mara: Fire escape. Second floor. Nobody ever locks the way out.
  > Escalera de incendios. Segundo piso. Nadie le pone llave a la salida.

== lift bark once
mara: And somebody has left their pass on a tray. People are so kind.
  > Y alguien dejó su pase en una bandeja. Qué amable es la gente.

== deed story
mara: Quill Garage. Deed, transfer, and there's his signature on the last page.
  > Taller Quill. Escritura, traspaso, y ahí está su firma en la última página.
nell phone: So he did sign.
  > Entonces sí firmó.
mara: No. It says "Walter Quil". One L.
  > No. Dice "Walter Quil". Con una sola ele.
nell phone: He could be tired.
  > Podía estar cansado.
mara: He engraved his name on his sandwiches, Nell. He'd remember the L.
  > Grababa su nombre en los sándwiches, Nell. Se acordaría de la ele.
nell phone: Then somebody else wrote it.
  > Entonces la escribió otro.
mara: And filed it here so it looks real. Who's the lawyer?
  > Y la archivó aquí para que parezca real. ¿Quién es el abogado?

# --- three: the lawyer
== law story
desk: Sixth floor. Mr. Cole's in a mood. He's getting married.
  > Sexto piso. El señor Cole está de malas. Se casa.
mara: Congratulations to somebody.
  > Felicidades a alguien.

== doctor story
[do jonah]
jonah: Afternoon! Building inspector. Doctor... Hydrant.
  > ¡Buenas tardes! Inspector de edificios. Doctor... Hidrante.
desk: Doctor?
  > ¿Doctor?
jonah: Of buildings.
  > De edificios.
[wait 0.6]
mara: What are you doing here?
  > ¿Qué haces aquí?
jonah: Helping! Nell said you were alone.
  > ¡Ayudando! Nell dijo que estabas sola.
mara: I was. It was going really well.
  > Lo estaba. Iba muy bien.
? 8
- Wait by the door. Touch nothing -> touch
  > Espera en la puerta. No toques nada
- Go home, Jonah -> home
  > Vete a casa, Jonah
* (Walk past him) -> past
  > (Pasar de largo)

== touch
jonah: Touching nothing. I'm great at it.
  > No toco nada. Soy buenísimo en eso.
[do crash]
jonah: That was like that.
  > Eso ya estaba así.
== home
jonah: I've only got the one, and you're in it.
  > Solo tengo una, y tú estás en ella.
[wait 0.9]
mara: Then wait outside it.
  > Entonces espera afuera.
== past
jonah: Good talk! That's more than Tuesday!
  > ¡Buena charla! ¡Más que el martes!

== cole story
mara: Lunch, Mr. Cole.
  > El almuerzo, señor Cole.
cole phone: No, Mr. Hale, the originals never leave my wrist. Even at the altar, sir. Ha.
  > No, señor Hale, los originales no se sueltan de mi muñeca. Ni en el altar, señor. Ja.
cole: Just leave it with the girl. Oh. You're the girl. Leave it with yourself.
  > Déjelo con la chica. Ah. Usted es la chica. Déjelo con usted misma.
[wait 0.6]
mara: M.H. It isn't a person. It's a building.
  > M.H. No es una persona. Es un edificio.
nell phone: Meridian. Hale Meridian. Oh, that man.
  > Meridian. Hale Meridian. Ay, ese hombre.

== invite story
mara: He's getting married Saturday. Washington Square, under the arch.
  > Se casa el sábado. En Washington Square, bajo el arco.
{?tookinvite} mara: I appear to be invited.
  > Parece que estoy invitada.

== trouble story
desk phone: Mr. Cole? Did you order an inspector with your soup?
  > ¿Señor Cole? ¿Pidió un inspector con la sopa?
bastion radio: Lobby, we have a soup situation.
  > Recepción, tenemos una situación con una sopa.
mara: Doctor Hydrant.
  > Doctor Hidrante.
jonah phone: In my defense, it's a real word.
  > En mi defensa, es una palabra que existe.
[do hunt]

== walkout chat once
mara: Jacket off. Walk. People who run have done something.
  > Fuera la chaqueta. Camina. La gente que corre hizo algo.

== spotted bark any cool=15
bastion radio: That's her! That's the soup!
  > ¡Es ella! ¡Es la de la sopa!
== spotted~2
bastion radio: Ma'am! Ma'am, this is a verbal warning about lunch!
  > ¡Señora! ¡Señora, esta es una advertencia verbal sobre el almuerzo!

== end story
mara: Nell. What does a wedding cake cost?
  > Nell. ¿Cuánto cuesta un pastel de bodas?
nell phone: For you? A van.
  > ¿Para ti? Una camioneta.
jonah: Are we stealing a wedding?
  > ¿Vamos a robar una boda?
mara: Just the groom's briefcase.
  > Solo el maletín del novio.
[wait 0.8]
mara: And there's no "we". There's me, and there's a driver.
  > Y no hay "vamos". Estoy yo, y hay un chofer.
jonah: I'll take it.
  > Acepto.
[do end]
`);
