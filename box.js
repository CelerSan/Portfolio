import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tween, loadImage, wrap, cover, canvas, texture } from './util.js';

const HAND = "'Caveat', 'Segoe Print', cursive", TYPE = "'Special Elite', 'Courier New', monospace";
const templates = new Map();

/** Tirage façon polaroid : photo vieillie + titre et info dans la partie blanche. */
async function paintPrint(p = {}) {
  const w = 1024, h = 1245, m = 52, ph = w - 2 * m, [c, g] = canvas(w, h);
  g.fillStyle = '#eee6d2'; g.fillRect(0, 0, w, h);
  const stain = g.createRadialGradient(w * .85, h * .9, 10, w * .85, h * .9, w * .7);
  stain.addColorStop(0, 'rgba(190,150,90,.18)'); stain.addColorStop(1, 'rgba(190,150,90,0)');
  g.fillStyle = stain; g.fillRect(0, 0, w, h);
  g.fillStyle = '#2d2925'; g.fillRect(m, m, ph, ph);
  if (p.image) {
    try { g.filter = 'sepia(.45) saturate(.8) contrast(.9) brightness(1.04)'; cover(g, await loadImage(p.image), m, m, ph, ph); }
    catch (e) { console.warn(e.message); }
    g.filter = 'none';
  }
  const v = g.createRadialGradient(w / 2, m + ph / 2, ph * .3, w / 2, m + ph / 2, ph * .75);
  v.addColorStop(0, 'rgba(40,25,10,0)'); v.addColorStop(1, 'rgba(40,25,10,.45)');
  g.fillStyle = v; g.fillRect(m, m, ph, ph);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5000; i++) { g.fillStyle = `rgba(255,245,225,${rnd() * .09})`; g.fillRect(m + rnd() * ph, m + rnd() * ph, 2, 2); }
  g.fillStyle = '#2a2622'; g.textAlign = 'left';
  g.font = `700 86px ${HAND}`; g.textBaseline = 'top'; g.fillText(p.title ?? '', m + 10, m + ph + 34, ph - 20);
  g.fillStyle = '#5b5047'; g.font = `52px ${HAND}`; g.fillText(p.info ?? '', m + 10, m + ph + 138, ph - 20);
  return texture(c);
}
async function paintBack(p = {}) {
  const w = 512, h = 623, [c, g] = canvas(w, h);
  g.fillStyle = '#e4dccb'; g.fillRect(0, 0, w, h);
  g.fillStyle = '#7d7064'; g.font = `40px ${HAND}`; wrap(g, p.note ?? '', 40, 40, w - 80, 46);
  return texture(c);
}
// Socle opaque plus haut que dans le GLB (0.325 -> 0.49) pour une étiquette lisible.
const BASE_SCALE = 1.5;
const LABEL = { w: 0.96, h: 0.285 * BASE_SCALE }; // taille de la face Box_Label une fois le socle agrandi
// La capsule sort de l'étagère avant de s'ouvrir : couvercle et tirage ne traversent plus la planche du dessus.
// PULL amène le centre de la capsule au bord avant de la planche (z ≈ 1.0) : à moitié posée, tirage dégagé.
const PULL = 0.6, RISE = 1.15;
// Couvercle : plastique transparent net (pas de « transmission », qui floute ce qu'il y a derrière et coûte cher
// sur mobile) + arêtes claires pour qu'on lise bien la forme de la boîte.
const PLASTIC = 0.08, EDGE = 0.3;
function clearPlastic(mesh) {
  mesh.material = new THREE.MeshStandardMaterial({ name: 'Box_Plastic', color: '#eef5f7', roughness: 0.12, metalness: 0,
    transparent: true, opacity: PLASTIC, depthWrite: false }); // une seule face : pas de double voile
  const edges = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 25), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: EDGE }));
  edges.raycast = () => {}; edges.name = 'Edges'; mesh.add(edges);
  return edges;
}

/** Étiquette du socle : fond de la couleur du socle + bande avec le nom du projet, police ajustée à la place. */
async function paintLabel(name, color) {
  const w = 1024, h = Math.round(w * LABEL.h / LABEL.w), [c, g] = canvas(w, h); // même proportions que la face : pas d'étirement
  g.fillStyle = color; g.fillRect(0, 0, w, h);
  g.translate(w / 2, h / 2); g.rotate(-0.012);
  const bw = w * .9, bh = h * .7;
  g.fillStyle = '#efe7d3'; g.shadowColor = 'rgba(0,0,0,.25)'; g.shadowBlur = 8; g.fillRect(-bw / 2, -bh / 2, bw, bh);
  g.shadowColor = 'transparent'; g.fillStyle = '#2b2521'; g.textAlign = 'center'; g.textBaseline = 'middle';
  let size = Math.round(bh * .5); g.font = `${size}px ${TYPE}`;
  while (size > 40 && g.measureText(name ?? '').width > bw * .9) g.font = `${size -= 4}px ${TYPE}`;
  g.fillText(name ?? '', 0, 4, bw * .92);
  return texture(c);
}

export class Box {
  /** data : { name, color, prints: [{ image, title, info, note }], card: {...} } */
  static async create(data, url = './box_template.glb') {
    if (!templates.has(url)) templates.set(url, new GLTFLoader().loadAsync(url));
    const b = new Box((await templates.get(url)).scene, data);
    await b.paint();
    return b;
  }
  constructor(scene, data) {
    this.data = data; this.isOpen = false; this.busy = false;
    this.object = scene.clone(true); this.node = {};
    this.object.traverse(n => { this.node[n.name] = n; if (n.isMesh) n.material = n.material.clone(); }); // un matériau par tirage
    this.edges = [];
    this.object.traverse(n => { if (n.isMesh && n.material.name === 'Box_Plastic') this.edges.push([n, clearPlastic(n)]); });
    this.lid = this.node.Box_Lid;
    this.lidHome = { p: this.lid.position.clone(), q: this.lid.quaternion.clone() };
    this.node.Box_Base.scale.y = BASE_SCALE;
    // Un seul tirage : les autres faisaient une pile blanche floue derrière le couvercle.
    this.prints = [this.node.Box_Print_0];
    for (const i of [1, 2, 3, 4]) if (this.node['Box_Print_' + i]) this.node['Box_Print_' + i].visible = false;
  }
  meshes(node, mat) { const r = []; node.traverse(n => n.isMesh && n.material.name === mat && r.push(n)); return r; }
  async paint() {
    const d = this.data, color = d.color ?? '#294d54', list = d.prints?.length ? d.prints : [{}];
    for (const m of this.meshes(this.object, 'Box_BaseBody')) m.material.color.set(color);
    const jobs = [paintLabel(d.name, color).then(t => this.meshes(this.object, 'Box_Label').forEach(m => this.map(m, t)))];
    this.prints.forEach((p, i) => {
      const c = list[i % list.length];
      jobs.push(paintPrint(c).then(t => this.meshes(p, 'Box_PrintFront').forEach(m => this.map(m, t))));
      jobs.push(paintBack(c).then(t => this.meshes(p, 'Box_PrintBack').forEach(m => this.map(m, t))));
    });
    await Promise.all(jobs);
  }
  map(mesh, t) { mesh.material.map?.dispose(); mesh.material.map = t; mesh.material.color.set('#fff'); mesh.material.needsUpdate = true; }
  /** Tirage qui sort de la boîte (le premier, à l'avant). */
  get print() { return this.prints[0]; }
  /** Couvercle : 0 = en place ; monte un peu (reste sous la planche), puis part vers l'avant, s'élève et s'efface. */
  setLid(t) {
    const h = this.lidHome.p, a = Math.min(1, t / 0.35), b = Math.max(0, (t - 0.35) / 0.65);
    this.lid.position.set(h.x + 0.5 * b, h.y + 0.35 * a + 1.4 * b * b, h.z + 0.9 * b);
    this.lid.rotation.set(-0.5 * b, 0, -0.25 * b);
    // le couvercle (et ses arêtes) s'efface en s'envolant
    for (const [mesh, e] of this.edges) if (mesh === this.lid || this.lid.getObjectById(mesh.id)) { mesh.material.opacity = PLASTIC * (1 - b); e.material.opacity = EDGE * (1 - b); }
    this.lid.visible = b < 1;
  }
  async open() {
    if (this.isOpen || this.busy) return; this.busy = true;
    const o = this.object, p = this.print, y0 = p.position.y;
    this.zHome = o.position.z;
    await tween(450, t => { o.position.z = this.zHome + PULL * t; }); // sort de l'étagère
    await tween(650, t => this.setLid(t));
    await tween(500, t => { p.position.y = y0 + RISE * t; });
    this.isOpen = true; this.busy = false;
  }
  async close() {
    if (!this.isOpen || this.busy) return; this.busy = true;
    const o = this.object, p = this.print, y0 = p.position.y - RISE, z1 = o.position.z;
    await tween(450, t => { p.position.y = y0 + RISE * (1 - t); });
    await tween(600, t => this.setLid(1 - t));
    this.lid.position.copy(this.lidHome.p); this.lid.quaternion.copy(this.lidHome.q); this.lid.visible = true;
    await tween(450, t => { o.position.z = z1 + (this.zHome - z1) * t; }); // rentre dans l'étagère
    this.isOpen = false; this.busy = false;
  }
}
