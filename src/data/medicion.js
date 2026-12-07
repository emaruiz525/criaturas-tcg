// Ganchos de medición. Cuando se instale PostHog (un solo proyecto gratis para
// todos los juegos de Orion), estos eventos se mandan con la propiedad "juego".
// Mientras tanto solo se cuentan en el navegador para revisarlos en pruebas.
const JUEGO = 'criaturas-tcg';
const cuenta = {};
export function track(evento, props = {}) {
  cuenta[evento] = (cuenta[evento] || 0) + 1;
  try { if (window.posthog && window.posthog.capture) window.posthog.capture(evento, { juego: JUEGO, ...props }); } catch (e) { /* sin medición */ }
}
export const conteo = () => ({ ...cuenta });
