// ═══════════════════════════════════════════════════════════════════════════════════════════
//  TOUT LE CONTENU DU PORTFOLIO — c'est le seul fichier à modifier.
//  Pour ajouter un élément : copie le MODÈLE de la section, colle-le dans la liste, remplis.
//  Tout est optionnel sauf ce qui est marqué (obligatoire).
//  Images : chemin relatif (ex. 'img/projet.png', dossier img/ à côté de ce fichier) ou URL.
//  Liens : { 'Texte affiché': 'https://…' }  (plusieurs liens = plusieurs lignes)
// ═══════════════════════════════════════════════════════════════════════════════════════════

// Images de démonstration (à remplacer par tes captures) et texte bouche-trou.
const shot = (label, hue) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="hsl(${hue},35%,45%)"/><rect x="40" y="40" width="720" height="60" rx="8" fill="hsl(${hue},30%,82%)"/><rect x="40" y="130" width="440" height="420" rx="8" fill="hsl(${hue},25%,30%)"/><rect x="510" y="130" width="250" height="190" rx="8" fill="hsl(${hue},40%,70%)"/><text x="60" y="82" font-family="sans-serif" font-size="32" fill="#333">${label}</text></svg>`);
const lorem = 'Remplace ce texte par la description du projet : contexte, ce que tu as fait, les choix techniques et le résultat.';

export default {
  // ── Couleurs ────────────────────────────────────────────────────────────────────────────
  // paint : étagère + porte d'entrée. Idées : '#7d927b' sauge, '#8d979c' gris bleuté, '#e9e6df' blanc cassé, '#3e4a5a' bleu nuit.
  theme: { paint: '#7d927b', wall: '#d9dcd6' },

  // ── Textes de l'interface ───────────────────────────────────────────────────────────────
  // Français par défaut (liste complète dans format.js > UI). Ne mets ici que ce que tu veux changer.
  // Exemple pour un site en anglais (décommente) :
  // ui: {
  //   lang: 'en', title: 'Portfolio', door: '← Slide the door', close: '✕ Close',
  //   hint: { mouse: '← Click a book or a capsule', touch: '← Tap a book or a capsule' },
  //   toDesk: '← Desk', toShelf: 'Shelf →',
  //   terminal: {
  //     touchHint: '(tap the screen to type)', notFound: 'command not found: {cmd} — type help',
  //     projectsHint: '→ open <number> to open one', book: 'book', box: 'capsule',
  //     opening: 'opening “{name}”…', openUsage: 'usage: open <number or name>', openNotFound: 'no such project: {arg} — type ls',
  //     contact: 'opening the contact card…', noLink: '(link not set yet in content.js)', linkOpening: 'opening…',
  //     desc: { help: 'list commands', projets: 'list projects', ouvrir: 'open a project: open 2 or open <name>',
  //             contact: 'contact card', clear: 'clear the screen', exit: 'leave the terminal' },
  //   },
  // },

  // ── Livres « À propos » (rangée du haut) ───────────────────────────────────────────────
  // MODÈLE (même format que les gros projets ci-dessous) :
  //   { title: 'Titre', subtitle: 'Sous-titre', color: '#2f3b2c', pages: ['Texte de la page', { title: 'Titre', text: '…', image: 'img/x.png' }] },
  about: [
    { title: 'À propos', subtitle: 'Moi & ce portfolio', color: '#2f3b2c', scale: 0.95,
      pages: [
        { title: 'Qui suis-je ?', text: lorem },
        { title: 'Ce portfolio', text: 'Étagère, livres et capsules faits dans Blender, animés avec three.js.' },
      ] },
  ],

  // ── Gros projets : livres (rangée du milieu) ───────────────────────────────────────────
  // MODÈLE :
  //   { title: 'Nom du projet',            // (obligatoire) couverture + tranche
  //     subtitle: 'Sous-titre',            // sous le titre, sur la couverture
  //     summary: 'Résumé',                 // au dos
  //     color: '#4a1620',                  // couleur de la couverture
  //     cover: 'img/couverture.png',       // image sur la couverture
  //     scale: 1,                          // taille du livre (0.9 à 1.1 pour varier)
  //     pages: [                           // 2 pages affichées à la fois
  //       'Une page avec seulement du texte',
  //       { title: 'Titre de page', text: 'Texte', image: 'img/capture.png' },
  //     ] },
  books: [
    { title: 'Gros projet 1', subtitle: 'Sous-titre', summary: 'Résumé', color: '#4a1620',
      pages: [
        { title: 'Contexte', text: lorem },
        { title: 'Aperçu', image: shot('Projet 1', 210), text: lorem },
        { title: 'Technique', text: lorem },
        { title: 'Résultat', image: shot('Résultat', 30) },
      ] },
    { title: 'Gros projet 2', color: '#1d3557', scale: 1.04,
      pages: [{ title: 'Contexte', text: lorem }, { title: 'Aperçu', image: shot('Projet 2', 160) }] },
    { title: 'Gros projet 3', color: '#6b4f1d', scale: 0.92,
      pages: [{ title: 'Contexte', text: lorem }, { title: 'Aperçu', image: shot('Projet 3', 280) }] },
  ],

  // ── Petits projets : capsules (rangée défilante, autant que tu veux) ───────────────────
  // MODÈLE :
  //   { name: 'Nom du projet',              // (obligatoire) étiquette de la capsule + titre
  //     info: '2025 · Web',                 // année, type…
  //     color: '#2e5a5f',                   // couleur du socle
  //     image: 'img/capture.png',           // photo dans la capsule
  //     text: 'Description',                // fiche qui s'ouvre à côté
  //     tags: ['React', 'Node'],
  //     links: { 'Voir le projet': 'https://…', 'Code source': 'https://github.com/…' } },
  boxes: [
    { name: 'Petit projet A', info: '2025 · Web', color: '#2e5a5f', image: shot('Capture A', 190),
      text: lorem, tags: ['three.js', 'Blender'], links: { 'Voir le projet': '#' } },
    { name: 'Petit projet B', info: '2024 · Appli', color: '#7a3b2e', image: shot('Capture B', 15),
      text: lorem, tags: ['React'], links: { 'Code source': '#' } },
    { name: 'Petit projet C', info: '2024 · Jeu', color: '#4b4f2a', image: shot('Capture C', 70),
      text: lorem, tags: ['Godot'] },
  ],

  // ── Lettre (rangée du haut) : fiche de contact ─────────────────────────────────────────
  contact: {
    title: 'Me contacter', subtitle: 'Réponse sous 48 h', text: 'Une idée, une mission, une question ? Écris-moi.',
    links: { 'ton.email@exemple.fr': 'mailto:ton.email@exemple.fr', 'LinkedIn': '#', 'Télécharger mon CV': '#' },
  },

  // ── Terminal du PC (sur le bureau) ──────────────────────────────────────────────────────
  // Commandes déjà prévues : help, projets (liste tes livres et capsules), ouvrir <n°|nom>, contact, clear, exit.
  // Ajouter une commande = une ligne dans commands :
  //   nom: 'Réponse en une ligne',
  //   nom: ['Ligne 1', 'Ligne 2'],
  //   nom: 'https://…',                                        → ouvre ce lien
  //   nom: { desc: 'texte dans help', out: 'réponse', url: 'https://…', alias: 'autre-nom' },
  pc: {
    prompt: 'toi@portfolio:~$',
    boot: ['whoami', 'help'],           // tapées toutes seules à l'ouverture
    commands: {
      whoami: { desc: 'qui je suis', out: 'Ton Nom — ton métier en une ligne.' },
      competences: { desc: 'ce que je sais faire', out: 'three.js  Blender  React  Godot', alias: 'skills' },
      dispo: { desc: 'mes disponibilités', out: 'Ouvert aux missions et aux collaborations.' },
      github: { desc: 'ouvre mon GitHub', url: '#' },
      cv: { desc: 'ouvre mon CV', url: '#' },
    },
  },

  // ── Portes du bas (expériences, à venir) ───────────────────────────────────────────────
  experience: { title: 'Coming soon', subtitle: '… with you' },
};
