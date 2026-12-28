// Hype Cycle Exchange in Spanish (../lang.js, notes in _docs/site/lang.md). Player names and chat are never translated.
// Text from the rounds file or the database (stories, briefings, company names) is shown as written.
if (window.BackRoomLang) (function(){
  const add = BackRoomLang.add.bind(BackRoomLang);

  add({
    // header and landing
    "Two editions: AI Hype or Decades (1980–2008)": "Dos ediciones: fiebre de la IA o Décadas (1980–2008)",
    "Music on": "Música sí", "Music off": "Música no", "Sounds on": "Sonido sí", "Sounds off": "Sonido no",
    "Music off (click to turn on)": "Música apagada (clic para encender)", "Music on (click to turn off)": "Música encendida (clic para apagar)",
    "Sound effects on": "Efectos encendidos", "Sound effects off": "Efectos apagados",
    "Sound effects on (click to turn off)": "Efectos encendidos (clic para apagar)", "Sound effects off (click to turn on)": "Efectos apagados (clic para encender)",
    "Lobby": "Sala de espera",
    "A stock market game. Buy what you think will rise, short what you think will fall, and try to beat the market. Pick how you want to play:":
      "Un juego de bolsa. Compra lo que creas que va a subir, vende en corto lo que creas que va a bajar e intenta ganarle al mercado. Elige cómo jugar:",
    "Solo · new every day": "En solitario · nuevo cada día",
    "Daily Challenge": "Reto diario",
    "A brand-new market every day, the same one for everyone. Five quick rounds: read the rumors, make your trades, and see if you can beat the index. Share your score and keep your streak alive.":
      "Un mercado nuevo cada día, el mismo para todos. Cinco rondas rápidas: lee los rumores, haz tus operaciones y ve si le ganas al índice. Comparte tu resultado y cuida tu racha.",
    "Play today's market": "Juega el mercado de hoy",
    "Multiplayer · host a class game": "Multijugador · partida de clase",
    "Multiplayer": "Multijugador",
    "One host runs timed rounds on a projector while everyone trades on their own phone. Play the": "Un anfitrión dirige rondas con reloj en un proyector y cada quien opera desde su teléfono. Juega la",
    "AI Hype edition": "Edición fiebre de la IA",
    "(seven made-up years of AI mania) or the": "(siete años inventados de locura por la IA) o la",
    "Decades Edition": "Edición Décadas",
    "(real companies in disguise, 1980–2008).": "(empresas reales disfrazadas, 1980–2008).",
    "Join with a code, or host with a results file.": "Únete con un código o crea una partida con un archivo de resultados.",
    "Join or host a game ↓": "Unirse o crear partida ↓",
    "Join a game": "Unirse a una partida",
    "Game code": "Código de partida",
    "Team or player name": "Nombre de equipo o jugador",
    "Join": "Unirse",
    "Host a game": "Crear una partida",
    "Choose a results file from your computer:": "Elige un archivo de resultados de tu computadora:",
    "for the AI Hype edition or": "para la edición fiebre de la IA o",
    "for the Decades Edition. It holds the secret results and never goes on the website.": "para la Edición Décadas. Tiene los resultados secretos y nunca se sube al sitio.",
    "Round results file": "Archivo de resultados",
    "Create game": "Crear partida",
    "New to hosting? One-page teacher guide": "¿Primera vez? Guía de una página para docentes",
    "Game version 2.0 · supports the Decades Edition": "Versión 2.0 del juego · incluye la Edición Décadas",

    // the theme button at the top (theme.js)
    'Colour theme': 'Tema de colores',
    'Auto': 'Auto',
    'Light': 'Claro',
    'Dark': 'Oscuro',
    'dark on this page': 'oscuro en esta página',
    'light on this page': 'claro en esta página',
    'follows this device': 'sigue a este dispositivo',
    'Theme: Light': 'Tema: Claro',
    'Theme: Dark': 'Tema: Oscuro',
    'Theme: Auto (dark on this page)': 'Tema: Auto (oscuro en esta página)',
    'Theme: Auto (light on this page)': 'Tema: Auto (claro en esta página)',
    'Theme: Auto (follows this device)': 'Tema: Auto (sigue a este dispositivo)',
    // game screen and host panel
    "Current prices": "Precios actuales", "Headlines": "Titulares", "Host controls": "Controles del anfitrión", "Sections": "Secciones",
    "Players join with this code": "Los jugadores se unen con este código",
    "Trading window": "Tiempo para operar",
    "1 minute": "1 minuto", "2 minutes": "2 minutos", "3 minutes": "3 minutos", "5 minutes": "5 minutos", "8 minutes": "8 minutos", "10 minutes": "10 minutos",
    "Open trading": "Abrir mercado", "+1 minute": "+1 minuto", "Close trading now": "Cerrar mercado ya", "Reveal results": "Revelar resultados",
    "Reveal the podium": "Revelar el podio", "Reset game": "Reiniciar partida",
    "Replay the podium on every screen": "Repetir el podio en todas las pantallas",
    "🏆 Reveal the podium": "🏆 Revelar el podio", "🏆 Replay the podium on every screen": "🏆 Repetir el podio en todas las pantallas",
    "Click again to erase all trades": "Haz clic otra vez para borrar todo",
    "Game rules (you can change these any time)": "Reglas (puedes cambiarlas cuando quieras)",
    "Capital gains taxes": "Impuestos sobre ganancias", "30% short-term, 15% after 2+ years": "30% a corto plazo, 15% tras 2 años o más",
    "Short selling": "Ventas en corto", "Sell shares you don't own to bet on a fall": "Vende acciones que no tienes para apostar a que bajen",
    "Trade": "Operar", "News": "Noticias", "Markets": "Mercados", "🏆 Podium": "🏆 Podio",
    "Market briefing": "Informe del mercado", "Market": "Mercado",
    "Shares per trade": "Acciones por operación",
    "Your account": "Tu cuenta",
    "After-tax value (what you'd keep if you sold everything)": "Valor tras impuestos (lo que te quedaría si vendes todo)",
    "Account value": "Valor de la cuenta", "Value before tax": "Valor antes de impuestos", "Return after tax": "Rendimiento tras impuestos",
    "Cash": "Efectivo", "Taxes paid": "Impuestos pagados", "Tax if you sold now": "Impuesto si vendes ahora", "Losses saved for later": "Pérdidas guardadas",
    "Long positions": "Posiciones largas", "Short positions": "Posiciones cortas",
    "Stock": "Acción", "Shares": "Acciones", "Value": "Valor", "Gain": "Ganancia", "Tax if sold": "Impuesto al vender",
    "Leaderboard": "Clasificación", "0 players": "0 jugadores", "🏆 Open the podium": "🏆 Abrir el podio",
    "How to play": "Cómo jugar", "How it works": "Cómo funciona",

    // rules list
    "Everyone starts with $10,000. Trade only while the timer is running.": "Todos empiezan con $10,000. Solo se opera mientras corre el reloj.",
    "Buy": "Compra", "if you think a stock will rise.": "si crees que una acción va a subir.",
    "Sell": "Vende", "shares you don't own to": "acciones que no tienes para operar en", "short": "corto",
    "it and profit if it falls.": "y gana si baja.",
    "if you think a stock will rise, and": "si crees que una acción va a subir, y", "sell": "vende",
    "shares you own to lock in gains. Short selling is turned off in this game.": "tus acciones para asegurar ganancias. Las ventas en corto están apagadas en esta partida.",
    "You can't spend more cash than you have": "No puedes gastar más efectivo del que tienes",
    ", and your shorts can't be worth more than your whole account": ", y tus cortos no pueden valer más que toda tu cuenta",
    "After trading closes, the host reveals the year's news and new prices. Open the": "Cuando cierra el mercado, el anfitrión revela las noticias y los nuevos precios. Abre la pestaña",
    "tab for every story and the": "para ver todas las noticias y la pestaña",
    "tab for charts.": "para ver las gráficas.",
    "Taxes:": "Impuestos:",
    "when you sell for a profit you pay tax on the gain. Shares held through fewer than 2 years of results pay": "si vendes con ganancia pagas impuesto. Las acciones con menos de 2 años de resultados pagan",
    "30% short-term": "30% a corto plazo", "tax; shares held 2 or more years pay": "y las de 2 años o más pagan",
    "15% long-term": "15% a largo plazo", "tax. Profits on shorts are always short-term.": ". Las ganancias en corto siempre son a corto plazo.",
    "Losses aren't taxed. They're saved and lower the tax on your next gains.": "Las pérdidas no pagan impuesto. Se guardan y bajan el de tus próximas ganancias.",
    "The leaderboard ranks everyone by": "La clasificación ordena a todos por",
    "after-tax value": "valor tras impuestos", ": what you'd keep if you sold everything today.": ": lo que te quedaría si vendes todo hoy.",
    "Taxes are turned off in this game, so you keep every dollar of profit.": "Los impuestos están apagados, así que te quedas con cada dólar de ganancia.",
    "If a company goes bankrupt its stock goes to $0: owners lose everything": "Si una empresa quiebra, su acción llega a $0: los dueños lo pierden todo",
    ", and short sellers profit on the full sale price": ", y quienes vendieron en corto ganan todo el precio de venta",
    "Leave this game": "Salir de la partida",

    // news and markets
    "All market news": "Todas las noticias", "Newest first": "Lo más reciente primero", "Filter news by company": "Filtrar noticias por empresa",
    "All companies": "Todas", "LATEST": "NUEVO",
    "News appears here when the host reveals each year's results. Every story for every company will be listed, newest year first.":
      "Las noticias aparecen cuando el anfitrión revela los resultados de cada año. Verás todas las de cada empresa, con el año más reciente primero.",
    "Going in": "Antes de empezar", "Delisted": "Retirada", "Bankrupt": "Quiebra", "Not public": "Sin cotizar", "Who were they really?": "¿Quiénes eran en realidad?",
    "About this game": "Sobre esta partida",
    "New price ${p}": "Precio nuevo ${p}", "Market briefing ·": "Informe del mercado ·", "{a} ({b}) was": "{a} ({b}) era",
    "Growth chart": "Gráfica de crecimiento", "Price charts": "Gráficas de precios", "Price table": "Tabla de precios",
    "Growth of $100": "Crecimiento de $100", "If you'd put $100 in each stock at the start": "Si hubieras puesto $100 en cada acción al inicio",
    "$100 in each stock at the start · log scale: each line up is 10× more": "$100 en cada acción al inicio · escala log: cada línea es 10× más",
    "Share prices": "Precios de las acciones", "Each chart has its own scale": "Cada gráfica tiene su propia escala",
    "Growth of $100 invested in each stock at the start": "Crecimiento de $100 invertidos en cada acción al inicio",
    "Charts fill in as the host reveals each year. Every stock starts at $100 here (or at its IPO) so you can compare them fairly.":
      "Las gráficas se llenan cuando el anfitrión revela cada año. Cada acción empieza en $100 (o en su salida a bolsa) para compararlas bien.",
    "Charts fill in as the host reveals each round. Every stock starts at $100 here (or at its IPO) so you can compare them fairly.":
      "Las gráficas se llenan cuando el anfitrión revela cada ronda. Cada acción empieza en $100 (o en su salida a bolsa) para compararlas bien.",
    "{a} share price by year": "Precio de {a} por año", "Line chart": "Gráfica de líneas",
    "Period": "Periodo", "Year": "Año", "Price": "Precio", "Change": "Cambio", "Market cap": "Valor de mercado", "Revenue": "Ingresos",
    "Rev growth": "Crec. ingresos", "Net income": "Ganancia neta", "P/E": "P/G", "Div yield": "Dividendo %", "Div / share": "Div. por acción", "Since start": "Desde el inicio",
    "Company profile & stats": "Perfil y datos de la empresa", "Stats by round": "Datos por ronda", "Stats by year": "Datos por año",
    "IPO price": "Precio de salida", "Start": "Inicio", "Start ({x})": "Inicio ({x})", "n/a": "n/d",
    "Sell / short": "Vender / corto", "Soon": "Pronto", "New listing": "Recién listada",
    "Own {n}": "Tienes {n}", "Short {n}": "En corto {n}", "Max buy {a} · max sell {b}": "Compra máx. {a} · venta máx. {b}",
    "Bankrupt and delisted: can't be traded": "En quiebra y retirada: no se puede operar",
    "No positions yet. Pick a stock and trade while the timer runs.": "Aún no tienes posiciones. Elige una acción y opera mientras corre el reloj.",
    "{x} (short)": "{x} (en corto)",
    "30% short-term": "30% a corto plazo", "30% · long-term in {n} yr": "30% · largo plazo en {n} año(s)",
    "{a} → really {b}": "{a} → en realidad {b}",

    // crawl
    "Open the News tab for every full story.": "Abre la pestaña Noticias para ver las notas completas.",
    "Short-term gains are taxed 30%. Hold 2+ years and pay just 15%.": "Las ganancias a corto plazo pagan 30%. Espera 2 años o más y pagas solo 15%.",
    "Think a stock will crash? Sell shares you don't own and profit if it falls.": "¿Crees que una acción va a caer? Vende acciones que no tienes y gana si baja.",
    "Analysts warn that at least one company won't survive the years ahead.": "Los analistas advierten que al menos una empresa no sobrevivirá.",
    "BANKRUPT": "QUIEBRA", "MORE": "MÁS", "WELCOME": "BIENVENIDA", "TAXES": "IMPUESTOS", "SHORTING": "EN CORTO", "MARKET": "MERCADO",

    // standings and podium
    "first place": "primer lugar", "you": "tú", "{n} player": "{n} jugador", "{n} players": "{n} jugadores",
    "{n} player · after tax": "{n} jugador · tras impuestos", "{n} players · after tax": "{n} jugadores · tras impuestos",
    "🏆 Back to the podium": "🏆 Volver al podio",
    "🏆 The podium reveal is on. The standings unlock once the winner is announced.": "🏆 El podio está en marcha. La clasificación se abre cuando se anuncie al ganador.",
    "🏆 Final standings are hidden until the podium reveal.": "🏆 La clasificación final está oculta hasta el podio.",
    "Players appear here as they join.": "Los jugadores aparecen aquí al unirse.",
    "NEW LEADER": "NUEVO LÍDER", "TOP 3": "TOP 3", "MOVING UP": "SUBIENDO",
    "You take first place!": "¡Tomas el primer lugar!", "{name} takes first place!": "¡{name} toma el primer lugar!",
    "You climb to #{n}, passing {k} player.": "Subes al puesto #{n} y pasas a {k} jugador.", "You climb to #{n}, passing {k} players.": "Subes al puesto #{n} y pasas a {k} jugadores.",
    "{name} climbs to #{n}, passing {k} player.": "{name} sube al #{n} y pasa a {k} jugador.", "{name} climbs to #{n}, passing {k} players.": "{name} sube al #{n} y pasa a {k} jugadores.",
    "You passed {k} player. Now #{n}.": "Pasaste a {k} jugador. Ahora eres #{n}.", "You passed {k} players. Now #{n}.": "Pasaste a {k} jugadores. Ahora eres #{n}.",
    "Sound on": "Sonido sí", "Sound off": "Sonido no", "🔊 Sound on": "🔊 Sonido sí", "🔇 Sound off": "🔇 Sonido no", "↻ Replay": "↻ Repetir",
    "✕ Close": "✕ Cerrar", "Final standings": "Clasificación final", "Share my result": "Compartir mi resultado", "Share your result": "Comparte tu resultado",
    "Drawing your card…": "Dibujando tu tarjeta…", "Share": "Compartir", "Save picture": "Guardar imagen", "Copy text": "Copiar texto",
    "Your result as text": "Tu resultado en texto",
    "The picture is made on this device and shows only your own numbers. No names are on it.": "La imagen se crea en este dispositivo y solo muestra tus números. No lleva nombres.",
    "(you!)": "(¡tú!)", "You finished": "Quedaste", "of {n} with {money} ({p}).": "de {n} con {money} ({p}).",
    "{n} player took part. Thanks for playing!": "Participó {n} jugador. ¡Gracias por jugar!", "{n} players took part. Thanks for playing!": "Participaron {n} jugadores. ¡Gracias por jugar!",
    "You win!": "¡Ganaste!", "{name} wins!": "¡{name} gana!", "No players joined this game.": "Nadie se unió a esta partida.",
    "In third place…": "En tercer lugar…", "In second place…": "En segundo lugar…", "And the winner is…": "Y el ganador es…",
    "Your result card": "Tu tarjeta de resultado",
    "Shared with the picture.": "Compartido con la imagen.", "Shared as text.": "Compartido como texto.",
    "Sharing didn't work here. Try Save picture or Copy text.": "No se pudo compartir aquí. Prueba Guardar imagen o Copiar texto.",
    "Sharing didn't work here. Try Copy text.": "No se pudo compartir aquí. Prueba Copiar texto.",
    "Picture saved. Look in your downloads.": "Imagen guardada. Búscala en tus descargas.",
    "Couldn't save the picture here. Press and hold the picture to save it.": "No se pudo guardar aquí. Mantén presionada la imagen para guardarla.",
    "Copied. Paste it anywhere.": "Copiado. Pégalo donde quieras.",
    "Couldn't copy by itself. The text is in the box: select it and copy.": "No se copió solo. El texto está en el cuadro: selecciónalo y cópialo.",
    "The picture couldn't be drawn on this device. You can still copy the text.": "No se pudo dibujar la imagen en este dispositivo. Aún puedes copiar el texto.",
    "The picture couldn't be drawn on this device. You can still share or copy the text.": "No se pudo dibujar la imagen en este dispositivo. Aún puedes compartir o copiar el texto.",
    "The picture can't be shown on this device. You can still copy the text.": "No se puede mostrar la imagen en este dispositivo. Aún puedes copiar el texto.",
    "The picture can't be shown on this device. You can still share it or copy the text.": "No se puede mostrar la imagen en este dispositivo. Aún puedes compartirla o copiar el texto.",
    "Your result card: number {i} of {n} player, final value {v}, return {r}.": "Tu tarjeta: puesto {i} de {n} jugador, valor final {v}, rendimiento {r}.",
    "Your result card: number {i} of {n} players, final value {v}, return {r}.": "Tu tarjeta: puesto {i} de {n} jugadores, valor final {v}, rendimiento {r}.",
    "I finished #{i} of {n} in a Hype Cycle Exchange class game, up {x}%.": "Quedé #{i} de {n} en una partida de clase de Hype Cycle Exchange, con +{x}%.",
    "I finished #{i} of {n} in a Hype Cycle Exchange class game, down {x}%.": "Quedé #{i} de {n} en una partida de clase de Hype Cycle Exchange, con -{x}%.",

    // share card (drawn on canvas)
    "Daily Challenge · #{n}": "Reto diario · #{n}", "A new market every day, the same one for everyone": "Un mercado nuevo cada día, el mismo para todos",
    "{n}-DAY STREAK": "RACHA DE {n} DÍAS", "Beat the market by {g} points": "Le ganó al mercado por {g} puntos",
    "The market won by {g} points": "El mercado ganó por {g} puntos", "Level with the market": "Empate con el mercado",
    "Daily 500: {x}": "Daily 500: {x}", "GROWTH OF $100": "CRECIMIENTO DE $100", "You": "Tú",
    "Class game": "Partida de clase", "Class game · {edition}": "Partida de clase · {edition}",
    "A live stock market game for a whole class": "Un juego de bolsa en vivo para toda la clase",
    "of {n} player": "de {n} jugador", "of {n} players": "de {n} jugadores",
    "FINAL VALUE AFTER TAX": "VALOR FINAL TRAS IMPUESTOS", "FINAL VALUE": "VALOR FINAL",
    "RETURN AFTER TAX": "RENDIMIENTO TRAS IMPUESTOS", "RETURN": "RENDIMIENTO",
    "Everyone started with $10,000.": "Todos empezaron con $10,000.",

    // status, messages
    "Trading open": "Mercado abierto", "Trading closed": "Mercado cerrado", "Results": "Resultados", "Final": "Final",
    "Game {code}": "Partida {code}", "· place your trades": "· haz tus operaciones", "· waiting for results": "· esperando resultados",
    "Game over · final standings": "Fin del juego · clasificación final",
    "Time's up. Trading closed.": "Se acabó el tiempo. Mercado cerrado.",
    "That game no longer exists.": "Esa partida ya no existe.",
    "Lost the connection to the game. Reload the page to reconnect.": "Se perdió la conexión con la partida. Recarga la página para reconectar.",
    "TRADING OPEN": "MERCADO ABIERTO", "RULE CHANGE": "CAMBIO DE REGLAS",
    "Results are in. Check the News tab for every story.": "Ya hay resultados. Revisa la pestaña Noticias.",
    "Taxes are now on.": "Ahora hay impuestos.", "Taxes are now off.": "Ya no hay impuestos.",
    "Short selling is now allowed.": "Ya se permite vender en corto.", "Short selling is now off.": "Ya no se permite vender en corto.",
    "Joining…": "Uniéndote…",
    "No game has that code. Check it with your host.": "Ninguna partida tiene ese código. Confírmalo con tu anfitrión.",
    "Couldn't join. Check your internet connection and try again.": "No se pudo entrar. Revisa tu conexión e intenta de nuevo.",
    "That code is for another game, not Hype Cycle Exchange. Check it with your host.": "Ese código es de otro juego, no de Hype Cycle Exchange. Confírmalo con tu anfitrión.",
    "That code is for another game, {game}. Open that one to join.": "Ese código es de otro juego, {game}. Abre ese para entrar.",
    "Trading closed before your trade got there, so it didn't count.": "El mercado cerró antes de que llegara tu operación, así que no contó.",
    "{name}'s account was put back to their last trade.": "La cuenta de {name} volvió a su última operación.",
    "This file couldn't be read. Pick rounds.json or rounds-decades.json.": "No se pudo leer el archivo. Elige rounds.json o rounds-decades.json.",
    "That file isn't a valid rounds.json. Use the rounds.json that came with the game.": "Ese archivo no es un rounds.json válido. Usa el que viene con el juego.",
    "Creating game…": "Creando partida…",
    "Couldn't create the game. Check that the Firestore rules from firestore.rules are published.": "No se pudo crear la partida. Revisa que las reglas de Firestore de firestore.rules estén publicadas.",
    "Enter a whole number of shares, 1 or more.": "Escribe un número entero de acciones, 1 o más.",
    "Trading is closed. Wait for the host to open the next round.": "El mercado está cerrado. Espera a que el anfitrión abra la siguiente ronda.",
    "{x} is bankrupt and can't be traded.": "{x} está en quiebra y no se puede operar.",
    "Short selling is off in this game. You can sell up to the {n} shares of {x} you own.": "No hay ventas en corto en esta partida. Puedes vender hasta las {n} acciones de {x} que tienes.",
    "Short selling is off in this game, so you can only sell shares you own.": "No hay ventas en corto en esta partida, así que solo puedes vender lo que tienes.",
    "Not enough cash. You can buy up to {n} shares of {x}.": "No te alcanza. Puedes comprar hasta {n} acciones de {x}.",
    "That short is too big for your account. You can sell up to {n} shares of {x}.": "Ese corto es demasiado para tu cuenta. Puedes vender hasta {n} acciones de {x}.",
    "The trade didn't go through. Check your connection and try again.": "La operación no se hizo. Revisa tu conexión e intenta de nuevo.",
    "Trading window updated.": "Tiempo actualizado.",
    "The podium is playing on every screen. Turn the projector volume up!": "El podio se ve en todas las pantallas. ¡Sube el volumen del proyector!",
    "Taxes are on. Profits are taxed when players sell.": "Impuestos activados. Las ganancias pagan impuesto al vender.",
    "Taxes are off. Players keep all their profits.": "Impuestos apagados. Los jugadores se quedan con toda la ganancia.",
    "Short selling is on.": "Ventas en corto activadas.",
    "Short selling is off. Players can still buy back shorts they already have.": "Ventas en corto apagadas. Aún se pueden recomprar los cortos abiertos.",
    "Added one minute.": "Se sumó un minuto.", "Trading closed.": "Mercado cerrado.",
    "Couldn't reveal results. Try again.": "No se pudieron revelar los resultados. Intenta de nuevo.",
    "Game reset. Everyone is back to $10,000 in the lobby.": "Partida reiniciada. Todos vuelven a la sala con $10,000.",
    "Reset didn't finish. Try again.": "El reinicio no terminó. Intenta de nuevo.",
    "That didn't save. Check your connection and try again.": "No se guardó. Revisa tu conexión e intenta de nuevo.",
    "Final results are in. The podium is playing on every screen. Turn the volume up!": "Ya están los resultados finales. El podio se ve en todas las pantallas. ¡Sube el volumen!",
    "Not connected to the class games yet. Wait a moment and try again.": "Aún no hay conexión con las partidas de clase. Espera un momento e intenta de nuevo.",
    "The class games didn't load. Try another network, then reload this page.": "Las partidas de clase no cargaron. Prueba otra red y recarga la página.",
    "The class games didn't load, so you can't join or host one right now. The Daily Challenge still works. If you're on a school or work network it may be blocking them: try another one, then reload this page.":
      "Las partidas de clase no cargaron, así que por ahora no puedes unirte ni crear una. El Reto diario sí funciona. Si usas una red de escuela o trabajo, quizá las bloquea: prueba otra y recarga la página.",
    "Setup isn't finished: paste your Firebase settings into FIREBASE_CONFIG near the top of index.html. See README.md for the steps. The Daily Challenge works without them.":
      "Falta configurar: pega tus datos de Firebase en FIREBASE_CONFIG al inicio de index.html. Mira los pasos en README.md. El Reto diario funciona sin ellos.",
    "Connecting…": "Conectando…",
    "Still connecting to the class games. You can play the Daily Challenge while you wait.": "Seguimos conectando con las partidas de clase. Mientras, puedes jugar el Reto diario.",
    "Couldn't get back into your class game {code}. Check your internet connection. This page keeps trying by itself.": "No se pudo volver a tu partida {code}. Revisa tu conexión. La página sigue intentando sola.",
    "Can't reach the class games right now, so you can't join or host one yet. The Daily Challenge still works. Check your internet connection; if you're on a school or work network it may be blocking them, so try another one. This page keeps trying by itself.":
      "No hay acceso a las partidas de clase, así que aún no puedes unirte ni crear una. El Reto diario sí funciona. Revisa tu conexión; una red de escuela o trabajo puede bloquearlas, así que prueba otra. La página sigue intentando sola.",

    // Daily Challenge screen
    "← All game modes": "← Todos los modos", "Prices": "Precios", "Rounds": "Rondas", "Briefing": "Informe", "What happened": "Qué pasó",
    "Final results": "Resultados finales", "Your portfolio": "Tu portafolio",
    "Rumors are right most of the time, not always": "Los rumores casi siempre aciertan, no siempre",
    "Lock in trades · see what happens →": "Confirmar · ver qué pasa →", "Lock in final trades · see what happens →": "Confirmar final · ver qué pasa →",
    "Portfolio value": "Valor del portafolio", "Your return": "Tu rendimiento", "The market": "El mercado", "Trades": "Operaciones",
    "How the daily works": "Cómo funciona el reto",
    "Everyone gets the same market today. A new one arrives at midnight.": "Hoy todos tienen el mismo mercado. El nuevo llega a medianoche.",
    "Five rounds. Before each one, read the briefing, then buy what you think will rise and short what you think will fall.":
      "Cinco rondas. Antes de cada una, lee el informe; luego compra lo que creas que sube y vende en corto lo que creas que baja.",
    "Rumors are right about two times out of three. Think about which industries the news would help or hurt.": "Los rumores aciertan unas dos de cada tres veces. Piensa a qué industrias ayuda o daña la noticia.",
    "Beat the": "Gánale al", "Daily 500 Index": "Índice Daily 500", "to win the day. No taxes in the daily.": "para ganar el día. En el reto no hay impuestos.",
    "Index fund · the whole market · Owns a slice of 500 companies. Moves with the overall market.": "Fondo índice · todo el mercado · Tiene una parte de 500 empresas. Se mueve con el mercado.",
    "Gone": "Fuera", "Bankrupt: can't be traded": "En quiebra: no se puede operar", "Trading reopens next round": "El mercado reabre la próxima ronda",
    "Daily Challenge #{n} · Round {k} of 5": "Reto diario #{n} · Ronda {k} de 5", "Practice market · Round {k} of 5": "Mercado de práctica · Ronda {k} de 5",
    "Daily Challenge #{n} · Final results": "Reto diario #{n} · Resultados finales", "Practice market · Final results": "Mercado de práctica · Resultados finales",
    "Practice · doesn't count toward your stats": "Práctica · no cuenta en tus estadísticas", "Practice": "Práctica", "Today": "Hoy",
    "Round {n}": "Ronda {n}", "Round {n}: {x}": "Ronda {n}: {x}",
    "All cash. Make a trade to get in the game.": "Todo en efectivo. Haz una operación para entrar al juego.",
    "Round {n} briefing": "Informe de la ronda {n}", "The economy": "La economía", "Company rumor": "Rumor de empresa",
    "Round {n}: what happened": "Ronda {n}: qué pasó", "Your portfolio {x} this round": "Tu portafolio {x} esta ronda",
    "The economy rumor was right. The company rumor was right.": "El rumor de la economía acertó. El de la empresa acertó.",
    "The economy rumor was right. The company rumor was wrong.": "El rumor de la economía acertó. El de la empresa falló.",
    "The economy rumor was wrong. The company rumor was right.": "El rumor de la economía falló. El de la empresa acertó.",
    "The economy rumor was wrong. The company rumor was wrong.": "El rumor de la economía falló. El de la empresa falló.",
    "You made {x}.": "Ganaste {x}.", "You lost {x}.": "Perdiste {x}.", "See final results →": "Ver resultados finales →", "Start round {n} →": "Empezar ronda {n} →",
    "You beat the market": "Le ganaste al mercado", "The market won today": "Hoy ganó el mercado",
    "You beat the market by {x} points. The Daily 500 did {y}.": "Le ganaste al mercado por {x} puntos. El Daily 500 hizo {y}.",
    "The market beat you by {x} points. The Daily 500 did {y}.": "El mercado te ganó por {x} puntos. El Daily 500 hizo {y}.",
    "Practice market": "Mercado de práctica", "Daily Challenge #{n}": "Reto diario #{n}",
    "Your result each round": "Tu resultado por ronda", "Daily 500": "Daily 500", "Your portfolio versus the market, growth of $100": "Tu portafolio contra el mercado, crecimiento de $100",
    "Play a practice market": "Jugar un mercado de práctica", "Play today's challenge": "Jugar el reto de hoy",
    "Played": "Jugados", "Beat the market": "Ganados", "Current streak": "Racha actual", "Best streak": "Mejor racha", "Best return": "Mejor rendimiento",
    "Next market in {t}": "Nuevo mercado en {t}", "A new market is ready. Reload to play it!": "Ya hay un mercado nuevo. ¡Recarga para jugarlo!",
    "That short is too big. Your shorts can't be worth more than your whole portfolio.": "Ese corto es demasiado. Tus cortos no pueden valer más que tu portafolio.",
    "NICE": "BIEN", "OUCH": "AY", "Your portfolio gained {x} this round.": "Tu portafolio ganó {x} esta ronda.", "Your portfolio lost {x} this round.": "Tu portafolio perdió {x} esta ronda.",
    "YOU BEAT THE MARKET": "LE GANASTE AL MERCADO", "THE MARKET WINS TODAY": "HOY GANA EL MERCADO", "Final return {x} vs. {y}.": "Rendimiento final {x} contra {y}.",
    "COPIED": "COPIADO", "Your result is on the clipboard. Paste it anywhere!": "Tu resultado está en el portapapeles. ¡Pégalo donde quieras!",
    "COULDN'T COPY": "NO SE COPIÓ", "Copying isn't allowed here. Reload the page and try Share my result again.": "Aquí no se puede copiar. Recarga la página e intenta Compartir mi resultado otra vez.",
    "Hype Cycle Daily #{n} 📈": "Hype Cycle diario #{n} 📈", "Hype Cycle Daily #{n} 📉": "Hype Cycle diario #{n} 📉",
    "My return: {x} (market {y})": "Mi rendimiento: {x} (mercado {y})",
    "Your result card: Daily Challenge #{n}, your return {x}, the Daily 500 {y}.": "Tu tarjeta: Reto diario #{n}, tu rendimiento {x}, el Daily 500 {y}.",
    "You played today: {x} vs. market {y}. New market in {t}.": "Ya jugaste hoy: {x} contra {y} del mercado. Nuevo mercado en {t}.",
    "In progress: round {n} of 5.": "En curso: ronda {n} de 5.", "Daily Challenge #{n} · 5 rounds · about 5 minutes": "Reto diario #{n} · 5 rondas · unos 5 minutos",
    "See today's result": "Ver el resultado de hoy", "Keep playing": "Seguir jugando"
  });

  const gen = {};

  // Spreadsheet-style year labels on the Daily's charts.
  for (let n = 1; n <= 12; n++) gen["Y" + n] = "A" + n;

  // Lines that name a round: "Year 3", or "Round 3 (1983–85)" in the Decades edition.
  const RN = [["Year {n}", "el año {n}"], ["Round {n} ({l})", "la ronda {n} ({l})"]];
  const withRn = (en, es) => RN.forEach(([a, b]) => { gen[en.replace("{rn}", a)] = es.replace("{rn}", b).replace(/\bde el /g, "del "); });
  withRn("Waiting for the host to open {rn} trading", "Esperando que el anfitrión abra {rn}");
  withRn("Open {rn} trading", "Abrir {rn}");
  withRn("Reveal {rn} results", "Revelar {rn}");
  withRn("{rn} trading is open.", "Se abrió el mercado de {rn}.");
  withRn("{rn} results are missing. Create a new game with the rounds file.", "Faltan los resultados de {rn}. Crea una partida nueva con el archivo de rondas.");
  withRn("{rn} results revealed. Read the news aloud, then open the next round.", "Resultados de {rn} revelados. Lee las noticias en voz alta y abre la siguiente ronda.");
  withRn("Not public yet · lists in {rn}", "Aún no cotiza · sale en {rn}");
  withRn("Not public yet. It lists on the stock exchange in {rn}.", "Aún no cotiza. Entra a la bolsa en {rn}.");
  withRn("{x} isn't public yet. It lists in {rn}.", "{x} aún no cotiza. Sale en {rn}.");
  withRn("goes public in {rn}", "sale a bolsa en {rn}");
  for (const [verb, es] of [["Bought", "Compradas"], ["Shorted", "En corto"]]){
    withRn(verb + " before {rn} at ${p}", es + " antes de {rn} a ${p}");
    withRn(verb + " after {rn} at ${p}", es + " después de {rn} a ${p}");
  }
  withRn("Trading opens when the host starts {rn}.", "El mercado abre cuando el anfitrión empiece {rn}.");
  gen["Waiting for the host to open Year One trading"] = "Esperando que el anfitrión abra el año uno";
  Object.assign(gen, {
    "Year {n}": "Año {n}", "YEAR {n}": "AÑO {n}", "Year {n} of {N}": "Año {n} de {N}", "Round {n} of {N} · {l}": "Ronda {n} de {N} · {l}",
    "Year {n} results are in": "Ya hay resultados del año {n}", "Round {n} of {N} · {l} results are in": "Ya hay resultados de la ronda {n} de {N} · {l}",
    "Year {n} of {N} results are in": "Ya hay resultados del año {n} de {N}",
    "Year {n} of {N}. The clock is running!": "Año {n} de {N}. ¡Corre el reloj!", "Round {n} of {N} · {l}. The clock is running!": "Ronda {n} de {N} · {l}. ¡Corre el reloj!",
    "IPO Year {n}": "Salida: año {n}", "IPO {l}": "Salida: {l}",
    "📰 Year {n} news": "📰 Noticias del año {n}", "📰 {l} news": "📰 Noticias de {l}"
  });

  // After a sale, the tax note is added to the same message.
  const verbs = [["Bought", "Compraste"], ["Sold", "Vendiste"], ["Shorted", "Vendiste en corto"], ["Covered", "Recompraste"]];
  const tails = [["", ""], [" Gain {g}, tax paid {t}.", " Ganancia {g}, impuesto pagado {t}."],
    [" Loss of {l} saved to lower future taxes.", " Pérdida de {l} guardada para bajar impuestos futuros."],
    [" Gain {g}, covered by saved losses, so no tax.", " Ganancia {g}, cubierta por pérdidas guardadas: sin impuesto."]];
  for (const [v, es] of verbs){
    for (const [a, b] of tails) gen[v + " {q} {x} at ${p}." + a] = es + " {q} de {x} a ${p}." + b;
    gen[v + " {q} {x}"] = es + " {q} {x}";   // the little label that flies up
  }

  // The podium's and crawl's spelled-out round counts.
  const words = [["zero", "cero"], ["one", "una"], ["two", "dos"], ["three", "tres"], ["four", "cuatro"], ["five", "cinco"], ["six", "seis"],
    ["seven", "siete"], ["eight", "ocho"], ["nine", "nueve"], ["ten", "diez"], ["eleven", "once"], ["twelve", "doce"]];
  for (const [w, es] of words){
    gen["After " + w + " rounds of real market history ({span}), here are your top investors…"] = "Tras " + es + " rondas de historia real del mercado ({span}), estos son tus mejores inversionistas…";
    gen["After " + w + " years of booms and busts, here are your top investors…"] = "Tras " + es + " años de auges y caídas, estos son tus mejores inversionistas…";
    gen["Five companies, one index fund, " + w + " years of AI booms and busts."] = "Cinco empresas, un fondo índice y " + es + " años de auges y caídas de la IA.";
    gen["All " + w + " years revealed."] = "Ya se revelaron los " + es + " años.";
    gen["All " + w + " rounds revealed."] = "Ya se revelaron las " + es + " rondas.";
  }
  gen["One more year will appear here as results are revealed."] = "Falta un año: aparecerá al revelar resultados.";
  gen["One more round will appear here as results are revealed."] = "Falta una ronda: aparecerá al revelar resultados.";
  gen["{n} more years will appear here as results are revealed."] = "Faltan {n} años: aparecerán al revelar resultados.";
  gen["{n} more rounds will appear here as results are revealed."] = "Faltan {n} rondas: aparecerán al revelar resultados.";
  gen["{n} rounds · {labels}"] = "{n} rondas · {labels}";
  gen["{n} years · {labels}"] = "{n} años · {labels}";

  // Daily Challenge companies: the line under each name is "Industry · Industry · what it does".
  const sectors = { tech: ["Tech", "Tecnología"], semis: ["Chip", "Chips"], oil: ["Oil", "Petróleo"], clean: ["Clean-energy", "Energía limpia"],
    banks: ["Bank", "Bancos"], retail: ["Retail", "Tiendas"], luxury: ["Luxury", "Lujo"], health: ["Health-care", "Salud"], housing: ["Housing", "Vivienda"],
    travel: ["Travel", "Viajes"], utilities: ["Utility", "Servicios"], food: ["Food", "Alimentos"], farm: ["Farm", "Agro"], autos: ["Car", "Autos"],
    ev: ["Electric-car", "Autos eléctricos"], media: ["Media", "Medios"], defense: ["Defense", "Defensa"], crypto: ["Crypto", "Cripto"],
    gold: ["Gold", "Oro"], shipping: ["Shipping", "Transporte marítimo"] };
  const companies = [
    ["tech", "Warehouse and factory robots", "Robots para almacenes y fábricas"],
    ["semis tech", "Designs computer chips for AI and phones", "Diseña chips para IA y teléfonos"],
    ["tech media", "Video games and a gaming subscription", "Videojuegos y suscripción para jugar"],
    ["tech", "Business software sold by subscription", "Software para empresas por suscripción"],
    ["oil", "Drills for oil and natural gas", "Extrae petróleo y gas natural"],
    ["clean", "Solar panels and home batteries", "Paneles solares y baterías para casa"],
    ["banks", "A big, old-fashioned national bank", "Un gran banco nacional de toda la vida"],
    ["banks", "Fast, risky loans through an app", "Préstamos rápidos y riesgosos por app"],
    ["retail", "Discount superstores in every town", "Supertiendas de descuento en cada pueblo"],
    ["luxury retail", "Designer handbags and watches", "Bolsos y relojes de diseñador"],
    ["health", "Biotech testing a new cancer drug", "Biotecnológica que prueba un fármaco contra el cáncer"],
    ["health", "Everyday medicines and vaccines", "Medicinas y vacunas de uso diario"],
    ["housing", "Builds new houses in the suburbs", "Construye casas en los suburbios"],
    ["travel", "A budget airline", "Una aerolínea barata"],
    ["travel", "Cruise ships in the Caribbean", "Cruceros por el Caribe"],
    ["utilities", "Electricity for 10 million homes", "Electricidad para 10 millones de hogares"],
    ["food", "Chips, cereal and snacks", "Papitas, cereal y botanas"],
    ["farm food", "Grows corn, wheat and soybeans", "Cultiva maíz, trigo y soya"],
    ["autos", "Pickup trucks and SUVs", "Camionetas y SUV"],
    ["ev autos clean", "A young electric-car maker", "Un joven fabricante de autos eléctricos"],
    ["media", "Movies and shows by subscription", "Películas y series por suscripción"],
    ["defense", "Fighter jets and missiles", "Aviones de combate y misiles"],
    ["crypto", "A crypto exchange and wallet app", "App de compraventa y billetera cripto"],
    ["gold", "Gold mines in Nevada and Canada", "Minas de oro en Nevada y Canadá"],
    ["shipping", "Container ships between Asia and the U.S.", "Barcos de contenedores entre Asia y EE. UU."]];
  for (const [s, en, es] of companies){
    const k = s.split(" ");
    gen[k.map(x => sectors[x][0]).join(" · ") + " · " + en] = k.map(x => sectors[x][1]).join(" · ") + " · " + es;
  }

  // The Daily's date line ("Sunday, December 20"; a browser already set to Spanish writes it in Spanish itself).
  const months = [["January","enero"],["February","febrero"],["March","marzo"],["April","abril"],["May","mayo"],["June","junio"],["July","julio"],["August","agosto"],["September","septiembre"],["October","octubre"],["November","noviembre"],["December","diciembre"]];
  for (const [d, dEs] of [["Monday","Lunes"],["Tuesday","Martes"],["Wednesday","Miércoles"],["Thursday","Jueves"],["Friday","Viernes"],["Saturday","Sábado"],["Sunday","Domingo"]])
    for (const [m, mEs] of months) gen[d + ", " + m + " {d}"] = dEs + ", {d} de " + mEs;

  // Daily events: [short name, short in Spanish, headline, headline in Spanish, rumor, rumor in Spanish]
  const events = [
    ["interest-rate hike", "el alza de tasas", "The Fed raises interest rates sharply to fight inflation.", "La Fed sube fuerte las tasas para frenar la inflación.", "Prices are rising fast. Traders expect the Fed to raise interest rates.", "Los precios suben rápido. Se espera que la Fed suba las tasas."],
    ["interest-rate cut", "el recorte de tasas", "The Fed cuts interest rates to boost the economy.", "La Fed baja las tasas para impulsar la economía.", "The economy is slowing. Traders expect the Fed to cut interest rates.", "La economía se frena. Se espera que la Fed baje las tasas."],
    ["oil spike", "el alza del petróleo", "War in the Middle East sends oil prices soaring.", "Una guerra en Medio Oriente dispara el precio del petróleo.", "Tensions are rising in the Middle East, where much of the world's oil comes from.", "Crece la tensión en Medio Oriente, de donde sale mucho del petróleo del mundo."],
    ["oil crash", "el desplome del petróleo", "An oil price war breaks out and gas gets cheap.", "Estalla una guerra de precios del petróleo y la gasolina se abarata.", "Oil-producing countries are fighting over how much oil to pump.", "Los países petroleros pelean por cuánto petróleo sacar."],
    ["recession", "la recesión", "The economy slips into a recession.", "La economía cae en recesión.", "Factories are slowing down and layoffs are rising.", "Las fábricas se frenan y suben los despidos."],
    ["jobs boom", "el auge del empleo", "A blowout jobs report: the economy is booming.", "Informe de empleo espectacular: la economía va a toda máquina.", "Businesses are hiring like crazy.", "Las empresas contratan como locas."],
    ["AI craze", "la fiebre de la IA", "AI mania sweeps Wall Street.", "La locura por la IA arrasa en Wall Street.", "A powerful new AI model has everyone talking.", "Todos hablan de un nuevo y potente modelo de IA."],
    ["chip shortage", "la escasez de chips", "A chip shortage hits factories worldwide.", "Faltan chips y las fábricas del mundo lo sufren.", "Chip factories in Asia are struggling to keep up with orders.", "Las fábricas de chips de Asia no dan abasto."],
    ["pandemic", "la pandemia", "A new virus spreads and cities lock down.", "Un virus nuevo se propaga y las ciudades se encierran.", "Doctors are tracking a fast-spreading new virus overseas.", "Los médicos siguen un virus nuevo que se propaga rápido en el extranjero."],
    ["housing boom", "el auge inmobiliario", "Mortgage rates fall and home sales hit a record.", "Bajan las hipotecas y la venta de casas bate récord.", "Home buyers are lining up at open houses.", "Los compradores hacen fila para ver casas."],
    ["bank panic", "el pánico bancario", "A big bank collapses and depositors panic.", "Quiebra un gran banco y los ahorradores entran en pánico.", "Some banks are said to be sitting on big hidden losses.", "Se dice que algunos bancos ocultan grandes pérdidas."],
    ["crypto crash", "la caída cripto", "A giant crypto exchange goes bankrupt.", "Quiebra una gigantesca casa de criptomonedas.", "Customers say they can't withdraw money from a big crypto exchange.", "Clientes dicen que no pueden sacar su dinero de una gran casa cripto."],
    ["crypto rally", "el repunte cripto", "The government approves crypto funds and Bitcoin hits a record.", "El gobierno aprueba fondos cripto y Bitcoin bate récord.", "Regulators are said to be warming up to crypto.", "Se dice que los reguladores ven las cripto con mejores ojos."],
    ["drought", "la sequía", "A historic drought destroys crops and food prices jump.", "Una sequía histórica arruina cosechas y la comida sube.", "Farmers are worried about a very dry summer.", "Los agricultores temen un verano muy seco."],
    ["trade war", "la guerra comercial", "Surprise tariffs spark a trade war.", "Aranceles sorpresa desatan una guerra comercial.", "The President is threatening big taxes on imports.", "El presidente amenaza con grandes impuestos a las importaciones."],
    ["trade deal", "el acuerdo comercial", "A huge trade deal is signed.", "Se firma un enorme acuerdo comercial.", "Trade talks are going better than expected.", "Las negociaciones comerciales van mejor de lo esperado."],
    ["defense budget", "el presupuesto de defensa", "Congress passes a record defense budget.", "El Congreso aprueba un presupuesto récord de defensa.", "Lawmakers are arguing about military spending.", "Los legisladores discuten el gasto militar."],
    ["climate law", "la ley del clima", "A new climate law pays for solar power and electric cars.", "Una ley del clima paga energía solar y autos eléctricos.", "Congress is debating a big climate bill.", "El Congreso debate una gran ley climática."],
    ["subscription cutbacks", "los recortes en suscripciones", "Families cancel streaming and gaming subscriptions to save money.", "Las familias cancelan streaming y juegos para ahorrar.", "Surveys say families are cutting back on subscriptions.", "Las encuestas dicen que las familias recortan suscripciones."],
    ["Big Tech crackdown", "la ofensiva contra las tecnológicas", "Congress cracks down on Big Tech.", "El Congreso va contra las grandes tecnológicas.", "Lawmakers are holding angry hearings about tech companies.", "Hay audiencias muy tensas sobre las tecnológicas."],
    ["drug-price law", "la ley de precios de medicinas", "A new law caps prescription drug prices.", "Una nueva ley pone tope al precio de las medicinas.", "Politicians are promising to lower drug prices.", "Los políticos prometen bajar el precio de las medicinas."],
    ["heat wave", "la ola de calor", "A record heat wave strains the power grid.", "Una ola de calor récord satura la red eléctrica.", "Forecasters are warning about an extremely hot summer.", "Los meteorólogos avisan de un verano muy caluroso."],
    ["travel boom", "el auge de los viajes", "Record summer travel: planes and ships are packed.", "Verano récord de viajes: aviones y barcos llenos.", "Airlines say bookings are through the roof.", "Las aerolíneas dicen que las reservas están por las nubes."],
    ["calm year", "el año tranquilo", "A calm stretch: steady growth and low inflation.", "Etapa tranquila: crecimiento estable e inflación baja.", "Economists expect a quiet, steady few months.", "Los economistas esperan meses tranquilos."]];
  for (const [short, es, head, headEs, rumor, rumorEs] of events){
    gen[head] = headEs; gen[rumor] = rumorEs;
    for (const [v, vEs] of [["rose", "subió"], ["fell", "bajó"]])
      gen["The overall market " + v + " after the " + short + "."] = "El mercado en general " + vEs + " tras " + es + ".";
    for (const k in sectors)
      for (const [v, vEs] of [["jumped", "se dispararon"], ["slid", "cayeron"]])
        gen[sectors[k][0] + " stocks " + v + " on the " + short + " news."] = "Las acciones de " + sectors[k][1].toLowerCase() + " " + vEs + " tras " + es + ".";
  }

  // Daily company news and rumors. {n} is a company name and stays as written.
  Object.assign(gen, {
    "{n} lands a huge new contract.": "{n} consigue un contrato enorme.",
    "{n}'s new product is a surprise hit.": "El nuevo producto de {n} es un éxito inesperado.",
    "{n} crushes its earnings forecast.": "{n} supera por mucho sus ganancias previstas.",
    "A famous investor buys a big stake in {n}.": "Un inversionista famoso compra una gran parte de {n}.",
    "{n} agrees to be bought by a bigger rival at a big premium.": "{n} acepta que la compre un rival más grande a muy buen precio.",
    "{n} wins a key patent lawsuit.": "{n} gana un juicio clave de patentes.",
    "{n}'s CEO resigns after a scandal.": "El director de {n} renuncia tras un escándalo.",
    "{n} recalls its best-selling product.": "{n} retira del mercado su producto más vendido.",
    "{n} badly misses its earnings forecast.": "{n} queda muy lejos de las ganancias previstas.",
    "Regulators fine {n} billions of dollars.": "Los reguladores multan a {n} con miles de millones de dólares.",
    "Hackers steal {n}'s customer data.": "Hackers roban los datos de clientes de {n}.",
    "A short seller accuses {n} of cooking its books.": "Un vendedor en corto acusa a {n} de maquillar sus cuentas.",
    "Whispers on Wall Street: {n} is about to announce big news.": "Se rumora en Wall Street: {n} está por anunciar algo grande.",
    "Analysts hear {n}'s sales are much stronger than expected.": "Los analistas oyen que las ventas de {n} van mucho mejor de lo esperado.",
    "Insiders have been quietly buying {n} stock.": "Gente de adentro está comprando acciones de {n} en silencio.",
    "Rumor: trouble is brewing inside {n}.": "Rumor: se cocinan problemas dentro de {n}.",
    "Insiders have been quietly selling {n} stock.": "Gente de adentro está vendiendo acciones de {n} en silencio.",
    "Employees at {n} are said to be updating their résumés.": "Dicen que los empleados de {n} están actualizando su currículum.",
    "{name} is bankrupt. Its shares are worthless.": "{name} está en quiebra. Sus acciones no valen nada.",
    "{n} runs out of cash and files for bankruptcy. Its shares are wiped out.": "{n} se queda sin efectivo y se declara en quiebra. Sus acciones desaparecen.",
    "No big company news, so {name} barely moved.": "Sin grandes noticias, {name} casi no se movió.",
    "No big company news, so {name} rose along with the market.": "Sin grandes noticias, {name} subió con el mercado.",
    "No big company news, so {name} fell along with the market.": "Sin grandes noticias, {name} bajó con el mercado."
  });
  add(gen);
})();
