// Fase 3: gradeo completo, mesas de juego, duelos y torneos.
import { SET, cardInfo, RARITY_ORDER as RAREZA_ORDEN } from './cards.js';

// ---------- gradeo ----------
export const GRADE_TIERS = [
  { id: 'eco', name: 'Económico', icon: '🐢', cost: 2, dias: 3 },
  { id: 'std', name: 'Estándar', icon: '📬', cost: 4, dias: 2 },
  { id: 'exp', name: 'Exprés', icon: '⚡', cost: 10, dias: 1 },
];
export const GRADE_LABEL = { 10: 'Gema perfecta', 9: 'Impecable', 8: 'Casi impecable', 7: 'Excelente', 6: 'Muy buena', 5: 'Buena', 4: 'Aceptable', 3: 'Usada', 2: 'Maltratada', 1: 'Dañada' };
export const GRADE_MULT10 = { 1: 0.4, 2: 0.5, 3: 0.6, 4: 0.75, 5: 0.85, 6: 1, 7: 1.2, 8: 1.6, 9: 2.5, 10: 5 };
const GRADE_ODDS = [[10, 0.06], [9, 0.2], [8, 0.28], [7, 0.2], [6, 0.12], [5, 0.07], [4, 0.04], [3, 0.02], [2, 0.007], [1, 0.003]];
export function rollGrade10(rng) {
  let r = rng(), acc = 0;
  for (const [g, p] of GRADE_ODDS) { acc += p; if (r < acc) return g; }
  return 8;
}
export const VENTA_RAPIDA = 0.55; // "Vender ya" paga 55 %; la vitrina (coleccionistas) paga completo
export const gradeValue = (id, grade) => Math.round(cardInfo(id).value * GRADE_MULT10[grade] * 10) / 10;

// ---------- mesas de juego ----------
export const MESA_JUEGO = { cost: 250, max: 2, level: 6 };
export const TABLE_POS = [[-2.6, -6.3], [1.4, -6.3]];

// ---------- duelo ----------
// Cada lado juega 5 cartas, una por ronda y al mismo tiempo. Gana la ronda la carta
// con más poder (ataque + mitad de la defensa, +25 si su elemento tiene ventaja).
// Gana el duelo quien gane 3 rondas.
export const VENTAJA = { fuego: 'aire', aire: 'tierra', tierra: 'agua', agua: 'fuego', luz: 'sombra', sombra: 'luz' };
export const EL_NOM = { fuego: 'Fuego', agua: 'Agua', tierra: 'Tierra', aire: 'Aire', sombra: 'Sombra', luz: 'Luz' };
export function jugable(id) {
  const c = cardInfo(id).c;
  return !!(window.statsCarta && window.statsCarta(c)) && c.tipo !== 'lugar' && c.tipo !== 'familia';
}
export function poder(id, contra) {
  const c = cardInfo(id).c, st = window.statsCarta(c);
  const base = st.atk + Math.round(st.def / 2);
  const vent = contra && VENTAJA[c.elemento] === cardInfo(contra).c.elemento ? 25 : 0;
  return { base, vent, total: base + vent };
}
export function ronda(mia, suya) {
  const a = poder(mia, suya), b = poder(suya, mia);
  let gana = a.total > b.total ? 'yo' : b.total > a.total ? 'rival' : 'empate', desempate = null;
  if (gana === 'empate') { // desempate: primero el ataque, luego la defensa
    const sa = window.statsCarta(cardInfo(mia).c), sb = window.statsCarta(cardInfo(suya).c);
    if (sa.atk !== sb.atk) { gana = sa.atk > sb.atk ? 'yo' : 'rival'; desempate = 'ataque'; }
    else if (sa.def !== sb.def) { gana = sa.def > sb.def ? 'yo' : 'rival'; desempate = 'defensa'; }
    else { const ra = RAREZA_ORDEN.indexOf(cardInfo(mia).rarity), rb = RAREZA_ORDEN.indexOf(cardInfo(suya).rarity); if (ra !== rb) { gana = ra > rb ? 'yo' : 'rival'; desempate = 'rareza'; } }
  }
  return { a, b, gana, desempate };
}
// Mejor mazo automático: las 5 cartas jugables más fuertes del álbum (sin repetir)
// Una carta y su versión brillante cuentan como la misma: no se repiten en el mazo
export const base = (k) => { const c = cardInfo(k).c; return c.nombre; }; // misma criatura = mismo nombre
export function mazoAuto(binder, ya = []) {
  const usadas = new Set(ya.map(base)), out = [];
  const ks = Object.keys(binder).filter((k) => binder[k] > 0 && jugable(k)).sort((a, b) => poder(b).total - poder(a).total || (String(b).endsWith('*') ? 1 : 0) - (String(a).endsWith('*') ? 1 : 0));
  for (const k of ks) { if (out.length + ya.length >= 5) break; if (usadas.has(base(k))) continue; usadas.add(base(k)); out.push(k); }
  return out;
}
// Mazo del rival según la dificultad (0 fácil, 1 medio, 2 difícil)
const POOL_D = [
  (c) => c.tipo === 'criatura' && c.etapa <= 2,
  (c) => c.tipo === 'criatura' || (c.tipo === 'arte_especial' && Math.random() < 0.3),
  (c) => (c.tipo === 'criatura' && c.etapa >= 2) || c.tipo === 'despertar' || (c.tipo === 'mitica' && Math.random() < 0.15),
];
export function mazoRival(dif, rng = Math.random, elemento = null, objetivo = null) {
  const jugables = SET.cartas.filter((c) => window.statsCarta && window.statsCarta(c) && c.tipo !== 'lugar' && c.tipo !== 'familia');
  let pool = objetivo ? jugables : SET.cartas.filter((c) => POOL_D[dif](c));
  const objs = Array.isArray(objetivo) ? objetivo : objetivo ? [objetivo, objetivo, objetivo, objetivo, objetivo] : null;
  const out = [];
  for (let n = 0; n < 5 && pool.length; n++) {
    let i;
    if (objs) { // la carta del rival más cercana a cada objetivo (las 6 más cercanas, centradas, con variedad)
      const obj = objs[n] * (0.85 + rng() * 0.3); // variación ±15 % para que haya duelos parejos
      let cand = pool.map((c, k) => [k, Math.abs(poder(String(c.n)).total - obj), c.elemento === elemento]);
      if (elemento) { const mismo = cand.filter((x) => x[2] && x[1] / obj <= 0.2); if (mismo.length >= 2 && rng() < 0.75) cand = mismo; }
      cand.sort((a, b) => a[1] - b[1]);
      const top = cand.slice(0, 6);
      i = top[Math.floor(rng() * top.length)][0];
    } else i = Math.floor(rng() * pool.length);
    out.push(String(pool.splice(i, 1)[0].n));
  }
  return out;
}
// Qué tan fuerte es el rival respecto a tu mazo (promedio de poder)
export const FUERZA = { practica: 0.82, reto: 0.97, torneo: [0.9, 0.97, 1.03] };
// En práctica el rival se arma con el promedio de TODO tu mazo (para que un mazo de novato sí pueda ganar)
export const promedioMazo = (mazo) => mazo.reduce((a, k) => a + poder(k).total, 0) / Math.max(1, mazo.length);
// Para retos y torneo: una carta rival por cada una tuya (de mayor a menor), con un piso del 85 % del promedio
// de tus 3 mejores. Así no sirve meter cartas débiles (mazo trampa) ni 5 cartas iguales.
export function objetivosRival(mazo, f) {
  const ps = mazo.map((k) => poder(k).total).sort((a, b) => b - a), top3 = ps.slice(0, 3).reduce((a, b) => a + b, 0) / Math.min(3, ps.length);
  return ps.map((p) => Math.max(p, top3 * 0.85) * f);
}
export const poderMazo = (mazo) => { const t = mazo.map((k) => poder(k).total).sort((a, b) => b - a).slice(0, 3); return t.reduce((a, b) => a + b, 0) / Math.max(1, t.length); };
// Qué carta juega el rival
export function eligeRival(mano, dif, rng = Math.random) {
  const orden = [...mano].sort((a, b) => poder(b).total - poder(a).total);
  if (dif === 0) return mano[Math.floor(rng() * mano.length)];
  if (dif === 1) return orden[Math.floor(rng() * Math.min(3, orden.length))];
  return rng() < 0.6 ? orden[0] : orden[Math.floor(rng() * orden.length)];
}
export const RIVALES = ['Toñito', 'La Güera', 'El Profe', 'Memo', 'Dani', 'Chuy', 'Valeria', 'El Primo', 'Sofi', 'Beto', 'Ximena', 'Lalo'];

// ---------- torneo ----------
export const TORNEO = { cost: 40, inscripcion: 5, level: 6 };
export const RONDAS_TORNEO = ['Cuartos de final', 'Semifinal', 'Gran final'];
