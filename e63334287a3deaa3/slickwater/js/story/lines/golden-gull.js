/*
 * 5. The Golden Gull, the first heist. Scout, plan in the van, one errand, then loud, clever or quiet. How to write: the top of js/talk.js.
 * Flags: lift, sky, desk, list, gull (photographed) · bear (Jonah bought one). [do bid 200] raises the price, [do nerve -1] is Hale's.
 */
RP.Talk.write('golden-gull', `
== open story
odell phone: Second floor. Brass seagull, ugly as sin. I lost it at cards in ninety-eight.
  > Segundo piso. Una gaviota de latón, fea como ella sola. La perdí a las cartas en el noventa y ocho.
mara: And we want it back because you miss it.
  > Y la queremos de vuelta porque la extrañas.
odell phone: Because your father asked to borrow it the week before. He never borrowed anything ugly.
  > Porque tu padre me la pidió prestada una semana antes. Y él nunca pedía prestado nada feo.
[wait 0.6]
odell phone: Look around. Take pictures. We can only use what you bring back.
  > Mira bien. Toma fotos. Solo podemos usar lo que traigas.

== piclift chat
mara: Service elevator. Goes from the loading bay to the second floor. Slowly.
  > Montacargas. Va del andén de carga al segundo piso. Despacio.
odell phone: Big enough for a gull?
  > ¿Cabe una gaviota?
mara: Big enough for a car.
  > Cabe un auto.

== picsky chat
mara: Skylight. One latch, painted shut in about 1960.
  > Tragaluz. Un solo pestillo, pintado encima desde 1960, más o menos.
odell phone: Can you open it?
  > ¿Lo puedes abrir?
mara: I can be patient at it.
  > Puedo tenerle paciencia.

== picdesk chat
mara: Guards' desk. Six names on the schedule. One of them's down as "Big Tony or cover".
  > Mesa de los guardias. Seis nombres en la lista. Uno dice «Tony el Grande o suplente».
odell phone: Who's cover?
  > ¿Quién es el suplente?
mara: Little Tony.
  > Tony el Chico.

== piclist chat
mara: Sale list. Lot 47, one gull. Anyone can bid. You need a paddle and a suit.
  > Lista de la subasta. Lote 47, una gaviota. Cualquiera puede pujar. Hace falta una paleta y un traje.
jonah phone: I've got a suit.
  > Yo tengo traje.
mara: You've got a wedding cake with sleeves.
  > Tienes un pastel de bodas con mangas.

== picgull story
hale: Dreadful, isn't she?
  > Es espantosa, ¿verdad?
mara: I've seen worse. Not often.
  > He visto peores. No muchas.
hale: Fourteen kilos of brass. I bought her because nobody else was being kind to her.
  > Catorce kilos de latón. La compré porque nadie más la trataba bien.
[wait 0.5]
hale: You're Walter's girl. I was so sorry to hear. Would you like a cookie?
  > Tú eres la hija de Walter. Lo sentí mucho, de verdad. ¿Quieres una galleta?
mara: You knew him?
  > ¿Lo conocía?
hale: He built me a door once. Best thing in the building.
  > Una vez me hizo una puerta. Lo mejor del edificio.
[wait 0.8]
hale: Do take two. They only throw them away.
  > Toma dos. Total, las tiran.

== enough chat
odell phone: That'll do to work with. Get more if you like. Van's around the corner.
  > Con eso ya hay para trabajar. Trae más si quieres. La camioneta está a la vuelta.

== plan story
! Hale owns the gull and the auction. He sells it to himself to get a clean receipt.
  > La gaviota y la subasta son de Hale. Se la vende a sí mismo para tener un recibo limpio.
jonah: He gave you a cookie?
  > ¿Te dio una galleta?
mara: Two.
  > Dos.
odell phone: Hale owns the gull, the auction and the fella holding the hammer. He's selling it to himself.
  > Hale es dueño de la gaviota, de la subasta y del que da los martillazos. Se la vende a sí mismo.
mara: So it gets a clean receipt. That's how he does it with houses.
  > Para que salga con recibo limpio. Así hace con las casas.
[wait 0.5]
jonah: All right. How do we steal a seagull?
  > Bueno. ¿Cómo se roba una gaviota?
[go choose]

== choose story
? 0
- {?lift} Loud: drive in, ride up, run -> goloud
  > A lo bruto: entrar, subir y correr
- {?list} Clever: Jonah bids for it -> goclever
  > Con maña: Jonah puja por ella
- {?sky} Quiet: Mara, the roof, tonight -> goquiet
  > En silencio: Mara, el techo, esta noche

== goloud story
jonah: The loading bay's got a shutter.
  > El andén de carga tiene cortina de metal.
mara: The van's got a front.
  > La camioneta tiene un frente.
odell phone: Not for long it doesn't. There's a fella on Second Avenue who'll weld a bar on. Tell him it's for a farm.
  > No por mucho. Hay un señor en la Segunda Avenida que suelda defensas. Dile que es para una granja.
[do plan loud]

== goclever story
jonah: I bid, I win, and then I don't pay.
  > Pujo, gano y luego no pago.
mara: And while they look for your money, I'm in the elevator with a gull and a spare.
  > Y mientras buscan tu dinero, yo estoy en el montacargas con una gaviota y una de repuesto.
jonah: We've got a spare?
  > ¿Tenemos una de repuesto?
odell phone: Garden center. Concrete. I've had it sprayed. Don't let anyone lick it.
  > Es de jardín. De cemento. La mandé pintar. Que nadie la lama.
[do plan clever]

== goquiet story
mara: One latch, two torches, and a floor that creaks.
  > Un pestillo, dos linternas y un piso que rechina.
jonah: What do I do?
  > ¿Y yo qué hago?
mara: Sit in the van.
  > Te sientas en la camioneta.
jonah: I'm good at that.
  > Eso me sale bien.
mara: You weren't last time.
  > La última vez no te salió.
[wait 1]
jonah: No.
  > No.
odell phone: There's window cleaners on Third. They'll have rope.
  > Hay limpiaventanas en la Tercera. Han de tener cuerda.
[do plan quiet]

# --- the errands
== weld story
someone: What's it for?
  > ¿Para qué es?
jonah: A farm.
  > Para una granja.
someone: What kind of farm?
  > ¿Qué clase de granja?
jonah: Gulls.
  > De gaviotas.
someone: ... You want it on the front, then.
  > ... Entonces la quiere al frente.

== suit story
seller: Sir would like something that says "money".
  > El señor quiere algo que diga «dinero».
jonah: Sir would like something that says "ask him later".
  > El señor quiere algo que diga «pregúntele después».
? 0
- The navy one
  > El azul marino
- The green velvet one -> velvet
  > El de terciopelo verde
seller: And a paddle, for the sale? A hundred and nineteen people have asked. Here's one-twenty.
  > ¿Y una paleta para la subasta? Ya la pidieron ciento diecinueve personas. Tenga la ciento veinte.

== velvet
[set velvet]
seller: Nobody has ever bought the green velvet one.
  > Nadie ha comprado nunca el de terciopelo verde.
jonah: Then nobody's described it to the police.
  > Entonces nadie se lo ha descrito a la policía.

== rope story
mara: Forty yards. Good knots. Somebody here has been a sailor or a worrier.
  > Cuarenta metros. Buenos nudos. Aquí alguien fue marinero o muy nervioso.
odell phone: Leave them something.
  > Déjales algo.
mara: I left two cookies.
  > Les dejé dos galletas.

# --- loud
== ram story
jonah: Bar's on. Mara, are you strapped in?
  > Ya está la defensa. Mara, ¿traes el cinturón?
mara: I'm lying on the floor. Go.
  > Estoy acostada en el piso. Dale.

== ram1 chat
mara: Jonah. You know your blinker's on.
  > Jonah. Llevas puesta la direccional.
jonah: I'm turning.
  > Voy a doblar.
mara: We're about to drive through a wall.
  > Estamos por atravesar una pared.
jonah: On the left. Yes.
  > A la izquierda. Sí.
== ram2 chat
mara: How thin did you say this shutter was?
  > ¿Qué tan delgada dijiste que era esa cortina?
jonah: It wobbled in the wind.
  > Se movía con el viento.
mara: How much wind?
  > ¿Cuánto viento?

== inside story
guard: You can't park there!
  > ¡No se puede estacionar ahí!
jonah: Two minutes!
  > ¡Dos minutitos!
mara radio: Ninety seconds. Then it's Patrol. Elevator, second floor, go.
  > Noventa segundos. Luego llega la Patrulla. Montacargas, segundo piso, corre.

== gotloud story
jonah: Oh, she's heavy. Oh, she's horrible.
  > Uy, cómo pesa. Uy, qué fea es.
mara radio: Forty seconds. Bring her down.
  > Cuarenta segundos. Bájala.

== stuck story
[wait 0.6]
jonah: Mara? The elevator's stopped.
  > ¿Mara? Se paró el montacargas.
mara radio: Where?
  > ¿Dónde?
jonah: Between two and "I don't like this".
  > Entre el dos y el «esto no me gusta».
mara radio: There's a brake lever. Red. By your knee.
  > Hay una palanca de freno. Roja. Junto a tu rodilla.
jonah: It says "never".
  > Dice «jamás».
mara radio: Never what?
  > ¿Jamás qué?
jonah: Just "never".
  > Nada más «jamás».

== unstuck story
jonah: AAAAAH.
  > ¡AAAAAH!
[wait 0.5]
jonah: Ground floor.
  > Planta baja.

# --- clever
== sale story
auctioneer loud: Lot 47. A seagull. In brass. I'm told it's brass. Who'll start me at two hundred?
  > Lote 47. Una gaviota. De latón. Me dicen que es latón. ¿Quién me da doscientos?
{?velvet} auctioneer loud: The gentleman dressed as a sofa. Thank you, sir.
  > El caballero vestido de sofá. Gracias, señor.
{?!velvet} auctioneer loud: The gentleman with paddle one-twenty. Thank you, sir.
  > El caballero de la paleta ciento veinte. Gracias, señor.
[do bid 200]

== bid1 story
hale: Four hundred.
  > Cuatrocientos.
[do bid 200]
mara radio: He wants it. He doesn't want people to notice he wants it. Use that.
  > La quiere. Lo que no quiere es que se note. Aprovecha eso.
? 10
- Five hundred
  > Quinientos
- A thousand, loudly -> loud1
  > Mil, bien fuerte
* Say it's for your grandma -> gran
  > Decir que es para tu abuela

== loud1
[do bid 600]
[do nerve -1]
[do eyes 1]
jonah: A thousand!
  > ¡Mil!
auctioneer loud: A thousand! For that! ... For this fine piece!
  > ¡Mil! ¡Por eso! ... ¡Por esta fina pieza!

== gran
[do bid 100]
[do nerve -1]
jonah: Five hundred. It's for my grandma. It looks like her.
  > Quinientos. Es para mi abuela. Se le parece.
guest: Awww!
  > ¡Ayyy!
hale: ... How sweet.
  > ... Qué lindo.

== bid2 story
hale: Twelve hundred. For charity.
  > Mil doscientos. Para la caridad.
[do bid 200]
? 10
- Fifteen hundred. For the same charity -> same
  > Mil quinientos. Para la misma caridad
- Ask which charity -> which
  > Preguntar cuál caridad
* Scratch your nose -> itch
  > Rascarte la nariz
[do bid 300]

== same
[do nerve -1]
[do eyes 1]
jonah: Fifteen hundred. Same charity. What a coincidence.
  > Mil quinientos. La misma caridad. Qué casualidad.

== which
[do nerve -2]
jonah: Which charity?
  > ¿Cuál caridad?
hale: It's... for birds.
  > Una... de aves.
guest: Which birds?
  > ¿Cuáles aves?

== itch
[do bear]
jonah: Sorry. Itch.
  > Perdón. Comezón.
auctioneer loud: Fifteen hundred! Thank you, sir!
  > ¡Mil quinientos! ¡Gracias, señor!

== nose story
auctioneer loud: And lot 48 to the gentleman scratching his nose! One stuffed bear!
  > ¡Y el lote 48 para el caballero que se rasca la nariz! ¡Un oso disecado!
jonah: What?
  > ¿Qué?
mara radio: What did you do?
  > ¿Qué hiciste?
jonah: I had an itch. We've got a bear.
  > Me picaba. Tenemos un oso.

== bid3 story
hale: Three thousand.
  > Tres mil.
[do bid 1500]
mara radio: He's rubbing his ring. He's nearly done.
  > Se está frotando el anillo. Ya casi se rinde.
? 10
- Three thousand and one -> one
  > Tres mil uno
- Wave at him and smile -> smile
  > Saludarlo y sonreír
* Ten thousand -> ten
  > Diez mil

== one
[do bid 1]
[do nerve -1]
jonah: Three thousand and one.
  > Tres mil uno.
guest: Can he do that?
  > ¿Eso se puede?
auctioneer loud: I'm afraid he can.
  > Me temo que sí.

== smile
[do bid 500]
[do nerve -2]
jonah: Three and a half. He gave my sister a cookie, you know. Lovely man.
  > Tres mil quinientos. Le dio una galleta a mi hermana, ¿saben? Un encanto.
hale: ... Your sister.
  > ... Su hermana.
[do eyes 1]

== ten
[do bid 7000]
[do nerve -1]
[do eyes 2]
jonah: Ten thousand!
  > ¡Diez mil!
mara radio: Jonah. That's all the money there is.
  > Jonah. Eso es todo el dinero que existe.

== won story
hale: No. No, let him have it. I hope your grandmother enjoys it.
  > No. No, que se la quede. Espero que su abuela la disfrute.
auctioneer loud: Sold! If the gentleman would come and pay?
  > ¡Vendida! ¿El caballero pasa a pagar?
jonah: Mara. They've used the word "pay".
  > Mara. Dijeron la palabra «pagar».

== rumbled story
hale: Forgive me. Would somebody check that gentleman's bank? And his face?
  > Disculpen. ¿Alguien puede revisar el banco de ese caballero? ¿Y su cara?
jonah: Mara, I'm being looked at.
  > Mara, me están mirando.
mara radio: Then be quick about being arrested. I'm at the elevator.
  > Entonces que te arresten rápido. Estoy en el montacargas.

== swap story
mara: One gull out, one gull in. This one's lighter. And it's got a price on its foot.
  > Sale una gaviota, entra otra. Esta pesa menos. Y trae el precio en la pata.
jonah radio: They want two forms of identification.
  > Quieren dos identificaciones.
mara: Do you have one?
  > ¿Tienes una?
jonah radio: I've got a library card for a dog.
  > Tengo la credencial de biblioteca de un perro.

== walk story
mara: Got her. Walk out. Don't run. People who run have done something.
  > La tengo. Salgan caminando. Sin correr. El que corre es que hizo algo.

== noticed story
guard: Miss? Miss, is that bag... beaked?
  > ¿Señorita? Señorita, ¿esa bolsa tiene... pico?

== walktip story
mara: They look at whoever runs. So: slow, and not right past their noses.
  > Miran al que corre. Así que despacio, y sin pasarles por la nariz.

# --- quiet
== roof story
marlow: Evening.
  > Buenas noches.
mara: ... Evening.
  > ... Buenas noches.
marlow: I come up here for the view. There's an office window over there I like to look at.
  > Subo por la vista. Allá hay una ventana de oficina que me gusta mirar.
mara: Hale's.
  > La de Hale.
marlow: And you?
  > ¿Y usted?
? 12
- Cleaning the skylight -> clean
  > Limpiando el tragaluz
- Same view -> view
  > La misma vista
* Say nothing
  > No decir nada
marlow: Well. I'm off duty for another forty minutes. After that I'd have to have seen you.
  > Bueno. Me quedan cuarenta minutos libres. Después ya tendría que haberla visto.

== clean
mara: Cleaning the skylight.
  > Limpiando el tragaluz.
marlow: At one in the morning.
  > A la una de la mañana.
mara: It's dirtier then.
  > A esa hora está más sucio.

== view
mara: Same view.
  > La misma vista.
marlow: Coffee? It's terrible.
  > ¿Café? Está horrible.
mara: No, thank you.
  > No, gracias.
marlow: No. I wouldn't.
  > No. Yo tampoco lo tomaría.

== floor story
mara: Two torches. I can hear the floor from here.
  > Dos linternas. Desde aquí oigo el piso.
jonah radio: What's it saying?
  > ¿Qué dice?
mara: "Slowly."
  > «Despacio».

== creak bark any cool=7
guard: Is that you, Tony?
  > ¿Eres tú, Tony?
== creak~2
guard: This building's a hundred years old. It does that.
  > Este edificio tiene cien años. Hace esos ruidos.
== creak~3
guard: ... Tony?
  > ... ¿Tony?

== plate story
mara: There's a plate under her. It knows what she weighs. There's sugar by the tea things, in kilo bags.
  > Tiene una placa debajo. Sabe cuánto pesa. Junto al té hay azúcar, en bolsas de un kilo.
jonah radio: What does she weigh?
  > ¿Cuánto pesa?
? 0
- Twelve bags -> wrong
  > Doce bolsas
- Fourteen bags -> right
  > Catorce bolsas
- Seventeen bags -> wrong
  > Diecisiete bolsas

== right
mara: Fourteen. He told me himself. He was being charming.
  > Catorce. Me lo dijo él mismo. Se hacía el encantador.
[do plate 1]

== wrong
[wait 0.8]
mara: That's not it.
  > No era.
[do plate 0]

== alarm story
jonah radio: I can hear a bell. Is that a good bell?
  > Oigo una campana. ¿Es de las buenas?
mara: Start the van.
  > Arranca la camioneta.

== up story
mara: Got her. Back up the rope with fourteen kilos of bird.
  > La tengo. De vuelta por la cuerda con catorce kilos de pájaro.
jonah radio: I could come up.
  > Puedo subir.
mara: Stay with the van.
  > Quédate con la camioneta.
jonah radio: I'm with the van. I'm not going anywhere, Mara.
  > Estoy en la camioneta. No me voy a ningún lado, Mara.

# --- away
== away story
jonah: Is it in?
  > ¿Ya está?
mara: It's in. It's looking at me.
  > Ya está. Me está mirando.
{?bear} jonah: Where's the bear?
  > ¿Y el oso?
{?bear} mara: The bear's in front.
  > El oso va adelante.

== chat5 chat
jonah: Lost at cards. Who puts a gull on the table?
  > Perdida a las cartas. ¿Quién apuesta una gaviota?
mara: Who sees a gull and says "yes, that covers it"?
  > ¿Quién ve una gaviota y dice «sí, con eso alcanza»?
[wait 1.5]
jonah: You were good up there.
  > Estuviste muy bien allá.
mara: You were on time.
  > Llegaste a tiempo.
jonah: That's nice.
  > Qué amable.
mara: It was just a fact.
  > Es solo un dato.

== seen story
marlow radio: Marlow. Cancel the description. I don't need the description.
  > Aquí Marlow. Cancelen la descripción. No me hace falta.
scanner: Say again, detective?
  > ¿Puede repetir, detective?
marlow radio: I know who it is. I arrested her six years ago. She was polite about it.
  > Ya sé quién es. La arresté hace seis años. Fue muy educada.

== totram story
odell phone: Not the garage. They've had a look at the garage. Come to the tram.
  > Al taller no. Ya le echaron un ojo al taller. Vengan al teleférico.
jonah: The TRAM tram? Over the river?
  > ¿El teleférico? ¿El que cruza el río?
odell phone: Nobody follows you onto a tram. Where would they stand?
  > Nadie te sigue a un teleférico. ¿Dónde se pararía?

== chat6 chat
mara: How do we get a gull onto a tram?
  > ¿Cómo subimos una gaviota a un teleférico?
jonah: In New York? You carry it on.
  > ¿En Nueva York? Cargándola.
mara: ... Under a coat.
  > ... Debajo de un abrigo.
jonah: You carry it on, and you look tired.
  > La cargas, y pones cara de cansado.

== chat7 chat
mara: Forty years, and you've never been on it?
  > ¿Cuarenta años y nunca te has subido?
odell phone: I drive a tow truck. I like things where I can reach them.
  > Manejo una grúa. Me gusta tener las cosas al alcance de la mano.
[wait 1.2]
nell phone: He's scared of heights.
  > Le dan miedo las alturas.
odell phone: I'm not scared of HEIGHTS. Heights stay where they are.
  > No me dan miedo las ALTURAS. Las alturas no se mueven.

== end story
! The gull comes apart. Inside is a flat key, number 219, with no name on it.
  > La gaviota se desarma. Adentro hay una llave plana, número 219, sin nombre.
! Nobody knows yet what it opens.
  > Nadie sabe todavía qué abre.
[wait 1.5]
odell: All my life in this city, and I've never been on it.
  > Toda la vida en esta ciudad y nunca me había subido.
[do inside]
nell: You said it was for tourists.
  > Decías que era para turistas.
odell: It IS for tourists. Look at it.
  > ES para turistas. Mira nada más.
[wait 1.6]
odell: ... It's pretty good.
  > ... Está bastante bien.
[do inside]
nell: I brought Walter. He always said he'd ride it the day the car broke down.
  > Traje a Walter. Siempre dijo que se subiría el día que se descompusiera el auto.
odell: The car never broke down.
  > El auto nunca se descompuso.
[wait 1.8]
jonah: Is it supposed to swing like that?
  > ¿Es normal que se columpie así?
[do mara]
mara: Don't ask it questions.
  > No le hagas preguntas.
[do odell]
odell: All right. Hand her over. Hello, you ugly thing.
  > Bueno. Pásamela. Hola, fea.
nell: He means the gull, Jonah.
  > Se lo dice a la gaviota, Jonah.
[wait 0.8]
odell: Base unscrews. I never knew that. All that time I had the wrong end of it.
  > La base se desatornilla. Nunca lo supe. Siempre la agarré por el lado equivocado.
[do mara]
mara: It's a key. Flat. Number 219. No name on it.
  > Es una llave. Plana. Número 219. Sin nombre.
jonah: What does it open?
  > ¿Qué abre?
[wait 1.2]
[do inside]
nell: Why's everyone looking at the tin?
  > ¿Por qué todos miran la lata?
jonah: Force of habit.
  > Costumbre.
{?bear} odell: And who let the bear on?
  > ¿Y quién dejó subir al oso?
{?bear} mara: He had exact change.
  > Traía cambio exacto.
[wait 1]
[do away]
jonah: What do we do when we get there?
  > ¿Qué hacemos cuando lleguemos?
odell: Ride back.
  > Regresar.
mara: That's the whole plan?
  > ¿Ese es todo el plan?
odell: That's everybody's plan.
  > Es el plan de todo el mundo.
[wait 1.4]
`);
