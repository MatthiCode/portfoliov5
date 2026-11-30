# Matth, portfolio

HTML + CSS + JS, sans build. GSAP, ScrollTrigger, SplitText, Lenis et squircle.js sont dans `vendor/`.

```bash
python3 -m http.server 8000   # puis http://localhost:8000
```

## Où modifier quoi
- Textes, projets : `index.html` (cartes `.card`, hero `.slide`, email dans `.foot`).
- Page d'erreur : `404.html` (GitHub Pages la sert pour toute adresse inexistante). Elle est autonome (CSS dans le fichier) : elle retrouve seule la racine du site pour le bouton d'accueil.
- Étapes du parcours (fleur) : tableau `PARCOURS` en haut de la section « Parcours » dans `js/main.js`.
- Couleur : `--green` dans `css/style.css`. Tailles : `--u` (1 unité = 1 px de la maquette de 780 px).
- Images : `assets/img/` (WebP). Logos d'origine : `assets/brand/`. La fleur est un SVG réutilisé (`#flower`).
- Squircle : ajoute `data-squircle` à un élément, le rayon vient de son `border-radius` en px.

## Couleurs du site
Quatre thèmes : vert (printemps), jaune (été), marron (automne), bleu nuit (hiver). Par défaut le site prend la couleur de la saison du visiteur ; la mascotte en haut à droite permet d'en choisir une autre (mémorisée), et « Revenir à la saison » annule ce choix.
Les couleurs sont des variables CSS (`html[data-theme="…"]` dans `css/style.css`). Les PNG d'origine (fleurs et mascottes) sont dans `assets/brand/`.

## À renseigner
- **CV** : un PDF par couleur dans `assets/cv/` ; le bouton « Mon CV » et le lien du footer ouvrent celui de la couleur du site (chemins dans `THEMES`, `js/main.js`).
- **LinkedIn** : remplace `https://www.linkedin.com/` par ton profil dans `.moi__links` (`index.html`).

## Publier
Avant chaque publication, lance `python3 tools/cache-bust.py` : il ajoute une version aux fichiers CSS/JS pour éviter qu'un visiteur reçoive la nouvelle page avec l'ancien style (cache de GitHub Pages).

Réglages du dépôt, Pages, branche à publier.
