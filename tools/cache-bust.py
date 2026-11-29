#!/usr/bin/env python3
"""Ajoute ?v=<empreinte> aux fichiers CSS/JS de index.html.

GitHub Pages garde les fichiers en cache ~10 min : sans ça, un visiteur peut recevoir
le nouveau HTML avec l'ancien CSS (mise en page cassée). Lance ce script avant chaque
publication : python3 tools/cache-bust.py
"""
import hashlib, re, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
html = root / "index.html"
s = html.read_text()

def version(rel):
    return hashlib.md5((root / rel).read_bytes()).hexdigest()[:8]

def bump(m):
    rel = m.group(2)
    return f'{m.group(1)}{rel}?v={version(rel)}"'

s = re.sub(r'((?:href|src)=")((?:css|js)/[\w.-]+\.(?:css|js))(?:\?v=\w+)?"', bump, s)
html.write_text(s)
print("versions mises à jour")
