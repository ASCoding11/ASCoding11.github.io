/* Walter's postcards (js/story/cards.js). 'first' when Nell finds them, one scene a card (Walter reads what is on the back, Nell answers on the telephone), 'all' when the
   box is empty. Walter reads like a manual; what he means is what he leaves out. Nobody else speaks: either of the two may be out there. How to write: the top of js/talk.js. */
RP.Talk.write('cards', `
== first story
nell phone: I cleaned behind the freezer, hon. There's a shoebox. It's postcards. From Walter.
  > Limpié detrás del congelador, corazón. Hay una caja de zapatos. Son postales. De Walter.
nell phone: He never left New York in his life. So he sent me one every year. From New York.
  > Nunca en su vida salió de Nueva York. Así que me mandaba una cada año. Desde Nueva York.
nell phone: Go stand where he stood, and take the same picture. I want to hang them in pairs.
  > Párate donde se paró él y toma la misma foto. Quiero colgarlas en pares.

== flatiron story
[wait 2.6]
walter: Dear Nell. This building is thin because the street ran out. Weather fine. Walter.
  > Querida Nell. Este edificio es delgado porque se acabó la calle. Buen tiempo. Walter.
[wait 0.6]
nell phone: The weather was not fine. He came in here like a wet dog.
  > No hacía buen tiempo. Entró aquí como perro mojado.

== washingtonArch story
[wait 2.6]
walter: Dear Nell. It is an arch. You can go through it. I went through it. Walter.
  > Querida Nell. Es un arco. Se puede pasar por debajo. Pasé por debajo. Walter.
[wait 0.6]
nell phone: Then he came in and told me about it. Same words. Same order.
  > Luego vino y me lo contó. Las mismas palabras. En el mismo orden.

== bethesda story
[wait 2.6]
walter: Dear Nell. They have put an angel on the plumbing. I approve of that. Walter.
  > Querida Nell. Le pusieron un ángel a la tubería. Me parece bien. Walter.
[wait 0.6]
nell phone: That's the most religious he ever got.
  > Fue lo más religioso que se puso en la vida.

== bowBridge story
[wait 2.6]
walter: Dear Nell. A man was proposing here. I held his coat. She is thinking about it. Walter.
  > Querida Nell. Un hombre se le declaraba a una mujer. Le sostuve el abrigo. Ella lo está pensando. Walter.
[wait 0.6]
nell phone: She thought about it. They've got four grandkids. Walter still had the coat.
  > Lo pensó. Tienen cuatro nietos. Walter se quedó con el abrigo.

== brooklynBridge story
[wait 2.6]
walter: Dear Nell. A man offered to sell me this bridge. I asked to see the lock. Walter.
  > Querida Nell. Un señor me quiso vender este puente. Le pedí ver la cerradura. Walter.
[wait 0.6]
nell phone: He got him down to forty dollars. He didn't buy it. He just wanted to win.
  > Lo bajó a cuarenta dólares. No lo compró. Nomás quería ganar.

== grandCentral story
[wait 2.6]
walter: Dear Nell. Went to look at the trains. Did not take one. Is it soup tomorrow? Walter.
  > Querida Nell. Fui a ver los trenes. No tomé ninguno. ¿Mañana hay sopa? Walter.
[wait 0.8]
nell phone: ... It was always soup tomorrow. He knew that.
  > ... Mañana siempre había sopa. Él lo sabía.

== library story
[wait 2.6]
walter: Dear Nell. Millions of books. I asked for one on locks. They had heard of me. Walter.
  > Querida Nell. Millones de libros. Pedí uno sobre cerraduras. Ya habían oído de mí. Walter.
[wait 0.6]
nell phone: He took that as a compliment. He had it framed. The letter, with the ban.
  > Lo tomó como un cumplido. Lo enmarcó. El aviso, el de que no podía volver.

== timesSquare story
[wait 2.6]
walter: Dear Nell. Too loud to write. WALTER.
  > Querida Nell. Demasiado ruido para escribir. WALTER.
[wait 0.6]
nell phone: He hated it there. He went every New Year's Eve. He said somebody had to keep an eye on it.
  > Lo odiaba. Iba cada Año Nuevo. Decía que alguien tenía que vigilarlo.

== guggenheim story
[wait 2.6]
walter: Dear Nell. You start at the top, and it lets you down slowly. Walter.
  > Querida Nell. Empiezas hasta arriba, y te va bajando despacio. Walter.
[wait 1.2]
nell phone: That's not about the museum, is it? That's the year he stopped seeing you two.
  > Eso no es del museo, ¿verdad? Fue el año en que dejó de verlos a ustedes dos.

== columbusCircle story
[wait 2.6]
walter: Dear Nell. Every distance to New York is measured from here. You are four miles. Walter.
  > Querida Nell. Todas las distancias a Nueva York se miden desde aquí. Tú estás a seis kilómetros. Walter.
[wait 0.6]
nell phone: I walked it once, to prove him wrong. Four miles. I was furious.
  > Una vez lo caminé para demostrarle que no. Seis kilómetros. Me puse furiosa.

== rockefeller story
[wait 2.6]
walter: Dear Nell. They go around in a circle and pay for it. I drove around the block. Same thing. Walter.
  > Querida Nell. Dan vueltas en círculo y pagan por eso. Yo le di la vuelta a la cuadra. Es lo mismo. Walter.
[wait 0.6]
nell phone: He couldn't skate. He could've just said.
  > No sabía patinar. Me lo hubiera dicho y ya.

== diner story
[wait 2.6]
walter: Dear Nell. Ran out of city. Walter.
  > Querida Nell. Se me acabó la ciudad. Walter.
[wait 1.4]
nell phone: He wrote that one at my counter. He bought the stamp from me.
  > Esa la escribió en mi barra. Me compró a mí la estampilla.
[wait 0.8]
nell phone: That one goes in the middle.
  > Esa va en el centro.

== all story
[wait 1.5]
nell phone: Twelve and twelve. It covers the damp patch and everything.
  > Doce y doce. Hasta tapan la mancha de humedad.
nell phone: Come in and look when you're passing. Bring your appetite. It's soup.
  > Pasen a verlas cuando anden por aquí. Vengan con hambre. Hay sopa.
`);
