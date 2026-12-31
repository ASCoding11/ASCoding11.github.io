/*
 * 9. Forty-Seven, the second heist: a ring nobody wants, a plan and one friend, then grab or go. How to write: the top of js/talk.js.
 * Flags: loud clever quiet (the plan) · fenn dov odell (the friend) · freed (Pike was let out).
 */
RP.Talk.write('forty-seven', `
== open story
odell phone: Fifty-eight thousand by Friday, or he gets the garage.
  > Cincuenta y ocho mil para el viernes, o se queda con el garaje.
mara: So we pay Hale with Hale's money. It's in there.
  > Pues le pagamos a Hale con dinero de Hale. Está ahí adentro.
jonah: How do we look around a ring store?
  > ¿Cómo revisamos una joyería?
[wait 0.8]
mara: No.
  > No.
jonah: I didn't say anything.
  > Yo no dije nada.
mara: You bent one knee.
  > Doblaste una rodilla.

== ring1 story
pike: And how long have the happy couple been together?
  > ¿Y cuánto tiempo lleva junta la feliz pareja?
mara: Too long.
  > Demasiado.
jonah: Since birth.
  > Desde que nacimos.
pike: ... Childhood sweethearts. How lovely.
  > ... Novios de la infancia. Qué lindo.

== ring2 story
pike: This one's two carats. It's very sincere.
  > Este es de dos quilates. Es muy sincero.
jonah: Do you have one that says "sorry I'm late"?
  > ¿Tiene uno que diga «perdón por la demora»?
pike: They all say that, sir.
  > Todos dicen eso, señor.
[wait 0.6]
mara: Do you have anything insured for more than it's worth?
  > ¿Tiene algo asegurado por más de lo que vale?
pike: ... I'm sorry?
  > ... ¿Perdón?
mara: It's a joke. I'm nervous. It's my big day.
  > Es una broma. Estoy nerviosa. Es mi gran día.

== seealarm chat
mara: Alarm box. Old. Sulky. Behind the fern.
  > Caja de la alarma. Vieja. Malhumorada. Detrás del helecho.
== seecases chat
jonah: His hand hovers over that one. That one's real.
  > La mano le tiembla sobre esa. Esa es de verdad.
== seestairs chat
mara: Back stairs. Workshop above, bakery next door. Warm wall.
  > Escalera de atrás. Taller arriba, panadería al lado. Pared tibia.

== plan story
odell phone: Well? Which of you's getting married?
  > ¿Y? ¿Quién se casa?
mara: Nobody. Ever.
  > Nadie. Nunca.
? 0
- Loud: the garbage truck, through the front -> goloud
  > A lo bruto: el camión de basura, por el frente
- Clever: Dov inspects the stones -> goclever
  > Con maña: Dov inspecciona las piedras
- Quiet: down through the ceiling at four -> goquiet
  > En silencio: por el techo, a las cuatro

== goloud
[do plan loud]
jonah: Nobody looks at a garbage truck.
  > Nadie mira un camión de basura.
mara: They'll look at this one.
  > A este sí lo van a mirar.

== goclever
[do plan clever]
dov phone: I'm an insurance inspector. I'm an insurance inspector. Am I sweating?
  > Soy inspector de seguros. Soy inspector de seguros. ¿Estoy sudando?
mara: I can hear it from here.
  > Se oye hasta acá.

== goquiet
[do plan quiet]
mara: The baker starts at four-forty. Till then the only thing awake on that street is bread.
  > El panadero empieza a las cuatro cuarenta. Hasta entonces, lo único despierto en esa calle es el pan.

== friend story
jonah: One friend. Who do we bring?
  > Un amigo. ¿A quién llevamos?
? 0
- Fenn: more time -> withfenn
  > Fenn: más tiempo
- Dov: knows which stones are real -> withdov
  > Dov: sabe qué piedras son de verdad
- Odell: a better car, waiting -> withodell
  > Odell: un mejor auto, esperando

== withfenn
[do friend fenn]
fenn radio: I can keep the alarm busy. It just wants to be listened to.
  > Puedo entretener a la alarma. Solo quiere que la escuchen.

== withdov
[do friend dov]
dov phone: Real ones are cold. False ones are only trying to be. I'll need my gloves.
  > Las de verdad son frías. Las falsas solo hacen el intento. Voy a necesitar mis guantes.

== withodell
[do friend odell]
odell phone: I'll wait. I've been waiting outside places for forty years. I'll bring a cushion.
  > Yo espero. Llevo cuarenta años esperando afuera de lugares. Llevo un cojín.

# --- in
== smash1 chat
mara: Slow down. We're supposed to be collecting garbage.
  > Más despacio. Se supone que recogemos basura.
jonah: I'm late collecting garbage.
  > Voy tarde a recoger basura.
== smash2 chat
mara: A woman's just thrown a bag in the back.
  > Una señora acaba de echar una bolsa atrás.
jonah: Did you say thank you?
  > ¿Le diste las gracias?
mara: I gave her a thumbs up. I think we work here now.
  > Le hice así con el pulgar. Creo que ya trabajamos aquí.

== loudin story
jonah: Garbage collection!
  > ¡La basura!
pike: It's not Tuesday!
  > ¡Hoy no es martes!

== cleverin story
dov: Good morning. I am an inspector. Of the insurance. Which I inspect.
  > Buenos días. Soy inspector. De los seguros. Los cuales inspecciono.
pike: You're not the usual man.
  > Usted no es el de siempre.
? 12
- He's on leave. He saw something -> leave
  > Está de permiso. Vio algo
- Show him the form -> form
  > Mostrarle el formulario
* Let Dov talk -> dovtalks
  > Dejar hablar a Dov
pike: ... Very well. Count them. I'll just call your office.
  > ... Muy bien. Cuéntelas. Yo nada más llamo a su oficina.
dov: Lovely! Do! It's a wonderful office!
  > ¡Qué bien! ¡Llame! ¡Es una oficina maravillosa!

== leave
mara: He's on leave. He saw something in a set of books.
  > Está de permiso. Vio algo en unos libros de cuentas.
pike: ... What kind of something?
  > ... ¿Qué clase de algo?
mara: He won't say. He just draws it.
  > No quiere decirlo. Solo lo dibuja.
[do time 20]

== form
dov: Form nine! In three colors! You keep the pink.
  > ¡Formulario nueve! ¡En tres colores! Usted se queda con el rosa.
[do time 30]

== dovtalks
dov: The usual man is unusual. Today. I'm usual now.
  > El de siempre hoy no es el de siempre. Ahora el de siempre soy yo.
jonah: He's from head office.
  > Es de la oficina central.
[do time -15]

== quietin story
mara: Floor's thin here. He's saved money on it. Of course he has.
  > Aquí el piso es delgado. Ahorró en eso. Claro que ahorró.
jonah radio: It smells amazing out here. The oven's on.
  > Aquí afuera huele increíble. Ya prendieron el horno.
mara: The oven's not supposed to be on.
  > El horno no debería estar prendido.

# --- grab or go
== first bark once
mara: That's the rent.
  > Con eso va la renta.
== enough bark once
jonah radio: That's fifty-eight. That's the garage, Mara. We can go.
  > Ya son cincuenta y ocho. Es el garaje, Mara. Podemos irnos.
== more bark once
jonah radio: Mara? The back of the shop's a long way from the front of the shop.
  > ¿Mara? El fondo de la tienda está muy lejos del frente.
== late bark once
jonah radio: I can hear them. That's not a bakery noise.
  > Ya los oigo. Eso no es ruido de panadería.
== fake bark any cool=6
dov: Glass. Pretty glass. Leave it.
  > Vidrio. Vidrio bonito. Déjelo.

== pike story
pike: Hello? I've locked myself in the vault. With the good ones.
  > ¿Hola? Me encerré en la bóveda. Con las buenas.
mara: That was smart.
  > Muy listo.
pike: It was! And now I can't get out.
  > ¡Sí! Y ahora no puedo salir.
[wait 0.6]
? 12
- Let him out, for a price -> freehim
  > Sacarlo, por un precio
* Leave him for the fire service -> leavehim
  > Dejárselo a los bomberos

== freehim
mara: What's it worth?
  > ¿Cuánto vale?
pike: Fifteen thousand! And I never saw you!
  > ¡Quince mil! ¡Y yo nunca la vi!
mara: What did I look like?
  > ¿Cómo era yo?
pike: Tall! A man! Two men!
  > ¡Alto! ¡Un hombre! ¡Dos hombres!
[do free]

== leavehim
mara: Breathe slowly. Count something.
  > Respire despacio. Cuente algo.
pike: ... One diamond. Two diamonds...
  > ... Un diamante. Dos diamantes...

== opened story
pike: Oh, thank you. Thank you. Take it. Go. Tall! Both of you!
  > Ay, gracias. Gracias. Tome. Váyase. ¡Altos! ¡Los dos!

# --- out
== out story
{?loud} jonah: The truck's got a chandelier on it.
  > El camión trae un candelabro.
{?clever} dov: I'd like to sit down now. Am I sitting? Good.
  > Quisiera sentarme. ¿Ya estoy sentado? Bien.
{?quiet} mara: Drive. Slowly. It's four in the morning and we're a taxi.
  > Maneja. Despacio. Son las cuatro de la mañana y somos un taxi.
{?quiet} jonah: I bought bread.
  > Compré pan.
{?quiet} mara: You bought bread. At a robbery.
  > Compraste pan. En un robo.
{?quiet} jonah: He'd seen me! I had to be buying something!
  > ¡Me vio! ¡Algo tenía que estar comprando!

== road chat
mara: "Since birth."
  > «Desde que nacimos».
jonah: It was true!
  > ¡Era verdad!
mara: He offered us a matching set.
  > Nos ofreció un juego a juego.
[wait 1]
jonah: Dad would've bought you one. If you'd ever wanted one.
  > Papá te habría comprado uno. Si alguna vez hubieras querido.
mara: He'd have made it. And it would've had a combination.
  > Lo habría hecho él. Y habría tenido combinación.
== road2 chat
mara: You're still wearing the ring.
  > Todavía traes puesto el anillo.
jonah: It's stuck.
  > Se atoró.
mara: Since when?
  > ¿Desde cuándo?
jonah: Since "how lovely".
  > Desde el «qué lindo».

# --- lunch on the library steps, beside the lion: the stones, and the officer of mission 8
== steps story
! Three big stones are left to test. Breathe on them: a diamond clears right away, glass stays foggy.
  > Quedan tres piedras grandes por probar. Échales aliento: el diamante se aclara al instante, el vidrio no.
! The first cleared at once. The second took its time. The third cleared.
  > La primera se aclaró al instante. La segunda se tardó. La tercera se aclaró.
[wait 0.6]
jonah: The whole city's looking for us.
  > Toda la ciudad nos está buscando.
mara: Nobody's looking for two people having lunch.
  > Nadie busca a dos personas almorzando.
jonah: That isn't lunch. That's a robbery in a sandwich bag.
  > Eso no es un almuerzo. Es un robo en una bolsa de sándwich.
mara: So chew.
  > Pues mastica.
[wait 0.8]
mara: Three big ones. Dad's test. Breathe on it: a diamond clears right away. Glass stays foggy.
  > Tres grandes. La prueba de papá: échale el aliento. El diamante se aclara enseguida. El vidrio, no.
jonah: One. Haah. ... Gone already.
  > Uno. Jaah. ... Ya se fue.
jonah: Two. Haah. ... It's thinking about it.
  > Dos. Jaah. ... Lo está pensando.
jonah: Three. Haah. ... Gone. I think. There was a pigeon.
  > Tres. Jaah. ... Se fue. Creo. Había una paloma.
mara: So which one's glass?
  > Entonces, ¿cuál es de vidrio?
? 12
- The first one -> wrong
  > El primero
- The second one -> right
  > El segundo
* The third one -> wrong
  > El tercero

== right
[do stone 1]
jonah: Two. Two's glass.
  > El dos. El dos es de vidrio.
mara: Good. Lose it.
  > Bien. Deshazte de él.
jonah: I could've been a jeweler.
  > Yo podría haber sido joyero.
mara: You're sitting on number three.
  > Estás sentado sobre el tres.

== wrong
[do stone 0]
jonah: That one. ... There. The pigeon can have it.
  > Ese. ... Ya. Que se lo quede la paloma.
mara: That was a diamond.
  > Ese era un diamante.
jonah: ... How fast is a pigeon?
  > ... ¿Qué tan rápida es una paloma?
mara: Four thousand dollars faster than you.
  > Cuatro mil dólares más rápida que tú.

== officer story
[do officer]
[wait 2.8]
officer: Sir. I know you. You leaned on my car.
  > Señor. Yo lo conozco. Usted se recargó en mi patrulla.
jonah: It's a very good car.
  > Es una patrulla muy buena.
officer: What's in the bag?
  > ¿Qué trae en la bolsa?
? 9
- Lunch -> lunch
  > El almuerzo
- Diamonds -> truth
  > Diamantes
* Offer him a sandwich -> share
  > Ofrecerle un sándwich
officer: Eight minutes left on my shift. Eat up. And stay off the lion.
  > Me quedan ocho minutos de turno. Coman. Y no se suban al león.
[wait 0.8]
mara: Now we go pay the loan.
  > Ahora sí, vamos a pagar el préstamo.

== lunch
jonah: Lunch.
  > El almuerzo.
officer: It sparkles.
  > Brilla.
mara: It's rock candy. He's never grown out of it.
  > Es azúcar cristalizada. Nunca se le quitó el gusto.

== truth
jonah: Diamonds.
  > Diamantes.
[wait 1.4]
officer: Ha! Diamonds. I'm telling my wife that one.
  > ¡Ja! Diamantes. Esa se la cuento a mi esposa.
mara (whisper): Never do that again.
  > No vuelvas a hacer eso.

== share
jonah: Sandwich?
  > ¿Un sándwich?
officer: What kind?
  > ¿De qué?
mara (whisper): The other bag, Jonah. The other bag.
  > La otra bolsa, Jonah. La otra bolsa.
jonah: ... Ham.
  > ... De jamón.

== end story
! Hale sent the money back. He never wanted the loan paid, he wants the garage.
  > Hale devolvió el dinero. Nunca quiso que pagaran el préstamo, quiere el taller.
! He is looking for something in the buildings he buys.
  > Busca algo en los edificios que compra.
[wait 0.5]
odell: "Dear Mr. Odell. Thank you for your kind payment, which I am returning."
  > «Estimado señor Odell: Gracias por su amable pago, el cual le devuelvo».
jonah: Returning?
  > ¿Lo devuelve?
odell: "The garage was never about the money. With warm regards, M. Hale." He's put a cookie in.
  > «El garaje nunca fue por el dinero. Con afecto, M. Hale». Puso una galleta.
[wait 1]
mara: Then what does he want with a garage?
  > ¿Entonces para qué quiere un garaje?
nell: He's not buying garages, hon. He's looking for something.
  > No está comprando garajes, mi vida. Está buscando algo.
`);
