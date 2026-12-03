// Décor « salon clair » : étagère peinte avec plateaux en chêne, pièce lumineuse, objets déco.
// Toutes les textures sont générées ici (canvas) : aucun fichier image à télécharger ni licence à gérer.
import * as THREE from 'three';
import { canvas, texture } from './util.js';

// ---------- Bruit de valeur (pour le grain du bois) ----------
/** Bruit périodique : se répète tous les px (en x) et py (en y), pour des textures sans couture. */
function noise2(seed = 1, px = 256, py = 256) {
  const R = 256, g = new Float32Array(R * R);
  let s = seed; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < g.length; i++) g[i] = rnd();
  const md = (a, p) => ((a % p) + p) % p;
  const at = (x, y) => g[md(y, py) * R + md(x, px)];
  return (x, y) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    const a = at(xi, yi), b = at(xi + 1, yi), c = at(xi, yi + 1), d = at(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  };
}
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const repeat = t => { t.flipY = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t; };

/** Chêne clair : veines le long de l'axe horizontal du canvas, avec pores. Texture qui se répète. */
export function oakTexture(size = 1024) {
  const [c, g] = canvas(size, size), img = g.createImageData(size, size);
  // Bruit très étiré dans le sens du fil (x lent, y rapide) : veines irrégulières, légèrement ondulées.
  const nWarp = noise2(7, 3, 2), nA = noise2(11, 4, 64), nB = noise2(17, 8, 128), nC = noise2(23, 16, 256), nPore = noise2(5, 128, 256);
  const dark = [150, 110, 70], mid = [190, 151, 106], light = [214, 180, 136];
  const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x / size, fy = y / size, w = (nWarp(fx * 3, fy * 2) - 0.5) * 2.2;
    const streak = 0.55 * nA(fx * 4, fy * 64 + w) + 0.3 * nB(fx * 8, fy * 128 + w * 2) + 0.15 * nC(fx * 16, fy * 256 + w * 4);
    let col = mix(light, mid, sstep(0.25, 0.5, streak));
    col = mix(col, dark, sstep(0.6, 0.85, streak) * 0.7);
    col = mix(col, dark, Math.max(0, nPore(fx * 128, fy * 256) - 0.75) * 0.8);
    const p = (y * size + x) * 4;
    img.data[p] = col[0]; img.data[p + 1] = col[1]; img.data[p + 2] = col[2]; img.data[p + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return repeat(texture(c));
}

/**
 * Étagère peinte : les faces tournées vers le haut (plateaux, dessus) sont en chêne, le reste en peinture mate.
 * Le bois est projeté en coordonnées monde (triplanaire) : grain régulier malgré l'échelle non uniforme du mesh.
 */
export function shelfMaterial(woodMap, { paint = '#7d927b', scale = 0.18, roughness = 0.68 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness, metalness: 0 });
  const paintColor = new THREE.Color(paint);
  m.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, { woodMap: { value: woodMap }, woodScale: { value: scale }, paintColor: { value: paintColor } });
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec3 vWNrm;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNrm = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D woodMap; uniform float woodScale; uniform vec3 paintColor; varying vec3 vWPos; varying vec3 vWNrm;')
      .replace('#include <map_fragment>', `
        vec3 wn = normalize(vWNrm);
        vec3 wood = texture2D(woodMap, vWPos.xz * woodScale * vec2(1.0, 0.6)).rgb;
        diffuseColor.rgb *= mix(paintColor, wood, smoothstep(0.6, 0.85, wn.y));`);
  };
  m.customProgramCacheKey = () => 'shelf-paint-oak';
  m.userData.paint = paintColor;
  return m;
}

// ---------- Pièce : mur enduit, plinthe, parquet clair, tapis ----------
function plasterTexture() {
  const s = 256, [c, g] = canvas(s, s), img = g.createImageData(s, s), n = noise2(31, 32, 32), n2 = noise2(9, 128, 128);
  for (let y = 0; y < s; y++) for (let x = 0; x < s; x++) {
    const v = 240 + (n(x / 8, y / 8) - 0.5) * 7 + (n2(x / 2, y / 2) - 0.5) * 5, p = (y * s + x) * 4;
    img.data[p] = img.data[p + 1] = img.data[p + 2] = v; img.data[p + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  return repeat(texture(c));
}
function parquetTexture() {
  const w = 1024, h = 1024, [c, g] = canvas(w, h), n = noise2(3, 256, 256);
  const rows = 6, rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = -((r * 397) % 600);
    while (x < w) {
      const len = 520 + ((r * 7 + Math.floor(x)) % 5) * 70, shade = 0.9 + n(r * 3.1, x * 0.01) * 0.16;
      g.fillStyle = `rgb(${Math.round(205 * shade)},${Math.round(171 * shade)},${Math.round(132 * shade)})`;
      g.fillRect(x, r * rh, len, rh);
      for (let k = 0; k < 22; k++) { // veines
        g.strokeStyle = `rgba(120,85,50,${0.04 + 0.06 * n(k, r)})`; g.lineWidth = 1 + n(k * 2, r) * 2;
        const yy = r * rh + 6 + (k / 22) * (rh - 12); g.beginPath(); g.moveTo(x, yy);
        g.bezierCurveTo(x + len * .3, yy + 4 * Math.sin(k), x + len * .6, yy - 3, x + len, yy + 2 * Math.cos(k)); g.stroke();
      }
      g.fillStyle = 'rgba(90,60,35,.35)'; g.fillRect(x, r * rh, 2, rh); // joint de bout
      x += len;
    }
    g.fillStyle = 'rgba(90,60,35,.4)'; g.fillRect(0, r * rh, w, 2); // joint entre lames
  }
  return repeat(texture(c));
}
function rugTexture() {
  const w = 1024, h = 640, [c, g] = canvas(w, h), n = noise2(13, 256, 256);
  g.fillStyle = '#e6dfd2'; g.fillRect(0, 0, w, h);
  for (let y = 0; y < h; y += 4) for (let x = 0; x < w; x += 4) { // laine
    g.fillStyle = `rgba(150,130,105,${n(x / 3, y / 3) * 0.12})`; g.fillRect(x, y, 4, 4);
  }
  g.strokeStyle = 'rgba(140,120,95,.45)'; g.lineWidth = 10; g.strokeRect(46, 46, w - 92, h - 92);
  g.lineWidth = 3; g.strokeRect(70, 70, w - 140, h - 140);
  return texture(c);
}

/** Mur derrière l'étagère + sol + tapis. bounds = Box3 de l'étagère. */
export function buildRoom(scene, bounds, { wall = '#d9dcd6' } = {}) {
  const room = new THREE.Group(); room.name = 'Room';
  const floorY = bounds.min.y, wallZ = bounds.min.z - 0.05, cx = bounds.getCenter(new THREE.Vector3()).x;
  const plaster = plasterTexture(); plaster.repeat.set(40 / 6, 30 / 6);
  const wallM = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ color: wall, map: plaster, roughness: 0.95 }));
  wallM.position.set(cx, floorY + 15, wallZ); wallM.receiveShadow = true;
  const white = new THREE.MeshStandardMaterial({ color: '#f1efe9', roughness: 0.6 });
  const skirt = new THREE.Mesh(new THREE.BoxGeometry(40, 0.4, 0.08), white);
  skirt.position.set(cx, floorY + 0.2, wallZ + 0.04); skirt.castShadow = skirt.receiveShadow = true;
  const parq = parquetTexture(); parq.repeat.set(40 / 7, 30 / 7);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ map: parq, roughness: 0.55 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(cx, floorY, wallZ + 15); floor.receiveShadow = true;
  const rug = new THREE.Mesh(new THREE.PlaneGeometry(9, 5.6), new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }));
  rug.rotation.x = -Math.PI / 2; rug.position.set(cx, floorY + 0.01, bounds.max.z + 3.2); rug.receiveShadow = true;
  room.add(wallM, skirt, floor, rug); scene.add(room);
  return room;
}

// ---------- Lampe sur pied moderne (métal noir, abat-jour en lin) ----------
export function buildLamp(scene, at) {
  const lamp = new THREE.Group(); lamp.name = 'Lamp'; lamp.position.copy(at);
  const metal = new THREE.MeshStandardMaterial({ color: '#1f1f1f', metalness: 0.6, roughness: 0.45 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.55, 0.08, 40), metal);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 7.2, 12), metal);
  base.position.y = 0.04; pole.position.y = 3.66;
  const shadeMat = new THREE.MeshStandardMaterial({ color: '#f2eee6', roughness: 0.9, side: THREE.DoubleSide, emissive: '#ffd9a0', emissiveIntensity: 0 });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 1.1, 48, 1, true), shadeMat);
  shade.position.y = 7.7;
  for (const m of [base, pole]) { m.castShadow = true; m.receiveShadow = true; }
  lamp.add(base, pole, shade);
  const glow = new THREE.PointLight('#ffcf8f', 0, 8, 1.6); glow.position.set(at.x, at.y + 7.6, at.z); glow.layers.enableAll();
  scene.add(lamp, glow);
  /** 0 = éteinte, 1 = allumée. */
  const set = k => { glow.intensity = 7 * k; shadeMat.emissiveIntensity = 0.55 * k; };
  set(1);
  return { group: lamp, glow, set };
}

// ---------- Objets déco ----------
const matte = color => new THREE.MeshStandardMaterial({ color, roughness: 0.85 });
/** Vase en céramique (profil tourné). shape : 'round' (boule à col), 'tall' (bouteille), 'bowl' (coupe basse). */
export function buildVase({ color = '#e8e2d6', shape = 'round', h = 0.8 } = {}) {
  const P = {
    round: [[0, 0], [0.22, 0], [0.36, 0.15], [0.4, 0.35], [0.33, 0.58], [0.14, 0.75], [0.11, 0.9], [0.14, 1]],
    tall: [[0, 0], [0.2, 0], [0.24, 0.2], [0.24, 0.55], [0.15, 0.72], [0.08, 0.85], [0.08, 0.98], [0.1, 1]],
    bowl: [[0, 0], [0.3, 0], [0.5, 0.25], [0.6, 0.6], [0.62, 1]],
  }[shape];
  const geo = new THREE.LatheGeometry(P.map(([r, y]) => new THREE.Vector2(r * h, y * h)), 40);
  const v = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: 0.75, side: THREE.DoubleSide }));
  v.castShadow = v.receiveShadow = true; v.name = 'Vase';
  return v;
}
/** Pile de livres couchés, dos vers nous. */
export function buildBookStack(colors = ['#d9d3c7', '#3d4a52', '#b8a587']) {
  const stack = new THREE.Group(), pages = matte('#efe9dc'); let y = 0, s = 5;
  const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (const col of colors) {
    const w = 1.0 + rnd() * 0.25, h = 0.12 + rnd() * 0.06, d = 0.75 + rnd() * 0.1, cover = matte(col);
    // faces : +x, -x, +y, -y, +z (dos), -z
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), [pages, pages, cover, cover, cover, pages]);
    b.position.set((rnd() - 0.5) * 0.12, y + h / 2, (rnd() - 0.5) * 0.08); b.rotation.y = (rnd() - 0.5) * 0.12;
    b.castShadow = b.receiveShadow = true; stack.add(b); y += h;
  }
  stack.userData.height = y; stack.name = 'BookStack';
  return stack;
}
/** Petite plante retombante dans un pot blanc (posée sur le dessus de l'étagère). */
export function buildTrailingPlant() {
  const g = new THREE.Group(); g.name = 'TrailingPlant';
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.5, 32), matte('#ece8df')); pot.position.y = 0.25;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.29, 0.02, 20), matte('#3b2c20')); soil.position.y = 0.48;
  g.add(pot, soil);
  const leafGeo = new THREE.SphereGeometry(1, 10, 6); leafGeo.scale(0.07, 0.11, 0.02);
  const leafMat = new THREE.MeshStandardMaterial({ color: '#5d7f4e', roughness: 0.6 });
  let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let k = 0; k < 9; k++) { // tiges : partent du pot puis retombent
    const a = (k / 9) * Math.PI * 2 + rnd(), out = 0.35 + rnd() * 0.3, drop = 0.3 + rnd() * (k % 3 === 0 ? 1.6 : 0.6);
    const n = 8 + Math.floor(drop * 6);
    for (let i = 0; i < n; i++) {
      const t = i / (n - 1), r = 0.15 + out * Math.min(1, t * 2.2);
      const y = 0.52 + 0.12 * Math.sin(Math.min(1, t * 2) * Math.PI) - drop * Math.max(0, t - 0.4) / 0.6;
      const leaf = new THREE.Mesh(leafGeo, leafMat);
      leaf.position.set(Math.cos(a) * r, y, Math.sin(a) * r);
      leaf.rotation.set(rnd() * 2, rnd() * 6, rnd() * 2); leaf.scale.setScalar(0.8 + rnd() * 0.5);
      g.add(leaf);
    }
  }
  g.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
  return g;
}

// ---------- Enveloppe cachetée (contact) ----------
export function buildEnvelope(label = 'Contact') {
  const w = 1024, h = 640, [c, g] = canvas(w, h);
  g.fillStyle = '#eee6d3'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(120,95,60,.35)'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.55); g.lineTo(w, 0); g.stroke(); // rabat
  // timbre
  g.fillStyle = '#5f7d8c'; g.fillRect(w - 190, 40, 130, 160); g.strokeStyle = '#eee6d3'; g.setLineDash([10, 8]); g.strokeRect(w - 182, 48, 114, 144); g.setLineDash([]);
  g.fillStyle = '#eee6d3'; g.font = "700 46px Caveat, cursive"; g.textAlign = 'center'; g.fillText('✉', w - 125, 140);
  g.fillStyle = '#2b2521'; g.font = "86px Caveat, cursive"; g.textAlign = 'left'; g.fillText(label, 110, h * 0.78);
  // cachet de cire
  const sealX = w / 2, sealY = h * 0.55; const rg = g.createRadialGradient(sealX - 20, sealY - 20, 10, sealX, sealY, 80);
  rg.addColorStop(0, '#c2473a'); rg.addColorStop(1, '#6e1c14'); g.fillStyle = rg; g.beginPath(); g.arc(sealX, sealY, 70, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,220,200,.35)'; g.font = "700 64px Georgia, serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('@', sealX, sealY + 4);
  const tex = texture(c); tex.flipY = true;
  const paper = new THREE.MeshStandardMaterial({ color: '#e6dcc6', roughness: 0.85 });
  const env = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.75, 0.02), [paper, paper, paper, paper, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), paper]);
  // debout, appuyée contre le fond de la case
  const g2 = new THREE.Group(); env.position.y = 0.375; env.rotation.x = -0.18; env.rotation.z = 0.04; g2.add(env); g2.name = 'Envelope';
  return g2;
}

// ---------- Plante en pot (au sol) ----------
export function buildPlant() {
  const plant = new THREE.Group(); plant.name = 'Plant';
  const clay = new THREE.MeshStandardMaterial({ color: '#3d3f41', roughness: 0.8 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.48, 1.1, 40), clay); pot.position.y = 0.55;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.04, 24), matte('#2b1d12')); soil.position.y = 1.08;
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.05, 2.2, 8), matte('#6b5a45')); trunk.position.y = 2.1;
  plant.add(pot, soil, trunk);
  // feuillage de petit arbre : grandes feuilles en haut de la tige
  const leafMat = new THREE.MeshStandardMaterial({ color: '#4f7a45', roughness: 0.6, side: THREE.DoubleSide });
  const leafGeo = new THREE.SphereGeometry(1, 16, 8); leafGeo.scale(0.24, 0.36, 0.03); leafGeo.translate(0, 0.34, 0);
  let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 22; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMat.clone()); leaf.material.color.offsetHSL(0, 0, (rnd() - 0.5) * 0.12);
    const a = (i / 22) * Math.PI * 2 * 3 + rnd() * 0.5, y = 2.4 + (i / 22) * 1.3 + rnd() * 0.2;
    leaf.position.set(Math.cos(a) * 0.08, y, Math.sin(a) * 0.08);
    leaf.rotation.set(0, -a + Math.PI / 2, 0); leaf.rotateX(0.6 + rnd() * 0.7); leaf.scale.setScalar(0.85 + rnd() * 0.5);
    plant.add(leaf);
  }
  plant.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
  return plant;
}
