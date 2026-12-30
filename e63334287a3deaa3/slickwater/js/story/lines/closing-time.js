/*
 * 14. Closing Time: an eviction, on a Friday night, by loudspeaker. How to write: the top of js/talk.js.
 * Stroud reads four pages; the fight is as long as that. Jonah hasn't spoken to Odell since mission 13, and 'fetch' is where he does. The school run in 13 pays off there.
 * Flags: bearhome (mission 6, saved) · oil doors window soup lights (what was got ready).
 */
RP.Talk.write('closing-time', `
== open story
odell: Friday. Nine o'clock. I called them, same as always.
  > Viernes. Nueve en punto. Los llamé, igual que siempre.
mara: And?
  > ¿Y?
odell: He said, thank you, Mister Odell, we won't be needing you after tonight.
  > Dijo: gracias, señor Odell, después de esta noche ya no lo vamos a necesitar.
[wait 1]
fenn radio: Eleven vans on Madison Street. One of them's got a lectern.
  > Once camionetas en Madison Street. Una trae un atril.
mara: How long?
  > ¿Cuánto tenemos?
fenn radio: Two minutes. He's putting his glasses on.
  > Dos minutos. Se está poniendo los lentes.
mara: Right. Everybody pick something heavy.
  > Bueno. Todos agarren algo pesado.

== open~2 story
fenn radio: Two minutes. He's looking for page one.
  > Dos minutos. Está buscando la página uno.

# --- getting ready. Each of these comes back later
== doors chat
jonah: That's the truck across the big door. Nobody's getting that open.
  > Ya está el camión contra la puerta grande. Nadie la abre.
nell: How do WE get it open?
  > ¿Y NOSOTROS cómo la abrimos?
jonah: ... One thing at a time.
  > ... Una cosa a la vez.
== oil chat
mara: Oil on the ramp. All of it.
  > Aceite en la rampa. Todo.
odell: That's the good oil.
  > Ese es el aceite bueno.
mara: They deserve it.
  > Se lo merecen.
== window chat
{?bearhome} jonah: The bear goes in the window.
  > El oso va en la ventana.
{?bearhome} mara: Why?
  > ¿Por qué?
{?bearhome} jonah: Would YOU climb in past that?
  > ¿TÚ entrarías por ahí?
{?!bearhome} jonah: Wardrobe across the window. Sorry, wardrobe.
  > El ropero contra la ventana. Perdón, ropero.
{?!bearhome} mara: Is there anything in it?
  > ¿Tiene algo adentro?
{?!bearhome} jonah: Clothes. And a different wardrobe's door.
  > Ropa. Y la puerta de otro ropero.
== soup chat
nell: I've got ten gallons on. Leek and potato.
  > Tengo cuarenta litros al fuego. Poro y papa.
mara: Is it hot?
  > ¿Está caliente?
nell: It's soup, sweetheart. Warm. I'm not a monster. It's just very, very hard to see through.
  > Es sopa, corazón. Tibia. No soy un monstruo. Nada más que no deja ver nada.
== lights chat
mara: Dov, you're on lights. When they come in, you turn them off.
  > Dov, tú en las luces. Cuando entren, las apagas.
dov: Off. Yes. And on is up?
  > Apagar. Sí. ¿Y prender es para arriba?
mara: Off, Dov. Only off.
  > Apagar, Dov. Solo apagar.
== ready chat
nell: Has everybody eaten?
  > ¿Ya comieron todos?

# --- Stroud reads
== page1 chat
stroud loud: Page one. Whereas the party of the first part, hereafter "us", owns the premises, hereafter "out".
  > Página uno. Considerando que la primera parte, en adelante «nosotros», es dueña del local, en adelante «fuera».
== page2 chat
stroud loud: Page two. The occupants shall leave quietly. "Quietly" is explained on page three.
  > Página dos. Los ocupantes saldrán en silencio. «Silencio» se explica en la página tres.
== page3 chat
stroud loud: Page three. "Quietly" means without soup. I have added that by hand.
  > Página tres. «En silencio» significa sin sopa. Eso lo agregué a mano.
== page4 chat
stroud loud: Page four. Signed, dated, and stamped. Please clap.
  > Página cuatro. Firmado, fechado y sellado. Favor de aplaudir.

== wave1 story
mara: Here they come. Big door!
  > Ahí vienen. ¡Puerta grande!
== wave2 story
fenn radio: They're on the roof. I can hear them being polite to a pigeon.
  > Están en el techo. Los oigo tratar con cortesía a una paloma.
== wave3 story
nell: The back way! Behind you!
  > ¡Por atrás! ¡Detrás de ustedes!
== petesent chat
pete radio: Hi, it's Pete. I told one of them you'd moved to Staten Island. He's gone for the ferry.
  > Hola, soy Pete. A uno le dije que se mudaron a Staten Island. Ya se fue al ferry.
== slip bark any cool=6
guard: Form six! Form SIIIX!
  > ¡Formato seis! ¡Formato SEEEIS!
== slip~2
guard: It's oil! It's all oil!
  > ¡Es aceite! ¡Todo es aceite!
== splash bark any cool=5
nell: Leek and potato!
  > ¡Poro y papa!
== splash~2
nell: And there's more where that came from!
  > ¡Y todavía queda!
== splash~3
guard: ... That's actually very good.
  > ... La verdad, está muy buena.
== dark bark any cool=9
dov: Off! I did off!
  > ¡Apagadas! ¡Las apagué!
== dark~2
dov: That was on! Sorry! That was on!
  > ¡Eso fue prender! ¡Perdón! ¡Eso fue prender!
== beargot bark once
guard: There's a BEAR up here!
  > ¡Aquí arriba hay un OSO!
== breath chat
jonah: Is that it? Is that all of them?
  > ¿Ya? ¿Esos eran todos?
mara: No.
  > No.

# --- Odell goes out by himself
== truck story
nell: Where's Odell?
  > ¿Dónde está Odell?
[wait 1]
fenn radio: Outside. They're putting the Duchess on a truck. He's holding on to the bumper.
  > Afuera. Están subiendo a la Duquesa a una grúa. Él está agarrado de la defensa.
[wait 1.4]
jonah: Stupid old man.
  > Viejo tonto.
mara: Jonah, there's—
  > Jonah, hay...
jonah: I can count.
  > Sé contar.
== holding bark any cool=8
odell: She's not on your list! Read your list!
  > ¡Ella no está en su lista! ¡Lea su lista!
== holding~2
odell: I rebuilt that gearbox with my own hands!
  > ¡Yo armé esa caja de cambios con mis propias manos!
== fetch story
! Odell wants to be left behind, for what he did. Jonah helps him up.
  > Odell quiere que lo dejen ahí, por lo que hizo. Jonah lo ayuda a levantarse.
odell: Leave me, boy. You go.
  > Déjame, muchacho. Tú vete.
jonah: No.
  > No.
odell: I'm no use to you. I sold you for a lease.
  > No te sirvo de nada. Te vendí por un contrato.
[wait 1.6]
jonah: You used to pick me up from school.
  > Tú me recogías de la escuela.
[wait 1]
odell: ... In the tow truck.
  > ... En la grúa.
jonah: In the tow truck. Come on. Up.
  > En la grúa. Ándale. Arriba.

== out story
mara: That's it. We can't hold it. Everybody to Nell's!
  > Se acabó. No podemos aguantar. ¡Todos a la fonda de Nell!
nell: My pot!
  > ¡Mi olla!
mara: You've got nine pots at the diner, Nell!
  > ¡Tienes nueve ollas en la fonda, Nell!
nell: Not like this one.
  > Como esta, ninguna.
== sign chat
[wait 0.6]
jonah: They're taking the sign down.
  > Están quitando el letrero.
odell: Don't look, son. It was always crooked.
  > No mires, hijo. Siempre estuvo chueco.

# --- two in the morning
== diner story
! The garage is gone. They all stay at Nell's diner now.
  > Se quedaron sin taller. Ahora todos viven en la cafetería de Nell.
! Hale calls. On Sunday he shows his tower to buyers. Mara asks what the top floor costs.
  > Hale llama. El domingo muestra su torre a compradores. Mara pregunta cuánto cuesta el último piso.
nell: Soup. There's plenty. It came with us.
  > Sopa. Hay bastante. Se vino con nosotros.
[wait 1]
dov: I'd like it noted that I did the lights.
  > Quiero que conste que yo estuve en las luces.
mara: You did, Dov.
  > Sí, Dov.
dov: Four times on. But eleven times off.
  > Cuatro veces las prendí. Pero once las apagué.
[wait 1.8]
hale phone: Miss Quill. No hard feelings, I hope. Is everyone warm enough?
  > Señorita Quill. Sin rencores, espero. ¿No tienen frío?
mara: We're fine.
  > Estamos bien.
hale phone: I'm so glad. I'm showing the tower on Sunday. Buyers only. Such a pity you can't come.
  > Cuánto me alegro. El domingo voy a enseñar la torre. Solo a compradores. Qué lástima que no pueda venir.
[wait 1.2]
mara: How much is it?
  > ¿Cuánto cuesta?
hale phone: I'm sorry?
  > ¿Perdón?
mara: The top one.
  > El de hasta arriba.
`);
