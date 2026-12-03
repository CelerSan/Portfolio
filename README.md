# Portfolio 3D

[🇫🇷 Français](#-français) · [🇬🇧 English](#-english)

---

## 🇫🇷 Français

Un portfolio en 3D dans le navigateur : une pièce claire en low-poly, une étagère et un bureau.

- **Livres** (rangée du milieu) : les gros projets. On les ouvre et on tourne les pages.
- **Livres « À propos »** (rangée du haut) et une **lettre** qui ouvre la fiche de contact.
- **Capsules** (rangée du bas) : les petits projets. Le couvercle s'envole, une photo sort, une fiche s'affiche à côté. La rangée défile s'il y en a beaucoup.
- **PC** sur le bureau : un vrai terminal (`help`, `projets`, `ouvrir 2`, `contact`, commandes perso…).
- **Porte coulissante** à l'entrée, que le visiteur fait glisser.
- Adapté au mobile : une vue étagère et une vue bureau, avec un bouton ou un balayage pour passer de l'une à l'autre.

Aucune installation ni compilation : HTML + JavaScript (modules ES), three.js chargé depuis un CDN.

### Lancer en local

Les modules ES ne marchent pas en ouvrant le fichier par double-clic : il faut un petit serveur web.

```bash
python3 -m http.server 8000
```

Puis ouvrir <http://localhost:8000/portfolio.html>.

> Après une modification, si l'ancienne version s'affiche encore : rechargement forcé (Ctrl+Maj+R).

### Modifier le contenu

**Tout se passe dans [`content.js`](content.js).** Chaque section commence par un **modèle commenté** à copier-coller.

| Section | Ce que c'est |
|---|---|
| `theme` | couleur de l'étagère (et de la porte) et du mur |
| `ui` | textes de l'interface (français par défaut, exemple anglais fourni) |
| `about` | livres de la rangée du haut (10 au maximum) |
| `books` | gros projets : livres de la rangée du milieu (environ 12 au maximum) |
| `boxes` | petits projets : capsules (pas de limite, la rangée défile) |
| `contact` | fiche ouverte par la lettre |
| `pc` | terminal : invite, commandes jouées à l'ouverture, commandes perso |
| `experience` | panneau sur les portes du bas |

Exemples :

```js
// Livre
{ title: 'Mon projet', subtitle: '2025', summary: 'Résumé', color: '#4a1620', cover: 'img/couv.png',
  pages: ['Une page de texte', { title: 'Aperçu', text: '…', image: 'img/capture.png' }] },

// Capsule
{ name: 'Petit projet', info: '2025 · Web', color: '#2e5a5f', image: 'img/capture.png',
  text: 'Description', tags: ['React'], links: { 'Voir le projet': 'https://…' } },

// Commandes du terminal
commands: {
  bio: 'Une réponse',
  stack: ['Ligne 1', 'Ligne 2'],
  github: 'https://github.com/…',                       // ouvre le lien
  cv: { desc: 'mon CV', url: 'https://…', alias: 'resume' },
}
```

- **Images** : dans un dossier `img/` à côté de `portfolio.html`, avec un chemin relatif comme `'img/projet.png'`.
- **Liens** : `{ 'Texte affiché': 'https://…' }`.
- L'ancien format complet (`front`, `spine`, `back`, `prints`, `card`…) reste accepté. La conversion est dans [`format.js`](format.js).

### Textes et langue

Les textes de l'interface (porte, indice, boutons, messages du terminal) sont dans `content.ui`. Il suffit d'y mettre ce que tu veux changer : la liste complète et les valeurs par défaut sont dans `UI` de [`format.js`](format.js). Un exemple complet en anglais est en commentaire dans `content.js`.

Seul le texte de chargement de la porte (« Un instant… ») s'affiche avant le chargement des scripts : il se modifie dans `portfolio.html`.

### Paramètres de test (dans l'adresse)

| Paramètre | Effet |
|---|---|
| `?auto=book:0` / `?auto=box:1` | saute l'intro et ouvre directement ce livre ou cette capsule |
| `?auto=book:0:2` | … puis tourne 2 pages |
| `?capsules=9` | remplit la rangée avec 9 capsules |
| `?livres=6` | met 6 livres dans la rangée du haut |

### Fichiers

| Fichier | Rôle |
|---|---|
| `portfolio.html` | la page : styles, boutons, porte d'entrée |
| `portfolio.js` | la scène : caméra, interactions, intro, terminal |
| `content.js` | **ton contenu** |
| `format.js` | formats courts → format complet, textes de l'interface par défaut |
| `decor.js` | pièce, bureau, PC, lampe, objets (générés en code, low-poly) |
| `book.js`, `box.js` | livre (ouverture, pages) et capsule (couvercle, photo) |
| `util.js` | animations, textures |
| `shelf.glb`, `book_template.glb`, `box_template.glb` | modèles 3D exportés de Blender |

> **Modèles 3D** : le placement dépend des objets nommés `Slot_About`, `Slot_Books`, `Slot_Boxes`, `Shelf_DoorL`, `Shelf_DoorR`, `Shelf_Sign` dans `shelf.glb`. Si tu modifies l'étagère dans Blender, garde ces noms et la propriété personnalisée `width` des `Slot_*`.

### Mettre en ligne

Le site est statique : n'importe quel hébergement de fichiers convient (Netlify, Cloudflare Pages, GitHub Pages…).

- Pour que le site s'ouvre à la racine de l'adresse, renomme `portfolio.html` en `index.html`.
- **GitHub Pages sur un dépôt privé** demande un compte payant. Netlify et Cloudflare Pages acceptent un dépôt privé ou un simple glisser-déposer du dossier.
- **Cache** : les navigateurs peuvent garder les anciens fichiers. Après une mise à jour, ajoute une version aux imports (`./portfolio.js?v=2`) ou configure l'hébergeur pour ne pas mettre en cache les `.js`.

### Crédits

- [three.js](https://threejs.org) (licence MIT).
- Polices [Caveat](https://fonts.google.com/specimen/Caveat) et [Special Elite](https://fonts.google.com/specimen/Special+Elite) (Google Fonts, licences libres).
- Modèles, textures générées et code : © l'auteur du portfolio, tous droits réservés.

---

## 🇬🇧 English

A 3D portfolio in the browser: a bright low-poly room with a bookshelf and a desk.

- **Books** (middle row): the main projects. Open them and turn the pages.
- **"About" books** (top row) and a **letter** that opens the contact card.
- **Capsules** (bottom row): the small projects. The lid flies off, a photo comes out, a card appears next to it. The row scrolls when there are many.
- **Computer** on the desk: a real terminal (`help`, `ls`, `open 2`, `contact`, custom commands…).
- A **sliding door** at the entrance that visitors drag open.
- Mobile-friendly: a shelf view and a desk view, switched with a button or a swipe.

No install, no build step: plain HTML + JavaScript (ES modules), three.js loaded from a CDN.

### Run locally

ES modules don't work when you double-click the file: you need a small web server.

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000/portfolio.html>.

> If an old version still shows after an edit, do a hard reload (Ctrl+Shift+R).

### Edit the content

**Everything lives in [`content.js`](content.js).** Each section starts with a **commented template** to copy and paste.

| Section | What it is |
|---|---|
| `theme` | shelf (and door) colour, wall colour |
| `ui` | interface texts (French by default, an English example is included) |
| `about` | top-row books (10 max) |
| `books` | main projects: middle-row books (about 12 max) |
| `boxes` | small projects: capsules (no limit, the row scrolls) |
| `contact` | card opened by the letter |
| `pc` | terminal: prompt, commands played on open, custom commands |
| `experience` | sign on the bottom doors |

Examples:

```js
// Book
{ title: 'My project', subtitle: '2025', summary: 'Summary', color: '#4a1620', cover: 'img/cover.png',
  pages: ['A text-only page', { title: 'Overview', text: '…', image: 'img/screenshot.png' }] },

// Capsule
{ name: 'Small project', info: '2025 · Web', color: '#2e5a5f', image: 'img/screenshot.png',
  text: 'Description', tags: ['React'], links: { 'See the project': 'https://…' } },

// Terminal commands
commands: {
  bio: 'One answer',
  stack: ['Line 1', 'Line 2'],
  github: 'https://github.com/…',                       // opens the link
  cv: { desc: 'my resume', url: 'https://…', alias: 'resume' },
}
```

- **Images**: in an `img/` folder next to `portfolio.html`, with a relative path such as `'img/project.png'`.
- **Links**: `{ 'Displayed text': 'https://…' }`.
- The original long format (`front`, `spine`, `back`, `prints`, `card`…) still works. The conversion lives in [`format.js`](format.js).

### Texts and language

Interface texts (door, hint, buttons, terminal messages) live in `content.ui`. Only put what you want to change there: the full list and defaults are in `UI` in [`format.js`](format.js). A complete English example is commented out in `content.js`.

Built-in terminal commands keep their French names, but English aliases work too: `ls`/`projects`, `open`, `quit`.

Only the door's loading text ("Un instant…") shows before the scripts load: edit it in `portfolio.html`.

### Test parameters (in the URL)

| Parameter | Effect |
|---|---|
| `?auto=book:0` / `?auto=box:1` | skips the intro and opens that book or capsule |
| `?auto=book:0:2` | … then turns 2 pages |
| `?capsules=9` | fills the row with 9 capsules |
| `?livres=6` | puts 6 books on the top row |

### Files

| File | Role |
|---|---|
| `portfolio.html` | the page: styles, buttons, entrance door |
| `portfolio.js` | the scene: camera, interactions, intro, terminal |
| `content.js` | **your content** |
| `format.js` | short formats → full format, default interface texts |
| `decor.js` | room, desk, computer, lamp, props (generated in code, low-poly) |
| `book.js`, `box.js` | book (opening, pages) and capsule (lid, photo) |
| `util.js` | animations, textures |
| `shelf.glb`, `book_template.glb`, `box_template.glb` | 3D models exported from Blender |

> **3D models**: layout relies on the objects named `Slot_About`, `Slot_Books`, `Slot_Boxes`, `Shelf_DoorL`, `Shelf_DoorR`, `Shelf_Sign` in `shelf.glb`. If you edit the shelf in Blender, keep these names and the `width` custom property on the `Slot_*` objects.

### Deploy

It's a static site: any file host works (Netlify, Cloudflare Pages, GitHub Pages…).

- To serve it at the root URL, rename `portfolio.html` to `index.html`.
- **GitHub Pages on a private repository** needs a paid plan. Netlify and Cloudflare Pages accept a private repo or a simple drag-and-drop of the folder.
- **Cache**: browsers may keep old files. After an update, add a version to the imports (`./portfolio.js?v=2`) or configure the host not to cache `.js` files.

### Credits

- [three.js](https://threejs.org) (MIT licence).
- [Caveat](https://fonts.google.com/specimen/Caveat) and [Special Elite](https://fonts.google.com/specimen/Special+Elite) fonts (Google Fonts, open licences).
- Models, generated textures and code: © the portfolio's author, all rights reserved.
