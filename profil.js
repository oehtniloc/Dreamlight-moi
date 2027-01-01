/* Dreamlight-moi — compte individuel et sauvegardes privées (synchronisation volontaire). */
(async function(){
'use strict';
const A=window.DreamlightAccount,B=window.DreamlightBackup;
const $=id=>document.getElementById(id);
const URL_PROJECT='https://zpmvgqaaypednbwnjkom.supabase.co';
const KEY='sb_publishable_dqS0BBnB_74gCq9gVvFZWg_MDsv5kO3';
const REDIRECT='https://oehtniloc.github.io/Dreamlight-moi/profil.html';
const TABLE='dm_private_saves',PENDING='dm-logout-pending-v1';
let client,user,busy=false,remote=null,downloadedRevision=null;
const date=v=>v?new Date(v).toLocaleString('fr-FR'):'—';
const msg=(s,error=false)=>{$('status').textContent=s;$('status').classList.toggle('account-error',error)};
function guestState(){
 $('localLink').hidden=!!A.legacyOwner()||!!A.sessionId();
 $('guestExplanation').textContent=A.legacyOwner()?'La progression de cet appareil a été rattachée à un compte. Connecte-toi pour la retrouver.':'Ton application locale reste disponible, sans compte.';
}
guestState();
$('localLink').onclick=()=>{try{A.guest();location.href='index.html'}catch(e){msg(e.message,true)}};
if(!window.supabase?.createClient){$('googleLogin').disabled=true;msg('Connexion indisponible. Tu peux toujours utiliser ton espace local s’il n’est pas encore rattaché à un compte.',true);return}
try{
 client=window.supabase.createClient(URL_PROJECT,KEY,{auth:{storageKey:A.AUTH,flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
}catch{msg('Impossible d’initialiser la connexion.',true);return}
function ensure(){if(!user||A.mode()!==user.id||A.sessionId()!==user.id)throw Error('Le compte a changé. Recharge Mon profil.');return user.id}
function error(e){return e?.code==='23505'?'Une sauvegarde vient d’être créée depuis un autre appareil. Actualise avant de continuer.':e?.message||'L’opération a échoué. Vérifie ta connexion.'}
function renderAuto(){
 if(!user)return;
 try{
  const a=A.autoState(ensure());
  $('autoToggle').textContent=a.enabled?'Désactiver la sauvegarde automatique':'Activer la sauvegarde automatique';
  let text=a.enabled?'Activée sur cet appareil.':'Désactivée.';
  if(a.enabled){
   if(a.pause==='conflict'||remote&&A.revision(ensure())!==remote.revision)text='En pause : une autre version existe en ligne. Récupère-la ou sauvegarde manuellement après comparaison.';
   else if(a.pause==='manual')text='En pause : vérifie la progression, puis effectue une sauvegarde manuelle pour reprendre.';
   else if(a.pause==='invalid')text='En pause : une rubrique est illisible. Vérifie ta sauvegarde avant de reprendre.';
   else if(a.status==='network')text='En attente de connexion. Tes données restent sur cet appareil.';
   else if(a.status==='session')text='En attente : reconnecte-toi si nécessaire.';
   else if(a.dirty)text='Des changements sont en attente de sauvegarde. Garde ton espace personnel ouvert et connecté.';
   else text='Activée : aucun changement en attente.';
   if(a.last)text+=' Dernière copie confirmée : '+date(a.last)+'.';
  }
  $('autoState').textContent=text;
 }catch{$('autoState').textContent='Réglage indisponible sur cet appareil.'}
}
function enable(){
 for(const b of document.querySelectorAll('button[data-action]'))b.disabled=busy;
 $('restoreCloud').disabled=busy||!remote;
 $('exportCloud').disabled=busy||!remote;
 $('replaceCloud').disabled=busy||!remote||downloadedRevision!==remote.revision;
 $('copyLegacy').disabled=busy||!user||!A.checkLocal()||!!(A.legacyOwner()&&A.legacyOwner()!==user.id);
 renderAuto();
}
async function run(fn){
 if(busy)return;
 busy=true;enable();
 try{await fn()}catch(e){msg(error(e),true)}finally{busy=false;enable()}
}
function localData(){return A.account(ensure())}
function localStatus(){
 const s=localData();
 $('localState').textContent=B.hasData(s)?'Une progression est enregistrée pour ce compte sur cet appareil.':'Aucune progression n’a encore été enregistrée pour ce compte sur cet appareil.';
 $('legacyCard').hidden=!A.checkLocal()||!!(A.legacyOwner()&&A.legacyOwner()!==user.id);
}
function setRemote(v){
 remote=v;
 if(downloadedRevision!==v?.revision)downloadedRevision=null;
 $('cloudState').textContent=v?'Dernière sauvegarde en ligne : '+date(v.updated_at):'Aucune sauvegarde en ligne pour ce compte.';
 if(v&&A.revision(ensure())!==v.revision)$('cloudState').textContent+=' · Version à récupérer ou à comparer.';
 enable();
}
async function fetchRemote(){
 const id=ensure();
 const {data,error:e}=await client.from(TABLE).select('payload,revision,updated_at').eq('user_id',id).maybeSingle();
 ensure();if(e)throw e;
 if(data){if(!A.uuid(data.revision))throw Error('Version de sauvegarde inconnue.');B.validate(data.payload)}
 setRemote(data||null);return data||null;
}
function download(v,label){
 B.validate(v);
 const blob=new Blob([JSON.stringify(v,null,2)],{type:'application/json'});
 const url=window.URL.createObjectURL(blob),a=document.createElement('a');
 a.href=url;a.download='dreamlight-moi-'+label+'-'+new Date().toISOString().slice(0,10)+'.json';
 document.body.append(a);a.click();a.remove();setTimeout(()=>window.URL.revokeObjectURL(url),4000);
}
async function writeCloud(replace=false){
 const id=ensure();
 const source=B.snapshot(localData()),autoToken=A.autoState(id).dirty;
 if(!B.hasData(localData()))throw Error('Ton espace personnel est vide. Récupère une sauvegarde ou commence ta progression.');
 const latest=await fetchRemote();
 if(latest&&B.equivalent(latest.payload,source)){
   A.setRevision(id,latest.revision);A.autoSaved(id,autoToken,latest.updated_at,true);msg('La sauvegarde en ligne contient déjà les mêmes données.');setRemote(latest);return;
 }
 if(latest&&A.revision(id)!==latest.revision&&!replace){
   throw Error('Une version différente existe en ligne. Récupère-la ou exporte-la avant de choisir de la remplacer.');
 }
 if(replace&&(!latest||downloadedRevision!==latest.revision))throw Error('Télécharge d’abord la version en ligne affichée. Elle a peut-être changé.');
 if(!confirm((latest?'Remplacer la copie en ligne par la progression actuelle de ce compte ?':'Créer ta première sauvegarde privée en ligne ?')+' Les données de cet appareil ne seront pas modifiées.'))return;
 ensure();
 if(!B.equivalent(source,B.snapshot(localData())))throw Error('La progression locale a changé pendant la vérification. Relance la sauvegarde.');
 const result=latest?await client.from(TABLE).update({payload:source}).eq('user_id',id).eq('revision',latest.revision).select('revision,updated_at').maybeSingle():
   await client.from(TABLE).insert({user_id:id,payload:source}).select('revision,updated_at').single();
 ensure();if(result.error)throw result.error;if(!result.data)throw Error('La sauvegarde a changé entre-temps. Rien n’a été écrasé.');
 A.setRevision(id,result.data.revision);A.autoSaved(id,autoToken,result.data.updated_at,true);
 setRemote({...result.data,payload:source});msg('✓ Sauvegarde privée enregistrée en ligne.');localStatus();
}
$('googleLogin').onclick=()=>run(async()=>{
 if(A.sessionId())throw Error('Déconnecte le compte précédent avant de continuer.');
 msg('Ouverture de la connexion Google…');
 const {error:e}=await client.auth.signInWithOAuth({provider:'google',options:{redirectTo:REDIRECT,queryParams:{prompt:'select_account'}}});if(e)throw e;
});
$('logout').onclick=()=>run(async()=>{
 if(!confirm('Se déconnecter ? Les sauvegardes locales de tes comptes restent sur cet appareil, mais ne seront plus affichées.'))return;
 localStorage.setItem(PENDING,'1');A.lock();$('signedIn').hidden=true;
 const {error:e}=await client.auth.signOut({scope:'local'});
 if(e){$('signedOut').hidden=false;$('retryLogout').hidden=false;throw Error('La session n’a pas pu être fermée. Ton espace est verrouillé. Réessaie la déconnexion.')}
 localStorage.removeItem(PENDING);location.replace('profil.html');
});
$('retryLogout').onclick=()=>run(async()=>{localStorage.setItem(PENDING,'1');A.lock();const {error:e}=await client.auth.signOut({scope:'local'});if(e)throw e;localStorage.removeItem(PENDING);location.replace('profil.html')});
$('copyLegacy').onclick=()=>run(async()=>{
 const id=ensure(),dest=localData(),old=A.legacy(id);
 if(B.hasData(dest))throw Error('Ce compte possède déjà une progression locale. Pour éviter tout écrasement, le transfert initial est bloqué.');
 if(await fetchRemote())throw Error('Ce compte possède déjà une sauvegarde en ligne. Récupère-la plutôt.');
 const v=B.snapshot(old);if(!B.hasData(old))throw Error('Aucune sauvegarde locale à copier.');
 if(!confirm('Copier la progression actuelle de cet appareil vers le compte '+(user.email||'connecté')+' ? L’ancienne sauvegarde sera conservée intacte sur cet appareil.'))return;
 ensure();A.autoPause(id,'manual');B.restore(v,dest);A.claimLegacy(id);localStatus();
 msg('✓ Progression copiée dans ton compte sur cet appareil. Vérifie-la dans l’accueil, puis reviens ici pour la sauvegarder en ligne.');
});
$('refreshCloud').onclick=()=>run(async()=>{await fetchRemote();msg('Informations actualisées.')});
$('saveCloud').onclick=()=>run(()=>writeCloud(false));
$('autoToggle').onclick=()=>run(async()=>{
 const id=ensure(),a=A.autoState(id);
 if(a.enabled){A.autoEnable(id,false);msg('Sauvegarde automatique désactivée sur cet appareil.');return}
 const latest=await fetchRemote();
 if(!latest||!B.hasData(localData())||A.revision(id)!==latest.revision)throw Error('Effectue d’abord une sauvegarde manuelle ou récupère ta copie en ligne pour établir la bonne version.');
 // Validate locally before granting unattended uploads.
 B.snapshot(localData());A.autoEnable(id,true);
 msg('✓ Sauvegarde automatique activée. Elle reprendra lorsque tu ouvriras ton espace personnel.');
});
$('replaceCloud').onclick=()=>run(()=>writeCloud(true));
$('exportLocal').onclick=()=>run(async()=>{download(B.snapshot(localData()),'compte');msg('Vérifie que le fichier est enregistré dans Fichiers ou iCloud Drive.')});
$('exportCloud').onclick=()=>run(async()=>{
 const v=await fetchRemote();if(!v)throw Error('Aucune sauvegarde en ligne.');
 download(v.payload,'copie-en-ligne');downloadedRevision=v.revision;
 msg('Fichier préparé. Vérifie son enregistrement avant de remplacer la version en ligne.');
});
$('restoreCloud').onclick=()=>run(async()=>{
 const id=ensure(),v=await fetchRemote();if(!v)throw Error('Aucune sauvegarde en ligne.');
 const dest=localData();
 if(B.hasData(dest)){
   download(B.snapshot(dest),'avant-restauration');
   if(!confirm('Un fichier de secours vient d’être préparé. Il doit être enregistré. Remplacer la progression locale de ce compte par sa version en ligne du '+date(v.updated_at)+' ?'))return;
 }else if(!confirm('Récupérer la sauvegarde en ligne du '+date(v.updated_at)+' sur cet appareil ?'))return;
 ensure();A.autoPause(id,'manual');B.restore(v.payload,dest);A.setRevision(id,v.revision);A.autoSaved(id,A.autoState(id).dirty,v.updated_at,true);setRemote(v);localStatus();msg('✓ Progression récupérée. Tu peux maintenant retourner à l’accueil.');
});
$('importFile').onchange=()=>run(async()=>{
 const file=$('importFile').files[0];if(!file)return;
 try{
  if(file.size>5*1024*1024||file.size===0)throw Error('Fichier vide ou trop volumineux (5 Mo maximum).');
  const data=B.validate(JSON.parse(await file.text()));const dest=localData();
  if(B.hasData(dest)){download(B.snapshot(dest),'avant-import');if(!confirm('Un fichier de secours vient d’être préparé. Vérifie qu’il est enregistré. Importer cette sauvegarde dans ton compte ?'))return}
  else if(!confirm('Importer cette sauvegarde dans ton compte privé ?'))return;
  A.autoPause(ensure(),'manual');B.restore(data,dest);localStatus();msg('✓ Fichier importé dans ce compte, sans modifier la sauvegarde d’origine. Tu peux le sauvegarder en ligne.');
 }finally{$('importFile').value=''}
});
$('openApp').onclick=()=>{try{ensure();location.href='index.html'}catch(e){msg(e.message,true)}};
window.addEventListener('storage',e=>{if(e.key===A.AUTH||e.key==='dm-mode-v1')if(user&&A.sessionId()!==user.id||user&&A.mode()!==user.id)location.replace('profil.html')});
window.addEventListener('storage',e=>{if(user&&(e.key===null||e.key.startsWith('dm-autosave-v1:'+user.id+':')))renderAuto()});
window.addEventListener('pageshow',e=>{if(e.persisted&&user&&A.mode()!==user.id)location.replace('profil.html')});
await run(async()=>{
 const {data:sessionData,error:sessionError}=await client.auth.getSession();
 if(sessionError)throw sessionError;
 if(localStorage.getItem(PENDING)&&sessionData?.session){A.lock();$('retryLogout').hidden=false;throw Error('La déconnexion précédente doit être terminée avant de rouvrir ton espace.')}
 if(!sessionData?.session){
   localStorage.removeItem(PENDING);$('signedOut').hidden=false;guestState();msg('Connecte-toi pour retrouver ta progression privée sur plusieurs appareils.');return;
 }
 const {data,error:e}=await client.auth.getUser();
 if(e||!data?.user){$('signedOut').hidden=false;$('retryLogout').hidden=false;throw Error('Impossible de vérifier ton compte. Réessaie avec une connexion Internet.')}
 user=data.user;A.setAccount(user.id);
 if(A.initial!==user.id){location.replace('profil.html');return}
 $('signedOut').hidden=true;$('signedIn').hidden=false;
 $('accountName').textContent=user.email||'Compte connecté';localStatus();
 try{await fetchRemote();msg('Compte connecté. Consulte les réglages de sauvegarde en ligne.')}catch(e){msg('Compte connecté, mais la sauvegarde en ligne n’est pas encore accessible. '+error(e),true)}
});
})();
