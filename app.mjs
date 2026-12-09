import {renderJournal} from './kokoda-journal.mjs?v=2';
import {BASE,GOAL,ROUTE,TARGET,evolution,forged,stops,blank,progress,activate,validDate,validValue,add,readLocal} from './model.mjs?v=2';
const KEY='forged-progress-v1';
let state=blank(),persistent=true;
try{state=readLocal(localStorage.getItem(KEY));}catch{persistent=false;}
const $=(x)=>document.getElementById(x);
const main=$('main'),dialog=$('logDialog'),form=$('entryForm');
const icons={
 home:'<path d="m3 11 9-7 9 7v8a1 1 0 0 1-1 1h-5v-6H9v6H4a1 1 0 0 1-1-1z"/>',
 expedition:'<path d="M2 19 9 7l4 6 3-4 6 10Z"/><path d="m7 11 2 2 2-2"/>',
 coins:'<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="6"/><path d="M13 8h-3v8m0-4h3"/>',
 log:'<rect x="5" y="4" width="14" height="16" rx="2"/><path d="M9 9h6m-6 4h6m-6 4h4"/>',
 plus:'<path d="M12 5v14M5 12h14"/>', walk:'<circle cx="14" cy="5" r="2"/><path d="m7 20 4-6m-3-3 3-2 3 2 3 1m-4-1-1 4 4 5"/>',
 scale:'<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8 10a4 4 0 0 1 8 0m-4 0 2-2"/>',
 trash:'<path d="M5 7h14m-9-3h4m-8 3 1 13h10l1-13m-7 4v5m3-5v5"/>',
 lock:'<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
 check:'<path d="m5 12 4 4L19 6"/>'
};
const svg=(i)=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+icons[i]+'</svg>';
const coinDialog=$('coinDialog');
let openCoinId=null,face='front',coinTrigger=null;
const families={
 distance:{name:'Evolution',reverse:'evolution-reverse',ext:'svg',items:evolution},
 trek:{name:'In Their Footsteps',reverse:'expedition-reverse',ext:'svg',items:[[ROUTE,'Kokoda',TARGET]]},
 weight:{name:'Forged in Fire',reverse:'fire-reverse',ext:'webp',items:forged},
};
const familyById=new Map(Object.entries(families).flatMap(([key,f])=>f.items.map(item=>[item[0],{...f,item,key}])));
const models=new Map([['hatch','Hatchling-50km.stl']]);
function coinFace(id,{side='front',label='',eager=false}={}){
 const f=familyById.get(id);
 const asset=side==='reverse'?f.reverse:id;
 return '<span class="coin-face metal-'+f.key+'"><img decoding="async" loading="'+(eager?'eager':'lazy')+'" width="260" height="260" src="coins/'+asset+'.'+f.ext+'" alt="'+label+'"></span>';
}
function heroCoin(id,note){
 const f=familyById.get(id);
 return '<button type="button" class="hero-coin" data-action="coin" data-id="'+id+'" aria-label="View '+f.item[1]+' coin">'+coinFace(id,{eager:true})+'<span>'+note+'</span></button>';
}
const fmt=new Intl.NumberFormat('en-AU',{maximumFractionDigits:2});
const n=(v)=>fmt.format(v);
const dateLabel=(s)=>new Intl.DateTimeFormat('en-AU',{day:'numeric',month:'short',year:'numeric'}).format(new Date(s+'T12:00:00'));
const unit=(e)=>e.kind==='weight'?'kg':'km';
const names={daily:'Everyday distance',walk:'Dedicated walk',weight:'Weigh-in'};
const tabs=[['home','Today'],['expedition','Expedition'],['coins','Coins'],['log','Log']];
const view=()=>tabs.map(([id])=>id).includes(location.hash.slice(1))?location.hash.slice(1):'home';
function today(){
 const d=new Date(), pad=i=>String(i).padStart(2,'0');
 return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
}
function announce(message){$('announce').textContent=''; requestAnimationFrame(()=>$('announce').textContent=message);}
function save(){
 try{localStorage.setItem(KEY,JSON.stringify(state));persistent=true;}
 catch{persistent=false;announce('Your browser could not save this entry permanently.');}
}
function meter(v,max,green=false){
 const pct=Math.max(0,Math.min(100,Math.round(v/max*100)));
 return '<div class="meter'+(green?' green':'')+'" role="progressbar" aria-label="Goal progress" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><span style="width:'+pct+'%"></span></div>';
}
function button(label,action,style=''){return '<button class="btn '+style+'" type="button" data-action="'+action+'">'+label+'</button>';}
function head(k,title,desc){return '<header class="pagehead"><div class="eyebrow">'+k+'</div><h1>'+title+'</h1><p>'+desc+'</p></header>';}
function records(limit,canDelete){
 const sorted=[...state.entries].sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created).slice(0,limit);
 if(!sorted.length)return '<p class="empty">Nothing logged yet. Your first entry goes here.</p>';
 return '<div class="records">'+sorted.map(e=>'<div class="record"><span class="record-icon">'+svg(e.kind==='daily'?'log':e.kind==='weight'?'scale':'walk')+'</span><div><strong>'+names[e.kind]+'</strong><span class="sub">'+dateLabel(e.date)+(e.route?' · Kokoda':'')+'</span></div><span class="value">'+n(e.value)+' '+unit(e)+'</span>'+(canDelete?'<button class="iconbutton" type="button" data-action="remove" data-id="'+e.id+'" aria-label="Delete '+names[e.kind]+' on '+dateLabel(e.date)+'">'+svg('trash')+'</button>':'')+'</div>').join('')+'</div>';
}
function home(p){
 const next=evolution.find(([, ,goal])=>p.km<goal), ev=next??evolution.at(-1), active=state.active===ROUTE;
 const wl=p.current===null?'No weigh-in logged':n(p.current)+' kg latest';
 return '<section class="hero"><div><div class="eyebrow">THE PROGRESS TRACKER</div><h1>Earn your<br>progress.</h1><p>Walk a little further. Unlock the next coin. Give every kilometre a place to go.</p>'+button(svg('plus')+' Log progress','log','primary')+'</div>' +heroCoin(ev[0],ev[1])+'</section>'+
 '<section class="section"><div class="section-title"><h2>Your progress</h2></div><div class="stats">'+
 '<article class="card"><div class="kicker">EVOLUTION</div><h3>'+ev[1]+'</h3><div class="number">'+n(p.km)+' <span>/ '+n(ev[2])+' km</span></div>'+meter(p.km,ev[2])+'<p class="caption">'+(next?'Next coin at '+n(ev[2])+' km':'All six coins earned')+'</p></article>'+
 '<article class="card"><div class="kicker">EXPEDITION</div><h3>Kokoda</h3><div class="number">'+n(Math.min(p.trek,TARGET))+' <span>/ 96 km</span></div>'+meter(p.trek,TARGET,true)+'<p class="caption">'+(p.trek>=TARGET?'Expedition complete':active?'Dedicated walks only':'Ready to start')+'</p></article>'+
 '<article class="card"><div class="kicker">FORGED IN FIRE</div><h3>Weight journey</h3><div class="number">'+(p.current===null?'Not logged':n(p.current)+' <span>kg</span>')+'</div>'+meter(p.best===null?0:BASE-p.best,BASE-GOAL)+'<p class="caption">'+(p.current===null?'Baseline '+n(BASE)+' kg · Goal '+GOAL+' kg':wl+' · Goal '+GOAL+' kg')+'</p></article></div></section>'+
 '<section class="section"><div class="section-title"><h2>Recent entries</h2><a href="#log">View log</a></div>'+records(3,false)+'</section>';
}
function expedition(p){
 const active=state.active===ROUTE, complete=p.trek>=TARGET;
 return '<section class="exp-hero"><div><div class="eyebrow">IN THEIR FOOTSTEPS</div><h1>Kokoda</h1><p>Kokoda Station to Owers’ Corner · 96 km<br>Papua New Guinea · A virtual expedition</p>'+
 (complete?'<div class="tools"><span class="tag">COMPLETE</span></div>':active?button(svg('plus')+' Log dedicated walk','walk','primary'):button('Start Kokoda','start','primary'))+'</div>' +heroCoin(ROUTE,'Kokoda · 1942')+'</section>'+
 '<section class="section"><div class="section-title"><h2>Route progress</h2><span class="tag">'+n(Math.min(TARGET,p.trek))+' / 96 km</span></div>'+meter(p.trek,TARGET,true)+
 '<p class="fine">Only dedicated walks logged while Kokoda is active advance the route. Everyday distance still counts toward Evolution.</p></section>'+
 renderJournal(p.trek,active||complete)+
 '<section class="section"><div class="section-title"><h2>Checkpoints</h2><span class="kicker">'+(active||complete?stops.filter(([km])=>p.trek>=km).length:0)+' / '+stops.length+' unlocked</span></div>'+
 '<div class="checkpoints">'+stops.map(([km,title,body])=>{const unlocked=(active||complete)&&p.trek>=km;return '<article class="checkpoint '+(unlocked?'unlocked':'')+'"><span class="bullet">'+svg(unlocked?'check':'lock')+'</span><div><h3>'+title+'</h3><p>'+(unlocked?body:'Unlocks at '+km+' km')+'</p></div><span class="tag neutral">'+km+' km</span></article>';}).join('')+'</div>'+
 '<p class="fine">Checkpoint distances are for this virtual challenge, not navigation. History: <a href="https://anzacportal.dva.gov.au/wars-and-missions/ww2/where/swpa/png/visiting-kokoda-track" target="_blank" rel="noopener noreferrer">Australian Government Anzac Portal</a>.</p></section>';
}
function coinNeed(f){
 const threshold=f.item[2];
 return f.key==='weight'?'Weigh in at '+n(threshold)+' kg or below':f.key==='trek'?'Finish the 96 km expedition':n(threshold)+' km total distance';
}
function cabinet(p){
 const earned=new Set(p.earned);
 function group(f){
  const items=f.items, count=items.filter(([id])=>earned.has(id)).length;
  const kind=familyById.get(items[0][0]).key;
  return '<section class="cabinet-shelf shelf-'+kind+'" aria-labelledby="shelf-'+kind+'">'+
   '<header class="shelf-header"><div class="shelf-plaque"><div><h2 id="shelf-'+kind+'">'+f.name+'</h2></div></div>'+
   '<span class="shelf-count">'+count+' / '+items.length+' earned</span></header>'+
   '<div class="shelf-bed"><div class="shelf-grid">'+items.map(([id,name])=>{
    const own=earned.has(id),made=own&&state.made[id];
    const status=made?'Made':own?'Earned':'Locked';
    return '<article class="cabinet-slot '+(own?'owned':'locked')+'"><button class="coin-art-button" type="button" data-action="coin" data-id="'+id+'" aria-label="View '+name+' coin">'+coinFace(id)+'</button>'+
     '<div class="slot-label"><h3>'+name+'</h3><p>'+coinNeed(familyById.get(id))+'</p></div>'+
     '<div class="slot-status"><span class="slot-state '+(own?'is-earned':'')+'">'+(own?'':svg('lock'))+status+'</span>'+
     (own?'<button class="btn quiet" type="button" data-action="made" data-id="'+id+'" aria-pressed="'+(made?'true':'false')+'" aria-label="'+(made?'Unmark ':'Mark ')+name+' as made">'+(made?'Undo made':'Mark made')+'</button>':'')+'</div></article>';
   }).join('')+'</div></div></section>';
 }
 return head('YOUR COLLECTIONS','Coin cabinet','Tap a coin to lift it out and see both sides.')+
  '<div class="wood-cabinet"><div class="cabinet-crown" aria-hidden="true"></div><div class="cabinet-case">'+
  Object.values(families).map(group).join('')+'</div><div class="cabinet-plinth" aria-hidden="true"></div></div>';
}
function renderCoin(){
 const f=familyById.get(openCoinId);
 if(!f)return;
 const name=f.item[1],owned=progress(state).earned.includes(openCoinId),made=owned&&state.made[openCoinId];
 $('coinLine').textContent=f.name;
 $('coinTitle').textContent=name;
 $('coinPreview').innerHTML=coinFace(openCoinId,{side:face,label:name+' coin '+face,eager:true});
 coinDialog.querySelectorAll('[data-side]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.side===face)));
 $('coinMeta').innerHTML='<p>'+coinNeed(f)+'</p><span class="tag '+(owned?'':'neutral')+'">'+(made?'Made':owned?'Earned':'Locked')+'</span>';
 const file=models.get(openCoinId);
 $('coinDownload').innerHTML=owned&&file
  ?'<a class="btn primary full" href="models/'+file+'" download="'+file+'">Download STL</a>'
  :'<p class="fine">'+(file?'Earn this coin to unlock its STL download.':'No STL has been added for this coin yet.')+'</p>';

}
function showCoin(id,trigger){
 if(!familyById.has(id))return;
 openCoinId=id;face='front';coinTrigger=trigger;renderCoin();
 coinDialog.showModal();$('closeCoin').focus();
}
$('closeCoin').addEventListener('click',()=>coinDialog.close());
coinDialog.addEventListener('close',()=>{if(coinTrigger?.isConnected)coinTrigger.focus();openCoinId=null;});
coinDialog.addEventListener('click',ev=>{
 const btn=ev.target.closest('[data-side]');
 if(!btn)return;
 face=btn.dataset.side;renderCoin();
});
function logbook(){
 return head('FIELD LOG','Activity log','Log everyday distance, dedicated walks and weigh-ins. No data is imported automatically.')+
 '<div class="tools">'+button(svg('plus')+' Log progress','log','primary')+button('Export log (CSV)','export','ghost')+'</div>'+
 '<p class="note'+(persistent?'':' error')+'">'+(persistent?'Entries are saved in this browser only. They don’t sync to another phone or to Apple Health. Export a copy if you want to keep the records.':'This browser is blocking permanent storage. Export the log before you leave this page.')+'</p>'+
 '<section class="section"><div class="section-title"><h2>All entries</h2><span class="kicker">'+state.entries.length+' TOTAL</span></div>'+records(Infinity,true)+'</section>';
}
function render(){
 const v=view(),p=progress(state);
 $('dock').innerHTML=tabs.map(([key,name])=>'<a class="tab '+(v===key?'current':'')+'" href="#'+key+'"'+(v===key?' aria-current="page"':'')+'>'+svg(key)+'<span>'+name+'</span></a>').join('');
 main.innerHTML={home,expedition,coins:cabinet,log:logbook}[v](p);
}
const hints={
 daily:'Enter only the extra everyday kilometres, not walks you log separately.',
 walk:'This counts toward Evolution too. Don’t include the same walk in everyday distance.',
 weight:'One weigh-in per date. Saving another on the same date replaces it.'
};
function updateForm(){
 const type=$('kind').value, w=type==='weight',f=$('value');
 $('entryHint').textContent=hints[type]+(type==='walk'&&state.active!==ROUTE?' Start Kokoda first if you want this walk to count toward it.':'');
 $('valueLabel').textContent=w?'Weight (kg)':'Distance (km)';
 f.min=w?'1':'.01';f.max=w?'600':'150';f.step=w?'.1':'.01';f.placeholder=w?'e.g. 145.5':'e.g. 3.2';
 $('formError').textContent='';
}
function openLog(kind){
 form.reset();$('kind').value=kind??'daily';$('date').value=today();$('date').max=today();
 updateForm();dialog.showModal();$('kind').focus();
}
$('kind').addEventListener('change',updateForm);
$('closeLog').addEventListener('click',()=>dialog.close());
form.addEventListener('submit',ev=>{
 ev.preventDefault();
 const kind=$('kind').value,value=$('value').valueAsNumber,date=$('date').value;
 if(!validDate(date)||date>today()||!validValue(kind,value)){
  $('formError').textContent='Enter a valid amount and a date no later than today.';return;
 }
 const prev=progress(state).earned;
 const id=globalThis.crypto?.randomUUID?.()??('e'+Date.now().toString(36)+Math.random().toString(36).slice(2));
 state=add(state,{id,kind,value,date,created:Date.now()});
 save();dialog.close();render();
 const unlocked=progress(state).earned.filter(x=>!prev.includes(x));
 announce((persistent?'Entry saved.':'Entry added, but not saved permanently.')+(unlocked.length?' New coin unlocked.':''));
});
function exportLog(){
 const csv=['date,type,value,unit,expedition',...state.entries.map(e=>[e.date,e.kind,e.value,unit(e),e.route??''].join(','))].join('\r\n');
 const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'}));
 const a=document.createElement('a');a.href=url;a.download='forged-log-'+today()+'.csv';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);
 announce('Log exported.');
}
document.addEventListener('click',ev=>{
 const x=ev.target.closest('[data-action]');
 if(!x)return;
 const id=x.dataset.id;
 switch(x.dataset.action){
  case 'coin':showCoin(id,x);break;
  case 'log':openLog();break;
  case 'walk':openLog('walk');break;
  case 'start':state=activate(state,ROUTE);save();render();main.querySelector('h1')?.focus();announce('Kokoda started. Kokoda Station unlocked.');break;
  case 'made':
   if(!progress(state).earned.includes(id))break;
   state={...state,made:{...state.made,[id]:!state.made[id]}};save();render();
   main.querySelector('[data-action="made"][data-id="'+id+'"]')?.focus();
   announce(state.made[id]?'Coin marked as made.':'Made mark removed.');break;
  case 'remove':
   if(!window.confirm('Delete this entry and recalculate progress?'))break;
   state={...state,entries:state.entries.filter(e=>e.id!==id)};save();render();announce('Entry deleted.');break;
  case 'export':exportLog();break;
 }
});
window.addEventListener('hashchange',()=>{render();window.scrollTo(0,0);main.focus();});
render();
