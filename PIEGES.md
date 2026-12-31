# PIEGES — Trombi

## À retenir
(10 lignes max, les plus importantes en haut)
- [2026-12-31] Dépôt public, élèves mineurs — Faire plutôt : aucun nom, photo, JSON ou CSV réel dans le code, les essais, les captures ou les messages de commit ; seulement des élèves inventés.
- [2026-12-31] Version suivante = interface seule : changer `VERSION` (js/base.js) et `CACHE_VERSION` (sw.js), lancer `python3 tests/test_trombi.py` puis `python3 outils/paquet.py version`, pousser. web.yml publie `web-v<version>` et l'appli se met à jour. Ne pas toucher `package.json` : cela relancerait un APK.
- [2026-12-31] « natif » de version.json = build APK minimal — Faire plutôt : ne le relever que si l'interface exige une fonction native nouvelle ; sauvegarde exportée avant tout nouvel APK.
- [2026-12-31] Rien n'est « enregistré » avant la fin de l'écriture — Faire plutôt : passer par `modifier()`, qui remet l'état d'avant en cas d'échec.
- [2026-12-31] Import ou restauration : toujours un résumé avant, une copie interne, et un « Annuler ».
- [2026-12-31] Une fin d'année efface vraiment tout : toute nouvelle clé de stockage commence par `trombi.` (localStorage) ou va dans la base « trombi ».
- [2026-12-31] Clé de signature dans les secrets GitHub (alias « chrisapps ») — Faire plutôt : ne jamais la régénérer.

## Pièges rencontrés
- [2026-12-31] `String.fromCharCode(...octets)` plante au-delà d'environ 120 Ko : la sauvegarde devenait impossible avec beaucoup de notes — convertir par morceaux (`b64`).
- [2026-12-31] `toISOString()` donne la date universelle, fausse le soir ou la nuit — `jour()`.
- [2026-12-31] Avec le plugin `@capacitor/app`, le bouton Retour ne fait rien sans écouteur `backButton`.
- [2026-12-31] Un champ en `flex:1` sans `min-width:0` poussait le bouton OK hors de l'écran à 130 %.
- [2026-12-31] FLAG_SECURE rend les captures noires : sur émulateur, lire l'écran avec `uiautomator dump`.
