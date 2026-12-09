export const BASE=150.5, GOAL=100, ROUTE='kokoda', TARGET=96;
export const evolution=[
 ['hatch','Hatchling',50],['juvenile','Raptor',250],['hunter','Guardian',500],
 ['survivor','Titan',1000],['dominant','Hunter',2500],['apex','Apex',5000]
];
export const forged=['The Raw Material','The Crucible','The First Strike','The Shaping','The Trial by Fire','The Hardening','The Tempering','The Edge','The Masterpiece','The Legendary Blade']
 .map((name,i)=>['fire'+i,name,i===9?100:150.5-(i+1)*5]);
export const stops=[
 [0,'Kokoda Station','Your virtual journey begins at the northern end of the track, near Kokoda village on the far side of the Owen Stanley Range. The route links communities on both sides of the mountains.'],
 [12,'Isurava','Today the Isurava memorial remembers those who served on the Kokoda Track. Its four pillars carry the words Courage, Endurance, Mateship and Sacrifice.'],
 [28,'Templeton’s Crossing','The crossing sits in the forested mountains. The track here connects places remembered for the 1942 campaign, including Eora Creek.'],
 [46,'Efogi','The villages along the track are living communities. Remember the Papuan people who carried supplies and helped evacuate wounded soldiers over long distances.'],
 [64,'Nauro','Take a moment to think about the trail itself: steep climbs, wet ground and river crossings shaped what it meant to walk these mountains.'],
 [80,'Ioribaiwa','Ioribaiwa marks a turning point in the story of the 1942 campaign. The ridge is one of the places Australian and Papuan service is remembered along the track.'],
 [96,'Owers’ Corner','You’ve reached the southern end of the track. Completing this virtual crossing unlocks the Kokoda coin.']
];
export const blank=()=>({entries:[],active:null,made:{}});
const round=(x)=>Math.round(x*1000)/1000;
export function progress(s){
 const distance=(kind)=>round(s.entries.reduce((a,e)=>a+(kind(e)?e.value:0),0));
 const km=distance(e=>['walk','run','cycle','exercise'].includes(e.kind));
 const trek=distance(e=>e.kind==='walk'&&e.route===ROUTE);
 const weights=s.entries.filter(e=>e.kind==='weight').sort((a,b)=>b.date.localeCompare(a.date)||b.created-a.created);
 const current=weights[0]?.value??null, best=weights.length?Math.min(...weights.map(e=>e.value)):null;
 return {km,trek,current,best,earned:[
  ...evolution.filter(([, ,n])=>km>=n).map(([id])=>id),
  ...forged.filter(([, ,n])=>best!==null&&best<=n).map(([id])=>id),
  ...(trek>=TARGET?[ROUTE]:[])
 ]};
}
export function activate(state,route){
 if(route!==ROUTE||(state.active&&state.active!==route)) return state;
 return {...state,active:route};
}
export function validDate(x){
 if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(x))return false;
 const d=new Date(x+'T12:00:00Z');
 return !Number.isNaN(d.valueOf())&&d.toISOString().slice(0,10)===x;
}
export function validValue(kind,n){
 return ['daily','walk','run','cycle','exercise','weight'].includes(kind)&&typeof n==='number'&&Number.isFinite(n)&&
  (kind==='weight'?n>=1&&n<=600:n>=.01&&n<=150);
}
export function add(state,entry){
 if(!validDate(entry.date)||!validValue(entry.kind,entry.value)||entry.kind==='daily')throw Error('Invalid entry');
 if(entry.fingerprint&&state.entries.some(e=>e.fingerprint===entry.fingerprint))throw Error('This workout is already imported.');
 const entries=entry.kind==='weight'?state.entries.filter(x=>x.kind!=='weight'||x.date!==entry.date):[...state.entries];
 const route=entry.kind==='walk'&&state.active===ROUTE&&progress(state).trek<TARGET?ROUTE:null;
 return {...state,entries:[...entries,{...entry,route,value:round(entry.value)}]};
}
export function readLocal(raw){
 if(!raw)return blank();
 try{
  const o=JSON.parse(raw);
  const entries=Array.isArray(o.entries)?o.entries.filter(e=>e&&typeof e.id==='string'&&/^[a-z0-9-]+$/i.test(e.id)&&
    validValue(e.kind,e.value)&&validDate(e.date)&&Number.isFinite(e.created)).map(e=>({...e,route:e.kind==='walk'&&e.route===ROUTE?ROUTE:null})):[];
  const made={};for(const id of [...evolution,...forged,[ROUTE]].map(x=>x[0]))if(o.made?.[id]===true)made[id]=true;
  return {entries,active:o.active===ROUTE?ROUTE:null,made};
 }catch{return blank();}
}
