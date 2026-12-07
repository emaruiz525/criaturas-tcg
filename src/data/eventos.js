// Eventos especiales del día. Cambian el mercado y el tipo de clientes que llegan.
// Campos opcionales:
//  market: multiplica el precio de mercado de un sobre
//  spawn: multiplica el tiempo entre clientes (<1 = llegan más)
//  jugadores / ninos: probabilidad extra de ese tipo de cliente
//  tolerancia: aguantan precios más altos (0.2 = 20 % más)
//  masSobres: sobres extra por compra
//  viral: una familia de cartas vale el doble como suelta
import { SET } from './cards.js';

export const EVENTOS = [
  { id: 'torneo', icon: '🏆', name: 'Torneo regional este fin de semana', desc: 'Llegan muchos jugadores armando mazo y el sobre Origen sube 30 %', market: { origen: 1.3 }, spawn: 0.85, jugadores: 0.25 },
  { id: 'influencer', icon: '📱', name: 'Un influencer abrió una Mítica en vivo', desc: 'Fiebre por el Premium: su precio sube 35 % y llega más gente', market: { premium: 1.35 }, spawn: 0.8, minLevel: 3 },
  { id: 'quincena', icon: '💵', name: 'Es quincena', desc: 'La gente trae dinero: compran un sobre más y aguantan precios 20 % más altos', tolerancia: 0.2, masSobres: 1 },
  { id: 'lluvia', icon: '🌧️', name: 'Día lluvioso', desc: 'Llegan menos clientes. Buen día para abrir sobres y ordenar', spawn: 1.4 },
  { id: 'reimpresion', icon: '📦', name: 'Rumor de reimpresión del Set Origen', desc: 'El sobre Origen baja 25 %. Cuidado con cobrar caro', market: { origen: 0.75 } },
  { id: 'viral', icon: '🔥', name: 'Se hizo viral {f}', desc: 'Las cartas de la familia {f} valen el doble como sueltas', viral: true },
  { id: 'escuela', icon: '🎒', name: 'Salida de la escuela', desc: 'Llegan muchos niños con sus domingos', ninos: 0.3, spawn: 0.9 },
];
export const EVENTO_BY_ID = Object.fromEntries(EVENTOS.map((e) => [e.id, e]));

const FAMILIAS = [...new Set(SET.cartas.filter((c) => c.tipo === 'criatura' && c.familia).map((c) => c.familia))];
const nombreFamilia = (id) => { const c = SET.cartas.find((x) => x.familia === id && x.etapa === 1) || SET.cartas.find((x) => x.familia === id); return c ? c.nombre : id; };

// Sortea el evento de un día nuevo (o null). 45 % de probabilidad desde el día 2.
export function sortearEvento(S, rng, previo) {
  if (S.day < 2 || rng() > 0.45) return null;
  const pool = EVENTOS.filter((e) => (e.minLevel || 1) <= S.level && (!previo || e.id !== previo.id));
  const e = pool[Math.floor(rng() * pool.length)];
  const ev = { id: e.id };
  if (e.viral) { ev.familia = FAMILIAS[Math.floor(rng() * FAMILIAS.length)]; ev.nombre = nombreFamilia(ev.familia); }
  return ev;
}

// Datos completos del evento activo, con textos ya armados
export function eventoInfo(ev) {
  if (!ev || !EVENTO_BY_ID[ev.id]) return null;
  const e = EVENTO_BY_ID[ev.id], f = ev.nombre || '';
  return { ...e, ...ev, name: e.name.replace('{f}', f), desc: e.desc.replaceAll('{f}', f) };
}
