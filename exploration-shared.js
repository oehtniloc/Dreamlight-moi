window.DreamlightExtras=(()=>{
function extrasValid(v){
 const obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x),str=(x,n)=>typeof x==='string'&&x.length<=n,qty=x=>Number.isSafeInteger(x)&&x>=0&&x<=1000000000,id=x=>str(x,80)&&/^[a-zA-Z0-9_-]+$/.test(x),day=x=>str(x,10)&&/^\d{4}-\d{2}-\d{2}$/.test(x)&&Number.isFinite(Date.parse(x)),date=x=>str(x,5)&&/^\d\d-\d\d$/.test(x)&&new Date('2000-'+x+'T12:00:00').getMonth()+1===Number(x.slice(0,2))&&new Date('2000-'+x+'T12:00:00').getDate()===Number(x.slice(3)),arr=(x,f,n)=>Array.isArray(x)&&x.length<=n&&x.every(f),record=(x,f,n)=>obj(x)&&Object.keys(x).length<=n&&Object.entries(x).every(([k,y])=>id(k)&&!['__proto__','constructor','prototype'].includes(k)&&f(y)),href=x=>str(x,500)&&/^(index|animaux|collections|personnages|recettes|quotidien|royaume|musee|evenements|cadeaux|exploration)\.html(\?q=[A-Za-z0-9%._~!()*'-]+)?(#[a-zA-Z0-9_-]+)?$/.test(x);
 return obj(v)&&v.schema===1&&record(v.money,qty,100)&&record(v.goals,qty,100)&&arr(v.movements,x=>obj(x)&&id(x.id)&&id(x.currency)&&day(x.date)&&str(x.label,150)&&Number.isSafeInteger(x.amount)&&Math.abs(x.amount)<=1000000000,500)&&arr(v.favorites,x=>obj(x)&&href(x.href)&&str(x.label,80),40)&&record(v.trophies,qty,40)&&record(v.secrets,x=>typeof x==='boolean',100)&&arr(v.birthdays,x=>obj(x)&&id(x.id)&&str(x.name,100)&&date(x.date)&&str(x.note,300),250)&&arr(v.pins,x=>obj(x)&&id(x.id)&&str(x.place,160)&&qty(x.ext)&&x.ext<=5&&str(x.name,100)&&str(x.note,500),250)&&arr(v.opened,x=>str(x,200),200);
}

 const key='dreamlightExtras-v1';
 const defaults=()=>({schema:1,money:{},goals:{},movements:[],favorites:[],trophies:{},secrets:{},birthdays:[],pins:[],opened:[]});
 function read(){const raw=localStorage.getItem(key);if(raw===null)return defaults();const v=JSON.parse(raw);if(!extrasValid(v))throw Error('Sauvegarde des nouveaux outils invalide.');return v}
 function change(fn){const v=read();fn(v);if(!extrasValid(v))throw Error('Vérifie les champs ou le nombre d’éléments.');localStorage.setItem(key,JSON.stringify(v));return v}
 function favorites(){const box=document.getElementById('magic-favorites');if(!box)return;box.replaceChildren();let v;try{v=read()}catch{return}if(!v.favorites.length)return;
 const title=document.createElement('p');title.className='magic-section';title.textContent='Mes raccourcis';box.append(title);
 for(const x of v.favorites){const a=document.createElement('a'),icon=document.createElement('span');icon.textContent='★';icon.setAttribute('aria-hidden','true');a.href=x.href;a.append(icon,document.createTextNode(x.label));a.addEventListener('click',()=>{document.getElementById('magic-menu').open=false});box.append(a)}
 }
 function landing(){const q=new URLSearchParams(location.search).get('q');if(!q)return;const page=location.pathname.split('/').pop();let field=null;
 if(page==='cadeaux.html')field=document.getElementById('search');
 if(page==='personnages.html')field=document.getElementById(location.hash==='#quetes'?'qSearch':'search');
 if(page==='recettes.html'||page==='collections.html')field=document.getElementById('query');
 if(page==='animaux.html'){if(location.hash==='#special'){document.getElementById('specialTab')?.click();field=document.getElementById('specialQuery')}else{const w=document.getElementById('when');if(w){w.value='all';w.dispatchEvent(new Event('change'))}field=document.getElementById('query')}}
 if(page==='royaume.html'&&location.hash==='#potager')field=document.querySelector('[data-filter="cropQuery"]');
 if(field){field.value=q;field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}))}
 }
 if(typeof document!=='undefined'){favorites();document.getElementById('magic-menu')?.addEventListener('toggle',favorites);window.addEventListener('storage',e=>{if(e.key===key||e.key===null)favorites()});window.addEventListener('pageshow',favorites);landing()}
 return {key,defaults,read,change,favorites,valid:extrasValid};
})();
