'use strict';
/* Trombi — données : stockage, import, fusion, copie de sécurité, sauvegarde chiffrée */

/* ---------- stockage IndexedDB ---------- */
const DB={
  open(){return this._o||(this._o=new Promise((res,rej)=>{const r=indexedDB.open('trombi',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');
    r.onsuccess=()=>{r.result.onclose=()=>{this._o=null};res(r.result)};r.onerror=()=>{this._o=null;rej(r.error)}}))},
  async get(k){const db=await this.open();return new Promise((res,rej)=>{const r=db.transaction('kv').objectStore('kv').get(k);r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})},
  /* mémoire pleine : c'est onabort qui se déclenche, pas onerror */
  async ecrire(fn){const db=await this.open();return new Promise((res,rej)=>{const t=db.transaction('kv','readwrite');t.oncomplete=()=>res();t.onabort=t.onerror=()=>rej(t.error||new Error('écriture interrompue'));fn(t.objectStore('kv'))})},
  set(k,v){return this.ecrire(s=>s.put(v,k))},
  del(k){return this.ecrire(s=>s.delete(k))},
  async cles(){const db=await this.open();return new Promise((res,rej)=>{const r=db.transaction('kv').objectStore('kv').getAllKeys();r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
};

/* ---------- état ---------- */
let DATA=null;         // {annee, classes:{cls:[{prenom,nom,photo,…}]}}
let ELEVES=[];         // liste à plat avec id et cls
let PROG=lsGet(LS_PROG,{}); // id -> {b:boîte 0..5, v:vus, ok:réussites}
let SEL=lsGet(LS_SEL,null);
const RE_CLS=/^[\w°\- ]{1,12}$/;
const photoOk=p=>typeof p==='string'&&/^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/=]+$/.test(p)?p:null;
const uidDe=(c,s)=>c+'|'+s.nom+'|'+s.prenom;

function valider(j){
  if(!j||typeof j!=='object'||j.type!=='trombi-eleves'||!j.classes||typeof j.classes!=='object') throw new Error('Ce fichier n\'est pas un fichier d\'élèves Trombi.');
  const classes={}, vus=new Set(); let n=0;
  for(const[c,arr] of Object.entries(j.classes)){
    if(!RE_CLS.test(c)||!Array.isArray(arr)) throw new Error('Classe invalide : '+c);
    classes[c]=arr.map(s=>{
      if(!s||typeof s.prenom!=='string'||typeof s.nom!=='string') throw new Error('Élève invalide dans '+c);
      const usage=typeof s.usage==='string'&&s.usage.trim()?s.usage.trim().slice(0,60):undefined;
      const a=Array.isArray(s.a)?s.a.filter(k=>CRIT.some(x=>x[0]===k)):undefined;
      const e={prenom:s.prenom.slice(0,60),nom:s.nom.slice(0,80),photo:photoOk(s.photo),g:(s.g==='f'||s.g==='m')?s.g:null,usage,a};
      const u0=typeof s.uid==='string'?s.uid.slice(0,200):uidDe(c,e); let u=u0; for(let i=2;vus.has(u);i++) u=u0+'#'+i;
      vus.add(u); e.uid=u; n++; return e;
    });
  }
  if(!n) throw new Error('Ce fichier ne contient aucun élève : rien n\'a été changé.');
  return{annee:String(j.annee||'').slice(0,20),classes};
}
const triClasses=(a,b)=>(parseInt(b)||0)-(parseInt(a)||0)||a.localeCompare(b,'fr',{numeric:true}); // 6A 6B 5B 4A
function charger(d){
  DATA=d;ELEVES=[];
  const cls=Object.keys(d.classes).filter(c=>d.classes[c].length).sort(triClasses);
  const vus=new Set();
  for(const c of cls) for(const s of d.classes[c]){
    const u0=s.uid||uidDe(c,s); s.uid=u0; for(let i=2;vus.has(s.uid);i++) s.uid=u0+'#'+i; vus.add(s.uid);
    s.cls=c; s.id=s.uid; ELEVES.push(s); }
  if(!SEL||!SEL.length||SEL.some(c=>!cls.includes(c))) SEL=cls.slice();
}
const classes=()=>DATA?[...new Set(ELEVES.map(e=>e.cls))]:[];
const pool=(photoOnly=true)=>ELEVES.filter(e=>SEL.includes(e.cls)&&(!photoOnly||e.photo));
const box=id=>(PROG[id]?.b)||0;
const maitrise=list=>list.length?list.filter(e=>box(e.id)>=3).length/list.length:0;

function noter(e,ok){
  const p=PROG[e.id]||{b:0,v:0,ok:0};
  p.v++; if(ok){p.ok++;p.b=Math.min(5,p.b+1)} else p.b=0;
  PROG[e.id]=p; lsSet(LS_PROG,PROG);
}
/* tirage pondéré : les élèves mal connus reviennent plus souvent */
function tirer(list,n){
  const w=e=>[10,6,3,1.5,.7,.35][box(e.id)]*(PROG[e.id]?1:1.4);
  const out=[],rest=list.slice();
  while(out.length<n&&rest.length){
    const tot=rest.reduce((s,e)=>s+w(e),0);let r=Math.random()*tot,i=0;
    for(;i<rest.length-1;i++){r-=w(rest[i]);if(r<=0)break}
    out.push(rest.splice(i,1)[0]);
  }
  return out;
}
/* distracteurs : même sexe, de préférence même classe et prénoms proches */
function leurres(cible,n,base){
  const pc=norm(pre(cible));
  let c=base.filter(e=>e.id!==cible.id&&norm(pre(e))!==pc);
  if(cible.g){const meme=c.filter(e=>e.g===cible.g); if(meme.length>=n) c=meme;}
  const score=e=>(e.cls===cible.cls?3:0)+(norm(pre(e))[0]===pc[0]?1.2:0)+(norm(pre(e)).length===pc.length?.4:0)+Math.random()*2.2;
  return c.map(e=>[score(e),e]).sort((a,b)=>b[0]-a[0]).slice(0,n).map(x=>x[1]);
}
/* ---------- écriture : « enregistré » seulement si c'est vraiment écrit ---------- */
async function sauver(){
  if(!NATIF) return true;
  try{await DB.set('data',DATA);return true}catch{return false}
}
const ECHEC='Non enregistré : la mémoire du téléphone refuse l\'écriture. Libère de la place puis réessaie.';
/* applique fn aux élèves donnés, enregistre, et remet tout comme avant si l'écriture échoue */
async function modifier(liste,fn){
  const champs=['prenom','nom','usage','g','notes','obs','a'];
  const avant=liste.map(e=>champs.map(k=>e[k]===undefined?undefined:structuredClone(e[k])));
  fn();
  if(await sauver()){ const s=lsGet(LS_SAUV,{}); lsSet(LS_SAUV,{...s,n:(s.n||0)+1}); return true; }
  liste.forEach((e,i)=>champs.forEach((k,j)=>{e[k]=avant[i][j]}));
  toast(ECHEC,{duree:6000}); return false;
}

/* ---------- brouillons des notes ---------- */
let BROUILLONS={};
const Brouillon={
  t:null,
  lire:k=>BROUILLONS[k]||'',
  noter(k,t){ if(t.trim()) BROUILLONS[k]=t; else delete BROUILLONS[k]; clearTimeout(this.t); this.t=setTimeout(()=>this.ecrire(),400); },
  ecrire(){ clearTimeout(this.t); this.t=null; if(NATIF) return DB.set('brouillons',BROUILLONS).catch(()=>{}); }
};

/* ---------- copie de sécurité interne ---------- */
const JOURS_COPIE=30;
let COPIE=null;      // copie écrite sur le téléphone (avant import ou restauration)
let COPIE_MEM=null;  // après un effacement : en mémoire seulement, disparaît à la fermeture
const instantane=motif=>({quand:Date.now(),motif,data:structuredClone(DATA),prog:structuredClone(PROG),best:lsGet(LS_BEST,{})});
async function copier(motif){
  if(!DATA) return true;
  const c=instantane(motif);
  try{ if(NATIF) await DB.set('copie',c); COPIE=c; COPIE_MEM=null; return true }catch{ return false }
}
async function revenir(c){
  if(NATIF) await DB.set('data',c.data);
  charger(c.data); PROG=c.prog; lsSet(LS_PROG,PROG); lsSet(LS_BEST,c.best); lsSet(LS_SEL,SEL);
  COPIE=COPIE_MEM=null; if(NATIF) await DB.del('copie').catch(()=>{});
}

/* ---------- import du fichier d'élèves : comparer avant de remplacer ---------- */
const cleNom=e=>norm(e.nom)+'|'+norm(e.prenom);
const cleUid=u=>{const p=u.replace(/#\d+$/,'').split('|');return norm(p[1]||'')+'|'+norm(p[2]||'')};
/* associe chaque élève reçu à un élève présent : même identifiant, sinon même nom si aucun doute possible */
function associer(recus){
  const libres=new Map(ELEVES.map(e=>[e.uid,e])), paires=new Map(), reste=[];
  for(const s of recus){ const o=libres.get(s.uid); if(o){paires.set(s,o);libres.delete(s.uid)} else reste.push(s); }
  const nb={}; reste.forEach(s=>{const k=cleNom(s);nb[k]=(nb[k]||0)+1});
  for(const s of reste){
    const k=cleNom(s), c=[...libres.values()].filter(e=>cleNom(e)===k||cleUid(e.uid)===k);
    if(c.length===1&&nb[k]===1){paires.set(s,c[0]);libres.delete(c[0].uid)}
  }
  return{paires,absents:[...libres.values()]};
}
const nbTextes=e=>(e.notes?.length||0)+(e.obs?.length||0);
function analyserEleves(d){
  const recus=Object.entries(d.classes).flatMap(([c,l])=>l.map(s=>{s.cls=c;return s}));
  const{paires,absents}=associer(recus);
  return{d,recus,paires,absents,nouveaux:recus.filter(s=>!paires.has(s)),deplaces:recus.filter(s=>paires.has(s)&&paires.get(s).cls!==s.cls)};
}
async function appliquerEleves(p,garderAbsents){
  if(!await copier('l\'import du fichier d\'élèves')) throw new Error('Import annulé : pas assez de place pour la copie de sécurité.');
  const prog={...PROG};
  for(const[s,o] of p.paires){
    Object.assign(s,{notes:o.notes,obs:o.obs,a:o.a||s.a,usage:o.usage||s.usage,g:o.g||s.g,prenom:o.prenom,nom:o.nom,photo:s.photo||o.photo});
    if(s.uid!==o.uid&&prog[o.uid]){prog[s.uid]=prog[o.uid];delete prog[o.uid]}
  }
  const d={annee:p.d.annee||DATA?.annee||'',classes:p.d.classes};
  for(const o of p.absents){ if(garderAbsents)(d.classes[o.cls]=d.classes[o.cls]||[]).push({...o}); else delete prog[o.uid]; }
  try{ if(NATIF) await DB.set('data',d) }catch{ throw new Error('Import annulé : la mémoire du téléphone est pleine. Rien n\'a été changé.') }
  PROG=prog; lsSet(LS_PROG,PROG); charger(d); lsSet(LS_SEL,SEL);
}

/* ---------- import du tableau d'adaptation (CSV) ---------- */
function lireCSV(t){
  t=t.replace(/^﻿/,'');
  const sep=(t.split('\n')[0].match(/;/g)||[]).length>(t.split('\n')[0].match(/,/g)||[]).length?';':',';
  const rows=[];let row=[],cell='',q=false;
  for(let i=0;i<t.length;i++){const ch=t[i];
    if(q){if(ch==='"'){if(t[i+1]==='"'){cell+='"';i++}else q=false}else cell+=ch}
    else if(ch==='"')q=true; else if(ch===sep){row.push(cell);cell=''} else if(ch==='\n'||ch==='\r'){if(ch==='\r'&&t[i+1]==='\n')i++;row.push(cell);rows.push(row);row=[];cell=''} else cell+=ch}
  if(cell||row.length){row.push(cell);rows.push(row)}
  return rows;
}
function analyserAmen(texte){
  const rows=lireCSV(texte), cols={}; let ok=false;
  const cleDe=h=>{const n=norm(h);if(!n)return null;const c=CRIT.find(([,l,alias])=>alias.some(a=>n===a)||norm(l)===n);return c?c[0]:null};
  let cls=null; const res=new Map(), inconnus=[], vues=new Set();
  for(const r of rows){
    if(!ok){const m=r.map(cleDe);if(m.filter(Boolean).length>=3){m.forEach((k,i)=>{if(k)cols[i]=k});ok=true}continue}
    const c0=(r[0]||'').toUpperCase().replace(/[°º\s]/g,''); if(/^[3-6][A-Z]$/.test(c0)){cls=c0;vues.add(cls)}
    const nom=(r[1]||'').trim(); if(!nom||!cls) continue;
    const a=Object.entries(cols).filter(([i])=>/\S/.test(r[i]||'')).map(([,k])=>k);
    const e=trouver(cls,nom); if(!e){inconnus.push(cls+' · '+nom);continue}
    res.set(e,a);
  }
  if(!ok) throw new Error('Tableau non reconnu : la ligne des critères (Plus temps, Arial 14…) est introuvable.');
  if(!res.size&&!inconnus.length) throw new Error('Aucun élève trouvé dans ce tableau : rien n\'a été changé.');
  return{res,inconnus,classes:[...vues],absents:ELEVES.filter(e=>vues.has(e.cls)&&e.a?.length&&!res.has(e))};
}
async function appliquerAmen(p,garderAbsents){
  if(!await copier('l\'import des aménagements')) throw new Error('Import annulé : pas assez de place pour la copie de sécurité.');
  const l=[...p.res.keys(),...(garderAbsents?[]:p.absents)];
  return modifier(l,()=>{ if(!garderAbsents) p.absents.forEach(e=>{e.a=[]}); for(const[e,a] of p.res) e.a=a; });
}
function trouver(cls,nomTab){
  const t=nomTab.split(/\s+/), p=norm(t.filter(x=>x!==x.toUpperCase()).join(' ')), n=norm(t.filter(x=>x===x.toUpperCase()).join(' '));
  const cand=ELEVES.filter(e=>e.cls===cls&&(norm(e.prenom).startsWith(p)||norm(pre(e)).startsWith(p)||norm(e.prenom).split(' ').includes(p)));
  const exact=cand.filter(e=>norm(e.nom).startsWith(n)); if(exact.length===1) return exact[0];
  const proche=cand.filter(e=>lev(norm(e.nom).split(' ')[0],n.split(' ')[0])<=1); if(proche.length===1) return proche[0];
  return cand.length===1&&!n?cand[0]:null;
}

/* ---------- sauvegarde chiffrée ---------- */
const ITER=600000;
/* par morceaux : tout d'un coup, une grosse sauvegarde fait planter l'appli */
function b64(buf){const u=new Uint8Array(buf);let s='';for(let i=0;i<u.length;i+=32768)s+=String.fromCharCode.apply(null,u.subarray(i,i+32768));return btoa(s)}
function unb64(t){const s=atob(t),u=new Uint8Array(s.length);for(let i=0;i<s.length;i++)u[i]=s.charCodeAt(i);return u}
async function cle(mdp,sel,iter){
  const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(mdp),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',salt:sel,iterations:iter,hash:'SHA-256'},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function chiffrer(obj,mdp){
  const sel=crypto.getRandomValues(new Uint8Array(16)), iv=crypto.getRandomValues(new Uint8Array(12));
  const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv},await cle(mdp,sel,ITER),new TextEncoder().encode(JSON.stringify(obj)));
  return{type:'trombi-sauvegarde',v:2,algo:'AES-256-GCM/PBKDF2-SHA256',iter:ITER,sel:b64(sel),iv:b64(iv),data:b64(ct)};
}
async function dechiffrer(f,mdp){
  const iter=Math.min(Math.max(+f.iter||310000,100000),2000000);
  const pt=await crypto.subtle.decrypt({name:'AES-GCM',iv:unb64(f.iv)},await cle(mdp,unb64(f.sel),iter),unb64(f.data));
  return JSON.parse(new TextDecoder().decode(pt));
}
function defautMdp(m){
  if(m.length<10) return 'Mot de passe trop court : 10 caractères au moins, par exemple trois mots.';
  if(/^\d+$/.test(m)) return 'Des chiffres seuls se devinent trop vite : ajoute des mots.';
  if(new Set(m.toLowerCase()).size<6||/^(.{1,4})\1+$/.test(m)||/azerty|qwerty|motdepasse|password/i.test(m)) return 'Mot de passe trop facile à deviner : essaie trois mots sans rapport.';
  return '';
}
const contenuSauvegarde=photos=>({date:new Date().toISOString(),version:VERSION,annee:DATA.annee,prog:PROG,best:lsGet(LS_BEST,{}),
  eleves:ELEVES.map(e=>({uid:e.uid,cls:e.cls,prenom:e.prenom,nom:e.nom,usage:e.usage,g:e.g,notes:e.notes||[],obs:e.obs||[],a:e.a||[],...(photos&&e.photo?{photo:e.photo}:{})}))});

const txtEntree=x=>x&&typeof x.t==='string'&&typeof x.d==='string'?{id:String(x.id||uidN()).slice(0,40),d:x.d.slice(0,10),m:typeof x.m==='string'?x.m.slice(0,10):undefined,t:x.t.slice(0,4000)}:null;
const entrees=l=>(Array.isArray(l)?l:[]).map(txtEntree).filter(Boolean);
/* réunit deux listes ; à identifiant égal, la version modifiée le plus récemment gagne */
function reunir(ici,la){
  const m=new Map(ici.map(x=>[x.id,x])); let plus=0;
  for(const x of la){const y=m.get(x.id); if(!y){m.set(x.id,x);plus++} else if((x.m||x.d)>(y.m||y.d)) m.set(x.id,x)}
  return{l:[...m.values()],plus};
}
function lireContenu(c){
  if(!c||!Array.isArray(c.eleves)) throw new Error('Contenu de sauvegarde invalide.');
  const l=c.eleves.filter(x=>x&&typeof x.prenom==='string'&&typeof x.nom==='string'&&typeof x.cls==='string'&&RE_CLS.test(x.cls)).map(x=>({
    uid:typeof x.uid==='string'?x.uid.slice(0,200):uidDe(x.cls,x),cls:x.cls,prenom:x.prenom.slice(0,60),nom:x.nom.slice(0,80),
    usage:typeof x.usage==='string'&&x.usage?x.usage.slice(0,60):undefined,g:x.g==='f'||x.g==='m'?x.g:null,photo:photoOk(x.photo),
    notes:entrees(x.notes),obs:entrees(x.obs),a:(Array.isArray(x.a)?x.a:[]).filter(k=>CRIT.some(q=>q[0]===k))}));
  if(!l.length) throw new Error('Cette sauvegarde ne contient aucun élève.');
  const nat=v=>Number.isFinite(+v)?Math.max(0,Math.floor(+v)):0, prog={}, best={};
  if(c.prog&&typeof c.prog==='object') for(const[k,p] of Object.entries(c.prog)) if(p&&typeof p==='object') prog[k]={b:Math.min(5,nat(p.b)),v:nat(p.v),ok:nat(p.ok)};
  if(c.best&&typeof c.best==='object') for(const[k,v] of Object.entries(c.best)) best[k]=nat(v);
  return{date:typeof c.date==='string'?c.date:'',annee:String(c.annee||'').slice(0,20),eleves:l,prog,best,avecProg:!!c.prog};
}
/* prépare le résultat sans rien toucher : mode « reunir » (rien n'est perdu) ou « remplacer » */
function preparerRestauration(c,mode){
  const {paires,absents}=associer(c.eleves), classes={}, prog={...PROG}, r={maj:0,ajout:0,recup:0,perdu:0};
  const ajouter=e=>(classes[e.cls]=classes[e.cls]||[]).push(e);
  for(const x of c.eleves){
    const o=paires.get(x);
    if(!o){r.ajout++;r.recup+=nbTextes(x);ajouter({...x});if(c.prog[x.uid])prog[x.uid]=c.prog[x.uid];continue}
    r.maj++; const e={...o}, n=reunir(o.notes||[],x.notes), b=reunir(o.obs||[],x.obs);
    r.recup+=n.plus+b.plus; e.photo=o.photo||x.photo;
    if(mode==='reunir'){ e.notes=n.l; e.obs=b.l; if(!e.a?.length) e.a=x.a; e.usage=o.usage||x.usage; e.g=o.g||x.g; }
    else{
      const ids=new Set([...x.notes,...x.obs].map(q=>q.id)); r.perdu+=[...(o.notes||[]),...(o.obs||[])].filter(q=>!ids.has(q.id)).length;
      Object.assign(e,{prenom:x.prenom,nom:x.nom,usage:x.usage,g:x.g,notes:x.notes,obs:x.obs,a:x.a});
    }
    const p=c.prog[x.uid], q=prog[o.uid]; if(p&&(mode==='remplacer'||!q||p.v>q.v)) prog[o.uid]=p;
    ajouter(e);
  }
  absents.forEach(o=>ajouter({...o}));
  const best={...lsGet(LS_BEST,{})}; for(const[k,v] of Object.entries(c.best)) best[k]=mode==='remplacer'?v:Math.max(v,best[k]||0);
  return{...r,data:{annee:DATA?.annee||c.annee,classes},prog,best};
}
async function appliquerRestauration(p){
  if(!await copier('la restauration')) throw new Error('Restauration annulée : pas assez de place pour la copie de sécurité.');
  try{ if(NATIF) await DB.set('data',p.data) }catch{ throw new Error('Restauration annulée : la mémoire du téléphone est pleine. Rien n\'a été changé.') }
  PROG=p.prog; lsSet(LS_PROG,PROG); lsSet(LS_BEST,p.best); charger(p.data); lsSet(LS_SEL,SEL);
}
/* les fichiers chiffrés provisoires sont effacés du cache après une heure (le temps que Drive ou le mail les lise) */
async function nettoyerCache(tout){
  if(!NATIF) return 0;
  const FS=plug('Filesystem'); let reste=0;
  try{ const r=await FS.readdir({path:'',directory:'CACHE'});
    for(const f of r.files||[]) if(/^trombi-sauvegarde-.*\.json$/.test(f.name)){
      if(tout||!(Date.now()-f.mtime<3600000)) await FS.deleteFile({path:f.name,directory:'CACHE'}).catch(()=>{reste++}); }
  }catch{}
  return reste;
}

/* ---------- démonstration (version web) : élèves inventés, dessinés sur place ---------- */
function demoDonnees(){
  const F=['Alba','Inès','Chloé','Lucía','Manon','Zoé','Carla','Nora'], M=['Hugo','Mateo','Léo','Pablo','Adrien','Nico','Lucas','Diego'];
  const N=['FICTIF','INVENTÉ','EXEMPLE','MODÈLE','DÉMO','IMAGINAIRE','PROTOTYPE','ESSAI','SPÉCIMEN','FACTICE','MAQUETTE','CROQUIS'];
  const c=document.createElement('canvas'); c.width=137;c.height=175; const x=c.getContext('2d'); const classes={};
  const T=['#f0c9a5','#d9a273','#8d5a3b','#f7dcc4'],H=['#2b1d14','#6b4226','#c98b3c','#111'],B=['#cfe3f2','#f2e2cf','#d9ead3','#e6dcf0'],V=['#2f6690','#b23a48','#3a7d44','#f2a541','#5b4b8a'];
  const rond=(cx,cy,rx,ry,f)=>{x.fillStyle=f;x.beginPath();x.ellipse(cx,cy,rx,ry,0,0,7);x.fill()};
  ['6A','6B','5C'].forEach((k,q)=>{classes[k]=Array.from({length:8},(_,i)=>{
    const g=i%2?'m':'f', z=i+q*3; x.fillStyle=B[z%4];x.fillRect(0,0,137,175);
    if(g==='f') {x.fillStyle=H[(z+q)%4];x.fillRect(36,60,65,60)}
    rond(68,178,48,52,V[z%5]);x.fillStyle=T[(z*3+q)%4];x.fillRect(57,98,23,36);rond(68,62,33,35,H[(z+q)%4]);rond(68,74,26,34,T[(z*3+q)%4]);
    return{prenom:(g==='f'?F:M)[(i+q*3)%8],nom:N[(i*5+q*4)%12],g,photo:c.toDataURL('image/png')};})});
  return valider({type:'trombi-eleves',annee:'démonstration',classes});
}
