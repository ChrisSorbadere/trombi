# Trombi

Appli personnelle d'un enseignant pour apprendre les noms de ses élèves. Aucune donnée d'élève dans ce dépôt : la version web est une démonstration avec des élèves inventés, les vrais élèves ne sont importés que dans l'appli Android, sur le téléphone.

- `index.html`, `style.css`, `js/`, `fonts/` : l'interface (web et Android)
- `android/` : l'APK (Capacitor), compilé par GitHub Actions
- `outils/paquet.py` : fabrique le paquet de mise à jour et son empreinte
- `tests/test_trombi.py` : essais automatiques ; `tests/android.py` : essais sur émulateur (branches `essai/…`)

Polices Newsreader et Public Sans (OFL), icônes Lucide (ISC).
