import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Book } from './book.js';
import { Box } from './box.js';
import { tween, wrap, canvas, texture } from './util.js';
import { PAL, shelfMaterial, buildRoom, buildLamp, buildVase, buildBookStack, buildTrailingPlant, buildEnvelope, buildDesk } from './decor.js';
import rawContent from './content.js';
import { normalize, fill } from './format.js';

const $ = id => document.getElementById(id);
const content = normalize(rawContent); // formats courts de content.js -> format complet (voir format.js)
const T = content.ui, TT = T.terminal; // textes de l'interface (content.ui, français par défaut)
document.title = T.title; document.documentElement.lang = T.lang;
$('close').textContent = T.close; $('close').setAttribute('aria-label', T.close.replace(/^\W+/, ''));
await Promise.all(['48px Caveat', '700 48px Caveat', '48px "Special Elite"'].map(f => document.fonts.load(f).catch(() => {})));

// Deux canvas : l'arrière-plan (flouté en CSS pendant un focus) et l'objet au premier plan (calque 1).
const bgR = new THREE.WebGLRenderer({ canvas: $('bg'), antialias: true });
const fgR = new THREE.WebGLRenderer({ canvas: $('fg'), antialias: true, alpha: true });
const theme = { paint: '#7d927b', wall: '#d9dcd6', ...content.theme };
document.documentElement.style.setProperty('--paint', theme.paint); // même peinture pour la porte de l'intro
bgR.setClearColor(theme.wall); fgR.setClearColor(0, 0);
// Ombres douces de la lumière du jour, seulement à l'arrière-plan (le premier plan n'affiche que l'objet ouvert).
bgR.shadowMap.enabled = true; bgR.shadowMap.type = THREE.PCFShadowMap; // ombres nettes (style low-poly)
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(35, 1, 0.1, 100);
// Ambiance : pièce claire. Lumière du jour qui entre par une fenêtre à gauche (ombres douces) + ciel diffus.
const hemi = new THREE.HemisphereLight('#f4f6ff', '#b8a68e', 1.7), sun = new THREE.DirectionalLight('#fff4e4', 2.4);
sun.position.set(-9, 13, 12); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
sun.shadow.bias = -0.0005; sun.shadow.normalBias = 0.03;
Object.assign(sun.shadow.camera, { left: -16, right: 12, top: 14, bottom: -6, near: 1, far: 45 });
hemi.layers.enableAll(); sun.layers.enableAll(); scene.add(hemi, sun, sun.target);
// Lumière de lecture : n'éclaire que le calque 1 (livre ouvert, tirage), pas la pièce tamisée derrière.
const reading = new THREE.DirectionalLight('#fff3df', 0.35); reading.position.set(3, 8, 20); reading.layers.set(1); scene.add(reading);

const shelf = (await new GLTFLoader().loadAsync('./shelf.glb')).scene;
scene.add(shelf);
// Étagère et portes peintes, plateaux en chêne (le GLB n'a qu'un matériau gris uni, « Material »).
const shelfMat = shelfMaterial({ paint: theme.paint });
shelf.traverse(n => { if (n.isMesh && n.material.name === 'Material') n.material = shelfMat; });
const node = n => shelf.getObjectByName(n);
const items = [];
const place = (obj, kind, api, pos) => {
  obj.position.copy(pos); scene.add(obj);
  const it = { obj, kind, api, home: pos.clone(), lift: 0 };
  obj.traverse(n => n.userData.item = it); items.push(it); return it;
};
const left = s => s.position.x - s.userData.width / 2;

// Livres (gros projets) + À propos : debout, le dos face à nous.
async function shelveBooks(list, slot, x0) {
  let x = left(slot) + x0;
  for (const d of list) {
    const b = await Book.create(d), s = d.scale ?? 1;
    b.object.scale.setScalar(s); x += 0.17 * s;
    place(b.object, 'book', b, new THREE.Vector3(x, slot.position.y, 0.80));
    x += 0.17 * s + 0.02;
  }
  return x; // bord droit du dernier livre
}
// Tests : ?livres=5 remplit la rangée du haut avec des copies du livre « À propos ».
const nAbout = +new URLSearchParams(location.search).get('livres') || 0;
const aboutList = nAbout ? Array.from({ length: nAbout }, (_, i) => ({ ...content.about[i % content.about.length], spine: { title: 'Livre ' + (i + 1) } })) : content.about;
const aboutEnd = await shelveBooks(aboutList, node('Slot_About'), 0.35);
await shelveBooks(content.books, node('Slot_Books'), 0.35);
// Capsules (petits projets) : rangée défilante. Il en tient row.per dans la case (4 aujourd'hui) ;
// au-delà, des flèches font glisser la rangée et les capsules rétrécissent en sortant par les côtés.
const BOX_STEP = 1.3, BOX_W = 1.0, boxSlot = node('Slot_Boxes'), boxes = [];
// Tests : ?capsules=9 remplit la rangée avec des copies numérotées des capsules existantes.
const nTest = +new URLSearchParams(location.search).get('capsules') || 0;
const boxList = nTest ? Array.from({ length: nTest }, (_, i) => ({ ...content.boxes[i % content.boxes.length], name: 'Capsule ' + (i + 1) })) : content.boxes;
for (const d of boxList) {
  const bx = await Box.create(d), it = place(bx.object, 'box', bx, new THREE.Vector3(0, boxSlot.position.y, 0.42));
  bx.object.userData.box = bx; it.data = d; boxes.push(it);
}
const row = { per: Math.max(1, Math.floor((boxSlot.userData.width - 0.3 - BOX_W) / BOX_STEP) + 1), pos: 0, busy: false };
row.max = Math.max(0, boxes.length - row.per);
row.x0 = boxSlot.position.x - (Math.min(row.per, boxes.length) - 1) * BOX_STEP / 2; // rangée visible centrée
/** pos = indice (décimal) de la première capsule visible. */
function layoutBoxes(pos) {
  row.pos = pos;
  boxes.forEach((it, i) => {
    const k = i - pos, out = Math.max(0, -k, k - (row.per - 1)), s = Math.max(0, 1 - out * 1.6); // hors fenêtre : rétrécit
    it.home.x = it.obj.position.x = row.x0 + k * BOX_STEP;
    it.obj.scale.setScalar(Math.max(s, 1e-3)); it.obj.visible = s > 0.01;
  });
}
layoutBoxes(0);
async function scrollBoxes(dir) {
  const to = Math.min(row.max, Math.max(0, Math.round(row.pos) + dir));
  if (mode !== 'shelf' || row.busy || to === row.pos) return;
  row.busy = true; const from = row.pos;
  await tween(450, t => layoutBoxes(from + (to - from) * t));
  row.busy = false;
}
// Expériences : portes fermées + panneau
{ const [c, g] = canvas(1024, 227), e = content.experience;
  g.fillStyle = '#e9dfc8'; g.fillRect(0, 0, 1024, 227); g.strokeStyle = '#5a4630'; g.lineWidth = 8; g.strokeRect(14, 14, 996, 199);
  g.fillStyle = '#3b2c1f'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = "700 120px Caveat, cursive"; g.fillText(e.title, 512, e.subtitle ? 95 : 113, 940);
  if (e.subtitle) { g.font = '56px Caveat, cursive'; g.fillText(e.subtitle, 512, 175, 900); }
  node('Shelf_Sign').traverse(n => { if (n.isMesh && n.material.name === 'Shelf_SignFace') { n.material.map = texture(c); n.material.color.set('#fff'); n.material.needsUpdate = true; } });
  for (const d of ['Shelf_DoorL', 'Shelf_DoorR']) node(d).traverse(n => n.userData.item = { kind: 'doors' });
  node('Shelf_Sign').traverse(n => n.userData.item = { kind: 'doors' }); // cliquer le panneau secoue aussi
}
// Portes à la taille de l'ouverture : dans le GLB elles s'arrêtaient à y = 2.07 alors que l'ouverture
// commence à 1.83 (on voyait le plancher). Elles recouvrent maintenant le cadre de ~0.08 de chaque côté.
// Pivots : charnière extérieure, bas de la porte. Ouverture mesurée : x -1.95..4.20, y 1.83..3.42, façade z = 0.847.
const DOOR = { x0: -2.13, x1: 4.35, y0: 1.75, y1: 3.5, z: 0.90 }, DOOR_W = (DOOR.x1 - DOOR.x0) / 2;
{ const L = node('Shelf_DoorL'), R = node('Shelf_DoorR'), sx = DOOR_W / 3.085, sy = (DOOR.y1 - DOOR.y0) / 1.337;
  L.position.set(DOOR.x0, DOOR.y0, DOOR.z); R.position.set(DOOR.x1, DOOR.y0, DOOR.z);
  for (const d of [L, R]) d.scale.set(sx, sy, 1);
  const s = node('Shelf_Sign'); s.position.set((DOOR.x0 + DOOR.x1) / 2, (DOOR.y0 + DOOR.y1) / 2, DOOR.z + 0.085); // devant les portes
}

// Caméra : cadre toute l'étagère, quelle que soit la taille de l'écran.
const box3 = new THREE.Box3().setFromObject(shelf), size = box3.getSize(new THREE.Vector3()), center = box3.getCenter(new THREE.Vector3());
const TAN = Math.tan(THREE.MathUtils.degToRad(cam.fov / 2));
const viewH = d => 2 * d * TAN, viewW = d => viewH(d) * cam.aspect;

// ---- Décor : pièce claire, lampe à droite, objets posés sur et dans l'étagère
buildRoom(scene, box3, { wall: theme.wall });
sun.target.position.copy(center);
buildLamp(scene, new THREE.Vector3(box3.max.x + 1.6, box3.min.y, 1.6));
// Lettre : juste après le dernier livre de la rangée du haut (largeur 1.2, légèrement tournée).
const letterX = aboutEnd + 0.75, letterRight = letterX + 0.62;
let decorStop = null; // x (monde) où commence la pile de livres : l'indice s'arrête avant
const TOP_Y = box3.max.y; // dessus de l'étagère
{ const add = (o, x, y, z, ry = 0) => { o.position.set(x, y, z); o.rotation.y = ry; scene.add(o); return o; };
  // Dessus : plante retombante à gauche, vase boule à droite
  add(buildTrailingPlant(), box3.min.x + 0.9, TOP_Y, 0.1);
  add(buildVase({ color: PAL.cream, shape: 'round', h: 0.85 }), box3.max.x - 1.1, TOP_Y, 0.1);
  // Case du haut, de gauche à droite : livres « about », la lettre juste après, puis la déco dans la place qui reste.
  // Plus il y a de livres, moins il y a de déco : la coupe part d'abord, puis le vase.
  const slotA = node('Slot_About'), xa = left(slotA) + slotA.userData.width, ya = slotA.position.y;
  const free = xa - (content.contact ? letterRight : aboutEnd);
  if (free > 0.8) add(buildVase({ color: PAL.stone, shape: 'tall', h: 1.15 }), xa - 0.55, ya, 0.2);
  if (free > 1.7) add(buildVase({ color: PAL.white, shape: 'bowl', h: 0.35 }), xa - 0.55 - Math.min(1.1, (free - 0.8) / 2 + 0.3), ya, 0.35);
  if (free < 0.1) console.warn('Rangée du haut pleine : trop de livres dans content.about');
  // Case des livres : pile de livres couchés au bout, petite boule dessus
  const slotB = node('Slot_Books'), stack = add(buildBookStack(), left(slotB) + slotB.userData.width - 0.72, slotB.position.y, 0.3, 0.05);
  add(buildVase({ color: PAL.graphite, shape: 'round', h: 0.4 }), stack.position.x + 0.1, slotB.position.y + stack.userData.height, 0.3);
  decorStop = stack.position.x - 0.62;
}
// Lettre (fiche de contact) dans la case du haut, à côté du livre « À propos » ; bureau avec ordinateur à gauche.
if (content.contact) {
  const slotA = node('Slot_About'), env = buildEnvelope(content.contact.label ?? 'Contact');
  place(env, 'contact', content.contact, new THREE.Vector3(letterX, slotA.position.y, 0.35)).obj.rotation.y = -0.18;
}
const desk = buildDesk(), deskSize = desk.userData.size;
desk.position.set(box3.min.x - 0.7 - deskSize.w / 2, box3.min.y, box3.min.z + deskSize.d / 2); scene.add(desk);
// Le PC est cliquable (écran, clavier, tour) : seul l'écran avance au survol.
if (content.pc) {
  const mon = desk.getObjectByName('Monitor'), pc = { obj: mon, kind: 'pc', api: content.pc, home: mon.position.clone(), lift: 0 };
  for (const n of ['Monitor', 'Keyboard', 'Tower']) desk.getObjectByName(n).traverse(o => o.userData.item = pc);
  items.push(pc);
}
// Cadre de la caméra en paysage : étagère + bureau (en portrait, l'étagère seule).
const wideBox = box3.clone().expandByObject(desk), wideSize = wideBox.getSize(new THREE.Vector3()), wideCenter = wideBox.getCenter(new THREE.Vector3());
// Tout ce qui est à l'étagère ou posé dessus projette et reçoit des ombres.
for (const root of [shelf, ...items.map(it => it.obj)]) root.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
const fitDist = (w, h) => Math.max(h / 2 / TAN, w / 2 / (TAN * cam.aspect));
// Position de repos de la caméra (recalculée au redimensionnement) ; l'intro part d'ailleurs et y arrive.
const rest = { pos: new THREE.Vector3(), look: new THREE.Vector3() };
let introRunning = false, camHeld = false; // camHeld : la caméra est ailleurs (zoom sur l'écran du PC)
// Écran étroit : deux vues, l'étagère ou le bureau (bouton ou balayage horizontal pour passer de l'une à l'autre).
// Écran large : une seule vue qui cadre les deux.
let view = 'shelf';
const deskBox = new THREE.Box3().setFromObject(desk), deskBoxSize = deskBox.getSize(new THREE.Vector3()), deskCenter = deskBox.getCenter(new THREE.Vector3());
const isWide = () => cam.aspect > 1.15;
function computeRest() {
  if (!isWide() && view === 'desk') {
    // bureau seul, un peu en plongée : écran, clavier et chaise dans le cadre
    rest.pos.set(deskCenter.x, deskCenter.y + 1.6, deskBox.max.z + fitDist(deskBoxSize.x + 0.8, deskBoxSize.y + 1.2) * 1.05);
    rest.look.set(deskCenter.x, deskCenter.y + 0.4, deskCenter.z);
    return;
  }
  // légèrement en plongée, avec un peu de marge : on voit le parquet devant l'étagère
  // +1 en hauteur : les objets posés sur le dessus restent dans le cadre
  const wide = isWide(), cx = wide ? wideCenter.x : center.x, w = wide ? wideSize.x + 1.5 : size.x;
  rest.pos.set(cx, center.y + 1.3, size.z / 2 + fitDist(w, size.y + 1) * 1.12); rest.look.set(cx, center.y + 0.1, center.z);
}
function resize() {
  for (const r of [bgR, fgR]) { r.setPixelRatio(Math.min(devicePixelRatio, 2)); r.setSize(innerWidth, innerHeight, false); }
  cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix();
  computeRest();
  if (!introRunning && !camHeld) { cam.position.copy(rest.pos); cam.lookAt(rest.look); }
}
addEventListener('resize', resize); resize();

const setLayer = (o, n) => o.traverse(c => c.layers.set(n));
const focus = (o, on) => { $('bg').classList.toggle('blur', on); setLayer(o, on ? 1 : 0); };
const ui = (nav, close) => { $('nav').classList.toggle('on', nav); $('close').classList.toggle('on', close); };
let mode = 'shelf', current = null;

// ---- Livre : arrive vers nous, la couverture s'ouvre, lecture page par page
// Une page fait 1.15 de large (le dos est à x = 0). Sur écran étroit, on n'en montre qu'une à la fois.
const PAGE = 0.575;
const onePage = () => cam.aspect < 1;
let side = 0, paging = false; // page visible en mode une page : 0 gauche, 1 droite
async function openBook(it) {
  mode = 'busy'; current = it; side = 0; const o = it.obj, b = it.api, s = o.scale.x;
  focus(o, true);
  const one = onePage(), off = one ? PAGE * s : 0; // décalage du dos pour centrer la page gauche
  const d = one ? fitDist(2 * PAGE * s * 1.08, 1.6 * s * 1.25) : fitDist(2.5 * s * 1.15, 1.6 * s * 1.35);
  const cx = cam.position.x, top = cam.position.y - 0.8 * s, z = cam.position.z - d;
  const p0 = o.position.clone(), r0 = o.rotation.y, rx0 = o.rotation.x; // rx0 : bascule du survol, remise à plat
  await tween(900, t => { o.position.lerpVectors(p0, new THREE.Vector3(cx - PAGE * s, top, z), t); o.rotation.y = r0 + (-Math.PI / 2 - r0) * t; o.rotation.x = rx0 * (1 - t); });
  await b.open(t => { o.rotation.y = -Math.PI / 2 * (1 + t); o.position.x = cx - PAGE * s * (1 - t) + off * t; });
  mode = 'book'; ui(true, true);
}
/** Mode une page : fait glisser le livre pour montrer la page gauche (0) ou droite (1). */
function showSide(to) {
  const o = current.obj, x0 = o.position.x, x1 = cam.position.x + PAGE * o.scale.x * (to ? -1 : 1);
  side = to; return tween(450, t => { o.position.x = x0 + (x1 - x0) * t; });
}
async function turn(dir) {
  if (mode !== 'book' || paging) return;
  const b = current.api;
  if (!onePage()) return dir > 0 ? b.next() : b.prev();
  paging = true;
  try {
    const hasRight = b.spread * 2 + 1 < (b.data.pages?.length ?? 0);
    if (dir > 0 && side === 0 && hasRight) await showSide(1);
    else if (dir < 0 && side === 1) await showSide(0);
    else {
      const s0 = b.spread; await (dir > 0 ? b.next() : b.prev());
      if (b.spread !== s0) await showSide(dir > 0 ? 0 : 1);
    }
  } finally { paging = false; }
}
async function closeBook() {
  const it = current, o = it.obj, b = it.api, s = o.scale.x, cx = cam.position.x, off = o.position.x - cx;
  mode = 'busy'; ui(false, false);
  await b.close(t => { o.rotation.y = -Math.PI / 2 * (1 + t); o.position.x = cx - PAGE * s * (1 - t) + off * t; });
  $('bg').classList.remove('blur');
  const p0 = o.position.clone(), r0 = o.rotation.y;
  await tween(800, t => { o.position.lerpVectors(p0, it.home, t); o.rotation.y = r0 * (1 - t); });
  it.lift = 0; o.rotation.x = 0; // revient droit, sans sursaut du survol
  setLayer(o, 0); mode = 'shelf'; current = null;
}

// ---- Capsule : le couvercle s'envole, un tirage sort et vient vers nous, une fiche flotte à côté
let printFrom = null;
const PRINT = { w: 0.8, h: 0.973 }; // tirage du GLB : origine en bas au centre
const GAP = 24, TOP = 72;           // marges en px ; TOP laisse la place au bouton Fermer
const sideBySide = () => cam.aspect > 1;
const cardWidth = () => Math.min(340, innerWidth * 0.42);
async function openBox(it) {
  mode = 'busy'; current = it; const box = it.obj.userData.box;
  await box.open();
  const p = box.print; printFrom = { parent: p.parent, m: p.matrixWorld.clone() };
  scene.attach(p); focus(p, true);
  let target;
  if (sideBySide()) {
    // Paysage : tirage + fiche centrés ensemble, la taille du tirage s'adapte à la place laissée par la fiche.
    const W = innerWidth, H = innerHeight, cw = cardWidth();
    const k = Math.min((W - cw - 3 * GAP) / PRINT.w, Math.min(H * 0.62, H - 2 * TOP) / PRINT.h); // pixels par unité
    const d = H / (k * viewH(1)), pxX = (W - (PRINT.w * k + GAP + cw)) / 2 + PRINT.w * k / 2;
    target = new THREE.Vector3(cam.position.x + (pxX - W / 2) / k, cam.position.y - PRINT.h / 2, cam.position.z - d);
  } else {
    const d = fitDist(PRINT.w * 1.2, PRINT.h / 0.45);
    target = new THREE.Vector3(cam.position.x, cam.position.y - PRINT.h / 2 + viewH(d) * 0.18, cam.position.z - d);
  }
  const q1 = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.035));
  const p0 = p.position.clone(), q0 = p.quaternion.clone();
  await tween(900, t => { p.position.lerpVectors(p0, target, t); p.quaternion.slerpQuaternions(q0, q1, t); });
  showCard(it.data.card ?? {}, p);
  mode = 'box'; ui(false, true);
}
async function closeBox() {
  const it = current, box = it.obj.userData.box, p = box.print;
  mode = 'busy'; ui(false, false); hideCard(); $('bg').classList.remove('blur');
  const p0 = p.position.clone(), q0 = p.quaternion.clone(), p1 = new THREE.Vector3(), q1 = new THREE.Quaternion();
  printFrom.m.decompose(p1, q1, new THREE.Vector3());
  await tween(800, t => { p.position.lerpVectors(p0, p1, t); p.quaternion.slerpQuaternions(q0, q1, t); });
  printFrom.parent.attach(p); setLayer(p, 0);
  await box.close();
  mode = 'shelf'; current = null;
}
let cardAnchor = null;
function showCard(c, anchor) {
  const el = $('card').firstElementChild; el.replaceChildren();
  const add = (tag, text, cls) => { const e = document.createElement(tag); e.textContent = text; if (cls) e.className = cls; el.append(e); return e; };
  add('h2', c.title ?? ''); if (c.subtitle) add('div', c.subtitle, 'sub'); if (c.text) add('p', c.text);
  if (c.tags?.length) { const t = add('div', '', 'tags'); for (const s of c.tags) { const e = document.createElement('span'); e.textContent = s; t.append(e); } }
  for (const l of c.links ?? []) { const a = add('a', '→ ' + l.label); a.href = l.url; a.target = '_blank'; a.rel = 'noopener'; }
  cardAnchor = anchor; $('card').classList.add('on');
}
function hideCard() { $('card').classList.remove('on'); cardAnchor = null; }
function placeCard() {
  if (!cardAnchor) return;
  const el = $('card'), wide = sideBySide();
  if (cardAnchor === 'center') {
    el.style.width = Math.min(380, innerWidth - 32) + 'px';
    el.style.left = (innerWidth - el.offsetWidth) / 2 + 'px';
    el.style.top = Math.max(TOP, (innerHeight - el.offsetHeight) / 2) + 'px';
    return;
  }
  el.style.width = wide ? cardWidth() + 'px' : '';
  // Ancre : milieu du bord droit du tirage (paysage) ou son bord bas (portrait).
  const v = cardAnchor.localToWorld(new THREE.Vector3(wide ? PRINT.w / 2 : 0, wide ? PRINT.h / 2 : -0.06, 0)).project(cam);
  const x = (v.x + 1) / 2 * innerWidth, y = (1 - v.y) / 2 * innerHeight, h = el.offsetHeight;
  const clampTop = t => Math.max(TOP, Math.min(t, innerHeight - h - 16));
  if (wide) { el.style.left = Math.min(x + GAP, innerWidth - el.offsetWidth - 16) + 'px'; el.style.top = clampTop(y - h / 2) + 'px'; }
  else { el.style.left = (innerWidth - el.offsetWidth) / 2 + 'px'; el.style.top = clampTop(y + 12) + 'px'; }
}

// ---- Portes des expériences : verrouillées, elles tremblent un peu
// Le panneau est scotché sur les deux portes : il avance avec leurs bords centraux et se balance un peu.
const sign = node('Shelf_Sign'), signHome = { z: sign.position.z, rz: sign.rotation.z };
let rattling = false;
async function rattle() {
  if (rattling) return; rattling = true;
  const L = node('Shelf_DoorL'), R = node('Shelf_DoorR');
  await tween(800, (_, t) => {
    const k = 1 - t, a = Math.abs(Math.sin(t * Math.PI * 6) * 0.04 * k);
    L.rotation.y = -a; R.rotation.y = a;
    sign.position.z = signHome.z + DOOR_W * Math.sin(a);
    sign.rotation.z = signHome.rz + Math.sin(t * Math.PI * 9) * 0.035 * k;
    sign.rotation.x = -Math.sin(t * Math.PI * 7) * 0.05 * k;
  });
  sign.position.z = signHome.z; sign.rotation.set(0, 0, signHome.rz); rattling = false;
}

// ---- Entrées
const ray = new THREE.Raycaster(); ray.layers.enableAll();
const ptr = new THREE.Vector2();
// Le raycaster touche aussi les objets masqués (ex. la feuille qui tourne, cachée dans chaque livre) : on les ignore.
const shown = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
/** Rectangle écran (px) des parties visibles d'un objet. */
const corner = new THREE.Vector3(), bbox = new THREE.Box3();
function screenRect(obj) {
  bbox.makeEmpty(); obj.traverse(n => { if (n.isMesh && shown(n)) bbox.expandByObject(n); });
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (let i = 0; i < 8; i++) {
    corner.set(i & 1 ? bbox.max.x : bbox.min.x, i & 2 ? bbox.max.y : bbox.min.y, i & 4 ? bbox.max.z : bbox.min.z).project(cam);
    const x = (corner.x + 1) / 2 * innerWidth, y = (1 - corner.y) / 2 * innerHeight;
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  return { x0, y0, x1, y1 };
}
// Un dos de livre ne fait que 12 à 25 px de large : zone cliquable élargie à BOOK_PX, au livre le plus proche.
const BOOK_PX = 44;
function nearestBook(x, y) {
  let best = null, bestD = Infinity;
  for (const it of items) {
    if (it.kind !== 'book') continue;
    const r = screenRect(it.obj), cx = (r.x0 + r.x1) / 2, d = Math.abs(x - cx);
    if (y >= r.y0 && y <= r.y1 && d <= Math.max(BOOK_PX, r.x1 - r.x0) / 2 && d < bestD) { best = it; bestD = d; }
  }
  return best;
}
const pick = e => {
  ptr.set(e.clientX / innerWidth * 2 - 1, -e.clientY / innerHeight * 2 + 1); ray.setFromCamera(ptr, cam);
  // Premier objet VISIBLE touché : si c'est l'étagère, on ne sélectionne pas ce qui est caché derrière.
  const first = ray.intersectObjects(scene.children, true).find(h => shown(h.object))?.object.userData.item;
  return first ?? nearestBook(e.clientX, e.clientY);
};
let hover = null, down = null;
addEventListener('pointermove', e => {
  hover = mode === 'shelf' ? pick(e) : null;
  document.body.style.cursor = hover || mode === 'book' ? 'pointer' : '';
});
addEventListener('pointerdown', e => down = [e.clientX, e.clientY]);
addEventListener('pointerup', e => {
  if (introRunning) return; // la porte gère ses propres gestes
  if (!down || e.target.closest?.('.ui')) return;
  const dx = e.clientX - down[0], dy = e.clientY - down[1];
  // Balayage horizontal sur la rangée des capsules (tactile ou souris) : fait défiler.
  if (mode === 'shelf' && Math.abs(dx) > 40 && Math.abs(dx) > 1.5 * Math.abs(dy) && inBoxRow(down[1])) return scrollBoxes(dx < 0 ? 1 : -1);
  // Ailleurs, sur écran étroit : balayage vers la droite = bureau (à gauche), vers la gauche = étagère.
  if (mode === 'shelf' && !isWide() && Math.abs(dx) > 50 && Math.abs(dx) > 1.5 * Math.abs(dy)) return goView(dx > 0 ? 'desk' : 'shelf');
  if (Math.hypot(dx, dy) > 6) return;
  act(mode === 'shelf' ? pick(e) : null, e.clientX);
});
async function goView(v) {
  if (mode !== 'shelf' || view === v || isWide()) return;
  mode = 'busy'; camHeld = true; view = v; hintShown = true;
  const p0 = cam.position.clone(), l0 = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion).multiplyScalar(10).add(p0);
  computeRest(); const look = new THREE.Vector3();
  await tween(900, t => { cam.position.lerpVectors(p0, rest.pos, t); cam.lookAt(look.lerpVectors(l0, rest.look, t)); });
  camHeld = false; cam.position.copy(rest.pos); cam.lookAt(rest.look); mode = 'shelf';
}
// Bouton de changement de vue (écran étroit seulement)
$('viewBtn').onclick = () => goView(view === 'shelf' ? 'desk' : 'shelf');
function placeViewBtn() {
  const el = $('viewBtn'), on = mode === 'shelf' && !isWide() && !!content.pc;
  el.classList.toggle('on', on); if (!on) return;
  el.textContent = view === 'shelf' ? T.toDesk : T.toShelf;
  el.style.left = view === 'shelf' ? '16px' : ''; el.style.right = view === 'shelf' ? '' : '16px';
}
// Flèches de la rangée : posées sur les montants de l'étagère, à mi-hauteur des capsules.
const rowY = boxSlot.position.y + 0.55, rowEdge = boxSlot.userData.width / 2 + 0.17;
const rowPt = new THREE.Vector3();
const toScreen = (x, y, z) => { rowPt.set(x, y, z).project(cam); return [(rowPt.x + 1) / 2 * innerWidth, (1 - rowPt.y) / 2 * innerHeight]; };
const inBoxRow = y => { const [, top] = toScreen(boxSlot.position.x, boxSlot.position.y + 1.4, 0.8), [, bot] = toScreen(boxSlot.position.x, boxSlot.position.y, 0.8); return y >= top && y <= bot; };
function placeRowArrows() {
  const show = mode === 'shelf' && view === 'shelf' && row.max > 0;
  for (const [id, side] of [['rowPrev', -1], ['rowNext', 1]]) {
    const el = $(id); el.classList.toggle('on', show); if (!show) continue;
    const [x, y] = toScreen(boxSlot.position.x + side * rowEdge, rowY, 0.95);
    el.style.left = x + 'px'; el.style.top = y + 'px';
    el.disabled = side < 0 ? row.pos <= 0 : row.pos >= row.max;
  }
}
$('rowPrev').onclick = () => scrollBoxes(-1);
$('rowNext').onclick = () => scrollBoxes(1);
// ---- PC : la caméra s'approche de l'écran, qui affiche un terminal (content.pc) par-dessus le rendu 3D.
const screenMesh = desk.getObjectByName('Screen');
function screenRectPx() {
  const { w, h } = screenMesh.userData.size, pts = [[-w / 2, h / 2], [w / 2, -h / 2]].map(([x, y]) => screenMesh.localToWorld(new THREE.Vector3(x, y, 0)).project(cam));
  return { x: (pts[0].x + 1) / 2 * innerWidth, y: (1 - pts[0].y) / 2 * innerHeight, w: (pts[1].x - pts[0].x) / 2 * innerWidth, h: (pts[0].y - pts[1].y) / 2 * innerHeight };
}
function placePc() {
  const el = $('pc'); if (!el.classList.contains('on')) return;
  const r = screenRectPx();
  Object.assign(el.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px', fontSize: Math.max(isWide() ? 9 : 11, r.h / 26) + 'px' });
}
// Terminal : quelques commandes se tapent seules à l'ouverture (pc.boot), puis le visiteur tape les siennes.
// Commandes intégrées : help, projets, ouvrir, contact, clear, exit ; les autres viennent de content.pc.commands.
let pcFrom = null, pcTyping = 0;
const pcHistory = []; let pcHistPos = 0;
const projectList = () => [
  ...items.filter(it => it.kind === 'book' && content.books.includes(it.api.data)).map(it => ({ it, book: true, kind: TT.book, name: it.api.data.spine?.title ?? it.api.data.front?.title ?? 'Livre' })),
  ...boxes.map(it => ({ it, book: false, kind: TT.box, name: it.data.name ?? 'Capsule' })),
];
const norm = t => String(t).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
/** Ferme le PC, revient à l'étagère (vue mobile) puis lance l'action. */
async function leavePcThen(fn) {
  await closePc();
  if (!isWide() && view !== 'shelf') await goView('shelf');
  fn();
}
const BUILTIN = {
  help: { desc: TT.desc.help },
  projets: { desc: TT.desc.projets, alias: ['ls', 'projects'] },
  ouvrir: { desc: TT.desc.ouvrir, alias: ['open'] },
  contact: { desc: TT.desc.contact },
  clear: { desc: TT.desc.clear, alias: ['cls'] },
  exit: { desc: TT.desc.exit, alias: ['quit', 'q'] },
};
function pcCommands(c) {
  const all = { ...BUILTIN };
  for (const [k, v] of Object.entries(c.commands ?? {})) all[k] = typeof v === 'string' || Array.isArray(v) ? { out: v } : v;
  return all;
}
function findCommand(c, name) {
  const all = pcCommands(c), n = norm(name);
  for (const [k, v] of Object.entries(all)) if (norm(k) === n || (v.alias ?? []).some(a => norm(a) === n)) return [k, v];
  return [null, null];
}
/** Exécute une ligne tapée ; print(texte, classe) écrit dans le terminal. */
function runCommand(c, input, print) {
  const [name, ...args] = input.trim().split(/\s+/), arg = args.join(' ');
  if (!name) return;
  const [key, cmd] = findCommand(c, name);
  if (!key) return print(fill(TT.notFound, { cmd: name }), 'err');
  if (key === 'help') {
    const all = pcCommands(c), w = Math.max(...Object.keys(all).map(k => k.length)) + 2;
    for (const [k, v] of Object.entries(all)) print(k.padEnd(w) + (v.desc ?? ''), 'res');
    return;
  }
  if (key === 'projets') {
    projectList().forEach((p, i) => print(`${String(i + 1).padStart(2)}  ${p.name}  (${p.kind})`, 'res'));
    return print(TT.projectsHint, 'dim');
  }
  if (key === 'ouvrir') {
    const list = projectList(), i = /^\d+$/.test(arg) ? +arg - 1 : list.findIndex(p => norm(p.name).includes(norm(arg)) && arg);
    const p = list[i];
    if (!p) return print(arg ? fill(TT.openNotFound, { arg }) : TT.openUsage, 'err');
    print(fill(TT.opening, { name: p.name }), 'res');
    return setTimeout(() => leavePcThen(() => p.book ? openBook(p.it) : openBox(p.it)), 400);
  }
  if (key === 'contact') { print(TT.contact, 'res'); return setTimeout(() => leavePcThen(() => openContact(content.contact)), 400); }
  if (key === 'clear') return $('pc').querySelector('.out').replaceChildren();
  if (key === 'exit') return closePc();
  for (const o of [].concat(cmd.out ?? (cmd.url ? TT.linkOpening : []))) print(o, 'res');
  if (cmd.url === '#') print(TT.noLink, 'dim');
  else if (cmd.url) window.open(cmd.url, '_blank', 'noopener');
}
async function typePc(c) {
  const el = $('pc'), out = el.querySelector('.out'), my = ++pcTyping, prompt = (c.prompt ?? '$') + ' ';
  out.replaceChildren();
  const print = (txt = '', cls = 'res') => { const d = document.createElement('div'); d.className = cls; d.textContent = txt; out.append(d); el.scrollTop = el.scrollHeight; return d; };
  const pause = ms => new Promise(r => setTimeout(r, reduceMotion ? 0 : ms));
  // démarrage : commandes tapées toutes seules
  for (const line of c.boot ?? []) {
    const p = print('', 'cmd'); p.dataset.prompt = prompt;
    for (const ch of line) { if (my !== pcTyping) return; p.textContent += ch; await pause(35); }
    await pause(150); runCommand(c, line, print); await pause(220);
  }
  if (my !== pcTyping) return;
  if (touch) print(TT.touchHint, 'dim');
  // ligne de saisie
  const row = print('', 'cmd input-row'); row.dataset.prompt = prompt;
  const inp = document.createElement('input');
  Object.assign(inp, { type: 'text', autocomplete: 'off', spellcheck: false, enterKeyHint: 'send' });
  inp.setAttribute('autocapitalize', 'off'); inp.setAttribute('aria-label', 'Commande');
  row.append(inp); if (!touch) inp.focus({ preventScroll: true });
  inp.addEventListener('keydown', e => {
    e.stopPropagation(); // les flèches et Échap tapées ici ne pilotent pas la scène…
    if (e.key === 'Escape') { inp.blur(); return closePc(); } // …sauf Échap, qui ferme
    if (e.key === 'Enter') {
      const v = inp.value; inp.value = '';
      const echo = document.createElement('div'); echo.className = 'cmd'; echo.dataset.prompt = prompt; echo.textContent = v;
      out.insertBefore(echo, row);
      if (v.trim()) { pcHistory.push(v); pcHistPos = pcHistory.length; }
      runCommand(c, v, (txt, cls) => { const d = document.createElement('div'); d.className = cls; d.textContent = txt; out.insertBefore(d, row); });
      el.scrollTop = el.scrollHeight;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault(); if (!pcHistory.length) return;
      pcHistPos = Math.max(0, Math.min(pcHistory.length, pcHistPos + (e.key === 'ArrowUp' ? -1 : 1)));
      inp.value = pcHistory[pcHistPos] ?? '';
    } else if (e.key === 'Tab') { // complétion du nom de commande
      e.preventDefault(); const v = norm(inp.value);
      const hits = Object.keys(pcCommands(c)).filter(k => norm(k).startsWith(v));
      if (hits.length === 1) inp.value = hits[0] + ' ';
      else if (hits.length > 1) { const d = document.createElement('div'); d.className = 'dim'; d.textContent = hits.join('  '); out.insertBefore(d, row); el.scrollTop = el.scrollHeight; }
    }
  });
  el.onclick = e => { if (!e.target.closest('a') && !getSelection().toString()) inp.focus({ preventScroll: true }); };
}
async function openPc(c) {
  mode = 'busy'; camHeld = true; hintShown = true;
  const { w, h } = screenMesh.userData.size, n = new THREE.Vector3(0, 0, 1).transformDirection(screenMesh.matrixWorld);
  const ctr = screenMesh.getWorldPosition(new THREE.Vector3()), d = isWide() ? fitDist(w * 1.35, h * 1.8) : fitDist(w * 1.04, h * 1.8); // étroit : l'écran prend toute la largeur
  const p0 = cam.position.clone(), p1 = ctr.clone().addScaledVector(n, d), l0 = rest.look.clone(), look = new THREE.Vector3();
  pcFrom = { p0, l0 };
  await tween(1100, t => { cam.position.lerpVectors(p0, p1, t); cam.lookAt(look.lerpVectors(l0, ctr, t)); });
  $('pc').classList.add('on'); placePc(); typePc(c);
  mode = 'pc'; ui(false, true);
}
async function closePc() {
  mode = 'busy'; ui(false, false); pcTyping++; $('pc').classList.remove('on');
  const p0 = cam.position.clone(), l0 = screenMesh.getWorldPosition(new THREE.Vector3()), look = new THREE.Vector3();
  await tween(900, t => { cam.position.lerpVectors(p0, rest.pos, t); cam.lookAt(look.lerpVectors(l0, rest.look, t)); });
  camHeld = false; cam.position.copy(rest.pos); cam.lookAt(rest.look); mode = 'shelf';
}
function act(it, x) {
  if (mode === 'shelf' && it && it.kind !== 'doors') hintShown = true; // l'indice a servi
  if (mode === 'shelf' && it?.kind === 'book') return openBook(it);
  if (mode === 'shelf' && it?.kind === 'contact') return openContact(it.api);
  if (mode === 'shelf' && it?.kind === 'pc') return openPc(it.api);
  if (mode === 'shelf' && it?.kind === 'box') return openBox(it);
  if (mode === 'shelf' && it?.kind === 'doors') return rattle();
  if (mode === 'book' && x != null) return turn(x > innerWidth / 2 ? 1 : -1);
}
// Enveloppe : la fiche de contact s'affiche au centre, l'étagère floutée derrière.
function openContact(c) { showCard(c, 'center'); $('bg').classList.add('blur'); mode = 'contact'; ui(false, true); }
function closeContact() { hideCard(); $('bg').classList.remove('blur'); ui(false, false); mode = 'shelf'; }
const closeAll = () => mode === 'book' && !paging ? closeBook() : mode === 'box' ? closeBox() : mode === 'contact' ? closeContact() : mode === 'pc' ? closePc() : null;
$('close').onclick = closeAll;
$('next').onclick = () => turn(1);
$('prev').onclick = () => turn(-1);
addEventListener('keydown', e => {
  if (introRunning) return skipIntro();
  if (e.key === 'Escape') closeAll();
  if (e.key === 'ArrowRight') mode === 'shelf' ? scrollBoxes(1) : turn(1);
  if (e.key === 'ArrowLeft') mode === 'shelf' ? scrollBoxes(-1) : turn(-1);
});

renderLoop();
function renderLoop() {
  bgR.setAnimationLoop(() => {
    for (const it of items) {
      const want = mode === 'shelf' && hover === it ? 0.22 : 0;
      if (it !== current) {
        it.lift += (want - it.lift) * 0.2; it.obj.position.z = it.home.z + it.lift;
        // Livre survolé : il bascule vers nous, comme quand on le tire par le haut (bien visible de face).
        if (it.kind === 'book') it.obj.rotation.x = it.lift * 0.75;
      }
    }
    placeCard(); placeRowArrows(); placeHint(); placePc(); placeViewBtn();
    cam.layers.set(0); bgR.render(scene, cam);
    cam.layers.set(1); fgR.render(scene, cam);
  });
}

// ---- Entrée : une porte coulissante (de la même peinture que l'étagère) couvre la page. Le visiteur la fait
// glisser vers la gauche (souris ou doigt) ; la caméra avance dans la pièce au même rythme que la porte.
// Un tap, Entrée ou une flèche l'ouvrent aussi ; si personne n'y touche, elle bouge un peu pour montrer qu'elle glisse.
const auto = new URLSearchParams(location.search).get('auto'); // tests : pas d'intro
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
let introSkip = null;
function skipIntro() { introSkip?.(); }
async function intro() {
  const door = $('door'), panel = door.querySelector('.panel');
  if (auto) { door.classList.add('gone'); return; }
  introRunning = true; mode = 'intro';
  const start = rest.pos.clone().add(new THREE.Vector3(0, -0.4, 3.5));
  const pose = t => { cam.position.lerpVectors(start, rest.pos, t); cam.lookAt(rest.look); };
  let x = 0, token = 0; // x : décalage de la porte en px (≤ 0)
  const setX = v => { x = v; panel.style.transform = `translateX(${v}px)`; pose(Math.min(1, -v / innerWidth)); };
  const animTo = (to, ms) => new Promise(done => {
    const my = ++token, from = x, t0 = performance.now();
    const f = () => {
      if (my !== token) return done(false); // interrompue (le visiteur a repris la porte)
      const t = Math.min(1, (performance.now() - t0) / ms), e = 1 - Math.pow(1 - t, 3);
      setX(from + (to - from) * e); t < 1 ? requestAnimationFrame(f) : done(true);
    };
    f();
  });
  setX(0);
  door.querySelector('.typed').dataset.done = T.door; // le script de la page l'affiche à la place de « Un instant »
  door.focus({ preventScroll: true });
  await new Promise(opened => {
    let drag = null, idle;
    const nudge = async () => { if (await animTo(-Math.min(70, innerWidth * 0.08), 380)) await animTo(0, 520); };
    const later = () => { clearTimeout(idle); if (!reduceMotion) idle = setTimeout(async () => { await nudge(); later(); }, 2600); };
    const open = async () => {
      clearTimeout(idle); introSkip = null; door.classList.add('open');
      door.onpointerdown = door.onpointermove = door.onpointerup = door.onpointercancel = null;
      if (await animTo(-innerWidth * 1.06, 500 + 600 * (1 + x / innerWidth))) opened();
    };
    introSkip = open;
    door.onpointerdown = e => {
      ++token; clearTimeout(idle); door.setPointerCapture(e.pointerId); door.classList.add('drag');
      drag = { from: e.clientX, grab: e.clientX - x, last: e.clientX, t: performance.now(), v: 0 };
    };
    door.onpointermove = e => {
      if (!drag) return; const now = performance.now();
      drag.v = (e.clientX - drag.last) / Math.max(1, now - drag.t); drag.last = e.clientX; drag.t = now;
      setX(Math.min(0, Math.max(-innerWidth, e.clientX - drag.grab)));
    };
    door.onpointerup = door.onpointercancel = e => {
      if (!drag) return; const d = drag; drag = null; door.classList.remove('drag');
      if (Math.abs(e.clientX - d.from) < 6) return open();                    // simple tap : la porte s'ouvre
      if (-x > innerWidth * 0.3 || d.v < -0.5) return open();                 // assez tirée, ou lancée vers la gauche
      animTo(0, 450); later();                                                // sinon elle se referme doucement
    };
    later();
  });
  cam.position.copy(rest.pos); cam.lookAt(rest.look); door.classList.add('gone');
  introRunning = false; mode = 'shelf';
}
// Indice manuscrit près des livres : disparaît dès qu'on ouvre quelque chose.
const touch = matchMedia('(hover: none)').matches;
$('hint').textContent = touch ? T.hint.touch : T.hint.mouse;
let hintShown = false;
function placeHint() {
  const el = $('hint'), on = mode === 'shelf' && !hintShown && !auto;
  el.classList.toggle('on', on); if (!on) return;
  // dans l'espace vide à droite des livres, flèche vers eux
  const books = items.filter(it => it.kind === 'book' && content.books.includes(it.api.data)), last = books[books.length - 1].obj;
  const slot = node('Slot_Books'), [x, y] = toScreen(last.position.x + 0.35, slot.position.y + 0.85, 0.9);
  // S'arrête avant la pile de livres (sur mobile, le texte passe sur plusieurs lignes).
  const stop = decorStop != null ? toScreen(decorStop, slot.position.y + 0.85, 0.9)[0] - 10 : innerWidth - 8;
  el.style.maxWidth = Math.max(90, stop - x) + 'px'; el.style.whiteSpace = stop - x < 260 ? 'normal' : 'nowrap';
  el.style.left = Math.min(x, innerWidth - el.offsetWidth - 8) + 'px'; el.style.top = y + 'px';
}
// Le premier rendu est prêt : la porte s'ouvre.
await new Promise(r => requestAnimationFrame(r));
await intro();

// Tests : ?auto=book:1:2 (livre n° 1, 2 pages tournées) ou ?auto=box:0
if (auto) {
  const [k, i, n] = auto.split(':'), list = items.filter(x => x.kind === k && (k !== 'book' || content.books.includes(x.api.data)));
  const it = list[+i];
  await (k === 'book' ? openBook(it) : openBox(it));
  for (let j = 0; j < +(n ?? 0); j++) await (k === 'book' ? turn(1) : it.api.next());
  console.log('auto done'); window.__done = true;
}
