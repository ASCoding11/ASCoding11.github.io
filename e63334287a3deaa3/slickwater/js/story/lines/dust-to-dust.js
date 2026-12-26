/*
 * 10. Dust to Dust: Walter went out with the rubbish. Then the tape, which is what the first half of the game has been about. How to write: the top of js/talk.js.
 * crewfed / crewrobbed come from mission 6 (saved). After this mission [saved] tape is true, and the two of them talk to each other differently.
 */
RP.Talk.write('dust-to-dust', `
== open story
nell: Now, nobody shout. My nephew's tidied up.
  > A ver, que nadie grite. Mi sobrino ordenó.
jonah: That's nice of him.
  > Qué amable.
nell: He threw out the bottles, the old papers, and a coffee tin.
  > Tiró las botellas, los periódicos viejos y una lata de café.
[wait 1.4]
mara: Which coffee tin?
  > ¿Cuál lata de café?
nell: ... The one with the seat belt on.
  > ... La del cinturón de seguridad.
[do go]

== drive story
fenn radio: Your truck does Houston Street, then across, then the barge at the Chelsea pier. Don't follow it. Cut it off.
  > El camión pasa por Houston, luego cruza y luego va a la barcaza del muelle de Chelsea. No lo sigas. Córtale el paso.
jonah: How long till the barge?
  > ¿Cuánto falta para la barcaza?
fenn radio: Less than it was when you asked.
  > Menos que cuando preguntaste.
[wait 1]
mara: We lost him. We've had him six weeks and we've lost him.
  > Lo perdimos. Lo tuvimos seis semanas y lo perdimos.
jonah: He's not lost. He's in with the bottles. He'd like that.
  > No está perdido. Está con las botellas. Eso le gustaría.

== way1 chat
mara: Who puts a seat belt on a tin?
  > ¿Quién le pone cinturón a una lata?
jonah: You did.
  > Tú.
mara: He was sliding about.
  > Se resbalaba.

== way2 chat
jonah: We talk to him, you know. Me and Odell. When we're working on the car.
  > Hablamos con él, ¿sabes? Odell y yo. Cuando arreglamos el auto.
mara: What do you say?
  > ¿Qué le dicen?
jonah: Mostly "where did you put the ten-mil".
  > Casi siempre: «¿dónde dejaste la llave del diez?».
[wait 1]
mara: Does he answer?
  > ¿Y contesta?
jonah: We've found it twice.
  > La hemos encontrado dos veces.

# --- the longer it takes, the more there is to say
== way3 chat
mara: Why a coffee tin?
  > ¿Por qué una lata de café?
jonah: He left a note. "Nothing fancy. Don't buy anything."
  > Dejó una nota. «Nada elegante. No compren nada».
mara: So you emptied the coffee.
  > Así que vaciaste el café.
jonah: No! He'd finished the coffee.
  > ¡No! Él ya se lo había acabado.

== way4 chat
fenn radio: Your truck just stopped to wave a lady across the street.
  > Su camión acaba de parar para dejar cruzar a una señora.
jonah: He's NICE?
  > ¿Es AMABLE?
fenn radio: He's very nice. I'm sorry.
  > Es muy amable. Lo siento.

== way5 chat
jonah: What do we tell Nell? If we don't get him back.
  > ¿Qué le decimos a Nell? Si no lo recuperamos.
mara: Her nephew threw him out.
  > Su sobrino lo tiró a la basura.
jonah: She'll bring food.
  > Va a traer comida.
mara: She'll bring so much food.
  > Va a traer muchísima comida.

== way6 chat
fenn radio: They're voting on lunch. On the crew's radio.
  > Están votando por el almuerzo. En la radio del camión.
mara: How long does that take?
  > ¿Cuánto tarda eso?
fenn radio: Yesterday it took them to New Jersey.
  > Ayer les duró hasta Nueva Jersey.

== crewfed story
crew: It's the pie man! What've you lost?
  > ¡Es el de los pays! ¿Qué se te perdió?
jonah: Our dad!
  > ¡Nuestro papá!
crew: ... In a bag, or loose?
  > ... ¿En bolsa o suelto?
mara: In a tin!
  > ¡En una lata!
crew: We'll slow down! We can't stop, we've got a barge!
  > ¡Le bajamos! ¡Parar no, que nos espera la barcaza!
== crewrobbed story
crew: YOU! You're not having it twice!
  > ¡TÚ! ¡Dos veces no!
jonah: I don't want the truck! I want the garbage!
  > ¡No quiero el camión! ¡Quiero la basura!
crew: That's what's IN the truck!
  > ¡Eso es lo que TRAE el camión!
== crewplain story
crew: You're robbing us? Of GARBAGE?
  > ¿Nos están robando? ¿La BASURA?
mara: Just one tin!
  > ¡Solo una lata!
crew: Which tin?
  > ¿Cuál lata?
jonah: You'd know it if you'd met him!
  > ¡La reconocerías si lo hubieras conocido!

== level bark any cool=15
mara: Closer. Closer. Not that close.
  > Más cerca. Más cerca. No tanto.
== level~2
mara: Hold it there. Like you've got soup on the roof.
  > Mantenlo ahí. Como si trajeras sopa en el techo.
== level~3
mara: I'm standing on a car, Jonah. Be smooth.
  > Estoy parada en un auto, Jonah. Con suavidad.

== level~4
mara: He's doing twenty. You're doing twenty-five. Do twenty.
  > Él va a veinte. Tú vas a veinticinco. Ve a veinte.

== leap story
mara: If I fall off I'm haunting you.
  > Si me caigo, te voy a espantar.
jonah: Get in line!
  > ¡Haz fila!
[do leap]

== tins1 story
mara: There's forty tins in here. That thing comes down every fifteen seconds.
  > Aquí hay cuarenta latas. Esa cosa baja cada quince segundos.
jonah radio: His had a belt on! It'll have a mark!
  > ¡La suya llevaba cinturón! ¡Ha de tener una marca!
? 13
- The shiny one -> wrongtin
  > La brillante
- The one that's heavy at the bottom -> wrongtin2
  > La que pesa abajo
- The one with a stripe worn in the paint -> righttin
  > La que tiene una raya gastada en la pintura
* Duck
  > Agacharse

== tins2 story
? 13
- The dented blue one -> wrongtin2
  > La azul abollada
- The faded one with a stripe across it -> righttin
  > La descolorida con una raya cruzada
- One that says "Best Dad" -> wrongtin3
  > Una que dice «El mejor papá»
* Duck
  > Agacharse

== wrongtin
[do wrong]
mara: Sardines.
  > Sardinas.
== wrongtin2
[do wrong]
mara: Paint. Oh, it's not even a good color.
  > Pintura. Ay, y ni siquiera es un color bonito.
== wrongtin3
[do wrong]
mara: No. He'd never have bought that. That's how you know.
  > No. Él nunca se lo habría comprado. Así se sabe.

== righttin
[do right]
[wait 0.6]
mara: Hello, Dad.
  > Hola, papá.

== bastion story
stroud loud: Please be advised that the tin is now a Bastion matter.
  > Se les informa que la lata ya es asunto de Bastion.
jonah radio: How do they know about the tin?
  > ¿Cómo saben de la lata?
fenn radio: They heard you say it. Everybody heard you say it.
  > Te oyeron decirlo. Todos te oyeron decirlo.

== back story
mara: Catch me!
  > ¡Agárrame!
jonah: I'm DRIVING!
  > ¡Estoy MANEJANDO!
mara: Then catch HIM!
  > ¡Entonces agárralo a ÉL!

== lostthem story
jonah: Is he all right?
  > ¿Está bien?
mara: He's got a dent. And he rattles.
  > Tiene una abolladura. Y suena.
jonah: He didn't rattle before.
  > Antes no sonaba.
[wait 1]
mara: There's a false bottom. In a coffee tin. Oh, you ridiculous man.
  > Tiene doble fondo. Una lata de café. Ay, qué hombre tan ridículo.
[wait 0.8]
mara: It's a cassette.
  > Es un casete.
[wait 1.2]
jonah: The car's got a player.
  > El auto tiene casetera.

== tape story
walter tape: Is it... it's going. Right.
  > ¿Está... ya está grabando. Bueno.
[wait 1]
walter tape: Mara. The night of the Harcourt job.
  > Mara. La noche del trabajo de Harcourt.
[wait 0.8]
walter tape: I told the boy you were out. I said, she's out, go. I'd miscounted. I counted wrong.
  > Le dije al muchacho que ya habías salido. Le dije: ya salió, vete. Conté mal. Me equivoqué.
[wait 0.8]
walter tape: He wanted to go back. I said, that's an order.
  > Él quería regresar. Le dije: es una orden.
[wait 1]
walter tape: And after, I asked him to say it was him. You'd forgive a brother.
  > Y luego le pedí que dijera que fue él. A un hermano lo perdonarías.
walter tape: I didn't think you'd forgive me.
  > No creí que me perdonaras a mí.
[wait 1.8]
walter tape: I'd have liked to say this with my face.
  > Me habría gustado decirte esto con la cara.
[wait 1]
walter tape: That's all. How do you stop the... oh. It's the big one.
  > Es todo. ¿Cómo se para esta...? Ah. Es el grande.
[wait 5]
mara: Six years.
  > Seis años.
jonah: He asked me not to.
  > Me pidió que no te dijera.
mara: You could have said.
  > Podías habérmelo dicho.
[wait 1]
jonah: You could have asked.
  > Podías haber preguntado.
[wait 3]
[do clock]

== where story
mara: Don't go home. Go to Grand Central.
  > No vayas a la casa. Ve a Grand Central.
jonah: What's at Grand Central?
  > ¿Qué hay en Grand Central?
mara: You know what's at Grand Central.
  > Tú sabes qué hay en Grand Central.

== under1 chat
jonah: He took us there every Sunday.
  > Nos llevaba ahí todos los domingos.
mara: Every Sunday we'd had a fight.
  > Todos los domingos que nos habíamos peleado.
jonah: So, every Sunday.
  > O sea, todos los domingos.

== under2 chat
mara: One corner each. "Say it to the wall. The wall won't laugh."
  > Una esquina para cada quien. "Díselo a la pared. La pared no se ríe".
jonah: You laughed.
  > Tú te reías.
mara: I wasn't the wall.
  > Yo no era la pared.

== under3 chat
jonah: What did you do, that night? When you came out and there was no car?
  > ¿Qué hiciste esa noche? Cuando saliste y no estaba el auto.
mara: I said "oh". Then I put my hands up.
  > Dije "ah". Y luego levanté las manos.
jonah: That's it?
  > ¿Nada más?
mara: It covered most of it.
  > Con eso quedaba dicho casi todo.

== under4 chat
jonah: I wrote to you. In there. Every month.
  > Te escribí. Cuando estabas adentro. Cada mes.
mara: You wrote about the car every month.
  > Escribías del auto, cada mes.
jonah: ... That was me saying sorry. That was the carburetor.
  > ... Era mi manera de pedir perdón. Eso era el carburador.
mara: I kept them all. I can rebuild that engine from memory.
  > Las guardé todas. Podría armar ese motor de memoria.

== under5 chat
mara: He counted wrong. All that time. He just counted wrong.
  > Contó mal. Todo ese tiempo. Nada más contó mal.
jonah: He counted everything twice, after that. Forks. Stairs.
  > Después de eso contaba todo dos veces. Los tenedores. Las escaleras.
mara: I thought that was his age.
  > Yo creí que era la edad.

== corners story
mara: That corner's yours. It was always yours.
  > Esa esquina es la tuya. Siempre fue la tuya.
jonah: Do I have to put my nose on it?
  > ¿Tengo que pegar la nariz?
mara: House rules.
  > Reglas de la casa.

== wall story
! Walter's tape said it: he told Jonah to drive off that night, and asked him to take the blame.
  > La cinta de Walter lo dijo: él le ordenó a Jonah que se fuera esa noche y le pidió cargar con la culpa.
! Mara was mad at the wrong man for six years. She tells Jonah so.
  > Mara estuvo seis años enojada con el hombre equivocado. Se lo dice a Jonah.
mara wall: Can you hear me?
  > ¿Me oyes?
jonah wall: ... Oh, that's horrible. You're inside my ear.
  > ... Ay, qué horror. Estás adentro de mi oreja.
[wait 0.6]
mara wall: I was mad at you for six years.
  > Estuve enojada contigo seis años.
[wait 1]
mara wall: Wrong man. And I was really good at it, too.
  > Con el que no era. Y además me salía muy bien.
? 12
- I should've told you. -> sorry
  > Debí habértelo dicho.
- He was crying when he asked me. -> cried
  > Estaba llorando cuando me lo pidió.
* Burp. -> burp
  > Eructo.
! They are okay again. Then it turns out that Detective Marlow heard all of it.
  > Ya están bien. Y resulta que la detective Marlow lo oyó todo.
jonah wall: Are we okay?
  > ¿Estamos bien?
mara wall: We're okay.
  > Estamos bien.
[wait 1.8]
marlow wall: I'm glad. I really am.
  > Me alegro. De verdad.
[wait 1.4]
jonah wall: Mara. Do that voice again.
  > Mara. Haz esa voz otra vez.
mara wall: That wasn't me.
  > Esa no fui yo.
[do turn]
[wait 1.4]
marlow: It's got four corners, this place. I eat my lunch in that one.
  > Este lugar tiene cuatro esquinas. Yo almuerzo en esa.
mara: How much did you hear?
  > ¿Cuánto oyó?
{?burped} marlow: The burp. And everything on either side of it.
  > El eructo. Y todo lo de antes y lo de después.
{?!burped} marlow: All of it. The tiles are excellent.
  > Todo. Los azulejos son excelentes.
marlow: One question. It's six years old. The car outside the Harcourt building. Who was driving?
  > Una pregunta. Tiene seis años. El auto afuera del edificio Harcourt. ¿Quién manejaba?
? 12
- I was. -> drove
  > Yo.
- Ask him. He's on the tape. -> lent
  > Pregúntele a él. Está en la cinta.
* Somebody with a license. -> dodge
  > Alguien con licencia.
! Marlow knows who drove the car now. She lets it go.
  > Marlow ya sabe quién manejaba. Lo deja pasar.
marlow: I'm on my lunch. I didn't see anybody. I saw some very nice tiles.
  > Estoy en mi almuerzo. No vi a nadie. Vi unos azulejos muy bonitos.
[do left]
[wait 2.4]
jonah: Do you think she was here when we were kids?
  > ¿Crees que ya estaba aquí cuando éramos niños?
mara: Don't.
  > Ni lo digas.

== sorry story
jonah wall: I should've told you. Order or no order.
  > Debí habértelo dicho. Con orden o sin orden.
mara wall: Yeah. You should've.
  > Sí. Debiste.
[wait 1.2]
mara wall: Thanks. For saying it to a wall.
  > Gracias. Por decírselo a una pared.

== cried story
jonah wall: He was crying when he asked me. On the stairs, with his hat on.
  > Estaba llorando cuando me lo pidió. En la escalera, con el sombrero puesto.
[wait 0.8]
mara wall: He told me that was hay fever.
  > A mí me dijo que era alergia al polen.
jonah wall: It was January, Mara.
  > Era enero, Mara.

== burp story
[set burped]
jonah wall: Burp.
  > Eructo.
[wait 1]
mara wall: Eleven years old. You're still eleven years old.
  > Once años. Sigues teniendo once años.
mara wall: ... I missed you, you idiot.
  > ... Te extrañé, idiota.

== drove story
[save drove]
jonah: I was.
  > Yo.
[wait 1.2]
marlow: Thank you. That case has been closed for years. I just hate a book with a page out.
  > Gracias. Ese caso lleva años cerrado. Es que no soporto un libro al que le falta una hoja.
marlow: And now I know what you look like when you're honest. That may come in handy. For you.
  > Y ahora sé qué cara pone cuando es honesto. Puede que un día le sirva. A usted.

== lent story
[save tapelent]
jonah: Ask him. It's all on there.
  > Pregúntele a él. Ahí está todo.
mara: Jonah. That's the only one there is.
  > Jonah. Es la única que hay.
marlow: Then I'll give it back. I give things back. You two should try it.
  > Entonces se la devuelvo. Yo devuelvo las cosas. Deberían probarlo.

== dodge story
jonah: Somebody with a license.
  > Alguien con licencia.
marlow: In Manhattan? That does narrow it down.
  > ¿En Manhattan? Eso sí reduce la lista.
`);
