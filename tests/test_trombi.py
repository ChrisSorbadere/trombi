#!/usr/bin/env python3
"""Essais de Trombi dans un navigateur, avec un faux Android et des élèves inventés.
Lancer : pip install playwright pillow ; python3 tests/test_trombi.py [captures]"""
import base64, copy, re, functools, hashlib, http.server, io, json, pathlib, random, sys, threading
from PIL import Image, ImageDraw
from playwright.sync_api import sync_playwright
R = pathlib.Path(__file__).resolve().parent.parent
random.seed(7)
F = "Alba Inès Chloé Lucía Manon Zoé Carla Nora Jade Paula Emma Léonie Marta Iris Clara Sofía".split()
M = "Hugo Mateo Léo Pablo Adrien Nico Lucas Diego Théo Samuel Marc Jules Iván Noé Álvaro Simon".split()
N = "FICTIF INVENTE EXEMPLE MODELE DEMO TESTARD IMAGINAIRE PROTOTYPE ESSAI SPECIMEN FACTICE MAQUETTE".split()
def photo():
    im = Image.new('RGB', (274, 350), random.choice(['#cfe3f2', '#f2e2cf', '#d9ead3', '#e6dcf0'])); d = ImageDraw.Draw(im)
    p = random.choice(['#f0c9a5', '#d9a273', '#8d5a3b', '#f7dcc4'])
    d.ellipse((40, 250, 234, 460), fill=random.choice(['#2f6690', '#b23a48', '#3a7d44', '#f2a541'])); d.rectangle((115, 200, 159, 270), fill=p)
    d.ellipse((72, 55, 202, 195), fill=random.choice(['#2b1d14', '#6b4226', '#c98b3c'])); d.ellipse((85, 80, 189, 220), fill=p)
    b = io.BytesIO(); im.save(b, 'JPEG', quality=70); return 'data:image/jpeg;base64,' + base64.b64encode(b.getvalue()).decode()
def eleves(cls=('6A', '6B', '6C', '5B', '5C'), n=26):
    out = {}
    for c in cls:
        l, vu = [], set()
        while len(l) < n:
            g = random.choice('fm'); s = dict(prenom=random.choice(F if g == 'f' else M), nom=random.choice(N) + ' ' + random.choice(N), g=g, photo=photo())
            if (s['prenom'], s['nom']) not in vu: vu.add((s['prenom'], s['nom'])); l.append(s)
        out[c] = l
    return dict(type='trombi-eleves', annee='2026-2027 fictif', classes=out)
FAUX = '''window.__log=[];window.__cb={};window.__auth=window.__auth0??true;window.__dispo=window.__dispo0??true;window.__share='ok';window.__fichiers=[];window.__build=17;
window.Capacitor={isNativePlatform:()=>true,nativeCallback:(p,m,o,cb)=>{window.__cb[o.eventName]=cb},
nativePromise:async(p,m,o)=>{__log.push(p+'.'+m);window.__dernier=o;
 if(p==='Verrou'&&m==='disponible')return{ok:__dispo};
 if(p==='Verrou')return{ok:__auth};
 if(m==='writeFile'){window.__file=o.data;__fichiers.push({name:o.path,mtime:Date.now()});return{uri:'file:///'+o.path}}
 if(m==='readdir')return{files:__fichiers}; if(m==='deleteFile'){__fichiers=__fichiers.filter(f=>f.name!==o.path);return{}}
 if(p==='Share'&&__share==='cancel')throw new Error('Share canceled');
 if(m==='getInfo')return{build:String(__build)};
 if(m==='downloadBundle')window.__telecharge=o;
 return{}}};'''
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(Q, directory=str(R))); threading.Thread(target=srv.serve_forever, daemon=True).start()
URL = f'http://127.0.0.1:{srv.server_port}/'
publie = {'version': '0.0.1', 'natif': 1, 'sha256': '0' * 64}; ERR = []; res = []
def ok(nom, v, detail=''):
    res.append(bool(v)); print(('  ok  ' if v else 'ÉCHEC ') + nom + ('' if v else f'  → {detail}'), flush=True)
class T:
    def __init__(s, p, w=360, h=800, natif=True, zoom=1, dark=False, tz='Europe/Madrid', init='', sw=False):
        s.b = p.chromium.launch(); s.c = s.b.new_context(viewport=dict(width=w, height=h), device_scale_factor=2, has_touch=True, is_mobile=True, color_scheme='dark' if dark else 'light', timezone_id=tz, locale='fr-FR', service_workers='allow' if sw else 'block')
        s.g = s.c.new_page(); s.g.on('pageerror', lambda e: ERR.append(str(e))); s.g.on('console', lambda m: m.type == 'error' and ERR.append(m.text))
        s.g.route(re.compile(r'^https://'), lambda r: r.fulfill(json=publie, headers={'access-control-allow-origin': '*'}) if 'version.json' in r.request.url else r.fulfill(json={'assets': [{'name': 'a.apk'}]}, headers={'access-control-allow-origin': '*'}))
        if natif: s.g.add_init_script(init + FAUX)
        if zoom != 1: s.g.route('**/style.css', lambda r: r.fulfill(content_type='text/css', body=(R / 'style.css').read_text().replace('font:16px/1.4', f'font:{16 * zoom}px/1.4')))
        s.g.goto(URL); s.g.wait_for_timeout(350)
    def ev(s, j, *a): return s.g.evaluate(j, *a)
    def fichier(s, o, nom='eleves.json'):
        s.g.set_input_files('#file', dict(name=nom, mimeType='application/json', buffer=(o if isinstance(o, str) else json.dumps(o)).encode())); s.g.wait_for_timeout(250)
    def clic(s, t, x=True): s.g.get_by_role('button', name=t, exact=x).first.click(); s.g.wait_for_timeout(200)
    def imp(s, o): s.fichier(o); s.clic('Importer'); s.g.wait_for_timeout(200)
    def confirmer(s, t): s.g.wait_for_timeout(650); s.g.locator('.feuille').get_by_role('button', name=t, exact=True).click(); s.g.wait_for_timeout(300)
    def toast(s): return s.ev("document.getElementById('toast').textContent")
    def shot(s, n): (R / 'tests/captures').mkdir(exist_ok=True); s.g.screenshot(path=str(R / f'tests/captures/{n}.png'))
    def attendre(s, j, ms=30000):
        for _ in range(ms // 100):
            if s.ev(j): return
            s.g.wait_for_timeout(100)
        raise TimeoutError(j)
    def texte(s): return s.ev('app.innerText')
    def relancer(s): s.g.goto(URL); s.g.wait_for_timeout(500)
D = eleves(); LONG = "()=>{const t='mot fictif '.repeat(95).trim();ELEVES.forEach((e,i)=>{e.notes=[1,2,3].map(k=>({id:'n'+i+'-'+k,d:'2026-12-01',t:t+k}))});return sauver()}"
NOTES = 'ELEVES.reduce((n,e)=>n+nbTextes(e),0)'

def essais(p):
    print('— Import'); t = T(p); t.fichier({'type': 'trombi-eleves', 'classes': {}}); ok('fichier vide refusé', 'aucun élève' in t.texte(), t.texte())
    t.imp(D); ok('130 élèves importés', t.ev('ELEVES.length') == 130)
    t.ev(LONG); t.fichier({'type': 'trombi-eleves', 'classes': {}}); ok('fichier vide : rien ne change', t.ev('ELEVES.length') == 130 and 'rien' in t.toast())
    d2 = copy.deepcopy(D); d2['classes'] = {'6A': D['classes']['6A']}; t.fichier(d2); ok('résumé des absents', 'Absents du fichier (104)' in t.texte()); t.clic('Importer')
    ok('fichier partiel : élèves et notes gardés', [t.ev('ELEVES.length'), t.ev(NOTES)] == [130, 390], [t.ev('ELEVES.length'), t.ev(NOTES)])
    t.ev('noter(ELEVES.find(e=>e.cls==="6A"),true)'); d3 = copy.deepcopy(D); s = d3['classes']['6A'].pop(0); d3['classes']['6B'].append(s)
    t.fichier(d3); ok('changement de classe annoncé', 'Changent de classe (1)' in t.texte(), t.texte()); t.clic('Importer')
    u = f"6B|{s['nom']}|{s['prenom']}"; ok('changement de classe : notes et progression suivent', t.ev('u=>{const e=ELEVES.find(x=>x.uid===u);return !!e&&e.notes.length===3&&(PROG[u]?.v||0)>=0}', u) and t.ev('ELEVES.length') == 130)
    t.fichier(d2); t.clic('Les retirer'); ok('retrait : alerte notes', 'retirés avec notes' in t.texte()); t.clic('Importer'); n1 = t.ev('ELEVES.length'); t.clic('Annuler'); t.confirmer('Revenir à cette copie')
    ok('retrait puis Annuler : tout revient', n1 < 130 and t.ev('ELEVES.length') == 130 and t.ev(NOTES) == 390, [n1, t.ev('ELEVES.length'), t.ev(NOTES)])
    t.relancer(); ok('tout est relu après redémarrage', t.ev(NOTES) == 390)
    h = copy.deepcopy(D); h['classes'] = {'6A': [dict(prenom='Léo', nom='DEMO', g='m'), dict(prenom='Léo', nom='DEMO', g='m')]}; t2 = T(p); t2.imp(h); ok('homonymes de même classe distincts', t2.ev('new Set(ELEVES.map(e=>e.uid)).size') == 2)
    h['classes']['6A'][0]['nom'] = '<img src=x onerror=window.__x=1>'; t2.imp(h); t2.ev("VUE='liste';ecranClasses()"); ok('nom piégé affiché comme du texte', not t2.ev('window.__x'))

    print('— Sauvegarde'); t.ev('ecranExport()'); i = t.g.locator('input[type=password]')
    for m, e in (('court', 'trop court'), ('1234567890', 'Chiffres' if 0 else 'chiffres'), ('aaaaaaaaaaaa', 'facile')):
        i.nth(0).fill(m); i.nth(1).fill(m); t.g.click('button[type=submit]'); ok('mot de passe refusé : ' + m, e in t.texte())
    i.nth(0).fill('girafe violon nuage'); i.nth(1).fill('girafe violon nuage'); t.ev("__share='cancel'"); t.g.click('button[type=submit]'); t.g.wait_for_selector('text=Partage annulé', timeout=20000); ok('partage annulé signalé, pas compté', not t.ev('lsGet(LS_SAUV,{}).t'))
    t.ev("__share='ok'"); t.g.locator('input[type=checkbox]').first.check(); t.g.click('button[type=submit]'); t.attendre('lsGet(LS_SAUV,{}).t')
    f = t.ev('__file'); ok(f'grosse sauvegarde avec photos ({len(f)//1024} Ko)', len(f) > 1e6); ok('aucun nom en clair', not any(x in f for x in ('FICTIF', 'Hugo', 'mot fictif')))
    ok('fichier provisoire effacé après une heure', t.ev("(async()=>{const a=__fichiers.length;await nettoyerCache(false);const b=__fichiers.length;__fichiers.forEach(f=>f.mtime-=4e6);await nettoyerCache(false);return a>0&&b===a&&__fichiers.length===0})()"))
    def ouvrir(x, f, m='girafe violon nuage'):
        x.fichier(f, 'trombi-sauvegarde.json'); x.g.fill('input[type=password]', m); x.g.click('button[type=submit]'); x.attendre("/Sauvegarde du|incorrect/.test(app.innerText)")
    neuf = T(p); ouvrir(neuf, f, 'mauvais mot'); ok('mauvais mot de passe', 'incorrect' in neuf.texte()); ouvrir(neuf, f); neuf.clic('Restaurer')
    ok('téléphone neuf : élèves, notes, photos, progression', neuf.ev(f'[ELEVES.length,{NOTES},ELEVES.filter(e=>e.photo).length,Object.keys(PROG).length>0]') == [130, 390, 130, True])
    t.ev("modifier([ELEVES[0]],()=>ELEVES[0].notes.push({id:'recente',d:'2026-12-30',t:'Note récente'}))"); ouvrir(t, f); t.clic('Restaurer'); ok('réunir : la note récente reste', t.ev("ELEVES[0].notes.some(n=>n.id==='recente')") and t.ev(NOTES) == 391)
    ouvrir(t, f); t.clic('Remplacer'); ok('remplacer : perte annoncée', '1 note écrite depuis' in t.texte(), t.texte()); t.g.locator('.btn.danger').click(); t.g.wait_for_timeout(400); a = t.ev(NOTES); t.clic('Annuler'); t.confirmer('Revenir à cette copie'); ok('remplacer puis Annuler', [a, t.ev(NOTES)] == [390, 391], [a, t.ev(NOTES)])
    v1 = t.ev("""async()=>{const sel=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12));const o={date:'2026-12-19T10:00:00Z',version:'1.6.0',annee:'x',eleves:[{uid:'6A|DEMO|Léo',cls:'6A',prenom:'Léo',nom:'DEMO',g:'m',notes:[{id:'z',d:'2026-12-01',t:'ancienne'}],obs:[],a:['temps']}]};
      const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await cle('girafe violon nuage',sel,310000),new TextEncoder().encode(JSON.stringify(o)));return JSON.stringify({type:'trombi-sauvegarde',v:1,iter:310000,sel:b64(sel),iv:b64(iv),data:b64(ct)})}""")
    x = T(p); ouvrir(x, v1); x.clic('Restaurer'); ok('sauvegarde de la version 1.6.0 lisible', x.ev('ELEVES[0].notes[0].t') == 'ancienne' and x.ev('ELEVES[0].a[0]') == 'temps')

    print('— Notes'); t = T(p, tz='America/Santo_Domingo'); t.imp(D); t.ev('ecranFiche(ELEVES[3],ecranClasses)'); ta = t.g.locator('textarea').first
    ta.fill('brouillon important'); t.g.click('[aria-label=Retour]'); t.g.wait_for_timeout(200); t.relancer(); t.ev('ecranFiche(ELEVES[3],ecranClasses)'); ok('brouillon retrouvé après redémarrage', ta.input_value() == 'brouillon important')
    t.ev("()=>{window._set=DB.set;DB.set=()=>Promise.reject(new Error('plein'))}"); t.clic('Ajouter'); ok('écriture refusée : annoncée, texte gardé', 'Non enregistré' in t.texte() and ta.input_value() == 'brouillon important' and t.ev('ELEVES[3].notes?.length||0') == 0)
    t.ev('()=>{DB.set=_set}'); t.clic('Ajouter'); ok('note ajoutée, brouillon vidé', t.ev('ELEVES[3].notes.length') == 1 and ta.input_value() == '')
    t.g.click('[aria-label=Supprimer]'); t.g.wait_for_timeout(150); a = t.ev('ELEVES[3].notes.length'); t.clic('Annuler'); ok('suppression annulable', a == 0 and t.ev('ELEVES[3].notes.length') == 1)
    ok('date du téléphone, pas la date universelle', t.ev("jour(new Date('2027-01-01T01:30:00Z'))") == '2026-12-31')
    t.ev("ELEVES[8].a=['rang'];ELEVES.find(e=>e.uid===ELEVES[8].uid)"); e = t.ev("ELEVES.filter(e=>e.cls==='6A')[0]")
    t.fichier(f"Classe,Nom,Plus temps,Arial 14,Aide voc\n6°A,{e['nom']} {e['prenom']},x,,x\n,INCONNU Zed,x,,\n", 'a.csv'); ok('CSV : non trouvés et absents listés', 'INCONNU Zed' in t.texte() and 'absents du tableau (1)' in t.texte(), t.texte()); t.clic('Importer')
    ok('CSV : aménagements posés, absents gardés', t.ev("u=>ELEVES.find(e=>e.uid===u).a.join()", e['uid']) == 'temps,voc' and t.ev("ELEVES[8].a.join()") == 'rang')

    print('— Verrou'); t = T(p, init='window.__auth0=false;'); ok('verrouillé au démarrage', t.g.locator('#voile').is_visible() and t.ev('racine.inert')); ok('rien de lisible derrière', t.ev('app.innerText.trim()') == '')
    t.ev('__auth=true'); t.g.wait_for_timeout(300); t.clic('Déverrouiller'); t.g.wait_for_timeout(450); ok('déverrouillage', not t.g.locator('#voile').is_visible()); t.imp(D)
    def absence(ms): t.ev('ms=>{ignore=0;__cb.appStateChange({isActive:false});absentDepuis=Date.now()-ms}', ms); t.g.wait_for_timeout(50); c = t.g.locator('#voile').is_visible(); t.ev('()=>{__auth=false;__cb.appStateChange({isActive:true})}'); t.g.wait_for_timeout(150); v = t.ev('verrouille'); t.ev('()=>{__auth=true;deverrouiller()}'); return c, v
    ok('absence de 50 s : caché puis rouvert', absence(50000) == (True, False)); ok('absence de 61 s : verrouillé', absence(61000) == (True, True))
    t.ev('lsSet(LS_VERROU,0)'); ok('délai « aussitôt »', absence(900)[1]); t.ev('lsSet(LS_VERROU,300000)'); ok('délai 5 min', not absence(200000)[1] and absence(301000)[1])
    t.ev("()=>{lancer('chrono');ignore=0;__cb.appStateChange({isActive:false})}"); a = t.ev('partie.fin-Date.now()'); t.g.wait_for_timeout(1500); t.ev('()=>{__cb.appStateChange({isActive:true})}'); ok('défi en pause pendant une absence', t.ev('partie.fin-Date.now()') > a - 200); t.ev('quitter()')
    x = T(p, init='window.__dispo0=false;'); ok('téléphone sans code : averti, pas ouvert', 'ni empreinte ni code' in x.ev('voile.innerText') and x.ev('racine.inert')); x.clic('Ouvrir sans protection'); ok('… ouverture par choix', not x.ev('racine.inert'))
    print('— Bouton Retour'); t.ev('ecranFiche(ELEVES[0],ecranClasses)'); t.ev('__cb.backButton({})'); ok('fiche → Classes', t.ev('TITRE').startswith('Classes')); t.ev('__cb.backButton({})'); ok('Classes → Jouer', t.ev('TITRE') == 'Trombi'); t.ev('__cb.backButton({})'); t.g.wait_for_timeout(50); ok('Jouer → quitte', 'App.minimizeApp' in t.ev('__log'))
    t.ev("ecranReglages()"); t.clic('Fin d\'année : tout effacer'); t.clic('Tout effacer'); b = t.g.locator('.feuille .danger'); ok('double appui : bouton inactif au début', b.is_disabled()); t.ev('__cb.backButton({})'); ok('Retour ferme la fenêtre', t.g.locator('.feuille').count() == 0 and t.ev('ELEVES.length') == 130)

    print('— Effacements'); t.ev(LONG); t.ev('ecranReglages()'); t.clic('Notes et aménagements'); t.confirmer('Effacer'); a = t.ev(NOTES); t.clic('Annuler'); t.confirmer('Revenir à cette copie'); ok('effacer les notes, puis annuler', [a, t.ev(NOTES)] == [0, 390], [a, t.ev(NOTES)])
    t.ev("()=>{noter(ELEVES[0],true);Brouillon.noter('x','y');__fichiers=[{name:'trombi-sauvegarde-1.json',mtime:Date.now()}];ecranFin()}"); t.clic('Tout effacer'); t.confirmer('Tout effacer'); t.g.wait_for_timeout(500)
    ok('fin d\'année : contrôle à zéro', 'Tout est effacé' in t.texte() and t.ev("(async()=>[(await DB.cles()).length,Object.keys(localStorage).filter(k=>k.startsWith('trombi.')&&k!=='trombi.verrou.v1').length,__fichiers.length].join())()") == '0,0,0', t.ev("(async()=>[await DB.cles(),Object.keys(localStorage)])()"))

    print('— Mise à jour'); global publie; vraie = t.ev('VERSION'); publie.update(version='9.9.9', sha256='a' * 64)
    t = T(p); t.g.wait_for_timeout(3200); ok('rien touché : appliquée seule, empreinte transmise', 'LiveUpdate.reload' in t.ev('__log') and t.ev('__telecharge.checksum') == 'a' * 64 and t.ev('__telecharge.url').endswith('/web-v9.9.9/trombi-web-9.9.9.zip'), t.ev('__log'))
    t.relancer(); ok('pas de seconde empreinte après la mise à jour', not t.ev('verrouille') and 'Verrou.authentifier' not in t.ev('__log')); t.g.wait_for_timeout(2500); ok('version qui n\'a pas démarré : pas de boucle', 'LiveUpdate.reload' not in t.ev('__log'))
    t = T(p); t.ev("()=>{localStorage.clear()}"); t.g.mouse.click(180, 30); t.g.wait_for_timeout(3000); ok('écran touché : bandeau, pas de redémarrage', t.g.locator('#majbar').is_visible() and 'LiveUpdate.reload' not in t.ev('__log')); n = t.ev("__log.filter(x=>x==='App.getInfo').length"); t.ev('Maj.auto()'); ok('pas de nouvelle recherche avant une heure', n == t.ev("__log.filter(x=>x==='App.getInfo').length"))
    t.g.click('#majbar'); t.g.wait_for_timeout(200); ok('bandeau → redémarre', 'LiveUpdate.reload' in t.ev('__log')); t.ev('__build=3'); publie.update(natif=17); ok('APK trop ancien : nouvel APK proposé', t.ev('Maj.chercher().then(r=>r.type)') == 'apk')
    publie.update(version='0.0.1', natif=1); t = T(p); t.imp(D); t.ev('ecranReglages()'); t.clic('Rechercher une mise à jour'); t.g.wait_for_timeout(400); ok('déjà à jour', 'dernière version (' + vraie in t.toast(), t.toast())

    print('— Version web'); w = T(p, natif=False, sw=True); ok('démonstration seulement', w.ev('ELEVES.length') == 24 and 'Démonstration' in w.texte()); w.fichier(D); ok('import impossible', w.ev('ELEVES.length') == 24); w.ev('noter(ELEVES[0],true)'); ok('rien d\'écrit', w.ev('Object.keys(localStorage).length') == 0)
    w.ev("DB.set('data',{annee:'',classes:{}})"); w.relancer(); ok('anciennes données signalées', 'encore dans ce navigateur' in w.texte()); w.clic('Les effacer'); w.confirmer('Effacer'); ok('… et effacées', w.ev('(async()=>(await DB.cles()).length)()') == 0)
    w.g.wait_for_timeout(800); w.c.set_offline(True); w.g.reload(); w.g.wait_for_timeout(500); ok('ouverture hors ligne', w.ev('ELEVES.length') == 24)
    print('— Autres classes'); x = T(p); x.imp(eleves(('4A', '3B'), 6)); c = x.ev("(()=>{ecranClasses();const c=getComputedStyle(document.querySelector('.chip[aria-pressed=true]'));return[c.color,c.backgroundColor]})()"); ok('4A et 3B lisibles', c[0] != c[1] and 'rgba(0, 0, 0, 0)' not in c, c); x.ev("lancer('qcm')"); ok('jeu avec d\'autres classes', x.g.locator('.choice').count() == 4)

ECRANS = {'accueil': 'ecranAccueil()', 'photos': "VUE='photos';LCLS='6A';ecranClasses()", 'liste': "VUE='liste';ecranClasses()", 'amen': "VUE='amen';ecranClasses()", 'fiche': 'ecranFiche(ELEVES[0],ecranClasses)', 'chercher': 'ecranRecherche()', 'reglages': 'ecranReglages()', 'revoir': 'ecranProgres()',
  'qcm': "lancer('qcm')", 'saisie': "lancer('saisie')", 'photo': "lancer('photo')", 'classe': "lancer('classe')", 'chrono': "lancer('chrono')", 'export': 'ecranExport()', 'fin': 'ecranFin()', 'protection': 'ecranProtection()'}
def affichage(p):
    axe = next(iter(pathlib.Path('/tmp/cap/x').glob('axe*/package/axe.min.js')), None); d = copy.deepcopy(D); d['classes']['6A'][0].update(prenom='Maximiliano-Alejandro', nom='PROTOTYPE DE LOS EXEMPLES')
    for tag, k in {'n': {}, 'z': dict(zoom=1.3), 'p': dict(w=320, h=640, zoom=1.3), 'd': dict(dark=True), 'tab': dict(w=768, h=1000)}.items():
        t = T(p, **k); t.imp(d); t.ev("()=>{ELEVES.filter((e,i)=>i%4==0).forEach((e,i)=>{e.a=['temps','arial','voc','cons'].slice(0,1+i%4)});ELEVES[0].obs=[{id:'q',d:'2026-12-10',t:'Observation fictive : participe volontiers à l’oral.'}];ELEVES.slice(0,60).forEach((e,i)=>{for(let j=0;j<4;j++)noter(e,i%3>0)});return sauver()}"); t.ev("()=>{const x=document.getElementById('toast');x.style.display='none'}")
        for n, c in ECRANS.items():
            t.ev('()=>{if(partie?.timer)clearInterval(partie.timer);partie=null;' + c + '}'); t.g.wait_for_timeout(120)
            o = t.ev("""()=>{const W=innerWidth,r=[];document.querySelectorAll('#racine *').forEach(e=>{const b=e.getBoundingClientRect();if(b.width&&!e.closest('svg')&&(b.right>W+1||(e.scrollWidth>e.clientWidth+2&&e.clientWidth&&e.tagName!=='INPUT'&&!['app','racine'].includes(e.id)&&!e.matches('.jauge,.jauge *,main,.rang,.choice'))))r.push(e.tagName+'.'+e.className+':'+(e.textContent||'').slice(0,25))});
              document.querySelectorAll('#racine button,#racine summary').forEach(e=>{const b=e.getBoundingClientRect();if(b.width&&(b.height<43.5||b.width<43.5))r.push('petit '+(e.textContent||e.className).slice(0,20)+' '+b.width+'x'+b.height)});return r.slice(0,4)}""")
            if axe and tag in 'nd': t.ev(axe.read_text()); o += t.ev("async()=>(await axe.run(document,{resultTypes:['violations']})).violations.filter(v=>!/region|landmark|meta-viewport/.test(v.id)).map(v=>v.id+' x'+v.nodes.length+' '+(v.nodes[0].any[0]?.data?.contrastRatio||'')+' '+v.nodes[0].html.slice(0,100))")
            if o: ok(f'affichage {tag} {n}', False, o)
            t.shot(f'{tag}_{n}')
        ok('affichage ' + tag + ' parcouru', True)
with sync_playwright() as p:
    if 'affichage' not in sys.argv: essais(p)
    if len(sys.argv) > 1: affichage(p)
ok('aucune erreur JavaScript', not ERR, ERR[:5]); print(f'{sum(res)}/{len(res)} réussis'); sys.exit(not all(res))
