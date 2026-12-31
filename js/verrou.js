'use strict';
/* Trombi — verrou par empreinte (ou code du téléphone) et réaction aux absences */
let verrouille=false, absentDepuis=0, authEnCours=false, ignore=0;
const FLAG_MAJ='trombi.redemarrage';
const delaiVerrou=()=>{const d=lsGet(LS_VERROU,60000);return [0,60000,300000].includes(d)?d:60000};
const voile=document.getElementById('voile');
/* derrière le verrou, la page est invisible, y compris pour un lecteur d'écran */
function cacher(oui){ voile.hidden=!oui; racine.inert=oui; racine.classList.toggle('cache',oui); }
async function verrouiller(){
  verrouille=true; pauseJeu(); cacher(true);
  const msg=el('p',{class:'muted',role:'status',text:'Les informations sur tes élèves sont protégées.'}), boutons=el('div',{class:'stack'});
  const normal=()=>boutons.replaceChildren(action('lock-open','Déverrouiller',()=>authentifier(msg,boutons,normal)));
  normal();
  voile.replaceChildren(el('div',{class:'stack'},ic('lock',48),el('h2',{text:'Trombi est verrouillé'}),msg,boutons));
  await authentifier(msg,boutons,normal);
}
async function authentifier(msg,boutons,normal){
  if(authEnCours) return; authEnCours=true;
  try{
    const V=plug('Verrou'), dispo=await V.disponible();
    if(!dispo.ok){
      msg.textContent='Ce téléphone n\'a ni empreinte ni code. N\'importe qui pourrait lire les informations sur tes élèves. Active un verrouillage d\'écran dans les paramètres Android.';
      boutons.replaceChildren(action('refresh-cw','C\'est fait, réessayer',()=>authentifier(msg,boutons,normal)),action('lock-open','Ouvrir sans protection',deverrouiller,'ghost rouge'));
      return;
    }
    normal(); const r=await V.authentifier();
    if(r.ok) deverrouiller(); else msg.textContent='Déverrouillage annulé. Touche le bouton pour réessayer.';
  }catch(x){ msg.textContent='Erreur de déverrouillage : '+(x&&x.message||x); }
  finally{ ignore=Date.now()+400; authEnCours=false; }
}
function deverrouiller(){ verrouille=false; cacher(false); repriseJeu(); Maj.auRetour(); }
function absence(actif){
  if(authEnCours||Date.now()<ignore) return;
  if(!actif){ if(!absentDepuis) absentDepuis=Date.now(); Brouillon.ecrire(); pauseJeu(); if(!verrouille){ voile.replaceChildren(ic('lock',48)); cacher(true) } }
  else{ const duree=absentDepuis?Date.now()-absentDepuis:0; absentDepuis=0;
    if(verrouille||duree>=delaiVerrou()&&duree>0) verrouiller(); else{ cacher(false); repriseJeu(); Maj.auRetour() } }
}
function retourAndroid(){
  if(verrouille) return plug('App').minimizeApp().catch(()=>{});
  if(FEUILLE) return FEUILLE.fermer(false);
  if(RETOUR) return RETOUR();
  if(DATA&&!nav.hidden&&!nav.firstChild.hasAttribute('aria-current')) return ecranAccueil();
  plug('App').minimizeApp().catch(()=>{});
}
if(NATIF){
  try{ plug('App').addListener('appStateChange',e=>absence(!!e.isActive)); plug('App').addListener('backButton',retourAndroid); }catch{}
}
