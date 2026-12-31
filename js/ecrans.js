'use strict';
/* Trombi — navigation et écrans */

/* ---------- navigation ---------- */
let RETOUR=null, TITRE='', FEUILLE=null;
const nav=document.getElementById('nav');
const ONGLETS=[['jouer','gamepad-2','Jouer',()=>ecranAccueil()],['classes','users','Classes',()=>ecranClasses()],['chercher','search','Chercher',()=>ecranRecherche()],['reglages','settings','Réglages',()=>ecranReglages()]];
/* affiche un écran : options {retour, onglet, reg (page à marge rouge), droite} */
function montrer(titre,{retour=null,onglet=null,reg=false,droite=null,nom}={},...kids){
  const meme=(nom||titre)===TITRE, y=window.scrollY; TITRE=nom||titre; RETOUR=retour;
  document.body.classList.toggle('reg',reg); document.body.classList.toggle('avecnav',!!onglet);
  app.replaceChildren(el('header',{class:'top'},retour?el('button',{class:'iconbtn','aria-label':'Retour',onclick:()=>RETOUR&&RETOUR()},ic('arrow-left')):null,el('h1',{text:titre}),droite),...kids.flat(Infinity).filter(Boolean));
  nav.hidden=!onglet;
  nav.replaceChildren(...ONGLETS.map(([k,i,l,f])=>el('button',{'aria-current':k===onglet?'page':null,onclick:f},ic(i),el('span',{text:l}))));
  window.scrollTo(0,meme?y:0);
}
/* fenêtre de confirmation : renvoie true si on confirme. Le bouton s'active après un court délai (double appui) */
function demander({titre,corps=[],ok,annuler='Annuler',danger=false}){
  return new Promise(res=>{
    if(FEUILLE) FEUILLE.fermer(false);
    const avant=document.activeElement;
    const fermer=v=>{ if(FEUILLE!==moi) return; FEUILLE=null; fond.remove(); app.inert=nav.inert=false; try{avant&&avant.focus({preventScroll:true})}catch{} res(v) };
    const bOk=ok?el('button',{class:'btn block'+(danger?' danger':''),disabled:true,onclick:()=>fermer(true),text:ok}):null;
    const bNon=el('button',{class:'btn ghost block',onclick:()=>fermer(false),text:annuler});
    const f=el('div',{class:'feuille',role:'dialog','aria-modal':'true','aria-label':titre},el('h2',{text:titre}),...[corps].flat().map(x=>typeof x==='string'?el('p',{text:x}):x),bOk,bNon);
    const fond=el('div',{class:'fond',onclick:ev=>{if(ev.target===fond)fermer(false)}},f), moi={fermer};
    FEUILLE=moi; app.inert=nav.inert=true; racine.append(fond); bNon.focus();
    if(bOk) setTimeout(()=>{bOk.disabled=false},600);
  });
}
const lignes=(...l)=>el('ul',{class:'pul'},l.flat().filter(Boolean).map(t=>el('li',{text:t})));
const vignette=(e,cl='')=>e.photo?el('img',{class:'ph '+cl,src:e.photo,alt:''}):el('span',{class:'ph noimg '+cl,text:(pre(e)[0]||'?')+(e.nom[0]||'')});
const action=(icone,txt,fn,cl='')=>el('button',{class:'btn block '+cl,onclick:fn},ic(icone,20),el('span',{text:txt}));
const choisirFichier=()=>document.getElementById('file').click();
const pastilles=(opts,choix,fn)=>el('div',{class:'chips',role:'group','aria-label':'Classe'},opts.map(([k,l])=>el('button',{class:'chip','aria-pressed':String(k===choix),onclick:()=>fn(k),text:l})));
const segments=(opts,choix,fn,nom)=>el('div',{class:'seg',role:'group','aria-label':nom||null},opts.map(([k,l])=>el('button',{'aria-pressed':String(k===choix),onclick:()=>fn(k),text:l})));

/* ---------- premier import ---------- */
function ecranImport(msg){
  montrer('Trombi',{},
    el('div',{class:'stack'},
      el('h2',{text:'Apprends les noms de tes élèves'}),
      el('p',{class:'muted',text:'Importe ton fichier d\'élèves (.json). Les photos restent uniquement sur ce téléphone : rien n\'est envoyé en ligne.'}),
      msg?el('p',{class:'erreur',role:'alert',text:msg}):null,
      action('folder-open','Choisir le fichier',choisirFichier),
      el('p',{class:'small muted',text:'Le même bouton permet de restaurer une sauvegarde chiffrée.'}),
      COPIE?action('undo-2','Revenir à la copie du '+heure(COPIE.quand),proposerCopie,'ghost'):null,
      action('shield','Protection des données',ecranProtection,'ghost'),
      blocMaj()));
}
function ecranPanne(x){
  montrer('Trombi',{},el('div',{class:'stack'},el('h2',{text:'Données illisibles pour l\'instant'}),
    el('p',{text:'Le stockage du téléphone ne répond pas. Tes données ne sont pas forcément perdues : ne réimporte rien et ne désinstalle pas l\'appli.'}),
    el('p',{class:'small muted',text:String(x&&x.message||x)}),action('refresh-cw','Réessayer',()=>location.reload()),blocMaj()));
}

/* ---------- onglet Jouer ---------- */
const aRevoir=l=>l.filter(e=>PROG[e.id]&&box(e.id)<2).sort((a,b)=>(PROG[a.id].ok/PROG[a.id].v)-(PROG[b.id].ok/PROG[b.id].v));
function ecranAccueil(){
  const cls=classes(), revoir=aRevoir(pool(false)), best=lsGet(LS_BEST,{});
  const choisir=c=>{
    if(SEL.includes(c)){if(SEL.length===1)return toast('Garde au moins une classe');SEL=SEL.filter(x=>x!==c)}else SEL=cls.filter(x=>SEL.includes(x)||x===c);
    lsSet(LS_SEL,SEL);ecranAccueil();};
  const rangs=cls.map(c=>{const m=Math.round(maitrise(ELEVES.filter(e=>e.cls===c))*100),on=SEL.includes(c);
    return el('button',{class:'rang'+(on?'':' off'),'aria-pressed':String(on),onclick:()=>choisir(c)},
      el('span',{class:'marge',text:c}),el('span',{class:'jauge'},el('i',{style:'width:'+m+'%'})),el('span',{class:'small muted num',text:m+' %'}),ic(on?'square-check':'square',22))});
  const jeu=(i,t,d,fn)=>el('button',{class:'rang',onclick:fn},ic(i,22),el('b',{text:t}),el('span',{class:'small muted bout',text:d}));
  montrer('Trombi',{onglet:'jouer',reg:true,droite:cls.length>1?el('button',{class:'lien',onclick:()=>{SEL=SEL.length===cls.length?[cls[0]]:cls.slice();lsSet(LS_SEL,SEL);ecranAccueil()},text:SEL.length===cls.length?'Une seule':'Toutes'}):null},
    bandeauDemo(),restesWeb(),rappelSauvegarde(),
    el('div',{class:'liste'},rangs),
    el('button',{class:'rang',onclick:ecranProgres},el('b',{text:'À revoir'}),el('span',{class:'small muted bout',text:revoir.length?revoir.length+' élève'+s_(revoir.length):'voir la progression'}),ic('arrow-right',20)),
    revoir.length?el('button',{class:'rang photos','aria-label':'Voir les élèves à revoir',onclick:ecranProgres},revoir.slice(0,4).map(e=>vignette(e,'cadre'))):null,
    el('div',{class:'liste'},
      jeu('circle-help','Qui est-ce ?','Photo, 4 noms',()=>lancer('qcm')),
      jeu('keyboard','Écris le prénom','Photo, tu tapes',()=>lancer('saisie')),
      jeu('images','Trouve la photo','Nom, 4 photos',()=>lancer('photo')),
      cls.length>1?jeu('school','Quelle classe ?','Photo, classe',()=>lancer('classe')):null,
      jeu('timer','Défi 60 secondes','Record : '+(best[SEL.slice().sort().join('+')]??0),()=>lancer('chrono'))),
    el('footer',{text:pool(false).length+' élèves · Trombi v'+VERSION+(DATA.annee?' · '+DATA.annee:'')}));
}
const bandeauDemo=()=>NATIF?null:el('div',{class:'avis'},ic('info'),el('p',{text:'Démonstration avec des élèves inventés. Les vrais élèves ne s\'utilisent que dans l\'appli Android, protégée par empreinte.'}));
/* une ancienne version web pouvait contenir de vrais élèves : proposer de les effacer de ce navigateur */
let RESTES=false;
const restesWeb=()=>RESTES?el('div',{class:'avis'},ic('triangle-alert'),el('div',{},el('p',{text:'Des données d\'élèves importées avec une ancienne version sont encore dans ce navigateur, sans protection.'}),
  el('button',{class:'lien',onclick:async()=>{if(!await demander({titre:'Effacer ces données ?',corps:['Seul ce navigateur est concerné, pas ton appli Android.'],ok:'Effacer',danger:true}))return;const r=await toutEffacer();RESTES=!!r.length;charger(demoDonnees());ecranAccueil();toast(r.length?'Effacement incomplet':'Données effacées de ce navigateur')},text:'Les effacer'}))):null;
function rappelSauvegarde(){
  if(!NATIF) return null; const s=lsGet(LS_SAUV,{}); if(!s.n) return null;
  if(s.tard&&Date.now()-s.tard<3*864e5) return null;
  if(s.t?Date.now()-s.t<14*864e5:s.n<5) return null;
  return el('div',{class:'avis'},ic('download'),el('div',{},el('p',{text:s.n+' modification'+s_(s.n)+(s.t?' depuis la sauvegarde du '+fdate(jour(new Date(s.t))):' et aucune sauvegarde')+'.'}),
    el('div',{class:'paire'},el('button',{class:'lien',onclick:ecranExport,text:'Sauvegarder'}),el('button',{class:'lien gris',onclick:()=>{lsSet(LS_SAUV,{...s,tard:Date.now()});ecranAccueil()},text:'Plus tard'}))));
}
function ecranProgres(){
  const faibles=aRevoir(pool(false)).slice(0,24), jamais=pool(false).filter(e=>!PROG[e.id]).length;
  montrer('À revoir',{retour:ecranAccueil},
    el('p',{class:'small muted',text:'Classes choisies : '+SEL.join(', ')+'. Un élève est maîtrisé après 3 bonnes réponses de suite.'}),
    faibles.length?el('div',{class:'grille'},faibles.map(e=>cellule(e,ecranProgres))):el('p',{text:'Personne pour l\'instant.'}),
    el('p',{class:'small muted',text:jamais+' élève'+s_(jamais)+' jamais vu'+s_(jamais)+' en jeu.'}),
    faibles.some(e=>e.photo)?action('gamepad-2','Réviser ces élèves',()=>lancer('qcm',faibles.filter(e=>e.photo))):null);
}
const etiquette=(e,avecCls)=>el('span',{class:'lbl'},el('b',{text:pre(e)}),' ',e.nom,avecCls?[' ',el('span',{class:'tag',text:e.cls})]:null);
function cellule(e,retour){ return el('button',{class:'tcell',onclick:()=>ecranFiche(e,retour)},vignette(e),etiquette(e,true)); }

/* ---------- onglet Classes : photos, liste, aménagements ---------- */
let VUE='photos', LCLS=null, LTRI=lsGet(LS_TRI,'prenom'), RVUE='crit';
const TR={masque:false,corr:false};
function ecranClasses(){
  const cls=classes(); if(LCLS!=='*'&&!cls.includes(LCLS)) LCLS=SEL.find(c=>cls.includes(c))||cls[0];
  const l=ELEVES.filter(e=>LCLS==='*'||e.cls===LCLS), vues=[['photos','Photos'],['liste','Liste']]; if(NATIF) vues.push(['amen','Aménag.']); else if(VUE==='amen') VUE='photos';
  montrer('Classes',{onglet:'classes',nom:'Classes'+VUE},
    el('div',{class:'stack'},
      segments(vues,VUE,k=>{VUE=k;ecranClasses()},'Affichage'),
      pastilles([...cls.map(c=>[c,c]),...(cls.length>1?[['*','Toutes']]:[])],LCLS,k=>{LCLS=k;ecranClasses()}),
      ...(VUE==='photos'?vuePhotos(l):VUE==='liste'?vueListe(l):vueAmen(l))));
}
function vuePhotos(l){
  const grille=el('div',{class:'grille'+(TR.masque?' masque':'')},l.map(e=>{
    const sx=TR.corr?el('span',{class:'sx',text:e.g==='f'?'F':e.g==='m'?'G':'?'}):null;
    const c=el('button',{class:'tcell','aria-label':TR.masque?'Élève au nom caché':null,onclick:async()=>{
      if(TR.corr){ if(await modifier([e],()=>{e.g=e.g==='f'?'m':'f'})) sx.textContent=e.g==='f'?'F':'G'; return }
      if(TR.masque){ const v=w.classList.toggle('vu'); c.setAttribute('aria-label',v?nomComplet(e):'Élève au nom caché'); return }
      ecranFiche(e,ecranClasses)}},vignette(e),etiquette(e,LCLS==='*'));
    const w=el('div',{class:'tcw'},c,sx,TR.masque&&!TR.corr?el('button',{class:'ibtn','aria-label':'Ouvrir la fiche',onclick:()=>ecranFiche(e,ecranClasses)},ic('info',20)):null);
    return w;}));
  return[el('div',{class:'outils'},
      el('button',{class:'btn ghost',onclick:()=>{TR.masque=!TR.masque;ecranClasses()}},ic(TR.masque?'eye':'eye-off',20),el('span',{text:TR.masque?'Afficher les noms':'Cacher les noms'})),
      el('button',{class:'btn ghost',onclick:()=>{TR.corr=!TR.corr;ecranClasses()}},ic(TR.corr?'check':'pencil',20),el('span',{text:TR.corr?'Terminé':'F / G'}))),
    el('p',{class:'small muted',text:TR.corr?'Touche un élève pour inverser fille (F) et garçon (G).':TR.masque?'Touche une photo pour voir le nom.':'Touche un élève pour ouvrir sa fiche.'}),grille];
}
const ligneEleve=(e,i,retour,avecCls)=>{
  const nbo=NATIF?nbTextes(e):0, parNom=retour===ecranClasses&&LTRI==='nom';
  return el('li',{},el('button',{class:'lrow',onclick:()=>ecranFiche(e,retour)},
    i==null?null:el('span',{class:'lnum num',text:i+1}),vignette(e,'mini'),
    el('span',{class:'lname'},parNom?[el('b',{text:e.nom}),' '+pre(e)]:[el('b',{text:pre(e)}),' '+e.nom],e.usage?el('span',{class:'small muted',text:' ('+e.prenom+')'}):null),
    nbA(e)?el('span',{class:'nbo',title:'Aménagements'},ic('puzzle',18)):null,
    nbo?el('span',{class:'nbo num',title:'Notes et observations'},ic('notebook-pen',18),nbo):null,
    avecCls?el('span',{class:'tag',text:e.cls}):null));
};
function vueListe(l){
  const parPrenom=(a,b)=>cmp(pre(a),pre(b))||cmp(a.nom,b.nom), parNom=(a,b)=>cmp(a.nom,b.nom)||cmp(pre(a),pre(b));
  const liste=x=>el('ol',{class:'llist'},x.map((e,i)=>ligneEleve(e,i,ecranClasses,LCLS==='*')));
  const nf=l.filter(e=>e.g==='f').length, ng=l.filter(e=>e.g==='m').length;
  return[segments([['prenom','Prénom'],['nom','Nom'],['sexe','F / G']],LTRI,k=>{LTRI=k;lsSet(LS_TRI,k);ecranClasses()},'Ordre'),
    el('p',{class:'small muted',text:l.length+' élèves · '+nf+' filles · '+ng+' garçons'}),
    ...(LTRI==='sexe'?[['f','Filles'],['m','Garçons'],[null,'Non renseigné']].map(([g,t])=>{const x=l.filter(e=>(e.g||null)===g).sort(parPrenom);return x.length?el('div',{},el('h2',{class:'inter',text:t+' ('+x.length+')'}),liste(x)):null}).filter(Boolean)
      :[liste(l.slice().sort(LTRI==='nom'?parNom:parPrenom))])];
}
function vueAmen(tous){
  const l=tous.filter(e=>e.a?.length).sort((a,b)=>cmp(pre(a),pre(b))||cmp(a.nom,b.nom));
  const mini=e=>el('button',{class:'mini',onclick:()=>ecranFiche(e,ecranClasses)},vignette(e,'rond'),el('span',{text:pre(e)+' '+e.nom.split(' ')[0]}));
  let corps;
  if(!l.length) corps=[el('p',{class:'muted',text:'Aucun élève avec aménagement ici.'})];
  else if(RVUE==='crit') corps=[['Aménagements',AMEN],['Points de vigilance',VIGI]].map(([t,liste])=>{
      const x=liste.map(([k,lab])=>{const y=l.filter(e=>e.a.includes(k));return y.length?el('div',{class:'crit'},el('h3',{text:lab+' ('+y.length+')'}),el('div',{class:'chips'},y.map(mini))):null}).filter(Boolean);
      return x.length?el('section',{},el('h2',{class:'inter',text:t}),x):null}).filter(Boolean);
  else corps=l.map(e=>el('div',{class:'crit'},mini(e),etiquettes(e.a)));
  return[segments([['crit','Par critère'],['eleve','Par élève']],RVUE,k=>{RVUE=k;ecranClasses()},'Présentation'),
    el('p',{class:'small muted',text:l.length+' élève'+s_(l.length)+' concerné'+s_(l.length)}),...corps,
    action('folder-open','Importer le tableau (CSV)',choisirFichier,'ghost'),
    el('p',{class:'small muted',text:'Dans Google Sheets : Fichier › Télécharger › CSV, une feuille à la fois. Tu verras les changements avant de confirmer.'})];
}
const etiquettes=a=>el('ul',{class:'etiq'},a.map(k=>el('li',{class:VIGI.some(v=>v[0]===k)?'vigi':'',text:libCrit(k)})));

/* ---------- fiche élève ---------- */
function ecranFiche(e,base){
  const y0=base.y0??window.scrollY;
  const retour=base.y0!=null?base:Object.assign(()=>{Brouillon.ecrire();base();window.scrollTo(0,y0)},{y0});
  const champ=(lab,val,ph)=>{const i=el('input',{type:'text',value:val||'',placeholder:ph||'',autocomplete:'off',spellcheck:'false'});return[i,el('label',{class:'fld'},el('span',{text:lab}),i)]};
  const [iu,lu]=champ('Prénom d\'usage (comment on l\'appelle)',e.usage,'Vide = '+e.prenom), [ip,lp]=champ('Prénom(s) officiel(s)',e.prenom), [in_,ln]=champ('Nom de famille',e.nom);
  const rad=(v,t)=>el('label',{class:'rad'},el('input',{type:'radio',name:'g',value:v,checked:e.g===v}),t);
  const err=el('p',{class:'erreur',role:'alert'});
  const ident=el('form',{class:'stack',onsubmit:async ev=>{
    ev.preventDefault(); err.textContent='';
    const [p,n,u]=[ip,in_,iu].map(i=>i.value.trim().replace(/\s+/g,' '));
    if(!p||!n){err.textContent='Le prénom et le nom sont obligatoires.';return}
    const g=ident.querySelector('input[name=g]:checked')?.value||null;
    if(await modifier([e],()=>{e.prenom=p.slice(0,60);e.nom=n.slice(0,80);e.usage=u&&norm(u)!==norm(p)?u.slice(0,60):undefined;e.g=g})){toast('Enregistré : '+nomComplet(e));ecranFiche(e,retour)}
    else err.textContent=ECHEC;
  }},lu,lp,ln,el('fieldset',{class:'fld'},el('legend',{text:'Sexe'}),el('div',{class:'paire'},rad('f','Fille'),rad('m','Garçon'))),err,el('button',{class:'btn block',type:'submit',text:'Enregistrer l\'identité'}));
  montrer('Fiche élève',{retour,nom:'fiche'+e.uid},el('div',{class:'stack fiche'},
    el('div',{class:'tete'},vignette(e,'cadre'),el('div',{},el('h2',{text:pre(e)}),el('div',{text:e.nom}),
      e.usage?el('div',{class:'small muted',text:'Prénom officiel : '+e.prenom}):null,
      el('div',{class:'tag',text:e.cls+(e.g==='f'?' · fille':e.g==='m'?' · garçon':'')}))),
    NATIF?[blocAmen(e),journal(e,'notes','Notes'),journal(e,'obs','Observations')]:el('p',{class:'small muted',text:'Aménagements, notes et observations n\'existent que dans l\'appli Android.'}),
    el('details',{class:'bloc'},el('summary',{},ic('pencil',20),'Identité et sexe'),ident)));
}
function journal(e,cle_,titre){
  const liste=()=>(e[cle_]||[]).slice().sort((a,b)=>(b.d+b.id).localeCompare(a.d+a.id));
  const zone=el('section',{class:'bloc stack'});
  const editeur=(k,texte,onOk,onAnnul,libOk)=>{
    const garde=Brouillon.lire(k), ta=el('textarea',{rows:3,'aria-label':titre,placeholder:'Écris ici (200 mots au plus)'}); ta.value=garde||texte||'';
    const cpt=el('span',{class:'small muted num'}), err=el('p',{class:'erreur',role:'alert'}), ok=el('button',{class:'btn',type:'button',text:libOk});
    const maj=()=>{const n=mots(ta.value);cpt.textContent=(garde&&ta.value===garde?'Brouillon repris · ':'')+n+' / '+MAXMOTS+' mots';cpt.classList.toggle('trop',n>MAXMOTS);ok.disabled=!n||n>MAXMOTS};
    ta.addEventListener('input',()=>{maj();Brouillon.noter(k,ta.value)}); maj();
    ok.addEventListener('click',async()=>{const t=ta.value.trim();if(!t||mots(t)>MAXMOTS||ok.occupe)return;ok.occupe=true;err.textContent='';
      Brouillon.noter(k,''); if(await onOk(t)) Brouillon.ecrire(); else{Brouillon.noter(k,ta.value);err.textContent=ECHEC+' Ton texte est toujours là.'} ok.occupe=false});
    return el('div',{class:'stack'},ta,err,el('div',{class:'pied'},cpt,el('div',{class:'paire'},onAnnul?el('button',{class:'btn ghost',type:'button',onclick:()=>{Brouillon.noter(k,'');onAnnul()},text:'Annuler'}):null,ok)));
  };
  const rendre=()=>{
    const items=liste(), kN=e.uid+'|'+cle_;
    const nouveau=editeur(kN,'',async t=>{const d=jour();if(!await modifier([e],()=>{(e[cle_]=e[cle_]||[]).push({id:uidN(),d,t})}))return false;toast('Ajouté le '+fdate(d));rendre();return true},null,'Ajouter');
    zone.replaceChildren(el('h2',{class:'inter',text:titre+' ('+items.length+')'}),nouveau,...items.map(it=>{
      const b=el('div',{class:'entree'}), kE=kN+'|'+it.id;
      const modif=()=>b.replaceChildren(editeur(kE,it.t,async t=>{if(!await modifier([e],()=>{const x=e[cle_].find(q=>q.id===it.id);x.t=t;if(x.d!==jour())x.m=jour()}))return false;rendre();return true},vue,'Enregistrer'));
      const vue=()=>b.replaceChildren(
        el('div',{class:'small muted',text:fdate(it.d)+(it.m?' · modifiée le '+fdate(it.m):'')+(Brouillon.lire(kE)?' · modification non enregistrée':'')}),
        el('p',{class:'etxt',text:it.t}),
        el('div',{class:'outils fin'},el('button',{class:'iconbtn','aria-label':'Modifier',onclick:modif},ic('pencil',20)),
          el('button',{class:'iconbtn','aria-label':'Supprimer',onclick:async()=>{
            if(!await modifier([e],()=>{e[cle_]=e[cle_].filter(x=>x.id!==it.id)})) return; rendre();
            toast('Entrée supprimée',{action:'Annuler',fn:async()=>{if(await modifier([e],()=>{(e[cle_]=e[cle_]||[]).push(it)})&&zone.isConnected)rendre()}});
          }},ic('trash-2',20))));
      vue(); return b;}));
  };
  rendre(); return zone;
}
function blocAmen(e){
  const titre=el('span'), resume=el('div');
  const maj=()=>{const a=e.a||[];titre.textContent='Aménagements ('+a.length+')';resume.replaceChildren(a.length?etiquettes(a):el('p',{class:'small muted',text:'Aucun aménagement.'}))}; maj();
  const groupe=(t,liste)=>el('div',{},el('p',{class:'small muted',text:t}),el('div',{class:'chips'},liste.map(([k,l])=>{const b=el('button',{type:'button',class:'chip','aria-pressed':String(!!e.a?.includes(k)),onclick:async()=>{
    await modifier([e],()=>{const a=e.a||[];e.a=a.includes(k)?a.filter(x=>x!==k):[...a,k]}); b.setAttribute('aria-pressed',String(e.a?.includes(k)||false)); maj()},text:l});return b})));
  const s=el('summary',{},ic('puzzle',20),titre);
  return el('div',{class:'bloc'},el('details',{},s,el('div',{class:'stack'},groupe('Touche un critère pour l\'ajouter ou le retirer',AMEN),groupe('Points de vigilance',VIGI))),resume);
}

/* ---------- onglet Chercher ---------- */
const RQ={q:'',champ:'prenom',pos:'debut',g:'tous',cls:null,am:''};
function correspond(e){
  const q=norm(RQ.q); if(!q) return true;
  const textes=RQ.champ==='prenom'?[pre(e),e.prenom]:RQ.champ==='nom'?[e.nom]:[pre(e),e.prenom,e.nom,pre(e)+' '+e.nom,e.nom+' '+pre(e)];
  return textes.some(t=>{const n=norm(t); if(RQ.pos==='contient') return n.includes(q);
    return n.startsWith(q)||n.split(' ').some(w=>w.startsWith(q))});
}let FILTRES=false;
function ecranRecherche(){
  const cls=classes(); RQ.cls=(RQ.cls||cls).filter(c=>cls.includes(c)); if(!RQ.cls.length) RQ.cls=cls.slice();
  const inp=el('input',{type:'search',value:RQ.q,placeholder:'Ex. : sam',autocomplete:'off',spellcheck:'false','aria-label':'Texte recherché',class:'srch'});
  const res=el('div',{class:'stack'}), somme=el('span');
  const seg=(opts,k,nom)=>{const d=el('div',{class:'seg',role:'group','aria-label':nom},opts.map(([v,l])=>{const b=el('button',{type:'button','aria-pressed':String(RQ[k]===v),onclick:()=>{RQ[k]=v;d.querySelectorAll('button').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));maj()},text:l});return b}));return d};
  const chips=el('div',{class:'chips',role:'group','aria-label':'Classes'},cls.map(c=>{const b=el('button',{type:'button',class:'chip','aria-pressed':String(RQ.cls.includes(c)),onclick:()=>{
    if(RQ.cls.includes(c)){if(RQ.cls.length===1)return toast('Garde au moins une classe');RQ.cls=RQ.cls.filter(x=>x!==c)}else RQ.cls=cls.filter(x=>RQ.cls.includes(x)||x===c);
    b.setAttribute('aria-pressed',String(RQ.cls.includes(c)));maj()},text:c});return b}));
  function maj(){
    RQ.q=inp.value;
    const nf=[RQ.champ!=='prenom',RQ.pos!=='debut',RQ.g!=='tous',RQ.cls.length!==cls.length,!!RQ.am].filter(Boolean).length;
    somme.textContent='Filtres'+(nf?' ('+nf+' actif'+s_(nf)+')':'');
    const l=ELEVES.filter(e=>RQ.cls.includes(e.cls)&&(RQ.g==='tous'||e.g===RQ.g)&&(!RQ.am||(RQ.am==='*'?e.a?.length:e.a?.includes(RQ.am)))&&correspond(e)).sort((a,b)=>cmp(pre(a),pre(b))||cmp(a.nom,b.nom));
    res.replaceChildren(el('p',{class:'small muted num','aria-live':'polite',text:l.length?l.length+' élève'+s_(l.length):'Aucun élève ne correspond.'}),
      l.length?el('ol',{class:'llist'},l.map(e=>ligneEleve(e,null,ecranRecherche,true))):'');
  }
  inp.addEventListener('input',maj);
  const sel=NATIF?el('select',{class:'sel'},el('option',{value:'',text:'Tous les élèves'}),el('option',{value:'*',text:'Avec au moins un aménagement'}),
    el('optgroup',{label:'Aménagements'},AMEN.map(([k,l])=>el('option',{value:k,text:l}))),el('optgroup',{label:'Points de vigilance'},VIGI.map(([k,l])=>el('option',{value:k,text:l})))):null;
  if(sel){sel.value=RQ.am;sel.addEventListener('change',()=>{RQ.am=sel.value;maj()})}
  const det=el('details',{class:'bloc',open:FILTRES},el('summary',{},ic('list',20),somme),el('div',{class:'stack'},
    seg([['prenom','Prénom'],['nom','Nom'],['tout','Les deux']],'champ','Chercher dans'),seg([['debut','Début'],['contient','Contient']],'pos','Position'),
    seg([['tous','Tous'],['f','Filles'],['m','Garçons']],'g','Sexe'),sel?el('label',{class:'fld'},el('span',{text:'Aménagement'}),sel):null,chips));
  det.addEventListener('toggle',()=>{FILTRES=det.open});
  montrer('Chercher',{onglet:'chercher'},el('div',{class:'stack'},
    el('div',{class:'saisie'},inp,el('button',{type:'button',class:'btn ghost','aria-label':'Effacer la recherche',onclick:()=>{inp.value='';maj();inp.focus()}},ic('x',20))),det,res));
  maj(); if(!RQ.q) setTimeout(()=>inp.isConnected&&!racine.inert&&inp.focus({preventScroll:true}),60);
}

/* ---------- onglet Réglages ---------- */
function ecranReglages(){
  const sans=ELEVES.filter(e=>!e.photo).length, s=lsGet(LS_SAUV,{}), d=delaiVerrou();
  const copie=COPIE_MEM||COPIE;
  montrer('Réglages',{onglet:'reglages'},el('div',{class:'stack'},
    bandeauDemo(),
    el('p',{class:'muted',text:ELEVES.length+' élèves, '+classes().length+' classe'+s_(classes().length)+(sans?', dont '+sans+' sans photo (exclus des jeux avec photo)':'')+'.'}),
    copie?el('div',{class:'avis'},ic('undo-2'),el('div',{},el('p',{text:'Copie faite avant '+copie.motif+', le '+heure(copie.quand)+'.'}),el('button',{class:'lien',onclick:proposerCopie,text:'Revenir à cette copie'}))):null,
    NATIF?[el('h2',{class:'inter',text:'Sauvegarde'}),
      el('p',{class:'small muted',text:s.t?'Dernière sauvegarde : '+heure(s.t)+(s.n?' · '+s.n+' modification'+s_(s.n)+' depuis':''):'Aucune sauvegarde faite avec cette version.'}),
      action('download','Exporter une sauvegarde',ecranExport),action('upload','Restaurer une sauvegarde',choisirFichier,'ghost'),
      el('h2',{class:'inter',text:'Élèves'}),action('folder-open','Importer un fichier d\'élèves',choisirFichier,'ghost'),
      el('h2',{class:'inter',text:'Verrou'}),el('p',{class:'small muted',text:'Redemander l\'empreinte après une absence de :'}),
      segments([[0,'Aussitôt'],[60000,'1 min'],[300000,'5 min']],d,k=>{lsSet(LS_VERROU,k);ecranReglages()},'Délai du verrou')]:null,
    el('h2',{class:'inter',text:'Confidentialité'}),action('shield','Protection des données',ecranProtection,'ghost'),
    el('h2',{class:'inter',text:'Remise à zéro'}),
    action('rotate-ccw','Progression des jeux',effacerProgression,'ghost'),
    NATIF?[action('trash-2','Notes et aménagements',effacerNotes,'ghost rouge'),action('calendar-x','Fin d\'année : tout effacer',ecranFin,'ghost rouge')]:null,
    el('h2',{class:'inter',text:'Mise à jour'}),blocMaj()));
}
async function proposerCopie(){
  const c=COPIE_MEM||COPIE; if(!c) return;
  if(!await demander({titre:'Revenir en arrière ?',corps:['Trombi reprendra les élèves, les notes et la progression du '+heure(c.quand)+', juste avant '+c.motif+'.','Ce que tu as ajouté depuis sera perdu.'],ok:'Revenir à cette copie'})) return;
  try{await revenir(c);toast('C\'est rétabli');ecranAccueil()}catch{toast(ECHEC,{duree:6000})}
}
async function effacerProgression(){
  if(!await demander({titre:'Remettre la progression à zéro ?',corps:['Les niveaux de révision et les records seront effacés. Les élèves et les notes ne changent pas.'],ok:'Remettre à zéro',danger:true})) return;
  const p=PROG,b=lsGet(LS_BEST,{}); PROG={};lsSet(LS_PROG,PROG);lsSet(LS_BEST,{});
  toast('Progression remise à zéro',{action:'Annuler',fn:()=>{PROG=p;lsSet(LS_PROG,p);lsSet(LS_BEST,b);toast('Progression rétablie')}});
}
async function effacerNotes(){
  const n=ELEVES.reduce((t,e)=>t+nbTextes(e),0), a=ELEVES.filter(e=>e.a?.length).length;
  if(!n&&!a) return toast('Il n\'y a rien à effacer');
  if(!await demander({titre:'Effacer notes et aménagements ?',corps:[lignes(n+' note'+s_(n)+' et observation'+s_(n),'Aménagements de '+a+' élève'+s_(a)),'Tu pourras annuler tant que l\'appli reste ouverte.'],ok:'Effacer',danger:true})) return;
  const c=instantane('l\'effacement des notes');
  if(!await modifier(ELEVES,()=>ELEVES.forEach(e=>{e.notes=[];e.obs=[];e.a=[]}))) return;
  BROUILLONS={};Brouillon.ecrire(); COPIE=null; if(NATIF) await DB.del('copie').catch(()=>{}); COPIE_MEM=c; ecranReglages(); toast('Notes et aménagements effacés',{action:'Annuler',fn:proposerCopie});
}

/* ---------- fin d'année ---------- */
function ecranFin(){
  const n=ELEVES.reduce((t,e)=>t+nbTextes(e),0);
  montrer('Fin d\'année',{retour:ecranReglages},el('div',{class:'stack'},
    el('p',{text:'Trombi efface de ce téléphone tout ce qui concerne tes élèves, puis vérifie qu\'il ne reste rien :'}),
    lignes(ELEVES.length+' élèves et leurs photos',n+' note'+s_(n)+' et observation'+s_(n)+', les brouillons, les aménagements','la progression et les records','la copie de sécurité et les fichiers provisoires'),
    el('p',{class:'fort',text:'Cet effacement est définitif, sans retour possible.'}),
    action('download','Faire d\'abord une sauvegarde',ecranExport,'ghost'),
    action('trash-2','Tout effacer',async()=>{
      if(!await demander({titre:'Tout effacer définitivement ?',corps:['Les '+ELEVES.length+' élèves, leurs photos et les '+n+' notes disparaîtront de ce téléphone.'],ok:'Tout effacer',danger:true})) return;
      const r=await toutEffacer(); ecranFinFaite(r);
    },'danger')));
}
async function toutEffacer(){
  clearTimeout(Brouillon.t); DATA=null;ELEVES=[];PROG={};SEL=null;BROUILLONS={};COPIE=COPIE_MEM=null;RQ.q='';RQ.cls=null;LCLS=null;
  const pb=[]; const verrou=lsGet(LS_VERROU,null);
  try{ for(const k of await DB.cles()) await DB.del(k); const r=await DB.cles(); if(r.length) pb.push(r.length+' élément(s) de la base') }catch{ pb.push('la base de données') }
  try{ Object.keys(localStorage).filter(k=>k.startsWith('trombi.')).forEach(k=>localStorage.removeItem(k)); if(Object.keys(localStorage).some(k=>k.startsWith('trombi.')))pb.push('des réglages') }catch{ pb.push('des réglages') }
  if(await nettoyerCache(true)) pb.push('des fichiers provisoires');
  if(verrou!=null) lsSet(LS_VERROU,verrou); // le délai du verrou n'est pas une donnée d'élève
  return pb;
}
function ecranFinFaite(pb){
  montrer('Fin d\'année',{retour:ecranImport},el('div',{class:'stack'},
    el('h2',{text:pb.length?'Effacement incomplet':'Tout est effacé'}),
    pb.length?el('p',{class:'erreur',text:'Il reste : '+pb.join(', ')+'. Redémarre l\'appli et recommence.'}):el('p',{text:'Contrôle fait : plus aucun élève, photo ni note dans Trombi.'}),
    el('p',{text:'Trombi ne peut pas atteindre ce que tu as enregistré ailleurs. Pense à supprimer :'}),
    lignes('le fichier d\'élèves .json et le tableau CSV (Téléchargements, mail, Drive)','les anciennes sauvegardes chiffrées'),
    action('check','Terminé',()=>ecranImport())));
}

/* ---------- sauvegarde et restauration ---------- */
const champMdp=(lab,auto)=>{const i=el('input',{type:'password',autocomplete:auto,spellcheck:'false',autocapitalize:'off'});return[i,el('label',{class:'fld'},el('span',{text:lab}),i)]};
const voirMdp=(...l)=>el('label',{class:'case'},el('input',{type:'checkbox',onchange:ev=>l.forEach(i=>{i.type=ev.target.checked?'text':'password'})}),'Afficher le mot de passe');
function ecranExport(){
  const [m1,l1]=champMdp('Mot de passe (10 caractères au moins)','new-password'), [m2,l2]=champMdp('Confirme le mot de passe','new-password');
  const err=el('p',{class:'erreur',role:'alert'}), lib=el('span',{text:'Créer la sauvegarde'}), go=el('button',{class:'btn block',type:'submit'},ic('lock',20),lib);
  const ph=el('input',{type:'checkbox'}), nph=ELEVES.filter(e=>e.photo).length, mo=ELEVES.reduce((t,e)=>t+(e.photo?.length||0),0)*1.34/1048576;
  montrer('Sauvegarde',{retour:ecranReglages},el('form',{class:'stack',onsubmit:async ev=>{
      ev.preventDefault(); err.textContent=defautMdp(m1.value)||(m1.value!==m2.value?'Les deux mots de passe sont différents.':''); if(err.textContent) return;
      go.disabled=true; lib.textContent='Chiffrement…';
      try{
        const c=contenuSauvegarde(ph.checked), f=await chiffrer(c,m1.value); lib.textContent='Vérification…';
        const relu=await dechiffrer(f,m1.value); if(relu.eleves.length!==c.eleves.length) throw new Error('fichier incomplet');
        const nom='trombi-sauvegarde-'+jour()+'.json', FS=plug('Filesystem');
        const w=await FS.writeFile({path:nom,data:JSON.stringify(f),directory:'CACHE',encoding:'utf8'});
        lib.textContent='Partage…';
        await plug('Share').share({title:'Sauvegarde Trombi',files:[w.uri],dialogTitle:'Enregistrer la sauvegarde'});
        lsSet(LS_SAUV,{t:Date.now(),n:0}); m1.value=m2.value=''; toast('Sauvegarde vérifiée et transmise. Contrôle qu\'elle est bien arrivée.',{duree:5000}); ecranReglages();
      }catch(x){ const t=String(x&&x.message||x); err.textContent=/cancel/i.test(t)?'Partage annulé : la sauvegarde n\'a été enregistrée nulle part.':'Échec de la sauvegarde : '+t; go.disabled=false; lib.textContent='Créer la sauvegarde'; }
    }},
    el('p',{text:'Crée un fichier chiffré : élèves, notes, observations, aménagements, progression et records. Enregistre-le où tu veux (Drive, mail, Fichiers).'}),
    nph?el('label',{class:'case'},ph,'Inclure les '+nph+' photos (environ '+Math.max(.1,mo).toFixed(1).replace('.',',')+' Mo)'):null,
    l1,l2,voirMdp(m1,m2),el('p',{class:'small fort',text:'Note ce mot de passe en lieu sûr : sans lui, la sauvegarde est définitivement illisible.'}),err,go));
}
function ecranRestaurer(f){
  const [m,l]=champMdp('Mot de passe de la sauvegarde','current-password'), sortie=DATA?ecranReglages:()=>ecranImport();
  const err=el('p',{class:'erreur',role:'alert'}), lib=el('span',{text:'Ouvrir'}), go=el('button',{class:'btn block',type:'submit'},ic('lock-open',20),lib);
  montrer('Restaurer',{retour:sortie},el('form',{class:'stack',onsubmit:async ev=>{
      ev.preventDefault(); err.textContent=''; go.disabled=true; lib.textContent='Déchiffrement…';
      let c; try{c=await dechiffrer(f,m.value)}catch{err.textContent='Mot de passe incorrect ou fichier abîmé.'}
      if(c) try{ return ecranBilanRestauration(lireContenu(c)) }catch(x){err.textContent=x.message}
      go.disabled=false; lib.textContent='Ouvrir';
    }},el('p',{text:'Rien ne sera changé avant que tu aies vu le résumé.'}),l,voirMdp(m),err,go));
  setTimeout(()=>m.isConnected&&m.focus(),60);
}
function ecranBilanRestauration(c){
  let mode='reunir'; const sortie=DATA?ecranReglages:()=>ecranImport(), corps=el('div',{class:'stack'}), quand=Date.parse(c.date);
  const rendre=()=>{
    const p=preparerRestauration(c,mode), err=el('p',{class:'erreur',role:'alert'});
    corps.replaceChildren(
      el('p',{text:'Sauvegarde'+(quand?' du '+heure(quand):'')+' : '+c.eleves.length+' élèves.'}),
      DATA?segments([['reunir','Réunir'],['remplacer','Remplacer']],mode,k=>{mode=k;rendre()},'Méthode'):null,
      DATA?el('p',{class:'small muted',text:mode==='reunir'?'Conseillé : garde tout ce qui est sur ce téléphone et ajoute ce qui manque. Une note supprimée depuis la sauvegarde peut réapparaître.':'Les élèves de la sauvegarde reprennent exactement leur état de ce jour-là.'}):null,
      lignes(p.maj?p.maj+' élève'+s_(p.maj)+' déjà présent'+s_(p.maj):null,p.ajout?p.ajout+' élève'+s_(p.ajout)+' ajouté'+s_(p.ajout):null,p.recup+' note'+s_(p.recup)+' récupérée'+s_(p.recup),c.avecProg?'Progression et records inclus':'Progression non incluse dans cette ancienne sauvegarde'),
      p.perdu?el('p',{class:'erreur',text:p.perdu+' note'+s_(p.perdu)+' écrite'+s_(p.perdu)+' depuis cette sauvegarde '+(p.perdu>1?'seront retirées.':'sera retirée.')}):null,
      el('p',{class:'small muted',text:'Une copie de l\'état actuel est gardée '+JOURS_COPIE+' jours : tu pourras revenir en arrière.'}),err,
      action('check',mode==='reunir'?'Restaurer':'Remplacer',async ev=>{const b=ev.currentTarget;b.disabled=true;
        try{const a=!!DATA;await appliquerRestauration(p);toast('Restauration terminée',a?{action:'Annuler',fn:proposerCopie}:{});ecranAccueil()}catch(x){err.textContent=x.message;b.disabled=false}},mode==='remplacer'&&p.perdu?'danger':''),
      action('x','Annuler',sortie,'ghost'));
  };
  montrer('Restaurer',{retour:sortie,nom:'bilan'},corps); rendre();
}

/* ---------- résumés avant import ---------- */
const liste_=(titre,l,ouvert)=>l.length?el('details',{class:'bloc',open:!!ouvert},el('summary',{text:titre+' ('+l.length+')'}),lignes(l)):null;
function ecranBilanEleves(p){
  let garder=true; const avecNotes=p.absents.filter(e=>nbTextes(e)||e.a?.length).length, err=el('p',{class:'erreur',role:'alert'}), alerte=el('p',{class:'erreur'}), cadre=el('div'), sortie=DATA?ecranReglages:()=>ecranImport();
  const choix=()=>{cadre.replaceChildren(segments([[true,'Les garder'],[false,'Les retirer']],garder,k=>{garder=k;choix()},'Élèves absents du fichier'));alerte.textContent=!garder&&avecNotes?avecNotes+' élève'+s_(avecNotes)+' retiré'+s_(avecNotes)+' avec notes ou aménagements.':''}; choix();
  montrer('Importer les élèves',{retour:sortie},el('div',{class:'stack'},
    lignes(p.recus.length+' élèves dans le fichier'+(p.d.annee?' ('+p.d.annee+')':''),p.paires.size+' reconnus : leurs notes et leur progression sont conservées',p.nouveaux.length+' nouveau'+(p.nouveaux.length>1?'x':'')),
    liste_('Changent de classe',p.deplaces.map(s=>nomComplet(p.paires.get(s))+' : '+p.paires.get(s).cls+' → '+s.cls),true),
    liste_('Nouveaux élèves',p.nouveaux.map(s=>s.cls+' · '+nomComplet(s))),
    p.absents.length?[liste_('Absents du fichier',p.absents.map(e=>e.cls+' · '+nomComplet(e)+(nbTextes(e)?' ('+nbTextes(e)+' note'+s_(nbTextes(e))+')':'')),true),cadre,alerte]:null,
    el('p',{class:'small muted',text:'Une copie de l\'état actuel est gardée '+JOURS_COPIE+' jours.'}),err,
    action('check','Importer',async ev=>{const b=ev.currentTarget;b.disabled=true;
      try{await appliquerEleves(p,garder);toast(ELEVES.length+' élèves dans Trombi',COPIE?{action:'Annuler',fn:proposerCopie}:{});ecranAccueil()}catch(x){err.textContent=x.message;b.disabled=false}}),
    action('x','Annuler',sortie,'ghost')));
}
function ecranBilanAmen(p){
  let garder=true; const err=el('p',{class:'erreur',role:'alert'}), cadre=el('div'), fin=()=>{VUE='amen';if(p.classes.length)LCLS=p.classes[0];ecranClasses()};
  const choix=()=>cadre.replaceChildren(segments([[true,'Garder'],[false,'Effacer']],garder,k=>{garder=k;choix()},'Leurs aménagements')); choix();
  montrer('Importer les aménagements',{retour:fin},el('div',{class:'stack'},
    lignes('Classes du tableau : '+p.classes.join(', '),p.res.size+' élève'+s_(p.res.size)+' reconnu'+s_(p.res.size)+' : leurs aménagements seront remplacés'),
    p.inconnus.length?[liste_('Non trouvés, donc non importés',p.inconnus,true),el('p',{class:'small muted',text:'Vérifie l\'orthographe, ou ajoute leurs aménagements depuis leur fiche.'})]:null,
    p.absents.length?[liste_('Ont des aménagements mais sont absents du tableau',p.absents.map(e=>e.cls+' · '+nomComplet(e)),true),cadre]:null,
    err,action('check','Importer',async ev=>{const b=ev.currentTarget;b.disabled=true;
      try{if(!await appliquerAmen(p,garder))throw new Error(ECHEC);toast('Aménagements importés',{action:'Annuler',fn:proposerCopie});fin()}catch(x){err.textContent=x.message;b.disabled=false}}),
    action('x','Annuler',fin,'ghost')));
}

/* ---------- protection des données ---------- */
function ecranProtection(){
  const sec=(t,...ps)=>el('section',{class:'stack'},el('h2',{class:'inter',text:t}),...ps.map(x=>typeof x==='string'?el('p',{text:x}):x));
  const ul=(...li)=>el('ul',{class:'pul'},li.map(t=>el('li',{text:t})));
  const nbN=ELEVES.reduce((n,e)=>n+(e.notes?.length||0),0), nbO=ELEVES.reduce((n,e)=>n+(e.obs?.length||0),0);
  montrer('Protection des données',{retour:()=>DATA?ecranReglages():ecranImport()},
    el('article',{class:'stack prot'},
      el('p',{class:'small muted',text:'Trombi v'+VERSION+' · notice mise à jour le '+PROTECTION_DATE}),
      el('p',{class:'fort',text:'Cette application traite des informations sur des élèves mineurs. Elle a été conçue pour les protéger : les données restent sur le téléphone de l\'enseignant et sont protégées par le verrouillage du téléphone. Elles n\'en sortent que dans une sauvegarde chiffrée, créée par l\'enseignant.'}),
      sec('1. Finalité',
        'Usage strictement pédagogique et personnel de l\'enseignant : apprendre les noms et prénoms de ses élèves, et garder des notes de suivi pédagogique sur la classe.',
        'Aucun usage commercial, aucune publication, aucun partage avec des tiers.'),
      sec('2. Données concernées',
        ul('Identité scolaire : prénom, prénom d\'usage, nom, classe, fille/garçon.',
           'Photo du trombinoscope de l\'établissement.',
           'Notes et observations pédagogiques datées, rédigées par l\'enseignant (200 mots maximum chacune).',
           'Aménagements pédagogiques et points de vigilance (plus de temps, police agrandie, place en classe, aide au vocabulaire…), repris du tableau d\'adaptation transmis par l\'établissement. Ils décrivent des mesures pédagogiques, sans aucun diagnostic.'),
        'Minimisation : seules les données utiles au suivi pédagogique sont saisies. Aucune donnée de santé, aucune donnée familiale sensible, aucune donnée sur les opinions, la religion ou l\'origine ne doit être enregistrée dans les notes et observations.'),
      sec('3. Où sont stockées les données',
        ul('Uniquement dans la mémoire interne de l\'application, sur le téléphone de l\'enseignant (espace privé de l\'appli, inaccessible aux autres applications).',
           'Aucun serveur, aucun compte en ligne, aucun service tiers, aucune publicité, aucune statistique d\'utilisation.',
           'L\'application se connecte à GitHub uniquement pour chercher et télécharger ses propres mises à jour. Aucune donnée d\'élève n\'est envoyée. Une règle de sécurité intégrée (Content-Security-Policy) limite les connexions de l\'application à cette seule recherche.',
           'La sauvegarde automatique Android vers le cloud est désactivée pour cette application.',
           'Avant un import ou une restauration, une copie de sécurité est gardée 30 jours sur le téléphone, dans le même espace privé, puis effacée.',
           'Le code de l\'application ne contient aucune donnée d\'élève. Les élèves et les aménagements sont importés localement par l\'enseignant.')),
      sec('4. Protection de l\'accès',
        ul(NATIF?'À l\'ouverture, et après une absence (délai réglable : aussitôt, 1 ou 5 minutes), l\'application exige l\'empreinte digitale de l\'enseignant (ou, à défaut, le code de verrouillage du téléphone).':'Version navigateur : simple démonstration avec des élèves inventés. Aucun vrai élève ne peut y être importé.',
           'Le verrou cache les données dans l\'application ; leur chiffrement sur le téléphone est assuré par Android, à condition que le téléphone ait un code.',
           'Les captures d\'écran sont bloquées et l\'aperçu des applications récentes est masqué.')),
      sec('5. Sauvegardes',
        ul('Les sauvegardes sont créées uniquement à l\'initiative de l\'enseignant.',
           'Elles ne contiennent les photos que si l\'enseignant le demande.',
           'Elles sont chiffrées avec un mot de passe choisi par l\'enseignant (chiffrement AES-256-GCM, clé dérivée par PBKDF2-SHA-256, 600 000 itérations). Sans ce mot de passe, le fichier est illisible.',
           'Le mot de passe n\'est enregistré nulle part.')),
      sec('6. Durée de conservation',
        'Les données sont conservées pour l\'année scolaire en cours. En fin d\'année, l\'enseignant efface tout (Réglages › Fin d\'année : tout effacer) ; l\'application contrôle qu\'il ne reste rien. Il supprime aussi les fichiers d\'import et de sauvegarde enregistrés ailleurs.'),
      sec('7. Droits des élèves et des familles',
        'Les élèves et leurs représentants légaux peuvent demander à consulter, corriger ou faire effacer les informations les concernant, en s\'adressant à l\'enseignant ou à l\'établissement. L\'effacement est immédiat depuis la fiche de l\'élève.'),
      sec('8. Engagements de l\'enseignant',
        ul('N\'utiliser ces données que pour son travail pédagogique.',
           'Ne jamais les communiquer à des tiers ni les publier.',
           'Rédiger des notes factuelles, mesurées et professionnelles, que l\'élève ou sa famille pourraient lire.',
           'Garder le téléphone verrouillé et ne pas confier l\'appli déverrouillée à un tiers.',
           'Informer la direction de l\'établissement de cet outil et suivre ses consignes en matière de protection des données (RGPD).')),
      sec('État actuel sur cet appareil',
        (DATA?ELEVES.length:0)+' élèves · '+nbN+' notes · '+nbO+' observations · '+ELEVES.filter(e=>e.a?.length).length+' élèves avec aménagements.')));
}

