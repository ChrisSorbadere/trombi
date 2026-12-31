#!/usr/bin/env python3
"""Essais sur émulateur (workflow essais-android.yml) : mise à jour depuis l'ancien APK avec des élèves inventés,
verrou par code, captures bloquées, bouton Retour, mise à jour sans APK."""
import json, os, re, subprocess, sys, time
P = 'io.github.chrissorbadere.trombi'; res = []; txt = ''
def adb(*a, t=60):
    try: return subprocess.run(['adb', *a], capture_output=True, text=True, timeout=t, errors='replace').stdout
    except subprocess.TimeoutExpired: return ''
def sh(c): return adb('shell', c)
journal = []
def note(s): journal.append(s.replace('\n', ' | ')[:500]); print(s, flush=True)
def fin():
    c = adb('logcat', '-d', '-b', 'crash'); c and note('plantage : ' + c[:480])
    note('activité : ' + sh('dumpsys activity activities | grep -E "ResumedActivity|topResumed"')[:300]); note('démarrage : ' + ' | '.join(re.findall(r'.*(?:START u0|am_|Force stopping|has died|ANR).*trombi.*', adb('logcat', '-d'))[-6:])[-480:])
    # GitHub ne garde que 10 annotations par étape : tout regrouper
    for i in range(0, len(journal), 6): print('::notice::' + ' ## '.join(journal[i:i + 6]), flush=True)
    sys.exit(not res or not all(res))
def ok(n, v, d=''): res.append(bool(v)); note(('ok ' if v else 'ECHEC ') + n + ('' if v else ' -> ' + str(d)))
def ecran():
    global txt
    for _ in range(5):
        sh('uiautomator dump /sdcard/u.xml'); x = adb('exec-out', 'cat', '/sdcard/u.xml')
        if '<node' in x: break
        time.sleep(2)
    l = []
    for n in re.findall(r'<node [^>]*>', x):
        a = dict(re.findall(r'([\w-]+)="([^"]*)"', n)); b = list(map(int, re.findall(r'\d+', a.get('bounds', '0 0 0 0'))))
        s = (a.get('text') or a.get('content-desc') or '').replace('&#160;', ' ').replace('\u00a0', ' ').replace('&#10;', ' ').replace("&apos;", "'")
        if a.get('class', '').endswith('EditText'): s = 'CHAMP ' + s
        if s: l.append((s, (b[0] + b[2]) // 2, (b[1] + b[3]) // 2))
    txt = ' / '.join(s for s, _, _ in l); return l
def attendre(motif, s=40):
    f = time.time() + s
    while time.time() < f:
        for e in ecran():
            if re.search(motif, e[0]): return e
        time.sleep(1)
def toucher(motif, s=40):
    e = attendre(motif, s)
    if not e: ok('toucher ' + motif, False, txt); fin()
    sh(f'input tap {e[1]} {e[2]}'); time.sleep(2); return True
ouvrir = lambda: (sh(f'am start -n {P}/.MainActivity'), time.sleep(6))
pix = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='
fic = {'type': 'trombi-eleves', 'annee': 'essai fictif', 'classes': {'6A': [dict(prenom=a, nom=b, g='m', photo=pix) for a, b in (('Hugo', 'FICTIF'), ('Mateo', 'EXEMPLE'), ('Pablo', 'DEMO'), ('Lucas', 'MODELE'))], '5B': [dict(prenom='Nora', nom='ESSAI', g='f', photo=pix)]}}
sh('settings put global stay_on_while_plugged_in 3')
MAJ = os.path.exists('/tmp/maj.apk')
if not MAJ:
    sh('settings put global airplane_mode_on 1'); sh('svc wifi disable'); sh('svc data disable')
    json.dump(fic, open('/tmp/eleves-fictifs.json', 'w')); adb('push', '/tmp/eleves-fictifs.json', '/sdcard/Download/eleves-fictifs.json')
    sh('content call --method scan_volume --uri content://media --arg external_primary'); time.sleep(3)
    note(sh('content query --uri content://media/external/file --projection _display_name:mime_type --where "_display_name like \'eleves%\'"'))
    note(adb('install', '/tmp/ancien.apk', t=200)); ouvrir(); toucher('Choisir le fichier'); 
    if not attendre('eleves-fictifs', 12):
        toucher('Show roots'); toucher('gphone|Android SDK|Internal'); toucher('^Download$')
    toucher('eleves-fictifs'); ok('ancienne version : élèves importés', attendre('5 élèves'), txt)
    toucher('Trombinoscope'); toucher('Hugo'); toucher('^CHAMP', 20); sh('input text NoteDessai'); time.sleep(1); sh('input keyevent 111'); time.sleep(1); toucher('^Ajouter$'); ok('ancienne version : note écrite', attendre('NoteDessai'), txt); time.sleep(3)
    note('mise à jour : ' + adb('install', '-r', '/tmp/nouveau.apk', t=200)); ouvrir()
    ok('sans code : avertissement', attendre('ni empreinte ni code'), txt); toucher('Ouvrir sans protection')
    ok('mise à jour par-dessus : élèves conservés', attendre('5 élèves'), txt)
    toucher('^Classes$'); toucher('^Liste$'); toucher('Hugo'); ok('mise à jour par-dessus : note conservée', attendre('NoteDessai'), txt)
    sh('input keyevent 4'); time.sleep(2); ok('bouton Retour : fiche vers liste', attendre('^Liste$', 10) and 'Fiche élève' not in txt, txt); sh('input keyevent 4'); time.sleep(2); ok('bouton Retour : vers Jouer', attendre('Qui est-ce', 10), txt)
    adb('shell', 'screencap -p /sdcard/c.png'); adb('pull', '/sdcard/c.png', '/tmp/c.png')
    ok('captures bloquées (FLAG_SECURE)', 'SECURE' in ' '.join(l for l in sh('dumpsys window windows').split('Window #') if P in l), '')
    toucher('^Réglages$'); toucher('Exporter une sauvegarde'); e = attendre('Confirme le mot'); ok('écran de sauvegarde', e, txt); 
    sh('input keyevent 4'); time.sleep(1); sh('input keyevent 4'); time.sleep(1)
    sh('locksettings set-pin 1234'); sh(f'am force-stop {P}'); ouvrir()
    ok('avec code : verrou demandé', attendre('Déverrouille|PIN', 20) and '5 élèves' not in txt, txt)
    if attendre('Use PIN', 5): toucher('Use PIN')
    sh('input text 1234'); sh('input keyevent 66'); time.sleep(5); ok('ouverture avec le code', attendre('5 élèves', 20), txt)
    sh('input keyevent 3'); time.sleep(63); ouvrir(); ok('absence de plus d\'une minute : reverrouillé', attendre('Déverrouille|PIN', 20) and '5 élèves' not in txt, txt)
    sh('input text 1234'); sh('input keyevent 66'); time.sleep(4); ok('réouverture', attendre('5 élèves', 20), txt)
else:
    note(adb('install', '/tmp/maj.apk', t=200)); ouvrir(); ok('version de départ', attendre('Ouvrir sans protection'), txt); toucher('Ouvrir sans protection'); v = os.environ['CIBLE']
    ok('mise à jour sans APK, automatique, vers ' + v, attendre('Trombi v' + re.escape(v), 90), txt); time.sleep(14); sh(f'am force-stop {P}'); time.sleep(3); note('relance : ' + sh(f'am start -W -n {P}/.MainActivity')); time.sleep(6); toucher('Ouvrir sans protection', 20); ok('toujours en ' + v + ' après redémarrage', attendre('Trombi v' + re.escape(v), 30), txt)
note('journal : ' + '\n'.join(re.findall(r'.*(?:AndroidRuntime|Uncaught|LiveUpdate).*', adb('logcat', '-d'))[-8:]))
note(f'{sum(res)}/{len(res)} réussis'); fin()
