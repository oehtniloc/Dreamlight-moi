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
const AUTO='dm-autosave-v1:';
function autoKey(id,k){return AUTO+id+':'+k}
function autoState(id){
 requireAccount(id);
 return {enabled:native.getItem(autoKey(id,'enabled'))==='1',dirty:native.getItem(autoKey(id,'dirty')),pause:native.getItem(autoKey(id,'pause')),last:native.getItem(autoKey(id,'last')),status:native.getItem(autoKey(id,'status'))};
}
function autoSet(id,k,v){requireAccount(id);if(v===null)native.removeItem(autoKey(id,k));else native.setItem(autoKey(id,k),String(v))}
function autoMark(id){
 // A failed metadata write must not cause normal local progress to fail.
 if(id==='guest'||id==='locked')return;
 try{if(autoState(id).enabled){autoSet(id,'dirty',Date.now()+'-'+Math.random());window.dispatchEvent(new Event('dreamlight-auto-change'))}}catch{}
}
function autoEnable(id,on){
 requireAccount(id);
 if(on&&!revision(id))throw Error('Enregistre ou récupère d’abord une sauvegarde en ligne.');
 if(!on){autoSet(id,'enabled',null);return}
 // Write pending state before enabling, so a failed preference write cannot enable an empty job.
 autoSet(id,'dirty',Date.now()+'-'+Math.random());autoSet(id,'pause',null);autoSet(id,'status',null);autoSet(id,'enabled','1');
}
function autoPause(id,reason='manual'){requireAccount(id);if(autoState(id).enabled){autoSet(id,'pause',reason);autoSet(id,'status',null)}}
function autoStatus(id,status){autoSet(id,'status',status)}
function autoSaved(id,token,date,manual=false){
 requireAccount(id);
 if(autoState(id).dirty===token)autoSet(id,'dirty',null);
 if(manual)autoSet(id,'pause',null);
 if(typeof date==='string'&&Number.isFinite(Date.parse(date)))autoSet(id,'last',date);
 autoSet(id,'status',null);
}

function guard(scope=initial){
 if(scope==='locked'||mode()!==scope)throw Error('Le compte a changé. Rouvre ton espace personnel.');
}
function scoped(scope,check){return Object.freeze({
 getItem(k){check();return native.getItem(keyFor(scope,k))},
 setItem(k,v){check();const key=keyFor(scope,k),value=String(v),changed=native.getItem(key)!==value;native.setItem(key,value);if(changed)autoMark(scope)},
 removeItem(k){check();const key=keyFor(scope,k),changed=native.getItem(key)!==null;native.removeItem(key);if(changed)autoMark(scope)}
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
window.DreamlightAccount=Object.freeze({AUTH,KEY_NAMES,uuid,sessionId,mode,initial,legacyOwner,checkLocal,setAccount,lock,guest,account,legacy,claimLegacy,revision,setRevision,autoState,autoEnable,autoPause,autoStatus,autoSaved});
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

// V10 — a signed-in personal page loads the worker only after opt-in.
(function(){
 const A=window.DreamlightAccount;
 if(!A.uuid(A.initial)||/\/(profil|village)\.html$/.test(location.pathname))return;
 let requested=false;
 function start(){
  try{
   if(requested||!A.autoState(A.initial).enabled)return;
   requested=true;
   const script=document.createElement('script');script.src='compte-auto.js?v=10';script.async=true;
   script.onerror=()=>{requested=false;try{A.autoStatus(A.initial,'network')}catch{}};
   document.head.append(script);
  }catch{}
 }
 if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',start,{once:true});else start();
 window.addEventListener('pageshow',start);
 window.addEventListener('storage',e=>{if(e.key===null||e.key===AUTO_KEY())start()});
 function AUTO_KEY(){return 'dm-autosave-v1:'+A.initial+':enabled'}
})();
