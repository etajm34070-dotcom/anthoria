
// ══════════════════════════════════════════════════════
// MAISON ANTHORIA — JavaScript unique et propre
// URL Google Apps Script
// ══════════════════════════════════════════════════════
var SCRIPT_URL     = 'https://script.google.com/macros/s/AKfycbw0ADTOzvfx5-1hvf9YJl1ePGGmZ64VseA4710eVt9anoTKgjwVhxkHRs6cj5hVx182aQ/exec';
var ANT_SUB_KEY    = 'anthoria_subscriber_v1';
var ANT_STATS_KEY  = 'anthoria_stats_v1';
var BASE_MANUSCRITS = 30;

// ────────────────────────────────────────
// UTILITAIRES
// ────────────────────────────────────────
function aEscape(s){ return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'); }
function aLoadSubscriber(){ try{var r=localStorage.getItem(ANT_SUB_KEY);return r?JSON.parse(r):null;}catch(e){return null;} }
function aSaveSubscriber(s){ try{localStorage.setItem(ANT_SUB_KEY,JSON.stringify(s));}catch(e){} }
function aLoadStats(){ try{var r=localStorage.getItem(ANT_STATS_KEY);return r?JSON.parse(r):{manuscrits:0};}catch(e){return{manuscrits:0};} }
function aSaveStats(s){ try{localStorage.setItem(ANT_STATS_KEY,JSON.stringify(s));}catch(e){} }

// ────────────────────────────────────────
// STATS HERO
// ────────────────────────────────────────
function aUpdateManuscritsCount(){
  var s=aLoadStats();
  var el=document.getElementById('statManuscrits');
  if(el) el.textContent=BASE_MANUSCRITS+(s.manuscrits||0);
}
function aUpdateSatisfaction(){
  var list=antTemoignagesCache||[];
  var el=document.getElementById('statSatisfaction');
  if(!el)return;
  if(!list.length){el.textContent='97%';return;}
  var tot=0;
  list.forEach(function(c){tot+=parseInt(c.note)||5;});
  var pct=Math.round((tot/list.length/5)*100);
  var comb=Math.round((97*BASE_MANUSCRITS+pct*list.length)/(BASE_MANUSCRITS+list.length));
  el.textContent=comb+'%';
}

// ────────────────────────────────────────
// BANDEAU TOP + NAV
// ────────────────────────────────────────
function aRenderTopBanner(){
  var sub=aLoadSubscriber();
  var f=document.getElementById('antTopBannerForm');
  var c=document.getElementById('antTopBannerConf');
  if(!f||!c)return;
  if(sub){f.style.display='none';c.style.display='flex';var n=document.getElementById('antTopName');if(n)n.textContent=sub.prenom;}
  else{f.style.display='flex';c.style.display='none';}
}
function aTopSubscribe(){
  var p=document.getElementById('tbPrenom')?document.getElementById('tbPrenom').value.trim():'';
  var e=document.getElementById('tbEmail')?document.getElementById('tbEmail').value.trim():'';
  if(!p||!e||e.indexOf('@')===-1){alert('Merci d\'entrer votre prénom et un email valide.');return;}
  aSaveSubscriber({prenom:p,nom:'',email:e});
  aRenderTopBanner();aRenderSubscriber();
  aEnvoyerAbonnement({prenom:p,nom:'',email:e,source:'Bandeau top'});
}
function aTopUnsub(){try{localStorage.removeItem(ANT_SUB_KEY);}catch(e){}aRenderTopBanner();aRenderSubscriber();}
function antNavToggle(){
  var l=document.getElementById('antNavLinks');
  var b=document.getElementById('antNavBurger');
  if(l)l.classList.toggle('ant-nav-open');
  if(b)b.innerHTML=l&&l.classList.contains('ant-nav-open')?'&#x2715;':'&#9776;';
}
function antNavClose(){
  var l=document.getElementById('antNavLinks');
  var b=document.getElementById('antNavBurger');
  if(l)l.classList.remove('ant-nav-open');
  if(b)b.innerHTML='&#9776;';
}
// Scroll spy
window.addEventListener('scroll',function(){
  var secs=[
    ['ant-services','a[href="#ant-services"]'],['ant-livres','a[href="#ant-livres"]'],
    ['ant-tarifs','a[href="#ant-tarifs"]'],['ant-calc','a[href="#ant-calc"]'],
    ['ant-compar','a[href="#ant-compar"]'],['ant-faq','a[href="#ant-faq"]'],
    ['ant-comments','a[href="#ant-comments"]'],['ant-contact','a[href="#ant-contact"]']
  ];
  var sc=window.scrollY;var active=null;
  secs.forEach(function(s){var el=document.getElementById(s[0]);if(el&&el.getBoundingClientRect().top+sc-80<=sc)active=s[1];});
  document.querySelectorAll('.ant-nav-links a').forEach(function(a){a.classList.remove('ant-nav-active');});
  if(active){var el=document.querySelector(active);if(el)el.classList.add('ant-nav-active');}
},{passive:true});

// ────────────────────────────────────────
// CALCULATEUR DE PRIX
// ────────────────────────────────────────
var aForfait='essentiel';
var aOpts={};
var aForfaitPrix={essentiel:490,auteur:890,prestige:1590};
var aForfaitNom={essentiel:'Forfait Essentiel',auteur:'Forfait Auteur',prestige:'Forfait Prestige'};
var aInclus={auteur:['librairies','site','booktok','correction'],prestige:['librairies','site','booktok','correction']};
var aOptPrix={librairies:0,site:300,booktok:220,correction:180,traduction:0};

function aEstInclus(o){return aInclus[aForfait]&&aInclus[aForfait].indexOf(o)!==-1;}
function aSelForfait(nom,el){
  aForfait=nom;
  ['aOptEss','aOptAut','aOptPre'].forEach(function(id){var e=document.getElementById(id);if(e)e.classList.remove('ant-csel');});
  if(el)el.classList.add('ant-csel');
  aRefreshOptLabels();aUpdateCalc();
}
function aRefreshOptLabels(){
  var opts=['librairies','site','booktok','correction'];
  var cbMap={librairies:'aCbLib',site:'aCbSite',booktok:'aCbBtk',correction:'aCbCorr'};
  var elMap={librairies:'aOptLib',site:'aOptSite',booktok:'aOptBtk',correction:'aOptCorr'};
  var pMap={librairies:'aLibPrix',site:'aSitePrix',booktok:'aBtkPrix',correction:'aCorrPrix'};
  var lInc={librairies:'✦ Inclus (7,90€/mois sur commissions)',site:'✦ Inclus dans ce forfait',booktok:'✦ Inclus dans ce forfait',correction:'✦ Inclus dans ce forfait'};
  var lEss={librairies:'+ 7,90€/mois',site:'+ 300€',booktok:'+ 220€',correction:'+ 180€'};
  opts.forEach(function(o){
    var cb=document.getElementById(cbMap[o]);var el=document.getElementById(elMap[o]);var pl=document.getElementById(pMap[o]);
    var inc=aEstInclus(o);
    if(cb){cb.disabled=inc;if(inc){cb.checked=false;delete aOpts[o];}}
    if(el){if(inc)el.classList.add('ant-oblig');else el.classList.remove('ant-oblig');}
    if(pl)pl.textContent=inc?lInc[o]:lEss[o];
  });
}
function aToggle(nom,dummy,el){
  if(aEstInclus(nom))return;
  var cbMap={librairies:'aCbLib',site:'aCbSite',booktok:'aCbBtk',correction:'aCbCorr',traduction:'aCbTrad'};
  var cb=document.getElementById(cbMap[nom]);if(!cb)return;
  if(cb.checked){aOpts[nom]=aOptPrix[nom];if(el)el.classList.add('ant-csel');}
  else{delete aOpts[nom];if(el)el.classList.remove('ant-csel');}
  if(nom==='traduction')aRecalcTrad();
  aUpdateCalc();
}
function aRecalcTrad(){
  var mots=parseInt(document.getElementById('aNbMots')?document.getElementById('aNbMots').value:0)||0;
  var p=Math.round(mots*0.12);if(aOpts['traduction']!==undefined)aOpts['traduction']=p;
  var el=document.getElementById('aTradPrix');if(el)el.textContent=mots>0?'+ '+p.toLocaleString('fr-FR')+' €':'+ sur devis';
}
function aSyncSlider(val){
  var inp=document.getElementById('aNbMots');if(inp)inp.value=val;
  var sl=document.getElementById('aSlider');if(sl){var pct=((val-sl.min)/(sl.max-sl.min))*100;sl.style.setProperty('--pct',pct+'%');}
  aUpdateCalc();
}
function aUpdateCalc(){
  var mots=parseInt(document.getElementById('aNbMots')?document.getElementById('aNbMots').value:0)||0;
  var alerte=document.getElementById('aAlerte');var btn=document.getElementById('aSendBtn');
  var sl=document.getElementById('aSlider');
  if(sl&&mots>=10000&&mots<=300000){sl.value=mots;var pct=((mots-sl.min)/(sl.max-sl.min))*100;sl.style.setProperty('--pct',pct+'%');}
  if(mots>0&&mots<50000){if(alerte)alerte.classList.add('ant-vis');if(btn){btn.style.opacity='.35';btn.style.pointerEvents='none';}}
  else{if(alerte)alerte.classList.remove('ant-vis');if(btn){btn.style.opacity='';btn.style.pointerEvents='';}}
  aRecalcTrad();
  var total=aForfaitPrix[aForfait];var details=[aForfaitNom[aForfait]];
  var inclus=aInclus[aForfait]||[];var inclNoms={librairies:'5000+ Librairies ✦',site:'Site dédié ✦',booktok:'Booktokeurs & Presse ✦',correction:'Correction ✦'};
  if(inclus.length)details.push(inclus.map(function(k){return inclNoms[k];}).join(', ')+' inclus');
  var optNoms={librairies:'5000+ Librairies',site:'Site dédié',booktok:'Booktokeurs & Presse',correction:'Correction',traduction:'Traduction EN'};
  Object.keys(aOpts).forEach(function(k){var v=aOpts[k];if(!aEstInclus(k)&&v>0){total+=v;details.push(optNoms[k]+' (+'+v.toLocaleString('fr-FR')+' €)');}});
  details.push('🎤 Lives offerts');
  var tEl=document.getElementById('aTotal');var dEl=document.getElementById('aDetail');
  if(tEl)tEl.innerHTML='<span>€</span> '+total.toLocaleString('fr-FR');
  if(dEl)dEl.textContent=details.join(' · ');
}
function aSwitchPrix(btn,prefix,mode){
  var tabs=btn.parentElement.querySelectorAll('.ant-ptab');tabs.forEach(function(t){t.classList.remove('ant-ptab-active');});btn.classList.add('ant-ptab-active');
  var blocs=btn.parentElement.nextElementSibling.querySelectorAll('.ant-prix-bloc');blocs.forEach(function(b){b.classList.remove('ant-pb-active');});
  var target=document.getElementById(prefix+'-'+mode);if(target)target.classList.add('ant-pb-active');
}
function aSendDevis(e){
  e.preventDefault();
  var mots=parseInt(document.getElementById('aNbMots')?document.getElementById('aNbMots').value:0)||0;
  if(mots>0&&mots<50000)return;
  var titre=document.getElementById('aDevisTitre')?document.getElementById('aDevisTitre').value.trim():'';
  var email=document.getElementById('aDevisEmail')?document.getElementById('aDevisEmail').value.trim():'';
  var tEl=document.getElementById('aTotal');var dEl=document.getElementById('aDetail');
  var total=tEl?tEl.textContent.replace('€','').trim():'';var detail=dEl?dEl.textContent:'';
  var cbMap2={librairies:'aCbLib',site:'aCbSite',booktok:'aCbBtk',correction:'aCbCorr',traduction:'aCbTrad'};
  var nomMap={librairies:'5000+ Librairies',site:'Site dédié au livre',booktok:'Booktokeurs & Presse locale',correction:'Correction professionnelle',traduction:'Traduction FR → EN'};
  var inclus=aInclus[aForfait]||[];var opts=[];
  inclus.forEach(function(k){opts.push(nomMap[k]+' (inclus ✦)');});
  Object.keys(cbMap2).forEach(function(k){if(inclus.indexOf(k)===-1){var cb=document.getElementById(cbMap2[k]);if(cb&&cb.checked)opts.push(nomMap[k]);}});
  opts.push('Invitation lives (offert ✦)');
  var sujet=encodeURIComponent('Demande de devis — '+aForfaitNom[aForfait]+(titre?' — '+titre:'')+(mots>0?' — '+mots.toLocaleString('fr-FR')+' mots':''));
  var corps=encodeURIComponent('Bonjour Maison Anthoria,\n\nJe souhaite recevoir un devis.\n\nTitre : '+(titre||'Non renseigné')+'\nNb de mots : '+(mots>0?mots.toLocaleString('fr-FR'):'non précisé')+'\nMon email : '+(email||'Non renseigné')+'\n\nForfait : '+aForfaitNom[aForfait]+'\nOptions :\n  — '+opts.join('\n  — ')+'\n\nEstimation : '+total+' €\n('+detail+')\n\nJe joins mon manuscrit en pièce jointe.\n\nCordialement,');
  // Enregistrer dans Sheets
  aEnvoyerVersSheets('manuscrit',{prenom:'—',nom:'—',email:email||'—',titre:titre,forfait:aForfaitNom[aForfait],mots:String(mots)});
  // Incrémenter compteur
  var s=aLoadStats();s.manuscrits=(s.manuscrits||0)+1;aSaveStats(s);aUpdateManuscritsCount();
  window.location.href='mailto:maisonanthoriaresponsableedito@gmail.com?subject='+sujet+'&body='+corps;
}

// ────────────────────────────────────────
// SIMULATEUR KDP vs ANTHORIA
// ────────────────────────────────────────
function aSimPrixAuto(pages){return Math.round(pages*0.0358*10)/10;}
function aSim(){
  var pages=parseInt(document.getElementById('simPages')?document.getElementById('simPages').value:500)||500;
  var ex=parseInt(document.getElementById('simEx')?document.getElementById('simEx').value:100)||100;
  var prix=aSimPrixAuto(pages);
  var pEl=document.getElementById('simPrixAffiche');if(pEl)pEl.textContent=prix.toFixed(2).replace('.',',')+' €';
  var fabKdp=6.79,tauxKdp=7.71/17.90;
  var gainKdpEx=parseFloat((prix-fabKdp-(prix*tauxKdp)).toFixed(2));
  var gainKdpTot=parseFloat((gainKdpEx*ex).toFixed(2));
  var fabAnt=6.79,commAnt=3.61;
  var gainAntEx=parseFloat((prix-fabAnt-commAnt).toFixed(2));
  var gainAntTot=parseFloat((gainAntEx*ex).toFixed(2));
  var fmt=function(v,sep){var s=Math.abs(v).toFixed(2).replace('.',',');return(sep&&v>=0?'+':v<0?'−':'')+s+' €';};
  var kdpT=document.getElementById('simKdpTotal');var kdpS=document.getElementById('simKdpSous');
  var antT=document.getElementById('simAntTotal');var antS=document.getElementById('simAntSous');
  if(kdpT){kdpT.textContent=fmt(gainKdpTot,true);kdpT.style.color=gainKdpTot>=0?'#c8a040':'#c0392b';}
  if(kdpS)kdpS.textContent='par exemplaire : '+fmt(gainKdpEx,false);
  if(antT){antT.textContent=fmt(gainAntTot,true);antT.style.color='#b8862a';}
  if(antS)antS.textContent='par exemplaire : '+fmt(gainAntEx,false);
}

// ────────────────────────────────────────
// FAQ
// ────────────────────────────────────────
document.addEventListener('click',function(e){
  var q=e.target.closest('.ant-faq-q');
  if(q)q.parentElement.classList.toggle('ant-open');
});

// ────────────────────────────────────────
// GOOGLE APPS SCRIPT — envoi générique
// ────────────────────────────────────────
function aEnvoyerVersSheets(action,data){
  if(!SCRIPT_URL||SCRIPT_URL.indexOf('exec')===-1)return;
  data.action=action;
  try{
    fetch(SCRIPT_URL,{method:'POST',mode:'no-cors',headers:{'Content-Type':'application/json'},body:JSON.stringify(data)}).catch(function(){});
  }catch(e){}
}

// ────────────────────────────────────────
// FORMULAIRE MANUSCRIT COMPLET
// ────────────────────────────────────────
function aEnvoyerFormulaire(){
  var prenom=g('fPrenom');var nom=g('fNom');var email=g('fEmail');
  var titre=g('fTitre');var genre=gv('fGenre');var mots=g('fMots');
  var resume=g('fResume');var forfait=gv('fForfait');
  function g(id){var el=document.getElementById(id);return el?el.value.trim():'';}
  function gv(id){var el=document.getElementById(id);return el?el.value:'';}
  if(!prenom||!nom||!email||!titre||!genre||!resume){alert('Merci de remplir tous les champs obligatoires.');return;}
  if(email.indexOf('@')===-1){alert('Email invalide.');return;}
  // Incrémenter compteur manuscrits
  var s=aLoadStats();s.manuscrits=(s.manuscrits||0)+1;aSaveStats(s);aUpdateManuscritsCount();
  // Envoyer vers Google Sheets
  aEnvoyerVersSheets('manuscrit',{prenom:prenom,nom:nom,email:email,titre:titre,genre:genre,mots:mots,resume:resume,forfait:forfait});
  // Ouvrir email
  var sujet=encodeURIComponent('Demande de publication — '+titre+' ('+genre+') — '+prenom+' '+nom);
  var corps=encodeURIComponent('Bonjour Maison Anthoria,\n\nJe vous contacte pour la publication de mon manuscrit.\n\nAuteur : '+prenom+' '+nom+'\nEmail : '+email+'\nTitre : '+titre+'\nGenre : '+genre+'\nNb mots : '+(mots||'non précisé')+'\nForfait : '+(forfait||'À définir')+'\n\nRésumé :\n'+resume+'\n\nJe joins mon manuscrit en pièce jointe.\n\nCordialement,\n'+prenom+' '+nom);
  window.location.href='mailto:maisonanthoriaresponsableedito@gmail.com?subject='+sujet+'&body='+corps;
}

// ────────────────────────────────────────
// TÉMOIGNAGES — chargement depuis Sheets
// ────────────────────────────────────────
var antTemoignagesCache=null;

function aChargerTemoignages() {
  var container = document.getElementById('antCommentsList');
  if(container) container.innerHTML = '<p style="color:#8c6c3a;font-size:.85rem;text-align:center;padding:2rem">Chargement des témoignages...</p>';

  var callbackName = 'antGvizTemo_' + Date.now();
  var script = document.createElement('script');
  var done = false;

  window[callbackName] = function(data) {
    done = true;
    if(script.parentNode) script.remove();
    delete window[callbackName];
    try {
      var rows = data.table.rows || [];
      antTemoignagesCache = [];
      rows.forEach(function(row) {
        if(!row.c || !row.c[5]) return;
        var t = antParserLigneTemo(row.c);
        var _p=row.c[6]&&row.c[6].v!=null?String(row.c[6].v):'Oui';
        if(t.texte&&t.texte.trim()&&_p!=='Non')antTemoignagesCache.push(t);
      });
      antTemoignagesCache.reverse();
    } catch(e) { antTemoignagesCache = []; }
    aRenderComments();
    aUpdateSatisfaction();
  };

  setTimeout(function() {
    if(!done) {
      done = true;
      if(script.parentNode) script.remove();
      delete window[callbackName];
      antTemoignagesCache = [];
      aRenderComments();
    }
  }, 8000);

  script.src = SHEET_TEMOIGNAGES_URL + '&tqx=out:json;responseHandler:' + callbackName + '&_=' + Date.now();
  script.onerror = function() {
    if(!done) { done=true; antTemoignagesCache=[]; aRenderComments(); }
  };
  document.head.appendChild(script);
}

function aRenderComments(){
  var list=antTemoignagesCache||[];
  var container=document.getElementById('antCommentsList');if(!container)return;
  var cpt=document.getElementById('antCommentCount');
  if(list.length===0){
    container.innerHTML='<p style="color:#8c6c3a;font-size:.88rem;font-style:italic;text-align:center;padding:2rem">Soyez le premier à partager votre expérience ✦</p>';
    if(cpt)cpt.textContent='0 témoignage';return;
  }
  if(cpt)cpt.textContent=list.length+' témoignage'+(list.length>1?'s':'');
  container.innerHTML=list.map(function(c){
    var stars='';for(var s=1;s<=5;s++)stars+='<span style="color:'+(s<=(c.note||5)?'#b8862a':'rgba(184,134,42,.22)')+';font-size:.95rem">&#9733;</span>';
    return '<div class="ant-comment-item"><div class="ant-comment-top"><div><span class="ant-comment-nom">'+aEscape(c.prenom)+' '+aEscape((c.nom||'').charAt(0))+'.</span>'+(c.livre?'<span class="ant-comment-livre"> &mdash; &laquo;&nbsp;'+aEscape(c.livre)+'&nbsp;&raquo;</span>':'')+'</div><div style="display:flex;align-items:center;gap:.4rem">'+stars+'<span class="ant-comment-date">'+aEscape(c.date||'')+'</span></div></div><p class="ant-comment-texte">'+aEscape(c.texte||'')+'</p></div>';
  }).join('');
}

function aSetStar(n){
  var v=document.getElementById('cNoteVal');if(v)v.value=n;
  var labels=['','Mauvais','Passable','Bien','Très bien','Excellent ✦'];
  var lbl=document.getElementById('cNoteTexte');if(lbl)lbl.textContent=labels[n]||'';
  for(var i=1;i<=5;i++){var el=document.getElementById('cStar'+i);if(el)el.style.color=i<=n?'#b8862a':'rgba(184,134,42,.25)';}
}

function aSubmitComment(){
  var prenom=document.getElementById('cPrenom')?document.getElementById('cPrenom').value.trim():'';
  var nom=document.getElementById('cNom')?document.getElementById('cNom').value.trim():'';
  var livre=document.getElementById('cLivre')?document.getElementById('cLivre').value.trim():'';
  var texte=document.getElementById('cTexte')?document.getElementById('cTexte').value.trim():'';
  var note=parseInt(document.getElementById('cNoteVal')?document.getElementById('cNoteVal').value:5)||5;
  if(!prenom||!nom||!texte){alert('Merci de remplir prénom, nom et commentaire.');return;}
  if(texte.length<20){alert('Votre commentaire doit faire au moins 20 caractères.');return;}
  // Envoyer vers Google Sheets
  aEnvoyerVersSheets('temoignage',{prenom:prenom,nom:nom,livre:livre,texte:texte,note:note});
  // Ajouter localement immédiatement
  var now=new Date();var date=now.toLocaleDateString('fr-FR',{day:'numeric',month:'long',year:'numeric'});
  if(!antTemoignagesCache)antTemoignagesCache=[];
  antTemoignagesCache.unshift({prenom:prenom,nom:nom,livre:livre,texte:texte,note:note,date:date});
  aRenderComments();aUpdateSatisfaction();
  ['cPrenom','cNom','cLivre','cTexte'].forEach(function(id){var el=document.getElementById(id);if(el)el.value='';});
  aSetStar(5);
  var msg=document.getElementById('antCommentMsg');if(msg){msg.style.display='block';setTimeout(function(){msg.style.display='none';},3500);}
  // Recharger depuis Sheets après 2s pour confirmer
  setTimeout(aChargerTemoignages,2000);
}

// ────────────────────────────────────────
// ABONNEMENT
// ────────────────────────────────────────
function aEnvoyerAbonnement(data){
  aEnvoyerVersSheets('abonnement',data);
}
function aSubscribe(){
  var prenom=document.getElementById('sPrenom')?document.getElementById('sPrenom').value.trim():'';
  var nom=document.getElementById('sNom')?document.getElementById('sNom').value.trim():'';
  var email=document.getElementById('sEmail')?document.getElementById('sEmail').value.trim():'';
  var tel=document.getElementById('sTel')?document.getElementById('sTel').value.trim():'';
  var ville=document.getElementById('sVille')?document.getElementById('sVille').value.trim():'';
  var interet=document.getElementById('sInteret')?document.getElementById('sInteret').value:'';
  var errEl=document.getElementById('antSubErr');var btnEl=document.getElementById('antSubBtn');var spinEl=document.getElementById('antSubSpinner');
  function showErr(m){if(errEl){errEl.textContent=m;errEl.style.display='block';}}
  if(!prenom){showErr("Merci d'entrer votre prénom.");return;}
  if(!nom){showErr("Merci d'entrer votre nom.");return;}
  if(!email||email.indexOf('@')===-1){showErr("Email invalide.");return;}
  if(errEl)errEl.style.display='none';
  var subData={prenom:prenom,nom:nom,email:email,tel:tel,ville:ville,interet:interet};
  aSaveSubscriber(subData);
  if(btnEl){btnEl.disabled=true;btnEl.textContent='Inscription...';}
  if(spinEl)spinEl.style.display='block';
  aEnvoyerAbonnement({prenom:prenom,nom:nom,email:email,telephone:tel,ville:ville,interet:interet,source:'Section abonnement'});
  setTimeout(function(){
    if(btnEl){btnEl.disabled=false;btnEl.textContent="S'inscrire gratuitement ✦";}
    if(spinEl)spinEl.style.display='none';
    aRenderSubscriber();aRenderTopBanner();
  },700);
}
function aUnsubscribe(){
  if(confirm('Êtes-vous sûr de vouloir vous désabonner ?')){
    try{localStorage.removeItem(ANT_SUB_KEY);}catch(e){}
    aRenderSubscriber();aRenderTopBanner();
  }
}
function aRenderSubscriber(){
  var sub=aLoadSubscriber();
  var fw=document.getElementById('antSubForm');var cw=document.getElementById('antSubConf');
  if(!fw||!cw)return;
  if(sub){
    fw.style.display='none';cw.style.display='flex';
    var ne=document.getElementById('antSubName');if(ne)ne.textContent=sub.prenom+(sub.nom?' '+sub.nom:'');
    var ee=document.getElementById('antSubEmail');if(ee)ee.textContent=sub.email;
    var ve=document.getElementById('antSubVille');if(ve)ve.textContent=sub.ville?'📍 '+sub.ville:'';
    var ie=document.getElementById('antSubInteret');if(ie)ie.textContent=sub.interet||'';
  }else{fw.style.display='block';cw.style.display='none';}
}

// ────────────────────────────────────────
// MODAL INSCRIPTION
// ────────────────────────────────────────
function aOuvrirModal(){
  var o=document.getElementById('antModalOverlay');var m=document.getElementById('antModal');
  if(o)o.classList.add('ant-modal-open');if(m)m.classList.add('ant-modal-open');
  document.body.style.overflow='hidden';
  var sub=aLoadSubscriber();
  var fw=document.getElementById('antModalFormWrap');var mc=document.getElementById('antModalConf');
  if(sub){if(fw)fw.style.display='none';if(mc)mc.style.display='block';var en=document.getElementById('antModalNom');if(en)en.textContent=sub.prenom;}
  else{if(fw)fw.style.display='block';if(mc)mc.style.display='none';}
}
function aFermerModal(){
  var o=document.getElementById('antModalOverlay');var m=document.getElementById('antModal');
  if(o)o.classList.remove('ant-modal-open');if(m)m.classList.remove('ant-modal-open');
  document.body.style.overflow='';
}
document.addEventListener('keydown',function(e){if(e.key==='Escape')aFermerModal();});
function aModalSubscribe(){
  var prenom=document.getElementById('mPrenom')?document.getElementById('mPrenom').value.trim():'';
  var nom=document.getElementById('mNom')?document.getElementById('mNom').value.trim():'';
  var email=document.getElementById('mEmail')?document.getElementById('mEmail').value.trim():'';
  var tel=document.getElementById('mTel')?document.getElementById('mTel').value.trim():'';
  var ville=document.getElementById('mVille')?document.getElementById('mVille').value.trim():'';
  var interet=document.getElementById('mInteret')?document.getElementById('mInteret').value:'';
  var errEl=document.getElementById('antModalErr');var btnEl=document.getElementById('antModalBtn');
  function showErr(m){if(errEl){errEl.textContent=m;errEl.style.display='block';}}
  if(!prenom){showErr("Merci d'entrer votre prénom.");return;}
  if(!nom){showErr("Merci d'entrer votre nom.");return;}
  if(!email||email.indexOf('@')===-1){showErr("Email invalide.");return;}
  if(errEl)errEl.style.display='none';
  var subData={prenom:prenom,nom:nom,email:email,tel:tel,ville:ville,interet:interet};
  aSaveSubscriber(subData);
  if(btnEl){btnEl.disabled=true;btnEl.textContent='Inscription...';}
  aEnvoyerAbonnement({prenom:prenom,nom:nom,email:email,telephone:tel,ville:ville,interet:interet,source:'Modal inscription'});
  setTimeout(function(){
    if(btnEl){btnEl.disabled=false;btnEl.textContent="S'inscrire gratuitement ✦";}
    var fw=document.getElementById('antModalFormWrap');var mc=document.getElementById('antModalConf');
    if(fw)fw.style.display='none';if(mc)mc.style.display='block';
    var en=document.getElementById('antModalNom');if(en)en.textContent=prenom;
    aRenderTopBanner();aRenderSubscriber();
  },700);
}

// ────────────────────────────────────────
// LIVRES — chargement depuis Google Sheets
// ────────────────────────────────────────
var antLivresCache=[];
var antFiltreActif='';

// ═══════════════════════════════════════════
// LIVRES — chargés automatiquement depuis Google Sheets
// Ajoutez un livre dans l'onglet "Livres" de votre Sheet
// Il apparaît sur le site sans modifier le code !
// ═══════════════════════════════════════════

var SHEET_LIVRES_URL      = "https://docs.google.com/spreadsheets/d/1yZ7uNxN1R0Blk1BOz6DptGIBJ9c0F0jV39UfWFD4hAo/gviz/tq?sheet=Livres";
var SHEET_TEMOIGNAGES_URL = "https://docs.google.com/spreadsheets/d/1yZ7uNxN1R0Blk1BOz6DptGIBJ9c0F0jV39UfWFD4hAo/gviz/tq?sheet=Temoignages";

// Convertit une ligne Google Sheets (format gviz) en objet livre
function antParserLigneLivre(cols) {
  function val(c){ return c && c.v != null ? String(c.v) : ''; }
  return {
    titre:         val(cols[0]),
    prenom_auteur: val(cols[1]),
    nom_auteur:    val(cols[2]),
    genre:         val(cols[3]),
    resume:        val(cols[4]),
    image_url:     val(cols[5]),
    lien_achat:    val(cols[6]),
    lien_auteur:   val(cols[7]),
    date_parution: val(cols[8]),
    statut:        val(cols[9])
  };
}

function antParserLigneTemo(cols) {
  function val(c){ return c && c.v != null ? String(c.v) : ''; }
  return {
    date:   val(cols[0]),
    prenom: val(cols[1]),
    nom:    val(cols[2]),
    livre:  val(cols[3]),
    note:   parseInt(val(cols[4])) || 5,
    texte:  val(cols[5])
  };
}

// Charge les livres depuis Google Sheets public
function aChargerLivres() {
  var loading = document.getElementById('antLivresLoading');
  if(loading) loading.style.display = 'flex';

  // Injection script tag (contourne CORS, fonctionne toujours)
  var callbackName = 'antGvizLivres_' + Date.now();
  var script = document.createElement('script');
  var done = false;

  window[callbackName] = function(data) {
    done = true;
    if(script.parentNode) script.remove();
    delete window[callbackName];
    try {
      var rows = data.table.rows || [];
      antLivresCache = [];
      rows.forEach(function(row) {
        if(!row.c || !row.c[0]) return;
        var livre = antParserLigneLivre(row.c);
        // Ne garder que les livres Actif (col 10) et avec un titre
        if(livre.titre && livre.statut !== 'Inactif') {
          antLivresCache.push(livre);
        }
      });
    } catch(e) { antLivresCache = []; }
    aAfficherLivres();
  };

  // Timeout 8 secondes
  setTimeout(function() {
    if(!done) {
      done = true;
      if(script.parentNode) script.remove();
      delete window[callbackName];
      antLivresCache = [];
      aAfficherLivres();
    }
  }, 8000);

  fetch(SHEET_LIVRES_URL+'&tqx=out:json&_='+Date.now())
    .then(function(r){return r.text();})
    .then(function(txt){
      done=true;
      var json=txt.replace(/^[\s\S]*?setResponse\(/,'').replace(/\);?\s*$/,'');
      var d=JSON.parse(json);
      antLivresCache=[];
      (d&&d.table&&d.table.rows||[]).forEach(function(row){
        if(!row||!row.c||!row.c[0])return;
        var l=antParserLigneLivre(row.c);
        if(l.titre&&l.statut!=='Inactif')antLivresCache.push(l);
      });
      aAfficherLivres();
    }).catch(function(){done=true;antLivresCache=[];aAfficherLivres();});
}

function aFiltrerLivres(genre,btn){
  antFiltreActif=genre;
  document.querySelectorAll('.ant-filtre').forEach(function(b){b.classList.remove('ant-filtre-active');});
  if(btn)btn.classList.add('ant-filtre-active');
  aAfficherLivres();
}

function aAfficherLivres(){
  var grid=document.getElementById('antLivresGrid');
  var loading=document.getElementById('antLivresLoading');
  var vide=document.getElementById('antLivresVide');
  if(loading)loading.style.display='none';
  var liste=antFiltreActif?antLivresCache.filter(function(l){return(l.genre||'').toLowerCase().indexOf(antFiltreActif.toLowerCase())!==-1;}):antLivresCache;
  if(!grid)return;
  grid.querySelectorAll('.ant-livre-card').forEach(function(c){c.remove();});
  if(liste.length===0){if(vide)vide.style.display='block';return;}
  if(vide)vide.style.display='none';
  liste.forEach(function(livre){
    var card=document.createElement('div');
    card.className='ant-livre-card';
    var imgHtml=(livre.image_url&&livre.image_url.trim()&&livre.image_url.trim()!=='')
      ?'<img src="'+aEscape(livre.image_url)+'" alt="'+aEscape(livre.titre||'')+'" class="ant-livre-couv" loading="lazy" onerror="this.style.display='none';this.nextElementSibling.style.display='flex'">'+'<div class="ant-livre-couv-placeholder" style="display:none">📚</div>'
      :'<div class="ant-livre-couv-placeholder">📚</div>';
    var liens='';
    if(livre.lien_achat&&livre.lien_achat.trim())liens+='<a href="'+aEscape(livre.lien_achat)+'" target="_blank" rel="noopener" class="ant-livre-lien ant-livre-lien-or">Commander</a>';
    if(livre.lien_auteur&&livre.lien_auteur.trim())liens+='<a href="'+aEscape(livre.lien_auteur)+'" target="_blank" rel="noopener" class="ant-livre-lien ant-livre-lien-out">Auteur</a>';
    card.innerHTML=imgHtml+'<div class="ant-livre-body"><div class="ant-livre-genre">'+aEscape(livre.genre||'')+'</div><div class="ant-livre-titre">'+aEscape(livre.titre||'Sans titre')+'</div><div class="ant-livre-auteur">'+aEscape(livre.prenom_auteur||'')+' '+aEscape(livre.nom_auteur||'')+'</div><p class="ant-livre-resume">'+aEscape(livre.resume||'')+'</p>'+(liens?'<div class="ant-livre-footer">'+liens+'</div>':'')+'</div>';
    grid.appendChild(card);
  });
}

// ────────────────────────────────────────
// INIT — tout démarre ici
// ────────────────────────────────────────
aUpdateCalc();
aRefreshOptLabels();
aSim();
aSetStar(5);
aRenderTopBanner();
aRenderSubscriber();
aUpdateManuscritsCount();
aChargerTemoignages();
aChargerLivres();

window['antScroll']=function(id){
  var el=document.getElementById(id);if(!el)return;
  try{
    var rect=el.getBoundingClientRect(),ift=0;
    try{var fs=window.parent.document.querySelectorAll('iframe');
      for(var i=0;i<fs.length;i++){var r=fs[i].getBoundingClientRect();
        if(Math.abs(r.width-window.innerWidth)<100){ift=r.top+window.parent.scrollY;break;}
      }}catch(e){}
    window.parent.scrollTo({top:ift+rect.top+window.scrollY-70,behavior:'smooth'});
  }catch(e){el.scrollIntoView({behavior:'smooth',block:'start'});}
};
window['aSelForfait']=aSelForfait;
window['aToggle']=aToggle;
window['aUpdateCalc']=aUpdateCalc;
window['aSyncSlider']=aSyncSlider;
window['aSwitchPrix']=aSwitchPrix;
window['aSendDevis']=aSendDevis;
window['aSetStar']=aSetStar;
window['aSubmitComment']=aSubmitComment;
window['aSubscribe']=aSubscribe;
window['aUnsubscribe']=aUnsubscribe;
window['aTopSubscribe']=aTopSubscribe;
window['aTopUnsub']=aTopUnsub;
window['aFiltrerLivres']=aFiltrerLivres;
window['aOuvrirModal']=aOuvrirModal;
window['aFermerModal']=aFermerModal;
window['aModalSubscribe']=aModalSubscribe;
window['aEnvoyerFormulaire']=aEnvoyerFormulaire;
window['aSim']=aSim;
window['antNavToggle']=antNavToggle;
window['antNavClose']=antNavClose;
