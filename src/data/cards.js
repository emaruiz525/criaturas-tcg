// Cartas reales del Set Origen. Los datos llegan de datos.js (window.SET)
// y el diseño de carta de cartas2.js (window.carta2).
import { CARTAS_NAVIDAD, ODDS_NAVIDAD } from './temporada.js';
export const SET = window.SET;
export const TOTAL = SET.cartas.length; // 206 del Set Origen (las de temporada van aparte)
export const BY_N = {};
SET.cartas.forEach((c) => { BY_N[c.n] = c; });
CARTAS_NAVIDAD.forEach((c) => { BY_N[c.n] = c; });

export const EL_COLOR = { fuego: '#ff6b3d', agua: '#3b9bff', tierra: '#5fbf3f', aire: '#5fd4f0', sombra: '#a66bff', luz: '#f5b93a' };

export const RARITY = {
  comun: { label: 'Común', value: 0.2, glow: '#c9c9c9' },
  poco_comun: { label: 'Poco común', value: 0.4, glow: '#9fd0ff' },
  rara: { label: 'Rara', value: 1.5, glow: '#ffd23d' },
  despertar: { label: 'Despertar', value: 7, glow: '#ff8a3d' },
  arte_especial: { label: 'Arte Especial', value: 10, glow: '#ff7ac6' },
  dia_de_muertos: { label: 'Día de Muertos', value: 20, glow: '#ff3d9a' },
  mitica: { label: 'Mítica', value: 50, glow: '#b06cff' },
  mitica_arte_especial: { label: 'Mítica Arte', value: 120, glow: '#e9c2ff' },
  trofeo: { label: 'Familia', value: 8, glow: '#ffd23d' },
  navidad: { label: 'Navideña', value: 1, glow: '#7dffb0' },
  navidad_rara: { label: 'Navideña rara', value: 4, glow: '#ff5a5a' },
  navidad_epica: { label: 'Navideña épica', value: 18, glow: '#ffd23d' },
  navidad_ilustracion: { label: 'Ilustración navideña', value: 40, glow: '#9fe8ff' },
};
export const RARITY_ORDER = ['comun', 'poco_comun', 'rara', 'despertar', 'arte_especial', 'dia_de_muertos', 'mitica', 'mitica_arte_especial', 'trofeo', 'navidad', 'navidad_rara', 'navidad_epica', 'navidad_ilustracion'];

export const PACKS = {
  origen: {
    name: 'Sobre Set Origen', short: 'Origen', cost: 3, market: 5, color: '#ff7a3d', unlock: 1, art: 'img/tienda/portada_set_origen.webp', box: 'img/tienda3d/caja_envio_origen.webp',
    odds: { comun: 0.5805, poco_comun: 0.28, rara: 0.1, despertar: 0.02, arte_especial: 0.012, dia_de_muertos: 0.005, mitica: 0.0025, mitica_arte_especial: 0.0005 },
  },
  premium: {
    name: 'Sobre Premium', short: 'Premium', cost: 9, market: 14, color: '#d4a017', unlock: 3, art: 'img/tienda/portada_oro.webp', box: 'img/tienda3d/caja_envio_premium.webp',
    odds: { comun: 0.36, poco_comun: 0.34, rara: 0.18, despertar: 0.05, arte_especial: 0.04, dia_de_muertos: 0.018, mitica: 0.009, mitica_arte_especial: 0.003 },
  },
  navidad: { // sobre de temporada: 3 cartas del Set Origen + 2 cartas navideñas
    name: 'Sobre Navideño', short: 'Navideño', cost: 6, market: 10, color: '#c0392b', unlock: 1, temporada: 'navidad',
    art: 'img/navidad/sobre_navidad.webp', artRespaldo: 'img/tienda/portada_oro.webp', box: 'img/navidad/caja_navidad.webp',
    odds: { comun: 0.5805, poco_comun: 0.28, rara: 0.1, despertar: 0.02, arte_especial: 0.012, dia_de_muertos: 0.005, mitica: 0.0025, mitica_arte_especial: 0.0005 },
  },
};
export const BOX_SIZE = 10;
export const BRILL_CHANCE = 0.06;

// Calificación de gradeo → multiplicador de valor
export const GRADE_MULT = { 6: 1, 7: 1.2, 8: 1.6, 9: 2.5, 10: 5 };
export const GRADE_COST = 8;
export const GRADE_TIME = 60; // segundos

export const UNLOCKS = [
  { level: 2, text: 'Entregas más rápidas · decoración en 🛠️ Mejoras' },
  { level: 3, text: 'Sobre Premium (mejores probabilidades)' },
  { level: 4, text: 'Tercer estante · gradeo exprés' },
  { level: 5, text: 'Contratar un empleado que surte los estantes' },
  { level: 6, text: 'Sala 2: estantes, mesas de juego y torneos' },
  { level: 7, text: 'Caja grande de 20 sobres con 10 % de descuento' },
  { level: 8, text: 'Coleccionistas VIP: vienen más seguido y pagan más por tus gradeadas' },
];

const POOL = {};
for (const c of SET.cartas) if (c.en_sobres) (POOL[c.rareza] = POOL[c.rareza] || []).push(c);

// Clave de carta en la colección: "n" o "n*" si es brillante
export function cardInfo(key) {
  const k = String(key), brill = k.endsWith('*'), c = BY_N[parseInt(k, 10)];
  const r = RARITY[c.rareza] || RARITY.comun;
  return { key: k, c, brill, rarity: c.rareza, name: c.nombre + (brill ? ' ✦' : ''), img: c.img,
    color: EL_COLOR[c.elemento] || '#a89c7a', glow: r.glow, value: r.value * (brill ? 2 : 1) };
}

export function rollCard(packId, rng) {
  const odds = PACKS[packId].odds;
  let r = rng(), acc = 0, rarity = 'comun';
  for (const k of RARITY_ORDER) { if (!odds[k]) continue; acc += odds[k]; if (r < acc) { rarity = k; break; } }
  const pool = POOL[rarity] || POOL.comun;
  const c = pool[Math.floor(rng() * pool.length)];
  return String(c.n) + (c.brillable && rng() < BRILL_CHANCE ? '*' : '');
}

// Cartas Familia: se ganan solas al tener las 3 etapas de una familia
export function familiasCompletas(binder) {
  const tengo = new Set(Object.keys(binder).map((k) => parseInt(k, 10)));
  const nuevas = [];
  for (const f of SET.familias) {
    const etapas = SET.cartas.filter((c) => c.tipo === 'criatura' && c.familia === f.id);
    const trofeo = SET.cartas.find((c) => c.tipo === 'familia' && c.familia === f.id);
    if (trofeo && !tengo.has(trofeo.n) && etapas.length === 3 && etapas.every((c) => tengo.has(c.n))) nuevas.push(trofeo);
  }
  return nuevas;
}

export function rollGrade(rng) {
  const r = rng();
  if (r < 0.08) return 10;
  if (r < 0.3) return 9;
  if (r < 0.62) return 8;
  if (r < 0.85) return 7;
  return 6;
}

// Saca una carta de una rareza fija (para garantías: primera rara, carta especial)
export function rollOfRarity(rarity, rng) {
  const pool = POOL[rarity] || POOL.comun, c = pool[Math.floor(rng() * pool.length)];
  return String(c.n) + (c.brillable && rng() < BRILL_CHANCE ? '*' : '');
}

// Carta de temporada navideña al azar (según ODDS_NAVIDAD)
export function rollNavidad(rng) {
  let r = rng(), acc = 0, rar = 'navidad';
  for (const [k, p] of Object.entries(ODDS_NAVIDAD)) { acc += p; if (r < acc) { rar = k; break; } }
  const pool = CARTAS_NAVIDAD.filter((c) => c.rareza === rar);
  return String(pool[Math.floor(rng() * pool.length)].n);
}
