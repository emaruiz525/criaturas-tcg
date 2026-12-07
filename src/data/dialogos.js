// Diálogos aleatorios de los clientes. Cada situación tiene varias frases;
// se elige una al azar sin repetir la última que se dijo en esa situación.
// Marcadores: {n} sobres, {p} precio, {t} total, {g} calificación.
const D = {
  browse: [
    '🤔 A ver qué hay…', '¿Habrá Despertar hoy?', 'Vengo por mi sobre diario', 'Huele a cartas nuevas',
    'Ojalá me salga una Mítica', 'Mi primo dice que aquí salen buenas', '¿Ya llegó el Premium?', 'Hoy me siento con suerte 🍀',
  ],
  bought: [
    '¡Encontré justo lo que buscaba!', 'Están súper surtidos 👌', 'Me llevo {n}, ¡a ver qué sale!', 'Siempre tienen de todo aquí',
    'Hoy siento que me sale una rara', '{n} sobre(s), ¡vámonos!', 'Esta tienda sí está bien puesta', 'Por fin una tienda con stock',
  ],
  boughtCheap: [
    '¡Qué barato! Me llevo más', '¡Ofertón! 🤑', 'A este precio me llevo {n}', 'Aquí sí respetan el bolsillo',
  ],
  noStock: [
    'Esta tienda nunca tiene sobres 😠', '¿Otra vez vacío?', 'Vine hasta acá para nada…', 'Ni un sobre… qué mal',
    'Mejor me voy a otra tienda', '¿Y los sobres? 🙄', 'Estantes vacíos, qué tristeza', 'Así ni dan ganas de volver',
  ],
  noStockProd: [
    '¡No hay sobres {s}! 😠', '¿Y los {s}? Vine por eso', 'Increíble… sin sobres {s}', 'Pura repisa vacía de {s} 🙄',
    'Yo quería {s} y no hay nada', 'Avísenme cuando lleguen los {s}',
  ],
  pocoStock: [
    'Ya casi no quedan {s} 👀', 'Me llevé de los últimos {s}', 'Surtan los {s}, ¡vuelan!',
  ],
  filaLarga: [
    '¡Qué fila tan larga! 😩', 'Uff, hay mucha gente', '¿Nada más hay una caja?', 'A ver si avanza…', 'Esto va para largo',
  ],
  tooPricey: [
    '¡Muy caro! 💸', '¿${p} por un sobre? Ni loco', 'En la otra tienda están más baratos', 'Ya subieron los precios…',
    'Con ese precio mejor me espero', 'No me alcanza el domingo 😩', '¿Están vendiendo oro o qué?',
  ],
  owe: [
    'Te debo ${t}', 'Son ${t}, ¿verdad?', 'Aquí tienes, ${t}', 'Cóbrame ${t} porfa', 'Traigo ${t} justos',
  ],
  impatient: [
    '⏳ ¿Hola?', '¿Hay alguien en caja?', 'Llevo rato esperando…', '¿Me cobran o qué? 😤', 'Se me hace tarde…',
  ],
  leftWaiting: [
    'Me cansé 😤', 'Nadie atiende aquí', 'Ahí les dejo sus sobres', 'Qué lento… adiós', 'Para la próxima, otra tienda',
  ],
  thanks: [
    '¡Gracias! 😄', '¡Nos vemos mañana!', 'Ojalá me salga algo bueno', '¡A abrirlos ya!', 'Buena tienda, vuelvo pronto',
    '¡Gracias, jefe!', 'Le cuento a mis amigos de aquí',
  ],
  collectorLook: [
    '🧐 Veamos la vitrina…', '¿Tienen gradeadas?', 'Busco algo para mi colección', 'Solo cartas en funda, por favor',
  ],
  collectorBuy: [
    '¡Un {g}/10! 🤩', '¡Esta la quiero!', 'Justo me faltaba esta', 'Esta va directo a mi colección',
  ],
  collectorNo: [
    'Fuera de presupuesto', 'Muy cara para mí…', 'Nada que me interese hoy', 'Regreso cuando ahorre',
  ],
  emptyVitrina: [
    'Vitrina vacía…', 'Nada gradeado, qué mal', 'Vine por gradeadas y no hay',
  ],
};

Object.assign(D, {
  kidBrowse: ['¡Mamá me dio para un sobre!', '¡Quiero el ajolote de fuego!', 'Ahorré toda la semana 🐷', '¿Cuál sale más brillante?'],
  kidBought: ['¡Siii, sobres!', '¡Ya me tocan las buenas!', 'Le voy a enseñar a mi primo', '¡Gracias, señor de la tienda!'],
  singlesLook: ['A ver qué cartas sueltas hay…', 'Me falta una para mi familia', 'Busco una en especial', '¿Tendrán Despertar sueltas?'],
  singlesBuy: ['¡Justo la que me faltaba!', 'A ese precio me la llevo', '¡Por fin la encontré!', 'Esta va a mi carpeta'],
  singlesNo: ['Muy caras las sueltas…', 'No está la que busco', 'Mejor abro sobres', 'Regreso cuando bajen'],
  cashExact: ['¡Exacto, gracias!', 'Cuentas claras 👌', '¡Qué rápido!'],
  cashExtra: ['¿Me diste de más? 😏', '¡Uy, gracias!', 'Me voy antes de que se dé cuenta…'],
  card: ['Pago con tarjeta 💳', 'Con tarjeta, porfa', 'Tarjeta, ¿sí aceptan?'],
});

const last = {};
export function frase(tipo, vars = {}, rng = Math.random) {
  const pool = D[tipo] || [''];
  let i = Math.floor(rng() * pool.length);
  if (pool.length > 1 && i === last[tipo]) i = (i + 1) % pool.length;
  last[tipo] = i;
  return pool[i].replace(/\{(\w)\}/g, (_, k) => (vars[k] ?? ''));
}

// Comentarios sobre la decoración y la sala nueva
Object.assign(D, {
  decor: ['¡Qué bonita está la tienda!', 'Aquí da gusto venir 😊', 'Cada vez está más chida esta tienda', 'Me gusta cómo la arreglaron',
    'Esta tienda tiene buena vibra', '¡Qué buena ambientación!'],
  sala: ['¡Abrieron otra sala!', 'Ahora sí está grandota la tienda', 'Aquí atrás está más tranquilo', '¡Más estantes, más sobres!'],
});

// Jugadores que arman su mazo (buscan cartas de un elemento)
Object.assign(D, {
  playerBrowse: ['Busco cartas de {e} para mi mazo', 'Mi mazo de {e} necesita refuerzos', 'A ver si hay algo de {e} 🃏', 'Me falta una de {e} para competir'],
  playerBuy: ['¡Esta entra directo a mi mazo!', 'Con esta le gano a mi primo', 'Perfecta para el torneo 🏆', '¡Mi mazo de {e} va a quedar brutal!'],
  playerNoCards: ['No hay de {e}… abro sobres entonces', 'Nada de {e} en la mesa, a ver en sobres', 'Me toca abrir sobres para mi mazo'],
  playerTable: ['¿Cuándo ponen mesas para jugar?', 'Aquí cabría una mesa de torneo…', 'Si ponen mesas, aquí juego diario', '¿Organizan torneos? 👀'],
  torneo: ['Vengo por sobres para el torneo', 'Este fin es el torneo, ¡necesito cartas!'],
  quincena: ['¡Cayó la quincena! 💸', 'Hoy sí traigo para varios sobres'],
  viral: ['¿Tienes cartas de {f}? ¡Están por todos lados!', 'Todo mundo anda buscando a {f}'],
});

// Mesas de juego
Object.assign(D, {
  mesaEspera: ['¿Alguien quiere jugar? 🃏', 'Busco rival…', '¿Quién se avienta una partida?', 'Traigo mazo nuevo, ¿quién juega?'],
  mesaNadie: ['Nadie vino a jugar…', 'Otro día será', 'Bueno, me voy a practicar a mi casa'],
  mesaCara: ['¿${p} por jugar? Mejor en mi casa', 'Muy cara la mesa…', 'Por ese precio ni juego'],
  mesaJugada: ['¡Juego a {c}!', '¡{c} ataca!', 'Te lanzo a {c} 💥', 'A ver si aguantas a {c}', '¡Uy, {c}!'],
  mesaGane: ['¡Gané! 🏆', '¡GG, te gané!', '¡Mi mazo es imparable!', 'Ja, ¿otra?'],
  mesaPerdi: ['Revancha la próxima…', 'Me ganaste, GG', 'Tengo que mejorar mi mazo', 'Buena partida 🤝'],
  mesaReto: ['¡Va, juguemos! ⚔️', '¿Tú? ¡Órale!', 'A ver qué tan bueno eres', '¡Acepto el reto!'],
});

// Card Shows
Object.assign(D, {
  csBrowse: ['¡Cuántos stands! 🤩', 'Vine desde lejos para esto', 'Busco algo especial hoy', 'Este show está enorme', '¿Ya viste lo que trae ese stand?'],
  csAsk: ['¿Cuánto por {x}?', 'Me interesa {x}', 'Oye, ¿y {x}?', 'Quiero {x}, ¿le hacemos?'],
  csDeal: ['¡Trato hecho! 🤝', '¡Buenísimo, gracias!', 'Justo lo que buscaba', '¡Me lo llevo!'],
  csNo: ['Mmm, muy caro, paso', 'Ni modo, otro día', 'Está bien caro…', 'Mejor sigo viendo'],
  csWait: ['¿Me atiendes? 🙋', '¿Hola? Quiero comprar', 'Aquí espero…'],
  csTired: ['Ya me cansé de esperar', 'Nadie atiende este stand…'],
  csVendor: ['¡Pásele, pásele!', '¡Gradeadas a buen precio!', '¡Llévele, llévele!', 'Aquí tengo lo que buscas'],
});
