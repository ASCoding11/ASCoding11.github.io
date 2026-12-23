/* 1. Borrowed Time. Jonah brings his father's car to his father's funeral. How to write: the top of js/talk.js. */
RP.Talk.write('borrowed-time', `
# --- 0:00. Black; then Jonah under the dashboard
== open story
odell phone: Where are you?
  > ¿Dónde estás?
jonah: Traffic.
  > Tráfico.
[do show]
odell phone: It's your father's funeral, Jonah.
  > Es el funeral de tu padre, Jonah.
jonah: I know. I'm bringing his car.
  > Ya sé. Estoy llevando su auto.
odell phone: His car's impounded.
  > Su auto está en el depósito.
jonah: It's kind of impounded.
  > Está un poquito en el depósito.
[do start]
jonah: Come on, old lady. Come on, come on—
  > Vamos, viejita. Vamos, vamos—
[do catch]
pete: Hey. HEY! That's evidence! I think!
  > Oye. ¡OYE! ¡Eso es evidencia! ¡Creo!
[do go]

== open~2 story
jonah: Come on, old lady. Once more.
  > Vamos, viejita. Una vez más.
[do show]
[do start]
[wait 0.6]
[do catch]
pete: Hey! Not again!
  > ¡Oye! ¡Otra vez no!
[do go]

== gate bark once
jonah: Gate, gate, gate. Or the fence. The fence is thinner.
  > El portón, el portón. O la cerca. La cerca es más delgada.

== fence bark once
jonah: Sorry about the fence! Send it to Odell!
  > ¡Perdón por la cerca! ¡Mándensela a Odell!

# --- the Bastion truck
== truck chat
pete loud: Attention, green— gray— attention, car! This is a verbal warning!
  > ¡Atención, auto verde... gris... atención, auto! ¡Esto es una advertencia verbal!
jonah: Who gives them the microphone?
  > ¿Quién les da el micrófono?
odell phone: Why can I hear shouting?
  > ¿Por qué oigo gritos?
jonah: Mourners.
  > Dolientes.

== ram bark any cool=9
pete loud: I am now going to turn left!
  > ¡Ahora voy a doblar a la izquierda!
== ram~2
pete loud: Please maintain a safe distance from my truck!
  > ¡Por favor mantenga una distancia segura de mi camión!
== ram~3
pete loud: That's form two! You are on form two!
  > ¡Ese es el formulario dos! ¡Ya va por el formulario dos!
== ram~4
pete loud: You're making me spill things!
  > ¡Me está haciendo derramar cosas!

== truckdone chat
pete loud: Okay. I've hit a— I'm going to stay here. Form four.
  > Bueno. Le di a un... Yo me quedo aquí. Formulario cuatro.
jonah: Take care of yourself, buddy.
  > Cuídate, amigo.

# --- City Patrol
== patrol story
scanner radio: All cars, stolen vehicle on South Street. An old coupe. Gray.
  > A todas las unidades, vehículo robado en South Street. Un cupé viejo. Gris.
jonah: Gray?
  > ¿Gris?
odell phone: She's not gray. That's a month of dust.
  > No es gris. Es un mes de polvo.
odell phone: Get out of their sight and stay out. Or give her a wash.
  > Sal de su vista y quédate fuera. O dale una lavada.
[do hint]

== patrol~2 chat
scanner radio: Old gray coupe, last seen on the East Side.
  > Cupé gris viejo, visto por última vez en el lado este.
jonah: Still gray. Good.
  > Sigue gris. Qué bien.

== seen bark any cool=16
scanner radio: That's it! That's the gray coupe!
  > ¡Ese es! ¡Ese es el cupé gris!
== seen~2
scanner radio: I have eyes on the old car. It's moving very well for its age.
  > Tengo el auto viejo a la vista. Se mueve muy bien para su edad.

== nag bark any cool=35
odell phone: You can't outrun a radio. Turn a corner. Turn two.
  > No puedes ganarle a una radio. Dobla en una esquina. Mejor en dos.
== nag~2
odell phone: The wash on Allen Street's still open. She'd like that.
  > El lavadero de Allen Street sigue abierto. Le gustaría.

== wash story
jonah: Windows up. Dad, close your eyes.
  > Ventanas arriba. Papá, cierra los ojos.
[do wash]
[wait 2.2]
jonah: Oh, there you are. I forgot you were green.
  > Ah, ahí estás. Se me había olvidado que eras verde.
scanner radio: Any car: have you seen a gray coupe?
  > A cualquier unidad: ¿han visto un cupé gris?
scanner radio: Negative. Only a green one. Nice green one.
  > Negativo. Solo uno verde. Bonito, el verde.

== lost story
scanner radio: We've lost the coupe. It'll turn up. They always do.
  > Perdimos el cupé. Ya aparecerá. Siempre aparecen.
jonah: Odell? I'm through. Nobody behind me.
  > ¿Odell? Ya pasé. No viene nadie atrás.

== streets story
jonah: Who's there already?
  > ¿Quiénes llegaron ya?
odell phone: Everybody he owed money. It's a good turnout.
  > Todos a los que les debía dinero. Vino mucha gente.
jonah: Is there food?
  > ¿Hay comida?
odell phone: Nell's done sandwiches. She's cut the crusts off. She only does that when she's upset.
  > Nell hizo sándwiches. Les quitó los bordes. Solo lo hace cuando está triste.

# --- the way Walter wrote down: the drive that has to be worth driving
== plan story
odell phone: Don't come straight here.
  > No vengas directo para acá.
jonah: I'm late for a funeral, Odell.
  > Voy tarde a un funeral, Odell.
odell phone: She's stood for a month. Stop her now and she won't start again. Not with people watching.
  > Lleva un mes parada. Si la apagas ahora, ya no arranca. Y menos con gente mirando.
odell phone: Your father wrote down the way he wants to go. Drive it once. Warm her up.
  > Tu padre dejó escrito por dónde quiere ir. Haz el recorrido una vez. Que se caliente.
jonah: He planned his own traffic?
  > ¿Planeó su propio tráfico?
odell phone: "One. Broadway, past City Hall. Honk."
  > «Uno. Broadway, frente al Ayuntamiento. Toca la bocina.»
jonah: Honk why?
  > ¿Para qué?
odell phone: It just says honk.
  > Solo dice que la toques.

== napkins chat
jonah: I opened the glove box. There's forty napkins in here.
  > Abrí la guantera. Hay cuarenta servilletas.
odell phone: He used to say you never know.
  > Él decía que uno nunca sabe.
jonah: Never know what?
  > ¿Nunca sabe qué?
odell phone: He never said.
  > Eso nunca lo dijo.

== taxi chat
jonah: A taxi just let me in. On purpose.
  > Un taxi me acaba de dejar pasar. A propósito.
odell phone: Nobody cuts off a hearse.
  > Nadie se le cruza a un coche fúnebre.
jonah: She's not a hearse.
  > No es un coche fúnebre.
odell phone: She is today.
  > Hoy sí.

== ticket chat
jonah: There's a parking ticket up in the visor. It's older than I am.
  > Hay una multa en el parasol. Es más vieja que yo.
odell phone: He was going to fight that one.
  > Esa la iba a pelear.
jonah: Did he have a case?
  > ¿Tenía razón?
odell phone: He was parked on a hydrant. He had a hobby.
  > Estaba parado frente a un hidrante. Lo que tenía era un pasatiempo.

== clock story
odell phone: How does she sound?
  > ¿Cómo suena?
jonah: Like him. She coughs, then she blames you.
  > Como él. Tose y después te echa la culpa.
odell phone: That's the choke.
  > Es el ahogador.
jonah: The clock says ten past four. It's always ten past four.
  > El reloj dice las cuatro y diez. Siempre son las cuatro y diez.
odell phone: Eleven times I've had that clock out. Eleven. It's right twice a day, he'd say.
  > Once veces saqué ese reloj. Once. Acierta dos veces al día, decía él.

== hands chat
odell phone: Six years, and I bet your hands are still at five to one.
  > Seis años, y seguro sigues agarrando el volante a la una menos cinco.
jonah: You taught me that.
  > Eso me lo enseñaste tú.
odell phone: I taught you ten to two. Your father taught you five to one.
  > Yo te enseñé las dos menos diez. Tu padre te enseñó la una menos cinco.

== hoot story
{?hooted} odell phone: Was that you?
  > ¿Ese fuiste tú?
{?hooted} jonah: That was him.
  > Ese fue él.
{?!hooted} jonah: There. I honked. A policeman waved.
  > Listo. Toqué la bocina. Un policía me saludó.
odell phone: They fined him in there once. Forty dollars. He's honked ever since.
  > Ahí adentro lo multaron una vez. Cuarenta dólares. Desde entonces tocaba la bocina.
jonah: What for?
  > ¿Por qué lo multaron?
odell phone: Honking.
  > Por tocar la bocina.

== broadway chat
odell phone: "Two. Straight on. Don't let anybody in."
  > «Dos. Todo derecho. No dejes pasar a nadie.»
jonah: That's not a direction. That's just how he drove.
  > Esa no es una indicación. Así manejaba.

== church story
odell phone: "Three. Trinity Church. Take off your hat."
  > «Tres. La iglesia de la Trinidad. Quítate el sombrero.»
jonah: I don't have a hat.
  > No tengo sombrero.
odell phone: "If you don't have a hat, borrow one."
  > «Si no tienes sombrero, toma uno prestado.»
[wait 1]
jonah: He knew it'd be me driving.
  > Sabía que iba a manejar yo.

== loan story
jonah: Why'd they take the car, Odell?
  > ¿Por qué se llevaron el auto, Odell?
odell phone: Walter borrowed against the garage. He missed a payment. Somebody bought the loan.
  > Walter hipotecó el taller. Se atrasó en un pago. Alguien compró la deuda.
jonah: Bought it? Who buys a loan?
  > ¿La compró? ¿Quién compra una deuda?
odell phone: Somebody who wants a garage. We've got till the end of the month.
  > Alguien que quiere un taller. Tenemos hasta fin de mes.
jonah: To do what?
  > ¿Para qué?
odell phone: To be somebody else's parking lot.
  > Para ser el estacionamiento de otro.

== five chat
jonah: Is there more on that list?
  > ¿Hay más en esa lista?
odell phone: There's a five. "Five. No speeches. Eat."
  > Hay un cinco. «Cinco. Nada de discursos. Coman.»
jonah: Is that the end?
  > ¿Ahí termina?
odell phone: There's a soup stain, and then it's the end.
  > Hay una mancha de sopa, y ahí termina.

== fish story
odell phone: "Four. South Street, windows down." He liked the smell of the fish market.
  > «Cuatro. South Street, ventanas abajo.» Le gustaba el olor del mercado de pescado.
jonah: It moved. Twenty years ago.
  > Se mudó. Hace veinte años.
odell phone: He still put the window down.
  > Él igual bajaba la ventana.

== shut chat
jonah: Both the bridges are shut. There's cones all over.
  > Los dos puentes están cerrados. Hay conos por todos lados.
odell phone: All of them are. Since Monday. For inspection.
  > Están cerrados todos. Desde el lunes. Por inspección.
jonah: I can't see anybody inspecting.
  > No veo a nadie inspeccionando.
odell phone: No. Nobody has.
  > No. Nadie los ha visto.

== sister story
jonah: Is she coming?
  > ¿Ella va a ir?
[wait 1.4]
odell phone: She's here. Since eight. She brought her own chair.
  > Está aquí. Desde las ocho. Trajo su propia silla.
jonah: Did she ask—
  > ¿Preguntó...?
odell phone: No.
  > No.

== last story
jonah: What do I say to her?
  > ¿Qué le digo?
odell phone: Say you're sorry you're late.
  > Dile que perdón por la demora.
jonah: That's it?
  > ¿Nada más?
odell phone: Start with today. The rest's a longer list.
  > Empieza por hoy. Lo demás es una lista más larga.

== wreck story
odell phone: Tell me that noise wasn't her.
  > Dime que ese ruido no fue ella.
jonah: Dad's going to need another car.
  > Papá va a necesitar otro auto.

== away bark cool=25
odell phone: Where are you going? She's not a bicycle, you don't leave her on a corner.
  > ¿Adónde vas? No es una bicicleta, no se deja en una esquina.

== heat bark cool=20
odell phone: Not with a siren behind you. This is a funeral.
  > No con una sirena detrás. Esto es un funeral.

# --- the garage
== arrive story
[do people]
odell: You brought her back in one piece.
  > La trajiste en una pieza.
{?dented} odell: Two pieces. We'll say one.
  > Dos piezas. Digamos que una.
jonah: She did the work.
  > Ella hizo todo.
[do mara]
mara: You're late.
  > Llegas tarde.
jonah: There was a—
  > Es que había un...
mara: Six years.
  > Seis años.
[wait 1.8]
jonah: What's that?
  > ¿Qué es eso?
mara: Dad.
  > Papá.
jonah: That's a coffee tin.
  > Es una lata de café.
nell: Nobody could agree on an urn. It's a good tin.
  > Nadie se puso de acuerdo en la urna. Es una buena lata.
mara: He wanted one last ride. In his own car.
  > Quería un último paseo. En su propio auto.
jonah: I know the way. I've just done it.
  > Ya me sé el camino. Lo acabo de hacer.
[do tin]
[wait 1.4]
jonah: Did you just put his seat belt on?
  > ¿Le acabas de poner el cinturón?
mara: I've seen you drive.
  > Ya te he visto manejar.
[do end]
`);
