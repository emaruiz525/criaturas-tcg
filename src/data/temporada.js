// Temporadas: sobres y cartas que solo salen ciertas fechas (según el reloj del celular).
// Para agregar otra temporada (Día de Muertos, verano…) basta con sumar una entrada aquí
// con sus cartas y su sobre en cards.js.

export const TEMPORADAS = [
  { id: 'navidad', nombre: 'Navidad', icon: '🎄', sobre: 'navidad', desde: [12, 1], hasta: [1, 6], color: '#c0392b' },
];

// Temporada activa hoy (o null). Pasa de un año al siguiente (1 dic → 6 ene).
export function temporadaActiva(fecha = new Date()) {
  const forzada = typeof localStorage !== 'undefined' && localStorage.getItem('criaturasTCG_temporada');
  if (forzada) return TEMPORADAS.find((t) => t.id === forzada) || null; // solo para pruebas
  const m = fecha.getMonth() + 1, d = fecha.getDate(), v = m * 100 + d;
  return TEMPORADAS.find((t) => {
    const a = t.desde[0] * 100 + t.desde[1], b = t.hasta[0] * 100 + t.hasta[1];
    return a <= b ? v >= a && v <= b : v >= a || v <= b;
  }) || null;
}
// Días que le quedan a la temporada
export function diasRestantes(t, fecha = new Date()) {
  if (!t) return 0;
  let fin = new Date(fecha.getFullYear(), t.hasta[0] - 1, t.hasta[1], 23, 59);
  if (fin < fecha) fin = new Date(fecha.getFullYear() + 1, t.hasta[0] - 1, t.hasta[1], 23, 59);
  return Math.max(0, Math.ceil((fin - fecha) / 86400000));
}

// Colección de temporada Navidad: 45 cartas, n = 1001…1045 (no cuentan en el 206 del Set Origen; tienen su propia sección del álbum).
//  · N01–N12: versiones navideñas de criaturas que ya existen (arte de escena completa)
//  · N13–N39: 9 criaturas nuevas de temporada, cada una con sus 3 fases (bebé común, joven rara, final épica)
//  · N40–N45: ilustraciones especiales (la rareza más difícil del sobre)
// Arte generado con la API de imágenes (_herramientas/arte_api) y guardado en img/navidad/.
const TOTAL_NAV = 45;
const num = (k) => `N${String(k).padStart(2, '0')}/${TOTAL_NAV}`;
const N = (k, base, nombre, elemento, rareza, etapa, extra = {}) => ({
  n: 1000 + k, numero: num(k), set: 'N', nombre, tipo: 'navidad', rareza, elemento, etapa,
  base, familia: base, en_sobres: false, brillable: false,
  img: `img/navidad/nav_${String(k).padStart(2, '0')}_${base}.webp`,
  ...extra,
});
const VARIANTES = [
  N(1, 'ajolumbre', 'Ajolumbre Navideño', 'fuego', 'navidad', 1),
  N(2, 'chilcoyo', 'Chilcoyo Navideño', 'fuego', 'navidad', 1),
  N(3, 'cenotin', 'Cenotín Navideño', 'agua', 'navidad', 1),
  N(4, 'guacamin', 'Guacamín Navideño', 'luz', 'navidad', 1),
  N(5, 'monarquin', 'Monarquín Navideño', 'aire', 'navidad', 1),
  N(6, 'ululin', 'Ululín Navideño', 'sombra', 'navidad', 1),
  N(7, 'cimarrin', 'Cimarrín Navideño', 'tierra', 'navidad', 1),
  N(8, 'venadin', 'Venadín Navideño', 'luz', 'navidad_rara', 2),
  N(9, 'nopalin', 'Nopalín Navideño', 'tierra', 'navidad_rara', 2),
  N(10, 'xolombrita', 'Xolombrita Navideña', 'sombra', 'navidad_rara', 2),
  N(11, 'fenixochitl', 'Fenixóchitl Navideño', 'fuego', 'navidad_epica', null, { mitica_nav: true }),
  N(12, 'lagunastro', 'Lagunastro Navideño', 'agua', 'navidad_epica', null, { mitica_nav: true }),
];
// Criaturas nuevas: [id, elemento, [nombre fase 1, 2, 3], descripción]
export const LINEAS_NAVIDAD = [
  ['ponchin', 'fuego', ['Ponchín', 'Tejocotero', 'Ollamagna'], 'Espíritu del ponche caliente: jarrito de barro con tejocotes, canela y vapor.'],
  ['esferin', 'agua', ['Esferín', 'Escarchela', 'Glaciosfera'], 'Vaquita marina que vive dentro de una esfera navideña de vidrio soplado.'],
  ['nochebuenita', 'tierra', ['Nochebuenita', 'Pascuarela', 'Cuetlaxóchitl'], 'Teporingo del volcán con orejas y melena de flor de nochebuena.'],
  ['luzbelin', 'sombra', ['Luzbelín', 'Pastorcuerno', 'Diablerón'], 'El diablito travieso de las pastorelas: más chistoso que malvado.'],
  ['pinaton', 'aire', ['Piñatín', 'Piñatón', 'Septipico'], 'Piñata de siete picos que cobra vida y vuela con sus listones.'],
  ['reyin', 'luz', ['Reyín', 'Roscón', 'Reymago'], 'Guardián de la Rosca de Reyes que esconde al muñequito.'],
  ['pasado', 'luz', ['Recuerdín', 'Nostalgón', 'Memoriarca'], 'Espíritu de la Navidad Pasada: hecho de luz de vela y recuerdos.'],
  ['presente', 'fuego', ['Presentín', 'Festejón', 'Abundancio'], 'Espíritu de la Navidad Presente: alegre, glotón y generoso.'],
  ['futuro', 'sombra', ['Porvenín', 'Presagio', 'Porvenir'], 'Espíritu de la Navidad Futura: una capucha, dos ojos y un reloj de arena.'],
];
const RAR_FASE = ['', 'navidad', 'navidad_rara', 'navidad_epica'];
const NUEVAS = LINEAS_NAVIDAD.flatMap(([id, el, nombres, desc], li) => nombres.map((nombre, f) => ({
  n: 1013 + li * 3 + f, numero: num(13 + li * 3 + f), set: 'N', nombre, tipo: 'criatura', rareza: RAR_FASE[f + 1], elemento: el, etapa: f + 1,
  familia: 'nav_' + id, temporada: 'navidad', en_sobres: false, brillable: false, desc, img: `img/navidad/${id}_${f + 1}.webp`,
})));
// Ilustraciones especiales: [id, criatura base, nombre, elemento, etapa]
const ILUS = [
  ['posada', 'ajolumbre', 'Pidiendo Posada', 'fuego', 1],
  ['arbol', 'xolombrita', 'Sueño bajo el Árbol', 'sombra', 1],
  ['farolitos', 'monarquin', 'Noche de Farolitos', 'aire', 1],
  ['cenote', 'cenotin', 'Cenote de Luces', 'agua', 1],
  ['rosca', 'venadin', 'La Rosca del Bosque', 'luz', 1],
  ['estrella', 'fenixochitl', 'La Estrella del Zócalo', 'fuego', null],
].map(([id, base, nombre, el, et], i) => ({
  n: 1040 + i, numero: num(40 + i), set: 'N', nombre, tipo: 'navidad', rareza: 'navidad_ilustracion', elemento: el, etapa: et,
  base, familia: base, ilustracion: true, en_sobres: false, brillable: false, img: `img/navidad/ilus_${id}.webp`, ...(et ? {} : { mitica_nav: true }),
}));
export const CARTAS_NAVIDAD = [...VARIANTES, ...NUEVAS, ...ILUS];
// Probabilidad de cada rareza en los 2 espacios de temporada del sobre (calibrada con simulación)
export const ODDS_NAVIDAD = { navidad: 0.5, navidad_rara: 0.28, navidad_epica: 0.15, navidad_ilustracion: 0.07 }; // colección completa: ~127 sobres (mediana)

// Frases de clientes en temporada
export const FRASES_NAVIDAD = [
  '¡Feliz Navidad! 🎄', 'Busco un regalo para mi sobrino', '¿Tienen sobres navideños?', 'Ya me cayó el aguinaldo 💸',
  'Vengo de la posada de la oficina', '¡Qué bonito quedó el arbolito!', 'Uno para mí y otro para el intercambio', '¿Me lo envuelve para regalo?',
];
