#!/usr/bin/env python3
"""Fabrique les pages projets/*.html.

Pour changer un texte : modifie PROJETS ci-dessous, puis lance  python3 tools/projets.py
La barre de navigation et le pied de page sont repris de index.html : rien à recopier.
Les couleurs de chaque projet sont dans css/style.css (html[data-projet="…"]).

Blocs possibles dans « corps » :
  ("texte", titre, [paragraphes])          ("video", fichier)            une vidéo large
  ("images", [(fichier, alt), …])          une image large, ou deux côte à côte
  ("tel", [(fichier, alt), …])             trois écrans de téléphone
"""
import html, pathlib, re, struct

RACINE = pathlib.Path(__file__).resolve().parent.parent
GH = "https://matthicode.github.io/"
CODE = "https://github.com/MatthiCode/"

PROJETS = [
    dict(cle="quemen", page="quemen-hair", nom="Quemen’Hair",
         phrase="Le site d’un salon de coiffure où l’on entre avant même de prendre rendez-vous.",
         lien=GH + "quemen-hair/", bouton="Voir le site", code=CODE + "quemen-hair",
         faits=[("Année", "2026"), ("Rôle", "Design et développement"), ("Outils", "HTML, CSS, JS, three.js, GSAP")],
         une=("video", "quemen", 1120, 630),
         corps=[
             ("texte", "Pousser la porte du salon", [
                 "Choisir un nouveau coiffeur, c’est surtout se demander où l’on met les pieds. Le site répond à cette question en premier : une grande photo, des prestations claires, et un salon qu’on peut <strong>visiter en 3D</strong>.",
                 "On se déplace de l’entrée aux fauteuils, puis aux bacs, aux produits et au coin détente, à la souris, au doigt ou au clavier."]),
             ("images", [("quemen-bacs", "Le coin des bacs, avec deux coiffeurs en 3D"), ("quemen-produits", "Une coiffeuse devant les étagères de produits et le miroir")]),
             ("texte", "Choisir son coiffeur", [
                 "Chaque membre de l’équipe est un personnage dans la scène. On le touche, il se présente : sa spécialité, ses prestations, et un bouton pour demander un rendez-vous avec lui.",
                 "Toute l’équipe se modifie dans une seule liste en haut du fichier : un nom, une spécialité, une coiffure. Le personnage 3D suit."]),
             ("images", [("quemen-coiffeur", "La fiche de la spécialiste couleur, ouverte dans la visite")]),
             ("texte", "Zéro texture à télécharger", [
                 "Le bois, le carrelage, le logo au mur : toutes les textures sont <strong>dessinées par le code</strong> au chargement. La scène n’est préparée que si on la demande, pour que le site reste rapide pour ceux qui veulent juste le numéro."]),
         ]),
    dict(cle="bearing", page="bearing", nom="Bearing",
         phrase="Une app de productivité qui donne envie de revenir demain.",
         lien=GH + "Bearing/", bouton="Ouvrir l’app", code=CODE + "Bearing",
         faits=[("Année", "2026"), ("Rôle", "Produit, design et développement"), ("Outils", "JavaScript sans dépendance, PWA, Cloudflare Workers")],
         une=("tel", "bearing", 468, 1012),
         corps=[
             ("texte", "Écrire, toucher, avancer", [
                 "Tu écris une tâche, Entrée, c’est ajouté. Toucher la coche. Glisser à droite la met en cours, glisser à gauche la supprime, un appui long la soulève pour la déplacer.",
                 "Pas de compte à créer, pas de publicité : <strong>tout reste sur l’appareil</strong>. L’app s’installe sur l’écran d’accueil et fonctionne hors ligne."]),
             ("tel", [("bearing-liste", "La liste des tâches du jour"), ("bearing-boutique", "La boutique, avec ses coffres"), ("bearing-rubriques", "Les fiches de conseils et la mascotte")]),
             ("texte", "Une raison de revenir", [
                 "Une tâche faite rapporte de l’xp. Il y a dix rangs, une flamme qui grandit avec la série de jours, des coffres à ouvrir et une mascotte à habiller.",
                 "Et un <strong>mode calme</strong> qui coupe toutes les animations, parce qu’une app de productivité ne doit pas devenir une distraction."]),
             ("texte", "Le dur est invisible", [
                 "Deux téléphones modifiés hors ligne ? Les deux versions sont <strong>fusionnées tâche par tâche</strong>, sans perdre un ajout ni compter l’xp deux fois.",
                 "Les rappels arrivent même quand l’app est fermée : un petit serveur envoie des notifications chiffrées, dont la signature est écrite à la main. Les tâches peuvent aussi partir vers Google Agenda et Notion."]),
         ]),
    dict(cle="ile", page="ile-royale", nom="Île Royale",
         phrase="De 2 à 8 joueurs sur une île qui rétrécit. Un code à 5 lettres suffit pour jouer.",
         lien=GH + "HungerGamesv2/", bouton="Jouer", code=CODE + "HungerGamesv2",
         faits=[("Année", "2026"), ("Rôle", "Game design et développement"), ("Outils", "JavaScript, Canvas, WebRTC")],
         une=("video", "ile", 960, 540),
         corps=[
             ("texte", "Une minute pour s’équiper", [
                 "Chacun commence seul sur sa petite île et ouvre des caisses : épée, lance, arc, armure, masque à gaz. Puis tout le monde est téléporté sur la même grande île.",
                 "On peut se battre, ou se cacher dans les hautes herbes. Mais la marée monte, des araignées sortent de terre, et l’orage tombe où il veut."]),
             ("images", [("ile-caisses", "La première phase : les caisses à ouvrir avant la téléportation"), ("ile-orage", "Un combat sur la plage pendant l’orage")]),
             ("texte", "Pas de serveur de jeu", [
                 "Le jeu est un simple site. Les téléphones se parlent <strong>directement entre eux</strong> : celui qui crée la partie calcule le jeu et envoie l’état aux autres 15 fois par seconde. Chaque appareil prédit ses propres mouvements pour que tout reste fluide.",
                 "Si le réseau bloque la liaison directe, le jeu passe tout seul par un relais."]),
             ("images", [("ile-salon", "Le salon d’attente, avec le code de la partie")]),
             ("texte", "Aucune image", [
                 "Les personnages, les arbres et les armes sont des sprites <strong>dessinés par le code</strong>. Les îles aussi : à partir d’un même nombre, tous les joueurs génèrent exactement la même carte."]),
         ], pixel=True),
    dict(cle="freiz", page="freiz", nom="Freiz",
         phrase="Une compote énergisante imaginée de zéro : le produit, la marque, puis le site.",
         lien=GH + "Freiz/", bouton="Voir le site", code=CODE + "Freiz",
         faits=[("Année", "2026"), ("Cadre", "Fabrik Ta Pépite"), ("Rôle", "Idée, gestion de projet, réalisation"), ("Outils", "GSAP, ScrollTrigger")],
         une=("video", "freiz", 1120, 630),
         corps=[
             ("texte", "Un vrai produit", [
                 "Freiz est née pendant Fabrik Ta Pépite : une compote pensée pour le sport, qu’on ouvre d’une main. J’ai suivi le projet du début à la fin, de l’idée au <strong>prototype physique et numérique</strong>.",
                 "Cinq saveurs, cinq poches, un logo épais et un vert qu’on repère de loin."]),
             ("images", [("freiz-gamme", "La gamme Freiz : une carte et une couleur par saveur")]),
             ("texte", "Un site qui a du goût", [
                 "La page prend la couleur de la saveur choisie. Plus bas, le discours s’allume mot après mot pendant qu’on descend, et la gamme défile à l’horizontale."]),
             ("images", [("freiz-manifeste", "Un coureur dans une lumière verte, avec le titre Pousse tes limites"), ("freiz-ingredients", "La section Pourquoi Freiz")]),
         ]),
    dict(cle="nextbus", page="prochain-bus", nom="Prochain bus",
         phrase="« Il passe quand, le prochain ? » La réponse en ouvrant l’app, pour tout Lannion-Trégor.",
         lien=GH + "Nextbus/", bouton="Ouvrir l’app", code=CODE + "Nextbus",
         faits=[("Année", "2026"), ("Rôle", "Design, données et développement"), ("Outils", "JavaScript, Python, données ouvertes")],
         une=("tel", "nextbus", 468, 1012),
         corps=[
             ("texte", "Parti d’un PDF", [
                 "Les horaires du réseau TILT sont dans une brochure. J’ai écrit des scripts qui <strong>lisent les tableaux du PDF</strong>, jusqu’à la couleur des cases, pour en tirer chaque passage de chaque ligne.",
                 "L’app connaît les vacances scolaires, les jours fériés, et même les arrêts fermés à Trégastel le lundi, jour de marché."]),
             ("tel", [("nextbus-arrets", "Les arrêts enregistrés, avec le temps restant"), ("nextbus-detail", "Le prochain passage et les arrêts suivants"), ("nextbus-trajet", "Un trajet avec correspondance, de l’IUT à la plage")]),
             ("texte", "Corrigé en direct", [
                 "Toutes les 30 secondes, l’app lit le flux temps réel officiel et ajuste l’heure si le bus a du retard. Sans réseau, elle retombe sur l’horaire prévu.",
                 "« Où vas-tu ? » calcule le trajet le plus rapide, avec la marche et les correspondances. Tout se passe <strong>dans le téléphone</strong> : la position n’est envoyée nulle part."]),
         ]),
    dict(cle="armor", page="armor-calistenics", nom="Armor Calistenics",
         phrase="L’identité et le site d’un collectif de callisthénie lannionnais, que j’ai cofondé.",
         lien=GH + "ArmorCallisthenics/", bouton="Voir le site", code=CODE + "ArmorCallisthenics",
         faits=[("Année", "2026"), ("Rôle", "Cofondateur, identité, design et développement"), ("Outils", "HTML, CSS, JS")],
         une=("video", "armor", 1120, 630),
         corps=[
             ("texte", "Un E en trois barres", [
                 "Armor, c’est la côte bretonne, et l’armure qu’on se construit. Dans le logo, le E de Calistenics devient trois barres : un clin d’œil à la Bretagne et aux <strong>barres de traction</strong>.",
                 "Le rouge pour la force, l’ivoire pour l’équilibre, et des titres larges, posés au sol comme des appuis."]),
             ("images", [("../img/armor-identite", "La planche d’identité : logo, couleurs, polices et motifs")]),
             ("texte", "La mise en page s’entraîne aussi", [
                 "Sur le site, la planche est tracée avec ses vrais angles : 45 degrés pour les bras, 30 pour le pied. Et dans la liste des exercices, chaque barre s’allonge avec la difficulté."]),
             ("images", [("armor-planche", "La page La callisthénie et le tracé de la planche"), ("armor-barres", "Les exercices, en barres de plus en plus longues")]),
             ("texte", "Et dans la vraie vie", [
                 "Le projet ne s’arrête pas à l’écran : un dossier présente à la mairie l’installation de structures à Lannion."]),
         ]),
    dict(cle="jeu", page="les-5-cadenas", nom="Les 5 Cadenas",
         phrase="Un escape game à deux, en appel. Le code de ta porte est dans la pièce de l’autre.",
         lien=GH + "Jeu/", bouton="Jouer", code=CODE + "Jeu",
         faits=[("Année", "2026"), ("Rôle", "Game design et développement"), ("Outils", "JavaScript, Canvas, WebRTC")],
         une=("video", "jeu", 720, 640),
         corps=[
             ("texte", "Il faut se parler", [
                 "Lila et Léo sont enfermés dans deux manoirs presque identiques. Cinq salles, cinq cadenas : des chiffres, des symboles, des flèches, des couleurs.",
                 "L’indice qui ouvre ta porte est toujours <strong>chez ton partenaire</strong>. Il faut donc rester en appel et décrire ce qu’on voit, comme dans une vraie salle d’évasion."]),
             ("images", [("jeu-menu", "L’écran d’accueil, avec le choix entre Lila et Léo"), ("jeu-chambre", "La première salle : la chambre de Lila")]),
             ("texte", "Sans serveur, sauf pour se retrouver", [
                 "Toute l’aventure se joue sans connexion entre les deux appareils : c’est la voix qui fait le lien. Dans la dernière salle, un mode en direct relie les deux téléphones, et les personnages <strong>se voient enfin bouger ensemble</strong>."]),
         ], pixel=True),
    dict(cle="corde", page="corde-de-mains", nom="Corde de mains",
         phrase="Tu pinces l’air devant ta caméra, une corde se tend. Tu la grattes, elle sonne.",
         lien=GH + "Effetinsta/", bouton="Jouer avec les mains", code=CODE + "Effetinsta",
         faits=[("Année", "2026"), ("Rôle", "Concept et développement"), ("Outils", "MediaPipe, Web Audio, Canvas")],
         une=("cordes",),
         corps=[
             ("texte", "De l’air qui sonne", [
                 "La caméra suit les doigts. On pince des deux mains, on écarte, on relâche : la corde reste posée dans le vide. On peut en ajouter autant qu’on veut, puis en jouer du bout des doigts.",
                 "Une corde courte donne une note aiguë, une longue une note grave. Toutes restent sur une <strong>gamme pentatonique</strong> : impossible de sonner faux."]),
             ("video", "corde", 960, 540),
             ("texte", "Une vraie corde", [
                 "Chaque corde est une ligne de points reliés entre eux, qui suit l’équation d’une onde. C’est ce qui la fait onduler puis s’apaiser. Celles du haut de cette page fonctionnent pareil : passe dessus.",
                 "Et si tu colles tes deux mains l’une contre l’autre assez longtemps, il se passe autre chose."]),
         ]),
]

FLECHE = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7M8 7h9v9"/></svg>'
FLEUR = '<svg class="flower" aria-hidden="true"><use href="#flower"/></svg>'
index = (RACINE / "index.html").read_text()
# couleur de fond de chaque projet, lue dans le CSS : c'est celle de la fleur qui s'ouvre au clic
FOND = dict(re.findall(r'html\[data-projet="(\w+)"\][^\n]*--fond: (#\w+)', (RACINE / "css/style.css").read_text()))


def fr(t):
    """Espaces insécables du français : jamais de « ? » ou de guillemet seul en début de ligne."""
    return re.sub(r" (?=[?!:;»])", "\u00a0", t).replace("« ", "«\u00a0")


def entre(debut, fin):
    return index[index.index(debut) + len(debut):index.index(fin)]


def vers_page(s):
    """Adapte les liens de index.html à une page rangée dans projets/."""
    s = re.sub(r'href="#(top|projets|moi|parcours)"', lambda m: 'href="../index.html"' if m[1] == "top" else f'href="../index.html#{m[1]}"', s)
    return re.sub(r'(href|src)="assets/', r'\1="../assets/', s)


def taille(f):
    d = f.read_bytes()
    if d[12:16] == b"VP8 ":
        w, h = struct.unpack("<HH", d[26:30]); return w & 0x3FFF, h & 0x3FFF
    if d[12:16] == b"VP8L":
        b = int.from_bytes(d[21:25], "little"); return (b & 0x3FFF) + 1, ((b >> 14) & 0x3FFF) + 1
    return int.from_bytes(d[24:27], "little") + 1, int.from_bytes(d[27:30], "little") + 1


def video(f, w, h):
    return (f'<video data-boucle muted loop playsinline preload="none" poster="../assets/projets/{f}.webp" width="{w}" height="{h}" aria-hidden="true">'
            f'<source src="../assets/projets/{f}.mp4" type="video/mp4"></video>')


def image(f, alt):
    w, h = taille((RACINE / "assets/projets" / (f + ".webp")).resolve())
    src = "../assets/projets/" + f if not f.startswith("../") else "../assets/" + f[3:]
    return f'<figure class="fiche__media"><img src="{src}.webp" alt="{html.escape(alt)}" width="{w}" height="{h}" loading="lazy"></figure>'


def une(u):
    if u[0] == "cordes":
        return ('<div class="cordes" id="cordes"><canvas role="img" aria-label="Sept cordes lumineuses qui vibrent quand on passe dessus"></canvas>'
                '<button class="btn cordes__son" type="button" aria-pressed="false" data-squircle><span>Activer le son</span></button></div>')
    v = video(*u[1:])
    return f'<div class="fiche__media"><span class="tel">{v}</span></div>' if u[0] == "tel" else f'<div class="fiche__media large">{v}</div>'


def bloc(b):
    if b[0] == "texte":
        return f'<section class="fiche__bloc wrap"><h2>{b[1]}</h2><div class="fiche__prose">' + "".join(f"<p>{fr(p)}</p>" for p in b[2]) + "</div></section>"
    if b[0] == "video":
        return f'<div class="fiche__images wrap"><div class="fiche__media" data-ouvre>{video(*b[1:])}</div></div>'
    n = len(b[1])
    c = " fiche__images--tel" if b[0] == "tel" else f" fiche__images--{n}" if n > 1 else ""
    ims = "".join(image(*i) for i in b[1])
    if n == 1:
        ims = ims.replace('class="fiche__media"', 'class="fiche__media" data-ouvre')
    return f'<div class="fiche__images{c} wrap">{ims}</div>'


def page(p, suiv):
    corde = p["cle"] == "corde"
    entete = vers_page(entre('<header class="top"', "<main"))
    entete = re.sub(r'\s*<div class="theme" id="theme">.*?(?=\n    <button class="burger")', "", entete, flags=re.S)
    entete = entete.replace("Matth, retour en haut", "Matth, retour à l’accueil")
    faits = "".join(f"<div><dt>{a}</dt><dd>{b}</dd></div>" for a, b in p["faits"])
    return f'''<!DOCTYPE html>
<!-- Page fabriquée par tools/projets.py : modifie les textes là-bas, pas ici. -->
<html lang="fr" data-projet="{p["cle"]}" data-racine="../">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>{p["nom"]}, un projet de Matthieu Bayle</title>
  <meta name="description" content="{html.escape(p["phrase"])}">
  <meta name="theme-color" content="{"#07080f" if corde else "#ffffff"}">
  <meta property="og:type" content="article">
  <meta property="og:title" content="{p["nom"]}, un projet de Matthieu Bayle">
  <meta property="og:description" content="{html.escape(p["phrase"])}">
  <meta property="og:image" content="https://matthicode.github.io/portfoliov5/assets/partage.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <script>
    /* saison, seulement pour ouvrir le bon CV */
    (function () {{
      var d = new Date(), v = (d.getMonth() + 1) * 100 + d.getDate(), t = null;
      try {{ t = localStorage.getItem("matth-theme"); }} catch (e) {{}}
      var s = v >= 320 && v < 621 ? "green" : v >= 621 && v < 923 ? "yellow" : v >= 923 && v < 1221 ? "brown" : "navy";
      document.documentElement.setAttribute("data-season", ["green", "yellow", "brown", "navy"].indexOf(t) < 0 ? s : t);
    }})();
  </script>
  {entre("<!-- commun:arrivee -->", "<!-- /commun:arrivee -->").strip()}
  <link rel="icon" href="../assets/favicon.svg" type="image/svg+xml">
  <link rel="apple-touch-icon" href="../assets/apple-touch-icon.png">
  <link rel="preload" href="../assets/fonts/inter-latin-wght-normal.woff2" as="font" type="font/woff2" crossorigin>
  <link rel="stylesheet" href="../css/style.css">
</head>
<body>

<a class="saut" href="#top">Aller au contenu</a>
{entre("<!-- commun:symboles -->", "<!-- /commun:symboles -->").strip()}

<div class="cursor" aria-hidden="true">
  <svg class="cursor__flower"><use href="#flower"/></svg>
  <span class="cursor__label">Voir</span>
</div>

<header class="top"{entete.rstrip()}

<main id="top" class="fiche{" pixel" if p.get("pixel") else ""}">
  <header class="fiche__tete wrap">
    <h1 class="fiche__titre">{p["nom"]}</h1>
    <div class="fiche__intro">
      <p class="fiche__phrase">{fr(p["phrase"])}</p>
      <div class="fiche__liens">
        <a class="lien" href="{p["code"]}" target="_blank" rel="noopener"><span>Le code</span>{FLECHE}</a>
        <a class="btn" href="{p["lien"]}" target="_blank" rel="noopener" data-squircle data-magnetic><span class="btn__roll"><span>{p["bouton"]}</span><span aria-hidden="true">{p["bouton"]}</span></span></a>
      </div>
    </div>
  </header>
  <div class="fiche__une wrap">
    {une(p["une"])}
    <dl class="fiche__faits">{faits}</dl>
  </div>
  {(chr(10) + "  ").join(bloc(b) for b in p["corps"])}

  <a class="suivant wrap" href="{suiv["page"]}.html" data-projet data-fond="{FOND[suiv["cle"]]}"><small>Projet suivant</small><b>{FLEUR}<span>{suiv["nom"]}</span></b></a>
</main>

{vers_page(entre("<!-- commun:pied -->", "<!-- /commun:pied -->")).strip()}

<div class="toast" id="toast" role="status" aria-live="polite"></div>

<script src="../vendor/gsap.min.js"></script>
<script src="../vendor/ScrollTrigger.min.js"></script>
<script src="../vendor/SplitText.min.js"></script>
<script src="../vendor/lenis.min.js"></script>
<script src="../vendor/squircle.min.js"></script>
<script src="../js/fleur.js"></script>
<script src="../js/passage.js"></script>
<script src="../js/ciel.js"></script>
{'<script src="../js/cordes.js"></script>' + chr(10) if corde else ""}<script src="../js/main.js"></script>
</body>
</html>
'''


if __name__ == "__main__":
    for i, p in enumerate(PROJETS):
        (RACINE / "projets" / (p["page"] + ".html")).write_text(page(p, PROJETS[(i + 1) % len(PROJETS)]))
    print(len(PROJETS), "pages écrites dans projets/")
