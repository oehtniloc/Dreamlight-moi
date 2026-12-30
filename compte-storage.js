/* Dreamlight-moi — isolation locale des comptes. Aucun effacement de la sauvegarde d'origine. */
(function(){
'use strict';
const AUTH='dm-auth-v1', MODE='dm-mode-v1', OWNER='dm-legacy-owner-v1', PREFIX='dm-progress-v1:';
const KEY_NAMES=Object.freeze(['dreamlightCharacters','dreamlightCharacterQuests-v1','dreamlightRecipesV1','dreamlightCollectionsV1','dreamlightDaily-v1','dreamlightMuseum-v1','dreamlightEvents-v1','dreamlightGifts-v1','dreamlightAnimals-v1','dreamlightCompanionFriendship-v1','dreamlightKingdom-v1','dreamlightExtras-v1']);
const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}$/i.test(x);
const native=window.localStorage;
function sessionId(){try{const s=JSON.parse(native.getItem(AUTH)||'null');return s&&uuid(s.user?.id)&&typeof s.access_token==='string'?s.user.id:null}catch{return null}}
function legacyOwner(){return native.getItem(OWNER)}
function mode(){
 const selected=native.getItem(MODE);
 if(uuid(selected)&&sessionId()===selected)return selected;
 if((selected===null||selected==='guest')&&!legacyOwner()&&!sessionId())return 'guest';
 return 'locked';
}
function keyFor(scope,k){if(!KEY_NAMES.includes(k))throw Error('Rubrique inconnue.');return scope==='guest'?k:PREFIX+scope+':'+k}
const initial=mode();
function guard(scope=initial){
 if(scope==='locked'||mode()!==scope)throw Error('Le compte a changé. Rouvre ton espace personnel.');
}
function scoped(scope,check){return Object.freeze({
 getItem(k){check();return native.getItem(keyFor(scope,k))},
 setItem(k,v){check();native.setItem(keyFor(scope,k),String(v))},
 removeItem(k){check();native.removeItem(keyFor(scope,k))}
})}
window.DreamlightStorage=scoped(initial,()=>guard());
function requireAccount(id){if(!uuid(id)||sessionId()!==id||mode()!==id)throw Error('Connecte-toi à ce compte.')}
function setAccount(id){if(!uuid(id)||sessionId()!==id)throw Error('Compte non confirmé.');native.setItem(MODE,id)}
function lock(){native.setItem(MODE,'locked')}
function guest(){if(legacyOwner()||sessionId())throw Error('Cet appareil est associé à un compte. Connecte-toi.');native.setItem(MODE,'guest')}
function account(id){return scoped(id,()=>requireAccount(id))}
function legacy(id){
 requireAccount(id);
 if(legacyOwner()&&legacyOwner()!==id)throw Error('La sauvegarde locale est déjà rattachée à un autre compte.');
 return Object.freeze({getItem(k){requireAccount(id);if(legacyOwner()&&legacyOwner()!==id)throw Error('Sauvegarde déjà associée.');return native.getItem(keyFor('guest',k))}})
}
function claimLegacy(id){requireAccount(id);if(legacyOwner()&&legacyOwner()!==id)throw Error('Sauvegarde déjà associée.');native.setItem(OWNER,id)}
function revision(id){requireAccount(id);return native.getItem(PREFIX+id+':revision')}
function setRevision(id,v){requireAccount(id);if(!uuid(v))throw Error('Version distante invalide.');native.setItem(PREFIX+id+':revision',v)}
function checkLocal(){return KEY_NAMES.some(k=>native.getItem(k)!==null)}
window.DreamlightAccount=Object.freeze({AUTH,KEY_NAMES,uuid,sessionId,mode,initial,legacyOwner,checkLocal,setAccount,lock,guest,account,legacy,claimLegacy,revision,setRevision});
const isProfile=/\/profil\.html$/.test(location.pathname);
if(!isProfile){
 function enforce(){if(mode()!==initial||initial==='locked'){
   document.documentElement.style.visibility='hidden';
   location.replace('profil.html');
   return false;
 }return true}
 enforce();
 window.addEventListener('pageshow',enforce);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)enforce()});
 window.addEventListener('storage',e=>{
   if(!enforce())return;
   const prefix=initial==='guest'?'':PREFIX+initial+':';
   if(e.key===null||e.key.startsWith(prefix)&&KEY_NAMES.includes(e.key.slice(prefix.length))){
     const out=new Event('dreamlight-storage');
     Object.defineProperty(out,'key',{value:e.key===null?null:e.key.slice(prefix.length)});
     window.dispatchEvent(out);
   }
 });
}
})();
