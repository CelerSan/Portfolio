// Formats courts de content.js -> format complet attendu par la scène (book.js, box.js, terminal).
// L'ancien format complet reste accepté : ce qui est écrit explicitement l'emporte toujours.

/** Liens : [{ label, url }] ou, plus court, { 'Texte du lien': 'https://…' }. */
export function links(l) {
  if (!l) return [];
  if (Array.isArray(l)) return l.map(x => typeof x === 'string' ? { label: x, url: x } : x);
  return Object.entries(l).map(([label, url]) => ({ label, url }));
}

/** Page : 'texte seul' ou { title, text, image }. */
const page = p => typeof p === 'string' ? { text: p } : p;

/**
 * Livre. Format court :
 *   { title, subtitle, summary, color, ink, scale, cover: 'img/couverture.png', pages: ['texte', { title, text, image }] }
 * -> front (couverture), spine (tranche), back (dos), pages.
 */
export function book(b) {
  return {
    ...b,
    front: b.front ?? { title: b.title, text: b.subtitle, image: b.cover },
    spine: b.spine ?? { title: b.spine_title ?? b.title },
    back: b.back ?? { text: b.summary },
    pages: (b.pages ?? []).map(page),
  };
}

/**
 * Capsule (petit projet). Format court :
 *   { name, info: '2025 · Web', color, image: 'img/capture.png', text, tags: [...], links: { 'Voir': 'https://…' } }
 * -> prints (tirage dans la boîte) + card (fiche qui s'ouvre à côté).
 */
export function box(b) {
  const card = b.card ?? {};
  return {
    ...b,
    prints: b.prints ?? [{ image: b.image, title: b.name, info: b.info }],
    card: { title: b.name, subtitle: b.info, text: b.text, tags: b.tags, ...card, links: links(card.links ?? b.links) },
  };
}

/**
 * Commande du terminal :
 *   'réponse'  |  ['ligne 1', 'ligne 2']  |  { desc, out, url, alias }
 *   Raccourci lien : 'https://…' seul (ou 'mailto:…') = ouvre ce lien.
 */
export function command(c) {
  if (typeof c === 'string' && /^(https?:|mailto:)/.test(c)) return { out: 'ouverture…', url: c };
  if (typeof c === 'string' || Array.isArray(c)) return { out: c };
  return { out: c.url ? 'ouverture…' : undefined, ...c, alias: [].concat(c.alias ?? []) };
}

/** Tout le contenu. */
export function normalize(c) {
  return {
    ...c,
    about: (c.about ?? []).map(book),
    books: (c.books ?? []).map(book),
    boxes: (c.boxes ?? []).map(box),
    contact: c.contact && { ...c.contact, links: links(c.contact.links) },
    pc: c.pc && { ...c.pc, commands: Object.fromEntries(Object.entries(c.pc.commands ?? {}).map(([k, v]) => [k, command(v)])) },
  };
}
