import * as THREE from 'three';

export const ease = t => t * t * (3 - 2 * t);
/** Vitesse globale des animations : 1 = durées d'origine, 0.6 = 40 % plus rapide. */
export const SPEED = 0.6;
export const tween = (ms, fn) => new Promise(ok => {
  const t0 = performance.now(); ms *= SPEED;
  const f = () => { const t = Math.min(1, (performance.now() - t0) / ms); fn(ease(t), t); t < 1 ? requestAnimationFrame(f) : ok(); };
  f();
});
export const loadImage = src => new Promise((ok, ko) => {
  const i = new Image(); i.crossOrigin = 'anonymous';
  i.onload = () => ok(i); i.onerror = () => ko(new Error('Image introuvable : ' + src)); i.src = src;
});
export const canvas = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
/** Écrit un texte avec retour à la ligne automatique ; renvoie le y suivant. */
export function wrap(g, text, x, y, maxW, lh) {
  g.textBaseline = 'top';
  for (const para of String(text).split('\n')) {
    let line = '';
    for (const word of para.split(' ')) {
      const next = line ? line + ' ' + word : word;
      if (line && g.measureText(next).width > maxW) { g.fillText(line, x, y); y += lh; line = word; } else line = next;
    }
    g.fillText(line, x, y); y += lh;
  }
  return y;
}
/** Dessine l'image en mode « cover » dans le rectangle. */
export function cover(g, img, x, y, w, h) {
  const s = Math.max(w / img.width, h / img.height), sw = w / s, sh = h / s;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}
export function texture(c) {
  const t = new THREE.CanvasTexture(c);
  t.flipY = false; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; // flipY=false : convention glTF
  return t;
}
