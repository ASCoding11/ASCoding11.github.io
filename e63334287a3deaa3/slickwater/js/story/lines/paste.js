/* Paste (js/story/paste.js): Vera Lark's necklace, Otto and his eyeglass. {?her} is Mara, {?!her} is Jonah. Vera is never not on a stage; Otto has never been impressed. How to write: the top of js/talk.js. */
RP.Talk.write('paste', `
== open story
vera phone: Vera Lark. I'm on the poster. I do eight shows a week, in a necklace that isn't mine.
  > Vera Lark. La del cartel. Hago ocho funciones por semana, con un collar que no es mío.
{?her} mara: Whose is it?
  > ¿De quién es?
{?!her} jonah: The Vera Lark? I've got the poster! Whose is it?
  > ¿Vera Lark? ¡Yo tengo el cartel! ¿De quién es?
vera phone: Corwin Hale's. He lent it to me for the photographs. It's insured for two million dollars.
  > De Corwin Hale. Me lo prestó para las fotos. Está asegurado en dos millones de dólares.
vera phone: Last night his driver asked my dresser which door sticks. Posy's nineteen. She has the only key.
  > Anoche su chofer le preguntó a mi asistente qué puerta se traba. Posy tiene diecinueve. La única llave es suya.
vera phone: So I'd like it stolen tonight, please. By somebody who isn't nineteen.
  > Así que quiero que me lo roben hoy, por favor. Alguien que no tenga diecinueve.
== dark story
vera phone: This is my minute on the wire. I'm forty feet above you, dear. Don't look up, I'm phoning.
  > Este es mi minuto en el cable. Estoy doce metros arriba de ti. No mires, que hablo por teléfono.
vera phone: The key's in the automat, behind the cherry pie. If the boys stand still, so do you.
  > La llave está en el automat, detrás del pastel de cereza. Si los muchachos se quedan quietos, tú también.
== still bark any cool=60
vera phone: And... hold. Arms up. You're a hat stand, dear.
  > Y... quietos. Brazos arriba. Tú eres un perchero.
== pie story
{?her} mara: That's a real pie.
  > Es un pastel de verdad.
{?!her} jonah: It's still warm.
  > Todavía está tibio.
vera phone: Eight times a week. We've never got to the end of the number with the same pie.
  > Ocho veces por semana. Nunca hemos terminado el número con el mismo pastel.
== got story
vera phone: They're on their feet out there. It isn't for you. It's a little bit for you.
  > Todos están de pie allá afuera. No es por ti. Es un poquito por ti.
vera phone: Take it to Otto, at The Cellar, on Seventh Avenue. He'll tell you what it is. He told me what my husband was.
  > Llévaselo a Otto, en The Cellar, en la Séptima. Él te dirá qué es. A mí me dijo qué era mi marido.
== ride1 chat
{?her} mara: Two million dollars, and she hangs it next to the throat candy.
  > Dos millones de dólares, y lo cuelga junto a las pastillas para la garganta.
{?!her} jonah: I was on a stage. In front of people. I think I was good.
  > Estuve en un escenario. Con público. Creo que lo hice bien.
== ride2 chat
{?her} mara: It isn't cold. Stones that size should be cold.
  > No está frío. Unas piedras de ese tamaño deberían estar frías.
{?!her} jonah: There was a man in row three with his mouth open. That's the job, isn't it? That's theater.
  > En la fila tres había un señor con la boca abierta. De eso se trata, ¿no? Eso es el teatro.
== ride3 chat
{?her} mara: Hale never asks for a thing back. He waits until somebody can be blamed for it.
  > Hale nunca pide que le devuelvan nada. Espera a que haya a quién culpar.
{?!her} jonah: Do you think they'll put my name in the program? They can't. That would be evidence.
  > ¿Pondrán mi nombre en el programa? No pueden. Sería una prueba.
== ride4 chat
{?her} mara: Eight men, one pie, and nobody looked at me. I've had weddings like that.
  > Ocho hombres, un pastel, y nadie me miró a mí. Ya he ido a bodas así.
{?!her} jonah: I should've taken some of the pie.
  > Debí llevarme un poco del pastel.
== end story
otto: You're from Vera. Sit. Don't clap yet. They hate it when you clap where you think it's over.
  > Vienes de parte de Vera. Siéntate. No aplaudas todavía. Odian que aplaudan donde parece que acabó.
{?her} mara: What's it worth?
  > ¿Cuánto vale?
{?!her} jonah: Is it as much as it looks?
  > ¿Vale lo que parece?
[wait 1.2]
otto: Glass. Very good glass. There's a man in Trenton who makes these. He's proud of the clasp.
  > Vidrio. Muy buen vidrio. Los hace un señor en Trenton. Está orgulloso del broche.
{?her} mara: He insured glass for two million dollars. Then he needed somebody to lose it.
  > Aseguró un vidrio en dos millones. Y luego necesitaba a alguien que lo perdiera.
{?!her} jonah: So he was going to be robbed of two million dollars that he didn't have?
  > ¿O sea que le iban a robar dos millones de dólares que no tenía?
otto: And nobody looks hard at a thing that's gone. They look hard at the girl with the key.
  > Lo que ya no está nadie lo mira de cerca. Miran de cerca a la muchacha de la llave.
otto: So. Where does it go?
  > Entonces, ¿adónde va?
? 12
- Back to Vera. Tonight -> wear
  > Con Vera. Hoy mismo
- To his insurance company -> mail
  > A su aseguradora
* You keep it, Otto -> keep
  > Quédatelo tú, Otto
vera phone: Posy says thank you. She also says there's a thumbprint in the pie.
  > Posy te da las gracias. También dice que hay una huella en el pastel.
== wear
[do wear]
vera phone: In the second act, then. In the front light, eight times a week. Let him call that stolen.
  > En el segundo acto, entonces. Con toda la luz, ocho veces por semana. A ver si dice que se lo robaron.
otto: She'll wear it better than a diamond. A diamond doesn't have to try.
  > Lo va a lucir más que un diamante. Los diamantes no se esfuerzan.
== mail
[do mail]
otto: With a note. "We found your two million dollars. Please don't drop it."
  > Con una nota: «Encontramos sus dos millones de dólares. Por favor, no los dejen caer».
== keep
[do keep]
otto: I'm seventy-one. Where would I wear it?
  > Tengo setenta y un años. ¿Dónde me lo voy a poner?
[wait 0.8]
otto: Saturdays.
  > Los sábados.
`);
