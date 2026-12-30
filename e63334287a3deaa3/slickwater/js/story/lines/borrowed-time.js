/* 1. Borrowed Time. Jonah brings his father's car to his father's funeral. How to write: the top of js/talk.js. */
RP.Talk.write('borrowed-time', `
# --- 0:00. Black; then Jonah under the dashboard
== open story
! You are Jonah. Your father, Walter, has died, and his funeral is today.
  > Eres Jonah. Tu padre, Walter, murió, y hoy es su funeral.
! The Duchess is his old car. He wanted one last ride in it, but the police have it in their tow pound.
  > La Duquesa es su auto viejo. Quería un último paseo en él, pero la policía lo tiene en su corralón.
[do who]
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
pete loud: It wants a name. The form does. Whose car is that?
  > Pide un nombre. El formulario. ¿De quién es ese auto?
? 10
- Tell him the truth -> named
  > Dile la verdad
- Blame Odell -> blamed
  > Échale la culpa a Odell
* Say nothing and drive -> nameless
  > No digas nada y maneja

== named
[save named]
[save !blamed]
jonah: Walter Quill's! It's his funeral today!
  > ¡De Walter Quill! ¡Hoy es su funeral!
pete loud: Oh, no. And I shouted at him.
  > Ay, no. Y yo gritándole.
pete loud: I'll tell them you went the other way. Uptown. It's all I've got.
  > Les diré que se fue para el otro lado. Al norte. Es lo único que puedo hacer.
stroud radio: Unit nine. How do you spell Quill?
  > Unidad nueve. ¿Cómo se escribe Quill?

== blamed
[save blamed]
[save !named]
jonah: Odell Price! He's got a garage under the bridge!
  > ¡De Odell Price! ¡Tiene un taller debajo del puente!
pete loud: Is he sorry?
  > ¿Está arrepentido?
jonah: He will be!
  > ¡Lo va a estar!
odell phone: I'm still on the phone, Jonah.
  > Sigo en el teléfono, Jonah.

== nameless
[save !named]
[save !blamed]
pete loud: I'll put "gray". That's nearly a name.
  > Voy a poner «gris». Es casi un nombre.
jonah: Take care of yourself, buddy.
  > Cuídate, amigo.

# --- City Patrol
== patrol story
{?named} scanner radio: All cars, stolen vehicle, last seen going uptown. An old coupe. Gray.
  > A todas las unidades, vehículo robado, visto rumbo al norte. Un cupé viejo. Gris.
{?blamed} scanner radio: All cars, stolen vehicle. Try a garage under the bridge. An old coupe. Gray.
  > A todas las unidades, vehículo robado. Busquen en un taller debajo del puente. Un cupé viejo. Gris.
{?!named !blamed} scanner radio: All cars, stolen vehicle on South Street. An old coupe. Gray.
  > A todas las unidades, vehículo robado en South Street. Un cupé viejo. Gris.
jonah: Gray?
  > ¿Gris?
odell phone: She's not gray. That's a month of dust.
  > No es gris. Es un mes de polvo.
{?blamed} odell phone: There's an officer looking under my sink. He's asking for you by my name.
  > Hay un oficial mirando debajo de mi fregadero. Pregunta por ti con mi nombre.
odell phone: Get out of their sight and stay out. Or give her a wash.
  > Sal de su vista y quédate fuera. O dale una lavada.
[do hint]

== patrol~2 chat
scanner radio: Old gray coupe, last seen on the East Side.
  > Cupé gris viejo, visto por última vez en el lado este.
jonah: Still gray. Good.
  > Sigue gris. Qué bien.

== tells bark any cool=8
pete radio: He's on the street! The street with the trees!
  > ¡Va por la calle! ¡La que tiene árboles!
== tells~2
pete radio: He's passing a man with a dog! It's a big dog!
  > ¡Está pasando a un hombre con un perro! ¡Un perro grande!
== tells~3
pete radio: He turned! Or I turned my map!
  > ¡Dobló! ¡O yo volteé el mapa!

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

== cab story
sal: Hey! Is that Walter Quill's car?
  > ¡Oye! ¿Ese es el auto de Walter Quill?
jonah: It's his funeral!
  > ¡Es su funeral!
sal: I know! I'm late for it! I'm behind you!
  > ¡Ya sé! ¡Voy tarde! ¡Voy detrás de ti!
jonah: Odell, a taxi's following me. With its lights on.
  > Odell, me viene siguiendo un taxi. Con las luces prendidas.
odell phone: That's Sal. Your father taught him to park. It took a winter.
  > Es Sal. Tu padre le enseñó a estacionarse. Tardó todo un invierno.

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
odell phone: "One. City Hall. Honk."
  > «Uno. Broadway, frente al Ayuntamiento. Toca la bocina.»
jonah: Honk why?
  > ¿Para qué?
odell phone: It just says honk.
  > Solo dice que la toques.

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

== hat story
odell phone: "Two. The Woolworth Building. Take off your hat. It used to be the tallest."
  > «Dos. El edificio Woolworth. Quítate el sombrero. Antes era el más alto».
jonah: I don't have a hat.
  > No tengo sombrero.
odell phone: "If you don't have a hat, borrow one."
  > «Si no tienes sombrero, pide uno prestado».
[wait 1]
jonah: He knew it'd be me driving.
  > Sabía que iba a manejar yo.

# --- the others, one at a time. The truck's tune never gets to the end: Walter repaired it
== ice story
jonah: There's an ice cream truck behind the taxi.
  > Hay un camión de helados detrás del taxi.
odell phone: Dolores. Don't lose her. She'll cry, and then she'll give everybody cones.
  > Es Dolores. No la pierdas. Llora, y luego le regala conos a todo el mundo.
jonah: Can she turn the music off?
  > ¿Puede apagar la música?
odell phone: No. Walter fixed it.
  > No. La arregló Walter.
jonah: It stops before the end.
  > Se para antes del final.
odell phone: It's always stopped before the end. He said he'd get to it.
  > Siempre se ha parado antes del final. Él decía que ya lo iba a ver.

== pete story
{?!named} pete loud: Attention, car! Pull over! ... Excuse me. Is this a funeral?
  > ¡Atención, auto! ¡Deténgase! ... Disculpe. ¿Esto es un funeral?
{?!named} jonah: My father's.
  > El de mi papá.
{?!named} pete loud: Oh, no. Oh, I'm so sorry. I was going to arrest somebody.
  > Ay, no. Ay, cuánto lo siento. Yo venía a detener a alguien.
{?!named} jonah: Maybe after?
  > ¿Tal vez después?
{?named} pete loud: Attention, funeral! It's me! I sent them to the park!
  > ¡Atención, funeral! ¡Soy yo! ¡Los mandé al parque!
{?named} jonah: You didn't have to come, buddy.
  > No tenías que venir, amigo.
pete loud: No, no. Take your time. I'll put my lights on. Is that respectful? I'm putting them on.
  > No, no. Con calma. Voy a prender las luces. ¿Es respetuoso? Las prendo.
odell phone: Who's that now?
  > ¿Y ese quién es?
jonah: Security.
  > Seguridad.

== fish story
odell phone: "Three. South Street, windows down." He liked the smell of the fish market.
  > «Tres. South Street, con las ventanas abajo». Le gustaba el olor del mercado de pescado.
jonah: The market moved, Odell. Twenty years ago.
  > El mercado se mudó, Odell. Hace veinte años.
carmine: Hey, Quill! Window down! I brought the smell!
  > ¡Oye, Quill! ¡Baja la ventana! ¡Traje el olor!
odell phone: Is that Carmine?
  > ¿Ese es Carmine?
jonah: Oh, that's definitely Carmine.
  > Uf, sí. Definitivamente es Carmine.

== bye chat
pete loud: I've got to go! Somebody stole a car from the pound! It was lovely! Sorry again!
  > ¡Me tengo que ir! ¡Alguien se robó un auto del depósito! ¡Estuvo precioso! ¡Lo siento mucho!
jonah: Good luck, buddy.
  > Suerte, amigo.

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

== eat chat
jonah: Is there more on that list?
  > ¿Hay más en esa lista?
odell phone: "Four. No speeches. Eat."
  > «Cuatro. Nada de discursos. Coman.»
jonah: Is that the end?
  > ¿Ahí termina?
odell phone: There's a soup stain, and then it's the end.
  > Hay una mancha de sopa, y ahí termina.

== shut chat
jonah: The bridges are shut. There's cones all over.
  > Los puentes están cerrados. Hay conos por todos lados.
odell phone: All four of them. Since Monday. For inspection.
  > Los cuatro. Desde el lunes. Por inspección.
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
! Jonah gets the Duchess to the garage in time for the funeral.
  > Jonah llega al taller con la Duquesa a tiempo para el funeral.
! His sister Mara is there. They haven't spoken for six years.
  > Ahí está su hermana Mara. Llevan seis años sin hablarse.
[wait 0.8]
odell: You brought her back in one piece.
  > La trajiste en una pieza.
{?dented} odell: Two pieces. We'll say one.
  > Dos piezas. Digamos que una.
{?blamed} odell: They fined me a hundred dollars. For the sink. It's coming out of yours.
  > Me multaron. Cien dólares. Por el fregadero. Sale de tu parte.
{?dusty} odell: She's gray, Jonah.
  > Está gris, Jonah.
{?dusty} jonah: That's a disguise.
  > Es un disfraz.
jonah: She did the work.
  > Ella hizo todo.
[do mara]
mara: You're late.
  > Llegas tarde.
jonah: Traffic.
  > El tráfico.
[do honk]
[wait 2.6]
[do her]
mara: Six years of it?
  > ¿Seis años de tráfico?
? 9
- I'm sorry I'm late -> sorry
  > Perdón por llegar tarde
- You brought your own chair -> chair
  > Trajiste tu propia silla
* What's that you're holding? -> what
  > ¿Qué traes en las manos?
! Walter's ashes are in a coffee tin. They put him in his car and take him for his last ride.
  > Las cenizas de Walter están en una lata de café. Lo suben a su auto y le dan su último paseo.
[wait 0.6]
{?!asked} jonah: What's that?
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
[do pop]
[wait 2.4]
[do odell]
odell: ... Thirty years. It's never finished before.
  > ... Treinta años. Nunca había llegado al final.
[do end]

== sorry
[save sorry]
mara: For today?
  > ¿Por lo de hoy?
jonah: I thought I'd start with today.
  > Pensé en empezar por hoy.
mara: ... It's a start.
  > ... Es un comienzo.

== chair
mara: I didn't know if there'd be one for me.
  > No sabía si iba a haber una para mí.
odell: There's always been one for you.
  > Siempre ha habido una para ti.

== what
[set asked]
mara: You could've asked how I am.
  > Podrías haber preguntado cómo estoy.
jonah: How are you?
  > ¿Cómo estás?
mara: I'm holding a coffee tin, Jonah.
  > Tengo una lata de café en las manos, Jonah.
`);
