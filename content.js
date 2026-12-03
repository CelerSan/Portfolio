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
    { title: 'À propos', subtitle: 'Alfis', color: '#2f3b2c', scale: 0.95, cover: 'img/profil.jpg',
      pages: [
        { title: 'Qui suis-je ?', image: 'img/profil.jpg',
          text: 'Alfis, étudiant en IDA. Je code surtout ce dont j\'ai besoin au quotidien : des outils qui tournent en local, sans dépendre du cloud.' },
        { title: 'Ce qui me motive', text: 'Les modèles de langage et la synthèse vocale auto-hébergés, l\'automatisation, les mods de jeux et la 3D. J\'aime aller du prototype jusqu\'à un outil propre, documenté et facile à installer (Docker, make).' },
        { title: 'Ce portfolio', text: 'Étagère, livres et capsules modélisés dans Blender, animés avec three.js. Aucun framework, aucune compilation : HTML et modules JavaScript.' },
      ] },
    { title: 'Compétences', subtitle: 'Ma boîte à outils', color: '#3e4a5a', scale: 0.9,
      pages: [
        { title: 'Langages', text: 'Python · Java · JavaScript / TypeScript · HTML / CSS · Shell' },
        { title: 'Web & back-end', text: 'FastAPI · React · API REST · extensions Chrome (Manifest V3) · three.js' },
        { title: '3D', text: 'Blender : modélisation low-poly, matériaux, export glTF pour le web (tout le décor de ce portfolio).' },
        { title: 'Outils', text: 'Git & GitHub · Docker / Compose · Make · Gradle · Linux' },
        { title: 'IA locale', text: 'llama.cpp, Ollama, LM Studio, vLLM, protocole MCP, Whisper, Piper / Kokoro pour la voix, rédaction de prompts système.' },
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
  // Les images shot(...) sont des bouche-trous : remplace-les par tes captures (ex. 'img/llamatch.png').
  books: [
    { title: 'Llamatch', subtitle: 'Chat IA auto-hébergé · 2026', color: '#4a1620',
      summary: 'Une interface de chat pour modèles de langage, locale d\'abord : tout tourne chez toi, sans télémétrie.',
      pages: [
        { title: 'Contexte', text: 'Llamatch est une interface de chat self-hosted : les données restent sur la machine et tout fonctionne hors ligne une fois installé. Elle se branche sur des modèles locaux (llama.cpp, Ollama, LM Studio, vLLM) ou sur des API cloud (compatibles OpenAI, Anthropic, Gemini).' },
        { title: 'Aperçu', image: shot('Llamatch', 350), text: 'Conversations en arbre : régénérer, modifier une question, parcourir les variantes, dupliquer une branche.' },
        { title: 'Fonctionnalités', text: 'Markdown, code coloré, LaTeX, raisonnement repliable, streaming. Fichiers : images, PDF, Word, PowerPoint, audio transcrit avec Whisper, vidéo. Outils intégrés et serveurs MCP avec mode d\'approbation. Lecture à voix haute. Multi-utilisateur avec clés API chiffrées. Quatre langues.' },
        { title: 'Technique', text: 'Back-end Python, front-end TypeScript, le tout livré en Docker : git, make et Docker suffisent (make prod-up). HTTPS avec certificat auto-signé, code d\'installation pour créer l\'administrateur, tests de bout en bout.' },
        { title: 'Et ensuite', text: 'Fait : chat, modèles, fichiers, comptes, outils et MCP. À venir : artefacts, espaces de travail, RAG, puis agents.' },
      ] },
    { title: 'FoldPlayer', subtitle: 'Mod Minecraft · 2026', color: '#1d3557', scale: 1.04,
      summary: 'Écouter ses propres dossiers de musique dans Minecraft.',
      pages: [
        { title: 'L\'idée', text: 'Un mod NeoForge pour Minecraft 1.21.1 : on « presse » ses dossiers de musique sur des disquettes, on les joue dans un FoldPlayer, on le pilote avec une télécommande ou on écoute au casque.' },
        { title: 'Aperçu', image: shot('FoldPlayer', 210) },
        { title: 'Playlists', text: 'Une playlist = un dossier audio. Trois façons d\'en ajouter : le dossier foldplayer/ du jeu, le bouton « Parcourir… » du Presseur (zenity / kdialog sous Linux), ou un fichier folders.json.' },
        { title: 'Technique', text: 'Java, Gradle, NeoForge. Décodage MP3 avec JLayer et FLAC avec jFLAC. Licence MIT.' },
      ] },
    { title: 'AnimeR', subtitle: 'Téléchargeur en ligne de commande · 2026', color: '#6b4f1d', scale: 0.92,
      summary: 'Recherche et téléchargement automatisés d\'épisodes et de scans.',
      pages: [
        { title: 'Contexte', text: 'Un outil en ligne de commande qui cherche dans un catalogue d\'anime, de films et de scans, puis télécharge les épisodes ou les chapitres choisis.' },
        { title: 'Aperçu', image: shot('AnimeR', 30) },
        { title: 'Fonctionnalités', text: 'Recherche interactive, choix fin des saisons, langues et épisodes, scans convertis en PDF, mode batch depuis un fichier texte, configuration JSON (dossiers, threads, délais).' },
        { title: 'Technique', text: 'Python : requests, BeautifulSoup, yt-dlp (plusieurs lecteurs vidéo), img2pdf, interface avec rich, routage Tor via PySocks. Une version web est en bêta.' },
      ] },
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
    { name: 'PiperFastAPI', info: '2026 · API', color: '#2e5a5f', image: shot('PiperFastAPI', 190),
      text: 'Serveur de synthèse vocale Piper exposé en API FastAPI : gestion des voix, phonémiseur, file d\'attente de synthèse, conversion audio avec ffmpeg et petite page web de test. Livré en Docker.',
      tags: ['Python', 'FastAPI', 'Docker'], links: { 'Code source': 'https://github.com/CelerSan/PiperFastAPI' } },
    { name: 'OpenCompaTTS', info: '2026 · Extension Chrome', color: '#7a3b2e', image: shot('OpenCompaTTS', 15),
      text: 'Extension Chrome qui lit à voix haute le texte sélectionné (menu clic droit ou Alt+T), en appelant un serveur de synthèse vocale local.',
      tags: ['JavaScript', 'Manifest V3'], links: { 'Code source': 'https://github.com/CelerSan/TTS' } },
    { name: 'LLM-Packages', info: '2026 · Prompts', color: '#4b4f2a', image: shot('LLM-Packages', 70),
      text: 'Ma collection de prompts système pour modèles de langage, dont un « méta-prompt » qui aide à écrire d\'autres prompts.',
      tags: ['LLM', 'Prompt engineering'], links: { 'Voir le dépôt': 'https://github.com/CelerSan/LLM-Packages' } },
    { name: 'Portfolio 3D', info: '2026 · Web', color: '#5a3e5f', image: shot('Portfolio 3D', 300),
      text: 'Ce portfolio : une pièce low-poly modélisée dans Blender, avec étagère, livres, capsules et un terminal fonctionnel, animée avec three.js.',
      tags: ['three.js', 'Blender', 'JavaScript'], links: { 'Code source': 'https://github.com/CelerSan/Portfolio' } },
  ],

  // ── Lettre (rangée du haut) : fiche de contact ─────────────────────────────────────────
  contact: {
    title: 'Me contacter', subtitle: 'Réponse sous 48 h', text: 'Une idée, une mission, une question ? Écris-moi.',
    links: { 'editorx1976@gmail.com': 'mailto:editorx1976@gmail.com', 'GitHub': 'https://github.com/CelerSan',
             'LinkedIn': 'https://www.youtube.com/watch?v=dQw4w9WgXcQ', 'Télécharger mon CV': 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
  },

  // ── Terminal du PC (sur le bureau) ──────────────────────────────────────────────────────
  // Commandes déjà prévues : help, projets (liste tes livres et capsules), ouvrir <n°|nom>, contact, clear, exit.
  // Ajouter une commande = une ligne dans commands :
  //   nom: 'Réponse en une ligne',
  //   nom: ['Ligne 1', 'Ligne 2'],
  //   nom: 'https://…',                                        → ouvre ce lien
  //   nom: { desc: 'texte dans help', out: 'réponse', url: 'https://…', alias: 'autre-nom' },
  pc: {
    prompt: 'alfis@portfolio:~$',
    boot: ['whoami', 'help'],           // tapées toutes seules à l'ouverture
    commands: {
      whoami: { desc: 'qui je suis', out: 'Alfis — étudiant en IDA, IA locale, outils et 3D.' },
      competences: { desc: 'ce que je sais faire', alias: 'skills',
        out: ['Python  Java  JavaScript/TypeScript', 'FastAPI  React  three.js  Docker', 'Blender  Git  Linux'] },
      dispo: { desc: 'mes disponibilités', out: 'Ouvert aux stages, aux projets et aux collaborations.' },
      github: { desc: 'ouvre mon GitHub', url: 'https://github.com/CelerSan' },
      cv: { desc: 'ouvre mon CV', url: 'https://www.youtube.com/watch?v=dQw4w9WgXcQ' },
    },
  },

  // ── Portes du bas (expériences, à venir) ───────────────────────────────────────────────
  experience: { title: 'Coming soon', subtitle: '… with you' },
};
