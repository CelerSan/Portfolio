// Décor « bureau vintage » : bois de l'étagère, pièce (mur, sol), lampe, poussière, plaque.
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

/** Noyer : veines le long de l'axe horizontal du canvas, avec nœuds et pores. Texture qui se répète. */
export function walnutTexture(size = 1024) {
  const [c, g] = canvas(size, size), img = g.createImageData(size, size);
  // fréquences entières = périodes du bruit : la texture se raccorde sur ses bords
  // Bruit très étiré dans le sens du fil (x lent, y rapide) : veines irrégulières, légèrement ondulées.
  const nWarp = noise2(7, 3, 2), nA = noise2(11, 4, 64), nB = noise2(17, 8, 128), nC = noise2(23, 16, 256), nPore = noise2(5, 128, 256);
  const dark = [50, 30, 18], mid = [88, 56, 35], light = [122, 82, 52];
  const sstep = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const fx = x / size, fy = y / size, w = (nWarp(fx * 3, fy * 2) - 0.5) * 2.2;
    const streak = 0.55 * nA(fx * 4, fy * 64 + w) + 0.3 * nB(fx * 8, fy * 128 + w * 2) + 0.15 * nC(fx * 16, fy * 256 + w * 4);
    const pore = nPore(fx * 128, fy * 256);
    let col = mix(light, mid, sstep(0.25, 0.5, streak));
    col = mix(col, dark, sstep(0.55, 0.8, streak) * 0.85);
    col = mix(col, dark, Math.max(0, pore - 0.72) * 0.9); // pores sombres
    const p = (y * size + x) * 4;
    img.data[p] = col[0]; img.data[p + 1] = col[1]; img.data[p + 2] = col[2]; img.data[p + 3] = 255;
  }
  g.putImageData(img, 0, 0);
  const t = texture(c); t.flipY = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/**
 * Matériau bois en projection triplanaire (coordonnées monde) : le grain reste régulier même sur un mesh
 * étiré par une échelle non uniforme, sans dépendre de ses UV.
 */
export function woodMaterial(map, { scale = 0.18, roughness = 0.55, tint = '#ffffff' } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: tint, roughness, metalness: 0 });
  m.onBeforeCompile = sh => {
    sh.uniforms.woodMap = { value: map }; sh.uniforms.woodScale = { value: scale };
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vWPos; varying vec3 vWNrm;')
      .replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvWPos = (modelMatrix * vec4(transformed, 1.0)).xyz;\nvWNrm = normalize(mat3(modelMatrix) * objectNormal);');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform sampler2D woodMap; uniform float woodScale; varying vec3 vWPos; varying vec3 vWNrm;')
      .replace('#include <map_fragment>', `
        vec3 bw = pow(abs(normalize(vWNrm)), vec3(6.0)); bw /= (bw.x + bw.y + bw.z);
        vec4 tx = texture2D(woodMap, vWPos.zy * woodScale * vec2(1.0, 0.6));
        vec4 ty = texture2D(woodMap, vWPos.xz * woodScale * vec2(1.0, 0.6));
        vec4 tz = texture2D(woodMap, vWPos.xy * woodScale * vec2(1.0, 0.6));
        diffuseColor.rgb *= (tx * bw.x + ty * bw.y + tz * bw.z).rgb;`);
  };
  m.customProgramCacheKey = () => 'wood-triplanar';
  return m;
}

// ---------- Pièce : papier peint, lambris, plinthe, parquet ----------
function wallpaperTexture() {
  const w = 512, h = 512, [c, g] = canvas(w, h);
  g.fillStyle = '#28352d'; g.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 64) { g.fillStyle = 'rgba(255,240,200,.035)'; g.fillRect(x, 0, 22, h); }
  // petits motifs en losange, très discrets
  g.strokeStyle = 'rgba(214,190,130,.13)'; g.lineWidth = 3;
  for (let y = 32; y < h; y += 128) for (let x = 32; x < w; x += 64) {
    const yy = y + ((x / 64) % 2) * 64;
    g.beginPath(); g.moveTo(x, yy - 14); g.lineTo(x + 9, yy); g.lineTo(x, yy + 14); g.lineTo(x - 9, yy); g.closePath(); g.stroke();
  }
  const t = texture(c); t.flipY = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}
function parquetTexture() {
  const w = 1024, h = 1024, [c, g] = canvas(w, h), n = noise2(3, 256, 256);
  const rows = 8, rh = h / rows;
  for (let r = 0; r < rows; r++) {
    let x = -((r * 397) % 600);
    while (x < w) {
      const len = 420 + ((r * 7 + Math.floor(x)) % 5) * 60, shade = 0.82 + n(r * 3.1, x * 0.01) * 0.3;
      g.fillStyle = `rgb(${Math.round(110 * shade)},${Math.round(72 * shade)},${Math.round(44 * shade)})`;
      g.fillRect(x, r * rh, len, rh);
      for (let k = 0; k < 18; k++) { // veines
        g.strokeStyle = `rgba(40,22,10,${0.05 + 0.08 * n(k, r)})`; g.lineWidth = 1 + n(k * 2, r) * 2;
        const yy = r * rh + 6 + (k / 18) * (rh - 12); g.beginPath(); g.moveTo(x, yy);
        g.bezierCurveTo(x + len * .3, yy + 4 * Math.sin(k), x + len * .6, yy - 3, x + len, yy + 2 * Math.cos(k)); g.stroke();
      }
      g.fillStyle = 'rgba(20,10,4,.75)'; g.fillRect(x, r * rh, 3, rh); // joint de bout
      x += len;
    }
    g.fillStyle = 'rgba(20,10,4,.8)'; g.fillRect(0, r * rh, w, 3); // joint entre lames
  }
  const t = texture(c); t.flipY = true; t.wrapS = t.wrapT = THREE.RepeatWrapping; return t;
}

/** Mur derrière l'étagère + sol. bounds = Box3 de l'étagère. */
export function buildRoom(scene, bounds, wood) {
  const room = new THREE.Group(); room.name = 'Room';
  const floorY = bounds.min.y, wallZ = bounds.min.z - 0.05;
  const paper = wallpaperTexture(); paper.repeat.set(40 / 2.2, 30 / 2.2);
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ map: paper, roughness: 0.9 }));
  wall.position.set(bounds.getCenter(new THREE.Vector3()).x, floorY + 15, wallZ); wall.receiveShadow = true;
  // lambris bas peint couleur ivoire (contraste avec le noyer de l'étagère) + cimaise et plinthe
  const paint = new THREE.MeshStandardMaterial({ color: '#b9ab8c', roughness: 0.75 });
  const wains = new THREE.Mesh(new THREE.BoxGeometry(40, 2.6, 0.08), paint);
  wains.position.set(wall.position.x, floorY + 1.3, wallZ + 0.04); wains.receiveShadow = true;
  const rail = new THREE.Mesh(new THREE.BoxGeometry(40, 0.12, 0.16), paint);
  rail.position.set(wall.position.x, floorY + 2.66, wallZ + 0.08); rail.castShadow = rail.receiveShadow = true;
  const parq = parquetTexture(); parq.repeat.set(40 / 6, 30 / 6);
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshStandardMaterial({ map: parq, roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2; floor.position.set(wall.position.x, floorY, wallZ + 15); floor.receiveShadow = true;
  // panneaux moulurés du lambris (cadres légèrement en relief)
  for (let x = wall.position.x - 19; x < wall.position.x + 19; x += 2.4) {
    const frame = new THREE.Mesh(new THREE.BoxGeometry(1.9, 1.7, 0.03), paint);
    frame.position.set(x + 1.2, floorY + 1.35, wallZ + 0.095); frame.receiveShadow = true; room.add(frame);
  }
  room.add(wall, wains, rail, floor); scene.add(room);
  return room;
}

// ---------- Lampe sur pied (à droite de l'étagère) ----------
export function buildLamp(scene, at, target) {
  const lamp = new THREE.Group(); lamp.name = 'Lamp'; lamp.position.copy(at);
  const brass = new THREE.MeshStandardMaterial({ color: '#b08a4a', metalness: 0.85, roughness: 0.35 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 0.12, 40), brass);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 7.4, 16), brass);
  base.position.y = 0.06; pole.position.y = 3.8;
  const shadeMat = new THREE.MeshStandardMaterial({ color: '#e9d7ae', roughness: 0.8, side: THREE.DoubleSide, emissive: '#ffb75e', emissiveIntensity: 0 });
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 1.05, 1.0, 40, 1, true), shadeMat);
  shade.position.y = 7.75;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), new THREE.MeshBasicMaterial({ color: '#3a2a18' }));
  bulb.position.y = 7.55;
  for (const m of [base, pole]) { m.castShadow = true; m.receiveShadow = true; } // l'abat-jour ne bloque pas sa propre lumière
  lamp.add(base, pole, shade, bulb);
  // Lumière principale : spot chaud qui sort de l'abat-jour vers l'étagère (ombres)
  const spot = new THREE.SpotLight('#ffdcae', 0, 30, 0.75, 0.75, 1.2);
  spot.position.set(at.x - 0.2, at.y + 7.5, at.z + 0.3); spot.target.position.copy(target);
  spot.castShadow = true; spot.shadow.mapSize.set(2048, 2048); spot.shadow.bias = -0.0004; spot.shadow.normalBias = 0.02; spot.shadow.radius = 4;
  // Halo de l'ampoule (éclaire l'abat-jour et le mur autour)
  const glow = new THREE.PointLight('#ffb468', 0, 9, 1.6); glow.position.set(at.x, at.y + 7.5, at.z);
  for (const l of [spot, glow]) l.layers.enableAll();
  scene.add(lamp, spot, spot.target, glow);
  /** Allume la lampe : 0 = éteinte, 1 = allumée. */
  const set = k => {
    spot.intensity = 300 * k; glow.intensity = 14 * k;
    shadeMat.emissiveIntensity = 0.9 * k; bulb.material.color.lerpColors(new THREE.Color('#3a2a18'), new THREE.Color('#fff1c9'), k);
  };
  return { group: lamp, spot, glow, set };
}

// ---------- Poussière qui flotte dans la lumière ----------
export function buildDust(scene, box) {
  const N = 260, pos = new Float32Array(N * 3), seed = new Float32Array(N);
  const size = box.getSize(new THREE.Vector3());
  for (let i = 0; i < N; i++) {
    pos[i * 3] = box.min.x + Math.random() * size.x; pos[i * 3 + 1] = box.min.y + Math.random() * size.y; pos[i * 3 + 2] = box.min.z + Math.random() * size.z;
    seed[i] = Math.random() * 100;
  }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const [c, g] = canvas(64, 64), grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,235,200,1)'); grad.addColorStop(1, 'rgba(255,235,200,0)'); g.fillStyle = grad; g.fillRect(0, 0, 64, 64);
  const mat = new THREE.PointsMaterial({ map: texture(c), size: 0.045, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
  const pts = new THREE.Points(geo, mat); pts.name = 'Dust'; scene.add(pts);
  pts.raycast = () => {}; // décor : ne doit pas capter les clics
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  return {
    points: pts,
    update(dt, t) {
      if (reduce) return;
      for (let i = 0; i < N; i++) {
        const s = seed[i];
        pos[i * 3] += Math.sin(t * 0.21 + s) * 0.0016;
        pos[i * 3 + 1] += 0.0011 + Math.sin(t * 0.37 + s * 2) * 0.0012;
        pos[i * 3 + 2] += Math.cos(t * 0.19 + s) * 0.0012;
        if (pos[i * 3 + 1] > box.max.y) pos[i * 3 + 1] = box.min.y;
      }
      geo.attributes.position.needsUpdate = true;
    },
  };
}

// ---------- Cadre photo (photo de toi, ou silhouette sépia en attendant) ----------
export async function buildFrame(photo) {
  const w = 512, h = 640, [c, g] = canvas(w, h);
  const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#cdb48e'); bg.addColorStop(1, '#8f7550');
  g.fillStyle = bg; g.fillRect(0, 0, w, h);
  let ok = false;
  if (photo) {
    try {
      const img = await new Promise((res, rej) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => res(i); i.onerror = rej; i.src = photo; });
      const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
      g.filter = 'sepia(.5) contrast(.95)'; g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, 0, 0, w, h); g.filter = 'none'; ok = true;
    } catch { console.warn('Photo introuvable : ' + photo); }
  }
  if (!ok) { // silhouette
    g.fillStyle = 'rgba(60,42,24,.75)';
    g.beginPath(); g.arc(w / 2, h * 0.38, 92, 0, 7); g.fill();
    g.beginPath(); g.ellipse(w / 2, h * 0.98, 210, 190, 0, Math.PI, 0); g.fill();
  }
  const v = g.createRadialGradient(w / 2, h / 2, w * .25, w / 2, h / 2, w * .8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(40,25,10,.5)');
  g.fillStyle = v; g.fillRect(0, 0, w, h);
  const photoTex = texture(c); photoTex.flipY = true;
  const group = new THREE.Group(); group.name = 'Frame';
  const gold = new THREE.MeshStandardMaterial({ color: '#9b7a3c', metalness: 0.75, roughness: 0.35 });
  const W = 0.78, H = 0.98, b = 0.09, d = 0.06;
  for (const [x, y, sx, sy] of [[0, H / 2 - b / 2, W, b], [0, -H / 2 + b / 2, W, b], [-W / 2 + b / 2, 0, b, H], [W / 2 - b / 2, 0, b, H]]) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(sx, sy, d), gold); m.position.set(x, y, 0); group.add(m);
  }
  const pic = new THREE.Mesh(new THREE.PlaneGeometry(W - 2 * b, H - 2 * b), new THREE.MeshStandardMaterial({ map: photoTex, roughness: 0.6 }));
  pic.position.z = 0.005; group.add(pic);
  const back = new THREE.Mesh(new THREE.BoxGeometry(W - 0.02, H - 0.02, 0.02), new THREE.MeshStandardMaterial({ color: '#4a3524' }));
  back.position.z = -0.02; group.add(back);
  // pied arrière : le cadre est posé, légèrement incliné
  const frame = new THREE.Group(); group.position.y = H / 2; group.rotation.x = -0.14; frame.add(group);
  return frame;
}

// ---------- Enveloppe cachetée (contact) ----------
export function buildEnvelope(label = 'Contact') {
  const w = 1024, h = 640, [c, g] = canvas(w, h);
  g.fillStyle = '#eadfc6'; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(120,95,60,.35)'; g.lineWidth = 4;
  g.beginPath(); g.moveTo(0, 0); g.lineTo(w / 2, h * 0.55); g.lineTo(w, 0); g.stroke(); // rabat
  // timbre
  g.fillStyle = '#9b3b2b'; g.fillRect(w - 190, 40, 130, 160); g.strokeStyle = '#eadfc6'; g.setLineDash([10, 8]); g.strokeRect(w - 182, 48, 114, 144); g.setLineDash([]);
  g.fillStyle = '#eadfc6'; g.font = "700 46px Caveat, cursive"; g.textAlign = 'center'; g.fillText('✉', w - 125, 140);
  g.fillStyle = '#2b2521'; g.font = "86px Caveat, cursive"; g.textAlign = 'left'; g.fillText(label, 110, h * 0.78);
  // cachet de cire
  const sealX = w / 2, sealY = h * 0.55; const rg = g.createRadialGradient(sealX - 20, sealY - 20, 10, sealX, sealY, 80);
  rg.addColorStop(0, '#c2473a'); rg.addColorStop(1, '#6e1c14'); g.fillStyle = rg; g.beginPath(); g.arc(sealX, sealY, 70, 0, 7); g.fill();
  g.fillStyle = 'rgba(255,220,200,.35)'; g.font = "700 64px Georgia, serif"; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('@', sealX, sealY + 4);
  const tex = texture(c); tex.flipY = true;
  const paper = new THREE.MeshStandardMaterial({ color: '#e3d6b9', roughness: 0.85 });
  const env = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.75, 0.02), [paper, paper, paper, paper, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.85 }), paper]);
  const g2 = new THREE.Group(); env.position.y = 0.375; env.rotation.x = -0.22; env.rotation.z = 0.05; g2.add(env); g2.name = 'Envelope';
  return g2;
}

// ---------- Plante en pot (au sol) ----------
export function buildPlant() {
  const plant = new THREE.Group(); plant.name = 'Plant';
  const terra = new THREE.MeshStandardMaterial({ color: '#9a5b3a', roughness: 0.85 });
  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.62, 0.46, 1.0, 32), terra); pot.position.y = 0.5;
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.14, 32), terra); rim.position.y = 1.0;
  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, 0.04, 24), new THREE.MeshStandardMaterial({ color: '#2b1d12', roughness: 1 })); soil.position.y = 1.04;
  plant.add(pot, rim, soil);
  // feuilles : ellipses aplaties, réparties en couronne et inclinées vers l'extérieur
  const leafMat = new THREE.MeshStandardMaterial({ color: '#3f6b3a', roughness: 0.6, side: THREE.DoubleSide });
  const leafGeo = new THREE.SphereGeometry(1, 16, 8); leafGeo.scale(0.22, 0.9, 0.04); leafGeo.translate(0, 0.85, 0);
  let s = 3; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 16; i++) {
    const leaf = new THREE.Mesh(leafGeo, leafMat.clone()); leaf.material.color.offsetHSL(0, 0, (rnd() - 0.5) * 0.12);
    const a = (i / 16) * Math.PI * 2 + rnd() * 0.3, lean = 0.35 + rnd() * 0.55;
    leaf.position.set(Math.cos(a) * 0.12, 1.02, Math.sin(a) * 0.12);
    leaf.rotation.set(0, -a + Math.PI / 2, 0); leaf.rotateX(lean); leaf.scale.setScalar(0.8 + rnd() * 0.6);
    plant.add(leaf);
  }
  plant.traverse(n => { if (n.isMesh) { n.castShadow = true; n.receiveShadow = true; } });
  return plant;
}

// ---------- Plaque en laiton gravée (nom + métier) ----------
export function buildPlaque(owner = {}) {
  const w = 1024, h = 160, [c, g] = canvas(w, h);
  const grad = g.createLinearGradient(0, 0, 0, h);
  grad.addColorStop(0, '#d9b670'); grad.addColorStop(0.45, '#b48c45'); grad.addColorStop(1, '#8a672c');
  g.fillStyle = grad; g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(70,45,15,.7)'; g.lineWidth = 6; g.strokeRect(10, 10, w - 20, h - 20);
  for (const [x, y] of [[28, 28], [w - 28, 28], [28, h - 28], [w - 28, h - 28]]) { g.fillStyle = '#6b4e22'; g.beginPath(); g.arc(x, y, 7, 0, 7); g.fill(); }
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const engrave = (txt, font, y) => {
    g.font = font; g.fillStyle = 'rgba(255,240,200,.55)'; g.fillText(txt, w / 2 + 1.5, y + 1.5, w - 120);
    g.fillStyle = '#3d2a10'; g.fillText(txt, w / 2, y, w - 120);
  };
  engrave((owner.name ?? '').toUpperCase(), "600 64px Georgia, serif", owner.title ? 62 : 80);
  if (owner.title) engrave(owner.title, "italic 600 40px Georgia, serif", 116);
  const mat = new THREE.MeshStandardMaterial({ map: texture(c), metalness: 0.6, roughness: 0.38 });
  mat.map.flipY = true;
  const plate = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.375, 0.02), [null, null, null, null, mat, null].map(m => m ?? new THREE.MeshStandardMaterial({ color: '#8a672c', metalness: 0.7, roughness: 0.4 })));
  plate.name = 'Plaque'; plate.castShadow = true;
  return plate;
}
