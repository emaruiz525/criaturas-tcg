// Fase 4: misiones del día y recompensa diaria con racha.

// Cada misión mide un contador del día (day.stats). "meta" crece con el nivel.
export const MISIONES = [
  { id: 'packs', icon: '📦', txt: 'Vende {n} sobres', key: 'packs', meta: (l) => 8 + 2 * l },
  { id: 'served', icon: '🧍', txt: 'Atiende a {n} clientes', key: 'served', meta: (l) => 6 + l },
  { id: 'exact', icon: '💵', txt: 'Da el cambio exacto {n} veces', key: 'exact', meta: (l) => 3 + Math.floor(l / 2) },
  { id: 'income', icon: '💰', txt: 'Cobra ${n} en ventas', key: 'income', meta: (l) => 60 + 30 * l },
  { id: 'abiertos', icon: '✨', txt: 'Abre {n} sobres para tu colección', key: 'abiertos', meta: (l) => 2 + Math.floor(l / 3) },
  { id: 'singles', icon: '🃏', txt: 'Vende {n} cartas sueltas en la mesa', key: 'singles', meta: (l) => 2 + Math.floor(l / 3) },
  { id: 'grade', icon: '🏅', txt: 'Manda a gradear {n} carta', key: 'gradeados', meta: () => 1, min: 2 },
  { id: 'duelo', icon: '⚔️', txt: 'Gana {n} duelo (sirve el de práctica)', key: 'duelosGanados', meta: () => 1 },
  { id: 'mesas', icon: '🎲', txt: 'Que se jueguen {n} partidas en tus mesas', key: 'partidas', meta: () => 2, needs: (S) => S.mesasJuego > 0 },
];
export const MISION_BY_ID = Object.fromEntries(MISIONES.map((m) => [m.id, m]));
export const premioMision = (l) => ({ money: 15 + 5 * l, xp: 10 + 3 * l });

export function nuevasMisiones(S, rng = Math.random) {
  const pool = MISIONES.filter((m) => (m.min || 1) <= S.level && (!m.needs || m.needs(S)));
  const lista = [];
  while (lista.length < 3 && pool.length) {
    const m = pool.splice(Math.floor(rng() * pool.length), 1)[0];
    lista.push({ id: m.id, meta: m.meta(S.level), hecha: false, cobrada: false });
  }
  return { dia: S.day, lista, bono: false };
}
export function textoMision(m) {
  const d = MISION_BY_ID[m.id];
  return `${d.icon} ${d.txt.replace('{n}', m.meta)}${m.meta > 1 && d.txt.endsWith('carta') ? 's' : ''}`;
}

// Recompensa por entrar cada día (días reales). Se repite cada 7.
export const RACHA = [
  { money: 25, txt: '$25' },
  { origen: 1, txt: '1 sobre Origen' },
  { money: 50, txt: '$50' },
  { origen: 2, txt: '2 sobres Origen' },
  { money: 80, txt: '$80' },
  { premium: 1, txt: '1 sobre Premium' },
  { premium: 2, money: 100, txt: '2 Premium + $100' },
];
const fecha = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const hoy = (now = new Date()) => fecha(now);
export const ayer = (now = new Date()) => { const d = new Date(now); d.setDate(d.getDate() - 1); return fecha(d); };

// Actualiza la racha al entrar. Devuelve true si hay recompensa por cobrar hoy.
export function revisarRacha(S, now = new Date()) {
  const r = S.racha || (S.racha = { ultimo: null, dias: 0, cobrado: false });
  const h = hoy(now);
  if (r.ultimo !== h) { r.dias = r.ultimo === ayer(now) ? r.dias + 1 : 1; r.ultimo = h; r.cobrado = false; }
  return !r.cobrado;
}
export const premioRacha = (dias) => RACHA[(Math.max(1, dias) - 1) % 7];
