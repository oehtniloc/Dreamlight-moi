/* Format historique : mêmes identifiants, mêmes validateurs et compatibilité v1–v8. */
window.DreamlightBackup=(()=>{
'use strict';
const categories=['gems','fish','food','flowers','materials','critters','memories','furniture','clothes','craft','mounts'].map(x=>[x]);
function validRecipe(r){return r&&typeof r.name==='string'&&r.name.trim()&&r.name.length<=120&&['A','P','D'].includes(r.category)&&Number.isInteger(r.expansion)&&r.expansion>=0&&r.expansion<6&&Number.isInteger(r.stars)&&r.stars>=1&&r.stars<=5&&Array.isArray(r.ingredients)&&r.ingredients.length>=1&&r.ingredients.length<=15&&r.ingredients.every(x=>typeof x==='string'&&x.trim()&&x.length<=180)}
function validCollection(x){return x&&typeof x.id==='string'&&/^u-[a-zA-Z0-9-]{1,100}$/.test(x.id)&&categories.some(c=>c[0]===x.cat)&&Number.isInteger(x.ext)&&x.ext>=0&&x.ext<6&&typeof x.name==='string'&&x.name.trim()&&x.name.length<=120&&typeof x.place==='string'&&x.place.length<=160&&typeof x.note==='string'&&x.note.length<=500}
const BACKUP_FORMAT='dreamlight-moi-sauvegarde-generale',BACKUP_VERSION=8;
const BACKUP_V1_KEYS=['dreamlightCharacters','dreamlightCharacterQuests-v1','dreamlightRecipesV1','dreamlightCollectionsV1','dreamlightDaily-v1'];
const BACKUP_V2_KEYS=[...BACKUP_V1_KEYS,'dreamlightMuseum-v1'];
const BACKUP_V3_KEYS=[...BACKUP_V2_KEYS,'dreamlightEvents-v1'];
const BACKUP_V4_KEYS=[...BACKUP_V3_KEYS,'dreamlightGifts-v1'];
const BACKUP_V5_KEYS=[...BACKUP_V4_KEYS,'dreamlightAnimals-v1'];
const BACKUP_V6_KEYS=[...BACKUP_V5_KEYS,'dreamlightCompanionFriendship-v1'];
const KINGDOM_KEY='dreamlightKingdom-v1';
function kingdomValid(v){
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),str=(x,n=300)=>typeof x==='string'&&x.length<=n,num=(x,min=0,max=1000000000)=>Number.isSafeInteger(x)&&x>=min&&x<=max,arr=(x,f,n=500)=>Array.isArray(x)&&x.length<=n&&x.every(f),id=x=>str(x,80)&&/^[a-zA-Z0-9-]+$/.test(x),day=x=>str(x,10)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x)),photo=x=>str(x,350000)&&(x===''||/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(x)),step=x=>obj(x)&&str(x.text,300)&&typeof x.done==='boolean',ext=x=>num(x,0,5),item=x=>obj(x)&&id(x.id)&&str(x.name,150)&&num(x.price)&&typeof x.bought==='boolean'&&day(x.date)&&str(x.category,40)&&str(x.note,500),questNote=x=>obj(x)&&str(x.notes,2000)&&arr(x.steps,step,100);
 return obj(v)&&v.schema===1&&num(v.balance)&&num(v.goal)&&arr(v.transactions,x=>obj(x)&&id(x.id)&&day(x.date)&&str(x.label,150)&&num(x.amount,-1000000000,1000000000)&&x.amount!==0)&&arr(v.wishes,item)&&arr(v.shop,item)&&arr(v.projects,x=>obj(x)&&id(x.id)&&str(x.name,150)&&ext(x.ext)&&str(x.biome,150)&&str(x.notes,2000)&&photo(x.photo)&&arr(x.steps,step,100))&&arr(v.plants,x=>obj(x)&&id(x.id)&&str(x.name,150)&&ext(x.ext)&&num(x.quantity,1,100000)&&num(x.minutes,1,100000)&&num(x.waterings,1,100)&&num(x.watered,0,x.waterings)&&num(x.yield,1,1000)&&num(x.cost)&&num(x.price)&&num(x.start,0,8640000000000000)&&num(x.ready,0,8640000000000000)&&x.ready>=x.start&&typeof x.harvested==='boolean')&&arr(v.snaps,x=>obj(x)&&id(x.id)&&str(x.name,150)&&day(x.start)&&day(x.end)&&x.start<=x.end&&str(x.requirements,1000)&&str(x.notes,2000)&&photo(x.photo)&&typeof x.submitted==='boolean'&&typeof x.voted==='boolean'&&typeof x.credited==='boolean'&&(x.rank===null||num(x.rank,1))&&(x.score===null||typeof x.score==='number'&&Number.isFinite(x.score)&&x.score>=0)&&(x.reward===null||num(x.reward)))&&obj(v.questNotes)&&Object.entries(v.questNotes).length<=1000&&Object.entries(v.questNotes).every(([k,x])=>id(k)&&questNote(x))&&arr(v.customQuests,x=>obj(x)&&id(x.id)&&str(x.name,150)&&ext(x.ext)&&str(x.character,150)&&['friendship','story','realm','secret','other'].includes(x.type)&&['todo','started','done'].includes(x.status))&&JSON.stringify(v).length<=1800000;
}

const BACKUP_V7_KEYS=[...BACKUP_V6_KEYS,KINGDOM_KEY];
const EXTRAS_KEY="dreamlightExtras-v1";
const BACKUP_KEYS=[...BACKUP_V7_KEYS,EXTRAS_KEY];
const MAX_BACKUP_BYTES=5*1024*1024;
function isObject(v){return v!==null&&typeof v==='object'&&!Array.isArray(v)}
function isRecord(v,validate){return isObject(v)&&Object.entries(v).every(([k,x])=>k!=='__proto__'&&k!=='constructor'&&k!=='prototype'&&validate(x,k))}
function validCharacterState(v){
 if(!isObject(v))return false;
 if(Object.hasOwn(v,'unlocked')&&typeof v.unlocked!=='boolean')return false;
 if(Object.hasOwn(v,'level')&&v.level!==null&&(!Number.isInteger(Number(v.level))||Number(v.level)<0||Number(v.level)>10))return false;
 for(const k of ['notes','role','quests'])if(Object.hasOwn(v,k)&&v[k]!==null&&typeof v[k]!=='string')return false;
 return true;
}
function validCustomEvent(v){
 const short=(x,n)=>typeof x==='string'&&x.trim().length>0&&x.length<=n;
 const day=x=>typeof x==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x));
 const safeId=x=>typeof x==='string'&&/^u-[a-zA-Z0-9-]{1,100}$/.test(x);
 return isObject(v)&&safeId(v.id)&&short(v.name,100)&&['event','star'].includes(v.type)&&day(v.start)&&day(v.end)&&v.start<=v.end&&Array.isArray(v.tasks)&&v.tasks.length>=1&&v.tasks.length<=150&&v.tasks.every(t=>isObject(t)&&safeId(t.id)&&short(t.name,160)&&Number.isSafeInteger(t.qty)&&t.qty>=1&&t.qty<=1000000)&&Array.isArray(v.rewards)&&v.rewards.length<=100&&v.rewards.every(r=>isObject(r)&&safeId(r.id)&&short(r.name,160));
}
function objectivePartsValid(o){
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
 const id=x=>typeof x==='string'&&/^obj-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(x);
 const name=x=>typeof x==='string'&&x.trim().length>0&&x.length<=120;
 const qty=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000000;
 const parts=(a,valid)=>Array.isArray(a)&&a.length<=30&&a.every(x=>obj(x)&&id(x.id)&&valid(x))&&new Set(a.map(x=>x.id)).size===a.length;
 return (!Object.hasOwn(o,'steps')||parts(o.steps,s=>name(s.title)&&typeof s.done==='boolean'))&&(!Object.hasOwn(o,'resources')||parts(o.resources,r=>name(r.name)&&qty(r.needed)&&r.needed>=1&&qty(r.have)));
}
function objectivesValid(v){
 return Array.isArray(v)&&v.length<=150&&new Set(v.map(o=>o?.id)).size===v.length&&v.every(o=>o!==null&&typeof o==='object'&&!Array.isArray(o)&&typeof o.id==='string'&&/^obj-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(o.id)&&typeof o.title==='string'&&o.title.trim().length>0&&o.title.length<=120&&['personnages','quetes','recettes','collections','animaux','decoration','autre'].includes(o.category)&&(o.ext===null||Number.isInteger(o.ext)&&o.ext>=0&&o.ext<=5)&&typeof o.note==='string'&&o.note.length<=400&&typeof o.priority==='boolean'&&typeof o.done==='boolean'&&objectivePartsValid(o));
}
function extrasValid(v){
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),str=(x,n)=>typeof x==='string'&&x.length<=n,qty=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000000,id=x=>str(x,80)&&/^[a-zA-Z0-9_-]+$/.test(x),day=x=>str(x,10)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x)),date=x=>str(x,5)&&/^\d\d-\d\d$/.test(x)&&new Date('2000-'+x+'T12:00:00').getMonth()+1===Number(x.slice(0,2))&&new Date('2000-'+x+'T12:00:00').getDate()===Number(x.slice(3)),arr=(x,f,n)=>Array.isArray(x)&&x.length<=n&&x.every(f),record=(x,f,n)=>obj(x)&&Object.keys(x).length<=n&&Object.entries(x).every(([k,y])=>id(k)&&!['__proto__','constructor','prototype'].includes(k)&&f(y)),href=x=>str(x,500)&&/^(index|animaux|collections|personnages|recettes|quotidien|royaume|musee|evenements|cadeaux|exploration)\.html(\?q=[A-Za-z0-9%._~!()*'-]+)?(#[a-zA-Z0-9_-]+)?$/.test(x);
 return obj(v)&&v.schema===1&&record(v.money,qty,100)&&record(v.goals,qty,100)&&arr(v.movements,x=>obj(x)&&id(x.id)&&id(x.currency)&&day(x.date)&&str(x.label,150)&&Number.isSafeInteger(x.amount)&&Math.abs(x.amount)<=1000000000,500)&&arr(v.favorites,x=>obj(x)&&href(x.href)&&str(x.label,80),40)&&record(v.trophies,qty,40)&&record(v.secrets,x=>typeof x==='boolean',100)&&arr(v.birthdays,x=>obj(x)&&id(x.id)&&str(x.name,100)&&date(x.date)&&str(x.note,300),250)&&arr(v.pins,x=>obj(x)&&id(x.id)&&str(x.place,160)&&qty(x.ext)&&x.ext<=5&&str(x.name,100)&&str(x.note,500),250)&&arr(v.opened,x=>str(x,200),200)&&(!Object.hasOwn(v,'objectives')||objectivesValid(v.objectives));
}

function validateSection(key,v){
 if(v===null)return true;
 if(!isObject(v))return false;
 switch(key){
  case KINGDOM_KEY:return kingdomValid(v);
  case EXTRAS_KEY:return extrasValid(v);
  case 'dreamlightCompanionFriendship-v1':return isRecord(v,(x,k)=>/^(critter|special)-[a-z0-9-]+$/.test(k)&&Number.isInteger(x)&&x>=1&&x<=5);
  case 'dreamlightAnimals-v1':return isRecord(v.feeds,(x,k)=>/^critter-[a-z0-9-]+$/.test(k)&&isObject(x)&&Number.isSafeInteger(x.count)&&x.count>=0&&x.count<=99999&&typeof x.last==='string'&&(x.last===''||/^\d{4}-\d{2}-\d{2}$/.test(x.last)))&&isRecord(v.owned,(x,k)=>/^special-[a-z0-9-]+$/.test(k)&&x===true);
  case 'dreamlightGifts-v1':return isRecord(v,(x,k)=>x===true&&/^[A-Z0-9-]{1,80}$/.test(k));
  case 'dreamlightCharacters':return isRecord(v,validCharacterState);
  case 'dreamlightCharacterQuests-v1':return isRecord(v,x=>['todo','started','done'].includes(x));
  case 'dreamlightRecipesV1':return Array.isArray(v.done)&&v.done.every(x=>typeof x==='string')&&Array.isArray(v.custom)&&v.custom.every(validRecipe);
  case 'dreamlightCollectionsV1':return isRecord(v.done,x=>typeof x==='boolean')&&Array.isArray(v.custom)&&v.custom.every(validCollection)&&(!Object.hasOwn(v,'memoryParts')||isRecord(v.memoryParts,x=>Number.isInteger(x)&&x>=0));
  case 'dreamlightDaily-v1':return typeof v.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(v.date)&&['tasks','gift','restaurant'].every(k=>isRecord(v[k],x=>typeof x==='boolean'));
  case 'dreamlightEvents-v1':return isRecord(v.progress,x=>Number.isSafeInteger(x)&&x>=0)&&isRecord(v.rewards,x=>typeof x==='boolean')&&Array.isArray(v.custom)&&v.custom.length<=100&&v.custom.every(validCustomEvent);
  case 'dreamlightMuseum-v1':return isRecord(v.quantities,x=>Number.isSafeInteger(x)&&x>=0)&&isRecord(v.deposited,x=>typeof x==='boolean')&&isRecord(v.rewards,x=>typeof x==='boolean');
  default:return false;
 }
}
function snapshot(storage){
 const sections={};
 for(const key of BACKUP_KEYS){
   const raw=storage.getItem(key);
   const v=raw===null?null:JSON.parse(raw);
   if(!validateSection(key,v))throw Error('Une rubrique enregistrée est illisible. Rien n’a été modifié.');
   sections[key]=v;
 }
 return {format:BACKUP_FORMAT,version:BACKUP_VERSION,createdAt:new Date().toISOString(),sections};
}
function validateBackup(input){
 if(!isObject(input)||input.format!==BACKUP_FORMAT||![1,2,3,4,5,6,7,BACKUP_VERSION].includes(input.version)||typeof input.createdAt!=='string'||!Number.isFinite(Date.parse(input.createdAt))||!isObject(input.sections))throw Error('Ce fichier n’est pas une sauvegarde générale Dreamlight-moi reconnue.');
 const keys=input.version===1?BACKUP_V1_KEYS:input.version===2?BACKUP_V2_KEYS:input.version===3?BACKUP_V3_KEYS:input.version===4?BACKUP_V4_KEYS:input.version===5?BACKUP_V5_KEYS:input.version===6?BACKUP_V6_KEYS:input.version===7?BACKUP_V7_KEYS:BACKUP_KEYS;
 if(Object.keys(input.sections).length!==keys.length||keys.some(key=>!Object.hasOwn(input.sections,key)||!validateSection(key,input.sections[key])))throw Error('La sauvegarde est incomplète ou contient une rubrique invalide. Rien n’a été modifié.');
 return input;
}
function restoreSnapshot(input,storage){
 const backup=validateBackup(input);
 // Keep the exact previous values so any interrupted write can be reverted.
 const keys=backup.version===1?BACKUP_V1_KEYS:backup.version===2?BACKUP_V2_KEYS:backup.version===3?BACKUP_V3_KEYS:backup.version===4?BACKUP_V4_KEYS:backup.version===5?BACKUP_V5_KEYS:backup.version===6?BACKUP_V6_KEYS:backup.version===7?BACKUP_V7_KEYS:BACKUP_KEYS;
 const previous=keys.map(key=>[key,storage.getItem(key)]);
 const next=keys.map(key=>[key,backup.sections[key]===null?null:JSON.stringify(backup.sections[key])]);
 try{
  // Free space before the full restore, touching only the keys from this backup version.
  for(const [key] of previous)storage.removeItem(key);
  for(const [key,value] of next)if(value!==null)storage.setItem(key,value);
 }catch(e){
  try{
   for(const [key] of previous)storage.removeItem(key);
   for(const [key,value] of previous)if(value!==null)storage.setItem(key,value);
  }catch{throw Error('La restauration a échoué et les anciennes valeurs n’ont pas pu toutes être rétablies. Utilise ton fichier de sauvegarde.')}
  throw Error('Restauration impossible. Tes anciennes données ont été rétablies.');
 }
}

function byteSize(value){return new TextEncoder().encode(JSON.stringify(value)).length}
function checked(input){validateBackup(input);if(byteSize(input)>MAX_BACKUP_BYTES)throw Error('Sauvegarde de plus de 5 Mo.');return input}
function hasData(storage){return BACKUP_KEYS.some(key=>storage.getItem(key)!==null)}
function canonical(v){if(Array.isArray(v))return v.map(canonical);if(isObject(v))return Object.fromEntries(Object.keys(v).sort().map(k=>[k,canonical(v[k])]));return v}
function equivalent(a,b){return BACKUP_KEYS.every(k=>JSON.stringify(canonical(a.sections[k]??null))===JSON.stringify(canonical(b.sections[k]??null)))}
return Object.freeze({snapshot:s=>checked(snapshot(s)),validate:checked,restore:(v,s)=>restoreSnapshot(checked(v),s),keys:BACKUP_KEYS,hasData,equivalent,byteSize});
})();
