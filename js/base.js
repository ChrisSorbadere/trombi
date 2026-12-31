'use strict';
/* Trombi — réglages communs, utilitaires, critères d'aménagement */
const VERSION='2.0.0';
const NATIF=!!(window.Capacitor&&window.Capacitor.isNativePlatform&&window.Capacitor.isNativePlatform());
/* accès aux plugins natifs sans bundler : pont Capacitor (nativePromise / nativeCallback) */
const plug=n=>{
  const C=window.Capacitor;
  return new Proxy({},{get:(_,m)=>m==='addListener'
    ?(ev,cb)=>C.nativeCallback(n,'addListener',{eventName:ev},cb)
    :(o={})=>C.nativePromise(n,m,o)});
};
const PROTECTION_DATE='31/12/2026';
/* aménagements : [clé, libellé, libellés possibles dans le tableau de l'établissement] */
const AMEN=[
 ['temps','Plus de temps',['plus temps','temps +','temps']],
 ['arial','Arial 14',['arial 14','arial']],
 ['aere','Écrits aérés',['ecrits aeres','aere']],
 ['exos','Exercices réduits',['reduire exercices','exos -','exos']],
 ['redac','Rédaction réduite',['reduire redaction','redac -','redac']],
 ['rang','1er / 2e rang',['1 2 rang','1er 2e rang','rang']],
 ['centre','Centre de la classe',['centre classe','centre']],
 ['methode','Aide méthodologique',['aide methode']],
 ['voc','Aide au vocabulaire',['aide voc']]];
const VIGI=[
 ['ce','Compréhension écrite',['comprehension ecrite']],
 ['co','Compréhension orale',['comprehension orale']],
 ['cons','Compréhension des consignes',['comprehension consignes']],
 ['mvoc','Manque de vocabulaire',['manque voc']],
 ['lect','Difficulté de lecture',['difficulte lecture']]];
const CRIT=[...AMEN,...VIGI];
const libCrit=k=>(CRIT.find(c=>c[0]===k)||[,k])[1];
const nbA=e=>NATIF?(e.a?.length||0):0;
const LS_PROG='trombi.progress.v1', LS_SEL='trombi.sel.v1', LS_BEST='trombi.best.v1', LS_TRI='trombi.tri.v1', LS_VERROU='trombi.verrou.v1', LS_SAUV='trombi.sauvegarde.v1';
const app=document.getElementById('app'), racine=document.getElementById('racine');

/* ---------- utilitaires ---------- */
function el(tag,attrs,...kids){
  const e=document.createElement(tag);
  if(attrs) for(const[k,v] of Object.entries(attrs)){
    if(v==null||v===false) continue;
    if(k==='class') e.className=v;
    else if(k==='text') e.textContent=String(v).replace(/ ([?!:;%»])/g,'\u00a0$1').replace(/« /g,'«\u00a0'); // pas de signe seul en début de ligne
    else if(k.startsWith('on')) e.addEventListener(k.slice(2),v);
    else if(k==='style') e.style.cssText=v;
    else e.setAttribute(k,v===true?'':v);
  }
  for(const k of kids.flat(Infinity)){ if(k==null||k===false) continue; e.append(k); }
  return e;
}
function ic(nom,t=24){
  const s=document.createElementNS('http://www.w3.org/2000/svg','svg');
  for(const[k,v] of Object.entries({viewBox:'0 0 24 24',width:t,height:t,fill:'none',stroke:'currentColor','stroke-width':2,'stroke-linecap':'round','stroke-linejoin':'round','aria-hidden':'true',class:'ic'})) s.setAttribute(k,v);
  s.innerHTML=ICONES[nom]; return s; // contenu fixe de icones.js, jamais une donnée
}
const shuffle=a=>{a=a.slice();for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const norm=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z ]/g,' ').replace(/\s+/g,' ').trim();
function lev(a,b){const m=a.length,n=b.length;const d=Array.from({length:m+1},(_,i)=>[i]);for(let j=1;j<=n;j++)d[0][j]=j;for(let i=1;i<=m;i++)for(let j=1;j<=n;j++)d[i][j]=Math.min(d[i-1][j]+1,d[i][j-1]+1,d[i-1][j-1]+(a[i-1]===b[j-1]?0:1));return d[m][n]}
const pre=s=>s.usage||s.prenom;
const nomComplet=s=>pre(s)+' '+s.nom;
const cmp=(a,b)=>a.localeCompare(b,'fr',{sensitivity:'base'});
const s_=n=>n>1?'s':'';
const deux=n=>String(n).padStart(2,'0');
/* date du téléphone (toISOString donnerait la date universelle, fausse le soir ou la nuit) */
const jour=(d=new Date())=>d.getFullYear()+'-'+deux(d.getMonth()+1)+'-'+deux(d.getDate());
const MAXMOTS=200;
const mots=t=>(t.trim().match(/\S+/g)||[]).length;
const fdate=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'';
const uidN=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,7);
const heure=t=>{const d=new Date(t);return fdate(jour(d))+' à '+deux(d.getHours())+':'+deux(d.getMinutes())};
/* petits réglages. Version web = démonstration : rien n'est écrit, tout reste en mémoire */
const MEM={};
function lsGet(k,d){ if(!NATIF) return MEM[k]??d; try{return JSON.parse(localStorage.getItem(k))??d}catch{return d} }
function lsSet(k,v){ if(!NATIF){MEM[k]=v;return} try{localStorage.setItem(k,JSON.stringify(v))}catch{} }
function toast(t,{action,fn,duree}={}){
  const e=document.getElementById('toast');
  e.replaceChildren(el('span',{text:t}),action?el('button',{class:'tact',onclick:()=>{e.classList.remove('on');fn()},text:action}):null);
  e.classList.toggle('actif',!!action); e.classList.add('on'); clearTimeout(toast.t);
  toast.t=setTimeout(()=>e.classList.remove('on','actif'),duree||(action?8000:Math.max(2400,t.length*60)));
}
