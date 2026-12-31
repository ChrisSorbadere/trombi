'use strict';
/* Trombi — jeux */
/* ---------- jeux ---------- */
let partie=null;
/* pendant une absence ou derrière le verrou, le défi est en pause */
function pauseJeu(){const p=partie;if(p?.fin&&!p.pause)p.pause=Date.now()}
function repriseJeu(){const p=partie;if(p?.pause){p.fin+=Date.now()-p.pause;p.pause=0}}
function lancer(mode,liste){
  if(partie?.timer)clearInterval(partie.timer);
  const base=pool(true);
  if(mode==='classe'&&classes().length<2) return toast('Il faut au moins deux classes');
  if(base.length<4) return toast('Pas assez d\'élèves avec photo dans la sélection');
  const N=mode==='chrono'?999:10;
  const cibles=liste&&liste.length?shuffle(liste).slice(0,N):tirer(base,Math.min(N,base.length));
  partie={mode,base,cibles,i:0,score:0,rates:[],fin:mode==='chrono'?Date.now()+60000:0,verrou:false};
  if(mode==='chrono'){partie.timer=setInterval(()=>{if(!partie||partie.pause)return;const t=Math.max(0,Math.ceil((partie.fin-Date.now())/1000));const e=document.getElementById('tps');if(e)e.textContent=t+' s';if(t<=0)terminer()},250)}
  question();
}
function quitter(){if(partie?.timer)clearInterval(partie.timer);partie=null;ecranAccueil()}

function question(de){
  const p=partie; if(!p||(de&&de.jeu&&de.jeu!==p)) return;
  if(p.mode!=='chrono'&&p.i>=p.cibles.length) return terminer();
  if(p.mode==='chrono'&&p.i>=p.cibles.length) p.cibles.push(...tirer(p.base,Math.min(20,p.base.length)));
  const e=p.cibles[p.i]; p.verrou=false;
  const sousmode=p.mode==='chrono'?(Math.random()<.7?'qcm':'photo'):p.mode;
  const titres={qcm:'Qui est-ce ?',saisie:'Écris le prénom',photo:'Trouve la photo',classe:'Quelle classe ?'};
  const prog=p.mode==='chrono'
    ?[el('span',{class:'num points'},ic('check',18),p.score),el('div',{class:'bar'},el('i',{style:'width:100%'})),el('span',{class:'timer num',id:'tps',text:Math.ceil((p.fin-Date.now())/1000)+' s'})]
    :[el('span',{class:'num small',text:(p.i+1)+'/'+p.cibles.length}),el('div',{class:'bar'},el('i',{style:'width:'+(p.i/p.cibles.length*100)+'%'})),el('span',{class:'num points'},ic('check',18),p.score)];
  const fb=el('div',{class:'feedback',role:'status','aria-live':'polite'});
  const zone=el('div');
  montrer(p.mode==='chrono'?'Défi 60 secondes':titres[sousmode],{retour:quitter,reg:true,nom:'jeu'+p.i},el('div',{class:'qhead'},prog),zone,fb);

  const suite=(ok,msg)=>{
    p.verrou=true; noter(e,ok);
    if(ok)p.score++; else p.rates.push(e);
    fb.className='feedback '+(ok?'ok':'ko'); fb.replaceChildren(ic(ok?'check':'x',22),el('span',{text:msg}));
    p.i++;
    if(p.mode!=='chrono') fb.append(' ',el('button',{class:'fbtn',onclick:()=>{clearTimeout(p.suite);ecranFiche(e,()=>{if(partie===p)question();else ecranAccueil()})},text:'Fiche'}));
    if(ok||p.mode==='chrono') p.suite=setTimeout(()=>question({jeu:p}),ok?(p.mode==='chrono'?850:1300):1400);
    else zone.append(el('button',{class:'btn block',onclick:question},'Suivant',ic('arrow-right',20)));
    if(!ok&&p.mode!=='chrono') setTimeout(()=>zone.querySelector('.btn.block')?.focus(),50);
  };

  if(sousmode==='qcm'||sousmode==='classe'){
    zone.append(el('img',{class:'photo',src:e.photo,alt:'Photo de l\'élève à reconnaître'}));
    let opts;
    if(sousmode==='qcm'){
      opts=shuffle([e,...leurres(e,3,p.base)]).map(o=>({p:pre(o),lab:o.nom,sub:SEL.length>1?o.cls:'',ok:o.id===e.id}));
    }else{
      opts=classes().map(c=>({lab:c,ok:c===e.cls,cc:c}));
    }
    zone.append(el('div',{class:'prompt',text:sousmode==='qcm'?'Comment s\'appelle cet élève ?':'Dans quelle classe est cet élève ?'}));
    const box_=el('div',{class:sousmode==='classe'?'choices parcls':'choices'});
    const bts=opts.map((o,k)=>{const b=el('button',{class:'choice',onclick:()=>{
      if(p.verrou)return; bts.forEach((x,k)=>{x.disabled=true;if(opts[k].ok)x.classList.add('ok')});
      if(!o.ok)b.classList.add('ko');
      suite(o.ok,o.ok?'Bravo ! '+(sousmode==='classe'?nomComplet(e)+', '+e.cls:''):'C\'est '+nomComplet(e)+' ('+e.cls+')');}},
      o.cc?null:el('span',{class:'marge','aria-hidden':'true',text:'abcd'[k]}),el('span',{class:'lab'},o.p?[el('b',{text:o.p}),' ']:null,o.lab),o.sub?el('span',{class:'tag',text:o.sub}):null);return b});
    box_.append(...bts); zone.append(box_);
  }
  else if(sousmode==='photo'){
    const opts=shuffle([e,...leurres(e,3,p.base)]);
    zone.append(el('div',{class:'big-name',text:nomComplet(e)}),el('div',{class:'prompt muted',style:'margin-top:0',text:SEL.length>1?e.cls:'Touche sa photo'}));
    const g=el('div',{class:'pgrid'});
    const bts=opts.map(o=>{const b=el('button',{class:'pchoice','aria-label':'Choix de photo',onclick:()=>{
      if(p.verrou)return; bts.forEach((x,k)=>{x.disabled=true;if(opts[k].id===e.id)x.classList.add('ok')});
      const ok=o.id===e.id; if(!ok)b.classList.add('ko');
      suite(ok,ok?'Bravo !':'Raté : tu as touché '+nomComplet(o));}},el('img',{src:o.photo,alt:''}));return b});
    g.append(...bts); zone.append(g);
  }
  else if(sousmode==='saisie'){
    const inp=el('input',{type:'text',autocomplete:'off',autocapitalize:'words',spellcheck:'false','aria-label':'Prénom de l\'élève',placeholder:'Prénom…'});
    const verif=()=>{
      if(p.verrou)return; const v=norm(inp.value); if(!v) return;
      const full=norm(e.prenom), first=full.split(' ')[0], us=e.usage?norm(e.usage):'';
      const exact=v===full||v===first||(us&&v===us);
      const proche=!exact&&(lev(v,first)<=1&&first.length>3||lev(v,full)<=1&&full.length>3||us&&lev(v,us)<=1&&us.length>3);
      inp.disabled=true;
      if(exact) suite(true,'Bravo ! '+nomComplet(e));
      else if(proche) suite(true,'Presque ! Ça s\'écrit '+nomComplet(e));
      else suite(false,'C\'est '+nomComplet(e)+' ('+e.cls+')');
    };
    const form=el('form',{class:'typing',onsubmit:ev=>{ev.preventDefault();verif()}},inp,el('button',{class:'btn',type:'submit',text:'OK'}));
    zone.append(el('img',{class:'photo',src:e.photo,alt:'Photo de l\'élève à reconnaître'}),
      el('div',{class:'prompt',text:'Quel est son prénom ?'}),form,
      el('button',{class:'lien gris centre',type:'button',onclick:()=>{if(!p.verrou){inp.disabled=true;suite(false,'C\'est '+nomComplet(e)+' ('+e.cls+')')}},text:'Je ne sais pas'}));
    setTimeout(()=>inp.isConnected&&inp.focus({preventScroll:true}),60);
  }
}

function terminer(){
  const p=partie; if(!p) return; if(p.timer)clearInterval(p.timer);
  let record='';
  if(p.mode==='chrono'){
    const k=SEL.slice().sort().join('+'),best=lsGet(LS_BEST,{});
    if(p.score>(best[k]||0)){best[k]=p.score;lsSet(LS_BEST,best);record='Nouveau record !'}
  }
  const total=p.mode==='chrono'?p.i:p.cibles.length;
  const rates=[...new Map(p.rates.map(e=>[e.id,e])).values()];
  const mode=p.mode; partie=null;
  const afficher=()=>montrer('Résultat',{retour:ecranAccueil},el('div',{class:'stack'},
    el('p',{class:'score num',text:mode==='chrono'?p.score:p.score+' / '+total}),
    el('p',{class:'centre muted',text:mode==='chrono'?'bonne'+s_(p.score)+' réponse'+s_(p.score)+' en 60 secondes':p.score===total?'Sans faute !':p.score>=total*.7?'Bien joué.':'Ça viendra, on recommence ?'}),
    record?el('p',{class:'centre fort',text:record}):null,
    rates.length?[el('h2',{class:'inter',text:'À revoir'}),el('div',{class:'grille'},rates.map(e=>cellule(e,afficher)))]:null,
    rates.length&&mode!=='chrono'?action('rotate-ccw','Rejouer les erreurs',()=>lancer(mode,rates)):null,
    action('gamepad-2','Nouvelle partie',()=>lancer(mode),rates.length&&mode!=='chrono'?'ghost':''),
    action('arrow-left','Retour aux jeux',ecranAccueil,'ghost')));
  afficher();
}
