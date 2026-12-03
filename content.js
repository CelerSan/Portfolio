// Tout le contenu du portfolio : c'est le seul fichier à modifier pour ajouter un projet.
// Images : chemins relatifs (ex. 'img/projet.png') ou URL autorisant le CORS.
const shot = (label, hue) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="800" height="600"><rect width="800" height="600" fill="hsl(${hue},35%,45%)"/><rect x="40" y="40" width="720" height="60" rx="8" fill="hsl(${hue},30%,82%)"/><rect x="40" y="130" width="440" height="420" rx="8" fill="hsl(${hue},25%,30%)"/><rect x="510" y="130" width="250" height="190" rx="8" fill="hsl(${hue},40%,70%)"/><text x="60" y="82" font-family="sans-serif" font-size="32" fill="#333">${label}</text></svg>`);
const lorem = 'Remplace ce texte par la description du projet : contexte, ce que tu as fait, les choix techniques et le résultat.';

export default {
  // Couleurs : peinture de l'étagère (et de la porte d'entrée), mur de la pièce.
  // Idées : vert sauge '#7d927b', gris bleuté '#8d979c', blanc cassé '#e9e6df', bleu nuit '#3e4a5a'.
  theme: { paint: '#7d927b', wall: '#d9dcd6' },
  // Lettre posée dans la case du haut : ouvre cette fiche de contact.
  contact: {
    title: 'Me contacter', subtitle: 'Réponse sous 48 h', text: 'Une idée, une mission, une question ? Écris-moi.',
    links: [{ label: 'ton.email@exemple.fr', url: 'mailto:ton.email@exemple.fr' }, { label: 'LinkedIn', url: '#' }, { label: 'Télécharger mon CV', url: '#' }],
  },
  // PC sur le bureau : un clic zoome sur l'écran, qui devient un vrai terminal.
  // boot : commandes tapées toutes seules à l'ouverture. Ensuite le visiteur tape ce qu'il veut.
  // Commandes déjà prévues : help, projets, ouvrir <n°|nom>, contact, clear, exit.
  // commands : tes commandes à toi. Une réponse simple : nom: 'texte' (ou ['ligne 1', 'ligne 2']).
  // Version complète : nom: { desc: 'affiché dans help', out: 'réponse', url: 'lien ouvert dans un onglet', alias: ['autre-nom'] }
  pc: {
    prompt: 'toi@portfolio:~$',
    boot: ['whoami', 'help'],
    commands: {
      whoami: { desc: 'qui je suis', out: 'Ton Nom — ton métier en une ligne.' },
      competences: { desc: 'ce que je sais faire', out: 'three.js  Blender  React  Godot', alias: ['skills'] },
      dispo: { desc: 'mes disponibilités', out: 'Ouvert aux missions et aux collaborations.' },
      github: { desc: 'ouvre mon GitHub', out: 'ouverture de GitHub…', url: '#' },
      cv: { desc: 'ouvre mon CV', out: 'ouverture du CV…', url: '#' },
    },
  },
  about: [
    { color: '#2f3b2c', scale: 0.95, front: { title: 'À propos', text: 'Moi & ce portfolio' }, spine: { title: 'À propos' }, back: {},
      pages: [{ title: 'Qui suis-je ?', text: lorem }, { title: 'Ce portfolio', text: 'Étagère, livres et capsules faits dans Blender, animés avec three.js.' }] },
  ],
  books: [
    { color: '#4a1620', front: { title: 'Gros projet 1', text: 'Sous-titre' }, spine: { title: 'Gros projet 1' }, back: { text: 'Résumé' },
      pages: [{ title: 'Contexte', text: lorem }, { title: 'Aperçu', image: shot('Projet 1', 210), text: lorem }, { title: 'Technique', text: lorem }, { title: 'Résultat', image: shot('Résultat', 30) }] },
    { color: '#1d3557', scale: 1.04, front: { title: 'Gros projet 2' }, spine: { title: 'Gros projet 2' }, back: {},
      pages: [{ title: 'Contexte', text: lorem }, { title: 'Aperçu', image: shot('Projet 2', 160) }] },
    { color: '#6b4f1d', scale: 0.92, front: { title: 'Gros projet 3' }, spine: { title: 'Gros projet 3' }, back: {},
      pages: [{ title: 'Contexte', text: lorem }, { title: 'Aperçu', image: shot('Projet 3', 280) }] },
  ],
  boxes: [
    { name: 'Petit projet A', color: '#2e5a5f',
      prints: [{ image: shot('Capture A', 190), title: 'Petit projet A', info: '2025 · Web' }, { image: shot('Détail', 120), title: 'Détail', info: 'Interface' }],
      card: { title: 'Petit projet A', subtitle: '2025 · Web', text: lorem, tags: ['three.js', 'Blender'], links: [{ label: 'Voir le projet', url: '#' }] } },
    { name: 'Petit projet B', color: '#7a3b2e',
      prints: [{ image: shot('Capture B', 15), title: 'Petit projet B', info: '2024 · Appli' }],
      card: { title: 'Petit projet B', subtitle: '2024 · Appli', text: lorem, tags: ['React'], links: [{ label: 'Code source', url: '#' }] } },
    { name: 'Petit projet C', color: '#4b4f2a',
      prints: [{ image: shot('Capture C', 70), title: 'Petit projet C', info: '2024 · Jeu' }],
      card: { title: 'Petit projet C', subtitle: '2024 · Jeu', text: lorem, tags: ['Godot'], links: [] } },
  ],
  experience: { title: 'Coming soon', subtitle: '… with you' },
};
