/*
 * What the city says back: one call after each mission (js/story/after.js rings it, once, when all is quiet). How to write: the top of js/talk.js.
 * Whoever you are answers: {?j} Jonah, {?!j} Mara. Other flags: what was saved, quiet (the gull was taken quietly), few (fewer than 120 deeds).
 */
RP.Talk.write('calls', `
== after-borrowed-time story
odell phone: I've had a look at that clock.
  > Le eché un ojo a ese reloj.
{?j} jonah: And?
  > ¿Y?
{?!j} mara: And?
  > ¿Y?
odell phone: It's not broken. He stopped it. Ten past four. On purpose.
  > No está descompuesto. Él lo paró. Cuatro y diez. A propósito.
[wait 0.8]
odell phone: Also there's half a sandwich under the seat. I'm not saying it's evidence. I'm saying it's cheese.
  > Además hay medio sándwich debajo del asiento. No digo que sea una pista. Digo que es de queso.

== after-lunch-rush story
nell phone: The lawyer's office called. They'd like the soup again on Thursday.
  > Llamaron de la oficina del abogado. Quieren la misma sopa el jueves.
{?!j} mara: I robbed them, Nell.
  > Los robé, Nell.
{?j} jonah: We robbed them, Nell.
  > Los robamos, Nell.
nell phone: I know, hon. They said the soup was very good.
  > Ya sé, mi vida. Dijeron que la sopa estaba muy buena.

== after-wedding-cake story
nell phone: Philippa's been in. The bride. She's left him.
  > Vino Philippa. La novia. Ya lo dejó.
{?!j} mara: Because of us?
  > ¿Por culpa nuestra?
{?j} jonah: Because of us?
  > ¿Por culpa nuestra?
nell phone: Because of the cake. It was the only part of the day she'd have chosen. She wants the recipe.
  > Por culpa del pastel. Era lo único de ese día que ella habría elegido. Quiere la receta.

== after-slow-tail story
pete phone: Hello? Is this the person I was following?
  > ¿Bueno? ¿Es la persona que yo seguía?
{?j} jonah: ... Yes?
  > ... ¿Sí?
{?!j} mara: ... Maybe?
  > ... ¿Tal vez?
pete phone: They've given me a day off. A whole day. I just wanted to say you were very easy to follow.
  > Me dieron un día libre. Un día entero. Solo quería decirle que me la puso muy fácil.
pete phone: I put that on the form. "Would follow again."
  > Lo puse en el formato. «Volvería a seguir».

== after-golden-gull story
fenn phone: I've played it nine times. Your dad's tape.
  > Ya la oí nueve veces. La cinta de su papá.
{?!j} mara: Anything?
  > ¿Hay algo?
{?j} jonah: Anything?
  > ¿Hay algo?
fenn phone: At the end he says goodnight to someone called Duchess. Then a car door. Then he comes back for his hat.
  > Al final le da las buenas noches a una tal Duquesa. Luego una puerta de carro. Luego regresa por su sombrero.
{?quiet} fenn phone: And Tony called. The guard. He's worried he's not Tony.
  > Y llamó Tony. El guardia. Le preocupa no ser Tony.

== after-shopping-list story
odell phone: Who parked the garbage truck?
  > ¿Quién estacionó el camión de basura?
{?j} jonah: Why?
  > ¿Por qué?
{?!j} mara: Jonah. Why?
  > Jonah. ¿Por qué?
odell phone: No reason. It's a lovely job. It's just it's Tuesday, and people keep bringing it their garbage.
  > Por nada. Quedó precioso. Es que es martes, y la gente le sigue trayendo sus botes.

== after-keep-it-running story
dov phone: I have reorganised Nell's receipts by year.
  > Ya ordené los recibos de Nell por año.
{?j} jonah: Did she ask you to?
  > ¿Te lo pidió?
{?!j} mara: Did she ask you to?
  > ¿Te lo pidió?
dov phone: No. She has hit me with a tea towel. Is that good? At the bank nobody ever hit me with anything.
  > No. Me pegó con un trapo. ¿Eso es bueno? En el banco nunca nadie me pegó con nada.

== after-evidence story
marlow phone: I'm not calling about the notebook.
  > No llamo por la libreta.
{?!j} mara: What notebook?
  > ¿Qué libreta?
{?j} jonah: What notebook?
  > ¿Qué libreta?
marlow phone: Exactly. I'm calling because Ed would like his uniform back. It has his sandwich in it.
  > Exacto. Llamo porque Ed quiere su uniforme de vuelta. Trae su sándwich.

== after-forty-seven story
hale phone: I have your fifty-eight thousand dollars here. How very prompt.
  > Tengo aquí sus cincuenta y ocho mil dólares. Qué puntuales.
{?!j} mara: So we're done.
  > Entonces ya terminamos.
{?j} jonah: So we're done.
  > Entonces ya terminamos.
hale phone: Oh, I'm sending it back. It was never the money. I like the corner.
  > Ah, se los voy a devolver. Nunca fue el dinero. Me gusta la esquina.

== after-dust-to-dust story
nell phone: My nephew would like to say something.
  > Mi sobrino quiere decir algo.
[wait 1.2]
nell phone: He's gone shy. He says sorry for throwing away your dad.
  > Le dio pena. Dice que perdón por tirar a su papá.
{?j} jonah: Tell him Dad would've laughed.
  > Dile que papá se habría reído.
{?!j} mara: Tell him Dad would've laughed.
  > Dile que papá se habría reído.
nell phone: I'll tell him next year. He's scrubbing the trash cans.
  > Se lo digo el año que entra. Está lavando los botes.

== after-last-stop story
fenn phone: It's me. I'm above ground. I don't like it.
  > Soy yo. Estoy arriba de la tierra. No me gusta.
fenn phone: That meter. Hale's room only wakes up for one minute a day.
  > Ese medidor. El cuarto de Hale solo despierta un minuto al día.
fenn phone: The clock in your car's been telling you which.
  > El reloj de su carro lleva todo este tiempo diciéndoles cuál.

== after-safe-deposit story
dov phone: I've been thinking about who knew.
  > He estado pensando en quién sabía.
dov phone: I made a list. I'm on it. I've interviewed myself, and I was very convincing.
  > Hice una lista. Yo estoy en ella. Me entrevisté, y fui muy convincente.
[wait 0.8]
dov phone: I'd like someone else to check.
  > Quisiera que alguien más lo revisara.

== after-three-stories story
nell phone: Odell's been in. He ordered a coffee.
  > Vino Odell. Pidió un café.
{?j} jonah: And?
  > ¿Y?
{?!j} mara: And?
  > ¿Y?
nell phone: And I charged him for it.
  > Y se lo cobré.
[wait 1.6]
nell phone: Forty-one years. He put the money on the counter and he didn't say a word.
  > Cuarenta y un años. Dejó el dinero en la barra y no dijo ni una palabra.

== after-closing-time story
stroud phone: This is a courtesy call. You have left behind: one kettle, one bear, two chairs.
  > Llamada de cortesía. Dejaron olvidados: una tetera, un oso, dos sillas.
{?!j} mara: Keep the chairs.
  > Quédese con las sillas.
{?j} jonah: Keep the chairs.
  > Quédese con las sillas.
stroud phone: The bear is upsetting the men. Somebody has given it a badge.
  > El oso inquieta a los hombres. Alguien le puso una insignia.

== after-the-viewing story
nell phone: That coat was forty dollars a day. You've had it two.
  > Ese abrigo costaba cuarenta dólares al día. Lo tuviste dos.
{?!j} mara: I only had nine.
  > Solo tenía nueve.
{?j} jonah: She only had nine.
  > Solo tenía nueve.
nell phone: I know. I've put it on the bill. Under "Zurich".
  > Ya sé. Lo puse en la cuenta. En «Zúrich».

== after-the-quiet-room story
{?!few} nell phone: There's a line outside. They've all got envelopes. They want to know who to thank.
  > Hay fila afuera. Todos traen un sobre. Quieren saber a quién darle las gracias.
{?!few !j} mara: What did you tell them?
  > ¿Qué les dijiste?
{?!few} nell phone: I told them to sit down and eat something.
  > Que se sentaran a comer algo.
{?few} nell phone: Mrs Abello came in, from Orchard Street. She's packing. I gave her soup.
  > Vino la señora Abello, de Orchard Street. Está empacando. Le di sopa.
{?few} [wait 1.6]
{?few} nell phone: I'm not saying anything, sweetheart. I'm just telling you who came in.
  > No digo nada, corazón. Nada más te cuento quién vino.
`);
