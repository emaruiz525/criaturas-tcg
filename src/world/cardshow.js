// Escena del Card Show: un salón de convenciones con pasillos y stands.
import * as THREE from 'three';
import { canvasTex, imagePoster, loadImage } from './shop.js';

const lam = (o) => new THREE.MeshLambertMaterial(o);
const ARTE = 'img/cardshow/'; // aquí van las imágenes hechas con ChatGPT (póster, lona, gafete)

function bannerTex(titulo, sub, color, dorado = false) {
  return canvasTex(512, 128, (c, w, h) => {
    c.fillStyle = color; c.fillRect(0, 0, w, h);
    c.strokeStyle = dorado ? '#ffd23d' : '#ffffffaa'; c.lineWidth = 8; c.strokeRect(6, 6, w - 12, h - 12);
    c.fillStyle = dorado ? '#ffd23d' : '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 44px sans-serif'; c.fillText(titulo, w / 2, sub ? 50 : h / 2, w - 30);
    if (sub) { c.font = 'bold 24px sans-serif'; c.fillStyle = '#ffffffcc'; c.fillText(sub, w / 2, 95, w - 30); }
  });
}

// Un stand: mesa con mantel, lona arriba y lugar para el vendedor detrás.
// facing = 1 mira hacia +z (fila del fondo), -1 mira hacia -z (fila de enfrente)
function stand(scene, x, z, facing, color, titulo, sub, dorado) {
  const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = facing === 1 ? 0 : Math.PI;
  const cloth = lam({ color }), wood = lam({ color: '#3b2a1e' });
  const top = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.06, 0.85), lam({ color: '#f2f2f2' })); top.position.y = 0.82; g.add(top);
  const front = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.78, 0.04), cloth); front.position.set(0, 0.42, 0.43); g.add(front);
  for (const sx of [-1.28, 1.28]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.78, 0.85), cloth); side.position.set(sx, 0.42, 0); g.add(side); }
  for (const sx of [-1.4, 1.4]) { const pole = new THREE.Mesh(new THREE.BoxGeometry(0.06, 3.0, 0.06), wood); pole.position.set(sx, 1.5, -1.0); g.add(pole); }
  // lona de dos caras (una por lado) para que se lea bien desde ambos pasillos
  const banM = new THREE.MeshBasicMaterial({ map: bannerTex(titulo, sub, color, dorado) });
  for (const ry of [0, Math.PI]) { const ban = new THREE.Mesh(new THREE.PlaneGeometry(2.8, 0.7), banM); ban.position.set(0, 2.75, -1.0 + (ry ? -0.01 : 0.01)); ban.rotation.y = ry; g.add(ban); }
  // mercancía de adorno: cajitas, fundas y cartas
  const deco = [lam({ color: '#ff7a3d' }), lam({ color: '#d4a017' }), lam({ color: '#e8e8e8' }), lam({ color: '#3b9bff' })];
  for (let i = 0; i < 7; i++) {
    const m = new THREE.Mesh(i % 3 === 0 ? new THREE.BoxGeometry(0.22, 0.3, 0.06) : new THREE.BoxGeometry(0.16, 0.02, 0.22), deco[i % 4]);
    m.position.set(-1.05 + i * 0.35, i % 3 === 0 ? 1.0 : 0.86, 0.05 + (i % 2) * 0.12); if (i % 3 === 0) m.rotation.x = -0.25; g.add(m);
  }
  scene.add(g);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.6, 1.4), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(x, 0.8, z + facing * 0.2); scene.add(hit);
  return {
    group: g, hit,
    col: { minX: x - 1.32, maxX: x + 1.32, minZ: z - 0.45, maxZ: z + 0.45 },
    front: new THREE.Vector3(x, 0, z + facing * 1.05), // donde se para el cliente
    back: new THREE.Vector3(x, 0, z - facing * 0.75), // donde se para el vendedor
    facing,
  };
}

const TEMA_BASE = { cielo: '#2a2440', pared: '#5b5278', piso: ['#3d3566', '#4a4178'], alfombra: '#8e1f2b', techo: '#221c38', arco: '#c0392b', luz: '#fff8e0' };
// Carga la primera imagen que exista de la lista
function primeraTextura(urls, ok) {
  const [u, ...resto] = urls; if (!u) return;
  new THREE.TextureLoader().load(u, (t) => { t.colorSpace = THREE.SRGBColorSpace; ok(t, u); }, undefined, () => primeraTextura(resto, ok));
}
export function buildShowHall(info, shopName, vendedores) {
  const tema = { ...TEMA_BASE, ...(info.tema || {}) }, arte = info.arte || info.id;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(tema.cielo);
  scene.add(new THREE.HemisphereLight('#fff6e8', '#5a5066', 1.7));
  const sun = new THREE.DirectionalLight('#ffffff', 1.0); sun.position.set(3, 10, 6); scene.add(sun);
  const colliders = [], interact = [];

  // piso de alfombra y paredes del salón
  const floorTex = canvasTex(256, 256, (c) => {
    c.fillStyle = tema.piso[0]; c.fillRect(0, 0, 256, 256); c.fillStyle = tema.piso[1];
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) if ((i + j) % 2) c.fillRect(i * 32, j * 32, 32, 32);
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(8, 5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), lam({ map: floorTex })); floor.rotation.x = -Math.PI / 2; scene.add(floor);
  // pasillo central con alfombra roja
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(28, 2.4), lam({ color: tema.alfombra })); rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.005, -1.8); scene.add(rug);
  const wallM = lam({ color: tema.pared });
  const wall = (cx, cz, w, d) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, 9, d), wallM); m.position.set(cx, 4.5, cz); scene.add(m); };
  wall(0, -9.1, 30.4, 0.2); wall(-15.1, 0, 0.2, 18.4); wall(15.1, 0, 0.2, 18.4); wall(-8.75, 9.1, 12.7, 0.2); wall(8.75, 9.1, 12.7, 0.2);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(30, 18), lam({ color: tema.techo })); ceil.rotation.x = Math.PI / 2; ceil.position.y = 9; scene.add(ceil);
  for (let x = -12; x <= 12; x += 6) for (const z of [-5, 1, 6]) {
    const l = new THREE.Mesh(new THREE.BoxGeometry(2, 0.08, 0.5), new THREE.MeshBasicMaterial({ color: tema.luz })); l.position.set(x, 8.9, z); scene.add(l);
  }
  // gran lona del evento en la pared del fondo
  const lona = new THREE.Mesh(new THREE.PlaneGeometry(12, 2.2), new THREE.MeshBasicMaterial({ map: bannerTex(info.nombre.toUpperCase(), `CARD SHOW · ${info.ciudad.toUpperCase()}`, '#1b1340', true) }));
  lona.position.set(0, 5.6, -8.99); scene.add(lona);
  // lona hecha con ChatGPT (3:1): reemplaza a la de texto cuando carga
  primeraTextura([`${ARTE}ciudades/lona_${arte}.webp`, ARTE + 'lona_cardshow.webp'], (t) => {
    const r = t.image.width / t.image.height, alto = Math.min(6.2, 12.4 / r);
    lona.geometry.dispose(); lona.geometry = new THREE.PlaneGeometry(alto * r, alto);
    lona.material = new THREE.MeshBasicMaterial({ map: t }); lona.position.y = 8.7 - alto / 2;
  });
  // pósters del evento (si ya existen las imágenes de ChatGPT se usan; si no, uno del set)
  const posterCiudad = `${ARTE}ciudades/poster_${arte}.webp`, posterGen = ARTE + 'poster_cardshow.webp';
  const posterUrl = loadImage(posterCiudad).then((img) => (img ? posterCiudad : loadImage(posterGen).then((i2) => (i2 ? posterGen : null))));
  for (const [x, z, ry] of [[-14.99, -3, Math.PI / 2], [14.99, -3, -Math.PI / 2], [-14.99, 4, Math.PI / 2], [14.99, 4, -Math.PI / 2]]) {
    const tex = imagePoster('img/tienda/portada_set_origen.webp', 256, 360, info.nombre.toUpperCase());
    posterUrl.then((u) => { if (u) { const p = imagePoster(u, 512, 720, ''); m.material.map = p; m.material.needsUpdate = true; } });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 2.5), lam({ map: tex })); m.position.set(x, 2.6, z); m.rotation.y = ry; scene.add(m);
  }
  // entrada
  const arcoM = new THREE.MeshBasicMaterial({ map: bannerTex('BIENVENIDOS', info.ciudad.toUpperCase(), tema.arco, true) });
  for (const ry of [0, Math.PI]) { const arco = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 0.9), arcoM); arco.position.set(0, 3.4, 8.9 + (ry ? -0.01 : 0.01)); arco.rotation.y = ry; scene.add(arco); }

  // stands: fila del fondo (mira a +z) con el tuyo al centro, y fila de enfrente (mira a -z)
  const back = [-10.5, -5.25, 5.25, 10.5], frontRow = [-9, -3, 3, 9];
  const puestos = [];
  const mio = stand(scene, 0, -5.6, 1, '#b8860b', shopName.toUpperCase().slice(0, 18), 'TU STAND', true);
  colliders.push(mio.col); mio.hit.userData = { kind: 'miStand' }; interact.push(mio.hit);
  const lugares = back.map((x) => [x, -5.6, 1]).concat(frontRow.map((x) => [x, 2.6, -1]));
  lugares.forEach(([x, z, f], i) => {
    const v = vendedores[i % vendedores.length];
    const s = stand(scene, x, z, f, v.color, v.nombre.toUpperCase(), v.lema, false);
    colliders.push(s.col); s.hit.userData = { kind: 'puesto', idx: i }; interact.push(s.hit); puestos.push(s);
  });
  return { scene, colliders, interact, mio, puestos, bounds: { minX: -14.7, maxX: 14.7, minZ: -8.7, maxZ: 8.4 }, entrada: new THREE.Vector3(0, 0, 8.2) };
}
