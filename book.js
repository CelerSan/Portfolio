import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { tween, loadImage, wrap, canvas, texture } from './util.js';

// Surface dynamique -> [matériau du GLB, largeur, hauteur du canvas]
const SURFACES = {
  front: ['Book_CoverFront', 1024, 1425], back: ['Book_CoverBack', 1024, 1425], spine: ['Book_Spine', 256, 1365],
  left: ['Book_PageLeft', 1024, 1421], right: ['Book_PageRight', 1024, 1421],
  recto: ['Book_PageFlipRecto', 1024, 1421], verso: ['Book_PageFlipVerso', 1024, 1421],
};
const HALF = 0.15; // demi-épaisseur du livre
let template;

/** content : { title, text, image (URL), color, ink } ; tout est optionnel. */
async function paint(content, w, h, defaults, spine) {
  const [c, g] = canvas(w, h), o = { ...defaults, ...content };
  g.fillStyle = o.color; g.fillRect(0, 0, w, h); g.fillStyle = o.ink;
  if (spine) {
    g.translate(w / 2, h / 2); g.rotate(Math.PI / 2);
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 96px Georgia, serif';
    g.fillText(o.title ?? '', 0, 0, h * 0.85);
    return texture(c);
  }
  const m = 90; let y = m;
  if (o.title) { g.font = '600 84px Georgia, serif'; y = wrap(g, o.title, m, y, w - 2 * m, 100) + 30; }
  if (o.image) {
    try {
      const i = await loadImage(o.image), s = Math.min((w - 2 * m) / i.width, h * 0.45 / i.height);
      g.drawImage(i, (w - i.width * s) / 2, y, i.width * s, i.height * s); y += i.height * s + 40;
    } catch (e) { console.warn(e.message); }
  }
  if (o.text) { g.font = '42px Georgia, serif'; wrap(g, o.text, m, y, w - 2 * m, 60); }
  return texture(c);
}

export class Book {
  /** data : { color, ink, front, back, spine, pages: [content, ...] } */
  static async create(data, url = './book_template.glb') {
    template ??= new GLTFLoader().loadAsync(url);
    const b = new Book((await template).scene, data);
    await b.refresh();
    return b;
  }
  constructor(scene, data) {
    this.data = data; this.spread = 0; this.openness = 0; this.busy = false; this.cache = new Map();
    this.object = scene.clone(true); this.mat = {}; this.node = {};
    this.object.traverse(n => {
      this.node[n.name] = n;
      if (n.isMesh) n.material = this.mat[n.material.name] ??= n.material.clone(); // matériaux propres à ce livre
    });
    if (data.color) this.mat.Book_CoverBase.color.set(data.color);
    this.flipMesh = []; this.node.Book_PageFlip.traverse(n => n.isMesh && this.flipMesh.push(n));
    this.node.Book_PageFlip.visible = false;
  }
  async texture(key, content, surface) {
    if (!this.cache.has(key)) {
      const [, w, h] = SURFACES[surface], page = surface !== 'front' && surface !== 'back' && surface !== 'spine';
      const d = page ? { color: '#f3ead8', ink: '#2a2118' } : { color: this.data.color ?? '#4a1620', ink: this.data.ink ?? '#e8cf95' };
      this.cache.set(key, paint(content ?? {}, w, h, d, surface === 'spine'));
    }
    return this.cache.get(key);
  }
  async set(surface, key, content) {
    const t = await this.texture(key, content, surface), m = this.mat[SURFACES[surface][0]];
    m.map = t; m.color.set('#fff'); m.needsUpdate = true;
  }
  page(surface, i) { return this.set(surface, 'p' + i, this.data.pages?.[i]); }
  async refresh() {
    const s = this.spread * 2;
    await Promise.all([...['front', 'back', 'spine'].map(k => this.set(k, k, this.data[k])), this.page('left', s), this.page('right', s + 1)]);
  }
  /** Modifie le contenu à chaud, ex. update({ pages: [...] }). */
  async update(patch) {
    Object.assign(this.data, patch);
    const old = [...this.cache.values()]; this.cache.clear();
    await this.refresh();
    for (const t of old) (await t).dispose();
  }
  /** 0 = fermé, 1 = ouvert à plat. */
  setOpen(t) {
    this.openness = t; const a = t * Math.PI / 2, n = this.node;
    n.Book_CoverFront.rotation.y = n.Book_PagesLeft.rotation.y = -a;
    n.Book_CoverBack.rotation.y = n.Book_PagesRight.rotation.y = a;
    n.Book_Spine.position.z = HALF * Math.sin(a);
  }
  /** 0 = page posée à droite, 1 = posée à gauche. dir = sens du feuilletage (1 suivant, -1 précédent) :
   *  la courbure (morph Bend) est inversée en arrière, pour que le bord libre traîne derrière dans les deux sens. */
  setFlip(t, dir = 1) {
    this.node.Book_PageFlip.rotation.y = Math.PI / 2 - t * Math.PI;
    for (const m of this.flipMesh) m.morphTargetInfluences[0] = Math.sign(dir) * Math.sin(t * Math.PI);
  }
  tween(ms, fn) { return tween(ms, fn); }
  async run(fn) { if (this.busy) return; this.busy = true; try { await fn(); } finally { this.busy = false; } }
  open(onStep) { return this.run(() => this.openness < 1 && this.tween(1400, t => { this.setOpen(t); onStep?.(t); })); }
  close(onStep) { return this.run(() => this.openness > 0 && this.tween(1200, t => { this.setOpen(1 - t); onStep?.(1 - t); })); }
  /** Prépare les textures d'une feuille qui tourne (dir = 1 suivant, -1 précédent). */
  async prepareFlip(dir) {
    const lo = Math.min(this.spread, this.spread + dir) * 2;
    await Promise.all([0, 1, 2, 3].map(k => this.texture('p' + (lo + k), this.data.pages?.[lo + k], 'left')));
    await Promise.all([this.page('recto', lo + 1), this.page('verso', lo + 2)]);
    this.setFlip(dir > 0 ? 0 : 1, dir); this.node.Book_PageFlip.visible = true;
    await Promise.all([this.page('left', lo), this.page('right', lo + 3)]);
  }
  turn(dir) {
    return this.run(async () => {
      const n = this.spread + dir;
      if (this.openness < 1 || n < 0 || n * 2 >= (this.data.pages?.length ?? 0)) return;
      await this.prepareFlip(dir);
      await this.tween(900, t => this.setFlip(dir > 0 ? t : 1 - t, dir));
      this.spread = n; await this.refresh(); this.node.Book_PageFlip.visible = false;
    });
  }
  next() { return this.turn(1); }
  prev() { return this.turn(-1); }
}
