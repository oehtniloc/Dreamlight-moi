/* Dreamlight-moi — communauté indépendante des données privées. */
(async()=>{
'use strict';
const A=window.DreamlightAccount;
const $=id=>document.getElementById(id);
const PROJECT='https://zpmvgqaaypednbwnjkom.supabase.co';
const KEY='sb_publishable_dqS0BBnB_74gCq9gVvFZWg_MDsv5kO3';
const BUCKET='dm-village-photos';
const LABEL={message:'Publication',photo:'Photo',visite:'Visite multijoueur',aide:'Entraide',idee:'Boîte à idées',annonce:'Annonce officielle'};
const TITLE={tout:'Fil du village',photo:'Galerie de photos',visite:'Visites multijoueurs',aide:'Entraide',idee:'Boîte à idées',annonce:'Annonces',membres:'Les membres du village',admin:'Administration'};
const IDEA={proposee:'Proposée',etudiee:'En étude',acceptee:'Acceptée',realisee:'Réalisée',refusee:'Refusée'};
const P='user_id,nickname,avatar,platform,dlc,favorite,bio';
const POST='id,author_id,kind,body,photo_path,visit_code,expires_at,created_at,idea_status,author:dm_v_profiles!dm_v_posts_author_id_fkey(nickname,avatar),likes:dm_v_likes(count),comments:dm_v_comments(count)';
const LIMIT=15;
let client,user,member,admin=false,busy=false,tab='tout',offset=0;
const openComments=new Set();
function node(tag,cls,value){const e=document.createElement(tag);if(cls)e.className=cls;if(value!==undefined)e.textContent=String(value);return e}
function button(label,fn,cls=''){const b=node('button',cls,label);b.type='button';b.addEventListener('click',fn);return b}
function status(s,bad=false){$('status').textContent=s;$('status').classList.toggle('account-error',bad)}
function errorText(e){if(e?.code==='23505')return 'Ce pseudo existe déjà ou cette action a déjà été enregistrée.';if(['42P01','42883','PGRST202','PGRST205'].includes(e?.code))return 'La base du village n’est pas encore installée. Préviens l’administrateur.';if(e?.code==='42501')return 'Cette action n’est pas autorisée pour ce compte.';return e instanceof Error ? e.message : 'L’opération a échoué. Vérifie ta connexion puis actualise.'}
function ensure(){if(!user||A.mode()!==user.id||A.sessionId()!==user.id||localStorage.getItem('dm-logout-pending-v1')){location.replace('profil.html');throw Error('Le compte a changé.')}return user.id}
function date(x){return new Date(x).toLocaleString('fr-FR',{dateStyle:'short',timeStyle:'short'})}
function check(res){ensure();if(res.error)throw res.error;return res.data}
async function run(fn){if(busy)return;busy=true;$('community').setAttribute('aria-busy','true');try{ensure();await fn()}catch(e){status(errorText(e),true)}finally{busy=false;$('community').removeAttribute('aria-busy')}}
function empty(message){return node('p','v-empty',message)}
function badge(s){return node('span','v-tag',s)}
function authorBlock(p,meta=''){const h=node('header');h.append(node('span','v-avatar',p?.avatar||'🌟'));const info=node('div');info.append(node('strong','',p?.nickname||'Membre du village'),node('small','',meta));h.append(info);return h}
function field(name){return $(name).value.trim()}
function profileForm(edit=false){
 $('profileEditor').hidden=false;$('community').hidden=true;$('profileTitle').textContent=edit?'Modifier mon profil communautaire':'Créer mon profil communautaire';
 for(const key of ['nickname','avatar','platform','dlc','favorite','bio'])$(key).value=member?.[key]??(key==='avatar'?'🌟':'');
 $('joinLabel').hidden=edit;$('joinConsent').required=!edit;$('joinConsent').checked=edit;$('cancelProfile').hidden=!edit;
}
function showMember(){
 $('profileEditor').hidden=true;$('community').hidden=false;$('myAvatar').textContent=member.avatar;$('myName').textContent=member.nickname;
 $('adminTab').hidden=!admin;$('announceOption').hidden=!admin;$('announceOption').disabled=!admin;
}
$('profileForm').addEventListener('submit',e=>{e.preventDefault();run(async()=>{
 const changes={user_id:ensure(),nickname:field('nickname'),avatar:field('avatar'),platform:field('platform'),dlc:field('dlc'),favorite:field('favorite'),bio:field('bio')};
 if(changes.nickname.length<2)throw Error('Choisis un pseudo de 2 caractères minimum.');
 if(!member&&!$('joinConsent').checked)throw Error('Confirme ton inscription au village.');
 const {user_id,...allowed}=changes;
 if(member)check(await client.from('dm_v_profiles').update(allowed).eq('user_id',user_id));
 else check(await client.from('dm_v_profiles').insert(changes));
 member=check(await client.from('dm_v_profiles').select(P).eq('user_id',user_id).single());
 showMember();tabUI();await refresh();status('Ton profil communautaire est enregistré.');
})});
$('editProfile').onclick=()=>profileForm(true);
$('cancelProfile').onclick=()=>showMember();
function kindFields(){
 const k=$('kind').value;$('photoFields').hidden=k!=='photo';$('photo').required=k==='photo';
 $('visitFields').hidden=k!=='visite';$('visitCode').required=k==='visite';
}
$('kind').onchange=kindFields;
function tabUI(){
 $('composer').hidden=['membres','admin'].includes(tab)||(tab==='annonce'&&!admin);
 $('feedTitle').textContent=TITLE[tab];
 for(const b of $('vTabs').querySelectorAll('button[data-tab]'))b.setAttribute('aria-pressed',String(b.dataset.tab===tab));
 $('kind').value=tab==='tout'||['membres','admin'].includes(tab)?'message':tab;
 kindFields();
}
$('vTabs').addEventListener('click',e=>{const b=e.target.closest('button[data-tab]');if(!b||busy)return;run(async()=>{tab=b.dataset.tab;openComments.clear();tabUI();await refresh()})});
$('refresh').onclick=()=>run(refresh);
$('more').onclick=()=>run(()=>loadFeed(false));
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
 if(!Object.hasOwn(LABEL,kind)||kind==='annonce'&&!admin)throw Error('Type de publication non autorisé.');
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
 $('postBody').value='';$('visitCode').value='';$('photo').value='';if(tab!=='tout'&&tab!==kind){tab=kind;tabUI()}await refresh();status('Publication envoyée au village.');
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
async function comments(p,section){
 section.replaceChildren(node('p','v-muted','Chargement des commentaires…'));
 const data=check(await client.from('dm_v_comments').select('id,author_id,body,created_at,author:dm_v_profiles!dm_v_comments_author_id_fkey(nickname,avatar)').eq('post_id',p.id).order('created_at',{ascending:false}).limit(50));
 section.replaceChildren();
 if(!data.length)section.append(node('p','v-muted','Aucun commentaire pour le moment.'));
 for(const c of data.reverse()){
  const wrap=node('div','v-comment');wrap.append(authorBlock(c.author,date(c.created_at)),node('p','',c.body));
  const actions=node('div','v-actions');
  if(c.author_id===user.id||admin)actions.append(button('Supprimer',()=>run(async()=>{if(confirm('Supprimer ce commentaire ?')){check(await client.from('dm_v_comments').delete().eq('id',c.id));await refresh()}}),'v-danger'));
  if(c.author_id!==user.id)actions.append(button('Signaler',()=>run(()=>report(p.id,c.id))));
  wrap.append(actions);section.append(wrap);
 }
 const form=node('form'),input=node('input');input.placeholder='Écrire un commentaire';input.maxLength=600;input.required=true;input.setAttribute('aria-label','Commentaire');const send=node('button','primary','Envoyer');send.type='submit';form.append(input,send);
 form.addEventListener('submit',e=>{e.preventDefault();run(async()=>{const body=input.value.trim();if(!body)return;check(await client.from('dm_v_comments').insert({post_id:p.id,author_id:ensure(),body}));await refresh();status('Commentaire envoyé.')})});
 section.append(form);
}
function renderPost(p,liked){
 const card=node('article','v-post');card.append(authorBlock(p.author,date(p.created_at)),badge(LABEL[p.kind]),node('p','',p.body));
 if(p.kind==='photo'&&p.photo_path){const img=node('img','v-image');img.alt='Photo partagée par un membre';img.loading='lazy';img.hidden=true;card.append(img);signedImage(p.photo_path,img)}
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
 card.append(actions,section);return card;
}
async function loadFeed(reset=true){
 if(reset){offset=0;$('feed').replaceChildren(node('p','v-muted','Chargement…'))}
 let query=client.from('dm_v_posts').select(POST).order('created_at',{ascending:false}).order('id',{ascending:false}).range(offset,offset+LIMIT-1);
 if(tab!=='tout')query=query.eq('kind',tab);
 const posts=check(await query);
 if(reset)$('feed').replaceChildren();
 if(!posts.length&&reset)$('feed').append(empty('Aucune publication ici pour le moment. Sois le premier à participer !'));
 const liked=posts.length?check(await client.from('dm_v_likes').select('post_id').eq('user_id',ensure()).in('post_id',posts.map(p=>p.id))):[];
 const set=new Set(liked.map(x=>x.post_id));
 for(const p of posts)$('feed').append(renderPost(p,set.has(p.id)));
 offset+=posts.length;$('more').hidden=posts.length<LIMIT;
}
function renderMember(p,bans=null){
 const card=node('article','v-post v-member');card.append(authorBlock(p,p.platform||'Plateforme non renseignée'));
 if(p.dlc)card.append(node('p','','Extensions : '+p.dlc));if(p.favorite)card.append(node('p','','Personnage préféré : '+p.favorite));if(p.bio)card.append(node('p','',p.bio));
 if(p.user_id===user.id)card.append(badge('C’est toi'));
 if(bans&&p.user_id!==user.id){const banned=bans.get(p.user_id);if(banned)card.append(node('p','v-muted','Suspendu : '+banned.reason));card.append(button(banned?'Réactiver le membre':'Suspendre le membre',()=>run(async()=>{
  if(banned){if(!confirm('Réactiver ce membre ?'))return;check(await client.from('dm_v_bans').delete().eq('user_id',p.user_id))}
  else{const reason=prompt('Motif de la suspension (200 caractères maximum)');if(!reason?.trim())return;check(await client.from('dm_v_bans').insert({user_id:p.user_id,reason:reason.trim().slice(0,200)}))}
  await refresh();status('Modération enregistrée.');
 }),'v-danger'))}
 return card;
}
async function members(){
 const data=check(await client.from('dm_v_profiles').select(P).order('nickname').limit(100));
 $('feed').replaceChildren(...data.map(p=>renderMember(p)));if(data.length===100)$('feed').append(node('p','v-muted','100 premiers membres affichés.'));if(!data.length)$('feed').append(empty('Aucun membre pour le moment.'));
}
async function administration(){
 if(!admin)throw Error('Accès réservé à la modération.');
 const reports=check(await client.from('dm_v_reports').select('id,post_id,comment_id,reason,created_at,reporter:dm_v_profiles!dm_v_reports_reporter_id_fkey(nickname),post:dm_v_posts!dm_v_reports_post_id_fkey('+POST+'),comment:dm_v_comments!dm_v_reports_comment_id_fkey(id,body,author_id)').order('created_at',{ascending:false}).limit(100));
 const bans=check(await client.from('dm_v_bans').select('user_id,reason').limit(1000));
 const people=check(await client.from('dm_v_profiles').select(P).order('nickname').limit(100));
 const root=$('feed');root.replaceChildren(node('h3','v-admin-title','Signalements'));
 if(!reports.length)root.append(empty('Aucun signalement en attente.'));
 for(const r of reports){
  const card=node('article','v-post');card.append(node('strong','','Signalé par '+(r.reporter?.nickname||'Membre')),node('small','',date(r.created_at)),node('p','','Motif : '+r.reason),node('p','',r.comment?.body||r.post?.body||'Contenu non disponible'));
  if(!r.comment_id&&r.post?.photo_path){const img=node('img','v-image');img.alt='Photo signalée';img.hidden=true;card.append(img);signedImage(r.post.photo_path,img)}
  const actions=node('div','v-actions');actions.append(button('Classer',()=>run(async()=>{check(await client.from('dm_v_reports').delete().eq('id',r.id));await refresh()})));
  if(r.comment_id&&r.comment)actions.append(button('Supprimer le commentaire',()=>run(async()=>{if(confirm('Supprimer le commentaire signalé ?')){check(await client.from('dm_v_comments').delete().eq('id',r.comment_id));await refresh()}}),'v-danger'));
  else if(r.post)actions.append(button('Supprimer la publication',()=>run(()=>removePost(r.post)),'v-danger'));
  card.append(actions);root.append(card);
 }
 root.append(node('h3','v-admin-title','Membres et suspensions'));
 const map=new Map(bans.map(b=>[b.user_id,b]));for(const p of people)root.append(renderMember(p,map));
 if(people.length===100)root.append(node('p','v-muted','100 premiers membres affichés.'));
}
async function refresh(){
 ensure();$('more').hidden=true;
 if(check(await client.rpc('dm_v_is_banned'))){$('community').hidden=true;$('profileEditor').hidden=true;status('Ton accès au village est suspendu. Ton espace personnel reste disponible.',true);return}
 if(tab==='membres')await members();else if(tab==='admin')await administration();else await loadFeed();
}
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
 if(banned){status('Ton accès au village est suspendu. Ton espace personnel reste disponible.',true);return}
 admin=check(await client.rpc('dm_v_is_admin'));
 member=check(await client.from('dm_v_profiles').select(P).eq('user_id',user.id).maybeSingle());
 if(!member){profileForm();status('Choisis ton profil public pour rejoindre le village.');return}
 showMember();tabUI();await refresh();status('Bienvenue au village, '+member.nickname+' !');
}catch(e){status(errorText(e),true);if(!user)$('login').hidden=false}
})();
