/* Lost Property (js/story/lost.js). {?her} is Mara, {?!her} is Jonah. Edith is exact, and enjoys it. Lyle and Boyd are Bastion's: one did a voice and regrets it. Everything Edith asks is said in 'men', once, with a wrong one beside it. How to write: the top of js/talk.js. */
RP.Talk.write('lost-property', `
== open story
fenn phone: Two of Hale's guards meet in Grand Central at five, every day. They stand in the corner, for privacy.
  > Dos guardias de Hale se ven en Grand Central a las cinco, todos los días. Se paran en el rincón, por privacidad.
{?her} mara: Which corner?
  > ¿En qué rincón?
{?!her} jonah: Not the whispering one.
  > No será el de los susurros.
fenn phone: The whispering one. I nearly cried. Go and stand in the other one.
  > El de los susurros. Casi lloro. Ve y párate en el de enfrente.
== private bark
boyd: This corner's taken, friend.
  > Este rincón está ocupado, amigo.
== lost bark any cool=4
{?her} mara: Gone. It only works in the corner.
  > Se fue. Solo funciona en el rincón.
{?!her} jonah: No, no, come back. I was listening to that.
  > No, no, regresen. Estaba oyendo.
== men story
lyle wall: So it's done. Sixty-two letters. "Kindly leave your home by the first."
  > Ya está. Sesenta y dos cartas. «Le rogamos dejar su casa antes del día primero».
boyd wall: Can't they say no?
  > ¿Y no pueden negarse?
lyle wall: Until six tonight. In person. If they'd heard about it.
  > Hasta las seis de hoy. En persona. Si se hubieran enterado.
boyd wall: You didn't deliver them?
  > ¿No las entregaste?
lyle wall: I delivered them to a counter. The form says a counter. It doesn't say which.
  > Las entregué en un mostrador. El formulario dice «un mostrador». No dice cuál.
boyd wall: You put sixty-two families in Lost Property.
  > Metiste a sesenta y dos familias en Objetos Perdidos.
lyle wall: In a hat box. I wanted to use the suitcase. Stroud said no, the hat box.
  > En una sombrerera. Yo quería usar la maleta. Stroud dijo que no, que la sombrerera.
boyd wall: The red one?
  > ¿La roja?
lyle wall: Green. The red one had a hat in it.
  > La verde. La roja traía un sombrero.
boyd wall: What if somebody asks for it?
  > ¿Y si alguien la pide?
lyle wall: Then they've got to say what's on top of the letters. And it's a trout.
  > Tendría que decir qué hay encima de las cartas. Y es una trucha.
boyd wall: A trout.
  > Una trucha.
lyle wall: Rubber. Nobody says "trout" by accident.
  > De goma. Nadie dice «trucha» por accidente.
boyd wall: And whose is it supposed to be?
  > ¿Y de quién se supone que es?
lyle wall: Mrs. Partridge. I did it by phone. I did a voice.
  > De la señora Partridge. Lo hice por teléfono. Hice una voz.
boyd wall: Do the voice.
  > Haz la voz.
lyle wall: I'm not doing the voice.
  > No voy a hacer la voz.
== go story
{?her} mara: They put people's homes in a hat box.
  > Metieron las casas de la gente en una sombrerera.
{?!her} jonah: That's sixty-two front doors. In a box. With a fish.
  > Son sesenta y dos puertas. En una caja. Con un pez.
fenn phone: It's at the far end of the ticket windows. Edith runs it. She doesn't guess, and doesn't like it in others.
  > Objetos Perdidos está al fondo de las taquillas. Lo lleva Edith. Edith no adivina, y no le gusta que otros adivinen.
== hello story
edith: I said five minutes.
  > Dije cinco minutos.
{?her} mara: The sign says since Tuesday.
  > El letrero dice que desde el martes.
{?!her} jonah: Since Tuesday, it says.
  > Desde el martes, dice.
edith: It was a sandwich. I don't rush a sandwich. I ask four questions. I've never given anybody the wrong umbrella.
  > Era un sándwich. Yo un sándwich no lo apuro. Hago cuatro preguntas. Jamás le he dado a nadie el paraguas equivocado.
== ask story
edith: What did you lose?
  > ¿Qué se le perdió?
? 14
- A suitcase -> no
  > Una maleta
- A hat box
  > Una sombrerera
* An umbrella -> no
  > Un paraguas
- A tuba -> no
  > Una tuba
edith: What color is it?
  > ¿De qué color?
? 14
- Red -> no
  > Roja
- Blue -> no
  > Azul
- Green
  > Verde
* I'm color-blind -> no
  > Soy daltónico, creo
edith: When I lift the lid, what's looking at me?
  > Cuando levante la tapa, ¿qué me va a estar mirando?
? 14
- A trout
  > Una trucha
- A hat -> no
  > Un sombrero
- Sixty-two letters -> no
  > Sesenta y dos cartas
* That's private -> no
  > Eso es privado
edith: And the name?
  > ¿Y a nombre de quién?
? 14
- Mrs. Pheasant -> no
  > La señora Pheasant
* Mr. Hale -> no
  > El señor Hale
- Mrs. Trout -> no
  > La señora Trout
- Mrs. Partridge
  > La señora Partridge
{?!wrong} edith: Mrs. Partridge. You had a deeper voice on the phone.
  > Señora Partridge. Por teléfono tenía la voz más grave.
{?!wrong} edith: Sign here. And here, for the trout.
  > Firme aquí. Y aquí, por la trucha.
{?wrong} edith: That sounds lovely. We don't have it. We have two hundred and eleven umbrellas.
  > Suena precioso. No lo tenemos. Tenemos doscientos once paraguas.
== no
[do wrong]
edith: Mm-hm.
  > Ajá.
== hint story
fenn phone: I wrote it down. Hat box. Green. A trout on top. Mrs. Partridge. Take your time.
  > Yo lo anoté. Sombrerera. Verde. Una trucha encima. La señora Partridge. Sin prisa.
== coming story
fenn phone: They're coming back to check on their trout. Two of them, in the big hall.
  > Vienen a ver cómo está su trucha. Son dos, en el vestíbulo.
fenn phone: Walk with people. It's rush hour. Nobody has ever been looked at in rush hour.
  > Camina entre la gente. Es hora pico. A nadie lo han mirado nunca en hora pico.
== seen bark
{?her} mara: They know the box.
  > Reconocieron la caja.
{?!her} jonah: It's the box. They've seen the box!
  > Es la caja. ¡Vieron la caja!
== out story
{?her} mara: Out. Where do sixty-two families live?
  > Fuera. ¿Dónde viven sesenta y dos familias?
{?!her} jonah: I'm out! I've got the trout! Where do I go?
  > ¡Ya salí! ¡Traigo la trucha! ¿Adónde voy?
fenn phone: One building, Third Avenue at 24th. Marisol looks after it. She's sixty, and I'm told she's loud.
  > En un edificio, en la Tercera Avenida y la 24. Lo cuida Marisol. Tiene sesenta años, y me dicen que grita.
== outseen story
{?her} mara: They saw me. They didn't keep up.
  > Me vieron. No me siguieron el paso.
{?!her} jonah: They saw me, and I ran, and I've still got the trout.
  > Me vieron, corrí, y todavía traigo la trucha.
fenn phone: Then hurry. One building, Third Avenue at 24th. Ask for Marisol. She's sixty, and I'm told she's loud.
  > Entonces apúrate. Un edificio, en la Tercera Avenida y la 24. Pregunta por Marisol. Tiene sesenta años, y me dicen que grita.
== ride1 chat
{?her} mara: "Kindly." He always puts "kindly" where the knife goes.
  > «Le rogamos». Siempre pone «le rogamos» donde va el cuchillo.
{?!her} jonah: This one's to 4C. This one's to 4D. They're neighbors, and neither of them knows.
  > Esta es para el 4C. Esta es para el 4D. Son vecinos, y ninguno lo sabe.
== ride2 chat
{?her} mara: Dad left a job in there once. A whole safe, tagged. Edith's mother wouldn't give it back.
  > Papá dejó ahí una caja fuerte una vez, con etiqueta y todo. La mamá de Edith no quiso devolvérsela.
{?!her} jonah: I lost a shoe on a train when I was six. Do you think she's still got it?
  > A los seis años perdí un zapato en un tren. ¿Lo tendrá todavía?
== ride3 chat
fenn phone: One of them is asking her for a box. She said, "Which box?" He said, "The box." This is wonderful.
  > Uno le está pidiendo una caja. Ella dijo «¿cuál caja?». Él dijo «la caja». Esto es una maravilla.
== end story
! The letters are home. The families have until six tonight to say no, in person, and they all go.
  > Las cartas llegaron. Las familias tienen hasta las seis para decir que no, en persona, y van todas.
marisol: Whatever you're selling, we've got one, and it's broken.
  > Lo que vendas, ya tenemos uno, y está descompuesto.
{?her} mara: These are yours. All sixty-two. You have until six to say no.
  > Son de ustedes. Las sesenta y dos. Tienen hasta las seis para decir que no.
{?!her} jonah: Letters! They were in Lost Property. You've got until six to say no to them. In person.
  > ¡Cartas! Estaban en Objetos Perdidos. Tienen hasta las seis para decir que no. En persona.
[wait 0.8]
marisol: In person. All of us. To complain, to a man behind a desk.
  > En persona. Todos. A quejarnos con un señor detrás de un escritorio.
marisol: Honey, half this building's been waiting its whole life for that.
  > Corazón, medio edificio lleva toda la vida esperando eso.
marisol (loud): EVERYBODY! COATS!
  > ¡TODOS! ¡LOS ABRIGOS!
marisol: And what do I do with this trout?
  > ¿Y qué hago con la trucha?
? 12
- Back to Edith -> edith
  > Que vuelva con Edith
- Mail it to Hale -> hale
  > Mándasela a Hale por correo
* Hang it in the lobby -> lobby
  > Cuélgala en la entrada
fenn phone: Sixty-two people just walked into one office at eight minutes to six. The clerk has asked for more chairs.
  > Sesenta y dos personas acaban de entrar a una oficina a las seis menos ocho. El empleado pidió más sillas.
== edith
[do edith]
{?her} mara: She'll want it back. She signed for it.
  > Va a querer que vuelva. Lo tiene firmado.
{?!her} jonah: It's lost property. It's got to go home.
  > Es un objeto perdido. Tiene que volver a casa.
marisol: Then somebody's going to have to describe it.
  > Pues alguien va a tener que describirla.
== hale
[do hale]
marisol: What do I write on it?
  > ¿Qué le escribo?
{?her} mara: "Kindly."
  > «Le rogamos».
{?!her} jonah: "Delivered to a counter."
  > «Entregada en un mostrador».
== lobby
[do lobby]
marisol: Over the mailboxes. So he can see who gets the mail in here.
  > Arriba de los buzones. Para que vea quién recibe el correo aquí.
`);
