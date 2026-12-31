#!/usr/bin/env python3
"""Prépare la partie web de Trombi.
  python3 outils/paquet.py          copie le site dans www/ (utilisé par Capacitor)
  python3 outils/paquet.py version  idem + met à jour version.json (version et empreinte du paquet)
  python3 outils/paquet.py zip      idem + vérifie l'empreinte et crée trombi-web-<version>.zip
Le zip est identique à chaque fabrication (dates fixes, sans compression) : son empreinte peut donc être
enregistrée dans version.json avant la publication, puis contrôlée par l'appli."""
import hashlib, io, json, pathlib, re, shutil, sys, zipfile
R = pathlib.Path(__file__).resolve().parent.parent
W = R / 'www'
FICHIERS = ['index.html', 'style.css', 'manifest.json', 'sw.js', 'favicon.ico']
shutil.rmtree(W, ignore_errors=True); W.mkdir()
for f in FICHIERS: shutil.copy(R / f, W / f)
for d in ['js', 'fonts', 'icons']: shutil.copytree(R / d, W / d)
version = re.search(r"const VERSION='([^']+)'", (R / 'js/base.js').read_text()).group(1)
assert f"trombi-v{version}'" in (R / 'sw.js').read_text(), 'CACHE_VERSION (sw.js) différent de VERSION (js/base.js)'
b = io.BytesIO()
with zipfile.ZipFile(b, 'w', zipfile.ZIP_STORED) as z:
    for p in sorted(x for x in W.rglob('*') if x.is_file()):
        i = zipfile.ZipInfo(p.relative_to(W).as_posix(), (2026, 1, 1, 0, 0, 0)); i.external_attr = 0o644 << 16; i.create_system = 3
        z.writestr(i, p.read_bytes())
sha = hashlib.sha256(b.getvalue()).hexdigest()
V = R / 'version.json'
mode = sys.argv[1] if len(sys.argv) > 1 else ''
if mode == 'version':
    j = json.loads(V.read_text()) if V.exists() else {'natif': 17}
    V.write_text(json.dumps({'version': version, 'natif': j['natif'], 'sha256': sha}, indent=2) + '\n')
elif mode == 'zip':
    j = json.loads(V.read_text())
    assert (j['version'], j['sha256']) == (version, sha), f"version.json n'est pas à jour : lancer « python3 outils/paquet.py version » ({sha})"
    (R / f'trombi-web-{version}.zip').write_bytes(b.getvalue())
print(version, sha)
