/* V10 — optional private automatic backup. Local progression is never restored or rewritten here. */
(function(){
'use strict';
const A=window.DreamlightAccount,id=A?.initial;
if(!A?.uuid(id)||window.DreamlightAutoWorker)return;
window.DreamlightAutoWorker=true;
const URL_PROJECT='https://zpmvgqaaypednbwnjkom.supabase.co';
const KEY='sb_publishable_dqS0BBnB_74gCq9gVvFZWg_MDsv5kO3',TABLE='dm_private_saves';
let client,loading=false,running=false,timer=null,lastAttempt=0;
const DELAY=12000,MIN_INTERVAL=30000,RETRY=90000;
function state(){return A.autoState(id)}
function enabled(){try{const s=state();return A.mode()===id&&A.sessionId()===id&&s.enabled&&!s.pause}catch{return false}}
function status(s){try{A.autoStatus(id,s)}catch{}}
function writeable(){return enabled()&&navigator.onLine!==false}
function load(src,ready){
 if(ready())return Promise.resolve();
 return new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=src;s.async=true;
  s.onload=()=>ready()?resolve():reject(Error('Module indisponible'));
  s.onerror=()=>{s.remove();reject(Error('Module indisponible'))};
  document.head.append(s);
 });
}
async function connect(){
 if(client)return client;
 if(loading)throw Error('Connexion en cours');
 loading=true;
 try{
  await load('compte-backup.js?v=10',()=>!!window.DreamlightBackup);
  await load('https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0',()=>!!window.supabase?.createClient);
  if(!enabled())throw Error('Sauvegarde désactivée');
  client=window.supabase.createClient(URL_PROJECT,KEY,{auth:{storageKey:A.AUTH,flowType:'pkce',persistSession:true,autoRefreshToken:true,detectSessionInUrl:false}});
  return client;
 }finally{loading=false}
}
function schedule(delay=DELAY){
 if(!enabled())return;
 clearTimeout(timer);
 if(!state().dirty)return;
 timer=setTimeout(run,Math.max(delay,MIN_INTERVAL-(Date.now()-lastAttempt),0));
}
async function run(){
 timer=null;
 if(running||!writeable()||!state().dirty)return;
 running=true;lastAttempt=Date.now();let retry=false;
 try{
  const c=await connect();
  const B=window.DreamlightBackup;
  if(!writeable())return;
  const {data,error}=await c.auth.getSession();
  if(error||data?.session?.user?.id!==id){status('session');return}
  if(!writeable())return;
  const s=state(),expected=A.revision(id);
  if(!s.dirty)return;
  if(!expected){A.autoPause(id,'manual');return}
  const local=A.account(id);
  let snapshot;
  try{
   if(!B.hasData(local)){A.autoPause(id,'manual');return}
   snapshot=B.snapshot(local);
  }catch{A.autoPause(id,'invalid');return}
  // Only a compare-and-swap is permitted: never insert or unconditionally replace.
  // If another device has saved, the revision condition matches no row.
  if(!writeable()||A.revision(id)!==expected||state().dirty!==s.dirty){retry=true;return}
  const result=await c.from(TABLE).update({payload:snapshot}).eq('user_id',id).eq('revision',expected).select('revision,updated_at').maybeSingle();
  if(A.mode()!==id||A.sessionId()!==id)return;
  if(result.error){status('network');retry=true;return}
  if(!result.data){
   // A concurrent save from this same browser may already have advanced the local revision.
   if(A.revision(id)!==expected){retry=true;return}
   A.autoPause(id,'conflict');return;
  }
  if(!A.uuid(result.data.revision)){A.autoPause(id,'manual');return}
  // Don't roll the locally observed revision back after a newer action in another tab.
  if(A.revision(id)!==expected){retry=true;return}
  A.setRevision(id,result.data.revision);
  A.autoSaved(id,s.dirty,result.data.updated_at);
 }catch{status('network');retry=true}
 finally{
  running=false;
  if(enabled()&&state().dirty)schedule(retry?RETRY:DELAY);
 }
}
window.addEventListener('dreamlight-auto-change',()=>schedule());
window.addEventListener('online',()=>schedule(0));
window.addEventListener('pageshow',()=>schedule());
document.addEventListener('visibilitychange',()=>{if(!document.hidden)schedule()});
window.addEventListener('storage',e=>{
 if(e.key===null||e.key.startsWith('dm-autosave-v1:'+id+':')||e.key==='dm-progress-v1:'+id+':revision')schedule();
});
schedule(2500);
})();
