# Matth, portfolio

HTML + CSS + JS, sans build. GSAP, ScrollTrigger, SplitText, Lenis et squircle.js sont dans `vendor/`.

```bash
python3 -m http.server 8000   # puis http://localhost:8000
```

## Où modifier quoi
- **Accueil** : `index.html` (phrase du haut dans `.hero__qui`, cartes `.carte`, e-mail dans `.foot`).
- **Pages projet** : tous les textes sont dans la liste `PROJETS` de `tools/projets.py`. Après une modification, lance `python3 tools/projets.py`. Ne modifie pas `projets/*.html` à la main : ces fichiers sont refaits à chaque fois. La barre du haut et le pied de page viennent de `index.html`.
- **Ajouter un projet** : copie un bloc de `PROJETS`, ajoute ses couleurs (`html[data-projet="…"]` dans `css/style.css`), puis une carte dans `index.html`.
- **Vidéos et captures** : `assets/projets/` (une `.mp4` muette et une `.webp` du même nom pour l'image d'attente).
- **Fleur 3D** : `js/fleur.js` (WebGL, sans bibliothèque). Sans WebGL, le logo dessiné la remplace.
- **Ciel et saison** : `js/ciel.js`. Le fond de l'accueil suit la hauteur du soleil à Lannion (couleurs dans `CIELS`) ; neige, pétales, pollen ou feuilles suivent la couleur du site (`PALETTES`). Pour voir une autre heure, ajoute `?heure=22` à l'adresse.
- **Passage d'une page à l'autre** : `js/passage.js`. La fleur prend la couleur `--fond` du projet (`css/style.css`).
- **Cordes à gratter** : `js/cordes.js`, seulement sur la page Corde de mains.
- **Parcours** : tableau `PARCOURS` dans `js/main.js`.
- **Page d'erreur** : `404.html`, autonome (son CSS est dans le fichier).
- **Tailles** : `--u` dans `css/style.css` (1 unité = 1 px de la maquette de 780 px).
- **Squircle** : ajoute `data-squircle` à un élément, le rayon vient de son `border-radius` en px.
- **Image de partage** : `assets/partage.jpg` (1200 × 630). Si le site change d'adresse, corrige `og:image` dans `index.html` et `tools/projets.py`.

## Couleurs du site
Quatre thèmes : vert (printemps), jaune (été), marron (automne), bleu nuit (hiver). Par défaut le site prend la couleur de la saison du visiteur ; la mascotte en haut à droite permet d'en choisir une autre (mémorisée), et « Revenir à la saison » annule ce choix.
Les couleurs sont des variables CSS (`html[data-theme="…"]` dans `css/style.css`). Les PNG d'origine (fleurs et mascottes) sont dans `assets/brand/`.

## À renseigner
- **CV** : un PDF par couleur dans `assets/cv/` ; le bouton « Mon CV » et le lien du footer ouvrent celui de la couleur du site (chemins dans `THEMES`, `js/main.js`).
- **LinkedIn et Instagram** : les liens pointaient vers l'accueil de ces sites, ils sont donc retirés. Leur place est indiquée en commentaire dans `index.html` : colle tes adresses, puis relance `tools/cache-bust.py`.

## Publier
Avant chaque publication, lance `python3 tools/cache-bust.py` : il refait les pages projet et ajoute une version aux fichiers CSS/JS pour éviter qu'un visiteur reçoive la nouvelle page avec l'ancien style (cache de GitHub Pages).

Réglages du dépôt, Pages, branche à publier.
