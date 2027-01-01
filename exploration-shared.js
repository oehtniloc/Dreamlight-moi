window.DreamlightExtras=(()=>{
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

 const key='dreamlightExtras-v1';
 const defaults=()=>({schema:1,money:{},goals:{},movements:[],favorites:[],trophies:{},secrets:{},birthdays:[],pins:[],opened:[]});
 function read(){const raw=DreamlightStorage.getItem(key);if(raw===null)return defaults();const v=JSON.parse(raw);if(!extrasValid(v))throw Error('Sauvegarde des nouveaux outils invalide.');return v}
 function change(fn){const v=read();fn(v);if(!extrasValid(v))throw Error('Vérifie les champs ou le nombre d’éléments.');DreamlightStorage.setItem(key,JSON.stringify(v));return v}
 // Two-level navigation: rearrange the existing link nodes, rather than rebuilding
 // them from new URLs. This preserves their IDs, destinations and event listeners.
 let refreshMenuFavorites=()=>{};
 function setupCompactMenu(){
  const menu=document.getElementById('magic-menu');
  const nav=menu?.querySelector('nav.royal-nav');
  const drawer=menu?.querySelector('.magic-drawer');
  const close=menu?.querySelector('.magic-close');
  const favoriteBox=document.getElementById('magic-favorites');
  if(!nav||!drawer||!close||!favoriteBox||!document.head||nav.dataset.compactMenu)return;
  // The new personal page is available in every existing menu.
  const progressLink=Array.from(nav.children).find(a=>a.matches('a')&&a.getAttribute('href')==='index.html#progression');
  if(progressLink&&!Array.from(nav.children).some(a=>a.matches('a')&&a.getAttribute('href')==='index.html#objectifs')){
   const link=document.createElement('a'),icon=document.createElement('span');
   link.href='index.html#objectifs';icon.textContent='📜';icon.setAttribute('aria-hidden','true');
   link.append(icon,document.createTextNode('Mon carnet d’objectifs'));
   link.addEventListener('click',()=>menu.open=false);progressLink.after(link);
  }
  const guideAnchor=Array.from(nav.children).find(a=>a.matches('a')&&a.getAttribute('href')==='profil.html');
  if(guideAnchor&&!Array.from(nav.children).some(a=>a.matches('a')&&a.getAttribute('href')==='index.html#guide')){
   const link=document.createElement('a'),icon=document.createElement('span');link.href='index.html#guide';
   icon.textContent='📖';icon.setAttribute('aria-hidden','true');link.append(icon,document.createTextNode('Guide de prise en main'));
   link.addEventListener('click',()=>menu.open=false);guideAnchor.after(link);
  }
  const styles={
   'Aujourd’hui':['☀️','#FFD36D'],
   'Mon aventure':['📖','#B994E9'],
   'Mon royaume':['🏰','#F39EBF'],
   'Exploration et outils':['🧭','#7898EA'],
   'La Place du Village':['🏘️','#FFD36D'],
   'Mon suivi':['📊','#E1F3FF']
  };
  const sections=[];
  let current=null;
  for(const node of Array.from(nav.children)){
   if(node===favoriteBox)continue;
   if(node.matches('p.magic-section')){
    const name=node.textContent.trim();
    current={name,links:[]};sections.push(current);
   }else if(node.matches('a')&&current)current.links.push(node);
   else return; // If markup changes, retain the original functional menu.
  }
  if(![5,6].includes(sections.length)||sections.some(s=>!styles[s.name]||!s.links.length))return;
  const make=(tag,cls,text)=>{const el=document.createElement(tag);if(cls)el.className=cls;if(text!==undefined)el.textContent=text;return el};
  const hide=(el,hidden)=>{el.hidden=hidden};
  const style=make('style');style.id='magic-compact-menu-style';style.textContent=`
#magic-menu .magic-level-root,#magic-menu .magic-level-panel{display:flex;flex-direction:column;gap:8px;min-width:0}
#magic-menu .magic-level-root[hidden],#magic-menu .magic-level-panel[hidden],#magic-menu .magic-category-card[hidden]{display:none!important}
#magic-menu nav.royal-nav .magic-category-card{appearance:none;-webkit-appearance:none;display:flex;align-items:center;width:100%;min-height:64px;gap:10px;padding:9px 10px;text-align:left;background:#FFFDFE;border:1px solid #D9CBEA;border-radius:13px;color:#302747;font:inherit;cursor:pointer;box-shadow:0 2px 6px #51348208}
#magic-menu .magic-category-card[data-active="true"]{border:2px solid #B994E9;background:#F2E8FC;padding:8px 9px}
#magic-menu .magic-category-icon{display:grid;place-items:center;flex:0 0 42px;width:42px;height:42px;border-radius:12px;color:#302747;font-size:23px;line-height:1}
#magic-menu .magic-category-text{display:flex;flex-direction:column;gap:2px;min-width:0;flex:1}
#magic-menu .magic-category-name{font-size:15px;line-height:1.28;font-weight:750;overflow-wrap:anywhere;color:#302747}
#magic-menu .magic-category-count{font-size:12px;font-weight:500;line-height:1.3;color:#5A4D70}
#magic-menu .magic-category-arrow{font-size:24px;color:#7052A0;line-height:1;flex:none}
#magic-menu .magic-level-back{appearance:none;-webkit-appearance:none;position:sticky;top:0;z-index:1;display:flex;align-items:center;gap:8px;min-height:44px;padding:8px 11px;background:#E1F3FF;border:1px solid #B994E9;border-radius:11px;font:inherit;font-weight:650;font-size:14px;color:#302747;cursor:pointer;text-align:left}
#magic-menu .magic-level-heading{display:flex;align-items:center;gap:10px;margin:3px 0 5px;padding:8px 4px;color:#513482!important;font-size:17px!important;font-weight:750;line-height:1.3}
#magic-menu .magic-level-heading .magic-category-icon{flex-basis:36px;width:36px;height:36px;font-size:20px}
#magic-menu .magic-level-panel a{width:100%;box-sizing:border-box;min-height:48px;overflow-wrap:anywhere}
#magic-menu .magic-level-panel a::after{content:"›";margin-left:auto;color:#7052A0;font-size:19px;line-height:1}
#magic-menu .magic-level-panel #magic-favorites .magic-section{display:none!important}
#magic-menu .magic-category-card:focus-visible,#magic-menu .magic-level-back:focus-visible{outline:2px solid #6546A0!important;outline-offset:2px}
@media(max-width:350px){#magic-menu nav.royal-nav .magic-category-card{gap:7px;padding:8px}#magic-menu .magic-category-icon{width:36px;height:36px;flex-basis:36px;font-size:20px}#magic-menu .magic-category-name{font-size:14px}}
`;
  const root=make('div','magic-level-root');root.id='magic-level-root';
  let selected=null;
  const groups=[];
  function setGroup(group,focus){
   const last=selected;selected=group||null;
   hide(root,!!selected);
   for(const g of groups){
    hide(g.panel,g!==selected);
    g.button.setAttribute('aria-expanded',String(g===selected));
   }
   nav.setAttribute('aria-label',selected?selected.name:'Toutes les rubriques');
   drawer.scrollTop=0;
   if(focus){
    const target=selected?selected.back:(last&&!last.button.hidden?last.button:groups.find(g=>!g.button.hidden)?.button);
    target?.focus({preventScroll:true});
   }
  }
  function addGroup(id,name,icon,color,links,box=null){
   const button=make('button','magic-category-card');button.type='button';
   const symbol=make('span','magic-category-icon',icon);symbol.style.backgroundColor=color;symbol.setAttribute('aria-hidden','true');
   const label=make('span','magic-category-text'),nameEl=make('span','magic-category-name',name),count=make('span','magic-category-count',links.length+' rubrique'+(links.length===1?'':'s'));
   label.append(nameEl,count);
   const arrow=make('span','magic-category-arrow','›');arrow.setAttribute('aria-hidden','true');button.append(symbol,label,arrow);
   const panel=make('div','magic-level-panel');panel.id='magic-level-'+id;panel.hidden=true;
   button.setAttribute('aria-expanded','false');button.setAttribute('aria-controls',panel.id);
   const back=make('button','magic-level-back','‹ Toutes les rubriques');back.type='button';
   const heading=make('h2','magic-level-heading');const headIcon=make('span','magic-category-icon',icon);headIcon.style.backgroundColor=color;headIcon.setAttribute('aria-hidden','true');heading.append(headIcon,document.createTextNode(name));
   panel.append(back,heading);
   if(box)panel.append(box);else for(const link of links)panel.append(link);
   const group={name,button,panel,back,count,links,box};groups.push(group);root.append(button);
   button.addEventListener('click',()=>setGroup(group,true));back.addEventListener('click',()=>setGroup(null,true));
   return group;
  }
  const shortcuts=addGroup('shortcuts','Mes raccourcis','★','#FFD36D',[],favoriteBox);
  shortcuts.button.hidden=true;
  sections.forEach((s,i)=>addGroup(String(i),s.name,...styles[s.name],s.links));
  nav.replaceChildren(root,...groups.map(g=>g.panel));
  document.head.append(style);nav.dataset.compactMenu='2';
  function markActive(){
   const path=location.pathname.split('/').pop()||'index.html',target=path+location.hash,full=path+location.search+location.hash;
   const originals=sections.flatMap(s=>s.links);
   const active=originals.find(a=>a.getAttribute('href')===target)||originals.find(a=>a.getAttribute('href')===path);
   for(const g of groups){
    const on=g.box?Array.from(g.box.querySelectorAll('a')).some(a=>a.getAttribute('href')===full):g.links.includes(active);
    g.button.dataset.active=String(on);
   }
  }
  refreshMenuFavorites=()=>{
   const n=favoriteBox.querySelectorAll('a').length;
   shortcuts.count.textContent=n+' raccourci'+(n===1?'':'s');
   shortcuts.button.hidden=n===0;
   if(!n&&selected===shortcuts)setGroup(null,menu.open);
   markActive();
  };
  refreshMenuFavorites();
  menu.addEventListener('toggle',()=>{setGroup(null,false);markActive()});
  window.addEventListener('pageshow',()=>{setGroup(null,false);markActive()});
  window.addEventListener('hashchange',()=>{setGroup(null,false);markActive()});
  // The original menu has a keyboard trap for its old flat list. For Tab, capture
  // before that handler and keep focus only on the currently visible controls.
  document.addEventListener('keydown',e=>{
   if(e.key!=='Tab'||!menu.open)return;
   const visible=selected?[selected.back,...selected.panel.querySelectorAll('a')]:groups.filter(g=>!g.button.hidden).map(g=>g.button);
   const focusable=[close,...visible];
   const i=focusable.indexOf(document.activeElement);
   const next=i<0?(e.shiftKey?focusable.length-1:0):(i+(e.shiftKey?-1:1)+focusable.length)%focusable.length;
   e.preventDefault();e.stopImmediatePropagation();focusable[next]?.focus();
  },true);
 }

 function favorites(){const box=document.getElementById('magic-favorites');if(!box)return;box.replaceChildren();let v;try{v=read()}catch{refreshMenuFavorites();return}if(!v.favorites.length){refreshMenuFavorites();return}
 const title=document.createElement('p');title.className='magic-section';title.textContent='Mes raccourcis';box.append(title);
 for(const x of v.favorites){const a=document.createElement('a'),icon=document.createElement('span');icon.textContent='★';icon.setAttribute('aria-hidden','true');a.href=x.href;a.append(icon,document.createTextNode(x.label));a.addEventListener('click',()=>{document.getElementById('magic-menu').open=false});box.append(a)}
 refreshMenuFavorites();
 }
 // Liens du suivi par extension : préfiltre uniquement la vue, jamais les sauvegardes.
 function progressLanding(page,params){
  const ext=params.get('extension');if(!/^[0-5]$/.test(ext??''))return;
  const worlds=['Jeu de base','A Rift in Time','The Storybook Vale','Wishblossom Ranch','Honeyglow Woods','The Keepsake Sea'],missing=params.get('manquants')==='1';
  const fields=[];
  if(page==='personnages.html'){
   if(location.hash==='#quetes')fields.push(['qArea',worlds[Number(ext)]]);
   else{fields.push(['area',worlds[Number(ext)]]);if(missing)fields.push(['status','locked'])}
  }else if(page==='recettes.html'){fields.push(['expansion',ext]);if(missing)fields.push(['state','no'])}
  else if(page==='collections.html'){fields.push(['extension',ext]);if(missing)fields.push(['state','no'])}
  else if(page==='animaux.html'){fields.push(['ext',ext],['when','all']);if(missing)fields.push(['status','missing'])}
  const changed=[];
  for(const [id,value] of fields){const field=document.getElementById(id);if(field&&Array.from(field.options||[]).some(o=>o.value===value)&&field.value!==value){field.value=value;changed.push(field)}}
  if(changed.length)changed[0].dispatchEvent(new Event('change',{bubbles:true}));
 }
 function landing(){const params=new URLSearchParams(location.search),page=location.pathname.split('/').pop();progressLanding(page,params);const q=params.get('q');if(!q)return;let field=null;
 if(page==='cadeaux.html')field=document.getElementById('search');
 if(page==='personnages.html')field=document.getElementById(location.hash==='#quetes'?'qSearch':'search');
 if(page==='recettes.html'||page==='collections.html')field=document.getElementById('query');
 if(page==='animaux.html'){if(location.hash==='#special'){document.getElementById('specialTab')?.click();field=document.getElementById('specialQuery')}else{const w=document.getElementById('when');if(w){w.value='all';w.dispatchEvent(new Event('change'))}field=document.getElementById('query')}}
 if(page==='royaume.html'&&location.hash==='#potager')field=document.querySelector('[data-filter="cropQuery"]');
 if(field){field.value=q;field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}))}
 }
 if(typeof document!=='undefined'){setupCompactMenu();favorites();document.getElementById('magic-menu')?.addEventListener('toggle',favorites);window.addEventListener('dreamlight-storage',e=>{if(e.key===key||e.key===null)favorites()});window.addEventListener('pageshow',favorites);landing()}
 return {key,defaults,read,change,favorites,valid:extrasValid};
})();

// Carnet d’objectifs personnel : aucune écriture à l’ouverture.
(function(){
 'use strict';
 if(typeof document==='undefined')return;
 const root=document.getElementById('objectiveHome');if(!root)return;
 const X=window.DreamlightExtras,by=id=>document.getElementById('goal-'+id);
 const categories={autre:'Autre',personnages:'Personnages',quetes:'Quêtes',recettes:'Recettes',collections:'Collections',animaux:'Animaux',decoration:'Décoration'};
 const worlds=['Jeu de base','A Rift in Time','The Storybook Vale','Wishblossom Ranch','Honeyglow Woods','The Keepsake Sea'];
 const max=150,form=by('form'),list=by('list'),add=by('add');
 let items=[],filter='todo',editing=null,loaded=false;
 let stepDrafts=[],resourceDrafts=[];
 const expanded=new Set(),partLimit=30,qtyMax=1000000000;
 const parseQty=(value,min)=>/^\d+$/.test(String(value).trim())&&Number.isSafeInteger(Number(value))&&Number(value)>=min&&Number(value)<=qtyMax?Number(value):null;
 function make(tag,classname,value){const e=document.createElement(tag);if(classname)e.className=classname;if(value!==undefined)e.textContent=value;return e}
 function status(message,error=false){const e=by('status');e.textContent=message;e.hidden=!message;e.dataset.error=String(error)}
 function action(name,cls,callback){const b=make('button','goal-btn '+cls,name);b.type='button';b.addEventListener('click',callback);return b}
 function parts(o,key){return o[key]??[]}
 function getPart(o,key,id){const x=parts(o,key).find(v=>v.id===id);if(!x)throw Error('Cet élément n’existe plus. Rouvre ton objectif.');return x}
 function bar(done,total,label){
  const outer=make('div','goal-progress'),inner=make('span');
  const percent=total?Math.round(Math.min(done/total,1)*100):0;
  outer.setAttribute('role','progressbar');outer.setAttribute('aria-label',label);outer.setAttribute('aria-valuemin','0');outer.setAttribute('aria-valuemax','100');outer.setAttribute('aria-valuenow',String(percent));
  inner.style.width=percent+'%';outer.append(inner);return outer;
 }
 function goalDetails(o){
  const steps=parts(o,'steps'),resources=parts(o,'resources');
  if(!steps.length&&!resources.length)return null;
  const done=steps.filter(s=>s.done).length,ready=resources.filter(r=>r.have>=r.needed).length;
  const details=make('details','goal-detail'),summary=make('summary'),heading=make('span','goal-detail-heading'),counts=[];
  if(steps.length)counts.push(done+'/'+steps.length+' étapes');
  if(resources.length)counts.push(ready+'/'+resources.length+' ressources prêtes');
  heading.append(make('strong','','Étapes et ressources'),make('small','',counts.join(' · ')));summary.append(heading);details.append(summary);details.open=expanded.has(o.id);
  details.addEventListener('toggle',()=>{if(!details.isConnected)return;if(details.open)expanded.add(o.id);else expanded.delete(o.id)});
  const content=make('div','goal-detail-inner');
  if(steps.length){
   const section=make('section','goal-detail-section');section.append(make('h3','','📋 Étapes · '+done+'/'+steps.length),bar(done,steps.length,'Étapes terminées'));
   for(const step of steps){
    const row=make('label','goal-step-label'),box=make('input');
    row.dataset.done=String(step.done);box.type='checkbox';box.checked=step.done;row.append(box,make('span','',step.title));section.append(row);
    box.addEventListener('change',()=>{
     const checked=box.checked;expanded.add(o.id);
     if(!commit(a=>{getPart(find(a,o.id),'steps',step.id).done=checked},checked?'Étape terminée.':'Étape rouverte.'))box.checked=step.done;
    });
   }
   content.append(section);
  }
  if(resources.length){
   const section=make('section','goal-detail-section');section.append(make('h3','','🎒 Ressources à préparer'));
   for(const r of resources){
    const row=make('div','goal-resource'),head=make('div','goal-resource-head'),missing=Math.max(0,r.needed-r.have);
    row.dataset.ready=String(!missing);head.append(make('strong','',r.name),make('span','',r.have+' / '+r.needed));row.append(head,bar(r.have,r.needed,'Quantité de '+r.name),make('small','',missing?'Encore '+missing+' à récolter':'✓ Quantité atteinte'));
    const controls=make('div','goal-resource-input'),label=make('label','','Récolté :'),input=make('input');
    input.type='number';input.inputMode='numeric';input.min='0';input.max=String(qtyMax);input.step='1';input.value=String(r.have);input.id='goal-have-'+o.id+'-'+r.id;label.htmlFor=input.id;
    input.setAttribute('aria-label','Quantité récoltée de '+r.name);
    function saveQty(){
     const q=parseQty(input.value,0);
     if(q===null){input.setCustomValidity('Entre un nombre entier positif ou nul.');input.reportValidity();return}
     input.setCustomValidity('');expanded.add(o.id);
     if(!commit(a=>{getPart(find(a,o.id),'resources',r.id).have=q},'Quantité mise à jour.'))input.value=String(r.have);
    }
    input.addEventListener('input',()=>input.setCustomValidity(''));
    input.addEventListener('keydown',e=>{if(e.key==='Enter'){e.preventDefault();saveQty()}});
    controls.append(label,input,action('Valider','',saveQty));row.append(controls);section.append(row);
   }
   content.append(section);
  }
  details.append(content);return details;
 }
 function render(){
  const done=items.filter(o=>o.done).length,todo=items.length-done,pct=items.length?Math.round(done/items.length*100):0;
  by('count').textContent=loaded?todo+' à faire · '+done+' terminé'+(done===1?'':'s'):'Objectifs indisponibles';
  by('progress').setAttribute('aria-valuenow',String(pct));by('progress').querySelector('span').style.width=pct+'%';
  by('todo').textContent='À faire ('+todo+')';by('done').textContent='Terminés ('+done+')';
  for(const key of ['todo','done'])by(key).setAttribute('aria-pressed',String(filter===key));
  add.disabled=!loaded||items.length>=max&&!editing;by('save').disabled=!loaded;
  list.replaceChildren();
  if(!loaded)return;
  const shown=items.filter(o=>o.done===(filter==='done')).sort((a,b)=>Number(b.priority)-Number(a.priority));
  if(!shown.length){list.append(make('p','goal-empty',filter==='done'?'Aucun objectif terminé pour le moment.':'Aucun objectif à faire. Crée ton prochain objectif !'));return}
  for(const o of shown){
   const card=make('article','goal-card');card.dataset.priority=String(o.priority);card.dataset.done=String(o.done);
   const label=make('label','goal-check'),check=make('input'),title=make('strong','',o.title);
   check.type='checkbox';check.checked=o.done;label.append(check,title);card.append(label);
   check.addEventListener('change',()=>{
    const done=check.checked;
    if(!commit(a=>{const target=find(a,o.id);target.done=done},done?'Objectif terminé !':'Objectif remis à faire.'))check.checked=o.done;
   });
   const tags=make('div','goal-tags');
   if(o.priority)tags.append(make('span','goal-tag goal-star','⭐ Prioritaire'));
   tags.append(make('span','goal-tag',categories[o.category]));
   if(o.ext!==null)tags.append(make('span','goal-tag',worlds[o.ext]));
   card.append(tags);
   if(o.note)card.append(make('p','goal-note',o.note));
   const details=goalDetails(o);if(details)card.append(details);
   const actions=make('div','goal-actions');
   actions.append(action('Modifier','',()=>openEditor(o)),action('Supprimer','goal-delete',()=>{
    if(!window.confirm('Supprimer définitivement cet objectif ?'))return;
    if(commit(a=>{find(a,o.id);a.splice(a.findIndex(x=>x.id===o.id),1)},'Objectif supprimé.')){expanded.delete(o.id);if(editing?.id===o.id)closeEditor()}
   }));
   card.append(actions);list.append(card);
  }
 }
 function find(a,id){const target=a.find(o=>o.id===id);if(!target)throw Error('Cet objectif n’existe plus. Actualise la page.');return target}
 function load(){
  try{const data=X.read();items=data.objectives??[];loaded=true;if(by('status').dataset.error==='true')status('')}
  catch{items=[];loaded=false;status('Impossible de lire tes objectifs. Aucune sauvegarde n’a été modifiée.',true)}
  render();
 }
 function commit(fn,message){
  if(!loaded)return false;
  try{
   const next=X.change(v=>{const a=v.objectives??[];fn(a);v.objectives=a});items=next.objectives;
  }catch(e){status(e.message||'Enregistrement impossible. Réessaie.',true);return false}
  render();status(message);return true;
 }
 function closeEditor(){editing=null;stepDrafts=[];resourceDrafts=[];form.hidden=true;form.reset();renderDrafts();add.setAttribute('aria-expanded','false');render()}
 function draftInput(label,value,onInput,numeric=false,min=0){
  const wrap=make('label','goal-draft-field'),caption=make('span','',label),input=make('input');
  input.type=numeric?'number':'text';input.value=String(value);input.required=true;
  if(numeric){input.inputMode='numeric';input.min=String(min);input.max=String(qtyMax);input.step='1'}else input.maxLength=120;
  input.addEventListener('input',()=>onInput(input.value));
  wrap.append(caption,input);return wrap;
 }
 function renderDrafts(){
  const stepBox=by('step-drafts'),resourceBox=by('resource-drafts');
  stepBox.replaceChildren();resourceBox.replaceChildren();
  by('add-step').disabled=stepDrafts.length>=partLimit;by('add-resource').disabled=resourceDrafts.length>=partLimit;
  for(let i=0;i<stepDrafts.length;i++){
   const x=stepDrafts[i],row=make('div','goal-edit-row'),head=make('div','goal-edit-top'),buttons=make('div','goal-edit-actions');
   const move=delta=>{const j=i+delta;if(j<0||j>=stepDrafts.length)return;[stepDrafts[i],stepDrafts[j]]=[stepDrafts[j],stepDrafts[i]];renderDrafts()};
   const up=action('↑','goal-small-btn',()=>move(-1)),down=action('↓','goal-small-btn',()=>move(1));
   up.setAttribute('aria-label','Monter l’étape '+(i+1));down.setAttribute('aria-label','Descendre l’étape '+(i+1));up.disabled=i===0;down.disabled=i===stepDrafts.length-1;
   buttons.append(up,down,action('Retirer','goal-delete goal-small-btn',()=>{stepDrafts.splice(i,1);renderDrafts()}));
   head.append(make('span','goal-edit-index','Étape '+(i+1)),buttons);row.append(head,draftInput('Nom de l’étape',x.title,v=>x.title=v));
   const label=make('label','goal-editor-check'),box=make('input');box.type='checkbox';box.checked=x.done;box.addEventListener('change',()=>x.done=box.checked);label.append(box,make('span','','Terminée'));row.append(label);
   stepBox.append(row);
  }
  for(let i=0;i<resourceDrafts.length;i++){
   const r=resourceDrafts[i],row=make('div','goal-edit-row'),head=make('div','goal-edit-top'),qty=make('div','goal-form-grid');
   head.append(make('span','goal-edit-index','Ressource '+(i+1)),action('Retirer','goal-delete goal-small-btn',()=>{resourceDrafts.splice(i,1);renderDrafts()}));
   qty.append(draftInput('À préparer',r.needed,v=>r.needed=v,true,1),draftInput('Déjà récolté',r.have,v=>r.have=v,true,0));
   row.append(head,draftInput('Nom de la ressource',r.name,v=>r.name=v),qty);resourceBox.append(row);
  }
 }
 by('add-step').addEventListener('click',()=>{if(stepDrafts.length>=partLimit)return;stepDrafts.push({id:uid(),title:'',done:false});renderDrafts()});
 by('add-resource').addEventListener('click',()=>{if(resourceDrafts.length>=partLimit)return;resourceDrafts.push({id:uid(),name:'',needed:'1',have:'0'});renderDrafts()});
 // Explicit validation also works when a details group is collapsed.
 form.noValidate=true;
 function validatedParts(){
  const steps=stepDrafts.map(s=>({id:s.id,title:s.title.trim(),done:s.done}));
  if(steps.some(s=>!s.title||s.title.length>120)){by('edit-steps').open=true;throw Error('Donne un nom à chaque étape (120 caractères maximum).')}
  const resources=resourceDrafts.map(r=>({id:r.id,name:r.name.trim(),needed:parseQty(r.needed,1),have:parseQty(r.have,0)}));
  if(resources.some(r=>!r.name||r.name.length>120||r.needed===null||r.have===null)){by('edit-resources').open=true;throw Error('Vérifie le nom et les quantités de chaque ressource (quantité à préparer supérieure à zéro).')}
  return {steps,resources};
 }
 function openEditor(o=null){
  if(!loaded)return;
  if(!o&&items.length>=max){status('Tu as atteint la limite de 150 objectifs. Supprime un objectif pour en ajouter un.',true);return}
  editing=o?{...o}:null;form.reset();by('editor-title').textContent=o?'Modifier mon objectif':'Nouvel objectif';
  stepDrafts=(o?.steps??[]).map(s=>({...s}));resourceDrafts=(o?.resources??[]).map(r=>({...r,needed:String(r.needed),have:String(r.have)}));
  by('edit-steps').open=stepDrafts.length>0;by('edit-resources').open=resourceDrafts.length>0;renderDrafts();
  by('name').value=o?.title??'';by('category').value=o?.category??'autre';by('world').value=o?.ext==null?'':String(o.ext);by('note').value=o?.note??'';by('priority').checked=o?.priority??false;
  form.hidden=false;add.setAttribute('aria-expanded','true');status('');form.scrollIntoView?.({block:'start'});by('name').focus({preventScroll:true});
 }
 function uid(){
  if(window.crypto?.randomUUID)return 'obj-'+window.crypto.randomUUID();
  const a=new Uint8Array(16);window.crypto.getRandomValues(a);a[6]=(a[6]&15)|64;a[8]=(a[8]&63)|128;
  const s=Array.from(a,x=>x.toString(16).padStart(2,'0')).join('');return 'obj-'+s.slice(0,8)+'-'+s.slice(8,12)+'-'+s.slice(12,16)+'-'+s.slice(16,20)+'-'+s.slice(20);
 }
 form.addEventListener('submit',e=>{
  e.preventDefault();if(!loaded)return;
  const title=by('name').value.trim();if(!title||title.length>120){status('Écris un objectif de 120 caractères maximum.',true);return}
  let sub;try{sub=validatedParts()}catch(e){status(e.message,true);return}
  const fields={title,category:by('category').value,ext:by('world').value===''?null:Number(by('world').value),note:by('note').value.trim(),priority:by('priority').checked};
  Object.assign(fields,sub);
  let savedDone=false,savedId=null;
  if(commit(a=>{
   if(editing){
    const target=find(a,editing.id);
    // Keep a completion change made from another tab, but don't overwrite a newer edit.
    for(const k of ['title','category','ext','note','priority'])if(target[k]!==editing[k])throw Error('Cet objectif a été modifié ailleurs. Annule puis rouvre-le.');
    for(const k of ['steps','resources'])if(JSON.stringify(parts(target,k))!==JSON.stringify(parts(editing,k)))throw Error('Tes étapes ou ressources ont changé. Annule puis rouvre cet objectif pour garder la dernière progression.');
    Object.assign(target,fields);savedDone=target.done;savedId=target.id;
   }else{if(a.length>=max)throw Error('Limite de 150 objectifs atteinte.');savedId=uid();a.unshift({id:savedId,...fields,done:false})}
  },editing?'Objectif modifié.':'Objectif ajouté.')){filter=savedDone?'done':'todo';if(savedId&&(fields.steps.length||fields.resources.length))expanded.add(savedId);closeEditor()}
 });
 add.addEventListener('click',()=>openEditor());by('cancel').addEventListener('click',closeEditor);
 for(const key of ['todo','done'])by(key).addEventListener('click',()=>{filter=key;render()});
 function visibleLoad(){if(location.hash==='#objectifs')load()}
 window.addEventListener('hashchange',visibleLoad);window.addEventListener('pageshow',visibleLoad);
 window.addEventListener('dreamlight-storage',e=>{if(e.key===X.key||e.key===null)visibleLoad()});
 visibleLoad();
})();
