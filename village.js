/* Dreamlight-moi — communauté indépendante des données privées. */
(async()=>{
'use strict';
const A=window.DreamlightAccount;
const $=id=>document.getElementById(id);
const PROJECT='https://zpmvgqaaypednbwnjkom.supabase.co';
const KEY='sb_publishable_dqS0BBnB_74gCq9gVvFZWg_MDsv5kO3';
const BUCKET='dm-village-photos';
const LABEL={message:'Publication',photo:'Photo',visite:'Visite multijoueur',aide:'Entraide',idee:'Boîte à idées',annonce:'Annonce officielle',sondage:'Sondage'};
const TITLE={home:'Accueil communautaire',profil:'Mon profil communautaire',statsPublic:'Statistiques du village',tout:'Fil du village',photo:'Galerie de photos',visite:'Visites multijoueurs',aide:'Entraide',idee:'Boîte à idées',annonce:'Annonces',membres:'Les membres du village',admin:'Administration',concours:'Concours de décoration',abonnements:'Mes abonnements',badges:'Mes badges',notifications:'Notifications',reglement:'Règlement du village',agenda:'Calendrier du village',sondage:'Sondages du village',statistiques:'Statistiques du village',noticeSettings:'Réglages des notifications'};
const IDEA={proposee:'Proposée',etudiee:'En étude',acceptee:'Acceptée',realisee:'Réalisée',refusee:'Refusée'};
const P='user_id,nickname,avatar,platform,dlc,favorite,bio';
const POST='id,author_id,kind,body,photo_path,visit_code,expires_at,created_at,edited_at,idea_status,author:dm_v_profiles!dm_v_posts_author_id_fkey(nickname,avatar),likes:dm_v_likes(count),comments:dm_v_comments(count)';
const LIMIT=15;
const SPECIAL=['membres','admin','concours','abonnements','badges','notifications','reglement','agenda','sondage','statistiques','noticeSettings','home','profil','statsPublic'];
const BADGES={admin:['👑','Administration','Équipe du village'],first:['✨','Premier partage','Publier dans le village'],photo:['📸','Photographe','Partager une photo'],help:['🤝','Entraide','Répondre à une demande d’aide'],participant:['🎖️','Participation','Terminer un concours avec une participation valide'],winner:['🏆','Champion du village','Gagner un concours avec au moins une voix'],moderator:['🛡️','Modération','Faire partie de l’équipe de modération'],regular:['🌳','Habitant actif','Avoir 5 publications communautaires'],creative:['🎨','Artiste du village','Avoir 3 photos dans la galerie'],helper:['💝','Grand cœur','Répondre à 3 demandes d’aide différentes'],friendly:['💬','Voisin chaleureux','Commenter 5 publications différentes d’autres membres, hors visites'],competitor:['🎗️','Habitué des concours','Terminer 3 concours avec une participation valide']};
let featureReady=false, follows=new Set(), badgesByUser=new Map(), notifOffset=0, notifBusy=false, focusedPost=null, selectedContest=null, serverDelta=0;

let rulesData=null,adminIds=new Set(),contestView='active',historyPage=0;
let moderatorIds=new Set(),moderator=false,pinnedId=null,focusedMember=null,memberTerm='',memberPage=0;
let calendarDate=new Date(),calendarDay=null,eventEditing=null;
const SPACES=[
 {key:'village',icon:'🏘️',title:'La Place du Village',desc:'Publications, réactions et annonces officielles.',tabs:['tout','annonce']},
 {key:'galerie',icon:'📸',title:'La Galerie enchantée',desc:'Les photos et créations des habitants de la vallée.',tabs:['photo']},
 {key:'festivites',icon:'🎉',title:'Les Festivités royales',desc:'Calendrier, événements, concours et visites multijoueurs.',tabs:['agenda','concours','visite']},
 {key:'conseil',icon:'🤝',title:'Le Conseil du Village',desc:'Entraide, idées et sondages pour faire grandir le village.',tabs:['aide','idee','sondage']},
 {key:'habitants',icon:'👥',title:'Les Habitants de la vallée',desc:'Membres, abonnements et activité communautaire.',tabs:['membres','abonnements','statsPublic']},
 {key:'profil',icon:'👤',title:'Mon profil communautaire',desc:'Ton profil, tes badges et tes préférences.',tabs:['profil','badges','notifications','noticeSettings','reglement']},
 {key:'administration',icon:'👑',title:'L’Administration royale',desc:'Gestion des membres, signalements et statistiques.',tabs:['admin','statistiques']}
];
const spaceFor=t=>SPACES.find(g=>g.tabs.includes(t));
const validTab=t=>Object.hasOwn(TITLE,t)?t:'home';
const readRoute=()=>validTab((location.hash||'').slice(1)||'home');
let client,user,member,admin=false,busy=false,tab=readRoute(),offset=0;
function routeTo(t){
 const hash=t==='home'?'':'#'+t;
 if(typeof history!=='undefined'&&location.hash!==hash)history.pushState(null,'','village.html'+hash);
}
function displaySpace(t){
 const g=spaceFor(t),name=g?.key==='administration'&&!admin?'La Modération':g?.title||'La communauté Dreamlight-moi';
 $('spaceTitle').textContent=name;$('spaceIcon').textContent=g?.key==='administration'&&!admin?'🛡️':g?.icon||'🏘️';
 $('spaceDescription').textContent=g?.key==='administration'&&!admin?'Examine les signalements du village.':g?.desc||'Choisis ton espace pour partager, jouer et faire vivre le village.';
 $('communityBack').hidden=t==='home';
 document.title=name+' · Dreamlight-moi';
}
function adminAllowed(){return admin||moderator}
function tabAllowed(t){
 if(t==='admin')return adminAllowed();
 if(t==='statistiques')return admin;
 return true;
}
function homeCards(){
 const root=$('vQuick');root.replaceChildren();
 for(const g of SPACES){
  if(g.key==='administration'&&!adminAllowed())continue;
  const title=g.key==='administration'&&!admin?'La Modération':g.title;
  const desc=g.key==='administration'&&!admin?'Examiner les signalements.':g.desc;
  const b=button('',()=>run(()=>switchTab(g.tabs[0])),'v-space-card');
  b.append(node('span','v-space-icon',g.key==='administration'&&!admin?'🛡️':g.icon));
  const words=node('span','v-space-copy');words.append(node('strong','',title),node('small','',desc));
  b.append(words,node('span','v-space-arrow','›'));root.append(b);
 }
}
function refreshMenu(){
 $('adminMenu').hidden=!adminAllowed();
 $('adminMenu').replaceChildren(node('span','',admin?'👑':'🛡️'),node('span','v-menu-label',admin?'Administration royale':'Modération'));
 for(const a of document.querySelectorAll('#magic-menu nav a')){
  const href=a.getAttribute('href')||'';
  if(!href.startsWith('village.html'))continue;
  const active=tab==='home'?href==='village.html':href==='village.html#'+spaceFor(tab)?.tabs[0];
  if(active)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
 }
}
function syncLayout(){
 const g=spaceFor(tab),home=tab==='home';
 $('composer').hidden=SPECIAL.includes(tab)||(tab==='annonce'&&!admin);
 displaySpace(tab);refreshMenu();
 $('noticeQuick').hidden=!featureReady;
 $('vQuick').hidden=!home;$('vTabs').hidden=home||!g||g.tabs.filter(tabAllowed).length<2;
 $('mePanel').hidden=tab!=='profil';$('feedSection').hidden=home;
 for(const b of $('vTabs').querySelectorAll('button[data-tab]')){
  b.hidden=!g?.tabs.includes(b.dataset.tab)||!tabAllowed(b.dataset.tab)||('v2'in b.dataset&&!featureReady);
  b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
 }
 if(home)homeCards();
}
function moveTo(next){
 tab=tabAllowed(next)?next:'home';routeTo(tab);focusedPost=null;focusedMember=null;eventEditing=null;openComments.clear();tabUI();
}
function resetScroll(){
 if(typeof window.scrollTo==='function')window.scrollTo(0,0);
}

const openComments=new Set();
function node(tag,cls,value){const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=String(value);return e}
function button(label,fn,cls=''){const b=node('button',cls,label);b.type='button';b.addEventListener('click',fn);return b}
function status(s,bad=false){$('status').hidden=!s;$('status').textContent=s;$('status').classList.toggle('account-error',bad)}
function errorText(e){if(e?.code==='23505')return 'Ce pseudo existe déjà ou cette action a déjà été enregistrée.';if(['42P01','42883','PGRST202','PGRST205'].includes(e?.code))return 'La base du village n’est pas encore installée. Préviens l’administrateur.';if(e?.code==='42501')return 'Cette action n’est pas autorisée pour ce compte.';if(e?.code==='P0001'&&e.message)return e.message;return e instanceof Error ? e.message : 'L’opération a échoué. Vérifie ta connexion puis actualise.'}
function ensure(){if(!user||A.mode()!==user.id||A.sessionId()!==user.id||localStorage.getItem('dm-logout-pending-v1')){location.replace('profil.html');throw Error('Le compte a changé.')}return user.id}
function date(x){return new Date(x).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})}
function check(res){ensure();if(res.error)throw res.error;return res.data}
async function run(fn){if(busy)return;busy=true;$('community').setAttribute('aria-busy','true');try{ensure();await fn()}catch(e){status(errorText(e),true)}finally{busy=false;$('community').removeAttribute('aria-busy');if(pendingRoute!==null){const next=pendingRoute;pendingRoute=null;run(()=>switchTab(next))}}}
function empty(message){return node('p','v-empty',message)}
function badge(s){return node('span','v-tag',s)}
function nameWithRole(element,name,id,clickable=false){
 element.replaceChildren();
 if(clickable&&id){const link=button(name,()=>run(()=>openMember(id)),'v-name-link');link.setAttribute('aria-label','Voir le profil de '+name);element.append(link)}else element.textContent=name;
 if(adminIds.has(id)||(id===user?.id&&admin))element.append(node('span','v-admin-badge','👑 Admin'));
 else if(moderatorIds.has(id))element.append(node('span','v-mod-badge','🛡️ Modérateur'));
}
async function openMember(id){focusedPost=null;focusedMember=id;tab='membres';routeTo(tab);openComments.clear();tabUI();resetScroll();await refresh()}
function authorBlock(p,meta='',id=p?.user_id){const h=node('header');h.append(node('span','v-avatar',p?.avatar||'🌟'));const info=node('div'),name=node('strong','');nameWithRole(name,p?.nickname||'Membre du village',id,true);info.append(name,node('small','',meta));h.append(info);return h}
function editedDate(p){return date(p.created_at)+(p.edited_at?' · modifié':'')}
async function readRules(){
 const d=check(await client.rpc('dm_v3_rules'));
 if(!d||!Number.isInteger(d.version)||!Array.isArray(d.rules)||typeof d.accepted!=='boolean')throw Error('Le règlement du village est indisponible. Actualise la page.');
 rulesData=d;return d;
}
function renderRules(root,gate){
 root.replaceChildren(node('h2','',rulesData.title),node('p','v-muted','Version '+rulesData.version+' · Ce règlement concerne uniquement la communauté.'));
 const list=node('ol','v-rules');
 for(const r of rulesData.rules){const li=node('li');li.append(node('strong','',r.title),node('p','',r.body));list.append(li)}root.append(list);
 if(!gate){root.append(badge('✓ Règlement accepté'));return}
 const form=node('form','v-form'),label=node('label','v-check'),checkbox=node('input');checkbox.type='checkbox';checkbox.required=true;label.append(checkbox,node('span','','J’ai lu et j’accepte le règlement du village.'));
 const send=node('button','primary','Accepter et continuer');send.type='submit';form.append(label,send);
 form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{if(!checkbox.checked)throw Error('Coche la case pour accepter le règlement.');check(await client.rpc('dm_v3_accept_rules',{requested_version:rulesData.version}));if(!(await readRules()).accepted)throw Error('L’acceptation n’a pas été enregistrée.');$('rulesGate').hidden=true;await resumeMember()})});
 const back=node('a','v-back','Retour à mon espace personnel');back.href='index.html';root.append(form,back);
}
function showRulesGate(){
 $('noticeQuick').hidden=true;$('adminMenu').hidden=true;$('community').hidden=true;$('profileEditor').hidden=true;$('rulesGate').hidden=false;
 renderRules($('rulesGate'),true);status('Lis et accepte le règlement pour accéder au village.');
}
async function resumeMember(){
 $('rulesGate').hidden=true;
 if(!member){profileForm();status('Choisis ton profil public pour rejoindre le village.');return}
 showMember();await initV2();tabUI();await refresh();
 if(rulesData.accepted&&tab==='home')status('Bienvenue au village, '+member.nickname+' !');else if(rulesData.accepted)status('');
}
function field(name){return $(name).value.trim()}
function profileForm(edit=false){
 $('profileEditor').hidden=false;$('community').hidden=true;$('noticeQuick').hidden=true;$('profileTitle').textContent=edit?'Modifier mon profil communautaire':'Créer mon profil communautaire';
 for(const key of ['nickname','avatar','platform','dlc','favorite','bio'])$(key).value=member?.[key]??(key==='avatar'?'🌟':'');
 $('joinLabel').hidden=edit;$('joinConsent').required=!edit;$('joinConsent').checked=edit;$('cancelProfile').hidden=!edit;
}
function showMember(){
 $('profileEditor').hidden=true;$('community').hidden=false;$('myAvatar').textContent=member.avatar;nameWithRole($('myName'),member.nickname,member.user_id);$('rulesGate').hidden=true;
 $('adminMenu').hidden=!(admin||moderator);$('announceOption').hidden=!admin;$('announceOption').disabled=!admin;
}
$('profileForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
 const changes={user_id:ensure(),nickname:field('nickname'),avatar:field('avatar'),platform:field('platform'),dlc:field('dlc'),favorite:field('favorite'),bio:field('bio')};
 if(changes.nickname.length<2)throw Error('Choisis un pseudo de 2 caractères minimum.');
 if(!member&&!$('joinConsent').checked)throw Error('Confirme ton inscription au village.');
 const {user_id,...allowed}=changes;
 if(member)check(await client.from('dm_v_profiles').update(allowed).eq('user_id',user_id));
 else check(await client.from('dm_v_profiles').insert(changes));
 member=check(await client.from('dm_v_profiles').select(P).eq('user_id',user_id).single());
 showMember();await initV2();tabUI();await refresh();status('Ton profil communautaire est enregistré.');
})});
$('editProfile').onclick=()=>profileForm(true);
$('cancelProfile').onclick=()=>{showMember();syncLayout()};
function kindFields(){
 const k=$('kind').value;$('photoFields').hidden=k!=='photo';$('photo').required=k==='photo';
 $('visitFields').hidden=k!=='visite';$('visitCode').required=k==='visite';
}
$('kind').onchange=kindFields;
function tabUI(){
 $('composer').hidden=SPECIAL.includes(tab)||tab==='abonnements'||(tab==='annonce'&&!admin);
 $('feedTitle').textContent=TITLE[tab];
 syncLayout();
 $('kind').value=tab==='tout'||SPECIAL.includes(tab)?'message':tab;
 kindFields();
}
$('vTabs').addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(!b||busy)return;run(async()=>{await switchTab(b.dataset.tab)})});
$('refresh').onclick=()=>run(refresh);
$('communityBack').addEventListener('click',e=>{e.preventDefault();run(()=>switchTab('home'))});
let pendingRoute=null;
function handleRoute(){
 const next=readRoute();
 if(next===tab&&!focusedPost&&!focusedMember)return;
 if(!member||$('community').hidden){tab=next;return}
 if(busy){pendingRoute=next;return}run(()=>switchTab(next));
}
window.addEventListener('hashchange',handleRoute);window.addEventListener('popstate',handleRoute);
document.addEventListener('click',e=>{
 const a=e.target.closest?.('#magic-menu nav a');if(!a||!member||$('community').hidden||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button>0)return;
 const href=a.getAttribute('href')||'';if(!/^village\.html(?:#[a-zA-Z]+)?$/.test(href))return;
 e.preventDefault();run(()=>switchTab(validTab(href.split('#')[1]||'home')));
});

$('more').onclick=()=>run(()=>tab==='notifications'?loadNotifications(false):loadFeed(false));
async function compress(file){
 if(!file||!['image/jpeg','image/png','image/webp'].includes(file.type)||file.size>20*1024*1024)throw Error('Choisis une image JPG, PNG ou WebP de moins de 20 Mo.');
 const url=URL.createObjectURL(file);
 try{
  const img=new Image();img.src=url;await img.decode();
  if(img.width*img.height>50e6)throw Error('Cette image est trop grande.');
  const c=document.createElement('canvas'),scale=Math.min(1,1200/Math.max(img.width,img.height));c.width=Math.max(1,Math.round(img.width*scale));c.height=Math.max(1,Math.round(img.height*scale));
  const ctx=c.getContext('2d');ctx.fillStyle='#FFFFFF';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
  for(const q of [.82,.68,.5,.32,.2]){const blob=await new Promise(r=>c.toBlob(r,'image/jpeg',q));if(blob&&blob.size<=512000)return blob}
  throw Error('Impossible de compresser cette image. Choisis-en une plus petite.');
 }finally{URL.revokeObjectURL(url)}
}
$('postForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
 const id=ensure(),kind=field('kind'),body=field('postBody');if(!body)throw Error('Écris un message avant de publier.');
 if(!Object.hasOwn(LABEL,kind)||kind==='sondage'||kind==='annonce'&&!admin)throw Error('Type de publication non autorisé.');
 if(kind==='visite'){
  const code=field('visitCode').toUpperCase();
  if(!/^[A-Z0-9]{4,12}$/.test(code))throw Error('Vérifie ton code de visite.');
  check(await client.rpc('dm_v_open_visit',{message:body,code,minutes:Number(field('duration'))}));
 }else{
  let path=null;
  if(kind==='photo'){
   const blob=await compress($('photo').files[0]);ensure();
   path=id+'/'+crypto.randomUUID()+'.jpg';
   check(await client.storage.from(BUCKET).upload(path,blob,{contentType:'image/jpeg',upsert:false}));
  }
  try{check(await client.from('dm_v_posts').insert({author_id:id,kind,body,photo_path:path}))}
  catch(e){if(path&&A.sessionId()===id){try{await client.storage.from(BUCKET).remove([path])}catch{}}throw e}
 }
 $('postBody').value='';$('visitCode').value='';$('photo').value='';if(tab!=='tout'&&tab!==kind){tab=kind;routeTo(tab);tabUI()}await refresh();status('Publication envoyée au village.');
})});
async function signedImage(path,img){
 try{const data=check(await client.storage.from(BUCKET).createSignedUrl(path,300));const url=new URL(data.signedUrl);if(url.origin!==PROJECT)throw Error('Lien non valide');img.src=url.href;img.hidden=false}
 catch{img.replaceWith(node('p','v-muted','Photo indisponible. Actualise pour réessayer.'))}
}
async function report(post,comment=null){
 const reason=prompt('Pourquoi souhaites-tu signaler ce contenu ? (300 caractères maximum)');if(!reason?.trim())return;
 if(reason.trim().length>300)throw Error('Le motif est trop long.');
 check(await client.from('dm_v_reports').insert({reporter_id:ensure(),post_id:post,comment_id:comment,reason:reason.trim()}));
 status('Signalement envoyé à la modération.');
}
async function removePost(p){
 if(!confirm(p.kind==='visite'?'Fermer cette visite ?':'Supprimer cette publication et ses commentaires ?'))return;
 // Retirer d’abord une photo : un échec ne fait pas disparaître le seul lien de nettoyage.
 if(p.photo_path)check(await client.storage.from(BUCKET).remove([p.photo_path]));
 check(await client.from('dm_v_posts').delete().eq('id',p.id));openComments.delete(p.id);await refresh();status('Publication retirée.');
}
function editPanel(record,kind){
 const form=node('form','v-edit-form v-form');form.hidden=true;
 const input=node('textarea');input.value=record.body;input.required=true;input.maxLength=kind==='post'?1200:600;input.rows=4;
 const save=node('button','primary','Enregistrer');save.type='submit';
 const cancel=button('Annuler',()=>{form.hidden=true;input.value=record.body});
 form.append(formField(kind==='post'?'Modifier ma publication':'Modifier mon commentaire',input),save,cancel);
 form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{const body=input.value.trim();if(!body||body.length>input.maxLength)throw Error('Vérifie la longueur du texte.');check(await client.rpc('dm_v3_edit_'+kind,{target:record.id,new_body:body}));await refresh();status(kind==='post'?'Publication modifiée.':'Commentaire modifié.')})});
 return form
}
async function comments(p,section){
 section.replaceChildren(node('p','v-muted','Chargement des commentaires…'));
 const data=check(await client.from('dm_v_comments').select('id,author_id,body,created_at,edited_at,author:dm_v_profiles!dm_v_comments_author_id_fkey(nickname,avatar)').eq('post_id',p.id).order('created_at',{ascending:false}).limit(50));
 section.replaceChildren();
 if(!data.length)section.append(node('p','v-muted','Aucun commentaire pour le moment.'));
 for(const c of data.reverse()){
  const wrap=node('div','v-comment');wrap.append(authorBlock(c.author,editedDate(c),c.author_id),node('p','',c.body));
  const actions=node('div','v-actions');
  if(c.author_id===user.id||admin)actions.append(button('Supprimer',()=>run(async()=>{if(confirm('Supprimer ce commentaire ?')){check(await client.from('dm_v_comments').delete().eq('id',c.id));await refresh()}}),'v-danger'));
  if(c.author_id!==user.id)actions.append(button('Signaler',()=>run(()=>report(p.id,c.id))));
  const editor=c.author_id===user.id?editPanel(c,'comment'):null;
  if(editor)actions.append(button('Modifier',()=>{editor.hidden=!editor.hidden}));
  wrap.append(actions);if(editor)wrap.append(editor);section.append(wrap);
 }
 const form=node('form'),input=node('input');input.placeholder='Écrire un commentaire';input.maxLength=600;input.required=true;input.setAttribute('aria-label','Commentaire');const send=node('button','primary','Envoyer');send.type='submit';form.append(input,send);
 form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{const body=input.value.trim();if(!body)return;check(await client.from('dm_v_comments').insert({post_id:p.id,author_id:ensure(),body}));await refresh();status('Commentaire envoyé.')})});
 section.append(form);
}
function renderPost(p,liked){
 const pinned=p.id===pinnedId,card=node('article','v-post'+(pinned?' v-pinned':''));
 if(pinned)card.append(node('div','v-pin-label','📌 Annonce épinglée'));
 card.append(authorBlock(p.author,editedDate(p),p.author_id),badge(LABEL[p.kind]),node('p','',p.body));
 if(p.kind==='photo'&&p.photo_path){const img=node('img','v-image');img.alt='Photo partagée par un membre';img.loading='lazy';img.hidden=true;card.append(img);signedImage(p.photo_path,img)}
 if(p.kind==='sondage')card.append(pollPanel(p));
 if(p.kind==='visite'){
  const visit=node('div','v-code');visit.dataset.expiry=p.expires_at;
  if(Date.parse(p.expires_at)>Date.now()){visit.append(node('div','', 'Code de visite'),node('strong','',p.visit_code),node('small','','Ferme à '+date(p.expires_at)))}else visit.append(node('span','','Visite terminée'));
  card.append(visit);
 }
 if(p.kind==='idee'){
  card.append(badge(IDEA[p.idea_status]||'Proposée'));
  if(admin){const select=node('select','v-status-select');select.setAttribute('aria-label','Statut de la proposition');for(const [v,t] of Object.entries(IDEA)){const o=node('option','',t);o.value=v;select.append(o)}select.value=p.idea_status;select.onchange=()=>run(async()=>{check(await client.rpc('dm_v_change_idea',{target:p.id,new_status:select.value}));await refresh();status('Statut de l’idée modifié.')});card.append(select)}
 }
 const actions=node('div','v-actions');
 const like=button((p.kind==='idee'?'👍 ':'♥ ')+(p.likes?.[0]?.count??0),()=>run(async()=>{
  if(liked)check(await client.from('dm_v_likes').delete().eq('post_id',p.id).eq('user_id',ensure()));
  else check(await client.from('dm_v_likes').insert({post_id:p.id,user_id:ensure()}));
  await refresh();
 }));
 like.setAttribute('aria-pressed',String(liked));like.setAttribute('aria-label',p.kind==='idee'?'Voter pour cette idée':'Aimer cette publication');
 const section=node('div','v-comments');section.hidden=!openComments.has(p.id);
 const toggle=button('💬 '+(p.comments?.[0]?.count??0),()=>run(async()=>{if(section.hidden){openComments.add(p.id);section.hidden=false;await comments(p,section)}else{openComments.delete(p.id);section.hidden=true}}));
 if(p.kind!=='visite'||Date.parse(p.expires_at)>Date.now()){actions.append(like,toggle);if(!section.hidden)comments(p,section).catch(e=>status(errorText(e),true))}
 if(p.author_id!==user.id)actions.append(button('Signaler',()=>run(()=>report(p.id))));
 if(p.author_id===user.id||admin)actions.append(button(p.kind==='visite'?'Fermer la visite':'Supprimer',()=>run(()=>removePost(p)),'v-danger'));
 if(admin&&p.kind==='annonce')actions.append(button(pinned?'Désépingler':'📌 Épingler',()=>run(async()=>{
  if(!pinned&&pinnedId&& !confirm('Remplacer l’annonce épinglée ? L’ancienne restera publiée.'))return;
  check(await client.rpc('dm_v4_pin_announcement',{target:p.id,enabled:!pinned}));await refresh();status(pinned?'Annonce désépinglée.':'Annonce épinglée en haut du fil.');
 })));
 if(featureReady&&p.author_id!==user.id)actions.append(followButton(p.author_id));
 const editor=p.author_id===user.id&&p.kind!=='sondage'&&(p.kind!=='visite'||Date.parse(p.expires_at)>Date.now())?editPanel(p,'post'):null;
 if(editor)actions.append(button('Modifier',()=>{editor.hidden=!editor.hidden}));
 card.append(actions);if(editor)card.append(editor);card.append(section);return card;
}
async function loadFeed(reset=true){
 if(reset){offset=0;$('feed').replaceChildren(node('p','v-muted','Chargement…'))}
 let query=client.from('dm_v_posts').select(POST).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+LIMIT-1);
 if(tab==='abonnements'){
  if(!follows.size){$('feed').replaceChildren(empty('Tu ne suis encore personne. Découvre les membres du village.'),button('Voir les membres',()=>run(()=>switchTab('membres'))));$('more').hidden=true;return}
  query=query.in('author_id',[...follows]);
 }else if(tab==='tout')query=query.in('kind',['message','annonce']);else query=query.eq('kind',tab);
 const posts=check(await query);
 const showPin=!!pinnedId&&(tab==='tout'||tab==='annonce');
 let pin=null;
 if(reset&&showPin)pin=check(await client.from('dm_v_posts').select(POST).eq('id',pinnedId).maybeSingle());
 if(reset){
  $('feed').replaceChildren();
  if(tab==='sondage')$('feed').append(pollForm());
  if(tab==='abonnements'){
   const people=check(await client.from('dm_v_profiles').select(P).in('user_id',[...follows]).order('nickname').limit(100));
   const summary=node('section','v-post');summary.append(node('h3','','Membres suivis ('+people.length+')'));
   for(const p of people){const row=node('div','v-follow-row');row.append(authorBlock(p,p.platform||''),followButton(p.user_id));summary.append(row)}
   if(!people.length)summary.append(node('p','v-muted','Aucun profil disponible.'));
   $('feed').append(summary,node('h3','v-admin-title','Publications des membres suivis'));
  }
 }
 if(!posts.length&&!pin&&reset)$('feed').append(empty('Aucune publication ici pour le moment. Sois le premier à participer !'));
 const visible=[...(pin?[pin]:[]),...posts.filter(p=>!showPin||p.id!==pinnedId)];
 const liked=visible.length?check(await client.from('dm_v_likes').select('post_id').eq('user_id',ensure()).in('post_id',visible.map(p=>p.id))):[];
 const set=new Set(liked.map(x=>x.post_id));
 for(const p of visible)$('feed').append(renderPost(p,set.has(p.id)));
 offset+=posts.length;$('more').hidden=posts.length<LIMIT;
}
function roleControl(p){
 if(!admin||p.user_id===user.id||adminIds.has(p.user_id))return null;
 const mod=moderatorIds.has(p.user_id);
 return button(mod?'Retirer le rôle de modérateur':'Nommer modérateur',()=>run(async()=>{
  if(!confirm((mod?'Retirer les droits de modération à ':'Nommer modérateur : ')+p.nickname+' ?'))return;
  check(await client.rpc('dm_v4_set_moderator',{target:p.user_id,enabled:!mod}));await refresh();status(mod?'Rôle de modérateur retiré.':'Modérateur nommé.');
 }),mod?'v-danger':'')
}
function renderMember(p,bans=null,detail=false){
 const card=node('article','v-post v-member');card.append(authorBlock(p,p.platform||'Plateforme non renseignée'));
 if(p.dlc)card.append(node('p','','Extensions : '+p.dlc));if(p.favorite)card.append(node('p','','Personnage préféré : '+p.favorite));if(p.bio)card.append(node('p','',p.bio));
 if(p.user_id===user.id)card.append(badge('C’est toi'));
 if(featureReady){const b=memberBadges(p.user_id);if(b.children.length)card.append(b);if(!bans&&p.user_id!==user.id){const actions=node('div','v-actions');actions.append(followButton(p.user_id));card.append(actions)}}
 if(!detail&&!bans)card.append(button('Voir le profil',()=>run(()=>openMember(p.user_id)),'v-profile-button'));
 if(bans||detail){const role=roleControl(p);if(role)card.append(role)}
 if(bans&&p.user_id!==user.id&&!adminIds.has(p.user_id)){const banned=bans.get(p.user_id);if(banned)card.append(node('p','v-muted','Suspendu : '+banned.reason));card.append(button(banned?'Réactiver le membre':'Suspendre le membre',()=>run(async()=>{
  if(banned){if(!confirm('Réactiver ce membre ?'))return;check(await client.from('dm_v_bans').delete().eq('user_id',p.user_id))}
  else{const reason=prompt('Motif de la suspension (200 caractères maximum)');if(!reason?.trim())return;check(await client.from('dm_v_bans').insert({user_id:p.user_id,reason:reason.trim().slice(0,200)}))}
  await refresh();status('Modération enregistrée.');
 }),'v-danger'))}
 return card;
}
async function members(){
 const root=$('feed');root.replaceChildren();
 const form=node('form','v-member-search'),input=node('input');input.type='search';input.maxLength=30;input.value=memberTerm;input.placeholder='Rechercher un pseudo';input.setAttribute('aria-label','Rechercher un pseudo');
 const send=node('button','primary','Rechercher');send.type='submit';form.append(input,send);
 form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{memberTerm=input.value.trim();memberPage=0;await refresh()})});
 if(memberTerm)form.append(button('Effacer',()=>run(async()=>{memberTerm='';memberPage=0;await refresh()})));
 root.append(form);
 const result=check(await client.rpc('dm_v4_find_members',{term:memberTerm,page_offset:memberPage*20}));
 const data=result.slice(0,20);
 if(featureReady&&data.length)await loadBadges(data.map(p=>p.user_id));
 if(!data.length)root.append(empty('Aucun membre trouvé.'));
 for(const p of data)root.append(renderMember(p));
 const paging=node('div','v-actions');if(memberPage>0)paging.append(button('‹ Précédent',()=>run(async()=>{memberPage--;await refresh()})));if(result.length>20)paging.append(button('Suivant ›',()=>run(async()=>{memberPage++;await refresh()})));if(paging.children.length)root.append(paging);
}
async function memberProfile(id){
 const root=$('feed');$('feedTitle').textContent='Profil du membre';root.replaceChildren(button('‹ Retour aux membres',()=>run(async()=>{focusedMember=null;tabUI();await refresh()})));
 const p=check(await client.from('dm_v_profiles').select(P).eq('user_id',id).maybeSingle());
 if(!p){root.append(empty('Ce profil n’est plus disponible.'));return}
 if(featureReady)await loadBadges([id]);
 const profile=renderMember(p,null,true);profile.className+=' v-profile-detail';root.append(profile,node('h3','v-admin-title','Publications récentes'));
 const posts=check(await client.from('dm_v_posts').select(POST).eq('author_id',id).in('kind',['message','photo','aide','idee','annonce','sondage']).order('created_at',{ascending:false}).limit(10));
 if(!posts.length){root.append(empty('Aucune publication récente.'));return}
 const liked=check(await client.from('dm_v_likes').select('post_id').eq('user_id',ensure()).in('post_id',posts.map(p=>p.id)));
 const set=new Set(liked.map(x=>x.post_id));for(const post of posts)root.append(renderPost(post,set.has(post.id)));
}
async function administration(){
 if(!admin&&!moderator)throw Error('Accès réservé à la modération.');
 const reports=check(await client.from('dm_v_reports').select('id,post_id,comment_id,reason,created_at,reported_body,reporter:dm_v_profiles!dm_v_reports_reporter_id_fkey(nickname),post:dm_v_posts!dm_v_reports_post_id_fkey('+POST+'),comment:dm_v_comments!dm_v_reports_comment_id_fkey(id,body,author_id)').order('created_at',{ascending:false}).limit(100));
 const bans=admin?check(await client.from('dm_v_bans').select('user_id,reason').limit(1000)):[];
 const people=admin?check(await client.from('dm_v_profiles').select(P).order('nickname').limit(100)):[];
 const root=$('feed');root.replaceChildren(node('h3','v-admin-title','Signalements'));
 if(admin&&featureReady){const actions=node('div','v-actions');actions.append(button('🏆 Gérer les concours',()=>run(()=>switchTab('concours')),'primary'),button('📅 Gérer les événements',()=>run(()=>switchTab('agenda'))),button('👥 Rechercher un membre',()=>run(()=>switchTab('membres'))));root.append(actions);await loadBadges(people.map(p=>p.user_id))}
 if(!admin)root.append(node('p','v-muted','Tu peux classer les signalements et retirer les contenus signalés des membres ordinaires. Les décisions concernant l’équipe restent réservées à l’administrateur.'));

 if(!reports.length)root.append(empty('Aucun signalement en attente.'));
 for(const r of reports){
  const card=node('article','v-post');card.append(node('strong','','Signalé par '+(r.reporter?.nickname||'Membre')),node('small','',date(r.created_at)),node('p','','Motif : '+r.reason),node('p','',r.reported_body||r.comment?.body||r.post?.body||'Contenu non disponible'));
  const current=r.comment?.body||r.post?.body;if(r.reported_body&&current&&current!==r.reported_body)card.append(node('p','v-muted','Texte actuel (modifié après le signalement) : '+current));
  if(!r.comment_id&&r.post?.kind==='sondage')card.append(pollPanel(r.post,true));
  if(!r.comment_id&&r.post?.photo_path){const img=node('img','v-image');img.alt='Photo signalée';img.hidden=true;card.append(img);signedImage(r.post.photo_path,img)}
  const actions=node('div','v-actions');actions.append(button('Classer',()=>run(async()=>{check(await client.from('dm_v_reports').delete().eq('id',r.id));await refresh()})));
  if(r.comment_id&&r.comment)actions.append(button('Supprimer le commentaire',()=>run(async()=>{if(confirm('Supprimer le commentaire signalé ?')){check(await client.from('dm_v_comments').delete().eq('id',r.comment_id));await refresh()}}),'v-danger'));
  else if(r.post)actions.append(button('Supprimer la publication',()=>run(()=>removePost(r.post)),'v-danger'));
  card.append(actions);root.append(card);
 }
 if(!admin)return;
 root.append(node('h3','v-admin-title','Membres, rôles et suspensions'));
 const map=new Map(bans.map(b=>[b.user_id,b]));for(const p of people)root.append(renderMember(p,map));
 if(people.length===100)root.append(node('p','v-muted','100 premiers membres affichés.'));
}
async function refresh(){
 ensure();$('more').hidden=true;
 if(check(await client.rpc('dm_v_is_banned'))){$('noticeQuick').hidden=true;$('adminMenu').hidden=true;$('community').hidden=true;$('profileEditor').hidden=true;$('rulesGate').hidden=true;status('Ton accès au village est suspendu. Ton espace personnel reste disponible.',true);return}
 if(!(await readRules()).accepted){showRulesGate();return}
 const roles=check(await client.rpc('dm_v4_roles'));if(!roles||!Array.isArray(roles.admins)||!Array.isArray(roles.moderators))throw Error('Les rôles du village sont indisponibles.');
 adminIds=new Set(roles.admins);moderatorIds=new Set(roles.moderators);admin=adminIds.has(user.id);moderator=moderatorIds.has(user.id);
 $('adminTab').textContent=admin?'🛡️ Administration':'🛡️ Modération';$('announceOption').hidden=!admin;$('announceOption').disabled=!admin;
 nameWithRole($('myName'),member.nickname,member.user_id);
 const pin=check(await client.from('dm_v_pinned_announcement').select('post_id').eq('slot',true).maybeSingle());pinnedId=pin?.post_id||null;
 if(featureReady){await loadFollows();await updateNoticeCount()}
 if(!tabAllowed(tab)){moveTo('home');status('Cet espace est réservé à l’équipe autorisée.',true)}else syncLayout();
 if(focusedPost){await showFocusedPost(focusedPost);return}
 if(focusedMember){await memberProfile(focusedMember);return}
 if(tab==='home'){$('feed').replaceChildren();return}
 if(tab==='profil'){$('feedSection').hidden=false;$('refresh').hidden=true;$('feedTitle').textContent='Mon profil public';const root=$('feed'),card=node('section','v-post v-profile-overview');root.replaceChildren();
 for(const [label,value] of [['Plateforme',member.platform],['Extensions',member.dlc],['Personnage préféré',member.favorite],['Présentation',member.bio]]){
  card.append(node('h3','',label),node('p','',value||'Non renseigné'));
 }
 root.append(card);return}
 $('refresh').hidden=false;
 if(tab==='admin')$('feedTitle').textContent=admin?'Administration':'Modération';
 if(tab==='membres')await members();else if(tab==='admin')await administration();else if(tab==='concours')await contests();else if(tab==='badges')await myBadges();else if(tab==='notifications')await loadNotifications();else if(tab==='reglement')renderRules($('feed'),false);else if(tab==='agenda')await calendar();else if(tab==='statistiques'||tab==='statsPublic')await communityStats();else if(tab==='noticeSettings')await noticeSettings();else await loadFeed();
}
// Les nouvelles fonctions restent isolées de la progression personnelle.
async function initV2(){
 try{const t=check(await client.rpc('dm_v2_clock'));if(!t||!Number.isFinite(Date.parse(t)))return;
  serverDelta=Date.parse(t)-Date.now();featureReady=true;
  $('noticeQuick').hidden=false;
 }catch{featureReady=false;/* La version précédente du village reste utilisable. */}
}
async function switchTab(next){
 if(!Object.hasOwn(TITLE,next))return;
 status('');moveTo(next);resetScroll();await refresh();
}
$('noticeQuick').onclick=()=>run(()=>switchTab('notifications'));
async function loadFollows(){
 const data=check(await client.from('dm_v_follows').select('followed_id').eq('follower_id',ensure()).limit(100));
 follows=new Set(data.map(f=>f.followed_id));
}
function followButton(id){
 const on=follows.has(id),b=button(on?'✓ Abonné':'＋ Suivre',()=>run(async()=>{
  check(await client.rpc('dm_v2_follow',{target:id,enabled:!on}));await refresh();status(on?'Abonnement retiré.':'Tu suis maintenant ce membre.');
 }));
 b.setAttribute('aria-pressed',String(on));return b
}
async function loadBadges(ids){
 if(!ids.length)return;
 const data=check(await client.rpc('dm_v2_badges',{ids:[...new Set(ids)].slice(0,100)}));
 for(const b of data)badgesByUser.set(b.user_id,b.badges||[]);
}
function memberBadges(id){
 const list=node('div','v-badges-small');
 for(const k of badgesByUser.get(id)||[]){if(BADGES[k]&&k!=='admin'&&k!=='moderator')list.append(badge(BADGES[k][0]+' '+BADGES[k][1]))}
 return list
}
async function myBadges(){
 await loadBadges([ensure()]);const mine=new Set(badgesByUser.get(user.id)||[]),root=$('feed');
 root.replaceChildren(node('p','v-muted','Tes badges récompensent uniquement tes activités dans le village.'));
 const grid=node('div','v-awards');
 for(const [k,[icon,title,desc]] of Object.entries(BADGES)){
  if(k==='admin'&&!admin||k==='moderator'&&!moderator)continue;
  const item=node('article','v-award '+(mine.has(k)?'earned':'locked'));
  item.append(node('span','v-award-icon',icon),node('h3','',title),node('p','',desc),badge(mine.has(k)?'Obtenu':'À débloquer'));grid.append(item)
 }
 root.append(grid);
}
async function updateNoticeCount(){
 if(!featureReady||notifBusy)return;
 notifBusy=true;
 try{try{check(await client.rpc('dm_v5_event_reminders'))}catch{/* Les rappels ne bloquent pas le compteur. */}
  const r=await client.from('dm_v_notifications').select('id',{count:'exact',head:true}).eq('recipient_id',ensure()).is('read_at',null);check(r);
  const n=r.count||0;$('noticeCount').hidden=!n;$('noticeCount').textContent=n>99?'99+':String(n);
  $('noticeQuick').setAttribute('aria-label','Notifications, '+n+' non lues');
 }catch{/* Le compteur ne bloque jamais les autres rubriques. */}finally{notifBusy=false}
}
const NOTICE={like:'a aimé ou voté pour ta publication.',comment:'a commenté ta publication.',follow:'suit maintenant ton profil.',follow_post:'a publié dans le village.',announcement:'a publié une annonce officielle.',idea:'a mis à jour le statut de ton idée.',contest:'a ouvert un nouveau concours !',winner:'Félicitations ! Tu as gagné un concours.',contest_result:'Les résultats de ton concours sont disponibles.',event:'a publié un nouvel événement !',event_reminder:'Un événement auquel tu participes commence dans moins de 24 heures.'};
function isContestNotice(n){return ['contest','winner','contest_result'].includes(n.kind)}
async function openNotice(n){
 check(await client.rpc('dm_v2_mark_read',{target:n.id}));
 if(isContestNotice(n)){selectedContest=n.target_id;contestView='auto';await switchTab('concours')}
 else if(['event','event_reminder'].includes(n.kind)){const ev=check(await client.from('dm_v_events').select('id,starts_at').eq('id',n.target_id).maybeSingle());if(ev){calendarDate=new Date(ev.starts_at);calendarDay=localDay(calendarDate);await switchTab('agenda')}else{await switchTab('agenda');status('Cet événement n’est plus disponible.')}}
 else if(n.kind==='follow')await switchTab('membres');
 else if(n.target_id){tab='notifications';routeTo(tab);focusedMember=null;focusedPost=n.target_id;openComments.clear();if(n.kind==='comment')openComments.add(n.target_id);tabUI();$('composer').hidden=true;await refresh()}
 else await refresh();
}
async function showFocusedPost(id){
 $('composer').hidden=true;$('feedTitle').textContent='Publication';
 $('feed').replaceChildren(button('‹ Retour aux notifications',()=>run(()=>switchTab('notifications'))),node('p','v-muted','Chargement…'));
 const p=check(await client.from('dm_v_posts').select(POST).eq('id',id).maybeSingle());
 const back=button('‹ Retour aux notifications',()=>run(()=>switchTab('notifications')));
 $('feed').replaceChildren(back);
 if(!p){$('feed').append(empty('Cette publication n’est plus disponible.'));return}
 const liked=check(await client.from('dm_v_likes').select('post_id').eq('post_id',p.id).eq('user_id',ensure()).maybeSingle());
 $('feed').append(renderPost(p,!!liked));$('more').hidden=true;
}
async function loadNotifications(reset=true){
 if(reset){notifOffset=0;$('feed').replaceChildren(node('p','v-muted','Chargement…'))}
 const data=check(await client.from('dm_v_notifications').select('id,kind,target_id,read_at,created_at,actor_id,actor:dm_v_profiles!dm_v_notifications_actor_id_fkey(nickname,avatar)').eq('recipient_id',ensure()).order('created_at',{ascending:false}).order('id',{ascending:false}).range(notifOffset,notifOffset+29));
 const root=$('feed');
 if(reset){root.replaceChildren();const bar=node('div','v-actions v-notice-bar');bar.append(button('⚙️ Réglages',()=>run(()=>switchTab('noticeSettings'))),button('Tout marquer comme lu',()=>run(async()=>{check(await client.rpc('dm_v2_mark_read',{target:null}));await refresh()})));root.append(bar)}
 if(!data.length&&reset)root.append(empty('Aucune notification pour le moment.'));
 for(const n of data){
  const card=node('article','v-post v-notice '+(n.read_at?'read':'unread'));
  const name=n.actor?.nickname||'Le village';
  card.append(authorBlock(n.actor||{nickname:'Le village',avatar:'🔔'},date(n.created_at),n.actor_id),node('p','',(['winner','contest_result','event_reminder'].includes(n.kind)?'':name+' ')+(NOTICE[n.kind]||'Nouvelle activité.')));
  if(!n.read_at)card.append(badge('Non lue'));
  const actions=node('div','v-actions');actions.append(button('Voir',()=>run(()=>openNotice(n))));if(!n.read_at)actions.append(button('Marquer comme lue',()=>run(async()=>{check(await client.rpc('dm_v2_mark_read',{target:n.id}));await refresh()})));
  card.append(actions);root.append(card)
 }
 notifOffset+=data.length;$('more').hidden=data.length<30;
}
const NOTICE_SETTINGS={
 like:'♥ Réactions à mes publications',comment:'💬 Commentaires sur mes publications',follow:'👥 Nouveaux abonnés',follow_post:'📰 Publications des membres suivis',announcement:'📢 Annonces officielles',idea:'💡 Statut de mes idées',contest:'🏆 Nouveaux concours',contest_result:'🏅 Résultats de mes concours',event:'📅 Nouveaux événements',event_reminder:'🔔 Rappel des événements (moins de 24 h)'
};
async function noticeSettings(){
 const root=$('feed'),settings=check(await client.rpc('dm_v5_notice_settings'))||{};
 root.replaceChildren(button('‹ Retour aux notifications',()=>run(()=>switchTab('notifications'))));
 const form=node('form','v-post v-form'),inputs={};
 form.append(node('h3','','Choisis tes notifications'),node('p','v-muted','Ces réglages concernent uniquement les futures notifications dans le village. Les anciennes restent visibles. Les rappels sont vérifiés lorsque le village est ouvert.'));
 for(const [key,label] of Object.entries(NOTICE_SETTINGS)){
  const input=node('input');input.type='checkbox';input.checked=settings[key]!==false;inputs[key]=input;
  const row=node('label','v-check v-setting');row.append(input,node('span','',label));form.append(row);
 }
 const save=node('button','primary','Enregistrer mes préférences');save.type='submit';form.append(save);
 form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{check(await client.rpc('dm_v5_save_notice_settings',{settings:Object.fromEntries(Object.entries(inputs).map(([k,i])=>[k,i.checked]))}));await refresh();status('Préférences de notifications enregistrées.')})});
 root.append(form);
}
function pollForm(){
 const form=node('form','v-post v-form'),question=textInput(200,'Ex. : Quel thème pour le prochain concours ?'),answers=[],dur=node('select');
 question.minLength=5;form.append(node('h3','','Créer un sondage'),node('p','v-muted','Une réponse par membre. Les résultats sont visibles après avoir voté ou à la clôture.'),formField('Question',question));
 for(let i=0;i<6;i++){const a=textInput(100,i<2?'Réponse obligatoire':'Réponse facultative');a.required=i<2;answers.push(a);form.append(formField('Choix '+(i+1)+(i<2?'':' (facultatif)'),a))}
 for(const [v,t] of [['','Sans date de fin'],['1','1 heure'],['24','24 heures'],['72','3 jours'],['168','7 jours'],['336','14 jours']]){const o=node('option','',t);o.value=v;dur.append(o)}dur.value='';
 form.append(formField('Durée du sondage',dur));const save=node('button','primary','Publier le sondage');save.type='submit';form.append(save);
 form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{
  const q=question.value.trim(),a=answers.map(a=>a.value.trim()).filter(Boolean);
  if(q.length<5||a.length<2)throw Error('Écris une question et au moins deux réponses.');
  if(new Set(a.map(t=>t.toLocaleLowerCase('fr-FR'))).size!==a.length)throw Error('Les réponses doivent être différentes.');
  check(await client.rpc('dm_v5_create_poll',{question:q,answers:a,deadline:dur.value?new Date(Date.now()+serverDelta+Number(dur.value)*3600000).toISOString():null}));
  await refresh();status('Sondage publié !');
 })});return form;
}
function progressBar(percent){
 const track=node('div','v-result-track'),fill=node('div','v-result-fill');fill.setAttribute('style','width:'+Math.min(100,Math.max(0,Number(percent)||0))+'%');track.append(fill);return track;
}
function pollPanel(p,readonly=false){
 const panel=node('section','v-poll');panel.append(node('p','v-muted','Chargement du sondage…'));
 (async()=>{
  const x=check(await client.rpc('dm_v5_poll_state',{target:p.id}));panel.replaceChildren();
  if(!x||!Array.isArray(x.options)){panel.append(empty('Sondage indisponible.'));return}
  panel.append(badge(x.closed?'Sondage terminé':'Votes ouverts'));
  if(x.closes_at)panel.append(node('p','v-muted','Clôture : '+date(x.closes_at)));
  const total=Number(x.total)||0;
  for(const a of x.options){
   const selected=x.mine===a.id,row=node('div','v-poll-choice');
   const label=(selected?'✓ ':'')+a.label;
   if(readonly||x.closed)row.append(node('strong','',label));
   else{const b=button(label,()=>run(async()=>{check(await client.rpc('dm_v5_vote_poll',{target:p.id,selected:a.id}));await refresh();status('Vote enregistré.')}),'v-poll-vote');b.setAttribute('aria-pressed',String(selected));row.append(b)}
   if(x.show_results){const n=Number(a.votes)||0,pct=total?Math.round(n/total*100):0;row.append(progressBar(pct),node('small','',n+' '+(n===1?'voix':'voix')+' · '+pct+' %'))}
   panel.append(row);
  }
  if(x.show_results)panel.append(node('p','v-muted',total+' '+(total===1?'vote':'votes')));
  else panel.append(node('p','v-muted','Les résultats restent masqués avant ton vote ou la clôture.'));
  if(!readonly&&!x.closed){const actions=node('div','v-actions');
   if(x.mine!=null)actions.append(button('Retirer mon vote',()=>run(async()=>{check(await client.rpc('dm_v5_vote_poll',{target:p.id,selected:null}));await refresh();status('Vote retiré.')})));
   if(admin||p.author_id===user.id)actions.append(button('Clôturer le sondage',()=>run(async()=>{if(!confirm('Clôturer ce sondage définitivement ?'))return;check(await client.rpc('dm_v5_close_poll',{target:p.id}));await refresh();status('Sondage clôturé.')}),'v-danger'));
   if(actions.children.length)panel.append(actions);
  }
 })().catch(()=>panel.replaceChildren(node('p','v-muted','Sondage indisponible. Actualise la page.')));
 return panel;
}
async function communityStats(){
 const root=$('feed'),data=check(await client.rpc('dm_v5_community_stats'));
 if(!data)throw Error('Statistiques indisponibles.');
 root.replaceChildren(node('p','v-muted','Les chiffres concernent uniquement la communauté. Ils reflètent les contenus encore présents dans le village.'));
 const render=(values,items)=>{const grid=node('div','v-stat-grid');for(const [key,icon,label] of items){const card=node('article','v-stat');card.append(node('span','v-stat-icon',icon),node('strong','v-stat-value',Number(values[key]||0).toLocaleString('fr-FR')),node('span','v-stat-label',label));grid.append(card)}return grid};
 root.append(render(data,[['members','👥','Membres'],['posts','📝','Publications (hors visites)'],['photos','📸','Photos'],['comments','💬','Commentaires'],['contests','🏆','Concours'],['events','📅','Événements'],['upcoming_events','✨','Événements à venir'],['signups','🎟️','Inscriptions aux événements'],['polls','📊','Sondages'],['posts_30d','🌟','Publications des 30 derniers jours']]));
 if(tab==='statistiques'&&admin&&data.admin){root.append(node('h3','v-admin-title','👑 Statistiques réservées à l’administration'),render(data.admin,[['new_members_30d','👥','Nouveaux membres · 30 jours'],['reports_open','🚩','Signalements en attente'],['suspended','🛡️','Membres suspendus'],['moderators','🛡️','Modérateurs']]))}
}
async function eventPeople(eventId,section,page=0){
 const people=check(await client.rpc('dm_v5_event_people',{target:eventId,page_offset:page*30}));
 section.replaceChildren(node('h3','','Participants'));
 for(const person of people.slice(0,30)){const row=node('div','v-follow-row');row.append(authorBlock(person,''));section.append(row)}
 if(!people.length)section.append(node('p','v-muted','Aucune inscription pour le moment.'));
 const actions=node('div','v-actions');if(page>0)actions.append(button('‹ Précédent',()=>run(()=>eventPeople(eventId,section,page-1))));if(people.length>30)actions.append(button('Suivant ›',()=>run(()=>eventPeople(eventId,section,page+1))));if(actions.children.length)section.append(actions);
}
function eventRegistration(ev,enrollment){
 const box=node('section','v-registration'),count=Number(enrollment?.participant_count||0),joined=!!enrollment?.joined,cap=ev.capacity,full=cap!=null&&count>=cap,past=Date.parse(ev.starts_at)<=Date.now()+serverDelta;
 box.append(node('strong','',count+(cap==null?'':' / '+cap)+' '+(count===1?'participant':'participants')));
 if(cap!=null)box.append(progressBar(count/cap*100));
 if(joined)box.append(badge('✓ Inscrit'));else if(full&&!past)box.append(badge('Complet'));
 const actions=node('div','v-actions'),section=node('div','v-people');section.hidden=true;
 if(joined||!past){const join=button(joined?'Annuler ma participation':full?'Complet':'Je participe',()=>run(async()=>{
  if(!confirm(joined?'Annuler ta participation ?':'Participer à cet événement ? Ton pseudo et ton avatar seront visibles dans la liste des participants.'))return;
  check(await client.rpc('dm_v5_event_signup',{target:ev.id,enabled:!joined}));await refresh();status(joined?'Participation annulée.':'Inscription enregistrée !');
 }),'primary');join.disabled=!joined&&full;actions.append(join)}
 actions.append(button('Voir les participants',()=>run(async()=>{section.hidden=!section.hidden;if(!section.hidden)await eventPeople(ev.id,section)})));
 box.append(actions,section);return box;
}
function phase(c){
 if(c.state==='cancelled')return 'cancelled';
 if(c.state==='finished')return 'finished';
 const now=Date.now()+serverDelta;
 if(now<Date.parse(c.submit_until))return 'submit';
 if(now<Date.parse(c.vote_until))return 'vote';
 return 'waiting';
}
const PHASE={submit:'Inscriptions ouvertes',vote:'Votes ouverts',waiting:'Votes terminés · résultats à publier',finished:'Résultats',cancelled:'Concours annulé'};
function formField(label,input){const l=node('label','',label);l.append(input);return l}
function textInput(max,placeholder){const input=node('input');input.maxLength=max;input.required=true;input.placeholder=placeholder;return input}
function numberInput(value,max){const input=node('input');input.type='number';input.min='1';input.max=String(max);input.step='1';input.value=String(value);input.required=true;return input}
function contestAdminCreate(){
 const card=node('section','account-card'),form=node('form','v-form'),title=textInput(80,'Ex. : Un jardin enchanté'),desc=node('textarea'),sub=numberInput(168,720),vote=numberInput(72,336);
 desc.required=true;desc.maxLength=1000;desc.rows=3;desc.placeholder='Thème, consignes et critères du concours';
 card.append(node('h2','','Créer un concours'),node('p','','Un concours à la fois. Les membres proposent une photo de leur galerie, puis votent. Les résultats sont publiés à la clôture.'));
 form.append(formField('Titre',title),formField('Thème et règles',desc),formField('Durée des inscriptions (heures)',sub),formField('Durée des votes (heures)',vote));
 const send=node('button','primary','Créer et annoncer le concours');send.type='submit';form.append(send);
 form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{
  if(title.value.trim().length<3||desc.value.trim().length<3)throw Error('Indique un titre et des règles.');
  if(!confirm('Ouvrir les inscriptions et annoncer ce concours aux membres ?'))return;
  contestView='active';selectedContest=check(await client.rpc('dm_v2_create_contest',{name:title.value.trim(),details:desc.value.trim(),submission_hours:Number(sub.value),voting_hours:Number(vote.value)}));await refresh();status('Le concours est ouvert !')
 })});card.append(form);return card
}
function localDay(d){return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')}
function localInput(d){return localDay(d)+'T'+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')}
function eventForm(event=null){
 const form=node('form','v-post v-form'),title=textInput(80,'Ex. : Soirée des jardins'),desc=node('textarea'),start=node('input'),capacity=node('input');
 desc.rows=3;desc.required=true;desc.maxLength=1200;start.type='datetime-local';start.required=true;capacity.type='number';capacity.min='1';capacity.max='500';capacity.step='1';capacity.placeholder='Illimité';capacity.value=event?.capacity==null?'':String(event.capacity);
 title.value=event?.title||'';desc.value=event?.description||'';start.value=event?localInput(new Date(event.starts_at)):localInput(new Date(Date.now()+3600000));
 form.append(node('h3','',event?'Modifier l’événement':'Créer un événement'),formField('Titre',title),formField('Description',desc),formField('Date et heure (heure de ton appareil)',start),formField('Nombre de places (facultatif)',capacity),node('p','v-muted','Laisse vide pour un nombre de places illimité. Les participants verront les pseudos des autres inscrits.'));
 const save=node('button','primary',event?'Enregistrer les modifications':'Publier l’événement');save.type='submit';form.append(save,button('Annuler',()=>run(async()=>{eventEditing=null;await refresh()})));
 form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{
  const d=new Date(start.value);if(!Number.isFinite(d.getTime())||title.value.trim().length<3||desc.value.trim().length<3)throw Error('Renseigne le titre, la description et une date valide.');
  if(!event&&d.getTime()<=Date.now())throw Error('Choisis une date future.');
  const cap=capacity.value.trim()===''?null:Number(capacity.value);if(cap!==null&&(!Number.isInteger(cap)||cap<1||cap>500))throw Error('Indique entre 1 et 500 places, ou laisse vide.');
  check(await client.rpc('dm_v5_save_event',{target:event?.id||null,event_title:title.value.trim(),event_description:desc.value.trim(),event_start:d.toISOString(),max_participants:cap}));
  calendarDate=new Date(d.getFullYear(),d.getMonth(),1);calendarDay=localDay(d);eventEditing=null;await refresh();status(event?'Événement modifié.':'Événement publié.');
 })});return form
}
async function calendar(){
 const root=$('feed'),year=calendarDate.getFullYear(),month=calendarDate.getMonth(),first=new Date(year,month,1),last=new Date(year,month+1,1);
 const events=check(await client.from('dm_v_events').select('id,title,description,starts_at,capacity').gte('starts_at',first.toISOString()).lt('starts_at',last.toISOString()).order('starts_at',{ascending:true}).order('id',{ascending:true}).limit(1000));
 const enrollment=events.length?check(await client.rpc('dm_v5_event_status',{ids:events.map(e=>e.id)})):[];
 const byEvent=new Map((enrollment||[]).map(e=>[e.event_id,e]));
 root.replaceChildren();
 const nav=node('div','v-calendar-nav'),monthTitle=first.toLocaleDateString('fr-FR',{month:'long',year:'numeric'});
 nav.append(button('‹',()=>run(async()=>{calendarDate=new Date(year,month-1,1);calendarDay=null;eventEditing=null;await refresh()})),node('h3','',monthTitle),button('›',()=>run(async()=>{calendarDate=new Date(year,month+1,1);calendarDay=null;eventEditing=null;await refresh()})));nav.children[0].setAttribute('aria-label','Mois précédent');nav.children[2].setAttribute('aria-label','Mois suivant');
 root.append(nav);
 const controls=node('div','v-actions');controls.append(button('Aujourd’hui',()=>run(async()=>{calendarDate=new Date();calendarDay=localDay(calendarDate);eventEditing=null;await refresh()})));
 if(admin)controls.append(button('＋ Créer un événement',()=>run(async()=>{eventEditing='new';await refresh()}),'primary'));root.append(controls);
 if(admin&&eventEditing)root.append(eventForm(eventEditing==='new'?null:events.find(e=>e.id===eventEditing)||null));
 const grid=node('div','v-calendar'),byDay=new Map();
 for(const ev of events){const key=localDay(new Date(ev.starts_at));if(!byDay.has(key))byDay.set(key,[]);byDay.get(key).push(ev)}
 for(const day of ['Lun','Mar','Mer','Jeu','Ven','Sam','Dim'])grid.append(node('span','v-weekday',day));
 for(let i=0;i<(first.getDay()+6)%7;i++)grid.append(node('span','v-calendar-blank',''));
 const today=localDay(new Date());
 for(let n=1;n<=new Date(year,month+1,0).getDate();n++){
  const key=localDay(new Date(year,month,n)),count=byDay.get(key)?.length||0;
  const day=button(String(n),()=>run(async()=>{calendarDay=calendarDay===key?null:key;eventEditing=null;await refresh()}),'v-day'+(count?' has-events':'')+(key===today?' today':''));
  if(count)day.append(node('span','v-event-dot',String(count)));day.setAttribute('aria-pressed',String(calendarDay===key));day.setAttribute('aria-label',n+' '+monthTitle+(count?', '+count+' événement(s)':''));grid.append(day)
 }root.append(grid);
 if(calendarDay)root.append(button('Voir tout le mois',()=>run(async()=>{calendarDay=null;await refresh()})));
 root.append(node('h3','v-admin-title',calendarDay?new Date(calendarDay+'T12:00:00').toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'}):'Événements du mois'));
 const visible=calendarDay?byDay.get(calendarDay)||[]:events;
 if(!visible.length)root.append(empty('Aucun événement prévu pour cette période.'));
 for(const ev of visible){
  const card=node('article','v-post v-event');card.append(badge(Date.parse(ev.starts_at)>Date.now()?'À venir':'Passé'),node('h3','',ev.title),node('p','v-event-date','📅 '+date(ev.starts_at)),node('p','',ev.description));
  card.append(eventRegistration(ev,byEvent.get(ev.id)));
  if(admin){const actions=node('div','v-actions');actions.append(button('Modifier',()=>run(async()=>{eventEditing=ev.id;await refresh()})),button('Supprimer',()=>run(async()=>{if(!confirm('Supprimer cet événement du calendrier ?'))return;check(await client.rpc('dm_v4_delete_event',{target:ev.id}));eventEditing=null;await refresh();status('Événement supprimé.')}),'v-danger'));card.append(actions)}
  root.append(card)
 }
 if(events.length===1000)root.append(node('p','v-muted','1000 premiers événements affichés.'));
}
async function contests(){
 const server=check(await client.rpc('dm_v2_clock'));if(server)serverDelta=Date.parse(server)-Date.now();
 const cols='id,title,description,created_at,submit_until,vote_until,state,finished_at';
 const root=$('feed');root.replaceChildren();
 let c=null;
 if(selectedContest){c=check(await client.from('dm_v_contests').select(cols).eq('id',selectedContest).maybeSingle());if(!c)selectedContest=null}
 if(contestView==='auto')contestView=c&&c.state!=='active'?'history':'active';
 if(c&&c.state!=='active'&&contestView==='active'){c=null;selectedContest=null}
 const nav=node('div','v-contest-nav');
 for(const [key,label] of [['active','🏆 Concours en cours'],['history','🗄️ Historique']]){
  const b=button(label,()=>run(async()=>{contestView=key;selectedContest=null;historyPage=0;await refresh()}));b.setAttribute('aria-pressed',String(contestView===key));nav.append(b)
 }root.append(nav);
 if(contestView==='history'){
  if(!c||c.state==='active'){
   const pageSize=15,list=check(await client.from('dm_v_contests').select(cols).in('state',['finished','cancelled']).order('finished_at',{ascending:false}).order('id',{ascending:false}).range(historyPage*pageSize,historyPage*pageSize+pageSize));
   root.append(node('h3','v-admin-title','Concours terminés et annulés'));
   if(!list.length)root.append(empty('Aucun concours dans cette page de l’historique.'));
   for(const item of list.slice(0,pageSize)){const card=node('article','v-post');card.append(badge(PHASE[phase(item)]),node('h3','',item.title),node('p','v-muted',date(item.finished_at||item.created_at)),button(item.state==='finished'?'Voir les résultats':'Voir le concours',()=>run(async()=>{selectedContest=item.id;await refresh()})));root.append(card)}
   const paging=node('div','v-actions');if(historyPage>0)paging.append(button('‹ Précédent',()=>run(async()=>{historyPage--;await refresh()})));if(list.length>pageSize)paging.append(button('Suivant ›',()=>run(async()=>{historyPage++;await refresh()})));if(paging.children.length)root.append(paging);
   return
  }
  root.append(button('‹ Tous les concours terminés',()=>run(async()=>{selectedContest=null;await refresh()})));
 }else{
  c=check(await client.from('dm_v_contests').select(cols).eq('state','active').limit(1).maybeSingle());
  if(!c){selectedContest=null;if(admin)root.append(contestAdminCreate());else root.append(empty('Aucun concours en cours. Retrouve les anciens concours dans l’historique.'));return}
  selectedContest=c.id;
 }
 const ph=phase(c);
 const header=node('section','v-contest-hero');header.append(badge(PHASE[ph]),node('h3','',c.title),node('p','',c.description));
 if(ph!=='cancelled'&&ph!=='finished'){
  header.append(node('p','v-muted','Inscriptions jusqu’au '+date(c.submit_until)+' · Votes jusqu’au '+date(c.vote_until)));
  header.append(node('p','v-muted','Une participation et un vote par compte. Pas de vote pour sa propre photo.'));
 }
 if(admin&&c.state==='active'){
  const actions=node('div','v-actions');
  const manage=(label,action,msg,cls='')=>button(label,()=>run(async()=>{if(!confirm(msg))return;check(await client.rpc('dm_v2_manage_contest',{contest:c.id,action}));if(action==='finish'||action==='cancel'){contestView='history';selectedContest=c.id;historyPage=0}await refresh();status('Concours mis à jour.')}),cls);
  if(ph==='submit')actions.append(manage('Ouvrir les votes maintenant','open_vote','Fermer les inscriptions maintenant ? Les membres ne pourront plus modifier leurs photos.'));
  if(ph==='vote'||ph==='waiting')actions.append(manage('Clôturer et publier les résultats','finish','Clôturer définitivement les votes ? Les scores et badges seront publiés.','primary'));
  actions.append(manage('Annuler le concours','cancel','Annuler le concours sans désigner de gagnant ? Les photos restent dans la galerie.','v-danger'));
  header.append(actions)
 }
 if(admin&&c.state!=='active'){
  const actions=node('div','v-actions');actions.append(button('Supprimer ce concours',()=>run(async()=>{
   if(!confirm('Supprimer définitivement ce concours, ses résultats, participations, votes et notifications ? Les photos restent dans la galerie. Les badges liés au concours seront recalculés.'))return;
   const title=prompt('Pour confirmer la suppression, recopie exactement le titre : '+c.title);
   if(title===null)return;
   if(title.trim().normalize('NFC')!==c.title.trim().normalize('NFC'))throw Error('Le titre ne correspond pas. Aucune suppression effectuée.');
   check(await client.rpc('dm_v3_delete_contest',{target:c.id,confirm_title:c.title}));selectedContest=null;historyPage=0;await refresh();status('Concours supprimé. Les photos de la galerie sont conservées.');
  }),'v-danger'));header.append(actions)
 }
 root.append(header);
 if(ph==='cancelled')return;
 const entries=check(await client.from('dm_v_contest_entries').select('id,author_id,post_id,withdrawn,final_votes,winner,created_at,author:dm_v_profiles!dm_v_contest_entries_author_id_fkey(nickname,avatar),post:dm_v_posts!dm_v_contest_entries_post_id_fkey(id,body,photo_path)').eq('contest_id',c.id).order('created_at',{ascending:true}).limit(1000));
 const own=entries.find(e=>e.author_id===user.id&&!e.withdrawn);
 if(ph==='submit'){
  const form=node('form','v-form v-post'),select=node('select');select.required=true;
  const photos=check(await client.from('dm_v_posts').select('id,body').eq('author_id',ensure()).eq('kind','photo').order('created_at',{ascending:false}).limit(100));
  form.append(node('h3','',own?'Modifier ma participation':'Participer au concours'),node('p','v-muted','Choisis une photo déjà publiée dans ta galerie.'));
  if(photos.length&&!entries.some(e=>e.author_id===user.id&&e.withdrawn)){
   const blank=node('option','','Choisir une photo…');blank.value='';select.append(blank);
   for(const p of photos){const o=node('option','',p.body.slice(0,100));o.value=p.id;select.append(o)}
   select.value=own?.post_id||'';
   const send=node('button','primary',own?'Mettre à jour ma participation':'Inscrire ma photo');send.type='submit';
   form.append(formField('Ma photo',select),send);
   form.addEventListener('submit',ev=>{ev.preventDefault();run(async()=>{if(!select.value)throw Error('Choisis une photo.');check(await client.rpc('dm_v2_submit_entry',{contest:c.id,photo:select.value}));await refresh();status('Participation enregistrée !')})});
   if(own)form.append(button('Retirer ma participation',()=>run(async()=>{if(confirm('Retirer ta participation ?')){check(await client.rpc('dm_v2_withdraw_entry',{entry:own.id}));await refresh()}}),'v-danger'))
  }else if(entries.some(e=>e.author_id===user.id&&e.withdrawn))form.append(node('p','v-muted','Ta participation a été retirée par la modération.'));
  form.append(button('📸 Aller à la galerie',()=>run(()=>switchTab('photo'))));root.append(form)
 }
 let ballot=null;
 if(ph==='vote')ballot=check(await client.from('dm_v_contest_votes').select('entry_id').eq('contest_id',c.id).eq('voter_id',ensure()).maybeSingle());
 let visible=entries.filter(e=>ph==='finished'?e.final_votes!==null:!e.withdrawn&&e.post_id&&e.post);
 if(ph==='finished'){
  visible.sort((a,b)=>b.final_votes-a.final_votes||Date.parse(a.created_at)-Date.parse(b.created_at));
  const winners=visible.filter(e=>e.winner);
  if(winners.length)root.append(node('div','v-winner-box','🏆 '+(winners.length>1?'Gagnants ex æquo : ':'Gagnant : ')+winners.map(e=>e.author?.nickname||'Membre').join(', ')));
  else root.append(empty('Aucun gagnant : aucune participation valide n’a reçu de voix.'));
 }
 root.append(node('h3','v-admin-title',ph==='finished'?'Classement':'Participations'));
 if(!visible.length)root.append(empty('Aucune participation pour le moment.'));
 for(const e of visible){
  const card=node('article','v-post v-entry');card.append(authorBlock(e.author,date(e.created_at),e.author_id));
  if(e.winner)card.append(badge('🏆 Gagnant'));
  if(ph==='finished')card.append(badge(e.final_votes+' voix'));
  if(e.post){card.append(node('p','',e.post.body));const img=node('img','v-image');img.alt='Photo du concours';img.hidden=true;img.loading='lazy';card.append(img);signedImage(e.post.photo_path,img)}else card.append(node('p','v-muted','Photo retirée de la galerie.'));
  const actions=node('div','v-actions');
  if(ph==='vote'&&e.author_id!==user.id){
   const voted=ballot?.entry_id===e.id;const b=button(voted?'✓ Mon vote (retirer)':'Voter pour cette photo',()=>run(async()=>{check(await client.rpc('dm_v2_vote',{contest:c.id,entry:voted?null:e.id}));await refresh();status(voted?'Vote retiré.':'Ton vote est enregistré.')}),'primary');
   b.setAttribute('aria-pressed',String(voted));actions.append(b)
  }
  if(e.author_id===user.id)actions.append(badge('Ta participation'));
  if(e.post_id&&e.author_id!==user.id)actions.append(button('Signaler la photo',()=>run(()=>report(e.post_id))));
  if(admin&&c.state==='active')actions.append(button('Retirer du concours',()=>run(async()=>{if(confirm('Retirer cette participation et ses votes ? La photo restera dans la galerie.')){check(await client.rpc('dm_v2_withdraw_entry',{entry:e.id}));await refresh()}}),'v-danger'));
  card.append(actions);root.append(card)
 }
 if(entries.length===1000)root.append(node('p','v-muted','1000 premières participations affichées.'));
}
setInterval(()=>{if(member&&featureReady&&!busy&&!document.hidden)updateNoticeCount()},35000);
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&member&&featureReady&&!busy)updateNoticeCount()});

function verifySession(){if(user&&(A.mode()!==user.id||A.sessionId()!==user.id||localStorage.getItem('dm-logout-pending-v1')))location.replace('profil.html')}
window.addEventListener('storage',verifySession);window.addEventListener('pageshow',verifySession);
function expireVisits(){verifySession();for(const e of document.querySelectorAll('[data-expiry]'))if(Date.parse(e.dataset.expiry)<=Date.now())e.replaceChildren(node('span','','Visite terminée'))}
setInterval(expireVisits,1000);document.addEventListener('visibilitychange',()=>{if(!document.hidden)expireVisits()});

if(!A||!window.supabase?.createClient){status('Impossible de charger la connexion au village.',true);return}
try{
 client=supabase.createClient(PROJECT,KEY,{auth:{storageKey:A.AUTH,flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
 const session=await client.auth.getSession();if(session.error)throw session.error;
 if(!session.data.session){$('login').hidden=false;status('Connecte-toi pour rejoindre la communauté.');return}
 const res=await client.auth.getUser();if(res.error||!res.data?.user)throw Error('La connexion doit être vérifiée. Retourne dans Mon profil.');
 user=res.data.user;ensure();
 const banned=check(await client.rpc('dm_v_is_banned'));
 if(banned){$('noticeQuick').hidden=true;$('adminMenu').hidden=true;status('Ton accès au village est suspendu. Ton espace personnel reste disponible.',true);return}
 admin=check(await client.rpc('dm_v_is_admin'));
 member=check(await client.from('dm_v_profiles').select(P).eq('user_id',user.id).maybeSingle());
 if(!(await readRules()).accepted){showRulesGate();return}
 await resumeMember();
}catch(e){status(errorText(e),true);if(!user)$('login').hidden=false}
})();
