// Bloque B: tendencia de mercado por carta.
// Cada carta tiene su propia "ola" de precio que sube o baja por varios días seguidos
// (no brinca al azar cada día). Es una función pura del id y del día: no se guarda nada.

const ruido = (n) => { const x = Math.sin(n * 12.9898) * 43758.5453; return x - Math.floor(x); };

// Multiplicador de la carta en ese día (≈ 0.78 – 1.25)
export function tendCarta(id, dia) {
  const k = parseInt(id, 10) || 0, p = dia / 3, i = Math.floor(p), f = p - i, s = f * f * (3 - 2 * f);
  const nodo = (j) => (ruido(k * 97.31 + j * 7.13) - 0.5) * 0.48;
  return Math.round((1 + nodo(i) * (1 - s) + nodo(i + 1) * s) * 100) / 100;
}

// Mercado general de sueltas: se mueve poquito y regresa hacia 1
export function siguienteMk(mk, rng = Math.random) {
  const v = mk + (1 - mk) * 0.3 + (rng() - 0.5) * 0.12;
  return Math.round(Math.min(1.2, Math.max(0.85, v)) * 100) / 100;
}

// Historial de los últimos n días (incluye hoy) del valor de una carta
export function historial(id, base, dia, mkHist = {}, n = 7) {
  const out = [];
  for (let d = dia - n + 1; d <= dia; d++) out.push(Math.max(0.1, base * (mkHist[d] ?? mkHist[dia] ?? 1) * tendCarta(id, d)));
  return out;
}

// Dirección: compara hoy contra hace 3 días
export function direccion(h) {
  const a = h[Math.max(0, h.length - 4)], b = h[h.length - 1], pct = Math.round((b - a) / a * 100);
  if (pct >= 6) return { icon: '📈', txt: 'a la alza', cls: 'up', pct };
  if (pct <= -6) return { icon: '📉', txt: 'a la baja', cls: 'down', pct };
  return { icon: '➖', txt: 'estable', cls: 'flat', pct };
}

// Gráfica chiquita (SVG) de 7 días
export function sparkSVG(h, w = 64, hgt = 20) {
  const min = Math.min(...h), max = Math.max(...h), r = max - min || 1;
  const pts = h.map((v, i) => `${(i / (h.length - 1) * (w - 4) + 2).toFixed(1)},${(hgt - 2 - (v - min) / r * (hgt - 4)).toFixed(1)}`).join(' ');
  const d = direccion(h), col = d.cls === 'up' ? '#7dff9a' : d.cls === 'down' ? '#ff8a8a' : '#c9b8ff';
  const [lx, ly] = pts.split(' ').pop().split(',');
  return `<svg class="spark" viewBox="0 0 ${w} ${hgt}" width="${w}" height="${hgt}" aria-hidden="true"><polyline points="${pts}" fill="none" stroke="${col}" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/><circle cx="${lx}" cy="${ly}" r="2.2" fill="${col}"/></svg>`;
}
