'use strict';
/* Trombi — mises à jour. APK : le paquet web est téléchargé depuis GitHub, son empreinte SHA-256 est contrôlée,
   puis il remplace l'interface sans réinstaller l'APK (plugin LiveUpdate). Web : service worker. */
const DEPOT='ChrisSorbadere/trombi', VERSION_URL='https://raw.githubusercontent.com/'+DEPOT+'/main/version.json';
const Maj=(()=>{
  const LU=()=>plug('LiveUpdate'), ESSAI='trombi.maj.essai';
  const HEURE=3600000; let derniere=0, enCours=false, touche=false, pret=null, apk=null, premier=true;
  const essai={lire(){try{return localStorage.getItem(ESSAI)}catch{return null}},noter(v){try{v?localStorage.setItem(ESSAI,v):localStorage.removeItem(ESSAI)}catch{}}};
  ['pointerdown','keydown','wheel'].forEach(t=>addEventListener(t,()=>{if(!verrouille)touche=true},{capture:true,passive:true}));
  const plusRecente=(a,b)=>{const x=String(a).split('.').map(Number),y=String(b).split('.').map(Number);for(let i=0;i<3;i++)if((x[i]||0)!==(y[i]||0))return(x[i]||0)>(y[i]||0);return false};
  async function lireJSON(u){const r=await fetch(u,{cache:'no-store'});if(!r.ok)throw new Error('GitHub ne répond pas ('+r.status+')');return r.json()}
  async function chercher(){
    const p=await lireJSON(NATIF?VERSION_URL+'?t='+Date.now():'./version.json?t='+Date.now()), v=String(p.version);
    if(!/^\d+\.\d+\.\d+$/.test(v)) throw new Error('version publiée illisible');
    if(!NATIF) return plusRecente(v,VERSION)?{type:'web',version:v}:{type:'aucune'};
    const build=+(await plug('App').getInfo()).build||0;
    if(build<(+p.natif||0)){
      const a=await lireJSON('https://api.github.com/repos/'+DEPOT+'/releases/latest'), f=(a.assets||[]).find(x=>/\.apk$/i.test(x.name));
      if(!f) throw new Error('fichier d\'installation introuvable'); return{type:'apk',version:v,url:'https://github.com/'+DEPOT+'/releases/latest'};
    }
    if(!plusRecente(v,VERSION)) return{type:'aucune'};
    if(!/^[0-9a-f]{64}$/.test(p.sha256)) throw new Error('empreinte du paquet absente');
    return{type:'paquet',version:v,sha256:p.sha256,url:'https://github.com/'+DEPOT+'/releases/download/web-v'+v+'/trombi-web-'+v+'.zip'};
  }
  async function preparer(r){
    if(pret===r.version) return;
    try{await LU().downloadBundle({url:r.url,bundleId:r.version,checksum:r.sha256})}catch(x){if(!/exist/i.test(String(x&&x.message)))throw x}
    await LU().setNextBundle({bundleId:r.version}); pret=r.version;
  }
  async function redemarrer(v){
    await Brouillon.ecrire(); essai.noter(v);
    try{ if(!verrouille) sessionStorage.setItem(FLAG_MAJ,String(Date.now())) }catch{} // évite de redemander l'empreinte aussitôt
    LU().reload();
  }
  async function rechargerWeb(){
    const reg=navigator.serviceWorker&&await navigator.serviceWorker.getRegistration(); if(!reg) return location.reload();
    let fait=false; const go=()=>{if(!fait){fait=true;location.reload()}};
    navigator.serviceWorker.addEventListener('controllerchange',go); try{await reg.update()}catch{} setTimeout(go,reg.installing?30000:3000);
  }
  function bandeau(txt,lib,fn){ masquer(); racine.append(el('button',{id:'majbar',class:'majbar',onclick:fn},ic('refresh-cw',20),el('span',{text:txt}),el('b',{text:lib}))); document.body.classList.add('avecmaj'); }
  function masquer(){ document.getElementById('majbar')?.remove(); document.body.classList.remove('avecmaj'); }
  async function installerApk(){
    if(await demander({titre:'Nouvelle version à installer',corps:['Cette version change la partie Android de Trombi : il faut installer un fichier, par-dessus l\'appli.','Exporte d\'abord une sauvegarde avec photos, et ne désinstalle pas Trombi : cela effacerait tes données.'],ok:'Ouvrir la page de téléchargement'})) location.href=apk.url;
  }
  const libre=()=>!touche&&!FEUILLE&&!verrouille&&!partie;
  async function auto(force){
    if(enCours||!navigator.onLine||(!force&&Date.now()-derniere<HEURE)) return 'ignoree';
    enCours=true; derniere=Date.now();
    try{
      const r=await chercher(); if(r.type==='aucune'){masquer();return'aucune'}
      if(r.type==='apk'){apk=r;bandeau('Version '+r.version+' disponible','Installer',installerApk);return'bandeau'}
      if(r.type==='paquet'){ if(essai.lire()===r.version) return 'refusee'; await preparer(r); } // déjà essayée sans démarrer : seulement par le bouton
      const go=()=>r.type==='web'?rechargerWeb():redemarrer(r.version);
      if(libre()){ toast('Mise à jour vers la version '+r.version+'…'); await new Promise(o=>setTimeout(o,900)); if(libre()){go();return'appliquee'} }
      bandeau('Version '+r.version+' prête','Redémarrer',go); return'bandeau';
    }catch{return'erreur'}finally{enCours=false}
  }
  async function manuel(b){
    if(!navigator.onLine) return toast('Pas de connexion : réessaie en ligne');
    const lib=b.querySelector('span'), t=lib.textContent; b.disabled=true; lib.textContent='Recherche…';
    try{ const r=await chercher();
      if(r.type==='aucune'){masquer();toast('Tu as la dernière version ('+VERSION+')')}
      else if(r.type==='apk'){apk=r;installerApk()}
      else{ if(r.type==='paquet'){lib.textContent='Téléchargement…';await preparer(r)} toast('Redémarrage…'); setTimeout(()=>r.type==='web'?rechargerWeb():redemarrer(r.version),500) }
    }catch(x){toast('Mise à jour impossible : '+(x&&x.message||x),{duree:6000})}
    b.disabled=false; lib.textContent=t;
  }
  return{auto,manuel,chercher,
    auRetour(){ touche=false; const f=premier; premier=false; setTimeout(()=>auto(f),1500) },
    pretes(){ if(essai.lire()===VERSION) essai.noter(null); if(NATIF) LU().ready().catch(()=>{}) }};
})();
addEventListener('online',()=>Maj.auto());
if(!NATIF) document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')Maj.auRetour()});
const blocMaj=()=>el('div',{class:'stack'},action('refresh-cw','Rechercher une mise à jour',ev=>Maj.manuel(ev.currentTarget),'ghost'),
  el('p',{class:'small muted centre',text:'Trombi v'+VERSION}));
