// Décor « salon clair » en low-poly : aplats de couleur, facettes nettes, peu de polygones, pas de bruit.
// Une palette courte et cohérente (ci-dessous) plutôt que des textures générées : rendu plus net et plus « dessiné ».
import * as THREE from 'three';
import { canvas, texture } from './util.js';

export const PAL = {
  oak: '#c9a273', oakDark: '#a9825a', white: '#f1eee7', cream: '#e7e1d5', stone: '#cfc7b9',
  black: '#262626', graphite: '#3c3f42', leaf: '#5e8250', leafDark: '#476a3d', paper: '#efe8d8', red: '#b5483a',
};
/** Matériau mat à facettes (flatShading) : la base du style low-poly. */
export const flat = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.85, metalness: 0, flatShading: true, ...o });
const shadowed = g => { g.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } }); return g; };
const box = (w, h, d, mat, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); return m; };

/** Étagère peinte : les faces tournées vers le haut (plateaux, dessus) sont en chêne, le reste en peinture mate. */
export function shelfMaterial({ paint = '#7d927b', oak = PAL.oak } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.8, metalness: 0 });
  const u = { paintColor: { value: new THREE.Color(paint) }, oakColor: { value: new THREE.Color(oak) } };
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWNrm;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWNrm = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform vec3 paintColor; uniform vec3 oakColor; varying vec3 vWNrm;')
      .replace('#include <map_fragment>', 'diffuseColor.rgb *= mix(paintColor, oakColor, step(0.7, normalize(vWNrm).y));');
  };
  m.customProgramCacheKey = () => 'shelf-paint-flat';
  return m;
}

// ---------- Pièce : mur uni, plinthe, parquet à lames nettes, tapis ----------
function plankTexture() {
  const w = 512, h = 512, [c, g] = canvas(w, h), rows = 6, rh = h / rows;
  const tones = ['#d2b48f', '#cbab84', '#d8bc98', '#c7a67e']; // quelques teintes franches, pas de grain
  for (let r = 0; r < rows; r++) {
    let x = -((r * 173) % 260), k = r;
    while (x < w) {
      const len = 260 + ((r * 3 + k) % 3) * 60;
      g.fillStyle = tones[(k++ + r) % tones.length]; g.fillRect(x, r * rh, len, rh);
      g.fillStyle = 'rgba(120,85,50,.35)'; g.fillRect(x, r * rh, 2, rh);
      x += len;
    }
    g.fillStyle = 'rgba(120,85,50,.35)'; g.fillRect(0, r * rh, w, 2);
  }
  const t = texture(c); t.flipY = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** Mur derrière l'étagère + sol + tapis. bounds = Box3 de l'étagère. */
export function buildRoom(scene, bounds, { wall = '#d9dcd6' } = {}) {
  const room = new THREE.Group(); room.name = 'Room';
  const floorY = bounds.min.y, wallZ = bounds.min.z - 0.05, cx = bounds.getCenter(new THREE.Vector3()).x;
  const wallM = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), flat(wall, { roughness: 1 }));
  wallM.position.set(cx, floorY + 15, wallZ); wallM.receiveShadow = true;
  const skirt = box(60, 0.4, 0.1, flat(PAL.white), cx, floorY + 0.2, wallZ + 0.05);
  const planks = plankTexture(); planks.repeat.set(60 / 8, 30 / 8);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 30), new THREE.MeshStandardMaterial({ map: planks, roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(cx, floorY, wallZ + 15); floor.receiveShadow = true;
  // tapis : un aplat et une bordure, légèrement épais
  const rug = new THREE.Group();
  rug.add(box(9, 0.06, 5.6, flat('#ddd6c8'), 0, 0.03, 0), box(8.2, 0.07, 4.8, flat(PAL.cream), 0, 0.035, 0));
  rug.position.set(cx, floorY, bounds.max.z + 3.2);
  room.add(wallM, skirt, floor, rug); scene.add(room);
  shadowed(rug); skirt.receiveShadow = true;
  return room;
}

// ---------- Lampe sur pied (métal noir, abat-jour en tronc de cône à 8 pans) ----------
export function buildLamp(scene, at) {
  const lamp = new THREE.Group(); lamp.name = 'Lamp'; lamp.position.copy(at);
  const metal = flat(PAL.black, { roughness: 0.5 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.1, 8), metal); base.position.y = 0.05;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 7.2, 6), metal); pole.position.y = 3.66;
  const shadeMat = flat(PAL.white, { side: THREE.DoubleSide, emissive: '#ffd9a0', emissiveIntensity: 0.45 });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 1.1, 8, 1, true), shadeMat); shade.position.y = 7.7;
  lamp.add(base, pole, shade); shadowed(lamp); shade.castShadow = false;
  const glow = new THREE.PointLight('#ffcf8f', 7, 8, 1.6); glow.position.set(at.x, at.y + 7.6, at.z); glow.layers.enableAll();
  scene.add(lamp, glow);
  return { group: lamp, glow };
}

// ---------- Objets déco ----------
/** Vase (profil tourné, 9 pans). shape : 'round' (boule à col), 'tall' (bouteille), 'bowl' (coupe basse). */
export function buildVase({ color = PAL.cream, shape = 'round', h = 0.8 } = {}) {
  const P = {
    round: [[0, 0], [0.24, 0], [0.4, 0.22], [0.36, 0.55], [0.14, 0.75], [0.12, 1]],
    tall: [[0, 0], [0.22, 0], [0.24, 0.55], [0.1, 0.8], [0.09, 1]],
    bowl: [[0, 0], [0.32, 0], [0.58, 0.45], [0.64, 1]],
  }[shape];
  const v = new THREE.Mesh(new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r * h, y * h)), 9), flat(color, { side: THREE.DoubleSide }));
  v.castShadow = v.receiveShadow = true; v.name = 'Vase';
  return v;
}
/** Pile de livres couchés, dos vers nous. */
export function buildBookStack(colors = [PAL.stone, '#3d4a52', PAL.oakDark]) {
  const stack = new THREE.Group(), pages = flat(PAL.paper); let y = 0;
  const dims = [[1.2, 0.16, 0.85, 0.03], [1.05, 0.13, 0.78, -0.06], [1.12, 0.15, 0.8, 0.04]];
  colors.forEach((col, i) => {
    const [w, h, d, r] = dims[i % dims.length], cover = flat(col);
    // faces : +x, -x, +y, -y, +z (dos), -z
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [pages, pages, cover, cover, cover, pages]);
    b.position.set(r, y + h / 2, 0); b.rotation.y = r; stack.add(b); y += h;
  });
  stack.userData.height = y; stack.name = 'BookStack';
  return shadowed(stack);
}
/** Plante retombante low-poly dans un pot blanc (posée sur le dessus de l'étagère). */
export function buildTrailingPlant() {
  const g = new THREE.Group(); g.name = 'TrailingPlant';
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.25, 0.5, 7), flat(PAL.white)); pot.position.y = 0.25;
  g.add(pot);
  const leafGeo = new THREE.OctahedronGeometry(0.11, 0); leafGeo.scale(1, 0.7, 0.45);
  const mats = [flat(PAL.leaf), flat(PAL.leafDark)];
  // touffe au-dessus du pot
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2, l = new THREE.Mesh(new THREE.IcosahedronGeometry(0.17, 0), mats[i % 2]);
    l.position.set(Math.cos(a) * 0.18, 0.56 + (i % 3) * 0.05, Math.sin(a) * 0.18); g.add(l);
  }
  // tiges qui retombent devant (feuilles en losange le long d'une courbe)
  [[-0.25, 1.4], [0.05, 0.9], [0.3, 1.7], [-0.05, 0.5]].forEach(([dx, drop], k) => {
    const n = Math.round(4 + drop * 5);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), leaf = new THREE.Mesh(leafGeo, mats[(i + k) % 2]);
      leaf.position.set(dx + Math.sin(t * 5 + k) * 0.06, 0.5 - drop * t * t, 0.3 + 0.12 * Math.min(1, t * 3));
      leaf.rotation.set(0.4, i * 0.9, (i % 2 ? 0.5 : -0.5)); g.add(leaf);
    }
  });
  return shadowed(g);
}

// ---------- Enveloppe cachetée (contact) ----------
export function buildEnvelope(label = 'Contact') {
  const w = 1024, h = 640, [c, g] = canvas(w, h);
  g.fillStyle = PAL.paper; g.fillRect(0, 0, w, h);
  g.fillStyle = '#e2d9c5'; g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.55); g.lineTo(w, 0); g.fill(); // rabat en aplat
  g.fillStyle = '#5f7d8c'; g.fillRect(w - 180, 40, 120, 150); // timbre
  g.fillStyle = PAL.red; g.beginPath(); g.arc(w / 2, h * 0.55, 62, 0, 7); g.fill(); // cachet
  g.fillStyle = '#2b2521'; g.font = "84px Caveat, cursive"; g.textAlign = 'left'; g.fillText(label, 100, h * 0.84);
  const tex = texture(c); tex.flipY = true;
  const paper = flat('#e6dcc6');
  const env = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.75, 0.02), [paper, paper, paper, paper, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), paper]);
  // debout, appuyée contre le fond de la case
  const g2 = new THREE.Group(); env.position.y = 0.375; env.rotation.x = -0.18; env.rotation.z = 0.04; g2.add(env); g2.name = 'Envelope';
  return g2;
}

// ---------- Bureau avec ordinateur (à gauche de l'étagère) ----------
/** Écran : éditeur de code en aplats (thème sombre). */
function screenTexture() {
  const w = 512, h = 300, [c, g] = canvas(w, h);
  g.fillStyle = '#20252e'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2a303b'; g.fillRect(0, 0, 90, h); g.fillRect(0, 0, w, 22);
  for (const [x, y, ww, col] of [[10, 40, 60, '#56606f'], [10, 60, 48, '#56606f'], [10, 80, 64, '#7d927b'], [10, 100, 40, '#56606f']]) { g.fillStyle = col; g.fillRect(x, y, ww, 8); }
  const cols = ['#c9a273', '#7fa6c9', '#9cbf8a', '#d9d4c7', '#b5483a'];
  let s = 4; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0, y = 40; y < h - 16; i++, y += 18) {
    let x = 110 + (i % 5 === 0 ? 0 : 20 * (1 + Math.floor(rnd() * 2)));
    for (let k = 0, n = 1 + Math.floor(rnd() * 3); k < n; k++) {
      const ww = 30 + rnd() * 90; g.fillStyle = cols[Math.floor(rnd() * cols.length)]; g.fillRect(x, y, ww, 8); x += ww + 10;
    }
  }
  const t = texture(c); t.flipY = true; return t;
}
/** Bureau en chêne, pieds noirs, écran + clavier + souris + tasse, tour sous le plateau, chaise.
 *  Origine : au sol, centre du plateau ; userData.size = encombrement (largeur, hauteur, profondeur). */
export function buildDesk() {
  const desk = new THREE.Group(); desk.name = 'Desk';
  const W = 5.2, D = 2.4, H = 3.6, T = 0.16, oak = flat(PAL.oak), metal = flat(PAL.black, { roughness: 0.5 }), dark = flat(PAL.graphite);
  desk.add(box(W, T, D, oak, 0, H - T / 2, 0));
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) desk.add(box(0.14, H - T, 0.14, metal, sx * (W / 2 - 0.25), (H - T) / 2, sz * (D / 2 - 0.2)));
  for (const sx of [-1, 1]) desk.add(box(0.1, 0.1, D - 0.4, metal, sx * (W / 2 - 0.25), 0.35, 0)); // barres basses
  // écran sur pied
  const mon = new THREE.Group(); mon.name = 'Monitor';
  mon.add(box(0.9, 0.06, 0.55, metal, 0, 0.03, 0), box(0.12, 0.9, 0.12, metal, 0, 0.5, -0.12));
  const scr = new THREE.Group(); scr.position.set(0, 1.55, -0.05); scr.rotation.x = -0.06;
  scr.add(box(2.7, 1.6, 0.1, metal));
  const face = new THREE.Mesh(new THREE.PlaneGeometry(2.56, 1.46), new THREE.MeshBasicMaterial({ map: screenTexture() }));
  face.name = 'Screen'; face.userData.size = { w: 2.56, h: 1.46 };
  face.position.z = 0.051; scr.add(face); mon.add(scr);
  mon.position.set(-0.2, H, -0.45); desk.add(mon);
  // clavier, souris, tasse, carnet
  const kb = box(1.9, 0.07, 0.62, flat(PAL.white), -0.2, H + 0.035, 0.55); kb.rotation.y = 0.03; kb.name = 'Keyboard';
  const keys = box(1.75, 0.02, 0.5, flat(PAL.stone), 0, 0.045, 0); kb.add(keys);
  const mouse = box(0.2, 0.08, 0.32, flat(PAL.white), 1.15, H + 0.04, 0.6);
  const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.15, 0.36, 7), flat('#7d927b')); mug.position.set(1.9, H + 0.18, -0.2);
  const note = box(0.8, 0.06, 1.0, flat(PAL.paper), -1.95, H + 0.03, 0.35); note.rotation.y = 0.18;
  desk.add(kb, mouse, mug, note);
  // unité centrale sous le plateau, à droite
  const tower = box(0.85, 1.9, 1.8, dark, 1.75, 0.95, -0.15); tower.name = 'Tower';
  tower.add(box(0.04, 1.4, 0.04, flat('#9cbf8a', { emissive: '#9cbf8a', emissiveIntensity: 0.6 }), 0, 0, 0.91)); // liseré lumineux
  desk.add(tower);
  // chaise de bureau, tournée vers l'écran, un peu de biais
  const chair = new THREE.Group(), seat = flat(PAL.graphite);
  chair.add(box(1.7, 0.28, 1.6, seat, 0, 2.2, 0), box(1.6, 1.8, 0.22, seat, 0, 3.35, 0.78), box(0.14, 2.0, 0.14, metal, 0, 1.1, 0)); // vérin jusqu'au piétement
  for (let i = 0; i < 5; i++) { const leg = box(0.12, 0.1, 1.0, metal, 0, 0.18, 0); leg.geometry.translate(0, 0, 0.5); leg.rotation.y = i / 5 * Math.PI * 2; chair.add(leg); }
  chair.position.set(-0.4, 0, D / 2 + 0.5); chair.rotation.y = 0.75; desk.add(chair);
  desk.userData.size = { w: W, h: H + 2.4, d: D };
  return shadowed(desk);
}
