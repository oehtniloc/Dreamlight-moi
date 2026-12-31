window.DreamlightExtras=(()=>{
function extrasValid(v){
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),str=(x,n)=>typeof x==='string'&&x.length<=n,qty=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000000,id=x=>str(x,80)&&/^[a-zA-Z0-9_-]+$/.test(x),day=x=>str(x,10)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x)),date=x=>str(x,5)&&/^\d\d-\d\d$/.test(x)&&new Date('2000-'+x+'T12:00:00').getMonth()+1===Number(x.slice(0,2))&&new Date('2000-'+x+'T12:00:00').getDate()===Number(x.slice(3)),arr=(x,f,n)=>Array.isArray(x)&&x.length<=n&&x.every(f),record=(x,f,n)=>obj(x)&&Object.keys(x).length<=n&&Object.entries(x).every(([k,y])=>id(k)&&!['__proto__','constructor','prototype'].includes(k)&&f(y)),href=x=>str(x,500)&&/^(index|animaux|collections|personnages|recettes|quotidien|royaume|musee|evenements|cadeaux|exploration)\.html(\?q=[A-Za-z0-9%._~!()*'-]+)?(#[a-zA-Z0-9_-]+)?$/.test(x);
 return obj(v)&&v.schema===1&&record(v.money,qty,100)&&record(v.goals,qty,100)&&arr(v.movements,x=>obj(x)&&id(x.id)&&id(x.currency)&&day(x.date)&&str(x.label,150)&&Number.isSafeInteger(x.amount)&&Math.abs(x.amount)<=1000000000,500)&&arr(v.favorites,x=>obj(x)&&href(x.href)&&str(x.label,80),40)&&record(v.trophies,qty,40)&&record(v.secrets,x=>typeof x==='boolean',100)&&arr(v.birthdays,x=>obj(x)&&id(x.id)&&str(x.name,100)&&date(x.date)&&str(x.note,300),250)&&arr(v.pins,x=>obj(x)&&id(x.id)&&str(x.place,160)&&qty(x.ext)&&x.ext<=5&&str(x.name,100)&&str(x.note,500),250)&&arr(v.opened,x=>str(x,200),200);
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
