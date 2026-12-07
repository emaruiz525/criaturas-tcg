// Mejoras del local: ampliación, estantes extra y decoración.
// Cada adorno suma "ambiente": con más ambiente llegan clientes más seguido
// y aguantan más tiempo en la fila.

export const AMPLIACION = { level: 6, cost: 400 };

// Estantes que se compran en la sala nueva (índices 3 y 4)
export const EXTRA_SHELVES = { 3: 150, 4: 200 };

// Estantes extra para el local principal (índices 5 y 6): se compran y tú eliges dónde ponerlos
export const ESTANTES_EXTRA = { 5: { cost: 120, level: 3 }, 6: { cost: 200, level: 5 } };

// Zonas donde NO se puede poner un mueble (pasillos, caja, entregas, entrada)
export const ZONAS_LIBRES = {
  main: [
    { minX: -7, maxX: -2.6, minZ: 2.4, maxZ: 5.2, por: 'la zona de entregas' },
    { minX: -1.8, maxX: 1.8, minZ: 2.4, maxZ: 5.2, por: 'la entrada' },
    { minX: -0.8, maxX: 5.6, minZ: 0.2, maxZ: 1.8, por: 'la fila de la caja' },
    { minX: 4.2, maxX: 7.2, minZ: -1.2, maxZ: 3.4, por: 'el mostrador' },
    { minX: 4.0, maxX: 7.2, minZ: -5.2, maxZ: -0.3, por: 'el paso a la Sala 2' },
  ],
  annex: [{ minX: 4.2, maxX: 7.2, minZ: -7.6, maxZ: -5.0, por: 'la entrada de la Sala 2' }],
};
export const CUARTOS = { main: { minX: -6.95, maxX: 6.95, minZ: -4.95, maxZ: 4.95 }, annex: { minX: -6.95, maxX: 6.95, minZ: -11.05, maxZ: -5.25 } };

export const DECOR = [
  { id: 'tapete', icon: '🟥', name: 'Tapete de bienvenida', desc: 'Recibe a tus clientes en la entrada', cost: 30, level: 2, amb: 1 },
  { id: 'plantas', icon: '🌿', name: 'Plantas en la entrada', desc: 'Dos macetas grandes junto a la puerta', cost: 50, level: 2, amb: 1 },
  { id: 'bocina', icon: '🔊', name: 'Bocina con música', desc: 'Música tranquila en la tienda (se apaga desde aquí)', cost: 80, level: 3, amb: 2 },
  { id: 'banca', icon: '🪑', name: 'Banca para la fila', desc: 'Los clientes aguantan más esperando en la caja', cost: 90, level: 3, amb: 2 },
  { id: 'neon', icon: '💡', name: 'Letrero de neón', desc: 'Un neón que brilla sobre la ventana', cost: 140, level: 4, amb: 2 },
  { id: 'figura', icon: '🗿', name: 'Figura gigante de criatura', desc: 'Una figura de cartón tamaño real de una Mítica', cost: 220, level: 5, amb: 3 },
  { id: 'sillones', icon: '🛋️', name: 'Sillones en la sala nueva', desc: 'Para que la gente se quede a platicar de cartas', cost: 180, level: 6, amb: 2, sala: true },
  { id: 'poster_set', icon: '🖼️', name: 'Póster «Set Origen»', desc: 'La portada del set en la pared de la izquierda', cost: 15, level: 1, amb: 1, poster: true },
  { id: 'poster_despertar', icon: '🖼️', name: 'Póster «Despertar»', desc: 'Para presumir las cartas Despertar', cost: 20, level: 2, amb: 1, poster: true },
  { id: 'poster_premium', icon: '🖼️', name: 'Póster «Sobre Premium»', desc: 'Anuncia el sobre Premium junto a los estantes', cost: 25, level: 3, amb: 1, poster: true },
  { id: 'poster_gradeo', icon: '🖼️', name: 'Póster «Gradea tus cartas»', desc: 'Junto a la caja: invita a mandar cartas a gradear', cost: 25, level: 3, amb: 1, poster: true },
  { id: 'poster_torneo', icon: '🖼️', name: 'Póster «Torneo»', desc: 'Dos criaturas frente a frente, en la pared de la caja', cost: 30, level: 4, amb: 1, poster: true },
  { id: 'poster_oro', icon: '🖼️', name: 'Póster dorado', desc: 'Una portada de lujo para la Sala 2', cost: 35, level: 6, amb: 1, poster: true, sala: true },
  { id: 'poster_despertar2', icon: '🖼️', name: 'Póster «Despertar» chico', desc: 'Otro para la pared de la Sala 2', cost: 25, level: 6, amb: 1, poster: true, sala: true },
  { id: 'arcade', icon: '🕹️', name: 'Máquina de arcade', desc: 'A los niños les encanta', cost: 300, level: 6, amb: 3, sala: true },
];
export const DECOR_BY_ID = Object.fromEntries(DECOR.map((d) => [d.id, d]));
export const AMB_MAX = DECOR.reduce((a, d) => a + d.amb, 0);

export function ambiente(S) {
  return (S.decor || []).reduce((a, id) => a + (DECOR_BY_ID[id] ? DECOR_BY_ID[id].amb : 0), 0);
}
