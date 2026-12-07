import * as THREE from 'three';
import { PACKS } from '../data/cards.js';

// ---------- texturas hechas en canvas ----------
export function canvasTex(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 2;
  return t;
}

const lam = (opts) => new THREE.MeshLambertMaterial(opts);

// Carga una imagen una sola vez y la comparte entre texturas
const imgCache = {};
export function loadImage(url) {
  if (!imgCache[url]) imgCache[url] = new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => ok(null); i.src = url; });
  return imgCache[url];
}
// Dibuja la imagen recortada para cubrir el rectángulo (como object-fit: cover)
function drawCover(g, img, x, y, w, h) {
  const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
// Textura de póster con imagen real (marco + título opcional)
export function imagePoster(url, w = 256, h = 360, title = '') {
  const tex = canvasTex(w, h, (g) => { g.fillStyle = '#140c2a'; g.fillRect(0, 0, w, h); });
  loadImage(url).then((img) => {
    if (!img) return;
    const g = tex.image.getContext('2d');
    drawCover(g, img, 8, 8, w - 16, h - 16);
    g.strokeStyle = '#ffd23d'; g.lineWidth = 8; g.strokeRect(4, 4, w - 8, h - 8);
    if (title) {
      g.fillStyle = 'rgba(20,12,42,.82)'; g.fillRect(8, h - 58, w - 16, 50);
      g.fillStyle = '#ffd23d'; g.font = 'bold 24px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(title, w / 2, h - 33);
    }
    tex.needsUpdate = true;
  });
  return tex;
}

export function packTexture(packId) {
  const p = PACKS[packId];
  const tex = canvasTex(64, 96, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, 0, h);
    grd.addColorStop(0, p.color); grd.addColorStop(1, '#1a1030');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffe9a8'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6);
    g.fillStyle = '#fff'; g.font = 'bold 13px sans-serif'; g.textAlign = 'center';
    g.fillText(p.short.toUpperCase(), w / 2, 24);
    g.beginPath(); g.arc(w / 2, 56, 16, 0, Math.PI * 2); g.fillStyle = '#ffe9a8'; g.fill();
    g.fillStyle = p.color; g.font = 'bold 18px sans-serif'; g.fillText('★', w / 2, 63);
    g.fillStyle = '#ffe9a8'; g.font = 'bold 10px sans-serif'; g.fillText('TCG', w / 2, 88);
  });
  if (p.art) loadImage(p.art).then((img) => {
    if (!img) return;
    const g = tex.image.getContext('2d'), w = 64, h = 96;
    drawCover(g, img, 5, 18, w - 10, h - 34);
    g.strokeStyle = '#ffe9a8'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6);
    tex.needsUpdate = true;
  });
  return tex;
}

function signTexture(text) {
  const draw = (g, w, h, logo) => {
    g.fillStyle = '#1b1340'; g.fillRect(0, 0, w, h);
    g.strokeStyle = '#ffd23d'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
    const x0 = logo ? 128 : 0;
    if (logo) g.drawImage(logo, 14, 10, 108, 108);
    g.fillStyle = '#ffd23d'; g.textAlign = 'center'; g.textBaseline = 'middle';
    let size = 58; g.font = `bold ${size}px sans-serif`;
    while (g.measureText(text).width > w - x0 - 40 && size > 18) { size -= 2; g.font = `bold ${size}px sans-serif`; }
    g.fillText(text, x0 + (w - x0) / 2, h / 2 + 2);
  };
  const tex = canvasTex(512, 128, (g, w, h) => draw(g, w, h, null));
  loadImage('img/tienda3d/logo_tienda.webp').then((logo) => {
    if (!logo) return; draw(tex.image.getContext('2d'), 512, 128, logo); tex.needsUpdate = true;
  });
  return tex;
}

function posterTexture(title, sub, color) {
  return canvasTex(256, 360, (g, w, h) => {
    const grd = g.createLinearGradient(0, 0, w, h);
    grd.addColorStop(0, color); grd.addColorStop(1, '#140c2a');
    g.fillStyle = grd; g.fillRect(0, 0, w, h);
    g.fillStyle = 'rgba(255,255,255,.12)';
    for (let i = 0; i < 12; i++) { g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 40, 0, 7); g.fill(); }
    g.fillStyle = '#fff'; g.textAlign = 'center';
    g.font = 'bold 40px sans-serif'; g.fillText(title, w / 2, 90);
    g.font = '22px sans-serif'; g.fillText(sub, w / 2, 130);
    g.font = '110px sans-serif'; g.fillText('★', w / 2, 270);
  });
}

// ---------- muñequitos estilo bloque ----------
const SKINS = ['#f1c27d', '#e0ac69', '#c68642', '#8d5524', '#ffdbac', '#b07a4a'];
const SHIRTS = ['#e74c3c', '#3498db', '#2ecc71', '#9b59b6', '#f39c12', '#1abc9c', '#e84393', '#34495e', '#ffffff'];
const PANTS = ['#2c3e50', '#34495e', '#1e3799', '#6d4c41', '#222222', '#576574'];
const HAIRS = ['#2d1b0e', '#000000', '#6b3e1f', '#c9a14a', '#8e2b1f', '#5a5a5a'];

function faceTexture(skin, hair, eyes) {
  return canvasTex(32, 32, (g) => {
    g.fillStyle = skin; g.fillRect(0, 0, 32, 32);
    g.fillStyle = hair; g.fillRect(0, 0, 32, 7);
    g.fillStyle = '#fff'; g.fillRect(7, 12, 6, 5); g.fillRect(19, 12, 6, 5);
    g.fillStyle = eyes; g.fillRect(9, 13, 3, 4); g.fillRect(21, 13, 3, 4);
    g.fillStyle = '#7a3b2e'; g.fillRect(11, 23, 10, 2);
  });
}

export function makePerson(rng, kind = 'normal') {
  if (kind === true) kind = 'collector';
  if (kind === false) kind = 'normal';
  const collector = kind === 'collector', worker = kind === 'worker';
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const skin = pick(SKINS), shirt = collector ? '#111111' : worker ? '#2e8b57' : pick(SHIRTS), pants = pick(PANTS), hair = pick(HAIRS);
  const g = new THREE.Group();
  const skinM = lam({ color: skin }), shirtM = lam({ color: shirt }), pantsM = lam({ color: pants }), hairM = lam({ color: hair });
  const box = (w, h, d, m) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);

  const legs = [];
  for (const sx of [-0.12, 0.12]) {
    const pivot = new THREE.Group(); pivot.position.set(sx, 0.78, 0);
    const leg = box(0.2, 0.78, 0.22, pantsM); leg.position.y = -0.39;
    const shoe = box(0.22, 0.1, 0.28, lam({ color: '#222' })); shoe.position.set(0, -0.73, 0.03);
    pivot.add(leg, shoe); g.add(pivot); legs.push(pivot);
  }
  const torso = box(0.5, 0.62, 0.28, shirtM); torso.position.y = 1.1; g.add(torso);
  if (collector) { // chaleco de coleccionista
    const badge = box(0.12, 0.12, 0.02, lam({ color: '#ffd23d', emissive: '#553300' }));
    badge.position.set(0.13, 1.25, 0.15); g.add(badge);
  }
  const arms = [];
  for (const sx of [-0.33, 0.33]) {
    const pivot = new THREE.Group(); pivot.position.set(sx, 1.38, 0);
    const sleeve = box(0.16, 0.3, 0.2, shirtM); sleeve.position.y = -0.15;
    const hand = box(0.15, 0.32, 0.18, skinM); hand.position.y = -0.45;
    pivot.add(sleeve, hand); g.add(pivot); arms.push(pivot);
  }
  const faceM = lam({ map: faceTexture(skin, hair, pick(['#3b2314', '#1e5aa8', '#2e7d32', '#111'])) });
  const head = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.42, 0.42), [skinM, skinM, hairM, skinM, faceM, skinM]);
  head.position.y = 1.64; g.add(head);
  const hairTop = box(0.46, 0.1, 0.46, hairM); hairTop.position.y = 1.87; g.add(hairTop);
  if (worker) { // mandil verde del empleado con gafete
    const apron = box(0.44, 0.5, 0.02, lam({ color: '#1f6b43' })); apron.position.set(0, 1.0, 0.151); g.add(apron);
    const tag = box(0.1, 0.06, 0.02, lam({ color: '#ffffff' })); tag.position.set(-0.12, 1.28, 0.16); g.add(tag);
  }
  if (rng() < 0.35 || collector || worker) { // gorra
    const cap = box(0.46, 0.08, 0.46, lam({ color: collector ? '#ffd23d' : worker ? '#1f6b43' : pick(SHIRTS) }));
    cap.position.y = 1.9; const bill = box(0.4, 0.04, 0.22, cap.material); bill.position.set(0, 1.88, 0.3);
    g.add(cap, bill);
  }
  // bolsa que aparece cuando toma sobres
  const bag = box(0.18, 0.22, 0.08, lam({ color: '#ff7a3d' })); bag.position.set(0, -0.6, 0.1); bag.visible = false;
  arms[1].add(bag);

  // burbuja de pensamiento
  const bubbleCanvas = document.createElement('canvas'); bubbleCanvas.width = 320; bubbleCanvas.height = 112;
  const bubbleTex = new THREE.CanvasTexture(bubbleCanvas); bubbleTex.colorSpace = THREE.SRGBColorSpace;
  const bubble = new THREE.Sprite(new THREE.SpriteMaterial({ map: bubbleTex, depthTest: false }));
  bubble.scale.set(1.9, 0.665, 1); bubble.position.y = 2.5; bubble.visible = false; bubble.renderOrder = 10;
  g.add(bubble);

  if (kind === 'player') { // jugador: mochila y estuche de mazo
    const packM = lam({ color: pick(['#2f6fd6', '#7b3fc4', '#d63f3f', '#1f8a70']) });
    const back = box(0.4, 0.46, 0.18, packM); back.position.set(0, 1.12, -0.23); g.add(back);
    const pocket = box(0.28, 0.18, 0.06, lam({ color: '#222' })); pocket.position.set(0, 1.0, -0.34); g.add(pocket);
    const deck = box(0.12, 0.16, 0.1, lam({ color: '#ffd23d' })); deck.position.set(0, -0.62, 0.06); arms[0].add(deck);
  }
  if (kind === 'kid') { g.scale.setScalar(0.72); bubble.position.y = 2.95; }
  return { group: g, legs, arms, bag, bubble, bubbleCanvas, bubbleTex };
}

export function setBubble(p, text, color = '#ffffff') {
  p.lastText = text || '';
  if (!text) { p.bubble.visible = false; return; }
  const g = p.bubbleCanvas.getContext('2d'), W = 320;
  g.clearRect(0, 0, W, 112);
  g.font = 'bold 26px sans-serif';
  // partir en máximo 2 líneas
  const words = String(text).split(' '); const lines = ['']; 
  for (const w of words) { const t = lines[lines.length - 1] ? lines[lines.length - 1] + ' ' + w : w; if (g.measureText(t).width > W - 40 && lines[lines.length - 1] && lines.length < 2) lines.push(w); else lines[lines.length - 1] = t; }
  const bw = Math.min(W - 8, Math.max(...lines.map((l) => g.measureText(l).width)) + 36), bh = lines.length === 1 ? 52 : 86, bx = (W - bw) / 2;
  g.fillStyle = color; g.strokeStyle = '#222'; g.lineWidth = 3;
  g.beginPath(); g.roundRect(bx, 4, bw, bh, 18); g.fill(); g.stroke();
  g.beginPath(); g.moveTo(W / 2 - 12, bh + 3); g.lineTo(W / 2, bh + 20); g.lineTo(W / 2 + 12, bh + 3); g.fill();
  g.fillStyle = '#222'; g.textAlign = 'center'; g.textBaseline = 'middle';
  lines.forEach((l, i) => g.fillText(l, W / 2, 4 + (lines.length === 1 ? bh / 2 : 24 + i * 38)));
  p.bubbleTex.needsUpdate = true; p.bubble.visible = true;
}

// ---------- la tienda ----------
export const ROOM = { minX: -7, maxX: 7, minZ: -5, maxZ: 5 };

export function buildShop(scene, shopName) {
  const colliders = []; // {minX,maxX,minZ,maxZ}
  const interact = []; // meshes con userData.kind
  const addCol = (cx, cz, w, d) => colliders.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 });

  // piso
  const floorTex = canvasTex(256, 256, (g) => {
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = (x + y) % 2 ? '#e9dfcf' : '#d8c9b3'; g.fillRect(x * 64, y * 64, 64, 64);
    }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(7, 5);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), lam({ map: floorTex }));
  floor.rotation.x = -Math.PI / 2; scene.add(floor);
  // banqueta exterior
  const walk = new THREE.Mesh(new THREE.PlaneGeometry(20, 8), lam({ color: '#9aa0a6' }));
  walk.rotation.x = -Math.PI / 2; walk.position.set(0, -0.01, 9); scene.add(walk);
  const street = new THREE.Mesh(new THREE.PlaneGeometry(40, 10), lam({ color: '#3d4148' }));
  street.rotation.x = -Math.PI / 2; street.position.set(0, -0.02, 18); scene.add(street);

  // techo
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 10), lam({ color: '#f4efe6' }));
  ceil.rotation.x = Math.PI / 2; ceil.position.y = 3.2; scene.add(ceil);
  for (let x = -4.5; x <= 4.5; x += 4.5) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.3), new THREE.MeshBasicMaterial({ color: '#fffbe8' }));
    lamp.position.set(x, 3.16, 0); scene.add(lamp);
  }

  // paredes
  const wallM = lam({ color: '#7fb8c9' });
  const wallTrimM = lam({ color: '#4a7e8f' });
  const wall = (cx, cz, w, d, h = 3.2) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallM); m.position.set(cx, h / 2, cz); scene.add(m);
    const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.02, 0.25, d + 0.02), wallTrimM); trim.position.set(cx, 0.125, cz); scene.add(trim);
    addCol(cx, cz, w, d);
  };
  // fondo, con un hueco en x∈[4.8, 6.8] hacia la sala nueva (tapado por la obra)
  wall(-1.2, -5.1, 12, 0.2); wall(7.0, -5.1, 0.4, 0.2);
  const backLintel = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 0.2), wallM); backLintel.position.set(5.8, 2.8, -5.1); scene.add(backLintel);
  wall(-7.1, 0, 0.2, 10.4); // izquierda
  wall(7.1, 0, 0.2, 10.4); // derecha
  // frente con puerta en x∈[-1,1]
  wall(-4.05, 5.1, 6.1, 0.2); wall(4.05, 5.1, 6.1, 0.2);
  const lintel = new THREE.Mesh(new THREE.BoxGeometry(2, 0.8, 0.2), wallM); lintel.position.set(0, 2.8, 5.1); scene.add(lintel);
  // ventanas (vidrio) en la fachada
  const glassM = new THREE.MeshLambertMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.35 });
  for (const x of [-4, 4]) {
    const win = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.4), glassM); win.position.set(x, 1.7, 4.99); win.rotation.y = Math.PI; scene.add(win);
  }

  // letrero con el nombre (adentro y afuera)
  const signM = lam({ map: signTexture(shopName) });
  const signIn = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), signM); signIn.position.set(3.0, 2.75, -4.99); scene.add(signIn);
  const signOut = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 0.8), signM); signOut.position.set(0, 2.8, 5.22); scene.add(signOut);

  // los pósters ahora se compran en 🛠️ Mejoras (ver POSTERS y buildDecor)
  // mural grande en la pared del fondo
  const big = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 1.35), lam({ map: imagePoster('img/tienda3d/mural_tienda.webp', 1024, 446, '') }));
  big.position.set(-1, 2.3, -4.99); scene.add(big);

  // mostrador + caja registradora (a la derecha)
  const woodM = lam({ color: '#a0673a' }), topM = lam({ color: '#5b3a22' });
  const counter = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1, 3.4), woodM); counter.position.set(5, 0.5, 1); scene.add(counter);
  const ctop = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 3.5), topM); ctop.position.set(5, 1.03, 1); scene.add(ctop);
  addCol(5, 1, 0.9, 3.4);
  const reg = new THREE.Group();
  const regBase = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.45), lam({ color: '#2d3436' })); regBase.position.y = 0.09;
  const regScreen = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.28, 0.04), lam({ color: '#111', emissive: '#0a5a2a' }));
  regScreen.position.set(0, 0.35, 0); regScreen.rotation.y = Math.PI / 2;
  reg.add(regBase, regScreen); reg.position.set(5.15, 1.06, 0.15); scene.add(reg);
  const regHit = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.4, 1.6), new THREE.MeshBasicMaterial({ visible: false }));
  regHit.position.set(5, 0.9, 1); regHit.userData.kind = 'register'; scene.add(regHit); interact.push(regHit);
  // tapete de fila
  const mat = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.9), lam({ color: '#c0392b' }));
  mat.rotation.x = -Math.PI / 2; mat.position.set(2.6, 0.005, 1); scene.add(mat);

  // vitrina (izquierda)
  const vit = new THREE.Group();
  const vitBase = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.8, 2.4), lam({ color: '#2d3436' })); vitBase.position.y = 0.4;
  const vitGlass = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.5, 2.4), new THREE.MeshLambertMaterial({ color: '#bfe6ff', transparent: true, opacity: 0.25 }));
  vitGlass.position.y = 1.05;
  const vitLight = new THREE.Mesh(new THREE.BoxGeometry(0.86, 0.02, 2.36), new THREE.MeshBasicMaterial({ color: '#fff6d0' })); vitLight.position.y = 0.81;
  vit.add(vitBase, vitGlass, vitLight); vit.position.set(-6.4, 0, 1); scene.add(vit);
  const vitCol = { minX: -6.85, maxX: -5.95, minZ: -0.2, maxZ: 2.2, mueble: 'vitrina' }; colliders.push(vitCol);
  const vitHit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.4, 2.6), new THREE.MeshBasicMaterial({ visible: false }));
  vitHit.position.set(-6.4, 0.7, 1); vitHit.userData.kind = 'vitrina'; scene.add(vitHit); interact.push(vitHit);
  const vitSlots = [];
  for (let i = 0; i < 6; i++) vitSlots.push(new THREE.Vector3(-6.4, 0.95, 0.05 + i * 0.38));

  // zona de entregas
  const dz = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), lam({ color: '#f5c542' }));
  dz.rotation.x = -Math.PI / 2; dz.position.set(-4.6, 0.006, 3.8); scene.add(dz);
  const dzInner = new THREE.Mesh(new THREE.PlaneGeometry(1.6, 1.6), lam({ color: '#3a3a3a' }));
  dzInner.rotation.x = -Math.PI / 2; dzInner.position.set(-4.6, 0.007, 3.8); scene.add(dzInner);

  const sala = buildAnnex(scene, wall, addCol, colliders, interact);
  return { colliders, interact, vitSlots, vit, vitHit, vitCol, addCol, ...sala };
}

// ---------- sala nueva (detrás de la pared del fondo) ----------
function buildAnnex(scene, wall, addCol, colliders, interact) {
  const floorTex = canvasTex(256, 256, (g) => {
    for (let y = 0; y < 8; y++) { g.fillStyle = y % 2 ? '#b98a5c' : '#a97a4e'; g.fillRect(0, y * 32, 256, 32); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(((y * 97) % 200), y * 32, 3, 32); }
  });
  floorTex.wrapS = floorTex.wrapT = THREE.RepeatWrapping; floorTex.repeat.set(5, 2.4);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), lam({ map: floorTex }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, -8.1); scene.add(floor);
  const ceil = new THREE.Mesh(new THREE.PlaneGeometry(14, 6), lam({ color: '#f4efe6' }));
  ceil.rotation.x = Math.PI / 2; ceil.position.set(0, 3.2, -8.1); scene.add(ceil);
  for (const x of [-4.5, 0, 4.5]) {
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 0.3), new THREE.MeshBasicMaterial({ color: '#fffbe8' }));
    lamp.position.set(x, 3.16, -8.1); scene.add(lamp);
  }
  wall(-7.1, -8.1, 0.2, 6.2); wall(7.1, -8.1, 0.2, 6.2); wall(0, -11.2, 14.4, 0.2);
  // letrero de la sala
  const signM = new THREE.MeshBasicMaterial({ map: canvasTex(512, 128, (g, w, h) => {
    g.fillStyle = '#1b1340'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd23d'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
    g.fillStyle = '#ffd23d'; g.font = 'bold 56px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('SALA 2', w / 2, h / 2 + 2);
  }) });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(2, 0.5), signM); sign.position.set(4.6, 2.6, -11.09); scene.add(sign);
  const mural = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.05), lam({ map: imagePoster('img/tienda3d/mural_tienda.webp', 768, 336, '') }));
  mural.position.set(7.0, 1.8, -8.1); mural.rotation.y = -Math.PI / 2; scene.add(mural);

  // muro "en obra" que tapa el paso mientras no compres la ampliación
  const obraTex = canvasTex(256, 304, (g, w, h) => {
    g.fillStyle = '#d9d2c3'; g.fillRect(0, 0, w, h);
    for (let i = -h; i < w; i += 36) { g.fillStyle = '#f5c542'; g.beginPath(); g.moveTo(i, 0); g.lineTo(i + 18, 0); g.lineTo(i + 18 + 40, 40); g.lineTo(i + 40, 40); g.fill(); }
    g.fillStyle = '#222'; g.fillRect(0, 40, w, 4);
    g.fillStyle = '#c0392b'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.fillText('🚧 EN OBRA', w / 2, 100);
    g.fillStyle = '#333'; g.font = 'bold 22px sans-serif'; g.fillText('Aquí va la', w / 2, 150); g.fillText('SALA 2', w / 2, 180);
    g.font = '18px sans-serif'; g.fillText('Amplía tu local', w / 2, 230); g.fillText('desde el teléfono', w / 2, 254);
  });
  const obra = new THREE.Mesh(new THREE.BoxGeometry(2, 2.4, 0.12), [lam({ color: '#d9d2c3' }), lam({ color: '#d9d2c3' }), lam({ color: '#d9d2c3' }), lam({ color: '#d9d2c3' }), lam({ map: obraTex }), lam({ color: '#d9d2c3' })]);
  obra.position.set(5.8, 1.2, -5.08); scene.add(obra);
  const obraCol = { minX: 4.8, maxX: 6.8, minZ: -5.2, maxZ: -4.98 }; colliders.push(obraCol);
  const obraHit = new THREE.Mesh(new THREE.BoxGeometry(2, 2.4, 0.6), new THREE.MeshBasicMaterial({ visible: false }));
  obraHit.position.set(5.8, 1.2, -4.9); obraHit.userData = { kind: 'obra' }; scene.add(obraHit); interact.push(obraHit);
  return { obra, obraCol, obraHit };
}

// Marca en el piso donde se puede comprar un estante
export function makeShelfSpot(x, z, idx) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const tex = canvasTex(256, 96, (c, w, h) => {
    c.clearRect(0, 0, w, h); c.setLineDash([14, 10]); c.strokeStyle = '#ffd23d'; c.lineWidth = 6; c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = 'rgba(255,210,61,.18)'; c.fillRect(4, 4, w - 8, h - 8);
    c.fillStyle = '#ffd23d'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ESTANTE NUEVO', w / 2, h / 2);
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.9), new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
  m.rotation.x = -Math.PI / 2; m.position.y = 0.01; g.add(m);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.2, 1.0), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.6; hit.userData = { kind: 'spot', idx }; g.add(hit);
  return { group: g, hit };
}

// ---------- decoración ----------
// Devuelve { group, cols: [colisiones], anim?: (t) => void }
// Pósters comprables: [imagen, título, x, y, z, giro, ancho, alto]
export const POSTERS = {
  poster_set: ['img/tienda/portada_set_origen.webp', 'SET ORIGEN', -7, 2.05, 1, Math.PI / 2, 0.9, 1.26],
  poster_despertar: ['img/tienda3d/poster_despertar.webp', 'DESPERTAR', -7, 1.9, -3.8, Math.PI / 2, 0.9, 1.26],
  poster_premium: ['img/tienda3d/poster_premium.webp', 'SOBRE PREMIUM', -7, 1.9, -2, Math.PI / 2, 0.9, 1.26],
  poster_torneo: ['img/tienda3d/poster_torneo.webp', 'TORNEO', 6.99, 1.9, -3, -Math.PI / 2, 0.9, 1.26],
  poster_gradeo: ['img/tienda3d/poster_gradeo.webp', 'GRADEA TUS CARTAS', 6.99, 1.9, 3.6, -Math.PI / 2, 0.9, 1.26],
  poster_oro: ['img/tienda/portada_oro.webp', '', -1, 2.45, -11.09, 0, 0.55, 0.77],
  poster_despertar2: ['img/tienda3d/poster_despertar.webp', '', 3.4, 2.45, -11.09, 0, 0.55, 0.77],
};
export function buildDecor(id, opts = {}) {
  const g = new THREE.Group(), cols = []; let anim = null;
  const po = POSTERS[id];
  if (po) {
    const [url, t, x, y, z, ry, w, h] = po;
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), lam({ map: imagePoster(url, 256, 360, t) }));
    p.position.set(x + (ry > 0 ? 0.01 : ry < 0 ? -0.01 : 0), y, z); p.rotation.y = ry; g.add(p);
    return { group: g, cols, anim };
  }
  const box = (w, h, d, m, x, y, z) => { const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); g.add(b); return b; };
  const col = (cx, cz, w, d) => cols.push({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 });
  if (id === 'tapete') {
    const tex = canvasTex(320, 180, (c, w, h) => {
      c.fillStyle = '#b3262d'; c.fillRect(0, 0, w, h); c.strokeStyle = '#ffd23d'; c.lineWidth = 10; c.strokeRect(12, 12, w - 24, h - 24);
      c.fillStyle = '#ffd23d'; c.font = 'bold 40px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('¡BIENVENIDOS!', w / 2, h / 2);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 0.95), lam({ map: tex })); m.rotation.x = -Math.PI / 2; m.position.set(0, 0.008, 4.2); g.add(m);
  } else if (id === 'plantas') {
    const pot = lam({ color: '#c0643b' }), leaf = lam({ color: '#3f9b46' }), leaf2 = lam({ color: '#2f7d37' });
    for (const x of [-6.45, 6.45]) {
      box(0.5, 0.5, 0.5, pot, x, 0.25, 4.45);
      box(0.6, 0.5, 0.6, leaf, x, 0.75, 4.45); box(0.42, 0.42, 0.42, leaf2, x + 0.08, 1.15, 4.4); box(0.3, 0.3, 0.3, leaf, x - 0.06, 1.45, 4.48);
      col(x, 4.45, 0.6, 0.6);
    }
  } else if (id === 'bocina') {
    const body = lam({ color: '#1e1e24' }), cone = lam({ color: '#444', emissive: '#111' });
    box(0.3, 0.42, 0.26, body, 5.1, 1.27, 2.45);
    const c1 = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 12), cone); c1.rotation.z = Math.PI / 2; c1.position.set(4.94, 1.34, 2.45); g.add(c1);
    const c2 = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.02, 12), cone); c2.rotation.z = Math.PI / 2; c2.position.set(4.94, 1.17, 2.45); g.add(c2);
    const noteTex = canvasTex(64, 64, (c) => { c.fillStyle = '#ffd23d'; c.font = 'bold 52px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('♪', 32, 34); });
    const notes = [0, 1].map((i) => { const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: noteTex, transparent: true })); s.scale.set(0.22, 0.22, 1); g.add(s); return s; });
    anim = (t) => notes.forEach((s, i) => { const k = (t * 0.6 + i * 0.5) % 1; s.position.set(4.95 - k * 0.2, 1.55 + k * 0.7, 2.45 + Math.sin(t * 2 + i) * 0.12); s.material.opacity = 1 - k; });
  } else if (id === 'banca') {
    const wood = lam({ color: '#9a6a3e' }), metal = lam({ color: '#555' });
    box(2.0, 0.08, 0.45, wood, 2.6, 0.46, 4.6); box(2.0, 0.4, 0.06, wood, 2.6, 0.75, 4.8);
    for (const x of [1.75, 3.45]) box(0.06, 0.46, 0.4, metal, x, 0.23, 4.6);
    col(2.6, 4.65, 2.0, 0.5);
  } else if (id === 'neon') {
    const tex = canvasTex(512, 128, (c, w, h) => {
      c.fillStyle = '#120a24'; c.fillRect(0, 0, w, h);
      c.font = 'bold 64px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.shadowColor = '#ff4fd8'; c.shadowBlur = 24; c.fillStyle = '#ffd6f6'; c.fillText('★ CARTAS ★', w / 2, h / 2 + 2);
      c.shadowColor = '#3de0ff'; c.strokeStyle = '#3de0ff'; c.lineWidth = 5; c.strokeRect(10, 10, w - 20, h - 20);
    });
    const m = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: tex })); m.position.set(4, 2.78, 4.98); m.rotation.y = Math.PI; g.add(m);
    anim = (t) => { const f = 0.85 + 0.15 * Math.sin(t * 7) * Math.sin(t * 1.3); m.material.color.setScalar(f); };
  } else if (id === 'figura') {
    const base = lam({ color: '#2d2d2d' });
    box(1.0, 0.08, 0.5, base, -6.4, 0.04, 3.1);
    const tex = canvasTex(256, 384, (c, w, h) => { c.fillStyle = '#2b2060'; c.fillRect(0, 0, w, h); });
    if (opts.img) loadImage(opts.img).then((img) => {
      if (!img) return; const c = tex.image.getContext('2d');
      c.fillStyle = '#ffd23d'; c.fillRect(0, 0, 256, 384); drawCover(c, img, 10, 10, 236, 300);
      c.fillStyle = '#1b1340'; c.fillRect(10, 318, 236, 56); c.fillStyle = '#ffd23d'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText((opts.name || 'MÍTICA').toUpperCase(), 128, 346); tex.needsUpdate = true;
    });
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.42, 0.03), [base, base, base, base, lam({ map: tex }), base]);
    m.position.set(-6.4, 0.79, 3.1); m.rotation.y = 1.7; g.add(m);
    col(-6.4, 3.1, 0.7, 0.6);
  } else if (id === 'sillones') {
    const fabric = lam({ color: '#6a3fb5' }), dark = lam({ color: '#4b2b85' });
    for (const z of [-7.0, -8.6]) {
      box(0.8, 0.42, 0.8, fabric, -6.4, 0.21, z); box(0.2, 0.75, 0.8, dark, -6.85, 0.55, z);
      box(0.8, 0.3, 0.14, dark, -6.4, 0.55, z - 0.4); box(0.8, 0.3, 0.14, dark, -6.4, 0.55, z + 0.4);
      col(-6.45, z, 0.9, 0.95);
    }
    const table = lam({ color: '#8a5a33' }); box(0.6, 0.05, 0.6, table, -5.5, 0.45, -7.8); box(0.08, 0.45, 0.08, table, -5.5, 0.22, -7.8); col(-5.5, -7.8, 0.6, 0.6);
  } else if (id === 'arcade') {
    const body = lam({ color: '#c0392b' }), black = lam({ color: '#141414' });
    box(0.85, 1.8, 0.75, body, 6.3, 0.9, -10.4);
    const tex = canvasTex(160, 128, (c, w, h) => { c.fillStyle = '#05061a'; c.fillRect(0, 0, w, h); });
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.62, 0.48), new THREE.MeshBasicMaterial({ map: tex }));
    scr.position.set(6.3, 1.38, -10.02); scr.rotation.x = -0.15; g.add(scr);
    box(0.85, 0.08, 0.3, black, 6.3, 1.0, -9.92);
    const marquee = canvasTex(256, 64, (c, w, h) => { c.fillStyle = '#ffd23d'; c.fillRect(0, 0, w, h); c.fillStyle = '#c0392b'; c.font = 'bold 34px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('ARCADE', w / 2, h / 2 + 2); });
    const mq = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.2), new THREE.MeshBasicMaterial({ map: marquee })); mq.position.set(6.3, 1.72, -10.02); g.add(mq);
    col(6.3, -10.4, 0.9, 0.8);
    const cv = tex.image, cx = cv.getContext('2d'); let lastT = -1;
    anim = (t) => {
      const ft = Math.floor(t * 12); if (ft === lastT) return; lastT = ft;
      cx.fillStyle = '#05061a'; cx.fillRect(0, 0, 160, 128);
      const x = 80 + Math.sin(t * 1.7) * 55, y = 64 + Math.cos(t * 2.3) * 35;
      cx.fillStyle = '#ff7a3d'; cx.fillRect(x - 9, y - 9, 18, 18); cx.fillStyle = '#3de0ff';
      for (let i = 0; i < 5; i++) cx.fillRect((t * 40 + i * 37) % 160, 110 - (i % 2) * 6, 8, 8);
      cx.fillStyle = '#ffd23d'; cx.font = 'bold 14px monospace'; cx.fillText('SCORE ' + (ft * 10 % 99990), 6, 16);
      tex.needsUpdate = true;
    };
  }
  return { group: g, cols, anim };
}

// estante con 2 niveles x 8 sobres
// Mueve un estante ya construido (modo acomodar). rot = 0..3 (cuartos de vuelta)
export function moveShelf(sh, x, z, rot = 0) {
  const th = rot * Math.PI / 2, sx = Math.sin(th), sz = Math.cos(th), [hw, hd] = rot % 2 ? [0.32, 1.35] : [1.35, 0.32];
  sh.group.position.set(x, 0, z); sh.group.rotation.y = th; sh.group.updateMatrix(); sh.group.updateMatrixWorld(true);
  sh.hit.position.set(x + sx * 0.1, 0.95, z + sz * 0.1); sh.hit.rotation.y = th; sh.hit.updateMatrix(); sh.hit.updateMatrixWorld(true);
  Object.assign(sh.col, { minX: x - hw, maxX: x + hw, minZ: z - hd, maxZ: z + hd });
  sh.front.set(x + sx * 1.05, 0, z + sz * 1.05); sh.rot = rot;
}
export function buildShelf(scene, x, z, idx, colliders, interact, rot = 0) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const frameM = lam({ color: '#ececec' }), backM = lam({ color: '#c8d6e5' });
  const back = new THREE.Mesh(new THREE.BoxGeometry(2.6, 1.9, 0.05), backM); back.position.set(0, 0.95, -0.27); g.add(back);
  for (const sx of [-1.3, 1.3]) { const side = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.9, 0.6), frameM); side.position.set(sx, 0.95, 0); g.add(side); }
  const levels = [0.5, 1.15];
  for (const y of [0.1, ...levels, 1.85]) { const s = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.04, 0.6), frameM); s.position.y = y; g.add(s); }
  // etiqueta de precio
  const labelCanvas = document.createElement('canvas'); labelCanvas.width = 128; labelCanvas.height = 48;
  const labelTex = new THREE.CanvasTexture(labelCanvas); labelTex.colorSpace = THREE.SRGBColorSpace;
  const label = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 0.19), new THREE.MeshBasicMaterial({ map: labelTex }));
  label.position.set(0, 0.32, 0.31); g.add(label);
  scene.add(g);
  const col = { minX: x - 1.35, maxX: x + 1.35, minZ: z - 0.32, maxZ: z + 0.32, estante: idx }; colliders.push(col);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.7, 1.9, 0.9), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(x, 0.95, z + 0.1); hit.userData = { kind: 'shelf', idx }; scene.add(hit); interact.push(hit);

  const packGeo = new THREE.BoxGeometry(0.16, 0.26, 0.04);
  const slots = [];
  for (const y of levels) for (let i = 0; i < 8; i++) {
    const m = new THREE.Mesh(packGeo, lam({ color: '#fff' }));
    m.position.set(-1.05 + i * 0.3, y + 0.15, 0.05); m.rotation.x = -0.12; m.visible = false; g.add(m); slots.push(m);
  }
  const sh = { group: g, slots, labelCanvas, labelTex, hit, col, front: new THREE.Vector3(x, 0, z + 1.05), capacity: 16, rot: 0 };
  if (rot) moveShelf(sh, x, z, rot);
  return sh;
}

export function drawShelfLabel(shelf, text) {
  const g = shelf.labelCanvas.getContext('2d');
  g.fillStyle = '#fffbe8'; g.fillRect(0, 0, 128, 48);
  g.fillStyle = '#c0392b'; g.fillRect(0, 0, 128, 8);
  g.fillStyle = '#222'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(text, 64, 29); shelf.labelTex.needsUpdate = true;
}

const boxMats = {};
function boxMaterials(packId) {
  if (boxMats[packId]) return boxMats[packId];
  const p = PACKS[packId], top = lam({ color: packId === 'premium' ? '#6b4a2f' : '#c49a6c' });
  let side = top;
  if (p.box) {
    side = lam({ color: '#c49a6c' }); const m = side;
    const pon = (t) => { t.colorSpace = THREE.SRGBColorSpace; m.map = t; m.color.set('#ffffff'); m.needsUpdate = true; };
    new THREE.TextureLoader().load(p.box, pon, undefined, () => new THREE.TextureLoader().load(PACKS.origen.box, pon)); // si falta el arte, usa la caja de Origen
  }
  return (boxMats[packId] = [side, side, top, top, side, side]);
}
export function makeBoxMesh(packId) {
  const g = new THREE.Group();
  const b = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.42, 0.5), boxMaterials(packId)); b.position.y = 0.21; g.add(b);
  const tape = new THREE.Mesh(new THREE.BoxGeometry(0.51, 0.02, 0.08), lam({ color: '#e8d9b5' })); tape.position.y = 0.425; g.add(tape);
  return g;
}

export function makeSlab(cardColor, glow, imgUrl, grade) {
  const tex = canvasTex(128, 200, (g, w, h) => {
    g.fillStyle = '#f2f2f2'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#c0392b'; g.fillRect(6, 6, w - 12, 30);
    g.fillStyle = '#fff'; g.font = 'bold 20px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(grade ? `${grade}/10` : '', w / 2 + 14, 22);
    g.fillStyle = glow; g.fillRect(12, 44, w - 24, h - 56);
    g.fillStyle = cardColor; g.fillRect(18, 50, w - 36, h - 68);
  });
  if (imgUrl) loadImage(imgUrl).then((img) => {
    if (!img) return;
    const g = tex.image.getContext('2d'); drawCover(g, img, 18, 50, 128 - 36, 200 - 68); tex.needsUpdate = true;
  });
  loadImage('img/tienda3d/logo_gradeo.webp').then((seal) => {
    if (!seal) return;
    const g = tex.image.getContext('2d'); g.drawImage(seal, 12, 8, 26, 26); tex.needsUpdate = true;
  });
  const m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.03), [
    lam({ color: '#ddd' }), lam({ color: '#ddd' }), lam({ color: '#ddd' }), lam({ color: '#ddd' }), lam({ map: tex }), lam({ color: '#ddd' })]);
  m.rotation.y = Math.PI / 2; m.rotation.z = 0.25;
  return m;
}

// ---------- mesa de cartas sueltas ----------
export function buildSinglesTable(scene, colliders, interact) {
  const x = 3.2, z = -1.7, g = new THREE.Group(); g.position.set(x, 0, z);
  const wood = lam({ color: '#8a5a33' }), cloth = lam({ color: '#1f6b43' });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.06, 0.8), wood); top.position.y = 0.92; g.add(top);
  const felt = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.01, 0.7), cloth); felt.position.y = 0.955; g.add(felt);
  for (const [lx, lz] of [[-0.82, -0.33], [0.82, -0.33], [-0.82, 0.33], [0.82, 0.33]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.92, 0.06), wood); leg.position.set(lx, 0.46, lz); g.add(leg);
  }
  // letrerito
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.2), new THREE.MeshBasicMaterial({ map: canvasTex(256, 72, (c, w, h) => {
    c.fillStyle = '#fffbe8'; c.fillRect(0, 0, w, h); c.fillStyle = '#1f6b43'; c.fillRect(0, 0, w, 10);
    c.fillStyle = '#222'; c.font = 'bold 30px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('CARTAS SUELTAS', w / 2, 42);
  }) }));
  sign.position.set(0, 1.12, -0.3); g.add(sign);
  scene.add(g);
  const col = { minX: x - 0.92, maxX: x + 0.92, minZ: z - 0.42, maxZ: z + 0.42, mueble: 'mesa' }; colliders.push(col);
  const hit = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.3, 1.0), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.set(x, 0.65, z); hit.userData = { kind: 'mesa' }; scene.add(hit); interact.push(hit);
  const slots = [];
  for (let i = 0; i < 6; i++) slots.push(new THREE.Vector3(x - 0.65 + i * 0.26, 0.965, z + 0.05));
  return { group: g, slots, hit, col, rot: 0, front: new THREE.Vector3(x, 0, z + 1.0) };
}

export function makeCardOnTable(imgUrl, price) {
  const tex = canvasTex(128, 200, (g, w, h) => { g.fillStyle = '#2b2060'; g.fillRect(0, 0, w, h); });
  loadImage(imgUrl).then((img) => {
    if (!img) return;
    const g = tex.image.getContext('2d');
    g.fillStyle = '#ffd23d'; g.fillRect(0, 0, 128, 200); drawCover(g, img, 6, 6, 116, 160);
    g.fillStyle = '#1b1340'; g.fillRect(6, 168, 116, 28);
    g.fillStyle = '#7dff9a'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`$${price}`, 64, 183);
    tex.needsUpdate = true;
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.31), lam({ map: tex }));
  m.rotation.x = -Math.PI / 2 + 0.35; return m;
}

// Carta parada en un exhibidor de acrílico, con su etiqueta de precio al frente
const acrilico = new THREE.MeshLambertMaterial({ color: '#dff4ff', transparent: true, opacity: 0.35 });
const etiquetaM = (price) => lam({ map: canvasTex(128, 48, (g, w, h) => { g.fillStyle = '#fff8d6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#c0392b'; g.lineWidth = 4; g.strokeRect(2, 2, w - 4, h - 4); g.fillStyle = '#1b1340'; g.font = 'bold 30px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(`$${price}`, w / 2, h / 2 + 1); }) });
export function makeCardOnStand(imgUrl, price) {
  const g = new THREE.Group();
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.015, 0.12), acrilico); base.position.y = 0.008; g.add(base);
  const respaldo = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.3, 0.008), acrilico); respaldo.position.set(0, 0.16, -0.035); respaldo.rotation.x = -0.28; g.add(respaldo);
  const tex = canvasTex(128, 180, (c, w, h) => { c.fillStyle = '#2b2060'; c.fillRect(0, 0, w, h); });
  loadImage(imgUrl).then((img) => { if (!img) return; const c = tex.image.getContext('2d'); c.fillStyle = '#ffd23d'; c.fillRect(0, 0, 128, 180); drawCover(c, img, 5, 5, 118, 170); tex.needsUpdate = true; });
  const carta = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.26), lam({ map: tex })); carta.position.set(0, 0.165, -0.025); carta.rotation.x = -0.28; g.add(carta);
  const et = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.045), etiquetaM(price)); et.position.set(0, 0.03, 0.062); et.rotation.x = -0.5; g.add(et);
  return g;
}

// ---------- mesa de juego (Sala 2) ----------
// Los jugadores se sientan en los extremos (eje X) y juegan en el tapete.
export function buildGameTable(x, z, idx) {
  const g = new THREE.Group(); g.position.set(x, 0, z);
  const wood = lam({ color: '#5b3a22' }), metal = lam({ color: '#3a3a3a' }), seatM = lam({ color: '#c0392b' });
  const mat = canvasTex(384, 256, (c, w, h) => {
    c.fillStyle = '#163b6b'; c.fillRect(0, 0, w, h);
    c.strokeStyle = '#ffd23d'; c.lineWidth = 6; c.strokeRect(8, 8, w - 16, h - 16);
    c.setLineDash([10, 8]); c.lineWidth = 3; c.strokeStyle = '#ffffffaa';
    for (const cx of [100, 284]) c.strokeRect(cx - 42, h / 2 - 58, 84, 116);
    c.setLineDash([]); c.fillStyle = '#ffd23d'; c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText('VS', w / 2, h / 2); c.font = 'bold 16px sans-serif'; c.fillStyle = '#ffffffcc'; c.fillText('CRIATURAS TCG', w / 2, 30); c.fillText('MESA ' + (idx + 1), w / 2, h - 28);
  });
  const top = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.06, 0.86), [wood, wood, lam({ map: mat }), wood, wood, wood]);
  top.position.y = 0.74; g.add(top);
  for (const [lx, lz] of [[-0.56, -0.36], [0.56, -0.36], [-0.56, 0.36], [0.56, 0.36]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.72, 0.07), wood); leg.position.set(lx, 0.36, lz); g.add(leg);
  }
  for (const sx of [-1, 1]) {
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.08, 12), seatM); seat.position.set(sx * 0.98, 0.45, 0); g.add(seat);
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.42, 8), metal); post.position.set(sx * 0.98, 0.21, 0); g.add(post);
  }
  const hit = new THREE.Mesh(new THREE.BoxGeometry(2.4, 1.4, 1.2), new THREE.MeshBasicMaterial({ visible: false }));
  hit.position.y = 0.7; hit.userData = { kind: 'juego', idx }; g.add(hit);
  return {
    group: g, hit,
    seats: [new THREE.Vector3(x - 0.98, 0, z), new THREE.Vector3(x + 0.98, 0, z)],
    cardSlots: [new THREE.Vector3(x - 0.3, 0.78, z), new THREE.Vector3(x + 0.3, 0.78, z)],
    col: { minX: x - 0.68, maxX: x + 0.68, minZ: z - 0.45, maxZ: z + 0.45 },
  };
}

// Carta boca arriba sobre la mesa de juego (sin precio)
export function makePlayedCard(imgUrl) {
  const tex = canvasTex(128, 180, (g, w, h) => { g.fillStyle = '#2b2060'; g.fillRect(0, 0, w, h); });
  loadImage(imgUrl).then((img) => {
    if (!img) return;
    const g = tex.image.getContext('2d');
    g.fillStyle = '#ffd23d'; g.fillRect(0, 0, 128, 180); drawCover(g, img, 6, 6, 116, 168); tex.needsUpdate = true;
  });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.2, 0.28), lam({ map: tex }));
  m.rotation.x = -Math.PI / 2; return m;
}

// ---------- decoración de Navidad (solo en temporada) ----------
export function buildNavidad(scene, colliders) {
  const g = new THREE.Group(); g.userData.vivo = true;
  const verde = lam({ color: '#1f7a3a' }), verde2 = lam({ color: '#2a9a4a' }), tronco = lam({ color: '#6b4226' });
  // arbolito junto a la entrada, del lado derecho
  const tx = 5.2, tz = 4.3;
  const t0 = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, 0.4, 8), tronco); t0.position.set(tx, 0.2, tz); g.add(t0);
  [[0.75, 0.9, 0.75], [0.6, 0.8, 1.3], [0.42, 0.7, 1.8]].forEach(([r, h, y], i) => { const c = new THREE.Mesh(new THREE.ConeGeometry(r, h, 10), i % 2 ? verde2 : verde); c.position.set(tx, y, tz); g.add(c); });
  const estrella = new THREE.Mesh(new THREE.OctahedronGeometry(0.16), new THREE.MeshBasicMaterial({ color: '#ffd23d' })); estrella.position.set(tx, 2.25, tz); g.add(estrella);
  const esferas = ['#e63946', '#ffd23d', '#3b9bff', '#ffffff', '#ff7ac6'];
  for (let i = 0; i < 16; i++) {
    const y = 0.75 + (i % 4) * 0.33, r = 0.68 - (i % 4) * 0.14, a = i * 2.4;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 6), new THREE.MeshBasicMaterial({ color: esferas[i % esferas.length] }));
    b.position.set(tx + Math.cos(a) * r * 0.85, y, tz + Math.sin(a) * r * 0.85); g.add(b);
  }
  colliders.push({ minX: tx - 0.7, maxX: tx + 0.7, minZ: tz - 0.7, maxZ: tz + 0.7 });
  // regalos al pie
  [['#e63946', 0.5, 0.2], ['#3b9bff', -0.45, 0.35], ['#ffd23d', 0.1, 0.55]].forEach(([c, dx, dz]) => {
    const r = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.24, 0.28), lam({ color: c })); r.position.set(tx + dx, 0.12, tz - dz); g.add(r);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.25, 0.05), lam({ color: '#fff' })); l.position.copy(r.position); g.add(l);
  });
  // nochebuenas en macetas
  for (const [x, z] of [[-2.25, 4.6], [4.35, 3.15]]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.15, 0.35, 10), lam({ color: '#c0643b' })); pot.position.set(x, 0.18, z); g.add(pot);
    for (let k = 0; k < 6; k++) {
      const p = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.3, 4), lam({ color: k % 3 ? '#d62839' : '#2a7a3a' }));
      const a = k * Math.PI / 3; p.position.set(x + Math.cos(a) * 0.14, 0.5, z + Math.sin(a) * 0.14); p.rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1); g.add(p);
    }
    const cen = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 6), new THREE.MeshBasicMaterial({ color: '#ffd23d' })); cen.position.set(x, 0.55, z); g.add(cen);
    colliders.push({ minX: x - 0.25, maxX: x + 0.25, minZ: z - 0.25, maxZ: z + 0.25 });
  }
  // póster de temporada junto a la puerta (por dentro)
  const pos = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.9), lam({ map: imagePoster('img/navidad/poster_navidad.webp', 256, 384) }));
  pos.position.set(-1.75, 1.75, 4.99); pos.rotation.y = Math.PI; g.add(pos);
  // piñata de estrella colgada del techo
  const pin = new THREE.Group(); pin.position.set(0, 2.45, 0.2);
  pin.add(new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), lam({ color: '#ff7ac6' })));
  const picos = ['#ffd23d', '#3b9bff', '#e63946', '#34d399', '#ff9f1c', '#a66bff', '#ffd23d'];
  picos.forEach((c, i) => {
    const a = i / 7 * Math.PI * 2, p = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.42, 8), lam({ color: c }));
    p.position.set(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0); p.rotation.z = a - Math.PI / 2; pin.add(p);
  });
  const hilo = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.6, 4), lam({ color: '#ddd' })); hilo.position.y = 0.5; pin.add(hilo);
  g.add(pin);
  // series de luces en lo alto de las paredes (parpadean)
  const pts = [];
  for (let x = -6.8; x <= 4.6; x += 0.6) pts.push([x, -4.88]);
  for (let z = -4.8; z <= 4.8; z += 0.6) { pts.push([-6.88, z]); pts.push([6.88, z]); }
  for (let x = -6.8; x <= 6.8; x += 0.6) if (Math.abs(x) > 1.3) pts.push([x, 4.88]);
  const luces = new THREE.InstancedMesh(new THREE.SphereGeometry(0.05, 6, 4), new THREE.MeshBasicMaterial({ color: '#ffffff' }), pts.length);
  const m4 = new THREE.Matrix4(), colores = ['#ff3b3b', '#3bff6e', '#ffd23d', '#3b9bff'].map((c) => new THREE.Color(c));
  pts.forEach(([x, z], i) => { m4.makeTranslation(x, 2.95 + (i % 2) * 0.06, z); luces.setMatrixAt(i, m4); luces.setColorAt(i, colores[i % 4]); });
  g.add(luces); scene.add(g);
  let paso = 0;
  const anim = (t) => {
    pin.rotation.y = Math.sin(t * 0.8) * 0.4; estrella.rotation.y = t;
    const k = Math.floor(t * 2); if (k === paso) return; paso = k;
    for (let i = 0; i < pts.length; i++) luces.setColorAt(i, colores[(i + k) % 4]);
    luces.instanceColor.needsUpdate = true;
  };
  return { group: g, anim };
}
