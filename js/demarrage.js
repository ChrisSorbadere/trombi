'use strict';
/* Trombi — choix d'un fichier et démarrage */
document.getElementById('file').addEventListener('change',async ev=>{
  const f=ev.target.files[0]; ev.target.value=''; if(!f||!NATIF) return;
  try{
    if(f.size>60e6) throw new Error('Fichier trop volumineux.');
    const texte=await f.text();
    if(/\.csv$/i.test(f.name)||!/^\s*[{\[]/.test(texte)){
      if(!DATA) throw new Error('Importe d\'abord le fichier d\'élèves.');
      return ecranBilanAmen(analyserAmen(texte));
    }
    let j; try{j=JSON.parse(texte)}catch{throw new Error('Fichier illisible ou incomplet.')}
    if(j&&j.type==='trombi-sauvegarde') return ecranRestaurer(j);
    ecranBilanEleves(analyserEleves(valider(j)));
  }catch(x){ DATA?toast(x.message,{duree:6000}):ecranImport(x.message) }
});
(async()=>{
  if(!NATIF){
    charger(demoDonnees()); ecranAccueil(); Maj.auRetour();
    if('serviceWorker' in navigator) navigator.serviceWorker.register('./sw.js').catch(()=>{});
    try{ if((await DB.cles()).includes('data')){RESTES=true;ecranAccueil()} }catch{}
    return;
  }
  let suite=false; try{ suite=Date.now()-(+sessionStorage.getItem(FLAG_MAJ)||0)<20000; sessionStorage.removeItem(FLAG_MAJ) }catch{}
  if(suite) deverrouiller(); else verrouiller();
  try{
    const [d,c,b]=[await DB.get('data'),await DB.get('copie'),await DB.get('brouillons')];
    if(b) BROUILLONS=b;
    if(c){ if(Date.now()-c.quand>JOURS_COPIE*864e5) DB.del('copie').catch(()=>{}); else COPIE=c }
    if(d){charger(d);ecranAccueil()} else ecranImport();
  }catch(x){ ecranPanne(x) }
  Maj.pretes();
  nettoyerCache(false);
})();
