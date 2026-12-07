import * as THREE from 'three';
import { PACKS, BOX_SIZE, RARITY, RARITY_ORDER, GRADE_MULT, GRADE_COST, GRADE_TIME, UNLOCKS, TOTAL, cardInfo, rollCard, rollGrade, familiasCompletas, rollOfRarity, rollNavidad } from '../data/cards.js';
import { nuevasMisiones, textoMision, MISION_BY_ID, premioMision, RACHA, revisarRacha, premioRacha } from '../data/retencion.js';
import { track } from '../data/medicion.js';
import { SHOWS, SHOW_BY_ID, CS_NIVEL, DURACION, ESPACIO, nuevaInvitacion, nuevoTrato, contraoferta, nuevoPuestoPrecio, VENDEDORES, FAV_EXTRA, EL_ICON, el as elS, al as alS } from '../data/cardshow.js';
import { buildShowHall } from '../world/cardshow.js';
import { frase } from '../data/dialogos.js';
import { buildShop, buildShelf, moveShelf, drawShelfLabel, makeBoxMesh, makePerson, setBubble, makeSlab, packTexture, buildSinglesTable, makeCardOnTable, makeCardOnStand, makeShelfSpot, buildDecor, buildGameTable, makePlayedCard, buildNavidad } from '../world/shop.js';
import { eventoInfo, sortearEvento } from '../data/eventos.js';
import { GRADE_TIERS, GRADE_LABEL, rollGrade10, gradeValue, MESA_JUEGO, TABLE_POS, ronda, poder, jugable, mazoAuto, mazoRival, eligeRival, RIVALES, TORNEO, RONDAS_TORNEO, EL_NOM, FUERZA, poderMazo, promedioMazo, objetivosRival, base, VENTA_RAPIDA } from '../data/fase3.js';
import { temporadaActiva, diasRestantes, CARTAS_NAVIDAD, FRASES_NAVIDAD } from '../data/temporada.js';
import { tendCarta, siguienteMk, historial, direccion, sparkSVG } from '../data/mercado.js';
import { ESTANTES_EXTRA, ZONAS_LIBRES, CUARTOS, AMPLIACION, EXTRA_SHELVES, DECOR, DECOR_BY_ID, AMB_MAX, ambiente } from '../data/mejoras.js';

// ================= estado =================
const SAVE_KEY = 'criaturasTCG_tienda_save';
const rng = Math.random;
const DAY_SECONDS = 240;

function defaultState(name) {
  return {
    shopName: name, money: 120, xp: 0, level: 1, day: 1,
    prices: { origen: 5, premium: 14 },
    shelves: [{ type: null, count: 0 }, { type: null, count: 0 }, { type: null, count: 0 }, { type: null, count: 0 }, { type: null, count: 0 }],
    floorBoxes: [{ type: 'origen', count: BOX_SIZE }, { type: 'origen', count: BOX_SIZE }],
    binder: {}, grading: [], vitrina: [], tutorial: 0, setVer: 1,
    market: { origen: 5, premium: 14 }, prevMarket: { origen: 5, premium: 14 }, cardMk: 1, mesa: [], empleado: false,
    ampliado: false, extraShelves: [], decor: [], musica: true, posterMig: 1, mkHist: { 1: 1 },
    misiones: null, racha: null, sobresRegalo: { origen: 0, premium: 0 }, misSobres: { origen: 1 }, sobreSel: 'origen', recientes: [], packsAbiertos: 0, sinEspecial: 0, sonido: true,
    rep: 0, cs: null, csProxima: null, csStock: null, csHechos: 0,
    mazo: [], mesasJuego: 0, precioMesa: 4, gradeListas: [], torneoDia: 0, torneoHecho: false, trofeos: 0, duelos: { g: 0, p: 0 },
  };
}
let S = null;
// Guardado seguro: partida principal + respaldo cada minuto. Si la principal se daña, se usa el respaldo.
const BACKUP_KEY = SAVE_KEY + '_respaldo';
let lastBackup = 0, recuperada = false, importando = false;
function save() {
  if (!S || importando) return;
  try {
    S.savedAt = Date.now(); if (day.stats) { S.dayStats = day.stats; S.dayT = day.t; }
    S.csEnCurso = modo === 'show' && !show.fin ? { dia: S.day, t: show.t, ventas: show.ventas, compras: show.compras, repAntes: show.repAntes,
      vend: show.vend.map((v) => ({ nombre: v.nombre, lema: v.lema, color: v.color, items: v.items })) } : null;
    // lo que los clientes traen en la mano (si se recarga, regresa a la tienda)
    S.enManos = customers.filter((c) => c.state !== 'paid' && c.state !== 'leave').flatMap((c) => c.items.filter((it) => !it.mesa && !it.insc));
    let json; try { json = JSON.stringify(S); } catch (e) { json = jsonSeguro(S); }
    localStorage.setItem(SAVE_KEY, json);
    if (Date.now() - lastBackup > 60000) { localStorage.setItem(BACKUP_KEY, json); lastBackup = Date.now(); }
  } catch (e) { /* sin storage */ }
}
const valida = (o) => o && typeof o === 'object' && typeof o.money === 'number' && isFinite(o.money) && Array.isArray(o.shelves) && o.binder && typeof o.binder === 'object';
// Reinicio único: al publicar una versión con cambios grandes, todas las partidas empiezan de cero UNA sola vez.
// Para volver a reiniciar a todos en el futuro, basta con cambiar esta fecha.
const REINICIO = '2026-12-06';
let reiniciada = false;
function reinicioUnaVez() {
  try {
    if (localStorage.getItem(SAVE_KEY + '_reinicio') === REINICIO) return;
    reiniciada = !!(localStorage.getItem(SAVE_KEY) || localStorage.getItem(BACKUP_KEY));
    localStorage.removeItem(SAVE_KEY); localStorage.removeItem(BACKUP_KEY);
    localStorage.setItem(SAVE_KEY + '_reinicio', REINICIO);
  } catch (e) { /* sin almacenamiento */ }
}
function load() {
  reinicioUnaVez();
  let main = null, bak = null;
  try { main = JSON.parse(localStorage.getItem(SAVE_KEY)); } catch (e) { main = null; }
  if (valida(main)) return main;
  try { bak = JSON.parse(localStorage.getItem(BACKUP_KEY)); } catch (e) { bak = null; }
  if (valida(bak)) { recuperada = true; return bak; }
  return null;
}
// Corrige datos raros (por versiones viejas o una partida dañada)
function devolverEnManos(items) {
  for (const it of items) {
    if (it.graded) { if (S.vitrina.length < 6) S.vitrina.push(it.graded); else S.binder[it.graded.id] = (S.binder[it.graded.id] || 0) + 1; }
    else if (it.single) { if (S.mesa.length < 6) S.mesa.push(it.single); else S.binder[it.single.id] = (S.binder[it.single.id] || 0) + 1; }
    else if (it.type && it.n > 0) { const sh = S.shelves.find((x) => x.type === it.type && x.count < 16); if (sh) sh.count = Math.min(16, sh.count + it.n); else S.floorBoxes.push({ type: it.type, count: it.n }); }
  }
}
function sanear(S) {
  const num = (v, d) => (typeof v === 'number' && isFinite(v) ? v : d);
  S.acum = S.acum && typeof S.acum === 'object' ? S.acum : {}; S.logros = S.logros && typeof S.logros === 'object' ? S.logros : {}; S.logrosAvisados = S.logrosAvisados && typeof S.logrosAvisados === 'object' ? S.logrosAvisados : {};
  S.money = Math.round(num(S.money, 0) * 100) / 100; S.level = Math.max(1, Math.floor(num(S.level, 1))); S.xp = Math.max(0, num(S.xp, 0)); S.day = Math.max(1, Math.floor(num(S.day, 1)));
  for (const k of Object.keys(S.binder)) if (!(S.binder[k] > 0)) delete S.binder[k];
  S.shelves = S.shelves.map((sh) => ({ type: sh && PACKS[sh.type] ? sh.type : null, count: Math.max(0, Math.min(16, Math.floor(num(sh && sh.count, 0)))) }));
  for (const k of ['floorBoxes', 'grading', 'vitrina', 'mesa', 'decor', 'extraShelves', 'mazo', 'gradeListas']) if (!Array.isArray(S[k])) S[k] = [];
  S.grading = S.grading.filter((g) => g && g.id).map((g) => ({ id: g.id, tier: g.tier, listoDia: Number.isFinite(g.listoDia) ? g.listoDia : (S.day || 1) + 1 }));
  if (!S.mkHist || typeof S.mkHist !== 'object') S.mkHist = {};
  S.expositor = typeof S.expositor === 'string' ? S.expositor.slice(0, 22) : '';
  if (!S.posterMig) { // antes los pósters venían de fábrica: quien ya jugaba los conserva
    S.posterMig = 1;
    if ((S.day || 1) > 1 || (S.tutorial || 0) >= 5) for (const d of DECOR) if (d.poster && (!d.sala || S.ampliado) && !S.decor.includes(d.id)) S.decor.push(d.id);
  }
  S.floorBoxes = S.floorBoxes.filter((b) => b && PACKS[b.type] && b.count > 0).slice(0, 18).map((b) => ({ type: b.type, count: Math.min(20, Math.floor(b.count)) }));
  S.level = Math.min(40, S.level); S.money = Math.min(1e6, S.money); S.rep = Math.max(0, Math.min(500, num(S.rep, 0)));
  for (const k of Object.keys(S.binder)) S.binder[k] = Math.min(99, Math.floor(S.binder[k]));
  S.sobresRegalo = S.sobresRegalo || { origen: 0, premium: 0 };
  if (!S.misSobres || typeof S.misSobres !== 'object') S.misSobres = {};
  for (const k of Object.keys(S.misSobres)) if (!PACKS[k]) delete S.misSobres[k]; else S.misSobres[k] = Math.max(0, Math.floor(num(S.misSobres[k], 0)));
  if (!PACKS[S.sobreSel]) S.sobreSel = 'origen';
  S.recientes = Array.isArray(S.recientes) ? S.recientes.filter((k) => cardInfo(k) && cardInfo(k).c).slice(0, 12) : [];
  if (S.premioPendiente) { S.sobresRegalo.premium += S.premioPendiente; S.premioPendiente = 0; }
  for (const k of Object.keys(PACKS)) { S.prices[k] = num(S.prices[k], PACKS[k].market); S.market[k] = num(S.market[k], PACKS[k].market); }
}
// JSON seguro: si algo del juego (un objeto 3D, una referencia circular) se coló en la partida, se omite en vez de romper el guardado
function jsonSeguro(o) {
  const vistos = new WeakSet();
  return JSON.stringify(o, (k, v) => {
    if (v && typeof v === 'object') { if (v.isObject3D || v.isMaterial || v.isTexture || vistos.has(v)) return undefined; vistos.add(v); }
    return v;
  });
}
function exportarCodigo() { save(); let j; try { j = JSON.stringify(S); } catch (e) { j = jsonSeguro(S); } return btoa(unescape(encodeURIComponent(j))); }
let codigoVisible = '';
function importarCodigo(code) {
  try { const o = JSON.parse(decodeURIComponent(escape(atob(code.trim())))); if (!valida(o)) return false; importando = true; localStorage.setItem(SAVE_KEY, JSON.stringify(o)); localStorage.setItem(BACKUP_KEY, JSON.stringify(o)); return true; } catch (e) { return false; }
}
addEventListener('pagehide', () => save());

const day = { t: 0, open: true, spawnTimer: 3, stats: null, ended: false };
function resetDayStats() { day.stats = { served: 0, packs: 0, income: 0, spent: 0, noStock: 0, tooPricey: 0, waited: 0, cards: 0, singles: 0, exact: 0, overpaid: 0, mejoras: 0, partidas: 0, duelos: 0, abiertos: 0, gradeados: 0, duelosGanados: 0, premios: 0 }; }
const mk = (type) => (S.market && S.market[type]) || PACKS[type].market;
const round05 = (v) => Math.max(0.5, Math.round(v * 2) / 2);
const EV = () => eventoInfo(S && S.evento) || {};
function singleValue(id) { // valor real de la carta suelta (puede ser menos de $0.5)
  const ci = cardInfo(id), viral = EV().viral && ci.c.familia === S.evento.familia ? 2 : 1;
  return Math.max(0.1, Math.round(ci.value * (S.cardMk || 1) * tendCarta(id, S.day) * viral * 10) / 10);
}
function histCarta(id, base = cardInfo(id).value) { return historial(id, base, S.day, S.mkHist || {}); }
function tendHTML(id, base) { // flecha + gráfica de 7 días
  const h = histCarta(id, base), d = direccion(h);
  return `<span class="tend ${d.cls}" title="Últimos 7 días: ${d.txt}">${d.icon}${sparkSVG(h)}<small>${d.pct > 0 ? '+' : ''}${d.pct}%</small></span>`;
}
const ELEMENTOS = ['fuego', 'agua', 'tierra', 'aire', 'sombra', 'luz'];

// ================= render =================
let isTouch = matchMedia('(pointer: coarse)').matches;
addEventListener('touchstart', () => { if (!isTouch) { isTouch = true; document.body.classList.add('touch'); } }, { passive: true });
const renderer = new THREE.WebGLRenderer({ antialias: !isTouch, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(devicePixelRatio, isTouch ? 1.5 : 2));
renderer.setSize(innerWidth, innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
document.getElementById('game').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color('#9fd3ff');
scene.fog = new THREE.Fog('#9fd3ff', 18, 40);
const camera = new THREE.PerspectiveCamera(72, innerWidth / innerHeight, 0.05, 80);
camera.rotation.order = 'YXZ';
scene.add(new THREE.HemisphereLight('#fffaf0', '#8a7f70', 1.6));
const sun = new THREE.DirectionalLight('#ffffff', 1.4); sun.position.set(4, 8, 6); scene.add(sun);

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight);
});

// ================= mundo =================
let world, shelves = [], vitSlabs = [], floorBoxMeshes = [], mesa = null, mesaCards = [];
const DELIVERY = new THREE.Vector3(-4.6, 0, 3.8);
const QUEUE = [0, 1, 2, 3, 4, 5].map((i) => new THREE.Vector3(4.1 - i * 0.8, 0, 1));
const DOOR_IN = new THREE.Vector3(0, 0, 4.2), STREET = new THREE.Vector3(0, 0, 10);
const BIN = new THREE.Vector3(-3.3, 0, 4.45); // contenedor de reciclaje junto a la puerta
const VIT_POINT = new THREE.Vector3(-5.4, 0, 1);
const SHELF_POS = [[-3.2, -4.4], [1.2, -4.4], [-3.2, -1.2], [-3.2, -10.4], [1.2, -10.4]];
// paso hacia la sala nueva: por el pasillo entre la mesa de sueltas y el mostrador
const ANNEX_C = new THREE.Vector3(4.35, 0, -0.5), ANNEX_A = new THREE.Vector3(5.8, 0, -3.4), ANNEX_B = new THREE.Vector3(5.8, 0, -6.4);
const ANNEX_IN = [ANNEX_C, ANNEX_A, ANNEX_B];
// Puntos para salir de la sala nueva según dónde esté la persona
function annexExit(pos) {
  if (pos.z < -5.2 && pos.z > -7.0 && pos.x < 4.6) return [new THREE.Vector3(pos.x, 0, -7.3), new THREE.Vector3(5.2, 0, -7.3), ANNEX_A.clone(), ANNEX_C.clone()];
  if (pos.z < -2.9 && pos.x > 4.6) return [ANNEX_A.clone(), ANNEX_C.clone()];
  if (pos.z < -5.2) return [ANNEX_B.clone(), ANNEX_A.clone(), ANNEX_C.clone()];
  return [];
}
let spots = {}, decorObjs = {}, decorAnims = [];
// si todavía no está el arte de un sobre de temporada, se usa uno de respaldo
for (const p of Object.values(PACKS)) if (p.artRespaldo) { const im = new Image(); im.onerror = () => { p.art = p.artRespaldo; p.sinArte = true; }; im.src = p.art; }
const TEMP = temporadaActiva();
// un sobre de temporada solo se puede pedir o comprar mientras dura su temporada
const packDisponible = (k) => S.level >= PACKS[k].unlock && (!PACKS[k].temporada || (TEMP && TEMP.sobre === k));

function buildWorld() {
  world = buildShop(scene, S.shopName);
  for (let i = 0; i < 3; i++) {
    if (i === 2 && S.level < 4) break;
    addShelf(i);
  }
  mesa = buildSinglesTable(scene, world.colliders, world.interact);
  if (TEMP && TEMP.id === 'navidad') { const nav = buildNavidad(scene, world.colliders); decorAnims.push(nav.anim); }
  construirContenedor(); construirLetrero();
  for (const i of S.extraMain || []) if (ESTANTES_EXTRA[i]) addShelf(i);
  for (const tp of ['mesa', 'vitrina']) { const p = S.mueblePos && S.mueblePos[tp]; if (p) moverMueble(tp, 0, p[0], p[1], p[2] || 0); }
  if (S.ampliado) openAnnex(true);
  for (let i = 0; i < S.mesasJuego; i++) addGameTable(i);
  for (const id of S.decor) placeDecor(id);
  refreshFloorBoxes(); refreshVitrina(); refreshMesa();
  for (const o of scene.children) {
    if (o === camera || o === arrow || floorBoxMeshes.includes(o) || vitSlabs.includes(o) || mesaCards.includes(o) || o === world.obra || o.userData.vivo) continue;
    o.updateMatrixWorld(true); o.traverse((c) => { c.matrixAutoUpdate = false; });
  }
}
const lugarEstante = (i) => (S.shelfPos && S.shelfPos[i]) || (SHELF_POS[i] ? [...SHELF_POS[i], 0] : null);
const enSala2 = (sh) => sh.group.position.z < -5.2;
function addShelf(i) {
  let p = lugarEstante(i);
  if (!p) p = buscarLugar(i) || [0, -2.6, 0];
  const [x, z, rot] = p;
  const sh = buildShelf(scene, x, z, i, world.colliders, world.interact, rot || 0);
  shelves[i] = sh; refreshShelf(i);
}
// ================= mejoras del local =================
function openAnnex(silent) {
  if (world.obra.parent) { scene.remove(world.obra); scene.remove(world.obraHit); }
  const ci = world.colliders.indexOf(world.obraCol); if (ci >= 0) world.colliders.splice(ci, 1);
  const hi = world.interact.indexOf(world.obraHit); if (hi >= 0) world.interact.splice(hi, 1);
  for (const i of [3, 4]) { if (S.extraShelves.includes(i)) { if (!shelves[i]) addShelf(i); } else addSpot(i); }
  if (!silent) { toast('🧱 ¡Se abrió la SALA 2! Ahí caben 2 estantes más y decoración nueva', 'gold', 5000); sfx('level'); }
}
function addSpot(i) {
  if (spots[i]) return;
  const sp = makeShelfSpot(SHELF_POS[i][0], SHELF_POS[i][1] + 0.1, i); sp.group.userData.vivo = true;
  scene.add(sp.group); world.interact.push(sp.hit); spots[i] = sp;
}
function removeSpot(i) {
  const sp = spots[i]; if (!sp) return;
  scene.remove(sp.group); const k = world.interact.indexOf(sp.hit); if (k >= 0) world.interact.splice(k, 1); delete spots[i];
}
const figuraCarta = () => {
  const c = (window.SET.cartas || []).find((x) => x.rareza === 'mitica' && x.img) || (window.SET.cartas || []).find((x) => x.img);
  return c ? { img: c.img, name: c.nombre } : null;
};
function placeDecor(id) {
  if (decorObjs[id]) return;
  const d = DECOR_BY_ID[id]; if (!d || (d.sala && !S.ampliado)) return;
  const f = figuraCarta();
  const o = buildDecor(id, id === 'figura' && f ? { img: f.img, name: f.name } : {});
  o.group.userData.vivo = true; scene.add(o.group); o.cols.forEach((c) => world.colliders.push(c));
  if (o.anim) decorAnims.push(o.anim);
  decorObjs[id] = o;
}
function canAfford(cost) {
  if (S.money < cost) { toast(`Te faltan $${Math.round((cost - S.money) * 100) / 100}`, 'warn'); sfx('warn'); return false; }
  S.money = Math.round((S.money - cost) * 100) / 100; day.stats.mejoras += cost; return true;
}
function buy(what) {
  if (what === 'amp') {
    if (S.ampliado || S.level < AMPLIACION.level || !canAfford(AMPLIACION.cost)) return false;
    S.ampliado = true; openAnnex(false);
  } else if (what.startsWith('shelf:')) {
    const i = +what.slice(6);
    if (!S.ampliado || S.extraShelves.includes(i) || !EXTRA_SHELVES[i] || !canAfford(EXTRA_SHELVES[i])) return false;
    S.extraShelves.push(i); removeSpot(i); addShelf(i);
    toast('🗄️ ¡Estante nuevo en la Sala 2! Surtelo con una caja', 'gold'); sfx('stock');
  } else if (what.startsWith('estante:')) {
    const i = +what.slice(8), e = ESTANTES_EXTRA[i];
    if (!e || shelves[i] || S.level < e.level) return false;
    const libre = buscarLugar(i); if (!libre) { toast('Ya no cabe otro estante: mueve algo o libera espacio', 'warn'); return false; }
    if (!canAfford(e.cost)) return false;
    S.extraMain = [...(S.extraMain || []), i]; while (S.shelves.length <= i) S.shelves.push({ type: null, count: 0 });
    S.shelfPos = S.shelfPos || {}; S.shelfPos[i] = libre; addShelf(i);
    toast('🗄️ ¡Estante nuevo! Ya lo puse en un lugar libre. Si quieres cambiarlo de lugar, usa «Acomodar muebles».', 'gold', 5000); sfx('stock');
  } else if (what === 'mesaJuego') {
    if (!S.ampliado || S.mesasJuego >= MESA_JUEGO.max || !canAfford(MESA_JUEGO.cost)) return false;
    addGameTable(S.mesasJuego); S.mesasJuego++;
    toast('🎲 ¡Mesa de juego en la Sala 2! Los jugadores vienen a jugar y te pagan por usarla', 'gold', 4500); sfx('level');
  } else if (what.startsWith('decor:')) {
    const id = what.slice(6), d = DECOR_BY_ID[id];
    if (!d || S.decor.includes(id) || S.level < d.level || (d.sala && !S.ampliado) || !canAfford(d.cost)) return false;
    S.decor.push(id); placeDecor(id);
    toast(`${d.icon} ¡${d.name}! Ambiente +${d.amb}`, 'gold'); sfx('level');
    if (id === 'bocina') startMusic();
  } else return false;
  save(); if (!phone.hidden) renderPhone(); return true;
}

// Música tranquila de la bocina (notas suaves generadas, sin archivos)
let musicTimer = null, musicStep = 0;
const MUSIC = [[523, 659, 784, 659], [440, 523, 659, 523], [349, 440, 523, 440], [392, 494, 587, 494]];
function startMusic() {
  if (musicTimer || !S.decor.includes('bocina') || !S.musica) return;
  musicTimer = setInterval(() => {
    if (!S.musica || document.hidden || !started || modo !== 'tienda') return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const chord = MUSIC[Math.floor(musicStep / 8) % 4], f = chord[musicStep % 4] * (musicStep % 8 >= 4 ? 0.5 : 1); musicStep++;
      const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime;
      o.type = 'sine'; o.frequency.value = f; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.035, t + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      o.connect(g).connect(actx.destination); o.start(t); o.stop(t + 0.6);
    } catch (e) { /* sin audio */ }
  }, 420);
}
function stopMusic() { clearInterval(musicTimer); musicTimer = null; }
// Música de fondo de cada Card Show (chiquita, hecha con osciladores)
const ESTILOS = {
  cumbia: { paso: 0.16, comp: 8, onda: 'triangle', acordes: [[57, 0], [62, 0], [55, 1], [60, 1]], mel: [0, -1, 2, 1, -1, 2, 1, 3], bajo: [0, 3, 4, 7], dec: 0.18 },
  danzon: { paso: 0.24, comp: 8, onda: 'sine', acordes: [[60, 1], [65, 1], [67, 1], [60, 1]], mel: [2, -1, 1, 0, 1, -1, 2, -1], bajo: [0, 4], dec: 0.4 },
  huapango: { paso: 0.13, comp: 6, onda: 'triangle', acordes: [[62, 1], [67, 1], [69, 1], [62, 1]], mel: [0, 1, 2, 3, 2, 1], bajo: [0, 3], dec: 0.15 },
  mariachi: { paso: 0.19, comp: 6, onda: 'sawtooth', acordes: [[60, 1], [67, 1], [67, 1], [60, 1]], mel: [2, -1, 3, 2, 1, -1], bajo: [0], dec: 0.3, vol: 0.5 },
  marimba: { paso: 0.12, comp: 8, onda: 'sine', acordes: [[64, 0], [69, 0], [71, 1], [64, 0]], mel: [0, 2, 1, 3, 2, 1, 0, 2], bajo: [0, 4], dec: 0.12 },
  nortena: { paso: 0.15, comp: 8, onda: 'square', acordes: [[67, 1], [62, 1], [62, 1], [67, 1]], mel: [2, -1, 1, -1, 0, 1, 2, -1], bajo: [0, 4], dec: 0.14, vol: 0.45 },
  trova: { paso: 0.26, comp: 6, onda: 'triangle', acordes: [[62, 1], [66, 0], [64, 0], [69, 1]], mel: [0, 1, 2, -1, 1, -1], bajo: [0], dec: 0.5 },
  nortec: { paso: 0.13, comp: 8, onda: 'square', acordes: [[57, 0], [57, 0], [53, 1], [55, 1]], mel: [0, -1, 0, 2, -1, 1, -1, 3], bajo: [0, 2, 4, 6], dec: 0.1, vol: 0.4 },
  epica: { paso: 0.22, comp: 8, onda: 'sawtooth', acordes: [[60, 1], [67, 1], [69, 0], [65, 1]], mel: [0, 1, 2, 3, 2, -1, 1, -1], bajo: [0, 4], dec: 0.35, vol: 0.45 },
};
let showMusTimer = null;
function musicaShow(estilo) {
  clearTimeout(showMusTimer); showMusTimer = null;
  const e = ESTILOS[estilo]; if (!e) return;
  let paso = 0;
  const nota = (midi, t, dur, vol, onda) => {
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = onda; o.frequency.value = 440 * Math.pow(2, (midi - 69) / 12);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination); o.start(t); o.stop(t + dur + 0.05);
  };
  const tic = () => {
    showMusTimer = setTimeout(tic, e.paso * 1000);
    if (S.sonido === false || document.hidden || modo !== 'show') { paso++; return; }
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      const t = actx.currentTime, c = Math.floor(paso / e.comp) % e.acordes.length, [raiz, mayor] = e.acordes[c], tonos = mayor ? [0, 4, 7, 12] : [0, 3, 7, 12];
      const k = paso % e.comp, m = e.mel[k], v = e.vol || 1;
      if (m >= 0) nota(raiz + 12 + tonos[m], t, e.dec, 0.022 * v, e.onda);
      if (e.bajo.includes(k)) nota(raiz - 12 + (k === e.bajo[1] && e.bajo.length === 2 ? 7 : 0), t, e.dec * 1.6, 0.04, 'sine');
    } catch (err) { /* sin audio */ }
    paso++;
  };
  tic();
}

// ================= logros (largo plazo, con 3 niveles: bronce, plata y oro) =================
const LOGROS = [
  { id: 'clientes', ico: '🧍', tit: 'Tendero', txt: 'Atiende {m} clientes', metas: [25, 150, 600], premio: [40, 150, 500], v: () => (S.acum.served || 0) + day.stats.served },
  { id: 'ventas', ico: '💰', tit: 'Buen negocio', txt: 'Vende ${m} en total', metas: [500, 5000, 25000], premio: [50, 200, 800], v: () => Math.floor((S.acum.income || 0) + day.stats.income) },
  { id: 'sobres', ico: '✨', tit: 'Abridor de sobres', txt: 'Abre {m} sobres', metas: [10, 60, 250], premio: [30, 120, 400], v: () => S.packsAbiertos || 0 },
  { id: 'album', ico: '📒', tit: 'Coleccionista', txt: 'Ten {m} cartas distintas del Set Origen', metas: [30, 120, 206], premio: [60, 250, 1500], v: () => window.SET.cartas.filter((c) => S.binder[c.n] || S.binder[c.n + '*']).length },
  { id: 'exacto', ico: '🧾', tit: 'Cajero estrella', txt: 'Cobra {m} veces sin errores', metas: [20, 120, 500], premio: [30, 120, 400], v: () => (S.acum.exact || 0) + day.stats.exact },
  { id: 'gradeo', ico: '🏅', tit: 'Ojo de experto', txt: 'Manda a gradear {m} cartas', metas: [1, 10, 40], premio: [25, 120, 450], v: () => (S.acum.gradeados || 0) + day.stats.gradeados },
  { id: 'duelos', ico: '⚔️', tit: 'Duelista', txt: 'Gana {m} duelos', metas: [3, 20, 80], premio: [30, 150, 500], v: () => (S.duelos && S.duelos.g) || 0 },
  { id: 'shows', ico: '🎪', tit: 'Viajero de shows', txt: 'Termina {m} Card Shows', metas: [1, 5, 15], premio: [50, 200, 700], v: () => S.csHechos || 0 },
  { id: 'reciclar', ico: '♻️', tit: 'Tienda limpia', txt: 'Recicla {m} cajas vacías', metas: [5, 30, 120], premio: [20, 80, 300], v: () => S.cajasTiradas || 0 },
  { id: 'navidad', ico: '🎄', tit: 'Espíritu navideño', txt: 'Junta {m} cartas de la temporada Navidad', metas: [10, 25, 45], premio: [60, 200, 900], temporada: true, v: () => CARTAS_NAVIDAD.filter((c) => S.binder[c.n]).length },
];
const MEDALLA = ['🥉 Bronce', '🥈 Plata', '🥇 Oro'];
const visibleLogro = (L) => !L.temporada || TEMP || L.v() > 0;
const nivelLogro = (L) => L.metas.filter((m) => L.v() >= m).length; // cuántos niveles alcanzados
const cobradosLogro = (L) => (S.logros[L.id] || 0);
function logrosPorCobrar() { return LOGROS.filter(visibleLogro).reduce((a, L) => a + Math.max(0, nivelLogro(L) - cobradosLogro(L)), 0); }
const avisadosLogro = {};
function revisarLogros() {
  for (const L of LOGROS) {
    if (!visibleLogro(L)) continue;
    const n = nivelLogro(L), clave = L.id + n;
    if (n > cobradosLogro(L) && !avisadosLogro[clave]) { avisadosLogro[clave] = 1; if (n > (S.logrosAvisados[L.id] || 0)) { S.logrosAvisados[L.id] = n; toast(`🏅 ¡Logro: ${L.tit} ${MEDALLA[n - 1]}! Cóbralo en 🏅 Logros`, 'gold', 4000); sfx('level'); } }
  }
}
function cobrarLogro(id) {
  const L = LOGROS.find((x) => x.id === id); if (!L) return;
  const k = cobradosLogro(L); if (nivelLogro(L) <= k) return;
  const p = L.premio[k]; S.money += p; S.logros[id] = k + 1; addXP(10 + k * 15);
  toast(`${L.ico} ${L.tit} ${MEDALLA[k]}: +$${p}`, 'gold'); sfx('coin'); save(); renderPhone();
}

// ================= misiones y racha =================
function asegurarMisiones() { if (!S.misiones || S.misiones.dia !== S.day) S.misiones = nuevasMisiones(S, rng); }
let misTimer = 0;
function checkMisiones(dt) {
  misTimer += dt; if (misTimer < 1) return; misTimer = 0;
  if (!S.misiones) return;
  for (const m of S.misiones.lista) {
    if (m.hecha) continue;
    if ((day.stats[MISION_BY_ID[m.id].key] || 0) >= m.meta) { m.hecha = true; toast(`🎯 ¡Misión cumplida! ${textoMision(m)} · cóbrala en 🎯 Diario (si no, se cobra sola al cerrar el día)`, 'gold', 4000); sfx('level'); track('mision_cumplida', { mision: m.id }); save(); }
  }
  revisarLogros();
  const pend = hayPendientes(); $('phoneDot').hidden = !pend;
}
function hayPendientes() {
  return logrosPorCobrar() > 0 || !!(S.misiones && S.misiones.lista.some((m) => m.hecha && !m.cobrada)) || (S.racha && !S.racha.cobrado) || S.sobresRegalo.origen > 0 || S.sobresRegalo.premium > 0;
}
function cobrarMision(i, silencio = false) {
  const m = S.misiones.lista[i]; if (!m || !m.hecha || m.cobrada) return;
  const p = premioMision(S.level); m.cobrada = true;
  S.money = Math.round((S.money + p.money) * 100) / 100; day.stats.premios += p.money; addXP(p.xp); if (!silencio) { floatMoney(`+$${p.money}`); sfx('cash'); }
  if (!S.misiones.bono && S.misiones.lista.every((x) => x.cobrada)) {
    S.misiones.bono = true; const t = S.level >= 3 ? 'premium' : 'origen'; S.sobresRegalo[t]++;
    toast(`🎁 ¡Completaste las 3 misiones! Bono: 1 sobre ${PACKS[t].short} gratis`, 'gold', 4500);
  }
  save(); if (!silencio) renderPhone();
}
function regalosHTML() {
  let h = '';
  for (const t of ['origen', 'premium']) if (S.sobresRegalo[t] > 0) h += `<div class="row evento"><div class="grow">🎁 <b>${S.sobresRegalo[t]} sobre(s) ${PACKS[t].short} de regalo</b></div><button data-regalo="${t}">Abrir</button></div>`;
  return h;
}
let rachaMostrada = false;
function mostrarRacha() {
  const r = S.racha; if (!r) return;
  const pos = (r.dias - 1) % 7;
  $('rachaTxt').innerHTML = r.cobrado ? `Ya cobraste hoy. Vuelve mañana para el día ${r.dias + 1} de tu racha.` : `Llevas <b>${r.dias} día(s) seguidos</b> entrando. Si mañana vuelves, el premio crece; si faltas un día, la racha empieza de nuevo.`;
  $('rachaDias').innerHTML = RACHA.map((p, i) => `<div class="${i < pos || (i === pos && r.cobrado) ? 'pasado' : i === pos ? 'hoy' : ''}"><b>Día ${i + 1}</b>${p.txt}</div>`).join('');
  $('rachaOk').textContent = r.cobrado ? 'Cerrar' : `Cobrar: ${premioRacha(r.dias).txt}`;
  $('racha').hidden = false; joyReset();
}
document.getElementById('rachaOk').onclick = () => {
  const r = S.racha;
  if (r && !r.cobrado) {
    const p = premioRacha(r.dias); r.cobrado = true;
    if (p.money) { S.money = Math.round((S.money + p.money) * 100) / 100; day.stats.premios += p.money; floatMoney(`+$${p.money}`); }
    if (p.origen) S.sobresRegalo.origen += p.origen;
    if (p.premium) S.sobresRegalo.premium += p.premium;
    sfx('cash'); track('racha_cobrada', { dias: r.dias });
    if (p.origen || p.premium) toast('🎁 Tus sobres de regalo están en el teléfono: app 🎯 Diario', 'gold', 4000);
    save();
  }
  document.getElementById('racha').hidden = true;
};

// ================= Card Shows =================
let modo = 'tienda';
const show = { hall: null, info: null, t: 0, gente: [], vend: [], stock: null, ventas: [], compras: [], repAntes: 0, spawnT: 0, fin: false };
const csInfo = () => (S.cs ? SHOW_BY_ID[S.cs.id] : null);
function revisarInvitacion(nuevoDia) {
  if (S.level < CS_NIVEL) return;
  if (S.cs && S.day > S.cs.dia && modo === 'tienda' && !S.csStock) {
    const i0 = csInfo(), fue = S.cs.inscrito; S.cs = null; S.csProxima = S.day + 1;
    if (fue && i0) setTimeout(() => toast(`😢 Te perdiste ${elS(i0)} ${i0.nombre}. Tus cosas siguen en tu tienda; te volverán a invitar pronto.`, 'warn', 6000), 1800);
  }
  if (!S.cs && (S.csProxima == null || S.day >= S.csProxima)) {
    S.cs = nuevaInvitacion(S, rng); const i = csInfo(), dia = S.cs.dia;
    setTimeout(() => modo === 'tienda' && toast(`📨 ¡Te invitaron ${alS(i)} ${i.nombre} (${i.ciudad}) el día ${dia}! Revisa el teléfono: 🎪 Card Show`, 'gold', 6500), nuevoDia ? 2600 : 3500);
    track('cs_invitacion', { show: S.cs.id });
  }
  if (S.cs && S.cs.inscrito && S.day === S.cs.dia) setTimeout(() => { if (modo === 'tienda') mostrarHoyShow(); }, nuevoDia ? 400 : 1500);
}
function mostrarHoyShow() {
  const i = csInfo(); if (!i || modo === 'show') return;
  $('csHoyTit').textContent = `🎪 ¡Hoy es ${elS(i)} ${i.nombre}!`;
  const m = S.cs.maleta, nCajas = Object.values(m.cajas).reduce((a, b) => a + b, 0);
  const nSob = Object.values(m.sobres || {}).reduce((a, b) => a + b, 0), vacia = maletaVacia(m);
  $('csHoyTxt').innerHTML = `📍 ${i.ciudad} · ${i.lugar || ''}. Tu tienda cierra hoy.${i.fav ? `<br>Aquí pagan más por cartas de ${EL_ICON[i.fav]} <b>${EL_NOM[i.fav]}</b>.` : ''}<br>En tu maleta: <b>${nCajas}</b> caja(s), <b>${nSob}</b> sobres de tus estantes, <b>${m.sueltas.length}</b> sueltas y <b>${m.gradeadas.length}</b> gradeadas.${vacia ? '<br><b style="color:#ffb3b3">🧳 ¡Tu maleta está vacía!</b> Toca «Revisar mi maleta» para elegir qué llevar. Si vas así, solo podrás comprar.' : ''}`;
  $('csIr').textContent = vacia ? 'Ir sin nada (solo a comprar) 🚐' : '¡Vámonos! 🚐';
  $('csMaleta').className = vacia ? '' : 'sec';
  ponerGafete($('csGafete')); $('csHoy').hidden = false; joyReset(); closePhone();
}
document.getElementById('csMaleta').onclick = () => { document.getElementById('csHoy').hidden = true; openPhone('show'); };
document.getElementById('csIr').onclick = () => { document.getElementById('csHoy').hidden = true; entrarShow(); };
document.getElementById('csNoIr').onclick = () => { document.getElementById('csHoy').hidden = true; day.spawnTimer = 2; S.cs = null; S.csProxima = S.day + 2; toast('No fuiste al Card Show. Te volverán a invitar pronto.'); save(); };

// --- gafete personalizado: nombre del expositor y de la tienda sobre la placa ---
let gafeteImg = null;
function gafeteURL() {
  return new Promise((ok) => {
    const pinta = () => {
      const im = gafeteImg, c = document.createElement('canvas'); c.width = im.width; c.height = im.height;
      const g = c.getContext('2d'); g.drawImage(im, 0, 0);
      const k = im.width / 724, x = 160 * k, y = 874 * k, w = 404 * k, h = 112 * k; // tapa el código de barras
      g.fillStyle = '#fff8e6'; g.strokeStyle = '#d4a017'; g.lineWidth = 7 * k;
      g.beginPath(); g.roundRect(x, y, w, h, 16 * k); g.fill(); g.stroke();
      const ajusta = (txt, max, peso) => { let f = max; do { g.font = `${peso} ${f * k}px system-ui, sans-serif`; f -= 2; } while (g.measureText(txt).width > w - 36 * k && f > 14); };
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#2b1660';
      const tienda = (S.shopName || 'Mi Tienda TCG').toUpperCase(), quien = (S.expositor || '').trim();
      if (quien) {
        ajusta(quien, 50, '900'); g.fillText(quien, x + w / 2, y + h * 0.36);
        g.fillStyle = '#7a4a10'; ajusta(tienda, 30, '800'); g.fillText(tienda, x + w / 2, y + h * 0.74);
      } else { ajusta(tienda, 48, '900'); g.fillText(tienda, x + w / 2, y + h / 2); }
      ok(c.toDataURL('image/webp', 0.9));
    };
    if (gafeteImg && gafeteImg.complete) return pinta();
    gafeteImg = new Image(); gafeteImg.onload = pinta; gafeteImg.onerror = () => ok(null); gafeteImg.src = 'img/cardshow/gafete_expositor.webp';
  });
}
function ponerGafete(img) { if (!img) return; gafeteURL().then((u) => { if (u) img.src = u; }); }
document.getElementById('csGafete').onclick = (e) => e.currentTarget.classList.toggle('grande');

// --- maleta ---
// 5 sobres sueltos de tus estantes ocupan 2 espacios (una caja cerrada de 10 ocupa 3)
function espacioUsado(m) { const so = Object.values(m.sobres || {}).reduce((a, b) => a + b, 0); return Object.values(m.cajas).reduce((a, b) => a + b, 0) * ESPACIO.caja + Math.ceil(so / 5) * 2 + m.sueltas.length * ESPACIO.suelta + m.gradeadas.length * ESPACIO.gradeada; }
const sobresEnEstantes = (type) => S.shelves.filter((x) => x.type === type).reduce((a, x) => a + x.count, 0);
const maletaVacia = (m) => !Object.values(m.cajas).some((n) => n > 0) && !Object.values(m.sobres || {}).some((n) => n > 0) && !m.sueltas.length && !m.gradeadas.length;
const cajasEnBodega = (type) => S.floorBoxes.filter((b) => b.type === type).length;
function valorSobre(type) { return mk(type); }
function stockTxt() {
  const st = show.stock; if (!st) return '';
  const sob = Object.entries(st.sobres).filter(([, n]) => n > 0).map(([k, n]) => `${n} ${PACKS[k].short}`).join(', ');
  return [sob && `sobres: ${sob}`, st.sueltas.length && `${st.sueltas.length} sueltas`, st.gradeadas.length && `${st.gradeadas.length} gradeadas`].filter(Boolean).join(' · ') || 'sin mercancía';
}
function showTabHTML() {
  if (modo === 'show') return `<div class="row evento"><div class="grow">🎪 <b>Estás en ${elS(show.info)} ${show.info.nombre}</b><br><span class="muted">Atiende tu stand y visita los puestos. Al terminar verás el resumen y regresarás a tu tienda.</span><br><span class="muted">En tu stand: ${stockTxt()}</span></div></div>`;
  let h = `<p class="muted">⭐ Reputación: <b>${Math.floor(S.rep || 0)}</b> · Card Shows visitados: <b>${S.csHechos || 0}</b>. Con más reputación te invitan a shows más grandes.</p>`;
  if (S.level < CS_NIVEL) return h + `<div class="row locked"><div class="grow">🔒 Las invitaciones a Card Shows llegan desde el nivel ${CS_NIVEL}.</div></div>`;
  h += `<div class="sedes">${SHOWS.map((x) => { const ok = (S.rep || 0) >= x.rep; return `<span class="sede ${ok ? 'ok' : ''}" title="${x.nombre}">${ok ? '✅' : '🔒'} ${x.ciudad}${ok ? '' : ` · ⭐${x.rep}`}</span>`; }).join('')}</div>`;
  if (!S.cs) return h + `<div class="row"><div class="grow">📭 No tienes invitaciones por ahora. Llegará una en ${Math.max(1, (S.csProxima || S.day) - S.day)} día(s).</div></div>`;
  const i = csInfo(), faltan = S.cs.dia - S.day, d = i.demanda;
  const dem = Object.entries({ sobres: 'sobres', sueltas: 'cartas sueltas', gradeadas: 'gradeadas' }).sort((a, b) => d[b[0]] - d[a[0]])[0][1];
  h += `<div class="row evento"><div class="grow">🎪 <b>${i.nombre}</b> · ${i.ciudad}<br><span class="muted">Día ${S.cs.dia} (${faltan <= 0 ? '¡hoy!' : faltan === 1 ? 'mañana' : 'en ' + faltan + ' días'}) · Stand $${i.cuota} · Maleta de ${i.espacio} espacios · Aquí lo que más buscan: <b>${dem}</b>${i.fav ? ` · pagan +30% por cartas de ${EL_ICON[i.fav]} <b>${EL_NOM[i.fav]}</b>` : ''}</span><br><span class="muted">📍 ${i.lugar || i.ciudad}</span></div>${S.cs.inscrito ? '<b style="color:#7dff9a">✅ Inscrito</b>' : `<button data-csins>Inscribirme $${i.cuota}</button>`}</div>`;
  if (!S.cs.inscrito) return h + `<p class="muted">Al inscribirte preparas tu maleta: eliges qué cajas de sobres, cartas sueltas y gradeadas llevar. Allá los visitantes te ofrecen y tú regateas. También puedes comprarle a otros vendedores.</p>`;
  if (faltan <= 0) h += `<button data-csir style="width:100%;margin-bottom:8px">🚐 Ir al Card Show</button>`;
  h += `<div class="row gaf-row"><img class="gaf-mini" data-gaf alt="Tu gafete"><div class="grow"><b>🪪 Tu gafete de expositor</b><br><span class="muted">Sale el nombre de tu tienda. Si quieres, agrega el tuyo:</span><input id="csNombre" maxlength="22" placeholder="Tu nombre (opcional)" value="${(S.expositor || '').replace(/"/g, '&quot;')}"></div></div>`;
  const m = S.cs.maleta, usado = espacioUsado(m);
  h += `<h4>🧳 Tu maleta · ${usado}/${i.espacio} espacios</h4><div class="cap"><i style="width:${Math.min(100, 100 * usado / i.espacio)}%"></i></div>`;
  h += `<div class="row evento"><div class="grow"><b>¿Qué me puedo llevar?</b><br><span class="muted">Todo sale de tu tienda: <b>cajas cerradas</b> de la zona amarilla de entregas (3 espacios), <b>sobres de tus estantes</b> de 5 en 5 (2 espacios), <b>cartas de tu álbum</b> y <b>gradeadas de tu vitrina</b> (1 espacio cada una). Lo que no vendas regresa a tu tienda. Si no llevas nada, igual puedes ir a comprar.</span></div></div>`;
  for (const k of Object.keys(PACKS)) {
    if (S.level < PACKS[k].unlock) continue;
    const n = m.cajas[k] || 0, hay = cajasEnBodega(k);
    h += `<div class="mal-row ${n ? 'on' : ''}"><div class="grow">📦 Cajas cerradas de ${PACKS[k].short} <span class="muted">(${hay} en tu zona de entregas · allá ~$${Math.round(valorSobre(k) * d.sobres * 2) / 2} c/sobre)</span></div><button class="mini sec" data-csc="${k}" data-d="-1">−</button><b>${n}</b><button class="mini sec" data-csc="${k}" data-d="1">+</button></div>`;
    const ns = (m.sobres || {})[k] || 0, enEst = sobresEnEstantes(k);
    h += `<div class="mal-row ${ns ? 'on' : ''}"><div class="grow">🗄️ Sobres de tus estantes (${PACKS[k].short}) <span class="muted">(${enEst} en tus estantes · de 5 en 5)</span></div><button class="mini sec" data-css5="${k}" data-d="-5">−</button><b>${ns}</b><button class="mini sec" data-css5="${k}" data-d="5">+</button></div>`;
  }
  h += `<h4>🏅 Gradeadas de tu vitrina</h4>`;
  if (!S.vitrina.length) h += `<p class="muted">No tienes gradeadas en la vitrina.</p>`;
  else { h += `<div class="mal-cards">`; S.vitrina.forEach((v, i2) => { const on = m.gradeadas.includes(i2), ci = cardInfo(v.id); h += `<div class="pick ${on ? 'on' : ''}" data-csg="${i2}">${window.carta2(ci.c, { brillante: ci.brill, lazy: true })}<span class="pw">${v.grade}/10 · ~$${Math.round(v.value * d.gradeadas)}</span></div>`; }); h += `</div>`; }
  h += `<h4>🃏 Cartas sueltas</h4>`;
  const ids = Object.keys(S.binder).filter((k) => cardInfo(k).rarity !== 'trofeo').sort((a, b) => cardInfo(b).value - cardInfo(a).value).slice(0, 40);
  if (!ids.length) h += `<p class="muted">Abre sobres para tener cartas que llevar.</p>`;
  else { h += `<div class="mal-cards">`; for (const k of ids) { const on = m.sueltas.includes(k), ci = cardInfo(k); h += `<div class="pick ${on ? 'on' : ''}" data-css="${k}">${window.carta2(ci.c, { brillante: ci.brill, lazy: true })}<span class="pw">${i.fav && ci.c.elemento === i.fav ? EL_ICON[i.fav] + ' ' : ''}x${S.binder[k]} · ~$${Math.round(singleValue(k) * demSuelta(k, i) * 2) / 2}</span></div>`; } h += `</div>`; }
  return h;
}
function bindShowTab(body) {
  const keep = () => { const top = document.getElementById('phoneBody').scrollTop; renderPhone(); document.getElementById('phoneBody').scrollTop = top; };
  ponerGafete(body.querySelector('[data-gaf]'));
  const gf = body.querySelector('[data-gaf]'); if (gf) gf.onclick = () => gf.classList.toggle('grande');
  const nom = body.querySelector('#csNombre');
  if (nom) { nom.onkeydown = (e) => e.stopPropagation(); nom.onchange = () => { S.expositor = nom.value.trim().slice(0, 22); save(); ponerGafete(body.querySelector('[data-gaf]')); }; }
  body.querySelectorAll('[data-csins]').forEach((b) => b.onclick = () => {
    const i = csInfo(); if (!i || S.cs.inscrito) return;
    if (S.money < i.cuota) return toast(`Necesitas $${i.cuota} para el stand`, 'warn');
    S.money -= i.cuota; day.stats.spent += i.cuota; S.cs.inscrito = true; sfx('cash'); track('cs_inscripcion', { show: S.cs.id });
    toast(S.day === S.cs.dia ? '✅ ¡Inscrito! Arma tu maleta y toca «Ir al Card Show» cuando estés listo' : '✅ ¡Inscrito! Ahora prepara tu maleta', 'gold', 4500); save(); keep();
  });
  body.querySelectorAll('[data-csir]').forEach((b) => b.onclick = () => mostrarHoyShow());
  const cap = () => csInfo().espacio;
  body.querySelectorAll('[data-csc]').forEach((b) => b.onclick = () => {
    const m = S.cs.maleta, k = b.dataset.csc, d = +b.dataset.d, n = (m.cajas[k] || 0) + d;
    if (n < 0) return; if (d > 0 && n > cajasEnBodega(k)) return toast('No tienes más cajas de ese sobre en tu zona de entregas. Pide más en 📦 Pedidos.', 'warn');
    if (d > 0 && espacioUsado(m) + ESPACIO.caja > cap()) return toast('Ya no cabe en tu maleta', 'warn');
    m.cajas[k] = n; save(); keep();
  });
  body.querySelectorAll('[data-css5]').forEach((b) => b.onclick = () => {
    const m = S.cs.maleta, k = b.dataset.css5, d = +b.dataset.d; m.sobres = m.sobres || {};
    const n = (m.sobres[k] || 0) + d;
    if (n < 0) return; if (d > 0 && n > sobresEnEstantes(k)) return toast('No tienes tantos sobres en tus estantes', 'warn');
    const antes = m.sobres[k] || 0; m.sobres[k] = n;
    if (d > 0 && espacioUsado(m) > cap()) { m.sobres[k] = antes; return toast('Ya no cabe en tu maleta', 'warn'); }
    save(); keep();
  });
  body.querySelectorAll('[data-csg]').forEach((b) => b.onclick = () => {
    const m = S.cs.maleta, i2 = +b.dataset.csg;
    if (m.gradeadas.includes(i2)) m.gradeadas = m.gradeadas.filter((x) => x !== i2);
    else { if (espacioUsado(m) + 1 > cap()) return toast('Ya no cabe en tu maleta', 'warn'); m.gradeadas.push(i2); }
    save(); keep();
  });
  body.querySelectorAll('[data-css]').forEach((b) => b.onclick = () => {
    const m = S.cs.maleta, k = b.dataset.css;
    if (m.sueltas.includes(k)) m.sueltas = m.sueltas.filter((x) => x !== k);
    else { if (espacioUsado(m) + 1 > cap()) return toast('Ya no cabe en tu maleta', 'warn'); m.sueltas.push(k); }
    save(); keep();
  });
}

// --- el viaje ---
function entrarShow(reanudar = null) {
  const i = csInfo(); if (!i || modo === 'show' || (S.csStock && !reanudar)) return;
  if (player.carrying) { if (player.carrying.count > 0) S.floorBoxes.push(player.carrying); player.carrying = null; setHeld(null); }
  // la tienda cierra hoy: se van los clientes que hubiera
  for (const c of [...customers]) { if (c.table) standUp(c); scene.remove(c.p.group); } customers.length = 0; queue = []; day.spawnTimer = 9999;
  // sacar de la tienda lo que va en la maleta (si se retoma, ya estaba afuera)
  const m = reanudar ? { cajas: {}, sobres: {}, sueltas: [], gradeadas: [] } : S.cs.maleta, stock = reanudar ? S.csStock : { sobres: {}, sueltas: [], gradeadas: [] };
  for (const [k, n] of Object.entries(m.cajas)) for (let j = 0; j < n; j++) {
    const bi = S.floorBoxes.findIndex((b) => b.type === k && !b.llegando); if (bi < 0) break;
    const [b] = S.floorBoxes.splice(bi, 1); stock.sobres[k] = (stock.sobres[k] || 0) + b.count;
  }
  for (const [k, n] of Object.entries(m.sobres || {})) {
    let r = n;
    S.shelves.forEach((sh, i2) => { if (r > 0 && sh.type === k && sh.count > 0) { const q = Math.min(r, sh.count); sh.count -= q; r -= q; stock.sobres[k] = (stock.sobres[k] || 0) + q; if (shelves[i2]) refreshShelf(i2); } });
  }
  for (const k of m.sueltas) if (S.binder[k]) { S.binder[k]--; if (!S.binder[k]) delete S.binder[k]; stock.sueltas.push(k); }
  const gIdx = [...m.gradeadas].sort((a, b) => b - a);
  for (const i2 of gIdx) if (S.vitrina[i2]) stock.gradeadas.push(S.vitrina.splice(i2, 1)[0]);
  S.mazo = (S.mazo || []).filter((k) => S.binder[k]);
  refreshFloorBoxes(); refreshVitrina(); S.csStock = stock;
  // armar el salón
  const locales = (i.vendedores || []).map(([nombre, lema, color]) => ({ nombre, lema, color }));
  const vend = reanudar ? reanudar.vend : [...locales, ...VENDEDORES.filter((v) => !locales.some((l) => l.nombre === v.nombre)).sort(() => rng() - 0.5)].slice(0, 8).sort(() => rng() - 0.5);
  show.hall = buildShowHall(i, S.shopName, vend); show.info = i; show.t = reanudar ? reanudar.t : 0; show.stock = stock;
  show.ventas = reanudar ? reanudar.ventas : []; show.compras = reanudar ? reanudar.compras : []; show.fin = false;
  show.repAntes = reanudar ? reanudar.repAntes : S.rep || 0; show.spawnT = 0; show.gente = []; show.slots = [null, null, null];
  show.vend = show.hall.puestos.map((p, idx) => {
    const v = vend[idx % vend.length], per = makePerson(rng, idx % 3 === 1 ? 'collector' : 'normal');
    per.group.position.copy(p.back); per.group.rotation.y = p.facing === 1 ? 0 : Math.PI; show.hall.scene.add(per.group);
    const items = reanudar ? (v.items || []) : [];
    for (let j = 0; j < (reanudar ? 0 : 3); j++) {
      const r = rng(), rar = r < 0.05 ? 'mitica' : r < 0.25 ? 'dia_de_muertos' : r < 0.5 ? 'arte_especial' : r < 0.75 ? 'despertar' : 'rara';
      const id = rollOfRarity(rar, rng), grad = rng() < 0.4 ? Math.max(6, rollGrade10(rng)) : 0;
      const valor = grad ? gradeValue(id, grad) : Math.max(0.1, Math.round(cardInfo(id).value * tendCarta(id, S.day) * 10) / 10);
      items.push({ id, grade: grad, valor, ...nuevoPuestoPrecio(valor, rng), vendido: false, enojado: false });
    }
    return { ...v, p: per, items, bubbleT: 3 + rng() * 8 };
  });
  modo = 'show'; closePhone(); joyReset(); document.getElementById('toasts').innerHTML = '';
  player.pos.set(0, 0, -6.6); player.yaw = Math.PI; player.pitch = -0.12;
  musicaShow(i.musica);
  if (reanudar) { toast(`🎪 Regresaste ${alS(i)} ${i.nombre} justo donde ibas. Tu stand y tus compras siguen igual.`, 'gold', 6000); save(); return; }
  toast(`🎪 ${i.saludo || '¡Llegaste!'} Estás en ${elS(i)} ${i.nombre}. Atiende a los que lleguen a tu stand y date una vuelta por los otros puestos.`, 'gold', 6000);
  sfx('level'); track('cs_entrar', { show: S.cs.id, espacio: espacioUsado(m) }); save();
}
const MY_SLOTS = [-0.9, 0, 0.9];
const aislePoint = () => new THREE.Vector3((rng() - 0.5) * 26, 0, -3.6 + rng() * 4.6 + (rng() < 0.3 ? 6 : 0));
function hayStock() { const st = show.stock; return Object.values(st.sobres).some((n) => n > 0) || st.sueltas.length || st.gradeadas.length; }
function spawnVisitante() {
  const kinds = ['normal', 'normal', 'collector', 'player', 'kid'];
  const kn = kinds[Math.floor(rng() * kinds.length)], p = makePerson(rng, kn); p.kindName = kn;
  p.group.position.set((rng() - 0.5) * 4, 0, 8.2); show.hall.scene.add(p.group);
  show.gente.push({ p, kind: p.kindName, state: 'wander', path: [aislePoint()], speed: 1.3 + rng() * 0.5, walkT: rng() * 9, timer: 0, visitas: 0 });
}
function pickWant(v) {
  const st = show.stock, d = show.info.demanda, ops = [];
  for (const [k, n] of Object.entries(st.sobres)) if (n > 0) ops.push(['sobres', d.sobres, k]);
  if (st.sueltas.length) ops.push(['suelta', d.sueltas * 1.2]);
  if (st.gradeadas.length) ops.push(['gradeada', d.gradeadas * (v.kind === 'collector' ? 2.5 : 1.1)]);
  if (!ops.length) return null;
  let tot = ops.reduce((a, o) => a + o[1], 0), r = rng() * tot, o = ops[0];
  for (const x of ops) { r -= x[1]; if (r <= 0) { o = x; break; } }
  if (o[0] === 'sobres') { const n = Math.min(st.sobres[o[2]], 1 + Math.floor(rng() * 4)); return { tipo: 'sobres', pack: o[2], n, valor: valorSobre(o[2]) * n, dem: d.sobres, nombre: `${n} sobre${n > 1 ? 's' : ''} ${PACKS[o[2]].short}` }; }
  if (o[0] === 'suelta') { const k = st.sueltas.sort((a, b) => singleValue(b) * demSuelta(b) - singleValue(a) * demSuelta(a))[Math.floor(rng() * Math.min(4, st.sueltas.length))]; return { tipo: 'suelta', id: k, valor: singleValue(k), dem: demSuelta(k), nombre: cardInfo(k).name }; }
  const g = st.gradeadas[Math.floor(rng() * st.gradeadas.length)];
  return { tipo: 'gradeada', g, valor: g.value, dem: d.gradeadas, nombre: `${cardInfo(g.id).name} ${g.grade}/10` };
}
function updateShow(dt) {
  if (show.fin) return;
  show.t += dt;
  const objetivo = Math.round(14 * show.info.gente);
  const abierto = show.t < DURACION;
  show.spawnT -= dt;
  if (abierto && show.spawnT <= 0 && show.gente.length < objetivo) { spawnVisitante(); show.spawnT = 0.8 + rng() * 1.2; }
  if (!abierto && !show.cerrado) { show.cerrado = true; toast('🔔 El Card Show está cerrando. Atiende a los últimos.', 'gold', 4000); for (const v of show.gente) if (v.state === 'wander' || v.state === 'mira') salirVisitante(v); }
  for (let i = show.gente.length - 1; i >= 0; i--) {
    const v = show.gente[i], g = v.p.group; let moving = false;
    if (v.path.length) {
      const tgt = v.path[0]; tmpV.subVectors(tgt, g.position); tmpV.y = 0; const d = tmpV.length();
      if (d < 0.1) v.path.shift();
      else { moving = true; const stp = Math.min(d, v.speed * dt); tmpV.multiplyScalar(stp / d); g.position.add(tmpV); const want = Math.atan2(tmpV.x, tmpV.z); let df = want - g.rotation.y; df = Math.atan2(Math.sin(df), Math.cos(df)); g.rotation.y += df * Math.min(1, dt * 10); }
    }
    v.walkT += dt * (moving ? 9 : 0); const sw = moving ? Math.sin(v.walkT) * 0.55 : 0;
    v.p.legs[0].rotation.x = sw; v.p.legs[1].rotation.x = -sw; v.p.arms[0].rotation.x = -sw * 0.8; v.p.arms[1].rotation.x = v.p.bag.visible ? -0.3 : sw * 0.8;
    if (v.path.length) continue;
    if (v.state === 'wander') {
      const libre = show.slots.findIndex((x) => !x);
      if (abierto && libre >= 0 && hayStock() && rng() < 0.35 && v.visitas < 2) {
        show.slots[libre] = v; v.slot = libre; v.state = 'toStand'; v.visitas++;
        v.path = [new THREE.Vector3(MY_SLOTS[libre], 0, -2.8), show.hall.mio.front.clone().add(new THREE.Vector3(MY_SLOTS[libre], 0, 0))];
      } else if (rng() < 0.35) {
        const pu = show.hall.puestos[Math.floor(rng() * show.hall.puestos.length)];
        v.state = 'mira'; v.timer = 2 + rng() * 3; v.path = [pu.front.clone().add(new THREE.Vector3((rng() - 0.5) * 1.6, 0, 0))];
        if (rng() < 0.25) setBubble(v.p, fraseShow('browse', 'csBrowse'), '#ffffff');
      } else v.path = [aislePoint()];
    } else if (v.state === 'mira') {
      v.timer -= dt; if (v.timer <= 0) { setBubble(v.p, null); v.state = 'wander'; v.path = [aislePoint()]; }
    } else if (v.state === 'toStand') {
      v.want = pickWant(v);
      if (!v.want) { liberarSlot(v); v.state = 'wander'; v.path = [aislePoint()]; continue; }
      v.state = 'espera'; v.paciencia = 35; g.rotation.y = Math.PI;
      v.trato = nuevoTrato(v.want.valor, v.want.dem, rng);
      setBubble(v.p, frase('csAsk', { x: v.want.nombre }), '#fff7c2');
    } else if (v.state === 'espera') {
      if (trato && trato.v === v) continue;
      v.paciencia -= dt;
      if (v.paciencia < 12 && !v.avisado) { v.avisado = true; setBubble(v.p, frase('csWait'), '#ffe0a3'); }
      if (v.paciencia <= 0) { liberarSlot(v); setBubble(v.p, frase('csTired'), '#ffb3b3'); v.state = 'wander'; v.path = [aislePoint()]; }
    } else if (v.state === 'leave') { show.hall.scene.remove(g); show.gente.splice(i, 1); }
  }
  for (const vd of show.vend) { vd.bubbleT -= dt; if (vd.bubbleT <= 0) { vd.bubbleT = 8 + rng() * 10; setBubble(vd.p, rng() < 0.5 ? fraseShow('vendor', 'csVendor') : null, '#ffffff'); } }
  if (!abierto && !show.gente.some((v) => v.state === 'espera' || v.state === 'toStand') && !trato) {
    if (show.t > DURACION + 3 || !show.gente.length) terminarShow();
  }
}
function liberarSlot(v) { if (v.slot != null && show.slots[v.slot] === v) show.slots[v.slot] = null; v.slot = null; }
function salirVisitante(v) { liberarSlot(v); v.state = 'leave'; v.path = [new THREE.Vector3(v.p.group.position.x, 0, 5), show.hall.entrada.clone().setX((rng() - 0.5) * 3), new THREE.Vector3(0, 0, 11)]; }

// --- regateo en tu stand y compras en otros puestos ---
let trato = null;
function itemHTML(it) {
  if (it.tipo === 'sobres') return `<div class="sobre" style="background-image:url('${PACKS[it.pack].art}')">×${it.n}</div>`;
  const id = it.tipo === 'gradeada' ? it.g.id : it.id, ci = cardInfo(id), gr = it.tipo === 'gradeada' ? it.g.grade : it.grade;
  return `${gr ? `<span class="gtag">🏅 ${gr}/10</span>` : ''}${window.carta2(ci.c, { brillante: ci.brill })}`;
}
function demSuelta(id, info = show.info) { return info.demanda.sueltas * (info.fav && cardInfo(id).c.elemento === info.fav ? FAV_EXTRA : 1); }
function fraseShow(local, general) { const f = show.info && show.info.frases && show.info.frases[local]; return f && rng() < 0.55 ? f[Math.floor(rng() * f.length)] : frase(general); }
function paso(v) { return v < 10 ? 0.5 : v < 50 ? 1 : v < 200 ? 5 : 10; }
const r05 = (v) => Math.max(0.5, Math.round(v * 2) / 2);
// rango que suelen pagar en este show por algo que vale "valor"
function rangoShow(valor, dem) { return [r05(valor * dem * 0.95), r05(valor * dem * 1.3)]; }
// controles de regateo: −/+, escribir el monto y botones de %
function regateoHTML(attr, precio, pcts, leyenda) {
  return `<div class="reg"><div class="tr-step"><button class="mini sec" data-${attr}="menos" aria-label="Bajar">−</button><label class="reg-in">$<input type="number" inputmode="decimal" min="0.5" step="0.5" value="${precio}" data-reg-in aria-label="Escribe el monto"></label><button class="mini sec" data-${attr}="mas" aria-label="Subir">+</button></div>
    <div class="reg-pct"><span class="muted">${leyenda}</span>${pcts.map((p) => `<button class="chip" data-${attr}="pct" data-p="${p}">${p > 0 ? '+' : ''}${p}%</button>`).join('')}</div></div>`;
}
function enlazarRegateo(attr, fijar, etiqueta) { // escribe el monto sin volver a pintar (no pierde el foco)
  const inp = $('trAcc').querySelector('[data-reg-in]'); if (!inp) return;
  inp.oninput = () => { const v = parseFloat(inp.value); if (!(v > 0) || !trato) return; const f = fijar(r05(v)); const b = $('trAcc').querySelector(etiqueta.sel); if (b) b.textContent = etiqueta.txt(f); };
  inp.onchange = () => { if (!trato || !$('trAcc').contains(inp)) return; const v = parseFloat(inp.value); if (v > 0) fijar(r05(v)); attr === 'tr' ? renderTratoVenta() : renderPuesto(); };
  inp.onkeydown = (e) => { if (e.key === 'Enter') { inp.onchange(); $('trAcc').querySelector(etiqueta.sel)?.click(); } e.stopPropagation(); };
}
function tendItem(w) { // tendencia para una suelta o gradeada
  if (w.tipo === 'suelta') return tendHTML(w.id);
  if (w.tipo === 'gradeada') return tendHTML(w.g.id);
  return '';
}
function atenderStand() {
  const esperando = show.gente.filter((v) => v.state === 'espera').sort((a, b) => a.paciencia - b.paciencia);
  if (!esperando.length) return toast('Todavía nadie se acerca a tu stand. ¡Ya vendrán!');
  const v = esperando[0], t = v.trato, w = v.want;
  trato = { v, modo: 'vender', precio: Math.round(Math.max(t.oferta, w.valor * w.dem) * 2) / 2 };
  $('trTitulo').textContent = '🙋 Un visitante quiere comprar'; $('trItem').innerHTML = itemHTML(w);
  const [lo, hi] = rangoShow(w.valor, w.dem);
  $('trInfo').innerHTML = `<b>${w.nombre}</b> ${tendItem(w)}<div class="reventa"><span>🏪 En tu tienda <b>~$${r05(w.valor)}</b></span><span>🎪 En este show suelen pagar <b>$${lo}–$${hi}</b></span></div>`;
  $('trMsg').innerHTML = `Te ofrece <b style="color:#7dff9a">$${t.oferta}</b>`;
  renderTratoVenta(); $('trato').hidden = false; joyReset(); sfx('pick');
}
function renderTratoVenta() {
  const t = trato.v.trato;
  $('trAcc').innerHTML = `<button data-tr="acepta">Aceptar $${t.oferta}</button>
    ${regateoHTML('tr', trato.precio, [5, 10, 20, 30, 50], 'Sobre su oferta:')}
    <button class="sec" data-tr="pide">Pedir $${trato.precio}</button><button class="danger" style="margin:0" data-tr="no">No vender</button>`;
  $('trAcc').querySelectorAll('[data-tr]').forEach((b) => b.onclick = () => accionVenta(b.dataset.tr, b.dataset.p));
  enlazarRegateo('tr', (v) => (trato.precio = v), { sel: '[data-tr="pide"]', txt: (v) => `Pedir $${v}` });
}
function accionVenta(a, pct) {
  if (!trato || trato.modo !== 'vender' || trato.cerrado || trato.v.state !== 'espera') return;
  const v = trato.v, t = v.trato;
  if (a === 'pct') { trato.precio = r05(t.oferta * (1 + pct / 100)); return renderTratoVenta(); }
  if (a === 'mas') { trato.precio = Math.round((trato.precio + paso(trato.precio)) * 2) / 2; return renderTratoVenta(); }
  if (a === 'menos') { trato.precio = Math.max(0.5, Math.round((trato.precio - paso(trato.precio)) * 2) / 2); return renderTratoVenta(); }
  if (a === 'no') { cerrarTrato(); setBubble(v.p, frase('csNo'), '#ffe0a3'); liberarSlot(v); v.state = 'wander'; v.path = [aislePoint()]; return; }
  if (a === 'acepta') return venderA(v, t.oferta);
  const r = contraoferta(t, trato.precio, rng);
  if (r.acepta) return venderA(v, trato.precio);
  if (r.seVa) { trato.cerrado = true; $('trAcc').innerHTML = ''; $('trMsg').innerHTML = `<span style="color:#ff8a8a">"${frase('csNo')}"</span> · se fue`; sfx('warn'); setBubble(v.p, frase('csNo'), '#ffb3b3'); liberarSlot(v); v.state = 'wander'; v.path = [aislePoint()]; S.rep = Math.max(0, (S.rep || 0) - 1); return setTimeout(cerrarTrato, 1300); }
  $('trMsg').innerHTML = `"Mmm… te doy <b style="color:#7dff9a">$${r.nuevaOferta}</b>" <span class="muted">(le quedan ${t.paciencia - t.rondas} intento(s))</span>`;
  sfx('flip'); renderTratoVenta();
}
function venderA(v, precio) {
  if (!trato || trato.cerrado) return; trato.cerrado = true;
  const w = v.want, st = show.stock;
  if (w.tipo === 'sobres') st.sobres[w.pack] -= w.n;
  else if (w.tipo === 'suelta') st.sueltas.splice(st.sueltas.indexOf(w.id), 1);
  else st.gradeadas.splice(st.gradeadas.indexOf(w.g), 1);
  S.money = Math.round((S.money + precio) * 100) / 100; floatMoney(`+$${precio}`); sfx('cash');
  // reputación: +2 trato justo, +1 si exprimiste o diste barato, 0 si malbarataste
  const ref = w.valor * w.dem, puntos = precio < w.valor * 0.8 ? 0 : precio >= w.valor && precio <= ref * 1.15 ? 2 : 1; S.rep = Math.round(((S.rep || 0) + puntos * Math.min(1, w.valor / 5)) * 10) / 10; // tratos chicos dan menos reputación
  show.ventas.push({ nombre: w.nombre, precio, valor: w.valor }); addXP(w.tipo === 'gradeada' ? 15 : 6);
  setBubble(v.p, frase('csDeal'), '#d6ffd6'); v.p.bag.visible = true; liberarSlot(v); v.state = 'wander'; v.path = [aislePoint()]; v.visitas = 9;
  $('trMsg').innerHTML = `<span style="color:#7dff9a">¡Vendido en $${precio}!</span>${precio > w.valor ? ` <span class="muted">(+$${Math.round((precio - w.valor) * 2) / 2} sobre su valor en tienda)</span>` : ''}`;
  $('trAcc').innerHTML = ''; S.csStock = st; save(); track('cs_venta', { tipo: w.tipo, precio, valor: w.valor });
  setTimeout(cerrarTrato, 1100);
}
function cerrarTrato() { trato = null; $('trato').hidden = true; }
document.getElementById('trCerrar').onclick = () => { if (trato && trato.modo === 'vender') { /* el visitante sigue esperando */ } cerrarTrato(); };
function abrirPuesto(idx) {
  const vd = show.vend[idx]; trato = { modo: 'comprar', vd, sel: vd.items.findIndex((x) => !x.vendido) };
  $('trTitulo').textContent = `🛒 ${vd.nombre}`; renderPuesto(); $('trato').hidden = false; joyReset(); sfx('pick');
}
function renderPuesto() {
  const vd = trato.vd, it = vd.items[trato.sel];
  if (!it) { $('trItem').innerHTML = ''; $('trInfo').innerHTML = '<b>¡Ya le compraste todo!</b>'; $('trMsg').innerHTML = '"Gracias, vuelve pronto"'; $('trAcc').innerHTML = ''; return; }
  const yaEsTuya = it.vendido;
  trato.oferta = trato.oferta ?? it.pide;
  $('trItem').innerHTML = itemHTML(it.grade ? { tipo: 'gradeada', g: { id: it.id, grade: it.grade } } : { tipo: 'suelta', id: it.id, grade: 0 });
  $('trInfo').innerHTML = `<div class="tr-lista">${vd.items.map((x, i) => `<button class="${i === trato.sel ? 'on' : ''}" data-pi="${i}" ${x.vendido ? 'disabled' : ''}><span>${cardInfo(x.id).name}${x.grade ? ` · 🏅${x.grade}/10` : ''}${cuantasTengo(x.id) ? '<i class="tienes si">LA TIENES</i>' : '<i class="tienes no">TE FALTA</i>'}</span><b>${x.vendido ? 'Vendida' : '$' + x.pide}</b></button>`).join('')}</div>${(() => { const dem = it.grade ? show.info.demanda.gradeadas : demSuelta(it.id), [lo, hi] = rangoShow(it.valor, dem), tienda = it.grade ? it.valor : singleValue(it.id);
    const ten = cuantasTengo(it.id);
    return `<div class="reventa"><span>${ten ? `✅ Ya la tienes (${ten})` : '<span class="falta">⭐ ¡Te falta para tu álbum!</span>'}</span><span>📊 Vale <b>$${r05(it.valor)}</b> ${tendHTML(it.id)}</span><span>Si la revendes: 🏪 en tu tienda <b>~$${r05(tienda)}</b> · 🎪 aquí <b>$${lo}–$${hi}</b></span></div>`; })()}${it.grade && S.vitrina.length + show.stock.gradeadas.length >= 6 ? '<span class="muted">⚠️ Tu vitrina está llena: vende alguna gradeada antes de comprar otra.</span>' : ''}`;
  $('trMsg').innerHTML = it.enojado ? `"Ya no te rebajo nada. Si la quieres, son <b>$${it.pide}</b>."` : (trato.msg || `"Esa te la dejo en <b>$${it.pide}</b>"`) + (it.intentos === 2 ? '<br><span style="color:#ffb3b3;font-size:12px">⚠️ Último intento de regateo: si vuelves a ofrecer menos, ya no te rebaja.</span>' : '');
  if (yaEsTuya) $('trMsg').innerHTML = trato.msg || '✅ Ya es tuya. Elige otra carta de la lista.';
  $('trAcc').innerHTML = yaEsTuya ? '' : it.enojado ? `<button data-pc="compra">Comprar $${it.pide}</button>` : `<button data-pc="compra">Comprar $${it.pide}</button>${regateoHTML('pc', trato.oferta, [-5, -10, -15, -20, -30], 'Menos de lo que pide:')}<button class="sec" data-pc="ofrece">Ofrecer $${trato.oferta}</button>`;
  $('trInfo').querySelectorAll('[data-pi]').forEach((b) => b.onclick = () => { trato.sel = +b.dataset.pi; trato.oferta = null; trato.msg = null; renderPuesto(); });
  $('trAcc').querySelectorAll('[data-pc]').forEach((b) => b.onclick = () => accionCompra(b.dataset.pc, b.dataset.p));
  enlazarRegateo('pc', (v) => (trato.oferta = Math.min(it.pide, v)), { sel: '[data-pc="ofrece"]', txt: (v) => `Ofrecer $${v}` });
}
function accionCompra(a, pct) {
  if (!trato || trato.modo !== 'comprar') return;
  const vd = trato.vd, it = vd.items[trato.sel];
  if (!it || it.vendido || (it.enojado && a !== 'compra')) return;
  if (a === 'pct') { trato.oferta = Math.min(it.pide, r05(it.pide * (1 + pct / 100))); return renderPuesto(); }
  if (a === 'mas') { trato.oferta = Math.min(it.pide, Math.round((trato.oferta + paso(trato.oferta)) * 2) / 2); return renderPuesto(); }
  if (a === 'menos') { trato.oferta = Math.max(0.5, Math.round((trato.oferta - paso(trato.oferta)) * 2) / 2); return renderPuesto(); }
  const precio = a === 'compra' ? it.pide : trato.oferta;
  if (a === 'ofrece' && precio < it.minimo) {
    it.intentos++;
    if (it.intentos >= 3) { it.enojado = true; trato.msg = null; sfx('warn'); return renderPuesto(); }
    it.pide = Math.max(it.minimo, Math.round((it.pide - (it.pide - precio) * (0.3 + rng() * 0.3)) * 2) / 2);
    trato.msg = `"No, no… lo menos que te la dejo es <b>$${it.pide}</b>"`; trato.oferta = Math.min(trato.oferta, it.pide); sfx('flip'); return renderPuesto();
  }
  if (S.money < precio) return toast('No te alcanza', 'warn');
  if (it.grade && S.vitrina.length + show.stock.gradeadas.length >= 6) return toast('Tu vitrina ya está llena (6). Vende alguna gradeada primero.', 'warn');
  S.money = Math.round((S.money - precio) * 100) / 100; it.vendido = true; sfx('cash');
  // lo comprado va a tu bolsa (regresa a la tienda), no a tu stand: no se revende en el mismo show
  // lo que compras queda en tu stand: lo puedes revender aquí mismo (si regateas bien) o llevarlo a tu tienda
  if (it.grade) show.stock.gradeadas.push({ id: it.id, grade: it.grade, value: it.valor, comprada: true });
  else show.stock.sueltas.push(it.id);
  show.compras.push({ nombre: cardInfo(it.id).name + (it.grade ? ` ${it.grade}/10` : ''), precio, valor: it.valor });
  track('cs_compra', { precio, valor: it.valor }); S.csStock = show.stock; save();
  trato.msg = `<span style="color:#7dff9a">¡Es tuya por $${precio}!</span>${precio < it.valor ? ' Buen negocio 👌' : ''}`;
  trato.oferta = null; renderPuesto(); trato.msg = null; // se queda en la carta comprada: no salta sola a la siguiente
}

// --- regreso ---
function regresarStock(st) {
  juntarCompras(st);
  for (const [k, n] of Object.entries(st.sobres)) { let r = n; while (r > 0) { const c = Math.min(BOX_SIZE, r); S.floorBoxes.push({ type: k, count: c }); r -= c; } }
  for (const k of st.sueltas) S.binder[k] = (S.binder[k] || 0) + 1;
  for (const g of st.gradeadas) { if (S.vitrina.length < 6) S.vitrina.push({ id: g.id, grade: g.grade, value: g.value }); else S.binder[g.id] = (S.binder[g.id] || 0) + 1; }
}
function juntarCompras(st = show.stock) {
  const c = st && st.compradas; if (!c) return;
  st.sueltas.push(...c.sueltas); st.gradeadas.push(...c.gradeadas); delete st.compradas;
}
function terminarShow() {
  if (show.fin) return; show.fin = true; S.csEnCurso = null; musicaShow(null); S.csUltimo = show.info.id; cerrarTrato(); juntarCompras(); S.csStock = show.stock;
  const v$ = show.ventas.reduce((a, x) => a + x.precio, 0), c$ = show.compras.reduce((a, x) => a + x.precio, 0);
  const bonus = 5; S.rep = (S.rep || 0) + bonus; S.csHechos = (S.csHechos || 0) + 1;
  const ganRep = Math.floor(S.rep) - Math.floor(show.repAntes), st = show.stock;
  const quedan = Object.values(st.sobres).reduce((a, b) => a + b, 0) + st.sueltas.length + st.gradeadas.length;
  $('csResBody').innerHTML = `
    <div class="sumrow"><span>Ventas en tu stand</span><b>${show.ventas.length}</b></div>
    <div class="sumrow"><span>Dinero de ventas</span><b class="pos">+$${v$.toFixed(1)}</b></div>
    ${show.ventas.length ? `<div class="sumrow"><span>Ganaste sobre el valor de tienda</span><b class="pos">+$${(v$ - show.ventas.reduce((a, x) => a + x.valor, 0)).toFixed(1)}</b></div>` : ''}
    <div class="sumrow"><span>Compras a otros vendedores</span><b>${show.compras.length} · −$${c$.toFixed(1)}</b></div>
    <div class="sumrow"><span>Inscripción del stand</span><b class="neg">−$${show.info.cuota}</b></div>
    <div class="sumrow big"><span>Reputación ganada</span><b class="pos">+${ganRep} ⭐ (total ${Math.floor(S.rep)})</b></div>
    <div class="sumrow"><span>Regresan a tu tienda</span><b>${quedan} artículo(s)</b></div>
    <p class="muted">Tu próxima invitación llega en unos días.${S.rep >= 25 && show.repAntes < 25 ? ' <b>¡Con tu reputación ya te invitan a shows en otras ciudades!</b>' : ''}</p>`;
  $('csRes').hidden = false; joyReset(); sfx('level');
  track('cs_fin', { show: S.cs && S.cs.id, ventas: show.ventas.length, ingresos: v$, compras: c$, rep: ganRep });
}
document.getElementById('csVolver').onclick = () => {
  regresarStock(show.stock); S.csStock = null; S.cs = null; S.csProxima = S.day + 3 + Math.floor(rng() * 2);
  for (const v of show.gente) show.hall.scene.remove(v.p.group);
  show.gente = []; modo = 'tienda'; document.getElementById('csRes').hidden = true;
  player.pos.set(2.5, 0, 3); player.yaw = Math.PI; refreshFloorBoxes(); refreshVitrina();
  show.hall = null; save();
  $('nextDay').onclick();
};

// ================= mesas de juego =================
let tables = [];
function addGameTable(i) {
  if (tables[i]) return;
  const [x, z] = TABLE_POS[i], t = buildGameTable(x, z, i);
  t.group.userData.vivo = true; scene.add(t.group); world.colliders.push(t.col); world.interact.push(t.hit);
  tables[i] = { ...t, sit: [null, null], played: [null, null], timer: 0, next: 0 };
}
function freeSeat() {
  let best = null;
  tables.forEach((t, ti) => {
    if (!t) return;
    const libres = [0, 1].filter((si) => !t.sit[si]);
    if (!libres.length) return;
    const score = libres.length === 1 ? 2 : 1; // primero completa mesas con alguien esperando
    if (!best || score > best.score) best = { ti, si: libres[0], score };
  });
  return best;
}
const torneoHoy = () => S && S.torneoDia === S.day;
function sitDown(c) {
  const t = tables[c.table.ti];
  if (S.precioMesa > 5 && rng() < (S.precioMesa - 5) * 0.18) { t.sit[c.table.si] = null; c.table = null; day.stats.tooPricey++; return leave(c, frase('mesaCara', { p: S.precioMesa }), '#ffe0a3'); }
  c.seated = true; c.p.group.position.copy(t.seats[c.table.si]);
  c.p.group.rotation.y = c.table.si === 0 ? Math.PI / 2 : -Math.PI / 2;
  c.state = 'waitTable'; c.timer = 40;
  const otro = t.sit[1 - c.table.si];
  if (otro && otro.state === 'waitTable' && !otro.dueling) startGame(t);
  else setBubble(c.p, frase('mesaEspera'), '#ffffff');
}
function standUp(c) {
  if (!c.table) return;
  const t = tables[c.table.ti]; t.sit[c.table.si] = null;
  if (t.played[c.table.si]) { scene.remove(t.played[c.table.si]); t.played[c.table.si] = null; }
  c.seated = false; c.p.group.position.y = 0; c.table = null;
}
function tableTimeout(c) { standUp(c); leave(c, frase('mesaNadie'), '#ffe0a3'); }
function startGame(t) {
  t.sit.forEach((c) => { c.state = 'playing'; setBubble(c.p, null); });
  t.timer = 18 + rng() * 10; t.next = 1.2; t.turn = 0; t.mazos = [mazoRival(1, rng), mazoRival(1, rng)];
}
function placePlayed(t, si, id) {
  if (t.played[si]) scene.remove(t.played[si]);
  const m = makePlayedCard(cardInfo(id).img); m.position.copy(t.cardSlots[si]); m.rotation.z = si === 0 ? -Math.PI / 2 : Math.PI / 2;
  m.userData.vivo = true; scene.add(m); t.played[si] = m;
}
function updateTables(dt) {
  for (const t of tables) {
    if (!t || !t.sit[0] || !t.sit[1] || t.sit[0].state !== 'playing') continue;
    t.timer -= dt; t.next -= dt;
    if (t.next <= 0 && t.timer > 2) {
      const si = t.turn++ % 2, mazo = t.mazos[si], id = mazo[Math.floor(rng() * mazo.length)];
      placePlayed(t, si, id); t.next = 3 + rng() * 2;
      if (rng() < 0.7) setBubble(t.sit[si].p, frase('mesaJugada', { c: cardInfo(id).name }), '#ffffff');
      const otro = t.sit[1 - si]; if (rng() < 0.3) setTimeout(() => otro.state === 'playing' && setBubble(otro.p, null), 1200);
    }
    if (t.timer <= 0) {
      const gana = rng() < 0.5 ? 0 : 1; day.stats.partidas++;
      t.sit.forEach((c, si) => {
        setBubble(c.p, frase(si === gana ? 'mesaGane' : 'mesaPerdi'), si === gana ? '#d6ffd6' : '#ffe0a3');
        c.items.push({ mesa: true }); c.total = Math.round((c.total + S.precioMesa) * 100) / 100; c.p.bag.visible = false;
      });
      const [a, b] = t.sit; standUp(a); standUp(b);
      setTimeout(() => { if (a.state === 'playing') joinQueue(a); if (b.state === 'playing') joinQueue(b); }, 1300);
    }
  }
}

// ================= duelos =================
let duel = null;
const $d = (id) => document.getElementById(id);
function miMazo() {
  const vistos = new Set(); let m = [];
  for (const k of (S.mazo || [])) if (S.binder[k] && jugable(k) && !vistos.has(base(k))) { vistos.add(base(k)); m.push(k); }
  if (m.length < 5) m = m.concat(mazoAuto(S.binder, m)).slice(0, 5);
  return m;
}
function startDuel({ nombre, dif = 0, elemento = null, cust = null, titulo = '', fuerza = 1, practica = false, onEnd = () => {} }) {
  const mano = miMazo();
  if (mano.length < 5) { toast(`Necesitas 5 criaturas en tu álbum para jugar (tienes ${mano.length}). Abre más sobres.`, 'warn', 4000); return false; }
  duel = { mano, rivalInicial: null, rival: mazoRival(dif, rng, elemento, practica ? promedioMazo(mano) * fuerza : objetivosRival(mano, fuerza)), dif, nombre, cust, onEnd, yo: 0, el: 0, ronda: 0, fin: false };
  duel.rivalInicial = [...duel.rival];
  closePhone(); joyReset();
  $d('duRival').textContent = `${titulo ? titulo + ' · ' : ''}vs ${nombre}`; $d('duTagR').textContent = nombre;
  $d('duMine').innerHTML = ''; $d('duTheirs').innerHTML = ''; $d('duPMine').innerHTML = ''; $d('duPTheirs').innerHTML = '';
  $d('duMsg').innerHTML = 'Elige una carta de tu mano.<br><span class="muted" style="font-size:12px">Gana la ronda la de más poder (ataque + mitad de defensa). Ventaja de elemento: +25. Gana quien llegue a 3.</span>';
  renderDuel(); $d('duelo').hidden = false; $d('duSalir').hidden = false; sfx('flip');
  return true;
}
function renderDuel() {
  $d('duScore').textContent = `${duel.yo} – ${duel.el}`;
  $d('duHand').innerHTML = duel.mano.map((k) => { const i = cardInfo(k); return `<div class="du-c ${duel.usadas && duel.usadas.includes(k) ? 'usada' : ''}" data-k="${k}">${window.carta2(i.c, { brillante: i.brill })}<span class="du-pw">⚡${poder(k).total} · ${EL_NOM[i.c.elemento] || ''}</span></div>`; }).join('');
  $d('duHand').querySelectorAll('.du-c').forEach((el) => el.onclick = () => jugarCarta(el.dataset.k));
}
function jugarCarta(k) {
  if (!duel || duel.fin || duel.bloq) return;
  duel.usadas = duel.usadas || []; if (duel.usadas.includes(k)) return;
  const suya = eligeRival(duel.rival, 0, rng);
  duel.rival.splice(duel.rival.indexOf(suya), 1); duel.usadas.push(k); duel.ronda++;
  const r = ronda(k, suya), ci = cardInfo(k), si = cardInfo(suya);
  $d('duMine').innerHTML = window.carta2(ci.c, { brillante: ci.brill }); $d('duTheirs').innerHTML = window.carta2(si.c, {});
  const ptxt = (p) => `Poder ${p.base}${p.vent ? ` <i>+${p.vent} ventaja</i>` : ''} = <b>${p.total}</b>`;
  $d('duPMine').innerHTML = ptxt(r.a); $d('duPTheirs').innerHTML = ptxt(r.b);
  if (r.gana === 'yo') duel.yo++; else if (r.gana === 'rival') duel.el++;
  duel.py = (duel.py || 0) + r.a.total; duel.pe = (duel.pe || 0) + r.b.total;
  const porQue = r.desempate ? `<br><span class="muted" style="font-size:12px">Empate de poder: gana el de más ${r.desempate}</span>` : '';
  $d('duMsg').innerHTML = (r.gana === 'yo' ? '<span class="gana">¡Ganaste la ronda!</span>' : r.gana === 'rival' ? '<span class="pierde">Perdiste la ronda</span>' : 'Empate exacto') + porQue;
  sfx(r.gana === 'yo' ? 'stock' : r.gana === 'rival' ? 'warn' : 'flip');
  renderDuel(); duel.bloq = true; $d('duHand').classList.add('bloq');
  setTimeout(() => {
    if (!duel) return; duel.bloq = false; $d('duHand').classList.remove('bloq');
    if (duel.yo >= 3 || duel.el >= 3 || duel.usadas.length >= 5) {
      // si quedan iguales en rondas, gana quien sumó más poder en total
      const gane = duel.yo !== duel.el ? duel.yo > duel.el : duel.py > duel.pe;
      duel.porPoder = duel.yo === duel.el; finDuel(gane);
    }
  }, 1100);
}
function finDuel(gane, rendido = false) {
  if (!duel || duel.fin) return; duel.fin = true;
  S.duelos = S.duelos || { g: 0, p: 0 }; gane ? S.duelos.g++ : S.duelos.p++; day.stats.duelos++; if (gane) day.stats.duelosGanados++;
  track('duelo', { gane, rival: duel.nombre, titulo: $d('duRival').textContent });
  const premio = duel.onEnd(gane, rendido) || '';
  const nota = duel.porPoder && !rendido ? `<br><span class="muted" style="font-size:12px">Empataron en rondas: ${duel.py === duel.pe ? 'también en poder total, así que gana el rival' : (gane ? 'ganaste' : 'perdiste') + ' por poder total'} (${duel.py} contra ${duel.pe})</span>` : '';
  $d('duMsg').innerHTML = `${gane ? '<span class="gana" style="font-size:22px">🏆 ¡Ganaste el duelo!</span>' : `<span class="pierde" style="font-size:20px">${rendido ? 'Te rendiste' : 'Perdiste el duelo'}</span>`}${nota}<br><span style="font-size:13px">${premio}</span><br><button id="duOk">Continuar</button>`;
  $d('duSalir').hidden = true;
  $d('duHand').classList.add('bloq'); sfx(gane ? 'level' : 'warn'); save();
  $d('duOk').onclick = () => { $d('duelo').hidden = true; $d('duHand').classList.remove('bloq'); duel = null; if (!phone.hidden) renderPhone(); };
}
document.getElementById('duSalir').onclick = () => { if (duel && !duel.fin) finDuel(false, true); };
function retarJugador(ti) {
  const t = tables[ti]; if (!t) return;
  const c = t.sit.find((x) => x && x.state === 'waitTable' && !x.dueling); if (!c) return;
  c.dueling = true; setBubble(c.p, frase('mesaReto'), '#ffffff');
  const nombre = RIVALES[Math.floor(rng() * RIVALES.length)];
  const ok = startDuel({ nombre: `${nombre} (mazo de ${EL_NOM[c.elem]})`, dif: 1, elemento: c.elem, cust: c, titulo: 'Reto en la mesa', fuerza: FUERZA.reto, onEnd: (gane, rendido) => {
    c.dueling = false; let txt;
    if (rendido) { setBubble(c.p, '¿Ya te vas? Bueno…', '#ffe0a3'); standUp(c); setTimeout(() => leave(c, null), 600); return 'Sin premio por rendirte. El jugador se fue sin pagar la mesa.'; }
    if (gane) {
      const pool = [...duel.rivalInicial].sort((a, b) => poder(b).total - poder(a).total), carta = pool[Math.floor(rng() * 2)]; S.binder[carta] = (S.binder[carta] || 0) + 1; addXP(15);
      setBubble(c.p, frase('mesaPerdi'), '#ffe0a3'); txt = `${nombre} te dio una carta: <b>${cardInfo(carta).name}</b> · +15 XP`;
    } else { addXP(5); setBubble(c.p, frase('mesaGane'), '#d6ffd6'); txt = `${nombre} quiere la revancha · +5 XP`; }
    c.items.push({ mesa: true }); c.total = Math.round((c.total + S.precioMesa) * 100) / 100;
    standUp(c); setTimeout(() => joinQueue(c), 600);
    return txt + ` · Te paga $${S.precioMesa} de la mesa en la caja`;
  } });
  if (!ok) c.dueling = false;
}
function duelPractica() {
  startDuel({ nombre: RIVALES[Math.floor(rng() * RIVALES.length)], dif: 0, titulo: 'Práctica', fuerza: FUERZA.practica, practica: true, onEnd: (g, rendido) => { if (rendido) return ''; if (g) { addXP(5); return '+5 XP'; } return 'Sigue practicando: prueba otro orden de cartas'; } });
}
function organizarTorneo() {
  if (!S.mesasJuego) return toast('Necesitas al menos una mesa de juego', 'warn');
  if (torneoHoy()) return;
  if (S.money < TORNEO.cost) return toast(`Necesitas $${TORNEO.cost} para los premios`, 'warn');
  S.money -= TORNEO.cost; day.stats.mejoras += TORNEO.cost; S.torneoDia = S.day; S.torneoHecho = false; S.torneoRonda = 0;
  toast(`🏆 ¡Torneo hoy! Llegan más jugadores y cada uno paga $${TORNEO.inscripcion} de inscripción`, 'gold', 5000); sfx('level'); save(); renderPhone();
}
function jugarTorneo() {
  if (!torneoHoy() || S.torneoHecho) return;
  const r = S.torneoRonda || 0;
  S.torneoEnJuego = true; save();
  startDuel({ nombre: RIVALES[Math.floor(rng() * RIVALES.length)], dif: r, titulo: `Torneo · ${RONDAS_TORNEO[r]}`, fuerza: FUERZA.torneo[r], onEnd: (gane, rendido) => {
    S.torneoEnJuego = false;
    if (rendido) { S.torneoHecho = true; return 'Te retiraste del torneo: sin premio.'; }
    if (!gane) {
      S.torneoHecho = true; addXP(10 + r * 10);
      if (r === 2) { setTimeout(() => openPack('premium', true), 400); return 'Subcampeón: te llevas 1 sobre Premium'; }
      return `Quedaste en ${RONDAS_TORNEO[r].toLowerCase()} · +${10 + r * 10} XP`;
    }
    S.torneoRonda = r + 1;
    if (r + 1 >= 3) {
      S.torneoHecho = true; S.trofeos = (S.trofeos || 0) + 1; addXP(60);
      setTimeout(() => { openPack('premium', true); setTimeout(() => toast('🎁 Y otro sobre Premium más está en tu teléfono: app ⚔️ Juego', 'gold', 4500), 800); }, 400);
      S.sobresRegalo.premium++;
      return '¡CAMPEÓN DEL TORNEO! 🏆 Premio: 2 sobres Premium · +60 XP';
    }
    return `Pasas a ${RONDAS_TORNEO[r + 1].toLowerCase()}. Vuelve a la app ⚔️ Juego para seguir`;
  } });
}

const packMats = {};
function packMat(type) { return packMats[type] || (packMats[type] = new THREE.MeshLambertMaterial({ map: packTexture(type) })); }
function refreshShelf(i) {
  const sh = shelves[i]; if (!sh) return; const st = S.shelves[i];
  sh.slots.forEach((m, k) => { m.visible = k < st.count; if (st.type) m.material = packMat(st.type); });
  drawShelfLabel(sh, st.type ? `${PACKS[st.type].short} $${S.prices[st.type]}` : 'Vacío');
}
function refreshAllShelves() { shelves.forEach((_, i) => refreshShelf(i)); }
function refreshFloorBoxes() {
  floorBoxMeshes.forEach((m) => { scene.remove(m); world.interact.splice(world.interact.indexOf(m.userData.hit), 1); });
  floorBoxMeshes = [];
  S.floorBoxes.forEach((b, i) => {
    if (b.llegando) return;
    const m = makeBoxMesh(b.type);
    const col = i % 3, row = Math.floor(i / 3) % 3, lvl = Math.floor(i / 9);
    m.position.set(DELIVERY.x - 0.6 + col * 0.6, lvl * 0.4, DELIVERY.z - 0.5 + row * 0.5);
    const hit = new THREE.Mesh(new THREE.BoxGeometry(0.62, 1.0, 0.52), new THREE.MeshBasicMaterial({ visible: false }));
    hit.position.y = 0.45; hit.userData = { kind: 'box', index: i }; m.add(hit); m.userData.hit = hit;
    world.interact.push(hit); scene.add(m); floorBoxMeshes.push(m);
  });
}
function refreshVitrina() {
  vitSlabs.forEach((m) => scene.remove(m)); vitSlabs = [];
  S.vitrina.forEach((v, i) => {
    const c = cardInfo(v.id);
    const m = makeSlab(c.color, c.glow, c.img, v.grade);
    m.position.copy(world.vitSlots[i]); m.rotation.y = Math.PI / 2 + (world.vitRot || 0) * Math.PI / 2; scene.add(m); vitSlabs.push(m);
  });
}

// Probabilidad de que un cliente de sueltas compre la carta a ese precio (misma regla que usan los clientes)
function probVenta(it) { const v = singleValue(it.id); if (!v) return 0; return Math.max(0, Math.min(1, (1.6 - it.price / v) / 0.7)); }
function probHTML(it) {
  const p = Math.round(probVenta(it) * 100), col = p >= 70 ? '#3ddc97' : p >= 35 ? '#ffd23d' : '#ff8a8a';
  return `<div class="prob-venta"><div class="pv-barra"><i style="width:${p}%;background:${col}"></i></div><span style="color:${col}">🎯 Se vende: ${p}%</span></div>`;
}
function refreshMesa() {
  mesaCards.forEach((m) => scene.remove(m)); mesaCards = [];
  if (!mesa) return;
  S.mesa.forEach((it, i) => {
    const m = makeCardOnStand(cardInfo(it.id).img, it.price);
    m.position.copy(mesa.slots[i]); m.position.y -= 0.005; m.rotation.y = (mesa.rot || 0) * Math.PI / 2; scene.add(m); mesaCards.push(m);
  });
}

// ================= modo acomodar (mover y girar estantes) =================
const MUEBLE = {
  estante: { w: 2.74, d: 0.68, frente: 1.05, eje: 'z' },
  mesa: { w: 1.84, d: 0.84, frente: 1.0, eje: 'z' },
  vitrina: { w: 0.9, d: 2.4, frente: 1.0, eje: 'x' },
};
const dirFrente = (tipo, rot) => { const th = rot * Math.PI / 2; return MUEBLE[tipo].eje === 'z' ? [Math.sin(th), Math.cos(th)] : [Math.cos(th), -Math.sin(th)]; };
function moverMueble(tipo, i, x, z, rot) {
  if (tipo === 'estante') return moveShelf(shelves[i], x, z, rot);
  const M = MUEBLE[tipo], [hw, hd] = rot % 2 ? [M.d / 2, M.w / 2] : [M.w / 2, M.d / 2], th = rot * Math.PI / 2, [fx, fz] = dirFrente(tipo, rot);
  if (tipo === 'mesa') {
    mesa.group.position.set(x, 0, z); mesa.group.rotation.y = th; mesa.group.updateMatrix(); mesa.group.updateMatrixWorld(true);
    mesa.hit.position.set(x, 0.65, z); mesa.hit.rotation.y = th; mesa.hit.updateMatrix(); mesa.hit.updateMatrixWorld(true);
    Object.assign(mesa.col, { minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd });
    mesa.front.set(x + fx * M.frente, 0, z + fz * M.frente); mesa.rot = rot;
    const ax = Math.cos(th), az = -Math.sin(th); // eje largo de la mesa
    mesa.slots.forEach((v, k) => v.set(x + (-0.65 + k * 0.26) * ax + fx * 0.05, 0.965, z + (-0.65 + k * 0.26) * az + fz * 0.05));
    refreshMesa();
  } else {
    const w = world; w.vit.position.set(x, 0, z); w.vit.rotation.y = th; w.vit.updateMatrix(); w.vit.updateMatrixWorld(true);
    w.vitHit.position.set(x, 0.7, z); w.vitHit.rotation.y = th; w.vitHit.updateMatrix(); w.vitHit.updateMatrixWorld(true);
    Object.assign(w.vitCol, { minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd });
    VIT_POINT.set(x + fx * M.frente, 0, z + fz * M.frente); w.vitRot = rot;
    const lx = Math.sin(th), lz = Math.cos(th); // eje largo de la vitrina
    w.vitSlots.forEach((v, k) => v.set(x + (-0.95 + k * 0.38) * lx, 0.95, z + (-0.95 + k * 0.38) * lz));
    refreshVitrina();
  }
}
function lugarActual(tipo, i) {
  if (tipo === 'estante') { const g = shelves[i].group.position; return [g.x, g.z, shelves[i].rot || 0]; }
  if (tipo === 'mesa') return [mesa.group.position.x, mesa.group.position.z, mesa.rot || 0];
  return [world.vit.position.x, world.vit.position.z, world.vitRot || 0];
}
const acomodo = { activo: false, tipo: 'estante', i: -1, x: 0, z: 0, rot: 0, orig: null, valido: { ok: false }, marca: null, zonas: null };
const choca = (a, b) => a.minX < b.maxX && a.maxX > b.minX && a.minZ < b.maxZ && a.maxZ > b.minZ;
const dentro = (a, b) => a.minX >= b.minX && a.maxX <= b.maxX && a.minZ >= b.minZ && a.maxZ <= b.maxZ;
// ¿Cabe un estante en (x, z) con giro rot? ignora = índice del estante que se está moviendo
function validarLugar(x, z, rot, ignora, tipo = 'estante') {
  const M = MUEBLE[tipo], [hw, hd] = rot % 2 ? [M.d / 2, M.w / 2] : [M.w / 2, M.d / 2], R = { minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd };
  const yo = (c) => (tipo === 'estante' ? c.estante === ignora : c.mueble === tipo);
  const sala = ['main', 'annex'].find((k) => (k === 'main' || S.ampliado) && dentro(R, CUARTOS[k]));
  if (!sala) return { ok: false, por: 'Fuera de la tienda' };
  for (const zl of ZONAS_LIBRES[sala]) if (choca(R, zl)) return { ok: false, por: `Estorba ${zl.por}` };
  const R2 = { minX: R.minX - 0.12, maxX: R.maxX + 0.12, minZ: R.minZ - 0.12, maxZ: R.maxZ + 0.12 };
  for (const c of world.colliders) if (!yo(c) && choca(R2, c)) return { ok: false, por: 'Choca con otro mueble' };
  const [dx, dz] = dirFrente(tipo, rot), fx = x + dx * M.frente, fz = z + dz * M.frente, F = { minX: fx - 0.3, maxX: fx + 0.3, minZ: fz - 0.3, maxZ: fz + 0.3 };
  if (!dentro(F, CUARTOS[sala])) return { ok: false, por: 'El frente da a la pared' };
  for (const c of world.colliders) if (!yo(c) && choca(F, c)) return { ok: false, por: 'El frente queda tapado' };
  const P = { minX: player.pos.x - 0.3, maxX: player.pos.x + 0.3, minZ: player.pos.z - 0.3, maxZ: player.pos.z + 0.3 };
  if (choca(R, P)) return { ok: false, por: 'Hazte para atrás' };
  return { ok: true, sala };
}
// Primer lugar libre del local (para un estante recién comprado)
function buscarLugar(i) {
  for (const rot of [0, 2, 1, 3]) for (let z = -4.5; z <= 2.5; z += 0.5) for (let x = -6.4; x <= 6.4; x += 0.5) {
    if (validarLugar(x, z, rot, i).ok) return [x, z, rot];
  }
  return null;
}
function zonasVisibles(v) {
  if (!acomodo.zonas) {
    acomodo.zonas = new THREE.Group(); acomodo.zonas.userData.vivo = true;
    const m = new THREE.MeshBasicMaterial({ color: '#ff4d6d', transparent: true, opacity: 0.28, depthWrite: false });
    for (const k of ['main', 'annex']) for (const zl of ZONAS_LIBRES[k]) {
      const p = new THREE.Mesh(new THREE.PlaneGeometry(zl.maxX - zl.minX, zl.maxZ - zl.minZ), m); p.rotation.x = -Math.PI / 2;
      p.position.set((zl.minX + zl.maxX) / 2, 0.02, (zl.minZ + zl.maxZ) / 2); p.userData.sala = k; acomodo.zonas.add(p);
    }
    acomodo.marca = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#4dff88', transparent: true, opacity: 0.4, depthWrite: false }));
    acomodo.marca.rotation.x = -Math.PI / 2; acomodo.marca.userData.vivo = true; scene.add(acomodo.marca); scene.add(acomodo.zonas);
  }
  acomodo.zonas.children.forEach((p) => { p.visible = v && (p.userData.sala === 'main' || S.ampliado); });
  acomodo.zonas.visible = v; acomodo.marca.visible = false;
}
function barraAcomodo() {
  const bar = $('acoBar'); bar.hidden = !acomodo.activo;
  $('acoTxt').innerHTML = acomodo.i < 0 ? '🛠️ <b>Acomodar</b> · mira un estante, la mesa de sueltas o la vitrina y toca ✋' : `Caminando lo llevas · ${acomodo.valido.ok ? '<b style="color:#7dff9a">cabe aquí</b>' : `<b style="color:#ff8a8a">${acomodo.valido.por}</b>`}`;
  $('acoGirar').hidden = $('acoColocar').hidden = $('acoCancelar').hidden = acomodo.i < 0; $('acoSalir').hidden = acomodo.i >= 0;
  $('acoColocar').disabled = !acomodo.valido.ok;
}
function entrarAcomodo() {
  if (modo !== 'tienda') return;
  if (player.carrying) return toast('Primero deja la caja que llevas', 'warn');
  const hay = customers.some((c) => c.state !== 'leave');
  if (hay && !S.noche) return toast('Hay clientes en la tienda. Acomoda cuando esté vacía o en la noche, al cerrar el día.', 'warn', 5000);
  closePhone(); acomodo.activo = true; acomodo.i = -1; zonasVisibles(true); barraAcomodo();
  toast('🛠️ Las zonas rojas son pasillos: ahí no se pueden poner muebles', '', 4000);
}
function accionAcomodo(t) {
  if (acomodo.i >= 0) return colocarAcomodo();
  const tipo = !t ? null : t.kind === 'shelf' ? 'estante' : t.kind === 'mesa' ? 'mesa' : t.kind === 'vitrina' ? 'vitrina' : null;
  if (!tipo || (tipo === 'estante' && !shelves[t.idx])) return toast('Mira un estante, la mesa de sueltas o la vitrina y toca ✋ para moverlo');
  acomodo.tipo = tipo; acomodo.i = tipo === 'estante' ? t.idx : 0; acomodo.orig = lugarActual(tipo, acomodo.i); acomodo.rot = acomodo.orig[2]; acomodo.x = NaN;
  sfx('pick'); barraAcomodo();
}
function updateAcomodo() {
  if (acomodo.i < 0) { barraAcomodo(); return; }
  const tp = acomodo.tipo, fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  const x = Math.round((player.pos.x + fwd.x * 2.4) * 4) / 4, z = Math.round((player.pos.z + fwd.z * 2.4) * 4) / 4;
  if (x !== acomodo.x || z !== acomodo.z) {
    acomodo.x = x; acomodo.z = z; moverMueble(tp, acomodo.i, x, z, acomodo.rot);
    const col = tp === 'estante' ? shelves[acomodo.i].col : tp === 'mesa' ? mesa.col : world.vitCol;
    col.minX = col.maxX = 999; // mientras lo cargas no estorba
    acomodo.valido = validarLugar(x, z, acomodo.rot, acomodo.i, tp);
    const M = MUEBLE[tp], [w, d] = acomodo.rot % 2 ? [M.d, M.w] : [M.w, M.d];
    acomodo.marca.scale.set(w, d, 1); acomodo.marca.position.set(x, 0.03, z); acomodo.marca.visible = true;
    acomodo.marca.material.color.set(acomodo.valido.ok ? '#4dff88' : '#ff4d6d');
  }
  barraAcomodo();
}
function girarAcomodo() { if (acomodo.i < 0) return; acomodo.rot = (acomodo.rot + 1) % 4; acomodo.x = NaN; sfx('flip'); }
function colocarAcomodo() {
  if (acomodo.i < 0) return;
  if (!acomodo.valido.ok) { toast(`No cabe ahí: ${acomodo.valido.por}`, 'warn'); sfx('warn'); return; }
  moverMueble(acomodo.tipo, acomodo.i, acomodo.x, acomodo.z, acomodo.rot);
  if (acomodo.tipo === 'estante') { S.shelfPos = S.shelfPos || {}; S.shelfPos[acomodo.i] = [acomodo.x, acomodo.z, acomodo.rot]; }
  else { S.mueblePos = S.mueblePos || {}; S.mueblePos[acomodo.tipo] = [acomodo.x, acomodo.z, acomodo.rot]; }
  acomodo.i = -1; acomodo.marca.visible = false; sfx('drop'); save(); barraAcomodo();
  toast(acomodo.tipo === 'estante' ? '✅ Estante acomodado' : acomodo.tipo === 'mesa' ? '✅ Mesa de sueltas acomodada' : '✅ Vitrina acomodada');
}
function cancelarAcomodo() {
  if (acomodo.i < 0) return;
  const [x, z, r] = acomodo.orig; moverMueble(acomodo.tipo, acomodo.i, x, z, r);
  acomodo.i = -1; acomodo.marca.visible = false; barraAcomodo();
}
function salirAcomodo() { cancelarAcomodo(); acomodo.activo = false; zonasVisibles(false); barraAcomodo(); }
{ const d = (id) => document.getElementById(id);
  d('acoGirar').onclick = girarAcomodo; d('acoColocar').onclick = colocarAcomodo; d('acoCancelar').onclick = cancelarAcomodo; d('acoSalir').onclick = salirAcomodo; d('acoNoche').onclick = entrarAcomodo; }

// ================= tutorial guiado =================
const TUT = [
  { text: 'Ve a la <b>zona amarilla</b> junto a la puerta y <b>agarra una caja</b>', at: () => new THREE.Vector3(DELIVERY.x, 1.3, DELIVERY.z) },
  { text: 'Lleva la caja a un <b>estante</b> y súrtelo', at: () => (shelves[0] ? shelves[0].group.position.clone().setY(2.4) : new THREE.Vector3(SHELF_POS[0][0], 2.4, SHELF_POS[0][1] + 0.3)) },
  { text: 'Espera: un <b>cliente</b> va a tomar sobres y formarse en la caja', at: () => new THREE.Vector3(QUEUE[0].x, 2.7, QUEUE[0].z) },
  { text: 'Párate <b>detrás del mostrador</b>, mira la caja registradora y <b>cóbrale</b>', at: () => new THREE.Vector3(6.2, 1.3, 1) },
  { text: 'Toca el <b>teléfono 📱</b> y abre tu primer sobre', at: null },
];
const arrow = new THREE.Group();
{
  const m = new THREE.MeshBasicMaterial({ color: '#ffd23d' });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(0.22, 0.45, 4), m); cone.rotation.x = Math.PI;
  const stem = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35, 0.1), m); stem.position.y = 0.38;
  arrow.add(cone, stem); arrow.visible = false; scene.add(arrow);
}
function tutAdvance(step) {
  if (!S || S.tutorial !== step) return;
  S.tutorial++; sfx('stock'); track('tutorial_paso', { paso: S.tutorial });
  if (S.tutorial === 2) day.spawnTimer = Math.min(day.spawnTimer, 1);
  if (S.tutorial >= TUT.length) toast('🎉 ¡Ya sabes lo básico! Mantén los estantes llenos y no dejes esperando a nadie.', 'gold', 5000);
  save();
}
function updateTutorial(now) {
  const el = document.getElementById('tut');
  const step = S.tutorial < TUT.length ? TUT[S.tutorial] : null;
  if (!step) { el.hidden = true; arrow.visible = false; document.getElementById('phoneBtn').classList.remove('pulse'); return; }
  el.hidden = false; el.innerHTML = `<span class="tstep">Paso ${S.tutorial + 1}/${TUT.length}</span> ${step.text}`;
  document.getElementById('phoneBtn').classList.toggle('pulse', S.tutorial === 4);
  if (step.at) { arrow.visible = true; arrow.position.copy(step.at()); arrow.position.y += Math.sin(now / 250) * 0.12; arrow.rotation.y = now / 600; }
  else arrow.visible = false;
}

// ================= jugador =================
const player = { pos: new THREE.Vector3(2.5, 0, 3), yaw: Math.PI, pitch: -0.08, carrying: null };
const PR = 0.3;
const heldBox = new THREE.Group(); camera.add(heldBox); scene.add(camera);
function setHeld(type) {
  cajaManoKey = ''; heldBox.clear();
  if (type) { const m = makeBoxMesh(type); m.position.set(0.05, -0.55, -0.75); m.rotation.y = 0.1; heldBox.add(m); }
}
function collide(x, z) {
  if (modo === 'show') {
    const b = show.hall.bounds; if (x < b.minX + PR || x > b.maxX - PR || z < b.minZ + PR || z > b.maxZ - PR) return true;
    for (const c of show.hall.colliders) if (x > c.minX - PR && x < c.maxX + PR && z > c.minZ - PR && z < c.maxZ + PR) return true;
    return false;
  }
  const enX = x > -6.95 + PR && x < 6.95 - PR;
  const main = enX && z > -4.95 + PR && z <= 6 && (z < 4.95 - PR || (x > -0.95 + PR && x < 0.95 - PR));
  const sala = S.ampliado && enX && z > -10.95 + PR && z < -5.25 - PR;
  const paso = S.ampliado && x > 4.8 + PR && x < 6.8 - PR && z > -5.7 && z < -4.3;
  if (!main && !sala && !paso) return true;
  for (const c of world.colliders) if (x > c.minX - PR && x < c.maxX + PR && z > c.minZ - PR && z < c.maxZ + PR) return true;
  return false;
}

// ================= input =================
const input = { f: 0, r: 0, keys: {}, lookDX: 0, lookDY: 0 };
addEventListener('keydown', (e) => {
  input.keys[e.code] = true;
  if ((e.code === 'KeyE' || e.code === 'Space') && (!e.repeat || acomodando())) doAction();
  if (acomodo.activo && e.code === 'KeyR') girarAcomodo();
  if (acomodo.activo && e.code === 'Escape') { acomodo.i >= 0 ? cancelarAcomodo() : salirAcomodo(); }
  if (e.code === 'KeyQ' || e.code === 'Tab') { e.preventDefault(); togglePhone(); }
});
addEventListener('keyup', (e) => { input.keys[e.code] = false; });
addEventListener('blur', () => { input.keys = {}; joyReset(); });
const canvas = renderer.domElement;
let mouseDrag = null;
canvas.addEventListener('pointerdown', (e) => {
  if (e.pointerType !== 'mouse' || !started || uiOpen()) return;
  mouseDrag = { id: e.pointerId, x: e.clientX, y: e.clientY }; canvas.setPointerCapture?.(e.pointerId);
  document.body.classList.add('dragging'); window.focus();
});
canvas.addEventListener('pointermove', (e) => {
  if (!mouseDrag || e.pointerId !== mouseDrag.id) return;
  input.lookDX += (e.clientX - mouseDrag.x) * 1.6; input.lookDY += (e.clientY - mouseDrag.y) * 1.6;
  mouseDrag.x = e.clientX; mouseDrag.y = e.clientY;
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) canvas.addEventListener(ev, () => { mouseDrag = null; document.body.classList.remove('dragging'); });

// joystick + mirar con el dedo
const joy = document.getElementById('joy'), knob = document.getElementById('knob');
let joyId = null, joyCx = 0, joyCy = 0, lookId = null, lookX = 0, lookY = 0;
function joyReset() { joyId = null; input.f = 0; input.r = 0; knob.style.transform = 'translate(-50%,-50%)'; }
joy.addEventListener('pointerdown', (e) => {
  joyId = e.pointerId; joy.setPointerCapture(e.pointerId);
  const r = joy.getBoundingClientRect(); joyCx = r.left + r.width / 2; joyCy = r.top + r.height / 2; joyMove(e);
});
function joyMove(e) {
  if (e.pointerId !== joyId) return;
  let dx = e.clientX - joyCx, dy = e.clientY - joyCy; const max = 50, d = Math.hypot(dx, dy);
  if (d > max) { dx *= max / d; dy *= max / d; }
  knob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
  input.r = dx / max; input.f = -dy / max;
}
joy.addEventListener('pointermove', joyMove);
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) joy.addEventListener(ev, (e) => { if (e.pointerId === joyId) joyReset(); });
const lookZone = document.getElementById('look');
lookZone.addEventListener('pointerdown', (e) => { lookId = e.pointerId; lookX = e.clientX; lookY = e.clientY; lookZone.setPointerCapture(e.pointerId); });
lookZone.addEventListener('pointermove', (e) => {
  if (e.pointerId !== lookId) return;
  input.lookDX += (e.clientX - lookX) * 2.2; input.lookDY += (e.clientY - lookY) * 2.2; lookX = e.clientX; lookY = e.clientY;
});
for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) lookZone.addEventListener(ev, (e) => { if (e.pointerId === lookId) lookId = null; });
let repetir = null;
const acomodando = () => player.carrying && player.carrying.count > 0 && target && target.kind === 'shelf' && !uiOpen();
const pararRepetir = () => { clearTimeout(repetir); clearInterval(repetir); repetir = null; };
document.getElementById('actBtn').addEventListener('pointerdown', (e) => {
  e.preventDefault(); doAction(); pararRepetir();
  repetir = setTimeout(() => { repetir = setInterval(() => { if (acomodando()) doAction(); else pararRepetir(); }, 95); }, 330);
});
for (const ev of ['pointerup', 'pointercancel', 'pointerleave']) document.getElementById('actBtn').addEventListener(ev, pararRepetir);
document.getElementById('phoneBtn').addEventListener('click', () => togglePhone());

// ================= interacción =================
const ray = new THREE.Raycaster(); ray.far = 3.2;
let target = null;
function findTarget() {
  ray.setFromCamera({ x: 0, y: 0 }, camera);
  const lista = modo === 'show' ? show.hall.interact : world.interact;
  const hits = ray.intersectObjects(lista, false);
  if (hits.length) return hits[0].object.userData;
  const fwd = new THREE.Vector3(); camera.getWorldDirection(fwd); fwd.y = 0; fwd.normalize();
  let best = null, bestScore = 1e9; const wp = new THREE.Vector3();
  for (const m of lista) {
    m.getWorldPosition(wp); const dx = wp.x - player.pos.x, dz = wp.z - player.pos.z, d = Math.hypot(dx, dz);
    const reach = m.userData.kind === 'box' ? 1.7 : 1.9;
    if (d > reach + (m.userData.kind === 'shelf' ? 0.6 : 0)) continue;
    const cos = d < 0.01 ? 1 : (dx * fwd.x + dz * fwd.z) / d;
    if (cos < 0.5) continue;
    const score = d - cos; if (score < bestScore) { bestScore = score; best = m.userData; }
  }
  return best;
}
function actionLabel(t) {
  if (acomodo.activo) return acomodo.i >= 0 ? (acomodo.valido.ok ? '✔ Colocar aquí' : '🚫 ' + acomodo.valido.por) : !t ? null : t.kind === 'shelf' ? 'Mover este estante' : t.kind === 'mesa' ? 'Mover la mesa de sueltas' : t.kind === 'vitrina' ? 'Mover la vitrina' : null;
  if (player.carrying) {
    const b = player.carrying;
    if (t && t.kind === 'register' && queue.length && queue[0].state === 'queue') return `Cobrar $${queue[0].total}`;
    if (b.count === 0) return t && t.kind === 'basura' ? '♻️ Tirar caja vacía' : '🗑️ Caja vacía: al contenedor verde';
    if (t && t.kind === 'shelf') { const st = S.shelves[t.idx]; return st.count >= 16 ? 'Estante lleno' : puedeAcomodar(t.idx, b) ? `Acomodar sobre (${b.count}) · mantén para llenar` : 'Ese estante tiene otro producto'; }
    return 'Soltar caja';
  }
  if (!t) return null;
  if (t.kind === 'box') { const b = S.floorBoxes[t.index]; return b ? `Cargar caja ${PACKS[b.type].short} (${b.count})` : null; }
  if (t.kind === 'register') return queue.length && queue[0].state === 'queue' ? `Cobrar $${queue[0].total}` : 'Caja (nadie en fila)';
  if (t.kind === 'basura') return 'Contenedor de reciclaje ♻️';
  if (t.kind === 'letrero') return S.noche ? '☀️ Voltear letrero: ABRIR la tienda' : day.open ? `Letrero ABIERTO · ${customers.length}/${maxClientes()} clientes` : 'Letrero: CERRADO';
  if (t.kind === 'vitrina') return 'Ver vitrina y álbum';
  if (t.kind === 'mesa') return `Mesa de sueltas (${S.mesa.length}/6)`;
  if (t.kind === 'shelf') { const st = S.shelves[t.idx]; return st.type ? `Estante: ${st.count}/16 ${PACKS[st.type].short}` : 'Estante vacío'; }
  if (t.kind === 'obra') return S.level >= AMPLIACION.level ? `Ampliar el local · $${AMPLIACION.cost}` : `Ampliación: nivel ${AMPLIACION.level}`;
  if (t.kind === 'spot') return `Comprar estante · $${EXTRA_SHELVES[t.idx]}`;
  if (t.kind === 'miStand') { const n = show.gente.filter((v) => v.state === 'espera').length; return n ? `🙋 Atender cliente (${n} esperando)` : `Tu stand · ${stockTxt()}`; }
  if (t.kind === 'puesto') return `🛒 Ver puesto: ${show.vend[t.idx].nombre}`;
  if (t.kind === 'juego') {
    const tb = tables[t.idx]; if (!tb) return null;
    if (tb.sit.some((c) => c && c.state === 'waitTable' && !c.dueling)) return '⚔️ Retar al jugador';
    if (tb.sit.some((c) => c && c.state === 'playing')) return 'Partida en curso';
    return `Mesa de juego ${t.idx + 1} · $${S.precioMesa} por partida`;
  }
  return null;
}
function doAction() {
  if (!started || uiOpen()) return;
  const t = target;
  if (acomodo.activo) return accionAcomodo(t);
  if (player.carrying) {
    if (t && t.kind === 'register' && queue.length && queue[0].state === 'queue') return checkout();
    if (player.carrying.count === 0) { if (t && t.kind === 'basura') return tirarCaja(); return avisoUnaVez('cajaVacia', '🗑️ Tira la caja vacía en el contenedor verde junto a la puerta', 3); }
    if (t && t.kind === 'shelf') return restock(t.idx);
    S.floorBoxes.push(player.carrying); player.carrying = null; setHeld(null); refreshFloorBoxes(); sfx('drop'); return;
  }
  if (!t) return;
  if (t.kind === 'box') {
    const [b] = S.floorBoxes.splice(t.index, 1); if (!b) return;
    player.carrying = b; setHeld(b.type); refreshFloorBoxes(); sfx('pick'); tutAdvance(0);
  } else if (t.kind === 'register') checkout();
  else if (t.kind === 'vitrina') openPhone('album');
  else if (t.kind === 'mesa') openPhone('mesa');
  else if (t.kind === 'shelf') toast('Carga una caja de la zona amarilla para surtir');
  else if (t.kind === 'basura') toast('♻️ Aquí van las cajas vacías');
  else if (t.kind === 'letrero') { if (S.noche) { sfx('door'); $('abrirDia').onclick(); } else toast(day.open ? `🕘 La tienda cierra sola al final del día. Caben ${maxClientes()} clientes a la vez (sube de nivel o amplía para más).` : 'Mañana se abre de nuevo'); }
  else if (t.kind === 'obra' || t.kind === 'spot') openPhone('tienda');
  else if (t.kind === 'miStand') atenderStand();
  else if (t.kind === 'puesto') abrirPuesto(t.idx);
  else if (t.kind === 'juego') { const tb = tables[t.idx]; if (tb && tb.sit.some((c) => c && c.state === 'waitTable' && !c.dueling)) retarJugador(t.idx); else openPhone('juego'); }
}
// Acomodar sobre por sobre (mantener presionado = surtir rápido)
function restock(i) {
  const st = S.shelves[i], b = player.carrying;
  if (st.type && st.type !== b.type && st.count > 0) return avisoUnaVez('otroProd', 'Ese estante tiene otro producto', 2);
  if (st.count >= 16) return avisoUnaVez('lleno', 'Estante lleno', 2);
  st.type = b.type; st.count += 1; b.count -= 1;
  refreshShelf(i); sfx('pop'); vibrar(8);
  if (b.count <= 0) { b.count = 0; sfx('stock'); toast('📦 Caja vacía: tírala en el contenedor verde ♻️'); }
  if (st.count >= 16) sfx('stock');
  tutAdvance(1); clearTimeout(restock._t); restock._t = setTimeout(save, 400);
}

// ================= clientes =================
const customers = []; let queue = [];
const tmpV = new THREE.Vector3();
function spawnCustomer() {
  const r = rng();
  const collector = S.vitrina.length > 0 && r < (S.level >= 8 ? 0.28 : 0.2);
  const singles = !collector && S.mesa.length > 0 && r < 0.45;
  const ev = EV();
  const jugador = !collector && !singles && rng() < 0.16 + (ev.jugadores || 0) + (torneoHoy() ? 0.3 : 0) + (S.mesasJuego ? 0.08 : 0);
  const kid = !collector && !singles && !jugador && rng() < (S.decor.includes('arcade') ? 0.32 : 0.22) + (ev.ninos || 0);
  const p = makePerson(rng, collector ? 'collector' : jugador ? 'player' : kid ? 'kid' : 'normal');
  p.group.position.set((rng() - 0.5) * 6, 0, 8.5);
  scene.add(p.group); if (customers.length < 3 || rng() < 0.4) sfx('door');
  const c = { p, collector, path: [STREET.clone().setX(p.group.position.x * 0.3), DOOR_IN.clone()], state: 'enter', speed: 1.6 + rng() * 0.5,
    timer: 0, total: 0, items: [], walkT: rng() * 10, patience: 45 + ambiente(S) * 1.5 + (S.decor.includes('banca') ? 15 : 0) };
  c.kid = kid; c.singles = singles; c.jugador = jugador;
  if (jugador) c.elem = ELEMENTOS[Math.floor(rng() * ELEMENTOS.length)];
  customers.push(c);
  const asiento = jugador ? freeSeat() : null;
  if (torneoHoy() && jugador) c.inscrito = true;
  if (asiento && rng() < (torneoHoy() ? 0.8 : 0.6)) {
    const t = tables[asiento.ti], seat = t.seats[asiento.si];
    t.sit[asiento.si] = c; c.table = asiento; c.annex = true; c.next = 'atTable';
    c.path.push(ANNEX_C.clone(), ANNEX_A.clone(), new THREE.Vector3(5.2, 0, -7.3), new THREE.Vector3(seat.x, 0, -7.3), seat.clone());
  } else if (jugador && S.mesa.length) { c.path.push(mesa.front.clone().add(new THREE.Vector3((rng() - 0.5) * 1.0, 0, 0))); c.next = 'atMesa'; }
  else if (collector) { c.path.push(VIT_POINT.clone()); c.next = 'atVitrina'; }
  else if (singles) { c.path.push(mesa.front.clone().add(new THREE.Vector3((rng() - 0.5) * 1.0, 0, 0))); c.next = 'atMesa'; }
  else goToShelf(c);
}
function goToShelf(c) {
  {
    const built = S.shelves.map((s, i) => i).filter((i) => shelves[i]);
    const stocked = built.filter((i) => S.shelves[i].count > 0);
    const pool = stocked.length ? stocked : built;
    const nav = TEMP && pool.filter((i) => S.shelves[i].type === TEMP.sobre);
    c.shelf = nav && nav.length && rng() < 0.45 ? nav[Math.floor(rng() * nav.length)] : pool[Math.floor(rng() * pool.length)];
    if (enSala2(shelves[c.shelf])) { c.annex = true; ANNEX_IN.forEach((v) => c.path.push(v.clone())); }
    c.path.push(shelves[c.shelf].front.clone().add(new THREE.Vector3((rng() - 0.5) * 1.2, 0, 0))); c.next = 'atShelf';
  }
}
function leave(c, msg, color) {
  if (msg) setBubble(c.p, msg, color);
  c.state = 'leave'; c.path = [...annexExit(c.p.group.position), DOOR_IN.clone(), STREET.clone().setX((rng() - 0.5) * 8), new THREE.Vector3((rng() - 0.5) * 10, 0, 13)];
  queue = queue.filter((q) => q !== c); updateQueueTargets();
}
function joinQueue(c) {
  if (queue.length >= 3 && rng() < 0.6) setTimeout(() => { if (c.state === 'queue' || c.state === 'toQueue') setBubble(c.p, frase('filaLarga'), '#ffe0a3'); }, 900);
  if (c.inscrito && !c.items.some((it) => it.insc)) { c.items.push({ insc: true }); c.total = Math.round((c.total + TORNEO.inscripcion) * 100) / 100; }
  c.state = 'toQueue'; queue.push(c); updateQueueTargets();
}
function updateQueueTargets() {
  queue.forEach((c, i) => { c.path = [...annexExit(c.p.group.position), QUEUE[Math.min(i, QUEUE.length - 1)].clone()]; if (c.state === 'queue') c.state = 'toQueue'; });
}
function decideAtShelf(c) {
  const st = S.shelves[c.shelf];
  if (!st || !st.type || st.count === 0) {
    day.stats.noStock++;
    const quiere = st && st.type ? st.type : (Object.keys(PACKS).filter(packDisponible)[Math.floor(rng() * Object.keys(PACKS).filter(packDisponible).length)] || 'origen');
    const nom = PACKS[quiere].short; (day.stats.faltaron = day.stats.faltaron || {})[quiere] = (day.stats.faltaron[quiere] || 0) + 1;
    avisoUnaVez('sinProducto_' + quiere, `😞 Un cliente buscaba sobres ${nom} y no había. ¡Surte ese estante!`, 20);
    return leave(c, rng() < 0.75 ? frase('noStockProd', { s: nom }) : frase('noStock'), '#ffb3b3');
  }
  const ratio = S.prices[st.type] / mk(st.type) / (1 + (EV().tolerancia || 0));
  const prob = ratio <= 1 ? 1 : ratio <= 1.25 ? 0.75 : ratio <= 1.5 ? 0.35 : 0.05;
  if (rng() > prob) { day.stats.tooPricey++; return leave(c, frase('tooPricey', { p: S.prices[st.type] }), '#ffe0a3'); }
  let n = 1 + Math.floor(rng() * 3) + (ratio < 0.9 ? 1 : 0) + (EV().masSobres || 0) + (c.jugador ? 1 : 0); n = Math.min(n, st.count);
  st.count -= n; refreshShelf(c.shelf);
  if (st.count === 0) avisoUnaVez('vacio' + c.shelf, `⚠️ ¡Se vació un estante de ${PACKS[st.type].short}! Súrtelo con una caja de la zona amarilla`, 12);
  c.items.push({ type: st.type, n }); c.total = Math.round(n * S.prices[st.type] * 100) / 100;
  c.p.bag.visible = true; c.p.bag.material = new THREE.MeshLambertMaterial({ color: PACKS[st.type].color });
  const poco = st.count > 0 && st.count <= 3 && rng() < 0.6;
  setBubble(c.p, poco ? frase('pocoStock', { s: PACKS[st.type].short }) : c.jugador ? frase('playerBuy', { e: c.elem }) : frase(c.kid ? 'kidBought' : ratio < 0.9 ? 'boughtCheap' : 'bought', { n }), poco ? '#ffe9b0' : '#d6ffd6');
  joinQueue(c);
}
function decideAtVitrina(c) {
  if (!S.vitrina.length) return leave(c, frase('emptyVitrina'), '#ffe0a3');
  const best = S.vitrina.reduce((a, b) => (b.value > a.value ? b : a));
  const budget = (20 + rng() * 300) * (S.level >= 8 ? 1.6 : 1);
  if (best.value > budget) return leave(c, frase('collectorNo'), '#ffe0a3');
  S.vitrina.splice(S.vitrina.indexOf(best), 1); refreshVitrina();
  c.items.push({ graded: best }); c.total = best.value; c.p.bag.visible = true;
  setBubble(c.p, frase('collectorBuy', { g: best.grade }), '#ffe6ff'); joinQueue(c);
}
function decideAtMesa(c) {
  if (c.jugador) {
    // prefiere cartas de su elemento y paga hasta 60 % más por ellas
    const suyas = S.mesa.filter((it) => cardInfo(it.id).c.elemento === c.elem && cardInfo(it.id).rarity !== 'trofeo' && it.price <= singleValue(it.id) * (1.1 + rng() * 0.5));
    if (suyas.length) {
      const it = suyas.reduce((a, b) => (cardInfo(b.id).value > cardInfo(a.id).value ? b : a));
      S.mesa.splice(S.mesa.indexOf(it), 1); refreshMesa();
      c.items.push({ single: it }); c.total = it.price; c.p.bag.visible = true;
      setBubble(c.p, frase('playerBuy', { e: c.elem }), '#d6ffd6'); return joinQueue(c);
    }
    setBubble(c.p, frase('playerNoCards', { e: c.elem }), '#ffffff');
    c.state = 'enter'; c.next = 'atShelf'; c.path = []; goToShelf(c); return;
  }
  if (!S.mesa.length) return leave(c, frase('singlesNo'), '#ffe0a3');
  const opciones = S.mesa.filter((it) => it.price <= singleValue(it.id) * (0.9 + rng() * 0.7));
  if (!opciones.length) return leave(c, frase('singlesNo'), '#ffe0a3');
  const it = opciones[Math.floor(rng() * opciones.length)];
  S.mesa.splice(S.mesa.indexOf(it), 1); refreshMesa();
  c.items.push({ single: it }); c.total = it.price; c.p.bag.visible = true;
  setBubble(c.p, frase('singlesBuy'), '#d6ffd6'); joinQueue(c);
}
const BILLS = [20, 50, 100, 200, 500];
const DENOMS = [200, 100, 50, 20, 10, 5, 2, 1, 0.5]; // 4 billetes y 5 monedas: solo lo que sirve para dar cambio
let cobro = null;
// Cobrar: 1) pasas cada producto por el lector  2) tarjeta (tecleas el monto en la terminal) o efectivo (das cambio)
function etiquetasCobro(c) {
  const t = [];
  for (const it of c.items) {
    if (it.type) for (let k = 0; k < it.n; k++) t.push({ ico: PACKS[it.type].art, txt: 'Sobre ' + PACKS[it.type].short, v: S.prices[it.type] });
    else if (it.graded) t.push({ ico: cardInfo(it.graded.id).img, txt: 'Gradeada ' + it.graded.grade + '/10', v: it.graded.value, carta: true });
    else if (it.single) t.push({ ico: cardInfo(it.single.id).img, txt: cardInfo(it.single.id).name, v: it.single.price, carta: true });
    else if (it.mesa) t.push({ emoji: '🎲', txt: 'Partida en mesa', v: S.precioMesa });
    else if (it.insc) t.push({ emoji: '🏆', txt: 'Inscripción torneo', v: TORNEO.inscripcion });
  }
  return t.map((x) => ({ ...x, ok: false }));
}
function checkout() {
  const c = queue[0];
  if (!c || c.state !== 'queue') return toast('Nadie esperando en la caja');
  const pago = S.tutorial < 4 ? 'auto' : rng() < 0.3 ? 'tarjeta' : 'efectivo'; // en el tutorial, tarjeta sin teclear
  cobro = { c, fase: 'escanear', pago, prods: etiquetasCobro(c), suma: 0, tecleado: '', given: 0 };
  if (pago === 'efectivo') {
    let i = BILLS.findIndex((b) => b >= c.total); if (i < 0) i = BILLS.length - 1;
    if (i < BILLS.length - 1 && rng() < 0.4) i++;
    cobro.bill = c.total > BILLS[i] ? Math.ceil(c.total / 500) * 500 : BILLS[i]; // sin billetes inventados: varios de $500
    cobro.change = Math.round((cobro.bill - c.total) * 100) / 100;
  }
  c.paying = true;
  document.exitPointerLock?.(); renderCobro(); $('cobro').hidden = false; sfx('pick');
}
function escanear(k) {
  if (!cobro || cobro.fase !== 'escanear') return; const pr = cobro.prods[k]; if (!pr || pr.ok) return;
  pr.ok = true; cobro.suma = Math.round((cobro.suma + pr.v) * 100) / 100; sfx('bip'); vibrar(10);
  if (cobro.prods.every((x) => x.ok)) setTimeout(pasarAPago, 320);
  renderCobro();
}
function escanearTodo() { if (cobro && cobro.fase === 'escanear') { cobro.prods.forEach((x) => { x.ok = true; }); cobro.suma = cobro.c.total; pasarAPago(); } }
function pasarAPago() {
  if (!cobro || cobro.fase !== 'escanear') return;
  const c = cobro.c; cobro.suma = c.total;
  if (cobro.pago === 'auto') { const cb = cobro; cobro = null; c.paying = false; $('cobro').hidden = true; setBubble(c.p, '💳 Listo, con tarjeta', '#e0f0ff'); return finishSale(c, cb.c.total, 0); }
  if (cobro.pago === 'tarjeta') { cobro.fase = 'tarjeta'; setBubble(c.p, frase('card'), '#e0f0ff'); }
  else {
    if (cobro.change === 0) { cobro = null; c.paying = false; $('cobro').hidden = true; setBubble(c.p, frase('cashExact'), '#d6ffd6'); return finishSale(c, c.total, 0, true); }
    cobro.fase = 'efectivo';
    const pagoTxt = (b) => (b > 500 ? `${b / 500} billetes de $500` : `$${b}`);
    setBubble(c.p, `Te pago con ${pagoTxt(cobro.bill)}`, '#fff7c2');
  }
  sfx('flip'); renderCobro();
}
function teclear(t) {
  if (!cobro || cobro.fase !== 'tarjeta') return;
  if (t === 'borrar') cobro.tecleado = cobro.tecleado.slice(0, -1);
  else if (t === '.') { if (!cobro.tecleado.includes('.')) cobro.tecleado = (cobro.tecleado || '0') + '.'; }
  else if (cobro.tecleado.replace('.', '').length < 7 && !(/\.\d\d$/.test(cobro.tecleado))) cobro.tecleado += t;
  sfx('tecla'); renderCobro();
}
function cobrarTarjeta() {
  if (!cobro || cobro.fase !== 'tarjeta') return;
  const c = cobro.c, v = Math.round(parseFloat(cobro.tecleado || '0') * 100) / 100;
  if (Math.abs(v - c.total) < 0.001) {
    cobro = null; c.paying = false; $('cobro').hidden = true; day.stats.exact++;
    setBubble(c.p, ['¡Aprobado! Gracias 💳', 'Listo, pasó la tarjeta', '¡Gracias!'][Math.floor(rng() * 3)], '#d6ffd6');
    return finishSale(c, c.total, 0, true);
  }
  cobro.errores = (cobro.errores || 0) + 1; cobro.tecleado = ''; sfx('warn'); vibrar(60);
  setBubble(c.p, v > c.total ? '¡Oiga, me está cobrando de más! 😠' : 'Eh… ese no es el total 🤨', '#ffd6d6');
  c.patience = Math.max(2, (c.patience || 10) - 4);
  renderCobro();
}
function renderCobro() {
  if (!cobro) return;
  $('cobro').dataset.fase = cobro.fase;
  if (cobro.fase === 'escanear') {
    $('cbTotal').textContent = `$${cobro.suma}`; $('cbPago').textContent = '—'; $('cbCambio').textContent = '—';
    const n = cobro.prods.filter((x) => x.ok).length;
    $('cbEscaneo').innerHTML = `<div class="cb-instr">🛒 Pasa cada producto por el lector: <b>tócalo</b> (${n}/${cobro.prods.length})</div><div class="cb-mostrador">${cobro.prods.map((x, k) => `<button class="cb-prod${x.ok ? ' ok' : ''}${x.carta ? ' carta' : ''}" data-esc="${k}">${x.ico ? `<img src="${x.ico}" alt="">` : `<i>${x.emoji}</i>`}<span>${x.txt}</span><b>$${x.v}</b></button>`).join('')}</div>`;
    $('cbEscaneo').querySelectorAll('[data-esc]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); escanear(+b.dataset.esc); }));
    return;
  }
  if (cobro.fase === 'tarjeta') {
    $('cbTotal').textContent = `$${cobro.c.total}`; $('cbPago').textContent = '💳 Tarjeta'; $('cbCambio').textContent = '—';
    $('cbTerm').textContent = '$' + (cobro.tecleado || '0');
    $('cbTermMsg').textContent = cobro.errores ? 'Monto incorrecto: vuelve a teclear el total' : 'Teclea el total en la terminal y presiona Cobrar';
    $('cbTermMsg').className = cobro.errores ? 'cb-falta' : '';
    return;
  }
  const falta = Math.round((cobro.change - cobro.given) * 100) / 100;
  $('cbTotal').textContent = `$${cobro.c.total}`; $('cbPago').textContent = cobro.bill > 500 ? `$${cobro.bill} (${cobro.bill / 500} × $500)` : `$${cobro.bill}`;
  $('cbCambio').textContent = `$${cobro.change}`; $('cbDado').textContent = `$${cobro.given}`;
  $('cbFalta').textContent = falta > 0 ? `Faltan $${falta}` : falta < 0 ? `Te pasaste $${-falta}` : '¡Cambio exacto!';
  $('cbFalta').className = falta > 0 ? 'cb-falta' : falta < 0 ? 'cb-pasa' : 'cb-ok';
}
function giveDenom(v) { if (!cobro) return; if (cobro.fase === 'escanear') escanearTodo(); if (!cobro || cobro.fase !== 'efectivo') return; cobro.given = Math.round((cobro.given + v) * 100) / 100; sfx(v < 20 ? 'coin' : 'flip'); renderCobro(); }
function confirmCobro() {
  if (!cobro) return;
  if (cobro.fase === 'escanear') escanearTodo();
  if (cobro && cobro.fase === 'tarjeta') { cobro.tecleado = String(cobro.c.total); return cobrarTarjeta(); }
  if (!cobro) return;
  const { c, bill, change, given } = cobro;
  if (given < change) { sfx('warn'); toast(`Te falta dar $${Math.round((change - given) * 100) / 100} de cambio`, 'warn'); return; }
  cobro = null; c.paying = false; $('cobro').hidden = true;
  const extra = Math.round((given - change) * 100) / 100;
  if (extra > 0) { day.stats.overpaid += extra; setBubble(c.p, frase('cashExtra'), '#fff7c2'); }
  else { day.stats.exact++; setBubble(c.p, frase('cashExact'), '#d6ffd6'); }
  finishSale(c, Math.round((bill - given) * 100) / 100, extra, extra === 0);
}
function finishSale(c, net, extra, exact = false) {
  c.state = 'paid';
  S.money = Math.round((S.money + net) * 100) / 100; day.stats.income += net; day.stats.served++;
  let xp = exact ? 2 : 0;
  for (const it of c.items) { if (it.graded) xp += 20; else if (it.single) { xp += 8; day.stats.singles++; } else if (it.mesa) xp += 4; else if (it.insc) xp += 2; else { xp += it.n * 2; day.stats.packs += it.n; } }
  addXP(xp); sfx('cash'); floatMoney(`+$${net}`); track('venta', { total: net, exacto: exact });
  if (extra > 0) toast(`Diste $${extra} de más de cambio`, 'warn');
  const adios = c.jugador && rng() < 0.4 ? frase('playerTable') : frase('thanks');
  setTimeout(() => leave(c, adios, '#d6ffd6'), extra > 0 || exact ? 900 : 0);
  if (!(extra > 0 || exact)) leave(c, adios, '#d6ffd6');
  tutAdvance(3); save();
}
function updateCustomers(dt) {
  if (day.open) {
    day.spawnTimer -= dt;
    const maxC = maxClientes();
    const amb = Math.max(0.65, 1 - ambiente(S) * 0.022) * (EV().spawn || 1);
    if (day.spawnTimer <= 0 && customers.length < maxC) { spawnCustomer(); day.spawnTimer = Math.max(3.5, 9 - S.level) * (0.6 + rng() * 0.8) * amb; }
  }
  for (let i = customers.length - 1; i >= 0; i--) {
    const c = customers[i], g = c.p.group;
    let moving = false;
    if (c.path.length) {
      const tgt = c.path[0]; tmpV.subVectors(tgt, g.position); tmpV.y = 0; const d = tmpV.length();
      if (d < 0.08) { c.path.shift(); }
      else {
        moving = true; const step = Math.min(d, c.speed * dt); tmpV.multiplyScalar(step / d); g.position.add(tmpV);
        const want = Math.atan2(tmpV.x, tmpV.z); let diff = want - g.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        g.rotation.y += diff * Math.min(1, dt * 10);
      }
    }
    // animación de caminar
    c.walkT += dt * (moving ? 9 : 0); const sw = moving ? Math.sin(c.walkT) * 0.55 : 0;
    c.p.legs[0].rotation.x = sw; c.p.legs[1].rotation.x = -sw; c.p.arms[0].rotation.x = -sw * 0.8; c.p.arms[1].rotation.x = c.p.bag.visible ? -0.3 : sw * 0.8;
    g.position.y = moving ? Math.abs(Math.sin(c.walkT)) * 0.04 : 0;
    if (c.seated) { c.p.legs[0].rotation.x = c.p.legs[1].rotation.x = -1.45; c.p.arms[0].rotation.x = c.p.arms[1].rotation.x = -0.9; g.position.y = -0.3; }
    if (c.path.length) continue;
    // llegó a su destino
    if (c.state === 'enter' && c.next === 'atTable') { sitDown(c); continue; }
    if (c.state === 'waitTable') { if (!c.dueling) { c.timer -= dt; if (c.timer <= 0) tableTimeout(c); } continue; }
    if (c.state === 'playing') continue;
    if (c.state === 'enter') {
      c.state = 'browse'; c.timer = 1.8 + rng() * 1.5;
      const ev = EV(), evFrase = ev.id === 'torneo' || ev.id === 'quincena' || ev.id === 'viral' ? ev.id : null;
      const extra = c.jugador && !c.dijo ? 'playerBrowse' : evFrase && rng() < 0.3 ? evFrase : c.annex && rng() < 0.35 ? 'sala' : ambiente(S) >= 3 && rng() < 0.25 ? 'decor' : null;
      c.dijo = true;
      if (TEMP && TEMP.id === 'navidad' && !extra && rng() < 0.3) setBubble(c.p, FRASES_NAVIDAD[Math.floor(rng() * FRASES_NAVIDAD.length)], '#e8ffe8');
      else setBubble(c.p, frase(extra || (c.collector ? 'collectorLook' : c.singles ? 'singlesLook' : c.kid ? 'kidBrowse' : 'browse'), { e: c.elem, f: ev.nombre }), '#ffffff');
      g.rotation.y = c.collector ? -Math.PI / 2 : Math.PI;
    } else if (c.state === 'browse') {
      c.timer -= dt; if (c.timer <= 0) { setBubble(c.p, null); c.next === 'atShelf' ? decideAtShelf(c) : c.next === 'atMesa' ? decideAtMesa(c) : decideAtVitrina(c); }
    } else if (c.state === 'toQueue') {
      c.state = 'queue'; g.rotation.y = Math.PI / 2; if (queue[0] === c) tutAdvance(2);
      setTimeout(() => { if (c.state === 'queue' && queue[0] !== c) setBubble(c.p, null); }, 1500);
      if (queue[0] !== c) c.priceShown = false;
    } else if (c.state === 'queue') {
      if (!c.paying) c.patience -= dt;
      if (queue[0] === c && !c.priceShown) { c.priceShown = true; setBubble(c.p, frase('owe', { t: c.total }), '#fff7c2'); }
      if (c.patience <= 12 && !c.impatient) { c.impatient = true; setBubble(c.p, frase('impatient'), '#ffe0a3'); }
      if (c.patience <= 0) {
        day.stats.waited++;
        for (const it of c.items) { // devuelve los sobres al estante
          if (it.graded) { S.vitrina.push(it.graded); refreshVitrina(); }
          else if (it.single) { if (S.mesa.length < 6) { S.mesa.push(it.single); refreshMesa(); } else S.binder[it.single.id] = (S.binder[it.single.id] || 0) + 1; }
          else if (it.type) { const idx = S.shelves.findIndex((s) => s.type === it.type); if (idx >= 0) { S.shelves[idx].count = Math.min(16, S.shelves[idx].count + it.n); refreshShelf(idx); } }
        }
        c.p.bag.visible = false; leave(c, frase('leftWaiting'), '#ffb3b3');
      }
    } else if (c.state === 'leave') {
      scene.remove(c.p.group); customers.splice(i, 1);
    }
  }
}

// ================= empleado =================
const WORKER_HOME = new THREE.Vector3(-3.4, 0, 3.0), MID = new THREE.Vector3(-1.2, 0, 0.6), BACK = new THREE.Vector3(-1.2, 0, -2.6);

// ================= la caja de verdad =================
// Contenedor de reciclaje junto a la puerta: ahí se tiran las cajas vacías
function construirContenedor() {
  const g = new THREE.Group(); g.position.copy(BIN); g.rotation.y = Math.PI;
  const verde = new THREE.MeshLambertMaterial({ color: '#2f8f4e' }), oscuro = new THREE.MeshLambertMaterial({ color: '#1f6236' });
  const cuerpo = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.72, 0.52), verde); cuerpo.position.y = 0.38; g.add(cuerpo);
  const tapa = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.05, 0.56), oscuro); tapa.position.set(0, 0.77, -0.06); tapa.rotation.x = -0.35; g.add(tapa);
  for (const sx of [-0.25, 0.25]) { const r = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.04, 10), new THREE.MeshLambertMaterial({ color: '#222' })); r.rotation.z = Math.PI / 2; r.position.set(sx, 0.05, -0.2); g.add(r); }
  const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d');
  x.fillStyle = '#ffffff'; x.beginPath(); x.arc(64, 64, 58, 0, 7); x.fill(); x.fillStyle = '#2f8f4e'; x.font = 'bold 86px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('♻', 64, 70);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const logo = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.3), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); logo.position.set(0, 0.42, 0.262); g.add(logo);
  scene.add(g);
  world.colliders.push({ minX: BIN.x - 0.4, maxX: BIN.x + 0.4, minZ: BIN.z - 0.3, maxZ: BIN.z + 0.3, mueble: 'contenedor' });
  const hit = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.2, 0.8), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(BIN.x, 0.6, BIN.z); hit.userData = { kind: 'basura' }; scene.add(hit); world.interact.push(hit);
  contenedor = g;
}
let contenedor = null;
const maxClientes = () => 3 + S.level + (S.ampliado ? 2 : 0);
// Letrero ABIERTO / CERRADO colgado arriba de la puerta (por dentro), con cuántos clientes hay
let letrero = null, letreroKey = '';
function construirLetrero() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const g = new THREE.Group(); g.position.set(0, 2.62, 4.93); g.rotation.y = Math.PI;
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.46), new THREE.MeshBasicMaterial({ map: tx })); g.add(panel);
  const marco = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.52, 0.03), new THREE.MeshLambertMaterial({ color: '#1b1b1b' })); marco.position.z = -0.02; g.add(marco);
  for (const sx of [-0.35, 0.35]) { const cad = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.36, 4), new THREE.MeshLambertMaterial({ color: '#888' })); cad.position.set(sx, 0.42, -0.01); g.add(cad); }
  scene.add(g);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.7, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(0, 2.62, 4.75); hit.userData = { kind: 'letrero' }; scene.add(hit); world.interact.push(hit);
  letrero = { c, tx, g }; letreroKey = '';
}
function actualizarLetrero(now) {
  if (!letrero || modo !== 'tienda') return;
  const abierto = day.open && !S.noche, n = customers.length, max = maxClientes(), parp = abierto ? 1 : (Math.floor(now / 700) % 2);
  const key = `${abierto}|${n}|${max}|${parp}`; if (key === letreroKey) return; letreroKey = key;
  const x = letrero.c.getContext('2d'), col = abierto ? '#39ff88' : '#ff4d5e';
  x.fillStyle = '#0b0f14'; x.fillRect(0, 0, 256, 128);
  x.shadowColor = col; x.shadowBlur = parp ? 18 : 4; x.fillStyle = parp ? col : col + '66';
  x.font = '900 52px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(abierto ? 'ABIERTO' : 'CERRADO', 128, 50);
  x.shadowBlur = 0; x.fillStyle = '#cfe'; x.font = 'bold 26px sans-serif';
  x.fillText(abierto ? `👤 ${n}/${max}` : S.noche ? 'toca para abrir' : 'hasta mañana', 128, 102);
  letrero.tx.needsUpdate = true;
}
const KRAFT = new THREE.MeshLambertMaterial({ color: '#c8a26a' }), KRAFT_IN = new THREE.MeshLambertMaterial({ color: '#5a3f1e' });
// La caja que llevas en las manos: cerrada, o abierta con los sobres adentro cuando miras un estante
function hacerCajaMano(type, count, abierta) {
  const g = new THREE.Group();
  if (!abierta) { const m = makeBoxMesh(type); g.add(m); }
  else {
    const base = makeBoxMesh(type); base.children.forEach((ch, k) => { if (k > 0) ch.visible = false; }); g.add(base); // sin la cinta
    const fondo = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.46), KRAFT_IN); fondo.rotation.x = -Math.PI / 2; fondo.position.y = 0.423; g.add(fondo);
    for (const [px, pz, ry] of [[0, -0.25, 0], [0, 0.25, Math.PI], [-0.25, 0, Math.PI / 2], [0.25, 0, -Math.PI / 2]]) {
      const a = new THREE.Group(); a.position.set(px, 0.42, pz); a.rotation.y = ry;
      const f = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.012, 0.22), KRAFT); f.position.z = -0.11; a.add(f); a.rotation.x = 0; a.children[0].parent.rotation.order = 'YXZ'; a.rotation.x = 0.9; g.add(a);
    }
    const n = Math.min(count, 16);
    for (let k = 0; k < n; k++) { // sobres parados dentro de la caja, 4 filas de 4
      const col = k % 4, fila = Math.floor(k / 4);
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.16, 0.025), packMat(type)); p.position.set(-0.165 + col * 0.11, 0.42, 0.16 - fila * 0.105); p.rotation.x = -0.25; g.add(p);
    }
  }
  // número de sobres en el costado que ves
  const c = document.createElement('canvas'); c.width = 128; c.height = 64; const x = c.getContext('2d');
  x.fillStyle = '#fff8e8'; x.fillRect(0, 0, 128, 64); x.strokeStyle = '#3a2a10'; x.lineWidth = 4; x.strokeRect(3, 3, 122, 58);
  x.fillStyle = count ? '#1a1206' : '#b33'; x.font = count ? 'bold 46px sans-serif' : 'bold 26px sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(count ? String(count) : 'VACÍA', 64, 35);
  const tx = new THREE.CanvasTexture(c); tx.colorSpace = THREE.SRGBColorSpace;
  const et = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.1), new THREE.MeshBasicMaterial({ map: tx })); et.position.set(0, 0.24, 0.252); g.add(et);
  return g;
}
let cajaManoKey = '';
function actualizarCajaMano() {
  const b = player.carrying;
  const mirandoEstante = b && target && target.kind === 'shelf' && puedeAcomodar(target.idx, b);
  const key = b ? `${b.type}|${b.count}|${b.count === 0 || mirandoEstante ? 1 : 0}` : '';
  if (key === cajaManoKey) return; cajaManoKey = key;
  heldBox.clear();
  if (!b) return;
  const abierta = b.count === 0 || mirandoEstante;
  const m = hacerCajaMano(b.type, b.count, abierta);
  if (abierta) { m.scale.setScalar(0.72); m.position.set(0.2, -0.6, -0.95); m.rotation.set(0.6, -0.15, 0); } else { m.position.set(0.05, -0.55, -0.75); m.rotation.y = 0.1; }
  heldBox.add(m);
}
function puedeAcomodar(i, b) { const st = S.shelves[i]; return b && b.count > 0 && st && (!st.type || st.type === b.type || st.count === 0) && st.count < 16; }
// el hueco donde va el siguiente sobre se ilumina
const fantasma = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.29, 0.06), new THREE.MeshBasicMaterial({ color: '#3ddc97', transparent: true, opacity: 0.5, depthWrite: false }));
fantasma.visible = false;
const _q = new THREE.Quaternion();
function actualizarFantasma(now) {
  const b = player.carrying;
  if (!fantasma.parent && scene) scene.add(fantasma);
  if (!b || !target || target.kind !== 'shelf' || !puedeAcomodar(target.idx, b) || modo !== 'tienda') { fantasma.visible = false; return; }
  const sh = shelves[target.idx], st = S.shelves[target.idx], slot = sh && sh.slots[st.count];
  if (!slot) { fantasma.visible = false; return; }
  slot.getWorldPosition(fantasma.position); slot.getWorldQuaternion(_q); fantasma.quaternion.copy(_q);
  fantasma.material.opacity = 0.35 + 0.25 * Math.sin(now / 160); fantasma.visible = true;
}
function tirarCaja() {
  const b = player.carrying; if (!b || b.count > 0) return;
  player.carrying = null; cajaManoKey = ''; heldBox.clear();
  // la caja vuela al contenedor
  const m = hacerCajaMano(b.type, 0, true); m.scale.setScalar(0.8); scene.add(m);
  camera.getWorldPosition(m.position); m.position.y -= 0.4;
  const de = m.position.clone(), a = BIN.clone().setY(0.9), t0 = performance.now();
  const anim = () => { const k = Math.min(1, (performance.now() - t0) / 450); m.position.lerpVectors(de, a, k); m.position.y += Math.sin(k * Math.PI) * 0.5; m.rotation.x += 0.25; if (k < 1) requestAnimationFrame(anim); else scene.remove(m); };
  anim(); sfx('drop'); S.cajasTiradas = (S.cajasTiradas || 0) + 1; save();
  if (S.cajasTiradas === 1) toast('♻️ ¡Así se hace! Las cajas vacías van al contenedor', 'gold');
}
// Repartidor: entra por la puerta con la caja y la deja en la zona amarilla
const repartidores = [];
function llegaRepartidor(caja) {
  caja.llegando = true; S.floorBoxes.push(caja);
  const p = makePerson(rng, 'normal');
  const gorra = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.1, 0.48), new THREE.MeshLambertMaterial({ color: '#8b5a2b' })); gorra.position.set(0, 1.83, 0.04); p.group.add(gorra);
  const held = makeBoxMesh(caja.type); held.scale.setScalar(0.7); held.position.set(0, 0.95, 0.32); p.group.add(held);
  p.group.position.copy(STREET); scene.add(p.group);
  const libre = S.floorBoxes.indexOf(caja), col = libre % 3, row = Math.floor(libre / 3) % 3;
  const dejar = new THREE.Vector3(DELIVERY.x - 0.6 + col * 0.6 + 0.75, 0, DELIVERY.z - 0.5 + row * 0.5);
  repartidores.push({ p, held, caja, path: [DOOR_IN.clone(), dejar], state: 'entra', walkT: 0, timer: 0 });
}
function updateRepartidores(dt) {
  for (const r of [...repartidores]) {
    const g = r.p.group; let moving = false;
    if (r.path.length) {
      const tgt = r.path[0]; tmpV.subVectors(tgt, g.position); tmpV.y = 0; const d = tmpV.length();
      if (d < 0.08) r.path.shift();
      else { moving = true; const st = Math.min(d, 2.4 * dt); tmpV.multiplyScalar(st / d); g.position.add(tmpV); g.rotation.y = Math.atan2(tmpV.x, tmpV.z); }
    }
    r.walkT += dt * (moving ? 9 : 0); const sw = moving ? Math.sin(r.walkT) * 0.5 : 0;
    r.p.legs[0].rotation.x = sw; r.p.legs[1].rotation.x = -sw; r.p.arms[0].rotation.x = r.held.visible ? -1.2 : -sw; r.p.arms[1].rotation.x = r.held.visible ? -1.2 : sw;
    if (r.path.length) continue;
    if (r.state === 'entra') {
      r.held.visible = false; delete r.caja.llegando; refreshFloorBoxes(); sfx('drop');
      setBubble(r.p, ['¡Paquete! 📦', 'Aquí le dejo su caja', '¡Firmado y entregado!'][Math.floor(rng() * 3)], '#fff3c4');
      toast('📦 ¡Llegó tu pedido! Está en la zona amarilla'); r.state = 'sale'; r.timer = 0.8;
    } else if (r.state === 'sale') {
      r.timer -= dt; if (r.timer > 0) continue;
      r.path = [DOOR_IN.clone(), STREET.clone()]; r.state = 'fuera'; setTimeout(() => setBubble(r.p, null), 1200);
    } else if (r.state === 'fuera') { scene.remove(g); repartidores.splice(repartidores.indexOf(r), 1); }
  }
}

let worker = null;
function syncWorker() {
  if (S.empleado && !worker && world) {
    const p = makePerson(rng, 'worker'); p.group.position.copy(WORKER_HOME); scene.add(p.group);
    const held = makeBoxMesh('origen'); held.scale.setScalar(0.7); held.position.set(0, 0.95, 0.32); held.visible = false; p.group.add(held);
    worker = { p, held, state: 'idle', path: [], box: null, timer: 1, walkT: 0, speed: 2 };
  } else if (!S.empleado && worker) {
    if (worker.box) { S.floorBoxes.push(worker.box); refreshFloorBoxes(); }
    scene.remove(worker.p.group); worker = null;
  }
}
function updateWorker(dt) {
  if (!worker) return;
  const w = worker, g = w.p.group; let moving = false;
  if (w.path.length) {
    const tgt = w.path[0]; tmpV.subVectors(tgt, g.position); tmpV.y = 0; const d = tmpV.length();
    if (d < 0.08) w.path.shift();
    else { moving = true; const st = Math.min(d, w.speed * dt); tmpV.multiplyScalar(st / d); g.position.add(tmpV); g.rotation.y = Math.atan2(tmpV.x, tmpV.z); }
  }
  w.walkT += dt * (moving ? 9 : 0); const sw = moving ? Math.sin(w.walkT) * 0.5 : 0;
  w.p.legs[0].rotation.x = sw; w.p.legs[1].rotation.x = -sw; w.p.arms[0].rotation.x = w.box ? -1.2 : -sw; w.p.arms[1].rotation.x = w.box ? -1.2 : sw;
  if (w.path.length) return;
  if (w.state === 'idle') {
    w.timer -= dt; if (w.timer > 0) return; w.timer = 2;
    let best = -1;
    shelves.forEach((sh, i) => { if (!sh) return; const st = S.shelves[i]; if (st.count <= 10 && (best < 0 || st.count < S.shelves[best].count)) best = i; });
    if (best < 0) return;
    const st = S.shelves[best];
    const bi = S.floorBoxes.findIndex((b) => !b.llegando && (!st.type || st.count === 0 || b.type === st.type));
    if (bi < 0) return;
    [w.box] = S.floorBoxes.splice(bi, 1); refreshFloorBoxes();
    w.held.visible = true; w.target = best; w.state = 'toShelf';
    const fr = shelves[best].front;
    w.path = enSala2(shelves[best]) ? [MID.clone(), ...ANNEX_IN.map((v) => v.clone()), fr.clone()]
      : fr.z < -2 && fr.x < 0 ? [MID.clone(), BACK.clone(), fr.clone()] : [MID.clone(), fr.clone()];
  } else if (w.state === 'toShelf') {
    const st = S.shelves[w.target], b = w.box;
    if (!st.type || st.count === 0 || st.type === b.type) {
      st.type = b.type; const n = Math.min(16 - st.count, b.count); st.count += n; b.count -= n; refreshShelf(w.target);
      if (n > 0 && rng() < 0.4) setBubble(w.p, ['¡Listo, jefe!', 'Estante surtido 💪', 'Ya quedó', '¡Uno más!'][Math.floor(rng() * 4)], '#d6ffd6');
      setTimeout(() => { if (worker) setBubble(worker.p, null); }, 1800);
    }
    w.state = 'back'; w.path = w.target >= 3 ? [ANNEX_B.clone(), ANNEX_A.clone(), ANNEX_C.clone(), MID.clone(), WORKER_HOME.clone()]
      : w.target === 2 ? [MID.clone(), WORKER_HOME.clone()] : [BACK.clone(), MID.clone(), WORKER_HOME.clone()];
  } else if (w.state === 'back') {
    if (w.box && w.box.count > 0) { S.floorBoxes.push(w.box); refreshFloorBoxes(); }
    w.box = null; w.held.visible = false; w.state = 'idle'; w.timer = 1.5; save();
  }
}

// ================= progreso =================
// Pantalla de subir de nivel: confeti, premio, lo que se desbloqueó y lo que sigue. Espera a que no haya otra ventana abierta.
const nivelesPendientes = [];
function lanzarConfeti(fx, n, cols) {
  fx.innerHTML = '';
  for (let k = 0; k < n; k++) {
    const c = document.createElement('i'); c.className = 'confeti';
    c.style.left = (Math.random() * 100) + '%'; c.style.background = cols[k % cols.length];
    c.style.animationDelay = (Math.random() * 0.6) + 's'; c.style.animationDuration = (1.6 + Math.random() * 1.4) + 's'; c.style.setProperty('--dx', (Math.random() * 140 - 70) + 'px');
    fx.appendChild(c);
  }
}
function mostrarNivel(n) {
  const u = UNLOCKS.filter((x) => x.level === n.nivel), prox = UNLOCKS.find((x) => x.level > n.nivel);
  $('nvNum').textContent = n.nivel;
  $('nvPremio').innerHTML = `<span>🎁 Premio</span><b>+$${n.premio}</b><b>+1 sobre Origen de regalo</b>`;
  $('nvDesb').innerHTML = u.length ? `<div class="nv-tit">🔓 Desbloqueaste</div>${u.map((x) => `<div class="nv-item">${x.text}</div>`).join('')}` : `<div class="nv-tit">💪 Más clientes</div><div class="nv-item">Ahora caben ${maxClientes()} clientes a la vez y llegan más seguido</div>`;
  $('nvProx').textContent = prox ? `Siguiente: nivel ${prox.level} → ${prox.text}` : 'Ya desbloqueaste todo. ¡A crecer la colección!';
  $('nivelUp').hidden = false; document.exitPointerLock?.(); joyReset();
  lanzarConfeti($('nvFx'), 60, ['#ffd23d', '#ff5e7e', '#3ddc97', '#6cb8ff', '#b388ff', '#fff']);
  vibrar([40, 30, 80]); sfx("r3"); updateHUD();
}
document.getElementById('nvOk').onclick = () => { $('nivelUp').hidden = true; $('nvFx').innerHTML = ''; save(); };
function xpNeeded(l) { return 40 + 30 * l + 8 * l * l; } // nivel 6 en ~5 días y nivel 10 en ~2 semanas
function addXP(n) {
  S.xp += n;
  while (S.xp >= xpNeeded(S.level)) {
    S.xp -= xpNeeded(S.level); S.level++;
    const premio = 15 * S.level; S.money += premio; S.sobresRegalo.origen = (S.sobresRegalo.origen || 0) + 1; // premio por subir
    nivelesPendientes.push({ nivel: S.level, premio }); sfx('level');
    if (S.level >= 4 && !shelves[2]) addShelf(2);
  }
}

// ================= teléfono (pedidos, precios, sobres, álbum) =================
const phone = document.getElementById('phone');
let phoneTab = 'inicio';
function uiOpen() { return !document.getElementById('carpetaFull').hidden || !document.getElementById('nivelUp').hidden || !document.getElementById('trato').hidden || !document.getElementById('csHoy').hidden || !document.getElementById('csRes').hidden || !document.getElementById('racha').hidden || !document.getElementById('cobro').hidden || !$('gradeo').hidden || !$('gradeRes').hidden || !$('duelo').hidden || !phone.hidden || !document.getElementById('opening').hidden || !document.getElementById('summary').hidden || !document.getElementById('start').hidden; }
function togglePhone() { if (phone.hidden && uiOpen()) return; phone.hidden ? openPhone(S && S.tutorial === 4 ? 'sobres' : 'inicio') : closePhone(); }
function openPhone(tab) { phoneTab = tab; codigoVisible = ''; phone.hidden = false; renderPhone(); joyReset(); }
function closePhone() { phone.hidden = true; }
document.getElementById('phoneClose').addEventListener('click', closePhone);
document.getElementById('phoneBack').addEventListener('click', () => { phoneTab = 'inicio'; renderPhone(); });
const APPS = [
  ['diario', '🎯', 'Diario', 'Misiones y recompensa'],
  ['pedidos', '📦', 'Pedidos', 'Compra cajas de sobres'],
  ['precios', '🏷️', 'Precios', 'Precio de tus sobres'],
  ['sobres', '✨', 'Sobres', 'Compra y abre los tuyos'],
  ['album', '📒', 'Álbum', 'Tus cartas y gradeo'],
  ['mesa', '🃏', 'Mesa', 'Vende cartas sueltas'],
  ['juego', '⚔️', 'Juego', 'Duelos, mazo y torneos'],
  ['logros', '🏅', 'Logros', 'Metas con premio'],
  ['show', '🎪', 'Card Show', 'Convenciones'],
  ['tienda', '🛠️', 'Mejoras', 'Local, decoración y más'],
];
function appBadge(tab) {
  if (tab === 'logros') { const n = logrosPorCobrar(); return n || ''; }
  if (tab === 'diario') { const n = (S.misiones ? S.misiones.lista.filter((m) => m.hecha && !m.cobrada).length : 0) + (S.racha && !S.racha.cobrado ? 1 : 0) + S.sobresRegalo.origen + S.sobresRegalo.premium; return n || ''; }
  if (tab === 'sobres') { const n = Object.keys(PACKS).reduce((a, k) => a + misSobresDe(k), 0); return n || (TEMP && packDisponible(TEMP.sobre) ? '🎄' : ''); }
  if (tab === 'pedidos' && atorado()) return '!';
  if (tab === 'album' && (S.gradeListas || []).length) return S.gradeListas.length;
  if (tab === 'show' && S.cs && !S.cs.inscrito) return '!';
  return '';
}
phone.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => { phoneTab = b.dataset.tab; renderPhone(); }));

function deliveryDelay() { return S.level >= 2 ? 3 : 6; }
const pendingDeliveries = [];
// Atorado: sin dinero para una caja y sin nada que vender
function atorado() {
  const stock = S.shelves.reduce((a, x) => a + x.count, 0) + S.floorBoxes.reduce((a, b) => a + b.count, 0) + pendingDeliveries.length + (player.carrying ? 1 : 0);
  return stock === 0 && S.money < PACKS.origen.cost * BOX_SIZE && !(S.deuda > 0);
}
function cajaFiada() {
  if (!atorado()) return;
  const cost = PACKS.origen.cost * BOX_SIZE; S.deuda = cost; pendingDeliveries.push({ type: 'origen', t: deliveryDelay(), n: BOX_SIZE });
  toast(`🤝 Tu proveedor te fió una caja de Origen ($${cost}). Se paga sola al cerrar el día cuando te alcance.`, 'gold', 5500); sfx('pick'); save(); renderPhone();
}
// ---- carrito de Pedidos y exclusivo del día ----
const carrito = {}; // { 'origen': 2, 'origen:g': 1 }  (no se guarda: es la compra en curso)
const costoCaja = (k, grande) => Math.round(PACKS[k].cost * (grande ? 20 : BOX_SIZE) * (grande ? 0.9 : 1) * 100) / 100;
function totalCarrito() { return Math.round(Object.entries(carrito).reduce((t, [key, n]) => { const [k, g] = key.split(':'); return t + costoCaja(k, !!g) * n; }, 0) * 100) / 100; }
const cajasCarrito = () => Object.values(carrito).reduce((a, b) => a + b, 0);
function pagarCarrito() {
  const n = cajasCarrito(), total = totalCarrito(); if (!n) return;
  if (S.money < total) return toast(`No te alcanza: el carrito suma $${total}`, 'warn');
  if (S.floorBoxes.length + pendingDeliveries.length + n > 18) return toast('No caben tantas cajas en la zona de entregas (máximo 18)', 'warn');
  S.money -= total; day.stats.spent += total;
  for (const [key, c] of Object.entries(carrito)) { const [k, g] = key.split(':'); for (let i = 0; i < c; i++) pendingDeliveries.push({ type: k, t: deliveryDelay() + i * 0.6, n: g ? 20 : BOX_SIZE }); delete carrito[key]; }
  toast(`📦 ${n} caja${n > 1 ? 's' : ''} en camino · pagaste $${total}`); sfx('cash'); save(); renderPhone();
}
const EXCLUSIVOS = [
  { id: 'premium25', ico: '💎', tit: 'Caja Premium con 25 % de descuento', tipo: 'premium', cajas: 1, n: BOX_SIZE, desc: 0.25, nivel: 3 },
  { id: 'origen12', ico: '🎁', tit: 'Caja Origen con 12 sobres al precio de 10', tipo: 'origen', cajas: 1, n: 12, desc: 1 - 10 / 12 },
  { id: 'lote3', ico: '📦', tit: 'Lote de 3 cajas Origen con 15 % de descuento', tipo: 'origen', cajas: 3, n: BOX_SIZE, desc: 0.15 },
  { id: 'temporada20', ico: '🎄', tit: 'Caja Navideña con 20 % de descuento', tipo: 'navidad', cajas: 1, n: BOX_SIZE, desc: 0.2, temporada: true },
];
const DIAS_SEMANA = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
function exclusivoHoy() {
  const ok = EXCLUSIVOS.filter((e) => (!e.nivel || S.level >= e.nivel) && (!e.temporada || (TEMP && packDisponible(e.tipo))));
  const e = ok[S.day % ok.length];
  const costo = Math.round(PACKS[e.tipo].cost * e.n * e.cajas * (1 - e.desc) * 100) / 100, normal = Math.round(PACKS[e.tipo].cost * e.n * e.cajas * 100) / 100;
  return { ...e, costo, normal, dia: DIAS_SEMANA[S.day % 7], comprado: S.exclusivoDia === S.day };
}
function comprarExclusivo() {
  const e = exclusivoHoy(); if (e.comprado) return toast('Ya compraste el exclusivo de hoy. Mañana hay otro.', 'warn');
  if (S.money < e.costo) return toast('No te alcanza', 'warn');
  if (S.floorBoxes.length + pendingDeliveries.length + e.cajas > 18) return toast('La zona de entregas está llena', 'warn');
  S.money -= e.costo; day.stats.spent += e.costo; S.exclusivoDia = S.day;
  for (let i = 0; i < e.cajas; i++) pendingDeliveries.push({ type: e.tipo, t: deliveryDelay() + i * 0.6, n: e.n });
  toast(`${e.ico} ¡Exclusivo comprado! Ahorraste $${Math.round((e.normal - e.costo) * 100) / 100}`, 'gold'); sfx('cash'); save(); renderPhone();
}
function orderBox(type, grande = false) {
  if (grande && S.level < 7) return;
  const n = grande ? 20 : BOX_SIZE, cost = Math.round(PACKS[type].cost * n * (grande ? 0.9 : 1) * 100) / 100;
  if (S.money < cost) return toast('No te alcanza', 'warn');
  if (S.floorBoxes.length + pendingDeliveries.length >= 18) return toast('La zona de entregas está llena', 'warn');
  S.money -= cost; day.stats.spent += cost; pendingDeliveries.push({ type, t: deliveryDelay(), n });
  toast(`📦 Pedido en camino (${deliveryDelay()} s)`); sfx('pick'); save(); renderPhone();
}
function openPack(type, gratis = false) {
  const cost = gratis ? 0 : PACKS[type].cost;
  if (S.money < cost) return toast('No te alcanza', 'warn');
  S.money -= cost; day.stats.spent += cost; closePhone();
  const cards = type === 'navidad' ? [...Array.from({ length: 3 }, () => rollCard('origen', rng)), rollNavidad(rng), rollNavidad(rng)] : Array.from({ length: 5 }, () => rollCard(type, rng));
  const idx = (id) => RARITY_ORDER.indexOf(cardInfo(id).rarity);
  // garantías: el primer sobre trae al menos una rara; si llevas 14 sobres sin una carta especial, te sale una
  if (!S.packsAbiertos && !cards.some((id) => idx(id) >= 2)) cards[type === 'navidad' ? 2 : 4] = rollOfRarity('rara', rng);
  if (cards.some((id) => idx(id) >= 3)) S.sinEspecial = 0;
  else if (++S.sinEspecial >= 10) { cards[type === 'navidad' ? 2 : 4] = rollOfRarity(rng() < 0.6 ? 'despertar' : 'arte_especial', rng); S.sinEspecial = 0; }
  S.packsAbiertos = (S.packsAbiertos || 0) + 1; day.stats.abiertos++;
  track('sobre_abierto', { tipo: type, gratis, mejor: RARITY_ORDER[Math.max(...cards.map(idx))] });
  const nuevas = cards.map((id) => !S.binder[id]);
  S.recientes = [...[...cards].reverse(), ...(S.recientes || [])].slice(0, 12);
  cards.forEach((id) => { S.binder[id] = (S.binder[id] || 0) + 1; }); day.stats.cards += 5;
  const trofeos = familiasCompletas(S.binder);
  trofeos.forEach((t) => { S.binder[String(t.n)] = 1; });
  save();
  showOpening(cards, nuevas, type);
  if (trofeos.length) setTimeout(() => { trofeos.forEach((t) => toast(`🏆 ¡Completaste la ${t.nombre}! Su carta Familia ya está en tu álbum`, 'gold', 5000)); sfx('level'); }, 1200);
  tutAdvance(4);
}
// ================= gradeo =================
let gradeId = null;
function gradeCard(id) {
  if (!S.binder[id]) return;
  gradeId = id; const info = cardInfo(id);
  $('grCarta').innerHTML = window.carta2(info.c, { brillante: info.brill });
  const lleno = S.grading.length >= 5;
  $('grTiers').innerHTML = (lleno ? '<p class="muted">Ya tienes 5 cartas en gradeo. Espera a que regrese una.</p>' : '') + GRADE_TIERS.map((t) =>
    `<button class="gr-tier" data-tier="${t.id}" ${lleno || S.money < t.cost || (t.id === 'exp' && S.level < 4) ? 'disabled' : ''}><span style="font-size:24px">${t.icon}</span><span><b>${t.name}</b><br><span class="muted">${t.id === 'exp' && S.level < 4 ? '🔒 Nivel 4 · ' : ''}Regresa en ${t.dias} día${t.dias > 1 ? 's' : ''} · el Día ${S.day + t.dias}</span></span><span class="gr-p">$${t.cost}</span></button>`).join('');
  $('grTabla').innerHTML = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((g) => `<div><b>${g}</b>$${gradeValue(id, g)}</div>`).join('');
  if (info.value < 3) $('grTiers').insertAdjacentHTML('afterbegin', `<p class="muted" style="color:#ffb3b3">⚠️ Esta carta vale poco ($${info.value}): gradearla casi nunca conviene. Conviene de Despertar para arriba.</p>`);
  $('grTabla').insertAdjacentHTML('afterbegin', '<div style="grid-column:1/-1;text-align:left;background:none"><b style="display:inline;color:#cfc8ff;font-size:12px">Nota → cuánto valdría</b></div>');
  $('gradeo').hidden = false;
  $('gradeo').querySelectorAll('[data-tier]').forEach((b) => b.onclick = () => sendGrade(b.dataset.tier));
}
function sendGrade(tierId) {
  const t = GRADE_TIERS.find((x) => x.id === tierId), id = gradeId;
  if (!t || !S.binder[id] || S.grading.length >= 5) return;
  if (S.money < t.cost) return toast('No te alcanza', 'warn');
  S.money = Math.round((S.money - t.cost) * 100) / 100; day.stats.spent += t.cost; S.binder[id]--; if (!S.binder[id]) delete S.binder[id];
  S.mazo = S.mazo.filter((k) => S.binder[k]);
  S.grading.push({ id, listoDia: S.day + t.dias, tier: t.id }); day.stats.gradeados++; track('gradeo', { servicio: t.id });
  $('gradeo').hidden = true; toast(`✉️ ${cardInfo(id).name} enviada · servicio ${t.name} · regresa el Día ${S.day + t.dias}`); sfx('pick'); save(); renderPhone();
}
function llegaGradeo() { // al abrir el día llegan los gradeos que ya están listos
  const n = S.grading.filter((g) => g.listoDia <= S.day).length;
  if (n) setTimeout(() => toast(`📬 ¡Regresó${n > 1 ? 'ron' : ''} ${n} carta${n > 1 ? 's' : ''} de gradeo!`, 'gold', 4000), 900);
}
function checkGrading() {
  if (S.noche || day.ended) return;
  for (const g of [...S.grading]) if (g.listoDia <= S.day) {
    S.grading.splice(S.grading.indexOf(g), 1);
    const grade = rollGrade10(rng);
    S.gradeListas.push({ id: g.id, grade, value: gradeValue(g.id, grade) }); save();
    if (!phone.hidden) renderPhone();
  }
  if (S.gradeListas.length && $('gradeRes').hidden && $('cobro').hidden && $('duelo').hidden && opening.hidden && $('summary').hidden) showGradeRes();
}
function showGradeRes() {
  const r = S.gradeListas[0], info = cardInfo(r.id);
  $('grNom').textContent = info.name; $('grSlabCarta').innerHTML = window.carta2(info.c, { brillante: info.brill, stats: false });
  const nota = $('grNota'), lbl = nota.parentElement; nota.textContent = '?'; nota.classList.remove('pop'); lbl.className = 'slab-lbl';
  $('grTexto').innerHTML = 'Revisando…'; $('grVitrina').disabled = true; $('grVender').disabled = true;
  closePhone(); $('gradeRes').hidden = false; joyReset(); sfx('pick');
  setTimeout(() => {
    nota.textContent = r.grade; void nota.offsetWidth; nota.classList.add('pop');
    lbl.className = 'slab-lbl ' + (r.grade === 10 ? 'g10' : r.grade <= 5 ? 'g-bajo' : '');
    const base = info.value, dif = r.value - base;
    $('grTexto').innerHTML = `<b style="color:#ffd23d">${info.name} · ${r.grade}/10 · ${GRADE_LABEL[r.grade]}</b><br>Ahora vale <b>$${r.value}</b> <span class="muted">(suelta valía $${base}${dif < 0 ? ', perdió valor' : ''})</span>`;
    $('grVitrina').disabled = S.vitrina.length >= 6; $('grVitrina').textContent = S.vitrina.length >= 6 ? 'Vitrina llena' : 'A la vitrina';
    $('grVender').disabled = false; $('grVender').textContent = `Vender ya · $${ventaRapida(r.value)}`;
    $('grTexto').innerHTML += `<br><span class="muted" style="font-size:12px">Vender ya paga el ${Math.round(VENTA_RAPIDA * 100)} %. En la vitrina, un coleccionista te paga el valor completo.</span>`;
    sfx(r.grade >= 9 ? 'level' : r.grade <= 4 ? 'warn' : 'cash');
  }, 1100);
}
const ventaRapida = (v) => Math.max(0.5, Math.floor(v * VENTA_RAPIDA * 2) / 2); // redondea hacia abajo
function gradeResDone(vender) {
  if ($('grVender').disabled && $('grVitrina').disabled) return; $('grVender').disabled = true; $('grVitrina').disabled = true;
  const r = S.gradeListas.shift(); if (!r) return;
  if (vender) { const v = ventaRapida(r.value); S.money = Math.round((S.money + v) * 100) / 100; day.stats.income += v; floatMoney(`+$${v}`); addXP(2); }
  else { S.vitrina.push(r); refreshVitrina(); toast('🏅 A la vitrina: los coleccionistas con gorra amarilla vienen por ella'); }
  $('gradeRes').hidden = true; save();
}
document.getElementById('grVitrina').onclick = () => gradeResDone(false);
document.getElementById('grVender').onclick = () => gradeResDone(true);
document.getElementById('grCerrar').onclick = () => { document.getElementById('gradeo').hidden = true; };

function cardHTML(id, extra = '', o = {}) {
  const info = cardInfo(id);
  return `<div class="cardwrap">${window.carta2(info.c, { brillante: info.brill, lazy: o.lazy !== false, nueva: o.nueva, stats: o.stats })}${extra}</div>`;
}

// ================= álbum como carpeta, a pantalla completa =================
function listaCarpeta() {
  const F = albumF, otros = otrosIds();
  const base = F.col === 'navidad' ? CARTAS_NAVIDAD : window.SET.cartas;
  const tiene = (c) => S.binder[c.n] || S.binder[c.n + '*'] || otros.has(c.n);
  return base.filter((c) => (F.cver === 'tengo' ? tiene(c) : F.cver === 'faltan' ? !tiene(c) : true) && (!F.cel || c.elemento === F.cel));
}
function otrosIds() { return new Set([...S.vitrina.map((v) => v.id), ...S.grading.map((g) => g.id), ...S.gradeListas.map((g) => g.id)].map((k) => parseInt(k, 10))); }
function fundaHTML(c, otros) {
  if (!c) return '<div class="funda vacia"></div>';
  const keys = [String(c.n), c.n + '*'].filter((k) => S.binder[k]), tiene = keys.length || otros.has(c.n), r = RARITY[c.rareza] || RARITY.comun;
  const num = c.numero && c.set === 'N' ? c.numero.split('/')[0] : '#' + String(c.n).padStart(3, '0');
  if (!tiene) return `<div class="funda falta" style="--glow:${r.glow}"><b>${num}</b><span>${r.label}</span></div>`;
  const id = keys.find((k) => k.endsWith('*')) || keys[0] || String(c.n), qty = keys.reduce((a, k) => a + S.binder[k], 0);
  const v = keys.length ? singleValue(id) : 0;
  return `<div class="funda tiene ${id.endsWith('*') ? 'brilla' : ''}" data-zoom="${keys.length ? id : ''}" style="--glow:${r.glow}"><img src="${c.img}" alt="" loading="lazy" draggable="false">${qty > 1 ? `<i class="f-qty">x${qty}</i>` : ''}${!keys.length ? '<i class="f-qty">🏅</i>' : `<i class="f-val">$${v}</i>`}</div>`;
}
function abrirCarpeta() {
  albumF.zoom = null; $('carpetaFull').hidden = false; document.exitPointerLock?.(); joyReset();
  renderCarpeta(); sfx('pick');
}
function cerrarCarpeta() { $('carpetaFull').hidden = true; albumF.zoom = null; toastsEnEspera.splice(0).slice(-3).forEach((t, k) => setTimeout(() => toast(...t), 300 + k * 400)); }
function renderCarpeta() {
  const F = albumF, otros = otrosIds(), el = $('carpetaFull');
  const hayNav = !!(TEMP || CARTAS_NAVIDAD.some((c) => S.binder[c.n] || otros.has(c.n)));
  if (F.col === 'navidad' && !hayNav) F.col = 'origen';
  const base = F.col === 'navidad' ? CARTAS_NAVIDAD : window.SET.cartas, lista = listaCarpeta();
  const spreads = Math.max(1, Math.ceil(lista.length / (POR_HOJA * 2))); F.pag = Math.max(0, Math.min(spreads - 1, F.pag));
  const ini = F.pag * POR_HOJA * 2, tengoCol = base.filter((c) => S.binder[c.n] || S.binder[c.n + '*'] || otros.has(c.n)).length;
  const hoja = (a) => Array.from({ length: POR_HOJA }, (_, i) => fundaHTML(lista[a + i], otros)).join('');
  const chip = (k, v, t) => `<button class="cf-chip ${F[k] === v ? 'on' : ''}" data-cf="${k}" data-v="${v}">${t}</button>`;
  el.innerHTML = `
    <div class="cf-top">
      <div class="cf-cols">${chip('col', 'origen', 'Set Origen')}${hayNav ? chip('col', 'navidad', '🎄 Navidad') : ''}</div>
      <div class="cf-fil">${chip('cver', 'todas', 'Todas')}${chip('cver', 'tengo', 'Tengo')}${chip('cver', 'faltan', 'Me faltan')}
        <span class="cf-sep"></span>${chip('cel', '', 'Todo')}${Object.keys(EL_NOM).map((e) => chip('cel', e, EL_ICON[e] || e)).join('')}</div>
      <div class="cf-cuenta">📒 <b>${tengoCol}</b>/${base.length}</div>
    </div>
    <div class="cf-libro" data-libro>
      <div class="hoja izq">${hoja(ini)}</div><div class="lomo"><i></i><i></i></div><div class="hoja der">${hoja(ini + POR_HOJA)}</div>
      ${lista.length ? '' : '<div class="cf-vacio">No hay cartas con este filtro</div>'}
    </div>
    <div class="cf-bot">
      <button class="cf-btn" data-cflista>📋 Lista y filtros</button>
      <span class="cf-ayuda">Desliza para pasar página · toca una carta</span>
      <span class="cf-pag"><button class="cf-flecha" data-cfpag="-1" ${F.pag ? '' : 'disabled'}>◀</button><b>${F.pag + 1}/${spreads}</b><button class="cf-flecha" data-cfpag="1" ${F.pag < spreads - 1 ? '' : 'disabled'}>▶</button></span>
      <button class="cf-salir" data-cfsalir title="Cerrar">✕</button>
    </div>
    ${F.zoom && S.binder[F.zoom] ? zoomHTML(F.zoom) : ''}`;
  armarCarpeta(spreads);
}
function zoomHTML(id) {
  const ci = cardInfo(id), canGrade = ci.rarity !== 'comun' && ci.rarity !== 'trofeo';
  return `<div class="alb-zoom" data-zoomfondo><div class="az-carta">${window.carta2(ci.c, { brillante: ci.brill, lazy: false })}</div><div class="az-lado"><b>${ci.name}</b><span class="muted">${RARITY[ci.rarity].label} · tienes ${S.binder[id]}</span>${ci.rarity !== 'trofeo' ? tendHTML(id) : ''}${canGrade ? `<button class="mini" data-azgrade="${id}">🏅 Gradear</button>` : ''}${ci.rarity !== 'trofeo' ? `<button class="mini sec" data-azmesa="${id}">A la mesa · ~$${singleValue(id)}</button>` : ''}<button class="mini sec" data-zoomcerrar>Cerrar</button></div></div>`;
}
function pasarPagina(d, spreads) {
  const np = Math.max(0, Math.min(spreads - 1, albumF.pag + d)); if (np === albumF.pag) return;
  const libro = document.querySelector('[data-libro]'), hoja = libro && libro.querySelector(d > 0 ? '.hoja.der' : '.hoja.izq');
  sfx('flip'); vibrar(8);
  if (hoja) hoja.classList.add(d > 0 ? 'voltea-sig' : 'voltea-ant');
  setTimeout(() => { albumF.pag = np; albumF.zoom = null; renderCarpeta(); }, 260);
}
function armarCarpeta(spreads) {
  const el = $('carpetaFull');
  el.querySelectorAll('[data-cf]').forEach((b) => b.onclick = () => { albumF[b.dataset.cf] = b.dataset.v; albumF.pag = 0; sfx('tecla'); renderCarpeta(); });
  el.querySelectorAll('[data-cfpag]').forEach((b) => b.onclick = () => pasarPagina(+b.dataset.cfpag, spreads));
  el.querySelector('[data-cfsalir]').onclick = cerrarCarpeta;
  el.querySelector('[data-cflista]').onclick = () => { cerrarCarpeta(); albumF.vista = 'lista'; openPhone('album'); };
  const libro = el.querySelector('[data-libro]');
  let x0 = null, y0 = 0, movio = false;
  libro.addEventListener('pointerdown', (e) => { x0 = e.clientX; y0 = e.clientY; movio = false; try { libro.setPointerCapture(e.pointerId); } catch (er) {} });
  libro.addEventListener('pointermove', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 12) movio = true; });
  const soltar = (e) => {
    if (x0 === null) return; const dx = e.clientX - x0, dy = e.clientY - y0; x0 = null;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) return pasarPagina(dx < 0 ? 1 : -1, spreads);
  };
  libro.addEventListener('pointerup', soltar);
  // el toque se resuelve en «click» (no en pointerup): así el clic fantasma no cae en el fondo del zoom y lo cierra
  libro.addEventListener('click', (e) => {
    if (movio) return;
    const f = document.elementsFromPoint(e.clientX, e.clientY).find((n) => n.dataset && n.dataset.zoom);
    if (f) { albumF.zoom = f.dataset.zoom; albumF.zoomT = performance.now(); sfx('pick'); renderCarpeta(); }
  });
  libro.addEventListener('pointercancel', () => { x0 = null; });
  el.querySelectorAll('[data-zoomcerrar]').forEach((b) => b.onclick = () => { albumF.zoom = null; renderCarpeta(); });
  el.querySelectorAll('[data-zoomfondo]').forEach((b) => b.addEventListener('click', (e) => { if (e.target === b && performance.now() - (albumF.zoomT || 0) > 400) { albumF.zoom = null; renderCarpeta(); } }));
  el.querySelectorAll('[data-azgrade]').forEach((b) => b.onclick = () => { cerrarCarpeta(); gradeCard(b.dataset.azgrade); });
  el.querySelectorAll('[data-azmesa]').forEach((b) => b.onclick = () => { addToMesa(b.dataset.azmesa); albumF.zoom = null; renderCarpeta(); });
}
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !$('carpetaFull').hidden) cerrarCarpeta(); });

let albumF = { ver: 'todas', rar: '', el: '', fam: '', vista: 'lista', col: 'origen', pag: 0, zoom: null, cver: 'todas', cel: '' };
const POR_HOJA = 9;
function misSobresDe(k) { return (S.misSobres[k] || 0) + ((S.sobresRegalo || {})[k] || 0); }
function comprarSobres(k, n) {
  const p = PACKS[k]; if (!p || !packDisponible(k)) return;
  const costo = Math.round(p.cost * n * 100) / 100;
  if (S.money < costo) return toast('No te alcanza', 'warn');
  S.money = Math.round((S.money - costo) * 100) / 100; day.stats.spent += costo; S.misSobres[k] = (S.misSobres[k] || 0) + n;
  sfx('coin'); track('sobres_comprados', { tipo: k, n }); save(); renderPhone();
  const v = document.querySelector('#phoneBody .sbv'); if (v) { v.classList.remove('compra'); void v.offsetWidth; v.classList.add('compra'); }
  toast(`🛍️ +${n} ${p.short} · ya los puedes abrir`);
}
let volverASobres = false;
// Si no tienes de ese sobre, «Abrir» lo compra y lo abre de una vez
function comprarYAbrir(k) {
  if (misSobresDe(k)) return abrirMiSobre(k);
  const p = PACKS[k]; if (!p) return;
  if (!packDisponible(k)) return toast(S.level < p.unlock ? `🔒 Se desbloquea en el nivel ${p.unlock}` : 'Este sobre ya no se vende', 'warn');
  if (S.money < p.cost) return toast(`No te alcanza: el sobre cuesta $${p.cost}`, 'warn');
  S.money = Math.round((S.money - p.cost) * 100) / 100; day.stats.spent += p.cost; S.misSobres[k] = (S.misSobres[k] || 0) + 1;
  sfx('coin'); track('sobres_comprados', { tipo: k, n: 1, directo: true }); save();
  abrirMiSobre(k);
}
function abrirMiSobre(k) {
  if (!misSobresDe(k)) return;
  if ((S.sobresRegalo || {})[k] > 0) S.sobresRegalo[k]--; else S.misSobres[k]--;
  volverASobres = true; openPack(k, true);
}
function cuantasTengo(id) {
  const n = parseInt(id, 10);
  return (S.binder[n] || 0) + (S.binder[n + '*'] || 0) + [...S.vitrina, ...S.grading, ...S.gradeListas].filter((g) => parseInt(g.id, 10) === n).length;
}
function renderPhone() {
  phone.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === phoneTab));
  const app = APPS.find((a) => a[0] === phoneTab);
  document.getElementById('phoneBack').hidden = phoneTab === 'inicio';
  document.getElementById('phoneTitle').textContent = app ? `${app[1]} ${app[2]}` : '📱 Mi teléfono';
  if (phoneTab === 'inicio') {
    const b0 = document.getElementById('phoneBody');
    b0.innerHTML = `<div class="apps">${APPS.map(([t, ic, nom, d]) => { const n = appBadge(t); return `<button class="app" data-app="${t}"><span class="ic">${ic}</span><b>${nom}</b><small>${d}</small>${n !== '' ? `<span class="dot">${n}</span>` : ''}</button>`; }).join('')}</div>`;
    b0.querySelectorAll('[data-app]').forEach((x) => x.onclick = () => { if (x.dataset.app === 'album') { closePhone(); return abrirCarpeta(); } phoneTab = x.dataset.app; renderPhone(); document.getElementById('phoneBody').scrollTop = 0; });
    b0.scrollTop = 0; return;
  }
  const body = document.getElementById('phoneBody');
  const avail = Object.entries(PACKS).filter(([k]) => packDisponible(k));
  const locked = Object.entries(PACKS).filter(([, p]) => S.level < p.unlock && (!p.temporada || (TEMP && TEMP.sobre === p.temporada)));
  let h = '';
  if (phoneTab === 'pedidos' && atorado()) h += `<div class="row evento"><div class="grow">🤝 <b>¿Sin dinero y sin mercancía?</b><br><span class="muted">Tu proveedor te fía una caja de Origen y la pagas al cerrar el día con lo que vendas.</span></div><button data-fiada>Pedir fiada</button></div>`;
  if (phoneTab === 'logros') {
    const vis = LOGROS.filter(visibleLogro), total = vis.length * 3, hechos = vis.reduce((a, L) => a + nivelLogro(L), 0);
    h += `<div class="lg-cab"><b>${hechos}/${total}</b> medallas<div class="albar"><i style="width:${(100 * hechos / total).toFixed(0)}%"></i></div></div>`;
    for (const L of vis) {
      const v = L.v(), n = nivelLogro(L), k = cobradosLogro(L), meta = L.metas[Math.min(n, 2)], porCobrar = n > k;
      const base = n ? L.metas[n - 1] : 0, prog = n >= 3 ? 100 : Math.min(100, 100 * (v - base) / (meta - base));
      const med = [0, 1, 2].map((i) => `<i class="md ${i < k ? 'cobrada' : i < n ? 'lista' : ''}">${['🥉', '🥈', '🥇'][i]}</i>`).join('');
      h += `<div class="logro ${porCobrar ? 'cobrar' : ''} ${n >= 3 && !porCobrar ? 'completo' : ''}"><div class="lg-ico">${L.ico}</div><div class="grow"><b>${L.tit}</b> <span class="lg-med">${med}</span><br><span class="muted">${n >= 3 ? '¡Completado!' : L.txt.replace('{m}', meta.toLocaleString('es-MX'))}</span>
        <div class="bar"><i style="width:${prog.toFixed(0)}%"></i></div><span class="muted" style="font-size:11px">${Math.min(v, L.metas[2]).toLocaleString('es-MX')} / ${(n >= 3 ? L.metas[2] : meta).toLocaleString('es-MX')}${!porCobrar && k < 3 ? ` · premio $${L.premio[Math.min(k, 2)]}` : ''}</span></div>
        ${porCobrar ? `<button data-logro="${L.id}">Cobrar $${L.premio[k]}</button>` : ''}</div>`;
    }
  } else if (phoneTab === 'diario') {
    asegurarMisiones();
    const r = S.racha || { dias: 1, cobrado: true };
    h += `<div class="row ${r.cobrado ? '' : 'evento'}"><div class="grow">🔥 <b>Racha: ${r.dias} día(s) seguidos</b><br><span class="muted">${r.cobrado ? 'Ya cobraste hoy · mañana: ' + premioRacha(r.dias + 1).txt : 'Tienes tu recompensa de hoy sin cobrar'}</span></div><button data-racha>${r.cobrado ? 'Ver' : 'Cobrar'}</button></div>`;
    h += regalosHTML();
    const p = premioMision(S.level);
    h += `<h4>Misiones del día ${S.day}</h4><p class="muted">Cada una paga $${p.money} y ${p.xp} XP. Si cumples las 3, te regalamos un sobre. Cambian cada día de la tienda.</p>`;
    S.misiones.lista.forEach((m, i) => {
      const d = MISION_BY_ID[m.id], prog = Math.min(m.meta, Math.floor(day.stats[d.key] || 0));
      h += `<div class="mis ${m.cobrada ? 'cobrada' : ''}"><div class="grow">${textoMision(m)}<div class="bar"><i style="width:${(100 * prog / m.meta).toFixed(0)}%"></i></div><span class="muted" style="font-size:12px">${m.cobrada ? '✅ Cobrada' : `${prog}/${m.meta}`}</span></div>${m.hecha && !m.cobrada ? `<button data-mision="${i}">Cobrar</button>` : ''}</div>`;
    });
    if (S.misiones.bono) h += `<p class="muted">🎁 Ya ganaste el bono de hoy.</p>`;
  } else if (phoneTab === 'pedidos') {
    const ex = exclusivoHoy();
    h += `<div class="row exclusivo ${ex.comprado ? 'agotado' : ''}"><div class="ex-ico">${ex.ico}</div><div class="grow"><small>⭐ EXCLUSIVO DEL ${ex.dia.toUpperCase()} · solo hoy · máximo 1</small><br><b>${ex.tit}</b><br><span class="muted"><s>$${ex.normal}</s> → <b class="ex-precio">$${ex.costo}</b></span></div>${ex.comprado ? '<span class="muted">✅ Comprado</span>' : '<button data-exclusivo>Comprar</button>'}</div>`;
    h += `<p class="muted">Arma tu carrito y paga todo junto. Las cajas llegan con el repartidor a la zona amarilla.</p>`;
    const fila = (k, p, g) => { const key = g ? k + ':g' : k, n = carrito[key] || 0; return `<div class="row ${n ? 'en-carrito' : ''}"><img class="sw sw-sobre" src="${p.art}" alt="" style="border-color:${p.color}"><div class="grow"><b>${p.name}${g ? ' · caja grande' : ''}</b><br><span class="muted">${g ? 20 : BOX_SIZE} sobres · $${costoCaja(k, g)} la caja${g ? ' (10 % menos)' : ''}</span></div><button class="mini sec" data-carro="${key}" data-d="-1" ${n ? '' : 'disabled'}>−</button><b class="price">${n}</b><button class="mini" data-carro="${key}" data-d="1" ${g ? '' : `data-order="${k}"`}>+</button></div>`; };
    for (const [k, p] of avail) { h += fila(k, p, false); if (S.level >= 7) h += fila(k, p, true); }
    for (const [, p] of locked) h += `<div class="row locked"><div class="sw" style="background:#555"></div><div class="grow"><b>${p.name}</b><br><span class="muted">🔒 Nivel ${p.unlock}</span></div></div>`;
    const nC = cajasCarrito(), tC = totalCarrito();
    h += `<div class="carrito-barra ${nC ? 'on' : ''}"><div class="grow">🛒 <b>${nC} caja${nC === 1 ? '' : 's'}</b> · Total <b>$${tC}</b>${nC && S.money < tC ? ' <span class="cb-falta">no te alcanza</span>' : ''}</div><button data-pagar ${nC ? '' : 'disabled'}>Pagar y pedir</button></div>`;
    if (pendingDeliveries.length) h += `<p class="muted">En camino: ${pendingDeliveries.length} caja(s)</p>`;
  } else if (phoneTab === 'precios') {
    const ev = EV();
    if (ev.id) h += `<div class="row evento"><div class="grow">${ev.icon} <b>Hoy: ${ev.name}</b><br><span class="muted">${ev.desc}</span></div></div>`;
    h += `<p class="muted">El precio de mercado cambia cada día. Si cobras más que el mercado ganas más por sobre, pero algunos clientes se van.</p>`;
    for (const [k, p] of avail) {
      const ratio = S.prices[k] / mk(k), prev = (S.prevMarket || {})[k] || mk(k);
      const flecha = mk(k) > prev ? '<b style="color:#7dff9a">▲</b>' : mk(k) < prev ? '<b style="color:#ff8a8a">▼</b>' : '';
      const mood = ratio <= 1 ? '😄 Todos compran' : ratio <= 1.25 ? '🙂 Casi todos compran' : ratio <= 1.5 ? '😕 Muchos se van' : '😡 Casi nadie compra';
      h += `<div class="row"><div class="grow"><b>${p.name}</b><br><span class="muted">Mercado hoy $${mk(k)} ${flecha} · Tu costo $${p.cost} · ${mood}</span></div>
        <button data-price="${k}" data-d="-0.5">−</button><b class="price">$${S.prices[k]}</b><button data-price="${k}" data-d="0.5">+</button></div>`;
    }
  } else if (phoneTab === 'sobres') {
    const tipos = Object.entries(PACKS).filter(([k, p]) => packDisponible(k) || misSobresDe(k) > 0 || (S.level < p.unlock && (!p.temporada || (TEMP && TEMP.sobre === k))));
    if (!tipos.some(([k]) => k === S.sobreSel)) S.sobreSel = 'origen';
    const k = S.sobreSel, p = PACKS[k], tengo = misSobresDe(k), puede = packDisponible(k), falta = Math.max(1, 10 - (S.sinEspecial || 0));
    h += `<div class="sb-tipos">${tipos.map(([t, q]) => `<button class="sb-tipo ${t === k ? 'on' : ''} ${packDisponible(t) || misSobresDe(t) ? '' : 'bloq'}" data-sbt="${t}" style="--sb:${q.color}"><img src="${q.art}" alt=""><b>${q.short}</b><small>${misSobresDe(t) ? `Tienes ${misSobresDe(t)}` : packDisponible(t) ? '$' + q.cost : '🔒 Nivel ' + q.unlock}</small>${q.temporada ? '<i class="sb-temp">🎄</i>' : ''}</button>`).join('')}</div>`;
    h += `<div class="sb-main"><div class="sb-escena"><div class="rayos" style="--sb:${p.color}"></div>
      <div class="sbv ${tengo ? 'listo' : ''}" data-sbabrir style="--sb:${p.color}"><img src="${p.art}" alt=""><div class="sobre-brillo"></div>
      <div class="sobre-txt"><small>CRIATURAS TCG</small><b>${p.short.toUpperCase()}</b><span>5 cartas${k === 'navidad' ? ' · 2 navideñas' : ''}</span></div>${tengo ? `<span class="sb-cnt">×${tengo}</span>` : ''}</div></div>
      <div class="sb-lado">${p.temporada && TEMP ? `<div class="sb-aviso">🎄 Edición de temporada · ¡solo quedan <b>${diasRestantes(TEMP)} días</b>!</div>` : ''}
      <div class="sb-mis">${tengo ? `Tienes <b>${tengo}</b> sobre${tengo > 1 ? 's' : ''} ${p.short} listo${tengo > 1 ? 's' : ''} para abrir` : 'No tienes sobres de este tipo todavía'}</div>
      <button class="sb-abrir" data-sbabrir ${tengo || puede ? '' : 'disabled'}>${tengo ? '✨ Abrir un sobre' : `✨ Comprar y abrir · $${p.cost}`}</button>
      ${puede ? `<div class="sb-comprar"><button class="sec" data-sbc="1">Comprar 1 · $${p.cost}</button><button class="sec" data-sbc="5">Comprar 5 · $${Math.round(p.cost * 5 * 100) / 100}</button></div>` : `<p class="muted">${S.level < p.unlock ? '🔒 Se desbloquea en el nivel ' + p.unlock : 'Ya no se venden: la temporada terminó'}</p>`}
      <div class="suerte"><span>🎯 Carta especial garantizada en <b>${falta}</b> sobre${falta > 1 ? 's' : ''}</span><i style="width:${(S.sinEspecial || 0) * 10}%"></i></div></div></div>`;
    h += `<h4>Recién sacadas</h4>${S.recientes.length ? `<div class="carrusel">${S.recientes.map((id) => { const i = cardInfo(id); return window.carta2(i.c, { brillante: i.brill, lazy: true }); }).join('')}</div>` : '<p class="muted">Aquí verás tus últimas cartas.</p>'}`;
  } else if (phoneTab === 'album') {
    if (S.grading.length) {
      h += `<h4>En gradeo</h4>`;
      for (const g of S.grading) { const f = g.listoDia - S.day; h += `<div class="row"><div class="grow">${cardInfo(g.id).name}</div><span class="muted">📬 ${f <= 0 ? 'llega hoy' : f === 1 ? 'llega mañana' : `llega en ${f} días`}</span></div>`; }
    }
    if (S.vitrina.length) {
      h += `<h4>Vitrina (${S.vitrina.length}/6) — los coleccionistas con gorra amarilla vienen por ellas</h4><div class="grid">`;
      for (const v of S.vitrina) h += cardHTML(v.id, `<div class="slab">Gradeada ${v.grade}/10 · $${v.value}</div>`);
      h += `</div>`;
    }
    // ---- álbum de coleccionista: 001–206 con huecos y filtros ----
    const otros = new Set([...S.vitrina.map((v) => v.id), ...S.grading.map((g) => g.id), ...S.gradeListas.map((g) => g.id)].map((k) => parseInt(k, 10)));
    const tieneN = (n) => S.binder[n] || S.binder[n + '*'] || otros.has(n);
    const distintas = window.SET.cartas.filter((c) => tieneN(c.n)).length;
    const F = albumF, faltan = TOTAL - distintas;
    h += `<h4>Álbum · ${distintas}/${TOTAL} del Set Origen</h4><div class="albar"><i style="width:${(100 * distintas / TOTAL).toFixed(1)}%"></i></div>`;
    h += `<p class="muted" style="margin:4px 0 8px">${faltan ? `Me faltan: <b>${faltan}</b>` : '🏆 ¡Completaste el Set Origen!'}</p>`;
    h += `<div class="alb-vista"><button data-abrircarpeta>📖 Ver como carpeta</button></div>`;
    {
    const fams = [...new Set(window.SET.cartas.map((c) => c.familia).filter(Boolean))];
    const sel = (k, ops) => `<select data-af="${k}">${ops.map(([v, t]) => `<option value="${v}" ${F[k] === v ? 'selected' : ''}>${t}</option>`).join('')}</select>`;
    h += `<div class="alb-fil">${sel('ver', [['todas', 'Todas'], ['tengo', 'Las que tengo'], ['faltan', 'Me faltan'], ['rep', 'Repetidas']])}`
      + sel('rar', [['', 'Toda rareza'], ...RARITY_ORDER.filter((r) => !r.startsWith('navidad')).map((r) => [r, RARITY[r].label])])
      + sel('el', [['', 'Todo elemento'], ...Object.keys(EL_NOM).map((e) => [e, `${EL_ICON[e] || ''} ${EL_NOM[e]}`])])
      + sel('fam', [['', 'Toda familia'], ...fams.map((f) => [f, f])]) + `</div>`;
    h += `<div class="grid alb-grid">`;
    let vistas = 0;
    for (const c of window.SET.cartas) {
      if (F.rar && c.rareza !== F.rar) continue;
      if (F.el && c.elemento !== F.el) continue;
      if (F.fam && c.familia !== F.fam) continue;
      const keys = [String(c.n), c.n + '*'].filter((k) => S.binder[k]), tiene = keys.length || otros.has(c.n);
      if (F.ver === 'tengo' && !tiene) continue;
      if (F.ver === 'faltan' && tiene) continue;
      if (F.ver === 'rep' && !keys.some((k) => S.binder[k] > 1)) continue;
      vistas++;
      const num = `<div class="alb-n">#${String(c.n).padStart(3, '0')}</div>`;
      if (!tiene) {
        const r = RARITY[c.rareza] || RARITY.comun;
        h += `<div class="cardwrap"><div class="hueco" style="--glow:${r.glow}"><b>#${String(c.n).padStart(3, '0')}</b><span class="h-q">?</span><span class="h-r">${r.label}</span><span>${EL_ICON[c.elemento] || ''}</span></div></div>`;
        continue;
      }
      if (!keys.length) { h += cardHTML(String(c.n), num + `<div class="slab">🏅 En vitrina o gradeo</div>`); continue; }
      for (const id of keys) {
        const ci = cardInfo(id), canGrade = ci.rarity !== 'comun' && ci.rarity !== 'trofeo';
        h += cardHTML(id, num + `<div class="c-qty">x${S.binder[id]}</div>${ci.rarity !== 'trofeo' ? tendHTML(id) : ''}${canGrade ? `<button class="mini" data-grade="${id}">🏅 Gradear</button>` : ''}${ci.rarity !== 'trofeo' ? `<button class="mini sec" data-mesa="${id}">A la mesa · ~$${singleValue(id)}</button>` : ''}`);
      }
    }
    h += `</div>`;
    if (!vistas) h += `<p class="muted">No hay cartas con esos filtros.</p>`;
    const navTengo = CARTAS_NAVIDAD.filter((c) => S.binder[c.n] || otros.has(c.n)).length;
    if ((TEMP || navTengo) && F.ver === 'todas' && !F.rar && !F.el && !F.fam) { // la temporada se ve sin filtros
      h += `<h4>🎄 Temporada Navidad · ${navTengo}/${CARTAS_NAVIDAD.length}</h4><p class="muted" style="margin:0 0 8px">${TEMP ? `Solo salen en el Sobre Navideño · quedan ${diasRestantes(TEMP)} días` : 'La temporada terminó: estas cartas ya no salen'}</p><div class="grid alb-grid">`;
      for (const c of CARTAS_NAVIDAD) {
        const r = RARITY[c.rareza];
        if (S.binder[c.n]) h += cardHTML(String(c.n), `<div class="alb-n">${c.numero.split('/')[0]}</div><div class="c-qty">x${S.binder[c.n]}</div><button class="mini" data-grade="${c.n}">🏅 Gradear</button><button class="mini sec" data-mesa="${c.n}">A la mesa · ~$${singleValue(String(c.n))}</button>`);
        else if (otros.has(c.n)) h += cardHTML(String(c.n), `<div class="alb-n">${c.numero.split('/')[0]}</div><div class="slab">🏅 En vitrina o gradeo</div>`);
        else h += `<div class="cardwrap"><div class="hueco nav" style="--glow:${r.glow}"><b>${c.numero.split('/')[0]}</b><span class="h-q">❄</span><span class="h-r">${r.label}</span></div></div>`;
      }
      h += `</div>`;
    }
    }
  } else if (phoneTab === 'mesa') {
    h += `<p class="muted">Pon tus cartas repetidas a la venta. Los clientes que buscan sueltas las compran si el precio les parece justo. Mercado de sueltas hoy: <b>${Math.round((S.cardMk || 1) * 100)}%</b> del valor normal.</p>`;
    if (EV().viral) h += `<div class="row evento"><div class="grow">🔥 <b>Hoy las cartas de ${EV().nombre} valen el doble</b><br><span class="muted">Si tienes repetidas de esa familia, es buen día para venderlas</span></div></div>`;
    if (EV().id === 'torneo') h += `<div class="row evento"><div class="grow">🏆 <b>Hay torneo este fin</b><br><span class="muted">Los jugadores pagan más por cartas del elemento de su mazo</span></div></div>`;
    h += `<h4>En la mesa (${S.mesa.length}/6)</h4>`;
    if (!S.mesa.length) h += `<p class="muted">La mesa está vacía. Elige abajo qué cartas poner a la venta.</p>`;
    h += `<div class="grid">`;
    S.mesa.forEach((it, i) => {
      const v = singleValue(it.id);
      h += cardHTML(it.id, `<div class="mesa-precio"><button class="mini" data-mp="${i}" data-d="-1">−</button><b>$${it.price}</b><button class="mini" data-mp="${i}" data-d="1">+</button></div><div class="muted" style="font-size:11px;text-align:center">Vale ~$${v}</div>${probHTML(it)}${tendHTML(it.id)}<button class="mini sec" data-quitar="${i}">Regresar al álbum</button>`);
    });
    h += `</div>`;
    // llenar la mesa desde aquí mismo: primero las repetidas, luego las que solo tienes una
    const libres = 6 - S.mesa.length;
    if (libres > 0) {
      const ids = Object.keys(S.binder).filter((id) => S.binder[id] > 0 && cardInfo(id) && cardInfo(id).rarity !== 'trofeo');
      const rep = ids.filter((id) => S.binder[id] > 1).sort((a, b) => singleValue(b) - singleValue(a));
      const unicas = ids.filter((id) => S.binder[id] === 1).sort((a, b) => singleValue(b) - singleValue(a));
      h += `<h4>Poner cartas en la mesa (${libres} lugar${libres > 1 ? 'es' : ''} libre${libres > 1 ? 's' : ''})</h4>`;
      if (rep.length) {
        h += `<div class="row"><div class="grow"><b>Tus repetidas</b><br><span class="muted">Te quedas con 1 de cada una en tu álbum</span></div><button data-llenarmesa>Llenar con las más valiosas</button></div><div class="grid">`;
        rep.slice(0, 18).forEach((id) => { h += cardHTML(id, `<div class="c-qty">x${S.binder[id]}</div><button class="mini" data-mesa="${id}">A la mesa · ~$${singleValue(id)}</button>`); });
        h += `</div>`;
      } else h += `<p class="muted">No tienes cartas repetidas. Abre sobres en ✨ Sobres para conseguir más.</p>`;
      if (unicas.length) {
        h += `<details class="mesa-unicas"><summary>Ver cartas que solo tienes una (${unicas.length})</summary><p class="muted">Si la vendes, sale de tu álbum.</p><div class="grid">`;
        unicas.slice(0, 18).forEach((id) => { h += cardHTML(id, `<button class="mini sec" data-mesa="${id}">A la mesa · ~$${singleValue(id)}</button>`); });
        h += `</div></details>`;
      }
    }
  } else if (phoneTab === 'juego') {
    const d = S.duelos || { g: 0, p: 0 };
    h += `<p class="muted">Récord de duelos: <b>${d.g}</b> ganados · <b>${d.p}</b> perdidos${S.trofeos ? ` · 🏆 ${S.trofeos} torneo(s) ganado(s)` : ''}</p>`;
    h += regalosHTML();
    h += `<h4>Mesas de juego</h4>`;
    if (!S.mesasJuego) h += `<div class="row locked"><div class="grow">🎲 Aún no tienes mesas. Se compran en 🛠️ Mejoras cuando abras la Sala 2 (nivel ${MESA_JUEGO.level}).</div></div>`;
    else {
      tables.forEach((t, i) => { if (!t) return; const n = t.sit.filter(Boolean).length, jug = t.sit.some((c) => c && c.state === 'playing');
        h += `<div class="row"><div class="grow">🎲 Mesa ${i + 1}: ${jug ? 'partida en curso' : n ? '1 jugador esperando rival — ve y rétalo ⚔️' : 'libre'}</div></div>`; });
      const mood = S.precioMesa <= 5 ? '😄 Todos juegan' : S.precioMesa <= 7 ? '😕 Algunos se van' : '😡 Casi nadie juega';
      h += `<div class="row"><div class="grow"><b>Cobro por partida</b><br><span class="muted">${mood}</span></div><button data-pm="-1">−</button><b class="price">$${S.precioMesa}</b><button data-pm="1">+</button></div>`;
    }
    h += `<h4>Torneo</h4>`;
    if (!S.mesasJuego) h += `<div class="row locked"><div class="grow">🏆 Para organizar torneos necesitas una mesa de juego</div></div>`;
    else if (!torneoHoy()) h += `<div class="row"><div class="grow">🏆 <b>Organizar un torneo hoy</b><br><span class="muted">Pones $${TORNEO.cost} en premios. Llegan más jugadores y cada uno paga $${TORNEO.inscripcion} de inscripción. Tú juegas 3 rondas: si ganas, te llevas 2 sobres Premium.</span></div><button data-torneo>$${TORNEO.cost}</button></div>`;
    else if (S.torneoHecho) h += `<div class="row"><div class="grow">🏆 El torneo de hoy ya terminó. Organiza otro mañana.</div></div>`;
    else h += `<div class="row evento"><div class="grow">🏆 <b>Torneo en curso · ${RONDAS_TORNEO[S.torneoRonda || 0]}</b><br><span class="muted">Rival cada vez más difícil</span></div><button data-jtorneo>Jugar</button></div>`;
    h += `<h4>Duelo de práctica</h4><div class="row"><div class="grow">⚔️ Prueba tu mazo contra un rival fácil<br><span class="muted">Gana la carta con más poder: ataque + mitad de la defensa. Ventaja de elemento +25: Fuego › Aire › Tierra › Agua › Fuego, y Luz ⇄ Sombra.</span></div><button data-practica>Jugar</button></div>`;
    const mazo = miMazo();
    h += `<h4>Mi mazo (${mazo.length}/5) ${S.mazo && S.mazo.length ? '' : '<span class="muted">· automático con tus 5 mejores</span>'}</h4>`;
    if (mazo.length) h += `<div class="mazo">${mazo.map((k) => cardHTML(k, `<div class="muted" style="font-size:11px;text-align:center">Poder ${poder(k).total}</div>`)).join('')}</div>`;
    else h += `<p class="muted">Abre sobres para tener criaturas con qué jugar.</p>`;
    const opciones = Object.keys(S.binder).filter((k) => jugable(k)).sort((a, b) => poder(b).total - poder(a).total);
    if (opciones.length > 5) {
      h += `<p class="muted">Toca cartas para armar tu mazo (máximo 5). ${S.mazo && S.mazo.length ? '<button class="mini sec" data-mazoauto>Volver a automático</button>' : ''}</p><div class="mini-grid">`;
      for (const k of opciones) { const i = cardInfo(k); h += `<div class="pick ${mazo.includes(k) && S.mazo && S.mazo.length ? 'on' : ''}" data-pick="${k}">${window.carta2(i.c, { brillante: i.brill, lazy: true })}<span class="pw">${EL_NOM[i.c.elemento] || ''} · ${poder(k).total}</span></div>`; }
      h += `</div>`;
    }
  } else if (phoneTab === 'show') {
    h += showTabHTML();
  } else if (phoneTab === 'tienda') {
    const amb = ambiente(S), btn = (what, cost, ok = true) => `<button data-buy="${what}" ${ok ? '' : 'disabled'}>$${cost}</button>`;
    h += `<p><b>${S.shopName}</b> · Día ${S.day} · Nivel ${S.level} · Dinero $${S.money}</p>`;
    h += `<h4>Ambiente de la tienda · ${amb}/${AMB_MAX}</h4><div class="albar"><i style="width:${(100 * amb / AMB_MAX).toFixed(0)}%"></i></div>`;
    h += `<p class="muted">Con más ambiente llegan clientes más seguido y aguantan más en la fila.</p>`;
    h += `<h4>Ampliar el local</h4>`;
    if (S.ampliado) h += `<div class="row"><div class="grow">✅ <b>Sala 2</b> abierta · al fondo, a la derecha del mural</div></div>`;
    else if (S.level >= AMPLIACION.level) h += `<div class="row"><div class="grow">🧱 <b>Abrir la Sala 2</b><br><span class="muted">Espacio para 2 estantes más, sillones y arcade. Llegan más clientes a la vez.</span></div>${btn('amp', AMPLIACION.cost)}</div>`;
    else h += `<div class="row locked"><div class="grow">🔒 <b>Sala 2</b> · se desbloquea en el nivel ${AMPLIACION.level} · $${AMPLIACION.cost}</div></div>`;
    if (S.ampliado) for (const [i, cost] of Object.entries(EXTRA_SHELVES)) {
      const n = +i === 3 ? 'izquierdo' : 'derecho';
      h += S.extraShelves.includes(+i) ? `<div class="row"><div class="grow">✅ Estante ${n} de la Sala 2</div></div>`
        : `<div class="row"><div class="grow">🗄️ <b>Estante ${n}</b> en la Sala 2<br><span class="muted">16 sobres más a la venta</span></div>${btn('shelf:' + i, cost)}</div>`;
    }
    h += `<h4>🗄️ Estantes y acomodo</h4>`;
    for (const [i, e] of Object.entries(ESTANTES_EXTRA)) {
      h += shelves[i] ? `<div class="row"><div class="grow">✅ Estante extra ${+i - 4} en el local</div></div>`
        : S.level >= e.level ? `<div class="row"><div class="grow">🗄️ <b>Estante extra ${+i - 4}</b> para el local<br><span class="muted">16 sobres más a la venta · tú eliges dónde va</span></div>${btn('estante:' + i, e.cost)}</div>`
        : `<div class="row locked"><div class="grow">🔒 Estante extra ${+i - 4} · nivel ${e.level} · $${e.cost}</div></div>`;
    }
    h += `<div class="row"><div class="grow">🛠️ <b>Acomodar muebles</b><br><span class="muted">Mueve y gira tus estantes, la mesa de sueltas y la vitrina. Se hace con la tienda vacía (de noche, al cerrar, es lo ideal).</span></div><button data-acomodar>Acomodar</button></div>`;
    if (S.ampliado) for (let i = 0; i < MESA_JUEGO.max; i++) {
      h += i < S.mesasJuego ? `<div class="row"><div class="grow">✅ Mesa de juego ${i + 1}</div></div>`
        : i === S.mesasJuego ? `<div class="row"><div class="grow">🎲 <b>Mesa de juego ${i + 1}</b> en la Sala 2<br><span class="muted">Los jugadores se sientan a jugar y pagan por usarla. Ahí también los puedes retar.</span></div>${btn('mesaJuego', MESA_JUEGO.cost)}</div>` : '';
    }
    for (const d of [...DECOR.filter((x) => !x.poster), null, ...DECOR.filter((x) => x.poster)]) {
      if (d === null) { h += `<h4>Pósters</h4><p class="muted">Tus paredes empiezan vacías: cada póster suma ambiente.</p>`; continue; }
      if (d === DECOR[0]) h += `<h4>Decoración</h4>`;
      const tiene = S.decor.includes(d.id), lock = S.level < d.level ? `🔒 Nivel ${d.level}` : d.sala && !S.ampliado ? '🔒 Necesita la Sala 2' : '';
      h += `<div class="row ${lock && !tiene ? 'locked' : ''}"><div class="grow">${d.icon} <b>${d.name}</b> · +${d.amb} ambiente<br><span class="muted">${tiene ? '✅ Ya lo tienes' : lock || d.desc}</span></div>${tiene || lock ? '' : btn('decor:' + d.id, d.cost)}</div>`;
    }
    if (S.decor.includes('bocina')) h += `<div class="row"><div class="grow">🔊 Música de la bocina</div><button class="sec" data-music>${S.musica ? 'Apagar' : 'Encender'}</button></div>`;
    h += `<h4>Progreso</h4>`;
    h += `<h4>Empleado</h4>`;
    if (S.level >= 5) h += `<div class="row"><div class="grow"><b>Toño</b> · surte los estantes con las cajas de la zona amarilla<br><span class="muted">Sueldo $40 por día (se paga al contratarlo y al abrir cada día)</span></div><button data-hire>${S.empleado ? 'Despedir' : 'Contratar'}</button></div>`;
    else h += `<div class="row locked"><div class="grow">🔒 Desbloqueas a tu primer empleado en el nivel 5</div></div>`;
    h += `<h4>Desbloqueos</h4>`;
    for (const u of UNLOCKS) h += `<div class="row ${S.level >= u.level ? '' : 'locked'}"><div class="grow">${S.level >= u.level ? '✅' : '🔒'} Nivel ${u.level}: ${u.text}</div></div>`;
    h += `<h4>Sonido</h4><div class="row"><div class="grow">🔔 Efectos de sonido (caja, sobres, puerta)</div><button class="sec" data-sonido>${S.sonido === false ? 'Encender' : 'Apagar'}</button></div>`;
    h += `<h4>Respaldo de tu partida</h4><p class="muted">Tu partida se guarda sola en este celular, con una copia de respaldo. Para pasarla a otro cel o navegador, copia tu código y pégalo allá.</p>
      <textarea id="codigoPartida" placeholder="Toca «Generar mi código» y aquí aparece. O pega uno para cargarlo">${codigoVisible}</textarea>
      <div style="display:flex;gap:8px;margin-top:6px;flex-wrap:wrap"><button class="sec" data-exportar>${codigoVisible ? '📋 Copiar otra vez' : '🔑 Generar mi código'}</button>${codigoVisible && navigator.share ? '<button class="sec" data-compartir>📤 Mandármelo</button>' : ''}<button class="sec" data-importar>Cargar código</button></div>`;
    h += `<button class="danger" data-reset>Borrar partida</button>`;
  }
  body.innerHTML = h;
  body.querySelectorAll('[data-carro]').forEach((b) => b.onclick = () => {
    const key = b.dataset.carro, d = +b.dataset.d; carrito[key] = Math.max(0, (carrito[key] || 0) + d); if (!carrito[key]) delete carrito[key];
    if (cajasCarrito() + S.floorBoxes.length + pendingDeliveries.length > 18) { carrito[key]--; if (!carrito[key]) delete carrito[key]; toast('No caben más cajas en la zona de entregas', 'warn'); }
    sfx('tecla'); const pb = document.getElementById('phoneBody'), top = pb.scrollTop; renderPhone(); pb.scrollTop = top;
  });
  body.querySelectorAll('[data-pagar]').forEach((b) => b.onclick = pagarCarrito);
  body.querySelectorAll('[data-logro]').forEach((b) => b.onclick = () => cobrarLogro(b.dataset.logro));
  body.querySelectorAll('[data-abrircarpeta]').forEach((b) => b.onclick = () => { closePhone(); abrirCarpeta(); });
  body.querySelectorAll('[data-exclusivo]').forEach((b) => b.onclick = comprarExclusivo);
  body.querySelectorAll('[data-fiada]').forEach((b) => b.onclick = cajaFiada);
  body.querySelectorAll('[data-price]').forEach((b) => b.onclick = () => {
    const k = b.dataset.price; S.prices[k] = Math.max(0.5, Math.round((S.prices[k] + +b.dataset.d) * 2) / 2); refreshAllShelves(); save(); renderPhone();
  });
  body.querySelectorAll('[data-open]').forEach((b) => b.onclick = () => openPack(b.dataset.open));
  body.querySelectorAll('[data-sbt]').forEach((b) => b.onclick = () => { S.sobreSel = b.dataset.sbt; sfx('flip'); renderPhone(); });
  body.querySelectorAll('[data-sbc]').forEach((b) => b.onclick = () => comprarSobres(S.sobreSel, +b.dataset.sbc));
  body.querySelectorAll('[data-sbabrir]').forEach((b) => b.onclick = () => comprarYAbrir(S.sobreSel));
  body.querySelectorAll('[data-af]').forEach((sl) => sl.onchange = () => { albumF[sl.dataset.af] = sl.value; renderPhone(); });
  body.querySelectorAll('[data-grade]').forEach((b) => b.onclick = () => gradeCard(b.dataset.grade));
  body.querySelectorAll('[data-mesa]').forEach((b) => b.onclick = () => addToMesa(b.dataset.mesa));
  body.querySelectorAll('[data-llenarmesa]').forEach((b) => b.onclick = () => {
    const rep = Object.keys(S.binder).filter((id) => S.binder[id] > 1 && cardInfo(id) && cardInfo(id).rarity !== 'trofeo').sort((a, x) => singleValue(x) - singleValue(a));
    let n = 0; for (const id of rep) { if (S.mesa.length >= 6) break; S.binder[id]--; S.mesa.push({ id, price: round05(singleValue(id)) }); n++; }
    if (!n) return; refreshMesa(); save(); const top = document.getElementById('phoneBody').scrollTop; renderPhone(); document.getElementById('phoneBody').scrollTop = top;
    toast(`🃏 Pusiste ${n} carta${n > 1 ? 's' : ''} en la mesa. Ajusta el precio con − y +`);
  });
  body.querySelectorAll('[data-quitar]').forEach((b) => b.onclick = () => {
    const [it] = S.mesa.splice(+b.dataset.quitar, 1); if (it) S.binder[it.id] = (S.binder[it.id] || 0) + 1; refreshMesa(); save(); renderPhone();
  });
  body.querySelectorAll('[data-mp]').forEach((b) => b.onclick = () => {
    const it = S.mesa[+b.dataset.mp]; if (!it) return;
    const step = it.price < 10 ? 0.5 : it.price < 50 ? 1 : 5;
    it.price = round05(it.price + step * +b.dataset.d); refreshMesa(); save(); renderPhone();
  });
  body.querySelectorAll('[data-hire]').forEach((b) => b.onclick = () => {
    if (!S.empleado && S.sueldoDia !== S.day) {
      if (S.money < 40) return toast('Necesitas $40 para pagarle el día a Toño', 'warn');
      S.money = Math.round((S.money - 40) * 100) / 100; day.stats.spent += 40; day.stats.sueldo = 40; S.sueldoDia = S.day;
    }
    S.empleado = !S.empleado; syncWorker(); save(); renderPhone();
    toast(S.empleado ? '👷 Toño empieza a trabajar: surte los estantes solo (ya se le pagó el día: $40)' : 'Toño dejó la tienda. El sueldo de hoy ya estaba pagado.');
  });
  body.querySelectorAll('[data-pm]').forEach((b) => b.onclick = () => { S.precioMesa = Math.max(1, Math.min(10, S.precioMesa + +b.dataset.pm)); save(); renderPhone(); });
  body.querySelectorAll('[data-torneo]').forEach((b) => b.onclick = organizarTorneo);
  body.querySelectorAll('[data-jtorneo]').forEach((b) => b.onclick = jugarTorneo);
  body.querySelectorAll('[data-practica]').forEach((b) => b.onclick = duelPractica);
  body.querySelectorAll('[data-regalo]').forEach((b) => b.onclick = () => { const t = b.dataset.regalo; if (S.sobresRegalo[t] > 0) { S.sobresRegalo[t]--; openPack(t, true); } });
  body.querySelectorAll('[data-mision]').forEach((b) => b.onclick = () => cobrarMision(+b.dataset.mision));
  body.querySelectorAll('[data-racha]').forEach((b) => b.onclick = () => { closePhone(); mostrarRacha(); });
  body.querySelectorAll('[data-sonido]').forEach((b) => b.onclick = () => { S.sonido = !S.sonido; save(); renderPhone(); });
  body.querySelectorAll('[data-exportar]').forEach((b) => b.onclick = () => {
    let code; try { code = exportarCodigo(); } catch (e) { return toast('No se pudo generar el código: ' + (e && e.message || e), 'warn', 6000); }
    codigoVisible = code; const pb = document.getElementById('phoneBody'), top = pb.scrollTop; renderPhone(); pb.scrollTop = top;
    const ta = document.getElementById('codigoPartida'); if (ta) ta.value = code;
    const noCopio = () => toast('Tu código está en la caja de texto: mantén presionado → Seleccionar todo → Copiar', 'gold', 5000);
    try { if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(code).then(() => toast('📋 Código copiado. Guárdalo en tus notas o mándatelo por WhatsApp'), noCopio); else noCopio(); } catch (e) { noCopio(); }
  });
  body.querySelectorAll('[data-compartir]').forEach((b) => b.onclick = () => { navigator.share({ title: 'Mi partida de Criaturas TCG', text: codigoVisible }).catch(() => {}); });
  body.querySelectorAll('[data-importar]').forEach((b) => b.onclick = () => {
    const code = document.getElementById('codigoPartida').value;
    if (!code.trim()) return toast('Pega primero un código en la caja de texto', 'warn');
    if (!confirmReset()) return;
    resetArmed = 0; // cada intento vuelve a pedir confirmación
    if (importarCodigo(code)) { b.disabled = true; toast('✅ Partida cargada. Reiniciando…', 'gold'); setTimeout(() => location.reload(), 900); } else toast('Ese código no es válido', 'warn');
  });
  body.querySelectorAll('[data-mazoauto]').forEach((b) => b.onclick = () => { S.mazo = []; save(); renderPhone(); });
  body.querySelectorAll('[data-pick]').forEach((b) => b.onclick = () => {
    const k = b.dataset.pick; let m = S.mazo && S.mazo.length ? [...S.mazo] : [];
    if (m.includes(k)) m = m.filter((x) => x !== k);
    else if (m.some((x) => base(x) === base(k))) return toast('Ya tienes esa carta en tu mazo (la normal y la brillante cuentan como la misma)', 'warn');
    else if (m.length < 5) m.push(k); else return toast('Tu mazo ya tiene 5. Quita una primero.', 'warn');
    S.mazo = m; save(); const top = document.getElementById('phoneBody').scrollTop; renderPhone(); document.getElementById('phoneBody').scrollTop = top;
  });
  bindShowTab(body);
  body.querySelectorAll('[data-buy]').forEach((b) => b.onclick = () => buy(b.dataset.buy));
  body.querySelectorAll('[data-acomodar]').forEach((b) => b.onclick = () => entrarAcomodo());
  body.querySelectorAll('[data-music]').forEach((b) => b.onclick = () => { S.musica = !S.musica; S.musica ? startMusic() : stopMusic(); save(); renderPhone(); });
  body.querySelectorAll('[data-reset]').forEach((b) => b.onclick = () => { if (confirmReset()) { importando = true; try { localStorage.removeItem(SAVE_KEY); localStorage.removeItem(BACKUP_KEY); } catch (e) {} location.reload(); } });
}
function addToMesa(id) {
  if (!S.binder[id]) return;
  if (S.mesa.length >= 6) return toast('La mesa ya tiene 6 cartas', 'warn');
  S.binder[id]--; if (!S.binder[id]) delete S.binder[id];
  S.mesa.push({ id, price: round05(singleValue(id)) }); refreshMesa(); save();
  const pb = document.getElementById('phoneBody'), top = pb.scrollTop; renderPhone(); pb.scrollTop = top;
  toast('🃏 Carta puesta en la mesa de sueltas');
}
let resetArmed = 0;
function confirmReset() { if (Date.now() - resetArmed < 3000) return true; resetArmed = Date.now(); toast('Toca otra vez para confirmar', 'warn'); return false; }
const RARITY_IDX = (id) => RARITY_ORDER.indexOf(cardInfo(id).rarity);

// caja registradora (cobro con cambio)
{
  const wrap = document.getElementById('cbDenoms');
  const btn = (v) => `<button class="denom ${v >= 20 ? 'billete' : 'moneda'}" data-v="${v}">${v < 1 ? v * 100 + '¢' : '$' + v}</button>`;
  wrap.innerHTML = `<div class="cb-fila billetes"><span>Billetes</span>${DENOMS.filter((v) => v >= 20).map(btn).join('')}</div><div class="cb-fila monedas"><span>Monedas</span>${DENOMS.filter((v) => v < 20).map(btn).join('')}</div>`;
  wrap.querySelectorAll('[data-v]').forEach((b) => b.addEventListener('click', () => giveDenom(+b.dataset.v)));
  document.getElementById('cbBorrar').onclick = () => { if (cobro) { cobro.given = 0; renderCobro(); } };
  document.getElementById('cbOk').onclick = confirmCobro;
  const tk = document.getElementById('cbTeclas');
  tk.innerHTML = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '.', '0', 'borrar'].map((t) => `<button class="tecla" data-t="${t}">${t === 'borrar' ? '⌫' : t}</button>`).join('');
  tk.querySelectorAll('[data-t]').forEach((b) => b.addEventListener('pointerdown', (e) => { e.preventDefault(); teclear(b.dataset.t); }));
  document.getElementById('cbCobrarT').onclick = cobrarTarjeta;
}

// apertura de sobre
const opening = document.getElementById('opening');
// Nivel de emoción de una carta: 0 normal · 1 rara · 2 despertar/arte · 3 día de muertos/míticas (la brillante sube uno)
function nivelEmocion(id) {
  const r = RARITY_IDX(id), info = cardInfo(id);
  if (info.rarity === 'trofeo') return 2;
  if (info.rarity === 'navidad') return 1; if (info.rarity === 'navidad_rara') return 2; if (info.rarity === 'navidad_epica') return 3; if (info.rarity === 'navidad_ilustracion') return 3;
  const n = r >= 5 ? 3 : r >= 3 ? 2 : r >= 2 ? 1 : 0;
  return Math.min(3, n + (info.brill ? 1 : 0));
}
// Sabor de la explosión según la rareza: rara azul · épica morada · leyenda dorada · navideña roja/verde · ilustración arcoíris
function saborExplosion(id, e) {
  const r = cardInfo(id).rarity;
  if (r === 'navidad_ilustracion') return 'arcoiris';
  if (r && r.startsWith('navidad') && e >= 1) return 'nav';
  return ['', 'rara', 'epica', 'leyenda'][e] || '';
}
const fmt$ = (v) => '$' + (Math.round(v * 100) / 100).toFixed(2).replace(/\.00$/, '');
let apertura = null;
function showOpening(cards, nuevas = [], type = 'origen') {
  // la más rara al final, para que haya suspenso
  const orden = cards.map((id, i) => ({ id, nueva: nuevas[i], e: nivelEmocion(id), r: RARITY_IDX(id) + (cardInfo(id).brill ? 0.5 : 0), v: singleValue(id) }))
    .sort((a, b) => a.e - b.e || a.r - b.r);
  const pk = PACKS[type] || PACKS.origen, wrap = document.getElementById('openCards'), sobre = document.getElementById('openPack');
  opening.hidden = false; opening.className = 'f-sobre'; wrap.innerHTML = '';
  document.getElementById('openHint').textContent = 'Desliza el dedo por la orilla para rasgarlo ✂️';
  document.getElementById('revealAll').textContent = 'Saltar ⏭';
  document.getElementById('openTotal').innerHTML = '';
  sobre.hidden = false; sobre.className = 'sobre ' + type; sobre.style.removeProperty('--corte');
  sobre.innerHTML = `<div class="sobre-tapa"><img src="${pk.art}" alt=""></div><div class="sobre-cuerpo"><img src="${pk.art}" alt=""></div><div class="sobre-corte"></div>`;
  const ap = apertura = { orden, i: -1, total: 0, pk, type, abierto: false, listo: false };
  // ---- 1. rasgar el sobre (deslizar por la orilla; un toque también lo abre)
  let x0 = null, maxDx = 0;
  const abrir = () => {
    if (ap.abierto) return; ap.abierto = true;
    sobre.style.setProperty('--corte', 1); sobre.classList.add('rompiendo'); sfx('rip'); vibrar(30);
    setTimeout(armarMazo, 600);
  };
  sobre.onpointerdown = (ev) => { x0 = ev.clientX; maxDx = 0; try { sobre.setPointerCapture(ev.pointerId); } catch (e) {} };
  sobre.onpointermove = (ev) => {
    if (x0 === null || ap.abierto) return;
    maxDx = Math.max(maxDx, Math.abs(ev.clientX - x0));
    const p = Math.min(1, maxDx / (sobre.clientWidth * 0.75)); sobre.style.setProperty('--corte', p);
    if (p >= 1) abrir();
  };
  sobre.onpointerup = () => { if (x0 === null) return; const toque = maxDx < 10; x0 = null; if (toque || maxDx > sobre.clientWidth * 0.35) abrir(); else sobre.style.setProperty('--corte', 0); };
  // ---- 2. el mazo: una carta a la vez
  function armarMazo() {
    if (ap.listo || apertura !== ap) return;
    sobre.hidden = true; opening.className = 'f-mazo';
    document.getElementById('openHint').textContent = 'Desliza la carta para ver la siguiente · la mejor va al final';
    wrap.innerHTML = '';
    orden.forEach((o, k) => {
      const info = cardInfo(o.id), r = RARITY[info.rarity] || RARITY.comun;
      const el = document.createElement('div'); el.className = 'mazo-carta ' + type; el.dataset.k = k;
      el.style.setProperty('--glow', r.glow); el.style.zIndex = 50 - k; el.style.setProperty('--pila', Math.min(k, 4));
      el.innerHTML = `<div class="back"><img src="${pk.art}" alt=""></div><div class="front">${window.carta2(info.c, { brillante: info.brill, lazy: false })}</div>`
        + (o.nueva ? '<span class="sello-nueva">¡NUEVA!</span>' : '')
        + `<div class="carta-valor"><small>${o.e >= 1 ? r.label + (info.brill ? ' ✦' : '') : 'Valor'}</small><b>${fmt$(o.v)}</b></div>`;
      wrap.appendChild(el);
      deslizable(el);
    });
    actualizarTotal();
    siguienteCarta();
  }
  function actualizarTotal() {
    const vistas = ap.i + 1;
    document.getElementById('openTotal').innerHTML = `<span>Carta ${Math.max(1, Math.min(vistas, orden.length))} de ${orden.length}</span><b>Total del sobre: ${fmt$(ap.total)}</b>`;
  }
  function siguienteCarta() {
    if (ap.listo) return;
    ap.i++;
    if (ap.i >= orden.length) return resumen();
    actualizarTotal();
    const o = orden[ap.i], el = wrap.querySelector(`[data-k="${ap.i}"]`);
    el.classList.add('actual');
    const voltear = () => {
      if (el.classList.contains('up') || ap.listo) return;
      el.classList.remove('suspenso'); el.classList.add('up', 'e' + o.e);
      ap.total += o.v; actualizarTotal();
      sfx(['flip', 'r1', 'r2', 'r3'][o.e]);
      const sab = saborExplosion(o.id, o.e);
      if (sab) explotar(sab, o.e);
      if (o.nueva) el.classList.add('con-sello');
      const card = el.querySelector('.c2'); if (card && window.inclinarCarta && o.e >= 1) setTimeout(() => window.inclinarCarta(card), 600);
    };
    el._voltear = voltear;
    if (o.e >= 1) { el.classList.add('suspenso'); sfx('flip'); el._t = setTimeout(voltear, 650 + o.e * 250); } // tiembla y se asoma el brillo antes de voltearse
    else voltear();
  }
  function deslizable(el) {
    let sx = null, dx = 0;
    el.onpointerdown = (ev) => { if (!el.classList.contains('actual')) return; sx = ev.clientX; dx = 0; el.style.transition = 'none'; try { el.setPointerCapture(ev.pointerId); } catch (e) {} };
    el.onpointermove = (ev) => { if (sx === null) return; dx = ev.clientX - sx; el.style.transform = `translateX(${dx}px) rotate(${dx / 18}deg)`; };
    el.onpointerup = () => {
      if (sx === null) return; sx = null; el.style.transition = '';
      if (!el.classList.contains('up')) { clearTimeout(el._t); el._voltear(); el.style.transform = ''; return; } // tocar durante el suspenso la voltea ya
      if (Math.abs(dx) > 50 || Math.abs(dx) < 8) lanzar(el, dx < 0 ? -1 : 1); else el.style.transform = '';
    };
  }
  function lanzar(el, dir) {
    el.classList.remove('actual'); el.classList.add('fuera'); el.style.transform = `translateX(${dir * 120}vw) rotate(${dir * 35}deg)`;
    sfx('flip'); setTimeout(() => { el.style.visibility = 'hidden'; }, 380);
    siguienteCarta();
  }
  // ---- 3. resumen en abanico con el total contra el precio
  function resumen() {
    if (ap.listo) return; ap.listo = true;
    opening.className = 'f-resumen';
    const n = orden.length, gan = ap.total - pk.cost;
    document.getElementById('openHint').textContent = orden.some((o) => o.nueva) ? `${orden.filter((o) => o.nueva).length} carta(s) nueva(s) para tu álbum` : 'Ninguna nueva esta vez, pero las repetidas se venden en la mesa';
    wrap.innerHTML = '<div class="abanico"></div>';
    const ab = wrap.firstChild;
    orden.forEach((o, k) => {
      const info = cardInfo(o.id), r = RARITY[info.rarity] || RARITY.comun;
      const el = document.createElement('div'); el.className = 'ab-carta' + (o.e >= 1 ? ' wow' : '') + (o.nueva ? ' es-nueva' : '');
      const ang = (k - (n - 1) / 2) * 9;
      el.style.setProperty('--ang', ang + 'deg'); el.style.setProperty('--glow', r.glow); el.style.animationDelay = (k * 0.06) + 's';
      el.innerHTML = window.carta2(info.c, { brillante: info.brill, lazy: false }) + (o.nueva ? '<span class="tagNueva">NUEVA</span>' : '') + `<span class="ab-v">${fmt$(o.v)}</span>`;
      ab.appendChild(el);
    });
    document.getElementById('openTotal').innerHTML = `<b>Este sobre valió ${fmt$(ap.total)}</b><span>Precio del sobre ${fmt$(pk.cost)} · <em class="${gan >= 0 ? 'gana' : 'pierde'}">${gan >= 0 ? '▲ ganaste ' : '▼ '}${fmt$(Math.abs(gan))}</em></span>`;
    document.getElementById('revealAll').textContent = 'Saltar ⏭';
    if (gan >= 0) sfx('coin');
  }
  ap.resumen = resumen; ap.abrir = abrir;
}
function vibrar(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {} }
// Explosión de luz a pantalla completa. Crece según la rareza.
function explotar(sabor, e) {
  const fx = document.getElementById('openFx'); fx.className = ''; void fx.offsetWidth; fx.className = 'fx-' + sabor;
  fx.innerHTML = '';
  if (sabor === 'leyenda' || sabor === 'nav' || sabor === 'arcoiris' || e >= 3) {
    const cols = sabor === 'nav' ? ['#e23b3b', '#2fbf71', '#fff', '#ffd23d'] : sabor === 'arcoiris' ? ['#ff5e7e', '#ffd23d', '#3ddc97', '#6cb8ff', '#b388ff'] : ['#ffd23d', '#fff3b0', '#ff9f1c', '#fff'];
    for (let k = 0; k < (e >= 3 ? 46 : 26); k++) {
      const c = document.createElement('i'); c.className = sabor === 'nav' ? 'copo' : 'confeti';
      c.style.left = (Math.random() * 100) + '%'; c.style.background = sabor === 'nav' && k % 3 === 0 ? '#fff' : cols[k % cols.length];
      c.style.animationDelay = (Math.random() * 0.5) + 's'; c.style.animationDuration = (1.4 + Math.random() * 1.2) + 's'; c.style.setProperty('--dx', (Math.random() * 120 - 60) + 'px');
      fx.appendChild(c);
    }
  }
  if (e >= 3) vibrar([60, 40, 140]); else if (e >= 2) vibrar(50);
  clearTimeout(fx._t); fx._t = setTimeout(() => { fx.className = ''; fx.innerHTML = ''; }, 2600);
}
document.getElementById('revealAll').onclick = () => { // «Saltar»: directo al resumen
  if (!apertura) return;
  if (!apertura.abierto) { apertura.abierto = true; document.getElementById('openPack').hidden = true; }
  if (!apertura.listo) {
    const mejor = apertura.orden[apertura.orden.length - 1];
    apertura.total = apertura.orden.reduce((t, o) => t + o.v, 0);
    apertura.resumen();
    if (mejor.e >= 1) { sfx(['flip', 'r1', 'r2', 'r3'][mejor.e]); const sab = saborExplosion(mejor.id, mejor.e); if (sab) explotar(sab, mejor.e); }
  }
};
document.getElementById('openDone').onclick = () => {
  const ab = opening.querySelector('.abanico');
  const cerrar = () => { opening.hidden = true; opening.className = ''; apertura = null; toastsEnEspera.splice(0).slice(-3).forEach((t, k) => setTimeout(() => toast(...t), 300 + k * 400)); if (volverASobres) { volverASobres = false; openPhone('sobres'); } };
  if (ab && ab.querySelector('.es-nueva')) { opening.classList.add('al-album'); sfx('stock'); setTimeout(cerrar, 650); } else cerrar();
};

// ================= HUD =================
const $ = (id) => document.getElementById(id);
const avisosT = {};
function avisoUnaVez(clave, msg, cadaSeg) { const t = performance.now() / 1000; if (avisosT[clave] && t - avisosT[clave] < cadaSeg) return; avisosT[clave] = t; toast(msg, 'warn', 4000); sfx('warn'); }
const toastsEnEspera = [];
function toast(msg, kind = '', ms = 2200) {
  if (!opening.hidden || !document.getElementById('carpetaFull').hidden) { toastsEnEspera.push([msg, kind, ms]); return; } // no tapar la apertura del sobre: se muestran al cerrarla
  if (!document.getElementById('summary').hidden || !document.getElementById('csRes').hidden) return; // el resumen ya trae la información
  const t = document.createElement('div'); t.className = 'toast ' + kind; t.textContent = msg; $('toasts').appendChild(t);
  setTimeout(() => t.classList.add('out'), ms); setTimeout(() => t.remove(), ms + 400);
}
function floatMoney(txt) { const f = document.createElement('div'); f.className = 'floatmoney'; f.textContent = txt; $('hud').appendChild(f); setTimeout(() => f.remove(), 1200); }
function updateHUD() {
  document.body.classList.toggle('ui-abierta', uiOpen() && $('cobro').hidden);
  $('money').textContent = '$' + S.money.toFixed(2).replace(/\.00$/, '');
  $('lvl').textContent = S.level; $('xpfill').style.width = (100 * S.xp / xpNeeded(S.level)) + '%';
  const mins = 9 * 60 + Math.floor((day.t / DAY_SECONDS) * 12 * 60);
  if (modo === 'show') {
    const m2 = 10 * 60 + Math.floor((show.t / DURACION) * 8 * 60);
    $('clock').textContent = `🎪 ${show.info.nombre} · ${String(Math.floor(m2 / 60)).padStart(2, '0')}:${String(m2 % 60).padStart(2, '0')}`;
    const n = show.gente.filter((v) => v.state === 'espera').length;
    $('queueInfo').textContent = n ? `🙋 ${n} en tu stand` : ''; $('queueInfo').classList.toggle('alert', show.gente.some((v) => v.state === 'espera' && v.paciencia < 10));
    const lbl = actionLabel(target); $('actBtn').classList.toggle('idle', !lbl); $('actLabel').textContent = lbl || ''; $('cross').classList.toggle('hot', !!lbl);
    $('money').textContent = '$' + S.money.toFixed(2).replace(/\.00$/, ''); return;
  }
  if (S.noche) { $('clock').textContent = `🌙 Día ${S.day} · Cerrado · prepara la tienda`; }
  else $('clock').textContent = `Día ${S.day} · ${String(Math.floor(mins / 60)).padStart(2, '0')}:${String(mins % 60).padStart(2, '0')}${day.open ? '' : ' · Cerrado'}${S.evento ? ' · ' + EV().icon : ''}`;
  $('shopTitle').textContent = S.shopName;
  const lbl = actionLabel(target);
  $('actBtn').classList.toggle('idle', !lbl); $('actLabel').textContent = lbl || '';
  $('cross').classList.toggle('hot', !!lbl);
  $('queueInfo').textContent = queue.length ? `🧍 ${queue.length} en la caja` : '';
  $('queueInfo').classList.toggle('alert', queue.length > 0 && queue[0].state === 'queue' && queue[0].patience < 20);
}

// ================= fin del día =================
function endDay() {
  misTimer = 1; checkMisiones(0); // por si alguna se cumplió en el último segundo
  day.ended = true; const s = day.stats;
  for (const k of ['served', 'income', 'exact', 'gradeados']) S.acum[k] = Math.round(((S.acum[k] || 0) + (s[k] || 0)) * 100) / 100;
  if (S.deuda > 0 && S.money >= S.deuda) { S.money = Math.round((S.money - S.deuda) * 100) / 100; s.deudaPagada = S.deuda; S.deuda = 0; }
  let autoMis = 0;
  if (S.misiones) for (let i = 0; i < S.misiones.lista.length; i++) { const m = S.misiones.lista[i]; if (m.hecha && !m.cobrada) { cobrarMision(i, true); autoMis++; } }
  s.autoMis = autoMis;
  track('fin_dia', { dia: S.day, nivel: S.level, ingresos: s.income, clientes: s.served, sin_producto: s.noStock });

  $('toasts').innerHTML = ''; $('summary').hidden = false;
  $('sumBody').innerHTML = `
    ${S.evento ? `<div class="sumrow"><span>Evento del día</span><b>${EV().icon} ${EV().name}</b></div>` : ''}
    ${S.misiones ? `<div class="sumrow"><span>Misiones cumplidas</span><b>${S.misiones.lista.filter((m) => m.hecha).length}/3${s.autoMis ? ` <span class="muted" style="font-weight:400">(${s.autoMis} cobrada${s.autoMis > 1 ? 's' : ''} sola${s.autoMis > 1 ? 's' : ''} al cerrar)</span>` : ''}</b></div>` : ''}
    <div class="sumrow"><span>Clientes atendidos</span><b>${s.served}</b></div>
    <div class="sumrow"><span>Sobres vendidos</span><b>${s.packs}</b></div>
    <div class="sumrow"><span>Cartas sueltas vendidas</span><b>${s.singles}</b></div>
    ${s.partidas ? `<div class="sumrow"><span>Partidas en tus mesas</span><b>${s.partidas}</b></div>` : ''}
    ${s.duelos ? `<div class="sumrow"><span>Duelos jugados</span><b>${s.duelos}</b></div>` : ''}
    <div class="sumrow"><span>Cambio exacto en caja</span><b>${s.exact}</b></div>
    ${s.overpaid ? `<div class="sumrow"><span>Cambio dado de más</span><b class="neg">−$${s.overpaid.toFixed(1)}</b></div>` : ''}

    <div class="sumrow"><span>Ingresos</span><b>$${s.income.toFixed(1)}</b></div>
    <div class="sumrow"><span>Gastos (pedidos, sobres, gradeo${s.sueldo ? ', sueldo de Toño $' + s.sueldo : ''})</span><b>−$${s.spent.toFixed(1)}</b></div>
    ${s.mejoras ? `<div class="sumrow"><span>Mejoras del local</span><b>−$${s.mejoras.toFixed(0)}</b></div>` : ''}
    ${s.premios ? `<div class="sumrow"><span>Misiones y recompensa diaria</span><b class="pos">+$${s.premios.toFixed(1)}</b></div>` : ''}
    ${s.deudaPagada ? `<div class="sumrow"><span>Pagaste la caja fiada</span><b>−$${s.deudaPagada.toFixed(1)}</b></div>` : ''}
    <div class="sumrow big"><span>Ganancia del día</span><b class="${s.income + s.premios - s.spent - s.mejoras >= 0 ? 'pos' : 'neg'}">$${(s.income + s.premios - s.spent - s.mejoras).toFixed(1)}</b></div>
    <h4>Clientes que se fueron sin comprar</h4>
    <div class="sumrow"><span>😠 No había producto${s.faltaron ? ' (' + Object.entries(s.faltaron).map(([k, n]) => `${PACKS[k].short} ${n}`).join(', ') + ')' : ''}</span><b>${s.noStock}</b></div>
    <div class="sumrow"><span>💸 Precio muy alto</span><b>${s.tooPricey}</b></div>
    <div class="sumrow"><span>⏳ Se cansaron de esperar</span><b>${s.waited}</b></div>`;
}
function entrarNoche() {
  $('summary').hidden = true; S.noche = true; document.body.classList.add('noche');
  for (const c of customers) if (c.state !== 'leave') leave(c, '¡Ya cerraron!');
  $('abrirDia').hidden = false; $('acoNoche').hidden = false; $('abrirDia').textContent = `☀️ Abrir la tienda · Día ${S.day + 1}`;
  toast('🌙 La tienda está cerrada: resurte, pide cajas y acomoda con calma. Cuando estés listo, toca «Abrir la tienda».', 'gold', 6000);
  save();
}
$('prepNoche').onclick = entrarNoche;
$('abrirDia').onclick = () => { $('nextDay').onclick(); };
$('nextDay').onclick = () => {
  S.noche = false; document.body.classList.remove('noche'); $('abrirDia').hidden = true; $('acoNoche').hidden = true; if (acomodo.activo) salirAcomodo();
  S.day++; day.t = 0; day.open = true; day.ended = false; day.spawnTimer = 2; resetDayStats();
  S.prevMarket = { ...S.market };
  S.evento = sortearEvento(S, rng, S.evento);
  S.misiones = nuevasMisiones(S, rng); S.dayStats = null;
  if (S.empleado) { // el sueldo se paga al abrir el día
    if (S.money >= 40) { S.money = Math.round((S.money - 40) * 100) / 100; day.stats.spent += 40; day.stats.sueldo = 40; S.sueldoDia = S.day; }
    else { S.empleado = false; syncWorker(); setTimeout(() => toast('😢 No alcanzó para el sueldo de Toño y se fue. Puedes volver a contratarlo en 🛠️ Mejoras.', 'warn', 6000), 1500); }
  }
  revisarInvitacion(true);
  const ev = EV();
  const avisos = [];
  for (const k of Object.keys(PACKS)) {
    S.market[k] = round05(PACKS[k].market * (0.8 + rng() * 0.45) * ((ev.market || {})[k] || 1) * (PACKS[k].temporada && !(TEMP && TEMP.sobre === k) ? 0.6 : 1));
    const cambio = (S.market[k] - S.prevMarket[k]) / S.prevMarket[k];
    if (Math.abs(cambio) >= 0.1 && S.level >= PACKS[k].unlock) avisos.push(`${cambio > 0 ? '📈 Subió' : '📉 Bajó'} el ${PACKS[k].name}: mercado $${S.market[k]}`);
  }
  S.cardMk = siguienteMk(S.cardMk || 1, rng);
  S.mkHist = S.mkHist || {}; S.mkHist[S.day] = S.cardMk;
  for (const d of Object.keys(S.mkHist)) if (+d < S.day - 8) delete S.mkHist[d];
  llegaGradeo();
  save();
  $('summary').hidden = true; toast(`☀️ Día ${S.day}: ¡abre la tienda!`, 'gold');
  const d0 = ev.id ? 1500 : 0;
  if (ev.id) setTimeout(() => modo === 'tienda' && toast(`${ev.icon} ${ev.name}: ${ev.desc}`, 'gold', 6500), 1300);
  avisos.forEach((a, i) => setTimeout(() => modo === 'tienda' && toast(a + ' · revisa tus precios', '', 4000), 1500 + d0 + i * 600));
};

// ================= sonido =================
let actx = null;
function sfx(kind) {
  if (S && S.sonido === false) return;
  try {
    actx = actx || new (window.AudioContext || window.webkitAudioContext)();
    const t0 = actx.currentTime;
    const tone = (f, t, dur, type = 'triangle', vol = 0.18, f2 = null) => {
      const o = actx.createOscillator(), g = actx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t0 + t);
      if (f2) o.frequency.exponentialRampToValueAtTime(f2, t0 + t + dur);
      g.gain.setValueAtTime(0.0001, t0 + t); g.gain.exponentialRampToValueAtTime(vol, t0 + t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t0 + t + dur);
      o.connect(g).connect(actx.destination); o.start(t0 + t); o.stop(t0 + t + dur + 0.02);
    };
    const noise = (t, dur, vol, f1, f2, q = 1.2) => {
      const len = Math.floor(actx.sampleRate * dur), buf = actx.createBuffer(1, len, actx.sampleRate), d = buf.getChannelData(0);
      for (let k = 0; k < len; k++) d[k] = Math.random() * 2 - 1;
      const src = actx.createBufferSource(), bp = actx.createBiquadFilter(), g = actx.createGain();
      src.buffer = buf; bp.type = 'bandpass'; bp.Q.value = q; bp.frequency.setValueAtTime(f1, t0 + t); bp.frequency.exponentialRampToValueAtTime(f2, t0 + t + dur);
      g.gain.setValueAtTime(vol, t0 + t); g.gain.exponentialRampToValueAtTime(0.0001, t0 + t + dur);
      src.connect(bp).connect(g).connect(actx.destination); src.start(t0 + t);
    };
    if (kind === 'bip') { tone(1850, 0, 0.09, 'square', 0.06); return; }
    if (kind === 'tecla') { tone(1200, 0, 0.04, 'square', 0.04); return; }
    if (kind === 'pop') { tone(620 + Math.random() * 260, 0, 0.07, 'triangle', 0.1, 900); noise(0, 0.04, 0.12, 2500, 1800); return; }
    if (kind === 'cash') { // caja registradora: cajón + campana "cha-ching"
      noise(0, 0.08, 0.35, 1200, 600); tone(2093, 0.07, 0.5, 'sine', 0.14); tone(2637, 0.12, 0.6, 'sine', 0.12); tone(3136, 0.12, 0.35, 'sine', 0.05);
    } else if (kind === 'rip') { // sobre rompiéndose
      noise(0, 0.32, 0.5, 900, 4200, 0.8); noise(0.12, 0.2, 0.3, 2500, 6000, 0.8);
    } else if (kind === 'flip') { noise(0, 0.09, 0.25, 3000, 1500, 0.9); }
    else if (kind === 'r1') { noise(0, 0.09, 0.25, 3000, 1500, 0.9); tone(1319, 0.05, 0.25, 'sine', 0.1); tone(1760, 0.12, 0.35, 'sine', 0.1); }
    else if (kind === 'r2') { noise(0, 0.09, 0.25, 3000, 1500, 0.9); [784, 988, 1175, 1568].forEach((f, k) => tone(f, 0.05 + k * 0.08, 0.4, 'triangle', 0.13)); noise(0.3, 0.6, 0.08, 6000, 9000, 2); }
    else if (kind === 'r3') { noise(0, 0.12, 0.3, 3000, 1500, 0.9); [523, 659, 784, 1047].forEach((f) => tone(f, 0.08, 1.1, 'sawtooth', 0.05)); [1047, 1319, 1568, 2093].forEach((f, k) => tone(f, 0.25 + k * 0.1, 0.6, 'sine', 0.12)); noise(0.2, 1.0, 0.1, 5000, 10000, 2); }
    else if (kind === 'door') { tone(1319, 0, 0.5, 'sine', 0.07); tone(1047, 0.22, 0.7, 'sine', 0.07); }
    else if (kind === 'coin') { tone(2400, 0, 0.12, 'square', 0.04); tone(3200, 0.04, 0.15, 'sine', 0.05); }
    else {
      const notes = { pick: [300], drop: [180], stock: [520, 660], level: [660, 880, 1100, 1320], warn: [200] }[kind] || [440];
      notes.forEach((f, k) => tone(f, k * 0.07, 0.18, 'triangle', 0.18));
    }
  } catch (e) { /* sin audio */ }
}

// ================= loop =================
let started = false, last = performance.now(), saveTimer = 0;
let perfT = 0, perfFrames = 0, dprLevel = renderer.getPixelRatio();
document.addEventListener('visibilitychange', () => { if (document.hidden && S) save(); last = performance.now(); });
function adaptQuality(dt) {
  // Si el celular no llega a ~40 FPS, baja la resolución interna un escalón (mín. 0.85).
  perfT += dt; perfFrames++;
  if (perfT < 3) return;
  const fps = perfFrames / perfT; perfT = 0; perfFrames = 0;
  if (fps < 40 && dprLevel > 0.85) { dprLevel = Math.max(0.85, dprLevel - 0.25); renderer.setPixelRatio(dprLevel); renderer.setSize(innerWidth, innerHeight); }
}
function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden) { last = now; return; }
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (started) adaptQuality(dt);
  if (started) {
    if (!uiOpen()) {
      // mirar
      const sens = 0.0035;
      player.yaw -= input.lookDX * sens; player.pitch -= input.lookDY * sens;
      player.pitch = Math.max(-1.3, Math.min(1.2, player.pitch));
      // moverse
      let f = input.f, r = input.r;
      if (input.keys.KeyW || input.keys.ArrowUp) f = 1; if (input.keys.KeyS || input.keys.ArrowDown) f = -1;
      if (input.keys.KeyA || input.keys.ArrowLeft) r = -1; if (input.keys.KeyD || input.keys.ArrowRight) r = 1;
      const sp = 3.2 * dt, sy = Math.sin(player.yaw), cy = Math.cos(player.yaw);
      const dx = (-sy * f + cy * r) * sp, dz = (-cy * f - sy * r) * sp;
      if (!collide(player.pos.x + dx, player.pos.z)) player.pos.x += dx;
      if (!collide(player.pos.x, player.pos.z + dz)) player.pos.z += dz;
    }
    input.lookDX = 0; input.lookDY = 0;
    const bob = (Math.abs(input.f) + Math.abs(input.r) > 0.1 || ['KeyW', 'KeyS', 'KeyA', 'KeyD'].some((k) => input.keys[k])) && !uiOpen() ? Math.sin(now / 110) * 0.025 : 0;
    camera.position.set(player.pos.x, 1.62 + bob, player.pos.z);
    camera.rotation.set(player.pitch, player.yaw, 0);

    const pausa = !phone.hidden || uiOpen() || acomodo.activo; // con el teléfono o cualquier ventana abierta, el mundo se detiene
    document.body.classList.toggle('pausa', pausa);
    if (modo === 'show') { if (!pausa) updateShow(dt); target = findTarget(); updateHUD(); saveTimer += dt; if (saveTimer > 10) { saveTimer = 0; save(); } }
    else {
    const esperandoShow = !document.getElementById('csHoy').hidden;
    if (esperandoShow) day.spawnTimer = Math.max(day.spawnTimer, 1);
    if (!day.ended && !esperandoShow && !pausa) {
      day.t += dt;
      if (day.open && day.t >= DAY_SECONDS) { day.open = false; toast('🌙 21:00 — La tienda cerró. Atiende a los últimos clientes.', 'gold', 4000); }
      if (!day.open && customers.length === 0) endDay();
    }
    if (!pausa) { updateCustomers(dt); updateWorker(dt); updateTables(dt); updateRepartidores(dt); }
    checkMisiones(dt);
    if (!rachaMostrada && S.racha && !S.racha.cobrado && S.tutorial >= TUT.length && !uiOpen()) { rachaMostrada = true; setTimeout(() => { if (S.racha.cobrado) return; if (!uiOpen()) mostrarRacha(); else rachaMostrada = false; }, 1500); }
    if (decorAnims.length) { const t = now / 1000; decorAnims.forEach((f) => f(t)); }
    for (const d of [...pendingDeliveries]) {
      if (pausa) break;
      d.t -= dt; if (d.t <= 0) { pendingDeliveries.splice(pendingDeliveries.indexOf(d), 1); if (modo === 'tienda' && scene) llegaRepartidor({ type: d.type, count: d.n || BOX_SIZE }); else { S.floorBoxes.push({ type: d.type, count: d.n || BOX_SIZE }); refreshFloorBoxes(); } }
    }
    checkGrading();
    target = findTarget(); if (acomodo.activo) updateAcomodo();
    actualizarCajaMano(); actualizarFantasma(now); actualizarLetrero(now);
    if (nivelesPendientes.length && !uiOpen() && modo === 'tienda') mostrarNivel(nivelesPendientes.shift());
    updateHUD(); updateTutorial(now);
    saveTimer += dt; if (saveTimer > 10) { saveTimer = 0; save(); }
    }
  }
  if (modo === 'show') { camera.updateMatrixWorld(true); renderer.render(show.hall.scene, camera); }
  else renderer.render(scene, camera);
}

// ================= inicio =================
const saved = load();
if (saved) { $('shopName').value = saved.shopName; $('startBtn').textContent = 'Continuar mi tienda'; }
$('startBtn').onclick = () => {
  const name = ($('shopName').value || '').trim().slice(0, 24) || 'Mi Tienda TCG';
  S = saved ? { ...defaultState(name), ...saved, shopName: name } : defaultState(name);
  if (!saved || !saved.setVer) {
    const habia = saved && Object.keys(saved.binder || {}).length;
    S.binder = {}; S.vitrina = []; S.grading = []; S.setVer = 1;
    if (habia) setTimeout(() => toast('✨ Ya llegaron las cartas reales del Set Origen: tu álbum empieza de nuevo', 'gold', 6000), 11500);
  }
  while (S.shelves.length < 5) S.shelves.push({ type: null, count: 0 });
  S.decor = S.decor || []; S.extraShelves = S.extraShelves || [];
  sanear(S);
  resetDayStats();
  if (S.noche) { day.ended = true; day.open = false; day.t = DAY_SECONDS; setTimeout(() => { document.body.classList.add('noche'); $('abrirDia').hidden = false; $('acoNoche').hidden = false; $('abrirDia').textContent = `☀️ Abrir la tienda · Día ${S.day + 1}`; }, 50); }
  else if (S.dayStats && S.dayT != null) { Object.assign(day.stats, S.dayStats); day.t = Math.min(S.dayT, DAY_SECONDS - 10); } // retoma el día donde se quedó
  asegurarMisiones(); revisarRacha(S);
  if (TEMP && TEMP.id === 'navidad') setTimeout(() => toast(`🎄 ¡Llegó la Navidad! Sobre Navideño con 45 cartas de temporada y 9 criaturas nuevas, solo por ${diasRestantes(TEMP)} días. Pídelo en 📦 Pedidos o ábrelo en ✨ Sobres.`, 'gold', 7000), reiniciada ? 9000 : 2500);
  if (reiniciada) setTimeout(() => toast('🆕 ¡Versión nueva! Como estuvimos haciendo pruebas, todas las tiendas empiezan de cero. ¡Suerte!', 'gold', 7000), 1500);
  if (recuperada) setTimeout(() => toast('🛟 Recuperamos tu partida desde la copia de respaldo', 'gold', 5000), 2500);
  track('inicio', { nivel: S.level, dia: S.day, racha: S.racha.dias, nueva: !saved });
  if (S.enManos && S.enManos.length) { devolverEnManos(S.enManos); S.enManos = []; }
  if (S.torneoEnJuego) { S.torneoEnJuego = false; S.torneoHecho = true; setTimeout(() => toast('🏆 Saliste a mitad de un duelo del torneo: cuenta como retiro', 'warn', 5000), 3000); }
  const retomar = S.csStock && S.csEnCurso && S.cs && S.csEnCurso.dia === S.day && S.cs.dia === S.day ? S.csEnCurso : null;
  if (S.csStock && !retomar) { S.csEnCurso = null; regresarStock(S.csStock); S.csStock = null; S.cs = null; S.csProxima = S.day + 2; setTimeout(() => toast('🎪 El Card Show terminó mientras no estabas. Todo lo que llevabas regresó a tu tienda.', 'gold', 6000), 3000); }
  revisarInvitacion(false);
  buildWorld(); syncWorker(); startMusic();
  if (retomar) setTimeout(() => entrarShow(retomar), 300);
  if (S.tutorial < 5) { player.yaw = 1.68; player.pitch = -0.12; } // empieza mirando la zona amarilla de entregas
  $('start').hidden = true; started = true; document.body.classList.add('playing');
  if (isTouch) { try { document.documentElement.requestFullscreen?.(); screen.orientation?.lock?.('landscape').catch(() => {}); } catch (e) {} }
  if (!uiOpen() && phone.hidden) toast(isTouch ? 'Joystick para caminar · arrastra a la derecha para mirar · botón para interactuar' : 'Mantén clic y arrastra para mirar · WASD o flechas para caminar · E o clic en ✋ para interactuar · Q teléfono', '', 5000);
  if (S.tutorial < 5) setTimeout(() => S.tutorial < 5 && modo === 'tienda' && toast('1) Carga una caja de la zona amarilla  2) Surte un estante  3) Cobra en la caja', 'gold', 6000), 5200);
  save();
};
requestAnimationFrame(tick);

// gancho de pruebas
window.__game = { get S() { return S; }, showOpening, get repartidores() { return repartidores; }, pendingDeliveries, BIN, DELIVERY, get fantasma() { return fantasma; }, get heldBox() { return heldBox; }, get apertura() { return apertura; }, customers, get queue() { return queue; }, player, day,
  spawn: spawnCustomer, act: doAction, setLook(yaw, pitch) { player.yaw = yaw; player.pitch = pitch; }, tp(x, z) { player.pos.set(x, 0, z); },
  get target() { return target; }, comprarSobres, abrirMiSobre, moverMueble, get mesa() { return mesa; }, get TEMP() { return TEMP; }, acomodo, entrarAcomodo, girarAcomodo, colocarAcomodo, salirAcomodo, validarLugar, get musicaShow() { return !!showMusTimer; }, openPhone, openPack, orderBox, endDay, addToMesa, get cobro() { return cobro; }, get albumF() { return albumF; }, abrirCarpeta, cerrarCarpeta, comprarYAbrir, LOGROS, cobrarLogro, logrosPorCobrar, revisarLogros, carrito, pagarCarrito, exclusivoHoy, comprarExclusivo, addXP, nivelesPendientes, giveDenom, confirmCobro, escanear, escanearTodo, teclear, cobrarTarjeta, get worker() { return worker; }, syncWorker, buy, ambiente: () => ambiente(S), get shelves() { return shelves; }, get tables() { return tables; }, get modo() { return modo; }, show, entrarShow, terminarShow, atenderStand, abrirPuesto, accionVenta, accionCompra, revisarInvitacion, mostrarHoyShow, cobrarMision, mostrarRacha, exportarCodigo, importarCodigo, save, load, get duel() { return duel; }, jugarCarta, retarJugador, duelPractica, organizarTorneo, jugarTorneo, gradeCard, sendGrade, checkGrading, gradeResDone, setEvento(e) { S.evento = e; }, singleValue, nextDay: () => $('nextDay').onclick() };
