#!/usr/bin/env python3
"""Prépare la publication : refait les pages projet, puis ajoute ?v=<empreinte> aux fichiers CSS/JS.

GitHub Pages garde les fichiers en cache ~10 min : sans ça, un visiteur peut recevoir
le nouveau HTML avec l'ancien CSS (mise en page cassée). Lance ce script avant chaque
publication : python3 tools/cache-bust.py
"""
import hashlib, pathlib, re, subprocess, sys

root = pathlib.Path(__file__).resolve().parent.parent
subprocess.run([sys.executable, str(root / "tools" / "projets.py")], check=True)


def bump(m):
    empreinte = hashlib.md5((root / m.group(3)).read_bytes()).hexdigest()[:8]
    return f'{m.group(1)}{m.group(2)}{m.group(3)}?v={empreinte}"'


for page in [root / "index.html", *sorted((root / "projets").glob("*.html"))]:
    s = page.read_text()
    s = re.sub(r'((?:href|src)=")((?:\.\./)?)((?:css|js)/[\w.-]+\.(?:css|js))(?:\?v=\w+)?"', bump, s)
    page.write_text(s)
print("versions mises à jour")
